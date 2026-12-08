import { gsap } from 'gsap';
import { Container } from 'pixi.js';
import { variedRate, type AudioOut } from '../audio/sounds';
import type { BattleResult, Side, TurnEvent } from '../battle/types';
import { enterTimeline, faintTimeline, turnTimeline, type CritEffect, type FxContext } from './effects';
import { hitShare, typeColor } from './feel';
import type { SpriteArt } from './gifSprites';
import type { WorldLayout } from './layout';
import { ParticlePool } from './particles';
import { AnimationTracker, play, type PlayResult } from './play';
import { PokemonView } from './PokemonView';
import type { Theme } from './theme';

export interface SceneTextures {
  /** A still texture, or a GIF with `?animated` (X9). */
  left: SpriteArt;
  right: SpriteArt;
  /** Left fighter has no back sprite: its front sprite is mirrored. */
  mirrored: boolean;
}

/**
 * Owns every display object and tween of one battle. The controller drives it
 * step by step (enter → turns → faint) and awaits each step; `destroy()` kills
 * the tracked tweens first, then destroys the objects (textures stay cached).
 */
export class BattleScene {
  /** Added to the camera container, above the arena. */
  readonly root = new Container();
  private readonly fx = new Container();
  private readonly particles = new ParticlePool();
  /** Behind both fighters: the crit effect draws here, so it never covers a number or a word. */
  private readonly fxBehind = new Container();
  private readonly views: Record<Side, PokemonView>;
  private readonly tracker = new AnimationTracker();
  private readonly ctx: FxContext;
  private current: gsap.core.Animation | null = null;
  /** True while "Пропусни" jumps a timeline to its end: the sounds it passes stay silent. */
  private silent = false;

  constructor(
    private readonly result: BattleResult,
    textures: SceneTextures,
    layout: WorldLayout,
    theme: Theme,
    reducedMotion: boolean,
    private readonly audio: AudioOut,
    /** Holds the arena and this scene's root; the hits shake it. */
    private readonly camera: Container,
    critEffect?: CritEffect,
  ) {
    this.root.label = 'battle-scene';
    this.views = {
      left: new PokemonView(result.left, textures.left, textures.mirrored, layout, theme, !reducedMotion),
      right: new PokemonView(result.right, textures.right, false, layout, theme, !reducedMotion),
    };
    this.root.addChild(this.fxBehind, this.views.left, this.views.right, this.particles, this.fx);
    const sound = (id: Parameters<AudioOut['play']>[0], rate?: number) => {
      if (!this.silent) audio.play(id, rate);
    };
    const cry = (side: Side, rate?: number) => {
      if (!this.silent) audio.playCry(result[side].pokemon.cry, rate);
    };
    this.ctx = {
      fx: this.fx,
      fxBehind: this.fxBehind,
      critEffect,
      particles: this.particles,
      shakeTarget: camera,
      layout,
      theme,
      reducedMotion,
      sound,
      cry,
    };
  }

  /** Slide in; once both stand, they start breathing (not under reduced motion). */
  async enter(): Promise<PlayResult> {
    const r = await this.run(enterTimeline(this.views.left, this.views.right, this.ctx));
    // 'interrupt' means destroy() killed the timeline: the views are gone.
    if (r === 'complete' && !this.ctx.reducedMotion) this.startBreathing();
    return r;
  }

  /** One attack; `onHit` runs at the moment of impact (also when "Пропусни" jumps over it). */
  playTurn(turn: TurnEvent, onHit?: () => void): Promise<PlayResult> {
    const attacker = this.result[turn.attacker];
    const defender = this.result[turn.defender];
    const feel = {
      share: hitShare(turn.damage, defender.maxHp),
      color: typeColor(attacker.pokemon.types, this.ctx.theme.text),
      rate: variedRate(this.result.turns.indexOf(turn)),
    };
    const tl = turnTimeline(this.views[turn.attacker], this.views[turn.defender], turn, this.ctx, feel);
    if (onHit) tl.call(onHit, undefined, 'hit');
    return this.run(tl);
  }

  faint(side: Side): Promise<PlayResult> {
    return this.run(faintTimeline(this.views[side], side, this.ctx));
  }

  /**
   * "Пропусни": finish the running step now. progress(1), not kill, so its awaiter resolves
   * normally. The sound calls it jumps over stay silent, and sounds still ringing stop.
   */
  skipCurrent(): void {
    this.silent = true;
    try {
      this.current?.progress(1);
    } finally {
      this.silent = false;
    }
    this.audio.stopSfx();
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
      v.shadow.position.set(0, v.groundY);
      v.shadow.scale.set(1);
      v.shadow.alpha = 1;
    }
    this.camera.position.set(0, 0);
    for (const child of [...this.fxBehind.removeChildren(), ...this.fx.removeChildren()]) child.destroy();
    this.particles.reset();
  }

  applyTheme(theme: Theme): void {
    this.ctx.theme = theme;
    this.views.left.applyTheme(theme);
    this.views.right.applyTheme(theme);
  }

  destroy(): void {
    this.tracker.killAll();
    this.current = null;
    // A shake killed half-way would leave the camera (which outlives the scene) offset.
    this.camera.position.set(0, 0);
    this.root.destroy({ children: true });
  }

  /**
   * Idle breathing: a slow `scale.y` yoyo on each fighter's body (feet stay planted),
   * out of step between the two. Endless, so it is tracked and killed in destroy().
   */
  private startBreathing(): void {
    for (const [side, delay] of [['left', 0], ['right', 0.7]] as const) {
      this.tracker.add(
        gsap.to(this.views[side].body.scale, { y: 1.03, duration: 1.4, delay, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      );
    }
  }

  private run(tl: gsap.core.Timeline): Promise<PlayResult> {
    this.tracker.add(tl);
    this.current = tl;
    return play(tl).finally(() => {
      if (this.current === tl) this.current = null;
    });
  }
}
