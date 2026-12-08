// The hand-written Spine crit effect: it parses with the 4.3 runtime, and GSAP drives and ends it.
// Runs in plain Node: the Spine object is built and posed, never rendered.
import { describe, expect, it } from 'vitest';
import { gsap } from 'gsap';
import { Container } from 'pixi.js';
import { CRIT_ANIMATION, createCritEffect, parseCritBurst } from '../src/view/spine/critBurst';
import type { Spine } from '@esotericsoftware/spine-pixi-v8';

/** Seconds from the hit to the end of a turn (floating text 0.55 + 0.5, then the 0.2 pause). */
const TURN_TAIL = 1.25;

function spot(layer: Container) {
  return { layer, x: 100, y: 50, scale: 1, color: 0xff9f0a };
}

describe('Spine crit burst', () => {
  it('parses: two rings and eight rays, one animation shorter than the turn after the hit', () => {
    const { atlas, data } = parseCritBurst();
    expect(atlas.regions.map((r) => r.name).sort()).toEqual(['ray', 'ring']);
    expect(data.slots).toHaveLength(10);
    const anim = data.findAnimation(CRIT_ANIMATION);
    expect(anim?.duration).toBeGreaterThan(0.3);
    expect(anim!.duration).toBeLessThan(TURN_TAIL);
  });

  it('adds one hidden burst at the spot, tinted with the crit colour', () => {
    const layer = new Container();
    const tl = gsap.timeline({ paused: true });
    createCritEffect(parseCritBurst().data)(tl, spot(layer), 0);
    expect(layer.children).toHaveLength(1);
    const burst = layer.children[0] as Spine;
    expect(burst.visible).toBe(false);
    expect([burst.x, burst.y]).toEqual([100, 50]);
    expect(burst.skeleton.color.r).toBeCloseTo(1, 5);
    expect(burst.skeleton.color.g).toBeCloseTo(0x9f / 255, 5);
    tl.kill();
  });

  it('follows the GSAP timeline, so ×2 and „Пропусни“ apply', () => {
    const layer = new Container();
    const tl = gsap.timeline({ paused: true });
    createCritEffect(parseCritBurst().data)(tl, spot(layer), 0);
    const burst = layer.children[0] as Spine;
    const ringAlpha = () => burst.skeleton.findSlot('ring')!.appliedPose.color.a;

    tl.progress(0.2 / tl.duration()); // 0.2 s into the burst: the ring fades from 1 (0.15 s) to 0 (0.4 s)
    expect(burst.visible).toBe(true);
    expect(ringAlpha()).toBeCloseTo(0.8, 2);

    tl.progress(1); // „Пропусни“ jumps the running turn to its end
    expect(burst.destroyed).toBe(true);
    expect(layer.children).toHaveLength(0);
  });
});
