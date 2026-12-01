// The night garden itself: moth, pollen, thornbats, waves, scoring, combo,
// golden blooms, particles and floating score text. Pure simulation — no DOM,
// no drawing; render.js paints whatever this holds.
import { CFG, PALETTE } from './config.js';
import { mulberry32, range, int, pick, angle } from './random.js';

export function createWorld(seed, opts = {}) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    time: 0,
    demo: !!opts.demo, // attract mode behind the title screen: no death, no banners
    wave: 1,
    waveTime: 0,
    score: 0,
    combo: 1,
    comboTime: 0,
    lives: CFG.lives,
    best: opts.best || 0,
    over: false,
    overReason: '',
    banner: null, // { text, sub, t }
    bannerT: 0,
    bloomSpawned: false,
    bloom: null,
    pollen: [],
    bats: [],
    particles: [],
    floats: [],
    trail: [],
    shake: 0,
    stars: [],
    fireflies: [],
    flowers: [],
    moon: { x: 830, y: 88, r: 42 },
    moth: null,
  };
  buildGarden(world);
  resetMoth(world);
  startWave(world, 1);
  return world;
}

function buildGarden(world) {
  const { rng } = world;
  const { w, h } = CFG.field;
  for (let i = 0; i < CFG.stars; i++) {
    world.stars.push({
      x: range(rng, 0, w),
      y: range(rng, 0, CFG.groundY - 30),
      r: range(rng, 0.6, 1.8),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.4),
    });
  }
  for (let i = 0; i < CFG.fireflies; i++) {
    world.fireflies.push({
      x: range(rng, 20, w - 20),
      y: range(rng, 60, CFG.groundY - 60),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.3, 0.9),
      drift: range(rng, 6, 22),
    });
  }
  const colors = ['#b48cff', '#7ec8ff', '#ffd75e', '#ff9ecf', '#c9a2ff'];
  for (let i = 0; i < CFG.flowers; i++) {
    world.flowers.push({
      x: range(rng, 16, w - 16),
      y: CFG.groundY + range(rng, 14, 56),
      h: range(rng, 22, 46),
      color: pick(rng, colors),
      petals: int(rng, 5, 6),
      sway: range(rng, 0, Math.PI * 2),
    });
  }
}

function resetMoth(world) {
  world.moth = {
    x: CFG.field.w / 2,
    y: CFG.field.h / 2 + 40,
    vx: 0,
    vy: 0,
    face: 0, // facing angle, radians
    wing: 0, // wing-flap phase
    dashT: 0, // dash burst remaining
    dashCd: 0, // dash cooldown remaining
    invuln: 0, // hit/dash invulnerability remaining
    dashDir: { x: 1, y: 0 },
  };
  world.trail = [];
}

function pollenCountFor(wave) {
  return Math.min(CFG.bats.pollenBase + wave, CFG.bats.pollenCap);
}

function patrolCountFor(wave) {
  return Math.min(CFG.bats.patrolBase + wave, CFG.bats.patrolCap);
}

function batSpeedFor(wave) {
  return CFG.bats.baseSpeed * Math.pow(CFG.bats.speedPerWave, wave - 1);
}

function spawnPollen(world, count) {
  const { rng } = world;
  for (let i = 0; i < count; i++) {
    world.pollen.push({
      x: range(rng, 50, CFG.field.w - 50),
      y: range(rng, 70, CFG.groundY - 50),
      phase: range(rng, 0, Math.PI * 2),
      bob: range(rng, 0.5, 1.2),
    });
  }
}

function spawnBats(world) {
  const { rng } = world;
  const wave = world.wave;
  const speed = batSpeedFor(wave);
  const nPatrol = patrolCountFor(wave);
  for (let i = 0; i < nPatrol; i++) {
    world.bats.push({
      kind: 'patrol',
      x: range(rng, 80, CFG.field.w - 80),
      y: range(rng, 60, 300),
      vx: 0,
      vy: 0,
      speed: speed * range(rng, 0.85, 1.15),
      tx: range(rng, 80, CFG.field.w - 80),
      ty: range(rng, 60, 320),
      phase: range(rng, 0, Math.PI * 2),
      flap: range(rng, 0, Math.PI * 2),
    });
  }
  if (wave >= CFG.bats.swooperFromWave) {
    const n = Math.min(wave - CFG.bats.swooperFromWave + 1, CFG.bats.swooperCap);
    for (let i = 0; i < n; i++) {
      world.bats.push({
        kind: 'swooper',
        x: range(rng, 100, CFG.field.w - 100),
        y: range(rng, 50, 150),
        vx: 0,
        vy: 0,
        speed: speed * 1.25,
        state: 'hover',
        stateT: range(rng, 0.6, CFG.bats.swoopHover),
        tx: 0,
        ty: 0,
        phase: range(rng, 0, Math.PI * 2),
        flap: range(rng, 0, Math.PI * 2),
      });
    }
  }
  if (wave >= CFG.bats.spinnerFromWave) {
    const n = Math.min(wave - CFG.bats.spinnerFromWave + 1, CFG.bats.spinnerCap);
    for (let i = 0; i < n; i++) {
      const flower = pick(rng, world.flowers);
      world.bats.push({
        kind: 'spinner',
        ax: flower.x,
        ay: CFG.groundY - flower.h - 6,
        orbit: angle(rng),
        radius: CFG.bats.spinnerRadius,
        speed: CFG.bats.spinnerSpeed * (rng() < 0.5 ? 1 : -1),
        x: flower.x + CFG.bats.spinnerRadius,
        y: CFG.groundY - flower.h - 6,
        vx: 0,
        vy: 0,
        phase: range(rng, 0, Math.PI * 2),
        flap: range(rng, 0, Math.PI * 2),
      });
    }
  }
}

export function startWave(world, wave) {
  world.wave = wave;
  world.waveTime = 0;
  world.bloomSpawned = false;
  world.bloom = null;
  world.pollen = [];
  world.bats = [];
  spawnPollen(world, pollenCountFor(wave));
  spawnBats(world);
}

// Place a golden bloom at an exact spot with a full timer (screenshot staging:
// the bloom shot needs one alive at capture time, far from the moth so the
// autopilot does not eat it first).
export function placeBloom(world, x, y) {
  world.bloom = {
    x: Math.max(60, Math.min(CFG.field.w - 60, x)),
    y: Math.max(70, Math.min(CFG.groundY - 60, y)),
    t: CFG.bloom.life,
    phase: world.rng() * Math.PI * 2,
  };
  world.bloomSpawned = true;
}

function spawnBloom(world) {
  const { rng } = world;
  // The richest food grows near the danger: beside a random bat.
  const bat = world.bats.length > 0 ? pick(rng, world.bats) : null;
  const bx = bat ? bat.x : CFG.field.w / 2;
  const by = bat ? bat.y : 200;
  const x = Math.max(60, Math.min(CFG.field.w - 60, bx + range(rng, -140, 140)));
  const y = Math.max(70, Math.min(CFG.groundY - 60, by + range(rng, -90, 90)));
  world.bloom = { x, y, t: CFG.bloom.life, phase: range(rng, 0, Math.PI * 2) };
  world.bloomSpawned = true;
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      t: 0,
      life: 0.4 + Math.random() * 0.35,
      color,
      size: 1.5 + Math.random() * 2.5,
    });
  }
}

function floatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, t: 0, life: 1.1 });
}

function collectPollen(world, p, sfx) {
  const gain = CFG.pollen.baseScore * world.combo;
  world.score += gain;
  floatText(world, p.x, p.y - 14, `+${gain}`, PALETTE.gold);
  burst(world, p.x, p.y, PALETTE.pollen, 10, 90);
  world.combo = Math.min(world.combo + 1, CFG.pollen.comboMax);
  world.comboTime = CFG.pollen.comboWindow;
  if (sfx) sfx.collect(world.combo);
}

function collectBloom(world, sfx) {
  world.score += CFG.bloom.value;
  floatText(world, world.bloom.x, world.bloom.y - 24, `+${CFG.bloom.value}`, '#ffb62e');
  burst(world, world.bloom.x, world.bloom.y, '#ffb62e', 22, 150);
  burst(world, world.bloom.x, world.bloom.y, '#fff3b0', 10, 90);
  world.bloom = null;
  if (sfx) sfx.bloom();
}

export function tryDash(world, sfx) {
  const m = world.moth;
  if (world.over || m.dashCd > 0 || m.dashT > 0) return false;
  m.dashT = CFG.moth.dashTime;
  m.dashCd = CFG.moth.dashCooldown;
  m.invuln = Math.max(m.invuln, CFG.moth.dashInvuln);
  if (sfx) sfx.dash();
  return true;
}

// A hit the game itself caused (bat touch). Returns true when a life was lost.
export function hitMoth(world, sfx, reason = 'Thornbat! −1 life') {
  const m = world.moth;
  if (world.over || world.demo || m.invuln > 0) return false;
  world.lives -= 1;
  world.combo = 1;
  world.comboTime = 0;
  world.shake = 9;
  m.invuln = CFG.moth.hitInvuln;
  m.vx = -m.vx * 0.4;
  m.vy = -m.vy * 0.4;
  burst(world, m.x, m.y, '#ff6b7a', 16, 160);
  floatText(world, m.x, m.y - 26, reason, PALETTE.red);
  if (sfx) sfx.hit();
  if (world.lives <= 0) {
    world.over = true;
    world.overReason = reason;
    burst(world, m.x, m.y, PALETTE.mothBody, 30, 200);
    if (sfx) sfx.gameOver();
  }
  return true;
}

// Test / screenshot staging only: force one hit regardless of invulnerability.
export function forceHit(world, sfx) {
  world.moth.invuln = 0;
  return hitMoth(world, sfx);
}

function clearWave(world, sfx) {
  const bonus = CFG.waveBonus * world.wave;
  world.score += bonus;
  if (world.demo) {
    // Attract mode just rolls into the next wave, no banner, no bonus text.
    startWave(world, world.wave + 1);
    return;
  }
  world.banner = { text: `WAVE ${world.wave} CLEAR`, sub: `+${bonus} bonus` };
  world.bannerT = CFG.clearBanner;
  if (sfx) sfx.waveClear();
}

function updateBats(world, dt) {
  const m = world.moth;
  for (const b of world.bats) {
    b.flap += dt * 11;
    if (b.kind === 'patrol') {
      const dx = b.tx - b.x;
      const dy = b.ty - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 24) {
        b.tx = range(world.rng, 60, CFG.field.w - 60);
        b.ty = range(world.rng, 50, 340);
      } else {
        b.vx = (dx / d) * b.speed;
        b.vy = (dy / d) * b.speed + Math.sin(world.time * 2 + b.phase) * 22;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    } else if (b.kind === 'swooper') {
      b.stateT -= dt;
      if (b.state === 'hover') {
        b.x += Math.sin(world.time * 1.6 + b.phase) * 26 * dt;
        b.y += Math.cos(world.time * 1.1 + b.phase) * 14 * dt;
        if (b.stateT <= 0) {
          b.state = 'telegraph';
          b.stateT = CFG.bats.swoopTelegraph;
          b.tx = m.x;
          b.ty = m.y;
        }
      } else if (b.state === 'telegraph') {
        if (b.stateT <= 0) {
          b.state = 'dive';
          const dx = b.tx - b.x;
          const dy = b.ty - b.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx = (dx / d) * CFG.bats.swoopSpeed;
          b.vy = (dy / d) * CFG.bats.swoopSpeed;
          b.stateT = 0.9;
        }
      } else if (b.state === 'dive') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.stateT <= 0 || b.y > CFG.groundY - 20 || b.x < 20 || b.x > CFG.field.w - 20) {
          b.state = 'recover';
          b.stateT = 0.8;
        }
      } else {
        // recover: drift back up, then hover again
        b.y -= 46 * dt;
        if (b.stateT <= 0) {
          b.state = 'hover';
          b.stateT = CFG.bats.swoopHover;
        }
      }
    } else if (b.kind === 'spinner') {
      b.orbit += b.speed * dt;
      b.x = b.ax + Math.cos(b.orbit) * b.radius;
      b.y = b.ay + Math.sin(b.orbit) * b.radius * 0.62;
    }
  }
}

export function updateWorld(world, steer, actions, dt, sfx) {
  if (world.over) return;
  world.time += dt;
  world.waveTime += dt;

  // Banner countdown: the next wave starts when it runs out.
  if (world.banner) {
    world.bannerT -= dt;
    if (world.bannerT <= 0) {
      world.banner = null;
      startWave(world, world.wave + 1);
    }
  }

  // Golden bloom appears once per wave, a few seconds in.
  if (!world.bloomSpawned && !world.banner && world.waveTime >= CFG.bloom.spawnAt) {
    spawnBloom(world);
  }
  if (world.bloom) {
    world.bloom.t -= dt;
    if (world.bloom.t <= 0) world.bloom = null;
  }

  // Combo clock drains; letting it run out drops the combo back to x1.
  if (world.comboTime > 0) {
    world.comboTime -= dt;
    if (world.comboTime <= 0) {
      world.combo = 1;
      world.comboTime = 0;
    }
  }

  for (const a of actions) {
    if (a === 'dash') tryDash(world, sfx);
  }

  // --- moth flight: acceleration + friction, same-frame response ---
  const m = world.moth;
  if (m.dashT > 0) {
    m.dashT -= dt;
    m.vx = m.dashDir.x * CFG.moth.dashSpeed;
    m.vy = m.dashDir.y * CFG.moth.dashSpeed;
  } else {
    m.vx += steer.x * CFG.moth.accel * dt;
    m.vy += steer.y * CFG.moth.accel * dt;
    const damp = Math.exp(-CFG.moth.damp * dt);
    if (steer.x === 0) m.vx *= damp;
    if (steer.y === 0) m.vy *= damp;
    const sp = Math.hypot(m.vx, m.vy);
    if (sp > CFG.moth.maxSpeed) {
      m.vx = (m.vx / sp) * CFG.moth.maxSpeed;
      m.vy = (m.vy / sp) * CFG.moth.maxSpeed;
    }
  }
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  m.x = Math.max(18, Math.min(CFG.field.w - 18, m.x));
  m.y = Math.max(18, Math.min(CFG.field.h - 16, m.y));
  if (steer.x !== 0 || steer.y !== 0) {
    m.dashDir = { x: steer.x, y: steer.y };
    m.face = Math.atan2(steer.y, steer.x);
  }
  m.wing += dt * (14 + Math.hypot(m.vx, m.vy) * 0.03);
  if (m.dashCd > 0) m.dashCd -= dt;
  if (m.invuln > 0) m.invuln -= dt;

  // Light trail behind the moth.
  world.trail.push({ x: m.x, y: m.y, t: 0 });
  if (world.trail.length > 22) world.trail.shift();
  for (const t of world.trail) t.t += dt;

  updateBats(world, dt);

  // --- pollen pickup ---
  for (let i = world.pollen.length - 1; i >= 0; i--) {
    const p = world.pollen[i];
    if (Math.hypot(p.x - m.x, p.y - m.y) < CFG.pollen.collectDist) {
      world.pollen.splice(i, 1);
      collectPollen(world, p, sfx);
    }
  }

  // --- golden bloom pickup ---
  if (world.bloom && Math.hypot(world.bloom.x - m.x, world.bloom.y - m.y) < CFG.bloom.collectDist) {
    collectBloom(world, sfx);
  }

  // --- wave clear: every pollen eaten ---
  if (world.pollen.length === 0 && !world.banner) {
    clearWave(world, sfx);
  }

  // --- bat collision: a clear reason for every death ---
  if (m.invuln <= 0) {
    for (const b of world.bats) {
      if (Math.hypot(b.x - m.x, b.y - m.y) < CFG.bats.hitDist) {
        hitMoth(world, sfx);
        break;
      }
    }
  }

  // --- particles, floating text, shake ---
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2 * dt);
    p.vy *= Math.exp(-2 * dt);
    if (p.t >= p.life) world.particles.splice(i, 1);
  }
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.t += dt;
    f.y -= 34 * dt;
    if (f.t >= f.life) world.floats.splice(i, 1);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
}
