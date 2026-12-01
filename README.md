# Sprout Rush — A Gardening Arcade

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Avapage/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Avapage/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sprout Rush** — a 2D top-down gardening arcade game. You are the gardener of a 20-bed
plot, with a watering can in hand and a 12-day season ahead of you. Plant tomatoes,
carrots, sunflowers and pumpkins, keep the beds watered so the crops grow, harvest
them the moment they ripen, and squash the aphids and slugs before they eat your
ripe crops — every eaten crop costs one of your three hearts.

Each season pays double for its favourite crop, and the season calendar on screen
shows which one it is, so the real choice is what to plant now versus what the
season rewards. Sunflowers call in bees that pay a bonus. Harvesting quickly in a
row builds a combo that multiplies the payout. Survive all 12 days — Spring,
Summer, Autumn, Winter — or lose all three hearts.

## Run it

```sh
python3 -m http.server -d game
# open http://localhost:8000 in desktop Chrome
```

No build step, no network: `game/` is plain static files.

## How to play

WASD / arrows — walk · Click a bed — plant / water / harvest · Space — use tool on the nearest bed
1–4 — pick a seed (tomato, carrot, sunflower, pumpkin) · P — pause · M — mute · R — restart after the end

- Crops only grow in wet soil. A dry bed stalls, then wilts, then withers.
- Ripe crops glow gold. Harvest them fast for a combo up to ×5.
- Aphids hunt ripe crops, slugs eat anything green. Walk over a pest or click it to squash it (+5 coins).
- Every morning brings a fresh seed delivery. The season's crop pays ×2.
- Lose a heart when a pest eats a ripe crop. Game over at zero hearts; finish day 12 to complete the season.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — every tuning number, crop and season
- `game/src/random.js` — seeded randomness
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio effects, no audio files
- `game/src/entities.js` — beds, crops, pests, bees, particles
- `game/src/seasons.js` — the season calendar and bonus crop
- `game/src/render.js` — all canvas drawing: garden, HUD, calendar, screens
- `game/src/shots.js` — deterministic `#shot=` scenes for screenshots
- `game/src/main.js` — state, game loop, interactions, day and season flow
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
