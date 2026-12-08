// X9: animated Black/White sprites, opt-in with `?animated`. The browser decodes the GIFs
// (`ImageDecoder`, which composites each frame correctly) and pixi.js/gif plays them. The
// player loads only when the flag is on (a dynamic import), so the default bundle stays as
// it was. pixi's own GIF decoder is not used: in pixi.js 8.23, disposal method 2 clears the
// whole canvas instead of the frame's rectangle, which cuts parts off sprites that update
// only a patch per frame (Machamp's legs disappear).
import { Assets, CanvasSource, Texture, path } from 'pixi.js';
import type { GifSource, GifSprite } from 'pixi.js/gif';
import { loadWithDeadline, pixiForgetter } from '../app/deadline';

/** What a sprite URL loads as: a texture, or a GIF when `?animated` is on. */
export type SpriteArt = Texture | GifSource;

type GifModule = typeof import('pixi.js/gif');
let gifModule: GifModule | null = null;
/** Decoded GIFs by URL; a failed decode is dropped, so a retry decodes again. */
const gifs = new Map<string, Promise<GifSource>>();
/** GIFs whose decode has finished; the others are dropped after a sprite timeout. */
const decodedGifs = new Set<string>();

/** Sprites get the same deadline as each PokeAPI request. */
const SPRITE_TIMEOUT_MS = 8000;

/**
 * Loads the GIF player. False when the browser cannot decode GIF frames itself (no
 * `ImageDecoder`, e.g. Safari): the caller then keeps the still sprites.
 */
export async function enableGifSprites(): Promise<boolean> {
  const decoder = globalThis.ImageDecoder;
  if (typeof decoder !== 'function' || !(await decoder.isTypeSupported('image/gif'))) return false;
  gifModule = await import('pixi.js/gif');
  return true;
}

/** A playing (or, under reduced motion, still) GIF sprite. */
export function gifSprite(source: GifSource, playing: boolean): GifSprite {
  if (!gifModule) throw new Error('GIF sprites are not enabled');
  return new gifModule.GifSprite({ source, autoPlay: playing, loop: true });
}

/**
 * `Assets.load` for still sprites; `.gif` URLs are decoded here (only after `enableGifSprites`).
 * With a deadline (F45): a stalled request ends in the sprite error and „Опитай пак“ instead
 * of an endless loader.
 */
export function loadSpriteArt(urls: string[]): Promise<Record<string, SpriteArt>> {
  // A timed-out request is still pending in Pixi's loader (or in `gifs`), which would hand
  // the same stalled promise to „Опитай пак“; forget it, so the retry sends a fresh request.
  const forgetStill = pixiForgetter({
    cache: Assets.cache,
    promiseCache: Assets.loader.promiseCache,
    toKey: (url) => path.toAbsolute(url),
  });
  const forget = (url: string): void => {
    forgetStill(url);
    if (!decodedGifs.has(url)) gifs.delete(url);
  };
  return loadWithDeadline(urls, loadAll, SPRITE_TIMEOUT_MS, forget);
}

async function loadAll(urls: string[]): Promise<Record<string, SpriteArt>> {
  const isGif = (u: string) => gifModule !== null && /\.gif$/i.test(u);
  const stills = urls.filter((u) => !isGif(u));
  const [textures, animated] = await Promise.all([
    stills.length > 0 ? Assets.load<Texture>(stills) : Promise.resolve({} as Record<string, Texture>),
    Promise.all(urls.filter(isGif).map(async (u) => [u, await loadGif(u)] as const)),
  ]);
  return { ...textures, ...Object.fromEntries(animated) };
}

function loadGif(url: string): Promise<GifSource> {
  let pending = gifs.get(url);
  if (!pending) {
    pending = decodeGif(url);
    gifs.set(url, pending);
    const own = pending;
    // Identity checks: a decode that was dropped after a timeout must not touch its successor.
    own.then(
      () => {
        if (gifs.get(url) === own) decodedGifs.add(url);
      },
      () => {
        if (gifs.get(url) === own) gifs.delete(url);
      },
    );
  }
  return pending;
}

/** GIFs with no or a tiny frame delay play at 10 fps in browsers; do the same. */
const MIN_DELAY_MS = 20;
const DEFAULT_DELAY_MS = 100;

async function decodeGif(url: string): Promise<GifSource> {
  if (!gifModule) throw new Error('GIF sprites are not enabled');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GIF HTTP ${res.status}`);
  const decoder = new ImageDecoder({ data: await res.arrayBuffer(), type: 'image/gif' });
  try {
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack?.frameCount ?? 1;
    const frames = [];
    let time = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      const canvas = document.createElement('canvas');
      canvas.width = image.displayWidth;
      canvas.height = image.displayHeight;
      canvas.getContext('2d')?.drawImage(image, 0, 0);
      const ms = (image.duration ?? 0) / 1000; // microseconds
      image.close();
      const delay = ms < MIN_DELAY_MS ? DEFAULT_DELAY_MS : ms;
      frames.push({ start: time, end: time + delay, texture: new Texture({ source: new CanvasSource({ resource: canvas }) }) });
      time += delay;
    }
    return new gifModule.GifSource(frames);
  } finally {
    decoder.close();
  }
}
