// Controller for Tidebound Lanterns: input (mouse + keyboard), the Keeper's
// paced turn, animation cues from the rules engine, and screenshot staging
// via ?shot=title|table|win|loss&seed=N for real renders of this same code.

import { createGame, playCard, endPlayerTurn, keeperTakeTurn, stageTableau, stageEnding, useFlare, canFlare } from './state.js';
import { render, floatText, laneAnchor, heroAnchor, burstLanterns, toast } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let level = 'storm';
let game = createGame(seed, level);
let ui = { selectedIndex: null, flareArmed: false };
let keeperBusy = false;
let endShown = false;

const $ = (id) => document.getElementById(id);

function draw() {
  render(game, ui);
  drainEvents();
  if (game.over && !endShown) {
    endShown = true;
    setTimeout(showEnd, shot ? 0 : 900);
  }
}

function drainEvents() {
  const events = game.events.splice(0);
  for (const ev of events) {
    if (ev.type === 'hit') {
      floatText(`-${ev.amount}${ev.bonus ? ' advantage!' : ''}`, laneAnchor(ev.side, ev.lane), 'dmg');
      sfx.strike();
    } else if (ev.type === 'lantern') {
      floatText(`-${ev.amount} light`, heroAnchor(ev.side), 'lantern-dmg');
      sfx.hurt();
      heroAnchor(ev.side)?.classList.add('shaken');
      setTimeout(() => heroAnchor(ev.side)?.classList.remove('shaken'), 450);
    } else if (ev.type === 'mend' && ev.amount > 0) {
      floatText(`+${ev.amount} light`, heroAnchor(ev.side), 'mend-float');
      sfx.mend();
    } else if (ev.type === 'death') {
      floatText('snuffed', laneAnchor(ev.side, ev.lane), 'death-float');
      sfx.death();
    } else if (ev.type === 'flare') {
      floatText('🏮 FLARE', laneAnchor(ev.side === 'player' ? 'keeper' : 'player', ev.lane), 'kindle-float');
      sfx.kindle();
    } else if (ev.type === 'play') {
      if (ev.kindled) { floatText('KINDLED +1', laneAnchor(ev.side, ev.lane), 'kindle-float'); sfx.kindle(); }
      else sfx.play();
    }
  }
}

function newDuel() {
  game = createGame(Math.floor(Math.random() * 1e9), level);
  ui = { selectedIndex: null, flareArmed: false };
  endShown = false;
  keeperBusy = false;
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.add('hidden');
  draw();
}

function showEnd() {
  const win = game.over === 'win';
  $('end-icon').textContent = win ? '🏮✨' : '🌊🕯️';
  $('end-title').textContent = win ? 'VICTORY' : 'DEFEAT';
  $('end-title').className = win ? 'win-title' : 'loss-title';
  $('end-text').innerHTML = win
    ? `The Keeper bows and lets you pass. Your lantern still burns with <b>${Math.max(0, game.player.light)} light</b> after ${game.turn} turns.`
    : `The tide takes your lantern on turn ${game.turn}. The Keeper keeps <b>${Math.max(0, game.keeper.light)} light</b> — read its omen and counter its suit.`;
  $('end-stats').innerHTML = `
    <div><b>${game.stats.played}</b><span>cards played</span></div>
    <div><b>${game.stats.combos}</b><span>kindled combos</span></div>
    <div><b>${game.stats.strikes}</b><span>bridge strikes</span></div>
    <div><b>${game.stats.biggestHit}</b><span>biggest hit</span></div>
    <div><b>${game.stats.flares || 0}</b><span>lantern flares</span></div>`;
  $('end-screen').classList.remove('hidden');
  if (win) { sfx.win(); burstLanterns(); } else sfx.loss();
}

function selectCard(index) {
  if (game.active !== 'player' || game.over || keeperBusy) return;
  const card = game.player.hand[index];
  if (!card) return;
  if (card.cost > game.player.energy) {
    toast(`${card.name} costs ${card.cost} — you have ${game.player.energy} energy.`);
    sfx.denied();
    return;
  }
  ui.selectedIndex = ui.selectedIndex === index ? null : index;
  ui.flareArmed = false;
  sfx.select();
  draw();
  if (ui.selectedIndex != null) {
    toast(card.kind === 'creature' ? `Choose a bridge for ${card.name} (Q / W / E).` : `Choose a bridge to aim ${card.name} (Q / W / E).`);
  }
}

function armFlare() {
  if (game.active !== 'player' || game.over || keeperBusy) return;
  if (!canFlare(game, 'player')) {
    toast(game.player.flareUsed ? 'Your flare is spent for this turn.' : 'Lantern Flare costs 2 energy.');
    sfx.denied();
    return;
  }
  ui.flareArmed = !ui.flareArmed;
  ui.selectedIndex = null;
  sfx.select();
  draw();
  if (ui.flareArmed) toast('Choose a bridge to flare (Q / W / E) — burn 1, or mend 2 if open.');
}

function placeOnLane(lane) {
  if (game.active !== 'player' || game.over || keeperBusy) return;
  if (ui.flareArmed) {
    const res = useFlare(game, 'player', lane);
    ui.flareArmed = false;
    if (!res.ok) { toast('The flare fizzles.'); sfx.denied(); }
    else sfx.kindle();
    draw();
    return;
  }
  if (ui.selectedIndex == null) return;
  const res = playCard(game, 'player', ui.selectedIndex, lane);
  if (!res.ok) {
    toast(res.why === 'that bridge is held' ? 'That bridge is already held — pick an open one.' : `Cannot play: ${res.why}.`);
    sfx.denied();
    return;
  }
  ui.selectedIndex = null;
  draw();
}

function endTurn() {
  if (game.active !== 'player' || game.over || keeperBusy) return;
  ui.selectedIndex = null;
  ui.flareArmed = false;
  endPlayerTurn(game);
  draw();
  if (game.over) return;
  keeperBusy = true;
  sfx.turn();
  // Pace the Keeper so its plays and strikes can be read, not just tallied.
  setTimeout(() => {
    keeperTakeTurn(game);
    keeperBusy = false;
    draw();
    if (!game.over) toast(`Turn ${game.turn} — the omen shows ${game.omenSuit}.`);
  }, shot ? 0 : 950);
}

// ---- mouse ----
$('hand').addEventListener('click', (e) => {
  const el = e.target.closest('.card');
  if (el) selectCard(Number(el.dataset.index));
});
$('lanes').addEventListener('click', (e) => {
  const slot = e.target.closest('.my-slot');
  const laneEl = e.target.closest('.lane');
  if (slot) placeOnLane(Number(slot.dataset.lane));
  else if (laneEl && (ui.selectedIndex != null || ui.flareArmed)) placeOnLane(Number(laneEl.dataset.lane));
});
$('end-turn').addEventListener('click', endTurn);
$('flare-btn').addEventListener('click', armFlare);
$('start-btn').addEventListener('click', () => { sfx.kindle(); newDuel(); });
$('again-btn').addEventListener('click', newDuel);
$('restart-btn').addEventListener('click', () => { if (!shot) newDuel(); });
$('title-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
});
$('help-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
$('help-close').addEventListener('click', () => $('help-screen').classList.add('hidden'));
$('mute-btn').addEventListener('click', toggleMute);
document.querySelectorAll('.level-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    level = btn.dataset.level;
    document.querySelectorAll('.level-btn').forEach((b) => b.classList.toggle('chosen', b === btn));
    game.level = level;
    sfx.select();
    draw();
  });
});

function toggleMute() {
  const now = setMuted(!isMuted());
  $('mute-btn').textContent = now ? '♪ Muted' : '♪ Sound';
  if (!now) sfx.select();
}

// ---- keyboard ----
document.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'h') { $('help-screen').classList.toggle('hidden'); return; }
  if (!$('title-screen').classList.contains('hidden')) {
    if (key === 'enter' || key === ' ') { e.preventDefault(); newDuel(); }
    return;
  }
  if (game.over) {
    if (key === 'r' || key === 'enter') newDuel();
    return;
  }
  if (key >= '1' && key <= '7') selectCard(Number(key) - 1);
  else if (key === 'q') placeOnLane(0);
  else if (key === 'w') placeOnLane(1);
  else if (key === 'e') placeOnLane(2);
  else if (key === 'f') armFlare();
  else if (key === 'enter') endTurn();
  else if (key === 'escape') { ui.selectedIndex = null; ui.flareArmed = false; draw(); }
  else if (key === 'r') newDuel();
});

// ---- drifting backdrop lanterns (pure CSS animation, seeded positions) ----
(function backdrop() {
  const sky = $('sky');
  for (let i = 0; i < 26; i++) {
    const dot = document.createElement('span');
    dot.className = 'sky-lantern';
    dot.style.left = `${(i * 37.7) % 100}%`;
    dot.style.top = `${(i * 23.3) % 62}%`;
    dot.style.animationDelay = `${(i % 7) * 0.8}s`;
    dot.style.width = dot.style.height = `${3 + (i % 4) * 2}px`;
    sky.appendChild(dot);
  }
})();

// ---- staging: title by default; ?shot= renders a real scene for screenshots ----
if (shot === 'table') {
  game = stageTableau(createGame(seed, level));
  $('title-screen').classList.add('hidden');
  ui.selectedIndex = 1; // Undertow selected: bridges glow as targets
  draw();
} else if (shot === 'win' || shot === 'loss') {
  game = stageEnding(createGame(seed, level), shot);
  $('title-screen').classList.add('hidden');
  draw();
  showEnd();
} else if (shot === 'title') {
  game = stageTableau(createGame(seed, level));
  draw(); // the duel glows behind the title card
} else {
  draw();
}
