// WINGWALKER — simulation. Pure logic, no DOM: the same module the
// browser flies is the module the headless tests fly.
//
// The hook, as rules: Sinta the mechanic stands on the wing. Her
// station (-1 left tip .. +1 right tip) IS the centre of gravity:
// cg = station x airframe.cgGain, and the plane rolls toward her
// whether the pilot likes it or not. Faults strike on a schedule;
// each one lives at a station on the wing and keeps hurting the
// plane (power cap, roll pull, drag, shake, fuel leak, stall)
// until Sinta walks out to it and repairs it standing there —
// while her weight out on that wing rolls the plane toward the
// fault. Grip drains with gusts, bank, shake and distance from the
// fuselage; empty grip and she slides to the strut and catches
// herself, losing time and points. Rings pay double while she is
// out on the wing. Land with her centred, or the touchdown rolls.

import { AIRFRAMES, FAULTS, ISLANDS, ROUTES, WEATHERS, WINDS } from './data.js';

export const KT = 0.514444; // knots -> m/s

export function windAt(x, z, mul = 1) {
  let wx = 0, wz = 0, strongest = null, best = 0;
  for (const w of WINDS) {
    const d = Math.hypot(x - w.x, z - w.z);
    if (d > w.r) continue;
    const fall = 1 - d / w.r;
    const s = w.speed * fall * mul;
    wx += Math.cos(w.dir) * s;
    wz += Math.sin(w.dir) * s;
    if (s > best) { best = s; strongest = w; }
  }
  return { wx, wz, speed: Math.hypot(wx, wz), field: strongest };
}

export class Flight {
  constructor(routeId = 0, mode = 'migration', airframeId = 0) {
    this.mode = mode;
    this.route = ROUTES[routeId];
    this.airframe = AIRFRAMES[airframeId % AIRFRAMES.length];
    this.weather = mode === 'storm' ? WEATHERS[3] : WEATHERS[this.route.weather];
    this.rings = this.route.rings.map((r) => ({ ...r, done: false, wing: false }));
    const from = ISLANDS[this.route.from];
    const to = ISLANDS[this.route.to];
    this.x = from.x; this.z = from.z;
    this.alt = 620;
    this.heading = Math.atan2(to.z - from.z, to.x - from.x);
    this.speedKt = this.airframe.cruiseKt;
    this.throttle = 0.72;
    this.bank = 0;           // pilot's bank input, smoothed -1..1
    this.roll = 0;           // actual roll: bank + CG pull + fault pull
    this.pitch = 0;
    this.vspeed = 0;
    this.t = 0;
    // Sinta on the wing.
    this.walker = { station: 0, grip: 1, walking: 0, repairing: null, slips: 0, tipTime: 0 };
    this.cg = 0;             // centre-of-gravity roll pull
    // Faults: schedule -> active list. Each active fault carries its
    // own repair progress; only the one Sinta stands at progresses.
    this.schedule = this.route.schedule.map((s) => ({
      at: s.at / (this.weather.faultMul * (mode === 'storm' ? 1.25 : 1)),
      fault: FAULTS[s.fault],
    }));
    this.activeFaults = [];
    this.repaired = 0;
    this.score = 0; this.ringPts = 0; this.repairPts = 0;
    this.stalled = false; this.stallCount = 0;
    this.lightLeft = this.route.lightSec;
    this.fuel = 1;           // 1 = full; leaks burn it faster
    this.landed = null; this.crashed = false;
    this.events = [];
    this.counterBankTime = 0;
  }

  // Combined live effect of every unrepaired fault.
  faultEffect() {
    const e = { power: 1, roll: 0, drag: 0, shake: 0, leak: 1, stall: 0 };
    for (const a of this.activeFaults) {
      const f = a.fault.effect;
      if (f.power) e.power = Math.min(e.power, f.power);
      if (f.roll) e.roll += f.roll;
      if (f.drag) e.drag += f.drag;
      if (f.shake) e.shake += f.shake;
      if (f.leak) e.leak *= f.leak;
      if (f.stall) e.stall += f.stall;
    }
    return e;
  }

  stallKt() {
    const e = this.faultEffect();
    return this.airframe.stallKt + e.stall + Math.abs(this.cg) * 9;
  }

  // input: {bank, pitch, boost, flare, walk:-1|0|1}
  step(dt, input = {}) {
    if (this.landed || this.crashed) return;
    this.t += dt;
    const eff = this.faultEffect();
    this.lightLeft = Math.max(0, this.lightLeft - dt);
    this.fuel = Math.max(0, this.fuel - dt * eff.leak / (this.route.lightSec * 1.35));

    // Faults strike on schedule.
    while (this.schedule.length && this.schedule[0].at <= this.t) {
      const s = this.schedule.shift();
      if (!this.activeFaults.some((a) => a.fault.id === s.fault.id)) {
        this.activeFaults.push({ fault: s.fault, since: this.t, progress: 0 });
        this.events.push({ type: 'fault', fault: s.fault.id, t: this.t });
      }
    }

    // --- Sinta walks -------------------------------------------------
    const w = this.walker;
    const walkIn = clamp(input.walk || 0, -1, 1);
    // Walking uphill against the roll is slow; gusts slow her more.
    const uphill = walkIn !== 0 && Math.sign(walkIn) !== Math.sign(this.roll) && Math.abs(this.roll) > 0.25;
    const walkSpeed = 0.34 * (uphill ? 0.55 : 1) / (1 + this.weather.gust * 0.5);
    w.walking = walkIn;
    if (walkIn !== 0) w.station = clamp(w.station + walkIn * walkSpeed * dt, -1, 1);
    if (Math.abs(w.station) > 0.8) w.tipTime += dt;

    // Grip: drains out on the wing, in gusts, bank and shake;
    // recovers near the fuselage in calm flight.
    const exposure = Math.abs(w.station);
    const drain = exposure * (0.028 + this.weather.gust * 0.05 + eff.shake * 0.055
      + Math.abs(this.roll) * 0.045 + Math.max(0, this.speedKt - 100) * 0.0012)
      / this.airframe.grip;
    const recover = exposure < 0.25 ? 0.09 : 0.012;
    w.grip = clamp(w.grip + (recover - drain) * dt, 0, 1);
    if (w.grip <= 0 && exposure > 0.3) {
      // She slides inboard and catches the strut. No one falls in
      // this game; the cost is time, points and pride.
      w.station *= 0.35;
      w.grip = 0.45;
      w.slips++;
      this.score = Math.max(0, this.score - 60);
      this.events.push({ type: 'slip', t: this.t });
    }

    // --- Repair ------------------------------------------------------
    w.repairing = null;
    for (const a of [...this.activeFaults]) {
      if (Math.abs(w.station - a.fault.station) < 0.13 && walkIn === 0) {
        w.repairing = a.fault.id;
        a.progress += dt / a.fault.repairSec;
        if (a.progress >= 1) {
          this.activeFaults = this.activeFaults.filter((x) => x !== a);
          this.repaired++;
          const fast = this.t - a.since < 20;
          const pts = 180 + Math.round(a.fault.repairSec * 12) + (fast ? 60 : 0);
          this.repairPts += pts; this.score += pts;
          this.events.push({ type: 'repaired', fault: a.fault.id, pts, fast, t: this.t });
        }
      }
    }

    // --- Flight ------------------------------------------------------
    const targetBank = clamp(input.bank || 0, -1, 1);
    this.bank += (targetBank - this.bank) * Math.min(1, dt * 3.2);
    this.pitch += (clamp(input.pitch || 0, -1, 1) - this.pitch) * Math.min(1, dt * 3.4);
    // Her weight rolls the plane. This is the whole game.
    this.cg = w.station * this.airframe.cgGain;
    this.roll = clamp(this.bank + this.cg + eff.roll, -1.35, 1.35);
    if (Math.abs(this.cg) > 0.3 && Math.abs(this.roll) < 0.12) this.counterBankTime += dt;

    const powerCap = this.fuel > 0 ? eff.power : 0.25;
    const wantThrottle = Math.min(input.boost ? 1 : 0.72, powerCap);
    this.throttle = clamp(this.throttle + (wantThrottle - this.throttle) * dt * 1.6, 0, 1);

    const wasStalled = this.stalled;
    const sk = this.stallKt();
    this.stalled = this.stalled ? this.speedKt < sk + 7 : this.speedKt < sk;
    if (this.stalled && !wasStalled) { this.stallCount++; this.events.push({ type: 'stall', t: this.t }); }
    const effPitch = this.stalled ? -0.85 : this.pitch;

    const climb = effPitch * 15 * (this.speedKt / this.airframe.cruiseKt);
    this.vspeed += (climb - this.vspeed) * Math.min(1, dt * 2.6);
    // Sinta out on the wing is drag; faults add more.
    const targetKt = this.airframe.cruiseKt * (0.62 + this.throttle * 0.52)
      - eff.drag - exposure * 7;
    const accel = (targetKt - this.speedKt) * 0.1 - effPitch * 2.2 - (input.flare ? 3.2 : 0);
    this.speedKt = clamp(this.speedKt + accel * dt, 34, 150);

    this.heading += this.roll * 0.62 * dt * (92 / Math.max(46, this.speedKt));
    const v = this.speedKt * KT;
    const wind = windAt(this.x, this.z, this.weather.windMul);
    this.wind = wind;
    this.x += (Math.cos(this.heading) * v + wind.wx * 0.55) * dt;
    this.z += (Math.sin(this.heading) * v + wind.wz * 0.55) * dt;
    this.alt += this.vspeed * dt;
    if (this.alt > 1500) { this.alt = 1500; this.vspeed = Math.min(this.vspeed, 0); }

    this.checkRings();
    this.checkGround();
  }

  checkRings() {
    for (const r of this.rings) {
      if (r.done) continue;
      if (dist3(this.x, this.z, this.alt, r) < r.r) {
        r.done = true;
        const onWing = Math.abs(this.walker.station) > 0.45;
        const balanced = Math.abs(this.roll) < 0.15;
        r.wing = onWing;
        const pts = 100 + (onWing ? 100 : 0) + (balanced ? 40 : 0);
        this.ringPts += pts; this.score += pts;
        this.events.push({ type: 'ring', ring: r.index, pts, onWing, balanced, t: this.t });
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
    const grade = landingGrade(this.vspeed, this.speedKt, this.roll, this.walker.station);
    if (nearDest && grade !== 'CRASH') {
      const bonus = { GREASED: 400, FIRM: 250, HARD: 120 }[grade]
        + this.repaired * 40 + Math.round(this.lightLeft)
        + (this.walker.slips === 0 ? 120 : 0);
      this.score += bonus;
      this.landed = { grade, bonus, repaired: this.repaired };
      this.events.push({ type: 'landed', grade, t: this.t });
    } else {
      this.crashed = true;
      this.events.push({ type: 'crashed', t: this.t });
    }
  }

  ringsDone() { return this.rings.filter((r) => r.done).length; }
  wingRings() { return this.rings.filter((r) => r.done && r.wing).length; }
  // Where Sinta should head next: nearest active fault station.
  nextFault() {
    if (!this.activeFaults.length) return null;
    return [...this.activeFaults].sort((a, b) =>
      Math.abs(a.fault.station - this.walker.station)
      - Math.abs(b.fault.station - this.walker.station))[0];
  }
}

export function landingGrade(vspeed, speedKt, roll, station = 0) {
  if (vspeed < -6.5 || speedKt > 108 || Math.abs(roll) > 0.55) return 'CRASH';
  // Sinta out on a wing at touchdown rolls the landing hard.
  if (Math.abs(station) > 0.55) return 'HARD';
  if (vspeed > -1.6 && speedKt < 78 && Math.abs(station) < 0.3) return 'GREASED';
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
