import { gsap } from 'gsap';
import type { Container } from 'pixi.js';
import { pickAnimatedSprites, pickSprites, type PokeApi } from '../api/pokeapi';
import type { AudioOut } from '../audio/sounds';
import { simulateBattle } from '../battle/engine';
import type { Pokemon, Side } from '../battle/types';
import { BattleScene } from '../view/BattleScene';
import type { CritEffect } from '../view/effects';
import type { Button } from '../view/Button';
import type { SpriteArt } from '../view/gifSprites';
import { winnerAnchor, type Anchor, type WorldLayout } from '../view/layout';
import type { StatusLayer } from '../view/StatusLayer';
import type { Theme } from '../view/theme';
import { errorMessage, startAnnouncement, turnAnnouncement, type FailPhase } from './messages';
import { planBattle } from './seed';

export type BattleState = 'idle' | 'loading' | 'fighting' | 'done' | 'error';

export interface ControllerDeps {
  api: PokeApi;
  /** Sound effects and music (a silent stand-in when there is no Web Audio). */
  audio: AudioOut;
  /** Seed for the next „Нова битка“ (the `?seed` one first, then random ones). */
  nextSeed(): number;
  /** The seed `nextSeed()` returns next, without using it (X10 prefetch). */
  peekSeed(): number;
  /** Shows the seed of the battle on screen; null hides it. */
  showSeed(seed: number | null): void;
  /** `Assets.load` for the two sprite URLs. */
  loadTextures(urls: string[]): Promise<Record<string, SpriteArt>>;
  /** X9 (`?animated`): animated GIF sprites where PokeAPI has them. */
  animatedSprites?: boolean;
  /** Parent of the battle scene, above the arena; hits shake it (the "camera"). */
  world: Container;
  status: StatusLayer;
  buttons: { newBattle: Button; speed: Button; skip: Button; replay: Button };
  /** Writes to the aria-live status line. */
  announce(text: string): void;
  /** The on-stage battle log (X6): the battle's lines, shown while it is fighting. */
  battleLog: { push(line: string): void; clear(): void; visible: boolean };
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
  /** Seed of the battle on screen; retry and replay run it again. */
  private lastSeed: number | null = null;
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

  /** Seed of the battle on screen, or null before the first one. */
  get currentSeed(): number | null {
    return this.lastSeed;
  }

  /** "Нова битка": a new seed, so a new pair. Locked while loading or fighting. */
  newBattle(): void {
    if (this.state === 'loading' || this.state === 'fighting') return;
    void this.start(this.d.nextSeed());
  }

  /** "Опитай пак": the same seed, so the same pair; the API cache skips whichever one already loaded. */
  retry(): void {
    if (this.state !== 'error' || this.lastSeed === null) return;
    void this.start(this.lastSeed);
  }

  /**
   * "Повтори": the finished battle again, with the same turns and animations. Same seed →
   * same pair and rolls; both Pokémon and sprites come from the caches, so nothing is fetched.
   */
  replay(): void {
    if (this.state !== 'done' || this.lastSeed === null) return;
    void this.start(this.lastSeed, true);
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

  private async start(seed: number, isReplay = false): Promise<void> {
    const myGen = ++this.gen;
    const stale = () => this.gen !== myGen;
    this.lastSeed = seed;
    this.skipRequested = false;

    let phase: FailPhase = 'fetch';
    try {
      // Inside the try, so a throw here still ends in the error state (buttons unlocked).
      this.setState('loading');
      this.scene?.destroy();
      this.scene = null;
      this.d.showSeed(seed);
      this.d.battleLog.clear();
      this.d.announce(isReplay ? 'Повторение на битката…' : 'Зареждане на два покемона…');

      // Fresh rng from the seed every time, so a retry or replay rolls exactly the same battle.
      const plan = planBattle(seed);
      const [left, right] = await this.d.api.fetchPair(plan.ids);
      if (stale()) return;
      // Cries decode while the sprites load; one that is not ready by the entrance stays silent.
      this.d.audio.loadCry(left.cry);
      this.d.audio.loadCry(right.cry);

      phase = 'sprites';
      const picked = this.pickSprites(left, right);
      const textures = await this.d.loadTextures([picked.left, picked.right]);
      if (stale()) return;
      const leftTex = textures[picked.left];
      const rightTex = textures[picked.right];
      if (!leftTex || !rightTex) throw new Error('Sprite texture missing after load');

      phase = 'battle';
      const result = simulateBattle(left, right, plan.rng);
      const layout = this.d.chooseLayout();
      const scene = new BattleScene(
        result,
        { left: leftTex, right: rightTex, mirrored: picked.mirrored },
        layout,
        this.d.theme(),
        this.d.reducedMotion(),
        this.d.audio,
        this.d.world,
        this.d.critEffect,
      );
      this.scene = scene;
      this.d.world.addChild(scene.root);
      this.setState('fighting');
      this.d.audio.startMusic();
      const opening = startAnnouncement(result, seed);
      this.d.announce(opening);
      this.d.battleLog.push(opening);
      // This battle has what it needs; the next one loads in the background meanwhile.
      void this.prefetch(this.d.peekSeed());

      await scene.enter();
      if (stale()) return;

      for (const turn of result.turns) {
        if (this.skipRequested) break;
        const line = turnAnnouncement(turn, result);
        this.d.announce(line);
        // On the stage the line appears with the impact, not before the attack starts.
        await scene.playTurn(turn, () => this.d.battleLog.push(line));
        if (stale()) return;
      }
      if (this.skipRequested) {
        scene.jumpToEnd();
        this.d.announce('Битката е пропусната.');
        this.d.battleLog.push('Битката е пропусната.');
      }

      await scene.faint(other(result.winner));
      if (stale()) return;

      const winner = result[result.winner].pokemon.displayName;
      this.setState('done', winner, winnerAnchor(layout, result.winner));
      // The loop fades out under the victory sting.
      this.d.audio.stopMusic(0.8);
      this.d.audio.play('victory');
      this.d.announce(`${winner} печели!`);
    } catch (err) {
      if (stale()) return;
      console.error(err);
      this.scene?.destroy();
      this.scene = null;
      const message = errorMessage(err, phase);
      this.setState('error', message);
      this.d.audio.stopMusic(0.3);
      this.d.audio.play('error');
      this.d.announce(message);
    } finally {
      // Never leave the buttons locked: a current run always ends in done or error.
      if (!stale() && (this.state === 'loading' || this.state === 'fighting')) {
        this.setState('error', errorMessage(null, 'battle'));
      }
    }
  }

  private pickSprites(left: Pokemon, right: Pokemon): { left: string; mirrored: boolean; right: string } {
    const l = this.d.forceMirror ? { ...left, back: null, animBack: null } : left;
    if (this.d.animatedSprites) return pickAnimatedSprites(l, right);
    return { ...pickSprites(l), right: right.front };
  }

  /**
   * X10: the pair of the next „Нова битка“ (data, sprites, cries) loads while this battle plays,
   * so the next one starts at once. A failure is ignored here: the API caches successes
   * only, so the battle itself loads again and reports the error.
   */
  private async prefetch(seed: number): Promise<void> {
    try {
      const [left, right] = await this.d.api.fetchPair(planBattle(seed).ids);
      this.d.audio.loadCry(left.cry);
      this.d.audio.loadCry(right.cry);
      const picked = this.pickSprites(left, right);
      await this.d.loadTextures([picked.left, picked.right]);
    } catch {
      // Ignored on purpose (see above).
    }
  }

  /** `detail`: winner name or error message; `anchor`: where the winner line goes. */
  private setState(state: BattleState, detail = '', anchor: Anchor = { x: 0.5, y: 0.5 }): void {
    this.state = state;
    const { newBattle, skip, replay } = this.d.buttons;
    newBattle.enabled = state !== 'loading' && state !== 'fighting';
    newBattle.label = state === 'loading' ? 'Зареждане…' : 'Нова битка';
    skip.enabled = state === 'fighting';
    replay.enabled = state === 'done';
    this.d.battleLog.visible = state === 'fighting';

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
