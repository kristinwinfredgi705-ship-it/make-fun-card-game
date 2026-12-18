// Rendering the table: heroes, bridges, hands, omen, log, and floating
// damage numbers. Cards are DOM so every cost, suit glyph and stat stays
// crisp and readable even shrunk to a thumbnail.

import { SUITS, advantageBonus } from './cards.js';
import { MAX_LIGHT, omenText, strikeForecast, canFlare, FLARE_COST } from './state.js';

const $ = (id) => document.getElementById(id);

export function suitClass(suit) {
  return `suit-${suit}`;
}

function keywords(card) {
  const words = [];
  if (card.swift) words.push('Swift');
  if (card.guard) words.push('Guard');
  return words.join(' · ');
}

export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card ${suitClass(card.suit)}${opts.board ? ' on-board' : ''}${opts.selected ? ' selected' : ''}${opts.affordable === false ? ' unaffordable' : ''}${opts.kindle ? ' kindle-ready' : ''}`;
  el.dataset.uid = card.uid;
  const suit = SUITS[card.suit];
  const atk = opts.board ? card.atkNow : card.atk;
  const hp = opts.board ? card.hpNow : card.hp;
  const hurt = opts.board && card.hpNow < card.hp;
  const grown = opts.board && (card.atkNow > card.atk || card.hpNow > card.hp);
  el.innerHTML = `
    <div class="card-top">
      <span class="cost" title="Energy cost">${card.cost}</span>
      <span class="card-name">${card.name}</span>
      <span class="suit-glyph" title="${suit.name}">${suit.glyph}</span>
    </div>
    <div class="card-art" aria-hidden="true"><span class="art-emoji">${card.art}</span><span class="art-suit">${suit.glyph}</span></div>
    <div class="card-kind">${suit.name} ${card.kind}${keywords(card) ? ` · ${keywords(card)}` : ''}</div>
    <p class="card-text">${card.text}</p>
    ${card.kind === 'creature'
      ? `<div class="card-stats"><span class="stat atk" title="Attack">⚔ ${atk}</span><span class="stat hp${hurt ? ' hurt' : ''}${grown ? ' grown' : ''}" title="Health">♥ ${hp}</span></div>`
      : `<div class="card-stats spell-stats"><span class="stat spell-tag">✦ spell</span></div>`}
    ${opts.board && card.guard ? '<div class="guard-tag" title="Guard: intercepts strikes down open bridges">🛡 Guard</div>' : ''}
    ${opts.board && !card.ready && !card.justPlayed ? '<div class="resting">resting</div>' : ''}
    ${opts.board && card.justPlayed && !card.swift ? '<div class="resting">summoning…</div>' : ''}
    ${opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : ''}
    ${opts.kindle ? '<div class="kindle-tag">kindle +1</div>' : ''}`;
  return el;
}

function emptySlot(label, targetable) {
  const el = document.createElement('div');
  el.className = `slot-empty${targetable ? ' targetable' : ''}`;
  el.innerHTML = `<span>${label}</span>`;
  return el;
}

export function render(game, ui) {
  // Heroes
  $('keeper-hp').textContent = Math.max(0, game.keeper.light);
  $('player-hp').textContent = Math.max(0, game.player.light);
  $('keeper-hp-fill').style.width = `${Math.max(0, (game.keeper.light / MAX_LIGHT) * 100)}%`;
  $('player-hp-fill').style.width = `${Math.max(0, (game.player.light / MAX_LIGHT) * 100)}%`;
  $('keeper-deck').textContent = game.keeper.deck.length;
  $('player-deck').textContent = game.player.deck.length;
  $('keeper-energy').textContent = '◆'.repeat(game.keeper.energy) + '◇'.repeat(Math.max(0, game.keeper.maxEnergy - game.keeper.energy));
  $('keeper-level').textContent = game.level === 'calm' ? 'Calm' : 'Storm';

  // Omen
  const omen = SUITS[game.omenSuit];
  const omenEl = $('omen-suit');
  omenEl.textContent = omen.glyph;
  omenEl.className = `omen-suit s-${game.omenSuit}`;
  $('omen-text').textContent = omenText(game);

  // Turn banner + energy
  const banner = $('turn-banner');
  if (game.over === 'win') banner.textContent = '🏮 The Keeper’s lantern is dark';
  else if (game.over === 'loss') banner.textContent = '🌊 Your lantern has sunk';
  else if (game.active === 'player') banner.textContent = `Turn ${game.turn} — your move`;
  else banner.textContent = `Turn ${game.turn} — the Keeper moves…`;
  banner.classList.toggle('keeper-turn', game.active === 'keeper' && !game.over);

  const pips = $('energy-pips');
  pips.innerHTML = '';
  for (let i = 0; i < game.player.maxEnergy; i++) {
    const pip = document.createElement('span');
    pip.className = `pip${i < game.player.energy ? ' full' : ''}`;
    pip.textContent = '◆';
    pips.appendChild(pip);
  }
  $('energy-num').textContent = `${game.player.energy} / ${game.player.maxEnergy}`;
  $('end-turn').disabled = game.active !== 'player' || !!game.over;
  // Honest forecast on the button itself: what ending the turn will do.
  const fc = strikeForecast(game, 'player');
  const endBtn = $('end-turn');
  endBtn.classList.toggle('lethal', fc.lethal && game.active === 'player' && !game.over);
  $('end-turn-sub').textContent = game.over
    ? 'the duel is decided'
    : fc.lethal
      ? `⚔ lethal — ${fc.lanternDamage} light past the bridges`
      : fc.lanternDamage > 0
        ? `strike for ${fc.lanternDamage} lantern light${fc.trades ? ` · ${fc.trades} trade${fc.trades > 1 ? 's' : ''}` : ''}`
        : fc.intercepted > 0
          ? 'a Guard will intercept your strike'
          : fc.trades > 0
            ? `${fc.trades} bridge trade${fc.trades > 1 ? 's' : ''}, no lantern damage`
            : 'your bridges strike';
  // Incoming threat: what the Keeper's ready creatures would do to you.
  const threat = strikeForecast(game, 'keeper');
  $('threat-note').textContent = game.over
    ? ''
    : threat.lanternDamage > 0
      ? `⚠ Keeper threatens ${threat.lanternDamage} light next turn${threat.lethal ? ' — lethal, block or mend!' : ''}`
      : threat.intercepted > 0
        ? '🛡 your Guard covers the open bridges'
        : '';
  $('threat-note').classList.toggle('lethal-threat', threat.lethal && !game.over);
  // Lantern Flare button state.
  const flareBtn = $('flare-btn');
  flareBtn.disabled = !canFlare(game, 'player');
  flareBtn.classList.toggle('armed', !!ui.flareArmed);
  flareBtn.firstChild.textContent = game.player.flareUsed
    ? '🏮 Flare spent'
    : ui.flareArmed
      ? '🏮 Choose a bridge…'
      : `🏮 Flare · ${FLARE_COST}`;
  $('combo-note').textContent = game.player.playedSuits.length
    ? `kindle a second ${game.player.playedSuits.map((s) => SUITS[s].glyph).join(' ')} this turn for +1`
    : 'play two of a suit to kindle a combo';

  // Opponent hand: backs with suit-coloured rims, count readable at a glance.
  const oppHand = $('keeper-hand');
  oppHand.innerHTML = '<div class="opp-hand-label">KEEPER’S HAND</div>';
  const backs = document.createElement('div');
  backs.className = 'backs';
  game.keeper.hand.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.innerHTML = '<span>🏮</span>';
    backs.appendChild(back);
  });
  oppHand.appendChild(backs);

  // Bridges: keeper creature, clash marker, player creature.
  const lanesEl = $('lanes');
  lanesEl.innerHTML = '';
  const selected = ui.selectedIndex != null ? game.player.hand[ui.selectedIndex] : null;
  for (let lane = 0; lane < 3; lane++) {
    const laneEl = document.createElement('div');
    laneEl.className = 'lane';
    laneEl.dataset.lane = lane;
    const foeCard = game.keeper.board[lane];
    const myCard = game.player.board[lane];
    const targetable = game.active === 'player' && !game.over
      && (!!ui.flareArmed || (!!selected && (selected.kind === 'spell' || !myCard)));

    const foeSlot = document.createElement('div');
    foeSlot.className = 'slot foe-slot';
    foeSlot.appendChild(foeCard ? cardElement(foeCard, { board: true }) : emptySlot('open bridge', false));

    const clash = document.createElement('div');
    clash.className = 'clash';
    let clashText = `BRIDGE ${lane + 1} · ${'QWE'[lane]}`;
    if (ui.flareArmed) {
      clashText = foeCard ? `🏮 flare burns ${foeCard.name} for 1` : '🏮 flare mends your lantern for 2';
    } else if (myCard && foeCard) {
      const bonus = advantageBonus(myCard.suit, foeCard.suit);
      clashText = bonus ? `⚔ you strike +${bonus} advantage` : '⚔ they trade blows';
    } else if (myCard) {
      const guard = game.keeper.board.find((c) => c && c.guard);
      clashText = guard
        ? `🛡 ${guard.name} will intercept this strike`
        : `⚔ strikes the lantern for ${myCard.atkNow}`;
    } else if (foeCard) {
      const myGuard = game.player.board.find((c) => c && c.guard);
      clashText = myGuard
        ? `🛡 your ${myGuard.name} will intercept`
        : `⚠ Keeper strikes you for ${foeCard.atkNow}`;
    }
    clash.innerHTML = `<span>${clashText}</span>`;

    const mySlot = document.createElement('div');
    mySlot.className = `slot my-slot${targetable ? ' targetable' : ''}`;
    mySlot.dataset.lane = lane;
    mySlot.appendChild(myCard ? cardElement(myCard, { board: true }) : emptySlot(ui.flareArmed ? 'flare here' : targetable ? 'place here' : 'your side', targetable));

    laneEl.append(foeSlot, clash, mySlot);
    lanesEl.appendChild(laneEl);
  }

  // Player hand
  const handEl = $('hand');
  handEl.innerHTML = '';
  game.player.hand.forEach((card, i) => {
    const el = cardElement(card, {
      selected: ui.selectedIndex === i,
      affordable: card.cost <= game.player.energy && game.active === 'player',
      kindle: game.player.playedSuits.includes(card.suit),
      keyHint: String(i + 1),
    });
    el.dataset.index = i;
    el.title = `${card.name} — ${SUITS[card.suit].name}, cost ${card.cost}`;
    handEl.appendChild(el);
  });
  if (!game.player.hand.length) {
    const empty = document.createElement('div');
    empty.className = 'hand-empty';
    empty.textContent = 'No cards in hand — end the turn and draw.';
    handEl.appendChild(empty);
  }

  // Log
  const logEl = $('log');
  logEl.innerHTML = '';
  game.log.slice(0, 9).forEach((line, i) => {
    const li = document.createElement('li');
    li.textContent = line;
    if (i === 0) li.className = 'fresh';
    logEl.appendChild(li);
  });
}

export function floatText(text, anchorEl, className = '') {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top + rect.height / 3}px`;
  $('fx').appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function laneAnchor(side, lane) {
  const lanes = document.querySelectorAll('.lane');
  const laneEl = lanes[lane];
  if (!laneEl) return null;
  return laneEl.querySelector(side === 'keeper' ? '.foe-slot' : '.my-slot');
}

export function heroAnchor(side) {
  return document.querySelector(side === 'keeper' ? '.keeper-hero' : '.player-hero');
}

export function burstLanterns(count = 26) {
  const fx = $('fx');
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'rising-lantern';
    el.textContent = '🏮';
    el.style.left = `${4 + Math.random() * 92}%`;
    el.style.animationDelay = `${Math.random() * 0.9}s`;
    el.style.fontSize = `${18 + Math.random() * 26}px`;
    fx.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
}

let toastTimer = null;
export function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}
