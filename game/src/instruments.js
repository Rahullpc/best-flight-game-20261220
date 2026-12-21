// WINGWALKER — lit instruments and editorial HUD panels.
// Warm Editorial: cream paper, ink-brown text, terracotta accents,
// hairline rules, big serif numerals. No neon, no glassmorphism.

export const INK = '#3a2a1e';
export const PAPER = '#f7ecd7';
export const PAPER2 = '#fdf6e3';
export const TERRA = '#c2502e';
export const GOLD = '#d99a2b';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Helvetica Neue", Arial, sans-serif';

export function panel(ctx, x, y, w, h, alpha = 0.94) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(58,42,30,.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  ctx.restore();
}

export function masthead(ctx, W, left, right) {
  ctx.save();
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = INK; ctx.fillRect(0, 58, W, 3);
  ctx.fillRect(0, 64, W, 1);
  ctx.fillStyle = INK;
  ctx.font = `700 30px ${SERIF}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('WINGWALKER', 26, 30);
  ctx.font = `italic 17px ${SERIF}`;
  ctx.fillStyle = TERRA;
  ctx.fillText('The Workshop Gazette', 268, 32);
  ctx.font = `600 15px ${SANS}`;
  ctx.fillStyle = INK; ctx.textAlign = 'right';
  ctx.fillText(left, W - 26, 22);
  ctx.font = `15px ${SANS}`; ctx.fillStyle = '#6d5138';
  ctx.fillText(right, W - 26, 43);
  ctx.restore();
}

// One round lit gauge: cream face, ink ticks, terracotta needle.
export function gauge(ctx, cx, cy, r, label, value, min, max, unit, fmt = (v) => Math.round(v)) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29);
  ctx.fillStyle = '#fff8e6'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, 6.29);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(58,42,30,.4)'; ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * (i / 10);
    const big = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (big ? 14 : 9)), cy + Math.sin(a) * (r - (big ? 14 : 9)));
    ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineWidth = big ? 2.4 : 1.2; ctx.strokeStyle = INK; ctx.stroke();
  }
  const f = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const a = a0 + (a1 - a0) * f;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(a) * 8, cy - Math.sin(a) * 8);
  ctx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13));
  ctx.lineWidth = 3.4; ctx.strokeStyle = TERRA; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 6.29); ctx.fillStyle = INK; ctx.fill();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(r * 0.34)}px ${SERIF}`;
  ctx.fillText(String(fmt(value)), cx, cy + r * 0.52);
  ctx.font = `700 11px ${SANS}`;
  ctx.fillStyle = '#6d5138';
  ctx.fillText(label, cx, cy - r * 0.42);
  if (unit) { ctx.font = `11px ${SANS}`; ctx.fillText(unit, cx, cy + r * 0.78); }
  ctx.restore();
}

export function compass(ctx, cx, cy, r, headingDeg) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29);
  ctx.fillStyle = '#fff8e6'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 15) {
    const a = (d - headingDeg) * Math.PI / 180 - Math.PI / 2;
    const big = d % 90 === 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (big ? 15 : 9)), cy + Math.sin(a) * (r - (big ? 15 : 9)));
    ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineWidth = big ? 2.4 : 1.2; ctx.strokeStyle = INK; ctx.stroke();
    if (big) {
      ctx.font = `700 16px ${SERIF}`; ctx.fillStyle = d === 0 ? TERRA : INK;
      ctx.fillText('NESW'[d / 90], cx + Math.cos(a) * (r - 27), cy + Math.sin(a) * (r - 27));
    }
  }
  // Fixed lubber line + little plane silhouette.
  ctx.beginPath(); ctx.moveTo(cx, cy - r + 2); ctx.lineTo(cx - 6, cy - r + 14); ctx.lineTo(cx + 6, cy - r + 14);
  ctx.closePath(); ctx.fillStyle = TERRA; ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(cx - 2, cy - 13, 4, 26);
  ctx.fillRect(cx - 15, cy - 3, 30, 5);
  ctx.fillRect(cx - 8, cy + 9, 16, 4);
  ctx.font = `700 11px ${SANS}`; ctx.fillStyle = '#6d5138';
  ctx.fillText('HDG', cx, cy + r * 0.62);
  ctx.restore();
}

// Bottom instrument strip: five lit gauges + CG beam, on paper.
export function instrumentStrip(ctx, W, H, f) {
  const y = H - 148;
  panel(ctx, 18, y, W - 36, 130, 0.96);
  const cy = y + 65, r = 52;
  const hdg = ((90 - f.heading * 180 / Math.PI) % 360 + 360) % 360;
  gauge(ctx, 105, cy, r, 'ALTIMETER', f.alt, 0, 1500, 'metres');
  gauge(ctx, 245, cy, r, 'AIRSPEED', f.speedKt, 0, 140, 'knots');
  compass(ctx, 385, cy, r, hdg);
  gauge(ctx, 525, cy, r, 'VARIOMETER', f.vspeed, -12, 12, 'm/s', (v) => (v >= 0 ? '+' : '') + v.toFixed(1));
  gauge(ctx, 665, cy, r, 'SLIP · BANK', f.bank * 45, -45, 45, 'degrees');
  // CG beam: a balance beam that tilts with Sinta's station.
  // Her dot rides the beam; the needle shows roll pull. Grip bar
  // underneath drains as she tires out on the wing.
  const fx = 770, fw = W - fx - 44;
  ctx.save();
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.font = `700 13px ${SANS}`;
  ctx.fillText('CENTRE OF GRAVITY — SINTA ON THE WING', fx, y + 26);
  const beamY = y + 58, beamW = fw - 90;
  const tilt = f.cg * 26;
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx, beamY - tilt); ctx.lineTo(fx + beamW, beamY + tilt);
  ctx.stroke();
  // Fulcrum + level marks.
  ctx.beginPath();
  ctx.moveTo(fx + beamW / 2 - 10, beamY + 18); ctx.lineTo(fx + beamW / 2, beamY + 2);
  ctx.lineTo(fx + beamW / 2 + 10, beamY + 18); ctx.closePath();
  ctx.fillStyle = TERRA; ctx.fill();
  for (const m of [-1, -0.5, 0, 0.5, 1]) {
    const mx = fx + (m + 1) / 2 * beamW, my = beamY + m * tilt;
    ctx.strokeStyle = 'rgba(58,42,30,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx, my + 7); ctx.stroke();
  }
  // Fault stations burn on the beam until repaired.
  for (const a of f.activeFaults) {
    const mx = fx + (a.fault.station + 1) / 2 * beamW;
    const my = beamY + a.fault.station * tilt;
    ctx.beginPath(); ctx.arc(mx, my, 9, 0, 6.29);
    ctx.fillStyle = '#e2572b'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = PAPER; ctx.font = `700 12px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('!', mx, my + 4);
    if (a.progress > 0) {
      ctx.beginPath(); ctx.arc(mx, my, 13, -Math.PI / 2, -Math.PI / 2 + a.progress * 6.29);
      ctx.strokeStyle = '#7fae4c'; ctx.lineWidth = 4; ctx.stroke();
    }
  }
  // Sinta herself, a terracotta dot with a white ring.
  const sx = fx + (f.walker.station + 1) / 2 * beamW;
  const sy = beamY + f.walker.station * tilt;
  ctx.beginPath(); ctx.arc(sx, sy - 12, 10, 0, 6.29);
  ctx.fillStyle = TERRA; ctx.fill();
  ctx.strokeStyle = PAPER; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `700 30px ${SERIF}`; ctx.textAlign = 'left';
  ctx.fillText(f.cg >= 0 ? `+${f.cg.toFixed(2)}` : f.cg.toFixed(2), fx + beamW + 14, beamY + 10);
  ctx.font = `italic 14px ${SERIF}`; ctx.fillStyle = TERRA;
  ctx.fillText('roll pull', fx + beamW + 14, beamY + 30);
  // Grip bar.
  ctx.fillStyle = INK; ctx.font = `700 12px ${SANS}`;
  ctx.fillText('SINTA GRIP', fx, y + 102);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
  ctx.strokeRect(fx + 86, y + 92, beamW - 86, 13);
  ctx.fillStyle = f.walker.grip > 0.35 ? '#7fae4c' : '#e2572b';
  ctx.fillRect(fx + 88, y + 94, (beamW - 90) * f.walker.grip, 9);
  ctx.font = `italic 15px ${SERIF}`; ctx.fillStyle = TERRA;
  ctx.fillText('Q/E walk her', fx + beamW + 14, y + 104);
  ctx.restore();
}

// Top-right big serif ALT / SPD / HDG block.
export function hudBlock(ctx, W, f) {
  const hdg = Math.round(((90 - f.heading * 180 / Math.PI) % 360 + 360) % 360);
  panel(ctx, W - 308, 82, 282, 118, 0.94);
  ctx.save();
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  const rows = [
    ['ALT', `${Math.round(f.alt).toLocaleString('en-US')} m`],
    ['SPD', `${Math.round(f.speedKt)} kt`],
    ['HDG', `${String(hdg).padStart(3, '0')}°`],
  ];
  rows.forEach(([k, v], i) => {
    ctx.font = `700 15px ${SANS}`; ctx.fillStyle = TERRA;
    ctx.fillText(k, W - 282, 116 + i * 36);
    ctx.font = `700 30px ${SERIF}`; ctx.fillStyle = INK;
    ctx.fillText(v, W - 228, 118 + i * 36);
  });
  ctx.restore();
}

export function routeBanner(ctx, f, route, fromName, toName) {
  const title = `${fromName} → ${toName}`;
  ctx.save(); ctx.font = `700 25px ${SERIF}`;
  const w = Math.max(470, Math.min(640, ctx.measureText(title).width + 56));
  ctx.restore();
  panel(ctx, 18, 82, w, 74, 0.94);
  ctx.save();
  ctx.fillStyle = TERRA; ctx.font = `700 14px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText(`SORTIE ${route.id + 1} OF 36 · ${route.season.toUpperCase()} · ${f.airframe.name.toUpperCase()}`, 38, 108);
  ctx.fillStyle = INK; ctx.font = `700 25px ${SERIF}`;
  ctx.fillText(title, 38, 140);
  ctx.restore();
}

export function faultBanner(ctx, f) {
  panel(ctx, 18, 168, 560, 56, 0.94);
  ctx.save();
  ctx.textAlign = 'left';
  const nf = f.nextFault();
  if (nf) {
    const side = nf.fault.station > 0.25 ? 'RIGHT WING' : nf.fault.station < -0.25 ? 'LEFT WING' : 'FUSELAGE';
    const arrow = nf.fault.station > f.walker.station + 0.1 ? 'walk her right \u25b6'
      : nf.fault.station < f.walker.station - 0.1 ? '\u25c0 walk her left' : 'she is on it — hold still';
    ctx.fillStyle = '#b83a1e'; ctx.font = `700 21px ${SERIF}`;
    ctx.fillText(`\u26a0 ${nf.fault.name} — ${side}`, 38, 194);
    ctx.font = `16px ${SANS}`; ctx.fillStyle = '#6d5138';
    ctx.fillText(`${nf.fault.blurb} · ${arrow} · rings ${f.ringsDone()}/4 · score ${f.score}`, 38, 216);
  } else {
    ctx.fillStyle = INK; ctx.font = `700 21px ${SERIF}`;
    ctx.fillText(`All systems sound — ${f.repaired} repaired this sortie`, 38, 194);
    ctx.font = `16px ${SANS}`; ctx.fillStyle = '#6d5138';
    ctx.fillText(`Sinta ${Math.abs(f.walker.station) > 0.45 ? 'out on the wing: rings pay double' : 'centred'} · rings ${f.ringsDone()}/4 · score ${f.score}`, 38, 216);
  }
  ctx.restore();
}
