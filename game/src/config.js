// MOTHLIGHT — tuning constants and palette (round 3).
// One file holds every number a designer would tweak, so the balance of the
// whole game can be read (and changed) here without touching the logic.

export const CFG = {
  viewW: 1280,
  viewH: 720,
  groundY: 632, // flowers and the dark lawn start here

  moth: {
    radius: 16,
    accel: 2600,
    maxSpeed: 385,
    damping: 3.6, // exponential velocity decay per second with no input
    dashSpeed: 960,
    dashTime: 0.16,
    dashInvuln: 0.45,
    dashCooldown: 1.15,
    respawnInvuln: 1.4,
  },

  pollen: {
    radius: 10,
    collectDist: 30, // moth centre to pollen centre
    basePoints: 10,
    bobAmp: 5,
  },

  combo: {
    window: 2.5, // seconds before the combo meter drains out
    max: 8,
  },

  bloom: {
    points: 250,
    spawnAfter: 4.0, // seconds into a wave before the golden bloom grows
    life: 7.0,
  },

  shieldBloom: {
    points: 150,
    spawnAfter: 8.0,
    life: 9.0,
    shieldTime: 8.0, // seconds of one-hit protection once eaten
    firstWave: 2,
  },

  moonpetal: {
    points: 100,
    spawnAfter: 6.0,
    life: 8.0,
    slowTime: 5.0, // seconds all bats run at slowFactor
    slowFactor: 0.45,
    firstWave: 3,
  },

  nearMiss: {
    armDist: 72, // a bat this close arms a near miss
    clearDist: 135, // ...paid out once it pulls away this far
    basePoints: 5,
    cooldown: 1.5,
  },

  bats: {
    patrolBase: 72,
    patrolPerWave: 0.09, // +9% speed per wave
    patrolCountBase: 2,
    patrolCountCap: 7,
    swooperFirstWave: 3,
    swooperMax: 3,
    swooperDiveSpeed: 540,
    spinnerFirstWave: 5,
    spinnerMax: 2,
    spinnerRadius: 95,
  },

  boss: {
    everyWave: 5, // wave 5, 10, 15... is a Grand Thornbat wave
    hp: 3,
    radius: 46,
    hoverSpeed: 85,
    telegraphTime: 0.7,
    chargeSpeed: 640,
    chargeTime: 0.55,
    recoverTime: 0.9,
    summonEvery: 6.0,
    defeatPoints: 500,
    dashHitPoints: 100,
  },

  waves: {
    pollenBase: 6,
    pollenPerWave: 1,
    pollenCap: 14,
    clearBonusPerWave: 25,
    bannerTime: 1.6,
  },

  juice: {
    shakeOnHit: 1.0,
    shakeOnBossHit: 0.6,
    shakeDecay: 2.2,
    hitStop: 0.09, // seconds the world freezes on a hit
    hitStopBoss: 0.14,
  },

  lives: 3,
};

export const PALETTE = {
  skyTop: '#0a0f2e',
  skyBottom: '#182052',
  ground: '#0d2b1a',
  groundLine: '#2c6b45',
  moon: '#f5eeda',
  moonCrater: '#e2d5ae',
  star: '#dfe6ff',
  pollen: '#ffd76a',
  pollenCore: '#fff3c4',
  bloom: '#ffb52e',
  bloomCore: '#ffe9a8',
  shield: '#9fd8ff',
  shieldCore: '#eaf7ff',
  moonpetal: '#c58cff',
  moonpetalCore: '#efd9ff',
  bat: '#1c1426',
  batWing: '#241a33',
  batEye: '#ff4d5e',
  bossEye: '#ff2e4d',
  mothBody: '#fff3c4',
  mothWing: '#ffe9a8',
  mothGlow: '#ffdf6e',
  hudText: '#e8ecff',
  hudDim: '#8b93c9',
  gold: '#ffd76a',
  cyan: '#7fe7ff',
  danger: '#ff5d6e',
  panelBg: 'rgba(8, 12, 38, 0.88)',
  panelEdge: '#8a6d2f',
};
