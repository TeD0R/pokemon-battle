import { gsap } from 'gsap';
import { Container, Graphics } from 'pixi.js';
import { burstSparks, darken } from './feel';

/** Sparks per burst; the pool holds enough for the biggest one. */
export const SPARKS_HIT = 10;
export const SPARKS_CRIT = 16;

/**
 * A fixed set of spark Graphics, created once per battle scene and reused by every hit
 * (one burst at a time: a burst ends long before the next turn's impact). They live in
 * the scene's root, so `BattleScene.destroy()` destroys them with everything else.
 */
export class ParticlePool extends Container {
  private readonly sparks: Graphics[] = [];

  constructor(size = SPARKS_CRIT) {
    super();
    this.label = 'particles';
    for (let i = 0; i < size; i++) {
      const g = new Graphics();
      g.visible = false;
      this.sparks.push(g);
    }
    this.addChild(...this.sparks);
  }

  /**
   * Adds a burst at (`x`, `y`) to `tl` at `at`: `n` sparks in `color` fly out, shrink and
   * fade, then hide again. Everything is on the timeline, so ×2 and "Пропусни" apply.
   */
  burst(tl: gsap.core.Timeline, at: string, x: number, y: number, color: number, n: number, away: number): void {
    const outline = darken(color, 0.6);
    burstSparks(Math.min(n, this.sparks.length), away).forEach((s, i) => {
      const g = this.sparks[i];
      if (!g) return;
      tl.call(
        () => {
          g.clear().circle(0, 0, s.r).fill(color).stroke({ width: 1.5, color: outline });
          g.position.set(x, y);
          g.scale.set(1);
          g.alpha = 1;
          g.visible = true;
        },
        undefined,
        at,
      )
        .to(g, { x: x + s.dx, y: y + s.dy, duration: 0.45, ease: 'power2.out' }, at)
        .to(g.scale, { x: 0.35, y: 0.35, duration: 0.45, ease: 'power1.in' }, at)
        .to(g, { alpha: 0, duration: 0.25, ease: 'power1.in' }, `${at}+=0.2`)
        .set(g, { visible: false }, `${at}+=0.45`);
    });
  }

  /**
   * Reduced motion: no flying sparks, one soft disc that fades in and out in place.
   * Uses the first spark of the pool.
   */
  flash(tl: gsap.core.Timeline, at: string, x: number, y: number, color: number): void {
    const g = this.sparks[0];
    if (!g) return;
    tl.call(
      () => {
        g.clear().circle(0, 0, 34).fill(color);
        g.position.set(x, y);
        g.scale.set(1);
        g.alpha = 0;
        g.visible = true;
      },
      undefined,
      at,
    )
      .to(g, { alpha: 0.55, duration: 0.08, ease: 'none' }, at)
      .to(g, { alpha: 0, duration: 0.16, ease: 'power1.in' }, `${at}+=0.08`)
      .set(g, { visible: false }, `${at}+=0.24`);
  }

  /** Hide every spark (after "Пропусни" jumps to the end). */
  reset(): void {
    for (const g of this.sparks) {
      gsap.killTweensOf(g);
      gsap.killTweensOf(g.scale);
      g.visible = false;
    }
  }
}
