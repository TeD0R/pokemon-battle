import { describe, expect, it } from 'vitest';
import { fitWorld, flowRows, infoHeight, infoTop, LANDSCAPE, pickOrientation, placeCentred, PORTRAIT, SPRITE_SIZE, winnerAnchor } from '../src/view/layout';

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
    // as high as PokemonView puts it for the tallest sprite of ids 1–151: first opaque row 4
    // (the backs of Charizard and Dragonite; the lowest front row is 5, Pidgeotto; measured
    // 2026-12-07 from all 302 sprites).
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
        const top = home.y + infoTop(layout, winner, (4 - SPRITE_SIZE / 2) * layout.spriteScale);
        const box = {
          top: fit.y + top * fit.scale,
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

describe('info block above a fighter (F39)', () => {
  it('fits above a sprite drawn to the top of its box, for both fighters in both layouts', () => {
    for (const layout of [LANDSCAPE, PORTRAIT]) {
      for (const side of ['left', 'right'] as const) {
        const spriteTop = -(SPRITE_SIZE / 2) * layout.spriteScale; // row 0, relative to the home point
        const top = infoTop(layout, side, spriteTop);
        const label = `${layout.orientation} ${side}`;
        // 8 px above the sprite: the top-edge limit did not move it down onto the sprite.
        expect(top + infoHeight(layout), label).toBeLessThanOrEqual(spriteTop - 8 + 0.5);
        // Inside the world, 6 px from its top edge.
        expect(layout[side].y + top, label).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('stops at the world’s top edge for art taller than the sprite box', () => {
    const top = infoTop(LANDSCAPE, 'right', -LANDSCAPE.right.y);
    expect(LANDSCAPE.right.y + top).toBe(6);
  });
});
