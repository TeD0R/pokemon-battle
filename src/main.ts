// Entry point: Pixi application, world container, controls, resize and theme wiring.
import { gsap } from 'gsap';
import { Application, Assets, Container, Text, TextureStyle, Ticker } from 'pixi.js';
import { createPokeApi } from './api/pokeapi';
import { BattleController } from './app/controller';
import { AudioEngine } from './audio/AudioEngine';
import { parseSeed, seedQueue } from './app/seed';
import { Button } from './view/Button';
import { ControlsBar, type Insets } from './view/ControlsBar';
import { fitWorld, layoutFor, logBand, pickOrientation, type WorldLayout } from './view/layout';
import { Arena } from './view/Arena';
import { BattleLog } from './view/BattleLog';
import type { CritEffect } from './view/effects';
import { enableGifSprites, loadSpriteArt } from './view/gifSprites';
import { SeedLabel } from './view/SeedLabel';
import { drawSpeaker } from './view/icons';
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
}

function readDevFlags(): DevFlags {
  const q = new URLSearchParams(location.search);
  if (!import.meta.env.DEV) return { fail: 0, forceMirror: false };
  return {
    fail: Number(q.get('fail') ?? 0) || 0,
    forceMirror: q.has('forceMirror'),
  };
}

/** `localStorage`, or null where reading it throws (blocked storage). */
function safeLocalStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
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
  // `?seed=N` (every build, not only dev): the first battle is that one, so it can be shared.
  const query = new URLSearchParams(location.search);
  const seeds = seedQueue(parseSeed(query.get('seed')));
  // `?animated` (every build, X9): animated GIF sprites instead of the task's still ones,
  // where the browser can decode them (otherwise the still ones).
  const animatedSprites = query.has('animated') && (await enableGifSprites());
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

  // Sound starts on the first press of a button that starts a battle (browsers allow audio
  // only after a user gesture); every press then clicks.
  const audio = new AudioEngine(import.meta.env.BASE_URL, safeLocalStorage());
  const press =
    (action: () => void, unlock = false) =>
    () => {
      if (unlock) audio.unlock();
      audio.play('tap');
      action();
    };

  // The controller is created below; the buttons call it through this reference.
  let controller: BattleController | null = null;
  const status = new StatusLayer(
    theme,
    press(() => controller?.retry(), true),
  );
  const newBattle = new Button({
    label: 'Нова битка',
    labels: ['Нова битка', 'Зареждане…'],
    kind: 'prominent',
    theme,
    onPress: press(() => {
      // The battlefield stays empty until the first battle is asked for.
      arena.visible = true;
      controller?.newBattle();
    }, true),
  });
  const speed = new Button({
    label: 'Скорост ×1',
    labels: ['Скорост ×1', 'Скорост ×2'],
    kind: 'secondary',
    theme,
    onPress: press(() => controller?.toggleSpeed()),
  });
  const skip = new Button({ label: 'Пропусни', kind: 'secondary', theme, onPress: press(() => controller?.skip()) });
  const replay = new Button({ label: 'Повтори', kind: 'secondary', theme, onPress: press(() => controller?.replay(), true) });
  const soundLabel = () => (audio.muted ? 'Звук: изключен' : 'Звук: включен');
  const sound: Button = new Button({
    label: soundLabel(),
    kind: 'secondary',
    theme,
    icon: (g, color) => drawSpeaker(g, color, !audio.muted),
    onPress: () => {
      audio.muted = !audio.muted;
      sound.label = soundLabel();
      announce(audio.muted ? 'Звукът е изключен.' : 'Звукът е включен.');
      audio.play('tap');
    },
  });
  // Primary action trailing (HIG); on a narrow screen it wraps to the bottom row, nearest the thumb.
  // The sound switch is a setting, so it leads.
  const bar = new ControlsBar([sound, speed, skip, replay, newBattle]);
  const seedLabel = new SeedLabel(theme);
  const battleLog = new BattleLog(theme);
  app.stage.addChild(world, battleLog, status, seedLabel, bar);

  let worldLayout: WorldLayout = layoutFor(pickOrientation(app.screen.width, app.screen.height));
  // world (scaled to fit) > camera (shaken by hits) > arena, then each battle's scene.
  const camera = new Container({ label: 'camera' });
  const arena = new Arena(worldLayout, theme);
  arena.visible = false; // shown by the first „Нова битка“
  camera.addChild(arena);
  world.addChild(camera);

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
    seedLabel.layout(w, insets);
    // The layout (landscape / portrait) changes only between battles; mid-battle it only rescales.
    if (!controller?.hasScene()) {
      const next = layoutFor(pickOrientation(w, h));
      if (next !== worldLayout) {
        worldLayout = next;
        arena.draw(worldLayout, theme);
      }
    }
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
    battleLog.layout(logBand(fit, worldLayout, barTop));
  }

  function applyTheme(): void {
    // A switch while `app.init()` is still running: the renderer does not exist yet, and
    // the background is set from the current theme right after init.
    if (!app.renderer) return;
    app.renderer.background.color = theme.background;
    for (const b of [newBattle, speed, skip, replay, sound]) b.applyTheme(theme);
    seedLabel.applyTheme(theme);
    battleLog.applyTheme(theme);
    arena.draw(worldLayout, theme);
    status.applyTheme(theme);
    controller?.applyTheme(theme);
  }

  controller = new BattleController({
    api,
    audio,
    nextSeed: seeds.next,
    peekSeed: seeds.peek,
    showSeed: (seed) => {
      seedLabel.seed = seed;
    },
    loadTextures: loadSpriteArt,
    animatedSprites,
    world: camera,
    status,
    buttons: { newBattle, speed, skip, replay },
    announce,
    battleLog,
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
    Object.assign(globalThis, { __pokemon: { app, gsap, controller, world, Assets, audio, Ticker } });
  }
}

void main();
