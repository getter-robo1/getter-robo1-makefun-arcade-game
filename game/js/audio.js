// Ember Watch — synthesized sound. WebAudio oscillators only, no audio
// files, so the game stays fully offline. Created lazily on the first
// user gesture (browsers block audio before interaction).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}

function blip(freqStart, freqEnd, durationMs, type, gain) {
  if (muted || !ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + durationMs / 1000);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

/** Ember burst fired. */
export function playBurst() {
  blip(520, 140, 160, 'triangle', 0.16);
}
/** A wisp burned. Higher pitch when the combo climbs. */
export function playBurn(combo) {
  blip(300 + combo * 60, 900 + combo * 80, 120, 'sine', 0.14);
}
/** Golden firefly caught. */
export function playCatch() {
  blip(880, 1320, 110, 'sine', 0.12);
  blip(1320, 1760, 90, 'sine', 0.07);
}
/** A wisp reached the lantern: a flame is lost. */
export function playHit() {
  blip(220, 55, 320, 'sawtooth', 0.2);
}
/** New wave announced. */
export function playWave() {
  blip(392, 392, 90, 'square', 0.07);
  setTimeout(() => blip(523, 523, 110, 'square', 0.07), 110);
}
/** Game over. */
export function playGameOver() {
  blip(330, 110, 500, 'triangle', 0.16);
  setTimeout(() => blip(220, 82, 600, 'triangle', 0.14), 180);
}
