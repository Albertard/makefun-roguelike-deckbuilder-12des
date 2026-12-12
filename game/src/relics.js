// relics.js — passive treasures, drowned-archive events and the shopkeeper.
// Relics bend the rules of every fight for the rest of the run.

export const RELICS = [
  { id: 'brass-compass', name: 'Brass Compass', glyph: 'compass', hue: 42, text: 'Draw 1 extra card on turn 1 of each fight.', price: 160 },
  { id: 'pearl-of-tides', name: 'Pearl of Tides', glyph: 'pearl', hue: 190, text: 'Gain 1 extra Energy on turn 1 of each fight.', price: 180 },
  { id: 'iron-bookmark', name: 'Iron Bookmark', glyph: 'bookmark', hue: 210, text: 'Start each fight with 8 Block.', price: 140 },
  { id: 'coral-heart', name: 'Coral Heart', glyph: 'heart', hue: 350, text: 'Heal 4 HP after every victory.', price: 150 },
  { id: 'gilded-quill', name: 'Gilded Quill', glyph: 'quill', hue: 48, text: 'Earn 40% more gold from victories.', price: 130 },
  { id: 'storm-lantern', name: 'Storm Lantern', glyph: 'lantern', hue: 55, text: 'Deal 3 damage to ALL enemies at fight start.', price: 150 },
  { id: 'sailors-knot', name: "Sailor's Knot", glyph: 'knot', hue: 25, text: 'Gain 1 Strength at fight start.', price: 170 },
  { id: 'abyssal-pearl', name: 'Abyssal Pearl', glyph: 'pearl', hue: 265, text: 'Max HP +12. Heal 12 now.', price: 160 },
  { id: 'tide-chime', name: 'Tide Chime', glyph: 'bell', hue: 175, text: 'Every 3rd card each turn gains 1 Energy.', price: 190 },
  { id: 'drowned-crown', name: 'Drowned Crown', glyph: 'crown', hue: 45, text: 'Start each fight with 1 Regen and 4 Block.', price: 200 },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function rollRelic(rng, ownedIds) {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  return pool.length ? rng.pick(pool).id : null;
}

// Events: a choice, a cost, a consequence — the archive bargains back.
export const EVENTS = [
  {
    id: 'weeping-statue', title: 'The Weeping Statue',
    body: 'A marble librarian weeps seawater into a basin of coins. Her plaque reads: "Knowledge is paid in kind."',
    choices: [
      { label: 'Drink from the basin', hint: 'Heal 18 HP', fx: { heal: 18 } },
      { label: 'Take the coins', hint: 'Gain 90 gold, lose 6 HP', fx: { gold: 90, selfDmg: 6 } },
      { label: 'Read the plaque aloud', hint: 'Upgrade a random page', fx: { upgradeRandom: true } },
    ],
  },
  {
    id: 'sunken-vault', title: 'The Sunken Vault',
    body: 'A vault door hangs open on one hinge. Something inside glitters — and something inside breathes.',
    choices: [
      { label: 'Reach in blindly', hint: 'Gain a relic, lose 10 HP', fx: { relic: true, selfDmg: 10 } },
      { label: 'Pry it wide', hint: 'Gain 120 gold', fx: { gold: 120 } },
      { label: 'Swim away', hint: 'Nothing happens', fx: {} },
    ],
  },
  {
    id: 'ghost-catalogue', title: 'The Ghost Catalogue',
    body: 'Index cards drift in a slow spiral, each naming a page you have never seen. One card turns toward you.',
    choices: [
      { label: 'Take the named page', hint: 'Add a random rare page', fx: { rareCard: true } },
      { label: 'Burn the spiral', hint: 'Remove a random page, gain 60 gold', fx: { removeRandom: true, gold: 60 } },
    ],
  },
  {
    id: 'tide-pool-shrine', title: 'Tide-Pool Shrine',
    body: 'Anemones open like small hands around a stone lectern. The water here is warm and impossibly clear.',
    choices: [
      { label: 'Rest in the shallows', hint: 'Heal 24 HP', fx: { heal: 24 } },
      { label: 'Offer a page', hint: 'Remove a random page, max HP +8', fx: { removeRandom: true, maxHp: 8 } },
    ],
  },
  {
    id: 'drowned-choir', title: 'The Drowned Choir',
    body: 'Forty voices hum a chord that makes your teeth ache and your lantern burn blue. The song wants a verse from you.',
    choices: [
      { label: 'Sing the verse', hint: 'Upgrade 2 random pages, lose 8 HP', fx: { upgradeRandom: 2, selfDmg: 8 } },
      { label: 'Cover your ears', hint: 'Gain 50 gold', fx: { gold: 50 } },
    ],
  },
  {
    id: 'forgotten-reading-room', title: 'Forgotten Reading Room',
    body: 'A dry pocket of air! Candles still lit, tea still warm, a ledger open to a page with your name on it.',
    choices: [
      { label: 'Read your page', hint: 'Max HP +10, heal 10', fx: { maxHp: 10, heal: 10 } },
      { label: 'Steal the ledger', hint: 'Gain 100 gold, add a page', fx: { gold: 100, card: true } },
    ],
  },
];

export const SHOPKEEPER_LINES = [
  '“Pages, pearls, and second chances — all priced to drown.”',
  '“The Leviathan pays in silence. I prefer gold.”',
  '“That one? Read it twice. It bites on the third.”',
];
