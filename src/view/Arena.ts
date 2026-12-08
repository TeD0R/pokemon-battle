import { Graphics } from 'pixi.js';
import { arenaGeometry, groundOf, type WorldLayout } from './layout';
import type { Theme } from './theme';

/**
 * The drawn arena (X5): a floor below a horizon line, a few floor lines for depth, and
 * the two platforms the fighters slide onto.
 * It lives in the world container under the battle, so it scales with it. It is hidden
 * until the first „Нова битка“ (the page opens on an empty stage), then stays for the
 * loading state, every battle and the error state. The floor reaches far past the
 * world's edges, so it meets the screen edges at any aspect ratio (the sky is the stage
 * background).
 */
export class Arena extends Graphics {
  constructor(layout: WorldLayout, theme: Theme) {
    super();
    this.label = 'arena';
    this.draw(layout, theme);
  }

  draw(layout: WorldLayout, theme: Theme): void {
    const { width: w, height: h } = layout;
    const { horizonY, lines } = arenaGeometry(layout);
    const x0 = -3 * w;
    const x1 = 4 * w;
    this.clear().rect(x0, horizonY, x1 - x0, 4 * h).fill(theme.floor);
    this.moveTo(x0, horizonY).lineTo(x1, horizonY).stroke({ width: 2, color: theme.floorLine });
    for (const y of lines) this.moveTo(x0, y).lineTo(x1, y).stroke({ width: 1.5, color: theme.floorLine });
    const g = groundOf(layout);
    for (const home of [layout.left, layout.right]) {
      this.ellipse(home.x, home.y + g.y, g.rx, g.ry).fill(theme.ground);
    }
  }
}
