# Pokémon Battle

[![CI](https://github.com/TeD0R/pokemon-battle/actions/workflows/ci.yml/badge.svg)](https://github.com/TeD0R/pokemon-battle/actions/workflows/ci.yml)

**Live demo:** https://ted0r.github.io/pokemon-battle/ (built and deployed by `.github/workflows/pages.yml`).

Press **„Нова битка“** and two random Pokémon (ids 1–151, from [PokeAPI](https://pokeapi.co/)) fight until one faints. Everything on screen is drawn with **PixiJS v8** and animated with **GSAP**; no game engine.

![One battle, Vulpix against Squirtle (seed 75): both slide in, trade four hits with damage numbers and a "super effective" word, and Squirtle wins.](docs/media/battle.gif)

## Run

Pick one of the three ways below. The commands are the same in PowerShell (Windows), Terminal (macOS) and any Linux shell.

### With Node (fastest)

Install Node **22.12 or newer** (Vite 8 and Vitest 5 need it): the installer from [nodejs.org](https://nodejs.org/), or a version manager that reads `.nvmrc` (`nvm use`, `fnm use`).

```sh
npm i
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest, plain Node, no browser)
npm run build    # type-check + production build into dist/
```

### With Docker only (no Node on your machine)

Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/) on Windows or macOS, or Docker Engine with the Compose plugin on Linux.

```sh
docker compose up --build                       # dev server with live reload: http://localhost:5173
docker compose run --rm dev npm test            # unit tests
docker compose --profile prod up --build web    # production build behind nginx: http://localhost:8080
docker compose --profile prod down              # stop
```

Port taken? Set `DEV_PORT` or `WEB_PORT`, e.g. `DEV_PORT=5174 docker compose up` in a macOS or Linux shell, or on any system put the line `DEV_PORT=5174` in a `.env` file next to `compose.yaml` (Compose reads it; the file is gitignored). The container keeps its own Linux `node_modules`, so it never clashes with one installed on the host.

### With make (shortcuts for the commands above)

`make` lists the targets. macOS and Linux have GNU make; on Windows install it with `winget install ezwinports.make`, or use Git Bash or WSL.

| Target | Runs |
|---|---|
| `make install`, `make dev`, `make test`, `make check`, `make build`, `make preview` | the npm scripts (`check` = type-check + tests) |
| `make clean` | removes `dist/` |
| `make up`, `make docker-test`, `make prod`, `make down`, `make reset` | the Docker Compose commands (`reset` also removes the volume and local images) |

## Structure

`src/battle/` is the battle logic: damage, crits, turn order, type effectiveness and a `simulateBattle()` that precomputes every turn from an injected random source. It imports neither PixiJS nor GSAP (a guard test enforces that), and its type chart is generated from PokeAPI by `scripts/gen-type-chart.mjs`. `src/api/` fetches both Pokémon in parallel with `Promise.all`, with a timeout and HTTP-status checks, maps the JSON and caches successful results. `src/view/` holds the Pixi pieces (arena, fighter, HP bar, buttons, status panel, battle log) and the GSAP effects, each returning a timeline that the caller awaits, and `src/audio/` plays the sounds with Web Audio. `src/app/controller.ts` runs the flow (idle → loading → fighting → done or error) with `async`/`await`, `src/app/seed.ts` turns one seed into the pair and every roll, and `src/main.ts` wires the Pixi application, resizing and the light/dark theme.

## What the task asked for, and where

| Requirement | Where |
|---|---|
| Two distinct ids, parallel requests, loader | `pickTwoIds`, `fetchPair` in `src/api/pokeapi.ts`; loader in `StatusLayer` |
| Network error → message + „Опитай пак“, no freeze | `BattleController.start` `catch`; an 8 s deadline on each PokeAPI request (`AbortSignal.timeout`) and on the sprite load (`withTimeout`); retry reuses the same pair and the cache |
| `Assets.load`, back/front sprites, mirrored fallback, nearest scaling | `controller.ts`, `pickSprites`, `PokemonView`; `TextureStyle.defaultOptions.scaleMode = 'nearest'` |
| Name + HP bar (Graphics), smooth shrink, green → yellow → red | `HpBar.ts` |
| Enter, attack (timeline), hit blink + damage number, crit shake, faint + „X печели!“ | `effects.ts`, `StatusLayer.ts` |
| Each turn awaited, no nested callbacks, no `setTimeout` | `play()` in `src/view/play.ts`; the turn loop in `controller.ts`; guard test |
| „Нова битка“ locked during a battle; new battle destroys objects and kills tweens | `BattleController.setState`, `BattleScene.destroy` |
| Logic testable without PixiJS | `src/battle/*`, `tests/battle.test.ts` |
| Bonus | ×2 speed (`gsap.globalTimeline.timeScale`), „Пропусни“, type effectiveness, cache, unit tests, TypeScript, phone layout; Spine effect on a crit, in the dev server only (`src/view/spine/`, see Decisions) |

## Decisions

- **Type effectiveness** uses the attacker's best type against the defender's (dual types multiply), applied *before* `max(1, …)`. Applying it after would let a Normal-type attacker deal 0 to a Ghost forever; with the multiplier at 1 the formula is exactly the one in the task. So an immune hit still deals 1, and the game calls it "Почти без ефект…" (almost no effect).
- **„Опитай пак“** retries the same pair; only the request that failed is sent again. „Нова битка“ picks a new pair.
- **Seeded battles (extra):** one number, the seed, picks the pair and every roll of the battle (`src/app/seed.ts`). It shows small in the top corner („seed 48213“) and in the start announcement; open `?seed=48213` to get that exact battle again, in dev and production builds. „Повтори“ replays a finished battle from its seed, with the same turns and animations; both Pokémon and their sprites come from the caches, so nothing is fetched.
- **Buttons are drawn with PixiJS** and use Pixi's accessibility layer, so they work with Tab, Enter and Space and are announced by screen readers. An `aria-live` line announces loading, each turn, errors and the winner.
- **Layout:** the battlefield is a fixed virtual world (800 × 450, or 450 × 800 in portrait) scaled to fit; the buttons stay in screen space at 44 px. Landscape or portrait is chosen between battles; rotating mid-battle only rescales.
- **Light and dark** follow the system setting; a unit test checks the contrast of every colour pair. Under *reduce motion* a crit flashes instead of shaking the scene.
- **Game feel (extra):** a 60 ms hit-stop at contact, a scene shake on every hit that grows with the damage (stronger on a crit), sparks in the attacker's type colour from a per-battle pool, and a slow idle breathing loop that the battle's cleanup kills with everything else. Under *reduce motion* there is no shake, hit-stop or breathing, and a short soft flash replaces the sparks.
- **Sound and music (extra):** Web Audio only (one `AudioContext`, a music bus and an effects bus), started by the first battle button press, so nothing plays or loads before it. Effects fire from the GSAP timelines, so they stay in step at ×2, and „Пропусни“ silences the ones it skips. The speaker button (first in the bar) mutes everything and remembers it. Every sound has a visual counterpart. The sounds and the 8-bar loop were generated with Stable Audio 3 small (Stability AI Community License; the outputs belong to the user); `public/audio/sounds.json` lists the prompt, seed and model of each. FLAC decoding was checked in Chrome and Firefox; Safari could not be tested here.
- **Arena (extra):** a floor, a horizon and the two platforms are drawn with Graphics in both themes. The page opens on an empty stage; the arena appears with the first press of „Нова битка“ and stays. Each fighter has a soft shadow that stays on the ground when it jumps. Hits shake a camera that holds the arena and the battle, so the floor shakes with the fighters.
- **Battle log (extra):** while a battle runs, the lines the screen reader hears also appear under the battlefield, each one as its hit lands. The newest line is shown, plus the one before it when there is room. When even one line does not fit (for example at 200 % zoom), the log stays hidden rather than cover a fighter.
- **Cries (extra):** each fighter's cry from PokeAPI (`cries.latest`) plays as it lands, and the loser's plays a little lower as it faints. Cries decoded in Chrome and Firefox. A browser that cannot decode them (Safari was not tested) stays quiet.
- **Prefetch (extra):** the seed of the next „Нова битка“ is drawn in advance, so its pair, sprites and cries load while the current battle plays, and the next battle starts at once. A request that is still running is shared, never sent twice.
- **Animated sprites (extra, off by default):** open `?animated` to use PokeAPI's Black/White animated GIFs. The browser decodes them (`ImageDecoder`) and `pixi.js/gif` plays them; both load only then. The task asks for `front_default` and `back_default`, so those stay the default. A browser without `ImageDecoder` keeps the still sprites (Chrome and Firefox were checked; Safari was not). Under *reduce motion* the GIFs stand still.
- Textures stay in Pixi's cache between battles; only display objects are destroyed.
- **Spine crit effect (dev server only):** in `npm run dev` and `docker compose up`, a crit also plays a Spine burst behind the defender: two rings and eight rays in the theme's crit colour, 0.5 s long. The battle's GSAP timeline drives it, so ×2, „Пропусни“ and the cleanup apply to it; under *reduce motion* it does not play. `?seed=3` shows one early in the battle. The skeleton, atlas and image are written by `scripts/gen-crit-burst.mjs`, not in the Spine Editor. The runtime, `@esotericsoftware/spine-pixi-v8`, is under the [Spine Runtimes License](https://esotericsoftware.com/spine-runtimes-license): evaluating it is free, but anyone else who uses a product that contains it needs their own Spine licence. So it stays out of every production build (a Vite plugin fails the build if any Spine code gets in), and a reviewer who runs the dev server needs a Spine licence.

## Docs

[docs/Zadacha_Frontend_Pokemon_Battle.md](docs/Zadacha_Frontend_Pokemon_Battle.md) is the task. [docs/PLAN.md](docs/PLAN.md) holds the plan, the decisions, the browser checks behind them and the findings register; [docs/EXTRAS.md](docs/EXTRAS.md) lists optional extras.

## Dev flags

Only in `npm run dev`: `?fail=1` (the first request fails like a dropped connection), `?forceMirror` (left fighter uses its mirrored front sprite). The Spine crit effect also runs only there (see Decisions). `?seed=N` and `?animated` work in every build (see Decisions).
