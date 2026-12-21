// WINGWALKER — world data. Every number in the title lives here as
// real data the rules read: 36 sorties, 12 faults, 4 weathers,
// 3 airframes (36 x 12 x 4 x 3 = 5,184 flights), 18 named island
// strips, 144 rings, 12 named wind fields, 60 workshop stamps,
// 8 rival crews. One mechanic, Sinta, walks the wing.

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 18 island strips. x/z in metres on a 26 km chart, alt = strip
// height. kind drives the recognisable terrain the renderer draws.
export const ISLANDS = [
  { name: 'KOTA KANAL', kind: 'canal', x: 0, z: 0, r: 1500, alt: 24, hue: 96 },
  { name: 'MERCUSUAR TIMUR', kind: 'lighthouse', x: 5200, z: 3400, r: 1100, alt: 58, hue: 95 },
  { name: 'GUNUNG API SENJA', kind: 'volcano', x: -4600, z: 4200, r: 1900, alt: 210, hue: 18 },
  { name: 'TERASERING PADI', kind: 'terraces', x: 2400, z: -3800, r: 1600, alt: 88, hue: 110 },
  { name: 'HUTAN BAKAU', kind: 'mangrove', x: -3800, z: -2600, r: 1400, alt: 12, hue: 140 },
  { name: 'PELABUHAN GARAM', kind: 'salt', x: 7600, z: -1200, r: 1200, alt: 18, hue: 48 },
  { name: 'BUKIT KAPUR', kind: 'chalk', x: -7200, z: 900, r: 1300, alt: 130, hue: 60 },
  { name: 'DANAU KAWAH', kind: 'crater', x: 900, z: 6800, r: 1500, alt: 260, hue: 170 },
  { name: 'KEBUN CENGKEH', kind: 'clove', x: 6800, z: 6200, r: 1350, alt: 96, hue: 84 },
  { name: 'PASAR APUNG', kind: 'market', x: -1600, z: -6400, r: 1250, alt: 10, hue: 30 },
  { name: 'MENARA LONCENG', kind: 'bell', x: 4200, z: 9800, r: 1050, alt: 74, hue: 36 },
  { name: 'TEBING WALET', kind: 'cliff', x: -8200, z: 5600, r: 1150, alt: 168, hue: 86 },
  { name: 'SAWAH BERTINGKAT', kind: 'terraces', x: 9800, z: 2600, r: 1450, alt: 66, hue: 118 },
  { name: 'PULAU PENYU', kind: 'turtle', x: -9800, z: -4200, r: 1200, alt: 22, hue: 150 },
  { name: 'KAMPUNG NELAYAN', kind: 'fishing', x: 1800, z: -9800, r: 1150, alt: 16, hue: 24 },
  { name: 'HUTAN PINUS', kind: 'pine', x: -5200, z: 10200, r: 1550, alt: 190, hue: 128 },
  { name: 'MUARA SUNGAI', kind: 'delta', x: 10400, z: -5600, r: 1400, alt: 14, hue: 100 },
  { name: 'PUNCAK AWAN', kind: 'peak', x: -2400, z: 13800, r: 1650, alt: 340, hue: 210 },
];

// The crew. Sinta walks the wing; you fly. Her weight is the game:
// wherever she stands, the centre of gravity stands with her.
export const CREW = {
  walker: { name: 'Sinta', role: 'mechanic', massKg: 58 },
  pilot: { name: 'Rama', role: 'pilot' },
};

// 12 faults across 6 systems. station = where on the wing Sinta must
// stand to fix it (-1 left tip .. +1 right tip, 0 = fuselage).
// effect is live until repaired: power (throttle ceiling), roll
// (constant bank pull), drag (knots), shake (grip drain), leak
// (fuel burn multiplier), stall (extra stall knots).
export const FAULTS = [
  { id: 'magneto', name: 'Magneto misfire', system: 'engine', station: 0.08, repairSec: 6, effect: { power: 0.62 }, blurb: 'engine coughs, power capped' },
  { id: 'carb-ice', name: 'Carburettor ice', system: 'engine', station: -0.1, repairSec: 5, effect: { power: 0.74, shake: 0.4 }, blurb: 'power fades, airframe shivers' },
  { id: 'oil-line', name: 'Oil line weeping', system: 'engine', station: 0.18, repairSec: 7, effect: { leak: 2.2 }, blurb: 'fuel clock runs twice as fast' },
  { id: 'fuel-feed', name: 'Fuel feed blocked', system: 'fuel', station: -0.22, repairSec: 6, effect: { power: 0.8, leak: 1.5 }, blurb: 'starved engine, leaking line' },
  { id: 'aileron-r', name: 'Right aileron cable slack', system: 'controls', station: 0.82, repairSec: 8, effect: { roll: 0.34 }, blurb: 'she rolls right on her own' },
  { id: 'aileron-l', name: 'Left aileron cable slack', system: 'controls', station: -0.82, repairSec: 8, effect: { roll: -0.34 }, blurb: 'she rolls left on her own' },
  { id: 'rudder', name: 'Rudder hinge stiff', system: 'controls', station: 0.3, repairSec: 5, effect: { roll: 0.16, drag: 4 }, blurb: 'yaw drag, gentle pull' },
  { id: 'prop-nick', name: 'Propeller nick', system: 'propeller', station: 0.02, repairSec: 9, effect: { shake: 1.0, drag: 5 }, blurb: 'violent shake, Sinta can barely hold' },
  { id: 'fabric-r', name: 'Fabric tear, right wing', system: 'wing', station: 0.58, repairSec: 7, effect: { roll: 0.22, stall: 6 }, blurb: 'lift spills off the right wing' },
  { id: 'fabric-l', name: 'Fabric tear, left wing', system: 'wing', station: -0.58, repairSec: 7, effect: { roll: -0.22, stall: 6 }, blurb: 'lift spills off the left wing' },
  { id: 'strut', name: 'Loose interplane strut', system: 'wing', station: 0.44, repairSec: 6, effect: { shake: 0.6, stall: 4 }, blurb: 'wing flexes, stall comes sooner' },
  { id: 'compass', name: 'Compass swinging wild', system: 'instruments', station: -0.34, repairSec: 4, effect: { drag: 2 }, blurb: 'trust the sun, not the card' },
];

// 3 airframes. cgGain = how hard Sinta's weight rolls the plane;
// grip = how well she holds on; cruise/stall in knots.
export const AIRFRAMES = [
  { id: 'gazette', name: 'Gazette Biplane', cgGain: 0.55, grip: 1.0, cruiseKt: 92, stallKt: 52, blurb: 'the newspaper plane, honest and slow' },
  { id: 'kestrel', name: 'Kestrel Racer', cgGain: 0.78, grip: 0.82, cruiseKt: 112, stallKt: 61, blurb: 'fast, twitchy, Sinta slides sooner' },
  { id: 'mule', name: 'Mule Freighter', cgGain: 0.38, grip: 1.25, cruiseKt: 78, stallKt: 46, blurb: 'heavy and forgiving, barely notices her' },
];

// 4 weathers. gust = grip-shaking turbulence, windMul scales the
// 12 wind fields, faultMul = how often faults strike.
export const WEATHERS = [
  { id: 'fajar', name: 'Fajar calm', gust: 0.15, windMul: 0.7, faultMul: 0.8 },
  { id: 'kemarau', name: 'Kemarau thermals', gust: 0.45, windMul: 1.0, faultMul: 1.0 },
  { id: 'peralihan', name: 'Peralihan squalls', gust: 0.7, windMul: 1.3, faultMul: 1.15 },
  { id: 'hujan', name: 'Hujan storm', gust: 1.0, windMul: 1.9, faultMul: 1.35 },
];

// 12 named wind fields. dir = where the wind blows TOWARD.
export const WINDS = [
  { name: 'Angin Kanal', x: 2600, z: 1700, r: 3200, dir: 0.7, speed: 6 },
  { name: 'Laut Timur', x: 7000, z: 4000, r: 3600, dir: 2.6, speed: 9 },
  { name: 'Lembah Api', x: -4200, z: 4600, r: 3000, dir: -0.4, speed: 8 },
  { name: 'Selatan Padi', x: 2000, z: -4200, r: 3300, dir: 1.5, speed: 5 },
  { name: 'Bakau Diam', x: -4000, z: -3000, r: 2800, dir: 0.2, speed: 4 },
  { name: 'Garam Kering', x: 8200, z: -1600, r: 3100, dir: 3.0, speed: 10 },
  { name: 'Kapur Barat', x: -7600, z: 1400, r: 3200, dir: 0.1, speed: 7 },
  { name: 'Kawah Naik', x: 1200, z: 7200, r: 2900, dir: -1.2, speed: 6 },
  { name: 'Cengkeh Manis', x: 7200, z: 6600, r: 3000, dir: 2.2, speed: 6 },
  { name: 'Pasang Pasar', x: -1800, z: -6800, r: 3000, dir: 1.1, speed: 5 },
  { name: 'Walet Tinggi', x: -8600, z: 6000, r: 3400, dir: -0.8, speed: 11 },
  { name: 'Puncak Beku', x: -2600, z: 14200, r: 3800, dir: 2.9, speed: 12 },
];

// 36 sorties: every island flies to its two nearest neighbours
// (18 x 2 = 36). Each sortie carries a deterministic fault schedule
// drawn from the 12 faults, a weather, and 4 gold rings (144 total)
// that pay double while Sinta is out on the wing — a wing ring.
function buildRoutes() {
  const routes = [];
  ISLANDS.forEach((from, i) => {
    const near = ISLANDS.map((to, j) => ({ j, d: Math.hypot(to.x - from.x, to.z - from.z) }))
      .filter((o) => o.j !== i).sort((a, b) => a.d - b.d).slice(0, 2);
    for (const { j, d } of near) {
      const to = ISLANDS[j];
      const id = routes.length;
      const rand = rng(9100 + id * 137);
      const bend = ((id * 53) % 7 - 3) * 260;
      const mx = (from.x + to.x) / 2, mz = (from.z + to.z) / 2;
      const dx = to.x - from.x, dz = to.z - from.z;
      const len = Math.hypot(dx, dz) || 1;
      const px = -dz / len, pz = dx / len;
      const rings = [0.22, 0.42, 0.62, 0.82].map((t, k) => {
        const arc = Math.sin(t * Math.PI) * bend;
        return {
          route: id, index: k,
          x: from.x + dx * t + px * arc,
          z: from.z + dz * t + pz * arc,
          alt: 340 + Math.sin(t * Math.PI) * 300 + ((id * 31 + k * 47) % 120),
          r: 95,
        };
      });
      const strikes = 3 + Math.floor(rand() * 3);
      const schedule = [];
      let at = 12 + rand() * 8;
      for (let s = 0; s < strikes; s++) {
        schedule.push({ at: Math.round(at), fault: Math.floor(rand() * FAULTS.length) });
        at += 22 + rand() * 16;
      }
      routes.push({
        id, from: i, to: j, dist: Math.round(d),
        weather: id % 4,
        season: WEATHERS[id % 4].name,
        lightSec: Math.round(150 + d / 38),
        rings, schedule,
        midX: mx + px * bend, midZ: mz + pz * bend,
      });
    }
  });
  return routes;
}
export const ROUTES = buildRoutes();
export const ALL_RINGS = ROUTES.flatMap((r) => r.rings);

// 8 rival crews with a par score on every sortie.
export const RIVALS = [
  { crew: 'Dewi & Arjuna', plane: 'Kestrel', skill: 0.94 },
  { crew: 'Laras & Bima', plane: 'Gazette', skill: 0.88 },
  { crew: 'Intan & Galih', plane: 'Mule', skill: 0.82 },
  { crew: 'Ratri & Bagas', plane:  'Kestrel', skill: 0.9 },
  { crew: 'Wulan & Eko', plane: 'Gazette', skill: 0.79 },
  { crew: 'Ayu & Dimas', plane: 'Mule', skill: 0.85 },
  { crew: 'Rina & Fajar', plane: 'Kestrel', skill: 0.92 },
  { crew: 'Tari & Agus', plane: 'Gazette', skill: 0.76 },
];
export function rivalPar(routeId, rivalIdx) {
  const rand = rng(4000 + routeId * 61 + rivalIdx * 17);
  return Math.round((620 + rand() * 520) * RIVALS[rivalIdx].skill);
}

// 60 workshop stamps: named honours, each with the rule that earns it.
const STAMP_KINDS = [
  ['Fixed in Flight', 'repair a fault before landing'],
  ['Wing Ring', 'thread a ring with Sinta out on the wing'],
  ['Balanced Ring', 'thread a ring with the CG beam level'],
  ['Tip Walker', 'stand beyond 0.8 on either wing and live'],
  ['Never Slipped', 'finish a sortie without Sinta sliding'],
  ['Silk Landing', 'a GREASED landing, Sinta centred'],
  ['Storm Repair', 'repair a fault in Hujan weather'],
  ['Three Faults Down', 'repair three faults in one sortie'],
  ['Counter-Bank', 'hold level flight against full CG pull'],
  ['Fast Hands', 'repair a fault within 20 s of it striking'],
  ['Long Haul', 'finish a sortie over 6 km'],
  ['Beat the Par', 'outscore the best rival crew par'],
];
export const STAMPS = Array.from({ length: 60 }, (_, i) => {
  const [kind, rule] = STAMP_KINDS[i % STAMP_KINDS.length];
  const tier = Math.floor(i / STAMP_KINDS.length) + 1;
  return { id: i, name: `${kind} ${['I', 'II', 'III', 'IV', 'V'][tier - 1]}`, rule, tier };
});

export const MODES = [
  { id: 'migration', name: 'Sortie Run', blurb: 'Fly the 36 sorties in order, dawn to dusk.' },
  { id: 'free', name: 'Free Sky', blurb: 'Pick any sortie on the chart and fly it.' },
  { id: 'storm', name: 'Storm Crossing', blurb: 'Hujan weather forced, faults strike oftener.' },
];

export const SCALE = {
  sorties: ROUTES.length, faults: FAULTS.length, weathers: WEATHERS.length,
  airframes: AIRFRAMES.length,
  flights: ROUTES.length * FAULTS.length * WEATHERS.length * AIRFRAMES.length,
  islands: ISLANDS.length, rings: ALL_RINGS.length,
  winds: WINDS.length, stamps: STAMPS.length, rivals: RIVALS.length,
};
