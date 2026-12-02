// VOID BREAKER — collisions and the risk-reward scoring rules.
// One job: decide what hit what, and what every kill pays.
//   base points x CLOSE CALL x3 (kill within 165px of the ship)
//   x streak multiplier (up to x5, one step per 5 kills inside 4s).
// A kill also feeds the streak; the streak timer is the only clock that matters.

import { TUNING, ENEMY_POINTS, DEATH_REASONS } from './config.js';
import { spawnExplosion, spawnFloatingText } from './particles.js';
import { makeEnemy } from './enemies.js';
import {
  effectiveBulletDamage, effectiveCloseRange, effectiveScoreMultiplier,
  effectiveComboWindow, rollRelicDrop, spawnRelicPickup, RELICS,
} from './relics.js';

function awardKill(state, enemy, points, label) {
  state.score += points;
  state.kills += 1;
  state.waveKills += 1;
  state.streak += 1;
  state.streakTimer = effectiveComboWindow(state);
  state.multiplier = Math.min(
    TUNING.maxMultiplier,
    1 + Math.floor(state.streak / TUNING.streakPerMultiplier),
  );
  const lx = enemy.x;
  const ly = enemy.y - enemy.r - 8;
  spawnFloatingText(state.particles, lx, ly, `+${points}`, label ? '#ffd23d' : '#eaf6ff', label ? 18 : 14);
  if (label) spawnFloatingText(state.particles, lx, ly - 22, label, '#ff9a1f', 13);
}

export function killEnemy(state, enemy, index, opts) {
  const silent = opts && opts.silent;
  const dx = enemy.x - state.player.x;
  const dy = enemy.y - state.player.y;
  const dist = Math.hypot(dx, dy);
  const close = dist < effectiveCloseRange(state);
  const base = ENEMY_POINTS[enemy.kind] || 100;
  const closeBonus = close ? TUNING.closeMultiplier : 1;
  const points = Math.round(base * closeBonus * state.multiplier * effectiveScoreMultiplier(state));
  const label = close ? 'CLOSE CALL x3!' : null;
  if (close) state.closeKills += 1; // the risk-reward counter the HUD reads

  spawnExplosion(state.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'boss' ? 60 : 16, enemy.kind === 'boss' ? 320 : 220);
  if (!silent) {
    state.sfx.enemyDie();
    if (close) state.sfx.closeCall();
  }
  awardKill(state, enemy, points, label);

  // Relic drops: Splitters farm them, the VOID MAW always pays out twice.
  const drop = rollRelicDrop(enemy.kind, Math.random);
  if (drop) spawnRelicPickup(state, enemy.x, enemy.y, drop);
  if (enemy.kind === 'boss') {
    // The boss always drops a second relic beside the rolled one.
    const ids = Object.keys(RELICS);
    spawnRelicPickup(state, enemy.x + 46, enemy.y + 20, ids[Math.floor(Math.random() * ids.length)]);
  }

  // Splitters burst into two mites — the one multi-stage enemy in the game.
  if (enemy.kind === 'splitter') {
    for (const off of [-1, 1]) {
      const mite = makeEnemy('mite', enemy.x + off * 14, enemy.y, state.wave);
      mite.vx = off * 160;
      mite.vy = -80;
      state.enemies.push(mite);
    }
  }
  // The boss drops a shower and a big score popup.
  if (enemy.kind === 'boss') {
    state.shake = Math.max(state.shake, 14);
    spawnFloatingText(state.particles, enemy.x, enemy.y - enemy.r - 30, 'VOID MAW DESTROYED!', '#ffd23d', 22);
  }
  state.enemies.splice(index, 1);
}

// Player bullets vs enemies, enemy bullets vs player, enemies vs player.
// Returns 'dead' when the player lost a life this frame, else null.
export function resolveCollisions(state) {
  const p = state.player;
  let outcome = null;

  // Player bullets vs enemies.
  for (let bi = state.bullets.length - 1; bi >= 0; bi--) {
    const b = state.bullets[bi];
    let consumed = false;
    for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
      const e = state.enemies[ei];
      const rr = e.r + b.r;
      if ((e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y) < rr * rr) {
        e.hp -= effectiveBulletDamage(state); // VOID LANCE rounds hit for 2
        e.flash = 0.09;
        spawnExplosion(state.particles, b.x, b.y, '#aefcff', 3, 120);
        if (e.hp <= 0) killEnemy(state, e, ei, {});
        state.bullets.splice(bi, 1);
        consumed = true;
        break;
      }
    }
    if (consumed) continue;
  }

  if (!p.alive || p.invuln > 0) return outcome;

  // Enemy bullets vs player.
  for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
    const b = state.enemyBullets[i];
    const rr = p.r + b.r - 2;
    if ((p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y) < rr * rr) {
      state.enemyBullets.splice(i, 1);
      outcome = damagePlayer(state, 'bullet');
      break;
    }
  }
  if (outcome) return outcome;

  // Enemies ramming the player (kamikaze: the rammer dies too).
  for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
    const e = state.enemies[ei];
    const rr = p.r + e.r - 3;
    if ((p.x - e.x) * (p.x - e.x) + (p.y - e.y) * (p.y - e.y) < rr * rr) {
      state.enemies.splice(ei, 1);
      spawnExplosion(state.particles, e.x, e.y, e.color, 14, 200);
      outcome = damagePlayer(state, e.kind);
      break;
    }
  }
  return outcome;
}

// One hit costs one life — unless an AEGIS PLATE shield charge absorbs it.
// Returns 'dead' (life lost) — the caller decides whether that ends the run
// (lives hit 0) or respawns the ship. Returns 'blocked' when the shield ate it.
export function damagePlayer(state, causeKind) {
  const p = state.player;
  if (state.shieldCharges > 0) {
    state.shieldCharges -= 1;
    state.shake = Math.max(state.shake, 8);
    p.invuln = Math.max(p.invuln, 1.0); // brief shield shimmer, no chain-hits
    spawnFloatingText(state.particles, p.x, p.y - 34, 'AEGIS BLOCKED!', '#5ad7ff', 18);
    state.sfx.closeCall();
    return 'blocked';
  }
  state.lives -= 1;
  state.streak = 0;
  state.multiplier = 1;
  state.streakTimer = 0;
  state.shake = Math.max(state.shake, 12);
  state.deathReason = DEATH_REASONS[causeKind] || DEATH_REASONS.drone;
  spawnExplosion(state.particles, p.x, p.y, '#37f6ff', 42, 300);
  spawnExplosion(state.particles, p.x, p.y, '#ff9a1f', 24, 200);
  state.sfx.playerDie();
  if (state.lives > 0) {
    p.alive = false;
    state.respawnTimer = 1.1;
  } else {
    p.alive = false;
  }
  return 'dead';
}
