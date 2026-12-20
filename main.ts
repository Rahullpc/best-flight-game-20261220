// ECHO FLOCK — your 24 cranes fly the exact line you flew three seconds
// ago, so thread every ring twice: once for you, once for them ·
// 36 routes, 144 rings, 12 winds, 60 feathers
//
// A dawn flight game over an archipelago of 18 named roost islands.
// The biplane records its own line into a ribbon of light; 24 named
// cranes in a V fly that line at delays of 2.4–3.6 seconds (a Q/E dial
// stretches or tightens it), and the 12 named wind fields bend the
// remembered line sideways while they watch. Every one of the 144 gold
// rings is scored twice — pilot first (the ring half-lights), then the
// flock centroid — so a turn that saves the pilot can still drag the
// tail of the V wide. 36 migration routes, 60 named feathers, three
// modes (Migration, Free Sky, Storm Crossing), lit instruments
// (altimeter, airspeed, compass, variometer, slip, flock gauge),
// keyboard + mouse, procedural WebAudio, localStorage save, zero image
// or audio assets, no network requests. Warm Editorial art direction:
// cream paper, big serif, terracotta.
//
// This program hands the entry in: it copies game/ and screenshots/
// beside this file to /output (or $MAKEFUN_OUTPUT_DIR) and writes
// dossier.json with the vendored make.fun library, verifying first that
// every screenshot named in shots.json exists. Node 22, stdlib only.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const TITLE = 'ECHO FLOCK — your 24 cranes fly the exact line you flew three seconds ago, so thread every ring twice: once for you, once for them · 36 routes, 144 rings, 12 winds, 60 feathers';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Refuse to hand in an entry whose declared renders are missing.
interface Shot { file: string; url: string }
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8')) as Shot[];
for (const shot of shots) {
  if (!existsSync(join(here, 'screenshots', shot.file))) {
    console.error(`missing screenshot ${shot.file} (state ${shot.url}) — render it before handing in`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps: 4 screenshots, each at most 256 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`${TITLE}\ndossier: ${Buffer.byteLength(dossier)} bytes, ${shots.length} screenshots, game/ copied to ${out}`);
} catch (err) {
  if (err instanceof DossierError) console.error(`dossier refused: ${err.message}`);
  else throw err;
  process.exitCode = 1;
}
