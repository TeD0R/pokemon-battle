import type { BattleResult, Fighter, Pokemon, Rng, Side, TurnEvent } from './types';
import { battleHp, calcDamage, firstAttacker, typeMultiplier } from './rules';

export interface SimulateOptions {
  /** Default true. When false every hit uses multiplier 1. */
  typeEffectiveness?: boolean;
}

/** Runs one full battle up front and returns every hit. Pure: all randomness comes from `rng`. */
export function simulateBattle(
  left: Pokemon,
  right: Pokemon,
  rng: Rng,
  opts: SimulateOptions = {},
): BattleResult {
  const useTypes = opts.typeEffectiveness ?? true;
  const leftFighter: Fighter = { side: 'left', pokemon: left, maxHp: battleHp(left) };
  const rightFighter: Fighter = { side: 'right', pokemon: right, maxHp: battleHp(right) };
  const fighters: Record<Side, Fighter> = { left: leftFighter, right: rightFighter };
  const hp: Record<Side, number> = { left: leftFighter.maxHp, right: rightFighter.maxHp };

  const first = firstAttacker(left, right, rng);
  const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');

  // Every hit deals at least 1, so the battle must end within the total HP of both sides.
  const cap = leftFighter.maxHp + rightFighter.maxHp;
  const turns: TurnEvent[] = [];
  let attacker: Side = first;

  while (turns.length < cap) {
    const defender = other(attacker);
    const atkPoke = fighters[attacker].pokemon;
    const defPoke = fighters[defender].pokemon;
    const mult = useTypes ? typeMultiplier(atkPoke.types, defPoke.types) : 1;
    const { damage, crit } = calcDamage(atkPoke, defPoke, rng, mult);
    hp[defender] = Math.max(0, hp[defender] - damage);
    turns.push({ attacker, defender, damage, crit, mult, hpAfter: hp[defender] });
    if (hp[defender] === 0) {
      return { left: leftFighter, right: rightFighter, first, turns, winner: attacker };
    }
    attacker = defender;
  }

  throw new Error(`simulateBattle: no winner after ${cap} turns (invariant violated)`);
}
