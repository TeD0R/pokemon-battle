import { describe, expect, it } from 'vitest';
import { TYPE_CHART } from '../src/battle/typeChart';
import {
  burstSparks,
  darken,
  HIT_STOP,
  hitShare,
  shakeAmplitude,
  shakeKeyframes,
  TYPE_COLORS,
  typeColor,
} from '../src/view/feel';

describe('hitShare', () => {
  it('is damage over max HP, clamped to 0..1', () => {
    expect(hitShare(30, 120)).toBe(0.25);
    expect(hitShare(500, 120)).toBe(1);
    expect(hitShare(0, 120)).toBe(0);
    expect(hitShare(10, 0)).toBe(0);
  });
});

describe('shakeAmplitude', () => {
  it('grows with the share of max HP, from 2 to at most 8 px', () => {
    expect(shakeAmplitude(0, false)).toBe(2);
    expect(shakeAmplitude(0.25, false)).toBe(5);
    expect(shakeAmplitude(1, false)).toBe(8);
    expect(shakeAmplitude(0.1, false)).toBeLessThan(shakeAmplitude(0.3, false));
  });

  it('a crit always shakes harder than any normal hit', () => {
    for (const s of [0, 0.2, 0.5, 1]) {
      expect(shakeAmplitude(s, true)).toBeGreaterThan(shakeAmplitude(1, false));
    }
    expect(shakeAmplitude(0, true)).toBe(14);
    expect(shakeAmplitude(1, true)).toBe(20);
  });
});

describe('shakeKeyframes', () => {
  it('peaks at the amplitude and ends at rest', () => {
    for (const crit of [false, true]) {
      const keys = shakeKeyframes(10, crit);
      expect(Math.max(...keys.map((k) => Math.abs(k.x)))).toBe(10);
      expect(keys.at(-1)).toMatchObject({ x: 0, y: 0 });
    }
  });

  it('a crit shakes longer', () => {
    const total = (crit: boolean) => shakeKeyframes(10, crit).reduce((t, k) => t + k.duration, 0);
    expect(total(true)).toBeGreaterThan(total(false));
  });
});

describe('burstSparks', () => {
  it('is deterministic, so a replay looks the same', () => {
    expect(burstSparks(10, 1)).toEqual(burstSparks(10, 1));
  });

  it('spreads round the impact and leans away from the attacker', () => {
    const sparks = burstSparks(16, 1);
    expect(sparks).toHaveLength(16);
    const quadrants = new Set(sparks.map((s) => `${s.dx >= 14}${s.dy >= 16}`));
    expect(quadrants.size).toBe(4);
    const meanX = (away: number) => burstSparks(16, away).reduce((t, s) => t + s.dx, 0) / 16;
    expect(meanX(1)).toBeGreaterThan(meanX(-1));
    for (const s of sparks) expect(s.r).toBeGreaterThanOrEqual(3);
  });
});

describe('type colours', () => {
  it('cover exactly the 18 types of the type chart', () => {
    expect(Object.keys(TYPE_COLORS).sort()).toEqual(Object.keys(TYPE_CHART).sort());
  });

  it('use the first type; unknown or inherited names fall back', () => {
    expect(typeColor(['fire', 'flying'], 0)).toBe(TYPE_COLORS.fire);
    expect(typeColor([], 0x123456)).toBe(0x123456);
    expect(typeColor(['shadow'], 0x123456)).toBe(0x123456);
    expect(typeColor(['constructor'], 0x123456)).toBe(0x123456);
  });

  it('darken scales each channel', () => {
    expect(darken(0xffffff, 0.5)).toBe(0x808080);
    expect(darken(0x204060, 1)).toBe(0x204060);
    expect(darken(0xff0000, 0)).toBe(0);
  });
});

it('hit-stop is a short hold (≈ 60 ms)', () => {
  expect(HIT_STOP).toBeGreaterThanOrEqual(0.04);
  expect(HIT_STOP).toBeLessThanOrEqual(0.08);
});
