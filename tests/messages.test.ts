import { describe, expect, it } from 'vitest';
import type { BattleResult, Pokemon, TurnEvent } from '../src/battle/types';
import { startAnnouncement, turnAnnouncement } from '../src/app/messages';

function mon(displayName: string): Pokemon {
  return {
    id: 1,
    name: displayName.toLowerCase(),
    displayName,
    hp: 50,
    attack: 50,
    defense: 50,
    speed: 50,
    front: 'front.png',
    back: 'back.png',
    types: ['normal'],
    cry: null,
    animFront: null,
    animBack: null,
  };
}

const result: BattleResult = {
  left: { side: 'left', pokemon: mon('Rattata'), maxHp: 150 },
  right: { side: 'right', pokemon: mon('Gastly'), maxHp: 150 },
  first: 'left',
  turns: [],
  winner: 'left',
};

const turn = (over: Partial<TurnEvent>): TurnEvent => ({
  attacker: 'left',
  defender: 'right',
  damage: 10,
  crit: false,
  mult: 1,
  hpAfter: 140,
  ...over,
});

describe('turnAnnouncement', () => {
  it('says nothing about effectiveness at multiplier 1', () => {
    expect(turnAnnouncement(turn({}), result)).toBe('Rattata нанася 10 щети. Gastly: 140 HP.');
  });

  it('announces an immune hit as "почти без ефект", like the canvas text', () => {
    expect(turnAnnouncement(turn({ mult: 0, damage: 1, hpAfter: 149 }), result)).toBe(
      'Rattata нанася 1 щета, почти без ефект. Gastly: 149 HP.',
    );
  });

  it('keeps "не е много ефективно" for 0.5 and 0.25', () => {
    expect(turnAnnouncement(turn({ mult: 0.5 }), result)).toContain(', не е много ефективно.');
    expect(turnAnnouncement(turn({ mult: 0.25 }), result)).toContain(', не е много ефективно.');
  });

  it('announces a super-effective crit', () => {
    expect(turnAnnouncement(turn({ mult: 2, crit: true }), result)).toBe(
      'Rattata нанася 10 щети, критичен удар, много ефективно. Gastly: 140 HP.',
    );
  });
});

describe('startAnnouncement', () => {
  it('names both fighters and who attacks first', () => {
    expect(startAnnouncement(result)).toBe('Rattata срещу Gastly. Rattata атакува пръв.');
  });

  it('ends with the seed the screen shows, so a screen-reader user can share the battle', () => {
    expect(startAnnouncement(result, 48213)).toBe('Rattata срещу Gastly. Rattata атакува пръв. seed 48213.');
  });
});
