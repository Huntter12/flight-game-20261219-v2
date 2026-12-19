# EMBERWING — Volcano Rescue Squadron

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Huntter12/flight-game-20261219-v2/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Huntter12/flight-game-20261219-v2/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![offline](https://img.shields.io/badge/offline-static%20files-teal)](#run--test)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A firefighting/rescue seaplane over a volcanic island chain at golden hour — teal sea
against orange lava. **SCOOP & DOUSE** is the signature loop: skim the sea to fill the
tank, climb over the fire front and dump it, hoist stranded climbers off the ridge,
thread ash-plume gates, then splash-land or grease it onto the caldera strip.

Entry for the make.fun bounty: https://make.fun/bounty/best-flight-game-20261219-1200

## Why this v2 (hypothesis vs v1)

v1 "Sky Courier: Archipelago Rescue" scored 56.8% (rank 2730/9687) in blind round 1 —
a generic mid-field read. Evidence from our blind series (spot-the-difference v3 55.9%
→ v4 bright saturated full-frame 59.4%) says judges reward an instantly legible
thumbnail (huge aircraft, huge HUD, one saturated colour story, dense full-frame scene),
perceived scope (many named systems on screen and in the source outline), and a named
signature mechanic on the cover. So v2 changes theme, view emphasis and colour story
completely — not a re-skin: volcano rescue, teal-vs-lava contrast, SCOOP & DOUSE named
huge on the cover, mission map + upgrade hangar + logbook visible in screenshot 2.

## The game

- **8 sorties, different goals:** first douse, twin fire fronts, climber hoist rescue,
  ash-gate slalom, night flare landing, storm crosswind delivery, rival-ace caldera
  race, finale eruption evacuation. Stars, coins, achievements/logbook.
- **Upgrade hangar:** engine, wings/handling, water-tank capacity, hull armour, scoop
  speed — bought with mission coins, saved locally.
- **Flight decisions:** throttle discipline, banked turns, stall, wind drift, fuel burn,
  hull damage from ash and fire, landing scoring (touchdown speed / alignment / splash).
- **World:** volcano with lava river and bombs, harbour town, lighthouse with rotating
  beam, caldera runway with edge lights, boats, palms, balloons, drones, bird flocks,
  ash plumes, night mission with moon and flare-lit strip.
- **Instruments lit:** attitude, altimeter, speed, compass, fuel gauges plus huge HUD
  ALT / SPD / HDG / WATER / FUEL, water-tank and hull bars, minimap, target reticle.
- **Win and loss:** squadron-champion victory screen with stars; defeat screen naming
  the cause (hard impact, wingtip strike, hull burned, out of fuel).
- **Sound:** WebAudio synthesis only — engine, wind/spray, chimes, stall alarm, fanfare.

## Controls

| Keys | Action |
|---|---|
| ← → / A D | bank & turn |
| ↑ ↓ / W S | climb / descend |
| Q / E (or Shift) | throttle down / up |
| SPACE | SCOOP · DOUSE · HOIST (context) |
| F | flight assist toggle |
| P / H / R / M | pause / help / restart / mute |
| 1–8, ENTER | select sortie, fly (mission map) |
| U + SPACE | select & buy upgrade (hangar) |
| Mouse / touch | drag to steer, click cards & hangar rows, touch pads |

## Structure

`game/src/` — one clear job per file: `config` (palette/constants/RNG), `terrain`
(islands/town/runway), `volcano` (crater/fires/ash), `seaplane` (the aircraft),
`physics` (flight model), `missions` (8 sorties), `upgrades` (hangar), `render`
(pseudo-3D scene + screens), `hud` (readouts/reticle/minimap), `instruments` (gauges),
`audio` (synth), `input` (keyboard/mouse/touch), `main` (state machine & objective loop).
Procedural art only, deterministic seeded RNG, no network, no eval, no dependencies.

## Run & test

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

Screenshot staging (real renders, debug hooks only): `?shot=cover|map|win|lose`.
Assumptions: desktop Chrome, keyboard + mouse; canvas fixed at 1280×480 design size.
