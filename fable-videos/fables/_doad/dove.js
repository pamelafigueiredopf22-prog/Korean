// Dulcie, the soft grey dove of "The Dove and the Ant": design options (stills only; the rig comes after the owner picks).
// The same picture book as crow3 / fox3 / ant3 / mouse3: a big round head, small solid button eyes (the same size, one
// highlight, no lids, lashes or brows), rosy cheeks, a small soft beak whose lower half swings open as a one-piece mouth,
// a plump soft body and readable wings. Dove grey with a blush breast and a lilac-green neck sheen (as the old dove.js).
// FACING LEFT, feet (or the branch she grips) at y = 0, about 170 units to the top of her head (crow3 is ~160).
// The body and neck are painted as ONE form (only the outer silhouette keeps its ink line); the head sits on it.
//   drawDove(g, O, st)   st.pose: 'perch' | 'three' (front-ish 3/4) | 'fly' | 'nest' (asleep);  st.beak 0..1 open
import { smooth, ellipse, rgba, shade, tint, mix, penLine, path, pool, furEdge, wash } from '../../engine/watercolor.js';
import { buttonEye } from '../../engine/characters/kit.js';
import { form, ink, baked, INK } from './paint.js';

export const DOVE = {
  A: { name: 'A  "Dulcie"', note: 'the classic: soft dove grey, a blush-pink breast, a lilac and green sheen on her neck, two soft wing bars, coral feet. No accessory.',
    body: '#c9c6d0', head: '#c2bfcc', breast: '#eec3c5', wing: '#bdb9c7', bar: '#6c6678', tip: '#6a6474', beak: '#c99ca4', leg: '#e2858d',
    sheen: ['#a68cc8', '#84b89c'], hr: 34, sx: 1, sy: 1, tail: 1, acc: null },
  B: { name: 'B  "Pudding"', note: 'rounder and chubbier with a bigger head and a short tail, warmer rosy-fawn grey, a little cornflower ribbon bow at her neck.',
    body: '#d2c6c6', head: '#cbbfc2', breast: '#f2bcb6', wing: '#c6b8b8', bar: '#7c6c6c', tip: '#7a6a6c', beak: '#cf9ea2', leg: '#e88a88',
    sheen: ['#b496c8', '#90bc9c'], hr: 39, sx: 1.08, sy: 1.1, tail: 0.72, acc: 'bow', bow: '#6f9ccf' },
  C: { name: 'C  "Silver Collar"', note: 'a slimmer, cooler blue-grey dove with a longer tail, a stronger rainbow sheen and a little dark half-collar on her nape.',
    body: '#bac6d6', head: '#afbccd', breast: '#e6c8d6', wing: '#a9b7cc', bar: '#58617a', tip: '#535a70', beak: '#c09aa8', leg: '#dc8492',
    sheen: ['#9a84d4', '#68ba96'], hr: 31, sx: 0.93, sy: 0.92, tail: 1.28, acc: 'collar' },
};
const TAU = Math.PI * 2;
const PIV = [10, -60];
const sc = (O, pts, piv = PIV) => pts.map(([x, y]) => [piv[0] + (x - piv[0]) * O.sx, piv[1] + (y - piv[1]) * O.sy]);
const tr = (pts, a, ox = 0, oy = 0, k = 1) => pts.map(([x, y]) => [ox + k * (x * Math.cos(a) - y * Math.sin(a)), oy + k * (x * Math.sin(a) + y * Math.cos(a))]);

// paint several overlapping pieces as one form (only the outer silhouette keeps its line)
function union(g, shapes, col, o = {}) {
  for (const sh of shapes) ink(g, sh, { w: 2.4, seed: 3 });
  for (const sh of shapes) { g.save(); g.fillStyle = tint(col, 0.2); path(g, sh); g.fill(); g.restore(); }
  const all = shapes.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); g.beginPath(); for (const sh of shapes) { sh.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.clip();
  wash(g, ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.75, (y1 - y0) * 0.75, 40), { color: col, opacity: 0.9, seed: 5, edge: 0, bleed: 0.02 });
  if (o.paint) o.paint(g);
  pool(g, (x0 + x1) / 2 + 14, y1 + 4, (x1 - x0) * 0.55, (y1 - y0) * 0.4, shade(col, 0.45), 0.28);
  pool(g, (x0 + x1) / 2 - 10, y0 + (y1 - y0) * 0.25, (x1 - x0) * 0.35, (y1 - y0) * 0.2, '#ffffff', 0.35);
  g.restore();
  for (const sh of shapes.slice(0, 1)) furEdge(g, sh, { color: shade(col, 0.12), count: 26, len: 4, width: 1.2, alpha: 0.4, seed: 9 });
}

// ------------------------------------------------------------------ side-view geometry (perched, facing left)
const BODY0 = [[-52, -62], [-48, -86], [-30, -102], [0, -106], [30, -98], [58, -80], [78, -62], [60, -42], [26, -26], [-12, -22], [-40, -34]];
const WING0 = [[-28, -88], [-4, -100], [34, -94], [70, -78], [108, -62], [90, -54], [52, -52], [12, -54], [-20, -66]];
const TAIL0 = [[48, -78], [92, -74], [130, -64], [136, -54], [128, -45], [90, -48], [50, -52]];
const headC = (O) => [-36 - 40 * (O.sx - 1), -60 - 60 * O.sy - (O.hr - 34) * 0.5];
function tailShape(O, fan = 0) {
  const t = TAIL0.map(([x, y]) => [48 + (x - 48) * O.tail, y]);
  if (fan) { t[2][1] -= 10 * fan; t[3][1] += 2 * fan; t[4][1] += 12 * fan; t[3][0] += 4 * fan; }
  return sc(O, t);
}
function drawTail(g, O, fan = 0) {
  const T = tailShape(O, fan), tipX = 48 + 80 * O.tail * O.sx;
  form(g, smooth(T), O.wing, { base: tint(O.wing, 0.3), sh: 0.25, shw: 10, seed: 31, paint: (gg) => {
    pool(gg, tipX, -54, 18, 22, O.tip, 0.75); pool(gg, tipX + 10, -54, 8, 18, '#f4f0f4', 0.35);
    for (const dy of [-6, 4]) penLine(gg, [[60, -60 + dy * 0.4], [tipX + 10, -56 + dy]], { color: shade(O.wing, 0.4), w: 1, alpha: 0.35 });
  } });
}
const wingPts = (O) => sc(O, WING0.map(([x, y]) => [x < 50 ? x : 50 + (x - 50) * (0.85 + 0.15 * O.tail), y]));
function foldedWing(g, O, st = {}) {
  const W = wingPts(O);
  form(g, smooth(W), O.wing, { base: tint(O.wing, 0.3), sh: 0.3, shw: 12, dx: 3, dy: 6, seed: 33, paint: (gg) => {
    const tip = W[4];
    pool(gg, tip[0] - 26, tip[1] + 2, 34, 12, O.tip, 0.7);                 // darker primaries
    for (const [x, y] of [[8, -82], [28, -76]]) { const [px, py] = sc(O, [[x, y]])[0]; pool(gg, px, py, 9, 3.5, O.bar, 0.7); pool(gg, px + 14, py + 3, 7, 3, O.bar, 0.55); } // the two wing bars
    for (let k = 0; k < 3; k++) penLine(gg, [[tip[0] - 70 + k * 8, tip[1] - 14 + k * 4], [tip[0] - 8, tip[1] + 2]], { color: shade(O.wing, 0.5), w: 1.1, alpha: 0.4 });
    pool(gg, W[1][0] + 10, W[1][1] + 10, 26, 8, '#ffffff', 0.25);
  } });
}
// a tiny tidy bird leg: thigh hidden in the belly, the heel (bird's 'ankle') bends BACK, the foot grips at y = 0
function leg(g, O, x, near = true, grip = true) {
  const c = near ? O.leg : shade(O.leg, 0.15), top = [x, -26], heel = [x + 6, -12], foot = [x - 1, -2];
  penLine(g, smooth([top, heel, foot], false, 6), { color: INK, w: 6.2, alpha: 0.8 });
  penLine(g, smooth([top, heel, foot], false, 6), { color: c, w: 4, alpha: 1 });
  // toes: three forward (over the branch), one back
  const toes = grip ? [[[-1, -2], [-9, -1], [-13, 4]], [[-1, -2], [-7, 1], [-9, 6]], [[-1, -2], [7, 0], [9, 5]]] : [[[-1, -2], [-12, 0]], [[-1, -2], [-8, 2]], [[-1, -2], [7, 0]]];
  for (const t of toes) { const p = t.map(([u, v]) => [x + u, v]); penLine(g, p, { color: INK, w: 4.4, alpha: 0.75 }); penLine(g, p, { color: c, w: 2.6, alpha: 1 }); }
}
function beak(g, O, bx, by, open = 0, k = 1) {
  const bl = 15 * k, a = open * 0.62;
  const piv = [bx + 2, by + 2];
  const rotP = ([x, y]) => [piv[0] + (x - piv[0]) * Math.cos(-a) - (y - piv[1]) * Math.sin(-a), piv[1] + (x - piv[0]) * Math.sin(-a) + (y - piv[1]) * Math.cos(-a)];
  const LO = [[bx + 3, by + 1], [bx - bl * 0.55, by + 2.5], [bx - bl * 0.86, by + 3.2], [bx - bl * 0.5, by + 7], [bx + 3, by + 7]].map(rotP);
  const UP = [[bx + 3, by - 6.5], [bx - bl * 0.55, by - 5], [bx - bl, by + 0.5], [bx - bl * 0.6, by + 2.5], [bx + 3, by + 2.5]];
  if (open > 0.02) { // the inside of the mouth: a soft rosy wedge
    const M = smooth([[bx + 3, by], [bx - bl * 0.8, by + 1.5], LO[2], LO[3], [bx + 3, by + 5]]);
    g.save(); path(g, M); g.fillStyle = '#9a4656'; g.fill(); g.restore(); pool(g, LO[2][0] + 6, LO[2][1] - 2, 5, 3, '#e07a8a', 0.8);
  }
  form(g, smooth(LO), shade(O.beak, 0.08), { sh: 0.2, shw: 3, w: 1.6, seed: 41 });
  form(g, smooth(UP), O.beak, { sh: 0.2, shw: 3, w: 1.7, seed: 43, paint: (gg) => pool(gg, bx - bl * 0.3, by - 3, bl * 0.4, 2, '#ffffff', 0.4) });
  // the soft pale cere at the base
  g.save(); g.fillStyle = '#f4ecec'; g.beginPath(); g.ellipse(bx + 1, by - 5.5, 5.5 * k, 3 * k, -0.15, 0, TAU); g.fill(); g.restore();
  pool(g, bx + 1, by - 5.5, 4, 2, '#ffffff', 0.6);
}
function sheen(gg, O, x, y, R, k = 1) {
  pool(gg, x, y, R * 0.55 * k, R * 0.38 * k, O.sheen[0], 0.55); pool(gg, x + R * 0.28, y + R * 0.18, R * 0.4 * k, R * 0.3 * k, O.sheen[1], 0.5);
}
function nape(g, O, shapes, H, R, from = 0, to = 1.5, wing = null) {
  if (O.acc !== 'collar') return;
  g.save(); g.beginPath(); for (const sh of shapes) { sh.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.clip();
  if (wing) { g.beginPath(); g.rect(-1000, -1000, 2000, 2000); path(g, wing); g.clip('evenodd'); }   // tucked under the folded wing's edge
  collar(g, O, H[0], H[1], R * 0.98, from, to); g.restore();
}
function collar(gg, O, x, y, R, from, to) {
  const arc = []; for (let i = 0; i <= 16; i++) { const a = from + (to - from) * i / 16; arc.push([x + Math.cos(a) * R * 1.1, y + Math.sin(a) * R * 1.1]); }
  const arc2 = arc.map(([px, py]) => [px + (px - x) * 0.07, py + (py - y) * 0.07 - 3]);
  penLine(gg, arc2, { color: '#f8f4f0', w: 3, alpha: 0.7 });
  penLine(gg, arc, { color: '#2e2a34', w: 6.5, alpha: 0.88 });
}
function bow(g, O, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const d of [-1, 1]) {
    form(g, smooth([[0, 0], [d * 8, 6], [d * 12, 18], [d * 6, 17], [d * 2, 6]]), shade(O.bow, 0.1), { sh: 0.2, shw: 3, w: 1.5, seed: 51 + d });
    form(g, smooth([[0, 0], [d * 10, -9], [d * 18, -6], [d * 18, 5], [d * 10, 6]]), O.bow, { sh: 0.25, shw: 5, w: 1.6, seed: 53 + d, paint: (gg) => pool(gg, d * 11, -4, 5, 3, '#ffffff', 0.4) });
  }
  form(g, ellipse(0, 0, 5, 5.5, 14), shade(O.bow, 0.15), { sh: 0.2, shw: 3, w: 1.6, seed: 57 });
  g.restore();
}
// the head at (hx, hy): face to the left. o: eye open, happy, beak open, tilt
function sideHead(g, O, hx, hy, o = {}) {
  const R = O.hr;
  g.save(); g.translate(hx, hy); g.rotate(o.tilt || 0);
  const HD = ellipse(0, 0, R * 1.02, R * 0.97, 36);
  form(g, HD, O.head, { base: tint(O.head, 0.3), sh: 0.22, shw: R * 0.4, dx: 6, dy: -6, seed: 23, ink: false, paint: (gg) => {
    pool(gg, -R * 0.2, -R * 0.5, R * 0.5, R * 0.3, '#ffffff', 0.35);
    pool(gg, R * 0.5, R * 0.75, R * 0.6, R * 0.35, O.sheen[0], 0.3);
  } });
  { const arc = []; for (let i = 0; i <= 40; i++) { const a = (o.neckFrom ?? 2.15) + i / 40 * (TAU - (o.neckFrom ?? 2.15) + (o.neckTo ?? 0.55)); arc.push([Math.cos(a) * R * 1.02, Math.sin(a) * R * 0.97]); }
    ink(g, arc, { open: true, w: 2.3, seed: 29 }); }
  const ex = -R * 0.36, ey = -R * 0.1;
  pool(g, ex + 3, ey + R * 0.42, 10, 6.5, '#e8909c', 0.55);                // rosy cheek
  beak(g, O, -R * 0.92, R * 0.1, o.beak || 0);
  buttonEye(g, ex, ey, o.eye ?? 1, { R: 7, happy: !!o.happy });
  g.restore();
}
// ------------------------------------------------------------------ poses
function perch(g, O, st) {
  const B = smooth(sc(O, BODY0)), H = headC(O), R = O.hr;
  const NECK = ellipse(H[0] + R * 0.25, H[1] + R * 0.75, R * 0.72, R * 0.7, 24);
  drawTail(g, O);
  leg(g, O, 10 * O.sx, false);
  union(g, [B, NECK], O.body, { paint: (gg) => {
    pool(gg, -30 * O.sx, -66, 36 * O.sx, 32 * O.sy, O.breast, 0.85); pool(gg, -34, -80, 18, 14, '#ffffff', 0.3);
    sheen(gg, O, H[0] + R * 0.55, H[1] + R * 1.05, R);
  } });
  foldedWing(g, O);
  nape(g, O, [B, NECK], H, R, -0.1, 1.5, smooth(wingPts(O)));
  leg(g, O, -6 * O.sx, true);
  sideHead(g, O, H[0], H[1], { beak: st.beak, eye: st.eye, happy: st.happy, tilt: st.tilt });
  if (O.acc === 'bow') bow(g, O, H[0] + R * 0.18, H[1] + R * 0.98);
}
// seen from the front, turned a little to the left: both eyes, the beak in the middle, the blush breast, both wings
function three(g, O, st) {
  const R = O.hr, sx = O.sx, sy = O.sy, H = [-6, -66 - 64 * sy - (R - 40) * 0.4];
  // tail peeking out behind, to the right
  form(g, smooth([[20, -48], [70 * (0.6 + 0.4 * O.tail), -40], [82 * (0.6 + 0.4 * O.tail), -28], [74 * (0.6 + 0.4 * O.tail), -16], [24, -24]]), O.wing, { sh: 0.25, shw: 8, seed: 61, paint: (gg) => pool(gg, 76 * (0.6 + 0.4 * O.tail), -28, 14, 12, O.tip, 0.7) });
  // feet
  for (const fx of [-18, 8]) {
    penLine(g, [[fx, -24], [fx, -6]], { color: INK, w: 6, alpha: 0.75 }); penLine(g, [[fx, -24], [fx, -6]], { color: O.leg, w: 4 });
    for (const [u, v] of [[-9, 1], [0, 3], [8, 1]]) { penLine(g, [[fx, -6], [fx + u, v]], { color: INK, w: 4.2, alpha: 0.7 }); penLine(g, [[fx, -6], [fx + u, v]], { color: O.leg, w: 2.5 }); }
  }
  const BODY = smooth([[-4, -112 * sy], [30 * sx, -104 * sy], [52 * sx, -78 * sy], [54 * sx, -46], [40 * sx, -24], [0, -16], [-40 * sx, -24], [-54 * sx, -46], [-52 * sx, -80 * sy], [-34 * sx, -104 * sy]]);
  const NECK = ellipse(H[0] + 2, H[1] + R * 0.8, R * 0.78, R * 0.6, 24);
  union(g, [BODY, NECK], O.body, { paint: (gg) => {
    pool(gg, -8, -66, 40 * sx, 38 * sy, O.breast, 0.85); pool(gg, -16, -80, 18, 14, '#ffffff', 0.3);
    sheen(gg, O, H[0] - R * 0.55, H[1] + R * 0.95, R, 0.8); sheen(gg, O, H[0] + R * 0.6, H[1] + R * 0.95, R, 0.8);
    if (O.acc === 'collar') { collar(gg, O, H[0], H[1] + 3, R, -0.25, 0.75); collar(gg, O, H[0], H[1] + 3, R, Math.PI - 0.75 + 0.3, Math.PI + 0.25); }
  } });
  // folded wings at both sides (the right one, turned towards us, shows more)
  form(g, smooth([[30 * sx, -100 * sy], [56 * sx, -84 * sy], [64 * sx, -52], [56 * sx, -26], [42 * sx, -28], [38 * sx, -62]]), O.wing, { sh: 0.3, shw: 8, seed: 63, paint: (gg) => { pool(gg, 56 * sx, -34, 10, 12, O.tip, 0.6); pool(gg, 48 * sx, -66, 4, 8, O.bar, 0.6); } });
  form(g, smooth([[-36 * sx, -100 * sy], [-54 * sx, -82 * sy], [-58 * sx, -52], [-52 * sx, -30], [-44 * sx, -36], [-44 * sx, -66]]), O.wing, { sh: 0.3, shw: 6, seed: 65, paint: (gg) => pool(gg, -54 * sx, -38, 7, 10, O.tip, 0.6) });
  // the head, front-on and turned a little left
  const HD = ellipse(H[0], H[1], R * 1.03, R * 0.97, 36);
  form(g, HD, O.head, { base: tint(O.head, 0.3), sh: 0.25, shw: R * 0.45, dx: 6, dy: -6, seed: 23, paint: (gg) => pool(gg, H[0] - R * 0.25, H[1] - R * 0.5, R * 0.5, R * 0.3, '#ffffff', 0.35) });
  const E1 = [H[0] - R * 0.5, H[1] - R * 0.1], E2 = [H[0] + R * 0.3, H[1] - R * 0.1];
  pool(g, E1[0] - 2, E1[1] + R * 0.42, 9, 6, '#e8909c', 0.55); pool(g, E2[0] + 4, E2[1] + R * 0.42, 9, 6, '#e8909c', 0.55);
  // the beak, seen nearly end-on: a small soft cone pointing down-left
  const bx = H[0] - R * 0.12, by = H[1] + R * 0.12, open = st.beak || 0;
  if (open > 0.02) { g.save(); g.fillStyle = '#9a4656'; g.beginPath(); g.ellipse(bx - 3, by + 9, 5, 4 * open + 1, 0, 0, TAU); g.fill(); g.restore(); }
  form(g, smooth([[bx - 8, by + 8 + 6 * open], [bx - 6, by + 13 + 6 * open], [bx + 3, by + 9 + 6 * open], [bx + 2, by + 5]]), shade(O.beak, 0.08), { sh: 0.2, shw: 3, w: 1.5, seed: 71 });
  form(g, smooth([[bx - 8, by - 4], [bx + 6, by - 4], [bx + 5, by + 6], [bx - 4, by + 11], [bx - 11, by + 6]]), O.beak, { sh: 0.2, shw: 3, w: 1.6, seed: 73 });
  g.save(); g.fillStyle = '#f4ecec'; g.beginPath(); g.ellipse(bx - 1, by - 4, 7, 3, 0, 0, TAU); g.fill(); g.restore();
  for (const E of [E1, E2]) buttonEye(g, E[0], E[1], st.eye ?? 1, { R: 7, happy: !!st.happy });
  if (O.acc === 'bow') bow(g, O, H[0] - 2, H[1] + R * 1.0);
}
// flying, wings spread in a V: the far wing up behind, the near wing up and back, legs tucked, tail fanned
const WSP = [[-12, 6], [-20, -30], [-18, -68], [-8, -102], [8, -134], [26, -156], [36, -146], [38, -134], [48, -132], [48, -118], [58, -114], [58, -100], [66, -96], [62, -80], [68, -72], [58, -50], [46, -24], [28, 4]];
function spreadWing(g, O, sx, sy, a, far) {
  const k = 0.95 + 0.15 * (O.sx - 1) * 3, col = far ? shade(O.wing, 0.14) : O.wing;
  const W = tr(WSP, a, sx, sy, k);
  form(g, smooth(W), col, { base: tint(col, 0.25), sh: 0.3, shw: 14, dx: 4, dy: 4, seed: far ? 81 : 83, paint: (gg) => {
    gg.save(); gg.translate(sx, sy); gg.rotate(a); gg.scale(k, k);
    pool(gg, 34, -128, 32, 30, far ? shade(O.tip, 0.1) : O.tip, 0.75);                 // dark primary tips
    for (const [x, y] of [[14, -54], [26, -46]]) pool(gg, x, y, 4, 10, O.bar, 0.65);   // wing bars
    for (const [x0, y0, x1, y1] of [[6, -60, 30, -150], [14, -58, 44, -130], [22, -54, 56, -110], [30, -50, 62, -90]]) penLine(gg, [[x0, y0], [x1, y1]], { color: shade(col, 0.5), w: 1.1, alpha: 0.4 });
    pool(gg, -4, -30, 12, 26, '#ffffff', far ? 0.1 : 0.3);
    gg.restore();
  } });
}
function fly(g, O, st) {
  const R = O.hr;
  g.save(); g.rotate(0.12);                            // a little nose-down glide-flap
  const H = headC(O), B = smooth(sc(O, BODY0.map(([x, y]) => [x, y < -30 ? y : y + 4])));
  const SH = sc(O, [[-4, -96]])[0];
  spreadWing(g, O, SH[0] + 14, SH[1] + 4, -0.42, true);
  drawTail(g, O, 1);
  const NECK = ellipse(H[0] + R * 0.25, H[1] + R * 0.75, R * 0.72, R * 0.7, 24);
  // tucked feet: two little coral bumps under the tail
  for (const fx of [34, 44]) { g.save(); g.fillStyle = O.leg; g.beginPath(); g.ellipse(fx, -30, 7, 4, 0.3, 0, TAU); g.fill(); g.restore(); penLine(g, ellipse(fx, -30, 7, 4, 14, 0.3), { closed: true, color: INK, w: 1.4, alpha: 0.7 }); }
  union(g, [B, NECK], O.body, { paint: (gg) => {
    pool(gg, -30 * O.sx, -66, 36 * O.sx, 30 * O.sy, O.breast, 0.85);
    sheen(gg, O, H[0] + R * 0.55, H[1] + R * 1.05, R);
  } });
  sideHead(g, O, H[0], H[1], { beak: st.beak, eye: 1, tilt: -0.1 });
  nape(g, O, [B, NECK], H, R);
  if (O.acc === 'bow') bow(g, O, H[0] + R * 0.18, H[1] + R * 0.98);
  spreadWing(g, O, SH[0], SH[1], 0.5, false);
  g.restore();
}
// asleep in a twiggy nest: sunk down round, head tucked low onto her chest, eyes closed
function nestTwigs(g, x0, x1, y0, y1, n, seed, a = 0.85) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * r(), x = x0 + (x1 - x0) * r(), L = 30 + 40 * r(), an = (r() - 0.5) * 0.6;
    penLine(g, [[x - Math.cos(an) * L / 2, y - Math.sin(an) * L / 2], [x + Math.cos(an) * L / 2, y + Math.sin(an) * L / 2]], { color: ['#5a3e26', '#7a5636', '#a07a50'][k % 3], w: 2 + r() * 1.5, alpha: a }); }
}
function nest(g, O, st) {
  const R = O.hr;
  // the back rim of the nest
  form(g, smooth([[-110, -40], [-96, -62], [0, -70], [104, -60], [118, -40], [0, -36]]), '#6e4e30', { sh: 0.2, seed: 91, paint: (gg) => nestTwigs(gg, -110, 118, -70, -36, 30, 7) });
  g.save(); g.translate(0, 18);
  drawTail(g, O);
  const B = smooth(sc(O, BODY0.map(([x, y]) => [x, y + 6])));
  const H = [headC(O)[0] + 8, headC(O)[1] + 26];
  const NECK = ellipse(H[0] + R * 0.25, H[1] + R * 0.6, R * 0.72, R * 0.6, 24);
  union(g, [B, NECK], O.body, { paint: (gg) => {
    pool(gg, -30 * O.sx, -62, 36 * O.sx, 30 * O.sy, O.breast, 0.85);
    sheen(gg, O, H[0] + R * 0.6, H[1] + R * 0.85, R);
  } });
  foldedWing(g, O);
  nape(g, O, [B, NECK], H, R, -0.2, 1.3, smooth(wingPts(O)));
  sideHead(g, O, H[0], H[1], { eye: 0, tilt: 0.28 });
  if (O.acc === 'bow') bow(g, O, H[0] + R * 0.3, H[1] + R * 0.92);
  g.restore();
  // the front of the nest, over her tummy
  const FR = smooth([[-120, -44], [-80, -30], [0, -24], [96, -30], [126, -44], [118, -10], [60, 8], [-60, 8], [-114, -10]]);
  form(g, FR, '#8a6440', { base: '#7a5838', sh: 0.3, shw: 16, seed: 93, paint: (gg) => { nestTwigs(gg, -126, 126, -44, 8, 60, 11); pool(gg, 0, 6, 120, 14, '#3a2414', 0.35); } });
}
function drawRaw(g, O, st) { ({ perch, three, fly, nest })[st.pose || 'perch'](g, O, st); }
export function drawDove(g, O, st = {}, res = 3) {
  baked(g, 'dove' + O.name + JSON.stringify(st), [-190, -320, 210, 40], res, (gg) => drawRaw(gg, O, st));
}
