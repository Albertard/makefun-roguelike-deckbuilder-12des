// cards.js — the Tidebound Ledger card library: 38 original spell-pages.
// A card is data; combat.js interprets its `fx` effect bundle, so new pages
// are one line here. `up` overrides fields when the page is upgraded (+).

export const RARITY_COLORS = { starter: '#9db8c4', common: '#cfd8dc', uncommon: '#4fc3f7', rare: '#ffd54f' };
export const TYPE_COLORS = { attack: '#e4572e', skill: '#2a9d8f', power: '#7b5ea7' };

const C = (id, name, cost, type, rarity, art, hue, text, fx, upText, up) =>
  ({ id, name, cost, type, rarity, art, hue, text, fx, upText, up: up || {} });

export const CARDS = [
  // ---- starter pages (the deck you dive with) ----
  C('ink-slash', 'Ink Slash', 1, 'attack', 'starter', 'blade', 205, 'Deal 6 damage.', { dmg: 6 }, 'Deal 9 damage.', { fx: { dmg: 9 } }),
  C('tide-guard', 'Tide Guard', 1, 'skill', 'starter', 'shield', 190, 'Gain 5 Block.', { block: 5 }, 'Gain 8 Block.', { fx: { block: 8 } }),
  C('catalogue', 'Catalogue', 0, 'skill', 'starter', 'eye', 45, 'Draw 2 cards. Exhaust.', { draw: 2, exhaust: true }, 'Draw 3 cards. Exhaust.', { fx: { draw: 3, exhaust: true } }),

  // ---- common attacks ----
  C('brine-dart', 'Brine Dart', 0, 'attack', 'common', 'dart', 170, 'Deal 4 damage.', { dmg: 4 }, 'Deal 6 damage.', { fx: { dmg: 6 } }),
  C('harpoon-line', 'Harpoon Line', 1, 'attack', 'common', 'harpoon', 15, 'Deal 8 damage. Apply 1 Weak.', { dmg: 8, weak: 1 }, 'Deal 11 damage. Apply 1 Weak.', { fx: { dmg: 11, weak: 1 } }),
  C(' undertow'.trim(), 'Undertow', 1, 'attack', 'common', 'wave', 200, 'Deal 5 damage to ALL enemies.', { dmg: 5, aoe: true }, 'Deal 8 damage to ALL enemies.', { fx: { dmg: 8, aoe: true } }),
  C('coral-fangs', 'Coral Fangs', 1, 'attack', 'common', 'fangs', 340, 'Deal 3 damage twice.', { dmg: 3, hits: 2 }, 'Deal 4 damage twice.', { fx: { dmg: 4, hits: 2 } }),
  C('salt-sting', 'Salt Sting', 1, 'attack', 'common', 'sting', 90, 'Deal 5 damage. Apply 3 Poison.', { dmg: 5, poison: 3 }, 'Deal 7 damage. Apply 4 Poison.', { fx: { dmg: 7, poison: 4 } }),
  C('anchor-drop', 'Anchor Drop', 2, 'attack', 'common', 'anchor', 220, 'Deal 14 damage.', { dmg: 14 }, 'Deal 19 damage.', { fx: { dmg: 19 } }),
  C('lantern-flare', 'Lantern Flare', 1, 'attack', 'common', 'lantern', 40, 'Deal 7 damage. Apply 1 Vulnerable.', { dmg: 7, vuln: 1 }, 'Deal 10 damage. Apply 1 Vulnerable.', { fx: { dmg: 10, vuln: 1 } }),

  // ---- common skills ----
  C('kelp-weave', 'Kelp Weave', 1, 'skill', 'common', 'kelp', 130, 'Gain 7 Block.', { block: 7 }, 'Gain 10 Block.', { fx: { block: 10 } }),
  C('second-breath', 'Second Breath', 0, 'skill', 'common', 'breath', 185, 'Gain 1 Energy. Exhaust.', { energy: 1, exhaust: true }, 'Gain 2 Energy. Exhaust.', { fx: { energy: 2, exhaust: true } }),
  C('marginalia', 'Marginalia', 1, 'skill', 'common', 'quill', 265, 'Draw 2 cards.', { draw: 2 }, 'Draw 3 cards.', { fx: { draw: 3 } }),
  C('ink-cloud', 'Ink Cloud', 1, 'skill', 'common', 'cloud', 250, 'Apply 2 Weak to ALL enemies.', { weak: 2, aoe: true }, 'Apply 3 Weak to ALL enemies.', { fx: { weak: 3, aoe: true } }),
  C('pressure-seal', 'Pressure Seal', 2, 'skill', 'common', 'seal', 210, 'Gain 14 Block.', { block: 14 }, 'Gain 19 Block.', { fx: { block: 19 } }),
  C('brine-balm', 'Brine Balm', 1, 'skill', 'common', 'balm', 150, 'Heal 6 HP. Exhaust.', { heal: 6, exhaust: true }, 'Heal 10 HP. Exhaust.', { fx: { heal: 10, exhaust: true } }),
  C('cross-reference', 'Cross-Reference', 1, 'skill', 'common', 'eye', 55, 'Apply 2 Vulnerable.', { vuln: 2 }, 'Apply 3 Vulnerable.', { fx: { vuln: 3 } }),

  // ---- uncommon attacks ----
  C('riptide-combo', 'Riptide Combo', 1, 'attack', 'uncommon', 'wave', 195, 'Deal 4 damage. Draw 1 card.', { dmg: 4, draw: 1 }, 'Deal 6 damage. Draw 1 card.', { fx: { dmg: 6, draw: 1 } }),
  C('glass-eel-lash', 'Glass-Eel Lash', 2, 'attack', 'uncommon', 'eel', 160, 'Deal 4 damage 3 times.', { dmg: 4, hits: 3 }, 'Deal 5 damage 3 times.', { fx: { dmg: 5, hits: 3 } }),
  C('drowned-bell', 'Drowned Bell', 2, 'attack', 'uncommon', 'bell', 35, 'Deal 10 damage to ALL. Apply 1 Weak to ALL.', { dmg: 10, weak: 1, aoe: true }, 'Deal 14 damage to ALL. Apply 1 Weak to ALL.', { fx: { dmg: 14, weak: 1, aoe: true } }),
  C('venom-ledger', 'Venom Ledger', 1, 'attack', 'uncommon', 'sting', 100, 'Deal damage equal to target Poison + 4.', { dmg: 4, dmgPerPoison: 1 }, 'Deal damage equal to target Poison + 7.', { fx: { dmg: 7, dmgPerPoison: 1 } }),
  C('keelbreaker', 'Keelbreaker', 2, 'attack', 'uncommon', 'anchor', 0, 'Deal 18 damage. Lose 3 HP.', { dmg: 18, selfDmg: 3 }, 'Deal 24 damage. Lose 3 HP.', { fx: { dmg: 24, selfDmg: 3 } }),
  C('storm-margin', 'Storm Margin', 0, 'attack', 'uncommon', 'bolt', 50, 'Deal 3 damage. Gain 1 Energy if it kills.', { dmg: 3, energyOnKill: 1 }, 'Deal 5 damage. Gain 1 Energy if it kills.', { fx: { dmg: 5, energyOnKill: 1 } }),

  // ---- uncommon skills & powers ----
  C('abyssal-ward', 'Abyssal Ward', 1, 'skill', 'uncommon', 'shield', 230, 'Gain 8 Block. Draw 1 card.', { block: 8, draw: 1 }, 'Gain 11 Block. Draw 1 card.', { fx: { block: 11, draw: 1 } }),
  C('tide-sense', 'Tide Sense', 1, 'power', 'uncommon', 'eye', 180, 'Gain 1 Dexterity. (Block cards +1)', { dex: 1 }, 'Gain 2 Dexterity.', { fx: { dex: 2 } }),
  C('salt-iron-grip', 'Salt-Iron Grip', 1, 'power', 'uncommon', 'fist', 20, 'Gain 2 Strength. (Attacks +2)', { str: 2 }, 'Gain 3 Strength.', { fx: { str: 3 } }),
  C('barnacle-mail', 'Barnacle Mail', 1, 'power', 'uncommon', 'shell', 120, 'Gain 3 Thorns. Attackers take 3.', { thorns: 3 }, 'Gain 5 Thorns.', { fx: { thorns: 5 } }),
  C('deep-breathing', 'Deep Breathing', 1, 'power', 'uncommon', 'breath', 175, 'Gain 2 Regen. Heal 2 each turn.', { regen: 2 }, 'Gain 3 Regen.', { fx: { regen: 3 } }),
  C('footnote-frenzy', 'Footnote Frenzy', 0, 'skill', 'uncommon', 'quill', 280, 'Draw 1 card. Gain 1 Energy. Exhaust.', { draw: 1, energy: 1, exhaust: true }, 'Draw 2 cards. Gain 1 Energy. Exhaust.', { fx: { draw: 2, energy: 1, exhaust: true } }),
  C('silt-veil', 'Silt Veil', 1, 'skill', 'uncommon', 'cloud', 90, 'Gain 6 Block. Apply 2 Poison to ALL.', { block: 6, poison: 2, aoe: true }, 'Gain 9 Block. Apply 3 Poison to ALL.', { fx: { block: 9, poison: 3, aoe: true } }),

  // ---- rare pages ----
  C('leviathan-verse', 'Leviathan Verse', 3, 'attack', 'rare', 'whale', 215, 'Deal 26 damage to ALL enemies.', { dmg: 26, aoe: true }, 'Deal 34 damage to ALL enemies.', { fx: { dmg: 34, aoe: true } }),
  C('the-last-index', 'The Last Index', 2, 'skill', 'rare', 'book', 45, 'Draw 4 cards. Gain 1 Energy. Exhaust.', { draw: 4, energy: 1, exhaust: true }, 'Draw 5 cards. Gain 1 Energy. Exhaust.', { fx: { draw: 5, energy: 1, exhaust: true } }),
  C('heart-of-the-archive', 'Heart of the Archive', 2, 'power', 'rare', 'heart', 350, 'Gain 3 Strength and 2 Dexterity.', { str: 3, dex: 2 }, 'Gain 4 Strength and 3 Dexterity.', { fx: { str: 4, dex: 3 } }),
  C('tidal-cathedral', 'Tidal Cathedral', 2, 'skill', 'rare', 'cathedral', 200, 'Gain 22 Block. Heal 5 HP.', { block: 22, heal: 5 }, 'Gain 30 Block. Heal 8 HP.', { fx: { block: 30, heal: 8 } }),
  C('inkstorm', 'Inkstorm', 2, 'attack', 'rare', 'bolt', 260, 'Deal 6 damage to ALL twice. Apply 2 Vulnerable to ALL.', { dmg: 6, hits: 2, vuln: 2, aoe: true }, 'Deal 8 damage to ALL twice. Apply 2 Vulnerable to ALL.', { fx: { dmg: 8, hits: 2, vuln: 2, aoe: true } }),
  C('phoenix-of-foam', 'Phoenix of Foam', 2, 'skill', 'rare', 'phoenix', 25, 'Heal 14 HP. Gain 2 Regen. Exhaust.', { heal: 14, regen: 2, exhaust: true }, 'Heal 20 HP. Gain 3 Regen. Exhaust.', { fx: { heal: 20, regen: 3, exhaust: true } }),
  C('abyss-opens', 'The Abyss Opens', 3, 'attack', 'rare', 'abyss', 240, 'Deal 34 damage. Apply 3 Weak and 3 Vulnerable.', { dmg: 34, weak: 3, vuln: 3 }, 'Deal 44 damage. Apply 3 Weak and 3 Vulnerable.', { fx: { dmg: 44, weak: 3, vuln: 3 } }),
  C('golden-bookmark', 'Golden Bookmark', 0, 'skill', 'rare', 'bookmark', 48, 'Gain 2 Energy. Draw 1 card. Exhaust.', { energy: 2, draw: 1, exhaust: true }, 'Gain 2 Energy. Draw 2 cards. Exhaust.', { fx: { energy: 2, draw: 2, exhaust: true } }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A deck instance is { id, up } — the definition plus its upgrade flag.
export function cardDef(instance) {
  const base = CARD_BY_ID[instance.id];
  if (!instance.up) return base;
  return { ...base, ...base.up, name: base.name + '+', text: base.upText, fx: base.up.fx || base.fx };
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ id: 'ink-slash', up: false });
  for (let i = 0; i < 4; i++) deck.push({ id: 'tide-guard', up: false });
  deck.push({ id: 'catalogue', up: false });
  return deck;
}

// Reward/shop pool: weighted by rarity, never the starter pages.
export function rollCardReward(rng, count, rareBoost = 0) {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const rarity = rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10 + rareBoost]]);
    const options = pool.filter((c) => c.rarity === rarity && !chosen.includes(c.id));
    if (options.length) chosen.push(rng.pick(options).id);
  }
  return chosen.map((id) => ({ id, up: false }));
}

export function cardPrice(instance) {
  const rarity = CARD_BY_ID[instance.id].rarity;
  return rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 55;
}
