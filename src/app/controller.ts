import { gsap } from 'gsap';
import type { Container, Texture } from 'pixi.js';
import { pickSprites, type PokeApi } from '../api/pokeapi';
import { simulateBattle } from '../battle/engine';
import type { Rng, Side } from '../battle/types';
import { BattleScene } from '../view/BattleScene';
import type { CritEffect } from '../view/effects';
import type { Button } from '../view/Button';
import { winnerAnchor, type Anchor, type WorldLayout } from '../view/layout';
import type { StatusLayer } from '../view/StatusLayer';
import type { Theme } from '../view/theme';
import { errorMessage, startAnnouncement, turnAnnouncement, type FailPhase } from './messages';

export type BattleState = 'idle' | 'loading' | 'fighting' | 'done' | 'error';

export interface ControllerDeps {
  api: PokeApi;
  rng: Rng;
  pickIds(): [number, number];
  /** `Assets.load` for the two sprite URLs. */
  loadTextures(urls: string[]): Promise<Record<string, Texture>>;
  /** Parent of the battle scene (the scaled world container). */
  world: Container;
  status: StatusLayer;
  buttons: { newBattle: Button; speed: Button; skip: Button };
  /** Writes to the aria-live status line. */
  announce(text: string): void;
  /** Fixes the world layout for the battle that is about to start. */
  chooseLayout(): WorldLayout;
  theme(): Theme;
  reducedMotion(): boolean;
  /** Dev flag: draw the left fighter with its mirrored front sprite. */
  forceMirror?: boolean;
  /** Extra crit effect: the Spine burst, loaded only in the dev server. */
  critEffect?: CritEffect;
}

const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');

/**
 * idle → loading → fighting → done | error.
 * Every await is followed by a generation check, so a superseded battle never
 * touches objects that a newer battle has already destroyed.
 */
export class BattleController {
  private state: BattleState = 'idle';
  private gen = 0;
  private scene: BattleScene | null = null;
  private lastIds: [number, number] | null = null;
  private skipRequested = false;
  private fast = false;

  constructor(private readonly d: ControllerDeps) {
    this.setState('idle');
  }

  get currentState(): BattleState {
    return this.state;
  }

  hasScene(): boolean {
    return this.scene !== null;
  }

  /** "Нова битка": a new random pair. Locked while loading or fighting. */
  newBattle(): void {
    if (this.state === 'loading' || this.state === 'fighting') return;
    void this.start(this.d.pickIds());
  }

  /** "Опитай пак": the same pair again; the API cache skips whichever one already loaded. */
  retry(): void {
    if (this.state !== 'error' || !this.lastIds) return;
    void this.start(this.lastIds);
  }

  /** "Пропусни": finish the running animation, then jump to the result. */
  skip(): void {
    if (this.state !== 'fighting' || !this.scene) return;
    this.skipRequested = true;
    this.scene.skipCurrent();
  }

  /**
   * ×1 / ×2. The time scale changes only here, in the button handler, never in the
   * same tick as creating a tween (see docs/PLAN.md, finding F2).
   */
  toggleSpeed(): void {
    this.fast = !this.fast;
    gsap.globalTimeline.timeScale(this.fast ? 2 : 1);
    this.d.buttons.speed.label = this.fast ? 'Скорост ×2' : 'Скорост ×1';
    this.d.announce(this.fast ? 'Скорост ×2' : 'Скорост ×1');
  }

  applyTheme(theme: Theme): void {
    this.scene?.applyTheme(theme);
  }

  private async start(ids: [number, number]): Promise<void> {
    const myGen = ++this.gen;
    const stale = () => this.gen !== myGen;
    this.lastIds = ids;
    this.skipRequested = false;

    let phase: FailPhase = 'fetch';
    try {
      // Inside the try, so a throw here still ends in the error state (buttons unlocked).
      this.setState('loading');
      this.scene?.destroy();
      this.scene = null;
      this.d.announce('Зареждане на два покемона…');

      const [left, right] = await this.d.api.fetchPair(ids);
      if (stale()) return;

      phase = 'sprites';
      const picked = pickSprites(this.d.forceMirror ? { ...left, back: null } : left);
      const textures = await this.d.loadTextures([picked.left, right.front]);
      if (stale()) return;
      const leftTex = textures[picked.left];
      const rightTex = textures[right.front];
      if (!leftTex || !rightTex) throw new Error('Sprite texture missing after load');

      phase = 'battle';
      const result = simulateBattle(left, right, this.d.rng);
      const layout = this.d.chooseLayout();
      const scene = new BattleScene(
        result,
        { left: leftTex, right: rightTex, mirrored: picked.mirrored },
        layout,
        this.d.theme(),
        this.d.reducedMotion(),
        this.d.critEffect,
      );
      this.scene = scene;
      this.d.world.addChild(scene.root);
      this.setState('fighting');
      this.d.announce(startAnnouncement(result));

      await scene.enter();
      if (stale()) return;

      for (const turn of result.turns) {
        if (this.skipRequested) break;
        this.d.announce(turnAnnouncement(turn, result));
        await scene.playTurn(turn);
        if (stale()) return;
      }
      if (this.skipRequested) {
        scene.jumpToEnd();
        this.d.announce('Битката е пропусната.');
      }

      await scene.faint(other(result.winner));
      if (stale()) return;

      const winner = result[result.winner].pokemon.displayName;
      this.setState('done', winner, winnerAnchor(layout, result.winner));
      this.d.announce(`${winner} печели!`);
    } catch (err) {
      if (stale()) return;
      console.error(err);
      this.scene?.destroy();
      this.scene = null;
      const message = errorMessage(err, phase);
      this.setState('error', message);
      this.d.announce(message);
    } finally {
      // Never leave the buttons locked: a current run always ends in done or error.
      if (!stale() && (this.state === 'loading' || this.state === 'fighting')) {
        this.setState('error', errorMessage(null, 'battle'));
      }
    }
  }

  /** `detail`: winner name or error message; `anchor`: where the winner line goes. */
  private setState(state: BattleState, detail = '', anchor: Anchor = { x: 0.5, y: 0.5 }): void {
    this.state = state;
    const { newBattle, skip } = this.d.buttons;
    newBattle.enabled = state !== 'loading' && state !== 'fighting';
    newBattle.label = state === 'loading' ? 'Зареждане…' : 'Нова битка';
    skip.enabled = state === 'fighting';

    switch (state) {
      case 'idle':
        this.d.status.show({ kind: 'idle' });
        break;
      case 'loading':
        this.d.status.show({ kind: 'loading' });
        break;
      case 'fighting':
        this.d.status.show({ kind: 'hidden' });
        break;
      case 'done':
        this.d.status.show({ kind: 'winner', name: detail, anchor });
        break;
      case 'error':
        this.d.status.show({ kind: 'error', message: detail });
        break;
    }
  }
}
