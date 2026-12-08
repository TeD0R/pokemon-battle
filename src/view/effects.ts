// GSAP effects. Each function builds and returns a timeline; the scene awaits it via
// play(). Pauses are timeline offsets, never setTimeout.
import { gsap } from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import type { TurnEvent } from '../battle/types';
import { LANDSCAPE, type WorldLayout } from './layout';
import type { PokemonView } from './PokemonView';
import type { Theme } from './theme';
import { FONT, worldTextResolution } from './fonts';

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
  /** Shaken on a crit; at rest its offset is 0. */
  shakeTarget: Container;
  layout: WorldLayout;
  theme: Theme;
  reducedMotion: boolean;
}

/** Both fighters slide in from their own side, then their name and HP fade in. */
export function enterTimeline(left: PokemonView, right: PokemonView, layout: WorldLayout): gsap.core.Timeline {
  const tl = gsap.timeline();
  tl.from(left, { x: -160, duration: 0.8, ease: 'power3.out' }, 0)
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

/**
 * One attack: the attacker jumps toward the defender and back; at the impact the
 * defender blinks and recoils, its HP bar shrinks and the damage floats up.
 * A crit shows a bigger coloured number plus the word, and shakes the scene
 * (a short flash instead under reduced motion). In the dev server a Spine burst
 * also plays behind the defender, except under reduced motion.
 */
export function turnTimeline(
  attacker: PokemonView,
  defender: PokemonView,
  turn: TurnEvent,
  ctx: FxContext,
): gsap.core.Timeline {
  const tl = gsap.timeline();
  const dx = defender.x - attacker.x;
  const dy = defender.y - attacker.y;
  const reach = 0.42;
  const tx = dx * reach;
  const ty = dy * reach;
  const away = Math.sign(dx) || 1;

  // Wind-up, jump (arc via the y split), impact, return.
  tl.to(attacker.sprite, { x: -tx * 0.08, y: -ty * 0.08, duration: 0.12, ease: 'power1.out' }, 0)
    .to(attacker.sprite, { x: tx, duration: 0.26, ease: 'power1.in' }, 0.12)
    .to(attacker.sprite, { y: ty / 2 - 40, duration: 0.13, ease: 'power1.out' }, 0.12)
    .to(attacker.sprite, { y: ty, duration: 0.13, ease: 'power1.in' }, 0.25)
    .addLabel('hit', 0.38)
    .to(attacker.sprite, { x: 0, y: 0, duration: 0.3, ease: 'power2.out' }, 'hit');

  // Defender: blink (6 half-cycles end back at alpha 1) and a small recoil.
  tl.to(defender.sprite, { alpha: 0.15, duration: 0.06, repeat: 5, yoyo: true, ease: 'none' }, 'hit').to(
    defender.sprite,
    { x: away * 14, duration: 0.08, repeat: 1, yoyo: true, ease: 'power1.out' },
    'hit',
  );

  tl.add(defender.hpBar.tweenTo(turn.hpAfter, 0.5), 'hit');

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

  if (turn.crit) {
    if (ctx.reducedMotion) {
      const flash = new Graphics().rect(0, 0, ctx.layout.width, ctx.layout.height).fill(ctx.theme.crit);
      flash.alpha = 0;
      ctx.fx.addChild(flash);
      tl.to(flash, { alpha: 0.3, duration: 0.08, repeat: 1, yoyo: true, onComplete: () => flash.destroy() }, 'hit');
    } else {
      const s = ctx.shakeTarget;
      tl.to(
        s,
        {
          keyframes: [
            { x: 14, y: -6, duration: 0.05 },
            { x: -12, y: 5, duration: 0.05 },
            { x: 9, y: -4, duration: 0.05 },
            { x: -6, y: 3, duration: 0.05 },
            { x: 3, y: -1, duration: 0.05 },
            { x: 0, y: 0, duration: 0.05 },
          ],
        },
        'hit',
      );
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

/** The loser drops and fades away. */
export function faintTimeline(loser: PokemonView): gsap.core.Timeline {
  const tl = gsap.timeline();
  tl.to(loser.sprite, { y: '+=70', alpha: 0, duration: 0.7, ease: 'power2.in' }, 0.2)
    .to(loser.info, { alpha: 0, duration: 0.4 }, 0.35)
    .to(loser.ground, { alpha: 0.25, duration: 0.5 }, 0.35)
    .set({}, {}, '+=0.15');
  return tl;
}
