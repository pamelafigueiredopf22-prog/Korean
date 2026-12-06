// Hare + tortoise DESIGN options for "The Tortoise and the Hare" (a design gate, stills only; not rigs).
// The same picture book as lion3 / mouse3 / fox3: big round heads, button eyes, rosy cheeks, one small one-piece
// smile, chubby bodies, short legs. Painted with the engine's watercolour parts (kit.makeFurPart).
//
//   const h = makeHareDesign(HARE[k], res)       const t = makeTortoiseDesign(TORT[k], res)
//   h.draw(g, face) / t.draw(g, face)            whole animal, facing LEFT, feet on y = 0, units = fox3 units
//   h.drawHead(g, face) / t.drawHead(g, face)    the head alone, centred on the skull (hare: with its ears)
//   face = { mouth 0..1, happy, surprise, sleepy, amused 0..1, tilt rad, tuck 0..1 (tortoise) }
import { wash, pool, ellipse, smooth, bbox, sprite, drawSprite, glaze, shadeEdge, rgba, mix, lerp, clamp, path, penLine,
  fluffy, looseWash, blooms, soften, hatch } from '../../engine/watercolor.js';
import { makeFurPart, INK, PAPER } from '../../engine/characters/kit.js';

const S = (pts, k, kx = k) => pts.map(([x, y]) => [x * kx, y * k]);
// a soft limb / ear outline along a centre line with a width profile
function limb(pts, ws, seg = 6) {
  const c = smooth(pts, false, seg), n = c.length, L = [], Rr = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; L.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rr.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i ? 1 : 0) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  return { shape: L.concat(cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), Rr.reverse(), cap(0, (dx, dy) => Math.atan2(-dx, dy))), line: c };
}
// a soft rounded blob (superellipse), for shell plates
function blob(cx, cy, rx, ry, rot = 0, p = 2.6, n = 28) {
  const o = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const x = Math.sign(c) * Math.abs(c) ** (2 / p) * rx, y = Math.sign(s) * Math.abs(s) ** (2 / p) * ry;
    o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
  return smooth(o, true, 3);
}

// ---------------------------------------------------------------- the house button eye (+ surprise / happy / lids)
function eye(g, x, y, r, f, glanceX = 0) {
  g.save(); g.lineCap = 'round';
  const sleepy = clamp(f.sleepy || 0), happy = clamp(f.happy || 0), sur = clamp(f.surprise || 0), am = clamp(f.amused || 0);
  if (sleepy > 0.5) {
    g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.4; g.beginPath(); g.arc(x, y - r * 0.7, r * 1.25, Math.PI * 0.22, Math.PI * 0.78); g.stroke();
  } else if (happy > 0.5) {
    g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 2.6; g.beginPath(); g.arc(x, y + r * 0.8, r * 1.25, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
  } else {
    const k = 1 + 0.22 * sur, rr = r * k, dx = glanceX * r;
    // amused: a soft, content lower lid (cheek pushed up) -> gently smiling eyes, still open
    const cheek = am * 0.42;
    g.save(); g.beginPath(); g.rect(x - 2 * rr, y - 2 * rr, 4 * rr, 4 * rr);
    if (cheek > 0) { g.moveTo(x - 2 * rr, y + 2 * rr); g.lineTo(x - 2 * rr, y + rr * (1.3 - 1.6 * cheek)); g.quadraticCurveTo(x, y - rr * (1.6 * cheek - 0.2), x + 2 * rr, y + rr * (1.3 - 1.6 * cheek)); g.lineTo(x + 2 * rr, y + 2 * rr); g.closePath(); }
    g.clip('evenodd');
    const ig = g.createRadialGradient(x + dx - 2, y - 2, 1, x + dx, y, rr); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
    g.fillStyle = ig; g.beginPath(); g.ellipse(x + dx, y, rr, rr * 1.08, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(x + dx - rr * 0.3, y - rr * 0.35, Math.max(1.6, rr * (0.3 + 0.06 * sur)), 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x + dx + rr * 0.35, y + rr * 0.4, Math.max(0.8, rr * 0.12), 0, 7); g.fill();
    g.restore();
  }
  g.restore();
}
// the one-piece mouth: a small curved smile (smile 0..1) or, talking / surprised, a small soft dark oval
function mouthAt(g, x, y, s, m, smile, o = {}) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 2.1;
  if (m > 0.05) {
    const w = (o.w || 0.1) * s * (o.round ? 0.7 : 1), h = 0.03 * s + 0.1 * s * m;
    g.fillStyle = '#5c2622'; g.beginPath(); g.ellipse(x, y + h * 0.7, w, h, 0.08, 0, 7); g.fill();
    g.save(); g.clip(); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(x + 0.01 * s, y + h * 1.55, w * 0.7, h * 0.55, 0, 0, 7); g.fill(); g.restore();
    g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y + h * 0.7, w, h, 0.08, 0, 7); g.stroke();
  } else {
    const L = (o.L || 0.3) * s, sm = smile;
    g.beginPath(); g.moveTo(x - L * 0.35, y - 0.02 * s * sm); g.quadraticCurveTo(x - L * 0.15, y + 0.05 * s, x, y + 0.01 * s);
    g.quadraticCurveTo(x + L * 0.35, y + 0.1 * s * (0.5 + sm), x + L * 0.75, y - 0.03 * s - 0.07 * s * sm); g.stroke();
  }
  g.restore();
}

// ================================================================= HARE
// A: plush bunny-hare   B: slimmer storybook hare   C: chunky soft-toy hare
export const HARE = {
  A: { name: 'A  plush', R: 92, mz: 0.0, eyeR: 0.13, earL: 1.75, earW: 0.5, earBend: 0.12, tip: 0.18, bw: 190, bh: 150, foot: 1.0, legW: 34, legH: 0.42, tail: 1.0,
    fur: '#c98a50', dark: '#8a5730', cheek: 0.55 },
  B: { name: 'B  storybook', R: 78, mz: 0.16, eyeR: 0.12, earL: 2.2, earW: 0.42, earBend: 0.2, tip: 0.26, bw: 156, bh: 205, foot: 1.2, legW: 26, legH: 0.56, tail: 0.85,
    fur: '#b97e4a', dark: '#7a4c2a', cheek: 0.45, ring: true },
  C: { name: 'C  soft-toy', R: 100, mz: -0.04, eyeR: 0.13, earL: 1.55, earW: 0.64, earBend: 0.45, tip: 0.0, bw: 232, bh: 138, foot: 1.05, legW: 42, legH: 0.38, tail: 1.3,
    fur: '#d49a5c', dark: '#9a6438', cheek: 0.6, nearBend: 1.0 },
};
const H_CREAM = '#f7ecd8', H_EARIN = '#f1c4b4', H_NOSE = '#d98078', H_TIP = '#5a3f2c', H_SHADOW = '#6e4628';

export function makeHareDesign(o, res = 2, seed = 11) {
  const FUR = o.fur, R = o.R;
  const PAL = { fur: FUR, blooms: [mix(FUR, '#f0c890', 0.4), mix(FUR, o.dark, 0.3), mix(FUR, '#e8b880', 0.3), mix(FUR, o.dark, 0.15)], shadow: H_SHADOW, hatch: o.dark };
  const part0 = makeFurPart(res, seed, PAL), part = (sh, q) => part0(sh, Object.assign({ op: 0.96 }, q));
  // ---- head (centre 0,0), 3/4 facing left, chubby cheeks
  const HEAD = smooth(S([[0, -0.96], [0.55, -0.84], [0.92, -0.45], [1.04, 0.05], [0.98, 0.45], [0.72, 0.8], [0.32, 0.98], [-0.12, 1.0],
    [-0.55, 0.9], [-0.86, 0.66], [-1.02 - o.mz * 0.5, 0.32], [-1.0, -0.05], [-0.85, -0.5], [-0.5, -0.86]], R), true, 6);
  const nx = -(0.9 + o.mz) * R, ny = 0.14 * R;
  // the cream muzzle puff (one soft shape over the nose and chin) and the cream underside of the face
  const MUZ = smooth(S([[-0.98 - o.mz, 0.06], [-0.8, -0.04], [-0.52, 0.04], [-0.36, 0.26], [-0.44, 0.5], [-0.7, 0.58], [-0.94, 0.46], [-1.06 - o.mz, 0.26]], R), true, 6);
  const MASK = smooth(S([[-1.1, 0.35], [-0.7, 0.5], [-0.2, 0.52], [0.3, 0.55], [0.75, 0.55], [1.1, 0.6], [0.8, 1.05], [0, 1.15], [-0.9, 0.95]], R), true, 6);
  const head = part(HEAD, { sd: 20, fur: 70, furLen: 6, hatch: 50, hlen: 7, shadeW: 22, sdy: -8,
    paint: (g) => {
      glaze(g, HEAD, -0.1 * R, -0.55 * R, 0.6 * R, 0.3 * R, mix(FUR, '#f6d6a6', 0.5), 0.5);
      g.save(); path(g, HEAD); g.clip();
      wash(g, MASK, { color: H_CREAM, opacity: 1, under: H_CREAM, seed: seed + 21, edge: 0.12, bleed: 0.03 });
      if (o.ring) { const ex = -0.14 * R, ey = -0.08 * R; pool(g, ex, ey, 0.24 * R, 0.24 * R, H_CREAM, 1); pool(g, ex, ey, 0.2 * R, 0.2 * R, H_CREAM, 0.8); pool(g, ex - 0.48 * R, ey - 0.02 * R, 0.15 * R, 0.19 * R, H_CREAM, 0.9); }
      g.restore();
    } });
  const muz = part(MUZ, { sd: 30, color: H_CREAM, op: 1, reserves: 0, blooms: ['#fbf3e4', '#efdcc0'], fur: 0, hatch: 0, shadeW: 8, shadeA: 0.08, sdy: 4,
    penPts: MUZ.slice(0, Math.floor(MUZ.length * 0.15)).concat(MUZ.slice(Math.floor(MUZ.length * 0.8))) });
  // ---- ears: long and soft, painted straight up from the base (0,0) with a little backward curve
  const EL = o.earL * R, EW = o.earW * R;
  const earSpr = (far) => { const b = (far ? o.earBend : (o.nearBend ?? o.earBend)) * R;
  const ln = [[0, 0], [b * 0.08, -0.33 * EL], [b * 0.35, -0.68 * EL], [b, -EL * (1 - 0.12 * Math.abs(b / R))]];
  const EAR = limb(ln, [0.62 * EW, 0.98 * EW, EW, 0.86 * EW, 0.5 * EW]).shape;
  const EAR_IN = limb(ln.map(([x, y], i) => [x + (i ? -0.03 * EW : 0), y * 0.9 - 0.08 * EL]), [0.3 * EW, 0.55 * EW, 0.56 * EW, 0.45 * EW, 0.2 * EW]).shape;
  return sprite(bbox(EAR), res, (g) => {
    wash(g, EAR, { color: far ? mix(FUR, H_SHADOW, 0.22) : FUR, opacity: 0.95, under: PAPER, seed: seed + (far ? 3 : 2) });
    wash(g, EAR_IN, { color: far ? mix(H_EARIN, FUR, 0.45) : H_EARIN, opacity: 0.9, seed: seed + 4, edge: 0.1 });
    if (o.tip > 0) { g.save(); path(g, EAR); g.clip();
      wash(g, smooth([[-EW * 2, -EL * (1 - o.tip) + 0.06 * EL], [EW * 2, -EL * (1 - o.tip) - 0.04 * EL], [EW * 2, -EL * 1.4], [-EW * 2, -EL * 1.4]]), { color: H_TIP, opacity: 0.85, seed: seed + 5, edge: 0 });
      g.restore(); }
    shadeEdge(g, EAR, { color: H_SHADOW, alpha: 0.3, width: 10, dy: 6 });
    soften(g, 1.1 * res);
    penLine(g, EAR.slice(0, Math.floor(EAR.length * 0.85)), { w: 2.0, alpha: 0.75, seed: seed + 6 });
  }, { granulate: false }); };
  const earN = earSpr(false), earF = earSpr(true);

  function features(g, f) {
    const er = o.eyeR * R, ey = -0.08 * R;
    pool(g, 0.12 * R, 0.32 * R, 0.24 * R, 0.15 * R, '#ec8a80', o.cheek);
    pool(g, -0.74 * R, 0.3 * R, 0.1 * R, 0.08 * R, '#ec8a80', o.cheek * 0.5);
    const gl = -0.15 * clamp(f.amused || 0);
    eye(g, -0.62 * R, ey - 0.02 * R, er * 0.86, f, gl);
    eye(g, -0.14 * R, ey, er, f, gl);
    // a small soft pink button nose (rounded triangle)
    g.save(); g.translate(nx + 0.02 * R, ny - 0.04 * R); const k = R / 100;
    g.fillStyle = H_NOSE; g.beginPath(); g.moveTo(-9 * k, -5 * k); g.bezierCurveTo(-8 * k, -10 * k, 10 * k, -10 * k, 11 * k, -4 * k); g.quadraticCurveTo(7 * k, 5 * k, 1 * k, 7 * k); g.quadraticCurveTo(-7 * k, 4 * k, -9 * k, -5 * k); g.fill();
    g.strokeStyle = rgba('#8a4a40', 0.6); g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-1 * k, -6 * k, 3.5 * k, 1.6 * k, -0.1, 0, 7); g.fill();
    g.restore();
    const m = Math.max(clamp(f.mouth || 0), 0.45 * clamp(f.surprise || 0));
    g.save(); g.strokeStyle = rgba(INK, 0.75); g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(nx + 0.02 * R, ny + 0.03 * R); g.lineTo(nx + 0.04 * R, ny + 0.13 * R); g.stroke(); g.restore();
    mouthAt(g, nx + 0.06 * R, ny + 0.13 * R, R, m, f.happy || f.amused ? 1 : 0.6, { round: f.surprise > 0.5 });
    // whisker dots
    g.fillStyle = rgba(INK, 0.35); for (const [dx, dy] of [[0.16, 0.03], [0.26, 0.0], [0.23, 0.09]]) { g.beginPath(); g.arc(nx + dx * R, ny + dy * R, 1.5, 0, 7); g.fill(); }
  }
  function drawHead(g, f = {}) {
    g.save(); g.rotate(f.tilt || 0);
    const up = clamp(f.surprise || 0), down = clamp(f.sleepy || 0);
    const ear = (spr, x, y, a, sy) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, sy); drawSprite(g, spr); g.restore(); };
    // far ear (to the front), near ear (behind); they lean back a little, spring up when surprised, droop when sleepy
    ear(earF, -0.34 * R, -0.72 * R, lerp(lerp(-0.2, -0.06, up), 0.95, down), 1 + 0.06 * up);
    ear(earN, 0.14 * R, -0.84 * R, lerp(lerp(0.22, 0.06, up), 1.15, down), 1 + 0.06 * up);
    drawSprite(g, head); drawSprite(g, muz);
    features(g, f);
    g.restore();
  }
  // ---- body (sitting, facing left, bottom y = 0)
  const bw = o.bw, bh = o.bh;
  const BODY = smooth([[-bw * 0.36, -6], [-bw * 0.45, -bh * 0.32], [-bw * 0.38, -bh * 0.7], [-bw * 0.2, -bh * 0.97], [bw * 0.1, -bh * 1.02],
    [bw * 0.34, -bh * 0.84], [bw * 0.5, -bh * 0.48], [bw * 0.52, -bh * 0.16], [bw * 0.38, -2], [0, 4]], true, 6);
  const HAUNCH = ellipse(bw * 0.18, -bh * 0.33, bw * 0.31, bh * 0.33, 30, -0.25);
  const BIB = smooth([[-bw * 0.32, -bh * 0.92], [-bw * 0.08, -bh * 0.98], [-bw * 0.02, -bh * 0.6], [-bw * 0.1, -bh * 0.2], [-bw * 0.3, -bh * 0.08], [-bw * 0.46, -bh * 0.4], [-bw * 0.42, -bh * 0.75]], true, 6);
  const fl = o.foot, FH = bh * 0.17;
  const FOOT = smooth([[bw * 0.32, -4], [bw * 0.3, -FH * 0.9], [bw * 0.08, -FH * 1.25], [-bw * 0.22 * fl, -FH * 1.05], [-bw * 0.44 * fl, -FH * 0.55], [-bw * 0.46 * fl, 2], [0, 5]], true, 5);
  const foot = (far) => part(FOOT, { sd: far ? 55 : 50, color: far ? mix(FUR, H_SHADOW, 0.25) : FUR, fur: 0, hatch: 20, shadeW: 10, sdy: -4,
    paint: (g) => { g.save(); path(g, FOOT); g.clip(); // a cream toe end, like a plush foot
      wash(g, ellipse(-bw * 0.4 * fl, -FH * 0.35, bw * 0.12, FH * 0.8, 20), { color: far ? mix(H_CREAM, FUR, 0.4) : H_CREAM, opacity: 0.95, seed: seed + 51, edge: 0.05 }); g.restore();
      for (const dx of [-0.38, -0.32]) penLine(g, [[bw * dx * fl, 3], [bw * dx * fl + 2, -FH * 0.45]], { w: 1.2, alpha: 0.45 }); } });
  const footN = foot(false), footF = foot(true);
  const LW = o.legW, LH = bh * o.legH;
  const leg = (x) => smooth([[x - LW / 2, -LH], [x + LW / 2, -LH], [x + LW / 2 + 2, -8], [x + LW * 0.55, 4], [x - LW * 0.7, 6], [x - LW * 0.68, -6], [x - LW / 2 - 1, -12]], true, 5);
  const legPart = (x, far) => part(leg(x), { sd: far ? 45 : 40, penPts: leg(x).slice(4, -3), color: far ? mix(FUR, H_SHADOW, 0.25) : FUR, fur: 0, hatch: 20, shadeW: 10, sdy: 0, sdx: far ? 0 : 5,
    paint: (g) => { g.save(); path(g, leg(x)); g.clip(); wash(g, ellipse(x - 4, -2, LW * 0.75, LH * 0.25, 20), { color: far ? mix(H_CREAM, FUR, 0.4) : H_CREAM, opacity: 0.9, seed: seed + 41, edge: 0 }); g.restore();
      for (const dx of [-0.2, 0.12]) penLine(g, [[x + dx * LW, 5], [x + dx * LW + 1, -4]], { w: 1.2, alpha: 0.45 }); } });
  const fx1 = -bw * 0.3, fx2 = -bw * 0.12;
  const legN = legPart(fx1, false), legF = legPart(fx2, true);
  const body = part(BODY, { sd: 70, fur: 90, furLen: 7, hatch: 140, shadeW: 28, sdy: -10,
    paint: (g) => { glaze(g, BODY, -bw * 0.05, -bh * 0.8, bw * 0.3, bh * 0.2, mix(FUR, '#f6d6a6', 0.5), 0.4);
      g.save(); path(g, BODY); g.clip(); wash(g, BIB, { color: H_CREAM, opacity: 1, under: H_CREAM, seed: seed + 71, edge: 0.1 }); g.restore(); } });
  const haunch = part(HAUNCH, { sd: 80, fur: 0, hatch: 50, shadeW: 22, sdx: -8, sdy: -6, penPts: HAUNCH.slice(3, 20), phase: 1.2 });
  // the cotton tail: a white puff at the back
  const TR = bw * 0.15 * o.tail, TAIL = fluffy(bw * 0.52, -bh * 0.24, TR, TR * 0.92, 9, 0.18, seed + 9);
  const tail = sprite(bbox(TAIL), res, (g) => {
    wash(g, TAIL, { color: '#fbf6ec', opacity: 1, under: '#fbf6ec', seed: seed + 91, edge: 0.12 });
    pool(g, bw * 0.52 + TR * 0.2, -bh * 0.24 + TR * 0.35, TR * 0.8, TR * 0.6, '#d8c4a8', 0.45);
    penLine(g, TAIL, { closed: true, w: 1.6, alpha: 0.5, seed: seed + 92, weight: (t) => 0.3 + 0.8 * Math.max(0, Math.sin(t * 12)) });
  });
  const headPos = [-bw * 0.14, -bh - R * 0.55];
  function draw(g, f = {}) {
    drawSprite(g, footF);
    g.save(); g.translate(-bw * 0.1, -3); drawSprite(g, legF); g.restore();
    drawSprite(g, tail);
    drawSprite(g, body); drawSprite(g, haunch);
    g.save(); g.translate(-bw * 0.04, 0); drawSprite(g, footN); g.restore();
    drawSprite(g, legN);
    g.save(); g.translate(...headPos); drawHead(g, f); g.restore();
  }
  function shadow(g) { pool(g, 0, 2, bw * 0.75, 20, '#5a3a24', 0.3); }
  return { draw, drawHead, shadow, R, headPos, height: bh + R * 1.55 + EL * 0.95 };
}

// ================================================================= TORTOISE
// A: little round hill   B: storybook (taller, longer neck, ochre plates, a sprig)   C: chunky soft-toy (quilted, big head)
export const TORT = {
  A: { name: 'A  little round hill', SW: 270, SH: 150, p: 2.3, HR: 50, neck: 0.5, foot: 1.0,
    gap: '#6e7034', plates: ['#8fa24a', '#9eaa50', '#86984a', '#a3a854'], light: '#dcd888', rim: '#a88a48', skin: '#c0b86c', chin: '#f4e6ae', style: 'soft' },
  B: { name: 'B  storybook', SW: 290, SH: 140, p: 2.0, HR: 44, neck: 0.85, foot: 0.9,
    gap: '#6e6230', plates: ['#b09a48', '#8a9c48', '#bca250', '#93a04c'], light: '#ecd890', rim: '#8a7040', skin: '#b8aa68', chin: '#f2e2aa', style: 'soft', sprig: true },
  C: { name: 'C  soft-toy', SW: 265, SH: 160, p: 2.0, HR: 58, neck: 0.3, foot: 1.25,
    gap: '#728440', plates: ['#9db45a', '#93aa54', '#a6b862', '#8ea650'], light: '#e2e4a0', rim: '#eadba8', skin: '#c8c27c', chin: '#f6eab8', style: 'quilt', belly: true },
};
const T_INK = '#4a4426', T_SHADOW = '#45462a';

export function makeTortoiseDesign(o, res = 2, seed = 23) {
  const SW = o.SW, SH = o.SH, a = 0.52 * SW, y0 = -36, HR = o.HR;
  const SPAL = { fur: o.skin, blooms: [mix(o.skin, '#e8e4b0', 0.4), mix(o.skin, '#6f7650', 0.3), mix(o.skin, '#d8d090', 0.3)], shadow: '#7a6c3a', hatch: '#6f7650' };
  const part0 = makeFurPart(res, seed, SPAL), part = (sh, q) => part0(sh, Object.assign({ op: 0.96 }, q));
  const h = (x) => SH * Math.max(0, 1 - Math.abs(x / a) ** o.p) ** (1 / o.p);
  // ---- the dome: one round hill
  const DOME = [];
  for (let i = 0; i <= 40; i++) { const x = -a + 2 * a * i / 40; DOME.push([x, y0 - h(x) + 2]); }
  DOME.push([a * 0.98, y0 + 6], [0, y0 + 12], [-a * 0.98, y0 + 6]);
  const DOMES = smooth(DOME, true, 2);
  // plates: soft painted patches that follow the dome
  const plates = [];
  const row = (xs, f, rx, ry) => xs.forEach((u, i) => { const x = u * a, sq = 1 - 0.45 * (u * u), dh = (h(x + 1) - h(x - 1)) / 2;
    plates.push({ s: blob(x, y0 - h(x) * f, rx * sq, ry, -Math.atan(dh) * 0.6, o.style === 'quilt' ? 3.2 : 2.4), c: o.plates[(i + (f > 0.6 ? 1 : 0)) % o.plates.length], x, y: y0 - h(x) * f, rx: rx * sq, ry }); });
  if (o.style === 'quilt') { row([-0.5, -0.17, 0.17, 0.5], 0.7, 0.155 * SW, 0.23 * SH); row([-0.78, -0.4, 0, 0.4, 0.78], 0.28, 0.14 * SW, 0.2 * SH); }
  else { row([-0.44, -0.03, 0.4], 0.7, 0.19 * SW, 0.24 * SH); row([-0.8, -0.4, 0, 0.4, 0.8], 0.28, 0.15 * SW, 0.2 * SH); }
  // the rim: a soft ochre lip round the bottom, seen a little from above
  const RT = [], RB = [], rimH = 0.11 * SH;
  for (let i = 0; i <= 24; i++) { const u = -1.04 + 2.08 * i / 24, x = u * a, mid = 1 - u * u;
    RT.push([x, y0 - rimH + 0.07 * SH * mid - (Math.abs(u) > 0.95 ? 4 : 0)]); RB.push([x, y0 + 4 + 7 * mid + 2.5 * Math.abs(Math.sin(i * Math.PI / 3))]); }
  const RIM = smooth(RT.concat(RB.reverse()), true, 2);
  const BELLY = o.belly ? smooth([[-a * 0.95, y0 + 4], [0, y0 + 16], [a * 0.95, y0 + 4], [a * 0.9, y0 + 14], [0, y0 + 27], [-a * 0.9, y0 + 14]], true, 4) : null;
  const shell = sprite(bbox(DOMES.concat(RIM)), res, (g) => {
    if (BELLY) { wash(g, BELLY, { color: '#e6d6a0', opacity: 1, under: PAPER, seed: seed + 9, edge: 0.15 }); penLine(g, BELLY.slice(5, 14), { w: 1.6, alpha: 0.6, color: T_INK }); }
    wash(g, DOMES, { color: PAPER, opacity: 1, under: PAPER, seed: seed + 10, edge: 0 });
    wash(g, DOMES, { color: o.gap, opacity: 1, seed: seed + 11, edge: 0.2 });
    g.save(); path(g, DOMES); g.clip();
    plates.forEach((pl, i) => {
      wash(g, pl.s, { color: pl.c, opacity: 1, under: pl.c, seed: seed + 20 + i, edge: 0.3, bleed: 0.03 });
      glaze(g, pl.s, pl.x - pl.rx * 0.15, pl.y - pl.ry * 0.25, pl.rx * 0.6, pl.ry * 0.5, o.light, 0.7);
      shadeEdge(g, pl.s, { color: mix(o.gap, '#2a2a14', 0.3), alpha: 0.3, width: 8, dx: 2, dy: -3 });
      if (o.style === 'quilt') { g.save(); g.setLineDash([5, 5]); g.strokeStyle = rgba('#f4efd0', 0.7); g.lineWidth = 1.6;
        path(g, blob(pl.x, pl.y, pl.rx * 0.8, pl.ry * 0.78, 0, 3.2)); g.stroke(); g.restore(); }
      else penLine(g, pl.s, { closed: true, w: 1.3, alpha: 0.28, color: T_INK, seed: seed + 40 + i });
    });
    glaze(g, DOMES, -a * 0.2, y0 - SH * 0.88, a * 0.5, SH * 0.12, '#f2ecc0', 0.5);
    shadeEdge(g, DOMES, { color: '#4a4a1e', alpha: 0.22, width: 20, dx: 4, dy: -10 });
    g.restore();
    wash(g, RIM, { color: o.rim, opacity: 0.95, under: PAPER, seed: seed + 12, edge: 0.25 });
    glaze(g, RIM, -a * 0.3, y0 - rimH * 0.2, a * 0.6, rimH * 0.4, mix(o.rim, '#fbf2d0', 0.5), 0.5);
    g.save(); path(g, RIM); g.clip();
    for (let i = 1; i < 10; i++) { const u = -1 + 2 * i / 10, x = u * a, mid = 1 - u * u;
      penLine(g, [[x, y0 - rimH + 0.07 * SH * mid + 3], [x - u * 3, y0 + 6 + 10 * mid]], { w: 1.2, alpha: 0.3, color: T_INK, seed: seed + 60 + i }); }
    g.restore();
    soften(g, 1.0 * res);
    hatch(g, DOMES, { color: '#4e5428', count: 40, len: 7, width: 0.7, alpha: 0.3, seed: seed + 13, dir: () => Math.PI / 2 + 0.3,
      density: (x, y) => clamp((y - (y0 - SH)) / SH) ** 1.5 });
    penLine(g, DOMES.slice(0, Math.floor(DOMES.length * 0.88)), { w: 2.2, alpha: 0.8, color: '#3a2e1e', seed: seed + 14,
      weight: (t) => 0.3 + 0.9 * Math.max(0, Math.sin(t * Math.PI * 2 + 0.6)) });
    penLine(g, RIM, { closed: true, w: 1.8, alpha: 0.7, color: '#3a2e1e', seed: seed + 15 });
  }, { seed: seed + 16, grain: 0.12 });

  // ---- head (centre 0,0), 3/4 facing left: round, with a soft rounded snout (no beak)
  const HEAD = smooth(S([[0, -1], [0.6, -0.8], [0.95, -0.3], [0.96, 0.3], [0.62, 0.78], [0.1, 0.96], [-0.45, 0.92], [-0.88, 0.66], [-1.1, 0.24], [-1.08, -0.2], [-0.8, -0.68], [-0.42, -0.94]], HR), true, 6);
  const CHIN = smooth(S([[-1.2, 0.05], [-0.95, 0.1], [-0.6, 0.3], [-0.1, 0.44], [0.4, 0.42], [1.1, 0.36], [0.8, 1.1], [-0.6, 1.1], [-1.2, 0.6]], HR), true, 6);
  const head = part(HEAD, { sd: 20, fur: 0, hatch: 30, hlen: 6, shadeW: 18, sdy: -7, reserves: 0,
    paint: (g) => { glaze(g, HEAD, -0.2 * HR, -0.55 * HR, 0.5 * HR, 0.25 * HR, mix(o.skin, '#f4f0c8', 0.5), 0.45);
      g.save(); path(g, HEAD); g.clip(); wash(g, CHIN, { color: o.chin, opacity: 1, under: o.chin, seed: seed + 21, edge: 0.12 }); g.restore();
      for (const [x, y, r] of [[0.2, -0.62, 0.07], [0.42, -0.45, 0.05], [0.0, -0.78, 0.045]]) pool(g, x * HR, y * HR, r * HR, r * HR * 0.8, mix(o.skin, '#5a6436', 0.5), 0.45); } });
  function features(g, f) {
    const er = 0.15 * HR, ey = -0.16 * HR, am = clamp(f.amused || 0);
    pool(g, -0.16 * HR, 0.28 * HR, 0.24 * HR, 0.15 * HR, '#ec8a80', 0.6);
    pool(g, -0.92 * HR, 0.26 * HR, 0.1 * HR, 0.08 * HR, '#ec8a80', 0.25);
    eye(g, -0.7 * HR, ey - 0.02 * HR, er * 0.86, f);
    eye(g, -0.2 * HR, ey, er, f);
    // kind soft lids: a tiny arc over each open eye
    if (!(f.sleepy > 0.5) && !(f.happy > 0.5)) { g.save(); g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1.4; g.lineCap = 'round';
      for (const [x, r] of [[-0.7 * HR, er * 0.86], [-0.2 * HR, er]]) { g.beginPath(); g.arc(x, ey + r * 0.4, r * 1.5, Math.PI * 1.28, Math.PI * 1.72); g.stroke(); } g.restore(); }
    g.fillStyle = rgba(INK, 0.55); for (const [x, y] of [[-1.02, -0.02], [-0.92, -0.04]]) { g.beginPath(); g.ellipse(x * HR, y * HR, 1.6, 1.2, 0, 0, 7); g.fill(); }
    const m = clamp(f.mouth || 0);
    mouthAt(g, -0.86 * HR, 0.36 * HR, HR * 1.1, m, f.happy || am ? 1 : 0.5, { L: am ? 0.5 : 0.42 });
  }
  function drawHead(g, f = {}) { g.save(); g.rotate(f.tilt || 0); drawSprite(g, head); features(g, f); g.restore(); }
  // ---- neck, legs, tail
  const nb = [-a * 0.7, y0 - SH * 0.2], hc = [-a - HR * 0.62 - o.neck * HR * 0.5, y0 - SH * 0.36 - o.neck * HR * 0.75];
  const NECK = limb([nb, [lerp(nb[0], hc[0], 0.5), lerp(nb[1], hc[1], 0.5) + 6], hc], [HR * 1.0, HR * 0.86, HR * 0.8]).shape;
  const neck = part(NECK, { sd: 30, fur: 0, hatch: 25, shadeW: 14, sdy: -4, penPts: NECK.slice(2, Math.floor(NECK.length * 0.45)) });
  const FW = 0.18 * SW * o.foot, FHt = 56;
  const LEG = smooth([[-FW * 0.45, -FHt], [FW * 0.45, -FHt], [FW * 0.52, -10], [FW * 0.48, 2], [-FW * 0.55, 3], [-FW * 0.58, -8]], true, 5);
  const legSpr = (far) => part(LEG, { sd: far ? 52 : 50, color: far ? mix(o.skin, '#5a5e34', 0.25) : o.skin, fur: 0, hatch: 20, shadeW: 10, sdy: -2,
    after: (g) => { for (const dx of [-0.36, -0.08, 0.2]) { g.fillStyle = rgba('#f0e6c4', far ? 0.6 : 0.95); g.beginPath(); g.ellipse(dx * FW, -2, FW * 0.1, 4, 0, 0, 7); g.fill(); } } });
  const legN = legSpr(false), legF = legSpr(true);
  const TAILS = smooth([[a * 0.86, y0 - 6], [a * 1.06, y0 + 2], [a * 0.88, y0 + 6]], true, 4);
  const tailP = part(TAILS, { sd: 60, fur: 0, hatch: 0, shadeW: 6 });
  const sprig = o.sprig ? sprite({ x0: -40, y0: y0 - SH - 50, w: 80, h: 70 }, res, (g) => {
    const tx = -a * 0.05, ty = y0 - h(tx) + 4;
    g.strokeStyle = rgba('#5e7a3a', 0.9); g.lineWidth = 2.2; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + 4, ty - 18, tx + 10, ty - 30); g.stroke();
    for (const [lx, ly, ang] of [[tx + 4, ty - 14, -0.9], [tx + 9, ty - 24, 0.6]]) wash(g, ellipse(lx + Math.cos(ang) * 8, ly + Math.sin(ang) * 6, 9, 4.5, 14, ang), { color: '#7f9e48', opacity: 0.95, seed: seed + 70, edge: 0.2 });
    for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; g.fillStyle = 'rgba(252,248,236,0.95)'; g.beginPath(); g.ellipse(tx + 10 + Math.cos(an) * 5, ty - 32 + Math.sin(an) * 5, 4.4, 2.6, an, 0, 7); g.fill(); }
    g.fillStyle = '#e8b04a'; g.beginPath(); g.arc(tx + 10, ty - 32, 2.8, 0, 7); g.fill();
  }) : null;
  const P = { fn: [-a * 0.5, 0], bn: [a * 0.5, 0], ff: [-a * 0.18, -8], bf: [a * 0.8, -8] };
  function draw(g, f = {}) {
    const tuck = clamp(f.tuck || 0);
    const at = (spr, [x, y], s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); drawSprite(g, spr); g.restore(); };
    at(legF, P.ff, 0.92); at(legF, P.bf, 0.92); drawSprite(g, tailP);
    const hp = [lerp(hc[0], -a * 0.98, tuck), lerp(hc[1], y0 - SH * 0.1, tuck)];
    if (tuck < 0.5) drawSprite(g, neck);
    if (tuck >= 0.5) { g.save(); g.translate(...hp); g.scale(0.92, 0.92); drawHead(g, f); g.restore(); }
    at(legN, P.fn); at(legN, P.bn);
    drawSprite(g, shell); if (sprig) drawSprite(g, sprig);
    if (tuck < 0.5) { g.save(); g.translate(...hp); drawHead(g, f); g.restore(); }
  }
  function shadow(g) { pool(g, 0, 2, a * 1.25, 18, '#4a4024', 0.3); }
  return { draw, drawHead, shadow, HR, headPos: hc, height: SH - y0 };
}
