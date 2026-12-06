import { describe, expect, it } from 'vitest';
import { fitWorld, flowRows, LANDSCAPE, pickOrientation, PORTRAIT } from '../src/view/layout';

describe('pickOrientation', () => {
  it('portrait only when taller than wide', () => {
    expect(pickOrientation(390, 844)).toBe('portrait');
    expect(pickOrientation(1280, 720)).toBe('landscape');
    expect(pickOrientation(500, 500)).toBe('landscape');
  });
});

describe('fitWorld', () => {
  it('fits and centres the world, keeping its aspect', () => {
    const fit = fitWorld({ x: 0, y: 0, width: 1600, height: 1000 }, LANDSCAPE);
    expect(fit.scale).toBe(2); // 1600 / 800 limits, 1000 / 450 would allow 2.2
    expect(fit.x).toBe(0);
    expect(fit.y).toBe((1000 - 900) / 2);
  });

  it('portrait world keeps 14 px world text at ≥ 12 px on a 390 × 844 phone with a 130 px bar', () => {
    const fit = fitWorld({ x: 0, y: 0, width: 390, height: 844 - 130 }, PORTRAIT);
    expect(14 * fit.scale).toBeGreaterThanOrEqual(12);
  });
});

describe('flowRows', () => {
  it('keeps items on one centred row when they fit', () => {
    const { items, height } = flowRows([100, 100], 44, 400, 12);
    expect(height).toBe(44);
    expect(items[0]).toEqual({ x: (400 - 212) / 2, y: 0 });
    expect(items[1]).toEqual({ x: (400 - 212) / 2 + 112, y: 0 });
  });

  it('wraps to a second row when too wide', () => {
    const { items, height } = flowRows([150, 150, 150], 44, 340, 12);
    expect(height).toBe(44 * 2 + 12);
    expect(items[0]?.y).toBe(0);
    expect(items[1]?.y).toBe(0);
    expect(items[2]?.y).toBe(56);
  });
});
