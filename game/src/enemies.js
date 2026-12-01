// VOID BREAKER — enemy kinds, their movement patterns and the VOID MAW boss.
// One job: every hostile ship in the arena, how it moves and how it looks.
// Kinds (readable at a glance, escalating): Drone chases, Dart lunges,
// Weaver sines, Splitter bursts into Mites, the MAW fires radial bursts.

import { TAU, PALETTE, clamp, angleTo } from './config.js';

export const ENEMY_KINDS = ['drone', 'dart', 'weaver', 'splitter', 'mite', 'boss'];

const KIND_STATS = {
  drone:    { hp: 1, r: 14, speed: 92,  color: PALETTE.drone,    score: 100 },
  dart:     { hp: 1, r: 12, speed: 150, color: PALETTE.dart,     score: 150 },
  weaver:   { hp: 2, r: 15, speed: 110, color: PALETTE.weaver,   score: 200 },
  splitter: { hp: 3, r: 19, speed: 70,  color: PALETTE.splitter, score: 250 },
  mite:     { hp: 1, r: 8,  speed: 210, color: PALETTE.mite,     score: 50 },
  boss:     { hp: 65, r: 52, speed: 42, color: PALETTE.boss,     score: 5000 },
};

export function makeEnemy(kind, x, y, wave) {
  const stats = KIND_STATS[kind];
  const hpBonus = kind === 'boss' ? wave * 4 : 0;
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    r: stats.r,
    hp: stats.hp + hpBonus,
    maxHp: stats.hp + hpBonus,
    speed: stats.speed * (1 + Math.min(0.45, (wave - 1) * 0.04)),
    color: stats.color,
    angle: Math.random() * TAU,
    spin: (Math.random() - 0.5) * 1.6,
    age: 0,
    seed: Math.random() * TAU,
    // Dart lunge state machine.
    lungeTimer: 1.2 + Math.random(),
    lunging: false,
    lungeVx: 0,
    lungeVy: 0,
    flash: 0, // hit flash, seconds remaining
    // Boss attack timers.
    burstTimer: 2.0,
    spawnTimer: 5.0,
    aimTimer: 1.4,
  };
}

// Pick a spawn point on a random edge, at least 140px from the player.
export function edgeSpawnPoint(state, rand) {
  const m = 30;
  const { w, h, player } = state;
  for (let tries = 0; tries < 12; tries++) {
    const edge = Math.floor(rand() * 4);
    let x;
    let y;
    if (edge === 0) { x = m + rand() * (w - 2 * m); y = m; }
    else if (edge === 1) { x = m + rand() * (w - 2 * m); y = h - m; }
    else if (edge === 2) { x = m; y = m + rand() * (h - 2 * m); }
    else { x = w - m; y = m + rand() * (h - 2 * m); }
    if (Math.hypot(x - player.x, y - player.y) > 150) return { x, y };
  }
  return { x: m, y: m };
}

export function updateEnemy(state, e, dt) {
  const p = state.player;
  e.age += dt;
  if (e.flash > 0) e.flash -= dt;

  if (e.kind === 'drone') {
    const a = angleTo(e.x, e.y, p.x, p.y);
    const wobble = Math.sin(e.age * 2.4 + e.seed) * 0.5;
    e.vx += (Math.cos(a + wobble) * e.speed * 2.2 - e.vx) * Math.min(1, dt * 2.2);
    e.vy += (Math.sin(a + wobble) * e.speed * 2.2 - e.vy) * Math.min(1, dt * 2.2);
    e.angle += e.spin * dt;
  } else if (e.kind === 'dart') {
    e.lungeTimer -= dt;
    if (e.lunging) {
      e.vx = e.lungeVx;
      e.vy = e.lungeVy;
      if (e.lungeTimer <= 0) {
        e.lunging = false;
        e.lungeTimer = 1.3 + Math.random() * 0.7;
      }
    } else {
      // Drift toward the player, then telegraph (flash) and lunge.
      const a = angleTo(e.x, e.y, p.x, p.y);
      e.vx += (Math.cos(a) * e.speed - e.vx) * Math.min(1, dt * 1.6);
      e.vy += (Math.sin(a) * e.speed - e.vy) * Math.min(1, dt * 1.6);
      e.angle = Math.atan2(e.vy, e.vx);
      if (e.lungeTimer <= 0.45) e.flash = Math.max(e.flash, 0.08); // telegraph blink
      if (e.lungeTimer <= 0) {
        e.lunging = true;
        e.lungeTimer = 0.55;
        const la = angleTo(e.x, e.y, p.x, p.y);
        e.lungeVx = Math.cos(la) * 540;
        e.lungeVy = Math.sin(la) * 540;
      }
    }
  } else if (e.kind === 'weaver') {
    const a = angleTo(e.x, e.y, p.x, p.y);
    const perp = a + Math.PI / 2;
    const sway = Math.sin(e.age * 3.1 + e.seed) * e.speed * 0.9;
    e.vx = Math.cos(a) * e.speed * 0.55 + Math.cos(perp) * sway;
    e.vy = Math.sin(a) * e.speed * 0.55 + Math.sin(perp) * sway;
    e.angle += e.spin * dt * 2;
  } else if (e.kind === 'splitter' || e.kind === 'mite') {
    const a = angleTo(e.x, e.y, p.x, p.y);
    e.vx += (Math.cos(a) * e.speed * 2.0 - e.vx) * Math.min(1, dt * 1.8);
    e.vy += (Math.sin(a) * e.speed * 2.0 - e.vy) * Math.min(1, dt * 1.8);
    e.angle += e.spin * dt;
  } else if (e.kind === 'boss') {
    // The VOID MAW drifts toward mid-arena, rotates, and attacks on timers.
    const cx = state.w / 2 + Math.sin(e.age * 0.35) * state.w * 0.22;
    const cy = state.h * 0.34 + Math.cos(e.age * 0.28) * 60;
    const a = angleTo(e.x, e.y, cx, cy);
    e.vx += (Math.cos(a) * e.speed - e.vx) * Math.min(1, dt * 1.2);
    e.vy += (Math.sin(a) * e.speed - e.vy) * Math.min(1, dt * 1.2);
    e.angle += 0.55 * dt;
    e.burstTimer -= dt;
    if (e.burstTimer <= 0) {
      e.burstTimer = 2.3;
      fireRadialBurst(state, e);
    }
    e.aimTimer -= dt;
    if (e.aimTimer <= 0) {
      e.aimTimer = 1.5;
      fireAimedSpread(state, e);
    }
    e.spawnTimer -= dt;
    if (e.spawnTimer <= 0) {
      e.spawnTimer = 6.5;
      for (let i = 0; i < 2; i++) {
        const s = edgeSpawnPoint(state, Math.random);
        state.enemies.push(makeEnemy('drone', s.x, s.y, state.wave));
      }
    }
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  // Soft arena walls: enemies bounce back in instead of leaving.
  if (e.x < e.r) { e.x = e.r; e.vx = Math.abs(e.vx); }
  if (e.x > state.w - e.r) { e.x = state.w - e.r; e.vx = -Math.abs(e.vx); }
  if (e.y < e.r) { e.y = e.r; e.vy = Math.abs(e.vy); }
  if (e.y > state.h - e.r) { e.y = state.h - e.r; e.vy = -Math.abs(e.vy); }
}

function fireRadialBurst(state, boss) {
  const n = 12;
  const offset = Math.random() * TAU;
  for (let i = 0; i < n; i++) {
    const a = offset + (i / n) * TAU;
    state.enemyBullets.push({
      x: boss.x + Math.cos(a) * (boss.r + 6),
      y: boss.y + Math.sin(a) * (boss.r + 6),
      vx: Math.cos(a) * 200,
      vy: Math.sin(a) * 200,
      r: 5,
      life: 3.2,
    });
  }
  state.sfx.bossAlarm();
}

function fireAimedSpread(state, boss) {
  const base = angleTo(boss.x, boss.y, state.player.x, state.player.y);
  for (const off of [-0.16, 0, 0.16]) {
    state.enemyBullets.push({
      x: boss.x + Math.cos(base) * (boss.r + 6),
      y: boss.y + Math.sin(base) * (boss.r + 6),
      vx: Math.cos(base + off) * 260,
      vy: Math.sin(base + off) * 260,
      r: 5,
      life: 3.0,
    });
  }
}

function drawPolygon(ctx, x, y, r, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * TAU;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.kind === 'drone') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = '#ffd7fb';
    ctx.lineWidth = 1.5;
    drawPolygon(ctx, 0, 0, e.r, 4, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b0030';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'dart') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = '#ffe9c4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(e.r + 4, 0);
    ctx.lineTo(-e.r, e.r * 0.75);
    ctx.lineTo(-e.r * 0.4, 0);
    ctx.lineTo(-e.r, -e.r * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === 'weaver') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = '#e9dcff';
    ctx.lineWidth = 1.5;
    drawPolygon(ctx, 0, 0, e.r, 5, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c0033';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = '#d6ffe6';
    ctx.lineWidth = 1.5;
    drawPolygon(ctx, 0, 0, e.r, 6, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#00331a';
    drawPolygon(ctx, 0, 0, e.r * 0.45, 6, Math.PI / 6);
    ctx.fill();
  } else if (e.kind === 'mite') {
    ctx.rotate(e.angle + time * 3);
    ctx.fillStyle = e.color;
    drawPolygon(ctx, 0, 0, e.r, 3, 0);
    ctx.fill();
  } else if (e.kind === 'boss') {
    // VOID MAW: counter-rotating hex shell, pulsing core, hp arc.
    ctx.rotate(e.angle);
    ctx.fillStyle = 'rgba(255, 45, 85, 0.25)';
    drawPolygon(ctx, 0, 0, e.r + 10, 6, 0);
    ctx.fill();
    ctx.fillStyle = e.color;
    ctx.strokeStyle = '#ffd2da';
    ctx.lineWidth = 2.5;
    drawPolygon(ctx, 0, 0, e.r, 6, 0);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(-e.angle * 2.2);
    ctx.fillStyle = '#3d0010';
    drawPolygon(ctx, 0, 0, e.r * 0.55, 6, Math.PI / 6);
    ctx.fill();
    const pulse = 1 + Math.sin(time * 5) * 0.12;
    ctx.fillStyle = '#ff8ba0';
    ctx.beginPath();
    ctx.arc(0, 0, 11 * pulse, 0, TAU);
    ctx.fill();
    ctx.rotate(e.angle * 2.2);
    // HP arc above the boss.
    ctx.rotate(-e.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 18, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 18, -Math.PI / 2 - 0.9, -Math.PI / 2 - 0.9 + 1.8 * (e.hp / e.maxHp));
    ctx.stroke();
  }

  // White hit-flash so every landed shot reads instantly.
  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(1, e.flash * 10);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Boss name tag so the mini-boss reads as an event, not a blob.
  if (e.kind === 'boss') {
    ctx.save();
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.boss;
    ctx.fillText('VOID MAW', e.x, e.y - e.r - 26);
    ctx.restore();
  }
}

export function clampEnemyCount(n) {
  return clamp(n, 0, 60);
}
