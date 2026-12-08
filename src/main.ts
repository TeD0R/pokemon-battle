// Entry point: Pixi application, world container, controls, resize and theme wiring.
import { gsap } from 'gsap';
import { Application, Assets, Container, Text, TextureStyle, path, type Texture } from 'pixi.js';
import { createPokeApi, pickTwoIds } from './api/pokeapi';
import { defaultRng, mulberry32 } from './battle/rng';
import type { Rng } from './battle/types';
import { BattleController } from './app/controller';
import { loadWithDeadline, pixiForgetter } from './app/deadline';
import { Button } from './view/Button';
import { ControlsBar, type Insets } from './view/ControlsBar';
import { fitWorld, layoutFor, pickOrientation, type WorldLayout } from './view/layout';
import type { CritEffect } from './view/effects';
import { StatusLayer } from './view/StatusLayer';
import { setWorldTextResolution } from './view/fonts';
import { prefersReducedMotion, watchTheme, type Theme } from './view/theme';

// Pixel art stays crisp: nearest-neighbour sampling for every texture loaded from now on.
TextureStyle.defaultOptions.scaleMode = 'nearest';

interface DevFlags {
  /** `?fail=N`: the first N PokeAPI requests fail like a dropped connection. */
  fail: number;
  /** `?forceMirror`: left fighter uses its mirrored front sprite. */
  forceMirror: boolean;
  /** `?seed=N`: deterministic pair and battle. */
  seed: number | null;
}

function readDevFlags(): DevFlags {
  const q = new URLSearchParams(location.search);
  if (!import.meta.env.DEV) return { fail: 0, forceMirror: false, seed: null };
  const seed = q.get('seed');
  return {
    fail: Number(q.get('fail') ?? 0) || 0,
    forceMirror: q.has('forceMirror'),
    seed: seed !== null && seed !== '' && Number.isFinite(Number(seed)) ? Number(seed) : null,
  };
}

/** Sprites get the same deadline as each PokeAPI request. */
const SPRITE_TIMEOUT_MS = 8000;

/**
 * `Assets.load` with a deadline (F45): a stalled request ends in the sprite error and
 * „Опитай пак“ instead of an endless loader. The timed-out request is dropped from Pixi's
 * loader, which would otherwise hand the same stalled promise to the retry.
 */
function loadSprites(urls: string[]): Promise<Record<string, Texture>> {
  const forget = pixiForgetter({
    cache: Assets.cache,
    promiseCache: Assets.loader.promiseCache,
    toKey: (url) => path.toAbsolute(url),
  });
  return loadWithDeadline(urls, (u) => Assets.load<Texture>(u), SPRITE_TIMEOUT_MS, forget);
}

/** Reads `env(safe-area-inset-*)` through a hidden probe element. */
function createSafeAreaReader(): () => Insets {
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:fixed;inset:0;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
  document.body.appendChild(probe);
  return () => {
    const cs = getComputedStyle(probe);
    return {
      top: parseFloat(cs.paddingTop) || 0,
      right: parseFloat(cs.paddingRight) || 0,
      bottom: parseFloat(cs.paddingBottom) || 0,
      left: parseFloat(cs.paddingLeft) || 0,
    };
  };
}

async function main(): Promise<void> {
  const flags = readDevFlags();
  const statusLine = document.getElementById('status');
  const announce = (text: string) => {
    if (statusLine) statusLine.textContent = text;
  };

  let theme: Theme = watchTheme((t) => {
    theme = t;
    applyTheme();
  });

  // Spine crit effect: dev server only (Spine licence, see README). The runtime registers its
  // render pipe when imported, so it loads before app.init(); production builds drop the branch.
  const spine = import.meta.env.DEV ? await import('./view/spine/critBurst') : null;

  const app = new Application();
  await app.init({
    resizeTo: window,
    roundPixels: true,
    antialias: true, // smooth button and bar edges; sprites stay crisp through 'nearest'
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    background: theme.background,
    // Buttons exist for screen readers from the start, not only after a Tab press,
    // and stay there when the mouse moves.
    accessibilityOptions: { enabledByDefault: true, deactivateOnMouseMove: false },
  });
  // The theme may have changed while init ran (see applyTheme).
  app.renderer.background.color = theme.background;
  app.canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(app.canvas);

  let critEffect: CritEffect | undefined;
  if (spine) {
    try {
      critEffect = await spine.loadCritBurst();
    } catch (err) {
      console.warn('Spine crit effect not loaded; crits keep the shake only.', err);
    }
  }

  const readInsets = createSafeAreaReader();
  const world = new Container({ label: 'world' });

  let failuresLeft = flags.fail;
  const api = createPokeApi(
    failuresLeft > 0
      ? {
          fetchFn: (input, init) => {
            if (failuresLeft > 0) {
              failuresLeft--;
              return Promise.reject(new TypeError('Failed to fetch (dev flag ?fail)'));
            }
            return fetch(input, init);
          },
        }
      : {},
  );
  const rng: Rng = flags.seed !== null ? mulberry32(flags.seed) : defaultRng;

  // The controller is created below; the buttons call it through this reference.
  let controller: BattleController | null = null;
  const status = new StatusLayer(theme, () => controller?.retry());
  const newBattle = new Button({
    label: 'Нова битка',
    labels: ['Нова битка', 'Зареждане…'],
    kind: 'prominent',
    theme,
    onPress: () => controller?.newBattle(),
  });
  const speed = new Button({
    label: 'Скорост ×1',
    labels: ['Скорост ×1', 'Скорост ×2'],
    kind: 'secondary',
    theme,
    onPress: () => controller?.toggleSpeed(),
  });
  const skip = new Button({ label: 'Пропусни', kind: 'secondary', theme, onPress: () => controller?.skip() });
  // Primary action trailing (HIG); on a narrow screen it wraps to its own row nearest the thumb.
  const bar = new ControlsBar([speed, skip, newBattle]);
  app.stage.addChild(world, status, bar);

  let worldLayout: WorldLayout = layoutFor(pickOrientation(app.screen.width, app.screen.height));

  function relayout(): void {
    const w = app.screen.width;
    const h = app.screen.height;
    // Browser zoom or a move to another display changes devicePixelRatio after init.
    // Resizing at the new resolution emits 'resize', which runs this function again.
    const dpr = window.devicePixelRatio || 1;
    if (app.renderer.resolution !== dpr) {
      app.renderer.resize(w, h, dpr);
      return;
    }
    const insets = readInsets();
    const barTop = bar.layout(w, h, insets);
    // The layout (landscape / portrait) changes only between battles; mid-battle it only rescales.
    if (!controller?.hasScene()) worldLayout = layoutFor(pickOrientation(w, h));
    const area = { x: insets.left, y: insets.top, width: w - insets.left - insets.right, height: barTop - insets.top };
    const fit = fitWorld(area, worldLayout);
    world.scale.set(fit.scale);
    world.position.set(fit.x, fit.y);
    // Keep world text sharp at the new scale (existing texts and those created later).
    const textRes = (window.devicePixelRatio || 1) * Math.max(1, fit.scale);
    setWorldTextResolution(textRes);
    const walk = (c: Container): void => {
      if (c instanceof Text) c.resolution = textRes;
      for (const child of c.children) walk(child);
    };
    walk(world);
    status.layout({ x: fit.x, y: fit.y, width: worldLayout.width * fit.scale, height: worldLayout.height * fit.scale });
  }

  function applyTheme(): void {
    // A switch while `app.init()` is still running: the renderer does not exist yet, and
    // the background is set from the current theme right after init.
    if (!app.renderer) return;
    app.renderer.background.color = theme.background;
    for (const b of [newBattle, speed, skip]) b.applyTheme(theme);
    status.applyTheme(theme);
    controller?.applyTheme(theme);
  }

  controller = new BattleController({
    api,
    rng,
    pickIds: () => pickTwoIds(rng),
    loadTextures: loadSprites,
    world,
    status,
    buttons: { newBattle, speed, skip },
    announce,
    chooseLayout: () => {
      relayout();
      return worldLayout;
    },
    theme: () => theme,
    reducedMotion: prefersReducedMotion,
    forceMirror: flags.forceMirror,
    critEffect,
  });

  app.renderer.on('resize', relayout);
  // A display move can change devicePixelRatio without a window resize event.
  const watchPixelRatio = (): void => {
    matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener(
      'change',
      () => {
        relayout();
        watchPixelRatio();
      },
      { once: true },
    );
  };
  watchPixelRatio();
  relayout();
  announce('Натиснете „Нова битка“, за да започне битка.');

  if (import.meta.env.DEV) {
    // Handle for the browser probes in .local/ (cleanup counts, ×2 timing, screenshots).
    Object.assign(globalThis, { __pokemon: { app, gsap, controller, world, Assets } });
  }
}

void main();
