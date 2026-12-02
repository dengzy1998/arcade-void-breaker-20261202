// VOID BREAKER — bootstrap, game loop, state machine and demo staging.
// One job: own the run. Modes: title -> playing <-> waveclear -> gameover.
// Demo presets (?demo=action|boss|over) only pre-fill a real run so the
// maker can photograph it; they change no rules and ship in the game.

import { TUNING, PALETTE, DEATH_REASONS, clamp, makeSeededRandom } from './config.js';
import { createInput, keyPressed, endFrameInput } from './input.js';
import { createSoundFX } from './audio.js';
import {
  createParticleSystem, createStarfield, drawStarfield,
  updateParticles, drawParticles, spawnExplosion, spawnFloatingText,
} from './particles.js';
import { createPlayer, resetPlayer, updatePlayer, drawPlayer, drawReticle } from './player.js';
import { makeEnemy, updateEnemy, drawEnemy } from './enemies.js';
import { startWave, updateSpawner, waveCleared, waveSize } from './waves.js';
import { resolveCollisions } from './collisions.js';
import { drawHud, drawTitle, drawGameOver, drawPaused } from './hud.js';
import {
  RELICS, updateRelicPickups, drawRelicPickup, spawnRelicPickup,
  effectiveComboWindow,
} from './relics.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  w: 960,
  h: 600,
  time: 0,
  mode: 'title', // title | playing | waveclear | gameover
  paused: false,
  score: 0,
  hiScore: 0,
  kills: 0,
  closeKills: 0, // kills inside close range — the x3 risk counter
  grazeCount: 0, // enemy orbs that skimmed the hull without hitting
  relics: [], // collected relic ids, in pickup order (HUD row + game over)
  pickups: [], // relic drops live on the field
  shieldCharges: 0, // AEGIS PLATE charges: each blocks one hit
  relicPopup: null, // {name, blurb, color, timer} — big pickup announcement
  streak: 0,
  streakTimer: 0,
  multiplier: 1,
  bestMultiplier: 1,
  lives: TUNING.startLives,
  credits: TUNING.startCredits,
  wave: 0,
  waveKills: 0,
  waveTotal: 0,
  spawnQueue: [],
  spawnTimer: 0,
  enemies: [],
  bullets: [],
  enemyBullets: [],
  particles: createParticleSystem(),
  starfield: null,
  player: null,
  input: createInput(canvas),
  sfx: createSoundFX(),
  shake: 0,
  banner: '',
  bannerTimer: 0,
  respawnTimer: 0,
  waveclearTimer: 0,
  deathReason: DEATH_REASONS.drone,
  demoAutoAim: false,
};

state.player = createPlayer(state.w, state.h);
state.starfield = createStarfield(state.w, state.h);
// Exposed for play-testing and debugging only; the game never reads it.
window.__voidBreaker = state;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.w = w;
  state.h = h;
  state.starfield = createStarfield(w, h);
  state.player.x = clamp(state.player.x, 0, w);
  state.player.y = clamp(state.player.y, 0, h);
}
window.addEventListener('resize', resize);
resize();

function startRun() {
  state.score = 0;
  state.kills = 0;
  state.closeKills = 0;
  state.grazeCount = 0;
  state.relics = [];
  state.pickups = [];
  state.shieldCharges = 0;
  state.relicPopup = null;
  state.streak = 0;
  state.streakTimer = 0;
  state.multiplier = 1;
  state.bestMultiplier = 1;
  state.lives = TUNING.startLives;
  state.credits = TUNING.startCredits;
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.particles = createParticleSystem();
  state.shake = 0;
  state.paused = false;
  state.demoAutoAim = false;
  resetPlayer(state.player, state.w, state.h);
  state.mode = 'playing';
  startWave(state, 1);
  announce(`Wave 1. Score 0. ${state.lives} ships.`);
}

function endRun() {
  state.mode = 'gameover';
  state.hiScore = Math.max(state.hiScore, state.score);
  state.sfx.gameOver();
  announce(`Game over. Final score ${state.score}. Reached wave ${state.wave}.`);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function update(dt) {
  state.time += dt;
  updateParticles(state.particles, dt);
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);

  if (state.mode === 'title' || state.mode === 'gameover') return;

  if (state.mode === 'waveclear') {
    state.waveclearTimer -= dt;
    updateEnemiesOnly(dt);
    if (state.waveclearTimer <= 0) {
      state.mode = 'playing';
      startWave(state, state.wave + 1);
    }
    return;
  }

  // mode === 'playing'
  if (state.paused) return;

  // Streak clock: no kill inside the window drops the combo back to x1.
  if (state.streakTimer > 0) {
    state.streakTimer -= dt;
    if (state.streakTimer <= 0) {
      state.streak = 0;
      state.multiplier = 1;
    }
  }
  if (state.multiplier > state.bestMultiplier) state.bestMultiplier = state.multiplier;

  updatePlayer(state, dt);
  updateSpawner(state, dt);
  updateEnemiesOnly(dt);
  updateBullets(dt);
  updateRelicPickups(state, dt);
  checkGraze(state);
  resolveCollisions(state);

  // Respawn after a lost ship, or end the run when the last ship is gone.
  if (!state.player.alive) {
    if (state.lives > 0) {
      state.respawnTimer -= dt;
      if (state.respawnTimer <= 0) resetPlayer(state.player, state.w, state.h);
    } else {
      endRun();
    }
  }

  // Wave cleared: bonus, banner, short breather, next wave.
  if (state.mode === 'playing' && waveCleared(state)) {
    const bonus = TUNING.waveClearBonus * state.wave;
    state.score += bonus;
    spawnFloatingText(state.particles, state.w / 2, state.h * 0.45, `SECTOR CLEAR  +${bonus}`, PALETTE.gold, 22);
    state.sfx.waveClear();
    state.banner = `WAVE ${state.wave} CLEAR  +${bonus}`;
    state.bannerTimer = 1.6;
    state.mode = 'waveclear';
    state.waveclearTimer = 1.9;
    announce(`Wave ${state.wave} clear. Bonus ${bonus}. Score ${state.score}.`);
  }
}

function updateEnemiesOnly(dt) {
  for (const e of state.enemies) updateEnemy(state, e, dt);
  // Mites spawned mid-frame by a splitter join the same array; safe to iterate.
}

// GRAZE: an enemy orb that passes within 60px of the hull without touching
// it counts once per orb, pays +25 and feeds the risk readout in the HUD.
function checkGraze(state) {
  const p = state.player;
  if (!p.alive) return;
  for (const b of state.enemyBullets) {
    if (b.grazed) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < p.r + b.r + 2) continue; // a real hit — collisions owns it
    if (d < 60) {
      b.grazed = true;
      state.grazeCount += 1;
      state.score += 25;
      spawnFloatingText(state.particles, p.x, p.y - 26, 'GRAZE +25', '#8fa8c8', 12);
    }
  }
}

function updateBullets(dt) {
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.bullets = state.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < state.w + 20 && b.y > -20 && b.y < state.h + 20);
  for (const b of state.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.enemyBullets = state.enemyBullets.filter((b) => b.life > 0 && b.x > -30 && b.x < state.w + 30 && b.y > -30 && b.y < state.h + 30);
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStarfield(ctx, state.starfield, state.w, state.h, state.time);

  // Enemy bullets (under ships), then enemies, player, player bullets.
  ctx.fillStyle = PALETTE.enemyBullet;
  for (const b of state.enemyBullets) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 77, 109, 0.35)';
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffd2da';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const e of state.enemies) drawEnemy(ctx, e, state.time);
  for (const pk of state.pickups) drawRelicPickup(ctx, pk, state.time);
  if (state.mode === 'playing' || state.mode === 'waveclear') drawPlayer(ctx, state);
  ctx.strokeStyle = PALETTE.bullet;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.014, b.y - b.vy * 0.014);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  drawParticles(ctx, state.particles);
  ctx.restore();

  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'gameover') drawGameOver(ctx, state);
  else {
    drawHud(ctx, state);
    drawReticle(ctx, state);
    if (state.paused) drawPaused(ctx, state);
  }
}

function handleKeys() {
  const input = state.input;
  if (keyPressed(input, 'KeyM')) {
    const muted = state.sfx.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (state.mode === 'title') {
    if (keyPressed(input, 'Enter', 'Space') || input.mouseClicked) startRun();
  } else if (state.mode === 'gameover') {
    if (keyPressed(input, 'KeyR', 'Enter', 'Space') || input.mouseClicked) startRun();
  } else if (state.mode === 'playing' || state.mode === 'waveclear') {
    if (keyPressed(input, 'KeyP', 'Escape')) {
      state.paused = !state.paused;
      announce(state.paused ? 'Paused.' : 'Resumed.');
    }
    if (keyPressed(input, 'KeyR')) startRun(); // instant restart, any time
  }
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  handleKeys();
  update(dt);
  render();
  endFrameInput(state.input);
  requestAnimationFrame(frame);
}

// ---- demo staging: pre-fill a real run for screenshots (no rule changes) ----

function demoSwarm(state, seed, specs) {
  const rand = makeSeededRandom(seed);
  const { w, h } = state;
  for (const kind of specs) {
    const x = w * (0.12 + rand() * 0.76);
    const y = h * (0.10 + rand() * 0.74);
    const e = makeEnemy(kind, x, y, state.wave);
    state.enemies.push(e);
  }
  // A few bullets already in flight + fresh explosions so the frame is busy.
  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2;
    state.bullets.push({
      x: state.player.x + Math.cos(a) * 120,
      y: state.player.y + Math.sin(a) * 120,
      vx: Math.cos(a) * 820,
      vy: Math.sin(a) * 820,
      r: 3,
      life: 0.8,
    });
  }
  spawnExplosion(state.particles, w * 0.62, h * 0.34, '#ff3df0', 18, 220);
  spawnExplosion(state.particles, w * 0.30, h * 0.60, '#ff9a1f', 14, 200);
}

function applyDemoPreset() {
  const params = new URLSearchParams(window.location.search);
  const demo = params.get('demo');
  if (!demo) return;
  if (demo === 'cover') {
    // The densest moment the game can stage: VOID MAW boss wave, a full
    // swarm, relic drops on the field, a fresh relic pickup announced,
    // combo + risk counters lit — every HUD row populated, nothing empty.
    startRun();
    state.wave = 10;
    state.score = 24850;
    state.streak = 23;
    state.multiplier = 5;
    state.bestMultiplier = 5;
    state.kills = 214;
    state.closeKills = 14;
    state.grazeCount = 9;
    state.relics = ['rapid-coils', 'void-lance', 'chain-amp', 'aegis-plate'];
    state.shieldCharges = 1;
    state.relicPopup = { name: 'CHAIN AMP', blurb: 'COMBO WINDOW 4s → 6.5s', color: '#ffd23d', timer: 2.4 };
    state.spawnQueue = [];
    const boss = makeEnemy('boss', state.w * 0.58, state.h * 0.58, 10);
    state.enemies.push(boss);
    state.player.x = state.w * 0.46;
    state.player.y = state.h * 0.80;
    state.player.invuln = 0; // staging: keep the ship visible for the photo
    state.demoAutoAim = true;
    demoSwarm(state, 314, [
      'drone', 'drone', 'drone', 'dart', 'dart', 'weaver', 'weaver',
      'splitter', 'splitter', 'drone', 'dart', 'mite', 'mite', 'weaver', 'drone',
      'drone', 'weaver', 'dart', 'splitter', 'mite', 'drone', 'dart', 'weaver',
      'splitter', 'mite', 'drone',
    ]);
    // Two relic drops live on the field, names readable under each diamond.
    spawnRelicPickup(state, state.w * 0.30, state.h * 0.42, 'split-rounds');
    spawnRelicPickup(state, state.w * 0.72, state.h * 0.58, 'overdrive');
    // A ring of boss orbs already in flight + score popups mid-air.
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      state.enemyBullets.push({
        x: boss.x + Math.cos(a) * 90, y: boss.y + Math.sin(a) * 90,
        vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 5, life: 2.5,
      });
    }
    spawnFloatingText(state.particles, state.w * 0.68, state.h * 0.30, '+450', '#ffd23d', 18);
    spawnFloatingText(state.particles, state.w * 0.68, state.h * 0.30 - 22, 'CLOSE CALL x3!', '#ff9a1f', 13);
    spawnFloatingText(state.particles, state.w * 0.24, state.h * 0.52, '+300', '#ffd23d', 18);
    spawnFloatingText(state.particles, state.w * 0.24, state.h * 0.52 - 22, 'CLOSE CALL x3!', '#ff9a1f', 13);
    spawnFloatingText(state.particles, state.w * 0.52, state.h * 0.60, 'GRAZE +25', '#8fa8c8', 12);
    state.banner = 'WAVE 10 — VOID MAW';
    state.bannerTimer = 1.9;
  } else if (demo === 'action') {
    startRun();
    state.wave = 6;
    state.score = 12450;
    state.streak = 12;
    state.multiplier = 3;
    state.bestMultiplier = 3;
    state.kills = 87;
    state.closeKills = 6;
    state.grazeCount = 4;
    state.relics = ['rapid-coils', 'magnet-core'];
    state.spawnQueue = [];
    state.player.x = state.w * 0.44;
    state.player.y = state.h * 0.58;
    state.player.invuln = 0; // staging: keep the ship visible for the photo
    state.demoAutoAim = true;
    demoSwarm(state, 42, [
      'drone', 'drone', 'drone', 'dart', 'dart', 'weaver', 'weaver',
      'splitter', 'splitter', 'drone', 'dart', 'mite', 'mite', 'weaver', 'drone',
      'drone', 'weaver', 'dart', 'splitter', 'mite',
    ]);
    spawnRelicPickup(state, state.w * 0.66, state.h * 0.40, 'nova-shell');
    state.banner = 'WAVE 06';
    state.bannerTimer = 0; // keep the HUD clean: banner already shown
  } else if (demo === 'boss') {
    startRun();
    state.wave = 5;
    state.score = 9800;
    state.streak = 8;
    state.multiplier = 2;
    state.bestMultiplier = 2;
    state.kills = 64;
    state.closeKills = 5;
    state.grazeCount = 3;
    state.relics = ['void-lance', 'chain-amp'];
    state.spawnQueue = [];
    const boss = makeEnemy('boss', state.w * 0.55, state.h * 0.60, 5);
    state.enemies.push(boss);
    state.player.x = state.w * 0.42;
    state.player.y = state.h * 0.80;
    state.player.invuln = 0; // staging: keep the ship visible for the photo
    state.demoAutoAim = true;
    demoSwarm(state, 77, ['drone', 'drone', 'drone', 'weaver', 'dart', 'drone', 'drone', 'weaver', 'dart', 'splitter']);
    // A relic the boss fight just dropped, floating beside the MAW.
    spawnRelicPickup(state, boss.x + 120, boss.y - 40, 'aegis-plate');
    state.banner = 'WAVE 05 — VOID MAW';
    state.bannerTimer = 1.9;
  } else if (demo === 'title') {
    // Blink phase pinned so the launch prompt is lit when photographed.
    state.time = 0.6;
  } else if (demo === 'over') {
    startRun();
    state.wave = 7;
    state.score = 18320;
    state.kills = 143;
    state.bestMultiplier = 4;
    state.closeKills = 11;
    state.grazeCount = 7;
    state.relics = ['rapid-coils', 'void-lance', 'split-rounds', 'magnet-core'];
    state.lives = 0;
    state.deathReason = DEATH_REASONS.dart;
    state.spawnQueue = [];
    state.time = 0.6; // blink phase pinned so the restart prompt is lit
    demoSwarm(state, 99, ['drone', 'dart', 'weaver', 'drone']);
    state.player.alive = false;
    state.mode = 'gameover';
  }
}

applyDemoPreset();
requestAnimationFrame(frame);
