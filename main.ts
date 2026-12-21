// WINGWALKER — Sinta repairs the plane standing on the wing, and every step she takes rolls you toward her · 36 sorties × 12 faults × 4 weathers × 3 airframes = 5,184 flights
//
// A dawn flight game over an archipelago of 18 named island strips.
// Sinta the mechanic stands on the wing: her station IS the centre
// of gravity, so every step she takes toward a fault rolls the
// plane toward her and the pilot must counter-bank. 12 faults
// strike on schedule across 6 systems and keep hurting the plane
// (power cap, roll pull, drag, shake, fuel leak, stall) until she
// walks out to the sparking station and repairs it standing there.
// Grip drains in gusts, bank and shake; rings pay double while she
// is out on the wing. 36 sorties x 12 faults x 4 weathers x 3
// airframes = 5,184 flights, 144 rings, 12 named winds, 60 workshop
// stamps, 8 rival crews, three modes, lit instruments (altimeter,
// airspeed, compass, variometer, slip, CG beam + grip), keyboard +
// mouse, procedural WebAudio, localStorage save, zero assets, no
// network. Warm Editorial art direction: cream paper, big serif,
// terracotta.
//
// This program hands the entry in: it copies game/ and screenshots/
// beside this file to /output (or $MAKEFUN_OUTPUT_DIR) and writes
// dossier.json with the vendored make.fun library, verifying first
// that every screenshot named in shots.json exists. Node 22,
// stdlib only.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const TITLE = 'WINGWALKER — Sinta repairs the plane standing on the wing, and every step she takes rolls you toward her · 36 sorties × 12 faults × 4 weathers × 3 airframes = 5,184 flights';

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
