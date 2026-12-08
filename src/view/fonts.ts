/** System font stack: renders Cyrillic everywhere and needs no web-font load. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';

let worldTextRes: number | undefined;

/**
 * Resolution for text inside the scaled world container: device pixel ratio × world
 * scale, so names and numbers stay sharp when the world is scaled up. `undefined` = auto.
 */
export function worldTextResolution(): number | undefined {
  return worldTextRes;
}

export function setWorldTextResolution(value: number | undefined): void {
  worldTextRes = value;
}
