// MOTHLIGHT — the canvas painter: garden, entities, HUD, banners, screens.
// One draw() call renders a whole frame from the world; the painter never
// mutates the world. The moth's invulnerability blink is applied as the
// alpha of the whole moth drawing, after the glow is set up.

import { CFG, PALETTE } from './config.js';

const TAU = Math.PI * 2;

function pad6(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---- background ---------------------------------------------------------------

function drawGarden(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.viewH);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);

  // Stars, gently twinkling.
  for (const s of world.stars) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(world.time * 1.5 + s.tw);
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, upper right, with craters.
  ctx.save();
  ctx.shadowColor = PALETTE.moon;
  ctx.shadowBlur = 46;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1090, 110, 62, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.moonCrater;
  ctx.beginPath();
  ctx.arc(1068, 92, 11, 0, TAU);
  ctx.arc(1112, 128, 14, 0, TAU);
  ctx.arc(1096, 82, 7, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Fireflies drifting through the garden.
  for (const f of world.fireflies) {
    const fx = f.x + Math.sin(world.time * f.speed + f.phase) * 22;
    const fy = f.y + Math.cos(world.time * f.speed * 0.8 + f.phase) * 14;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(world.time * 2 + f.phase * 3);
    ctx.fillStyle = '#c9f29b';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The lawn and its flowers.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, CFG.groundY, CFG.viewW, CFG.viewH - CFG.groundY);
  ctx.strokeStyle = PALETTE.groundLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, CFG.groundY);
  ctx.lineTo(CFG.viewW, CFG.groundY);
  ctx.stroke();
  for (const f of world.flowers) {
    const sway = Math.sin(world.time * 0.8 + f.sway) * 4;
    const topX = f.x + sway;
    const topY = CFG.groundY - f.h;
    ctx.strokeStyle = '#3f8f5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x, CFG.groundY + 4);
    ctx.quadraticCurveTo(f.x + sway * 0.5, CFG.groundY - f.h * 0.5, topX, topY);
    ctx.stroke();
    ctx.fillStyle = f.color;
    for (let i = 0; i < f.petals; i++) {
      const a = (i / f.petals) * TAU;
      ctx.beginPath();
      ctx.arc(topX + Math.cos(a) * 5, topY + Math.sin(a) * 5, 4, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(topX, topY, 3.4, 0, TAU);
    ctx.fill();
  }
}

// ---- entities -----------------------------------------------------------------

function drawPollen(ctx, world) {
  for (const p of world.pollen) {
    const bob = Math.sin(world.time * 2.2 + p.phase) * CFG.pollen.bobAmp;
    const y = p.y + bob;
    ctx.save();
    ctx.shadowColor = PALETTE.pollen;
    ctx.shadowBlur = 18;
    ctx.fillStyle = PALETTE.pollen;
    ctx.beginPath();
    ctx.arc(p.x, y, p.r, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.pollenCore;
    ctx.beginPath();
    ctx.arc(p.x, y, p.r * 0.45, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawPickup(ctx, x, y, t, life, color, core, label) {
  const r = 20 * (1 + Math.sin(t * 6) * 0.06);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 9, 0, TAU);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Countdown ring: the pickup wilts when the ring closes.
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + TAU * (t / life));
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(t)}s`, x, y + 48);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.globalAlpha = 0.95;
  ctx.fillText(label, x, y - 40);
  ctx.restore();
}

function drawPickups(ctx, world) {
  if (world.bloom) {
    drawPickup(ctx, world.bloom.x, world.bloom.y, world.bloom.t, CFG.bloom.life, PALETTE.bloom, PALETTE.bloomCore, 'GOLDEN BLOOM · 250');
  }
  if (world.shieldBloom) {
    drawPickup(ctx, world.shieldBloom.x, world.shieldBloom.y, world.shieldBloom.t, CFG.shieldBloom.life, PALETTE.shield, PALETTE.shieldCore, 'SHIELD BLOOM · 150');
  }
  if (world.moonpetal) {
    drawPickup(ctx, world.moonpetal.x, world.moonpetal.y, world.moonpetal.t, CFG.moonpetal.life, PALETTE.moonpetal, PALETTE.moonpetalCore, 'MOONPETAL · SLOW TIME');
  }
}

function drawBat(ctx, x, y, angle, scale, eyeColor, flash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = flash > 0 ? '#5a2a35' : PALETTE.bat;
  // Wings.
  ctx.fillStyle = PALETTE.batWing;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-16, -22, -30, -6);
  ctx.quadraticCurveTo(-14, -2, 0, 2);
  ctx.quadraticCurveTo(14, -2, 30, -6);
  ctx.quadraticCurveTo(16, -22, 0, 0);
  ctx.fill();
  // Body.
  ctx.fillStyle = flash > 0 ? '#7a3a45' : PALETTE.bat;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9, 0, 0, TAU);
  ctx.fill();
  // Ears.
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-11, -15);
  ctx.lineTo(-4, -8);
  ctx.moveTo(8, -6);
  ctx.lineTo(11, -15);
  ctx.lineTo(4, -8);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(-5, -1, 2.6, 0, TAU);
  ctx.arc(5, -1, 2.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBats(ctx, world) {
  for (const b of world.bats) {
    if (b.kind === 'swooper' && b.state === 'telegraph') {
      // The red dashed telegraph: where the dive is going.
      ctx.save();
      ctx.strokeStyle = PALETTE.danger;
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(world.time * 30);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.tx, b.ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawBat(ctx, b.x, b.y, b.angle, b.kind === 'spinner' ? 0.9 : 1, PALETTE.batEye, 0);
  }
}

function drawBoss(ctx, world) {
  const boss = world.boss;
  if (!boss) return;
  if (boss.state === 'telegraph') {
    ctx.save();
    ctx.strokeStyle = PALETTE.bossEye;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 30);
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(boss.tx, boss.ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // Boss aura.
  ctx.save();
  ctx.shadowColor = PALETTE.bossEye;
  ctx.shadowBlur = 34;
  drawBat(ctx, boss.x, boss.y, boss.angle, 3.1, PALETTE.bossEye, boss.flash);
  ctx.restore();
  // HP pips above the boss.
  for (let i = 0; i < boss.maxHp; i++) {
    ctx.save();
    ctx.fillStyle = i < boss.hp ? PALETTE.bossEye : 'rgba(255,46,77,0.25)';
    ctx.beginPath();
    ctx.arc(boss.x - 26 + i * 26, boss.y - 62, 7, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GRAND THORNBAT', boss.x, boss.y - 74);
  ctx.restore();
}

function drawMoth(ctx, world) {
  const m = world.moth;
  // Light trail.
  for (let i = 0; i < m.trail.length; i++) {
    const p = m.trail[i];
    const a = (i / m.trail.length) * 0.5;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.mothGlow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3 + (i / m.trail.length) * 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Invulnerability blink: one alpha for the whole moth, set after the glow.
  let alpha = 1;
  if (m.invuln > 0) alpha = 0.45 + 0.35 * Math.sin(world.time * 28);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  ctx.globalAlpha = alpha;
  ctx.shadowColor = PALETTE.mothGlow;
  ctx.shadowBlur = 26;
  // Wings flap with speed.
  const flap = Math.sin(m.flap) * 0.85;
  ctx.fillStyle = PALETTE.mothWing;
  ctx.beginPath();
  ctx.ellipse(-4, -13 - flap * 4, 15, 9 + flap * 5, -0.5, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, 13 + flap * 4, 15, 9 + flap * 5, 0.5, 0, TAU);
  ctx.fill();
  // Body.
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 8, 0, 0, TAU);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = PALETTE.mothBody;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -3);
  ctx.quadraticCurveTo(24, -10, 27, -16);
  ctx.moveTo(14, 3);
  ctx.quadraticCurveTo(24, 10, 27, 16);
  ctx.stroke();
  // Eye.
  ctx.fillStyle = '#2a2140';
  ctx.beginPath();
  ctx.arc(11, 0, 2.6, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Shield ring.
  if (m.shieldT > 0) {
    ctx.save();
    ctx.strokeStyle = PALETTE.shield;
    ctx.globalAlpha = 0.65 + 0.3 * Math.sin(world.time * 6);
    ctx.lineWidth = 3;
    ctx.shadowColor = PALETTE.shield;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 30 + Math.sin(world.time * 6) * 2, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Dash cooldown arc under the moth.
  if (m.dashCd > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(232,236,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(m.x, m.y + 30, 10, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - m.dashCd / CFG.moth.dashCooldown));
    ctx.stroke();
    ctx.restore();
  } else if (m.dashT <= 0) {
    ctx.save();
    ctx.fillStyle = PALETTE.mothGlow;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(m.x, m.y + 30, 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloats(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = `bold ${f.size}px system-ui, sans-serif`;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

// ---- HUD ----------------------------------------------------------------------

function drawMothIcon(ctx, x, y, scale, dim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = dim ? 0.25 : 1;
  ctx.fillStyle = PALETTE.mothWing;
  ctx.beginPath();
  ctx.ellipse(-3, -6, 8, 5, -0.4, 0, TAU);
  ctx.ellipse(-3, 6, 8, 5, 0.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 4.5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, muted) {
  ctx.save();
  // Lives, top-left.
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 28, 30);
  for (let i = 0; i < CFG.lives; i++) {
    drawMothIcon(ctx, 44 + i * 40, 56, 1.15, i >= world.lives);
  }
  if (world.moth.shieldT > 0) {
    ctx.fillStyle = PALETTE.shield;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`SHIELD ${Math.ceil(world.moth.shieldT)}s`, 28, 92);
  }

  // Score, top-centre, with the big combo readout beneath it.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SCORE', CFG.viewW / 2, 30);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(pad6(world.score), CFG.viewW / 2, 70);
  // Combo bar.
  const barW = 170;
  const barX = CFG.viewW / 2 - barW / 2;
  ctx.fillStyle = 'rgba(232,236,255,0.22)';
  ctx.fillRect(barX, 82, barW, 9);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(barX, 82, barW * Math.max(0, world.comboTimer / CFG.combo.window), 9);
  // The combo multiplier, big and glowing, pulsing when it grows.
  const pulse = 1 + Math.max(0, world.comboPulse) * 1.1;
  ctx.save();
  ctx.translate(CFG.viewW / 2, 122);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = world.combo >= 4 ? PALETTE.gold : PALETTE.hudText;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = world.combo >= 4 ? 16 : 0;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`COMBO ×${world.combo}`, 0, 0);
  ctx.restore();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`BEST ${pad6(world.best)}`, CFG.viewW / 2, 146);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('WAVE', CFG.viewW - 28, 30);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(String(world.wave), CFG.viewW - 28, 70);
  if (world.bossWave && world.boss) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('BOSS WAVE', CFG.viewW - 28, 92);
  }
  if (world.slowT > 0) {
    ctx.fillStyle = PALETTE.moonpetal;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`SLOW TIME ${Math.ceil(world.slowT)}s`, CFG.viewW - 28, world.bossWave && world.boss ? 114 : 92);
  }
  if (muted) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MUTED (M)', 28, CFG.viewH - 18);
  }
  ctx.restore();
}

// ---- banners & screens ---------------------------------------------------------

function drawBanner(ctx, world) {
  const b = world.banner;
  if (!b) return;
  const a = Math.min(1, b.t / 0.4, (b.dur - b.t) / 0.25 + 0.6);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 18;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(b.text, CFG.viewW / 2, 240);
  if (b.sub) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(b.sub, CFG.viewW / 2, 276);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = PALETTE.panelBg;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, world) {
  panel(ctx, 130, 160, 1020, 420);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 22;
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText('MOTHLIGHT', CFG.viewW / 2, 268);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '32px system-ui, sans-serif';
  ctx.fillText('A glowmoth. A night garden. Dinner is glowing.', CFG.viewW / 2, 322);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      SPACE — dash through danger', CFG.viewW / 2, 372);
  ctx.fillText('Eat pollen to build a combo · dodge the thornbats', CFG.viewW / 2, 404);
  ctx.fillText('Golden blooms are worth 250 — they grow near the bats', CFG.viewW / 2, 436);
  ctx.fillStyle = PALETTE.shield;
  ctx.fillText('Shield blooms block one hit · Moonpetals slow time · Every 5th wave: the Grand Thornbat', CFG.viewW / 2, 468);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('Graze a bat without touching it for a NEAR MISS bonus', CFG.viewW / 2, 500);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('P — pause      M — mute', CFG.viewW / 2, 532);
  ctx.fillStyle = '#3ddc84';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.fillText('ENTER or CLICK to play', CFG.viewW / 2, 566);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 28, 0.55)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  panel(ctx, 440, 260, 400, 200);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', CFG.viewW / 2, 350);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('P or Esc to fly on', CFG.viewW / 2, 400);
  ctx.restore();
}

function drawGameOver(ctx, world, isNewBest) {
  panel(ctx, 200, 160, 880, 460);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 20;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GAME OVER', CFG.viewW / 2, 256);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', CFG.viewW / 2, 302);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(pad6(world.score), CFG.viewW / 2, 370);
  if (isNewBest) {
    ctx.fillStyle = '#3ddc84';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('NEW BEST!', CFG.viewW / 2, 412);
  }
  ctx.fillStyle = '#3ddc84';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`You reached wave ${world.wave}`, CFG.viewW / 2, 450);
  // The run's stats, so every death tells you what to beat next time.
  const s = world.stats;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    `Pollen ${s.pollenEaten}    Best combo ×${world.bestCombo}    Near misses ${s.nearMisses}    Time ${fmtTime(s.timeSurvived)}`,
    CFG.viewW / 2, 490,
  );
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(world.deathCause, CFG.viewW / 2, 528);
  ctx.fillStyle = '#3ddc84';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.fillText('ENTER or CLICK to fly again', CFG.viewW / 2, 596);
  ctx.restore();
}

// ---- main entry ------------------------------------------------------------------

export function draw(ctx, world, screen, opts = {}) {
  ctx.save();
  // Screen shake: a trauma-squared offset that decays in updateWorld.
  if (world.trauma > 0) {
    const mag = world.trauma * world.trauma * 15;
    ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
  }
  drawGarden(ctx, world);
  drawPollen(ctx, world);
  drawPickups(ctx, world);
  drawBats(ctx, world);
  drawBoss(ctx, world);
  drawMoth(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  ctx.restore();

  // Slow-time washes the edges violet.
  if (world.slowT > 0) {
    const g = ctx.createRadialGradient(
      CFG.viewW / 2, CFG.viewH / 2, CFG.viewH * 0.42,
      CFG.viewW / 2, CFG.viewH / 2, CFG.viewH * 0.85,
    );
    g.addColorStop(0, 'rgba(197,140,255,0)');
    g.addColorStop(1, 'rgba(197,140,255,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  }

  drawHud(ctx, world, opts.muted);
  drawBanner(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  else if (screen === 'paused') drawPaused(ctx);
  else if (screen === 'over') drawGameOver(ctx, world, opts.isNewBest);
}
