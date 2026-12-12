// combat.js — turn-based card combat: energy, hand, piles, block, statuses
// (Weak, Vulnerable, Frail, Poison, Strength, Dexterity, Regen, Thorns) and
// telegraphed enemy intents. Pure rules; main.js owns screens and input,
// render.js draws. Hooks report floating numbers and sounds to the caller.

import { cardDef } from './cards.js';
import { rollIntent } from './enemies.js';

export function startCombat(run, enemies, rng, hooks) {
  const combat = {
    enemies, turn: 1, energy: 3, maxEnergy: 3,
    drawPile: rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    block: 0, str: 0, dex: 0, weak: 0, vuln: 0, frail: 0, regen: 0, thorns: 0,
    cardsThisTurn: 0, targetIdx: 0, result: null, log: [],
  };
  // Relics bend the opening of every fight.
  if (run.relics.includes('iron-bookmark')) combat.block += 8;
  if (run.relics.includes('drowned-crown')) { combat.block += 4; combat.regen += 1; }
  if (run.relics.includes('sailors-knot')) combat.str += 1;
  if (run.relics.includes('pearl-of-tides')) combat.energy += 1;
  if (run.relics.includes('storm-lantern')) {
    for (const e of enemies) damageEnemy(run, combat, e, 3, hooks, true);
  }
  for (const e of enemies) if (!e.dead) rollIntent(e);
  drawCards(combat, 5 + (run.relics.includes('brass-compass') ? 1 : 0), rng, hooks);
  return combat;
}

export function drawCards(combat, count, rng, hooks) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) break;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) break;
      combat.drawPile = rng.shuffle(combat.discard);
      combat.discard = [];
      hooks.log('Discard reshuffled into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
    hooks.sfx('draw');
  }
}

export function aliveEnemies(combat) { return combat.enemies.filter((e) => !e.dead); }

export function currentTarget(combat) {
  const alive = aliveEnemies(combat);
  if (!alive.length) return null;
  if (!combat.enemies[combat.targetIdx] || combat.enemies[combat.targetIdx].dead) {
    combat.targetIdx = combat.enemies.indexOf(alive[0]);
  }
  return combat.enemies[combat.targetIdx];
}

export function damageEnemy(run, combat, enemy, raw, hooks, ignoreVuln = false) {
  if (enemy.dead) return 0;
  let dmg = raw;
  if (!ignoreVuln && enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  hooks.float(enemy, blocked && !dealt ? `BLOCKED` : `-${dealt}`, dealt ? '#ffd54f' : '#90caf9');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0; run.kills += 1;
    hooks.float(enemy, 'DROWNED!', '#ef5350');
    hooks.log(`${enemy.name} sinks into the stacks.`);
  }
  return dealt;
}

export function damagePlayer(run, combat, raw, hooks) {
  let dmg = raw;
  if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  hooks.float('player', blocked && !dealt ? 'BLOCKED' : `-${dealt}`, dealt ? '#ef5350' : '#90caf9');
  if (dealt > 0) hooks.sfx('hurt');
  return dealt;
}

function gainBlock(combat, raw, hooks) {
  let amount = raw + combat.dex;
  if (combat.frail > 0) amount = Math.floor(amount * 0.75);
  combat.block += amount;
  hooks.float('player', `+${amount} BLOCK`, '#4fc3f7');
  hooks.sfx('block');
}

// Play hand[handIdx] at the current target (or all enemies for AoE pages).
export function playCard(run, combat, handIdx, rng, hooks) {
  const instance = combat.hand[handIdx];
  if (!instance || combat.result) return false;
  const def = cardDef(instance);
  if (def.cost > combat.energy) { hooks.log(`Not enough energy for ${def.name}.`); return false; }
  combat.energy -= def.cost;
  combat.hand.splice(handIdx, 1);
  combat.cardsThisTurn += 1;
  const fx = def.fx;
  const targets = fx.aoe ? aliveEnemies(combat) : [currentTarget(combat)].filter(Boolean);
  const mainTarget = targets[0] || null;
  hooks.sfx(def.type === 'attack' ? 'attack' : 'cardPlay');
  hooks.log(`Played ${def.name}.`);

  if (fx.dmg !== undefined) {
    const hits = fx.hits || 1;
    for (const target of targets) {
      for (let h = 0; h < hits && !target.dead; h++) {
        let dmg = fx.dmg + combat.str;
        if (fx.dmgPerPoison) dmg += target.poison * fx.dmgPerPoison;
        if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
        damageEnemy(run, combat, target, Math.max(0, dmg), hooks);
      }
    }
    if (fx.energyOnKill && mainTarget && mainTarget.dead) {
      combat.energy += fx.energyOnKill;
      hooks.float('player', `+${fx.energyOnKill} ENERGY`, '#ffd54f');
    }
  }
  for (const target of targets) {
    if (target.dead) continue;
    if (fx.weak) { target.weak += fx.weak; hooks.float(target, `WEAK ${target.weak}`, '#a5d6a7'); }
    if (fx.vuln) { target.vuln += fx.vuln; hooks.float(target, `VULN ${target.vuln}`, '#ffab91'); }
    if (fx.poison) { target.poison += fx.poison; hooks.float(target, `POISON ${target.poison}`, '#9ccc65'); }
  }
  if (fx.block) gainBlock(combat, fx.block, hooks);
  if (fx.str) { combat.str += fx.str; hooks.float('player', `+${fx.str} STR`, '#ffcc80'); }
  if (fx.dex) { combat.dex += fx.dex; hooks.float('player', `+${fx.dex} DEX`, '#80cbc4'); }
  if (fx.thorns) { combat.thorns += fx.thorns; hooks.float('player', `THORNS ${combat.thorns}`, '#a5d6a7'); }
  if (fx.regen) { combat.regen += fx.regen; hooks.float('player', `REGEN ${combat.regen}`, '#81c784'); }
  if (fx.heal) {
    const healed = Math.min(fx.heal, run.maxHp - run.hp);
    run.hp += healed; hooks.float('player', `+${healed} HP`, '#81c784'); hooks.sfx('heal');
  }
  if (fx.energy) { combat.energy += fx.energy; hooks.float('player', `+${fx.energy} ENERGY`, '#ffd54f'); hooks.sfx('energy'); }
  if (fx.selfDmg) { run.hp -= fx.selfDmg; hooks.float('player', `-${fx.selfDmg}`, '#ef5350'); }
  if (fx.draw) drawCards(combat, fx.draw, rng, hooks);
  if (run.relics.includes('tide-chime') && combat.cardsThisTurn % 3 === 0) {
    combat.energy += 1; hooks.float('player', 'TIDE CHIME +1', '#ffd54f');
  }
  (fx.exhaust ? combat.exhaust : combat.discard).push(instance);
  checkCombatEnd(run, combat, hooks);
  return true;
}

export function checkCombatEnd(run, combat, hooks) {
  if (combat.result) return combat.result;
  if (run.hp <= 0) { run.hp = 0; combat.result = 'defeat'; }
  else if (!aliveEnemies(combat).length) combat.result = 'victory';
  if (combat.result) hooks.log(combat.result === 'victory' ? 'The room is quiet again.' : 'The archive closes over you.');
  return combat.result;
}

// End the player's turn: hand discards, guardians act on their intents,
// poison ticks, statuses fade, then a fresh hand and energy arrive.
export function endTurn(run, combat, rng, hooks) {
  if (combat.result) return;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  hooks.sfx('turn');

  for (const enemy of aliveEnemies(combat)) {
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      hooks.float(enemy, `POISON -${enemy.poison}`, '#9ccc65');
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { enemy.dead = true; enemy.hp = 0; run.kills += 1; hooks.float(enemy, 'DROWNED!', '#ef5350'); continue; }
    }
    const intent = enemy.intent;
    enemy.lunge = 1;
    if (!intent) continue;
    if (intent.k === 'attack') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = intent.dmg + enemy.str;
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        damagePlayer(run, combat, Math.max(0, dmg), hooks);
        if (combat.thorns > 0) damageEnemy(run, combat, enemy, combat.thorns, hooks, true);
        if (run.hp <= 0) break;
      }
      hooks.log(`${enemy.name} strikes for ${intent.dmg}${hits > 1 ? ` x${hits}` : ''}.`);
    } else if (intent.k === 'guard') {
      enemy.block += intent.block;
      hooks.float(enemy, `+${intent.block} BLOCK`, '#90caf9');
      hooks.log(`${enemy.name} guards.`);
    } else if (intent.k === 'swell') {
      enemy.str += intent.str;
      hooks.float(enemy, `+${intent.str} STR`, '#ffab91');
      hooks.log(`${enemy.name} swells with the tide.`);
    } else if (intent.k === 'hex') {
      if (intent.weak) combat.weak += intent.weak;
      if (intent.vuln) combat.vuln += intent.vuln;
      if (intent.frail) combat.frail += intent.frail;
      hooks.float('player', 'HEXED!', '#ce93d8');
      hooks.log(`${enemy.name} hexes you.`);
    } else if (intent.k === 'charge') {
      hooks.float(enemy, 'CHARGING…', '#ffd54f');
      hooks.log(`${enemy.name} gathers the deep water. Brace!`);
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (run.hp <= 0) break;
  }
  if (checkCombatEnd(run, combat, hooks)) return;

  combat.turn += 1;
  combat.block = 0;
  if (combat.weak > 0) combat.weak -= 1;
  if (combat.vuln > 0) combat.vuln -= 1;
  if (combat.frail > 0) combat.frail -= 1;
  if (combat.regen > 0 && run.hp < run.maxHp) {
    const healed = Math.min(combat.regen, run.maxHp - run.hp);
    run.hp += healed; hooks.float('player', `REGEN +${healed}`, '#81c784');
  }
  combat.energy = combat.maxEnergy;
  combat.cardsThisTurn = 0;
  for (const enemy of aliveEnemies(combat)) { enemy.block = 0; rollIntent(enemy); }
  drawCards(combat, 5, rng, hooks);
}

// Gold and score for a cleared room, before relic bonuses.
export function victorySpoils(rng, kind, floor) {
  const base = kind === 'boss' ? 250 : kind === 'elite' ? rng.int(70, 95) : rng.int(28, 48);
  return { gold: base + floor * 2, score: kind === 'boss' ? 2000 : kind === 'elite' ? 450 : 180 + floor * 15 };
}
