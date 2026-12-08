import { describe, expect, it } from 'vitest';
import { mapPokemon } from '../src/api/pokeapi';
import { MAX_SEED, parseSeed, planBattle, randomSeed, seedQueue } from '../src/app/seed';
import { simulateBattle } from '../src/battle/engine';
import pikachuJson from './fixtures/pokemon-25.json';
import mrMimeJson from './fixtures/pokemon-122.json';

const pikachu = mapPokemon(pikachuJson);
const mrMime = mapPokemon(mrMimeJson);

/** Plans a battle and runs it with the two fixtures (the ids only decide what gets fetched). */
function run(seed: number) {
  const plan = planBattle(seed);
  return { ids: plan.ids, turns: simulateBattle(pikachu, mrMime, plan.rng).turns };
}

describe('planBattle', () => {
  it('same seed → same ids and identical turns', () => {
    const a = run(42);
    const b = run(42);
    expect(b.ids).toEqual(a.ids);
    expect(b.turns).toEqual(a.turns);
    expect(a.turns.length).toBeGreaterThan(1);
  });

  it('a different seed gives a different battle', () => {
    const a = run(42);
    const b = run(43);
    expect(b.ids).not.toEqual(a.ids);
    expect(b.turns).not.toEqual(a.turns);
  });

  it('ids are two distinct values in 1..151 for many seeds', () => {
    const pairs = new Set<string>();
    for (let seed = 0; seed < 500; seed++) {
      const [x, y] = planBattle(seed).ids;
      expect(x).not.toBe(y);
      for (const id of [x, y]) {
        expect(id).toBeGreaterThanOrEqual(1);
        expect(id).toBeLessThanOrEqual(151);
      }
      pairs.add(`${x}-${y}`);
    }
    // Neighbouring seeds must not collapse onto a few pairs.
    expect(pairs.size).toBeGreaterThan(450);
  });

  it('the battle continues the rng that picked the ids', () => {
    // Replanning gives a fresh rng: a retry or replay after a battle starts from the same point.
    const plan = planBattle(7);
    const first = simulateBattle(pikachu, mrMime, plan.rng).turns;
    expect(simulateBattle(pikachu, mrMime, planBattle(7).rng).turns).toEqual(first);
    // Reusing the consumed rng would not.
    expect(simulateBattle(pikachu, mrMime, plan.rng).turns).not.toEqual(first);
  });
});

describe('parseSeed', () => {
  it('accepts whole numbers in 0..MAX_SEED', () => {
    expect(parseSeed('0')).toBe(0);
    expect(parseSeed('42')).toBe(42);
    expect(parseSeed(' 48213 ')).toBe(48213);
    expect(parseSeed('007')).toBe(7);
    expect(parseSeed(String(MAX_SEED))).toBe(MAX_SEED);
  });

  it('rejects anything else', () => {
    for (const raw of [null, '', ' ', '-1', '1.5', '1e3', '0x10', 'abc', '42abc', String(MAX_SEED + 1), '99999999999']) {
      expect(parseSeed(raw), String(raw)).toBeNull();
    }
  });
});

describe('randomSeed', () => {
  it('is a five-digit number at both ends of the rng range', () => {
    expect(randomSeed(() => 0)).toBe(10_000);
    expect(randomSeed(() => 0.999_999_999)).toBe(99_999);
    expect(randomSeed(() => 1)).toBe(99_999);
    expect(randomSeed(() => 0.5)).toBe(55_000);
  });

  it('parses back to itself', () => {
    for (let i = 0; i < 100; i++) {
      const s = randomSeed();
      expect(parseSeed(String(s))).toBe(s);
    }
  });
});

describe('seedQueue (X10)', () => {
  it('gives the ?seed one first, then drawn ones; peek shows the next without using it', () => {
    const drawn = [111, 222, 333];
    const q = seedQueue(42, () => drawn.shift() ?? -1);
    expect(q.peek()).toBe(42);
    expect(q.peek()).toBe(42);
    expect(q.next()).toBe(42);
    expect(q.peek()).toBe(111);
    expect(q.next()).toBe(111);
    expect(q.next()).toBe(222);
    expect(q.peek()).toBe(333);
  });

  it('without ?seed starts with a drawn seed', () => {
    let n = 0;
    const q = seedQueue(null, () => ++n);
    expect(q.peek()).toBe(1);
    expect(q.next()).toBe(1);
    expect(q.next()).toBe(2);
  });

  it('defaults to five-digit random seeds', () => {
    const q = seedQueue(null);
    for (let i = 0; i < 20; i++) expect(String(q.next())).toMatch(/^[1-9]\d{4}$/);
  });
});
