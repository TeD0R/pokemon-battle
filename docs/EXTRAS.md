# Optional plan — extras beyond the spec

Owner's pick, 2026-12-06: X1, X2, X3, X4 and X8 from the candidate list; on 2026-12-07 the owner added the rest (X5, X6, X7, X9, X10; see "Second round" at the end). The task is for a job application; these extras are the owner's own additions. They start only after the core plan ([PLAN.md](PLAN.md), steps 1–9) is done, each in its own commit, and none may break a core requirement.

**Branch:** all extras go on `task/extras`, branched from the squashed `task/core` (owner decision 2026-12-06; see PLAN.md, Handover). The core branch never carries extras.

**Limits that still hold:** PixiJS v8, GSAP, Vite/TypeScript and browser APIs only (Web Audio counts); no game engine, no audio library. HIG rules from PLAN.md apply to every new control.

## Order

| Step | Extra | Why this position | Depends on |
|---|---|---|---|
| E1 ✅ | X3 Seeded battles + replay | touches the core (RNG, ids); cheapest while the code is fresh | core steps 2, 3, 7 |
| E2 ✅ | X4 Game feel | builds on the effects in core step 6 | core step 6 |
| E3 ✅ | X2 Sound and music | needs E2's final timings to place sounds; needs listening rounds with the owner | E2 |
| E4 ✅ | X1 CI + live demo | deploy once the app is stable | E1–E3; owner makes the repo public |
| E5 ✅ | X8 README GIF | records the final look | E2, E3 |

## E1 — Seeded battles and replay (X3, ~30 min)

- `?seed=<n>` seeds one RNG that picks the pair **and** drives the battle, so the same seed gives the same Pokémon and the same turns. Without `?seed`, a random seed is drawn and shown small in a corner ("seed 48213"), so any battle can be shared or reported.
- "Повтори" (Pixi button, secondary style, enabled only when a battle has finished) replays the stored result with the same animations; no new fetch (cache).
- **Checks:** unit test — the same seed gives the same ids and identical `TurnEvent[]`, a different seed differs; browser probe — two loads of `?seed=42` produce the same battle log; replay leaves the cleanup counts at baseline.

### E1 done — 2026-12-07

Built as planned; the choices the plan left open are in PLAN.md, "Working decisions — E1". Browser checks: `.local/probe/seed-replay.mjs` (results in `seed-replay.json`) and `e1-prod.mjs`, headless Chrome, dev server on 5179. Screenshots: `~/.cache/screenshots/pokemon/e1-*.png`.

| Check | Result |
|---|---|
| `npm run check` | `tsc` clean; 105 of 105 tests (7 files; +8 `tests/seed.test.ts`, +2 `startAnnouncement`); 110 of 110 after the rebase onto the F32 fix |
| Same seed → same ids and identical `TurnEvent[]`; 42 vs 43 differ | unit tests pass; 500 seeds give > 450 distinct pairs, all distinct ids in 1..151 |
| Two loads of `?seed=42` | identical aria-live log, 7 of 7 lines ("Cloyster срещу Machamp … seed 42." → "Machamp печели!") |
| „Повтори“ (real mouse click) | log identical to the first battle after its first line ("Повторение на битката…" instead of "Зареждане…"); 0 requests to PokeAPI or the sprite host over 5 replays |
| Cleanup after replays | 46 stage nodes and 0 GSAP children after the first battle, after one replay and after 4 more (46 = 41 before E1 + the new button and the seed label) |
| Keyboard | focus „Повтори“ + Enter starts the replay; focus stays on it |
| Seed label | hidden when idle; "seed 42" during and after the battle and in the error state (`?fail=1`); „Опитай пак“ then plays the seed-42 battle |
| „Нова битка“ after a `?seed` battle | new random five-digit seed (e.g. 66580), shown and announced |
| After the rebase onto the F32 fix | `.local/probe/f32-winner.mjs` on this branch: the winner line clears the winner's sprite and info and the seed label in 8 of 8 cases (1280 × 720, 640 × 360 @2x, 390 × 844, both winner sides, resize and theme switch) |
| Production build (`vite preview`) | `?seed=42` plays the same Cloyster vs Machamp battle; no dev handle exposed |
| Accessibility tree | idle: `button "Повтори" [disabled]` between „Пропусни“ and „Нова битка“; done: enabled; replaying: disabled, „Нова битка“ disabled |
| Screenshots | 1280 × 720 light and dark (done), 390 × 844 light and dark (done; buttons in two rows: Скорост, Пропусни / Повтори, Нова битка), 640 × 360 @2x (200 % zoom), error state |

## E2 — Game feel (X4, ~1–1.5 h)

- Hit-stop: a ≈ 60 ms hold inside the hit timeline (timeline offset, not `setTimeout`).
- Shake strength scales with damage as a share of max HP; crit keeps its stronger shake.
- Idle breathing: a slow `scale.y` yoyo on each fighter, `repeat: -1`, tracked by the scene and killed in `destroy()` — also a live proof of requirement 7.
- Particle burst on hit in the attacker's type colour (small Graphics shapes, pooled, destroyed with the scene).
- `prefers-reduced-motion`: no shake, no hit-stop, particles reduced to a brief flash; idle breathing off.
- **Checks:** cleanup probe (stage children and `gsap.globalTimeline.getChildren()` at baseline after 3 battles with idle loops running); screenshots mid-hit and crit; reduced-motion screenshot via Playwright `reducedMotion: 'reduce'`.

### E2 done — 2026-12-07

Built as planned; the numbers and choices are in PLAN.md, "Working decisions — E2". Pure maths in `src/view/feel.ts` (unit-tested), sparks in `src/view/particles.ts`. Browser checks: `.local/probe/e2-feel.mjs` (results in `e2-feel.json`), `e2-aria.mjs`; headless Chrome, dev server on 5179; `?seed=8` (Arbok vs Onix, 8 turns, crits on turns 4, 5 and 8). Screenshots: `~/.cache/screenshots/pokemon/e2-*.png`.

| Check | Result |
|---|---|
| `npm run check` | `tsc` clean; 121 of 121 tests (8 files; +11 `tests/feel.test.ts`) |
| Hit-stop | `hit` − `contact` label = 0.06 s in 8 of 8 turns; 0 under reduced motion |
| Shake per hit (frame-sampled max of the scene offset, real time) | normal hits 2.2–3.6 px for shares 0.04–0.18 (expected 2.5–4.1); crits 12.6–14.0 px (expected 14.6–16.3); every crit above every normal hit. Frame sampling at 60 fps reads 85–88 % of the keyframe peak |
| Sparks | 10 visible on each normal hit, 16 on each crit; 0 after "Пропусни" pressed while sparks were flying (scene offset back to 0, 0 floating texts left) |
| Breathing (done state, 1.6 s) | `body.scale.y` 1.00–1.03 on both fighters; feet (pivot on the ground line) moved 0 px |
| Cleanup with idle loops running | after each of 4 battles: 65 stage nodes, 2 GSAP children (the two breathing loops); the previous battle's loops 0 alive after each new battle |
| Reduced motion | scene offset 0 in 8 of 8 turns, at most 1 spark object visible (the soft flash), no breathing (0 GSAP children when done) |
| Accessibility tree mid-hit | unchanged: heading, live line ("Arbok нанася 4 щети, не е много ефективно. Onix: 101 HP."), the 4 buttons with correct disabled states |
| Screenshots | 1280 × 720 light normal hit and crit, dark crit, reduced-motion hit; 390 × 844 light hit, dark crit |
| Console | 0 errors (Chrome's GL "ReadPixels" warnings from screenshots aside) |

## E3 — Sound and music (X2, ~1.5–2 h with listening rounds)

**Generation** (tvai, a local text-to-audio tool, checked 2026-12-06):
- Command form, run from the tool's folder (`<tvai-dir>`): `TVAI_OUT="<repo>/.local/audio-gen" HF_HUB_OFFLINE=1 python3 tvai.py sfx "<prompt>" -n 4 --seed <s>` for the effects, and the same prefix with `tvai.py loop "TrackType: Instrument. <prompt>" --bpm 150 --bars 8` for the music. `TVAI_OUT` sends the takes to this repo's gitignored `.local/audio-gen/` (without it they land in the tool's own `out/`); `HF_HUB_OFFLINE=1` uses the cached models. A new model download needs a fresh Hugging Face login first (`uvx hf auth login`; PLAN.md F10). The exact paths are in the gitignored `.local/notes/sound-generation.md`.
- Prompts describe the source, how it is struck and the room (tvai README, "Prompting"); they never name a game franchise. Music mood: upbeat, heroic, playful (tvai rule: no sad music).
- Nobody here can listen: measure each take (length, 10–50 ms RMS envelope, spectral centroid), shortlist two per sound, and ask the owner to audition. The owner picks.

| id | Moment | Draft prompt (to refine with the owner) |
|---|---|---|
| `enter` | fighter slides in | fast airy whoosh, cloth swish passing close to the microphone, dry |
| `attack` | jump towards the target | short rising whoosh, quick and light, dry |
| `hit` | normal hit | punchy cartoon impact, a soft fist hitting a padded cushion, dry, close microphone (first take already in `.local/audio-gen`) |
| `crit` | critical hit | heavy punchy impact with a bright metallic ring, short, dry |
| `super` | super effective | bright rising two-note chime, glassy, short |
| `weak` | not very effective | dull muted thud, soft, short |
| `faint` | fighter falls | descending soft synth slide with a light thump at the end |
| `victory` | winner text | short triumphant chiptune fanfare, three bright notes, about two seconds |
| `tap` | button press | soft short click of a plastic button, dry, very short |
| `error` | network error | gentle low two-note blip, not harsh |
| `battle` | music loop | `TrackType: Instrument.` energetic upbeat 8-bit chiptune battle loop, square wave lead, driving arpeggiated bass, punchy noise drums, heroic and playful — 150 BPM, 8 bars (12.8 s) (first takes already in `.local/audio-gen`) |

**Packaging:**
- Chosen takes → ffmpeg → `public/audio/<id>.flac` (mono where L = R, 44.1 kHz); SFX peak about −6 dBFS, music about −20 LUFS so effects sit on top. FLAC because it decodes sample-exact, so the loop has no encoder gap.
- `public/audio/sounds.json`: id, file, prompt, seed, model, date — the record of how each sound was made.
- README credit: sounds generated with Stable Audio 3 small (Stability AI Community License; free under US $1 M revenue, outputs owned by the user).

**Playback (`src/audio/`):**
- Web Audio: one `AudioContext`, decoded buffers, a music bus and an SFX bus; `playbackRate` ±5 % per hit so repeats do not sound identical.
- `AudioContext.resume()` on the first "Нова битка" click (autoplay rules); nothing plays before it.
- SFX fired from the GSAP timelines with `.call()` at the impact frame, so ×2 and "Пропусни" stay in sync; "Пропусни" stops pending SFX.
- Music loops with `AudioBufferSourceNode.loop`, starts at the battle, fades out under the victory sting.
- Mute: a Pixi button (speaker icon + accessible name "Звук: включен/изключен"), remembered in `localStorage`. Every sound has a visual counterpart (HIG: never sound alone).
- **Checks:** FLAC decode in Chrome and Firefox (Playwright, both installed); loop seam — decoded length equals 12.8 s × rate; no `AudioContext` running before the first click; mute persists across reload; the guard test (no `setTimeout`) still passes. Safari cannot be tested here: note it in the README.

### E3 status — 2026-12-07: built; owner picked take B for every sound

**Owner audition (2026-12-07): B for all 11 sounds.** `choices.json` now picks B and `public/audio` holds the B takes (1.9 MB): the music loop is the 2026-12-06 take (seed 11, take 1; seam step 0.012 after the crossfade, 0.122 before) and the fanfare is the music-model take (seed 31). Re-check in Chrome: 11 of 11 decoded, loop 614 400 frames; `npm run check` 128 of 128. Firefox decoding was checked on the A takes only (same encoder settings). The rest of this section describes the first (A) build.

Generated 48 SFX takes (4 per sound, 8 for the fanfare across both models) and 4 more music loops with tvai (`.local/audio-gen/gen-e3.sh`, `log.jsonl`); measured them (`analyze.py` → `takes.json`) and shortlisted two per sound (`choices.json`). `package.py` trims, levels and writes the pick of each sound to `public/audio/<id>.flac` plus `sounds.json`, and both shortlisted takes to `.local/audition/` with an `index.html` to listen to them. **Every pick is option A until the owner has listened**; changing `pick` in `choices.json` and rerunning `package.py` swaps a sound. Decisions: PLAN.md, "Working decisions — E3".

| Check | Result |
|---|---|
| `npm run check` | `tsc` clean; 128 of 128 tests (9 files; +7 `tests/sounds.test.ts`); the no-`setTimeout` guard passes |
| Before the first press (Chrome) | no `AudioContext`, 0 sounds decoded, 0 audio requests |
| After „Нова битка“ (Chrome) | context `running` at 48 kHz; 11 of 11 files 200 and decoded; loop 614 400 frames = 12.8 s × 48 000 |
| FLAC decode in Firefox 159 (system Firefox, headless; Playwright's Firefox build is not installed) | 11 of 11 decoded, the loop 614 400 frames |
| Loop seam | sample step at the wrap 0.006 after the 30 ms crossfade with the take's own continuation (0.037 before; offset found by cross-correlation, match 0.998) |
| Sounds per battle (`?seed=8`: 8 turns, 3 crits, 8 effective hits) | tap 1, enter 1, attack 8, hit 5, crit 3, super 4, weak 4, faint 1, victory 1; only the very first tap is silent (files still decoding); attack rates 0.95–1.035, the same on replay |
| „Пропусни“ mid-battle | from the press on only tap, faint, victory fire (no burst of the skipped sounds) |
| Music | playing while fighting; stopped after the win (0.8 s fade under the sting) and on an error (with the error sound) |
| Mute | press → name "Звук: изключен", live line "Звукът е изключен.", master gain 0, `localStorage` `1`; after reload still muted (gain 0 once unlocked); unmute → gain 1 |
| Cleanup with sound | after each of 3 battles: 75 stage nodes, 2 GSAP children, 0 live SFX sources, no music |
| Accessibility tree | `button "Звук: включен"` first, then the other four |
| Screenshots | 1280 × 720 light idle, muted icon, keyboard focus on the sound button; 390 × 844 dark idle and error; 640 × 360 @2x (200 %): the bar wraps to two rows, nothing clipped |
| Safari | not testable here (README says so) |

## E4 — CI and live demo (X1, ~30–45 min)

- `.github/workflows/ci.yml`: on push and pull request — `npm ci`, `npm test`, `npm run build`, Node 22.
- `.github/workflows/pages.yml`: on push to `main` — build with `base: '/pokemon-battle/'` (Vite `base` from an env variable so local dev keeps `/`), upload with `actions/upload-pages-artifact`, deploy with `actions/deploy-pages`.
- README: the demo link at the top, a CI badge.
- **Owner only:** make the repo public (GitHub Pages on a private repo needs a paid plan), push, then Settings → Pages → Source: GitHub Actions. Until then the workflows can be committed and wait.
- **Checks:** `npm ci && npm test && npm run build` locally with `VITE_BASE=/pokemon-battle/`, then `vite preview` at that base path and a screenshot; after the owner's push, the Actions run is green and the Pages URL loads (owner or next session).

### E4 status — 2026-12-07: workflow ready, waits for the owner's push

**Live since 2026-12-07:** after the owner allowed `task/extras` in the `github-pages` environment and pushed `b3f8e95`, Pages run 47806104106 deployed it. https://ted0r.github.io/pokemon-battle/?seed=42 played to "Machamp печели!" in headless Chrome: 11 of 11 sounds 200 under `/pokemon-battle/audio/`, 0 responses ≥ 400, 0 console errors (screenshot `e4-live-1280x720-done.png`).

CI itself already existed on `task/core` (`ci.yml`: four Node jobs on Windows, macOS and Linux plus Docker, on pull requests and on demand), so E4 adds only `.github/workflows/pages.yml` and the README badge and link. Decisions: PLAN.md, "Working decisions — E4".

| Check | Result |
|---|---|
| Fresh clone of `task/extras`: `npm ci`, `npm run check`, `npm run build` | 52 packages; `tsc` clean, 128 of 128 tests; build OK |
| `dist/` served at `/pokemon-battle/` (Python static server, as Pages does) | `?seed=42` played to "Machamp печели!"; 0 audio requests before the click, then 11 of 11 under `/pokemon-battle/audio/`, all 200; assets under `/pokemon-battle/assets/`; 0 responses ≥ 400; 0 console errors; screenshot `e4-subpath-1280x720-done.png` |
| `pages.yml` | parses as YAML; not run on GitHub yet (needs the owner's push, and `task/extras` allowed in the `github-pages` environment) |

## E5 — README GIF (X8, ~15 min)

- Record one full battle with Playwright video at 960 × 540, convert with ffmpeg (palette pass) to a GIF under 5 MB, or an MP4 linked from the README if the GIF is too large.
- Stored in `docs/media/`, referenced from the README. Screenshots used for checks stay in `~/.cache/screenshots/pokemon/`, never in the repo.

### E5 done — 2026-12-07

`docs/media/battle.gif`: `?seed=75` (Vulpix vs Squirtle, 4 turns, one crit, one super-effective hit), recorded with Playwright video at 960 × 540 (`.local/probe/e5-record.mjs`), trimmed to the 11.6 s from the click to 2 s after the win, 15 fps, 128-colour palette (ffmpeg `palettegen` + `paletteuse`, Bayer dither): 3.0 MB, under the 5 MB limit, so no MP4 was needed. A contact sheet of four frames was checked (slide-in, hit with "Много ефективно!", HP bars, winner line). The README shows it under the intro with an alt text.

## Second round: X5, X6, X7, X9, X10 (2026-12-07)

Owner, 2026-12-07: all of the extras that were not picked before. Built in the order X10, X7, X5, X6, X9, one commit each on `task/extras`. Decisions: PLAN.md, "Working decisions — X5–X10". Browser checks: `.local/probe/x10-prefetch.mjs`, `x7-cries.mjs`, `x5-arena.mjs`, `x6-log.mjs`, `x9-gif.mjs` (results in the matching `.json`), headless Chrome, dev server on 5179. Screenshots: `~/.cache/screenshots/pokemon/x5-*`, `x6-*`, `x9-*`.

### X10 — Prefetch the next pair

The next seed is drawn in advance, so the next pair's data and sprites (and, with X7, its cries) load while the current battle plays. The API shares a request that is still running.

| Check | Result |
|---|---|
| `npm run check` | 133 of 133 (+3 `seedQueue`, +2 shared requests) |
| Battle 1 (`?seed=42`) | its own 2 JSON + 2 sprites before "fighting"; the next pair's 2 JSON + 2 sprites during the fight |
| Battles 2–4 | "loading" → "fighting" in 7, 4 and 3 ms; 4 requests each, all for the pair after it (none for its own) |

### X7 — Pokémon cries

Each fighter cries as it lands; the loser cries a little lower as it faints. Source: `cries.latest` (OGG), on the effects bus, so mute and „Пропусни“ apply.

| Check | Result |
|---|---|
| `npm run check` | 134 of 134 (+1 mapping test) |
| Level | 5 cries measured with ffmpeg: peak 0 dBFS, mean −7.7 to −14.9 dB; `hit` has a mean of −21.1 dB, so cries play at 0.25 (−12 dB) |
| Chrome, `?seed=42` | left cry, right cry, then the loser's at rate 0.85; all 3 decoded in time; the next pair's 2 cries prefetched |
| Replay | the same 3 cries, 0 new cry requests |
| „Пропусни“ during the entrance | only the loser's faint cry plays |
| Firefox 159 (headless) | 7 of 7 sample cries decoded, including #25, whose `.ogg` file holds MP3 data |
| Safari | not tested |

### X5 — Drawn arena and ground shadows

A floor, a horizon, floor lines and the two platforms (drawn by the arena; since 2026-12-07 hidden until the first „Нова битка“, owner's request, so the page opens on an empty stage); a soft shadow at each fighter's feet that follows the jump, shrinks in the air and fades with the loser. Hits shake a camera that holds the arena and the battle.

| Check | Result |
|---|---|
| `npm run check` | 146 of 146 (+8 contrast pairs, +4 arena geometry) |
| Contrast (light / dark) | text on floor 13.70 / 15.28; secondary text 5.35 / 6.91; crit 4.88 / 7.44; focus ring 4.52 / 6.25 |
| Cleanup, 3 battles (one skipped mid-hit) | 77 stage nodes and 2 GSAP children after each; camera offset 0 after each |
| Screenshots | idle, mid-jump and done at 1280 × 720 and 390 × 844, light and dark. The first version showed an empty floor with lines at idle; the platforms moved into the arena so it reads as a place |

### X6 — Battle log on the stage

The live region's lines (opening, each hit, a skip) in screen space between the lower platform and the controls bar, while fighting only; the newest line appears at impact, the one before it above in the secondary colour when there is room.

| Check | Result |
|---|---|
| `npm run check` | 149 of 149 (+3 `logBand`) |
| Lines (`?seed=8`) | every line seen on stage is one of the live-region lines; hidden when idle and when done |
| 1280 × 720 | newest and previous line; bottom at 644 px, bar top at 664 px |
| 390 × 844 | newest line only (wrapped to two lines); bottom at 712 px, bar top at 732 px |
| 640 × 360 @2x (200 %) | hidden: the first version wrapped over the left fighter, so the log now hides when its newest line does not fit |

### X9 — Animated sprites (`?animated`, off by default)

PokeAPI's Black/White animated GIFs, with the same left/right and mirror rule; a side without GIFs keeps its still sprite. The browser decodes them (`ImageDecoder`) and `pixi.js/gif` plays them. The first build used pixi's own decoder, which cut Machamp's legs off in the production check (PLAN.md F40), so the decoding moved to the browser.

| Check | Result |
|---|---|
| `npm run check` | 151 of 151 (+2) |
| GIF size | 4 Pokémon: the GIFs are cropped to the drawn Pokémon at the same pixel size as the still sprites (heights 46–89 px), so the same scale applies; the bottom edge goes on the ground line |
| `?animated&seed=8` | both fighters are `GifSprite`s, frames advance; the right fighter's bottom on the ground line (82 px landscape, 95 px portrait) |
| Two replays | 0 new GIF requests; the cached GIF data is not destroyed; still animating |
| Ticker | 2 listeners while two GIFs play, still 2 after the replays |
| Reduce motion | not playing, frame 0, 0 ticker listeners |
| Machamp (`?animated&seed=42`) | whole in every frame and on its platform after the decoder change (pixi's decoder lost the legs) |
| No `ImageDecoder` (Chrome with it deleted) | `?animated` plays with the still sprites: both `Sprite`, 0 GIF requests, 0 errors |
| Firefox 159 (headless) | `ImageDecoder` present, decodes Machamp's GIF: 63 frames of 63 × 77 |
| Build | the GIF player is its own 11.8 kB chunk; the main chunk only holds the dynamic import |
| Later (F39 fix, 2026-12-07) | a GIF that would reach past the still sprite's 96 × 96 box is drawn smaller (13 front and 18 back GIFs of 151, most by less than a tenth), so its name and HP block keep their gap; checks in PLAN.md, "F39 fix — 2026-12-07" |

### Regression after the second round

| Probe | Result |
|---|---|
| `requirements.mjs` (one check per task requirement) | 21 of 21, 0 console errors. The probe had been failing on `task/extras` since E1 (it read `controller.lastIds`); it now reads the scene, measures the shake on the camera, and judges the first two API requests (X10 adds the next pair's at "fighting") |
| `e3-audio.mjs` | the same sounds per battle as in E3 (tap 1, enter 1, attack 8, hit 5, crit 3, super 4, weak 4, faint 1, victory 1); skip, mute and reload as before; 0 errors |
| `seed-replay.mjs` (E1) | two loads of `?seed=42`: the same 7 of 7 live-region lines; 5 replays: 0 requests, the same log, 80 stage nodes and 2 GSAP children each time (77 + the log and its two texts); keyboard replay; a new random seed after the `?seed` battle; the accessibility tree still lists the heading, the live line and the 5 buttons; 0 errors |
| `f32-winner.mjs` | the winner line clears the winner's name, HP bar and sprite in 8 of 8 cases (1280 × 720, 640 × 360 @2x, 390 × 844, both winner sides, resize, theme switch) |
| Production build at `/pokemon-battle/` (`e4-subpath.mjs`) | `?seed=42` and `?seed=42&animated` both play to "Machamp печели!": 11 of 11 sounds, 0 responses ≥ 400, 0 console errors |

## Empty stage until the first battle (2026-12-07)

Owner: "when the page is first opened the scene should be empty; only when „Нова битка“ is clicked it should be drawn." Since X5 the arena was drawn at idle. It is now hidden until the first press of „Нова битка“ (`src/main.ts`), then stays for loading, every battle, replay and the error state. The idle hint and the controls bar stay, as on `task/core`. Browser check: `.local/probe/empty-idle.mjs` (results in `empty-idle.json`), headless Chrome, dev server on 5182. Screenshots: `~/.cache/screenshots/pokemon/empty-*`.

| Check | Result |
|---|---|
| `npm run check` | 154 of 154 (no unit test: the change is wiring in `main.ts`) |
| Idle, 1280 × 720 and 390 × 844, light and dark | arena hidden in 4 of 4; the screenshots show only the hint and the bar (non-sky pixels in the middle band: 849 at 1280 px, all from the hint line; 0 on the phone) |
| Resize to portrait and back while idle (desktop) | still hidden in 2 of 2 (the phone cases skip it: Chrome's mobile emulation zooms out after `setViewportSize`, so taps miss) |
| First press: keyboard (Tab, Enter) once, mouse 3 times | arena visible from the loading state on, in 4 of 4; still visible while fighting and when done |
| First press fails (`?fail=1`) | error message and „Опитай пак“ over the arena |
| Accessibility tree at idle | unchanged: heading, the hint, `Звук`, `Скорост ×1`, `Пропусни` [disabled], `Повтори` [disabled], `Нова битка` |
| Regression | `requirements.mjs` 21 of 21; `x5-arena.mjs` 80 stage nodes, 2 GSAP children, camera at 0 after each of 3 battles; `seed-replay.mjs` the same 7 lines for two loads of `?seed=42`, 0 requests over 4 replays; 0 console errors besides Chrome's GL "ReadPixels" warnings |
