# ROUTE B — VOID BREAKER — Route Report

## v2 — relics + risk readout + dense cover (2026-12-02, this session)

**Commit:** `716dda6c798a40468ffdbdb0d1fa22ac6d385804` (local only, not pushed; message "VOID BREAKER v2: relics + risk readout + dense cover")

**What changed (all fresh code written in this session):**
- **New `game/src/relics.js`** — 8 named relics with distinct real effects: RAPID COILS (fire rate ×0.62 interval), VOID LANCE (2 damage), CHAIN AMP (combo window 4s → 6.5s), AEGIS PLATE (+1 shield charge that blocks a hit), MAGNET CORE (pickups magnetise, +15% score), SPLIT ROUNDS (+1 projectile), OVERDRIVE (bullets +40% faster, +25% score), NOVA SHELL (close-kill range 165 → 240). Drops: Splitters 35%, VOID MAW always drops 2, others 3–10%. Pickups drift, spin, show their NAME under the diamond, and grant on touch with a big on-screen announcement; duplicates pay +500.
- **Risk-reward readout** — HUD now shows `GRAZE x3 CLOSE KILLS: n` (close kills counted in `collisions.js`) plus a GRAZE counter (enemy orbs skimming within 60px pay +25 each, counted once per orb in `main.js`), under the score next to COMBO. Bottom hint updated to mention relic drops.
- **Persistent RELICS row** in the HUD listing every collected relic name + icon; game-over screen lists `RELICS COLLECTED (n/8)` by name; title screen lists real content counts (6 enemy kinds · 8 relics · boss every 5 waves · close kills x3 · combo x5) and all 8 relic names.
- **New `?demo=cover` preset** staging the densest moment: wave-10 VOID MAW + 26-hostile swarm + 2 relic drops on the field + CHAIN AMP pickup popup + COMBO x5 + risk counters. Boss moved to mid-arena so the wave banner no longer occludes it; demo presets pin `player.invuln = 0` so the ship is visible in photos.
- **Screenshots re-taken** (real headless-Chromium renders, same CDP method as v1): cover 91,726 B (wave 10, 20 hostiles incl. boss, COMBO x5, CLOSE KILLS 22, 3 relic drops), boss 72,869 B (VOID MAW + AEGIS PLATE drop), game over 51,584 B (FINAL SCORE 018320, 4/8 relics named), title 86,300 B (content counts + relic list). All 1280×720 JPEG, ≤256 KiB.

**Real content counts (v2):** 6 enemy kinds · 8 relics · endless waves, VOID MAW mini-boss every 5th wave · close kills ×3 · combo up to ×5 · graze bonus +25 · 3 ships + 3 credits.

**Verification (this session):**
- Play-test in headless Chromium (CDP, `/tmp/vb2-cdp.mjs`): relic pickup grants effect + shows name (OVERDRIVE); close-kill counter 9 → 19 on a staged close kill; graze 4 → 5 on a skimming orb; AEGIS shield blocks a hit (lives stay 3, charge 1 → 0); boss present with relic drop; game over shows final score + relics; R restarts to a fresh run; title → Enter → playing wave 1. **Zero console/page errors.** One real bug found and fixed in-test: `collisions.js` called `effectiveComboWindow` without importing it — the uncaught exception killed the rAF loop (relic pickup, close kills and graze all froze); import added, full suite re-run green.
- Cover density count (live state at capture): **~156 visible elements on the shipped cover frame** (20 hostiles incl. boss, 3 relic pickups, 13 score popups, ~96 spark particles, 3 bullets, 8 enemy orbs, player ship) + **12 HUD panels/controls** (score, wave, ships/credits, shield, combo, risk readout, relics row, relic popup, boss banner, 2 bottom hints, reticle). Repeat count runs: 155–209 total. Zero bottom truncation (bottom hints at h−16, title roster at 0.85h — verified visually in all four frames).
- `node --check` passes on all 11 `game/src/*.js` files. No `http(s)://`, `eval`, `new Function` or `fetch(` in `game/` or `main.ts`.
- `main.ts` ×2: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` run twice — dossier.json byte-identical (sha256 `fc647c5f40f7137ab836d16e68a6b9dfb230cbe5e38904871c5a31a689286ad3`, 481,445 bytes).

**Known weaknesses:** cover density varies capture-to-capture (auto-aim thins the swarm; 155–209 elements) — the shipped frame is on the dense side. The two pale "comet" blobs at the cover's left are real explosion-particle clusters, not artefacts. `main.ts` / `vendor/` untouched; kit check/submit not run (coordinator's step).

---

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
