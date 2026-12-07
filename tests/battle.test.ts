import { describe, expect, it } from 'vitest';
import type { Pokemon, Rng } from '../src/battle/types';
import { mulberry32, defaultRng } from '../src/battle/rng';
import { TYPE_CHART } from '../src/battle/typeChart';
import { battleHp, calcDamage, firstAttacker, typeMultiplier } from '../src/battle/rules';
import { simulateBattle } from '../src/battle/engine';

const ALL_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];

/** Returns the given values in order; throws when exhausted, so rng consumption is exact. */
function seq(...values: number[]): Rng {
  let i = 0;
  return () => {
    if (i >= values.length) throw new Error(`seq exhausted after ${values.length} calls`);
    return values[i++] as number;
  };
}

function mon(over: Partial<Pokemon> = {}): Pokemon {
  return {
    id: 1,
    name: 'test',
    displayName: 'Test',
    hp: 50,
    attack: 50,
    defense: 0,
    speed: 50,
    front: '',
    back: null,
    types: ['normal'],
    cry: null,
    animFront: null,
    animBack: null,
    ...over,
  };
}

describe('typeChart sanity', () => {
  it('holds the known matchups', () => {
    expect(typeMultiplier(['fire'], ['grass'])).toBe(2);
    expect(typeMultiplier(['water'], ['fire'])).toBe(2);
    expect(typeMultiplier(['normal'], ['ghost'])).toBe(0);
    expect(typeMultiplier(['ghost'], ['normal'])).toBe(0);
    expect(typeMultiplier(['electric'], ['ground'])).toBe(0);
    expect(typeMultiplier(['fire'], ['water'])).toBe(0.5);
  });

  it('covers all 18 attacking types, with only non-1 values', () => {
    expect(Object.keys(TYPE_CHART).length).toBeGreaterThan(0);
    for (const row of Object.values(TYPE_CHART)) {
      for (const m of Object.values(row)) expect([0, 0.5, 2]).toContain(m);
    }
    expect(ALL_TYPES).toHaveLength(18);
    expect(Object.keys(TYPE_CHART).sort()).toEqual([...ALL_TYPES].sort());
    for (const row of Object.values(TYPE_CHART)) {
      for (const def of Object.keys(row)) expect(ALL_TYPES).toContain(def);
    }
  });

  it('ignores inherited object keys as type names', () => {
    expect(typeMultiplier(['constructor'], ['ghost'])).toBe(1);
    expect(typeMultiplier(['normal'], ['constructor'])).toBe(1);
  });
});

describe('battleHp', () => {
  it('is base hp × 3', () => {
    expect(battleHp(mon({ hp: 45 }))).toBe(135);
  });
});

describe('damage floor and variance', () => {
  it('min-1 floor: attack 1 vs defense 255 → damage 1', () => {
    const r = calcDamage(mon({ attack: 1 }), mon({ defense: 255 }), seq(0, 0.5));
    expect(r).toEqual({ damage: 1, crit: false });
  });

  it('variance rng 0 → +0 and rng 0.9999 → +9', () => {
    const low = calcDamage(mon({ attack: 50 }), mon({ defense: 0 }), seq(0, 0.5));
    expect(low.damage).toBe(50);
    const high = calcDamage(mon({ attack: 50 }), mon({ defense: 0 }), seq(0.9999, 0.5));
    expect(high.damage).toBe(59);
  });

  it('defense is halved and floored', () => {
    // 50 − floor(21 / 2) + 0 = 40
    expect(calcDamage(mon({ attack: 50 }), mon({ defense: 21 }), seq(0, 0.5)).damage).toBe(40);
  });
});

describe('firstAttacker tie-break', () => {
  it('equal speed, rng 0.2 → left', () => {
    expect(firstAttacker(mon({ speed: 80 }), mon({ speed: 80 }), seq(0.2))).toBe('left');
  });

  it('equal speed, rng 0.7 → right', () => {
    expect(firstAttacker(mon({ speed: 80 }), mon({ speed: 80 }), seq(0.7))).toBe('right');
  });

  it('different speeds consume no rng', () => {
    expect(firstAttacker(mon({ speed: 90 }), mon({ speed: 40 }), seq())).toBe('left');
    expect(firstAttacker(mon({ speed: 40 }), mon({ speed: 90 }), seq())).toBe('right');
  });
});

describe('crit', () => {
  it('crit roll 0.05 doubles damage and sets crit', () => {
    const r = calcDamage(mon({ attack: 50 }), mon({ defense: 0 }), seq(0, 0.05));
    expect(r).toEqual({ damage: 100, crit: true });
  });

  it('crit roll 0.1 is not a crit', () => {
    const r = calcDamage(mon({ attack: 50 }), mon({ defense: 0 }), seq(0, 0.1));
    expect(r).toEqual({ damage: 50, crit: false });
  });

  it('crit on a min-1 hit gives 2', () => {
    const r = calcDamage(mon({ attack: 1 }), mon({ defense: 255 }), seq(0, 0.05));
    expect(r).toEqual({ damage: 2, crit: true });
  });
});

describe('multiplier applied before max(1, …)', () => {
  it('base 1 × 0.5 → 1, not 0', () => {
    expect(calcDamage(mon({ attack: 1 }), mon({ defense: 0 }), seq(0, 0.5), 0.5).damage).toBe(1);
  });

  // The task's floor of 1 also applies to an immune hit; it keeps every battle finite.
  it('mult 0 (immune) → still 1', () => {
    expect(calcDamage(mon({ attack: 50 }), mon({ defense: 0 }), seq(0, 0.5), 0).damage).toBe(1);
  });

  it('base 10 × 2 → 20', () => {
    expect(calcDamage(mon({ attack: 10 }), mon({ defense: 0 }), seq(0, 0.5), 2).damage).toBe(20);
  });

  it('base 3 × 0.5 → 1 (floor)', () => {
    expect(calcDamage(mon({ attack: 3 }), mon({ defense: 0 }), seq(0, 0.5), 0.5).damage).toBe(1);
  });
});

describe('simulateBattle', () => {
  it('turns strictly alternate, starting from first', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const res = simulateBattle(mon({ speed: 60 }), mon({ speed: 60, types: ['water'] }), mulberry32(seed));
      res.turns.forEach((t, i) => {
        const expected = i % 2 === 0 ? res.first : res.first === 'left' ? 'right' : 'left';
        expect(t.attacker).toBe(expected);
        expect(t.defender).not.toBe(t.attacker);
      });
    }
  });

  it('HP reaches exactly 0 only on the last turn, never negative', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const res = simulateBattle(mon(), mon({ types: ['fire'] }), mulberry32(seed));
      const last = res.turns[res.turns.length - 1];
      expect(last?.hpAfter).toBe(0);
      expect(last?.attacker).toBe(res.winner);
      res.turns.slice(0, -1).forEach((t) => expect(t.hpAfter).toBeGreaterThan(0));
      res.turns.forEach((t) => expect(t.hpAfter).toBeGreaterThanOrEqual(0));
    }
  });

  it('records overkill damage unclamped while hpAfter is clamped', () => {
    // left: maxHp 3, attack 100, faster. Right has maxHp 3; left's one hit deals 100.
    const left = mon({ hp: 1, attack: 100, speed: 90 });
    const right = mon({ hp: 1, attack: 1, defense: 0, speed: 10 });
    const res = simulateBattle(left, right, seq(0, 0.5, 0, 0.5));
    expect(res.turns).toHaveLength(1);
    expect(res.turns[0]).toEqual({
      attacker: 'left',
      defender: 'right',
      damage: 100,
      crit: false,
      mult: 1,
      hpAfter: 0,
    });
    expect(res.winner).toBe('left');
  });

  it('same seed gives an identical BattleResult', () => {
    const a = simulateBattle(mon({ speed: 60 }), mon({ speed: 60 }), mulberry32(99));
    const b = simulateBattle(mon({ speed: 60 }), mon({ speed: 60 }), mulberry32(99));
    expect(b).toEqual(a);
  });

  it('different seeds give at least one difference across a few seeds', () => {
    const results = new Set<string>();
    for (let seed = 1; seed <= 5; seed++) {
      results.add(JSON.stringify(simulateBattle(mon({ speed: 60 }), mon({ speed: 60 }), mulberry32(seed))));
    }
    expect(results.size).toBeGreaterThan(1);
  });

  it('uses defaultRng without throwing (smoke)', () => {
    const res = simulateBattle(mon(), mon({ types: ['water'] }), defaultRng);
    expect(['left', 'right']).toContain(res.winner);
  });
});

describe('termination', () => {
  it('all-immune pair (normal vs ghost, type effectiveness on) ends without throwing', () => {
    const res = simulateBattle(mon({ types: ['normal'] }), mon({ types: ['ghost'] }), mulberry32(5));
    expect(['left', 'right']).toContain(res.winner);
    expect(res.turns.every((t) => t.mult === 0)).toBe(true);
  });

  it('worst case minimum damage on both sides ends below the turn cap', () => {
    const tank = () => mon({ hp: 255, attack: 1, defense: 255, speed: 50 });
    const res = simulateBattle(tank(), tank(), mulberry32(7));
    const cap = battleHp(tank()) * 2;
    expect(res.turns.length).toBeLessThan(cap);
    expect(['left', 'right']).toContain(res.winner);
  });

  it('1000 random seeded battles all end with a valid winner', () => {
    const rand = mulberry32(12345);
    const pick = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
    const randomMon = (): Pokemon => {
      const dual = rand() < 0.5;
      const t1 = ALL_TYPES[pick(0, ALL_TYPES.length - 1)] as string;
      const t2 = ALL_TYPES[pick(0, ALL_TYPES.length - 1)] as string;
      return mon({
        hp: pick(1, 255),
        attack: pick(1, 190),
        defense: pick(1, 230),
        speed: pick(1, 200),
        types: dual && t1 !== t2 ? [t1, t2] : [t1],
      });
    };
    for (let i = 0; i < 1000; i++) {
      const res = simulateBattle(randomMon(), randomMon(), mulberry32(i + 1));
      const last = res.turns[res.turns.length - 1];
      expect(last?.hpAfter).toBe(0);
      expect(last?.attacker).toBe(res.winner);
    }
  });
});

describe('typeMultiplier', () => {
  it('single type: fire vs grass = 2', () => {
    expect(typeMultiplier(['fire'], ['grass'])).toBe(2);
  });

  it('dual defender multiplies: electric vs water+flying = 4', () => {
    expect(typeMultiplier(['electric'], ['water', 'flying'])).toBe(4);
  });

  it('dual defender with immunity: ground vs fire+flying = 0', () => {
    expect(typeMultiplier(['ground'], ['fire', 'flying'])).toBe(0);
  });

  it("attacker's best type wins: normal+fire vs grass = 2", () => {
    expect(typeMultiplier(['normal', 'fire'], ['grass'])).toBe(2);
  });

  it('unknown type → 1', () => {
    expect(typeMultiplier(['xyz'], ['fire'])).toBe(1);
    expect(typeMultiplier(['fire'], ['xyz'])).toBe(1);
  });

  it('empty attacker types → 1', () => {
    expect(typeMultiplier([], ['fire'])).toBe(1);
  });

  it('typeEffectiveness false → every turn has mult 1', () => {
    const res = simulateBattle(mon({ types: ['fire'] }), mon({ types: ['grass'] }), mulberry32(3), {
      typeEffectiveness: false,
    });
    expect(res.turns.every((t) => t.mult === 1)).toBe(true);
  });

  it('typeEffectiveness default (on) records the per-attacker mult (fire 2, grass counter 0.5)', () => {
    const res = simulateBattle(mon({ types: ['fire'] }), mon({ types: ['grass'] }), mulberry32(3));
    // fire hits grass for 2; the grass counter-hit on fire is 0.5.
    for (const t of res.turns) expect(t.mult).toBe(t.attacker === 'left' ? 2 : 0.5);
  });
});
