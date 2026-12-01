// MOTHLIGHT tuning + palette. One place holds every number the game plays by,
// so the feel can be retuned without touching the logic in world.js.
export const CFG = {
  field: { w: 960, h: 540 },
  groundY: 472,

  moth: {
    radius: 14,
    accel: 2600,
    maxSpeed: 305,
    damp: 6.0, // exponential velocity damping when no key is held
    dashSpeed: 640,
    dashTime: 0.16, // how long the dash burst lasts
    dashInvuln: 0.45, // invulnerability granted by a dash
    dashCooldown: 1.15,
    hitInvuln: 1.4, // invulnerability after taking a hit
  },

  pollen: {
    radius: 9,
    collectDist: 30,
    baseScore: 10,
    comboWindow: 2.5, // seconds to keep the combo alive
    comboMax: 8,
  },

  bloom: {
    value: 250,
    spawnAt: 4.0, // seconds into a wave before the golden bloom appears
    life: 7.0, // seconds a bloom stays before it wilts
    radius: 17,
    collectDist: 38,
  },

  lives: 3,
  waveBonus: 25, // points per wave on a wave clear
  clearBanner: 1.7, // seconds the WAVE N CLEAR banner stays up

  bats: {
    baseSpeed: 62,
    speedPerWave: 1.09, // bat speed multiplier per wave
    patrolBase: 1, // wave 1 has patrolBase + 1 patrol bats
    patrolCap: 7,
    pollenBase: 5, // wave 1 has pollenBase + 1 pollen
    pollenCap: 14,
    swooperFromWave: 3,
    swooperCap: 3,
    spinnerFromWave: 5,
    spinnerCap: 2,
    hitDist: 26, // moth/bat collision distance
    swoopHover: 1.25, // seconds a swooper hovers before telegraphing
    swoopTelegraph: 0.55, // seconds of red dashed telegraph before the dive
    swoopSpeed: 430,
    spinnerRadius: 72,
    spinnerSpeed: 1.7, // radians per second around its flower
  },

  // Ambient garden dressing (pure decoration, no gameplay effect).
  stars: 90,
  fireflies: 14,
  flowers: 16,
};

export const PALETTE = {
  skyTop: '#0a0f2e',
  skyBottom: '#1b2249',
  ground: '#0d241a',
  groundLine: '#2c5a3c',
  moon: '#f6eec9',
  moonGlow: 'rgba(246, 238, 201, 0.22)',
  pollen: '#ffd75e',
  pollenCore: '#fff3b0',
  bloomPetal: '#ff9d00',
  bloomCore: '#ffe9a8',
  mothBody: '#ffe9a8',
  mothWing: '#fff6d8',
  mothWingEdge: '#f2c94c',
  mothGlow: 'rgba(255, 215, 94, 0.20)',
  batBody: '#241d3a',
  batWing: '#17122c',
  batEye: '#ff5566',
  hud: '#e8ecff',
  hudDim: '#8a93b8',
  gold: '#ffd75e',
  green: '#5df2a6',
  red: '#ff6b7a',
  panel: 'rgba(9, 13, 38, 0.86)',
  panelBorder: '#8a7a3a',
  flowerColors: ['#b48cff', '#7ec8ff', '#ffd75e', '#ff9ecf', '#c9a2ff'],
};
