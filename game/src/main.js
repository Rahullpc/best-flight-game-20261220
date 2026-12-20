// ECHO FLOCK — entry point. Screens: magazine-cover title, migration
// chart (map), chase flight, cockpit, storm crossing. Keyboard + mouse,
// localStorage save (feathers, best scores, route progress), no network.
//
// Shot states for the dossier screenshots (?shot=cover|cockpit|map|storm)
// place the flight deterministically mid-action and pause it there.

import { ISLANDS, ROUTES, FEATHERS } from './data.js';
import { Flight } from './sim.js';
import { drawFlight, drawCockpit, drawMap, drawStorm, drawTitle, W, H } from './render.js';
import { Sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new Sound();

const save = loadSave();
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem('echo-flock') || '{}');
    return { feathers: new Set(s.feathers || []), best: s.best || {}, route: s.route || 0 };
  } catch { return { feathers: new Set(), best: {}, route: 0 }; }
}
function storeSave() {
  try {
    localStorage.setItem('echo-flock', JSON.stringify({
      feathers: [...save.feathers], best: save.best, route: save.route,
    }));
  } catch { /* private mode: play on without saving */ }
}

let screen = 'title';           // title | map | flight
let mode = 'migration';
let routeId = save.route % 36;
let flight = new Flight(routeId, mode);
let cockpit = false;
let paused = false;
const keys = new Set();
let mouseSteer = null;

function startRoute(id, m) {
  routeId = ((id % 36) + 36) % 36;
  mode = m;
  flight = new Flight(routeId, mode);
  cockpit = false; paused = false;
  screen = 'flight';
  sound.start();
}

function awardFeathers(f) {
  const got = [];
  const give = (kindIdx) => {
    const feather = FEATHERS.find((x) => x.id % 12 === kindIdx && !save.feathers.has(x.id));
    if (feather) { save.feathers.add(feather.id); got.push(feather.name); }
  };
  if (f.rings.some((r) => r.pilot && r.flock)) give(0);
  if (f.landed && f.onLine === 24) give(1);
  if (f.landed && f.landed.grade === 'GREASED') give(2);
  if (f.events.some((e) => e.type === 'ring-flock' && e.onLine === 24)) give(10);
  if (f.landed && f.mode === 'storm') give(8);
  if (f.landed && f.stallCount === 0) give(9);
  if (f.landed && f.route.dist > 6000) give(11);
  if (f.landed && f.lightLeft > f.route.lightSec / 2) give(5);
  return got;
}

let endNote = '';
function onFlightEnd() {
  const f = flight;
  const got = awardFeathers(f);
  if (f.score > (save.best[routeId] || 0)) save.best[routeId] = f.score;
  if (f.landed && mode === 'migration') save.route = (routeId + 1) % 36;
  storeSave();
  endNote = f.landed
    ? `${f.landed.grade} landing at ${ISLANDS[f.route.to].name} · score ${f.score}`
      + (got.length ? ` · feather: ${got.join(', ')}` : '')
      + ' · Enter: next route · M: chart'
    : `Down short of ${ISLANDS[f.route.to].name} — the flock circles above. Enter: fly it again · M: chart`;
}

// --- deterministic shot states -------------------------------------------
// Fly a scripted line so the ribbon, the V and a half-lit ring are all
// genuinely in frame: straight, a banked turn, straight through ring 1.
function scriptedFlight(route, m, seconds, steer) {
  const f = new Flight(route, m);
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) f.step(dt, steer(t, f));
  return f;
}
function setupShot(name) {
  if (name === 'cover') {
    // Route 14 (id 13): aim the plane at ring 2 with ring 1 half-lit
    // behind — pilot through, flock still coming down the ribbon.
    flight = scriptedFlight(15, 'migration', 26, (t, f) => aimAt(f, f.rings[1], t));
    forceHalfLit(flight);
    screen = 'flight'; cockpit = false;
  } else if (name === 'cockpit') {
    flight = scriptedFlight(15, 'migration', 30, (t, f) => aimAt(f, null, t));
    // Final approach: low, slow, strip ahead, flock streaming past.
    const dest = ISLANDS[flight.route.to];
    flight.heading = Math.atan2(dest.z - flight.z, dest.x - flight.x);
    flight.x = dest.x - Math.cos(flight.heading) * 1550;
    flight.z = dest.z - Math.sin(flight.heading) * 1550;
    flight.alt = dest.alt + 165; flight.speedKt = 74; flight.vspeed = -1.8;
    flight.history = flight.history.map((p, i) => ({
      ...p,
      x: flight.x - Math.cos(flight.heading) * (flight.history.length - i) * 16
        - Math.sin(flight.heading) * Math.sin(i / flight.history.length * Math.PI) * 240,
      z: flight.z - Math.sin(flight.heading) * (flight.history.length - i) * 16
        + Math.cos(flight.heading) * Math.sin(i / flight.history.length * Math.PI) * 240,
      alt: flight.alt + (flight.history.length - i) * 1.1,
      heading: flight.heading,
    }));
    flight.updateFlock(0);
    screen = 'flight'; cockpit = true;
  } else if (name === 'map') {
    flight = new Flight(13, 'migration');
    routeId = 13;
    screen = 'map';
  } else if (name === 'storm') {
    flight = scriptedFlight(11, 'storm', 30, (t, f) => aimAt(f, f.rings[2], t));
    forceHalfLit(flight);
    flight.pilotPts = 300; flight.flockPts = 460; flight.score = 760;
    for (let i = 0; i < 23; i++) save.feathers.add(i * 2);
    screen = 'flight'; cockpit = false; mode = 'storm';
  }
  paused = true;
}
// Steer toward a ring (or the destination) with a gentle S so the
// ribbon curves and the V visibly follows the curve.
function aimAt(f, ring, t) {
  const target = ring || ISLANDS[f.route.to];
  const want = Math.atan2(target.z - f.z, target.x - f.x);
  let d = want - f.heading;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const targetAlt = ring ? ring.alt : 560;
  return {
    bank: Math.max(-0.8, Math.min(0.8, d * 1.6)) + Math.sin(t * 0.45) * 0.22,
    pitch: Math.max(-0.6, Math.min(0.6, (targetAlt - f.alt) / 220)),
    boost: false, flare: false, delay: 0,
  };
}
function forceHalfLit(f) {
  // Ring 1: pilot through, flock not yet. Ring 2 ahead untouched.
  f.rings[0].pilot = true; f.rings[0].flock = true;
  f.rings[1].pilot = true; f.rings[1].flock = false;
  f.pilotPts = Math.max(f.pilotPts, 200);
  f.flockPts = Math.max(f.flockPts, 215);
  f.score = f.pilotPts + f.flockPts;
  // Place the plane just past ring 2, heading at ring 3, so the
  // half-lit ring hangs in frame ahead of the flock.
  const r2 = f.rings[1], r3 = f.rings[2];
  f.heading = Math.atan2(r3.z - r2.z, r3.x - r2.x);
  f.x = r2.x + Math.cos(f.heading) * 95;
  f.z = r2.z + Math.sin(f.heading) * 95;
  f.alt = r2.alt + 26;
  f.speedKt = 92; f.vspeed = 1.2; f.bank = 0.18;
  // Ribbon: a curving line through ring 2, so the V streams through it.
  f.history = [];
  for (let i = 60; i >= 0; i--) {
    const back = i * 3.9;
    const bend = Math.sin(i / 60 * Math.PI) * 85;
    f.history.push({
      t: f.t - i / 12,
      x: f.x - Math.cos(f.heading) * back - Math.sin(f.heading) * bend,
      z: f.z - Math.sin(f.heading) * back + Math.cos(f.heading) * bend,
      alt: f.alt - i * 0.3,
      heading: f.heading + Math.cos(i / 60 * Math.PI) * 0.24,
    });
  }
  f.updateFlock(0);
}

// --- input ----------------------------------------------------------------
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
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
    delay: (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0),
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
      if (e.type === 'ring-pilot') sound.ringPilot();
      if (e.type === 'ring-flock') sound.ringFlock();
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
  else if (mode === 'storm' || shot === 'storm') drawStorm(ctx, flight, save.feathers);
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
    ctx.fillText('Paused — the flock waits on your line', W / 2, H / 2);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless playtests (not used by the game itself).
window.__echo = { get flight() { return flight; }, get screen() { return screen; }, startRoute, setupShot };
