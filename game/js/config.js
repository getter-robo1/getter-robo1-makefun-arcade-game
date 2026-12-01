// Ember Watch — tuning constants. One place for every number that shapes
// how the game feels: field size, speeds, spawn rates, scoring, colours.

export const FIELD_WIDTH = 960;
export const FIELD_HEIGHT = 640;

export const LANTERN_X = FIELD_WIDTH / 2;
export const LANTERN_Y = FIELD_HEIGHT / 2 + 20;
export const LANTERN_RADIUS = 34;

// Wisps that cross this ring around the lantern are in the danger zone:
// burning one there pays double and builds the combo.
export const DANGER_RADIUS = 150;

export const GUARDIAN_RADIUS = 14;
export const GUARDIAN_SPEED = 460; // px per second on keyboard

export const BURST_RADIUS = 110;
export const BURST_COOLDOWN_MS = 420;
export const BURST_MAX_CHARGES = 3;
// A spent burst charge slowly comes back on its own: one every 3 s.
// Fireflies still recharge instantly, so chasing them stays valuable —
// but a player is never left defenceless while waiting for one.
export const BURST_CHARGE_REGEN_S = 3.0;

export const MAX_FLAMES = 3; // lives

export const SCORE_WISP_FAR = 100;
export const SCORE_WISP_NEAR = 200; // inside the danger ring
export const SCORE_FIREFLY = 50;
export const SCORE_FIREFLY_RISKY = 150; // firefly caught next to a wisp
export const SCORE_WAVE_CLEAR = 250;

export const COMBO_MAX = 5; // multiplier caps at x5

// Wave director: base spawn interval shrinks as waves climb.
export function spawnIntervalMs(wave) {
  return Math.max(420, 1700 - wave * 110);
}
export function wispsPerWave(wave) {
  return 4 + wave * 3;
}
export function wispSpeed(wave) {
  return 34 + wave * 5;
}

export const COLORS = {
  night: '#0b1026',
  nightEdge: '#05070f',
  meadow: '#12233a',
  lanternGlow: '#ffb347',
  lanternCore: '#fff3c4',
  guardian: '#ffe066',
  guardianRing: '#fff8d6',
  wisp: '#7b5cff',
  wispCore: '#c9b8ff',
  wispDart: '#ff5c8a',
  wispSplit: '#5ce1ff',
  firefly: '#ffd94d',
  fireflyGlow: '#fff2a8',
  dangerRing: 'rgba(255, 92, 92, 0.55)',
  hudText: '#fff8e7',
  hudDim: '#b9c4e8',
  banner: '#ffe066',
};
