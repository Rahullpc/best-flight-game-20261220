// ECHO FLOCK — simulation. Pure logic, no DOM: the same module the
// browser flies is the module the headless tests fly.
//
// The hook, as rules: the plane records its own line (position, height,
// heading) into a history ribbon. Each of the 24 cranes flies the point
// of that ribbon from its own delay ago (2.4s..3.6s, scaled by the
// player's Q/E delay dial), offset into a V. Wind shoves the remembered
// line sideways, harder the older the point is — so a line that was safe
// for the pilot can drag the tail of the V through a cliff or wide of a
// ring. Every ring is scored twice: once when the pilot threads it
// (ring half-lights), once when the flock centroid threads it.

import { CRANES, ISLANDS, ROUTES, WINDS } from './data.js';

export const STALL_KT = 52;
export const KT = 0.514444; // knots -> m/s

export function windAt(x, z, storm = false) {
  let wx = 0, wz = 0, strongest = null, best = 0;
  for (const w of WINDS) {
    const d = Math.hypot(x - w.x, z - w.z);
    if (d > w.r) continue;
    const fall = 1 - d / w.r;
    const s = w.speed * fall * (storm ? 2 : 1);
    wx += Math.cos(w.dir) * s;
    wz += Math.sin(w.dir) * s;
    if (s > best) { best = s; strongest = w; }
  }
  return { wx, wz, speed: Math.hypot(wx, wz), field: strongest };
}

export class Flight {
  constructor(routeId = 0, mode = 'migration') {
    this.mode = mode;
    this.route = ROUTES[routeId];
    this.rings = this.route.rings.map((r) => ({ ...r, pilot: false, flock: false }));
    const from = ISLANDS[this.route.from];
    const to = ISLANDS[this.route.to];
    this.x = from.x; this.z = from.z;
    this.alt = 620;
    this.heading = Math.atan2(to.z - from.z, to.x - from.x);
    this.speedKt = 92;
    this.throttle = 0.72;
    this.bank = 0;          // -1..1
    this.pitch = 0;         // -1..1, climb positive
    this.vspeed = 0;        // m/s
    this.delayDial = 1;     // Q/E scales every crane's delay
    this.t = 0;
    this.history = [];      // the ribbon: {t,x,z,alt,heading}
    this.cranes = CRANES.map((c) => ({ ...c, x: this.x, z: this.z, alt: this.alt, heading: this.heading, onLine: true, err: 0 }));
    this.score = 0; this.pilotPts = 0; this.flockPts = 0;
    this.stalled = false; this.stallCount = 0;
    this.lightLeft = this.route.lightSec;
    this.landed = null; this.crashed = false;
    this.events = [];
    // Pre-fill the ribbon with a straight approach so the flock is
    // already strung out behind the plane at take-off.
    for (let i = 40; i >= 0; i--) {
      const back = i * 0.1 * this.speedKt * KT;
      this.history.push({
        t: -i * 0.1,
        x: this.x - Math.cos(this.heading) * back,
        z: this.z - Math.sin(this.heading) * back,
        alt: this.alt, heading: this.heading,
      });
    }
    this.updateFlock(0);
  }

  // The ribbon point from `delay` seconds ago, interpolated.
  ribbonAt(delay) {
    const target = this.t - delay;
    const h = this.history;
    if (target <= h[0].t) return h[0];
    for (let i = h.length - 1; i > 0; i--) {
      if (h[i - 1].t <= target && target <= h[i].t) {
        const a = h[i - 1], b = h[i];
        const f = (target - a.t) / Math.max(1e-6, b.t - a.t);
        return {
          t: target,
          x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f,
          alt: a.alt + (b.alt - a.alt) * f,
          heading: a.heading + angDiff(b.heading, a.heading) * f,
        };
      }
    }
    return h[h.length - 1];
  }

  updateFlock(dt) {
    const storm = this.mode === 'storm';
    for (const c of this.cranes) {
      const delay = c.delayBase * this.delayDial * (storm ? 1.18 : 1);
      const p = this.ribbonAt(delay);
      // V offset: sideways from the remembered heading, stepping back.
      const lat = c.wing * c.rank * 11.5;
      const back = c.rank * 8;
      const sx = -Math.sin(p.heading), sz = Math.cos(p.heading);
      // Wind drags the remembered line: older points drift further.
      const w = windAt(p.x, p.z, storm);
      const drift = delay * 2.6 / c.courage;
      c.x = p.x + sx * lat - Math.cos(p.heading) * back + w.wx * drift * 0.52;
      c.z = p.z + sz * lat - Math.sin(p.heading) * back + w.wz * drift * 0.52;
      c.alt = p.alt - c.rank * 0.8 + Math.sin(this.t * 1.7 + c.flapPhase * 6.28) * 2.2;
      c.heading = p.heading;
      c.delay = delay;
      // On line = close to where the pure ribbon says it should be.
      const pureX = p.x + sx * lat - Math.cos(p.heading) * back;
      const pureZ = p.z + sz * lat - Math.sin(p.heading) * back;
      c.err = Math.hypot(c.x - pureX, c.z - pureZ);
      c.onLine = c.err < 46;
    }
    const n = this.cranes.length;
    this.centroid = {
      x: this.cranes.reduce((s, c) => s + c.x, 0) / n,
      z: this.cranes.reduce((s, c) => s + c.z, 0) / n,
      alt: this.cranes.reduce((s, c) => s + c.alt, 0) / n,
    };
    this.onLine = this.cranes.filter((c) => c.onLine).length;
  }

  // input: {bank:-1..1, pitch:-1..1, boost:bool, flare:bool, delay:-1|0|1}
  step(dt, input = {}) {
    if (this.landed || this.crashed) return;
    this.t += dt;
    this.lightLeft = Math.max(0, this.lightLeft - dt);
    if (input.delay) this.delayDial = clamp(this.delayDial + input.delay * dt * 0.35, 0.66, 1.45);
    const targetBank = clamp(input.bank || 0, -1, 1);
    this.bank += (targetBank - this.bank) * Math.min(1, dt * 3.2);
    this.pitch += (clamp(input.pitch || 0, -1, 1) - this.pitch) * Math.min(1, dt * 3.4);
    this.throttle = clamp(this.throttle + ((input.boost ? 1 : 0.72) - this.throttle) * dt * 1.6, 0, 1);

    // Stall: too slow and the nose drops whether you like it or not.
    const wasStalled = this.stalled;
    this.stalled = this.stalled ? this.speedKt < STALL_KT + 7 : this.speedKt < STALL_KT;
    if (this.stalled && !wasStalled) { this.stallCount++; this.events.push({ type: 'stall', t: this.t }); }
    const effPitch = this.stalled ? -0.85 : this.pitch;

    // Pitch trades speed for height; throttle and drag settle the rest.
    const climb = effPitch * 15 * (this.speedKt / 92);
    this.vspeed += (climb - this.vspeed) * Math.min(1, dt * 2.6);
    const targetKt = 58 + this.throttle * 48;
    const accel = (targetKt - this.speedKt) * 0.1 - effPitch * 2.2 - (input.flare ? 3.2 : 0);
    this.speedKt = clamp(this.speedKt + accel * dt, 34, 138);

    // Banked turn; wind pushes the airframe over the ground.
    this.heading += this.bank * 0.62 * dt * (92 / Math.max(46, this.speedKt));
    const v = this.speedKt * KT;
    const w = windAt(this.x, this.z, this.mode === 'storm');
    this.wind = w;
    this.x += (Math.cos(this.heading) * v + w.wx * 0.55) * dt;
    this.z += (Math.sin(this.heading) * v + w.wz * 0.55) * dt;
    this.alt += this.vspeed * dt;
    if (this.alt > 1500) { this.alt = 1500; this.vspeed = Math.min(this.vspeed, 0); }

    this.history.push({ t: this.t, x: this.x, z: this.z, alt: this.alt, heading: this.heading });
    while (this.history.length > 2 && this.history[0].t < this.t - 7) this.history.shift();

    this.updateFlock(dt);
    this.checkRings();
    this.checkGround();
  }

  checkRings() {
    for (const r of this.rings) {
      if (!r.pilot && dist3(this.x, this.z, this.alt, r) < r.r) {
        r.pilot = true; this.pilotPts += 100; this.score += 100;
        this.events.push({ type: 'ring-pilot', ring: r.index, t: this.t });
      }
      if (r.pilot && !r.flock && dist3(this.centroid.x, this.centroid.z, this.centroid.alt, r) < r.r + 26) {
        r.flock = true;
        const pts = 100 + this.onLine * 5;
        this.flockPts += pts; this.score += pts;
        this.events.push({ type: 'ring-flock', ring: r.index, pts, onLine: this.onLine, t: this.t });
      }
    }
  }

  groundAltAt(x, z) {
    let g = 0;
    for (const isl of ISLANDS) {
      const d = Math.hypot(x - isl.x, z - isl.z);
      if (d < isl.r) g = Math.max(g, isl.alt * (1 - (d / isl.r) ** 2));
    }
    return g;
  }

  checkGround() {
    const g = this.groundAltAt(this.x, this.z);
    if (this.alt > g + 4) return;
    const dest = ISLANDS[this.route.to];
    const nearDest = Math.hypot(this.x - dest.x, this.z - dest.z) < dest.r * 0.72;
    const grade = landingGrade(this.vspeed, this.speedKt, this.bank);
    if (nearDest && grade !== 'CRASH') {
      const bonus = { GREASED: 400, FIRM: 250, HARD: 120 }[grade] + (this.onLine === 24 ? 240 : this.onLine * 6)
        + Math.round(this.lightLeft);
      this.score += bonus;
      this.landed = { grade, bonus, onLine: this.onLine };
      this.events.push({ type: 'landed', grade, t: this.t });
    } else {
      this.crashed = true;
      this.events.push({ type: 'crashed', t: this.t });
    }
  }

  ringsDone() { return this.rings.filter((r) => r.pilot && r.flock).length; }
  ringsHalf() { return this.rings.filter((r) => r.pilot && !r.flock).length; }
}

export function landingGrade(vspeed, speedKt, bank) {
  if (vspeed < -6.5 || speedKt > 108 || Math.abs(bank) > 0.55) return 'CRASH';
  if (vspeed > -1.6 && speedKt < 78) return 'GREASED';
  if (vspeed > -3.4 && speedKt < 92) return 'FIRM';
  return 'HARD';
}

function dist3(x, z, alt, r) { return Math.hypot(x - r.x, z - r.z, (alt - r.alt) * 1.4); }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
