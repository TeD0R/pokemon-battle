// PokeAPI access: random id pick, fetch with timeout and status checks,
// mapping of the JSON to `Pokemon`, sprite choice, and a success-only cache.
// Rendering-free module; the timeout uses AbortSignal.timeout only.

import type { Pokemon, Rng } from '../battle/types';

export type PokeApiErrorKind = 'network' | 'timeout' | 'http' | 'data';

export class PokeApiError extends Error {
  readonly kind: PokeApiErrorKind;
  readonly status?: number;

  constructor(kind: PokeApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'PokeApiError';
    this.kind = kind;
    if (status !== undefined) this.status = status;
  }
}

/**
 * Two distinct integers in 1..max, using only the injected rng.
 * The second pick is drawn from the remaining max - 1 values, so it cannot loop.
 */
export function pickTwoIds(rng: Rng, max = 151): [number, number] {
  if (!Number.isInteger(max) || max < 2) {
    throw new RangeError(`pickTwoIds needs max >= 2, got ${max}`);
  }
  const first = 1 + indexBelow(rng, max);
  const rest = indexBelow(rng, max - 1); // 0 .. max-2
  const second = rest + 1 >= first ? rest + 2 : rest + 1; // skip `first`
  return [first, second];
}

/** Uniform index in 0..n-1; clamps so a rng value at or above 1 still stays in range. */
function indexBelow(rng: Rng, n: number): number {
  const i = Math.floor(rng() * n);
  return Math.min(n - 1, Math.max(0, i));
}

const SPECIAL_NAMES: Record<string, string> = {
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
  'mr-mime': 'Mr. Mime',
  farfetchd: 'Farfetch’d',
};

const capitalise = (s: string): string =>
  s.length === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1);

/** API name → display name. Special cases first, then capitalise (each hyphen part). */
export function displayName(apiName: string): string {
  // Own keys only, so an inherited name such as "constructor" is not taken as special.
  const special = Object.hasOwn(SPECIAL_NAMES, apiName) ? SPECIAL_NAMES[apiName] : undefined;
  if (special !== undefined) return special;
  return apiName.split('-').map(capitalise).join(' ');
}

const STAT_KEYS = ['hp', 'attack', 'defense', 'speed'] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function dataError(message: string): PokeApiError {
  return new PokeApiError('data', message);
}

/** Validates the fields the app uses and maps them to `Pokemon`. Throws kind 'data'. */
export function mapPokemon(json: unknown): Pokemon {
  if (!isRecord(json)) throw dataError('Response is not an object');

  const { id, name, stats, sprites, types, cries } = json;
  if (typeof id !== 'number' || !Number.isInteger(id)) throw dataError('Missing id');
  if (typeof name !== 'string' || name.length === 0) throw dataError('Missing name');

  if (!Array.isArray(stats)) throw dataError('Missing stats');
  const base: Partial<Record<(typeof STAT_KEYS)[number], number>> = {};
  for (const entry of stats) {
    if (!isRecord(entry) || !isRecord(entry.stat)) continue;
    const statName = entry.stat.name;
    if (typeof statName !== 'string' || typeof entry.base_stat !== 'number') continue;
    if ((STAT_KEYS as readonly string[]).includes(statName)) {
      base[statName as (typeof STAT_KEYS)[number]] = entry.base_stat;
    }
  }
  for (const key of STAT_KEYS) {
    if (base[key] === undefined) throw dataError(`Missing stat ${key}`);
  }

  if (!isRecord(sprites)) throw dataError('Missing sprites');
  const front = sprites.front_default;
  if (typeof front !== 'string' || front.length === 0) throw dataError('Missing front_default');
  const back = sprites.back_default;
  if (back !== null && back !== undefined && typeof back !== 'string') {
    throw dataError('back_default is not a string');
  }

  if (!Array.isArray(types)) throw dataError('Missing types');
  const typed: { slot: number; name: string }[] = [];
  for (const entry of types) {
    if (!isRecord(entry) || typeof entry.slot !== 'number' || !isRecord(entry.type)) {
      throw dataError('Malformed type entry');
    }
    if (typeof entry.type.name !== 'string') throw dataError('Malformed type name');
    typed.push({ slot: entry.slot, name: entry.type.name });
  }
  typed.sort((a, b) => a.slot - b.slot);

  return {
    id,
    name,
    displayName: displayName(name),
    hp: base.hp as number,
    attack: base.attack as number,
    defense: base.defense as number,
    speed: base.speed as number,
    front,
    // An empty string is no URL: treat it like a missing back sprite (mirrored front instead).
    back: typeof back === 'string' && back.length > 0 ? back : null,
    types: typed.map((t) => t.name),
    // Optional extra (X7): a missing or odd value means no cry, never an error.
    cry: isRecord(cries) && typeof cries.latest === 'string' && cries.latest.length > 0 ? cries.latest : null,
    ...animatedSprites(sprites),
  };
}

/** `sprites.versions['generation-v']['black-white'].animated` (X9); anything missing or odd is null. */
function animatedSprites(sprites: Record<string, unknown>): { animFront: string | null; animBack: string | null } {
  let node: unknown = sprites;
  for (const key of ['versions', 'generation-v', 'black-white', 'animated']) {
    node = isRecord(node) && Object.hasOwn(node, key) ? node[key] : null;
  }
  const url = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
  return isRecord(node) ? { animFront: url(node.front_default), animBack: url(node.back_default) } : { animFront: null, animBack: null };
}

/** Left fighter: back sprite, else the front sprite mirrored. Right fighter: front sprite. */
export function pickSprites(p: Pokemon): { left: string; mirrored: boolean; right: string } {
  return {
    left: p.back ?? p.front,
    mirrored: p.back === null,
    right: p.front,
  };
}

/**
 * X9 (`?animated`): the animated GIFs where the API has them, with the same rule as
 * `pickSprites` (left: back, else the front mirrored). A side without GIFs keeps its still sprite.
 */
export function pickAnimatedSprites(left: Pokemon, right: Pokemon): { left: string; mirrored: boolean; right: string } {
  const still = pickSprites(left);
  const leftPick =
    left.animBack !== null
      ? { left: left.animBack, mirrored: false }
      : left.animFront !== null
        ? { left: left.animFront, mirrored: true }
        : { left: still.left, mirrored: still.mirrored };
  return { ...leftPick, right: right.animFront ?? right.front };
}

export interface PokeApiOptions {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  baseUrl?: string;
}

export interface PokeApi {
  fetchPokemon(id: number): Promise<Pokemon>;
  fetchPair(ids: [number, number]): Promise<[Pokemon, Pokemon]>;
  clearCache(): void;
}

export function createPokeApi(opts: PokeApiOptions = {}): PokeApi {
  // Wrapped so the global fetch is not called with a wrong `this`.
  const fetchFn: typeof fetch = opts.fetchFn ?? ((...a) => fetch(...a));
  const timeoutMs = opts.timeoutMs ?? 8000;
  const baseUrl = opts.baseUrl ?? 'https://pokeapi.co/api/v2';
  const cache = new Map<number, Pokemon>();
  /** Requests still running, so a second caller (a prefetch, then the battle) shares one. */
  const inflight = new Map<number, Promise<Pokemon>>();

  function fetchPokemon(id: number): Promise<Pokemon> {
    const cached = cache.get(id);
    if (cached !== undefined) return Promise.resolve(cached);
    const running = inflight.get(id);
    if (running !== undefined) return running;
    const request = load(id).finally(() => inflight.delete(id));
    inflight.set(id, request);
    return request;
  }

  async function load(id: number): Promise<Pokemon> {
    let res: Response;
    try {
      res = await fetchFn(`${baseUrl}/pokemon/${id}`, {
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (isTimeoutError(err)) {
        throw new PokeApiError('timeout', `PokeAPI did not answer within ${timeoutMs} ms`);
      }
      throw new PokeApiError('network', 'Network request to PokeAPI failed');
    }

    if (!res.ok) {
      throw new PokeApiError('http', `PokeAPI answered HTTP ${res.status}`, res.status);
    }

    let json: unknown;
    try {
      json = await res.json();
    } catch (err) {
      if (isTimeoutError(err)) {
        throw new PokeApiError('timeout', `PokeAPI body did not arrive within ${timeoutMs} ms`);
      }
      throw dataError('PokeAPI response is not valid JSON');
    }

    const pokemon = mapPokemon(json);
    cache.set(id, pokemon);
    return pokemon;
  }

  async function fetchPair(ids: [number, number]): Promise<[Pokemon, Pokemon]> {
    // Both requests start before either is awaited.
    const [a, b] = await Promise.all([fetchPokemon(ids[0]), fetchPokemon(ids[1])]);
    return [a, b];
  }

  return {
    fetchPokemon,
    fetchPair,
    clearCache: () => cache.clear(),
  };
}

function isTimeoutError(err: unknown): boolean {
  return isRecord(err) && err.name === 'TimeoutError';
}
