// Deadlines for loads that take no abort signal (F45). Pixi-free, so it is tested in plain Node.

/**
 * Rejects with a `TimeoutError` (a DOMException, as `AbortSignal.timeout` gives) when `work`
 * has not settled within `ms`. The work itself is not cancelled: Pixi's loader takes no
 * abort signal, so a stalled request stays open until the browser gives up on it (F47).
 */
export function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  const signal = AbortSignal.timeout(ms);
  const deadline = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
  return Promise.race([work, deadline]);
}

/**
 * `load(urls)` with a deadline. On a timeout or a failure, `forget` runs for every URL before
 * the error is passed on, so „Опитай пак“ sends fresh requests instead of joining a stalled one.
 */
export async function loadWithDeadline<T>(
  urls: string[],
  load: (urls: string[]) => Promise<T>,
  ms: number,
  forget: (url: string) => void,
): Promise<T> {
  try {
    return await withTimeout(load(urls), ms);
  } catch (err) {
    for (const url of urls) forget(url);
    throw err;
  }
}

/** The parts of Pixi's `Assets` that `pixiForgetter` touches. */
export interface PixiLoadCaches {
  /** Finished loads, by the URL as requested (`Assets.cache`). */
  cache: { has(url: string): boolean };
  /** Loads in flight and finished, by the loader's key (`Assets.loader.promiseCache`). */
  promiseCache: Record<string, unknown>;
  /** The loader's key for a URL: Pixi's loader uses `path.toAbsolute(src)`. */
  toKey(url: string): string;
}

/** Forgets a load that has not finished, so the next `Assets.load` of the URL starts a new request. */
export function pixiForgetter(c: PixiLoadCaches): (url: string) => void {
  return (url) => {
    if (!c.cache.has(url)) delete c.promiseCache[c.toKey(url)];
  };
}
