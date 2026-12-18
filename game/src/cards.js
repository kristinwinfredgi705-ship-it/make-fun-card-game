// The card pool of Tidebound Lanterns: four suits, each with its own temperament.
// Ember hits hard and burns, Tide shields and draws, Leaf grows and mends,
// Star bends costs and strikes from nowhere. Every card is original to this game.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', beats: 'leaf', verb: 'burns' },
  tide: { name: 'Tide', glyph: '●', beats: 'ember', verb: 'douses' },
  leaf: { name: 'Leaf', glyph: '◆', beats: 'tide', verb: 'roots' },
  star: { name: 'Star', glyph: '★', beats: null, verb: 'outshines' },
};

// kind: 'creature' goes to a bridge; 'spell' resolves at once on the chosen bridge.
// effect tags are interpreted by state.js: burn, mend, draw, shield, grow, snipe, surge.
export const CARD_POOL = [
  { id: 'cinder-fox', name: 'Cinder Fox', suit: 'ember', cost: 1, kind: 'creature', atk: 2, hp: 1, art: '🦊', text: 'Swift. First spark of the crossing.', swift: true },
  { id: 'coal-golem', name: 'Coal Golem', suit: 'ember', cost: 3, kind: 'creature', atk: 3, hp: 4, art: '🗿', text: 'Guard. It stands where the bridge narrows.', guard: true },
  { id: 'pyre-dancer', name: 'Pyre Dancer', suit: 'ember', cost: 2, kind: 'creature', atk: 3, hp: 2, art: '💃', text: 'When played, burn the card across for 1.', effect: 'burn', amount: 1 },
  { id: 'ash-phoenix', name: 'Ash Phoenix', suit: 'ember', cost: 5, kind: 'creature', atk: 5, hp: 4, art: '🦅', text: 'Swift. The tide cannot keep it down.', swift: true },
  { id: 'lantern-wraith', name: 'Lantern Wraith', suit: 'ember', cost: 4, kind: 'creature', atk: 4, hp: 3, art: '👻', text: 'Swift. It wears a stolen flame.', swift: true },
  { id: 'flare', name: 'Flare Signal', suit: 'ember', cost: 1, kind: 'spell', art: '🧨', text: 'Burn the card across a bridge for 2.', effect: 'burn', amount: 2 },
  { id: 'wildfire', name: 'Wildfire Waltz', suit: 'ember', cost: 4, kind: 'spell', art: '🔥', text: 'Burn every enemy creature for 2.', effect: 'burnAll', amount: 2 },

  { id: 'puddle-sprite', name: 'Puddle Sprite', suit: 'tide', cost: 1, kind: 'creature', atk: 1, hp: 3, art: '💧', text: 'When played, draw a card.', effect: 'draw', amount: 1 },
  { id: 'reef-knight', name: 'Reef Knight', suit: 'tide', cost: 3, kind: 'creature', atk: 2, hp: 5, art: '🐚', text: 'Guard. Coral plate, patient heart.', guard: true },
  { id: 'mist-heron', name: 'Mist Heron', suit: 'tide', cost: 2, kind: 'creature', atk: 2, hp: 3, art: '🪶', text: 'When played, mend your lantern for 2.', effect: 'mend', amount: 2 },
  { id: 'deep-leviathan', name: 'Deep Leviathan', suit: 'tide', cost: 6, kind: 'creature', atk: 6, hp: 7, art: '🐋', text: 'The bridge groans. The tide approves.' },
  { id: 'tide-oracle', name: 'Tide Oracle', suit: 'tide', cost: 4, kind: 'creature', atk: 3, hp: 5, art: '🔮', text: 'When played, draw a card and mend 1.', effect: 'drawMend', amount: 1 },
  { id: 'undertow', name: 'Undertow', suit: 'tide', cost: 2, kind: 'spell', art: '🌊', text: 'Strike the card across a bridge for 3.', effect: 'burn', amount: 3 },
  { id: 'moonwell', name: 'Moonwell Draught', suit: 'tide', cost: 2, kind: 'spell', art: '🌙', text: 'Draw 2 cards and mend 1 light.', effect: 'drawMend', amount: 2 },

  { id: 'sprout-imp', name: 'Sprout Imp', suit: 'leaf', cost: 1, kind: 'creature', atk: 1, hp: 2, art: '🌱', text: 'When played, grow +1/+1 if a friend holds another bridge.', effect: 'grow', amount: 1 },
  { id: 'briar-stag', name: 'Briar Stag', suit: 'leaf', cost: 3, kind: 'creature', atk: 3, hp: 4, art: '🦌', text: 'Thorns answer every crossing.' },
  { id: 'elder-oak', name: 'Elder Oak', suit: 'leaf', cost: 4, kind: 'creature', atk: 2, hp: 7, art: '🌳', text: 'Guard. Older than the bridges.', guard: true },
  { id: 'thorn-archer', name: 'Thorn Archer', suit: 'leaf', cost: 2, kind: 'creature', atk: 2, hp: 2, art: '🏹', text: 'When played, snipe the card across for 1.', effect: 'burn', amount: 1 },
  { id: 'moss-turtle', name: 'Mossback Turtle', suit: 'leaf', cost: 2, kind: 'creature', atk: 1, hp: 6, art: '🐢', text: 'Guard. A garden that refuses to move.', guard: true },
  { id: 'verdant-surge', name: 'Verdant Surge', suit: 'leaf', cost: 3, kind: 'spell', art: '🍃', text: 'Your creatures on every bridge grow +1/+1.', effect: 'surge', amount: 1 },
  { id: 'sap-balm', name: 'Sap Balm', suit: 'leaf', cost: 1, kind: 'spell', art: '🍯', text: 'Mend your lantern for 4 light.', effect: 'mend', amount: 4 },

  { id: 'comet-cat', name: 'Comet Cat', suit: 'star', cost: 2, kind: 'creature', atk: 3, hp: 2, art: '🐈', text: 'Swift. It arrives before its light.', swift: true },
  { id: 'orbit-owl', name: 'Orbit Owl', suit: 'star', cost: 3, kind: 'creature', atk: 2, hp: 4, art: '🦉', text: 'When played, draw a card.', effect: 'draw', amount: 1 },
  { id: 'nova-giant', name: 'Nova Giant', suit: 'star', cost: 6, kind: 'creature', atk: 7, hp: 6, art: '🌟', text: 'A small sun with opinions.' },
  { id: 'paper-crane', name: 'Paper Crane', suit: 'star', cost: 1, kind: 'creature', atk: 2, hp: 2, art: '🕊️', text: 'Swift. Folded from a wish.', swift: true },
  { id: 'starfall', name: 'Starfall', suit: 'star', cost: 3, kind: 'spell', art: '☄️', text: 'Strike the card across a bridge for 4.', effect: 'burn', amount: 4 },
  { id: 'lucky-orbit', name: 'Lucky Orbit', suit: 'star', cost: 1, kind: 'spell', art: '🪐', text: 'Gain 2 energy this turn.', effect: 'energy', amount: 2 },
  { id: 'eclipse', name: 'Brief Eclipse', suit: 'star', cost: 4, kind: 'spell', art: '🌑', text: 'Every enemy creature takes 1 and loses 1 attack.', effect: 'eclipse', amount: 1 },
];

export const POOL_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

// One shared 32-card recipe for both duelists, so the omen and the counter-play
// are about reading the table, not about owning a better deck.
export const DECK_RECIPE = [
  'cinder-fox', 'cinder-fox', 'pyre-dancer', 'coal-golem', 'flare', 'ash-phoenix', 'lantern-wraith',
  'puddle-sprite', 'puddle-sprite', 'mist-heron', 'reef-knight', 'undertow', 'deep-leviathan', 'tide-oracle',
  'sprout-imp', 'sprout-imp', 'thorn-archer', 'briar-stag', 'elder-oak', 'verdant-surge', 'moss-turtle',
  'comet-cat', 'comet-cat', 'orbit-owl', 'starfall', 'lucky-orbit', 'nova-giant', 'paper-crane',
  'wildfire', 'moonwell', 'sap-balm', 'eclipse',
];

export function advantageBonus(attackerSuit, defenderSuit) {
  if (!defenderSuit) return 0;
  if (attackerSuit === 'star') return 1; // Star is wild: always a glancing edge.
  return SUITS[attackerSuit].beats === defenderSuit ? 1 : 0;
}

export function cardValue(card) {
  // Rough worth used by the Keeper AI and by the hint glow on your hand.
  if (card.kind === 'creature') {
    let v = card.atk * 1.15 + card.hp * 0.85;
    if (card.swift) v += 0.8;
    if (card.guard) v += 0.7;
    if (card.effect) v += 0.9;
    return v - card.cost * 0.55;
  }
  return card.amount * 1.2 - card.cost * 0.5 + 1.2;
}
