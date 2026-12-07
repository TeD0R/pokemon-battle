// Seeded battles: one number decides the pair and every roll of the battle, so a battle
// can be shared (`?seed=48213`), reported and replayed. Pure, unit-tested.
import { pickTwoIds } from '../api/pokeapi';
import { defaultRng, mulberry32 } from '../battle/rng';
import type { Rng } from '../battle/types';

/** mulberry32 keeps a 32-bit unsigned state, so larger seeds would alias smaller ones. */
export const MAX_SEED = 0xffff_ffff;

/** `?seed=` value → seed; null when absent or not a whole number in 0..MAX_SEED. */
export function parseSeed(raw: string | null): number | null {
  const s = raw?.trim() ?? '';
  if (!/^\d{1,10}$/.test(s)) return null;
  const n = Number(s);
  return n <= MAX_SEED ? n : null;
}

/** A seed for a battle without `?seed`: five digits, easy to read out and type. */
export function randomSeed(rng: Rng = defaultRng): number {
  return 10_000 + Math.min(89_999, Math.floor(rng() * 90_000));
}

export interface BattlePlan {
  seed: number;
  ids: [number, number];
  /** The rng that picked `ids`, handed on to `simulateBattle`. */
  rng: Rng;
}

/**
 * Everything random about one battle comes from `seed`: the pair first, then the same
 * rng drives `simulateBattle`. Planning the same seed again gives the same battle.
 */
export function planBattle(seed: number): BattlePlan {
  const rng = mulberry32(seed);
  return { seed, ids: pickTwoIds(rng), rng };
}
