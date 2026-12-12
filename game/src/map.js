// map.js — the branching chart of drowned rooms. Fifteen floors of choices
// (battle, elite, rest, shop, event) climbing to the Leviathan's vault:
// the boss room at the top is where every run ends, one way or another.

export const NODE_KINDS = {
  battle: { label: 'Battle', glyph: 'sword', color: '#e4572e' },
  elite: { label: 'Elite', glyph: 'skull', color: '#ffd54f' },
  rest: { label: 'Rest', glyph: 'flame', color: '#ff9f68' },
  shop: { label: 'Shop', glyph: 'coin', color: '#ffd54f' },
  event: { label: 'Event', glyph: 'question', color: '#4fc3f7' },
  boss: { label: 'THE LEVIATHAN', glyph: 'whale', color: '#ef5350' },
};

export const MAP_FLOORS = 15; // floor 14 is the boss vault

export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < MAP_FLOORS; floor++) {
    if (floor === MAP_FLOORS - 1) {
      floors.push([{ floor, lane: 1, kind: 'boss', next: [], visited: false }]);
      continue;
    }
    const lanes = floor === 0 ? [0, 1, 2] : rng.shuffle([0, 1, 2, 3]).slice(0, rng.int(2, 4)).sort();
    const nodes = lanes.map((lane) => ({ floor, lane, kind: rollNodeKind(rng, floor), next: [], visited: false }));
    floors.push(nodes);
  }
  // Wire each room to 1-2 rooms on the floor above (nearest lanes first),
  // then guarantee every room above is reachable from somewhere below.
  for (let floor = 0; floor < MAP_FLOORS - 1; floor++) {
    const below = floors[floor];
    const above = floors[floor + 1];
    for (const node of below) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.lane - node.lane) - Math.abs(b.lane - node.lane));
      node.next.push(sorted[0]);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1]);
    }
    for (const target of above) {
      if (!below.some((n) => n.next.includes(target))) {
        const nearest = below.slice().sort((a, b) => Math.abs(a.lane - target.lane) - Math.abs(b.lane - target.lane))[0];
        nearest.next.push(target);
      }
    }
  }
  return floors;
}

function rollNodeKind(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === MAP_FLOORS - 2) return 'rest'; // breathe before the vault
  if (floor === 7) return rng.weighted([['rest', 2], ['shop', 2], ['event', 1]]);
  return rng.weighted([
    ['battle', 46], ['event', 18], ['shop', 12], ['rest', 12],
    ['elite', floor >= 4 ? 12 : 0],
  ]);
}

// Rooms the player may enter next: floor 0 at the dive's start, else the
// outgoing edges of the room just cleared.
export function reachableNodes(map, current) {
  if (!current) return map[0];
  return current.next;
}

export function mapProgress(map, current) {
  const floor = current ? current.floor + 1 : 0;
  return { floor, floors: MAP_FLOORS, label: `Floor ${floor} / ${MAP_FLOORS}` };
}
