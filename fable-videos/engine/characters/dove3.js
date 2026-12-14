// dove3: Dulcie, the soft dove of "The Dove and the Ant", in the owner's approved design B "Pudding"
// (fables/_doad/dove.js, DOVE.B): round and chubby, a big round head, a short tail, warm rosy-fawn grey, a blush-pink
// breast, a lilac and green sheen on her neck, two soft wing bars, dark primary tips, coral feet and a cornflower
// ribbon bow at her neck. The same picture book as crow3 / fox3 / ant3: small solid button eyes (the SAME size in every
// view, one highlight, NO lids, lash arcs or brows), rosy cheeks, and the small soft beak is her one-piece mouth.
//
// Built on crow3's rig (the same solver, springs, two-part flight wing, turn and take-off / landing), restyled:
//  - the HEAD is one sphere: eyes, cheeks and the beak root are points on it, projected at the head's yaw, so profile,
//    3/4, front and the whole turn agree. Past the front view the head is drawn mirrored, so the turn ends exactly on
//    the scale(-1, 1) picture. The far eye never shrinks: it slides toward the head's edge and is clipped by it.
//  - head, neck and body read as ONE form: the neck is an un-inked soft sprite behind the body, the body is inked only
//    where it is silhouette, the head only along its outer arc (not where it joins the neck).
//  - every part has an opaque base under its washes (nothing goes see-through, nothing fades on moving parts).
//
// FACING: LEFT by default, feet (the branch she grips) at y = 0, about 170 units to the top of her head.
// opts.face (or st.face) -1 = facing RIGHT: the rig mirrors itself (she is symmetric, so bow, sheen and wing bars stay
// consistent); do NOT also scale(-1, 1). Walking / hopping move the root in the facing direction.
// Scale: draw her at about 0.9 x fox3's scale for a dove beside the (young) fox.
//
//   const dove = makeDove3(res, seed, { face })
//   dove.draw(g, st) / dove.drawAt(g, poseFn, t, { since })   follow-through on head, body, wings and tail (springs)
//   dove.STRIDE / STRIDE            walk (cycles) = distance / STRIDE (a little shuffle along the branch)
//   dove.headAt / beakAt / eyeAt / leafAt / feetAt (poseFn, t, o)   and headOf / beakOf / leafOf(st, o)
//        beakAt -> {x, y, angle} the beak tip; leafAt -> {x, y, rot, s} where the held leaf hangs (draw it with
//        drawLeaf at the moment she lets go, then fly it down with leafFall); feetAt -> [far, near]
//        o = { x, y, scale }: page coordinates through your transform translate(x, y) scale(scale) (face is built in)
//   dove.shadow(g, st, height)      soft ground shadow (draw first); height = root above that ground
//   exports: makeDove3, STRIDE, hopX(u), takeoffLift(u), landDrop(u), walkRest(p), drawLeaf(g, x, y, rot, s, {flat}) (the stem at
//        (x, y), the blade along +y at rot 0; flat 0..1 squashes it as a leaf lying on the water: rot -PI/2 = a boat pointing left),
//        leafFall(u, from, to, o) -> {x, y, rot} (a fluttering fall), drawNest(g, part 'back' | 'front', x, y, s),
//        DOVE3_COLORS. Nest: draw 'back', then the dove with nest: 1 at the SAME root point, then 'front'.
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t, life 0..1 (idle: breathing, blinks, bird glances, a feather shake, tail flicks), eye, noBlink, face
//   mouth (or beak) 0..1   the beak opens: lip-sync (readable in profile and 3/4; seen end-on in the front view)
//   lookUp -1..1, eyeBig, headTilt (+ nose up), headTurn 0..1 (the face toward us), headX / headY, lean, crouch,
//   bodyX / bodyY, fluff, squash, tailLift, wingLift, wingDroop, flap
//   EXPRESSIONS: happy (smiling closed eyes, fluffed, a bounce), surprise (round eyes, beak a little open, feathers up),
//        worry (big eyes looking down, head low and toward us, sleek, a small fidget), kind (soft crescent eyes, head
//        tipped toward us, rosy)
//   coo 0..1       cooing on her perch: a soft throat puff and a gentle head bob (~0.9 per second), content eyes
//   peep 0..1      lean out and look down over the branch (face toward us, eyes down)
//   pluck PHASE    (~1.1 s) reach for a leaf at (aimX, aimY) (default (-90, -150): up in front of her), the beak opens,
//                  closes on the stem at 0.42 (the leaf is hers from then: keep leaf: true afterwards), a tug back
//   leaf bool      a big green leaf held by its stem in the beak (let go: set false and fly it with leafFall from leafAt)
//   aim / peck     as crow3: put the beak tip on (aimX, aimY) (aimTilt nose-down radians)
//   walk (cycles) + walkAmt   a little head-bobbing shuffle;  hop PHASE (hopHeight), hopX(u) moves the root
//   takeoff PHASE  crouch, spring at 0.42 with a WING CLAP over her back, first big downstroke into the beat;
//                  takeoffLift(u) lifts the root;  then fly 1 + beat (cycles, ~3 per second), glide 0..1, flare,
//                  pitch;  land PHASE (touchdown at 0.55, landDrop(u))
//   nest 0..1      sit down low in the nest (legs hidden, fluffed);  sleep 0..1 (eyes closed, head sunk and tucked
//                  down onto her chest, slow breathing)
//   turn 0..1      turn round through the front view (0.5); at 1 = facing the other way (flip face, turn 0, fresh since)
import { wash, pool, smooth, bbox, sprite, drawSprite, shadeEdge, rgba, shade, tint, mix, clamp, lerp, ease, furEdge, blooms,
  soften, penLine, path, ellipse, canvas } from '../watercolor.js';
import { INK } from './kit.js';
import { TAU, hash, fr, easeInOut, backOut, bell, rot, add, key, event, kernel, makeFilter } from './rig3.js';

const C = { body: '#d2c6c6', head: '#cbbfc2', breast: '#f2bcb6', wing: '#c6b8b8', bar: '#7c6c6c', tip: '#7a6a6c',
  beak: '#cf9ea2', leg: '#e88a88', sheen: ['#b496c8', '#90bc9c'], bow: '#6f9ccf', cheek: '#e8909c', mouth: '#9a4656', line: '#3a2a26' };
export const DOVE3_COLORS = C;

// ---- geometry (standing on the branch, local units, facing left)
const BODY = smooth([[-56, -62], [-51, -89], [-33, -106], [-1, -111], [32, -102], [62, -82], [84, -62], [64, -40], [27, -22], [-14, -18], [-43, -31]]);
const HP = [8, -36];              // body pivot
const N0 = [-30, -96];            // neck base on the body
const NV0 = [-10, -33];           // rest head centre relative to the neck base -> head at (-40, -129)
const HR = 40;                    // head sphere radius
const T0 = [64, -60];             // tail root
const TAIL = smooth([[52, -80], [85, -75], [116, -64], [120, -53], [113, -43], [84, -47], [54, -51]]);
const SH_N = [-14, -92], SH_F = [-2, -100], SH_F2 = [20, -106], SH_O = [4, -96];   // folded near / far, open far / near (the open wings sit back, clear of her face)
const HIP_N = [-6, -30], HIP_F = [6, -32];
const LEG_A = 13, LEG_B = 17;
const WING = smooth([[-31, -91], [-5, -104], [36, -97], [74, -80], [113, -62], [95, -53], [55, -51], [12, -53], [-22, -67]]);
const NECK = smooth([[-30, -26], [0, -28], [30, -26], [38, 0], [30, 26], [0, 28], [-30, 26], [-38, 0]]);
const CHEST = smooth([[0, -50], [32, -45], [50, -16], [50, 16], [34, 40], [0, 48], [-34, 40], [-50, 16], [-50, -16], [-32, -45]]);
const SHOULDER = smooth([[-6, -40], [8, -38], [14, -14], [13, 14], [6, 40], [-3, 36], [-11, 8], [-13, -24]]);
// the flight wing (crow3's two-part wing, drawn at WK of its size, with rounder dove feathers)
const WK = 0.9;
const ARM = smooth([[-10, 10], [-18, -30], [-18, -68], [-8, -92], [16, -98], [42, -86], [52, -52], [38, -12], [14, 10]]);
const WRIST = [14, -88];
const HAND = smooth([[-12, 6], [-16, -30], [-10, -58], [2, -68], [18, -64], [30, -42], [32, -12], [22, 6]]);
const PRIM = [[-8, -50, -0.36, 56], [2, -58, -0.17, 72], [12, -60, 0.02, 78], [22, -55, 0.21, 72], [30, -42, 0.4, 58]];
const FEATHER = (L) => smooth([[-9, 22], [-10, -L * 0.45], [-6, -L + 9], [0, -L], [6, -L + 9], [10, -L * 0.42], [9, 22]]);
// the head, head-local (centre 0, facing left)
const HEAD = ellipse(0, 0, HR * 1.02, HR * 0.97, 48);
const BEAK_ROOT = [-HR * 0.86, 3], BEAK_L = 17;
const BEAK_UP = smooth([[0, -7], [-8, -5.5], [-BEAK_L, 0.5], [-10, 2.6], [0, 2.6]]);
const BEAK_LO = smooth([[0, 1.6], [-9, 2.6], [-BEAK_L * 0.86, 3.4], [-8, 7], [0, 7]]);
const EYE_R = 7.2;

export const STRIDE = 34;
const BETA = 0.6, LIFT = 9, FOOT_X = 0, FOOT_Y = -3;

const saccade = (t, period, seed, dur = 0.16) => {
  const b = (j) => j * period + period * 0.5 * hash(j, seed);
  let j = Math.floor(t / period); if (t < b(j)) j--;
  const v = (k) => hash(k, seed + 7) * 2 - 1;
  return lerp(v(j - 1), v(j), backOut((t - b(j)) / dur));
};
export const hopX = (u) => clamp((u - 0.34) / 0.38);
export const takeoffLift = (u) => (u <= 0.42 ? 0 : Math.pow((u - 0.42) / 0.58, 1.5));
export const landDrop = (u) => (u >= 0.55 ? 0 : Math.pow(1 - u / 0.55, 1.7));
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
function walkFoot(p) {
  p = fr(p);
  if (p < BETA) return [FOOT_X + BETA * STRIDE * (p / BETA - 0.5), FOOT_Y, 0];
  const u = (p - BETA) / (1 - BETA);
  return [FOOT_X + BETA * STRIDE * (0.5 - easeInOut(u)), FOOT_Y - LIFT * Math.sin(Math.PI * u) ** 0.8, Math.sin(Math.PI * u) * 0.7];
}
const FOLD = { a: 1.93, h: -0.02, ak: 0.8, hk: 0.45, fk: 0.92, sp: 0, w: 0.8 };
const RAISED = { a: 0.95, h: 0.32, ak: 0.85, hk: 0.9, fk: 0.95, sp: 0.55, w: 1 };
const FLARE = { a: -0.2, h: -0.38, ak: 0.95, hk: 1, fk: 1, sp: 1, w: 1.05 };
const mixW = (A, B, k) => { const o = {}; for (const n in A) o[n] = A[n] + (B[n] - A[n]) * k; return o; };
function beatWing(beat, glide = 0) {
  const ph = beat * TAU, c = Math.cos(ph), s = Math.sin(ph), g1 = 1 - glide;
  return { a: g1 * (1.05 + 1.4 * c) + glide * 0.5, h: g1 * (0.6 * Math.max(0, s) - 0.12 * Math.max(0, -s)) + glide * 0.2,
    ak: g1 * (0.75 + 0.25 * Math.abs(c)) + glide * 0.78, hk: g1 * (0.75 + 0.25 * Math.abs(c)) + glide * 0.78, fk: g1 * (0.75 + 0.25 * Math.abs(c)) + glide * 0.78,
    sp: g1 * (0.5 + 0.5 * Math.max(0, -s) - 0.25 * Math.max(0, s)) + glide * 0.7, w: 0.9 };
}

const DEF = { eye: 1, life: 1, hopHeight: 36, aimX: -90, aimY: -150, aimTilt: 1.0 };
const PHASES = new Set(['hop', 'takeoff', 'land', 'walk', 'beat', 'pluck']);
const filtered = makeFilter(PHASES, DEF);

// ---- the pose solver: state -> posture (relative to the root). dl: time lag of this body part
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl;
  const v = (k) => { const x = st[k] ?? DEF[k] ?? 0; return typeof x === 'boolean' ? +x : x; };
  const P = {
    c: v('crouch'), lean: v('lean'), bx: v('bodyX'), by: v('bodyY'), fl: v('fluff'), sq: v('squash'),
    nvx: v('headX'), nvy: v('headY'), ha: v('headTilt'), turn: v('headTurn'),
    eye: v('eye'), beak: Math.max(v('beak'), v('mouth')), happy: v('happy'), look: v('lookUp'), big: v('eyeBig'), blush: 0, cres: 0,
    wLift: v('wingLift'), wDroop: v('wingDroop'), wFlap: v('flap'), tail: v('tailLift'), fan: 0,
    rdx: 0, rdy: 0, air: 0, tuck: [10, 10], tuckCurl: 1, shake: 0, tremble: 0, puff: 0, clap: 0,
    breathA: 1, breathR: 1, fly: v('fly'), wingCfg: null, flapRate: 3.4, nest: clamp(v('nest')), leaf: v('leaf') ? 1 : 0,
  };
  const hop = v('hop'), peck = v('peck'), aim = v('aim'), happy = v('happy'), sleep = clamp(v('sleep'));
  const sur = clamp(v('surprise')), worry = clamp(v('worry')), kind = clamp(v('kind')), coo = clamp(v('coo')), peep = clamp(v('peep')), pluck = v('pluck');
  const takeoff = v('takeoff'), land = v('land'), wa = clamp(v('walkAmt'));
  const hopOn = hop > 0 && hop < 1 ? 1 : 0, plOn = pluck > 0 && pluck < 1 ? 1 : 0;
  const busy = clamp(Math.max(peck, aim, peep, sleep, P.fly, P.nest * 0.5, hopOn, plOn, coo * 0.6, v('turn') > 0 && v('turn') < 1 ? 1 : 0,
    (takeoff > 0 && takeoff < 1) ? 1 : 0, (land > 0 && land < 1) ? 1 : 0, wa * 0.6));
  const life = clamp(v('life')) * (1 - busy);

  // -- idle life: bird glances (still, then a quick dart), blinks, a feather shake, tail flicks
  const gl1 = saccade(t, 1.9, 3), gl2 = saccade(t + 0.7, 2.6, 5), gl3 = saccade(t, 3.1, 9);
  P.ha += life * (0.08 * gl1 + 0.03); P.turn += life * 0.12 * Math.max(0, gl2);
  P.nvx += life * 2 * gl3; P.nvy += life * 1.2 * gl1; P.look += life * 0.3 * gl3;
  const bl = event(t, 4.1, 0.2, 41);
  if (!st.noBlink && bl >= 0 && !(st.eyeBig > 0.2) && !(st.surprise > 0.3)) P.eye *= 1 - Math.sin(Math.PI * bl) ** 0.6;
  const sh = event(t, 12, 0.95, 21);
  if (sh >= 0) { P.shake += life * bell(sh, 0, 1); P.fl += life * 0.7 * Math.sin(Math.PI * Math.min(1, sh * 1.4)); }
  const fk = event(t + 3, 5.5, 0.55, 33);
  if (fk >= 0) P.tail += life * 0.18 * (fk < 0.25 ? easeInOut(fk / 0.25) : 1 - easeInOut((fk - 0.25) / 0.75));

  // -- the shuffle along the branch: body bob, the dove's head bob (holds still in space, then darts forward)
  if (wa > 0) {
    const ph = v('walk');
    P.by += wa * 2.2 * Math.cos(ph * 2 * TAU); P.lean += wa * (0.06 + 0.02 * Math.sin(ph * TAU)); P.tail += wa * 0.05 * Math.sin(ph * 2 * TAU - 1.2);
    const s = fr(ph * 2 + 0.12), hold = 0.66, D = 0.62 * hold * STRIDE / 2, f = s < hold ? s / hold : 1 - easeInOut((s - hold) / (1 - hold));
    P.nvx += wa * (D * (f - 0.5) - 4); P.nvy += wa * (1.2 * Math.sin(Math.PI * clamp((s - hold) / (1 - hold))) + 1.5); P.ha -= wa * 0.05;
  }
  // -- hop (along the branch)
  if (hop > 0) {
    const u = hop, H = v('hopHeight');
    P.c += key(u, [[0, 0], [0.26, 0.85], [0.33, -0.45], [0.42, -0.1], [0.6, 0.05], [0.72, 0.15], [0.78, 0.85], [0.9, 0.12], [1, 0]]);
    P.lean += key(u, [[0, 0], [0.26, 0.14], [0.36, -0.14], [0.55, 0], [0.7, 0.12], [0.8, 0.12], [1, 0]]);
    if (u > 0.34 && u < 0.72) { const s = (u - 0.34) / 0.38; P.rdy -= H * 4 * s * (1 - s); }
    P.air = Math.max(P.air, key(u, [[0.34, 0], [0.42, 1], [0.62, 1], [0.72, 0]]));
    P.wLift += key(u, [[0, 0], [0.26, 0.15], [0.38, 0.75], [0.6, 0.45], [0.7, 0.8], [0.86, 0.1], [1, 0]]);
    P.tail += key(u, [[0, 0], [0.26, 0.2], [0.36, -0.16], [0.6, 0], [0.74, 0.3], [0.86, 0.12], [1, 0]]);
    P.sq += key(u, [[0.7, 0], [0.78, 0.45], [0.9, -0.05], [1, 0]]) + key(u, [[0.3, 0], [0.36, -0.4], [0.46, 0]]);
    P.nvy += key(u, [[0, 0], [0.26, 5], [0.36, -5], [0.6, 0], [0.78, 6], [1, 0]]);
  }
  // -- expressions (no brows, no lids: eyes, head, feathers and beak do it)
  if (happy > 0) { const w = happy, b = 0.5 - 0.5 * Math.cos(t * TAU * 1.5);
    P.fl += w * 0.5; P.c += w * 0.18 * b; P.nvy -= w * (2 + 3 * b); P.ha += w * (0.1 + 0.05 * b); P.blush += 0.4 * w;
    P.tail += w * 0.08 * Math.sin(t * TAU * 1.5 - 1); P.wLift += w * 0.08 * b; }
  if (sur > 0) { P.big += sur; P.fl += 0.45 * sur; P.nvy -= 6 * sur; P.nvx += 3 * sur; P.ha += 0.12 * sur; P.beak = Math.max(P.beak, 0.4 * sur);
    P.wLift += 0.22 * sur; P.tail += 0.12 * sur; P.eye = lerp(P.eye, 1, sur); }
  if (worry > 0) { P.big += 0.5 * worry; P.ha -= 0.14 * worry; P.nvy += 3 * worry; P.look -= 0.5 * worry; P.turn += 0.18 * worry;
    P.fl -= 0.15 * worry; P.tail -= 0.06 * worry; P.bx += worry * 1.6 * Math.sin(t * TAU * 0.7); P.beak = Math.max(P.beak, 0.08 * worry); P.eye = lerp(P.eye, 1, worry); }
  if (kind > 0) { P.cres = Math.max(P.cres, 0.5 * kind); P.ha -= 0.05 * kind; P.turn += 0.22 * kind; P.blush += 0.45 * kind; P.fl += 0.2 * kind; P.nvy += 1.5 * kind; }
  // -- cooing: a soft throat puff and a gentle bob
  if (coo > 0) { const q = t * TAU * 0.9, p = Math.max(0, Math.sin(q)) ** 1.6;
    P.puff += coo * p; P.nvx -= coo * 3 * p; P.nvy += coo * (2 + 3 * p); P.ha -= coo * (0.04 + 0.1 * p); P.fl += coo * (0.2 + 0.15 * p);
    P.cres = Math.max(P.cres, 0.35 * coo); P.blush += 0.25 * coo; P.tail += coo * 0.04 * Math.sin(q - 1); }
  // -- peeping down over the branch
  if (peep > 0) { const w = peep;
    P.lean += w * 0.34; P.c += w * 0.18; P.nvx -= w * 14; P.nvy += w * 14; P.ha -= w * 0.62; P.look -= w * 0.85; P.turn += w * 0.22; P.tail += w * 0.2; }
  // -- aim / peck / pluck: put the beak tip on a target
  let plA = 0;
  if (plOn) { const u = pluck;
    plA = key(u, [[0, 0], [0.3, 1], [0.44, 1], [0.64, 0], [1, 0]]);
    P.beak = Math.max(P.beak, key(u, [[0, 0], [0.14, 0.75], [0.36, 0.75], [0.42, 0], [1, 0]]));
    const tug = bell(u, 0.42, 0.8);
    P.nvx += 9 * tug; P.ha += 0.18 * tug; P.lean -= 0.1 * tug; P.wLift += 0.3 * tug; P.tail += 0.12 * tug; P.fl += 0.15 * bell(u, 0.4, 0.7);
    if (u >= 0.42) P.leaf = 1; }
  const aw = clamp(Math.max(peck, aim, plA));
  let tgt = null, tilt = 0;
  if (aw > 0) {
    tgt = [v('aimX'), v('aimY')];
    const sum = peck + aim + plA + 1e-6;
    tilt = (peck * 1.12 + aim * v('aimTilt') + plA * -0.15) / sum;
    const drop = clamp((tgt[1] + 60) / 70, -1, 1.2), fwd = clamp((-tgt[0] - 80) / 60, -1, 1.5);
    P.lean += aw * (0.1 + 0.26 * drop + 0.1 * fwd); P.c += aw * clamp(0.1 + 0.32 * drop, 0, 0.6); P.tail += aw * (0.12 + 0.2 * drop);
  }
  // -- flight / take-off (with a wing clap) / landing
  let fly = P.fly, wcfg = null;
  if (takeoff > 0 && takeoff < 1) {
    const u = takeoff;
    P.c += key(u, [[0, 0], [0.3, 0.9], [0.4, -0.45], [0.52, -0.2], [0.7, 0]]);
    P.lean += key(u, [[0, 0], [0.3, 0.3], [0.42, -0.3], [0.6, -0.12], [1, 0]]);
    P.nvx += key(u, [[0, 0], [0.3, -5], [0.45, -6], [1, -5]]); P.nvy += key(u, [[0, 0], [0.3, 6], [0.42, -3], [1, 3]]);
    P.tail += key(u, [[0, 0], [0.3, 0.25], [0.45, -0.2], [0.7, 0], [1, -0.05]]);
    P.air = Math.max(P.air, key(u, [[0.42, 0], [0.55, 1]]));
    P.tuck = [lerp(20, 10, clamp((u - 0.5) / 0.4)), lerp(20, 10, clamp((u - 0.5) / 0.4))];
    const iph = key(u, [[0, 0.5], [0.3, 0.5], [0.42, 0.5], [0.62, 1.0], [0.8, 1.5], [1, 2.0]]);
    wcfg = mixW(beatWing(iph), beatWing(v('beat'), v('glide')), clamp((u - 0.75) / 0.25));
    P.clap = bell(u, 0.36, 0.56);                                   // the wings meet high over her back: clap!
    wcfg.a -= 0.42 * P.clap; wcfg.sp = lerp(wcfg.sp, 0.2, P.clap);
    fly = Math.max(fly, key(u, [[0, 0], [0.26, 0], [0.4, 1]]));
  } else if (takeoff >= 1) fly = Math.max(fly, 1);
  if (land > 0 && land < 1) {
    const u = land;
    fly = key(u, [[0, 1], [0.6, 1], [0.74, 0]]);
    P.lean += key(u, [[0, 0], [0.35, -0.42], [0.55, -0.32], [0.63, 0.22], [0.8, 0.06], [1, 0]]);
    P.c += key(u, [[0.55, 0], [0.63, 0.9], [0.8, 0.18], [1, 0]]);
    P.sq += key(u, [[0.55, 0], [0.63, 0.35], [0.8, -0.04], [1, 0]]);
    P.tail += key(u, [[0, 0], [0.35, -0.25], [0.55, -0.15], [0.64, 0.35], [0.82, 0.08], [1, 0]]);
    P.fan += key(u, [[0, 0], [0.35, 1], [0.6, 0.8], [0.8, 0]]);
    P.nvx += key(u, [[0, -5], [0.4, 2], [0.62, -5], [1, 0]]); P.nvy += key(u, [[0, 3], [0.4, -3], [0.63, 7], [1, 0]]);
    P.air = Math.max(P.air, key(u, [[0, 1], [0.5, 1], [0.55, 0]]));
    const reachL = key(u, [[0, 0], [0.38, 1], [0.55, 1]]);
    P.tuck = [lerp(10, -10, reachL), lerp(10, 28, reachL)]; P.tuckCurl = 1 - reachL;
    const brake = mixW(FLARE, mixW(FLARE, RAISED, 0.5), 0.5 + 0.5 * Math.sin(u * 22));
    const flareK = key(u, [[0, 0], [0.32, 1], [0.6, 1], [0.7, 0.3], [0.85, 0]]);
    wcfg = mixW(beatWing(v('beat'), Math.max(v('glide'), key(u, [[0, 0], [0.2, 1]]))), u < 0.55 ? brake : mixW(FLARE, RAISED, clamp((u - 0.55) / 0.15)), flareK);
  }
  if (fly > 0) {
    if (!wcfg) wcfg = mixW(beatWing(v('beat'), v('glide')), FLARE, v('flare'));
    const c = Math.cos(v('beat') * TAU) * (1 - v('glide'));
    P.by += fly * c * -5 * (land > 0 ? 1 - clamp((land - 0.4) / 0.2) : 1);
    P.lean += fly * (0.22 - v('pitch') - v('flare') * 0.35);
    P.sq += fly * 0.25; P.nvx -= fly * 8; P.nvy += fly * 6; P.ha -= fly * 0.05; P.stretch = fly;
    P.lean += fly * 0.05 * Math.sin(v('beat') * TAU) * (1 - v('glide'));
    P.air = Math.max(P.air, fly * (takeoff > 0 && takeoff < 1 ? 0 : 1) * (land > 0 && land < 1 ? 0 : 1));
    P.tail += fly * (-0.08 + 0.04 * Math.sin(v('beat') * TAU - 1)); P.fan += fly * (0.4 + v('flare') * 0.6);
  }
  P.fly = fly; P.wingCfg = wcfg;
  // -- breathing, the feather shake
  P.breath = Math.sin(t * TAU * 0.32 * P.breathR) * P.breathA;
  if (P.shake > 0) { P.lean += 0.05 * P.shake * Math.sin(t * TAU * 7.5); P.ha += 0.12 * P.shake * Math.sin(t * TAU * 7.5 + 0.8); P.tail += 0.12 * P.shake * Math.sin(t * TAU * 7.5 + 1.8); P.wLift += 0.25 * P.shake; }
  // -- in the nest, asleep
  if (P.nest > 0) { const n = ease(P.nest); P.c = lerp(P.c, 1, n); P.lean = lerp(P.lean, -0.04, n); P.fl += 0.35 * n; P.tail += 0.16 * n; P.by += 8 * n; P.air = Math.max(P.air, n); P.tuck = [lerp(P.tuck[0], 2, n), lerp(P.tuck[1], 4, n)]; }
  if (sleep > 0) {
    const s = sleep;
    P.fl = lerp(P.fl, 0.8, s); P.sq = lerp(P.sq, 0.1, s); P.lean = lerp(P.lean, -0.04, s);
    P.sleepK = key(s, [[0.1, 0], [0.8, 1]]);
    P.ha = lerp(P.ha, -0.32, P.sleepK); P.turn = lerp(P.turn, 0.16, P.sleepK);
    P.eye *= 1 - key(s, [[0, 0], [0.4, 1]]);
    P.beak *= 1 - s; P.happy *= 1 - s; P.look *= 1 - s; P.big *= 1 - s; P.cres *= 1 - s; P.puff *= 1 - s;
    P.wLift = lerp(P.wLift, 0, s); P.wDroop = lerp(P.wDroop, 0, s); P.wFlap *= 1 - s; P.tail = lerp(P.tail, 0.05, s);
    P.breath = lerp(P.breath, 1.8 * Math.sin(t * TAU * 0.2), s);
  }
  // -- turning round: the head leads, the body follows, the tail comes last
  const tr = clamp(v('turn'));
  P.turnH = ease(tr); P.turnB = ease((tr - 0.06) / 0.88); P.turnT = ease((tr - 0.1) / 0.8);   // all front-on at 0.5 (the springs make the head lead in motion)
  // ---- derived
  const fl = clamp(P.fl, -0.3, 1.5);
  P.rot = -P.lean;
  P.dx = P.bx - P.c * 2; P.dy = P.by + P.c * 13;
  P.sx = 1 + fl * 0.06 + P.sq * 0.08 + P.breath * 0.006 + (P.stretch || 0) * 0.08;
  P.sy = 1 + fl * 0.08 - P.sq * 0.1 + P.breath * 0.013 - (P.stretch || 0) * 0.1;
  const M = bodyMat(P);
  P.N = M(N0);
  let H = add(P.N, [NV0[0] + P.nvx, NV0[1] + P.nvy + fl * -2]);
  if (P.sleepK) { const B = M([-30, -108]); H = [lerp(H[0], B[0], P.sleepK), lerp(H[1], B[1], P.sleepK)]; }
  let ha = P.ha;
  if (tgt) {
    const hk = -tilt, tipL = [BEAK_ROOT[0] - BEAK_L, BEAK_ROOT[1] + 1];
    const Hik = [tgt[0] - rot(tipL, hk)[0], tgt[1] - rot(tipL, hk)[1]];
    const d = [Hik[0] - P.N[0], Hik[1] - P.N[1]], L = Math.hypot(d[0], d[1]), Lmax = 64;
    const Hc = L > Lmax ? [P.N[0] + d[0] * Lmax / L, P.N[1] + d[1] * Lmax / L] : Hik;
    const e = easeInOut(aw);
    H = [lerp(H[0], Hc[0], e), lerp(H[1], Hc[1], e)]; ha = lerp(ha, hk, e);
  }
  P.H = H; P.ha = ha;
  return P;
}
function bodyMat(P) {
  const c = Math.cos(P.rot), s = Math.sin(P.rot);
  return (p) => { const x = (p[0] - HP[0]) * P.sx, y = (p[1] - HP[1]) * P.sy; return [HP[0] + P.dx + x * c - y * s, HP[1] + P.dy + x * s + y * c]; };
}
// the head's facing: yaw 0 = profile left, PI/2 = front; past the middle it is drawn mirrored (sO = -1)
function headYaw(turnH, headTurn) { const sO = turnH > 0.5 ? -1 : 1; return { sO, yaw: Math.PI * clamp(0.5 - Math.abs(0.5 - turnH) + 0.5 * headTurn, 0, 0.5) }; }
const BC = [12, -64];
function yawOf(tu, minW) {
  const c = Math.cos(Math.PI * tu), k = (c < 0 ? -1 : 1) * Math.max(Math.abs(c), minW);
  return { c, k, shape: (p) => [k * (p[0] - BC[0]) + c * BC[0], p[1]], point: (p) => [c * p[0], p[1]] };
}
// where a feature at azimuth az (from the beak, toward us +) and latitude la sits on the head sphere, head-local
function sphereXY(yaw, az, la, r = HR) { const a = yaw + az; return { x: -r * Math.cos(a) * Math.cos(la), y: -r * Math.sin(la), z: Math.sin(a) * Math.cos(la) }; }
const beakLat = (yaw) => -0.06 - 0.16 * Math.sin(yaw);
// in 3/4 the beak's root swings in between the eyes (a picture-book cheat, like the eyes' spacing); 0 in profile and front-on
const beakAz = (yaw) => 0.3 * Math.sin(2 * yaw);
const beakRoot = (yaw) => sphereXY(yaw, beakAz(yaw), beakLat(yaw), HR * 0.9);
const beakC = (yaw) => Math.cos(yaw + beakAz(yaw));
const beakK = (yaw) => clamp(0.3 + 0.8 * beakC(yaw)) * 1.12;   // the profile beak's length (it stays readable in 3/4)
const eyeAz = (yaw) => lerp(1.15, 0.55, Math.sin(yaw));      // wide-set in profile, a cute spacing front-on

const K = { head: kernel(3.4, 0.62, 0.42, 9), body: kernel(2.3, 0.5, 0.7, 13), wing: kernel(1.9, 0.42, 0.9, 15), tail: kernel(1.6, 0.34, 1.15, 17) };
const LAG = { head: 0, body: 0.05, wing: 0.1, tail: 0.16 };

// ---------------------------------------------------------------- painting helpers (the design's: opaque base, wash, detail, shading, ink)
const inkW = (t) => 0.5 + 0.6 * Math.max(0, Math.sin(t * Math.PI * 6 + 1));
function formP(g, shape, col, o = {}) {
  g.save(); g.fillStyle = o.base || tint(col, 0.25); path(g, shape); g.fill(); g.restore();
  wash(g, shape, { color: col, opacity: o.op ?? 0.92, seed: o.seed ?? 11, edge: o.edge ?? 0.3, bleed: o.bleed ?? 0.03 });
  if (o.paint) { g.save(); path(g, shape); g.clip(); o.paint(g); g.restore(); }
  if (o.sh !== 0) shadeEdge(g, shape, { color: o.shCol || shade(col, 0.55), alpha: o.sh ?? 0.3, width: o.shw ?? 18, dx: o.dx ?? 6, dy: o.dy ?? -8 });
  if (o.fur) furEdge(g, shape, { color: shade(col, 0.12), count: o.fur, len: 4, width: 1.2, alpha: 0.4, seed: (o.seed ?? 11) + 3 });
  if (o.ink !== false) penLine(g, o.inkPts || shape, { closed: !o.inkPts, color: INK, w: o.w ?? 2.2, alpha: o.inkA ?? 0.8, seed: (o.seed ?? 11) + 5, wobble: 0.4, weight: inkW });
}
const sheenAt = (g, x, y, R, k = 1) => { pool(g, x, y, R * 0.55 * k, R * 0.38 * k, C.sheen[0], 0.5); pool(g, x + R * 0.28, y + R * 0.18, R * 0.4 * k, R * 0.3 * k, C.sheen[1], 0.45); };

// ---------------------------------------------------------------- props (module level, cached sprites)
const PROPS = new Map();
const prop = (key, box, res, fn) => { const k = key + res; if (!PROPS.has(k)) PROPS.set(k, sprite(bbox(box), res, fn, { seed: 5, grain: 0.12, margin: 0.05 })); return PROPS.get(k); };
// a big green leaf: the stem at (0, 0), the blade hanging along +y (down) when rot = 0, about 70 units long
const LEAF = smooth([[0, 6], [-12, 16], [-22, 34], [-20, 54], [-8, 70], [0, 78], [8, 70], [20, 54], [22, 34], [12, 16]]);
export function drawLeaf(g, x, y, rot2 = 0, s = 1, o = {}) {
  const sp = prop('leaf', LEAF.concat([[0, -4]]), 2.5, (gg) => {
    formP(gg, LEAF, '#7fa850', { base: '#9cc06a', sh: 0.3, shw: 10, dx: 4, dy: -3, w: 1.8, seed: 61, paint: (q) => { pool(q, -8, 34, 10, 22, '#c4dc8a', 0.45); pool(q, 10, 52, 12, 18, '#4e7a2e', 0.35); } });
    penLine(gg, [[0, 2], [0, 40], [0, 72]], { color: '#4e6a2a', w: 1.6, alpha: 0.7, seed: 62 });
    for (const [y0, d] of [[22, -1], [22, 1], [38, -1], [38, 1], [54, -1], [54, 1]]) penLine(gg, [[0, y0], [d * 10, y0 + 8], [d * 15, y0 + 14]], { color: '#4e6a2a', w: 1, alpha: 0.45, seed: 63 + y0 });
    penLine(gg, [[0, 8], [1, 0], [3, -5]], { color: '#5a4a2a', w: 2.4, alpha: 0.9, seed: 64 });
  });
  g.save(); g.translate(x, y); g.scale(1, 1 - 0.75 * clamp(o.flat || 0)); g.rotate(rot2); g.scale(s, s); drawSprite(g, sp); g.restore();   // flat: lying on the water, seen from the side
}
// a fluttering fall from `from` {x, y, rot} to `to` {x, y} (u 0..1): side-to-side swings, rocking as it goes
export function leafFall(u, from, to, o = {}) {
  const sw = o.swing ?? 60, n = o.swings ?? 2.5, e = clamp(u), fall = e * e * (3 - 2 * e) * 0.35 + e * 0.65;
  const ph = Math.sin(e * Math.PI * n);
  return { x: lerp(from.x, to.x, e) + sw * ph * Math.sin(Math.PI * e), y: lerp(from.y, to.y, fall) - 8 * Math.abs(ph) * Math.sin(Math.PI * e), rot: lerp(from.rot || 0, -1.4, ease(e / 0.3)) + 0.7 * ph * Math.sin(Math.PI * e) };
}
// the nest: 'back' (the far rim, behind her) and 'front' (the near rim and bowl, over her tummy). Root = the dove's root.
function nestTwigs(g, x0, x1, y0, y1, n, seed, a = 0.85) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * r(), x = x0 + (x1 - x0) * r(), L = 22 + 34 * r(), an = (r() - 0.5) * 0.6;
    penLine(g, [[x - Math.cos(an) * L / 2, y - Math.sin(an) * L / 2], [x + Math.cos(an) * L / 2, y + Math.sin(an) * L / 2]], { color: ['#5a3e26', '#7a5636', '#a07a50'][k % 3], w: 2 + r() * 1.5, alpha: a, seed: k }); }
}
const NEST_B = smooth([[-104, -26], [-92, -50], [0, -60], [96, -50], [110, -26], [0, -22]]);
const NEST_F = smooth([[-114, -30], [-76, -20], [0, -14], [90, -20], [120, -30], [112, 0], [56, 16], [-56, 16], [-108, 0]]);
export function drawNest(g, part, x = 0, y = 0, s = 1) {
  const sp = part === 'back'
    ? prop('nestB', NEST_B, 2, (gg) => formP(gg, NEST_B, '#6e4e30', { sh: 0.2, seed: 91, paint: (q) => { pool(q, 0, -30, 90, 14, '#3a2414', 0.4); nestTwigs(q, -104, 110, -60, -22, 34, 7); } }))
    : prop('nestF', NEST_F, 2, (gg) => formP(gg, NEST_F, '#8a6440', { base: '#7a5838', sh: 0.3, shw: 14, seed: 93, paint: (q) => {
      nestTwigs(q, -118, 118, -30, 16, 64, 11); pool(q, 0, 14, 110, 12, '#3a2414', 0.35);
      for (const [fx, fy, fr2] of [[-70, -24, -0.5], [64, -22, 0.4]]) { q.save(); q.translate(fx, fy); q.rotate(fr2); q.fillStyle = '#f2ece6'; q.beginPath(); q.ellipse(0, 0, 10, 4, 0, 0, TAU); q.fill(); q.restore(); } } }));
  g.save(); g.translate(x, y); g.scale(s, s); drawSprite(g, sp); g.restore();
}

// ---------------------------------------------------------------- eye: the series button (no lid, no lash, no brow)
function eyeDraw(g, R, E) {
  const open = clamp(E.open * (1 + 0.3 * E.big), 0, 1);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (E.happy > 0.5 && open > 0.02) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = Math.max(2.2, R * 0.32); g.beginPath(); g.arc(0, R * 0.8, R * 1.2, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
  if (open < 0.14) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(2.1, R * 0.3); g.beginPath(); g.arc(0, -R * 0.7, R * 1.2, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); g.restore(); return; }
  const Rb = R * (1 + 0.18 * E.big), ry = Rb * 1.06 * (0.35 + 0.65 * open), dx = E.dx || 0, dy = E.dy || 0, cres = clamp(E.cres);
  g.beginPath(); g.rect(-3 * Rb, -3 * Rb, 6 * Rb, 6 * Rb);
  if (cres > 0.01) { const c = 0.42 * cres; g.moveTo(-2 * Rb, 2 * Rb); g.lineTo(-2 * Rb, Rb * (1.3 - 1.6 * c)); g.quadraticCurveTo(0, -Rb * (1.6 * c - 0.2), 2 * Rb, Rb * (1.3 - 1.6 * c)); g.lineTo(2 * Rb, 2 * Rb); g.closePath(); }
  g.clip('evenodd');
  const ig = g.createRadialGradient(dx - 2, dy - 3, 1, dx, dy, Rb); ig.addColorStop(0, '#5a3a32'); ig.addColorStop(0.55, '#24161a'); ig.addColorStop(1, '#120a0c');
  g.fillStyle = ig; g.beginPath(); g.ellipse(dx, dy, Rb, ry, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(dx - Rb * 0.3, dy - ry * 0.36, Math.max(1.6, Rb * 0.3), 0, TAU); g.fill();
  g.restore();
}

export function makeDove3(res = 2, seed = 4, opts = {}) {
  const FACE0 = (opts.face ?? 1) < 0 ? -1 : 1;
  const s = (n) => seed * 100 + n;
  const darker = (sp, k = 0.8) => { const c = canvas(sp.c.width, sp.c.height), g = c.getContext('2d'); g.filter = `brightness(${k})`; g.drawImage(sp.c, 0, 0); return { ...sp, c }; };
  const spr = (shape, fn, sd) => sprite(bbox(shape), res, fn, { seed: s(sd), grain: 0.12 });
  // ---- painted once
  const tail = spr(TAIL, (g) => formP(g, TAIL, C.wing, { base: tint(C.wing, 0.3), sh: 0.25, shw: 10, seed: s(1), paint: (q) => {
    pool(q, 112, -54, 16, 20, C.tip, 0.75); pool(q, 120, -54, 6, 16, '#f4f0f4', 0.35);
    for (const dy of [-6, 4]) penLine(q, [[62, -60 + dy * 0.4], [118, -56 + dy]], { color: shade(C.wing, 0.4), w: 1, alpha: 0.35, seed: s(2) + dy });
  } }), 3);
  // the body: inked only where it is silhouette (not at the front-top, where the neck and head join it)
  const bodyInk = BODY.filter(([x, y]) => !(x < -4 && y < -60) && !(x < 0 && y < -96));
  const body = spr(BODY, (g) => {
    formP(g, BODY, C.body, { base: tint(C.body, 0.2), sh: 0.28, shw: 22, dx: 8, dy: 8, seed: s(10), fur: 30, ink: false, paint: (q) => {
      pool(q, -30, -60, 40, 34, C.breast, 0.85); pool(q, -36, -76, 18, 14, '#ffffff', 0.3); pool(q, 10, -104, 50, 12, '#ffffff', 0.25);
      sheenAt(q, -22, -98, HR, 0.9);
    } });
    const segs = []; let cur = [];
    for (let i = 0; i < BODY.length; i++) { const p = BODY[i], ok = !(p[0] < -4 && p[1] < -60) && !(p[0] < 0 && p[1] < -96); if (ok) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } }
    if (cur.length) { if (segs.length && !(BODY[0][0] < -4 && BODY[0][1] < -60)) segs[0] = cur.concat(segs[0]); else segs.push(cur); }
    for (const sg of segs) if (sg.length > 3) penLine(g, sg, { color: INK, w: 2.3, alpha: 0.8, seed: s(11), wobble: 0.4, weight: (t) => inkW(t) * Math.min(1, Math.sin(Math.PI * t) * 3) });
    void bodyInk;
  }, 12);
  const neck = spr(NECK, (g) => {
    g.fillStyle = tint(C.body, 0.15); path(g, NECK); g.fill();
    wash(g, NECK, { color: C.body, opacity: 0.92, seed: s(20), edge: 0 });
    g.save(); path(g, NECK); g.clip(); sheenAt(g, 0, 8, HR, 1); pool(g, 0, -14, 26, 10, '#ffffff', 0.2); g.restore();
    soften(g, 1.4 * res);
    furEdge(g, NECK, { color: C.body, count: 60, len: 6, width: 2.2, alpha: 0.9, seed: s(21), inner: 0.5 });
  }, 22);
  const head = spr(HEAD, (g) => {
    formP(g, HEAD, C.head, { base: tint(C.head, 0.3), sh: 0.22, shw: HR * 0.4, dx: 6, dy: -6, seed: s(23), ink: false, paint: (q) => {
      pool(q, -HR * 0.15, -HR * 0.5, HR * 0.5, HR * 0.3, '#ffffff', 0.35);
      pool(q, HR * 0.45, HR * 0.75, HR * 0.6, HR * 0.35, C.sheen[0], 0.25);
    } });
  }, 24);
  const wingFold = spr(WING, (g) => formP(g, WING, C.wing, { base: tint(C.wing, 0.3), sh: 0.3, shw: 12, dx: 3, dy: 6, seed: s(30), paint: (q) => {
    pool(q, 87, -60, 34, 12, C.tip, 0.7);
    for (const [x, y] of [[18, -84], [40, -78]]) { pool(q, x, y, 9, 3.5, C.bar, 0.7); pool(q, x + 14, y + 3, 7, 3, C.bar, 0.55); }
    for (let k = 0; k < 3; k++) penLine(q, [[43 + k * 8, -76 + k * 4], [105, -60]], { color: shade(C.wing, 0.5), w: 1.1, alpha: 0.4, seed: s(31) + k });
    pool(q, 5, -94, 26, 8, '#ffffff', 0.25);
  } }), 32);
  const wingFoldFar = darker(wingFold, 0.84);
  const chest = spr(CHEST, (g) => formP(g, CHEST, C.body, { base: tint(C.body, 0.2), sh: 0.26, shw: 16, dx: 6, dy: 6, seed: s(40), fur: 24, paint: (q) => {
    pool(q, 0, 8, 38, 34, C.breast, 0.85); pool(q, -10, -6, 16, 12, '#ffffff', 0.3); sheenAt(q, -24, -40, HR, 0.7); sheenAt(q, 20, -40, HR, 0.7);
  }, inkPts: CHEST.slice(Math.floor(CHEST.length * 0.12), Math.floor(CHEST.length * 0.88)) }), 41);
  const shoulder = spr(SHOULDER, (g) => formP(g, SHOULDER, C.wing, { base: tint(C.wing, 0.3), sh: 0.3, shw: 8, seed: s(42), paint: (q) => { pool(q, 4, 30, 9, 12, C.tip, 0.6); pool(q, 0, -6, 4, 8, C.bar, 0.6); } }), 43);
  const beakUp = sprite(bbox(BEAK_UP.concat([[-2, -9], [4, -9]])), res * 1.5, (g) => {
    formP(g, BEAK_UP, C.beak, { sh: 0.2, shw: 3, w: 1.6, seed: s(50), paint: (q) => pool(q, -6, -3, 6, 2, '#ffffff', 0.4) });
    g.fillStyle = '#eadcdc'; g.beginPath(); g.ellipse(-1.5, -4.5, 4.6, 2.5, -0.15, 0, TAU); g.fill(); pool(g, -1.5, -5, 3, 1.5, '#ffffff', 0.4);
  }, { seed: s(51), grain: 0.1 });
  const beakLo = sprite(bbox(BEAK_LO), res * 1.5, (g) => formP(g, BEAK_LO, shade(C.beak, 0.08), { sh: 0.2, shw: 3, w: 1.5, seed: s(52) }), { seed: s(53), grain: 0.1 });
  const BOW = [[-20, -12], [20, -12], [20, 20], [-20, 20]];
  const bow = sprite(bbox(BOW), res * 1.3, (g) => {
    for (const d of [-1, 1]) {
      formP(g, smooth([[0, 0], [d * 8, 6], [d * 12, 18], [d * 6, 17], [d * 2, 6]]), shade(C.bow, 0.1), { sh: 0.2, shw: 3, w: 1.5, seed: s(55) + d });
      formP(g, smooth([[0, 0], [d * 10, -9], [d * 18, -6], [d * 18, 5], [d * 10, 6]]), C.bow, { sh: 0.25, shw: 5, w: 1.6, seed: s(57) + d, paint: (q) => pool(q, d * 11, -4, 5, 3, '#ffffff', 0.4) });
    }
    formP(g, ellipse(0, 0, 5, 5.5, 14), shade(C.bow, 0.15), { sh: 0.2, shw: 3, w: 1.6, seed: s(59) });
  }, { seed: s(60), grain: 0.1 });
  const PUFF = ellipse(0, 0, 24, 21, 30);
  const puff = spr(PUFF, (g) => { formP(g, PUFF, C.body, { base: tint(C.body, 0.2), sh: 0.18, shw: 8, seed: s(62), ink: false, paint: (q) => { sheenAt(q, -2, -4, 30, 1); pool(q, -4, 12, 16, 8, C.breast, 0.6); } }); soften(g, 0.8 * res);
    penLine(g, ellipse(0, 0, 24, 21, 30).slice(7, 19), { color: INK, w: 1.6, alpha: 0.5, seed: s(63) }); }, 64);
  // flight wing parts: grey with dark tips, the two wing bars on the arm's coverts
  const wingPart = (shape, sd, covert) => spr(shape, (g) => formP(g, shape, C.wing, { base: tint(C.wing, 0.25), sh: 0.3, shw: 14, dx: -5, dy: 3, seed: s(sd), paint: (q) => {
    if (covert) { for (const [x, y] of [[8, -40], [22, -34]]) pool(q, x, y, 4.5, 11, C.bar, 0.65);
      for (let r = 0; r < 3; r++) { const y = -22 - r * 24; penLine(q, [[-14, y + 4], [0, y - 2], [14, y + 1], [30, y - 3], [44, y + 2]], { color: shade(C.wing, 0.4), w: 1, alpha: 0.32, seed: s(sd) + r }); }
      pool(q, 0, -70, 16, 20, '#ffffff', 0.25);
    } else { pool(q, 10, -50, 22, 22, C.tip, 0.55); }
  } }), sd + 9);
  const arm = wingPart(ARM, 150, true), hand = wingPart(HAND, 170, false);
  const prims = PRIM.map(([, , , L], i) => { const f = FEATHER(L); return spr(f, (g) => formP(g, f, C.wing, { base: tint(C.wing, 0.2), sh: 0.2, shw: 6, seed: s(60 + i), w: 1.5, paint: (q) => {
    pool(q, 0, -L * 0.72, 12, L * 0.32, C.tip, 0.8); penLine(q, [[0, 16], [0.5, -L + 8]], { color: shade(C.wing, 0.5), w: 1, alpha: 0.45, seed: s(80 + i) });
  } }), 100 + i); });
  const W_NEAR = { arm, hand, prims }, W_FAR = { arm: darker(arm), hand: darker(hand), prims: prims.map((p) => darker(p)) };

  // ---- drawing pieces
  function drawWing(g, parts, sh, baseRot, cfg, far) {
    const k = far ? 0.88 : 1;
    g.save(); g.translate(sh[0], sh[1]); g.rotate(baseRot + cfg.a * k + (far ? -0.16 : 0)); g.scale(WK, WK);
    const wr = [WRIST[0] * cfg.w, WRIST[1] * cfg.ak];
    g.save(); g.translate(wr[0], wr[1]); g.rotate(cfg.h * k);
    g.save(); g.scale(cfg.w, cfg.hk);
    for (let i = PRIM.length - 1; i >= 0; i--) {
      const [x, y, a] = PRIM[i], closed = 0.06 + i * 0.014;
      g.save(); g.translate(lerp(8 + i * 3, x, cfg.sp), lerp(-46 - i * 2, y, cfg.sp)); g.scale(1 / cfg.w, 1 / cfg.hk); g.rotate(lerp(closed, a, cfg.sp)); g.scale(1, cfg.fk);
      drawSprite(g, parts.prims[i]); g.restore();
    }
    drawSprite(g, parts.hand);
    g.restore(); g.restore();
    g.save(); g.scale(cfg.w, cfg.ak); drawSprite(g, parts.arm); g.restore();
    g.restore();
  }
  // a tiny tidy leg: the feathered thigh tucked in the belly, the heel (the bird's ankle) bending BACK, coral toes
  function drawLeg(g, hip, foot, curl, far, dir = 1) {
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.hypot(dx, dy) || 1;
    const sc = Math.max(1, d / (LEG_A + LEG_B) * 1.0001), a = LEG_A * sc, b = LEG_B * sc;
    const ux = dx / d, uy = dy / d, px = uy, py = -ux;
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    const heel = [hip[0] + ux * x + px * h * dir, hip[1] + uy * x + py * h * Math.abs(dir)];
    const col = far ? shade(C.leg, 0.18) : C.leg;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = far ? shade(C.body, 0.2) : C.body; g.lineWidth = 12;
    g.beginPath(); g.moveTo(hip[0], hip[1] - 4); g.lineTo(lerp(hip[0], heel[0], 0.75), lerp(hip[1], heel[1], 0.75)); g.stroke();
    const seg = (p0, p1, w) => { g.strokeStyle = rgba(INK, 0.75); g.lineWidth = w + 2; g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
    seg(L2(heel, hip, 0.15), heel, 4.2); seg(heel, foot, 3.8);
    const td = (dir < 0 ? -1 : 1) * Math.max(Math.abs(dir), 0.3);
    g.translate(foot[0], foot[1]); g.scale(td, 1);
    const toe = (len, ang) => { const a1 = ang + curl * 1.1 * (Math.cos(ang) < 0 ? -1 : 1) * -1; const m = [Math.cos(ang + (a1 - ang) * 0.4) * len * 0.55, Math.sin(ang + (a1 - ang) * 0.4) * len * 0.55];
      const e = [m[0] + Math.cos(a1 + (a1 - ang) * 0.8) * len * 0.5 * (1 - curl * 0.3), m[1] + Math.sin(a1 + (a1 - ang) * 0.8) * len * 0.5 * (1 - curl * 0.3)];
      for (const [w, cc] of [[4.6, rgba(INK, 0.72)], [2.8, col]]) { g.strokeStyle = cc; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(m[0], m[1], e[0], e[1]); g.stroke(); } };
    toe(10, Math.PI - 0.22); toe(9, Math.PI - 0.05); toe(8, Math.PI - 0.36); toe(6.5, 0.25);
    g.restore();
  }
  const L2 = (a, b2, k) => [lerp(a[0], b2[0], k), lerp(a[1], b2[1], k)];
  function drawHead(g, R, st) {
    const h = R.head, { H, ha, yaw, sO } = h, cy = Math.cos(yaw);
    // ONE ink line along the head's outer arc only (it leaves out the side where the neck joins)
    const nd = rot([(R.N[0] - H[0]) * sO, R.N[1] - H[1]], -ha), an = Math.atan2(nd[1], nd[0]);
    g.save(); g.translate(H[0], H[1]); g.scale(sO, 1); g.rotate(ha);
    drawSprite(g, head);
    const arc = []; for (let i = 0; i <= 48; i++) { const a = an + 1.05 + (TAU - 2.1) * i / 48; arc.push([Math.cos(a) * HR * 1.02, Math.sin(a) * HR * 0.97]); }
    penLine(g, arc, { color: INK, w: 2.4, alpha: 0.8, seed: s(70), wobble: 0.4, weight: (t) => inkW(t) * Math.min(1, Math.sin(Math.PI * t) * 4) });
    // face features: points on the sphere
    const E = eyeAz(yaw), lk = h.look;
    const feats = [];
    for (const sd of [1, -1]) {
      const e = sphereXY(yaw, sd * E, 0.12 + 0.05 * lk), c = sphereXY(yaw, sd * (E + 0.18), -0.32, HR * 0.98);
      feats.push({ sd, e, c });
    }
    g.save(); path(g, HEAD); g.clip();
    for (const f of feats) if (f.c.z > 0.05) pool(g, f.c.x, f.c.y, 10 * (0.5 + 0.5 * f.c.z), 6.5, C.cheek, 0.5 * Math.min(1, f.c.z * 1.5) + 0.3 * h.blush);
    const lim = HR - EYE_R * 1.9;
    for (const f of feats) { if (f.e.z < -0.12) continue;
      const ex = clamp(f.e.x, -lim, lim);
      g.save(); g.translate(ex, f.e.y); eyeDraw(g, EYE_R, { open: h.eye, big: h.big, happy: h.happy, cres: h.cres, dx: -EYE_R * 0.25 * lk * 0, dy: -lk * 1.8 }); g.restore(); }
    g.restore();
    // the beak (her one-piece mouth): in profile and 3/4 a small soft beak whose lower half swings open; seen nearly
    // end-on it becomes a little wedge pointing at us, with the gape below it
    const open = clamp(h.beak), root = beakRoot(yaw), bk = beakK(yaw);
    if (beakC(yaw) > 0.1) {
      g.save(); g.translate(root.x, root.y + 1); g.scale(bk, 1.12);
      const aL = -open * 0.62, aU = open * 0.2;   // (facing left: a negative turn drops the lower tip)
      if (open > 0.02) { const tipL = rot([-BEAK_L * 0.86, 4], aL);
        g.save(); g.fillStyle = C.mouth; g.beginPath(); g.moveTo(0, 0); g.lineTo(-BEAK_L * 0.85, rot([-BEAK_L, 0.5], aU)[1] + 1); g.lineTo(tipL[0], tipL[1]); g.lineTo(0, 6); g.closePath(); g.fill();
        pool(g, tipL[0] * 0.6, tipL[1] * 0.6 + 1, 5, 3, '#e07a8a', 0.8); g.restore(); }
      g.save(); g.rotate(aL); drawSprite(g, beakLo); g.restore();
      g.save(); g.rotate(aU); drawSprite(g, beakUp); g.restore();
      g.restore();
    }
    const fb = ease(1 - beakC(yaw) / 0.4);
    if (fb > 0.001) {
      g.save(); g.translate(root.x, root.y + 2); g.scale(fb, fb);
      if (open > 0.02) { g.fillStyle = C.mouth; g.beginPath(); g.ellipse(0, 10 + 2 * open, 5.5, 1 + 5 * open, 0, 0, TAU); g.fill(); pool(g, 0, 12 + 3 * open, 3, 2, '#e07a8a', 0.8); }
      g.fillStyle = shade(C.beak, 0.08); g.beginPath(); g.moveTo(-5, 9 + 6 * open); g.quadraticCurveTo(0, 15 + 8 * open, 5, 9 + 6 * open); g.quadraticCurveTo(0, 11 + 6 * open, -5, 9 + 6 * open); g.fill();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.1; g.stroke();
      g.fillStyle = C.beak; g.beginPath(); g.moveTo(-7, -3); g.quadraticCurveTo(0, -6, 7, -3); g.quadraticCurveTo(5, 6, 0, 12); g.quadraticCurveTo(-5, 6, -7, -3); g.fill();
      g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.2; g.stroke();
      g.fillStyle = '#f4ecec'; g.beginPath(); g.ellipse(0, -3, 6, 2.6, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-1.5, -0.5); g.lineTo(-0.8, 6); g.stroke();
      g.restore();
    }
    g.restore();
  }
  const gripLocal = (h) => { const root = beakRoot(h.yaw), cy = beakK(h.yaw); return [root.x - BEAK_L * 0.62 * cy, root.y + 4.5]; };
  const toWorld = (h, p) => { const r = rot(p, h.ha); return [h.H[0] + h.sO * r[0], h.H[1] + r[1]]; };

  // ---- assemble a rig from the per-part postures
  function rig(raw, ph, pb, pw, pt) {
    const rd = [raw.rdx, raw.rdy];
    const yB = yawOf(pb.turnB || 0, 0.42), yT = yawOf(pt.turnT || 0, 0);
    const Mb = bodyMat(pb), M = (p) => add(yB.shape(Mb(p)), rd);
    const front = ease(1 - Math.abs(yB.c) / 0.5);
    const R = { rd, body: pb, M, Mb, yB, yT, front, chestAt: M(BC) };
    const hy = headYaw(ph.turnH || 0, ph.turn);
    R.head = { H: add(yB.point(ph.H), rd), ha: ph.ha, yaw: hy.yaw, sO: hy.sO, beak: ph.beak, eye: clamp(ph.eye, 0, 1.2), happy: ph.happy, look: ph.look, big: ph.big, blush: ph.blush, cres: ph.cres };
    R.N = add(yB.point(Mb(N0)), rd); R.sleepK = ph.sleepK || 0; R.puff = ph.puff; R.leaf = raw.leaf; R.nest = raw.nest;
    const liftRot = -0.42 * clamp(pw.wLift / 0.35);
    const flick = pw.wFlap > 0 ? -clamp(pw.wFlap) * (0.08 + 0.42 * (0.5 - 0.5 * Math.cos(((raw.t || 0) - LAG.wing) * pw.flapRate * TAU))) : 0;
    R.foldRot = liftRot + flick + 0.16 * clamp(pw.wDroop);
    R.open = Math.max(clamp(pw.fly), ease((pw.wLift - 0.35) / 0.25));
    let T = mixW(FOLD, RAISED, clamp((pw.wLift - 0.35) / 0.65));
    if (pw.fly > 0) T = mixW(T, pw.wingCfg || beatWing(0), clamp(pw.fly));
    const cfg = mixW(FOLD, T, clamp((R.open - 0.5) / 0.35));
    cfg.a += liftRot;
    R.wing = cfg; R.wingDrop = pw.wDroop * 3; R.clap = raw.clap;
    R.tail = { a: pb.rot + pt.tail, fan: pt.fan };
    const ph0 = raw.walkPhase, air = clamp(raw.air), feet = [], trn = clamp(raw.turnRaw || 0);
    for (const [hip, off, isNear] of [[HIP_F, 0.5, false], [HIP_N, 0, true]]) {
      let [fx, fy, curl] = walkFoot(ph0 + off + 0.05);
      if (trn > 0) { const mid = isNear ? 6 : -6, w1 = isNear ? [0.08, 0.3] : [0.3, 0.52], w2 = isNear ? [0.55, 0.72] : [0.72, 0.9];
        const u1 = clamp((trn - w1[0]) / (w1[1] - w1[0])), u2 = clamp((trn - w2[0]) / (w2[1] - w2[0])), x0 = fx;
        fx = lerp(lerp(x0, mid, easeInOut(u1)), -x0, easeInOut(u2)); const lift = Math.sin(Math.PI * u1) + Math.sin(Math.PI * u2); fy -= 7 * lift; curl = Math.max(curl, 0.7 * lift); }
      let f = [fx + rd[0], fy + rd[1]], cu = curl;
      let hw = M(hip);
      if (front > 0) hw = [lerp(hw[0], R.chestAt[0] + (isNear ? 9 : -9), front), hw[1]];
      if (air > 0) { const tk = add(hw, rot([raw.tuck[0] + (isNear ? 0 : 5), raw.tuck[1]], pb.rot * 0.5)); f = [lerp(f[0], tk[0], air), lerp(f[1], tk[1], air)]; cu = lerp(cu, raw.tuckCurl, air); }
      feet.push({ hip: hw, foot: f, curl: cu, far: !isNear, dir: yB.c });
    }
    R.feet = feet;
    return R;
  }
  const fillRaw = (raw, st, t) => { raw.walkPhase = st.walk || 0; raw.t = t; raw.turnRaw = st.turn || 0; return raw; };
  const faceOf = (st) => ((st.face ?? FACE0) < 0 ? -1 : 1);
  function rigFromState(st) { const p = fillRaw(solve(st, 0), st, st.t || 0); return rig(p, p, p, p, p); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map(); const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = fillRaw(solve(cur, 0), cur, t);
    const f = (k) => ({ ...cur, ...filtered(poseFn, t, K[k], since, cache), t });
    return { R: rig(raw, solve(f('head'), LAG.head), solve(f('body'), LAG.body), solve(f('wing'), LAG.wing), solve(f('tail'), LAG.tail)), st: cur };
  }

  function paint(g, R, st) {
    const b = R.body, Mb = R.Mb, F = R.front, turning = R.yB.c < 0.999, folded = R.open < 0.5;
    g.save(); if (faceOf(st) < 0) g.scale(-1, 1);
    const bodySpace = () => { g.translate(R.rd[0], R.rd[1]); g.translate((R.yB.c - R.yB.k) * BC[0], 0); g.scale(R.yB.k, 1); };
    const foldAt = (sp, sh, r2) => { g.save(); bodySpace(); g.translate(sh[0], sh[1]); if (F > 0) g.scale(Math.max(0.02, 1 - F), 1); g.rotate(b.rot + r2); g.translate(-SH_N[0], -SH_N[1]); drawSprite(g, sp); g.restore(); };
    const wingAt = (parts, sh, far) => { g.save(); bodySpace(); drawWing(g, parts, sh, b.rot, R.wing, far); g.restore(); };
    const turnWing = (isFar) => {
      const [cx, cy] = R.chestAt, sy = 0.7 + 0.3 * F, sdN = R.yB.k < 0 ? -1 : 1, sd = isFar ? -sdN : sdN;
      const sSide = R.M(isFar ? SH_F2 : SH_O), sFront = [cx + sd * 32, cy - 24 * sy];
      const S = [lerp(sSide[0], sFront[0], F), lerp(sSide[1] + R.wingDrop, sFront[1], F)];
      const thSide = b.rot + R.wing.a * (isFar ? 0.88 : 1) + (isFar ? -0.16 : 0), thFront = Math.PI / 2 - lerp(1.15, -0.75, clamp((R.wing.a + 0.35) / 2.8));
      const cfg = { ...R.wing, w: R.wing.w * lerp(1, 0.5, F), h: R.wing.h * lerp(isFar ? 0.88 : 1, 0.5, F) };
      g.save(); g.translate(S[0], S[1]); g.scale(lerp(R.yB.k, sd, F), 1);
      drawWing(g, isFar && F < 0.5 ? W_FAR : W_NEAR, [0, 0], lerp(thSide, thFront, F) - cfg.a, cfg, false);
      g.restore();
    };
    if (folded) foldAt(wingFoldFar, add(Mb(SH_F), [0, R.wingDrop]), R.foldRot * 0.8 + 0.07);
    else if (turning) turnWing(true);
    else wingAt(W_FAR, add(Mb(SH_F2), [0, R.wingDrop]), true);
    g.save(); bodySpace(); const tp = Mb(T0); g.translate(tp[0], tp[1]); g.scale(R.yT.k / R.yB.k, 1); g.rotate(R.tail.a); g.scale(1, 1 + R.tail.fan * 0.4); g.translate(-T0[0], -T0[1]); drawSprite(g, tail); g.restore();
    if (st.legs !== false && R.nest < 0.5) for (const f of R.feet) drawLeg(g, f.hip, f.foot, f.curl, f.far, f.dir);
    // the neck: soft, un-inked, behind the body (it shows only where the head moves away from the body)
    const N = R.N, H = R.head.H, dx = H[0] - N[0], dy = H[1] - N[1], L = Math.hypot(dx, dy);
    g.save(); g.translate((N[0] + H[0]) / 2, (N[1] + H[1]) / 2); g.rotate(Math.atan2(dy, dx)); g.scale(Math.max(0.85, (L + 36) / 64), (1 + 0.06 * clamp(b.fl)) * (1 - 0.22 * F)); drawSprite(g, neck); g.restore();
    g.save(); bodySpace(); const hp = Mb(HP); g.translate(hp[0], hp[1]); g.rotate(b.rot); g.scale(b.sx, b.sy); g.translate(-HP[0], -HP[1]); drawSprite(g, body); g.restore();
    if (folded && turning) foldAt(wingFold, add(Mb(SH_N), [0, R.wingDrop]), R.foldRot);
    if (!folded && turning) turnWing(false);
    if (F > 0.001) {
      const [cx, cy] = R.chestAt, sy = 0.7 + 0.3 * F;
      g.save(); g.translate(cx, cy); g.scale(F * (1 + 0.06 * clamp(b.fl)), sy * b.sy); drawSprite(g, chest); g.restore();
      if (folded) for (const sd of [-1, 1]) { g.save(); g.translate(cx + sd * 44 * F, cy - 4 * sy); g.scale(sd * F, sy); g.rotate(-0.1 + R.foldRot * 0.5); drawSprite(g, shoulder); g.restore(); }
    }
    // the throat puff (cooing): a soft round swelling at the front of the neck
    const yc = Math.cos(R.head.yaw), sO = R.head.sO;
    drawHead(g, R, st);
    // the throat puff (cooing): a soft round swelling under her chin
    if (R.puff > 0.01) { const h = R.head, p = toWorld(h, [-HR * 0.3 * Math.cos(h.yaw), HR * 0.92]), k = 0.45 + 0.65 * clamp(R.puff);
      g.save(); g.translate(p[0], p[1]); g.scale(sO * k * (0.8 + 0.2 * Math.abs(yc)), k); drawSprite(g, puff); g.restore(); }
    if (R.leaf) { const h = R.head, q = toWorld(h, gripLocal(h)); drawLeaf(g, q[0], q[1], h.ha * 0.6 * h.sO, 0.85); }
    // the cornflower bow, under her chin at the front of the neck (over a folded wing, under an open one)
    const drawBow = () => { const h = R.head, ch = toWorld(h, [HR * 0.16 * Math.cos(h.yaw), HR * 0.9]), p = L2(ch, L2(N, H, 0.5), 0.35), k = 0.86 + 0.14 * Math.sin(h.yaw);
      g.save(); g.translate(p[0] - sO * 6 * yc, p[1] + 2); g.rotate(0.15 * h.ha * sO); g.scale(k * (0.78 + 0.22 * Math.sin(h.yaw)), k); drawSprite(g, bow); g.restore(); };
    if (!folded) drawBow();
    if (folded && !turning) foldAt(wingFold, add(Mb(SH_N), [0, R.wingDrop]), R.foldRot);
    else if (!folded && !turning) wingAt(W_NEAR, add(Mb(SH_O), [0, R.wingDrop]), false);
    if (folded) drawBow();
    // the clap: three little ink ticks where the wingtips meet over her back
    if (R.clap > 0.3) { const sh = R.M(SH_O), a = b.rot + R.wing.a, tip = add(sh, rot([0, -(88 * R.wing.ak + 66 * R.wing.hk) * WK - 8], a));
      g.save(); g.globalAlpha *= clamp((R.clap - 0.3) / 0.4); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 2.2; g.lineCap = 'round';
      for (const da of [-0.7, 0, 0.7]) { const d = rot([0, -1], a + da); g.beginPath(); g.moveTo(tip[0] + d[0] * 10, tip[1] + d[1] * 10); g.lineTo(tip[0] + d[0] * 22, tip[1] + d[1] * 22); g.stroke(); }
      g.restore(); }
    g.restore();
  }
  // page coordinates: o = { x, y, scale } (the stager's translate(x, y) scale(scale)); the facing is built in
  const toCaller = (p, st, o = {}) => { const f = faceOf(st), k = o.scale ?? 1; return { x: (o.x ?? 0) + f * k * p[0], y: (o.y ?? 0) + k * p[1] }; };
  const beakTipOf = (R, st, o) => { const h = R.head, root = beakRoot(h.yaw), cy = beakK(h.yaw);
    const p = toCaller(toWorld(h, [root.x - BEAK_L * cy, root.y + 2]), st, o); let a = h.ha + Math.PI; if (h.sO < 0) a = Math.PI - a; if (faceOf(st) < 0) a = Math.PI - a; return { ...p, angle: a }; };
  const leafOf = (R, st, o) => { const h = R.head, q = toCaller(toWorld(h, gripLocal(h)), st, o); let r = h.ha * 0.6 * h.sO; if (faceOf(st) < 0) r = -r; return { ...q, rot: r, s: 0.85 * (o.scale ?? 1) }; };
  const atR = (poseFn, t, o) => rigAt(poseFn, t, o).R;
  return {
    STRIDE, colors: C,
    draw(g, st = {}) { paint(g, rigFromState(st), st); },
    drawAt(g, poseFn, t, o = {}) { const { R, st } = rigAt(poseFn, t, o); paint(g, R, st); },
    headAt(poseFn, t, o = {}) { return toCaller(atR(poseFn, t, o).head.H, poseFn(t), o); },
    headOf(st = {}, o = {}) { return toCaller(rigFromState(st).head.H, st, o); },
    beakAt(poseFn, t, o = {}) { return beakTipOf(atR(poseFn, t, o), poseFn(t), o); },
    beakOf(st = {}, o = {}) { return beakTipOf(rigFromState(st), st, o); },
    eyeAt(poseFn, t, o = {}) { const R = atR(poseFn, t, o), h = R.head, e = sphereXY(h.yaw, eyeAz(h.yaw), 0.12); return toCaller(toWorld(h, [e.x, e.y]), poseFn(t), o); },
    leafAt(poseFn, t, o = {}) { return leafOf(atR(poseFn, t, o), poseFn(t), o); },
    leafOf(st = {}, o = {}) { return leafOf(rigFromState(st), st, o); },
    feetAt(poseFn, t, o = {}) { const st = poseFn(t); return atR(poseFn, t, o).feet.map((f) => toCaller(f.foot, st, o)); },
    feet(st = {}, o = {}) { return rigFromState(st).feet.map((f) => toCaller(f.foot, st, o)); },
    shadow(g, st = {}, height = 0) {
      const p = solve(st, 0), hgt = height - p.rdy, k = 1 / (1 + hgt / 110);
      g.save(); if (faceOf(st) < 0) g.scale(-1, 1); g.translate(0, height); g.globalAlpha *= 0.5 * k; pool(g, 16, 2, 92 * (0.7 + 0.3 * k), 12, '#3a2e28', 0.5); g.restore();
    },
  };
}
