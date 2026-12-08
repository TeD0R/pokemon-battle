/**
 * Rejects with a `TimeoutError` (a DOMException, as `AbortSignal.timeout` gives) when `work`
 * has not settled within `ms`. The work itself is not cancelled. Used for the sprite loads,
 * which, unlike the PokeAPI requests, take no abort signal (F45): a stalled request would
 * otherwise leave the loader up and „Нова битка“ locked.
 */
export function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  const signal = AbortSignal.timeout(ms);
  const deadline = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
  return Promise.race([work, deadline]);
}
