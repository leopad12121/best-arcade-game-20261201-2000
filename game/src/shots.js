// MOTHLIGHT — deterministic screenshot staging.
// The autopilot flies the moth (steer to the nearest pollen, shy away from
// bats, dash clear when one closes in) so `?shot=` scenes stage themselves
// from the seeded world alone, with no human input and no randomness beyond
// the world's own RNG. The bloom driver re-plants a golden bloom at the
// corner farthest from the moth whenever none is alive late in the scene,
// so the bloom shot always shows a live bloom.

import { CFG } from './config.js';
import { placeBloom } from './world.js';

export class VirtualInput {
  constructor() {
    this.ax = 0;
    this.ay = 0;
    this.dashQueued = false;
  }

  axis() {
    return { x: this.ax, y: this.ay };
  }

  take(action) {
    if (action === 'dash' && this.dashQueued) {
      this.dashQueued = false;
      return true;
    }
    return false;
  }
}

// Corners far from the moon (top-right), for planting a visible bloom.
const BLOOM_CORNERS = [
  { x: 110, y: 130 },
  { x: 110, y: 540 },
  { x: 1170, y: 540 },
];

export function createAutopilot(world, shot) {
  const input = new VirtualInput();
  const api = {
    input,
    shot,
    // One steering decision per frame.
    update() {
      const m = world.moth;
      let tx = CFG.viewW / 2;
      let ty = CFG.viewH / 2;
      if (shot === 'bloom' && world.bloom) {
        tx = world.bloom.x;
        ty = world.bloom.y;
      } else if (world.pollen.length > 0) {
        let best = null;
        let bestD = Infinity;
        for (const p of world.pollen) {
          const d = Math.hypot(p.x - m.x, p.y - m.y);
          if (d < bestD) { bestD = d; best = p; }
        }
        if (best) { tx = best.x; ty = best.y; }
      }

      let sx = tx - m.x;
      let sy = ty - m.y;
      const td = Math.hypot(sx, sy) || 1;
      sx /= td;
      sy /= td;

      // Shy away from bats, harder the closer they are.
      let nearestBat = null;
      let nearestD = Infinity;
      const threats = world.boss ? [...world.bats, world.boss] : world.bats;
      for (const b of threats) {
        const d = Math.hypot(b.x - m.x, b.y - m.y);
        if (d < nearestD) { nearestD = d; nearestBat = b; }
        if (d < 150) {
          const w = ((150 - d) / 150) * 2.4;
          sx -= ((b.x - m.x) / (d || 1)) * w;
          sy -= ((b.y - m.y) / (d || 1)) * w;
        }
      }
      // Keep off the edges.
      if (m.x < 90) sx += 1.2;
      if (m.x > CFG.viewW - 90) sx -= 1.2;
      if (m.y < 90) sy += 1.2;
      if (m.y > CFG.groundY - 90) sy -= 1.2;

      const sl = Math.hypot(sx, sy) || 1;
      input.ax = sx / sl;
      input.ay = sy / sl;

      // Dash away when a bat is right on top of us.
      if (nearestBat && nearestD < 78 && m.dashCd <= 0) {
        const awayX = m.x - nearestBat.x;
        const awayY = m.y - nearestBat.y;
        const al = Math.hypot(awayX, awayY) || 1;
        input.ax = awayX / al;
        input.ay = awayY / al;
        input.dashQueued = true;
      }
    },
    // Bloom-shot guarantee: a live bloom at capture time.
    ensureBloom() {
      if (shot !== 'bloom') return;
      if (world.bloom || world.waveTimer < 4.4) return;
      let corner = BLOOM_CORNERS[0];
      let far = -1;
      for (const c of BLOOM_CORNERS) {
        const d = Math.hypot(c.x - world.moth.x, c.y - world.moth.y);
        if (d > far) { far = d; corner = c; }
      }
      placeBloom(world, corner.x, corner.y);
    },
  };
  return api;
}
