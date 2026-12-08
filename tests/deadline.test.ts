import { describe, expect, it } from 'vitest';
import { withTimeout } from '../src/app/deadline';

describe('withTimeout', () => {
  it('resolves with the work when it settles first', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 1000)).resolves.toBe('ok');
  });

  it('rejects with the work error when it fails first', async () => {
    const err = new Error('boom');
    await expect(withTimeout(Promise.reject(err), 1000)).rejects.toBe(err);
  });

  it('rejects with a TimeoutError when the work never settles (F45)', async () => {
    const never = new Promise<never>(() => {});
    const t0 = performance.now();
    const err = await withTimeout(never, 30).catch((e: unknown) => e);
    expect(err).toMatchObject({ name: 'TimeoutError' });
    expect(performance.now() - t0).toBeLessThan(1000);
  });

  it('a late failure of the work after the timeout is not an unhandled rejection', async () => {
    let fail!: (e: Error) => void;
    const late = new Promise<never>((_, reject) => {
      fail = reject;
    });
    await expect(withTimeout(late, 10)).rejects.toMatchObject({ name: 'TimeoutError' });
    fail(new Error('late'));
    // Vitest fails the run on an unhandled rejection; give it a tick to surface.
    await Promise.resolve();
  });
});
