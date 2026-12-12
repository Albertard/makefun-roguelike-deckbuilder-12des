// render.js — every screen of Tidebound Ledger drawn on one 1280x720 canvas:
// title, branching room map, card combat (deck, hand, energy, intents),
// reward / rest / shop / event rooms, deck & help overlays, run endings.
// Buttons are registered into G.buttons each frame for main.js input.

import { drawBackdrop, drawPlayer, drawCreature, drawCardFace, drawIcon, roundRect, wrapText } from './art.js';
import { cardDef, cardPrice } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_KINDS, MAP_FLOORS, reachableNodes } from './map.js';
import { RELIC_BY_ID } from './relics.js';

export const W = 1280, H = 720;

function button(G, id, x, y, w, h, data = null) {
  G.buttons.push({ id, x, y, w, h, data });
  return { x, y, w, h };
}
function hovered(G, x, y, w, h) {
  return G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
}
function drawButton(ctx, G, id, x, y, w, h, label, opts = {}) {
  button(G, id, x, y, w, h, opts.data);
  const hot = hovered(G, x, y, w, h) && !opts.disabled;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#455a66'); grad.addColorStop(1, '#2c3e48'); }
  else if (opts.primary) { grad.addColorStop(0, hot ? '#ffb74d' : '#f39c3c'); grad.addColorStop(1, hot ? '#e65100' : '#bf5b12'); }
  else { grad.addColorStop(0, hot ? '#1d6f8a' : '#14506b'); grad.addColorStop(1, hot ? '#124a63' : '#0b3449'); }
  ctx.fillStyle = grad; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe0b2' : 'rgba(140,220,255,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#9db8c4' : '#ffffff';
  ctx.font = `bold ${opts.size || 19}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function panel(ctx, x, y, w, h, title = '') {
  ctx.fillStyle = 'rgba(5,26,42,0.88)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.75)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(140,220,255,0.25)'; ctx.lineWidth = 1;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 14); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + 46);
  }
}

function hpBar(ctx, x, y, w, hp, maxHp, h = 17) {
  ctx.fillStyle = 'rgba(0,0,0,0.62)'; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, frac > 0.35 ? '#66bb6a' : '#ef5350');
  grad.addColorStop(1, frac > 0.35 ? '#2e7d32' : '#b71c1c');
  if (frac > 0) { ctx.fillStyle = grad; roundRect(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${h - 3}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function statusChips(ctx, chips, cx, y) {
  const shown = chips.filter(([, v]) => v > 0);
  if (!shown.length) return;
  ctx.font = 'bold 13px Georgia, serif';
  const widths = shown.map(([label, v]) => ctx.measureText(`${label} ${v}`).width + 18);
  let x = cx - widths.reduce((a, b) => a + b + 6, -6) / 2;
  shown.forEach(([label, v, color], i) => {
    ctx.fillStyle = 'rgba(4,20,34,0.85)'; roundRect(ctx, x, y, widths[i], 21, 10); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center';
    ctx.fillText(`${label} ${v}`, x + widths[i] / 2, y + 15);
    x += widths[i] + 6;
  });
}

function relicRow(ctx, G, x, y) {
  G.run.relics.forEach((id, i) => {
    const relic = RELIC_BY_ID[id];
    const cx = x + i * 40;
    ctx.fillStyle = 'rgba(5,26,42,0.85)';
    ctx.beginPath(); ctx.arc(cx, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.8; ctx.stroke();
    drawIcon(ctx, relic.glyph, cx, y, 21, `hsl(${relic.hue},80%,72%)`);
    if (hovered(G, cx - 16, y - 16, 32, 32)) {
      ctx.fillStyle = 'rgba(4,20,34,0.94)'; roundRect(ctx, cx - 105, y + 22, 210, 52, 10); ctx.fill();
      ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(relic.name, cx, y + 41);
      ctx.fillStyle = '#d7ecf5'; ctx.font = '12px Georgia, serif';
      wrapText(ctx, relic.text, cx, y + 58, 196, 14);
    }
  });
}

// Top bar shared by run screens: HP, gold, floor, deck / map / help buttons.
function drawTopBar(ctx, G) {
  ctx.fillStyle = 'rgba(3,16,28,0.82)'; ctx.fillRect(0, 0, W, 56);
  ctx.strokeStyle = 'rgba(232,179,75,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(W, 56); ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('TIDEBOUND LEDGER', 18, 36);
  drawIcon(ctx, 'heart', 252, 28, 22, '#ef5350');
  hpBar(ctx, 270, 18, 168, G.run.hp, G.run.maxHp, 21);
  drawIcon(ctx, 'coin', 464, 28, 21, '#ffd54f');
  ctx.fillStyle = '#ffe082'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`${G.run.gold} gold`, 482, 36);
  const floor = G.currentNode ? G.currentNode.floor + 1 : 0;
  ctx.fillStyle = '#b3e5fc';
  ctx.fillText(`Floor ${floor} / ${MAP_FLOORS}`, 606, 36);
  relicRow(ctx, G, 756, 28);
  drawButton(ctx, G, 'deckBtn', 1052, 10, 64, 36, `Deck ${G.run.deck.length}`, { size: 14 });
  drawButton(ctx, G, 'mapBtn', 1122, 10, 54, 36, 'Map', { size: 14 });
  drawButton(ctx, G, 'helpBtn', 1182, 10, 54, 36, 'Help', { size: 14 });
}

export function enemyPositions(count) {
  if (count === 1) return [{ x: 905, y: 362 }];
  if (count === 2) return [{ x: 745, y: 366 }, { x: 1045, y: 366 }];
  return [{ x: 640, y: 368 }, { x: 880, y: 356 }, { x: 1115, y: 368 }];
}

function drawIntentBubble(ctx, enemy, cx, cy, t) {
  const intent = enemy.intent;
  if (!intent || enemy.dead) return;
  const label = intentLabel(intent, enemy);
  const kinds = {
    attack: ['sword', '#ef5350', `ATTACK ${label}`],
    guard: ['shield', '#64b5f6', `GUARD ${label}`],
    swell: ['up', '#ffb74d', `SWELL ${label}`],
    hex: ['hex', '#ce93d8', 'HEX YOU'],
    charge: ['bolt', '#ffd54f', 'CHARGING!'],
  };
  const [icon, color, text] = kinds[intent.k];
  ctx.font = 'bold 17px Georgia, serif';
  const w = ctx.measureText(text).width + 52;
  const x = cx - w / 2, y = cy + Math.sin(t * 0.004 + cx) * 3;
  ctx.fillStyle = 'rgba(8,18,32,0.92)'; roundRect(ctx, x, y, w, 38, 19); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 8, y + 38); ctx.lineTo(cx + 8, y + 38); ctx.lineTo(cx, y + 50); ctx.closePath();
  ctx.fillStyle = 'rgba(8,18,32,0.92)'; ctx.fill();
  drawIcon(ctx, icon, x + 24, y + 19, 25, color);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 42, y + 20);
  ctx.textBaseline = 'alphabetic';
}

function drawPile(ctx, G, id, x, y, count, label, hue) {
  button(G, id, x, y, 76, 104);
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = `hsl(${hue},55%,${26 + i * 6}%)`;
    roundRect(ctx, x + i * 3, y - i * 3, 70, 96, 9); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  drawIcon(ctx, 'book', x + 38, y + 34, 34, '#ffe9b8');
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(count), x + 38, y + 76);
  ctx.font = 'bold 12px Georgia, serif'; ctx.fillStyle = '#b3e5fc';
  ctx.fillText(label, x + 38, y + 112);
}

export function handLayout(count) {
  const w = 134, h = 188;
  const spacing = count <= 5 ? 142 : Math.min(142, 760 / Math.max(1, count - 1));
  const total = spacing * (count - 1) + w;
  const startX = 640 - total / 2;
  return Array.from({ length: count }, (_, i) => {
    const centerOffset = count === 1 ? 0 : (i / (count - 1) - 0.5);
    return { x: startX + i * spacing, y: 498 + Math.abs(centerOffset) * 24, w, h, rotation: centerOffset * 0.13 };
  });
}

function drawCombat(ctx, G) {
  const combat = G.combat;
  const boss = combat.enemies.some((e) => e.tier === 'boss');
  drawBackdrop(ctx, G.t, boss ? 'boss' : 'archive');
  drawTopBar(ctx, G);
  if (G.banner) {
    ctx.font = 'bold 21px Georgia, serif';
    const bw = Math.min(860, ctx.measureText(G.banner).width + 56);
    ctx.fillStyle = 'rgba(4,18,30,0.72)'; roundRect(ctx, 640 - bw / 2, 66, bw, 42, 21); ctx.fill();
    ctx.strokeStyle = 'rgba(232,179,75,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'center';
    ctx.fillText(G.banner, 640, 94);
  }

  // Player and her state.
  drawPlayer(ctx, 218, 366, G.t, 1.06);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('SELLA, DIVER-LIBRARIAN', 218, 458);
  hpBar(ctx, 128, 466, 180, G.run.hp, G.run.maxHp, 19);
  if (combat.block > 0) {
    drawIcon(ctx, 'shield', 106, 475, 30, '#64b5f6');
    ctx.fillStyle = '#bbdefb'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(String(combat.block), 98, 504);
  }
  statusChips(ctx, [
    ['STR', combat.str, '#ffcc80'], ['DEX', combat.dex, '#80cbc4'],
    ['REGEN', combat.regen, '#81c784'], ['THORNS', combat.thorns, '#a5d6a7'],
    ['WEAK', combat.weak, '#a5d6a7'], ['VULN', combat.vuln, '#ffab91'], ['FRAIL', combat.frail, '#ce93d8'],
  ], 218, 492);

  // Guardians with intents, HP and statuses.
  const positions = enemyPositions(combat.enemies.length);
  combat.enemies.forEach((enemy, i) => {
    const pos = positions[i];
    button(G, 'enemy', pos.x - 105, pos.y - 165, 210, 250, i);
    if (enemy.dead) {
      ctx.globalAlpha = 0.28;
      drawCreature(ctx, enemy.shape, enemy.hue, pos.x, pos.y + 34, 0.72, G.t);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#9db8c4'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(`${enemy.name} — drowned`, pos.x, pos.y + 108);
      return;
    }
    const scale = enemy.tier === 'boss' ? 1.32 : enemy.tier === 'elite' ? 1.08 : 0.86;
    const lungeX = enemy.lunge > 0 ? -Math.sin(enemy.lunge * Math.PI) * 34 : 0;
    drawCreature(ctx, enemy.shape, enemy.hue, pos.x + lungeX, pos.y, scale, G.t, enemy.flash);
    if (i === combat.targetIdx && combat.enemies.length > 1) {
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3;
      const r = 118 * scale + Math.sin(G.t * 0.006) * 4;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(pos.x + sx * r, pos.y - 30 + sy * r * 0.78 - sy * 26);
        ctx.lineTo(pos.x + sx * r, pos.y - 30 + sy * r * 0.78);
        ctx.lineTo(pos.x + sx * r - sx * 26, pos.y - 30 + sy * r * 0.78);
        ctx.stroke();
      }
    }
    drawIntentBubble(ctx, enemy, pos.x, pos.y - (enemy.tier === 'boss' ? 182 : 198) * scale, G.t);
    ctx.fillStyle = enemy.tier === 'normal' ? '#ffffff' : '#ffd54f';
    ctx.font = `bold ${enemy.tier === 'boss' ? 22 : 18}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillText(enemy.name.toUpperCase(), pos.x, pos.y + 100);
    hpBar(ctx, pos.x - 88, pos.y + 108, 176, enemy.hp, enemy.maxHp, 18);
    if (enemy.block > 0) {
      drawIcon(ctx, 'shield', pos.x - 112, pos.y + 117, 27, '#64b5f6');
      ctx.fillStyle = '#bbdefb'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(String(enemy.block), pos.x - 112, pos.y + 144);
    }
    statusChips(ctx, [
      ['STR', enemy.str, '#ffcc80'], ['WEAK', enemy.weak, '#a5d6a7'],
      ['VULN', enemy.vuln, '#ffab91'], ['POISON', enemy.poison, '#9ccc65'],
    ], pos.x, pos.y + 132);
  });

  // Energy orbs + counter, draw/discard piles, End Turn.
  const ex = 84, ey = 618;
  const orbGrad = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  orbGrad.addColorStop(0, '#fff9c4'); orbGrad.addColorStop(0.45, '#ffd54f'); orbGrad.addColorStop(1, '#e65100');
  ctx.fillStyle = orbGrad; ctx.beginPath(); ctx.arc(ex, ey, 48, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#4a2c00'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${combat.energy}/${combat.maxEnergy}`, ex, ey - 6);
  ctx.font = 'bold 13px Georgia, serif'; ctx.fillText('ENERGY', ex, ey + 22);
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < combat.maxEnergy; i++) {
    ctx.fillStyle = i < combat.energy ? '#ffd54f' : 'rgba(255,213,79,0.22)';
    ctx.beginPath(); ctx.arc(ex - (combat.maxEnergy - 1) * 13 + i * 26, ey + 62, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  drawPile(ctx, G, 'drawPile', 20, 348, combat.drawPile.length, 'DRAW PILE', 205);
  drawPile(ctx, G, 'discardPile', 1178, 348, combat.discard.length, 'DISCARD', 265);
  if (combat.exhaust.length) {
    ctx.fillStyle = '#ce93d8'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`Exhausted: ${combat.exhaust.length}`, 1216, 492);
  }
  drawButton(ctx, G, 'endTurn', 1086, 584, 168, 58, 'END TURN ▸', { primary: true, size: 21 });
  ctx.fillStyle = '#b3e5fc'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Space / Enter', 1170, 662);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`Turn ${combat.turn}`, 26, 84);

  // The hand: fan of spell-pages, hover lifts, unaffordable pages dim.
  const layout = handLayout(combat.hand.length);
  combat.hand.forEach((instance, i) => {
    const slot = layout[i];
    const def = cardDef(instance);
    const hot = G.hoverCard === i;
    const lift = hot ? 52 : 0;
    button(G, 'card', slot.x, slot.y - lift, slot.w, slot.h, i);
    drawCardFace(ctx, instance, slot.x, slot.y - lift, slot.w, slot.h, {
      rotation: hot ? 0 : slot.rotation,
      dim: def.cost > combat.energy,
      selected: hot,
    });
    ctx.fillStyle = 'rgba(4,20,34,0.88)';
    ctx.beginPath(); ctx.arc(slot.x + slot.w - 10, slot.y - lift + slot.h - 14, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String((i + 1) % 10), slot.x + slot.w - 10, slot.y - lift + slot.h - 9);
  });

  const lastLog = G.log[G.log.length - 1];
  if (lastLog) {
    ctx.fillStyle = 'rgba(4,18,30,0.78)'; roundRect(ctx, 390, 114, 500, 30, 15); ctx.fill();
    ctx.fillStyle = '#d7ecf5'; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(lastLog, 640, 134);
  }
}

function nodeXY(node) {
  if (node.kind === 'boss') return { x: 640, y: 134 };
  return { x: 452 + node.lane * 126, y: 656 - node.floor * 37.5 };
}

function drawMap(ctx, G, overlay = false) {
  if (!overlay) { drawBackdrop(ctx, G.t); drawTopBar(ctx, G); }
  else { ctx.fillStyle = 'rgba(2,10,20,0.86)'; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CHART OF THE DROWNED ARCHIVE', 640, 84);
  ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('Choose a glowing room — every road climbs to the Leviathan.', 640, 706);

  const reachable = overlay ? [] : reachableNodes(G.map, G.currentNode);
  // Roads first, under the rooms.
  for (const floor of G.map) for (const node of floor) {
    const a = nodeXY(node);
    for (const next of node.next) {
      const b = nodeXY(next);
      const live = reachable.includes(next) && (node === G.currentNode || !G.currentNode);
      ctx.strokeStyle = node.visited && next.visited ? 'rgba(255,217,138,0.75)'
        : live ? 'rgba(255,213,79,0.9)' : 'rgba(140,200,230,0.30)';
      ctx.lineWidth = live ? 3.4 : 2;
      ctx.setLineDash(node.visited ? [] : [6, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const floor of G.map) for (const node of floor) {
    const { x, y } = nodeXY(node);
    const kind = NODE_KINDS[node.kind];
    const isReachable = reachable.includes(node);
    const isCurrent = node === G.currentNode;
    const r = node.kind === 'boss' ? 34 : 21;
    if (isReachable) button(G, 'node', x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, node);
    if (isReachable) {
      ctx.fillStyle = `rgba(255,213,79,${0.20 + Math.sin(G.t * 0.006) * 0.10})`;
      ctx.beginPath(); ctx.arc(x, y, r + 13, 0, Math.PI * 2); ctx.fill();
    }
    const grad = ctx.createRadialGradient(x - 6, y - 8, 3, x, y, r + 4);
    grad.addColorStop(0, node.visited ? '#5b7a8c' : '#17597a');
    grad.addColorStop(1, node.visited ? '#2c4353' : '#082a42');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : isReachable ? '#ffd54f' : kind.color;
    ctx.lineWidth = isReachable || isCurrent ? 3.4 : 2.2; ctx.stroke();
    drawIcon(ctx, kind.glyph, x, y, r * 1.25, node.visited ? '#b0c4d0' : kind.color);
    if (node.kind === 'boss') {
      ctx.fillStyle = 'rgba(4,18,30,0.82)'; roundRect(ctx, x + 38, y - 20, 128, 44, 9); ctx.fill();
      ctx.fillStyle = '#ef9a9a'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText('THE TIDEBOUND', x + 44, y - 2);
      ctx.fillText('LEVIATHAN', x + 44, y + 17);
    }
    if (isCurrent) {
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('YOU ARE HERE', x, y + r + 18);
    }
  }

  // Side ledgers: run state (left) and room legend (right).
  panel(ctx, 26, 140, 300, 400);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('THE DIVE SO FAR', 48, 178);
  ctx.fillStyle = '#d7ecf5'; ctx.font = '16px Georgia, serif';
  const rows = [
    `Health: ${G.run.hp} / ${G.run.maxHp}`,
    `Gold: ${G.run.gold}`,
    `Deck: ${G.run.deck.length} pages`,
    `Guardians drowned: ${G.run.kills}`,
    `Score: ${G.run.score}`,
    `Seed: ${G.seed}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, 48, 212 + i * 28));
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('RELICS', 48, 402);
  if (!G.run.relics.length) { ctx.fillStyle = '#9db8c4'; ctx.font = '15px Georgia, serif'; ctx.fillText('None yet — elites guard them.', 48, 428); }
  G.run.relics.forEach((id, i) => {
    const relic = RELIC_BY_ID[id];
    drawIcon(ctx, relic.glyph, 62, 428 + i * 30, 22, `hsl(${relic.hue},80%,72%)`);
    ctx.fillStyle = '#d7ecf5'; ctx.font = '15px Georgia, serif';
    ctx.fillText(relic.name, 82, 433 + i * 30);
  });

  panel(ctx, 954, 140, 300, 400);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('ROOMS OF THE ARCHIVE', 976, 178);
  const legend = [
    ['battle', 'Battle — win pages & gold'],
    ['elite', 'Elite — win a relic'],
    ['rest', 'Rest — heal or upgrade'],
    ['shop', 'Shop — buy & remove pages'],
    ['event', 'Event — the archive bargains'],
    ['boss', 'Boss — the run ends here'],
  ];
  legend.forEach(([kind, text], i) => {
    drawIcon(ctx, NODE_KINDS[kind].glyph, 992, 214 + i * 40, 26, NODE_KINDS[kind].color);
    ctx.fillStyle = '#d7ecf5'; ctx.font = '15px Georgia, serif';
    ctx.fillText(text, 1014, 219 + i * 40);
  });
  ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 14px Georgia, serif';
  wrapText(ctx, 'Click a glowing room to enter it. D = deck, H = help, P = pause.', 1104, 472, 262, 19);

  if (overlay) drawButton(ctx, G, 'closeOverlay', 560, 664, 160, 42, 'CLOSE  (M)', { size: 16 });
}

function drawReward(ctx, G) {
  drawBackdrop(ctx, G.t); drawTopBar(ctx, G);
  panel(ctx, 190, 84, 900, 560, G.reward.title || 'VICTORY — CHOOSE A PAGE');
  ctx.fillStyle = '#ffe082'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(G.reward.subtitle, 640, 160);
  G.reward.cards.forEach((instance, i) => {
    const x = 262 + i * 272, y = 184, w = 204, h = 286;
    const hot = hovered(G, x, y, w, h);
    button(G, 'reward', x, y, w, h, i);
    drawCardFace(ctx, instance, x, y - (hot ? 14 : 0), w, h, { selected: hot });
    ctx.fillStyle = '#b3e5fc'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`Press ${i + 1} or click`, x + w / 2, y + h + 26);
  });
  drawButton(ctx, G, 'skipReward', 540, 556, 200, 50, 'SKIP PAGE', { size: 17 });
}

function drawRest(ctx, G) {
  drawBackdrop(ctx, G.t); drawTopBar(ctx, G);
  if (G.restMode === 'upgrade') {
    panel(ctx, 90, 76, 1100, 580, 'UPGRADE A PAGE');
    ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('Choose a page to inscribe with golden ink. Upgraded pages hit harder and guard deeper.', 640, 132);
    const cards = G.run.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.up).slice(0, 14);
    cards.forEach(({ c, i }, slot) => {
      const x = 140 + (slot % 7) * 148, y = 158 + Math.floor(slot / 7) * 216, w = 132, h = 186;
      button(G, 'upgrade', x, y, w, h, i);
      drawCardFace(ctx, c, x, y, w, h, { selected: hovered(G, x, y, w, h) });
    });
    drawButton(ctx, G, 'backRest', 540, 596, 200, 44, 'BACK', { size: 16 });
    return;
  }
  panel(ctx, 290, 110, 700, 470, 'A DRY READING NOOK');
  drawIcon(ctx, 'flame', 640, 216, 74, '#ff9f68');
  ctx.fillStyle = '#d7ecf5'; ctx.font = '17px Georgia, serif'; ctx.textAlign = 'center';
  wrapText(ctx, 'Candles burn in a pocket of dry air. Rest, mend your pages, and listen to the water think.', 640, 282, 560, 24);
  const heal = Math.floor(G.run.maxHp * 0.3);
  drawButton(ctx, G, 'restHeal', 370, 356, 250, 74, `REST  ·  Heal ${heal} HP`, { primary: true, size: 18 });
  drawButton(ctx, G, 'restUpgrade', 660, 356, 250, 74, 'UPGRADE A PAGE', { size: 18 });
  ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(`Current health: ${G.run.hp} / ${G.run.maxHp}`, 640, 486);
}

function drawShop(ctx, G) {
  drawBackdrop(ctx, G.t); drawTopBar(ctx, G);
  panel(ctx, 60, 76, 1160, 586, 'THE SUNKEN BOOKSHOP');
  ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(G.shop.line, 640, 130);
  G.shop.cards.forEach((item, i) => {
    const x = 104 + i * 196, y = 152, w = 164, h = 230;
    const price = cardPrice(item.instance);
    const afford = G.run.gold >= price && !item.sold;
    button(G, 'shopCard', x, y, w, h + 44, i);
    drawCardFace(ctx, item.instance, x, y, w, h, { dim: item.sold || !afford, selected: afford && hovered(G, x, y, w, h) });
    ctx.textAlign = 'center';
    if (item.sold) { ctx.fillStyle = '#ef9a9a'; ctx.font = 'bold 18px Georgia, serif'; ctx.fillText('SOLD', x + w / 2, y + h + 30); }
    else {
      drawIcon(ctx, 'coin', x + w / 2 - 34, y + h + 22, 22, '#ffd54f');
      ctx.fillStyle = afford ? '#ffe082' : '#ef9a9a'; ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText(`${price} gold`, x + w / 2 + 14, y + h + 29);
    }
  });
  // Relic + page-removal services along the counter.
  const relic = G.shop.relic ? RELIC_BY_ID[G.shop.relic] : null;
  button(G, 'shopRelic', 150, 452, 400, 118);
  ctx.fillStyle = 'rgba(10,44,66,0.9)'; roundRect(ctx, 150, 452, 400, 118, 14); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2; ctx.stroke();
  if (relic && !G.shop.relicSold) {
    drawIcon(ctx, relic.glyph, 206, 511, 58, `hsl(${relic.hue},80%,72%)`);
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(relic.name, 246, 494);
    ctx.fillStyle = '#d7ecf5'; ctx.font = '14px Georgia, serif';
    wrapText(ctx, relic.text, 246, 518, 288, 18, 'left');
    ctx.fillStyle = G.run.gold >= relic.price ? '#ffe082' : '#ef9a9a'; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`${relic.price} gold`, 246, 556);
  } else {
    ctx.fillStyle = '#9db8c4'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(relic ? 'RELIC SOLD' : 'NO RELIC TODAY', 350, 518);
  }
  drawButton(ctx, G, 'shopRemove', 600, 452, 300, 118,
    G.shop.removeUsed ? 'REMOVAL USED' : `REMOVE A PAGE · ${G.shop.removePrice}g`,
    { size: 17, disabled: G.shop.removeUsed || G.run.gold < G.shop.removePrice });
  drawButton(ctx, G, 'leaveShop', 940, 470, 200, 72, 'LEAVE ▸', { primary: true, size: 19 });
  if (G.shop.removing) {
    ctx.fillStyle = 'rgba(2,10,20,0.9)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 90, 76, 1100, 580, 'REMOVE A PAGE FROM YOUR DECK');
    G.run.deck.slice(0, 14).forEach((c, i) => {
      const x = 140 + (i % 7) * 148, y = 158 + Math.floor(i / 7) * 216, w = 132, h = 186;
      button(G, 'removeCard', x, y, w, h, i);
      drawCardFace(ctx, c, x, y, w, h, { selected: hovered(G, x, y, w, h) });
    });
    drawButton(ctx, G, 'cancelRemove', 540, 596, 200, 44, 'CANCEL', { size: 16 });
  }
}

function drawEvent(ctx, G) {
  drawBackdrop(ctx, G.t); drawTopBar(ctx, G);
  panel(ctx, 290, 96, 700, 520, G.event.title.toUpperCase());
  drawIcon(ctx, 'question', 640, 196, 62, '#4fc3f7');
  ctx.fillStyle = '#e8f4fa'; ctx.font = '18px Georgia, serif'; ctx.textAlign = 'center';
  wrapText(ctx, G.event.body, 640, 262, 580, 27);
  G.event.choices.forEach((choice, i) => {
    const y = 372 + i * 76;
    drawButton(ctx, G, 'eventChoice', 400, y, 480, 60, `${i + 1}.  ${choice.label}`, { size: 18, data: i });
    ctx.fillStyle = '#ffe082'; ctx.font = 'italic 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(choice.hint, 640, y + 52);
  });
}

function drawTitle(ctx, G) {
  drawBackdrop(ctx, G.t);
  drawCreature(ctx, 'leviathan', 215, 990, 368, 1.4, G.t);
  drawPlayer(ctx, 300, 392, G.t, 1.35);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(3,16,28,0.55)'; roundRect(ctx, 290, 58, 700, 196, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('TIDEBOUND LEDGER', 640, 138);
  ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('— The Drowned Archive —', 640, 180);
  ctx.fillStyle = '#e8f4fa'; ctx.font = '17px Georgia, serif';
  ctx.fillText('A roguelike deckbuilder: dive the flooded stacks, draft spell-pages,', 640, 214);
  ctx.fillText('read every guardian’s intent, and climb the chart to the Leviathan.', 640, 238);
  drawButton(ctx, G, 'start', 500, 500, 280, 66, '▶  BEGIN THE DIVE', { primary: true, size: 22 });
  ctx.fillStyle = '#d7ecf5'; ctx.font = '15px Georgia, serif';
  ctx.fillText('Click cards or press 1–9 · Space ends turn · D deck · M map · H help · P pause', 640, 606);
  ctx.fillStyle = '#8fb8c9'; ctx.font = '13px Georgia, serif';
  ctx.fillText(`Seed ${G.seed} — add ?seed=N to the address for a repeatable dive. Every run differs.`, 640, 634);
}

function drawEnding(ctx, G) {
  const won = G.screen === 'victory';
  drawBackdrop(ctx, G.t, won ? 'archive' : 'boss');
  if (won) drawPlayer(ctx, 640, 300, G.t, 1.5);
  else drawCreature(ctx, 'leviathan', 215, 640, 290, 1.5, G.t);
  panel(ctx, 340, 400, 600, 240, won ? 'THE ARCHIVE IS YOURS' : 'THE TIDE TAKES THE LEDGER');
  ctx.fillStyle = '#e8f4fa'; ctx.font = '17px Georgia, serif'; ctx.textAlign = 'center';
  wrapText(ctx, won
    ? 'The Leviathan bows its great head. Every drowned page surfaces, dry and legible, in your hands.'
    : 'Your lantern dims among the stacks. The pages you gathered drift on, waiting for the next diver.', 640, 492, 520, 25);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Score ${G.run.score}   ·   Floor ${G.currentNode ? G.currentNode.floor + 1 : 0}/${MAP_FLOORS}   ·   Guardians drowned ${G.run.kills}`, 640, 556);
  ctx.fillStyle = '#b3e5fc'; ctx.font = '15px Georgia, serif';
  ctx.fillText(`Deck ${G.run.deck.length} pages · Relics ${G.run.relics.length} · Gold ${G.run.gold}`, 640, 584);
  drawButton(ctx, G, 'restart', 520, 652, 240, 52, 'DIVE AGAIN  (R)', { primary: true, size: 18 });
}

function drawDeckOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(2,10,20,0.92)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 70, 44, 1140, 632, `YOUR DECK — ${G.run.deck.length} PAGES`);
  const counts = new Map();
  for (const c of G.run.deck) {
    const key = `${c.id}|${c.up ? 1 : 0}`;
    counts.set(key, { instance: c, n: (counts.get(key)?.n || 0) + 1 });
  }
  [...counts.values()].slice(0, 21).forEach(({ instance, n }, i) => {
    const x = 116 + (i % 7) * 154, y = 118 + Math.floor(i / 7) * 182, w = 138, h = 164;
    drawCardFace(ctx, instance, x, y, w, h);
    if (n > 1) {
      ctx.fillStyle = '#e65100'; ctx.beginPath(); ctx.arc(x + w - 4, y + 6, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(`x${n}`, x + w - 4, y + 12);
    }
  });
  drawButton(ctx, G, 'closeOverlay', 560, 640, 160, 40, 'CLOSE  (D)', { size: 15 });
}

function drawHelpOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(2,10,20,0.9)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 60, 800, 600, 'HOW TO DIVE');
  ctx.textAlign = 'left'; ctx.fillStyle = '#e8f4fa'; ctx.font = '17px Georgia, serif';
  const lines = [
    'GOAL — Climb the chart of drowned rooms (15 floors) and defeat',
    'the Tidebound Leviathan in the vault at the top. Death ends the run.',
    '',
    'COMBAT — You have 3 Energy each turn and draw 5 pages. Click a',
    'page (or press 1–9) to play it; click a guardian to target it.',
    'Space / Enter or END TURN passes the turn. Block absorbs damage',
    'and fades each turn. Watch the intent bubble above each guardian:',
    'ATTACK, GUARD, SWELL, HEX or CHARGING tells you what comes next.',
    '',
    'STATUSES — Weak: attacks deal 25% less. Vulnerable: take 50% more.',
    'Frail: Block gains 25% less. Poison ticks down each enemy turn.',
    'Strength / Dexterity raise attack / Block numbers for the fight.',
    '',
    'BUILDING — Win pages after battles, relics from elites, heal or',
    'upgrade at rest nooks, buy and remove pages in the bookshop, and',
    'bargain at events. A lean, upgraded deck beats a bloated one.',
    '',
    'KEYS — 1–9 play page · Space end turn · D deck · M map ·',
    'H help · P pause · S mute · R restart after a run ends.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 300, 140 + i * 25));
  drawButton(ctx, G, 'closeOverlay', 560, 606, 160, 40, 'CLOSE  (H)', { size: 15 });
}

function drawFloaters(ctx, G) {
  for (const f of G.floaters) {
    const alpha = Math.max(0, 1 - f.age / 1100);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4;
    const y = f.y - f.age * 0.045;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

export function renderGame(ctx, G) {
  G.buttons = [];
  ctx.clearRect(0, 0, W, H);
  switch (G.screen) {
    case 'title': drawTitle(ctx, G); break;
    case 'map': drawMap(ctx, G); break;
    case 'combat': drawCombat(ctx, G); break;
    case 'reward': drawReward(ctx, G); break;
    case 'rest': drawRest(ctx, G); break;
    case 'shop': drawShop(ctx, G); break;
    case 'event': drawEvent(ctx, G); break;
    case 'victory': case 'gameover': drawEnding(ctx, G); break;
    default: drawBackdrop(ctx, G.t);
  }
  if (G.overlay === 'deck') drawDeckOverlay(ctx, G);
  else if (G.overlay === 'map' && G.screen !== 'map') drawMap(ctx, G, true);
  else if (G.overlay === 'help') drawHelpOverlay(ctx, G);
  else if (G.overlay === 'pause') {
    ctx.fillStyle = 'rgba(2,10,20,0.82)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 440, 220, 400, 270, 'PAUSED');
    ctx.fillStyle = '#b3e5fc'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('The tide holds its breath.', 640, 330);
    drawButton(ctx, G, 'resume', 520, 366, 240, 54, 'RESUME  (P)', { primary: true, size: 18 });
  }
  drawFloaters(ctx, G);
}
