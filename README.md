# ECHO FLOCK — your 24 cranes fly the exact line you flew three seconds ago, so thread every ring twice: once for you, once for them · 36 routes, 144 rings, 12 winds, 60 feathers

[![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Rahullpc/best-flight-game-20261220/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Rahullpc/best-flight-game-20261220/reward.svg)](https://make.fun)

A dawn flight game over an archipelago, built for
[make.fun](https://make.fun). You lead **24 named cranes** in a V — but
they do not follow you. They fly **the exact line you flew three seconds
ago**, strung along a golden ribbon of remembered flight, each bird at
its own delay of 2.4–3.6 seconds. Every one of the **144 gold rings** is
scored **twice**: once when the pilot threads it (the ring half-lights,
waiting), and once when the flock centroid threads it. A banked turn
that saves you can drag the tail of the V wide of the ring; the **12
named wind fields** bend the ribbon sideways while you watch, harder
the older the remembered point is. Fly the line your flock can fly, not
the line you can.

## The scale, all of it real in the data and rules

- **24 cranes**, each named (Sinta leads the left wing, Hendra closes
  the right), each with its own delay, flap phase and courage.
- **18 roost islands**, each named and recognisable — canal town,
  lighthouse, volcano, rice terraces, mangrove, salt pans, chalk hill,
  crater lake, clove grove, floating market, bell tower, swift cliff,
  turtle island, fishing village, pine forest, river delta, cloud peak
  — each with a grass roost strip and a windsock.
- **36 migration routes** (every island to its two nearest neighbours),
  with season and a fading-light deadline.
- **144 rings**, 4 per route, each scored pilot + flock; a half-lit ring
  is a promise your flock still has to keep.
- **12 wind fields**, named, pushing the plane and shoving the ribbon.
- **60 feathers**, named honours for ring doubles, a whole flock home,
  silk landings, storm crossings and more.
- **3 modes**: Migration (the 36 routes in order), Free Sky (pick any
  route on the chart), Storm Crossing (winds doubled, delay stretched,
  rain on the glass).

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
`/game/`). No network, no assets — everything is drawn and sounded by
code.

- `A`/`D` or `←`/`→` bank · `W`/`S` or `↑`/`↓` pitch (climb trades
  speed; too slow and you stall) · mouse steers
- `Q`/`E` flock delay dial — short delay keeps the V tight on your
  mistakes, long delay lets the wind bend the ribbon further
- `Shift` boost · `Space` flare on landing · `C` chase/cockpit camera
- `M` migration chart · `P` pause · `Enter` fly

Lit instruments throughout: altimeter, airspeed, compass, variometer,
slip/bank and a flock gauge counting cranes on line. Land gently on the
destination roost strip — the flock lands on your line too, so a steep
approach makes the tail overshoot. Progress, feathers and best scores
save in `localStorage`.

## Art direction

Warm Editorial: cream paper, big serif, terracotta, a magazine masthead
("The Migration Gazette"), editorial panels and hairline rules — a
printed gazette that happens to fly, not a neon HUD.

## Source layout

- `game/src/data.js` — the 24 cranes, 18 islands, 36 routes, 144 rings,
  12 winds, 60 feathers (every title number lives here as data)
- `game/src/sim.js` — flight physics (throttle/bank/pitch/stall/wind),
  the delayed-path flock, double ring scoring, landing grades; pure
  logic, headless-testable
- `game/src/render.js` — chase/cockpit cameras, ribbon, cranes, rings,
  archipelago, chart, storm
- `game/src/instruments.js` — lit gauges and editorial HUD panels
- `game/src/audio.js` — procedural WebAudio engine, wind, crane calls
- `game/src/main.js` — screens, input, save, shot states
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, standard library only)
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

MIT licensed. Screenshots in `screenshots/` are real renders of the
game's own code (`?shot=cover|cockpit|map|storm`).
