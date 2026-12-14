// fox3: the clever, charming fox of "The Fox and the Crow", in the approved DESIGN A ("plush toy", fables/_fox/design.html):
// the same picture book as lion3 and mouse3. A big round head (about 45% of his sitting height) with a tiny button muzzle,
// small button eyes, rosy cheeks and a small curved smile; creamy cheeks and chin as ONE smooth shape; big soft ears with
// dark tips; a squat, chubby pear of a body with a cream bib; short sturdy legs in soft dark socks; a HUGE soft tail
// with a white tip. No brows, no long mouth lines, no teeth: sly is shown with happy crescent eyes and a sideways glance.
//
// Engineering (kept from the previous fox3, to the "3" standard):
//  - rig3 springs: drawAt(..., { since }) sees head, body, ears and tail through damped springs (follow-through).
//  - the body is ONE soft outline (a ring of landmarks) carried by the pose: sitting turns it up about the hip, lying
//    drops it, curling pulls it into a round bun, bowing tips it forward.
//  - legs solved every frame with the right joints, scaled down to short chubby legs: FORE shoulder -> elbow (points
//    BACK) -> wrist -> paw; HIND hip -> stifle (points FORWARD) -> hock (points BACK) -> foot -> paw. Distance-driven
//    walk / trot with planted (locked) paws; the near thigh is a round plush haunch over the body.
//  - the head is ONE sphere seen at one yaw with a small button muzzle (an ellipsoid) on it; eyes, nose, mouth, cheeks,
//    ears and the cream face live on it, so `turn` swings the whole face smoothly through the true front view.
//  - the tail is a big painted brush bent along a spring chain (segments see the pose at increasing delays).
//
// FACING: drawn facing LEFT, paws on the ground at y = 0. Standing: back ~195 units up, top of the ears ~430, nose to
// rump ~340; sitting: ears ~430 (head about 200 of that). Mirror with scale(-1, 1). Walking moves the root LEFT.
// Scale guide: draw crow3 at ~0.8 x the fox's scale; lion3 at ~1.4 x (the fox then sits about half as tall as the
// lying lion); mouse3 at ~0.7 x.
//
//   const fox = makeFox3(res, seed)
//   fox.draw(g, st) / fox.drawAt(g, poseFn, t, { since, layer })   follow-through (head, body, ears, tail); planted
//        paws never lag. since: the earliest time sampled (the shot's start). layer: 'back' | 'front' | both (default):
//        'front' is the near forearm + paw only (draw something he holds or hugs in between).
//   fox.STRIDE / STRIDE                walk (cycles) = distance / STRIDE; move the root LEFT by exactly that distance
//   walkRest(p)                        the next phase >= p where all four paws are down (stop there)
//   fox.pawsAt(poseFn, t, o)           -> [hindFar, foreFar, hindNear, foreNear] {x, y, planted, ball}
//   fox.headAt / mouthAt / noseAt / eyeAt(poseFn, t, o) -> {x, y}  (mouthAt: where the cheese sits)
//   fox.tailTipAt(poseFn, t, o)        -> {x, y}
//        o = { x, y, scale, face }: page coordinates through your transform translate(x, y) scale(face*scale, scale)
//   fox.shadow(g, st)                  soft ground shadow (draw first)
//   drawCheese(g, x, y, rot, size)     the same golden cheese he holds with `cheese`
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t, life 0..1 (idle: breathing, blinks, glances, ear twitches, tail sway and an occasional flick of the brush)
//   eye 0..1 (default 0.95), happy 0..1 (smiling closed eyes), eyeBig 0..1, noBlink
//   mouth 0..1     talk / lip-sync: a small soft dark oval under the button nose
//   smile -0.3..1  (default 0.6): the little curved smile
//   headTilt rad (+ nose up), headTurn -1..1 (a glance), headX / headY, earsBack 0..1, tailLift rad, tailCurl -1..1
//   turn 0..1      the head swings through the FRONT view (0.5: looking straight at us) to the other side (1)
//   expressions (weights): smug (happy crescent eyes glancing sideways, a bigger smile, chin up), bliss (eyes closed in
//                  delight, nose up), surprise (round eyes, a little 'o'), kind (soft eyes, gentle smile), sleepy
//   sniff, lookUp, heart, wave (waveRate), bow (PHASE ~2.4 s), catch (PHASE ~1.6 s, snap at 0.42), cheese, munch
//   (munchRate), lick (PHASE ~1.2 s), nod (PHASE ~1 s)
//   walk (cycles) + walkAmt 0..1, trot 0..1 (0 = four-beat walk, 1 = a bouncy little trot)
//   sit 0..1       sit down (paws re-place themselves with small lifted steps; not `planted` while 0 < sit < 1)
//   lie 0..1       lie down;  curl 0..1  curled asleep: a round bun, the tail wrapped over his nose;  sleep 0..1
//   ---- Rufus (The Dove and the Ant); all default 0, so the fox above is unchanged
//   upright 0..1   reared up about the hips on his hind legs (knees forward, hocks back), front paws curled at the chest
//   holdNet 0..1   upright, the butterfly net held across his chest in BOTH front paws (drawn by the rig while > 0.5)
//   sneak 0..1     with walk/walkAmt: a tiptoe sneak (high careful steps, up on his toes, crouched, a sly look); works
//                  upright with the net (the hind legs walk, the front paws keep the net) or on all fours
//   fling PHASE    (~0.9 s, with holdNet): wind up (net behind his head), throw at 0.3, the net flies and lands by 0.78
//                  at NET_REST; fling >= 1: thrown (the rig no longer draws it: drawNet it at NET_REST yourself)
//                  netOwn: true = the rig stops drawing the net at the release (FL_REL): fly it yourself from netAt(...)
//                  sampled just before the release, e.g. into a bush
//   admire 0..1    looks proudly back over his shoulder at his lifted, fluffed tail (smug crescent eyes)
//   ouch 0..1      (+ hopRate, default 2.6) hopping on the far hind paw, holding the near one up in both front paws;
//                  eyes squeezed shut (> <), a round 'o' (comic, never hurt)
//   rubToe 0..1    with sit: the near hind leg stretched out in front, the near front paw rubbing the toe, rueful
//   wistful 0..1   looking up and away, soft open eyes, a small smile (lookUp + happy/kind for a happy look up)
//   fox.netAt(poseFn, t, o) / fox.net(st, o) -> { x0, y0, x1, y1, r, lying, swing } | null: the net's stick (butt ->
//                  hoop end) in caller coordinates;  drawNet(g, x0, y0, x1, y1, r, { lying, swing }) draws the prop
import { wash, pool, ellipse, smooth, bbox, sprite, drawSprite, shadeEdge, glaze, furEdge, rgba, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, rng } from '../watercolor.js';
import { PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, ik2, rot, on, bendStrips } from './rig3.js';

const FUR = '#de8442', LIGHTC = '#f0a868', CREAM = '#f7ead2', SOCK = '#5e3a2a', SOCK_L = '#7a5040', SHADOW = '#8a4320', NOSEC = '#3a241c';
const PINK = '#ec8a80', EARIN = '#f4dcc0';
export const FOX3_COLORS = { fur: FUR, light: LIGHTC, white: CREAM, cream: CREAM, sock: SOCK, shadow: SHADOW };

// ---------------------------------------------------------------- body landmarks (standing, internal: facing RIGHT)
// one soft ring: [x, y, under] (under: belly points, which breathe and flatten on the ground)
const BODY = [[52, -194, 0], [18, -200, 0], [-22, -199, 0], [-62, -192, 0], [-94, -178, 0], [-114, -154, 0], [-120, -122, 0], [-110, -92, 0.3],
  [-84, -70, 1], [-44, -62, 1], [-2, -62, 1], [38, -68, 1], [70, -86, 0.6], [92, -114, 0], [98, -148, 0], [84, -178, 0]];
const SJ = [54, -116], HJ = [-74, -120];
const TAIL_ROOT = [-106, -150], TAIL_N = 18, TAIL_L = 290;
const H0 = [100, -254];
const LEGS = [['hindFar', [HJ[0] + 10, HJ[1] - 3], -60, true, false], ['foreFar', [SJ[0] + 8, SJ[1] - 3], 68, false, false],
  ['hindNear', HJ, -76, true, true], ['foreNear', SJ, 56, false, true]];
const OFF_WALK = { hindNear: 0, foreNear: 0.25, hindFar: 0.5, foreFar: 0.75 }, OFF_TROT = { hindNear: 0, foreFar: 0.03, hindFar: 0.5, foreNear: 0.53 };
const FORE = { up: 46, lo: 44, can: 14 }, HIND = { up: 44, lo: 36, foot: 28 }, BALL = 13;
const FORE_W = [52, 46, 42, 38, 36], HIND_W = [62, 50, 42, 38, 36, 36];
export const STRIDE = 112;
const LIFT = 17;
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
const duty = (trot) => lerp(0.72, 0.52, trot);
function walkPaw(q, D) { q = fr(q); const c = D / 2; if (q < D) return [-STRIDE * (q - c), 0, 0]; const u = (q - D) / (1 - D), s = Math.sin(Math.PI * u); return [-STRIDE * c + STRIDE * D * easeInOut(u), LIFT * s ** 0.8, s]; }
const LIE_FORE = 150, LIE_HIND = -60, LIE_DROP = 54;
export const SIT_STEP = 30, SIT_HSTEP = 40;
const SIT_PAW_Y = -46;
const SIT_A = -1.36, SIT_C = 0.95, SIT_HX = 128, SIT_HY = -50;
// semi-upright: reared up about the hips (net, hop); the head comes forward over the chest
const UP_A = -0.95, UP_HX = 150, UP_HY = 70;
// the net: the paws hold the stick here (relative to the shoulder); a fling releases it at FL_REL and it lands at NET_REST
const GRIP_N = [34, 62], GRIP_F = [98, 40], NET_BUTT = 60, NET_HEAD = 150, NET_R = 54, FL_REL = 0.3, FL_LAND = 0.78;
export const NET_REST = { x0: -150, y0: -10, x1: -364, y1: -18, r: NET_R }; // caller coordinates (facing left) after a fling
const SIT_DROP = (() => { let m = -1e9; for (const [x, y] of BODY) { const c = Math.cos(SIT_A), sn = Math.sin(SIT_A), dx = (x - HJ[0]) * SIT_C, dy = y - HJ[1]; m = Math.max(m, HJ[1] + dx * sn + dy * c); } return -m - 2; })();

// ---------------------------------------------------------------- the head: a sphere with a button muzzle (units of HR)
const HR = 100, HSX = 1.07, HSY = 0.95, YAW0 = 0.8, HSC = 1;
// a storybook 3/4: the button muzzle turns with the full yaw, the face (eyes, cheeks, cream) with about half of it and
// the ears with a third, so the face fills the head (as in design A) and the front view (yaw 0) stays exact
const FACE_K = 0.5, EAR_K = 0.5;
function proj(v, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: HSX * HR * (v[0] * c + v[2] * s), y: HSY * HR * v[1], z: HR * (-v[0] * s + v[2] * c) }; }
const sph = (a, e, r = 1) => [r * Math.sin(a) * Math.cos(e), r * Math.sin(e), r * Math.cos(a) * Math.cos(e)];
const MZ_C = [0, 0.27, 0.98], MZ_R = [0.3, 0.22, 0.44]; // the button muzzle: an ellipsoid low on the front of the face
const NOSE3 = [0, 0.19, 1.38], MOUTH3 = [0, 0.45, 1.25];
// the cream face: its upper edge on the sphere (e as a function of azimuth): under the eyes, a little orange
// bridge dipping down to the muzzle, sweeping down past the cheeks
const maskE = (a) => 0.1 + 0.05 * Math.exp(-((a / 0.2) ** 2)) + 0.3 * clamp((Math.abs(a) - 0.75) / 0.9) ** 1.2;
const PAW = smooth([[-17, -3], [-15, -12], [-2, -15], [13, -14], [23, -8], [26, 1], [23, 9], [13, 13], [-6, 13], [-17, 8]]);
// the tail, painted straight along +x (root at 0): a huge soft brush, widest past the middle, a round white tip
const TAILW = (u) => (u < 0.7 ? lerp(22, 58, ease(u / 0.55)) : 58 * Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.305) ** 2)) ** 0.85);
const TAIL_GROUND = -40;

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 0.95, smile: 0.6 };
const PHASES = new Set(['walk', 'bow', 'catch', 'lick', 'nod', 'fling']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const curl = clamp(v('curl'));
  const P = { bx: 0, by: 0, pitch: 0, hb: 0, sb: 0, bsx: 0, br: 0, dropF: 0, dropR: 0, bowA: 0,
    hx: v('headX'), hy: v('headY'), ha: v('headTilt'), turn: clamp(v('turn')), hturn: v('headTurn'),
    eye: v('eye'), happy: v('happy'), big: v('eyeBig'), crescent: 0, glance: 0,
    mouth: v('mouth'), smile: v('smile'), cheek: 0, tongue: -1, tongueK: 0, sniff: 0, earBack: v('earsBack'), earUp: 0, twN: 0, twF: 0,
    tLift: v('tailLift'), tCurl: v('tailCurl'), tSw: 0, tTw: 0, tWrap: 0, tLie: 0, tSweep: 0,
    lie: Math.max(clamp(v('lie')), curl), curl: ease(curl), sitK: ease(clamp(v('sit'))), sleep: Math.max(clamp(v('sleep')), curl),
    wa: clamp(v('walkAmt')), trot: clamp(v('trot')), arm: 0, armT: [0, 0], armPa: 0, armPp: 0, armHint: 0, armHead: 0, cheese: clamp(v('cheese')) };
  const smug = clamp(v('smug')), bliss = clamp(v('bliss')), sur = clamp(v('surprise')), kind = clamp(v('kind')), slp = clamp(v('sleepy'));
  const sniff = clamp(v('sniff')), look = clamp(v('lookUp')), heart = clamp(v('heart')), wave = clamp(v('wave')), munch = clamp(v('munch'));
  const bow = v('bow'), cat = v('catch'), lick = v('lick'), nod = v('nod');
  // Rufus (The Dove and the Ant): the net, the sneak, the tail, the toe
  const hold = clamp(v('holdNet')), sneak = clamp(v('sneak')), adm = clamp(v('admire')), ouch = clamp(v('ouch')), rub = clamp(v('rubToe')), wist = clamp(v('wistful')), fling = v('fling');
  const flU = fling > 0 && fling < 1 ? fling : 0;
  Object.assign(P, { upK: ease(Math.max(clamp(v('upright')), hold, ouch)), hold, sneak, adm, ouch, rub, flU, flung: fling >= 1, hopY: 0, netOwn: !!st.netOwn });
  const busy = clamp(Math.max(P.wa * 0.6, on(bow), on(cat), munch, P.sleep, sniff * 0.7, look * 0.6, adm * 0.7, ouch, rub * 0.8, hold * 0.4, wist * 0.5, on(fling)));
  const life = clamp(v('life')) * (1 - busy);
  // idle life
  const g1 = glance(t, 3.2, 4, 0.7), g2 = glance(t + 1.3, 4.4, 8, 0.9);
  P.ha += life * 0.05 * g1; P.hturn += life * 0.3 * g2; P.hx += life * 3 * g1; P.hy += life * 2 * g2;
  const bl = event(t, 4.3, 0.4, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.4;
  const tN = event(t + 2, 5.1, 0.35, 5), tF = event(t + 4.1, 6.7, 0.35, 9);
  if (tN >= 0) P.twN += Math.sin(Math.PI * tN) * Math.sin(tN * TAU * 2) * 0.25;
  if (tF >= 0) P.twF += Math.sin(Math.PI * tF) * Math.sin(tF * TAU * 2) * 0.25;
  P.tSw = Math.sin(t * TAU * 0.17) + 0.4 * Math.sin(t * TAU * 0.29 + 1);
  const tt = event(t + 1, 5.9, 0.9, 17); if (tt >= 0) P.tTw += Math.sin(Math.PI * tt) * (1 - P.sleep * 0.6);
  // gait: a plush little walk, or a bouncy trot; the big head stays nearly level (it bobs gently, it never nods hard)
  if (P.wa > 0) {
    const ph = v('walk'), wa = P.wa, tr = P.trot, w1 = 1 - tr;
    P.hb = -wa * (w1 * 3 * Math.cos(2 * TAU * (ph - 0.36)) + tr * 6 * Math.cos(2 * TAU * (ph - 0.27)));
    P.sb = -wa * (w1 * 3 * Math.cos(2 * TAU * (ph - 0.11)) + tr * 6 * Math.cos(2 * TAU * (ph - 0.3)));
    P.by -= wa * tr * 4 * Math.max(0, Math.cos(2 * TAU * (ph - 0.28)));
    P.bsx = wa * 3 * Math.sin(TAU * ph);
    P.hy += wa * (2 + w1 * 2 * Math.cos(2 * TAU * (ph - 0.78)) + tr * 2.5 * Math.cos(2 * TAU * (ph - 0.35))); P.hx += wa * 6; P.ha += wa * 0.03 * Math.sin(2 * TAU * ph);
    P.tSw += wa * (0.5 * Math.sin(TAU * ph + 1) + tr * 0.3 * Math.sin(2 * TAU * ph)); P.tLift += wa * (0.1 + tr * 0.15);
  }
  // sitting: the hind end down, the big head up over the chest, the tail wrapped round the paws
  if (P.sitK > 0) { const k = P.sitK; P.hx += SIT_HX * k; P.hy += SIT_HY * k; P.tWrap = Math.max(P.tWrap, 0.9 * k); }
  // lying: the hind end first, then the front
  P.lieR = ease(clamp(P.lie / 0.6)); P.lieF = ease(clamp((P.lie - 0.4) / 0.6));
  P.dropR = LIE_DROP * P.lieR; P.dropF = LIE_DROP * P.lieF; P.tLie = P.lieR;
  P.hy += P.lieF * 34 - 10 * P.lieR * (1 - P.lieF); P.hx += P.lieF * 10;
  // expressions (no brows anywhere: the eyes and the smile do it)
  if (smug > 0) { P.crescent = Math.max(P.crescent, smug); P.glance += smug; P.smile = lerp(P.smile, 1, smug); P.ha += 0.07 * smug; P.hturn += 0.12 * smug; P.earBack += 0.08 * smug; }
  if (bliss > 0) { P.happy = Math.max(P.happy, bliss); P.smile = lerp(P.smile, 1, bliss); P.ha += 0.18 * bliss; P.earBack += 0.15 * bliss; P.cheek += 0.4 * bliss; }
  if (sur > 0) { P.big += sur; P.mouth = Math.max(P.mouth, 0.3 * sur); P.smile = lerp(P.smile, 0.15, sur); P.earUp += sur; P.eye = lerp(P.eye, 1, sur); P.ha += 0.04 * sur; }
  if (kind > 0) { P.crescent = Math.max(P.crescent, 0.45 * kind); P.smile = lerp(P.smile, 0.85, kind); P.ha -= 0.04 * kind; P.earBack += 0.1 * kind; P.cheek += 0.3 * kind; }
  if (slp > 0) { P.eye *= 1 - 0.55 * slp; P.smile = lerp(P.smile, 0.5, slp); P.earBack += 0.25 * slp; P.ha -= 0.05 * slp; }
  if (look > 0) { P.ha += 0.5 * look; P.hx -= 8 * look; P.hy -= 8 * look; }
  if (sniff > 0) { const b = Math.max(0, Math.sin(t * TAU * 4.4)) ** 2 * (0.55 + 0.45 * Math.sin(t * TAU * 0.8));
    P.sniff = sniff * b; P.ha += sniff * (0.2 + 0.04 * b); P.hy -= sniff * (3 + 3 * b); P.hx += sniff * 3 * b; P.eye *= 1 - 0.5 * sniff; P.smile = lerp(P.smile, 0.75, sniff); P.br += 1.2 * sniff * b; }
  if (heart > 0) { P.arm = Math.max(P.arm, heart); P.armT = [44, 122]; P.armHead = 1; P.armPa = -2.6; P.armPp = -2.0; P.armHint = 0.4; P.ha += 0.04 * heart; }
  if (wave > 0) { const w = Math.sin(t * TAU * (st.waveRate ?? 1.6)), k = wave, f = k / Math.max(1e-6, P.arm + k);
    P.armT = L2(P.armT, [152 + 6 * w, -72 + 4 * w], f); P.armHead = lerp(P.armHead || 0, 1, f); P.armPa = lerp(P.armPa, Math.PI - 0.1 - 0.25 * w, f);
    P.armPp = lerp(P.armPp, -1.4 + 0.3 * w, f); P.armHint = lerp(P.armHint, 1, f); P.arm = Math.max(P.arm, k); P.waveK = f * k;
    P.smile = lerp(P.smile, 0.95, k); P.turn = clamp(P.turn + 0.2 * k); P.ha += 0.04 * k * w; }
  if (munch > 0) { const ph = t * TAU * (st.munchRate ?? 2.3), c = Math.max(0, Math.sin(ph));
    P.mouth = Math.max(P.mouth, munch * (0.05 + 0.25 * c)); P.cheek += munch * (0.6 + 0.4 * Math.sin(ph + 1)); P.happy = Math.max(P.happy, 0.95 * munch); P.smile = lerp(P.smile, 0.85, munch);
    P.hy += munch * 2.5 * c; P.ha += munch * (0.05 - 0.03 * c); P.earBack += 0.12 * munch; }
  if (P.cheese > 0) P.mouth = Math.max(P.mouth, 0.14 * P.cheese);
  // a cute little bow (phase): paw to the heart, a dip with a flourish of the paw, the tail swept up high
  if (bow > 0 && bow < 1) { const u = bow, dip = key(u, [[0, 0], [0.12, 0.05], [0.34, 1], [0.62, 1], [0.94, 0]]);
    P.bowA += 0.26 * dip; P.ha -= 0.32 * dip; P.hy += 18 * dip; P.hx += 10 * dip;
    P.happy = Math.max(P.happy, 0.9 * key(u, [[0.2, 0], [0.34, 1], [0.66, 1], [0.84, 0]])); P.smile = lerp(P.smile, 1, bell(u, 0, 1)); P.earBack += 0.25 * dip;
    const ak = key(u, [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]), sw = key(u, [[0.24, 0], [0.42, 1], [0.6, 1], [0.8, 0]]);
    P.armT = L2(P.armT, L2([26, 30], [92, 34], sw), ak / Math.max(1e-6, P.arm + ak)); P.armPa = lerp(P.armPa, lerp(-2.6, 0.9, sw), ak); P.armPp = lerp(P.armPp, lerp(-2.0, 0.2, sw), ak);
    P.armHint = lerp(P.armHint, 0.4 - 0.4 * sw, ak); P.armHead = lerp(P.armHead, 0, ak / Math.max(1e-6, P.arm + ak)); P.arm = Math.max(P.arm, ak);
    P.tSweep = key(u, [[0, 0], [0.3, 1], [0.6, 1], [0.92, 0]]); P.tSw += 1.6 * Math.sin(Math.PI * clamp((u - 0.1) / 0.8)) * Math.cos(u * TAU * 0.9); }
  // catching the cheese (phase): look up, mouth open, snap at 0.42, a little bounce, pleased
  if (cat > 0 && cat < 1) { const u = cat;
    const up = key(u, [[0, 0], [0.28, 1], [0.42, 1], [0.5, 0.35], [0.72, 0.2], [1, 0]]);
    P.ha += 0.45 * up; P.hy -= 10 * bell(u, 0.1, 0.44); P.hx -= 4 * up;
    P.mouth = Math.max(P.mouth, key(u, [[0, 0], [0.14, 0.2], [0.3, 0.9], [0.405, 0.9], [0.44, 0.14], [1, 0.14]]));
    P.big += bell(u, 0.04, 0.42); P.earUp += bell(u, 0.05, 0.5);
    P.by += 4 * bell(u, 0.42, 0.62); P.hy += 8 * bell(u, 0.42, 0.62);
    P.happy = Math.max(P.happy, key(u, [[0.48, 0], [0.6, 0.9], [0.86, 0.9], [1, 0]])); P.smile = lerp(P.smile, 1, bell(u, 0.45, 1)); P.tTw += bell(u, 0.45, 0.9); }
  if (lick > 0 && lick < 1) { const u = lick, k = bell(u, 0.02, 0.98);
    P.tongue = key(u, [[0.1, 0], [0.8, 1]]); P.tongueK = clamp(bell(u, 0.04, 0.96) * 1.6); P.mouth = Math.max(P.mouth, 0.15 * k); P.happy = Math.max(P.happy, 0.9 * k); P.smile = lerp(P.smile, 1, k); P.ha += 0.06 * k; }
  if (nod > 0 && nod < 1) { const u = nod; P.ha -= 0.16 * bell(u, 0, 0.5) + 0.11 * bell(u, 0.5, 1); P.hy += 5 * bell(u, 0, 0.5) + 3 * bell(u, 0.5, 1);
    P.happy = Math.max(P.happy, 0.8 * bell(u, 0, 1)); P.smile = lerp(P.smile, 1, bell(u, 0, 1)); }
  // semi-upright (holding the net, hopping): reared up about the hips, the big head over the chest
  if (P.upK > 0) { const k = P.upK; P.hx += UP_HX * k; P.hy += UP_HY * k; P.by += 10 * k; P.tLift += 0.25 * k; }
  // tiptoe sneak: crouched, ears pricked, a sly sideways look, the brush held low and still
  if (sneak > 0) { P.by += 6 * sneak; P.crescent = Math.max(P.crescent, 0.35 * sneak); P.glance += 0.5 * sneak; P.smile = lerp(P.smile, 0.8, sneak);
    P.earUp += 0.6 * sneak; P.ha -= 0.04 * sneak; P.tSw *= 1 - 0.6 * sneak; P.tLift -= 0.15 * sneak; }
  // admire: looks proudly back over his shoulder at his own fine tail, which he lifts and fluffs
  if (adm > 0) { P.turn = lerp(P.turn, 1, adm); P.hx -= 54 * adm; P.hy -= 6 * adm; P.ha += 0.1 * adm; P.pitch -= 0.05 * adm;
    P.crescent = Math.max(P.crescent, 0.8 * adm); P.smile = lerp(P.smile, 1, adm); P.cheek += 0.35 * adm; P.earBack += 0.1 * adm;
    P.tSweep = Math.max(P.tSweep, 0.5 * adm); P.tLift += 0.2 * adm; P.tSw += 0.5 * adm * Math.sin(t * TAU * 0.6); }
  // fling the net (phase): wind up, throw it up and away (released at FL_REL), arms flung wide, a startled face
  if (flU > 0) { const u = flU, k = bell(u, 0, 1);
    P.big += 0.8 * key(u, [[0.15, 0], [0.32, 1], [0.8, 1], [1, 0]]); P.mouth = Math.max(P.mouth, 0.45 * key(u, [[0.2, 0], [0.34, 1], [0.7, 0.6], [1, 0]]));
    P.earUp += k; P.ha += 0.12 * key(u, [[0.1, 0], [0.3, 1], [0.7, 0.4], [1, 0]]); P.hy -= 6 * bell(u, 0.15, 0.5); }
  // ouch: hopping on one hind paw, holding the other (pinched) one in both front paws; comic: eyes squeezed, a round 'o'
  if (ouch > 0) { const ph = t * (st.hopRate ?? 2.6), hop = Math.abs(Math.sin(Math.PI * ph)) ** 0.8;
    P.hopY = 20 * hop * ouch; P.by -= P.hopY; P.squeeze = ouch; P.mouth = Math.max(P.mouth, ouch * (0.4 + 0.15 * Math.sin(TAU * ph)));
    P.smile = lerp(P.smile, 0.1, ouch); P.earBack += 0.5 * ouch; P.cheek += 0.5 * ouch; P.ha += ouch * (0.12 + 0.05 * Math.sin(TAU * ph)); P.hy += 6 * ouch * hop;
    P.tTw += 0.8 * ouch * Math.sin(TAU * ph); P.tLift += 0.15 * ouch * hop; }
  // rub his toe (with sit): the near hind leg stretched out in front, one front paw rubbing the toe, a rueful little face
  if (rub > 0) { P.tWrap *= 1 - 0.85 * rub; P.ha -= 0.5 * rub; P.hx += 30 * rub; P.hy += 16 * rub; P.hturn -= 0.2 * rub; P.eye = lerp(P.eye, 0.6, rub); P.smile = lerp(P.smile, 0.15, rub);
    P.earBack += 0.3 * rub; P.cheek += 0.3 * rub; P.mouth = Math.max(P.mouth, 0.12 * rub); }
  // wistful: looking up and away, soft open eyes, a small sigh of a smile
  if (wist > 0) { P.ha += 0.4 * wist; P.hx -= 6 * wist; P.hy -= 6 * wist; P.eye = lerp(P.eye, 0.85, wist); P.big += 0.3 * wist; P.smile = lerp(P.smile, 0.25, wist);
    P.earBack += 0.3 * wist; P.cheek += 0.2 * wist; P.crescent *= 1 - wist; }
  // asleep / curled
  if (P.sleep > 0) { const k = ease(P.sleep);
    P.eye *= 1 - ease(P.sleep / 0.5); P.happy *= 1 - k; P.mouth *= 1 - k; P.smile = lerp(P.smile, 0.6, k); P.big *= 1 - k; P.crescent *= 1 - k; P.glance *= 1 - k;
    P.earBack = lerp(P.earBack, 0.4, k); P.tSw *= 1 - 0.8 * k; P.tTw *= 0.5; }
  if (P.curl > 0) { const k = P.curl;
    P.ha = lerp(P.ha, -0.04, k); P.turn = lerp(P.turn, 0.26, k); P.hturn *= 1 - k; P.tWrap = Math.max(P.tWrap, k); P.earBack = lerp(P.earBack, 0.45, k); }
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
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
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
// draw() into an offscreen layer, then lay it down fading in from a0 (transparent) to a1 (opaque)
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
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(FADE_C, 0, 0, Wd, Hd, X0, Y0, Wd, Hd); g.restore();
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

// ---- Rufus's hands: targets for the front paws (and the near hind paw) from the action weights (internal: facing right)
const flArms = (u) => ({ // the fling: wind back over his head, throw forward and up, arms flung wide, then down
  n: key(u, [[0, 0], [0.18, -1], [0.3, 1], [0.55, 1.4], [1, 0.4]]), up: key(u, [[0, 0], [0.18, 1], [0.32, 0.9], [0.55, 0.3], [1, 0]]) });
function foreTargets(raw, hipW, shW) {
  const T = { k: 0, n: null, f: null, w: 0, hk: 0, h: null, rk: 0, r: null };
  const S = (d) => [shW[0] + d[0], shW[1] + d[1]], mixQ = (a, b, t) => ({ B: L2(a.B, b.B, t), pa: lerp(a.pa, b.pa, t), pp: lerp(a.pp, b.pp, t), hint: L2(a.hint, b.hint, t) });
  const add = (w, k, n, f) => { if (w <= 1e-4) return; T.w += w; const a = w / T.w; T.n = T.n ? mixQ(T.n, n, a) : n; T.f = T.f ? mixQ(T.f, f, a) : f; T.k = Math.max(T.k, k); };
  const bob = 3 * Math.sin((raw.walkPhase || 0) * TAU * 2) * (raw.wa || 0);
  // reared up: the front paws curled up at the chest
  add(0.2 * raw.upK, raw.upK, { B: S([36, 58]), pa: 2.4, pp: 1.3, hint: [-0.2, 1] }, { B: S([54, 50]), pa: 2.4, pp: 1.3, hint: [-0.2, 1] });
  // holding the net: the stick across the chest, the far paw higher up it (the net is drawn while holdNet > 0.5)
  if (raw.hold > 0 && !raw.flung) { const f = flArms(raw.flU), wb = f.n < 0 ? -f.n : 0, th = Math.max(0, f.n);
    const gn = L2(L2(S([GRIP_N[0], GRIP_N[1] + bob]), S([-14, -20]), wb), S([112, -40]), Math.min(1, th)), gf = L2(L2(S([GRIP_F[0], GRIP_F[1] + bob]), S([8, -60]), wb), S([134, -20]), Math.min(1, th));
    const wide = clamp(th - 1) * 2.5;
    add(raw.hold, raw.hold, { B: L2(gn, S([70, 30]), wide), pa: lerp(2.3, 3.0, th), pp: lerp(-0.9, -1.6, th), hint: [-0.4, 1] }, { B: L2(gf, S([100, 10]), wide), pa: lerp(2.3, 3.0, th), pp: lerp(-1.1, -1.8, th), hint: [-0.4, 1] }); }
  // ouch: the near hind paw lifted up in front of his tummy, both front paws clutching it
  if (raw.ouch > 0) { const k = raw.ouch, Bh = [hipW[0] + 92, hipW[1] + 4 + 0.4 * raw.hopY];
    T.hk = k; T.h = { B: Bh, pa: 2.2, pp: -1.9 };
    add(3 * k, k, { B: [Bh[0] - 14, Bh[1] - 14], pa: 2.5, pp: -0.5, hint: [-0.3, 1] }, { B: [Bh[0] + 20, Bh[1] - 20], pa: 2.5, pp: -0.8, hint: [-0.3, 1] }); }
  // rub his toe (sitting): the near hind leg stretched out, the near front paw rubbing the toe
  if (raw.rub > 0) { const k = raw.rub, Bh = [hipW[0] + 168, -BALL - 4], q = Math.sin((raw.tt || 0) * TAU * 2.2);
    T.hk = Math.max(T.hk, k); T.h = { B: Bh, pa: 1.45, pp: -1.0 };
    T.rk = k; T.r = { B: [Bh[0] - 6 + 9 * q, Bh[1] - 26 - 3 * Math.abs(q)], pa: 1.9, pp: 0.6 + 0.2 * q }; }
  return T;
}
// where the net is: [butt, head-of-stick] (internal: facing right), or null
function netPose(Rg) {
  const raw = Rg.raw, L = Rg.legs;
  if (raw.flung) return null;
  if (raw.flU >= FL_REL && raw.hold > 0) { // flying, then lying where it landed (NET_REST, mirrored to internal)
    if (raw.netOwn) return null;   // the caller flies and draws the net itself after the release (netOwn: true)
    const u = clamp((raw.flU - FL_REL) / (FL_LAND - FL_REL)), u2 = clamp((raw.flU - FL_LAND) / (1 - FL_LAND));
    const r0 = Rg.net0 || { b: [40, -200], j: [130, -380] }, c0 = L2(r0.b, r0.j, 0.5), a0 = ang(r0.b, r0.j);
    const rb = [-NET_REST.x0, NET_REST.y0], rj = [-NET_REST.x1, NET_REST.y1], cL = L2(rb, rj, 0.5), aL = ang(rb, rj);
    const c = [lerp(c0[0], cL[0], u), lerp(c0[1], cL[1], u) - 260 * 4 * u * (1 - u) - 10 * Math.sin(Math.PI * u2) * (1 - u2)], a = lerp(a0, aL + TAU, ease(u));
    const hl = (NET_BUTT + NET_HEAD) / 2, d = [Math.cos(a), Math.sin(a)];
    return { b: [c[0] - d[0] * hl, c[1] - d[1] * hl], j: [c[0] + d[0] * hl, c[1] + d[1] * hl], r: NET_R, lying: ease(u), swing: 0.4 * Math.sin(u * 9) * (1 - u) };
  }
  if (!(raw.hold > 0.5)) return null;
  const n = L.foreNear.B, f = L.foreFar.B, dd = Math.hypot(f[0] - n[0], f[1] - n[1]) || 1, d = [(f[0] - n[0]) / dd, (f[1] - n[1]) / dd];
  return { b: [n[0] - d[0] * NET_BUTT, n[1] - d[1] * NET_BUTT], j: [f[0] + d[0] * NET_HEAD, f[1] + d[1] * NET_HEAD], r: NET_R, lying: 0, swing: 0.15 * Math.sin((raw.tt || 0) * 2.4) };
}

// the butterfly net (prop): a long stick from (x0, y0) to (x1, y1), the round hoop on past (x1, y1) along the stick
// (radius r) and a soft mesh bag hanging from it. o.lying 0..1 (on the ground: the bag flops flat), o.swing (bag sway, rad)
export function drawNet(g, x0, y0, x1, y1, r = NET_R, o = {}) {
  const a = Math.atan2(y1 - y0, x1 - x0), d = [Math.cos(a), Math.sin(a)], hc = [x1 + d[0] * r, y1 + d[1] * r];
  const ly = clamp(o.lying || 0), sw = o.swing || 0, ry = r * lerp(0.42, 0.3, ly);
  const A = [hc[0] - d[0] * r * 0.92, hc[1] - d[1] * r * 0.92], Bp = [hc[0] + d[0] * r * 0.92, hc[1] + d[1] * r * 0.92];
  const dep = r * lerp(1.5, 0.45, ly), bot = [hc[0] + Math.sin(sw) * dep + ly * d[0] * r * 0.9 * Math.sign(d[0] || 1), hc[1] + Math.cos(sw) * dep];
  const bag = smooth([A, L2(A, bot, 0.55), [bot[0], bot[1]], L2(Bp, bot, 0.55), Bp, [hc[0], hc[1] - ry * 0.3]], true, 4);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); path(g, bag); g.fillStyle = 'rgba(250,246,236,0.6)'; g.fill(); g.clip();
  g.strokeStyle = 'rgba(120,104,88,0.5)'; g.lineWidth = 1;
  for (let k = -8; k <= 8; k++) { g.beginPath(); g.moveTo(hc[0] + k * 11 - 50, hc[1] - 20); g.lineTo(hc[0] + k * 11 + 50, hc[1] + r * 2.2); g.moveTo(hc[0] + k * 11 + 50, hc[1] - 20); g.lineTo(hc[0] + k * 11 - 50, hc[1] + r * 2.2); g.stroke(); }
  g.restore();
  penLine(g, bag, { closed: true, color: '#6a5a4a', w: 1.6, alpha: 0.7 });
  // the stick: honey wood, ink each side
  g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = '#b08850'; g.lineWidth = 5.5; g.stroke();
  g.strokeStyle = 'rgba(255,236,200,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0 + d[1] * 1.5, y0 - d[0] * 1.5); g.lineTo(x1 + d[1] * 1.5, y1 - d[0] * 1.5); g.stroke();
  // the hoop: a ring in line with the stick
  g.save(); g.translate(hc[0], hc[1]); g.rotate(a);
  g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 7; g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 7); g.stroke();
  g.strokeStyle = '#9a7444'; g.lineWidth = 4; g.stroke();
  g.restore(); g.restore();
}

export function makeFox3(res = 2, seed = 5) {
  const s = (n) => seed * 100 + n;
  // ---- painted once
  const COATBOX = [[-200, -300], [240, -300], [240, 60], [-200, 60]];
  const coat = sprite(bbox(COATBOX), res, (g) => {
    g.fillStyle = PAPER; g.fillRect(-220, -320, 480, 400);
    wash(g, COATBOX, { color: FUR, opacity: 0.95, seed: s(10), layers: 24, edge: 0 });
    looseWash(g, COATBOX, '#d97c3c', { opacity: 0.35, seed: s(16), shift: 4, reserves: 0 });
    blooms(g, COATBOX, ['#eb9a5a', '#cc6a30', '#f0b070', '#d77a3a', LIGHTC], { n: 36, size: 0.06, seed: s(11), alpha: 0.32 });
    soften(g, 1.3 * res);
    hatch(g, COATBOX, { color: '#a85020', count: 900, len: 8, width: 0.8, alpha: 0.3, seed: s(13), dir: () => Math.PI * 1.05, curve: 0.15 });
  }, { seed: s(14), grain: 0.12 });
  const FIELD = [[-150, -150], [150, -150], [150, 150], [-150, 150]];
  const field = (col, sd, hcol, n = 300) => sprite(bbox(FIELD), res, (g) => {
    g.fillStyle = col; path(g, FIELD); g.fill();
    looseWash(g, FIELD, mix(col, '#2a1a12', 0.05), { opacity: 0.5, seed: s(sd), shift: 3, reserves: 0 });
    blooms(g, FIELD, [col, mix(col, '#2a1a12', 0.1), mix(col, '#ffffff', 0.3)], { n: 14, size: 0.08, seed: s(sd + 1), alpha: 0.28 });
    soften(g, res);
    hatch(g, FIELD, { color: hcol, count: n, len: 6, width: 0.6, alpha: 0.3, seed: s(sd + 2), dir: () => Math.PI * 1.05 });
  }, { seed: s(sd + 3), grain: 0.12 });
  const furF = field(FUR, 30, '#a85020'), whiteF = field(CREAM, 34, '#c4b094', 120), earF = field(EARIN, 38, '#c4b094', 60);
  const pawSpr = (far) => sprite(bbox(PAW), res, (g) => {
    const col = far ? mix(SOCK, '#000000', 0.15) : SOCK;
    wash(g, PAW, { color: col, opacity: 0.97, under: PAPER, seed: s(far ? 46 : 45) });
    if (!far) glaze(g, PAW, 2, -7, 12, 4, SOCK_L, 0.8);
    penLine(g, PAW, { closed: true, w: 1.8, alpha: 0.75, seed: s(47) });
    for (const x of [10, 17]) penLine(g, [[x - 1, 12], [x + 1, 7], [x - 1, 3]], { w: 1.1, alpha: 0.4, color: '#c9b8a8' });
  }, { granulate: false });
  const paw = pawSpr(false), pawFar = pawSpr(true);
  // the plush haunch: a round thigh painted along +x (the femur), centred at 0
  const HAUNCH = ellipse(0, 0, 54, 48, 30);
  const haunch = sprite(bbox(HAUNCH), res, (g) => {
    g.fillStyle = PAPER; path(g, HAUNCH); g.fill();
    g.fillStyle = mix(PAPER, FUR, 0.8); path(g, HAUNCH); g.fill();
    looseWash(g, HAUNCH, FUR, { opacity: 0.85, seed: s(40), shift: 3, reserves: 1 });
    blooms(g, HAUNCH, ['#eb9a5a', '#cc6a30', '#f0b070'], { n: 5, seed: s(41), alpha: 0.25 });
    glaze(g, HAUNCH, -14, -18, 30, 20, '#f6b47a', 0.55);
    shadeEdge(g, HAUNCH, { color: SHADOW, alpha: 0.3, width: 18, dx: 6, dy: 8 });
    soften(g, res);
    hatch(g, HAUNCH, { color: '#a85020', count: 50, len: 7, width: 0.7, alpha: 0.35, seed: s(42), dir: () => Math.PI * 0.6 });
  }, { seed: s(43), grain: 0.12 });
  // the tail: a huge soft brush painted along +x
  const TAILS = (() => { const top = [], lo = [], r = rng(s(50)); for (let i = 0; i <= 40; i++) { const u = i / 40, x = u * TAIL_L * 1.04 - 10, w = TAILW(u) + (u > 0.1 && u < 0.98 ? r.range(-2, 2) : 0);
    top.push([x, -w]); lo.push([x, w * 0.94]); } return smooth(top.concat(lo.reverse()), true, 3); })();
  const TIP = smooth([[TAIL_L * 0.86, -70], [TAIL_L * 0.8, -40], [TAIL_L * 0.77, -14], [TAIL_L * 0.76, 6], [TAIL_L * 0.79, 28], [TAIL_L * 0.84, 50], [TAIL_L * 0.9, 70], [TAIL_L * 1.2, 70], [TAIL_L * 1.2, -70]]);
  const tailS = sprite(bbox(TAILS), res, (g) => {
    g.fillStyle = PAPER; path(g, TAILS); g.fill();
    g.fillStyle = mix(PAPER, FUR, 0.8); path(g, TAILS); g.fill();
    looseWash(g, TAILS, FUR, { opacity: 0.88, seed: s(51), shift: 3, reserves: 1 });
    blooms(g, TAILS, ['#eb9a5a', '#cc6a30', '#f0b070', '#d77a3a'], { n: 8, seed: s(52), alpha: 0.3 });
    g.save(); path(g, TAILS); g.clip();
    glaze(g, TAILS, TAIL_L * 0.45, -34, TAIL_L * 0.4, 18, '#c0622c', 0.3);
    glaze(g, TAILS, TAIL_L * 0.45, 20, TAIL_L * 0.4, 16, LIGHTC, 0.5);
    wash(g, TIP, { color: CREAM, opacity: 1, under: CREAM, seed: s(53), edge: 0.1 });
    g.restore();
    shadeEdge(g, TAILS, { color: SHADOW, alpha: 0.3, width: 26, dy: -10 });
    soften(g, 1.1 * res);
    hatch(g, TAILS, { color: '#a85020', count: 200, len: 10, width: 0.8, alpha: 0.35, seed: s(54), dir: () => 0.06, density: (x) => clamp(1.2 - x / (TAIL_L * 0.76)) });
    furEdge(g, TAILS, { color: FUR, count: 150, len: 11, width: 1.8, alpha: 0.7, seed: s(56), skip: (x) => x > TAIL_L * 0.78 });
    furEdge(g, TAILS, { color: CREAM, count: 60, len: 12, width: 2.2, alpha: 0.95, seed: s(57), skip: (x) => x < TAIL_L * 0.8 });
    penLine(g, TAILS, { closed: true, w: 2.2, alpha: 0.75, seed: s(58), weight: (t) => 0.35 + 0.8 * Math.max(0, Math.sin(t * TAU * 3 + 0.5)) });
  }, { seed: s(59), grain: 0.12 });

  // ---------------------------------------------------------------- the rig
  function bodyAngle(P) { return SIT_A * P.sitK + UP_A * (P.upK || 0) + P.bowA + P.pitch; }
  function bodyPt(P, p, under = 0) {
    const wF = clamp((p[0] - HJ[0]) / (SJ[0] - HJ[0]));
    let x = p[0], y = p[1] + lerp(P.dropR, P.dropF, wF) + lerp(P.hb, P.sb, wF);
    if (P.curl > 0) { const k = P.curl; x = lerp(x, -14 + (x + 14) * 0.7, k); if (!under) y -= k * 16 * Math.max(0, 1 - ((x + 14) / 120) ** 2) + k * Math.max(0, P.br) * 1.5; }
    if (P.sitK > 0) { const k = P.sitK;
      if (!under) y -= k * 8 * Math.max(0, 1 - ((x + 10) / 120) ** 2);
      x = lerp(x, HJ[0] + (x - HJ[0]) * SIT_C, k); }
    if (under) { const u = Math.max(0, under); x += P.bsx * u; y += P.br * 1.5 * u;
      const lk = lerp(P.lieR, P.lieF, wF); y = lerp(y, Math.min(y, -4 - (1 - u) * 8), lk); }
    if (P.sitK > 0 || P.upK > 0) { [x, y] = rot2([x, y], HJ, SIT_A * P.sitK + UP_A * (P.upK || 0)); y += SIT_DROP * P.sitK; }
    if (P.bowA) { const hj = [HJ[0], HJ[1] + SIT_DROP * P.sitK]; [x, y] = rot2([x, y], hj, P.bowA); }
    return [x + P.bx, y + P.by];
  }
  function legsSolve(raw, pb) {
    const out = {}, D = duty(raw.trot), FT = foreTargets(raw, bodyPt(pb, HJ), bodyPt(pb, SJ)); raw.gripK = FT.k;
    for (const [name, root0, px, hind, near] of LEGS) {
      const off = lerp(OFF_WALK[name], OFF_TROT[name], raw.trot);
      let [dx, lift, sw] = walkPaw((raw.walkPhase || 0) + off, D);
      if (raw.sneak > 0) lift *= 1 + 1.4 * raw.sneak;   // tiptoe: high, careful steps
      const stand = 1 - clamp(raw.wa || 0), su = clamp((stand - off * 0.5) / 0.5);
      if (su > 0) { const d0 = Math.abs(dx); dx *= 1 - easeInOut(su); if (su < 1) { lift += 10 * Math.sin(Math.PI * su) * clamp(d0 / 8); sw = Math.max(sw, 0.5 * Math.sin(Math.PI * su) * clamp(d0 / 8)); } }
      const kH = hind ? raw.lieR : raw.lieF, kS = hind ? raw.sitK * (1 - raw.lieR) : 0;
      const R = bodyPt(pb, [root0[0] + clamp(dx * 0.1, -6, 6) * (1 - kH), root0[1]]);
      let B = [px + dx, -BALL - lift - (near ? 0 : 2)];
      let pa = hind ? 0.4 - 0.9 * (lift / LIFT) : 0.2 - 0.9 * sw;
      let pp = hind ? 0.3 * sw : 0.8 * sw;
      if (kS > 0) { pa = lerp(pa, 1.47, kS); pp = lerp(pp, 0, kS); B = [B[0] + SIT_HSTEP * kS, B[1] - 12 * Math.sin(Math.PI * kS)]; }
      const kF = hind ? 0 : raw.sitK * (1 - raw.lieF);
      // sitting: the front legs come straight down the chest, side by side, the paws standing on the wrapped tail
      if (kF > 0) { const Ts = [R[0] + (near ? SIT_STEP : SIT_STEP + 22), SIT_PAW_Y - (near ? 0 : 3)]; B = L2(B, Ts, kF); B = [B[0], B[1] - 14 * Math.sin(Math.PI * kF)]; }
      if (kH > 0) {
        const fb = hind ? [lerp(LIE_HIND, -30, raw.curl) + (near ? 0 : 10), -BALL + 2 - (near ? 0 : 2)] : [lerp(LIE_FORE, 70, raw.curl) + (near ? 0 : -14), -BALL - (near ? 0 : 2)];
        B = L2(B, fb, kH); pa = lerp(pa, 1.5, kH); pp = lerp(pp, 0, kH);
      }
      let planted = lift < 0.5 && raw.lie < 0.01 && (raw.sitK < 0.001 || raw.sitK > 0.999), hint = hind ? [1, 0.2] : [-1, 0.15];
      if (!hind && near && raw.arm > 0.001) {
        const S0 = L2(bodyPt(pb, SJ), raw.Hc || bodyPt(pb, SJ), raw.armHead || 0), k = raw.arm, T = [S0[0] + raw.armT[0], S0[1] + raw.armT[1]];
        B = L2(B, T, k); pa = lerp(pa, raw.armPa, k); pp = lerp(pp, raw.armPp, k);
        hint = L2(hint, [0.5, 1], raw.armHint * k); planted = false;
      }
      // tiptoe: up on the toes (hind hocks raised), the front paws curled as they lift
      if (hind && !near && raw.upK > 0) B = [B[0] + 26 * raw.upK, B[1]];
      if (raw.sneak > 0) { if (hind) pa -= 0.32 * raw.sneak; else pp += 0.5 * raw.sneak * sw; }
      // the front paws as hands (semi-upright, the net, clutching the hind paw) and the near hind paw lifted / stretched out
      let grip = false;
      if (!hind && FT.k > 1e-4) { const q = near ? FT.n : FT.f, k = FT.k; B = L2(B, q.B, k); pa = lerp(pa, q.pa, k); pp = lerp(pp, q.pp, k); hint = L2(hint, q.hint, k); planted = false; grip = k > 0.01; }
      if (!hind && near && FT.rk > 1e-4) { const k = FT.rk; B = L2(B, FT.r.B, k); pa = lerp(pa, FT.r.pa, k); pp = lerp(pp, FT.r.pp, k); hint = L2(hint, [0.4, 1], k); planted = false; grip = grip || k > 0.01; }
      if (hind && near && FT.hk > 1e-4) { const k = FT.hk; B = L2(B, FT.h.B, k); pa = lerp(pa, FT.h.pa, k); pp = lerp(pp, FT.h.pp, k); planted = false; }
      if (hind && !near && raw.hopY > 0) { B = [B[0], B[1] - raw.hopY]; planted = false; }
      out[name] = { R, B, pa, pp, hind, near, planted, kH, hint, arm: (!hind && near && raw.arm > 0.001) || grip };
    }
    return out;
  }
  function legBones(L) {
    const { R, B, pa, hind, hint } = L;
    if (!hind) {
      const Kt = [B[0] - FORE.can * Math.sin(pa), B[1] - FORE.can * Math.cos(pa)];
      const { E, T } = ik2(R, Kt, FORE.up, FORE.lo, hint, L.arm ? 1.75 : 1.25);
      return { R, E, K: T, B, pts: [L2(R, E, 0.5), E, L2(E, T, 0.5), T, B], ws: FORE_W };
    }
    const Hk = [B[0] - HIND.foot * Math.sin(pa), B[1] - HIND.foot * Math.cos(pa)];
    const { E: St, T } = ik2(R, Hk, HIND.up, HIND.lo, hint, 1.25);
    return { R, E: St, K: T, B, pts: [L2(R, St, 0.45), St, L2(St, T, 0.5), T, L2(T, B, 0.5), B], ws: HIND_W };
  }
  function tailShape(P) {
    const angs = [], tt = P.tt || 0;
    for (let i = 0; i < TAIL_N; i++) { const f = (i + 1) / TAIL_N;
      // standing: out from the rump in a big soft curve, the brush lifting high behind
      let a = 2.9 + 0.42 * ease(f / 0.4) + (0.55 + 0.4 * P.tCurl) * ease((f - 0.4) / 0.6) + P.tLift * (1 - f * 0.4) + P.tSw * 0.18 * Math.sin(f * 2.6) * f
        + P.tTw * 0.35 * Math.sin(f * 5 - tt * 9) * f * f;
      // lying: along the ground behind, the end curling up
      a = lerp(a, lerp(1.9, Math.PI + 0.05, ease((f - 0.2) / 0.3)) - 0.4 * ease((f - 0.7) / 0.3) + P.tTw * 0.3 * f * f * Math.sin(tt * 7) + P.tSw * 0.08 * f, P.tLie * (1 - P.tWrap));
      // wrapped round: down, then forward round the paws (sitting) / round the front and up over the nose (curled)
      const wrapS = lerp(1.75, -0.08 - 0.06 * f, ease((f - 0.04) / 0.34)) - 0.3 * ease((f - 0.74) / 0.26) + P.tTw * 0.2 * f * f * Math.sin(tt * 7);
      const wrapC = lerp(1.5, -0.06, ease((f - 0.14) / 0.3)) - 0.22 * ease((f - 0.76) / 0.24) + 0.04 * Math.sin(tt * 1.3) * f;
      a = lerp(a, lerp(wrapS, wrapC, P.curl), ease(P.tWrap));
      // the bow's flourish: swept up high, arcing over
      a = lerp(a, 3.9 + 0.8 * f + 0.2 * P.tSw * f, P.tSweep);
      angs.push(a); }
    return angs;
  }
  function headCentre(pb, ph) { const q = bodyPt(pb, H0); return [q[0] + ph.hx, q[1] + ph.hy]; }
  function rig(raw, ph, pb, pe, tails) {
    let Hc = headCentre(pb, ph);
    Hc = L2(Hc, [96 + 0.2 * ph.hx, -128 + 0.2 * ph.hy - 1.2 * ph.br], ph.curl); // curled: the head low at the front, resting on the tail
    const floor = -HR * HSY * lerp(1.0, 0.92, ph.curl) * HSC - 4; if (Hc[1] > floor) Hc = [Hc[0], floor];
    raw.Hc = Hc;
    const legs = legsSolve(raw, pb), bones = {};
    for (const k in legs) bones[k] = legBones(legs[k]);
    const ha = ph.ha - bodyAngle(pb) * 0.3;
    const shapes = tails.map((x) => tailShape(x.P)), ds = TAIL_L / TAIL_N; let p = bodyPt(pb, L2(TAIL_ROOT, [-78, -138], pb.sitK * (1 - pb.lie))); const tail = [p]; let gdir = 0; // sitting: rooted deeper, so its base never shows below the rump
    for (let i = 0; i < TAIL_N; i++) { const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)), k = tau - j; const a = lerp(shapes[j][i], shapes[j + 1][i], k); let dx = Math.cos(a) * ds, dy = Math.sin(a) * ds;
      if (p[1] + dy > TAIL_GROUND) { dy = Math.min(dy, Math.max(0, TAIL_GROUND - p[1]));
        // on the ground the tail swings round the hips towards us: foreshortened, keeping its way along the ground until it clearly turns
        const c = Math.cos(a), sg = Math.abs(c) > 0.3 ? Math.sign(c) : (gdir || Math.sign(c) || 1); gdir = sg;
        dx = sg * Math.max(Math.abs(c), 0.3) * Math.sqrt(Math.max(0, ds * ds - dy * dy)); } else gdir = Math.sign(dx) || gdir;
      p = [p[0] + dx, p[1] + dy]; tail.push(p); }
    const Rg = { raw, pb, ph, pe, legs, bones, tail, wrap: tails[0].P.tWrap, head: { H: Hc, ha, P: ph }, chin: ph.lie < 0.5 };
    if (raw.hold > 0 || raw.flU > 0) { if (raw.flU >= FL_REL) Rg.net0 = netRelease(raw, pb); Rg.net = netPose(Rg); }
    return Rg;
  }
  function netRelease(raw, pb) { const r2 = { ...raw, flU: FL_REL - 1e-4 }, L = legsSolve(r2, pb), n = L.foreNear.B, f = L.foreFar.B, dd = Math.hypot(f[0] - n[0], f[1] - n[1]) || 1, d = [(f[0] - n[0]) / dd, (f[1] - n[1]) / dd];
    return { b: [n[0] - d[0] * NET_BUTT, n[1] - d[1] * NET_BUTT], j: [f[0] + d[0] * NET_HEAD, f[1] + d[1] * NET_HEAD] }; }
  function outline(Rg) {
    const pb = Rg.pb, pts = BODY.map(([x, y, u]) => bodyPt(pb, [x, y], u || -0));
    if (pb.curl > 0) { // curled: pulled round into a soft round bun
      const k = pb.curl * 0.9, c = [-24, -72], rx = 100, ry = 72 + 1.5 * pb.br;
      for (let i = 0; i < pts.length; i++) { const a = Math.atan2(pts[i][1] - c[1], pts[i][0] - c[0]); pts[i] = L2(pts[i], [c[0] + Math.cos(a) * rx, Math.min(-3, c[1] + Math.sin(a) * ry)], k); }
    }
    return { pts, sm: smooth(pts, true, 6) };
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
  const coatAt = (g, pb) => { const o = bodyPt(pb, [0, 0]); g.translate(o[0], o[1]); g.rotate(bodyAngle(pb)); drawSprite(g, coat); };
  function legFill(g, B, far, pb, socks = true) {
    const ls = limb(B.pts, B.ws), sh = ls.shape, b = bbox(sh);
    g.save(); path(g, sh); g.clip();
    g.save(); coatAt(g, pb); g.restore();
    if (far) { g.fillStyle = rgba(SHADOW, 0.32); g.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4); }
    // soft dark socks: from a little above the wrist / hock down to the paw, fading up into the orange
    if (socks) { const s0 = L2(B.E, B.K, 0.3), s1 = L2(B.E, B.K, 0.8);
      const gr = g.createLinearGradient(s0[0], s0[1], s1[0], s1[1]); gr.addColorStop(0, rgba(SOCK, 0)); gr.addColorStop(1, rgba(SOCK, far ? 0.95 : 0.9));
      g.fillStyle = gr; g.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8); }
    g.lineJoin = 'round'; g.save(); g.translate(-4, 3); g.strokeStyle = rgba(SHADOW, far ? 0.15 : 0.22); g.lineWidth = 10; path(g, sh); g.stroke(); g.restore();
    g.restore();
    return ls;
  }
  function drawPaw(g, L, far, scale = 1) { g.save(); g.translate(L.B[0], L.B[1]); g.rotate(L.pp); g.scale(scale, scale); drawSprite(g, far ? pawFar : paw); g.restore(); }
  function drawTail(g, Rg, from = 0) {
    const pts = Rg.tail; if (from >= pts.length - 2) return;
    if (!from) { bendStrips(g, tailS, pts, TAIL_L, { overlap: 10 }); return; }
    const f0 = Math.max(0, from - 1), bx = bbox(pts.slice(f0)); bx.x0 -= 80; bx.y0 -= 80; bx.x1 += 80; bx.y1 += 80; bx.w += 160; bx.h += 160;
    faded(g, bx, pts[f0], pts[Math.min(pts.length - 1, from + 4)], (o) => bendStrips(o, tailS, pts, TAIL_L, { overlap: 10, from: f0 }));
  }
  function paintBody(g, Rg, O) {
    const pb = Rg.pb, sm = O.sm, b = bbox(sm), BP = (p, u) => bodyPt(pb, p, u);
    g.save(); path(g, sm); g.clip();
    g.save(); coatAt(g, pb); g.restore();
    const P2 = (p, rx, ry, c, al) => { const q = BP(p); g.save(); g.translate(q[0], q[1]); g.rotate(bodyAngle(pb)); pool(g, 0, 0, rx, ry, c, al); g.restore(); };
    P2([-10, -186], 120, 30, '#f8c08a', 0.45);   // soft light along the back
    P2([-10, -66], 120, 22, SHADOW, 0.3);        // the round belly in shadow
    P2([-120, -110], 30, 60, SHADOW, 0.2);       // round the rump
    // the cream bib: chest and throat, one soft shape
    { const q = BP([82, -126]); g.save(); g.translate(q[0], q[1]); g.rotate(bodyAngle(pb));
      pool(g, 0, 0, 72, 96, CREAM, 0.85); pool(g, 10, -4, 50, 76, CREAM, 0.8); pool(g, 14, 0, 30, 54, CREAM, 0.6); g.restore(); }
    { const q = BP([40, -84], 1), k = lerp(0.35, 1, pb.sitK); g.save(); g.translate(q[0], q[1]); g.rotate(bodyAngle(pb));
      pool(g, 0, 0, 100, 48, CREAM, 0.75 * k); pool(g, 6, 4, 70, 30, CREAM, 0.6 * k); g.restore(); }
    shadeEdge(g, sm, { color: SHADOW, alpha: 0.26, width: 22, dy: -8 });
    g.restore();
    furEdge(g, sm, { color: FUR, count: 90, len: 7, width: 1.4, alpha: 0.6, seed: s(80) });
    penLine(g, sm, { closed: true, w: 2.6, alpha: 0.72, seed: s(62), weight: (t) => 0.4 + 0.75 * Math.max(0, Math.sin(t * TAU * 4 + 1)) });
  }
  function drawHaunch(g, Rg) {
    const bh = Rg.bones.hindNear, a = ang(bh.R, bh.E), c = L2(bh.R, bh.E, 0.42), k = lerp(0.84, 1.08, Rg.raw.sitK) * (1 - 0.1 * Rg.raw.curl);
    g.save(); g.globalAlpha *= 1 - 0.7 * Rg.raw.curl; g.translate(c[0], c[1]); g.rotate(a); g.scale(k, k); drawSprite(g, haunch);
    const arc = []; for (let i = 0; i <= 16; i++) { const t = -0.35 + 2.3 * i / 16; arc.push([54 * Math.cos(t), 48 * Math.sin(t)]); }
    penLine(g, arc, { w: 2.2, alpha: 0.65, seed: s(66), weight: (t) => Math.sin(Math.PI * t) ** 0.6 });
    g.restore();
  }

  // ---- the head (head-local: centre at 0, rotated by -ha; facing right)
  function headFrame(Rg) {
    const P = Rg.head.P, yaw = clamp(YAW0 * (1 - 2 * P.turn) + 0.2 * clamp(P.hturn, -1, 1), -1.2, 1.2);
    const fy = yaw * FACE_K, ey = yaw * EAR_K;
    return { yaw, fyaw: fy, V: (v) => proj(v, yaw), S: (a, e, r) => proj(sph(a, e, r), yaw), FS: (a, e, r) => proj(sph(a, e, r), fy),
      ear: { V: (v) => proj(v, ey), S: (a, e, r) => proj(sph(a, e, r), ey) } };
  }
  const xy = (p) => [p.x, p.y];
  const SKULL = ellipse(0, 0, HR * HSX, HR * HSY, 44);
  // a point on the sphere seen from the front; one round the back is pushed out to the rim (for masks that wrap round)
  const rim = (q) => { if (q.z >= 0) return [q.x, q.y]; const d = Math.hypot(q.x / HSX, q.y / HSY) || 1; return [q.x / d * HR, q.y / d * HR]; };
  function headGeo(F) {
    const mz = [];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 14; j++) { const th = i / 7 * Math.PI - Math.PI / 2, ph2 = j / 14 * TAU;
      mz.push(xy(F.V([MZ_C[0] + MZ_R[0] * Math.cos(th) * Math.cos(ph2), MZ_C[1] + MZ_R[1] * Math.sin(th), MZ_C[2] + MZ_R[2] * Math.cos(th) * Math.sin(ph2)]))); }
    const muzzle = smooth(hullPts(mz), true, 3);
    const ruff = []; for (const sd of [-1, 1]) for (const [a, e, r] of [[1.45, 0.3, 1.06], [1.35, 0.48, 1.12], [1.15, 0.64, 1.08]]) ruff.push(xy(F.FS(sd * a, e, r)));
    const head = smooth(hullPts(SKULL.concat(ruff, mz)), true, 4);
    // the cream face: everything of the head below one soft curve (clipped to the head, so it follows its outline)
    const top = []; for (let i = 0; i <= 34; i++) { const a = -1.75 + 3.5 * i / 34; top.push(rim(F.FS(a, maskE(a), 1.02))); }
    const tl = smooth(top, false, 2), L0 = tl[0], L1 = tl[tl.length - 1], lft = L0[0] < L1[0] ? L0 : L1, rgt = L0[0] < L1[0] ? L1 : L0;
    const mask = (L0[0] < L1[0] ? tl : tl.slice().reverse()).concat([[rgt[0] + 300, rgt[1] + 40], [rgt[0] + 300, 400], [lft[0] - 300, 400], [lft[0] - 300, lft[1] + 40]]);
    return { head, muzzle, mask };
  }
  function eyeDraw(g, R, P) {
    const open = clamp(P.eye * (1 + 0.3 * P.big), 0, 1), happy = P.happy > 0.5, cres = clamp(P.crescent);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if ((P.squeeze || 0) > 0.5) { const d = -(P.sqSd || 1); g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 2.8; g.beginPath(); g.moveTo(-d * R * 0.9, -R * 0.8); g.lineTo(d * R * 0.8, 0); g.lineTo(-d * R * 0.9, R * 0.8); g.stroke(); g.restore(); return; }
    if (happy && open > 0.05) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 2.8; g.beginPath(); g.arc(0, R * 0.8, R * 1.25, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
    if (open < 0.14) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.6; g.beginPath(); g.arc(0, -R * 0.7, R * 1.25, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); g.restore(); return; }
    const Rb = R * (1 + 0.2 * P.big), ry = Rb * 1.08 * (0.35 + 0.65 * open), dx = -P.glance * Rb * 0.32 * (P.gdir || 1);
    // a smiling crescent (smug, kind): the cheek pushes up into the bottom of the eye
    g.save(); g.beginPath(); g.rect(-3 * Rb, -3 * Rb, 6 * Rb, 6 * Rb);
    if (cres > 0.01) { const c = 0.42 * cres; g.moveTo(-2 * Rb, 2 * Rb); g.lineTo(-2 * Rb, Rb * (1.3 - 1.6 * c)); g.quadraticCurveTo(0, -Rb * (1.6 * c - 0.2), 2 * Rb, Rb * (1.3 - 1.6 * c)); g.lineTo(2 * Rb, 2 * Rb); g.closePath(); }
    g.clip('evenodd');
    const ig = g.createRadialGradient(dx - 2, -3, 1, dx, 0, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
    g.fillStyle = ig; g.beginPath(); g.ellipse(dx, 0, Rb, ry, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(dx - Rb * 0.3, -ry * 0.36, Math.max(1.8, Rb * 0.3), 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(dx + Rb * 0.35, ry * 0.38, Math.max(0.9, Rb * 0.12), 0, 7); g.fill();
    g.restore();
    if (open < 0.75) { g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 1.8; g.beginPath(); g.ellipse(dx, 0, Rb + 0.5, ry + 0.5, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.restore();
  }
  function earDraw(g, F, side, P, pe, tw) {
    const eb = clamp(pe.earBack || 0), eu = clamp(P.earUp || 0);
    const a0 = side * 0.7, e0 = -0.62, an = side * 0.3, Bc = sph(a0, e0, 0.9), B = F.V(Bc);
    const tg = [Math.cos(an), 0, -Math.sin(an)], ew = 0.82;
    // the base corners are pulled inside the skull, so the ear is always rooted under the head fur (never a floating base edge)
    const inS = (v) => { const r = Math.hypot(v[0], v[1], v[2]), k = Math.min(1, 0.8 / r); return [v[0] * k, v[1] * k, v[2] * k]; };
    const L0 = F.V(inS([Bc[0] - tg[0] * ew, Bc[1] + 0.06, Bc[2] - tg[2] * ew])), R0 = F.V(inS([Bc[0] + tg[0] * ew, Bc[1] + 0.06, Bc[2] + tg[2] * ew]));
    const T = F.S(a0 + side * (0.16 + 0.7 * eb) + tw, -1.16 + 0.5 * eb - 0.06 * eu, 1.74 - 0.3 * eb + 0.06 * eu);
    const C = [(L0.x + R0.x + T.x) / 3, (L0.y + R0.y + T.y) / 3];
    const M = (p, q, k, o) => { const x = lerp(p.x, q.x, k), y = lerp(p.y, q.y, k), d = Math.hypot(x - C[0], y - C[1]) || 1; return [x + (x - C[0]) / d * o, y + (y - C[1]) / d * o]; };
    const shape = smooth([[L0.x, L0.y], M(L0, T, 0.45, 9), M(L0, T, 0.82, 6), M(L0, T, 0.97, 2), M(R0, T, 0.97, 2), M(R0, T, 0.82, 6), M(R0, T, 0.45, 9), [R0.x, R0.y], [B.x, B.y + 14]], true, 5);
    const face = F.V([Math.sin(an), 0, Math.cos(an)]).z / HR - 0.2 - 0.3 * eb;
    g.save(); path(g, shape); g.clip();
    g.save(); g.translate(B.x, B.y); drawSprite(g, furF); g.restore();
    const Bm = [(L0.x + R0.x) / 2, (L0.y + R0.y) / 2];
    if (face > 0.05) { const k = clamp(face * 1.6), Cc = L2(Bm, [T.x, T.y], 0.4);
      const inner = smooth([[lerp(L0.x, Cc[0], 0.42), lerp(L0.y, Cc[1], 0.42) + 6], L2(Bm, [T.x, T.y], 0.8), [lerp(R0.x, Cc[0], 0.42), lerp(R0.y, Cc[1], 0.42) + 6], [B.x, B.y + 8]]);
      g.save(); g.globalAlpha *= k; path(g, inner); g.clip(); g.translate(B.x, B.y); drawSprite(g, earF); g.restore(); }
    else pool(g, Bm[0], Bm[1] - 14, 30, 34, SHADOW, 0.25);
    // the dark tip: everything past ~60% of the way up, with a soft edge
    const ax = T.x - Bm[0], ay = T.y - Bm[1], L = Math.hypot(ax, ay) || 1;
    const gr = g.createLinearGradient(Bm[0] + ax * 0.55, Bm[1] + ay * 0.55, Bm[0] + ax * 0.66, Bm[1] + ay * 0.66);
    gr.addColorStop(0, rgba(SOCK, 0)); gr.addColorStop(1, rgba(SOCK, 0.92)); g.fillStyle = gr; g.fillRect(-400, -400, 800, 800);
    shadeEdge(g, shape, { color: SHADOW, alpha: 0.25, width: 10, dy: 6 });
    g.restore();
    penLine(g, shape.slice(0, Math.floor(shape.length * 0.82)), { w: 2, alpha: 0.75, seed: s(90 + side) });
    void L;
  }
  function drawHead(g, Rg) {
    const h = Rg.head, P = h.P, pe = Rg.pe, F = headFrame(Rg), yaw = F.yaw;
    g.save(); g.translate(h.H[0], h.H[1]); g.rotate(-h.ha); g.scale(HSC, HSC);
    earDraw(g, F.ear, +1, P, pe, pe.twF); earDraw(g, F.ear, -1, P, pe, pe.twN);
    const G = headGeo(F);
    g.save(); path(g, G.head); g.clip();
    g.save(); g.translate(0, 20); drawSprite(g, furF); g.restore();
    { const f = F.FS(0.1, -0.6, 1); pool(g, f.x, f.y, 62, 34, '#f6b67c', 0.55); }
    g.save(); path(g, G.mask); g.clip(); g.translate(0, 40); drawSprite(g, whiteF); g.restore();
    // rosy cheeks (puffing when munching)
    for (const sd of [-1, 1]) { const p = F.FS(sd * 0.66, 0.3, 1), k = clamp(p.z / HR, 0, 1); if (k > 0.05) pool(g, p.x, p.y, 26 * (0.45 + 0.55 * k) * (1 + 0.35 * P.cheek), 16 * (1 + 0.3 * P.cheek), PINK, 0.5 * k + 0.1 * P.cheek); }
    shadeEdge(g, G.head, { color: SHADOW, alpha: 0.24, width: 20, dy: -8 });
    g.restore();
    furEdge(g, G.head, { color: CREAM, count: 36, len: 10, width: 2, alpha: 0.9, seed: s(98), skip: (x, y) => y < HR * 0.3 });
    furEdge(g, G.head, { color: FUR, count: 40, len: 8, width: 1.6, alpha: 0.7, seed: s(99), skip: (x, y) => y > HR * 0.2 });
    // ONE ink line round the head, fading out under the chin (where the cream face flows into the bib)
    { const up = Math.cos(h.ha), chinY = (x, y) => y * up - x * Math.sin(-h.ha);
      penLine(g, G.head, { closed: true, w: 2.3, alpha: 0.75, seed: s(92), weight: (t2) => { const q = G.head[Math.min(G.head.length - 1, Math.floor(t2 * G.head.length))], k = 1 - (Rg.chin ? clamp((chinY(q[0], q[1]) - HR * 0.55) / (HR * 0.3)) : 0); return (0.4 + 0.7 * Math.max(0, Math.sin(t2 * TAU * 2 + 1))) * k; } }); }
    // the button muzzle: cream, a soft shadow under it, a light ink line where it stands out from the face
    g.save(); path(g, G.muzzle); g.clip();
    g.save(); g.translate(0, 40); drawSprite(g, whiteF); g.restore();
    { const u = F.V([MZ_C[0], MZ_C[1] + MZ_R[1] * 0.8, MZ_C[2]]); pool(g, u.x, u.y + 6, 34, 12, '#c9a888', 0.35); }
    { const u = F.V([MZ_C[0], MZ_C[1] - MZ_R[1] * 0.5, MZ_C[2] + MZ_R[2] * 0.5]); pool(g, u.x, u.y, 22, 10, '#ffffff', 0.5); }
    g.restore();
    { const out = G.muzzle.filter(([x, y]) => Math.hypot(x / HSX, y / HSY) > HR * 0.97); if (out.length > 3) penLine(g, out, { w: 2, alpha: 0.7, seed: s(94) });
      g.save(); g.globalAlpha *= 0.35; penLine(g, G.muzzle, { closed: true, w: 1.3, alpha: 0.6, seed: s(95) }); g.restore(); }
    // eyes: small buttons on the sphere (no brows)
    const R0 = 12.5, eyeP = (sd) => F.FS(sd * 0.4, -0.08, 0.99);
    P.gdir = -Math.sign(yaw || 1); // a sideways glance goes toward his nose (forward)
    for (const sd of yaw >= 0 ? [1, -1] : [-1, 1]) { const p = eyeP(sd), w = clamp(0.45 + 0.55 * p.z / HR, 0.4, 1); if (p.z < -HR * 0.15) continue;
      P.sqSd = sd; g.save(); g.translate(p.x, p.y); g.scale(w, 1); eyeDraw(g, R0 * (sd === (yaw >= 0 ? 1 : -1) ? 0.92 : 1), P); g.restore(); }
    // the button nose (twitching when sniffing)
    { const n = F.V(NOSE3), k = 0.6 + 0.4 * Math.cos(yaw), sn = 1 + 0.18 * P.sniff;
      g.save(); g.translate(n.x, n.y - P.sniff); g.scale(k * sn, sn);
      g.fillStyle = NOSEC; g.beginPath(); g.moveTo(-12, -7); g.bezierCurveTo(-11, -14, 12, -14, 13, -6); g.quadraticCurveTo(9, 6, 0, 8); g.quadraticCurveTo(-10, 5, -12, -7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-2, -8, 4.5, 2.2, -0.1, 0, 7); g.fill();
      g.restore(); }
    // the mouth: a tiny curved smile under the nose; talking: a small soft dark oval
    const sm = clamp(P.smile, -0.3, 1), m = clamp(P.mouth), nb = F.V([0, 0.28, 1.37]), mc = F.V(MOUTH3);
    const vis = (v) => { const n = [(v[0] - MZ_C[0]) / MZ_R[0], (v[1] - MZ_C[1]) / MZ_R[1], (v[2] - MZ_C[2]) / MZ_R[2]]; return F.V(n).z / HR; };
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 2.1;
    g.beginPath(); g.moveTo(nb.x, nb.y); g.lineTo(mc.x, mc.y); g.stroke();
    if (m > 0.04) {
      const o = F.V([0, MOUTH3[1] + 0.07 + 0.06 * m, MOUTH3[2] - 0.02]), w = 10 * (0.65 + 0.35 * Math.cos(yaw)) * (1 + 0.3 * m), hh = 3 + 12 * m;
      g.fillStyle = '#5c2622'; g.beginPath(); g.ellipse(o.x, o.y + hh * 0.3, w, hh, 0, 0, 7); g.fill();
      g.save(); g.clip(); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(o.x, o.y + hh * 1.15, w * 0.75, hh * 0.55, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.4; g.beginPath(); g.ellipse(o.x, o.y + hh * 0.3, w, hh, 0, 0, 7); g.stroke();
    }
    g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 2.1;
    for (const sd of [-1, 1]) { const c3 = [sd * 0.17, MOUTH3[1] - 0.04 - 0.07 * sm, MOUTH3[2] - 0.1], v = vis(c3); if (v < -0.05) continue;
      const mid = F.V([sd * 0.09, MOUTH3[1] + 0.035 + 0.03 * sm, MOUTH3[2] - 0.02]), c = F.V(c3);
      g.globalAlpha = clamp((v + 0.05) * 4); g.beginPath(); g.moveTo(mc.x, mc.y); g.quadraticCurveTo(mid.x, mid.y, c.x, c.y); g.stroke(); }
    g.globalAlpha = 1; g.restore();
    if (P.cheese > 0.01) { const mm = F.V([0, 0.5, 1.1]); g.save(); g.globalAlpha *= clamp(P.cheese * 3); drawCheese(g, mm.x - 2, mm.y + 6, 0.15, 0.95); g.restore(); }
    // a lick of the lips: a little pink tongue peeping out and sweeping to the corner
    if (P.tongue >= 0 && P.tongueK > 0.02) { const q = F.V([-Math.sign(yaw || 1) * 0.14 * P.tongue, MOUTH3[1] + 0.03, MOUTH3[2] - 0.04 * P.tongue]);
      g.save(); g.translate(q.x, q.y + 3); g.scale(P.tongueK, P.tongueK);
      g.fillStyle = '#e0857e'; g.beginPath(); g.ellipse(0, 3, 7, 6, 0, 0, 7); g.fill();
      g.strokeStyle = rgba(INK, 0.65); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 3, 7, 6, 0, 0.15, Math.PI - 0.15); g.stroke(); g.restore(); }
    // whisker dots on the muzzle side facing us
    g.fillStyle = rgba(INK, 0.35);
    for (const sd of [-1, 1]) for (const [dx, dy] of [[0.14, 0.24], [0.2, 0.3], [0.13, 0.33]]) { const v3 = [sd * dx, dy, 1.13 - dx * 0.6]; if (vis(v3) < 0.15) continue; const q = F.V(v3); g.beginPath(); g.arc(q.x, q.y, 1.6, 0, 7); g.fill(); }
    g.restore();
  }
  const headPt = (Rg, q) => { const r = rot([q.x * HSC, q.y * HSC], -Rg.head.ha); return [Rg.head.H[0] + r[0], Rg.head.H[1] + r[1]]; };

  // the near foreleg and paw, again, over the body: standing, down the chest when sitting, a paw on the heart, a wave, a flourish
  function foreNear(g, Rg) {
    const B = Rg.bones, L = Rg.legs, curl = Rg.raw.curl, bf = B.foreNear, sk = Rg.raw.sitK * (1 - Rg.raw.lie) * (1 - clamp(Math.max(Rg.raw.arm, Rg.raw.gripK || 0) * 2));
    const pts = [L2(bf.R, bf.E, lerp(0.85, 0.35, sk)), bf.E, L2(bf.E, bf.K, 0.55), bf.K, bf.B], ws = [lerp(42, 44, sk), lerp(41, 42, sk), 40, 38, 36];
    const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
    g.save(); g.globalAlpha *= 1 - curl;
    const up = Math.max(Rg.raw.arm, Rg.raw.gripK || 0) > 0.05 ? [L2(bf.R, bf.E, 0.6), L2(bf.E, bf.K, 0.2)] : [pts[0], L2(pts[0], pts[1], 0.6)];
    faded(g, bx, up[0], up[1], (o) => { penLine(o, ls.open, { w: 2.4, alpha: 0.75, seed: s(65) }); legFill(o, { ...bf, pts, ws }, false, Rg.pb); });
    pawShadow(g, Rg, L.foreNear);
    drawPaw(g, L.foreNear, false, 1.05);
    g.restore();
  }
  // a soft contact shadow where a front paw stands on the wrapped tail
  function pawShadow(g, Rg, Lg) {
    const k = clamp((Rg.wrap - 0.3) / 0.4) * Rg.raw.sitK * (1 - Rg.raw.curl) * (1 - clamp(Math.max(Rg.raw.arm, Rg.raw.gripK || 0) * 2)); if (k < 0.01) return;
    pool(g, Lg.B[0] + 4, Lg.B[1] + 12, 30, 9, SHADOW, 0.32 * k);
  }
  function paint(g, Rg, layer) {
    const back = layer !== 'front', front = layer !== 'back';
    g.save(); g.scale(-1, 1);
    const B = Rg.bones, L = Rg.legs, curl = Rg.raw.curl;
    const wrapK = clamp((Rg.wrap - 0.3) / 0.4), behind = Rg.raw.waveK > 0.5; // waving: the arm rises from behind the cheek
    if (back) {
      for (const k of ['hindFar', 'foreFar']) { const ls = limb(B[k].pts, B[k].ws); g.save(); g.globalAlpha *= 1 - 0.8 * curl; penLine(g, ls.shape, { closed: true, w: 2.2, alpha: 0.6, seed: s(60) }); legFill(g, B[k], true, Rg.pb); drawPaw(g, L[k], true); g.restore(); }
      drawTail(g, Rg);
      for (const k of ['hindNear', 'foreNear']) { const ls = limb(B[k].pts, B[k].ws); penLine(g, ls.shape, { closed: true, w: 2.4, alpha: 0.72, seed: s(63) }); legFill(g, B[k], false, Rg.pb); }
      const O = outline(Rg);
      paintBody(g, Rg, O);
      // sitting / lying: the folded hind leg lies over the side of the body (fading in from the haunch)
      const bh = B.hindNear, kh = Math.max(L.hindNear.kH, Rg.raw.sitK, Rg.raw.ouch || 0, Rg.raw.rub || 0);
      if (kh > 0.05) {
        const pts = [L2(bh.E, bh.K, 0.1), L2(bh.E, bh.K, 0.55), bh.K, L2(bh.K, bh.B, 0.5), bh.B], ws = [40, 38, 36, 34, 34];
        const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
        g.save(); g.globalAlpha *= clamp((kh - 0.05) / 0.5) * (1 - 0.8 * curl);
        faded(g, bx, pts[0], pts[1], (o) => { penLine(o, ls.open, { w: 2.4, alpha: 0.75, seed: s(64) }); legFill(o, { ...bh, pts, ws }, false, Rg.pb); });
        g.restore();
      }
      drawHaunch(g, Rg);
      g.save(); g.globalAlpha *= (1 - 0.6 * curl) * (1 - clamp(Rg.raw.sitK * 1.7) * (1 - Rg.raw.lie) * (1 - (Rg.raw.rub || 0))); drawPaw(g, L.hindNear, false); g.restore();
      if (behind && curl < 0.5) foreNear(g, Rg);
      const netBack = Rg.net && Rg.raw.flU > 0 && Rg.raw.flU < FL_REL - 0.04; // winding up: the net swung back behind his head
      if (netBack) { const n = Rg.net; drawNet(g, n.b[0], n.b[1], n.j[0], n.j[1], n.r, n); }
      if (curl < 0.5) drawHead(g, Rg);
      if (wrapK > 0) {
        if (curl >= 0.5) drawHead(g, Rg);
        // the part of the tail that has come round in front: only that is drawn over the legs and haunch
        { let from = Math.floor(lerp(TAIL_N, TAIL_N * lerp(0.34, 0.16, curl), wrapK));
          if (curl < 0.5) { const hx = bodyPt(Rg.pb, HJ)[0] + 20; while (from < TAIL_N && Rg.tail[from][0] < hx) from++; }
          drawTail(g, Rg, from); }
        // sitting: both front paws stand ON the wrapped tail (the far one redrawn over it here, the near one in the front layer)
        const kf = clamp(wrapK * 3) * clamp(1 - curl / 0.3) * clamp(1 - Rg.raw.lie / 0.3);
        if (kf > 0.001) { const bf = B.foreFar, pts = [L2(bf.R, bf.E, 0.4), bf.E, L2(bf.E, bf.K, 0.55), bf.K, bf.B], ws = [42, 40, 38, 36, 34];
          const ls = limb(pts, ws), bx = bbox(ls.shape); bx.x0 -= 12; bx.y0 -= 12; bx.x1 += 12; bx.y1 += 12; bx.w += 24; bx.h += 24;
          g.save(); g.globalAlpha *= kf;
          pawShadow(g, Rg, L.foreFar);
          faded(g, bx, pts[0], L2(pts[0], pts[1], 0.7), (o) => { penLine(o, ls.open, { w: 2.2, alpha: 0.6, seed: s(67) }); legFill(o, { ...bf, pts, ws }, true, Rg.pb); });
          drawPaw(g, L.foreFar, true); g.restore(); }
      } else if (curl >= 0.5) drawHead(g, Rg);
    }
    if (back && Rg.net && !(Rg.raw.flU > 0 && Rg.raw.flU < FL_REL - 0.04)) { const n = Rg.net; drawNet(g, n.b[0], n.b[1], n.j[0], n.j[1], n.r, n); }
    if (front && curl < 0.95 && !behind) foreNear(g, Rg);
    g.restore();
  }
  const toCaller = (p, o = {}) => { const lx = -p[0], ly = p[1]; if (o.x === undefined && o.y === undefined && o.scale === undefined && o.face === undefined) return { x: lx, y: ly }; const f = o.face ?? 1, k = o.scale ?? 1; return { x: (o.x ?? 0) + f * k * lx, y: (o.y ?? 0) + k * ly }; };
  const netOut = (n, o) => { if (!n) return null; const a = toCaller(n.b, o), b = toCaller(n.j, o); return { x0: a.x, y0: a.y, x1: b.x, y1: b.y, r: n.r * (o?.scale ?? 1), lying: n.lying, swing: -n.swing * (o?.face ?? 1) }; };
  const mouthPt = (R) => headPt(R, headFrame(R).V([0, 0.5, 1.1]));
  return {
    STRIDE,
    draw(g, st = {}, o = {}) { paint(g, rigFromState(st), o.layer); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R, o.layer); },
    paws(st = {}, o) { const R = rigFromState(st); return LEGS.map(([n]) => ({ ...toCaller(R.legs[n].B, o), planted: R.legs[n].planted })); },
    pawsAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return LEGS.map(([n]) => ({ ...toCaller([R.legs[n].B[0], 0], o), ball: toCaller(R.legs[n].B, o), planted: R.legs[n].planted })); },
    headAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(R.head.H, o); },
    noseAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(headPt(R, headFrame(R).V(NOSE3)), o); },
    mouthAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(mouthPt(R), o); },
    mouth(st = {}, o) { const R = rigFromState(st); return toCaller(mouthPt(R), o); },
    eyeAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(headPt(R, headFrame(R).FS(-0.4, -0.08, 1)), o); },
    // the net in his paws / in the air: { x0, y0 (butt), x1, y1 (head of the stick), r, lying } or null (draw it with drawNet)
    netAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return netOut(R.net, o); },
    net(st = {}, o) { return netOut(rigFromState(st).net, o); },
    tailTipAt(poseFn, t, o = {}) { const R = rigAt(poseFn, t, o).R; return toCaller(R.tail[R.tail.length - 1], o); },
    shadow(g, st = {}) { const lie = ease(clamp(Math.max(st.lie || 0, st.curl || 0))); g.save(); g.globalAlpha *= 0.55; pool(g, -10, 4, 190 - 10 * lie, 20 + 6 * lie, '#2a1e12', 0.45); g.restore(); },
  };
}
