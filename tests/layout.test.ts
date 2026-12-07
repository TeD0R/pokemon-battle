import { describe, expect, it } from 'vitest';
import { arenaGeometry, fitWorld, flowRows, groundOf, LANDSCAPE, logBand, pickOrientation, placeCentred, PORTRAIT, winnerAnchor } from '../src/view/layout';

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

describe('winner line placement (F32)', () => {
  it('goes to the edge on the loser’s side: bottom when the upper fighter wins, top otherwise', () => {
    // Both layouts put the right fighter higher.
    for (const layout of [LANDSCAPE, PORTRAIT]) {
      expect(winnerAnchor(layout, 'right')).toEqual({ x: 0.5, y: 1 });
      expect(winnerAnchor(layout, 'left')).toEqual({ x: 0.5, y: 0 });
    }
  });

  it('centres the box on the anchor when it fits', () => {
    const area = { x: 60, y: 0, width: 1160, height: 652 };
    expect(placeCentred(area, { x: 0.5, y: 0.5 }, 200, 40, 20)).toEqual({ x: 60 + 580 - 100, y: 326 - 20 });
  });

  it('moves the box in to keep the padding at the edges', () => {
    const area = { x: 0, y: 13, width: 390, height: 693 };
    expect(placeCentred(area, { x: 0.5, y: 0 }, 260, 36, 20)).toEqual({ x: 65, y: 13 + 20 });
    expect(placeCentred(area, { x: 0.5, y: 1 }, 260, 36, 20)).toEqual({ x: 65, y: 13 + 693 - 20 - 36 });
    expect(placeCentred(area, { x: 1, y: 0 }, 260, 36, 20)).toEqual({ x: 390 - 20 - 260, y: 33 });
  });

  it('centres a box wider than the area', () => {
    const p = placeCentred({ x: 10, y: 0, width: 100, height: 100 }, { x: 0, y: 0.5 }, 140, 20, 20);
    expect(p.x).toBe(10 + (100 - 140) / 2);
  });

  it('on screen, the line clears the winner’s sprite and info block in every layout and size', () => {
    // Winner's box in world px, worst case: the full 96 px sprite box, and the info block
    // as high as PokemonView puts it for a sprite whose first opaque row is row 6.
    const LINE_W = 320; // a long name at 30 px bold
    const LINE_H = 42;
    for (const [layout, size] of [
      [LANDSCAPE, { width: 1280, height: 652 }],
      [LANDSCAPE, { width: 640, height: 292 }], // 1280 × 720 at 200 % zoom
      [PORTRAIT, { width: 390, height: 714 }],
    ] as const) {
      const fit = fitWorld({ x: 0, y: 0, ...size }, layout);
      const area = { x: fit.x, y: fit.y, width: layout.width * fit.scale, height: layout.height * fit.scale };
      for (const winner of ['left', 'right'] as const) {
        const home = layout[winner];
        const half = (96 * layout.spriteScale) / 2;
        const infoTop = Math.max(6, home.y + (6 - 48) * layout.spriteScale - 8 - 66 * layout.textScale);
        const box = {
          top: fit.y + infoTop * fit.scale,
          bottom: fit.y + (home.y + half) * fit.scale,
          left: fit.x + (home.x - Math.max(half, layout.barWidth / 2)) * fit.scale,
          right: fit.x + (home.x + Math.max(half, layout.barWidth / 2)) * fit.scale,
        };
        const p = placeCentred(area, winnerAnchor(layout, winner), LINE_W, LINE_H, 20);
        const clear = p.y + LINE_H <= box.top || p.y >= box.bottom || p.x + LINE_W <= box.left || p.x >= box.right;
        expect(clear, `${layout.orientation} ${size.width} winner ${winner}`).toBe(true);
      }
    }
  });
});

describe('arena (X5)', () => {
  for (const layout of [LANDSCAPE, PORTRAIT]) {
    it(`${layout.orientation}: both fighters stand on the floor, below the horizon`, () => {
      const g = groundOf(layout);
      const { horizonY } = arenaGeometry(layout);
      for (const home of [layout.left, layout.right]) {
        // The top of each platform is below the horizon, and each sprite's centre is above its feet.
        expect(home.y + g.y - g.ry).toBeGreaterThan(horizonY);
      }
      expect(horizonY).toBeGreaterThan(0);
      // The horizon passes behind the upper fighter (between its centre and its feet).
      const upperY = Math.min(layout.left.y, layout.right.y);
      expect(horizonY).toBeGreaterThan(upperY);
      expect(horizonY).toBeLessThan(upperY + g.y);
    });

    it(`${layout.orientation}: floor lines lie inside the world, with gaps that grow towards the viewer`, () => {
      const { horizonY, lines } = arenaGeometry(layout);
      const ys = [horizonY, ...lines];
      const gaps = ys.slice(1).map((y, i) => y - (ys[i] as number));
      for (const gap of gaps) expect(gap).toBeGreaterThan(0);
      for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1] as number);
      expect(lines.at(-1)).toBeLessThan(layout.height);
    });
  }
});

describe('logBand (X6)', () => {
  it('1280 × 720: the strip runs from below the lower platform to the bar, across the battlefield', () => {
    const fit = fitWorld({ x: 0, y: 0, width: 1280, height: 652 }, LANDSCAPE);
    const band = logBand(fit, LANDSCAPE, 652);
    const g = groundOf(LANDSCAPE);
    const platformBottom = fit.y + (LANDSCAPE.left.y + g.y + g.ry) * fit.scale;
    expect(band.y).toBeGreaterThan(platformBottom);
    expect(band.y + band.height).toBe(644);
    // Room for two 15 px lines (about 20 px each).
    expect(band.height).toBeGreaterThanOrEqual(44);
    expect(band.x).toBeCloseTo(fit.x + 8);
    expect(band.width).toBeCloseTo(LANDSCAPE.width * fit.scale - 16);
  });

  it('390 × 844 portrait: room for at least one line', () => {
    const fit = fitWorld({ x: 0, y: 0, width: 390, height: 724 }, PORTRAIT);
    const band = logBand(fit, PORTRAIT, 724);
    expect(band.height).toBeGreaterThanOrEqual(20);
  });

  it('never has a negative height', () => {
    const fit = fitWorld({ x: 0, y: 0, width: 640, height: 290 }, LANDSCAPE);
    expect(logBand(fit, LANDSCAPE, 100).height).toBe(0);
  });
});
