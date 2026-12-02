// EMBER KEEP — rules and state. One job: the whole game state machine and the
// scoring, lives, combo, heat and power-up rules. Drawing lives in render.js.
import {
  BEAM_HALF_ANGLE, BEAM_LENGTH, COMBO_MAX_BONUS, COMBO_WINDOW, CRATE_EVERY_SEC,
  FIRE_INTERVAL, FLAME_X, FLAME_Y, FROST_DURATION, HEAT_COOL_PER_SEC,
  HEAT_LOCKOUT_BELOW, HEAT_OVERHEAT_COOL_PER_SEC, HEAT_PER_SHOT, LIGHTHOUSE_X,
  LIGHTHOUSE_Y, PULSE_RANGE, PULSE_SPEED, SPREAD_DURATION, START_LIVES,
  VIEW_H, VIEW_W, WAVE_CLEAR_BONUS_PER_WAVE,
} from './config.js';
import { makeRng } from './random.js';
import { WISP_TYPES, makeWisp, updateWisp } from './wisps.js';
import { composeWave, waveTitle } from './waves.js';

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.state = 'title'; // title | play | over
    this.time = 0;
    this.score = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('ember-keep-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.lives = START_LIVES;
    this.wave = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.leaked = 0;
    this.heat = 0;
    this.overheated = false;
    this.beamAngle = -Math.PI / 2;
    this.beamSweep = 0;
    this.fireTimer = 0;
    this.wisps = [];
    this.pulses = [];
    this.particles = [];
    this.crates = [];
    this.feed = [];
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '#ff4d5e';
    this.spawnQueue = [];
    this.waveStartRemaining = 1;
    this.waveTimer = 0;
    this.waveActive = false;
    this.betweenWaves = 0;
    this.crateTimer = CRATE_EVERY_SEC;
    this.spreadUntil = 0;
    this.frostUntil = 0;
    this.aegis = false;
    this.causeOfDeath = '';
    this.ambientSeed = makeRng(seed + 77);
    this.ambientWisps = [];
    for (let i = 0; i < 5; i += 1) {
      const w = makeWisp(this.ambientSeed.pick(['drift', 'dart', 'shroud']), this.ambientSeed.range(80, VIEW_W - 80), this.ambientSeed.range(60, 300), this.ambientSeed);
      this.ambientWisps.push(w);
    }
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem('ember-keep-best', String(this.best));
      } catch {
        // A blocked store never breaks play.
      }
    }
  }

  startGame() {
    this.state = 'play';
    this.time = 0;
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.leaked = 0;
    this.heat = 0;
    this.overheated = false;
    this.beamAngle = -Math.PI / 2;
    this.wisps = [];
    this.pulses = [];
    this.particles = [];
    this.crates = [];
    this.feed = [];
    this.shake = 0;
    this.flash = 0;
    this.spreadUntil = 0;
    this.frostUntil = 0;
    this.aegis = false;
    this.causeOfDeath = '';
    this.crateTimer = CRATE_EVERY_SEC;
    this.beginWave(1);
    this.addFeed('Keep the light. Burn them before they reach the flame.');
  }

  beginWave(n) {
    this.wave = n;
    const { entries, isBoss } = composeWave(n, this.rng);
    this.spawnQueue = entries;
    this.waveStartRemaining = this.wisps.length + entries.length;
    this.waveTimer = 0;
    this.waveActive = true;
    this.betweenWaves = 0;
    this.banner = waveTitle(n, isBoss);
    this.bannerTimer = 2.6;
    if (isBoss) this.sound?.boss();
    else this.sound?.waveStart();
  }

  addFeed(text) {
    this.feed.push({ text, t: 4.5 });
    if (this.feed.length > 3) this.feed.shift();
  }

  addScore(base, x, y) {
    // Risk pays: a kill closer to the flame is worth up to 3x, and the combo
    // multiplier grows with every kill since the last leak.
    const dist = Math.hypot(x - FLAME_X, y - FLAME_Y);
    const proximity = 1 + Math.max(0, 1 - dist / 560) * 2;
    const comboMult = 1 + (Math.min(this.combo, COMBO_MAX_BONUS) / COMBO_MAX_BONUS) * 2;
    const points = Math.round(base * proximity * comboMult);
    this.score += points;
    return points;
  }

  killWisp(w, index) {
    this.wisps.splice(index, 1);
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = COMBO_WINDOW;
    const points = this.addScore(w.score, w.x, w.y);
    this.spawnBurst(w.x, w.y, w.color, w.type === 'herald' ? 42 : 16);
    this.spawnBurst(w.x, w.y, '#ffd97a', 8);
    this.shake = Math.min(9, this.shake + (w.type === 'herald' ? 9 : 2.5));
    this.sound?.kill(this.combo);
    if (w.type === 'shroud') {
      // A shroud bursts into two drifts where it died — placed AWAY from the
      // flame, along the flame-to-parent direction, so neither child lands
      // inside the leak radius and leaks in the same frame.
      const dx = w.x - FLAME_X;
      const dy = w.y - FLAME_Y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / dist;
      const uy = dy / dist;
      for (let i = 0; i < 2; i += 1) {
        const side = i === 0 ? -1 : 1;
        const child = makeWisp('drift', w.x + ux * 26 - uy * 18 * side, w.y + uy * 26 + ux * 18 * side, this.rng);
        this.wisps.push(child);
      }
      this.addFeed('SHROUD split in two!');
      this.sound?.split();
    } else if (w.type === 'herald') {
      this.addFeed('STORM HERALD burned down! +wave bonus');
      this.score += WAVE_CLEAR_BONUS_PER_WAVE * this.wave;
    } else {
      this.addFeed(`${w.label} burned · +${points}${this.combo >= 5 ? ` · COMBO x${this.combo}` : ''}`);
    }
    return points;
  }

  leakWisp(w, index) {
    this.wisps.splice(index, 1);
    if (this.aegis) {
      this.aegis = false;
      this.addFeed('AEGIS held the flame — one leak forgiven!');
      this.spawnBurst(FLAME_X, FLAME_Y, '#7fe3ff', 26);
      this.sound?.powerup();
      return;
    }
    this.leaked += 1;
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.flash = 0.55;
    this.flashColor = '#ff4d5e';
    this.shake = 14;
    this.spawnBurst(FLAME_X, FLAME_Y, '#ff4d5e', 30);
    this.addFeed(`A ${w.label} reached the flame — one light dies!`);
    this.sound?.leak();
    if (this.lives <= 0) this.gameOver(w.label);
  }

  gameOver(lastLeakLabel) {
    this.state = 'over';
    this.causeOfDeath = lastLeakLabel
      ? `The last light died to a ${lastLeakLabel} that slipped through the dark.`
      : 'The light has gone out.';
    this.saveBest();
    this.sound?.gameOver();
  }

  firePulse() {
    const angles = [this.beamAngle];
    if (this.spreadUntil > this.time) {
      angles.push(this.beamAngle - 0.18, this.beamAngle + 0.18);
    }
    for (const a of angles) {
      this.pulses.push({
        x: FLAME_X + Math.cos(a) * 52,
        y: FLAME_Y + Math.sin(a) * 52,
        vx: Math.cos(a) * PULSE_SPEED,
        vy: Math.sin(a) * PULSE_SPEED,
        traveled: 0,
        angle: a,
      });
    }
    this.heat = Math.min(100, this.heat + HEAT_PER_SHOT * angles.length);
    if (this.heat >= 100 && !this.overheated) {
      this.overheated = true;
      this.addFeed('OVERHEAT — beam cooling');
    }
    this.sound?.shoot();
  }

  grantPowerup(kind) {
    if (kind === 'spread') {
      this.spreadUntil = this.time + SPREAD_DURATION;
      this.addFeed('EMBER CRATE — SPREAD BEAM! Three pulses per shot.');
    } else if (kind === 'frost') {
      this.frostUntil = this.time + FROST_DURATION;
      this.addFeed('EMBER CRATE — FROST TIDE! Every wisp slows down.');
    } else {
      this.aegis = true;
      this.addFeed('EMBER CRATE — AEGIS! The next leak is forgiven.');
    }
    this.sound?.powerup();
  }

  spawnBurst(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(30, 220);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        life: this.rng.range(0.35, 0.9),
        maxLife: 0.9,
        size: this.rng.range(1.5, 4.5),
        color,
        kind: 'spark',
      });
    }
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
  }

  spawnEmberAmbient(dt) {
    if (this.rng.chance(dt * 6)) {
      this.particles.push({
        x: this.rng.range(60, VIEW_W - 60),
        y: VIEW_H + 8,
        vx: this.rng.range(-8, 8),
        vy: this.rng.range(-46, -18),
        life: this.rng.range(2, 4),
        maxLife: 4,
        size: this.rng.range(1, 2.6),
        color: this.rng.pick(['#ffb347', '#ff7a2f', '#ffd97a']),
        kind: 'ember',
      });
    }
  }

  update(dt, input) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    for (const f of this.feed) f.t -= dt;
    this.feed = this.feed.filter((f) => f.t > 0);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'ember') p.vy -= 6 * dt;
      else p.vy += 60 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.spawnEmberAmbient(dt);

    if (this.state === 'title') {
      // The title screen is alive: the beam sweeps and ambient wisps drift.
      this.beamSweep += dt * 0.35;
      this.beamAngle = -Math.PI / 2 + Math.sin(this.beamSweep) * 0.9;
      for (const w of this.ambientWisps) {
        w.age += dt;
        w.y += 9 * dt;
        w.x += Math.sin(w.age * 0.8 + w.phase) * 14 * dt;
        if (w.y > 420) {
          w.y = 40;
          w.x = this.ambientSeed.range(80, VIEW_W - 80);
        }
      }
      return;
    }
    if (this.state === 'over') return;

    // --- play ---
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Aim: mouse wins when it moved; keys rotate the beam otherwise.
    const rot = input ? input.rotateDir() : 0;
    if (rot !== 0) {
      this.beamAngle += rot * 4.6 * dt;
    } else if (input) {
      const target = input.aimAngle();
      let diff = target - this.beamAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      // The beam answers in the same frame: snap most of the way at once.
      this.beamAngle += diff * Math.min(1, dt * 22);
    }
    // Never aim the beam down through the island: wrap into [-PI, PI] first
    // (keyboard rotation past -PI used to escape the clamp), then clamp.
    while (this.beamAngle > Math.PI) this.beamAngle -= Math.PI * 2;
    while (this.beamAngle < -Math.PI) this.beamAngle += Math.PI * 2;
    if (this.beamAngle > -0.12 && this.beamAngle < Math.PI + 0.12) {
      this.beamAngle = this.beamAngle > Math.PI / 2 ? Math.PI + 0.12 : -0.12;
    }

    // Firing and heat.
    const firing = input ? input.fireHeld() : false;
    this.fireTimer -= dt;
    if (firing && !this.overheated && this.fireTimer <= 0) {
      this.firePulse();
      this.fireTimer = FIRE_INTERVAL;
    }
    if (!firing || this.overheated) {
      this.heat = Math.max(0, this.heat - (this.overheated ? HEAT_OVERHEAT_COOL_PER_SEC : HEAT_COOL_PER_SEC) * dt);
      if (this.overheated && this.heat <= HEAT_LOCKOUT_BELOW) {
        this.overheated = false;
        this.addFeed('BEAM READY');
      }
    }

    // Spawning.
    if (this.waveActive) {
      this.waveTimer += dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= this.waveTimer) {
        const entry = this.spawnQueue.shift();
        this.wisps.push(makeWisp(entry.type, entry.x, entry.y, this.rng));
      }
      if (this.spawnQueue.length === 0 && this.wisps.length === 0) {
        this.waveActive = false;
        this.betweenWaves = 2.2;
        const bonus = WAVE_CLEAR_BONUS_PER_WAVE * this.wave;
        this.score += bonus;
        this.banner = `WAVE ${this.wave} CLEAR — +${bonus}`;
        this.bannerTimer = 2.2;
        this.addFeed(`Wave ${this.wave} clear! Bonus +${bonus}.`);
      }
    } else if (this.betweenWaves > 0) {
      this.betweenWaves -= dt;
      if (this.betweenWaves <= 0) this.beginWave(this.wave + 1);
    }

    // Ember crates drift across the sky; shooting one grants a power-up.
    this.crateTimer -= dt;
    if (this.crateTimer <= 0) {
      this.crateTimer = CRATE_EVERY_SEC + this.rng.range(0, 5);
      const fromLeft = this.rng.chance(0.5);
      this.crates.push({
        x: fromLeft ? -30 : VIEW_W + 30,
        y: this.rng.range(120, 260),
        vx: (fromLeft ? 1 : -1) * this.rng.range(34, 52),
        kind: this.rng.pick(['spread', 'frost', 'aegis']),
        bob: this.rng.range(0, Math.PI * 2),
        age: 0,
      });
    }
    for (const c of this.crates) {
      c.age += dt;
      c.x += c.vx * dt;
    }
    this.crates = this.crates.filter((c) => c.x > -60 && c.x < VIEW_W + 60);

    // Pulses fly and burn what they touch.
    for (let i = this.pulses.length - 1; i >= 0; i -= 1) {
      const p = this.pulses[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.traveled += PULSE_SPEED * dt;
      let dead = p.traveled > PULSE_RANGE || p.x < -20 || p.x > VIEW_W + 20 || p.y < -20 || p.y > VIEW_H + 20;
      if (!dead) {
        for (let j = this.wisps.length - 1; j >= 0; j -= 1) {
          const w = this.wisps[j];
          const d = Math.hypot(w.x - p.x, w.y - p.y);
          if (d < w.radius + 9) {
            w.hp -= 1;
            w.flash = 0.12;
            dead = true;
            if (w.hp <= 0) this.killWisp(w, j);
            break;
          }
        }
      }
      if (!dead) {
        for (let j = this.crates.length - 1; j >= 0; j -= 1) {
          const c = this.crates[j];
          if (Math.hypot(c.x - p.x, (c.y + Math.sin(c.age * 2 + c.bob) * 6) - p.y) < 26) {
            this.grantPowerup(c.kind);
            this.spawnBurst(c.x, c.y, '#ffd97a', 18);
            this.crates.splice(j, 1);
            dead = true;
            break;
          }
        }
      }
      if (dead) this.pulses.splice(i, 1);
    }

    // Wisps advance; a leak costs a flame. Stop at once if the game ended
    // mid-loop, so a second leak in the same frame can't double-fire.
    for (let j = this.wisps.length - 1; j >= 0; j -= 1) {
      if (this.state !== 'play') break;
      const w = this.wisps[j];
      const alive = updateWisp(w, dt, this);
      if (!alive) this.leakWisp(w, j);
    }
  }
}
