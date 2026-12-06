// Pure layout maths: the virtual "world" the battle is drawn in, how it fits the
// screen, and how the control buttons flow into rows. No pixi.js import.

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
  right: { x: 585, y: 190 },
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
