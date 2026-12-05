// fox3: the clever, charming fox of "The Fox and the Crow" (fox2's approved LOOK: russet coat, white bib, cheeks,
// muzzle and tail tip, dark stockings and ear tips, dark button eyes, a rosy cheek, a big soft brush of a tail)
// rebuilt as a RIG to the "3" standard (lion3 / cow.js / cat3.js architecture). Sly but never scary: soft rounded
// shapes, button eyes, a smiling one-piece mouth with no teeth.
//
//  - ONE continuous anatomical outline: withers, back, rump, the back of the thigh (turning with the near femur), the
//    stifle, a tucked waist, the belly, a deep chest, up the throat and back down the crest. The near forearm and gaskin
//    are inked with it (union ink); the far legs are drawn behind in shadow.
//  - Legs solved every frame: FORE shoulder -> elbow (points BACK) -> WRIST -> pastern -> paw; HIND hip -> stifle
//    (points FORWARD) -> HOCK (points BACK) -> long foot -> paw. Dark stockings below the wrists and hocks.
//  - The head is ONE 3D head seen at one yaw: a skull sphere, a tapered snout and a lower jaw (tubes of elliptical
//    sections), the nose, eyes, brows, ears, cheek ruffs, grin and whiskers are all points in the same head space, so
//    the face never mixes views. `turn` swings the head through the true front view.
//  - The tail is a big painted brush bent along a chain whose segments see the pose at increasing delays (spring
//    follow-through), drawn from inside the rump so it never detaches.
//
// FACING: drawn facing LEFT, paws on the ground at y = 0. Standing: withers 240 units up, top of the ears ~420, nose
// to rump ~440; sitting: ears ~440. Mirror with scale(-1, 1). Walking moves the root LEFT.
// Scale guide: draw crow3 at ~0.8 x the fox's scale (perched, she is then about a third of the sitting fox's height).
//
//   const fox = makeFox3(res, seed)
//   fox.draw(g, st) / fox.drawAt(g, poseFn, t, { since, layer })   follow-through (head, body, ears, tail); planted
//        paws never lag. since: the earliest time sampled (the shot's start). layer: 'back' | 'front' | both (default):
//        'front' is the near forearm + paw only (draw something he holds or hugs in between).
//   fox.STRIDE / STRIDE                walk (cycles) = distance / STRIDE; move the root LEFT by exactly that distance
//   walkRest(p)                        the next phase >= p where all four paws are down (stop there)
//   fox.pawsAt(poseFn, t, o)           -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted, ball}
//   fox.headAt / mouthAt / noseAt / eyeAt(poseFn, t, o) -> {x, y}  (mouthAt: between the lips, where the cheese sits)
//   fox.tailTipAt(poseFn, t, o)        -> {x, y}
//        o = { x, y, scale, face }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//        (without o: local fox space, facing left)
//   fox.shadow(g, st)                  soft ground shadow (draw first)
//   drawCheese(g, x, y, rot, size)     the same golden cheese he holds with `cheese` (size 1 = in-mouth size)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t, life 0..1 (idle: breathing, blinks, glances, ear twitches, tail sway and an occasional flick of the brush)
//   eye 0..1 (default 0.92), happy 0..1 (smiling closed eyes), eyeBig 0..1, browUp 0..1, sad 0..1, noBlink
//   mouth 0..1     talk / lip-sync: the ONE-piece mouth (the lower jaw drops; the gap is the mouth; a soft tongue)
//   smile -0.3..1  (default 0.55): the grin curling up into the cheek
//   headTilt rad (+ nose up), headTurn -1..1 (a glance), headX / headY, earsBack 0..1, tailLift rad, tailCurl -1..1
//   turn 0..1      the head swings through the FRONT view (0.5: looking straight at us) to the other side (1);
//                  the body stays in profile (at 1 he looks back over his shoulder)
//   expressions (weights): smug (half-lidded eyes, low brows, a big grin, chin up), bliss (eyes closed in delight,
//                  nose up), surprise, kind (soft eyes, gentle smile, brows up: the kindly-teasing lesson), sleepy
//   sniff 0..1     sniffing the air: nose up, quick little sniffs (twitching nose, head bobs), eyes drifting shut
//                  (with bliss: "What a delicious smell...")
//   lookUp 0..1    look up high (at a crow in a tree)
//   heart 0..1     near front paw on his heart (praising); sitting or standing
//   wave 0..1      near front paw raised and waving, the head turning a little toward us (goodbye); waveRate (Hz, default 1.6)
//   bow 0..1       PHASE (~2.4 s): a flattering bow: paw to the heart, a deep dip with a sweeping flourish of the paw,
//                  the tail swept up high in an arc (follow-through does the rest), back up
//   catch 0..1     PHASE (~1.6 s): look up, mouth opening wide, SNAP shut at 0.42 (set cheese: 1 from there), a little
//                  bounce, pleased. Put the falling cheese on mouthAt(...) at 0.42.
//   cheese 0..1    a golden cheese held in his jaws (the mouth stays a little open round it)
//   munch 0..1     happy munching (jaw chewing, cheeks puffing, eyes shut in delight); munchRate (Hz, default 2.3)
//   lick 0..1      PHASE (~1.2 s): a lick of the lips (the tongue sweeps along the upper lip)
//   nod 0..1       PHASE (~1 s): a friendly double nod
//   walk (cycles) + walkAmt 0..1   gait, distance-driven: walk = distance / STRIDE. trot 0..1: 0 = four-beat walk,
//                  1 = trot (diagonal pairs, springy, tail out). Set `trot` per shot / while standing: changing it
//                  mid-stride re-times the paws. Standing still: stop at walkRest(p) and ease walkAmt to 0.
//   sit 0..1       sit down: the haunches go down, the tail wraps round the paws. The paws re-place themselves with small
//                  LIFTED steps (front paws SIT_STEP back, hind paws SIT_HSTEP forward), so nothing slides; they are not
//                  `planted` while 0 < sit < 1. Ease it over ~1 s.
//   lie 0..1       lie down (sphinx; the paws are not planted while lying)
//   curl 0..1      curled up asleep (implies lie + sleep): a round ball, head down in front, nose tucked into the
//                  bushy tail, slow breathing. (Paws are not planted while lying.)
//   sleep 0..1     eyes shut, slow breathing (curl uses it)
import { wash, pool, ellipse, smooth, bbox, sprite, drawSprite, shadeEdge, glaze, furEdge, rgba, shade, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, rng } from '../watercolor.js';
import { PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, ik2, rot, on, bendStrips } from './rig3.js';

const FUR = '#c8693a', DARKC = '#8a3f1e', LIGHTC = '#e3a067', WHITE = '#f3ead8', SOCK = '#3d2c24', SHADOW = '#6e3418', NOSEC = '#2a1d17';
const PINK = '#e2867a', EARIN = '#f1dcc2';
export const FOX3_COLORS = { fur: FUR, dark: DARKC, light: LIGHTC, white: WHITE, sock: SOCK, shadow: SHADOW };

// ---------------------------------------------------------------- body landmarks (standing, internal: facing RIGHT)
const W0 = [104, -240];
const TOP = [[76, -238], [40, -231], [2, -227], [-36, -228], [-72, -232], [-104, -235], [-132, -230], [-151, -216], [-161, -197]];
const THIGH = [[-165, -176, 0.2], [-162, -152, 0.5], [-153, -134, 0.8], [-141, -122, 1], [-126, -115, 1]];
const UNDER = [[-86, -144, 0.2], [-54, -140, 0.8], [-18, -134, 1], [26, -126, 1], [66, -124, 0.5], [98, -130, 0], [126, -146, 0], [146, -176, 0]];
const SJ = [114, -180], HJ = [-108, -190], BC = [0, -180];
const TAIL_ROOT = [-148, -206], TAIL_N = 18, TAIL_L = 320;
const H0 = [186, -304];
const LEGS = [['hindFar', [HJ[0] + 10, HJ[1] - 3], -98, true, false], ['foreFar', [SJ[0] + 8, SJ[1] - 3], 126, false, false],
  ['hindNear', HJ, -110, true, true], ['foreNear', SJ, 112, false, true]];
const OFF_WALK = { hindNear: 0, foreNear: 0.25, hindFar: 0.5, foreFar: 0.75 }, OFF_TROT = { hindNear: 0, foreFar: 0.03, hindFar: 0.5, foreNear: 0.53 };
const FORE = { up: 68, lo: 78, can: 24 }, HIND = { up: 80, lo: 74, foot: 58 }, BALL = 11;
export const STRIDE = 150;
const LIFT = 22;
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
const duty = (trot) => lerp(0.72, 0.54, trot);
// one paw through a gait cycle (body-relative): planted for the duty fraction (moving back at exactly the body's
// speed: STRIDE per cycle), then a lifted swing forward
function walkPaw(q, D) { q = fr(q); const c = D / 2; if (q < D) return [-STRIDE * (q - c), 0, 0]; const u = (q - D) / (1 - D), s = Math.sin(Math.PI * u); return [-STRIDE * c + STRIDE * D * easeInOut(u), LIFT * s ** 0.8, s]; }
const LIE_FORE = 236, LIE_HIND = -80;
export const SIT_STEP = 44, SIT_HSTEP = 56;
// sitting: the body turns up about the hip by SIT_A and comes down by SIT_DROP (so the haunch rests on the ground)
const SIT_A = -0.88, SIT_DROP = (() => { let m = -1e9; for (const [x, y] of THIGH.concat(TOP)) { const c = Math.cos(SIT_A), sn = Math.sin(SIT_A), dx = x - HJ[0], dy = y - HJ[1]; m = Math.max(m, HJ[1] + dx * sn + dy * c); } return -m - 4; })();

// ---------------------------------------------------------------- the head: one 3D head (units of HR)
const HR = 56, HSX = 1.0, HSY = 0.93, YAW0 = 0.95, HSC = 1.15; // HSC: the whole head drawn 1.15x (storybook proportions)
function proj(v, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: HSX * HR * (v[0] * c + v[2] * s), y: HSY * HR * v[1], z: HR * (-v[0] * s + v[2] * c) }; }
const sph = (a, e, r = 1) => [r * Math.sin(a) * Math.cos(e), r * Math.sin(e), r * Math.cos(a) * Math.cos(e)];
// snout and lower jaw: tubes of elliptical sections along +z (forward); [z, centre y, half-width, half-height]
const SNOUT = (t) => [lerp(0.28, 1.9, t), lerp(0.31, 0.43, t), lerp(0.56, 0.2, t ** 0.85), lerp(0.43, 0.19, t)];
const JAW = (t) => [lerp(0.34, 1.42, t), lerp(0.55, 0.6, t), lerp(0.4, 0.13, t ** 0.9), lerp(0.24, 0.09, t)];
const HINGE = [0.38, 0.32]; // (y, z) of the jaw hinge
const jawRot = (v, a) => { const y = v[1] - HINGE[0], z = v[2] - HINGE[1], c = Math.cos(a), s = Math.sin(a); return [v[0], HINGE[0] + y * c + z * s, HINGE[1] - y * s + z * c]; };
const ringPt = (sec, th) => [sec[2] * Math.cos(th), sec[1] + sec[3] * Math.sin(th), sec[0]];
const PAW = smooth([[-13, -2], [-11, -9], [-1, -11], [10, -10], [18, -6], [21, 1], [19, 7], [11, 10], [-5, 10], [-13, 6]]);
// the tail, painted straight along +x (root at 0): a soft brush, widest past the middle, a round white tip
const TAILW = (u) => (u < 0.74 ? lerp(17, 41, ease(u / 0.56)) : 41 * Math.sqrt(Math.max(0, 1 - ((u - 0.74) / 0.3) ** 2)) * (1 - 0.06 * (u - 0.74)));

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 0.92, smile: 0.55 };
const PHASES = new Set(['walk', 'bow', 'catch', 'lick', 'nod']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const curl = clamp(v('curl'));
  const P = { bx: 0, by: 0, pitch: 0, hb: 0, sb: 0, bsx: 0, br: 0, dropF: 0, dropR: 0, bowA: 0,
    hx: v('headX'), hy: v('headY'), ha: v('headTilt'), turn: clamp(v('turn')), hturn: v('headTurn'),
    eye: v('eye'), lid: 0, happy: v('happy'), big: v('eyeBig'), brow: v('browUp'), browDn: 0, sad: v('sad'),
    mouth: v('mouth'), smile: v('smile'), cheek: 0, tongue: -1, tongueK: 0, sniff: 0, earBack: v('earsBack'), earUp: 0, twN: 0, twF: 0,
    tLift: v('tailLift'), tCurl: v('tailCurl'), tSw: 0, tTw: 0, tWrap: 0, tLie: 0, tSweep: 0, tCurlUp: 0,
    lie: Math.max(clamp(v('lie')), curl), curl: ease(curl), sitK: ease(clamp(v('sit'))), sleep: Math.max(clamp(v('sleep')), curl),
    wa: clamp(v('walkAmt')), trot: clamp(v('trot')), arm: 0, armT: [0, 0], armPa: 0, armPp: 0, armHint: 0, cheese: clamp(v('cheese')) };
  const smug = clamp(v('smug')), bliss = clamp(v('bliss')), sur = clamp(v('surprise')), kind = clamp(v('kind')), slp = clamp(v('sleepy'));
  const sniff = clamp(v('sniff')), look = clamp(v('lookUp')), heart = clamp(v('heart')), wave = clamp(v('wave')), munch = clamp(v('munch'));
  const bow = v('bow'), cat = v('catch'), lick = v('lick'), nod = v('nod');
  const busy = clamp(Math.max(P.wa * 0.6, on(bow), on(cat), munch, P.sleep, sniff * 0.7, look * 0.6));
  const life = clamp(v('life')) * (1 - busy);
  // idle life: glances, blinks, ear twitches, the tail swaying, an occasional flick of the brush
  const g1 = glance(t, 3.2, 4, 0.7), g2 = glance(t + 1.3, 4.4, 8, 0.9);
  P.ha += life * 0.05 * g1; P.hturn += life * 0.3 * g2; P.hx += life * 3 * g1; P.hy += life * 2 * g2;
  const bl = event(t, 4.3, 0.4, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  const tN = event(t + 2, 5.1, 0.35, 5), tF = event(t + 4.1, 6.7, 0.35, 9);
  if (tN >= 0) P.twN += Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.25;
  if (tF >= 0) P.twF += Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.25;
  P.tSw = Math.sin(t * TAU * 0.17) + 0.4 * Math.sin(t * TAU * 0.29 + 1);
  const tt = event(t + 1, 5.9, 0.9, 17); if (tt >= 0) P.tTw += Math.sin(Math.PI * tt) * (1 - P.sleep * 0.6);
  // gait: walk (hips over each hind leg, shoulders over each fore leg) or a springy level trot
  if (P.wa > 0) {
    const ph = v('walk'), wa = P.wa, tr = P.trot, w1 = 1 - tr;
    P.hb = -wa * (w1 * 4 * Math.cos(2 * TAU * (ph - 0.36)) + tr * 3 * Math.cos(2 * TAU * (ph - 0.27)));
    P.sb = -wa * (w1 * 3.5 * Math.cos(2 * TAU * (ph - 0.11)) + tr * 3 * Math.cos(2 * TAU * (ph - 0.3)));
    P.bsx = wa * 4 * Math.sin(TAU * ph);
    P.hy += wa * (6 + w1 * 4 * Math.cos(2 * TAU * (ph - 0.78)) + tr * 2.5 * Math.cos(2 * TAU * (ph - 0.4))); P.hx += wa * (8 + 2 * Math.sin(TAU * ph)); P.ha -= wa * 0.04;
    P.tSw += wa * (0.5 * Math.sin(TAU * ph + 1) + tr * 0.25 * Math.sin(2 * TAU * ph)); P.tLift += wa * tr * 0.25;
  }
  // sitting: the hind end down, the head up over the chest, the tail wrapped round
  if (P.sitK > 0) { const k = P.sitK; P.hx += 92 * k; P.hy += 62 * k; P.tWrap = Math.max(P.tWrap, 0.85 * k); }
  // lying: the hind end first, then the front
  P.lieR = ease(clamp(P.lie / 0.6)); P.lieF = ease(clamp((P.lie - 0.4) / 0.6));
  P.dropR = 108 * P.lieR; P.dropF = 108 * P.lieF; P.tLie = P.lieR;
  P.hy += P.lieF * 8 - 14 * P.lieR * (1 - P.lieF);
  // expressions
  if (smug > 0) { P.lid = Math.max(P.lid, 0.5 * smug); P.browDn += smug; P.smile = lerp(P.smile, 1, smug); P.ha += 0.08 * smug; P.hturn += 0.12 * smug; P.earBack += 0.12 * smug; }
  if (bliss > 0) { P.happy = Math.max(P.happy, bliss); P.smile = lerp(P.smile, 0.95, bliss); P.ha += 0.2 * bliss; P.earBack += 0.2 * bliss; P.brow += 0.3 * bliss; }
  if (sur > 0) { P.big += sur; P.brow += sur; P.mouth = Math.max(P.mouth, 0.32 * sur); P.smile = lerp(P.smile, 0.15, sur); P.earUp += sur; P.eye = lerp(P.eye, 1, sur); P.ha += 0.04 * sur; }
  if (kind > 0) { P.eye *= 1 - 0.2 * kind; P.smile = lerp(P.smile, 0.8, kind); P.brow += 0.35 * kind; P.sad += 0.25 * kind; P.ha -= 0.04 * kind; P.earBack += 0.15 * kind; }
  if (slp > 0) { P.eye *= 1 - 0.6 * slp; P.smile = lerp(P.smile, 0.45, slp); P.earBack += 0.25 * slp; P.ha -= 0.05 * slp; }
  if (look > 0) { P.ha += 0.62 * look; P.hx -= 14 * look; P.hy -= 10 * look; P.earBack += 0.1 * look; }
  if (sniff > 0) { const b = Math.max(0, Math.sin(t * TAU * 4.4)) ** 2 * (0.55 + 0.45 * Math.sin(t * TAU * 0.8));
    P.sniff = sniff * b; P.ha += sniff * (0.22 + 0.04 * b); P.hy -= sniff * (3 + 3 * b); P.hx += sniff * 4 * b; P.eye *= 1 - 0.5 * sniff; P.smile = lerp(P.smile, 0.75, sniff); P.br += 1.2 * sniff * b; }
  if (heart > 0) { P.arm = Math.max(P.arm, heart); P.armT = [28, 46]; P.armPa = -2.6; P.armPp = -2.0; P.armHint = 0.4; P.ha += 0.04 * heart; }
  if (wave > 0) { const w = Math.sin(t * TAU * (st.waveRate ?? 1.6)), k = wave;
    P.armT = L2(P.armT, [142 + 8 * w, -26], k / Math.max(1e-6, P.arm + k)); P.armPa = lerp(P.armPa, Math.PI - 0.3 * w, k / Math.max(1e-6, P.arm + k));
    P.armPp = lerp(P.armPp, -1.45 + 0.35 * w, k / Math.max(1e-6, P.arm + k)); P.armHint = lerp(P.armHint, 1, k / Math.max(1e-6, P.arm + k)); P.arm = Math.max(P.arm, k);
    P.smile = lerp(P.smile, 0.9, k); P.turn = clamp(P.turn + 0.22 * k); }
  if (munch > 0) { const ph = t * TAU * (st.munchRate ?? 2.3), c = Math.max(0, Math.sin(ph));
    P.mouth = Math.max(P.mouth, munch * (0.04 + 0.24 * c)); P.cheek = munch * (0.6 + 0.4 * Math.sin(ph + 1)); P.happy = Math.max(P.happy, 0.95 * munch); P.smile = lerp(P.smile, 0.85, munch);
    P.hy += munch * 2.5 * c; P.ha += munch * (0.06 - 0.03 * c); P.earBack += 0.15 * munch; }
  if (P.cheese > 0) P.mouth = Math.max(P.mouth, 0.16 * P.cheese);
  // a flattering bow (phase): paw to the heart, a deep dip with a flourish of the paw, the tail swept up in an arc
  if (bow > 0 && bow < 1) { const u = bow, dip = key(u, [[0, 0], [0.12, 0.05], [0.34, 1], [0.62, 1], [0.94, 0]]);
    P.bowA += 0.3 * dip; P.ha -= 0.42 * dip; P.hy += 24 * dip; P.hx += 18 * dip;
    P.happy = Math.max(P.happy, 0.9 * key(u, [[0.2, 0], [0.34, 1], [0.66, 1], [0.84, 0]])); P.smile = lerp(P.smile, 1, bell(u, 0, 1)); P.earBack += 0.3 * dip;
    const ak = key(u, [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]), sw = key(u, [[0.24, 0], [0.42, 1], [0.6, 1], [0.8, 0]]);
    P.armT = L2(P.armT, L2([28, 46], [118, 48], sw), ak / Math.max(1e-6, P.arm + ak)); P.armPa = lerp(P.armPa, lerp(-2.6, 0.9, sw), ak); P.armPp = lerp(P.armPp, lerp(-2.0, 0.2, sw), ak);
    P.armHint = lerp(P.armHint, 0.4 - 0.4 * sw, ak); P.arm = Math.max(P.arm, ak);
    P.tSweep = key(u, [[0, 0], [0.3, 1], [0.6, 1], [0.92, 0]]); P.tSw += 2.2 * Math.sin(Math.PI * clamp((u - 0.1) / 0.8)) * Math.cos(u * TAU * 0.9); }
  // catching the cheese (phase): look up, mouth wide, snap at 0.42, a little bounce, pleased
  if (cat > 0 && cat < 1) { const u = cat;
    const up = key(u, [[0, 0], [0.28, 1], [0.42, 1], [0.5, 0.35], [0.72, 0.2], [1, 0]]);
    P.ha += 0.5 * up; P.hy -= 12 * bell(u, 0.1, 0.44); P.hx -= 6 * up;
    P.mouth = Math.max(P.mouth, key(u, [[0, 0], [0.14, 0.2], [0.3, 0.85], [0.405, 0.85], [0.44, 0.16], [1, 0.16]]));
    P.big += bell(u, 0.04, 0.42); P.brow += 0.6 * bell(u, 0.04, 0.44); P.earUp += bell(u, 0.05, 0.5);
    P.by += 5 * bell(u, 0.42, 0.62); P.hy += 10 * bell(u, 0.42, 0.62);
    P.happy = Math.max(P.happy, key(u, [[0.48, 0], [0.6, 0.9], [0.86, 0.9], [1, 0]])); P.smile = lerp(P.smile, 1, bell(u, 0.45, 1)); P.tTw += bell(u, 0.45, 0.9); }
  if (lick > 0 && lick < 1) { const u = lick, k = bell(u, 0.02, 0.98);
    P.tongue = key(u, [[0.1, 0], [0.8, 1]]); P.tongueK = clamp(bell(u, 0.04, 0.96) * 1.6); P.mouth = Math.max(P.mouth, 0.2 * k); P.happy = Math.max(P.happy, 0.9 * k); P.smile = lerp(P.smile, 1, k); P.ha += 0.06 * k; }
  if (nod > 0 && nod < 1) { const u = nod; P.ha -= 0.2 * bell(u, 0, 0.5) + 0.14 * bell(u, 0.5, 1); P.hy += 6 * bell(u, 0, 0.5) + 4 * bell(u, 0.5, 1);
    P.happy = Math.max(P.happy, 0.8 * bell(u, 0, 1)); P.smile = lerp(P.smile, 0.95, bell(u, 0, 1)); }
  // asleep: eyes shut, slow breaths; curled: head down in front, nose tucked into the tail
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.6, k); P.big *= 1 - k; P.lid *= 1 - k;
    P.earBack = lerp(P.earBack, 0.45, k); P.tSw *= 1 - 0.8 * k; P.tTw *= 0.5; }
  if (P.curl > 0) { const k = P.curl;
    P.ha = lerp(P.ha, -0.3, k); P.turn = lerp(P.turn, 0.32, k); P.hturn *= 1 - k; P.tWrap = Math.max(P.tWrap, k); P.earBack = lerp(P.earBack, 0.7, k); }
  P.br += Math.sin(t * TAU * lerp(0.26, 0.16, P.sleep)) * (1 + 0.9 * P.sleep);
  P.earBack = clamp(P.earBack, 0, 1.2);
  return P;
}
const K = { head: kernel(2.6, 0.6, 0.5, 9), body: kernel(1.9, 0.6, 0.7, 9), ear: kernel(2.6, 0.3, 0.8, 9), tail: kernel(1.1, 0.34, 1.3, 9) };
const LAG = { head: 0.02, body: 0.05, ear: 0.1, tail: 0.12 };
const TAIL_DELAYS = [0, 0.1, 0.21, 0.34, 0.5, 0.68];

// ---------------------------------------------------------------- helpers
function L2(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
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
// a soft limb outline along a smooth centre line (cow.js / lion3)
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
// draw() into an offscreen layer, then lay it down fading in from a0 (transparent) to a1 (opaque) (lion3)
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

// the golden cheese: a soft rounded wedge with a few holes (size 1: about 46 units wide)
export function drawCheese(g, x, y, r = 0, size = 1) {
  g.save(); g.translate(x, y); g.rotate(r); g.scale(size, size);
  const W = smooth([[-24, 8], [-22, -6], [18, -16], [25, -10], [24, 8], [0, 12]]);
  g.fillStyle = '#f2c24e'; path(g, W); g.fill();
  g.fillStyle = 'rgba(255,240,170,0.75)'; path(g, smooth([[-20, -5], [18, -15], [24, -10], [-16, 0]])); g.fill();
  g.fillStyle = 'rgba(176,118,30,0.45)'; for (const [hx, hy, hr] of [[-8, 4, 3.2], [8, 2, 2.4], [16, -4, 1.8], [-16, 6, 1.6]]) { g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill(); }
  g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.6; g.lineJoin = 'round'; path(g, W); g.stroke();
  g.restore();
}

export function makeFox3(res = 2, seed = 5) {
  const s = (n) => seed * 100 + n;
  // ---- painted once
  const hairDir = (x, y) => Math.PI + 0.2 * Math.sin(x / 70) + 0.8 * clamp((y + 170) / 100) * (x > 90 ? 1 : 0.4);
  const COATBOX = [[-240, -360], [340, -360], [340, 40], [-240, 40]];
  const coat = sprite(bbox(COATBOX), res, (g) => {
    g.fillStyle = PAPER; g.fillRect(-260, -380, 620, 440);
    wash(g, COATBOX, { color: FUR, opacity: 0.95, seed: s(10), layers: 24, edge: 0 });
    looseWash(g, COATBOX, '#c76a3c', { opacity: 0.4, seed: s(16), shift: 4, reserves: 0 });
    blooms(g, COATBOX, ['#d27a44', '#b5552a', '#e0a062', '#9c4522', LIGHTC], { n: 40, size: 0.05, seed: s(11), alpha: 0.36 });
    soften(g, 1.3 * res);
    hatch(g, COATBOX, { color: '#5a2c16', count: 2200, len: 9, width: 0.8, alpha: 0.26, seed: s(13), dir: hairDir, curve: 0.1, density: (x, y) => 0.2 + 0.7 * clamp((y + 190) / 120) });
    hatch(g, COATBOX, { color: '#f3c08a', count: 500, len: 9, width: 0.9, alpha: 0.3, seed: s(15), dir: hairDir, curve: 0.1, density: (x, y) => clamp((-y - 180) / 60) });
  }, { seed: s(14), grain: 0.14 });
  // head textures (head-local, in units): the skull disc, an orange fur field and a white fur field to clip into
  const SKULL = ellipse(0, 0, HR * HSX, HR * HSY, 40);
  const skull = sprite(bbox(SKULL), res, (g) => {
    g.fillStyle = PAPER; path(g, SKULL); g.fill();
    wash(g, SKULL, { color: PAPER, opacity: 1, under: PAPER, seed: s(20), edge: 0 });
    g.fillStyle = mix(PAPER, FUR, 0.75); path(g, SKULL); g.fill();
    looseWash(g, SKULL, FUR, { opacity: 0.85, seed: s(21), shift: 3, reserves: 1 });
    blooms(g, SKULL, ['#d27a44', '#b5552a', '#e0a062'], { n: 5, seed: s(22), alpha: 0.25 });
    glaze(g, SKULL, -6, -30, 34, 16, LIGHTC, 0.55);
    shadeEdge(g, SKULL, { color: SHADOW, alpha: 0.28, width: 16, dy: -6 });
    soften(g, 1.0 * res);
    hatch(g, SKULL, { color: '#5a2c16', count: 110, len: 7, width: 0.7, alpha: 0.4, seed: s(23), dir: () => Math.PI * 1.1 });
    furEdge(g, SKULL, { color: FUR, count: 50, len: 7, width: 1.5, alpha: 0.7, seed: s(24) });
  }, { seed: s(25), grain: 0.12 });
  const FIELD = [[-130, -130], [130, -130], [130, 130], [-130, 130]];
  const field = (col, sd, hcol) => sprite(bbox(FIELD), res, (g) => {
    g.fillStyle = col; path(g, FIELD); g.fill();
    looseWash(g, FIELD, shade(col, 0.06), { opacity: 0.5, seed: s(sd), shift: 3, reserves: 0 });
    blooms(g, FIELD, [col, shade(col, 0.12), mix(col, '#ffffff', 0.3)], { n: 14, size: 0.08, seed: s(sd + 1), alpha: 0.3 });
    soften(g, res);
    hatch(g, FIELD, { color: hcol, count: 500, len: 6, width: 0.6, alpha: 0.32, seed: s(sd + 2), dir: () => Math.PI * 1.05 });
  }, { seed: s(sd + 3), grain: 0.12 });
  const furF = field(FUR, 30, '#5a2c16'), whiteF = field(WHITE, 34, '#a8957d'), earF = field(EARIN, 38, '#a8957d');
  // the cheek ruff: a fluffy white tuft painted along +x (root at 0)
  const RUFF = smooth([[-14, -18], [8, -22], [26, -20], [38, -12], [46, -2], [40, 6], [44, 14], [30, 18], [34, 26], [16, 24], [-4, 22], [-16, 8]]);
  const ruff = sprite(bbox(RUFF), res, (g) => {
    wash(g, RUFF, { color: WHITE, opacity: 0.97, under: PAPER, seed: s(40) });
    shadeEdge(g, RUFF, { color: '#9c8a74', alpha: 0.3, width: 10, dy: -5 });
    hatch(g, RUFF, { color: '#9c8a74', count: 40, len: 7, alpha: 0.4, seed: s(41), dir: () => 0.1 });
    furEdge(g, RUFF, { color: WHITE, count: 50, len: 11, width: 2.2, alpha: 0.95, seed: s(42) });
    penLine(g, RUFF.slice(8, 52), { w: 1.4, alpha: 0.5, seed: s(43) });
  }, { granulate: false });
  const pawSpr = (far) => sprite(bbox(PAW), res, (g) => {
    const col = far ? mix(SOCK, '#000000', 0.15) : SOCK;
    wash(g, PAW, { color: col, opacity: 0.96, under: PAPER, seed: s(far ? 46 : 45) });
    if (!far) glaze(g, PAW, 4, -6, 10, 4, '#8a7466', 0.5);
    penLine(g, PAW, { closed: true, w: 1.6, alpha: 0.75, seed: s(47) });
    for (const x of [9, 15]) penLine(g, [[x - 1, 9], [x + 1, 4], [x - 1, 0]], { w: 1, alpha: 0.45, color: '#c9b8a8' });
  }, { granulate: false });
  const paw = pawSpr(false), pawFar = pawSpr(true);
  // the tail: a soft brush painted along +x
  const TAILS = (() => { const top = [], lo = [], r = rng(s(50)); for (let i = 0; i <= 40; i++) { const u = i / 40, x = u * TAIL_L * 1.04 - 8, w = TAILW(u) + (u > 0.1 && u < 0.98 ? r.range(-2.5, 2.5) : 0);
    top.push([x, -w - 2]); lo.push([x, w * 0.92]); } return smooth(top.concat(lo.reverse()), true, 3); })();
  const TIP = smooth([[TAIL_L * 0.9, -52], [TAIL_L * 0.83, -30], [TAIL_L * 0.8, -12], [TAIL_L * 0.77, 2], [TAIL_L * 0.8, 18], [TAIL_L * 0.86, 34], [TAIL_L * 0.93, 50], [TAIL_L * 1.2, 50], [TAIL_L * 1.2, -52]]);
  const tailS = sprite(bbox(TAILS), res, (g) => {
    g.fillStyle = PAPER; path(g, TAILS); g.fill();
    g.fillStyle = mix(PAPER, FUR, 0.75); path(g, TAILS); g.fill();
    looseWash(g, TAILS, FUR, { opacity: 0.88, seed: s(51), shift: 3, reserves: 1 });
    blooms(g, TAILS, ['#d27a44', '#b5552a', '#e0a062', '#9c4522'], { n: 8, seed: s(52), alpha: 0.3 });
    g.save(); path(g, TAILS); g.clip();
    glaze(g, TAILS, TAIL_L * 0.45, -26, TAIL_L * 0.4, 14, DARKC, 0.35); // the darker top of the brush
    glaze(g, TAILS, TAIL_L * 0.4, 14, TAIL_L * 0.4, 12, LIGHTC, 0.45);
    looseWash(g, TIP, WHITE, { opacity: 0.97, seed: s(53), shift: 1, reserves: 0 });
    g.restore();
    shadeEdge(g, TAILS, { color: SHADOW, alpha: 0.28, width: 18, dy: -8 });
    soften(g, 1.1 * res);
    hatch(g, TAILS, { color: '#5a2c16', count: 260, len: 11, width: 0.8, alpha: 0.4, seed: s(54), dir: () => 0.06, density: (x) => clamp(1.2 - x / (TAIL_L * 0.8)) });
    hatch(g, TIP, { color: '#9c8a74', count: 30, len: 9, width: 0.7, alpha: 0.4, seed: s(55), dir: () => 0.05 });
    g.save(); path(g, TAILS); g.clip(); furEdge(g, TIP.slice(0, 40), { color: WHITE, count: 70, len: 14, width: 2.4, alpha: 0.95, seed: s(60), lean: -0.5 }); g.restore();
    furEdge(g, TAILS, { color: FUR, count: 150, len: 12, width: 1.8, alpha: 0.75, seed: s(56), skip: (x) => x > TAIL_L * 0.8 });
    furEdge(g, TAILS, { color: WHITE, count: 60, len: 13, width: 2.4, alpha: 0.95, seed: s(57), skip: (x) => x < TAIL_L * 0.82 });
    penLine(g, TAILS, { closed: true, w: 2.2, alpha: 0.72, seed: s(58), weight: (t) => 0.35 + 0.8 * Math.max(0, Math.sin(t * TAU * 3 + 0.5)) });
  }, { seed: s(59), grain: 0.12 });

  // ---------------------------------------------------------------- the rig
  function bodyAngle(P) { return SIT_A * P.sitK + P.bowA + P.pitch; }
  function bodyPt(P, p, under = 0) {
    const wF = clamp((p[0] + 108) / 222);
    let x = p[0], y = p[1] + lerp(P.dropR, P.dropF, wF) + lerp(P.hb, P.sb, wF);
    if (P.curl > 0) { const k = P.curl; x = lerp(x, x * 0.7, k); if (!under) y -= k * 34 * Math.max(0, 1 - ((x + 10) / 130) ** 2) + k * Math.max(0, P.br) * 1.8; }
    if (P.sitK > 0 && !under) y -= P.sitK * 12 * Math.max(0, 1 - ((x + 30) / 130) ** 2); // a rounder back sitting
    if (under) { const u = Math.max(0, under); x += P.bsx * u; y += P.br * 1.8 * u;
      const lk = lerp(P.lieR, P.lieF, wF); y = lerp(y, Math.min(y, -4 - (1 - u) * 8), lk); x += lk * u * 4; }
    if (P.sitK > 0) { [x, y] = rot2([x, y], HJ, SIT_A * P.sitK); y += SIT_DROP * P.sitK; }
    if (P.bowA) { const hj = [HJ[0], HJ[1] + SIT_DROP * P.sitK]; [x, y] = rot2([x, y], hj, P.bowA); }
    return [x + P.bx, y + P.by];
  }
  function legsSolve(raw, pb) {
    const out = {}, D = duty(raw.trot);
    for (const [name, root0, px, hind, near] of LEGS) {
      const off = lerp(OFF_WALK[name], OFF_TROT[name], raw.trot);
      let [dx, lift, sw] = walkPaw((raw.walkPhase || 0) + off, D);
      const stand = 1 - clamp(raw.wa || 0), su = clamp((stand - off * 0.5) / 0.5);
      if (su > 0) { const d0 = Math.abs(dx); dx *= 1 - easeInOut(su); if (su < 1) { lift += 12 * Math.sin(Math.PI * su) * clamp(d0 / 8); sw = Math.max(sw, 0.5 * Math.sin(Math.PI * su) * clamp(d0 / 8)); } }
      const kH = hind ? raw.lieR : raw.lieF, kS = hind ? raw.sitK * (1 - raw.lieR) : 0;
      const R = bodyPt(pb, [root0[0] + clamp(dx * 0.1, -8, 8) * (1 - kH), root0[1]]);
      let B = [px + dx, -BALL - lift - (near ? 0 : 2)];
      let pa = hind ? 0.5 - 1.0 * (lift / LIFT) : 0.26 - 0.95 * sw;
      let pp = hind ? 0.35 * sw : 0.9 * sw;
      if (kS > 0) { pa = lerp(pa, 1.47, kS); pp = lerp(pp, 0, kS); B = [B[0] + SIT_HSTEP * kS, B[1] - 14 * Math.sin(Math.PI * kS)]; } // sitting: the hind foot flat, the hock on the ground behind
      const kF = hind ? 0 : raw.sitK * (1 - raw.lieF);
      if (kF > 0) { B = [B[0] - SIT_STEP * kF, B[1] - 16 * Math.sin(Math.PI * kF)]; } // sitting: the front paws step back (lifted, not slid)
      if (kH > 0) {
        const fb = hind ? [lerp(LIE_HIND, -40, raw.curl) + (near ? 0 : 12), -BALL + 2 - (near ? 0 : 2)] : [lerp(LIE_FORE, 96, raw.curl) + (near ? 0 : -16), -BALL - (near ? 0 : 2)];
        B = L2(B, fb, kH); pa = lerp(pa, 1.5, kH); pp = lerp(pp, 0, kH);
      }
      let planted = lift < 0.5 && raw.lie < 0.01 && (raw.sitK < 0.001 || raw.sitK > 0.999), hint = hind ? [1, 0.2] : [-1, 0.15];
      if (!hind && near && raw.arm > 0.001) {
        const S0 = bodyPt(pb, SJ), k = raw.arm, T = [S0[0] + raw.armT[0], S0[1] + raw.armT[1]];
        B = L2(B, T, k); pa = lerp(pa, raw.armPa, k); pp = lerp(pp, raw.armPp, k);
        hint = L2(hint, [0.5, 1], raw.armHint * k); planted = false;
      }
      out[name] = { R, B, pa, pp, hind, near, planted, kH, hint };
    }
    return out;
  }
  function legBones(L) {
    const { R, B, pa, hind, hint } = L;
    if (!hind) {
      const Kt = [B[0] - FORE.can * Math.sin(pa), B[1] - FORE.can * Math.cos(pa)];
      const { E, T } = ik2(R, Kt, FORE.up, FORE.lo, hint, 1.1);
      return { R, E, K: T, B, pts: [L2(R, E, 0.5), E, L2(E, T, 0.5), T, B], ws: [50, 40, 28, 22, 20] };
    }
    const Hk = [B[0] - HIND.foot * Math.sin(pa), B[1] - HIND.foot * Math.cos(pa)];
    const { E: St, T } = ik2(R, Hk, HIND.up, HIND.lo, hint, 1.1);
    return { R, E: St, K: T, B, pts: [L2(R, St, 0.45), St, L2(St, T, 0.5), T, L2(T, B, 0.5), B], ws: [74, 54, 32, 22, 19, 19] };
  }
  const REST = (() => { const P = solve({ t: 0, life: 0 }); P.walkPhase = 0; const L = legsSolve(P, P).hindNear; return ang(L.R, legBones(L).E); })();
  function tailShape(P) {
    const angs = [], tt = P.tt || 0;
    for (let i = 0; i < TAIL_N; i++) { const f = (i + 1) / TAIL_N;
      // standing: out and down from the rump, then level, the brush lifting at the end (a soft S)
      let a = 2.3 + 0.62 * ease(f / 0.45) + (0.42 + 0.4 * P.tCurl) * ease((f - 0.55) / 0.45) + P.tLift * (1 - f * 0.4) + P.tSw * 0.2 * Math.sin(f * 2.6) * f
        + P.tTw * 0.4 * Math.sin(f * 5 - tt * 9) * f * f;
      // lying: along the ground behind, the end curling up
      a = lerp(a, lerp(1.7, Math.PI + 0.05, ease((f - 0.25) / 0.3)) - 0.35 * ease((f - 0.7) / 0.3) + P.tTw * 0.3 * f * f * Math.sin(tt * 7) + P.tSw * 0.08 * f, P.tLie * (1 - P.tWrap));
      // wrapped round: down, then forward round the paws (sitting) / round the front and up over the nose (curled)
      const wrapS = lerp(1.95, -0.06 - 0.1 * f, ease((f - 0.04) / 0.36)) - 0.35 * ease((f - 0.74) / 0.26) + P.tTw * 0.2 * f * f * Math.sin(tt * 7);
      const wrapC = lerp(1.75, -0.05, ease((f - 0.06) / 0.34)) - 0.95 * ease((f - 0.74) / 0.26) + 0.04 * Math.sin(tt * 1.3) * f;
      a = lerp(a, lerp(wrapS, wrapC, P.curl), ease(P.tWrap));
      // the bow's flourish: swept up high, arcing over
      a = lerp(a, 3.75 + 0.9 * f + 0.25 * P.tSw * f, P.tSweep);
      angs.push(a); }
    return angs;
  }
  function headCentre(pb, ph) { const q = bodyPt(pb, H0); return [q[0] + ph.hx, q[1] + ph.hy]; }
  function rig(raw, ph, pb, pe, tails) {
    const legs = legsSolve(raw, pb), bones = {};
    for (const k in legs) bones[k] = legBones(legs[k]);
    let Hc = headCentre(pb, ph);
    Hc = L2(Hc, [104 + 0.2 * ph.hx, -90 + 0.2 * ph.hy - 1.2 * ph.br], ph.curl); // curled: the head low at the front, chin down
    const floor = -lerp(HR * 0.95, HR * 0.8, ph.curl) * HSC - 10; if (Hc[1] > floor) Hc = [Hc[0], floor];
    const ha = ph.ha - bodyAngle(pb) * 0.35;
    const shapes = tails.map((x) => tailShape(x.P)), ds = TAIL_L / TAIL_N; let p = bodyPt(pb, TAIL_ROOT); const tail = [p];
    for (let i = 0; i < TAIL_N; i++) { const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)), k = tau - j; const a = lerp(shapes[j][i], shapes[j + 1][i], k); let dx = Math.cos(a) * ds, dy = Math.sin(a) * ds;
      if (p[1] + dy > -30) { dy = Math.min(dy, Math.max(0, -30 - p[1])); dx = (Math.cos(a) > -0.3 ? 1 : -1) * Math.sqrt(Math.max(0, ds * ds - dy * dy)); } // on the ground: slide along it
      p = [p[0] + dx, p[1] + dy]; tail.push(p); }
    return { raw, pb, ph, pe, legs, bones, tail, wrap: tails[0].P.tWrap, head: { H: Hc, ha, P: ph } };
  }
  // the ONE outline of body and neck (closed)
  function outline(Rg) {
    const pb = Rg.pb, bn = Rg.bones.hindNear, lr = pb.lieR;
    const W = bodyPt(pb, W0), pts = [W];
    for (const q of TOP) pts.push(bodyPt(pb, q));
    const topN = pts.length;
    const d = ang(bn.R, bn.E) - REST - bodyAngle(pb);
    const bulge = [0.3, 0.75, 1, 0.8, 0.3];
    THIGH.forEach(([x, y, w], i) => { const q = bodyPt(pb, rot2([x, y], HJ, d * w)); pts.push([q[0] - 12 * lr * bulge[i], Math.min(-5, q[1] + lr * 6 * bulge[i])]); });
    pts.push([bn.E[0] + 6, Math.min(-5, bn.E[1] - 2)]);
    const iU = pts.length;
    for (const [x, y, u] of UNDER) pts.push(bodyPt(pb, [x, y], u || -1));
    const CF = pts[pts.length - 1], H = Rg.head.H;
    const th = [H[0] + 2, H[1] + HR * HSC * 0.8], po = [H[0] - HR * HSC * 0.95, H[1] + HR * HSC * 0.05];
    pts.push(L2(CF, th, 0.4), L2(CF, th, 0.75), th, [H[0] - 30, H[1] + 14], po);
    for (const k of [0.35, 0.7]) pts.push([lerp(po[0], W[0], k), lerp(po[1], W[1], k) - 6 * Math.sin(Math.PI * k)]);
    if (pb.curl > 0) { // curled: everything pulled round into a soft mound
      const k = pb.curl * 0.85, c = [lerp(-110, 102, 0.5) - 14, -66], rx = 152, ry = 104 + 2 * pb.br;
      for (let i = 0; i < pts.length; i++) { const a = Math.atan2(pts[i][1] - c[1], pts[i][0] - c[0]); pts[i] = L2(pts[i], [c[0] + Math.cos(a) * rx, Math.min(-4, c[1] + Math.sin(a) * ry)], k); }
    }
    const sm = smooth(pts, true, 6);
    return { pts, sm, topN, iU, CF, th };
  }
  function fill(raw, st) { raw.walkPhase = st.walk || 0; raw.tt = st.t || 0; return raw; }
  function rigFromState(st) { const p = fill(solve(st), st); return rig(p, p, p, p, TAIL_DELAYS.map(() => ({ P: p }))); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = fill(solve(cur), cur);
    const one = (k, dt = 0) => { const p = solve({ ...cur, ...filtered(poseFn, t - dt, K[k], since, cache), t: t - dt }, LAG[k]); p.tt = t - dt - LAG[k]; return p; };
    const pb = one('body'); pb.walkPhase = raw.walkPhase;
    return { R: rig(raw, one('head'), pb, one('ear'), TAIL_DELAYS.map((d) => ({ P: one('tail', d) }))), st: cur };
  }

  // ---------------------------------------------------------------- painting (internal: facing right)
  function formGrad(g, pb) {
    const top = bodyPt(pb, [0, -232]), bel0 = bodyPt(pb, [0, -126], 1), d = Math.hypot(bel0[0] - top[0], bel0[1] - top[1]) || 1;
    const ux = (bel0[0] - top[0]) / d, uy = (bel0[1] - top[1]) / d, end = [bel0[0] + ux * 24, bel0[1] + uy * 24], L = d + 24, f = (x) => clamp(x / L);
    const gr = g.createLinearGradient(top[0], top[1], end[0], end[1]);
    gr.addColorStop(0, 'rgba(255,220,180,0.4)'); gr.addColorStop(f(44), 'rgba(255,220,180,0)'); gr.addColorStop(f(d - 60), rgba(SHADOW, 0));
    gr.addColorStop(f(d - 20), rgba(SHADOW, 0.24)); gr.addColorStop(f(d), rgba(SHADOW, 0.38)); gr.addColorStop(1, rgba(SHADOW, 0));
    return gr;
  }
  const coatAt = (g, pb) => { const o = bodyPt(pb, [0, 0]); g.translate(o[0], o[1]); g.rotate(bodyAngle(pb)); drawSprite(g, coat); };
  function legFill(g, B, far, pb, exitY = -1e9) {
    const ls = limb(B.pts, B.ws), sh = ls.shape, b = bbox(sh);
    g.save(); path(g, sh); g.clip();
    if (far) { g.fillStyle = mix(FUR, SHADOW, 0.45); g.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4); g.save(); g.globalAlpha = 0.45; coatAt(g, pb); g.restore(); }
    else { g.save(); coatAt(g, pb); g.restore(); g.fillStyle = formGrad(g, pb); g.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8); }
    g.beginPath(); g.rect(b.x0 - 10, exitY - 4, b.w + 20, 700); g.clip();
    if (B.B[1] > B.K[1] - 30) { g.lineJoin = 'round'; g.save(); g.translate(-5, 2); g.strokeStyle = rgba(SHADOW, far ? 0.2 : 0.24); g.lineWidth = 12; path(g, sh); g.stroke(); g.restore(); }
    // the dark stockings: from above the wrist / at the hock down to the paw
    const y0 = B.B[1] < B.K[1] - 30 ? null : (B.hind ? B.K[1] - 12 : lerp(B.E[1], B.K[1], 0.45));
    if (y0 !== null) { const gr = g.createLinearGradient(0, y0, 0, B.K[1] + 8); gr.addColorStop(0, rgba(SOCK, 0)); gr.addColorStop(1, rgba(SOCK, far ? 0.95 : 0.9));
      g.fillStyle = gr; g.fillRect(b.x0 - 4, y0, b.w + 8, b.y1 - y0 + 10); }
    else { g.strokeStyle = rgba(SOCK, 0.85); g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.moveTo(...L2(B.K, B.B, 0.3)); g.lineTo(...B.B); g.stroke(); }
    if (far) { const uy = B.R[1] + 50; const sg = g.createLinearGradient(0, uy - 10, 0, uy + 40); sg.addColorStop(0, rgba(SHADOW, 0.45)); sg.addColorStop(1, rgba(SHADOW, 0)); g.fillStyle = sg; g.fillRect(b.x0 - 2, uy - 60, b.w + 4, 100); }
    g.restore();
    return ls;
  }
  function drawPaw(g, L, far, scale = 1) { g.save(); g.translate(L.B[0], L.B[1]); g.rotate(L.pp); g.scale(scale, scale); drawSprite(g, far ? pawFar : paw); g.restore(); }
  function drawTail(g, Rg, from = 0) {
    const pts = Rg.tail; if (from >= pts.length - 2) return;
    if (!from) { bendStrips(g, tailS, pts, TAIL_L, { overlap: 10 }); return; }
    // the part that wraps round in front: fade it in along its first segments (no hard cut)
    const f0 = Math.max(0, from - 1), bx = bbox(pts.slice(f0)); bx.x0 -= 70; bx.y0 -= 70; bx.x1 += 70; bx.y1 += 70; bx.w += 140; bx.h += 140;
    faded(g, bx, pts[f0], pts[Math.min(pts.length - 1, from + 1)], (o) => bendStrips(o, tailS, pts, TAIL_L, { overlap: 10, from: f0 }));
  }
  function paintBody(g, Rg, O, nearLs) {
    const pb = Rg.pb, sm = O.sm, b = bbox(sm), BP = (p, u) => bodyPt(pb, p, u), H = Rg.head.H;
    g.save(); path(g, sm); g.clip();
    g.save(); coatAt(g, pb); g.restore();
    g.fillStyle = formGrad(g, pb); g.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
    const P2 = (p, rx, ry, c, al) => { const q = BP(p); g.save(); g.translate(q[0], q[1]); g.rotate(bodyAngle(pb)); pool(g, 0, 0, rx, ry, c, al); g.restore(); };
    { const q = BP([-10, -132], 1); g.save(); g.translate(q[0], q[1] - 6); g.rotate(bodyAngle(pb)); pool(g, 0, 0, 110, 14, WHITE, 0.4); g.restore(); }               // a pale belly
    P2([86, -150], 22, 34, SHADOW, 0.24);               // behind the elbow
    P2([-48, -196], 24, 30, SHADOW, 0.14);              // the flank hollow
    P2([-118, -180], 52, 52, '#f0b07a', 0.28);          // light on the round haunch
    P2([-154, -150], 14, 40, SHADOW, 0.22);             // round the back of the thigh
    // the white bib: throat and chest, soft-edged
    const CF = O.CF, th = O.th, bib = smooth([[th[0] + 4, th[1] - 26], th, L2(CF, th, 0.5), [CF[0] + 4, CF[1] + 6], BP([118, -150], 1), BP([108, -190]), [lerp(CF[0], H[0], 0.5) - 26, lerp(CF[1], H[1], 0.5)], [H[0] - 34, H[1] + 18]]);
    g.save(); g.globalAlpha = 0.95; path(g, bib); g.clip(); g.translate(lerp(CF[0], th[0], 0.5), lerp(CF[1], th[1], 0.5)); drawSprite(g, whiteF); g.restore();
    furEdge(g, bib, { color: WHITE, count: 50, len: 10, width: 2, alpha: 0.9, seed: s(68) });
    const runs = []; let cur = []; for (const q of sm) { if (nearLs.some((ls) => inPoly(q, ls.shape))) { if (cur.length > 2) runs.push(cur); cur = []; } else cur.push(q); } if (cur.length > 2) runs.push(cur);
    g.lineJoin = 'round'; g.save(); g.translate(0, -5); g.strokeStyle = rgba(SHADOW, 0.1); g.lineWidth = 12; for (const r of runs) { path(g, r, false); g.stroke(); } g.restore();
    g.restore();
    penLine(g, sm.slice(0, O.topN * 6 + 2).map(([x, y]) => [x, y + 4]), { color: '#ffe2c0', w: 3.5, alpha: 0.3, seed: s(70), weight: (t) => 0.3 + Math.sin(Math.PI * t) });
    // anatomy, lightly: the haunch sweeping down to the stifle, the shoulder blade, the elbow
    const st = Rg.bones.hindNear.E, el = Rg.bones.foreNear.E;
    const L = (pts, w, a, sd) => penLine(g, smooth(pts, false, 6), { color: INK, w, alpha: a, seed: s(sd), weight: (t) => Math.sin(Math.PI * t) ** 0.7 });
    L([BP([-80, -222]), BP([-54, -190]), [lerp(BP([-54, -190])[0], st[0], 0.55) + 8, lerp(BP([-54, -190])[1], st[1], 0.55)], [st[0] + 7, st[1] - 3]], 1.5, 0.3 + 0.3 * Math.max(pb.lieR, pb.sitK), 72);
    L([BP([92, -228]), BP([102, -198]), BP([112, -170])], 1.1, 0.2, 74);
    if (Rg.raw.arm < 0.3) L([BP([102, -164]), BP([88, -142]), [el[0] + 3, el[1] - 6]], 1.2, 0.26 * (1 - Rg.raw.arm / 0.3), 75);
    runs.forEach((r, i) => furEdge(g, r, { color: FUR, count: Math.round(110 * r.length / sm.length), len: 7, width: 1.3, alpha: 0.6, seed: s(80 + i) }));
  }

  // ---- the head (head-local: centre at 0, rotated by -ha; facing right)
  function headFrame(Rg) {
    const P = Rg.head.P, yaw = clamp(YAW0 * (1 - 2 * P.turn) + 0.22 * clamp(P.hturn, -1, 1), -1.2, 1.2);
    return { yaw, V: (v) => proj(v, yaw), S: (a, e, r) => proj(sph(a, e, r), yaw) };
  }
  const xy = (p) => [p.x, p.y];
  function snoutGeo(F, P) {
    const ja = 0.46 * clamp(P.mouth) + 0.02;
    const NS = 7, NT = 16, sn = [], jw = [], under = [], jtop = [], low = [];
    for (let k = 0; k <= NS; k++) { const t = k / NS, sec = SNOUT(t), jsec = JAW(t);
      for (let i = 0; i < NT; i++) { const th = i / NT * TAU, q = F.V(ringPt(sec, th)); sn.push(xy(q)); if (Math.sin(th) > -0.1) under.push(xy(q)); if (Math.sin(th) > 0.35) low.push(xy(q));
        const jq = F.V(jawRot(ringPt(jsec, th), ja)); jw.push(xy(jq)); if (Math.sin(th) < 0.1) jtop.push(xy(jq)); } }
    // a rounded cap at the nose end
    const tip = SNOUT(1); for (let i = 0; i < NT; i++) { const th = i / NT * TAU; sn.push(xy(F.V([tip[2] * 0.6 * Math.cos(th), tip[1] + tip[3] * 0.6 * Math.sin(th), tip[0] + 0.1]))); }
    return { ja, snout: hullPts(sn), jaw: hullPts(jw), inside: hullPts(under.concat(jtop)), low: hullPts(low) };
  }
  // the lip line on one side (side -1 = near, +1 = far): from the mouth corner to the tip, along the snout's lower edge
  function lipLine(F, side, ja = 0, jaw = false, sm = 0) {
    const out = [];
    for (let k = 0; k <= 10; k++) { const t = 0.08 + 0.92 * k / 10, th = Math.PI / 2 - side * 0.95 * (1 - t);
      let v = jaw ? (() => { const js = JAW(t); return jawRot([js[2] * Math.cos(th), js[1] - js[3] * 0.9, js[0]], ja); })() : ringPt(SNOUT(t), th);
      v = [v[0], v[1] - 0.2 * sm * (1 - (t - 0.08) / 0.92) ** 2, v[2]];
      const sec = SNOUT(t), nx = Math.cos(th) / sec[2], ny = Math.sin(th) / sec[3], nz = 0.35 * Math.hypot(nx, ny);
      const vis = -nx * Math.sin(F.yaw) + nz * Math.cos(F.yaw);
      out.push({ ...F.V(v), vis }); }
    return out;
  }
  function eyeDraw(g, R, P, side) {
    const open = clamp(P.eye * (1 + 0.35 * P.big), 0, 1), happy = P.happy > 0.5;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (happy && open > 0.05) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 2.6; g.beginPath(); g.arc(0, R * 0.7, R * 1.15, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
    if (open < 0.1) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.4; g.beginPath(); g.arc(0, -R * 0.55, R * 1.1, Math.PI * 0.22, Math.PI * 0.78); g.stroke();
      g.lineWidth = 1.2; for (const k of [-0.5, 0.05, 0.6]) { const x = k * R, y = -R * 0.55 + Math.sqrt(Math.max(0, (R * 1.1) ** 2 - x * x)); g.beginPath(); g.moveTo(x, y); g.lineTo(x * 1.2 - side * 1.5, y + R * 0.35); g.stroke(); }
      g.restore(); return; }
    const Rb = R * (1 + 0.18 * P.big), ry = Rb * (0.55 + 0.45 * open);
    g.beginPath(); g.ellipse(0, 0, Rb, ry, 0, 0, 7); g.save(); g.clip();
    const ig = g.createRadialGradient(-2, -3, 1, 0, 0, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
    g.fillStyle = ig; g.fillRect(-Rb - 2, -Rb - 2, 2 * Rb + 4, 2 * Rb + 4);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(-Rb * 0.3, -ry * 0.36, Math.max(1.6, Rb * 0.28), 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(Rb * 0.36, ry * 0.36, Math.max(0.8, Rb * 0.12), 0, 7); g.fill();
    // the upper lid: lowered by blinking / sleepiness, and flat and heavy when smug (half-lidded)
    const lid = clamp(Math.max(1 - open, P.lid) * 0.95), ly = -ry + 2 * ry * lid;
    if (lid > 0.02) { g.fillStyle = mix(FUR, '#b85c30', 0.3); g.beginPath(); g.moveTo(-Rb - 2, -ry - 2); g.lineTo(Rb + 2, -ry - 2); g.lineTo(Rb + 2, ly + side * 1.2 * P.lid); g.lineTo(-Rb - 2, ly - side * 1.2 * P.lid); g.fill(); }
    g.restore();
    g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 1.6 + 1.2 * P.lid;
    if (lid > 0.02) { g.beginPath(); g.moveTo(-Rb - 1, ly - side * 1.2 * P.lid); g.lineTo(Rb + 1, ly + side * 1.2 * P.lid); g.stroke(); }
    else { g.beginPath(); g.ellipse(0, 0, Rb + 0.6, ry + 0.6, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
    g.restore();
  }
  function drawHead(g, Rg) {
    const h = Rg.head, P = h.P, pe = Rg.pe, F = headFrame(Rg), yaw = F.yaw, t = Rg.raw.tt || 0;
    g.save(); g.translate(h.H[0], h.H[1]); g.rotate(-h.ha); g.scale(HSC, HSC);
    // ears: tall, soft triangles rooted on the skull, behind it; the inside shows when the ear faces us
    const eb = clamp(pe.earBack || 0), eu = clamp(P.earUp || 0);
    const earAt = (side, tw) => {
      const a0 = side * 0.56, e0 = -0.86, an = side * 0.12, B = F.S(a0, e0 + 0.08, 0.9), Bc = sph(a0, e0 + 0.1, 0.97);
      const tg = [Math.cos(an), 0, -Math.sin(an)], ew = 0.42; // the ear's base runs across a plane facing forward
      const L0 = F.V([Bc[0] - tg[0] * ew, Bc[1] + 0.06, Bc[2] - tg[2] * ew]), R0 = F.V([Bc[0] + tg[0] * ew, Bc[1] + 0.02, Bc[2] + tg[2] * ew]);
      const T = F.S(a0 + side * (0.1 + 0.55 * eb) + tw, -1.2 + 0.42 * eb - 0.08 * eu, 1.95 - 0.25 * eb + 0.08 * eu);
      const C = [(L0.x + R0.x + T.x) / 3, (L0.y + R0.y + T.y) / 3];
      const M = (p, q, k, o) => { const x = lerp(p.x, q.x, k), y = lerp(p.y, q.y, k), d = Math.hypot(x - C[0], y - C[1]) || 1; return [x + (x - C[0]) / d * o, y + (y - C[1]) / d * o]; };
      const shape = smooth([[L0.x, L0.y], M(L0, T, 0.45, 5), M(L0, T, 0.85, 2.5), M(L0, T, 0.98, 0), M(R0, T, 0.98, 0), M(R0, T, 0.85, 2.5), M(R0, T, 0.45, 5), [R0.x, R0.y], [B.x, B.y + 10]], true, 5);
      const face = F.V([Math.sin(an), 0, Math.cos(an)]).z / HR - 0.25; // > 0: the front of the ear turns toward us
      g.save(); path(g, shape); g.clip();
      g.save(); g.translate(B.x, B.y); drawSprite(g, furF); g.restore();
      if (face > 0.05) { const k = clamp(face * 1.6), C = [lerp(B.x, T.x, 0.42), lerp(B.y, T.y, 0.42)];
        const inner = smooth([[lerp(L0.x, C[0], 0.45), lerp(L0.y, C[1], 0.45) + 4], [lerp(B.x, T.x, 0.78), lerp(B.y, T.y, 0.78)], [lerp(R0.x, C[0], 0.45), lerp(R0.y, C[1], 0.45) + 4], [B.x, B.y + 6]]);
        g.save(); g.globalAlpha *= k; path(g, inner); g.clip(); g.translate(B.x, B.y); drawSprite(g, earF); g.restore();
        g.save(); g.globalAlpha *= k * 0.5; path(g, inner); g.strokeStyle = rgba('#a8957d', 0.8); g.lineWidth = 1; g.stroke(); g.restore(); }
      else { pool(g, (L0.x + R0.x) / 2, (L0.y + R0.y) / 2 - 10, 26, 30, SHADOW, 0.3); }
      // the dark tip
      g.fillStyle = rgba(SOCK, 0.9); g.beginPath(); g.ellipse(T.x, T.y, 19, 19, 0, 0, 7); g.globalAlpha *= 0.95; g.fill();
      g.restore();
      penLine(g, shape.slice(0, Math.floor(shape.length * 0.8)), { w: 1.8, alpha: 0.75, seed: s(90 + side) });
    };
    earAt(+1, pe.twF); earAt(-1, pe.twN);
    // cheek ruffs: white tufts sweeping back and down from the cheeks (behind the skull when on the far side)
    const ruffAt = (side, front) => {
      const p = F.S(side * 1.3, 0.5, 0.96); if ((p.z > -4) !== front) return;
      const a = Math.atan2(p.y, p.x), k = clamp(0.45 + 0.55 * Math.abs(p.x) / (HR * HSX)), al = clamp(p.z / HR * 8 + 0.6);
      if (al <= 0) return;
      g.save(); g.globalAlpha *= al; g.translate(p.x * 0.86, p.y * 0.86); g.rotate(a); g.scale(0.78 * k, 0.78 * (p.x < 0 ? -1 : 1)); drawSprite(g, ruff); g.restore();
    };
    ruffAt(1, false); ruffAt(-1, false);
    drawSprite(g, skull);
    penLine(g, SKULL, { closed: true, w: 2, alpha: 0.72, seed: s(92), weight: (t2) => 0.4 + 0.7 * Math.max(0, Math.sin(t2 * TAU * 2 + 1)) });
    // features on the skull: white lower cheeks, rosy cheeks, the brow shade
    g.save(); path(g, SKULL); g.clip();
    for (const sd of [-1, 1]) { const p = F.S(sd * 0.72, 0.5, 1), k = clamp(p.z / HR + 0.2, 0, 1); if (k > 0) pool(g, p.x, p.y, 34, 26, WHITE, 0.95 * k); }
    { const c = F.S(0, 0.7, 1); pool(g, c.x, c.y + 4, 40, 22, WHITE, 0.9); }
    for (const sd of [-1, 1]) { const p = F.S(sd * 0.66, 0.2, 1), k = clamp(p.z / HR, 0, 1); if (k > 0) pool(g, p.x, p.y, 14 * (0.5 + 0.5 * k) * (1 + 0.5 * P.cheek), 10 * (1 + 0.5 * P.cheek), PINK, 0.5 * k); }
    g.restore();
    ruffAt(1, true); ruffAt(-1, true);
    // eyes: on the sphere, each in its own foreshortened frame; brows above
    const R0 = 8.5, eyeP = (sd) => F.S(sd * 0.44, -0.17, 0.99);
    const drawEye = (sd) => { const p = eyeP(sd), w = clamp(0.5 + 0.5 * p.z / HR, 0.45, 1);
      if (p.z < -HR * 0.2) return;
      g.save(); g.translate(p.x, p.y); g.scale(w, 1); eyeDraw(g, R0, P, sd); g.restore(); };
    const drawBrow = (sd) => { const p = eyeP(sd), w = clamp(0.5 + 0.5 * p.z / HR, 0.45, 1);
      if (p.z < -HR * 0.2) return;
      g.save(); path(g, SKULL); g.clip(); g.translate(p.x, p.y); g.scale(w, 1);
      const bu = (P.brow || 0) * 6 - P.browDn * 4, sdn = clamp(P.sad || 0) * 6, inner = sd < 0 ? 1 : -1, dn = P.browDn * 3;
      g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-13 * inner, -14 - bu * 0.7 + dn * 0.6); g.quadraticCurveTo(0, -19 - bu + dn, 12 * inner, -15 - bu - sdn + dn * 1.4); g.stroke();
      g.restore(); };
    const farFirst = yaw > 0.35, farSide = yaw >= 0 ? 1 : -1;
    if (farFirst) drawEye(farSide);
    // the muzzle: mouth inside (when open), lower jaw, the cheese, the snout with its white lips, the nose
    const SG = snoutGeo(F, P), sm = clamp(P.smile, -0.4, 1);
    const fillPart = (shape, spr, shadeC) => {
      g.save(); path(g, shape); g.clip(); g.save(); g.translate(0, 30); drawSprite(g, spr); g.restore();
      if (shadeC) shadeEdge(g, shape, { color: shadeC, alpha: 0.25, width: 10, dy: -4 });
      g.restore();
    };
    const outside = (pts, extra = []) => { const runs = []; let cur = []; for (const q of pts) { const sk = (q[0] / (HR * HSX)) ** 2 + (q[1] / (HR * HSY)) ** 2 < 0.94 || extra.some((sh) => inPoly(q, sh)); if (sk) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(q); } if (cur.length > 1) runs.push(cur); return runs; };
    fillPart(SG.snout, furF);
    g.save(); path(g, SG.snout); g.clip();
    { const lo = smooth(SG.low, true, 4); g.save(); path(g, lo); g.clip(); g.translate(0, 30); drawSprite(g, whiteF); g.restore(); }
    const br = F.V([0, 0.0, 1.0]); pool(g, br.x, br.y - 8, 40, 10, LIGHTC, 0.5); // the light along the bridge
    const sh2 = F.V([0.4, 0.45, 0.6]); pool(g, sh2.x, sh2.y, 26, 18, SHADOW, 0.2);
    g.restore();
    for (const r of outside(smooth(SG.snout, true, 4))) penLine(g, r, { w: 2, alpha: 0.75, seed: s(96) });
    // below the upper lip (both lips when both show): the mouth's inside and the lower jaw
    const lips = [-1, 1].map((sd) => lipLine(F, sd, 0, false, sm));
    const nearL = lips[yaw >= 0 ? 0 : 1], farL = lips[yaw >= 0 ? 1 : 0];
    let lp = nearL.map((q) => [q.x, q.y]);
    if (farL.filter((q) => q.vis > 0).length > 8) lp = lp.concat(farL.slice().reverse().map((q) => [q.x, q.y]));
    else lp.push([lp[lp.length - 1][0] + 30 * Math.sign(Math.sin(yaw) || 1), lp[lp.length - 1][1] - 4]);
    const dir = Math.sign(lp[lp.length - 1][0] - lp[0][0]) || 1, low = Math.max(...lp.map((q) => q[1])) + 200;
    const below = lp.concat([[lp[lp.length - 1][0] + 40 * dir, low], [lp[0][0] - 40 * dir, low], [lp[0][0] - 40 * dir, lp[0][1] - 30]]);
    g.save(); path(g, below); g.clip();
    if (P.mouth > 0.03) {
      g.save(); path(g, SG.inside); g.fillStyle = '#5c2622'; g.fill(); g.clip();
      const tq = F.V(jawRot([0, 0.5, 1.0], SG.ja)); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(tq.x, tq.y, 16, 7 + 6 * P.mouth, 0, 0, 7); g.fill();
      g.restore();
    }
    fillPart(SG.jaw, whiteF, '#9c8a74');
    for (const r of outside(smooth(SG.jaw, true, 4))) penLine(g, r, { w: 1.7, alpha: 0.7, seed: s(94) });
    g.restore();
    if (P.cheese > 0.01) { const m = F.V([0, 0.5, 1.15]); g.save(); g.beginPath(); g.rect(-400, -400, 800, 800); path(g, SG.snout); g.clip('evenodd');
      g.globalAlpha *= clamp(P.cheese * 3); drawCheese(g, m.x - 2, m.y + 2, 0.15, 0.95); g.restore(); }
    // the nose (twitching when sniffing)
    { const n = F.V([0, 0.3, 1.8]), k = 0.55 + 0.45 * Math.cos(yaw), sn = 1 + 0.18 * P.sniff;
      g.save(); g.translate(n.x, n.y - 1 * P.sniff); g.scale(k * sn, sn);
      g.fillStyle = NOSEC; g.beginPath(); g.moveTo(-11, -5); g.bezierCurveTo(-9, -11, 9, -11, 11, -5); g.quadraticCurveTo(6, 6, 0, 7); g.quadraticCurveTo(-6, 6, -11, -5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-3, -6, 3.6, 1.6, -0.1, 0, 7); g.fill();
      g.restore(); }
    if (!farFirst) drawEye(farSide);
    drawEye(-farSide); drawBrow(1); drawBrow(-1);
    // the mouth line: lip (and the jaw's edge when open), the grin curling up into the cheek
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(INK, 0.82);
    for (const side of [-1, 1]) {
      const lip = lipLine(F, side, 0, false, sm), vis = lip.filter((q) => q.vis > -0.02);
      if (vis.length < 2) continue;
      g.lineWidth = 2; g.beginPath(); vis.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
      if (P.mouth > 0.03) { const jl = lipLine(F, side, SG.ja, true).filter((q) => q.vis > -0.02); g.lineWidth = 1.4; g.globalAlpha = 0.7; g.beginPath(); jl.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); g.globalAlpha = 1; }
      // the grin from the corner, up and back
      if (lip[0].vis > -0.02) {
        const c0 = SNOUT(0.08), th = Math.PI / 2 - side * 0.95 * 0.92, cv0 = ringPt(c0, th), cv = [cv0[0], cv0[1] - 0.2 * sm, cv0[2]];
        const a1 = F.V([cv[0] * 1.1, cv[1] + 0.02 - 0.12 * sm, cv[2] - 0.12]), a2 = F.V([cv[0] * 1.2, cv[1] - 0.04 - 0.34 * sm, cv[2] - 0.26]);
        g.lineWidth = 2.4; g.beginPath(); g.moveTo(lip[0].x, lip[0].y); g.quadraticCurveTo(a1.x, a1.y, a2.x, a2.y); g.stroke();
        if (sm > 0.3) { const d = F.V([cv[0] * 1.22, cv[1] - 0.04 - 0.34 * sm + 0.07, cv[2] - 0.3]); g.lineWidth = 1.6; g.globalAlpha = (sm - 0.3) * 1.2;
          g.beginPath(); g.moveTo(a2.x, a2.y); g.lineTo(d.x, d.y); g.stroke(); g.globalAlpha = 1; } // a little dimple
      }
    }
    g.restore();
    // a lick of the lips: the tongue sweeping along the upper lip from the front to the near corner
    if (P.tongue >= 0 && P.tongueK > 0.02) {
      const lip = lipLine(F, yaw >= 0 ? -1 : 1, 0, false, clamp(P.smile, -0.4, 1)), i = clamp(Math.round((1 - P.tongue) * 9), 0, 10), q = lip[i];
      g.save(); g.translate(q.x, q.y + 2); g.scale(P.tongueK, P.tongueK);
      g.fillStyle = '#e0857e'; g.beginPath(); g.ellipse(0, 3, 9, 7, 0, 0, 7); g.fill();
      g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, 3, 9, 7, 0, 0.15, Math.PI - 0.15); g.stroke();
      g.strokeStyle = rgba('#a24a44', 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 6); g.stroke();
      g.restore();
    }
    // whiskers, faint, from the side of the snout facing us
    g.save(); g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 0.9; g.lineCap = 'round';
    for (const sd of [-1, 1]) { const vis = -sd * Math.sin(yaw) + 0.3 * Math.cos(yaw); if (vis < 0.05) continue; g.globalAlpha = clamp(vis * 2);
      for (let i = 0; i < 3; i++) { const sec = SNOUT(0.6), r0 = F.V([sd * sec[2] * 0.8, sec[1] + 0.08 + i * 0.05, sec[0]]), q = F.V([sd * (sec[2] + 0.55), sec[1] - 0.12 + i * 0.16 + 0.02 * Math.sin(t * 1.4), sec[0] - 0.35]);
        g.beginPath(); g.moveTo(r0.x, r0.y); g.quadraticCurveTo((r0.x + q.x) / 2, (r0.y + q.y) / 2 - 3, q.x, q.y); g.stroke(); } }
    g.restore();
    g.restore();
  }
  // local head point -> rig space
  const headPt = (Rg, q) => { const r = rot([q.x * HSC, q.y * HSC], -Rg.head.ha); return [Rg.head.H[0] + r[0], Rg.head.H[1] + r[1]]; };

  function paint(g, Rg, layer) {
    const back = layer !== 'front', front = layer !== 'back';
    g.save(); g.scale(-1, 1);
    const B = Rg.bones, L = Rg.legs;
    const wrapK = clamp((Rg.wrap - 0.3) / 0.4);
    if (back) {
      for (const k of ['hindFar', 'foreFar']) { const ls = limb(B[k].pts, B[k].ws); penLine(g, ls.shape, { closed: true, w: 2.6, alpha: 0.6, seed: s(60) }); legFill(g, B[k], true, Rg.pb, B[k].R[1] + 30); drawPaw(g, L[k], true); }
      drawTail(g, Rg);
      const O = outline(Rg), nears = ['hindNear', 'foreNear'];
      penLine(g, O.sm, { closed: true, w: 3.4, alpha: 0.7, seed: s(62), weight: (t) => 0.4 + 0.75 * Math.max(0, Math.sin(t * TAU * 4 + 1)) });
      const exitY = (k) => { const ln = limb(B[k].pts, B[k].ws).line; for (const q of ln) if (!inPoly(q, O.sm)) return q[1]; return ln[ln.length - 1][1]; };
      for (const k of nears) penLine(g, limb(B[k].pts, B[k].ws).shape, { closed: true, w: 3, alpha: 0.78, seed: s(63) });
      const nearLs = nears.map((k) => legFill(g, B[k], false, Rg.pb, exitY(k)));
      paintBody(g, Rg, O, nearLs);
      // sitting / lying: the folded hind leg lies over the side of the body (redrawn on top, fading in)
      const bh = B.hindNear, kh = Math.max(L.hindNear.kH, Rg.raw.sitK);
      if (kh > 0.05) {
        const pts = [L2(bh.R, bh.E, 0.55), bh.E, L2(bh.E, bh.K, 0.5), bh.K, L2(bh.K, bh.B, 0.5), bh.B], ws = [40, 32, 22, 17, 15, 15];
        const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
        g.save(); g.globalAlpha *= clamp((kh - 0.05) / 0.5) * (1 - 0.6 * Rg.raw.curl);
        faded(g, bx, pts[0], L2(pts[0], pts[1], 0.9), (o) => { penLine(o, ls.open, { w: 2.8, alpha: 0.8, seed: s(64) }); legFill(o, { ...bh, pts, ws }, false, Rg.pb); });
        g.restore();
      }
      drawPaw(g, L.hindNear, false);
      drawHead(g, Rg);
      if (wrapK > 0) drawTail(g, Rg, Math.floor(lerp(TAIL_N, TAIL_N * lerp(0.36, 0.12, Rg.raw.curl), wrapK)));
    }
    if (front && Rg.raw.curl < 0.95) {
      // the near forearm and paw, again, in front (a paw on the heart, a wave, a flourish)
      const bf = B.foreNear, pts = [L2(bf.E, bf.K, 0.1), L2(bf.E, bf.K, 0.55), bf.K, bf.B], ws = [32, 27, 22, 20];
      const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
      g.save(); g.globalAlpha *= 1 - Rg.raw.curl;
      const up = Rg.raw.arm > 0.05 ? [bf.E, L2(bf.E, bf.K, 0.3)] : [pts[0], L2(pts[0], pts[1], 0.6)];
      faded(g, bx, up[0], up[1], (o) => { penLine(o, ls.open, { w: 3, alpha: 0.78, seed: s(65) }); legFill(o, { ...bf, pts, ws }, false, Rg.pb); });
      drawPaw(g, L.foreNear, false, 1.05);
      g.restore();
    }
    g.restore();
  }
  const toCaller = (p, o = {}) => { const lx = -p[0], ly = p[1]; if (o.x === undefined && o.y === undefined && o.scale === undefined && o.face === undefined) return { x: lx, y: ly }; const f = o.face ?? 1, k = o.scale ?? 1; return { x: (o.x ?? 0) + f * k * lx, y: (o.y ?? 0) + k * ly }; };
  const mouthPt = (R) => headPt(R, headFrame(R).V([0, 0.5, 1.08]));
  return {
    STRIDE,
    draw(g, st = {}, o = {}) { paint(g, rigFromState(st), o.layer); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R, o.layer); },
    paws(st = {}, o) { const R = rigFromState(st); return LEGS.map(([n]) => ({ ...toCaller(R.legs[n].B, o), planted: R.legs[n].planted })); },
    pawsAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return LEGS.map(([n]) => ({ ...toCaller([R.legs[n].B[0], 0], o), ball: toCaller(R.legs[n].B, o), planted: R.legs[n].planted })); },
    headAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(R.head.H, o); },
    noseAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(headPt(R, headFrame(R).V([0, 0.3, 1.85])), o); },
    mouthAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(mouthPt(R), o); },
    mouth(st = {}, o) { const R = rigFromState(st); return toCaller(mouthPt(R), o); },
    eyeAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(headPt(R, headFrame(R).S(-0.44, -0.17, 1)), o); },
    tailTipAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(R.tail[R.tail.length - 1], o); },
    shadow(g, st = {}) { const lie = ease(clamp(Math.max(st.lie || 0, st.curl || 0))); g.save(); g.globalAlpha *= 0.55; pool(g, -10, 4, 230 - 20 * lie, 20 + 6 * lie, '#2a1e12', 0.45); g.restore(); },
  };
}
