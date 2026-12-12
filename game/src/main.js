// main.js — Tidebound Ledger game flow and input: title, map choices, room
// entry (battle / elite / rest / shop / event / boss), rewards, endings,
// keyboard + mouse controls, and the deterministic ?shot= scenes used for
// the hand-in screenshots. Rules live in combat.js, drawing in render.js.

import { makeRng, seedFromQuery } from './rng.js';
import { starterDeck, rollCardReward, cardPrice, CARD_BY_ID } from './cards.js';
import { rollEncounter, spawnEnemy } from './enemies.js';
import { generateMap } from './map.js';
import { RELICS, RELIC_BY_ID, rollRelic, EVENTS, SHOPKEEPER_LINES } from './relics.js';
import { startCombat, playCard, endTurn, victorySpoils } from './combat.js';
import { renderGame, enemyPositions, handLayout } from './render.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const { seed, shot } = seedFromQuery(window.location.search);

const G = {
  screen: 'title', overlay: null, seed, shot, t: 0,
  run: null, map: null, currentNode: null, combat: null,
  reward: null, shop: null, event: null, restMode: null,
  mouse: { x: -100, y: -100 }, hoverCard: -1, buttons: [],
  floaters: [], log: [], banner: '', rng: makeRng(seed),
};

const hooks = {
  float(target, text, color) {
    let x = 218, y = 292;
    if (target !== 'player' && G.combat) {
      const i = G.combat.enemies.indexOf(target);
      const pos = enemyPositions(G.combat.enemies.length)[i] || { x: 880, y: 380 };
      x = pos.x; y = pos.y - 120;
    }
    G.floaters.push({ x: x + (G.floaters.length % 3 - 1) * 26, y, text, color, age: 0 });
  },
  log(text) { G.log.push(text); if (G.log.length > 30) G.log.shift(); },
  sfx(name) { if (sfx[name]) sfx[name](); },
};

function newRun(runSeed) {
  G.rng = makeRng(runSeed);
  G.run = {
    hp: 80, maxHp: 80, gold: 99, deck: starterDeck(), relics: [],
    kills: 0, score: 0, roomsCleared: 0,
  };
  G.map = generateMap(G.rng);
  G.currentNode = null;
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.overlay = null; G.floaters = []; G.log = []; G.banner = '';
}

function grantRelic(id) {
  if (!id || G.run.relics.includes(id)) return null;
  G.run.relics.push(id);
  if (id === 'abyssal-pearl') { G.run.maxHp += 12; G.run.hp = Math.min(G.run.maxHp, G.run.hp + 12); }
  hooks.log(`Relic gained: ${RELIC_BY_ID[id].name}.`);
  return RELIC_BY_ID[id];
}

function enterNode(node) {
  G.currentNode = node;
  node.visited = true;
  G.run.roomsCleared += 1;
  G.banner = '';
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startFight(node);
  else if (node.kind === 'rest') { G.restMode = null; G.screen = 'rest'; }
  else if (node.kind === 'shop') openShop();
  else if (node.kind === 'event') {
    G.event = G.rng.pick(EVENTS);
    G.screen = 'event';
  }
}

function startFight(node) {
  const ids = rollEncounter(G.rng, node.kind, node.floor);
  const enemies = ids.map((id) => spawnEnemy(G.rng, id, node.floor));
  G.combat = startCombat(G.run, enemies, G.rng, hooks);
  G.screen = 'combat';
  G.banner = node.kind === 'boss' ? 'THE TIDEBOUND LEVIATHAN AWAKENS'
    : node.kind === 'elite' ? `ELITE — ${enemies[0].name.toUpperCase()}`
    : `FLOOR ${node.floor + 1} — ${enemies.map((e) => e.name).join(' & ').toUpperCase()}`;
  hooks.log('Read their intents. Spend your energy well.');
}

function afterCombat() {
  if (!G.combat || !G.combat.result || G.combat.result === 'resolved') return;
  const result = G.combat.result;
  G.combat.result = 'resolved'; // spoils are paid exactly once
  const node = G.currentNode;
  if (result === 'defeat') {
    G.screen = 'gameover';
    sfx.defeat();
    return;
  }
  const spoils = victorySpoils(G.rng, node.kind, node.floor);
  const gold = Math.round(spoils.gold * (G.run.relics.includes('gilded-quill') ? 1.4 : 1));
  G.run.gold += gold;
  G.run.score += spoils.score;
  if (G.run.relics.includes('coral-heart')) G.run.hp = Math.min(G.run.maxHp, G.run.hp + 4);
  sfx.victory(); sfx.coin();
  if (node.kind === 'boss') {
    G.run.score += G.run.hp * 10;
    G.screen = 'victory';
    return;
  }
  let subtitle = `+${gold} gold  ·  Health ${G.run.hp}/${G.run.maxHp}`;
  if (node.kind === 'elite') {
    const relic = grantRelic(rollRelic(G.rng, G.run.relics));
    if (relic) subtitle += `  ·  Relic: ${relic.name}`;
  }
  G.reward = {
    title: node.kind === 'elite' ? 'ELITE SLAIN — CHOOSE A PAGE' : 'VICTORY — CHOOSE A PAGE',
    subtitle,
    cards: rollCardReward(G.rng, 3, node.kind === 'elite' ? 14 : 0),
  };
  G.screen = 'reward';
}

function checkCombatTransition() {
  if (G.screen === 'combat' && G.combat && G.combat.result) {
    // A short beat so the final blow / sinking guardian is seen.
    const result = G.combat.result;
    setTimeout(() => { if (G.screen === 'combat' && G.combat && G.combat.result === result) afterCombat(); }, shot ? 0 : 650);
  }
}

function openShop() {
  G.shop = {
    line: G.rng.pick(SHOPKEEPER_LINES),
    cards: rollCardReward(G.rng, 5, 6).map((instance) => ({ instance, sold: false })),
    relic: rollRelic(G.rng, G.run.relics),
    relicSold: false,
    removePrice: 75, removeUsed: false, removing: false,
  };
  G.screen = 'shop';
}

function applyEventChoice(choice) {
  if (choice.continue) { G.screen = 'map'; return; }
  const fx = choice.fx || {};
  const notes = [];
  if (fx.heal) { const h = Math.min(fx.heal, G.run.maxHp - G.run.hp); G.run.hp += h; notes.push(`Healed ${h} HP.`); sfx.heal(); }
  if (fx.gold) { G.run.gold += fx.gold; notes.push(`Gained ${fx.gold} gold.`); sfx.coin(); }
  if (fx.selfDmg) { G.run.hp -= fx.selfDmg; notes.push(`Lost ${fx.selfDmg} HP.`); }
  if (fx.maxHp) { G.run.maxHp += fx.maxHp; G.run.hp += fx.maxHp; notes.push(`Max HP +${fx.maxHp}.`); }
  if (fx.relic) { const r = grantRelic(rollRelic(G.rng, G.run.relics)); notes.push(r ? `Relic gained: ${r.name}.` : 'No relic remained.'); }
  if (fx.rareCard || fx.card) {
    const [card] = rollCardReward(G.rng, 1, fx.rareCard ? 90 : 0);
    G.run.deck.push(card); notes.push(`Page added: ${CARD_BY_ID[card.id].name}.`);
  }
  if (fx.upgradeRandom) {
    const times = fx.upgradeRandom === true ? 1 : fx.upgradeRandom;
    for (let i = 0; i < times; i++) {
      const plain = G.run.deck.filter((c) => !c.up);
      if (plain.length) { const c = G.rng.pick(plain); c.up = true; notes.push(`Upgraded ${CARD_BY_ID[c.id].name}.`); }
    }
  }
  if (fx.removeRandom && G.run.deck.length > 5) {
    const [gone] = G.run.deck.splice(G.rng.int(0, G.run.deck.length - 1), 1);
    notes.push(`Removed ${CARD_BY_ID[gone.id].name} from your deck.`);
  }
  if (!notes.length) notes.push('The archive keeps its secrets. You swim on.');
  G.run.score += 60;
  if (G.run.hp <= 0) { G.run.hp = 0; G.screen = 'gameover'; sfx.defeat(); return; }
  G.event = {
    title: G.event.title,
    body: notes.join(' '),
    choices: [{ label: 'Swim on', hint: 'Return to the chart', continue: true }],
  };
}

function handleButton(btn) {
  ensureAudio();
  const { id, data } = btn;
  if (G.overlay && !['closeOverlay', 'resume', 'deckBtn', 'mapBtn', 'helpBtn'].includes(id)) return;
  switch (id) {
    case 'start': newRun(seed); G.screen = 'map'; sfx.click(); break;
    case 'restart': newRun((seed + Math.floor(Math.random() * 99991)) >>> 0); G.screen = 'map'; break;
    case 'node': sfx.click(); enterNode(data); break;
    case 'card': if (playCard(G.run, G.combat, data, G.rng, hooks)) checkCombatTransition(); break;
    case 'enemy': G.combat.targetIdx = data; sfx.click(); break;
    case 'endTurn': endTurn(G.run, G.combat, G.rng, hooks); checkCombatTransition(); break;
    case 'drawPile': case 'deckBtn': G.overlay = G.overlay === 'deck' ? null : 'deck'; break;
    case 'discardPile': hooks.log(`Discard pile: ${G.combat.discard.length} pages.`); break;
    case 'mapBtn': G.overlay = G.overlay === 'map' ? null : 'map'; break;
    case 'helpBtn': G.overlay = G.overlay === 'help' ? null : 'help'; break;
    case 'closeOverlay': case 'resume': G.overlay = null; break;
    case 'reward': {
      const card = G.reward.cards[data];
      G.run.deck.push(card);
      hooks.log(`Page added: ${CARD_BY_ID[card.id].name}.`);
      G.reward = null; G.screen = 'map'; sfx.cardPlay();
      break;
    }
    case 'skipReward': G.reward = null; G.screen = 'map'; break;
    case 'restHeal': {
      const heal = Math.min(Math.floor(G.run.maxHp * 0.3), G.run.maxHp - G.run.hp);
      G.run.hp += heal; G.run.score += 40; sfx.heal(); G.screen = 'map';
      break;
    }
    case 'restUpgrade': G.restMode = 'upgrade'; break;
    case 'backRest': G.restMode = null; break;
    case 'upgrade':
      G.run.deck[data].up = true; G.run.score += 40; sfx.energy(); G.screen = 'map';
      break;
    case 'shopCard': {
      const item = G.shop.cards[data];
      const price = cardPrice(item.instance);
      if (!item.sold && G.run.gold >= price) {
        G.run.gold -= price; item.sold = true; G.run.deck.push(item.instance); sfx.coin();
      }
      break;
    }
    case 'shopRelic': {
      const relic = G.shop.relic && RELIC_BY_ID[G.shop.relic];
      if (relic && !G.shop.relicSold && G.run.gold >= relic.price) {
        G.run.gold -= relic.price; G.shop.relicSold = true; grantRelic(relic.id); sfx.coin();
      }
      break;
    }
    case 'shopRemove':
      if (!G.shop.removeUsed && G.run.gold >= G.shop.removePrice) G.shop.removing = true;
      break;
    case 'removeCard':
      G.run.deck.splice(data, 1);
      G.run.gold -= G.shop.removePrice;
      G.shop.removeUsed = true; G.shop.removing = false; sfx.coin();
      break;
    case 'cancelRemove': G.shop.removing = false; break;
    case 'leaveShop': G.shop = null; G.screen = 'map'; break;
    case 'eventChoice': applyEventChoice(G.event.choices[data]); break;
    default: break;
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  G.mouse = canvasPos(event);
  G.hoverCard = -1;
  if (G.screen === 'combat' && G.combat && !G.overlay) {
    const layout = handLayout(G.combat.hand.length);
    for (let i = layout.length - 1; i >= 0; i--) {
      const s = layout[i];
      if (G.mouse.x >= s.x && G.mouse.x <= s.x + s.w && G.mouse.y >= s.y - 52 && G.mouse.y <= s.y + s.h) {
        G.hoverCard = i; break;
      }
    }
  }
});
canvas.addEventListener('click', (event) => {
  G.mouse = canvasPos(event);
  const hit = [...G.buttons].reverse().find((b) =>
    G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h);
  if (hit) handleButton(hit);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'd' && G.run) { G.overlay = G.overlay === 'deck' ? null : 'deck'; return; }
  if (key === 'm' && G.run) { G.overlay = G.overlay === 'map' ? null : 'map'; return; }
  if (key === 'h' || key === '?') { G.overlay = G.overlay === 'help' ? null : 'help'; return; }
  if (key === 'p' || key === 'escape') { G.overlay = G.overlay === 'pause' ? null : 'pause'; return; }
  if (key === 's') { ensureAudio(); hooks.log(toggleMute() ? 'Sound muted.' : 'Sound on.'); return; }
  if (G.overlay) return;
  ensureAudio();
  if (G.screen === 'title' && (key === 'enter' || key === ' ')) { newRun(seed); G.screen = 'map'; return; }
  if ((G.screen === 'victory' || G.screen === 'gameover') && (key === 'r' || key === 'enter')) {
    newRun((seed + Math.floor(Math.random() * 99991)) >>> 0); G.screen = 'map'; return;
  }
  if (G.screen === 'combat' && G.combat) {
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      endTurn(G.run, G.combat, G.rng, hooks); checkCombatTransition();
    } else if (/^[0-9]$/.test(key)) {
      const idx = key === '0' ? 9 : Number(key) - 1;
      if (idx < G.combat.hand.length && playCard(G.run, G.combat, idx, G.rng, hooks)) checkCombatTransition();
    } else if (key === 'tab') {
      event.preventDefault();
      const alive = G.combat.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
      const at = alive.indexOf(G.combat.targetIdx);
      G.combat.targetIdx = alive[(at + 1) % alive.length];
    }
  } else if (G.screen === 'reward' && /^[1-3]$/.test(key)) {
    handleButton({ id: 'reward', data: Number(key) - 1 });
  } else if (G.screen === 'event' && /^[1-3]$/.test(key)) {
    const choice = G.event.choices[Number(key) - 1];
    if (choice) applyEventChoice(choice);
  }
});

// ---- deterministic screenshot scenes (?shot=cover|combat|map|reward) ----
// Each scene is built through the game's own run/combat constructors, then
// posed mid-action so the hand-in screenshots show a real, complete game.
function enrichDeck() {
  const extra = ['harpoon-line', 'kelp-weave', 'salt-sting', 'marginalia', 'abyssal-ward',
    'riptide-combo', 'lantern-flare', 'ink-cloud', 'coral-fangs', 'cross-reference'];
  for (const id of extra) G.run.deck.push({ id, up: id === 'harpoon-line' });
}

function poseCombat(enemyIds, handIds, pose) {
  const enemies = enemyIds.map((id) => spawnEnemy(G.rng, id, pose.floor));
  G.combat = startCombat(G.run, enemies, G.rng, hooks);
  G.combat.hand = handIds.map((id) => ({ id, up: pose.upgraded?.includes(id) || false }));
  G.combat.discard = pose.discard.map((id) => ({ id, up: false }));
  G.combat.drawPile = G.run.deck.slice(0, pose.drawCount);
  G.combat.energy = pose.energy;
  G.combat.block = pose.block || 0;
  G.combat.turn = pose.turn;
  enemies.forEach((enemy, i) => {
    enemy.intent = pose.intents[i];
    Object.assign(enemy, pose.enemyState?.[i] || {});
  });
  Object.assign(G.combat, pose.playerState || {});
  G.screen = 'combat';
  G.banner = pose.banner;
  G.log = [pose.log];
  G.floaters = pose.floaters || [];
}

function setupShot(name) {
  newRun(seed);
  enrichDeck();
  G.run.relics = ['brass-compass', 'iron-bookmark', 'coral-heart'];
  G.run.gold = 137;
  if (name === 'cover') {
    G.run.hp = 58; G.run.kills = 9; G.run.score = 1840;
    G.currentNode = G.map[8][0];
    poseCombat(['kraken-librarian', 'lantern-jelly'],
      ['inkstorm', 'abyssal-ward', 'salt-sting', 'riptide-combo', 'tide-guard'], {
        floor: 8, energy: 3, block: 8, turn: 3, drawCount: 9,
        discard: ['ink-slash', 'tide-guard', 'brine-dart'],
        intents: [{ k: 'attack', dmg: 7, hits: 2 }, { k: 'hex', vuln: 1 }],
        enemyState: [{ hp: 71, vuln: 2 }, { hp: 19, poison: 3 }],
        banner: 'ELITE — THE KRAKEN LIBRARIAN',
        log: 'Inkstorm is ready. The Kraken strikes twice — guard, or end it now?',
        floaters: [{ x: 628, y: 308, text: 'VULN 2', color: '#ffab91', age: 260 }],
      });
  } else if (name === 'combat') {
    G.run.hp = 47; G.run.kills = 6; G.run.score = 1215;
    G.currentNode = G.map[6][0];
    poseCombat(['drowned-knight', 'ink-squid', 'glass-eel'],
      ['harpoon-line', 'kelp-weave', 'cross-reference', 'coral-fangs', 'marginalia'], {
        floor: 6, energy: 2, block: 12, turn: 4, drawCount: 7,
        discard: ['ink-slash', 'ink-slash', 'tide-guard', 'catalogue', 'brine-dart', 'tide-guard'],
        intents: [{ k: 'charge' }, { k: 'attack', dmg: 4, hits: 3 }, { k: 'attack', dmg: 7 }],
        enemyState: [{ hp: 38, block: 12 }, { hp: 17, poison: 4, weak: 1 }, { hp: 22, vuln: 1 }],
        playerState: { str: 2, regen: 2 },
        upgraded: ['harpoon-line'],
        banner: 'FLOOR 7 — DROWNED KNIGHT & INK SQUID & GLASS EEL',
        log: 'The Knight is charging a crushing blow. Break him, or brace behind Block.',
        floaters: [
          { x: 548, y: 306, text: '-14', color: '#ffd54f', age: 180 },
          { x: 992, y: 312, text: 'POISON 4', color: '#9ccc65', age: 420 },
        ],
      });
  } else if (name === 'map') {
    G.run.hp = 52; G.run.kills = 11; G.run.score = 2260;
    let node = G.map[0][1] || G.map[0][0];
    for (let floor = 0; floor <= 6; floor++) {
      node.visited = true;
      G.currentNode = node;
      if (floor < 6) node = node.next[Math.min(1, node.next.length - 1)];
    }
    G.screen = 'map';
  } else if (name === 'reward') {
    G.run.hp = 44; G.run.kills = 12; G.run.score = 2480; G.run.gold = 214;
    G.currentNode = G.map[9][0];
    G.reward = {
      title: 'ELITE SLAIN — CHOOSE A PAGE',
      subtitle: '+86 gold  ·  Relic: Storm Lantern  ·  Health 44/80',
      cards: [
        { id: 'leviathan-verse', up: false },
        { id: 'abyssal-ward', up: false },
        { id: 'golden-bookmark', up: false },
      ],
    };
    G.run.relics.push('storm-lantern');
    G.screen = 'reward';
  }
  G.t = 4200; // a settled, lively frame: rays, bubbles and intents posed
}

newRun(seed);
if (shot) setupShot(shot);

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastFrame);
  lastFrame = now;
  if (!shot) G.t = now;
  if (G.overlay !== 'pause') {
    for (const f of G.floaters) f.age += dt;
    G.floaters = G.floaters.filter((f) => f.age < 1150);
    if (G.combat) for (const e of G.combat.enemies) {
      e.flash = Math.max(0, e.flash - dt * 0.004);
      e.lunge = Math.max(0, e.lunge - dt * 0.0022);
    }
  }
  renderGame(ctx, G);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
