// Ember Watch — bootstrap. Wires the canvas, the input, the game state
// and the renderers into one requestAnimationFrame loop, and honours
// the ?shot= modes the maker uses for honest screenshots of real renders.

import { FIELD_WIDTH, FIELD_HEIGHT } from './config.js';
import { createInput } from './input.js';
import { createGame, updateGame, startGame } from './game.js';
import { makeWisp, makeFirefly } from './entities.js';
import {
  drawBackground, drawDangerRing, drawLantern, drawGuardian, drawWisp,
  drawFirefly, drawBurst, drawParticles, drawFloatingTexts, drawHud,
  drawTitle, drawPaused, drawGameOver,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const game = createGame();

// Expose a tiny handle for automated playtests (read-only state).
window.__emberWatch = { game, input };

function draw() {
  drawBackground(ctx, game.time, game.flames);
  if (game.phase === 'playing' || game.phase === 'paused' || game.phase === 'gameover') {
    if (game.phase !== 'gameover') drawDangerRing(ctx, game.time);
    drawLantern(ctx, game.time, game.flames);
    for (const fly of game.fireflies) drawFirefly(ctx, fly, game.time);
    for (const wisp of game.wisps) drawWisp(ctx, wisp, game.time);
    for (const burst of game.bursts) drawBurst(ctx, burst);
    drawParticles(ctx, game.particles);
    if (game.phase !== 'gameover') drawGuardian(ctx, game.guardian, game.time);
    drawFloatingTexts(ctx, game.floatingTexts);
    drawHud(ctx, game);
  }
  if (game.phase === 'title') drawTitle(ctx, game.best);
  if (game.phase === 'paused') drawPaused(ctx);
  if (game.phase === 'gameover') drawGameOver(ctx, game);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateGame(game, input, dt);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// ---- Shot modes: the same game, posed by its own state ----
// ?shot=start → title screen. ?shot=play → mid-game, wave 3.
// ?shot=end → game over with a final score. ?seed=N fixes the layout
// so repeated runs render the same scene.
function applyShotMode() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const seed = Number(params.get('seed') || '1');
  let s = seed * 2654435761;
  const rand = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  if (shot === 'start') {
    game.phase = 'title';
    game.best = 1250;
    return;
  }
  if (shot === 'play') {
    startGame(game);
    // Two variants so the two play screenshots are genuinely different
    // scenes: seed 1 → wave 3, any other seed → wave 5, one flame left.
    const variant = seed > 1 ? 1 : 0;
    game.score = variant === 0 ? 1250 : 2310;
    game.best = game.score;
    game.wave = variant === 0 ? 3 : 5;
    game.director.wave = game.wave;
    game.combo = variant === 0 ? 3 : 5;
    game.comboTimer = 3;
    game.flames = variant === 0 ? 2 : 1;
    game.wispsBurned = variant === 0 ? 27 : 48;
    game.guardian.x = variant === 0 ? 620 : 350;
    game.guardian.y = variant === 0 ? 380 : 500;
    game.guardian.charges = 2;
    // A busy, readable field: wisps closing in, one firefly crossing.
    const spots = variant === 0 ? [
      [300, 180, 'drift'], [690, 150, 'dart'], [180, 420, 'drift'],
      [760, 470, 'split'], [430, 120, 'dart'], [560, 520, 'drift'],
      [820, 300, 'drift'], [120, 240, 'split'],
    ] : [
      [250, 140, 'dart'], [720, 110, 'split'], [140, 330, 'drift'],
      [840, 420, 'dart'], [380, 540, 'split'], [640, 560, 'drift'],
      [880, 210, 'split'], [200, 520, 'dart'], [480, 130, 'drift'],
    ];
    for (const [x, y, kind] of spots) {
      const w = makeWisp(kind, x, y, 40);
      w.wobblePhase = rand() * Math.PI * 2;
      game.wisps.push(w);
    }
    const fly = makeFirefly();
    fly.x = variant === 0 ? 350 : 620;
    fly.y = variant === 0 ? 300 : 220;
    fly.vx = 60;
    game.fireflies.push(fly);
    game.bannerTimer = 0;
    return;
  }
  if (shot === 'end') {
    startGame(game);
    game.score = 2480;
    game.best = 2480;
    game.wave = 5;
    game.wispsBurned = 61;
    game.flames = 0;
    game.phase = 'gameover';
    game.guardian.x = 480;
    game.guardian.y = 520;
  }
}

applyShotMode();
requestAnimationFrame(frame);
