// puppy3: the puppy of "The Town Mouse and the Country Mouse", in the owner's approved design (fables/_tcm/puppy.js,
// option C "Scruffy terrier pup"): wheaten and tufty, a soft grey saddle, folded flop ears, a little beard. A roly-poly,
// cat-sized pup (about 320 units to the top of the head; the mice are ~215, cat3 ~400), never a big dog.
//
// Built as ONE 3D MODEL seen at a yaw, with cousins3's one-form technique everywhere:
//  - the HEAD is a model of spheres (cranium, back of the skull, two cheeks, a short muzzle as a sweep of shrinking
//    spheres, and the beard) drawn every frame as the projected UNION of the spheres: one silhouette from crown to
//    nose to beard, one fur fill, one shading, one ink line. No muzzle piece, no seam, in profile, 3/4 and front.
//    Every face feature is a point on that model: the nose and mouth sit on the centre line (z = 0), the eyes, brows,
//    cheeks and ears are mirror pairs, so the face is centred and symmetrical at every yaw. Equal button eyes (the far
//    one slides round the rim and is cut by it, never shrunk).
//  - the BODY is the union of spheres too (haunch, belly, chest, neck): one round barrel that turns to the front.
//  - the LEGS are short, chunky and properly jointed, drawn as soft capsules that share one fur fill and one outer
//    ink line: front legs shoulder -> elbow (back) -> WRIST -> soft round paw (the wrist folds in the swing); hind legs
//    hip -> knee (forward) -> HOCK pointing back -> foot -> paw. Joints solved in 3D (ik in each leg's own plane).
//  - the EARS are folded flaps hinged on a fold line on the crown, rotated in 3D about it: folded over (rest), lifted
//    up and out (woof / excited), flying with the bounce; the inside shows when a flap flips.
//
// FACING: drawn facing LEFT, paws on the ground at y = 0 (mirror with scale(-1, 1) to face right; gaits move the root
// LEFT). turn 0..1 turns him round through the front view (0.5); at 1 the picture is the mirrored turn-0 picture
// (swap your transform, set turn 0 and a fresh since). The paws step round during a turn (they never skate).
//
//   const pup = makePuppy3(res, seed)
//   pup.draw(g, st) / pup.drawAt(g, poseFn, t, { since })   springs: the head leads, the body, ears (flap), tail,
//                                beard and crown tufts follow through; planted paws never lag (they use the raw pose)
//   pup.STRIDE / pup.BSTRIDE     travel per walk / bound cycle: walk = distance / STRIDE, bound = distance / BSTRIDE,
//                                move the root LEFT by exactly that distance (feet never slide)
//   pup.pawsAt(poseFn, t, o) / pup.paws(st, o)  -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted}
//   pup.headAt / noseAt / mouthAt (poseFn, t, o), pup.head / nose / mouth (st, o)  -> {x, y}
//        o = { x, y, scale, face } gives page coordinates through your transform translate(x, y) scale(face*scale, scale)
//   pup.shadow(g, st, height)    soft ground shadow (draw it first)
//   exports: makePuppy3, STRIDE, BSTRIDE, walkRest(p), boundRest(p), skidX(u), PUPPY (colours)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t (seconds: breathing, blinks, glances, ear twitches, idle tail wag), life 0..1 (idle life)
//   eye 0..1, noBlink, eyeBig 0..1, mouth 0..1 (one-piece mouth, lip-sync), smile (default 0.6), tongue 0..1 (a pink
//   tongue tip: panting when the mouth is open, a little 'blep' when shut)
//   headTilt rad (+ nose up), headRoll rad (a curious sideways tilt), headTurn (default 0.25: the face turned a little
//   toward us; 0 = pure profile), headX, headY, earsUp 0..1 (lift both ears), earUpNear / earUpFar, tailLift rad
//   EXPRESSIONS (weights): happy (closed smiling eyes, big smile), excited (round eyes, open smile, ears up, tongue,
//   a happy wiggle), oops (surprised: round eyes, brows up, a little 'o', ears up), curious (head tilt, one ear up,
//   eyes bright)
//   turn 0..1    see FACING
//   GAITS        walk (cycles) + walkAmt 0..1        a trot-walk; walk = distance / STRIDE (stop on walkRest(p), as cat3)
//                bound (cycles) + boundAmt 0..1      the bouncy happy gallop (bound = distance / BSTRIDE): front paws
//                                                    land together, then the hind pair, flight in between, the body
//                                                    rocks, ears fly, tongue out. Use it for bounding in AND bounding off.
//   ACTIONS      skid  PHASE (~1.1 s): front legs braced, bottom down, sliding on a polished floor with comic surprise;
//                      it is MEANT to slide: move the root by skidX(u) * distance (the paws ride with the root, with
//                      little squeak lines). A squash as he stops, then he stands up.
//                bump  PHASE (~1.3 s): bonk into a table leg (the front of his head at headAt + ~70 units forward):
//                      a tiny comic jolt (head back, squash, eyes shut, ears flip up), a dazed shake, then a happy 'oops'
//                      with a tongue blep. Not hurt.
//                woof  PHASE (~0.55 s, one woof; run it twice for "woof, woof!"): ears flap up and out, mouth open,
//                      happy closed eyes, front paws bounce: friendly, no teeth.
//                sniff 0..1  nose to the floor, tail up, sniffing (sniffX -1..1 swings the nose side to side)
//                wag   0..1  a big wag: tail and the whole hindquarters
//                playBow 0..1  chest down on the forearms, bottom up, tail wagging, happy open smile
//                sit   0..1  sit: haunches down, front legs straight
import { pool, smooth, ellipse, bbox, sprite, drawSprite, furEdge, rgba, shade, tint, mix, clamp, lerp, ease, penLine, hatch, looseWash, blooms, soften, path } from '../watercolor.js';
import { buttonEye, PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, rot, on } from './rig3.js';

export const PUPPY = { fur: '#dcc39a', saddle: '#9c948a', ear: '#b0906a', earIn: '#a88a74', muzzle: '#efe0c4', nose: '#2e2220', blush: '#e8887c' };
const C = PUPPY;

// ---------------------------------------------------------------- geometry (internal: facing RIGHT, y down, z toward us)
const BC = [0, -128];                                  // body centre (pivot)
// haunch, belly, chest (each with a pair either side, so he is round and plump seen from the front), neck
const BODY_S = [[-60, -128, 0, 56], [-60, -126, 22, 48], [-60, -126, -22, 48], [-10, -124, 0, 54], [42, -132, 0, 60], [42, -128, 22, 52], [42, -128, -22, 52], [84, -170, 0, 42]];
const NECK = [86, -176], HV0 = [26, -58];             // head centre = neck + HV0 (+ headX/Y)
const TAIL_ROOT = [-104, -158], TAIL_N = 7, TAIL_L = 62;
// legs: [name, root (body-local), rest x (root space), hind?, z side, walk phase, bound phase]
const LEGS = [
  ['hindFar', [-60, -114], -56, true, -1, 0.5, 0.56], ['foreFar', [72, -118], 70, false, -1, 0.75, 0.07],
  ['hindNear', [-60, -114], -56, true, 1, 0, 0.5], ['foreNear', [72, -118], 70, false, 1, 0.25, 0]];
const ZR = { hind: 36, fore: 36 }, ZP = { hind: 44, fore: 44 };   // paws a little wider than hips: slightly splayed, sturdy from the front
const THIGH = 46, SHIN = 42, FOOT = 28, UPPER = 48, FORE = 46;
const RAD = { hind: [30, 21, 16, 15], fore: [25, 20, 16, 15] };
const PAW_RX = 23, PAW_RY = 14.5;
const HS = 68 / 60;                                   // the head model is drawn at this scale
// the head (head-local: x forward, y down, z toward us at yaw 0)
const CR = 60;
const HEAD_S = (() => {
  const L = [[0, 0, 0, CR], [-12, -4, 0, 55], [16, 22, 30, 34], [16, 22, -30, 34]];
  const N = 8; for (let i = 0; i < N; i++) { const s = i / (N - 1); L.push([lerp(26, 72, s), lerp(16, 24, s), 0, lerp(38, 22, Math.pow(s, 0.8))]); }
  L.push([46, 46, 0, 25], [62, 46, 0, 19]);             // the beard under the muzzle
  return L;
})();
const EYE = (() => { const a = 0.56, e = 0.22, r = CR * 1.0; return [r * Math.cos(e) * Math.cos(a), -r * Math.sin(e), r * Math.cos(e) * Math.sin(a)]; })();
const NOSE = [87, 15, 0], MOUTH = [76, 38, 0];
const EAR_A = [6, -56, 26], EAR_B = [-22, -40, 50], EAR_L = 60;   // fold line front / back (z for the near side)
const EAR_SHAPE = [[-0.2, 0], [0.5, -0.06], [1.22, 0], [1.26, 0.48], [1.1, 0.88], [0.78, 1.06], [0.42, 1.02], [0.1, 0.78], [-0.18, 0.36]];
const EAR_REST = 2.2;                                   // flap angle about the fold: 0 pricked up, 2.2 folded forward-down
const OBL = 0.3, OBLY = 0.08;

export const STRIDE = 84;
export const BSTRIDE = 210;
const LIFT = 18, BDUTY = 0.3, BLIFT = 30, BH = 38;
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
export const boundRest = (p) => Math.ceil(p - 1e-6);
export const skidX = (u) => (u <= 0 ? 0 : u >= 0.8 ? 1 : 1 - (1 - u / 0.8) ** 2);

function walkPaw(q) { // as cat3: stance q in [-0.02, 0.78]
  q = fr(q + 0.02) - 0.02;
  if (q < 0.78) return [-STRIDE * (q - 0.38), 0, 0];
  const u = (q - 0.78) / 0.22, s = Math.sin(Math.PI * u);
  return [-STRIDE * 0.4 + STRIDE * 0.8 * easeInOut(u), LIFT * s ** 0.8, s];
}
function boundPaw(q, hind) { // stance first (planted, moving back with the travel), then the swing
  q = fr(q);
  if (q < BDUTY) return [BSTRIDE * (BDUTY / 2 - q), 0, 0];
  const u = (q - BDUTY) / (1 - BDUTY), s = Math.sin(Math.PI * u);
  const reach = hind ? -60 * s * (1 - u) ** 1.1 : 62 * s * u ** 1.2; // hind legs trail after the push, front legs reach to land
  return [BSTRIDE * (-BDUTY / 2 + BDUTY * easeInOut(u)) + reach, BLIFT * s ** 0.7 + (hind ? 10 : 18) * s, s];
}

// ---------------------------------------------------------------- 3D helpers
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const toW = (p, phi) => { const c = Math.cos(phi), s = Math.sin(phi); return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; };
const scr = (W, cB) => ({ x: W[0] + OBL * W[2] * cB, y: W[1] - OBLY * W[2], d: W[2] });
function ik3(S, T, a, b, hint, stretch = 1.15) {
  const D = v3.sub(T, S), L = v3.len(D) || 1e-6, u = v3.mul(D, 1 / L);
  if (L > a + b) { const k = Math.min(stretch, L / (a + b)); a *= k; b *= k; }
  const dd = clamp(L, Math.abs(a - b) + 0.01, (a + b) * 0.9999);
  const x = (a * a - b * b + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, a * a - x * x));
  const p = v3.norm(v3.sub(hint, v3.mul(u, v3.dot(hint, u))));
  return { E: v3.add(S, v3.add(v3.mul(u, x), v3.mul(p, h))), T: v3.add(S, v3.mul(u, dd)) };
}
function rotAxis(v, k, a) { // Rodrigues: v about unit axis k by a
  const c = Math.cos(a), s = Math.sin(a), kv = v3.cross(k, v), d = v3.dot(k, v);
  return [v[0] * c + kv[0] * s + k[0] * d * (1 - c), v[1] * c + kv[1] * s + k[1] * d * (1 - c), v[2] * c + kv[2] * s + k[2] * d * (1 - c)];
}
// head-local -> pitched (nose up = +pitch) -> yawed: {x, y, d}
function headProj(p, pitch, phi) { const cp = Math.cos(-pitch), sp = Math.sin(-pitch); const x = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp; const c = Math.cos(phi), s = Math.sin(phi); return { x: x * c - p[2] * s, y, d: x * s + p[2] * c }; }

// the union of circles [x, y, r] as ONE soft ring round the origin (cousins3's), with a scruffy terrier edge
const NR = 220;
function unionRing(ells, scruff = 0, sd = 0) {
  const r = new Float64Array(NR);
  for (let i = 0; i < NR; i++) {
    const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (const [ex, ey, rr] of ells) { const b = dx * ex + dy * ey, D = b * b - (ex * ex + ey * ey - rr * rr); if (D < 0) continue; const s = b + Math.sqrt(D); if (s > r[i]) r[i] = s; }
  }
  let cur = r;
  for (let pass = 0; pass < 2; pass++) {
    const out = new Float64Array(NR);
    for (let i = 0; i < NR; i++) { let m = 0, w = 0; for (let k = -7; k <= 7; k++) { const ww = 8 - Math.abs(k); m += cur[(i + k + NR) % NR] * ww; w += ww; } out[i] = Math.max(cur[i], m / w * 0.99); }
    cur = out;
  }
  const pts = [];
  for (let i = 0; i < NR; i++) {
    const a = i / NR * TAU, tuft = scruff ? scruff * Math.max(0, Math.sin(a * 23 + sd + 1.3 * Math.sin(a * 7 + sd))) ** 3 : 0;
    pts.push([Math.cos(a) * cur[i] * (1 + tuft), Math.sin(a) * cur[i] * (1 + tuft)]);
  }
  return pts;
}
function capsule(A, B, ra, rb, n = 10) {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1e-6, ang = Math.atan2(dy, dx);
  const s = clamp((ra - rb) / d, -0.95, 0.95), off = Math.acos(s), pts = [];
  for (let k = 0; k <= n; k++) { const a = ang + off + (TAU - 2 * off) * k / n; pts.push([A[0] + ra * Math.cos(a), A[1] + ra * Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = ang - off + 2 * off * k / n; pts.push([B[0] + rb * Math.cos(a), B[1] + rb * Math.sin(a)]); }
  return pts;
}

// a square of fur paint, clipped out by every form each frame (so forms that touch share one fill: no seams)
function furField(res, col, half, sd, o = {}) {
  const F = [[-half, -half], [half, -half], [half, half], [-half, half]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = PAPER; path(g, F); g.fill();
    looseWash(g, F, col, { opacity: 0.92, seed: sd + 1, shift: 2, reserves: 0 });
    blooms(g, F, o.blooms || [tint(col, 0.14), shade(col, 0.08), mix(col, '#c8a070', 0.3)], { n: o.n || 14, size: 0.12, seed: sd + 2, alpha: 0.3 });
    soften(g, 0.9 * res);
    hatch(g, F, { color: shade(col, 0.45), count: o.hatch ?? Math.round(half * half / 60), len: 7, width: 0.8, alpha: 0.3, seed: sd + 3, dir: () => Math.PI * 0.5 + 0.3 });
  }, { seed: sd + 6, grain: 0.12, margin: 0 });
}

// ---- the mouth: a smile that opens into ONE D-shaped mouth with a pink tongue, or a little 'o' (cousins3's)
function mouthDraw(g, x, y, w, k, M) {
  const open = clamp(M.open), sm = clamp(M.smile, -0.4, 1), oo = clamp(M.oo);
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const inkS = () => { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.1; g.stroke(); };
  const hw = w * (0.44 + 0.08 * open), lift = w * 0.1 * sm, curve = w * 0.3 * sm;
  if (oo > 0.35 && open < 0.85) {
    const rx = w * (0.13 + 0.05 * oo + 0.06 * open), ry = w * (0.15 + 0.07 * oo + 0.16 * open);
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); g.fillStyle = '#6b2a24'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, ry * 1.3, rx, ry * 0.6, 0, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); inkS();
  } else if (open > 0.04) {
    const top = lerp(curve * 0.9, w * 0.06, clamp(open * 2)), d = Math.max(top + w * 0.08, w * (0.12 + 0.62 * open)) + Math.max(0, lift);
    const sh = () => { g.beginPath(); g.moveTo(-hw, -lift); g.quadraticCurveTo(0, top, hw, -lift); g.quadraticCurveTo(hw * 0.9, d, 0, d); g.quadraticCurveTo(-hw * 0.9, d, -hw, -lift); g.closePath(); };
    sh(); g.fillStyle = '#6b2a24'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ec8e86'; g.beginPath(); g.ellipse(0, d * 1.02, hw * 0.62, (d - top) * 0.52, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba('#b85a56', 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, d * 0.62); g.lineTo(0, d); g.stroke(); g.restore();
    sh(); inkS();
  } else {
    g.beginPath(); g.moveTo(-hw, -lift * 0.8); g.quadraticCurveTo(-hw * 0.5, curve * 1.1, 0, curve * 0.35); g.quadraticCurveTo(hw * 0.5, curve * 1.1, hw, -lift * 0.8); inkS();
  }
  g.restore();
}

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 1, smile: 0.6, headTurn: 0.25 };
const PHASES = new Set(['walk', 'bound', 'skid', 'bump', 'woof']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => st[k] ?? DEF[k] ?? 0;
  const P = { bx: 0, by: 0, pitch: 0, sx: 1, sy: 1, rdy: 0, wigX: 0, wigY: 0,
    nvx: v('headX'), nvy: v('headY'), ha: v('headTilt'), roll: v('headRoll'), hturn: v('headTurn'),
    eye: v('eye'), happy: v('happy'), big: v('eyeBig'), mouth: v('mouth'), smile: v('smile'), oo: 0, brow: 0, tongue: v('tongue'),
    earN: v('earsUp') + v('earUpNear'), earF: v('earsUp') + v('earUpFar'), earTw: [0, 0], tLift: v('tailLift'), wagA: 0, wagF: 1.6,
    foreX: 0, hindX: 0, foreLift: 0, hindLift: 0, fa: 0, flex: 0, braced: 0, bowK: 0, sitK: 0, crouch: 0, bumpFx: 0, skidFx: 0, sniffK: 0, twitch: 0 };
  const wa = clamp(v('walkAmt')), ba = clamp(v('boundAmt')), sit = clamp(v('sit')), bow = clamp(v('playBow')), sniff = clamp(v('sniff')), wag = clamp(v('wag'));
  const happy = clamp(v('happy')), excited = clamp(v('excited')), oops = clamp(v('oops')), curious = clamp(v('curious'));
  const skid = v('skid'), bump = v('bump'), woof = v('woof');
  P.skid = skid;
  const busy = clamp(Math.max(wa, ba, on(skid), on(bump), on(woof), sniff, bow));
  const life = clamp(v('life')) * (1 - busy);
  // idle: breathing, glances, blinks, ear twitches, a gentle wag
  const g1 = glance(t, 2.9, 3, 0.5), g2 = glance(t + 1.3, 3.7, 6, 0.5);
  P.ha += life * 0.06 * g1; P.hturn += life * 0.08 * g2; P.roll += life * 0.04 * g2;
  const bl = event(t, 4.1, 0.24, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.5;
  const tN = event(t + 1.7, 5.3, 0.4, 5), tF = event(t + 3.1, 6.7, 0.4, 9);
  if (tN >= 0) P.earTw[0] = Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.35 * life;
  if (tF >= 0) P.earTw[1] = Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.35 * life;
  P.wagA += 0.3 * life;
  // expressions
  if (happy > 0) { P.smile = lerp(P.smile, 0.95, happy); P.wagA += 0.5 * happy; P.earN -= 0.1 * happy; P.earF -= 0.1 * happy; }
  if (excited > 0) { P.big += excited; P.mouth = Math.max(P.mouth, 0.45 * excited); P.tongue = Math.max(P.tongue, 0.8 * excited); P.smile = lerp(P.smile, 1, excited);
    P.earN += 0.55 * excited; P.earF += 0.55 * excited; P.wagA += 1.2 * excited; P.wagF = lerp(P.wagF, 3.6, excited); P.by -= excited * 5 * Math.abs(Math.sin(t * TAU * 1.8)); P.ha += 0.06 * excited; }
  if (oops > 0) { P.big += oops; P.oo = Math.max(P.oo, oops); P.brow += oops; P.earN += 0.7 * oops; P.earF += 0.7 * oops; P.ha += 0.06 * oops; P.nvx -= 6 * oops; P.smile = lerp(P.smile, 0.2, oops); }
  if (curious > 0) { P.roll += 0.24 * curious; P.big += 0.45 * curious; P.earN += 0.85 * curious; P.earF -= 0.1 * curious; P.brow += 0.9 * curious; P.ha += 0.05 * curious; P.tLift += 0.2 * curious; P.smile = lerp(P.smile, 0.45, curious); }
  // walk
  if (wa > 0) { const ph = v('walk'); P.by -= wa * 4 * Math.cos(ph * 2 * TAU); P.pitch += wa * 0.015 * Math.sin(ph * TAU); P.nvy += wa * 3 * Math.cos(ph * 2 * TAU + 0.6); P.wagA += 0.4 * wa; }
  // the bound: lowest when a pair of paws is down (0.19, 0.69), up in the flights; rocking; ears fly; happy panting
  if (ba > 0) {
    const q = v('bound');
    P.by -= ba * BH * (0.5 - 0.5 * Math.cos(2 * TAU * (q - 0.19)));
    P.pitch += ba * 0.15 * Math.cos(TAU * (q - 0.19));
    P.nvy -= ba * 6 * Math.cos(TAU * (q - 0.3)); P.ha += ba * (0.08 - 0.08 * Math.cos(TAU * (q - 0.25)));
    P.earN += ba * (0.5 + 0.45 * Math.sin(TAU * (q + 0.1))); P.earF += ba * (0.5 + 0.45 * Math.sin(TAU * (q + 0.06)));
    P.mouth = Math.max(P.mouth, 0.35 * ba); P.tongue = Math.max(P.tongue, 0.9 * ba); P.smile = lerp(P.smile, 1, ba); P.big += 0.25 * ba;
    P.tLift += ba * (0.3 + 0.2 * Math.sin(TAU * q)); P.wagA += 0.5 * ba;
  }
  // sniff: nose down to the floor, tail up
  if (sniff > 0) {
    const k = ease(sniff), sx = v('sniffX');
    P.nvx += k * 30; P.nvy += k * 92; P.ha -= k * 0.62; P.pitch += k * 0.14; P.by += k * 8; P.hturn += k * 0.25 * sx - k * 0.1;
    P.tLift += k * 0.5; P.wagA += 0.6 * k; P.big += 0.25 * k; P.sniffK = k; P.crouch += 0.3 * k;
    const burst = Math.max(0, Math.sin(t * TAU * 0.7)); P.twitch = k * burst * Math.sin(t * TAU * 7);
    P.nvx += P.twitch * 2; P.mouth *= 1 - k;
  }
  // a big wag: tail and the whole hindquarters
  if (wag > 0) { const w = Math.sin(t * TAU * 2.4); P.wagA += 1.4 * wag; P.wagF = lerp(P.wagF, 2.4, wag); P.wigX += wag * 7 * w; P.wigY += wag * 3 * Math.abs(w); P.pitch += wag * 0.025 * w; P.smile = lerp(P.smile, 0.95, wag); P.tLift += 0.15 * wag; }
  // play-bow: chest down on the forearms, bottom up
  if (bow > 0) {
    const k = ease(bow); P.bowK = k; P.pitch += k * 0.32; P.by += k * 20; P.bx -= k * 4; P.ha += k * 0.34; P.nvx += k * 8; P.nvy -= k * 4;
    P.tLift += k * 0.45; P.wagA += 1.2 * k; P.wagF = lerp(P.wagF, 3, k); P.mouth = Math.max(P.mouth, 0.4 * k); P.tongue = Math.max(P.tongue, 0.7 * k); P.smile = lerp(P.smile, 1, k); P.big += 0.4 * k;
    P.earN += 0.3 * k; P.earF += 0.3 * k;
  }
  // sit
  if (sit > 0) { const k = ease(sit); P.sitK = k; P.pitch -= k * 0.62; P.by += k * 46; P.bx -= k * 22; P.ha += k * 0.2; P.nvx += k * 10; P.nvy += k * 6; P.tLift -= k * 0.7; }
  // skid (phase): braced front legs, bottom down, sliding with comic surprise, a squash at the stop
  if (skid > 0 && skid < 1) {
    const u = skid, b = key(u, [[0, 0], [0.08, 1], [0.8, 1], [0.95, 0.15], [1, 0]]);
    P.braced = b; P.pitch -= b * 0.32; P.by += b * 24; P.bx -= b * 8; P.foreX += b * 52; P.hindX += b * 24; P.crouch += b * 0.6;
    P.ha += b * 0.2 + 0.08 * bell(u, 0.7, 0.95); P.nvx -= b * 10;
    P.big += key(u, [[0, 0], [0.1, 1], [0.85, 1], [1, 0]]); P.oo = Math.max(P.oo, key(u, [[0.04, 0], [0.14, 1], [0.8, 1], [0.95, 0]])); P.brow += b;
    P.earN += b * 0.9; P.earF += b * 0.9; P.tLift += b * 0.55; P.wagA *= 1 - b;
    const sq = key(u, [[0.74, 0], [0.82, 1], [0.92, -0.25], [1, 0]]); P.sx *= 1 + 0.08 * sq; P.sy *= 1 - 0.1 * sq;
    P.skidFx = bell(u, 0.06, 0.82);
  }
  // bump (phase): a tiny comic bonk into a table leg
  if (bump > 0 && bump < 1) {
    const u = bump;
    const jolt = key(u, [[0, 0], [0.07, -0.2], [0.15, 1], [0.3, 0.55], [0.44, 0.2], [0.62, 0]]); // a quick bonk, but never faster than a 30 fps shutter can hold
    P.nvx -= jolt * 24; P.bx -= jolt * 12; P.ha += jolt * 0.22; P.sx *= 1 - 0.07 * jolt; P.sy *= 1 + 0.05 * jolt;
    P.eye *= 1 - key(u, [[0.12, 0], [0.15, 1], [0.34, 1], [0.42, 0]]);
    P.earN += key(u, [[0.09, 0], [0.19, 1.3], [0.36, 0.3], [0.56, 0]]); P.earF += key(u, [[0.09, 0], [0.2, 1.2], [0.38, 0.3], [0.58, 0]]);
    P.bumpFx = bell(u, 0.13, 0.42);
    const daze = bell(u, 0.4, 0.66); P.roll += daze * 0.16 * Math.sin((u - 0.4) * 46); P.sitK = Math.max(P.sitK, 0); P.crouch += 0.3 * bell(u, 0.14, 0.6);
    const ok = key(u, [[0.58, 0], [0.7, 1], [0.86, 1], [1, 0]]); // eases out before the phase ends: nothing snaps off when it does
    P.big += ok * 0.8; P.brow += ok * 0.8; P.tongue = Math.max(P.tongue, ok * 0.9); P.smile = lerp(P.smile, 0.9, ok); P.wagA += ok * 1.2; P.roll += ok * 0.12; P.earN += ok * 0.2;
  }
  // woof (phase): one friendly woof
  if (woof > 0 && woof < 1) {
    const u = woof, ant = key(u, [[0, 0], [0.22, 1], [0.52, 0]]), wf = key(u, [[0.16, 0], [0.56, 1], [0.7, 1], [0.97, 0]]); // eased so the ear flap never outruns a 30 fps shutter (no smeared, see-through ears)
    P.nvy += ant * 5 - wf * 9; P.ha += -ant * 0.05 + wf * 0.2; P.nvx += wf * 8; P.pitch += ant * 0.05 - wf * 0.07; P.by += ant * 6;
    P.mouth = Math.max(P.mouth, 0.95 * wf); P.tongue = Math.max(P.tongue, wf); P.happy = Math.max(P.happy, wf); P.smile = lerp(P.smile, 1, wf);
    P.earN += wf * 1.3 - ant * 0.1; P.earF += wf * 1.3 - ant * 0.1; P.foreLift += 14 * key(u, [[0.24, 0], [0.36, 1], [0.6, 0]]); P.tLift += 0.3 * wf; P.wagA += wf;
    P.sx *= 1 + 0.03 * ant - 0.02 * wf; P.sy *= 1 - 0.04 * ant + 0.04 * wf;
  }
  // breathing
  const br = Math.sin(t * TAU * 0.32);
  P.sy *= 1 + 0.012 * br; P.sx *= 1 + 0.004 * br;
  P.wag = P.wagA * Math.sin(t * TAU * P.wagF);
  return P;
}
function bodyMat(P) {
  const c = Math.cos(P.pitch), s = Math.sin(P.pitch);
  return (p) => { const x = (p[0] - BC[0]) * P.sx, y = (p[1] - BC[1]) * P.sy; return [BC[0] + P.bx + x * c - y * s, BC[1] + P.by + x * s + y * c]; };
}

const K = { head: kernel(2.8, 0.55, 0.5, 9), body: kernel(2.0, 0.5, 0.75, 11), ear: kernel(2.3, 0.22, 1.0, 13), tail: kernel(1.8, 0.3, 0.9, 9) };
const LAG = { head: 0, body: 0.05, ear: 0.1, tail: 0.12 };
const TAIL_DELAYS = [0, 0.05, 0.1, 0.16, 0.22];

export function makePuppy3(res = 1, seed = 41) {
  const s = (n) => seed * 100 + n;
  const field = furField(res, C.fur, 260, s(10));
  const hfield = furField(res * 1.2, C.fur, 110, s(20));
  const efield = furField(res * 1.2, C.ear, 160, s(30), { blooms: [shade(C.ear, 0.12), tint(C.ear, 0.1), C.saddle], hatch: 60 });
  const ifield = furField(res * 1.2, C.earIn, 160, s(40), { blooms: ['#e8b8a8', '#c99a86'], hatch: 20 });

  const phiOf = (P) => Math.PI * clamp(P.turn + P.hturn * (1 - 2 * P.turn), -0.1, 1.1);
  function fill(raw, st) { raw.walkPh = st.walk || 0; raw.boundPh = st.bound || 0; raw.tt = st.t || 0; return raw; }
  const solveT = (st, dl) => { const P = solve(st, dl); P.turn = clamp(st.turn ?? 0); return P; };

  // ---- legs: hip / shoulder from the (lagged) body; paws from the RAW pose (planted paws never lag)
  function legsSolve(raw, pb, phiB, phiH) {
    const Mb = bodyMat(pb), cB = Math.cos(phiB), out = {};
    const wa = clamp(raw.st.walkAmt || 0), ba = clamp(raw.st.boundAmt || 0), turn = raw.turn;
    LEGS.forEach(([name, root, restX, hind, zs, wOff, bOff], li) => {
      const R2 = Mb(root);
      let x = restX, y = 0, swing = 0;
      if (typeof raw.st.walk === 'number') { const [dx, lift, sw] = walkPaw(raw.walkPh + wOff); x += dx; y -= lift * wa; swing += sw * wa; } // as cat3: stop on walkRest(p)
      if (ba > 0) { const [dx, lift, sw] = boundPaw(raw.boundPh + bOff, hind); x += dx * ba; y -= lift * ba; swing += sw * ba; }
      x += hind ? raw.hindX : raw.foreX; y -= hind ? raw.hindLift : raw.foreLift * (zs > 0 ? 1 : 0.85);
      if (raw.sitK > 0) { const u = ease(clamp(raw.sitK * 1.3 - (hind ? 0 : 0.3))); x = lerp(x, hind ? restX + 34 : restX - 8, u); y -= 10 * Math.sin(Math.PI * u) * (hind ? 1 : 0.5); }
      if (raw.bowK > 0 && !hind) x += 52 * raw.bowK;
      // turning: each paw steps round in four little steps (lifting), so nothing skates
      let phiP = phiB;
      if (turn > 0 && turn < 1) { // four quarter-turns; in each, the paws step one after another (all down at 0, .25, .5, .75, 1)
        const w0 = [0.05, 0.25, 0.45, 0.65][[2, 0, 3, 1][li]], uq = turn * 4, b0 = Math.floor(uq), f = clamp((uq - b0 - w0) / 0.28);
        phiP = Math.PI * clamp((b0 + ease(f)) / 4, 0, 1); y -= 10 * Math.sin(Math.PI * f);
        swing = Math.max(swing, Math.sin(Math.PI * f) * 0.5);
      }
      const lifted = -y / 22;
      const RW = toW([R2[0], R2[1] + raw.rdy, zs * ZR[hind ? 'hind' : 'fore']], phiB);
      const PW = toW([x, y, zs * ZP[hind ? 'hind' : 'fore']], phiP);
      const fwd = [Math.cos(phiP), 0, Math.sin(phiP)];
      const planted = Math.abs(y) < 0.01 && !(raw.skid > 0 && raw.skid < 1) && (turn <= 0 || turn >= 1);
      let J;
      if (hind) {
        let fa = 0.48 + 0.5 * raw.crouch - 1.0 * clamp(lifted) * (1 - ba * 0.4) + 0.4 * ba * clamp(lifted);
        if (raw.sitK > 0) fa = lerp(fa, 1.5, ease(raw.sitK));
        const pc = v3.add(PW, v3.add(v3.mul(fwd, 6), [0, -12, 0]));
        const hock = v3.add(pc, v3.add(v3.mul(fwd, -Math.sin(fa) * FOOT), [0, -Math.cos(fa) * FOOT, 0]));
        const { E, T } = ik3(RW, hock, THIGH, SHIN, fwd, 1.18);
        J = [RW, E, T, pc];
      } else {
        let flex = clamp(swing * (1 - raw.braced)) * (1 - raw.bowK);
        const pc = v3.add(PW, v3.add(v3.mul(fwd, 4), [0, -12, 0]));
        let wr = [lerp(-6, 15, flex), -lerp(23, 15, flex)];
        if (raw.bowK > 0) wr = [lerp(wr[0], -30, raw.bowK), lerp(wr[1], -2, raw.bowK)];
        if (raw.braced > 0) wr = [lerp(wr[0], -12, raw.braced), lerp(wr[1], -20, raw.braced)];
        const wrist = v3.add(pc, v3.add(v3.mul(fwd, wr[0]), [0, wr[1], 0]));
        const { E, T } = ik3(RW, wrist, UPPER, FORE, v3.mul(fwd, -1), 1.18);
        J = [RW, E, T, pc]; J.flex = flex;
      }
      const S = J.map((p) => scr(p, cB));
      out[name] = { name, hind, zs, S, d: (S[0].d + S[3].d) / 2, phiP, flex: J.flex || 0, P: [x, y], planted, paw: scr(PW, cB) };
    });
    return out;
  }

  function tailSolve(tails, pb, phiB, rdy) {
    const Mb = bodyMat(pb), r0 = Mb(TAIL_ROOT), cB = Math.cos(phiB), ds = TAIL_L / TAIL_N;
    let p = [r0[0], r0[1] + rdy, -4]; const pts = [scr(toW(p, phiB), cB)];
    for (let i = 0; i < TAIL_N; i++) {
      const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)), k = tau - j;
      const ang = (P) => { const w = P.wag * (0.5 + 0.7 * f); return [-Math.PI / 2 - 0.62 + P.pitch * 0.8 - P.tLift * 0.9 + 0.35 * f * (1 - 0.5 * P.tLift) + 0.3 * w, 0.55 * w]; };
      const A = ang(tails[j].P), B = ang(tails[j + 1].P), a = lerp(A[0], B[0], k), w = lerp(A[1], B[1], k);
      const dir = [Math.cos(a), Math.sin(a) * Math.cos(w), Math.sin(a) * Math.sin(w) * -1];
      p = v3.add(p, v3.mul(dir, ds)); pts.push(scr(toW(p, phiB), cB));
    }
    return pts;
  }

  function rig(raw, ph, pb, pe, tails) {
    const phiB = Math.PI * pb.turn, phiH = phiOf(ph), cB = Math.cos(phiB), Mb = bodyMat(pb);
    const R = { raw, pb, ph, pe, Mb, phiB, phiH, cB };
    const headC = (P) => { const M = bodyMat(P), N = M(NECK), hv = rot([HV0[0] + P.nvx, HV0[1] + P.nvy], P.pitch * 0.4); return [N[0] + hv[0], N[1] + hv[1] + P.rdy]; };
    const Hs = headC(ph), He = headC(pe);
    R.head = { S: scr(toW([Hs[0], Hs[1], 0], phiB), cB), P: ph, pitch: ph.ha - pb.pitch * 0.3, lagY: He[1] - Hs[1], lagX: He[0] - Hs[0] };
    R.bodyC = scr(toW([Mb(BC)[0], Mb(BC)[1] + raw.rdy, 0], phiB), cB);
    R.spheres = BODY_S.map(([x, y, z, r], i) => { let p = Mb([x, y]); if (i === 0) p = [p[0] + pb.wigX, p[1] + pb.wigY]; const q = scr(toW([p[0], p[1] + raw.rdy, z], phiB), cB); return [q.x - R.bodyC.x, q.y - R.bodyC.y, r * (pb.sx + pb.sy) / 2]; });
    R.legs = legsSolve(raw, pb, phiB, phiH);
    R.tail = tailSolve(tails, pb, phiB, raw.rdy);
    return R;
  }
  function rigFromState(st) { const p = fill(solveT(st, 0), st); p.st = st; return rig(p, p, p, p, TAIL_DELAYS.map(() => ({ P: p }))); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map();
    const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = fill(solveT(cur, 0), cur); raw.st = cur;
    const one = (k, dt = 0) => { const f = { ...cur, ...filtered(poseFn, t - dt, K[k], since, cache), t: t - dt }; const p = solveT(f, LAG[k]); p.tt = t - dt - LAG[k]; return p; };
    const ph = one('head'), pb = one('body'), pe = one('ear');
    return { R: rig(raw, ph, pb, pe, TAIL_DELAYS.map((d) => ({ P: one('tail', d) }))), st: cur };
  }

  // ---------------------------------------------------------------- painting (internal: facing right)
  const fieldAt = (g, R, f = field) => { g.save(); g.translate(R.bodyC.x, R.bodyC.y); drawSprite(g, f); g.restore(); };
  // one soft form from several closed shapes: ink under-stroke (outer half shows), one shared fill over it, soft shading
  function form(g, R, shapes, o = {}) {
    g.save();
    if (o.hide) { g.beginPath(); g.rect(-2000, -2000, 4000, 4000); g.arc(o.hide[0], o.hide[1], o.hide[2], 0, TAU); g.clip('evenodd'); }
    for (const sh of shapes) penLine(g, sh, { closed: true, color: INK, w: o.w || 3.6, alpha: 0.8, seed: o.seed || 3, weight: (u) => 0.55 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 0.8)) });
    g.restore();
    g.save(); g.beginPath(); for (const sh of shapes) { g.moveTo(sh[0][0], sh[0][1]); for (const p of sh) g.lineTo(p[0], p[1]); g.closePath(); } g.clip();
    fieldAt(g, R, o.field);
    if (o.paint) o.paint(g);
    if (o.dark) { g.fillStyle = rgba('#3a2a1e', o.dark); g.fillRect(-2000, -2000, 4000, 4000); }
    g.restore();
  }
  function shadeSide(g, A, B, rA, rB, clipShapes, side = 1, alpha = 0.26) { // a soft shadow down one side of a limb segment
    const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * side, ny = dx / d * side, m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], r = (rA + rB) / 2;
    g.save(); g.beginPath(); for (const sh of clipShapes) { g.moveTo(sh[0][0], sh[0][1]); for (const p of sh) g.lineTo(p[0], p[1]); g.closePath(); } g.clip();
    const gr = g.createLinearGradient(m[0] - nx * r * 0.2, m[1] - ny * r * 0.2, m[0] + nx * r * 1.1, m[1] + ny * r * 1.1);
    gr.addColorStop(0, 'rgba(58,42,30,0)'); gr.addColorStop(1, `rgba(58,42,30,${alpha})`);
    g.fillStyle = gr; path(g, capsule(A, B, rA + 2, rB + 2)); g.fill();
    g.restore();
  }
  function drawLeg(g, R, L, far) {
    const sF = Math.abs(Math.sin(L.phiP)), S = L.S.map((p) => [p.x, p.y]), r = RAD[L.hind ? 'hind' : 'fore'].map((v) => v * (1 + 0.16 * sF)); // seen from the front a leg shows its full width (no overlap of bent segments): fatten it
    const caps = [capsule(S[0], S[1], r[0], r[1]), capsule(S[1], S[2], r[1], r[2]), capsule(S[2], S[3], r[2], r[3])];
    // the soft round paw: wider seen from the side, rounder seen from the front; it curls back with the wrist
    const cP = Math.abs(Math.cos(L.phiP)), dirx = Math.cos(L.phiP) >= 0 ? 1 : -1;
    const pa = (L.hind ? 0 : L.flex * 1.0) * dirx, pc = [S[3][0] + 3 * dirx * cP, S[3][1] + 0.5];
    const paw = ellipse(pc[0], pc[1], lerp(20, PAW_RX, cP), PAW_RY * (1 + 0.15 * (1 - cP)), 22, pa);
    const shapes = [...caps, paw];
    const mid = [(S[0][0] + S[3][0]) / 2, (S[0][1] + S[3][1]) / 2];
    form(g, R, shapes, { hide: [S[0][0], S[0][1], r[0] * 1.15], seed: L.hind ? 11 : 13, dark: far ? 0.14 : 0, paint: (gg) => {
      pool(gg, pc[0], pc[1] - 2, 20, 11, tint(C.muzzle, 0.3), 0.7);   // paler soft paws
      // one soft shading for the whole leg: darker at the back and toward the ground (no overlaps, no seams)
      const gr = gg.createLinearGradient(mid[0] + dirx * 30 * cP, S[0][1], mid[0] - dirx * 34 * cP, S[3][1] + 14);
      gr.addColorStop(0, 'rgba(255,246,226,0.12)'); gr.addColorStop(0.5, 'rgba(58,42,30,0)'); gr.addColorStop(1, 'rgba(58,42,30,0.26)');
      gg.fillStyle = gr; gg.fillRect(mid[0] - 200, mid[1] - 200, 400, 400);
    } });
    // the haunch: a soft partial form line round the top of the near thigh (no bolted-on thigh)
    if (L.hind && !far && cP > 0.3) { const c = S[0], th = Math.atan2(S[1][1] - c[1], S[1][0] - c[0]); const arc = []; for (let k = 0; k <= 10; k++) { const a = th - 1.9 * dirx + 1.4 * dirx * k / 10; arc.push([c[0] + Math.cos(a) * r[0] * 1.05, c[1] + Math.sin(a) * r[0] * 1.05]); } penLine(g, arc, { color: INK, w: 1.8, alpha: 0.35 * cP, weight: (u) => Math.sin(Math.PI * u) }); }
    // toes: two little lines at the front of the paw
    g.save(); g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1.4; g.lineCap = 'round';
    for (const k of [-1, 1]) { const tx = pc[0] + dirx * lerp(5 + 4 * k, 12 + 4 * k, cP) * 1 + (1 - cP) * k * 2, ty = pc[1] + 5; g.save(); g.translate(pc[0], pc[1]); g.rotate(pa); g.translate(-pc[0], -pc[1]); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - dirx * 1 * cP, ty - 7); g.stroke(); g.restore(); }
    g.restore();
  }
  function drawTail(g, R) {
    const pts = R.tail.map((p) => [p.x, p.y]), shapes = [], n = pts.length - 1;
    for (let i = 0; i < n; i++) shapes.push(capsule(pts[i], pts[i + 1], lerp(14, 8, i / n), lerp(14, 8, (i + 1) / n), 6));
    form(g, R, shapes, { w: 3.2, seed: 21 });
    // a scruffy tuft at the tip, swinging with the chain
    const e = pts[n], q = pts[n - 1], a = Math.atan2(e[1] - q[1], e[0] - q[0]);
    g.save(); g.strokeStyle = rgba(shade(C.fur, 0.35), 0.8); g.lineCap = 'round'; g.lineWidth = 2;
    for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(e[0] - Math.cos(a) * 6, e[1] - Math.sin(a) * 6); g.quadraticCurveTo(e[0] + Math.cos(a + k) * 8, e[1] + Math.sin(a + k) * 8, e[0] + Math.cos(a + k * 1.4) * 14, e[1] + Math.sin(a + k * 1.4) * 14); g.stroke(); }
    g.restore();
  }
  function drawBody(g, R) {
    const ring = unionRing(R.spheres, 0.03, 2);
    g.save(); g.translate(R.bodyC.x, R.bodyC.y);
    g.save(); path(g, ring); g.clip();
    g.save(); g.translate(-R.bodyC.x, -R.bodyC.y); fieldAt(g, R); g.restore();
    // the soft grey saddle over the back, a paler chest and tummy (projected with the body: they turn with him)
    const sp = (x, y, z) => { const p = R.Mb([x, y]); const q = scr(toW([p[0], p[1] + R.raw.rdy, z], R.phiB), R.cB); return [q.x - R.bodyC.x, q.y - R.bodyC.y, q.d]; };
    const sa = sp(-30, -186, 0), sb = sp(24, -190, 0), cB = Math.abs(R.cB);
    pool(g, sa[0], sa[1] + 4, lerp(56, 84, cB), 30, C.saddle, 0.9); pool(g, sb[0], sb[1] + 4, lerp(48, 64, cB), 26, C.saddle, 0.8);
    pool(g, sa[0] + 20, sa[1] - 6, 60, 16, shade(C.saddle, 0.15), 0.5);
    const ch = sp(80, -120, 0); pool(g, ch[0], ch[1], 40, 50, C.muzzle, 0.6);
    const be = sp(-6, -78, 0); pool(g, be[0], be[1], lerp(50, 80, cB), 18, C.muzzle, 0.45);
    g.restore();
    // shading: soft and round, darker underneath
    g.save(); path(g, ring); g.clip();
    const gr = g.createLinearGradient(0, -70, 0, 70); gr.addColorStop(0, 'rgba(255,246,226,0.18)'); gr.addColorStop(0.55, 'rgba(58,42,30,0)'); gr.addColorStop(1, 'rgba(58,42,30,0.28)');
    g.fillStyle = gr; g.fillRect(-200, -200, 400, 400); g.restore();
    furEdge(g, ring, { color: shade(C.fur, 0.12), count: 90, len: 9, width: 1.6, alpha: 0.75, seed: s(14) });
    penLine(g, ring, { closed: true, color: INK, w: 2.2, alpha: 0.8, seed: s(15), weight: (u) => 0.35 + 0.75 * Math.max(0, Math.sin(u * TAU * 2 + 1.2)) });
    g.restore();
  }

  // ---- THE HEAD: one form (the union of the model's spheres), one fill, one shading, one line
  function drawHead(g, R) {
    const h = R.head, P = h.P, phi = R.phiH, pitch = h.pitch, c = Math.cos(phi), sn = Math.sin(phi), sg = c < 0 ? -1 : 1, t = P.tt || 0;
    const hp = (p) => headProj(p, pitch, phi);
    g.save(); g.translate(h.S.x, h.S.y); g.rotate(P.roll || 0); g.scale(HS, HS);
    const sph = HEAD_S.map(([x, y, z, r]) => { const q = hp([x, y, z]); return [q.x, q.y, r]; });
    const ring = unionRing(sph, 0.035, 5);
    // ears: flaps hinged on the fold line (3D), drawn after the head; one behind the head is cut by its silhouette
    const earDraw = (zs) => {
      const up = zs * sg > 0 ? P.earN : P.earF, tw = P.earTw[zs * sg > 0 ? 0 : 1];
      const lag = clamp(h.lagY * 0.022 - h.lagX * 0.01, -0.8, 0.8);
      // as the flap lifts, its hinge rolls down from the crown to the SIDE of the head, so a lifted ear always stands
      // out at the side (never a cap over the crown)
      const fh = ease(clamp(up - lag + tw)), A = v3.add(v3.mul([EAR_A[0], EAR_A[1], EAR_A[2] * zs], 1 - fh), v3.mul([6, -34, 54 * zs], fh)),
        B = v3.add(v3.mul([EAR_B[0], EAR_B[1], EAR_B[2] * zs], 1 - fh), v3.mul([-16, -10, 58 * zs], fh)), u = v3.norm(v3.sub(A, B));
      // the flap's direction: folded forward-down over the brow (rest) -> flung up and OUT sideways like little wings
      // (woof, excited, flying in the bound): out to the SIDES and BACK from the hinge like little flags, so the head
      // always has an ear each side; never flipped over the crown, never pricked up like a cat's ear.
      const f = clamp(up - lag + tw, -0.3, 1.15);
      const D0 = [0.42, 0.62, 0.66 * zs], D1 = [-0.55, -0.1, 0.83 * zs], D2 = [-0.7, -0.25, 0.67 * zs], Dd = [0.2, 0.92, 0.34 * zs];
      const vd = f < 0 ? v3.add(v3.mul(D0, 1 + f / 0.3), v3.mul(Dd, -f / 0.3)) : f < 1 ? v3.add(v3.mul(D0, 1 - ease(f)), v3.mul(D1, ease(f))) : v3.add(v3.mul(D1, 1 - ease((f - 1) / 0.3)), v3.mul(D2, ease((f - 1) / 0.3)));
      const vdir = v3.norm(v3.sub(vd, v3.mul(u, v3.dot(vd, u))));
      const fold = v3.sub(A, B);
      // a soft floppy flap: lifted, its tip sags and curls over (a flag, never a stiff pointed ear)
      const sag = 0.5 * clamp(f), Lk = EAR_L * (1 - 0.12 * clamp(f));
      const P3 = EAR_SHAPE.map(([a, b]) => v3.add(v3.add(v3.add(B, v3.mul(fold, a)), v3.mul(vdir, b * Lk)), [0, sag * Lk * b * b, sag * Lk * 0.2 * b * b * zs]));
      const Q = P3.map((p) => hp(p)), shape = smooth(Q.map((q) => [q.x, q.y]), true, 4);
      let area = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; area += a.x * b.y - b.x * a.y; }
      // ears are ALWAYS fully opaque (no alpha fade, no crossfade); only a flap seen exactly edge-on (a sliver of a
      // few square units) is skipped
      if (Math.abs(area) / 2 < 60) return 0;
      // the outer face: the one facing away from the skull when the flap lies folded (the same face at every angle)
      const vr = v3.norm(v3.sub(D0, v3.mul(u, v3.dot(D0, u)))), cr = v3.add(v3.add(B, v3.mul(fold, 0.5)), v3.mul(vr, 20));
      const nrm = v3.mul(v3.cross(fold, vdir), v3.dot(v3.cross(fold, vr), cr) < 0 ? -1 : 1);
      const nd = hp(nrm).d - hp([0, 0, 0]).d, inner = nd < 0 && f > 0.6; // the (muted) lining only shows when the flap is flung well out
      const dC = Q.reduce((a, q) => a + q.d, 0) / Q.length, occ = clamp(-dC / 14);
      g.save();
      if (occ > 0.001) { g.beginPath(); g.rect(-400, -400, 800, 800); g.moveTo(ring[0][0] * occ, ring[0][1] * occ); for (const p of ring) g.lineTo(p[0] * occ, p[1] * occ); g.closePath(); g.clip('evenodd'); }
      if (occ < 0.5 && f < 0.5) { g.save(); path(g, ring); g.clip(); g.translate(-3, 6); g.globalAlpha *= 0.35 * (1 - occ * 2); g.fillStyle = '#5a4030'; g.filter = 'blur(4px)'; path(g, shape); g.fill(); g.restore(); } // its soft shadow on the head
      penLine(g, shape, { closed: true, color: INK, w: 3.4, alpha: 0.8, seed: s(31) + zs, weight: (q) => 0.5 + 0.6 * Math.max(0, Math.sin(q * TAU + 0.5)) });
      g.save(); path(g, shape); g.clip(); g.fillStyle = inner ? C.earIn : C.ear; g.fill(); drawSprite(g, inner ? ifield : efield);
      const tip = Q[5]; pool(g, tip.x, tip.y, 24, 20, inner ? '#8e7060' : shade(C.ear, 0.2), 0.45);
      const fm = hp(v3.mul(v3.add(A, B), 0.5)); pool(g, fm.x, fm.y, 26, 12, inner ? '#806252' : shade(C.ear, 0.3), 0.35);
      g.restore();
      furEdge(g, shape, { color: shade(C.ear, 0.15), count: 14, len: 5, width: 1.2, alpha: 0.6, seed: s(33) + zs });
      g.restore();
      return dC;
    };
    // the one fill
    g.save(); path(g, ring); g.clip();
    g.save(); g.translate(0, 0); drawSprite(g, hfield); g.restore();
    const top = hp([-8, -46, 0]); pool(g, top.x, top.y, 50, 26, mix(C.fur, C.saddle, 0.5), 0.35);   // a hint of the grey saddle on the crown
    const mz = hp([60, 22, 0]); pool(g, mz.x, mz.y, 40 + 10 * Math.abs(sn), 28, tint(C.muzzle, 0.2), 0.9);    // pale muzzle and beard, no edge
    const bd = hp([50, 44, 0]); pool(g, bd.x, bd.y, 34 + 8 * Math.abs(sn), 22, tint(C.muzzle, 0.2), 0.85);
    const fh = hp([30, -36, 0]); pool(g, fh.x, fh.y, 30, 18, tint(C.fur, 0.3), 0.3);
    const gr = g.createLinearGradient(0, -CR, 0, CR + 10); gr.addColorStop(0, 'rgba(255,246,226,0.16)'); gr.addColorStop(0.6, 'rgba(58,42,30,0)'); gr.addColorStop(1, 'rgba(58,42,30,0.2)');
    g.fillStyle = gr; g.fillRect(-150, -150, 300, 300);
    const bk = hp([-40, 10, 0]); pool(g, bk.x, bk.y, 40, 50, shade(C.fur, 0.2), 0.22 * (1 - Math.abs(sn)));
    g.restore();
    furEdge(g, ring, { color: shade(C.fur, 0.12), count: 70, len: 9, width: 1.5, alpha: 0.75, seed: s(24) });
    penLine(g, ring, { closed: true, color: INK, w: 2.2, alpha: 0.82, seed: s(25), weight: (u) => 0.4 + 0.7 * Math.max(0, Math.sin(u * TAU * 2 + 0.6)) });
    // crown tufts (spring: they sway with the ears' lag)
    const sway = clamp(h.lagX * 0.05 + h.lagY * 0.03, -0.6, 0.6);
    g.save(); g.strokeStyle = rgba(shade(C.fur, 0.3), 0.75); g.lineCap = 'round'; g.lineWidth = 2;
    for (let k = -2; k <= 2; k++) { const r0 = hp([-6 + k * 7, -57, k * 4]), r1 = hp([-4 + k * 9, -72 + Math.abs(k) * 3, k * 6]); const dx = r1.x - r0.x, dy = r1.y - r0.y;
      g.beginPath(); g.moveTo(r0.x, r0.y); g.quadraticCurveTo(r0.x + dx * 0.5 + 4, r0.y + dy * 0.5, r1.x + sway * 10 - dy * 0.15 * k * 0.3, r1.y); g.stroke(); }
    g.restore();
    // ears in depth order
    const ed = (zs) => hp([EAR_A[0], EAR_A[1], EAR_A[2] * zs]).d;
    [-1, 1].sort((a, b) => ed(a) - ed(b)).forEach((zs) => earDraw(zs));
    // cheeks, brows, eyes: equal buttons on the cranium; the far one slides round the rim and is cut by it
    for (const zs of [-1, 1]) { const q = hp([38, 20, zs * 40]); if (q.d > -6) pool(g, q.x, q.y, 13, 8, C.blush, 0.42 * clamp((q.d + 6) / 14)); }
    const R0 = 10 * (1 + 0.16 * clamp(P.big)), eo = clamp(P.eye * (1 + 0.12 * clamp(P.big)), 0, 1.1), happy = P.happy > 0.5;
    const eyeAt = (zs) => {
      const q = hp([EYE[0], EYE[1], zs * EYE[2]]);
      if (q.d < -R0 * 1.6) return;
      let x = q.x, y = q.y;
      if (q.d < 0) { const L = Math.hypot(q.x, q.y) || 1, ai = Math.round(((Math.atan2(q.y, q.x) + TAU) % TAU) / TAU * NR) % NR, rimR = Math.hypot(...ring[ai]);
        const k = lerp(L, rimR + -q.d * 1.1, ease(-q.d / R0)) / L; x = q.x * k; y = q.y * k; }
      g.save();
      if (q.d < R0 * 2.5) { path(g, ring); g.clip(); }
      // soft tufty brows in fur colour (not ink): arched, friendly; up for surprise
      const bu = clamp(P.brow) * 6, bq = hp([EYE[0] - 4, EYE[1] - 17, zs * (EYE[2] + 2)]);
      g.strokeStyle = rgba(shade(C.fur, 0.38), 0.7); g.lineWidth = 3.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bq.x - 9, bq.y + 3 - bu); g.quadraticCurveTo(bq.x, bq.y - 4 - bu * 1.3, bq.x + 9, bq.y + 2 - bu); g.stroke();
      buttonEye(g, x, y, eo, { R: R0, happy });
      g.restore();
    };
    eyeAt(-sg); eyeAt(sg);
    // freckle dots on the muzzle, the nose (centred on the muzzle tip), the philtrum and the one-piece mouth
    g.fillStyle = rgba(INK, 0.3);
    for (const zs of [-1, 1]) for (const [x, y, z] of [[72, 18, 14], [66, 22, 20], [74, 24, 10]]) { const q = hp([x, y, zs * z]); if (q.d > 10) { g.beginPath(); g.arc(q.x, q.y, 1.3, 0, TAU); g.fill(); } }
    const nq = hp([NOSE[0], NOSE[1] + P.twitch * 1.2, 0]), nk = 0.72 + 0.28 * Math.abs(sn);
    g.save(); g.translate(nq.x + P.twitch * 1.2, nq.y); g.scale(nk, 1 + 0.04 * P.twitch);
    g.fillStyle = C.nose; g.beginPath(); g.moveTo(-14, -6); g.bezierCurveTo(-13, -13, 13, -13, 14, -6); g.quadraticCurveTo(6, 8, 0, 9); g.quadraticCurveTo(-6, 8, -14, -6); g.fill();
    g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-4 * sg, -7, 4.5, 2.2, -0.2, 0, TAU); g.fill();
    g.restore();
    const as = Math.abs(sn), mq = hp([lerp(72, MOUTH[0], as), lerp(32, MOUTH[1], as), 0]);
    g.save(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(nq.x, nq.y + 8); g.lineTo(mq.x, mq.y - 1); g.stroke(); g.restore();
    const open = clamp(P.mouth);
    if (P.tongue > 0.05 && open < 0.1 && P.oo < 0.3) { // a little tongue 'blep' under the closed smile
      const tk = clamp(P.tongue); g.save(); g.translate(mq.x + 3 * sg, mq.y + 3); g.scale(0.85 + 0.15 * as, 1);
      g.fillStyle = '#ec8e86'; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-7, 9 * tk, 0, 11 * tk); g.quadraticCurveTo(7, 9 * tk, 6, 0); g.closePath(); g.fill();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.3; g.stroke(); g.strokeStyle = rgba('#b85a56', 0.6); g.beginPath(); g.moveTo(0, 1); g.lineTo(0, 6 * tk); g.stroke(); g.restore();
    }
    mouthDraw(g, mq.x, mq.y, 30, 0.7 + 0.3 * as, { open, smile: P.smile, oo: P.oo });
    if (open > 0.1 && P.tongue > 0.05) { // a panting tongue lolling over the lower lip
      const tk = clamp(P.tongue) * clamp(open * 2), d = 30 * (0.12 + 0.62 * open); g.save(); g.translate(mq.x + 2 * sg, mq.y + d * 0.75); g.scale(0.8 + 0.2 * as, 1);
      g.fillStyle = '#ec8e86'; g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-9, 12 * tk, 0, 14 * tk); g.quadraticCurveTo(9, 12 * tk, 8, 0); g.closePath(); g.fill();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.3; g.stroke(); g.strokeStyle = rgba('#b85a56', 0.6); g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 9 * tk); g.stroke(); g.restore();
    }
    // the beard: a few soft tufts hanging from the chin, swinging on the spring
    g.save(); g.strokeStyle = rgba(shade(C.muzzle, 0.2), 0.9); g.lineCap = 'round'; g.lineWidth = 2.2;
    for (const k of [-1, -0.4, 0.3, 1]) { const r0 = hp([54 + k * 6, 58, k * 10]), dx = clamp(-h.lagX * 0.2, -6, 6) + k * 2, dy = 10 - Math.abs(k) * 2;
      g.beginPath(); g.moveTo(r0.x, r0.y - 4); g.quadraticCurveTo(r0.x + dx * 0.4, r0.y + dy * 0.6, r0.x + dx, r0.y + dy); g.stroke(); }
    g.restore();
    // bump: three little comic 'bonk' lines at the brow (not stars, not hurt)
    if (P.bumpFx > 0.02) { const f = hp([70, -30, 0]); g.save(); g.strokeStyle = rgba(INK, 0.6 * P.bumpFx); g.lineWidth = 2; g.lineCap = 'round';
      for (const [a, r] of [[-0.7, 26], [-0.15, 30], [0.45, 26]]) { const x0 = f.x + 18 * sg, ex = Math.cos(a), ey = Math.sin(a); g.beginPath(); g.moveTo(x0 + sg * ex * r * 0.6, f.y + ey * r * 0.6); g.lineTo(x0 + sg * ex * r * (0.6 + 0.4 * P.bumpFx + 0.2), f.y + ey * r * (0.8 + 0.4 * P.bumpFx)); g.stroke(); } g.restore(); }
    g.restore();
  }

  function paint(g, R) {
    g.save(); g.scale(-1, 1);
    const legs = Object.values(R.legs), far = legs.filter((l) => l.d < 0).sort((a, b) => a.d - b.d), near = legs.filter((l) => l.d >= 0).sort((a, b) => a.d - b.d);
    // skid: little squeak lines on the polished floor behind the sliding paws
    if (R.raw.skidFx > 0.02) { g.save(); g.strokeStyle = rgba(INK, 0.4 * R.raw.skidFx); g.lineWidth = 2; g.lineCap = 'round';
      for (const L of legs) { const p = L.paw; for (const k of [0, 1]) { g.beginPath(); g.moveTo(p.x - 30 - k * 26, p.y - 2 - k * 6); g.lineTo(p.x - 14 - k * 26, p.y - 2 - k * 6); g.stroke(); } } g.restore(); }
    drawTail(g, R);
    for (const L of far) drawLeg(g, R, L, true);
    drawBody(g, R);
    for (const L of near) drawLeg(g, R, L, false);
    drawHead(g, R);
    g.restore();
  }
  const toCaller = (p, o = {}) => {
    const lx = -p[0], ly = p[1];
    if (o.x === undefined && o.y === undefined && o.scale === undefined && o.face === undefined) return { x: lx, y: ly };
    const f = o.face ?? 1, k = o.scale ?? 1; return { x: (o.x ?? 0) + f * k * lx, y: (o.y ?? 0) + k * ly };
  };
  const headPt = (R, p) => { const h = R.head, q = headProj(p, h.pitch, R.phiH), r = rot([q.x * HS, q.y * HS], h.P.roll || 0); return [h.S.x + r[0], h.S.y + r[1]]; };
  const pawsOf = (R, o) => ['hindFar', 'foreFar', 'hindNear', 'foreNear'].map((n) => ({ ...toCaller([R.legs[n].paw.x, R.legs[n].paw.y], o), planted: R.legs[n].planted }));
  const api = (fn) => ({ one: (st = {}, o) => fn(rigFromState(st), o), at: (poseFn, t, o = {}) => fn(rigAt(poseFn, t, o).R, o) });
  const H_ = api((R, o) => toCaller([R.head.S.x, R.head.S.y], o)), N_ = api((R, o) => toCaller(headPt(R, NOSE), o)), M_ = api((R, o) => toCaller(headPt(R, MOUTH), o)), PW = api(pawsOf);
  return {
    STRIDE, BSTRIDE,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R); },
    paws: PW.one, pawsAt: PW.at, head: H_.one, headAt: H_.at, nose: N_.one, noseAt: N_.at, mouth: M_.one, mouthAt: M_.at,
    shadow(g, st = {}, height = 0) {
      const p = solve(st, 0), k = 1 / (1 + Math.max(0, height - p.rdy) / 160), tw = Math.abs(Math.cos(Math.PI * clamp(st.turn || 0)));
      g.save(); g.translate(0, height); g.globalAlpha *= 0.6 * k; pool(g, -6, 4, lerp(110, 190, tw) * (0.7 + 0.3 * k), 18, '#2a1e12', 0.45); g.restore();
    },
  };
}
