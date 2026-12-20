// ECHO FLOCK — world data. Every number in the title lives here as real
// data the rules read: 24 named cranes, 18 named roost islands, 36
// migration routes, 144 rings (4 per route, each scored twice — pilot
// and flock), 12 named wind fields, 60 feathers.

// Deterministic PRNG so the archipelago is the same on every machine.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 18 roost islands. x/z in metres on a 26 km chart, alt = strip height.
// kind drives the recognisable terrain the renderer draws.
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

// 24 named cranes. wing -1 = left of the V, +1 = right; rank 1..12 is
// the step back along the wing. delayBase spreads 2.4s..3.6s so the
// tail of the V flies the oldest line of all.
const CRANE_NAMES = [
  'Sinta', 'Rama', 'Dewi', 'Arjuna', 'Laras', 'Bima', 'Sari', 'Galih',
  'Intan', 'Joko', 'Ratri', 'Bagas', 'Wulan', 'Eko', 'Ayu', 'Dimas',
  'Rina', 'Fajar', 'Tari', 'Agus', 'Maya', 'Rudi', 'Nia', 'Hendra',
];
export const CRANES = CRANE_NAMES.map((name, i) => {
  const wing = i % 2 === 0 ? -1 : 1;
  const rank = Math.floor(i / 2) + 1;
  return {
    name, wing, rank,
    delayBase: 2.4 + (rank - 1) * (1.2 / 11),
    flapPhase: (i * 0.618) % 1,
    courage: 0.75 + ((i * 37) % 10) / 40, // how tight it holds the line
  };
});

// 12 named wind fields. dir = where the wind blows TOWARD (radians,
// 0 = east, counter-clockwise), speed in m/s. They push the plane and,
// harder, shove the flock's remembered line sideways.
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

// 36 migration routes: every island flies to its two nearest neighbours
// (18 x 2 = 36 directed routes). Rings: exactly 4 per route = 144,
// strung along a gentle arc so the flock's delayed line must be planned,
// not just the plane's.
function buildRoutes() {
  const routes = [];
  ISLANDS.forEach((from, i) => {
    const near = ISLANDS.map((to, j) => ({ j, d: Math.hypot(to.x - from.x, to.z - from.z) }))
      .filter((o) => o.j !== i).sort((a, b) => a.d - b.d).slice(0, 2);
    for (const { j, d } of near) {
      const to = ISLANDS[j];
      const id = routes.length;
      const bend = ((id * 53) % 7 - 3) * 260; // arc offset, metres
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
          pilot: false, flock: false,
        };
      });
      routes.push({
        id, from: i, to: j, dist: Math.round(d),
        season: ['Fajar', 'Kemarau', 'Hujan', 'Peralihan'][id % 4],
        lightSec: Math.round(150 + d / 38),
        rings,
        midX: mx + px * bend, midZ: mz + pz * bend,
      });
    }
  });
  return routes;
}
export const ROUTES = buildRoutes();
export const ALL_RINGS = ROUTES.flatMap((r) => r.rings);

// 60 feathers: named honours, each with the rule that earns it.
const FEATHER_KINDS = [
  ['Ring Ganda', 'both pilot and flock through one ring'],
  ['Kawanan Utuh', 'finish a route 24/24 on line'],
  ['Mendarat Sutra', 'a GREASED roost landing'],
  ['Garis Lurus', 'a ring with zero ribbon bend'],
  ['Angin Dijinakkan', 'a flock ring inside a wind field'],
  ['Fajar Pertama', 'finish before half the light is gone'],
  ['Delay Panjang', 'a flock ring at delay 3.4s or more'],
  ['Delay Rapat', 'a flock ring at delay 2.6s or less'],
  ['Badai Dilewati', 'finish a Storm Crossing route'],
  ['Tanpa Stall', 'a whole route without a stall'],
  ['Dua Belas Sayap', 'both wings 12/12 on line at a ring'],
  ['Pulau Jauh', 'finish a route over 6 km'],
];
export const FEATHERS = Array.from({ length: 60 }, (_, i) => {
  const [kind, rule] = FEATHER_KINDS[i % FEATHER_KINDS.length];
  const tier = Math.floor(i / FEATHER_KINDS.length) + 1;
  return { id: i, name: `${kind} ${['I', 'II', 'III', 'IV', 'V'][tier - 1]}`, rule, tier };
});

export const MODES = [
  { id: 'migration', name: 'Migration', blurb: 'Fly the 36 routes in order, dawn to dusk.' },
  { id: 'free', name: 'Free Sky', blurb: 'Pick any route on the chart and fly it.' },
  { id: 'storm', name: 'Storm Crossing', blurb: 'Winds doubled, delay stretched, rain on the glass.' },
];

export const SCALE = {
  cranes: CRANES.length, islands: ISLANDS.length, routes: ROUTES.length,
  rings: ALL_RINGS.length, winds: WINDS.length, feathers: FEATHERS.length,
};
