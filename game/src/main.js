// WINGWALKER — entry point. Screens: magazine-cover title, sortie
// chart (map), chase flight, cockpit, storm crossing. Keyboard + mouse,
// localStorage save (stamps, best scores, sortie progress), no network.
// Q/E walks Sinta along the wing; Z cycles the 3 airframes.
//
// Shot states for the dossier screenshots (?shot=cover|cockpit|map|storm)
// place the flight deterministically mid-action and pause it there.

import { ISLANDS, ROUTES, STAMPS, AIRFRAMES, RIVALS, rivalPar } from './data.js';
import { Flight } from './sim.js';
import { drawFlight, drawCockpit, drawMap, drawStorm, drawTitle, W, H } from './render.js';
import { Sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new Sound();

const save = loadSave();
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem('wingwalker') || '{}');
    return { stamps: new Set(s.stamps || []), best: s.best || {}, route: s.route || 0, airframe: s.airframe || 0 };
  } catch { return { stamps: new Set(), best: {}, route: 0, airframe: 0 }; }
}
function storeSave() {
  try {
    localStorage.setItem('wingwalker', JSON.stringify({
      stamps: [...save.stamps], best: save.best, route: save.route, airframe: save.airframe,
    }));
  } catch { /* private mode: play on without saving */ }
}

let screen = 'title';           // title | map | flight
let mode = 'migration';
let routeId = save.route % 36;
let flight = new Flight(routeId, mode, save.airframe);
let cockpit = false;
let paused = false;
const keys = new Set();
let mouseSteer = null;

function startRoute(id, m) {
  routeId = ((id % 36) + 36) % 36;
  mode = m;
  flight = new Flight(routeId, mode, save.airframe);
  cockpit = false; paused = false;
  screen = 'flight';
  sound.start();
}

function awardStamps(f) {
  const got = [];
  const give = (kindIdx) => {
    const stamp = STAMPS.find((x) => x.id % 12 === kindIdx && !save.stamps.has(x.id));
    if (stamp) { save.stamps.add(stamp.id); got.push(stamp.name); }
  };
  if (f.repaired >= 1) give(0);
  if (f.wingRings() >= 1) give(1);
  if (f.events.some((e) => e.type === 'ring' && e.balanced)) give(2);
  if (f.walker.tipTime > 0) give(3);
  if (f.landed && f.walker.slips === 0) give(4);
  if (f.landed && f.landed.grade === 'GREASED') give(5);
  if (f.weather.id === 'hujan' && f.repaired >= 1) give(6);
  if (f.repaired >= 3) give(7);
  if (f.counterBankTime > 3) give(8);
  if (f.events.some((e) => e.type === 'repaired' && e.fast)) give(9);
  if (f.landed && f.route.dist > 6000) give(10);
  const bestPar = Math.max(...RIVALS.map((_, i) => rivalPar(f.route.id, i)));
  if (f.landed && f.score > bestPar) give(11);
  return got;
}

let endNote = '';
function onFlightEnd() {
  const f = flight;
  const got = awardStamps(f);
  if (f.score > (save.best[routeId] || 0)) save.best[routeId] = f.score;
  if (f.landed && mode === 'migration') save.route = (routeId + 1) % 36;
  storeSave();
  endNote = f.landed
    ? `${f.landed.grade} landing at ${ISLANDS[f.route.to].name} · score ${f.score}`
      + (got.length ? ` \u00b7 stamp: ${got.join(', ')}` : '')
      + ' · Enter: next route · M: chart'
    : `Down short of ${ISLANDS[f.route.to].name} \u2014 Sinta is fine, the plane is not. Enter: fly it again \u00b7 M: chart`;
}

// --- deterministic shot states -------------------------------------------
// Place the flight mid-action with the hook in frame: Sinta out on
// the wing at a live fault, plane rolling toward her, ring ahead.
function scriptedFlight(route, m, seconds, steer) {
  const f = new Flight(route, m, save.airframe);
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) f.step(dt, steer(t, f));
  return f;
}
// Steer toward a ring (or the destination), counter-banking against
// Sinta's CG pull so the line stays flyable.
function aimAt(f, ring, t) {
  const target = ring || ISLANDS[f.route.to];
  const want = Math.atan2(target.z - f.z, target.x - f.x);
  let d = want - f.heading;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const targetAlt = ring ? ring.alt : 560;
  return {
    bank: Math.max(-1, Math.min(1, d * 1.6 - f.cg)) + Math.sin(t * 0.45) * 0.12,
    pitch: Math.max(-0.6, Math.min(0.6, (targetAlt - f.alt) / 220)),
    boost: false, flare: false, walk: 0,
  };
}
function setupShot(name) {
  if (name === 'cover') {
    flight = scriptedFlight(16, 'migration', 20, (t, f) => aimAt(f, f.rings[1], t));
    stageCover(flight);
    screen = 'flight'; cockpit = false;
  } else if (name === 'cockpit') {
    flight = scriptedFlight(16, 'migration', 24, (t, f) => aimAt(f, null, t));
    const dest = ISLANDS[flight.route.to];
    flight.heading = Math.atan2(dest.z - flight.z, dest.x - flight.x);
    flight.x = dest.x - Math.cos(flight.heading) * 1550;
    flight.z = dest.z - Math.sin(flight.heading) * 1550;
    flight.alt = dest.alt + 165; flight.speedKt = 74; flight.vspeed = -1.8;
    // Sinta hurrying inboard from a right-wing repair for touchdown.
    flight.walker.station = 0.58; flight.walker.grip = 0.72;
    flight.cg = flight.walker.station * flight.airframe.cgGain;
    flight.roll = -0.18;
    flight.activeFaults = [];
    flight.repaired = 2;
    screen = 'flight'; cockpit = true;
  } else if (name === 'map') {
    flight = new Flight(13, 'migration', save.airframe);
    routeId = 13;
    screen = 'map';
  } else if (name === 'storm') {
    flight = scriptedFlight(11, 'storm', 24, (t, f) => aimAt(f, f.rings[2], t));
    stageCover(flight, true);
    flight.ringPts = 340; flight.repairPts = 420;
    flight.score = flight.ringPts + flight.repairPts;
    for (let i = 0; i < 23; i++) save.stamps.add(i * 2);
    screen = 'flight'; cockpit = false; mode = 'storm';
  }
  paused = true;
}
// The cover composition: plane just short of ring 3 (ring ahead,
// unobscured), Sinta out on the right wing repairing the aileron
// cable fault, plane rolling toward her, one ring already banked.
function stageCover(f, storm = false) {
  const r2 = f.rings[1], r3 = f.rings[2];
  f.rings[0].done = true; f.rings[0].wing = true;
  f.rings[1].done = true; f.rings[1].wing = false;
  f.heading = Math.atan2(r3.z - r2.z, r3.x - r2.x);
  const back = storm ? 150 : 110;
  f.x = r3.x - Math.cos(f.heading) * back;
  f.z = r3.z - Math.sin(f.heading) * back;
  f.alt = r3.alt - 12;
  f.speedKt = 92; f.vspeed = 1.2;
  f.walker.station = 0.82;
  f.walker.grip = storm ? 0.44 : 0.68;
  f.walker.walking = 0;
  f.cg = f.walker.station * f.airframe.cgGain;
  f.bank = -0.34;                       // pilot counter-banking
  f.roll = f.bank + f.cg + 0.34;        // fault pull included: still rolling right
  f.repaired = storm ? 2 : 1;
  f.activeFaults = [{
    fault: { id: 'aileron-r', name: 'Right aileron cable slack', system: 'controls',
      station: 0.82, repairSec: 8, effect: { roll: 0.34 },
      blurb: 'she rolls right on her own' },
    since: f.t - 9, progress: storm ? 0.3 : 0.55,
  }];
  f.walker.repairing = 'aileron-r';
  f.ringPts = 300; f.repairPts = 240;
  f.score = f.ringPts + f.repairPts;
}

// --- input ----------------------------------------------------------------
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'z' && screen !== 'flight') {
    save.airframe = (save.airframe + 1) % AIRFRAMES.length;
    storeSave();
    flight = new Flight(routeId, mode, save.airframe);
  }
  if (screen === 'title') {
    if (k === '1') mode = 'migration';
    if (k === '2') mode = 'free';
    if (k === '3') mode = 'storm';
    if (k === 'm') { screen = 'map'; }
    if (k === 'enter') startRoute(mode === 'migration' ? save.route : routeId, mode);
  } else if (screen === 'map') {
    if (k === 'enter') startRoute(routeId, mode);
    if (k === 'escape' || k === 'm') screen = 'title';
    if (k === 'arrowright' || k === 'd') routeId = (routeId + 1) % 36;
    if (k === 'arrowleft' || k === 'a') routeId = (routeId + 35) % 36;
  } else if (screen === 'flight') {
    if (k === 'c') cockpit = !cockpit;
    if (k === 'm') screen = 'map';
    if (k === 'p') paused = !paused;
    if (k === 'escape') screen = 'title';
    if (k === 'enter' && (flight.landed || flight.crashed)) {
      startRoute(flight.landed && mode === 'migration' ? routeId + 1 : routeId, mode);
    }
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseSteer = {
    x: ((e.clientX - r.left) / r.width) * 2 - 1,
    y: ((e.clientY - r.top) / r.height) * 2 - 1,
  };
});
canvas.addEventListener('click', (e) => {
  sound.start();
  if (screen === 'map') {
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) / r.width * W;
    const my = (e.clientY - r.top) / r.height * H;
    let best = null, bestD = 1e9;
    ROUTES.forEach((route) => {
      const a = ISLANDS[route.from];
      const x = 30 + ((a.x + 12500) / 25000) * 880;
      const y = 96 + (H - 130) - ((a.z + 12500) / 28500) * (H - 130);
      const d = Math.hypot(mx - x, my - y);
      if (d < bestD) { bestD = d; best = route.id; }
    });
    if (best !== null && bestD < 90) routeId = best;
  } else if (screen === 'title') {
    startRoute(mode === 'migration' ? save.route : routeId, mode);
  }
});

function readInput() {
  let bank = 0, pitch = 0;
  if (keys.has('a') || keys.has('arrowleft')) bank -= 1;
  if (keys.has('d') || keys.has('arrowright')) bank += 1;
  if (keys.has('w') || keys.has('arrowup')) pitch += 1;
  if (keys.has('s') || keys.has('arrowdown')) pitch -= 1;
  if (mouseSteer && bank === 0 && pitch === 0) {
    bank = Math.max(-1, Math.min(1, mouseSteer.x * 1.15));
    pitch = Math.max(-1, Math.min(1, -mouseSteer.y * 0.9));
  }
  return {
    bank, pitch,
    boost: keys.has('shift'),
    flare: keys.has(' '),
    walk: (keys.has('e') || keys.has('l') ? 1 : 0) - (keys.has('q') || keys.has('j') ? 1 : 0),
  };
}

// --- main loop --------------------------------------------------------------
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
else flight = scriptedFlight(routeId, mode, 14, (t, f) => aimAt(f, f.rings[0], t));

let last = performance.now();
let seenEvents = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === 'flight' && !paused) {
    const wasDone = flight.landed || flight.crashed;
    flight.step(dt, readInput());
    sound.update(flight);
    for (; seenEvents < flight.events.length; seenEvents++) {
      const e = flight.events[seenEvents];
      if (e.type === 'ring') sound.ringPilot();
      if (e.type === 'repaired') sound.ringFlock();
      if (e.type === 'fault') sound.stall();
      if (e.type === 'slip') sound.stall();
      if (e.type === 'stall') sound.stall();
      if (e.type === 'landed') sound.landed(e.grade);
    }
    if (!wasDone && (flight.landed || flight.crashed)) onFlightEnd();
  } else if (screen === 'title' && !shot) {
    flight.step(dt * 0.6, aimAt(flight, flight.rings[1], flight.t));
  }

  if (screen === 'title') drawTitle(ctx, flight, mode, routeId);
  else if (screen === 'map') drawMap(ctx, flight, routeId);
  else if (cockpit) drawCockpit(ctx, flight);
  else if (mode === 'storm' || shot === 'storm') drawStorm(ctx, flight, save.stamps);
  else drawFlight(ctx, flight, 'dawn');

  if (screen === 'flight' && (flight.landed || flight.crashed) && endNote) {
    ctx.save();
    ctx.fillStyle = 'rgba(247,236,215,.96)';
    ctx.fillRect(240, 300, 800, 84);
    ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 1.6; ctx.strokeRect(240, 300, 800, 84);
    ctx.fillStyle = '#3a2a1e'; ctx.font = '700 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(endNote, W / 2, 350);
    ctx.restore();
  }
  if (paused && !shot) {
    ctx.save();
    ctx.fillStyle = 'rgba(58,42,30,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f7ecd7'; ctx.font = '700 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('Paused \u2014 Sinta holds on', W / 2, H / 2);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless playtests (not used by the game itself).
window.__wing = { get flight() { return flight; }, get screen() { return screen; }, startRoute, setupShot };
