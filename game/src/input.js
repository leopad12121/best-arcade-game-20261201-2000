// Keyboard + mouse input. Keys are tracked while held for steering; every
// press also queues its actions, and one key may queue several actions at once
// (Space is both "confirm" and "dash"), so a dash is never swallowed by the
// start-screen confirm that shares its key.
export const ACTIONS = {
  CONFIRM: 'confirm',
  DASH: 'dash',
  PAUSE: 'pause',
  MUTE: 'mute',
};

const KEY_ACTIONS = {
  Space: [ACTIONS.CONFIRM, ACTIONS.DASH],
  Enter: [ACTIONS.CONFIRM],
  KeyP: [ACTIONS.PAUSE],
  Escape: [ACTIONS.PAUSE],
  KeyM: [ACTIONS.MUTE],
};

const STEER_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  const queue = [];

  function onKeyDown(event) {
    if (event.code in STEER_KEYS || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    const actions = KEY_ACTIONS[event.code];
    if (actions) {
      for (const a of actions) queue.push(a);
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    queue.push(ACTIONS.CONFIRM);
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  // Current steering vector from held keys, normalised (8-way).
  function steer() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const v = STEER_KEYS[code];
      if (v) {
        x += v[0];
        y += v[1];
      }
    }
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  // Take every queued action since the last drain, in order.
  function drain() {
    if (queue.length === 0) return [];
    const out = queue.splice(0, queue.length);
    return out;
  }

  function clear() {
    queue.length = 0;
    held.clear();
  }

  function clearQueueOnly() {
    queue.length = 0;
  }

  return { steer, drain, clear, clearQueueOnly };
}
