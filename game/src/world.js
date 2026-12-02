// MOTHLIGHT — the world: state, waves, movement, dash, collisions, scoring,
// combo, pickups, the Grand Thornbat boss, near-miss bonuses, particles.
// Everything random draws from the world's seeded RNG, so `?seed=N` replays
// the same night. No DOM, no network, no storage here — pure game logic.

import { CFG, PALETTE } from './config.js';
import { makeRng } from './random.js';

const FLOWER_COLORS = ['#ff9ecf', '#ffd76a', '#b79cff', '#8fd0ff', '#ff8fa3', '#c9f29b'];
const TAU = Math.PI * 2;

export function waveComp(wave) {
  const boss = wave % CFG.boss.everyWave === 0;
  return {
    pollen: boss
      ? 8
      : Math.min(CFG.waves.pollenBase + (wave - 1) * CFG.waves.pollenPerWave, CFG.waves.pollenCap),
    patrol: Math.min(CFG.bats.patrolCountBase + (wave - 1), CFG.bats.patrolCountCap),
    swoopers: wave >= CFG.bats.swooperFirstWave ? Math.min(wave - 2, CFG.bats.swooperMax) : 0,
    spinners: wave >= CFG.bats.spinnerFirstWave ? Math.min(wave - 4, CFG.bats.spinnerMax) : 0,
    boss,
  };
}

export function createWorld(seed, opts = {}) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    demo: !!opts.demo,
    time: 0,
    wave: 0,
    waveTimer: 0,
    score: 0,
    combo: 1,
    comboTimer: 0,
    comboPulse: 0,
    bestCombo: 1,
    lives: CFG.lives,
    best: 0,
    over: false,
    deathCause: '',
    slowT: 0,
    trauma: 0,
    hitStop: 0,
    banner: null,
    pendingWave: false,
    bossWave: false,
    bossDefeated: false,
    bossSummonT: 0,
    stats: { pollenEaten: 0, nearMisses: 0, timeSurvived: 0, wavesCleared: 0 },
    moth: {
      x: CFG.viewW / 2, y: CFG.viewH / 2 + 40,
      vx: 0, vy: 0, angle: -Math.PI / 2, flap: 0,
      trail: [], dashT: 0, dashCd: 0, dashX: 0, dashY: -1, dashId: 0,
      invuln: 0, shieldT: 0,
    },
    pollen: [],
    bats: [],
    boss: null,
    bloom: null,
    shieldBloom: null,
    moonpetal: null,
    bloomSpawned: false,
    shieldSpawned: false,
    petalSpawned: false,
    particles: [],
    floats: [],
    flowers: [],
    stars: [],
    fireflies: [],
  };

  // Decorative garden, fixed by the seed.
  for (let i = 0; i < 90; i++) {
    world.stars.push({ x: rng.range(0, CFG.viewW), y: rng.range(0, 600), r: rng.range(0.6, 1.8), tw: rng.range(0, TAU) });
  }
  for (let i = 0; i < 16; i++) {
    world.flowers.push({
      x: 20 + (i / 15) * (CFG.viewW - 40) + rng.range(-18, 18),
      h: rng.range(28, 66),
      color: rng.pick(FLOWER_COLORS),
      petals: rng.int(5, 6),
      sway: rng.range(0, TAU),
    });
  }
  for (let i = 0; i < 24; i++) {
    world.fireflies.push({ x: rng.range(0, CFG.viewW), y: rng.range(80, 600), phase: rng.range(0, TAU), speed: rng.range(0.3, 0.9) });
  }
  return world;
}

// ---- spawning ---------------------------------------------------------------

function farFromMoth(world, x, y, min) {
  const m = world.moth;
  return Math.hypot(x - m.x, y - m.y) >= min;
}

function spawnPollen(world, count) {
  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let ok = false;
    for (let tries = 0; tries < 40 && !ok; tries++) {
      x = world.rng.range(70, CFG.viewW - 70);
      y = world.rng.range(100, 560);
      ok = farFromMoth(world, x, y, 140);
      if (ok) {
        for (const p of world.pollen) {
          if (Math.hypot(p.x - x, p.y - y) < 80) { ok = false; break; }
        }
      }
    }
    world.pollen.push({ x, y, phase: world.rng.range(0, TAU), r: CFG.pollen.radius });
  }
}

function spawnBat(world, kind) {
  const m = world.moth;
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 30; tries++) {
    x = world.rng.range(80, CFG.viewW - 80);
    y = world.rng.range(90, 420);
    if (Math.hypot(x - m.x, y - m.y) > 220) break;
  }
  const bat = {
    kind, x, y, vx: 0, vy: 0,
    phase: world.rng.range(0, TAU),
    state: 'hover', t: world.rng.range(0.5, 1.5),
    tx: x, ty: y, angle: 0,
    nearArmed: false, nearCd: 0,
    orbit: null,
  };
  if (kind === 'spinner') {
    const f = world.rng.pick(world.flowers);
    bat.orbit = { cx: f.x, cy: CFG.groundY - 90, r: CFG.bats.spinnerRadius, ang: world.rng.range(0, TAU), speed: world.rng.range(0.9, 1.3) };
    bat.x = bat.orbit.cx + Math.cos(bat.orbit.ang) * bat.orbit.r;
    bat.y = bat.orbit.cy + Math.sin(bat.orbit.ang) * bat.orbit.r;
  }
  world.bats.push(bat);
  return bat;
}

function spawnBoss(world) {
  world.boss = {
    x: CFG.viewW / 2, y: 150, vx: 0, vy: 0,
    hp: CFG.boss.hp, maxHp: CFG.boss.hp,
    state: 'hover', t: 2.0, tx: 0, ty: 0,
    angle: Math.PI / 2, hitByDash: -1, flash: 0,
    nearArmed: false, nearCd: 0,
  };
}

export function startWave(world, n) {
  world.wave = n;
  world.waveTimer = 0;
  const comp = waveComp(n);
  world.bossWave = comp.boss;
  world.bossDefeated = false;
  world.bossSummonT = CFG.boss.summonEvery;
  world.pollen = [];
  world.bats = [];
  world.boss = null;
  world.bloom = null;
  world.shieldBloom = null;
  world.moonpetal = null;
  world.bloomSpawned = false;
  world.shieldSpawned = false;
  world.petalSpawned = false;
  spawnPollen(world, comp.pollen);
  for (let i = 0; i < comp.patrol; i++) spawnBat(world, 'patrol');
  for (let i = 0; i < comp.swoopers; i++) spawnBat(world, 'swooper');
  for (let i = 0; i < comp.spinners; i++) spawnBat(world, 'spinner');
  if (comp.boss) {
    spawnBoss(world);
    world.banner = { text: `WAVE ${n} — THE GRAND THORNBAT`, sub: 'Dash through it while it charges!', t: CFG.waves.bannerTime + 0.6, dur: CFG.waves.bannerTime + 0.6 };
  }
}

// Pickups the screenshot driver can plant on demand.
export function placeBloom(world, x, y) {
  world.bloom = { x, y, t: CFG.bloom.life };
  world.bloomSpawned = true;
}
export function placeShieldBloom(world, x, y) {
  world.shieldBloom = { x, y, t: CFG.shieldBloom.life };
  world.shieldSpawned = true;
}
export function placeMoonpetal(world, x, y) {
  world.moonpetal = { x, y, t: CFG.moonpetal.life };
  world.petalSpawned = true;
}

// ---- particles & floating text ----------------------------------------------

export function burst(world, x, y, color, count, speed = 160) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(0, TAU);
    const s = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: world.rng.range(0.35, 0.8), maxLife: 0.8,
      color, size: world.rng.range(1.5, 4),
    });
  }
}

function floatText(world, x, y, text, color, size = 20) {
  world.floats.push({ x, y, text, color, size, life: 1.1, maxLife: 1.1 });
}

// ---- scoring -----------------------------------------------------------------

function collectPollen(world, p, sfx) {
  world.score += CFG.pollen.basePoints * world.combo;
  floatText(world, p.x, p.y - 14, `+${CFG.pollen.basePoints * world.combo}`, PALETTE.pollen);
  burst(world, p.x, p.y, PALETTE.pollen, 10, 140);
  world.stats.pollenEaten++;
  world.combo = Math.min(world.combo + 1, CFG.combo.max);
  world.comboTimer = CFG.combo.window;
  world.comboPulse = 0.3;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  if (sfx) sfx.collect(world.combo);
}

export function hitMoth(world, cause, sfx) {
  const m = world.moth;
  if (m.invuln > 0 || world.over) return;
  if (m.shieldT > 0) {
    // The shield bloom eats the hit instead of a life.
    m.shieldT = 0;
    m.invuln = 1.0;
    world.trauma = Math.max(world.trauma, 0.5);
    burst(world, m.x, m.y, PALETTE.shield, 22, 260);
    floatText(world, m.x, m.y - 30, 'SHIELD SAVED YOU', PALETTE.shield, 22);
    if (sfx) sfx.shieldBreak();
    return;
  }
  world.lives -= 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.trauma = CFG.juice.shakeOnHit;
  world.hitStop = CFG.juice.hitStop;
  burst(world, m.x, m.y, PALETTE.danger, 26, 300);
  if (sfx) sfx.hit();
  if (world.demo) {
    // The title-screen demo never ends: the moth just blinks and flies on.
    world.lives = CFG.lives;
    m.invuln = CFG.moth.respawnInvuln;
    return;
  }
  if (world.lives <= 0) {
    world.over = true;
    world.deathCause = cause;
    world.banner = null; // no stale banner behind the game-over panel
    if (sfx) sfx.gameOver();
  } else {
    m.x = CFG.viewW / 2;
    m.y = CFG.viewH / 2 + 40;
    m.vx = 0;
    m.vy = 0;
    m.invuln = CFG.moth.respawnInvuln;
  }
}

export function forceHit(world, sfx) {
  world.moth.invuln = 0;
  world.moth.shieldT = 0;
  hitMoth(world, 'A thornbat got you.', sfx);
}

// ---- per-frame update ---------------------------------------------------------

export function updateWorld(world, input, dt, sfx) {
  if (world.over) return;
  world.time += dt;
  world.waveTimer += dt;
  if (!world.demo) world.stats.timeSurvived += dt;
  const m = world.moth;
  const speedFactor = world.slowT > 0 ? CFG.boss.slowFactor : 1;
  if (world.slowT > 0) world.slowT -= dt;

  // Combo meter drains; the combo resets when it empties.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (world.comboPulse > 0) world.comboPulse -= dt;
  if (m.invuln > 0) m.invuln -= dt;
  if (m.dashCd > 0) m.dashCd -= dt;
  if (m.shieldT > 0) m.shieldT -= dt;

  // --- steering ---
  const ax = input.axis();
  if (m.dashT > 0) {
    m.dashT -= dt;
    m.vx = m.dashX * CFG.moth.dashSpeed;
    m.vy = m.dashY * CFG.moth.dashSpeed;
  } else {
    m.vx += ax.x * CFG.moth.accel * dt;
    m.vy += ax.y * CFG.moth.accel * dt;
    const damp = Math.exp(-CFG.moth.damping * dt);
    m.vx *= damp;
    m.vy *= damp;
    const sp = Math.hypot(m.vx, m.vy);
    if (sp > CFG.moth.maxSpeed) {
      m.vx = (m.vx / sp) * CFG.moth.maxSpeed;
      m.vy = (m.vy / sp) * CFG.moth.maxSpeed;
    }
  }
  if (input.take('dash') && m.dashCd <= 0 && m.dashT <= 0) {
    const dx = ax.x !== 0 || ax.y !== 0 ? ax.x : Math.cos(m.angle);
    const dy = ax.x !== 0 || ax.y !== 0 ? ax.y : Math.sin(m.angle);
    const len = Math.hypot(dx, dy) || 1;
    m.dashX = dx / len;
    m.dashY = dy / len;
    m.dashT = CFG.moth.dashTime;
    m.dashCd = CFG.moth.dashCooldown;
    m.invuln = Math.max(m.invuln, CFG.moth.dashInvuln);
    m.dashId += 1;
    burst(world, m.x, m.y, PALETTE.mothGlow, 8, 120);
    if (sfx) sfx.dash();
  }
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  m.x = Math.max(24, Math.min(CFG.viewW - 24, m.x));
  m.y = Math.max(24, Math.min(CFG.groundY - 18, m.y));
  const speed = Math.hypot(m.vx, m.vy);
  if (speed > 40) {
    const target = Math.atan2(m.vy, m.vx);
    let diff = target - m.angle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    m.angle += diff * Math.min(1, dt * 14);
  }
  m.flap += dt * (6 + speed * 0.03);
  m.trail.push({ x: m.x, y: m.y });
  if (m.trail.length > 16) m.trail.shift();

  // --- pickups grow into the wave on a schedule ---
  if (!world.bloomSpawned && world.waveTimer > CFG.bloom.spawnAfter && world.pollen.length > 0) {
    const near = world.bats.length > 0 ? world.rng.pick(world.bats) : null;
    const bx = near ? Math.max(70, Math.min(CFG.viewW - 70, near.x + world.rng.range(-160, 160))) : world.rng.range(120, CFG.viewW - 120);
    const by = near ? Math.max(110, Math.min(520, near.y + world.rng.range(-120, 120))) : world.rng.range(140, 480);
    placeBloom(world, bx, by);
  }
  if (!world.shieldSpawned && world.wave >= CFG.shieldBloom.firstWave && world.waveTimer > CFG.shieldBloom.spawnAfter) {
    placeShieldBloom(world, world.rng.range(120, CFG.viewW - 120), world.rng.range(140, 480));
  }
  if (!world.petalSpawned && world.wave >= CFG.moonpetal.firstWave && world.waveTimer > CFG.moonpetal.spawnAfter) {
    placeMoonpetal(world, world.rng.range(120, CFG.viewW - 120), world.rng.range(140, 480));
  }
  for (const key of ['bloom', 'shieldBloom', 'moonpetal']) {
    const p = world[key];
    if (p) {
      p.t -= dt;
      if (p.t <= 0) world[key] = null;
    }
  }

  // --- bats ---
  const batSpeed = (1 + (world.wave - 1) * CFG.bats.patrolPerWave) * speedFactor;
  for (const b of world.bats) {
    b.t -= dt;
    if (b.nearCd > 0) b.nearCd -= dt;
    if (b.kind === 'patrol') {
      const dx = m.x - b.x;
      const dy = m.y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = 26 * batSpeed;
      b.vx += (dx / d) * pull * dt + Math.cos(world.time * 1.7 + b.phase) * 34 * dt;
      b.vy += (dy / d) * pull * dt + Math.sin(world.time * 1.3 + b.phase) * 34 * dt;
      const bs = Math.hypot(b.vx, b.vy);
      const cap = CFG.bats.patrolBase * batSpeed;
      if (bs > cap) { b.vx = (b.vx / bs) * cap; b.vy = (b.vy / bs) * cap; }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle = Math.atan2(b.vy, b.vx);
    } else if (b.kind === 'swooper') {
      if (b.state === 'hover') {
        const hx = m.x;
        const hy = Math.max(90, m.y - 190);
        b.x += (hx - b.x) * dt * 1.4;
        b.y += (hy - b.y) * dt * 1.4;
        if (b.t <= 0) { b.state = 'telegraph'; b.t = 0.55; b.tx = m.x; b.ty = m.y; }
      } else if (b.state === 'telegraph') {
        b.x += Math.sin(world.time * 40) * 14 * dt;
        if (b.t <= 0) {
          b.state = 'dive';
          b.t = 0.7;
          const dx = b.tx - b.x;
          const dy = b.ty - b.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx = (dx / d) * CFG.bats.swooperDiveSpeed * speedFactor;
          b.vy = (dy / d) * CFG.bats.swooperDiveSpeed * speedFactor;
          b.angle = Math.atan2(b.vy, b.vx);
        }
      } else if (b.state === 'dive') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.t <= 0 || b.y > CFG.groundY - 40) { b.state = 'recover'; b.t = 0.9; }
      } else {
        b.y -= 60 * dt;
        b.x += (m.x - b.x) * dt * 0.5;
        if (b.t <= 0) { b.state = 'hover'; b.t = world.rng.range(0.9, 1.6); }
      }
    } else if (b.kind === 'spinner' && b.orbit) {
      b.orbit.ang += b.orbit.speed * batSpeed * dt;
      b.x = b.orbit.cx + Math.cos(b.orbit.ang) * b.orbit.r;
      b.y = b.orbit.cy + Math.sin(b.orbit.ang) * b.orbit.r;
      b.angle = b.orbit.ang + Math.PI / 2;
    }
    b.x = Math.max(20, Math.min(CFG.viewW - 20, b.x));
    b.y = Math.max(50, Math.min(CFG.groundY - 30, b.y));
  }

  // --- the Grand Thornbat (boss waves) ---
  const boss = world.boss;
  if (boss) {
    boss.t -= dt;
    if (boss.flash > 0) boss.flash -= dt;
    if (boss.nearCd > 0) boss.nearCd -= dt;
    if (boss.state === 'hover') {
      const dx = m.x - boss.x;
      const dy = (m.y - 60) - boss.y;
      const d = Math.hypot(dx, dy) || 1;
      boss.x += (dx / d) * CFG.boss.hoverSpeed * speedFactor * dt;
      boss.y += (dy / d) * CFG.boss.hoverSpeed * speedFactor * dt * 0.6;
      boss.angle = Math.atan2(dy, dx);
      if (boss.t <= 0) { boss.state = 'telegraph'; boss.t = CFG.boss.telegraphTime; boss.tx = m.x; boss.ty = m.y; }
    } else if (boss.state === 'telegraph') {
      boss.x += Math.sin(world.time * 30) * 10 * dt;
      if (boss.t <= 0) {
        boss.state = 'charge';
        boss.t = CFG.boss.chargeTime;
        const dx = boss.tx - boss.x;
        const dy = boss.ty - boss.y;
        const d = Math.hypot(dx, dy) || 1;
        boss.vx = (dx / d) * CFG.boss.chargeSpeed;
        boss.vy = (dy / d) * CFG.boss.chargeSpeed;
        boss.angle = Math.atan2(boss.vy, boss.vx);
      }
    } else if (boss.state === 'charge') {
      boss.x += boss.vx * dt;
      boss.y += boss.vy * dt;
      if (boss.t <= 0) { boss.state = 'recover'; boss.t = CFG.boss.recoverTime; }
    } else if (boss.state === 'recover') {
      boss.y -= 40 * dt;
      if (boss.t <= 0) { boss.state = 'hover'; boss.t = world.rng.range(2.2, 3.2); }
    } else if (boss.state === 'stunned') {
      if (boss.t <= 0) { boss.state = 'hover'; boss.t = 1.2; }
    }
    boss.x = Math.max(60, Math.min(CFG.viewW - 60, boss.x));
    boss.y = Math.max(80, Math.min(CFG.groundY - 60, boss.y));
    // The boss calls in swoopers while it lives.
    world.bossSummonT -= dt;
    if (world.bossSummonT <= 0 && world.bats.filter((b) => b.kind === 'swooper').length < 2) {
      spawnBat(world, 'swooper');
      world.bossSummonT = CFG.boss.summonEvery;
    }
  }

  // --- pollen & pickups: collection ---
  for (let i = world.pollen.length - 1; i >= 0; i--) {
    const p = world.pollen[i];
    if (Math.hypot(p.x - m.x, p.y - m.y) < CFG.pollen.collectDist) {
      world.pollen.splice(i, 1);
      collectPollen(world, p, sfx);
    }
  }
  const eatPickup = (key, points, label, color, apply) => {
    const p = world[key];
    if (!p) return;
    if (Math.hypot(p.x - m.x, p.y - m.y) < 36) {
      world[key] = null;
      world.score += points;
      floatText(world, p.x, p.y - 16, label, color, 24);
      burst(world, p.x, p.y, color, 18, 220);
      apply();
    }
  };
  eatPickup('bloom', CFG.bloom.points, `+${CFG.bloom.points} GOLDEN BLOOM`, PALETTE.bloom, () => { if (sfx) sfx.bloom(); });
  eatPickup('shieldBloom', CFG.shieldBloom.points, `+${CFG.shieldBloom.points} SHIELD!`, PALETTE.shield, () => {
    m.shieldT = CFG.shieldBloom.shieldTime;
    if (sfx) sfx.shieldGet();
  });
  eatPickup('moonpetal', CFG.moonpetal.points, `+${CFG.moonpetal.points} SLOW TIME!`, PALETTE.moonpetal, () => {
    world.slowT = CFG.moonpetal.slowTime;
    if (sfx) sfx.slowGet();
  });

  // --- bat contact, near misses, boss contact ---
  const checkNearMiss = (ent, radius, label) => {
    const d = Math.hypot(ent.x - m.x, ent.y - m.y);
    if (d < radius + CFG.moth.radius) {
      if (m.invuln > 0) return 'dodged';
      hitMoth(world, label, sfx);
      return 'hit';
    }
    if (d < CFG.nearMiss.armDist + radius) ent.nearArmed = true;
    else if (ent.nearArmed && d > CFG.nearMiss.clearDist + radius && ent.nearCd <= 0) {
      ent.nearArmed = false;
      ent.nearCd = CFG.nearMiss.cooldown;
      const pts = CFG.nearMiss.basePoints * world.combo;
      world.score += pts;
      world.stats.nearMisses++;
      floatText(world, m.x, m.y - 28, `NEAR MISS +${pts}`, PALETTE.cyan, 20);
      if (sfx) sfx.nearMiss();
    }
    return 'none';
  };
  for (const b of world.bats) {
    if (world.over) break;
    checkNearMiss(b, 15, 'A thornbat got you.');
  }
  if (boss && !world.over) {
    const d = Math.hypot(boss.x - m.x, boss.y - m.y);
    if (d < CFG.boss.radius + CFG.moth.radius) {
      if (m.invuln > 0 && boss.hitByDash !== m.dashId && m.dashT > 0) {
        // Dashed straight through the boss: it takes a hit.
        boss.hitByDash = m.dashId;
        boss.hp -= 1;
        boss.flash = 0.25;
        boss.state = 'stunned';
        boss.t = 1.0;
        world.score += CFG.boss.dashHitPoints;
        floatText(world, boss.x, boss.y - 56, `+${CFG.boss.dashHitPoints} DASH HIT!`, PALETTE.gold, 24);
        burst(world, boss.x, boss.y, PALETTE.gold, 24, 300);
        world.trauma = Math.max(world.trauma, CFG.juice.shakeOnBossHit);
        world.hitStop = CFG.juice.hitStopBoss;
        if (sfx) sfx.bossHit();
        if (boss.hp <= 0) {
          world.boss = null;
          world.bossDefeated = true;
          world.score += CFG.boss.defeatPoints;
          burst(world, boss.x, boss.y, PALETTE.bloom, 60, 420);
          burst(world, boss.x, boss.y, PALETTE.danger, 30, 300);
          world.banner = { text: `GRAND THORNBAT DOWN! +${CFG.boss.defeatPoints}`, sub: '', t: CFG.waves.bannerTime, dur: CFG.waves.bannerTime };
          if (sfx) sfx.bossDie();
        }
      } else if (m.invuln <= 0) {
        hitMoth(world, 'The Grand Thornbat got you.', sfx);
      }
    } else {
      checkNearMiss(boss, CFG.boss.radius, 'The Grand Thornbat got you.');
    }
  }

  // --- particles & floats ---
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }

  // --- wave clear ---
  const cleared = world.pollen.length === 0 && (!world.bossWave || world.bossDefeated) && !world.pendingWave;
  if (cleared && !world.over) {
    const bonus = CFG.waves.clearBonusPerWave * world.wave;
    world.score += bonus;
    world.stats.wavesCleared++;
    world.banner = { text: `WAVE ${world.wave} CLEAR!  +${bonus}`, sub: '', t: CFG.waves.bannerTime, dur: CFG.waves.bannerTime };
    world.pendingWave = true;
    if (sfx) sfx.waveClear();
  }
  if (world.banner) {
    world.banner.t -= dt;
    if (world.banner.t <= 0) {
      world.banner = null;
      if (world.pendingWave) {
        world.pendingWave = false;
        startWave(world, world.wave + 1);
      }
    }
  }

  // --- juice decay ---
  if (world.trauma > 0) world.trauma = Math.max(0, world.trauma - CFG.juice.shakeDecay * dt);
  if (world.hitStop > 0) world.hitStop -= dt;
}
