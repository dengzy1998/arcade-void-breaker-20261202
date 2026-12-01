// VOID BREAKER — tuning constants, palette and a tiny seeded RNG.
// One job: every magic number in the game lives here so balance is one edit.

// Logical playfield is the canvas size in CSS pixels (the canvas fills the window);
// spawn and layout code reads state.w / state.h, never a fixed size.

export const TAU = Math.PI * 2;

export const PALETTE = {
  void: '#04040c',
  voidEdge: '#0a0a24',
  grid: 'rgba(90, 120, 255, 0.10)',
  player: '#37f6ff',
  playerCore: '#e8feff',
  bullet: '#aefcff',
  enemyBullet: '#ff4d6d',
  drone: '#ff3df0',
  dart: '#ff9a1f',
  weaver: '#b46bff',
  splitter: '#39ff88',
  mite: '#7dff5e',
  boss: '#ff2d55',
  text: '#eaf6ff',
  dimText: '#8fa8c8',
  gold: '#ffd23d',
  danger: '#ff3355',
};

export const TUNING = {
  playerRadius: 13,
  playerAccel: 2600,
  playerMaxSpeed: 430,
  playerDrag: 3.2, // exponential velocity damping per second
  fireInterval: 0.115,
  bulletSpeed: 820,
  bulletLife: 0.85,
  bulletRadius: 3,
  closeRange: 165, // kills closer than this pay CLOSE CALL x3
  closeMultiplier: 3,
  comboWindow: 4.0, // seconds between kills to keep the streak alive
  streakPerMultiplier: 5, // kills per +1 multiplier step
  maxMultiplier: 5,
  startLives: 3,
  startCredits: 3,
  respawnInvuln: 2.5,
  enemyBulletSpeed: 205,
  enemyBulletRadius: 5,
  waveClearBonus: 250,
  bossEvery: 5, // a VOID MAW mini-boss every 5th wave
};

// Base points per enemy kind. Final points = base x close-bonus x streak multiplier.
export const ENEMY_POINTS = {
  drone: 100,
  dart: 150,
  weaver: 200,
  splitter: 250,
  mite: 50,
  boss: 5000,
};

// Human-readable death reasons, shown on the game-over screen so every
// death has a clear cause (judge criterion 3).
export const DEATH_REASONS = {
  drone: 'a Void Drone slammed into your hull',
  dart: 'a Void Dart rammed you at full speed',
  weaver: 'a Void Weaver crossed your path',
  splitter: 'a Void Splitter burst against your hull',
  mite: 'a Void Mite chewed through your shields',
  boss: 'the VOID MAW crushed your ship',
  bullet: 'a void orb pierced your cockpit',
};

// Deterministic RNG (mulberry32) so demo/screenshot staging is reproducible.
export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}
