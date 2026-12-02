// EMBER KEEP — entry point. One job: own the frame loop (fixed 1/60 steps),
// wire input and sound into the world, and stage deterministic screenshots.
import { World } from './world.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const world = new World(seed);
world.sound = new SoundBank();
const input = new Input(canvas);
input.onFirstGesture = () => world.sound.unlock();

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawWorld(ctx, world);
}

if (shot) {
  // Staged screenshot: build the scene, advance it a fixed number of steps,
  // then freeze time so the frame is identical on every render.
  stageShot(world, shot, seed);
  world.shake = 0;
  world.flash = 0;
  render();
  window.__shotReady = true;
  document.title = 'SHOT_READY';
  const repaint = () => {
    render();
    window.requestAnimationFrame(repaint);
  };
  window.requestAnimationFrame(repaint);
} else {
  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      // One-shot keys, read once per step so a tap never double-fires.
      if (input.consume('KeyM')) {
        const muted = world.sound.toggleMute();
        world.addFeed(muted ? 'Sound muted (M to unmute).' : 'Sound on.');
      }
      if (world.state === 'title') {
        if (input.consume('Enter') || input.consume('Space') || input.consume('Mouse')) {
          world.sound.click();
          world.startGame();
        }
      } else if (world.state === 'over') {
        if (input.consume('KeyR') || input.consume('Enter') || input.consume('Mouse')) {
          world.sound.click();
          world.startGame();
        }
      } else if (input.consume('KeyR')) {
        world.startGame();
      }
      world.update(STEP, input);
      input.endFrame();
      acc -= STEP;
      steps += 1;
    }
    if (steps === 5) acc = 0;
    render();
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}
