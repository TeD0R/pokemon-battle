/// <reference types="gsap" />

export type PlayResult = 'complete' | 'interrupt';

/**
 * Awaitable GSAP animation. A plain `await tl` never settles when the timeline is
 * killed; this resolves on `onComplete` and on `onInterrupt` (kill), so the battle
 * loop can never hang. Callers must still check their generation token afterwards.
 */
export function play(anim: gsap.core.Animation): Promise<PlayResult> {
  return new Promise((resolve) => {
    anim.eventCallback('onComplete', () => resolve('complete'));
    anim.eventCallback('onInterrupt', () => resolve('interrupt'));
  });
}

/** Remembers every top-level animation an owner starts, so cleanup can kill them all. */
export class AnimationTracker {
  private readonly anims = new Set<gsap.core.Animation>();

  add<T extends gsap.core.Animation>(anim: T): T {
    this.anims.add(anim);
    return anim;
  }

  killAll(): void {
    for (const anim of this.anims) anim.kill();
    this.anims.clear();
  }
}
