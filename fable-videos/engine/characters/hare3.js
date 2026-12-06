// hare3: the cheeky hare of "The Tortoise and the Hare", in the approved DESIGN B "Cheeky Plush" (fables/_th/design2.js,
// HARE2.B): a fluffy plush hare with a red polka-dot neckerchief. Same picture book as fox3 / mouse3 / lion3: a big round
// head with a soft long muzzle and a pink heart nose, small dark button eyes (both the same size, always), rosy cheeks,
// a one-piece mouth (no teeth), long soft leaf-tipped ears with dark tips (the near one flops at the tip), a cream bib
// and belly blended into the fur, a big round haunch, very long hind feet and a white cotton tail.
//
// Engineering ("3" standard, fox3's conventions):
//  - the body is ONE soft outline: a polar ring (radii round a centre) blended between key poses (sit = the design's own
//    outline, stand, crouch, gallop extended / gathered, upright, lying, on his back, curled, heap, stretch), so every
//    posture, and every in-between, is one continuous seamless shape; the fur, legs and neck are painted from the same
//    body-anchored fur field, so nothing shows a seam.
//  - legs solved every frame: FORE shoulder -> elbow (points back) -> paw; HIND hip (the haunch) -> stifle -> hock -> a
//    long foot to the toe. Distance-driven hop / gallop / walk with planted (locked) feet.
//  - the head is the design's head on a sphere: the long muzzle, nose, mouth and whiskers turn with the full yaw, the
//    eyes with a sixth of it (wide-set buttons), the ears, cheeks and cream face morph from the design's 3/4 view to a
//    symmetric front view; at rest (turn 0) the head outline is the design's own.
//  - springs (rig3): drawAt(..., { since }) sees head, body and ears through damped springs, and the long ears, the
//    cotton tail and the neckerchief tip are bent by the lag of the head / body (bounce on hops, stream in the sprint).
//
// FACING: drawn facing LEFT (like the design), feet on the ground at y = 0. Sitting (the rest pose): ear tips ~540 up,
// head top ~350; standing on all fours: back ~200 up. Mirror with scale(-1, 1) to face right. Hopping / running /
// walking moves the root LEFT. Scale: the same units as fox3 (draw them at the same scale; mouse3 at 0.7x).
//
//   const hare = makeHare3(res, seed)
//   hare.draw(g, st, o) / hare.drawAt(g, poseFn, t, { since, layer })   follow-through; planted feet never lag.
//        layer: 'back' | 'front' | both (default): 'front' is the near foreleg + paw only.
//   STRIDE / RUN_STRIDE / WALK_STRIDE   hop (cycles) = distance / STRIDE, run = distance / RUN_STRIDE, walk = distance /
//                                    WALK_STRIDE; move the root LEFT by exactly that distance (feet never slide)
//   hopRest(p), runRest(p), walkRest(p)  the next phase >= p where all four feet are down at home (stop there)
//   hare.pawsAt(poseFn, t, o)         -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted, ball}
//   hare.headAt / noseAt / mouthAt / eyeAt / pawAt(poseFn, t, o) -> {x, y}   (noseAt: where the bee lands; pawAt: near
//                                     fore paw, for the handshake)
//        o = { x, y, scale, face }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//   hare.shadow(g, st)                soft ground shadow (draw first)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t, life 0..1 (idle: breathing, blinks, glances, ear twitches, the nose twitching)
//   eye 0..1 (default 0.95), blink 0..1, noBlink, happy 0..1 (smiling closed crescents), eyeBig 0..1
//   mouth 0..1     talk / lip-sync: the one-piece mouth under the split lip
//   smile -0.3..1  (default 0.55), headTilt rad (+ nose up), headTurn -1..1 (a glance), headX / headY
//   look -1..1 (eyes and head toward his nose / back), lookUp 0..1, cross 0..1 (cross-eyed at his own nose)
//   earsBack 0..1, earsUp 0..1, earsFlop 0..1 (flopped forward over his eyes), twitch 0..1 (nose twitching)
//   turn 0..1      the head swings through the FRONT view (0.5) to the other side (1)
//   lookBack 0..1  head turned right round over his shoulder (with turn 1 baked in)
//   expressions (weights): smile/happy, smug (crescent eyes, glance, chin up, grin), surprise (ears straight up, round
//                  eyes, a little 'o'), laugh (eyes shut tight, mouth wide, shaking), giggle (a small laugh), sleepy,
//                  worry (alarm: big eyes, ears up, small 'o', a frown), kind
//   POSTURES: sit 0..1 (the design's pose), upright 0..1 (standing tall on his hind feet; puff 0..1 chest puffed),
//             crouch 0..1 (low at the start line), lie 0..1 (lying on his tummy, chin on the ground), sleep 0..1,
//             snore 0..1 (big slow breaths), back 0..1 (lying on his back, feet in the air), curl 0..1 (curled up asleep
//             in the burrow, ears folded down his back), heap 0..1 (a dizzy tumbled heap), dizzy 0..1
//   GAITS: hop (cycles) + hopAmt, leap 0..1 (a high hop over a log), run (cycles) + runAmt (a full gallop, ears
//          streaming), walk (cycles) + walkAmt (a slow amble beside the tortoise), spin 0..1 (comic panic: legs
//          spinning in the air on the spot; spinRate)
//   ARMS: pump 0..1 (excited paw pump; pumpRate), offer 0..1 (a friendly paw held out), scratch 0..1 (head scratch)
//   PHASES: fall (~1.6 s: laughing, he tips over backwards onto his back; then hold back: 1), tumble (~1.4 s: a roll
//           forward ending in a heap; then hold heap: 1), yawn (~3 s: a big stretch, then a yawn), gasp (~0.8 s), nod
import { pool, smooth, bbox, sprite, drawSprite, shadeEdge, glaze, furEdge, rgba, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, ellipse, wash } from '../watercolor.js';
import { PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, ik2, rot } from './rig3.js';

const COL = { fur: '#c47c46', light: '#eab07a', dark: '#87502a', tip: '#2f221b', cream: '#f8eed9', earIn: '#f3c2b2', nose: '#e08c88',
  shadow: '#723c1c', blush: '#ef8a82', hatch: '#74401c', scarf: ['#c9503e', '#f4e6cc'] };
export const HARE3_COLORS = COL;
const EAR_LEN = 192, EAR_W = 78, HK = 1.22, C = 1;
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const sstep = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const sgn = (x) => (x < 0 ? -1 : 1);

// ---------------------------------------------------------------- geometry helpers
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const NR = 72;
// a closed ring -> its radii at NR angles round c (the furthest crossing of each ray)
function polar(pts, c) {
  const r = new Array(NR);
  for (let i = 0; i < NR; i++) { const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
    for (let j = 0; j < pts.length; j++) { const p = pts[j], q = pts[(j + 1) % pts.length], ex = q[0] - p[0], ey = q[1] - p[1], wx = p[0] - c[0], wy = p[1] - c[1];
      const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const s = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den; if (u >= 0 && u <= 1 && s > best) best = s; }
    r[i] = best; }
  return r;
}
const unpolar = (r, c, phi = 0) => r.map((rr, i) => { const a = i / NR * TAU + phi; return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]; });
function centroid(pts) { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; }
const circles = (cs) => smooth(hullPts(cs.flatMap(([x, y, r]) => ellipse(x, y, r, r, 28))), true, 3);
// a soft tapered limb round a centre line (widths along it), round caps
function limb(pts, ws, seg = 5) {
  const c = smooth(pts, false, seg), n = c.length, Lf = [], Rt = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; Lf.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rt.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), left: Lf, right: Rt, line: c, open: Lf.concat(tip, Rt.slice().reverse()) };
}
// draw() into an offscreen layer (only the box), then lay it down fading in from a0 (transparent) to a1 (opaque)
let FADE_C = null;
function faded(g, box, a0, a1, draw) {
  const m = g.getTransform();
  const cs = [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const bb = bbox(cs), X0 = Math.floor(bb.x0) - 2, Y0 = Math.floor(bb.y0) - 2, Wd = Math.ceil(bb.w) + 4, Hd = Math.ceil(bb.h) + 4;
  if (Wd < 2 || Hd < 2 || Wd > 4096 || Hd > 4096) return;
  if (!FADE_C) FADE_C = document.createElement('canvas');
  if (FADE_C.width < Wd || FADE_C.height < Hd) { FADE_C.width = Math.max(FADE_C.width, Wd); FADE_C.height = Math.max(FADE_C.height, Hd); }
  const o = FADE_C.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, Wd + 2, Hd + 2);
  o.setTransform(m.a, m.b, m.c, m.d, m.e - X0, m.f - Y0);
  o.save(); draw(o); o.restore();
  o.globalCompositeOperation = 'destination-in';
  const gr = o.createLinearGradient(a0[0], a0[1], a1[0], a1[1]); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
  o.fillStyle = gr; o.fillRect(box.x0 - 60, box.y0 - 60, box.w + 120, box.h + 120);
  o.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FADE_C, 0, 0, Wd, Hd, X0, Y0, Wd, Hd); g.restore();
}
const grow = (b, d) => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d, w: b.w + 2 * d, h: b.h + 2 * d });

// ---------------------------------------------------------------- the head (head-local design units, facing left)
const Y0 = 0.8;                         // the design's 3/4 yaw
const MX = 12, mir = (p) => [MX - p[0], p[1]];
// a paired feature (k = +1: the one on the right at rest; -1 the left) at u = yaw / Y0: rest pair (Rp, Rm), front F (k = +1)
function pairAt(u, Rp, Rm, F, k) { if (u < 0) return mir(pairAt(-u, Rp, Rm, F, -k)); const a = Math.min(1, u); return k > 0 ? L2(F, Rp, a) : L2(mir(F), Rm, a); }
function curveAt(u, R, F) { if (u < 0) return curveAt(-u, R, F).map(mir); const a = Math.min(1, u); return R.map((p, i) => L2(F[i], p, a)); }
const D_HEAD = smooth([[-90, 10], [-88, -4], [-78, -16], [-64, -32], [-44, -54], [-16, -70], [18, -76], [50, -60], [74, -36], [87, -6], [86, 16],
  [90.5, 30], [86.5, 44], [73, 59], [52, 70.5], [30, 76.5], [6, 77], [-18, 71.5], [-38, 62], [-56, 54], [-72, 40], [-86, 26]], true, 6);
const HC0 = [6, 2], D_HEAD_R = polar(D_HEAD, HC0), D_HEAD_RM = polar(D_HEAD.map(mir), HC0);
const SKULL = ellipse(6, -4, 78, 73, 40, -0.06);
const MASK_R = [[130, 30], [84, 24], [76, 32], [50, 36], [30, 32], [8, 24], [-16, 17], [-36, 13], [-54, 10], [-72, 10], [-140, 8]];
const MASK_F = [[150, 10], [88, 28], [74, 32], [54, 26], [36, 14], [6, 4], [-24, 14], [-42, 26], [-62, 32], [-76, 28], [-138, 10]];
const RUFF_R = [[90, 30], [86, 44], [73, 59], [52, 70], [30, 76], [6, 77], [-18, 72], [-38, 62]];
const RUFF_F = [[88, 30], [84, 46], [66, 62], [40, 74], [6, 78], [-28, 74], [-54, 62], [-76, 46]];
// the 3D muzzle (local: x to his near side, y down, z forward), projected with the full yaw round x = 6
const MZ_C = [0, 14, 82], MZ_R = [34, 32, 40], NOSE3 = [0, 3, 116];
const proj = (l, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: 6 + l[0] * c - l[2] * s, y: l[1], z: l[0] * s + l[2] * c }; };
// the paw (cream, design B), centred on the wrist end
const PAW = smooth([[-18, 1], [-14, -10], [4, -13], [18, -4], [18, 9], [-2, 12], [-18, 9]], true, 4);

// ---------------------------------------------------------------- the body: key poses (world, facing left)
const KY = 0.8, cxw = (x) => x * 1.06, cp = ([x, y]) => [cxw(x), y * KY];
const D_BODY = smooth([[-48, -238], [-72, -200], [-88, -150], [-76, -104], [-44, -70], [0, -48], [50, -34], [92, -32], [116, -60], [120, -104], [106, -152], [76, -196], [36, -228], [-6, -248]].map(cp), true, 6);
export const FL = 155;                  // the long hind foot, hock to toe
const FORE = { up: 62, lo: 68 }, HIND = { up: 66, lo: 76 };
const KEYS = ['c', 'phi', 'r', 'S', 'H', 'hk', 'head', 'hrot', 'tail', 'scarf', 'n1', 'n2', 'bellyA', 'fN', 'fF', 'tN', 'tF', 'aN', 'aF'];
function mkPose(o) {
  const ring = o.ring || circles(o.circles), c = o.c || centroid(ring), loc = (p) => [p[0] - c[0], p[1] - c[1]];
  return { c, phi: 0, r: polar(ring, c), S: loc(o.S), H: loc(o.H), hk: o.hk, head: loc(o.head), hrot: o.hrot || 0, tail: loc(o.tail), scarf: [...loc(o.scarf), o.scarf[2] || 0],
    n1: loc(o.n1), n2: loc(o.n2), bellyA: o.bellyA ?? Math.PI / 2, fN: o.fN, fF: o.fF, tN: o.tN, tF: o.tF, aN: o.aN, aF: o.aF };
}
// a pose turned bodily by a about pivot (feet targets too), then moved by d
function turned(P0, a, pv, d, over = {}) {
  const R = (p) => { const q = rot([p[0] - pv[0], p[1] - pv[1]], a); return [q[0] + pv[0] + d[0], q[1] + pv[1] + d[1]]; };
  return { ...P0, c: R(P0.c), phi: P0.phi + a, hrot: P0.hrot + a, fN: R(P0.fN), fF: R(P0.fF), tN: R(P0.tN), tF: R(P0.tF), aN: P0.aN + a, aF: P0.aF + a, ...over };
}
function lerpPose(A, B, k) {
  const o = {};
  for (const n of KEYS) { const a = A[n], b = B[n]; o[n] = typeof a === 'number' ? lerp(a, b, k) : a.map((v, i) => lerp(v, b[i], k)); }
  return o;
}
const POSE = {};
POSE.SIT = mkPose({ ring: D_BODY, S: [-34, -150], H: [49, -70], hk: [74, 66, 0], head: [-38, -254], tail: [129, -58], scarf: [-56, -165, 0], n1: [40, -168], n2: [-14, -184],
  bellyA: 2.62, fN: [-58, -11], fF: [-34, -13], tN: [-45, -14], aN: -0.05, tF: [-50, -15], aF: -0.05 });
POSE.STAND = mkPose({ circles: [[-82, -128, 54], [0, -146, 58], [80, -140, 64]], S: [-86, -138], H: [76, -118], hk: [62, 58, -0.25], head: [-160, -238], tail: [146, -150],
  scarf: [-120, -152, -0.35], n1: [-30, -176], n2: [-92, -160], bellyA: 1.85, fN: [-96, -11], fF: [-70, -13], tN: [-6, -13], aN: -0.22, tF: [14, -15], aF: -0.25 });
POSE.CROUCH = mkPose({ circles: [[-74, -84, 50], [0, -112, 58], [72, -110, 66]], S: [-78, -82], H: [60, -78], hk: [72, 64, 0], head: [-150, -180], hrot: 0.05, tail: [138, -100],
  scarf: [-110, -110, -0.4], n1: [-30, -150], n2: [-84, -122], bellyA: 2.0, fN: [-122, -11], fF: [-98, -13], tN: [-40, -14], aN: -0.06, tF: [-22, -16], aF: -0.07 });
POSE.EXT = mkPose({ circles: [[-118, -150, 50], [-5, -158, 52], [105, -150, 58]], S: [-116, -146], H: [98, -140], hk: [56, 52, -0.6], head: [-220, -218], hrot: -0.12, tail: [160, -172],
  scarf: [-156, -168, -0.6], n1: [-60, -192], n2: [-132, -180], bellyA: 1.7, fN: [-230, -80], fF: [-205, -70], tN: [320, -60], aN: -2.77, tF: [300, -50], aF: -2.8 });
POSE.GATH = mkPose({ circles: [[-52, -142, 54], [-8, -176, 56], [48, -150, 60]], S: [-56, -138], H: [44, -136], hk: [64, 58, 0.4], head: [-142, -238], tail: [104, -178],
  scarf: [-92, -160, -0.25], n1: [-10, -202], n2: [-72, -182], bellyA: 1.8, fN: [-70, -11], fF: [-48, -13], tN: [-170, -30], aN: -0.35, tF: [-150, -36], aF: -0.4 });
POSE.UP = mkPose({ ring: D_BODY.map(([x, y]) => [x, y * 1.08 - 16]), S: [-36, -182], H: [49, -92], hk: [74, 66, 0], head: [-40, -294], tail: [130, -80], scarf: [-56, -196, 0],
  n1: [40, -200], n2: [-14, -216], bellyA: 2.62, fN: [-92, -186], fF: [-72, -192], tN: [-45, -14], aN: -0.2, tF: [-26, -16], aF: -0.22 });
POSE.LIE = mkPose({ circles: [[-62, -52, 48], [8, -62, 54], [74, -72, 62]], S: [-70, -58], H: [66, -62], hk: [70, 58, 0], head: [-168, -96], hrot: -0.08, tail: [144, -74],
  scarf: [-112, -62, -0.7], n1: [-20, -110], n2: [-84, -88], bellyA: 1.7, fN: [-172, -10], fF: [-142, -12], tN: [-14, -12], aN: -0.04, tF: [4, -14], aF: -0.05 });
POSE.CURL = mkPose({ circles: [[-10, -74, 74], [-50, -60, 56], [45, -62, 58]], S: [-50, -56], H: [38, -58], hk: [58, 52, 0.2], head: [-96, -96], hrot: -0.15, tail: [96, -40],
  scarf: [-84, -72, -0.7], n1: [-10, -120], n2: [-62, -102], bellyA: 1.7, fN: [-92, -10], fF: [-72, -12], tN: [-40, -12], aN: -0.03, tF: [-20, -14], aF: -0.04 });
POSE.STRETCH = mkPose({ circles: [[-92, -62, 46], [0, -100, 54], [78, -128, 62]], S: [-96, -58], H: [72, -120], hk: [62, 58, -0.3], head: [-196, -122], hrot: 0.25, tail: [140, -150],
  scarf: [-134, -72, -0.6], n1: [-40, -112], n2: [-104, -90], bellyA: 1.75, fN: [-204, -10], fF: [-178, -12], tN: [10, -13], aN: -0.3, tF: [30, -15], aF: -0.32 });
// lying on his back: the sitting hare tipped over backwards (+90 degrees about the rump), feet in the air
POSE.BACK = (() => { const P = turned(POSE.SIT, Math.PI / 2, [100, -30], [0, 0]); const ring = unpolar(P.r, P.c, P.phi); const y1 = Math.max(...ring.map((p) => p[1]));
  return turned(P, 0, [0, 0], [-150, -4 - y1], { hrot: 1.25 }); })();
POSE.HEAP = (() => { const P = turned(POSE.LIE, -0.16, [0, -10], [0, 0]); return { ...P, fN: [-210, -40], fF: [-70, -150], tN: [200, -30], aN: -2.7, tF: [110, -180], aF: -1.6,
  head: [P.head[0] + 10, P.head[1] + 4], hrot: 0.5 }; })();
// gait homes (planted feet): hop / run
const HOME = { hop: { fN: [-96, -11], fF: [-70, -13], tN: [-6, -13], tF: [14, -15] }, run: { fN: [-124, -11], fF: [-100, -12], tN: [-40, -13], tF: [-20, -14] } };
export const STRIDE = 150, RUN_STRIDE = 290, WALK_STRIDE = 96;
const HOP_D = 0.34, RUN_D = 0.24, WALK_D = 0.76;
export const hopRest = (p) => Math.ceil(p - HOP_D / 2 - 1e-6) + HOP_D / 2;
export const runRest = (p) => Math.ceil(p - 1e-6) + 0.12;
export const walkRest = (p) => Math.ceil(p - 1e-6);
const RUN_OFF = { tN: 0, tF: 0.05, fN: 0.44, fF: 0.5 }, WALK_OFF = { tN: 0, fN: 0.25, tF: 0.5, fF: 0.75 }, SPIN_OFF = { tN: 0, tF: 0.5, fN: 0.25, fF: 0.75 };
const runLift = (q) => key(fr(q), [[0, 0], [0.16, 2], [0.3, 16], [0.38, 24], [0.47, 10], [0.56, 0], [0.68, 6], [0.8, 32], [0.92, 22], [1, 0]]);

// ---------------------------------------------------------------- the pose solver (scalars)
const DEF = { life: 1, eye: 0.95, smile: 0.55, hopAmt: 0, runAmt: 0, walkAmt: 0 };
const PHASES = new Set(['hop', 'run', 'walk', 'fall', 'tumble', 'yawn', 'gasp', 'nod']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const lb = clamp(v('lookBack'));
  const P = { t, hx: v('headX'), hy: v('headY'), ha: v('headTilt'), turn: clamp(Math.max(v('turn'), lb)), hturn: v('headTurn'), eye: v('eye'), happy: v('happy'), big: v('eyeBig'),
    cres: 0, glance: 0, look: v('look'), lookUp: clamp(v('lookUp')), cross: clamp(v('cross')), mouth: v('mouth'), smile: v('smile'), sur: 0, cheek: 0, twitch: clamp(v('twitch')),
    earBack: v('earsBack'), earUp: clamp(v('earsUp')), droop: 0, flopF: clamp(v('earsFlop')), fold: 0, stream: 0, earTw: [0, 0], lb,
    sitK: ease(clamp(v('sit'))), upK: ease(clamp(v('upright'))), puff: clamp(v('puff')), crouchK: ease(clamp(v('crouch'))), lieK: ease(clamp(v('lie'))), backK: clamp(v('back')),
    curlK: ease(clamp(v('curl'))), heapK: ease(clamp(v('heap'))), stretchK: 0, sleep: clamp(v('sleep')), snore: clamp(v('snore')), dizzy: clamp(v('dizzy')),
    hopAmt: clamp(v('hopAmt')), runAmt: clamp(v('runAmt')), walkAmt: clamp(v('walkAmt')), spin: clamp(v('spin')), leap: clamp(v('leap')),
    hop: v('hop'), run: v('run'), walk: v('walk'), spinQ: t * (st.spinRate ?? 3.2),
    gCrouch: 0, gExt: 0, runExt: 0, by: 0, bx: 0, pitch: 0, br: 0, roll: 0, kick: 0,
    arm: 0, armMode: 0, pumpQ: 0, scratchQ: 0 };
  const smug = clamp(v('smug')), sur = clamp(v('surprise')), laugh = clamp(v('laugh')), giggle = clamp(v('giggle')), slp = clamp(v('sleepy')), worry = clamp(v('worry')), kind = clamp(v('kind'));
  const pump = clamp(v('pump')), offer = clamp(v('offer')), scratch = clamp(v('scratch'));
  const fall = v('fall'), tumble = v('tumble'), yawn = v('yawn'), gasp = v('gasp'), nod = v('nod');
  P.curlK = Math.max(P.curlK, 0); P.sleep = Math.max(P.sleep, P.curlK);
  const moving = clamp(Math.max(P.hopAmt, P.runAmt, P.walkAmt * 0.6, P.spin));
  const busy = clamp(Math.max(moving, P.sleep, laugh, P.backK, P.heapK, P.curlK));
  const life = clamp(v('life')) * (1 - busy);
  // idle life: glances, blinks, ear twitches, the nose twitching
  const g1 = glance(t, 3.4, 4, 0.7), g2 = glance(t + 1.3, 4.6, 8, 0.9);
  P.ha += life * 0.05 * g1; P.hturn += life * 0.28 * g2; P.hx += life * 3 * g1; P.hy += life * 2 * g2;
  const bl = event(t, 4.1, 0.38, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  P.eye *= 1 - clamp(v('blink'));
  const tN = event(t + 2, 4.9, 0.4, 5), tF = event(t + 4.1, 6.3, 0.4, 9);
  if (tN >= 0) P.earTw[0] += Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.2;
  if (tF >= 0) P.earTw[1] += Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.2;
  const nt = event(t + 0.7, 2.6, 0.7, 21); if (nt >= 0) P.twitch = Math.max(P.twitch, life * Math.sin(Math.PI * nt));
  P.twQ = P.twitch * Math.sin(t * TAU * 7) ** 2;
  // ---- gaits
  if (P.hopAmt > 0) { const q = fr(P.hop), k = P.hopAmt, D = HOP_D, s = (q - D) / (1 - D), H = 58 * (1 + 1.5 * P.leap);
    const lift = q < D ? 0 : H * 4 * s * (1 - s), squash = q < D ? Math.sin(Math.PI * q / D) : 0;
    P.by += k * (-lift + 12 * squash * (1 - 0.5 * P.leap));
    P.gCrouch += k * (q < D ? lerp(0.35, 0, sstep(q / D)) + 0.55 * squash : 0.35 * sstep((s - 0.55) / 0.45));
    P.gExt += k * (q < D ? 0.55 * sstep((q / D - 0.55) / 0.45) : 0.55 * (1 + 0.6 * P.leap) * (1 - sstep(s / 0.75)));
    P.pitch += k * (q < D ? 0 : (0.16 + 0.1 * P.leap) * Math.sin(TAU * s));
    P.hy += k * 4 * squash; P.ha += k * (q < D ? -0.04 * squash : 0.05 * Math.sin(TAU * s)); P.earBack += k * 0.1; }
  if (P.runAmt > 0) { const q = fr(P.run), k = P.runAmt;
    const ext = key(q, [[0, 0.1], [0.22, 0.8], [0.36, 1], [0.5, 0.6], [0.66, 0.1], [0.8, 0], [1, 0.1]]);
    P.runExt = ext; P.by -= k * runLift(q); P.pitch += k * 0.06 * Math.sin(TAU * (q - 0.1));
    P.stream = Math.max(P.stream, k); P.ha += k * (-0.06 + 0.04 * Math.sin(TAU * q)); P.hy += k * 3 * Math.sin(TAU * q); }
  if (P.walkAmt > 0) { const q = P.walk, k = P.walkAmt;
    P.by -= k * 2.5 * Math.abs(Math.sin(TAU * q)); P.pitch += k * 0.02 * Math.sin(TAU * q); P.ha += k * 0.025 * Math.sin(TAU * 2 * q); P.hy += k * 3 * Math.sin(TAU * 2 * q + 1); }
  if (P.spin > 0) { const k = P.spin, q = P.spinQ;
    P.by -= k * (26 + 4 * Math.sin(TAU * 2 * q)); P.pitch += k * (0.08 + 0.03 * Math.sin(TAU * 2 * q)); P.stream = Math.max(P.stream, 0.8 * k);
    P.big += k; P.mouth = Math.max(P.mouth, 0.55 * k); P.sur = Math.max(P.sur, 0.4 * k); P.smile = lerp(P.smile, -0.2, k); }
  // ---- expressions (no brows: the eyes, mouth and ears do it)
  if (smug > 0) { P.cres = Math.max(P.cres, smug); P.glance += smug; P.smile = lerp(P.smile, 1, smug); P.ha += 0.08 * smug; P.hturn += 0.1 * smug; P.earBack += 0.12 * smug; P.cheek += 0.3 * smug; }
  if (P.happy > 0) { P.smile = lerp(P.smile, 1, P.happy); P.cheek += 0.3 * P.happy; }
  if (sur > 0) { P.big += sur; P.sur = Math.max(P.sur, sur); P.smile = lerp(P.smile, 0.1, sur); P.earUp = Math.max(P.earUp, sur); P.eye = lerp(P.eye, 1, sur); P.ha += 0.05 * sur; }
  if (worry > 0) { P.big += 0.8 * worry; P.sur = Math.max(P.sur, 0.6 * worry); P.smile = lerp(P.smile, -0.3, worry); P.earUp = Math.max(P.earUp, 0.7 * worry); P.eye = lerp(P.eye, 1, worry); P.ha -= 0.04 * worry; P.hx += 6 * worry; }
  if (kind > 0) { P.cres = Math.max(P.cres, 0.45 * kind); P.smile = lerp(P.smile, 0.85, kind); P.ha -= 0.04 * kind; P.earBack += 0.12 * kind; P.cheek += 0.3 * kind; }
  if (slp > 0) { P.eye *= 1 - 0.55 * slp; P.smile = lerp(P.smile, 0.5, slp); P.droop = Math.max(P.droop, slp); P.ha -= 0.06 * slp; }
  const lgh = Math.max(laugh, 0.45 * giggle);
  if (lgh > 0) { const sh = Math.sin(t * TAU * (laugh > giggle ? 4.2 : 5)), sa = Math.abs(sh);
    P.happy = Math.max(P.happy, lgh > 0.3 ? 1 : 0); P.smile = lerp(P.smile, 1, lgh); P.mouth = Math.max(P.mouth, lgh * (0.55 + 0.3 * sa)); P.cheek += 0.5 * lgh;
    P.ha += lgh * (0.16 + 0.05 * sh); P.hy += lgh * 3 * sa; P.by += laugh * 3 * sa * (1 - P.backK); P.br += laugh * 2 * sh; P.kick = laugh; P.earBack += 0.15 * lgh; }
  if (P.lookUp > 0) { P.ha += 0.4 * P.lookUp; P.hy -= 6 * P.lookUp; }
  if (P.cross > 0) { P.ha -= 0.12 * P.cross; P.eye = lerp(P.eye, 1, P.cross); }
  if (lb > 0) { P.hx += 70 * lb; P.hy -= 6 * lb; P.ha += 0.06 * lb; }
  if (P.dizzy > 0) { P.cross = Math.max(P.cross, 0.6 * P.dizzy); P.ha += 0.12 * P.dizzy * Math.sin(t * TAU * 0.7); P.droop = Math.max(P.droop, 0.4 * P.dizzy); P.smile = lerp(P.smile, 0.3, P.dizzy); }
  // ---- arms
  if (pump > 0) { P.arm = Math.max(P.arm, pump); P.armMode = 1; P.pumpQ = Math.max(0, Math.sin(t * TAU * (st.pumpRate ?? 2.4))); P.by -= pump * 4 * P.pumpQ; P.smile = lerp(P.smile, 1, pump); P.cres = Math.max(P.cres, 0.6 * pump); }
  if (offer > 0) { P.arm = Math.max(P.arm, offer); P.armMode = offer >= pump ? 2 : P.armMode; P.cres = Math.max(P.cres, 0.4 * offer); P.smile = lerp(P.smile, 0.85, offer); P.ha -= 0.04 * offer; }
  if (scratch > 0) { P.arm = Math.max(P.arm, scratch); P.armMode = scratch >= Math.max(pump, offer) ? 3 : P.armMode; P.scratchQ = t * (st.scratchRate ?? 3); P.ha -= 0.14 * scratch; P.hturn -= 0.2 * scratch; P.smile = lerp(P.smile, 0.15, scratch); }
  // ---- phases
  if (fall > 0 && fall < 1) { const u = fall;
    P.backK = Math.max(P.backK, key(u, [[0, 0], [0.18, -0.06], [0.55, 1.04], [0.7, 0.97], [0.85, 1]]));
    P.happy = 1; P.smile = 1; P.mouth = Math.max(P.mouth, 0.7); P.kick = Math.max(P.kick, bell(u, 0.4, 1.2)); P.earUp = Math.max(P.earUp, bell(u, 0.3, 0.7)); }
  if (tumble > 0 && tumble < 1) { const u = tumble, ru = easeInOut(clamp(u / 0.75));
    P.roll = -TAU * ru; P.curlK = Math.max(P.curlK, bell(u, 0, 0.8) ** 0.5); P.by -= 30 * bell(u, 0.05, 0.75);
    P.heapK = Math.max(P.heapK, sstep((u - 0.62) / 0.3)); P.big += bell(u, 0, 0.6); P.sur = Math.max(P.sur, bell(u, 0, 0.7)); P.dizzy = Math.max(P.dizzy, sstep((u - 0.7) / 0.3)); }
  if (yawn > 0 && yawn < 1) { const u = yawn, sk = key(u, [[0, 0], [0.14, 1], [0.38, 1], [0.52, 0]]), yk = key(u, [[0.42, 0], [0.56, 1], [0.82, 1], [0.95, 0]]);
    P.stretchK = sk; P.eye *= 1 - Math.max(0.7 * sk, yk); P.earBack += 0.5 * sk + 0.4 * yk; P.mouth = Math.max(P.mouth, yk); P.ha += 0.35 * yk - 0.1 * sk; P.hy -= 6 * yk; P.smile = lerp(P.smile, 0.7, sk); P.sur = Math.max(P.sur, 0.001); P.yawnK = yk; }
  if (gasp > 0 && gasp < 1) { const u = gasp, k = key(u, [[0, 0], [0.15, 1], [0.6, 1], [1, 0]]);
    P.big += k; P.sur = Math.max(P.sur, k); P.earUp = Math.max(P.earUp, k); P.by -= 14 * bell(u, 0, 0.4); P.ha += 0.1 * bell(u, 0, 0.5); P.hx += 8 * k; P.eye = lerp(P.eye, 1, k); }
  if (nod > 0 && nod < 1) { const u = nod; P.ha -= 0.15 * bell(u, 0, 0.5) + 0.1 * bell(u, 0.5, 1); P.hy += 5 * bell(u, 0, 0.5); P.cres = Math.max(P.cres, 0.6 * bell(u, 0, 1)); P.smile = lerp(P.smile, 1, bell(u, 0, 1)); }
  // ---- asleep
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.65, k); P.big *= 1 - k; P.cres *= 1 - k; P.glance *= 1 - k; P.sur *= 1 - k;
    P.droop = Math.max(P.droop, 0.5 * k * (1 - P.curlK)); }
  if (P.curlK > 0) { P.fold = P.curlK; P.ha = lerp(P.ha, 0, P.curlK); }
  if (P.lieK > 0) { P.ha = lerp(P.ha, -0.02, P.lieK * P.sleep); }
  const slow = lerp(0.24, 0.15, P.sleep);
  P.br += Math.sin(t * TAU * lerp(slow, 0.11, P.snore)) * (1 + 0.9 * P.sleep + 2.2 * P.snore);
  if (P.snore > 0) P.mouth = Math.max(P.mouth, P.snore * 0.12 * (1 + Math.sin(t * TAU * 0.11)));
  P.earBack = clamp(P.earBack, 0, 1.2); P.big = clamp(P.big, 0, 1.3);
  return P;
}
const K = { head: kernel(2.6, 0.55, 0.5, 9), body: kernel(2.2, 0.6, 0.6, 9), ear: kernel(2.2, 0.32, 0.8, 9), lag: kernel(2.4, 0.28, 0.9, 10) };
const LAG = { head: 0.02, body: 0.04, ear: 0.08 };

// ---------------------------------------------------------------- the pose (geometry) from scalars
function blend(P) {
  let B = POSE.STAND;
  const mixIn = (Q, k) => { if (k > 1e-4) B = lerpPose(B, Q, Math.min(1, k)); };
  mixIn(POSE.SIT, P.sitK); mixIn(POSE.UP, P.upK); mixIn(POSE.CROUCH, P.crouchK);
  mixIn(POSE.CROUCH, P.gCrouch); mixIn(POSE.EXT, P.gExt);
  if (P.runAmt > 1e-4) mixIn(lerpPose(POSE.GATH, POSE.EXT, P.runExt), P.runAmt);
  if (P.spin > 1e-4) mixIn(lerpPose(POSE.GATH, POSE.EXT, 0.6), P.spin);
  mixIn(POSE.STRETCH, P.stretchK); mixIn(POSE.LIE, P.lieK); mixIn(POSE.CURL, P.curlK); mixIn(POSE.HEAP, P.heapK); mixIn(POSE.BACK, clamp(P.backK));
  if (P.backK < 0) B = turned(B, P.backK * Math.PI / 2, [100, -30], [0, 0]); // the little rock forward before tipping back
  return B;
}
// body-local -> world (pitch about the centre, lift by, roll about the centre)
function frameOf(B, P) {
  const phi = B.phi + P.pitch + P.roll, c = [B.c[0] + P.bx, B.c[1] + P.by];
  const W = (l) => { const q = rot(l, phi); return [c[0] + q[0], c[1] + q[1]]; };
  return { c, phi, W };
}

// ---------------------------------------------------------------- painting resources
function field(res, col, seed, hcol, o = {}) {
  const R = o.R || 300, F = [[-R, -R], [R, -R], [R, R], [-R, R]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = col; path(g, F); g.fill();
    looseWash(g, F, mix(col, '#2a1a12', 0.07), { opacity: 0.5, seed, shift: 3, reserves: 0 });
    blooms(g, F, [col, mix(col, '#2a1a12', 0.12), mix(col, '#ffffff', 0.28), ...(o.blooms || [])], { n: o.nb || 40, size: 0.05, seed: seed + 1, alpha: 0.3 });
    soften(g, res);
    if (hcol) hatch(g, F, { color: hcol, count: o.count ?? 1400, len: o.len || 7, width: 0.7, alpha: o.ha ?? 0.3, seed: seed + 2, dir: o.dir || (() => Math.PI * 1.05), curve: 0.2 });
  }, { seed: seed + 3, grain: 0.13, margin: 0 });
}
const TAUW = TAU;
const pen = (g, pts, o = {}) => penLine(g, pts, { color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.78, seed: o.seed ?? 7, closed: o.closed, wobble: o.wob ?? 0.5,
  weight: o.weight || ((t) => 0.38 + 0.75 * Math.max(0, Math.sin(t * TAUW * (o.f ?? 3) + (o.ph ?? 1)))) });
function form(g, shape, o = {}) {
  const b = bbox(shape);
  if (o.light) { g.save(); path(g, shape); g.clip(); pool(g, b.x0 + b.w * 0.32, b.y0 + b.h * 0.28, b.w * 0.42, b.h * 0.34, '#fff1d6', o.light); g.restore(); }
  shadeEdge(g, shape, { color: o.shadow, alpha: o.sa ?? 0.32, width: o.sw ?? 22, dx: o.sdx ?? -7, dy: o.sdy ?? -9 });
  shadeEdge(g, shape, { color: o.shadow, alpha: o.ea ?? 0.22, width: o.ew ?? 5, dx: 0, dy: 0 });
}
function eyeDraw(g, R, E) {
  const open = clamp(E.open * (1 + 0.3 * E.big), 0, 1);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (E.happy > 0.5 && open > 0.02) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = Math.max(2, R * 0.26); g.beginPath(); g.arc(0, R * 0.8, R * 1.25, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
  if (open < 0.14) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(1.9, R * 0.22); g.beginPath(); g.arc(0, -R * 0.7, R * 1.25, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); g.restore(); return; }
  const Rb = R * (1 + 0.16 * E.big), ry = Rb * 1.08 * (0.35 + 0.65 * open), dx = E.dx || 0, dy = E.dy || 0, cres = clamp(E.cres);
  g.save(); g.beginPath(); g.rect(-3 * Rb, -3 * Rb, 6 * Rb, 6 * Rb);
  if (cres > 0.01) { const c = 0.42 * cres; g.moveTo(-2 * Rb, 2 * Rb); g.lineTo(-2 * Rb, Rb * (1.3 - 1.6 * c)); g.quadraticCurveTo(0, -Rb * (1.6 * c - 0.2), 2 * Rb, Rb * (1.3 - 1.6 * c)); g.lineTo(2 * Rb, 2 * Rb); g.closePath(); }
  g.clip('evenodd');
  const ig = g.createRadialGradient(dx - 2, dy - 3, 1, dx, dy, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
  g.fillStyle = ig; g.beginPath(); g.ellipse(dx, dy, Rb, ry, 0, 0, TAU); g.fill();
  const hx = E.hx ?? -0.3;
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(dx + Rb * hx, dy - ry * 0.36, Math.max(1.6, Rb * 0.3), 0, TAU); g.fill();
  g.restore();
  if (open < 0.75) { g.strokeStyle = rgba(INK, 0.8); g.lineWidth = Math.max(1.3, R * 0.14); g.beginPath(); g.ellipse(dx, dy, Rb + 0.5, ry + 0.5, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
}

export function makeHare3(res = 2, seed = 7) {
  const s = (n) => seed * 100 + n, o = COL;
  const furF = field(res, o.fur, s(1), o.hatch, { count: 2600, len: 8, ha: 0.32, dir: () => 0.35, blooms: [o.light, o.dark], R: 400 });
  const creamF = field(res, o.cream, s(5), '#c9b294', { count: 500, len: 6, ha: 0.22, dir: () => Math.PI * 0.5, R: 260 });
  const earInF = field(res, o.earIn, s(9), '#c99a8a', { count: 120, len: 6, ha: 0.18, R: 200 });
  const fillWith = (g, shape, spr, at = [0, 0], a = 0) => { g.save(); path(g, shape); g.clip(); g.translate(at[0], at[1]); if (a) g.rotate(a); drawSprite(g, spr); g.restore(); };

  // ================================================================ the rig (geometry)
  function headInfo(ph) {
    let yaw = clamp(Y0 * (1 - 2 * ph.turn) + 0.22 * clamp(ph.hturn + 0.5 * ph.look * (1 - 2 * ph.turn), -1, 1), -1.15, 1.15);
    return { yaw, u: clamp(yaw / Y0, -1.2, 1.2) };
  }
  function build(raw, ph, pb, pe, lagv) {
    const B = blend(pb), F = frameOf(B, pb), W = F.W;
    // breathing / puffing: the ring grows on the belly side and the chest
    const chestA = Math.atan2(B.S[1], B.S[0]);
    const r = B.r.map((rr, i) => { const a = i / NR * TAU, ch = Math.max(0, Math.cos(a - chestA)), be = Math.max(0, Math.cos(a - B.bellyA));
      return rr * (1 + 0.012 * pb.br * (0.4 + be) + 0.13 * pb.puff * ch ** 2); });
    let ring = unpolar(r, F.c, F.phi);
    ring = ring.map(([x, y]) => [x, Math.min(y, -1.5)]);
    // the head: anchored to the body, turned with it
    const hrot = B.hrot + pb.roll + pb.pitch * 0.6;
    const H0w = W(B.head), Hw = [H0w[0] + ph.hx, H0w[1] + ph.hy];
    const hi = headInfo(ph);
    const head = { H: Hw, rot: hrot + ph.ha * sgn(hi.u), ...hi, P: ph, pe };
    // legs from the RAW pose (planted feet never lag), roots from the body
    const BR = blend({ ...raw, gCrouch: 0, gExt: 0, runAmt: 0, spin: 0, pitch: 0 }); raw.F = F; raw.B = B; const legs = legSolve(raw, BR, B, F, head);
    const bones = {};
    for (const k in legs) bones[k] = boneSolve(legs[k]);
    return { raw, ph, pb, pe, B, F, ring, head, legs, bones, lag: lagv || [0, 0], hi };
  }
  function gaitFoot(raw, name, base, homeT, isHind) {
    // returns { p (paw centre or toe), a (hind foot angle), planted }
    let p = base.p.slice(), a = base.a, planted = true;
    // easing a gait in or out: a foot that is not where the pose wants it takes a small lifted step there (never slides)
    const mixT = (q, k) => { const d = Math.hypot(q.p[0] - p[0], q.p[1] - p[1]); let np = L2(p, q.p, k);
      if (k < 0.999 && k > 0.001 && d > 1.5) { np = [np[0], np[1] - 12 * Math.sin(Math.PI * k) * clamp(d / 10)]; planted = false; }
      else planted = k >= 0.999 ? q.planted : planted && (q.planted || k <= 0.001);
      p = np; if (isHind) a = lerp(a, q.a, k); };
    if (raw.walkAmt > 0) { const D = WALK_D, q = fr(raw.walk + WALK_OFF[name]), h = POSE.STAND[name];
      let x, y = h[1], pl = true, aa = isHind ? POSE.STAND[name === 'tN' ? 'aN' : 'aF'] : 0;
      if (q < D) x = h[0] + WALK_STRIDE * (q - D / 2); else { const u = (q - D) / (1 - D), sn = Math.sin(Math.PI * u); x = h[0] + WALK_STRIDE * D / 2 - WALK_STRIDE * D * easeInOut(u); y = h[1] - 15 * sn ** 0.8; pl = false; if (isHind) aa -= 0.5 * sn; }
      mixT({ p: [x, y], a: aa, planted: pl }, raw.walkAmt); }
    if (raw.hopAmt > 0) { const D = HOP_D, off = name === 'tF' || name === 'fF' ? 0.025 : 0, q = fr(raw.hop - off), h = HOME.hop[name], Hh = 58 * (1 + 1.5 * raw.leap);
      let x, y = h[1], pl = true, aa = -0.06;
      if (q < D) { x = h[0] + STRIDE * (q - D / 2); if (isHind) aa = lerp(-0.06, -0.85, sstep((q / D - 0.45) / 0.55)); }
      else { const u = (q - D) / (1 - D), sn = Math.sin(Math.PI * u), lift = Hh * 4 * u * (1 - u);
        x = h[0] + STRIDE * D / 2 - STRIDE * D * easeInOut(u) + (isHind ? key(u, [[0, 0], [0.3, 70 + 60 * raw.leap], [0.7, 20], [1, 0]]) : -36 * sn * (1 + 0.6 * raw.leap));
        y = h[1] - lift - (isHind ? key(u, [[0, 0], [0.3, 30], [0.75, 22], [1, 0]]) : 26 * sn); pl = false; if (isHind) aa = key(u, [[0, -0.85], [0.3, -2.4], [0.7, -0.9], [1, -0.06]]); }
      mixT({ p: [x, y], a: aa, planted: pl }, raw.hopAmt); }
    if (raw.runAmt > 0) { const D = RUN_D, q = fr(raw.run - RUN_OFF[name]), h = HOME.run[name], S = RUN_STRIDE;
      let x, y = h[1], pl = true, aa = -0.08;
      if (q < D) { x = h[0] + S * (q - D / 2); if (isHind) aa = lerp(-0.08, -0.95, sstep(q / D)); }
      else { const u = (q - D) / (1 - D);
        if (isHind) { x = h[0] + key(u, [[0, S * D / 2], [0.2, 120], [0.55, 10], [0.85, -S * D / 2 - 26], [1, -S * D / 2]]); y = h[1] + key(u, [[0, 0], [0.2, -46], [0.5, -70], [0.8, -36], [1, 0]]);
          aa = key(u, [[0, -0.95], [0.2, -2.7], [0.5, -1.6], [0.85, -0.45], [1, -0.08]]); }
        else { x = h[0] + key(u, [[0, S * D / 2], [0.25, 80], [0.6, -50], [0.85, -S * D / 2 - 36], [1, -S * D / 2]]); y = h[1] + key(u, [[0, 0], [0.3, -64], [0.65, -46], [1, 0]]); }
        pl = false; }
      mixT({ p: [x, y], a: aa, planted: pl }, raw.runAmt); }
    if (raw.spin > 0 && raw.F) { const q = raw.spinQ + SPIN_OFF[name], R = isHind ? 40 : 36, c0 = raw.F.W(isHind ? raw.B.H : raw.B.S), c = [c0[0] + (isHind ? -30 : -34), c0[1] + (isHind ? 62 : 84)];
      mixT({ p: [c[0] + R * Math.cos(TAU * q), c[1] - R * Math.sin(TAU * q)], a: -1.0 - 0.45 * Math.sin(TAU * q), planted: false }, raw.spin); }
    return { p, a, planted };
  }
  function legSolve(raw, BR, B, F, head) {
    const W = F.W, out = {}, still = raw.lieK + raw.backK + raw.curlK + raw.heapK + raw.stretchK < 0.01;
    for (const [name, nm, isHind, near] of [['hindFar', 'tF', true, false], ['foreFar', 'fF', false, false], ['hindNear', 'tN', true, true], ['foreNear', 'fN', false, true]]) {
      const an = nm === 'tN' ? 'aN' : 'aF';
      const base = { p: BR[nm].slice(), a: isHind ? BR[an] : 0 };
      let { p, a, planted } = gaitFoot(raw, nm, base, null, isHind);
      // kicking (laughing on his back) and the tumble: feet waggle in the air
      if (raw.kick > 0 && raw.backK > 0.3) { const ph = raw.t * TAU * 3.6 + (near ? 0 : 1.7) + (isHind ? 0.6 : 0), k = raw.kick * raw.backK; p = [p[0] + 14 * k * Math.sin(ph), p[1] - 18 * k * Math.max(0, Math.sin(ph + 0.8))]; planted = false; }
      planted = planted && still && raw.spin < 0.01;
      const rootL = isHind ? (near ? B.H : [B.H[0] + 16, B.H[1] - 8]) : (near ? B.S : [B.S[0] + 22, B.S[1] - 6]);
      const R = W(rootL);
      let pa = 0, hint = isHind ? [-1, 0.3] : [1, 0.25];
      // arms: the near forepaw pumps, is held out, or scratches his head
      if (!isHind && near && raw.arm > 0.001) {
        const k = raw.arm, m = raw.armMode;
        let T;
        if (m === 1) T = [R[0] - 96, R[1] - 34 - 40 * raw.pumpQ];
        else if (m === 2) T = [R[0] - 118, R[1] + 8];
        else { const hq = head.H, q = rot([(8 + 6 * Math.cos(TAU * raw.scratchQ)) * sgn(head.u), -84 + 5 * Math.sin(TAU * raw.scratchQ)], head.rot); T = [hq[0] + q[0] * HK, hq[1] + q[1] * HK]; }
        p = L2(p, T, k); pa = lerp(0, m === 2 ? -0.5 : m === 1 ? -1.2 : -2.2, k); hint = L2(hint, m === 3 ? [0.4, -1] : [0.5, 1], k); planted = false;
      }
      out[name] = { R, p, a, pa, isHind, near, planted, hint, arm: !isHind && near && raw.arm > 0.001 };
    }
    return out;
  }
  function boneSolve(L) {
    if (!L.isHind) {
      const Wr = [L.p[0] + 3, L.p[1] - 13];
      const { E, T } = ik2(L.R, Wr, FORE.up, FORE.lo, L.hint, L.arm ? 1.6 : L.planted ? 1.6 : 1.2);
      const dx = T[0] - Wr[0], dy = T[1] - Wr[1]; if (!L.planted && Math.hypot(dx, dy) > 0.5) L.p = [L.p[0] + dx, L.p[1] + dy];
      return { R: L.R, E, K: T, B: L.p, pts: [L.R, L2(L.R, E, 0.55), E, L2(E, T, 0.5), T] };
    }
    const Hk = [L.p[0] + FL * Math.cos(L.a), L.p[1] + FL * Math.sin(L.a)];
    const { E: St, T } = ik2(L.R, Hk, HIND.up, HIND.lo, L.hint, L.planted ? 1.7 : 1.35);
    const dx = T[0] - Hk[0], dy = T[1] - Hk[1]; if (!L.planted && Math.hypot(dx, dy) > 0.5) L.p = [L.p[0] + dx, L.p[1] + dy];
    return { R: L.R, E: St, K: T, B: L.p };
  }
  function lagOf(poseFn, t, since, cache) {
    // the lag of the head behind its own motion (underdamped): bends the ears, the tail and the neckerchief tip
    const get = (tt) => { tt = Math.max(since, Math.round(tt * 960) / 960); let s = cache.get('L' + tt); if (!s) { const st = poseFn(tt), P = solve(st); P.t = tt; const B = blend(P), F = frameOf(B, P); s = F.W(B.head); s = [s[0] + P.hx, s[1] + P.hy]; cache.set('L' + tt, s); } return s; };
    const now = get(t); let x = 0, y = 0; for (const [tau, w] of K.lag) { const q = get(t - tau); x += w * q[0]; y += w * q[1]; }
    return [x - now[0], y - now[1]];
  }
  function rigFromState(st) { const p = solve(st); return build(p, p, p, p, [0, 0]); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = solve(cur);
    const one = (k) => solve({ ...cur, ...filtered(poseFn, t, K[k], since, cache), t }, LAG[k]);
    const pb = solve({ ...cur, ...filtered(poseFn, t, K.body, since, cache), hop: cur.hop, run: cur.run, walk: cur.walk, t }, 0);
    return build(raw, one('head'), pb, one('ear'), lagOf(poseFn, t, since, cache));
  }

  // ================================================================ painting
  const bodyAt = (Rg) => [Rg.F.c, Rg.F.phi];
  function legPaint(g, Rg, ls, far, top) { // fill a limb with the body's fur field, cream down its front, a soft shadow
    const [c, phi] = bodyAt(Rg);
    fillWith(g, ls.shape, furF, c, phi);
    g.save(); path(g, ls.shape); g.clip();
    if (far) { g.fillStyle = rgba(o.shadow, 0.34); const b = bbox(ls.shape); g.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4); }
    if (top) pool(g, top[0], top[1], 26, 70, o.cream, far ? 0.3 : 0.7);
    g.restore();
    shadeEdge(g, ls.shape, { color: o.shadow, alpha: far ? 0.4 : 0.28, width: 12, dx: 5, dy: 0 });
    furEdge(g, ls.shape, { color: o.fur, count: 24, len: 7, width: 1.4, alpha: 0.5, seed: s(43) });
  }
  function foreLeg(g, Rg, which, part = 'all') {
    const bn = Rg.bones[which], L = Rg.legs[which], far = !L.near, armUp = L.arm && Rg.raw.arm > 0.3;
    const ws = far ? [80, 52, 40, 36, 34] : [82, 54, 42, 38, 36];
    const ls = limb(bn.pts, ws), bx = grow(bbox(ls.shape), 14);
    const fadeTo = armUp ? L2(bn.pts[0], bn.E, 0.75) : bn.pts[Math.min(2, bn.pts.length - 1)];
    const front = L2(bn.E, bn.K, 0.5), dir = [bn.K[0] - bn.E[0], bn.K[1] - bn.E[1]];
    if (part !== 'paw') faded(g, bx, bn.pts[0], L2(bn.pts[0], fadeTo, 0.8), (q) => {
      legPaint(q, Rg, ls, far, [front[0] - 10, front[1]]);
      const n = ls.right.length; void dir;
      pen(q, ls.right.slice(Math.floor(n * 0.35), -1), { w: 2.1, a: far ? 0.5 : 0.72, seed: s(41), f: 1.5, weight: (t) => Math.min(1, t * 3) * (0.55 + 0.45 * Math.sin(t * 5)) });
      pen(q, ls.left.slice(Math.floor(n * 0.4), -1), { w: 1.8, a: far ? 0.45 : 0.65, seed: s(42), f: 1.5, weight: (t) => Math.min(1, t * 3) * 0.8 });
    });
    if (part === 'limb') return;
    // the paw: a cream mitten at the wrist end
    const a = Math.atan2(bn.B[1] - bn.K[1], bn.B[0] - bn.K[0]) - Math.PI / 2;
    g.save(); g.translate(bn.B[0], bn.B[1]); g.rotate(L.planted ? 0 : L.arm ? a * 0.8 + L.pa * 0.3 : clamp(a, -1.2, 1.2) * 0.7);
    fillWith(g, PAW, creamF); form(g, PAW, { shadow: o.shadow, sa: far ? 0.55 : 0.3, sw: 8 });
    pen(g, PAW, { closed: true, w: 1.8, a: far ? 0.55 : 0.72, seed: s(40) });
    for (const x of [-6, 3]) pen(g, [[x, 10], [x + 1, 2]], { w: 1.2, a: 0.45 });
    g.restore();
  }
  function hindLeg(g, Rg, which) {
    const bn = Rg.bones[which], L = Rg.legs[which], far = !L.near;
    // the shin, from the stifle to the hock (fading in from the haunch)
    const shin = limb([bn.E, L2(bn.E, bn.K, 0.5), bn.K], [50, 44, 42]), bx = grow(bbox(shin.shape), 14);
    faded(g, bx, bn.E, L2(bn.E, bn.K, 0.6), (q) => { legPaint(q, Rg, shin, far, null); pen(q, shin.right.slice(4, -2), { w: 2, a: far ? 0.45 : 0.6, seed: s(45) }); });
    // the long foot, hock to toe: one soft shape, a cream toe, a flat sole
    const toe = L.p, hk = bn.K, d = [toe[0] - hk[0], toe[1] - hk[1]], dl = Math.hypot(...d) || 1, nx = -d[1] / dl, ny = d[0] / dl;
    const TOP = (k, w) => [hk[0] + d[0] * k + nx * w, hk[1] + d[1] * k + ny * w], BOT = (k, w) => [hk[0] + d[0] * k - nx * w, hk[1] + d[1] * k - ny * w];
    const FOOT = smooth([TOP(-0.07, 8), TOP(0.1, 22), TOP(0.4, 17), TOP(0.75, 13), TOP(0.95, 11), [toe[0] + d[0] / dl * 14, toe[1] + d[1] / dl * 14], BOT(0.97, 11),
      BOT(0.75, 12), BOT(0.4, 12), BOT(0.1, 16), BOT(-0.09, 6)], true, 4);
    g.save();
    fillWith(g, FOOT, furF, Rg.F.c, Rg.F.phi);
    g.save(); path(g, FOOT); g.clip(); const tc = L2(hk, toe, 0.86);
    pool(g, tc[0], tc[1], 34, 22, o.cream, 0.95); pool(g, tc[0], tc[1], 22, 14, o.cream, 0.9);
    if (far) { g.fillStyle = rgba(o.shadow, 0.34); const b = bbox(FOOT); g.fillRect(b.x0, b.y0, b.w, b.h); }
    const mid = L2(hk, toe, 0.45); pool(g, mid[0] - nx * 10, mid[1] - ny * 10, 80, 9, o.shadow, 0.3);
    g.restore();
    form(g, FOOT, { shadow: o.shadow, sa: far ? 0.4 : 0.25, sw: 10, light: far ? 0 : 0.2 });
    pen(g, FOOT, { closed: true, w: 2.2, a: far ? 0.55 : 0.75, seed: s(54), f: 2, weight: (t) => (t < 0.12 ? 0.2 : 1) * (0.55 + 0.45 * Math.sin(t * TAUW * 2)) });
    for (const k of [-6, 4]) { const p0 = [toe[0] + nx * k, toe[1] + ny * k]; pen(g, [L2(p0, hk, 0.02), L2(p0, hk, 0.08)], { w: 1.2, a: 0.4 }); }
    g.restore();
  }
  function tailDraw(g, Rg) {
    const T0 = Rg.F.W(Rg.B.tail), lg = Rg.lag, T = [T0[0] + clamp(lg[0] * 0.5, -10, 10), T0[1] + clamp(lg[1] * 0.6, -12, 12)];
    const sh = smooth(hullPts(ellipse(T[0], T[1], 20, 18, 16).concat(ellipse(T[0] + 6, T[1] - 6, 16, 14, 12))), true, 3);
    g.save(); g.globalAlpha *= 1 - 0.85 * Rg.pb.curlK;
    fillWith(g, sh, creamF); glaze(g, sh, T[0] + 2, T[1] - 18, 22, 12, o.tip, 0.5);
    furEdge(g, sh, { color: o.cream, count: 40, len: 7, width: 2, alpha: 0.9, seed: s(56) }); pen(g, sh, { closed: true, w: 1.6, a: 0.5 });
    g.restore();
  }
  function bodyDraw(g, Rg) {
    const { ring, B, F } = Rg, sm = smooth(ring, true, 2), pb = Rg.pb;
    fillWith(g, sm, furF, F.c, F.phi);
    g.save(); path(g, sm); g.clip();
    // the cream chest and belly: soft pools along the belly side of the ring (no panel edges)
    const ba = B.bellyA + F.phi, bd = [Math.cos(ba), Math.sin(ba)];
    for (let i = 0; i < NR; i += 2) { const a = i / NR * TAU + F.phi, n = [Math.cos(a), Math.sin(a)], d = n[0] * bd[0] + n[1] * bd[1]; if (d < 0.2) continue;
      const rr = Math.hypot(ring[i][0] - F.c[0], ring[i][1] - F.c[1]), p = [F.c[0] + n[0] * rr * 0.74, F.c[1] + n[1] * rr * 0.74];
      pool(g, p[0], p[1], 0.36 * rr, 0.36 * rr, o.cream, 0.62 * sstep((d - 0.2) / 0.5)); }
    const bk = [-bd[0], -bd[1]];
    { const p = [F.c[0] + bk[0] * 90, F.c[1] + bk[1] * 90]; pool(g, p[0], p[1], 110, 40, o.dark, 0.3); }
    { const sh = F.W(B.S), p = [sh[0] + bk[0] * 40 + 30, sh[1] + bk[1] * 40]; pool(g, p[0], p[1], 60, 22, o.light, 0.4); }
    const Hc = F.W(B.H); pool(g, Hc[0] - 14, Hc[1] - 40, 48, 30, o.light, 0.45); pool(g, Hc[0] + 20, Hc[1] + 40, 70, 26, o.shadow, 0.3);
    g.restore();
    form(g, sm, { shadow: o.shadow, sa: 0.3, sw: 24 });
    furEdge(g, sm, { color: o.fur, count: 90, len: 8, width: 1.5, alpha: 0.6, seed: s(50) });
    // ONE ink line round the body, broken where the neck joins
    const N = F.W(L2(B.n1, B.n2, 0.5)), nr = 78;
    pen(g, sm, { closed: true, w: 2.6, a: 0.75, seed: s(51), f: 3, weight: (t) => { const q = sm[Math.min(sm.length - 1, Math.floor(t * sm.length))]; return sstep((Math.hypot(q[0] - N[0], q[1] - N[1]) - nr) / 30) * (0.4 + 0.75 * Math.max(0, Math.sin(t * TAUW * 3 + 1))); } });
  }
  function haunchDraw(g, Rg) {
    const { B, F } = Rg, Hc = F.W(B.H), k = 1 - 0.75 * Rg.pb.curlK, hr = [B.hk[0] * k, B.hk[1] * k], a = F.phi + B.hk[2];
    const sitLike = clamp(Rg.pb.sitK + Rg.pb.upK + Rg.pb.crouchK * 0.7 + Rg.pb.lieK + Rg.pb.backK);
    const sh = ellipse(Hc[0], Hc[1], hr[0], hr[1], 36, a);
    // outside the body ring (standing, galloping) the thigh is its own soft round shape: fill it from the same fur field
    if (sitLike < 0.98) { g.save(); g.globalAlpha *= 1 - sitLike; fillWith(g, sh, furF, F.c, F.phi); g.save(); path(g, sh); g.clip(); pool(g, Hc[0] - 10, Hc[1] - 26, hr[0] * 0.7, hr[1] * 0.5, o.light, 0.4); g.restore();
      shadeEdge(g, sh, { color: o.shadow, alpha: 0.25, width: 16, dx: 5, dy: 6 }); g.restore(); }
    const arc = [], a1 = -3.05 - 1.6 * (1 - sitLike);
    for (let i = 0; i <= 22; i++) { const tt = lerp(-1.75, a1, i / 22); arc.push(rot([hr[0] * Math.cos(tt), hr[1] * Math.sin(tt)], a)); }
    pen(g, arc.map((q) => [q[0] + Hc[0], q[1] + Hc[1]]), { w: 2, a: lerp(0.62, 0.32, sitLike) * k, seed: s(52), weight: (t) => Math.sin(Math.PI * t) ** 0.7 });
    hatch(g, ellipse(Hc[0], Hc[1], hr[0], hr[1], 30, a), { color: o.hatch, count: 40, len: 9, width: 0.8, alpha: 0.3 * k, seed: s(53), dir: (x, y) => Math.atan2(y - Hc[1], x - Hc[0]) + 1.5 });
  }
  function neckDraw(g, Rg) {
    const { B, F, head } = Rg, hc = [head.H[0] + 10 * HK * sgn(head.u), head.H[1] + 20 * HK], n1 = F.W(B.n1), n2 = F.W(B.n2);
    const sh = smooth(hullPts([...ellipse(hc[0], hc[1], 52, 48, 16), ...ellipse(n1[0], n1[1], 38, 38, 14), ...ellipse(n2[0], n2[1], 38, 38, 14)]), true, 3);
    fillWith(g, sh, furF, F.c, F.phi);
    g.save(); path(g, sh); g.clip(); pool(g, n2[0] - 10, n2[1] + 10, 46, 40, o.cream, 0.55); g.restore();
    furEdge(g, sh, { color: o.fur, count: 24, len: 8, width: 1.5, alpha: 0.5, seed: s(44) });
  }
  function scarfDraw(g, Rg) {
    const { B, F } = Rg, [c1, c2] = o.scarf, at = F.W(B.scarf), a = F.phi + B.scarf[2], lg = Rg.lag;
    const tipL = [clamp(lg[0] * 0.8, -16, 16), clamp(lg[1] * 0.8, -14, 18)];
    const T = (p, k = 0) => { const q = rot([p[0], p[1]], a); return [at[0] + q[0] + tipL[0] * k, at[1] + q[1] + tipL[1] * k]; };
    const tri = smooth([T([-44, 10]), T([0, 1]), T([50, -5]), T([34, 27], 0.3), T([-2, 63], 0.8), T([-18, 71], 1), T([-30, 51], 0.6)], true, 5);
    // the knot's two little tails behind the neck (they flutter)
    const kn = T([56, -4]), fl = Math.sin(Rg.raw.t * TAU * (1.5 + 4 * Rg.pb.stream)) * (4 + 8 * Rg.pb.stream);
    const kv = clamp(Rg.pb.stream * 1.5 + Rg.pb.backK + clamp(1 - Math.abs(Rg.hi.u) / 0.6)); if (kv > 0) { g.save(); g.globalAlpha *= kv; }
    if (kv > 0) for (const [dx, dy] of [[26, 18], [30, 6]]) { const e = [kn[0] + dx + tipL[0] * 1.2 + 14 * Rg.pb.stream, kn[1] + dy + fl * (dy > 10 ? 1 : -0.6) + tipL[1] - 10 * Rg.pb.stream];
      const rb = smooth([kn, L2(kn, e, 0.5).map((v, i) => v + (i ? -5 : 0)), e, L2(kn, e, 0.55).map((v, i) => v + (i ? 5 : 0))], true, 4);
      wash(g, rb, { color: c1, opacity: 0.95, under: PAPER, seed: s(63), edge: 0.4 }); pen(g, rb, { closed: true, w: 1.6, a: 0.7, seed: s(64) }); }
    if (kv > 0) g.restore();
    wash(g, tri, { color: c1, opacity: 0.96, under: PAPER, seed: s(60), edge: 0.45 });
    g.save(); path(g, tri); g.clip(); g.fillStyle = rgba(c2, 0.9); g.translate(at[0], at[1]); g.rotate(a);
    for (let yy = -20; yy < 90; yy += 13) for (let xx = -60; xx < 70; xx += 13) { g.beginPath(); g.arc(xx + (Math.round(yy / 13) % 2 ? 6.5 : 0), yy, 2.4, 0, TAU); g.fill(); }
    g.restore();
    form(g, tri, { shadow: '#5a1a12', sa: 0.4, sw: 12, light: 0.35 });
    pen(g, tri, { closed: true, w: 2, a: 0.78, seed: s(61) });
    pen(g, [T([-8, 18]), T([0, 34], 0.4), T([-6, 48], 0.6)], { w: 1.2, a: 0.35, seed: s(62) });
  }

  // ---------------------------------------------------------------- the head
  function earGeo(k, hd) {
    const P = hd.P, pe = hd.pe, u = clamp(hd.u, -1, 1), au = Math.abs(u), su = sgn(hd.u);
    const near = clamp(0.5 + 0.5 * k * u), base = [6 + 1 * u + k * 19, -47 + 3 * k * u];
    const eb = clamp(pe.earBack), eu = clamp(pe.earUp), dr = clamp(pe.droop), fo = clamp(pe.flopF), fd = clamp(pe.fold), sr = clamp(pe.stream);
    let a0 = -Math.PI / 2 + 0.15 * k + 0.11 * u + (k > 0 ? pe.earTw[0] : pe.earTw[1]);
    a0 += eb * (0.95 * u + 0.4 * k * (1 - au)) + dr * ((0.86 + 0.09 * k) * u + 0.55 * k * (1 - au));
    let bend = 0.06 * k + 0.01 * u, flop = (k > 0 ? 1 : 0) * (1 - eu) * (1 - dr) * (1 - fo) * (1 - fd) * (1 - sr), flopDir = u > 0 ? lerp(-1, 1, Math.min(1, u * 1.5)) : -1;
    let L = EAR_LEN * (1 + 0.07 * eu) * lerp(0.96, 1, near);
    a0 = lerp(a0, -Math.PI / 2 + 0.05 * k + 0.03 * u, eu); bend *= 1 - eu;
    // streaming back in the sprint; folded down his back in the burrow; flopped forward over his eyes asleep
    const fl = Math.sin(P.t * TAU * 6 + k) * 0.04 * sr;
    a0 = lerp(a0, -Math.PI / 2 + (1.28 + 0.06 * k) * su, sr); bend = lerp(bend, 0.03 * su + fl, sr);
    a0 = lerp(a0, -Math.PI / 2 + (1.78 + 0.05 * k) * su, fd); bend = lerp(bend, 0.05 * su, fd);
    a0 = lerp(a0, -Math.PI / 2 - (1.75 - 0.25 * k) * su, fo); bend = lerp(bend, (-0.16 + 0.04 * k) * su, fo);
    flop *= u >= 0 ? lerp(0.45, 1, u) : 0.45;
    const tilt = clamp(Math.abs(Math.cos(a0)) * 1.3), n = 16, cl = []; base[1] += 18 * tilt; base[0] -= 8 * tilt * Math.sign(Math.cos(a0));
    let p = base.slice(), ang = a0;
    // the spring: the ear lags behind the head (in head-local terms), more towards the tip
    const lg = rot(hd.lagL || [0, 0], 0);
    for (let i = 0; i <= n; i++) { const t = i / n; cl.push(p.slice());
      const dx = Math.cos(ang), dy = Math.sin(ang), cr = (dx * lg[1] - dy * lg[0]) / L;
      ang += (bend + (t > 0.56 ? flop * -0.62 * flopDir : 0)) * (6 / n) + clamp(cr * 1.6 * t, -0.12, 0.12);
      p = [p[0] + Math.cos(ang) * L / n, p[1] + Math.sin(ang) * L / n]; }
    return { base, cl, L, near, W: EAR_W * lerp(0.86, 1, near), pink: clamp(2 * near), k, rw: lerp(1.32, 0.92, tilt) };
  }
  function earDraw(g, E, root = false) {
    const { cl, L, W, base } = E, n = cl.length - 1;
    const prof = (t) => t < 0.14 ? lerp(E.rw, 0.9, ease(t / 0.14)) : t < 0.45 ? lerp(0.9, 1, Math.sin(((t - 0.14) / 0.31) * Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** 2));
    const Lf = [], Rt = [];
    for (let i = 0; i <= n; i++) { const t = i / n, q = cl[i], q2 = cl[Math.min(n, i + 1)], q1 = cl[Math.max(0, i - 1)], dx = q2[0] - q1[0], dy = q2[1] - q1[1], d = Math.hypot(dx, dy) || 1, w = W / 2 * prof(t);
      Lf.push([q[0] + dy / d * w, q[1] - dx / d * w]); Rt.push([q[0] - dy / d * w, q[1] + dx / d * w]); }
    const shape = smooth(Lf.concat(Rt.slice().reverse()), true, 3);
    fillWith(g, shape, furF); if (root) { furEdge(g, shape, { color: o.fur, count: 10, len: 7, width: 1.4, alpha: 0.45, seed: s(26) }); // (only the root: fades out again up the ear)
      g.save(); g.globalCompositeOperation = 'destination-in'; const fo = g.createLinearGradient(cl[3][0], cl[3][1], cl[6][0], cl[6][1]);
      fo.addColorStop(0, 'rgba(0,0,0,1)'); fo.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fo; g.fillRect(-800, -900, 1600, 1800); g.restore(); return shape; }
    if (E.pink < 1) glaze(g, shape, cl[8][0], cl[8][1], 30, 120, o.dark, 0.6 * (1 - E.pink));
    g.save(); path(g, shape); g.clip();
    if (E.pink > 0.02) { const In = [], Ir = []; for (let i = 2; i <= n - 2; i++) { const t = i / n, k = 0.6 * prof(t); In.push(L2(cl[i], Lf[i], k * 0.95)); Ir.push(L2(cl[i], Rt[i], k * 0.7)); }
      const inner = smooth(In.concat(Ir.slice().reverse()), true, 3);
      g.save(); g.globalAlpha *= E.pink; fillWith(g, inner, earInF, base); shadeEdge(g, inner, { color: '#b86a5a', alpha: 0.3, width: 10, dx: 3, dy: 0 });
      glaze(g, inner, cl[8][0], cl[8][1], 20, 70, '#fbe6dc', 0.35); pool(g, cl[4][0], cl[4][1], 18, 30, '#d98f80', 0.25); g.restore(); }
    const tb = cl[Math.round(n * 0.8)], te = cl[n], tq = L2(tb, te, 0.45), gr = g.createLinearGradient(tb[0], tb[1], tq[0], tq[1]);
    gr.addColorStop(0, rgba(o.tip, 0)); gr.addColorStop(1, rgba(o.tip, 0.85)); g.fillStyle = gr; g.fillRect(-700, -900, 1400, 1600);
    g.restore();
    form(g, shape, { shadow: o.shadow, sa: lerp(0.45, 0.3, E.near), sw: 14, sdx: -4, light: 0.25 * E.near });
    const k0 = Math.floor(shape.length * 0.13), k1 = Math.floor(shape.length * 0.87);
    pen(g, shape.slice(k0, k1), { w: 1.8, a: 0.55, seed: s(22 + E.k), f: 2, weight: (t) => Math.min(1, t * 5, (1 - t) * 5) * Math.max(0.05, Math.sin(t * TAUW * 3.5 + 1)) });
    return shape;
  }
  function headGeo(hd) {
    const u = hd.u, yaw = hd.yaw, cu = clamp(u, -1, 1);
    const mz = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 14; j++) { const th = i / 7 * Math.PI - Math.PI / 2, p2 = j / 14 * TAU;
      const q = proj([MZ_C[0] + MZ_R[0] * Math.cos(th) * Math.cos(p2), MZ_C[1] + MZ_R[1] * Math.sin(th), MZ_C[2] + MZ_R[2] * Math.cos(th) * Math.sin(p2)], yaw); mz.push([q.x, q.y]); }
    const muzzle = smooth(hullPts(mz), true, 3);
    const ruff = curveAt(cu, RUFF_R, RUFF_F);
    const hull = smooth(hullPts(SKULL.concat(mz, ruff)), true, 3);
    const w = Math.abs(cu) ** 2, rr = polar(hull, HC0), rd = cu >= 0 ? D_HEAD_R : D_HEAD_RM;
    const head = smooth(unpolar(rr.map((x, i) => lerp(x, rd[i], w)), HC0), true, 2);
    const mc = curveAt(cu, MASK_R, MASK_F), m0 = mc[0], m1 = mc[mc.length - 1];
    const mask = smooth(mc, false, 4).concat([[m1[0], 220], [m0[0], 220]]);
    return { head, muzzle, mask };
  }
  function headDraw(g, Rg, front) {
    const hd = Rg.head, P = hd.P, u = hd.u, cu = clamp(u, -1, 1), yaw = hd.yaw, su = sgn(u), fy = 0.16 * yaw;
    g.save(); g.translate(hd.H[0], hd.H[1]); g.rotate(hd.rot); g.scale(HK, HK);
    hd.lagL = rot([Rg.lag[0] / HK, Rg.lag[1] / HK], -hd.rot);
    const ears = [earGeo(1, hd), earGeo(-1, hd)].sort((a, b) => a.near - b.near);
    const flopFront = clamp(P.flopF) > 0.5 || false;
    if (!flopFront) for (const E of ears) E.shape = earDraw(g, E);
    const G = headGeo(hd);
    fillWith(g, G.head, furF);
    g.save(); path(g, G.head); g.clip();
    { const cr = curveAt(cu, [[10, -52]], [[6, -56]])[0], bw = curveAt(cu, [[-24, -38]], [[6, -40]])[0]; pool(g, cr[0], cr[1], 70, 30, o.dark, 0.3); pool(g, bw[0], bw[1], 50, 26, o.light, 0.6); }
    g.save(); path(g, G.mask); g.clip(); drawSprite(g, creamF); g.restore();
    { const q = proj([0, -12, 100], yaw); pool(g, q.x, q.y, 26, 12, o.light, 0.5); }
    { const q = proj([22, 6, 96], yaw); pool(g, q.x, q.y, 20, 26, o.dark, 0.16 * Math.abs(Math.sin(yaw))); }
    const twq = P.twQ || 0;
    for (const sd of [1, -1]) { const q = proj([14 * sd, 24 - 1.5 * twq, 104], yaw); if (q.z > 30) pool(g, q.x, q.y, 16, 13, '#ffffff', 0.5); }
    for (const k of [1, -1]) { const p = pairAt(cu, [26, 30], [-60, 30], [46, 26], k), al = k * su >= 0 || Math.abs(cu) < 1e-3 ? 1 : 1 - Math.abs(cu);
      if (al > 0.02) pool(g, p[0], p[1], 22 * (1 + 0.15 * P.cheek), 14, o.blush, (0.6 + 0.15 * P.cheek) * al); }
    g.restore();
    form(g, G.head, { shadow: o.shadow, sa: 0.3, sw: 22 });
    const onBody = 1 - clamp(Rg.pb.backK * 1.5);
    { const rf = curveAt(cu, RUFF_R, RUFF_F); for (let i = 0; i < rf.length; i++) pool(g, rf[i][0], rf[i][1] - 4, 16 + 6 * 1.4, 9 + 3 * 1.4, o.cream, 0.55); }
    furEdge(g, G.head, { color: o.cream, count: 26, len: 8, width: 1.5, alpha: 0.5, seed: s(29), skip: (x, y) => y < 30, inner: 0.5 });
    furEdge(g, G.head, { color: o.fur, count: 60, len: 8, width: 1.6, alpha: 0.65, seed: s(31), skip: (x, y) => y > 12 });
    pen(g, G.head, { closed: true, w: 2.5, a: 0.8, seed: s(32), f: 2, weight: (t) => { const q = G.head[Math.min(G.head.length - 1, Math.floor(t * G.head.length))];
      const chin = q[1] > 20 && Math.abs(q[0] - 6 - 30 * cu) < 70 ? 0.22 * onBody + (1 - onBody) : 1; return chin * (0.45 + 0.7 * Math.max(0, Math.sin(t * TAUW * 2 + 1))); } });
    // the ear roots, painted again over the skull so each ear grows out of the head fur (no seam)
    if (!flopFront) for (const E of ears) { const d = [E.cl[2][0] - E.base[0], E.cl[2][1] - E.base[1]], kk = Math.hypot(...d) || 1, bx = grow(bbox(E.shape), 10);
      faded(g, bx, [E.base[0] - d[0] / kk * 4, E.base[1] - d[1] / kk * 4], E.cl[4], (q) => earDraw(q, E, true)); }
    // the muzzle: a soft line where the whisker pads stand out (seen from the side)
    { const a = proj([-14, 32, 104], yaw), b = proj([0, 35, 112], yaw), c = proj([14, 32, 104], yaw), d2 = proj([24, 24, 96], yaw);
      pen(g, su > 0 ? [a, b, c, d2].map((q) => [q.x, q.y]) : [d2, c, b, a].map((q) => [q.x, q.y]), { w: 1.4, a: 0.35 * Math.abs(Math.sin(yaw)) + 0.15, seed: s(33) }); }
    // eyes: two small buttons, the SAME size, wide on the head
    const nose = proj(NOSE3, yaw), R0 = 10.5, big = clamp(P.big);
    for (const sd of [-1, 1]) { let x = 6 - 78 * Math.sin(fy + sd * 0.44), y = -10 - 3 * P.lookUp;
      const mid = 6 - 78 * Math.sin(fy) ; x += P.cross * ((mid - x) * 0.3 + (nose.x - mid) * 0.12);
      const E = { open: clamp(P.eye), big, happy: P.happy, cres: P.cres, dx: -(P.glance * 0.32 + P.look * 0.3) * R0 * su + P.cross * 3 * sd, dy: -P.lookUp * 2.5,
        hx: lerp(-0.3, 0.42 * sd, P.cross) };
      g.save(); g.translate(x, y); eyeDraw(g, R0, E); g.restore(); }
    // dizzy: little stars of confusion are the stager's; here the eyes just wobble (cross) and the head sways
    // the nose: a soft pink heart, twitching
    { const sn = 1 + 0.12 * twq, k = 0.75 + 0.25 * Math.cos(yaw);
      g.save(); g.translate(nose.x, nose.y - 1.5 * twq); g.scale(k * sn, sn); g.fillStyle = o.nose;
      g.beginPath(); g.moveTo(-8, -4); g.bezierCurveTo(-9, -10, 9, -11, 9, -4); g.quadraticCurveTo(7, 3, 0, 6); g.quadraticCurveTo(-7, 3, -8, -4); g.fill();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.3; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-2, -6, 3.4, 1.8, -0.1, 0, TAU); g.fill(); g.restore(); }
    mouthDraw(g, P, yaw);
    // whisker dots and a few fine whiskers
    g.fillStyle = rgba(INK, 0.45);
    for (const sd of [1, -1]) for (const [dx, dy] of [[10, 19], [16, 22], [11, 27], [17, 29]]) { const q = proj([sd * dx, dy - twq, 110 - dx * 0.4], yaw); if (q.z < 60) continue; g.beginPath(); g.arc(q.x, q.y, 1.6, 0, TAU); g.fill(); }
    for (const sd of [1, -1]) { const vis = proj([sd * 20, 22, 100], yaw).z; for (const [y0, y1] of [[18, 8], [23, 22], [28, 36]]) { const a = proj([sd * 18, y0, 104], yaw), b = proj([sd * 56, y1 - 2 * twq, 96], yaw);
      pen(g, [[a.x, a.y], L2([a.x, a.y], [b.x, b.y], 0.5), [b.x, b.y]], { w: 1.05, a: vis > 60 ? 0.3 : 0.45, seed: s(35), weight: (t) => 1 - t * 0.85 }); } }
    if (flopFront) for (const E of ears) { const bx = grow(bbox(E.cl), 60); faded(g, bx, E.base, E.cl[3], (q) => earDraw(q, E)); }
    g.restore();
  }
  function mouthDraw(g, P, yaw) {
    const m = clamp(P.mouth), sm = clamp(P.smile, -0.3, 1), sur = clamp(P.sur), V = (l) => { const q = proj(l, yaw); return [q.x, q.y]; };
    const nose = V(NOSE3), M0 = V([0, 20, 113]), su = sgn(yaw);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const open = Math.max(m, 0.5 * P.happy * (P.mouth > 0.05 ? 1 : 0)), oMouth = sur > 0.3 && open < 0.5 + 0.3 * sur && !(P.yawnK > 0.1);
    if (oMouth) { // a little round 'o'
      const c = V([0, 28, 110]), w = (5 + 3 * sur) * (0.65 + 0.35 * Math.cos(yaw)), h = 5 + 7 * Math.max(sur, open);
      g.fillStyle = '#5c2622'; g.beginPath(); g.ellipse(c[0], c[1] + h * 0.3, w, h, 0, 0, TAU); g.fill();
      g.save(); g.clip(); g.fillStyle = '#e08a80'; g.beginPath(); g.ellipse(c[0], c[1] + h * 1.1, w, h * 0.55, 0, 0, TAU); g.fill(); g.restore();
      pen(g, ellipse(c[0], c[1] + h * 0.3, w, h, 16), { closed: true, w: 1.5, a: 0.7, seed: s(34) });
    } else if (open > 0.04) { // ONE soft open shape under the split lip, its corners curling up with the smile
      const h = 5 + 22 * open, cw = 16 + 6 * sm, cy = 20 - 3 - 4 * sm;
      const pts = [V([-cw, cy, 105]), V([-cw * 0.5, 21 + 2 * sm, 111]), M0, V([cw * 0.5, 21 + 2 * sm, 111]), V([cw, cy, 105]),
        V([cw * 0.7, 20 + h * 0.6, 106]), V([0, 20 + h, 110]), V([-cw * 0.7, 20 + h * 0.6, 106])];
      const mo = smooth(pts, true, 4);
      g.fillStyle = '#5c2622'; path(g, mo); g.fill();
      g.save(); path(g, mo); g.clip(); const tg = V([0, 20 + h * 0.95, 110]); g.fillStyle = '#e08a80'; g.beginPath(); g.ellipse(tg[0], tg[1], cw * 0.9, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
      pen(g, mo, { closed: true, w: 1.5, a: 0.7, seed: s(34) });
    }
    g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.1;
    g.beginPath(); g.moveTo(nose[0], nose[1] + 6); g.lineTo(M0[0], M0[1]); g.stroke();               // the split
    if (!oMouth && !(open > 0.04)) for (const sd of [1, -1]) { const c3 = [sd * 18, 18 - 4 * sm, 106], mid = V([sd * 9, 22 + 3 * sm, 111]), c = V(c3), z = proj(c3, yaw).z;
      if (z < 50) continue; g.globalAlpha = clamp((z - 50) / 25); g.beginPath(); g.moveTo(M0[0], M0[1]); g.quadraticCurveTo(mid[0], mid[1], c[0], c[1]); g.stroke(); }
    g.globalAlpha = 1; void su;
    g.restore();
  }

  // ---------------------------------------------------------------- compose
  function paint(g, Rg, layer) {
    const back = layer !== 'front', front = layer !== 'back', pb = Rg.pb, curl = pb.curlK;
    const armUp = Rg.raw.arm > 0.3, scr = armUp && Rg.raw.armMode === 3;
    if (back) {
      g.save(); g.globalAlpha *= 1 - 0.9 * curl; hindLeg(g, Rg, 'hindFar'); foreLeg(g, Rg, 'foreFar'); g.restore();
      tailDraw(g, Rg);
      bodyDraw(g, Rg);
      haunchDraw(g, Rg);
      g.save(); g.globalAlpha *= 1 - 0.85 * curl; hindLeg(g, Rg, 'hindNear'); g.restore();
      neckDraw(g, Rg);
    }
    if (front && !armUp) { g.save(); g.globalAlpha *= 1 - 0.85 * curl; foreLeg(g, Rg, 'foreNear'); g.restore(); }
    if (back) scarfDraw(g, Rg);
    if (front && scr) foreLeg(g, Rg, 'foreNear', 'limb');
    if (back) headDraw(g, Rg);
    if (front && armUp) foreLeg(g, Rg, 'foreNear', scr ? 'paw' : 'all');
  }
  const toCaller = (p, o = {}) => { if (o.x === undefined && o.y === undefined && o.scale === undefined && o.face === undefined) return { x: p[0], y: p[1] }; const f = o.face ?? 1, k = o.scale ?? 1; return { x: (o.x ?? 0) + f * k * p[0], y: (o.y ?? 0) + k * p[1] }; };
  const headPt = (R, l) => { const q = rot([l[0] * HK, l[1] * HK], R.head.rot); return [R.head.H[0] + q[0], R.head.H[1] + q[1]]; };
  const noseL = (R) => { const q = proj(NOSE3, R.head.yaw); return [q.x, q.y]; };
  const mouthL = (R) => { const q = proj([0, 28, 110], R.head.yaw); return [q.x, q.y]; };
  const LEGN = ['hindFar', 'foreFar', 'hindNear', 'foreNear'];
  return {
    STRIDE, RUN_STRIDE, WALK_STRIDE,
    draw(g, st = {}, o2 = {}) { paint(g, rigFromState(st), o2.layer); },
    drawAt(g, poseFn, t, o2 = {}) { paint(g, rigAt(poseFn, t, o2), o2.layer); },
    paws(st = {}, o2) { const R = rigFromState(st); return LEGN.map((n) => ({ ...toCaller(R.legs[n].p, o2), planted: R.legs[n].planted })); },
    pawsAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return LEGN.map((n) => ({ ...toCaller([R.legs[n].p[0], 0], o2), ball: toCaller(R.legs[n].p, o2), planted: R.legs[n].planted })); },
    headAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R, [6, 0]), o2); },
    noseAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R, noseL(R)), o2); },
    mouthAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R, mouthL(R)), o2); },
    eyeAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R, [6 - 78 * Math.sin(0.16 * R.head.yaw + 0.44), -10]), o2); },
    pawAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.legs.foreNear.p, o2); },
    shadow(g, st = {}) { const lie = ease(clamp(Math.max(st.lie || 0, st.curl || 0, st.back || 0, st.heap || 0))), air = clamp((st.hopAmt || 0) + (st.runAmt || 0) * 0.5);
      g.save(); g.globalAlpha *= 0.55 * (1 - 0.2 * air); pool(g, 10, 3, 170 + 20 * lie, 18 + 6 * lie, '#2a1e12', 0.42); g.restore(); },
  };
}
