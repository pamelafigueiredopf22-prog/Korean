// The Grasshopper: BODY + LEGS design gate (stills only; the rig is rebuilt after the owner picks).
// The head, face, antennae and red bow tie are the approved hopper3 ones (the head is drawn by hopper3.drawHead); only
// the body, the legs, the wings and the posing are new. Three genuinely different builds:
//   A "Jelly Bean"        one soft bean body (chest and tummy one shape, a little forward lean, pale belly), the wings a
//                         short cape on the back, each hind leg ONE smooth folded Z spring lying flat along his side
//                         (plump thigh up to a knee behind the back, shin down to a round foot), small arms.
//   B "Little Gentleman"  an upright pear body like a storybook animal-person, the wings a short tailcoat (a saddle
//                         collar over the shoulders and two tails), two short sturdy legs with a little folded knee bump.
//   C "Crouchy"           a cute real grasshopper posture: a low, horizontal, chubby body, the big head forward, the big
//                         folded hind legs as the signature at the back, two short front legs.
// FACING LEFT, ground y = 0. Every pose is a few world targets (root, body angle, feet, hands, head offset); legs and
// arms are 2-bone IK with a knee hint, so the same limb lengths read in every pose (no knots, no bolted-on thighs).
import { pool, smooth, bbox, sprite, drawSprite, shadeEdge, rgba, mix, clamp, lerp, penLine, looseWash, blooms, soften, path, ellipse } from '../../engine/watercolor.js';
import { INK } from '../../engine/characters/kit.js';
import { ik2, rot } from '../../engine/characters/rig3.js';
import { HOPPER3_COLORS as C0 } from '../../engine/characters/hopper3.js';

const TAU = Math.PI * 2;
const O = C0;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

function field(res, col, seed, R = 320) {
  const F = [[-R, -R], [R, -R], [R, R], [-R, R]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = col; path(g, F); g.fill();
    looseWash(g, F, mix(col, '#2a1a12', 0.07), { opacity: 0.45, seed, shift: 3, reserves: 0 });
    blooms(g, F, [col, mix(col, '#2a1a12', 0.1), mix(col, '#ffffff', 0.25)], { n: 40, size: 0.05, seed: seed + 1, alpha: 0.26 });
    soften(g, res);
  }, { seed: seed + 3, grain: 0.13, margin: 0 });
}
const pen = (g, pts, o = {}) => penLine(g, pts, { color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.78, seed: o.seed ?? 7, closed: o.closed, wobble: 0.4,
  weight: o.weight || ((t) => 0.45 + 0.65 * Math.max(0, Math.sin(t * TAU * (o.f ?? 3) + 1))) });
function limb(pts, ws, seg = 6) {
  const c = smooth(pts, false, seg), n = c.length, Lf = [], Rt = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; Lf.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rt.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), left: Lf, right: Rt, line: c, n };
}

// ================================================================ the three builds (local frame: upright, origin = hip)
// spine: centre line top -> bottom (A, B) or front -> back (C), with widths; anchors with z (near +, far -)
export const BUILDS = {
  a: { key: 'a', name: 'A  "Jelly Bean"', sub: 'one soft bean body, cape wings, a smooth folded Z spring leg along his side',
    spine: [[-20, -134], [-12, -100], [-2, -58], [8, -22], [12, -8]], sw: [60, 88, 98, 86, 50],
    head: [-40, -196], neck: [-34, -150], sh: [-24, -118, 22], hip: [10, -40, 18],
    thigh: 70, shin: 96, tw: [44, 42, 26], swd: [21, 18], arm: [32, 30], foot: 1.05,
    cape: [[8, -138], [28, -100], [40, -52], [42, -6], [34, 22]], cw: [16, 30, 34, 28, 12] },
  b: { key: 'b', name: 'B  "Little Gentleman"', sub: 'an upright pear body, a little tailcoat, two short sturdy legs with a knee bump',
    spine: [[-8, -120], [-6, -98], [-2, -64], [2, -30], [4, -6]], sw: [46, 70, 112, 126, 88],
    head: [-24, -184], neck: [-20, -134], sh: [-12, -108, 30], hip: [2, -10, 22],
    thigh: 36, shin: 40, tw: [38, 34, 26], swd: [24, 22], arm: [30, 28], foot: 1.15,
    tails: [[22, -96], [44, -64], [56, -26], [58, 10], [52, 40]], tlw: [14, 22, 26, 20, 6] },
  c: { key: 'c', name: 'C  "Crouchy"', sub: 'a low, cute real-grasshopper posture: big head forward, big folded hind legs at the back',
    spine: [[-104, -30], [-70, -18], [-24, -10], [22, -10], [56, -18], [74, -28]], sw: [62, 84, 88, 80, 56, 22],
    head: [-150, -86], neck: [-136, -40], sh: [-96, 2, 22], hip: [-10, 8, 22],
    thigh: 80, shin: 84, tw: [48, 44, 26], swd: [21, 18], arm: [32, 30], foot: 1.0,
    wing: [[-90, -50], [-40, -58], [14, -52], [60, -40], [92, -30]], ww: [20, 34, 34, 28, 12] },
};

// ================================================================ the poses: world targets per build
// root: the hip origin in the world; ang: body angle (- leans forward/down at the front, + leans back/up at the front);
// fN/fF: feet (near/far), kN/kF: knee hints, hN/hF: hands, eN/eF: elbow hints; hd: head offset (local), st: head state
const S_ = { smile: 0.7 }, HAPPY = { happy: 1, smile: 0.8 }, DEL = { delighted: 1, mouth: 0.55, smile: 0.9 }, SLEEP = { sleep: 1, smile: 0.5 };
const BK = [1, -1], FW = [-1, -1], DN = [0, 1], UP = [0, -1];
export const POSES = {
  a: {
    stand: { root: [6, -22], ang: -0.14, fN: [52, 0], fF: [42, 0], kN: [1, -1.6], kF: [1, -1.6], hN: [-56, -112], hF: [-46, -118], eN: [1, 0.4], eF: [1, 0.4], st: S_ },
    hop: { root: [10, -200], ang: -0.6, fN: [104, -124], fF: [92, -132], kN: [0.2, -1], kF: [0.2, -1], hN: [-150, -262], hF: [-136, -276], eN: [0, 1], eF: [0, 1], st: DEL },
    walk: { root: [6, -24], ang: -0.16, fN: [14, -12], fF: [56, 0], kN: [0.7, -1], kF: [1, -1.6], hN: [-66, -112], hF: [-30, -96], eN: [1, 0.4], eF: [1, 0.4], st: S_ },
    perch: { root: [8, -230], ang: -0.06, fN: [4, -176], fF: [22, -172], kN: [1, -1.3], kF: [1, -1.3], hN: [-50, -270], hF: [-38, -276], eN: [1, 0.3], eF: [1, 0.3], st: HAPPY,
      stalk: { base: [22, 0], tip: [12, -212], lean: -10 } },
    sled: { root: [24, -30], ang: 0.4, fN: [-96, -62], fF: [-84, -66], kN: UP, kF: UP, hRel: true, hN: [-58, 22], hF: [-48, 16], eN: [1, 0.2], eF: [1, 0.2], st: DEL, leaf: true },
    cup: { root: [30, -76], ang: 1.0, fN: [-84, -170], fF: [-68, -182], kN: [1, -1], kF: [1, -1], hRel: true, hN: [-50, -2], hF: [-40, 6], eN: [0, 1], eF: [0, 1], hd: [0, 6], st: SLEEP, cup: true },
    curl: { root: [40, -36], ang: -1.3, fN: [-4, 0], fF: [8, 0], kN: [1, -0.2], kF: [1, -0.2], hN: [-150, -30], hF: [-140, -22], eN: [0, 1], eF: [0, 1], hd: [-6, 18], st: SLEEP, armsUnder: true },
  },
  b: {
    stand: { root: [4, -74], ang: -0.04, fN: [-10, 0], fF: [8, 0], kN: [0.5, -0.2], kF: [0.5, -0.2], hN: [-50, -132], hF: [-40, -138], eN: [1, 1], eF: [1, 1], st: S_ },
    hop: { root: [4, -214], ang: -0.12, fN: [10, -166], fF: [28, -172], kN: FW, kF: FW, hN: [-96, -310], hF: [-40, -344], eN: [-1, 0.5], eF: [1, 0.5], st: DEL },
    walk: { root: [4, -74], ang: -0.06, fN: [-34, -8], fF: [26, 0], kN: FW, kF: [0.5, -0.2], hN: [-10, -128], hF: [-62, -136], eN: [1, 0.6], eF: [1, 0.6], st: S_ },
    perch: { root: [8, -246], ang: 0.02, fN: [-6, -186], fF: [22, -190], kN: FW, kF: FW, hN: [-50, -304], hF: [-40, -310], eN: [1, 1], eF: [1, 1], st: HAPPY,
      stalk: { base: [24, 0], tip: [10, -222], lean: -8 } },
    sled: { root: [24, -44], ang: 0.36, fN: [-90, -52], fF: [-78, -56], kN: UP, kF: UP, hRel: true, hN: [-58, 22], hF: [-48, 16], eN: [1, 0.2], eF: [1, 0.2], st: DEL, leaf: true },
    cup: { root: [28, -88], ang: 1.05, fN: [-82, -178], fF: [-66, -188], kN: [1, -1], kF: [1, -1], hRel: true, hN: [-50, -2], hF: [-40, 6], eN: [0, 1], eF: [0, 1], hd: [0, 6], st: SLEEP, cup: true },
    curl: { root: [44, -50], ang: -1.42, fN: [-30, -4], fF: [-18, -4], kN: FW, kF: FW, hN: [-164, -30], hF: [-152, -24], eN: [0, 1], eF: [0, 1], hd: [-6, 18], st: SLEEP, armsUnder: true },
  },
  c: {
    stand: { root: [36, -52], ang: 0.08, fN: [76, 0], fF: [66, 0], kN: [0.5, -1], kF: [0.5, -1], hN: [-86, 0], hF: [-74, 0], eN: [1, 0], eF: [1, 0], st: S_ },
    hop: { root: [36, -210], ang: 0.3, fN: [150, -140], fF: [140, -150], kN: [0, -1], kF: [0, -1], hN: [-112, -196], hF: [-100, -190], eN: [1, 1], eF: [1, 1], st: DEL },
    walk: { root: [36, -54], ang: 0.06, fN: [82, 0], fF: [50, -10], kN: [0.5, -1], kF: [0.5, -1], hN: [-112, -12], hF: [-66, 0], eN: [1, 0], eF: [1, 0], st: S_ },
    perch: { root: [34, -258], ang: 0.06, fN: [70, -200], fF: [58, -204], kN: [0.5, -1], kF: [0.5, -1], hN: [-70, -206], hF: [-58, -208], eN: [1, 0], eF: [1, 0], st: HAPPY,
      stalk: { base: [96, 0], tip: [-110, -212], arch: true } },
    sled: { root: [40, -40], ang: 0.3, fN: [76, -6], fF: [66, -8], kN: [0.5, -1], kF: [0.5, -1], hN: [-130, -48], hF: [-118, -52], eN: [1, 0], eF: [1, 0], st: DEL, leaf: true },
    cup: { root: [24, -66], ang: 0.34, fN: [118, -116], fF: [106, -122], kN: [-0.4, -1], kF: [-0.4, -1], hN: [-108, -96], hF: [-96, -100], eN: [1, 0.3], eF: [1, 0.3], hd: [4, 10], tilt: 0.12, st: SLEEP, cup: true },
    curl: { root: [46, -34], ang: -0.06, fN: [70, 0], fF: [60, 0], kN: [0.5, -1], kF: [0.5, -1], hN: [-140, 0], hF: [-128, 0], eN: [1, -0.3], eF: [1, -0.3], hd: [0, 26], st: SLEEP, armsUnder: true },
  },
};

// ================================================================ rig: world points from a pose
export function rig(B, P, view = 's') {
  const zf = view === 'q' ? 0.62 : 0.2, zy = view === 'q' ? 0.12 : 0.04;
  const W = (p, z = 0) => { const q = rot([p[0], p[1]], P.ang); return [P.root[0] + q[0] + z * zf, P.root[1] + q[1] + z * zy]; };
  const Z = (p, z) => [p[0] + z * zf, p[1] + z * zy];
  const leg = (s) => { const z = s * B.hip[2] * (view === 'q' ? 0.55 : 1), hip = W(B.hip, z), T = Z(s > 0 ? P.fN : P.fF, z), h = s > 0 ? P.kN : P.kF;
    const r = ik2(hip, T, B.thigh, B.shin, h, 1.25); return { hip, K: r.E, A: r.T, z, far: s < 0 }; };
  const arm = (s) => { const z = s * B.sh[2], sh = W(B.sh, z), T = P.hRel ? add(sh, s > 0 ? P.hN : P.hF) : Z(s > 0 ? P.hN : P.hF, z), h = s > 0 ? P.eN : P.eF;
    const r = ik2(sh, T, B.arm[0], B.arm[1], h, 1.3); return { sh, E: r.E, H: r.T, far: s < 0 }; };
  const hd = P.hd || [0, 0];
  return { B, P, view, W, Z, zf, legs: { n: leg(1), f: leg(-1) }, arms: { n: arm(1), f: arm(-1) },
    head: W(add(B.head, hd)), neck: W(B.neck), spine: B.spine.map((p) => W(p)), ang: P.ang };
}

// ================================================================ painter
export function makeBodies(res, hop) {
  const F = field(res, O.body, 31), WF = field(res, O.wing, 37), JF = field(res, O.jacket, 41);
  const fillWith = (g, sh, spr, at) => { g.save(); path(g, sh); g.clip(); g.translate(at[0], at[1]); drawSprite(g, spr); g.restore(); };
  const dark = (g, sh, a = 0.3) => { g.save(); path(g, sh); g.clip(); g.fillStyle = rgba(O.shadow, a); g.fillRect(-2000, -2000, 4000, 4000); g.restore(); };
  const headCache = new Map();

  function foot(g, R, Lg, k = 1, tilt = 0) {
    const a = Lg.A, far = Lg.far, s = R.B.foot * k;
    // a plump round foot, toe forward (left); tilt follows the shin a little
    const sh = smooth([[10, -6], [-2, -13], [-24, -11], [-36, -1], [-32, 10], [-8, 12], [10, 6]].map(([x, y]) => { const q = rot([x * s, y * s], tilt); return [a[0] + q[0], a[1] + q[1]]; }), true, 5);
    fillWith(g, sh, F, R.at); dark(g, sh, far ? 0.42 : 0.22);
    pool(g, a[0] - 16 * s, a[1] - 4, 9, 4, '#ffffff', 0.3);
    pen(g, sh, { closed: true, w: 2, a: far ? 0.6 : 0.8 });
  }
  function footTilt(R, Lg) { const d = [Lg.A[0] - Lg.K[0], Lg.A[1] - Lg.K[1]], a = Math.atan2(d[1], d[0]) - Math.PI / 2; return clamp(a * 0.5, -0.9, 0.9) + (R.P.footTilt || 0); }
  function shin(g, R, Lg) {
    const m = add(L2(Lg.K, Lg.A, 0.5), [0, 0]), S = limb([Lg.K, m, Lg.A], R.B.swd.concat([R.B.swd[1] * 0.95]));
    fillWith(g, S.shape, F, R.at); if (Lg.far) dark(g, S.shape, 0.34);
    pen(g, S.shape, { closed: true, w: 2, a: Lg.far ? 0.58 : 0.76, f: 2 });
    foot(g, R, Lg, 1, footTilt(R, Lg));
  }
  // the hind thigh: one plump drumstick from the hip to a soft round knee, bowed a little outward
  function thigh(g, R, Lg, o = {}) {
    const hip = Lg.hip, kn = Lg.K, d = [kn[0] - hip[0], kn[1] - hip[1]], L = Math.hypot(...d) || 1, nrm = [-d[1] / L, d[0] / L];
    const bow = o.bow ?? 5, md = add(L2(hip, kn, 0.42), [nrm[0] * bow, nrm[1] * bow]);
    const fem = limb([hip, md, kn], R.B.tw);
    fillWith(g, fem.shape, F, R.at);
    g.save(); path(g, fem.shape); g.clip();
    if (Lg.far) { g.fillStyle = rgba(O.shadow, 0.32); g.fillRect(-2000, -2000, 4000, 4000); }
    else { pool(g, md[0] - 4, md[1] - 8, 18, 14, O.light, 0.6);
      // two soft chevrons: the grasshopper leg pattern, drawn as a gentle watercolour mark
      g.strokeStyle = rgba(O.light, 0.75); g.lineWidth = 3; g.lineCap = 'round'; g.filter = 'blur(0.8px)';
      const n = fem.line.length; for (const tt of [0.38, 0.62]) { const i = Math.floor(tt * (n - 1)), p = fem.line[i], q = fem.line[Math.min(n - 1, i + 2)], dx = q[0] - p[0], dy = q[1] - p[1], dd = Math.hypot(dx, dy) || 1, ww = 11;
        g.beginPath(); g.moveTo(p[0] - dy / dd * ww - dx / dd * 6, p[1] + dx / dd * ww - dy / dd * 6); g.lineTo(p[0], p[1]); g.lineTo(p[0] + dy / dd * ww - dx / dd * 6, p[1] - dx / dd * ww - dy / dd * 6); g.stroke(); }
      g.filter = 'none'; }
    g.restore();
    shadeEdge(g, fem.shape, { color: O.shadow, alpha: Lg.far ? 0.2 : 0.3, width: 12, dx: -4, dy: -5 });
    pen(g, fem.shape, { closed: true, w: 2.3, a: Lg.far ? 0.6 : 0.8, f: 2 });
  }
  function armD(g, R, A) {
    const Lm = limb([A.sh, A.E, A.H], [16, 14, 12]);
    fillWith(g, Lm.shape, F, R.at); if (A.far) dark(g, Lm.shape, 0.3);
    pen(g, Lm.shape, { closed: true, w: 2, a: A.far ? 0.6 : 0.78, f: 2 });
    const hs = ellipse(A.H[0], A.H[1], 11, 10.5, 18);
    fillWith(g, hs, F, R.at); if (A.far) dark(g, hs, 0.3);
    pool(g, A.H[0] - 3, A.H[1] - 3, 4, 3, '#ffffff', 0.3); pen(g, hs, { closed: true, w: 1.8, a: A.far ? 0.6 : 0.78 });
  }
  // a short front leg (C): like an arm but planted, with a small round foot
  function frontLeg(g, R, A) {
    const Lm = limb([A.sh, A.E, A.H], [20, 16, 14]);
    fillWith(g, Lm.shape, F, R.at); if (A.far) dark(g, Lm.shape, 0.32);
    pen(g, Lm.shape, { closed: true, w: 2, a: A.far ? 0.6 : 0.78, f: 2 });
    const fs = smooth([[6, -4], [-4, -9], [-16, -6], [-20, 2], [-12, 8], [4, 6]].map(([x, y]) => [A.H[0] + x, A.H[1] + y - 4]), true, 4);
    fillWith(g, fs, F, R.at); dark(g, fs, A.far ? 0.42 : 0.2); pen(g, fs, { closed: true, w: 1.8, a: A.far ? 0.6 : 0.78 });
  }
  function bodyShape(R) { return limb(R.spine, R.B.sw, 6); }
  function bodyDraw(g, R, BD, bellySide) {
    fillWith(g, BD.shape, F, R.at);
    g.save(); path(g, BD.shape); g.clip();
    // the pale belly: soft pools along the front/under side, with three faint segment lines
    const n = BD.line.length, side = bellySide === 'right' ? BD.right : BD.left, q = R.view === 'q' ? 0.62 : 0.4;
    for (let i = 0; i < n; i += 2) { const t = i / (n - 1), p = L2(BD.line[i], side[i], q + 0.15), r = 26 * Math.sin(Math.PI * clamp(t * 1.05 + 0.02)) + 8; pool(g, p[0], p[1], r + 10, r * 0.8 + 8, O.belly, 0.85); }
    g.strokeStyle = rgba(O.shadow, 0.16); g.lineWidth = 2; g.lineCap = 'round';
    for (const t of R.B.key === 'c' ? [0.5, 0.64, 0.78] : [0.55, 0.7, 0.84]) { const i = Math.floor(t * (n - 1)), a = side[i], b = L2(BD.line[i], side[i], 0.1), m = L2(a, b, 0.5);
      g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(m[0] + 3, m[1] + 4, ...b); g.stroke(); }
    const top = R.B.key === 'c' ? BD.line[Math.floor(n * 0.3)] : BD.line[Math.floor(n * 0.22)];
    pool(g, top[0] - 10, top[1] - 10, 36, 24, O.light, 0.4);
    g.restore();
    shadeEdge(g, BD.shape, { color: O.shadow, alpha: 0.3, width: 18, dx: -6, dy: -8 });
    shadeEdge(g, BD.shape, { color: O.shadow, alpha: 0.18, width: 5 });
    pen(g, BD.shape, { closed: true, w: 2.5, a: 0.82, seed: 23 });
  }
  // folded wings (A: a short cape down the back; C: a cloak along the top of the back)
  function wingDraw(g, R, pts, ws) {
    const L = limb(pts.map((p) => R.W(p, 6)), ws, 6);
    fillWith(g, L.shape, WF, R.at);
    g.save(); path(g, L.shape); g.clip();
    pool(g, L.line[Math.floor(L.n * 0.6)][0], L.line[Math.floor(L.n * 0.6)][1], 18, 40, O.wingL, 0.45);
    g.strokeStyle = rgba(O.stripe, 0.55); g.lineWidth = 5; g.filter = 'blur(1px)'; g.beginPath();
    L.line.slice(2, -3).map((p, i) => L2(p, L.right[i + 2], 0.35)).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.filter = 'none';
    g.restore();
    shadeEdge(g, L.shape, { color: O.shadow, alpha: 0.35, width: 10, dx: -4, dy: -6 });
    pen(g, L.shape, { closed: true, w: 2.2, a: 0.78, seed: 27 });
  }
  // B: the tailcoat. A saddle collar over the shoulders (with hopper3's yellow trim) and two rounded tails
  function coatTails(g, R) {
    const B = R.B;
    for (const [dz, dk] of [[-14, 0.3], [6, 0]]) {
      const L = limb(B.tails.map((p, i) => R.W(dz < 0 ? [p[0] - 10 + i * 4, p[1] - 4] : p, dz)), B.tlw, 6);
      fillWith(g, L.shape, WF, R.at); if (dk) dark(g, L.shape, dk);
      g.save(); path(g, L.shape); g.clip(); pool(g, L.line[Math.floor(L.n * 0.55)][0], L.line[Math.floor(L.n * 0.55)][1], 14, 40, O.wingL, 0.4); g.restore();
      shadeEdge(g, L.shape, { color: O.shadow, alpha: 0.3, width: 9, dx: -3, dy: -5 });
      pen(g, L.shape, { closed: true, w: 2.2, a: 0.78, seed: 27 + dz });
    }
  }
  function collar(g, R) {
    const c = R.W([2, -112]), a = R.ang;
    const JK = smooth([[-34, -18], [-14, -30], [16, -30], [36, -16], [40, 8], [30, 28], [4, 32], [-26, 20], [-38, 2]].map(([x, y]) => add(c, rot([x * 0.92, y * 0.8], a))), true, 5);
    fillWith(g, JK, JF, R.at);
    g.save(); path(g, JK); g.clip(); pool(g, c[0] - 8, c[1] - 14, 30, 14, O.light, 0.4);
    g.filter = 'blur(1.3px)'; g.strokeStyle = rgba(O.trim, 0.85); g.lineWidth = 6;
    const low = JK.filter((p) => rot([p[0] - c[0], p[1] - c[1]], -a)[1] > 10); g.beginPath(); path(g, low, false); g.stroke(); g.filter = 'none';
    g.restore();
    shadeEdge(g, JK, { color: O.shadow, alpha: 0.3, width: 10 });
    pen(g, JK, { closed: true, w: 2.4, a: 0.8, seed: 29 });
  }
  function bowTie(g, R) {
    const N = R.neck, r2 = R.ang * 0.6 + (R.P.tieRot || 0), f = R.view === 'q' ? 1 : 0.75;
    for (const s of [-1, 1]) { const w = smooth([[0, 0], [s * 20 * f, -11], [s * 24 * f, 0], [s * 20 * f, 11]].map((p) => add(N, rot(p, r2))), true, 4);
      g.save(); path(g, w); g.fillStyle = O.bow; g.fill(); g.clip(); pool(g, N[0] + s * 10, N[1] - 4, 10, 5, '#ffd0c0', 0.5); g.restore(); pen(g, w, { closed: true, w: 1.8, a: 0.8 }); }
    g.save(); g.beginPath(); g.ellipse(N[0], N[1], 7, 6, r2, 0, TAU); g.fillStyle = mix(O.bow, '#2a1a12', 0.2); g.fill(); g.restore();
    pen(g, ellipse(N[0], N[1], 7, 6, 12, r2), { closed: true, w: 1.6, a: 0.8 });
  }
  function headD(g, R) {
    const st = { t: 2.2, life: 0, noBlink: true, turn: R.view === 'q' ? 0 : -0.82, headTilt: (R.P.tilt ?? 0), headRoll: (R.P.roll ?? 0), ...(R.P.st || {}) };
    const k = JSON.stringify(st); let c = headCache.get(k); if (!c) { c = hop.headAt(() => st, st.t); headCache.set(k, c); }
    g.save(); g.translate(R.head[0] - c.x, R.head[1] - c.y); hop.drawHead(g, st); g.restore();
  }

  // ---------------------------------------------------------------- compose per build
  function paint(g, R) {
    R.at = R.W([0, -60]);
    const { legs: L, arms: A, B, P } = R, BD = bodyShape(R);
    const under = P.armsUnder;
    if (B.key === 'a') {
      if (!under) armD(g, R, A.f);
      shin(g, R, L.f); thigh(g, R, L.f);
      bodyDraw(g, R, BD, 'left');
      shin(g, R, L.n);
      wingDraw(g, R, B.cape, B.cw);
      thigh(g, R, L.n);
      bowTie(g, R);
      if (under) { armD(g, R, A.f); armD(g, R, A.n); }
      headD(g, R);
      if (!under) armD(g, R, A.n);
    } else if (B.key === 'b') {
      if (!under) armD(g, R, A.f);
      coatTails(g, R);
      shin(g, R, L.f); thigh(g, R, L.f, { bow: -4 });
      bodyDraw(g, R, BD, 'left');
      shin(g, R, L.n); thigh(g, R, L.n, { bow: -4 });
      collar(g, R);
      bowTie(g, R);
      if (under) { armD(g, R, A.f); armD(g, R, A.n); }
      headD(g, R);
      if (!under) armD(g, R, A.n);
    } else {
      frontLeg(g, R, A.f);
      shin(g, R, L.f); thigh(g, R, L.f);
      bodyDraw(g, R, BD, 'right');
      wingDraw(g, R, B.wing, B.ww);
      shin(g, R, L.n);
      thigh(g, R, L.n);
      bowTie(g, R);
      if (!under) frontLeg(g, R, A.n);
      headD(g, R);
      if (under) frontLeg(g, R, A.n);
    }
  }
  return { paint, rig };
}

// ================================================================ props (simple stand-ins in the same paint)
export function stalk(g, S) {
  const b = S.base, t = S.tip;
  let pts;
  if (S.arch) pts = [b, [b[0] - 4, b[1] - 90], [b[0] + 4, t[1] + 40], [b[0] - 20, t[1] + 2], [lerp(b[0], t[0], 0.55), t[1] - 6], t];
  else pts = [b, [lerp(b[0], t[0], 0.3) + (S.lean || 0) * 0.4, lerp(b[1], t[1], 0.35)], [lerp(b[0], t[0], 0.7) + (S.lean || 0), lerp(b[1], t[1], 0.72)], t];
  const L = limb(pts, S.arch ? [18, 16, 14, 13, 11, 4] : [18, 15, 13, 11], 8);
  g.save(); path(g, L.shape); g.fillStyle = '#9cc35a'; g.fill(); g.clip(); pool(g, t[0], t[1] + 40, 14, 80, '#d4e690', 0.5); g.restore();
  shadeEdge(g, L.shape, { color: '#4e7322', alpha: 0.3, width: 6, dx: -2, dy: 0 });
  pen(g, L.shape, { closed: true, w: 2, a: 0.7 });
  // one leaf blade from low on the stalk, for a sense of a real grass plant
  const lb = limb([[b[0], b[1] - 60], [b[0] + 40, b[1] - 110], [b[0] + 70, b[1] - 120]], [12, 14, 2], 6);
  g.save(); path(g, lb.shape); g.fillStyle = '#a8cc66'; g.fill(); g.restore(); pen(g, lb.shape, { closed: true, w: 1.8, a: 0.65 });
}
export function leafSledge(g, part, x = 0, w = 340) {
  const h = w * 0.5;
  const base = [[-w * 0.52, -h * 0.62], [-w * 0.5, -h * 0.3], [-w * 0.4, -h * 0.06], [-w * 0.2, 0], [w * 0.2, 0], [w * 0.42, -h * 0.06], [w * 0.5, -h * 0.22]];
  if (part === 'back') {
    const sh = smooth([[-w * 0.56, -h * 0.68], [-w * 0.5, -h * 0.74], ...base.slice(1), [w * 0.52, -h * 0.3], [w * 0.2, -h * 0.3], [-w * 0.3, -h * 0.32]].map(([a, b]) => [x + a, b]), true, 5);
    g.save(); path(g, sh); g.fillStyle = '#d98a3c'; g.fill(); g.clip(); pool(g, x, -h * 0.2, w * 0.4, h * 0.2, '#f0b060', 0.5); g.restore();
    pen(g, sh, { closed: true, w: 2, a: 0.7 });
  } else {
    const rim = smooth([[-w * 0.56, -h * 0.68], [-w * 0.48, -h * 0.66], [-w * 0.42, -h * 0.26], [-w * 0.3, -h * 0.14], [w * 0.1, -h * 0.13], [w * 0.4, -h * 0.16], [w * 0.52, -h * 0.24], [w * 0.5, -h * 0.1], [w * 0.38, -h * 0.02], [w * 0.15, h * 0.04], [-w * 0.22, h * 0.04], [-w * 0.44, -h * 0.08], [-w * 0.54, -h * 0.34]].map(([a, b]) => [x + a, b]), true, 5);
    g.save(); path(g, rim); g.fillStyle = '#c8722e'; g.fill(); g.clip(); pool(g, x - w * 0.1, -h * 0.06, w * 0.3, 10, '#eaa050', 0.6);
    g.strokeStyle = 'rgba(120,60,20,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - w * 0.46, -h * 0.1); g.lineTo(x + w * 0.46, -h * 0.08); g.stroke(); g.restore();
    pen(g, rim, { closed: true, w: 2.2, a: 0.78 });
  }
}
export function buttercup(g, part, x = 0, y = -60, r = 120) {
  if (part === 'back') {
    // the stem and the back petals (the inside of the cup)
    const st = limb([[x + 4, 0], [x + 2, y + r * 0.3], [x, y + r * 0.5]], [14, 12, 12], 6);
    g.save(); path(g, st.shape); g.fillStyle = '#8cb850'; g.fill(); g.restore(); pen(g, st.shape, { closed: true, w: 1.8, a: 0.65 });
    const back = smooth([[x - r, y - r * 0.5], [x - r * 0.7, y - r * 0.82], [x - r * 0.3, y - r * 0.66], [x, y - r * 0.9], [x + r * 0.3, y - r * 0.66], [x + r * 0.7, y - r * 0.84], [x + r, y - r * 0.5], [x + r * 0.9, y + r * 0.1], [x, y + r * 0.3], [x - r * 0.9, y + r * 0.1]], true, 5);
    g.save(); path(g, back); g.fillStyle = '#f2c63a'; g.fill(); g.clip(); pool(g, x, y - r * 0.2, r * 0.7, r * 0.4, '#e2a420', 0.5); pool(g, x - r * 0.4, y - r * 0.6, r * 0.3, r * 0.15, '#fff2a0', 0.5); g.restore();
    pen(g, back, { closed: true, w: 2, a: 0.7 });
  } else {
    const front = smooth([[x - r * 1.02, y - r * 0.18], [x - r * 0.6, y - r * 0.02], [x - r * 0.3, y - r * 0.14], [x, y + r * 0.02], [x + r * 0.32, y - r * 0.14], [x + r * 0.66, y - r * 0.02], [x + r * 1.02, y - r * 0.2], [x + r * 0.9, y + r * 0.2], [x + r * 0.4, y + r * 0.42], [x - r * 0.4, y + r * 0.42], [x - r * 0.9, y + r * 0.2]], true, 5);
    g.save(); path(g, front); g.fillStyle = '#f6d24a'; g.fill(); g.clip(); pool(g, x - r * 0.3, y + r * 0.1, r * 0.4, r * 0.16, '#fff4b0', 0.6); pool(g, x + r * 0.5, y + r * 0.3, r * 0.4, r * 0.2, '#d89a20', 0.4); g.restore();
    g.strokeStyle = 'rgba(180,120,20,0.35)'; g.lineWidth = 2;
    for (const dx of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(x + dx * r, y + r * 0.02); g.lineTo(x + dx * r * 0.8, y + r * 0.36); g.stroke(); }
    pen(g, front, { closed: true, w: 2.2, a: 0.78 });
  }
}
