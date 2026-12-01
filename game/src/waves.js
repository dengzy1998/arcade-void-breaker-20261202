// VOID BREAKER — wave director: composition, spawn pacing and wave-clear.
// One job: decide what spawns, when, and what a cleared wave pays.

import { TUNING, makeSeededRandom } from './config.js';
import { makeEnemy, edgeSpawnPoint } from './enemies.js';

export function waveSize(wave) {
  return Math.min(42, 6 + wave * 3);
}

export function spawnInterval(wave) {
  return Math.max(0.34, 1.05 - wave * 0.055);
}

// Build the spawn queue for a wave. New kinds unlock as waves climb so the
// patterns stay readable: drones first, then darts, weavers, splitters.
// Every 5th wave is a VOID MAW mini-boss wave (boss + a drone trickle).
export function buildWaveQueue(wave, rand) {
  const queue = [];
  const isBossWave = wave % TUNING.bossEvery === 0;
  if (isBossWave) {
    queue.push('boss');
    const trickle = 4 + wave;
    for (let i = 0; i < trickle; i++) queue.push('drone');
    return queue;
  }
  const total = waveSize(wave);
  for (let i = 0; i < total; i++) {
    const roll = rand();
    if (wave >= 4 && roll < 0.14) queue.push('splitter');
    else if (wave >= 3 && roll < 0.36) queue.push('weaver');
    else if (wave >= 2 && roll < 0.58) queue.push('dart');
    else queue.push('drone');
  }
  return queue;
}

export function startWave(state, wave) {
  state.wave = wave;
  state.spawnQueue = buildWaveQueue(wave, makeSeededRandom(9000 + wave * 131));
  state.spawnTimer = 0.4;
  state.waveTotal = state.spawnQueue.length;
  state.waveKills = 0;
  state.banner = wave % TUNING.bossEvery === 0 ? `WAVE ${wave} — VOID MAW` : `WAVE ${wave}`;
  state.bannerTimer = 1.9;
  if (wave % TUNING.bossEvery === 0) state.sfx.bossAlarm();
}

export function updateSpawner(state, dt) {
  if (state.spawnQueue.length === 0) return;
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;
  state.spawnTimer = spawnInterval(state.wave);
  // Spawn in small clusters so the arena fills in readable bursts.
  const burst = state.wave >= 5 && Math.random() < 0.35 ? 2 : 1;
  for (let i = 0; i < burst && state.spawnQueue.length > 0; i++) {
    const kind = state.spawnQueue.shift();
    const point = edgeSpawnPoint(state, Math.random);
    state.enemies.push(makeEnemy(kind, point.x, point.y, state.wave));
  }
}

// True when the wave is fully cleared: nothing left to spawn, nothing alive.
export function waveCleared(state) {
  return state.spawnQueue.length === 0 && state.enemies.length === 0;
}
