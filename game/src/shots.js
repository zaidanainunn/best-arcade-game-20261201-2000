// EMBER KEEP — staged screenshot scenes. One job: given ?shot= and a seed,
// put the world in a fixed, readable state and advance it a fixed number of
// steps, so every screenshot is a real render of the game and reproducible.
import { FLAME_X, FLAME_Y } from './config.js';
import { makeWisp } from './wisps.js';

// A scripted pilot: aims the beam at the nearest wisp and holds fire while
// the heat allows it, so the play/boss scenes show real combat, not a pose.
function botPilot(world, steps) {
  const dt = 1 / 60;
  const input = {
    rotateDir: () => 0,
    fireHeld: () => world.heat < 82 && !world.overheated,
    aimAngle: () => {
      let best = null;
      let bestD = Infinity;
      for (const w of world.wisps) {
        const d = Math.hypot(w.x - FLAME_X, w.y - FLAME_Y);
        if (d < bestD) {
          bestD = d;
          best = w;
        }
      }
      if (!best) return -Math.PI / 2;
      return Math.atan2(best.y - FLAME_Y, best.x - FLAME_X);
    },
  };
  for (let i = 0; i < steps; i += 1) world.update(dt, input);
}

export function stageShot(world, shot, seed) {
  if (shot === 'start') {
    // Title screen: beam sweeping, ambient wisps drifting, nothing to play.
    world.state = 'title';
    world.time = 6.2;
    for (let i = 0; i < 60 * 6; i += 1) world.update(1 / 60, null);
    world.time = 6.2;
    return;
  }
  if (shot === 'play') {
    // Mid-wave chaos: wave 3 in full flight, combo high, beam firing.
    world.startGame();
    world.wave = 3;
    world.score = 2840;
    world.combo = 12;
    world.comboTimer = 3.4;
    world.time = 0;
    // Pre-place a dense field, then let the pilot fight for 7 seconds.
    const rng = world.rng;
    const kinds = ['drift', 'dart', 'dart', 'shroud', 'gloom', 'drift', 'dart', 'shroud'];
    for (let i = 0; i < kinds.length; i += 1) {
      const a = -Math.PI + (i / kinds.length) * Math.PI * 0.9;
      const d = 300 + rng.range(0, 180);
      world.wisps.push(makeWisp(kinds[i], FLAME_X + Math.cos(a) * d, FLAME_Y + Math.sin(a) * d * 0.8, rng));
    }
    world.crates.push({ x: 980, y: 170, vx: -42, kind: 'spread', bob: 0.6, age: 1.2 });
    world.beginWave(3);
    botPilot(world, 60 * 7);
    return;
  }
  if (shot === 'boss') {
    // Wave 5 boss: the Storm Herald mid-sweep-telegraph, darts fanning out.
    world.startGame();
    world.wave = 5;
    world.score = 7420;
    world.combo = 8;
    world.comboTimer = 3.0;
    const boss = makeWisp('herald', 640, 320, world.rng);
    boss.telegraph = 1.15;
    boss.telegraphAngle = -Math.PI / 2;
    boss.sweepTimer = 6.5;
    world.wisps.push(boss);
    for (let i = 0; i < 4; i += 1) {
      const a = -Math.PI * (0.15 + i * 0.18);
      world.wisps.push(makeWisp(i % 2 === 0 ? 'dart' : 'drift', 640 + Math.cos(a) * 260, 300 + i * 40, world.rng));
    }
    world.banner = 'WAVE 5 — STORM HERALD';
    world.bannerTimer = 2.4;
    world.waveActive = true;
    world.spawnQueue = [];
    botPilot(world, 60 * 2);
    // Keep the telegraph visible for the shot.
    boss.telegraph = 1.15;
    return;
  }
  if (shot === 'end') {
    // Game over: a real lost run, final score on screen.
    world.startGame();
    world.score = 12480;
    world.kills = 96;
    world.wave = 7;
    world.lives = 0;
    world.combo = 0;
    // The killer wisp lingers top-left, clear of the BEST line and CTA.
    const last = makeWisp('gloom', 150, 150, world.rng);
    world.wisps.push(last);
    world.gameOver('GLOOM');
    world.time = 1.5;
    world.flash = 0;
    return;
  }
  // Unknown shot: fall back to the title.
  world.state = 'title';
}
