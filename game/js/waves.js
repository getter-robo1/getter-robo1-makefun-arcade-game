// Ember Watch — wave director. Decides what spawns, when, and how hard.
// Each wave has a quota of wisps; when the quota is spent and the field
// is clear, the wave is won and the next one begins after a breather.

import { spawnIntervalMs, wispsPerWave, wispSpeed } from './config.js';
import { edgeSpawnPoint, makeWisp } from './entities.js';

/** Which kinds a wave may spawn: drifters always, darts from wave 2, splitters from wave 4. */
export function kindsForWave(wave) {
  const kinds = ['drift'];
  if (wave >= 2) kinds.push('dart');
  if (wave >= 4) kinds.push('split');
  return kinds;
}

export function createWaveDirector() {
  return {
    wave: 1,
    spawned: 0,
    quota: wispsPerWave(1),
    spawnTimer: 0.6,
    breather: 0, // seconds of calm between waves
    bannerTimer: 2.2, // "WAVE 1" banner still showing
    clearedBonusPaid: false,
  };
}

export function startWave(director, wave) {
  director.wave = wave;
  director.spawned = 0;
  director.quota = wispsPerWave(wave);
  director.spawnTimer = 0.5;
  director.breather = 0;
  director.bannerTimer = 2.2;
  director.clearedBonusPaid = false;
}

/**
 * Advance the director one frame. Returns 'spawn' with a new wisp when
 * one is due, 'cleared' when the wave is won, otherwise null.
 * `fieldClear` is true when no wisps remain on the field.
 */
export function updateWaveDirector(director, dt, fieldClear) {
  if (director.bannerTimer > 0) director.bannerTimer -= dt;
  if (director.breather > 0) {
    director.breather -= dt;
    if (director.breather <= 0) {
      startWave(director, director.wave + 1);
      return { type: 'wave', wave: director.wave };
    }
    return null;
  }
  if (director.spawned < director.quota) {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      director.spawnTimer = spawnIntervalMs(director.wave) / 1000;
      director.spawned++;
      const kinds = kindsForWave(director.wave);
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const at = edgeSpawnPoint();
      const speed = wispSpeed(director.wave) * (kind === 'dart' ? 0.85 : 1);
      return { type: 'spawn', wisp: makeWisp(kind, at.x, at.y, speed) };
    }
    return null;
  }
  if (fieldClear && !director.clearedBonusPaid) {
    director.clearedBonusPaid = true;
    director.breather = 2.4;
    return { type: 'cleared', wave: director.wave };
  }
  return null;
}
