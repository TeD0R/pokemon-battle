import { Container } from 'pixi.js';
import type { Button } from './Button';
import { flowRows } from './layout';

const GAP = 12;
const MARGIN = 12;

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Screen-space row of buttons along the bottom edge (not world-scaled, so the
 * 44 px hit targets stay 44 px). Wraps into rows when narrow; respects the
 * safe-area insets.
 */
export class ControlsBar extends Container {
  constructor(private readonly buttons: Button[]) {
    super();
    this.label = 'controls-bar';
    this.addChild(...buttons);
  }

  /** Lays the buttons out for a screen of `width × height`; returns the bar's top edge. */
  layout(width: number, height: number, insets: Insets): number {
    const visible = this.buttons.filter((b) => b.visible);
    const available = width - insets.left - insets.right - MARGIN * 2;
    const rowHeight = visible[0]?.buttonHeight ?? 44;
    const flow = flowRows(
      visible.map((b) => b.buttonWidth),
      rowHeight,
      available,
      GAP,
    );
    visible.forEach((b, i) => {
      const p = flow.items[i];
      if (p) b.position.set(Math.round(p.x), Math.round(p.y));
    });
    const top = height - insets.bottom - MARGIN - flow.height;
    this.position.set(insets.left + MARGIN, Math.round(top));
    return top - MARGIN;
  }
}
