import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';

const ROOT = resolve(__dirname, '..');
const SRC = join(ROOT, 'src');
const BATTLE = join(SRC, 'battle');
const CODE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts', '.html']);

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (CODE_EXT.has(extname(name))) out.push(full);
  }
  return out;
}

const SPINE_DIR = join(SRC, 'view', 'spine');
/** Any import of the Spine runtime or of the module that wraps it. */
const SPINE_IMPORT = /['"](?:@esotericsoftware\/[^'"]*|[^'"]*\/spine\/critBurst(?:\.ts)?)['"]/;
/** The one allowed form: a dynamic import that only the dev server evaluates. */
const DEV_ONLY_SPINE = /import\.meta\.env\.DEV\s*\?\s*await import\(\s*['"]\.\/view\/spine\/critBurst['"]\s*\)/;

const FORBIDDEN_IMPORT = /\b(?:from|import|require)\s*\(?\s*['"](?:pixi\.js|gsap)(?:\/[^'"]*)?['"]/;
const TIMER = /\bset(Timeout|Interval)\s*\(/;

describe('guards', () => {
  it('no file under src/battle imports pixi.js or gsap', () => {
    const offenders = walk(BATTLE).filter((f) => FORBIDDEN_IMPORT.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('no file under src/ calls setTimeout or setInterval', () => {
    const offenders = walk(SRC).filter((f) => TIMER.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('Spine loads only in the dev server: main.ts alone imports it, dynamically, under import.meta.env.DEV', () => {
    const outside = walk(SRC).filter((f) => !f.startsWith(SPINE_DIR + sep));
    const importers = outside.filter((f) => SPINE_IMPORT.test(readFileSync(f, 'utf8')));
    expect(importers.map((f) => relative(ROOT, f).split(sep).join('/'))).toEqual(['src/main.ts']);
    const main = readFileSync(join(SRC, 'main.ts'), 'utf8');
    const spineLines = main.split('\n').filter((l) => SPINE_IMPORT.test(l));
    expect(spineLines).toHaveLength(1);
    expect(spineLines[0]).toMatch(DEV_ONLY_SPINE);
  });

  it('guard regexes catch what they should (self-check)', () => {
    expect(FORBIDDEN_IMPORT.test(`import { Application } from 'pixi.js';`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`import gsap from "gsap";`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`const g = await import('gsap/all');`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`const x = require('pixi.js/lib');`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`import x from './pixi.js-wrapper';`)).toBe(false);
    expect(TIMER.test('setTimeout(() => {}, 10)')).toBe(true);
    expect(TIMER.test('window.setInterval (fn, 5)')).toBe(true);
    expect(TIMER.test('const setTimeoutSafe = 1;')).toBe(false);
    expect(SPINE_IMPORT.test(`import { Spine } from '@esotericsoftware/spine-pixi-v8';`)).toBe(true);
    expect(SPINE_IMPORT.test(`import { loadCritBurst } from './view/spine/critBurst';`)).toBe(true);
    expect(SPINE_IMPORT.test(`import type { CritEffect } from './view/effects';`)).toBe(false);
    expect(DEV_ONLY_SPINE.test(`const s = import.meta.env.DEV ? await import('./view/spine/critBurst') : null;`)).toBe(true);
    expect(DEV_ONLY_SPINE.test(`const s = await import('./view/spine/critBurst');`)).toBe(false);
  });
});
