// Game-feel numbers for the hit effects (extra E2): hit-stop, damage-scaled shake,
// particle burst geometry and type colours. Pure: no pixi.js or gsap import, unit-tested.

/** Impact hold: attacker and defender freeze this long at contact before the reaction. */
export const HIT_STOP = 0.06;

/** Damage as a share of the defender's max HP, 0..1 (damage is not clamped to the HP left). */
export function hitShare(damage: number, maxHp: number): number {
  if (!(maxHp > 0) || !(damage > 0)) return 0;
  return Math.min(1, damage / maxHp);
}

/**
 * Shake amplitude in world px. A normal hit shakes 2..8 px with its share of max HP;
 * a crit always shakes harder: 14 px plus up to 6 more for a big share.
 */
export function shakeAmplitude(share: number, crit: boolean): number {
  const s = Math.min(1, Math.max(0, share));
  return crit ? 14 + 6 * s : Math.min(8, 2 + 12 * s);
}

export interface ShakeKey {
  x: number;
  y: number;
  duration: number;
}

/** Damped back-and-forth that ends at rest; a crit shakes longer. */
export function shakeKeyframes(amp: number, crit: boolean): ShakeKey[] {
  const pattern = crit ? [1, -0.86, 0.64, -0.43, 0.21, 0] : [1, -0.7, 0.35, 0];
  const step = crit ? 0.05 : 0.04;
  return pattern.map((p) => ({ x: round1(p * amp), y: round1(-p * amp * 0.43), duration: step }));
}

const round1 = (v: number): number => Math.round(v * 10) / 10 + 0; // + 0 turns -0 into 0

export interface Spark {
  /** End offset from the impact point. */
  dx: number;
  dy: number;
  /** Radius in world px. */
  r: number;
}

/**
 * Burst geometry: `n` sparks spread by the golden angle, so they never bunch up, with
 * three distance rings and sizes. Deterministic, so a replay looks the same.
 * `away` (±1) biases the burst away from the attacker; sparks fall a little at the end.
 */
export function burstSparks(n: number, away: number): Spark[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const out: Spark[] = [];
  for (let i = 0; i < n; i++) {
    const angle = i * golden;
    const dist = 38 + 22 * (i % 3);
    out.push({
      dx: round1(Math.cos(angle) * dist + away * 14),
      dy: round1(Math.sin(angle) * dist * 0.8 + 16),
      r: 3 + ((i * 2) % 4),
    });
  }
  return out;
}

/** Common type colours (fill of the sparks). Decorative: nothing reads them as text. */
export const TYPE_COLORS: Record<string, number> = {
  normal: 0xa8a77a,
  fire: 0xee8130,
  water: 0x6390f0,
  electric: 0xf7d02c,
  grass: 0x7ac74c,
  ice: 0x96d9d6,
  fighting: 0xc22e28,
  poison: 0xa33ea1,
  ground: 0xe2bf65,
  flying: 0xa98ff3,
  psychic: 0xf95587,
  bug: 0xa6b91a,
  rock: 0xb6a136,
  ghost: 0x735797,
  dragon: 0x6f35fc,
  dark: 0x705746,
  steel: 0xb7b7ce,
  fairy: 0xd685ad,
};

/** Colour of the attacker's first type; `fallback` for an unknown or missing type. */
export function typeColor(types: string[], fallback: number): number {
  const t = types[0];
  return t !== undefined && Object.hasOwn(TYPE_COLORS, t) ? (TYPE_COLORS[t] ?? fallback) : fallback;
}

/** The same colour at `f` brightness (0..1): the spark outline, so pale types show on light. */
export function darken(color: number, f: number): number {
  const ch = (shift: number) => Math.round(((color >> shift) & 0xff) * f) << shift;
  return ch(16) | ch(8) | ch(0);
}
