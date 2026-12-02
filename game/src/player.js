// VOID BREAKER — the player ship: movement, aiming, firing and drawing.
// One job: everything the ship itself does. Bullets live on the shared state.

import { TAU, TUNING, PALETTE, clamp, angleTo } from './config.js';
import { spawnThrust } from './particles.js';
import { effectiveFireInterval, effectiveBulletSpeed, extraProjectiles } from './relics.js';

export function createPlayer(w, h) {
  return {
    x: w / 2,
    y: h / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    r: TUNING.playerRadius,
    fireCooldown: 0,
    invuln: 0, // seconds of post-respawn shielding
    thrusting: false,
    alive: true,
  };
}

export function resetPlayer(player, w, h) {
  player.x = w / 2;
  player.y = h / 2 + 60;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.fireCooldown = 0;
  player.invuln = TUNING.respawnInvuln;
  player.alive = true;
}

export function updatePlayer(state, dt) {
  const { player, input } = state;
  if (!player.alive) return;

  let ax = 0;
  let ay = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ax -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ax += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) ay -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) ay += 1;
  if (ax !== 0 && ay !== 0) { ax *= Math.SQRT1_2; ay *= Math.SQRT1_2; }

  player.vx += ax * TUNING.playerAccel * dt;
  player.vy += ay * TUNING.playerAccel * dt;
  const drag = Math.exp(-TUNING.playerDrag * dt);
  player.vx *= drag;
  player.vy *= drag;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > TUNING.playerMaxSpeed) {
    player.vx = (player.vx / speed) * TUNING.playerMaxSpeed;
    player.vy = (player.vy / speed) * TUNING.playerMaxSpeed;
  }
  player.x = clamp(player.x + player.vx * dt, player.r, state.w - player.r);
  player.y = clamp(player.y + player.vy * dt, player.r, state.h - player.r);

  player.thrusting = ax !== 0 || ay !== 0;
  if (player.thrusting && Math.random() < 0.6) {
    spawnThrust(state.particles, player.x - Math.cos(player.angle) * 14, player.y - Math.sin(player.angle) * 14, player.angle, '#5ad7ff');
  }

  // Aim: at the mouse when it has moved, otherwise at the nearest enemy.
  if (state.demoAutoAim && state.enemies.length > 0) {
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) player.angle = angleTo(player.x, player.y, best.x, best.y);
  } else if (input.usingMouse) {
    player.angle = angleTo(player.x, player.y, input.mouseX, input.mouseY);
  }

  if (player.invuln > 0) player.invuln -= dt;

  // Fire while the mouse button or Space is held (or demo auto-fire).
  // Relics change the shot for real: RAPID COILS shortens the interval,
  // OVERDRIVE speeds the rounds, SPLIT ROUNDS adds a twin projectile.
  player.fireCooldown -= dt;
  const wantFire = input.mouseDown || input.keys.has('Space') || state.demoAutoAim;
  if (wantFire && player.fireCooldown <= 0) {
    player.fireCooldown = effectiveFireInterval(state);
    const speed = effectiveBulletSpeed(state);
    const shots = [0, -0.09, 0.09].slice(0, 1 + extraProjectiles(state));
    for (const off of shots) {
      const a = player.angle + off;
      state.bullets.push({
        x: player.x + Math.cos(a) * (player.r + 6),
        y: player.y + Math.sin(a) * (player.r + 6),
        vx: Math.cos(a) * speed + player.vx * 0.35,
        vy: Math.sin(a) * speed + player.vy * 0.35,
        r: TUNING.bulletRadius,
        life: TUNING.bulletLife,
      });
    }
    state.sfx.shoot();
  }
}

export function drawPlayer(ctx, state) {
  const { player } = state;
  if (!player.alive) return;
  // Respawn shield blinks; the ship is semi-transparent while shielded.
  if (player.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) return;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  // Engine glow when thrusting.
  if (player.thrusting) {
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-20 - Math.random() * 7, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }

  // Arrowhead hull with a bright core and a cyan rim.
  ctx.fillStyle = PALETTE.player;
  ctx.strokeStyle = PALETTE.playerCore;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Shield ring while invulnerable.
  if (player.invuln > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(state.time * 10);
    ctx.strokeStyle = PALETTE.player;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r + 9, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

// Crosshair reticle at the mouse so aiming reads instantly.
export function drawReticle(ctx, state) {
  if (!state.input.usingMouse || state.mode !== 'playing') return;
  const { mouseX: x, mouseY: y } = state.input;
  ctx.save();
  ctx.strokeStyle = 'rgba(174, 252, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 13, y); ctx.lineTo(x - 5, y);
  ctx.moveTo(x + 5, y); ctx.lineTo(x + 13, y);
  ctx.moveTo(x, y - 13); ctx.lineTo(x, y - 5);
  ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 13);
  ctx.stroke();
  ctx.restore();
}
