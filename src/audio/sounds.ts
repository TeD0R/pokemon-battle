// Sound ids, files and the small pure rules around them (extra E3). No Web Audio here,
// so it runs in Node tests; the player is `AudioEngine.ts`.

export const SFX_IDS = ['enter', 'attack', 'hit', 'crit', 'super', 'weak', 'faint', 'victory', 'tap', 'error'] as const;
export type SfxId = (typeof SFX_IDS)[number];
export type SoundId = SfxId | 'battle';
export const SOUND_IDS: readonly SoundId[] = [...SFX_IDS, 'battle'];

/** URL of a sound under Vite's `public/` folder; `base` is `import.meta.env.BASE_URL`. */
export function soundUrl(base: string, id: SoundId): string {
  return `${base.endsWith('/') ? base : `${base}/`}audio/${id}.flac`;
}

/**
 * Playback rate for the n-th repeat of a sound: within ±5 %, spread by the golden ratio
 * so neighbours differ, and deterministic so a replay (E1) sounds the same.
 */
export function variedRate(n: number): number {
  const frac = (n * 0.618_033_988_75) % 1;
  return Math.round((1 + 0.05 * (frac * 2 - 1)) * 10_000) / 10_000;
}

/** Sound for an effectiveness word, or null at ×1. An immune hit (×0) uses the weak sound. */
export function effectSound(mult: number): SfxId | null {
  if (mult > 1) return 'super';
  if (mult < 1) return 'weak';
  return null;
}

export const MUTE_KEY = 'pokemon-battle:muted';

/** Remembered mute state; storage that is missing or throws (private mode) means "not muted". */
export function readMuted(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  try {
    return storage?.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeMuted(storage: Pick<Storage, 'setItem'> | null | undefined, muted: boolean): void {
  try {
    storage?.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Storage unavailable: the setting lasts for this page only.
  }
}

/** What the battle code needs from the player; a silent stand-in keeps tests and failures quiet. */
export interface AudioOut {
  /** Create and resume the AudioContext; call from a user gesture. Loads the sounds the first time. */
  unlock(): void;
  play(id: SfxId, rate?: number): void;
  /** Stop every sound effect that is still playing ("Пропусни"). */
  stopSfx(): void;
  startMusic(): void;
  /** Fade the music out over `seconds` and stop it. */
  stopMusic(seconds: number): void;
  /** Starts loading a Pokémon's cry (X7) so it is ready when the fighter enters; null: no cry. */
  loadCry(url: string | null): void;
  /** Plays a loaded cry; one still loading, failed or null stays silent. */
  playCry(url: string | null, rate?: number): void;
}

export const SILENT: AudioOut = {
  unlock() {},
  play() {},
  stopSfx() {},
  startMusic() {},
  stopMusic() {},
  loadCry() {},
  playCry() {},
};
