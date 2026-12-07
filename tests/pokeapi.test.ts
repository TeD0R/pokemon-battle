import { describe, expect, it } from 'vitest';
import type { Rng } from '../src/battle/types';
import {
  PokeApiError,
  createPokeApi,
  displayName,
  mapPokemon,
  pickAnimatedSprites,
  pickSprites,
  pickTwoIds,
} from '../src/api/pokeapi';
import pikachuJson from './fixtures/pokemon-25.json';
import mrMimeJson from './fixtures/pokemon-122.json';

/** Small seeded rng (mulberry32) so the tests are deterministic. */
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A JSON response object from a fixture, deep-copied so tests can mutate it. */
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Mock fetch that serves a fixed body per id (from the URL), recording calls. */
function mockFetch(byId: Record<number, unknown>) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    calls.push({ url: u, init });
    const id = Number(u.split('/').pop());
    const body = byId[id];
    if (body === undefined) return jsonResponse({}, 404);
    return jsonResponse(body);
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const PIKACHU = (): unknown => clone(pikachuJson);
const MR_MIME = (): unknown => clone(mrMimeJson);

describe('pickTwoIds', () => {
  it('returns distinct integers in 1..151 across 1000 seeded runs', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const [a, b] = pickTwoIds(mulberry32(seed));
      expect(a).not.toBe(b);
      for (const id of [a, b]) {
        expect(Number.isInteger(id)).toBe(true);
        expect(id).toBeGreaterThanOrEqual(1);
        expect(id).toBeLessThanOrEqual(151);
      }
    }
  });

  it('stays in range and distinct for edge rng values 0 and 0.999999', () => {
    const zero = pickTwoIds(() => 0);
    expect(zero).toEqual([1, 2]);

    const high = pickTwoIds(() => 0.999999);
    expect(high[0]).toBe(151);
    expect(high[1]).toBe(150);
    expect(high[0]).not.toBe(high[1]);
  });

  it('with max = 2 always returns {1, 2}', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const pair = pickTwoIds(mulberry32(seed), 2);
      expect([...pair].sort((x, y) => x - y)).toEqual([1, 2]);
    }
  });
});

describe('displayName', () => {
  it('formats the four special names', () => {
    expect(displayName('nidoran-f')).toBe('Nidoran♀');
    expect(displayName('nidoran-m')).toBe('Nidoran♂');
    expect(displayName('mr-mime')).toBe('Mr. Mime');
    expect(displayName('farfetchd')).toBe('Farfetch’d');
  });

  it('capitalises a plain name', () => {
    expect(displayName('pikachu')).toBe('Pikachu');
  });

  it('capitalises each part of a generic hyphenated name and joins with a space', () => {
    expect(displayName('ho-oh')).toBe('Ho Oh');
  });

  it('ignores inherited object keys such as constructor', () => {
    expect(displayName('constructor')).toBe('Constructor');
    expect(displayName('to-string')).toBe('To String');
  });
});

describe('mapPokemon', () => {
  it('maps the pikachu fixture to exact stats, types and sprites', () => {
    expect(mapPokemon(PIKACHU())).toEqual({
      id: 25,
      name: 'pikachu',
      displayName: 'Pikachu',
      hp: 35,
      attack: 55,
      defense: 40,
      speed: 90,
      front: pikachuJson.sprites.front_default,
      back: pikachuJson.sprites.back_default,
      types: ['electric'],
      cry: null,
      animFront: null,
      animBack: null,
    });
  });

  it('treats an empty back_default like a missing one', () => {
    const json = PIKACHU() as { sprites: { back_default: unknown } };
    json.sprites.back_default = '';
    const p = mapPokemon(json);
    expect(p.back).toBeNull();
    expect(pickSprites(p)).toMatchObject({ left: p.front, mirrored: true });
  });

  it('maps cries.latest to cry (X7); a missing or odd value is no cry, not an error', () => {
    const url = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/25.ogg';
    const withCry = PIKACHU() as Record<string, unknown>;
    withCry.cries = { latest: url, legacy: 'x.ogg' };
    expect(mapPokemon(withCry).cry).toBe(url);
    for (const cries of [undefined, null, {}, { latest: null }, { latest: '' }, { latest: 7 }, 'x.ogg']) {
      const json = PIKACHU() as Record<string, unknown>;
      json.cries = cries;
      expect(mapPokemon(json).cry).toBeNull();
    }
  });

  it('keeps the mr-mime fixture types in slot order', () => {
    const p = mapPokemon(MR_MIME());
    expect(p.types).toEqual(['psychic', 'fairy']);
    expect(p.displayName).toBe('Mr. Mime');
    expect(p.speed).toBe(90);
  });

  it('sorts types by slot even when the JSON lists them out of order', () => {
    const json = clone(mrMimeJson) as {
      types: { slot: number; type: { name: string } }[];
    };
    json.types.reverse();
    expect(json.types.map((t) => t.slot)).toEqual([2, 1]);
    expect(mapPokemon(json).types).toEqual(['psychic', 'fairy']);
  });

  it('throws kind data when front_default is missing', () => {
    const json = PIKACHU() as { sprites: { front_default?: unknown } };
    delete json.sprites.front_default;
    expect.assertions(2);
    try {
      mapPokemon(json);
    } catch (err) {
      expect(err).toBeInstanceOf(PokeApiError);
      expect((err as PokeApiError).kind).toBe('data');
    }
  });

  it('throws kind data when a stat is missing', () => {
    const json = PIKACHU() as { stats: { stat: { name: string } }[] };
    json.stats = json.stats.filter((s) => s.stat.name !== 'speed');
    expect.assertions(2);
    try {
      mapPokemon(json);
    } catch (err) {
      expect(err).toBeInstanceOf(PokeApiError);
      expect((err as PokeApiError).kind).toBe('data');
    }
  });
});

describe('pickSprites', () => {
  const base = mapPokemon(PIKACHU());

  it('uses the back sprite on the left and does not mirror when back is present', () => {
    const s = pickSprites(base);
    expect(s.left).toBe(base.back);
    expect(s.mirrored).toBe(false);
    expect(s.right).toBe(base.front);
  });

  it('falls back to the front sprite, mirrored, when back is null', () => {
    const p = { ...base, back: null };
    const s = pickSprites(p);
    expect(s.left).toBe(base.front);
    expect(s.mirrored).toBe(true);
    expect(s.right).toBe(base.front);
  });
});

describe('animated sprites (X9)', () => {
  const BW = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/';
  const withAnim = (front: unknown, back: unknown): Record<string, unknown> => {
    const json = PIKACHU() as { sprites: Record<string, unknown> };
    json.sprites.versions = { 'generation-v': { 'black-white': { animated: { front_default: front, back_default: back } } } };
    return json;
  };

  it('maps the Black/White animated GIFs; missing or odd values are null, not errors', () => {
    const p = mapPokemon(withAnim(`${BW}25.gif`, `${BW}back/25.gif`));
    expect([p.animFront, p.animBack]).toEqual([`${BW}25.gif`, `${BW}back/25.gif`]);
    expect(mapPokemon(PIKACHU())).toMatchObject({ animFront: null, animBack: null });
    expect(mapPokemon(withAnim('', 3))).toMatchObject({ animFront: null, animBack: null });
    const odd = PIKACHU() as { sprites: Record<string, unknown> };
    odd.sprites.versions = 'nope';
    expect(mapPokemon(odd)).toMatchObject({ animFront: null, animBack: null });
  });

  it('left: back GIF, else front GIF mirrored, else the still pick; right: front GIF, else still', () => {
    const both = mapPokemon(withAnim('f.gif', 'b.gif'));
    const frontOnly = mapPokemon(withAnim('f.gif', null));
    const none = mapPokemon(PIKACHU());
    expect(pickAnimatedSprites(both, both)).toEqual({ left: 'b.gif', mirrored: false, right: 'f.gif' });
    expect(pickAnimatedSprites(frontOnly, both)).toEqual({ left: 'f.gif', mirrored: true, right: 'f.gif' });
    expect(pickAnimatedSprites(none, none)).toEqual({ left: none.back, mirrored: false, right: none.front });
    const noBack = { ...none, back: null };
    expect(pickAnimatedSprites(noBack, none)).toEqual({ left: none.front, mirrored: true, right: none.front });
  });
});

describe('fetchPokemon', () => {
  it('requests `${baseUrl}/pokemon/{id}` with a signal', async () => {
    const { fn, calls } = mockFetch({ 25: PIKACHU() });
    const api = createPokeApi({ fetchFn: fn, baseUrl: 'https://example.test/api' });
    const p = await api.fetchPokemon(25);
    expect(p.name).toBe('pikachu');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('https://example.test/api/pokemon/25');
    expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('throws kind http with the status when res.ok is false', async () => {
    for (const status of [404, 500]) {
      const fn = (async () => new Response('', { status })) as unknown as typeof fetch;
      const api = createPokeApi({ fetchFn: fn });
      const err = await api.fetchPokemon(25).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(PokeApiError);
      expect((err as PokeApiError).kind).toBe('http');
      expect((err as PokeApiError).status).toBe(status);
    }
  });

  it('throws kind network when fetch rejects with a TypeError', async () => {
    const fn = (async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    const api = createPokeApi({ fetchFn: fn });
    const err = await api.fetchPokemon(25).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PokeApiError);
    expect((err as PokeApiError).kind).toBe('network');
  });

  it('throws kind timeout when the signal aborts with a TimeoutError', async () => {
    const fn = ((_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        const signal = init.signal as AbortSignal;
        signal.addEventListener('abort', () => reject(signal.reason));
      })) as unknown as typeof fetch;
    const api = createPokeApi({ fetchFn: fn, timeoutMs: 20 });
    const started = Date.now();
    const err = await api.fetchPokemon(25).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PokeApiError);
    expect((err as PokeApiError).kind).toBe('timeout');
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('throws kind data for invalid JSON', async () => {
    const fn = (async () =>
      new Response('<html>not json</html>', { status: 200 })) as unknown as typeof fetch;
    const api = createPokeApi({ fetchFn: fn });
    const err = await api.fetchPokemon(25).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PokeApiError);
    expect((err as PokeApiError).kind).toBe('data');
  });

  it('caches a success: a second call does not hit fetch', async () => {
    const { fn, calls } = mockFetch({ 25: PIKACHU() });
    const api = createPokeApi({ fetchFn: fn });
    const first = await api.fetchPokemon(25);
    const second = await api.fetchPokemon(25);
    expect(calls).toHaveLength(1);
    expect(second).toBe(first);
  });

  it('does not cache a failure: a retry calls fetch again and succeeds', async () => {
    let attempt = 0;
    const fn = (async () => {
      attempt++;
      if (attempt === 1) throw new TypeError('offline');
      return jsonResponse(PIKACHU());
    }) as unknown as typeof fetch;
    const api = createPokeApi({ fetchFn: fn });
    await expect(api.fetchPokemon(25)).rejects.toBeInstanceOf(PokeApiError);
    const p = await api.fetchPokemon(25);
    expect(attempt).toBe(2);
    expect(p.name).toBe('pikachu');
  });

  it('shares a request that is still running: two callers, one fetch (X10 prefetch)', async () => {
    let release: (r: Response) => void = () => {};
    let calls = 0;
    const fn = (() => {
      calls++;
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    }) as unknown as typeof fetch;
    const api = createPokeApi({ fetchFn: fn });
    const a = api.fetchPokemon(25);
    const b = api.fetchPokemon(25);
    release(jsonResponse(PIKACHU()));
    expect(await b).toBe(await a);
    expect(calls).toBe(1);
  });

  it('a shared request that fails is not kept: the next call fetches again', async () => {
    let attempt = 0;
    const fn = (async () => {
      attempt++;
      if (attempt === 1) throw new TypeError('offline');
      return jsonResponse(PIKACHU());
    }) as unknown as typeof fetch;
    const api = createPokeApi({ fetchFn: fn });
    const [a, b] = await Promise.allSettled([api.fetchPokemon(25), api.fetchPokemon(25)]);
    expect(a.status).toBe('rejected');
    expect(b.status).toBe('rejected');
    expect(attempt).toBe(1);
    expect((await api.fetchPokemon(25)).name).toBe('pikachu');
    expect(attempt).toBe(2);
  });

  it('clearCache() forces a refetch', async () => {
    const { fn, calls } = mockFetch({ 25: PIKACHU() });
    const api = createPokeApi({ fetchFn: fn });
    await api.fetchPokemon(25);
    api.clearCache();
    await api.fetchPokemon(25);
    expect(calls).toHaveLength(2);
  });
});

describe('fetchPair', () => {
  it('starts both requests before either response is released, and keeps id order', async () => {
    const releasers: Record<number, (r: Response) => void> = {};
    const calls: number[] = [];
    const fn = ((url: string) => {
      const id = Number(url.split('/').pop());
      calls.push(id);
      return new Promise<Response>((resolve) => {
        releasers[id] = resolve;
      });
    }) as unknown as typeof fetch;

    const api = createPokeApi({ fetchFn: fn });
    const pending = api.fetchPair([122, 25]);
    await Promise.resolve();
    expect(calls.sort((a, b) => a - b)).toEqual([25, 122]);

    // Release the second id first; the first must still be pending until released.
    releasers[25]?.(jsonResponse(PIKACHU()));
    releasers[122]?.(jsonResponse(MR_MIME()));

    const [a, b] = await pending;
    expect(a.id).toBe(122);
    expect(b.id).toBe(25);
  });

  it('rejects with the PokeApiError of a failing request', async () => {
    const { fn } = mockFetch({ 25: PIKACHU() }); // 122 answers 404
    const api = createPokeApi({ fetchFn: fn });
    const err = await api.fetchPair([25, 122]).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PokeApiError);
    expect((err as PokeApiError).kind).toBe('http');
    expect((err as PokeApiError).status).toBe(404);
  });
});
