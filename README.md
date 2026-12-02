[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dengzy1998/arcade-void-breaker-20261202/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dengzy1998/arcade-void-breaker-20261202/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# VOID BREAKER

An original arena-shooter arcade game, built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000). The void sends everything it has — you send it back.

## Play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and play in desktop Chrome. No build step, no network requests, no library.

- **WASD / Arrow keys** — fly
- **Mouse** — aim
- **Hold click / Space** — fire
- **P** — pause · **M** — mute · **R** — instant restart

## The game

Waves of void ships spawn from the edges in escalating, readable patterns: **Drones** chase, **Darts** telegraph then lunge, **Weavers** sine across your line of fire, **Splitters** burst into Mites, and every 5th wave a **VOID MAW** mini-boss fires radial bursts and aimed spreads — 6 enemy kinds in all, endless waves.

Scoring pays for risk: kills **up close pay ×3** ("CLOSE CALL"), orbs that skim your hull pay a **GRAZE** bonus, and chained kills raise a combo multiplier up to **×5**. Wave clears pay a bonus. You have 3 ships and 3 credits; the game-over screen shows your final score, the wave you reached, and exactly what killed you.

## Relics — 8 upgrades that drop in the arena

Splitters drop relics often, the VOID MAW always drops two, and every other kill has a small chance. Fly over a drop to collect it — its name flashes on screen and it joins the **RELICS** row in the HUD. Each one really changes the ship:

| Relic | Effect |
|---|---|
| RAPID COILS | fire rate +61% |
| VOID LANCE | bullets deal 2 damage |
| CHAIN AMP | combo window 4s → 6.5s |
| AEGIS PLATE | +1 shield charge, blocks a hit |
| MAGNET CORE | pickups fly to you, +15% score |
| SPLIT ROUNDS | +1 projectile per shot |
| OVERDRIVE | bullets +40% faster, +25% score |
| NOVA SHELL | close-kill range 165 → 240 |

A duplicate relic pays +500 instead of stacking. The HUD also tracks the risk run live: **GRAZE x3 CLOSE KILLS: n** and your graze count, next to the combo and the relics you hold.

## Layout

- `game/index.html` — canvas page, loads the modules below
- `game/src/config.js` — tuning, palette, seeded RNG
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/particles.js` — explosions, floating text, starfield
- `game/src/player.js` — the ship: movement, aim, fire, draw
- `game/src/enemies.js` — enemy kinds, patterns, the VOID MAW boss
- `game/src/relics.js` — the 8 named relics: drop chances, real effects, pickups
- `game/src/waves.js` — wave composition and spawn pacing
- `game/src/collisions.js` — hits and the risk-reward scoring rules
- `game/src/hud.js` — HUD, title, pause and game-over screens (score, relics row, risk readout)
- `game/src/main.js` — bootstrap, loop, state machine, demo presets (`?demo=cover|action|boss|over|title`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game in a browser

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=01wh7qnm&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
