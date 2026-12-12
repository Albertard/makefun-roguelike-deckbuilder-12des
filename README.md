[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Albertard/makefun-roguelike-deckbuilder-12des/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Albertard/makefun-roguelike-deckbuilder-12des/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
# Tidebound Ledger — The Drowned Archive

A complete, original roguelike deckbuilder for the browser. You are
**Sella**, a diver-librarian descending into a flooded archive whose
spell-pages still work underwater. Chart a branching map of **15 floors**
of drowned rooms — battles, elites, rest nooks, a sunken bookshop and
bargaining events — draft a deck from **38 original cards**, collect
**10 relics**, and defeat **the Tidebound Leviathan** in the vault at the
top. Death ends the run; every seed dives differently.

Pure static files — no build step, no network requests, no libraries.
Vanilla Canvas 2D art (every guardian, card and bookshelf is drawn from
code) and synthesised WebAudio sound. Open `game/index.html` from any
static server and play.

## How to play

| Control | Action |
|---|---|
| Click a glowing room | Enter that room on the chart |
| Click a card / keys 1–9 | Play that spell-page |
| Click a guardian / Tab | Choose your target |
| Space / Enter / END TURN | End your turn |
| D | View your deck |
| M | View the room map |
| H | Help |
| P / Esc | Pause |
| S | Mute |
| R | Dive again after a run ends |

## The dive

- **Combat**: 3 Energy a turn, draw 5 pages, Block that fades each turn,
  draw / discard / exhaust piles, and statuses that combine — Weak,
  Vulnerable, Frail, Poison, Strength, Dexterity, Regen and Thorns.
- **Intents**: every guardian telegraphs its next move — ATTACK with the
  exact number (multi-hits included), GUARD, SWELL, HEX or CHARGING —
  so each turn is a plan, not a guess.
- **15 guardians**: silt crabs, glass eels, lantern jellies, a drowned
  knight, two relic-guarding elites (the Kraken Librarian, the Gilded
  Leviathan Calf) and the boss, each with its own silhouette and pattern.
- **Deckbuilding**: win a choice of 1 of 3 pages after every battle,
  upgrade pages at rest nooks (or heal instead), buy and remove pages in
  the bookshop, bargain at six events, and bend the rules with relics.
- **The chart**: a seeded branching map of rooms that always ends at the
  Leviathan's vault; a rest floor waits just before the boss.
- **Feel**: fanned hand with hover lift, damage numbers that land,
  guardian lunges and hit-flashes, floating status callouts, bubbles,
  god-rays and a synthesised tide-pad under every pluck and splash.

## Design notes

- `game/src/cards.js` — the 38-page library as data (attack / skill /
  power, common / uncommon / rare, upgraded `+` forms); `combat.js`
  interprets each page's effect bundle.
- `game/src/enemies.js` — guardian stats and honest intent patterns;
  `game/src/map.js` — the seeded branching room chart.
- `game/src/art.js` — all procedural art: backdrop, Sella, fifteen
  guardian silhouettes, card faces and icons. No image files.
- `game/src/render.js` — every screen on one 1280×720 canvas;
  `game/src/main.js` — run flow, input, and the deterministic
  `?shot=cover|combat|map|reward&seed=N` screenshot scenes, built through
  the game's own constructors.
- `game/src/audio.js` — WebAudio synthesis only; `game/src/rng.js` —
  seeded randomness, so `?seed=N` replays the same dive.

## Run it

```sh
node serve.ts          # then open http://localhost:8138/game/
node main.ts           # hand-in: copies game/ + screenshots/, writes dossier
```

`main.ts` (Node 22, nothing to install) copies `game/` and `screenshots/`
to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`, copied from the kit unchanged.

## Layout

- `game/index.html` — the page shell (static, no network)
- `game/src/main.js` — flow, input, screenshot scenes
- `game/src/combat.js` — turn-based card combat rules
- `game/src/cards.js` / `enemies.js` / `map.js` / `relics.js` — game data
- `game/src/render.js` / `art.js` — screens and procedural art
- `game/src/audio.js` / `rng.js` — synthesised sound, seeded randomness
- `screenshots/` — real renders of the game (1280×720)
- `vendor/makefun-game.ts` — kit library, unchanged
- `main.ts` / `serve.ts` — hand-in and local play-test entrypoints

MIT licensed. Original idea, art, sounds and names.
