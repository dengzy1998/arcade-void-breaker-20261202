// VOID BREAKER — synthesized sound effects, one job: every blip and boom.
// WebAudio oscillators + filtered noise only; no audio files, no network.
// The context is created lazily on the first user gesture (autoplay policy).

export function createSoundFX() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
      const length = Math.floor(ctx.sampleRate * 0.4);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  // Unlock audio on the first gesture the page sees.
  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  function tone(freqStart, freqEnd, duration, type, volume) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), c.currentTime + duration);
      gain.gain.setValueAtTime(volume, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + duration);
    } catch { /* audio is cosmetic; never break the game */ }
  }

  function noise(duration, volume, filterFreq) {
    if (muted) return;
    const c = ensureContext();
    if (!c || !noiseBuffer) return;
    try {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(volume, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
      src.stop(c.currentTime + duration);
    } catch { /* cosmetic */ }
  }

  return {
    shoot() { tone(920, 340, 0.07, 'square', 0.045); },
    enemyDie() { noise(0.22, 0.16, 1800); tone(320, 60, 0.18, 'sawtooth', 0.08); },
    playerDie() { noise(0.6, 0.3, 900); tone(220, 28, 0.55, 'sawtooth', 0.16); },
    closeCall() { tone(1180, 1760, 0.1, 'sine', 0.09); },
    waveClear() { tone(523, 523, 0.12, 'triangle', 0.1); setTimeout(() => tone(784, 784, 0.18, 'triangle', 0.1), 110); },
    bossAlarm() { tone(196, 196, 0.22, 'sawtooth', 0.12); setTimeout(() => tone(196, 196, 0.22, 'sawtooth', 0.12), 240); },
    relic() { tone(660, 990, 0.09, 'triangle', 0.1); setTimeout(() => tone(990, 1320, 0.14, 'triangle', 0.1), 90); },
    gameOver() { tone(392, 392, 0.25, 'triangle', 0.1); setTimeout(() => tone(311, 311, 0.3, 'triangle', 0.1), 240); setTimeout(() => tone(233, 180, 0.5, 'triangle', 0.1), 520); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
