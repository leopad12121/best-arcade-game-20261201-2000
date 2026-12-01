// Canvas painter for MOTHLIGHT. Everything the player sees is drawn here from
// the world state: garden, moth, bats, pollen, HUD and the four screens.
// No game logic lives in this file.
import { CFG, PALETTE } from './config.js';

const { w, h } = CFG.field;

function rr(ctx, x, y, rw, rh, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + rw, y, x + rw, y + rh, r);
  ctx.arcTo(x + rw, y + rh, x, y + rh, r);
  ctx.arcTo(x, y + rh, x, y, r);
  ctx.arcTo(x, y, x + rw, y, r);
  ctx.closePath();
}

function glowDot(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawGarden(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, CFG.groundY + 2);

  // Stars, gently twinkling.
  for (const s of world.stars) {
    ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * s.speed + s.phase));
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo, top right.
  const moon = world.moon;
  glowDot(ctx, moon.x, moon.y, 110, PALETTE.moonGlow, 1);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 175, 120, 0.5)';
  ctx.beginPath();
  ctx.arc(moon.x - 12, moon.y - 8, 8, 0, Math.PI * 2);
  ctx.arc(moon.x + 10, moon.y + 12, 6, 0, Math.PI * 2);
  ctx.arc(moon.x + 16, moon.y - 14, 5, 0, Math.PI * 2);
  ctx.fill();

  // Drifting fireflies.
  for (const f of world.fireflies) {
    const fx = f.x + Math.sin(world.time * f.speed + f.phase) * f.drift;
    const fy = f.y + Math.cos(world.time * f.speed * 0.8 + f.phase) * f.drift * 0.6;
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(world.time * 2.2 + f.phase * 3));
    glowDot(ctx, fx, fy, 7, 'rgba(190, 255, 150, 0.8)', a);
    ctx.fillStyle = '#d8ffb0';
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Ground strip with glowing flowers along the bottom.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, CFG.groundY, w, h - CFG.groundY);
  ctx.fillStyle = PALETTE.groundLine;
  ctx.fillRect(0, CFG.groundY, w, 3);
  for (const f of world.flowers) {
    const sway = Math.sin(world.time * 0.9 + f.sway) * 3;
    const topX = f.x + sway;
    const topY = f.y - f.h;
    ctx.strokeStyle = '#2c6a44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.quadraticCurveTo(f.x + sway * 0.5, f.y - f.h * 0.6, topX, topY);
    ctx.stroke();
    ctx.fillStyle = f.color;
    for (let i = 0; i < f.petals; i++) {
      const a = (i / f.petals) * Math.PI * 2 + f.sway;
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(a) * 5, topY + Math.sin(a) * 5, 4, 2.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(topX, topY, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPollen(ctx, world) {
  for (const p of world.pollen) {
    const bob = Math.sin(world.time * p.bob + p.phase) * 3;
    const pulse = 0.75 + 0.25 * Math.sin(world.time * 3 + p.phase);
    glowDot(ctx, p.x, p.y + bob, 26 * pulse, 'rgba(255, 215, 94, 0.55)', 1);
    ctx.fillStyle = PALETTE.pollenCore;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.pollen;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBloom(ctx, world) {
  const b = world.bloom;
  if (!b) return;
  const pulse = 1 + 0.08 * Math.sin(world.time * 5 + b.phase);
  glowDot(ctx, b.x, b.y, 64 * pulse, 'rgba(255, 158, 0, 0.5)', 1);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.bloomPetal;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + world.time * 0.3;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 13, Math.sin(a) * 13, 10, 6, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.bloomCore;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Countdown so the player knows how long the richest food lasts.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(b.t)}s`, b.x, b.y + 38);
}

function drawBat(ctx, b, world) {
  const flap = Math.sin(b.flap) * 0.9;
  ctx.save();
  ctx.translate(b.x, b.y);
  const faceRight = (b.vx || 0) >= 0;
  ctx.scale(faceRight ? 1 : -1, 1);

  // Telegraph: a red dashed line to the moth while a swooper aims.
  if (b.kind === 'swooper' && b.state === 'telegraph') {
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 85, 102, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.tx, b.ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(faceRight ? 1 : -1, 1);
  }

  // Wings flap around the body.
  ctx.fillStyle = PALETTE.batWing;
  ctx.save();
  ctx.rotate(-0.5 - flap * 0.55);
  ctx.beginPath();
  ctx.ellipse(-13, -4, 15, 6.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(0.5 + flap * 0.55);
  ctx.beginPath();
  ctx.ellipse(13, -4, 15, 6.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dark body, red eyes, little horns.
  ctx.fillStyle = PALETTE.batBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.lineTo(-5, -14);
  ctx.lineTo(-2, -8);
  ctx.moveTo(8, -7);
  ctx.lineTo(5, -14);
  ctx.lineTo(2, -8);
  ctx.fill();
  ctx.fillStyle = PALETTE.batEye;
  ctx.beginPath();
  ctx.arc(-4.5, -1, 2.2, 0, Math.PI * 2);
  ctx.arc(4.5, -1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMoth(ctx, world) {
  const m = world.moth;
  // Light trail: fading dots the moth leaves behind.
  for (let i = 0; i < world.trail.length; i++) {
    const t = world.trail[i];
    const age = t.t;
    const a = Math.max(0, 0.5 - age * 0.9);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.pollen;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 2.5 + age * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const blink = m.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(m.x, m.y);
  glowDot(ctx, 0, 0, 46, PALETTE.mothGlow, 1);
  // The glow resets the alpha, so the blink is applied after it.
  if (blink) ctx.globalAlpha = 0.35;
  ctx.rotate(m.face);

  // Flapping wings.
  const flap = Math.sin(m.wing) * 0.85;
  ctx.fillStyle = PALETTE.mothWing;
  ctx.save();
  ctx.rotate(-0.55 - flap * 0.5);
  ctx.beginPath();
  ctx.ellipse(-4, -11, 13, 7, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(0.55 + flap * 0.5);
  ctx.beginPath();
  ctx.ellipse(-4, 11, 13, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Body, head, antennae.
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2f18';
  ctx.beginPath();
  ctx.arc(11, -2.5, 1.6, 0, Math.PI * 2);
  ctx.arc(11, 2.5, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(12, -3);
  ctx.quadraticCurveTo(19, -8, 22, -12);
  ctx.moveTo(12, 3);
  ctx.quadraticCurveTo(19, 8, 22, 12);
  ctx.stroke();
  ctx.restore();

  // Dash cooldown arc under the moth.
  if (m.dashCd > 0) {
    const frac = 1 - m.dashCd / CFG.moth.dashCooldown;
    ctx.strokeStyle = 'rgba(232, 236, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 22, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawMiniMoth(ctx, x, y, scale, dim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (dim) ctx.globalAlpha = 0.25;
  ctx.fillStyle = PALETTE.mothWing;
  ctx.beginPath();
  ctx.ellipse(-5, -6, 8, 4.5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(-5, 6, 8, 4.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, best, muted) {
  ctx.textBaseline = 'alphabetic';
  // Lives, top left.
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 20, 24);
  for (let i = 0; i < CFG.lives; i++) {
    drawMiniMoth(ctx, 34 + i * 34, 44, 1, i >= world.lives);
  }

  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SCORE', w / 2, 24);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), w / 2, 56);
  // Combo bar + label.
  const barW = 130;
  const barX = w / 2 - barW / 2;
  ctx.fillStyle = 'rgba(232, 236, 255, 0.22)';
  rr(ctx, barX, 66, barW, 9, 4);
  ctx.fill();
  if (world.comboTime > 0) {
    const frac = world.comboTime / CFG.pollen.comboWindow;
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, barX, 66, Math.max(8, barW * frac), 9, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`COMBO ×${world.combo}`, w / 2, 96);
  if (best > 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${String(best).padStart(6, '0')}`, w / 2, 116);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', w - 20, 24);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.wave), w - 20, 56);

  if (muted) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', w - 20, h - 16);
  }
}

function panel(ctx, x, y, pw, ph) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, pw, ph, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitle(ctx, world) {
  const pw = 760;
  const ph = 330;
  const px = (w - pw) / 2;
  const py = 122;
  panel(ctx, px, py, pw, ph);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('MOTHLIGHT', w / 2, py + 88);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('A glowmoth. A night garden. Dinner is glowing.', w / 2, py + 128);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / arrows — fly      SPACE — dash through danger', w / 2, py + 172);
  ctx.fillText('Eat pollen to build a combo · dodge the thornbats', w / 2, py + 200);
  ctx.fillText('Golden blooms are worth 250 — they grow near the bats', w / 2, py + 228);
  ctx.fillText('P — pause      M — mute', w / 2, py + 256);
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('ENTER or CLICK to play', w / 2, py + 302);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const pw = 420;
  const ph = 150;
  panel(ctx, (w - pw) / 2, 190, pw, ph);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', w / 2, 252);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P — resume      M — mute', w / 2, 296);
}

function drawGameOver(ctx, world, best, isNewBest) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.45)';
  ctx.fillRect(0, 0, w, h);
  const pw = 620;
  const ph = 330;
  const px = (w - pw) / 2;
  const py = 120;
  panel(ctx, px, py, pw, ph);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', w / 2, py + 76);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', w / 2, py + 116);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), w / 2, py + 172);
  if (isNewBest) {
    ctx.fillStyle = PALETTE.green;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('NEW BEST!', w / 2, py + 208);
  } else {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${String(best).padStart(6, '0')}`, w / 2, py + 206);
  }
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`You reached wave ${world.wave}`, w / 2, py + 240);
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('ENTER or CLICK to fly again', w / 2, py + 296);
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const a = Math.min(1, world.bannerT / 0.4);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.banner.text, w / 2, 210);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.banner.sub, w / 2, 244);
  ctx.globalAlpha = 1;
}

// screen: 'title' | 'play' | 'paused' | 'over'
export function render(ctx, world, screen, best, isNewBest, muted) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawGarden(ctx, world);
  drawPollen(ctx, world);
  drawBloom(ctx, world);
  for (const b of world.bats) drawBat(ctx, b, world);
  drawMoth(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  ctx.restore();

  drawHud(ctx, world, best, muted);
  drawBanner(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  else if (screen === 'paused') drawPaused(ctx, world);
  else if (screen === 'over') drawGameOver(ctx, world, best, isNewBest);
}
