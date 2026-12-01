// Deterministic screenshot staging + autopilot for `?shot=...&seed=N`.
// The autopilot flies the moth itself so staged shots show real gameplay:
// it chases the nearest pollen (or a golden bloom when one is close), steers
// away from bats that get too near, and dashes out of trouble when it can.
import { CFG } from './config.js';
import { placeBloom } from './world.js';

export const SHOT_KINDS = ['start', 'play', 'bloom', 'end'];

// Steering the autopilot would use: nearest food, plus a push away from bats.
export function autopilotSteer(world) {
  const m = world.moth;
  let tx = null;
  let ty = null;
  let bestD = Infinity;

  // A live bloom is worth chasing when it is anywhere near.
  if (world.bloom) {
    const d = Math.hypot(world.bloom.x - m.x, world.bloom.y - m.y);
    if (d < 340) {
      tx = world.bloom.x;
      ty = world.bloom.y;
      bestD = d;
    }
  }
  if (tx === null) {
    for (const p of world.pollen) {
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < bestD) {
        bestD = d;
        tx = p.x;
        ty = p.y;
      }
    }
  }
  if (tx === null) return { x: 0, y: 0, dash: false };

  let ax = tx - m.x;
  let ay = ty - m.y;
  const ad = Math.hypot(ax, ay) || 1;
  ax /= ad;
  ay /= ad;

  // Flee nearby bats: a strong push directly away from each close one.
  let dash = false;
  for (const b of world.bats) {
    const dx = m.x - b.x;
    const dy = m.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < 95 && d > 0.01) {
      const push = (95 - d) / 95;
      ax += (dx / d) * push * 1.6;
      ay += (dy / d) * push * 1.6;
      if (d < 70 && m.dashCd <= 0) dash = true;
    }
  }
  const len = Math.hypot(ax, ay) || 1;
  return { x: ax / len, y: ay / len, dash };
}

// A shot driver: called once at boot (setup) and every frame (drive) with the
// seconds elapsed since boot. `game` is the controller from main.js.
export function createShotDriver(kind, game) {
  let done = false;
  let hitsDone = 0;
  let bloomForced = false;

  function setup() {
    if (kind === 'start') {
      // Title screen: the demo garden flies itself behind the panel.
      return;
    }
    // play / bloom / end all start a real run at once.
    game.startGame();
  }

  function drive(elapsed) {
    if (done) return;
    if (kind === 'bloom' && !bloomForced && elapsed > 0.4) {
      // Bring the golden bloom in early so the shot catches it mid-countdown.
      game.world.waveTime = CFG.bloom.spawnAt;
      bloomForced = true;
    }
    if (kind === 'bloom' && elapsed > 4.4 && game.screen === 'play') {
      // The autopilot eats the natural bloom within a couple of seconds, and a
      // wave change wipes it too — so keep a fresh one planted at the corner
      // farthest from the moth (out of the autopilot's 340px bloom-chase
      // range) whenever none is alive and no wave-clear banner is up.
      const w = game.world;
      if (!w.banner && !w.bloom) {
        const m = w.moth;
        const corners = [
          [70, 90],
          [CFG.field.w - 70, 90],
          [70, CFG.groundY - 70],
          [CFG.field.w - 70, CFG.groundY - 70],
        ];
        let bestCorner = corners[0];
        let bestD = -1;
        for (const c of corners) {
          const d = Math.hypot(c[0] - m.x, c[1] - m.y);
          if (d > bestD) {
            bestD = d;
            bestCorner = c;
          }
        }
        placeBloom(w, bestCorner[0], bestCorner[1]);
      }
    }
    if (kind === 'end') {
      // Let the autopilot earn a real score, then end the run with three
      // forced hits spaced past the hit-invulnerability window.
      const marks = [5.0, 6.6, 8.2];
      if (hitsDone < marks.length && elapsed > marks[hitsDone]) {
        game.forceHit();
        hitsDone += 1;
        if (hitsDone === marks.length) done = true;
      }
    }
  }

  return { setup, drive };
}
