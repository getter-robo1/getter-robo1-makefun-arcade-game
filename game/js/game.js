// Ember Watch — game state and the update loop. Owns the phases
// (title → playing → paused → gameover), scoring, lives, combos and
// restart. Rendering lives in render.js; spawning in waves.js.

import {
  FIELD_WIDTH, FIELD_HEIGHT, LANTERN_X, LANTERN_Y, LANTERN_RADIUS,
  DANGER_RADIUS, GUARDIAN_RADIUS, GUARDIAN_SPEED, BURST_RADIUS,
  BURST_COOLDOWN_MS, BURST_MAX_CHARGES, BURST_CHARGE_REGEN_S, MAX_FLAMES,
  SCORE_WISP_FAR, SCORE_WISP_NEAR, SCORE_FIREFLY, SCORE_FIREFLY_RISKY,
  SCORE_WAVE_CLEAR, COMBO_MAX,
} from './config.js';
import {
  makeFirefly, updateFirefly, updateWisp, makeBurst, makeParticles,
  updateParticles,
} from './entities.js';
import { createWaveDirector, updateWaveDirector } from './waves.js';
import * as audio from './audio.js';

export function createGame() {
  return {
    phase: 'title', // title | playing | paused | gameover
    score: 0,
    best: 0,
    flames: MAX_FLAMES,
    combo: 1,
    comboTimer: 0,
    wave: 1,
    bannerTimer: 0,
    wispsBurned: 0,
    firefliesCaught: 0,
    deathReason: '',
    deathFlash: 0,
    time: 0,
    guardian: { x: FIELD_WIDTH / 2, y: FIELD_HEIGHT - 120, charges: BURST_MAX_CHARGES },
    burstCooldown: 0,
    chargeRegenTimer: 0,
    fireflyTimer: 2.5,
    wisps: [],
    fireflies: [],
    bursts: [],
    particles: [],
    floatingTexts: [],
    director: createWaveDirector(),
  };
}

export function startGame(game) {
  const best = game.best;
  const fresh = createGame();
  fresh.best = best;
  fresh.phase = 'playing';
  fresh.bannerTimer = 2.2;
  Object.assign(game, fresh);
  audio.ensureAudio();
  audio.playWave();
}

function addFloatingText(game, x, y, text, color, size) {
  game.floatingTexts.push({ x, y, text, color, size: size || 18, age: 0, life: 0.9 });
}

function distanceToLantern(x, y) {
  return Math.hypot(x - LANTERN_X, y - LANTERN_Y);
}

function fireBurst(game) {
  if (game.guardian.charges <= 0 || game.burstCooldown > 0) return;
  game.guardian.charges--;
  game.burstCooldown = BURST_COOLDOWN_MS / 1000;
  const { x, y } = game.guardian;
  game.bursts.push(makeBurst(x, y));
  audio.playBurst();
  let burned = 0;
  for (const wisp of game.wisps) {
    if (wisp.dead) continue;
    const d = Math.hypot(wisp.x - x, wisp.y - y);
    if (d <= BURST_RADIUS + wisp.radius) {
      wisp.dead = true;
      burned++;
      const near = distanceToLantern(wisp.x, wisp.y) <= DANGER_RADIUS;
      const base = near ? SCORE_WISP_NEAR : SCORE_WISP_FAR;
      const gained = base * game.combo;
      game.score += gained;
      game.wispsBurned++;
      game.particles.push(...makeParticles(wisp.x, wisp.y, near ? '#ffd94d' : '#b9a5ff', 10));
      addFloatingText(game, wisp.x, wisp.y - 10, `+${gained}`, near ? '#ffd94d' : '#d9ccff', near ? 22 : 17);
      if (near) {
        game.combo = Math.min(COMBO_MAX, game.combo + 1);
        game.comboTimer = 4;
      }
      if (wisp.kind === 'split') {
        // A splitter bursts into two fast drifters.
        for (let i = 0; i < 2; i++) {
          const angle = Math.random() * Math.PI * 2;
          game.wisps.push({
            id: 100000 + Math.floor(Math.random() * 899999),
            kind: 'drift',
            x: wisp.x + Math.cos(angle) * 18,
            y: wisp.y + Math.sin(angle) * 18,
            speed: wisp.speed * 1.5,
            radius: 11,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 2,
            dartTimer: 0,
            darting: false,
            dead: false,
          });
        }
      }
    }
  }
  if (burned > 0) audio.playBurn(game.combo);
}

function loseFlame(game, wisp) {
  game.flames--;
  game.combo = 1;
  game.comboTimer = 0;
  game.deathReason = 'A wisp snuffed the lantern!';
  game.deathFlash = 2.2;
  game.particles.push(...makeParticles(LANTERN_X, LANTERN_Y, '#ff6b6b', 22));
  audio.playHit();
  if (game.flames <= 0) {
    game.phase = 'gameover';
    if (game.score > game.best) game.best = game.score;
    audio.playGameOver();
  }
}

function updatePlaying(game, input, dt) {
  game.time += dt;
  const g = game.guardian;

  // Move: mouse is 1:1, keys nudge at a fixed speed.
  if (input.pointerInside) {
    g.x = input.pointerX;
    g.y = input.pointerY;
  }
  let kx = 0;
  let ky = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) kx -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) kx += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) ky -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) ky += 1;
  if (kx || ky) {
    const len = Math.hypot(kx, ky);
    g.x += (kx / len) * GUARDIAN_SPEED * dt;
    g.y += (ky / len) * GUARDIAN_SPEED * dt;
    input.pointerInside = false; // keys take over until the mouse moves again
  }
  g.x = Math.max(GUARDIAN_RADIUS, Math.min(FIELD_WIDTH - GUARDIAN_RADIUS, g.x));
  g.y = Math.max(GUARDIAN_RADIUS + 70, Math.min(FIELD_HEIGHT - GUARDIAN_RADIUS, g.y));

  if (game.burstCooldown > 0) game.burstCooldown -= dt;
  // Spent burst charges slowly regenerate (see config.js): the player
  // is never left defenceless while waiting for a firefly.
  game.chargeRegenTimer += dt;
  if (game.chargeRegenTimer >= BURST_CHARGE_REGEN_S) {
    game.chargeRegenTimer = 0;
    if (game.guardian.charges < BURST_MAX_CHARGES) game.guardian.charges++;
  }
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 1;
  }
  if (game.deathFlash > 0) game.deathFlash -= dt;
  if (game.bannerTimer > 0) game.bannerTimer -= dt;

  // Fire a burst on click or Space.
  if (input.consumePress('Pointer') || input.consumePress('Space')) {
    fireBurst(game);
  }

  // Wave director: spawn wisps, announce the next wave, pay the clear bonus.
  const event = updateWaveDirector(game.director, dt, game.wisps.length === 0);
  if (event) {
    if (event.type === 'spawn') game.wisps.push(event.wisp);
    if (event.type === 'wave') {
      game.wave = event.wave;
      game.bannerTimer = 2.2;
      audio.playWave();
    }
    if (event.type === 'cleared') {
      const bonus = SCORE_WAVE_CLEAR * game.wave;
      game.score += bonus;
      addFloatingText(game, FIELD_WIDTH / 2, FIELD_HEIGHT / 2 - 90, `WAVE CLEAR +${bonus}`, '#ffe066', 24);
      audio.playWave();
    }
  }

  // Wisps drift toward the lantern; one that arrives costs a flame.
  for (const wisp of game.wisps) {
    if (wisp.dead) continue;
    updateWisp(wisp, dt, game.time);
    if (distanceToLantern(wisp.x, wisp.y) <= LANTERN_RADIUS + wisp.radius * 0.6) {
      wisp.dead = true;
      game.particles.push(...makeParticles(wisp.x, wisp.y, '#7b5cff', 14));
      loseFlame(game, wisp);
      if (game.phase !== 'playing') break;
    }
  }
  game.wisps = game.wisps.filter((w) => !w.dead);

  // Golden fireflies drift across; touching one scores and recharges a burst.
  game.fireflyTimer -= dt;
  if (game.fireflyTimer <= 0) {
    game.fireflyTimer = 4 + Math.random() * 3;
    game.fireflies.push(makeFirefly());
  }
  for (const fly of game.fireflies) {
    if (fly.dead) continue;
    updateFirefly(fly, dt, game.time);
    const d = Math.hypot(fly.x - g.x, fly.y - g.y);
    if (d <= GUARDIAN_RADIUS + fly.radius + 6) {
      fly.dead = true;
      const nearWisp = game.wisps.some(
        (w) => !w.dead && Math.hypot(w.x - fly.x, w.y - fly.y) < 120,
      );
      const gained = nearWisp ? SCORE_FIREFLY_RISKY : SCORE_FIREFLY;
      game.score += gained;
      game.firefliesCaught++;
      if (game.guardian.charges < BURST_MAX_CHARGES) game.guardian.charges++;
      game.particles.push(...makeParticles(fly.x, fly.y, '#ffd94d', 8));
      addFloatingText(game, fly.x, fly.y - 12, `+${gained}`, '#ffd94d', nearWisp ? 22 : 17);
      audio.playCatch();
    }
  }
  game.fireflies = game.fireflies.filter((f) => !f.dead);

  // Bursts and particles age out.
  for (const b of game.bursts) b.age += dt;
  game.bursts = game.bursts.filter((b) => b.age < b.life);
  game.particles = updateParticles(game.particles, dt);
  for (const t of game.floatingTexts) t.age += dt;
  game.floatingTexts = game.floatingTexts.filter((t) => t.age < t.life);
}

/** One frame of the state machine. Returns nothing; mutates `game`. */
export function updateGame(game, input, dt) {
  // Global keys, available in every phase.
  if (input.consumePress('KeyM')) {
    audio.ensureAudio();
    audio.toggleMute();
  }
  if (input.consumePress('KeyR')) {
    if (game.phase === 'playing' || game.phase === 'gameover' || game.phase === 'paused') {
      startGame(game);
      return;
    }
  }
  if (game.phase === 'title') {
    game.time += dt;
    if (input.consumePress('Pointer') || input.consumePress('Enter') || input.consumePress('Space')) {
      startGame(game);
    }
    return;
  }
  if (game.phase === 'gameover') {
    game.time += dt;
    game.particles = updateParticles(game.particles, dt);
    if (input.consumePress('Pointer') || input.consumePress('Enter') || input.consumePress('Space')) {
      startGame(game);
    }
    return;
  }
  if (game.phase === 'paused') {
    if (input.consumePress('KeyP') || input.consumePress('Escape')) {
      game.phase = 'playing';
    }
    return;
  }
  // playing
  if (input.consumePress('KeyP') || input.consumePress('Escape')) {
    game.phase = 'paused';
    return;
  }
  updatePlaying(game, input, dt);
}
