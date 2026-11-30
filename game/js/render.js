// render.js — everything the eye sees: the dusk rooftop stage, the two fighters drawn
// as vector figures (no image files), the health bars, meters, timer and banners.
// Nothing here changes the fight; main.js owns the state, this file only shows it.

import { ARENA } from './fighters.js';

export const W = 1280;
export const H = 720;
export const GROUND = ARENA.ground;

// Title-screen buttons, in canvas coordinates; main.js uses the same rects for clicks.
export const TITLE_BUTTONS = {
  start: { x: 440, y: 470, w: 400, h: 64 },
  cpu: { x: 440, y: 548, w: 400, h: 44 },
  sound: { x: 440, y: 600, w: 400, h: 36 },
};

// Deterministic embers drifting over the stage, so a frozen screenshot still has them.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const EMBERS = Array.from({ length: 26 }, (_, i) => {
  const r = mulberry32(1000 + i * 77);
  return { x: r() * W, y: 60 + r() * 520, s: 1.5 + r() * 2.5, v: 12 + r() * 26, ph: r() * 6 };
});
const LANTERNS = [
  { x: 120, y: 0, len: 90, r: 26 }, { x: 300, y: 0, len: 140, r: 20 },
  { x: 640, y: 0, len: 70, r: 30 }, { x: 980, y: 0, len: 130, r: 22 },
  { x: 1160, y: 0, len: 95, r: 26 },
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#171d3d');
  sky.addColorStop(0.55, '#4b3260');
  sky.addColorStop(0.85, '#b45a4a');
  sky.addColorStop(1, '#ff9a4d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND + 2);

  // Low sun and its glow.
  const sun = ctx.createRadialGradient(960, 470, 10, 960, 470, 190);
  sun.addColorStop(0, 'rgba(255,214,130,0.95)');
  sun.addColorStop(0.35, 'rgba(255,150,80,0.55)');
  sun.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(700, 240, 520, 460);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(960, 470, 46, 0, Math.PI * 2);
  ctx.fill();

  // Far mountains.
  ctx.fillStyle = '#2c2f55';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 380); ctx.lineTo(340, 500); ctx.lineTo(520, 400);
  ctx.lineTo(720, 520); ctx.lineTo(900, 410); ctx.lineTo(1080, 510);
  ctx.lineTo(1280, 420); ctx.lineTo(1280, 620); ctx.lineTo(0, 620);
  ctx.closePath(); ctx.fill();

  // Rooftops and a pagoda silhouette.
  ctx.fillStyle = '#221c33';
  ctx.fillRect(0, 540, W, 80);
  drawRoof(ctx, 120, 540, 220);
  drawRoof(ctx, 1060, 540, 180);
  ctx.fillRect(600, 470, 90, 70);
  drawRoof(ctx, 570, 470, 150);
  ctx.fillRect(620, 420, 50, 50);
  drawRoof(ctx, 600, 420, 90);

  // Paper lanterns, swaying gently.
  for (let i = 0; i < LANTERNS.length; i++) {
    const L = LANTERNS[i];
    const sway = Math.sin(t * 0.7 + i * 1.7) * 7;
    const lx = L.x + sway;
    ctx.strokeStyle = '#1c1426';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L.x, 0); ctx.lineTo(lx, L.len); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, L.len + L.r, 4, lx, L.len + L.r, L.r * 2.6);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - L.r * 3, L.len - L.r * 2, L.r * 6, L.r * 5);
    ctx.fillStyle = '#ffbe5a';
    ctx.beginPath(); ctx.ellipse(lx, L.len + L.r, L.r * 0.62, L.r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.ellipse(lx, L.len + L.r, L.r * 0.62, L.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(lx - 2, L.len + 2, 4, 6);
    ctx.fillRect(lx - 2, L.len + L.r * 2 - 4, 4, 6);
  }

  // Wooden platform.
  const floor = ctx.createLinearGradient(0, GROUND, 0, H);
  floor.addColorStop(0, '#7a5233');
  floor.addColorStop(1, '#4a2f1c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#8d6238';
  ctx.fillRect(0, GROUND, W, 6);
  ctx.strokeStyle = 'rgba(30,16,8,0.55)';
  ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 118) {
    ctx.beginPath(); ctx.moveTo(x, GROUND + 6); ctx.lineTo(x - 14, H); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, GROUND + 52); ctx.lineTo(W, GROUND + 52); ctx.stroke();

  // Drifting embers.
  for (const e of EMBERS) {
    const y = GROUND - ((e.y + t * e.v) % (GROUND - 40));
    const a = 0.35 + 0.3 * Math.sin(t * 2 + e.ph);
    ctx.globalAlpha = Math.max(0.08, a);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(e.x, y, e.s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRoof(ctx, x, y, w) {
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x + w / 2, y - 26);
  ctx.lineTo(x + w + 14, y);
  ctx.lineTo(x + w, y + 8);
  ctx.lineTo(x, y + 8);
  ctx.closePath();
  ctx.fill();
}

// ---- fighters ---------------------------------------------------------------

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// Attack pose: how far the weapon arm has swung, 0 at rest, 1 at full extension.
function swingOf(f) {
  if (f.state !== 'attack' || !f.attack) return 0;
  const m = f.attack.move;
  const total = m.startup + m.active + m.recovery;
  const t = f.attack.t;
  if (t < m.startup) return (t / m.startup) * 0.35; // wind-up
  if (t < m.startup + m.active) return 0.35 + ((t - m.startup) / m.active) * 0.65; // strike
  return Math.max(0, 1 - (t - m.startup - m.active) / m.recovery); // recover
}

export function drawFighter(ctx, f, t) {
  const d = f.def;
  // Shadow.
  const airK = Math.max(0, 1 - (GROUND - f.y) / 320);
  ctx.fillStyle = `rgba(10,6,4,${0.35 * airK})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND + 12, 52 * airK + 10, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  if (f.state === 'ko') {
    // Lying flat on the platform, head away from the opponent.
    ctx.rotate(-Math.PI / 2 + 0.08);
    ctx.translate(0, 6);
  } else if (f.state === 'win') {
    ctx.translate(0, -Math.abs(Math.sin(t * 3)) * 6);
  }

  const crouch = f.state === 'block' ? 0.84 : 1;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' ? 0.14 : f.state === 'walk' ? 0.08 : 0;
  ctx.rotate(lean);
  ctx.scale(1, crouch);

  const hipY = -78;
  const shoulderY = -128;
  const bob = f.state === 'idle' ? Math.sin(t * 2.2 + f.side * 2) * 2 : 0;
  const swing = swingOf(f);
  const isAsh = d.id === 'ash';

  // Legs.
  const stepSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 6) * 14 : 0;
  const legColor = d.cloth;
  if (f.state === 'jump') {
    limb(ctx, 0, hipY, -14, -34, 13, legColor);
    limb(ctx, 0, hipY, 16, -42, 13, legColor);
  } else if (f.state === 'block') {
    limb(ctx, 0, hipY, -20, -6, 14, legColor);
    limb(ctx, 0, hipY, 20, -4, 14, legColor);
  } else {
    limb(ctx, 0, hipY, -12 + stepSwing, 0, 13, legColor);
    limb(ctx, 0, hipY, 12 - stepSwing, 0, 13, legColor);
  }
  // Boots.
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.ellipse(-12 + stepSwing, -2, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12 - stepSwing, -2, 11, 5, 0, 0, Math.PI * 2); ctx.fill();

  // Torso: armour plates, belt and trim.
  ctx.fillStyle = d.armor;
  rr(ctx, -24, shoulderY + bob, 48, 56, 12); ctx.fill();
  ctx.fillStyle = d.armorDark;
  rr(ctx, -24, shoulderY + 30 + bob, 48, 12, 5); ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-24, shoulderY + 26 + bob, 48, 3);
  // Pauldrons: Ash wears broad ones, Gale a light shoulder guard.
  ctx.fillStyle = d.armorDark;
  ctx.beginPath(); ctx.arc(-20, shoulderY + 6 + bob, isAsh ? 13 : 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(20, shoulderY + 6 + bob, isAsh ? 13 : 9, 0, Math.PI * 2); ctx.fill();

  // Head.
  const headY = -152 + bob;
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(4, headY, 13, 0, Math.PI * 2); ctx.fill();
  if (isAsh) {
    // Horned helm and ember crest.
    ctx.fillStyle = d.armorDark;
    ctx.beginPath(); ctx.arc(4, headY - 2, 13.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.moveTo(-8, headY - 8); ctx.lineTo(-20, headY - 22); ctx.lineTo(-4, headY - 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, headY - 8); ctx.lineTo(28, headY - 22); ctx.lineTo(12, headY - 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.arc(4, headY - 14, 3.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Headband and flowing scarf.
    ctx.fillStyle = d.trim;
    ctx.fillRect(-9, headY - 9, 26, 4);
    const wave = Math.sin(t * 3.4) * 5;
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, headY - 6);
    ctx.quadraticCurveTo(-30, headY + wave, -52, headY + 8 + wave);
    ctx.stroke();
    ctx.fillStyle = '#20242e';
    ctx.beginPath(); ctx.arc(6, headY - 4, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }
  // Eye: a determined slit. Closed "><" when knocked out.
  ctx.fillStyle = '#1c1210';
  if (f.state === 'ko') {
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('><', 10, headY + 1);
  } else {
    ctx.fillRect(10, headY - 2, 5, 2.5);
  }

  // Arms and weapon.
  const shoulderX = 16;
  const shoulderY2 = shoulderY + 10 + bob;
  if (f.state === 'block') {
    // Guard: both forearms upright in front of the chest.
    limb(ctx, -14, shoulderY2, -2, shoulderY2 - 26, 11, d.armor);
    limb(ctx, shoulderX, shoulderY2, 30, shoulderY2 - 30, 11, d.armor);
    limb(ctx, -2, shoulderY2 - 26, 26, shoulderY2 - 34, 9, d.skin);
    limb(ctx, 30, shoulderY2 - 30, 30, shoulderY2 - 52, 9, d.skin);
  } else if (f.state === 'win') {
    // Weapon raised to the sky.
    limb(ctx, shoulderX, shoulderY2, 34, shoulderY2 - 34, 11, d.armor);
    drawWeapon(ctx, 34, shoulderY2 - 34, -Math.PI / 2.4, d, isAsh, 1);
  } else if (f.state === 'attack' && f.attack) {
    const key = f.attack.key;
    if (key === 'jab') {
      // Straight thrust: fist punches forward.
      const reach = 26 + swing * 44;
      limb(ctx, shoulderX, shoulderY2, shoulderX + reach, shoulderY2 - 2, 11, d.armor);
      ctx.fillStyle = d.skin;
      ctx.beginPath(); ctx.arc(shoulderX + reach + 4, shoulderY2 - 2, 7, 0, Math.PI * 2); ctx.fill();
      // The other arm stays tucked.
      limb(ctx, -14, shoulderY2, -4, shoulderY2 + 22, 10, d.armor);
    } else if (key === 'heavy') {
      // Overhead slash: the blade arcs from high behind to low in front.
      const ang = -2.4 + swing * 3.4;
      limb(ctx, shoulderX, shoulderY2, shoulderX + 22, shoulderY2 - 18, 11, d.armor);
      drawWeapon(ctx, shoulderX + 22, shoulderY2 - 18, ang, d, isAsh, 1);
    } else {
      // Special: a wide horizontal sweep with a trail of light.
      const ang = -1.5 + swing * 2.6;
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(10, shoulderY2, 86, -1.2, 1.2); ctx.stroke();
      ctx.globalAlpha = 1;
      limb(ctx, shoulderX, shoulderY2, shoulderX + 26, shoulderY2 - 6, 11, d.armor);
      drawWeapon(ctx, shoulderX + 26, shoulderY2 - 6, ang, d, isAsh, 1.15);
      if (d.specialKind === 'flame') {
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#ff7a1a';
        ctx.beginPath(); ctx.arc(shoulderX + 78, shoulderY2 - 6, 10 + swing * 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffc23d';
        ctx.beginPath(); ctx.arc(shoulderX + 78, shoulderY2 - 6, 5 + swing * 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  } else {
    // Idle / walk / jump / hit: weapon held low, ready.
    const sway = f.state === 'idle' ? Math.sin(t * 2.2 + f.side) * 2 : 0;
    limb(ctx, shoulderX, shoulderY2, shoulderX + 12, shoulderY2 + 26 + sway, 11, d.armor);
    limb(ctx, -14, shoulderY2, -6, shoulderY2 + 24, 10, d.armor);
    drawWeapon(ctx, shoulderX + 12, shoulderY2 + 26 + sway, 0.9, d, isAsh, 1);
  }

  // Hit flash: a white sheet over the body for a few frames.
  if (f.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.6, f.hitFlash / 6);
    ctx.fillStyle = '#ffffff';
    rr(ctx, -26, -166, 56, 168, 14); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Dizzy stars over a knocked-out fighter.
  if (f.state === 'ko') {
    ctx.fillStyle = '#ffd23d';
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + (i * Math.PI * 2) / 3;
      const sx = 4 + Math.cos(a) * 22;
      const sy = headY - 24 + Math.sin(a) * 7;
      drawStar(ctx, sx, sy, 4.5);
    }
  }
  ctx.restore();
}

function drawWeapon(ctx, hx, hy, angle, d, isAsh, scale) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  if (isAsh) {
    // Broad ember sword.
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-4, -8, 9, 16);
    ctx.fillStyle = d.blade;
    rr(ctx, -5, -58 * scale, 11, 52 * scale, 3); ctx.fill();
    ctx.fillStyle = d.bladeEdge;
    ctx.fillRect(4, -58 * scale, 2, 52 * scale);
    ctx.fillStyle = d.blade;
    ctx.beginPath(); ctx.moveTo(-5, -58 * scale); ctx.lineTo(0.5, -70 * scale); ctx.lineTo(6, -58 * scale); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.arc(0.5, -10, 3.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Slim duelist's rapier.
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(-3, -6, 7, 12);
    ctx.fillStyle = d.blade;
    ctx.fillRect(-1.5, -78 * scale, 3.5, 74 * scale);
    ctx.fillStyle = d.bladeEdge;
    ctx.fillRect(1, -78 * scale, 1.5, 74 * scale);
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.arc(0.5, -6, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const a2 = a + Math.PI / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a2) * r * 0.45, y + Math.sin(a2) * r * 0.45);
  }
  ctx.closePath(); ctx.fill();
}

// ---- HUD --------------------------------------------------------------------

export function drawHUD(ctx, game) {
  const { p1, p2 } = game;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Health bars.
  bar(ctx, 40, 30, 520, 26, p1.displayHealth, p1.def.armor, false);
  bar(ctx, 720, 30, 520, 26, p2.displayHealth, p2.def.armor, true);
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff2d8';
  ctx.fillText(`${p1.def.name}  ·  ${p1.def.title}`, 42, 22);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.title}  ·  ${p2.def.name}`, 1238, 22);
  ctx.textAlign = 'left';

  // Round pips.
  for (let i = 0; i < 2; i++) {
    pip(ctx, 52 + i * 26, 68, i < p1.roundsWon);
    pip(ctx, 1228 - i * 26, 68, i < p2.roundsWon);
  }

  // Timer.
  ctx.fillStyle = 'rgba(12,10,20,0.78)';
  ctx.beginPath(); ctx.arc(640, 44, 32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 44, 32, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = game.timeLeft <= 10 ? '#ff5a3c' : '#fff2d8';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(game.timeLeft)), 640, 55);
  ctx.textAlign = 'left';

  // Special meters.
  meter(ctx, 40, 62, 220, p1.meter, p1.def.accent, false);
  meter(ctx, 1020, 62, 220, p2.meter, p2.def.accent, true);
  if (p1.meter >= 100) readyTag(ctx, 268, 74, 'SPECIAL READY — H');
  if (p2.meter >= 100) readyTag(ctx, 1012, 74, 'SPECIAL READY — /', true);

  // Control hints along the bottom, faint so they never fight the action.
  if (game.phase === 'fight' || game.phase === 'intro') {
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,242,216,0.55)';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · H special', 40, 706);
    ctx.textAlign = 'right';
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special', 1240, 706);
    ctx.textAlign = 'left';
  }
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(8,6,14,0.8)';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  const fw = Math.min(w, Math.max(0, w * (frac / 100)));
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23d');
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - fw, y, fw, h, 6); } else { rr(ctx, x, y, fw, h, 6); }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,242,216,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 6); ctx.stroke();
}

function pip(ctx, x, y, won) {
  ctx.fillStyle = won ? '#ffd23d' : 'rgba(255,242,216,0.25)';
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,242,216,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
}

function meter(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(8,6,14,0.7)';
  rr(ctx, x, y, w, 10, 5); ctx.fill();
  const fw = Math.min(w, Math.max(0, w * (frac / 100)));
  ctx.fillStyle = color;
  if (flip) { rr(ctx, x + w - fw, y, fw, 10, 5); } else { rr(ctx, x, y, fw, 10, 5); }
  ctx.fill();
  if (frac >= 100) {
    ctx.strokeStyle = '#ffd23d';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, 10, 5); ctx.stroke();
  }
}

function readyTag(ctx, x, y, text, right = false) {
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23d';
  ctx.textAlign = right ? 'right' : 'left';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

// ---- banners and screens -----------------------------------------------------

export function drawBanner(ctx, text, sub, t, scaleIn = 1) {
  const pop = Math.min(1, t * 4);
  const s = 0.7 + 0.3 * pop;
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(s * scaleIn, s * scaleIn);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(16,8,4,0.9)';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#fff2d8';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, game, t) {
  // Dim the stage so the menu reads.
  ctx.fillStyle = 'rgba(10,8,20,0.55)';
  ctx.fillRect(0, 0, W, 470);

  ctx.textAlign = 'center';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(16,8,4,0.9)';
  ctx.strokeText('EMBERFALL', 640, 150);
  const grad = ctx.createLinearGradient(0, 70, 0, 155);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.55, '#ff7a1a');
  grad.addColorStop(1, '#d9381e');
  ctx.fillStyle = grad;
  ctx.fillText('EMBERFALL', 640, 150);
  ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
  ctx.strokeText('D U E L', 640, 212);
  ctx.fillStyle = '#bff5ec';
  ctx.fillText('D U E L', 640, 212);
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff2d8';
  ctx.fillText('Two fighters. One rooftop. No mercy.', 640, 252);

  // Versus line-up.
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ff8a5c';
  ctx.fillText('ASH · the Ember Knight', 330, 300);
  ctx.fillStyle = '#fff2d8';
  ctx.fillText('VS', 640, 300);
  ctx.fillStyle = '#5ce0cd';
  ctx.fillText('GALE · the Wind Duelist', 950, 300);
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,242,216,0.85)';
  ctx.fillText('Heavy sword · long reach · Ember Burst', 330, 328);
  ctx.fillText('Quick rapier · fast feet · Gale Rush', 950, 328);

  // Buttons.
  button(ctx, TITLE_BUTTONS.start, 'START THE MATCH', '#ffd23d', '#241708', t);
  const cpuLabel = game.cpuP2 ? 'P2: CPU OPPONENT  —  click for a human' : 'P2: HUMAN (arrow keys)  —  click for CPU';
  button(ctx, TITLE_BUTTONS.cpu, cpuLabel, 'rgba(20,16,32,0.85)', '#fff2d8', t);
  const sndLabel = game.soundOn ? 'SOUND: ON  (M to mute)' : 'SOUND: OFF  (M to unmute)';
  button(ctx, TITLE_BUTTONS.sound, sndLabel, 'rgba(20,16,32,0.85)', '#fff2d8', t);

  // Controls, two columns.
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,242,216,0.8)';
  ctx.textAlign = 'left';
  ctx.fillText('P1 — A/D move · W jump · S block', 300, 680);
  ctx.fillText('F jab · G heavy · H special (full meter)', 300, 704);
  ctx.textAlign = 'right';
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block', 980, 680);
  ctx.fillText(', jab · . heavy · / special (full meter)', 980, 704);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,242,216,0.55)';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 round wins takes the match', 640, 440);
  ctx.textAlign = 'left';
}

function button(ctx, r, label, bg, fg, t) {
  const pulse = r === TITLE_BUTTONS.start ? 1 + Math.sin(t * 3) * 0.02 : 1;
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
  ctx.fillStyle = bg;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,242,216,0.65)';
  ctx.lineWidth = 2;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
  ctx.font = r === TITLE_BUTTONS.start ? 'bold 26px "Trebuchet MS", sans-serif' : '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + (r === TITLE_BUTTONS.start ? 9 : 6));
  ctx.restore();
  ctx.textAlign = 'left';
}
