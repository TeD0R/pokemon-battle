/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build also works from a sub-path (e.g. GitHub Pages).
  base: './',
  test: {
    // Battle logic and API mapping are tested in plain Node: no DOM, no Pixi.
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
