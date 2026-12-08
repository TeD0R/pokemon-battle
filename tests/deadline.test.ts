import { describe, expect, it } from 'vitest';
import { loadWithDeadline, pixiForgetter, withTimeout } from '../src/app/deadline';

const never = <T>() => new Promise<T>(() => {});

describe('withTimeout', () => {
  it('resolves with the work when it settles first', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 1000)).resolves.toBe('ok');
  });

  it('rejects with the work error when it fails first', async () => {
    const err = new Error('boom');
    await expect(withTimeout(Promise.reject(err), 1000)).rejects.toBe(err);
  });

  it('rejects with a TimeoutError when the work never settles (F45)', async () => {
    const t0 = performance.now();
    const err = await withTimeout(never(), 30).catch((e: unknown) => e);
    expect(err).toMatchObject({ name: 'TimeoutError' });
    expect(performance.now() - t0).toBeLessThan(1000);
  });

  it('a late failure of the work after the timeout is not an unhandled rejection', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      let fail!: (e: Error) => void;
      const late = new Promise<never>((_, reject) => {
        fail = reject;
      });
      await expect(withTimeout(late, 10)).rejects.toMatchObject({ name: 'TimeoutError' });
      fail(new Error('late'));
      // Node reports an unhandled rejection only after the microtask queue drains: wait a macrotask.
      await new Promise((r) => setTimeout(r, 50));
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});

describe('loadWithDeadline', () => {
  it('returns the load result and forgets nothing when the load finishes in time', async () => {
    const forgotten: string[] = [];
    const out = await loadWithDeadline(['a', 'b'], async (urls) => urls.join('+'), 1000, (u) => forgotten.push(u));
    expect(out).toBe('a+b');
    expect(forgotten).toEqual([]);
  });

  it('on a stalled load: rejects with a TimeoutError and forgets every URL, so a retry starts fresh (F45)', async () => {
    const forgotten: string[] = [];
    const err = await loadWithDeadline(['a', 'b'], () => never(), 30, (u) => forgotten.push(u)).catch((e: unknown) => e);
    expect(err).toMatchObject({ name: 'TimeoutError' });
    expect(forgotten).toEqual(['a', 'b']);
  });

  it('on a failed load: passes the error on after forgetting the URLs', async () => {
    const forgotten: string[] = [];
    const boom = new Error('404');
    await expect(loadWithDeadline(['a'], () => Promise.reject(boom), 1000, (u) => forgotten.push(u))).rejects.toBe(boom);
    expect(forgotten).toEqual(['a']);
  });
});

describe('pixiForgetter', () => {
  it("drops a pending load under the loader's own key, and keeps finished ones", () => {
    const promiseCache: Record<string, unknown> = { 'abs:stalled.png': 'pending', 'abs:done.png': 'loaded' };
    const forget = pixiForgetter({
      cache: { has: (u) => u === 'done.png' },
      promiseCache,
      toKey: (u) => `abs:${u}`,
    });
    forget('stalled.png');
    forget('done.png');
    expect(Object.keys(promiseCache)).toEqual(['abs:done.png']);
  });
});
