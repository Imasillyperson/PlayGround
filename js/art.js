'use strict';

/* ============================================================
   Shared math + canvas art helpers
   ============================================================ */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInCubic = (t) => Math.pow(clamp01(t), 3);
const easeInOut = (t) => { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
const easeOutBack = (t) => { t = clamp01(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const angleDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function angLerp(a, b, t) { return a + angleDiff(b, a) * t; }

const _colorCache = new Map();
function rgba(hex, a) {
  if (!hex || hex[0] !== '#') return hex;
  let c = _colorCache.get(hex);
  if (!c) {
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    _colorCache.set(hex, c);
  }
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

function polyPath(c, pts, close = true) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (close) c.closePath();
}
function fillPoly(c, pts, fill, stroke, lw) {
  polyPath(c, pts, true);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.lineJoin = 'round'; c.stroke(); }
}
function fillEllipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function strokeEllipse(c, x, y, rx, ry, stroke, lw = 1, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.stroke();
}
function strokeLine(c, pts, color, width, cap = 'round') {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = cap;
  c.lineJoin = 'round';
  c.stroke();
}
function limb(c, x1, y1, x2, y2, x3, y3, color, width) {
  strokeLine(c, [[x1, y1], [x2, y2], [x3, y3]], color, width);
}
function roundRect(c, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rr);
  c.lineTo(x + w, y + h - rr);
  c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  c.lineTo(x + rr, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rr);
  c.lineTo(x, y + rr);
  c.quadraticCurveTo(x, y, x + rr, y);
  c.closePath();
}
function linGrad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  return g;
}
function radGrad(c, x, y, r0, r1, stops) {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  return g;
}
function drawGlow(c, x, y, r, color, alpha = 1) {
  if (alpha <= 0.001) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, 0.55 * alpha));
  g.addColorStop(0.45, rgba(color, 0.18 * alpha));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.restore();
}
function glowStroke(c, color, blur, fn) {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = blur;
  fn();
  c.restore();
}

/* ---------- flame, used by torches, braziers, portals ---------- */
function drawFlame(c, x, y, size, t, seed = 0, palette) {
  const pal = palette || { outer: '#ff5a14', mid: '#ffa124', core: '#ffe9a8' };
  const flick = 0.86 + 0.14 * Math.sin(t * 11 + seed * 3.1) + 0.06 * Math.sin(t * 23 + seed);
  const h = size * 1.55 * flick;
  const w = size * 0.52 * (0.94 + 0.08 * Math.sin(t * 17 + seed * 2));
  const sway = Math.sin(t * 7.5 + seed * 1.7) * size * 0.18;
  const sway2 = Math.sin(t * 10.3 + seed * 2.9 + 1) * size * 0.1;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // outer
  c.fillStyle = pal.outer;
  c.globalAlpha = 0.55;
  c.beginPath();
  c.moveTo(x - w, y);
  c.bezierCurveTo(x - w * 1.15, y - h * 0.4, x - w * 0.4 + sway, y - h * 0.72, x + sway2, y - h);
  c.bezierCurveTo(x + w * 0.45 + sway, y - h * 0.7, x + w * 1.12, y - h * 0.38, x + w, y);
  c.quadraticCurveTo(x, y + w * 0.45, x - w, y);
  c.fill();
  // mid
  c.fillStyle = pal.mid;
  c.globalAlpha = 0.82;
  c.beginPath();
  c.moveTo(x - w * 0.66, y);
  c.bezierCurveTo(x - w * 0.72, y - h * 0.34, x - w * 0.2 + sway * 0.7, y - h * 0.56, x + sway2 * 0.7, y - h * 0.76);
  c.bezierCurveTo(x + w * 0.26 + sway * 0.7, y - h * 0.52, x + w * 0.7, y - h * 0.3, x + w * 0.66, y);
  c.quadraticCurveTo(x, y + w * 0.32, x - w * 0.66, y);
  c.fill();
  // core
  c.fillStyle = pal.core;
  c.globalAlpha = 0.95;
  c.beginPath();
  c.moveTo(x - w * 0.34, y);
  c.bezierCurveTo(x - w * 0.36, y - h * 0.22, x - w * 0.08 + sway * 0.4, y - h * 0.36, x + sway2 * 0.35, y - h * 0.5);
  c.bezierCurveTo(x + w * 0.14 + sway * 0.3, y - h * 0.32, x + w * 0.36, y - h * 0.2, x + w * 0.34, y);
  c.quadraticCurveTo(x, y + w * 0.2, x - w * 0.34, y);
  c.fill();
  c.restore();
}

/* ---------- chains ---------- */
function drawChain(c, x1, y1, x2, y2, color, width = 2, sag = 0, t = 0) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
  const len = dist(x1, y1, x2, y2);
  const n = Math.max(4, Math.floor(len / 9));
  c.save();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = i / n, v = (i + 1) / n;
    const ax = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
    const ay = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2;
    const bx = (1 - v) * (1 - v) * x1 + 2 * (1 - v) * v * mx + v * v * x2;
    const by = (1 - v) * (1 - v) * y1 + 2 * (1 - v) * v * my + v * v * y2;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
  }
  c.restore();
}

/* ---------- slash arcs (player & enemy melee FX) ---------- */
function drawSlash(c, s) {
  const p = clamp01(s.t / s.dur);
  const alpha = Math.pow(1 - p, 0.72);
  const head = s.angle + (s.dir >= 0 ? 1 : -1) * s.arc * 0.5;
  const tailAngle = s.angle - (s.dir >= 0 ? 1 : -1) * s.arc * 0.5;
  const lead = lerp(tailAngle, head, easeOutCubic(Math.min(1, p * 1.45)));
  const lag = lerp(tailAngle, head, easeOutCubic(Math.max(0, p * 1.45 - 0.36)));
  const dir = s.dir >= 0 ? 1 : -1;
  const R = s.radius * (0.92 + 0.12 * easeOutCubic(p));
  c.save();
  c.translate(s.x, s.y - (s.height || 40));
  c.scale(1, s.squash || 0.72);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  const layers = [
    { r: R, w: s.width || 13, col: s.color, a: 0.32 },
    { r: R - 5, w: (s.width || 13) * 0.55, col: s.color2 || '#ffffff', a: 0.75 },
    { r: R + 4, w: 2.2, col: '#ffffff', a: 0.55 },
  ];
  for (const L of layers) {
    c.beginPath();
    if (dir > 0) c.arc(0, 0, L.r, lag, lead, false);
    else c.arc(0, 0, L.r, lead, lag, true);
    c.strokeStyle = rgba(L.col, L.a * alpha);
    c.lineWidth = L.w * (0.6 + 0.4 * alpha);
    c.shadowColor = s.color;
    c.shadowBlur = 16;
    c.stroke();
  }
  // sharp crescent wedge at the leading edge
  const wedgeR = R + (s.width || 13) * 0.5;
  const wedge = Math.min(0.55, s.arc * 0.34) * dir;
  c.beginPath();
  const a0 = lead - wedge;
  c.arc(0, 0, Math.max(8, R - 1), a0, lead, dir < 0);
  c.arc(0, 0, Math.max(4, R - 22), lead, a0, dir > 0);
  c.closePath();
  c.fillStyle = rgba(s.color2 || '#fff2d8', 0.42 * alpha);
  c.fill();
  c.restore();
  // trailing sparks
  if (alpha > 0.2) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const a = lerp(tailAngle, lead, Math.random());
      const rr = R * rand(0.8, 1.05);
      c.fillStyle = rgba(s.color2 || '#ffffff', alpha * rand(0.3, 0.8));
      c.beginPath();
      c.arc(Math.cos(a) * rr, s.y - (s.height || 40) + Math.sin(a) * rr * 0.7, rand(1, 2.8), 0, TAU);
      c.fill();
    }
    c.restore();
  }
}

/* ---------- projectiles (visual portion) ---------- */
function drawProjectile(c, pr, t) {
  const px = pr.x, py = pr.y - 44;
  const ang = Math.atan2(pr.vy, pr.vx);
  c.save();
  if (pr.kind === 'spear') {
    // chain back to the caster
    c.save();
    c.globalAlpha = 0.9;
    const cx = pr.ox, cy = pr.oy - 46;
    const sag = 6 + Math.sin(t * 20) * 2;
    drawChain(c, cx, cy, px, py, '#ffb347', 2.4, sag, t);
    c.restore();
    drawGlow(c, px, py, 34, '#ff7a24', 0.8);
    c.translate(px, py);
    c.rotate(ang);
    // trail
    const grd = linGrad(c, -90, 0, 0, 0, [[0, 'rgba(255,120,30,0)'], [1, 'rgba(255,190,90,0.8)']]);
    c.fillStyle = grd;
    c.beginPath(); c.moveTo(-100, 0); c.lineTo(-8, -6); c.lineTo(-8, 6); c.closePath(); c.fill();
    // shaft
    fillPoly(c, [[-34, -2.2], [12, -2.2], [12, 2.2], [-34, 2.2]], '#5a3320', '#2a140a', 1);
    // barbed head
    glowStroke(c, '#ff9a3c', 12, () => {
      fillPoly(c, [[10, -7], [18, -9], [26, -3], [38, 0], [26, 3], [18, 9], [10, 7], [15, 0]], linGrad(c, 8, -8, 34, 8, [[0, '#fff2c8'], [0.5, '#ffb648'], [1, '#c94a1c']]), '#ffe1a0', 1.3);
    });
    fillEllipse(c, 10, 0, 3, 8, '#ffd166');
    c.restore();
  } else if (pr.kind === 'ice') {
    drawGlow(c, px, py, 30, '#4ed2ff', 0.85);
    c.translate(px, py);
    c.rotate(ang);
    c.fillStyle = linGrad(c, -70, 0, 0, 0, [[0, 'rgba(100,210,255,0)'], [1, 'rgba(200,245,255,0.75)']]);
    c.beginPath(); c.moveTo(-76, 0); c.lineTo(-8, -7); c.lineTo(-8, 7); c.closePath(); c.fill();
    glowStroke(c, '#5bd9ff', 12, () => {
      fillPoly(c, [[-16, 0], [-8, -6], [2, -5], [8, -9], [14, -3], [28, 0], [14, 3], [8, 9], [2, 5], [-8, 6]], linGrad(c, -16, -8, 26, 8, [[0, '#c9f4ff'], [0.45, '#52c8f5'], [1, '#e9fbff']]), '#e8fbff', 1.2);
    });
    strokeLine(c, [[-10, 0], [18, 0]], 'rgba(255,255,255,0.8)', 1.1);
    c.restore();
  } else if (pr.kind === 'fan') {
    drawGlow(c, px, py, 26, '#8fb4ff', 0.7);
    c.translate(px, py);
    c.rotate(pr.spin || t * 18);
    // five curved golden blades
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate((i / 5) * TAU);
      glowStroke(c, '#ffd47a', 8, () => {
        fillPoly(c, [[0, -2.2], [13, -8], [17, 0], [13, 8], [0, 2.2]], linGrad(c, 0, -8, 17, 8, [[0, '#fff2c8'], [0.5, '#e7b45c'], [1, '#8ea8e8']]), '#fff0c0', 0.9);
      });
      c.restore();
    }
    fillEllipse(c, 0, 0, 4.2, 4.2, '#ffe3a1', 0);
    fillEllipse(c, 0, 0, 2.1, 2.1, '#6b3d14', 0);
    c.restore();
  } else if (pr.kind === 'orb') {
    const col = pr.color || '#c17bff';
    drawGlow(c, px, py, 34, col, 0.8);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = rgba(col, 0.28);
    c.beginPath(); c.arc(px - Math.cos(ang) * 12, py - Math.sin(ang) * 12, 10, 0, TAU); c.fill();
    c.fillStyle = rgba(col, 0.16);
    c.beginPath(); c.arc(px - Math.cos(ang) * 24, py - Math.sin(ang) * 24, 8, 0, TAU); c.fill();
    c.fillStyle = radGrad(c, px - 3, py - 3, 0, 14, [[0, '#ffffff'], [0.35, col], [1, 'rgba(20,10,30,0.9)']]);
    c.beginPath(); c.arc(px, py, 10.5, 0, TAU); c.fill();
    c.strokeStyle = rgba('#ffffff', 0.5);
    c.lineWidth = 1.2;
    c.beginPath(); c.arc(px, py, 12 + Math.sin(t * 14 + pr.seed) * 1.5, 0, TAU); c.stroke();
    c.restore();
  } else if (pr.kind === 'soul') {
    const col = pr.color || '#ff4d6a';
    drawGlow(c, px, py, 30, col, 0.85);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = rgba(col, 0.5);
    c.beginPath(); c.ellipse(px - Math.cos(ang) * 10, py - Math.sin(ang) * 10, 8, 8, 0, 0, TAU); c.fill();
    c.fillStyle = radGrad(c, px - 2, py - 2, 0, 12, [[0, '#fff'], [0.45, col], [1, 'rgba(40,0,20,0)']]);
    c.beginPath(); c.arc(px, py, 11, 0, TAU); c.fill();
    c.restore();
  }
  c.restore();
}

/* ---------- actor shadow ---------- */
function drawActorShadow(c, x, y, rx, ry, alpha = 0.5) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(0.58, `rgba(0,0,0,${alpha * 0.7})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.fill();
  c.restore();
}
