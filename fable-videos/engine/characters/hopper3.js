// hopper3: the merry, music-loving Grasshopper of "The Ant and the Grasshopper", in the approved DESIGN C "Little Sprout"
// (fables/_ag/design.js, HOP.C: bright lime, a round head with the forward-and-down sloping face and the pale muzzle, a
// cheek-plate line, two separate antennae with soft round tips, the saddle "jacket" over the shoulders, the folded wings
// lying back as coat tails, a red bow tie and a little fiddle): the HEAD, face and props are design C's.
// BODY (owner's body gate, fables/_hopbody, option B "Little Gentleman"): an upright chubby pear body with a pale belly,
// the saddle collar over the shoulders, the folded wings as two short tailcoat tails, two short sturdy person-like legs
// (thigh + shin + a round foot, a little knee bump), soft tapered arms with round hands. He sleeps like a little person
// (curl: lying back on a soft cushion, hands folded on his tummy, knees bent), never tummy-down.
// Same picture book as fox3 / hare3 / ant3: small solid button eyes (both the same size, always, one highlight, no lids,
// lashes or brows), rosy cheeks, a one-piece mouth (no teeth, no mandibles), no spikes or hairs, two arms with soft round
// hands, two legs.
//
// Engineering ("3" standard, ant3 conventions):
//  - the body turns in 3D: side axis X (back = +), up/down Y, lateral Z (near side = +), projected x = X*sx + Z*cz.
//    `turn` swings him through the FRONT view (0.5) to facing right (1).
//  - the head is the design's head on a sphere: eyes, muzzle, mouth, cheeks, the cheek-plate line and the antenna roots are
//    points on it, projected with the head yaw; pitch slides them over the sphere; roll tilts it.
//  - legs: hip -> knee -> ankle solved by 2-bone IK in the SIDE plane (the knee bends forward like a person's, and is
//    foreshortened properly in the turn), then projected. Gaits are distance-driven (feet planted in the world: no
//    sliding); a little lifted step home when a gait eases in or out.
//  - arms: shoulder -> elbow -> soft round hand (2-bone IK) to targets blended from the action weights; the fiddle and the
//    bow are placed from the head (fiddle under the chin) and the bow always crosses the strings at the bridge.
//  - springs (rig3): drawAt(..., { since }) sees the head through a damped spring; the antennae (middle and tip), the
//    coat-tail wings and the scarf tail are bent by the underdamped lag of the head / body: they bob and lag on every hop
//    and overshoot a little when he lands or stops.
//  - props drawn by the rig: the fiddle and bow, a blade of grass (grassNose), a snowflake (snowflake), a striped scarf
//    (scarf), a thistledown blanket (blanket), a soup bowl (bowl), a soup moustache (moustache), a crinkly leaf sledge
//    (leaf). The scenery supplies the grass stalk (seatAt) and the buttercup.
//
// FACING: drawn facing LEFT (like the design), feet on the ground at y = 0. Standing: head top ~330 up, antenna tips ~395.
// Caller units = the design's. Story scale: the Ant (ant3) at ~0.58x his scale is about a third of his height (her
// head top 217 * 0.58 = 126 against his ~330 + antennae). Mirror with scale(-1, 1) to face right, or use turn: 1.
// Walking and hopping move the root LEFT.
//
//   const hop = makeHopper3(res, seed)
//   hop.draw(g, st) / hop.drawAt(g, poseFn, t, { since })      follow-through on head, antennae, wings, scarf
//   STRIDE (walk: little steps)  walk (cycles) = distance / STRIDE; move the root LEFT by exactly that distance
//   HOP_STRIDE (hop)             hop (cycles)  = distance / HOP_STRIDE; same rule
//   walkRest(p) / hopRest(p)     the next phase >= p where both feet are planted (stop the distance there, then ease
//                                walkAmt / hopAmt 1 -> 0 over ~0.3 s)
//   hop.feetAt(poseFn, t, o)     -> [far, near] {x, y, planted}
//   hop.headAt / eyeAt / mouthAt / noseAt / handAt / handsAt / fiddleAt / seatAt (poseFn, t, o) -> {x, y}
//        handsAt -> [far, near]; fiddleAt -> {x, y, ang} the fiddle body centre; seatAt -> the underside of his bottom
//        (put the top of the grass stalk there when perching); noseAt: the tip of the muzzle (snowflake, grass blade)
//        o = { x, y, scale, face, since }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//   hop.shadow(g, st)            soft ground shadow (draw first; none while perching)
//   hop.height, STRIDE, HOP_STRIDE
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once)
//   t, life 0..1 (idle: breathing, blinks, glances, antenna twitches), eye 0..1, blink 0..1, noBlink
//   mouth 0..1      talk / sing / lip-sync: the one-piece mouth opens (a D-shaped open smile, a pink tongue)
//   smile -0.4..1   (default 0.6)
//   expressions (weights): happy (closed smiling crescents), laugh (eyes shut, mouth wide, shaking), surprise (round eyes,
//          a little 'o', antennae up), delighted (round shining eyes, a big open smile, antennae up, a little bounce),
//          sheepish (sorry: crescent eyes looking down and aside, head dipped, a small smile, pink cheeks, antennae
//          drooping), sleepy (heavy half-open eyes), bliss (eyes closed, a soft smile: playing), shiver (a small quick
//          tremble, shoulders up, hugging himself, a brave little smile; gentle, not miserable), pinkNose 0..1 (a nose
//          as pink as a berry)
//   look -1..1, lookUp 0..1, lookDown 0..1, headTilt rad (+ nose up), headRoll rad, headTurn -1..1, headX / headY
//   turn 0..1       0 facing left (the design's 3/4), 0.5 the FRONT view, 1 facing right
//   lean rad        extra forward lean of the body
//   GAITS: walk (cycles) + walkAmt: little steps; hop (cycles) + hopAmt: the springy hop (a crouch, a push off both
//          legs, a short bouncy flight with the feet tucked, a squashy landing); dance (cycles) + danceAmt: stepping and
//          bobbing in place (with fiddle + play: dancing while fiddling)
//   ARMS / ACTIONS (weights): hold (the design's pose: the fiddle held down by its neck in the near hand),
//          fiddle (the fiddle up under his chin, far hand on the neck, bow in the near hand), play 0..1 (sawing the bow,
//          the body swaying, head tilted, eyes closed blissfully; playRate Hz (default 1.1); playBliss 0..1 (default 1)
//          lets him play with his eyes open), sing (arms out, head up: singing / talking), wave, scratch (near hand
//          scratching the back of his head: "Um... I don't have a cupboard!"), knock (knocking on a door ahead; knockRate),
//          callDown (leaning down, a hand by his mouth, calling to the ant below), balance (arms out: grass on his nose),
//          bowl 0..1 (the soup bowl in both hands), slurp 0..1 (the bowl raised to his mouth), wheee (arms flung up),
//          relax (arms down by his sides)
//   POSTURES: perch 0..1 (sitting on top of a tall grass stalk: the seat is seatAt; legs folded grasshopper-style, feet swinging a little),
//          sit 0..1 (sitting on the ground, knees up), lie 0..1 (lying back, snoozing in a buttercup with his feet sticking
//          up; hands behind his head), sled 0..1 (crouched on the leaf sledge, arms up "Wheee!" (wheee default 1 there);
//          leaf draws the leaf), curl 0..1 (asleep like a little person: lying back on a cushion (drawn by the rig), hands on his tummy), sleep 0..1 (eyes
//          closed, slow deep breathing; use with curl / lie)
//   PROPS / OPTIONS: scarf (red-and-cream striped scarf, the bow tie hidden), bowtie (default 1), noFiddle, blanket 0..1
//          (wrapped in a thistledown blanket; use with sit + bowl), moustache (a soup moustache), leaf (the leaf sledge),
//          grassNose 0..1 (a blade of grass balanced on his nose; with balance), snowflake 0..1 (a snowflake on his nose)
//   PHASES: flop (~1.6 s: the grass blade wobbles, tips and flops over his eyes; it stays there while grassNose stays on),
//          achoo (~1.4 s: "ah... ah..." head back, then a tiny "choo!"; the snowflake puffs off), wake (~1 s: eyes pop open,
//          antennae spring up, a little jump of surprise), nod (~0.8 s)
import { pool, smooth, bbox, sprite, drawSprite, shadeEdge, rgba, mix, clamp, lerp, ease,
  penLine, looseWash, blooms, soften, path, ellipse } from '../watercolor.js';
import { INK } from './kit.js';
import { TAU, fr, bell, glance, event, kernel, makeFilter, ik2, rot, hash } from './rig3.js';

// HOP.C's colours
const COL = { body: '#86b934', light: '#cfe67e', shadow: '#3c6318', belly: '#f2dc6c', wing: '#5f9a2e', wingL: '#a6d062', stripe: '#41761e',
  face: '#eef0a8', blush: '#f08c76', dark: '#4a7c22', jacket: '#5c9a2c', trim: '#f2dc6c', bow: '#c9503e',
  scarf: '#d0604a', scarf2: '#f3e7cc', scarfSh: '#5a1a12', fluff: '#f3e3c2', fluffSh: '#b09670' };
export const HOPPER3_COLORS = COL;
const RX = 58, RY = 52, CH = 1.14;                  // head radii (a touch rounder than the design's 56 / 50); chub
// BODY: design B "Little Gentleman" (fables/_hopbody/design.js BUILDS.b): an upright pear body, a saddle collar over the
// shoulders, short tailcoat wings, two short sturdy person-like legs with a little knee bump. Side coords rel. the pivot
// pv (the design's root, the middle of his hips; X back +, Y down).
const JP = [2, -112];                               // the collar centre rel. the pivot
const HD = [-26, -72];                              // the head centre rel. the collar
const SPINE = [[-8, -120], [-6, -98], [-2, -64], [2, -30], [4, -6]], SPW = [46, 70, 112, 126, 88];   // the pear (top -> bottom), widths
const SPW_S = (() => { const o = [], n = SPW.length - 1; for (let k = 0; k <= 16; k++) { const x = k / 16 * n, i = Math.min(n - 1, Math.floor(x)), u = x - i;
  const p0 = SPW[Math.max(0, i - 1)], p1 = SPW[i], p2 = SPW[i + 1], p3 = SPW[Math.min(n, i + 2)];
  o.push(0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u)); } return o; })();
const TAILS = [[22, -96], [44, -64], [56, -26], [58, 10], [52, 40]], TAILW = [14, 22, 26, 20, 6];
const HIP = [2, -10];                               // the hip joints rel. the pivot (inside the round bottom)
const L1 = 36, L2 = 40;                             // thigh, shin: short and sturdy
const ARM_A = 36, ARM_B = 34, KA = 0.81;            // upper arm, forearm; KA scales the action targets (they were set for longer arms)
export const STRIDE = 50;                           // caller units per walk cycle (two little steps)
export const HOP_STRIDE = 110;                      // caller units per hop
const WALK_D = 0.6, HOP_D = 0.36;                   // stance fractions
export const walkRest = (p) => Math.ceil(p - 0.05 - 1e-6) + 0.05;
export const hopRest = (p) => Math.ceil(p - HOP_D / 2 - 1e-6) + HOP_D / 2;

const L2p = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sgn = (x) => (x < 0 ? -1 : 1);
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
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), left: Lf, right: Rt, line: c, n, open: (k) => Lf.slice(Math.floor(n * k)).concat(tip, Rt.slice(Math.floor(n * k)).reverse()) };
}
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// the series button eye (ant3): a small solid dark button, one soft highlight. Same R for both eyes, always.
function eyeDraw(g, R, E) {
  const open = clamp(E.open * (1 + 0.3 * E.big), 0, 1);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (E.happy > 0.5 && open > 0.02) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = Math.max(2.2, R * 0.3); g.beginPath(); g.arc(0, R * 0.8, R * 1.25, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
  if (E.squeeze > 0.5) { g.strokeStyle = rgba(INK, 0.88); g.lineWidth = Math.max(2.2, R * 0.3); const s = E.sd || 1; g.beginPath(); g.moveTo(-R * 0.9 * s, -R * 0.7); g.lineTo(R * 0.6 * s, 0); g.lineTo(-R * 0.9 * s, R * 0.7); g.stroke(); g.restore(); return; }
  if (open < 0.14) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(2.1, R * 0.27); g.beginPath(); g.arc(0, -R * 0.7, R * 1.25, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); g.restore(); return; }
  const Rb = R * (1 + 0.18 * E.big), ry = Rb * 1.08 * (0.35 + 0.65 * open), dx = E.dx || 0, dy = E.dy || 0, cres = clamp(E.cres);
  g.save(); g.beginPath(); g.rect(-3 * Rb, -3 * Rb, 6 * Rb, 6 * Rb);
  if (cres > 0.01) { const c = 0.42 * cres; g.moveTo(-2 * Rb, 2 * Rb); g.lineTo(-2 * Rb, Rb * (1.3 - 1.6 * c)); g.quadraticCurveTo(0, -Rb * (1.6 * c - 0.2), 2 * Rb, Rb * (1.3 - 1.6 * c)); g.lineTo(2 * Rb, 2 * Rb); g.closePath(); }
  g.clip('evenodd');
  const ig = g.createRadialGradient(dx - 2, dy - 3, 1, dx, dy, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
  g.fillStyle = ig; g.beginPath(); g.ellipse(dx, dy, Rb, ry, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(dx + Rb * (E.hx ?? -0.3), dy - ry * 0.36, Math.max(1.6, Rb * 0.3), 0, TAU); g.fill();
  if (E.big > 0.4) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(dx + Rb * 0.3, dy + ry * 0.3, Math.max(1, Rb * 0.13), 0, TAU); g.fill(); }
  g.restore();
  g.restore();
}
// the one-piece mouth (ant3's)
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
// the little fiddle (the design's): local, the neck points to -x, the body centred on 0
function drawFiddle(g, x, y, ang, s = 1, mx = 1) {
  g.save(); g.translate(x, y); g.scale(mx, 1); g.rotate(ang); g.scale(s, s);
  const B = smooth([[30, 0], [28, -14], [18, -18], [8, -13], [0, -9], [-6, -12], [-16, -14], [-24, -8], [-26, 0], [-24, 8], [-16, 14], [-6, 12], [0, 9], [8, 13], [18, 18], [28, 14]], true, 4);
  g.save(); path(g, B); g.fillStyle = '#b0642a'; g.fill(); g.clip(); pool(g, 4, -8, 26, 10, '#f0b070', 0.7); pool(g, 10, 12, 26, 8, '#6a3010', 0.45); g.restore();
  pen(g, B, { closed: true, w: 1.8, a: 0.8 });
  g.fillStyle = rgba(INK, 0.6); for (const sy of [-1, 1]) { g.save(); g.translate(2, sy * 6); g.rotate(0.1 * sy); g.beginPath(); g.ellipse(0, 0, 5, 1.1, 0, 0, TAU); g.fill(); g.restore(); }
  const nk = [[-22, -2.6], [-62, -2.2], [-62, 2.2], [-22, 2.6], [18, 3], [18, -3]];
  g.save(); path(g, nk); g.fillStyle = '#3a2418'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.arc(-67, 0, 5.2, 0, TAU); g.fillStyle = '#8a4c20'; g.fill(); g.restore(); pen(g, ellipse(-67, 0, 5.2, 5.2, 12), { closed: true, w: 1.3, a: 0.75 });
  g.strokeStyle = 'rgba(250,240,220,0.8)'; g.lineWidth = 0.7; for (const sy of [-1.2, 1.2]) { g.beginPath(); g.moveTo(20, sy); g.lineTo(-62, sy * 0.8); g.stroke(); }
  g.fillStyle = '#e8d0a0'; g.fillRect(9, -6, 2.4, 12);
  g.restore();
}
function drawBow(g, a, b) {
  pen(g, [a, b], { w: 2.6, a: 0.85, weight: () => 1 });
  g.save(); g.strokeStyle = 'rgba(250,240,220,0.85)'; g.lineWidth = 1; g.beginPath(); const n = [b[1] - a[1], a[0] - b[0]], d = Math.hypot(...n) || 1;
  g.moveTo(a[0] + n[0] / d * 3, a[1] + n[1] / d * 3); g.lineTo(b[0] + n[0] / d * 3, b[1] + n[1] / d * 3); g.stroke(); g.restore();
  g.save(); g.fillStyle = '#3a2418'; g.beginPath(); g.arc(a[0], a[1], 3.2, 0, TAU); g.fill(); g.restore();
}
// a little wooden bowl of warm seed soup (ant3's)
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
// a tiny six-armed snowflake
function drawSnowflake(g, x, y, r, a = 0, al = 1) {
  g.save(); g.globalAlpha *= al; g.translate(x, y); g.rotate(a); g.lineCap = 'round';
  g.fillStyle = 'rgba(200,225,245,0.55)'; g.beginPath(); g.arc(0, 0, r * 0.75, 0, TAU); g.fill(); g.strokeStyle = 'rgba(90,120,160,0.85)'; g.lineWidth = 3.4; for (let i = 0; i < 6; i++) { const q = rot([0, -r], i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(q[0], q[1]); g.stroke(); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const q = rot([0, -r], i * TAU / 6), m = rot([0, -r * 0.55], i * TAU / 6);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(q[0], q[1]); g.stroke();
    for (const s of [-1, 1]) { const b = rot([0, -r * 0.3], i * TAU / 6 + s * 0.7); g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(m[0] + b[0], m[1] + b[1]); g.stroke(); } }
  g.restore();
}
// the leaf sledge: a big crinkly autumn leaf lying under him, its front tip curled up (facing left: the front is -x)
function drawLeaf(g, cx, y, w, mx, part = 'back') {
  g.save(); g.translate(cx, y); g.scale(mx, 1);
  // a big crinkly autumn leaf, a shallow boat with the front (-x) curled right up like a toboggan
  const col = '#d98a3a', sh = '#6a3010';
  if (part === 'back') {
    const L = smooth([[w * 0.5, -w * 0.05], [w * 0.36, -w * 0.12], [0, -w * 0.13], [-w * 0.3, -w * 0.12], [-w * 0.44, -w * 0.18], [-w * 0.5, -w * 0.3], [-w * 0.42, -w * 0.36], [-w * 0.56, -w * 0.34],
      [-w * 0.6, -w * 0.2], [-w * 0.48, -w * 0.04], [-w * 0.3, 0.01 * w], [0, 0.02 * w], [w * 0.3, 0], [w * 0.46, -w * 0.01]], true, 5);
    g.save(); path(g, L); g.fillStyle = mix(col, '#7a3a10', 0.25); g.fill(); g.clip(); pool(g, 0, -w * 0.08, w * 0.4, w * 0.05, '#f0b060', 0.4); g.restore();
    shadeEdge(g, L, { color: sh, alpha: 0.35, width: 10, dx: -3, dy: -4 }); pen(g, L, { closed: true, w: 2.1, a: 0.8 });
    // the midrib and veins inside
    pen(g, smooth([[w * 0.48, -w * 0.06], [0, -w * 0.08], [-w * 0.4, -w * 0.12], [-w * 0.5, -w * 0.28]], false, 5), { w: 1.6, a: 0.5, weight: (t) => Math.sin(Math.PI * t) });
  } else {
    // the near rim (over his bottom and feet) and the curled front lip
    const rim = smooth([[w * 0.52, -w * 0.06], [w * 0.3, -w * 0.035], [0, -w * 0.03], [-w * 0.3, -w * 0.04], [-w * 0.46, -w * 0.12], [-w * 0.56, -w * 0.3], [-w * 0.5, -w * 0.38], [-w * 0.44, -w * 0.36],
      [-w * 0.5, -w * 0.3], [-w * 0.44, -w * 0.16], [-w * 0.3, -w * 0.08], [0, -w * 0.05] , [w * 0.3, -w * 0.02], [w * 0.5, w * 0.02], [w * 0.3, w * 0.035], [0, w * 0.04], [-w * 0.3, w * 0.03], [-w * 0.5, -w * 0.05]], true, 4);
    const body = smooth([[w * 0.52, -w * 0.05], [w * 0.3, -w * 0.06], [0, -w * 0.07], [-w * 0.3, -w * 0.075], [-w * 0.47, -w * 0.14], [-w * 0.58, -w * 0.29], [-w * 0.52, -w * 0.4], [-w * 0.42, -w * 0.38],
      [-w * 0.47, -w * 0.32], [-w * 0.56, -w * 0.18], [-w * 0.48, -w * 0.02], [-w * 0.3, w * 0.04], [0, w * 0.05], [w * 0.3, w * 0.035], [w * 0.5, w * 0.01]], true, 4);
    void rim;
    g.save(); path(g, body); g.fillStyle = col; g.fill(); g.clip(); pool(g, -w * 0.1, 0, w * 0.4, w * 0.03, '#f4c070', 0.6); pool(g, -w * 0.52, -w * 0.22, w * 0.06, w * 0.12, '#f4c070', 0.5); pool(g, w * 0.3, w * 0.02, w * 0.3, w * 0.03, '#a8501e', 0.4); g.restore();
    shadeEdge(g, body, { color: sh, alpha: 0.35, width: 8, dx: -2, dy: -3 }); pen(g, body, { closed: true, w: 2.1, a: 0.8 });
    for (const x of [0.32, 0.1, -0.14, -0.34]) pen(g, [[w * x, w * 0.035], [w * (x - 0.05), -w * 0.02]], { w: 1.3, a: 0.45 });
  }
  g.restore();
}

// ---------------------------------------------------------------- postures (side coordinates)
//   pv: the pivot (hip centre) [X, Y] in the root frame, lean: body lean (+ forward), ab: the abdomen swung back (+),
//   fN / fF: feet [X, Y], kh: knee hint [X, Y] in the side plane, fz: feet spread (Z), roll / pitch: the head,
//   hh: head offset rel. the jacket [X, Y] added to HD, planted: the feet are on the ground
const POSE = {
  STAND: { pv: [4, -74], lean: 0, fN: [-4, -12], fF: [10, -12], kh: [-1, -0.2], roll: 0, pitch: 0, hh: [0, 0] },
  // on the stalk top like a stool: his round bottom on the seat, knees forward, feet tucked round the stalk just below
  PERCH: { pv: [4, -74], lean: -0.03, fN: [-10, -8], fF: [22, -12], kh: [-1, -0.3], roll: 0, pitch: 0.02, hh: [0, 0] },
  SIT: { pv: [8, -40], lean: -0.06, fN: [-58, -12], fF: [-46, -12], kh: [-0.2, -1], roll: 0, pitch: 0, hh: [0, 0] },
  // lying back in the buttercup, hands behind his head, feet up over the rim
  LIE: { pv: [28, -50], lean: -1.05, fN: [-82, -140], fF: [-66, -150], kh: [1, -1], roll: -0.05, pitch: 0.2, hh: [0, 6] },
  // sitting in the leaf toboggan, knees up, leaning back
  SLED: { pv: [24, -44], lean: -0.4, fN: [-92, -50], fF: [-80, -54], kh: [0, -1], roll: 0, pitch: 0.1, hh: [0, 0] },
  // asleep like a little person: lying back on a soft cushion, hands folded on his tummy, knees gently bent
  CURL: { pv: [20, -52], lean: -1.25, fN: [-4, -12], fF: [-30, -12], kh: [-0.3, -1], roll: 0, pitch: 0.1, hh: [0, 0], headRot: 0.15 },
};
const PK = ['lean', 'roll', 'pitch', 'headRot'];
function lerpPose(A, B, k) { const o = {}; for (const n of PK) o[n] = lerp(A[n] || 0, B[n] || 0, k); for (const n of ['pv', 'fN', 'fF', 'kh', 'hh']) o[n] = L2p(A[n], B[n], k); return o; }

// ---------------------------------------------------------------- the pose solver (scalars)
const DEF = { life: 1, eye: 0.95, smile: 0.6, walkAmt: 0, hopAmt: 0, danceAmt: 0, bowtie: 1 };
const PHASES = new Set(['walk', 'hop', 'dance', 'flop', 'achoo', 'wake', 'nod']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const P = { t, turn: v('turn'), hturn: v('headTurn'), hx: v('headX'), hy: v('headY'), ha: v('headTilt'), roll: v('headRoll'),
    eye: v('eye'), happy: v('happy'), big: 0, cres: 0, squeeze: 0, look: v('look'), lookUp: clamp(v('lookUp')), lookDown: clamp(v('lookDown')), glance: 0,
    mouth: v('mouth'), smile: v('smile'), oo: 0, narrow: 1, blush: 0, mW: 1, pink: clamp(v('pinkNose')),
    antUp: 0, antDroop: 0, antWig: 0,
    perchK: ease(clamp(v('perch'))), sitK: ease(clamp(v('sit'))), lieK: ease(clamp(v('lie'))), sledK: ease(clamp(v('sled'))), curlK: ease(clamp(v('curl'))), sleep: clamp(v('sleep')),
    bx: 0, by: 0, lean: v('lean'), breath: 0, shake: 0, sway: 0,
    walk: v('walk'), walkAmt: clamp(v('walkAmt')), hop: v('hop'), hopAmt: clamp(v('hopAmt')), dance: v('dance'), danceAmt: clamp(v('danceAmt')),
    hold: clamp(v('hold')), fiddle: clamp(v('fiddle')), play: clamp(v('play')), sing: clamp(v('sing')), wave: clamp(v('wave')), scratch: clamp(v('scratch')),
    knock: clamp(v('knock')), callDown: clamp(v('callDown')), balance: clamp(v('balance')), bowl: clamp(v('bowl')), slurp: clamp(v('slurp')),
    wheee: clamp(v('wheee')), relax: clamp(v('relax')), hug: 0, crouch: 0, kick: 0,
    scarf: clamp(v('scarf')), bowtie: clamp(v('bowtie')), noFiddle: !!st.noFiddle, blanket: clamp(v('blanket')), moustache: clamp(v('moustache')), leaf: clamp(v('leaf')),
    grass: clamp(v('grassNose')), flop: v('flop'), snow: clamp(v('snowflake')), achoo: v('achoo'), snowFly: -1,
    waveQ: t * TAU * (st.waveRate ?? 2.2), playQ: t * TAU * (st.playRate ?? 1.1), knockQ: t * (st.knockRate ?? 1.2) };
  const laugh = clamp(v('laugh')), sur = clamp(v('surprise')), del = clamp(v('delighted')), shy = clamp(v('sheepish')), slp = clamp(v('sleepy')),
    bliss0 = clamp(v('bliss')), shiv = clamp(v('shiver'));
  const nod = v('nod'), wake = v('wake'), achoo = P.achoo;
  P.wheee = Math.max(P.wheee, P.sledK * (st.wheee ?? 1)); P.stream = P.sledK * clamp(st.stream ?? 1);
  const moving = clamp(Math.max(P.walkAmt, P.hopAmt, P.danceAmt));
  const busy = clamp(Math.max(moving, P.sleep, laugh, P.lieK, P.curlK, P.play * 0.7));
  const life = clamp(v('life')) * (1 - busy);
  // ---- idle life: breathing, glances, blinks, antenna twitches
  const g1 = glance(t, 3.4, 4, 0.6), g2 = glance(t + 1.1, 4.6, 8, 0.8);
  P.ha += life * 0.04 * g1; P.hturn += life * 0.2 * g2; P.glance += life * 0.6 * g2; P.hy += life * 1.5 * g1;
  const bl = event(t, 3.9, 0.34, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  P.eye *= 1 - clamp(v('blink'));
  const tw = event(t + 1.7, 3.3, 0.7, 5); if (tw >= 0) P.antWig += Math.sin(Math.PI * tw) * Math.sin(tw * TAU * 2.5) * (0.4 + 0.6 * life);
  // ---- gaits
  if (P.walkAmt > 0) { const q = P.walk, k = P.walkAmt;
    P.by -= k * 6 * Math.abs(Math.sin(TAU * q)) ** 0.8; P.lean += k * 0.06; P.hy += k * 2 * Math.sin(TAU * 2 * q + 1.2);
    P.roll += k * 0.05 * Math.sin(TAU * q); P.smile = lerp(P.smile, 0.85, 0.5 * k); }
  if (P.hopAmt > 0) { const q = fr(P.hop), k = P.hopAmt, D = HOP_D;
    if (q < D) { const u = q / D; P.by += k * (7 * Math.sin(Math.PI * u) ** 1.2); P.lean += k * 0.2 * Math.sin(Math.PI * u); }
    else { const u = (q - D) / (1 - D); P.by -= k * 58 * Math.sin(Math.PI * u); P.lean += k * (0.1 * (1 - u) - 0.06 * u); P.kick = k * Math.sin(Math.PI * u); }
    P.smile = lerp(P.smile, 0.95, k); P.happy = Math.max(P.happy, 0); P.blush += 0.25 * k; }
  if (P.danceAmt > 0) { const q = P.dance, k = P.danceAmt;
    P.by -= k * 9 * Math.abs(Math.sin(TAU * q)); P.roll += k * 0.12 * Math.sin(TAU * q); P.lean += k * 0.04 * Math.sin(TAU * q); P.bx += k * 5 * Math.sin(TAU * q);
    P.smile = lerp(P.smile, 1, k); P.blush += 0.35 * k; P.antWig += 0.6 * k * Math.sin(TAU * 2 * q); }
  // ---- the fiddle: playing sways him, tilts his head and closes his eyes blissfully
  P.fid = Math.max(P.fiddle, P.play);
  const bliss = Math.max(bliss0, P.play * (st.playBliss ?? 1));
  if (P.play > 0) { const s = Math.sin(P.playQ * 0.5);
    P.sway += P.play * s; P.roll += P.play * (0.1 * s - 0.1); P.ha += P.play * 0.06; P.bx += P.play * 4 * s; P.antWig += P.play * 0.35 * Math.sin(P.playQ); P.lean -= 0.03 * P.play; }
  // ---- expressions (no brows: eyes, mouth and antennae do it)
  if (P.happy > 0) { P.smile = lerp(P.smile, 1, P.happy); P.blush += 0.3 * P.happy; }
  if (bliss > 0) { P.eye = lerp(P.eye, 0, bliss); P.smile = lerp(P.smile, 1, bliss); P.blush += 0.35 * bliss; P.narrow = lerp(P.narrow, 0.85, bliss); }
  if (sur > 0) { P.big += sur; P.oo = Math.max(P.oo, sur); P.smile = lerp(P.smile, 0.1, sur); P.eye = lerp(P.eye, 1, sur); P.antUp += sur; P.ha += 0.06 * sur; P.by -= 4 * sur; }
  if (del > 0) { P.big += 0.7 * del; P.eye = lerp(P.eye, 1, del); P.smile = lerp(P.smile, 1, del); P.mouth = Math.max(P.mouth, 0.55 * del); P.antUp += 0.7 * del; P.blush += 0.5 * del;
    P.ha += 0.08 * del; P.by -= del * 5 * Math.abs(Math.sin(t * TAU * 1.6)); }
  if (shy > 0) { P.cres = Math.max(P.cres, 0.6 * shy); P.smile = lerp(P.smile, 0.7, shy); P.narrow = lerp(P.narrow, 0.6, shy); P.ha -= 0.12 * shy; P.roll -= 0.12 * shy; P.hturn -= 0.25 * shy;
    P.look -= 0.6 * shy; P.lookDown = Math.max(P.lookDown, 0.5 * shy); P.blush += 0.7 * shy; P.antDroop += 0.35 * shy; P.bx += 2 * shy * Math.sin(t * TAU * 0.45); }
  if (slp > 0) { P.eye *= 1 - 0.55 * slp; P.smile = lerp(P.smile, 0.45, slp); P.antDroop += 0.45 * slp; P.ha -= 0.06 * slp; P.narrow = lerp(P.narrow, 0.75, slp); }
  if (shiv > 0) { const q = Math.sin(t * TAU * 7.5), q2 = Math.sin(t * TAU * 5.3 + 1);
    P.shake += shiv * q; P.bx += shiv * 1.6 * q; P.hx += shiv * 1.2 * q2; P.hug = Math.max(P.hug, shiv); P.cres = Math.max(P.cres, 0.35 * shiv); P.smile = lerp(P.smile, 0.5, shiv);
    P.narrow = lerp(P.narrow, 0.7, shiv); P.antDroop += 0.25 * shiv; P.antWig += 0.25 * shiv * q2; P.by += 4 * shiv; P.ha -= 0.05 * shiv; P.blush += 0.3 * shiv; P.pink = Math.max(P.pink, 0.6 * shiv); }
  if (laugh > 0) { const sh = Math.sin(t * TAU * 4.4), sa = Math.abs(sh);
    P.happy = Math.max(P.happy, laugh > 0.3 ? 1 : 0); P.smile = lerp(P.smile, 1, laugh); P.mouth = Math.max(P.mouth, laugh * (0.6 + 0.3 * sa)); P.blush += 0.5 * laugh; P.mW = 1 + 0.15 * laugh;
    P.ha += laugh * (0.14 + 0.04 * sh); P.hy += laugh * 2.5 * sa; P.by += laugh * 3 * sa; P.antWig += laugh * 0.7 * sh; P.lean -= 0.06 * laugh; }
  if (P.lookUp > 0) { P.ha += 0.3 * P.lookUp; }
  if (P.lookDown > 0) { P.ha -= 0.18 * P.lookDown; }
  // ---- actions (weights: the body responds)
  if (P.sing > 0) { P.ha += 0.12 * P.sing; P.lean -= 0.05 * P.sing; P.antUp += 0.3 * P.sing; }
  if (P.scratch > 0) { P.roll -= 0.1 * P.scratch; P.ha -= 0.04 * P.scratch; }
  if (P.callDown > 0) { P.lean += 0.32 * P.callDown; P.ha -= 0.3 * P.callDown; P.lookDown = Math.max(P.lookDown, P.callDown); P.mouth = Math.max(P.mouth, 0.35 * P.callDown); }
  if (P.knock > 0) { P.lean += 0.05 * P.knock; }
  if (P.balance > 0) { const w = Math.sin(t * TAU * 0.9) + 0.5 * Math.sin(t * TAU * 1.7);
    P.ha += 0.7 * P.balance; P.lookUp = Math.max(P.lookUp, 0.7 * P.balance); P.bx += 5 * w * P.balance; P.roll += 0.05 * w * P.balance; P.sway += 0.6 * w * P.balance; }
  if (P.slurp > 0) { P.ha -= 0.1 * P.slurp; P.eye = lerp(P.eye, 0, P.slurp); P.smile = lerp(P.smile, 0.6, P.slurp); }
  if (P.wheee > 0) { P.mouth = Math.max(P.mouth, 0.6 * P.wheee * (st.wheee !== undefined || P.sledK > 0 ? 1 : 0)); P.antUp += 0.3 * P.wheee; P.happy = Math.max(P.happy, P.wheee > 0.5 ? 1 : 0); }
  // ---- phases
  if (P.grass > 0 && P.flop > 0 && P.flop < 1) { const u = P.flop;
    P.ha += 0.1 * Math.sin(u * TAU * 2.5) * bell(u, 0, 0.5); P.bx += 7 * Math.sin(u * TAU * 2.5) * bell(u, 0.05, 0.5);
    P.big += 0.6 * bell(u, 0.4, 0.75); P.oo = Math.max(P.oo, bell(u, 0.42, 0.78)); P.ha -= 0.12 * bell(u, 0.45, 0.8); P.antUp += 0.6 * bell(u, 0.42, 0.7); }
  if (achoo > 0 && achoo < 1) { const u = achoo, ah = sstep(0.05, 0.55, u) * (1 - sstep(0.56, 0.6, u)), choo = bell(u, 0.55, 0.72);
    P.ha += 0.42 * ah - 0.3 * choo; P.lean -= 0.08 * ah - 0.18 * choo; P.by -= 8 * choo;
    P.eye = lerp(P.eye, 0.35, ah); P.squeeze = Math.max(P.squeeze, sstep(0.5, 0.56, u) * (1 - sstep(0.72, 0.8, u)));
    P.mouth = Math.max(P.mouth, 0.55 * ah * (0.85 + 0.15 * Math.sin(u * 40))); P.oo = Math.max(P.oo, choo); P.smile = lerp(P.smile, 0.2, ah);
    P.antUp += 0.5 * ah; P.antWig += 1.4 * choo * Math.sin(u * 60); P.snowFly = u >= 0.58 ? (u - 0.58) / 0.42 : -1;
    P.smile = lerp(P.smile, 0.9, sstep(0.78, 0.95, u)); P.blush += 0.3 * sstep(0.75, 0.95, u); }
  if (achoo >= 1) P.snowFly = 2;
  if (wake > 0 && wake < 1) { const u = wake;
    P.sleep *= 1 - sstep(0.1, 0.2, u); P.big += bell(u, 0.12, 0.9) * 1.1; P.oo = Math.max(P.oo, bell(u, 0.15, 0.85)); P.antUp += 1.2 * bell(u, 0.12, 0.8);
    P.by -= 22 * bell(u, 0.2, 0.48); P.eye = Math.max(P.eye * (u < 0.12 ? 0 : 1), u > 0.15 ? 1 : 0); P.antWig += 0.8 * bell(u, 0.2, 0.9) * Math.sin(u * 30); }
  if (nod > 0 && nod < 1) { P.ha -= 0.14 * bell(nod, 0, 0.5) + 0.08 * bell(nod, 0.5, 1); P.hy += 3 * bell(nod, 0, 0.5); P.cres = Math.max(P.cres, 0.6 * bell(nod, 0, 1)); P.smile = lerp(P.smile, 1, bell(nod, 0, 1)); }
  // ---- postures & sleep
  if (P.perchK > 0) P.kick += P.perchK * Math.sin(t * TAU * 0.4) * (1 - P.sleep);
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.65, k); P.big *= 1 - k; P.cres *= 1 - k; P.oo *= 1 - k;
    P.antDroop = Math.max(P.antDroop, 0.75 * k); P.antWig *= 1 - k; P.smile = Math.max(P.smile, lerp(0.65, 0.95, P.lieK) * k); P.narrow = lerp(P.narrow, 0.7, k); P.glance *= 1 - k; }
  const rate = lerp(0.26, 0.15, P.sleep);
  P.breath += Math.sin(t * TAU * rate) * (0.6 + 1.6 * P.sleep);
  P.big = clamp(P.big, 0, 1.3); P.antDroop = clamp(P.antDroop, 0, 1); P.antUp = clamp(P.antUp, 0, 1.3); P.blush = clamp(P.blush, 0, 1);
  return P;
}
const K = { head: kernel(2.6, 0.55, 0.5, 9), lag: kernel(2.0, 0.2, 1.0, 12) };
const LAG = { head: 0.02 };

// ---------------------------------------------------------------- the frame (body anchors) from scalars
function frameOf(P) {
  let B = { ...POSE.STAND };
  const mixIn = (Q, k) => { if (k > 1e-4) B = lerpPose(B, Q, Math.min(1, k)); };
  mixIn(POSE.SIT, P.sitK); mixIn(POSE.PERCH, P.perchK); mixIn(POSE.SLED, P.sledK); mixIn(POSE.LIE, P.lieK); mixIn(POSE.CURL, P.curlK);
  const th = 0.5 - P.turn, sx = sideK(th), cz = Math.cos(th), sz = Math.sin(th);
  const pv = [B.pv[0] * sx + P.bx * sx, B.pv[1] + 10 * (P.blanket || 0) * P.sitK + P.by + P.crouch * 6 + P.breath * 0.4 + 3 * P.hug];
  const ang = -(B.lean + P.lean) * sx;
  const W = (p) => { const q = rot([p[0] - pv[0], p[1] - pv[1]], ang); return [pv[0] + q[0], pv[1] + q[1]]; };
  // upper-body side coords rel. the jacket centre -> local (lean applied)
  const U = (X, Y, Z = 0) => W([pv[0] + (JP[0] + X) * sx + Z * cz, pv[1] + JP[1] + Y]);
  const J = U(0, -P.breath * 0.3 + 4 * P.hug);
  const Hc = U(HD[0] + B.hh[0], HD[1] + B.hh[1] + 6 * P.hug); Hc[0] += -P.hx * sx + P.shake * 1.2; Hc[1] += P.hy - P.breath * 0.3;
  // body side coords rel. the pivot -> local (lean applied)
  const V = (X, Y, Z = 0) => W([pv[0] + X * sx + Z * cz, pv[1] + Y]);
  return { B, th, sx, cz, sz, pv, ang, W, U, V, J, Hc };
}

// the props as free drawings (rig units, at the caller's transform): a fiddle set down on the floor, a bowl being handed over
export { drawFiddle as drawHopperFiddle, drawBowl as drawHopperBowl };
export function makeHopper3(res = 2, seed = 21) {
  const o = { ...COL };
  const F = field(res, o.body, seed * 3 + 1, { R: 300 }), WF = field(res, o.wing, seed * 3 + 6, { R: 300 }), JF = field(res, o.jacket, seed * 3 + 10, { R: 300 });
  const FD = [0, -170];
  const fluffF = field(res, o.fluff, seed * 3 + 14, { R: 300, nb: 60 });

  // ================================================================ geometry (rig) from scalars
  function headInfo(P, Fr) {
    const thH = Fr.th + 0.4 * P.hturn * sgn(Math.sin(Fr.th) || 1);
    const ha = P.ha + Fr.B.pitch;
    return { thH, pitch: ha * Math.abs(Math.cos(thH)) * 0.85, rot2: -ha * Math.sin(thH) * 0.9 + (P.roll + Fr.B.roll) * Math.cos(thH) + Fr.ang * 0.6 + (Fr.B.headRot || 0) * sgn(Fr.sx) };
  }
  function headPt(Hd, lon, lat, d = 1) {
    const a = Hd.thH + lon, la = lat + Hd.pitch, ca = Math.cos(la);
    let x = -RX * d * Math.sin(a) * ca, y = -RY * d * Math.sin(la);
    x *= 1 - 0.05 * y / RY;
    const q = rot([x, y], Hd.rot2); return [Hd.c[0] + q[0], Hd.c[1] + q[1], Math.cos(a) * ca];
  }
  function headVec(Hd, base, fwd, up, lat) {
    const x = -fwd * sideK(Hd.thH) + lat * Math.cos(Hd.thH), y = -up, q = rot([x, y], Hd.rot2);
    return [base[0] + q[0], base[1] + q[1]];
  }
  // the muzzle: centre, radii, the nose tip and the mouth point
  function muzzle(Hd) {
    const th = Hd.thH, Mc = headPt(Hd, 0, -0.56, 1.2), mrx = 0.46 * RX * (0.8 + 0.2 * Math.abs(Math.sin(th))), mry = 0.46 * RY * 0.78;
    const off = (dx, dy) => { const q = rot([dx, dy], Hd.rot2); return [Mc[0] + q[0], Mc[1] + q[1]]; };
    const nose = off(-mrx * 0.92 * Math.sin(th), -mry * 0.45), mouth = off(-mrx * 0.42 * Math.sin(th), mry * 0.3), chin = off(mrx * 0.1 * Math.sin(th), mry * 0.95);
    return { Mc, mrx, mry, nose, mouth, chin, off };
  }
  function build(raw, ph, lag) {
    const Fr = frameOf(raw), { th, sx, cz, sz, U, B, pv } = Fr, sg = sgn(sx || 1);
    const FrH = frameOf({ ...raw, hx: ph.hx, hy: ph.hy });
    const hi = headInfo({ ...raw, ha: ph.ha, roll: ph.roll, hturn: ph.hturn }, Fr);
    const Hd = { c: FrH.Hc, ...hi }, MZ = muzzle(Hd);
    // ---- legs: IK in the side plane (X, Y) with real lengths, then projected; feet in the root frame
    const legs = {};
    const pvS = [B.pv[0] + raw.bx, pv[1]];                                   // the pivot in side coords
    for (const [nm, side] of [['near', 1], ['far', -1]]) {
      const hq = rot(HIP, -(B.lean + raw.lean)), hipS = [pvS[0] + hq[0], pvS[1] + hq[1]];
      const home = B[side > 0 ? 'fN' : 'fF'];
      let p = [home[0], home[1]], planted = POSE_PLANTED(raw), lift = 0;
      if (raw.kick && raw.perchK > 0) p = [p[0] - 6 * raw.kick * side * raw.perchK, p[1] - 3 * raw.kick * side * raw.perchK];
      const mixT = (q, k) => { const d = Math.hypot(q.p[0] - p[0], q.p[1] - p[1]); let np = L2p(p, q.p, k);
        if (k < 0.999 && k > 0.001 && d > 1.5) { np = [np[0], np[1] - 12 * Math.sin(Math.PI * k) * clamp(d / 8)]; planted = false; }
        else planted = k >= 0.999 ? q.planted : planted && (q.planted || k <= 0.001);
        p = np; };
      const wh = [B.pv[0] + 3, -12];
      if (raw.walkAmt > 0) { const D = WALK_D, q = fr(raw.walk + (side > 0 ? 0 : 0.5));
        let x, y = wh[1], pl = true;
        if (q < D) x = wh[0] + STRIDE * (q - D / 2);
        else { const u = (q - D) / (1 - D), sn = Math.sin(Math.PI * u); x = wh[0] + STRIDE * D / 2 - STRIDE * D * (u * u * (3 - 2 * u)); y = wh[1] - 16 * sn ** 0.8; pl = false; lift = sn; }
        mixT({ p: [x, y], planted: pl }, raw.walkAmt); }
      if (raw.hopAmt > 0) { const D = HOP_D, q = fr(raw.hop), hx = wh[0] + (side > 0 ? 4 : -4);
        let x, y = wh[1], pl = true;
        if (q < D) x = hx + HOP_STRIDE * (q - D / 2);
        else { const u = (q - D) / (1 - D), sn = Math.sin(Math.PI * u), e = u * u * (3 - 2 * u);
          x = hx + HOP_STRIDE * D / 2 - HOP_STRIDE * D * e + 26 * Math.sin(Math.PI * Math.min(1, u * 1.4)); y = wh[1] - 58 * sn - 30 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8; pl = false; lift = sn; }
        mixT({ p: [x, y], planted: pl }, raw.hopAmt); }
      if (raw.danceAmt > 0) { const q = fr(raw.dance + (side > 0 ? 0 : 0.5)), sn = Math.max(0, Math.sin(TAU * q));
        mixT({ p: [p[0] - 5 * side * sn, p[1] - 16 * sn], planted: sn < 0.02 }, raw.danceAmt); }
      const kh = B.kh, ik = ik2(hipS, p, L1, L2, kh, 1.04);
      const sxa0 = Math.abs(sx), Zl = side * (11 + 20 * (1 - sxa0)), Zh = Zl, Zk = Zl * (1 + 0.3 * raw.sitK + 0.3 * raw.sledK), Za = Zl;
      const P3 = (q, Z) => [q[0] * sx + Z * cz, q[1]];
      legs[nm] = { side, hip: P3(hipS, Zh), K: P3(ik.E, Zk), p: P3(ik.T, Za), planted, depth: side * sz, lift, knS: ik.E };
    }
    // ---- the fiddle under the chin (frame: centre, angle, mirror), the bow crossing the strings at the bridge
    const fidK = raw.fid, mx = sg;
    const fcPlay = [MZ.chin[0] + sg * 10 * Math.abs(sx) + 8 * (1 - Math.abs(sx)), MZ.chin[1] + 16];
    const angPlay = -0.18 + 0.12 * raw.sway * raw.play + Hd.rot2 * 0.5 * sg;
    const FP = (fc, ang, lx, ly) => { const q = rot([lx, ly], ang); return [fc[0] + mx * q[0], fc[1] + q[1]]; };
    let bowL = null, fidPlay = null;
    if (fidK > 0.01) {
      const s = 70 + 24 * Math.sin(raw.playQ) * raw.play;
      const ct = FP(fcPlay, angPlay, 8, -1), dloc = rot([-0.88, -0.48], angPlay), d = [mx * dloc[0], dloc[1]];
      const frog = [ct[0] - d[0] * s, ct[1] - d[1] * s];
      bowL = [frog, [frog[0] + d[0] * 124, frog[1] + d[1] * 124]];
      fidPlay = { c: fcPlay, ang: angPlay, neck: FP(fcPlay, angPlay, -50, 2) };
    }
    // ---- arms: shoulder -> elbow -> hand, to targets blended from the actions
    const arms = {}, onLapG = Math.max(raw.perchK, raw.sitK) > 0.5;
    for (const [nm, side] of [['near', 1], ['far', -1]]) {
      const sh = U(-14, 4, side * 28);
      const rel = (X, Y, Z) => { const q = rot([KA * (X * sx + side * Z * cz), KA * Y], Fr.ang); return [sh[0] + q[0], sh[1] + q[1]]; };
      const hint = (X, Y) => [X * sx + side * 0.6 * cz, Y];
      // the design's rest pose is asymmetric (near hand down, far hand forward): facing the other way the two arms swap roles
      const sw0 = clamp((1 - sx) / 2), A0 = [rel(6, 84, 4), hint(1, 0.2)], B0 = [rel(-48, 22, 8), hint(-0.2, 1)];
      const up = side > 0 ? A0 : B0, dn = side > 0 ? B0 : A0;
      let tg = L2p(up[0], dn[0], sw0), hn = L2p(up[1], dn[1], sw0);
      const to = (p, hh, k) => { if (k > 1e-4) { tg = L2p(tg, p, Math.min(1, k)); hn = L2p(hn, hh, Math.min(1, k)); } };
      to(rel(side > 0 ? 4 : -4, 84, 6), hint(0.6, 0.3), raw.relax);
      const lapK = Math.max(raw.perchK, raw.sitK), onLap = lapK > 0.5, holder = (sx >= 0) !== onLap ? side > 0 : side < 0;
      if (raw.hold > 0 && holder) { if (onLap) to(rel(-34, 74, 12), hint(0.6, 0.6), raw.hold); else to(rel(6, 84, 4), hint(1, 0.2), raw.hold); }
      if (raw.walkAmt > 0) { const sw = Math.sin(TAU * (raw.walk + (side > 0 ? 0.5 : 0)) + 0.4); to(rel(20 * sw, 74 - 6 * Math.abs(sw), 8), hint(1, 0.4), raw.walkAmt * (1 - raw.fid)); }
      if (raw.hopAmt > 0) { const q = fr(raw.hop), up2 = q < HOP_D ? 0.3 * Math.sin(Math.PI * q / HOP_D) : Math.sin(Math.PI * (q - HOP_D) / (1 - HOP_D));
        to(rel(side > 0 ? 34 : -44, 40 - 70 * up2, 16), hint(side > 0 ? 1 : -0.3, 0.6), raw.hopAmt * (1 - raw.fid)); }
      if (raw.danceAmt > 0) { const q = Math.sin(TAU * (raw.dance + (side > 0 ? 0 : 0.5))); to(rel(side > 0 ? 22 : -26, -70 + 16 * q, 26), hint(side * 0.6, 0.8), raw.danceAmt * (1 - raw.fid)); }
      if (raw.sing > 0) to(rel(side > 0 ? 50 : -64, -28, 30), hint(side > 0 ? 0.4 : -0.3, 1), raw.sing);
      if (raw.wave > 0 && side < 0) { const q = Math.sin(raw.waveQ); to(rel(-58 + 12 * q, -82 - 6 * Math.abs(q), 22), hint(0.2, 1), raw.wave); }
      if (raw.balance > 0) { const w = Math.sin(raw.t * TAU * 0.9 + (side > 0 ? 0 : 1.5)) * 10; to(rel(side > 0 ? 70 : -72, -6 + w, 34), hint(0, 1), raw.balance); }
      if (raw.hug > 0) to(rel(side > 0 ? -34 : -10, 34, -8), hint(1, 0.7), raw.hug);
      if (raw.callDown > 0) { if (side > 0) to([MZ.mouth[0] - sg * 14, MZ.mouth[1] - 2], hint(1, 1), raw.callDown); else if (!(raw.hold > 0.5 && onLapG)) to(rel(-40, 48, 6), hint(-0.2, 1), raw.callDown); }
      if (raw.knock > 0 && side > 0) { const q = fr(raw.knockQ), tap = q < 0.45 ? Math.abs(Math.sin(q / 0.45 * Math.PI * 3)) : 0; to(rel(-94 + 10 * tap, -22 - 4 * tap, 6), hint(0.6, 1), raw.knock); }
      if (raw.knock > 0 && side < 0) to(rel(-6, 82, 6), hint(0.6, 0.3), raw.knock);
      if (raw.scratch > 0 && side > 0) { const sc = Math.sin(raw.t * TAU * 3.2) * 4; const hb = headPt(Hd, -1.95 * sg, 0.5); to([hb[0] + sg * 10, hb[1] + sc], hint(1, -0.6), raw.scratch); }
      if (raw.wheee > 0) to(rel(side > 0 ? 34 : -40, -104, 28), hint(side > 0 ? 1 : -1, 0), raw.wheee);
      if (raw.lieK > 0) { const hb = headPt(Hd, (side > 0 ? -1.7 : 1.7) * sg, 0.25, 0.8); to([hb[0], hb[1]], hint(side > 0 ? 1 : -1, -1), raw.lieK); }
      if (raw.curlK > 0) to(Fr.V(side > 0 ? -46 : -40, side > 0 ? -58 : -40, side * 6), hint(0.4, -1), raw.curlK);   // folded on his tummy
      const bowlC = L2p(rel(-46, 20, 0), [MZ.mouth[0] - sg * 4, MZ.mouth[1] + 22], raw.slurp);
      if (raw.bowl > 0) to([bowlC[0] + sg * (side > 0 ? 24 : -24) * Math.max(0.4, Math.abs(sx)) + side * 18 * cz * (1 - Math.abs(sx)), bowlC[1] + 6], hint(0.5, 1), raw.bowl);
      if (fidK > 0.01) { if (side > 0) to(bowL[0], hint(1, 1), fidK); else to(fidPlay.neck, hint(-0.2, 1), fidK); }
      const ik = ik2(sh, tg, ARM_A, ARM_B, hn, 1.12);
      arms[nm] = { side, sh, E: ik.E, H: ik.T, depth: side * sz, up: sh[1] - ik.T[1] };
    }
    // the bow follows the near hand: from the hand through the bridge (it always crosses the strings there)
    if (bowL && fidK > 0.5) { const h = arms.near.H, ct = FP(fcPlay, angPlay, 8, -1), dx = ct[0] - h[0], dy = ct[1] - h[1], d = Math.hypot(dx, dy) || 1;
      bowL = [h, [h[0] + dx / d * 124, h[1] + dy / d * 124]]; }
    // ---- props
    const props = { fidPlay, bowL };
    if (!raw.noFiddle && raw.hold > 0.5 && fidK < 0.5) { if (onLapG) { const h = (sx >= 0 ? arms.far : arms.near).H; props.fidHold = { c: [h[0] + 26 * sg, h[1] + 4], ang: -0.12, s: 0.95, lap: h }; }
      else { const h = (sx >= 0 ? arms.near : arms.far).H; props.fidHold = { c: [h[0] + 3 * sg, h[1] + 52], ang: Math.PI / 2 + 0.12, s: 0.95 }; } }
    if (raw.bowl > 0.5) props.bowl = { c: L2p(rel0(arms), rel1(arms), 0.5), w: 56 };
    // the seat: the underside of his bottom (perching on a stalk)
    const seat = Fr.V(3, 36);
    return { raw, ph, Fr, Hd, MZ, hi, legs, arms, props, seat, lag: lag || [[0, 0], [0, 0]], sg };
  }
  const rel0 = (A) => A.far.H, rel1 = (A) => A.near.H;
  const POSE_PLANTED = (r) => r.perchK < 0.5 && r.lieK < 0.5;
  function lagOf(poseFn, t, since, cache) { // the lag of the head and the jacket behind their own motion (underdamped)
    const get = (tt) => { tt = Math.max(since, Math.round(tt * 960) / 960); let s = cache.get('L' + tt); if (!s) { const P = solve(poseFn(tt)); P.t = tt; const f = frameOf(P); s = [f.Hc, f.J]; cache.set('L' + tt, s); } return s; };
    const now = get(t), out = [];
    for (const k of [0, 1]) { let x = 0, y = 0; for (const [tau, w] of K.lag) { const q = get(t - tau)[k]; x += w * q[0]; y += w * q[1]; }
      out.push([clamp(x - now[k][0], -30, 30), clamp(y - now[k][1], -30, 30)]); }
    return out;
  }
  function rigFromState(st) { const p = solve(st); return build(p, p, null); }
  function rigAt(poseFn, t, o2 = {}) {
    const since = o2.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = solve(cur), ph = solve({ ...cur, ...filtered(poseFn, t, K.head, since, cache), walk: cur.walk, hop: cur.hop, dance: cur.dance, t }, LAG.head);
    return build(raw, ph, lagOf(poseFn, t, since, cache));
  }

  // ================================================================ painting
  const dark = (g, sh, a = 0.32) => { g.save(); path(g, sh); g.fillStyle = rgba(o.shadow, a); g.fill(); g.restore(); };
  function armDraw(g, R, A) {
    const far = A.depth < -0.02, at = [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180];
    const L = limb([A.sh, A.E, A.H], [18, 14, 11.5]);
    fillWith(g, L.shape, F, at); if (far) dark(g, L.shape, 0.3);
    pen(g, L.open(0.25), { w: 2, a: far ? 0.6 : 0.78, f: 2 });
    const hs = ellipse(A.H[0], A.H[1], 11.5, 11, 18);
    fillWith(g, hs, F, at); if (far) dark(g, hs, 0.3);
    pool(g, A.H[0] - 3, A.H[1] - 3, 4, 3, '#ffffff', 0.3); pen(g, hs, { closed: true, w: 1.8, a: far ? 0.6 : 0.78 });
  }
  function shinDraw(g, R, Lg, onlyFoot = false) {
    const far = Lg.depth < -0.02, at = [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180], sg = R.sg, sxa = Math.abs(R.Fr.sx);
    const kn = Lg.K, an = Lg.p, mid = add(L2p(kn, an, 0.5), [3 * sg, 0]);
    if (!onlyFoot) { const S = limb([kn, mid, an], [25, 22, 21]);
    fillWith(g, S.shape, F, at); if (far) dark(g, S.shape);
    pen(g, S.shape, { closed: true, w: 2, a: far ? 0.6 : 0.76, f: 2 }); }
    // a big friendly round foot, its toe forward (it turns with the body)
    const raw = R.raw, tip = raw.lieK * -1.1 + raw.sitK * -0.3 + raw.sledK * -0.5 + raw.perchK * -0.55 + raw.curlK * -0.1;
    const fx = (0.55 + 0.45 * sxa) * sg * 1.1, ft = smooth([[10, -4], [-2, -12], [-24, -10], [-36, 0], [-32, 11], [-8, 13], [10, 8]].map(([x, y]) => { const q = rot([x * fx, y * 1.1], tip * sg); return [an[0] + q[0], an[1] + q[1]]; }), true, 4);
    fillWith(g, ft, F, at); dark(g, ft, far ? 0.45 : 0.28);
    const tq = rot([-20 * fx, -2], tip * sg); pool(g, an[0] + tq[0], an[1] + tq[1], 8, 4, '#ffffff', 0.35); pen(g, ft, { closed: true, w: 2, a: far ? 0.6 : 0.8 });
  }
  function thighDraw(g, R, Lg) {
    const far = Lg.depth < -0.02, at = [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180], sg = R.sg;
    const hip = Lg.hip, knee = Lg.K, md = add(L2p(hip, knee, 0.45), [-2 * sg, 0]);
    const fem = limb([hip, md, knee], [40, 36, 28]);
    fillWith(g, fem.shape, F, at);
    g.save(); path(g, fem.shape); g.clip();
    if (far) { g.fillStyle = rgba(o.shadow, 0.32); g.fillRect(-500, -900, 1000, 1200); }
    else { pool(g, md[0] - 4 * sg, md[1] - 4, 14, 12, o.light, 0.55);
      g.strokeStyle = rgba(o.light, 0.7); g.lineWidth = 3; g.lineCap = 'round'; g.filter = 'blur(0.8px)';
      const n = fem.line.length; for (const tt of []) { const i = Math.floor(tt * (n - 1)), p = fem.line[i], q = fem.line[Math.min(n - 1, i + 2)], dx = q[0] - p[0], dy = q[1] - p[1], dd = Math.hypot(dx, dy) || 1, ww = 12;
        g.beginPath(); g.moveTo(p[0] - dy / dd * ww + dx / dd * 6, p[1] + dx / dd * ww + dy / dd * 6); g.lineTo(p[0], p[1]); g.lineTo(p[0] + dy / dd * ww + dx / dd * 6, p[1] - dx / dd * ww + dy / dd * 6); g.stroke(); }
      g.filter = 'none'; }
    g.restore();
    shadeEdge(g, fem.shape, { color: o.shadow, alpha: far ? 0.2 : 0.3, width: 12, dx: -4, dy: -5 });
    pen(g, fem.open(0.3), { w: 2.3, a: far ? 0.6 : 0.8, f: 2 });
  }
  function abdomenShape(R) {     // the pear body: chest and tummy one soft shape
    const { V, sx } = R.Fr, br = 1 + 0.012 * R.raw.breath, fk = 1 + 0.06 * (1 - Math.abs(sx));
    return limb(SPINE.map(([X, Y]) => V(X, Y)), SPW_S.map((w, i) => w * fk * (i > 4 ? br : 1)), 6);
  }
  function abdomenDraw(g, R, AB) {
    const at = [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180], sg = R.sg, sxa = Math.abs(R.Fr.sx);
    fillWith(g, AB.shape, F, at);
    g.save(); path(g, AB.shape); g.clip();
    // the pale belly down the front (centred in the front view), three faint segment lines low on the tummy
    const n = AB.line.length, front = sg > 0 ? AB.left : AB.right, q = 0.58 * sxa;
    for (let i = 2; i < n; i += 2) { const t = i / (n - 1), p = L2p(AB.line[i], front[i], q), r = (26 + 16 * (1 - sxa)) * Math.sin(Math.PI * clamp(t * 0.95 + 0.04)) + 8; pool(g, p[0], p[1], r + 10, r * 0.85 + 8, o.belly, 0.85); }
    g.strokeStyle = rgba(o.shadow, 0.16); g.lineWidth = 2; g.lineCap = 'round';
    for (const t of [0.58, 0.72, 0.85]) { const i = Math.floor(t * (n - 1)), a = L2p(AB.line[i], front[i], Math.max(0.2, q + 0.25)), b = L2p(AB.line[i], front[i], q - 0.35 - 0.3 * (1 - sxa)), m = add(L2p(a, b, 0.5), [0, 4]);
      g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); }
    const top = AB.line[Math.floor(n * 0.22)]; pool(g, top[0] - 10 * sg, top[1] - 10, 36, 24, o.light, 0.4);
    g.restore();
    form(g, AB.shape, { shadow: o.shadow, sa: 0.3, sw: 18 });
    pen(g, AB.shape, { closed: true, w: 2.5, a: 0.82, seed: 23 });
  }
  function wingDraw(g, R) {
    const { V } = R.Fr, lg = R.lag[1], at = [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180];
    const flap = R.raw.kick * 8 * (R.raw.hopAmt > 0 ? 1 : 0);
    for (const [dz, dk] of [[-14, 0.3], [6, 0]]) {
      const pts = TAILS.map(([X, Y], i) => { const u = i / (TAILS.length - 1), p = V(dz < 0 ? X - 10 + i * 4 : X + flap * u, (dz < 0 ? Y - 4 : Y) - flap * u * 0.5, dz); return [p[0] + lg[0] * 1.3 * u * u, p[1] + lg[1] * 1.3 * u * u]; });
      const L = limb(pts, TAILW, 6);
      fillWith(g, L.shape, WF, at); if (dk) dark(g, L.shape, dk);
      g.save(); path(g, L.shape); g.clip(); const m = L.line[Math.floor(L.n * 0.55)]; pool(g, m[0], m[1], 14, 40, o.wingL, 0.4);
      g.strokeStyle = rgba(o.stripe, 0.5); g.lineWidth = 4; g.filter = 'blur(1px)'; g.beginPath(); L.line.slice(2, -3).map((p, i) => L2p(p, L.right[i + 2], 0.4)).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.filter = 'none';
      g.restore();
      shadeEdge(g, L.shape, { color: o.shadow, alpha: 0.3, width: 9, dx: -3, dy: -5 });
      pen(g, L.shape, { closed: true, w: 2.2, a: 0.78, seed: 27 + dz });
    }
  }
  function jacketDraw(g, R) {
    const { J, sx, ang } = R.Fr, sg = R.sg, sxa = Math.abs(sx), at = [J[0] + FD[0], J[1] + FD[1] + 180];
    const jw = 0.82 * (0.92 + 0.08 * sxa) / CH;
    const JK = smooth([[-26, -40], [0, -46], [28, -40], [42, -14], [42, 18], [30, 38], [0, 42], [-26, 38], [-38, 24], [-42, -8]]
      .map(([x, y]) => { const xx = lerp(x, x < 0 ? x * 0.94 + 2 : x * 0.94 - 2, 1 - sxa); const q = rot([xx * CH * jw * sg + 2 * sx, y * 0.8], ang); return [J[0] + q[0], J[1] + q[1]]; }), true, 5);
    fillWith(g, JK, JF, at);
    g.save(); path(g, JK); g.clip();
    pool(g, J[0] - 12 * sx, J[1] - 26, 34, 18, o.light, 0.45);
    g.filter = 'blur(1.5px)'; g.strokeStyle = rgba(o.trim, 0.85); g.lineWidth = 7;
    const lowY = (p) => { const q = rot([p[0] - J[0], p[1] - J[1]], -ang); return q[1]; };
    g.beginPath(); path(g, JK.filter((p) => lowY(p) > 10), false); g.stroke(); g.filter = 'none';
    
    g.restore();
    form(g, JK, { shadow: o.shadow, sa: 0.35, sw: 14 });
    pen(g, JK, { closed: true, w: 2.5, a: 0.82, seed: 29 });
    return JK;
  }
  function bowTieDraw(g, R) {
    const { U, th } = R.Fr, N = U(-22, -24, 0), f = 0.6 + 0.4 * Math.abs(Math.cos(th)), r2 = R.Fr.ang;
    for (const s of [-1, 1]) { const w = smooth([[0, 0], [s * 20 * f, -11], [s * 24 * f, 0], [s * 20 * f, 11]].map((p) => add(N, rot(p, r2))), true, 4);
      g.save(); path(g, w); g.fillStyle = o.bow; g.fill(); g.clip(); pool(g, N[0] + s * 10, N[1] - 4, 10, 5, '#ffd0c0', 0.5); g.restore(); pen(g, w, { closed: true, w: 1.8, a: 0.8 }); }
    g.save(); g.beginPath(); g.ellipse(N[0], N[1], 6 * f + 1, 6, r2, 0, TAU); g.fillStyle = mix(o.bow, '#2a1a12', 0.2); g.fill(); g.restore(); pen(g, ellipse(N[0], N[1], 6 * f + 1, 6, 12, r2), { closed: true, w: 1.6, a: 0.8 });
  }
  // the striped winter scarf (design B's): round the neck, one tail hanging down the back, bent by the lag
  function scarfDraw(g, R, part) {
    const { U, ang, sx } = R.Fr, sg = R.sg, lg = R.lag[1], c1 = o.scarf, c2 = o.scarf2, N = U(-10, -26, 0);
    const stripes = (sh, horiz, ref) => { g.save(); path(g, sh); g.fillStyle = c1; g.fill(); g.clip(); g.fillStyle = rgba(c2, 0.95);
      g.translate(ref[0], ref[1]); g.rotate(ang);
      for (let i = -14; i < 14; i++) { g.beginPath(); if (horiz) g.rect(-80, i * 14, 160, 6); else g.rect(i * 13, -60, 6, 120); g.fill(); }
      g.restore(); shadeEdge(g, sh, { color: o.scarfSh, alpha: 0.35, width: 9, dx: -3, dy: -4 }); pen(g, sh, { closed: true, w: 2, a: 0.78 }); };
    if (part === 'tail') {
      const r0 = U(20, -20, 0), sway = Math.sin(R.raw.t * 1.7) * 3 + R.raw.shake * 2;
      const p1 = U(40, 16, 0), p2 = U(48, 62, 0);
      const tail = limb([r0, [p1[0] + lg[0] * 0.5 + sway * sg, p1[1] + lg[1] * 0.5], [p2[0] + lg[0] * 1.3 + sway * 1.6 * sg, p2[1] + lg[1] * 1.3]], [22, 21, 20]);
      stripes(tail.shape, true, r0);
      const e = tail.line[tail.line.length - 1]; for (let i = -2; i <= 2; i++) { const x = e[0] + i * 4.5, y = e[1] + 9; pen(g, [[x, y], [x + 1, y + 9]], { w: 1.6, a: 0.6 }); }
    } else {
      const wr = smooth(ellipse(N[0], N[1], 40 * (0.85 + 0.15 * Math.abs(sx)), 16, 24, ang - 0.08 * sg), true, 1);
      stripes(wr, false, N);
    }
  }
  // the thistledown blanket: draped round his shoulders like a soft hood (rising behind his head), wrapped over his
  // lap, a rounded wavy hem; warm cream with a fluffy edge of little thistledown wisps and a few soft folds
  function blanketDraw(g, R) {
    const { J, U } = R.Fr, sg = R.sg, k = R.raw.blanket, at = [J[0] + FD[0], J[1] + FD[1] + 180], t = R.raw.t;
    const nk = U(-6, -26, 0), gy = 2, H = gy - nk[1];
    const X = (dx, dy) => [nk[0] + sg * dx, nk[1] + dy];
    const hem = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x = lerp(110, -70, u), y = H - 2 + 7 * Math.sin(u * Math.PI * 6); hem.push([x, y]); }
    const raw = [[-32, 10], [-10, 18], [14, 12], [24, -18], [36, -60], [58, -78], [82, -62], [94, -26], [114, 20], [134, H * 0.5], [128, H - 16], ...hem, [-86, H - 20], [-100, H * 0.62], [-86, H * 0.36], [-58, 40]];
    const BL = smooth(raw.map(([dx, dy]) => X(dx, dy)), true, 6);
    g.save(); g.globalAlpha *= clamp(k * 1.5);
    // a fluffy halo of thistledown just outside the edge
    g.save(); g.filter = 'blur(3px)'; g.strokeStyle = 'rgba(255,250,238,0.85)'; g.lineWidth = 9; path(g, BL); g.stroke(); g.filter = 'none'; g.restore();
    fillWith(g, BL, fluffF, at);
    g.save(); path(g, BL); g.clip();
    pool(g, nk[0] - 10 * sg, nk[1] + 60, 60, 46, '#ffffff', 0.5);
    pool(g, nk[0] + 70 * sg, nk[1] + H * 0.6, 50, 70, '#d9c49c', 0.35);
    // the inside of the hood fold behind his head (a shadowed lining)
    const hood = smooth([X(20, 4), X(34, -44), X(58, -62), X(78, -48), X(82, -10), X(56, 14)], true, 4);
    g.save(); path(g, hood); g.fillStyle = 'rgba(200,172,128,0.5)'; g.filter = 'blur(2px)'; g.fill(); g.restore();
    pen(g, smooth([X(16, 12), X(30, -36), X(54, -56), X(78, -44), X(84, -8)], false, 5), { w: 1.6, a: 0.45, weight: (u) => Math.sin(Math.PI * u) });
    // soft folds falling from the shoulder, and the wrap over his lap
    g.strokeStyle = rgba(o.fluffSh, 0.45); g.lineWidth = 2.2; g.lineCap = 'round';
    for (const [x0, x1, b] of [[30, 46, 10], [64, 84, -8], [-30, -50, 12]]) { g.beginPath(); const a = X(x0, 30), c = X(x1, H - 14), m = X((x0 + x1) / 2 + b, H * 0.5); g.moveTo(...a); g.quadraticCurveTo(...m, ...c); g.stroke(); }
    pen(g, smooth([X(-14, 18), X(-40, 60), X(-60, H * 0.5), X(-40, H * 0.66), X(30, H * 0.7), X(96, H * 0.62)], false, 6), { w: 1.8, a: 0.5, weight: (u) => 0.4 + Math.sin(Math.PI * u) });
    pool(g, nk[0] - 30 * sg, nk[1] + H * 0.62, 60, 22, '#c8ad80', 0.3);
    g.restore();
    shadeEdge(g, BL, { color: o.fluffSh, alpha: 0.42, width: 16, dx: -4, dy: -6 });
    pen(g, BL, { closed: true, w: 2, a: 0.6, wob: 1.0, f: 4 });
    // little thistledown wisps along the edge (they stir gently)
    g.strokeStyle = 'rgba(255,252,242,0.95)'; g.lineWidth = 1.4; g.lineCap = 'round';
    for (let i = 0; i < BL.length; i += 9) { const p = BL[i], q = BL[(i + 2) % BL.length], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, nx = dy / d * sg, ny = -dx / d * sg, w = Math.sin(t * 2 + i) * 0.4;
      for (const s2 of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (nx * Math.cos(s2 + w) - ny * Math.sin(s2 + w)) * 7 * sg, p[1] + (ny * Math.cos(s2 + w) + nx * Math.sin(s2 + w)) * 7 * sg); g.stroke(); } }
    g.restore();
  }
  function pillowDraw(g, R) {
    const c = R.Hd.c, sg = R.sg, top = c[1] + RY * 0.55, bot = 4, cx = c[0] + 6 * sg, rx = 82, at = [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180];
    const PL = smooth([[cx - rx, bot - 6], [cx - rx - 8, (top + bot) / 2], [cx - rx + 10, top + 4], [cx, top - 6], [cx + rx - 10, top + 4], [cx + rx + 8, (top + bot) / 2], [cx + rx, bot - 6], [cx, bot + 2]], true, 6);
    fillWith(g, PL, fluffF, at);
    g.save(); path(g, PL); g.clip(); pool(g, cx - 20 * sg, top + 14, 50, 14, '#ffffff', 0.55); pool(g, cx, bot - 8, rx, 14, '#c8ad80', 0.35); g.restore();
    shadeEdge(g, PL, { color: o.fluffSh, alpha: 0.4, width: 12, dx: -3, dy: -4 });
    pen(g, PL, { closed: true, w: 2, a: 0.62, wob: 0.8 });
    // a stitched seam round the edge
    g.save(); g.setLineDash([5, 6]); g.strokeStyle = rgba(o.fluffSh, 0.5); g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx, (top + bot) / 2, rx - 12, (bot - top) / 2 - 8, 0, 0, TAU); g.stroke(); g.restore();
  }
  // ---- the head (the design's paintHead on a sphere with yaw / pitch / roll, with the rig's face and props)
  function headDraw(g, R) {
    const { Hd, raw: P, MZ } = R, lag = R.lag[0], c = Hd.c, th = Hd.thH, sg = sgn(Math.sin(th) || R.sg);
    const Pt = (lon, lat, d) => headPt(Hd, lon, lat, d);
    const vis = (q) => clamp((q[2] - 0.08) / 0.22);
    const { Mc, mrx, mry } = MZ;
    const sphere = ellipse(0, 0, RX, RY, 56).map(([x, y]) => { x *= 1 - 0.05 * y / RY; const q = rot([x, y], Hd.rot2); return [c[0] + q[0], c[1] + q[1]]; });
    const D = Pt(0, 0.5, 0.6), dome = ellipse(D[0], D[1], 0.6 * RX, 0.42 * RY, 24, Hd.rot2);
    const HEAD = smooth(hullPts(sphere.concat(Mc[2] > -0.3 ? ellipse(Mc[0], Mc[1], mrx, mry, 24, Hd.rot2) : [], dome)), true, 3);
    const at = [c[0] + FD[0], c[1] + FD[1] + 260];
    // the antennae: two, from two roots on the brow, curving gently back, soft round tips; bent by the lag and the state
    const L = RY * 1.4;
    const antennae = [-1, 1].map((sd) => { // sd = -1 the near antenna (lon < 0 when facing left)
      const near = sd < 0, r = Pt(sd * 0.26 * sg, 0.68, 1.02), up = P.antUp, dr = P.antDroop, wig = P.antWig * (near ? 1 : -0.8) + 0.12 * Math.sin(P.t * 1.3 + sd);
      const splay = 1 - clamp(Math.abs(sideK(th))), latS = (near ? 1 : -1) * splay;
      const f1 = near ? [-4, 0.32] : [-8, 0.42], f2 = near ? [0.3, 0.66] : [0.16, 0.88], f3 = near ? [0.86, 0.74] : [0.66, 1.02];
      const sm2 = P.stream || 0, bk = (b) => b * (1 - 0.35 * up * (1 - sm2)) + 0.4 * dr + 0.75 * sm2, uu = (u) => u * (1 + 0.15 * up - 0.45 * dr - 0.4 * sm2);
      const p1 = headVec(Hd, r, -f1[0], L * uu(f1[1]), latS * L * 0.08);
      const p2 = headVec(Hd, r, -L * bk(f2[0]) + 4 * wig, L * uu(f2[1]) + 3 * wig, latS * L * 0.3);
      let p3 = headVec(Hd, r, -L * bk(f3[0]) + 8 * wig, L * (uu(f3[1]) - 0.5 * dr) + 5 * wig, latS * L * 0.55);
      const p2l = [p2[0] + lag[0] * 0.5, p2[1] + lag[1] * 0.5]; p3 = [p3[0] + lag[0] * 1.3, p3[1] + lag[1] * 1.3];
      return { pts: [r.slice(0, 2), p1, p2l, p3], depth: r[2], near };
    });
    const antDraw = (A) => { const Lm = limb(A.pts, [5.2, 3.6], 6), t = A.pts[3], tipR = 6.5;
      g.save(); path(g, Lm.shape); g.fillStyle = o.dark; g.fill(); g.restore();
      pen(g, Lm.shape, { closed: true, w: 1.5, a: A.near ? 0.7 : 0.55, f: 2 });
      g.save(); g.beginPath(); g.arc(t[0], t[1], tipR, 0, TAU); g.fillStyle = o.body; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(t[0] - tipR * 0.3, t[1] - tipR * 0.35, tipR * 0.35, 0, TAU); g.fill(); g.restore();
      pen(g, ellipse(t[0], t[1], tipR, tipR, 16), { closed: true, w: 1.6, a: A.near ? 0.75 : 0.6 }); };
    const antOrd = antennae.slice().sort((a, b) => a.depth - b.depth);
    antDraw(antOrd[0]);
    fillWith(g, HEAD, F, at);
    g.save(); path(g, HEAD); g.clip();
    // the pale muzzle: one soft shape from under the eyes down round the snout
    const lf = Pt(0, -0.2, 0.96), pale = smooth(hullPts(ellipse(Mc[0], Mc[1], mrx * 1.02, mry * 1.02, 24, Hd.rot2).concat(ellipse(lf[0], lf[1], 0.5 * RX * (0.55 + 0.45 * Math.cos(th)), 0.3 * RY, 20, Hd.rot2))), true, 3);
    if (Mc[2] > -0.3) {
      g.filter = 'blur(2px)'; g.fillStyle = rgba(o.face, 0.93); path(g, pale); g.fill(); g.filter = 'none';
      pool(g, Mc[0] - mrx * 0.25, Mc[1] - mry * 0.35, mrx * 0.7, mry * 0.45, '#ffffff', 0.35);
      shadeEdge(g, pale, { color: o.shadow, alpha: 0.12, width: 8, dx: -2, dy: -3 });
    }
    const lp = Pt(-0.25 * sg, 0.55); pool(g, lp[0], lp[1], 0.5 * RX, 0.26 * RY, o.light, 0.5);
    const sp = Pt(-0.45 * sg, 0.55); pool(g, sp[0], sp[1], 0.16 * RX, 0.1 * RY, '#ffffff', 0.35);
    for (const s of [-1, 1]) { const q = Pt(s * 0.88, -0.2), v = q[2]; if (v > 0.12) pool(g, q[0], q[1], 0.2 * RX * Math.max(0.4, v), 0.12 * RY, o.blush, 0.5 * Math.min(1, v * 1.6) + 0.35 * P.blush); }
    if (P.pink > 0.01) { pool(g, MZ.nose[0] + 2 * sg, MZ.nose[1] + 5, mrx * 0.5, mry * 0.38, '#f0607a', 0.9 * P.pink); pool(g, MZ.nose[0], MZ.nose[1] + 2, mrx * 0.16, mry * 0.12, '#ffffff', 0.5 * P.pink); }
    g.restore();
    form(g, HEAD, { shadow: o.shadow, sa: 0.32, sw: RX * 0.32, sdx: -RX * 0.08, sdy: -RY * 0.1 });
    // the cheek plate: one soft line from behind the near eye down to the jaw (fades out in the front view)
    { const ck = clamp(Math.abs(Math.sin(th)) / 0.35); if (ck > 0.02) {
        const a = Pt(-(0.64 + 0.2) * sg, 0.04), b = Pt(-(0.64 + 0.05) * sg, -0.45), e = MZ.off(mrx * (0.55 + 0.35 * Math.cos(th)) * sg, mry * 0.55);
        if (a[2] > 0.05) { g.save(); path(g, HEAD); g.clip(); g.globalAlpha *= ck; pen(g, [a.slice(0, 2), b.slice(0, 2), e], { w: 1.6, a: 0.4, weight: (t) => Math.sin(Math.PI * t) ** 0.7 }); g.restore(); } } }
    pen(g, HEAD, { closed: true, w: 2.6, a: 0.82, f: 2, seed: 41 });
    // eyes: two small buttons, the SAME size, always
    const R0 = 0.16 * RX, big = clamp(P.big);
    for (const s of [-1, 1]) { const q = Pt(s * 0.64, 0.14 + 0.1 * P.lookUp - 0.06 * P.lookDown), a = vis(q); if (a <= 0) continue;
      const E = { open: clamp(P.eye), big, happy: P.happy, cres: P.cres, squeeze: P.squeeze, sd: s * sg, dx: -(P.glance * 0.3 + P.look * 0.32) * R0 * sg, dy: -P.lookUp * 2.5 + P.lookDown * 2 };
      g.save(); g.globalAlpha *= a; g.translate(q[0], q[1]); g.rotate(Hd.rot2); eyeDraw(g, R0, E); g.restore(); }
    // the one-piece mouth
    { const a = vis([0, 0, Math.cos(th) + 0.3]); if (a > 0) {
        const mp = MZ.mouth;
        g.save(); g.globalAlpha *= a; g.translate(mp[0], mp[1]); g.rotate(Hd.rot2);
        mouthDraw(g, 0, 0, 0.36 * RX * P.mW, 0.5 + 0.5 * Math.abs(Math.cos(th * 0.9)), { open: P.mouth, smile: P.smile, oo: P.oo, narrow: P.narrow }); g.restore(); } }
    // the soup moustache: two little golden curls over the mouth
    if (P.moustache > 0.01) { const mp = MZ.mouth, w = 0.36 * RX; g.save(); g.globalAlpha *= clamp(P.moustache); g.translate(mp[0], mp[1] - 5); g.rotate(Hd.rot2); g.scale(0.55 + 0.45 * Math.abs(Math.cos(th)), 1);
      for (const s of [-1, 1]) { const sh = smooth([[0, 0], [s * w * 0.35, -4], [s * w * 0.75, -2], [s * w * 0.95, 3], [s * w * 0.7, 2], [s * w * 0.35, 3]], true, 4);
        g.save(); path(g, sh); g.fillStyle = '#e8a848'; g.fill(); g.restore(); pen(g, sh, { closed: true, w: 1.3, a: 0.6 }); }
      g.fillStyle = '#e8a848'; g.beginPath(); g.ellipse(w * 0.55, 6, 2.2, 3.4, 0, 0, TAU); g.fill(); g.restore(); }
    antDraw(antOrd[1]);
    // the snowflake on his nose (it puffs away on the "choo!")
    if (P.snow > 0.01 && P.snowFly < 1) { const n = MZ.nose, u = Math.max(0, P.snowFly);
      drawSnowflake(g, n[0] - sg * 70 * u + 10 * Math.sin(u * 9), n[1] - 10 - 60 * u * (1 - 0.4 * u), 11 + 4 * u, P.t * 0.6 + u * 4, P.snow * (1 - u)); }
    // the blade of grass on his nose; it wobbles, tips and flops over his eyes
    if (P.grass > 0.01) grassDraw(g, R, Pt);
  }
  // a flat tapered blade of grass with a midrib, paler and yellower than him: balanced tipped on his nose, wobbling;
  // then it tips and flops, draping in a curve over his eyes with one end hanging past his cheek
  function grassDraw(g, R, Pt) {
    const { raw: P, MZ } = R, sg = sgn(Math.sin(R.Hd.thH) || R.sg), N = 14, len = 130;
    const f = clamp(P.flop), fall = sstep(0.42, 0.72, f), st = clamp((f - 0.72) / 0.28), bounce = Math.sin(st * Math.PI * 2) * (1 - st) * 0.1;
    const wob = (0.16 * Math.sin(P.t * TAU * 1.1) + 0.08 * Math.sin(P.t * TAU * 2.3)) * (1 + 2.5 * bell(f, 0, 0.45)) * (1 - fall);
    const base = MZ.nose, A = [];
    for (let i = 0; i <= N; i++) { const s = i / N, a = -Math.PI / 2 - sg * 0.95 + wob * (0.3 + s) + sg * 0.15 * s * s, r = len * s; A.push([base[0] + Math.cos(a) * r, base[1] - 3 + Math.sin(a) * r]); }
    // draped: from the far brow, across both eyes, past the near cheek, the end hanging down
    const path0 = [[0.95, 0.62], [0.7, 0.3], [0.3, 0.26], [-0.2, 0.24], [-0.64, 0.12], [-0.9, -0.2], [-1.0, -0.5]];
    const B = [];
    for (let i = 0; i <= N; i++) { const s = i / N, x = s * (path0.length - 1), j = Math.min(path0.length - 2, Math.floor(x)), u = x - j;
      const lon = lerp(path0[j][0], path0[j + 1][0], u) * sg, lat = lerp(path0[j][1], path0[j + 1][1], u) + bounce * Math.sin(Math.PI * s);
      const q = Pt(lon, lat, 1.07); B.push([q[0] + sg * Math.max(0, s - 0.8) * 40, q[1] + Math.max(0, s - 0.72) * 230 - Math.max(0, 0.12 - s) * 120]); }
    const pts = A.map((p, i) => { const q = B[i], arc = Math.sin(Math.PI * fall) * 30; return [lerp(p[0], q[0], fall) - sg * arc * 0.5, lerp(p[1], q[1], fall) - arc]; });
    const Lm = limb(pts, [5, 15, 18, 17, 14, 9, 2.5], 3);
    g.save(); g.globalAlpha *= clamp(P.grass * 2);
    path(g, Lm.shape); g.fillStyle = '#d4e27c'; g.fill();
    g.save(); g.clip(); pool(g, pts[4][0], pts[4][1], 26, 34, '#f4f4b8', 0.6); pool(g, pts[11][0], pts[11][1], 20, 26, '#a8c050', 0.4); g.restore();
    shadeEdge(g, Lm.shape, { color: '#6a8a20', alpha: 0.3, width: 6, dx: -1, dy: -2 });
    pen(g, Lm.shape, { closed: true, w: 1.7, a: 0.78 });
    pen(g, Lm.line.slice(3, -3), { w: 1.3, a: 0.45, weight: (t) => Math.sin(Math.PI * t) ** 0.6 });
    g.restore();
  }

  // ---------------------------------------------------------------- compose
  function paint(g, R) {
    const L = R.legs, A = R.arms, raw = R.raw, sxa = Math.abs(R.Fr.sx), P = R.props;
    const legsOrd = [L.near, L.far].sort((a, b) => a.depth - b.depth), armsOrd = [A.near, A.far].sort((a, b) => a.depth - b.depth);
    const nearLeg = legsOrd[1], farLeg = legsOrd[0], nearArm = armsOrd[1], farArm = armsOrd[0];
    const AB = abdomenShape(R);
    const leafX = R.Fr.pv[0] - 26 * R.sg, LW = 400;
    if (raw.leaf > 0.01) { g.save(); g.globalAlpha *= clamp(raw.leaf * 2); drawLeaf(g, leafX, -4, LW, R.sg, 'back'); g.restore(); }
    const frontV = sxa < 0.4;
    if (raw.curlK > 0.3) { g.save(); g.globalAlpha *= clamp((raw.curlK - 0.3) / 0.4); pillowDraw(g, R); g.restore(); }
    const fidBoth = raw.fid > 0.5;
    if (!fidBoth || farArm.depth < -0.02) { if (!(raw.curlK > 0.5) && !(raw.blanket > 0.5)) armDraw(g, R, farArm); }
    wingDraw(g, R);
    if (!frontV) { shinDraw(g, R, farLeg); thighDraw(g, R, farLeg); }
    abdomenDraw(g, R, AB);
    if (frontV) { shinDraw(g, R, farLeg); thighDraw(g, R, farLeg); }
    shinDraw(g, R, nearLeg); thighDraw(g, R, nearLeg);
    jacketDraw(g, R);
    if (raw.leaf > 0.01) { g.save(); g.globalAlpha *= clamp(raw.leaf * 2); drawLeaf(g, leafX, -4, LW, R.sg, 'front'); g.restore(); }
    if (raw.blanket > 0.01) { blanketDraw(g, R); if (raw.blanket > 0.5) { shinDraw(g, R, farLeg, true); shinDraw(g, R, nearLeg, true); } }
    if (raw.curlK > 0.5) for (const a of armsOrd) armDraw(g, R, a);
    if (raw.blanket > 0.5 && !(raw.curlK > 0.5)) armDraw(g, R, farArm);
    if (raw.scarf > 0.5) { scarfDraw(g, R, 'tail'); scarfDraw(g, R, 'wrap'); }
    else if (raw.bowtie > 0.5 && raw.blanket < 0.5 && raw.curlK < 0.5) bowTieDraw(g, R);
    if (P.fidHold) { drawFiddle(g, P.fidHold.c[0], P.fidHold.c[1], P.fidHold.ang, P.fidHold.s, R.sg);
      if (P.fidHold.lap) { const h = P.fidHold.lap, hs = ellipse(h[0], h[1], 10.5, 10, 18); fillWith(g, hs, F, [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180]); pen(g, hs, { closed: true, w: 1.8, a: 0.75 }); } }
    const armAfterHead = raw.wheee > 0.5 || raw.callDown > 0.5 || raw.wave > 0.5 || raw.balance > 0.5 || raw.sing > 0.5;
    if (!fidBoth && !(raw.curlK > 0.5) && !armAfterHead) armDraw(g, R, nearArm);
    headDraw(g, R);
    if (P.bowl) drawBowl(g, P.bowl.c[0], P.bowl.c[1] - 8, P.bowl.w);
    if (fidBoth && !raw.noFiddle) {
      const fp = P.fidPlay; drawFiddle(g, fp.c[0], fp.c[1], fp.ang, 1, R.sg);
      if (farArm.depth >= -0.02) armDraw(g, R, farArm); else { const h = farArm.H, hs = ellipse(h[0], h[1], 10.5, 10, 18); fillWith(g, hs, F, [R.Fr.J[0] + FD[0], R.Fr.J[1] + FD[1] + 180]); dark(g, hs, 0.2); pen(g, hs, { closed: true, w: 1.8, a: 0.75 }); }
      drawBow(g, P.bowL[0], P.bowL[1]); armDraw(g, R, nearArm);
    } else if (!(raw.curlK > 0.5) && armAfterHead) armDraw(g, R, nearArm);
    if (raw.lieK > 0.5 && false) armDraw(g, R, nearArm);
  }
  const toCaller = (p, o2 = {}) => { if (o2.x === undefined && o2.y === undefined && o2.scale === undefined && o2.face === undefined) return { x: p[0], y: p[1] };
    const f = o2.face ?? 1, s = o2.scale ?? 1; return { x: (o2.x ?? 0) + f * s * p[0], y: (o2.y ?? 0) + s * p[1] }; };
  return {
    STRIDE, HOP_STRIDE, height: 330, colors: o,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawHead(g, st = {}) { headDraw(g, rigFromState(st)); },   // the head + antennae only (design gates / body studies)
    drawAt(g, poseFn, t, o2 = {}) { paint(g, rigAt(poseFn, t, o2)); },
    feet(st = {}, o2) { const R = rigFromState(st); return ['far', 'near'].map((n) => ({ ...toCaller(R.legs[n].p, o2), planted: R.legs[n].planted })); },
    feetAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return ['far', 'near'].map((n) => ({ ...toCaller(R.legs[n].p, o2), planted: R.legs[n].planted })); },
    headAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.Hd.c, o2); },
    eyeAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); const a = headPt(R.Hd, -0.64, 0.14), b = headPt(R.Hd, 0.64, 0.14); return toCaller(L2p(a, b, 0.5), o2); },
    mouthAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.MZ.mouth, o2); },
    noseAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.MZ.nose, o2); },
    handAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.arms.near.H, o2); },
    handsAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return [toCaller(R.arms.far.H, o2), toCaller(R.arms.near.H, o2)]; },
    fiddleAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2), f = R.props.fidPlay && R.raw.fid > 0.5 ? R.props.fidPlay : R.props.fidHold; if (!f) return null; return { ...toCaller(f.c, o2), ang: f.ang }; },
    seatAt(poseFn, t, o2 = {}) { const R = rigAt(poseFn, t, o2); return toCaller(R.seat, o2); },
    shadow(g, st = {}) { if ((st.perch || 0) > 0.5) return; const lie = ease(clamp(Math.max(st.curl || 0, st.lie || 0, st.sit || 0, st.sled || 0)));
      const cu = ease(clamp(st.curl || 0)); pool(g, 8 + 6 * lie + 90 * cu, 2, 78 + 26 * lie + 90 * cu, 12 + 4 * lie, '#5a4630', 0.4); pool(g, 8 + 90 * cu, 0, 50 + 80 * cu, 6, '#4a3622', 0.3); },
  };
}
