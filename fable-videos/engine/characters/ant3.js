// ant3: the busy, kind little Ant of "The Ant and the Grasshopper", in the approved DESIGN B "Cocoa Bean"
// (fables/_ag/design.js, ANT.B: its shape, chubby body, short legs, big round head, cream heart-shaped face patch and red
// polka-dot headscarf knotted at the back) RECOLOURED in option A's cinnamon red ("Little Russet"). The scarf is a
// deeper, cooler red than the body with cream dots and its own ink line, so it reads against the cinnamon; the cream face
// keeps the dark button eyes in contrast. Same picture book as fox3 / hare3 / tortoise3: small solid button eyes (both
// the same size, always, one highlight, no lids, lashes or brows), rosy cheeks, a one-piece mouth (no teeth, no
// mandibles), elbowed antennae with soft round tips, two arms with soft round hands, two short chunky legs with boots.
//
// Engineering ("3" standard, hare3 / tortoise3 conventions):
//  - ONE body outline: thorax, waist and gaster are the union of three ellipses taken as one polar ring round the waist,
//    re-built every frame from 3D anchors, so the body has one continuous ink line in every view and posture (no
//    seams); when the thorax overlaps the gaster (front / back views) a soft inner line shows which is in front.
//  - the body turns in 3D: side axis X (back = +), up/down Y, lateral Z (near side = +). `turn` swings the whole ant
//    through the FRONT view (0.5) to the other side (1); `spin` (cycles) turns her right round (through the back view).
//  - the head is the design's head on a sphere: every face feature (eyes, mouth, cream heart patch, cheeks, scarf edge
//    and dots, antenna roots, the knot) is a point on it, projected with the head yaw; pitch slides them over the sphere.
//  - legs: hip -> knee -> foot (2-bone IK), a distance-driven march (feet planted in the world: no sliding), a little lifted
//    step home when a gait eases in or out; in-place stepping for the dance and the spin.
//  - arms: shoulder -> elbow -> soft round hand (2-bone IK) to targets blended from the action weights.
//  - springs (rig3): drawAt(..., { since }) sees the head through a damped spring (it settles after a stop or a bob), and
//    the antennae (elbow and tip) and the scarf-knot tails are bent by the underdamped lag of the head: they bob and lag
//    on every step and overshoot a little when she stops.
//  - props drawn by the rig: the fat golden seed (carry), a little wooden bowl of soup (bowl).
//
// FACING: drawn facing LEFT (like the design), feet on the ground at y = 0. Standing: head top ~217 up, antenna tips
// ~250, length (head to gaster) ~200. Caller units = the design's; at the true story ratio (about a third of the
// grasshopper) draw her at ~0.58x the design-gate grasshopper's scale. Mirror with scale(-1, 1) to face right, or use
// turn: 1. Marching moves the root LEFT.
//
//   const ant = makeAnt3(res, seed, { sibling, scale, look })   look: another ant on this rig (colours + hat, see makeAnt3);
//        sibling: a generic little brother / sister (no headscarf,
//        smaller (scale default 0.78), the body colour / face cream varied by seed). scale: overall size (default 1).
//   ant.draw(g, st) / ant.drawAt(g, poseFn, t, { since })     follow-through on head, antennae, scarf tails
//   STRIDE (ant.STRIDE for a scaled ant)   walk (cycles) = distance / STRIDE; move the root LEFT by exactly that distance
//   walkRest(p)                     the next phase >= p where both feet are planted (stop the distance there, then ease
//                                   walkAmt 1 -> 0 over ~0.4 s: each foot takes a small lifted step home)
//   ant.feetAt(poseFn, t, o)        -> [far, near] {x, y, planted}
//   ant.headAt / eyeAt / mouthAt / noseAt / handAt / handsAt / seedAt(poseFn, t, o) -> {x, y}  (handsAt -> [far, near];
//        seedAt: the seed centre (with r) while carrying; noseAt: the front of the face)
//        o = { x, y, scale, face, since }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//   ant.shadow(g, st)               soft ground shadow (draw first)
//   ant.height, ant.STRIDE, ant.scale
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once)
//   t, life 0..1 (idle: breathing, blinks, glances, antenna twitches), eye 0..1 (default 0.95), blink 0..1, noBlink
//   mouth 0..1      talk / lip-sync: the one-piece mouth opens (a D-shaped open smile, a pink tongue)
//   smile -0.4..1   (default 0.55; < 0 a small worried frown)
//   expressions (weights): happy (closed smiling crescents), laugh (eyes shut, mouth wide, shaking, hands on her tummy;
//                   giggle = a small laugh), surprise (round eyes, a little 'o', antennae up), worry (concerned: big
//                   eyes, small frown, antennae drooping back), shy (crescent eyes looking down and aside, head dipped
//                   and tilted, a small smile, pink cheeks, hands clasped, a little sway), sleepy (heavy half-open eyes,
//                   drooping antennae), puff (out of breath: leaning on her knees, panting), kind (soft crescent eyes,
//                   warm smile)
//   look -1..1 (eyes toward her nose + / back -), lookUp 0..1 (up at the grasshopper), lookDown 0..1
//   headTilt rad (+ nose up), headRoll rad (sideways tilt), headTurn -1..1 (head yaw only: + more profile, - toward us),
//   headX / headY (local units)
//   turn 0..1       the whole ant turns: 0 facing left (the design), 0.5 the FRONT view, 1 facing right
//   spin (turns)    she twirls right round (1 = one full turn, through the back view); spinAmt 0..1 steps her feet
//   lean rad        extra forward lean of the body
//   GAITS: walk (cycles) + walkAmt 0..1: the busy march ("hup, hup, hup!": knees up, a bounce on every step, arms
//          swinging); march 0..1 (default 1) = how bouncy; dance (cycles) + danceAmt 0..1: stepping in place, bobbing,
//          arms up waving in turn
//   ARMS (weights): carry (both arms up holding the fat golden seed overhead, knees a little bent; seedR (default 96)
//          sets its size, noSeed hides it), wave (near arm waving high; waveRate Hz), call (hands cupped round her
//          mouth, calling up), point (near arm pointing forward and up), welcome (arms flung wide), reach (both arms
//          forward: tucking a blanket / handing a bowl; reachY -1..1 lower / higher), bowl 0..1 (draw the soup bowl in
//          her hands), open (near arm forward at handle height: opening the door), relax (arms down by her sides
//          instead of the design's cheery pose)
//   POSTURES: sit 0..1 (sitting on the ground, legs out), heap 0..1 (the giggling heap: tipped back, legs in the air,
//             arms flopped), curl 0..1 (asleep like a little person: snuggled on her side, head on a tiny cushion (drawn
//             by the rig), a hand under her cheek, knees gently bent), sleep 0..1 (eyes closed,
//             a slow deep breath; use with curl for the goodnight scene)
//   PHASES: tumble (~1.2 s: a dizzy wobble and a plop down into the heap; then hold heap: 1), nod (~0.8 s), hop (~0.5 s:
//           a little happy bounce on the spot)
//   (added for Pip in The Dove and the Ant; all default 0, so every older ant renders exactly as before)
//   leanOver 0..1  lean out over an edge (a pebble) further and further, peering down, arms forward for balance, a teeter
//   swim 0..1      bobbing in the water: gentle paddling legs, arms flailing up in turn, a little 'o' of alarm, big worried
//                  eyes, rocking (the stager moves the root along the water and bobs it; draw the water over her legs)
//   scramble 0..1  climbing aboard (a floating leaf): leaning in, hands reaching down in turn, a knee coming up
//   shake 0..1     shaking herself dry: a quick wiggle, eyes squeezed shut, antennae flapping, arms out, droplets flying
//   run 0..1       with walk/walkAmt: a quicker, keener march (lean, higher knees, pumping arms, antennae streaming)
//   pinch 0..1     a two-handed pinch at her feet (on the fox's toe): leaning down, both hands together, squeezing
//                  (pinchRate Hz, default 2.5), determined
//   PIP (export): Pip's look (design B "Hazelnut"): makeAnt3(res, seed, { look: PIP });  drawAntBed(g, part, x, y, s):
//                  her little walnut-shell bed ('back' before her, 'front' (the petal quilt) after; sleep with curl: 1,
//                  sleep: 1 at the same root)
import { pool, smooth, bbox, sprite, drawSprite, shadeEdge, rgba, mix, clamp, lerp, ease,
  penLine, looseWash, blooms, soften, path, ellipse } from '../watercolor.js';
import { INK } from './kit.js';
import { TAU, fr, bell, key, glance, event, kernel, makeFilter, ik2, rot, hash } from './rig3.js';

// the design's proportions (ANT.B) in option A's cinnamon (ANT.A); the scarf a deeper, cooler red
const COL = { body: '#b4532f', light: '#e9a070', shadow: '#5a2312', face: '#f4e2c6', blush: '#f08a7e', dark: '#7a3018',
  scarf: '#a82e3c', dot: '#f8eedb', scarfSh: '#4a0f1e', boot: '#7a3018' };
export const ANT3_COLORS = COL;
// Pip, the little ant of The Dove and the Ant: the approved design B "Hazelnut" (fables/_doad/pip.js): a lighter
// caramel-hazel brown, a bare head and a little white daisy tucked behind her feeler (drawn a touch bigger so it reads small)
export const PIP = { body: '#a8703e', light: '#e2b282', shadow: '#48280e', dark: '#6a3e1a', boot: '#6a3e1a', face: '#f4e2c8', blush: '#f0907e', hat: 'daisy', daisyR: 11 };
const RX = 70, RY = 64, TR = [26, 33], GR = [52, 46], LK = 1.15, WAIST = 6;
const T_REST = [-2, -81.16];                     // thorax centre (the design's)
const HIP_DY = TR[1] * 0.72;                     // hips below the thorax centre
export const STRIDE = 54;                         // caller units per march cycle (two steps)
const WALK_D = 0.6;                               // each foot is down 60% of the cycle
const WOFF = { near: 0, far: 0.5 };
export const walkRest = (p) => Math.ceil(p - 0.05 - 1e-6) + 0.05;
const SEED_R = 96;

const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sgn = (x) => (x < 0 ? -1 : 1);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// the body's side-projection: 1 at the design's 3/4 view (and ~1 in profile), 0 in the front view (the design keeps the
// gaster well out to the side in its 3/4 view: this keeps that and still passes cleanly through the front)
const SXN = Math.tanh(3 * Math.sin(0.5));
const sideK = (th) => Math.tanh(3 * Math.sin(th)) / SXN;

// ---------------------------------------------------------------- shared painting (the design's)
function field(res, col, seed, o = {}) {
  const R = o.R || 260, F = [[-R, -R], [R, -R], [R, R], [-R, R]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = col; path(g, F); g.fill();
    looseWash(g, F, mix(col, '#2a1a12', 0.07), { opacity: 0.45, seed, shift: 3, reserves: 0 });
    blooms(g, F, [col, mix(col, '#2a1a12', 0.1), mix(col, '#ffffff', 0.25)], { n: o.nb || 36, size: 0.05, seed: seed + 1, alpha: 0.26 });
    soften(g, res);
  }, { seed: seed + 3, grain: 0.13, margin: 0 });
}
function fillWith(g, shape, spr, at) { g.save(); path(g, shape); g.clip(); g.translate(at[0], at[1]); drawSprite(g, spr); g.restore(); }
function form(g, shape, o = {}) {
  const b = bbox(shape);
  if (o.light) { g.save(); path(g, shape); g.clip(); pool(g, b.x0 + b.w * 0.32, b.y0 + b.h * 0.28, b.w * 0.42, b.h * 0.34, o.lightC || '#fff1d6', o.light); g.restore(); }
  shadeEdge(g, shape, { color: o.shadow, alpha: o.sa ?? 0.3, width: o.sw ?? 18, dx: o.sdx ?? -6, dy: o.sdy ?? -8 });
  shadeEdge(g, shape, { color: o.shadow, alpha: o.ea ?? 0.2, width: 5, dx: 0, dy: 0 });
}
const pen = (g, pts, o = {}) => penLine(g, pts, { color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.78, seed: o.seed ?? 7, closed: o.closed, wobble: o.wob ?? 0.4,
  weight: o.weight || ((t) => 0.45 + 0.65 * Math.max(0, Math.sin(t * TAU * (o.f ?? 3) + (o.ph ?? 1)))) });
function limb(pts, ws, seg = 5) {
  const c = smooth(pts, false, seg), n = c.length, Lf = [], Rt = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; Lf.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rt.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), line: c, n, open: (k) => Lf.slice(Math.floor(n * k)).concat(tip, Rt.slice(Math.floor(n * k)).reverse()) };
}
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// the union of ellipses as ONE ring: radii round c (the furthest crossing of each ray over all of them)
const NR = 160;
function unionRing(c, ells) {
  const r = new Array(NR).fill(0);
  for (let i = 0; i < NR; i++) { const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (const [ex, ey, rx, ry] of ells) { // ray c + s (dx, dy) against ((x - ex)/rx)^2 + ((y - ey)/ry)^2 = 1
      const ox = (c[0] - ex) / rx, oy = (c[1] - ey) / ry, vx = dx / rx, vy = dy / ry;
      const A = vx * vx + vy * vy, B = 2 * (ox * vx + oy * vy), C = ox * ox + oy * oy - 1, D = B * B - 4 * A * C;
      if (D < 0) continue; const s = (-B + Math.sqrt(D)) / (2 * A); if (s > r[i]) r[i] = s; } }
  // soften the joins (a small circular blur that only ever ADDS: it fills the corners, never eats into the forms)
  const out = r.map((v, i) => { let m = 0; for (let k = -3; k <= 3; k++) m += r[(i + k + NR) % NR] * (4 - Math.abs(k)); return Math.max(v, m / 16 * 0.985); });
  return out.map((rr, i) => [c[0] + Math.cos(i / NR * TAU) * rr, c[1] + Math.sin(i / NR * TAU) * rr]);
}
// the series button eye (hare3 / tortoise3): a small solid dark button, one soft highlight. Same R for both eyes, always.
function eyeDraw(g, R, E) {
  const open = clamp(E.open * (1 + 0.3 * E.big), 0, 1);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (E.happy > 0.5 && open > 0.02) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = Math.max(2.2, R * 0.3); g.beginPath(); g.arc(0, R * 0.8, R * 1.25, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
  if (open < 0.14) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(2.1, R * 0.27); g.beginPath(); g.arc(0, -R * 0.7, R * 1.25, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); g.restore(); return; }
  const Rb = R * (1 + 0.18 * E.big), ry = Rb * 1.08 * (0.35 + 0.65 * open), dx = E.dx || 0, dy = E.dy || 0, cres = clamp(E.cres);
  g.save(); g.beginPath(); g.rect(-3 * Rb, -3 * Rb, 6 * Rb, 6 * Rb);
  if (cres > 0.01) { const c = 0.42 * cres; g.moveTo(-2 * Rb, 2 * Rb); g.lineTo(-2 * Rb, Rb * (1.3 - 1.6 * c)); g.quadraticCurveTo(0, -Rb * (1.6 * c - 0.2), 2 * Rb, Rb * (1.3 - 1.6 * c)); g.lineTo(2 * Rb, 2 * Rb); g.closePath(); }
  g.clip('evenodd');
  const ig = g.createRadialGradient(dx - 2, dy - 3, 1, dx, dy, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
  g.fillStyle = ig; g.beginPath(); g.ellipse(dx, dy, Rb, ry, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(dx + Rb * (E.hx ?? -0.3), dy - ry * 0.36, Math.max(1.6, Rb * 0.3), 0, TAU); g.fill();
  g.restore();
  g.restore();
}
// the one-piece mouth: a smile line (corners up with `smile`, a little frown below 0) that opens into ONE D-shaped
// open smile with a pink tongue (`open`), or a little round 'o' (`oo`). k squeezes it for the turn.
function mouthDraw(g, x, y, w, k, M) {
  const open = clamp(M.open), sm = clamp(M.smile, -0.4, 1), oo = clamp(M.oo);
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const inkS = (lw = 1) => { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(1.7, w * 0.095) * lw; g.stroke(); };
  const hw = w * (0.42 + 0.06 * open), lift = w * 0.1 * sm, curve = w * 0.32 * sm;
  if (oo > 0.35 && open < 0.8) {
    const rx = w * (0.13 + 0.06 * oo + 0.06 * open), ry = w * (0.15 + 0.08 * oo + 0.14 * open);
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); g.fillStyle = '#6b2a24'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, ry * 1.3, rx, ry * 0.6, 0, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); inkS();
  } else if (open > 0.04) {
    const top = lerp(curve * 0.9, w * 0.06, clamp(open * 2)), d = Math.max(top + w * 0.08, w * (0.1 + 0.55 * open)) + Math.max(0, lift);
    const sh = () => { g.beginPath(); g.moveTo(-hw, -lift); g.quadraticCurveTo(0, top, hw, -lift); g.quadraticCurveTo(hw * 0.85, d, 0, d); g.quadraticCurveTo(-hw * 0.85, d, -hw, -lift); g.closePath(); };
    sh(); g.fillStyle = '#6b2a24'; g.fill(); g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, d, hw * 0.6, (d - top) * 0.5, 0, 0, TAU); g.fill(); g.restore();
    sh(); inkS();
  } else {
    const ws = hw * (M.narrow ?? 1);
    g.beginPath(); g.moveTo(-ws, -lift * 0.8); g.quadraticCurveTo(0, curve * (M.narrow ?? 1), ws, -lift * 0.8); inkS();
  }
  g.restore();
}
// a fat golden seed (the design's)
function drawSeed(g, x, y, r, rt = -0.15) {
  const sh = smooth(ellipse(x, y, r, r * 0.66, 32, rt), true, 1);
  g.save(); path(g, sh); g.fillStyle = '#e2ac48'; g.fill(); g.clip();
  pool(g, x - r * 0.3, y - r * 0.25, r * 0.6, r * 0.3, '#fbe3a0', 0.8); pool(g, x + r * 0.3, y + r * 0.35, r * 0.7, r * 0.3, '#9a5e1c', 0.45); g.restore();
  shadeEdge(g, sh, { color: '#7a4a14', alpha: 0.35, width: r * 0.25, dx: -4, dy: -5 });
  pen(g, sh, { closed: true, w: 2.4, a: 0.8 });
  const cr = []; for (let i = 0; i <= 10; i++) { const t = -0.7 + 1.4 * i / 10; cr.push([x + Math.cos(rt) * r * 0.75 * t - Math.sin(rt) * r * 0.08 * (1 - t * t), y + Math.sin(rt) * r * 0.75 * t + Math.cos(rt) * r * 0.08 * (1 - t * t)]); }
  pen(g, cr, { w: 1.6, a: 0.45, weight: (t) => Math.sin(Math.PI * t) });
}
// a little wooden bowl of warm seed soup
function drawBowl(g, x, y, w) {
  const h = w * 0.42, B = smooth([[x - w / 2, y - h * 0.15], [x + w / 2, y - h * 0.15], [x + w * 0.38, y + h * 0.5], [x, y + h * 0.75], [x - w * 0.38, y + h * 0.5]], true, 6);
  g.save(); path(g, B); g.fillStyle = '#a8703c'; g.fill(); g.clip(); pool(g, x - w * 0.2, y + h * 0.1, w * 0.3, h * 0.3, '#e2b47a', 0.6); g.restore();
  shadeEdge(g, B, { color: '#4e2a10', alpha: 0.4, width: 10, dx: -3, dy: -3 });
  pen(g, B, { closed: true, w: 1.8, a: 0.78 });
  const rim = ellipse(x, y - h * 0.15, w / 2, h * 0.2, 24);
  g.save(); path(g, rim); g.fillStyle = '#e8b45c'; g.fill(); g.clip(); pool(g, x - w * 0.12, y - h * 0.2, w * 0.25, h * 0.1, '#fff3c8', 0.7); g.restore();
  pen(g, rim, { closed: true, w: 1.5, a: 0.7 });
  g.save(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.lineCap = 'round';
  for (const dx of [-0.15, 0.12]) { g.beginPath(); g.moveTo(x + dx * w, y - h * 0.5); g.bezierCurveTo(x + dx * w - 6, y - h * 0.8, x + dx * w + 6, y - h * 1.0, x + dx * w, y - h * 1.3); g.stroke(); }
  g.restore();
}

// ---------------------------------------------------------------- postures (side coordinates, the design's at rest)
//   ty: thorax drop, lean: body lean (+ forward), g: gaster centre rel. thorax (X, Y), h: head centre rel. thorax,
//   fN / fF: feet [X, y], kh: knee hint (up -), roll: head roll, pitch: head pitch
const POSE = {
  STAND: { ty: 0, tx: 0, lean: 0, g: [78.8, 33.6], h: [-8, -71.4], fN: [-3.8, -4], fF: [-17.2, -4], kh: 0.15, roll: 0, pitch: 0 },
  SIT: { ty: 30, tx: 4, lean: -0.1, g: [70, 16], h: [-6, -70], fN: [-50, -6], fF: [-62, -6], kh: -1, roll: 0, pitch: 0.02 },
  HEAP: { ty: 34, tx: 8, lean: -0.42, g: [62, 12], h: [-10, -66], fN: [-52, -44], fF: [-70, -24], kh: -1, roll: 0.22, pitch: 0.12 },
  // asleep like a little person (never tummy-down): snuggled on her side, her head on a tiny cushion, knees gently bent,
  // the gaster resting on the ground behind (g is given before the body's lean, so it lands beside her after it)
  CURL: { ty: 44, tx: 8, lean: 0.8, g: [64.4, 49], h: [-8, -71.4], fN: [44, -6], fF: [30, -6], kh: -0.3, roll: -0.12, pitch: -0.06 },
};
const PKEYS = ['ty', 'tx', 'lean', 'kh', 'roll', 'pitch'];
function lerpPose(A, B, k) { const o = {}; for (const n of PKEYS) o[n] = lerp(A[n], B[n], k); for (const n of ['g', 'h', 'fN', 'fF']) o[n] = L2(A[n], B[n], k); return o; }

// ---------------------------------------------------------------- the pose solver (scalars)
const DEF = { life: 1, eye: 0.95, smile: 0.55, walkAmt: 0, danceAmt: 0, march: 1 };
const PHASES = new Set(['walk', 'dance', 'spin', 'tumble', 'nod', 'hop']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const P = { t, turn: v('turn'), spin: v('spin'), spinAmt: clamp(v('spinAmt')), hturn: v('headTurn'), hx: v('headX'), hy: v('headY'), ha: v('headTilt'), roll: v('headRoll'),
    eye: v('eye'), happy: v('happy'), big: v('eyeBig'), cres: 0, look: v('look'), lookUp: clamp(v('lookUp')), lookDown: clamp(v('lookDown')), glance: 0,
    mouth: v('mouth'), smile: v('smile'), oo: 0, narrow: 1, blush: 0, mW: 1,
    antUp: 0, antDroop: 0, antWig: 0,
    sitK: ease(clamp(v('sit'))), heapK: ease(clamp(v('heap'))), curlK: ease(clamp(v('curl'))), sleep: clamp(v('sleep')),
    bx: 0, by: 0, lean: v('lean'), bend: 0, breath: 0, shake: 0,
    walk: v('walk'), walkAmt: clamp(v('walkAmt')), march: clamp(v('march')), dance: v('dance'), danceAmt: clamp(v('danceAmt')),
    carry: clamp(v('carry')), wave: clamp(v('wave')), call: clamp(v('call')), point: clamp(v('point')), welcome: clamp(v('welcome')),
    reach: clamp(v('reach')), reachY: v('reachY'), bowl: clamp(v('bowl')), open: clamp(v('open')), relax: clamp(v('relax')),
    shyA: 0, laughA: 0, puffA: 0, waveQ: t * TAU * (st.waveRate ?? 2.2), seedR: st.seedR ?? SEED_R, noSeed: !!st.noSeed };
  const laugh = clamp(v('laugh')), giggle = clamp(v('giggle')), sur = clamp(v('surprise')), worry = clamp(v('worry')), shy = clamp(v('shy')),
    slp = clamp(v('sleepy')), puff = clamp(v('puff')), kind = clamp(v('kind'));
  const leanO = clamp(v('leanOver')), swim = clamp(v('swim')), shakeD = clamp(v('shake')), run = clamp(v('run')), pinch = clamp(v('pinch')), scr = clamp(v('scramble'));
  Object.assign(P, { leanO, swim, shakeD, run, pinch, scr, pinchQ: Math.max(0, Math.sin(t * TAU * (st.pinchRate ?? 2.5))) });
  const tumble = v('tumble'), nod = v('nod'), hop = v('hop');
  const moving = clamp(Math.max(P.walkAmt, P.danceAmt, P.spinAmt));
  const busy = clamp(Math.max(moving, P.sleep, laugh, P.heapK, P.curlK, puff, swim, shakeD, scr, pinch * 0.6, leanO * 0.6));
  const life = clamp(v('life')) * (1 - busy);
  // ---- idle life: breathing, glances, blinks, antenna twitches
  const g1 = glance(t, 3.2, 4, 0.6), g2 = glance(t + 1.1, 4.4, 8, 0.8);
  P.ha += life * 0.04 * g1; P.hturn += life * 0.22 * g2; P.glance += life * 0.6 * g2; P.hy += life * 1.5 * g1;
  const bl = event(t, 3.7, 0.34, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  P.eye *= 1 - clamp(v('blink'));
  const tw = event(t + 1.7, 3.1, 0.6, 5); if (tw >= 0) P.antWig += Math.sin(Math.PI * tw) * Math.sin(tw * TAU * 2.5) * (0.4 + 0.6 * life);
  // ---- gaits
  if (P.walkAmt > 0) { const q = P.walk, k = P.walkAmt, m = 0.4 + 0.6 * P.march;
    P.by -= k * m * 9 * Math.abs(Math.sin(TAU * q)) ** 0.8; P.lean += k * (0.06 + 0.03 * Math.sin(TAU * 2 * q)); P.hy += k * m * 2.5 * Math.sin(TAU * 2 * q + 1.2);
    P.ha += k * 0.04 * Math.sin(TAU * 2 * q); P.roll += k * 0.05 * Math.sin(TAU * q); P.smile = lerp(P.smile, 0.85, 0.5 * k);
    if (run > 0) { P.lean += k * run * 0.16; P.by -= k * run * 4 * Math.abs(Math.sin(TAU * q)); P.antBack = Math.max(P.antBack || 0, 0.45 * run * k); P.ha += 0.05 * run * k; } }
  if (P.danceAmt > 0) { const q = P.dance, k = P.danceAmt;
    P.by -= k * 11 * Math.abs(Math.sin(TAU * q)); P.roll += k * 0.14 * Math.sin(TAU * q); P.lean += k * 0.05 * Math.sin(TAU * q); P.bx += k * 6 * Math.sin(TAU * q);
    P.happy = Math.max(P.happy, k > 0.4 ? 1 : 0); P.smile = lerp(P.smile, 1, k); P.mouth = Math.max(P.mouth, 0.35 * k); P.blush += 0.4 * k; P.antWig += 0.6 * k * Math.sin(TAU * 2 * q); }
  if (P.spinAmt > 0) { const k = P.spinAmt; P.by -= k * 5 * Math.abs(Math.sin(TAU * 2 * P.spin)); P.happy = Math.max(P.happy, k > 0.4 ? 1 : 0); P.smile = lerp(P.smile, 1, k); P.mouth = Math.max(P.mouth, 0.3 * k); }
  // ---- expressions (no brows: eyes, mouth and antennae do it)
  if (P.happy > 0) { P.smile = lerp(P.smile, 1, P.happy); P.blush += 0.3 * P.happy; }
  if (kind > 0) { P.cres = Math.max(P.cres, 0.45 * kind); P.smile = lerp(P.smile, 0.9, kind); P.ha -= 0.03 * kind; P.blush += 0.2 * kind; }
  if (sur > 0) { P.big += sur; P.oo = Math.max(P.oo, sur); P.smile = lerp(P.smile, 0.1, sur); P.eye = lerp(P.eye, 1, sur); P.antUp += sur; P.ha += 0.06 * sur; P.by -= 4 * sur; }
  if (worry > 0) { P.big += 0.55 * worry; P.smile = lerp(P.smile, -0.3, worry); P.eye = lerp(P.eye, 1, worry); P.antDroop += 0.55 * worry; P.ha -= 0.03 * worry; P.roll += 0.08 * worry; P.narrow = lerp(1, 0.7, worry); }
  if (shy > 0) { P.cres = Math.max(P.cres, 0.6 * shy); P.smile = lerp(P.smile, 0.75, shy); P.narrow = lerp(P.narrow, 0.65, shy); P.ha -= 0.1 * shy; P.roll -= 0.13 * shy; P.hturn -= 0.25 * shy;
    P.look -= 0.6 * shy; P.lookDown = Math.max(P.lookDown, 0.5 * shy); P.blush += 0.7 * shy; P.shyA = shy; P.bx += 2 * shy * Math.sin(t * TAU * 0.45); P.antDroop += 0.2 * shy; }
  if (slp > 0) { P.eye *= 1 - 0.55 * slp; P.smile = lerp(P.smile, 0.45, slp); P.antDroop += 0.45 * slp; P.ha -= 0.06 * slp; P.narrow = lerp(P.narrow, 0.75, slp); }
  if (puff > 0) { const pq = Math.sin(t * TAU * 2.4);
    P.lean += 0.32 * puff; P.bend += puff; P.puffA = puff; P.mouth = Math.max(P.mouth, puff * (0.42 + 0.22 * pq)); P.smile = lerp(P.smile, 0.35, puff);
    P.cres = Math.max(P.cres, 0.45 * puff); P.eye = lerp(P.eye, 0.8, puff); P.antDroop += 0.35 * puff; P.by += puff * (6 + 2 * pq); P.breath += puff * 2.2 * pq; P.ha += 0.12 * puff; P.blush += 0.5 * puff; }
  const lgh = Math.max(laugh, 0.5 * giggle);
  if (lgh > 0) { const sh = Math.sin(t * TAU * (laugh > giggle ? 4.4 : 5.2)), sa = Math.abs(sh);
    P.happy = Math.max(P.happy, lgh > 0.3 ? 1 : 0); P.smile = lerp(P.smile, 1, lgh); P.mouth = Math.max(P.mouth, lgh * (0.6 + 0.3 * sa)); P.blush += 0.5 * lgh; P.mW = 1 + 0.15 * lgh;
    P.ha += lgh * (0.14 + 0.04 * sh); P.hy += lgh * 2.5 * sa; P.by += laugh * 3 * sa; P.laughA = Math.max(P.laughA, laugh); P.antWig += lgh * 0.7 * sh; P.lean -= 0.06 * laugh; }
  if (P.lookUp > 0) { P.ha += 0.38 * P.lookUp; P.hy -= 4 * P.lookUp; P.hx += 4 * P.lookUp; }
  if (P.lookDown > 0) { P.ha -= 0.18 * P.lookDown; }
  // ---- arms (weights: the body responds)
  if (P.carry > 0) { P.antDroop += 0.12 * P.carry; P.bend += 0.5 * P.carry; P.by += 5 * P.carry; P.lean -= 0.03 * P.carry; P.ha += 0.04 * P.carry; }
  if (P.call > 0) { P.ha += 0.18 * P.call; P.lean -= 0.06 * P.call; P.hx += 3 * P.call; }
  if (P.welcome > 0) { P.lean -= 0.05 * P.welcome; P.ha += 0.06 * P.welcome; }
  if (P.reach > 0) { P.lean += 0.12 * P.reach * (1 - 0.6 * clamp(P.reachY, 0, 1)) + 0.12 * P.reach * clamp(-P.reachY); }
  if (P.open > 0) P.lean += 0.05 * P.open;
  // ---- phases
  if (tumble > 0 && tumble < 1) { const u = tumble;
    P.roll += 0.25 * Math.sin(u * TAU * 2.2) * bell(u, 0, 0.6); P.lean += 0.15 * Math.sin(u * TAU * 2.2 + 1) * bell(u, 0, 0.55);
    P.heapK = Math.max(P.heapK, sstep(0.38, 0.8, u)); P.by -= 18 * bell(u, 0.3, 0.62); P.big += bell(u, 0, 0.5); P.oo = Math.max(P.oo, bell(u, 0.05, 0.5));
    P.happy = Math.max(P.happy, u > 0.62 ? 1 : 0); P.mouth = Math.max(P.mouth, 0.6 * sstep(0.6, 0.8, u)); P.laughA = Math.max(P.laughA, 0); }
  if (nod > 0 && nod < 1) { P.ha -= 0.14 * bell(nod, 0, 0.5) + 0.08 * bell(nod, 0.5, 1); P.hy += 3 * bell(nod, 0, 0.5); P.cres = Math.max(P.cres, 0.6 * bell(nod, 0, 1)); P.smile = lerp(P.smile, 1, bell(nod, 0, 1)); }
  if (hop > 0 && hop < 1) { const u = hop; P.by -= 26 * Math.max(0, Math.sin(Math.PI * clamp((u - 0.2) / 0.6))) - 6 * bell(u, 0, 0.22) - 6 * bell(u, 0.78, 1); P.hopK = bell(u, 0.15, 0.85); P.antWig += 0.5 * bell(u, 0.2, 1); }
  // ---- Pip's actions (The Dove and the Ant)
  if (leanO > 0) { const te = Math.sin(t * TAU * 0.9);
    P.lean += leanO * (0.5 + 0.05 * te); P.lookDown = Math.max(P.lookDown, leanO); P.ha -= 0.1 * leanO; P.antUp += 0.25 * leanO; P.smile = lerp(P.smile, 0.75, leanO); P.roll += 0.04 * leanO * te; }
  if (swim > 0) { const q = t * TAU * 1.5;
    P.big += 0.55 * swim; P.eye = lerp(P.eye, 1, swim); P.smile = lerp(P.smile, -0.15, swim); P.oo = Math.max(P.oo, 0.7 * swim); P.mouth = Math.max(P.mouth, swim * (0.25 + 0.2 * Math.sin(q * 0.9)));
    P.roll += 0.16 * swim * Math.sin(q * 0.55); P.lean += swim * (-0.12 + 0.07 * Math.sin(q * 0.55 + 1)); P.by += swim * 3 * Math.sin(q); P.antUp += 0.45 * swim; P.antWig += 0.6 * swim * Math.sin(q * 1.6); P.blush += 0.3 * swim; }
  if (scr > 0) { P.lean += 0.42 * scr; P.lookDown = Math.max(P.lookDown, 0.6 * scr); P.by += 8 * scr; P.big += 0.3 * scr; P.smile = lerp(P.smile, 0.4, scr); P.antDroop += 0.2 * scr; }
  if (shakeD > 0) { const q = t * TAU * 6;
    P.roll += 0.2 * shakeD * Math.sin(q); P.bx += 3 * shakeD * Math.sin(q + 1); P.hx += 3 * shakeD * Math.sin(q + 2); P.antWig += 1.1 * shakeD * Math.sin(q + 0.5);
    P.happy = Math.max(P.happy, shakeD > 0.4 ? 1 : 0); P.smile = lerp(P.smile, 0.9, shakeD); P.mouth = Math.max(P.mouth, 0.2 * shakeD); P.by -= 2 * shakeD * Math.abs(Math.sin(q * 0.5)); }
  if (pinch > 0) { const sq = P.pinchQ;
    P.lean += pinch * (0.34 + 0.04 * sq); P.lookDown = Math.max(P.lookDown, 0.85 * pinch); P.ha -= 0.08 * pinch; P.smile = lerp(P.smile, 0.35, pinch); P.narrow = lerp(P.narrow, 0.6, pinch);
    P.antUp += 0.35 * pinch; P.cres = Math.max(P.cres, 0.25 * pinch); P.by += 4 * pinch; P.bend += 0.4 * pinch; }
  // ---- postures & sleep
  if (P.curlK > 0) { P.hturn -= 0.3 * P.curlK; P.lean = lerp(P.lean, 0, P.curlK); }
  if (P.heapK > 0) { const k = P.heapK; P.happy = Math.max(P.happy, k > 0.5 && P.sleep < 0.5 ? 1 : 0); P.ha = lerp(P.ha, P.ha + 0.1, k); }
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.6, k); P.big *= 1 - k; P.cres *= 1 - k; P.oo *= 1 - k;
    P.antDroop = Math.max(P.antDroop, 0.85 * k * (1 - P.curlK)); P.antBack = 0.9 * k * P.curlK; P.antWig *= 1 - k; P.narrow = lerp(P.narrow, 0.7, k); P.glance *= 1 - k; }
  const rate = lerp(0.26, 0.14, P.sleep);
  P.breath += Math.sin(t * TAU * rate) * (0.6 + 1.4 * P.sleep);
  P.big = clamp(P.big, 0, 1.3); P.antDroop = clamp(P.antDroop, 0, 1); P.blush = clamp(P.blush, 0, 1);
  return P;
}
const K = { head: kernel(2.6, 0.55, 0.5, 9), lag: kernel(2.2, 0.22, 1.0, 12) };
const LAG = { head: 0.02 };

// ---------------------------------------------------------------- the frame (body anchors) from scalars
function frameOf(P) {
  let B = POSE.STAND;
  const mixIn = (Q, k) => { if (k > 1e-4) B = lerpPose(B, Q, Math.min(1, k)); };
  mixIn(POSE.SIT, P.sitK); mixIn(POSE.HEAP, P.heapK); mixIn(POSE.CURL, P.curlK);
  const th = 0.5 - P.turn - TAU * P.spin, sx = sideK(th), cz = Math.cos(th), sz = Math.sin(th);
  const down = P.bend * 7;                                                  // knees bent (carrying, puffing)
  const T = [T_REST[0] + B.tx * sx + P.bx * sx, T_REST[1] + B.ty + P.by + down + P.breath * 0.4];
  const pivot = [T[0], T[1] + HIP_DY];
  const ang = -(B.lean + P.lean) * sx;                                      // + lean = forward (to the left when facing left)
  const W = (p) => { const q = rot([p[0] - pivot[0], p[1] - pivot[1]], ang); return [pivot[0] + q[0], pivot[1] + q[1]]; };
  const S = (X, Y, Z = 0) => [T[0] + X * sx + Z * cz, T[1] + Y];          // side coords (rel. thorax) -> local, unrotated
  const gs = 1 + 0.012 * P.breath;
  const G = W(S(B.g[0] * (0.97 + 0.03 * gs), B.g[1]));
  const Hc = W(S(B.h[0] - P.hx * 0, B.h[1])); Hc[0] += -P.hx * sx; Hc[1] += P.hy - P.breath * 0.3;
  return { B, th, sx, cz, sz, T: W(T), G, pivot, ang, W, S, Hc, gs };
}

// the seed as a free drawing (rig units, at the caller's transform): set down on the ground beside her
export { drawSeed as drawAntSeed };
export function makeAnt3(res = 2, seed = 11, opts = {}) {
  const sib = !!opts.sibling, KS = opts.scale ?? (sib ? 0.78 : 1);
  const h = (n) => hash(seed * 7 + n, 3);
  const o = { ...COL };
  if (sib) { // a generic little brother or sister: no headscarf, the cinnamon a shade lighter / darker / warmer by seed
    const vars = ['#a9482a', '#bd5d35', '#b04a32', '#c0642f', '#9e4a2e'];
    o.body = mix(COL.body, vars[Math.floor(h(1) * vars.length)], 0.55 + 0.3 * h(2));
    o.light = mix(COL.light, '#f0b080', h(3) * 0.4); o.dark = mix(o.body, '#3a1408', 0.45); o.shadow = mix(o.body, '#2a0e06', 0.62);
    o.face = mix(COL.face, ['#f6d8b8', '#f7e8d0', '#f2d2b0'][Math.floor(h(4) * 3)], 0.6);
  }
  // look: another ant character on the same rig (e.g. Pip in The Dove and the Ant). Any of the COL colours, plus
  //   hat: 'scarf' (the headscarf, default; dots: false for a plain one) | 'none' | 'leaf' (a tiny leaf cap with a
  //   curly stem) | 'daisy' (a little daisy tucked behind the antenna), leaf / leafDark / petal / heart colours.
  //   Without a look the ant renders exactly as before.
  const LOOK = opts.look || {};
  Object.assign(o, LOOK);
  const hat = LOOK.hat ?? (sib ? 'none' : 'scarf'), dots = LOOK.dots !== false;
  const F = field(res, o.body, seed * 3 + 1, { R: 260 });
  const FD = [0, -150];

  // ================================================================ geometry (rig) from scalars
  function headInfo(P, Fr) { // the head's yaw, pitch and 2D roll
    const thH = Fr.th + 0.4 * P.hturn * sgn(Math.sin(Fr.th) || 1);
    const ha = P.ha + Fr.B.pitch;
    return { thH, pitch: ha * Math.abs(Math.cos(thH)) * 0.85, rot2: -ha * Math.sin(thH) * 0.9 + (P.roll + Fr.B.roll) * Math.cos(thH) + Fr.ang * (0.6 - 0.35 * P.curlK) };
  }
  // a point on the head sphere (lon from the face centre, lat up), in local coords; [x, y, depth]
  function headPt(Hd, lon, lat, d = 1) {
    const a = Hd.thH + lon, la = lat + Hd.pitch, ca = Math.cos(la);
    let x = -RX * d * Math.sin(a) * ca, y = -RY * d * Math.sin(la);
    x *= 1 - 0.07 * y / RY;                                                   // the design's taper (wider at the brow)
    const q = rot([x, y], Hd.rot2); return [Hd.c[0] + q[0], Hd.c[1] + q[1], Math.cos(a) * ca];
  }
  // a head-space offset (fwd: toward the face, up, lat: toward the near side) -> local, from a base point
  function headVec(Hd, base, fwd, up, lat) {
    const fx = sideK(Hd.thH) * Math.max(0.35, Math.abs(Math.sin(Hd.thH))) / Math.max(0.35, Math.abs(Math.sin(Hd.thH)));
    const x = -fwd * fx + lat * Math.cos(Hd.thH), y = -up, q = rot([x, y], Hd.rot2);
    return [base[0] + q[0], base[1] + q[1]];
  }
  function build(raw, ph, lag) {
    const Fr = frameOf(raw), { th, sx, cz, sz, W, S, B } = Fr;
    // the head (spring-filtered offsets on the raw body)
    const FrH = frameOf({ ...raw, hx: ph.hx, hy: ph.hy });
    const hi = headInfo({ ...raw, ha: ph.ha, roll: ph.roll, hturn: ph.hturn }, Fr);
    const Hd = { c: FrH.Hc, ...hi };
    // ---- legs: hips on the body, feet in the root frame
    const legs = {};
    for (const [nm, side] of [['near', 1], ['far', -1]]) {
      const hip = W(S(0, HIP_DY - 2, side * 9));
      const home = B[side > 0 ? 'fN' : 'fF'], hx = home[0] * sx + side * 13 * cz + B.tx * 0;
      let p = [T_REST[0] + hx + (B.tx + raw.bx) * sx, home[1]], planted = true, lift = 0;
      const mixT = (q, k) => { const d = Math.hypot(q.p[0] - p[0], q.p[1] - p[1]); let np = L2(p, q.p, k);
        if (k < 0.999 && k > 0.001 && d > 1.5) { np = [np[0], np[1] - 10 * Math.sin(Math.PI * k) * clamp(d / 8)]; planted = false; }
        else planted = k >= 0.999 ? q.planted : planted && (q.planted || k <= 0.001);
        p = np; };
      if (raw.walkAmt > 0) { const D = WALK_D, q = fr(raw.walk + WOFF[nm]), wh = [T_REST[0] - 10 + side * 11 * cz, -4], m = 0.4 + 0.6 * raw.march;
        let x, y = wh[1], pl = true;
        if (q < D) x = wh[0] + STRIDE * (q - D / 2);
        else { const u = (q - D) / (1 - D), sn = Math.sin(Math.PI * u); x = wh[0] + STRIDE * D / 2 - STRIDE * D * (u * u * (3 - 2 * u)); y = wh[1] - (8 + 12 * m + 10 * raw.run) * sn ** 0.8; pl = false; lift = sn; }
        mixT({ p: [x, y], planted: pl }, raw.walkAmt); }
      if (raw.danceAmt > 0) { const q = fr(raw.dance + (side > 0 ? 0 : 0.5)), sn = Math.max(0, Math.sin(TAU * q));
        mixT({ p: [p[0] - 6 * side * sn, p[1] - 16 * sn], planted: sn < 0.02 }, raw.danceAmt); }
      if (raw.spinAmt > 0) { const q = fr(raw.spin * 2 + (side > 0 ? 0 : 0.5)), sn = Math.max(0, Math.sin(TAU * q));
        mixT({ p: [p[0], p[1] - 12 * sn], planted: sn < 0.02 }, raw.spinAmt); }
      if (raw.hopK > 0) { p = [p[0], p[1] + Math.min(0, raw.by + 6) * 0.95]; planted = raw.hopK < 0.01; }
      // swimming: little paddling kicks, knees up under her (never long dangling legs)
      if (raw.swim > 0) { const q = raw.t * TAU * 1.5 + (side > 0 ? 0 : Math.PI), k = raw.swim;
        p = L2(p, [T_REST[0] + (-6 + 12 * Math.sin(q)) * sx + side * 10 * cz, -12 - 9 * Math.cos(q) + raw.by * 0.6], k); planted = planted && k < 0.01; }
      // scrambling aboard: one knee comes up and forward in turn
      if (raw.scr > 0) { const q = Math.max(0, Math.sin(raw.t * TAU * 1.2 + (side > 0 ? 0 : Math.PI))), k = raw.scr;
        p = L2(p, [p[0] - 16 * q * sx, p[1] - 16 * q], k); planted = planted && q < 0.05; }
      // knees: forward (and out), or up when sitting
      const hint = [(-1 + 0.2 * B.kh) * sx + side * 0.5 * cz, B.kh], legL = 29;
      const ik = ik2(hip, p, legL, legL, hint, 1.18);
      legs[nm] = { side, hip, K: ik.E, p: ik.T, planted, depth: side * sz, lift };
    }
    // ---- arms: shoulder -> elbow -> hand, to targets blended from the actions
    const arms = {}, mouthL = headPt(Hd, 0, -0.42, 0.95), top = Hd.c[1] - RY * (1 - 0.15 * Math.abs(hi.pitch));
    for (const [nm, side] of [['near', 1], ['far', -1]]) {
      const sh = W(S(-4, -TR[1] * 0.45, side * 14)), lg = legs[nm];
      // body-relative targets [X back, Y down, Zout] rel. the shoulder, projected and turned with the body lean
      const rel = (X, Y, Z) => { const Ze = Z + 0.7 * Math.abs(X) * (1 - Math.min(1, Math.abs(sx))), q = rot([X * sx + side * Ze * cz, Y], Fr.ang); return [sh[0] + q[0], sh[1] + q[1]]; };
      const hint = (X, Y) => [X * sx + side * 0.6 * cz, Y];
      // the design's cheery rest pose is asymmetric (near hand up behind, far hand forward): facing the other way the two
      // arms swap roles, blended through the front view so nothing jumps
      const sw0 = clamp((1 - sx) / 2), up = side > 0 ? [rel(53, -12, 6), hint(1, 0.4)] : [rel(-31, 12, 6), hint(-0.4, 1)], dn = side > 0 ? [rel(-31, 12, 6), hint(-0.4, 1)] : [rel(53, -12, 6), hint(1, 0.4)];
      let tg = L2(up[0], dn[0], sw0), hn = L2(up[1], dn[1], sw0);
      const to = (p, hh, k) => { if (k > 1e-4) { tg = L2(tg, p, Math.min(1, k)); hn = L2(hn, hh, Math.min(1, k)); } };
      to(rel(side > 0 ? 6 : -4, 50, 9), hint(0.6, 0.3), raw.relax);
      if (raw.walkAmt > 0) { const sw = Math.sin(TAU * (raw.walk + (side > 0 ? 0.5 : 0)) + 0.4) * (0.6 + 0.4 * raw.march); to(rel(22 * sw, 28 - 6 * Math.abs(sw), 9), hint(1, 0.6), raw.walkAmt); }
      if (raw.danceAmt > 0) { const q = Math.sin(TAU * (raw.dance + (side > 0 ? 0 : 0.5))); to(rel(side > 0 ? 18 : -18, -52 + 14 * q, 26), hint(side * 0.6, 0.8), raw.danceAmt); }
      if (raw.spinAmt > 0) to(rel(side > 0 ? 30 : -30, -34, 34), hint(0, 1), raw.spinAmt);
      if (raw.shyA > 0) to(rel(side > 0 ? -18 : -22, 34, -6), hint(0.6, 0.6), raw.shyA);
      if (raw.laughA > 0) to(rel(side > 0 ? -12 : -18, 30, 3), hint(0.8, 0.5), raw.laughA);
      if (raw.heapK > 0) to(rel(side > 0 ? 40 : -48, 40, 22), hint(0, -1), raw.heapK);
      if (raw.puffA > 0) { const kn = lg.K; to([kn[0] - 6 * sx, kn[1] - 8], hint(1, -0.2), raw.puffA); }
      if (raw.point > 0 && side > 0) to(rel(-66, -36, 6), hint(0.3, 1), raw.point);
      if (raw.open > 0 && side > 0) to(rel(-62, -4, 6), hint(0.2, 1), raw.open);
      if (raw.reach > 0) { const y = -6 * raw.reachY + 6; to(rel(side > 0 ? -58 : -54, y + 4 * (side > 0 ? 0 : -1), side > 0 ? 2 : 8), hint(0.3, 1), raw.reach); }
      if (raw.welcome > 0) to(rel(side > 0 ? 44 : -44, -44, 30), hint(side * 0.3, 1), raw.welcome);
      if (raw.leanO > 0) to(rel(side > 0 ? -44 : -36, 18 + (side > 0 ? 6 : -4), side > 0 ? 4 : 12), hint(0.2, 1), raw.leanO);
      if (raw.swim > 0) { const q = Math.sin(raw.t * TAU * 1.5 + (side > 0 ? 0.6 : 0.6 + Math.PI)); to(rel(side > 0 ? -74 : 62, -14 + 22 * q, side > 0 ? 6 : 20), hint(side * 0.3, 1), raw.swim); }
      if (raw.scr > 0) { const q = Math.sin(raw.t * TAU * 1.2 + (side > 0 ? Math.PI : 0)); to(rel(-50 + 8 * q, 44 - 10 * Math.max(0, q), side > 0 ? 0 : 10), hint(0.2, 1), raw.scr); }
      if (raw.shakeD > 0) { const q = Math.sin(raw.t * TAU * 6 + (side > 0 ? 0 : 1.5)); to(rel(side > 0 ? -28 : 26, -6 + 8 * q, 34), hint(side * 0.5, 0.6), raw.shakeD); }
      if (raw.pinch > 0) { const sq = raw.pinchQ; to(rel(-50 - 2 * sq, 56, side > 0 ? -2 + 5 * (1 - sq) : 10 - 5 * (1 - sq)), hint(0.4, 1), raw.pinch); }
      if (raw.run > 0 && raw.walkAmt > 0) { const sw = Math.sin(TAU * (raw.walk + (side > 0 ? 0.5 : 0)) + 0.4); to(rel(26 * sw, 8 - 8 * Math.abs(sw), 9), hint(1, 0.2), raw.run * raw.walkAmt); }
      if (raw.wave > 0 && side < 0) { const q = Math.sin(raw.waveQ); to(rel(-70 + 12 * q, -62 - 6 * Math.abs(q), 22), hint(0.2, 1), raw.wave); }
      if (raw.call > 0) { const m = [mouthL[0], mouthL[1]], dx = -sx * (side > 0 ? -6 : 16) + side * 20 * cz; to([m[0] + dx, m[1] + 6 + (side > 0 ? 0 : -3)], hint(0.7, 1), raw.call); }
      if (raw.carry > 0) { const ax = Math.abs(cz) < 1e-3 ? 1 : sgn(cz);
        to([Hd.c[0] + side * RX * (0.35 + 0.55 * Math.abs(cz)) * ax + 0.05 * RX * sx, top - (side > 0 ? 4 : 10)], hint(side * ax * 0.8, 0.6), raw.carry); }
      // asleep: the near hand tucked under her cheek, the far one folded up under her chin
      if (raw.curlK > 0) { const hc = Hd.c; to(side > 0 ? [hc[0] - RX * 0.98 * sx, hc[1] + RY * 0.66] : [hc[0] - RX * 0.2 * sx, hc[1] + RY * 0.98], hint(side > 0 ? 0.6 : 0.2, 1), raw.curlK); }
      const ak = 1 + 1.25 * raw.carry + 0.4 * raw.wave * (side > 0 ? 0 : 1) + 0.3 * raw.swim, ik = ik2(sh, tg, 33 * ak, 34 * ak, hn, 1.15);
      arms[nm] = { side, sh, E: ik.E, H: ik.T, depth: side * sz, up: sh[1] - ik.T[1] };
    }
    // ---- props
    let seed = null;
    if (raw.carry > 0.02 && !raw.noSeed) { const a = arms.near.H, b = arms.far.H, m = L2(a, b, 0.5), r = raw.seedR;
      seed = { c: [m[0] + 2.5, m[1] - r * 0.66 + 8], r, rt: -0.15 * sx + Math.atan2(a[1] - b[1], a[0] - b[0]) * 0.3 + 0.05 * Math.sin(raw.t * 3) }; }
    const bowl = raw.bowl > 0.5 ? { c: L2(arms.near.H, arms.far.H, 0.5), w: 50 } : null;
    return { raw, ph, Fr, Hd, hi, legs, arms, seed, bowl, lag: lag || [0, 0] };
  }
  function lagOf(poseFn, t, since, cache) { // the lag of the head behind its own motion (underdamped: antennae, scarf tails)
    const get = (tt) => { tt = Math.max(since, Math.round(tt * 960) / 960); let s = cache.get('L' + tt); if (!s) { const P = solve(poseFn(tt)); P.t = tt; s = frameOf(P).Hc; cache.set('L' + tt, s); } return s; };
    const now = get(t); let x = 0, y = 0; for (const [tau, w] of K.lag) { const q = get(t - tau); x += w * q[0]; y += w * q[1]; }
    return [clamp(x - now[0], -30, 30), clamp(y - now[1], -30, 30)];
  }
  function rigFromState(st) { const p = solve(st); return build(p, p, [0, 0]); }
  function rigAt(poseFn, t, o2 = {}) {
    const since = o2.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = solve(cur), ph = solve({ ...cur, ...filtered(poseFn, t, K.head, since, cache), walk: cur.walk, dance: cur.dance, spin: cur.spin, t }, LAG.head);
    return build(raw, ph, lagOf(poseFn, t, since, cache));
  }

  // ================================================================ painting
  const limbF = (g, L, far, at, k = 0.3) => {
    fillWith(g, L.shape, F, at);
    g.save(); path(g, L.shape); g.clip(); if (far) { g.fillStyle = rgba(o.shadow, 0.3); g.fillRect(-600, -900, 1200, 1200); } g.restore();
    pen(g, L.open(k), { w: 2, a: far ? 0.6 : 0.78, f: 2 });
  };
  function legDraw(g, R, L) {
    const far = L.depth < -0.02, at = [R.Fr.T[0] + FD[0], R.Fr.T[1] + FD[1] + 81];
    const Lm = limb([L.hip, L.K, L.p], [13 * LK, 11 * LK, 10 * LK]);
    limbF(g, Lm, far, at, 0.25);
    // the boot: a soft round foot, its toe forward (it turns with the body)
    const sx = R.Fr.sx, toe = -7 * sx, k = LK, ang = R.raw.heapK * -0.5 * sgn(sx || 1) + R.raw.sitK * -0.25 * sgn(sx || 1);
    const boot = smooth(ellipse(L.p[0] + toe, L.p[1] - 2, 14 * k * (0.62 + 0.38 * Math.min(1, Math.abs(sx))), 8 * k, 20, ang), true, 1);
    fillWith(g, boot, F, at); g.save(); path(g, boot); g.fillStyle = rgba(o.shadow, far ? 0.5 : 0.35); g.fill(); g.restore();
    pool(g, L.p[0] + toe - 4, L.p[1] - 6, 5, 3, '#ffffff', 0.3);
    pen(g, boot, { closed: true, w: 1.9, a: far ? 0.6 : 0.78 });
  }
  function armDraw(g, R, A) {
    const far = A.depth < -0.02, at = [R.Fr.T[0] + FD[0], R.Fr.T[1] + FD[1] + 81];
    const Lm = limb([A.sh, A.E, A.H], [12 * LK, 10 * LK, 9 * LK]);
    limbF(g, Lm, far, at, 0.3);
    const hs = ellipse(A.H[0], A.H[1], 8.5 * LK, 8 * LK, 18);
    fillWith(g, hs, F, at); if (far) { g.save(); path(g, hs); g.fillStyle = rgba(o.shadow, 0.3); g.fill(); g.restore(); }
    pool(g, A.H[0] - 3, A.H[1] - 3, 4, 3, '#ffffff', 0.3);
    pen(g, hs, { closed: true, w: 1.8, a: far ? 0.6 : 0.78 });
  }
  function bodyDraw(g, R) {
    const { T, G, sx, cz, th } = R.Fr, gs = R.Fr.gs;
    const trx = TR[0], trY = TR[1], grx = GR[0] * (0.86 + 0.14 * Math.abs(Math.sin(th))) * gs, gry = GR[1] * gs;
    const d = Math.hypot(G[0] - T[0], G[1] - T[1]) || 1, ax = [(G[0] - T[0]) / d, (G[1] - T[1]) / d];
    const ed = (rx, ry, a) => rx * ry / Math.hypot(ry * Math.cos(a), rx * Math.sin(a));
    const da = Math.atan2(ax[1], ax[0]), t0 = ed(trx, trY, da), g0 = ed(grx, gry, da);
    const span = Math.max(0, d - t0 - g0), mid = [T[0] + ax[0] * (t0 + span * 0.5), T[1] + ax[1] * (t0 + span * 0.5)];
    const ells = [[T[0], T[1], trx, trY], [G[0], G[1], grx, gry], [mid[0], mid[1], WAIST + span * 0.25 + 1, WAIST + span * 0.25 + 1]];
    // the ring's centre: on the axis, in the waist when they are apart, between the centres when they overlap
    const c = span > 0 ? mid : L2(T, G, 0.4);
    const BODY = smooth(unionRing(c, ells), true, 2);
    fillWith(g, BODY, F, [T[0] + FD[0], T[1] + FD[1] + 81]);
    g.save(); path(g, BODY); g.clip();
    pool(g, T[0] - 8, T[1] - 12, trx * 0.8, trY * 0.6, o.light, 0.55);
    pool(g, G[0] - grx * 0.3, G[1] - gry * 0.35, grx * 0.6, gry * 0.4, o.light, 0.55);
    pool(g, G[0] - grx * 0.38, G[1] - gry * 0.45, grx * 0.2, gry * 0.12, '#ffffff', 0.35);
    // overlapping (front / back views): a soft shadow and a light inner line on the part behind
    const front = cz > 0 ? 'T' : 'G', ov = clamp(1 - span / 8) * clamp(1 - Math.abs(sx) * 0.6);
    if (ov > 0.02) {
      const [fx, fy, frx, fry] = front === 'T' ? ells[0] : ells[1];
      g.save(); g.globalAlpha *= ov; g.filter = 'blur(4px)'; g.fillStyle = rgba(o.shadow, 0.35); g.beginPath(); g.ellipse(fx + 3, fy + 5, frx * 1.02, fry * 1.02, 0, 0, TAU); g.fill(); g.filter = 'none';
      fillWith(g, ellipse(fx, fy, frx, fry, 40), F, [T[0] + FD[0], T[1] + FD[1] + 81]);
      if (front === 'T') pool(g, T[0] - 8, T[1] - 12, trx * 0.8, trY * 0.6, o.light, 0.55);
      else pool(g, G[0] - grx * 0.3, G[1] - gry * 0.35, grx * 0.6, gry * 0.4, o.light, 0.55);
      g.restore();
    }
    g.restore();
    form(g, BODY, { shadow: o.shadow, sa: 0.32, sw: 16 });
    if (ov > 0.02) { const [fx, fy, frx, fry] = front === 'T' ? ells[0] : ells[1];
      g.save(); path(g, BODY); g.clip(); g.globalAlpha *= ov; pen(g, ellipse(fx, fy, frx, fry, 40), { closed: true, w: 1.8, a: 0.5, seed: 17 }); g.restore(); }
    pen(g, BODY, { closed: true, w: 2.5, a: 0.8, seed: 13 });
  }

  // ---- the head (the design's paintHead, generalised to any yaw / pitch / roll, with the rig's face)
  function headDraw(g, R) {
    const { Hd, raw: P, lag } = R, ph = R.ph, c = Hd.c, th = Hd.thH, hap = P.happy, scarfOn = hat === 'scarf';
    const Pt = (lon, lat, d) => headPt(Hd, lon, lat, d);
    const vis = (q) => clamp((q[2] - 0.08) / 0.22);
    const Mc = Pt(0, -0.4, 0.8), mrx = 0.34 * RX * (0.8 + 0.2 * Math.abs(Math.sin(th))), mry = 0.34 * RY * 0.78;
    const sphere = ellipse(0, 0, RX, RY, 56).map(([x, y]) => { x *= 1 - 0.07 * y / RY; const q = rot([x, y], Hd.rot2); return [c[0] + q[0], c[1] + q[1]]; });
    const HEAD = smooth(hullPts(sphere.concat(Mc[2] > -0.2 ? ellipse(Mc[0], Mc[1], mrx, mry, 24) : [])), true, 3);
    const at = [c[0] + FD[0], c[1] + FD[1] + 150];
    // the antennae: elbowed, soft round tips, bent by the lag of the head (spring) and the state
    const antennae = [-1, 1].map((sd) => { // sd = +1 the near side (lon < 0)
      const r = Pt(-sd * 0.36, 0.7), L = RX * 0.95, up = P.antUp, dr = P.antDroop, bk = P.antBack || 0, wig = P.antWig * (sd > 0 ? 1 : -0.8) + 0.12 * Math.sin(P.t * 1.3 + sd);
      const fs = clamp(Math.abs(sideK(th)), 0, 1), splay = 1 - fs;
      const el = headVec(Hd, r, 4 - 10 * dr - 4 * up - L * 0.32 * bk, L * (0.5 + 0.1 * up - 0.16 * dr - 0.22 * bk), sd * (6 + 6 * splay));
      let tp = headVec(Hd, el, L * (0.5 - 0.2 * up - 0.05 * dr - 0.95 * bk) + 6 * wig, L * (0.26 + 0.22 * up - 0.62 * dr - 0.3 * bk) + 4 * wig, sd * L * (-0.1 + 0.42 * splay));
      const e2 = [el[0] + lag[0] * 0.45, el[1] + lag[1] * 0.45]; tp = [tp[0] + lag[0] * 1.25, tp[1] + lag[1] * 1.25];
      return { sd, pts: [r.slice(0, 2), L2(r, e2, 0.6), e2, L2(e2, tp, 0.5), tp], depth: r[2] };
    });
    const antDraw = (A) => { const near = A.depth > 0, L = limb(A.pts, [5.4, 3.8], 6), t = A.pts[4], tipR = 6.5;
      g.save(); path(g, L.shape); g.fillStyle = o.dark; g.fill(); g.restore();
      pen(g, L.shape, { closed: true, w: 1.5, a: near ? 0.7 : 0.55, f: 2 });
      g.save(); g.beginPath(); g.arc(t[0], t[1], tipR, 0, TAU); g.fillStyle = o.body; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(t[0] - tipR * 0.3, t[1] - tipR * 0.35, tipR * 0.35, 0, TAU); g.fill(); g.restore();
      pen(g, ellipse(t[0], t[1], tipR, tipR, 16), { closed: true, w: 1.6, a: near ? 0.75 : 0.6 }); };
    // the knot (scarf), at the side-back of the head: tails bent by the lag
    const latB = (lon) => 0.12 + 0.3 * Math.cos(lon);
    const kn = scarfOn ? Pt(-1.92, latB(-1.92) - 0.05) : null;
    const knotDraw = () => {
      const kp = [kn[0] + 4 * sgn(kn[0] - c[0]), kn[1]], sd = sgn(kn[0] - c[0]);
      const lg = [lag[0] * 0.9, lag[1] * 0.9], flut = Math.sin(P.t * 2.1) * 2;
      for (const [dx, dy, w, k] of [[30, -14, 15, 1], [26, 18, 14, 1.2]]) {
        const tip = [kp[0] + sd * dx + lg[0] * k, kp[1] + dy + lg[1] * k + flut * k], midp = [kp[0] + sd * dx * 0.5 + lg[0] * 0.4 * k, kp[1] + dy * 0.4 + lg[1] * 0.4 * k];
        const t = limb([kp, midp, tip], [8, w, 3]);
        g.save(); path(g, t.shape); g.fillStyle = o.scarf; g.fill(); g.restore();
        shadeEdge(g, t.shape, { color: o.scarfSh, alpha: 0.35, width: 6, dx: -2, dy: -3 }); pen(g, t.shape, { closed: true, w: 1.8, a: 0.78 });
      }
      g.save(); g.beginPath(); g.ellipse(kp[0], kp[1], 9, 8, 0, 0, TAU); g.fillStyle = o.scarf; g.fill(); g.clip(); pool(g, kp[0] - 3, kp[1] - 3, 4, 3, '#ffd8d0', 0.4); g.restore();
      pen(g, ellipse(kp[0], kp[1], 9, 8, 16), { closed: true, w: 1.8, a: 0.8 });
    };
    for (const A of antennae) if (A.depth <= 0) antDraw(A);
    if (kn && kn[2] < 0) knotDraw();
    fillWith(g, HEAD, F, at);
    g.save(); path(g, HEAD); g.clip();
    // the cream face: a soft heart-shaped patch on the sphere (it wraps to the profile edge)
    const faceVis = clamp((Math.cos(th) + 0.35) / 0.5);
    if (faceVis > 0.01) {
      const [ml, mc, mh, ma] = [1.0, -0.28, 0.6, 0.95], pts = [];
      for (let i = 0; i < 48; i++) { const u = i / 48 * TAU, lon = ml * Math.cos(u); let lat = mc + mh * Math.sin(u); if (Math.sin(u) > 0) lat -= 0.14 * Math.exp(-((lon / 0.28) ** 2));
        const a = clamp(wrap(th + lon), -Math.PI / 2, Math.PI / 2), la = lat + Hd.pitch, ca = Math.cos(la); let x = -RX * Math.sin(a) * ca, y = -RY * Math.sin(la); x *= 1 - 0.07 * y / RY;
        const q = rot([x, y], Hd.rot2); pts.push([c[0] + q[0], c[1] + q[1]]); }
      g.filter = 'blur(2.5px)'; g.fillStyle = rgba(o.face, ma * faceVis); path(g, smooth(pts, true, 2)); g.fill();
      if (Mc[2] > 0) { g.beginPath(); g.ellipse(Mc[0], Mc[1], mrx, mry, Hd.rot2, 0, TAU); g.fill(); }
      g.filter = 'none';
      pool(g, Mc[0] - mrx * 0.2, Mc[1] - mry * 0.3, mrx * 0.7, mry * 0.5, '#ffffff', 0.3 * faceVis);
    }
    pool(g, c[0] - 15, c[1] - 33, 0.5 * RX, 0.26 * RY, o.light, 0.5);
    pool(g, c[0] - 3, c[1] - 33, 0.16 * RX, 0.1 * RY, '#ffffff', 0.35);
    for (const s of [-1, 1]) { const q = Pt(s * 0.74, -0.36), v = q[2]; if (v > 0.12) pool(g, q[0], q[1], 0.2 * RX * Math.max(0.4, v), 0.12 * RY, o.blush, 0.5 * Math.min(1, v * 1.6) + 0.35 * P.blush); }
    g.restore();
    form(g, HEAD, { shadow: o.shadow, sa: 0.32, sw: RX * 0.32, sdx: -RX * 0.08, sdy: -RY * 0.1 });
    // the headscarf: over the crown, its front edge a band across the forehead, polka dots on the sphere
    if (scarfOn) {
      const bnd = [];
      for (let i = 0; i <= 36; i++) { const a = Math.PI / 2 - Math.PI * i / 36, lon = a - th; bnd.push(Pt(lon, latB(lon)).slice(0, 2)); }
      const far = 4 * (RX + RY), up = rot([0, -1], Hd.rot2);
      const sh = bnd.concat([[bnd[bnd.length - 1][0] + up[0] * far, bnd[bnd.length - 1][1] + up[1] * far], [bnd[0][0] + up[0] * far, bnd[0][1] + up[1] * far]]);
      const big = HEAD.map(([x, y]) => [c[0] + (x - c[0]) * 1.035, c[1] + (y - c[1]) * 1.035 - 1]);
      g.save(); path(g, big); g.clip(); path(g, sh); g.clip();
      g.fillStyle = o.scarf; g.fillRect(c[0] - 3 * RX, c[1] - 3 * RY, 6 * RX, 6 * RY);
      pool(g, c[0] - RX * 0.3, c[1] - RY * 0.75, RX * 0.6, RY * 0.3, '#ffe0dc', 0.32);
      g.fillStyle = rgba(o.dot, 0.94);
      if (dots) for (let la = 0.2; la < 1.5; la += 0.24) for (let lo = -3.2; lo < 3.2; lo += 0.36 / Math.cos(Math.min(1.3, la))) {
        const q = Pt(lo + (Math.round(la / 0.24) % 2) * 0.18, la); if (q[2] > 0.05) { g.beginPath(); g.ellipse(q[0], q[1], 3.8 * (0.4 + 0.6 * q[2]), 3.8 * (0.5 + 0.5 * Math.cos(la)), Hd.rot2, 0, TAU); g.fill(); } }
      g.restore();
      g.save(); path(g, big); g.clip(); path(g, sh); g.clip(); shadeEdge(g, big, { color: o.scarfSh, alpha: 0.32, width: RX * 0.3, dx: -6, dy: -8 }); g.restore();
      pen(g, bnd, { w: 2.3, a: 0.8, seed: 43, f: 1.5 });
    }
    pen(g, HEAD, { closed: true, w: 2.6, a: 0.82, f: 2, seed: 41 });
    // eyes: two small buttons, the SAME size, always
    const R0 = 0.14 * RX, big = clamp(P.big);
    for (const s of [-1, 1]) { const q = Pt(s * 0.5, -0.02 + 0.1 * P.lookUp - 0.06 * P.lookDown), a = vis(q); if (a <= 0) continue;
      const E = { open: clamp(P.eye), big, happy: P.happy, cres: P.cres, dx: -(P.glance * 0.3 + P.look * 0.32) * R0 * sgn(Math.sin(th) || 1), dy: -P.lookUp * 2.5 + P.lookDown * 2 };
      g.save(); g.globalAlpha *= a; g.translate(q[0], q[1]); g.rotate(Hd.rot2); eyeDraw(g, R0, E); g.restore(); }
    // the one-piece mouth
    { const mq = Pt(0, -0.48, 0.96), a = vis([0, 0, Math.cos(th) + 0.25]); if (a > 0) {
        const mp = [Mc[0] - mrx * 0.3 * Math.sin(th), Mc[1] + mry * 0.2];
        g.save(); g.globalAlpha *= a; g.translate(mp[0], mp[1]); g.rotate(Hd.rot2);
        mouthDraw(g, 0, 0, 0.36 * RX * P.mW, 0.5 + 0.5 * Math.abs(Math.cos(th * 0.9)), { open: P.mouth, smile: P.smile, oo: P.oo, narrow: P.narrow }); g.restore(); void mq; } }
    if (kn && kn[2] >= 0) knotDraw();
    if (hat === 'leaf') leafCap(g, Hd, Pt);
    if (hat === 'daisy') daisy(g, Hd, Pt, true);
    for (const A of antennae) if (A.depth > 0) antDraw(A);
    if (hat === 'daisy') daisy(g, Hd, Pt, false);
  }
  // a tiny leaf cap over the crown, its tip forward, a curly stem at the back (look.hat 'leaf')
  function leafCap(g, Hd, Pt) {
    const c = Hd.c, f = Pt(0, 0.2), b = Pt(Math.PI, 0.2), dir = clamp((c[0] - f[0]) / (RX * 0.6), -1, 1) || 0, fs = dir >= 0 ? 1 : -1, w = Math.max(0.45, Math.abs(dir));
    const lc = o.leaf || '#7fa04a', ld = o.leafDark || '#4e6a2a';
    g.save(); g.translate(c[0], c[1]); g.rotate(Hd.rot2); g.scale(fs, 1);   // head space, the tip toward the way she faces (-x when facing left)
    const top = -RY, L = RX * 0.95 * w + 12;
    const cap = smooth([[-L * 0.95, top + 24], [-L * 0.6, top - 6], [0, top - 14], [L * 0.55, top - 4], [L * 0.75, top + 14], [L * 0.35, top + 8], [-L * 0.3, top + 10]], true, 6);
    g.save(); path(g, cap); g.fillStyle = lc; g.fill(); g.clip();
    pool(g, -L * 0.2, top - 6, L * 0.5, 8, '#e8f0b0', 0.4); pool(g, L * 0.2, top + 10, L * 0.6, 8, ld, 0.35); g.restore();
    pen(g, [[-L * 0.85, top + 20], [-L * 0.3, top - 2], [L * 0.3, top + 2]], { w: 1.3, a: 0.55 });
    for (const u of [-0.5, -0.1, 0.25]) pen(g, [[L * u, top + 2 - 6 * (1 - Math.abs(u))], [L * (u + 0.14), top - 8 + 2 * Math.abs(u)]], { w: 1, a: 0.45 });
    pen(g, cap, { closed: true, w: 1.9, a: 0.8 });
    // the stem: a little curl at the back
    const st = [[L * 0.5, top - 2], [L * 0.62, top - 16], [L * 0.52, top - 26], [L * 0.42, top - 20]];
    penLine(g, smooth(st, false, 6), { color: ld, w: 3.2, alpha: 0.9, seed: 5 });
    g.restore();
  }
  // a little daisy tucked behind the near antenna (look.hat 'daisy'): pass 1 draws it when it is behind the antenna root
  function daisy(g, Hd, Pt, behind) {
    const qa = Pt(-1.0, 0.55), qb = Pt(1.0, 0.55), q = qa[2] >= qb[2] ? qa : qb;
    if (q[2] < 0.05 || behind !== (q[2] < 0.35)) return;
    const pc = o.petal || '#fbf6ea', hc = o.heart || '#f0c040', r = 9, ks = (o.daisyR || 9) / 9;
    g.save(); g.translate(q[0], q[1] - 6 * ks); g.rotate(Hd.rot2 - 0.3); g.scale(ks, ks);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, pe = ellipse(Math.cos(a) * r, Math.sin(a) * r, 8, 4, 12, a);
      g.save(); path(g, pe); g.fillStyle = pc; g.fill(); g.restore(); pen(g, pe, { closed: true, w: 1, a: 0.55 }); }
    g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fillStyle = hc; g.fill(); pool(g, -2, -2, 3, 2, '#fff8c0', 0.6);
    pen(g, ellipse(0, 0, 6, 6, 14), { closed: true, w: 1.3, a: 0.7 });
    g.restore();
  }

  // a tiny soft cushion under her head (asleep)
  function cushionDraw(g, R) {
    const c = R.Hd.c, cx = c[0] + 4, top = c[1] + RY * 0.62, bot = 3, rx = 62;
    const PL = smooth([[cx - rx, bot - 5], [cx - rx - 6, (top + bot) / 2], [cx - rx + 8, top + 3], [cx, top - 5], [cx + rx - 8, top + 3], [cx + rx + 6, (top + bot) / 2], [cx + rx, bot - 5], [cx, bot + 2]], true, 6);
    g.save(); path(g, PL); g.fillStyle = '#efe0c8'; g.fill(); g.clip(); pool(g, cx - 16, top + 10, 40, 10, '#ffffff', 0.55); pool(g, cx, bot - 6, rx, 10, '#c8ad80', 0.35); g.restore();
    shadeEdge(g, PL, { color: '#8a6a48', alpha: 0.4, width: 10, dx: -3, dy: -4 });
    pen(g, PL, { closed: true, w: 1.9, a: 0.62, wob: 0.8 });
    g.save(); g.setLineDash([4, 5]); g.strokeStyle = 'rgba(138,106,72,0.5)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(cx, (top + bot) / 2, rx - 10, Math.max(2, (bot - top) / 2 - 6), 0, 0, TAU); g.stroke(); g.restore();
  }
  // ---------------------------------------------------------------- compose
  function paint(g, R) {
    g.save(); if (KS !== 1) g.scale(KS, KS);
    const L = R.legs, A = R.arms, curl = R.raw.curlK;
    const legsOrd = [L.near, L.far].sort((a, b) => a.depth - b.depth);
    if (curl > 0.3) { g.save(); g.globalAlpha *= clamp((curl - 0.3) / 0.4); cushionDraw(g, R); g.restore(); }
    for (const l of legsOrd) if (!(curl > 0.5 && l === L.near)) legDraw(g, R, l);
    const armsOrd = [A.near, A.far].sort((a, b) => a.depth - b.depth);
    const highArm = (a) => a.up > 40 && (R.raw.carry > 0.3 || R.raw.call > 0.3 || R.raw.danceAmt > 0.3 || R.raw.welcome > 0.3 || R.raw.point > 0.3);
    if (R.seed) drawSeed(g, R.seed.c[0], R.seed.c[1], R.seed.r, R.seed.rt);   // behind the head: the antennae bob in front of it
    for (const a of armsOrd) if (a.depth < -0.02 && !(curl > 0.5)) armDraw(g, R, a);
    if (curl > 0.5) armDraw(g, R, A.far);
    bodyDraw(g, R);
    if (curl > 0.5) legDraw(g, R, L.near);   // asleep on her side: the upper leg lies over her, knee gently bent
    for (const a of armsOrd) if (a.depth >= -0.02 && !highArm(a) && !(curl > 0.5)) armDraw(g, R, a);
    if (curl > 0.5) armDraw(g, R, A.near);   // asleep: her hand tucked under her cheek, peeking out on the cushion
    headDraw(g, R);
    for (const a of armsOrd) if (a.depth >= -0.02 && highArm(a)) armDraw(g, R, a);
    if (R.bowl) drawBowl(g, R.bowl.c[0], R.bowl.c[1] - 6, R.bowl.w);
    if (R.raw.shakeD > 0.25) drops(g, R);
    g.restore();
  }
  // shaking dry: little water drops flung out round her (each one grows, flies out and shrinks away)
  function drops(g, R) {
    const k = clamp((R.raw.shakeD - 0.25) / 0.4), c = L2(R.Fr.T, R.Hd.c, 0.45), t = R.raw.t;
    for (let i = 0; i < 9; i++) { const u = fr(t * 1.6 + i / 9), a = -Math.PI / 2 + (hash(i, 7) - 0.5) * 3.4, d = 70 + 90 * u, r = 5.5 * Math.sin(Math.PI * u) * k;
      if (r < 0.6) continue; const x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d * 0.8 + 30 * u * u;
      g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, -r * 1.6); g.quadraticCurveTo(r, 0, 0, r); g.quadraticCurveTo(-r, 0, 0, -r * 1.6);
      g.fillStyle = '#bfe0f0'; g.fill(); g.strokeStyle = rgba('#4a7a9a', 0.7); g.lineWidth = 1.3; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(-r * 0.3, -r * 0.2, r * 0.3, 0, TAU); g.fill(); g.restore(); }
  }
  const toCaller = (p, o2 = {}) => { const k = KS; if (o2.x === undefined && o2.y === undefined && o2.scale === undefined && o2.face === undefined) return { x: p[0] * k, y: p[1] * k };
    const f = o2.face ?? 1, s = (o2.scale ?? 1) * k; return { x: (o2.x ?? 0) + f * s * p[0], y: (o2.y ?? 0) + s * p[1] }; };
  return {
    STRIDE: STRIDE * KS, scale: KS, height: 217 * KS, sibling: sib, colors: o,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawAt(g, poseFn, t, o2 = {}) { paint(g, rigAt(poseFn, t, o2)); },
    feet(st = {}, o2) { const R = rigFromState(st); return ['far', 'near'].map((n) => ({ ...toCaller(R.legs[n].p, o2), planted: R.legs[n].planted })); },
    feetAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return ['far', 'near'].map((n) => ({ ...toCaller(R.legs[n].p, o2), planted: R.legs[n].planted })); },
    headAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.Hd.c, o2); },
    eyeAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); const a = headPt(R.Hd, -0.5, -0.02), b = headPt(R.Hd, 0.5, -0.02); return toCaller(L2(a, b, 0.5), o2); },
    mouthAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R.Hd, 0, -0.48, 0.96), o2); },
    noseAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(headPt(R.Hd, 0, -0.2, 1.02), o2); },
    handAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.arms.near.H, o2); },
    handsAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return [toCaller(R.arms.far.H, o2), toCaller(R.arms.near.H, o2)]; },
    seedAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); if (!R.seed) return null; return { ...toCaller(R.seed.c, o2), r: R.seed.r * KS * (o2.scale ?? 1) }; },
    shadow(g, st = {}) { const lie = ease(clamp(Math.max(st.curl || 0, st.heap || 0, st.sit || 0)));
      g.save(); g.scale(KS, KS); pool(g, 28 + 10 * lie, 2, 92 + 20 * lie, 12 + 4 * lie, '#5a4630', 0.4); pool(g, 20, 0, 60, 6, '#4a3622', 0.3); g.restore(); },
  };
}
// Pip's little bed (The Dove and the Ant): half a walnut shell for a cradle with a soft rose-petal quilt. Draw 'back'
// before her and 'front' after her, at the same root, with curl: 1, sleep: 1 (she lies with her head on the cushion at the
// left, the quilt over her tummy and legs). Units = the ant's (scale with her).
const BED_IN = smooth([[-176, -6], [-182, -44], [-150, -78], [0, -92], [150, -80], [178, -46], [172, -6], [0, 4]], true, 6);
const BED_RIM = smooth([[-186, -30], [-120, -20], [0, -16], [120, -20], [182, -30], [176, -4], [120, 12], [0, 18], [-120, 12], [-180, -10]], true, 6);
const QUILT = smooth([[-36, -60], [-10, -96], [40, -110], [100, -102], [142, -70], [150, -36], [90, -24], [10, -24], [-34, -32]], true, 6);
export function drawAntBed(g, part, x = 0, y = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (part === 'back') {
    g.save(); path(g, BED_IN); g.fillStyle = '#7a4e2a'; g.fill(); g.clip(); pool(g, 0, -20, 150, 40, '#4a2a12', 0.5); pool(g, -40, -70, 90, 16, '#c08a58', 0.4); g.restore();
    pen(g, BED_IN, { closed: true, w: 2.2, a: 0.7 });
  } else {
    g.save(); path(g, QUILT); g.fillStyle = '#f2b8b4'; g.fill(); g.clip(); pool(g, 40, -84, 70, 18, '#fde2dc', 0.7); pool(g, 80, -36, 80, 14, '#c87a7a', 0.35);
    for (const [qx, qy] of [[20, -70], [70, -80], [110, -56], [50, -44]]) pool(g, qx, qy, 7, 5, '#ffffff', 0.55); g.restore();
    shadeEdge(g, QUILT, { color: '#8a4a4a', alpha: 0.35, width: 12, dx: -3, dy: -4 });
    g.save(); g.setLineDash([5, 5]); g.strokeStyle = 'rgba(150,80,80,0.6)'; g.lineWidth = 1.4; path(g, QUILT.map(([qx, qy]) => [20 + (qx - 20) * 0.88, -62 + (qy + 62) * 0.8])); g.stroke(); g.restore();
    pen(g, QUILT, { closed: true, w: 2, a: 0.72 });
    g.save(); path(g, BED_RIM); g.fillStyle = '#b07a48'; g.fill(); g.clip(); pool(g, -30, -24, 150, 12, '#e0b07a', 0.6); pool(g, 20, 12, 170, 12, '#5a3418', 0.45);
    for (let k = -5; k <= 5; k++) pen(g, [[k * 32 - 8, -26], [k * 32 + 4, -8], [k * 32 - 4, 12]], { w: 1.2, a: 0.35, weight: (t) => Math.sin(Math.PI * t) }); g.restore();
    pen(g, BED_RIM, { closed: true, w: 2.4, a: 0.8 });
  }
  g.restore();
}
