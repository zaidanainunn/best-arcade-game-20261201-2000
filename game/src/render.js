// EMBER KEEP — all drawing. One job: turn a World into one 1280x720 frame:
// layered night world, lighthouse and beam, wisps, HUD, banners and screens.
import { COLORS, FLAME_X, FLAME_Y, LIGHTHOUSE_X, LIGHTHOUSE_Y, VIEW_H, VIEW_W } from './config.js';
import { mulberry32 } from './random.js';
import { WISP_TYPES } from './wisps.js';

// Stars and rocks are laid out once from a fixed seed, so every load of the
// game paints the same night sky — staged screenshots stay reproducible.
const skyRng = mulberry32(20261201);
const STARS = [];
for (let i = 0; i < 130; i += 1) {
  STARS.push({
    x: skyRng() * VIEW_W,
    y: skyRng() * 430,
    r: 0.6 + skyRng() * 1.5,
    tw: skyRng() * Math.PI * 2,
    sp: 0.4 + skyRng() * 1.2,
  });
}
const ROCKS = [];
for (let i = 0; i < 9; i += 1) {
  ROCKS.push({ x: 40 + i * 145 + skyRng() * 60, y: 640 + skyRng() * 26, r: 14 + skyRng() * 26 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function flamePath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * s);
  ctx.bezierCurveTo(x + 14 * s, y - 12 * s, x + 12 * s, y + 2 * s, x + 7 * s, y + 10 * s);
  ctx.bezierCurveTo(x + 3 * s, y + 15 * s, x - 3 * s, y + 15 * s, x - 7 * s, y + 10 * s);
  ctx.bezierCurveTo(x - 12 * s, y + 2 * s, x - 14 * s, y - 12 * s, x, y - 26 * s);
  ctx.closePath();
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawSea(ctx, world);
  drawIslandAndLight(ctx, world);
  drawBeam(ctx, world);
  drawCrates(ctx, world);
  drawWisps(ctx, world);
  drawPulses(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
  if (world.bannerTimer > 0 && world.state === 'play') drawBanner(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = world.flashColor;
    ctx.globalAlpha = Math.min(0.4, world.flash * 0.7);
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, 560);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 600);
  // Stars, twinkling on the world clock.
  for (const s of STARS) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(world.time * s.sp + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon, upper right, with a halo.
  const moonX = 1090;
  const moonY = 96;
  const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 90);
  halo.addColorStop(0, 'rgba(244, 234, 210, 0.35)');
  halo.addColorStop(1, 'rgba(244, 234, 210, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 175, 140, 0.55)';
  ctx.beginPath();
  ctx.arc(moonX - 10, moonY - 6, 7, 0, Math.PI * 2);
  ctx.arc(moonX + 12, moonY + 10, 5, 0, Math.PI * 2);
  ctx.arc(moonX + 6, moonY - 14, 4, 0, Math.PI * 2);
  ctx.fill();
  // Distant cliffs, left and right, layered silhouettes.
  ctx.fillStyle = '#0e1330';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(0, 470);
  ctx.lineTo(90, 430);
  ctx.lineTo(170, 468);
  ctx.lineTo(250, 440);
  ctx.lineTo(330, 500);
  ctx.lineTo(380, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#111737';
  ctx.beginPath();
  ctx.moveTo(VIEW_W, 560);
  ctx.lineTo(VIEW_W, 452);
  ctx.lineTo(1180, 420);
  ctx.lineTo(1100, 470);
  ctx.lineTo(1010, 438);
  ctx.lineTo(930, 500);
  ctx.lineTo(890, 560);
  ctx.closePath();
  ctx.fill();
  // A far lighthouse blinking on the right cliff, a second keeper out there.
  const blink = Math.sin(world.time * 1.4) > 0.55;
  ctx.fillStyle = '#1a2148';
  ctx.fillRect(1152, 408, 16, 46);
  if (blink) {
    ctx.fillStyle = 'rgba(255, 179, 71, 0.9)';
    ctx.beginPath();
    ctx.arc(1160, 404, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, world) {
  // The sea fills the bottom of the frame; the island sits in it.
  const g = ctx.createLinearGradient(0, 560, 0, VIEW_H);
  g.addColorStop(0, COLORS.seaGlow);
  g.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 560, VIEW_W, VIEW_H - 560);
  // Moonlight path shimmering toward the viewer.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#f4ead2';
  for (let i = 0; i < 7; i += 1) {
    const y = 580 + i * 20;
    const w = 60 + i * 26 + Math.sin(world.time * 1.3 + i) * 14;
    ctx.fillRect(1090 - w / 2, y, w, 5);
  }
  ctx.restore();
  // Animated wave lines.
  ctx.strokeStyle = 'rgba(140, 170, 255, 0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = 596 + row * 30;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.6 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Rocks poking out of the water.
  ctx.fillStyle = '#1b2347';
  for (const r of ROCKS) {
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // A bobbing buoy, red lamp blinking, far right — clear of the kill feed.
  const buoyY = 690 + Math.sin(world.time * 1.1) * 4;
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(1160, buoyY + 12);
  ctx.lineTo(1148, buoyY - 8);
  ctx.lineTo(1172, buoyY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94a35';
  ctx.fillRect(1154, buoyY - 22, 12, 14);
  if (Math.sin(world.time * 2.2) > 0.6) {
    ctx.fillStyle = '#ff6a55';
    ctx.beginPath();
    ctx.arc(1160, buoyY - 26, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // An oil barrel washed against the island's right side.
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(806, 640, 34, 44);
  ctx.fillStyle = '#57402e';
  ctx.fillRect(806, 648, 34, 4);
  ctx.fillRect(806, 668, 34, 4);
}

function drawIslandAndLight(ctx, world) {
  // Island rock under the lighthouse.
  ctx.fillStyle = '#232b52';
  ctx.beginPath();
  ctx.moveTo(430, VIEW_H);
  ctx.lineTo(470, 648);
  ctx.lineTo(520, 626);
  ctx.lineTo(600, 616);
  ctx.lineTo(680, 616);
  ctx.lineTo(760, 626);
  ctx.lineTo(810, 648);
  ctx.lineTo(850, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c3560';
  ctx.beginPath();
  ctx.moveTo(520, 626);
  ctx.lineTo(600, 616);
  ctx.lineTo(680, 616);
  ctx.lineTo(760, 626);
  ctx.lineTo(700, 636);
  ctx.lineTo(580, 636);
  ctx.closePath();
  ctx.fill();
  // Grass tufts and pebbles on the island.
  ctx.strokeStyle = '#4a6b4f';
  ctx.lineWidth = 2;
  for (const [gx, gy] of [[500, 630], [540, 622], [742, 624], [786, 632]]) {
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 9);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 5, gy - 11);
    ctx.moveTo(gx + 7, gy);
    ctx.lineTo(gx + 10, gy - 7);
    ctx.stroke();
  }
  // The lighthouse tower: stone, tapering, warm windows.
  const towerTop = 560;
  const towerBottom = 622;
  const tg = ctx.createLinearGradient(LIGHTHOUSE_X - 44, 0, LIGHTHOUSE_X + 44, 0);
  tg.addColorStop(0, '#3d4568');
  tg.addColorStop(0.5, '#565f8c');
  tg.addColorStop(1, '#333a5c');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(LIGHTHOUSE_X - 40, towerBottom);
  ctx.lineTo(LIGHTHOUSE_X - 28, towerTop);
  ctx.lineTo(LIGHTHOUSE_X + 28, towerTop);
  ctx.lineTo(LIGHTHOUSE_X + 40, towerBottom);
  ctx.closePath();
  ctx.fill();
  // Amber window slits up the tower.
  ctx.fillStyle = 'rgba(255, 179, 71, 0.85)';
  for (const wy of [578, 598]) {
    roundRect(ctx, LIGHTHOUSE_X - 5, wy, 10, 12, 3);
    ctx.fill();
  }
  // Lamp room: glass panels around the flame.
  ctx.fillStyle = '#1c2347';
  ctx.fillRect(LIGHTHOUSE_X - 34, 524, 68, 38);
  const glass = ctx.createRadialGradient(FLAME_X, FLAME_Y, 4, FLAME_X, FLAME_Y, 44);
  glass.addColorStop(0, 'rgba(255, 217, 122, 0.95)');
  glass.addColorStop(0.6, 'rgba(255, 150, 60, 0.45)');
  glass.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glass;
  ctx.fillRect(FLAME_X - 46, FLAME_Y - 46, 92, 92);
  ctx.strokeStyle = '#10142e';
  ctx.lineWidth = 3;
  ctx.strokeRect(LIGHTHOUSE_X - 34, 524, 68, 38);
  ctx.beginPath();
  ctx.moveTo(LIGHTHOUSE_X, 524);
  ctx.lineTo(LIGHTHOUSE_X, 562);
  ctx.stroke();
  // Roof cap and finial.
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(LIGHTHOUSE_X - 38, 524);
  ctx.lineTo(LIGHTHOUSE_X, 500);
  ctx.lineTo(LIGHTHOUSE_X + 38, 524);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(LIGHTHOUSE_X, 496, 4, 0, Math.PI * 2);
  ctx.fill();
  // The flame itself, flickering in the lamp room.
  const flick = 1 + Math.sin(world.time * 9) * 0.08 + Math.sin(world.time * 23) * 0.05;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ff9a3d';
  flamePath(ctx, FLAME_X, FLAME_Y + 12, 1.15 * flick);
  ctx.fill();
  ctx.fillStyle = COLORS.flameCore;
  flamePath(ctx, FLAME_X, FLAME_Y + 12, 0.62 * flick);
  ctx.fill();
  ctx.restore();
}

function drawBeam(ctx, world) {
  const angle = world.beamAngle;
  const ox = FLAME_X;
  const oy = FLAME_Y;
  const len = 560;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Wide faint halo cone.
  const halo = ctx.createRadialGradient(ox, oy, 10, ox, oy, len);
  halo.addColorStop(0, 'rgba(255, 179, 71, 0.20)');
  halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, len, angle - 0.16, angle + 0.16);
  ctx.closePath();
  ctx.fill();
  // Bright core cone.
  const core = ctx.createLinearGradient(ox, oy, ox + Math.cos(angle) * len, oy + Math.sin(angle) * len);
  core.addColorStop(0, 'rgba(255, 217, 122, 0.55)');
  core.addColorStop(0.7, 'rgba(255, 179, 71, 0.18)');
  core.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, len, angle - 0.085, angle + 0.085);
  ctx.closePath();
  ctx.fill();
  // Hot centre line.
  ctx.strokeStyle = 'rgba(255, 243, 196, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ox + Math.cos(angle) * 30, oy + Math.sin(angle) * 30);
  ctx.lineTo(ox + Math.cos(angle) * len * 0.9, oy + Math.sin(angle) * len * 0.9);
  ctx.stroke();
  ctx.restore();
  // Dust motes drifting inside the beam.
  ctx.save();
  ctx.fillStyle = 'rgba(255, 217, 122, 0.7)';
  for (let i = 0; i < 12; i += 1) {
    const d = 60 + ((i * 47 + world.time * 30) % 480);
    const spread = Math.sin(i * 2.3 + world.time * 0.7) * d * 0.07;
    const px = ox + Math.cos(angle) * d - Math.sin(angle) * spread;
    const py = oy + Math.sin(angle) * d + Math.cos(angle) * spread;
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(i + world.time));
    ctx.beginPath();
    ctx.arc(px, py, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrates(ctx, world) {
  for (const c of world.crates) {
    const bobY = c.y + Math.sin(c.age * 2 + c.bob) * 6;
    ctx.save();
    ctx.shadowColor = '#ffd97a';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#6b4a1f';
    ctx.fillRect(c.x - 16, bobY - 14, 32, 28);
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - 16, bobY - 14, 32, 28);
    ctx.beginPath();
    ctx.moveTo(c.x - 16, bobY);
    ctx.lineTo(c.x + 16, bobY);
    ctx.moveTo(c.x, bobY - 14);
    ctx.lineTo(c.x, bobY + 14);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.amber;
    ctx.font = '700 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER', c.x, bobY - 20);
  }
}

function drawWisps(ctx, world) {
  const list = world.state === 'title' ? world.ambientWisps : world.wisps;
  // Only the single nearest threat gets the solid danger ring.
  let nearest = null;
  let nearestD = Infinity;
  if (world.state === 'play') {
    for (const w of list) {
      const d = Math.hypot(w.x - FLAME_X, w.y - FLAME_Y);
      if (d < nearestD) {
        nearestD = d;
        nearest = w;
      }
    }
  }
  for (const w of list) {
    drawWisp(ctx, world, w, w === nearest);
  }
}

function drawWisp(ctx, world, w, isNearest) {
  const def = WISP_TYPES[w.type];
  const distToFlame = Math.hypot(w.x - FLAME_X, w.y - FLAME_Y);
  const near = distToFlame < 190;
  ctx.save();
  ctx.translate(w.x, w.y);
  // Danger pulse: the nearest threat throbs red; the rest stay dim.
  if (near && world.state === 'play') {
    if (isNearest) {
      ctx.strokeStyle = COLORS.amberHot;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(0, 0, w.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      const pulse = 0.25 + 0.2 * Math.sin(world.time * 8);
      ctx.strokeStyle = `rgba(255, 77, 94, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, w.radius + 10 + Math.sin(world.time * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, w.radius + 14);
  glow.addColorStop(0, w.flash > 0 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(242, 236, 255, 0.55)');
  glow.addColorStop(0.55, def.color + '66');
  glow.addColorStop(1, 'rgba(120, 90, 220, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, w.radius + 14, 0, Math.PI * 2);
  ctx.fill();
  // Wavy ghost body.
  ctx.fillStyle = w.type === 'gloom' ? '#5d5290' : def.color;
  ctx.beginPath();
  const lobes = w.type === 'herald' ? 9 : 7;
  for (let i = 0; i <= lobes * 2; i += 1) {
    const a = (i / (lobes * 2)) * Math.PI * 2;
    const r = w.radius * (1 + 0.14 * Math.sin(a * lobes + w.age * 3 + w.phase));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 1.08 + r * 0.22;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // Tail.
  ctx.fillStyle = def.color;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(-w.radius * 0.5, w.radius * 0.7);
  ctx.quadraticCurveTo(0, w.radius * 1.7 + Math.sin(w.age * 5) * 6, w.radius * 0.5, w.radius * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Eyes: they watch the flame.
  const look = Math.atan2(FLAME_Y - w.y, FLAME_X - w.x);
  const ex = Math.cos(look) * 3;
  const ey = Math.sin(look) * 3;
  ctx.fillStyle = w.type === 'herald' ? '#ff2e4d' : '#1a1030';
  ctx.beginPath();
  ctx.arc(-w.radius * 0.32 + ex, -w.radius * 0.1 + ey, w.radius * 0.16, 0, Math.PI * 2);
  ctx.arc(w.radius * 0.32 + ex, -w.radius * 0.1 + ey, w.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  if (w.type === 'gloom') {
    // Armored plates and hit pips.
    ctx.strokeStyle = '#b9aee8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius * 0.72, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    for (let i = 0; i < w.maxHp; i += 1) {
      ctx.beginPath();
      ctx.arc((i - 1) * 12, -w.radius - 10, 4, 0, Math.PI * 2);
      ctx.fillStyle = i < w.hp ? '#ffd97a' : 'rgba(255, 217, 122, 0.25)';
      ctx.fill();
    }
  }
  if (w.type === 'herald') {
    // Storm crown and health bar.
    ctx.strokeStyle = '#ff5d7a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      const a = -Math.PI / 2 + i * 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * w.radius * 0.8, Math.sin(a) * w.radius * 0.8);
      ctx.lineTo(Math.cos(a) * w.radius * 1.3, Math.sin(a) * w.radius * 1.3);
      ctx.stroke();
    }
    const bw = 84;
    ctx.fillStyle = 'rgba(8, 12, 32, 0.7)';
    ctx.fillRect(-bw / 2, -w.radius - 26, bw, 9);
    ctx.fillStyle = '#ff2e4d';
    ctx.fillRect(-bw / 2, -w.radius - 26, bw * (w.hp / w.maxHp), 9);
    // Telegraph: the red sweep warning before the dart fan.
    if (w.telegraph > 0) {
      ctx.save();
      ctx.rotate(0);
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(world.time * 14);
      ctx.fillStyle = '#ff2e4d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 190, w.telegraphAngle - 0.5, w.telegraphAngle + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ff8a96';
      ctx.font = '700 15px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('! SWEEP INCOMING !', 0, -w.radius - 38);
    }
  }
  ctx.restore();
}

function drawPulses(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of world.pulses) {
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 16);
    g.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
    g.addColorStop(0.4, 'rgba(255, 179, 71, 0.7)');
    g.addColorStop(1, 'rgba(255, 122, 47, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.kind === 'ember' ? 1 : a + 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function meter(ctx, x, y, w, h, frac, fill, label) {
  // Mid-tone track so the dark label ink reads on the filled and empty parts alike.
  ctx.fillStyle = 'rgba(139, 132, 200, 0.6)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 0) {
    roundRect(ctx, x + 2, y + 2, fw, h - 4, 3);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 4);
  ctx.stroke();
  if (label) {
    // Dark ink: the label sits on top of a light amber/violet fill.
    ctx.fillStyle = 'rgba(24, 16, 44, 0.92)';
    ctx.font = '700 13px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 3);
  }
}

function drawHud(ctx, world) {
  if (world.state === 'title') return;
  ctx.textAlign = 'left';
  // Top centre: SCORE big, BEST under it.
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 480, 12, 320, 66, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, 480, 12, 320, 66, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('S C O R E', 640, 32);
  ctx.fillStyle = COLORS.amberHot;
  ctx.font = '700 30px Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), 640, 62);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText(`BEST  ${world.best}`, 640, 74 - 4 + 2);
  // Top left: wave + progress.
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 16, 12, 250, 66, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  roundRect(ctx, 16, 12, 250, 66, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 20px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 30, 38);
  const remaining = world.wisps.length + world.spawnQueue.length;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText(world.state === 'play' ? `${remaining} wisps left in the dark` : '', 30, 58);
  const startRemaining = Math.max(1, world.waveStartRemaining || 1);
  meter(ctx, 30, 64, 222, 8, 1 - remaining / startRemaining, '#8f7bff', '');
  // Top right: lives as flames, then combo and heat.
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 1014, 12, 250, 66, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  roundRect(ctx, 1014, 12, 250, 66, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIGHTS', 1028, 30);
  for (let i = 0; i < 3; i += 1) {
    const fx = 1150 + i * 30;
    const fy = 34;
    ctx.save();
    if (i < world.lives) {
      ctx.fillStyle = '#ff9a3d';
      flamePath(ctx, fx, fy + 8, 0.55);
      ctx.fill();
      ctx.fillStyle = COLORS.flameCore;
      flamePath(ctx, fx, fy + 8, 0.3);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#5a5470';
      flamePath(ctx, fx, fy + 8, 0.55);
      ctx.fill();
    }
    ctx.restore();
  }
  // Combo meter.
  const comboFrac = world.combo > 0 ? world.comboTimer / 4 : 0;
  meter(ctx, 1028, 46, 108, 14, world.combo > 0 ? Math.min(1, world.combo / 20) : 0, '#c9b8ff', world.combo >= 2 ? `COMBO x${world.combo}` : 'COMBO');
  ctx.fillStyle = comboFrac > 0 ? COLORS.text : COLORS.textDim;
  ctx.font = '700 10px Verdana, sans-serif';
  ctx.fillText(comboFrac > 0 ? `${comboFrac.toFixed(1)}s` : '', 1142, 57);
  // Heat meter.
  const heatColor = world.overheated ? '#ff4d5e' : world.heat > 70 ? '#ff7a2f' : COLORS.amber;
  meter(ctx, 1028, 63, 108, 14, world.heat / 100, heatColor, world.overheated ? 'OVERHEAT!' : 'HEAT');
  // Bottom left: kill feed.
  ctx.textAlign = 'left';
  ctx.font = '700 13px Verdana, sans-serif';
  let fy = VIEW_H - 66;
  for (const f of world.feed) {
    ctx.globalAlpha = Math.min(1, f.t);
    ctx.fillStyle = '#e8ecff';
    ctx.fillText(f.text, 18, fy);
    fy -= 20;
  }
  ctx.globalAlpha = 1;
  // Bottom right: active power-ups.
  let px = VIEW_W - 18;
  ctx.textAlign = 'right';
  ctx.font = '700 12px Verdana, sans-serif';
  if (world.spreadUntil > world.time) {
    ctx.fillStyle = '#ffd97a';
    ctx.fillText(`SPREAD ${Math.ceil(world.spreadUntil - world.time)}s`, px, VIEW_H - 24);
    px -= 110;
  }
  if (world.frostUntil > world.time) {
    ctx.fillStyle = COLORS.frost;
    ctx.fillText(`FROST ${Math.ceil(world.frostUntil - world.time)}s`, px, VIEW_H - 24);
    px -= 100;
  }
  if (world.aegis) {
    ctx.fillStyle = '#7fe3ff';
    ctx.fillText('AEGIS READY', px, VIEW_H - 24);
  }
  // Bottom centre hint.
  ctx.fillStyle = 'rgba(185, 192, 232, 0.75)';
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOUSE aim · HOLD CLICK / SPACE fire · A/D rotate · R restart · M mute', 640, VIEW_H - 8);
}

function drawBanner(ctx, world) {
  const a = world.bannerTimer > 2.2 ? (2.6 - world.bannerTimer) / 0.4 : Math.min(1, world.bannerTimer / 0.6);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8, 12, 32, 0.55)';
  ctx.fillRect(340, 150, 600, 64);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(340, 150, 600, 64);
  ctx.fillStyle = COLORS.amberHot;
  ctx.font = '700 30px Verdana, sans-serif';
  ctx.fillText(world.banner, 640, 193);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 28, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.amberHot;
  ctx.font = '700 84px Verdana, sans-serif';
  ctx.shadowColor = '#ff7a2f';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER KEEP', 640, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 22px Verdana, sans-serif';
  ctx.fillText('Keep the light burning. Burn the dark before it reaches the flame.', 640, 292);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillText('MOUSE aims the beam  ·  HOLD CLICK or SPACE to fire  ·  kills near the flame score more', 640, 336);
  ctx.fillText('A / D or ARROW KEYS rotate  ·  don\'t let the beam overheat  ·  shoot ember crates for power-ups', 640, 362);
  ctx.fillStyle = COLORS.amber;
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.font = '700 24px Verdana, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO KEEP THE LIGHT', 640, 420);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '700 16px Verdana, sans-serif';
    ctx.fillText(`BEST SCORE  ${world.best}`, 640, 456);
  }
  ctx.fillStyle = 'rgba(185, 192, 232, 0.8)';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText('An original arcade game — Ember Keep, the wisps, and the Storm Herald are all its own.', 640, 700);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 6, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a96';
  ctx.font = '700 54px Verdana, sans-serif';
  ctx.fillText('THE LIGHT HAS GONE OUT', 640, 218);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 18px Verdana, sans-serif';
  ctx.fillText(world.causeOfDeath, 640, 256);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '700 14px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 312);
  ctx.fillStyle = COLORS.amberHot;
  ctx.font = '700 72px Verdana, sans-serif';
  ctx.fillText(String(world.score), 640, 388);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 20px Verdana, sans-serif';
  ctx.fillText(`BEST  ${world.best}    ·    WAVE ${Math.max(1, world.wave)}    ·    ${world.kills} WISPS BURNED`, 640, 436);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.amber;
  ctx.font = '700 22px Verdana, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO TRY AGAIN', 640, 496);
  ctx.globalAlpha = 1;
  ctx.restore();
}
