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
    const row = TYPE_CHART[atk];
    let m = 1;
    for (const def of defenderTypes) {
      m *= row?.[def] ?? 1;
    }
    if (m > best) best = m;
  }
  return best;
}

/**
 * Damage roll. RNG order is fixed: variance (floor(rng() * 10), 0..9), then crit (rng() < 0.1).
 * The multiplier goes before max(1, …); a crit doubles after that, so a crit is always ≥ 2.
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
