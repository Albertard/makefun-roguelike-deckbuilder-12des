// enemies.js — the drowned archive's guardians and their intent patterns.
// Each guardian telegraphs its next move (intent): strike, guard, swell
// (buff), hex (debuff) or charge. Reading intents is how you survive.

const E = (id, name, shape, hue, hp, tier, pattern) => ({ id, name, shape, hue, hp, tier, pattern });
// pattern steps: {k:'attack',dmg,hits} {k:'guard',block} {k:'swell',str}
//                 {k:'hex',weak|vuln|frail} {k:'charge'} then a big strike

export const ENEMIES = [
  E('silt-crab', 'Silt Crab', 'crab', 14, [26, 32], 'normal',
    [{ k: 'attack', dmg: 6 }, { k: 'guard', block: 8 }, { k: 'attack', dmg: 8 }]),
  E('glass-eel', 'Glass Eel', 'eel', 165, [22, 28], 'normal',
    [{ k: 'attack', dmg: 4, hits: 2 }, { k: 'attack', dmg: 7 }, { k: 'hex', weak: 1 }]),
  E('lantern-jelly', 'Lantern Jelly', 'jelly', 300, [24, 30], 'normal',
    [{ k: 'hex', vuln: 1 }, { k: 'attack', dmg: 8 }, { k: 'attack', dmg: 5, hits: 2 }]),
  E('barnacle-brute', 'Barnacle Brute', 'brute', 95, [40, 48], 'normal',
    [{ k: 'charge' }, { k: 'attack', dmg: 16 }, { k: 'guard', block: 12 }]),
  E('ink-squid', 'Ink Squid', 'squid', 255, [28, 34], 'normal',
    [{ k: 'attack', dmg: 6 }, { k: 'hex', frail: 1 }, { k: 'attack', dmg: 4, hits: 3 }]),
  E('angler-scribe', 'Angler Scribe', 'angler', 45, [32, 38], 'normal',
    [{ k: 'swell', str: 2 }, { k: 'attack', dmg: 9 }, { k: 'attack', dmg: 11 }]),
  E('razor-ray', 'Razor Ray', 'ray', 205, [30, 36], 'normal',
    [{ k: 'attack', dmg: 10 }, { k: 'guard', block: 9 }, { k: 'attack', dmg: 6, hits: 2 }]),
  E('tome-turtle', 'Tome Turtle', 'turtle', 130, [44, 52], 'normal',
    [{ k: 'guard', block: 14 }, { k: 'attack', dmg: 9 }, { k: 'swell', str: 2 }]),
  E('urchin-choir', 'Urchin Choir', 'urchin', 275, [26, 32], 'normal',
    [{ k: 'attack', dmg: 3, hits: 3 }, { k: 'hex', weak: 2 }, { k: 'attack', dmg: 9 }]),
  E('drowned-knight', 'Drowned Knight', 'knight', 190, [46, 54], 'normal',
    [{ k: 'attack', dmg: 11 }, { k: 'guard', block: 12 }, { k: 'charge' }, { k: 'attack', dmg: 18 }]),
  E('clam-oracle', 'Clam Oracle', 'clam', 320, [34, 42], 'normal',
    [{ k: 'hex', vuln: 2 }, { k: 'guard', block: 10 }, { k: 'attack', dmg: 12 }]),
  E('seahorse-duellist', 'Seahorse Duellist', 'seahorse', 35, [30, 38], 'normal',
    [{ k: 'attack', dmg: 5, hits: 2 }, { k: 'swell', str: 1 }, { k: 'attack', dmg: 13 }]),

  // ---- elites: guard the best pages, drop relics ----
  E('kraken-librarian', 'Kraken Librarian', 'kraken', 265, [84, 94], 'elite',
    [{ k: 'attack', dmg: 7, hits: 2 }, { k: 'hex', frail: 2 }, { k: 'attack', dmg: 17 }, { k: 'guard', block: 16 }]),
  E('gilded-leviathan-calf', 'Gilded Leviathan Calf', 'whale', 48, [96, 108], 'elite',
    [{ k: 'charge' }, { k: 'attack', dmg: 24 }, { k: 'swell', str: 3 }, { k: 'attack', dmg: 8, hits: 2 }]),

  // ---- the boss at the top of the map: the run ends here ----
  E('the-tidebound-leviathan', 'The Tidebound Leviathan', 'leviathan', 215, [168, 182], 'boss',
    [{ k: 'attack', dmg: 12, hits: 2 }, { k: 'hex', weak: 2 }, { k: 'charge' },
     { k: 'attack', dmg: 26 }, { k: 'guard', block: 24 }, { k: 'swell', str: 3 },
     { k: 'attack', dmg: 9, hits: 3 }]),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Pick a fight for a map room: deeper rooms hit harder and come in packs.
export function rollEncounter(rng, kind, floor) {
  if (kind === 'boss') return ['the-tidebound-leviathan'];
  if (kind === 'elite') {
    const elites = ENEMIES.filter((e) => e.tier === 'elite');
    return [rng.pick(elites).id];
  }
  const normals = ENEMIES.filter((e) => e.tier === 'normal');
  const packSize = floor < 3 ? 1 : floor < 8 ? rng.weighted([[1, 3], [2, 2]]) : rng.weighted([[2, 3], [1, 2], [3, 1]]);
  const ids = [];
  for (let i = 0; i < packSize; i++) ids.push(rng.pick(normals).id);
  return ids;
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMY_BY_ID[id];
  const scale = def.tier === 'boss' ? 1 : 1 + Math.max(0, floor - 4) * 0.03;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    id, name: def.name, shape: def.shape, hue: def.hue, tier: def.tier,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, poison: 0,
    pattern: def.pattern, step: rng.int(0, def.pattern.length - 1),
    intent: null, flash: 0, lunge: 0, dead: false,
  };
}

// The intent a guardian shows this turn — always honest, always readable.
export function rollIntent(enemy) {
  enemy.intent = enemy.pattern[enemy.step % enemy.pattern.length];
  enemy.step += 1;
  return enemy.intent;
}

export function intentLabel(intent, enemy) {
  if (!intent) return '';
  switch (intent.k) {
    case 'attack': {
      const dmg = Math.max(0, intent.dmg + (enemy ? enemy.str : 0));
      return intent.hits > 1 ? `${dmg} x${intent.hits}` : `${dmg}`;
    }
    case 'guard': return `${intent.block}`;
    case 'swell': return `+${intent.str} STR`;
    case 'hex': return 'HEX';
    case 'charge': return 'CHARGE';
    default: return '?';
  }
}
