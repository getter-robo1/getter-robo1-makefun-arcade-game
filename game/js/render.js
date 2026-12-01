// Ember Watch — all canvas drawing: the night meadow, the lantern, the
// guardian, wisps, fireflies, particles, the HUD and the title / pause /
// game-over overlays. Drawing only; no game logic lives here.

import {
  FIELD_WIDTH, FIELD_HEIGHT, LANTERN_X, LANTERN_Y, LANTERN_RADIUS,
  DANGER_RADIUS, COLORS, MAX_FLAMES,
} from './config.js';
import { wispColor } from './entities.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, time, flamesLeft) {
  const g = ctx.createRadialGradient(
    LANTERN_X, LANTERN_Y, 60,
    LANTERN_X, LANTERN_Y, 620,
  );
  g.addColorStop(0, '#1b2a4d');
  g.addColorStop(0.55, COLORS.night);
  g.addColorStop(1, COLORS.nightEdge);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // Faint stars, twinkling.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 46; i++) {
    const sx = (i * 173.3) % FIELD_WIDTH;
    const sy = (i * 97.7) % FIELD_HEIGHT;
    const tw = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.7 + i * 2.3));
    ctx.globalAlpha = tw;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Grass tufts at the bottom, darker as flames are lost.
  ctx.strokeStyle = `rgba(46, 90, 60, ${0.25 + flamesLeft * 0.12})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const gx = (i * 37.7 + 11) % FIELD_WIDTH;
    const gy = FIELD_HEIGHT - 6 - ((i * 13) % 14);
    ctx.beginPath();
    ctx.moveTo(gx, gy + 8);
    ctx.lineTo(gx + 3, gy - 6);
    ctx.moveTo(gx + 6, gy + 8);
    ctx.lineTo(gx + 9, gy - 4);
    ctx.stroke();
  }
}

export function drawDangerRing(ctx, time) {
  const pulse = 0.10 + 0.05 * Math.sin(time * 3);
  ctx.strokeStyle = COLORS.dangerRing;
  ctx.globalAlpha = pulse + 0.25;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(LANTERN_X, LANTERN_Y, DANGER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,92,92,0.85)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DANGER RING — BURN WISPS HERE FOR x2', LANTERN_X, LANTERN_Y + DANGER_RADIUS + 18);
}

export function drawLantern(ctx, time, flamesLeft) {
  // Warm glow, dimmer with fewer flames.
  const glow = 90 + flamesLeft * 55 + Math.sin(time * 5) * 6;
  const rg = ctx.createRadialGradient(LANTERN_X, LANTERN_Y, 10, LANTERN_X, LANTERN_Y, glow * 2.1);
  rg.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  rg.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(LANTERN_X, LANTERN_Y, glow * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Post and cap.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(LANTERN_X - 4, LANTERN_Y + LANTERN_RADIUS - 4, 8, 44);
  ctx.fillStyle = '#8a6d4b';
  ctx.beginPath();
  ctx.moveTo(LANTERN_X - LANTERN_RADIUS - 6, LANTERN_Y - LANTERN_RADIUS + 8);
  ctx.lineTo(LANTERN_X + LANTERN_RADIUS + 6, LANTERN_Y - LANTERN_RADIUS + 8);
  ctx.lineTo(LANTERN_X + LANTERN_RADIUS - 8, LANTERN_Y - LANTERN_RADIUS - 12);
  ctx.lineTo(LANTERN_X - LANTERN_RADIUS + 8, LANTERN_Y - LANTERN_RADIUS - 12);
  ctx.closePath();
  ctx.fill();

  // Glass body with the flame inside; flame height tracks flames left.
  ctx.fillStyle = 'rgba(255, 243, 196, 0.22)';
  roundRect(ctx, LANTERN_X - LANTERN_RADIUS, LANTERN_Y - LANTERN_RADIUS, LANTERN_RADIUS * 2, LANTERN_RADIUS * 2, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 3;
  ctx.stroke();

  const flameH = 12 + flamesLeft * 10 + Math.sin(time * 9) * 2;
  const fg = ctx.createLinearGradient(0, LANTERN_Y + 14, 0, LANTERN_Y - flameH);
  fg.addColorStop(0, '#ff7b2f');
  fg.addColorStop(0.6, COLORS.lanternGlow);
  fg.addColorStop(1, COLORS.lanternCore);
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(LANTERN_X, LANTERN_Y - flameH);
  ctx.quadraticCurveTo(LANTERN_X + 13, LANTERN_Y - 2, LANTERN_X, LANTERN_Y + 14);
  ctx.quadraticCurveTo(LANTERN_X - 13, LANTERN_Y - 2, LANTERN_X, LANTERN_Y - flameH);
  ctx.fill();
}

export function drawGuardian(ctx, guardian, time) {
  const { x, y } = guardian;
  const rg = ctx.createRadialGradient(x, y, 4, x, y, 42);
  rg.addColorStop(0, 'rgba(255, 224, 102, 0.5)');
  rg.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();

  // Firefly body: glowing abdomen, dark head, wings.
  ctx.fillStyle = 'rgba(255, 248, 214, 0.85)';
  const flap = Math.sin(time * 22) * 0.5;
  ctx.beginPath();
  ctx.ellipse(x - 13, y - 6 + flap * 4, 11, 5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 13, y - 6 - flap * 4, 11, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.guardian;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2f10';
  ctx.beginPath();
  ctx.arc(x + 10, y - 3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 12, y - 5, 2, 0, Math.PI * 2);
  ctx.fill();
  // Burst charges as small dots under the guardian.
  for (let i = 0; i < guardian.charges; i++) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(x - 12 + i * 12, y + 24, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWisp(ctx, wisp, time) {
  const color = wispColor(wisp);
  const pulse = 1 + 0.12 * Math.sin(time * 6 + wisp.wobblePhase);
  const r = wisp.radius * pulse;
  const rg = ctx.createRadialGradient(wisp.x, wisp.y, 2, wisp.x, wisp.y, r * 2.4);
  rg.addColorStop(0, color);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(wisp.x, wisp.y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Ghostly body with a trailing tail.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(wisp.x, wisp.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wisp.x - r * 0.8, wisp.y);
  ctx.quadraticCurveTo(wisp.x - r * 2.2, wisp.y + 8, wisp.x - r * 3, wisp.y + 2);
  ctx.quadraticCurveTo(wisp.x - r * 2, wisp.y - 6, wisp.x - r * 0.8, wisp.y - r * 0.6);
  ctx.closePath();
  ctx.fill();
  // Angry eyes, always facing the lantern.
  const ang = Math.atan2(LANTERN_Y - wisp.y, LANTERN_X - wisp.x);
  const ex = Math.cos(ang) * 4;
  const ey = Math.sin(ang) * 4;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(wisp.x + ex - 4, wisp.y + ey - 3, 3.4, 0, Math.PI * 2);
  ctx.arc(wisp.x + ex + 4, wisp.y + ey - 3, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1030';
  ctx.beginPath();
  ctx.arc(wisp.x + ex - 4, wisp.y + ey - 3, 1.7, 0, Math.PI * 2);
  ctx.arc(wisp.x + ex + 4, wisp.y + ey - 3, 1.7, 0, Math.PI * 2);
  ctx.fill();
  if (wisp.kind === 'split') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawFirefly(ctx, fly, time) {
  const blink = 0.55 + 0.45 * Math.sin(time * 4 + fly.bobPhase);
  const rg = ctx.createRadialGradient(fly.x, fly.y, 1, fly.x, fly.y, 26);
  rg.addColorStop(0, `rgba(255, 217, 77, ${0.7 * blink})`);
  rg.addColorStop(1, 'rgba(255, 217, 77, 0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(fly.x, fly.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.fireflyGlow;
  ctx.beginPath();
  ctx.arc(fly.x, fly.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+50', fly.x, fly.y - 14);
}

export function drawBurst(ctx, burst) {
  const t = burst.age / burst.life;
  ctx.strokeStyle = `rgba(255, 179, 71, ${1 - t})`;
  ctx.lineWidth = 5 * (1 - t) + 1;
  ctx.beginPath();
  ctx.arc(burst.x, burst.y, burst.maxRadius * (0.3 + 0.7 * t), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 243, 196, ${0.5 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(burst.x, burst.y, burst.maxRadius * 0.3 * (1 - t * 0.5), 0, Math.PI * 2);
  ctx.fill();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawFloatingTexts(ctx, texts) {
  ctx.textAlign = 'center';
  for (const t of texts) {
    ctx.globalAlpha = Math.max(0, 1 - t.age / t.life);
    ctx.font = `bold ${t.size}px system-ui, sans-serif`;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y - t.age * 34);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD: score top centre, flames top-left, wave top-right ----

export function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD_WIDTH / 2, 26);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD_WIDTH / 2, 64);
  if (state.combo > 1) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, FIELD_WIDTH / 2, 92);
  }

  // Flames (lives) top-left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FLAMES', 18, 26);
  for (let i = 0; i < MAX_FLAMES; i++) {
    const fx = 30 + i * 34;
    const fy = 48;
    const lit = i < state.flames;
    const fg = ctx.createLinearGradient(0, fy + 10, 0, fy - 12);
    if (lit) {
      fg.addColorStop(0, '#ff7b2f');
      fg.addColorStop(1, COLORS.lanternCore);
    } else {
      fg.addColorStop(0, '#3a3f55');
      fg.addColorStop(1, '#20243a');
    }
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 12);
    ctx.quadraticCurveTo(fx + 9, fy, fx, fy + 10);
    ctx.quadraticCurveTo(fx - 9, fy, fx, fy - 12);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, 18, 78);

  // Wave top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD_WIDTH - 18, 26);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(state.wave), FIELD_WIDTH - 18, 64);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`${state.wispsBurned} WISPS BURNED`, FIELD_WIDTH - 18, 84);

  // Wave banner (playing only — never over the game-over screen).
  if (state.bannerTimer > 0 && state.phase === 'playing') {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, FIELD_WIDTH / 2, 190);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Keep the wisps away from the lantern!', FIELD_WIDTH / 2, 220);
    ctx.globalAlpha = 1;
  }

  // Death reason flash (playing only).
  if (state.deathFlash > 0 && state.phase === 'playing') {
    ctx.globalAlpha = Math.min(0.9, state.deathFlash);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(state.deathReason, FIELD_WIDTH / 2, FIELD_HEIGHT - 56);
    ctx.globalAlpha = 1;
  }

  // Low-flame warning.
  if (state.flames === 1 && state.phase === 'playing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('LAST FLAME — PROTECT THE LANTERN!', FIELD_WIDTH / 2, 116);
  }
}

function overlayPanel(ctx) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
}

export function drawTitle(ctx, best) {
  overlayPanel(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.lanternGlow;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBER WATCH', FIELD_WIDTH / 2, 180);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Keep the last lantern lit.', FIELD_WIDTH / 2, 222);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Move with the MOUSE or ARROW KEYS — Click or SPACE to burst.', FIELD_WIDTH / 2, 300);
  ctx.fillText('Burn wisps inside the red ring for DOUBLE points.', FIELD_WIDTH / 2, 330);
  ctx.fillText('Catch golden fireflies to recharge your burst.', FIELD_WIDTH / 2, 360);
  ctx.fillStyle = COLORS.banner;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('CLICK or press ENTER to start', FIELD_WIDTH / 2, 430);
  if (best > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, FIELD_WIDTH / 2, 480);
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('P pause · M mute · R restart', FIELD_WIDTH / 2, 560);
}

export function drawPaused(ctx) {
  overlayPanel(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD_WIDTH / 2, 300);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Press P to keep playing', FIELD_WIDTH / 2, 340);
}

export function drawGameOver(ctx, state) {
  overlayPanel(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 62px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD_WIDTH / 2, 190);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('The lantern went dark.', FIELD_WIDTH / 2, 232);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FINAL SCORE', FIELD_WIDTH / 2, 300);
  ctx.fillStyle = COLORS.banner;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD_WIDTH / 2, 372);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}  ·  ${state.wispsBurned} WISPS BURNED  ·  BEST ${state.best}`, FIELD_WIDTH / 2, 420);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('NEW BEST SCORE!', FIELD_WIDTH / 2, 458);
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to play again', FIELD_WIDTH / 2, 520);
}
