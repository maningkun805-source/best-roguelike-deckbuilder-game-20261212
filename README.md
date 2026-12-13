# Emberwick — The Drowned Spire

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/maningkun805-source/best-roguelike-deckbuilder-game-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/maningkun805-source/best-roguelike-deckbuilder-game-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)


A complete roguelike deckbuilder that runs from static files in desktop Chrome.
You are the last **Lamplighter**: the sea swallowed the spire, its bells, and
everyone who kept them. Climb 12 flooded floors of branching rooms, build a
deck from cinders and salt, and defeat **The Drowned Bellkeeper** at the top —
every run ends there, one way or another.

## How to play

Open `game/index.html` in a browser (or serve `game/` with any static server).
No network, no build step, no dependencies.

- **Map:** choose your stair through Fight, Elite, Rest, Shop and Event rooms
  up to the boss. Glowing rooms are reachable.
- **Combat:** each turn you gain **3 Energy** and draw **5 cards** from your
  deck. Click a card to play it; attacks then ask you to click an enemy.
  The badge over each enemy shows its **intent** — exactly what it will do
  next — so you can plan Block, kills and status timing around it.
- **Statuses:** ☠ Exposed (+50% damage taken), ↓ Sapped (−25% damage dealt),
  🧪 Brine (damage each turn), ▲ Might (+attack damage), Thorns, Plated, Storm.
- **Build your deck:** after every fight, draft 1 of 3 cards from a pool of
  30 (attacks, skills and powers that combo: Exposed + Lantern Swing,
  Brine + Undertow, Might + Fuse Chain…). Elites drop **relics** — 12 passive
  treasures. Rest to heal or upgrade a card; spend gold at the Tide-Market
  (cards, relics, card removal); gamble at events.
- **Enemies:** 6 regular tide-things, 2 elites and the boss, each with its own
  telegraphed move set; the Bellkeeper summons the drowned and enrages at
  half health.
- **Keys:** `1`–`9` play a card, `E` / `Space` end turn, `D` view deck,
  `Esc` cancel/close. Sound is synthesized with WebAudio oscillators.

Each run is seeded (`?seed=12345` replays a spire), and win/lose screens
summarize the run before offering a fresh seed.

## Layout

- `game/index.html` — the page; loads the plain scripts in `game/src/` in dependency order.
- `game/src/` — one job per file: `rng.js` (seeded randomness), `cards.js`
  (30-card pool), `enemies.js` (roster + intents), `relics.js`, `mapgen.js`
  (branching spire), `combat.js` (rules), `render.js` (screens as HTML),
  `art.js` (hand-drawn inline SVG), `audio.js` (WebAudio sfx), `main.js`
  (run flow and input), `styles.css`.
- `screenshots/` — four real renders of the game (cover first).
- `main.ts` — copies `game/` + `screenshots/` to `/output` (or
  `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
