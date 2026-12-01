// VOID BREAKER — particles, floating score text and the starfield backdrop.
// One job: everything cosmetic that flies, fades or twinkles.

import { TAU, PALETTE, makeSeededRandom } from './config.js';

export function createParticleSystem() {
  return {
    sparks: [], // {x,y,vx,vy,life,maxLife,size,color,drag}
    rings: [], // expanding shockwave rings {x,y,r,maxR,life,maxLife,color}
    texts: [], // floating score popups {x,y,vy,life,maxLife,text,color,size}
  };
}

export function spawnExplosion(system, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const v = speed * (0.3 + Math.random() * 0.9);
    system.sparks.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.45 + Math.random() * 0.4,
      maxLife: 0.85,
      size: 1.5 + Math.random() * 2.5,
      color,
      drag: 2.2,
    });
  }
  system.rings.push({ x, y, r: 4, maxR: 46 + Math.random() * 26, life: 0.35, maxLife: 0.35, color });
}

export function spawnThrust(system, x, y, angle, color) {
  system.sparks.push({
    x, y,
    vx: Math.cos(angle + Math.PI) * 140 + (Math.random() - 0.5) * 60,
    vy: Math.sin(angle + Math.PI) * 140 + (Math.random() - 0.5) * 60,
    life: 0.22 + Math.random() * 0.12,
    maxLife: 0.34,
    size: 1.5 + Math.random() * 1.5,
    color,
    drag: 1.5,
  });
}

export function spawnFloatingText(system, x, y, text, color, size) {
  system.texts.push({ x, y, vy: -46, life: 1.0, maxLife: 1.0, text, color, size: size || 15 });
}

export function updateParticles(system, dt) {
  for (const s of system.sparks) {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const d = Math.exp(-s.drag * dt);
    s.vx *= d;
    s.vy *= d;
  }
  system.sparks = system.sparks.filter((s) => s.life > 0);
  for (const r of system.rings) {
    r.life -= dt;
    r.r = r.maxR * (1 - r.life / r.maxLife);
  }
  system.rings = system.rings.filter((r) => r.life > 0);
  for (const t of system.texts) {
    t.life -= dt;
    t.y += t.vy * dt;
    t.vy *= Math.exp(-1.2 * dt);
  }
  system.texts = system.texts.filter((t) => t.life > 0);
}

export function drawParticles(ctx, system) {
  for (const s of system.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  for (const r of system.rings) {
    const a = Math.max(0, r.life / r.maxLife);
    ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const t of system.texts) {
    const a = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.6)));
    ctx.globalAlpha = a;
    ctx.font = `bold ${t.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// ---- backdrop: parallax starfield + nebula wash, drawn behind the game ----

export function createStarfield(width, height) {
  const rand = makeSeededRandom(1337);
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = 60 + layer * 45;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * width,
        y: rand() * height,
        size: 0.6 + layer * 0.7 + rand() * 0.9,
        twinkle: rand() * TAU,
        speed: 0.4 + layer * 0.5,
      });
    }
    layers.push(stars);
  }
  return { layers, width, height, nebulae: [
    { x: 0.18, y: 0.24, r: 0.34, color: 'rgba(64, 40, 160, 0.20)' },
    { x: 0.82, y: 0.68, r: 0.38, color: 'rgba(16, 90, 140, 0.16)' },
    { x: 0.62, y: 0.12, r: 0.26, color: 'rgba(150, 30, 110, 0.12)' },
  ] };
}

export function drawStarfield(ctx, field, w, h, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, PALETTE.voidEdge);
  grad.addColorStop(0.5, PALETTE.void);
  grad.addColorStop(1, '#0a0618');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (const n of field.nebulae) {
    const nx = n.x * w;
    const ny = n.y * h;
    const nr = n.r * Math.max(w, h);
    const rg = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
  }

  // Faint arena grid so motion and distance read at a glance.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += 80) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  for (let layer = 0; layer < field.layers.length; layer++) {
    for (const s of field.layers[layer]) {
      const tw = 0.55 + 0.45 * Math.sin(time * s.speed + s.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = layer === 2 ? '#cfe8ff' : '#8fb4e8';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
  }
  ctx.globalAlpha = 1;
}
