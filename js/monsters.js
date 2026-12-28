'use strict';

/* ============================================================
   Dungeon denizens — procedural vector animation
   ============================================================ */
function enemyAtkState(e) {
  const def = e.def;
  if (e.state === 'windup') return { mode: 'wind', k: clamp01(1 - (e.stateT || 0) / Math.max(0.01, e.windDur || def.windup)) };
  if (e.state === 'recover') return { mode: 'recover', k: clamp01(1 - (e.stateT || 0) / Math.max(0.01, e.recDur || def.recover)) };
  if (e.state === 'lunge') return { mode: 'lunge', k: 1 };
  if (e.state === 'pull') return { mode: 'pull', k: 1 };
  return { mode: 'idle', k: 0 };
}
function mixPose(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), a: lerp(a.a, b.a, t) }; }
function twoHandWeaponPose(atk, idle, wind, strike) {
  if (atk.mode === 'wind') return mixPose(idle, wind, easeOutCubic(atk.k));
  if (atk.mode === 'recover' || atk.mode === 'lunge' || atk.mode === 'pull') return mixPose(strike, idle, easeOutCubic(atk.k));
  return idle;
}

/* ---------- small weapons ---------- */
function drawCleaver(c, hx, hy, wa) {
  c.save();
  c.translate(hx, hy);
  c.rotate(wa);
  fillPoly(c, [[-8, -2.2], [2, -2.6], [2, 2.6], [-8, 2.2]], '#3a2418', '#1a0d08', 0.9);
  strokeLine(c, [[-6, 0], [1, 0]], '#8a6a45', 1.1);
  fillPoly(c, [[2, -4], [13, -3.4], [23, -6.5], [27, -1.5], [24, 6.5], [15, 5], [3, 4.5]], linGrad(c, 2, -4, 26, 6, [[0, '#7f6f60'], [0.45, '#a8967d'], [0.72, '#5a4a40'], [1, '#8a7864']]), '#2a201b', 1.1);
  strokeLine(c, [[6, 3.4], [15, 4.2], [22, 5.4]], 'rgba(230,210,180,0.55)', 1.1);
  strokeLine(c, [[18, -3.6], [21, 0.4], [19, 4]], 'rgba(70,30,18,0.55)', 1.2);
  fillEllipse(c, 15, 0.5, 1.5, 1.5, '#3a2a22');
  c.restore();
}

function drawGreatAxe(c, hx, hy, wa, pal) {
  c.save();
  c.translate(hx, hy);
  c.rotate(wa);
  // shaft
  fillPoly(c, [[-16, -3.2], [56, -3.8], [56, 3.8], [-16, 3.2]], linGrad(c, 0, -4, 0, 4, [[0, '#6a4a30'], [0.5, '#3d281a'], [1, '#1d120c']]), '#150c08', 1.1);
  for (let i = -11; i < 50; i += 13) strokeLine(c, [[i, -3], [i + 2, 3]], '#9a744a', 1.1);
  fillPoly(c, [[-17, -4.6], [-10, -4.6], [-10, 4.6], [-17, 4.6]], '#4a3b34', '#1a1210', 1);
  // double axe head
  const g = linGrad(c, 42, -26, 64, 26, [[0, '#d8d4cc'], [0.35, '#87817b'], [0.65, '#4c4542'], [1, '#aaa39a']]);
  c.save();
  c.shadowColor = pal.glow || '#ff5533'; c.shadowBlur = pal.enraged ? 14 : 7;
  fillPoly(c, [[42, -4], [56, -9], [64, -27], [78, -21], [72, -5]], g, '#1c1614', 1.3);
  fillPoly(c, [[42, 4], [56, 9], [64, 27], [78, 21], [72, 5]], g, '#1c1614', 1.3);
  c.restore();
  strokeLine(c, [[72, -22], [65, -9], [62, -4]], 'rgba(255,235,210,0.75)', 1.4);
  strokeLine(c, [[72, 22], [65, 9], [62, 4]], 'rgba(255,235,210,0.75)', 1.4);
  fillEllipse(c, 58, 0, 8, 11, pal.metal || '#5a4a40', 0);
  fillEllipse(c, 58, 0, 4, 6, pal.rust || '#8a3c20', 0);
  fillEllipse(c, 58, 0, 1.8, 2.6, '#241612', 0);
  // spikes on top
  fillPoly(c, [[48, -9], [51, -20], [56, -10]], '#6a5a54', '#1c1614', 1);
  // runes when enraged
  if (pal.enraged) {
    strokeLine(c, [[46, -8], [55, -14], [62, -8]], '#ffb45c', 1.4);
    strokeLine(c, [[46, 8], [55, 14], [62, 8]], '#ffb45c', 1.4);
  }
  c.restore();
}

function drawSoulReaper(c, hx, hy, wa, enraged) {
  c.save();
  c.translate(hx, hy);
  c.rotate(wa);
  // long shaft
  fillPoly(c, [[-22, -3.6], [56, -4.4], [56, 4.4], [-22, 3.6]], linGrad(c, 0, -4, 0, 4, [[0, '#42304c'], [0.45, '#201425'], [1, '#0d0811']]), '#09050d', 1.2);
  for (let i = -16; i < 52; i += 11) strokeLine(c, [[i, -3.3], [i + 2.5, 3.3]], enraged ? '#ff8b6b' : '#c78bff', 1.1);
  fillPoly(c, [[-24, -5.4], [-14, -5.4], [-14, 5.4], [-24, 5.4]], enraged ? '#8a2f36' : '#3f2c56', '#d6a24a', 1.1);
  fillEllipse(c, -19, 0, 2.2, 3.2, '#ffcf7a', 0);
  // spine of blade
  const glow = enraged ? '#ff6a4a' : '#c08cff';
  c.save();
  c.shadowColor = glow; c.shadowBlur = 16;
  const bladeG = linGrad(c, 48, -30, 96, 30, [[0, '#e7d8ff'], [0.3, '#7d5fa8'], [0.55, '#2a1c3c'], [0.8, '#5b3c85'], [1, '#e1c5ff']]);
  // jagged cleaver / scythe
  fillPoly(c, [[46, -5], [58, -13], [64, -30], [76, -24], [70, -36], [88, -28], [98, -6], [92, 7], [99, 16], [84, 24], [74, 38], [66, 22], [56, 13], [46, 5]], bladeG, '#160b21', 1.5);
  c.restore();
  // bright cutting edge
  strokeLine(c, [[98, -6], [92, 7], [99, 16]], '#f5eaff', 1.8);
  strokeLine(c, [[70, -36], [88, -28], [98, -6]], rgba(glow, 0.95), 1.5);
  // inner runes
  strokeLine(c, [[54, -4], [62, -10], [68, -2], [76, -8]], enraged ? '#ffb097' : '#e3ccff', 1.5);
  strokeLine(c, [[56, 6], [64, 12], [72, 6]], enraged ? '#ffb097' : '#e3ccff', 1.3);
  // horned crossguard skull
  fillPoly(c, [[44, -10], [50, -17], [56, -10], [56, 10], [50, 17], [44, 10]], '#30203c', '#d6a24a', 1.2);
  fillEllipse(c, 50, -4, 2, 2.4, enraged ? '#ffd0a0' : '#d9b3ff', 0);
  fillEllipse(c, 50, 4, 2, 2.4, enraged ? '#ffd0a0' : '#d9b3ff', 0);
  // floating soul wisps when enraged
  if (enraged) {
    for (let i = 0; i < 4; i++) {
      const px = 72 + Math.sin(performance.now() * 0.006 + i * 2) * 8;
      const py = -20 + i * 12 + Math.cos(performance.now() * 0.005 + i) * 5;
      drawGlow(c, px, py, 10, '#ff7a5c', 0.7);
    }
  }
  c.restore();
}

/* ============================================================
   THRALL
   ============================================================ */
function drawThrall(c, e, t) {
  const atk = enemyAtkState(e);
  const kneeling = e.state === 'finish';
  const kneel = kneeling ? 1 : 0;
  const move = (e.state === 'chase' || e.state === 'idle') ? clamp01(Math.hypot(e.vx, e.vy) / 110) : 0;
  const ph = e.walkPhase || 0;
  const bob = Math.sin(ph * 2) * 2.2 * move + Math.sin(t * 2.5 + e.seed) * 0.7;
  const windCrouch = atk.mode === 'wind' ? easeOutCubic(atk.k) : 0;
  const hipY = -27 + kneel * 14 + bob + windCrouch * 2;
  const shY = hipY - 23 + kneel * 3;
  const headX = 5 + kneel * 2, headY = shY - 12 + kneel * 5;
  const stride = Math.sin(ph) * 8 * move;
  const stance = (atk.mode !== 'idle' || kneeling) ? 1 : 0;

  // arms pose
  const idle = { x: 16, y: hipY - 2, a: -0.9 };
  const wind = { x: 3, y: shY - 19, a: -2.45 };
  const strike = { x: 32, y: hipY + 5, a: 0.82 };
  let hand;
  if (atk.mode === 'wind') hand = mixPose(idle, wind, easeOutCubic(atk.k));
  else if (atk.mode === 'recover' || atk.mode === 'lunge' || atk.mode === 'pull') hand = mixPose(strike, idle, easeOutCubic(atk.k));
  else hand = idle;
  if (kneeling) hand = { x: 24, y: hipY + 12, a: 0.55 };
  const off = { x: -15 - kneel * 3, y: shY + 11 + kneel * 12 + Math.sin(t * 2.6 + e.seed) * 1.2 };

  // ragged back cloth
  const sway = Math.sin(t * 2.3 + e.seed) * 2 + 2;
  fillPoly(c, [[-11, shY + 3], [-19 - sway, -6], [-11 - sway * 0.6, -2], [-7, -10], [-1, -4], [1, shY + 8]], '#241614', '#120b0a', 1);

  // back arm
  const osx = -10, osy = shY + 4;
  limb(c, osx, osy, (osx + off.x) / 2 - 3, (osy + off.y) / 2 + 2, off.x, off.y, '#51473e', 6.2);
  fillEllipse(c, off.x, off.y, 3.6, 3.2, '#898373');
  strokeLine(c, [[off.x - 2, off.y + 1], [off.x + 2, off.y + 2]], '#2a221d', 1.2);

  // legs (bent, clawed)
  const legColor = '#2c241f';
  const legHi = '#3c322b';
  const footL = { x: -11 - stance * 4 + stride, y: 0 };
  const footR = { x: 10 + stance * 4 - stride, y: 0 };
  [[-5, footL, true], [5, footR, false]].forEach(([hx0, foot, back]) => {
    const hx = hx0, hy = hipY;
    const kx = foot.x * 0.45 - 5 + (back ? -2 : 2) + kneel * 3, ky = lerp(hy, foot.y, 0.52) + kneel * 3;
    limb(c, hx, hy, kx, ky, foot.x - 2, foot.y - 3, back ? '#221b18' : legColor, 7.5);
    limb(c, kx, ky, lerp(kx, foot.x, 0.5), lerp(ky, foot.y, 0.5), foot.x, foot.y - 1, back ? '#2a211d' : legHi, 6);
    fillPoly(c, [[foot.x - 5, foot.y - 4], [foot.x + 5, foot.y - 4], [foot.x + 10, foot.y + 1], [foot.x - 5, foot.y + 1]], '#1a1412', '#090707', 0.8);
    // wrap
    strokeLine(c, [[lerp(kx, foot.x, 0.38), lerp(ky, foot.y, 0.38) - 2], [lerp(kx, foot.x, 0.58), lerp(ky, foot.y, 0.58) - 2]], '#7b5f43', 1.3);
  });

  // torso: ragged leather tunic over sunken chest
  c.fillStyle = linGrad(c, -11, shY, 12, hipY, [[0, '#4b3328'], [0.5, '#33221c'], [1, '#1f1513']]);
  c.beginPath();
  c.moveTo(-12, shY + 2);
  c.quadraticCurveTo(-15, shY + 13, -9, hipY + 1);
  c.lineTo(9, hipY + 1);
  c.quadraticCurveTo(14, shY + 13, 13, shY + 3);
  c.quadraticCurveTo(4, shY - 4, -12, shY + 2);
  c.fill();
  // exposed pale rib cage patch
  fillPoly(c, [[-4, shY + 6], [5, shY + 4], [8, shY + 14], [2, shY + 17], [-5, shY + 13]], 'rgba(150,146,126,0.6)', 'rgba(30,24,20,0.5)', 0.8);
  strokeLine(c, [[-2, shY + 8], [5, shY + 7]], '#5a4c40', 1);
  strokeLine(c, [[-2, shY + 11], [6, shY + 10]], '#5a4c40', 1);
  strokeLine(c, [[-1, shY + 14], [5, shY + 13]], '#5a4c40', 1);
  // rope belt + hanging rag
  strokeLine(c, [[-9, hipY - 1], [9, hipY - 1]], '#8a6b45', 2.6);
  fillPoly(c, [[-6, hipY + 1], [-2, hipY + 1], [-4 - sway * 0.4, hipY + 13], [-8, hipY + 9]], '#3a2820');
  // torn hem
  fillPoly(c, [[-9, hipY], [10, hipY - 1], [11, hipY + 4], [6, hipY + 7], [3, hipY + 3], [-1, hipY + 7], [-5, hipY + 3], [-9, hipY + 5]], '#2b1c18', '#130c0b', 0.9);
  // shoulder rag tufts
  fillPoly(c, [[-13, shY + 2], [-10, shY - 5], [-5, shY], [-2, shY + 4]], '#3e2c24', '#1a110f', 0.8);
  fillPoly(c, [[8, shY + 1], [13, shY - 4], [16, shY + 4], [10, shY + 6]], '#453128', '#1a110f', 0.8);

  // hood / head
  c.fillStyle = linGrad(c, headX - 10, headY - 10, headX + 9, headY + 10, [[0, '#493328'], [0.55, '#2a1c18'], [1, '#120c0b']]);
  c.beginPath();
  c.moveTo(headX - 2, headY - 12 - kneel * 2);
  c.quadraticCurveTo(headX + 11, headY - 10, headX + 11, headY + 2);
  c.quadraticCurveTo(headX + 9, headY + 11, headX + 1, headY + 12);
  c.quadraticCurveTo(headX - 10, headY + 10, headX - 11, headY + 1);
  c.quadraticCurveTo(headX - 11, headY - 9, headX - 2, headY - 12 - kneel * 2);
  c.fill();
  fillPoly(c, [[headX - 5, headY - 11], [headX - 10, headY - 17], [headX + 2, headY - 11]], '#2a1c18');
  // pale face
  fillPoly(c, [[headX - 6, headY - 4], [headX + 7, headY - 4], [headX + 6, headY + 6], [headX + 2, headY + 10], [headX - 4, headY + 7]], linGrad(c, 0, headY - 4, 0, headY + 10, [[0, '#a29e8a'], [0.6, '#868472'], [1, '#5c5e52']]), '#2a2a24', 0.9);
  // brow + nose cavity
  fillPoly(c, [[headX - 7, headY - 2], [headX + 1, headY + 0.5], [headX + 8, headY - 2.5], [headX + 5, headY + 2], [headX - 5, headY + 2]], '#211b17');
  fillPoly(c, [[headX + 1, headY + 2.5], [headX + 3, headY + 5], [headX - 0.5, headY + 5]], '#1b1614');
  // jaw lines
  strokeLine(c, [[headX - 3, headY + 6], [headX + 5, headY + 5.5]], '#2c2a24', 1.1);
  for (let i = 0; i < 4; i++) strokeLine(c, [[headX - 1 + i * 2, headY + 5], [headX - 0.5 + i * 2, headY + 8]], '#d8d2b6', 1);
  // eyes
  c.save(); c.shadowColor = '#ff3d2a'; c.shadowBlur = 9; c.fillStyle = '#ffb08a';
  const eyeY = headY - 0.4 + (kneel ? 1.5 : 0);
  fillEllipse(c, headX - 2.6, eyeY, 1.8, 1.2, '#ffb08a', 0.2);
  fillEllipse(c, headX + 4.4, eyeY - 0.4, 1.8, 1.2, '#ffb08a', -0.2);
  c.restore();

  // front arm + cleaver
  const sx = 10, sy = shY + 4;
  const ex = lerp(sx, hand.x, 0.5) + 3, ey = lerp(sy, hand.y, 0.5) + 4;
  limb(c, sx, sy, ex, ey, hand.x, hand.y, '#564c42', 7.2);
  limb(c, ex, ey, hand.x, hand.y, '#6a5f52', 6.2);
  strokeLine(c, [[lerp(ex, hand.x, 0.35), lerp(ey, hand.y, 0.35) - 1], [hand.x, hand.y]], '#3a2a20', 6.4);
  fillEllipse(c, hand.x, hand.y, 3.8, 3.6, '#8d8876');
  strokeLine(c, [[hand.x - 2, hand.y + 1.5], [hand.x + 2, hand.y + 2.2]], '#2a221d', 1.2);
  drawCleaver(c, hand.x, hand.y, hand.a);
}

/* ============================================================
   CRYPT HOUND
   ============================================================ */
function drawHound(c, e, t) {
  const atk = enemyAtkState(e);
  const kneeling = e.state === 'finish';
  const move = (e.state === 'chase' || e.state === 'idle') ? clamp01(Math.hypot(e.vx, e.vy) / 150) : 0;
  const ph = e.walkPhase || 0;
  const lunge = atk.mode === 'lunge';
  const windK = atk.mode === 'wind' ? easeOutCubic(atk.k) : 0;
  const down = kneeling ? 12 : 0;
  const bob = Math.sin(ph * 2) * 2.2 * move + Math.sin(t * 2.6 + e.seed) * 0.7;
  const bodyY = -27 + bob + windK * 5 + (lunge ? -3 : 0) + down;
  const stretch = lunge ? 8 : 0;
  const headDrop = windK * 4 + (kneeling ? 10 : 0);

  // tail
  const sw = Math.sin(t * 5.5 + e.seed) * 5;
  c.strokeStyle = '#1d1413'; c.lineWidth = 5.5; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-28 - stretch, bodyY - 1);
  c.quadraticCurveTo(-42 - stretch, bodyY - 9 + sw * 0.4, -47 - stretch, bodyY - 17 + sw);
  c.stroke();
  c.strokeStyle = '#3a2824'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-29 - stretch, bodyY - 2.5); c.quadraticCurveTo(-42 - stretch, bodyY - 10 + sw * 0.4, -46 - stretch, bodyY - 16 + sw); c.stroke();

  // back legs
  const legPairs = [[-19, true, 0], [-12, false, Math.PI], [15, true, Math.PI], [22, false, 0]];
  for (let i = 3; i >= 0; i--) {
    const [bx, back, offPh] = legPairs[i];
    const stride = Math.sin(ph * 1.6 + offPh) * 8 * move;
    const x0 = bx - stretch * (back ? 0.9 : 0.15);
    const footX = x0 + stride + (lunge ? (back ? -12 : 10) : 0) + (kneeling ? (back ? -6 : 2) : 0);
    const kneeX = x0 + 2 + stride * 0.4 + (lunge ? (back ? -4 : 6) : 0);
    const kneeY = bodyY + 12;
    limb(c, x0, bodyY + 3, kneeX, kneeY, footX, -1, back ? '#150e0e' : '#1e1514', 7);
    limb(c, kneeX, kneeY, lerp(kneeX, footX, 0.5), lerp(kneeY, 0, 0.5), footX, -1, back ? '#1b1312' : '#281b19', 5.6);
    fillPoly(c, [[footX - 4, -2], [footX + 6, -2], [footX + 8, 1], [footX - 4, 1]], '#0e0a0a');
    strokeLine(c, [[footX + 8, 0], [footX + 12, 1]], '#cdbfa6', 1.4);
  }

  // body
  c.fillStyle = linGrad(c, 0, bodyY - 16, 0, bodyY + 12, [[0, '#39231f'], [0.45, '#211514'], [1, '#0f0b0c']]);
  c.beginPath();
  c.moveTo(-31 - stretch, bodyY - 2);
  c.bezierCurveTo(-26 - stretch, bodyY - 15, -8, bodyY - 17, 4, bodyY - 13);
  c.bezierCurveTo(15, bodyY - 16, 26, bodyY - 12, 29, bodyY - 2);
  c.bezierCurveTo(27, bodyY + 9, 12, bodyY + 13, 0, bodyY + 11);
  c.bezierCurveTo(-14, bodyY + 14, -28, bodyY + 9, -31 - stretch, bodyY - 2);
  c.fill();
  // ribcage glow cracks
  strokeLine(c, [[-12, bodyY - 6], [-7, bodyY + 2], [-10, bodyY + 8]], 'rgba(255,96,40,0.5)', 1.5);
  strokeLine(c, [[-3, bodyY - 8], [2, bodyY + 1], [-1, bodyY + 8]], 'rgba(255,96,40,0.38)', 1.4);
  strokeLine(c, [[6, bodyY - 8], [10, bodyY], [7, bodyY + 7]], 'rgba(255,96,40,0.32)', 1.3);
  // shoulder highlight
  strokeLine(c, [[-24, bodyY - 7], [-12, bodyY - 11]], 'rgba(255,150,90,0.14)', 2.4);
  // spine bone spikes
  const spikes = [[-22, 10], [-12, 14], [-1, 15], [10, 12], [19, 9]];
  spikes.forEach(([sx, sh], i) => {
    fillPoly(c, [[sx - 4 - stretch * 0.5, bodyY - 11], [sx - 3 + (lunge ? -5 : -2) - stretch * 0.5, bodyY - 11 - sh - (windK > 0.5 ? 4 : 0)], [sx + 3 - stretch * 0.5, bodyY - 12]], linGrad(c, 0, bodyY - 26, 0, bodyY - 11, [[0, '#e7dcc2'], [1, '#8a7b65']]), '#2a201c', 0.8);
  });

  // neck + head
  const hx0 = 25 - stretch * 0.5, hy0 = bodyY - 7 + headDrop * 0.3;
  const headX = hx0 + 10 + (lunge ? 5 : 0), headY = hy0 - 3 + headDrop;
  // neck fill
  fillPoly(c, [[hx0 - 4, bodyY - 6], [headX - 4, headY - 4], [headX - 1, headY + 7], [hx0 + 2, bodyY + 3]], '#211514');
  // mouth interior
  const jawA = 0.1 + (lunge ? 0.52 : 0) + windK * 0.26 + (kneeling ? 0.12 : 0) + Math.max(0, Math.sin(t * 3 + e.seed)) * 0.03;
  // lower jaw (rotated down)
  c.save();
  c.translate(headX - 2, headY + 3);
  c.rotate(jawA);
  fillPoly(c, [[-4, -1], [14, -1], [21, 2], [18, 6], [4, 6], [-4, 4]], '#2a1917', '#0e0909', 1);
  for (let i = 0; i < 5; i++) fillPoly(c, [[2 + i * 3.6, -1], [4 + i * 3.6, -5.5], [6 + i * 3.6, -1]], '#e7dcc4');
  c.restore();
  // mouth glow if open
  if (jawA > 0.3) drawGlow(c, headX + 8, headY + 5, 14, '#ff5b2a', clamp01((jawA - 0.2) * 1.8));
  // skull upper
  c.fillStyle = linGrad(c, headX - 8, headY - 9, headX + 16, headY + 8, [[0, '#3d2822'], [0.55, '#251816'], [1, '#120c0c']]);
  c.beginPath();
  c.moveTo(headX - 7, headY - 4);
  c.quadraticCurveTo(headX, headY - 12, headX + 8, headY - 7);
  c.lineTo(headX + 20, headY - 1);
  c.lineTo(headX + 22, headY + 3);
  c.lineTo(headX + 8, headY + 4);
  c.lineTo(headX - 3, headY + 3);
  c.closePath();
  c.fill();
  // upper teeth
  for (let i = 0; i < 5; i++) fillPoly(c, [[headX + 5 + i * 3.4, headY + 3], [headX + 6.8 + i * 3.4, headY + 8], [headX + 8.8 + i * 3.4, headY + 3]], '#e7dcc4');
  // ear / horn spikes
  fillPoly(c, [[headX - 6, headY - 5], [headX - 11, headY - 15], [headX - 1, headY - 8]], '#33211d', '#100b0b', 0.9);
  fillPoly(c, [[headX + 1, headY - 8], [headX - 1, headY - 18], [headX + 7, headY - 9]], '#3a2520', '#100b0b', 0.9);
  // eye
  c.save(); c.shadowColor = '#ff5a1f'; c.shadowBlur = 10;
  fillPoly(c, [[headX + 3, headY - 3], [headX + 10, headY - 4], [headX + 8, headY - 0.5], [headX + 4, headY - 0.5]], kneelOrDead(e) ? '#7a2a18' : '#ffd27a');
  c.restore();
  // collar spikes
  strokeLine(c, [[headX - 6, headY + 6], [headX - 2, headY + 11]], '#5b2924', 2.2);
  c.strokeStyle = '#1d1515'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(headX - 9, headY + 7); c.quadraticCurveTo(headX - 3, headY + 19, headX + 5, headY + 11); c.stroke();
}
function kneelOrDead(e) { return e.state === 'finish' || e.state === 'dead'; }

/* ============================================================
   BONE ACOLYTE
   ============================================================ */
function drawAcolyte(c, e, t) {
  const atk = enemyAtkState(e);
  const broken = e.state === 'finish';
  const move = (e.state === 'chase' || e.state === 'idle') ? clamp01(Math.hypot(e.vx, e.vy) / 90) : 0;
  const ph = e.walkPhase || 0;
  const floatY = -9 + Math.sin(t * 2.2 + e.seed) * 2.6 + (broken ? 5 : 0);
  const bob = Math.sin(ph * 2) * 1.2 * move;
  const hipY = -29 + floatY + bob;
  const shY = hipY - 28;
  const headY = shY - 12;
  const sway = Math.sin(t * 2.2 + e.seed) * 2.4;

  // ghostly glow under
  drawGlow(c, 0, -4, 34, '#8a5cff', 0.32);
  strokeEllipse(c, 0, -3, 24, 7, 'rgba(160,120,255,0.22)', 1.2);

  // robe silhouette
  c.fillStyle = linGrad(c, 0, shY, 0, -2, [[0, '#4a3974'], [0.38, '#2e2350'], [0.75, '#1c1636'], [1, '#110e22']]);
  c.beginPath();
  c.moveTo(-11, shY + 2);
  c.quadraticCurveTo(-15, shY + 20, -22 + sway * 0.5, -8);
  c.quadraticCurveTo(-17 + sway, -2, -12 + sway, -9 + Math.sin(t * 4 + e.seed) * 2);
  c.quadraticCurveTo(-6 + sway * 0.6, -3, 0, -10);
  c.quadraticCurveTo(6 + sway * 0.8, -4, 11 + sway, -8);
  c.quadraticCurveTo(16 + sway * 0.6, -3, 22 + sway * 0.5, -9);
  c.quadraticCurveTo(15, shY + 20, 11, shY + 2);
  c.quadraticCurveTo(0, shY - 4, -11, shY + 2);
  c.closePath();
  c.fill();
  if (broken) c.globalAlpha = 0.85;

  // robe folds + gold trim
  strokeLine(c, [[-5, shY + 8], [-11 + sway * 0.5, -10]], 'rgba(140,120,230,0.28)', 1.3);
  strokeLine(c, [[2, shY + 9], [1 + sway * 0.4, -10]], 'rgba(140,120,230,0.22)', 1.2);
  strokeLine(c, [[7, shY + 8], [12 + sway * 0.4, -11]], 'rgba(140,120,230,0.2)', 1.2);
  // front stole
  fillPoly(c, [[-3, shY + 5], [4, shY + 5], [5 + sway * 0.5, -7], [1 + sway * 0.5, -13], [-3 + sway * 0.5, -7]], '#1a1438', '#c8a253', 0.9);
  // rune on stole
  strokeLine(c, [[0, shY + 13], [0, shY + 26]], '#8fe8ff', 1.4);
  strokeLine(c, [[-3, shY + 18], [3, shY + 21]], '#8fe8ff', 1.4);
  // rope belt
  strokeLine(c, [[-10, hipY - 4], [10, hipY - 4]], '#c8a253', 2.3);
  fillEllipse(c, 0, hipY - 1, 3.2, 3.8, '#6b4dc4', 0);
  fillEllipse(c, 0, hipY - 1, 1.6, 2, '#d7c4ff', 0);

  // back skeletal arm
  const offIdle = { x: -19, y: shY + 16 }, offWind = { x: -22, y: shY + 5 };
  const off = atk.mode === 'wind' ? { x: lerp(offIdle.x, offWind.x, atk.k), y: lerp(offIdle.y, offWind.y, atk.k) } : offIdle;
  limb(c, -10, shY + 5, -16, shY + 12, off.x, off.y, '#a8a08c', 3.6);
  fillEllipse(c, off.x, off.y, 3.4, 3.6, '#c9c1aa');
  strokeLine(c, [[off.x - 2, off.y + 2], [off.x - 4, off.y + 7]], '#a8a08c', 1.6);
  strokeLine(c, [[off.x + 0.5, off.y + 2], [off.x, off.y + 8]], '#a8a08c', 1.6);
  // little soul flame in back hand
  drawGlow(c, off.x, off.y - 5, 12, '#b38cff', 0.55);
  fillEllipse(c, off.x - 0.5, off.y - 6, 2.6, 4.2, 'rgba(210,190,255,0.85)', 0);

  // hood
  c.fillStyle = linGrad(c, -10, headY - 12, 10, headY + 10, [[0, '#5a468c'], [0.5, '#34265a'], [1, '#18112e']]);
  c.beginPath();
  c.moveTo(0, headY - 14);
  c.quadraticCurveTo(12, headY - 11, 11, headY + 2);
  c.quadraticCurveTo(9, headY + 11, 0, headY + 12);
  c.quadraticCurveTo(-10, headY + 11, -11, headY + 1);
  c.quadraticCurveTo(-12, headY - 11, 0, headY - 14);
  c.fill();
  fillPoly(c, [[-2, headY - 12], [-7, headY - 20], [4, headY - 12]], '#2f2352');
  // hood rim
  strokeLine(c, [[-9, headY - 3], [-8, headY + 6], [-2, headY + 11]], 'rgba(200,162,83,0.7)', 1.5);
  strokeLine(c, [[9, headY - 3], [8, headY + 6], [2, headY + 11]], 'rgba(200,162,83,0.55)', 1.5);
  // void face
  c.fillStyle = '#090612';
  c.beginPath();
  c.ellipse(0.5, headY + 2, 7, 8.2, 0, 0, TAU);
  c.fill();
  // glowing eyes
  const eyeCol = broken ? '#6b7a9a' : '#9ff5ff';
  c.save(); c.shadowColor = '#6fd6ff'; c.shadowBlur = 10; c.fillStyle = eyeCol;
  fillEllipse(c, -2.6, headY + 0.4, 1.7, 2.4, eyeCol, 0.2);
  fillEllipse(c, 3.4, headY + 0.4, 1.7, 2.4, eyeCol, -0.2);
  if (!broken) { fillEllipse(c, -2.2, headY - 0.2, 0.6, 0.8, '#fff'); fillEllipse(c, 3.8, headY - 0.2, 0.6, 0.8, '#fff'); }
  c.restore();

  // staff + front arm
  const idle = { x: 19, y: shY + 15, a: 0.14 };
  const wind = { x: 22, y: shY - 2, a: -0.22 };
  const cast = { x: 29, y: shY + 8, a: 0.56 };
  let hand;
  if (atk.mode === 'wind') hand = mixPose(idle, wind, easeOutCubic(atk.k));
  else if (atk.mode === 'recover' || atk.mode === 'lunge') hand = mixPose(cast, idle, easeOutCubic(atk.k));
  else hand = broken ? { x: 20, y: hipY + 8, a: 0.6 } : idle;
  // staff
  const staffLen = 64;
  const topX = hand.x + Math.sin(hand.a) * staffLen;
  const topY = hand.y - Math.cos(hand.a) * staffLen;
  const botX = hand.x - Math.sin(hand.a) * 18;
  const botY = hand.y + Math.cos(hand.a) * 18;
  strokeLine(c, [[botX, botY], [topX, topY]], '#3d2d4e', 4.2);
  strokeLine(c, [[botX + 1, botY], [topX + 1, topY]], '#7e62ab', 1.2);
  // bones tied to staff
  strokeLine(c, [[lerp(botX, topX, 0.28), lerp(botY, topY, 0.28)], [lerp(botX, topX, 0.36), lerp(botY, topY, 0.36)]], '#c9c1aa', 5);
  // orb / skull
  const orbGlow = (atk.mode === 'wind' ? 1.5 : 1) * (broken ? 0.35 : 1);
  const orbCol = broken ? '#6b7a9a' : (e.variant === 1 ? '#ff9b6b' : '#b38cff');
  drawGlow(c, topX, topY - 4, 20 * orbGlow, orbCol, 0.85);
  c.save();
  c.shadowColor = orbCol; c.shadowBlur = 12 * orbGlow;
  fillEllipse(c, topX, topY - 4, 6.4, 7.2, orbCol, 0);
  fillEllipse(c, topX - 0.6, topY - 5.5, 4.4, 4.6, '#f1e8ff', 0);
  c.restore();
  fillPoly(c, [[topX - 6, topY - 4], [topX - 11, topY - 9], [topX - 5, topY - 8]], '#d8cfb7');
  fillPoly(c, [[topX + 6, topY - 4], [topX + 11, topY - 9], [topX + 5, topY - 8]], '#d8cfb7');
  fillEllipse(c, topX - 2, topY - 4, 1.2, 1.5, '#2a123f', 0);
  fillEllipse(c, topX + 2, topY - 4, 1.2, 1.5, '#2a123f', 0);
  // arm
  limb(c, 10, shY + 5, 15, shY + 12, hand.x, hand.y, '#b1a892', 4.2);
  // sleeve drape
  fillPoly(c, [[6, shY + 3], [15, shY + 6], [13, shY + 22], [8 + sway * 0.3, shY + 30], [6, shY + 16]], '#35285f', '#170f33', 1);
  strokeLine(c, [[8, shY + 20], [10, shY + 28]], 'rgba(200,162,83,0.7)', 1.2);
  fillEllipse(c, hand.x, hand.y, 3.5, 3.7, '#d2cab4');
  strokeLine(c, [[hand.x - 2, hand.y + 2], [hand.x - 2, hand.y + 7]], '#b1a892', 1.6);
  strokeLine(c, [[hand.x + 1.5, hand.y + 2], [hand.x + 2, hand.y + 7]], '#b1a892', 1.6);
}

/* ============================================================
   IRON BRUTE
   ============================================================ */
function bigArmoredLeg(c, hx, hipY, foot, back, pal) {
  const kx = lerp(hx, foot.x, 0.5) + (foot.y < -2 ? 5 : 2.5) + (foot.x > hx ? 2 : -2);
  const ky = lerp(hipY, foot.y, 0.52);
  limb(c, hx, hipY, kx, ky, lerp(kx, foot.x, 0.35), lerp(ky, foot.y, 0.35), back ? pal.dark : pal.mid, 20);
  limb(c, kx, ky, lerp(kx, foot.x, 0.55), lerp(ky, foot.y, 0.55), foot.x, foot.y - 8, back ? pal.mid : pal.light, 17);
  // knee plate
  fillPoly(c, [[kx - 9, ky - 6], [kx + 2, ky - 11], [kx + 10, ky - 4], [kx + 7, ky + 9], [kx - 5, ky + 10], [kx - 10, ky + 2]], linGrad(c, kx - 9, ky - 10, kx + 8, ky + 8, [[0, pal.light], [0.55, pal.mid], [1, pal.dark]]), pal.trim, 1.3);
  fillEllipse(c, kx, ky, 2.5, 2.5, pal.rivet || '#cfc5b2');
  // greave highlight
  strokeLine(c, [[kx + 3, ky + 9], [lerp(kx, foot.x, 0.4), lerp(ky, foot.y, 0.4)]], 'rgba(255,255,255,0.11)', 3);
  // heavy boot
  fillPoly(c, [[foot.x - 13, foot.y - 12], [foot.x + 12, foot.y - 12], [foot.x + 20, foot.y + 4], [foot.x + 14, foot.y + 9], [foot.x - 15, foot.y + 9], [foot.x - 18, foot.y + 2]], linGrad(c, 0, foot.y - 12, 0, foot.y + 9, [[0, pal.mid], [1, pal.dark]]), pal.trimDark || '#1a1214', 1.4);
  fillEllipse(c, foot.x + 10, foot.y - 3, 3, 3, pal.trim);
}

function drawBigArmPauldron(c, x, y, r, pal, flip) {
  c.save();
  c.translate(x, y);
  c.scale(flip ? -1 : 1, 1);
  // bone spike
  fillPoly(c, [[-2, -r * 0.55], [r * 0.1, -r * 1.75], [r * 0.62, -r * 0.62]], linGrad(c, 0, -r * 1.7, 0, -r * 0.5, [[0, '#f1e5c9'], [1, '#87735f']]), '#22181a', 1.2);
  fillPoly(c, [[r * 0.36, -r * 0.55], [r * 0.72, -r * 1.28], [r * 0.92, -r * 0.4]], linGrad(c, 0, -r * 1.3, 0, -r * 0.4, [[0, '#d8c8aa'], [1, '#6f5a4a']]), '#22181a', 1.1);
  // dome
  c.fillStyle = linGrad(c, -r, -r, r, r, [[0, pal.light], [0.5, pal.mid], [1, pal.dark]]);
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.82, 0, Math.PI, TAU);
  c.quadraticCurveTo(r * 0.8, r * 0.5, 0, r * 0.42);
  c.quadraticCurveTo(-r * 0.8, r * 0.5, -r, 0);
  c.fill();
  c.strokeStyle = pal.trim; c.lineWidth = 1.7; c.stroke();
  // rim highlight
  c.beginPath(); c.ellipse(-r * 0.12, -r * 0.3, r * 0.62, r * 0.3, -0.15, Math.PI * 1.05, Math.PI * 1.75); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2.6; c.stroke();
  // rivets
  [-0.6, -0.1, 0.45].forEach((ux, i) => fillEllipse(c, r * ux, r * 0.2, 2.1, 2.1, pal.rivet || '#c9bfae'));
  c.restore();
}

function drawHornedHelm(c, x, y, pal, enraged, crown) {
  // horns
  const hg = linGrad(c, 0, -34, 0, 0, [[0, pal.hornLight || '#efe2c6'], [0.55, pal.horn || '#9a836b'], [1, '#3f312d']]);
  c.save();
  if (crown) {
    // grand crown horns
    c.fillStyle = hg; c.strokeStyle = '#241a18'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x - 15, y - 13); c.bezierCurveTo(x - 35, y - 20, x - 42, y - 42, x - 29, y - 56); c.bezierCurveTo(x - 34, y - 38, x - 27, y - 24, x - 10, y - 18); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + 15, y - 13); c.bezierCurveTo(x + 35, y - 20, x + 42, y - 42, x + 29, y - 56); c.bezierCurveTo(x + 34, y - 38, x + 27, y - 24, x + 10, y - 18); c.closePath(); c.fill(); c.stroke();
    // secondary spikes
    fillPoly(c, [[x - 6, y - 24], [x - 2, y - 42], [x + 4, y - 24]], hg, '#241a18', 1.2);
    fillPoly(c, [[x + 9, y - 23], [x + 17, y - 38], [x + 17, y - 19]], hg, '#241a18', 1.2);
    fillPoly(c, [[x - 13, y - 22], [x - 22, y - 37], [x - 3, y - 24]], hg, '#241a18', 1.2);
  } else {
    fillPoly(c, [[x - 13, y - 8], [x - 25, y - 22], [x - 31, y - 36], [x - 22, y - 26], [x - 8, y - 15]], hg, '#241a18', 1.4);
    fillPoly(c, [[x + 13, y - 8], [x + 25, y - 22], [x + 31, y - 36], [x + 22, y - 26], [x + 8, y - 15]], hg, '#241a18', 1.4);
  }
  c.restore();
  // helm body
  c.fillStyle = linGrad(c, x - 15, y - 18, x + 16, y + 20, [[0, pal.light], [0.45, pal.mid], [1, pal.dark]]);
  c.beginPath();
  c.moveTo(x - 14, y - 8);
  c.quadraticCurveTo(x, y - 23, x + 14, y - 8);
  c.lineTo(x + 16, y + 8);
  c.quadraticCurveTo(x + 12, y + 19, x, y + 22);
  c.quadraticCurveTo(x - 12, y + 19, x - 16, y + 8);
  c.closePath();
  c.fill();
  c.strokeStyle = pal.trim; c.lineWidth = 1.6; c.stroke();
  // crown band
  fillPoly(c, [[x - 15, y - 8], [x, y - 14], [x + 15, y - 8], [x + 14, y - 4], [x, y - 9], [x - 14, y - 4]], crown ? '#e2b45f' : pal.trim, '#2a1a12', 0.9);
  // eye slit
  fillPoly(c, [[x - 12, y - 4.5], [x - 2, y - 1.5], [x + 2, y - 1.5], [x + 12, y - 4.5], [x + 11, y + 1], [x + 2, y + 2], [x - 2, y + 2], [x - 11, y + 1]], '#07060a');
  // glowing eyes
  c.save();
  c.shadowColor = enraged ? '#ff5a4a' : (crown ? '#c997ff' : '#ff5a3a');
  c.shadowBlur = 11;
  const ec = enraged ? '#ffd0c0' : (crown ? '#e7d2ff' : '#ffb18a');
  if (crown) {
    fillPoly(c, [[x - 9.5, y - 2.6], [x - 3, y - 1.2], [x - 4.4, y + 1], [x - 9, y + 0.4]], ec);
    fillPoly(c, [[x + 3, y - 1.2], [x + 9.4, y - 2.6], [x + 9, y + 0.4], [x + 4.4, y + 1]], ec);
    fillEllipse(c, x - 6, y + 5.5, 1.3, 1.6, crown ? '#c997ff' : '#ffd0c0');
    fillEllipse(c, x + 6, y + 5.5, 1.3, 1.6, crown ? '#c997ff' : '#ffd0c0');
  } else {
    fillEllipse(c, x - 5.5, y - 0.8, 2.8, 1.5, ec, 0.15);
    fillEllipse(c, x + 5.5, y - 0.8, 2.8, 1.5, ec, -0.15);
  }
  c.restore();
  // helm ridge + breathing holes
  strokeLine(c, [[x, y - 15], [x, y - 6]], pal.trim, 2);
  if (crown) {
    fillEllipse(c, x, y + 8, 4.2, 5.2, enraged ? '#ff6a4a' : '#a476e8', 0);
    fillEllipse(c, x - 0.5, y + 10, 2, 2.6, '#160a22', 0);
    fillPoly(c, [[x - 8, y + 9], [x + 8, y + 9], [x + 5, y + 19], [x, y + 22], [x - 5, y + 19]], '#0c0810');
    for (let i = 0; i < 5; i++) fillPoly(c, [[x - 6 + i * 2.9, y + 9], [x - 4.7 + i * 2.9, y + 14.5], [x - 3.4 + i * 2.9, y + 9]], '#e7dcc4');
  } else {
    for (let i = 0; i < 3; i++) fillEllipse(c, x - 5 + i * 5, y + 9, 1.4, 2, '#0b080b');
    fillPoly(c, [[x - 9, y + 12], [x + 9, y + 13], [x + 6, y + 17], [x - 6, y + 17]], '#0d0a0c');
    for (let i = 0; i < 4; i++) strokeLine(c, [[x - 6 + i * 4, y + 12.5], [x - 6 + i * 4, y + 17]], '#9b8f80', 1.3);
  }
}

const BRUTE_PAL = { dark: '#1b181e', mid: '#38323c', light: '#625a66', trim: '#9a6a3d', trimDark: '#120d10', rivet: '#d6a75c', horn: '#a28a6c', hornLight: '#f0dfbd' };
const BOSS_PAL = { dark: '#120c18', mid: '#2b1e37', light: '#5c4674', trim: '#e0aa50', trimDark: '#0c0710', rivet: '#ffd485', horn: '#a8907c', hornLight: '#f3e6ce' };

function drawBrute(c, e, t) {
  const atk = enemyAtkState(e);
  const kneeling = e.state === 'finish';
  const kneel = kneeling ? 1 : 0;
  const move = (e.state === 'chase' || e.state === 'idle') ? clamp01(Math.hypot(e.vx, e.vy) / 70) : 0;
  const ph = e.walkPhase || 0;
  const bob = Math.sin(ph * 2) * 2.6 * move + Math.sin(t * 2 + e.seed) * 1.0;
  const windK = atk.mode === 'wind' ? easeOutCubic(atk.k) : 0;
  const hipY = -49 + kneel * 22 + bob + windK * 3;
  const shY = hipY - 33 + kneel * 4;
  const headY = shY - 16 + kneel * 5;
  const pal = BRUTE_PAL;
  const sway = Math.sin(t * 2.1 + e.seed) * 2 + 2;

  // tattered back cloak
  c.fillStyle = linGrad(c, 0, shY, 0, -4, [[0, '#57201d'], [0.55, '#351314'], [1, '#1c0a0c']]);
  c.beginPath();
  c.moveTo(-22, shY + 4);
  c.quadraticCurveTo(-38 - sway * 0.5, shY + 30, -39 - sway, -8);
  c.lineTo(-29 - sway * 0.6, -2);
  c.lineTo(-20 - sway * 0.4, -13);
  c.lineTo(-11 - sway * 0.3, -4);
  c.lineTo(-2, shY + 14);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,160,100,0.2)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-28 - sway * 0.7, -7); c.lineTo(-20 - sway * 0.4, -15); c.lineTo(-11 - sway * 0.3, -6); c.stroke();

  // legs
  const stride = Math.sin(ph) * 10 * move;
  const stance = (atk.mode !== 'idle' || kneeling) ? 1 : 0;
  bigArmoredLeg(c, -12, hipY, { x: -17 - stance * 5 + stride, y: -Math.max(0, Math.cos(ph)) * 4 * move * (1 - stance) }, true, pal);
  bigArmoredLeg(c, 12, hipY, { x: 17 + stance * 5 - stride, y: -Math.max(0, -Math.cos(ph)) * 4 * move * (1 - stance) }, false, pal);

  // tassets (armored skirt)
  fillPoly(c, [[-18, hipY - 6], [-27, hipY + 14], [-14, hipY + 20], [-6, hipY + 4]], linGrad(c, -24, hipY, -8, hipY + 18, [[0, pal.mid], [1, pal.dark]]), pal.trim, 1.2);
  fillPoly(c, [[18, hipY - 6], [27, hipY + 14], [14, hipY + 20], [6, hipY + 4]], linGrad(c, 24, hipY, 8, hipY + 18, [[0, pal.mid], [1, pal.dark]]), pal.trim, 1.2);
  fillPoly(c, [[-9, hipY - 3], [0, hipY + 22], [9, hipY - 3]], '#2a1a1a', '#5c4538', 1);
  strokeLine(c, [[0, hipY + 2], [0, hipY + 18]], pal.trim, 1.4);
  // belt
  fillPoly(c, [[-19, hipY - 8], [19, hipY - 8], [18, hipY - 1], [-18, hipY - 1]], '#2c2024', pal.trimDark, 1.2);
  fillPoly(c, [[-6, hipY - 9], [6, hipY - 9], [7, hipY], [-7, hipY]], pal.rivet, '#3a2414', 0.9);
  fillPoly(c, [[0, hipY - 7.5], [4, hipY - 4.5], [0, hipY - 1.5], [-4, hipY - 4.5]], '#5a2a1c');

  // torso
  c.fillStyle = linGrad(c, -26, shY, 26, hipY, [[0, pal.light], [0.32, pal.mid], [0.7, pal.dark], [1, '#100c11']]);
  c.beginPath();
  c.moveTo(-26, shY + 2);
  c.quadraticCurveTo(-33, shY + 15, -19, hipY - 3);
  c.lineTo(19, hipY - 3);
  c.quadraticCurveTo(33, shY + 15, 26, shY + 2);
  c.quadraticCurveTo(0, shY - 7, -26, shY + 2);
  c.closePath();
  c.fill();
  // central breastplate
  fillPoly(c, [[-17, shY + 6], [0, shY + 1], [17, shY + 6], [14, shY + 24], [0, shY + 31], [-14, shY + 24]], linGrad(c, 0, shY + 1, 0, shY + 30, [[0, '#6f6874'], [0.45, '#3f3942'], [1, '#1b171e']]), pal.trim, 1.5);
  // gorget / collar
  fillPoly(c, [[-12, shY - 2], [0, shY - 7], [12, shY - 2], [9, shY + 6], [0, shY + 9], [-9, shY + 6]], '#2a242b', pal.trim, 1.3);
  // skull crest on chest
  fillPoly(c, [[-5, shY + 11], [5, shY + 11], [6, shY + 18], [3, shY + 22], [-3, shY + 22], [-6, shY + 18]], '#c7bba6', '#3a2e28', 0.9);
  fillEllipse(c, -2.4, shY + 16, 1.4, 1.7, '#1b1114'); fillEllipse(c, 2.4, shY + 16, 1.4, 1.7, '#1b1114');
  strokeLine(c, [[-2, shY + 20], [2, shY + 20]], '#3a2e28', 1);
  // rivets
  for (const [rx, ry] of [[-11, shY + 9], [11, shY + 9], [-10, shY + 23], [10, shY + 23], [-15, hipY - 10], [15, hipY - 10]]) fillEllipse(c, rx, ry, 1.9, 1.9, pal.rivet);
  // battle scars
  strokeLine(c, [[8, shY + 12], [13, shY + 21]], 'rgba(20,12,12,0.65)', 1.6);
  strokeLine(c, [[-20, shY + 16], [-15, shY + 26]], 'rgba(20,12,12,0.55)', 1.5);
  strokeLine(c, [[-23, shY + 13], [-20, shY + 19]], 'rgba(255,255,255,0.08)', 2.2);
  // dark cloth under plates
  fillPoly(c, [[-20, hipY - 6], [0, hipY - 1], [20, hipY - 6], [16, hipY + 1], [-16, hipY + 1]], '#4a1717', '#1b090b', 0.9);

  // arms / weapon poses
  const idle = { x: 25, y: shY + 29, a: -1.1 };
  const wind = { x: 3, y: shY - 40, a: -2.05 };
  const strike = { x: 37, y: hipY + 10, a: 0.68 };
  let hand;
  if (atk.mode === 'wind') hand = mixPose(idle, wind, easeOutCubic(atk.k));
  else if (atk.mode === 'recover' || atk.mode === 'lunge' || atk.mode === 'pull') hand = mixPose(strike, idle, easeOutCubic(atk.k));
  else hand = idle;
  if (kneeling) hand = { x: 30, y: hipY + 16, a: 1.15 };
  const off = { x: hand.x - (kneeling ? 22 : 15), y: hand.y + (kneeling ? -2 : 4) + (atk.mode === 'wind' ? -2 : 0) };

  // back arm
  const osx = -25, osy = shY + 8;
  const oex = lerp(osx, off.x, 0.5) - 6, oey = lerp(osy, off.y, 0.5) + 8;
  limb(c, osx, osy, oex, oey, off.x, off.y, pal.dark, 19);
  limb(c, oex, oey, off.x, off.y, pal.mid, 16);
  fillEllipse(c, oex, oey, 8.5, 8, pal.light);
  strokeEllipse(c, oex, oey, 8.5, 8, pal.trim, 1.4);
  // bracer
  strokeLine(c, [[lerp(oex, off.x, 0.45), lerp(oey, off.y, 0.45)], [off.x, off.y]], pal.mid, 17);
  strokeLine(c, [[lerp(oex, off.x, 0.55), lerp(oey, off.y, 0.55) - 7], [lerp(oex, off.x, 0.55), lerp(oey, off.y, 0.55) + 7]], pal.trim, 2.4);
  fillEllipse(c, off.x, off.y, 9.5, 9, pal.light);
  strokeEllipse(c, off.x, off.y, 9.5, 9, '#1b151b', 1.4);

  // pauldrons
  drawBigArmPauldron(c, -29, shY + 4, 17, pal, false);
  drawBigArmPauldron(c, 29, shY + 4, 18.5, pal, true);

  // head / helm
  drawHornedHelm(c, 0, headY, pal, false, false);

  // great axe in main hand (drawn before front arm so the hand overlaps)
  drawGreatAxe(c, hand.x, hand.y, hand.a, { glow: atk.mode === 'wind' ? '#ff6a2a' : '#a04a22', metal: pal.mid, rust: '#7e361c' });
  // front arm
  const sx = 25, sy = shY + 8;
  const ex = lerp(sx, hand.x, 0.5) + 7, ey = lerp(sy, hand.y, 0.5) + 8;
  limb(c, sx, sy, ex, ey, hand.x, hand.y, pal.dark, 20);
  limb(c, ex, ey, hand.x, hand.y, pal.mid, 17);
  fillEllipse(c, ex, ey, 9, 8.4, pal.light);
  strokeEllipse(c, ex, ey, 9, 8.4, pal.trim, 1.5);
  fillEllipse(c, ex - 1, ey - 1.5, 3, 2.6, 'rgba(255,255,255,0.12)');
  // bracer + fist
  strokeLine(c, [[lerp(ex, hand.x, 0.45), lerp(ey, hand.y, 0.45)], [hand.x, hand.y]], pal.mid, 18);
  strokeLine(c, [[lerp(ex, hand.x, 0.62), lerp(ey, hand.y, 0.62) - 8], [lerp(ex, hand.x, 0.62), lerp(ey, hand.y, 0.62) + 8]], pal.trim, 2.5);
  fillEllipse(c, ex - 3, ey - 4, 4, 3, 'rgba(255,200,130,0.14)');
  fillEllipse(c, hand.x, hand.y, 10, 9.5, pal.light);
  strokeEllipse(c, hand.x, hand.y, 10, 9.5, '#1b151b', 1.5);
  fillEllipse(c, hand.x + 1, hand.y - 1, 4, 3.4, 'rgba(255,255,255,0.1)');
}

/* ============================================================
   BOSS — MALGOR, THE SOULBOUND
   ============================================================ */
function drawBoss(c, e, t) {
  const atk = enemyAtkState(e);
  const kneeling = e.state === 'finish';
  const kneel = kneeling ? 1 : 0;
  const enraged = !!e.enraged;
  const move = (e.state === 'chase' || e.state === 'idle') ? clamp01(Math.hypot(e.vx, e.vy) / 100) : 0;
  const ph = e.walkPhase || 0;
  const bob = Math.sin(ph * 2) * 2.6 * move + Math.sin(t * 1.9 + e.seed) * 1.2;
  const windK = atk.mode === 'wind' ? easeOutCubic(atk.k) : 0;
  const hipY = -59 + kneel * 26 + bob + windK * 3;
  const shY = hipY - 40 + kneel * 6;
  const headY = shY - 19 + kneel * 7;
  const pal = BOSS_PAL;
  const glowCol = enraged ? '#ff6a4a' : '#b58cff';
  const sway = Math.sin(t * 1.8 + e.seed) * 3 + 3;

  // aura on floor/behind
  if (!kneeling) drawGlow(c, 0, -6, 70, enraged ? '#ff5a3a' : '#9b6cff', enraged ? 0.25 : 0.16);
  // grand tattered cape behind
  c.fillStyle = linGrad(c, 0, shY, 0, 0, [[0, '#72203a'], [0.42, '#48152b'], [0.8, '#260d1d'], [1, '#150811']]);
  c.beginPath();
  c.moveTo(-25, shY + 2);
  c.quadraticCurveTo(-46 - sway * 0.5, shY + 34, -58 - sway, 4);
  c.lineTo(-46 - sway * 0.75, 11);
  c.lineTo(-38 - sway * 0.6, -3);
  c.lineTo(-27 - sway * 0.45, 12);
  c.lineTo(-17 - sway * 0.35, -2);
  c.lineTo(-7 - sway * 0.25, 16);
  c.lineTo(6 - sway * 0.2, 6);
  c.lineTo(17, shY + 20);
  c.closePath(); c.fill();
  c.strokeStyle = rgba(glowCol, 0.4); c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(-56 - sway, 3); c.lineTo(-46 - sway * 0.75, 9); c.lineTo(-38 - sway * 0.6, -5); c.lineTo(-27 - sway * 0.45, 10); c.stroke();
  // cape sigils
  c.save(); c.strokeStyle = rgba(glowCol, 0.35); c.lineWidth = 1.4;
  c.beginPath(); c.arc(-38 - sway * 0.5, shY + 26, 7, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(-38 - sway * 0.5, shY + 18); c.lineTo(-38 - sway * 0.5, shY + 34); c.stroke();
  c.restore();

  // legs
  const stride = Math.sin(ph) * 10 * move;
  const stance = (atk.mode !== 'idle' || kneeling) ? 1 : 0;
  bigArmoredLeg(c, -14, hipY, { x: -20 - stance * 6 + stride, y: -Math.max(0, Math.cos(ph)) * 4 * move * (1 - stance) }, true, pal);
  bigArmoredLeg(c, 14, hipY, { x: 20 + stance * 6 - stride, y: -Math.max(0, -Math.cos(ph)) * 4 * move * (1 - stance) }, false, pal);

  // armored tassets with gold trim
  fillPoly(c, [[-21, hipY - 7], [-32, hipY + 17], [-16, hipY + 25], [-6, hipY + 5]], linGrad(c, -30, hipY, -8, hipY + 22, [[0, pal.mid], [0.6, pal.dark], [1, '#0d0812']]), pal.trim, 1.4);
  fillPoly(c, [[21, hipY - 7], [32, hipY + 17], [16, hipY + 25], [6, hipY + 5]], linGrad(c, 30, hipY, 8, hipY + 22, [[0, pal.mid], [0.6, pal.dark], [1, '#0d0812']]), pal.trim, 1.4);
  fillPoly(c, [[-10, hipY - 4], [0, hipY + 28], [10, hipY - 4]], '#1a1024', pal.trim, 1.2);
  strokeLine(c, [[0, hipY + 3], [0, hipY + 23]], glowCol, 1.6);
  fillEllipse(c, 0, hipY + 12, 2.6, 4, rgba(glowCol, 0.7), 0);
  // belt
  fillPoly(c, [[-22, hipY - 9], [22, hipY - 9], [21, hipY - 1], [-21, hipY - 1]], '#1e1328', pal.trim, 1.3);
  fillPoly(c, [[-8, hipY - 11], [8, hipY - 11], [10, hipY], [-10, hipY]], linGrad(c, -8, 0, 8, 0, [[0, '#9a6a2e'], [0.4, '#ffe2a0'], [0.65, '#d9a24e'], [1, '#84541f']]), '#3a2412', 0.9);
  fillPoly(c, [[0, hipY - 8.5], [5.5, hipY - 5], [0, hipY - 1.5], [-5.5, hipY - 5]], glowCol, '#fff0d0', 0.7);

  // torso
  c.fillStyle = linGrad(c, -28, shY, 28, hipY, [[0, pal.light], [0.32, pal.mid], [0.68, pal.dark], [1, '#0c0711']]);
  c.beginPath();
  c.moveTo(-28, shY + 3);
  c.quadraticCurveTo(-36, shY + 18, -21, hipY - 3);
  c.lineTo(21, hipY - 3);
  c.quadraticCurveTo(36, shY + 18, 28, shY + 3);
  c.quadraticCurveTo(0, shY - 8, -28, shY + 3);
  c.closePath(); c.fill();
  // exposed rib-core window
  c.fillStyle = '#0a0610';
  c.beginPath();
  c.moveTo(-10, shY + 10); c.quadraticCurveTo(0, shY + 4, 10, shY + 10); c.lineTo(8, shY + 30); c.quadraticCurveTo(0, shY + 38, -8, shY + 30); c.closePath(); c.fill();
  // ribs
  for (let i = 0; i < 4; i++) {
    const yy = shY + 13 + i * 5.2;
    strokeLine(c, [[-11, yy], [-4, yy + 3.5], [0, yy + 2.5]], i % 2 ? '#a99a8c' : '#cfc0ac', 2.2);
    strokeLine(c, [[11, yy], [4, yy + 3.5], [0, yy + 2.5]], i % 2 ? '#a99a8c' : '#cfc0ac', 2.2);
  }
  // glowing soul core
  c.save();
  c.shadowColor = glowCol; c.shadowBlur = 18;
  const pulse = 0.88 + 0.12 * Math.sin(t * 5);
  fillEllipse(c, 0, shY + 22, 7 * pulse, 9.5 * pulse, radGrad(c, 0, shY + 21, 0, 11, [[0, '#ffffff'], [0.3, glowCol], [0.75, enraged ? '#8a1c2a' : '#46206f'], [1, 'rgba(10,4,20,0.2)']]), 0);
  c.restore();
  fillEllipse(c, -1.5, shY + 19, 2.2, 3, 'rgba(255,255,255,0.75)', 0.3);
  // armor plates around core
  fillPoly(c, [[-18, shY + 6], [-10, shY + 8], [-8, shY + 28], [-17, shY + 23]], linGrad(c, -18, shY, -8, shY + 28, [[0, pal.light], [1, pal.mid]]), pal.trim, 1.3);
  fillPoly(c, [[18, shY + 6], [10, shY + 8], [8, shY + 28], [17, shY + 23]], linGrad(c, 18, shY, 8, shY + 28, [[0, pal.light], [1, pal.mid]]), pal.trim, 1.3);
  // high gold collar
  fillPoly(c, [[-19, shY - 3], [-8, shY - 11], [-4, shY + 4], [-12, shY + 7]], '#261733', pal.trim, 1.4);
  fillPoly(c, [[19, shY - 3], [8, shY - 11], [4, shY + 4], [12, shY + 7]], '#261733', pal.trim, 1.4);
  fillPoly(c, [[-10, shY - 4], [0, shY - 8], [10, shY - 4], [6, shY + 5], [0, shY + 8], [-6, shY + 5]], '#1d1229', pal.trim, 1.2);
  fillEllipse(c, 0, shY + 1, 2.4, 2.8, glowCol, 0);
  // engravings
  strokeLine(c, [[-15, shY + 13], [-12, shY + 24], [-15, shY + 31]], rgba(glowCol, 0.6), 1.5);
  strokeLine(c, [[15, shY + 13], [12, shY + 24], [15, shY + 31]], rgba(glowCol, 0.6), 1.5);
  strokeLine(c, [[-24, shY + 12], [-20, shY + 22]], 'rgba(255,255,255,0.12)', 2.5);
  // rivets
  for (const [rx, ry] of [[-19, shY + 8], [19, shY + 8], [-17, shY + 24], [17, shY + 24], [-18, hipY - 10], [18, hipY - 10]]) fillEllipse(c, rx, ry, 2.1, 2.1, pal.rivet);

  // arm / weapon pose
  const idle = { x: 29, y: shY + 34, a: -1.06 };
  const wind = { x: 0, y: shY - 48, a: -2.18 };
  const strike = { x: 43, y: hipY + 11, a: 0.68 };
  let hand;
  if (atk.mode === 'wind') hand = mixPose(idle, wind, easeOutCubic(atk.k));
  else if (atk.mode === 'recover' || atk.mode === 'lunge' || atk.mode === 'pull') hand = mixPose(strike, idle, easeOutCubic(atk.k));
  else hand = idle;
  if (kneeling) hand = { x: 31, y: hipY - 8, a: 1.22 };
  const off = kneeling ? { x: -4, y: hipY - 6 } : { x: hand.x - 17, y: hand.y + 5 + (atk.mode === 'wind' ? -3 : 0) };

  // back arm
  const osx = -27, osy = shY + 10;
  const oex = lerp(osx, off.x, 0.5) - 7, oey = lerp(osy, off.y, 0.5) + 10;
  limb(c, osx, osy, oex, oey, off.x, off.y, pal.dark, 21);
  limb(c, oex, oey, off.x, off.y, pal.mid, 18);
  fillEllipse(c, oex, oey, 10, 9, pal.light);
  strokeEllipse(c, oex, oey, 10, 9, pal.trim, 1.6);
  fillEllipse(c, oex, oey, 3.2, 3.2, glowCol);
  strokeLine(c, [[lerp(oex, off.x, 0.48), lerp(oey, off.y, 0.48) - 8], [lerp(oex, off.x, 0.48), lerp(oey, off.y, 0.48) + 8]], pal.trim, 2.6);
  fillEllipse(c, off.x, off.y, 10.5, 10, pal.light);
  strokeEllipse(c, off.x, off.y, 10.5, 10, '#120b18', 1.5);

  // pauldrons — bigger with extra spikes
  drawBigArmPauldron(c, -32, shY + 5, 20, pal, false);
  drawBigArmPauldron(c, 32, shY + 5, 21.5, pal, true);
  // shoulder soul gems
  fillEllipse(c, -32, shY + 6, 4.2, 4.2, glowCol); fillEllipse(c, -33, shY + 5, 1.5, 1.5, '#fff');
  fillEllipse(c, 32, shY + 6, 4.2, 4.2, glowCol); fillEllipse(c, 31, shY + 5, 1.5, 1.5, '#fff');

  // cowl behind helm
  c.fillStyle = '#1a1028';
  c.beginPath(); c.moveTo(-17, shY + 2); c.quadraticCurveTo(-22, shY - 16, -6, headY - 4); c.lineTo(6, headY - 4); c.quadraticCurveTo(22, shY - 16, 17, shY + 2); c.closePath(); c.fill();
  c.strokeStyle = pal.trim; c.lineWidth = 1.4; c.stroke();

  // head / crown
  drawHornedHelm(c, 0, headY, pal, enraged, true);
  // crown circlet
  fillPoly(c, [[-13, headY - 9], [-9, headY - 17], [-4, headY - 10], [0, headY - 20], [4, headY - 10], [9, headY - 17], [13, headY - 9], [0, headY - 13]], linGrad(c, 0, headY - 20, 0, headY - 8, [[0, '#fff0bd'], [0.5, '#e2ad54'], [1, '#8d5a22']]), '#3a2210', 0.9);
  fillPoly(c, [[0, headY - 16], [2.6, headY - 12.5], [0, headY - 9], [-2.6, headY - 12.5]], glowCol, '#ffe8ff', 0.6);

  // weapon
  drawSoulReaper(c, hand.x, hand.y, hand.a, enraged);

  // front arm
  const sx = 27, sy = shY + 10;
  const ex = lerp(sx, hand.x, 0.5) + 8, ey = lerp(sy, hand.y, 0.5) + 10;
  limb(c, sx, sy, ex, ey, hand.x, hand.y, pal.dark, 22);
  limb(c, ex, ey, hand.x, hand.y, pal.mid, 18.5);
  fillEllipse(c, ex, ey, 10.5, 9.5, pal.light);
  strokeEllipse(c, ex, ey, 10.5, 9.5, pal.trim, 1.7);
  fillEllipse(c, ex, ey, 3.6, 3.6, glowCol);
  fillEllipse(c, ex - 4, ey - 4, 3.4, 2.4, 'rgba(255,255,255,0.14)');
  strokeLine(c, [[lerp(ex, hand.x, 0.48), lerp(ey, hand.y, 0.48) - 9], [lerp(ex, hand.x, 0.48), lerp(ey, hand.y, 0.48) + 9]], pal.trim, 2.8);
  fillEllipse(c, hand.x, hand.y, 11, 10.5, pal.light);
  strokeEllipse(c, hand.x, hand.y, 11, 10.5, '#110a17', 1.7);
  fillEllipse(c, hand.x, hand.y, 4, 4, rgba(glowCol, 0.8));
  fillEllipse(c, hand.x - 1, hand.y - 1.3, 1.5, 1.5, '#fff');

  // enraged embers rising around boss
  if (enraged) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const k = (t * 0.5 + i * 0.37) % 1;
      const px = Math.sin(i * 2.3) * 44 + Math.sin(t * 2 + i) * 8;
      const py = -10 - k * 130;
      c.fillStyle = rgba(i % 2 ? '#ff7a5c' : '#c08cff', (1 - k) * 0.75);
      c.beginPath(); c.arc(px, py, 1.5 + (i % 3), 0, TAU); c.fill();
    }
    c.restore();
  }
}

/* ============================================================
   Enemy wrapper, frost overlay, health bar
   ============================================================ */
function drawFrozenOverlay(c, e, t) {
  const sc = e.kind === 'boss' ? 1.3 : 1;
  const h = e.kind === 'hound' ? 50 : (e.kind === 'brute' ? 124 : (e.kind === 'boss' ? 150 : 92));
  const w = e.kind === 'hound' ? 72 : (e.kind === 'brute' ? 62 : (e.kind === 'boss' ? 64 : 34));
  c.save();
  c.translate(e.x, e.y);
  const hh = h * sc;
  // block
  fillPoly(c, [[-w / 2, -hh * 0.92], [-w * 0.1, -hh], [w / 2, -hh * 0.88], [w * 0.56, -hh * 0.42], [w * 0.42, 2], [-w * 0.46, 2], [-w * 0.6, -hh * 0.45]], linGrad(c, -w / 2, -hh, w / 2, 0, [[0, 'rgba(200,246,255,0.42)'], [0.4, 'rgba(90,190,245,0.22)'], [1, 'rgba(30,100,190,0.5)']]), 'rgba(220,250,255,0.85)', 1.8);
  // facets
  strokeLine(c, [[-w * 0.4, -hh * 0.75], [-w * 0.1, -hh * 0.5], [-w * 0.3, -hh * 0.2]], 'rgba(255,255,255,0.55)', 1.5);
  strokeLine(c, [[w * 0.4, -hh * 0.8], [w * 0.12, -hh * 0.42], [w * 0.34, -hh * 0.1]], 'rgba(255,255,255,0.45)', 1.4);
  strokeLine(c, [[-w * 0.1, -hh * 0.95], [0.04 * w, -hh * 0.62], [w * 0.16, -hh * 0.9]], 'rgba(255,255,255,0.5)', 1.2);
  // spikes on top
  fillPoly(c, [[-w * 0.42, -hh * 0.88], [-w * 0.5, -hh * 1.08], [-w * 0.2, -hh * 0.95]], 'rgba(210,246,255,0.8)', '#eafcff', 1);
  fillPoly(c, [[w * 0.1, -hh * 0.97], [w * 0.24, -hh * 1.14], [w * 0.36, -hh * 0.9]], 'rgba(210,246,255,0.75)', '#eafcff', 1);
  // sparkle
  c.globalCompositeOperation = 'lighter';
  const al = 0.35 + 0.25 * Math.sin(t * 8 + e.seed);
  drawGlow(c, 0, -hh * 0.48, w * 0.9, '#7bdcff', al);
  c.restore();
}

function drawEnemy(c, e, t) {
  if (e.state === 'dead' && e.deathT > 0.92) return;
  if ((e.state === 'spawn' || e.state === 'spawning') && e.delay > 0) return;
  const def = e.def;
  const depth = actorDepth(e.y);
  let scale = def.boss ? 1.2 : (def.kind === 'hound' ? 1.0 : 1.0);
  let alpha = 1, rise = 0;
  if (e.state === 'spawn') {
    const a = easeOutCubic(clamp01(e.spawnT / 0.62));
    alpha = a; rise = (1 - a) * 20;
  }
  if (e.state === 'dead') {
    const d = clamp01(e.deathT / 0.92);
    alpha = 1 - Math.pow(d, 2.4);
  }
  c.save();
  c.translate(e.x, e.y - rise + 3);
  if (e.state === 'dead') {
    const d = clamp01(e.deathT / 0.92);
    c.rotate((e.flip || 1) * easeOutCubic(d) * (def.boss ? 0.5 : 1.05));
  }
  c.globalAlpha = clamp01(alpha);
  if (e.hitFlash > 0.05 && e.state !== 'dead') c.filter = 'brightness(2.25) saturate(0.55)';
  if (e.kind === 'boss' && e.enraged && e.state !== 'dead') c.filter = (c.filter ? c.filter + ' ' : '') + 'saturate(1.12)';
  c.scale((e.flip || 1) * depth * scale, depth * scale);
  if (e.state === 'finish') {
    // trembling while condemned
    c.translate(Math.sin(t * 38 + e.seed) * 0.9, Math.sin(t * 31) * 0.5);
  }
  if (e.kind === 'thrall') drawThrall(c, e, t);
  else if (e.kind === 'hound') drawHound(c, e, t);
  else if (e.kind === 'acolyte') drawAcolyte(c, e, t);
  else if (e.kind === 'brute') drawBrute(c, e, t);
  else if (e.kind === 'boss') drawBoss(c, e, t);
  c.restore();
  // frost block overlay
  if (e.frozenT > 0 && e.state !== 'dead') drawFrozenOverlay(c, e, t);
  // blazing burn shimmer
  if (e.burnT > 0 && e.state !== 'dead') {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.4 + i * 0.27) % 1;
      const bx = e.x + Math.sin(i * 2.7 + t * 6) * 14;
      const by = e.y - 18 - k * 68;
      drawGlow(c, bx, by, 10 + (1 - k) * 8, i % 2 ? '#ff8a2a' : '#ffd166', (1 - k) * 0.7);
    }
    c.restore();
  }
}

function drawEnemyHealthBar(c, e, t) {
  if (e.state === 'dead' || e.state === 'spawn' || e.state === 'spawning' || e.kind === 'boss') return;
  if (!(e.hp < e.maxHp || e.showBarT > 0 || e.state === 'finish')) return;
  const sc = e.kind === 'brute' ? 1.06 : (e.kind === 'hound' ? 0.9 : 1);
  let top = e.y - (e.kind === 'brute' ? 132 : (e.kind === 'hound' ? 64 : 102)) * sc;
  const w = e.kind === 'brute' ? 62 : 44, h = 5;
  const pct = e.state === 'finish' ? 0 : clamp01(e.hp / e.maxHp);
  c.save();
  c.translate(e.x - w / 2, top);
  c.fillStyle = 'rgba(5,3,5,0.82)';
  c.fillRect(-1.5, -1.5, w + 3, h + 3);
  c.fillStyle = e.frozenT > 0 ? '#6fd9ff' : (e.burnT > 0 ? '#ff9a3a' : '#d62332');
  c.fillRect(0, 0, w * pct, h);
  c.fillStyle = 'rgba(255,255,255,0.28)';
  c.fillRect(0, 0, w * pct, 1.6);
  c.strokeStyle = 'rgba(227,180,92,0.5)'; c.lineWidth = 0.8;
  c.strokeRect(-1, -1, w + 2, h + 2);
  c.restore();
}
