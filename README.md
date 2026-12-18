# make-fun-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/kristinwinfredgi705-ship-it/make-fun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/kristinwinfredgi705-ship-it/make-fun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tidebound Lanterns** — an original card duel on three bridges over a night tide. You and the Keeper each guard a lantern of 24 light. Play creatures onto bridges; at the end of your turn they strike across — into the card opposite, into a Guard that steps into the crossing, or into the Keeper's lantern if that bridge stands open and no Guard covers it. Snuff the Keeper's lantern before yours goes dark.

![The card table mid-duel](screenshots/1-table.jpg)

## How it plays

- **Four suits counter each other** for +1 damage: ▲ Ember burns ◆ Leaf, ◆ Leaf roots ● Tide, ● Tide douses ▲ Ember, and ★ Star is wild, striking with an edge anywhere. Suits differ by colour *and* glyph, so every card reads at thumbnail size.
- **28 original cards, one shared 32-card deck recipe** for both duelists — Cinder Foxes and Comet Cats, Coal Golems and Mossback Turtles, Wildfire Waltzes and Brief Eclipses. The duel is about reading the table, not owning a better deck.
- **Kindle combos:** playing a second card of a suit in one turn kindles it — creatures arrive +1/+1, spells hit harder. Cards that would kindle glow in your hand.
- **Guards intercept:** a strike down an open bridge hits a defending Guard instead of the lantern, so killing the Guard first is a real decision.
- **Lantern Flare:** once per turn for 2 energy, burn the creature across a chosen bridge for 1 — or mend your lantern for 2 if that bridge stands open. A dead hand is never a dead turn.
- **Read the omen:** the Keeper always telegraphs the suit it means to play next, so you can block that bridge or counter its suit before it moves.
- **Honest forecasts:** the End Turn button states exactly what ending the turn will do — lantern damage, bridge trades, Guard intercepts, lethal — and a threat readout warns what the Keeper's ready creatures will do to you.
- Swift creatures strike the turn they arrive; others wait a turn. Damage stays on cards, energy grows from 3 to 6, and an empty deck burns escalating light, so every duel ends.
- Two Keeper difficulties (Calm and Storm), a full duel log, synthesized sound with no audio files, and mouse or keyboard play: 1–7 pick a card, Q/W/E choose a bridge, F flares, Enter ends the turn, H opens the rules, M mutes.

![Title screen](screenshots/2-title.jpg)

## Run it

Static files, fully offline, no network requests, no build step, no dependencies:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Screenshot scenes stage through the same code (`?shot=title|table|win|loss&seed=7`). To produce the entry dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22.18+).

The rules engine (`game/src/state.js`) is pure logic with no DOM, so a whole duel can be driven headlessly to prove it resolves; the page, the Keeper AI, the forecasts and the staged screenshots all run through that same module.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
