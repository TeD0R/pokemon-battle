import { describe, expect, it } from 'vitest';
import { contrast, contrastPairs, DARK, hpColor, LIGHT } from '../src/view/theme';

describe('theme contrast (WCAG)', () => {
  it('reference values: black on white is 21, white on #0060df is about 5.6', () => {
    expect(contrast(0x000000, 0xffffff)).toBeCloseTo(21, 5);
    expect(contrast(0xffffff, 0x0060df)).toBeCloseTo(5.62, 1);
  });

  for (const theme of [LIGHT, DARK]) {
    for (const pair of contrastPairs(theme)) {
      it(`${theme.name}: ${pair.label} ≥ ${pair.min}:1`, () => {
        expect(contrast(pair.fg, pair.bg)).toBeGreaterThanOrEqual(pair.min);
      });
    }
  }
});

describe('hpColor bands', () => {
  it('green above 50 %, yellow from 20 % to 50 %, red below 20 %', () => {
    expect(hpColor(LIGHT, 1)).toBe(LIGHT.hpHigh);
    expect(hpColor(LIGHT, 0.51)).toBe(LIGHT.hpHigh);
    expect(hpColor(LIGHT, 0.5)).toBe(LIGHT.hpMid);
    expect(hpColor(LIGHT, 0.2)).toBe(LIGHT.hpMid);
    expect(hpColor(LIGHT, 0.19)).toBe(LIGHT.hpLow);
    expect(hpColor(LIGHT, 0)).toBe(LIGHT.hpLow);
  });
});
