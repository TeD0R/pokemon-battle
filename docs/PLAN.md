# Plan — Pokémon Battle (PixiJS v8 + GSAP)

Task: [Zadacha_Frontend_Pokemon_Battle.md](Zadacha_Frontend_Pokemon_Battle.md). Optional extras: [EXTRAS.md](EXTRAS.md).

## Handover (2026-12-06)

### Start here — next session (updated 2026-12-08)

- **State (2026-12-08, after the delivery follow-up):** owner, 2026-12-08: "proceed with recommendations, i allow all". `task/core` pushed with `f845282` (F45) and `f69e74b` (F38, F46); PR #3 (`task/core` → `main`) open, CI 5 of 5 green (run 48026227620; the macOS job was first cancelled by GitHub, "not acquired by Runner … capacity constraints", and passed on a re-run). **The merge of PR #3 was refused by the session's permission classifier, so `main` is still `c932959`; the owner merges PR #3** (merge commit, keep `task/core`, as for PR #1). `task/extras`: `1db7b9a` (F45) and the commit with these notes, pushed together with the premortem notes (`c957047`, `572f121`).
- **Checks 2026-12-08 (follow-up):** `task/core`: `npm run check` 106 of 106, build clean; on its dev server `f45-stall.mjs` (sprite error after 8.2 s, the retry recovered), `main-requirements.mjs` 21 of 21, `main-premortem.mjs` 5 of 5. `task/extras`: `npm run check` 158 of 158, build clean; `f45-stall.mjs` still and `?animated` (error after 8.2 s, retry recovered, 1 of 1 each), `requirements.mjs` 21 of 21, `seed-replay.mjs` (same 7 lines, 0 requests over 4 replays, 80 nodes and 2 GSAP children), `empty-idle.mjs` 4 of 4 viewports, 0 errors.
- **Earlier checks 2026-12-08:** before the first push, `npm run check` 102 of 102 (`task/core`) and 154 of 154 (`task/extras`); after it, CI 5 of 5 on both (runs 48019307556, 48019601143), Pages run 48019298242, live demo fine.
- **CI for `task/extras`:** runs on PR #2 at each push since the branch tidy-up (2026-12-08); by hand: `gh workflow run ci.yml --ref task/extras`.
- **Delivery premortem of `main` (2026-12-08, owner request):** see "Delivery premortem — `main`, 2026-12-08" below: 22 stories; F45 and F46 found, both fixed since (see its follow-up line).
- **After the push of `task/extras` (`1cf0293`):** CI by hand 5 of 5 (run 48029114139; macOS queued about 10 min); Pages run 48029108623 deployed; live demo: `live-check.mjs` (empty stage at idle; `?animated&seed=42` to "Machamp печели!", 4 GIFs 200, 0 errors) and `f45-live.mjs` (stalled sprites: sprite error after 8.2 s, „Опитай пак“ recovered, 0 page errors).
- **PR #3 review (2026-12-08, owner's `/code-review #3`, 7 nits, posted on the PR):** owner "go" on the plan: nits 1–6 fixed (F48: `34b510a` and `2c5ecb3` on `task/core`, `df25819` and the notes commit here), nit 7 accepted (F47). Checks: `task/core` `npm run check` 110 of 110, `f45-stall.mjs` (error after 8.1 s, retry recovered), `main-requirements.mjs` 21 of 21; `task/extras` 162 of 162, `f45-stall.mjs` still and `?animated` 1 of 1 each, `requirements.mjs` 21 of 21. Each new unit test went red with its part broken (no cleanup loop: 2; raw key: 1; a late rejection left unhandled: 3).
- **After the push of `f0e870d`:** CI by hand 5 of 5 (run 48042500953); Pages run 48042500378 deployed; live demo: `live-check.mjs` (empty stage at idle; `?animated&seed=42` to "Machamp печели!", 4 GIFs 200, 0 errors), `f45-live.mjs` (sprite error after 8.3 s, „Опитай пак“ recovered). PR #3 head `2c5ecb3`: CI 5 of 5 (run 48042156658); the dispositions are posted on the PR.
- **Dev server pitfall (2026-12-08):** a Vite dev server on 5173 from this tree (not started by Claude) holds Vite's command lock, so a second `vite` here refuses to start. Run the second one with `.local/vite.wt.config.mjs` (own `cacheDir`) and `--bypass-lock`, so the first keeps its pre-bundled deps (checked: 200 afterwards).
- **PR #3 merged (2026-12-08, owner: "i allow u to merge now"):** merge commit `d876add` on `main`; `task/core` kept at `2c5ecb3`; `git diff task/core origin/main` prints nothing. Check of `main` from a fresh `git clone`: `npm i` left the tree clean, `npm run check` 110 of 110, build clean, no personal paths or agent models in its docs, the status note opens `docs/PLAN.md`; dev server: `main-requirements.mjs` 21 of 21 with 0 console errors, `f45-stall.mjs` (sprite error after 8.1 s, retry recovered).
- **Reviewer handover (2026-12-08, owner: "hand over project for the job interview reviewers"):** cover note for the reviewers in `.local/notes/reviewer-handover.md` (gitignored; English); `main` unchanged at `d876add`. Checks and decisions: "Reviewer handover — 2026-12-08" below. Found F49 (repo About empty), fixed the same day on the owner's "ok for all"; this commit pushed on the same word.
- **Branch tidy-up (2026-12-08, owner: "tidy up the remote, task/core is in main, this branch should be deleted; main should be pulled in task/extras and conflicts fixed"):** `main` merged into `task/extras` (`ffa78af`); all seven conflicts keep the `task/extras` side, because every core change on `main` was already here in adapted form (the merge commit lists them), so the tree equals `78cc328`'s and `npm run check` gave 162 of 162, build clean. PR #2 retargeted to `main` (no conflict now; F44 closed); the Pages source and the `github-pages` deployment policies no longer name `task/core`; then `task/core` deleted on GitHub and locally (it was `2c5ecb3`, in `main` since `d876add`). Branches now: `main` (the task as set) and `task/extras` (`main` + the extras).
- **After the tidy-up push (`f80f029`):** CI ran on PR #2 by itself, 5 of 5 (run 48055506172); Pages run 48055497929 deployed; `live-check.mjs` (empty stage at idle; `?animated&seed=42` to "Machamp печели!", 4 GIFs 200, 0 errors). Fresh `git clone` of `task/extras`: only `main` and `task/extras` on the remote, `npm i` left the tree clean, 162 of 162 tests in 10 files, build clean. Logged out on GitHub (`.local/probe/gh-repo.mjs`): repo page "2 Branches", the About text and the demo link; PR #2 "into main from task/extras", 46 files changed, no conflict notice. PR #2's description updated for the `main` base (162 tests, the F45 row). Found F50 and F51. This notes commit is local: the push of it was refused by the session's permission check; the owner pushes it.
- **F50 and F51 (2026-12-08, owner: "ok" to both):** the tooling sentence is in the cover note (F50 closed); PR #4 fixes `main`'s branch line (F51) and is merged into `task/extras` (`e06225e`). The owner pushes `task/extras`, then merges PR #4 with a merge commit and deletes `fix/plan-branch-note`.
- **Spine crit effect (2026-12-08, owner: "plan and add it for the main branch only for local testing and reviewing", then "push, open and merge the request"):** built on `task/spine` from `main` (one commit, `c127cf4`); PR #5 merged into `main` as `37b480e` after CI 5 of 5 (run 48067241903); then `main` merged into `task/extras`. The effect runs only in the dev server; production builds, so the Pages deploy too, carry no Spine (the `dev-only-spine` plugin fails the build otherwise). Details: "Spine crit effect — 2026-12-08" below; it supersedes the F49-era decision "Spine stays out". F53 (licence for reviewers) closed by the owner the same day. The owner then asked to push `task/extras` and to delete `task/spine` and its worktree.
- **Next steps:** the owner sends the cover note (owner, 2026-12-08: later). PR #2 (`task/extras` → `main`) stays open and is never merged: it shows the extras as one diff, like the compare link in the note.
- **Only the owner can:** anything that rewrites pushed history (the commit author email and co-author lines on `main` stay as they are).
- **Probe notes:** scripts and results in `.local/probe/` (gitignored). `f39-info.mjs` and `empty-idle.mjs` force a pair by rewriting the two API requests; `page.evaluate` calls that would return a GSAP object must return nothing (probe pitfall above); in Chrome's mobile emulation `setViewportSize` leaves the page zoomed out, so taps miss afterwards.

This section is the project's handover (working decision 2026-12-06: no separate HANDOVER file, so the repo stays lean for reviewers; reverse by moving it to `HANDOVER.md` or `docs/` before submission).

- **Done:** plan, premortem, deep review, HIG review (one squashed commit on `main`, "Add implementation plan for the Pokémon Battle task"). Throwaway prototype and probes were in the session scratchpad (gone on reboot); their results are recorded in the tables below.
- **Done (2026-12-06, second session):** waves 0–4 on `task/core` — the core app, steps 1–9, squashed into one commit "Implement the Pokémon Battle core (steps 1–9)". Waves 2a/2b ran as haiku/medium agents and were checked by re-running their tests and reading every source file. Browser probes and the screenshot set live in `.local/probe/` (gitignored; `npm i` there, dev server on port 5179); results are in "Build results — 2026-12-06" below. Not run: a premortem of the code (owner rule 2026-11-12: only when asked).
- **Done (2026-12-06, owner request "tidy up, add docker compose + makefile, easy onboarding on Windows, macOS and Linux"):** `task/core` `dc784c7` pushed by the owner's request; on top of it one commit: plan docs moved to `docs/`, dead code removed, `Dockerfile` + `compose.yaml` + `Makefile` + `.nvmrc` + `.gitattributes` + `.editorconfig` + `.github/workflows/ci.yml`, README "Run" section for the three platforms. Checks: "Onboarding checks — 2026-12-06" below. That commit is not pushed.
- **Done:** onboarding commit `12045cf` pushed; PR #1 (`task/core` → `main`) opened only to run CI, all 5 jobs green. Not merged.
- **Done (2026-12-07, owner request "fix findings in #1"):** the three review comments on PR #1 (F19–F31 below) fixed in one local commit on `task/core`, not pushed. Checks: "PR #1 review fixes — 2026-12-07" below. CI has not run on it yet (needs a push).
- **Done (2026-12-07, owner "go"):** F32 (winner line over the winning upper fighter's name and HP bar) fixed in one local commit on `task/core`, not pushed. Checks: "F32 fix — 2026-12-07" below.
- **Done (2026-12-07):** `task/core` pushed on the owner's request (`6b8df59..332ddf5`); CI run 47785090579: 4 of 5 jobs green, docker failed on a connection reset (F33). Fix in one local commit, not pushed.
- **Done (2026-12-07, owner "go"):** `task/extras` branched from `task/core`; E1 (seeded battles + replay) in one local commit, not pushed. Checks: EXTRAS.md, "E1 done — 2026-12-07".
- **Done (2026-12-07):** E2 (game feel) in one local commit on `task/extras`, not pushed. Checks: EXTRAS.md, "E2 done — 2026-12-07".
- **Done (2026-12-07):** owner pushed `51a8143`: CI run 47793947332 green, 5 of 5 (F33 closed). Owner switched Pages to "GitHub Actions" (F34). E3 (sound and music) built in one local commit on `task/extras` with provisional sounds. Checks: EXTRAS.md, "E3 status — 2026-12-07".
- **Done (2026-12-07):** E4 (Pages workflow, README badge and demo link) in one local commit on `task/extras`. Checks: EXTRAS.md, "E4 status — 2026-12-07".
- **Done (2026-12-07):** E5 (README GIF, `docs/media/battle.gif`, 3.0 MB) in one local commit on `task/extras`. Wave 5 is complete except the owner's audition (E3) and the first deploy (E4).
- **Done (2026-12-07):** owner picked take B for every sound; repackaged in one commit on `task/extras`. Owner pushed `task/extras` (`c994862`): Pages run 47804707350 built, but the deploy was rejected ("Branch task/extras is not allowed to deploy to github-pages due to environment protection rules"). Adding the branch through the API was blocked for Claude by the session's permission rules; the owner adds it in the GitHub UI.
- **Done (2026-12-07):** owner allowed `task/extras` in the `github-pages` environment and pushed `b3f8e95`; Pages run 47806104106 deployed it; live demo checked (F34 closed).
- **Done (2026-12-07, owner picks: "push and open extras PR", "README submission check", extras "all"):** `4d66318` pushed; PR #2 (`task/extras` → `task/core`) opened, so the extras read as a diff on top of the core. README submission check: F35–F38 below; the README fix is `a5b17a6` on `task/core` (local, not pushed), cherry-picked to `task/extras`. Then X10, X7, X5, X6 and X9 on `task/extras`, one commit each, local, not pushed. Checks: EXTRAS.md, "Second round".
- **Done (2026-12-07, owner "continue" with step 1 of the plan):** F39 fixed: `ad22480` on `task/core` (local), cherry-picked to `task/extras` plus one commit for the GIFs and these notes. F35 closed. Found F42 (open). Checks: "F39 fix — 2026-12-07" below. A dev server left running on 5179 from the main tree now answers 504 for its pre-bundled deps (caused by this session's worktree server; see "Probe pitfall (2026-12-07, F39 session)" in the working decisions); it needs a restart.
- **Done (2026-12-07, owner request):** the stage is empty until the first „Нова битка“ (the arena was drawn at idle since X5); one local commit on `task/extras`. Checks: EXTRAS.md, "Empty stage until the first battle". The dev server on 5179 was stopped (owner: "stop it").
- **Owner, 2026-12-07:** no pushes for now; squash first, then push both branches together so Pages deploys once (plan: "Squash and push plan" below). 200 % zoom, Safari and a real phone or screen reader are out of scope (F16, F41, F42). F37 and F38 are on hold. PR #2's title and description may be updated after the push.
- **Next:** the owner approves the squash plan below; Claude squashes and runs the checks; the owner says when to push.
- **Owner decisions so far:** Pixi-drawn buttons; extras X1, X2, X3, X4, X8, then (2026-12-07) all the rest (X5, X6, X7, X9, X10); pushes only on the owner's request (so far `dc784c7`, `12045cf`, `23811bd` + `332ddf5`, `51a8143`, then `task/extras` up to `4d66318`). Seen 2026-12-07: the repo is **public** and GitHub Pages is on, serving branch `task/core` from `/` (the raw source, not the Vite build; see F34). E4 replaces that with an Actions deploy of `dist/`.
- **Only the owner can:** push; make the repo public; enable GitHub Pages; log in again to the sound tool's model host (F10); audition sounds; approve any merge.
- **Branches (owner decision, 2026-12-06): the main task and the optional extras live on separate branches.** (Since 2026-12-08 `task/core` is deleted: it is in `main`, and `main` is merged into `task/extras`; see "Branch tidy-up" above.)
  - `main`: the plan documents only (as now). Nothing is merged into it until the owner says so for that merge.
  - `task/core`: branched from `main`; core steps 1–9 (the spec). Squashed into one commit when done.
  - `task/extras`: branched from the squashed `task/core`; EXTRAS E1–E5, one commit each. If `task/core` changes later, rebase `task/extras` onto it (only while unpushed).
  - A reviewer can then read the spec solution on `task/core` alone, and the extras as a diff on top of it.
- **Next steps, in waves:**

| Wave | Unit | Who | Writes | Done when |
|---|---|---|---|---|
| 0 ✅ | `git switch -c task/core` from `main` | main thread | — | `git branch --show-current` prints `task/core` |
| 1 ✅ | Step 1 scaffold | main thread | `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts` stub, `.gitignore` | `npm test` runs (0 tests OK) and `npm run build` is clean |
| 2a ✅ | Step 2 battle logic + guard tests | agent, `general-purpose`, haiku-5-5, medium | `src/battle/*`, `tests/battle.test.ts`, `tests/guards.test.ts` | every test listed in step 2 exists and passes; the all-immune pair terminates |
| 2b ✅ | Step 3 API module | agent, `general-purpose`, haiku-5-5, medium | `src/api/*`, `tests/pokeapi.test.ts` | `pickTwoIds`, mapping, `displayName`, `pickSprites`, timeout and `res.ok` paths tested with a mocked `fetch` |
| 3 ✅ | Steps 4–8 Pixi app, views, effects, controller | main thread (integration, screenshots, HIG) | `src/view/*`, `src/app/*`, `src/main.ts` | browser probes (cleanup counts, ×2 timing, `ariaSnapshot`) and the step 9 screenshot set |
| 4 ✅ | Step 9 README, squash | main thread | `README.md` | README read-through; one squashed commit for the core |
| 5 | EXTRAS E1–E5 on `task/extras` (branched from the squashed `task/core`) | main thread (E3 needs the owner's ears) | per EXTRAS.md | per EXTRAS.md checks |

Waves 2a and 2b run in parallel after wave 1; they share no files.

## Squash and push plan (proposed 2026-12-07; done 2026-12-08)

Unpushed now: `task/core` 2 commits on `origin/task/core` (`51a8143`); `task/extras` 11 on `origin/task/extras` (`4d66318`). Pushed history is never rewritten, so only these are squashed. Each extra stays one commit, as E1–E5 are; only the pairs that belong together are folded.

| Branch | Now | After |
|---|---|---|
| `task/core` | `a5b17a6` README, `ad22480` F39 | unchanged: two different fixes, one commit each |
| `task/extras` | `7854f30` README (cherry-pick) + `2bdbb24` notes F35–F38 | one commit: the README fix and its check notes |
| | `81b51de` X10, `e9eccec` X7, `2c4d90a` X5, `ddab4e3` X6, `5c5eabe` X9, `cb67ca4` notes | unchanged: one commit per extra, then the notes |
| | `1d59ae4` F39 (cherry-pick) + `6c370b3` F39 for GIFs | one commit: F39 |
| | the empty-stage commit | unchanged |

Steps (non-interactive; the rebase todo is edited by `sed`, no editor opens; the two new messages are in `.local/squash-msgs/`, gitignored):

```sh
git switch task/extras
git branch backup/extras-pre-squash            # local only, deleted after the push
M="$PWD/.local/squash-msgs"
GIT_SEQUENCE_EDITOR="sed -i \
  -e 's/^pick 2bdbb24/fixup 2bdbb24/' -e '/^fixup 2bdbb24/a exec git commit --amend -q -F $M/readme.txt' \
  -e 's/^pick 6c370b3/fixup 6c370b3/' -e '/^fixup 6c370b3/a exec git commit --amend -q -F $M/f39.txt'" \
  git rebase -q -i origin/task/extras
git diff backup/extras-pre-squash task/extras --stat   # must print nothing: same files, fewer commits
```

Dry run 2026-12-07 on a throwaway copy of `task/extras` (tip: the empty-stage commit): no conflicts, 11 commits became 9, `git diff` against the original empty.

Checks before the push: the empty diff above; `npm run check` and `npm run build` on both branches; `requirements.mjs`, `seed-replay.mjs` and `empty-idle.mjs` against a dev server of `task/extras`.

Push, once, on the owner's word: `git push origin task/core task/extras`. Pages runs only for pushes to `main` and `task/extras`, so this gives one deploy; CI runs once on PR #1 and once on PR #2. Then: watch both CI runs and the Pages run, check the live page (empty stage at idle, `?seed=42` to the end, `?animated`), update PR #2's title and description (owner OK, 2026-12-07), delete `backup/extras-pre-squash`.

PR #2's diff: its merge base stays `51a8143`, so the diff will also show the two `task/core` fixes (the cherry-picks), the same lines as in PR #1. The description says so. Alternative: merge `task/core` into `task/extras` after the push (a merge commit; `layout.ts` needs the same conflict resolution as the cherry-pick), which leaves only the extras in the diff. Not planned without the owner's word.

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
   - Spine skipped (extra runtime + assets, not worth it in 3–4 h). Added later for the dev server only: see "Spine crit effect" below.
9. **README** — `npm i` / `npm run dev` / `npm test`, Node ≥ 22.12, 3–5 sentences on structure, Decisions. Run the browser probes (cleanup counts, ×2 timing, `ariaSnapshot`) and screenshots: 1280 × 720 and 390 × 844, light and dark, states idle / loading / mid-battle / crit / HP < 5 % / winner / error, plus browser zoom 200 %. Run `apple-hig` again. Squash.

## Decisions (working, 2026-12-06)

- **Buttons are Pixi-drawn** (owner decision, 2026-12-06), with Pixi's accessibility layer. Prototype: `accessible = true` gives a real `<button>` shadow element that takes Tab focus and fires `pointertap` on Enter and Space (2 of 2). Reason: literal fit with "всичко се рисува с PixiJS" and shows Pixi interaction work.
- Type multiplier: attacker's best type, applied before `max(1, …)`; with the bonus off the spec formula is unchanged.
- "Опитай пак" retries the same pair; "Нова битка" picks a new pair.
- Textures are never destroyed on cleanup (Assets cache reuse); only display objects are.
- Browser probes (Playwright + local Chrome) live in a gitignored `.local/` folder, not in the deliverable; the deliverable's tests are Vitest only.
- Code, README and plan are in English; UI strings stay Bulgarian as the spec names them.

Working decisions taken while building (2026-12-06; each keeps the plan's intent, reverse as noted):

- `src/battle/types.ts` (the `Pokemon`/`Rng`/`TurnEvent` contract) was written in the main thread before waves 2a/2b, so the two agents shared one shape. Reverse: n/a.
- `antialias: true` instead of the plan's `false`: with `false` the rounded buttons and HP bars had jagged edges; sprites stay crisp through `nearest` either way (screenshots). Reverse: set `false` if pixel art ever looks soft.
- Accessibility layer also gets `deactivateOnMouseMove: false`: Pixi's default removes the shadow buttons on any mouse move, which would hide them from screen readers again (read in `AccessibilitySystem.mjs`).
- Disabled buttons set `aria-disabled="true"` on Pixi's shadow `<button>` instead of a "недостъпно" hint; screen readers then say "unavailable" in their own language and the name stays clean. Pixi sets name and title only when it creates the element, so `Button.ts` re-syncs them (and on pooled-element reuse). Reverse: put the hint back in `syncA11y`.
- Type-effect words are Bulgarian ("Много ефективно!", "Не е много ефективно…", "Почти без ефект…") instead of the plan's English, to keep one UI language.
- **Immune hits keep the floor of 1 and are called "Почти без ефект…"** (working decision 2026-12-07, F19). The task's formula is `max(1, …)`, and that floor is what makes every battle end: with 0 damage, two mutually immune fighters (e.g. Normal vs Ghost) never finish (D2). "Без ефект…" next to a "1" was untrue, so the copy changed, not the rule; the aria-live text says the same ("почти без ефект"). Reverse: let `mult = 0` deal 0, add an explicit stalemate rule to `simulateBattle` (draw or tiebreak by remaining HP), and change `tests/battle.test.ts` "mult 0 (immune) → still 1".
- Button order: "Скорост ×1", "Пропусни", "Нова битка" (primary action trailing, HIG); on a phone the primary wraps to its own row at the bottom.
- "Опитай пак" lives in the screen-space status panel (prominent); in the error state two prominent buttons show, which HIG allows (one or two).
- The winner line has no panel behind it (a panel hid the winner's name on short screens); loader, idle hint and error stay centred on a panel. It sits centred at the battlefield edge on the loser's side: top when the lower fighter wins, bottom when the upper one wins (2026-12-07, F32; a fixed top edge covered the upper winner's name and HP bar). Reverse: `winnerAnchor` in `layout.ts`.
- Name and HP block are placed above each sprite's first opaque pixel row (`spriteBounds.ts`), not above the 96 × 96 box: sprites have very different transparent padding.
- Portrait world: sprite scale 3.2 and world text ×1.15, so HP numbers render at ≈ 15 px on a 390 px phone.
- The damage number starts at the defender's head (first opaque row), not mid-body, so it reads as „над него“ for tall sprites too; the crit and type words sit below it (2026-12-06, requirement check).
- Planning docs (`PLAN.md`, `EXTRAS.md`, the task file) moved to `docs/` (2026-12-06, owner asked to tidy up; this section planned it "before submission"). The README links them. Reverse: `git mv docs/*.md .`.
- Dead code removed (2026-12-06): `src/battle/index.ts` (barrel nobody imported), the default `pokeApi` instance (main builds its own), `Button.setKind` (never called).
- Docker (2026-12-06): `node:24-slim` (Debian, glibc) rather than Alpine, so the native packages match the lockfile's `-gnu` builds; the dev container keeps `node_modules` in an anonymous volume and reinstalls when the `package-lock.json` hash differs (stale-volume case); `VITE_POLL_WATCH=1` makes Vite poll, because file events from Windows (NTFS) or macOS hosts do not always reach a container; host ports overridable with `DEV_PORT` / `WEB_PORT`; production image is the static build on `nginx:stable-alpine`. Reverse: drop polling if it costs too much CPU on a host where events work.
- Makefile (2026-12-06): every target is one npm or `docker compose` command, so make stays optional; on Windows it switches to `cmd.exe` (resolves `npm.cmd`); help text avoids quotes and parentheses so it prints the same in `sh` and `cmd`; `make clean` removes only `dist/` (F17).
- CI (2026-12-06) runs on pull requests and on demand only, not on every push: macOS and Windows runners use more of a private repo's Actions minutes. Reverse: add `push:` to the triggers.
- `.nvmrc` = 24 (current LTS; the engines floor stays 22.12), `.gitattributes` forces LF so Windows checkouts keep the Makefile, Dockerfile and shell lines working.
- Dev flags: `?fail=N` fails the first N requests (so "Опитай пак" can be seen recovering), `?seed=N` added for repeatable battles; all flags only under `import.meta.env.DEV`.

Working decisions — E1 (2026-12-07):

- **One seed per battle, replanned each time.** `planBattle(seed)` builds a fresh mulberry32, picks the ids with it and hands the same rng to `simulateBattle`. „Опитай пак“ and „Повтори“ replan from the stored seed instead of keeping the `BattleResult`, so all three paths share one code path and the caches make the replay fetch-free. Reverse: keep the last `BattleResult` and textures in the controller and play them again.
- **`?seed` works in production builds too** (it was a dev flag): the point of E1 is sharing and reporting a battle, which needs the deployed build. `?fail` and `?forceMirror` stay dev-only. Reverse: move it back into `readDevFlags`.
- **The URL seed is used once**, for the first battle; every later „Нова битка“ draws a random seed in 10000–99999 (five digits, easy to read out; more seeds than the 22 650 ordered pairs). The URL is not rewritten after each battle. Reverse: `history.replaceState` with `?seed=N` at battle start.
- **Seed label:** screen space, top trailing corner inside the safe area, 13 px, `textSecondary` (contrast already tested); hidden until the first battle, kept in the error state so a failure can be reported. Text "seed N" as EXTRAS.md words it, not translated. The start announcement ends with the same "seed N." for screen readers.
- **„Повтори“** is secondary, between „Пропусни“ and „Нова битка“ (primary stays trailing); enabled only in `done`; the live region says "Повторение на битката…" instead of "Зареждане на два покемона…".

Working decisions — E2 (2026-12-07):

- **Hit-stop** 60 ms: the turn timeline has a `contact` label (0.38 s) and `hit` = contact + 0.06; the attacker's return, blink, recoil, HP tween, sparks, shake and numbers all start at `hit`. Each turn is 60 ms longer. Reverse: `HIT_STOP = 0` in `feel.ts`.
- **Shake on every hit**, not only crits: normal 2 + 12 × share px, at most 8 (4 keyframes × 0.04 s); crit 14 + 6 × share px (6 × 0.05 s, the old fixed crit shake was 14 px). Share = damage ÷ defender's max HP, clamped to 1.
- **Sparks:** a pool of 16 Graphics per scene (`ParticlePool`, in the scene root under the numbers), 10 per hit and 16 per crit, at the defender's near side; colour = attacker's first type from a fixed type palette, the same in both themes (decorative; an outline at 60 % brightness keeps pale types visible on light). Golden-angle geometry with no randomness, so a replay (E1) looks the same.
- **Breathing:** the sprite sits in a `body` container pivoted on the ground line, so `body.scale.y` 1 → 1.03 (1.4 s, sine, yoyo, endless; the right fighter 0.7 s later) keeps the feet planted and does not fight the attack tweens on the sprite. Starts when the entry finishes; tracked and killed in `destroy()`. It runs on the global timeline, so ×2 speeds it up too (accepted).
- **Reduced motion:** no hit-stop, no shake, no breathing; one soft disc (34 px, alpha 0.55, 0.24 s) in the type colour instead of sparks; the crit screen flash stays.
Working decisions — E3 (2026-12-07):

- **Files:** 48 kHz FLAC, 16-bit, mono when L = R (EXTRAS said 44.1 kHz: tvai already writes 48 kHz, and 12.8 s is a whole number of samples at both rates, so resampling would only add a step). SFX peak −6 dBFS; music −20 LUFS on a bus at 0.8. 1.8 MB in all, 1.36 MB of it the loop.
- **Loop seam:** tvai cuts the loop at a downbeat and fades the last 1 ms, so the wrap jumped from 0 to the first sample. `package.py` finds the loop inside the raw take (cross-correlation), restores the last millisecond and crossfades the first 30 ms with the take's own continuation past the loop end.
- **Trims:** whooshes, chimes, the slide and the fanfare are generated as 3 s clips (`--texture`; one-shot mode keeps only the loudest hit) and cut in `package.py`: enter 0.9 s around its peak, attack 0.6 s, super 0.9 s, error 1.1 s, faint 1.4 s, victory 2.1 s, each with a fade-out.
- **When sounds play:** enter at the slide-in; the attack whoosh with the wind-up (its peak ≈ 0.35 s in meets the contact at 0.38 s); hit or crit on contact, before the hit-stop; super or weak with its word (an immune hit uses weak); faint with the fall; the victory sting with the winner line while the loop fades over 0.8 s; the error sound with the error message. Every one of them has a visual counterpart (HIG). Rates vary ±5 % by turn index (golden ratio), so a replay sounds the same.
- **"Пропусни"** silences the sound calls that `progress(1)` jumps over and stops sounds still ringing; faint and victory still play.
- **Unlock:** the `AudioContext` is created, and the files fetched, on the first press of „Нова битка“, „Повтори“ or „Опитай пак“, so nothing loads before the first battle. Every button press clicks (`tap`); the very first one is silent because the files are still decoding.
- **Sound button:** icon-only, 44 × 44, leading in the controls bar (a setting, not an action); a speaker with waves or with a cross, so the state shows by shape; accessible name "Звук: включен" / "Звук: изключен"; a toggle announces "Звукът е изключен." / "Звукът е включен."; remembered in `localStorage` (`pokemon-battle:muted`; blocked storage means "on" and no error). On a 390 px phone the bar is two rows: sound, speed, skip / replay, new battle.
- **Picks:** option A shipped first; the owner auditioned on 2026-12-07 and chose B for every sound (`choices.json`).

Working decisions — E4 (2026-12-07):

- **Base path:** Vite keeps `base: './'` (set on `task/core`), which already works at `/pokemon-battle/`; no `VITE_BASE` variable as EXTRAS.md planned. Sounds use `import.meta.env.BASE_URL` (`./`), so they resolve under the same path.
- **Trigger:** `pages.yml` deploys on pushes to `main` **and `task/extras`**, plus on demand. EXTRAS.md said `main` only, but `main` holds only the plan until the owner merges, and a `workflow_dispatch` workflow must be on the default branch to be started from the Actions tab. The `github-pages` environment currently allows `main` and `task/core` only (read 2026-12-07), so the owner must add `task/extras` there, or the deploy job fails with a branch-policy error. Reverse: drop `task/extras` from `branches`.
- **Actions:** `checkout@v5` and `setup-node@v5` as in `ci.yml` (proven green), `upload-pages-artifact@v5` and `deploy-pages@v5` (latest majors, read 2026-12-07); no `configure-pages` (it is only needed for a framework's base URL). `npm run check` runs before the build, so a red test blocks the deploy.
- **CI on push:** left as it is (pull requests and on demand). Its reason, saving a private repo's minutes, is gone now that the repo is public; adding `push:` is the owner's call.

- **Probe pitfall (2026-12-07):** `page.evaluate(() => gsap.globalTimeline.pause())` returns the timeline, and Playwright serialising that object graph mid-battle closed the page. Wrap such calls in braces so they return nothing.
- **Probe pitfall (2026-12-07, F39 session):** a second Vite dev server for a git worktree that shares this tree's `node_modules` (symlink) re-optimised the dependencies into the shared `node_modules/.vite/deps` because its config differed (`task/core` has no `optimizeDeps.include`), so the dev server already running on 5179 from the main tree answered 504 for its pre-bundled deps (as in F17). Give a worktree's server its own `cacheDir` and another port.

Working decisions — X5–X10 (2026-12-07, owner: "all" of the extras not picked before):

- **Order:** X10, X7, X5, X6, X9: the logic-only ones first, then the visual ones, the opt-in one last. One commit each on `task/extras`.
- **X10 prefetch:** the seed of the next „Нова битка“ is drawn in advance (`seedQueue`), so its pair is known. Prefetching starts once the battle is fighting, so it never competes with the battle's own loads. A failed prefetch is ignored: the API caches successes only, and the battle reports its own errors. The API now shares a request still running, so a press during the prefetch does not fetch twice. Reverse: drop the `prefetch` call in `controller.ts`.
- **X7 cries:** the left fighter cries at 0.2 s and the right at 0.7 s of the entrance; the loser cries at rate 0.85 as it faints. The level is 0.25 (−12 dB), measured against `hit`. A cry that fails to load is remembered as failed, so a replay does not fetch it again. Without a cry, the fighter is silent; every cry has a visual counterpart (entrance, faint).
- **X5 arena:** hidden until the first „Нова битка“ (owner, 2026-12-07: "when the page is first opened the scene should be empty"); the press shows it, before the loading state, and it stays for every later state, the error state included. It appears at once, without a fade, like the loader. The platforms belong to the arena now, not to the fighters. The loser's platform stays at full strength (it used to fade to 25 %), because it is part of the place, not of the Pokémon. Hits shake a `camera` container (arena and battle) instead of the battle's root; the scene resets the camera when it is destroyed. The floor reaches 3 world widths past each side and 4 heights down, so it meets the screen edges.
- **X6 battle log:** screen space, in the strip between the lower platform and the controls bar, visible only while fighting (the winner line takes over at the end and can sit at that same edge). A turn's line appears on stage at impact, while the live region keeps its timing (before the attack). When even the newest line does not fit, the log is hidden instead of covering a fighter (HIG: show less when space is short).
- **X9 animated sprites:** a URL flag, `?animated`, in every build, not a button: the bar already has five buttons on a phone, and the task asks for the still sprites. The browser decodes the GIFs (`ImageDecoder`, a browser API) and `pixi.js/gif` only plays them (`GifSource` built from the decoded frames, `GifSprite`). pixi's own decoder was dropped because it cut parts off sprites (F40). Without `ImageDecoder` the flag falls back to the still sprites. The player is a dynamic import, also listed in Vite's `optimizeDeps.include` so the dev server does not ask for a reload when it first meets it. Under reduce motion a GIF shows its first frame. `PokemonView.destroy` calls `GifSprite.destroy(false)` first, because that method destroys the cached GIF data for any truthy argument, including `{ children: true }`.

Working decisions — F39 (2026-12-07):

- **Move the upper fighter, not the block:** in landscape the upper fighter's home moves from y 190 to 212, the lowest point that leaves room for the info block (66 + 8 gap + 6 edge) above a sprite drawn to the very top of its 96 px box. The other option in F39, putting the block beside a tall sprite, would leave the name in a different place for some Pokémon (HIG: consistency) and does not fit in portrait, where the sprites are almost as wide as the world. Portrait already had the room. The arena's horizon follows the upper platform (X5), so it moves down with it. Reverse: set `LANDSCAPE.right.y` back to 190; the `infoTop` test then fails.
- **Room for every sprite, not only the measured ones:** the tallest still sprites need less (front row 5, Pidgeotto: y 199 would do), but 212 holds for any 96 px sprite and gives the GIFs a simple bound (next point).
- **GIFs stay inside the still sprite's box:** a GIF that stands on the ground line and would reach past the 96 × 96 box (higher than its top, or wider) is drawn smaller (`gifScale`), so every rule made for the still sprites holds in `?animated` too. 13 front and 18 back GIFs of ids 1–151 shrink, most by less than a tenth; the most is Pidgeotto's front (117 px tall, × 0.665). A rule based only on the room under each block was tried first: it kept the block clear, but in portrait Moltres's 128 px wide GIF then covered Fearow's name and HP bar and ran off the right edge. Non-integer scales draw some pixel rows twice (accepted, as F5).
- **Winner-line check (F32) judges the drawn Pokémon:** the browser probe and the unit test now compare the line with the sprite cut at its last opaque row (the 96 px box's lower rows are transparent) or its platform, whichever is lower. With the fighter 22 px lower, the line at 200 % zoom on `task/extras` (two rows of buttons) overlaps the transparent bottom of Machamp's box but not Machamp.

Working decisions — delivery follow-up (2026-12-08, owner: "proceed with recommendations, i allow all"):

- **F45, sprite deadline:** the sprite load races an 8 s `AbortSignal.timeout` (`withTimeout`, `src/app/deadline.ts`), the same deadline as each PokeAPI request; `setTimeout` stays out of `src/` (guard test). On a timeout the stalled request is dropped from Pixi's loader cache (`Assets.loader.promiseCache`, a public field) and, on `task/extras`, from the GIF map, so „Опитай пак“ sends a fresh request. Cost: if the stalled request completes later, Pixi warns "[Cache] already has key" in the console (seen in `f45-stall.mjs`; harmless). Reverse: drop the cache cleanup; a retry then waits on the stalled request again and times out again.
- **F38 and F46, notes on `main`:** `main`'s `docs/PLAN.md` opens with a short status note instead of the handover; the handover (with the agent models) stays here on `task/extras`, the working branch. The personal tool paths and the token note are gone from both branches; the exact sound-tool commands moved to the gitignored `.local/notes/sound-generation.md`. Reverse: restore from `git show 2a7eda6:docs/PLAN.md`.
- **Not done: rewriting `main`'s history** for the commit author email or the co-author lines. That would rewrite pushed, merged history; it stays the owner's call.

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

## Build results — 2026-12-06

Browser: headless Chrome via `playwright-core` 1.65.2, dev server, scripts in `.local/probe/` (`states.mjs`, `probes.mjs`, `extras.mjs`). Screenshots in `~/.cache/screenshots/pokemon/`.

| Check | Result |
|---|---|
| Unit tests | 88 of 88 pass (battle 33, guards 3, API 23, theme 24, layout 5) |
| `npm run build` | clean (tsc 0 errors, Vite build OK) |
| Screenshot set | 1280 × 720 and 390 × 844, light and dark: idle, loading, mid-battle, crit, HP sliver (3 %), winner, error (`*-idle.png` … `*-error.png`); 200 % zoom (`zoom200-640x360-*.png`); reduced-motion crit, `?forceMirror`, live switch to dark, rotation mid-battle |
| Cleanup (req. 7) | idle baseline 23 stage nodes, 0 GSAP children; after each of 3 battles: 41 nodes, 1 scene, 0 GSAP children, 0 leftover effect objects (constant, no growth) |
| "Пропусни" | done 1.04 s after the press in 3 of 3 battles; HP bars equal the simulated final HP in 3 of 3 |
| ×2 (F2) | ×1 turn 1633 ms (timeline 1.63 s); ×2 turn 817 ms in 2 battles; 23 toggles at random moments mid-battle: turn gaps 1067–1634 ms, no stall, no skipped pause |
| Accessibility tree | before any Tab: `heading "Pokémon Battle"`, status paragraph, `button "Скорост ×1"`, `button "Пропусни" [disabled]`, `button "Нова битка"`; error state adds `button "Опитай пак"` |
| Keyboard | focus "Нова битка" + Enter starts a battle; focus stays on the button (label "Зареждане…"); one visible focus ring (screenshot `1280x720-light-focus.png`) |
| Retry | `?fail=1`: error shown; "Опитай пак" sent 1 new API request (the failed one), the cached one was not refetched; battle started |
| Reduced motion | crit: scene root offset stayed 0 px (flash, no shake) |
| Mirror fallback | `?forceMirror`: left sprite `scale.x = -2.75`, faces right |
| Rotation | mid-battle: layout stays landscape (rescale only); next battle picks portrait |
| Console | 0 errors except the expected logged `PokeApiError` under `?fail` and Chrome's GL "ReadPixels" warnings caused by screenshots |

## Requirement check — 2026-12-06 (before push)

Owner asked to verify every requirement of the task file before pushing. Browser checks: `.local/probe/requirements.mjs`, 21 of 21 pass (headless Chrome, dev server). Plus a fresh `git clone` of `task/core`: `npm i` (0 vulnerabilities), `npm test` 88 of 88, `npm run build` clean.

| Task item | Check | Result |
|---|---|---|
| Nothing loads before „Нова битка“ | API requests before the click | 0 |
| 1 Two distinct ids 1–151 | unit tests (1 000 seeded runs) + browser ids | pass (e.g. 78, 81) |
| 1 Parallel requests (`Promise.all`) | browser: second request started before the first finished (responses held 600 ms) | pass; `Promise.all` in `fetchPair` |
| 1 Loader while loading | state `loading`, spinner + "Зареждане…" visible | pass |
| 2 Network error → message + „Опитай пак“, no freeze | offline, never-answering API (timeout after 8.0 s), HTTP 503, sprite host down: each shows its message and the retry button; the speed toggle still worked while loading; „Опитай пак“ recovered in 4 of 4 | pass |
| 3 `Assets.load`, left `back_default`, right `front_default`, nearest | sprite textures equal `Assets.get(url)`; left scale.x > 0 (back sprite), `source.scaleMode` = `nearest` for both; mirror fallback via `?forceMirror` (scale.x −2.75) | pass |
| 4 Name + HP bar (Graphics) above each | name text present, info block ends above the sprite's first opaque row, bar is `Graphics` | pass |
| 4 Smooth GSAP shrink, green → yellow → red | 30 distinct HP values during one hit; colour bands unit-tested; red and green in screenshots | pass |
| 5 Enter from the sides | at battle start left x = −120 (home 215), right x = 960 (home 585) | pass |
| 5 Attack: jump to the opponent and back (timeline) | attacker moved 151 px, ended at 0,0 | pass |
| 5 Hit: blink + damage number above | defender alpha down to 0.19; number at the defender's head (within 60 px of its top) | pass (number moved to the head this round) |
| 5 Crit: something stronger | "Критичен удар!" word, number ≥ 40 px, scene shake 11.9 px, back to 0,0 (flash under reduced motion) | pass |
| 5 Faint + „X печели!“ | loser alpha 0, dropped 70 px; panel and live region read "Rapidash печели!" | pass |
| 6 async/await, no nested callbacks, no `setTimeout` | guard test; `grep` finds no ticker/rAF/timers/CSS animation in `src/` | pass |
| 7 „Нова битка“ locked during battle | real mouse click mid-battle: generation and state unchanged, `aria-disabled="true"` | pass |
| 7 New battle destroys objects, kills tweens | old scene root and sprites `destroyed`, 0 tweens on old targets, old root gone from the world | pass |
| 8 Logic testable without Pixi | Vitest in Node; guard test: no pixi/gsap under `src/battle` | pass |
| Bonus ×2, „Пропусни“ | see "Build results" | pass |
| Bonus cache | refetching a loaded id sends 0 requests | pass |
| Deliverable | README: `npm i`, `npm run dev`, 5-sentence structure; dependencies only `pixi.js` and `gsap` (dev: Vite, TypeScript, Vitest, @types/node) | pass |

## Onboarding checks — 2026-12-06

| Check | Result |
|---|---|
| `make help`, `make check`, `make build` + `make clean`; `make -n` for the Docker targets | ran on Linux: help prints, check = 88 tests, clean removed `dist/`; dry-run shows the expected `docker compose` commands |
| `docker compose up --build dev` (`DEV_PORT=5180`, owner's own server held 5173) | page 200, pre-bundled `pixi.js` 200; browser battle started; editing a host file reloaded the page in 171 ms (`page reload src/view/fonts.ts`) |
| Stale `node_modules` volume (hash overwritten, container restarted) | `npm install` ran ("up to date"), hash restored, dev server started |
| `docker compose run --rm dev npm test` / `npm run check`; `make docker-test` | 88 of 88 each |
| `docker compose --profile prod up --build web` (`WEB_PORT=8081`) | 200; keyboard-only battle to "Hitmonlee печели!", 0 console errors, dev handle not exposed; the CI title grep passes |
| linux/arm64 image (Apple Silicon) via buildx emulation, `--target build` | `npm ci`, 88 of 88 tests, build OK |
| Node 22.12 (`docker build --build-arg NODE_VERSION=22.12 --target build`) | `npm ci`, 88 of 88 tests, build OK |
| Lockfile has native packages for every platform | rolldown, lightningcss and TypeScript 7 bindings for win32 x64/arm64, darwin x64/arm64, linux gnu/musl x64/arm64 |
| CI workflow | ran on GitHub via PR #1 (manual runs need the workflow on `main`): run 47704373837, 5 of 5 jobs green — Node 24 on Windows (47 s), macOS (13 s), Ubuntu (25 s), Node 22.12 on Ubuntu (18 s), Docker images + tests + nginx title check (47 s) |

## PR #1 review fixes — 2026-12-07

Browser checks: `.local/probe/review-fixes.mjs` and `review-immune-phone.mjs` (headless Chrome, dev server on 5179). Screenshots in `~/.cache/screenshots/pokemon/review-*.png`.

| Check | Result |
|---|---|
| `npm run check` | `tsc` clean; 95 of 95 tests (6 files; was 88, +4 `messages`, +2 `pokeapi`, +1 `battle`) |
| Immune hit, Rattata (normal) → Gastly (ghost/poison), light, dark, 390 px | canvas shows "1" and "Почти без ефект…", fits at 390 px; aria-live: "Rattata нанася 1 щета, почти без ефект. Gastly: 89 HP." |
| Winner shown, focus on „Нова битка“, system theme light → dark | status alpha 1, 0 tweens on it (no fade replay), focus stays on „Нова битка“, background `#1c1c1e` |
| Error shown, focus on „Скорост ×1“, theme dark → light | focus stays on „Скорост ×1“ (before: moved to „Опитай пак“) |
| DPR 1 → 2 with a size change (browser zoom) | renderer resolution 2, canvas 2400 px for 1200 CSS px |
| DPR change without a resize (display move) | not checkable: headless Chrome does not dispatch the dppx media change for a CDP DPR-only override; the `matchMedia` listener is untested |
| Theme switch during `app.init()` | not run (no reliable way to time it headless); guarded by `if (!app.renderer) return` and a background set after init |
| `npm ci` in `node:24-slim` with `node_modules` as an anonymous volume (dev container fallback) | installs twice, clears a stale file, host lockfile byte-identical |
| `node scripts/gen-type-chart.mjs` | output equals the committed `typeChart.ts` except the "Generated by" path |
| CI `curl --retry` | not run (needs a push) |

## F32 fix — 2026-12-07

Browser check: `.local/probe/f32-winner.mjs` (results in `f32-winner.json`; headless Chrome, dev server on 5179); `?seed=42` → Machamp (right, upper) wins, `?seed=11` → Rapidash (left, lower) wins. Screenshots `~/.cache/screenshots/pokemon/f32-*.png`.

| Check | Result |
|---|---|
| `npm run check` | `tsc` clean; 100 of 100 tests (+5 in `tests/layout.test.ts`, one of them checks the line against the worst-case winner box at 1280 × 652, 640 × 292 and 390 × 714) |
| Line bounds vs the winner's sprite and info bounds | no intersection in 6 of 6 cases: 1280 × 720 (seed 42 light, seed 11 dark), 640 × 360 @2x (both seeds), 390 × 844 @3x (both seeds); line inside the screen in 6 of 6 |
| Done state, then resize 1280 → 640 and a light → dark switch | line follows (bottom edge, x 175–464), still no intersection |
| Console | 0 errors except Chrome's GL "ReadPixels" warnings from screenshots |

## F39 fix — 2026-12-07

`ad22480` on `task/core` (cherry-picked to `task/extras`) moves the upper landscape fighter down; one more commit on `task/extras` keeps the GIFs inside the still sprite's box. Browser checks: `.local/probe/f39-info.mjs` (results in `f39-core-info.json`, `f39-extras-info.json`, `f39-gif-info.json`), which forces the pair by rewriting the two API requests; headless Chrome against dev servers on 5181 (`task/core` worktree) and 5182 (`task/extras`). Sprite data: all 302 still sprites and all 302 Black/White GIFs of ids 1–151, measured with Pillow. Screenshots `~/.cache/screenshots/pokemon/f39-*.png`.

| Check | Result |
|---|---|
| `npm run check` | `task/core`: `tsc` clean, 102 of 102 tests (+2 in `tests/layout.test.ts`); `task/extras`: 154 of 154 (+3) |
| New tests fail on the old layout | with `right.y` back at 190, "fits above a sprite drawn to the top of its box" fails |
| Before, `task/core`, Charizard vs Pidgeotto (front row 5), 1280 × 720 | right fighter's block clamped: 4 px between "HP 189 / 189" and the wing tip, against 16 px on the left |
| After, still sprites, 3 pairs (Charizard vs Pidgeotto, vs Machamp; Dragonite vs Articuno) × 1280 × 720 light and dark, 640 × 360 @2x, 390 × 844 @3x light and dark, on both branches | the right fighter's gap under its block is within 1 px of the left fighter's (never clamped) in 30 of 30 shots (1280: 15–16 px, 200 %: 4–6 px, phone: 10–11 px); 0 console errors |
| After, `?animated`, Charizard vs Pidgeotto, Fearow vs Moltres, Charizard vs Machamp, same 5 sizes | right gap within 1 px of the left's in 15 of 15; Pidgeotto drawn at 1.83 (landscape) and 2.13 (portrait), Moltres at 2.06 and 2.40, Machamp unscaled (2.75, 3.2) |
| `requirements.mjs` on `task/extras` | 21 of 21, 0 console errors. Not run on `task/core`: the probe now reads the extras' `camera` |
| `f32-winner.mjs` on `task/extras` | the line clears the winner's info block and drawn Pokémon in 8 of 8 cases; it touches the transparent bottom of Machamp's 96 px box in 3 (640 × 360 @2x, and the 1280 → 640 resize before and after the theme switch) |
| `x9-gif.mjs`, `x5-arena.mjs`, `seed-replay.mjs` on `task/extras` | GIF bottom on the ground line (82 / 95 px), 0 new GIF requests on replay, 2 tickers; 80 stage nodes and 2 GSAP children after each battle, camera at 0; two loads of `?seed=42` give the same 7 lines, 0 requests over 4 replays; 0 console errors besides Chrome's GL "ReadPixels" warnings |
| Left (lower) winner with a row-4 back sprite at 640 × 360 @2x on `task/extras` (`f42-left-winner.mjs`, Charizard vs Magikarp) | the winner line's box overlaps the block's by 7 px; the glyphs stay about 4 px apart (F42) |

## Delivery premortem — `main`, 2026-12-08

**The changes:** `main` at `c932959` (merge of PR #1; its tree equals `task/core` `2a7eda6`, `git diff 2a7eda6 c932959` is empty), the whole app as a reviewer receives it. **Premise:** the owner sent the repo link for the job application; a month later the reviewer had rejected it, or hit a bug, because of something on `main`.

Checks ran on a detached worktree of `origin/main` and on a fresh `git clone` from GitHub (`npm i`, `vite --port 5181`, `vite preview --port 5182`), Chrome headless unless noted. Probes: `.local/probe/main-requirements.mjs` (`requirements.mjs` adapted to `main`: no arena camera, the scene root shakes), `main-premortem.mjs`, `main-mirror.mjs`, `ff-core.mjs`, `prod-smoke.mjs`, `live-check.mjs`; results in `main-*.json`; screenshots `~/.cache/screenshots/pokemon/main-pm-*.png` and `req-*.png`.

| # | Failure story | Check that would catch it | Result |
|---|---|---|---|
| 1 | The reviewer cloned `main`, ran `npm i` and `npm run dev`; the install rewrote the lockfile or the dev server did not start. | Fresh clone from GitHub, `npm i`, `git status`, dev server | Ran, holds: 0 vulnerabilities, worktree clean after `npm i`, page served (Node 26 here; older Node in row 2) |
| 2 | On Windows or macOS, or on Node 22.12, the build or the tests failed. | CI on the same tree | Ran, holds (reproduced in CI): run 48019307556 on `2a7eda6`, 5 of 5 jobs (Node 24 on ubuntu, windows, macos; Node 22.12; docker build, tests and nginx serving the title). CI never ran on `main` itself (`ci.yml` has no push trigger); the tree is identical |
| 3 | The damage or turn rules drifted from the task's formula (random 0..8, crit before `max`, a speed tie not random, HP × 2, 20 % crits) and the tests stayed green. | 10 mutations of `rules.ts`, `engine.ts`, `pokeapi.ts`, `controller.ts`, each run with `vitest` | Ran, holds: each mutation turned 1 to 3 of 102 tests red (also: same id twice, sequential requests, a `setTimeout` in the controller, a `pixi.js` import in `src/battle/`, no turn alternation). Unmutated: `npm run check` 102 of 102, build clean |
| 4 | The two requests ran one after the other, or the loader never showed. | `main-requirements.mjs` 1-loader, 1-parallel (each response held 600 ms) | Ran, holds: spinner visible while loading; the second request started before the first ended |
| 5 | A network error froze the page or showed no way out. | 2-offline, 2-timeout (API never answers), 2-http-503, 2-sprite (sprite request aborted) | Ran, holds: 4 of 4 show the message and „Опитай пак“ (offline 315 ms, timeout 8012 ms), and the retry recovered |
| 6 | On a stalled connection (the socket opens, nothing arrives) the reviewer watched „Зареждане…“ forever with „Нова битка“ locked: the sprite load has no timeout, unlike the API's 8 s `AbortSignal.timeout`. | `main-premortem.mjs` S1: sprite requests routed to never answer | **Found, not fixed (F45):** state still `loading` after 20 s, „Нова битка“ `aria-disabled="true"`, no message, no console error (`controller.ts:115`, `main.ts:172`) |
| 7 | A double click on „Нова битка“ started two overlapping battles. | S2: double click plus a click at idle | Ran, holds: generation 1, battle ended, 0 errors |
| 8 | „Пропусни“ during the entry at ×2 hung, or left wrong HP or the wrong winner. | S3: ×2 on, three battles, „Пропусни“ 80 ms into the entry | Ran, holds: each battle done in about 1 s; loser HP 0, winner HP equals the simulation, winner line matches, no floating texts left |
| 9 | Turning a phone mid-battle broke the battle. | S4: 1280 × 720 → 390 × 844 → back during a battle | Ran, holds: the battle ended, 0 errors. The world keeps its landscape layout and only rescales until the next battle (decision, F7), so its text is small in the screenshot |
| 10 | Old objects and tweens piled up across battles (requirement 7). | 7-cleanup; S5: 15 skipped battles, stage objects and GSAP children counted after battle 3 and battle 15 | Ran, holds: old root and sprites destroyed, 0 tweens on old targets; 41 objects and 0 GSAP children both times |
| 11 | „Нова битка“ could be pressed during a battle. | 7-locked: a real mouse click mid-battle | Ran, holds: generation unchanged, `aria-disabled="true"` |
| 12 | The mirrored `front_default` fallback was drawn off-position or unmirrored. | `main-mirror.mjs` with `?forceMirror` | Ran, holds: front texture, scale x −2.75, anchor 0.5, at its home x; screenshot `main-pm-force-mirror.png` |
| 13 | The production build exposed the dev flags or broke. | Fresh-clone `npm run build`, `vite preview`, `prod-smoke.mjs` with `?fail=3&seed=1` | Ran, holds: a full battle to the winner line, `?fail` ignored, no dev handle, 0 errors |
| 14 | A reviewer on Firefox saw a blank canvas. | `ff-core.mjs`: Firefox 159 headless over WebDriver BiDi (`channel: 'moz-firefox'`) | Ran, holds: WebGL renderer, battle to the winner line, 0 errors, crisp sprites in the screenshot. **Correction (second look):** the battle was driven through the controller, not by clicks, so Pixi's pointer events in Firefox are not covered |
| 15 | A README link was dead, or the structure paragraph broke the task's 3–5 sentences. | Every README link (files exist, URLs by `curl -L`); sentence count | Ran, holds: 3 files present, 5 URLs answer 200; 5 sentences |
| 16 | The README's dev flags (`?seed`, `?fail`, `?forceMirror`) did not exist on `main` (seeded replay is an extra). | `main.ts:18-36`, `103`, `171`; probes that used the flags | Ran, holds for `?fail` (rows 5, 13) and `?forceMirror` (row 12). **Correction (second look):** "repeatable" is read only: the seeded rng drives both `pickTwoIds` and `simulateBattle`, but no run here compared two seeded battles on `main` |
| 17 | The live demo the README points to was down. | `live-check.mjs` | Ran, holds: empty stage at idle; `?animated&seed=42` to "Machamp печели!", 4 GIFs 200, 0 errors |
| 18 | The reviewer opened `docs/PLAN.md` from the README and read a handover that contradicts the repo: "`main`: the plan documents only (as now)", "repo stays private", PR #1 "Not merged", "Next: owner pushes the F33 fix", and a register that stops at F33 with F33 still waiting for CI. | `git show origin/main:docs/PLAN.md` | **Found, not fixed (F46)**: lines 12, 16, 17, 20 and 333 of `main`'s copy; the current notes live only on `task/extras` |
| 19 | The reviewer read personal working notes in `main`'s docs: a `/mnt/Storage/…` tool path, a `/home/…` path, the Hugging Face token note, the agent models used. | `grep` over `main` | Found, not fixed (F38, on hold): `docs/EXTRAS.md:36-37`, `docs/PLAN.md:30-31` and `310` |
| 20 | An unexpected throw mid-battle only reached the console and left the buttons locked. | `controller.ts:156-169` | Read only, holds: `catch` sets the error state with „Опитай пак“; `finally` ends any current run still in loading or fighting in an error. The throw path itself was not exercised |
| 21 | A keyboard user could not reach „Опитай пак“, or a mouse user had focus pulled. | F14-keyboard-retry, F14-mouse-focus-unchanged | Ran, holds: 2 of 2 |
| 22 | It failed where nobody looked: Safari, a real phone, a screen reader, Docker Desktop on Windows or macOS. | — | Not checked: no Safari or devices here (F16, F18, F41 cover the rest; Safari for the core is not in the register before this row) |

**Counts:** Ran, holds 17; Read only, holds 1; Found, fixed 0; Found, not fixed 3 (F45, F46, F38); Not checked 1.

**Second look:** rows 14 and 16 corrected (above). Row 5 holds only for the API: its "never answers" route covers PokeAPI, which is how row 6 was found. Row 10 counts only running tweens and attached objects; destroyed objects still referenced elsewhere would not show, and the task asks only for `destroy` and stopped tweens. The earlier "21 of 21" in the handover ran on `task/extras`; the run in rows 4–11 and 21 is the first full requirement probe on `main`'s final tree: `main-requirements.mjs` 21 of 21, 0 console errors.

**Gates on the final HEAD (`c932959`):** `npm run check` 102 of 102, `npm run build` clean, CI 5 of 5 on the identical tree, browser probes above. Nothing on `main` changed.

**Follow-up (2026-12-08, owner: "proceed with recommendations"):** F45 fixed (`f845282` on `task/core`, `1db7b9a` here); F46 and the `main` part of F38 fixed (`f69e74b`); PR #3 carries both to `main` (CI 5 of 5, merge by the owner). Row 6 now passes: `main-premortem.mjs` S1 on `task/core` ends in `error`, and `f45-stall.mjs` recovers on „Опитай пак“.

## Reviewer handover — 2026-12-08

What the reviewers get: the repo link (`main` = the task as set), the live demo (the `task/extras` build) and a link to the extras as one diff. The cover note is `.local/notes/reviewer-handover.md` (gitignored: personal correspondence).

Checks behind the note (2026-12-08):

| Check | Result |
|---|---|
| Fresh `git clone --branch main` from GitHub (`d876add`): `npm i`, `git status`, `npm run check`, `npm run build` | 52 packages, tree clean, 110 of 110 tests in 7 files, build clean |
| Same for `task/extras` (`a08e64d`) | tree clean, 162 of 162 tests in 10 files, build clean |
| Live demo, `.local/probe/live-check.mjs` | idle: hint shown, 0 errors; `?animated&seed=42`: to „Machamp печели!“, 4 GIFs 200, 0 errors |
| GitHub compare `main..task/extras` (two dots), headless Chrome (`.local/probe/gh-compare.mjs`) | "46 changed files, 2,368 additions and 191 deletions", the same as local `git diff origin/main origin/task/extras`; three dots and PR #2 show 48 files (the cherry-picked fixes, merge base `51a8143`), and PR #2 is marked conflicting (F44) |
| `git grep` on `main` for agent names, model names, `/home/`, `/mnt/`, the token note | 0 hits; `task/extras` keeps them in this file (F38 decision) |
| CI on `main`'s tree | PR #3 run 48042156658, 5 of 5 (Node on Windows, macOS, Linux, Node 22.12, Docker) |

Working decisions (2026-12-08):

- **The handover is a cover note, not a repo file.** `main` was checked from a fresh clone and through the delivery premortem; a "For reviewers" README section would need another PR, CI run and merge for text the README already holds (run, structure, requirement table). Reverse: add the section through a PR to `main`.
- **The note links `compare/main..task/extras`, not PR #2.** The two-dot view shows only the extras; PR #2 shows 48 files and a conflict. Since the branch tidy-up (2026-12-08) PR #2 targets `main` and shows the same 46 files with no conflict; the link stays, as both now agree.
- **English**, like the README and the docs. Reverse: translate the note into Bulgarian, the language of the task.
- **No statement on tooling in the note body.** `main`'s history carries Co-Authored-By lines and `task/extras` names the agent models; whether the note says so up front is the owner's call. An optional sentence sits under the note.
- **No time spent stated:** not recorded anywhere in the project.
- **Spine stays out (owner asked why, 2026-12-08).** Facts checked on esotericsoftware.com that day: the runtime is `@esotericsoftware/spine-pixi-v8` (~4.2, needs PixiJS ≥ 8.16, so it would fit); it loads a skeleton (`.skel` or `.json`), an `.atlas` and its `.png` pages, which only the Spine Editor makes; "Purchasing Spine enables saving projects and exporting animation data", so the free trial cannot export (Essential is $69); the Spine Runtimes License asks that each user hold an editor licence unless the integrator has one, and evaluation is outside that. PokeAPI's sprites are single images, so Spine could only add a separate crit effect, not animate the Pokémon. The crit already has a stronger effect (scene shake, or a flash under reduce motion). Reverse: the owner buys an editor licence (or supplies an exported effect), then about 2–3 h for the effect, its loading and cleanup in `BattleScene.destroy`, and the checks (estimate). **Superseded 2026-12-08:** the owner asked for it on `main` for local testing and review only. The skeleton is now written by a script, so no editor export is needed, and the runtime stays out of production builds. See "Spine crit effect — 2026-12-08".

## Spine crit effect — 2026-12-08 (dev server only)

The task's last bonus, „Spine ефект при критичен удар“. Owner decision (2026-12-08): add it to `main` for local testing and review only, without buying the Spine Editor.

**Licence facts** (read on esotericsoftware.com and in the spine-runtimes README, 2026-12-08). Building the runtime in and evaluating it costs nothing. Anyone else who uses a product that contains it needs their own Spine licence, unless the integrator holds one. The free trial cannot save or export, so it cannot make the skeleton files. So:

- The skeleton is written by hand. `scripts/gen-crit-burst.mjs` writes the skeleton JSON, the atlas and the PNG; no editor is involved. The JSON follows the 4.3 parser (`SkeletonJson.js` in `@esotericsoftware/spine-core` 4.3.13). The public JSON-format page still describes 3.8.
- The runtime loads only in the dev server (`npm run dev`, `docker compose up`), through a dynamic import under `import.meta.env.DEV`. A production build (`npm run build`, the Docker `prod` profile, a Pages deploy if `main` is ever merged into `task/extras`) has no Spine code or assets. A Vite plugin fails the build if any Spine module or asset ends up in the output.
- Reviewers who run the dev server use the runtime. Under the licence they need their own Spine licence. The README says so.

**Plan:**

1. Pin `@esotericsoftware/spine-pixi-v8` 4.3.13, the current release; it needs `pixi.js` ≥ 8.16, and `main` has 8.23.0.
2. Write the generator and its three outputs in `src/view/spine/`: two rings and eight rays, white, tinted at runtime with the theme's crit colour.
3. Write `src/view/spine/critBurst.ts`. It parses the atlas and the skeleton and returns a `CritEffect` that adds the burst to a turn's timeline. GSAP drives the animation (`autoUpdate: false`, `spine.update(dt)` from a tween), so ×2, „Пропусни“ and `BattleScene.destroy` apply to it like to every other tween.
4. Wire it in. `main.ts` imports the module before `app.init()`, because the runtime registers its render pipe on import. The effect passes from `ControllerDeps` to `BattleScene` and on to `FxContext`. It draws in a new layer behind both fighters, so it never covers the damage number or the words.
5. Under *reduce motion*, show no burst; the existing flash stays.
6. Checks: a unit test that the hand-written skeleton parses and has the expected animation, length and slots; a guard test that only `main.ts` imports the Spine module, as a dynamic import under `import.meta.env.DEV`; `npm run build` passes the leak check, which goes red when the guard is removed; a browser check with a seed that crits early, at 1280 × 800 and 390 × 844, light and dark, *reduce motion*, ×2, „Пропусни“, and the cleanup counts after three battles.

**Working decisions** (2026-12-08; each says what would reverse it):

- **Dev server only**, through `import.meta.env.DEV`: the owner asked for local testing and review only. Reverse: if the owner or the company that set the task holds a Spine licence that covers the people who run it, drop the guard in `main.ts`, the `dev-only-spine` plugin and the guard test.
- **Skeleton written by a script**, not taken from Spine's example exports. Those exports are offered "to evaluate the Spine Runtimes", and the repo is public. Reverse: an exported effect from a licensed editor replaces the three files.
- **Runtime 4.3.13** (the current `latest`), not 4.2: the JSON is written for the 4.3 parser. In 4.3, rotate keys use `value`, and a bezier takes four numbers per value in time and value units.
- **The burst comes in addition to the shake.** It draws behind both fighters (a new `fxBehind` layer), so the damage number and the words stay on top. Under *reduce motion* there is no burst, and the flash stays.
- **GSAP drives the Spine clock** (`autoUpdate: false`): ×2, „Пропусни“ and `killAll` need no Spine-specific code.
- **The module loads before `app.init()`**, because importing the runtime registers its render pipe (`extensions.add(SpinePipe)` in `SpinePipe.js`), and that has to happen before the renderer is created. Loading it after init was not tried.
- **Smaller than the first try** (F52): the rays end 123 world px from the centre, and the rings stop at radius 70 (ring) and 57 (echo).

**Results** (`.local/probe/spine-crit.mjs`, results in `spine-crit-*.json`; headless Chrome against the worktree's dev server on port 5182; screenshots `~/.cache/screenshots/pokemon/spine-crit-*.png`):

| Check | Result |
|---|---|
| `npm run check` | `tsc` clean; 114 of 114 tests (3 new in `tests/critBurst.test.ts`, 1 new guard) |
| `npm run build` | built; the leak check passes; `grep` of `dist/` for `esotericsoftware`, `Spine Runtimes`, `crit-burst`, `SkeletonJson`: 0 files |
| Mutation: `main.ts` imports the module without the `import.meta.env.DEV` guard | `vite build` fails with the plugin's message (every Spine module listed); guard test 1 of 4 fails |
| Seeds 1–6 at ×2 | 5 seeds have a crit; bursts equal crits in 5 of 5 |
| Mid-burst screenshots (t ≈ 0.18–0.21 s), `?seed=3` (Charizard against Koffing) | 1280 × 800 and 390 × 844 @3x, light and dark: 4 shots. The burst sits behind Koffing in the crit colour of each theme and stays on screen; the number and the words are on top. After F52, two ray tips still pass behind the defender's "HP x / y" line at the peak |
| *Reduce motion* | 1 crit announced, 0 bursts |
| ×2 | burst on screen 499 ms at ×1, 249 ms at ×2 |
| „Пропусни“ mid-burst | 0 bursts left right after the press; the battle ends in `done` |
| Cleanup, 3 battles in one page | 20 world nodes and 0 tweens after each; 3 bursts created, 3 destroyed |
| `ariaSnapshot` mid-burst | `h1`, the live line ("…, критичен удар. …"), the 3 buttons; the effect is canvas only |
| 200 % text | n/a: no layout change |
| Console | 0 errors; the only warnings are Chrome's GL "ReadPixels" warnings, as before |
| Not run | the Docker dev server (`docker compose up`) with the new lockfile; Safari; CI (needs a push) |

**On `task/extras`, after merging `main` (2026-12-08):** `npm run check` 166 of 166; `npm run build` built, and a search of `dist/` for Spine finds 0 files. The extras' dev server (port 5183) gave the same seeds with crits (1, 3, 4, 5). With `?seed=3`:

- 4 mid-burst shots (`~/.cache/screenshots/pokemon/extras-spine-crit-*.png`, 1280 × 800 and 390 × 844, light and dark): the burst sits behind Koffing and under the sparks, with the arena, the log and the seed label in place.
- *Reduce motion*: 1 crit, 0 bursts.
- Speed: 500 ms at ×1, 246 ms at ×2.
- „Пропусни“ mid-burst: 0 bursts left, the battle ends in `done`.
- 3 battles: 41 world nodes and 2 tweens after each (the breathing loops), 1 burst created and 1 destroyed.
- `ariaSnapshot` mid-burst: `h1`, the live line, the 5 buttons.

The first skip run hung because the probe returned a GSAP object from `page.evaluate`, the pitfall in "Probe notes". With the probe fixed, the rerun passed.

## Findings register

| id | date | finding | status |
|---|---|---|---|
| F1 | 2026-12-06 | DOM buttons vs "всичко се рисува с PixiJS" — owner decision | closed 2026-12-06: Pixi buttons |
| F2 | 2026-12-06 | GSAP `globalTimeline.timeScale` change + tween created in the same tick → wrong durations (D1); confirm the real ×2 button is unaffected | closed 2026-12-06: probe, see "Build results" (×2 = 817 ms, 23 random toggles, no stall) |
| F3 | 2026-12-06 | Vite 8 / Vitest 5 on Node 26 | closed 2026-12-06 (D5) |
| F4 | 2026-12-06 | Type multiplier after `max(1, …)` → 78 endless battles (D2) | closed 2026-12-06: `calcDamage` + tests (normal vs ghost terminates) |
| F5 | 2026-12-06 | Non-integer world scale can make pixel art uneven | accepted; screenshots at scale 1.42 and 0.87 show no visible artefacts |
| F6 | 2026-12-06 | White on system blue fails 4.5 : 1; light-theme HP colours fail 3 : 1 (H1) | closed 2026-12-06: `tests/theme.test.ts`, 22 pairs pass |
| F7 | 2026-12-06 | World-scaled text ≈ 7 px and buttons ≈ 21 px on a 390 px phone (H2) | closed 2026-12-06: portrait world (scale 0.87, text ×1.15 → HP ≈ 15 px), buttons 44 px in screen space |
| F8 | 2026-12-06 | Canvas exposes nothing to screen readers until Tab (H3) | closed 2026-12-06: `ariaSnapshot` lists the buttons before any Tab |
| F9 | 2026-12-06 | Canvas text ignores the browser text-size setting (H8) | accepted limitation; 200 % zoom screenshot: no clipping or overlap, but world text does not grow (the world is height-limited at 640 × 360 CSS px) |
| F10 | 2026-12-06 | Sound generation (extra E3): the local audio tool's Hugging Face login had expired, so new model downloads failed; generation worked offline from the cached models (exact commands: gitignored `.local/notes/sound-generation.md`) | open, owner: `uvx hf auth login` before any new model download; not recorded in tvai's own files (other project) |
| F11 | 2026-12-06 | Tall sprites (Rapidash) covered their own name and HP numbers | fixed 2026-12-06: `spriteBounds.ts` |
| F12 | 2026-12-06 | Browser drew a second focus ring on Pixi's shadow `<button>` | fixed 2026-12-06: `Button.syncA11y` sets `outline: none` (canvas ring stays) |
| F13 | 2026-12-06 | Pixi's `deactivateOnMouseMove` default removes the accessible buttons on any mouse move | fixed 2026-12-06: `deactivateOnMouseMove: false` |
| F14 | 2026-12-06 | "Опитай пак" comes last in Tab order (Pixi appends shadow elements in first-seen order, after the controls bar) | fixed 2026-12-06: `tabFirst` puts its shadow element first; on error, focus moves to it only when focus was already on one of the buttons (keyboard / screen reader), not for mouse users. Probe: Tab order `Опитай пак, Скорост ×1, Пропусни, Нова битка`; Enter retried |
| F15 | 2026-12-06 | During an attack the jumping sprite passes over its own name and HP block for ≈ 0.3 s | accepted (motion is brief; info is drawn on top) |
| F16 | 2026-12-06 | Not checked on a real phone or with a real screen reader (VoiceOver/NVDA); only headless Chrome with touch emulation and `ariaSnapshot` | out of scope (owner, 2026-12-07); before: open, owner |
| F17 | 2026-12-06 | `make clean` also deleted `node_modules/.vite`; running it while a dev server runs breaks that server (its pre-bundled deps answer 504). Happened to the owner's dev server on 5173 during testing | fixed 2026-12-06: `clean` removes only `dist/`. The owner's running server needs a restart |
| F18 | 2026-12-06 | Windows and macOS onboarding (native npm, GNU make with `cmd.exe`, Docker Desktop polling) not run on those systems; only Linux, arm64 emulation and static checks here | closed 2026-12-06 for npm and make: CI run 47704373837 (PR #1) green on windows-latest, macos-latest and ubuntu (Node 24 and 22.12): `npm ci`, `npm run check` and `make check` 88 of 88, build, `make clean`. Still not run: Docker Desktop on a Windows or macOS host (live-reload polling) |
| F19 | 2026-12-07 | PR #1 review: an immune hit (mult 0) deals 1 damage but the canvas says "Без ефект…" | fixed 2026-12-07: copy "Почти без ефект…"; the floor of 1 stays (decision above) |
| F20 | 2026-12-07 | PR #1 review: aria-live announces an immune hit as "не е много ефективно" | fixed 2026-12-07: `mult === 0` branch, `tests/messages.test.ts` |
| F21 | 2026-12-07 | PR #1 review: README had a PowerShell command (committed commands are POSIX sh) | fixed 2026-12-07: `.env` file next to `compose.yaml` works on every system |
| F22 | 2026-12-07 | PR #1 review: CI docker job `sleep 2` then one `curl` races nginx start | fixed 2026-12-07: `curl --retry 15 --retry-connrefused --retry-delay 1`; not run until pushed |
| F23 | 2026-12-07 | PR #1 review: a system theme switch in the error state moved focus to „Опитай пак“ and replayed the winner fade-in | fixed 2026-12-07: `StatusLayer.applyTheme` restyles only (`restyle()`); browser check above |
| F24 | 2026-12-07 | PR #1 review: renderer resolution fixed at init; blurry after zoom or a move to another display | fixed 2026-12-07: `relayout` resizes at the new DPR, plus a `matchMedia` listener; the listener-only path is not verified |
| F25 | 2026-12-07 | PR #1 review: dev container fallback ran `npm install`, which can rewrite the host's lockfile | fixed 2026-12-07: `npm ci` (works on the volume, checked) |
| F26 | 2026-12-07 | PR #1 review: `typeChart.ts` named a generator in gitignored `.local/` | fixed 2026-12-07: `scripts/gen-type-chart.mjs` tracked; header points there |
| F27 | 2026-12-07 | PR #1 review: `start()` set state and destroyed the scene before its `try`, so a throw could leave the buttons locked | fixed 2026-12-07: moved inside the `try` |
| F28 | 2026-12-07 | PR #1 review: the "all 18 attacking types" test did not compare `TYPE_CHART` keys | fixed 2026-12-07: keys equal `ALL_TYPES`; defender keys checked too |
| F29 | 2026-12-07 | PR #1 review: a theme switch during `app.init()` would throw (renderer not yet set) | fixed 2026-12-07: early return + background after init; not reproduced in a browser |
| F30 | 2026-12-07 | PR #1 review: empty `back_default` accepted as a sprite URL; inherited keys (`constructor`) matched in `SPECIAL_NAMES` and `TYPE_CHART` | fixed 2026-12-07: `''` → `null`; `Object.hasOwn`; tests |
| F31 | 2026-12-07 | PR #1 review: handover said "nothing pushed" next to two pushes | fixed 2026-12-07 |
| F32 | 2026-12-07 | Found during extra E1: when the right (upper) fighter won, the winner line at the top edge sat over its name and HP block: touching at 1280 × 720 ("Machamp печели!Machamp"), covering the HP bar at 200 % zoom (640 × 360). The core probes had only left winners at 200 % | fixed 2026-12-07: line at the edge on the loser's side (`winnerAnchor`); unit test with the worst-case winner box, browser check below |
| F33 | 2026-12-07 | CI docker job on `332ddf5`: `curl: (56) Recv failure: Connection reset by peer` right after `docker compose up` (run 47785090579). F22's `--retry-connrefused` covers a refused connection, but Docker's port proxy accepts and then resets while nginx starts, and curl does not retry a reset | fixed 2026-12-07: `--retry-all-errors` (`51a8143`); CI run 47793947332 green, 5 of 5, docker included |
| F34 | 2026-12-07 | GitHub Pages (enabled by the owner) serves `task/core` from `/` as plain files: https://ted0r.github.io/pokemon-battle/ answers 200 with the source `index.html`, whose `<script src="/src/main.ts">` is a 404, so the public page is blank | fixed 2026-12-07: owner allowed `task/extras` in the `github-pages` environment and pushed `b3f8e95`; Pages run 47806104106 green; the live URL serves the built app and `?seed=42` played to "Machamp печели!" with 11 of 11 sounds 200 under `/pokemon-battle/audio/` and 0 console errors |
| F35 | 2026-12-07 | README submission check: the Structure paragraph had six sentences (the task asks for 3–5); on `task/extras` it also leaves out `src/audio/` and the seed module | fixed 2026-12-07 on `task/core` (`a5b17a6`, five sentences, cherry-picked to `task/extras`); closed 2026-12-07: the `task/extras` README names `src/audio/` and `src/app/seed.ts` since the X5–X10 update |
| F36 | 2026-12-07 | README submission check: "the commands are the same in PowerShell…" above `DEV_PORT=5174 docker compose up`, which works only in POSIX shells | fixed 2026-12-07 (`a5b17a6`): the example says "in a macOS or Linux shell"; the `.env` file covers Windows |
| F37 | 2026-12-07 | README submission check: the default branch `main` holds only the plan documents (no README, no code), so the repo page a reviewer opens shows neither the app nor how to run it | closed 2026-12-08: PR #1 merged (`c932959`); PR #2 is never merged. Before: on hold (2026-12-07); open, owner: merge PR #1 (then PR #2), or send reviewers a branch link. A merge commit rather than a squash keeps PR #2's diff to the extras alone |
| F38 | 2026-12-07 | README submission check: `docs/PLAN.md` and `docs/EXTRAS.md` are working notes in a public repo for a job application: the session handover, agent models, the tvai paths (`/mnt/Storage/…`, a `/home/…` path in EXTRAS.md E3) and the Hugging Face token note (F10) | closed 2026-12-08 (owner: "proceed with recommendations"): on `main` (`f69e74b`, PR #3) the handover is replaced by a status note, and the personal tool paths and the token note are gone from both branches; `task/extras` keeps the handover and agent models as the working branch. Before: on hold (owner, 2026-12-07) |
| F39 | 2026-12-07 | Found during X9, also with the still sprites: the upper fighter's name and HP block is clamped to the top edge of the world, so above a tall sprite the "HP x / y" line can touch its top (Machamp's raised fists, 1280 × 720) | fixed 2026-12-07: upper landscape fighter at y 212 (room for any 96 px sprite), GIFs kept inside the still sprite's box; see "F39 fix — 2026-12-07" |
| F40 | 2026-12-07 | X9: pixi.js 8.23 `GifSource.from` clears the whole canvas for GIF frames with disposal method 2 instead of only the frame's rectangle, so GIFs that update a patch per frame lose the rest (Machamp's legs, seen in the production check) | fixed 2026-12-07: the browser's `ImageDecoder` decodes the frames; pixi only plays them. Not reported upstream (outward-facing: owner's call) |
| F41 | 2026-12-07 | Safari not tested for the second-round extras: OGG cries (X7) and `ImageDecoder` (X9) | out of scope (owner, 2026-12-07); before: open, owner: both fail quietly by design (no cry; still sprites), but that is unverified on Safari |
| F42 | 2026-12-07 | Found during the F39 fix, `task/extras` only: at 200 % zoom (640 × 360 CSS) the five buttons wrap to two rows and the battlefield shrinks, so when the lower fighter wins with a very tall back sprite (Charizard, Dragonite: first opaque row 4) the winner line at the top edge sits on its name (boxes overlap by 7 px, glyphs about 4 px apart). Not caused by F39 (the lower fighter did not move); the F32 unit test only covered the one-row bar | out of scope (owner, 2026-12-07: 200 % zoom is out of scope) |
| F43 | 2026-12-08 | The extras stay on `task/extras` (owner, 2026-12-08), but the `task/core` README that becomes `main`'s does not name that branch or the live demo, so a reader of the repo page would not find them | fixed 2026-12-08 (`2a7eda6`): one paragraph in the `task/core` README, now on `main` |
| F44 | 2026-12-08 | PR #2 conflicts with `task/core` (`README.md`, `PokemonView.ts`, `layout.ts`, `layout.test.ts`), because the same fixes were applied separately to both branches. GitHub therefore runs no pull-request CI on it | closed 2026-12-08 (branch tidy-up): `main` (which holds `task/core`) merged into `task/extras` (`ffa78af`, each conflict kept the `task/extras` side) and PR #2 retargeted to `main`; GitHub runs its CI again. Before: open, accepted; CI by hand |
| F45 | 2026-12-08 | Delivery premortem of `main`: a sprite request that stalls (connection open, no bytes) leaves „Зареждане…“ up and „Нова битка“ locked with no message: `Assets.load` (`main.ts:172`, awaited at `controller.ts:115`) has no timeout, unlike the API's 8 s `AbortSignal.timeout`. Probe S1: still `loading` after 20 s. A refused or aborted sprite request is fine (2-sprite). `task/extras` loads sprites the same way (read only, not run there) | fixed 2026-12-08: `f845282` (`task/core`, PR #3), `1db7b9a` (`task/extras`): 8 s `withTimeout` on the sprite load, the stalled request dropped from Pixi's loader cache (and the GIF map); `tests/deadline.test.ts` 4 tests, 2 red without the race; `f45-stall.mjs`: sprite error after 8.2 s, the retry recovered (core; extras still and `?animated`); on `main` with PR #3 (`d876add`) |
| F46 | 2026-12-08 | Delivery premortem of `main`: `main`'s `docs/PLAN.md` is the `task/core` snapshot, and the README links it. Its handover says `main` holds only the plan documents, the repo stays private and PR #1 is not merged, and its register stops at F33 with F33 still waiting for CI | fixed 2026-12-08: `f69e74b` (`task/core`, PR #3): status note instead of the handover, F33 closed, F45 and F46 recorded, pointer to F34–F44; on `main` with PR #3 (`d876add`) |
| F47 | 2026-12-08 | PR #3 review: a timed-out sprite request is not cancelled (Pixi's loader takes no abort signal), so each stall and retry leaves one request open until the browser gives up; over HTTP/1.1, with six connections per host, repeated stalls could fill the pool | accepted 2026-12-08: the sprite host (`raw.githubusercontent.com`) answers over HTTP/2, one multiplexed connection (`curl -w '%{http_version}'` prints 2); cancelling needs a custom texture loader (`fetch` with a signal, then a texture from the bitmap), too large a change before delivery. Reverse: write that loader |
| F48 | 2026-12-08 | PR #3 review, six nits: the cache cleanup behind „Опитай пак“ after a sprite timeout had no test and deleted by the raw URL while Pixi keys by `path.toAbsolute`; the late-rejection test checked nothing; `EXTRAS.md` E3 dropped `TVAI_OUT` (takes would land in the tool's `out/`) and pointed `main` readers to F10 for a login step that row no longer gives there; the `main` status note named "a second pull request" | fixed 2026-12-08: `34b510a`, `2c5ecb3` (`task/core`, PR #3); `df25819` and the notes commit (`task/extras`). `loadWithDeadline`, `pixiForgetter`, 4 new tests, each red when its part is broken; on `main` with PR #3 (`d876add`) |
| F49 | 2026-12-08 | Reviewer handover: the GitHub repo's About had no description and no website, so the repo page showed the live demo only inside the README | fixed 2026-12-08 (owner: "ok for all"): `gh repo edit` set the website to the live demo and the description to "Pokémon Battle test task: PixiJS v8 + GSAP, TypeScript, Vite"; `gh repo view` shows both |
| F50 | 2026-12-08 | Branch tidy-up check: the repo page a reviewer opens lists "claude" under Contributors (from the Co-Authored-By lines on `main`), while the cover note says nothing about tooling | closed 2026-12-08 (owner: "ok, add the tooling sentence"): the cover note now says "I used Claude Code as a coding assistant; the commit history shows it." History stays as it is |
| F51 | 2026-12-08 | Branch tidy-up: `main`'s `docs/PLAN.md` status note still says "`task/core` is the branch merged into it" and "`task/extras` adds the extras on top of `task/core`", but `task/core` is deleted and `task/extras` now sits on `main` | fix in PR #4 (`fix/plan-branch-note` → `main`, `f9570b9`, owner "ok" 2026-12-08), merged into `task/extras` too (`e06225e`); waits for the owner's merge, with a merge commit: `git merge-tree` on a simulated `main` gives a clean PR #2 after a merge commit and a `docs/PLAN.md` conflict after a squash |
| F52 | 2026-12-08 | Spine burst, first size: on a 390 px phone the rays ran off the left edge and crossed the defender's name and HP line | fixed 2026-12-08: smaller rings, rays end at 123 world px and fade by 0.38 s; screenshots retaken. Accepted: at the peak (about 0.2 s) two ray tips still pass behind the "HP x / y" line of a small sprite; the text stays on top. Reverse: mask the burst below the info block |
| F53 | 2026-12-08 | Spine licence for reviewers: anyone who runs the dev server uses the Spine runtime, and the licence asks them to hold a Spine licence. Nobody has asked the company that set the task whether its licence covers its reviewers | closed 2026-12-08: the owner marked it done ("ok, mark as done") |
