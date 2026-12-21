# WINGWALKER — Sinta repairs the plane standing on the wing, and every step she takes rolls you toward her · 36 sorties × 12 faults × 4 weathers × 3 airframes = 5,184 flights

[![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Rahullpc/best-flight-game-20261220/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Rahullpc/best-flight-game-20261220/reward.svg)](https://make.fun)

A dawn flight game over an archipelago, built for
[make.fun](https://make.fun) — bounty page:
https://make.fun/bounty/best-flight-game-20261220-1200

Your mechanic **Sinta** does not ride in the plane. She **stands on
the wing**, wrench in hand, and her station on that wing **is** the
centre of gravity: walk her out to the right tip and the plane
rolls right, hard, whether you like it or not. Faults strike in
flight — a slack aileron cable, a torn wing fabric, a weeping oil
line — each one sparking at its own station on the wing and each
one hurting the plane (power capped, roll pull, drag, shake, fuel
leak, earlier stall) until Sinta walks out to it and repairs it
standing there, while her weight rolls you toward the fault the
whole way. You fly. She fixes. Neither of you can do the other's
job.

## The scale, all of it real in the data and rules

- **36 sorties** between **18 named island strips** (canal town,
  lighthouse, volcano, rice terraces, mangrove, salt pans, chalk
  hill, crater lake, clove grove, floating market, bell tower,
  swift cliff, turtle island, fishing village, pine forest, river
  delta, cloud peak), each with a deterministic fault schedule.
- **12 faults** across 6 systems (engine, fuel, controls,
  propeller, wing, instruments), each with a station on the wing,
  a repair time, and a live effect until fixed.
- **4 weathers** (Fajar calm, Kemarau thermals, Peralihan squalls,
  Hujan storm) scaling gusts, the **12 named wind fields**, and how
  often faults strike.
- **3 airframes** (Gazette Biplane, Kestrel Racer, Mule Freighter)
  with different CG gain, grip, cruise and stall — the Kestrel
  rolls twice as hard under her weight as the Mule.
- 36 × 12 × 4 × 3 = **5,184 flights**, every combination flyable.
- **144 gold rings**, 4 per sortie, paying **double while Sinta is
  out on the wing** (a wing ring) plus a balance bonus for
  threading one with the CG beam level.
- **8 rival crews** with a par score on every sortie, and **60
  workshop stamps** for repairs, tip-walking, storm fixes and
  silk landings.
- **3 modes**: Sortie Run (the 36 in order), Free Sky (pick any
  sortie on the chart), Storm Crossing (Hujan weather forced).

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and
visit `/game/`). No network, no assets — everything is drawn and
sounded by code.

- `A`/`D` or `←`/`→` bank (counter-bank against her weight) ·
  `W`/`S` or `↑`/`↓` pitch (climb trades speed; too slow, or too
  much CG pull, and you stall) · mouse steers
- `Q`/`E` (or `J`/`L`) walk Sinta left/right along the wing —
  stand her at the sparking fault and hold still to repair
- `Shift` boost · `Space` flare on landing · `C` chase/cockpit
  camera · `M` sortie chart · `Z` cycle airframe · `P` pause

Watch the **CG beam**: it tilts with her station, fault stations
burn on it, and the grip bar underneath drains in gusts, bank and
shake — empty grip and she slides inboard and catches the strut,
losing time and points. Centre her before touchdown or the
landing rolls hard. Progress, stamps and best scores save in
`localStorage`.

## Art direction

Warm Editorial: cream paper, big serif, terracotta, a magazine
masthead ("The Workshop Gazette"), editorial panels and hairline
rules — a printed gazette that happens to fly, not a neon HUD.

## Source layout

- `game/src/data.js` — the 18 strips, 36 sorties, 12 faults,
  4 weathers, 3 airframes, 144 rings, 12 winds, 8 rival crews,
  60 stamps (every title number lives here as data)
- `game/src/sim.js` — flight physics (throttle/bank/pitch/stall/
  wind), the wingwalker CG model, grip, fault effects and repair,
  wing-ring scoring, landing grades; pure logic, headless-testable
- `game/src/render.js` — chase/cockpit cameras, Sinta on the wing,
  fault sparks, rings, archipelago, chart, storm
- `game/src/instruments.js` — lit gauges, CG beam, editorial HUD
- `game/src/audio.js` — procedural WebAudio engine, wind, chimes
- `game/src/main.js` — screens, input, save, shot states
- `main.ts` — hands the entry in: copies `game/` + `screenshots/`
  to `/output` and writes `dossier.json` (Node 22, stdlib only)
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

MIT licensed. Screenshots in `screenshots/` are real renders of the
game's own code (`?shot=cover|cockpit|map|storm`).
