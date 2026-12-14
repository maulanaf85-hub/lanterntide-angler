# Lanterntide — Tension-Fight Fishing Under the Lanterns

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/maulanaf85-hub/lanterntide-angler/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/maulanaf85-hub/lanterntide-angler/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

**Lanterntide** is a lantern-lit fishing game built around one honest fight:
**36 species, 6 lantern-lit spots, 8 rods, 8 baits, 6 tackle upgrades and
12 quests.** Charge the cast, read the nibbles, strike the instant the
bobber plunges — then keep the line tension in the green while the fish
surges, lean against its runs, and land it before the line snaps or the
hook falls out of the slack.

## How to play

| Control | Action |
| --- | --- |
| Mouse / ↑ ↓ | Aim the cast (dotted arc previews the throw) |
| Hold Space / mouse, release | Charge cast power, throw |
| Space / click on the ! | Strike — too early spooks the fish |
| Hold Space / mouse | Reel in (watch the tension bar) |
| A/D or ←/→ | Lean against a telegraphed surge |
| 1–6 | Travel between the six spots |
| Z / X | Swap bait |
| L / B / Q / H | Log book / shop / quests / help |
| Enter | End the day (summary, then a new dawn) |
| M | Mute |

## The water

- **6 spots** — Ember Lagoon, Misty Mangrove, Coral Shallows, Moonlit Deep,
  Storm Reef and Aurora Fjord — each with its own palette, depth, decor and
  species pool, unlocked as your angler level rises.
- **36 original species** across 6 rarity tiers (Common → Mythic), each with
  a behaviour that changes the fight: cruisers, darters, deep lurkers,
  surface jumpers, tireless bulldogs and weaving dancers.
- **Time and weather matter**: dawn/dusk/night, rain, lantern fog, trade
  wind, thunderstorms and aurora nights all shift bite rate and rarity.
- **A real economy**: every catch is weighed, priced and counted; the log
  book's day ledger shows exactly what the day was worth, and the dockside
  shop sells rods, baits and tackle that genuinely change cast and fight.
- **Procedural everything**: fish portraits, splashes, particles and the
  whole soundscape (cast whoosh, bite alarm, reel clicks, rarity chimes,
  harbour waves) are drawn and synthesized in code. No assets, no network.

## Screenshots

| | |
| --- | --- |
| ![Cover: a Legendary Golden Arowtail thrashing at the surface on a taut line, surge telegraph up](screenshots/1-cover.jpg) | ![Reel: a Void Angler running deep in the Moonlit Deep, tension in the red](screenshots/2-reel.jpg) |
| ![Log book: 24 of 36 species with the day ledger — catches, coins, weight, best fish](screenshots/3-log.jpg) | ![Dockside shop: 8 rods with cast/reel/line stats over the Aurora Fjord](screenshots/4-shop.jpg) |

Every screenshot is a real render of the game's own code, taken from the
deterministic `?shot=cover|reel|log|shop` scenes in
`game/src/screenshot-scenes.js` — the same states a player reaches by
fishing, not mock-ups.

## Run it

```sh
node serve.ts          # http://localhost:8080 — then cast away
```

Or open `game/index.html` through any static file server. The game plays
offline from its own files and saves progress in `localStorage`.

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

| File | Job |
| --- | --- |
| `game/src/species-catalog.js` | 36 species, rarities, fight behaviours |
| `game/src/fishing-spots.js` | 6 spots, 6 weathers, the shape of a day |
| `game/src/gear-and-quests.js` | 8 rods, 8 baits, 6 tackle, 12 quests |
| `game/src/game-state.js` | Purse, log book, day tally, quests, save |
| `game/src/fish-behavior.js` | Ambient school, bite selection, catch rolls |
| `game/src/cast-and-reel.js` | Casting, bite timing, the tension fight |
| `game/src/render-scene.js` | Sky, water, dock, angler, rod and line |
| `game/src/render-fish.js` | Procedural species portraits |
| `game/src/render-hud.js` | HUD, fight bars, log/shop/quest panels |
| `game/src/particles.js` | Splashes, bubbles, confetti, rain |
| `game/src/procedural-audio.js` | Synthesized sound, no audio files |
| `game/src/input-controls.js` | Keyboard + mouse |
| `game/src/screenshot-scenes.js` | Deterministic `?shot=` scenes |
| `game/src/main.js` | Boot, loop, player actions |

MIT licensed — see `LICENSE`.
