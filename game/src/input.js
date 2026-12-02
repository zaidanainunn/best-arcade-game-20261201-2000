// EMBER KEEP — keyboard and mouse input. One job: turn raw events into the
// few intents the game loop reads (aim point, fire held, rotate, one-shot keys).
import { FLAME_X, FLAME_Y } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = FLAME_X;
    this.mouseY = FLAME_Y - 260;
    this.mouseDown = false;
    this.mousePressed = false; // edge-triggered press, consumed via consume('Mouse')
    this.keys = new Set();
    this.pressed = new Set(); // one-shot keys, consumed by the loop each frame
    this.onFirstGesture = null;

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / Math.max(1, rect.width);
      const scaleY = canvas.height / Math.max(1, rect.height);
      this.mouseX = (e.clientX - rect.left) * scaleX;
      this.mouseY = (e.clientY - rect.top) * scaleY;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouseDown = true;
        this.mousePressed = true;
      }
      this.noteGesture();
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    // Focus loss must not leave a key or the fire button stuck down.
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
      this.mouseDown = false;
      this.mousePressed = false;
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this.noteGesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      if (t) {
        const rect = canvas.getBoundingClientRect();
        this.mouseX = (t.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
        this.mouseY = (t.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
        this.mouseDown = true;
        this.mousePressed = true;
      }
      this.noteGesture();
    }, { passive: false });
    canvas.addEventListener('touchend', () => {
      this.mouseDown = false;
    });
  }

  noteGesture() {
    if (this.onFirstGesture) {
      const cb = this.onFirstGesture;
      this.onFirstGesture = null;
      cb();
    }
  }

  // Aim angle from the flame to the pointer, -PI/2 is straight up.
  aimAngle() {
    return Math.atan2(this.mouseY - FLAME_Y, this.mouseX - FLAME_X);
  }

  fireHeld() {
    return this.mouseDown || this.keys.has('Space');
  }

  rotateDir() {
    let d = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) d -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) d += 1;
    return d;
  }

  consume(code) {
    if (code === 'Mouse') {
      if (this.mousePressed) {
        this.mousePressed = false;
        return true;
      }
      return false;
    }
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
    // A press not consumed this step (e.g. a click during play) must not
    // linger into the game-over screen and restart it by itself.
    this.mousePressed = false;
  }
}
