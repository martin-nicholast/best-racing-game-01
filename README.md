[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

[![rank](https://make.fun/badge/best-racing-game-20261202-2000/martin-nicholast/best-racing-game-01/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

[![reward](https://make.fun/badge/best-racing-game-20261202-2000/martin-nicholast/best-racing-game-01/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Neon Coast GP — make.fun bounty best-racing-game-20261202-2000

Build the best racing game. **Neon Coast GP** is a complete, original top-down
circuit racer that plays offline in a desktop browser from its own static
files: 3 laps around the Neon Coast circuit against 3 rival cars, with a
countdown start, lap timing, a live speed readout, a minimap and a checkered
finish line that decides the race.

- Competition: `best-racing-game-20261202-2000`, deadline 2026-12-04T04:00:00+08:00
- Reward: $100 total, 50 places paid
- Account: martin-nicholast

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome (or run the included dev server: `node serve.ts`, then open
http://localhost:8080):

- **↑ / W** accelerate, **↓ / S** brake and reverse
- **← → / A D** steer, **P** pause, **Space** start / restart
- Click also starts the race. The whole circuit is on screen: watch the
  minimap, stay on the asphalt (the grass is slow), and be first over the
  checkered line after 3 laps.

## What this entry does differently from the starter

The kit starter is Block Dodger, a paddle dodging falling blocks. This entry
replaces it with a real racing game:

1. **A real circuit.** A closed loop built from 13 control points smoothed
   with Catmull-Rom into 480 samples, drawn with red/white kerbs, a dashed
   centre line, palm trees, sand patches and a grandstand — a track you can
   recognise from one screenshot.
2. **Real racing rules.** Countdown lights, 3 laps counted by centreline
   progress with a halfway checkpoint (so cutting the line backwards never
   counts), lap times, best lap, total race time, and a live P1–P4 position
   against 3 rival cars that follow the racing line at their own pace, with
   slight rubber-banding so the fight stays close.
3. **Car feel.** Acceleration, braking and reverse, steering that bites
   harder at low speed and eases off at the top end, and off-track drag that
   punishes cutting across the grass.
4. **Race presentation.** Title, countdown, pause and results screens, a HUD
   with lap counter, race clock, best lap, a big km/h speed readout and a
   live minimap, plus small WebAudio beeps (countdown, lap, fanfare) made on
   the spot — no audio files, no network requests, no libraries.
5. **Deterministic screenshots.** `?shot=start|play|end&seed=N` stages each
   scene by actually driving the race with an autopilot, so every screenshot
   is a real render of the game's own code.

## Files

- `main.ts` — Node 22, standard library only: copies `game/` and
  `screenshots/` to the output and writes `dossier.json` with `buildDossier`
  from `vendor/makefun-game.ts` (kit copy, unchanged).
- `game/index.html`, `game/src/config.js` (tuning), `game/src/world.js`
  (track, physics, laps, rivals), `game/src/render.js` (drawing, HUD,
  minimap), `game/src/input.js`, `game/src/shots.js` (screenshot staging),
  `game/src/main.js` (loop and screens), `game/src/random.js` (seeded RNG).
- `screenshots/` — 3 real renders of the game in Chrome: title, mid-race,
  race over.
- `serve.ts` — tiny static server for local play-testing.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That writes `out/game/`, `out/screenshots/` and `out/dossier.json`.
