import type { Pokemon, Rng, Side } from './types';
import { TYPE_CHART } from './typeChart';

/** Battle HP: base hp × 3. */
export function battleHp(p: Pokemon): number {
  return p.hp * 3;
}

/**
 * Higher speed attacks first. On a tie, consumes exactly one rng() call:
 * < 0.5 → 'left', otherwise 'right'. No rng call when speeds differ.
 */
export function firstAttacker(left: Pokemon, right: Pokemon, rng: Rng): Side {
  if (left.speed !== right.speed) return left.speed > right.speed ? 'left' : 'right';
  return rng() < 0.5 ? 'left' : 'right';
}

/**
 * Type multiplier of an attack. Each attacker type is multiplied over the defender's types
 * (dual types multiply); the best attacker type wins. Unknown or empty → 1.
 */
export function typeMultiplier(attackerTypes: string[], defenderTypes: string[]): number {
  if (attackerTypes.length === 0) return 1;
  let best = -Infinity;
  for (const atk of attackerTypes) {
    // Own keys only: an inherited name such as "constructor" is an unknown type (×1).
    const row = Object.hasOwn(TYPE_CHART, atk) ? TYPE_CHART[atk] : undefined;
    let m = 1;
    for (const def of defenderTypes) {
      m *= (row && Object.hasOwn(row, def) ? row[def] : undefined) ?? 1;
    }
    if (m > best) best = m;
  }
  return best;
}

/**
 * Damage roll. RNG order is fixed: variance (floor(rng() * 10), 0..9), then crit (rng() < 0.1).
 * The multiplier goes before max(1, …); a crit doubles after that, so a crit is always ≥ 2.
 * An immune hit (mult 0) therefore still deals 1: the task's formula has a floor of 1, and
 * that floor is what guarantees every battle ends (two mutually immune fighters would
 * otherwise never finish). The UI calls such a hit "Почти без ефект…", not "no effect".
 */
export function calcDamage(
  attacker: Pokemon,
  defender: Pokemon,
  rng: Rng,
  mult = 1,
): { damage: number; crit: boolean } {
  const variance = Math.floor(rng() * 10);
  const crit = rng() < 0.1;
  const base = attacker.attack - Math.floor(defender.defense / 2) + variance;
  let damage = Math.max(1, Math.floor(base * mult));
  if (crit) damage *= 2;
  return { damage, crit };
}
