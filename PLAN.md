# Plan — Pokémon Battle (PixiJS v8 + GSAP)

Task: [Zadacha_Frontend_Pokemon_Battle.md](Zadacha_Frontend_Pokemon_Battle.md). Optional extras: [EXTRAS.md](EXTRAS.md).

## Handover (2026-12-06)

This section is the project's handover (working decision 2026-12-06: no separate HANDOVER file, so the repo stays lean for reviewers; reverse by moving it to `HANDOVER.md` or `docs/` before submission).

- **Done:** plan, premortem, deep review, HIG review (one squashed commit on `main`, "Add implementation plan for the Pokémon Battle task"). No app code yet. Throwaway prototype and probes were in the session scratchpad (gone on reboot); their results are recorded in the tables below.
- **Owner decisions so far:** Pixi-drawn buttons; extras X1, X2, X3, X4, X8; repo stays private until the owner says otherwise; nothing pushed.
- **Only the owner can:** push; make the repo public; enable GitHub Pages; log in to Hugging Face again for tvai (F10); audition sounds; approve any merge.
- **Branches (owner decision, 2026-12-06): the main task and the optional extras live on separate branches.**
  - `main`: the plan documents only (as now). Nothing is merged into it until the owner says so for that merge.
  - `task/core`: branched from `main`; core steps 1–9 (the spec). Squashed into one commit when done.
  - `task/extras`: branched from the squashed `task/core`; EXTRAS E1–E5, one commit each. If `task/core` changes later, rebase `task/extras` onto it (only while unpushed).
  - A reviewer can then read the spec solution on `task/core` alone, and the extras as a diff on top of it.
- **Next steps, in waves:**

| Wave | Unit | Who | Writes | Done when |
|---|---|---|---|---|
| 0 | `git switch -c task/core` from `main` | main thread | — | `git branch --show-current` prints `task/core` |
| 1 | Step 1 scaffold | main thread | `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts` stub, `.gitignore` | `npm test` runs (0 tests OK) and `npm run build` is clean |
| 2a | Step 2 battle logic + guard tests | agent, `general-purpose`, haiku-5-5, medium | `src/battle/*`, `tests/battle.test.ts`, `tests/guards.test.ts` | every test listed in step 2 exists and passes; the all-immune pair terminates |
| 2b | Step 3 API module | agent, `general-purpose`, haiku-5-5, medium | `src/api/*`, `tests/pokeapi.test.ts` | `pickTwoIds`, mapping, `displayName`, `pickSprites`, timeout and `res.ok` paths tested with a mocked `fetch` |
| 3 | Steps 4–8 Pixi app, views, effects, controller | main thread (integration, screenshots, HIG) | `src/view/*`, `src/app/*`, `src/main.ts` | browser probes (cleanup counts, ×2 timing, `ariaSnapshot`) and the step 9 screenshot set |
| 4 | Step 9 README, squash | main thread | `README.md` | README read-through; one squashed commit for the core |
| 5 | EXTRAS E1–E5 on `task/extras` (branched from the squashed `task/core`) | main thread (E3 needs the owner's ears) | per EXTRAS.md | per EXTRAS.md checks |

Waves 2a and 2b run in parallel after wave 1; they share no files.

## Stack (checked 2026-12-06 with a throwaway prototype)

Vite 8.4.1 + TypeScript 7.0.2 + pixi.js 8.23.0 + gsap 3.15.1, Vitest 5.1.2. Locally Node 26.12 / npm 12.2.
`npm test` and `tsc --noEmit && vite build` both ran clean with this exact set.
Engines: Vite needs Node `^20.19 || >=22.12`, Vitest `^22.12 || ^24 || >=26` → `package.json` gets `"engines": { "node": ">=22.12" }` and the README says so.

PokeAPI: `/pokemon/{id}` responds (≈424 KB JSON each, ~60 ms here). Sprites on raw.githubusercontent.com send `access-control-allow-origin: *`. All 151 ids have both `front_default` and `back_default`.

## Requirement → plan → check

| Req | What the spec asks | Where | How it is verified |
|---|---|---|---|
| 1 | two distinct ids 1–151, `Promise.all`, loading indicator | `api/pokeapi.ts`, controller, `StatusLayer` | unit test `pickTwoIds` (distinct, range, many seeds); screenshot of loader |
| 2 | network error → message + "Опитай пак", no freeze | controller `catch`, `AbortSignal.timeout(8000)`, `res.ok` | DevTools offline + `?fail=1` dev flag; screenshot of error; retry recovers |
| 3 | `Assets.load`; left `back_default` (else mirrored `front_default`), right `front_default`; nearest | `PokemonView`, `pickSprites` | unit test `pickSprites`; `?forceMirror` screenshot; prototype screenshot shows crisp pixels |
| 4 | name + HP bar (Graphics) above each; smooth GSAP shrink; green → yellow → red | `HpBar` | screenshots at > 50 %, 20–50 %, < 20 % |
| 5 | enter from side; attack timeline; hit blink + damage number; crit stronger; faint + "X печели!" | `effects.ts` | screenshots mid-attack, crit, winner |
| 6 | each turn awaited with async/await; no nested callbacks; no `setTimeout` for sequencing | `BattleScene.play` loop | guard test: no `setTimeout`/`setInterval` in `src/` |
| 7 | "Нова битка" locked during battle; new battle destroys objects and kills tweens | controller, `BattleScene.destroy` | browser probe: after 3 battles, stage child count and `gsap.globalTimeline.getChildren()` back to baseline |
| 8 | battle logic separate, testable without Pixi | `src/battle/*` | Vitest in Node env + guard test: no `pixi.js`/`gsap` import under `src/battle` |
| Bonus | ×2 (`globalTimeline.timeScale`), "Пропусни", type effectiveness, cache, tests, TS, phone resize | see steps 3, 4, 8 | timing probe for ×2; unit tests for type math; 390 px screenshot |
| Deliverable | git repo, README (`npm i`, `npm run dev`, 3–5 sentences on structure), no game engine | README | read-through |

## Structure

```
src/
  battle/            # pure logic, no pixi/gsap imports (guard test)
    types.ts         # Pokemon, Fighter, TurnEvent, BattleResult
    rng.ts           # Rng = () => number; seeded rng for tests
    rules.ts         # battleHp, firstAttacker, calcDamage, rollCrit, typeMultiplier
    typeChart.ts     # 18-type attack chart (from PokeAPI /type, checked in as data)
    engine.ts        # simulateBattle(a, b, rng) → { first, turns: TurnEvent[], winner }
  api/
    pokeapi.ts       # pickTwoIds, fetchPokemon (timeout, res.ok, mapping), pickSprites, Map cache
  view/
    play.ts          # play(tl): Promise resolving on onComplete OR onInterrupt
    Button.ts        # Pixi button: Graphics + Text, hover/pressed/focus/disabled, accessible
    HpBar.ts         # Graphics; tweened displayHp; colour thresholds; radius clamped to width/2
    PokemonView.ts   # Container: sprite (anchor 0.5) + name + HpBar
    effects.ts       # enter / attack / hit / crit / faint → Promise via play()
    BattleScene.ts   # owns objects + tweens; play(result); skip(); destroy()
    StatusLayer.ts   # idle hint, loader, error text + retry, "X печели!"
  app/
    controller.ts    # idle → loading → fighting → done | error; generation token
  main.ts            # Application.init, world container, resize, wiring
tests/
  battle.test.ts, pokeapi.test.ts, guards.test.ts
```

## Steps (one local commit per green step)

1. **Scaffold** — Vite vanilla-ts, the pinned versions above, `engines`, `.gitignore`.
2. **Battle logic (req. 8, tests first)** — pure functions with injected `rng`:
   - `hp × 3`; higher speed first, tie → `rng`.
   - `base = atk − floor(def / 2) + floor(rng() * 10)` (0..9 inclusive).
   - With the type bonus: `dmg = max(1, floor(base × mult))`; without it `mult = 1`, which is exactly the spec formula. **The multiplier goes before `max(1, …)`** (see finding F4).
   - Crit: `rng() < 0.1` → `dmg × 2`, after the floor, so a crit is ≥ 2.
   - HP clamps at 0. `simulateBattle` precomputes all `TurnEvent { attacker, defender, damage, crit, mult, hpAfter }` and has a hard turn cap as an invariant (throws if hit; a test proves it is unreachable under the rules).
   - Tests: min-1 floor, 0..9 range, tie-break both ways, crit doubling, alternation, HP exactly 0, seeded determinism, termination including an all-immune pair, attacker's best type vs defender's dual type.
   - Guard tests: no `pixi.js`/`gsap` import under `src/battle`; no `setTimeout`/`setInterval` anywhere in `src/`.
3. **API (req. 1–2)** — `pickTwoIds(rng)` (distinct, 1..151); `Promise.all` of two `fetchPokemon` with `AbortSignal.timeout(8000)` and `res.ok`; mapping to `{ id, name, displayName, hp, attack, defense, speed, front, back, types }`; `Map` cache. `displayName` formats API names (`nidoran-f` → `Nidoran♀`, `mr-mime` → `Mr. Mime`, `farfetchd` → `Farfetch’d`). `pickSprites(p)` → `{ left: back ?? front, mirrored }`, unit-tested because real data never lacks `back_default`. Dev flags: `?forceMirror`, `?fail=1`.
4. **Pixi app** — `TextureStyle.defaultOptions.scaleMode = 'nearest'` before any load (prototype: `tex.source.scaleMode === 'nearest'`); `app.init({ resizeTo: window, roundPixels: true, antialias: false, resolution: devicePixelRatio, autoDensity: true })`. Font: `system-ui` stack (Cyrillic renders, no web-font load race).
   - **World:** fighters, bars and effects live in a `world` container with a virtual size scaled and centred on resize; tweens use virtual coordinates only. Two layouts: landscape 800 × 450 and portrait 450 × 800, picked when idle or at battle start (not mid-battle; a mid-battle rotation only rescales). Portrait keeps world text ≥ 12 px on a 390 px phone (HIG H2).
   - **Controls bar** in screen space (not world-scaled): buttons ≥ 44 px tall, wraps to two rows when narrow, padded by the safe-area insets.
   - **Theme:** colour tokens with light and dark variants following `prefers-color-scheme` (listens for changes); prominent button fill `#0060df` (white text 5.6 : 1). A unit test checks every token pair: text ≥ 4.5 : 1, HP fill vs track ≥ 3 : 1, in both themes (HIG H1).
   - **Accessibility:** `AccessibilitySystem.defaultOptions.enabledByDefault = true` so the buttons exist for screen readers before any Tab (HIG H3); `<html lang="bg">`; a visually hidden `<h1>` and an `aria-live="polite"` status line that announces loading, errors, each turn ("Pikachu нанася 23 щета, критичен удар"), and the winner.
5. **Views (req. 3–4)** — sprites via `Assets.load` in parallel (default strategy `throw` rejects; a failed URL is dropped from the cache, so retry re-fetches). Left: `back`, or `front` with `scale.x = -1` and `anchor 0.5` (prototype screenshot confirms the flip). HP bar redrawn from tweened `displayHp`; green > 50 % > yellow > 20 % > red; rounded-rect radius clamped to `min(r, w / 2)` so a sliver of HP still draws; numeric `HP x / y` beside it.
6. **Effects (req. 5–6)** — each returns a timeline awaited through `play()`: enter from off-screen sides; attack jump-and-return timeline; hit blink + floating damage number (Text destroyed in its own onComplete); crit: bigger coloured number plus the word "Критичен удар!" (not colour alone) + shake of `world` (back to 0 after) — under `prefers-reduced-motion` a flash replaces the shake; faint drops + fades, then winner text. Pauses are timeline offsets or `gsap.delayedCall` — no `setTimeout`.
   - **Buttons (`Button.ts`):** hover, pressed, visible focus ring (drawn on the mapped `mouseover`/`mouseout` from the accessibility layer) and disabled (dimmed, not hidden; taps ignored; hint says "недостъпно"). One prominent button ("Нова битка", filled); "Скорост ×1/×2" and "Пропусни" are secondary (tinted). "Нова битка" reads "Зареждане…" while loading. The speed toggle shows its state in its text, not by colour.
   - **Error copy** says what happened and how to fix it: "Няма връзка с PokeAPI. Проверете връзката и опитайте пак." + "Опитай пак".
7. **Controller (req. 1, 2, 6, 7)** — idle state shows a hint; nothing loads until "Нова битка". `newBattle()`: disable buttons → `gen++` → `scene?.destroy()` (kill tracked tweens/loops first, then `container.destroy({ children: true })`; textures stay cached) → loader → `try` fetch + `Assets.load` + simulate → `await enter`, `for (turn) { await playTurn(turn); if (gen !== myGen) return; }` → faint → winner; `catch` → error + "Опитай пак" (retries **the same pair**; the cached one is not refetched); `finally` unlock if `gen === myGen`.
8. **Bonus** —
   - ×2: `gsap.globalTimeline.timeScale(2)` set **only from the button handler**, never in the same tick as creating a tween or delayedCall (see F2).
   - "Пропусни": skip flag + `progress(1)` on the running timeline (not `kill`, not a huge timeScale), then HP bars jump to final values and a short faint plays.
   - Type effectiveness: attacker's best type vs defender's types (dual types multiply), using the checked-in chart. Shown as "Super effective!" / "Not very effective…" text.
   - Spine skipped (extra runtime + assets, not worth it in 3–4 h).
9. **README** — `npm i` / `npm run dev` / `npm test`, Node ≥ 22.12, 3–5 sentences on structure, Decisions. Run the browser probes (cleanup counts, ×2 timing, `ariaSnapshot`) and screenshots: 1280 × 720 and 390 × 844, light and dark, states idle / loading / mid-battle / crit / HP < 5 % / winner / error, plus browser zoom 200 %. Run `apple-hig` again. Squash.

## Decisions (working, 2026-12-06)

- **Buttons are Pixi-drawn** (owner decision, 2026-12-06), with Pixi's accessibility layer. Prototype: `accessible = true` gives a real `<button>` shadow element that takes Tab focus and fires `pointertap` on Enter and Space (2 of 2). Reason: literal fit with "всичко се рисува с PixiJS" and shows Pixi interaction work.
- Type multiplier: attacker's best type, applied before `max(1, …)`; with the bonus off the spec formula is unchanged.
- "Опитай пак" retries the same pair; "Нова битка" picks a new pair.
- Textures are never destroyed on cleanup (Assets cache reuse); only display objects are.
- Browser probes (Playwright + local Chrome) live in a gitignored `.local/` folder, not in the deliverable; the deliverable's tests are Vitest only.
- Code, README and plan are in English; UI strings stay Bulgarian as the spec names them.

## Extras

Optional extras chosen by the owner (2026-12-06) live in [EXTRAS.md](EXTRAS.md). They start only after steps 1–9 are done.

## Premortem — 2026-12-06

**The changes:** this plan (no code yet). **Premise:** the app was built from this plan and submitted; a month later the reviewer rejected it or a user hit a bug because of a plan choice.

| # | Failure story | Check that would catch it | Result |
|---|---|---|---|
| 1 | A user pressed "Нова битка"/"Пропусни" mid-attack; the awaited timeline was killed, its promise never resolved, the controller hung and the button stayed locked forever. | Node + gsap 3.15.1: `await tl` after `tl.kill()` and after `killTweensOf` | **Found, fixed** (in plan): both TIMEOUT with plain `await tl`; with `play()` (onComplete + onInterrupt) kill → `interrupt`, killTweensOf → `complete`. Skip uses `progress(1)` (ran: resolves). |
| 2 | After a new battle started, the old loop resumed after its effect resolved and animated destroyed objects. | Same probe: killTweensOf lets the parent timeline *complete*, so code after `await` keeps running | **Found, fixed** (in plan): generation token checked after every await (step 7). |
| 3 | The mirrored `front_default` fallback was never seen working; it rendered off-position. | Fetched all 151 ids: back missing count | **Found, fixed** (in plan): 0 of 151 lack `back_default` → unit test `pickSprites` + `?forceMirror`, anchor 0.5. |
| 4 | Starting a second battle with the same Pokémon showed a blank sprite because cleanup destroyed the cached texture. | Pixi 8.23 `destroyTypes.d.ts` | Read only, holds: `texture`/`textureSource` `@default false`. |
| 5 | A sprite 404 left the loader spinning; or retry reused the cached rejected promise. | Pixi 8.23 `Loader.mjs` | Read only, holds: default strategy `throw`; on error `promiseCache[url]` is deleted. |
| 6 | Reviewer sat through a multi-minute battle. | Python simulation of the spec formula, all 11 325 pairs × 5 | Ran, holds: median 5.2 turns, p95 11.8, max ≈194, 0.2 % > 40 turns; "Пропусни" covers the tail. |
| 7 | Rotating the phone mid-battle snapped fighters while tweens pulled them back. | Plan review | **Found, fixed** (in plan): fixed virtual `world` container. |
| 8 | Floating damage numbers piled up as undestroyed Text objects. | Plan review | **Found, fixed** (in plan): Text destroyed in its own onComplete. |
| 9 | Reviewer marked the task down: "всичко се рисува с PixiJS" but buttons are HTML. | — | Not checked: owner decision (F1). |
| 10 | ×2 speed did not affect pauses between turns. | Node probe of `delayedCall` under `timeScale(2)` | Not checked in Node (0 ms, not representative). **Correction (deep review):** checked in Chrome, see D1. |
| 11 | Vite 8 / Vitest 5 failed on Node 26. | Prototype `npm test` + build | **Correction (deep review):** ran, holds — see D5. |
| 12 | Work was lost when the session ended. | `git log`, `git remote -v` | Found, fixed: repo initialised, plan committed, private GitHub repo created. |

**Second look:** row 1 originally read "wrapper fixes the hang"; **Correction:** the killTweensOf case resolves as `complete`, so the wrapper alone does not stop the stale loop — that became row 2.

## Deep review — 2026-12-06

**Scope:** the task file line by line against this plan, plus a throwaway prototype (Vite 8.4.1, TS 7.0.2, pixi.js 8.23.0, gsap 3.15.1, Vitest 5.1.2) run in headless Chrome, and live PokeAPI data (151 Pokémon, 18 types).

| # | Failure story | Check | Result |
|---|---|---|---|
| D1 | A user toggled ×2 and the next pause was skipped, or after toggling back the battle stalled for seconds. | Chrome timing probe of `gsap.delayedCall(1)` and `gsap.to(…, 1)` around `globalTimeline.timeScale` changes | **Found, fixed** (in plan, step 8): a delayedCall created in the same tick as switching to ×2 fired after 17 ms (expected 500); after switching back to ×1 it took 6533 ms and 4783 ms (expected 1000); a tween created right after switching back took 1517 ms. After one frame, or when the switch happens mid-flight, timing is right (500 / 1000 / 1250 ms). The stall grows with time since page load. Rule: change timeScale only from the button handler. Still to confirm in the real app (F2). |
| D2 | Type-effectiveness bonus produced endless battles (normal attacker vs ghost). | Simulation with the real PokeAPI type chart, all 11 325 pairs | **Found, fixed** (in plan, step 2): multiplier applied after `max(1, …)` with the attacker's primary type → 78 never-ending pairs (e.g. Pidgey vs Gastly). Multiplier before `max(1, …)` → 0. Best-type → 0. Engine also gets a turn-cap invariant. |
| D3 | Pixel art was blurry. | Prototype: `tex.source.scaleMode`, screenshot at ×4 | Ran, holds: `nearest`; screenshot shows hard pixel edges (`~/.cache/screenshots/pokemon/proto-nearest-hp-button.png`). |
| D4 | Pixi-drawn buttons were unusable from the keyboard. | Prototype: Tab, Enter, Space in Chrome | Ran, holds: Tab focuses a shadow `<button>` labelled "Нова битка"; Enter and Space fired `pointertap` 2 of 2. Gaps: the shadow element has no disabled state and no visible focus ring — handled in `Button.ts` (guard + own focus ring on the mapped `mouseover`). |
| D5 | Reviewer's `npm i && npm run dev` failed. | Prototype `npm test` (2/2), `tsc --noEmit && vite build` | Ran, holds on Node 26. Older Node fails Vitest's engine range → `engines` + README note. |
| D6 | The HP bar drew a glitch at a few HP. | Pixi `roundRect` with width < 2 × radius | Read only: plan clamps the radius; screenshot at < 5 % HP at step 9. |
| D7 | The bonus type chart missed a type and crashed on lookup. | Types present in ids 1–151 | Ran, holds: 17 types occur (no `dark`); chart covers all 18 with default 1. |
| D8 | Reviewer could not tell the battle logic is Pixi-free. | — | Plan adds a guard test (step 2). |
| D9 | Reviewer found `setTimeout` in sequencing. | — | Plan adds a guard test (step 2). |
| D10 | Names showed as `nidoran-f`, `mr-mime`. | Live API names | **Found, fixed** (in plan, step 3): `displayName` formatter. |

**Second look:** D1 measured `delayedCall` and plain tweens only; the real loop awaits timelines created after a click, which the probe suggests is safe, but that is inferred, not run — kept open as F2. D3's screenshot used a fixed ×4 scale; the scaled `world` container will use non-integer scales on some screens, which can make pixel widths uneven — accepted, checked by screenshot at step 9.

## HIG review — 2026-12-06

**Scope:** the throwaway prototype (Pixi "Нова битка" button, HP bar, dark stage) and the UI this plan describes. Prototype checked in headless Chrome at 900 × 540 and 390 × 844; screenshots in `~/.cache/screenshots/pokemon/` (`proto-nearest-hp-button.png`, `proto-phone-390.png`).

| # | Check | Result |
|---|---|---|
| H1 | Contrast (computed, WCAG formula) | **Found, fixed** (in plan, step 4): white on `#0a84ff` = 3.65 : 1 and on `#007aff` = 4.02 : 1, both under 4.5 → `#0060df` (5.62). Dark HP fills vs `#3a3a3c` track: green 5.11, yellow 7.51, red 3.2 — pass 3 : 1. Light theme with system colours on `#d1d1d6`: green 1.46, yellow 1.01, red 2.33 — fail → darker light-theme fills, lighter track, contrast unit test. |
| H2 | Text size on a phone | **Found, fixed** (in plan, step 4): 800 × 450 fitted into 390 px wide is scale 0.49, so 14 px world text renders ≈ 7 px (< 12 px floor) and a 44 px world button ≈ 21 px. Portrait layout + screen-space controls bar. Prototype phone screenshot also shows the unscaled scene clipped — expected, it had no world container. |
| H3 | Accessibility tree (`ariaSnapshot`) | **Found, fixed** (in plan, step 4): before any Tab the tree is empty (the canvas exposes nothing); after Tab it is `button "Нова битка"`. → `enabledByDefault`, `lang`, hidden `h1`, live status line. |
| H4 | Hit target | Ran, holds: prototype button 160 × 44 px. |
| H5 | States not by colour alone | Plan: HP shows numbers beside the coloured bar; crit and type effect are words; speed toggle text shows ×1/×2. |
| H6 | Keyboard and focus | Ran: Tab + Enter/Space work (D4). Visible focus ring is missing in the prototype → planned in `Button.ts`. |
| H7 | Reduced motion | Plan: shake replaced by a flash under `prefers-reduced-motion`. |
| H8 | 200 % text | Accepted limitation: canvas text does not follow the browser's text-size setting; browser zoom scales the whole scene. Screenshot at 200 % zoom at step 9 checks for clipping. |
| H9 | Light / dark | **Found, fixed** (in plan, step 4): prototype hard-codes a dark stage → tokens for both, follow `prefers-color-scheme`. |

## Findings register

| id | date | finding | status |
|---|---|---|---|
| F1 | 2026-12-06 | DOM buttons vs "всичко се рисува с PixiJS" — owner decision | closed 2026-12-06: Pixi buttons |
| F2 | 2026-12-06 | GSAP `globalTimeline.timeScale` change + tween created in the same tick → wrong durations (D1); confirm the real ×2 button is unaffected | open, check at step 8 |
| F3 | 2026-12-06 | Vite 8 / Vitest 5 on Node 26 | closed 2026-12-06 (D5) |
| F4 | 2026-12-06 | Type multiplier after `max(1, …)` → 78 endless battles (D2) | fixed in plan; test at step 2 |
| F5 | 2026-12-06 | Non-integer world scale can make pixel art uneven | accepted; screenshot at step 9 |
| F6 | 2026-12-06 | White on system blue fails 4.5 : 1; light-theme HP colours fail 3 : 1 (H1) | fixed in plan; contrast test at step 4 |
| F7 | 2026-12-06 | World-scaled text ≈ 7 px and buttons ≈ 21 px on a 390 px phone (H2) | fixed in plan; screenshot at step 9 |
| F8 | 2026-12-06 | Canvas exposes nothing to screen readers until Tab (H3) | fixed in plan; `ariaSnapshot` at step 9 |
| F9 | 2026-12-06 | Canvas text ignores the browser text-size setting (H8) | accepted limitation; zoom screenshot at step 9 |
| F10 | 2026-12-06 | tvai (`/mnt/Storage/tonverk-ai`): the Hugging Face token gets 401 on `stabilityai/stable-audio-3-small-sfx`; generation works only with `HF_HUB_OFFLINE=1` from the cached models | open, owner: `uvx hf auth login` before any new model download; not recorded in tvai's own files (other project) |
