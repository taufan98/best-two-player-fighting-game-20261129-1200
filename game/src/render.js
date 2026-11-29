// Ember Clash — renderer: the whole look. Procedural vector fighters (no images),
// the Cinderbridge stage at dusk, HUD, banners, particles and hit sparks.
// Everything is drawn on one 1280x720 canvas, scaled to the window.
import {
  FLOOR_Y, MAX_HP, MAX_METER, SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PAUSED,
  SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, ST_ATTACK, ST_BLOCK, ST_BLOCKSTUN,
  ST_CROUCH, ST_DOWN, ST_HIT, ST_JUMP, ST_KO, ST_WALK, ST_WIN,
  VIEW_H, VIEW_W, MV_DIVE, MV_HEAVY, MV_JAB, MV_SPECIAL, MV_SWEEP,
} from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './combat.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, emberSeed: 1234 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back, border) {
  ctx.fillStyle = back;
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x + 2, y + 2, Math.max(8, (w - 4) * Math.min(1, frac)), h - 4, 4);
    ctx.fill();
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 6);
  ctx.stroke();
}

/** Deterministic pseudo-random from an integer seed (stable ember drift). */
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Draw the Cinderbridge stage: dusk sky, mountains, moon, deck, torches, embers. */
function drawStage(r, world, t) {
  const { ctx } = r;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1d1440');
  sky.addColorStop(0.45, '#57204a');
  sky.addColorStop(0.75, '#a83c2e');
  sky.addColorStop(1, '#2a1210');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Moon and glow.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(1050, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.18)';
  ctx.beginPath();
  ctx.arc(1050, 110, 86, 0, Math.PI * 2);
  ctx.fill();

  // Mountain ridges.
  ctx.fillStyle = '#241a3d';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  for (let x = 0; x <= VIEW_W; x += 80) ctx.lineTo(x, 300 + hash(x) * 130);
  ctx.lineTo(VIEW_W, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1230';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= VIEW_W; x += 64) ctx.lineTo(x, 380 + hash(x + 40) * 110);
  ctx.lineTo(VIEW_W, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();

  // Bridge deck.
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 10);
  ctx.fillStyle = '#3a2818';
  for (let x = 20; x < VIEW_W; x += 90) ctx.fillRect(x, FLOOR_Y + 12, 4, VIEW_H - FLOOR_Y - 12);
  // Hanging chains under the deck edges.
  ctx.strokeStyle = '#2c1e12';
  ctx.lineWidth = 5;
  for (let x = 60; x < VIEW_W; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 4);
    ctx.quadraticCurveTo(x + 22, FLOOR_Y + 60, x + 44, FLOOR_Y + 4);
    ctx.stroke();
  }

  // Torches on the deck ends.
  for (const tx of [120, 1160]) {
    ctx.fillStyle = '#3a2818';
    ctx.fillRect(tx - 4, FLOOR_Y - 64, 8, 64);
    const flick = 1 + Math.sin(t * 9 + tx) * 0.15;
    const g = ctx.createRadialGradient(tx, FLOOR_Y - 78, 2, tx, FLOOR_Y - 78, 44 * flick);
    g.addColorStop(0, 'rgba(255, 190, 80, 0.9)');
    g.addColorStop(0.5, 'rgba(255, 110, 30, 0.35)');
    g.addColorStop(1, 'rgba(255, 110, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tx, FLOOR_Y - 78, 44 * flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.ellipse(tx, FLOOR_Y - 76, 7 * flick, 13 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting embers.
  for (let i = 0; i < 36; i += 1) {
    const ex = (hash(i * 3 + 7) * VIEW_W + t * (12 + hash(i) * 22)) % VIEW_W;
    const ey = FLOOR_Y - ((hash(i * 5 + 1) * 420 + t * (18 + hash(i + 9) * 30)) % 460);
    const a = 0.25 + hash(i + 2) * 0.5;
    ctx.fillStyle = `rgba(255, ${140 + Math.floor(hash(i) * 60)}, 40, ${a})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 1.6 + hash(i + 4) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw one fighter with a pose driven by its state. Local space faces right. */
function drawFighter(r, f, t) {
  const { ctx } = r;
  const def = f.def;
  const h = def.height;
  const w = def.width;
  const bob = f.state === ST_WALK ? Math.sin(f.stateT * 14) * 3 : Math.sin(t * 3 + f.x) * 1.5;
  const crouch = f.state === ST_CROUCH || f.state === ST_BLOCK ? 0.82 : 1;
  const lean = f.state === ST_HIT || f.state === ST_BLOCKSTUN ? -0.22 * f.facing
    : f.state === ST_WALK ? 0.06 * f.facing : 0;
  const down = f.state === ST_DOWN || f.state === ST_KO;

  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.flashT > 0 && Math.floor(t * 30) % 2 === 0) ctx.globalAlpha = 0.45;
  if (down) {
    // Lying flat on the deck, feet toward the attacker.
    ctx.rotate(-Math.PI / 2 * f.facing * 0.94);
    ctx.translate(0, -h * 0.28);
  } else {
    ctx.rotate(lean);
    ctx.scale(f.facing, 1);
  }
  const top = -h * crouch + bob * 0.4;
  const hipY = -h * 0.52 * crouch;
  const shoulderY = -h * 0.82 * crouch;

  // Shadow.
  if (!down) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.75, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail (Kira only), swaying behind.
  if (def.id === 'kira') {
    const wag = Math.sin(t * 5 + f.x * 0.01) * 8;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, hipY + 6);
    ctx.quadraticCurveTo(-w * 1.1, hipY - 14 + wag, -w * 1.3, hipY - 42 + wag);
    ctx.stroke();
    ctx.strokeStyle = '#fff3e0';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-w * 1.18, hipY - 30 + wag);
    ctx.quadraticCurveTo(-w * 1.3, hipY - 42 + wag, -w * 1.28, hipY - 48 + wag);
    ctx.stroke();
  }

  // Legs.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  const step = f.state === ST_WALK ? Math.sin(f.stateT * 14) * 12 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, hipY);
  ctx.lineTo(-10 + step, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, hipY);
  ctx.lineTo(12 - step, 0);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = def.color;
  rr(ctx, -w * 0.42, shoulderY, w * 0.84, hipY - shoulderY + 8, 12);
  ctx.fill();
  ctx.fillStyle = def.id === 'kira' ? '#ffe9c9' : def.dark;
  rr(ctx, -w * 0.22, shoulderY + 8, w * 0.44, hipY - shoulderY - 2, 8);
  ctx.fill();

  // Grom's glowing core.
  if (def.id === 'grom') {
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(2, shoulderY + 22, 8 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, shoulderY + 10);
    ctx.lineTo(-4, shoulderY + 26);
    ctx.lineTo(-w * 0.2, shoulderY + 40);
    ctx.stroke();
  }

  // Attack limb: extends with the swing's progress.
  if (f.state === ST_ATTACK && f.attackId) {
    const mv = def.moves[f.attackId];
    const total = mv.startup + mv.active + mv.recovery;
    const p = Math.min(1, Math.max(0, (f.attackT - mv.startup * 0.4) / (mv.active + mv.startup * 0.6)));
    const ext = Math.sin(Math.min(1, p) * Math.PI) * (mv.range * 0.62);
    ctx.strokeStyle = def.skin;
    ctx.lineCap = 'round';
    if (f.attackId === MV_SWEEP || f.attackId === MV_DIVE) {
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(0, hipY + 4);
      ctx.lineTo(ext, f.attackId === MV_DIVE ? -h * 0.18 : -4);
      ctx.stroke();
    } else {
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(4, shoulderY + 8);
      ctx.lineTo(ext, shoulderY + 6);
      ctx.stroke();
      // Fist.
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.arc(ext, shoulderY + 6, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.attackId === MV_SPECIAL) {
      const glow = ctx.createRadialGradient(ext + 14, shoulderY, 2, ext + 14, shoulderY, 34);
      glow.addColorStop(0, def.special.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ext + 14, shoulderY, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Guard / idle arms.
    const guard = f.state === ST_BLOCK ? 1 : 0;
    ctx.strokeStyle = def.skin;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, shoulderY + 6);
    ctx.lineTo(16 + guard * 10, shoulderY + 16 - guard * 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, shoulderY + 6);
    ctx.lineTo(10 + guard * 8, shoulderY + 26 - guard * 20);
    ctx.stroke();
  }

  // Head.
  const headY = top + 16;
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(6, headY, 21, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'kira') {
    // Fox ears.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 12);
    ctx.lineTo(-2, headY - 40);
    ctx.lineTo(8, headY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, headY - 14);
    ctx.lineTo(18, headY - 38);
    ctx.lineTo(24, headY - 12);
    ctx.closePath();
    ctx.fill();
    // Headband.
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 8);
    ctx.quadraticCurveTo(6, headY - 14, 26, headY - 8);
    ctx.stroke();
    // Snout.
    ctx.fillStyle = '#ffe9c9';
    ctx.beginPath();
    ctx.ellipse(22, headY + 6, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stone brow and jaw.
    ctx.fillStyle = def.dark;
    rr(ctx, -12, headY - 18, 36, 10, 4);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(14, headY - 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, headY - 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = f.state === ST_KO || f.state === ST_DOWN ? '#666' : '#14100c';
  ctx.beginPath();
  ctx.arc(14, headY - 4, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Win pose: raised fist.
  if (f.state === ST_WIN) {
    ctx.strokeStyle = def.skin;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(2, shoulderY + 6);
    ctx.lineTo(26, shoulderY - 44);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProjectile(r, p, t) {
  const { ctx } = r;
  ctx.save();
  if (p.kind === 'fireball') {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.6);
    g.addColorStop(0, '#fff6d8');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Shockwave: a rolling arc of stone and light along the deck.
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, FLOOR_Y - 8, p.radius * 0.7, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(142, 240, 210, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, FLOOR_Y - 8, p.radius, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#5d6b7d';
    ctx.beginPath();
    ctx.arc(p.x - p.radius * 0.4, FLOOR_Y - 4, 7, 0, Math.PI * 2);
    ctx.arc(p.x + p.radius * 0.3, FLOOR_Y - 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(r, world) {
  const { ctx } = r;
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const fl of world.floats) {
    ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
    ctx.font = `bold ${fl.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function drawHUD(r, world) {
  const { ctx } = r;
  const { a, b } = world;
  ctx.textAlign = 'left';
  // Health bars, angled like a fighting game.
  ctx.save();
  ctx.translate(40, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, -6, -6, 512, 44, 8);
  ctx.fill();
  bar(ctx, 0, 0, 500, 24, a.hp / MAX_HP, a.hp > 30 ? '#ffb02e' : '#ff4d3d', '#2a1210', '#000');
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${a.name} — ${a.title}`, 4, 22 + 22);
  ctx.restore();
  ctx.save();
  ctx.translate(1240, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, -506, -6, 512, 44, 8);
  ctx.fill();
  bar(ctx, -500, 0, 500, 24, b.hp / MAX_HP, b.hp > 30 ? '#7fd4ff' : '#ff4d3d', '#2a1210', '#000');
  // Right bar drains from the right: draw the fill right-aligned.
  ctx.clearRect(-500, 0, 500, 24);
  ctx.fillStyle = '#2a1210';
  rr(ctx, -500, 0, 500, 24, 6);
  ctx.fill();
  if (b.hp > 0) {
    ctx.fillStyle = b.hp > 30 ? '#7fd4ff' : '#ff4d3d';
    const w = Math.max(8, 496 * (b.hp / MAX_HP));
    rr(ctx, -500 + 500 - w - 2, 2, w, 20, 4);
    ctx.fill();
  }
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${b.name} — ${b.title}`, -4, 44);
  ctx.restore();

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = world.timer <= 10 ? '#ff5d5d' : '#fff';
  ctx.fillText(String(Math.ceil(world.timer)), 640, 56);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(70 + i * 26, 84, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1210 - i * 26, 84, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${world.round}`, 640, 100);

  // Super meters, bottom corners.
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('EMBER (H)', 40, 668);
  bar(ctx, 40, 674, 220, 14, a.meter / MAX_METER, '#ff7a2f', 'rgba(0,0,0,0.55)', '#000');
  ctx.textAlign = 'right';
  ctx.fillText('QUAKE (/)', 1240, 668);
  bar(ctx, 1020, 674, 220, 14, b.meter / MAX_METER, '#8ef0d2', 'rgba(0,0,0,0.55)', '#000');
  if (a.meter >= 50) {
    ctx.fillStyle = '#ffd23f';
    ctx.textAlign = 'left';
    ctx.fillText('SPECIAL READY', 268, 688);
  }
  if (b.meter >= 50) {
    ctx.fillStyle = '#8ef0d2';
    ctx.textAlign = 'right';
    ctx.fillText('SPECIAL READY', 1012, 688);
  }
}

function banner(ctx, main, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(main, 640, 330);
  ctx.fillStyle = color;
  ctx.fillText(main, 640, 330);
  if (sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 640, 382);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, 640, 382);
  }
  ctx.restore();
}

function drawButton(r, id, x, y, w, h, label, sub = '') {
  const { ctx } = r;
  ctx.fillStyle = 'rgba(20, 10, 30, 0.85)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 34);
  if (sub) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(sub, x + w / 2, y + 58);
  }
  return { id, x, y, w, h };
}

/** Paint the current state. `screen` is the UI screen; `world` holds the fight. */
export function draw(r, world, screen, opts = {}) {
  const { ctx } = r;
  const t = world.time;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (world.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStage(r, world, t);

  const showFighters = screen !== SCREEN_TITLE || opts.titleFighters;
  if (showFighters) {
    drawFighter(r, world.b, t);
    drawFighter(r, world.a, t);
  }
  for (const p of world.projectiles) drawProjectile(r, p, t);
  drawParticles(r, world);

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText('EMBER CLASH', 640, 150);
    const grad = ctx.createLinearGradient(0, 80, 0, 160);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(1, '#ff7a2f');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 150);
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Kira the Ember Fox  vs  Grom the Stone Golem', 640, 196);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Best of 3 rounds · 60 seconds · first to 2 rounds takes the bridge', 640, 228);
    const buttons = [];
    buttons.push(drawButton(r, 'start-2p', 330, 300, 280, 72, 'FIGHT — 2 PLAYERS', 'One keyboard, two fighters'));
    buttons.push(drawButton(r, 'start-cpu', 670, 300, 280, 72, 'FIGHT — VS CPU', 'You are Kira, Grom is the CPU'));
    buttons.push(drawButton(r, 'howto', 490, 396, 300, 56, 'HOW TO PLAY', ''));
    if (opts.showHowto) {
      ctx.fillStyle = 'rgba(10, 6, 24, 0.92)';
      rr(ctx, 290, 470, 700, 180, 12);
      ctx.fill();
      ctx.strokeStyle = '#ffd23f';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('P1 Kira — A/D move · W jump · S block · F jab · G heavy · H ember bolt', 640, 510);
      ctx.fillText('P2 Grom — ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / quake slam', 640, 542);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText('Crouch + heavy = sweep (beats a standing block) · Jump + heavy = dive kick', 640, 574);
      ctx.fillText('Blocking builds meter — at 50, spend it on a special. Enter starts, Esc pauses.', 640, 602);
    } else {
      ctx.fillStyle = '#fff';
      ctx.font = '19px system-ui, sans-serif';
      ctx.fillText('P1: A/D · W · S · F jab · G heavy · H special      P2: ←/→ · ↑ · ↓ · , jab · . heavy · / special', 640, 500);
      ctx.fillStyle = '#ffd9a0';
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText('Enter starts · Esc pauses · M mutes · click a button or press Enter', 640, 532);
    }
    r.buttons = buttons;
  } else {
    drawHUD(r, world);
    r.buttons = [];
    if (screen === SCREEN_INTRO || world.phase === PHASE_INTRO) {
      banner(ctx, `ROUND ${world.round}`, 'First to 2 rounds takes the bridge', '#ffd23f');
    } else if (world.phase === PHASE_FIGHT && world.phaseT < 0.7) {
      banner(ctx, 'FIGHT!', '', '#ff5d3d');
    } else if (world.phase === PHASE_ROUND_END) {
      if (world.matchWinner) {
        banner(ctx, 'K.O.!', `${world.matchWinner.name} takes the match`, '#ffd23f');
      } else if (world.drawRound) {
        banner(ctx, 'DRAW', 'No one takes this round', '#fff');
      } else {
        banner(ctx, 'K.O.!', `${world.roundWinner ? world.roundWinner.name : ''} takes round ${world.round}`, '#ffd23f');
      }
    } else if (screen === SCREEN_MATCH_END || world.phase === PHASE_MATCH_END) {
      ctx.fillStyle = 'rgba(10, 6, 24, 0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      banner(ctx, `${world.matchWinner ? world.matchWinner.name : ''} WINS!`, world.matchWinner ? world.matchWinner.title : '', '#ffd23f');
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(`Rounds ${world.a.roundsWon} — ${world.b.roundsWon} · Press Enter or click to fight again`, 640, 420);
      r.buttons = [drawButton(r, 'rematch', 490, 460, 300, 64, 'REMATCH', 'Enter also works')];
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 6, 24, 0.65)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      banner(ctx, 'PAUSED', 'Esc to resume · M to mute', '#fff');
    }
    if (screen === SCREEN_PLAY && opts.hint) {
      ctx.font = '16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special    |    P2: arrows · , jab · . heavy · / special', 640, 640);
    }
  }
  ctx.restore();
}
