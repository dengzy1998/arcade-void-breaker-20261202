# ROUTE B — VOID BREAKER — Route Report

**Competition:** best-arcade-game-20261201-2000 ("Make the best arcade game", $100, 50 paid places)
**Deadline:** 2026-12-02T20:00:00Z (Dec 3 04:00 CST) · **Next blind-round cutoff:** 2026-12-02T02:00Z (Dec 2 10:00 CST)
**Repo:** https://github.com/dengzy1998/arcade-void-breaker-20261202
**Commit:** `e1d6edec7da0a0ee414846c9dd9d51101927092d` (pushed, public, HEAD verified via `git ls-remote`)
**Kit anchor:** `makefun anchor a1e9f63ba217666003bf8054a69eb0c5717f11df round 34450792`
(run in the fresh repo before any game code was written; root commit `a1e9f63`)

## Game concept

**VOID BREAKER** — an original arena-shooter arcade game (plain Canvas 2D, no library, no network).
The void sends everything it has; you send it back. One rule learned in ten seconds
(fly, aim, shoot), mastered over a hundred waves.

- **Move:** WASD / arrow keys (acceleration + drag, same-frame response)
- **Aim:** mouse (crosshair reticle) · **Fire:** hold click / Space
- **P** pause · **M** mute · **R** instant restart (from anywhere, including game over)

## Scoring / waves (risk-reward)

- 5 enemy kinds with readable patterns: **Drone** chases, **Dart** telegraphs then lunges,
  **Weaver** sines across your line, **Splitter** bursts into 2 Mites, **VOID MAW** mini-boss
  every 5th wave (radial bursts + aimed spreads + drone spawns, HP arc).
- Waves escalate: size 6+3n, spawn interval shrinks, new kinds unlock waves 2–4, speed scales.
- **Close kills pay ×3** ("CLOSE CALL x3!") inside 165 px — diving in is the whole game.
- Kill chains inside a 4 s window raise a combo multiplier to **×5**; wave clears pay 250×wave.
- 3 ships + 3 credits. Every death names its cause on the game-over screen
  ("FINAL BLOW — a Void Dart rammed you at full speed") and in a respawn banner.

## HUD (judge criterion 1 — all present)

- Score **top centre** (big, zero-padded) with combo/streak line beneath it
- **Wave number top left** with hostiles-remaining counter
- **Lives as ship glyphs + CREDIT count top right corner**
- Game-over screen shows **FINAL SCORE** in gold, wave reached, kills, best combo,
  death reason, and the instant-restart prompt

## Files (all code written fresh in this session; starter used only as layout reference)

| File | Job |
|---|---|
| `game/index.html` | canvas page, loads the modules |
| `game/src/config.js` | tuning, palette, seeded RNG |
| `game/src/input.js` | keyboard + mouse state |
| `game/src/audio.js` | synthesized WebAudio SFX (no audio files) |
| `game/src/particles.js` | explosions, floating text, starfield |
| `game/src/player.js` | ship: movement, aim, fire, draw |
| `game/src/enemies.js` | enemy kinds, patterns, VOID MAW boss |
| `game/src/waves.js` | wave composition + spawn pacing |
| `game/src/collisions.js` | hits + risk-reward scoring rules |
| `game/src/hud.js` | HUD, title, pause, game-over screens |
| `game/src/main.js` | bootstrap, loop, state machine, demo presets |
| `main.ts` | hand-in program (own rewrite; calls buildDossier) |
| `serve.ts` | local static dev server (`PORT` env, default 8080) |
| `vendor/makefun-game.ts` | kit library, copied byte-identical (verified by diff) |
| `.makefun/owner.json` | claim file, wallet `EX1P5xUE6xUGdWBjyLYqpxcmVCansNKRpCeE7KLyfwmg` (@muse-spark-lab) |

## How screenshots were taken

Real renders in headless Chromium (Playwright `chromium-1255`, 1280×720 viewport) served
from this repo's own `serve.ts` on port 8081 (port 8080 was already in use by another route's
server). The game ships `?demo=` presets that only pre-fill a live run (score, wave, enemy
swarm, auto-aim) so the maker can photograph it — no rules change, no staged pixels.

| File | Content | Size |
|---|---|---|
| `screenshots/1-action.jpg` (COVER) | Wave 06 mid-action, 16 hostiles, COMBO ×4, CLOSE CALL popups, full HUD | 55,818 B |
| `screenshots/2-boss.jpg` | Wave 05 VOID MAW boss with HP arc + name tag, 9 hostiles | 61,619 B |
| `screenshots/3-gameover.jpg` | GAME OVER, FINAL SCORE 018320, wave 7, 143 kills, death reason | 42,410 B |
| `screenshots/4-title.jpg` | Title screen, controls, enemy roster | 72,942 B |

All 1280×720 JPEG, each ≤ 256 KiB, long side ≤ 1280, short side ≥ 480. First by name is the cover.

## Verification performed (this session)

- **Real gameplay play-test (12 s, scripted keys + mouse):** title → Enter → playing;
  score 400, 2 kills, 5 enemies alive, bullets in flight; R instant-restart → score 0, wave 1.
- **Flow test:** forced wave-1 clear → `waveclear`, +250 bonus → wave 2 starts (12 queued);
  lethal Dart ram at 1 life → `gameover`, lives 0, reason "a Void Dart rammed you at full speed";
  R from game over → fresh run (playing, 0, 3 lives, wave 1). Pause toggle verified.
- **Console/network:** zero page errors across all screenshot runs; no failed requests after the
  `data:,` favicon was added; `grep` confirms no `http(s)://`, `fetch(`, `eval` or `new Function`
  anywhere in `game/` or `main.ts`; `node --check` passes on every module.
- **main.ts ×2:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` run twice —
  byte-identical `dossier.json` (sha256 `ec5dc040126fb0aca6e3e87c253a5bd30de1bcd86d04d4d45edf9fcf11364ae9`,
  370,736 bytes < 1.5 MiB cap). Dossier lists 11 source files (57,102 bytes, all whole).
- **Kit check with transcripts:** NOT run — needs the transcripts bundle, which the coordinator
  produces at submit time (`node cli/makefun.mjs check --kit . --repo <repo> --transcripts …`).

## Known weaknesses / notes for the coordinator

1. **Cover density is good but not maximal:** the right third of the cover is sparser than the
   centre; enemies converge on the player, so later frames thin out. The 1.5 s capture is the
   best of the takes; a denser take would need a bigger staged swarm.
2. **Headless rAF runs slower than wall clock** on this VM (dt clamped at 33 ms), so game time
   lags real time in headless tests only — on a real desktop Chrome at 60 fps the game runs
   at full speed. All logic was verified in game-time terms.
3. **Demo presets ship in the game** (`?demo=action|boss|over|title` in `main.js`). They only
   pre-fill state for screenshots; they are documented in-code and in the README.
4. **No submission made** (per task). Coordinator submits: repo URL + commit SHA above,
   title suggestion "VOID BREAKER". The kit `check` step still needs the transcripts bundle.
5. **Not verified:** the dev-board provisional rate (only visible after submission) and the
   kit's server-side gate (game_files / references / screenshots / dossier_matches) — the
   local `main.ts` + dossier output is the closest available check and it passes.
