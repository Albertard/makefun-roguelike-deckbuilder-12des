// art.js — all procedural canvas art: the drowned archive backdrop, the
// diver-librarian, fifteen guardian silhouettes, card faces and icons.
// No image files: every pixel is drawn from code, gradients and paths.

import { cardDef, RARITY_COLORS, TYPE_COLORS } from './cards.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, align = 'center') {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  ctx.textAlign = align;
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return lines.length;
}

// Deterministic pseudo-random from an integer, for stable set dressing.
function hash(n) { let x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

export function drawBackdrop(ctx, t, mood = 'archive') {
  const W = 1280, H = 720;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'boss') { sky.addColorStop(0, '#160b2e'); sky.addColorStop(0.55, '#1d1440'); sky.addColorStop(1, '#0a0618'); }
  else { sky.addColorStop(0, '#0b3552'); sky.addColorStop(0.5, '#07263e'); sky.addColorStop(1, '#04121f'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // God-rays slanting through the flooded stacks.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 210 + Math.sin(t * 0.0002 + i) * 24;
    const grad = ctx.createLinearGradient(x, 0, x + 130, H);
    grad.addColorStop(0, mood === 'boss' ? 'rgba(150,110,255,0.13)' : 'rgba(120,220,255,0.12)');
    grad.addColorStop(1, 'rgba(120,220,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 74, 0); ctx.lineTo(x + 230, H); ctx.lineTo(x + 60, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Drowned bookshelves: dark arches with rows of glowing book spines.
  for (let shelf = 0; shelf < 5; shelf++) {
    const sx = 26 + shelf * 258, sy = 66, sw = 224, sh = 430;
    ctx.fillStyle = 'rgba(6,24,40,0.72)';
    roundRect(ctx, sx, sy, sw, sh, 90); ctx.fill();
    ctx.strokeStyle = 'rgba(94,178,214,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    for (let row = 0; row < 5; row++) {
      const ry = sy + 44 + row * 78;
      ctx.fillStyle = 'rgba(10,38,58,0.9)'; ctx.fillRect(sx + 16, ry + 52, sw - 32, 7);
      let bx = sx + 24;
      let n = shelf * 97 + row * 31;
      while (bx < sx + sw - 38) {
        const bw = 9 + hash(n) * 13, bh = 34 + hash(n + 5) * 18;
        const hue = [190, 210, 160, 38, 265, 350][Math.floor(hash(n + 9) * 6)];
        ctx.fillStyle = `hsla(${hue},55%,${30 + hash(n + 3) * 22}%,0.85)`;
        ctx.fillRect(bx, ry + 52 - bh, bw, bh);
        ctx.fillStyle = 'rgba(255,235,180,0.5)';
        ctx.fillRect(bx + 2, ry + 52 - bh + 5, bw - 4, 2);
        bx += bw + 3; n += 7;
      }
    }
  }

  // Marble floor with a wet sheen and scattered pages.
  const floor = ctx.createLinearGradient(0, 496, 0, H);
  floor.addColorStop(0, mood === 'boss' ? '#241647' : '#0d3a54');
  floor.addColorStop(1, '#030d17');
  ctx.fillStyle = floor; ctx.fillRect(0, 496, W, H - 496);
  ctx.strokeStyle = 'rgba(140,220,255,0.16)'; ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - 80, H); ctx.lineTo(340 + i * 80, 496); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 496); ctx.lineTo(W, 496); ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const px = hash(i * 3 + 1) * W, py = 520 + hash(i * 7 + 2) * 150;
    ctx.save(); ctx.translate(px, py); ctx.rotate(hash(i) * 0.9 - 0.45);
    ctx.fillStyle = 'rgba(240,228,196,0.30)'; ctx.fillRect(-16, -10, 32, 20);
    ctx.fillStyle = 'rgba(60,50,30,0.35)';
    for (let l = 0; l < 3; l++) ctx.fillRect(-12, -5 + l * 6, 24, 2);
    ctx.restore();
  }

  // Drifting bubbles and plankton motes.
  for (let i = 0; i < 46; i++) {
    const bx = hash(i * 13) * W;
    const by = H - ((hash(i * 17) * H + t * (0.012 + hash(i) * 0.03)) % H);
    const r = 1.2 + hash(i * 19) * 3.4;
    ctx.strokeStyle = 'rgba(180,235,255,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 0.001 + i) * 6, by, r, 0, Math.PI * 2); ctx.stroke();
  }
  const vignette = ctx.createRadialGradient(640, 340, 380, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
}

// The player: Sella, diver-librarian, lantern in hand, ledger on her back.
export function drawPlayer(ctx, x, y, t, scale = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 0.0016) * 5); ctx.scale(scale, scale);
  // Lantern glow
  const glow = ctx.createRadialGradient(58, -58, 4, 58, -58, 130);
  glow.addColorStop(0, 'rgba(255,205,110,0.5)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(58, -58, 130, 0, Math.PI * 2); ctx.fill();
  // Coat (teal, brass-trimmed)
  const coat = ctx.createLinearGradient(0, -120, 0, 60);
  coat.addColorStop(0, '#177e89'); coat.addColorStop(1, '#0b3d4a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-34, 62); ctx.quadraticCurveTo(-44, -40, -22, -96);
  ctx.quadraticCurveTo(0, -112, 24, -96);
  ctx.quadraticCurveTo(46, -38, 38, 62); ctx.quadraticCurveTo(0, 76, -34, 62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -100); ctx.lineTo(2, 62); ctx.stroke();
  // Ledger strapped to the back
  ctx.save(); ctx.translate(-40, -52); ctx.rotate(0.24);
  ctx.fillStyle = '#6d2e35'; roundRect(ctx, -16, -26, 34, 52, 4); ctx.fill();
  ctx.fillStyle = '#f0e2bc'; ctx.fillRect(-12, -22, 26, 44);
  ctx.fillStyle = '#c9973f'; ctx.fillRect(-16, -4, 34, 7);
  ctx.restore();
  // Glass diving helm with face
  const helm = ctx.createRadialGradient(-8, -140, 6, 0, -128, 46);
  helm.addColorStop(0, 'rgba(210,245,255,0.95)'); helm.addColorStop(0.55, 'rgba(120,200,230,0.55)'); helm.addColorStop(1, 'rgba(40,110,150,0.75)');
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(2, -126, 25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2418';
  ctx.beginPath(); ctx.arc(2, -140, 25, Math.PI * 1.02, Math.PI * 1.98); ctx.fill(); // hair
  ctx.fillStyle = '#20242c';
  ctx.beginPath(); ctx.arc(12, -124, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a4b3a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(12, -112, 7, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = helm; ctx.beginPath(); ctx.arc(0, -128, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#d9a441';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 42, -128 + Math.sin(a) * 42, 3.4, 0, Math.PI * 2); ctx.fill(); }
  // Arm + lantern
  ctx.strokeStyle = '#0e5a66'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(26, -72); ctx.quadraticCurveTo(56, -84, 58, -70); ctx.stroke();
  ctx.fillStyle = '#3a2c14'; roundRect(ctx, 44, -70, 28, 36, 5); ctx.fill();
  ctx.fillStyle = '#ffd873'; roundRect(ctx, 49, -64, 18, 24, 4); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(58, -52, 6 + Math.sin(t * 0.01) * 1.2, 0, Math.PI * 2); ctx.fill();
  // Boots
  ctx.fillStyle = '#22303c';
  roundRect(ctx, -30, 58, 24, 14, 5); ctx.fill(); roundRect(ctx, 10, 58, 24, 14, 5); ctx.fill();
  ctx.restore();
}

function eye(ctx, x, y, r, color = '#ffe082') {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10141c'; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, Math.PI * 2); ctx.fill();
}

// Fifteen guardian silhouettes, one per enemy shape, tinted by hue.
export function drawCreature(ctx, shape, hue, x, y, scale, t, flash = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 0.0018 + x) * 6); ctx.scale(scale, scale);
  const body = `hsl(${hue},52%,42%)`, dark = `hsl(${hue},58%,27%)`, light = `hsl(${hue},70%,62%)`;
  const grad = ctx.createLinearGradient(0, -110, 0, 80);
  grad.addColorStop(0, light); grad.addColorStop(0.55, body); grad.addColorStop(1, dark);
  ctx.fillStyle = grad; ctx.strokeStyle = dark; ctx.lineWidth = 3;

  const ellipse = (cx, cy, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); };
  const tentacle = (x0, len, sway, w) => {
    ctx.strokeStyle = body; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, 20);
    ctx.quadraticCurveTo(x0 + sway, 20 + len * 0.55, x0 + sway * 1.7 + Math.sin(t * 0.003 + x0) * 8, 20 + len);
    ctx.stroke();
  };

  if (shape === 'crab') {
    for (const s of [-1, 1]) {
      ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * 52, 26 + i * 12); ctx.lineTo(s * (96 + i * 8), 58 + i * 10); ctx.stroke(); }
      ctx.fillStyle = grad; ellipse(s * 92, -34, 34, 26, s * 0.5);
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(s * 92, -52); ctx.lineTo(s * 128, -76); ctx.lineTo(s * 104, -30); ctx.closePath(); ctx.fill();
    }
    ellipse(0, 0, 74, 52);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ellipse(-22, -22, 34, 16, -0.4);
    for (const s of [-1, 1]) { ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s * 20, -44); ctx.lineTo(s * 26, -72); ctx.stroke(); eye(ctx, s * 27, -76, 9); }
  } else if (shape === 'eel' || shape === 'seahorse') {
    ctx.strokeStyle = body; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-84, 52);
    ctx.bezierCurveTo(-30, -34, 26, 44, 52, -52); ctx.stroke();
    ctx.strokeStyle = light; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-84, 44); ctx.bezierCurveTo(-30, -40, 26, 36, 52, -58); ctx.stroke();
    ctx.fillStyle = grad; ellipse(58, -58, 30, 24, 0.5);
    if (shape === 'seahorse') {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.moveTo(44, -82); ctx.lineTo(56, -104); ctx.lineTo(66, -82); ctx.lineTo(78, -100); ctx.lineTo(82, -76); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(84, -50); ctx.lineTo(118, -40); ctx.stroke();
    } else {
      ctx.fillStyle = '#e8fbff';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(66 + i * 7, -44); ctx.lineTo(70 + i * 7, -30); ctx.lineTo(74 + i * 7, -44); ctx.fill(); }
    }
    eye(ctx, 64, -66, 8);
  } else if (shape === 'jelly') {
    for (let i = -3; i <= 3; i++) tentacle(i * 18, 92 - Math.abs(i) * 8, i * 7, 9);
    const dome = ctx.createRadialGradient(-20, -84, 8, 0, -40, 96);
    dome.addColorStop(0, `hsla(${hue},90%,82%,0.95)`); dome.addColorStop(1, `hsla(${hue},65%,45%,0.82)`);
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.arc(0, -18, 78, Math.PI, 0); ctx.quadraticCurveTo(40, 16, 0, 8); ctx.quadraticCurveTo(-40, 16, -78, -18); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,170,0.9)'; ellipse(0, -52, 26, 34);
    eye(ctx, -24, -34, 8, '#fff'); eye(ctx, 24, -34, 8, '#fff');
  } else if (shape === 'squid' || shape === 'kraken') {
    const arms = shape === 'kraken' ? 8 : 6;
    for (let i = 0; i < arms; i++) tentacle(-62 + i * (124 / (arms - 1)), shape === 'kraken' ? 118 : 96, (i - arms / 2) * 9, shape === 'kraken' ? 17 : 12);
    ellipse(0, -46, 58, 78);
    ctx.beginPath(); ctx.moveTo(-58, -78); ctx.quadraticCurveTo(0, -168, 58, -78); ctx.quadraticCurveTo(0, -104, -58, -78); ctx.fill();
    if (shape === 'kraken') {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.moveTo(-34, -128); ctx.lineTo(-20, -158); ctx.lineTo(-6, -132); ctx.lineTo(8, -162); ctx.lineTo(22, -132); ctx.lineTo(36, -154); ctx.lineTo(40, -122); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6d2e35'; roundRect(ctx, 52, -34, 44, 58, 5); ctx.fill();
      ctx.fillStyle = '#f0e2bc'; ctx.fillRect(58, -28, 32, 46);
    }
    eye(ctx, -24, -52, 11); eye(ctx, 24, -52, 11);
  } else if (shape === 'angler') {
    ellipse(0, 0, 86, 62);
    ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(126, -44); ctx.lineTo(126, 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-78 + i * 13, 22); ctx.lineTo(-72 + i * 13, 44); ctx.lineTo(-66 + i * 13, 22); ctx.fill(); }
    ctx.strokeStyle = dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-30, -56); ctx.quadraticCurveTo(-66, -118, -96, -104); ctx.stroke();
    const lure = ctx.createRadialGradient(-98, -102, 2, -98, -102, 42);
    lure.addColorStop(0, 'rgba(255,240,170,1)'); lure.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = lure; ctx.beginPath(); ctx.arc(-98, -102, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d2e35'; roundRect(ctx, 30, -96, 40, 52, 4); ctx.fill();
    ctx.fillStyle = '#f0e2bc'; ctx.fillRect(36, -90, 28, 40);
    eye(ctx, -42, -22, 10);
  } else if (shape === 'ray') {
    const flap = Math.sin(t * 0.004) * 14;
    ctx.beginPath();
    ctx.moveTo(-138, -6 + flap); ctx.quadraticCurveTo(-60, -64, 0, -44);
    ctx.quadraticCurveTo(60, -64, 138, -6 + flap);
    ctx.quadraticCurveTo(60, 44, 0, 52); ctx.quadraticCurveTo(-60, 44, -138, -6 + flap);
    ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 50); ctx.quadraticCurveTo(26, 96, 62, 122); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-72 + i * 24, -12 + (i % 2) * 20, 5, 0, Math.PI * 2); ctx.fill(); }
    eye(ctx, -20, -30, 8); eye(ctx, 20, -30, 8);
  } else if (shape === 'turtle' || shape === 'clam') {
    if (shape === 'turtle') {
      ellipse(78, -6, 30, 24); eye(ctx, 88, -14, 8);
      ctx.fillStyle = dark; ellipse(-58, 46, 34, 16, 0.5); ellipse(52, 48, 34, 16, -0.4);
      ctx.fillStyle = grad;
    }
    ctx.beginPath(); ctx.arc(0, 34, 92, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 36, 34); ctx.quadraticCurveTo(i * 42, -34, i * 24, -52 + Math.abs(i) * 8); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 34, 58, Math.PI, 0); ctx.stroke();
    if (shape === 'clam') {
      const pearl = ctx.createRadialGradient(-8, -6, 2, 0, 2, 30);
      pearl.addColorStop(0, '#ffffff'); pearl.addColorStop(1, '#b39ddb');
      ctx.fillStyle = pearl; ctx.beginPath(); ctx.arc(0, 4, 27, 0, Math.PI * 2); ctx.fill();
      eye(ctx, -13, -2, 6, '#fff'); eye(ctx, 13, -2, 6, '#fff');
    } else {
      ctx.fillStyle = '#f0e2bc'; roundRect(ctx, -30, -96, 60, 42, 4); ctx.fill();
      ctx.fillStyle = '#6d2e35'; ctx.fillRect(-30, -96, 60, 9);
    }
  } else if (shape === 'urchin') {
    ctx.strokeStyle = dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2, r1 = 48, r2 = 96 + (i % 3) * 14;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1 - 6);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2 - 6); ctx.stroke();
    }
    ellipse(0, -6, 58, 54);
    eye(ctx, -20, -16, 10, '#ff8a80'); eye(ctx, 20, -16, 10, '#ff8a80');
    ctx.strokeStyle = '#10141c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 14, 18, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  } else if (shape === 'knight' || shape === 'brute') {
    ellipse(0, 8, shape === 'brute' ? 78 : 56, shape === 'brute' ? 84 : 76);
    ctx.fillStyle = dark; ellipse(-70, 30, 26, 48, 0.35); ellipse(70, 30, 26, 48, -0.35);
    ctx.fillStyle = grad; ellipse(0, -78, 40, 38);
    if (shape === 'knight') {
      ctx.fillStyle = '#37474f'; roundRect(ctx, -42, -116, 84, 66, 18); ctx.fill();
      ctx.fillStyle = '#90a4ae'; ctx.fillRect(-42, -116, 84, 12);
      ctx.fillStyle = '#10141c'; roundRect(ctx, -30, -92, 60, 12, 6); ctx.fill();
      eye(ctx, -16, -86, 6, '#80d8ff'); eye(ctx, 16, -86, 6, '#80d8ff');
      ctx.strokeStyle = '#ef5350'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -116); ctx.quadraticCurveTo(38, -150, 66, -128); ctx.stroke();
      ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(84, 44); ctx.lineTo(118, -66); ctx.stroke();
      ctx.fillStyle = '#d9a441'; ctx.fillRect(66, 34, 34, 9);
      ctx.fillStyle = '#26547c'; roundRect(ctx, -104, -40, 46, 84, 12); ctx.fill();
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 4; roundRect(ctx, -104, -40, 46, 84, 12); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(-58 + hash(i * 3) * 116, -52 + hash(i * 7) * 110, 6 + hash(i) * 8, 0, Math.PI * 2); ctx.fill(); }
      eye(ctx, -18, -84, 9, '#ff8a80'); eye(ctx, 18, -84, 9, '#ff8a80');
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 15, -52); ctx.lineTo(-17 + i * 15, -34); ctx.lineTo(-10 + i * 15, -52); ctx.fill(); }
    }
  } else { // whale / leviathan
    const big = shape === 'leviathan';
    ctx.beginPath();
    ctx.moveTo(-150, 6); ctx.quadraticCurveTo(-96, -84, 6, -78);
    ctx.quadraticCurveTo(104, -72, 132, -6); ctx.quadraticCurveTo(104, 58, 0, 64);
    ctx.quadraticCurveTo(-104, 68, -150, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(126, -8); ctx.lineTo(186, -58); ctx.quadraticCurveTo(172, 0, 188, 52); ctx.lineTo(128, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,248,255,0.75)';
    ctx.beginPath(); ctx.moveTo(-148, 14); ctx.quadraticCurveTo(-60, 66, 60, 60); ctx.quadraticCurveTo(-40, 34, -148, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,70,0.4)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-120 + i * 30, 30); ctx.quadraticCurveTo(-104 + i * 30, 52, -84 + i * 30, 56); ctx.stroke(); }
    if (big) {
      ctx.fillStyle = '#e8d9a0';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(-118 + s * 8, -58); ctx.quadraticCurveTo(-150 + s * 26, -124, -104 + s * 30, -138);
        ctx.quadraticCurveTo(-96 + s * 14, -92, -88 + s * 6, -62); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffd54f';
      for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-70 + i * 42, -46 + (i % 2) * 16); ctx.rotate(0.78); ctx.fillRect(-7, -7, 14, 14); ctx.restore(); }
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(-104, -2, 30, 0.2, 2.6); ctx.stroke();
    }
    eye(ctx, -102, -26, big ? 12 : 10, big ? '#ffd54f' : '#ffe082');
  }

  if (flash > 0) {
    ctx.globalAlpha = Math.min(0.75, flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -20, 96, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Small line icons shared by cards, intents, relics and map nodes.
export function drawIcon(ctx, kind, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = (pts, close = false, fill = false) => {
    ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    if (close) ctx.closePath(); fill ? ctx.fill() : ctx.stroke();
  };
  switch (kind) {
    case 'blade': case 'sword': path([[-8, 10], [8, -10]]); path([[3, -11], [11, -11], [11, -3]], true, true); path([[-11, 5], [-5, 11]]); break;
    case 'shield': path([[0, -11], [9, -7], [9, 2], [0, 12], [-9, 2], [-9, -7]], true); path([[0, -6], [0, 7]]); break;
    case 'wave': case 'breath': case 'eel':
      ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-6, -7, 0, 2); ctx.quadraticCurveTo(6, 11, 11, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, 9); ctx.quadraticCurveTo(-6, 0, 0, 9); ctx.quadraticCurveTo(6, 18, 11, 9); ctx.stroke(); break;
    case 'eye': ctx.beginPath(); ctx.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill(); break;
    case 'bolt': path([[3, -12], [-6, 2], [0, 2], [-3, 12], [7, -3], [1, -3]], true, true); break;
    case 'heart': ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-14, -2, -8, -12, 0, -5); ctx.bezierCurveTo(8, -12, 14, -2, 0, 10); ctx.fill(); break;
    case 'flame': case 'lantern': case 'phoenix':
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.bezierCurveTo(9, -2, 10, 6, 0, 12); ctx.bezierCurveTo(-10, 6, -8, -4, 0, -12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(0, 5, 3.6, 0, Math.PI * 2); ctx.fill(); break;
    case 'coin': ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke(); ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center'; ctx.fillText('G', 0, 4.5); break;
    case 'skull': ctx.beginPath(); ctx.arc(0, -2, 9, Math.PI * 0.9, Math.PI * 2.1); ctx.lineTo(6, 9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#14202e'; ctx.beginPath(); ctx.arc(-4, -2, 2.6, 0, Math.PI * 2); ctx.arc(4, -2, 2.6, 0, Math.PI * 2); ctx.fill(); break;
    case 'question': ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center'; ctx.fillText('?', 0, 8); break;
    case 'book': case 'cathedral': path([[-9, -10], [0, -6], [9, -10], [9, 10], [0, 6], [-9, 10]], true); path([[0, -6], [0, 6]]); break;
    case 'anchor': ctx.beginPath(); ctx.arc(0, -8, 3.4, 0, Math.PI * 2); ctx.stroke(); path([[0, -5], [0, 11]]); path([[-8, -1], [8, -1]]);
      ctx.beginPath(); ctx.arc(0, 2, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); break;
    case 'bell': path([[-8, 8], [-6, -4], [0, -10], [6, -4], [8, 8]], true); ctx.beginPath(); ctx.arc(0, 11, 2.6, 0, Math.PI * 2); ctx.fill(); break;
    case 'crown': path([[-11, 8], [-11, -6], [-4, 1], [0, -10], [4, 1], [11, -6], [11, 8]], true, true); break;
    case 'compass': ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.stroke(); path([[0, -8], [3, 0], [0, 8], [-3, 0]], true, true); break;
    case 'pearl': case 'shell': ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(-3, -3, 3, 0, Math.PI * 2); ctx.fill(); break;
    case 'quill': case 'bookmark': path([[8, -11], [-6, 8], [-9, 11], [-2, 10], [9, -4]], true); path([[-6, 8], [6, -8]]); break;
    case 'whale': case 'abyss': ctx.beginPath(); ctx.ellipse(-2, 1, 11, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      path([[8, 0], [13, -6], [13, 6]], true, true); break;
    case 'fangs': case 'sting': case 'dart': case 'harpoon':
      path([[-8, -9], [-3, 9], [1, -9]], true, true); path([[3, -9], [8, 9], [11, -9]], true, true); break;
    case 'kelp': case 'cloud': case 'knot':
      ctx.beginPath(); ctx.moveTo(0, 11); ctx.bezierCurveTo(-9, 2, 9, -3, 0, -11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 11); ctx.bezierCurveTo(-13, 3, 2, -2, -6, -10); ctx.stroke(); break;
    case 'seal': case 'balm': ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke(); break;
    case 'fist': roundRect(ctx, -8, -6, 16, 15, 5); ctx.fill(); path([[-8, -1], [8, -1]]); break;
    case 'up': path([[0, 10], [0, -9]]); path([[-6, -3], [0, -11], [6, -3]]); break;
    case 'hex': path([[0, -11], [10, -5], [10, 6], [0, 12], [-10, 6], [-10, -5]], true); ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill(); break;
    default: ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// One spell-page card face. (x, y) is the top-left; w/h the card size.
export function drawCardFace(ctx, instance, x, y, w, h, opts = {}) {
  const def = cardDef(instance);
  const rarity = RARITY_COLORS[def.rarity];
  ctx.save();
  if (opts.rotation) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.rotation); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  if (opts.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, x + 4, y + 7, w, h, 13); ctx.fill();
  }
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fdf6df'); body.addColorStop(0.55, '#f3e5c0'); body.addColorStop(1, '#e2cd97');
  ctx.fillStyle = body; roundRect(ctx, x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd54f' : rarity; ctx.lineWidth = opts.selected ? 5 : 3.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,90,40,0.45)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 9); ctx.stroke();

  // Art window: a little drowned scene per page.
  const ax = x + 11, ay = y + 34, aw = w - 22, ah = h * 0.315;
  const art = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  art.addColorStop(0, `hsl(${def.hue},68%,46%)`); art.addColorStop(1, `hsl(${def.hue + 24},72%,20%)`);
  ctx.fillStyle = art; roundRect(ctx, ax, ay, aw, ah, 8); ctx.fill();
  ctx.save(); roundRect(ctx, ax, ay, aw, ah, 8); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(ax + hash(i * 7 + def.hue) * aw, ay + hash(i * 11) * ah, 2 + hash(i) * 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ax, ay + ah * 0.78);
  ctx.quadraticCurveTo(ax + aw * 0.3, ay + ah * 0.62, ax + aw * 0.55, ay + ah * 0.78);
  ctx.quadraticCurveTo(ax + aw * 0.8, ay + ah * 0.94, ax + aw, ay + ah * 0.78); ctx.stroke();
  drawIcon(ctx, def.art, ax + aw / 2, ay + ah / 2, Math.min(aw, ah) * 0.92, 'rgba(255,248,220,0.96)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,65,25,0.6)'; ctx.lineWidth = 1.4; roundRect(ctx, ax, ay, aw, ah, 8); ctx.stroke();

  // Cost orb, name, type ribbon, rules text, rarity gem.
  const orb = ctx.createRadialGradient(x + 15, y + 13, 2, x + 19, y + 19, 19);
  orb.addColorStop(0, '#b3e5fc'); orb.addColorStop(0.6, '#29b6f6'); orb.addColorStop(1, '#01579b');
  ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(x + 19, y + 19, 16.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(w * 0.145)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(def.cost), x + 19, y + 20);

  ctx.fillStyle = '#2c2114';
  let nameSize = Math.round(w * 0.108);
  ctx.font = `bold ${nameSize}px Georgia, serif`;
  while (ctx.measureText(def.name).width > w - 52 && nameSize > 10) { nameSize -= 1; ctx.font = `bold ${nameSize}px Georgia, serif`; }
  ctx.textAlign = 'left';
  ctx.fillText(def.name, x + 40, y + 20);

  const typeY = ay + ah + 7;
  ctx.fillStyle = TYPE_COLORS[def.type];
  roundRect(ctx, x + w / 2 - 42, typeY, 84, 17, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(w * 0.072)}px Georgia, serif`; ctx.textAlign = 'center';
  ctx.fillText(def.type.toUpperCase(), x + w / 2, typeY + 9);

  ctx.fillStyle = '#3a2c18';
  ctx.font = `${Math.round(w * 0.088)}px Georgia, serif`;
  wrapText(ctx, def.text, x + w / 2, typeY + 34, w - 24, Math.round(w * 0.108));

  ctx.save(); ctx.translate(x + w / 2, y + h - 13); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = rarity; ctx.fillRect(-5.5, -5.5, 11, 11);
  ctx.strokeStyle = 'rgba(90,65,25,0.7)'; ctx.lineWidth = 1.2; ctx.strokeRect(-5.5, -5.5, 11, 11);
  ctx.restore();
  if (opts.dim) { ctx.fillStyle = 'rgba(10,20,35,0.45)'; roundRect(ctx, x, y, w, h, 13); ctx.fill(); }
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}
