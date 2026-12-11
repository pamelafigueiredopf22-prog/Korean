// marmalade3: Marmalade, the old house cat of "The Town Mouse and the Country Mouse" (HE: "He's far too sleepy",
// "the old cat snored on his cushion"), in the owner's chosen design (fables/_tcm/cat2.js, option B "Chunky fluffy
// ginger tabby"): marmalade stripes, a white muzzle, chest ruff and socks, a medium-long fluffy coat, tufted ears.
// A big, heavy, kind, sleepy cat (~390 units to the ear tips standing; puppy3 ~320, a mouse ~215). Never menacing.
//
// Built as ONE 3D MODEL seen at a yaw (puppy3's / cousins3's one-form technique):
//  - the HEAD is a model of spheres (cranium, back of the skull, two wide cheeks, a short muzzle, two whisker pads, the
//    lower jaw and a SMALL chin) drawn every frame as the projected UNION of the spheres: one silhouette (a TRUE PROFILE
//    at turn 0 / headTurn 0, turning cleanly through 3/4 to the front), one fur fill, one ink line, with fluffy cheek
//    tufts growing out of that same outline. The jaw spheres swing down with the mouth, so the open mouth is part of
//    the one form (no stuck-on jaw). Eyes, ears, whisker pads are mirror pairs; nose and mouth on the centre line.
//  - the BODY is a union of spheres (haunch, belly, chest each with a pair either side, the neck) broken up by soft
//    irregular fur locks; a fluffy white ruff on the chest under the chin (never a dewlap, never a bag under the chin).
//  - the LEGS are chunky and jointed (soft capsules sharing one fur fill and one ink line): front legs shoulder ->
//    elbow -> WRIST -> round fluffy paw; hind legs hip -> knee -> HOCK (back) -> foot -> paw. White socks.
//  - the EARS are 3D triangles on the crown with pink insides and pale ear tufts; they flatten back, twitch, and
//    follow through on a spring. The TAIL is a thick fluffy striped plume on a spring chain (curled up when he walks,
//    wrapped round his paws when he sits or curls up).
//  Everything is fully opaque; nothing on a moving part ever crossfades.
//
// FACING: drawn facing LEFT, paws on the ground at y = 0 (mirror with scale(-1, 1) to face right; gaits move the root
// LEFT). turn 0..1 turns him round through the front view (0.5); at 1 the picture is the mirrored turn-0 picture.
//
//   const cat = makeMarmalade3(res, seed)
//   cat.draw(g, st) / cat.drawAt(g, poseFn, t, { since })   springs: head leads; body, ears, ruff, cheek tufts, tail follow
//   cat.STRIDE                   travel per walk cycle: walk = distance / STRIDE, move the root LEFT by exactly that
//   cat.HOP = { d, h }           hopUp moves him LEFT by d and UP by h: draw cat3's drawCushion(g, x - d, y, CUSHION.scale,
//                                'back') first, him, then the cushion's 'front' (see fables/_marm/anim.html)
//   cat.pawsAt / paws, headAt / head, noseAt / nose, mouthAt / mouth  -> {x, y} (o = { x, y, scale, face } as puppy3)
//   cat.shadow(g, st, height)    soft shadow (draw it first; height = the surface he stands on, e.g. after hopUp)
//   exports: makeMarmalade3, STRIDE, HOP, CUSHION, walkRest(p), MARM (colours)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t (seconds), life 0..1, eye 0..1 (open; blinks), noBlink, sleepy 0..1 (the soft content crescent lids),
//   mouth 0..1 (one-piece mouth: a small 'w' smile -> a round open mouth), smile (default 0.6),
//   headTilt rad (+ nose up), headRoll rad, headTurn (default 0 = true profile; 0.3 = face turned a little to us),
//   headX, headY, earsBack 0..1, tailLift
//   EXPRESSIONS happy (closed smiling eyes), surprised (round eyes, ears up, a little 'o'), curious (head tilt, ears
//   forward, a bright look)
//   turn 0..1
//   walk (cycles) + walkAmt 0..1   the walk; pad 0..1 makes it his slow SLEEPY pad (head low, heavy lids, a lazy
//                                  sway, tail up in a lazy question mark). walk = distance / STRIDE; stop on walkRest(p)
//   sit 0..1                       sit: haunches down, front legs with soft wrists, tail wrapped round the paws
//   bigYawn PHASE (~2.6 s)         stretch (front paws pushed forward, bottom up) -> the enormous yawn (head tipped
//                                  well back, eyes screwed shut, a tall open mouth, tongue curled up, ears back,
//                                  whiskers forward) -> a lip-smack -> sleepy
//   hopUp 0..1 (progress, HELD)    a small lazy hop up onto the cushion: crouch, front paws up first, hind paws follow.
//                                  At 1 he stays perched (moved by HOP.d forward and HOP.h up); keep hopUp = 1 after.
//   curl 0..1                      lie down curled on the cushion: body a round loaf, paws tucked under the chin, tail
//                                  wrapped round, head resting, eyes shut
//   snore 0..1 (with curl)         slow deep breaths, a snore puff at the nose, little 'z's drifting up
//   peek 0..1 (with curl)          one eye (the near one) opens lazily under a sleepy lid; the near ear lifts
//   asleep (curl) he has an ear twitch and a tail-tip flick now and then, for life
import { pool, smooth, ellipse, bbox, sprite, drawSprite, furEdge, rgba, shade, tint, mix, clamp, lerp, ease, penLine, hatch, looseWash, blooms, soften, path, rng } from '../watercolor.js';
import { buttonEye, PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, sstep, bell, key, glance, event, kernel, makeFilter, rot, on } from './rig3.js';

export const MARM = { fur: '#e2924c', deep: '#b4602a', white: '#fbf3e6', nose: '#d77f78', earIn: '#eab0a0', blush: '#ec8a80' };
const C = MARM;

// ---------------------------------------------------------------- geometry (internal: facing RIGHT, y down, z toward us)
const BC = [0, -164];
// (standing) a chunky, round loaf: generous spheres; the whole standing body sits LOW (bodyMat drops it by LOW, and the
// legs are short), for design B's cuddly proportions
const BODY_S = [[-78, -162, 0, 87], [-78, -154, 30, 74], [-78, -154, -30, 74], [-10, -154, 0, 89], [-10, -146, 32, 74], [-10, -146, -32, 74],
  [60, -166, 0, 82], [60, -156, 30, 67], [60, -156, -30, 67], [104, -214, 0, 53]];
const LOW = 16;
// curled up (lying on the surface): a round loaf
const BODY_C = [[-46, -90, 0, 88], [-46, -84, 30, 74], [-46, -84, -30, 74], [0, -94, 0, 94], [0, -86, 32, 76], [0, -86, -32, 76],
  [46, -88, 0, 84], [46, -82, 28, 70], [46, -82, -28, 70], [84, -100, 0, 56]];
const NECK = [104, -216], HV0 = [34, -70], NECK_C = [96, -100], HV_C = [36, 8];
const TAIL_ROOT = [-136, -190], TAIL_ROOT_C = [-118, -70], TAIL_N = 16, TAIL_L = 230;
const LEGS = [ // name, root (body-local), rest x, hind?, z side, walk phase
  ['hindFar', [-80, -136], -78, true, -1, 0.5], ['foreFar', [66, -140], 70, false, -1, 0.75],
  ['hindNear', [-80, -136], -78, true, 1, 0], ['foreNear', [66, -140], 70, false, 1, 0.25]];
const ROOT_C = { hind: [-50, -70], fore: [66, -74] };
const ZR = { hind: 40, fore: 38 }, ZP = { hind: 46, fore: 44 };
const THIGH = 47.5, SHIN = 44, FOOT = 28, UPPER = 51, FORE = 47.5;   // short legs (x0.88 of the first build), body LOW lower
const RAD = { hind: [36, 25, 19, 18], fore: [29, 23, 19, 18] };
const PAW_RX = 27, PAW_RY = 16.5;
const HS = 1.1;
const CR = 62;
const HEAD_BASE = [[0, 0, 0, CR], [-14, -4, 0, 57], [12, 22, 36, 40], [12, 22, -36, 40], [48, 20, 0, 31], [65, 26, 13, 15], [65, 26, -13, 15]];
const JAW_HINGE = [14, 26], JAW_S = [[38, 36, 0, 22], [54, 40, 0, 15]];   // lower jaw and the SMALL chin (swing with the mouth)
const EYE = (() => { const a = 0.62, e = 0.17, r = CR * 0.99; return [r * Math.cos(e) * Math.cos(a), -r * Math.sin(e), r * Math.cos(e) * Math.sin(a)]; })();
const NOSE = [79, 13, 0], LIPU = [72, 31, 0], LIPL = [70, 35];
const PAD = [66, 27, 13];
// ears (near side z > 0): base front, base back, tip
const EAR = { f: [16, -52, 14], b: [-28, -36, 50], tip: [-8, -98, 42], tipBack: [-46, -78, 66] };
const OBL = 0.3, OBLY = 0.08;

export const STRIDE = 100;
// the hop onto cat3's velvet cushion drawn at scale CUSHION.scale, its centre HOP.d ahead of where he stands (so it is
// clear of his front paws before the hop); h = the cushion's surface at that scale (he sinks into the velvet a little)
export const CUSHION = { scale: 0.8 };
export const HOP = { d: 280, h: 58 };
const LIFT = 16;
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
// stance 70% of the cycle (a slow pad keeps more feet down), the swing a gentle smoothstep: the swinging paw moves slowly
// enough that blur never ghosts it. Stance moves the paw back by exactly STRIDE * 0.7 at the root's speed (no slide).
const STANCE = 0.7, Q0 = -0.02;
function walkPaw(q) {
  q = fr(q - Q0) + Q0;
  if (q < Q0 + STANCE) return [-STRIDE * (q - (Q0 + STANCE / 2)), 0, 0];
  const u = (q - Q0 - STANCE) / (1 - STANCE), s = Math.sin(Math.PI * u);
  return [lerp(-STRIDE * STANCE / 2, STRIDE * STANCE / 2, sstep(u)), LIFT * s ** 0.8, s];
}

// ---------------------------------------------------------------- 3D helpers (as puppy3)
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2] ?? 0, b[2] ?? 0, t)] };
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
function headProj(p, pitch, phi) { const cp = Math.cos(-pitch), sp = Math.sin(-pitch); const x = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp; const c = Math.cos(phi), s = Math.sin(phi); return { x: x * c - p[2] * s, y, d: x * s + p[2] * c }; }
const NR = 200;
function unionRing(ells) {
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
  const pts = []; for (let i = 0; i < NR; i++) { const a = i / NR * TAU; pts.push([Math.cos(a) * cur[i], Math.sin(a) * cur[i]]); }
  return pts;
}
// fluffy outline: irregular soft locks combed over (fixed to the angle round the form's centre, so they never crawl)
function fluff(ring, amp, seed, o = {}) {
  const r = rng(seed), n = ring.length, N = o.n ?? 64, lean = o.lean ?? 0.5;
  const A = Array.from({ length: N }, () => (r() < 0.22 ? r.range(0.1, 0.35) : r.range(0.55, 1))), Wd = Array.from({ length: N }, () => r.range(0.6, 1.6));
  const tot = Wd.reduce((a, b) => a + b, 0), cum = [0]; for (const w of Wd) cum.push(cum[cum.length - 1] + w / tot);
  const out = []; let k = 0;
  for (let j = 0; j < n * 2; j++) {
    const uu = j / (n * 2); while (k < N - 1 && cum[k + 1] <= uu) k++;
    const i0 = Math.floor(uu * n), f = uu * n - i0, p0 = ring[i0 % n], p1 = ring[(i0 + 1) % n], p = [lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f)];
    const a = ring[(i0 + n - 1) % n], b = ring[(i0 + 2) % n]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    if (nx * p[0] + ny * p[1] < 0) { nx = -nx; ny = -ny; }
    const fr2 = (uu - cum[k]) / (cum[k + 1] - cum[k]), s = Math.pow(0.5 - 0.5 * Math.cos(TAU * Math.pow(fr2, 0.7)), 1.3) * A[k], h = amp(p[0], p[1]) * s, ln = lean + (o.leanFn ? o.leanFn(p[0], p[1]) : 0);
    out.push([p[0] + nx * h - ny * h * ln, p[1] + ny * h + nx * h * ln]);
  }
  return out;
}
function capsule(A, B, ra, rb, n = 10) {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1e-6, ang = Math.atan2(dy, dx);
  const s = clamp((ra - rb) / d, -0.95, 0.95), off = Math.acos(s), pts = [];
  for (let k = 0; k <= n; k++) { const a = ang + off + (TAU - 2 * off) * k / n; pts.push([A[0] + ra * Math.cos(a), A[1] + ra * Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = ang - off + 2 * off * k / n; pts.push([B[0] + rb * Math.cos(a), B[1] + rb * Math.sin(a)]); }
  return pts;
}
function furField(res, col, half, sd, o = {}) {
  const F = [[-half, -half], [half, -half], [half, half], [-half, half]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = PAPER; path(g, F); g.fill();
    looseWash(g, F, col, { opacity: 0.94, seed: sd + 1, shift: 2, reserves: 0 });
    blooms(g, F, o.blooms || [tint(col, 0.14), shade(col, 0.08), mix(col, '#d08848', 0.35)], { n: o.n || 16, size: 0.12, seed: sd + 2, alpha: 0.3 });
    soften(g, 0.9 * res);
    hatch(g, F, { color: shade(col, o.hatchK ?? 0.4), count: o.hatch ?? Math.round(half * half / 45), len: 10, width: 0.9, alpha: 0.32, seed: sd + 3, dir: () => o.dir ?? Math.PI * 0.62 });
  }, { seed: sd + 6, grain: 0.12, margin: 0 });
}
const clipTo = (g, shapes) => { g.beginPath(); for (const sh of shapes) { g.moveTo(sh[0][0], sh[0][1]); for (const p of sh) g.lineTo(p[0], p[1]); g.closePath(); } g.clip(); };

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 1, smile: 0.6, headTurn: 0 };
const PHASES = new Set(['walk', 'bigYawn']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => st[k] ?? DEF[k] ?? 0;
  const P = { bx: 0, by: 0, pitch: 0, sx: 1, sy: 1, rdy: 0, nvx: v('headX'), nvy: v('headY'), ha: v('headTilt'), roll: v('headRoll'), hturn: v('headTurn'),
    eye: v('eye'), eyeN: -1, lid: clamp(v('sleepy')), squeeze: 0, happy: v('happy'), big: 0, oo: 0, mouth: v('mouth'), yawn: 0, smack: 0, tongue: 0, smile: v('smile'),
    earsBack: v('earsBack'), earUp: 0, earTw: [0, 0], tLift: v('tailLift'), tWrap: 0, tFlick: 0, tSway: 0, whisk: 0,
    foreX: 0, hindX: 0, foreLift: 0, hindLift: 0, stretchK: 0, sitK: 0, curlK: 0, hop: 0, hopX: 0, hopY: 0, padK: 0, snoreFx: 0, puff: 0, zz: 0, breath: 0 };
  const wa = clamp(v('walkAmt')), pad = clamp(v('pad')), sit = clamp(v('sit')), curl = clamp(v('curl')), hop = clamp(v('hopUp'));
  const happy = clamp(v('happy')), surprised = clamp(v('surprised')), curious = clamp(v('curious')), snore = clamp(v('snore')), peek = clamp(v('peek'));
  const by = v('bigYawn');
  const busy = clamp(Math.max(wa, on(by), curl, on(hop)));
  const life = clamp(v('life')) * (1 - busy);
  // idle: glances, slow blinks, ear twitches, a lazy tail sway
  const g1 = glance(t, 3.3, 4, 0.7), g2 = glance(t + 1.1, 4.6, 8, 0.9);
  P.ha += life * 0.05 * g1; P.hturn += life * 0.18 * g2;
  const bl = event(t, 5.2, 0.5, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.5;
  const tN = event(t + 2, 6.1, 0.35, 5), tF = event(t + 4.4, 7.9, 0.35, 9), asleep = ease(curl);
  const twK = Math.max(life, asleep);
  if (tN >= 0) P.earTw[0] += Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.5 * twK;
  if (tF >= 0) P.earTw[1] += Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.5 * twK;
  P.tSway = (0.5 * Math.sin(t * TAU * 0.13) + 0.25 * Math.sin(t * TAU * 0.29 + 1)) * (0.4 + 0.6 * life);
  // expressions
  if (happy > 0) { P.smile = lerp(P.smile, 1, happy); P.tLift += 0.15 * happy; }
  if (surprised > 0) { P.big += surprised; P.oo = Math.max(P.oo, surprised); P.earUp += surprised; P.lid *= 1 - surprised; P.ha += 0.06 * surprised; P.smile = lerp(P.smile, 0.1, surprised); }
  if (curious > 0) { P.roll += 0.2 * curious; P.big += 0.5 * curious; P.earUp += 0.6 * curious; P.lid *= 1 - 0.7 * curious; P.ha += 0.05 * curious; P.smile = lerp(P.smile, 0.5, curious); }
  // the walk; pad = slow and sleepy: head low, heavy lids, a lazy roll of the shoulders
  if (wa > 0) { const ph = v('walk'); P.by -= wa * 3.5 * Math.cos(ph * 2 * TAU); P.pitch += wa * 0.012 * Math.sin(ph * TAU); P.nvy += wa * 3 * Math.cos(ph * 2 * TAU + 0.6); P.tLift += 0.25 * wa;
    P.roll += pad * wa * 0.03 * Math.sin(ph * TAU); }
  if (pad > 0) { P.padK = pad; P.lid = Math.max(P.lid, pad); P.nvy += 14 * pad; P.nvx += 6 * pad; P.ha -= 0.1 * pad; P.earsBack += 0.15 * pad; P.tLift += 0.1 * pad; }
  // sit: haunches down, chest up, tail round the paws
  if (sit > 0) { const k = ease(sit); P.sitK = k; P.pitch -= k * 0.66; P.by += k * 50; P.bx -= k * 26; P.ha -= k * 0.06; P.nvx += k * 6; P.nvy += k * 4; P.tWrap = Math.max(P.tWrap, k); }
  // hop up (held): a crouch, then up and forward, front paws first; at 1 he is perched HOP.h higher, HOP.d forward
  if (hop > 0) {
    P.hop = hop;
    const cr = bell(hop, 0, 0.42) * (hop < 0.3 ? 1 : 1), up = sstep((hop - 0.2) / 0.6);   // a lazy climb more than a leap (slow enough that blur never ghosts it)
    P.by += 16 * key(hop, [[0, 0], [0.24, 1], [0.34, 0.2], [0.62, 0], [0.74, 0.7], [0.9, 0]]);
    P.hopX = HOP.d * up; P.hopY = -HOP.h * up - 30 * Math.sin(Math.PI * clamp((hop - 0.2) / 0.6));
    P.pitch -= 0.12 * bell(hop, 0.15, 0.65) - 0.05 * bell(hop, 0.45, 0.9); P.tLift += 0.15 * bell(hop, 0.1, 1); P.lid = Math.max(P.lid, 0.6);
    P.ha += 0.15 * bell(hop, 0.1, 0.5); void cr;
  }
  // the enormous yawn (phase, ~2.6 s): stretch, yawn, smack, sleepy
  if (by > 0 && by < 1) {
    const u = by;
    const stK = key(u, [[0, 0], [0.16, 1], [0.6, 1], [0.78, 0]]);
    const yw = key(u, [[0.14, 0], [0.3, 1], [0.58, 1], [0.7, 0]]);
    P.stretchK = stK; P.pitch += 0.34 * stK; P.by += 24 * stK; P.foreX += 92 * stK; P.hindX -= 10 * stK; P.tLift += 0.7 * stK;
    P.yawn = yw; P.ha += 0.62 * yw + 0.1 * stK; P.nvx -= 4 * yw; P.nvy -= 8 * yw;
    P.squeeze = key(u, [[0.17, 0], [0.27, 1], [0.6, 1], [0.7, 0]]); P.earsBack += 0.6 * yw; P.whisk = yw;
    const sm = bell(u, 0.7, 0.86); P.smack = sm; P.mouth = Math.max(P.mouth, 0.3 * sm * Math.abs(Math.sin((u - 0.7) * 60))); P.tongue = Math.max(P.tongue, sm);
    P.lid = Math.max(P.lid, key(u, [[0.62, 0], [0.8, 1], [1, 1]]));
  }
  // curl up and sleep
  if (curl > 0) {
    const k = ease(curl); P.curlK = k; P.eye *= 1 - ease((curl - 0.3) / 0.4); P.lid = Math.max(P.lid, k); P.tWrap = Math.max(P.tWrap, st.tailDown ?? curl); // the tail lowers at the caller's own (eased) pace ('tailDown', default the curl): no extra ease
    P.ha -= 0.32 * k; P.roll += 0.2 * k; P.hturn = lerp(P.hturn, 0.32, k); P.earsBack += 0.25 * k; P.smile = lerp(P.smile, 0.85, k);
    const tk = event(t + 0.7, 5.7, 1.3, 21); if (tk >= 0) P.tFlick = 0.7 * Math.sin(Math.PI * tk) * Math.sin(tk * TAU) * k; // a tail-tip flick now and then
  }
  // breathing; snoring: slow deep breaths, a puff on the out-breath, z's
  const br = Math.sin(t * TAU * lerp(0.26, 0.17, P.curlK));
  P.breath = br * (1 + 1.3 * P.curlK + 0.8 * snore * P.curlK);
  P.sy *= 1 + 0.012 * P.breath; P.sx *= 1 + 0.005 * P.breath;
  if (snore > 0) { P.snoreFx = snore * P.curlK; P.puff = P.snoreFx * Math.max(0, -br) ** 2; P.zz = P.snoreFx; }
  if (peek > 0) { P.eyeN = ease(peek) * 0.8; P.earUp += 0.5 * peek; P.earTw[0] += 0.1 * peek; }
  return P;
}
function bodyMat(P) {
  const c = Math.cos(P.pitch), s = Math.sin(P.pitch);
  return (p) => { const x = (p[0] - BC[0]) * P.sx, y = (p[1] - BC[1]) * P.sy; return [BC[0] + P.bx + P.hopX + x * c - y * s, BC[1] + P.by + P.hopY + x * s + y * c + LOW * (1 - (P.curlK || 0))]; };
}
const K = { head: kernel(2.6, 0.55, 0.5, 9), body: kernel(2.0, 0.55, 0.75, 11), ear: kernel(2.6, 0.25, 0.9, 13), tail: kernel(1.5, 0.35, 1.1, 11) };
const LAG = { head: 0, body: 0.05, ear: 0.1, tail: 0.14 };
const TAIL_DELAYS = [0, 0.06, 0.12, 0.2, 0.28];

export function makeMarmalade3(res = 1, seed = 61) {
  const s = (n) => seed * 100 + n;
  const field = furField(res, C.fur, 300, s(10));
  const hfield = furField(res * 1.2, C.fur, 130, s(20), { dir: Math.PI * 0.5 });
  const wfield = furField(res, C.white, 300, s(30), { blooms: [tint(C.white, 0.3), '#f2e4cc'], hatchK: 0.2, hatch: 600 });
  const phiOf = (P) => Math.PI * clamp(P.turn + P.hturn * (1 - 2 * P.turn), -0.1, 1.1);
  function fill(raw, st) { raw.walkPh = st.walk || 0; raw.tt = st.t || 0; return raw; }
  const solveT = (st, dl) => { const P = solve(st, dl); P.turn = clamp(st.turn ?? 0); return P; };

  // ---- legs: hips / shoulders from the (lagged) body; paws from the RAW pose (planted paws never lag)
  function legsSolve(raw, pb, phiB) {
    const Mb = bodyMat(pb), cB = Math.cos(phiB), out = {};
    const wa = clamp(raw.st.walkAmt || 0), turn = raw.turn, ck = pb.curlK, hop = raw.hop;
    LEGS.forEach(([name, root0, restX, hind, zs, wOff], li) => {
      const root = ck > 0 ? [lerp(root0[0], ROOT_C[hind ? 'hind' : 'fore'][0], ck), lerp(root0[1], ROOT_C[hind ? 'hind' : 'fore'][1], ck)] : root0;
      const R2 = Mb(root);
      let x = restX, y = 0, swing = 0;
      if (typeof raw.st.walk === 'number') { const [dx, lift, sw] = walkPaw(raw.walkPh + wOff); x += dx; y -= lift * wa; swing += sw * wa; }
      x += hind ? raw.hindX : raw.foreX; y -= hind ? raw.hindLift : raw.foreLift;
      if (raw.sitK > 0) { const u = ease(clamp(raw.sitK * 1.3 - (hind ? 0 : 0.3))); x = lerp(x, hind ? restX + 40 : restX - 4, u); y -= 10 * Math.sin(Math.PI * u) * (hind ? 1 : 0.5); }
      // hop: each paw takes its own little arc up onto the cushion (front paws first)
      let gx = 0, gy = 0;   // where the surface he stands on is (the cushion top after hopUp)
      if (hop > 0) { const a = hind ? 0.4 : 0.18, b = hind ? 0.84 : 0.62, u = clamp((hop - a) / (b - a)), e = sstep(u);
        gx = HOP.d * e; gy = -HOP.h * e; y -= (hind ? 26 : 40) * Math.sin(Math.PI * u); swing = Math.max(swing, Math.sin(Math.PI * u)); }
      // curl: paws tucked (front paws under the chin, hind paws under the tummy)
      if (ck > 0) { const tx = hind ? (zs > 0 ? 6 : 18) : (zs > 0 ? 112 : 96), ty = hind ? -4 : -6; x = lerp(x, tx, ck); y = lerp(y, ty, ck); }
      x += gx; y += gy;
      let phiP = phiB;
      if (turn > 0 && turn < 1) { const w0 = [0.05, 0.25, 0.45, 0.65][[2, 0, 3, 1][li]], uq = turn * 4, b0 = Math.floor(uq), f = clamp((uq - b0 - w0) / 0.28);
        phiP = Math.PI * clamp((b0 + ease(f)) / 4, 0, 1); y -= 10 * Math.sin(Math.PI * f); swing = Math.max(swing, Math.sin(Math.PI * f) * 0.5); }
      const lifted = -(y + (hop > 0 ? 0 : 0)) / 22;
      const RW = toW([R2[0], R2[1] + raw.rdy, zs * ZR[hind ? 'hind' : 'fore']], phiB);
      const PW = toW([x, y + raw.rdy, zs * ZP[hind ? 'hind' : 'fore'] * (1 - 0.3 * ck)], phiP);
      const fwd = [Math.cos(phiP), 0, Math.sin(phiP)];
      const planted = Math.abs(y - gy) < 0.01 && (turn <= 0 || turn >= 1);
      let J;
      if (hind) {
        let fa = 0.5 + 0.5 * raw.stretchK * 0 - 0.9 * clamp(swing) + 0.3 * clamp(swing * lifted);
        if (raw.sitK > 0) fa = lerp(fa, 1.5, ease(raw.sitK));
        if (ck > 0) fa = lerp(fa, 1.55, ck);
        const pc = v3.add(PW, v3.add(v3.mul(fwd, 6), [0, -14, 0]));
        const hock = v3.add(pc, v3.add(v3.mul(fwd, -Math.sin(fa) * FOOT), [0, -Math.cos(fa) * FOOT, 0]));
        const { E, T } = ik3(RW, hock, THIGH, SHIN, fwd, 1.2);
        J = [RW, E, T, pc];
      } else {
        const flex = clamp(swing), sk = raw.stretchK;
        const pc = v3.add(PW, v3.add(v3.mul(fwd, 4), [0, -14, 0]));
        let wr = [lerp(-7, 16, flex), -lerp(26, 16, flex)];
        if (raw.sitK > 0) wr = [lerp(wr[0], 6, raw.sitK), lerp(wr[1], -24, raw.sitK)];   // a soft wrist when sitting (not a straight tube)
        if (sk > 0) wr = [lerp(wr[0], -34, sk), lerp(wr[1], -3, sk)];                     // forearms flat along the floor in the stretch
        if (ck > 0) wr = [lerp(wr[0], -36, ck), lerp(wr[1], -2, ck)];
        const wrist = v3.add(pc, v3.add(v3.mul(fwd, wr[0]), [0, wr[1], 0]));
        const { E, T } = ik3(RW, wrist, UPPER, FORE, v3.mul(fwd, -1), 1.2);
        J = [RW, E, T, pc]; J.flex = flex;
      }
      const S = J.map((p) => scr(p, cB));
      out[name] = { name, hind, zs, S, d: (S[0].d + S[3].d) / 2, phiP, flex: J.flex || 0, planted, paw: scr(PW, cB) };
    });
    return out;
  }

  // tWrap re-timed so the tail travels at an even pace along its whole path (the arc length vs tWrap, measured on the
  // static curl), so no stretch of the lowering is quicker than the rest (blur 5 would ghost it)
  // (every 0.01; stage 1 as before; stage 2 paced by the fastest-moving point of the WHOLE tail, so the swing round
  //  behind him is slow and the soft settling after it is not rushed)
  const WRAP_L = [0, 76, 152, 228, 304, 380, 458, 536, 614, 692, 770, 850, 930, 1010, 1090, 1170, 1252, 1334, 1416, 1498, 1580, 1670, 1760, 1850, 1940, 2030, 2122, 2214, 2306, 2398, 2490, 2584, 2678, 2772, 2866, 2960, 3056, 3152, 3248, 3344, 3440, 3532, 3624, 3716, 3808, 3900, 3976, 4052, 4128, 4204, 4280, 4302, 4332, 4369, 4406, 4438, 4459, 4474, 4500, 4515, 4530, 4548, 4572, 4655, 5012, 5439, 5897, 6369, 6838, 7287, 7705, 8071, 8187, 8228, 8261, 8288, 8312, 8333, 8351, 8369, 8390, 8412, 8436, 8460, 8484, 8506, 8527, 8547, 8568, 8589, 8611, 8633, 8654, 8675, 8691, 8706, 8721, 8735, 8750, 8765, 8780];
  const WN = WRAP_L.length - 1, evenWrap = (u) => { const L = u * WRAP_L[WN]; let i = 0; while (i < WN - 1 && WRAP_L[i + 1] < L) i++; return (i + (L - WRAP_L[i]) / (WRAP_L[i + 1] - WRAP_L[i])) / WN; };
  // ---- the tail: a spring chain; curled up in a lazy question mark, or wrapped round the paws / round the body.
  // Lowering it (tWrap 0 -> 1) goes in two stages, so it never sweeps forward over his back:
  //  1 (tWrap 0-0.5)  it droops BACK and down behind the hip until it lies on the cushion behind him (turned by ANGLE,
  //                   through the back: a plain lerp between near-opposite directions flips in a frame)
  //  2 (tWrap 0.5-1)  one simple sweep that never crosses itself: the tail (still one straight run from where it
  //                   comes down under his haunch) swings round BEHIND him, so on screen it slides in under the haunch
  //                   and out of sight, then comes out from under it along the cushion's front edge; only then does it
  //                   bend: a soft turn at the haunch, forward along his front, the tip curling in over his toes. Where it
  //                   comes down, it always leans the way the rest of it points on screen, so it never folds back.
  //                   Sitting, the wrap is shorter and the tip curls further in, back towards his toes.
  const TURN_R = 42, RISE = 6, CURL_R = 46, CURL_A = 1.1, SIT_SHORT = 0.2, SIT_CURL = 1.3, SIT_TIP = 1.1;
  function tailSolve(tails, pb, phiB, rdy) {
    const ck = pb.curlK, Mb = bodyMat(pb), root = ck > 0 ? [lerp(TAIL_ROOT[0], TAIL_ROOT_C[0], ck), lerp(TAIL_ROOT[1], TAIL_ROOT_C[1], ck)] : TAIL_ROOT;
    const r0 = Mb(root), cB = Math.cos(phiB), ds = TAIL_L * (1 + 0.1 * clamp(pb.tWrap / 0.5) + 0.45 * clamp((pb.tWrap - 0.5) / 0.5)) * (1 - SIT_SHORT * (pb.sitK || 0)) / TAIL_N, sK = pb.sitK || 0, floor = (pb.hopY || 0) - 18 + rdy;
    const W2 = clamp((evenWrap(clamp(tails[0].P.tWrap)) - 0.5) / 0.5);   // stage 2's one shape (the springs' delays along the chain would tangle it)
    const PB = Math.PI * (1 + sstep(W2 / 0.6));   // stage 2: the heading the tail swings through, round behind him from 'back' to 'forward'
    const seg = (i) => { const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)); return { f, j, k: tau - j }; };
    // the hanging / tucking part, from the hip down to the cushion
    const baseDir = (P, f) => {
      const sw = P.tSway * (0.3 + 0.9 * f);
      const a = -2.45 + P.pitch * 0.8 - P.tLift * 0.8 + (1.3 + 0.4 * P.tLift) * f * f + 0.25 * sw; // back and up, curling over at the tip
      const U = v3.norm([Math.cos(a), Math.sin(a), 0.25 * sw]), w = evenWrap(clamp(P.tWrap)), au = Math.atan2(U[1], U[0]);
      const ah = Math.atan2(lerp(1, 0.4, f), lerp(-0.5, -1, f)), nrmA = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      const w1 = clamp(w / 0.5); let d1 = nrmA(ah - au); if (d1 > 0.6) d1 -= TAU;
      const an = au + d1 * w1, lxy = Math.hypot(U[0], U[1]), hang = v3.norm([Math.cos(an) * lxy, Math.sin(an) * lxy, U[2] * (1 - w1)]);
      if (w <= 0.5) return hang;
      // in stage 2 it tucks in under his haunch, so it lands under the bun and comes out from under it: first leaning
      // the way the rest of it points on screen (so it never folds back on itself) and a little away from us (hidden
      // behind him while it swings round), then, as it comes out along his front, towards us
      const t2 = sstep(W2 / 0.3), tk = v3.lerp([0.5 * (Math.cos(PB) + 0.3 * Math.sin(PB)), 1, -0.35], [0.7, 1, 0.45], sstep((W2 - 0.55) / 0.45));
      return v3.norm(v3.lerp(hang, v3.norm(tk), t2));
    };
    // stage 2 on the cushion, u along it from where it lands: back for b, a U-turn through 'towards us', then forward
    const pathDir = (P, f, u, Lf) => {
      const fl = P.tFlick * clamp((f - 0.6) / 0.4) * 1.4 * sstep(W2 / 0.2);
      const c = sstep((W2 - 0.55) / 0.45);
      let psi = PB + c * Math.max(0, Math.PI / 2 - u / TURN_R);
      const cA = CURL_A + SIT_CURL * sK, uc = u - (Lf - CURL_R * cA); if (uc > 0) psi -= c * Math.min(uc / CURL_R, cA);
      const lift = (0.5 + SIT_TIP * sK) * c * clamp((f - 0.82) / 0.18) + fl;
      return v3.norm([Math.cos(psi), 0.04 - lift, Math.sin(psi)]);
    };
    const mixD = (fn, i) => { const { f, j, k } = seg(i); return v3.norm(v3.lerp(fn(tails[j].P, f), fn(tails[j + 1].P, f), k)); };
    const r3 = [r0[0], r0[1] + rdy, -6];
    // where it lands (arc length, found continuously: the crossing of the cushion's surface within a segment)
    let sc = -1;
    if (W2 > 0) { let p = r3; for (let i = 0; i < TAIL_N; i++) { const d = mixD(baseDir, i), q = v3.add(p, v3.mul(d, ds));
      if (q[1] >= floor) { sc = i * ds + ds * clamp((floor - p[1]) / Math.max(1e-6, q[1] - p[1])); break; } p = q; } }
    const Lf = ds * TAIL_N - sc;
    let p = r3; const P3 = [p];
    for (let i = 0; i < TAIL_N; i++) {
      const s0 = i * ds, own = (() => { const { j, k } = seg(i); return lerp(evenWrap(clamp(tails[j].P.tWrap)), evenWrap(clamp(tails[j + 1].P.tWrap)), k); })();
      let dir = mixD(baseDir, i);
      if (sc >= 0 && own > 0.5 && s0 + ds > sc) { // (each segment joins stage 2 at its own, spring-delayed, moment: no jump)
        const pd = mixD((P, f) => pathDir(P, f, Math.max(0, s0 - sc), Lf), i), gq = clamp((s0 + ds - sc) / ds);
        dir = v3.norm(v3.lerp(dir, pd, gq)); }
      // where it points towards us it would read short on screen: those segments are drawn out a little (up to 1.6x),
      // so the tail always reads nearly its full length while it comes round
      let dsi = ds; if (own > 0.5) { const a0 = scr(toW([0, 0, 0], phiB), cB), a1 = scr(toW(dir, phiB), cB), pr = Math.hypot(a1.x - a0.x, a1.y - a0.y); dsi = ds * clamp(1 / Math.max(1e-3, pr), 1, 1.6); }
      let q = v3.add(p, v3.mul(dir, dsi));
      if (q[1] > floor) { // on the cushion: it lies along it at full length (never shortened by the floor)
        const dy = Math.max(0, floor - p[1]), hl = Math.sqrt(Math.max(0, dsi * dsi - dy * dy)), hn = Math.hypot(dir[0], dir[2]), hd = hn > 1e-3 ? [dir[0] / hn, dir[2] / hn] : [-1, 0];
        q = [p[0] + hd[0] * hl, floor, p[2] + hd[1] * hl]; }
      p = q; P3.push(p);
    }
    // coming round towards us it rides up a touch onto the lower curve of his front
    if (sc >= 0) for (let i = 0; i < P3.length; i++) { const q = P3[i], hz = RISE * sstep(q[2] / (2 * TURN_R)); if (i * ds > sc - ds) q[1] = Math.min(q[1], floor - hz * clamp((i * ds - sc + ds) / ds)); }
    const pts = P3.map((q) => scr(toW(q, phiB), cB));
    pts.P3 = P3; pts.floor = floor;
    return pts;
  }

  function rig(raw, ph, pb, pe, tails) {
    const phiB = Math.PI * pb.turn, phiH = phiOf(ph), cB = Math.cos(phiB), Mb = bodyMat(pb);
    const R = { raw, pb, ph, pe, Mb, phiB, phiH, cB };
    const headC = (P) => { const M = bodyMat(P), ck = P.curlK, nk = ck > 0 ? [lerp(NECK[0], NECK_C[0], ck), lerp(NECK[1], NECK_C[1], ck)] : NECK, N = M(nk);
      const hv0 = ck > 0 ? [lerp(HV0[0], HV_C[0], ck), lerp(HV0[1], HV_C[1], ck)] : HV0, hv = rot([hv0[0] + P.nvx, hv0[1] + P.nvy], P.pitch * 0.4); return [N[0] + hv[0], N[1] + hv[1] + P.rdy]; };
    const Hs = headC(ph), He = headC(pe);
    R.head = { S: scr(toW([Hs[0], Hs[1], 0], phiB), cB), P: ph, pitch: ph.ha - pb.pitch * 0.3, lagY: He[1] - Hs[1], lagX: He[0] - Hs[0] };
    R.bodyC = scr(toW([Mb(BC)[0], Mb(BC)[1] + raw.rdy, 0], phiB), cB);
    const ck = pb.curlK;
    R.spheres = BODY_S.map(([x, y, z, r], i) => { const c = BODY_C[i]; const X = lerp(x, c[0], ck), Y = lerp(y, c[1], ck), Z = lerp(z, c[2], ck), Rr = lerp(r, c[3], ck);
      const p = Mb([X, Y]); const q = scr(toW([p[0], p[1] + raw.rdy, Z], phiB), cB); return [q.x - R.bodyC.x, q.y - R.bodyC.y, Rr * (pb.sx + pb.sy) / 2]; });
    R.legs = legsSolve(raw, pb, phiB);
    R.tail = tailSolve(tails, pb, phiB, raw.rdy);
    // the ruff (a spring): the chest under the chin, swinging after the head
    const rf = Mb([lerp(116, 104, ck), lerp(-190, -84, ck)]);
    R.ruff = scr(toW([rf[0] + clamp(-R.head.lagX * 0.3, -8, 8), rf[1] + raw.rdy + clamp(-R.head.lagY * 0.3, -8, 8), 0], phiB), cB);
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
  // every fill is OPAQUE: a solid base of the fur colour under the watercolour field (the field sprite is only so big and its
  // softened edges thin out), so nothing behind a part can ever show through it
  const solid = (g, col) => { g.fillStyle = col; g.fillRect(-3000, -3000, 6000, 6000); };
  const fieldAt = (g, R, f = field) => { solid(g, f === wfield ? C.white : C.fur); g.save(); g.translate(R.bodyC.x, R.bodyC.y); drawSprite(g, f); g.restore(); };
  function form(g, R, shapes, o = {}) {
    g.save();
    if (o.hide) { g.beginPath(); g.rect(-3000, -3000, 6000, 6000); g.arc(o.hide[0], o.hide[1], o.hide[2], 0, TAU); g.clip('evenodd'); }
    for (const sh of shapes) penLine(g, sh, { closed: true, color: INK, w: o.w || 3.6, alpha: 0.75, seed: o.seed || 3, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 3 + 0.8)) });
    g.restore();
    g.save(); clipTo(g, shapes);
    fieldAt(g, R, o.field);
    if (o.paint) o.paint(g);
    if (o.dark) { g.fillStyle = rgba('#3a2a1e', o.dark); g.fillRect(-3000, -3000, 6000, 6000); }
    g.restore();
    if (o.fur) for (const sh of shapes) furEdge(g, sh, { color: shade(C.fur, 0.12), count: o.fur, len: 9, width: 1.4, alpha: 0.7, seed: (o.seed || 3) + 40, inner: 0.4 });
  }
  function drawLeg(g, R, L, far) {
    const ck = R.pb.curlK, fold = L.hind ? 0.9 * ck : 0;
    const sF = Math.abs(Math.sin(L.phiP)), S0 = L.S.map((p) => [p.x, p.y]), S = S0.map((p) => [lerp(p[0], S0[3][0], fold), lerp(p[1], S0[3][1], fold)]);
    const r = RAD[L.hind ? 'hind' : 'fore'].map((v, i) => v * (1 + 0.16 * sF) * (i < 3 ? 1 - 0.45 * fold : 1));
    const caps = [capsule(S[0], S[1], r[0], r[1]), capsule(S[1], S[2], r[1], r[2]), capsule(S[2], S[3], r[2], r[3])];
    const cP = Math.abs(Math.cos(L.phiP)), dirx = Math.cos(L.phiP) >= 0 ? 1 : -1;
    const pa = (L.hind ? 0 : L.flex) * dirx * 0.8, pc = [S[3][0] + 4 * dirx * cP, S[3][1] + 0.5];
    const paw = ellipse(pc[0], pc[1], lerp(21, PAW_RX, cP), PAW_RY * (1 + 0.15 * (1 - cP)), 22, pa);
    const shapes = [...caps, paw];
    const mid = [(S[0][0] + S[3][0]) / 2, (S[0][1] + S[3][1]) / 2];
    form(g, R, shapes, { hide: [S[0][0], S[0][1], r[0] * 1.15], seed: L.hind ? 11 : 13, dark: far ? 0.12 : 0, paint: (gg) => {
      // white socks: a soft-edged wash over the paw and up the lower leg (no hard line)
      const sp = [lerp(S[2][0], S[3][0], 0.5), lerp(S[2][1], S[3][1], 0.5)];
      gg.save(); clipTo(gg, shapes); gg.globalCompositeOperation = 'source-over';
      const gr0 = gg.createRadialGradient(pc[0], pc[1] - 6, 4, pc[0], pc[1] - 6, 46); gr0.addColorStop(0, 'rgba(251,243,230,1)'); gr0.addColorStop(0.62, 'rgba(251,243,230,0.97)'); gr0.addColorStop(1, 'rgba(251,243,230,0)');
      gg.fillStyle = gr0; gg.fillRect(pc[0] - 60, pc[1] - 70, 120, 100); pool(gg, sp[0], sp[1], 16, 12, C.white, 0.5); gg.restore();
      const gr = gg.createLinearGradient(mid[0] + dirx * 30 * cP, S[0][1], mid[0] - dirx * 34 * cP, S[3][1] + 16);
      gr.addColorStop(0, 'rgba(255,246,226,0.1)'); gr.addColorStop(0.5, 'rgba(58,42,30,0)'); gr.addColorStop(1, 'rgba(58,42,30,0.2)');
      gg.fillStyle = gr; gg.fillRect(mid[0] - 220, mid[1] - 220, 440, 440);
      if (!far) for (const k of [0.3, 0.6]) { const q = [lerp(S[0][0], S[2][0], k), lerp(S[0][1], S[2][1], k)]; penLine(gg, [[q[0] - 12, q[1] - 2], [q[0], q[1] + 3], [q[0] + 12, q[1] - 1]], { color: C.deep, w: 6, alpha: 0.45, weight: (u) => Math.sin(Math.PI * u) }); } // leg stripes
    } });
    furEdge(g, caps[1], { color: shade(C.fur, 0.1), count: 16, len: 8, width: 1.3, alpha: 0.55, seed: s(50) + (L.hind ? 1 : 2) });
    furEdge(g, paw, { color: shade(C.white, 0.2), count: 12, len: 6, width: 1.2, alpha: 0.5, seed: s(52) });
    if (L.hind && !far && cP > 0.3 && fold < 0.5) { const c = S[0], th = Math.atan2(S[1][1] - c[1], S[1][0] - c[0]); const arc = []; for (let k = 0; k <= 10; k++) { const a = th - 1.9 * dirx + 1.4 * dirx * k / 10; arc.push([c[0] + Math.cos(a) * r[0] * 1.05, c[1] + Math.sin(a) * r[0] * 1.05]); } penLine(g, arc, { color: INK, w: 1.8, alpha: 0.32 * cP, weight: (u) => Math.sin(Math.PI * u) }); }
    g.save(); g.strokeStyle = rgba(INK, 0.45); g.lineWidth = 1.4; g.lineCap = 'round';
    for (const k of [-1, 1]) { const tx = pc[0] + dirx * lerp(5 + 5 * k, 13 + 5 * k, cP) + (1 - cP) * k * 3, ty = pc[1] + 6; g.save(); g.translate(pc[0], pc[1]); g.rotate(pa); g.translate(-pc[0], -pc[1]); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - dirx * cP, ty - 7); g.stroke(); g.restore(); }
    g.restore();
  }
  // the tail's half-width along its length: a full plume at the base, tapering to a soft round tip
  const tailRad = (f) => lerp(26, 14, f ** 1.4) + 5 * Math.sin(Math.PI * Math.min(1, f * 1.35));
  function drawTail(g, R) {
    // ONE fluffy outline round the tail (thick at the base, tapering, soft irregular locks, a round tip), so it reads as a
    // round, furry plume that is part of the cat; tabby bands as strong as the body's, round-form shading.
    // When it folds back on itself (rolling round, below) it is painted as two pieces, the far one first, so where it
    // crosses itself it simply passes in front (never a tangle of one self-crossing outline)
    const sp0 = smooth(R.tail.map((p) => [p.x, p.y]), false, 3), n = sp0.length - 1, T = R.tail, m = T.length - 1;
    let split = -1;   // the apex of a fold: the back-most point, with the tail on both sides of it running forward of it
    if (T.P3) { let lo = 1e9; for (let i = 1; i < m; i++) { const x = T.P3[i][0]; if (x <= T.P3[i - 1][0] && x <= T.P3[i + 1][0] && x < lo) { lo = x; split = i; } }
      if (split > 0) { let fwd = -1e9; for (let i = split + 1; i <= m; i++) fwd = Math.max(fwd, T.P3[i][0]); if (fwd - lo < 50 || T.P3[0][0] - lo < 30) split = -1; } }
    const k = split > 0 ? Math.round(split / m * n) : -1;
    if (k > 3 && k < n - 3) { tailPiece(g, R, sp0, 0, k + 2, false); tailPiece(g, R, sp0, k - 1, n, true); }
    else tailPiece(g, R, sp0, 0, n, false);
  }
  function tailPiece(g, R, spAll, i0, i1, joined) {
    const N_ = spAll.length - 1, sp0 = spAll.slice(i0, i1 + 1), n = sp0.length - 1, F = (i) => (i0 + i) / N_;
    const rad = (i) => tailRad(F(i));
    const nrm = (i) => { const a = sp0[Math.max(0, i - 1)], b = sp0[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; };
    const rr = rng(s(61)), LK = Array.from({ length: 2 * N_ + 2 }, () => rr.range(0.3, 1));
    const lock = (i, side) => { const k = (i0 + i + side * 1.7) / 4.2, j = Math.floor(k), u = k - j; return Math.sin(Math.PI * u) ** 0.8 * LK[(j * 2 + side) % LK.length]; };
    const left = [], right = [];
    for (let i = 0; i <= n; i++) { const q = sp0[i], N = nrm(i), r0 = rad(i), lean = 0.4;
      const hl = r0 + 7 * lock(i, 0), hr = r0 + 7 * lock(i, 1), T = [N[1], -N[0]];
      left.push([q[0] + N[0] * hl - T[0] * lean * 9 * lock(i, 0), q[1] + N[1] * hl - T[1] * lean * 9 * lock(i, 0)]);
      right.push([q[0] - N[0] * hr - T[0] * lean * 9 * lock(i, 1), q[1] - N[1] * hr - T[1] * lean * 9 * lock(i, 1)]); }
    const e = sp0[n], d = nrm(n), Tn = (() => { const a = sp0[n - 1], dx = e[0] - a[0], dy = e[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; })(), cap = [];
    for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12, rT = rad(n) * 1.05 + (i1 === N_ ? 3 * Math.sin(k * 1.7) ** 2 : 0); // the round fluffy tip (a half disc beyond the end)
      cap.push([e[0] + d[0] * Math.cos(a) * rT + Tn[0] * Math.sin(a) * rT, e[1] + d[1] * Math.cos(a) * rT + Tn[1] * Math.sin(a) * rT]); }
    const b0 = sp0[0], d0 = nrm(0), T0 = (() => { const a = sp0[1], dx = a[0] - b0[0], dy = a[1] - b0[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; })(), cap0 = [];
    for (let k = 1; k < 10; k++) { const a = Math.PI * k / 10, rB = rad(0) * 0.95; cap0.push([b0[0] - d0[0] * Math.cos(a) * rB - T0[0] * Math.sin(a) * rB, b0[1] - d0[1] * Math.cos(a) * rB - T0[1] * Math.sin(a) * rB]); }
    const ring = left.concat(cap, right.reverse(), cap0);
    // no ink across the root (it grows out of the body) nor across a join with the other piece; a piece that ends at a
    // join has no ink round that end either (the other piece covers it)
    const hide = [[sp0[0], rad(0) * 1.1]]; if (i1 !== N_) hide.push([e, rad(n) * 1.15]);
    g.save(); g.beginPath(); g.rect(-3000, -3000, 6000, 6000); for (const [c, r] of hide) { g.moveTo(c[0] + r, c[1]); g.arc(c[0], c[1], r, 0, TAU); } g.clip('evenodd');
    penLine(g, ring, { closed: true, color: INK, w: 2.4, alpha: 0.62, seed: s(21) + i0, weight: (u) => 0.3 + 0.75 * Math.max(0, Math.sin(u * TAU * 7 + 0.4)) });
    g.restore();
    g.save(); path(g, ring); g.clip(); fieldAt(g, R);
    g.lineJoin = 'round';
    // round form: a darker underside and a light top, each following the tail's own width
    // (butt-ended strokes, each on the side of the tail that faces down the screen there: no dark overlaps where it bends)
    g.lineCap = 'butt'; g.filter = 'blur(5px)';
    const side = (o, col, wk) => { for (let i = 0; i < n - 2; i++) { const N0 = nrm(i), N1 = nrm(i + 1), r = rad(i), u0 = N0[1] >= 0 ? 1 : -1, u1 = N1[1] >= 0 ? 1 : -1;
      if (u0 !== u1) continue;
      g.strokeStyle = col; g.lineWidth = r * wk; g.beginPath(); g.moveTo(sp0[i][0] + N0[0] * r * o * u0, sp0[i][1] + N0[1] * r * o * u0); g.lineTo(sp0[i + 1][0] + N1[0] * r * o * u1, sp0[i + 1][1] + N1[1] * r * o * u1); g.stroke(); } };
    side(-0.55, 'rgba(255,246,226,0.3)', 0.6);
    side(0.6, 'rgba(70,44,26,0.2)', 0.8);
    side(0.86, 'rgba(70,44,26,0.08)', 0.32);
    g.lineCap = 'round'; g.filter = 'none';
    // tabby bands: as strong as the body's stripes (same colour, width and wash), each curving round the tail's form;
    // spaced along the WHOLE tail (so the two pieces' bands line up)
    const step = Math.max(3, Math.round(N_ / 7));
    for (let gi = Math.round(step * 0.8); gi < N_ - 1; gi += step) { const i = gi - i0; if (i < 1 || i > n - 1) continue;
      const f = F(i), q = sp0[i], N = nrm(i), r = rad(i) * 1.05, T = [N[1], -N[0]];
      penLine(g, [[q[0] + N[0] * r, q[1] + N[1] * r], [q[0] + T[0] * r * 0.28, q[1] + T[1] * r * 0.28], [q[0] - N[0] * r, q[1] - N[1] * r]], { color: C.deep, w: lerp(14, 9, f), alpha: 0.45, weight: (u) => Math.sin(Math.PI * Math.min(1, u * 1.05)), seed: 40 + gi }); }
    if (i1 === N_) pool(g, e[0], e[1], 10, 10, C.deep, 0.18);
    g.restore();
    const furOk = (x, y) => i1 !== N_ && Math.hypot(x - e[0], y - e[1]) < rad(n) * 1.2;
    furEdge(g, ring, { color: shade(C.fur, 0.12), count: Math.round(150 * n / N_) + 10, len: 9, width: 1.4, alpha: 0.7, seed: s(60) + i0, inner: 0.35, skip: furOk });
    furEdge(g, ring, { color: tint(C.fur, 0.25), count: Math.round(60 * n / N_) + 4, len: 8, width: 1.6, alpha: 0.5, seed: s(62) + i0, inner: 0.4, skip: furOk });
  }
  function drawBody(g, R) {
    const ck = R.pb.curlK, belly = (x, y) => clamp(y / 60) * (1 - 0.5 * ck);
    const ring0 = unionRing(R.spheres), ring = fluff(ring0, (x, y) => 3 + 5 * belly(x, y) + 2 * clamp(-y / 60), s(70), { n: 80, lean: 0.55 });
    g.save(); g.translate(R.bodyC.x, R.bodyC.y);
    g.save(); path(g, ring); g.clip();
    g.save(); g.translate(-R.bodyC.x, -R.bodyC.y); fieldAt(g, R); g.restore();
    const sp = (x, y, z) => { const p = R.Mb([x, y]); const q = scr(toW([p[0], p[1] + R.raw.rdy, z], R.phiB), R.cB); return [q.x - R.bodyC.x, q.y - R.bodyC.y, q.d]; };
    // marmalade stripes: soft brush bands from the spine down the near flank (they turn with him)
    const sgn = R.cB >= 0 ? 1 : -1;
    for (let k = 0; k < 7; k++) {
      const x = lerp(-120, 50, k / 6), top = lerp(-236, -88 - 70, ck) + (ck ? 0 : Math.abs(x) * 0.08);
      const a = sp(x, lerp(-232, -172, ck), 0), b = sp(x - 6, lerp(-190, -130, ck), 44 * sgn), c = sp(x - 14, lerp(-150, -100, ck), 62 * sgn);
      penLine(g, [[a[0], a[1]], [b[0], b[1]], [c[0], c[1]]], { color: C.deep, w: 16, alpha: 0.5, weight: (u) => Math.sin(Math.PI * Math.min(1, u * 1.1)), seed: k }); void top;
    }
    // the white chest (a soft wash down the front of the chest; no blotches on the belly)
    const ch = sp(lerp(108, 96, ck), lerp(-170, -84, ck), 0), wk = lerp(0.5, 1, Math.abs(Math.sin(R.phiB)));
    g.save(); const gw = g.createRadialGradient(ch[0], ch[1], 4, ch[0], ch[1], 74 * wk + 30); gw.addColorStop(0, 'rgba(251,243,230,0.97)'); gw.addColorStop(0.55, 'rgba(251,243,230,0.9)'); gw.addColorStop(1, 'rgba(251,243,230,0)');
    g.fillStyle = gw; g.fillRect(ch[0] - 140, ch[1] - 140, 280, 280); g.restore();
    g.restore();
    g.save(); path(g, ring); g.clip();
    const gr = g.createLinearGradient(0, -90, 0, 90); gr.addColorStop(0, 'rgba(255,246,226,0.16)'); gr.addColorStop(0.55, 'rgba(58,42,30,0)'); gr.addColorStop(1, 'rgba(58,42,30,0.26)');
    g.fillStyle = gr; g.fillRect(-300, -300, 600, 600); g.restore();
    furEdge(g, ring, { color: shade(C.fur, 0.12), count: 200, len: 9, width: 1.5, alpha: 0.7, seed: s(14), inner: 0.35 });
    furEdge(g, ring, { color: tint(C.fur, 0.2), count: 90, len: 10, width: 1.8, alpha: 0.55, seed: s(16), inner: 0.5 });
    penLine(g, ring, { closed: true, color: INK, w: 2.2, alpha: 0.6, seed: s(15), weight: (u) => 0.3 + 0.75 * Math.max(0, Math.sin(u * TAU * 9 + 1.2)) });
    g.restore();
  }
  function drawRuff(g, R) { // a fluffy white ruff on the chest under the chin (a spring): fur, never a bib or a bag
    const sw = Math.abs(Math.sin(R.phiH)), rx = lerp(40, 60, sw), ry = lerp(46, 50, sw), c = R.ruff;
    const base = ellipse(0, 0, rx, ry, 60);
    const lean = clamp(R.head.lagX * 0.03, -0.4, 0.4);
    const Rf = fluff(base, (x, y) => 3 + 11 * clamp((y + ry * 0.2) / ry), s(80), { n: 26, lean: 0.25 + lean });
    g.save(); g.translate(c.x, c.y);
    g.save(); path(g, Rf); g.clip(); solid(g, C.white); g.translate(-c.x + R.bodyC.x, -c.y + R.bodyC.y); drawSprite(g, wfield); g.restore();
    g.save(); path(g, Rf); g.clip(); const gr = g.createRadialGradient(0, -ry * 0.3, 4, 0, 0, ry * 1.2); gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(120,90,60,0.12)'); g.fillStyle = gr; g.fillRect(-rx * 2, -ry * 2, rx * 4, ry * 4); g.restore();
    furEdge(g, Rf, { color: '#fffaf2', count: 60, len: 13, width: 2, alpha: 0.85, seed: s(81), inner: 0.4 });
    furEdge(g, Rf, { color: shade(C.white, 0.25), count: 40, len: 10, width: 1.1, alpha: 0.55, seed: s(82), inner: 0.4, skip: (x, y) => y < -ry * 0.2 });
    g.restore();
  }

  // ---- THE HEAD: one form (the union of the model's spheres incl. the jaw), one fill, one line; fluffy cheek tufts
  function drawHead(g, R) {
    const h = R.head, P = h.P, phi = R.phiH, pitch = h.pitch, c = Math.cos(phi), sn = Math.sin(phi), sg = c < 0 ? -1 : 1, as = Math.abs(sn);
    const hp = (p) => headProj(p, pitch, phi);
    g.save(); g.translate(h.S.x, h.S.y); g.rotate(P.roll || 0); g.scale(HS, HS);
    // the jaw: the mouth opens by swinging the lower jaw and chin down (part of the one form)
    const open = clamp(Math.max(P.mouth, P.yawn)), ja = P.yawn * 0.95 + (1 - P.yawn) * 0.5 * P.mouth;
    const jr = (p) => { const r2 = rot([p[0] - JAW_HINGE[0], p[1] - JAW_HINGE[1]], ja); return [JAW_HINGE[0] + r2[0], JAW_HINGE[1] + r2[1]]; };
    const SPH = HEAD_BASE.concat(JAW_S.map(([x, y, z, r]) => { const q = jr([x, y]); return [q[0], q[1], z, r]; }));
    const sph = SPH.map(([x, y, z, r]) => { const q = hp([x, y, z]); return [q.x, q.y, r]; });
    const ring0 = unionRing(sph);
    // cheek tufts: big soft locks where the cheeks are, combed back; they swing on the spring
    const chk = [-1, 1].map((zs) => { const q = hp([2, 40, zs * 42]); return [q.x, q.y]; });
    const lean = clamp(-h.lagX * 0.02 + h.lagY * 0.01, -0.35, 0.35);
    const ring = fluff(ring0, (x, y) => { let m = 0; for (const q of chk) m = Math.max(m, Math.exp(-((x - q[0] * 1.1) ** 2 + (y - q[1] * 1.05) ** 2) / (30 * 30))); return 2.5 + 13 * m + 3 * clamp(-y / CR); }, s(77), { n: 46, lean: 0.5, leanFn: () => lean });
    // ears: behind the one head form (their bases are hidden by it)
    // EARS: both always drawn, behind the one head form (only their upper parts show). In side views the far ear peeks
    // just beyond the near one, so the two read as a pair; it is never thinner than a proper small triangle:
    // its projected width is held to >= 58% of the wider ear's by blending toward a symmetric triangle on the same axis
    // (continuous through edge-on: no popping, no fading, no stick)
    const earQ = (zs) => {
      const near = zs * sg > 0, up = P.earUp, tw = P.earTw[near ? 0 : 1], bk = clamp(P.earsBack - 0.4 * up), lagx = clamp(-h.lagX * 0.25, -10, 10), lagy = clamp(-h.lagY * 0.2, -8, 8);
      const fwd = near ? 0 : 14 * Math.abs(c);
      const zz = (p) => [p[0] + fwd, p[1] + (near ? 0 : 2 * Math.abs(c)), p[2] * zs];
      const f = zz(EAR.f), b = zz(EAR.b);
      let tip = v3.lerp(zz(EAR.tip), zz(EAR.tipBack), bk); tip = v3.add(tip, [lagx + tw * 10 + up * 6, lagy - up * 4 + Math.abs(tw) * 3, zs * tw * 8]);
      const Q = [f, v3.lerp(f, tip, 0.55), tip, v3.lerp(b, tip, 0.55), b].map((p) => hp(p)).map((q) => [q.x, q.y]);
      const M = [(Q[0][0] + Q[4][0]) / 2, (Q[0][1] + Q[4][1]) / 2], ax = [Q[2][0] - M[0], Q[2][1] - M[1]], al = Math.hypot(ax[0], ax[1]) || 1, A = [ax[0] / al, ax[1] / al], N = [-A[1], A[0]];
      const S = Q.map((q) => (q[0] - M[0]) * A[0] + (q[1] - M[1]) * A[1]), Pp = Q.map((q) => (q[0] - M[0]) * N[0] + (q[1] - M[1]) * N[1]);
      let area = 0; for (let i = 0; i < 5; i++) { const a = Q[i], q = Q[(i + 1) % 5]; area += a[0] * q[1] - q[0] * a[1]; }
      return { zs, near, Q, M, A, N, S, Pp, W: Math.max(...Pp) - Math.min(...Pp), area };
    };
    const EQ = [earQ(-1), earQ(1)], Wref = Math.max(EQ[0].W, EQ[1].W), Aref = Math.max(Math.abs(EQ[0].area), Math.abs(EQ[1].area)) || 1;
    { // never let the far ear hide behind the near one: its tip is kept at least ~0.9 ear-widths to the FACE side of the near
      // ear's tip (where a turning head naturally shows it, from 3/4 to front), so in profile it peeks just beyond the near
      // ear and never has to cross it (no crossing = no moment where it vanishes, at any yaw, pitch or roll)
      const nE = EQ.find((E) => E.near), fE = EQ.find((E) => !E.near);
      if (nE && fE) { // 'forward' = the head's own nose axis on screen (it pitches with the head); in a front view it shrinks to
        // nothing, and so does the correction (the ears are well apart there anyway)
        const o0 = hp([0, 0, 0]), o1 = hp([40, 0, 0]), ou = hp([0, -40, 0]), fb = [o1.x - o0.x, o1.y - o0.y], fl = Math.hypot(fb[0], fb[1]) || 1e-6, F = [fb[0] / fl, fb[1] / fl], wt = clamp((fl - 8) / 22);
        const d = [fE.Q[2][0] - nE.Q[2][0], fE.Q[2][1] - nE.Q[2][1]], need = 0.9 * Wref, ahead = d[0] * F[0] + d[1] * F[1];
        const ul = Math.hypot(ou.x - o0.x, ou.y - o0.y) || 1, A = [(ou.x - o0.x) / ul, (ou.y - o0.y) / ul], push = Math.max(0, need - ahead) * wt, sink = Math.max(0, -(d[0] * A[0] + d[1] * A[1]) - 0.12 * Wref) * wt; // and never sunk below the near tip
        const mv = [F[0] * push + A[0] * sink, F[1] * push + A[1] * sink];
        if (push || sink) { fE.Q = fE.Q.map(([x, y]) => [x + mv[0], y + mv[1]]); fE.M = [fE.M[0] + mv[0], fE.M[1] + mv[1]]; } } }
    const earDraw = (E) => {
      const minW = 0.58 * Wref, m = 1 - clamp(E.W / Math.max(1e-6, minW)), hh = minW / 2, sgm = E.Pp[0] - E.Pp[4] >= 0 ? 1 : -1;
      const canon = [hh, 0.5 * hh, 0, -0.5 * hh, -hh].map((v) => v * sgm);
      const Q = E.Q.map((q, i) => { const pp = lerp(E.Pp[i], canon[i], m); return [E.M[0] + E.A[0] * E.S[i] + E.N[0] * pp, E.M[1] + E.A[1] * E.S[i] + E.N[1] * pp]; });
      const shape = smooth([Q[0], [Q[1][0] + (Q[1][0] - Q[3][0]) * 0.08, Q[1][1]], Q[2], [Q[3][0] - (Q[1][0] - Q[3][0]) * 0.08, Q[3][1]], Q[4], [(Q[0][0] + Q[4][0]) / 2, (Q[0][1] + Q[4][1]) / 2 + 10]], true, 5);
      penLine(g, shape, { closed: true, color: INK, w: 3.2, alpha: 0.78, seed: s(31) + E.zs });
      g.save(); path(g, shape); g.clip(); g.fillStyle = C.fur; g.fill(); drawSprite(g, hfield);
      // the pink inside shows when the ear's front faces us; it SHRINKS to nothing as the ear turns edge-on (no crossfade)
      const front = E.area * sg * E.zs < 0, ki = clamp(Math.abs(E.area) / (0.55 * Aref));
      if (front && ki > 0.02) { const mm = [(Q[0][0] + Q[4][0]) / 2, (Q[0][1] + Q[4][1]) / 2 + 6], k = 0.66 * ki, IN = shape.map(([x, y]) => [mm[0] + (x - mm[0]) * k, mm[1] + (y - mm[1]) * k + 4]);
        g.fillStyle = C.earIn; path(g, IN); g.fill(); pool(g, mm[0], mm[1] - 6, 18 * ki, 14 * ki, '#c98078', 0.4);
        g.strokeStyle = rgba(C.white, 0.95); g.lineWidth = 2.2; g.lineCap = 'round';
        for (let i = -1; i <= 1; i++) { const a = [mm[0] + i * 6 * ki, mm[1] + 4], e = [lerp(mm[0], Q[2][0], 0.55 * ki) + i * 5 * ki, lerp(mm[1], Q[2][1], 0.55 * ki)]; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + e[0]) / 2 + i * 4 * ki, (a[1] + e[1]) / 2, e[0], e[1]); g.stroke(); } }
      g.restore();
    };
    const ed = (zs) => hp([EAR.f[0], EAR.f[1], EAR.f[2] * zs]).d;
    EQ.slice().sort((a, b) => ed(a.zs) - ed(b.zs)).forEach(earDraw);
    // the one fill
    g.save(); path(g, ring); g.clip();
    solid(g, C.fur); drawSprite(g, hfield);
    // the tabby M on the brow and stripes over the crown, cheek stripes (all points on the model)
    const brow = (x, y, z) => hp([x, y, z]);
    for (let k = -2; k <= 2; k++) { const a = brow(30, -44, k * 9), b = brow(46, -26, k * 7), cc = brow(52, -16, k * 5); if (b.d > -20 || as < 0.3) penLine(g, [[a.x, a.y], [b.x, b.y], [cc.x, cc.y]], { color: C.deep, w: 6, alpha: 0.55, weight: (u) => Math.sin(Math.PI * u), seed: k + 3 }); }
    for (let k = 0; k < 3; k++) { const a = brow(-6 - k * 14, -60, 0), b = brow(-14 - k * 14, -38, 30), cc = brow(-14 - k * 14, -38, -30); penLine(g, [[b.x, b.y], [a.x, a.y], [cc.x, cc.y]], { color: C.deep, w: 9, alpha: 0.45, weight: (u) => Math.sin(Math.PI * u), seed: k + 9 }); }
    for (const zs of [-1, 1]) for (let k = 0; k < 2; k++) { const a = brow(16 - k * 6, 8 + k * 14, zs * 52), b = brow(-8 - k * 6, 4 + k * 14, zs * 56); if (a.d > -10) penLine(g, [[a.x, a.y], [b.x, b.y]], { color: C.deep, w: 6, alpha: 0.5, weight: (u) => Math.sin(Math.PI * u), seed: k + 5 * zs }); }
    // the WHITE MUZZLE and chin: a soft-edged wash (no edge), which turns with the head
    const wm = (p, rx, ry, a = 0.97) => { const q = hp(p); const gr = g.createRadialGradient(q.x, q.y, 2, q.x, q.y, Math.max(rx, ry)); gr.addColorStop(0, `rgba(251,243,230,${a})`); gr.addColorStop(0.6, `rgba(251,243,230,${a * 0.95})`); gr.addColorStop(1, 'rgba(251,243,230,0)');
      g.save(); g.translate(q.x, q.y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-q.x, -q.y); g.fillStyle = gr; g.fillRect(q.x - 200, q.y - 200, 400, 400); g.restore(); };
    wm([60, 27, 0], lerp(32, 46, as), 30); const ch = jr([46, 44]); wm([ch[0], ch[1], 0], lerp(28, 34, as), 26);
    wm([52, 6, 0], lerp(14, 20, as), 16, 0.6);
    const gr = g.createLinearGradient(0, -CR, 0, CR + 10); gr.addColorStop(0, 'rgba(255,246,226,0.14)'); gr.addColorStop(0.6, 'rgba(58,42,30,0)'); gr.addColorStop(1, 'rgba(58,42,30,0.16)');
    g.fillStyle = gr; g.fillRect(-200, -200, 400, 400);
    const bk = hp([-40, 10, 0]); pool(g, bk.x, bk.y, 40, 50, shade(C.fur, 0.2), 0.2 * (1 - as));
    g.restore();
    furEdge(g, ring, { color: shade(C.fur, 0.12), count: 110, len: 11, width: 1.5, alpha: 0.75, seed: s(24), inner: 0.35 });
    furEdge(g, ring, { color: tint(C.fur, 0.25), count: 40, len: 10, width: 1.8, alpha: 0.6, seed: s(26), inner: 0.4 });
    penLine(g, ring, { closed: true, color: INK, w: 2.2, alpha: 0.7, seed: s(25), weight: (u) => 0.3 + 0.75 * Math.max(0, Math.sin(u * TAU * 6 + 0.6)) });
    // cheeks blush, eyes
    for (const zs of [-1, 1]) { const q = hp([40, 18, zs * 40]); if (q.d > -6) pool(g, q.x, q.y, 12, 7, C.blush, 0.38 * clamp((q.d + 6) / 14)); }
    const R0 = 10.5 * (1 + 0.16 * clamp(P.big));
    const eyeAt = (zs) => {
      const q = hp([EYE[0], EYE[1], zs * EYE[2]]);
      if (q.d < -R0 * 1.2) return;
      const nearEye = zs * sg > 0, w = clamp(0.45 + 0.55 * Math.min(1, (q.d + 30) / 60), 0.35, 1);
      let eo = clamp(P.eye * (1 + 0.1 * P.big), 0, 1.1); if (nearEye && P.eyeN > 0) eo = Math.max(eo, P.eyeN);
      const lid = nearEye && P.eyeN > 0 ? 1 : clamp(P.lid);
      g.save(); if (q.d < R0 * 2.5) { path(g, ring); g.clip(); }
      g.translate(q.x, q.y); g.scale(w, 1); g.lineCap = 'round';
      if (P.squeeze > 0.35) { // screwed shut (the yawn): a tight crease bowing up, a crinkle under it
        const k = P.squeeze; g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(-R0 * 1.15, 2); g.quadraticCurveTo(0, -R0 * 0.9 * k, R0 * 1.15, 2); g.stroke();
        g.lineWidth = 1.5; g.strokeStyle = rgba(INK, 0.5); g.beginPath(); g.moveTo(-R0 * 0.7, 6); g.quadraticCurveTo(0, 1, R0 * 0.7, 6); g.stroke();
      } else if (eo < 0.14) { // asleep / blink: a soft closed curve
        g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-R0 * 1.1, -1); g.quadraticCurveTo(0, R0 * 0.75, R0 * 1.1, -1); g.stroke();
      } else if (P.happy > 0.5) { buttonEye(g, 0, 0, 1, { R: R0, happy: true });
      } else { // the sleepy eyes the owner liked: a soft lid that ARCHES (content), the eye a gentle crescent
        const ry = R0 * 0.95, cover = clamp(Math.max(lid * 0.82, 1 - eo / 0.9));
        const edge = (xx) => -ry + 2 * ry * cover * (0.6 + 0.35 * (xx / R0) ** 2);
        buttonEye(g, 0, 0, 1, { R: R0 });
        if (cover > 0.02) {
          g.save(); g.beginPath(); g.ellipse(0, 0, R0 + 2, ry + 2.5, 0, 0, 7); g.clip();
          g.beginPath(); g.moveTo(-R0 - 4, -ry - 6); for (let i = 0; i <= 12; i++) { const xx = -R0 - 3 + (2 * R0 + 6) * i / 12; g.lineTo(xx, edge(xx)); } g.lineTo(R0 + 4, -ry - 6); g.closePath();
          g.fillStyle = mix(C.fur, C.white, 0.3); g.fill(); g.restore();
          g.strokeStyle = rgba('#6a3a22', 0.55); g.lineWidth = 1.5; g.beginPath();
          for (let i = 0; i <= 12; i++) { const xx = -R0 - 1 + (2 * R0 + 2) * i / 12; i ? g.lineTo(xx, edge(xx)) : g.moveTo(xx, edge(xx)); } g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(-R0 * 0.32, Math.max(edge(-R0 * 0.32) + 2.6, ry * 0.05), 2.2, 0, 7); g.fill();
        }
      }
      g.restore();
    };
    eyeAt(-sg); eyeAt(sg);
    // the mouth: one piece. Closed: a small 'w' smile. Open: a round mouth; the YAWN: a TALL oval, tongue curled up.
    const nq = hp(NOSE), U = LIPU, L = jr(LIPL);
    if (open > 0.03) {
      const vy = Math.max(4, (L[1] - U[1]) / 2 + 4 + 8 * P.yawn), cx = (U[0] + L[0]) / 2 - 3, cy = (U[1] + L[1]) / 2, wz = 11 + 7 * open + 3 * P.yawn, dx = 8 + 9 * open;
      const ring3 = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; ring3.push(hp([cx + dx * Math.cos(a) * 0.5 - dx * 0.25 * (1 - Math.cos(a)) * 0, cy + vy * Math.sin(a), wz * Math.cos(a)])); }
      // a front ellipse (z) and a side ellipse (x) blended by the yaw, so it is a tall oval from every side
      const M = ring3.map((q, i) => { const a = i / 28 * TAU, qs = hp([cx + dx * Math.cos(a), cy + vy * Math.sin(a), 0]); return [lerp(qs.x, q.x, as), lerp(qs.y, q.y, as)]; });
      const MS = smooth(M, true, 3);
      g.save(); path(g, MS); g.fillStyle = '#7a2a34'; g.fill(); g.clip();
      const mc = hp([cx, cy, 0]); const grd = g.createRadialGradient(mc.x, mc.y - vy * 0.3, 2, mc.x, mc.y, vy * 1.3); grd.addColorStop(0, '#4a141e'); grd.addColorStop(1, '#9a3a42'); g.fillStyle = grd; g.fillRect(mc.x - 80, mc.y - 80, 160, 160);
      // the tongue: a pink scoop in the bottom of the mouth, its tip curled UP (yawn) / a tongue lolling for the smack
      const tq = hp([cx + 2, cy + vy * 0.55, 0]), tw = lerp(dx * 0.6, wz * 0.9, as), th = vy * 0.6, cu = P.yawn;
      g.fillStyle = '#ec8c98'; g.beginPath(); g.moveTo(tq.x - tw, tq.y + th); g.quadraticCurveTo(tq.x - tw, tq.y - th * 0.2, tq.x - tw * 0.4, tq.y - th * 0.1); g.quadraticCurveTo(tq.x, tq.y - th * (0.2 + 0.5 * cu), tq.x + tw * 0.4, tq.y - th * 0.1);
      g.quadraticCurveTo(tq.x + tw, tq.y - th * 0.2, tq.x + tw, tq.y + th); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,214,222,0.85)'; g.beginPath(); g.ellipse(tq.x, tq.y - th * (0.1 + 0.4 * cu) + 3, tw * 0.45, 2.5 + 2 * cu, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba('#b04a5a', 0.7); g.lineWidth = 1.3; g.beginPath(); g.moveTo(tq.x, tq.y - th * (0.1 + 0.3 * cu) + 5); g.lineTo(tq.x, tq.y + th * 0.6); g.stroke();
      g.restore();
      if (P.yawn > 0.3) { g.fillStyle = '#fffaf0'; for (const zs of as > 0.4 ? [-1, 1] : [1]) { const fq = hp([cx + dx * 0.35, cy - vy * 0.72, zs * wz * 0.62]); g.beginPath(); g.moveTo(fq.x - 2.5, fq.y - 2); g.lineTo(fq.x + 2.5, fq.y - 2); g.lineTo(fq.x, fq.y + 4.5); g.closePath(); g.fill(); } }
      penLine(g, MS, { closed: true, color: INK, w: 2, alpha: 0.75, seed: s(41) });
    }
    // whisker pads (white puffs with whisker dots) over the top of the mouth, the nose on top of them
    for (const zs of [-1, 1]) { const q = hp([PAD[0], PAD[1], zs * PAD[2]]); if (q.d < -8) continue; g.fillStyle = rgba(INK, 0.45); for (let k = 0; k < 3; k++) { const d = hp([PAD[0] - 2 + k * 3, PAD[1] - 2 + (k % 2) * 4, zs * (PAD[2] + 4 + k * 2)]); g.beginPath(); g.arc(d.x, d.y, 1.1, 0, TAU); g.fill(); } }
    if (open <= 0.03) { // closed: a small contented 'w'
      const m0 = hp([69, 35, 0]), mL = hp([65, 37, 12]), mR = hp([65, 37, -12]), cL = hp([59, 33, 18]), cR = hp([59, 33, -18]), up = 3 * P.smile;
      penLine(g, [[nq.x, nq.y + 6], [m0.x, m0.y - 3]], { color: INK, w: 1.3, alpha: 0.55 });
      penLine(g, [[cL.x, cL.y - up], [mL.x, mL.y + 2], [m0.x, m0.y - 2]], { color: INK, w: 1.6, alpha: 0.7 });
      penLine(g, [[m0.x, m0.y - 2], [mR.x, mR.y + 2], [cR.x, cR.y - up]], { color: INK, w: 1.6, alpha: 0.7 });
    }
    // the small pink nose
    const nk = 0.6 + 0.4 * as; g.save(); g.translate(nq.x, nq.y); g.scale(nk, 1);
    g.fillStyle = C.nose; g.beginPath(); g.moveTo(-9, -4); g.quadraticCurveTo(0, -8, 9, -4); g.quadraticCurveTo(4, 5, 0, 6); g.quadraticCurveTo(-4, 5, -9, -4); g.fill();
    g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 1.1; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-2, -4, 3, 1.4, -0.2, 0, TAU); g.fill(); g.restore();
    // whiskers: out to the sides; swept FORWARD in the yawn
    for (const zs of [-1, 1]) { const q0 = hp([PAD[0], PAD[1], zs * (PAD[2] + 2)]); if (q0.d < -12) continue;
      for (let k = 0; k < 3; k++) { const dz = 1 - 0.55 * P.whisk, dxw = 0.25 + 0.9 * P.whisk, dy = 0.12 + k * 0.14 - 0.35 * P.whisk;
        const e = hp([PAD[0] + 60 * dxw, PAD[1] + 60 * dy, zs * (PAD[2] + 62 * dz)]), m = hp([PAD[0] + 30 * dxw, PAD[1] + 30 * dy - 3, zs * (PAD[2] + 32 * dz)]);
        penLine(g, [[q0.x, q0.y + k * 2], [m.x, m.y + k * 2], [e.x, e.y + k * 2]], { color: INK, w: 1.1, alpha: 0.5, weight: (u) => 1 - u * 0.8 }); } }
    // the snore puff: a little round puff at the nose that grows and shrinks (opaque, it never fades)
    if (P.puff > 0.03) { const q = hp([NOSE[0] + 14, NOSE[1] + 8, 0]), r = 20 * P.puff; g.fillStyle = '#fbf6ee'; g.beginPath(); g.arc(q.x + sg * r, q.y, r, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1.2; g.stroke(); }
    g.restore();
  }
  function drawZs(g, R) { // little 'z's drifting up from the sleeping head (they grow, drift and shrink away: no fading)
    const zz = R.ph.zz; if (zz <= 0.02) return;
    const t = R.ph.tt || 0, h = R.head.S;
    g.save(); g.fillStyle = rgba(INK, 0.7); g.font = 'italic 64px Fell, serif'; g.textAlign = 'center';
    for (let k = 0; k < 3; k++) { const u = fr(t * 0.32 + k / 3), sz = zz * Math.sin(Math.PI * u) * (0.7 + 0.5 * u); if (sz < 0.05) continue;
      g.save(); g.translate(h.x + 40 + u * 70 + 10 * Math.sin(u * 6 + k), h.y - 70 - u * 110); g.scale(-sz, sz); g.fillText('z', 0, 0); g.restore(); }
    g.restore();
  }

  // where the tail comes out from behind the body: the first point (fractional, so it slides smoothly) that is down on the
  // cushion and OUTSIDE the body's own fluffy silhouette. From there on it is painted again in front: for the first tail-
  // width only where it is outside the silhouette (so it is seen to come from behind his haunch at the body's own furry
  // outline: no straight cut), and beyond that wholly (lying across his front). Clips are chains of discs (round).
  function bodyFluffRing(R) { const ck = R.pb.curlK, belly = (x, y) => clamp(y / 60) * (1 - 0.5 * ck);
    return fluff(unionRing(R.spheres), (x, y) => 3 + 5 * belly(x, y) + 2 * clamp(-y / 60), s(70), { n: 80, lean: 0.55 }); }
  const FAR_D = 30;   // (tail behind his far side, swinging round, stays hidden behind him)
  function tailFrontRegion(R) {
    const T = R.tail, n = T.length - 1, body = bodyFluffRing(R).map(([x, y]) => [x + R.bodyC.x, y + R.bodyC.y]);
    const inside = (x, y) => { let c = false; for (let i = 0, j = body.length - 1; i < body.length; j = i++) { const a = body[i], b = body[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const dist = (x, y) => { let m = 1e9; for (const q of body) m = Math.min(m, Math.hypot(q[0] - x, q[1] - y)); return inside(x, y) ? -m : m; };
    const ht = (i) => T.floor - T.P3[i][1], score = (i) => Math.min((60 - ht(i)) / 60, Math.max((dist(T[i].x, T[i].y) + 0.8 * tailRad(i / n)) / 20, (T[i].d - R.bodyC.d - 95) / 20), (T[i].d - R.bodyC.d + FAR_D) / 20);   // its lower part shows below the outline (or, seen from the front, it is nearer than his chest)
    let prev = score(0), i0 = -1, u = 0;
    if (prev > 0) { i0 = 0; } else for (let i = 1; i <= n; i++) { const c = score(i); if (c > 0) { i0 = i; u = prev / (prev - c); break; } prev = c; }
    if (i0 < 0) return null;
    let i1 = n; for (let i = i0 + 1; i <= n; i++) if (ht(i) > 110) { i1 = i - 1; break; }
    const f0 = Math.max(0, (i0 - 1 + u) / n), at = (f) => { const x = f * n, i = Math.min(n - 1, Math.floor(x)), k = x - i; return [lerp(T[i].x, T[i + 1].x, k), lerp(T[i].y, T[i + 1].y, k)]; };
    // the first tail-width of chain (by screen length) after the crossing
    let L = 0, fK = f0, pr = at(f0); const W0 = 2 * tailRad(f0);
    for (let f = f0; f <= i1 / n; f += 0.005) { const q = at(f); L += Math.hypot(q[0] - pr[0], q[1] - pr[1]); pr = q; fK = f; if (L >= W0) break; }
    const discs = (fa, fb) => { const o = []; for (let f = fa; f <= fb + 1e-6; f += 0.006) o.push([...at(Math.min(1, f)), tailRad(f) + 16]); return o; };
    const near = discs(Math.max(0, f0 - 0.05), fK), far = fK < i1 / n ? discs(fK, i1 / n) : [];
    if (i1 === n) far.push([T[n].x, T[n].y, tailRad(1) + 22]);
    return { near, far, body };
  }

  function paint(g, R) {
    g.save(); g.scale(-1, 1);
    const legs = Object.values(R.legs), far = legs.filter((l) => l.d < 0).sort((a, b) => a.d - b.d), near = legs.filter((l) => l.d >= 0).sort((a, b) => a.d - b.d);
    // the tail is always painted BEHIND the body first (it hangs from the far side of the hip); only the part that has come
    // down to the ground and out from behind the body (and from there on, round the front) is painted again in front
    const front = tailFrontRegion(R);
    drawTail(g, R);
    for (const L of far) drawLeg(g, R, L, true);
    drawBody(g, R);
    for (const L of near) drawLeg(g, R, L, false);
    if (front) { const discs = (D) => { g.beginPath(); for (const [x, y, r] of D) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
      g.save(); discs(front.near); g.clip(); path(g, front.body); g.rect(-3000, -3000, 6000, 6000); g.clip('evenodd'); drawTail(g, R); g.restore();
      if (front.far.length) { g.save(); discs(front.far); g.clip(); drawTail(g, R); g.restore(); } }
    drawRuff(g, R);
    drawHead(g, R);
    drawZs(g, R);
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
  const H_ = api((R, o) => toCaller([R.head.S.x, R.head.S.y], o)), N_ = api((R, o) => toCaller(headPt(R, NOSE), o)), M_ = api((R, o) => toCaller(headPt(R, [69, 35, 0]), o)), PW = api(pawsOf), TL = api((R, o) => { const q = R.tail[R.tail.length - 1]; return toCaller([q.x, q.y], o); });
  return {
    STRIDE, HOP,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R); },
    paws: PW.one, pawsAt: PW.at, head: H_.one, headAt: H_.at, nose: N_.one, noseAt: N_.at, mouth: M_.one, mouthAt: M_.at, tailTip: TL.one, tailTipAt: TL.at,
    shadow(g, st = {}, height = 0) {
      // on the ground under him; during hopUp it slides to the cushion and shrinks away (the cushion has its own shadow)
      const p = solve(st, 0), tw = Math.abs(Math.cos(Math.PI * clamp(st.turn || 0))), k = 1 - clamp(p.hopX / HOP.d), x = -p.hopX;
      if (k <= 0.01) return;
      g.save(); g.translate(x, height); g.globalAlpha *= 0.6 * k; pool(g, -10, 4, lerp(120, 230, tw) * (0.5 + 0.5 * k), 20 * (0.5 + 0.5 * k), '#2a1e12', 0.45); g.restore();
    },
  };
}
