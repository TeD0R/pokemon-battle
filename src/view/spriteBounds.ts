import type { Texture } from 'pixi.js';

/**
 * First pixel row (in texture pixels) that has a visible pixel. PokeAPI sprites sit
 * in a 96 × 96 box with varying transparent padding; the name and HP bar are placed
 * just above the drawn Pokémon instead of above the box. Returns `null` when the
 * pixels cannot be read (e.g. a cross-origin image without CORS).
 */
export function opaqueTopRow(texture: Texture): number | null {
  const source = texture.source;
  const resource = source.resource as CanvasImageSource | undefined;
  const w = source.pixelWidth;
  const h = source.pixelHeight;
  if (!resource || !w || !h) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(resource, 0, 0);
    const data = g.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((data[(y * w + x) * 4 + 3] ?? 0) > 16) return y;
      }
    }
    return h;
  } catch {
    return null;
  }
}
