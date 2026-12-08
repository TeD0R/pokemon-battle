import { Container, type Texture } from 'pixi.js';
import type { BattleResult, Side, TurnEvent } from '../battle/types';
import { enterTimeline, faintTimeline, turnTimeline, type CritEffect, type FxContext } from './effects';
import type { WorldLayout } from './layout';
import { AnimationTracker, play, type PlayResult } from './play';
import { PokemonView } from './PokemonView';
import type { Theme } from './theme';

export interface SceneTextures {
  left: Texture;
  right: Texture;
  /** Left fighter has no back sprite: its front sprite is mirrored. */
  mirrored: boolean;
}

/**
 * Owns every display object and tween of one battle. The controller drives it
 * step by step (enter → turns → faint) and awaits each step; `destroy()` kills
 * the tracked tweens first, then destroys the objects (textures stay cached).
 */
export class BattleScene {
  /** Added to the world container; also the crit shake target. */
  readonly root = new Container();
  private readonly fx = new Container();
  /** Behind both fighters: the crit effect draws here, so it never covers a number or a word. */
  private readonly fxBehind = new Container();
  private readonly views: Record<Side, PokemonView>;
  private readonly tracker = new AnimationTracker();
  private readonly ctx: FxContext;
  private current: gsap.core.Animation | null = null;

  constructor(
    private readonly result: BattleResult,
    textures: SceneTextures,
    layout: WorldLayout,
    theme: Theme,
    reducedMotion: boolean,
    critEffect?: CritEffect,
  ) {
    this.root.label = 'battle-scene';
    this.views = {
      left: new PokemonView(result.left, textures.left, textures.mirrored, layout, theme),
      right: new PokemonView(result.right, textures.right, false, layout, theme),
    };
    this.root.addChild(this.fxBehind, this.views.left, this.views.right, this.fx);
    this.ctx = { fx: this.fx, fxBehind: this.fxBehind, critEffect, shakeTarget: this.root, layout, theme, reducedMotion };
  }

  enter(): Promise<PlayResult> {
    return this.run(enterTimeline(this.views.left, this.views.right, this.ctx.layout));
  }

  playTurn(turn: TurnEvent): Promise<PlayResult> {
    return this.run(turnTimeline(this.views[turn.attacker], this.views[turn.defender], turn, this.ctx));
  }

  faint(side: Side): Promise<PlayResult> {
    return this.run(faintTimeline(this.views[side]));
  }

  /** "Пропусни": finish the running step now. progress(1), not kill, so its awaiter resolves normally. */
  skipCurrent(): void {
    this.current?.progress(1);
  }

  /** After a skip: HP bars jump to their final values; leftovers of the last effect are cleared. */
  jumpToEnd(): void {
    const finalHp: Record<Side, number> = { left: this.result.left.maxHp, right: this.result.right.maxHp };
    for (const t of this.result.turns) finalHp[t.defender] = t.hpAfter;
    for (const side of ['left', 'right'] as const) {
      const v = this.views[side];
      v.hpBar.set(finalHp[side]);
      v.position.set(side === 'left' ? this.ctx.layout.left.x : this.ctx.layout.right.x, v.y);
      v.sprite.position.set(0, 0);
      v.sprite.alpha = 1;
      v.info.alpha = 1;
    }
    this.root.position.set(0, 0);
    for (const child of [...this.fxBehind.removeChildren(), ...this.fx.removeChildren()]) child.destroy();
  }

  applyTheme(theme: Theme): void {
    this.ctx.theme = theme;
    this.views.left.applyTheme(theme);
    this.views.right.applyTheme(theme);
  }

  destroy(): void {
    this.tracker.killAll();
    this.current = null;
    this.root.destroy({ children: true });
  }

  private run(tl: gsap.core.Timeline): Promise<PlayResult> {
    this.tracker.add(tl);
    this.current = tl;
    return play(tl).finally(() => {
      if (this.current === tl) this.current = null;
    });
  }
}
