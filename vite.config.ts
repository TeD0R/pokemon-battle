/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build also works from a sub-path (e.g. GitHub Pages).
  base: './',
  server: {
    // Set by compose.yaml: in Docker on Windows or macOS, file events from the host
    // may not reach the container, so the dev server polls for changes instead.
    watch: process.env.VITE_POLL_WATCH ? { usePolling: true, interval: 300 } : undefined,
  },
  test: {
    // Battle logic and API mapping are tested in plain Node: no DOM, no Pixi.
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
