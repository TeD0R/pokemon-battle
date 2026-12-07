// User-facing text (Bulgarian, like the task's own UI strings). Pure, unit-tested.
import { PokeApiError } from '../api/pokeapi';
import type { BattleResult, TurnEvent } from '../battle/types';

export type FailPhase = 'fetch' | 'sprites' | 'battle';

/** Error copy says what happened and how to fix it. */
export function errorMessage(err: unknown, phase: FailPhase): string {
  if (err instanceof PokeApiError) {
    switch (err.kind) {
      case 'network':
        return 'Няма връзка с PokeAPI. Проверете връзката и опитайте пак.';
      case 'timeout':
        return 'PokeAPI не отговори навреме. Проверете връзката и опитайте пак.';
      case 'http':
        return `PokeAPI върна грешка${err.status ? ` (HTTP ${err.status})` : ''}. Опитайте пак след малко.`;
      case 'data':
        return 'PokeAPI върна непълни данни. Опитайте пак.';
    }
  }
  if (phase === 'sprites') return 'Изображенията не се заредиха. Проверете връзката и опитайте пак.';
  if (phase === 'fetch') return 'Няма връзка с PokeAPI. Проверете връзката и опитайте пак.';
  return 'Нещо се обърка по време на битката. Опитайте пак.';
}

const damageWord = (n: number): string => (n === 1 ? 'щета' : 'щети');

/** Live-region text for one attack, e.g. "Pikachu нанася 23 щети, критичен удар. Bulbasaur: 112 HP." */
export function turnAnnouncement(turn: TurnEvent, result: BattleResult): string {
  const attacker = result[turn.attacker].pokemon.displayName;
  const defender = result[turn.defender].pokemon.displayName;
  let text = `${attacker} нанася ${turn.damage} ${damageWord(turn.damage)}`;
  if (turn.crit) text += ', критичен удар';
  // Same wording as the floating text (effectivenessWord in view/effects.ts).
  if (turn.mult === 0) text += ', почти без ефект';
  else if (turn.mult > 1) text += ', много ефективно';
  else if (turn.mult < 1) text += ', не е много ефективно';
  return `${text}. ${defender}: ${turn.hpAfter} HP.`;
}

/** E.g. "Pikachu срещу Mr. Mime. Pikachu атакува пръв. seed 48213." — the seed the screen shows too. */
export function startAnnouncement(result: BattleResult, seed?: number): string {
  const first = result[result.first].pokemon.displayName;
  const text = `${result.left.pokemon.displayName} срещу ${result.right.pokemon.displayName}. ${first} атакува пръв.`;
  return seed === undefined ? text : `${text} seed ${seed}.`;
}
