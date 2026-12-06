// tortoise3: the slow, kind tortoise of "The Tortoise and the Hare", in the approved DESIGN A "Old Moss"
// (fables/_th/design2.js, TORT2.A): a high olive dome of hand-painted scutes (a darker ring, a lighter centre, growth
// lines), moss in the old grooves, a little daisy on top, a raised front rim and a scalloped edge, a wrinkled neck that
// comes out of the shell opening, a rounded head with crown plates, small dark button eyes (both the same size, always,
// no lids, lashes or brows), a rosy cheek, a one-piece mouth (no teeth, no sharp beak), and thick column legs with
// scale pads and ivory toenails. Same picture book as fox3 / mouse3 / lion3 / hare3.
//
// Engineering ("3" standard, hare3's conventions):
//  - the shell is the design's own ray-traced dome, generalised to any yaw: the scutes, moss and light are painted on
//    the true 3D ellipsoid, so turning through the front view the shell keeps its shape and its pattern (sprites baked
//    lazily every 3 degrees and cross-faded; at rest (turn 0) the shell is pixel for pixel the design's).
//  - legs, tail, plastron, neck, head and daisy hang off 3D anchors on that body, projected with the same camera.
//    Legs are sheared columns from a hip under the shell to a planted foot: a distance-driven walk in diagonal pairs,
//    planted feet locked to the ground (never slide), a lifted step when a gait eases in or out.
//  - the head is the design's head; its features (eyes, mouth, nostrils, cheeks, crown plates, pale jaw) morph from
//    the design's 3/4 view (u = 1) to a symmetric front view (u = 0) and mirror past it. At rest it is the design's head.
//  - the neck (and, when he tucks, the head) is drawn after the shell, masked by the shell's OUTER surface, so it comes
//    out of (and goes back into) the dark shell opening with no seam.
//  - springs (rig3): drawAt(..., { since }) sees the head through a damped spring (it settles after a nod, a stop,
//    a greet), and the daisy is bent by the lag of the shell top plus a gentle breeze sway.
//
// FACING: drawn facing LEFT (like the design), feet on the ground at y = 0. Standing: shell top ~205 up, head top
// ~165 up, length ~330 (caller units = fox3 / hare3 units; mouse3 at 0.7x). The hare3 standing is clearly taller.
// Mirror with scale(-1, 1) to face right, or use turn: 1. Walking moves the root LEFT.
//
//   const tort = makeTortoise3(res, seed)
//   tort.draw(g, st) / tort.drawAt(g, poseFn, t, { since })     follow-through on the head and the daisy
//   WALK_STRIDE                     walk (cycles) = distance / WALK_STRIDE; move the root LEFT by exactly that distance
//   walkRest(p)                     the next phase >= p where all four feet are planted (stop the distance there, then
//                                   ease walkAmt 1 -> 0 over ~0.6 s: the two diagonal pairs step home one after the other)
//   tort.feetAt(poseFn, t, o)       -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted}
//   tort.headAt / mouthAt / eyeAt / noseAt / daisyAt / shellTopAt(poseFn, t, o) -> {x, y}
//        o = { x, y, scale, face, since }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//        (noseAt: where the ladybird lands)
//   tort.shadow(g, st)              soft ground shadow (draw first)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once)
//   t, life 0..1 (idle: slow breathing, blinks, small glances), eye 0..1 (default 0.95), blink 0..1, noBlink
//   mouth 0..1      talk / lip-sync: the one-piece mouth (the lower lip drops, a pink tongue)
//   smile -0.3..1   (default 0.55)
//   expressions (weights): happy (closed smiling crescents), smile (via smile), amused (a dry half-smile: one corner up,
//                   a sideways look, a little crescent), kind (soft crescent eyes, warm smile, head dipped), surprise
//                   (round eyes, a small 'o', head up), sleepy (heavy, slow eyes), pleased (happy + kind, chin up a touch)
//   look -1..1      eyes (and a little of the head) toward his nose (+) / back (-);  lookDown 0..1 (down at the sleeping
//                   hare), lookUp 0..1, headTurn -1..1 (head yaw only: + more profile, - toward the camera / back)
//   headTilt rad (+ nose up), headX / headY (local units)
//   stretch 0..1    neck stretched out forward and up (greeting the ladybird)
//   tuck 0..1       head and legs draw back into the shell, the shell settles onto its plastron (sleep: tuck 1, sleep 1)
//   sleep 0..1      eyes closed, slow deep breaths
//   turn 0..1       the whole tortoise turns: 0 facing left (the design), 0.5 the FRONT view, 1 facing right
//   walk (cycles) + walkAmt 0..1   the slow walk: diagonal pairs, a steady nod and a little shell sway
//   hum 0..1        a little head bob and a humming smile ("slow and steady, one foot then the other"); humRate (Hz)
//   PHASES: nod (~1.2 s: a warm congratulating nod)
import { pool, smooth, bbox, sprite, drawSprite, shadeEdge, rgba, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, rng, ellipse, wash, canvas, granulate } from '../watercolor.js';
import { PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, glance, event, kernel, makeFilter, rot } from './rig3.js';

// the design's palette and proportions (TORT2.A)
const O = { k: 1.15, A: 128, B: 104, C: 150, p: 0.36, lift: 44, front: 36, back: 12, MH: 30, ringW: 7, NM: 24,
  centre: '#c7b36c', ring: '#7d6a3a', seam: '#3e2f1c', rim: '#c4a868', rimRing: '#8a6e3c', tints: ['#b9b06a', '#c9a45c', '#a9a868', '#cdb877'],
  moss: '#7f9645', mossK: 0.9, shadow: '#4f4128', light: '#fff2cf',
  skin: '#b4a878', skinL: '#dcd2ae', skinD: '#7c7154', headC: '#ab9d63', jawC: '#f0e2b0', belly: '#ece2c0', blush: '#e99b8a' };
export const TORTOISE3_COLORS = O;
export const WALK_STRIDE = 60;                  // caller units per walk cycle
const SL = WALK_STRIDE / O.k, WALK_D = 0.7;     // local stride, duty factor (each foot is down 70% of the cycle)
const WOFF = { foreNear: 0, hindFar: 0.04, foreFar: 0.5, hindNear: 0.54 };
const PAIR = { foreNear: 0, hindFar: 0, foreFar: 1, hindNear: 1 };
export const walkRest = (p) => Math.ceil(p - 0.08 - 1e-6) + 0.08;

const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const hexRGB = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixA = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sgn = (x) => (x < 0 ? -1 : 1);

// ---------------------------------------------------------------- value noise (the painted shell)
function h2(x, y, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi, s), h2(xi + 1, yi, s), u), lerp(h2(xi, yi + 1, s), h2(xi + 1, yi + 1, s), u), v); }
const fbm = (x, y, s) => (0.5 * vn(x, y, s) + 0.25 * vn(2 * x, 2 * y, s + 1) + 0.125 * vn(4 * x, 4 * y, s + 2) + 0.0625 * vn(8 * x, 8 * y, s + 3)) / 0.9375;

// ---------------------------------------------------------------- shared painting (the design's)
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
function fillWith(g, shape, spr, dx = 0, dy = 0) { g.save(); path(g, shape); g.clip(); g.translate(dx, dy); drawSprite(g, spr); g.restore(); }
function form(g, shape, o = {}) {
  const b = bbox(shape);
  g.save(); path(g, shape); g.clip();
  if (o.light !== 0) pool(g, b.x0 + b.w * (o.lx ?? 0.32), b.y0 + b.h * (o.ly ?? 0.28), b.w * 0.42, b.h * 0.34, o.lightC || '#fff1d6', o.light ?? 0.35);
  g.restore();
  shadeEdge(g, shape, { color: o.shadow, alpha: o.sa ?? 0.32, width: o.sw ?? 22, dx: o.sdx ?? -7, dy: o.sdy ?? -9 });
  shadeEdge(g, shape, { color: o.shadow, alpha: o.ea ?? 0.22, width: o.ew ?? 5, dx: 0, dy: 0 });
}
const pen = (g, pts, o = {}) => penLine(g, pts, { color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.78, seed: o.seed ?? 7, closed: o.closed, wobble: o.wob ?? 0.5,
  weight: o.weight || ((t) => 0.38 + 0.75 * Math.max(0, Math.sin(t * TAU * (o.f ?? 3) + (o.ph ?? 1)))) });
function limb(pts, ws, seg = 5) {
  const c = smooth(pts, false, seg), n = c.length, Lf = [], Rt = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; Lf.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rt.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), left: Lf, right: Rt, line: c };
}
// the button eye (hare3's / fox3's): a small solid dark button, one soft highlight. No lids, no lashes.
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
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(dx + Rb * (E.hx ?? -0.3), dy - ry * 0.36, Math.max(1.6, Rb * 0.3), 0, TAU); g.fill();
  g.restore();
  g.restore();
}
// polar rings (hare3's): a closed outline <-> radii at NR angles round c, so two outlines can be blended
const NR = 96;
function polar(pts, c) {
  const r = new Array(NR);
  for (let i = 0; i < NR; i++) { const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
    for (let j = 0; j < pts.length; j++) { const p = pts[j], q = pts[(j + 1) % pts.length], ex = q[0] - p[0], ey = q[1] - p[1], wx = p[0] - c[0], wy = p[1] - c[1];
      const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const s = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den; if (u >= 0 && u <= 1 && s > best) best = s; }
    r[i] = best; }
  return r;
}
const unpolar = (r, c) => r.map((rr, i) => { const a = i / NR * TAU; return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]; });

// ---------------------------------------------------------------- the head (head-local, facing left; the design's 3/4 view)
const MX = -14, mir = (p) => [2 * MX - p[0], p[1]];
const HS = 1.12;
const D_SKULL = smooth([[-75, 6], [-72, -10], [-61, -29], [-42, -46], [-16, -55], [12, -52], [34, -40], [47, -18], [47, 8], [35, 28], [10, 40], [-22, 41], [-48, 34], [-66, 22]], true, 6);
const F_SKULL = smooth([[MX - 61, 4], [MX - 57, -20], [MX - 40, -43], [MX, -54], [MX + 40, -43], [MX + 57, -20], [MX + 61, 4], [MX + 50, 26], [MX + 26, 38], [MX, 41], [MX - 26, 38], [MX - 50, 26]], true, 6);
const HC = [MX, -6], SK_D = polar(D_SKULL, HC), SK_F = polar(F_SKULL, HC);
const PLATES = [[[-36, -44], [-20, -52], [-6, -46], [-14, -34], [-30, -33]], [[-6, -46], [12, -49], [26, -38], [12, -30], [-4, -34]], [[-52, -30], [-38, -42], [-28, -32], [-38, -22], [-50, -20]],
  [[12, -30], [26, -38], [38, -24], [30, -12], [16, -18]]];
const PL_C = PLATES.map((pl) => [pl.reduce((a, p) => a + p[0], 0) / pl.length, pl.reduce((a, p) => a + p[1], 0) / pl.length]);
const PL_F = [[MX - 15, -42], [MX + 15, -42], [MX - 37, -28], [MX + 37, -28]];
const SNOUT_D = [[-90, -30], [-62, -22], [-56, -6], [-58, 10], [-90, 30]], SNOUT_F = [[MX - 30, -12], [MX + 26, -14], [MX + 32, 4], [MX + 24, 24], [MX - 30, 24]];
const FEAT = { // [3/4 (the design), front]
  eyeF: [[-44, -21], [MX - 30, -19]], eyeN: [[-1, -19], [MX + 30, -19]],
  nosF: [[-67, -7], [MX - 6, -3]], nosN: [[-60, -9.5], [MX + 6, -3]],
  cheekN: [[-22, 20], [MX + 35, 12]], cheekF: [[-66, 18], [MX - 35, 12]],
  brow: [[-22, -36], [MX, -36]], snout: [[-70, 0], [MX, 6]] };
const fp = (k, a) => L2(FEAT[k][1], FEAT[k][0], a);

// =====================================================================================================  THE RIG
const DEF = { life: 1, eye: 0.95, smile: 0.55, walkAmt: 0 };
const PHASES = new Set(['walk', 'nod']);
const filtered = makeFilter(PHASES, DEF);
const K = { head: kernel(1.9, 0.5, 0.7, 9), lag: kernel(1.5, 0.22, 1.1, 10) };
const LAG = { head: 0.03 };

function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const P = { t, eye: v('eye'), happy: clamp(v('happy')), cres: 0, smile: v('smile'), mouth: clamp(v('mouth')), sur: 0, big: 0, amused: 0, cheek: 0,
    look: v('look'), ld: clamp(v('lookDown')), lu: clamp(v('lookUp')), hturn: v('headTurn'), ha: v('headTilt'), hx: v('headX'), hy: v('headY'),
    stretch: clamp(v('stretch')), tuck: clamp(v('tuck')), sleep: clamp(v('sleep')), turn: clamp(v('turn')), walk: v('walk'), walkAmt: clamp(v('walkAmt')),
    hum: clamp(v('hum')), br: 0, bob: 0, roll: 0, bx: 0, edx: 0, edy: 0 };
  const amused = clamp(v('amused')), kind = clamp(v('kind')), sur = clamp(v('surprise')), slp = clamp(v('sleepy')), pleased = clamp(v('pleased')), nod = v('nod');
  const busy = clamp(Math.max(P.walkAmt * 0.6, P.tuck, P.sleep, P.hum * 0.5));
  const life = clamp(v('life')) * (1 - busy);
  // idle life: small glances, a blink now and then, slow breathing
  const g1 = glance(t, 4.2, 4, 0.9), g2 = glance(t + 1.7, 5.6, 8, 1.1);
  P.hturn += life * 0.16 * g1; P.ha += life * 0.035 * g2; P.hx += life * 2 * g1; P.edx += life * 0.25 * g2;
  const bl = event(t, 4.6, 0.36, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  P.eye *= 1 - clamp(v('blink'));
  // ---- the walk: a steady nod on every step (two steps a cycle), a little shell sway and bob
  if (P.walkAmt > 0) { const q = P.walk, k = P.walkAmt;
    P.ha += k * 0.035 * Math.sin(TAU * 2 * q + 0.9); P.hy += k * 3 * Math.sin(TAU * 2 * q + 0.3); P.hx += k * 2 * Math.sin(TAU * 2 * q);
    P.roll += k * 0.018 * Math.sin(TAU * q); P.bob -= k * 1.8 * Math.abs(Math.sin(TAU * q)); P.bx += k * 1.2 * Math.sin(TAU * q + 0.5); }
  // ---- humming: a little head bob in rhythm, eyes smiling, lips together
  if (P.hum > 0) { const k = P.hum, hq = P.walkAmt > 0.3 ? P.walk * 2 : t * (st.humRate ?? 1.6);
    P.ha += k * 0.07 * Math.sin(TAU * hq); P.hy -= k * 2.5 * Math.abs(Math.sin(TAU * hq)); P.hx += k * 2 * Math.sin(TAU * hq);
    P.cres = Math.max(P.cres, 0.75 * k); P.smile = lerp(P.smile, 0.95, k); P.cheek += 0.3 * k; }
  // ---- expressions (no brows, no lids: the eyes, the mouth and the head do it)
  if (P.happy > 0) { P.smile = lerp(P.smile, 1, P.happy); P.cheek += 0.35 * P.happy; P.ha += 0.04 * P.happy; }
  if (pleased > 0) { P.cres = Math.max(P.cres, 0.6 * pleased); P.smile = lerp(P.smile, 1, pleased); P.cheek += 0.3 * pleased; P.ha += 0.05 * pleased; }
  if (kind > 0) { P.cres = Math.max(P.cres, 0.5 * kind); P.smile = lerp(P.smile, 0.9, kind); P.ha -= 0.05 * kind; P.hy += 2 * kind; P.cheek += 0.3 * kind; }
  if (amused > 0) { P.amused = amused; P.cres = Math.max(P.cres, 0.35 * amused); P.smile = lerp(P.smile, 0.7, amused); P.ha += 0.05 * amused; P.edx -= 0.7 * amused; P.hturn += 0.1 * amused; }
  if (sur > 0) { P.big += sur; P.sur = sur; P.smile = lerp(P.smile, 0.15, sur); P.eye = lerp(P.eye, 1, sur); P.ha += 0.06 * sur; P.hy -= 4 * sur; }
  if (slp > 0) { P.eye *= 1 - 0.45 * slp; P.cres = Math.max(P.cres, 0.35 * slp); P.smile = lerp(P.smile, 0.5, slp); P.ha -= 0.08 * slp; P.hy += 10 * slp; }
  P.edx += 0.8 * P.look; P.hturn += 0.25 * P.look;
  if (P.ld > 0) { P.ha -= 0.2 * P.ld; P.hy += 8 * P.ld; P.edy += 0.9 * P.ld; }
  if (P.lu > 0) { P.ha += 0.22 * P.lu; P.hy -= 6 * P.lu; P.edy -= 0.8 * P.lu; }
  if (P.stretch > 0) { P.ha += 0.08 * P.stretch; }
  // ---- phases
  if (nod > 0 && nod < 1) { const u = nod; P.ha -= 0.2 * bell(u, 0, 0.45) + 0.12 * bell(u, 0.45, 0.9); P.hy += 7 * bell(u, 0, 0.45) + 4 * bell(u, 0.45, 0.9);
    P.cres = Math.max(P.cres, 0.6 * bell(u, 0, 1)); P.smile = lerp(P.smile, 1, bell(u, 0, 1)); }
  // ---- tucked away / asleep
  if (P.tuck > 0) { const k = ease(P.tuck); P.ha *= 1 - k; P.hturn *= 1 - k; P.stretch *= 1 - k; P.mouth *= 1 - k; }
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.6, k); P.big *= 1 - k; P.cres *= 1 - k; P.sur *= 1 - k; P.amused *= 1 - k; }
  P.br = Math.sin(t * TAU * lerp(0.2, 0.12, P.sleep)) * (1 + 1.2 * P.sleep);
  P.big = clamp(P.big, 0, 1.3);
  return P;
}

export function makeTortoise3(res = 2, seed = 3) {
  const o = O, { A, B, C, p } = o, sp = Math.sin(p), cp = Math.cos(p), by = -o.lift - B * sp;
  const zcut = (X) => { const f = -X / A; return o.front * Math.pow(clamp((f - 0.28) / 0.72), 1.5) + o.back * Math.pow(clamp((-f - 0.55) / 0.45), 2); };
  const azi = (X, Y) => Math.atan2(Y / B, -X / A);
  const scal = (X, Y) => { const u = (azi(X, Y) / TAU) * o.NM + 0.5, f = u - Math.floor(u); return 4.5 * (1 - Math.sqrt(Math.sin(Math.PI * f))); };
  const on = (xi, psi) => { const s = Math.sqrt(1 - xi * xi); return [xi * A, B * s * Math.cos(psi), C * s * Math.sin(psi)]; };
  const CENS = [...[-0.8, -0.41, 0, 0.41, 0.8].map((x) => on(x, Math.PI / 2)), ...[-0.62, -0.2, 0.22, 0.63].map((x) => on(x, 0.6)), ...[-0.62, -0.2, 0.22, 0.63].map((x) => on(x, Math.PI - 0.6))];
  const rgb = hexRGB, CEN = rgb(o.centre), RING = rgb(o.ring), SEAM = rgb(o.seam), RIM = rgb(o.rim), RIMR = rgb(o.rimRing), SH = rgb(o.shadow), LI = rgb(o.light),
    TINTS = o.tints.map(rgb), MOSS = rgb(o.moss), INSIDE = rgb('#2e2014');
  const LW = (() => { const v = [-0.55, 0.5, 0.72], d = Math.hypot(...v); return v.map((x) => x / d); })();
  // the camera: body (X along the shell, front = -X; Y to the near side; Z up), yaw th about Z -> screen (local units)
  const proj = (X, Y, Z, th = 0) => { const c = Math.cos(th), s = Math.sin(th); return [X * c + Y * s, -Z * cp + (-X * s + Y * c) * sp + by]; };
  const depth = (X, Y, th) => -X * Math.sin(th) + Y * Math.cos(th);

  // ---- the shell at yaw th: the design's per-pixel painting, on a ray cast into the yawed ellipsoid
  function bakeShell(th) {
    const c = Math.cos(th), s = Math.sin(th), ex = Math.sqrt((A * c) ** 2 + (B * s) ** 2), ey = Math.sqrt((A * s) ** 2 + (B * c) ** 2);
    const ryy = Math.sqrt((ey * sp) ** 2 + (C * cp) ** 2);
    const x0 = -ex - 12, x1 = ex + 12, y0 = by - ryy - 12, y1 = by + ey * sp + 14, W = Math.ceil((x1 - x0) * res), H = Math.ceil((y1 - y0) * res);
    const cv = canvas(W, H, false), g = cv.getContext('2d'), img = g.createImageData(W, H), D = img.data;
    const mk = canvas(W, H, false), mg = mk.getContext('2d'), mimg = mg.createImageData(W, H), M = mimg.data;
    const dX = -cp * s, dY = cp * c, dZ = sp, a2 = dX * dX / (A * A) + dY * dY / (B * B) + dZ * dZ / (C * C);
    const Lv = [LW[0] * c - LW[1] * s, LW[0] * s + LW[1] * c, LW[2]];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const sx = x0 + (i + 0.5) / res, sy = y0 + (j + 0.5) / res, syr = sy - by;
      const Yw0 = sp * syr, oX = sx * c - Yw0 * s, oY = sx * s + Yw0 * c, oZ = -cp * syr;
      const b2 = 2 * (oX * dX / (A * A) + oY * dY / (B * B) + oZ * dZ / (C * C)), c2 = oX * oX / (A * A) + oY * oY / (B * B) + oZ * oZ / (C * C) - 1, disc = b2 * b2 - 4 * a2 * c2;
      if (disc < 0) continue;
      const t1 = (-b2 + Math.sqrt(disc)) / (2 * a2), X = oX + t1 * dX, Y = oY + t1 * dY, Z = oZ + t1 * dZ, zc = zcut(X), zcs = zc + scal(X, Y);
      let col; const k = (j * W + i) * 4;
      const nz = fbm(sx * 0.035, sy * 0.035, seed), nz2 = fbm(sx * 0.11 + 7, sy * 0.11, seed + 9);
      if (Z < zcs) { // cut away at the front: we look into the shell (dark), above the far rim
        const t2 = (-b2 - Math.sqrt(disc)) / (2 * a2), X2 = oX + t2 * dX, Y2 = oY + t2 * dY, Z2 = oZ + t2 * dZ; if (Z2 < zcut(X2) + scal(X2, Y2)) continue;
        col = mixA(INSIDE, SH, 0.3 + 0.4 * clamp((Z2 - zcut(X2)) / 40));
      } else {
        M[k + 3] = 255;
        const hgt = Z - zc;
        let d, cell, base = CEN, ringC = RING, ringW = o.ringW;
        if (hgt < o.MH) {
          const u = (azi(X, Y) / TAU) * o.NM + 0.5, f = u - Math.floor(u); cell = 100 + ((Math.floor(u) % o.NM) + o.NM) % o.NM;
          d = Math.min(Z - zcs + 1.5, o.MH - hgt, Math.min(f, 1 - f) * TAU * (A + B) * 0.5 / o.NM); base = RIM; ringC = RIMR; ringW = o.ringW * 0.65;
        } else {
          const jx = 7 * (fbm(X * 0.02 + 5, Z * 0.02, seed + 2) - 0.5), jy = 7 * (fbm(Y * 0.02, Z * 0.02 + 3, seed + 3) - 0.5);
          const q = [X + jx, Y + jy, Z]; let b1 = 1e9, i1 = 0;
          for (let n = 0; n < CENS.length; n++) { const c3 = CENS[n], dd = (q[0] - c3[0]) ** 2 + (q[1] - c3[1]) ** 2 + (q[2] - c3[2]) ** 2; if (dd < b1) { b1 = dd; i1 = n; } }
          d = hgt - o.MH; const c1 = CENS[i1];
          for (let n = 0; n < CENS.length; n++) { if (n === i1) continue; const c3 = CENS[n], dl = Math.hypot(c3[0] - c1[0], c3[1] - c1[1], c3[2] - c1[2]);
            const dd = ((q[0] - c3[0]) ** 2 + (q[1] - c3[1]) ** 2 + (q[2] - c3[2]) ** 2 - b1) / (2 * dl); if (dd < d) d = dd; }
          cell = i1;
        }
        const tint = TINTS[Math.floor(h2(cell, 3, seed) * TINTS.length)], tk = 0.5 * h2(cell, 7, seed);
        base = mixA(base, tint, tk);
        const ring = Math.exp(-Math.max(0, d) / ringW), cen = sstep(ringW * 1.2, ringW * 3.5, d);
        col = mixA(base, ringC, 0.88 * ring ** 0.85);
        col = mixA(col, LI, 0.22 * cen);
        const gr = Math.exp(-(((d - ringW * 1.45) / 1.1) ** 2)) + 0.7 * Math.exp(-(((d - ringW * 2.5) / 1.1) ** 2));
        col = mixA(col, ringC, 0.3 * gr * (0.5 + 0.8 * nz2));
        const sw = 1.1 + 1.5 * fbm(X * 0.06, Z * 0.06 + Y * 0.03, seed + 4);
        col = mixA(col, SEAM, 0.92 * (1 - sstep(sw * 0.45, sw, d)));
        { const m = sstep(0.5, 0.72, fbm(X * 0.022 + 3, (Y + Z) * 0.025, seed + 11)) * clamp((Z / C - 0.35) * 2) * o.mossK;
          col = mixA(col, MOSS, m * (0.55 + 0.45 * ring) * (0.6 + 0.4 * nz2)); }
        let nx = X / (A * A), ny = Y / (B * B), nzv = Z / (C * C); const nl = Math.hypot(nx, ny, nzv); nx /= nl; ny /= nl; nzv /= nl;
        const lam = nx * Lv[0] + ny * Lv[1] + nzv * Lv[2];
        col = mixA(col, SH, clamp(0.55 * (1 - lam) - 0.08));
        col = mixA(col, LI, clamp((lam - 0.78) * 1.6) * 0.5);
        col = mixA(col, SH, 0.35 * (1 - sstep(0, 9, Z - zcs)));
      }
      const w = 0.93 + 0.14 * nz + 0.05 * (h2(i, j, seed) - 0.5);
      D[k] = clamp(col[0] * w, 0, 255); D[k + 1] = clamp(col[1] * w, 0, 255); D[k + 2] = clamp(col[2] * w, 0, 255); D[k + 3] = 255;
    }
    g.putImageData(img, 0, 0); mg.putImageData(mimg, 0, 0);
    const cx = 0, cy = by - ryy * 0.35, out = [];
    for (let a = 0; a < 360; a += 1.5) { const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180); let last = 0;
      for (let r = 0; r < ex + 30; r += 0.5) { const px = Math.floor((cx + ca * r - x0) * res), py = Math.floor((cy + sa * r - y0) * res);
        if (px < 0 || py < 0 || px >= W || py >= H) break; if (D[(py * W + px) * 4 + 3] > 0) last = r; }
      out.push([cx + ca * last, cy + sa * last]); }
    const fin = canvas(W, H, false), f = fin.getContext('2d'); f.filter = `blur(${0.55 * res}px)`; f.drawImage(cv, 0, 0); f.filter = 'none';
    f.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    f.save(); path(f, out); f.clip();
    blooms(f, out, [o.centre, o.ring, o.light, o.rim], { n: 14, size: 0.12, seed: seed + 20, alpha: 0.16 });
    f.restore();
    shadeEdge(f, out, { color: o.shadow, alpha: 0.4, width: 30, dx: -8, dy: -12 });
    shadeEdge(f, out, { color: o.shadow, alpha: 0.3, width: 6, dx: 0, dy: 0 });
    f.save(); path(f, out); f.clip(); hatch(f, out, { color: o.ring, count: 500, len: 6, width: 0.7, alpha: 0.22, seed: seed + 30, dir: (x, y) => Math.atan2(y - cy, x - cx) + Math.PI / 2, curve: 0.3 }); f.restore();
    f.setTransform(1, 0, 0, 1, 0, 0); granulate(f, W, H, 0.16, seed + 31);
    const mk2 = canvas(W, H, false), m2 = mk2.getContext('2d'); m2.filter = `blur(${0.4 * res}px)`; m2.drawImage(mk, 0, 0);
    return { spr: { c: fin, x0, y0, w: x1 - x0, h: y1 - y0 }, mask: { c: mk2, x0, y0, w: x1 - x0, h: y1 - y0 }, out };
  }
  const STEP = 3, SHELLS = new Map();
  const shellAt = (i) => { let s = SHELLS.get(i); if (!s) { s = bakeShell(i * STEP * Math.PI / 180); SHELLS.set(i, s); } return s; };
  shellAt(0);

  // ---- skin fields (legs, neck, head)
  const skinF = field(res, o.skin, seed * 10 + 1, mix(o.skinD, '#000000', 0.1), { count: 900, len: 4, ha: 0.22, dir: () => Math.PI * 0.5 + 0.4, R: 260 });
  const skinLF = field(res, o.skinL, seed * 10 + 5, o.skinD, { count: 300, len: 4, ha: 0.12, R: 200 });
  const headF = field(res, o.headC, seed * 10 + 21, mix(o.headC, '#000000', 0.35), { count: 500, len: 4, ha: 0.2, dir: () => 0.6, R: 120 });
  const jawF = field(res, o.jawC, seed * 10 + 25, mix(o.jawC, '#000000', 0.25), { count: 200, len: 4, ha: 0.14, R: 120 });

  // ---- where things sit (body 3D; at yaw 0 they project to exactly the design's screen positions)
  const rimY = (X, near = 1) => { const xi = X / A, zc = zcut(X), Y = near * B * Math.sqrt(Math.max(0, 1 - xi * xi - (zc / C) ** 2)); return proj(X, Y, zc)[1]; };
  const F_LAT = 50, KG = 9 / (2 * F_LAT);               // feet: half the track width, ground foreshortening (the design's -9 for far feet)
  const LEGS = {}; // name -> { X (footprint), Y, w, Lh (top above the foot at rest), dcx (the design's cx, for seeds) }
  for (const [nm, X, near, w] of [['foreFar', -A * 0.5, 0, 38], ['hindFar', A * 0.62, 0, 36], ['foreNear', -A * 0.46, 1, 50], ['hindNear', A * 0.5, 1, 48]]) {
    const top = rimY(X, near ? 0.75 : -0.2) - 16, bot = near ? 0 : -9, cx = X + (near ? 0 : 14);
    LEGS[nm] = { X: cx, Y: near ? F_LAT : -F_LAT, w, Lh: bot - top, dcx: cx, fore: nm.startsWith('fore') }; }
  const NECK0 = (() => { const X = -A * 0.9; return [X + 6, rimY(X, 0.2) - 10]; })();
  const N3 = [NECK0[0], 0, (by - NECK0[1]) / cp];            // the neck root, in the shell opening
  const H3 = [NECK0[0] - 66, 0, (by - NECK0[1] + 52) / cp];  // the head at rest
  const TUCK3 = [-A - 22, 0, (by + 78) / cp];                 // the head drawn back, chin down on the moss under the front rim
  const DAISY3 = [-A * 0.05, -B * 0.05, C * 0.985];
  const TAIL3 = [A * 0.98, B * 0.3, 0];

  // ================================================================ geometry from the pose
  function yawOf(turn) { const m = turn > 0.5, b = m ? 2 * (1 - turn) : 2 * turn; return { th: b * Math.PI / 2, b, mirror: m }; }
  function bodyXf(P) { // the shell's motion: settles onto the plastron when tucked, breathes, sways on the walk
    const tk = ease(P.tuck), drop = tk * 34, br = P.br * (1 - 0.6 * tk);
    return { drop, br, roll: P.roll, dy: drop + P.bob - 0.6 * br, dx: P.bx, sy: 1 + 0.006 * br, piv: [0, -30] };
  }
  const bodyPt = (bx, q) => { const r = rot([q[0] - bx.piv[0], (q[1] - bx.piv[1]) * bx.sy], bx.roll); return [r[0] + bx.piv[0] + bx.dx, r[1] + bx.piv[1] + bx.dy]; };
  function footOf(raw, nm, L, th) {
    // footprint X along the body, lift; walking: stance slides the foot back exactly as fast as the root moves forward
    let X = L.X, lift = 0, planted = true;
    const k = clamp(PAIR[nm] ? raw.walkAmt / 0.5 : (raw.walkAmt - 0.5) / 0.5);
    if (raw.walkAmt > 0) { const q = fr(raw.walk + WOFF[nm]); let wx, wl = 0, pl = true;
      if (q < WALK_D) wx = SL * (q - WALK_D / 2); else { const u = (q - WALK_D) / (1 - WALK_D); wx = SL * WALK_D / 2 - SL * WALK_D * easeInOut(u); wl = 11 * Math.sin(Math.PI * u) ** 0.8; pl = false; }
      if (k >= 0.999) { X += wx; lift = wl; planted = pl; }
      else if (k > 0.001) { X += wx * k; lift = wl * k + 9 * Math.sin(Math.PI * k) * clamp(Math.abs(wx) / 8); planted = false; } }
    const c = Math.cos(th), s = Math.sin(th);
    const yw = -X * s + L.Y * c, xs = X * c + L.Y * s;
    return { p: [xs, KG * (yw - F_LAT) - lift], hip: [L.X * c + L.Y * s, KG * (-L.X * s + L.Y * c - F_LAT)], yw, planted: planted && lift < 0.01 };
  }
  function build(raw, ph, lagv = [0, 0]) {
    const Y = yawOf(raw.turn), th = Y.th, c = Math.cos(th), s = Math.sin(th), bx = bodyXf(raw), tk = ease(raw.tuck);
    const P3 = (q) => bodyPt(bx, proj(q[0], q[1], q[2], th));
    // legs
    const legs = {};
    for (const nm in LEGS) { const L = LEGS[nm], f = footOf(raw, nm, L, th);
      f.p[1] -= tk * 22; f.p[0] = lerp(f.p[0], f.hip[0], 0.3 * tk);
      const top = bodyPt(bx, [f.hip[0], f.hip[1] - L.Lh - 34 * s]);
      legs[nm] = { ...f, top, L, far: clamp((F_LAT - f.yw) / (2 * F_LAT)) }; }
    // head (spring-lagged pose ph): side-view offsets lifted into 3D, then projected
    const hx = ph.hx - 34 * ph.stretch, hy = ph.hy - 18 * ph.stretch;
    let H3p = [H3[0] + hx, 0, H3[2] - hy / cp];
    const htk = ease(ph.tuck); H3p = [lerp(H3p[0], TUCK3[0], htk), 0, lerp(H3p[2], TUCK3[2], htk)];
    const H = P3(H3p), N = P3(N3);
    if (htk > 0) { const Hs = bodyPt(bx, proj(H3p[0], 0, H3p[2], 0)); H[1] = lerp(H[1], Hs[1] + KG * (-H3p[0] * s), htk); } // tucked: the chin rests on the ground
    const u = clamp(1 - Y.b + 0.35 * ph.hturn, -1, 1);
    const hrot = (ph.ha) * sgn(u) * Math.max(Math.abs(u), 0) + bx.roll;
    H[1] += -ph.ha * 26 * (1 - Math.abs(u));               // a nod seen from the front: the head dips
    H[0] += -MX * HS * (1 - Math.abs(u)) * sgn(u);           // the face centred over the body in the front view
    const fwd = [c, -s * sp];                                // the body's +X direction on screen
    return { raw, ph, Y, th, c, s, bx, legs, head: { H, N, u, rot: hrot - 0.07 * htk * ph.sleep, sc: HS * (1 - 0.12 * htk), fwd }, daisy: P3(DAISY3), tail: P3(TAIL3), lag: lagv, P3 };
  }
  function lagOf(poseFn, t, since, cache) { // the lag of the shell top behind its own motion (underdamped): bends the daisy
    const get = (tt) => { tt = Math.max(since, Math.round(tt * 960) / 960); let s = cache.get('L' + tt); if (!s) { const P = solve(poseFn(tt)); P.t = tt; const Y = yawOf(P.turn);
      s = bodyPt(bodyXf(P), proj(DAISY3[0], DAISY3[1], DAISY3[2], Y.th)); cache.set('L' + tt, s); } return s; };
    const now = get(t); let x = 0, y = 0; for (const [tau, w] of K.lag) { const q = get(t - tau); x += w * q[0]; y += w * q[1]; }
    return [x - now[0], y - now[1]];
  }
  function rigFromState(st) { const P = solve(st); return build(P, P); }
  function rigAt(poseFn, t, o2 = {}) {
    const since = o2.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = solve(cur), ph = solve({ ...cur, ...filtered(poseFn, t, K.head, since, cache), t }, LAG.head);
    ph.tuck = Math.max(0, ph.tuck); return build(raw, ph, lagOf(poseFn, t, since, cache));
  }

  // ================================================================ painting
  // a leg: the design's column (an elephant foot, scale pads, ivory toenails), drawn at the foot (0, 0) with height h;
  // fv 0..1 how much the foot faces sideways (1, toes to the left) or the camera (0); far 0..1 shade
  function legShape(hw, h, fv) {
    const S = (a, b) => lerp(b, a, fv);
    return smooth([[-hw * S(0.92, 0.94), -h], [-hw * S(0.98, 1.0), -h * 0.45], [-hw * S(1.16, 1.1), -12], [-hw * S(1.1, 1.06), -2], [-hw * S(0.3, 0), 1.5],
      [hw * S(0.7, 0.9), 0.5], [hw * S(1.08, 1.1), -5], [hw * S(1.02, 1.0), -h * 0.5], [hw * S(0.96, 0.94), -h]], true, 6);
  }
  function legDraw(g, Lg, fv) {
    const L = Lg.L, far = Lg.far, w = L.w, hw = w / 2, foot = Lg.p, top = Lg.top, h = Math.max(8, foot[1] - top[1]);
    const cxs = L.dcx; // seeds as the design's
    g.save(); g.translate(foot[0], foot[1]); g.transform(1, 0, (top[0] - foot[0]) / -h, 1, 0, 0);
    const sh = legShape(hw, h, fv), sft = (1 - fv) * hw * 0.42;
    fillWith(g, sh, skinF, 0, 0);
    g.save(); path(g, sh); g.clip();
    const r = rng(seed + Math.round(cxs));
    for (let row = 0; row < 3; row++) { const yy = -L.Lh + 16 + row * 17; // the pads keep their place above the foot
      for (let k = 0; k < 3 - (row > 1 ? 1 : 0); k++) { const x = -hw * 0.62 + k * 17 + (row % 2) * 8 + r.range(-2, 2) + sft, q = r.range(0.85, 1.15) * (1 - row * 0.12);
        const sc = smooth([[x - 9 * q, yy + 1], [x - 5 * q, yy - 7 * q], [x + 6 * q, yy - 7.5 * q], [x + 9.5 * q, yy], [x + 5 * q, yy + 7 * q], [x - 5 * q, yy + 6.5 * q]], true, 3);
        g.fillStyle = rgba(o.skinL, 0.45); path(g, sc); g.fill(); pool(g, x - 2, yy - 2, 6, 4, '#fff6e0', 0.35);
        g.strokeStyle = rgba(o.skinD, 0.4); g.lineWidth = 1.1; path(g, sc); g.stroke(); } }
    for (let k = 0; k < 2; k++) pen(g, [[-hw * 0.8, -20 - k * 8], [0, -23 - k * 8], [hw * 0.7, -20 - k * 8]], { w: 1.2, a: 0.3, seed: seed + 3 + k, f: 1 });
    g.restore();
    form(g, sh, { shadow: o.shadow, sa: lerp(0.36, 0.5, far), sw: 18, light: far > 0.5 ? 0 : 0.25 * (1 - far) });
    if (far > 0.01) { g.save(); path(g, sh); g.clip(); g.fillStyle = rgba(o.shadow, 0.3 * far); g.fillRect(-w, -h - 10, 2 * w, h + 20); g.restore(); }
    for (let k = 0; k < 3; k++) { const x = -hw * 0.95 + k * hw * 0.48 + sft * 1.1, y = -3.5 + k * 0.4;
      const nl = smooth([[x - 5, y - 4], [x + 1, y - 5.5], [x + 5, y - 2], [x + 3, y + 3], [x - 4, y + 3]], true, 3);
      g.fillStyle = mix('#efe6cc', '#cfc2a0', far); path(g, nl); g.fill(); pen(g, nl, { closed: true, w: 1.1, a: 0.6, seed: seed + k }); }
    pen(g, sh.slice(0, Math.floor(sh.length * 0.98)), { w: 2.2, a: lerp(0.78, 0.6, far), seed: seed + 31 + Math.round(cxs), f: 2 });
    g.restore();
  }
  function tailDraw(g, R) {
    const q = R.tail, X = q[0], y = q[1] + 2;
    const T = (dx, dy) => [X + dx * R.c, y + dy - dx * R.s * sp * 0.5];
    const tl = smooth([T(-14, -12), T(18, 4), T(22, 9), T(-6, 10)], true, 4);
    fillWith(g, tl, skinF); form(g, tl, { shadow: o.shadow, light: 0 }); pen(g, tl, { closed: true, w: 1.8, a: 0.7 });
  }
  function plastronDraw(g, R) {
    const pts = [];
    if (R.th < 1e-3) { // at rest: the design's own band
      for (const q of [[-A * 0.8, rimY(-A * 0.8) - 10], [0, rimY(0) - 6], [A * 0.8, rimY(A * 0.8) - 10], [A * 0.7, rimY(A * 0.7) + 8], [0, rimY(0) + 10], [-A * 0.7, rimY(-A * 0.7) + 8]]) pts.push(bodyPt(R.bx, q));
    } else for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, X = A * 0.8 * Math.cos(a), Yb = B * 0.92 * Math.sin(a); const q = proj(X, Yb, zcut(X) * 0.6, R.th); pts.push(bodyPt(R.bx, [q[0], q[1] + 9])); }
    const pl = smooth(pts, true, 5);
    wash(g, pl, { color: mix(o.rimRing, '#000000', 0.25), opacity: 0.95, under: PAPER, seed: seed + 5 });
  }
  function shellDraw(g, R) {
    const deg = R.th * 180 / Math.PI, i0 = Math.floor(deg / STEP), fz = deg / STEP - i0, S0 = shellAt(i0), S1 = fz > 0.02 ? shellAt(i0 + 1) : null;
    const front = 0.5 * sstep(80, 90, deg);
    g.save(); g.translate(R.bx.dx, R.bx.dy); g.translate(R.bx.piv[0], R.bx.piv[1]); g.rotate(R.bx.roll); g.scale(1, R.bx.sy); g.translate(-R.bx.piv[0], -R.bx.piv[1]);
    drawSprite(g, S0.spr); if (S1) drawSprite(g, S1.spr, fz);
    if (front > 0.001) { g.save(); g.scale(-1, 1); drawSprite(g, S0.spr, front); if (S1) drawSprite(g, S1.spr, front * fz); g.restore(); }
    const out = S1 ? S0.out.map((q, k) => L2(q, S1.out[k], fz)) : S0.out;
    pen(g, out, { closed: true, w: 2.8, a: 0.82, seed: seed + 9, f: 4 });
    g.restore();
    return fz > 0.5 && S1 ? S1 : S0;
  }
  // draw `fn` into a layer, cut away where the shell's outer surface is (weight k), lay it down
  let LAYER = null;
  function behindShell(g, R, Sh, k, fn) {
    if (k < 0.002) { fn(g); return; }
    const cv = g.canvas; if (!LAYER) LAYER = document.createElement('canvas');
    if (LAYER.width !== cv.width || LAYER.height !== cv.height) { LAYER.width = cv.width; LAYER.height = cv.height; }
    const l = LAYER.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, cv.width, cv.height);
    l.setTransform(g.getTransform()); l.globalAlpha = 1; l.save(); fn(l); l.restore();
    l.globalCompositeOperation = 'destination-out'; l.globalAlpha = k;
    l.translate(R.bx.dx, R.bx.dy); l.translate(R.bx.piv[0], R.bx.piv[1]); l.rotate(R.bx.roll); l.scale(1, R.bx.sy); l.translate(-R.bx.piv[0], -R.bx.piv[1]);
    drawSprite(l, Sh.mask);
    if (R.th * 180 / Math.PI > 80) { l.scale(-1, 1); drawSprite(l, Sh.mask); }
    l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.setTransform(1, 0, 0, 1, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(LAYER, 0, 0); g.restore();
  }
  function neckDraw(g, R) {
    const { H, N, fwd, u } = R.head, base = N, au = Math.abs(u);
    const off = (q, d, dy) => [q[0] + fwd[0] * d * sgn(u || 1), q[1] + fwd[1] * d + dy];
    const pts = [off(base, 30, 10), L2(base, H, 0.3), L2(base, H, 0.65), off(H, 20 * au, 10)];
    const nw = 1 - 0.25 * ease(R.ph.tuck), ls = limb(pts, [80 * nw, 72 * nw, 66 * nw, 66 * nw]);
    fillWith(g, ls.shape, headF, 0, 0); g.save(); path(g, ls.shape); g.clip(); g.globalAlpha = 0.5; drawSprite(g, skinF); g.restore();
    g.save(); path(g, ls.shape); g.clip();
    g.save(); path(g, ls.left.concat(ls.left.map(([x, y]) => [x, y + 60]).reverse())); g.clip(); drawSprite(g, skinLF, au ** 2); g.restore();
    if (au < 1) { g.globalAlpha *= 1 - au ** 2; drawSprite(g, skinLF, 0.35); }
    g.restore();
    form(g, ls.shape, { shadow: o.shadow, sa: 0.3, sw: 16, light: 0.2 });
    const r = rng(seed + 50);
    for (let k = 0; k < 5; k++) { const uu = 0.18 + k * 0.15, c = ls.line[Math.floor(uu * (ls.line.length - 1))], c2 = ls.line[Math.min(ls.line.length - 1, Math.floor(uu * (ls.line.length - 1)) + 2)];
      const dx = c2[0] - c[0], dy = c2[1] - c[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = 24;
      pen(g, [[c[0] - nx * w, c[1] - ny * w], [c[0] + dx / d * 4, c[1] + dy / d * 4 + 2], [c[0] + nx * w * 0.8, c[1] + ny * w * 0.8]], { w: 1.4, a: 0.42, seed: seed + 60 + k, f: 1, ph: -1.2 }); }
    g.fillStyle = rgba(o.skinD, 0.45); for (let k = 0; k < 26; k++) { const q = ls.line[Math.floor(r() * ls.line.length)]; g.beginPath(); g.arc(q[0] + r.range(-18, 18), q[1] + r.range(-20, 6), r.range(1, 2), 0, TAU); g.fill(); }
    pen(g, ls.right, { w: 2.2, a: 0.75, seed: seed + 70, f: 1.5 }); pen(g, ls.left, { w: 2, a: 0.7, seed: seed + 71, f: 1.5 });
  }
  // the mouth line as a curve over s in -1..1 (far corner .. near corner); in the 3/4 view the far half hides behind the snout
  function mouthCurve(P, a) {
    const hap = P.happy, sur = P.sur, sm = clamp(0.5 + 0.5 * (P.smile - 0.55) / 0.45 + 0.5 * hap - 0.5 * sur), am = P.amused;
    const cx = -8 + 4 * hap, cyy = 11 - 7 * sm;
    const D = [[-68, 11], [-54, 16 + 2 * sm], [-36, 18 + 2.5 * sm], [-20, 16 + sm], [cx, cyy]];
    const d34 = (s) => { if (s <= 0) return [-68 - 0.5 * s, 11 + 0.5 * s]; const x = s * 4, i = Math.min(3, Math.floor(x)); return L2(D[i], D[i + 1], x - i); };
    const fr0 = (s) => { const wdt = 28 + 4 * hap; return [MX + wdt * s, 17 + 2.5 * sm - (2 + 9 * sm) * s * s]; };
    const pts = [], ss = [], N = 17, squeeze = 1 - 0.55 * sur;
    for (let i = 0; i < N; i++) { const s0 = -1 + 2 * i / (N - 1), s = s0 * squeeze; let q = L2(fr0(s), d34(s), a);
      if (am > 0) q = [q[0], q[1] - 6 * am * Math.max(0, s) ** 2 + 1.5 * am * Math.max(0, -s) ** 2 * (1 - a)];
      if (!pts.length || Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]) > 0.6) { pts.push(q); ss.push(s0); } }
    const dropW = (s) => lerp(Math.cos(Math.PI * s / 2) ** 1.2, s <= 0 ? 0.15 : Math.sin(Math.PI * clamp(s / 0.88)) ** 0.7, a);
    return { pts, ss, sm, cx, cyy, dropW, squeeze };
  }
  function headDraw(g, R) {
    const P = R.ph, u = R.head.u, a = clamp(Math.abs(u)), mirror = u < 0;
    if (mirror) { g.translate(2 * MX, 0); g.scale(-1, 1); }
    const hap = P.happy, sur = P.sur, m = P.mouth;
    const SK = smooth(unpolar(SK_F.map((r, i) => lerp(r, SK_D[i], a)), HC), true, 1);
    const MC = mouthCurve(P, a), lip = MC.pts, nC = lip[lip.length - 1], fC = lip[0];
    fillWith(g, SK, headF, 0, 0);
    g.save(); path(g, SK); g.clip();
    // the pale lower jaw and throat under the mouth line
    { const J = (q, d) => [q[0] + d[0], q[1] + d[1]], LJ = (d34, dfr) => L2(dfr, d34, a);
      const jaw = lip.concat([J(nC, [10, 2]), J(nC, LJ([38, 6.5], [26, 8])), J(nC, LJ([68, 22.5], [46, 26])), J(nC, [70, 90]), J(fC, [-70, 90]), J(fC, LJ([-22, 1], [-46, 26])), J(fC, LJ([-22, 1], [-26, 8]))]);
      g.save(); path(g, smooth(jaw, true, 3)); g.clip(); drawSprite(g, jawF); g.restore(); }
    // the pale horn of the snout
    g.save(); path(g, smooth(SNOUT_D.map((q, i) => L2(SNOUT_F[i], q, a)), true, 4)); g.clip(); const sn = fp('snout', a); pool(g, sn[0], sn[1], lerp(26, 22, a), lerp(18, 20, a), o.jawC, 0.55); g.restore();
    const bw = fp('brow', a); pool(g, bw[0], bw[1], 50, 22, '#fff4dc', 0.45);
    PLATES.forEach((pl0, i) => { const d = L2([PL_F[i][0] - PL_C[i][0], PL_F[i][1] - PL_C[i][1]], [0, 0], a), sc = smooth(pl0.map((q) => [q[0] + d[0], q[1] + d[1]]), true, 3), b = bbox(sc);
      g.fillStyle = rgba(mix(o.headC, '#000000', 0.15), 0.35); path(g, sc); g.fill(); pool(g, b.x0 + b.w * 0.45, b.y0 + b.h * 0.45, b.w * 0.4, b.h * 0.35, o.skinL, 0.55);
      g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1.2; path(g, sc); g.stroke(); });
    const ck = 0.6 + 0.15 * hap + 0.25 * P.cheek, cN = fp('cheekN', a), cF = fp('cheekF', a);
    pool(g, cN[0], cN[1], 15 * (1 + 0.2 * hap), 9, o.blush, ck);
    if (a < 0.98) pool(g, cF[0], cF[1], 15 * (1 + 0.2 * hap), 9, o.blush, ck * (1 - a));
    g.restore();
    shadeEdge(g, SK, { color: o.shadow, alpha: 0.36, width: 22, dx: -8, dy: -10 });
    shadeEdge(g, SK, { color: o.shadow, alpha: 0.22, width: 5, dx: 0, dy: 0 });
    if (a > 0.3) pen(g, [[-60, -20], [-56, -8], [-58, 6]].map((q) => L2([q[0] + 14, q[1]], q, a)), { w: 1.3, a: 0.32 * sstep(0.3, 1, a), seed: 46, f: 1 });
    // the mouth: one piece. Closed: a long soft line, curling up at the corner. Open: the lower lip drops, a pink tongue
    const k = Math.max(m, sur * 0.45);
    if (k > 0.03) {
      const low = lip.map((q, i) => { const s0 = MC.ss[i]; return [q[0], q[1] + (3 * clamp(k * 8) + 14 * k) * MC.dropW(s0) + (sur > m ? 3 * sur * MC.dropW(s0) : 0)]; });
      const mo = smooth(lip.concat(low.slice().reverse()), true, 4), mb = bbox(low);
      g.fillStyle = '#5c2622'; path(g, mo); g.fill();
      g.save(); path(g, mo); g.clip(); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(mb.x0 + mb.w * lerp(0.5, 0.45, a), mb.y1 + 1, Math.max(6, mb.w * 0.3), 6 + 4 * k, 0, 0, TAU); g.fill(); g.restore();
      pen(g, mo, { closed: true, w: 1.8, a: 0.75, seed: 41 });
    } else pen(g, lip, { w: 2.3, a: 0.85, seed: 42, weight: (t) => 0.5 + 0.6 * Math.sin(Math.PI * t) });
    // the jaw line and the smile crease at the near corner (and the far one, as he faces us)
    const corner = (q, side, al) => { if (al < 0.02) return; const S = (dx, dy) => [q[0] + side * dx, q[1] + dy];
      pen(g, [S(2, 4), S(9, 12), S(12, 24)], { w: 1.5, a: 0.4 * al, seed: 43 }); pen(g, [S(4, -6), S(9, -1)], { w: 1.2, a: 0.35 * al, seed: 47 }); };
    corner(nC, 1, 1); corner(fC, -1, 1 - a);
    g.fillStyle = rgba(INK, 0.7); for (const q of [fp('nosF', a), fp('nosN', a)]) { g.beginPath(); g.ellipse(q[0], q[1], 1.8, 1.3, -0.3 * a, 0, TAU); g.fill(); }
    // the eyes: the same small button, the same size, on both sides, in every view
    const E = { open: P.eye, big: P.big, happy: hap, cres: P.cres, dx: 2.2 * clamp(-P.edx, -1, 1) * (mirror ? -1 : 1), dy: 2.2 * clamp(P.edy, -1, 1) };
    for (const [key, al] of [['eyeF', 1 - a], ['eyeN', 1]]) { const q = fp(key, a); g.save(); g.translate(q[0], q[1]); eyeDraw(g, 7.5, E); g.restore();
      if (hap < 0.5 && P.cres < 0.5) pen(g, [[q[0] - 25, q[1] + 21], [q[0] - 11, q[1] + 24], [q[0] + 1, q[1] + 20]], { w: 1.2, a: 0.3 * al, seed: 44, f: 1 }); }
    pen(g, SK, { closed: true, w: 2.5, a: 0.8, seed: 45, f: 2 });
  }
  function daisyDraw(g, R, t) {
    const q = R.daisy, X = q[0], top = q[1], P = R.raw;
    const sway = 0.05 * Math.sin(t * TAU * 0.33) + 0.025 * Math.sin(t * TAU * 0.71 + 1) + clamp(-R.lag[0] * 0.03 + R.lag[1] * 0.01, -0.5, 0.5) + 0.06 * P.walkAmt * Math.sin(TAU * (P.walk - 0.15));
    g.save(); g.translate(X + 6, top + 4); g.rotate(sway); g.translate(-(X + 6), -(top + 4));
    pen(g, [[X + 6, top + 4], [X + 4, top - 10], [X - 2, top - 26]], { w: 2.4, a: 0.7, f: 1 });
    g.fillStyle = '#7c9a46'; g.beginPath(); g.ellipse(X + 10, top - 10, 9, 4, -0.5, 0, TAU); g.fill();
    for (let k = 0; k < 9; k++) { const an = k / 9 * TAU; g.save(); g.translate(X - 2, top - 30); g.rotate(an); g.fillStyle = '#fbf6ea'; g.beginPath(); g.ellipse(9, 0, 8, 3.6, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 0.9; g.stroke(); g.restore(); }
    pool(g, X - 2, top - 30, 7, 7, '#e8b030', 1); g.fillStyle = '#e8b030'; g.beginPath(); g.arc(X - 2, top - 30, 4.5, 0, TAU); g.fill();
    g.restore();
  }
  function paint(g, R) {
    const t = R.raw.t, tk = ease(R.raw.tuck);
    g.save(); g.scale(o.k, o.k);
    if (R.Y.mirror) g.scale(-1, 1);
    const fv = Math.cos(R.th);
    const order = Object.keys(R.legs).sort((a, b) => R.legs[a].yw - R.legs[b].yw);
    const legAlpha = 1 - 0.95 * sstep(0.75, 1, tk);
    const legsWhere = (pred) => { for (const nm of order) if (pred(R.legs[nm])) { g.save(); g.globalAlpha *= legAlpha; legDraw(g, R.legs[nm], fv); g.restore(); } };
    legsWhere((L) => L.yw < 0);
    tailDraw(g, R);
    plastronDraw(g, R);
    legsWhere((L) => L.yw >= 0);
    const Sh = shellDraw(g, R);
    daisyDraw(g, R, t);
    behindShell(g, R, Sh, 1, (l) => neckDraw(l, R));
    const hd = (l) => { const h = R.head; l.save(); l.translate(h.H[0], h.H[1]); l.rotate(h.rot); l.scale(h.sc, h.sc); headDraw(l, R); l.restore(); };
    behindShell(g, R, Sh, sstep(0.05, 0.4, ease(R.ph.tuck)), hd);
    g.restore();
  }

  // ================================================================ API
  const toCaller = (q, o2 = {}, R) => { let x = q[0] * O.k * (R && R.Y.mirror ? -1 : 1), y = q[1] * O.k;
    if (o2.x === undefined && o2.y === undefined && o2.scale === undefined && o2.face === undefined) return { x, y };
    const f = o2.face ?? 1, k = o2.scale ?? 1; return { x: (o2.x ?? 0) + f * k * x, y: (o2.y ?? 0) + k * y }; };
  const headPt = (R, l) => { const h = R.head, mirror = h.u < 0; let q = [l[0], l[1]]; if (mirror) q = [2 * MX - q[0], q[1]]; q = rot([q[0] * h.sc, q[1] * h.sc], h.rot); return [h.H[0] + q[0], h.H[1] + q[1]]; };
  const aOf = (R) => clamp(Math.abs(R.head.u));
  const LEGN = ['hindFar', 'foreFar', 'hindNear', 'foreNear'];
  return {
    WALK_STRIDE,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawAt(g, poseFn, t, o2 = {}) { paint(g, rigAt(poseFn, t, o2)); },
    feet(st = {}, o2) { const R = rigFromState(st); return LEGN.map((n) => ({ ...toCaller(R.legs[n].p, o2, R), planted: R.legs[n].planted })); },
    feetAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return LEGN.map((n) => ({ ...toCaller(R.legs[n].p, o2, R), planted: R.legs[n].planted })); },
    headAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R, HC), o2, R); },
    noseAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2), a = aOf(R); return toCaller(headPt(R, L2([MX, -14], [-72, -6], a)), o2, R); },
    mouthAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2), a = aOf(R); return toCaller(headPt(R, L2([MX, 17], [-40, 18], a)), o2, R); },
    eyeAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R, fp('eyeN', aOf(R))), o2, R); },
    daisyAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller([R.daisy[0] - 2, R.daisy[1] - 30], o2, R); },
    shellTopAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.daisy, o2, R); },
    shadow(g, st = {}) { const Y = yawOf(clamp(st.turn || 0)), w = (A * Math.cos(Y.th) + B * 1.05 * Math.sin(Y.th)) * O.k, tk = ease(clamp(st.tuck || 0));
      pool(g, -20 * Math.cos(Y.th) * (Y.mirror ? -1 : 1), 2, w * 1.4, 22, '#5a4630', 0.38 + 0.08 * tk); pool(g, -20 * Math.cos(Y.th) * (Y.mirror ? -1 : 1), 0, w * 1.0, 10, '#4a3622', 0.3 + 0.1 * tk); },
    height: -(by - Math.sqrt((B * sp) ** 2 + (C * cp) ** 2)) * O.k,
  };
}
