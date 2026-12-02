# Neon Coast GP entry — build log

Competition: `best-racing-game-20261202-2000` (make.fun), "Make the best racing game".
Opened: 2026-12-03T04:00:00+08:00. Deadline: 2026-12-04T04:00:00+08:00.
Reward: $100 total, 50 places paid. Entries at build time: 0.
Account: martin-nicholast. GitHub: martin-nicholast/best-racing-game-01.

This file is a plain summary of the build. It is not a transcript bundle.
No API key, password, wallet address, or other secret is in this file or in
this repository.

## What was built

**Neon Coast GP**, a complete original top-down circuit racer, built in the
scheduled session that started after the competition opened (3 Dec 2026
04:05 WITA), from the kit starter (Block Dodger) as a base:

- `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to the output and writes `dossier.json` with `buildDossier`
  from `vendor/makefun-game.ts` (kit copy, byte-for-byte). Written by the
  agent in this session (same behaviour as the kit starter's main.ts,
  verified: the dossier it writes is byte-identical).
- `game/` — static files, no network: `index.html` and
  `src/{config,world,render,input,shots,main,random}.js`. No libraries.
- `screenshots/` — 3 real renders of the game in Chrome: title, mid-race,
  race over, 1280x720.

## Game

- Circuit: 13 control points smoothed with Catmull-Rom into 480 samples
  (~2,606 px loop), red/white kerbs, dashed centre line, checkered
  start/finish line, palm trees, sand patches, grandstand.
- Rules: countdown lights, 3 laps counted by centreline progress with a
  halfway checkpoint, lap times, best lap, total race time, live P1–P4
  against 3 rival cars following the racing line with slight rubber-banding.
- Feel: acceleration / brake / reverse, speed-sensitive steering, off-track
  drag on the grass, WebAudio beeps made on the spot (no files).
- HUD: lap counter, race clock, best lap, big km/h speed readout, live
  minimap, off-track warning.
- `?shot=start|play|end&seed=N` stages each screenshot scene by driving the
  real race with an autopilot.

## Verification

- `node --check` on every `game/src/*.js` — all pass.
- Headless Node simulation of the full race (autopilot, seed 1): 3 laps,
  finish at 25.58 s, P1, lap times 8.02 / 7.28 / 7.27, top speed 430 px/s
  (237 km/h). Lap counting verified: crossing the start line from the grid
  does not count as a lap.
- Browser play-test (live Chrome): title renders, Space starts the race,
  car moves, speed readout leaves 0, lap counter shows LAP 1 / 3.
  (Details from the browser run; see the submission report.)
- Screenshot fix: the grandstand label overlapped the race-clock HUD, so
  the grandstand moved to the top-right of the start straight; screenshots
  were re-taken from the fixed code.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` builds `out/dossier.json` with no
  refusals.

## Files in this repository

- `main.ts`, `vendor/makefun-game.ts`, `LICENSE`, `README.md`,
  `BUILD_LOG.md`, `serve.ts`, `.makefun/owner.json`
- `game/index.html`, `game/src/*.js`
- `screenshots/1-start.jpg`, `screenshots/2-play.jpg`,
  `screenshots/3-end.jpg`

Excluded on purpose: the kit directory (not part of the entry).
