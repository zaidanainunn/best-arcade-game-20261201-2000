// EMBER KEEP — wave composition. One job: given a wave number, decide which
// wisps arrive, in what order, and what the banner calls the wave. Pure and
// seeded, so the same wave number always builds the same wave.
import { VIEW_W, VIEW_H } from './config.js';

const WAVE_NAMES = {
  drift: 'DRIFT TIDE',
  dart: 'DART SWARM',
  shroud: 'SHROUD MIST',
  gloom: 'GLOOM WALL',
  mixed: 'EMBER STORM',
  herald: 'STORM HERALD',
};

// A spawn entry: { type, at (seconds into the wave), x, y }.
export function composeWave(wave, rng) {
  const entries = [];
  const isBoss = wave % 5 === 0;
  const count = 6 + wave * 3;
  let t = 0.4;
  const interval = Math.max(0.42, 0.95 - wave * 0.05);
  for (let i = 0; i < count; i += 1) {
    t += rng.range(interval * 0.6, interval * 1.3);
    entries.push({ type: pickType(wave, i, count, rng), at: t, ...spawnPoint(rng) });
  }
  if (isBoss) {
    entries.push({ type: 'herald', at: 2.0, x: VIEW_W / 2, y: 110 });
    // The boss must arrive at 2.0 s, not after every minion: the spawn loop
    // only checks the head of the queue, so entries must be sorted by `at`.
    entries.sort((a, b) => a.at - b.at);
  }
  return { entries, isBoss };
}

function pickType(wave, i, count, rng) {
  const roll = rng.next();
  if (wave >= 4 && roll < 0.14) return 'gloom';
  if (wave >= 3 && roll < 0.34) return 'shroud';
  if (wave >= 2 && roll < 0.58) return 'dart';
  if (i === count - 1 && wave >= 2 && rng.chance(0.5)) return 'dart';
  return 'drift';
}

export function spawnPoint(rng) {
  // Wisps arrive from the dark: the top edge and both sides, never from below
  // the island, so the player always sees them coming.
  const side = rng.next();
  if (side < 0.55) return { x: rng.range(60, VIEW_W - 60), y: rng.range(-30, 30) };
  if (side < 0.78) return { x: rng.range(-30, 10), y: rng.range(60, VIEW_H * 0.55) };
  return { x: rng.range(VIEW_W - 10, VIEW_W + 30), y: rng.range(60, VIEW_H * 0.55) };
}

export function waveTitle(wave, isBoss) {
  if (isBoss) return `WAVE ${wave} — STORM HERALD`;
  const key = wave % 5 === 2 ? 'dart' : wave % 5 === 3 ? 'shroud' : wave % 5 === 4 ? 'gloom' : wave % 5 === 1 ? 'drift' : 'mixed';
  return `WAVE ${wave} — ${WAVE_NAMES[key]}`;
}
