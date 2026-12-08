// GSAP effects. Each function builds and returns a timeline; the scene awaits it via
// play(). Pauses are timeline offsets, never setTimeout.
import { gsap } from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { effectSound, type SfxId } from '../audio/sounds';
import type { Side, TurnEvent } from '../battle/types';
import { LANDSCAPE, type WorldLayout } from './layout';
import type { PokemonView } from './PokemonView';
import type { Theme } from './theme';
import { FONT, worldTextResolution } from './fonts';
import { HIT_STOP, shakeAmplitude, shakeKeyframes } from './feel';
import { SPARKS_CRIT, SPARKS_HIT, type ParticlePool } from './particles';

/** Where a crit effect draws: its layer, the defender's centre, the world scale and the crit colour. */
export interface CritSpot {
  layer: Container;
  x: number;
  y: number;
  scale: number;
  color: number;
}

/** An extra effect on a crit (the Spine burst in the dev server): it adds its tweens to `tl` at `at`. */
export type CritEffect = (tl: gsap.core.Timeline, spot: CritSpot, at: gsap.Position) => void;

export interface FxContext {
  /** Layer for floating numbers, words and the flash. */
  fx: Container;
  /** Layer behind both fighters, for the crit effect. */
  fxBehind: Container;
  /** Loaded only in the dev server (Spine licence, see README). */
  critEffect?: CritEffect;
  /** Pooled sparks for the hit burst (under the numbers). */
  particles: ParticlePool;
  /** Shaken on every hit (harder on a crit): the camera, so the arena shakes too. At rest its offset is 0. */
  shakeTarget: Container;
  layout: WorldLayout;
  theme: Theme;
  reducedMotion: boolean;
  /**
   * Plays a sound effect. Called from `.call()` on the timelines, so sounds land on the
   * frame they belong to and follow ×2; "Пропусни" silences the calls it jumps over.
   */
  sound: (id: SfxId, rate?: number) => void;
  /** Plays a fighter's cry (X7), with the same rules as `sound`. */
  cry: (side: Side, rate?: number) => void;
}

/** Both fighters slide in from their own side and cry as they land; then their name and HP fade in. */
export function enterTimeline(left: PokemonView, right: PokemonView, ctx: FxContext): gsap.core.Timeline {
  const layout = ctx.layout;
  const tl = gsap.timeline();
  tl.call(() => ctx.sound('enter'), undefined, 0)
    .call(() => ctx.cry('left'), undefined, 0.2)
    .call(() => ctx.cry('right'), undefined, 0.7)
    .from(left, { x: -160, duration: 0.8, ease: 'power3.out' }, 0)
    .from(right, { x: layout.width + 160, duration: 0.8, ease: 'power3.out' }, 0.1)
    .from([left.info, right.info], { alpha: 0, duration: 0.3 }, 0.75)
    .set({}, {}, '+=0.25');
  return tl;
}

function floatingText(ctx: FxContext, text: string, size: number, color: number, x: number, y: number): Text {
  const t = new Text({
    text,
    resolution: worldTextResolution(),
    style: {
      fontFamily: FONT,
      fontSize: Math.round(size * ctx.layout.textScale),
      fontWeight: '800',
      fill: color,
      stroke: { color: ctx.theme.background, width: Math.max(4, size / 7), join: 'round' },
    },
  });
  t.anchor.set(0.5);
  t.position.set(x, y);
  t.alpha = 0;
  ctx.fx.addChild(t);
  return t;
}

/** Fade a floating text in, drift it up, fade it out; it destroys itself at the end. */
function floatUp(tl: gsap.core.Timeline, t: Text, at: string): void {
  const y = t.y;
  tl.fromTo(t, { alpha: 0, y: y + 10 }, { alpha: 1, y: y - 10, duration: 0.18, ease: 'power2.out' }, at).to(
    t,
    {
      alpha: 0,
      y: y - 28,
      duration: 0.5,
      ease: 'power1.in',
      onComplete: () => t.destroy(),
    },
    `${at}+=0.55`,
  );
}

function effectivenessWord(mult: number): string | null {
  // An immune hit still deals the task's minimum of 1 damage, so "no effect" would be untrue.
  if (mult === 0) return 'Почти без ефект…';
  if (mult > 1) return 'Много ефективно!';
  if (mult < 1) return 'Не е много ефективно…';
  return null;
}

/** Per-hit inputs the scene knows and the views do not. */
export interface HitFeel {
  /** Damage as a share of the defender's max HP (see `hitShare`). */
  share: number;
  /** Spark colour: the attacker's first type. */
  color: number;
  /** Playback rate for this turn's sounds (see `variedRate`). */
  rate: number;
}

/**
 * One attack: the attacker jumps toward the defender; both hold for a moment at contact
 * (hit-stop); then the attacker springs back, the defender blinks and recoils, sparks in
 * the attacker's type colour burst, the scene shakes with the damage, its HP bar shrinks
 * and the damage floats up. A crit shows a bigger coloured number plus the word and
 * shakes harder; in the dev server a Spine burst also plays behind the defender.
 * Reduced motion: no hit-stop, no shake, no Spine burst, a soft flash instead of sparks
 * (and a screen flash on a crit).
 */
export function turnTimeline(
  attacker: PokemonView,
  defender: PokemonView,
  turn: TurnEvent,
  ctx: FxContext,
  feel: HitFeel,
): gsap.core.Timeline {
  const tl = gsap.timeline();
  const dx = defender.x - attacker.x;
  const dy = defender.y - attacker.y;
  const reach = 0.42;
  const tx = dx * reach;
  const ty = dy * reach;
  const away = Math.sign(dx) || 1;

  // Wind-up, jump (arc via the y split), impact, return. The whoosh starts with the wind-up
  // so its peak (≈ 0.35 s in) meets the contact; the impact sound lands on contact, before
  // the hold; the effectiveness sound comes with its word.
  tl.call(() => ctx.sound('attack', feel.rate), undefined, 0);
  tl.to(attacker.sprite, { x: -tx * 0.08, y: -ty * 0.08, duration: 0.12, ease: 'power1.out' }, 0)
    .to(attacker.sprite, { x: tx, duration: 0.26, ease: 'power1.in' }, 0.12)
    .to(attacker.sprite, { y: ty / 2 - 40, duration: 0.13, ease: 'power1.out' }, 0.12)
    .to(attacker.sprite, { y: ty, duration: 0.13, ease: 'power1.in' }, 0.25)
    // The shadow stays on the ground under the sprite: it follows the wind-up and the jump
    // without the arc, and shrinks and fades while the sprite is in the air (X5).
    .to(attacker.shadow, { x: -tx * 0.08, y: attacker.groundY - ty * 0.08, duration: 0.12, ease: 'power1.out' }, 0)
    .to(attacker.shadow, { x: tx, y: attacker.groundY + ty, duration: 0.26, ease: 'power1.in' }, 0.12)
    .to(attacker.shadow.scale, { x: 0.7, y: 0.7, duration: 0.13, ease: 'power1.out', yoyo: true, repeat: 1 }, 0.12)
    .to(attacker.shadow, { alpha: 0.55, duration: 0.13, ease: 'power1.out', yoyo: true, repeat: 1 }, 0.12)
    .addLabel('contact', 0.38)
    // Everything below reacts after the hold, so the contact frame reads.
    .addLabel('hit', 0.38 + (ctx.reducedMotion ? 0 : HIT_STOP))
    .call(() => ctx.sound(turn.crit ? 'crit' : 'hit', feel.rate), undefined, 'contact')
    .to(attacker.sprite, { x: 0, y: 0, duration: 0.3, ease: 'power2.out' }, 'hit')
    .to(attacker.shadow, { x: 0, y: attacker.groundY, duration: 0.3, ease: 'power2.out' }, 'hit');

  // Defender: blink (6 half-cycles end back at alpha 1) and a small recoil.
  tl.to(defender.sprite, { alpha: 0.15, duration: 0.06, repeat: 5, yoyo: true, ease: 'none' }, 'hit').to(
    [defender.sprite, defender.shadow],
    { x: away * 14, duration: 0.08, repeat: 1, yoyo: true, ease: 'power1.out' },
    'hit',
  );

  tl.add(defender.hpBar.tweenTo(turn.hpAfter, 0.5), 'hit');

  // Sparks at the defender's near side, at its body centre.
  const impactX = defender.x - away * 30;
  const impactY = defender.y;
  if (ctx.reducedMotion) ctx.particles.flash(tl, 'hit', impactX, impactY, feel.color);
  else ctx.particles.burst(tl, 'hit', impactX, impactY, feel.color, turn.crit ? SPARKS_CRIT : SPARKS_HIT, away);

  // The number appears at the defender's head ("над него") and floats up,
  // under its name and HP bar; the words go below it.
  const numberY = defender.y + defender.headY + 24;
  const num = floatingText(
    ctx,
    String(turn.damage),
    turn.crit ? 46 : 32,
    turn.crit ? ctx.theme.crit : ctx.theme.text,
    defender.x + away * 10,
    numberY,
  );
  floatUp(tl, num, 'hit');

  let wordY = numberY + (turn.crit ? 44 : 36);
  if (turn.crit) {
    floatUp(tl, floatingText(ctx, 'Критичен удар!', 22, ctx.theme.crit, defender.x, wordY), 'hit');
    wordY += 30;
  }
  const word = effectivenessWord(turn.mult);
  if (word) {
    floatUp(tl, floatingText(ctx, word, 18, ctx.theme.text, defender.x, wordY), 'hit');
  }
  const wordSound = effectSound(turn.mult);
  if (wordSound) tl.call(() => ctx.sound(wordSound), undefined, 'hit+=0.12');

  if (ctx.reducedMotion) {
    if (turn.crit) {
      const flash = new Graphics().rect(0, 0, ctx.layout.width, ctx.layout.height).fill(ctx.theme.crit);
      flash.alpha = 0;
      ctx.fx.addChild(flash);
      tl.to(flash, { alpha: 0.3, duration: 0.08, repeat: 1, yoyo: true, onComplete: () => flash.destroy() }, 'hit');
    }
  } else {
    // Every hit shakes with its share of the defender's max HP; a crit shakes harder and longer.
    const amp = shakeAmplitude(feel.share, turn.crit);
    tl.to(ctx.shakeTarget, { keyframes: shakeKeyframes(amp, turn.crit) }, 'hit');
    if (turn.crit) {
      const spot = {
        layer: ctx.fxBehind,
        x: defender.x,
        y: defender.y,
        scale: ctx.layout.spriteScale / LANDSCAPE.spriteScale,
        color: ctx.theme.crit,
      };
      ctx.critEffect?.(tl, spot, 'hit');
    }
  }

  // Short pause before the next turn (part of the timeline, so ×2 and "Пропусни" apply).
  tl.set({}, {}, '+=0.2');
  return tl;
}

/** The loser gives a lower cry, then drops and fades away. */
export function faintTimeline(loser: PokemonView, side: Side, ctx: FxContext): gsap.core.Timeline {
  const tl = gsap.timeline();
  tl.call(() => ctx.cry(side, 0.85), undefined, 0)
    .call(() => ctx.sound('faint'), undefined, 0.2).to(loser.sprite, { y: '+=70', alpha: 0, duration: 0.7, ease: 'power2.in' }, 0.2)
    .to(loser.shadow, { alpha: 0, duration: 0.5, ease: 'power2.in' }, 0.2)
    .to(loser.info, { alpha: 0, duration: 0.4 }, 0.35)
    .set({}, {}, '+=0.15');
  return tl;
}
