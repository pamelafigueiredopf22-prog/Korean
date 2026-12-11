// Biscuit, the traveller's little dog: design options (stills only). ONE EAR UP AND ONE EAR DOWN.
// Clearly not puppy3 (the Town Mouse puppy: a wheaten, tufty terrier with a grey saddle, two folded flop ears, a beard):
// these are other breeds, colours and silhouettes. Storybook proportions: a big round head, a short muzzle, button eyes.
// FACING LEFT, paws on the ground at y = 0, about 150 units to the tip of the up-ear (the traveller is ~300 to his hat).
// The body, tapered neck, haunch and near legs are painted as ONE form (each piece inked, then one fill laid over them
// all, so only the outer silhouette keeps its line); the muzzle is part of the head's outline. Legs are shaped: the front
// legs have a wrist, the hind legs a thick thigh and a hock pointing back, small paws. Both ears grow from the crown,
// bases side by side: the FAR ear stands up (about half the head's height), the NEAR ear folds over at its middle and
// hangs forward and down beside the face, behind the eye (the eye always shows).
//   drawDog(g, O, st, res)   st.pose: 'trot' | 'sit' | 'sleep' | 'head'
import { smooth, ellipse, fluffy, rgba, shade, tint, mix, penLine, path, pool, furEdge, shadeEdge, wash } from '../../engine/watercolor.js';
import { buttonEye } from '../../engine/characters/kit.js';
import { smileMouth } from '../../engine/characters/rig3.js';
import { baked, form, ink, tube, INK } from './paint.js';

export const DOG = {
  A: { name: 'A  "Jack Russell"', note: 'a smooth little white terrier with toffee-tan patches (one over his up-ear eye), a perky stub tail, a blue collar',
    kind: 'jack', fur: '#f6f0e4', patch: '#c47c40', ear: '#c47c40', earDown: '#b8703a', legL: 24, bodyX: 1, fluff: 0, collar: '#4f7aa8' },
  B: { name: 'B  "Corgi pup"', note: 'red-gold and white, long and low on tiny legs, a fluffy white bottom, big ears (one stands tall, one flops)',
    kind: 'corgi', fur: '#dc8e44', patch: '#f8f2e6', ear: '#d0823a', earDown: '#c87a36', legL: 15, bodyX: 1.22, fluff: 0.8, collar: '#4f7aa8' },
  C: { name: 'C  "Spotty"', note: 'a leggy white pup with round black spots, black ears and a long, waggy tail: a little dalmatian-ish mongrel',
    kind: 'spotty', fur: '#f8f4ec', patch: '#2e2a28', ear: '#2e2a28', earDown: '#2e2a28', legL: 30, bodyX: 1.0, fluff: 0, collar: '#c8463a' },
};
const TAU = Math.PI * 2;
const BASE = '#f2e7d3';

// paint several overlapping pieces as one form
function union(g, shapes, col, o = {}) {
  for (const sh of shapes) ink(g, sh, { w: 2.4, seed: 3 });
  for (const sh of shapes) { g.save(); g.fillStyle = tint(col, 0.2); path(g, sh); g.fill(); g.restore(); }
  const all = shapes.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); g.beginPath(); for (const sh of shapes) { sh.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.clip();
  // one wash and one shading over the whole union, so the pieces never show a seam
  wash(g, ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.75, (y1 - y0) * 0.75, 40), { color: col, opacity: 0.9, seed: 5, edge: 0, bleed: 0.02 });
  if (o.paint) o.paint(g);
  pool(g, (x0 + x1) / 2 + 10, y1 + 6, (x1 - x0) * 0.6, (y1 - y0) * 0.45, shade(col, 0.5), 0.3);
  pool(g, (x0 + x1) / 2 - 10, y0 + (y1 - y0) * 0.25, (x1 - x0) * 0.35, (y1 - y0) * 0.2, '#ffffff', 0.35);
  g.restore();
  if (o.fluff) for (const sh of shapes.slice(0, 1)) furEdge(g, sh, { color: shade(col, 0.15), count: 50, len: 7 * o.fluff, width: 1.4, alpha: 0.6, seed: 9 });
}
// ------------------------------------------------------------------ shapes
// a limb along a centre line with a width per point and a round end (shoulder end hidden in the body)
function limbVar(pts, ws) {
  const c = smooth(pts, false, 8), n = c.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const u = (i / (n - 1)) * (ws.length - 1), k = Math.min(ws.length - 2, Math.floor(u)), w = (ws[k] + (ws[k + 1] - ws[k]) * (u - k)) / 2;
    L.push([c[i][0] - dy * w, c[i][1] + dx * w]); R.push([c[i][0] + dy * w, c[i][1] - dx * w]);
  }
  const e = c[n - 1], p = c[n - 2], a0 = Math.atan2(e[1] - p[1], e[0] - p[0]), we = ws[ws.length - 1] / 2, cap = [];
  for (let k = 1; k < 8; k++) { const u = a0 - Math.PI / 2 + (k / 8) * Math.PI; cap.push([e[0] + Math.cos(u) * we, e[1] + Math.sin(u) * we]); }
  return L.concat(cap, R.reverse());
}
// a soft fur tuft breaking the outline at (x, y), pointing along angle a
function tuft(g, x, y, a, s, col) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  const sh = smooth([[-2, -7], [6, -6], [11, -3], [6, -1], [10, 2], [5, 4], [8, 7], [-2, 7]]);
  g.fillStyle = col; path(g, sh); g.fill();
  penLine(g, smooth([[5, -6], [11, -3], [6, -1], [10, 2], [5, 4], [8, 7]], false), { color: INK, w: 1.5, alpha: 0.7, weight: () => 0.8 });
  g.restore();
}
const legCol = (O) => (O.kind === 'corgi' ? O.fur : O.fur);
// clean white socks for the corgi: the lower leg filled white, with a soft edge
function sock(gg, O, sh, yTop) { if (O.kind !== 'corgi') return; gg.save(); path(gg, sh); gg.clip(); gg.fillStyle = O.patch; gg.fillRect(-300, yTop, 600, 300); gg.restore(); }

// ------------------------------------------------------------------ ears: both mounted at the crown, side by side
const EAR_UP = (b) => smooth([[-9 * b, 4], [-10 * b, -10 * b], [-5 * b, -24 * b], [2 * b, -28 * b], [8 * b, -20 * b], [10 * b, -6 * b], [9 * b, 4]]);
const EAR_FOLD = (b) => smooth([[-8 * b, 2], [-8 * b, -8 * b], [-2 * b, -15 * b], [7 * b, -15 * b], [12 * b, -8 * b], [12 * b, 6 * b], [9 * b, 18 * b], [3 * b, 22 * b], [-2 * b, 16 * b], [-1 * b, 4 * b]]);
// ------------------------------------------------------------------ the head (centred on 0, 0, facing left 3/4)
const HEAD = smooth([[-42, 8], [-43, 16], [-34, 24], [-16, 27], [4, 24], [22, 14], [26, -6], [16, -24], [-2, -30], [-20, -26], [-30, -14], [-38, 0]]);
function head(g, O, st) {
  const K = O.kind, sleep = st.pose === 'sleep', b = K === 'corgi' ? 1.15 : 1;
  // the FAR ear stands up from the crown (base hidden by the skull), about half the head's height
  g.save(); g.translate(-8, -24); g.rotate(sleep ? -0.5 : -0.12);
  form(g, EAR_UP(b), O.ear, { base: tint(O.ear, 0.3), sh: 0.25, shw: 8, seed: 21, paint: (gg) => pool(gg, 0, -12, 4, 10, '#e8a090', K === 'spotty' ? 0 : 0.5) }); g.restore();
  form(g, HEAD, O.fur, { base: tint(O.fur, 0.3), sh: 0.25, shw: 20, dx: 6, dy: -6, seed: 23, paint: (gg) => {
    if (K === 'jack') pool(gg, 8, -14, 22, 18, O.patch, 0.95);                             // a tan patch on the crown, behind the eye
    if (K === 'corgi') { pool(gg, -14, 14, 26, 14, O.patch, 0.95); pool(gg, -12, -10, 6, 22, O.patch, 0.9); } // white muzzle and blaze
    if (K === 'spotty') { for (const [x, y, rr] of [[14, 2, 5], [-18, -22, 4], [10, 14, 3.5]]) { gg.fillStyle = O.patch; gg.beginPath(); gg.arc(x, y, rr, 0, TAU); gg.fill(); } }
    pool(gg, -22, -16, 16, 10, '#ffffff', 0.4);
  } });
  // cheek tufts at the back of the jaw
  const cf = K === 'corgi' ? O.patch : O.fur;
  tuft(g, 20, 13, 0.5, 0.6, cf);
  // cheeks, eyes (same size), nose, a one-piece mouth
  pool(g, -6, 10, 10, 6, '#ec8a7a', 0.5); pool(g, -32, 10, 6, 5, '#ec8a7a', 0.4);
  const eo = sleep ? 0 : 1, hp = st.happy;
  buttonEye(g, -7, -6, eo, { R: 5.6, happy: hp }); buttonEye(g, -29, -8, eo, { R: 5.6, happy: hp });
  g.save(); g.fillStyle = '#2a2220'; g.beginPath(); g.moveTo(-48, 6); g.bezierCurveTo(-48, 0, -36, -1, -35, 5); g.quadraticCurveTo(-38, 13, -42, 13); g.quadraticCurveTo(-47, 12, -48, 6); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-43, 3, 3, 1.5, -0.2, 0, TAU); g.fill(); g.restore();
  penLine(g, [[-41, 13], [-39, 18]], { color: INK, w: 1.3, alpha: 0.6 });
  if (sleep) smileMouth(g, -36, 19, 12, 0, 0.6, { lw: 1.6 });
  else smileMouth(g, -36, 19, 16, st.pant ? 0.7 : 0.15, 0.9, { deep: 6, lw: 1.6 });
  // the NEAR ear: rises from the crown beside the far one, folds over at its middle, the flap hangs forward and down
  // beside the face, behind the near eye
  g.save(); g.translate(8, -25); g.rotate(sleep ? 0.2 : 0);
  const E = EAR_FOLD(b);
  form(g, E, O.earDown, { base: tint(O.earDown, 0.3), sh: 0.3, shw: 8, seed: 25 });
  penLine(g, smooth([[-7 * b, -7 * b], [2 * b, -12 * b], [11 * b, -6 * b]], false), { color: INK, w: 1.5, alpha: 0.6 }); // the fold
  g.restore();
}
// ------------------------------------------------------------------ legs, paws, tail
const FRONT_W = [22, 16, 10, 11], HIND_W = [32, 19, 10, 11];
function paw(g, O, e, far, dir = -1) {
  const col = far ? shade(O.kind === 'corgi' ? O.patch : O.fur, 0.07) : (O.kind === 'corgi' ? O.patch : O.fur);
  const P = smooth([[e[0] + dir * 10, e[1] + 3], [e[0] + dir * 9, e[1] - 4], [e[0], e[1] - 6], [e[0] - dir * 6, e[1] - 3], [e[0] - dir * 6, e[1] + 3]]);
  form(g, P, col, { base: tint(col, 0.2), sh: 0.2, shw: 4, w: 1.7, seed: 32 + e[0] });
  for (const t of [3, 7]) penLine(g, [[e[0] + dir * t, e[1] + 3], [e[0] + dir * t, e[1] - 1]], { color: INK, w: 1.1, alpha: 0.5 });
}
// a far leg (behind the body): painted on its own, a touch darker; its top is hidden by the body
function farLeg(g, O, pts, ws) {
  const col = shade(O.fur, 0.07), sh = limbVar(pts, ws);
  form(g, sh, col, { base: tint(col, 0.2), sh: 0.25, shw: 8, dx: 3, dy: 0, seed: 31 + pts[0][0], paint: (gg) => sock(gg, O, sh, pts[1][1] + 6) });
  paw(g, O, pts[pts.length - 1], true);
}
const HS = 1.3; // the head is drawn big: storybook proportions
function bighead(g, O, st, x, y, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.scale(HS, HS); head(g, O, st); g.restore(); }
function tail(g, O, pts) {
  const w = O.kind === 'corgi' ? 18 : O.kind === 'spotty' ? 10 : 12, col = O.kind === 'jack' ? O.patch : O.fur;
  form(g, tube(pts, w, w * 0.55), col, { base: tint(col, 0.2), sh: 0.25, shw: 6, seed: 41 });
  const e = pts[pts.length - 1], p = pts[pts.length - 2];
  if (O.kind !== 'corgi') tuft(g, e[0], e[1], Math.atan2(e[1] - p[1], e[0] - p[0]), 0.75, col);
}
function collar(g, O, x, y, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  form(g, smooth([[-13, -4], [0, -6], [13, -4], [13, 4], [0, 6], [-13, 4]]), O.collar, { sh: 0.2, shw: 4, w: 1.6, seed: 51 });
  g.fillStyle = '#e2b84a'; g.beginPath(); g.arc(-4, 10, 4.5, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.2; g.stroke(); g.restore();
}
function spots(g, O, list) { if (O.kind !== 'spotty') return; for (const [x, y, rr] of list) { g.fillStyle = rgba(O.patch, 0.92); g.beginPath(); g.ellipse(x, y, rr, rr * 0.85, 0.3, 0, TAU); g.fill(); } }

function drawRaw(g, O, st) {
  const K = O.kind, pose = st.pose || 'trot', X = O.bodyX, LL = O.legL;
  const tcol = K === 'corgi' ? O.patch : O.fur;
  if (pose === 'head') { g.save(); g.scale(2, 2); head(g, O, st); g.restore(); return; }
  if (pose === 'trot') {
    const B = -(LL + 14), f = (x) => x * X, k = LL / 30;  // B: the bottom of the chest
    const lx = (x, y) => [f(x), y];
    // far legs: the front one reaching forward, the hind one pushing back
    farLeg(g, O, [lx(-36, B - 6), lx(-42, B + 12 * k), lx(-50, -13), lx(-55, -4)], FRONT_W);
    farLeg(g, O, [lx(50, B - 16), lx(44, B + 8 * k), lx(62, -15), lx(60, -4)], HIND_W);
    if (K === 'corgi') tail(g, O, [lx(58, B - 36), lx(66, B - 40)]);
    else tail(g, O, [lx(56, B - 38), lx(64, B - 54), lx(K === 'spotty' ? 76 : 68, B - (K === 'spotty' ? 76 : 66))]);
    // a deep chest, a tucked waist, a round haunch; a neck tapering from the chest up into the head
    const body = smooth([lx(-22, B - 48), lx(-40, B - 36), lx(-46, B - 16), lx(-34, B + 3), lx(-10, B + 4), lx(12, B - 8), lx(28, B - 12), lx(46, B - 6), lx(62, B - 18), lx(64, B - 36), lx(50, B - 50), lx(20, B - 48)]);
    const neck = smooth([lx(-48, B - 24), [-44 * X - 12, B - 48], [-44 * X - 6, B - 64], [-44 * X + 18, B - 68], [-44 * X + 24, B - 54], lx(-14, B - 44)]);
    const nf = [lx(-26, B - 6), lx(-24, B + 12 * k), lx(-14, -13), lx(-10, -4)], nh = [lx(40, B - 16), lx(30, B + 8 * k), lx(44, -15), lx(40, -4)];
    const F = limbVar(nf, FRONT_W), Hh = limbVar(nh, HIND_W);
    const bum = K === 'corgi' ? [fluffy(f(56), B - 22, 22, 22, 9, 0.25, 4)] : [];
    union(g, [body, neck, F, Hh, ...bum], O.fur, { paint: (gg) => {
      if (K === 'jack') pool(gg, f(30), B - 34, 22, 14, O.patch, 0.95);
      if (K === 'corgi') { pool(gg, f(-40), B - 18, 18, 30, O.patch, 0.95); pool(gg, f(8), B + 4, 40, 9, O.patch, 0.9); pool(gg, f(58), B - 22, 16, 18, O.patch, 0.95); sock(gg, O, F, nf[1][1] + 6); sock(gg, O, Hh, nh[1][1] + 6); }
      spots(gg, O, [[f(-6), B - 34, 6], [f(20), B - 24, 7], [f(44), B - 36, 5], [f(8), B - 6, 4.5], [f(-22), B + 10, 3.5]]);
    } });
    for (const [x, y, a] of [[-46, B - 14, Math.PI], [-44, B - 4, Math.PI * 0.8], [-40, B - 26, Math.PI * 1.1]]) tuft(g, f(x), y, a, 0.8, tcol); // chest
    for (const [x, y, a] of [[64, B - 28, 0], [60, B - 14, 0.5]]) tuft(g, f(x), y, a, 0.8, O.fur);                                  // back of the haunch
    paw(g, O, nf[3]); paw(g, O, nh[3]);
    collar(g, O, -44 * X + 6, B - 56, 1.0);
    bighead(g, O, st, -44 * X - 2, B - 82);
    return;
  }
  if (pose === 'sit') {
    const s = K === 'corgi' ? 0.82 : 1;
    if (K === 'corgi') tail(g, O, [[42, -10], [52, -8]]); else tail(g, O, [[44, -8], [64, -6], [78, -16]]);
    farLeg(g, O, [[-12, -64 * s], [-12, -36 * s], [-12, -12], [-17, -4]], FRONT_W);
    const body = smooth([[-20, -104 * s], [-36, -86 * s], [-42, -60 * s], [-34, -32 * s], [-16, -12], [20, -2], [50, -12], [54, -40 * s], [42, -66 * s], [16, -90 * s], [0, -104 * s]]);
    const haunch = ellipse(24, -30 * s, 30, 30 * s, 24);
    const neck = smooth([[-34, -92 * s], [-40, -112 * s], [-34, -130 * s], [-10, -134 * s], [0, -116 * s], [2, -98 * s]]);
    const nf = [[-28, -64 * s], [-30, -36 * s], [-30, -12], [-35, -4]], F = limbVar(nf, FRONT_W);
    union(g, [body, haunch, neck, F, ...(K === 'corgi' ? [fluffy(34, -20, 22, 18, 9, 0.25, 4)] : [])], O.fur, { paint: (gg) => {
      if (K === 'jack') pool(gg, 30, -48, 20, 16, O.patch, 0.95);
      if (K === 'corgi') { pool(gg, -28, -76, 16, 44, O.patch, 0.95); sock(gg, O, F, -34 * s); }
      spots(gg, O, [[10, -74, 6], [32, -42, 7], [-14, -44, 4.5], [22, -14, 4]]);
    } });
    penLine(g, smooth([[4, -52 * s], [24, -58 * s], [46, -42 * s]], false), { color: INK, w: 1.6, alpha: 0.45 }); // the haunch line
    for (const [x, y, a] of [[-42, -62 * s, Math.PI], [-40, -76 * s, Math.PI * 1.1]]) tuft(g, x, y, a, 0.8, tcol);
    tuft(g, 54, -26 * s, 0.2, 0.8, O.fur);
    form(g, smooth([[-10, 2], [-10, -6], [6, -10], [22, -6], [22, 2]]), K === 'corgi' ? O.patch : O.fur, { sh: 0.2, shw: 5, w: 1.8, seed: 61 });     // hind foot
    paw(g, O, nf[3]);
    collar(g, O, -18, -112 * s, 0.25);
    bighead(g, O, st, -22, -140 * s, -0.12);
    return;
  }
  if (pose === 'sleep') {
    // curled up round, head resting on the front paws, the tail wrapped round the front
    const body = smooth([[-46, -30], [-30, -58], [6, -66], [44, -56], [64, -30], [60, -6], [20, 4], [-30, 4], [-52, -10]]);
    union(g, [body, ...(K === 'corgi' ? [fluffy(56, -24, 18, 18, 9, 0.25, 4)] : [])], O.fur, { paint: (gg) => {
      if (K === 'jack') pool(gg, 22, -42, 26, 16, O.patch, 0.95);
      if (K === 'corgi') pool(gg, 0, 0, 60, 10, O.patch, 0.9);
      spots(gg, O, [[0, -44, 6], [30, -30, 7], [-20, -24, 5], [46, -44, 4.5]]);
    } });
    penLine(g, smooth([[14, -30], [30, -46], [50, -34]], false), { color: INK, w: 1.6, alpha: 0.4 });
    tuft(g, 64, -36, -0.2, 0.8, O.fur);
    if (K !== 'corgi') tail(g, O, [[58, -8], [30, 4], [-10, 6], [-36, 2]]);
    for (const x of [-60, -76]) paw(g, O, [x, -2], false);
    bighead(g, O, st, -50, -30, -0.12);
    g.save(); g.fillStyle = rgba('#e8d8b8', 0.85); g.font = 'italic 20px Fell, serif'; g.fillText('z', -104, -80); g.font = 'italic 15px Fell, serif'; g.fillText('z', -114, -98); g.restore();
  }
}
export function drawDog(g, O, st = {}, res = 2) {
  baked(g, 'dog' + O.kind + JSON.stringify(st), st.pose === 'head' ? [-130, -170, 100, 90] : [-140, -210, 110, 20], res, (gg) => drawRaw(gg, O, st));
}
