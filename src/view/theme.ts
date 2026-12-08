// Colour tokens for light and dark appearance, following `prefers-color-scheme`.
// Pure data + helpers: no pixi.js import, so the contrast test runs in Node.

export interface Theme {
  name: 'light' | 'dark';
  /** Stage background (matches the page background in index.html). */
  background: number;
  /** Platform ellipse under each fighter. */
  ground: number;
  /** Arena floor below the horizon (X5); the sky above it is `background`. */
  floor: number;
  /** Horizon and floor lines (decorative). */
  floorLine: number;
  /** Soft shadow at each fighter's feet, drawn at `shadowAlpha`. */
  shadow: number;
  shadowAlpha: number;
  text: number;
  textSecondary: number;
  hpTrack: number;
  /** HP above 50 %. */
  hpHigh: number;
  /** HP from 20 % to 50 %. */
  hpMid: number;
  /** HP below 20 %. */
  hpLow: number;
  prominentFill: number;
  prominentText: number;
  secondaryFill: number;
  secondaryText: number;
  focusRing: number;
  /** Critical-hit number and word. */
  crit: number;
  error: number;
}

export const LIGHT: Theme = {
  name: 'light',
  background: 0xf2f2f7,
  ground: 0xd5d5de,
  floor: 0xe6e6ed,
  floorLine: 0xd6d6df,
  shadow: 0x000000,
  shadowAlpha: 0.16,
  text: 0x1c1c1e,
  textSecondary: 0x5c5c61,
  hpTrack: 0xe5e5ea,
  hpHigh: 0x1e7d36,
  hpMid: 0xa36f00,
  hpLow: 0xc4001a,
  prominentFill: 0x0060df,
  prominentText: 0xffffff,
  secondaryFill: 0xdbe6f7,
  secondaryText: 0x0050c0,
  focusRing: 0x0060df,
  crit: 0xb83000,
  error: 0xc4001a,
};

export const DARK: Theme = {
  name: 'dark',
  background: 0x1c1c1e,
  ground: 0x333338,
  floor: 0x252528,
  floorLine: 0x323236,
  shadow: 0x000000,
  shadowAlpha: 0.5,
  text: 0xffffff,
  textSecondary: 0xaeaeb2,
  hpTrack: 0x3a3a3c,
  hpHigh: 0x30d158,
  hpMid: 0xffd60a,
  hpLow: 0xff453a,
  prominentFill: 0x0060df,
  prominentText: 0xffffff,
  secondaryFill: 0x1d2a3d,
  secondaryText: 0x6cb0ff,
  focusRing: 0x64a8ff,
  crit: 0xff9f0a,
  error: 0xff6961,
};

/** HP colour band: green above 50 %, yellow from 20 % to 50 %, red below 20 %. */
export function hpColor(theme: Theme, ratio: number): number {
  if (ratio > 0.5) return theme.hpHigh;
  if (ratio >= 0.2) return theme.hpMid;
  return theme.hpLow;
}

function channelLuminance(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a 0xRRGGBB colour. */
export function luminance(hex: number): number {
  const r = channelLuminance((hex >> 16) & 0xff);
  const g = channelLuminance((hex >> 8) & 0xff);
  const b = channelLuminance(hex & 0xff);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two 0xRRGGBB colours (1..21). */
export function contrast(a: number, b: number): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export interface ContrastPair {
  label: string;
  fg: number;
  bg: number;
  /** Minimum ratio: 4.5 for text, 3 for UI parts (HP fill, focus ring). */
  min: number;
}

/** Every foreground/background pair the UI draws; the theme test checks each one. */
export function contrastPairs(t: Theme): ContrastPair[] {
  return [
    { label: 'text on background', fg: t.text, bg: t.background, min: 4.5 },
    { label: 'text on ground', fg: t.text, bg: t.ground, min: 4.5 },
    // The names, HP numbers and floating texts can stand on the arena floor (X5).
    { label: 'text on floor', fg: t.text, bg: t.floor, min: 4.5 },
    { label: 'secondary text on floor', fg: t.textSecondary, bg: t.floor, min: 4.5 },
    { label: 'crit text on floor', fg: t.crit, bg: t.floor, min: 4.5 },
    { label: 'focus ring on floor', fg: t.focusRing, bg: t.floor, min: 3 },
    { label: 'secondary text on background', fg: t.textSecondary, bg: t.background, min: 4.5 },
    { label: 'prominent button text', fg: t.prominentText, bg: t.prominentFill, min: 4.5 },
    { label: 'secondary button text', fg: t.secondaryText, bg: t.secondaryFill, min: 4.5 },
    { label: 'crit text on background', fg: t.crit, bg: t.background, min: 4.5 },
    { label: 'error text on background', fg: t.error, bg: t.background, min: 4.5 },
    { label: 'focus ring on background', fg: t.focusRing, bg: t.background, min: 3 },
    { label: 'HP high vs track', fg: t.hpHigh, bg: t.hpTrack, min: 3 },
    { label: 'HP mid vs track', fg: t.hpMid, bg: t.hpTrack, min: 3 },
    { label: 'HP low vs track', fg: t.hpLow, bg: t.hpTrack, min: 3 },
  ];
}

/** Current theme from the system setting; calls `onChange` when the user switches appearance. */
export function watchTheme(onChange: (t: Theme) => void): Theme {
  const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener('change', (e) => onChange(e.matches ? DARK : LIGHT));
  return mq?.matches ? DARK : LIGHT;
}

/** True when the user asked the system to reduce motion. */
export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
