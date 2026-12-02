// EMBER KEEP — the shadow wisps. One job: what each kind of wisp is and how
// it moves toward the flame. Drawing lives in render.js, spawning in waves.js.
import { FLAME_X, FLAME_Y, LEAK_RADIUS } from './config.js';

export const WISP_TYPES = {
  drift: { label: 'DRIFT', hp: 1, speed: 27, radius: 15, score: 10, color: '#c9b8ff' },
  dart: { label: 'DART', hp: 1, speed: 58, radius: 12, score: 15, color: '#7dffb0' },
  shroud: { label: 'SHROUD', hp: 1, speed: 23, radius: 19, score: 20, color: '#9d8cff' },
  gloom: { label: 'GLOOM', hp: 3, speed: 18, radius: 22, score: 30, color: '#7a68d8' },
  herald: { label: 'STORM HERALD', hp: 42, speed: 12, radius: 46, score: 200, color: '#ff5d7a' },
};

export function makeWisp(type, x, y, rng) {
  const def = WISP_TYPES[type];
  return {
    type,
    label: def.label,
    x,
    y,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * rng.range(0.92, 1.08),
    radius: def.radius,
    score: def.score,
    color: def.color,
    phase: rng.range(0, Math.PI * 2),
    wobble: rng.range(0.6, 1.4),
    age: 0,
    flash: 0,
    slow: 0,
    // Boss-only clocks.
    spawnTimer: 0,
    sweepTimer: 5,
    telegraph: 0,
    telegraphAngle: 0,
  };
}

// Steer a wisp at the flame. Returns true while it is still outside the flame.
export function updateWisp(w, dt, world) {
  w.age += dt;
  if (w.flash > 0) w.flash -= dt;
  const frost = world.frostUntil > world.time ? 0.5 : 1;
  const dx = FLAME_X - w.x;
  const dy = FLAME_Y - w.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  let vx = (dx / dist) * w.speed * frost;
  let vy = (dy / dist) * w.speed * frost;
  if (w.type === 'dart') {
    // Darts zigzag across their approach line so the beam must lead them.
    const perp = Math.sin(w.age * 3.1 * w.wobble + w.phase) * 46;
    vx += (-dy / dist) * perp * 0.9;
    vy += (dx / dist) * perp * 0.9;
  } else if (w.type === 'shroud') {
    const sway = Math.sin(w.age * 1.4 + w.phase) * 12;
    vx += (-dy / dist) * sway;
    vy += (dx / dist) * sway;
  }
  w.x += vx * dt;
  w.y += vy * dt;

  if (w.type === 'herald') {
    updateHerald(w, dt, world);
  }
  return dist > LEAK_RADIUS;
}

function updateHerald(boss, dt, world) {
  boss.spawnTimer -= dt;
  if (boss.spawnTimer <= 0) {
    boss.spawnTimer = 2.6;
    const minions = world.wisps.filter((w) => w.type !== 'herald').length;
    if (minions < 6) {
      const angle = world.rng.range(0, Math.PI * 2);
      const child = makeWisp(world.rng.pick(['drift', 'dart']), boss.x + Math.cos(angle) * 60, boss.y + Math.sin(angle) * 40, world.rng);
      world.wisps.push(child);
      world.spawnBurst(child.x, child.y, '#ff5d7a', 10);
    }
  }
  boss.sweepTimer -= dt;
  if (boss.sweepTimer <= 0 && boss.telegraph <= 0) {
    // Telegraph first: a red sweep arc warns before the darts come.
    boss.telegraph = 1.2;
    boss.telegraphAngle = world.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    boss.sweepTimer = 6.5;
  }
  if (boss.telegraph > 0) {
    boss.telegraph -= dt;
    if (boss.telegraph <= 0) {
      for (let i = -2; i <= 2; i += 1) {
        const a = boss.telegraphAngle + i * 0.16;
        const dart = makeWisp('dart', boss.x + Math.cos(a) * 70, boss.y + Math.sin(a) * 70, world.rng);
        dart.speed *= 1.15;
        world.wisps.push(dart);
      }
      world.addFeed('STORM HERALD sweeps the dark — five darts loose!');
    }
  }
}
