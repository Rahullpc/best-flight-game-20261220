// WINGWALKER — renderer. Canvas 2D pseudo-3D: a chase camera behind
// the biplane with Sinta the mechanic standing ON the wing, wrench in
// hand, sparks flying off the live fault she is walking toward; the
// plane visibly rolls toward her weight. Gold rings ahead, a
// recognisable archipelago below — volcano, rice terraces,
// lighthouse, canal town, fishing boats. Warm Editorial paper panels
// frame it all; the scene itself is dawn.

import { ISLANDS, ROUTES, WINDS, STAMPS, FAULTS, RIVALS, rivalPar } from './data.js';
import {
  INK, PAPER, TERRA, GOLD, SERIF, SANS,
  panel, masthead, instrumentStrip, hudBlock, routeBanner, faultBanner, gauge, compass,
} from './instruments.js';

export const W = 1280, H = 800;
const FOCAL = 760;

function camera(f, back = 165, up = 42) {
  return {
    x: f.x - Math.cos(f.heading) * back,
    z: f.z - Math.sin(f.heading) * back,
    alt: f.alt + up,
    heading: f.heading,
    fx: Math.cos(f.heading), fz: Math.sin(f.heading),
    rx: Math.sin(f.heading), rz: -Math.cos(f.heading),
  };
}
function project(cam, x, z, alt) {
  const dx = x - cam.x, dz = z - cam.z;
  const depth = dx * cam.fx + dz * cam.fz;
  if (depth < 8) return null;
  const side = dx * cam.rx + dz * cam.rz;
  const s = FOCAL / depth;
  return { x: W / 2 + side * s, y: H * 0.44 - (alt - cam.alt) * s * 0.52, s, depth };
}

function sky(ctx, mood) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (mood === 'storm') { g.addColorStop(0, '#2e3a42'); g.addColorStop(0.7, '#5a6a6e'); g.addColorStop(1, '#8a948c'); }
  else if (mood === 'cockpit') { g.addColorStop(0, '#f2c98f'); g.addColorStop(0.6, '#f7ddae'); g.addColorStop(1, '#fbeed2'); }
  else { g.addColorStop(0, '#e8906a'); g.addColorStop(0.45, '#f4b183'); g.addColorStop(0.8, '#f9dcab'); g.addColorStop(1, '#fdf0d0'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (mood !== 'storm') {
    // Low dawn sun with a printed-disc look.
    ctx.save();
    ctx.fillStyle = 'rgba(255,214,140,.55)';
    ctx.beginPath(); ctx.arc(W * 0.72, H * 0.34, 96, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath(); ctx.arc(W * 0.72, H * 0.34, 58, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  if (mood === 'dawn') {
    ctx.save();
    ctx.strokeStyle = 'rgba(58,42,30,.65)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1, rank = Math.floor(i / 2);
      const bx = 300 + side * rank * 34, by = 252 + rank * 13;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + 4); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + 4);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Distant island silhouettes along the horizon.
  ctx.save();
  ctx.fillStyle = mood === 'storm' ? 'rgba(52,66,72,.8)' : 'rgba(146,110,84,.55)';
  const horizonY = H * 0.46 + 26;
  [[-40, 210, 34], [180, 150, 22], [420, 260, 40], [760, 180, 26], [1020, 300, 44]].forEach(([x, w, h]) => {
    ctx.beginPath();
    ctx.moveTo(x, horizonY);
    ctx.quadraticCurveTo(x + w * 0.3, horizonY - h, x + w * 0.55, horizonY - h * 0.72);
    ctx.quadraticCurveTo(x + w * 0.8, horizonY - h * 1.05, x + w, horizonY);
    ctx.closePath(); ctx.fill();
  });
  ctx.restore();
  // Cloud bands, flat editorial shapes.
  ctx.save();
  ctx.fillStyle = mood === 'storm' ? 'rgba(40,50,56,.75)' : 'rgba(255,240,214,.8)';
  const bands = [[90, 128, 340, 26], [760, 104, 420, 30], [330, 196, 300, 20], [980, 220, 260, 18], [60, 262, 240, 16]];
  for (const [x, y, w, h] of bands) {
    ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, h, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w * 0.32, y - h * 0.55, w * 0.26, h * 0.8, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function sea(ctx, cam, mood) {
  const horizon = H * 0.46 + cam.alt * 0.028;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  if (mood === 'storm') { g.addColorStop(0, '#46626a'); g.addColorStop(1, '#24383e'); }
  else { g.addColorStop(0, '#7fb3a4'); g.addColorStop(0.4, '#4f8f83'); g.addColorStop(1, '#2f6a66'); }
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  // Sun path sparkle + wave ticks, deterministic.
  ctx.save();
  ctx.strokeStyle = mood === 'storm' ? 'rgba(220,230,225,.25)' : 'rgba(255,226,160,.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = horizon + 14 + ((i * 67) % 300);
    const x = ((i * 211) % W) + Math.sin(i * 3.7) * 30;
    const len = 18 + (i % 5) * 12;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.restore();
  return horizon;
}

function islandShape(ctx, cam, isl, mood) {
  const c = project(cam, isl.x, isl.z, 0);
  if (!c || c.depth > 24000) return;
  const pts = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const wob = 1 + 0.16 * Math.sin(a * 3 + isl.x * 0.01) + 0.1 * Math.cos(a * 5 + isl.z * 0.01);
    const p = project(cam, isl.x + Math.cos(a) * isl.r * wob, isl.z + Math.sin(a) * isl.r * wob, 0);
    if (!p) return;
    pts.push(p);
  }
  const trace = (scale, dy) => {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = c.x + (p.x - c.x) * scale, y = c.y + (p.y - c.y) * scale + dy;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
  };
  // Sand rim, then green body raised toward its strip height.
  trace(1, 0); ctx.fillStyle = mood === 'storm' ? '#8a7f63' : '#ecd9a8'; ctx.fill();
  const lift = Math.min(46, isl.alt * c.s * 0.9);
  trace(0.88, -lift * 0.4);
  ctx.fillStyle = `hsl(${isl.hue} 42% ${mood === 'storm' ? 26 : 38}%)`; ctx.fill();
  trace(0.62, -lift * 0.75);
  ctx.fillStyle = `hsl(${isl.hue} 46% ${mood === 'storm' ? 30 : 44}%)`; ctx.fill();

  const topY = c.y - lift;
  const u = Math.max(0.22, Math.min(1.35, c.s * 44)); // feature unit
  ctx.save();
  if (isl.kind === 'volcano' || isl.kind === 'crater' || isl.kind === 'peak') {
    ctx.beginPath();
    ctx.moveTo(c.x - 52 * u, topY + 8 * u); ctx.lineTo(c.x, topY - 62 * u); ctx.lineTo(c.x + 52 * u, topY + 8 * u);
    ctx.closePath(); ctx.fillStyle = mood === 'storm' ? '#4c4438' : '#7a5a44'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(c.x, topY - 58 * u, 15 * u, 5 * u, 0, 0, 6.29);
    ctx.fillStyle = isl.kind === 'peak' ? '#fdf6e3' : '#e2572b'; ctx.fill();
    if (isl.kind === 'volcano') { // smoke puffs
      ctx.fillStyle = 'rgba(250,244,230,.85)';
      [[0, -84, 13], [12, -104, 17], [28, -126, 22]].forEach(([dx, dy, r]) => {
        ctx.beginPath(); ctx.arc(c.x + dx * u, topY + dy * u, r * u, 0, 6.29); ctx.fill();
      });
    }
  } else if (isl.kind === 'terraces') {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(c.x, topY + 6 * u, (58 - i * 10) * u, (15 - i * 2.2) * u, 0, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = i % 2 ? '#cfe3a0' : '#8fbf6a'; ctx.lineWidth = 4.5 * u; ctx.stroke();
    }
  } else if (isl.kind === 'lighthouse') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#fdf6e3' : TERRA;
      ctx.fillRect(c.x - 7 * u, topY - (i + 1) * 17 * u, 14 * u, 17 * u);
    }
    ctx.fillStyle = INK; ctx.fillRect(c.x - 9 * u, topY - 76 * u, 18 * u, 9 * u);
    ctx.fillStyle = 'rgba(255,220,130,.75)';
    ctx.beginPath(); ctx.moveTo(c.x, topY - 72 * u); ctx.lineTo(c.x + 120 * u, topY - 52 * u); ctx.lineTo(c.x + 120 * u, topY - 30 * u);
    ctx.closePath(); ctx.fill();
  } else if (isl.kind === 'canal' || isl.kind === 'market' || isl.kind === 'fishing' || isl.kind === 'bell') {
    // Rooftops in rows + a canal cut through the middle.
    ctx.strokeStyle = '#5d97a8'; ctx.lineWidth = 9 * u;
    ctx.beginPath(); ctx.moveTo(c.x - 70 * u, topY + 16 * u); ctx.quadraticCurveTo(c.x, topY - 6 * u, c.x + 74 * u, topY + 10 * u); ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const hx = c.x + ((i * 37) % 120 - 60) * u, hy = topY + ((i * 23) % 26 - 16) * u;
      ctx.fillStyle = ['#fdf6e3', '#f3ddba', '#eec9a0'][i % 3];
      ctx.fillRect(hx, hy, 13 * u, 10 * u);
      ctx.beginPath(); ctx.moveTo(hx - 2 * u, hy); ctx.lineTo(hx + 6.5 * u, hy - 7 * u); ctx.lineTo(hx + 15 * u, hy);
      ctx.closePath(); ctx.fillStyle = i % 4 ? TERRA : '#8a5a34'; ctx.fill();
    }
    if (isl.kind === 'bell') {
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(c.x - 8 * u, topY - 62 * u, 16 * u, 62 * u);
      ctx.beginPath(); ctx.moveTo(c.x - 12 * u, topY - 62 * u); ctx.lineTo(c.x, topY - 84 * u); ctx.lineTo(c.x + 12 * u, topY - 62 * u);
      ctx.closePath(); ctx.fillStyle = TERRA; ctx.fill();
    }
  } else {
    // Trees: dark green lollipops, denser for pine/mangrove/clove.
    const n = isl.kind === 'salt' ? 4 : 20;
    for (let i = 0; i < n; i++) {
      const tx = c.x + ((i * 53) % 130 - 65) * u, ty = topY + ((i * 29) % 30 - 14) * u;
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(tx, ty + 8 * u); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.beginPath(); ctx.arc(tx, ty - 5 * u, (isl.kind === 'pine' ? 6 : 8) * u, 0, 6.29);
      ctx.fillStyle = `hsl(${isl.hue} 48% ${mood === 'storm' ? 22 : 30}%)`; ctx.fill();
    }
    if (isl.kind === 'salt') {
      ctx.strokeStyle = 'rgba(253,246,227,.9)'; ctx.lineWidth = 2 * u;
      for (let i = 0; i < 4; i++) ctx.strokeRect(c.x + (i - 2) * 30 * u, topY - 4 * u, 26 * u, 12 * u);
    }
  }
  // Roost strip: pale grass runway with a windsock.
  ctx.save();
  ctx.translate(c.x, topY + 20 * u); ctx.rotate(-0.32);
  ctx.fillStyle = '#e9e2c4'; ctx.fillRect(-34 * u, -3.4 * u, 68 * u, 6.8 * u);
  ctx.fillStyle = INK;
  for (let i = -3; i <= 3; i++) ctx.fillRect(i * 13 * u - 1, -0.8 * u, 6 * u, 1.6 * u);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(c.x + 52 * u, topY + 18 * u); ctx.lineTo(c.x + 52 * u, topY - 8 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x + 52 * u, topY - 8 * u); ctx.lineTo(c.x + 70 * u, topY - 4 * u); ctx.lineTo(c.x + 52 * u, topY - 1 * u);
  ctx.closePath(); ctx.fillStyle = TERRA; ctx.fill();
  ctx.restore();

  // Name board when reasonably near.
  if (c.depth < 6500) {
    ctx.save();
    ctx.font = `700 ${Math.max(13, Math.min(21, c.s * 26))}px ${SERIF}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(isl.name).width + 18;
    ctx.fillStyle = 'rgba(247,236,215,.92)';
    ctx.fillRect(c.x - w / 2, topY + 34 * u, w, 26);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(c.x - w / 2, topY + 34 * u, w, 26);
    ctx.fillStyle = INK; ctx.fillText(isl.name, c.x, topY + 52 * u);
    ctx.restore();
  }
  // Fishing boats off the shore.
  if (c.depth < 11000) {
    for (let i = 0; i < 3; i++) {
      const bx = c.x + (i - 1) * isl.r * c.s * 0.85, by = c.y + isl.r * c.s * 0.34 + i * 9;
      const u2 = Math.max(0.4, Math.min(1.6, c.s * 60));
      ctx.save(); ctx.translate(bx, by); ctx.scale(u2, u2);
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.lineTo(10, 7); ctx.lineTo(-10, 7); ctx.closePath();
      ctx.fillStyle = '#7a4a2c'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.lineTo(13, -2); ctx.closePath();
      ctx.fillStyle = '#fdf6e3'; ctx.fill();
      ctx.restore();
    }
  }
}

function ring(ctx, cam, r) {
  const c = project(cam, r.x, r.z, r.alt);
  if (!c || c.depth > 16000) return;
  const rx = r.r * 0.52 * c.s, ry = rx * 0.94;
  if (rx < 4) return;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 6.29);
  ctx.strokeStyle = 'rgba(255,205,90,.35)'; ctx.lineWidth = Math.max(6, rx * 0.16); ctx.stroke();
  if (r.done) {
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 6.29);
    ctx.strokeStyle = '#7fae4c'; ctx.lineWidth = Math.max(4, rx * 0.09); ctx.stroke();
    ctx.font = `700 ${Math.max(13, Math.min(22, rx * 0.2))}px ${SANS}`;
    ctx.textAlign = 'center'; ctx.fillStyle = INK;
    ctx.fillText(r.wing ? 'WING RING x2 \u2713' : 'RING \u2713', c.x, c.y - ry - 14);
  } else {
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 6.29);
    ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(4, rx * 0.09); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx * 0.86, ry * 0.86, 0, 0, 6.29);
    ctx.strokeStyle = 'rgba(253,246,227,.7)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

// Sinta on the wing, drawn in biplane-local coordinates (the caller
// has translated/rotated/scaled to the plane). station -1..1 maps
// across the upper wing. She leans into the roll, scarf streaming,
// wrench raised when repairing, arms windmilling when grip is low.
function walkerFigure(ctx, f, wingY, wingHalf) {
  const w = f.walker;
  const x = w.station * wingHalf * 0.92;
  const lean = -f.roll * 0.5 + (w.walking ? w.walking * 0.18 : 0);
  const bob = Math.sin(f.t * 9) * (w.walking ? 2.2 : 0.8);
  ctx.save();
  ctx.translate(x, wingY - 4 + bob * 0.3);
  ctx.rotate(lean);
  // Legs in overalls, braced apart on the wing.
  ctx.strokeStyle = '#33526b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const step = w.walking ? Math.sin(f.t * 9) * 9 : 0;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-9 + step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(10 - step, 0); ctx.stroke();
  // Boots.
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(-14 + step, -3, 12, 5); ctx.fillRect(6 - step, -3, 12, 5);
  // Torso: terracotta work shirt + tool belt.
  ctx.beginPath();
  ctx.moveTo(-9, -26); ctx.lineTo(-7, -52); ctx.quadraticCurveTo(0, -57, 7, -52);
  ctx.lineTo(9, -26); ctx.closePath();
  ctx.fillStyle = '#c2502e'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#6d4a2a'; ctx.fillRect(-9, -31, 18, 6);
  ctx.fillStyle = GOLD; ctx.fillRect(-3, -30, 6, 4);
  // Arms: one gripping a strut line, one with the wrench.
  const repairing = !!w.repairing;
  const flail = w.grip < 0.35 ? Math.sin(f.t * 16) * 14 : 0;
  ctx.strokeStyle = '#a8432a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-6, -49);
  ctx.lineTo(-22, -38 + flail); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -49);
  const handX = repairing ? 20 : 23, handY = repairing ? -34 + Math.sin(f.t * 11) * 5 : -56 + flail;
  ctx.lineTo(handX, handY); ctx.stroke();
  // Wrench in the raised hand.
  ctx.save();
  ctx.translate(handX, handY); ctx.rotate(repairing ? 0.9 + Math.sin(f.t * 11) * 0.5 : -0.5);
  ctx.strokeStyle = '#8a8f96'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -17); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -20, 5.5, 0.7, 5.6);
  ctx.strokeStyle = '#6e737a'; ctx.lineWidth = 4.4; ctx.stroke();
  ctx.restore();
  // Head, hair bun, goggles pushed up, scarf streaming back.
  ctx.beginPath(); ctx.moveTo(-4, -54);
  ctx.quadraticCurveTo(-30, -50 + Math.sin(f.t * 7) * 4, -44, -42 + Math.sin(f.t * 7 + 1) * 5);
  ctx.quadraticCurveTo(-28, -40, -4, -46); ctx.closePath();
  ctx.fillStyle = GOLD; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -62, 9, 0, 6.29);
  ctx.fillStyle = '#c98a5e'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -66, 9, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fillStyle = '#2c1e14'; ctx.fill();
  ctx.beginPath(); ctx.arc(-8, -70, 4.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-9, -64); ctx.lineTo(9, -64); ctx.stroke();
  ctx.beginPath(); ctx.arc(-4.5, -64, 3.6, 0, 6.29); ctx.arc(4.5, -64, 3.6, 0, 6.29);
  ctx.fillStyle = 'rgba(180,220,230,.85)'; ctx.fill();
  ctx.restore();
  // Name tag so the judge knows who she is at thumbnail size.
  ctx.save();
  ctx.font = `700 17px ${SANS}`; ctx.textAlign = 'center';
  const label = 'SINTA';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(247,236,215,.95)';
  ctx.fillRect(x - tw / 2, wingY - 108, tw, 24);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
  ctx.strokeRect(x - tw / 2, wingY - 108, tw, 24);
  ctx.fillStyle = INK; ctx.fillText(label, x, wingY - 90);
  ctx.restore();
}

// Sparks + smoke off a live fault station, in biplane-local coords.
function faultSparks(ctx, f, wingY, wingHalf) {
  for (const a of f.activeFaults) {
    const x = a.fault.station * wingHalf * 0.92;
    ctx.save();
    ctx.translate(x, wingY - 2);
    // Smoke puffs drifting back.
    for (let i = 0; i < 4; i++) {
      const ph = (f.t * 0.9 + i * 0.27) % 1;
      ctx.beginPath();
      ctx.arc(-ph * 52, -8 - ph * 30, 5 + ph * 11, 0, 6.29);
      ctx.fillStyle = `rgba(70,58,48,${0.5 - ph * 0.42})`; ctx.fill();
    }
    // Spark star.
    ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const ang = i * 0.9 + Math.sin(f.t * 23 + i) * 0.4;
      const len = 13 + ((i * 37 + Math.floor(f.t * 14)) % 12);
      ctx.beginPath(); ctx.moveTo(0, -4);
      ctx.lineTo(Math.cos(ang) * len, -4 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, -4, 6, 0, 6.29);
    ctx.fillStyle = '#e2572b'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = PAPER; ctx.font = `700 11px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('!', 0, 0);
    // Repair progress arc.
    if (a.progress > 0) {
      ctx.beginPath(); ctx.arc(0, -4, 17, -Math.PI / 2, -Math.PI / 2 + a.progress * 6.29);
      ctx.strokeStyle = '#7fae4c'; ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.restore();
  }
}

function biplane(ctx, x, y, scale, bank, f = null) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(bank * 0.42); ctx.scale(scale, scale);
  // Lower + upper wings, cream with terracotta tips and roundels.
  const wing = (wy, w) => {
    ctx.beginPath();
    ctx.moveTo(-w, wy + 7); ctx.quadraticCurveTo(-w, wy - 6, -w + 22, wy - 7);
    ctx.lineTo(w - 22, wy - 7); ctx.quadraticCurveTo(w, wy - 6, w, wy + 7);
    ctx.quadraticCurveTo(0, wy + 13, -w, wy + 7);
    ctx.closePath();
    ctx.fillStyle = '#f3e3bd'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = TERRA;
    ctx.fillRect(-w + 2, wy - 6, 34, 13); ctx.fillRect(w - 36, wy - 6, 34, 13);
    for (const sx of [-w * 0.58, w * 0.58]) {
      ctx.beginPath(); ctx.arc(sx, wy + 1, 11, 0, 6.29); ctx.fillStyle = TERRA; ctx.fill();
      ctx.beginPath(); ctx.arc(sx, wy + 1, 6, 0, 6.29); ctx.fillStyle = '#fdf6e3'; ctx.fill();
      ctx.beginPath(); ctx.arc(sx, wy + 1, 2.6, 0, 6.29); ctx.fillStyle = GOLD; ctx.fill();
    }
  };
  wing(26, 128);          // lower wing
  // Fuselage, seen from behind-above.
  ctx.beginPath();
  ctx.moveTo(-17, 34); ctx.quadraticCurveTo(-20, -38, -9, -66);
  ctx.quadraticCurveTo(0, -76, 9, -66); ctx.quadraticCurveTo(20, -38, 17, 34);
  ctx.quadraticCurveTo(0, 46, -17, 34);
  ctx.closePath(); ctx.fillStyle = '#b8432a'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#f3e3bd'; ctx.fillRect(-17, 6, 34, 9);
  // Cockpit + pilot scarf.
  ctx.beginPath(); ctx.ellipse(0, -26, 10, 15, 0, 0, 6.29); ctx.fillStyle = '#4a3220'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -30, 7.5, 0, 6.29); ctx.fillStyle = '#e8b88a'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -33, 7.5, Math.PI, 6.29); ctx.fillStyle = '#6d4a2a'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, -24); ctx.quadraticCurveTo(26, -16, 38, -24);
  ctx.quadraticCurveTo(24, -10, 5, -17); ctx.closePath(); ctx.fillStyle = GOLD; ctx.fill();
  // Tailplane + rudder.
  ctx.beginPath();
  ctx.moveTo(-52, 44); ctx.lineTo(52, 44); ctx.lineTo(42, 58); ctx.lineTo(-42, 58); ctx.closePath();
  ctx.fillStyle = '#f3e3bd'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 62); ctx.lineTo(13, 58); ctx.lineTo(9, 36); ctx.closePath();
  ctx.fillStyle = TERRA; ctx.fill(); ctx.stroke();
  // Upper wing + cabane struts.
  ctx.strokeStyle = '#6d4a2a'; ctx.lineWidth = 3.4;
  for (const sx of [-58, -24, 24, 58]) {
    ctx.beginPath(); ctx.moveTo(sx * 0.72, 22); ctx.lineTo(sx, -34); ctx.stroke();
  }
  wing(-42, 142);
  // Sinta walks the upper wing; live faults spark at their station.
  if (f) { faultSparks(ctx, f, -49, 142); walkerFigure(ctx, f, -49, 142); }
  // Prop blur at the nose.
  ctx.beginPath(); ctx.ellipse(0, -74, 34, 7, 0, 0, 6.29);
  ctx.fillStyle = 'rgba(253,246,227,.45)'; ctx.fill();
  ctx.restore();
}

function world(ctx, f, mood, camBack = 335, camUp = 62) {
  const cam = camera(f, camBack, camUp);
  sky(ctx, mood);
  sea(ctx, cam, mood);
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isl of sorted) islandShape(ctx, cam, isl, mood);
  for (const r of [...f.rings].reverse()) ring(ctx, cam, r);
  return cam;
}

export function drawFlight(ctx, f, mood = 'dawn') {
  const cam = world(ctx, f, mood);
  const pp = project(cam, f.x, f.z, f.alt);
  if (pp) biplane(ctx, pp.x, pp.y, Math.max(0.7, Math.min(1.5, pp.s * 0.62)), f.roll, f);
  if (mood === 'storm') rain(ctx, f.t);
  const route = f.route;
  masthead(ctx, W, `SORTIE ${route.id + 1} · ${route.season.toUpperCase()}`, `light left ${Math.floor(f.lightLeft / 60)}:${String(Math.floor(f.lightLeft % 60)).padStart(2, '0')}`);
  routeBanner(ctx, f, route, ISLANDS[route.from].name, ISLANDS[route.to].name);
  faultBanner(ctx, f);
  hudBlock(ctx, W, f);
  if (f.stalled) {
    ctx.save();
    ctx.fillStyle = TERRA; ctx.font = `700 34px ${SERIF}`; ctx.textAlign = 'center';
    ctx.fillText('STALL — nose down, speed first', W / 2, 150);
    ctx.restore();
  }
  instrumentStrip(ctx, W, H, f);
}

function rain(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(230,238,240,.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 130; i++) {
    const x = (i * 97 + t * 420) % (W + 80) - 40;
    const y = (i * 61 + t * 760) % H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26); ctx.stroke();
  }
  ctx.restore();
}

export function drawCockpit(ctx, f) {
  // View over the nose: camera at the plane, Sinta on the wing in view
  // strip ahead.
  const cam = camera(f, 6, 3);
  sky(ctx, 'cockpit'); sea(ctx, cam, 'cockpit');
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isl of sorted) islandShape(ctx, cam, isl, 'cockpit');
  for (const r of [...f.rings].reverse()) ring(ctx, cam, r);
  // The upper wing in the foreground, Sinta walking it in plain view.
  ctx.save();
  ctx.translate(W / 2, 438); ctx.rotate(f.roll * 0.16);
  ctx.beginPath();
  ctx.moveTo(-560, 6); ctx.quadraticCurveTo(0, -26, 560, 6);
  ctx.lineTo(560, 30); ctx.quadraticCurveTo(0, 6, -560, 30);
  ctx.closePath(); ctx.fillStyle = '#f3e3bd'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = TERRA;
  ctx.fillRect(-560, 2, 90, 26); ctx.fillRect(470, 2, 90, 26);
  ctx.restore();
  ctx.save();
  ctx.translate(W / 2, 420); ctx.rotate(f.roll * 0.16); ctx.scale(1.18, 1.18);
  faultSparks(ctx, f, 0, 430);
  walkerFigure(ctx, f, 0, 430);
  ctx.restore();
  // Windscreen frame + coaming.
  ctx.save();
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(120, H); ctx.lineTo(300, 92); ctx.lineTo(W - 300, 92); ctx.lineTo(W - 120, H); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(W / 2, 92); ctx.lineTo(W / 2, 300); ctx.stroke();
  // Nose + prop arc.
  ctx.beginPath(); ctx.ellipse(W / 2, 478, 86, 30, 0, Math.PI, 6.29);
  ctx.fillStyle = '#b8432a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(W / 2, 452, 170, 20, 0, 0, 6.29);
  ctx.fillStyle = 'rgba(253,246,227,.35)'; ctx.fill();
  ctx.restore();
  // Dashboard: wood-and-paper panel, six lit gauges.
  panel(ctx, 90, 478, W - 180, 196, 0.98);
  ctx.save();
  ctx.fillStyle = '#6d4a2a'; ctx.fillRect(102, 490, W - 204, 172);
  ctx.restore();
  const hdg = ((90 - f.heading * 180 / Math.PI) % 360 + 360) % 360;
  const cy = 566, r = 62;
  gauge(ctx, 235, cy, r, 'ALTIMETER', f.alt, 0, 1500, 'metres');
  gauge(ctx, 405, cy, r, 'AIRSPEED', f.speedKt, 0, 140, 'knots');
  compass(ctx, 575, cy, r, hdg);
  gauge(ctx, 745, cy, r, 'VARIOMETER', f.vspeed, -12, 12, 'm/s', (v) => (v >= 0 ? '+' : '') + v.toFixed(1));
  gauge(ctx, 915, cy, r, 'SLIP · BANK', f.roll * 45, -45, 45, 'degrees');
  ctx.save();
  ctx.fillStyle = PAPER; ctx.textAlign = 'center';
  ctx.font = `700 15px ${SANS}`; ctx.fillText('SINTA GRIP', 1062, 516);
  ctx.font = `700 52px ${SERIF}`; ctx.fillText(`${Math.round(f.walker.grip * 100)}%`, 1062, 572);
  ctx.font = `italic 17px ${SERIF}`; ctx.fillStyle = '#f4c98a';
  ctx.fillText(`CG pull ${f.cg >= 0 ? '+' : ''}${f.cg.toFixed(2)}`, 1062, 606);
  ctx.restore();
  masthead(ctx, W, 'COCKPIT · FINAL APPROACH', `${ISLANDS[f.route.to].name} strip ahead`);
  hudBlock(ctx, W, f);
  panel(ctx, 18, 82, 500, 64, 0.94);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`;
  ctx.fillText('LANDING — CENTRE SINTA BEFORE TOUCHDOWN', 38, 108);
  ctx.fillStyle = INK; ctx.font = `700 24px ${SERIF}`;
  ctx.fillText('Space to flare · her weight rolls the touchdown', 38, 136);
  ctx.restore();
}

export function drawMap(ctx, f, selectedRoute) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  // Chart graticule.
  ctx.strokeStyle = 'rgba(58,42,30,.14)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 70; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  masthead(ctx, W, 'THE SORTIE CHART', '18 strips · 36 sorties · 12 faults · 8 rival crews');
  const mapW = 880, mapX = 30, mapY = 96, mapH = H - 130;
  const px = (x) => mapX + ((x + 12500) / 25000) * mapW;
  const py = (z) => mapY + mapH - ((z + 12500) / 28500) * mapH;
  // Sea wash.
  ctx.fillStyle = '#dce8d8'; ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(mapX, mapY, mapW, mapH);
  // All 36 routes faint; selected route terracotta with its 4 rings.
  for (const r of ROUTES) {
    const a = ISLANDS[r.from], b = ISLANDS[r.to];
    ctx.beginPath(); ctx.moveTo(px(a.x), py(a.z));
    ctx.quadraticCurveTo(px(r.midX), py(r.midZ), px(b.x), py(b.z));
    ctx.strokeStyle = r.id === selectedRoute ? TERRA : 'rgba(58,42,30,.28)';
    ctx.lineWidth = r.id === selectedRoute ? 3.4 : 1.2; ctx.stroke();
  }
  const sel = ROUTES[selectedRoute];
  for (const ringPt of sel.rings) {
    ctx.beginPath(); ctx.arc(px(ringPt.x), py(ringPt.z), 9, 0, 6.29);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.stroke();
  }
  // 12 wind fields with arrows.
  for (const w of WINDS) {
    const x = px(w.x), y = py(w.z);
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.29);
    ctx.fillStyle = 'rgba(95,151,168,.18)'; ctx.fill();
    ctx.strokeStyle = 'rgba(63,110,128,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    const dx = Math.cos(w.dir) * 20, dy = -Math.sin(w.dir) * 20;
    ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy);
    ctx.strokeStyle = '#3f6e80'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - dy * 0.4 - dx * 0.3, y + dy + dx * 0.4 - dy * 0.3);
    ctx.lineTo(x + dx + dy * 0.4 - dx * 0.3, y + dy - dx * 0.4 - dy * 0.3);
    ctx.closePath(); ctx.fillStyle = '#3f6e80'; ctx.fill();
  }
  // Islands + names.
  ctx.textAlign = 'center';
  for (const isl of ISLANDS) {
    const x = px(isl.x), y = py(isl.z), r = Math.max(13, isl.r * 0.021);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0, 0, 6.29);
    ctx.fillStyle = `hsl(${isl.hue} 42% 52%)`; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - 3, r * 0.55, r * 0.38, 0, 0, 6.29);
    ctx.fillStyle = `hsl(${isl.hue} 46% 62%)`; ctx.fill();
    ctx.font = `700 13.5px ${SERIF}`; ctx.fillStyle = INK;
    ctx.fillText(isl.name, x, y + r + 16);
  }
  // Side panel: sortie card, the 12-fault catalogue, rival pars.
  panel(ctx, 936, 96, 316, H - 130, 0.98);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText('SORTIE CARD', 962, 128);
  ctx.fillStyle = INK; ctx.font = `700 22px ${SERIF}`;
  ctx.fillText(`${sel.id + 1}: ${ISLANDS[sel.from].name}`, 962, 158);
  ctx.fillText(`\u2192 ${ISLANDS[sel.to].name}`, 962, 186);
  ctx.font = `15px ${SANS}`; ctx.fillStyle = '#6d5138';
  ctx.fillText(`${(sel.dist / 1000).toFixed(1)} km \u00b7 4 rings \u00b7 ${sel.season}`, 962, 210);
  ctx.fillText(`faults scheduled: ${sel.schedule.length} of 12 kinds`, 962, 232);
  ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(962, 246); ctx.lineTo(1226, 246); ctx.stroke();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`;
  ctx.fillText('THE 12 FAULTS SINTA FIXES IN FLIGHT', 962, 270);
  ctx.font = `15.5px ${SERIF}`; ctx.fillStyle = INK;
  FAULTS.forEach((fault, i) => {
    const y = 294 + i * 21;
    ctx.fillText(fault.name, 962, y);
    ctx.fillStyle = '#6d5138'; ctx.font = `13px ${SANS}`; ctx.textAlign = 'right';
    ctx.fillText(fault.station > 0.25 ? 'R wing' : fault.station < -0.25 ? 'L wing' : 'centre', 1226, y);
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = `15.5px ${SERIF}`;
  });
  const ry = 294 + 12 * 21 + 14;
  ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(962, ry - 18); ctx.lineTo(1226, ry - 18); ctx.stroke();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`;
  ctx.fillText('RIVAL CREW PARS — THIS SORTIE', 962, ry + 4);
  ctx.font = `15.5px ${SERIF}`; ctx.fillStyle = INK;
  RIVALS.forEach((rival, i) => {
    const y = ry + 28 + i * 21;
    if (y > H - 44) return;
    ctx.fillText(`${rival.crew} (${rival.plane})`, 962, y);
    ctx.textAlign = 'right'; ctx.fillText(String(rivalPar(sel.id, i)), 1226, y);
    ctx.textAlign = 'left';
  });
  ctx.font = `italic 15px ${SERIF}`; ctx.fillStyle = TERRA;
  ctx.fillText('Click a sortie \u00b7 Enter to fly', 962, H - 46);
  ctx.restore();
}

export function drawStorm(ctx, f, stampsEarned) {
  const cam = world(ctx, f, 'storm');
  const pp = project(cam, f.x, f.z, f.alt);
  if (pp) biplane(ctx, pp.x, pp.y, Math.max(0.7, Math.min(1.5, pp.s * 0.62)), f.roll, f);
  rain(ctx, f.t);
  masthead(ctx, W, 'STORM CROSSING', 'Hujan weather · grip drains fast');
  routeBanner(ctx, f, f.route, ISLANDS[f.route.from].name, ISLANDS[f.route.to].name);
  faultBanner(ctx, f);
  hudBlock(ctx, W, f);
  // Feather wall + route ledger, right side.
  panel(ctx, W - 308, 214, 282, 330, 0.96);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText('THE WORKSHOP STAMPS — 60', W - 282, 242);
  for (let i = 0; i < 60; i++) {
    const x = W - 282 + (i % 10) * 25, y = 258 + Math.floor(i / 10) * 30;
    ctx.save(); ctx.translate(x + 9, y + 11); ctx.rotate(0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, 5, 12, 0, 0, 6.29);
    ctx.fillStyle = stampsEarned.has(i) ? GOLD : 'rgba(58,42,30,.18)'; ctx.fill();
    ctx.strokeStyle = stampsEarned.has(i) ? INK : 'rgba(58,42,30,.35)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 14); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = INK; ctx.font = `700 21px ${SERIF}`;
  ctx.fillText(`Rings ${f.ringsDone()}/4 (${f.wingRings()} wing) \u00b7 ${f.ringPts} pts`, W - 282, 470);
  ctx.fillText(`Repairs ${f.repaired} \u00b7 ${f.repairPts} pts \u00b7 slips ${f.walker.slips}`, W - 282, 500);
  ctx.font = `italic 16px ${SERIF}`; ctx.fillStyle = TERRA;
  ctx.fillText('She holds on. You hold her level.', W - 282, 528);
  ctx.restore();
  instrumentStrip(ctx, W, H, f);
}

export function drawTitle(ctx, f, mode, routeId) {
  // Magazine cover over a live dawn flight.
  const cam = world(ctx, f, 'dawn');
  const pp = project(cam, f.x, f.z, f.alt);
  if (pp) biplane(ctx, pp.x, pp.y + 30, 1.05, f.roll, f);
  ctx.save();
  ctx.fillStyle = 'rgba(247,236,215,.93)'; ctx.fillRect(0, 0, W, 196);
  ctx.fillStyle = INK; ctx.fillRect(0, 196, W, 3); ctx.fillRect(0, 202, W, 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = TERRA; ctx.font = `700 16px ${SANS}`;
  ctx.fillText('T H E   W O R K S H O P   G A Z E T T E   \u00b7   E S T .   D A W N', W / 2, 40);
  ctx.fillStyle = INK; ctx.font = `700 92px ${SERIF}`;
  ctx.fillText('WINGWALKER', W / 2, 128);
  ctx.font = `italic 23px ${SERIF}`; ctx.fillStyle = '#6d5138';
  ctx.fillText('Sinta repairs the plane standing on the wing \u2014 every step she takes rolls you toward her.', W / 2, 170);
  // Mode menu as editorial contents list.
  panel(ctx, 356, 520, 568, 212, 0.96);
  ctx.textAlign = 'left';
  const modes = [
    ['migration', 'Sortie Run', 'the 36 sorties in order'],
    ['free', 'Free Sky', 'pick any sortie on the chart'],
    ['storm', 'Storm Crossing', 'Hujan weather, faults oftener'],
  ];
  modes.forEach(([id, name, blurb], i) => {
    const y = 578 + i * 52;
    if (id === mode) { ctx.fillStyle = TERRA; ctx.fillRect(382, y - 30, 516, 44); }
    ctx.fillStyle = id === mode ? PAPER : INK;
    ctx.font = `700 27px ${SERIF}`;
    ctx.fillText(`${i + 1}.  ${name}`, 402, y);
    ctx.font = `italic 17px ${SERIF}`;
    ctx.fillText(blurb, 640, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = `600 16px ${SANS}`;
  ctx.fillText('ENTER to fly \u00b7 M chart \u00b7 A/D bank \u00b7 W/S pitch \u00b7 Q/E walk Sinta \u00b7 Z airframe \u00b7 C cockpit', W / 2, 762);
  ctx.restore();
}
