/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';

/** A module or asset of the Spine crit effect (runtime packages, `src/view/spine/`). */
const SPINE_PATH = /@esotericsoftware[\\/]|[\\/]src[\\/]view[\\/]spine[\\/]|crit-burst/;

/**
 * The Spine crit effect is for the dev server only (Spine licence, see README): fail any
 * production build whose output contains a Spine module or asset.
 */
function devOnlySpine(): Plugin {
  return {
    name: 'dev-only-spine',
    apply: 'build',
    generateBundle(_options, bundle) {
      const leaks: string[] = [];
      for (const [fileName, out] of Object.entries(bundle)) {
        if (SPINE_PATH.test(fileName)) leaks.push(fileName);
        if (out.type === 'chunk') leaks.push(...out.moduleIds.filter((id) => SPINE_PATH.test(id)));
      }
      if (leaks.length > 0) {
        const more = leaks.length > 3 ? ` and ${leaks.length - 3} more` : '';
        this.error(`The Spine crit effect is dev-server only, but this build contains ${leaks.slice(0, 3).join(', ')}${more}`);
      }
    },
  };
}

export default defineConfig({
  // Relative base so the build also works from a sub-path (e.g. GitHub Pages).
  base: './',
  plugins: [devOnlySpine()],
  server: {
    // Set by compose.yaml: in Docker on Windows or macOS, file events from the host
    // may not reach the container, so the dev server polls for changes instead.
    watch: process.env.VITE_POLL_WATCH ? { usePolling: true, interval: 300 } : undefined,
  },
  optimizeDeps: {
    // Loaded only with `?animated` (a dynamic import). Listed so the dev server bundles it at
    // start-up instead of discovering it later and asking the page to reload.
    include: ['pixi.js/gif'],
  },
  test: {
    // Battle logic and API mapping are tested in plain Node: no DOM, no Pixi.
    // The Spine crit test (tests/critBurst.test.ts) builds Pixi objects but never renders them.
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
