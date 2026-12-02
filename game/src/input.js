// MOTHLIGHT — keyboard and mouse input.
// Held keys steer the moth; discrete actions (confirm, dash, pause, mute) are
// queued per key press, and one press queues EVERY action it maps to, so a
// Space press that starts the game also dashes on the very same frame instead
// of being swallowed by the start confirm.

const KEY_ACTIONS = {
  Space: ['confirm', 'dash'],
  Enter: ['confirm'],
  KeyP: ['pause'],
  Escape: ['pause'],
  KeyM: ['mute'],
};

const STEER_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
]);

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.queue = []; // discrete actions, in press order
    this.onFirstGesture = null; // called once, to unlock audio

    window.addEventListener('keydown', (e) => {
      if (STEER_KEYS.has(e.code) || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      const actions = KEY_ACTIONS[e.code];
      if (actions) for (const a of actions) this.queue.push(a);
      this.gesture();
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
    canvas.addEventListener('mousedown', () => {
      this.queue.push('confirm');
      this.gesture();
    });
  }

  gesture() {
    if (this.onFirstGesture) {
      const fn = this.onFirstGesture;
      this.onFirstGesture = null;
      fn();
    }
  }

  // Steering axis from held keys, -1..1 per component, normalized.
  axis() {
    let x = 0;
    let y = 0;
    if (this.held.has('ArrowLeft') || this.held.has('KeyA')) x -= 1;
    if (this.held.has('ArrowRight') || this.held.has('KeyD')) x += 1;
    if (this.held.has('ArrowUp') || this.held.has('KeyW')) y -= 1;
    if (this.held.has('ArrowDown') || this.held.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // Take every queued action of one kind (usually 0 or 1).
  take(action) {
    let found = false;
    this.queue = this.queue.filter((a) => {
      if (a === action) {
        found = true;
        return false;
      }
      return true;
    });
    return found;
  }

  hasQueued(action) {
    return this.queue.includes(action);
  }

  clearQueue() {
    this.queue.length = 0;
  }
}
