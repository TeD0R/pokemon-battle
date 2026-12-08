// Shared data shapes. This file is the contract between the battle logic
// (src/battle), the API layer (src/api) and the views (src/view).
// Pure types only: no runtime code, no pixi.js / gsap imports.

/** A uniform random source in [0, 1). Injected everywhere so tests can seed it. */
export type Rng = () => number;

export type Side = 'left' | 'right';

/** One Pokémon as the app needs it, mapped from PokeAPI `/pokemon/{id}`. */
export interface Pokemon {
  id: number;
  /** API name, e.g. `"mr-mime"`. */
  name: string;
  /** Name formatted for display, e.g. `"Mr. Mime"`. */
  displayName: string;
  /** Base stats (`stats[].base_stat`). */
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  /** `sprites.front_default`. */
  front: string;
  /** `sprites.back_default`; `null` when the API has none. */
  back: string | null;
  /** Type names in slot order, e.g. `["grass", "poison"]`. */
  types: string[];
  /** `cries.latest` (an OGG file); `null` when the API has none. */
  cry: string | null;
  /** Black/White animated GIFs (X9, opt-in); `null` when the API has none. */
  animFront: string | null;
  animBack: string | null;
}

/** A Pokémon placed on one side of the battle. */
export interface Fighter {
  side: Side;
  pokemon: Pokemon;
  /** Battle HP: base hp × 3. */
  maxHp: number;
}

/** One precomputed attack. */
export interface TurnEvent {
  attacker: Side;
  defender: Side;
  /** Damage rolled for this hit (crit already applied); not clamped to the defender's HP. */
  damage: number;
  crit: boolean;
  /** Type multiplier used for this hit; 1 when type effectiveness is off. */
  mult: number;
  /** Defender's HP after this hit, clamped at 0. */
  hpAfter: number;
}

export interface BattleResult {
  left: Fighter;
  right: Fighter;
  /** Side that attacks first. */
  first: Side;
  /** Every hit in order; the last one brings the loser to 0 HP. */
  turns: TurnEvent[];
  winner: Side;
}
