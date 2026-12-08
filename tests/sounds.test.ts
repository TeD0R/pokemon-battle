import { describe, expect, it } from 'vitest';
import { effectSound, MUTE_KEY, readMuted, SOUND_IDS, soundUrl, variedRate, writeMuted } from '../src/audio/sounds';

describe('soundUrl', () => {
  it('joins the base path and the id', () => {
    expect(soundUrl('/', 'hit')).toBe('/audio/hit.flac');
    expect(soundUrl('/pokemon-battle/', 'battle')).toBe('/pokemon-battle/audio/battle.flac');
    expect(soundUrl('/pokemon-battle', 'tap')).toBe('/pokemon-battle/audio/tap.flac');
  });

  it('has one file per sound, the music loop included', () => {
    expect(new Set(SOUND_IDS).size).toBe(11);
    expect(SOUND_IDS).toContain('battle');
  });
});

describe('variedRate', () => {
  it('stays within ±5 % and differs between neighbours', () => {
    const rates = Array.from({ length: 50 }, (_, i) => variedRate(i));
    for (const r of rates) {
      expect(r).toBeGreaterThanOrEqual(0.95);
      expect(r).toBeLessThanOrEqual(1.05);
    }
    for (let i = 1; i < rates.length; i++) expect(Math.abs((rates[i] ?? 0) - (rates[i - 1] ?? 0))).toBeGreaterThan(0.005);
  });

  it('is deterministic, so a replay sounds the same', () => {
    expect(variedRate(7)).toBe(variedRate(7));
  });
});

describe('effectSound', () => {
  it('maps the multiplier like the floating words', () => {
    expect(effectSound(2)).toBe('super');
    expect(effectSound(0.5)).toBe('weak');
    expect(effectSound(0)).toBe('weak');
    expect(effectSound(1)).toBeNull();
  });
});

describe('mute storage', () => {
  it('round-trips through storage', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    expect(readMuted(storage)).toBe(false);
    writeMuted(storage, true);
    expect(store.get(MUTE_KEY)).toBe('1');
    expect(readMuted(storage)).toBe(true);
    writeMuted(storage, false);
    expect(readMuted(storage)).toBe(false);
  });

  it('treats missing or throwing storage as not muted, and does not throw', () => {
    const broken = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(readMuted(null)).toBe(false);
    expect(readMuted(broken)).toBe(false);
    expect(() => writeMuted(broken, true)).not.toThrow();
  });
});
