import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';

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

  it('guard regexes catch what they should (self-check)', () => {
    expect(FORBIDDEN_IMPORT.test(`import { Application } from 'pixi.js';`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`import gsap from "gsap";`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`const g = await import('gsap/all');`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`const x = require('pixi.js/lib');`)).toBe(true);
    expect(FORBIDDEN_IMPORT.test(`import x from './pixi.js-wrapper';`)).toBe(false);
    expect(TIMER.test('setTimeout(() => {}, 10)')).toBe(true);
    expect(TIMER.test('window.setInterval (fn, 5)')).toBe(true);
    expect(TIMER.test('const setTimeoutSafe = 1;')).toBe(false);
  });
});
