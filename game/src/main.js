// MOTHLIGHT — boot, fixed-timestep loop, screen state machine, shot mode.
// Screens: title (a live demo garden plays itself behind the panel), play,
// paused, over. `?seed=N` fixes the garden; `?shot=start|play|bloom|end&seed=N`
// stages the four screenshot scenes with an autopilot. The best score is the
// only thing ever written to localStorage.

import { CFG } from './config.js';
import { createWorld, startWave, updateWorld, forceHit, hitMoth } from './world.js';
import { draw } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { createAutopilot } from './shots.js';

const BEST_KEY = 'mothlight.best';
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam === null ? (Math.random() * 0xffffffff) >>> 0 : Number(seedParam) >>> 0;
const shot = params.get('shot'); // start | play | bloom | end | null
const SHOT_MODE = shot === 'start' || shot === 'play' || shot === 'bloom' || shot === 'end';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const sfx = new Sfx();
const input = new Input(canvas);
input.onFirstGesture = () => sfx.ensure();

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // best score is a nicety; a blocked store must not break the game
  }
}

let best = loadBest();
let isNewBest = false;
let screen = 'title';
let muted = false;
let acc = 0; // fixed-step accumulator, carried across frames so the game
// runs at real-time speed whatever rate requestAnimationFrame fires at

// The title screen runs a demo world that plays itself.
let demoWorld = createWorld(seed, { demo: true });
startWave(demoWorld, 1);
const demoPilot = createAutopilot(demoWorld, 'play');

let world = demoWorld;
let pilot = null; // autopilot, only in shot mode
let shotT = 0;
let endHitsDone = 0;

function startGame() {
  world = createWorld(seed);
  world.best = best;
  startWave(world, 1);
  screen = 'play';
  isNewBest = false;
  input.clearQueue();
  sfx.ensure();
}

if (SHOT_MODE) {
  if (shot === 'start') {
    screen = 'title';
  } else {
    startGame();
    pilot = createAutopilot(world, shot);
  }
}

function gameOver() {
  screen = 'over';
  input.clearQueue(); // a Space pressed mid-play queued 'confirm' too; it
  // must not auto-restart the game the moment the panel appears
  if (world.score > best) {
    best = world.score;
    isNewBest = true;
    saveBest(best);
    world.best = best;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dtMs = now - frame.last;
  frame.last = now;
  let dt = Math.min(dtMs / 1000, 0.1);
  if (dt <= 0) return;

  // --- discrete actions, by screen ---
  if (input.take('mute')) {
    muted = !muted;
    sfx.setMuted(muted);
  }
  if (!SHOT_MODE) {
    // Each screen consumes the actions it handles and discards the rest, so
    // a key pressed in one screen can never fire stale in the next.
    if (screen === 'title') {
      if (input.take('confirm')) startGame();
      input.take('pause');
      input.take('dash');
    } else if (screen === 'play') {
      if (input.take('pause')) screen = 'paused';
      input.take('confirm'); // dash stays queued for the simulation below
    } else if (screen === 'paused') {
      if (input.take('pause')) screen = 'play';
      input.take('confirm');
      input.take('dash');
    } else if (screen === 'over') {
      if (input.take('confirm')) startGame();
      input.take('pause');
      input.take('dash');
    }
  }

  // --- fixed-step simulation ---
  acc += dt;
  if (acc > 0.25) acc = 0.25; // never spiral after a stall
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    acc -= STEP;
    steps++;
    shotT += STEP;
    if (screen === 'title') {
      demoPilot.update();
      if (demoWorld.hitStop > 0) demoWorld.hitStop -= STEP;
      else updateWorld(demoWorld, demoPilot.input, STEP, null);
    } else if (screen === 'play') {
      if (SHOT_MODE && pilot) {
        pilot.update();
        pilot.ensureBloom();
      }
      // The end shot stages three fatal hits, two seconds apart.
      if (SHOT_MODE && shot === 'end' && endHitsDone < 3 && shotT > 2 + endHitsDone * 2) {
        forceHit(world, sfx);
        endHitsDone++;
      }
      if (world.hitStop > 0) world.hitStop -= STEP;
      else updateWorld(world, SHOT_MODE && pilot ? pilot.input : input, STEP, sfx);
      if (world.over) gameOver();
    }
  }

  // --- render ---
  const active = screen === 'title' ? demoWorld : world;
  if (screen === 'title') active.best = best;
  draw(ctx, active, screen, { muted, isNewBest });

  if (statusEl) {
    statusEl.textContent =
      screen === 'title'
        ? `MOTHLIGHT — score ${String(active.score).padStart(6, '0')} · wave ${active.wave} · demo`
        : `score ${String(world.score).padStart(6, '0')} · wave ${world.wave} · lives ${world.lives} · best ${String(best).padStart(6, '0')}${muted ? ' · muted' : ''}`;
  }
}
frame.last = performance.now();
requestAnimationFrame(frame);

// A small test hook for local play-testing; harmless in play.
window.__mothlight = {
  get world() {
    return world;
  },
  get screen() {
    return screen;
  },
  startGame,
  forceHit: () => forceHit(world, sfx),
  // A plain hit (respects shield/invulnerability) for play-testing.
  takeHit: () => hitMoth(world, 'A thornbat got you.', sfx),
  get seed() {
    return seed;
  },
};
