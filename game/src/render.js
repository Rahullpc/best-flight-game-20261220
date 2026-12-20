// ECHO FLOCK — renderer. Canvas 2D pseudo-3D: a chase camera behind
// the biplane, the flock's golden ribbon of remembered line curving
// through the frame, 24 white cranes strung along it in a V, gold rings
// ahead (half-lit once the pilot is through, waiting for the flock),
// and a recognisable archipelago below — volcano, rice terraces,
// lighthouse, canal town, fishing boats. Warm Editorial paper panels
// frame it all; the scene itself is dawn.

import { ISLANDS, ROUTES, WINDS, FEATHERS } from './data.js';
import {
  INK, PAPER, TERRA, GOLD, SERIF, SANS,
  panel, masthead, instrumentStrip, hudBlock, routeBanner, flockBanner, gauge, compass,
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
  // Soft halo so the ring reads at thumbnail size.
  ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 6.29);
  ctx.strokeStyle = 'rgba(255,205,90,.35)'; ctx.lineWidth = Math.max(6, rx * 0.16); ctx.stroke();
  if (r.pilot && r.flock) {
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 6.29);
    ctx.strokeStyle = '#7fae4c'; ctx.lineWidth = Math.max(4, rx * 0.09); ctx.stroke();
  } else if (r.pilot) {
    // Half-lit: the pilot's half burns gold, the flock's half waits pale.
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, Math.PI * 0.5, Math.PI * 1.5);
    ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = Math.max(6, rx * 0.13); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.strokeStyle = 'rgba(253,246,227,.85)'; ctx.lineWidth = Math.max(4, rx * 0.08); ctx.stroke();
    ctx.font = `700 ${Math.max(13, Math.min(22, rx * 0.2))}px ${SANS}`;
    ctx.textAlign = 'center'; ctx.fillStyle = INK;
    ctx.fillText('PILOT ✓ · FLOCK …', c.x - rx * 0.55, c.y - ry - 14);
  } else {
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 6.29);
    ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(4, rx * 0.09); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx * 0.86, ry * 0.86, 0, 0, 6.29);
    ctx.strokeStyle = 'rgba(253,246,227,.7)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

function ribbon(ctx, cam, f) {
  const pts = [];
  for (let d = 4.4; d >= 0; d -= 0.18) {
    const p = f.ribbonAt(d);
    const pr = project(cam, p.x, p.z, p.alt);
    if (pr) pts.push(pr);
  }
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [w, style] of [[13, 'rgba(255,181,46,.28)'], [6, 'rgba(255,196,64,.75)'], [2.6, '#ffe9a8']]) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.stroke();
  }
  // Second ticks along the ribbon: each notch is one second of delay.
  ctx.fillStyle = '#fff3cf';
  for (let d = 1; d <= 4; d++) {
    const p = f.ribbonAt(d);
    const pr = project(cam, p.x, p.z, p.alt);
    if (pr) { ctx.beginPath(); ctx.arc(pr.x, pr.y, 4.5, 0, 6.29); ctx.fill(); }
  }
  ctx.restore();
}

function crane(ctx, p, c, t, mood) {
  const u = Math.max(0.28, Math.min(1.45, p.s * 1.65));
  const flap = Math.sin(t * 7 + c.flapPhase * 6.28);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(u, u);
  // Wings: broad white planes with black flight feathers, flapping.
  for (const side of [-1, 1]) {
    const wy = -flap * 9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 16, wy - 5, side * 31, wy + 3);
    ctx.quadraticCurveTo(side * 17, wy + 6, 0, 4);
    ctx.closePath();
    ctx.fillStyle = mood === 'storm' ? '#e8e4da' : '#fffdf4'; ctx.fill();
    ctx.strokeStyle = 'rgba(58,42,30,.55)'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * 21, wy + 1); ctx.quadraticCurveTo(side * 28, wy + 2, side * 31, wy + 3);
    ctx.quadraticCurveTo(side * 25, wy + 6, side * 19, wy + 5);
    ctx.closePath(); ctx.fillStyle = '#2c2620'; ctx.fill();
  }
  // Body, long neck, red crown — the crane silhouette.
  ctx.beginPath(); ctx.ellipse(0, 1, 13, 4.6, 0, 0, 6.29);
  ctx.fillStyle = '#fffdf4'; ctx.fill();
  ctx.strokeStyle = 'rgba(58,42,30,.5)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.quadraticCurveTo(19, -3, 25, -4);
  ctx.lineWidth = 3.4; ctx.strokeStyle = '#fffdf4'; ctx.stroke();
  ctx.beginPath(); ctx.arc(26.5, -4.5, 3.1, 0, 6.29); ctx.fillStyle = '#fffdf4'; ctx.fill();
  ctx.beginPath(); ctx.arc(26.5, -7.2, 1.7, 0, 6.29); ctx.fillStyle = '#d63a2a'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(29, -4.5); ctx.lineTo(36, -3.4); ctx.lineTo(29, -2.6); ctx.closePath();
  ctx.fillStyle = '#3a2a1e'; ctx.fill();
  // Trailing legs + tail fan.
  ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-11, 2); ctx.lineTo(-24, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-20, -4); ctx.lineTo(-19, 3); ctx.closePath();
  ctx.fillStyle = '#2c2620'; ctx.fill();
  ctx.restore();
}

function biplane(ctx, x, y, scale, bank) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(bank * 0.34); ctx.scale(scale, scale);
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
  // Prop blur at the nose.
  ctx.beginPath(); ctx.ellipse(0, -74, 34, 7, 0, 0, 6.29);
  ctx.fillStyle = 'rgba(253,246,227,.45)'; ctx.fill();
  ctx.restore();
}

function world(ctx, f, mood, camBack = 395, camUp = 66) {
  const cam = camera(f, camBack, camUp);
  sky(ctx, mood);
  sea(ctx, cam, mood);
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isl of sorted) islandShape(ctx, cam, isl, mood);
  for (const r of [...f.rings].reverse()) ring(ctx, cam, r);
  ribbon(ctx, cam, f);
  // Cranes far to near so the near wing overlaps correctly.
  const drawn = f.cranes.map((c) => ({ c, p: project(cam, c.x, c.z, c.alt) }))
    .filter((o) => o.p).sort((a, b) => b.p.depth - a.p.depth);
  for (const { c, p } of drawn) crane(ctx, p, c, f.t, mood);
  return cam;
}

export function drawFlight(ctx, f, mood = 'dawn') {
  const cam = world(ctx, f, mood);
  const pp = project(cam, f.x, f.z, f.alt);
  if (pp) biplane(ctx, pp.x, pp.y, Math.max(0.7, Math.min(1.5, pp.s * 0.62)), f.bank);
  if (mood === 'storm') rain(ctx, f.t);
  const route = f.route;
  masthead(ctx, W, `ROUTE ${route.id + 1} · ${route.season.toUpperCase()}`, `light left ${Math.floor(f.lightLeft / 60)}:${String(Math.floor(f.lightLeft % 60)).padStart(2, '0')}`);
  routeBanner(ctx, f, route, ISLANDS[route.from].name, ISLANDS[route.to].name);
  flockBanner(ctx, f);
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
  // View over the nose: camera at the plane, flock streaming past both
  // sides on the ribbon, roost strip ahead.
  const cam = camera(f, 6, 3);
  sky(ctx, 'cockpit'); sea(ctx, cam, 'cockpit');
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const isl of sorted) islandShape(ctx, cam, isl, 'cockpit');
  for (const r of [...f.rings].reverse()) ring(ctx, cam, r);
  ribbon(ctx, cam, f);
  const drawn = f.cranes.map((c) => ({ c, p: project(cam, c.x, c.z, c.alt) }))
    .filter((o) => o.p && o.p.depth > 26).sort((a, b) => b.p.depth - a.p.depth);
  for (const { c, p } of drawn) crane(ctx, p, c, f.t, 'cockpit');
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
  gauge(ctx, 915, cy, r, 'SLIP · BANK', f.bank * 45, -45, 45, 'degrees');
  ctx.save();
  ctx.fillStyle = PAPER; ctx.textAlign = 'center';
  ctx.font = `700 15px ${SANS}`; ctx.fillText('CRANES ON LINE', 1062, 516);
  ctx.font = `700 52px ${SERIF}`; ctx.fillText(`${f.onLine}/24`, 1062, 572);
  ctx.font = `italic 17px ${SERIF}`; ctx.fillStyle = '#f4c98a';
  ctx.fillText(`delay ${(3.0 * f.delayDial).toFixed(1)}s`, 1062, 606);
  ctx.restore();
  masthead(ctx, W, 'COCKPIT · FINAL APPROACH', `${ISLANDS[f.route.to].name} strip ahead`);
  hudBlock(ctx, W, f);
  panel(ctx, 18, 82, 500, 64, 0.94);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`;
  ctx.fillText('LANDING — THE FLOCK LANDS ON YOUR LINE TOO', 38, 108);
  ctx.fillStyle = INK; ctx.font = `700 24px ${SERIF}`;
  ctx.fillText('Space to flare · gentle, or the tail overshoots', 38, 136);
  ctx.restore();
}

export function drawMap(ctx, f, selectedRoute) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  // Chart graticule.
  ctx.strokeStyle = 'rgba(58,42,30,.14)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 70; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  masthead(ctx, W, 'THE MIGRATION CHART', '18 roosts · 36 routes · 12 winds');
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
  // Roster panel: all 24 cranes by name.
  panel(ctx, 936, 96, 316, H - 130, 0.98);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText('THE FLOCK — 24 CRANES', 962, 130);
  ctx.fillStyle = INK; ctx.font = `700 23px ${SERIF}`;
  ctx.fillText(`Route ${sel.id + 1}: ${ISLANDS[sel.from].name}`, 962, 162);
  ctx.fillText(`→ ${ISLANDS[sel.to].name}`, 962, 192);
  ctx.font = `15px ${SANS}`; ctx.fillStyle = '#6d5138';
  ctx.fillText(`${(sel.dist / 1000).toFixed(1)} km · 4 rings, each twice`, 962, 218);
  ctx.fillText(`${sel.season} · light ${Math.floor(sel.lightSec / 60)}:${String(sel.lightSec % 60).padStart(2, '0')}`, 962, 240);
  ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(962, 258); ctx.lineTo(1226, 258); ctx.stroke();
  ctx.font = `16.5px ${SERIF}`; ctx.fillStyle = INK;
  f.cranes.forEach((c, i) => {
    const col = i < 12 ? 962 : 1096, row = i % 12;
    ctx.fillText(`${c.wing < 0 ? 'L' : 'R'}${c.rank} ${c.name}`, col, 288 + row * 31);
  });
  ctx.font = `italic 15px ${SERIF}`; ctx.fillStyle = TERRA;
  ctx.fillText('Click a route · Enter to fly', 962, H - 58);
  ctx.restore();
}

export function drawStorm(ctx, f, feathersEarned) {
  const cam = world(ctx, f, 'storm');
  const pp = project(cam, f.x, f.z, f.alt);
  if (pp) biplane(ctx, pp.x, pp.y, Math.max(0.7, Math.min(1.5, pp.s * 0.62)), f.bank);
  rain(ctx, f.t);
  masthead(ctx, W, 'STORM CROSSING', 'winds doubled · delay stretched');
  routeBanner(ctx, f, f.route, ISLANDS[f.route.from].name, ISLANDS[f.route.to].name);
  flockBanner(ctx, f);
  hudBlock(ctx, W, f);
  // Feather wall + route ledger, right side.
  panel(ctx, W - 308, 214, 282, 330, 0.96);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText('THE FEATHER WALL — 60', W - 282, 242);
  for (let i = 0; i < 60; i++) {
    const x = W - 282 + (i % 10) * 25, y = 258 + Math.floor(i / 10) * 30;
    ctx.save(); ctx.translate(x + 9, y + 11); ctx.rotate(0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, 5, 12, 0, 0, 6.29);
    ctx.fillStyle = feathersEarned.has(i) ? GOLD : 'rgba(58,42,30,.18)'; ctx.fill();
    ctx.strokeStyle = feathersEarned.has(i) ? INK : 'rgba(58,42,30,.35)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 14); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = INK; ctx.font = `700 21px ${SERIF}`;
  ctx.fillText(`Pilot rings ${f.rings.filter((r) => r.pilot).length}/4 · ${f.pilotPts} pts`, W - 282, 470);
  ctx.fillText(`Flock rings ${f.rings.filter((r) => r.flock).length}/4 · ${f.flockPts} pts`, W - 282, 500);
  ctx.font = `italic 16px ${SERIF}`; ctx.fillStyle = TERRA;
  ctx.fillText('The ribbon bends in the wind.', W - 282, 528);
  ctx.restore();
  instrumentStrip(ctx, W, H, f);
}

export function drawTitle(ctx, f, mode, routeId) {
  // Magazine cover over a live dawn flight.
  const cam = world(ctx, f, 'dawn');
  const pp = project(cam, f.x, f.z, f.alt);
  if (pp) biplane(ctx, pp.x, pp.y + 30, 1.05, f.bank);
  ctx.save();
  ctx.fillStyle = 'rgba(247,236,215,.93)'; ctx.fillRect(0, 0, W, 196);
  ctx.fillStyle = INK; ctx.fillRect(0, 196, W, 3); ctx.fillRect(0, 202, W, 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = TERRA; ctx.font = `700 16px ${SANS}`;
  ctx.fillText('T H E   M I G R A T I O N   G A Z E T T E   ·   E S T .   D A W N', W / 2, 40);
  ctx.fillStyle = INK; ctx.font = `700 92px ${SERIF}`;
  ctx.fillText('ECHO FLOCK', W / 2, 128);
  ctx.font = `italic 23px ${SERIF}`; ctx.fillStyle = '#6d5138';
  ctx.fillText('Your 24 cranes fly the exact line you flew three seconds ago — thread every ring twice.', W / 2, 170);
  // Mode menu as editorial contents list.
  panel(ctx, 356, 520, 568, 212, 0.96);
  ctx.textAlign = 'left';
  const modes = [
    ['migration', 'Migration', 'the 36 routes in order'],
    ['free', 'Free Sky', 'pick any route on the chart'],
    ['storm', 'Storm Crossing', 'winds doubled, delay stretched'],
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
  ctx.fillText('ENTER to fly · M chart · A/D bank · W/S pitch · Q/E flock delay · C cockpit', W / 2, 762);
  ctx.restore();
}
