// MOTHLIGHT boot + game loop + screen state machine.
// Fixed 1/60s simulation steps; the canvas is 960x540 and scales to fit the
// window while keeping its aspect ratio. `?seed=N` fixes the garden,
// `?shot=start|play|bloom|end&seed=N` stages a screenshot scene.
import { CFG } from './config.js';
import { Sfx } from './audio.js';
import { createInput, ACTIONS } from './input.js';
import { createWorld, updateWorld, tryDash, forceHit, startWave } from './world.js';
import { render } from './render.js';
import { createShotDriver, autopilotSteer, SHOT_KINDS } from './shots.js';

const BEST_KEY = 'mothlight-best';
const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.field.w;
canvas.height = CFG.field.h;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const shotKind = params.get('shot');
const inShot = shotKind !== null && SHOT_KINDS.includes(shotKind);
const seed = seedParam !== null ? (parseInt(seedParam, 10) >>> 0) || 1 : (Date.now() % 2147483647) + 1;

const sfx = new Sfx();
const input = createInput(canvas);

function loadBest() {
  try {
    return parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Best score is a nicety; the game plays fine without storage.
  }
}

// The game controller: screens, runs, and everything shots/tests drive.
const game = {
  screen: 'title', // title | play | paused | over
  world: null,
  best: loadBest(),
  isNewBest: false,
  muted: false,

  startGame() {
    // A fresh run: same seed when one was given, new garden otherwise.
    const runSeed = seedParam !== null ? seed : (Date.now() % 2147483647) + 1;
    this.world = createWorld(runSeed, { best: this.best });
    this.isNewBest = false;
    this.screen = 'play';
    input.clear();
    sfx.unlock();
    sfx.click();
    setStatus('Playing. Eat pollen, dodge thornbats.');
  },

  endGame() {
    this.screen = 'over';
    // Throw away any confirm queued before the game ended, so a stale Space
    // from a dash cannot instantly restart the run.
    input.clearQueueOnly();
    if (this.world.score > this.best) {
      this.best = this.world.score;
      this.isNewBest = true;
      saveBest(this.best);
    }
    setStatus(`Game over. Final score ${this.world.score}, wave ${this.world.wave}.`);
  },

  togglePause() {
    if (this.screen === 'play') {
      this.screen = 'paused';
      // A confirm pressed to pause must not also resume a frame later.
      input.clearQueueOnly();
      setStatus('Paused.');
    } else if (this.screen === 'paused') {
      this.screen = 'play';
      setStatus('Playing.');
    }
  },

  toggleMute() {
    this.muted = sfx.toggleMute();
  },

  forceHit() {
    if (this.world && !this.world.over) {
      forceHit(this.world, sfx);
      if (this.world.over) this.endGame();
    }
  },
};

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

// Attract mode behind the title: a demo garden that plays itself.
game.world = createWorld(seed, { demo: true, best: game.best });

// Shot staging, when ?shot= is present.
const shotDriver = inShot ? createShotDriver(shotKind, game) : null;
if (shotDriver) shotDriver.setup();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CFG.field.w, window.innerHeight / CFG.field.h);
  canvas.style.width = `${Math.floor(CFG.field.w * scale)}px`;
  canvas.style.height = `${Math.floor(CFG.field.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Handle queued actions for the current screen.
function handleActions(actions) {
  for (const a of actions) {
    if (a === ACTIONS.MUTE) {
      game.toggleMute();
      continue;
    }
    if (game.screen === 'title') {
      if (a === ACTIONS.CONFIRM) game.startGame();
    } else if (game.screen === 'play') {
      if (a === ACTIONS.PAUSE) game.togglePause();
      else if (a === ACTIONS.DASH) tryDash(game.world, sfx);
    } else if (game.screen === 'paused') {
      if (a === ACTIONS.PAUSE || a === ACTIONS.CONFIRM) game.togglePause();
    } else if (game.screen === 'over') {
      if (a === ACTIONS.CONFIRM) game.startGame();
    }
  }
}

let last = performance.now();
let acc = 0;
let bootTime = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25; // tab was in the background: don't fast-forward
  acc += dt;
  const elapsed = (now - bootTime) / 1000;
  if (shotDriver) shotDriver.drive(elapsed);

  while (acc >= STEP) {
    acc -= STEP;
    const actions = input.drain();
    handleActions(actions);
    if (game.screen === 'title') {
      // Demo garden plays itself; no death, no banners.
      const steer = autopilotSteer(game.world);
      updateWorld(game.world, steer, steer.dash ? ['dash'] : [], STEP, null);
      if (game.world.over) {
        // A demo run never ends: restart the attract garden.
        game.world = createWorld(seed, { demo: true, best: game.best });
      }
    } else if (game.screen === 'play') {
      let steer;
      let dashActions = [];
      if (inShot) {
        const auto = autopilotSteer(game.world);
        steer = { x: auto.x, y: auto.y };
        if (auto.dash) dashActions = ['dash'];
      } else {
        steer = input.steer();
      }
      updateWorld(game.world, steer, dashActions, STEP, sfx);
      if (game.world.over) game.endGame();
    } else if (game.screen === 'paused' || game.screen === 'over') {
      // Frozen: the garden holds still behind the panel.
    }
  }

  render(ctx, game.world, game.screen, game.best, game.isNewBest, game.muted);
}

requestAnimationFrame(frame);

// Test + staging hook (read-only state plus the same actions a player has).
window.__mothlight = {
  get screen() {
    return game.screen;
  },
  get world() {
    return game.world;
  },
  get best() {
    return game.best;
  },
  startGame: () => game.startGame(),
  forceHit: () => game.forceHit(),
  state() {
    const w = game.world;
    const m = w.moth;
    return {
      screen: game.screen,
      score: w.score,
      combo: w.combo,
      lives: w.lives,
      wave: w.wave,
      over: w.over,
      pollen: w.pollen.length,
      bats: w.bats.length,
      bloom: w.bloom ? { x: w.bloom.x, y: w.bloom.y, t: w.bloom.t } : null,
      moth: { x: m.x, y: m.y, dashCd: m.dashCd, invuln: m.invuln },
      nearestPollen: w.pollen.length
        ? w.pollen.reduce((a, p) => {
            const da = Math.hypot(p.x - m.x, p.y - m.y);
            const db = Math.hypot(a.x - m.x, a.y - m.y);
            return da < db ? p : a;
          })
        : null,
    };
  },
};
