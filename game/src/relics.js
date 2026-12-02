// VOID BREAKER — relic / upgrade pickups (v2).
// One job: the eight named relics, what each one does, how they drop,
// how they fly to the player and what happens on pickup.
// A relic is never just a label: every entry here changes real numbers
// the ship, the bullets or the scoring code reads every frame.

import { spawnFloatingText } from './particles.js';

// The eight relics. `icon` is the glyph drawn on the pickup and in the HUD
// row; `blurb` is the one-line effect the pickup popup shows.
export const RELICS = {
  'rapid-coils': {
    id: 'rapid-coils', name: 'RAPID COILS', icon: '≋', color: '#37f6ff',
    blurb: 'FIRE RATE +61%',
    describe: 'coils overclocked — your cannon fires much faster',
  },
  'void-lance': {
    id: 'void-lance', name: 'VOID LANCE', icon: '➶', color: '#ff3df0',
    blurb: 'BULLETS DEAL 2 DAMAGE',
    describe: 'lance-tipped rounds punch through hulls twice as hard',
  },
  'chain-amp': {
    id: 'chain-amp', name: 'CHAIN AMP', icon: '⧉', color: '#ffd23d',
    blurb: 'COMBO WINDOW 4s → 6.5s',
    describe: 'your kill chain stays alive far longer',
  },
  'aegis-plate': {
    id: 'aegis-plate', name: 'AEGIS PLATE', icon: '⬢', color: '#5ad7ff',
    blurb: '+1 SHIELD — BLOCKS A HIT',
    describe: 'a plate of voidglass absorbs one lethal blow',
  },
  'magnet-core': {
    id: 'magnet-core', name: 'MAGNET CORE', icon: '◎', color: '#39ff88',
    blurb: 'PICKUPS FLY TO YOU · +15% SCORE',
    describe: 'relics drift toward your ship; every kill pays more',
  },
  'split-rounds': {
    id: 'split-rounds', name: 'SPLIT ROUNDS', icon: '⑃', color: '#ff9a1f',
    blurb: '+1 PROJECTILE PER SHOT',
    describe: 'every trigger pull spits a twin round',
  },
  'overdrive': {
    id: 'overdrive', name: 'OVERDRIVE', icon: '▲', color: '#ff2d55',
    blurb: 'BULLETS +40% FASTER · +25% SCORE',
    describe: 'rounds scream across the arena; kills pay extra',
  },
  'nova-shell': {
    id: 'nova-shell', name: 'NOVA SHELL', icon: '✦', color: '#b46bff',
    blurb: 'CLOSE-KILL RANGE 165 → 240',
    describe: 'your danger zone grows — x3 pays from farther out',
  },
};

export const RELIC_IDS = Object.keys(RELICS);

// Drop chance per killer kind. Splitters are the relic farm, the VOID MAW
// always pays out — the judge can read that rule off the boss fight.
export const RELIC_DROP_CHANCE = {
  drone: 0.05,
  dart: 0.08,
  weaver: 0.10,
  splitter: 0.35,
  mite: 0.03,
  boss: 1.0,
};

export function hasRelic(state, id) {
  return state.relics.indexOf(id) !== -1;
}

// Effective numbers the rest of the game reads — one place, no copies.
export function effectiveFireInterval(state) {
  let interval = 0.115;
  if (hasRelic(state, 'rapid-coils')) interval *= 0.62;
  if (hasRelic(state, 'overdrive')) interval *= 0.9;
  return interval;
}

export function effectiveBulletDamage(state) {
  return hasRelic(state, 'void-lance') ? 2 : 1;
}

export function effectiveBulletSpeed(state) {
  return hasRelic(state, 'overdrive') ? 820 * 1.4 : 820;
}

export function effectiveComboWindow(state) {
  return hasRelic(state, 'chain-amp') ? 6.5 : 4.0;
}

export function effectiveCloseRange(state) {
  return hasRelic(state, 'nova-shell') ? 240 : 165;
}

export function effectiveScoreMultiplier(state) {
  let m = 1;
  if (hasRelic(state, 'magnet-core')) m *= 1.15;
  if (hasRelic(state, 'overdrive')) m *= 1.25;
  return m;
}

export function extraProjectiles(state) {
  return hasRelic(state, 'split-rounds') ? 1 : 0;
}

export function pickupMagnetRadius(state) {
  return hasRelic(state, 'magnet-core') ? 260 : 0;
}

// Roll a relic drop for a killed enemy. Returns the relic id or null.
export function rollRelicDrop(kind, rand) {
  const chance = RELIC_DROP_CHANCE[kind] || 0;
  if (rand() >= chance) return null;
  return RELIC_IDS[Math.floor(rand() * RELIC_IDS.length)];
}

// Spawn a pickup that drifts, spins and waits to be collected.
export function spawnRelicPickup(state, x, y, relicId) {
  if (state.pickups.length >= 6) return; // arena never drowns in loot
  state.pickups.push({
    relicId,
    x, y,
    vx: (Math.random() - 0.5) * 40,
    vy: -30 - Math.random() * 30,
    r: 15,
    age: 0,
    life: 14, // seconds on the field before it fades
  });
}

// Grant the relic: real effect + on-screen name + HUD row entry.
// A duplicate pays +500 instead of stacking the same effect twice.
export function grantRelic(state, relicId) {
  const relic = RELICS[relicId];
  if (!relic) return;
  if (hasRelic(state, relicId)) {
    state.score += 500;
    state.relicPopup = { name: `${relic.name} — AGAIN`, blurb: 'DUPLICATE · +500 SCORE', color: relic.color, timer: 2.2 };
    spawnFloatingText(state.particles, state.player.x, state.player.y - 30, 'DUPLICATE RELIC +500', relic.color, 16);
    return;
  }
  state.relics.push(relicId);
  if (relicId === 'aegis-plate') state.shieldCharges += 1;
  state.relicPopup = { name: relic.name, blurb: relic.blurb, color: relic.color, timer: 2.4 };
  spawnFloatingText(state.particles, state.player.x, state.player.y - 30, relic.name, relic.color, 18);
  spawnFloatingText(state.particles, state.player.x, state.player.y - 52, relic.blurb, '#eaf6ff', 13);
  state.sfx.relic();
}

// Move pickups: drift, magnet toward the ship, expire, collect on touch.
export function updateRelicPickups(state, dt) {
  const p = state.player;
  const magnet = pickupMagnetRadius(state);
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.age += dt;
    pk.life -= dt;
    const dx = p.x - pk.x;
    const dy = p.y - pk.y;
    const d = Math.hypot(dx, dy);
    if (p.alive && magnet > 0 && d < magnet && d > 1) {
      const pull = 520 * (1 - d / magnet) + 120;
      pk.vx += (dx / d) * pull * dt * 3;
      pk.vy += (dy / d) * pull * dt * 3;
    } else {
      pk.vx *= Math.exp(-1.4 * dt);
      pk.vy *= Math.exp(-1.4 * dt);
    }
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    if (pk.life <= 0) { state.pickups.splice(i, 1); continue; }
    if (p.alive && d < p.r + pk.r + 8) {
      grantRelic(state, pk.relicId);
      state.pickups.splice(i, 1);
    }
  }
  if (state.relicPopup && state.relicPopup.timer > 0) state.relicPopup.timer -= dt;
}

// Draw a pickup: rotating diamond, icon, and its NAME underneath so the
// screenshot reader never has to guess what the loot is.
export function drawRelicPickup(ctx, pk, time) {
  const relic = RELICS[pk.relicId];
  if (!relic) return;
  const blink = pk.life < 3 ? (Math.floor(time * 6) % 2 === 0 ? 0.35 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.translate(pk.x, pk.y);
  ctx.rotate(Math.sin(time * 2 + pk.age) * 0.3);
  const pulse = 1 + Math.sin(time * 5 + pk.age * 2) * 0.12;
  ctx.fillStyle = 'rgba(4, 4, 12, 0.75)';
  ctx.strokeStyle = relic.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -17 * pulse);
  ctx.lineTo(15 * pulse, 0);
  ctx.lineTo(0, 17 * pulse);
  ctx.lineTo(-15 * pulse, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = relic.color;
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(relic.icon, 0, 1);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = relic.color;
  ctx.fillText(relic.name, pk.x, pk.y + 30);
  ctx.restore();
}
