// biscuit3: Biscuit, the traveller's little dog in "The North Wind and the Sun", in the owner's approved design
// (fables/_nws/biscuit.js, option C "Spotty"): a white pup with round black spots, black ears, a red collar with a gold
// tag and a long waggy tail. ONE EAR UP AND ONE EAR DOWN (the narration says so): his RIGHT ear stands up, a soft
// rounded point; his LEFT ear folds over and flops down beside the face. Seen facing left (the design) the far ear stands
// and the near one flops; seen facing right it is the other way round, because he is a real 3D dog seen from his other
// side. A PUPPY: a big round head, a short muzzle, a short round barrel, short chunky legs, big soft paws.
//
// Built on puppy3's machinery (one 3D model seen at a yaw: the head and the body are each the projected UNION of a few
// spheres, one fill, one shading, one ink line; every face feature is a point on the head model; equal button eyes;
// rig3 springs), with these changes:
//  - LEGS a child reads as a dog's: the hind leg is a thick thigh with the knee (stifle) clearly FORWARD at the belly
//    line, a short shin back to a small hock, then a short, near-VERTICAL rear pastern to the paw (no long slanted
//    'backwards knee'). Front legs are straight soft columns; the wrist bends only when the paw lifts. Solved in 3D.
//  - EARS: the up-ear is a pricked flap standing from the crown, its tip softly rounded; the down-ear is puppy3's folded
//    flap. Both always show (the far one peeks past the crown), both stay fully opaque, and both stream back in the wind.
//  - SPOTS are painted on the 3D body and head (they turn with him and stay on the same side of his body).
//  - poses for this story: trot, bound (after the tumbling hat), sit, beg / share (head tilted, a paw up), roll on his
//    back in the sun (tummy up, paws loose), lie curled asleep by the fire (chin on his paws, tail wrapped round,
//    breathing), wag, ears in the wind.
//
// FACING and SIZE: about 160 units from the paws (y = 0) to the tip of the up-ear, in the SAME units as badger3 (Mr
// Badger is ~300 to his hat): draw both at the same scale. opts.face (or st.face): 1 = facing LEFT (the series
// convention, default), -1 = facing RIGHT. Mirroring is built in: do NOT scale(-1, 1) yourself; facing right shows his
// right side (the up-ear near, the spots of his right flank). Gaits move the root in the facing direction:
// face 1 -> LEFT, face -1 -> RIGHT, by exactly walk * STRIDE / bound * BSTRIDE. turn 0..1 turns him round through the
// front view (0.5); at 1 the picture equals the opposite face at turn 0 (flip face, set turn 0 and a fresh since).
//
//   const dog = makeBiscuit3(res, seed, { face: 1 })
//   dog.draw(g, st) / dog.drawAt(g, poseFn, t, { since })   springs: the head leads, the body, ears, tail follow through;
//                                planted paws never lag (they use the raw pose)
//   dog.STRIDE / dog.BSTRIDE     travel per trot / bound cycle: walk = distance / STRIDE, bound = distance / BSTRIDE
//   dog.pawsAt(poseFn, t, o) / dog.paws(st, o)  -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted}
//   dog.headAt / noseAt / mouthAt (poseFn, t, o), dog.head / nose / mouth (st, o)  -> {x, y}
//        o = { x, y, scale } gives page coordinates through your transform translate(x, y) scale(scale)
//   dog.shadow(g, st, height)    soft ground shadow (draw it first)
//   exports: makeBiscuit3, STRIDE, BSTRIDE, walkRest(p), boundRest(p), BISCUIT (colours)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t (seconds: breathing, blinks, glances, ear twitches, idle tail wag), life 0..1 (idle life), face 1 | -1
//   eye 0..1, noBlink, eyeBig 0..1, mouth 0..1 (one-piece mouth, lip-sync / woof), smile (default 0.6), tongue 0..1
//   headTilt rad (+ nose up), headRoll rad (a curious sideways tilt), headTurn (default 0.25: the face turned a little
//   toward us; 0 = pure profile), headX, headY, earDown 0..1 (lift the flop ear), earUp -1..1 (the up-ear: -1 droops,
//   +1 flattened back), tailLift rad
//   windAmt 0..1   the wind from the front (the way he faces): both ears stream back and flutter, the tail streams
//   EXPRESSIONS (weights): happy (closed smiling eyes, big smile), excited (round eyes, open smile, tongue, wiggle),
//   oops (surprised: round eyes, a little 'o'), curious (head tilt, eyes bright), sleep (eyes shut, slow breath)
//   turn 0..1    see FACING
//   GAITS        walk (cycles) + walkAmt 0..1        a bouncy puppy TROT (diagonal pairs); walk = distance / STRIDE,
//                                                    stop on walkRest(p)
//                bound (cycles) + boundAmt 0..1      the happy gallop (bound = distance / BSTRIDE): after the hat
//   ACTIONS      woof  PHASE (~0.55 s, one friendly woof)
//                wag   0..1  a big wag: tail and the whole hindquarters
//                sniff 0..1  nose to the ground (sniffX -1..1 swings it)
//                sit   0..1  sit: haunches down, front legs straight
//                beg   0..1  (with sit) 'share?': the near front paw lifted and curled, head tilted, ears perked, eyes big
//                roll  0..1  rolled on his back in the sunshine: the pale pink tummy up, four paws loosely bent in the air,
//                            the head lolled to one side on the grass with a happy face, both ears out, the tail flat;
//                            rollWiggle 0..1 squirms side to side
//                lie   0..1  lying down, chin on his front paws, tail wrapped round (with sleep: 1 = curled asleep by
//                            the fire, breathing slowly)
import { pool, smooth, ellipse, bbox, sprite, drawSprite, furEdge, rgba, shade, tint, mix, clamp, lerp, ease, penLine, hatch, looseWash, blooms, soften, path } from '../watercolor.js';
import { buttonEye, PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, rot, on } from './rig3.js';

export const BISCUIT = { fur: '#f6f1e8', spot: '#35302e', ear: '#2c2726', earIn: '#4e403e', muzzle: '#fdfaf3', nose: '#2a2220', blush: '#ec8a7c',
  collar: '#c8463a', tag: '#dcb452', tummy: '#f6dcd2' };
const C = BISCUIT;
const SIZE = 0.5;                                      // the model is built in puppy3's units and drawn at this scale
const LW = 1.6;                                        // ink widths are thickened so they match badger3's at SIZE

// ---------------------------------------------------------------- geometry (internal: facing RIGHT, y down, z toward us)
const BC = [0, -132];                                  // body centre (pivot)
// haunch, belly, chest (pairs either side, so he is round from the front), neck. A short round puppy barrel.
const BODY_S = [[-50, -134, 0, 54], [-50, -130, 20, 46], [-50, -130, -20, 46], [-6, -128, 0, 52], [36, -136, 0, 56], [36, -132, 20, 48], [36, -132, -20, 48], [74, -172, 0, 40]];
const NECK = [76, -178], HV0 = [24, -60];             // head centre = neck + HV0 (+ headX/Y)
const TAIL_ROOT = [-96, -160], TAIL_N = 9, TAIL_L = 104;
// legs: [name, root (body-local), rest x (root space), hind?, z side, trot phase, bound phase]
const LEGS = [
  ['hindFar', [-52, -122], -80, true, -1, 0.5, 0.56], ['foreFar', [62, -120], 62, false, -1, 0.02, 0.07],
  ['hindNear', [-52, -122], -80, true, 1, 0, 0.5], ['foreNear', [62, -120], 62, false, 1, 0.52, 0]];
const ZR = { hind: 34, fore: 34 }, ZP = { hind: 40, fore: 40 };
// hind: a thick thigh to the knee (forward), a short shin back to a small hock, a short near-vertical pastern
const THIGH = 58, SHIN = 52, FOOT = 20, UPPER = 46, FORE = 44, FA_REST = 0.14;
const RAD = { hind: [34, 17, 13, 14], fore: [22, 18, 16, 15] };
const PAW_RX = 23, PAW_RY = 14.5;
const HS = 74 / 60;                                   // the head model is drawn at this scale (a big puppy head)
// the head (head-local: x forward, y down, z toward us at yaw 0)
const CR = 60;
const HEAD_S = (() => {
  const L = [[0, 0, 0, CR], [-12, -4, 0, 55], [16, 22, 30, 34], [16, 22, -30, 34]];
  const N = 8; for (let i = 0; i < N; i++) { const s = i / (N - 1); L.push([lerp(26, 70, s), lerp(16, 22, s), 0, lerp(37, 22, Math.pow(s, 0.8))]); }
  L.push([44, 40, 0, 24]);                              // the soft chin
  return L;
})();
const EYE = (() => { const a = 0.56, e = 0.22, r = CR * 1.0; return [r * Math.cos(e) * Math.cos(a), -r * Math.sin(e), r * Math.cos(e) * Math.sin(a)]; })();
const NOSE = [85, 13, 0], MOUTH = [74, 36, 0];
const EAR_A = [6, -56, 26], EAR_B = [-22, -40, 50], EAR_L = 58;   // the flop ear's fold line front / back
const EAR_SHAPE = [[-0.2, 0], [0.5, -0.06], [1.22, 0], [1.26, 0.48], [1.1, 0.88], [0.78, 1.06], [0.42, 1.02], [0.1, 0.78], [-0.18, 0.36]];
const UP_A = [12, -56, 20], UP_B = [-26, -44, 38], UP_L = 56;      // the up-ear's base front / back
const UP_SHAPE = [[-0.1, 0], [0.5, 0.03], [1.1, 0], [1.1, 0.32], [0.98, 0.64], [0.8, 0.88], [0.58, 1.0], [0.38, 0.94], [0.18, 0.66], [-0.02, 0.3]];
const UP_SIDE = -1;                                    // his RIGHT ear stands up (anatomical side: z = UP_SIDE * face)
// spots on the body and head [x, y, z, r] (anatomical: z > 0 is his LEFT side)
const SPOTS = [[-40, -170, 30, 13], [-70, -128, 36, 10], [8, -164, 44, 9], [24, -118, 52, 12], [-20, -104, 48, 8], [52, -158, 34, 8],
  [-34, -168, -34, 11], [-62, -134, -40, 12], [14, -150, -50, 10], [-10, -110, -48, 8], [46, -120, -46, 9], [-6, -182, 6, 9]];
const HEAD_SPOTS = [[-22, 10, 50, 10], [-36, -22, 40, 7], [10, -46, -30, 7], [-30, 24, -46, 8]];
const OBL = 0.3, OBLY = 0.08;

const STRIDE_I = 96, BSTRIDE_I = 210;
export const STRIDE = STRIDE_I * SIZE;
export const BSTRIDE = BSTRIDE_I * SIZE;
const LIFT = 20, DUTY = 0.6, BDUTY = 0.3, BLIFT = 30, BH = 38;
const EAR_PEEK = 30, EAR_MINW = 0.45;   // how far (head units) an ear behind the head always peeks past its outline; the least fraction of its true spread it keeps on screen
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
export const boundRest = (p) => Math.ceil(p - 1e-6);

function walkPaw(q) { // a trot: stance (planted, moving back with the travel) for DUTY of the cycle, then the swing
  q = fr(q + 0.02) - 0.02;
  if (q < DUTY) return [-STRIDE_I * (q / DUTY - 0.5) * DUTY, 0, 0];
  const u = (q - DUTY) / (1 - DUTY), s = Math.sin(Math.PI * u);
  return [STRIDE_I * DUTY * (-0.5 + easeInOut(u)), LIFT * s ** 0.8, s];
}
function boundPaw(q, hind) { // stance first (planted, moving back with the travel), then the swing
  q = fr(q);
  if (q < BDUTY) return [BSTRIDE_I * (BDUTY / 2 - q), 0, 0];
  const u = (q - BDUTY) / (1 - BDUTY), s = Math.sin(Math.PI * u);
  const reach = hind ? -50 * s * (1 - u) ** 1.1 : 62 * s * u ** 1.2; // hind legs trail after the push, front legs reach to land
  return [BSTRIDE_I * (-BDUTY / 2 + BDUTY * easeInOut(u)) + reach, BLIFT * s ** 0.7 + (hind ? 10 : 18) * s, s];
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
// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 1, smile: 0.6, headTurn: 0.25 };
const PHASES = new Set(['walk', 'bound', 'woof']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => st[k] ?? DEF[k] ?? 0;
  const P = { bx: 0, by: 0, pitch: 0, sx: 1, sy: 1, rdy: 0, wigX: 0, wigY: 0, rollB: 0,
    nvx: v('headX'), nvy: v('headY'), ha: v('headTilt'), roll: v('headRoll'), hturn: v('headTurn'),
    eye: v('eye'), happy: v('happy'), big: v('eyeBig'), mouth: v('mouth'), smile: v('smile'), oo: 0, brow: 0, tongue: v('tongue'),
    earD: v('earDown'), earU: v('earUp'), earTw: [0, 0], tLift: v('tailLift'), wagA: 0, wagF: 1.6, wind: clamp(v('windAmt')),
    foreX: 0, hindX: 0, foreLift: 0, hindLift: 0, sitK: 0, begK: 0, rollK: 0, lieK: 0, crouch: 0, sniffK: 0, twitch: 0, sleepK: 0 };
  const wa = clamp(v('walkAmt')), ba = clamp(v('boundAmt')), sit = clamp(v('sit')), sniff = clamp(v('sniff')), wag = clamp(v('wag'));
  const beg = clamp(v('beg')), roll = clamp(v('roll')), lie = clamp(v('lie')), sleep = clamp(v('sleep'));
  const happy = clamp(v('happy')), excited = clamp(v('excited')), oops = clamp(v('oops')), curious = clamp(v('curious'));
  const woof = v('woof');
  const busy = clamp(Math.max(wa, ba, on(woof), sniff, roll, sleep));
  const life = clamp(v('life')) * (1 - busy);
  // idle: breathing, glances, blinks, ear twitches, a gentle wag
  const g1 = glance(t, 2.9, 3, 0.5), g2 = glance(t + 1.3, 3.7, 6, 0.5);
  P.ha += life * 0.06 * g1; P.hturn += life * 0.08 * g2; P.roll += life * 0.04 * g2;
  const bl = event(t, 4.1, 0.24, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.5;
  const tN = event(t + 1.7, 5.3, 0.4, 5), tF = event(t + 3.1, 6.7, 0.4, 9);
  if (tN >= 0) P.earTw[0] = Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.3 * life;
  if (tF >= 0) P.earTw[1] = Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.3 * life;
  P.wagA += 0.3 * life * (1 - lie);
  // expressions (the flop ear lifts a little, the up-ear perks; neither ever swaps)
  if (happy > 0) { P.smile = lerp(P.smile, 0.95, happy); P.wagA += 0.5 * happy; }
  if (excited > 0) { P.big += excited; P.mouth = Math.max(P.mouth, 0.45 * excited); P.tongue = Math.max(P.tongue, 0.8 * excited); P.smile = lerp(P.smile, 1, excited);
    P.earD += 0.4 * excited; P.wagA += 1.2 * excited; P.wagF = lerp(P.wagF, 3.6, excited); P.by -= excited * 5 * Math.abs(Math.sin(t * TAU * 1.8)); P.ha += 0.06 * excited; }
  if (oops > 0) { P.big += oops; P.oo = Math.max(P.oo, oops); P.brow += oops; P.earD += 0.5 * oops; P.ha += 0.06 * oops; P.nvx -= 6 * oops; P.smile = lerp(P.smile, 0.2, oops); }
  if (curious > 0) { P.roll += 0.24 * curious; P.big += 0.45 * curious; P.earD += 0.3 * curious; P.brow += 0.9 * curious; P.ha += 0.05 * curious; P.tLift += 0.2 * curious; P.smile = lerp(P.smile, 0.45, curious); }
  // trot: the body bobs twice a cycle (each diagonal pair), the head nods a little, the tail is up and wagging
  if (wa > 0) { const ph = v('walk'); P.by -= wa * 6 * Math.cos(ph * 2 * TAU - 0.9); P.pitch += wa * 0.02 * Math.sin(ph * 2 * TAU); P.nvy += wa * 4 * Math.cos(ph * 2 * TAU - 0.3);
    P.wagA += 0.5 * wa; P.tLift += 0.25 * wa; P.earD += wa * 0.18 * (1 + Math.sin(ph * 2 * TAU)); P.smile = lerp(P.smile, 0.85, wa); }
  // the bound: lowest when a pair of paws is down (0.19, 0.69), up in the flights; rocking; ears fly; happy panting
  if (ba > 0) {
    const q = v('bound');
    P.by -= ba * BH * (0.5 - 0.5 * Math.cos(2 * TAU * (q - 0.19)));
    P.pitch += ba * 0.15 * Math.cos(TAU * (q - 0.19));
    P.nvy -= ba * 6 * Math.cos(TAU * (q - 0.3)); P.ha += ba * (0.08 - 0.08 * Math.cos(TAU * (q - 0.25)));
    P.earD += ba * (0.5 + 0.45 * Math.sin(TAU * (q + 0.1))); P.earU += ba * (0.35 + 0.3 * Math.sin(TAU * (q + 0.06)));
    P.mouth = Math.max(P.mouth, 0.35 * ba); P.tongue = Math.max(P.tongue, 0.9 * ba); P.smile = lerp(P.smile, 1, ba); P.big += 0.25 * ba;
    P.tLift += ba * (0.3 + 0.2 * Math.sin(TAU * q)); P.wagA += 0.5 * ba;
  }
  // sniff: nose down to the ground, tail up
  if (sniff > 0) {
    const k = ease(sniff), sx = v('sniffX');
    P.nvx += k * 26; P.nvy += k * 88; P.ha -= k * 0.62; P.pitch += k * 0.14; P.by += k * 8; P.hturn += k * 0.25 * sx - k * 0.1;
    P.tLift += k * 0.5; P.wagA += 0.6 * k; P.big += 0.25 * k; P.sniffK = k; P.crouch += 0.3 * k;
    const burst = Math.max(0, Math.sin(t * TAU * 0.7)); P.twitch = k * burst * Math.sin(t * TAU * 7);
    P.nvx += P.twitch * 2; P.mouth *= 1 - k;
  }
  // a big wag: tail and the whole hindquarters
  if (wag > 0) { const w = Math.sin(t * TAU * 2.4); P.wagA += 1.4 * wag; P.wagF = lerp(P.wagF, 2.4, wag); P.wigX += wag * 7 * w; P.wigY += wag * 3 * Math.abs(w); P.pitch += wag * 0.025 * w; P.smile = lerp(P.smile, 0.95, wag); P.tLift += 0.15 * wag; }
  // sit
  if (sit > 0) { const k = ease(sit); P.sitK = k; P.pitch -= k * 0.6; P.by += k * 42; P.bx -= k * 22; P.ha += k * 0.2; P.nvx += k * 10; P.nvy += k * 6; P.tLift -= k * 0.7; }
  // beg / share: (sitting) the near front paw up and curled, head tilted, eyes big, ears perked, a hopeful little wag
  if (beg > 0) { const k = ease(beg); P.begK = k; P.roll += 0.3 * k; P.big += 0.6 * k; P.brow += 0.6 * k; P.earD += 0.3 * k; P.earU -= 0.1 * k; P.ha += 0.12 * k;
    P.smile = lerp(P.smile, 0.75, k); P.wagA += 0.8 * k; P.wagF = lerp(P.wagF, 3, k); P.pitch -= 0.06 * k; P.tongue = Math.max(P.tongue, 0.5 * k * (1 - clamp(P.mouth * 4))); }
  // lie (curled by the fire): body down on the ground, chin on the paws, tail round; with sleep, eyes shut, slow breathing
  if (lie > 0) { const k = ease(lie); P.lieK = k; P.by += k * 66; P.bx -= k * 6; P.pitch -= k * 0.04; P.nvx += k * 26; P.nvy += k * 50; P.ha -= k * 0.08; P.hturn -= 0.08 * k;
    P.earD -= 0.15 * k; P.earU -= 0.5 * k * sleep; P.tLift -= 1.2 * k; P.sx *= 1 + 0.06 * k; }
  if (sleep > 0) { const k = ease(sleep); P.sleepK = k; P.eye *= 1 - k; P.smile = lerp(P.smile, 0.5, k); P.big *= 1 - k; P.mouth *= 1 - k; P.tongue *= 1 - k; P.wagA *= 1 - k;
    const br = Math.sin(t * TAU * 0.22); P.sy *= 1 + 0.03 * k * br; P.sx *= 1 + 0.01 * k * br; P.nvy += k * 1.5 * br; }
  // roll: on his back in the sunshine, tummy up, paws loose, wiggling
  if (roll > 0) { const k = ease(roll), wig = v('rollWiggle'); P.rollK = k; P.rollB = k * 2.8 + wig * k * 0.22 * Math.sin(t * TAU * 0.9); P.by += k * 74; P.bx -= k * 4;
    P.ha += k * 0.2; P.roll += k * (-0.45); P.nvx += k * (70); P.nvy += k * (66); P.hturn += 0.22 * k; P.happy = Math.max(P.happy, k * (1 - clamp(v('eyeOpen')))); P.smile = lerp(P.smile, 1, k);
    P.tongue = Math.max(P.tongue, 0.8 * k); P.earD += 0.6 * k; P.earU += 0.6 * k; P.wagA += 0.6 * k; P.tLift -= 0.6 * k; }
  // woof (phase): one friendly woof
  if (woof > 0 && woof < 1) {
    const u = woof, ant = key(u, [[0, 0], [0.22, 1], [0.52, 0]]), wf = key(u, [[0.16, 0], [0.56, 1], [0.7, 1], [0.97, 0]]);
    P.nvy += ant * 5 - wf * 9; P.ha += -ant * 0.05 + wf * 0.2; P.nvx += wf * 8; P.pitch += ant * 0.05 - wf * 0.07; P.by += ant * 6;
    P.mouth = Math.max(P.mouth, 0.95 * wf); P.tongue = Math.max(P.tongue, wf); P.happy = Math.max(P.happy, wf); P.smile = lerp(P.smile, 1, wf);
    P.earD += wf * 0.8; P.earU += wf * 0.3; P.foreLift += 14 * key(u, [[0.24, 0], [0.36, 1], [0.6, 0]]); P.tLift += 0.3 * wf; P.wagA += wf;
    P.sx *= 1 + 0.03 * ant - 0.02 * wf; P.sy *= 1 - 0.04 * ant + 0.04 * wf;
  }
  // breathing
  const br = Math.sin(t * TAU * 0.32);
  P.sy *= 1 + 0.012 * br * (1 - P.sleepK); P.sx *= 1 + 0.004 * br * (1 - P.sleepK);
  P.wag = P.wagA * Math.sin(t * TAU * P.wagF);
  // the wind: a flutter (ears, tail)
  P.flut = P.wind * (0.6 * Math.sin(t * TAU * 3.1) + 0.4 * Math.sin(t * TAU * 5.3 + 1));
  return P;
}
// the body: pitch and squash in the side plane, then the roll about the spine (lying on his back)
function bodyMat(P) {
  const c = Math.cos(P.pitch), s = Math.sin(P.pitch);
  return (p) => { const x = (p[0] - BC[0]) * P.sx, y = (p[1] - BC[1]) * P.sy; return [BC[0] + P.bx + x * c - y * s, BC[1] + P.by + x * s + y * c]; };
}
// a body point in 3D (x, y from bodyMat, z as given) rolled about the spine line through the body centre
function rollPt(P, p2, z) {
  if (!P.rollB) return [p2[0], p2[1], z];
  const y0 = BC[1] + P.by, c = Math.cos(P.rollB), s = Math.sin(P.rollB), dy = p2[1] - y0;
  return [p2[0], y0 + dy * c - z * s, dy * s + z * c];
}

const K = { head: kernel(2.8, 0.55, 0.5, 9), body: kernel(2.0, 0.5, 0.75, 11), ear: kernel(2.3, 0.22, 1.0, 13), tail: kernel(1.8, 0.3, 0.9, 9) };
const LAG = { head: 0, body: 0.05, ear: 0.1, tail: 0.12 };
const TAIL_DELAYS = [0, 0.05, 0.1, 0.16, 0.22, 0.28];

export function makeBiscuit3(res = 1, seed = 43, opts = {}) {
  const FACE0 = opts.face ?? 1;
  const s = (n) => seed * 100 + n;
  const field = furField(res, C.fur, 260, s(10), { blooms: [tint(C.fur, 0.3), '#efe6d8', '#e8e2da'], n: 10, hatch: 300 });
  const hfield = furField(res * 1.2, C.fur, 110, s(20), { blooms: [tint(C.fur, 0.3), '#efe6d8', '#e8e2da'], n: 8, hatch: 90 });
  const efield = furField(res * 1.2, C.ear, 160, s(30), { blooms: [shade(C.ear, 0.12), tint(C.ear, 0.12), '#4a4240'], hatch: 40 });
  const ifield = furField(res * 1.2, C.earIn, 160, s(40), { blooms: ['#8a6a62', '#5e4a46'], hatch: 20 });

  const phiOf = (P) => Math.PI * clamp(P.turn + P.hturn * (1 - 2 * P.turn), -0.1, 1.1);
  function fill(raw, st) { raw.walkPh = st.walk || 0; raw.boundPh = st.bound || 0; raw.tt = st.t || 0; raw.F = (st.face ?? FACE0) < 0 ? -1 : 1; return raw; }
  const solveT = (st, dl) => { const P = solve(st, dl); P.turn = clamp(st.turn ?? 0); return P; };

  // ---- legs: hip / shoulder from the (lagged) body; paws from the RAW pose (planted paws never lag)
  function legsSolve(raw, pb, phiB) {
    const Mb = bodyMat(pb), cB = Math.cos(phiB), out = {};
    const wa = clamp(raw.st.walkAmt || 0), ba = clamp(raw.st.boundAmt || 0), turn = raw.turn;
    LEGS.forEach(([name, root, restX, hind, zs, wOff, bOff], li) => {
      const R2 = Mb(root);
      let x = restX, y = 0, swing = 0;
      if (typeof raw.st.walk === 'number') { const [dx, lift, sw] = walkPaw(raw.walkPh + wOff); x += dx * wa; y -= lift * wa; swing += sw * wa; }
      if (ba > 0) { const [dx, lift, sw] = boundPaw(raw.boundPh + bOff, hind); x += dx * ba; y -= lift * ba; swing += sw * ba; }
      x += hind ? raw.hindX : raw.foreX; y -= hind ? raw.hindLift : raw.foreLift * (zs > 0 ? 1 : 0.85);
      if (raw.sitK > 0) { const u = ease(clamp(raw.sitK * 1.3 - (hind ? 0 : 0.3))); x = lerp(x, hind ? restX + 46 : restX - 10, u); y -= 10 * Math.sin(Math.PI * u) * (hind ? 1 : 0.5); }
      // beg: the near front paw lifted and curled, at the chest
      let begUp = 0;
      if (raw.begK > 0 && !hind && zs > 0) { begUp = raw.begK; x = lerp(x, restX + 6, begUp); y = lerp(y, -66 + 4 * Math.sin(raw.tt * TAU * 1.2), begUp); swing = Math.max(swing, begUp); }
      // lie: everything folded under, the front paws stretched forward for his chin
      if (raw.lieK > 0) { const u = raw.lieK; x = lerp(x, hind ? restX + 52 : restX + 34 + (zs > 0 ? 6 : -4), u); y *= 1 - u; }
      // turning: each paw steps round in four little steps (lifting), so nothing skates
      let phiP = phiB;
      if (turn > 0 && turn < 1) {
        const w0 = [0.05, 0.25, 0.45, 0.65][[2, 0, 3, 1][li]], uq = turn * 4, b0 = Math.floor(uq), f = clamp((uq - b0 - w0) / 0.28);
        phiP = Math.PI * clamp((b0 + ease(f)) / 4, 0, 1); y -= 10 * Math.sin(Math.PI * f);
        swing = Math.max(swing, Math.sin(Math.PI * f) * 0.5);
      }
      const lifted = -y / 22;
      const RW = toW(rollPt(pb, [R2[0], R2[1] + raw.rdy], zs * ZR[hind ? 'hind' : 'fore']), phiB);
      let PW = toW([x, y, zs * ZP[hind ? 'hind' : 'fore']], phiP);
      // roll: the paws up in the air, loose and bent, paddling a little
      if (raw.rollK > 0) {
        const pad = Math.sin(raw.tt * TAU * 0.9 + li * 1.7) * 6, loc = [R2[0] + (hind ? -34 : 40) + pad, R2[1] + (hind ? 64 : 64), zs * (ZP[hind ? 'hind' : 'fore'] + 6)];
        const RP = toW(rollPt(pb, [loc[0], loc[1]], loc[2]), phiB);
        PW = v3.add(v3.mul(PW, 1 - raw.rollK), v3.mul(RP, raw.rollK));
      }
      const fwd = [Math.cos(phiP), 0, Math.sin(phiP)];
      const planted = Math.abs(y) < 0.01 && raw.rollK < 0.01 && raw.lieK < 0.01 && (turn <= 0 || turn >= 1);
      let J;
      if (hind) {
        // a short, near-vertical pastern: the hock stays small and low; it folds flat only to sit or lie
        let fa = FA_REST + 0.35 * raw.crouch + 0.45 * clamp(lifted) * (1 - ba * 0.3);
        if (raw.sitK > 0) fa = lerp(fa, 1.5, ease(raw.sitK));
        if (raw.lieK > 0) fa = lerp(fa, 1.52, raw.lieK);
        if (raw.rollK > 0) fa = lerp(fa, 0.7, raw.rollK);
        const up = raw.rollK > 0 ? v3.add(v3.mul([0, -1, 0], 1 - raw.rollK), v3.mul(v3.sub(RW, PW), raw.rollK / (v3.len(v3.sub(RW, PW)) || 1))) : [0, -1, 0];
        const pc = v3.add(PW, v3.add(v3.mul(fwd, 4), v3.mul(up, 12)));
        const hock = v3.add(pc, v3.add(v3.mul(fwd, -Math.sin(fa) * FOOT), v3.mul(up, Math.cos(fa) * FOOT)));
        const { E, T } = ik3(RW, hock, THIGH, SHIN, fwd, 1.18);   // the knee FORWARD
        J = [RW, E, T, pc];
      } else {
        const flex = clamp(swing);
        const up = raw.rollK > 0 ? v3.norm(v3.add(v3.mul([0, -1, 0], 1 - raw.rollK), v3.mul(v3.norm(v3.sub(RW, PW)), raw.rollK))) : [0, -1, 0];
        const pc = v3.add(PW, v3.add(v3.mul(fwd, 3), v3.mul(up, 12)));
        let wr = [lerp(-4, 15, flex), lerp(24, 14, flex)];                // a straight column; the wrist folds only in the swing
        if (raw.lieK > 0) wr = [lerp(wr[0], -32, raw.lieK), lerp(wr[1], 3, raw.lieK)];   // the forearm flat on the floor
        const wrist = v3.add(pc, v3.add(v3.mul(fwd, wr[0]), v3.mul(up, wr[1])));
        const { E, T } = ik3(RW, wrist, UPPER, FORE, v3.mul(fwd, -1), 1.18);
        J = [RW, E, T, pc]; J.flex = flex;
      }
      const S = J.map((p) => scr(p, cB));
      out[name] = { name, hind, zs, S, d: (S[0].d + S[3].d) / 2, phiP, flex: J.flex || 0, planted, paw: scr(PW, cB), roll: raw.rollK };
    });
    return out;
  }

  function tailSolve(tails, pb, phiB, rdy, raw) {
    const Mb = bodyMat(pb), r0 = Mb(TAIL_ROOT), cB = Math.cos(phiB), ds = TAIL_L / TAIL_N;
    let p = rollPt(pb, [r0[0], r0[1] + rdy], -4); const pts = [scr(toW(p, phiB), cB)];
    const lie = raw.lieK, rl = raw.rollK;
    for (let i = 0; i < TAIL_N; i++) {
      const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)), k = tau - j;
      const ang = (P) => { const w = P.wag * (0.5 + 0.7 * f);
        let a = -Math.PI / 2 - 0.5 + P.pitch * 0.8 - P.tLift * 0.9 + 0.5 * f * (1 - 0.5 * P.tLift) + 0.3 * w;
        // in the wind the tail streams back, fluttering
        a = lerp(a, -Math.PI + 0.35 - 0.1 * f + 0.25 * P.flut * f, P.wind * 0.7);
        return [a, 0.55 * w * (1 - lie)]; };
      const A = ang(tails[j].P), B = ang(tails[j + 1].P);
      let a = lerp(A[0], B[0], k), w = lerp(A[1], B[1], k);
      let dir = [Math.cos(a), Math.sin(a) * Math.cos(w), Math.sin(a) * Math.sin(w) * -1];
      // lying: down to the floor, then wrapped forward round his paws on the near side
      if (lie > 0) { const la = lerp(2.2, -0.15, ease(f * 1.15)), lz = 0.5 * Math.sin(Math.PI * f), ld = [Math.cos(la), Math.sin(la) * (1 - lz * 0.5), lz];
        dir = v3.norm(v3.add(v3.mul(dir, 1 - lie), v3.mul(ld, lie))); }
      // on his back: the tail flat out behind on the grass, wagging
      if (rl > 0) { const ra = Math.PI - 0.15 + 0.2 * f + 0.3 * tails[0].P.wag * f, rd = [Math.cos(ra), Math.sin(ra), 0.3 * Math.sin(tails[0].P.wag) * f]; dir = v3.norm(v3.add(v3.mul(dir, 1 - rl), v3.mul(rd, rl))); }
      p = v3.add(p, v3.mul(dir, ds)); pts.push(scr(toW(p, phiB), cB));
    }
    return pts;
  }

  function rig(raw, ph, pb, pe, tails) {
    const phiB = Math.PI * pb.turn, phiH = phiOf(ph), cB = Math.cos(phiB), Mb = bodyMat(pb);
    const R = { raw, pb, ph, pe, Mb, phiB, phiH, cB, F: raw.F };
    const headC = (P) => { const M = bodyMat(P), N = M(NECK), hv = rot([HV0[0] + P.nvx, HV0[1] + P.nvy], P.pitch * 0.4); return rollPt({ ...P, rollB: P.rollB * 0.3 }, [N[0] + hv[0], N[1] + hv[1] + P.rdy], 0); };
    const Hs = headC(ph), He = headC(pe);
    R.head = { S: scr(toW(Hs, phiB), cB), P: ph, pitch: ph.ha - pb.pitch * 0.3, lagY: He[1] - Hs[1], lagX: He[0] - Hs[0] };
    const bc = Mb(BC);
    R.bodyC = scr(toW([bc[0], bc[1] + raw.rdy, 0], phiB), cB);
    R.sp = (x, y, z) => { const p = Mb([x, y]); const q = scr(toW(rollPt(pb, [p[0], p[1] + raw.rdy], z), phiB), cB); return [q.x - R.bodyC.x, q.y - R.bodyC.y, q.d]; };
    R.spheres = BODY_S.map(([x, y, z, r], i) => { const q = R.sp(x, y, z); if (i === 0) { q[0] += pb.wigX; q[1] += pb.wigY; } return [q[0], q[1], r * (pb.sx + pb.sy) / 2]; });
    // the collar: a ring round the neck, between the body's neck sphere and the head
    const nk = Mb(NECK), hc2 = [Hs[0], Hs[1]], ax = [hc2[0] - nk[0], hc2[1] - nk[1]], al = Math.hypot(ax[0], ax[1]) || 1, cc = [nk[0] - ax[0] * 0.12, nk[1] - ax[1] * 0.12], perp = [-ax[1] / al, ax[0] / al];
    R.collar = []; for (let k = 0; k <= 36; k++) { const a = k / 36 * TAU, r = 40; const q = scr(toW(rollPt(pb, [cc[0] + perp[0] * r * Math.cos(a), cc[1] + perp[1] * r * Math.cos(a)], r * Math.sin(a)), phiB), cB); R.collar.push(q); }
    R.collarC = scr(toW(rollPt(pb, cc, 0), phiB), cB); R.collarPerp = perp;
    R.legs = legsSolve(raw, pb, phiB);
    R.tail = tailSolve(tails, pb, phiB, raw.rdy, raw);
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
  // one soft form from several closed shapes: ink under-stroke (outer half shows), one shared OPAQUE fill over it
  function form(g, R, shapes, o = {}) {
    g.save();
    if (o.hide) { g.beginPath(); g.rect(-2000, -2000, 4000, 4000); g.arc(o.hide[0], o.hide[1], o.hide[2], 0, TAU); g.clip('evenodd'); }
    for (const sh of shapes) penLine(g, sh, { closed: true, color: INK, w: (o.w || 3.6) * LW, alpha: 0.8, seed: o.seed || 3, weight: (u) => 0.55 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 0.8)) });
    g.restore();
    g.save(); g.beginPath(); for (const sh of shapes) { g.moveTo(sh[0][0], sh[0][1]); for (const p of sh) g.lineTo(p[0], p[1]); g.closePath(); } g.clip();
    g.fillStyle = PAPER; g.fillRect(-2000, -2000, 4000, 4000);
    fieldAt(g, R, o.field);
    if (o.paint) o.paint(g);
    if (o.dark) { g.fillStyle = rgba('#3a2a1e', o.dark); g.fillRect(-2000, -2000, 4000, 4000); }
    g.restore();
  }
  function drawLeg(g, R, L, far) {
    const sF = Math.abs(Math.sin(L.phiP)), S = L.S.map((p) => [p.x, p.y]), r = RAD[L.hind ? 'hind' : 'fore'].map((v) => v * (1 + 0.16 * sF));
    const caps = [capsule(S[0], S[1], r[0], r[1]), capsule(S[1], S[2], r[1], r[2]), capsule(S[2], S[3], r[2], r[3])];
    const cP = Math.abs(Math.cos(L.phiP)), dirx = Math.cos(L.phiP) >= 0 ? 1 : -1;
    const pa = ((L.hind ? 0 : L.flex * 1.0) + (L.roll ? -L.roll * 1.6 : 0)) * dirx, pc = [S[3][0] + 3 * dirx * cP, S[3][1] + 0.5];
    const paw = ellipse(pc[0], pc[1], lerp(20, PAW_RX, cP), PAW_RY * (1 + 0.15 * (1 - cP)), 22, pa);
    const shapes = [...caps, paw];
    const mid = [(S[0][0] + S[3][0]) / 2, (S[0][1] + S[3][1]) / 2];
    form(g, R, shapes, { hide: [S[0][0], S[0][1], r[0] * 1.1], seed: L.hind ? 11 : 13, dark: far ? 0.1 : 0, paint: (gg) => {
      const gr = gg.createLinearGradient(mid[0] + dirx * 30 * cP, S[0][1], mid[0] - dirx * 34 * cP, S[3][1] + 14);
      gr.addColorStop(0, 'rgba(255,250,240,0.1)'); gr.addColorStop(0.5, 'rgba(70,60,60,0)'); gr.addColorStop(1, 'rgba(70,60,60,0.2)');
      gg.fillStyle = gr; gg.fillRect(mid[0] - 200, mid[1] - 200, 400, 400);
      if (L.hind && !far) { const k = lerp(S[0][0], S[1][0], 0.4), ky = lerp(S[0][1], S[1][1], 0.4); gg.fillStyle = C.spot; gg.globalAlpha = cP; gg.beginPath(); gg.ellipse(k - 4, ky, 9, 10, 0, 0, TAU); gg.fill(); gg.globalAlpha = 1; }  // a spot on the near thigh
    } });
    // the stifle: a soft partial form line round the top of the near thigh, and a crease at the knee
    if (L.hind && !far && cP > 0.3) { const c = S[0], th = Math.atan2(S[1][1] - c[1], S[1][0] - c[0]); const arc = []; for (let k = 0; k <= 10; k++) { const a = th - 1.9 * dirx + 1.4 * dirx * k / 10; arc.push([c[0] + Math.cos(a) * r[0] * 1.05, c[1] + Math.sin(a) * r[0] * 1.05]); } penLine(g, arc, { color: INK, w: 1.8 * LW, alpha: 0.35 * cP, weight: (u) => Math.sin(Math.PI * u) }); }
    // the stifle and hock read: a soft crease behind the knee and a little point at the hock (near hind legs)
    if (L.hind && !far && cP > 0.3) {
      const k = S[1], a1 = Math.atan2(S[0][1] - k[1], S[0][0] - k[0]), a2 = Math.atan2(S[2][1] - k[1], S[2][0] - k[0]), mid = Math.atan2(Math.sin(a1) + Math.sin(a2), Math.cos(a1) + Math.cos(a2));
      const cr = [[k[0] + Math.cos(mid - 0.5) * r[1] * 0.4, k[1] + Math.sin(mid - 0.5) * r[1] * 0.4], [k[0] + Math.cos(mid) * r[1] * 0.95, k[1] + Math.sin(mid) * r[1] * 0.95]];
      penLine(g, cr, { color: INK, w: 1.6 * LW, alpha: 0.45 * cP, weight: (u) => Math.sin(Math.PI * u) });
    }
    if (globalThis.DBGJ) { g.save(); g.strokeStyle = far ? 'blue' : 'red'; g.lineWidth = 3; g.beginPath(); S.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.restore(); }
    // toes: two little lines at the front of the paw
    g.save(); g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1.4 * LW; g.lineCap = 'round';
    for (const k of [-1, 1]) { const tx = pc[0] + dirx * lerp(5 + 4 * k, 12 + 4 * k, cP) + (1 - cP) * k * 2, ty = pc[1] + 5; g.save(); g.translate(pc[0], pc[1]); g.rotate(pa); g.translate(-pc[0], -pc[1]); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - dirx * cP, ty - 7); g.stroke(); g.restore(); }
    g.restore();
  }
  function drawTail(g, R) {
    const pts = R.tail.map((p) => [p.x, p.y]), shapes = [], n = pts.length - 1;
    for (let i = 0; i < n; i++) shapes.push(capsule(pts[i], pts[i + 1], lerp(12, 6, i / n), lerp(12, 6, (i + 1) / n), 6));
    form(g, R, shapes, { w: 3.0, seed: 21, paint: (gg) => { const q = pts[Math.round(n * 0.4)]; gg.fillStyle = C.spot; gg.beginPath(); gg.arc(q[0], q[1], 8, 0, TAU); gg.fill(); } });
  }
  function drawBody(g, R) {
    const ring = unionRing(R.spheres, 0.02, 2), F = R.F;
    g.save(); g.translate(R.bodyC.x, R.bodyC.y);
    g.save(); path(g, ring); g.clip();
    g.fillStyle = PAPER; g.fillRect(-400, -400, 800, 800);
    g.save(); g.translate(-R.bodyC.x, -R.bodyC.y); fieldAt(g, R); g.restore();
    const ch = R.sp(80, -124, 0); pool(g, ch[0], ch[1], 36, 46, C.muzzle, 0.6);
    // the pink tummy (shows when he rolls over)
    // the spots: painted on the 3D body, on his own left / right flank (z * face), seen only where they face us
    for (const [x, y, z, r] of SPOTS) { const q = R.sp(x, y, z * F), q0 = R.sp(x, y, 0), fac = clamp((q[2] - q0[2]) / Math.max(1, Math.abs(z)) + 0.35, 0, 1);
      if (fac <= 0.02 || (R.raw.rollK > 0.3 && y > -112)) continue; g.save(); g.globalAlpha *= Math.min(1, fac * 3); g.fillStyle = C.spot; g.beginPath(); g.ellipse(q[0], q[1], r * lerp(0.55, 1, fac), r, 0, 0, TAU); g.fill(); g.restore(); }
    // the pale pink tummy (shows when he rolls over): over the spots, on the belly's surface
    if (R.raw.rollK > 0.05) { const tm = R.sp(12, -92, 0); pool(g, tm[0], tm[1], 70, 30 + 14 * R.raw.rollK, '#f2c4b8', R.raw.rollK); pool(g, tm[0] + 4, tm[1] - 2, 54, 20, '#f8e2dc', R.raw.rollK); }
    g.restore();
    // shading: soft and round, darker underneath
    g.save(); path(g, ring); g.clip();
    const gr = g.createLinearGradient(0, -70, 0, 70); gr.addColorStop(0, 'rgba(255,250,240,0.15)'); gr.addColorStop(0.55, 'rgba(70,60,60,0)'); gr.addColorStop(1, 'rgba(70,60,60,0.22)');
    g.fillStyle = gr; g.fillRect(-200, -200, 400, 400); g.restore();
    furEdge(g, ring, { color: '#d8d0c4', count: 70, len: 8, width: 1.6, alpha: 0.75, seed: s(14) });
    penLine(g, ring, { closed: true, color: INK, w: 2.2 * LW, alpha: 0.8, seed: s(15), weight: (u) => 0.35 + 0.75 * Math.max(0, Math.sin(u * TAU * 2 + 1.2)) });
    g.restore();
  }
  function drawCollar(g, R) {
    const c = R.collar, cd = R.collarC.d;
    g.save(); g.lineCap = 'round';
    for (const [col, w] of [[rgba(INK, 0.8), 13], [C.collar, 9]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let pen = false;
      for (const q of c) { if (q.d >= cd - 2) { if (!pen) { g.moveTo(q.x, q.y); pen = true; } else g.lineTo(q.x, q.y); } else pen = false; } g.stroke(); }
    // the gold tag at the lowest front point of the ring
    let lo = null; for (const q of c) if (q.d >= cd - 2 && (!lo || q.y > lo.y)) lo = q;
    if (lo) { g.fillStyle = C.tag; g.beginPath(); g.arc(lo.x, lo.y + 9, 7, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,250,220,0.8)'; g.beginPath(); g.arc(lo.x - 2, lo.y + 7, 2, 0, TAU); g.fill(); }
    g.restore();
  }

  // ---- THE HEAD: one form (the union of the model's spheres), one fill, one shading, one line
  function drawHead(g, R) {
    const h = R.head, P = h.P, phi = R.phiH, pitch = h.pitch, c = Math.cos(phi), sn = Math.sin(phi), sg = c < 0 ? -1 : 1, F = R.F;
    const hp = (p) => headProj(p, pitch, phi);
    g.save(); g.translate(h.S.x, h.S.y); g.rotate(P.roll || 0); g.scale(HS, HS);
    const sph = HEAD_S.map(([x, y, z, r]) => { const q = hp([x, y, z]); return [q.x, q.y, r]; });
    const ring = unionRing(sph, 0.02, 5);
    const lag = clamp(h.lagY * 0.022 - h.lagX * 0.01, -0.8, 0.8);
    // draw one ear flap from its 3D points; behind the head it is cut by the head's silhouette
    const flap = (P3, A, B, zs, inner, col, tipK, SH, Lk) => {
      const Q = P3.map((p) => hp(p));
      // ...and never edge-on: fit the flap's screen image as an affine map of its own (a, b) shape coordinates; when that map
      // nearly collapses (the flap turned side-on to us, laid back in the wind) open it back up to a minimum spread, so it
      // stays a recognisable ear shape, never a stalk
      { const n = Q.length; let Sa = 0, Sb = 0, Saa = 0, Sbb = 0, Sab = 0, X = [0, 0, 0], Y = [0, 0, 0];
        SH.forEach(([a, b], i) => { Sa += a; Sb += b; Saa += a * a; Sbb += b * b; Sab += a * b; X[0] += Q[i].x; X[1] += a * Q[i].x; X[2] += b * Q[i].x; Y[0] += Q[i].y; Y[1] += a * Q[i].y; Y[2] += b * Q[i].y; });
        const M = [[n, Sa, Sb], [Sa, Saa, Sab], [Sb, Sab, Sbb]], det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
        const D = det3(M), solve = (R) => [0, 1, 2].map((k) => det3(M.map((row, r) => row.map((v, c) => (c === k ? R[r] : v)))) / D);
        const [, fx, vx] = solve(X), [, fy, vy] = solve(Y), cr = fx * vy - fy * vx, Lf = v3.len(v3.sub(A, B)), want = EAR_MINW * Lf * Lk;
        if (Math.abs(cr) < want) { const sg = cr >= 0 ? 1 : -1, lf = Math.hypot(fx, fy) || 1, lv = Math.hypot(vx, vy) || 1;
          if (lv / Lk >= lf / Lf) { const nx = -vy / lv * sg, ny = vx / lv * sg, k = (want - Math.abs(cr)) / lv; SH.forEach(([a], i) => { Q[i].x -= nx * k * a; Q[i].y -= ny * k * a; }); }
          else { const nx = -fy / lf * sg, ny = fx / lf * sg, k = (want - Math.abs(cr)) / lf; SH.forEach(([, b], i) => { Q[i].x += nx * k * b; Q[i].y += ny * k * b; }); } } }
      const dC = Q.reduce((a, q) => a + q.d, 0) / Q.length, occ = clamp(-dC / 14);
      // BOTH EARS ALWAYS SHOW: an ear behind the head (a sitting pitch, laid back in the wind) could fall wholly inside the
      // head's silhouette and vanish. Slide it out (away from the head's centre, biased up) until it peeks past the
      // outline by EAR_PEEK units; its root stays hidden behind the head, so it reads as the same ear, just visible.
      if (occ > 0.3) {
        const cx = Q.reduce((a, q) => a + q.x, 0) / Q.length, cy = Q.reduce((a, q) => a + q.y, 0) / Q.length - 40, L = Math.hypot(cx, cy) || 1, ux = cx / L, uy = cy / L;
        const sR = Math.max(...ring.map((p) => p[0] * ux + p[1] * uy)), sE = Math.max(...Q.map((q) => q.x * ux + q.y * uy)), need = (sR + EAR_PEEK - sE) * Math.min(1, (occ - 0.3) / 0.3);
        if (need > 0) for (const q of Q) { q.x += ux * need; q.y += uy * need; }
      }
      const shape = smooth(Q.map((q) => [q.x, q.y]), true, 4);
      let area = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; area += a.x * b.y - b.x * a.y; }
      if (Math.abs(area) / 2 < 40) return;
      g.save();
      if (occ > 0.001) { g.beginPath(); g.rect(-400, -400, 800, 800); g.moveTo(ring[0][0] * occ, ring[0][1] * occ); for (const p of ring) g.lineTo(p[0] * occ, p[1] * occ); g.closePath(); g.clip('evenodd'); }
      penLine(g, shape, { closed: true, color: INK, w: 3.2 * LW / HS, alpha: 0.8, seed: s(31) + zs, weight: (q) => 0.5 + 0.6 * Math.max(0, Math.sin(q * TAU + 0.5)) });
      g.save(); path(g, shape); g.clip(); g.fillStyle = inner ? C.earIn : C.ear; g.fill(); g.save(); g.globalAlpha *= 0.3; drawSprite(g, inner ? ifield : efield); g.restore();
      const tip = Q[tipK]; pool(g, tip.x, tip.y, 20, 16, tint(C.ear, 0.2), 0.25);
      const fm = hp(v3.mul(v3.add(A, B), 0.5)); pool(g, fm.x, fm.y, 24, 12, inner ? '#4e3c38' : '#1e1a1a', 0.35);
      g.restore();
      g.restore();
    };
    const earDraw = (zs) => {
      const tw = P.earTw[zs > 0 ? 0 : 1], wind = P.wind, fl = P.flut;
      if (zs === UP_SIDE * F) {
        // THE UP-EAR: a pricked flap standing from the crown; it lies back in the wind / when flung, droops when sleepy
        const A = [UP_A[0], UP_A[1], UP_A[2] * zs], B = [UP_B[0], UP_B[1], UP_B[2] * zs], fold = v3.sub(A, B), u = v3.norm(fold);
        const back = clamp(P.earU * 0.6 + wind * 0.45 * (1 - 0.85 * (P.sitK || 0)) + lag * 0.5 + tw * 0.5 + fl * 0.15, -1, 1.1);   // the wind lays it back only part way: it never goes edge-on
        const Dup = [0.12, -1, 0.22 * zs], Ddroop = [0.3, -0.35, 0.9 * zs];
        const vd = back >= 0 ? Dup : v3.add(v3.mul(Dup, 1 + back), v3.mul(Ddroop, -back));
        const vdir = v3.norm(v3.sub(vd, v3.mul(u, v3.dot(vd, u))));
        // laid back (wind, flung): the whole ear turns back about the lateral axis through its base
        const th = -0.85 * ease(clamp(back)), cth = Math.cos(th), sth = Math.sin(th), Mc = v3.mul(v3.add(A, B), 0.5);
        const P3 = UP_SHAPE.map(([a, b]) => { const p = v3.add(v3.add(B, v3.mul(fold, a)), v3.add(v3.mul(vdir, b * UP_L), v3.mul([12, 4, 0], b * b * b))), dx = p[0] - Mc[0], dy = p[1] - Mc[1];
          return [Mc[0] + dx * cth - dy * sth, Mc[1] + dx * sth + dy * cth, p[2]]; });
        flap(P3, A, B, zs, false, C.ear, 6, UP_SHAPE, UP_L);
        return;
      }
      // THE DOWN-EAR: puppy3's folded flap; lifted it flies out sideways and back like a little flag, never pricks up
      const up = clamp(P.earD + wind * 0.9 + fl * 0.25, -0.3, 1.15);
      const fh = ease(clamp(up - lag + tw)); let A = v3.add(v3.mul([EAR_A[0], EAR_A[1], EAR_A[2] * zs], 1 - fh), v3.mul([6, -34, 54 * zs], fh)),
        B = v3.add(v3.mul([EAR_B[0], EAR_B[1], EAR_B[2] * zs], 1 - fh), v3.mul([-16, -10, 58 * zs], fh)), wk = 0.85 * wind;
      // in the wind the hinge rides up to the back of the crown and the flap streams back like a flag (seen past the head on either side)
      if (wk > 0) { A = v3.add(v3.mul(A, 1 - wk), v3.mul([10, -66, 14 * zs], wk)); B = v3.add(v3.mul(B, 1 - wk), v3.mul([-30, -54, 28 * zs], wk)); }
      const u = v3.norm(v3.sub(A, B));
      const f = clamp(up - lag + tw, -0.3, 1.15);
      const D0 = [0.42, 0.62, 0.66 * zs], D1 = [-0.55, -0.1, 0.83 * zs], D2 = [-0.7, -0.25, 0.67 * zs], Dd = [0.2, 0.92, 0.34 * zs], Dw = [-0.75, -0.5, 0.45 * zs];
      let vd0 = f < 0 ? v3.add(v3.mul(D0, 1 + f / 0.3), v3.mul(Dd, -f / 0.3)) : f < 1 ? v3.add(v3.mul(D0, 1 - ease(f)), v3.mul(D1, ease(f))) : v3.add(v3.mul(D1, 1 - ease((f - 1) / 0.3)), v3.mul(D2, ease((f - 1) / 0.3)));
      const vd = v3.add(v3.mul(vd0, 1 - 0.8 * wind), v3.mul([-0.7, -0.7, 0.15 * zs], 0.85 * wind));   // in the wind it streams BACK, so it shows past the back of the head on either side
      const vdir = v3.norm(v3.sub(vd, v3.mul(u, v3.dot(vd, u))));
      const fold = v3.sub(A, B);
      const sag = 0.5 * clamp(f) * (1 - wind * 0.6), Lk = EAR_L * (1 - 0.12 * clamp(f));
      const wth = -0.5 * wind - 0.12 * fl, cw = Math.cos(wth), sw = Math.sin(wth);   // the wind turns the flap back about the hinge
      const P3 = EAR_SHAPE.map(([a, b]) => { const p = v3.add(v3.add(v3.add(B, v3.mul(fold, a)), v3.mul(vdir, b * Lk)), [0, sag * Lk * b * b, sag * Lk * 0.2 * b * b * zs]), dx = p[0] - B[0], dy = p[1] - B[1];
        return [B[0] + dx * cw - dy * sw, B[1] + dx * sw + dy * cw, p[2]]; });
      const vr = v3.norm(v3.sub(D0, v3.mul(u, v3.dot(D0, u)))), cr = v3.add(v3.add(B, v3.mul(fold, 0.5)), v3.mul(vr, 20));
      const nrm = v3.mul(v3.cross(fold, vdir), v3.dot(v3.cross(fold, vr), cr) < 0 ? -1 : 1);
      const nd = hp(nrm).d - hp([0, 0, 0]).d, inner = nd < 0 && f > 0.6;
      flap(P3, A, B, zs, inner, C.ear, 5, EAR_SHAPE, Lk);
    };
    // the one fill (opaque base first)
    g.save(); path(g, ring); g.clip();
    g.fillStyle = PAPER; g.fillRect(-150, -150, 300, 300);
    drawSprite(g, hfield);
    const mz = hp([60, 20, 0]); pool(g, mz.x, mz.y, 40 + 10 * Math.abs(sn), 26, C.muzzle, 0.9);
    const fh = hp([30, -36, 0]); pool(g, fh.x, fh.y, 30, 18, '#ffffff', 0.3);
    // spots on the head (his own side), where they face us
    for (const [x, y, z, r] of HEAD_SPOTS) { const q = hp([x, y, z * F]), fac = clamp(q.d / 30 + 0.2); if (fac > 0.02) { g.save(); g.fillStyle = C.spot; g.globalAlpha *= Math.min(1, fac * 3); g.beginPath(); g.ellipse(q.x, q.y, r * lerp(0.55, 1, fac), r, 0, 0, TAU); g.fill(); g.restore(); } }
    const gr = g.createLinearGradient(0, -CR, 0, CR + 10); gr.addColorStop(0, 'rgba(255,250,240,0.14)'); gr.addColorStop(0.6, 'rgba(70,60,60,0)'); gr.addColorStop(1, 'rgba(70,60,60,0.18)');
    g.fillStyle = gr; g.fillRect(-150, -150, 300, 300);
    const bk = hp([-40, 10, 0]); pool(g, bk.x, bk.y, 40, 50, '#b8b0a8', 0.2 * (1 - Math.abs(sn)));
    g.restore();
    furEdge(g, ring, { color: '#d8d0c4', count: 50, len: 7, width: 1.4, alpha: 0.7, seed: s(24) });
    penLine(g, ring, { closed: true, color: INK, w: 2.2 * LW / HS, alpha: 0.82, seed: s(25), weight: (u) => 0.4 + 0.7 * Math.max(0, Math.sin(u * TAU * 2 + 0.6)) });
    // ears in depth order
    const ed = (zs) => hp([EAR_A[0], EAR_A[1], EAR_A[2] * zs]).d;
    [-1, 1].sort((a, b) => ed(a) - ed(b)).forEach((zs) => earDraw(zs));
    // cheeks, eyes: equal buttons on the cranium; the far one slides round the rim and is cut by it
    for (const zs of [-1, 1]) { const q = hp([38, 20, zs * 40]); if (q.d > -6) pool(g, q.x, q.y, 13, 8, C.blush, 0.45 * clamp((q.d + 6) / 14)); }
    const R0 = 10 * (1 + 0.16 * clamp(P.big)), eo = clamp(P.eye * (1 + 0.12 * clamp(P.big)), 0, 1.1), happy = P.happy > 0.5 && P.sleepK < 0.5;
    const eyeAt = (zs) => {
      const q = hp([EYE[0], EYE[1], zs * EYE[2]]);
      if (q.d < -R0 * 1.6) return;
      let x = q.x, y = q.y;
      if (q.d < 0) { const L = Math.hypot(q.x, q.y) || 1, ai = Math.round(((Math.atan2(q.y, q.x) + TAU) % TAU) / TAU * NR) % NR, rimR = Math.hypot(...ring[ai]);
        const k = lerp(L, rimR + -q.d * 1.1, ease(-q.d / R0)) / L; x = q.x * k; y = q.y * k; }
      g.save();
      if (q.d < R0 * 2.5) { path(g, ring); g.clip(); }
      const bu = clamp(P.brow) * 6, bq = hp([EYE[0] - 4, EYE[1] - 17, zs * (EYE[2] + 2)]);
      if (P.brow > 0.05) { g.strokeStyle = rgba('#9a9088', 0.6 * clamp(P.brow * 2)); g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(bq.x - 9, bq.y + 3 - bu); g.quadraticCurveTo(bq.x, bq.y - 4 - bu * 1.3, bq.x + 9, bq.y + 2 - bu); g.stroke(); }
      buttonEye(g, x, y, eo, { R: R0, happy });
      g.restore();
    };
    eyeAt(-sg); eyeAt(sg);
    // the nose (centred on the muzzle tip), the philtrum and the one-piece mouth
    const nq = hp([NOSE[0], NOSE[1] + P.twitch * 1.2, 0]), nk = 0.72 + 0.28 * Math.abs(sn);
    g.save(); g.translate(nq.x + P.twitch * 1.2, nq.y); g.scale(nk, 1 + 0.04 * P.twitch);
    g.fillStyle = C.nose; g.beginPath(); g.moveTo(-14, -6); g.bezierCurveTo(-13, -13, 13, -13, 14, -6); g.quadraticCurveTo(6, 8, 0, 9); g.quadraticCurveTo(-6, 8, -14, -6); g.fill();
    g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-4 * sg, -7, 4.5, 2.2, -0.2, 0, TAU); g.fill();
    g.restore();
    const as = Math.abs(sn), mq = hp([lerp(70, MOUTH[0], as), lerp(30, MOUTH[1], as), 0]);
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
    g.restore();
  }

  function paint(g, R) {
    g.save(); g.scale(-R.F * SIZE, SIZE);
    const legs = Object.values(R.legs), far = legs.filter((l) => l.d < 0).sort((a, b) => a.d - b.d), near = legs.filter((l) => l.d >= 0).sort((a, b) => a.d - b.d);
    const tailFront = R.raw.lieK > 0.5;   // lying curled, the tail wraps round in front
    if (!tailFront) drawTail(g, R);
    for (const L of far) drawLeg(g, R, L, true);
    drawBody(g, R);
    for (const L of near) drawLeg(g, R, L, false);
    if (R.raw.rollK < 0.3) drawCollar(g, R);
    if (tailFront) drawTail(g, R);
    drawHead(g, R);
    g.restore();
  }
  const toCaller = (R, p, o = {}) => {
    const lx = -R.F * p[0] * SIZE, ly = p[1] * SIZE;
    const k = o.scale ?? 1; return { x: (o.x ?? 0) + k * lx, y: (o.y ?? 0) + k * ly };
  };
  const headPt = (R, p) => { const h = R.head, q = headProj(p, h.pitch, R.phiH), r = rot([q.x * HS, q.y * HS], h.P.roll || 0); return [h.S.x + r[0], h.S.y + r[1]]; };
  const pawsOf = (R, o) => ['hindFar', 'foreFar', 'hindNear', 'foreNear'].map((n) => ({ ...toCaller(R, [R.legs[n].paw.x, R.legs[n].paw.y], o), planted: R.legs[n].planted }));
  const api = (fn) => ({ one: (st = {}, o) => fn(rigFromState(st), o), at: (poseFn, t, o = {}) => fn(rigAt(poseFn, t, o).R, o) });
  const H_ = api((R, o) => toCaller(R, [R.head.S.x, R.head.S.y], o)), N_ = api((R, o) => toCaller(R, headPt(R, NOSE), o)), M_ = api((R, o) => toCaller(R, headPt(R, MOUTH), o)), PW = api(pawsOf);
  return {
    STRIDE, BSTRIDE, SIZE,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R); },
    paws: PW.one, pawsAt: PW.at, head: H_.one, headAt: H_.at, nose: N_.one, noseAt: N_.at, mouth: M_.one, mouthAt: M_.at,
    shadow(g, st = {}, height = 0) {
      const p = solve(st, 0), k = 1 / (1 + Math.max(0, height) / 80), tw = Math.abs(Math.cos(Math.PI * clamp(st.turn || 0))), F = (st.face ?? FACE0) < 0 ? -1 : 1;
      const w = lerp(110, 190, tw) * (1 + 0.25 * clamp((st.lie || 0) + (st.roll || 0)));
      g.save(); g.translate(0, height); g.globalAlpha *= 0.6 * k; pool(g, F * 4 * SIZE, 2, w * SIZE * (0.7 + 0.3 * k), 10, '#2a1e12', 0.45); g.restore();
    },
  };
}
