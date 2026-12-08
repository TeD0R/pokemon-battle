import type { Graphics } from 'pixi.js';

/**
 * Speaker icon for the sound button, about 22 × 18 px, centred at (0, 0): sound waves
 * when on, a cross when off, so the state shows by shape, not colour.
 */
export function drawSpeaker(g: Graphics, color: number, on: boolean): void {
  // Box and cone.
  g.poly([-10, -4, -5, -4, 1, -9, 1, 9, -5, 4, -10, 4]).fill(color);
  if (on) {
    g.arc(2, 0, 5, -Math.PI / 3.2, Math.PI / 3.2).stroke({ width: 2, color, cap: 'round' });
    g.arc(2, 0, 9.5, -Math.PI / 3.2, Math.PI / 3.2).stroke({ width: 2, color, cap: 'round' });
  } else {
    g.moveTo(5, -4).lineTo(12, 4).moveTo(12, -4).lineTo(5, 4).stroke({ width: 2, color, cap: 'round' });
  }
}
