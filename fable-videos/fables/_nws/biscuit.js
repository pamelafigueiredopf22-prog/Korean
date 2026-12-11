// Biscuit, the traveller's little dog: design options (stills only). ONE EAR UP AND ONE EAR DOWN.
// Clearly not puppy3 (the Town Mouse puppy: a wheaten, tufty terrier with a grey saddle, two folded flop ears, a beard):
// these are other breeds, colours and silhouettes. Storybook proportions: a big round head, a short muzzle, button eyes.
// FACING LEFT, paws on the ground at y = 0, about 150 units to the tip of the up-ear (the traveller is ~300 to his hat).
// The body, neck and haunch are painted as ONE form (each piece inked, then the fill laid over all of them, so only the
// outer silhouette keeps its line); the muzzle is part of the head's outline. The UP ear is the far one (it stands up
// behind the crown), the DOWN ear is the near one (it flops over the side of the head), so both always show.
//   drawDog(g, O, st, res)   st.pose: 'trot' | 'sit' | 'sleep' | 'head'
import { smooth, ellipse, fluffy, rgba, shade, tint, mix, penLine, path, pool, furEdge, shadeEdge, wash } from '../../engine/watercolor.js';
import { buttonEye } from '../../engine/characters/kit.js';
import { smileMouth } from '../../engine/characters/rig3.js';
import { baked, form, ink, tube, INK } from './paint.js';

export const DOG = {
  A: { name: 'A  "Jack Russell"', note: 'a smooth little white terrier with toffee-tan patches (one over his up-ear eye), a perky stub tail, a blue collar',
    kind: 'jack', fur: '#f6f0e4', patch: '#c47c40', ear: '#c47c40', earDown: '#b8703a', legL: 30, bodyX: 1, fluff: 0, collar: '#4f7aa8' },
  B: { name: 'B  "Corgi pup"', note: 'red-gold and white, long and low on tiny legs, a fluffy white bottom, big ears (one stands tall, one flops)',
    kind: 'corgi', fur: '#dc8e44', patch: '#f8f2e6', ear: '#d0823a', earDown: '#c87a36', legL: 17, bodyX: 1.22, fluff: 0.8, collar: '#4f7aa8' },
  C: { name: 'C  "Spotty"', note: 'a leggy white pup with round black spots, black ears and a long, waggy tail: a little dalmatian-ish mongrel',
    kind: 'spotty', fur: '#f8f4ec', patch: '#2e2a28', ear: '#2e2a28', earDown: '#2e2a28', legL: 38, bodyX: 1.0, fluff: 0, collar: '#c8463a' },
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
function earUp(O) { const b = O.kind === 'corgi' ? 1.12 : 1; return smooth([[-15 * b, 4], [-13 * b, -14 * b], [-5 * b, -30 * b], [5 * b, -33 * b], [12 * b, -18 * b], [15 * b, 4]]); }
function earDown(O) { const b = O.kind === 'corgi' ? 1.05 : 1; return smooth([[-9 * b, 0], [7 * b, -5], [12 * b, 10 * b], [8 * b, 27 * b], [-1 * b, 32 * b], [-9 * b, 20 * b]]); }

// ------------------------------------------------------------------ the head (centred on 0, 0, facing left 3/4)
const HEAD = smooth([[-42, 8], [-43, 16], [-34, 24], [-16, 27], [4, 24], [22, 14], [26, -6], [16, -24], [-2, -30], [-20, -26], [-30, -14], [-38, 0]]);
function head(g, O, st) {
  const K = O.kind, sleep = st.pose === 'sleep';
  // the UP ear, the far one, standing behind the crown
  g.save(); g.translate(6, -22); g.rotate(sleep ? 0.9 : 0.25); form(g, earUp(O), O.ear, { base: tint(O.ear, 0.3), sh: 0.25, shw: 8, seed: 21, paint: (gg) => pool(gg, 1, -12, 5, 12, '#e8a090', K === 'spotty' ? 0 : 0.5) }); g.restore();
  form(g, HEAD, O.fur, { base: tint(O.fur, 0.3), sh: 0.25, shw: 20, dx: 6, dy: -6, seed: 23, fur: O.fluff ? 30 : 0, paint: (gg) => {
    if (K === 'jack') pool(gg, 4, -12, 24, 20, O.patch, 0.95);                             // a tan patch round the near eye and up-ear side
    if (K === 'corgi') { pool(gg, -14, 14, 26, 14, O.patch, 0.95); pool(gg, -10, -10, 6, 22, O.patch, 0.9); } // white muzzle and blaze
    if (K === 'spotty') { for (const [x, y, rr] of [[14, -14, 5], [-18, -22, 4], [10, 10, 3.5]]) { gg.fillStyle = O.patch; gg.beginPath(); gg.arc(x, y, rr, 0, TAU); gg.fill(); } }
    pool(gg, -22, -16, 16, 10, '#ffffff', 0.4);
  } });
  // cheeks, eyes (same size), nose, a one-piece mouth
  pool(g, -4, 10, 10, 6, '#ec8a7a', 0.5); pool(g, -32, 10, 6, 5, '#ec8a7a', 0.4);
  const eo = sleep ? 0 : 1, hp = st.happy;
  if (K === 'jack' && !sleep) { g.save(); g.fillStyle = 'rgba(246,240,228,0.9)'; g.beginPath(); g.arc(-4, -6, 8.5, 0, TAU); g.fill(); g.restore(); }
  buttonEye(g, -4, -6, eo, { R: 5.6, happy: hp }); buttonEye(g, -28, -8, eo, { R: 5.6, happy: hp });
  g.save(); g.fillStyle = '#2a2220'; g.beginPath(); g.moveTo(-48, 6); g.bezierCurveTo(-48, 0, -36, -1, -35, 5); g.quadraticCurveTo(-38, 13, -42, 13); g.quadraticCurveTo(-47, 12, -48, 6); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-43, 3, 3, 1.5, -0.2, 0, TAU); g.fill(); g.restore();
  penLine(g, [[-41, 13], [-39, 18]], { color: INK, w: 1.3, alpha: 0.6 });
  if (sleep) smileMouth(g, -36, 19, 12, 0, 0.6, { lw: 1.6 });
  else smileMouth(g, -36, 19, 16, st.pant ? 0.7 : 0.15, 0.9, { deep: 6, lw: 1.6 });
  // the DOWN ear, the near one, flopped over the side of the head
  g.save(); g.translate(12, -24); g.rotate(sleep ? -0.1 : 0.3); form(g, earDown(O), O.earDown, { base: tint(O.earDown, 0.3), sh: 0.3, shw: 8, seed: 25 }); g.restore();
}
// ------------------------------------------------------------------ legs, paws, tail
function leg(g, O, pts, far) {
  const col = far ? shade(O.kind === 'corgi' ? O.patch : O.fur, 0.06) : (O.kind === 'corgi' ? O.patch : O.fur);
  const sh = tube(pts, 19, 16);
  form(g, sh, col, { base: tint(col, 0.2), sh: 0.25, shw: 8, dx: 3, dy: 0, seed: 31 + pts[0][0] });
  const e = pts[pts.length - 1];
  form(g, ellipse(e[0] - 3, e[1] - 1, 12, 7, 18), col, { base: tint(col, 0.2), sh: 0.2, shw: 5, w: 1.8, seed: 32 + pts[0][0] });
}
const legShape = (pts) => tube(pts, 19, 16);
function paw(g, O, e, far) { const col = far ? shade(O.kind === 'corgi' ? O.patch : O.fur, 0.06) : (O.kind === 'corgi' ? O.patch : O.fur); form(g, ellipse(e[0] - 3, e[1] - 1, 12, 7, 18), col, { base: tint(col, 0.2), sh: 0.2, shw: 5, w: 1.8, seed: 32 + e[0] }); }
const HS = 1.3; // the head is drawn big: storybook proportions
function bighead(g, O, st, x, y, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.scale(HS, HS); head(g, O, st); g.restore(); }
function tail(g, O, pts) {
  const w = O.kind === 'corgi' ? 18 : O.kind === 'spotty' ? 10 : 12, col = O.kind === 'jack' ? O.patch : O.fur;
  form(g, tube(pts, w, w * 0.5), col, { base: tint(col, 0.2), sh: 0.25, shw: 6, seed: 41, fur: O.fluff ? 20 : 0 });
}
function collar(g, O, x, y, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  form(g, smooth([[-13, -4], [0, -6], [13, -4], [13, 4], [0, 6], [-13, 4]]), O.collar, { sh: 0.2, shw: 4, w: 1.6, seed: 51 });
  g.fillStyle = '#e2b84a'; g.beginPath(); g.arc(-4, 10, 4.5, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.2; g.stroke(); g.restore();
}
function spots(g, O, list) { if (O.kind !== 'spotty') return; for (const [x, y, rr] of list) { g.fillStyle = rgba(O.patch, 0.92); g.beginPath(); g.ellipse(x, y, rr, rr * 0.85, 0.3, 0, TAU); g.fill(); } }

function drawRaw(g, O, st) {
  const K = O.kind, pose = st.pose || 'trot', X = O.bodyX, LL = O.legL;
  if (pose === 'head') { g.save(); g.scale(2, 2); head(g, O, st); g.restore(); return; }
  if (pose === 'trot') {
    const top = -LL - 24, f = (x) => x * X;
    // far legs (darker) and the tail behind; then body + neck + haunch + near legs as ONE form; paws; the head
    leg(g, O, [[f(-26), top + 8], [f(-34), top + LL * 0.5 + 12], [f(-40), -4]], true);           // far front, reaching
    leg(g, O, [[f(38), top + 6], [f(50), top + LL * 0.55 + 10], [f(54), -4]], true);             // far hind, pushing back
    if (K === 'corgi') tail(g, O, [[f(52), top - 8], [f(60), top - 14]]);
    else tail(g, O, [[f(48), top - 10], [f(58), top - 28], [f(K === 'spotty' ? 72 : 62), top - (K === 'spotty' ? 48 : 38)]]);
    const body = smooth([[f(-28), top - 24], [f(-44), top - 4], [f(-36), top + 16], [f(-10), top + 24], [f(24), top + 22], [f(48), top + 14], [f(58), top - 6], [f(50), top - 24], [f(20), top - 30], [f(-6), top - 30]]);
    const neck = tube([[f(-24), top - 10], [-40 * X + 4, top - 44]], 40, 36);
    const nf = [[f(-20), top + 6], [f(-14), top + LL * 0.5 + 12], [f(-4), -6]], nh = [[f(34), top + 4], [f(26), top + LL * 0.5 + 10], [f(36), -10]];
    const bum = K === 'corgi' ? [fluffy(f(50), top - 4, 22, 22, 9, 0.25, 4)] : [];
    union(g, [body, neck, legShape(nf), legShape(nh), ...bum], O.fur, { fluff: O.fluff, paint: (gg) => {
      if (K === 'jack') { pool(gg, f(28), top - 18, 22, 14, O.patch, 0.95); }
      if (K === 'corgi') { pool(gg, f(-34), top + 4, 22, 30, O.patch, 0.95); pool(gg, f(10), top + 26, 44, 10, O.patch, 0.9); pool(gg, f(52), top - 2, 18, 18, O.patch, 0.95); for (const l of [nf, nh]) { gg.fillStyle = O.patch; path(gg, legShape(l)); gg.fill(); } }
      spots(gg, O, [[f(-6), top - 16, 6], [f(20), top - 6, 7], [f(42), top - 18, 5], [f(10), top + 12, 4.5], [f(-14), top + LL * 0.5 + 4, 3.5]]);
    } });
    paw(g, O, nf[2]); paw(g, O, nh[2]);
    collar(g, O, -36 * X + 2, top - 34, 0.9);
    bighead(g, O, st, -42 * X + 4, top - 62);
    return;
  }
  if (pose === 'sit') {
    const s = K === 'corgi' ? 0.8 : 1;
    if (K === 'corgi') tail(g, O, [[34, -10], [44, -8]]); else tail(g, O, [[36, -8], [58, -6], [74, -14]]);
    leg(g, O, [[-8, -52 * s], [-8, -28 * s], [-8, -4]], true);
    const body = smooth([[-26, -100 * s], [-40, -70 * s], [-36, -36 * s], [-18, -8], [24, -2], [50, -16], [52, -44 * s], [36, -72 * s], [6, -98 * s]]);
    const haunch = ellipse(22, -30 * s, 28, 28 * s, 24), nf = [[-26, -56 * s], [-28, -30 * s], [-30, -4]];
    union(g, [body, haunch, legShape(nf), ...(K === 'corgi' ? [fluffy(32, -20, 22, 18, 9, 0.25, 4)] : [])], O.fur, { fluff: O.fluff, paint: (gg) => {
      if (K === 'jack') pool(gg, 28, -46, 20, 16, O.patch, 0.95);
      if (K === 'corgi') { pool(gg, -24, -64, 18, 40, O.patch, 0.95); gg.fillStyle = O.patch; path(gg, legShape(nf)); gg.fill(); }
      spots(gg, O, [[10, -72, 6], [32, -40, 7], [-12, -42, 4.5], [20, -14, 4]]);
    } });
    penLine(g, smooth([[4, -50 * s], [22, -56 * s], [42, -42 * s]], false), { color: INK, w: 1.6, alpha: 0.45 }); // the haunch line
    form(g, ellipse(8, -4, 17, 7, 18), K === 'corgi' ? O.patch : O.fur, { sh: 0.2, shw: 5, w: 1.8, seed: 61 });     // hind foot
    paw(g, O, nf[2]);
    collar(g, O, -20, -100 * s, 0.25);
    bighead(g, O, st, -24, -128 * s, -0.12);
    return;
  }
  if (pose === 'sleep') {
    // curled up round, head resting on the front paws, the tail wrapped round the front
    const body = smooth([[-46, -30], [-30, -58], [6, -66], [44, -56], [64, -30], [60, -6], [20, 4], [-30, 4], [-52, -10]]);
    union(g, [body, ...(K === 'corgi' ? [fluffy(56, -24, 18, 18, 9, 0.25, 4)] : [])], O.fur, { fluff: O.fluff, paint: (gg) => {
      if (K === 'jack') pool(gg, 22, -42, 26, 16, O.patch, 0.95);
      if (K === 'corgi') pool(gg, 0, 0, 60, 10, O.patch, 0.9);
      spots(gg, O, [[0, -44, 6], [30, -30, 7], [-20, -24, 5], [46, -44, 4.5]]);
    } });
    penLine(g, smooth([[14, -30], [30, -46], [50, -34]], false), { color: INK, w: 1.6, alpha: 0.4 });
    if (K !== 'corgi') tail(g, O, [[58, -8], [30, 4], [-10, 6], [-36, 2]]);
    for (const x of [-72, -56]) form(g, ellipse(x, -5, 13, 7, 18), K === 'corgi' ? O.patch : O.fur, { sh: 0.2, shw: 5, w: 1.8, seed: 70 + x });
    bighead(g, O, st, -50, -30, -0.12);
    g.save(); g.fillStyle = rgba('#e8d8b8', 0.85); g.font = 'italic 20px Fell, serif'; g.fillText('z', -104, -72); g.font = 'italic 15px Fell, serif'; g.fillText('z', -114, -90); g.restore();
  }
}
export function drawDog(g, O, st = {}, res = 2) {
  baked(g, 'dog' + O.kind + JSON.stringify(st), st.pose === 'head' ? [-130, -170, 100, 90] : [-140, -210, 110, 20], res, (gg) => drawRaw(gg, O, st));
}
