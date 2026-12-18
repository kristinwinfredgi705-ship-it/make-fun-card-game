// Duel rules for Tidebound Lanterns. Pure logic, no DOM: the same module the
// page plays with can be driven headlessly to prove a whole duel resolves.
// Two lanterns, three bridges. Creatures strike across their bridge at the
// end of their owner's turn; an empty bridge lets the strike reach the lantern.

import { DECK_RECIPE, POOL_BY_ID, SUITS, advantageBonus, cardValue } from './cards.js';

export const MAX_LIGHT = 24;
export const LANES = 3;
export const MAX_HAND = 7;
export const FLARE_COST = 2; // Lantern Flare: once per turn, burn a bridge for 1 (or mend 2 if it stands open)

let uidCounter = 1;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffledDeck(rng) {
  const deck = DECK_RECIPE.map((id) => ({ ...POOL_BY_ID[id], uid: uidCounter++ }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeSide(rng) {
  return {
    light: MAX_LIGHT,
    deck: shuffledDeck(rng),
    hand: [],
    board: [null, null, null], // one creature per bridge
    energy: 0,
    maxEnergy: 3,
    fatigue: 0,
    playedSuits: [],
    flareUsed: false,
  };
}

export function createGame(seed = 7, level = 'storm') {
  const rng = makeRng(seed);
  const game = {
    rng,
    level,
    turn: 1,
    active: 'player',
    player: makeSide(rng),
    keeper: makeSide(rng),
    log: [],
    events: [], // transient animation cues the renderer drains
    over: null, // 'win' | 'loss'
    omenSuit: 'ember',
    stats: { played: 0, combos: 0, strikes: 0, biggestHit: 0, flares: 0 },
  };
  drawCards(game, 'player', 5);
  drawCards(game, 'keeper', 5);
  beginTurn(game, 'player');
  refreshOmen(game);
  say(game, 'The lanterns are lit. Your move, bearer.');
  return game;
}

export function say(game, text) {
  game.log.unshift(text);
  if (game.log.length > 40) game.log.length = 40;
}

function other(side) {
  return side === 'player' ? 'keeper' : 'player';
}

export function drawCards(game, sideName, count) {
  const side = game[sideName];
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      hurtLantern(game, sideName, side.fatigue, 'The empty deck burns');
      continue;
    }
    if (side.hand.length >= MAX_HAND) {
      say(game, `${sideName === 'player' ? 'Your' : "The Keeper's"} hand is full — a card drifts away.`);
      side.deck.pop();
      continue;
    }
    side.hand.push(side.deck.pop());
  }
}

function beginTurn(game, sideName) {
  const side = game[sideName];
  side.maxEnergy = Math.min(6, 3 + Math.floor((game.turn - 1) / 2));
  side.energy = side.maxEnergy;
  side.playedSuits = [];
  side.flareUsed = false;
  for (const c of side.board) if (c) c.ready = true;
}

function refreshOmen(game) {
  // The Keeper telegraphs the suit of the best card it can afford next turn.
  const hand = game.keeper.hand;
  const affordable = hand.filter((c) => c.cost <= Math.min(6, game.keeper.maxEnergy + 1));
  const pool = affordable.length ? affordable : hand;
  if (!pool.length) { game.omenSuit = 'star'; return; }
  const best = [...pool].sort((a, b) => cardValue(b) - cardValue(a))[0];
  game.omenSuit = best.suit;
}

export function canPlay(game, sideName, card, lane) {
  if (game.over || game.active !== sideName) return 'not your turn';
  const side = game[sideName];
  if (card.cost > side.energy) return 'not enough energy';
  if (card.kind === 'creature' && side.board[lane]) return 'that bridge is held';
  return null;
}

export function playCard(game, sideName, handIndex, lane) {
  const side = game[sideName];
  const foe = game[other(sideName)];
  const card = side.hand[handIndex];
  if (!card) return { ok: false, why: 'no such card' };
  const problem = canPlay(game, sideName, card, lane);
  if (problem) return { ok: false, why: problem };

  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  const kindled = side.playedSuits.includes(card.suit);
  side.playedSuits.push(card.suit);
  if (sideName === 'player') {
    game.stats.played += 1;
    if (kindled) game.stats.combos += 1;
  }
  const who = sideName === 'player' ? 'You play' : 'Keeper plays';
  say(game, `${who} ${card.name}${kindled ? ' — kindled combo!' : ''}`);
  game.events.push({ type: 'play', side: sideName, lane, suit: card.suit, kindled });

  if (card.kind === 'creature') {
    const creature = {
      ...card,
      atkNow: card.atk + (kindled ? 1 : 0),
      hpNow: card.hp + (kindled ? 1 : 0),
      ready: !!card.swift,
      justPlayed: true,
    };
    if (card.id === 'sprout-imp' && side.board.some((c, i) => c && i !== lane)) {
      creature.atkNow += 1; creature.hpNow += 1;
    }
    side.board[lane] = creature;
    resolveEffect(game, sideName, card, lane, kindled);
  } else {
    resolveEffect(game, sideName, card, lane, kindled);
  }
  checkEnd(game);
  if (sideName === 'keeper') refreshOmen(game);
  return { ok: true, kindled };
}

// Lantern Flare, the bearer's own light spent as a weapon: once per turn for
// FLARE_COST energy, burn the creature across a chosen bridge for 1 — or, if
// that bridge stands open, fold the light back and mend your lantern for 2.
// It is the pressure valve that keeps a dead hand from being a dead turn.
export function canFlare(game, sideName) {
  const side = game[sideName];
  return !game.over && game.active === sideName && !side.flareUsed && side.energy >= FLARE_COST;
}

export function useFlare(game, sideName, lane) {
  if (!canFlare(game, sideName)) return { ok: false, why: 'flare unavailable' };
  const side = game[sideName];
  const foeName = other(sideName);
  side.energy -= FLARE_COST;
  side.flareUsed = true;
  if (sideName === 'player') game.stats.flares += 1;
  game.events.push({ type: 'flare', side: sideName, lane });
  if (game[foeName].board[lane]) {
    say(game, `${sideName === 'player' ? 'Your' : "The Keeper's"} lantern flares across bridge ${lane + 1}.`);
    damageCreature(game, foeName, lane, 1, 'star');
  } else {
    say(game, `${sideName === 'player' ? 'You fold' : 'The Keeper folds'} the flare back into the lantern.`);
    mendLantern(game, sideName, 2);
  }
  checkEnd(game);
  return { ok: true };
}

// What the end-of-turn strikes will do if the turn ended right now: lantern
// damage past open bridges (a Guard elsewhere intercepts, see strikePhase),
// trades into defenders, and whether it is lethal. The End Turn button and
// the threat readout are both read off this one honest forecast.
export function strikeForecast(game, sideName) {
  const side = game[sideName];
  const foe = game[other(sideName)];
  // Simulate the strike order on a copy of the defending board, so a Guard
  // that dies mid-phase stops intercepting the strikes behind it.
  const sim = foe.board.map((c) => (c ? { suit: c.suit, guard: !!c.guard, hp: c.hpNow } : null));
  let lanternDamage = 0;
  let trades = 0;
  let intercepted = 0;
  for (let lane = 0; lane < LANES; lane++) {
    const attacker = side.board[lane];
    if (!attacker || !attacker.ready || attacker.atkNow <= 0) continue;
    const hit = (targetLane) => {
      const target = sim[targetLane];
      target.hp -= attacker.atkNow + advantageBonus(attacker.suit, target.suit);
      if (target.hp <= 0) sim[targetLane] = null;
    };
    if (sim[lane]) { trades += 1; hit(lane); }
    else {
      const guardLane = sim.findIndex((c) => c && c.guard);
      if (guardLane >= 0) { intercepted += 1; hit(guardLane); }
      else lanternDamage += attacker.atkNow;
    }
  }
  return { lanternDamage, trades, intercepted, lethal: lanternDamage >= foe.light };
}

function damageCreature(game, ownerName, lane, amount, sourceSuit) {
  const owner = game[ownerName];
  const target = owner.board[lane];
  if (!target || amount <= 0) return 0;
  const bonus = advantageBonus(sourceSuit, target.suit);
  const total = amount + bonus;
  target.hpNow -= total;
  game.events.push({ type: 'hit', side: ownerName, lane, amount: total, bonus });
  if (target.hpNow <= 0) {
    say(game, `${target.name} goes out like a candle.`);
    game.events.push({ type: 'death', side: ownerName, lane, suit: target.suit });
    owner.board[lane] = null;
  }
  return total;
}

function hurtLantern(game, sideName, amount, cause) {
  const side = game[sideName];
  side.light -= amount;
  game.events.push({ type: 'lantern', side: sideName, amount });
  say(game, `${cause} — ${sideName === 'player' ? 'your' : "the Keeper's"} lantern loses ${amount} light (${Math.max(0, side.light)} left).`);
  checkEnd(game);
}

function mendLantern(game, sideName, amount) {
  const side = game[sideName];
  const healed = Math.min(amount, MAX_LIGHT - side.light);
  side.light += healed;
  if (healed > 0) say(game, `${sideName === 'player' ? 'Your' : "The Keeper's"} lantern mends ${healed} light.`);
  game.events.push({ type: 'mend', side: sideName, amount: healed });
}

function resolveEffect(game, sideName, card, lane, kindled) {
  if (!card.effect) return;
  const foeName = other(sideName);
  const side = game[sideName];
  const boost = kindled ? 1 : 0;
  switch (card.effect) {
    case 'burn':
      if (game[foeName].board[lane]) damageCreature(game, foeName, lane, card.amount + boost, card.suit);
      else if (card.kind === 'spell') hurtLantern(game, foeName, Math.max(1, card.amount - 1 + boost), `${card.name} strikes past the bridge`);
      break;
    case 'burnAll':
      for (let l = 0; l < LANES; l++) damageCreature(game, foeName, l, card.amount + boost, card.suit);
      break;
    case 'draw':
      drawCards(game, sideName, card.amount);
      break;
    case 'drawMend':
      drawCards(game, sideName, card.amount);
      mendLantern(game, sideName, 1 + boost);
      break;
    case 'mend':
      mendLantern(game, sideName, card.amount + boost * 2);
      break;
    case 'surge':
      for (const c of side.board) if (c) { c.atkNow += card.amount + boost; c.hpNow += card.amount + boost; }
      say(game, 'Every friendly creature grows taller.');
      break;
    case 'energy':
      side.energy += card.amount + boost;
      break;
    case 'eclipse':
      for (let l = 0; l < LANES; l++) {
        const c = game[foeName].board[l];
        if (c) { c.atkNow = Math.max(0, c.atkNow - 1); damageCreature(game, foeName, l, card.amount + boost, card.suit); }
      }
      break;
    default:
      break;
  }
}

// End-of-turn strikes: every ready creature hits across its bridge. If that
// bridge stands open but a Guard holds another bridge, the Guard steps into
// the crossing and takes the strike itself — that is what Guard is for, and
// it is why killing the Guard first is a real decision.
export function strikePhase(game, sideName) {
  const side = game[sideName];
  const foeName = other(sideName);
  const foe = game[foeName];
  for (let lane = 0; lane < LANES; lane++) {
    if (game.over) return;
    const attacker = side.board[lane];
    if (!attacker || !attacker.ready || attacker.atkNow <= 0) continue;
    attacker.ready = false;
    if (sideName === 'player') game.stats.strikes += 1;
    const defender = foe.board[lane];
    game.events.push({ type: 'strike', side: sideName, lane });
    if (defender) {
      const dealt = damageCreature(game, foeName, lane, attacker.atkNow, attacker.suit);
      if (sideName === 'player') game.stats.biggestHit = Math.max(game.stats.biggestHit, dealt);
      say(game, `${attacker.name} strikes ${defender.name} for ${dealt}.`);
      // The defender answers with half its strength, rounded down, min 0 —
      // trading is a decision, not a free removal.
      if (foe.board[lane]) {
        const back = Math.floor(defender.atkNow / 2);
        if (back > 0) damageCreature(game, sideName, lane, back, defender.suit);
      }
    } else {
      const guardLane = foe.board.findIndex((c) => c && c.guard);
      if (guardLane >= 0) {
        const guard = foe.board[guardLane];
        const dealt = damageCreature(game, foeName, guardLane, attacker.atkNow, attacker.suit);
        if (sideName === 'player') game.stats.biggestHit = Math.max(game.stats.biggestHit, dealt);
        say(game, `${guard.name} steps into the crossing and takes ${attacker.name}'s strike for ${dealt}.`);
      } else {
        const dealt = attacker.atkNow;
        if (sideName === 'player') game.stats.biggestHit = Math.max(game.stats.biggestHit, dealt);
        hurtLantern(game, foeName, dealt, `${attacker.name} crosses bridge ${lane + 1} unopposed`);
      }
    }
  }
  for (const c of side.board) if (c) c.justPlayed = false;
}

export function endPlayerTurn(game) {
  if (game.over || game.active !== 'player') return;
  strikePhase(game, 'player');
  if (game.over) return;
  game.active = 'keeper';
  game.turn += 0; // a full round is counted when play returns to the player
  beginTurn(game, 'keeper');
  // Going second is its own compensation: on the first round the Keeper
  // plays from its opening hand instead of drawing a sixth card.
  if (game.turn > 1) drawCards(game, 'keeper', 1);
  say(game, "The Keeper considers the bridges…");
}

export function keeperTakeTurn(game) {
  // Greedy but readable: block lethal bridges first, counter the suit across,
  // kindle pairs when cheap, save nothing it cannot use. Calm plays looser.
  const side = game.keeper;
  let guard = 60;
  while (!game.over && guard-- > 0) {
    const move = chooseKeeperMove(game);
    if (!move) break;
    const res = playCard(game, 'keeper', move.index, move.lane);
    if (!res.ok) break;
  }
  if (game.over) return;
  // Spend leftover light well: flare a creature it can snuff (a Guard first),
  // or fold the flare into mending when its lantern is guttering.
  if (canFlare(game, 'keeper')) {
    const killLane = game.player.board.findIndex((c) => c && c.hpNow <= 2);
    const guardLane = game.player.board.findIndex((c) => c && c.guard && c.hpNow <= 2);
    if (guardLane >= 0) useFlare(game, 'keeper', guardLane);
    else if (killLane >= 0 && game.level !== 'calm') useFlare(game, 'keeper', killLane);
    else if (side.light <= 8) {
      const openLane = game.player.board.findIndex((c) => !c);
      if (openLane >= 0) useFlare(game, 'keeper', openLane);
    }
  }
  if (game.over) return;
  strikePhase(game, 'keeper');
  if (game.over) return;
  game.active = 'player';
  game.turn += 1;
  beginTurn(game, 'player');
  drawCards(game, 'player', 1);
  refreshOmen(game);
  say(game, `Turn ${game.turn}. The tide pulls at the bridges.`);
}

function chooseKeeperMove(game) {
  const side = game.keeper;
  const player = game.player;
  const calm = game.level === 'calm';
  let best = null;
  side.hand.forEach((card, index) => {
    if (card.cost > side.energy) return;
    for (let lane = 0; lane < LANES; lane++) {
      if (card.kind === 'creature' && side.board[lane]) continue;
      let score = cardValue(card) + game.rng() * (calm ? 2.4 : 0.7);
      const across = player.board[lane];
      if (card.kind === 'creature') {
        if (across) {
          score += 1.6; // blocking a strike is worth a body
          score += advantageBonus(card.suit, across.suit) * 1.4;
          if (card.hp >= across.atkNow) score += 1.1; // survives the trade
          if (across.atkNow >= side.light) score += 6; // lethal block
        } else {
          score += card.atk * 0.55; // open bridge threatens the lantern
        }
        if (card.guard && across) score += 0.8;
        // A Guard also intercepts strikes down open bridges, so it is worth
        // more while the player's creatures threaten the lantern directly.
        if (card.guard) {
          const openThreat = player.board.some((c, l) => c && c.ready && !side.board[l] && l !== lane);
          if (openThreat) score += 1.5;
        }
      } else if (card.effect === 'burn' || card.effect === 'burnAll' || card.effect === 'eclipse') {
        const targets = card.effect === 'burn' ? (across ? 1 : 0) : player.board.filter(Boolean).length;
        if (targets === 0) score -= 3.5; // hold removal for a real target
        if (across && across.hpNow <= card.amount + advantageBonus(card.suit, across.suit)) score += 2.2;
      } else if (card.effect === 'mend' && side.light > 17) {
        score -= 3; // do not waste balm on a bright lantern
      }
      if (side.playedSuits.includes(card.suit)) score += 1.3; // kindle
      if (!best || score > best.score) best = { index, lane, score };
    }
  });
  if (!best || best.score < (calm ? -0.5 : 0.4)) return null;
  return best;
}

function checkEnd(game) {
  if (game.over) return;
  if (game.keeper.light <= 0) {
    game.over = 'win';
    say(game, "The Keeper's lantern gutters and goes dark. The crossing is yours.");
  } else if (game.player.light <= 0) {
    game.over = 'loss';
    say(game, 'Your lantern sinks beneath the tide.');
  }
}

export function omenText(game) {
  const suit = SUITS[game.omenSuit];
  const counter = Object.values(SUITS).find((s) => s.beats === game.omenSuit);
  if (game.omenSuit === 'star') return 'Star next — it strikes with an edge anywhere';
  return `${suit.name} next — ${counter.name} ${counter.verb} it`;
}

// A staged mid-duel tableau for screenshots and for the title backdrop:
// real state, real cards, built through the same structures as live play.
export function stageTableau(game) {
  const put = (sideName, lane, id, atkNow, hpNow, ready = true) => {
    const base = POOL_BY_ID[id];
    game[sideName].board[lane] = { ...base, uid: uidCounter++, atkNow, hpNow, ready, justPlayed: false };
  };
  game.player.board = [null, null, null];
  game.keeper.board = [null, null, null];
  put('keeper', 0, 'mist-heron', 2, 2);
  put('keeper', 1, 'coal-golem', 3, 3);
  put('keeper', 2, 'comet-cat', 3, 1);
  put('player', 0, 'briar-stag', 3, 4);
  put('player', 1, 'reef-knight', 2, 5);
  put('player', 2, 'cinder-fox', 2, 1);
  game.player.light = 17;
  game.keeper.light = 13;
  game.turn = 5;
  game.player.energy = 4;
  game.player.maxEnergy = 5;
  game.keeper.energy = 2;
  game.keeper.maxEnergy = 5;
  game.player.hand = ['ash-phoenix', 'undertow', 'sprout-imp', 'starfall', 'sap-balm']
    .map((id) => ({ ...POOL_BY_ID[id], uid: uidCounter++ }));
  game.keeper.hand = game.keeper.hand.slice(0, 4);
  game.omenSuit = 'ember';
  game.player.playedSuits = ['tide']; // Undertow in hand glows kindle-ready
  game.player.flareUsed = false;
  game.log = [
    'Reef Knight strikes Coal Golem for 3 — Tide douses Ember.',
    'You play Reef Knight — kindled combo!',
    'Coal Golem, a Guard, intercepts strikes down open bridges.',
    "Keeper plays Mist Heron and mends 2 light.",
  ];
  return game;
}

export function stageEnding(game, outcome) {
  stageTableau(game);
  if (outcome === 'win') {
    game.keeper.light = 0;
    game.player.light = 9;
    game.over = 'win';
    game.stats = { played: 14, combos: 4, strikes: 11, biggestHit: 6, flares: 3 };
  } else {
    game.player.light = 0;
    game.keeper.light = 8;
    game.over = 'loss';
    game.stats = { played: 12, combos: 2, strikes: 9, biggestHit: 5, flares: 2 };
  }
  game.turn = 9;
  return game;
}
