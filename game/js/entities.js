// Ember Watch — the things that live on the field: shadow wisps (the
// threat), golden fireflies (the reward), ember bursts and the spark
// particles they leave behind. Pure data + movement; the game loop owns
// scoring and removal.

import { FIELD_WIDTH, FIELD_HEIGHT, LANTERN_X, LANTERN_Y, COLORS } from './config.js';

let nextId = 1;

export function makeWisp(kind, x, y, speed) {
  return {
    id: nextId++,
    kind, // 'drift' | 'dart' | 'split'
    x,
    y,
    speed,
    radius: kind === 'dart' ? 12 : 16,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 1.5 + Math.random() * 1.5,
    dartTimer: 1 + Math.random() * 2, // dart wisps lunge in bursts
    darting: false,
    dead: false,
  };
}

/** Spawn point on a random field edge, outside the play area. */
export function edgeSpawnPoint() {
  const side = Math.floor(Math.random() * 4);
  const m = 30;
  if (side === 0) return { x: -m, y: Math.random() * FIELD_HEIGHT };
  if (side === 1) return { x: FIELD_WIDTH + m, y: Math.random() * FIELD_HEIGHT };
  if (side === 2) return { x: Math.random() * FIELD_WIDTH, y: -m };
  return { x: Math.random() * FIELD_WIDTH, y: FIELD_HEIGHT + m };
}

export function updateWisp(wisp, dt, time) {
  const dx = LANTERN_X - wisp.x;
  const dy = LANTERN_Y - wisp.y;
  const dist = Math.hypot(dx, dy) || 1;
  let vx = (dx / dist) * wisp.speed;
  let vy = (dy / dist) * wisp.speed;
  // Sideways wobble so paths stay readable but never straight lines.
  const wob = Math.sin(time * wisp.wobbleSpeed + wisp.wobblePhase) * 26;
  vx += (-dy / dist) * wob;
  vy += (dx / dist) * wob;
  if (wisp.kind === 'dart') {
    wisp.dartTimer -= dt;
    if (wisp.dartTimer <= 0) {
      wisp.darting = !wisp.darting;
      wisp.dartTimer = wisp.darting ? 0.45 : 1.4 + Math.random();
    }
    if (wisp.darting) {
      vx *= 2.6;
      vy *= 2.6;
    }
  }
  wisp.x += vx * dt;
  wisp.y += vy * dt;
}

export function makeFirefly() {
  const fromLeft = Math.random() < 0.5;
  return {
    id: nextId++,
    x: fromLeft ? -20 : FIELD_WIDTH + 20,
    y: 60 + Math.random() * (FIELD_HEIGHT - 120),
    vx: (fromLeft ? 1 : -1) * (55 + Math.random() * 45),
    radius: 10,
    bobPhase: Math.random() * Math.PI * 2,
    life: 9, // seconds before it drifts off and fades
    dead: false,
  };
}

export function updateFirefly(fly, dt, time) {
  fly.x += fly.vx * dt;
  fly.y += Math.sin(time * 2.2 + fly.bobPhase) * 18 * dt;
  fly.life -= dt;
  if (fly.life <= 0 || fly.x < -40 || fly.x > FIELD_WIDTH + 40) fly.dead = true;
}

export function makeBurst(x, y) {
  return { x, y, age: 0, life: 0.28, maxRadius: 110 };
}

export function makeParticles(x, y, color, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 160;
    out.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: 0.35 + Math.random() * 0.4,
      size: 2 + Math.random() * 3,
      color,
    });
  }
  return out;
}

export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.age += dt;
  }
  return particles.filter((p) => p.age < p.life);
}

export function wispColor(wisp) {
  if (wisp.kind === 'dart') return COLORS.wispDart;
  if (wisp.kind === 'split') return COLORS.wispSplit;
  return COLORS.wisp;
}
