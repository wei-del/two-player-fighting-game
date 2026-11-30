// input.js — keyboard for both players on one keyboard, plus the mouse for the
// title-screen buttons. Keys are tracked by `code` so layouts do not matter, and
// each step the game reads a fresh input frame with edge-triggered attacks.

import { emptyInput } from './fighters.js';

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'Comma', heavy: 'Period', special: 'Slash',
};

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set(); // edge: keys that went down since the last frame
    this.clicks = []; // {x, y} in canvas coordinates
    this.onKey = null; // (code) => void, for menu keys the game owns

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault(); // the page must never scroll during a fight
      }
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
        if (this.onKey) this.onKey(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 1280;
      const y = ((e.clientY - r.top) / r.height) * 720;
      this.clicks.push({ x, y });
    });
  }

  // Read one player's frame. Attacks fire on the press edge; movement, jump and
  // block read the held state. Call once per fixed step, then endStep().
  playerFrame(keys) {
    const inp = emptyInput();
    inp.left = this.down.has(keys.left);
    inp.right = this.down.has(keys.right);
    inp.jump = this.pressed.has(keys.jump);
    inp.block = this.down.has(keys.block);
    inp.light = this.pressed.has(keys.light);
    inp.heavy = this.pressed.has(keys.heavy);
    inp.special = this.pressed.has(keys.special);
    return inp;
  }

  p1() { return this.playerFrame(P1_KEYS); }
  p2() { return this.playerFrame(P2_KEYS); }

  endStep() {
    this.pressed.clear();
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }
}
