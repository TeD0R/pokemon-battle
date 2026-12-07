// Pure layout maths: the virtual "world" the battle is drawn in, how it fits the
// screen, and how the control buttons flow into rows. No pixi.js import.
import type { Side } from '../battle/types';

export type Orientation = 'landscape' | 'portrait';

export interface Point {
  x: number;
  y: number;
}

/** A virtual battlefield; all tweens use these coordinates, the world container scales them. */
export interface WorldLayout {
  orientation: Orientation;
  width: number;
  height: number;
  /** Sprite centre of each fighter. */
  left: Point;
  right: Point;
  /** Sprite scale (PokeAPI sprites are 96 × 96). */
  spriteScale: number;
  /** HP bar width. */
  barWidth: number;
  /** Multiplier for world font sizes (portrait is shown smaller on phones). */
  textScale: number;
}

export const LANDSCAPE: WorldLayout = {
  orientation: 'landscape',
  width: 800,
  height: 450,
  left: { x: 215, y: 300 },
  // Low enough that the info block fits above a sprite drawn to the top of its box (F39).
  right: { x: 585, y: 212 },
  spriteScale: 2.75,
  barWidth: 180,
  textScale: 1,
};

/** Portrait keeps world text ≥ 12 px on a 390 px wide phone (scale ≈ 0.87). */
export const PORTRAIT: WorldLayout = {
  orientation: 'portrait',
  width: 450,
  height: 800,
  left: { x: 145, y: 600 },
  right: { x: 300, y: 285 },
  spriteScale: 3.2,
  barWidth: 180,
  textScale: 1.15,
};

/** PokeAPI sprites are 96 × 96. */
export const SPRITE_SIZE = 96;

/** A fighter's ground line (its feet) below its home point, and its platform's radii. */
export function groundOf(layout: WorldLayout): { y: number; rx: number; ry: number } {
  const size = SPRITE_SIZE * layout.spriteScale;
  const rx = size / 2.6;
  return { y: (size / 2) * 0.62, rx, ry: rx * 0.22 };
}

/**
 * The drawn arena (X5): a horizon a little above the upper fighter's platform, so both
 * fighters stand on the floor, and floor lines whose gaps grow towards the viewer.
 */
export function arenaGeometry(layout: WorldLayout): { horizonY: number; lines: number[] } {
  const g = groundOf(layout);
  const upperY = Math.min(layout.left.y, layout.right.y);
  const horizonY = Math.round(upperY + g.y - g.ry * 3);
  const depth = layout.height - horizonY;
  const lines = [0.08, 0.22, 0.42, 0.68].map((f) => Math.round(horizonY + depth * f));
  return { horizonY, lines };
}

/** Height of a fighter's info block (name, HP bar and "HP x / y"), in world px. */
export function infoHeight(layout: WorldLayout): number {
  return Math.round(66 * layout.textScale);
}

/**
 * Top of a fighter's info block, relative to its home point: 8 above the drawn Pokémon
 * (`contentTop`, also relative to the home point), and never closer than 6 to the
 * world's top edge. The layouts leave room for a sprite drawn to the very top of its
 * box, so the edge limit only matters for art taller than that.
 */
export function infoTop(layout: WorldLayout, side: Side, contentTop: number): number {
  return Math.max(6 - layout[side].y, Math.round(contentTop - 8 - infoHeight(layout)));
}

/**
 * Scale for an animated sprite (X9) of `width × height` px: the still sprites' scale, or
 * less when the GIF, standing on the ground line, would reach past the still sprite's
 * 96 × 96 box (above it or to its sides). The layout rules made for the still sprites (the
 * info block above, F39; the winner line, F32) then hold for GIFs too. Of ids 1–151,
 * 13 front and 18 back GIFs are drawn smaller, most by less than a tenth.
 */
export function gifScale(layout: WorldLayout, width: number, height: number): number {
  const above = SPRITE_SIZE / 2 + groundOf(layout).y / layout.spriteScale; // box px above the ground line
  return layout.spriteScale * Math.min(1, above / height, SPRITE_SIZE / width);
}

export function pickOrientation(width: number, height: number): Orientation {
  return height > width ? 'portrait' : 'landscape';
}

export function layoutFor(orientation: Orientation): WorldLayout {
  return orientation === 'portrait' ? PORTRAIT : LANDSCAPE;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Scale and offset that fit the virtual world into `area`, centred, aspect kept. */
export function fitWorld(area: Rect, world: WorldLayout): { scale: number; x: number; y: number } {
  const scale = Math.max(0.01, Math.min(area.width / world.width, area.height / world.height));
  return {
    scale,
    x: area.x + (area.width - world.width * scale) / 2,
    y: area.y + (area.height - world.height * scale) / 2,
  };
}

/**
 * The battle log's strip (X6), in screen pixels: across the battlefield, from just below
 * the lower fighter's platform down to `bottom` (the top of the controls bar).
 */
export function logBand(fit: { scale: number; x: number; y: number }, layout: WorldLayout, bottom: number, pad = 8): Rect {
  const g = groundOf(layout);
  const lowerY = Math.max(layout.left.y, layout.right.y);
  const top = fit.y + (lowerY + g.y + g.ry) * fit.scale + pad;
  return { x: fit.x + pad, y: top, width: layout.width * fit.scale - 2 * pad, height: Math.max(0, bottom - pad - top) };
}

/** A point as fractions (0..1) of the battlefield's width and height, so it survives rescaling. */
export interface Anchor {
  x: number;
  y: number;
}

/**
 * Where "X печели!" goes: centred, at the edge on the loser's side. The fighters stand
 * one high and one low, so the edge beyond the fainted loser is empty. A fixed top edge
 * covered the winner's own name and HP bar whenever the upper fighter won (F32).
 */
export function winnerAnchor(layout: WorldLayout, winner: Side): Anchor {
  const upper: Side = layout.left.y < layout.right.y ? 'left' : 'right';
  return { x: 0.5, y: winner === upper ? 1 : 0 };
}

/**
 * Top-left corner of a `w × h` box centred on `anchor` inside `area`, moved in to keep
 * `pad` from the edges. A box larger than the area is centred in it.
 */
export function placeCentred(area: Rect, anchor: Anchor, w: number, h: number, pad: number): Point {
  const clamp = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  return {
    x: clamp(area.x + anchor.x * area.width - w / 2, area.x + pad, area.x + area.width - pad - w),
    y: clamp(area.y + anchor.y * area.height - h / 2, area.y + pad, area.y + area.height - pad - h),
  };
}

export interface FlowItem {
  x: number;
  y: number;
}

/**
 * Lays items of the given widths into centred rows no wider than `maxWidth`,
 * wrapping when needed. Returns each item's top-left corner and the total height.
 */
export function flowRows(
  widths: number[],
  itemHeight: number,
  maxWidth: number,
  gap: number,
): { items: FlowItem[]; height: number; width: number } {
  const rows: number[][] = [];
  let row: number[] = [];
  let rowWidth = 0;
  widths.forEach((w, i) => {
    const next = row.length === 0 ? w : rowWidth + gap + w;
    if (row.length > 0 && next > maxWidth) {
      rows.push(row);
      row = [i];
      rowWidth = w;
    } else {
      row.push(i);
      rowWidth = next;
    }
  });
  if (row.length > 0) rows.push(row);

  const items: FlowItem[] = new Array(widths.length);
  let widest = 0;
  rows.forEach((r, rowIndex) => {
    const total = r.reduce((sum, i) => sum + (widths[i] ?? 0), 0) + gap * (r.length - 1);
    widest = Math.max(widest, total);
    let x = (maxWidth - total) / 2;
    for (const i of r) {
      items[i] = { x, y: rowIndex * (itemHeight + gap) };
      x += (widths[i] ?? 0) + gap;
    }
  });
  const height = rows.length === 0 ? 0 : rows.length * itemHeight + (rows.length - 1) * gap;
  return { items, height, width: widest };
}
