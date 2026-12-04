// lion3: the kind, cosy lion of "The Lion and the Mouse" (makeLion's approved LOOK: honey coat, a big soft russet mane
// of round locks in three rings (deep behind, warm in the middle, a light ruff under the chin), round ears with pink
// insides, golden button eyes, a broad pink-brown nose, a cream two-lobed muzzle with freckles, rosy cheeks, the little
// 'w' smile) rebuilt as a RIG to the "3" standard (cow.js / cat3.js architecture):
//
//  - ONE continuous anatomical outline: withers, a level back, the rump, the back of the thigh (turning with the near
//    femur), the stifle, a tucked flank, the belly, a deep chest, then up the throat into the mane and back down the
//    crest to the withers. The near forearm and gaskin are inked together with it (union ink), so the legs grow out of
//    the silhouette; the far legs are drawn behind in shadow.
//  - Big-cat legs, solved every frame: FORE shoulder -> elbow (points BACK) -> wrist -> short pastern -> paw (digitigrade:
//    he walks on his toes); HIND hip -> stifle (points FORWARD) -> HOCK (points BACK) -> a long foot -> paw.
//  - The head is one 3/4 view on a sphere (cat3): eyes, nose, muzzle, mouth, ears and whiskers are points on it seen at
//    one yaw, so the face never mixes views. The mane is a ring of painted locks rooted on that sphere round the face,
//    seen at the same yaw; each lock trails the head through its own slower spring (follow-through) and ruffles.
//  - The tail is a bending chain (segments see the pose at increasing delays) ending in a dark tuft.
//
// FACING: drawn facing LEFT, paws on the ground at y = 0. Standing: withers 330 units up, the top of the mane ~560, nose
// to rump ~520. Mirror with scale(-1, 1). Walking moves the root LEFT. Scale guide: draw mouse3 at ~0.5 x the lion's
// scale (as in the old film: the mouse is about a fifth of his height).
//
//   const lion = makeLionRig(res, seed)
//   lion.draw(g, st) / lion.drawAt(g, poseFn, t, { since, layer })  follow-through (head, body, ears, mane, tail);
//        planted paws never lag. layer: 'back' = everything except the near forearm + paw and the blanket tufts,
//        'front' = only those (draw a mouse in between: under his paw, or snuggled in his mane). Default: both.
//   lion.STRIDE                       walk = distance / STRIDE; move the root left by that distance (paws stay put)
//   lion.pawsAt(poseFn, t, o)         -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted}
//   lion.pawPadAt(poseFn, t, o)       -> {x, y} the underside of the near front paw (where it touches what it rests on)
//   lion.pawRest(st)                  -> {x} the near front paw's resting x when lying (local, caller space)
//   lion.maneNestAt(poseFn, t, o)     -> {x, y} where a tiny mouse (at 0.5 x his scale) fits in his shoulder mane behind the cheek: her feet there,
//                                     facing right on the page (toward his back) so the blanket tufts cover her back half
//   lion.headAt / mouthAt / noseAt / eyeAt(poseFn, t, o) -> {x, y}
//   lion.outlineAt(poseFn, t, o)      -> (arrays of [x, y]) { body: [[x, y]...] (closed outline), mane: [...] (hull of the mane),
//                                         all: [...] (hull of both), top: [[x, y]...] (back line, head to tail root) }
//                                         for draping a net over him
//        o = { x, y, scale, face }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//   lion.shadow(g, st)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t, life (idle: breathing, blinks, glances, ear twitches, tail sway and twitches; ears and tail twitch asleep too)
//   eye 0..1 (default 0.9), eyeN / eyeF 0..1 (each eye separately: near / far; "opened one big golden eye")
//   happy 0..1 (smiling closed eyes), eyeBig 0..1, browUp 0..1, sad 0..1 (worried brows), mouth 0..1 (talk: one-piece
//   mouth), smile -0.3..1 (default 0.6), headTilt rad (+ nose up), headTurn -1..1, headX / headY, earsBack 0..1
//   tailLift rad, tailCurl -1..1, maneFluff 0..1
//   expressions (weights): surprise, worry, grateful, sleepy, chuckle (shoulders shake), roar (gentle: head up, mouth
//                open, mane ruffling, eyes softly shut), nuzzle (head down and forward, rubbing softly), tired
//   yawn 0..1 (phase), shake 0..1 (phase: shaking out the mane, ~1.6 s)
//   walk (cycles) + walkAmt 0..1   four-beat walk (near hind, near fore, far hind, far fore); prowl 0..1 (low, soft,
//                  padding: use with walk)
//   sit 0..1       haunches down, front legs straight, tail round
//   lie 0..1       lie down (sphinx): the hind end goes down first, then the front (getting up: front first)
//   sleep 0..1     (with lie) head down on the paws, eyes shut, tail round, slow deep breaths
//   pawLift 0..1, pawReach (units forward), pawY (units: the paw's resting height, e.g. on top of a mouse)
//                  the near front paw (lying): lift it, move it, place it; pawPadAt gives where its pad is
//   struggle 0..1  caught in a net: pushing, pulling, rolling a little, paws scrabbling, head tossing
//   blanket 0..1   a few mane tufts fall over the nest (layer 'front'): the mouse tucked in, her face showing
import { wash, pool, ellipse, smooth, bbox, sprite, drawSprite, shadeEdge, glaze, furEdge, rgba, shade, tint, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, rng, tuft } from '../watercolor.js';
import { PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, ik2, taper, rot, on } from './rig3.js';

const BODYC = '#d9a95c', DARKC = '#a8692f', LIGHTC = '#f0cf8e', CREAM = '#f4e3c3', PAWC = '#efd6a6';
const MANE = '#bd5f2f', MANE_D = '#94431f', MANE_L = '#de8c47', MANE_G = '#f0b26a', MANE_X = '#a64e26', MANE_M = '#c76a35';
const PINK = '#de8f86', NOSEC = '#a65a4c', SHADOW = '#7a4524';
export const LION3_COLORS = { body: BODYC, dark: DARKC, light: LIGHTC, cream: CREAM, paw: PAWC, mane: MANE, maneDeep: MANE_D, maneLight: MANE_L, shadow: SHADOW };

// ---------------------------------------------------------------- body landmarks (standing, internal: facing RIGHT)
const W0 = [140, -330];
const TOP = [[104, -326], [56, -316], [4, -312], [-50, -314], [-100, -320], [-142, -324], [-180, -318], [-206, -302], [-220, -278]];
const THIGH = [[-226, -248, 0.2], [-222, -216, 0.5], [-210, -190, 0.8], [-194, -172, 1], [-174, -162, 1]];
const UNDER = [[-112, -176, 0.2], [-70, -170, 0.8], [-20, -164, 1], [40, -166, 1], [96, -178, 0.5], [140, -190, 0], [178, -206, 0], [206, -236, 0]];
const SJ = [160, -246], HJ = [-150, -262], BC = [0, -250];
const TAIL_ROOT = [-212, -296], TAIL_N = 16, TAIL_L = 300;
const H0 = [268, -392];
const LEGS = [['hindFar', [HJ[0] + 12, HJ[1] - 4], -136, true, false, 0.5], ['foreFar', [SJ[0] + 10, SJ[1] - 4], 172, false, false, 0.75],
  ['hindNear', HJ, -150, true, true, 0], ['foreNear', SJ, 152, false, true, 0.25]];
const FORE = { up: 96, lo: 112, can: 34 }, HIND = { up: 112, lo: 106, foot: 84 }, BALL = 16;
export const STRIDE = 190;
const LIFT = 26;
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
function walkPaw(q) { q = fr(q + 0.02) - 0.02; if (q < 0.76) return [-STRIDE * (q - 0.37), 0, 0]; const u = (q - 0.76) / 0.24, s = Math.sin(Math.PI * u); return [-STRIDE * 0.39 + STRIDE * 0.78 * easeInOut(u), LIFT * s ** 0.8, s]; }
// the near front paw's resting place lying down (internal x)
const LIE_FORE = 300, LIE_HIND = -112;

// ---------------------------------------------------------------- head: one 3/4 view on a sphere (cat3)
const HR = 88, HSX = 1.08, YAW0 = 0.42;
function hp(a, e, r, yaw) { const az = yaw + a; return { x: HSX * HR * r * Math.sin(az) * Math.cos(e), y: HR * r * Math.sin(e), z: HR * r * Math.cos(az) * Math.cos(e) }; }
const HEAD = (() => { const pts = []; for (let i = 0; i < 40; i++) { const t = i / 40 * TAU, c = Math.cos(t), sn = Math.sin(t);
  const jowl = sn > 0 ? 0.08 * Math.abs(c) * sn : 0; // a broad, soft jowl low on each side
  pts.push([c * HR * HSX * (1 + jowl), sn * HR * (sn > 0 ? 1.0 : 0.96)]); } return smooth(pts, true, 3); })();
const EAR = smooth([[-24, 6], [-27, -14], [-16, -36], [0, -43], [16, -36], [27, -14], [24, 6], [0, 10]]);
const EAR_IN = ellipse(0, -15, 13, 17, 20);
const PAW = smooth([[-24, -4], [-20, -16], [-2, -20], [18, -18], [32, -11], [39, 1], [35, 12], [20, 16], [-10, 16], [-24, 10]]);

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 0.9, smile: 0.6 };
const PHASES = new Set(['walk', 'yawn', 'shake']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => st[k] ?? DEF[k] ?? 0;
  const P = { bx: 0, by: 0, pitch: 0, roll: 0, hb: 0, sb: 0, bsx: 0, br: 0, dropF: 0, dropR: 0,
    hx: v('headX'), hy: v('headY'), ha: v('headTilt'), turn: v('headTurn'),
    eye: v('eye'), eyeN: st.eyeN ?? 1, eyeF: st.eyeF ?? 1, happy: v('happy'), big: v('eyeBig'), brow: v('browUp'), sad: v('sad'),
    mouth: v('mouth'), smile: v('smile'), mdeep: 16, earBack: v('earsBack'), earUp: 0, twN: 0, twF: 0,
    tLift: v('tailLift'), tCurl: v('tailCurl'), tSw: 0, tTw: 0, tWrap: 0, tLie: 0, fluff: clamp(v('maneFluff')), shk: 0,
    lie: clamp(v('lie')), sitK: ease(clamp(v('sit'))), sleep: clamp(v('sleep')), wa: clamp(v('walkAmt')), prowl: clamp(v('prowl')),
    pawLift: clamp(v('pawLift')), pawReach: v('pawReach'), pawY: v('pawY'), scr: { foreNear: [0, 0], foreFar: [0, 0], hindNear: [0, 0], hindFar: [0, 0] },
    blanket: clamp(v('blanket')) };
  const roar = clamp(v('roar')), chk = clamp(v('chuckle')), nuz = clamp(v('nuzzle')), strug = clamp(v('struggle')), yawn = v('yawn'), shake = v('shake');
  const busy = clamp(Math.max(P.wa * 0.6, roar, strug, on(shake), nuz, chk * 0.6, on(yawn), P.sleep));
  const life = clamp(v('life')) * (1 - busy);
  // idle life
  const g1 = glance(t, 3.4, 4, 0.8), g2 = glance(t + 1.3, 4.6, 8, 1.0);
  P.ha += life * 0.04 * g1; P.turn += life * 0.25 * g2; P.hx += life * 4 * g1; P.hy += life * 2 * g2;
  const bl = event(t, 4.9, 0.5, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  const tN = event(t + 2, 5.3, 0.4, 5), tF = event(t + 4.1, 7.1, 0.4, 9); // ear twitches (asleep too)
  if (tN >= 0) P.twN += Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.3;
  if (tF >= 0) P.twF += Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.3;
  P.tSw = Math.sin(t * TAU * 0.15) + 0.4 * Math.sin(t * TAU * 0.27 + 1);
  const tt = event(t + 1, 6.7, 0.9, 17); if (tt >= 0) P.tTw += Math.sin(Math.PI * tt); // a lazy flick of the tuft
  P.tLift += 0.05 * Math.sin(t * TAU * 0.09 + 2);
  // walking / prowling: hips rise over each hind leg, shoulders over each fore leg
  if (P.wa > 0) {
    const ph = v('walk'), wa = P.wa;
    P.hb = -wa * 5 * Math.cos(2 * TAU * (ph - 0.37)); P.sb = -wa * 4 * Math.cos(2 * TAU * (ph - 0.12));
    P.bsx = wa * 5 * Math.sin(TAU * ph);
    P.hy += wa * (8 + 5 * Math.cos(2 * TAU * (ph - 0.78))); P.hx += wa * (6 + 3 * Math.sin(TAU * ph)); P.ha -= wa * 0.05;
    P.tSw += wa * 0.6 * Math.sin(TAU * ph + 1); P.tLift -= wa * 0.05;
  }
  if (P.prowl > 0) { const k = P.prowl; P.by += 44 * k; P.hy += 30 * k; P.hx += 26 * k; P.ha -= 0.1 * k; P.tLift -= 0.3 * k; P.earBack += 0.15 * k; P.eye = lerp(P.eye, 0.8, k); }
  // lying down: the hind end first, then the front (getting up: the front first)
  P.lieR = ease(clamp(P.lie / 0.6)); P.lieF = ease(clamp((P.lie - 0.4) / 0.6));
  P.dropR = 150 * P.lieR; P.dropF = 150 * P.lieF; P.tLie = P.lieR;
  P.hy += P.lieF * 6 - 20 * P.lieR * (1 - P.lieF); P.ha += 0.04 * P.lieR * (1 - P.lieF);
  if (P.sitK > 0) { const k = P.sitK; P.hx -= 74 * k; P.hy += 46 * k; P.ha -= 0.04 * k; P.tWrap = Math.max(P.tWrap, 0.7 * k); }
  // expressions
  const sur = clamp(v('surprise')), wor = clamp(v('worry')), gra = clamp(v('grateful')), slp = clamp(v('sleepy')), tir = clamp(v('tired'));
  if (sur > 0) { P.big += sur; P.brow += sur; P.mouth = Math.max(P.mouth, 0.28 * sur); P.smile = lerp(P.smile, 0.2, sur); P.ha += 0.06 * sur; P.hx -= 8 * sur; P.earUp += sur; P.eye = lerp(P.eye, 1, sur); }
  if (wor > 0) { P.sad += wor; P.earBack += 0.45 * wor; P.smile = lerp(P.smile, -0.2, wor); P.brow += 0.15 * wor; P.ha -= 0.04 * wor; }
  if (gra > 0) { P.eye *= 1 - 0.3 * gra; P.smile = lerp(P.smile, 0.95, gra); P.sad += 0.35 * gra; P.ha -= 0.1 * gra; P.hy += 10 * gra; P.turn += 0.15 * gra; }
  if (slp > 0) { P.eye *= 1 - 0.6 * slp; P.ha -= 0.05 * slp; P.earBack += 0.2 * slp; P.smile = lerp(P.smile, 0.5, slp); }
  if (tir > 0) { P.hy += 46 * tir; P.ha -= 0.16 * tir; P.eye *= 1 - 0.45 * tir; P.sad += 0.5 * tir; P.earBack += 0.4 * tir; P.smile = lerp(P.smile, 0.15, tir); P.tLift -= 0.15 * tir; }
  if (chk > 0) { const b = Math.max(0, Math.sin(t * TAU * 3.1)); P.happy = Math.max(P.happy, chk * 0.9); P.mouth = Math.max(P.mouth, chk * (0.14 + 0.3 * b)); P.smile = lerp(P.smile, 1, chk);
    P.sb += chk * 6 * b; P.hy -= chk * 5 * b; P.ha += chk * (0.07 + 0.05 * b); P.mdeep = lerp(P.mdeep, 10, chk); P.tLift += 0.1 * chk; }
  if (nuz > 0) { const r = Math.sin(t * TAU * 0.55); P.hy += 72 * nuz; P.hx += 46 * nuz; P.ha -= 0.32 * nuz; P.turn += nuz * (0.25 * r - 0.1); P.ha += 0.06 * nuz * Math.sin(t * TAU * 0.55 + 1);
    P.happy = Math.max(P.happy, 0.85 * nuz); P.smile = lerp(P.smile, 0.9, nuz); P.earBack += 0.2 * nuz; }
  if (roar > 0) { const k = roar; P.ha += 0.4 * k; P.hy -= 26 * k; P.hx += 10 * k; P.mouth = Math.max(P.mouth, k * (0.88 + 0.06 * Math.sin(t * 7))); P.mdeep = lerp(P.mdeep, 30, k);
    P.eye *= 1 - 0.92 * k; P.brow += 0.6 * k; P.earBack += 0.35 * k; P.fluff = Math.max(P.fluff, k); P.smile = lerp(P.smile, 0.45, k); P.by -= 6 * k; P.tLift += 0.25 * k; }
  // yawn (phase)
  if (yawn > 0 && yawn < 1) { const u = yawn;
    P.mouth = Math.max(P.mouth, key(u, [[0, 0], [0.18, 0.15], [0.36, 1], [0.62, 1], [0.78, 0.05], [0.86, 0.2], [0.94, 0]])); P.mdeep = lerp(P.mdeep, 28, bell(u, 0.15, 0.85));
    P.ha += key(u, [[0, 0], [0.2, -0.05], [0.38, 0.34], [0.62, 0.36], [0.85, 0], [1, 0]]);
    P.eye *= 1 - key(u, [[0.15, 0], [0.32, 1], [0.66, 1], [0.85, 0.4], [1, 0]]);
    P.earBack += key(u, [[0.2, 0], [0.36, 0.7], [0.64, 0.7], [0.84, 0]]); P.hy -= 10 * bell(u, 0.2, 0.8); P.tCurl += 0.5 * bell(u, 0.2, 0.9); P.br += 0.8 * bell(u, 0.1, 0.7); }
  // shaking out the mane (phase): a quick decaying shake of the head, the mane flies (follow-through does the rest)
  if (shake > 0 && shake < 1) { const u = shake, env = bell(u, 0, 0.85) ** 0.6, o = Math.sin(u * TAU * 5.5);
    P.turn += 0.95 * o * env; P.ha += 0.1 * Math.sin(u * TAU * 5.5 + 1) * env; P.hx += 8 * o * env; P.shk = o * env;
    P.fluff = Math.max(P.fluff, bell(u, 0, 1)); P.eye *= 1 - 0.85 * bell(u, 0.04, 0.86); P.earBack += 0.3 * env; P.bsx += 4 * o * env; P.tTw += env; }
  // caught in the net
  if (strug > 0) { const k = strug, a = t * TAU;
    P.bx += k * 14 * Math.sin(a * 0.45); P.by -= k * 16 * Math.max(0, Math.sin(a * 0.45 + 0.6)); P.pitch += k * 0.05 * Math.sin(a * 0.7); P.roll += k * 0.06 * Math.sin(a * 0.33);
    P.ha += k * (0.12 * Math.sin(a * 0.62) + 0.05); P.hx += k * 16 * Math.sin(a * 0.5 + 1); P.hy += k * (10 * Math.sin(a * 0.62 + 2) - 8); P.turn += k * 0.4 * Math.sin(a * 0.4);
    P.mouth = Math.max(P.mouth, k * (0.3 + 0.2 * Math.sin(a * 1.3))); P.sad += k; P.earBack += 0.55 * k; P.eye *= 1 - 0.35 * k; P.big += 0.25 * k; P.smile = lerp(P.smile, -0.15, k); P.fluff = Math.max(P.fluff, 0.5 * k); P.tTw += k;
    const sc = (ph) => [k * 34 * Math.sin(a * 0.8 + ph), k * 30 * Math.max(0, Math.sin(a * 0.8 + ph + 1.2))];
    P.scr = { foreNear: sc(0), foreFar: sc(Math.PI), hindNear: [k * 22 * Math.sin(a * 0.6 + 2), k * 12 * Math.max(0, Math.sin(a * 0.6 + 3))], hindFar: [k * 22 * Math.sin(a * 0.6 + 5), 0] }; }
  // asleep (lying): head down on the paws, tail round, slow deep breaths
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.hy += 104 * k; P.hx += 22 * k; P.ha = lerp(P.ha, -0.12, k); P.turn = lerp(P.turn, 0.15, k);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.7, k); P.big *= 1 - k; P.sad *= 1 - k;
    P.earBack = lerp(P.earBack, 0.3, k); P.tWrap = Math.max(P.tWrap, k); P.tSw *= 1 - 0.7 * k; }
  P.br += Math.sin(t * TAU * lerp(0.24, 0.15, P.sleep)) * (1 + 0.8 * P.sleep + 0.5 * tir);
  P.earBack = clamp(P.earBack, 0, 1.2);
  return P;
}
const K = { head: kernel(2.4, 0.6, 0.55, 9), body: kernel(1.8, 0.6, 0.7, 9), ear: kernel(2.4, 0.3, 0.8, 9), mane: kernel(1.4, 0.3, 1.1, 11), tail: kernel(1.2, 0.38, 1.2, 9) };
const LAG = { head: 0.02, body: 0.05, ear: 0.1, mane: 0.07, tail: 0.13 };
const TAIL_DELAYS = [0, 0.12, 0.25, 0.4, 0.58];

// ---------------------------------------------------------------- helpers
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const rot2 = (p, c, a) => { const x = p[0] - c[0], y = p[1] - c[1], cs = Math.cos(a), sn = Math.sin(a); return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs]; };
const inPoly = (q, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// a soft limb outline along a smooth centre line (cow.js)
function limb(pts, ws, seg = 5) {
  const c = smooth(pts, false, seg), n = c.length, L = [], R = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; L.push([c[i][0] - dy * w, c[i][1] + dx * w]); R.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 6; k++) { const a = a0(dx, dy) - Math.PI * k / 6; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  const Rr = R.slice().reverse();
  return { shape: L.concat(tip, Rr, root), open: L.concat(tip, Rr), line: c };
}
// draw() into an offscreen layer, then lay it down fading in from a0 (transparent) to a1 (opaque) (cow.js)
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
function furry(res, shape, col, sd, o = {}) {
  return sprite(bbox(shape.concat(o.extra || [])), res, (g) => {
    g.fillStyle = PAPER; path(g, shape); g.fill();
    wash(g, shape, { color: PAPER, opacity: 1, under: PAPER, seed: sd, edge: 0 });
    g.fillStyle = mix(PAPER, col, 0.7); path(g, shape); g.fill();
    looseWash(g, shape, col, { opacity: o.op ?? 0.9, seed: sd + 1, shift: 3, reserves: o.reserves ?? 1 });
    blooms(g, shape, o.blooms || [LIGHTC, '#c99448', '#e2b46e'], { n: 6, seed: sd + 2, alpha: 0.28 });
    if (o.paint) o.paint(g);
    shadeEdge(g, shape, { color: o.shadow || SHADOW, alpha: o.shadeA ?? 0.3, width: o.shadeW || 26, dx: o.sdx || 0, dy: o.sdy ?? -10 });
    soften(g, 1.0 * res);
    if (o.hatch) hatch(g, shape, { color: DARKC, count: o.hatch, len: o.hlen || 9, width: 0.8, alpha: 0.32, seed: sd + 3, dir: o.dir || (() => Math.PI) });
    if (o.fur) furEdge(g, shape, { color: col, count: o.fur, len: o.furLen || 10, width: 1.8, alpha: 0.75, seed: sd + 4, skip: o.furSkip });
    if (o.pen !== false) penLine(g, o.penPts || shape, { closed: !o.penPts, color: INK, w: o.pw || 2.2, alpha: 0.7, seed: sd + 5, weight: (t) => 0.3 + 0.8 * Math.max(0, Math.sin(t * Math.PI * 2 + (o.phase || 0))) });
    if (o.last) o.last(g);
  }, { seed: sd + 6, grain: 0.12 });
}

// the eye: a golden button (iris, big soft pupil, two catch-lights), a gentle upper lid; shut: a sleepy curve with
// tiny lashes; happy: a smiling arc
function lionEye(g, R, open, o = {}) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.happy) { g.strokeStyle = rgba(INK, 0.88); g.lineWidth = 3; g.beginPath(); g.arc(0, R * 0.55, R * 1.05, Math.PI * 1.18, Math.PI * 1.82); g.stroke(); g.restore(); return; }
  if (open < 0.1) {
    g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.8; g.beginPath(); g.arc(0, -R * 0.5, R * 1.05, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
    g.lineWidth = 1.4; for (const k of [-0.55, 0, 0.55]) { const x = k * R * 0.95, y = -R * 0.5 + Math.sqrt(Math.max(0, (R * 1.05) ** 2 - x * x)); g.beginPath(); g.moveTo(x, y); g.lineTo(x * 1.25, y + R * 0.35); g.stroke(); }
    g.restore(); return;
  }
  const ry = R * 0.98 * open;
  g.fillStyle = '#fbf3e2'; g.beginPath(); g.ellipse(0, 0, R * 1.12, ry * 1.08 + 0.5, 0, 0, 7); g.fill();
  g.save(); g.beginPath(); g.ellipse(0, 0, R * 1.12, ry * 1.08 + 0.5, 0, 0, 7); g.clip();
  const ig = g.createRadialGradient(-R * 0.15, R * 0.15, 1, 0, 0, R * 1.02); ig.addColorStop(0, '#f2c46a'); ig.addColorStop(0.6, '#d08f30'); ig.addColorStop(1, '#8a5218');
  g.fillStyle = ig; g.beginPath(); g.arc(0, 0, R * 0.96, 0, 7); g.fill();
  const pr = R * (0.52 + 0.08 * (o.big || 0));
  g.fillStyle = '#24140c'; g.beginPath(); g.ellipse(R * 0.06, R * 0.04, pr, pr * 1.08, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(-R * 0.3, -R * 0.36, R * 0.27, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(R * 0.34, R * 0.32, R * 0.12, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1.1; g.beginPath(); g.ellipse(0, 0, R * 1.12, ry * 1.08 + 0.5, 0, 0.1, Math.PI - 0.1); g.stroke();
  g.strokeStyle = rgba(INK, 0.88); g.lineWidth = 2.8; g.beginPath(); g.ellipse(0, 0, R * 1.18, ry * 1.08 + 1.5, 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
  g.restore();
}
// the mouth: the little 'w' under the nose that opens into ONE filled shape (no ring, no separate pieces)
function lionMouth(g, nx, ny, x, y, w, m, sm, deep) {
  const top = []; for (let k = 0; k <= 20; k++) { const u = k / 20; top.push([x - w / 2 + u * w, y + 4.5 * Math.sin(Math.PI * fr(u * 2)) * (k === 10 ? 0 : 1) - sm * 6 * (Math.abs(u - 0.5) * 2) ** 2]); }
  const d = deep * clamp(m);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(INK, 0.75); g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(nx, ny); g.lineTo(x, y + 1); g.stroke();
  const outline = () => { g.beginPath(); g.moveTo(...top[0]); for (const p of top) g.lineTo(...p); g.bezierCurveTo(x + w * 0.42, y + d * 1.5, x - w * 0.42, y + d * 1.5, top[0][0], top[0][1]); g.closePath(); };
  if (d > 0.5) {
    outline(); g.fillStyle = '#5c2622'; g.fill(); g.save(); g.clip(); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(x, y + d * 1.15, w * 0.3, d * 0.42, 0, 0, 7); g.fill(); g.restore();
    outline(); g.stroke();
  } else { g.beginPath(); g.moveTo(...top[0]); for (const p of top) g.lineTo(...p); g.stroke(); }
  g.restore();
}

// ---------------------------------------------------------------- the mane: rings of locks rooted on the head sphere
// phi: round the face (0 = back toward the neck, pi/2 = down, pi = forward past the nose, -pi/2 = up)
const RINGS = [
  { n: 19, beta: 1.86, sw: 0.55, L: 132, w: 86, cols: [MANE_D, MANE_X, MANE_D], from: -Math.PI, to: Math.PI, rr: 0.9 },
  { n: 16, beta: 1.6, sw: 0.42, L: 108, w: 76, cols: [MANE, MANE_M, MANE], from: -Math.PI + 0.2, to: Math.PI + 0.2, rr: 0.92 },
  { n: 10, beta: 1.2, sw: 0.25, L: 74, w: 58, cols: [MANE_L, MANE, MANE_G], from: 0.3, to: 2.75, rr: 0.95 },
];

export function makeLionRig(res = 2, seed = 1) {
  const s = (n) => seed * 100 + n;
  // ---- painted once
  const hairDir = (x, y) => Math.PI + 0.2 * Math.sin(x / 80) + 0.9 * clamp((y + 230) / 140) * (x > 120 ? 1 : 0.4);
  const COATBOX = [[-300, -470], [440, -470], [440, 40], [-300, 40]];
  const coat = sprite(bbox(COATBOX), res, (g) => {
    g.fillStyle = PAPER; g.fillRect(-320, -490, 780, 550);
    wash(g, COATBOX, { color: BODYC, opacity: 0.95, seed: s(10), layers: 24, edge: 0 });
    looseWash(g, COATBOX, '#d2a056', { opacity: 0.4, seed: s(16), shift: 4, reserves: 0 });
    blooms(g, COATBOX, [LIGHTC, '#c99448', '#e2b46e', '#b98244', '#e8c080'], { n: 44, size: 0.05, seed: s(11), alpha: 0.38 });
    soften(g, 1.3 * res);
    hatch(g, COATBOX, { color: DARKC, count: 2400, len: 10, width: 0.8, alpha: 0.24, seed: s(13), dir: hairDir, curve: 0.1, density: (x, y) => 0.2 + 0.7 * clamp((y + 260) / 160) });
    hatch(g, COATBOX, { color: '#fbe3b0', count: 600, len: 10, width: 0.9, alpha: 0.32, seed: s(15), dir: hairDir, curve: 0.1, density: (x, y) => clamp((-y - 250) / 80) });
  }, { seed: s(14), grain: 0.14 });
  const head = furry(res, HEAD, BODYC, s(20), { fur: 60, furLen: 9, hatch: 90, shadeW: 24, sdy: -10, pen: false,
    paint: (g) => { glaze(g, HEAD, 0, -44, 56, 26, LIGHTC, 0.6); glaze(g, HEAD, 0, HR * 0.8, HR * 0.5, 18, CREAM, 0.5); } });
  const ear = sprite(bbox(EAR), res, (g) => {
    wash(g, EAR, { color: BODYC, opacity: 0.95, under: PAPER, seed: s(30) });
    shadeEdge(g, EAR, { color: SHADOW, alpha: 0.3, width: 10, dy: 5 });
    wash(g, EAR_IN, { color: PINK, opacity: 0.75, seed: s(31), edge: 0.2 }); shadeEdge(g, EAR_IN, { color: '#9c4f48', alpha: 0.3, width: 6, dy: 3 });
    furEdge(g, EAR, { color: BODYC, count: 22, len: 5, width: 1.2, alpha: 0.7, seed: s(32) });
    penLine(g, EAR.slice(0, 30), { w: 2, alpha: 0.7, seed: s(33) });
  }, { granulate: false });
  const pawSpr = (far) => sprite(bbox(PAW), res, (g) => {
    const col = far ? mix(PAWC, SHADOW, 0.25) : PAWC;
    wash(g, PAW, { color: col, opacity: 0.96, under: PAPER, seed: s(far ? 41 : 40) });
    shadeEdge(g, PAW, { color: SHADOW, alpha: 0.32, width: 10, dy: -5 });
    if (!far) glaze(g, PAW, 6, -12, 18, 6, '#fff4dc', 0.6);
    penLine(g, PAW, { closed: true, w: 2, alpha: 0.7, seed: s(42) });
    for (const x of [16, 27]) penLine(g, [[x - 1, 15], [x + 1, 8], [x - 1, 2]], { w: 1.3, alpha: 0.5 });
  }, { granulate: false });
  const paw = pawSpr(false), pawFar = pawSpr(true);
  // the tail tuft: a dark brush of locks along +x
  const TUFT = smooth([[-6, -9], [12, -15], [32, -16], [50, -10], [60, 0], [50, 11], [32, 16], [12, 14], [-6, 8]]);
  const tuftS = sprite(bbox(TUFT), res, (g) => {
    const r = rng(s(50));
    for (let i = 0; i < 8; i++) { const a = r.range(-0.45, 0.45), sh = tuft(-2, r.range(-4, 4), a, 0, r.range(44, 60), r.range(14, 20), r.gauss(0, 0.4));
      wash(g, sh, { under: i === 0, color: i % 3 ? MANE_D : MANE_X, opacity: 0.92, seed: s(51 + i), layers: 12 }); }
    hatch(g, TUFT, { color: '#4e1d0e', count: 40, len: 12, alpha: 0.4, seed: s(59), dir: () => 0 });
    penLine(g, TUFT.slice(2, 40), { w: 1.4, alpha: 0.5, seed: s(58) });
  }, { granulate: false });
  // mane locks: each painted along +x (root at 0, length 110)
  const LOCKS = [];
  { const r = rng(s(60)); let k = 0;
    RINGS.forEach((rg, ri) => { for (let i = 0; i < rg.n; i++) {
      const phi = rg.from + (rg.to - rg.from) * (i + 0.5 + r.range(-0.2, 0.2)) / rg.n;
      const w = rg.w * r.range(0.9, 1.12), curl = r.gauss(0.35, 0.25), col = rg.cols[i % rg.cols.length];
      const sh = tuft(0, 0, 0, 0, 110, w, curl);
      const spr = sprite(bbox(sh), res, (g) => {
        g.fillStyle = col; path(g, sh); g.fill();
        wash(g, sh, { color: shade(col, 0.08), opacity: 0.7, seed: s(100 + k), bleed: 0.03, layers: 12 });
        blooms(g, sh, [MANE_D, MANE_X, MANE_L, '#b04a22'], { n: 4, seed: s(500 + k), alpha: 0.35, size: 0.3 });
        shadeEdge(g, sh, { color: '#5a200d', alpha: 0.45, width: 18, dx: -9 });
        if (ri === 2) glaze(g, sh, 70, -w * 0.15, 30, w * 0.2, MANE_G, 0.45);
        g.save(); g.strokeStyle = rgba(ri === 2 ? MANE_G : '#5e230f', 0.3); g.lineWidth = 1.1; g.lineCap = 'round';
        for (let j = 0; j < 3; j++) { const o = (j - 1) * w * 0.22; g.beginPath(); g.moveTo(14, o); g.quadraticCurveTo(55, o + curl * w * 0.15, 96, o + curl * w * 0.35); g.stroke(); }
        g.restore();
        penLine(g, sh.slice(Math.floor(sh.length * 0.25), Math.floor(sh.length * 0.8)), { w: 1.3, alpha: 0.32, seed: s(300 + k) });
      }, { granulate: false });
      LOCKS.push({ ri, phi, beta: rg.beta + r.range(-0.06, 0.06), sw: rg.sw, L: rg.L * r.range(0.9, 1.08), rr: rg.rr, spr, ph: r.range(0, TAU), k: k++ });
    } }); }
  const BLANKET = [0, 1, 2].map((i) => LOCKS.find((l) => l.ri === 1 && l.k % 5 === i) || LOCKS[i]);

  // ---------------------------------------------------------------- the rig
  function bodyAngle(P) { return -0.5 * P.sitK + P.pitch; }
  function bodyPt(P, p, under = 0) {
    const wF = clamp((p[0] + 150) / 310);
    let x = p[0], y = p[1] + lerp(P.dropR, P.dropF, wF) + lerp(P.hb, P.sb, wF);
    if (under) { const u = Math.max(0, under); x += P.bsx * u; y += P.br * 2.2 * u;
      const lk = lerp(P.lieR, P.lieF, wF); y = lerp(y, Math.min(y, -4 - (1 - u) * 10), lk); x += lk * u * 6; }
    if (P.sitK > 0) { const a = -0.5 * P.sitK; [x, y] = rot2([x, y], HJ, a); y += 150 * P.sitK; }
    if (P.pitch) [x, y] = rot2([x, y], [BC[0], BC[1] + lerp(P.dropR, P.dropF, 0.5)], P.pitch);
    return [x + P.bx, y + P.by];
  }
  function legsSolve(raw, pb) {
    const out = {};
    for (const [name, root0, px, hind, near, off] of LEGS) {
      let [dx, lift, sw] = walkPaw((raw.walkPhase || 0) + off);
      const stand = 1 - clamp(raw.wa || 0), su = clamp((stand - off * 0.6) / 0.4);
      if (su > 0) { const d0 = Math.abs(dx); dx *= 1 - easeInOut(su); if (su < 1) { lift += 16 * Math.sin(Math.PI * su) * clamp(d0 / 8); sw = Math.max(sw, 0.5 * Math.sin(Math.PI * su) * clamp(d0 / 8)); } }
      const kH = hind ? Math.max(raw.lieR, raw.sitK) : raw.lieF, kS = hind ? 0 : raw.sitK * (1 - raw.lieF);
      const R = bodyPt(pb, [root0[0] + clamp(dx * 0.1, -10, 10) * (1 - kH), root0[1]]);
      let B = [px + dx, -BALL - lift - (near ? 0 : 3)];
      let pa = hind ? 0.5 + 0.4 * raw.prowl - 1.0 * (lift / LIFT) : 0.28 + 0.1 * raw.prowl - 0.95 * sw;
      let pp = hind ? 0.35 * sw : 0.9 * sw;
      if (kS > 0) { B = L2(B, [128 + (near ? 0 : 12), -BALL - (near ? 0 : 3)], kS); pa = lerp(pa, 0.15, kS); }
      if (kH > 0) {
        const fb = hind ? [LIE_HIND + (near ? 0 : 16), -BALL + 2 - (near ? 0 : 3)] : [LIE_FORE + (near ? 0 : -22), -BALL - (near ? 0 : 3)];
        B = L2(B, fb, kH); pa = lerp(pa, 1.52, kH); pp = lerp(pp, 0, kH);
      }
      const sc = raw.scr[name]; if (sc && (sc[0] || sc[1])) { B = [B[0] + sc[0], B[1] - sc[1]]; if (!hind) pa -= sc[1] / 60; }
      let planted = lift < 0.5 && raw.lie < 0.01 && raw.sitK < 0.01 && !(sc && sc[1] > 0.5);
      if (!hind && near && (raw.pawLift > 0 || raw.pawReach || raw.pawY)) {
        const pl = raw.pawLift;
        B = [B[0] + raw.pawReach, B[1] - raw.pawY - 64 * pl]; pa = lerp(pa, 0.25, pl); pp += 0.45 * pl - 0.06 * clamp(raw.pawY / 30);
        if (pl > 0.01 || raw.pawY > 0.5) planted = false;
      }
      out[name] = { R, B, pa, pp, hind, near, planted, kH };
    }
    return out;
  }
  function legBones(L) {
    const { R, B, pa, hind } = L;
    if (!hind) {
      const Kt = [B[0] - FORE.can * Math.sin(pa), B[1] - FORE.can * Math.cos(pa)];
      const { E, T } = ik2(R, Kt, FORE.up, FORE.lo, [-1, 0.15], 1.12);
      return { R, E, K: T, B, pts: [L2(R, E, 0.5), E, L2(E, T, 0.5), T, B], ws: [76, 62, 52, 46, 42] };
    }
    const Hk = [B[0] - HIND.foot * Math.sin(pa), B[1] - HIND.foot * Math.cos(pa)];
    const { E: St, T } = ik2(R, Hk, HIND.up, HIND.lo, [1, 0.2], 1.12);
    return { R, E: St, K: T, B, pts: [L2(R, St, 0.45), St, L2(St, T, 0.5), T, L2(T, B, 0.5), B], ws: [104, 80, 54, 40, 34, 34] };
  }
  // the near femur's rest angle (for turning the back of the thigh with it)
  const REST = (() => { const P = solve({ t: 0, life: 0 }); P.walkPhase = 0; const L = legsSolve(P, P).hindNear; return ang(L.R, legBones(L).E); })();
  function tailShape(P) {
    const angs = [];
    for (let i = 0; i < TAIL_N; i++) { const f = (i + 1) / TAIL_N;
      // standing: down and back from the rump, the end swinging up and back (a soft J)
      let a = 1.95 - 0.35 * Math.exp(-f * 6) + P.tLift * (1 - f * 0.5) + (0.9 + 0.5 * P.tCurl) * ease((f - 0.5) / 0.5) + P.tSw * 0.18 * Math.sin(f * 2.6) * f
        + P.tTw * 0.35 * Math.sin(f * 5 - (P.tt || 0) * 9) * f * f;
      // lying: along the ground behind, the end curling up a little
      a = lerp(a, lerp(1.62, Math.PI + 0.05, ease((f - 0.32) / 0.3)) - 0.4 * ease((f - 0.7) / 0.3) + P.tTw * 0.3 * f * f * Math.sin((P.tt || 0) * 7) + P.tSw * 0.08 * f, P.tLie * (1 - P.tWrap));
      // wrapped round (sitting / curled asleep): down, then forward round the paws
      a = lerp(a, lerp(1.75, -0.08 - 0.1 * f, ease((f - 0.3) / 0.35)) + P.tTw * 0.25 * f * f * Math.sin((P.tt || 0) * 7), ease(P.tWrap));
      angs.push(a); }
    return angs;
  }
  function headCentre(pb, ph) { const q = bodyPt(pb, H0); return [q[0] + ph.hx, q[1] + ph.hy]; }
  function rig(raw, ph, pb, pe, pm, tails) {
    const legs = legsSolve(raw, pb), bones = {};
    for (const k in legs) bones[k] = legBones(legs[k]);
    let Hc = headCentre(pb, ph);
    const low = Hc[1] + HR * 0.92; if (low > -24) Hc = [Hc[0], Hc[1] - (low + 24)];
    let Hm = headCentre(pb, pm); const lowm = Hm[1] + HR * 0.92; if (lowm > -24) Hm = [Hm[0], Hm[1] - (lowm + 24)];
    const ha = ph.ha - bodyAngle(pb) * 0.35, ham = pm.ha - bodyAngle(pb) * 0.35;
    const shapes = tails.map((x) => tailShape(x.P)), ds = TAIL_L / TAIL_N; let p = bodyPt(pb, TAIL_ROOT); const tail = [p];
    for (let i = 0; i < TAIL_N; i++) { const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)), k = tau - j; const a = lerp(shapes[j][i], shapes[j + 1][i], k); p = [p[0] + Math.cos(a) * ds, Math.min(p[1] + Math.sin(a) * ds, -7)]; tail.push(p); }
    return { raw, pb, ph, pe, pm, legs, bones, tail, wrap: tails[0].P.tWrap, head: { H: Hc, ha, P: ph, Hm, ham } };
  }
  // the ONE outline of body and neck (closed)
  function outline(Rg) {
    const pb = Rg.pb, bn = Rg.bones.hindNear, lr = pb.lieR;
    const W = bodyPt(pb, W0), pts = [W];
    for (const q of TOP) pts.push(bodyPt(pb, q));
    const topN = pts.length;
    const d = ang(bn.R, bn.E) - REST - bodyAngle(pb);
    const bulge = [0.3, 0.75, 1, 0.8, 0.3];
    THIGH.forEach(([x, y, w], i) => { const q = bodyPt(pb, rot2([x, y], HJ, d * w)); pts.push([q[0] - 16 * lr * bulge[i], Math.min(-5, q[1] + lr * 8 * bulge[i])]); });
    pts.push([bn.E[0] + 8, Math.min(-5, bn.E[1] - 2)]);
    const iU = pts.length;
    for (const [x, y, u] of UNDER) pts.push(bodyPt(pb, [x, y], u || -1));
    const CF = pts[pts.length - 1], H = Rg.head.H;
    const th = [H[0] - 18, H[1] + HR * 0.6], po = [H[0] - HR * 0.75, H[1] - HR * 0.15];
    pts.push(L2(CF, th, 0.4), L2(CF, th, 0.75), th, [H[0] - 40, H[1] + 6], po);
    for (const k of [0.35, 0.7]) pts.push([lerp(po[0], W[0], k), lerp(po[1], W[1], k) - 10 * Math.sin(Math.PI * k)]);
    const sm = smooth(pts, true, 6);
    return { pts, sm, topN, iU };
  }
  function fill(raw, st) { raw.walkPhase = st.walk || 0; raw.tt = st.t || 0; return raw; }
  function rigFromState(st) { const p = fill(solve(st), st); return rig(p, p, p, p, p, TAIL_DELAYS.map(() => ({ P: p }))); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = fill(solve(cur), cur);
    const one = (k, dt = 0) => { const p = solve({ ...cur, ...filtered(poseFn, t - dt, K[k], since, cache), t: t - dt }, LAG[k]); p.tt = t - dt - LAG[k]; return p; };
    const pb = one('body'); pb.walkPhase = raw.walkPhase;
    return { R: rig(raw, one('head'), pb, one('ear'), one('mane'), TAIL_DELAYS.map((d) => ({ P: one('tail', d) }))), st: cur };
  }

  // ---------------------------------------------------------------- painting (internal: facing right)
  function formGrad(g, pb) {
    const top = bodyPt(pb, [0, -322]), bel = bodyPt(pb, [0, -166], 1), y1 = Math.max(bel[1] + 30, 0), f = (y) => clamp((y - top[1]) / (y1 - top[1] || 1));
    const gr = g.createLinearGradient(0, top[1], 0, y1);
    gr.addColorStop(0, 'rgba(255,236,196,0.42)'); gr.addColorStop(f(top[1] + 60), 'rgba(255,236,196,0)'); gr.addColorStop(f(bel[1] - 80), rgba(SHADOW, 0));
    gr.addColorStop(f(bel[1] - 25), rgba(SHADOW, 0.26)); gr.addColorStop(f(bel[1]), rgba(SHADOW, 0.4)); gr.addColorStop(1, rgba(SHADOW, 0));
    return gr;
  }
  const coatAt = (g, pb) => { const o = bodyPt(pb, [0, 0]); g.translate(o[0], o[1]); g.rotate(bodyAngle(pb)); drawSprite(g, coat); };
  function legFill(g, B, far, pb, exitY = -1e9) {
    const ls = limb(B.pts, B.ws), sh = ls.shape, b = bbox(sh);
    g.save(); path(g, sh); g.clip();
    if (far) { g.fillStyle = mix(BODYC, SHADOW, 0.4); g.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4); g.save(); g.globalAlpha = 0.45; coatAt(g, pb); g.restore(); }
    else { g.save(); coatAt(g, pb); g.restore(); g.fillStyle = formGrad(g, pb); g.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8); }
    // below the body: a soft shadow down the back of the leg, paler toward the paw
    g.beginPath(); g.rect(b.x0 - 10, exitY - 4, b.w + 20, 700); g.clip();
    g.lineJoin = 'round'; g.save(); g.translate(-7, 2); g.strokeStyle = rgba(SHADOW, far ? 0.2 : 0.24); g.lineWidth = 18; path(g, sh); g.stroke(); g.restore();
    const gr = g.createLinearGradient(0, B.K[1] - 20, 0, B.B[1] + 10); gr.addColorStop(0, rgba(CREAM, 0)); gr.addColorStop(1, rgba(far ? mix(CREAM, SHADOW, 0.3) : CREAM, 0.5));
    g.fillStyle = gr; g.fillRect(b.x0 - 4, B.K[1] - 20, b.w + 8, b.y1 - B.K[1] + 30);
    if (far) { const uy = B.R[1] + 70; const sg = g.createLinearGradient(0, uy - 10, 0, uy + 50); sg.addColorStop(0, rgba(SHADOW, 0.5)); sg.addColorStop(1, rgba(SHADOW, 0)); g.fillStyle = sg; g.fillRect(b.x0 - 2, uy - 80, b.w + 4, 130); }
    g.restore();
    return ls;
  }
  function drawPaw(g, L, far, scale = 1) { g.save(); g.translate(L.B[0], L.B[1]); g.rotate(L.pp); g.scale(scale, scale); drawSprite(g, far ? pawFar : paw); g.restore(); }
  function drawTail(g, Rg, from = 0) {
    const pts = Rg.tail, n = pts.length;
    if (from >= n - 3) return;
    const w0 = lerp(22, 11, from / n);
    taper(g, pts.slice(from, n - 1), w0, 11, BODYC, { shade: DARKC, light: LIGHTC, inkW: 1.6, inkA: 0.7 });
    const e = pts[n - 3], q = pts[n - 1];
    g.save(); g.translate(e[0], e[1]); g.rotate(ang(e, q)); drawSprite(g, tuftS); g.restore();
  }
  function paintBody(g, Rg, O, nearLs) {
    const pb = Rg.pb, sm = O.sm, b = bbox(sm), BP = (p, u) => bodyPt(pb, p, u);
    g.save(); path(g, sm); g.clip();
    g.save(); coatAt(g, pb); g.restore();
    g.fillStyle = formGrad(g, pb); g.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
    const P2 = (p, rx, ry, c, al) => { const q = BP(p); pool(g, q[0], q[1], rx, ry, c, al); };
    P2([0, -172], 150, 16, CREAM, 0.4);                 // a pale belly
    P2([110, -200], 30, 46, SHADOW, 0.26);              // behind the elbow
    P2([-60, -262], 30, 40, SHADOW, 0.16);              // the flank hollow in front of the haunch
    P2([-160, -244], 70, 70, '#f6d6a0', 0.3);           // a light on the round haunch
    P2([-214, -210], 18, 56, SHADOW, 0.24);             // round the back of the thigh
    P2([150, -296], 50, 30, '#f6d6a0', 0.26);           // the shoulder
    const runs = []; let cur = []; for (const q of sm) { if (nearLs.some((ls) => inPoly(q, ls.shape))) { if (cur.length > 2) runs.push(cur); cur = []; } else cur.push(q); } if (cur.length > 2) runs.push(cur);
    g.lineJoin = 'round'; g.save(); g.translate(0, -7); g.strokeStyle = rgba(SHADOW, 0.1); g.lineWidth = 16; for (const r of runs) { path(g, r, false); g.stroke(); } g.restore();
    g.restore();
    penLine(g, sm.slice(0, O.topN * 6 + 2).map(([x, y]) => [x, y + 5]), { color: '#fff0d4', w: 4.5, alpha: 0.3, seed: s(70), weight: (t) => 0.3 + Math.sin(Math.PI * t) });
    // anatomy, lightly: the haunch's front edge sweeping down to the stifle, the shoulder blade, the elbow, the flank fold
    const st = Rg.bones.hindNear.E, el = Rg.bones.foreNear.E;
    const L = (pts, w, a, sd) => penLine(g, smooth(pts, false, 6), { color: INK, w, alpha: a, seed: s(sd), weight: (t) => Math.sin(Math.PI * t) ** 0.7 });
    L([BP([-110, -306]), BP([-74, -262]), [lerp(BP([-74, -262])[0], st[0], 0.55) + 12, lerp(BP([-74, -262])[1], st[1], 0.55)], [st[0] + 10, st[1] - 4]], 1.8, 0.34 + 0.3 * pb.lieR, 72);
    L([BP([126, -314]), BP([140, -272]), BP([156, -234])], 1.3, 0.22, 74);
    L([BP([140, -226]), BP([122, -196]), [el[0] + 4, el[1] - 8]], 1.5, 0.3, 75);
    if (pb.lieR < 0.6) L([BP([-96, -186]), BP([-80, -200]), BP([-70, -222])], 1.2, 0.25 * (1 - pb.lieR), 76);
    runs.forEach((r, i) => furEdge(g, r, { color: BODYC, count: Math.round(120 * r.length / sm.length), len: 8, width: 1.4, alpha: 0.6, seed: s(80 + i) }));
  }
  // ---- the head (head-local: centre at 0, rotated by -ha)
  function maneLocks(Rg, yaw) {
    const h = Rg.head, P = h.P, pm = h.P && Rg.pm, t = Rg.raw.tt || 0;
    const n = [Math.sin(yaw), 0, Math.cos(yaw)], ub = [-Math.cos(yaw), 0, Math.sin(yaw)];
    // lag: where the mane's (slower) spring thinks the head is, in head-local terms
    const dw = [h.Hm[0] - h.H[0], h.Hm[1] - h.H[1]], dl = rot(dw, h.ha), dA = h.ha - h.ham;
    const fl = Math.max(P.fluff, pm.fluff), out = [];
    const yawM = YAW0 + 0.3 * clamp(pm.turn, -1, 1), dyaw = yawM - yaw;
    for (const lk of LOCKS) {
      const c = Math.cos(lk.phi), sn = Math.sin(lk.phi);
      const rad = [c * ub[0], sn, c * ub[2]];
      const d3 = [Math.cos(lk.beta) * n[0] + Math.sin(lk.beta) * rad[0], Math.sin(lk.beta) * rad[1], Math.cos(lk.beta) * n[2] + Math.sin(lk.beta) * rad[2]];
      const w3 = [rad[0] * Math.cos(lk.sw) - n[0] * Math.sin(lk.sw), rad[1] * Math.cos(lk.sw), rad[2] * Math.cos(lk.sw) - n[2] * Math.sin(lk.sw)];
      const root = [HSX * HR * lk.rr * d3[0], HR * lk.rr * d3[1]];
      const Lm = lk.L * (0.8 + 0.28 * (0.5 + 0.5 * c)) * (1 - 0.14 * Math.max(0, -sn) * (c < 0 ? 1 : 0.4)) * (1 + 0.14 * fl);
      let v = [HSX * w3[0] * Lm, w3[1] * Lm + 0.1 * Lm];
      const fk = Lm / 130;
      let a = Math.atan2(v[1], v[0]) + dA * 0.8 * fk - dyaw * 0.9 * c * fk + 0.035 * Math.sin(t * 1.1 + lk.ph) + fl * 0.2 * Math.sin(t * 8.5 + lk.ph * 2.3) * fk;
      const len = Math.hypot(v[0], v[1]);
      v = [Math.cos(a) * len - dl[0] * 0.9 * fk, Math.sin(a) * len - dl[1] * 0.9 * fk];
      out.push({ lk, root, v, z: HR * lk.rr * d3[2] + 0.4 * Lm * w3[2] });
    }
    out.sort((a, b) => a.z - b.z);
    return out;
  }
  const drawLock = (g, root, v, spr, wk = 1) => { const L = Math.hypot(v[0], v[1]); g.save(); g.translate(root[0], root[1]); g.rotate(Math.atan2(v[1], v[0])); g.scale(Math.max(0.25, L / 110), wk); drawSprite(g, spr); g.restore(); };
  function headFrame(Rg) { const P = Rg.head.P, yaw = YAW0 + 0.3 * clamp(P.turn, -1, 1); return { yaw, H: (a, el, r = 1) => hp(a, el, r, yaw) }; }
  function drawHead(g, Rg) {
    const h = Rg.head, P = h.P, pe = Rg.pe, { yaw, H } = headFrame(Rg);
    g.save(); g.translate(h.H[0], h.H[1]); g.rotate(-h.ha);
    for (const m of maneLocks(Rg, yaw)) drawLock(g, m.root, m.v, m.lk.spr);
    // ears: round, above the skull (bases hidden behind it)
    const eb = clamp(pe.earBack || 0), eu = clamp(P.earUp || 0);
    const earAt = (side, tw) => {
      const a0 = side * 0.86, B = H(a0, -0.7, 0.9), L0 = H(a0 - 0.34, -0.64, 0.95), R0 = H(a0 + 0.34, -0.64, 0.95);
      const T = H(a0 + side * (0.12 + 0.22 * eb) + tw, -1.08 + 0.26 * eb - 0.06 * eu, 1.2 - 0.1 * eb + 0.05 * eu);
      const w = Math.hypot(R0.x - L0.x, R0.y - L0.y), len = Math.hypot(T.x - B.x, T.y - B.y);
      g.save(); g.translate(B.x, B.y); g.rotate(Math.atan2(T.y - B.y, T.x - B.x) + Math.PI / 2); g.scale(Math.max(0.75, w / 42), Math.min(len / 40, Math.max(0.75, w / 42) * 0.95)); g.translate(0, -2); drawSprite(g, ear); g.restore();
    };
    earAt(+1, pe.twF); earAt(-1, pe.twN);
    drawSprite(g, head);
    // features on the skull
    g.save(); path(g, HEAD); g.clip();
    for (const sd of [-1, 1]) { const p = H(sd * 0.68, 0.24, 1), k = clamp(p.z / HR, 0.3, 1); pool(g, p.x, p.y, 26 * k, 17, '#ec8a80', 0.42); }
    const chin = H(0, 0.8, 1.0); pool(g, chin.x, chin.y + 2, 26, 15, CREAM, 0.85);
    { const c = H(0, 0.84, 1.0); g.save(); g.translate(c.x, c.y); g.fillStyle = rgba(CREAM, 0.95); g.beginPath(); g.ellipse(0, 0, 22 * (0.7 + 0.3 * Math.cos(yaw)), 12, 0, 0, 7); g.fill(); g.restore(); }
    for (const sd of [1, -1]) { const p = H(sd * 0.27, 0.44, 1.12), k = clamp(p.z / (HR * 1.12), 0.45, 1);
      g.save(); g.translate(p.x, p.y); g.scale(k, 1); pool(g, 0, 3, 34, 26, '#fbf0dc', 0.8);
      g.fillStyle = rgba('#f7ead2', 0.98); g.beginPath(); g.ellipse(0, 0, 28, 21, 0, 0, 7); g.fill();
      g.strokeStyle = rgba('#b89060', 0.35); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, 28, 21, 0, 0.15, Math.PI - 0.15); g.stroke();
      g.fillStyle = rgba(INK, 0.45); for (const [dx, dy] of [[-8, -4], [2, -6], [10, -1], [-4, 4], [6, 5]]) { g.beginPath(); g.arc(dx * -sd, dy, 1.6, 0, 7); g.fill(); }
      g.restore(); }
    g.restore();
    // eyes (near: negative azimuth), each in its own foreshortened frame; brows above
    const big = clamp(P.big), R0 = 13 * (1 + 0.16 * big), happy = P.happy > 0.5;
    const pN = H(-0.42, -0.1, 0.99), pF = H(0.42, -0.1, 0.99), ey = (pN.y + pF.y) / 2;
    const wN = clamp(0.55 + 0.45 * pN.z / (HR * 0.99), 0.6, 1), wF = Math.max(0.86 * wN, clamp(0.55 + 0.45 * pF.z / (HR * 0.99), 0.6, 1));
    const eyes = [[pF, wF, 0.94, P.eyeF, 1], [pN, wN, 1, P.eyeN, -1]];
    for (const [p, w, k, each, side] of eyes) {
      const eo = clamp(P.eye * clamp(each) * (1 + 0.4 * big), 0, 1);
      g.save(); g.translate(p.x, ey); g.scale(w * k, k);
      lionEye(g, R0, eo, { happy: happy && eo > 0.05, big });
      // brow: browUp lifts it, sad raises the inner end (toward the nose: +x for the near eye... the inner side is toward the face centre)
      const bu = (P.brow || 0) * 8, sd = clamp(P.sad || 0) * 8, inner = side < 0 ? 1 : -1;
      g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-17 * inner, -21 - bu * 0.7 + sd * 0.2); g.quadraticCurveTo(0, -27 - bu, 16 * inner, -22 - bu - sd); g.stroke();
      g.restore();
    }
    // nose, mouth, whiskers
    const nz = H(0, 0.2, 1.17), nk = 0.62 + 0.38 * Math.cos(yaw);
    g.save(); g.translate(nz.x, nz.y); g.scale(nk, 1);
    g.fillStyle = NOSEC; g.beginPath(); g.moveTo(-17, -8); g.bezierCurveTo(-15, -15, 15, -15, 17, -8); g.quadraticCurveTo(8, 4, 0, 9); g.quadraticCurveTo(-8, 4, -17, -8); g.fill();
    g.strokeStyle = rgba('#5e2a22', 0.5); g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-5, -8, 5, 2.2, -0.1, 0, 7); g.fill();
    g.restore();
    const mz = H(0, 0.5, 1.1);
    lionMouth(g, nz.x, nz.y + 9, mz.x, mz.y, 38 * nk, clamp(P.mouth), clamp(P.smile, -0.4, 1), P.mdeep);
    g.save(); g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 1.1; g.lineCap = 'round';
    const wt = Math.sin((Rg.raw.tt || 0) * 1.6) * 0.03;
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
      const el = 0.42 + i * 0.07, r0 = H(sd * 0.36, el, 1.1), m = H(sd * 0.72, el + (i - 1) * 0.06 + wt, 1.2), q = H(sd * (sd < 0 ? 0.98 : 1.12), el + (i - 1) * 0.15 + wt, sd < 0 ? 1.3 : 1.38);
      g.beginPath(); g.moveTo(r0.x, r0.y); g.quadraticCurveTo(m.x, m.y, q.x, q.y); g.stroke();
    }
    g.restore();
    g.restore();
  }
  // local head point -> rig space
  const headPt = (Rg, q) => { const r = rot([q.x, q.y], -Rg.head.ha); return [Rg.head.H[0] + r[0], Rg.head.H[1] + r[1]]; };
  const nestOf = (Rg) => headPt(Rg, headFrame(Rg).H(-1.75, 0.45, 1.35));
  function drawBlanket(g, Rg) {
    const k = clamp(Rg.raw.blanket); if (k <= 0) return;
    const n = nestOf(Rg), t = Rg.raw.tt || 0;
    g.save(); g.globalAlpha *= clamp(k * 1.5);
    // from the cheek side, lying over the back half of whoever sleeps in the nest (her face, on the other side, shows)
    BLANKET.forEach((lk, i) => { const a = Math.PI - 0.15 - i * 0.18 + 0.03 * Math.sin(t * 0.8 + i) - (1 - k) * 0.4, L = 36 + 4 * i; const root = [n[0] + 30, n[1] - 26 + i * 9];
      drawLock(g, root, [Math.cos(a) * L, Math.sin(a) * L], lk.spr, 0.55); });
    g.restore();
  }

  function paint(g, Rg, layer) {
    const back = layer !== 'front', front = layer !== 'back';
    const roll = Rg.pb.roll || 0;
    g.save(); g.scale(-1, 1);
    if (roll) { g.translate(0, -40); g.rotate(roll); g.translate(0, 40); }
    const B = Rg.bones, L = Rg.legs;
    const wrapK = clamp((Rg.wrap - 0.3) / 0.4);
    if (back) {
      for (const k of ['hindFar', 'foreFar']) { const ls = limb(B[k].pts, B[k].ws); penLine(g, ls.shape, { closed: true, w: 3.2, alpha: 0.6, seed: s(60) }); legFill(g, B[k], true, Rg.pb, B[k].R[1] + 40); drawPaw(g, L[k], true, k === 'foreFar' ? 1.1 : 1); }
      drawTail(g, Rg);
      const O = outline(Rg), nears = ['hindNear', 'foreNear'];
      penLine(g, O.sm, { closed: true, w: 4.2, alpha: 0.7, seed: s(62), weight: (t) => 0.4 + 0.75 * Math.max(0, Math.sin(t * TAU * 4 + 1)) });
      const exitY = (k) => { const ln = limb(B[k].pts, B[k].ws).line; for (const q of ln) if (!inPoly(q, O.sm)) return q[1]; return ln[ln.length - 1][1]; };
      for (const k of nears) penLine(g, limb(B[k].pts, B[k].ws).shape, { closed: true, w: 3.8, alpha: 0.78, seed: s(63) });
      const nearLs = nears.map((k) => legFill(g, B[k], false, Rg.pb, exitY(k)));
      paintBody(g, Rg, O, nearLs);
      // lying / sitting: the folded hind leg lies over the side of the body (redrawn on top, fading in)
      const bh = B.hindNear, kh = L.hindNear.kH;
      if (kh > 0.05) {
        const pts = [L2(bh.R, bh.E, 0.55), bh.E, L2(bh.E, bh.K, 0.5), bh.K, L2(bh.K, bh.B, 0.5), bh.B], ws = [60, 52, 40, 30, 26, 28];
        const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
        g.save(); g.globalAlpha *= clamp((kh - 0.05) / 0.5);
        faded(g, bx, pts[0], L2(pts[0], pts[1], 0.9), (o) => { penLine(o, ls.open, { w: 3.6, alpha: 0.8, seed: s(64) }); legFill(o, { ...bh, pts, ws }, false, Rg.pb); });
        g.restore();
      }
      drawPaw(g, L.hindNear, false);
      drawHead(g, Rg);
      if (wrapK > 0) drawTail(g, Rg, Math.floor(lerp(TAIL_N, TAIL_N * 0.4, wrapK)));
    }
    if (front) {
      // the near forearm and paw, again, in front of the mane (and of anything drawn between the layers)
      const bf = B.foreNear, pts = [L2(bf.E, bf.K, 0.1), L2(bf.E, bf.K, 0.55), bf.K, bf.B], ws = [50, 44, 38, 36];
      const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
      faded(g, bx, pts[0], L2(pts[0], pts[1], 0.6), (o) => { penLine(o, ls.open, { w: 3.8, alpha: 0.78, seed: s(65) }); legFill(o, { ...bf, pts, ws }, false, Rg.pb); });
      drawPaw(g, L.foreNear, false, 1.12);
      drawBlanket(g, Rg);
    }
    g.restore();
  }
  const toCaller = (p, o = {}) => { const lx = -p[0], ly = p[1]; if (o.x === undefined && o.y === undefined && o.scale === undefined && o.face === undefined) return { x: lx, y: ly }; const f = o.face ?? 1, k = o.scale ?? 1; return { x: (o.x ?? 0) + f * k * lx, y: (o.y ?? 0) + k * ly }; };
  const rolled = (Rg, p) => { const r = Rg.pb.roll || 0; return r ? rot2(p, [0, -40], r) : p; };
  const C = (Rg, p, o) => toCaller(rolled(Rg, p), o);
  const padOf = (Rg) => { const L = Rg.legs.foreNear; return [L.B[0] + 6 * Math.cos(L.pp) - 18 * Math.sin(L.pp), L.B[1] + 18 * Math.cos(L.pp)]; };
  function outlineOf(Rg, o0) {
    const o = o0, C2 = (R, p, oo) => { const q = C(R, p, oo); return [q.x, q.y]; };
    const O = outline(Rg), body = O.sm.filter((_, i) => i % 3 === 0).map((p) => C2(Rg, p, o));
    const { yaw } = headFrame(Rg), mane = [];
    for (const m of maneLocks(Rg, yaw)) { const tip = headPt(Rg, { x: m.root[0] + m.v[0], y: m.root[1] + m.v[1] }); mane.push(tip); }
    const maneH = hullPts(mane).map((p) => C2(Rg, p, o));
    const allH = hullPts(O.sm.concat(mane)).map((p) => C2(Rg, p, o));
    const top = O.sm.slice(0, O.topN * 6).filter((_, i) => i % 4 === 0).map((p) => C2(Rg, p, o));
    return { body, mane: maneH, all: allH, top };
  }
  return {
    STRIDE,
    draw(g, st = {}, o = {}) { paint(g, rigFromState(st), o.layer); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R, o.layer); },
    paws(st = {}, o) { const R = rigFromState(st); return LEGS.map(([n]) => ({ ...C(R, R.legs[n].B, o), planted: R.legs[n].planted })); },
    pawsAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return LEGS.map(([n]) => ({ ...C(R, [R.legs[n].B[0], 0], o), ball: C(R, R.legs[n].B, o), planted: R.legs[n].planted })); },
    pawPad(st = {}, o) { const R = rigFromState(st); return C(R, padOf(R), o); },
    pawPadAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return C(R, padOf(R), o); },
    pawRest: () => ({ x: -LIE_FORE }),
    maneNest(st = {}, o) { const R = rigFromState(st); return C(R, nestOf(R), o); },
    maneNestAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return C(R, nestOf(R), o); },
    headAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return C(R, R.head.H, o); },
    noseAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return C(R, headPt(R, headFrame(R).H(0, 0.2, 1.2)), o); },
    mouthAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return C(R, headPt(R, headFrame(R).H(0, 0.55, 1.1)), o); },
    eyeAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return C(R, headPt(R, headFrame(R).H(-0.42, -0.1, 1)), o); },
    outline(st = {}, o) { return outlineOf(rigFromState(st), o); },
    outlineAt(poseFn, t, o = {}) { return outlineOf(rigAt(poseFn, t, o).R, o); },
    shadow(g, st = {}) { const lie = ease(clamp(st.lie || 0)); g.save(); g.globalAlpha *= 0.55; pool(g, -10, 4, 300 + 60 * lie, 26 + 8 * lie, '#2a1e12', 0.45); g.restore(); },
  };
}
