// The Town Mouse and the Country Mouse: shots, camera, timing and acting (cousins3 mice, puppy3, marmalade3 + cat3's
// cushion, the maid prop) on the painted sets of scene.js.
//
// Same architecture as fables/ant-and-grasshopper/story.js. The cast are rigs drawn with drawAt (follow-through) from a
// pose FUNCTION of time, so every number eases and nothing pops. Each place is one continuous performance (the country
// morning, supper in the burrow, the tabletop feast, the dining floor with Marmalade and the puppy, the mousehole, the
// way home, goodnight); the shots are cameras on it, eased, cut or dissolved. Gaits are distance-driven (the root moves
// by exactly gait phase x stride x scale), so feet stay planted. Mouths follow the voice envelopes (country c*, town t*).
// Beat times were measured from the voice envelopes (build/town-and-country-mouse/timeline.json, 24 Hz speech runs).
// The mice are framed with the sets' hero views (mice ~25-35% of the frame), the ground kept above the caption band.
import { W, H, canvas, clamp, lerp, span, ease, rgba } from '../../engine/watercolor.js';
import { cam, makeStage } from '../../engine/stage.js';
import { makeCousin3, walkRest, drawProp, tumbleOffset } from '../../engine/characters/cousins3.js';
import { makePuppy3, skidX } from '../../engine/characters/puppy3.js';
import { makeMarmalade3, walkRest as catRest, HOP, CUSHION } from '../../engine/characters/marmalade3.js';
import { drawCushion } from '../../engine/characters/cat3.js';
import { INK } from '../../engine/characters/kit.js';
import * as SC from './scene.js';
const { view, COUNTRY: CO, BURROW: BU, JOURNEY: JO, TOWN: TW, DINING: DN, TABLE: TB, HOLE: HO } = SC;

let S;
const R = {};
const cTalk = (t) => S.talk(['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08'], t);
const tTalk = (t) => S.talk(['t01', 't02', 't03', 't04', 't05', 't06'], t);

// ---------------------------------------------------------------- timing helpers
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const sm = (t, a, b) => s5((t - a) / (b - a));
const bump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));
const hold = (t, a, b, r = 0.4) => bump(t, a - r, a, b, b + r);
const phase = (t, a, len) => { const u = (t - a) / len; return u > 0 && u < 1 ? u : 0; };
const mixv = (a, b, k) => { const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); return { z, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
function camPath(t, v0, moves) {
  let c = typeof v0 === 'function' ? v0(t) : v0;
  for (const m of moves) {
    if (m.cut !== undefined) { if (t >= m.cut) c = typeof m.v === 'function' ? m.v(t) : m.v; continue; }
    c = mixv(c, typeof m[2] === 'function' ? m[2](t) : m[2], sm(t, m[0], m[1]));
  }
  return c;
}
const cams = (v0, moves) => (t) => camPath(t, v0, moves);
// a camera on (cx, ground gy) at zoom z, with that ground at screen y sy (so the cast stand clear of the caption band)
const V = (cx, gy, z, sy = 800) => view(cx, gy - (sy - 540) / z, z);
const HV = (v, dz = 1) => view(v.cx, v.cy, v.z * dz);
const wig = (t, a, b, f = 9) => hold(t, a, b, 0.25) * Math.sin((t - a) * f);
// distance 0 -> D over [t0, t1]: speeding up over the fraction ai of the time, steady, slowing over the last ao
function travel(t, t0, t1, D, ai = 0.25, ao = 0.25) {
  const u = clamp((t - t0) / (t1 - t0)), area = 1 - ai / 2 - ao / 2;
  let s;
  if (ai > 0 && u < ai) s = u * u / (2 * ai);
  else if (u < 1 - ao || ao <= 0) s = ai / 2 + (Math.min(u, 1) - ai);
  else { const r = 1 - u; s = area - r * r / (2 * ao); }
  return D * s / area;
}
const gaitAmt = (t, t0, t1, out = 0.35) => bump(t, t0 - 0.12, t0 + 0.12, t1, t1 + out);
// a walk of about px pixels at scale s that ends on a resting step (units)
const wdist = (px, s, stride) => walkRest(Math.abs(px) / s / stride) * stride;

// ---------------------------------------------------------------- drawing the cast
// A = { pose(t), root(t) -> {x, y, s, face, rot?} }; face +1: as drawn (facing LEFT), -1: mirrored (facing RIGHT)
function drawRig(g, rig, A, t, since, o = {}) {
  const r = A.root(t);
  g.save(); g.translate(r.x, r.y); if (r.rot) g.rotate(r.rot); g.scale(r.face * r.s, r.s);
  if (o.shadow !== false && !o.only) rig.shadow(g, A.pose(t));
  rig.drawAt(g, A.pose, t, { since, only: o.only });
  g.restore();
}
const item = (rig, A, t, since, on = true, o = {}) => ({ on, y: on ? (o.y ?? A.root(t).y) : 0, draw: (g) => drawRig(g, rig, A, t, since, o) });
function drawCast(g, list) { list.filter((a) => a && a.on).sort((a, b) => a.y - b.y).forEach((a) => a.draw(g)); }
const oOf = (A, t, since) => { const r = A.root(t); return { x: r.x, y: r.y, scale: r.s, face: r.face, since }; };
// a mouse peeping over a rim (the cup's front lip / the mousehole's sill): its head, the rim's front, then its paws
function peepAt(g, rig, A, t, since, rimY, front, o = {}) {
  const r = A.root(t), q = A.pose(t), p = rig.paws({ ...q, peep: 1 }, { x: 0, y: 0, scale: r.s, face: r.face }), yy = rimY - (p.near.y + p.far.y) / 2 + 2 + (q.sink || 0);
  const B = { pose: A.pose, root: (tt) => ({ ...A.root(tt), y: yy }) };
  if (o.full) drawRig(g, rig, B, t, since, { shadow: false }); else drawRig(g, rig, B, t, since, { only: 'head' });
  if (front) front(g);
  if ((q.peep ?? 1) > 0.5) drawRig(g, rig, B, t, since, { only: 'paws' });
}
const peepY = (rig, q, rimY, s, face) => { const p = rig.paws({ ...q, peep: 1 }, { x: 0, y: 0, scale: s, face }); return rimY - (p.near.y + p.far.y) / 2 + 2; };
// free props: drawn in rig space (the rig faces RIGHT inside, mirrored to face LEFT), so a held prop and its free copy match
function propAt(g, name, p, s, face, rot = 0) { g.save(); g.translate(p.x, p.y); g.scale(-face, 1); drawProp(g, name, 0, 0, s, { rot }); g.restore(); }
const arcLerp = (a, b, u, lift = 30) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - lift * Math.sin(Math.PI * u) });
const propItem = (y, draw) => ({ on: true, y, draw });
// a prop TAKEN from a visible source: until tc it sits at src (where the near paw touches it; the source draws it there);
// from tc it rides the near paw and glides onto the rig's own prop by ts (the first instant the rig draws it), so it never
// appears in mid-air, never pops and never changes size. s: the rig's own scale for that prop (x the root scale).
function makeTake(rig, A, since, name, tc, s, rot = 0) {
  const o = (t) => oOf(A, t, since), paw = (t) => rig.pawsAt(A.pose, t, o(t)).near;
  let ts = tc; while (ts < tc + 3 && !rig.propAt(A.pose, ts, o(ts))) ts += 1 / 240;
  const P = rig.propAt(A.pose, ts, o(ts)), src = paw(tc);
  const at = (t) => { const p = paw(t), k = sm(t, tc, ts); return { x: lerp(p.x, P.x, k), y: lerp(p.y, P.y, k) }; };
  // draw(g, t): the free prop between the touch and the rig's own (draw it after the rig)
  return { name, tc, ts, src, s, rot, at, face: A.root(tc).face, draw: (g, t) => { if (t >= tc && t < ts) propAt(g, name, at(t), s, A.root(t).face, rot); } };
}
// little sparkles (the town mouse's shining whiskers)
function sparkle(g, x, y, k, t) {
  if (k <= 0.01) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const a = k * Math.max(0, Math.sin(t * 5 + i * 1.9)), px = x + [-14, 10, 22, -4][i], py = y + [-6, -12, 6, 10][i], r = 6 + 4 * a;
    if (a < 0.05) continue;
    g.strokeStyle = `rgba(255,250,220,${0.9 * a})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px - r, py); g.lineTo(px + r, py); g.moveTo(px, py - r); g.lineTo(px, py + r); g.stroke();
  }
  g.restore();
}

// ================================================================ TITLE CARD (0 .. 6.6)
const titleC = (t) => ({ t, wave: bump(t, 2.3, 2.7, 4.6, 5.2), happy: 0.6 * bump(t, 2.4, 2.8, 4.4, 5.0), smile: 0.85, headTurn: 0.3 });
const titleT = (t) => ({ t, bow: bump(t, 2.0, 2.6, 4.2, 4.9), smile: 0.8, headTurn: 0.2, pocketBerry: 0 });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,220,160,0.12)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = '#4a3226';
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '104px "Fell"'; g.fillText('The Town Mouse', 960, 240 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 96px "Fell"'; g.fillText('& the Country Mouse', 960, 350 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 435);
  g.restore();
  // the pair slide in with the paper (no see-through: they are opaque from the first frame, rising from below)
  const up = (1 - s5(span(t, 0.2, 1.6))) * 380;
  for (const [rig, pf, x, f] of [[R.C, titleC, 800, -1], [R.T, titleT, 1120, 1]]) {
    g.save(); g.translate(x, 900 + up); g.scale(f * 1.1, 1.1); rig.shadow(g, pf(t)); rig.drawAt(g, pf, t, { since: 0 }); g.restore();
  }
}

// ================================================================ COUNTRY MORNING (s1, s2): 6.6 .. 66.4
const DOOR_X = CO.doorstep.x, DOOR_Y = CO.doorstep.y;
const cyOf = (x) => CO.walkY(x);
// ---- A: at home on the doorstep (6.6 .. 28.25)
const herHome = {
  pose: (t) => ({ t, smile: 0.75,
    wave: hold(t, 16.3, 17.9, 0.35), happy: 0.6 * hold(t, 16.2, 18.2, 0.3) + 0.8 * hold(t, 25.2, 27.1, 0.35),
    headTurn: 0.45 * hold(t, 15.9, 18.4, 0.5) + 0.3 * hold(t, 22.8, 24.8, 0.4) + 0.2,
    gaze: 0.7 * hold(t, 19.0, 22.2, 0.5), headTilt: 0.25 * hold(t, 19.0, 22.2, 0.5),
    delight: 0.8 * hold(t, 22.9, 24.6, 0.3), tummy: 0.8 * hold(t, 25.2, 27.1, 0.35), headRoll: 0.1 * wig(t, 25.3, 27.0, 2.2) }),
  root: () => ({ x: DOOR_X, y: DOOR_Y, s: CO.s, face: -1 }),
};
const doorA = (t) => sm(t, 22.9, 23.9) * (1 - sm(t, 27.3, 28.1));
// ---- B: acorns (28.25 .. 30.55): walking along with an acorn
const B0 = 600, BD = () => wdist(220, CO.s, R.C.STRIDE);
const herB = {
  pose: (t) => { const d = travel(t, 28.0, 30.3, BD(), 0, 0.3); return { t, walk: d / R.C.STRIDE, walkAmt: gaitAmt(t, 28.0, 30.3), carry: 1, prop: 'acorn', smile: 0.85, happy: 0.3, headTurn: 0.25 }; },
  root: (t) => { const x = B0 + travel(t, 28.0, 30.3, BD(), 0, 0.3) * CO.s; return { x, y: cyOf(x), s: CO.s, face: -1 }; },
};
// ---- C: barley (30.55 .. 32.0): a stalk over her shoulder
const C0 = 940, CD_ = () => wdist(110, CO.s, R.C.STRIDE);
const herC = {
  pose: (t) => { const d = travel(t, 30.3, 31.7, CD_(), 0, 0.4); return { t, walk: d / R.C.STRIDE, walkAmt: gaitAmt(t, 30.3, 31.7), carry: 1, prop: 'barley', smile: 0.85, delight: 0.4, headTurn: 0.3 }; },
  root: (t) => { const x = C0 + travel(t, 30.3, 31.7, CD_(), 0, 0.4) * CO.s; return { x, y: cyOf(x), s: CO.s, face: -1 }; },
};
// ---- D: the brambles (32.0 .. 41.55): picks the fattest blackberries; c01
const PX = CO.pick.x - 70;
const herD = {
  pose: (t) => ({ t, smile: 0.85, point: hold(t, 32.25, 32.6, 0.25), pointUp: 1, carry: sm(t, 32.55, 32.8), prop: 'blackberry',
    gaze: 0.5 * hold(t, 32.1, 32.6, 0.25), headTurn: 0.15 + 0.4 * hold(t, 34.4, 41.0, 0.5),
    delight: 0.8 * hold(t, 34.6, 37.8, 0.4) + 0.9 * hold(t, 39.0, 40.7, 0.3), happy: 0.9 * hold(t, 38.0, 38.7, 0.2) + 0.4 * hold(t, 33.0, 34.2, 0.3),
    headRoll: 0.12 * wig(t, 38.0, 38.7, 4), hop: phase(t, 39.35, 0.75), hopHeight: 24, mouth: cTalk(t) }),
  root: () => ({ x: PX, y: cyOf(PX), s: CO.s, face: -1 }),
};
// ---- E: the visit (41.55 .. 66.4): he struts in from the right; the bow, the greeting; she welcomes him in
const TV = { x0: 1600, x1: 760, w: [41.6, 48.0] };
let TV_D = 0;
const tvD = (t) => travel(t, TV.w[0], TV.w[1], TV_D, 0.1, 0.3);
const himE = {
  pose: (t) => ({ t, walk: tvD(t) / R.T.STRIDE, walkAmt: gaitAmt(t, TV.w[0], TV.w[1]), smile: 0.75,
    sniffy: 0.25 * (1 - hold(t, 51.4, 59.6, 0.4)) + 0.4 * hold(t, 48.2, 50.6, 0.3), present: 0.55 * hold(t, 48.3, 50.6, 0.35) + hold(t, 54.0, 56.0, 0.35),
    headTilt: 0.2 * hold(t, 48.3, 50.6, 0.35), headTurn: 0.2 + 0.25 * hold(t, 46.0, 50.8, 0.5),
    bow: hold(t, 51.55, 53.2, 0.4), explain: hold(t, 56.9, 59.3, 0.3), delight: 0.5 * hold(t, 54.0, 56.0, 0.3),
    happy: 0.5 * hold(t, 60.1, 61.0, 0.2) + 0.4 * hold(t, 64.2, 66.3, 0.3), nod: hold(t, 64.4, 65.4, 0.3), mouth: tTalk(t), pocketBerry: 0 }),
  root: (t) => { const x = TV.x0 - tvD(t) * CO.s; return { x, y: cyOf(x), s: CO.s, face: 1 }; },
};
const herE = {
  pose: (t) => ({ t, smile: 0.8, headTurn: 0.15 + 0.3 * hold(t, 42.0, 45.0, 0.6),
    delight: 0.7 * hold(t, 51.6, 59.4, 0.5) + hold(t, 60.1, 63.0, 0.3), surprise: 0.6 * hold(t, 43.2, 44.6, 0.3),
    hop: phase(t, 60.15, 0.7), hopHeight: 26, clap: hold(t, 61.0, 62.3, 0.25), wave: hold(t, 63.0, 64.6, 0.3),
    present: hold(t, 64.7, 66.2, 0.3), happy: 0.5 * hold(t, 64.7, 66.3, 0.3), mouth: cTalk(t) }),
  root: () => ({ x: DOOR_X, y: DOOR_Y, s: CO.s, face: -1 }),
};
const doorE = (t) => sm(t, 63.2, 64.1);
function countryMorning(camf, cast, o = {}) {
  return (g, t) => {
    S.paperBg(g);
    SC.drawCountry(g, t, camf(t), 'morning', { door: o.door ? o.door(t) : 0, puff: o.puff ? o.puff(t) : 0,
      actors: (h) => drawCast(h, cast(t)), after: (h) => { if (o.after) o.after(h, t); } });
  };
}
const shotA = countryMorning(cams(view(960, 540, 1.0), [[7.2, 11.2, view(1120, 500, 1.08)], [11.5, 15.0, view(820, 660, 1.14)], [15.4, 18.2, V(470, DOOR_Y, 1.9)],
  [18.8, 21.6, view(500, 560, 1.5)], [22.4, 24.2, V(440, DOOR_Y, 1.85)], [24.8, 28.2, V(450, DOOR_Y, 2.0)]]),
(t) => [item(R.C, herHome, t, 6.6)], { door: doorA, puff: (t) => 0.8 * hold(t, 25.1, 27.2, 0.4) });
const shotB = countryMorning(cams(V(700, 812, 1.9), [[28.3, 30.5, V(780, 814, 1.95)]]), (t) => [item(R.C, herB, t, 28.2)]);
const shotC = countryMorning(cams(V(960, 822, 1.9), [[30.6, 32.0, V(1000, 824, 1.95)]]), (t) => [item(R.C, herC, t, 30.5)]);
const shotD = countryMorning(cams(V(1180, 828, 1.75, 790), [[34.4, 37.4, V(1130, 828, 2.2, 790)], [38.8, 41.4, V(1140, 828, 2.35, 790)]]), (t) => [item(R.C, herD, t, 31.9)]);
const TRACK_T = (t) => { const r = himE.root(t); return V(clamp(r.x + 40, 700, 1400), r.y, 2.2, 800); };
const shotE = countryMorning(cams(view(820, 560, 1.15), [[43.0, 45.8, view(980, 600, 1.35)], [45.9, 47.9, TRACK_T], [48.0, 50.8, V(770, 812, 2.4, 800)],
  { cut: 51.4, v: V(590, 811, 1.75, 800) }, [51.6, 59.4, V(600, 811, 1.82, 800)],
  { cut: 60.0, v: V(440, DOOR_Y, 2.35, 800) }, [60.1, 62.8, V(440, DOOR_Y, 2.45, 800)],
  { cut: 62.9, v: V(590, 811, 1.75, 800) }, [63.0, 66.4, V(560, 811, 1.85, 800)]]),
(t) => [item(R.C, herE, t, 41.5), item(R.T, himE, t, 41.5)], { door: doorE, puff: (t) => 0.6 * hold(t, 64.0, 66.4, 0.4),
  after: (h, t) => { if (t > 48 && t < 51) { const n = R.T.noseAt(himE.pose, t, oOf(himE, t, 41.5)); sparkle(h, n.x + 10, n.y, hold(t, 48.3, 50.6, 0.3), t); } } });

// ================================================================ SUPPER IN THE BURROW (s3): 66.4 .. 108
const BS = BU.s;
const HW = { x0: 300, w: [66.6, 69.7] };
let HW_D = 0;
const hwD = (t) => travel(t, HW.w[0], HW.w[1], HW_D, 0.15, 0.35);
const PL = [70.0, 70.7];                                     // she lays the leaf of supper on the stump table
const LEAF_T = { x: 770, y: 724 };
const LEAF_S = 2.24 * BS;                                   // the supper leaf (1.4x the rig's carry size), in her paws and on the stump
let LEAF0 = null;
const herSup = {
  pose: (t) => ({ t, walk: hwD(t) / R.C.STRIDE, walkAmt: gaitAmt(t, HW.w[0], HW.w[1]), carry: 1 - sm(t, PL[1] - 0.1, PL[1] + 0.4), prop: t < PL[0] ? 'leaf' : null,
    lean: 0.3 * bump(t, PL[0] - 0.4, PL[0], PL[1], PL[1] + 0.4), smile: 0.8 - 0.4 * hold(t, 85.0, 92.4, 0.5),
    present: hold(t, 71.3, 73.9, 0.35), happy: 0.6 * hold(t, 74.4, 76.7, 0.3), delight: 0.4 * hold(t, 77.8, 84.0, 0.5) + 0.8 * hold(t, 95.6, 99.8, 0.5) + hold(t, 101.7, 103.0, 0.3),
    headTurn: 0.25 + 0.2 * hold(t, 74.4, 76.7, 0.4), worry: 0.35 * hold(t, 85.0, 92.3, 0.5), headRoll: -0.12 * hold(t, 89.0, 92.3, 0.4),
    eyeBig: 0.5 * hold(t, 95.6, 102.8, 0.5), surprise: hold(t, 100.45, 101.1, 0.2), thoughtful: hold(t, 103.4, 104.2, 0.25), shy: hold(t, 104.3, 105.8, 0.3),
    cheer: hold(t, 106.2, 107.4, 0.25), hop: phase(t, 106.3, 0.7), hopHeight: 26, mouth: cTalk(t) }),
  root: (t) => ({ x: HW.x0 + hwD(t) * BS, y: BU.host.y, s: BS, face: -1 }),
};
// he steps up to the stump (TG_D: so that his reaching paw lands on the leaf), takes one barley grain from it, sniffs it
const TG = { x0: BU.guest.x, w: [77.6, 78.4], reach: [78.25, 78.75], tc: 78.6 };
let TG_D = 44, TK_GRAIN = null;
const tgD = (t) => travel(t, TG.w[0], TG.w[1], TG_D, 0.3, 0.4);
const himSup = {
  pose: (t) => ({ t, walk: tgD(t) / R.T.STRIDE, walkAmt: gaitAmt(t, TG.w[0], TG.w[1], 0.2), smile: 0.6 + 0.3 * hold(t, 105.8, 108, 0.4), pocketBerry: 0,
    ceiling: hold(t, 67.5, 70.4, 0.5), sniffy: 0.3 * hold(t, 66.5, 77.0, 0.5) + hold(t, 80.5, 88.0, 0.3) + 0.4 * hold(t, 88.0, 92.5, 0.3),
    lean: 0.28 * hold(t, 78.2, 79.3, 0.35) + 0.22 * hold(t, 88.1, 88.7, 0.25), point: hold(t, TG.reach[0], TG.reach[1], 0.2), pointUp: 1, nibble: sm(t, 79.0, 79.4) * (1 - sm(t, 88.3, 88.7)),
    headTilt: 0.25 * hold(t, 84.7, 87.8, 0.3), shrug: hold(t, 90.3, 91.1, 0.25), cheeks: 0.4 * hold(t, 91.9, 92.4, 0.15),
    present: hold(t, 92.9, 95.3, 0.35) + hold(t, 97.0, 99.6, 0.3), explain: hold(t, 95.6, 96.9, 0.25), delight: 0.6 * hold(t, 95.6, 99.6, 0.4),
    happy: 0.6 * hold(t, 98.7, 99.5, 0.2) + 0.5 * hold(t, 106.3, 107.6, 0.3), cheer: 0.8 * hold(t, 106.35, 107.4, 0.25), nod: hold(t, 104.4, 105.6, 0.3),
    headTurn: 0.2 + 0.2 * hold(t, 92.9, 99.6, 0.5), mouth: tTalk(t) }),
  root: (t) => ({ x: TG.x0 - tgD(t) * BS, y: BU.guest.y + 6 * clamp(tgD(t) / (TG_D || 1)), s: BS, face: 1 }),
};
const herSupBare = { pose: (t) => ({ ...herSup.pose(t), prop: null }), root: (t) => herSup.root(t) };
function burrowSupper(camf) {
  return (g, t) => {
    S.paperBg(g);
    SC.drawBurrow(g, t, camf(t), 'day', { supper: false, actors: (h) => {
      // the leaf of supper: in her paws, then slid onto the stump (the same size all the way)
      // (before PL[0] it is drawn here at her paws' carry point: her far arm behind it, her near arm over it)
      if (t >= PL[0]) { const u = ease(clamp((t - PL[0]) / (PL[1] - PL[0]))); propAt(h, 'leaf', arcLerp(LEAF0, LEAF_T, u, 14), LEAF_S, -1);
        // the barley grain he will take sits on the leaf until his paw picks it up
        if (t < TK_GRAIN.tc) propAt(h, 'grain', TK_GRAIN.src, TK_GRAIN.s, 1, TK_GRAIN.rot); }
      if (t < PL[0]) { drawRig(h, R.C, herSupBare, t, 66.4); const p = R.C.propAt(herSup.pose, t, oOf(herSup, t, 66.4)); if (p) propAt(h, 'leaf', p, LEAF_S, -1); drawRig(h, R.C, herSupBare, t, 66.4, { only: 'nearArm' }); }
      else drawRig(h, R.C, herSup, t, 66.4);
      drawRig(h, R.T, himSup, t, 66.4); TK_GRAIN.draw(h, t);
    } });
  };
}
const shotSup = burrowSupper(cams(V(770, 838, 1.45), [[67.0, 76.5, V(740, 838, 1.55)],
  { cut: 77.6, v: V(900, 840, 2.1, 790) }, [77.7, 88.8, V(910, 840, 2.2, 790)],
  { cut: 89.0, v: V(560, 838, 2.3, 790) },
  { cut: 92.8, v: V(940, 840, 2.0, 790) }, [92.9, 100.0, V(930, 840, 2.1, 790)],
  { cut: 100.2, v: V(560, 838, 2.2, 790) }, [100.3, 105.8, V(580, 838, 2.35, 790)],
  { cut: 105.9, v: V(770, 838, 1.5) }]));

// ================================================================ OFF THEY SCAMPER (n07): 107.9 .. 117.9
const LS = { h: [107.6, 112.4, 700, 1950], t1: [107.6, 109.8, 760], t2: [114.5, 116.9, 1950] };
const lsD = (t, a, b, D, ai = 0.15, ao = 0.15) => travel(t, a, b, D, ai, ao);
let LS_D = {};
const herLeave = {
  pose: (t) => ({ t, walk: lsD(t, LS.h[0], LS.h[1], LS_D.h, 0, 0) / R.C.STRIDE, walkAmt: 1, scurry: 1, smile: 0.85, delight: 0.5 }),
  root: (t) => { const x = LS.h[2] + lsD(t, LS.h[0], LS.h[1], LS_D.h, 0, 0) * CO.s; return { x, y: cyOf(x), s: CO.s, face: -1 }; },
};
const PICKX = CO.pick.x;
let TK_BERRY = null;
const tlx = (t) => LS.t1[2] + (lsD(t, LS.t1[0], LS.t1[1], LS_D.t1, 0, 0.35) + lsD(t, LS.t2[0], LS.t2[1], LS_D.t2, 0.3, 0)) * CO.s;
const himLeave = {
  pose: (t) => { const d = lsD(t, LS.t1[0], LS.t1[1], LS_D.t1, 0, 0.35) + lsD(t, LS.t2[0], LS.t2[1], LS_D.t2, 0.3, 0);
    return { t, walk: d / R.T.STRIDE, walkAmt: gaitAmt(t, LS.t1[0], LS.t1[1], 0.25) + gaitAmt(t, LS.t2[0], LS.t2[1]), scurry: 1 - hold(t, 109.8, 114.5, 0.3),
      headTurn: 0.3 * wig(t, 109.9, 110.5, 7) + 0.45 * hold(t, 112.4, 114.5, 0.4), point: hold(t, 110.4, 110.85, 0.2), pointUp: t < 110.0 ? 1 : 0, gaze: -0.4 * hold(t, 110.3, 110.9, 0.2), headTilt: 0.18 * hold(t, 110.3, 110.95, 0.2),
      tuck: phase(t, 110.9, 1.4), pocketBerry: t >= 112.3 ? 1 : 0, pat: hold(t, 112.4, 113.2, 0.2),
      happy: hold(t, 113.4, 114.4, 0.25), smile: 0.7 + 0.3 * hold(t, 112.4, 114.6, 0.3), sniffy: 0.3 * hold(t, 113.4, 114.4, 0.3) }; },
  root: (t) => { const x = tlx(t); return { x, y: cyOf(x), s: CO.s, face: -1 }; },
};
const shotLeave = (g, t) => {
  S.paperBg(g);
  SC.drawCountry(g, t, camPath(t, V(1180, 828, 1.6, 795), [[109.9, 111.0, V(1180, 828, 2.15, 795)], [113.6, 116.2, V(1300, 828, 1.6, 795)]]), 'late',
    { actors: (h) => {
      // the fat blackberry hanging on its stalk in the bramble, right where his paw will reach; picked, it is gone
      if (t < TK_BERRY.tc) { const b = TK_BERRY.src; h.save(); h.strokeStyle = '#5a6a34'; h.lineWidth = 2.2; h.lineCap = 'round'; const dr = -TK_BERRY.face; h.beginPath(); h.moveTo(b.x, b.y - 9 * CO.s); h.quadraticCurveTo(b.x + 16 * dr, b.y - 18, b.x + 40 * dr, b.y - 34); h.stroke(); h.restore(); propAt(h, 'blackberry', b, TK_BERRY.s, -1); }
      drawCast(h, [item(R.C, herLeave, t, 107.5, herLeave.root(t).x < 2150), item(R.T, himLeave, t, 107.5, tlx(t) < 2150)]);
      TK_BERRY.draw(h, t); } });
};

// ================================================================ THE JOURNEY (s4, s5 start): 117.9 .. 129
const jDist = (t) => { const a = 120.9, r = 1.5, v = JO.speed; return t < a ? 0 : t < a + r ? v * (t - a) ** 2 / (2 * r) : v * (r / 2 + (t - a - r)); };
const ARR = [125.0, 128.6];                                  // the arrival: slowing to a stop by the town
const aDist = (t) => { const v = JO.speed * 0.8, T = ARR[1] - ARR[0], u = clamp((t - ARR[0]) / T); return v * T * (u - u * u / 2); };
const rider = (seat, who, base) => ({
  pose: (t) => ({ t, ride: 1, bump: base.dist(t) / 110 + (who === 'town' ? 0.4 : 0), ...base.st(t) }),
  root: (t) => ({ x: seat.x + (base.dx || 0), y: seat.y + (base.dy ? base.dy(t) : 0), s: seat.s, face: 1 }),
});
const hideDy = (t) => 70 * (1 - sm(t, 120.7, 121.3)) * sm(t, 117.0, 117.4);
const goC = rider(JO.seats[0], 'country', { dist: jDist, dy: hideDy, st: (t) => ({ delight: 0.9 * sm(t, 121.0, 121.4), happy: 0.6 * hold(t, 122.5, 124.4, 0.3), eyeBig: 0.4 * (1 - sm(t, 120.8, 121.2)), headTurn: 0.25, mouth: 0 }) });
const goT = rider(JO.seats[1], 'town', { dist: jDist, dy: hideDy, st: (t) => ({ pocketBerry: 1, sniffy: 0.3, smile: 0.8, happy: 0.5 * hold(t, 122.5, 124.4, 0.3), headTurn: 0.2 }) });
const arC = rider(JO.seats[0], 'country', { dist: aDist, st: (t) => ({ delight: 0.9, eyeBig: 0.5, surprise: 0.4 * hold(t, 126.0, 127.4, 0.4), headTurn: 0.2, gaze: 0.3 }) });
const arT = rider(JO.seats[1], 'town', { dist: aDist, st: (t) => ({ pocketBerry: 1, smile: 0.9, present: 0.5 * hold(t, 126.2, 128.2, 0.4), headTurn: 0.3 }) });
const shotGo = (g, t) => { S.paperBg(g); SC.drawJourney(g, t, camPath(t, HV(JO.view.basket), [[121.6, 124.6, HV(JO.view.ride)]]), 'day', { dist: jDist(t),
  actors: (h) => { drawRig(h, R.T, goT, t, 117.5, { shadow: false }); drawRig(h, R.C, goC, t, 117.5, { shadow: false }); } }); };
const shotArrive = (g, t) => { S.paperBg(g); SC.drawJourney(g, t, camPath(t, HV(JO.view.ride), [[125.4, 128.6, HV(JO.view.basket, 0.95)]]), 'arrival', { dist: 4000 + aDist(t),
  actors: (h) => { drawRig(h, R.T, arT, t, 125.0, { shadow: false }); drawRig(h, R.C, arC, t, 125.0, { shadow: false }); } }); };

// ================================================================ THE CRACK IN THE WALL (n09): 128.4 .. 132
// along the wall's foot, then up and in through the crack (drawn twice: inside the crack's dark, and over the wall
// only where the mouse is still out in front of it, so it squeezes in without popping)
const CK = TW.crack, CK_IN = { x: CK.x - 40, y: CK.y + 16 }, CK_EDGE = CK.x + CK.w / 2 - 4;
function crackPath(x0, t0, t1, t2) {                       // walk from x0 to the crack mouth (t0..t1), then in (t1..t2)
  const P0 = { x: x0, y: TW.creep.y }, P1 = { x: CK_EDGE + 50, y: TW.creep.y };
  const L1 = (P0.x - P1.x) / TW.s, L2 = Math.hypot(P1.x - CK_IN.x, P1.y - CK_IN.y) / TW.s;
  const at = (t) => { if (t < t1) { const d = travel(t, t0, t1, L1, 0.2, 0); return { d, x: P0.x - d * TW.s, y: P0.y }; }
    const d2 = travel(t, t1, t2, L2, 0, 0.5), k = d2 / L2; return { d: L1 + d2, x: lerp(P1.x, CK_IN.x, k), y: lerp(P1.y, CK_IN.y, k) }; };
  return at;
}
const ckT = crackPath(1120, 128.3, 129.7, 130.9), ckC = crackPath(1330, 128.6, 130.5, 131.7);
const creeper = (rig, at, st) => ({ pose: (t) => ({ t, walk: at(t).d / rig.STRIDE, walkAmt: 1, crouch: 0.35, earsBack: 0.3, ...st(t) }), root: (t) => { const p = at(t); return { x: p.x, y: p.y, s: TW.s, face: 1 }; } });
let CR_T, CR_C;
const shotCrack = (g, t) => {
  S.paperBg(g);
  const both = (h, clipOut) => { for (const [rig, A, on] of [[R.C, CR_C, t < 132], [R.T, CR_T, t < 131.2]]) { if (!on) continue;
    h.save(); if (clipOut) { h.beginPath(); h.rect(CK_EDGE, -2000, 6000, 6000); h.rect(-2000, CK.y + 2, 8000, 4000); h.clip(); }
    drawRig(h, rig, A, t, 128.2, { shadow: clipOut && A.root(t).x > CK_EDGE }); h.restore(); } };
  SC.drawTown(g, t, camPath(t, HV(TW.view.crack), [[128.6, 131.6, HV(TW.view.crack, 1.06)]]), 'night', { inCrack: (h) => both(h, false), actors: (h) => both(h, true) });
};

// ================================================================ THE GRAND DINING ROOM: peeping out of the hole (131.6 .. 134.3)
const Hh = DN.hole;
const peepIn = (dx, st) => ({ pose: (t) => ({ t, peep: 1, ...st(t) }), root: () => ({ x: Hh.x + dx, y: Hh.y, s: Hh.s * 1.05, face: 1 }) });
const PEEP_T = peepIn(-26, (t) => ({ pocketBerry: 1, delight: 0.6, smile: 0.9, headTurn: 0.3 }));
const PEEP_C = peepIn(30, (t) => ({ delight: 0.9, eyeBig: 0.6, headTurn: 0.35 + 0.1 * Math.sin(t * 1.4) }));
const shotHoleWide = (g, t) => { S.paperBg(g); SC.drawDining(g, t, camPath(t, view(960, 540, 1.0), [[131.8, 134.3, view(1060, 540, 1.25)]]), 'party', {
  hole: (h, sill) => { const pr = [[R.T, PEEP_T], [R.C, PEEP_C]].map(([rig, A]) => [rig, { pose: A.pose, root: (tt) => ({ ...A.root(tt), y: peepY(rig, A.pose(tt), Hh.y, A.root(tt).s, 1) }) }]);
    for (const [rig, A] of pr) drawRig(h, rig, A, t, 131, { only: 'head' }); sill(h); for (const [rig, A] of pr) drawRig(h, rig, A, t, 131, { only: 'paws' }); } }); };

// ================================================================ THE FEAST ON THE TABLETOP (s5, s6 start, s7): 134.3 .. 231
const TY = TB.floorY;
// ---- 134.3 .. 160.8: wonder; c04; t03
const HIM_TX = 985;                                          // he stands right of the little cake stand
const herFeast = {
  pose: (t) => ({ t, smile: 0.9, delight: 0.9 * hold(t, 134.4, 147.8, 0.6) + hold(t, 148.6, 153.8, 0.3), eyeBig: 0.6 * hold(t, 134.4, 153.8, 0.6),
    headTurn: 0.45, point: hold(t, 138.2, 139.3, 0.25) + 0.9 * hold(t, 139.8, 140.9, 0.25), pointUp: t < 139.6 ? 0 : 1,
    clap: hold(t, 150.9, 153.4, 0.3), happy: 0.5 * hold(t, 159.4, 160.6, 0.3), mouth: cTalk(t) }),
  root: () => ({ x: 640, y: TY + 2, s: TB.s, face: 1 }),
};
const himFeast = {
  pose: (t) => ({ t, smile: 0.85, pocketBerry: 1, sniffy: 0.2, headTurn: 0.35, present: 0.8 * hold(t, 142.4, 146.4, 0.4) + hold(t, 154.4, 157.0, 0.35),
    point: hold(t, 157.1, 158.7, 0.25), happy: hold(t, 159.4, 160.7, 0.25), headTilt: 0.2 * hold(t, 159.4, 160.7, 0.25), delight: 0.5 * hold(t, 134.4, 141.0, 0.5),
    mouth: tTalk(t) }),
  root: () => ({ x: HIM_TX, y: TY + 4, s: TB.s, face: 1 }),
};
// ---- 160.8 .. 167.3: she steps to the cake stand, takes an iced cake and one BIG bite; "but just then..."
const CW = { w: [160.9, 161.7] };
let CW_D = 0;
const cwD = (t) => travel(t, CW.w[0], CW.w[1], CW_D, 0.3, 0.4);
const BITE = [163.25, 1.6];
let TK_CAKE = null, TK_GRAPE = null;
const herCake = {
  pose: (t) => { const after = t >= BITE[0] + BITE[1];
    return { t, walk: cwD(t) / R.C.STRIDE, walkAmt: gaitAmt(t, CW.w[0], CW.w[1], 0.25), smile: 0.9, point: hold(t, 161.75, 162.15, 0.2), pointUp: 1, gaze: 0.6 * hold(t, 161.7, 162.2, 0.2),
      carry: sm(t, 162.05, 162.35), prop: after ? 'cakeBitten' : 'cake', bite: phase(t, BITE[0], BITE[1]), crumbs: after ? 1 : 0,
      delight: 0.7 * hold(t, 162.2, 163.2, 0.2), cheeks: 0.6 * hold(t, BITE[0] + 1.4, 165.0, 0.2),
      startle: 0.5 * hold(t, 165.15, 165.6, 0.15), listen: hold(t, 165.4, 168, 0.3), earsBack: 0, headTurn: 0.3 + 0.3 * hold(t, 165.3, 168, 0.3) }; },
  root: (t) => ({ x: 640 + cwD(t) * TB.s, y: TY + 2, s: TB.s, face: -1 }),
};
const himCake = {
  pose: (t) => ({ t, smile: 0.85, pocketBerry: 1, happy: hold(t, 159.4, 160.7, 0.25), headTilt: 0.2 * hold(t, 159.4, 160.7, 0.25), delight: 0.6 * hold(t, 163.3, 164.9, 0.3),
    surprise: hold(t, 165.2, 168, 0.2), listen: hold(t, 165.6, 168, 0.3), headTurn: 0.3 - 0.25 * hold(t, 165.3, 168, 0.3), mouth: tTalk(t) }),
  root: () => ({ x: HIM_TX, y: TY + 4, s: TB.s, face: 1 }),
};
// ---- 178.0 .. 181.6: "The cat! Quick, cousin, into the mousehole!" (both facing left, toward the table's edge)
const CAKE_DROP = [180.45, 180.85];
let CAKE0 = null, CAKE_REST = { x: 690, y: TY - 8 };
const OFFT = [180.85, 181.7];
const herQuick = {
  pose: (t) => { const d = travel(t, OFFT[0], OFFT[1] + 0.6, 260, 0.4, 0);
    return { t, smile: 0.4, startle: hold(t, 178.15, 179.0, 0.15), worry: 0.85 * sm(t, 178.4, 178.9), eyeBig: 0.6, crumbs: 1, carry: 1 - sm(t, CAKE_DROP[0], CAKE_DROP[1]), prop: t < CAKE_DROP[0] ? 'cakeBitten' : null,
      headTurn: 0.55 * hold(t, 178.0, 180.4, 0.3), walk: d / R.C.STRIDE, walkAmt: sm(t, OFFT[0] - 0.1, OFFT[0] + 0.1), scurry: sm(t, OFFT[0] - 0.1, OFFT[0] + 0.1) }; },
  root: (t) => ({ x: 720 - travel(t, OFFT[0], OFFT[1] + 0.6, 260, 0.4, 0) * TB.s, y: TY + 2, s: TB.s, face: 1 }),
};
const himQuick = {
  pose: (t) => { const d = travel(t, OFFT[0] - 0.1, OFFT[1] + 0.5, 260, 0.4, 0);
    return { t, pocketBerry: 1, startle: hold(t, 178.1, 178.9, 0.15), point: hold(t, 178.4, 179.5, 0.25), worry: 0.8 * sm(t, 179.2, 179.6), wave: hold(t, 179.7, 180.7, 0.25),
      eyeBig: 0.5, headTurn: 0.4, mouth: tTalk(t), walk: d / R.T.STRIDE, walkAmt: sm(t, OFFT[0] - 0.2, OFFT[0]), scurry: sm(t, OFFT[0] - 0.2, OFFT[0]) }; },
  root: (t) => ({ x: HIM_TX - travel(t, OFFT[0] - 0.1, OFFT[1] + 0.5, 340, 0.4, 0) * TB.s, y: TY + 4, s: TB.s, face: 1 }),
};
// ---- 204.0 .. 209.5: back on the table: she nibbles one grape ... woof, woof!
const GR = { c: [204.0, 204.9, 1150], t: [204.0, 204.9, 880] };   // he stops right of the little cake stand
const GRAPE_DROP = [208.45, 208.95];
let GRAPE0 = null, GRAPE_REST = { x: 1180, y: TY - 4 };
const herGrape = {
  pose: (t) => { const d = travel(t, GR.c[0], GR.c[1], 100 / TB.s, 0, 0.45);
    return { t, walk: d / R.C.STRIDE, walkAmt: gaitAmt(t, GR.c[0], GR.c[1], 0.2), crouch: 0.3 * (1 - sm(t, 204.7, 205.2)), crumbs: 1, smile: 0.85, headTurn: 0.35,
      point: hold(t, 205.0, 205.45, 0.2), pointUp: 1, gaze: 0.5 * hold(t, 204.9, 205.5, 0.2), eat: sm(t, 205.45, 205.7) * (1 - sm(t, GRAPE_DROP[0] - 0.05, GRAPE_DROP[0] + 0.1)), prop: 'grapePurple',
      happy: 0.5 * hold(t, 206.0, 207.9, 0.3), startle: hold(t, 208.38, 209.2, 0.12), eyeBig: 0.7 * sm(t, 208.4, 208.6), worry: 0.6 * sm(t, 208.9, 209.3) }; },
  root: (t) => ({ x: GR.c[2] + travel(t, GR.c[0], GR.c[1], 100 / TB.s, 0, 0.45) * TB.s, y: TY + 2, s: TB.s, face: -1 }),
};
const himGrape = {
  pose: (t) => { const d = travel(t, GR.t[0], GR.t[1], 100 / TB.s, 0, 0.45);
    return { t, walk: d / R.T.STRIDE, walkAmt: gaitAmt(t, GR.t[0], GR.t[1], 0.2), crouch: 0.3 * (1 - sm(t, 204.7, 205.2)), pocketBerry: 1, smile: 0.85, headTurn: 0.3,
      happy: 0.5 * hold(t, 206.0, 207.8, 0.3), present: 0.6 * hold(t, 205.6, 207.6, 0.4), startle: hold(t, 208.36, 209.1, 0.12), eyeBig: 0.6 * sm(t, 208.4, 208.6), worry: 0.6 * sm(t, 208.9, 209.3) }; },
  root: (t) => ({ x: GR.t[2] + travel(t, GR.t[0], GR.t[1], 100 / TB.s, 0, 0.45) * TB.s, y: TY + 4, s: TB.s, face: -1 }),
};
// ---- 217.9 .. 222.8: the jelly goes wibble, wobble, wibble
const jellyA = (t) => (t < 217.75 ? 0.12 : 0.12 + 0.95 * Math.max(0, 1 - (t - 217.75) / 5.2) ** 1.2);
const herJelly = { pose: (t) => ({ t, crumbs: 1, smile: 0.2, surprise: 0.8, eyeBig: 0.7, worry: 0.6, cower: 0.4 * hold(t, 219.5, 222.5, 0.5), headRoll: 0.08 * Math.sin(t * 9) * span(t, 217.8, 218.2) * (1 - span(t, 221, 222.5)), headTurn: 0.4 }),
  root: () => ({ x: 1240, y: TY + 2, s: TB.s, face: 1 }) };
const himJelly = { pose: (t) => ({ t, pocketBerry: 1, smile: 0.2, surprise: 0.9, eyeBig: 0.7, startle: 0.5 * hold(t, 218.0, 218.8, 0.2), headRoll: -0.08 * Math.sin(t * 9 + 1) * span(t, 217.8, 218.2) * (1 - span(t, 221, 222.5)), headTurn: 0.4 }),
  root: () => ({ x: 980, y: TY + 4, s: TB.s, face: -1 }) };
// ---- 224.1 .. 240.5: she scurries to the teacup and hops in; just her pink nose peeping out; "Wait for me!" she hops out
const CUP = TB.cup;
const TC = { run: [224.15, 224.9, 1240, 1400], hop: [224.95, 225.65], peep: [225.55, 226.1], sink: [226.0, 226.8], up: [238.95, 239.3], out: [239.65, 240.3] };
let CUP_Y = 846, CUP_OUT = { x: 1700, y: 914 };   // out: forward over the rim, landing in front of the saucer, clear of the handle
const cupPose = (t) => {
  const run = travel(t, TC.run[0], TC.run[1], (TC.run[3] - TC.run[2]) / TB.s, 0.3, 0);
  const hopU = t < TC.hop[0] ? 0 : t < TC.hop[1] ? 0.3 + 0.7 * (t - TC.hop[0]) / (TC.hop[1] - TC.hop[0]) : t < TC.out[0] ? 0 : t < TC.out[1] ? 0.3 + 0.7 * (t - TC.out[0]) / (TC.out[1] - TC.out[0]) : 0;
  const peep = sm(t, TC.peep[0], TC.peep[1]) * (1 - sm(t, TC.out[0] - 0.25, TC.out[0]));
  return { t, walk: run / R.C.STRIDE, walkAmt: gaitAmt(t, TC.run[0], TC.run[1], 0.1), scurry: hold(t, TC.run[0], TC.run[1], 0.1), crumbs: 1,
    hop: hopU > 0 && hopU < 1 ? hopU : 0, hopHeight: 0, peep, worry: 0.7, eyeBig: 0.6 + 0.3 * hold(t, TC.up[0], 240.2, 0.2), headTurn: 0.15 + 0.12 * Math.sin((t - 226) * 1.6) * hold(t, 226.5, 238.5, 0.6),
    sink: 26 * sm(t, TC.sink[0], TC.sink[1]) * (1 - sm(t, TC.up[0], TC.up[1])), startle: hold(t, TC.up[0], 239.7, 0.15), mouth: cTalk(t),
  };
};
function cupRoot(t) {
  if (t < TC.hop[0]) { const x = TC.run[2] + travel(t, TC.run[0], TC.run[1], (TC.run[3] - TC.run[2]) / TB.s, 0.3, 0) * TB.s; return { x, y: TY + 2, s: TB.s, face: -1 }; }
  if (t < TC.hop[1]) { const e = ease(clamp((t - TC.hop[0]) / (TC.hop[1] - TC.hop[0]))); return { x: lerp(TC.run[3], CUP.x - 6, e), y: lerp(TY + 2, CUP_Y, e) - 4 * 175 * e * (1 - e), s: TB.s, face: -1 }; }
  if (t < TC.out[0]) return { x: CUP.x - 6, y: CUP_Y, s: TB.s, face: -1, peep: true };
  const e = ease(clamp((t - TC.out[0]) / (TC.out[1] - TC.out[0])));
  return { x: lerp(CUP.x - 6, CUP_OUT.x, e), y: lerp(CUP_Y, CUP_OUT.y, e) - 4 * 230 * e * (1 - e), s: TB.s, face: -1 };
}
const herCup = { pose: cupPose, root: cupRoot };
const CUP_L = CUP.x - CUP.rx + 6, CUP_R = CUP.x + CUP.rx - 6;
// in flight the parts outside the cup stay visible; once she sits in it, everything below the lip is inside the cup (her tail too)
function inCupClip(g, settled) { g.beginPath(); g.rect(-4000, -4000, 10000, 4000 + CUP.lip + 2); if (!settled) { g.rect(-4000, -4000, 4000 + CUP_L, 10000); g.rect(CUP_R, -4000, 6000, 10000); } g.clip(); }
function drawHerCup(g, t, front) {
  const r = cupRoot(t), q = cupPose(t), inside = t > TC.hop[0] && t < TC.out[0];
  // hopping out (forward, over the front rim, landing clear of the saucer): once her feet are above the rim she is in
  // front of the cup, and stays there
  const out = t >= TC.out[0], over = t >= (TC.out[0] + TC.out[1]) / 2 - 0.1;   // by then (e ~0.35) her feet are ~40 px above the rim
  let B = herCup;
  if (r.peep && q.peep > 0.01) { const yy = lerp(CUP_Y, peepY(R.C, q, CUP.lip, r.s, r.face) + q.sink, q.peep); B = { pose: cupPose, root: () => ({ ...r, y: yy }) }; }
  if (!over) { g.save(); if (inside || out) inCupClip(g, inside && !!r.peep); drawRig(g, R.C, B, t, 224.0, { shadow: !inside && !out }); g.restore(); }
  front(g);
  // her paws over the rim: one layer all the way, clipped at the lip, so as she sinks they slide down behind it
  if (r.peep && q.peep > 0.5) { g.save(); g.beginPath(); g.rect(-4000, -4000, 10000, 4000 + CUP.lip + 6); g.clip(); drawRig(g, R.C, B, t, 224.0, { only: 'paws' }); g.restore(); }
  if (over) drawRig(g, R.C, B, t, 224.0, { shadow: t >= TC.out[1] - 0.15 });
}
function tableShot(camf, castf, o = {}) {
  return (g, t) => {
    S.paperBg(g);
    SC.drawTable(g, t, camf(t), 'party', { jelly: jellyA(t), jellyT: t, cup: o.cup ? (h, front) => o.cup(h, t, front) : undefined,
      actors: (h) => {
        const L = castf(t);
        // the bitten cake she dropped, and the grape: they stay where they fell
        if (t >= CAKE_DROP[0] && t < 260) { const u = ease(clamp((t - CAKE_DROP[0]) / (CAKE_DROP[1] - CAKE_DROP[0]))), p = t < CAKE_DROP[1] ? arcLerp(CAKE0, CAKE_REST, u, -6) : CAKE_REST;
          L.push(propItem(t < CAKE_DROP[1] ? 1e4 : CAKE_REST.y, (hh) => propAt(hh, 'cakeBitten', p, 1.25 * TB.s, 1))); }
        if (t >= GRAPE_DROP[0] && t < 260) { const u = clamp((t - GRAPE_DROP[0]) / (GRAPE_DROP[1] - GRAPE_DROP[0])), p = t < GRAPE_DROP[1] ? { x: lerp(GRAPE0.x, GRAPE_REST.x, u), y: lerp(GRAPE0.y, GRAPE_REST.y, u * u) } : GRAPE_REST;
          L.push(propItem(t < GRAPE_DROP[1] ? 1e4 : GRAPE_REST.y, (hh) => propAt(hh, 'grapePurple', p, 1.2 * TB.s, 1))); }
        L.push(propItem(TZ_BASE_C, (hh) => cakeTazza(hh, t)), propItem(TZ_BASE_G, (hh) => grapeTazza(hh, t)));
        drawCast(h, L);
        TK_CAKE.draw(h, t); TK_GRAPE.draw(h, t);
      } });
  };
}
// two little silver tazzas on the cloth at mouse height: iced cakes (she takes the nearest), a sprig of grapes (she takes
// the front one). Each stands where the reaching paw meets its prop (TK_*.src), a little behind the mouse.
const TZ_BASE_C = TY - 24, TZ_BASE_G = TY - 30;
function cakeTazza(g, t) {
  const b = TK_CAKE.src, top = b.y + 12, dir = -TK_CAKE.face, w = 26 * TB.s;   // the other cakes lie further along her reach
  SC.drawTazza(g, b.x + dir * w, TZ_BASE_C, top, 52 * TB.s);
  for (const k of [2, 1]) propAt(g, 'cake', { x: b.x + dir * w * k, y: b.y - 2 * (k % 2) }, TK_CAKE.s, 1);
  if (t < TK_CAKE.tc) propAt(g, 'cake', b, TK_CAKE.s, 1);
}
// a small real bunch lying on the stand, as the bowl's grapes (purple and green ovals in varied sizes, ink, a highlight):
// a tapering cone from the stem end (a little stem and one leaf) down to the tip by her paw, where the purple one she
// takes sits
const BUNCH = (() => { const r = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1, a = Math.abs, out = [];
  // [along (grape widths from the tip), up (rows), purple?] back rows first
  const rows = [[2, [3.6, 4.6]], [1, [2.2, 3.2, 4.2, 5.0]], [0, [1, 2, 3, 4, 5, 5.8]]];
  let i = 0; for (const [up, xs] of rows) for (const k of xs) { i++; out.push({ k: k + 0.2 * (a(r(i)) - 0.5), up, rx: 6 + 1.6 * a(r(i + 7)), ry: 7.2 + 1.8 * a(r(i + 13)), purple: a(r(i + 29)) < 0.55, rot: 0.4 * (a(r(i + 3)) - 0.5) }); }
  return out; })();
function grapeTazza(g, t) {
  const b = TK_GRAPE.src, s = TK_GRAPE.s, top = b.y + 7.6 * s, dir = -TK_GRAPE.face, d = 12.5 * s;   // the bunch lies away from her paw
  SC.drawTazza(g, b.x + dir * 3.2 * d, TZ_BASE_G, top, 52 * TB.s, 6240);
  const sx = b.x + dir * 6.6 * d, sy = b.y - 30 * s;
  // the leaf, then the stem
  g.save(); g.translate(sx + dir * 6, sy + 4); g.rotate(dir * 0.5); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(dir * 14, -16, dir * 30, -4); g.quadraticCurveTo(dir * 16, 10, 0, 0);
  g.fillStyle = '#6a9a48'; g.fill(); g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(dir * 26, -4); g.strokeStyle = 'rgba(60,90,40,0.6)'; g.lineWidth = 0.9; g.stroke(); g.restore();
  g.save(); g.strokeStyle = '#7a6a3a'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.x + dir * 4.6 * d, b.y - 20 * s); g.quadraticCurveTo(sx, sy + 6, sx + dir * 4, sy - 6); g.stroke(); g.restore();
  for (const q of BUNCH) { const x = b.x + dir * q.k * d, y = b.y - q.up * 10 * s; g.save(); g.translate(x, y); g.rotate(q.rot);
    g.beginPath(); g.ellipse(0, 0, q.rx * s / 1.2, q.ry * s / 1.2, 0, 0, Math.PI * 2); g.fillStyle = q.purple ? '#7a4a8a' : '#94a84a'; g.fill(); g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(-q.rx * 0.3, -q.ry * 0.32, 3.2, 0, Math.PI * 2); g.fill(); g.restore(); }
  if (t < TK_GRAPE.tc) propAt(g, 'grapePurple', b, s, 1);
}
const shotFeast = tableShot(cams(view(960, 540, 1.0), [[136.0, 138.0, view(900, 560, 1.12)], [138.1, 139.5, view(600, 600, 1.45)], [139.6, 141.1, view(760, 560, 1.45)],
  [141.2, 142.3, view(1180, 560, 1.45)], [142.4, 144.2, HV(TB.view.jelly)], [144.5, 147.9, view(1260, 620, 1.4)],
  { cut: 148.5, v: V(640, TY, 2.3) }, [148.6, 153.9, V(650, TY, 2.45)],
  { cut: 154.2, v: V(900, TY, 2.1) }, [154.3, 160.6, V(880, TY, 2.2)]]),
(t) => [item(R.C, herFeast, t, 134), item(R.T, himFeast, t, 134)]);
const shotCake = tableShot(cams(V(780, TY, 1.65), [[163.2, 165.0, V(740, TY, 1.95)], [165.2, 167.3, V(780, TY, 1.75)]]), (t) => [item(R.C, herCake, t, 160.7), item(R.T, himCake, t, 160.7)]);
const shotQuick = tableShot(cams(V(780, TY, 1.75), [[178.0, 181.6, V(740, TY, 1.85)]]), (t) => [item(R.C, herQuick, t, 177.9), item(R.T, himQuick, t, 177.9)]);
const shotGrape = tableShot(cams(V(1050, TY, 1.5), [[205.0, 208.2, V(1180, TY, 1.9)], [208.3, 209.6, V(1080, TY, 1.6)]]), (t) => [item(R.C, herGrape, t, 203.9), item(R.T, himGrape, t, 203.9)]);
const shotJelly = tableShot(cams(V(1050, TY, 1.8), [[218.0, 222.8, V(1050, TY, 1.95)]]), (t) => [item(R.C, herJelly, t, 217.8), item(R.T, himJelly, t, 217.8)]);
const shotCup = tableShot(cams(view(1416, 640, 1.5), [[225.0, 227.5, view(1416, 640, 1.85)], [235, 238.9, view(1416, 650, 1.9)]]), () => [], { cup: drawHerCup });
const shotCupOut = tableShot(cams(view(1416, 640, 1.85), [[239.2, 240.5, view(1560, 700, 1.6)]]), () => [], { cup: drawHerCup });

// ================================================================ THE DINING FLOOR (s6, s7, s8)
const dk = DN.k, MS = DN.s;
// ---- Marmalade: the door creaks; he pads in, an ENORMOUS yawn, sits; pads to the cushion, hops up, curls, snores
const CAT_S = DN.cat.s, CAT_Y = DN.cat.y;
const CT = { w1: [170.6, 173.45], yawn: [173.55, 2.6], sit: [176.3, 183.8], w2: [184.0, 189.1], hop: [189.3, 2.2], curl: [191.5, 3.0], tail: 191.4, snore: 194.0, peek: [199.5, 200.9] };
const CW1 = 400, CW2 = 850;                                  // walk distances (units), both resting on a half stride
const CAT_X1 = DN.cat.x + CW2 * CAT_S, CAT_X0 = CAT_X1 + CW1 * CAT_S;
const catD = (t) => travel(t, CT.w1[0], CT.w1[1], CW1, 0.15, 0.3) + travel(t, CT.w2[0], CT.w2[1], CW2, 0.25, 0.3);
function catPose(t) {
  const d = catD(t), wa = gaitAmt(t, CT.w1[0], CT.w1[1], 0.3) + gaitAmt(t, CT.w2[0], CT.w2[1], 0.3);
  const st = { t, walk: d / R.cat.STRIDE, walkAmt: wa, pad: 1, sleepy: 0.75, d };
  if (t < CT.hop[0]) return { ...st, bigYawn: phase(t, CT.yawn[0], CT.yawn[1]), sit: hold(t, CT.sit[0], CT.sit[1], 0.5), sleepy: t > CT.yawn[0] + 2.3 ? 0.9 : 0.75, headTurn: 0.25 * hold(t, 177, 184, 1) };
  const peek = hold(t, CT.peek[0], CT.peek[1], 0.4);
  return { ...st, sleepy: 1, hopUp: Math.min(1, (t - CT.hop[0]) / CT.hop[1]), curl: sm(t, CT.curl[0], CT.curl[0] + CT.curl[1]), tailDown: travel(t, CT.tail, CT.tail + 5, 1, 0.25, 0.25), snore: sm(t, CT.snore, CT.snore + 0.6) * (1 - peek), peek };
}
const catA = { pose: catPose, root: (t) => ({ x: CAT_X0 - catD(t) * CAT_S, y: CAT_Y, s: CAT_S, face: 1 }) };
const catOnCushion = (t) => t >= CT.hop[0];
const catSleep = { pose: (t) => ({ t, sleepy: 1, hopUp: 1, curl: 1, tailDown: 1, snore: 1 }), root: () => ({ x: DN.cat.x, y: CAT_Y, s: CAT_S, face: 1 }) };
const doorOpen = (t) => 0.15 * sm(t, 167.55, 167.95) + 0.2 * sm(t, 168.35, 168.85) + 0.35 * sm(t, 169.25, 170.3) + 0.1 * sm(t, 171, 172);
// ---- the puppy: bounds in, woofs with flappy ears, skids across the boards, bonk! the table leg; sniffs; turns; bounds off
const PS = DN.pupS, PY = DN.skid.y;
const PT = { b1: [210.1, 211.25], woof: [212.85, 213.5], b2: [214.85, 215.6], skid: [215.6, 1.1], bump: [216.75, 1.3], turn: [230.7, 1.2], off: [231.95, 233.9] };
const PX0 = 2350, PX1 = 1780, PX2 = DN.skid.x0;
let SKID_D = 560, PX3 = 880;
const pupD1 = (t) => travel(t, PT.b1[0], PT.b1[1], (PX0 - PX1) / PS, 0, 0.35) + travel(t, PT.b2[0], PT.b2[1], (PX1 - PX2) / PS, 0.35, 0);
function pupPose(t) {
  if (t < PT.skid[0]) {
    const d = pupD1(t), w1 = (u) => (u > 0 && u < 1 ? u : 0);
    return { t, bound: d / R.pup.BSTRIDE, boundAmt: gaitAmt(t, PT.b1[0], PT.b1[1], 0.25) + gaitAmt(t, PT.b2[0], PT.b2[1], 0), excited: hold(t, 211.4, 214.6, 0.4), headTurn: 0.25 + 0.3 * hold(t, 211.5, 214.5, 0.4),
      woof: w1((t - PT.woof[0]) / 0.55) || w1((t - PT.woof[1]) / 0.55), earsUp: 0.6 * hold(t, 212.8, 214.2, 0.3) + 0.4 * hold(t, 211.3, 212.6, 0.3) * (0.5 + 0.5 * Math.sin(t * 11)), happy: 0.4 * hold(t, 211.4, 212.6, 0.3) };
  }
  const base = { t, bound: pupD1(t) / R.pup.BSTRIDE, boundAmt: clamp(1 - (t - PT.skid[0]) / 0.12) };
  if (t < PT.bump[0]) return { ...base, skid: (t - PT.skid[0]) / PT.skid[1] };
  if (t < PT.bump[0] + PT.bump[1]) return { ...base, bump: (t - PT.bump[0]) / PT.bump[1] };
  if (t < PT.turn[0]) return { ...base, sniff: sm(t, 218.6, 219.4), sniffX: Math.sin(t * 1.7), wag: 0.6, tongue: 0.3, happy: 0.3 * hold(t, 218.1, 218.6, 0.2) };
  if (t < PT.turn[0] + PT.turn[1]) return { ...base, turn: sm(t, PT.turn[0], PT.turn[0] + PT.turn[1]), excited: 0.5, headTurn: 0.4 };
  const d = travel(t, PT.off[0], PT.off[1], 1500 / PS, 0.3, 0);
  return { t, bound: d / R.pup.BSTRIDE, boundAmt: sm(t, PT.off[0] - 0.1, PT.off[0] + 0.15), excited: 0.6 };
}
function pupRoot(t) {
  if (t < PT.skid[0]) return { x: PX0 - pupD1(t) * PS, y: PY, s: PS, face: 1 };
  if (t < PT.turn[0] + PT.turn[1]) return { x: PX2 - SKID_D * PS * skidX(clamp((t - PT.skid[0]) / PT.skid[1])), y: PY, s: PS, face: 1 };
  return { x: PX3 + travel(t, PT.off[0], PT.off[1], 1500 / PS, 0.3, 0) * PS, y: PY, s: PS, face: -1 };
}
const pupA = { pose: pupPose, root: pupRoot };
const pupOn = (t) => t > PT.b1[0] - 0.2 && t < PT.off[1];
const pupSince = (t) => (t < PT.turn[0] + PT.turn[1] ? 209.5 : PT.turn[0] + PT.turn[1]);
// ---- the maid's broom: swish, swish!  (strokes peak on the words; she sweeps in from the right)
const MD_ = { in: [233.2, 235.6], x0: 2700, x1: DN.maid.x };
const maidAt = (t) => ({ x: MD_.x1 + (MD_.x0 - MD_.x1) * (1 - ease(clamp((t - MD_.in[0]) / (MD_.in[1] - MD_.in[0])))), F: DN.maid.F, s: DN.maid.s, sweep: 0.25 + 0.6 * (t - 234.5), face: 1 });
// ---- the mice on the floor: jump down from the cloth, scurry along the boards to the hole, tumble in
const HOLE_IN = { x: 1146, y: 674 };
function floorRun(rig, land, t0, t1, tum, o = {}) {
  // land: {x, y, t} (dropping in from above the frame); scurry land -> HOLE_IN over [t0, t1]; tumble from tum (1 s)
  const sAt = (y) => MS * dk(y);
  const N = 40, tbl = [0]; for (let i = 1; i <= N; i++) { const a = (i - 1) / N, b = i / N, ya = lerp(land.y, HOLE_IN.y, a), yb = lerp(land.y, HOLE_IN.y, b);
    tbl.push(tbl[i - 1] + Math.hypot((b - a) * (HOLE_IN.x - land.x), yb - ya) / sAt((ya + yb) / 2)); }
  const L = tbl[N], fAt = (d) => { let i = 0; while (i < N && tbl[i + 1] < d) i++; return (i + clamp((d - tbl[i]) / (tbl[i + 1] - tbl[i] || 1))) / N; };
  const dd = (t) => travel(t, t0, t1, L, o.side ? 0 : 0.2, 0.15), T0 = land.t - 0.42;
  const pose = (t) => { const fall = o.side ? 0 : t < land.t ? 0.5 + 0.28 * clamp((t - T0) / 0.42) : t < land.t + 0.3 ? 0.78 + 0.22 * (t - land.t) / 0.3 : 0;
    return { t, hop: fall > 0 && fall < 1 ? fall : 0, hopHeight: 0, walk: dd(t) / rig.STRIDE, walkAmt: gaitAmt(t, t0, t1, 0.12), scurry: hold(t, t0, t1, 0.15), worry: 0.8, eyeBig: 0.5,
      tumble: phase(t, tum, 1.0), crumbs: o.crumbs || 0, pocketBerry: o.pocket || 0, headTurn: 0.2 }; };
  const root = (t) => {
    if (t < land.t) { const u = clamp((t - T0) / 0.42); return { x: land.x, y: o.side ? land.y : lerp(land.y - 700, land.y, u * u), s: sAt(land.y), face: 1 }; }
    if (t < tum) { const f = fAt(dd(t)), y = lerp(land.y, HOLE_IN.y, f); return { x: lerp(land.x, HOLE_IN.x, f), y, s: sAt(y), face: 1 }; }
    const u = clamp((t - tum) / 1.0), y = lerp(HOLE_IN.y, Hh.y + 8, ease(u)), s = sAt(HOLE_IN.y); return { x: HOLE_IN.x + (u >= 1 ? tumbleOffset(1) * s : 0), y, s, face: 1 };
  };
  return { pose, root, T0, tum, side: !!o.side, inHole: (t) => t > tum + 0.45, on: (t) => t > T0 && t < tum + (o.keep ?? 10) };
}
let RUN1T, RUN1C, RUN2T, RUN3C;
const TOWN_PEEP = { pose: (t) => ({ t, peep: 1, pocketBerry: 1, worry: 0.6 + 0.3 * hold(t, 239.2, 242.6, 0.3), eyeBig: 0.4, headTurn: 0.3 + 0.1 * Math.sin(t * 1.3), mouth: 0,
  sink: 90 * sm(t, 242.2, 242.6) + 80 * (1 - sm(t, 224.2, 224.9)) }), root: () => ({ x: Hh.x - 8, y: Hh.y, s: Hh.s * 1.05, face: 1 }) };
const townPeepOn = (t) => t > 224.2 && t < 243;
// The right-hand table leg stands at y 896, nearer than the floor the cat and the puppy cross (806 / 846), but it is
// painted in the room layer: redraw its silhouette (turnedLeg's own profile) from that layer over them.
let LEG_SH = null;
function legShape() {
  if (LEG_SH) return LEG_SH;
  const L = DN.legs[1], k = L.k, W0 = 92 * k, cx = L.x, yb = L.y;
  const Rv = (v) => { v /= k; if (v < 64) return 1.05 * Math.sqrt(Math.max(0, 1 - ((v - 34) / 36) ** 2)) * 0.9 + 0.12; if (v < 84) return 0.6; if (v < 104) return 0.86; if (v < 380) return lerp(0.56, 0.7, (v - 104) / 276);
    if (v < 410) return 0.86; if (v < 630) return 0.72 + 0.42 * Math.sin(Math.PI * (v - 410) / 220); if (v < 660) return 0.88; if (v < 690) return 0.62; if (v < 730) return 0.94; return 1.02; };
  const Lp = [], Rp = []; for (let v = 0; v <= yb + 120; v += 4) { const r = Rv(v) * W0 + 2.5; Lp.push([cx - r, yb - v]); Rp.push([cx + r, yb - v]); }
  return (LEG_SH = Lp.concat(Rp.reverse()));
}
function legOver(g, mood = 'party') {
  const near = SC.diningLayers(mood).near, sc = near.width / (W + 2 * 96);
  g.save(); g.beginPath(); legShape().forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  g.drawImage(near, (1300 + 96) * sc, 0, 500 * sc, near.height, 1300, -54, 500, H + 108); g.restore();
}
function diningShot(camf, o = {}) {
  return (g, t) => {
    S.paperBg(g);
    const runs = o.runs || [];
    SC.drawDining(g, t, camf(t), 'party', { door: Math.max(doorOpen(t), t > 172 ? 0.75 : 0),
      hole: (h, sill) => {
        for (const [rig, A, sn] of runs) if (A.on(t) && A.inHole(t)) drawRig(h, rig, A, t, sn, { shadow: false });
        if (o.peep && townPeepOn(t)) peepAt(h, R.T, TOWN_PEEP, t, 223.9, Hh.y, sill); else if (runs.length) sill(h);
      },
      cat: (h) => { if (catOnCushion(t)) drawRig(h, R.cat, catA, t, 170, { shadow: false }); },
      maid: t > MD_.in[0] ? maidAt(t) : null,
      actors: (h) => {
        const L = [];
        if (!catOnCushion(t) && t > CT.w1[0] - 0.2) L.push(item(R.cat, catA, t, 170, catA.root(t).x < 2500));
        if (pupOn(t)) L.push(item(R.pup, pupA, t, pupSince(t), pupRoot(t).x < 2700));
        for (const [rig, A, sn] of runs) if (A.on(t) && !A.inHole(t)) L.push(item(rig, A, t, sn, true, { y: !A.side && t < A.T0 + 0.42 ? 1e4 : A.root(t).y, shadow: A.side || t > A.T0 + 0.3 }));
        drawCast(h, L);
        if (L.length) legOver(h);
      } });
  };
}

// ================================================================ INSIDE THE MOUSEHOLE (s6, s9, s11)
const SAFE_C = HO.safe[0], SAFE_T = HO.safe[1];
// ---- 187.2 .. 204: hearts going pit-a-pat; "Phew! Only old Marmalade ..."; out they creep
const OUT = { c: [202.9, 204.1], t: [202.6, 204.1] };
const herSafe = {
  pose: (t) => { const d = travel(t, OUT.c[0], OUT.c[1], 130 / HO.s, 0.4, 0);
    return { t, crumbs: 1, cower: 0.8 * (1 - sm(t, 196.5, 197.5)), pitapat: 1 - sm(t, 196.4, 197.8), worry: 0.8 * (1 - sm(t, 196.4, 197.5)), eyeBig: 0.4 * (1 - sm(t, 196.5, 197.5)),
      smile: 0.3 + 0.55 * sm(t, 196.5, 197.5), happy: 0.4 * hold(t, 199.4, 200.8, 0.3), nod: hold(t, 199.6, 200.6, 0.3), headTurn: 0.3,
      walk: d / R.C.STRIDE, walkAmt: sm(t, OUT.c[0] - 0.1, OUT.c[0] + 0.15), crouch: 0.35 * sm(t, OUT.c[0] - 0.2, OUT.c[0] + 0.1) }; },
  root: (t) => ({ x: SAFE_C.x + travel(t, OUT.c[0], OUT.c[1], 130 / HO.s, 0.4, 0) * HO.s, y: SAFE_C.y, s: HO.s, face: -1 }),
};
const himSafe = {
  pose: (t) => { const d = travel(t, OUT.t[0], OUT.t[1], 130 / HO.s, 0.4, 0);
    return { t, pocketBerry: 1, pitapat: 1 - sm(t, 196.2, 197.2), worry: 0.6 * (1 - sm(t, 196.2, 196.8)), smile: 0.4 + 0.5 * sm(t, 196.3, 197.0),
      happy: hold(t, 196.35, 196.9, 0.15), tummy: hold(t, 196.3, 197.3, 0.25), point: hold(t, 197.5, 198.7, 0.3), yawn: phase(t, 199.35, 1.4), headTurn: 0.25 + 0.35 * hold(t, 196.3, 201.0, 0.4),
      cheer: hold(t, 201.5, 202.5, 0.25), present: 0.5 * hold(t, 201.4, 202.6, 0.25), mouth: tTalk(t),
      walk: d / R.T.STRIDE, walkAmt: sm(t, OUT.t[0] - 0.1, OUT.t[0] + 0.15), crouch: 0.35 * sm(t, OUT.t[0] - 0.2, OUT.t[0] + 0.1) }; },
  root: (t) => ({ x: SAFE_T.x + travel(t, OUT.t[0], OUT.t[1], 130 / HO.s, 0.4, 0) * HO.s, y: SAFE_T.y, s: HO.s, face: -1 }),
};
// through the arch the room is magnified: keep Marmalade small and soft in the background (his cushion set back against
// the far wall, at that depth's scale), never filling the frame
const ARCH_K = 0.5, ARCH_DX = -70, ARCH_DY = -60;
const archXf = (h, fn) => { const Cu = DN.cushion; h.save(); h.translate(Cu.x + ARCH_DX, Cu.y + ARCH_DY); h.scale(ARCH_K, ARCH_K); h.translate(-Cu.x, -Cu.y); fn(); h.restore(); };
const catThroughArch = (A, since) => (h, t) => archXf(h, () => { const Cu = DN.cushion; drawCushion(h, Cu.x, Cu.y, Cu.s, 'back'); drawRig(h, R.cat, A, t, since, { shadow: false }); drawCushion(h, Cu.x, Cu.y, Cu.s, 'front'); });
function holeShot(camf, mood, castf, o = {}) {
  return (g, t) => {
    S.paperBg(g);
    SC.drawHole(g, t, camf(t), mood, { outside: (h) => { if (o.outside) o.outside(h, t); }, actors: (h) => drawCast(h, castf(t)) });
  };
}
// the cat seen through the arch: padding to the cushion (on the floor) or up on it
const archCat = (h, t) => archXf(h, () => { const Cu = DN.cushion; drawCushion(h, Cu.x, Cu.y, Cu.s, 'back'); if (catOnCushion(t)) drawRig(h, R.cat, catA, t, 170, { shadow: false });
  drawCushion(h, Cu.x, Cu.y, Cu.s, 'front'); if (!catOnCushion(t)) drawRig(h, R.cat, catA, t, 170); });
const safeCast = (t) => [item(R.C, herSafe, t, 187, true, { y: 900 }), item(R.T, himSafe, t, 187)];
const shotSafe = holeShot(cams(V(1000, 840, 1.3), [[187.4, 189.9, V(960, 840, 1.4)]]), 'party', safeCast, { outside: archCat });
const shotPhew = holeShot(cams(V(910, 840, 1.6), [[196.2, 199.0, V(960, 840, 1.85)], [201.3, 204.0, V(1000, 840, 1.6)]]), 'party', safeCast, { outside: archCat });
// ---- s9 (243.4 .. 280.4): crumbs on her nose, she thinks very hard; the choice; the goodbye hug, nose to nose
let HUG_TX = 930;
const TH = { herStep: [271.75, 272.7], step: [271.55, 272.85], hug: [272.95, 273.7], off: [276.1, 276.8], pat: [276.7, 279.3] };
let TH_D = 0;
const hsD = (t) => travel(t, TH.herStep[0], TH.herStep[1], R.C.STRIDE, 0.3, 0.4);
const herChoice = {
  pose: (t) => ({ t, crumbs: 1 - sm(t, 268.0, 268.6), smile: 0.75, headTurn: 0.25 + 0.15 * hold(t, 246.8, 249.4, 0.4),
    pitapat: 0.6 * (1 - sm(t, 244.2, 245.6)), worry: 0.4 * (1 - sm(t, 244.0, 245.5)) + 0.4 * hold(t, 258.4, 259.3, 0.2) + 0.25 * hold(t, 264.0, 266.8, 0.4),
    think: hold(t, 246.9, 249.4, 0.35), nod: hold(t, 250.0, 250.9, 0.25), happy: 0.7 * hold(t, 249.9, 252.8, 0.3) + 0.5 * hold(t, 255.6, 256.5, 0.3) + 0.6 * hold(t, 273.7, 279.4, 0.4),
    explain: hold(t, 253.0, 254.9, 0.3) + 0.9 * hold(t, 256.7, 258.3, 0.3), delight: 0.5 * hold(t, 253.0, 254.9, 0.3) + 0.8 * hold(t, 267.4, 272.0, 0.4), tummy: hold(t, 255.6, 256.5, 0.25),
    cower: 0.5 * hold(t, 258.5, 259.2, 0.2), sad: 0.3 * hold(t, 264.0, 266.7, 0.4), wave: 0.7 * hold(t, 267.4, 268.5, 0.25), present: 0.7 * hold(t, 269.2, 271.6, 0.3),
    hug: bump(t, TH.hug[0], TH.hug[1], TH.off[0], TH.off[1]), mouth: cTalk(t), walk: hsD(t) / R.C.STRIDE, walkAmt: gaitAmt(t, TH.herStep[0], TH.herStep[1], 0.2) }),
  root: (t) => ({ x: HO.hug.x - (R.C.STRIDE - hsD(t)) * HO.s, y: HO.hug.y, s: HO.s, face: -1 }),   // and she one step to meet him
};
const thD = (t) => travel(t, TH.step[0], TH.step[1], TH_D, 0.3, 0.4);
const himChoice = {
  pose: (t) => ({ t, pocketBerry: 1, smile: 0.7 - 0.4 * hold(t, 263.8, 266.8, 0.4), walk: thD(t) / R.T.STRIDE, walkAmt: gaitAmt(t, TH.step[0], TH.step[1], 0.2), headTurn: 0.25,
    listen: 0.5 * hold(t, 249.8, 259.5, 0.6), sad: 0.5 * hold(t, 260.4, 261.0, 0.2) + 0.9 * hold(t, 263.9, 266.8, 0.4) + 0.3 * hold(t, 257, 259.5, 0.5), gaze: -0.4 * hold(t, 264.0, 266.7, 0.4), earsBack: 0.4 * hold(t, 263.9, 266.8, 0.4),
    present: 0.7 * hold(t, 261.2, 263.1, 0.3), happy: 0.6 * hold(t, 261.3, 263.0, 0.3) + 0.6 * hold(t, 273.7, 279.4, 0.4), delight: 0.7 * hold(t, 268.7, 271.8, 0.4),
    nod: hold(t, 251.0, 251.8, 0.25) + hold(t, 255.6, 256.4, 0.25), hug: bump(t, TH.hug[0], TH.hug[1], TH.off[0], TH.off[1]), pat: hold(t, TH.pat[0], TH.pat[1], 0.3), mouth: tTalk(t) }),
  root: (t) => ({ x: HUG_TX + TH_D * HO.s - thD(t) * HO.s, y: SAFE_T.y, s: HO.s, face: 1 }),   // two real steps in to the hug
};
const shotChoice = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, V(910, 840, 1.45), [{ cut: 246.6, v: V(820, 838, 2.35, 790) }, [246.7, 252.8, V(830, 838, 2.5, 790)],
    { cut: 252.9, v: V(910, 840, 1.6) }, { cut: 260.2, v: V(1070, 840, 2.25, 790) }, [260.3, 266.8, V(1080, 840, 2.4, 790)],
    { cut: 267.1, v: V(910, 840, 1.6) }, [267.2, 272.2, V(900, 840, 1.7)], { cut: 272.3, v: HV(HO.view.hug) }, [272.6, 276.6, V(870, 842, 1.95, 790)], [276.6, 280.4, V(900, 842, 1.8, 790)]]);
  SC.drawHole(g, t, c, 'party', { actors: (h) => { drawRig(h, R.C, herChoice, t, 243); drawRig(h, R.T, himChoice, t, 243); drawRig(h, R.C, herChoice, t, 243, { only: 'nearArm' }); } });
};
// ---- s11 (326 .. 331): the town mouse, far away, nibbles his blackberry by the candle stub, and smiles
const TOWN_NIGHT = { x: 760, y: HO.floorY };
const himNight = { pose: (t) => ({ t, sit: 1, smile: 0.8 + 0.2 * sm(t, 329.2, 329.8), headTurn: 0.4, pocketBerry: t < 326.5 ? 1 : 0,
  tuck: t > 326.5 && t < 329.55 ? (t < 327.1 ? lerp(0.7, 0.32, (t - 326.5) / 0.6) : t < 329.2 ? 0.32 : lerp(0.32, 0.02, (t - 329.2) / 0.35)) : 0,
  mouth: 0.25 * hold(t, 327.3, 329.1, 0.2) * (0.5 + 0.5 * Math.sin(t * 13)), cheeks: 0.5 * hold(t, 329.3, 329.9, 0.2), happy: 0.8 * hold(t, 329.6, 340, 0.4), headTilt: -0.1 * hold(t, 327.2, 329.2, 0.3) }),
  root: () => ({ x: TOWN_NIGHT.x, y: TOWN_NIGHT.y, s: HO.s, face: 1 }) };
const shotTownNight = holeShot(cams(V(780, 842, 1.7), [[326.4, 331.5, V(760, 842, 1.95)]]), 'night', (t) => [item(R.T, himNight, t, 325)], { outside: (h, t) => catThroughArch(catSleep, 300)(h, t) });

// ================================================================ HOME (s10): 280 .. 321
const shotRide = (g, t) => { S.paperBg(g); const a = JO.seats[0];
  const rideC = { pose: (tt) => ({ t: tt, ride: 1, bump: (tt - 280) * JO.speed / 110, happy: 0.4 + 0.4 * hold(tt, 283.7, 286, 0.4), smile: 0.9, crumbs: 0, headTurn: 0.3, sleepy: 0.15 }), root: () => ({ x: a.x + 60, y: a.y, s: a.s, face: 1 }) };
  SC.drawJourney(g, t, camPath(t, HV(JO.view.basket), [[280.4, 284.6, HV(JO.view.ride)]]), 'return', { dir: -1, dist: (t - 280) * JO.speed, actors: (h) => drawRig(h, R.C, rideC, t, 279.5, { shadow: false }) }); };
const HM = { w: [284.6, 288.3], x0: 1260, x1: 720 };
let HM_D = 0;
const hmD = (t) => travel(t, HM.w[0], HM.w[1], HM_D, 0.25, 0.35);
const herHomeEve = {
  pose: (t) => ({ t, walk: hmD(t) / R.C.STRIDE, walkAmt: gaitAmt(t, HM.w[0], HM.w[1]), smile: 0.85, happy: 0.4 * hold(t, 285, 288, 0.5),
    listen: hold(t, 288.0, 290.6, 0.4), headTilt: 0.15 * hold(t, 288.0, 289.2, 0.3) + 0.3 * hold(t, 290.8, 294.4, 0.5), headTurn: 0.25 + 0.4 * hold(t, 290.8, 294.4, 0.5), gaze: 0.6 * hold(t, 290.8, 294.4, 0.5),
    delight: 0.7 * hold(t, 290.8, 294.4, 0.5) + hold(t, 295.3, 297.2, 0.3), cheer: hold(t, 295.4, 297.0, 0.3), shake: hold(t, 297.9, 299.2, 0.25), shrug: hold(t, 300.0, 302.3, 0.3),
    tummy: hold(t, 303.3, 306.0, 0.3), mouth: cTalk(t) }),
  root: (t) => { const x = HM.x0 - hmD(t) * CO.s; return { x, y: cyOf(x), s: CO.s, face: 1 }; },
};
// after the cutaway: sitting on her doorstep in the moonlight
const herStep = { pose: (t) => ({ t, sit: 1, smile: 0.9, happy: 0.5 * hold(t, 312.3, 316.6, 0.6), gaze: 0.4, headTurn: 0.45, sleepy: 0.5 * sm(t, 314.5, 317), yawn: phase(t, 317.4, 1.5) }),
  root: () => ({ x: DOOR_X + 20, y: DOOR_Y, s: CO.s, face: -1 }) };
const EVE0 = 284.5;
const shotEve = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, view(1000, 600, 1.2), [[285.6, 288.2, V(820, 811, 1.6, 790)], [288.0, 289.6, view(780, 740, 1.45)], [290.7, 294.3, HV(CO.view.moon)],
    { cut: 295.0, v: V(700, 812, 2.1) }, [295.1, 305.3, V(720, 812, 2.25)], { cut: 305.5, v: view(800, 560, 1.1) }, [305.6, 307.2, view(780, 570, 1.13)]]);
  SC.drawCountry(g, t - EVE0, c, 'evening', { door: 0.25, actors: (h) => drawCast(h, [item(R.C, herHomeEve, t, 284.3)]) });
};
const shotEve2 = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, view(560, 600, 1.45), [[310.2, 320.6, V(470, DOOR_Y, 1.85)]]);
  SC.drawCountry(g, t - EVE0, c, 'evening', { door: 0.25 + 0.6 * sm(t, 316.3, 317.6), puff: 0.6 * hold(t, 316.6, 320, 0.8), actors: (h) => drawCast(h, [item(R.C, herStep, t, 309.5)]) });
};
const himTown = { pose: (t) => ({ t, pocketBerry: 1, smile: 0.9, present: hold(t, 307.6, 309.6, 0.4), gaze: 0.5, headTurn: 0.4, happy: 0.4 * hold(t, 308.5, 309.8, 0.3) }),
  root: () => ({ x: 1080, y: TW.creep.y, s: TW.s, face: 1 }) };
const shotTownCut = (g, t) => { S.paperBg(g); SC.drawTown(g, t, camPath(t, view(1000, 600, 1.35), [[307.2, 310, view(1040, 620, 1.45)]]), 'night', { actors: (h) => drawCast(h, [item(R.T, himTown, t, 307)]) }); };

// ================================================================ GOODNIGHT (s11) and the night tail
const shotCatNight = (camf) => (g, t) => { S.paperBg(g); SC.drawDining(g, t, camf(t), 'goodnight', { cat: (h) => drawRig(h, R.cat, catSleep, t, 300, { shadow: false }) }); };
const BED = BU.bed;
const herBedtime = { pose: (t) => ({ t, smile: 0.85, sleepy: 0.6 + 0.3 * sm(t, 332, 333.4), yawn: phase(t, 331.7, 1.5), headTurn: 0.35 }), root: () => ({ x: 1190, y: 836, s: BS, face: -1 }) };
const herBed = { pose: (t) => ({ t, curl: 1, blanket: 1, sleep: 1, smile: 0.9 }), root: () => ({ x: BED.x, y: BED.y, s: BED.s, face: 1 }) };
const burrowNight = (camf, A, since) => (g, t) => { S.paperBg(g); SC.drawBurrow(g, t, camf(t), 'night', { actors: (h) => drawRig(h, R.C, A, t, since, { shadow: A !== herBed }) }); };
const countryNight = (camf) => (g, t) => { S.paperBg(g); SC.drawCountry(g, t, camf(t), 'night', {}); };
const BV = (dz = 1, dx = 0, dy = 0) => view(BU.bedView.cx + dx, BU.bedView.cy + dy, BU.bedView.z * dz);

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n27'), END = S.TL.duration;
  const a = span(t, last.end + 1.5, last.end + 4.5) * (1 - span(t, Math.min(END - 12, last.end + 28), Math.min(END - 7, last.end + 34)));
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center';
  g.fillStyle = `rgba(250,238,210,${0.85 * a})`; g.font = 'italic 76px "Fell"'; g.fillText('Sweet dreams', 960, 250 - 30 * (1 - a));
  g.font = 'italic 34px "Fell"'; g.fillStyle = `rgba(250,238,210,${0.6 * a})`; g.fillText('the end', 960, 305 - 30 * (1 - a));
  g.restore();
}

// ---------------------------------------------------------------- the edit: shots with cuts, dissolves and fades
let SHOTS, BUF_A, BUF_B, MASKC;
function dissolveInto(g, t, A, B, p, fade) {
  const ga = BUF_A.getContext('2d'), gb = BUF_B.getContext('2d');
  ga.setTransform(1, 0, 0, 1, 0, 0); gb.setTransform(1, 0, 0, 1, 0, 0);
  A(ga, t); B(gb, t);
  ga.setTransform(1, 0, 0, 1, 0, 0); gb.setTransform(1, 0, 0, 1, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (fade) { g.drawImage(BUF_A, 0, 0); g.globalAlpha = s5(p); g.drawImage(BUF_B, 0, 0); g.globalAlpha = 1; return; }
  const w = MASKC.width, h = MASKC.height, mg = MASKC.getContext('2d'), img = mg.createImageData(w, h), th = p * 1.5 - 0.3;
  for (let i = 0; i < w * h; i++) img.data[i * 4 + 3] = 255 * clamp((th - S.maskNoise[i]) / 0.3);
  mg.putImageData(img, 0, 0);
  gb.save(); gb.globalCompositeOperation = 'destination-in'; gb.imageSmoothingQuality = 'high'; gb.filter = 'blur(14px)';
  gb.drawImage(MASKC, -20, -20, W + 40, H + 40); gb.restore();
  g.drawImage(BUF_A, 0, 0); g.drawImage(BUF_B, 0, 0);
}
function master(g, t) {
  let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][0]) i++;
  const [start, draw, tr] = SHOTS[i], D = typeof tr === 'object' ? tr.fade : tr || 0;
  if (i > 0 && D > 0 && t < start + D) dissolveInto(g, t, SHOTS[i - 1][1], draw, (t - start) / D, typeof tr === 'object');
  else draw(g, t);
  drawEnd(g, t);
}

window.FABLE = {
  async setup(timeline) {
    S = makeStage(timeline);
    await S.setup(document.getElementById('c'));
    R.C = makeCousin3(2, 61, { who: 'country' }); R.T = makeCousin3(2, 65, { who: 'town' });
    R.pup = makePuppy3(2, 41); R.cat = makeMarmalade3(2, 61); SC.useCushion(drawCushion);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false);
    // walks that end on a resting step
    TV_D = wdist(TV.x0 - TV.x1, CO.s, R.T.STRIDE); HW_D = wdist(BU.host.x + 25 - HW.x0, BS, R.C.STRIDE); CW_D = wdist(80, TB.s, R.C.STRIDE);
    TH_D = wdist(SAFE_T.x - 930, HO.s, R.T.STRIDE); HM_D = wdist(HM.x0 - HM.x1, CO.s, R.C.STRIDE);
    LS_D = { h: (LS.h[3] - LS.h[2]) / CO.s, t1: wdist(PICKX - LS.t1[2], CO.s, R.T.STRIDE), t2: (LS.t2[2] - PICKX) / CO.s };
    CR_T = creeper(R.T, ckT, () => ({ pocketBerry: 1, worry: 0.3, eyeBig: 0.3 })); CR_C = creeper(R.C, ckC, () => ({ worry: 0.5, eyeBig: 0.4, headTurn: 0.2 }));
    // the hug: stand where the noses meet once they lean in (as fables/_cousins)
    { const nC = R.C.nose({ t: 0, hug: 1 }, { x: 0, y: 0, scale: HO.s, face: -1 }), nT = R.T.nose({ t: 0, hug: 1, pocketBerry: 1 }, { x: 0, y: 0, scale: HO.s, face: 1 });
      HUG_TX = HO.hug.x + nC.x - nT.x - 2; TH_D = 2 * R.T.STRIDE; }
    // the puppy's skid ends with the front of his head at the near table leg
    { const leg = DN.legs[0], hx = R.pup.head({ t: 0, bump: 0.1 }, { x: 0, y: 0, scale: PS, face: 1 }).x - 70 * PS;
      PX3 = leg.x + 58 * leg.k - hx; SKID_D = (PX2 - PX3) / PS; }
    // the teacup: her root when peeping over the lip
    CUP_Y = peepY(R.C, { t: 0, peep: 1, crumbs: 1 }, CUP.lip, TB.s, -1);
    // the supper: he steps up so his reaching paw lands on the leaf's right half, and takes a grain from it there
    { const tgt = LEAF_T.x + 0.55 * 36 * LEAF_S; TG_D = 44; const p0 = R.T.pawsAt(himSup.pose, TG.tc, oOf(himSup, TG.tc, 66.4)).near;
      TG_D = wdist((44 + (p0.x - tgt) / BS) * BS, BS, R.T.STRIDE); }
    TK_GRAIN = makeTake(R.T, himSup, 66.4, 'grain', TG.tc, 1.9 * BS, -0.4);
    TK_BERRY = makeTake(R.T, himLeave, 107.5, 'blackberry', 110.7, CO.s);
    TK_CAKE = makeTake(R.C, herCake, 160.7, 'cake', 162.0, 1.25 * TB.s); TK_GRAPE = makeTake(R.C, herGrape, 203.9, 'grapePurple', 205.25, 1.2 * TB.s);
    // free props' keyframes, from the rigs' own hands
    LEAF0 = R.C.propAt(herSup.pose, PL[0] - 0.02, oOf(herSup, PL[0] - 0.02, 66.4)) || { x: 600, y: 720 };
    CAKE0 = R.C.propAt(herQuick.pose, CAKE_DROP[0] - 0.02, oOf(herQuick, CAKE_DROP[0] - 0.02, 177.9)) || { x: 700, y: 720 };
    CAKE_REST = { x: CAKE0.x - 30, y: TY - 8 };
    GRAPE0 = R.C.propAt(herGrape.pose, GRAPE_DROP[0] - 0.08, oOf(herGrape, GRAPE_DROP[0] - 0.08, 203.9)) || { x: 1200, y: 700 };
    GRAPE_REST = { x: GRAPE0.x + 26, y: TY - 4 };
    // the mice reach the floor off frame and scurry in at floor level from the right (the way they ran on the cloth)
    RUN1T = floorRun(R.T, { x: 1830, y: 846, t: 181.65 }, 181.7, 184.2, 184.3, { pocket: 1, keep: 1.02, side: 1 });
    RUN1C = floorRun(R.C, { x: 1900, y: 856, t: 181.85 }, 181.9, 184.7, 184.85, { crumbs: 1, keep: 1.02, side: 1 });
    RUN2T = floorRun(R.T, { x: 1750, y: 760, t: 222.75 }, 222.8, 223.72, 223.78, { pocket: 1, keep: 0.75, side: 1 });
    RUN3C = floorRun(R.C, { x: 1850, y: 860, t: 240.55 }, 240.6, 242.35, 242.45, { crumbs: 1, keep: 1.02, side: 1 });
    console.warn('[story] spots', JSON.stringify({ TV_D, HW_D, HUG_TX: HUG_TX | 0, PX3: PX3 | 0, SKID_D: SKID_D | 0, CUP_Y: CUP_Y | 0, LEAF0, CAKE0, GRAPE0, CAT_X0, CAT_X1, TG_D, GRAIN: [TK_GRAIN.src, TK_GRAIN.ts], BERRY: [TK_BERRY.src, TK_BERRY.ts], CAKE: [TK_CAKE.src, TK_CAKE.ts, TK_CAKE.face], GRAPE: [TK_GRAPE.src, TK_GRAPE.ts, TK_GRAPE.face] }));
    const run1 = [[R.T, RUN1T, 181.5], [R.C, RUN1C, 181.5]], run2 = [[R.T, RUN2T, 222.7]], run3 = [[R.C, RUN3C, 240.4]];
    const DWIDE = view(1181, 560, 1.15);
    SHOTS = [
      [0, drawTitle],
      [6.6, shotA, 1.8],
      [28.25, shotB, 0], [30.55, shotC, 0], [32.0, shotD, 0],
      [41.55, shotE, 1.0],
      [66.4, shotSup, 1.8],
      [107.9, shotLeave, 1.6],
      [117.9, shotGo, 1.6],
      [125.2, shotArrive, 1.6],
      [128.4, shotCrack, 1.0],
      [131.6, shotHoleWide, 1.2],
      [134.25, shotFeast, 1.0],
      [160.75, shotCake, 0],
      [167.3, diningShot(cams(view(1330, 560, 1.4), [[170.4, 173.4, V(1800, CAT_Y, 1.25, 870)], [173.5, 176.2, V(1800, CAT_Y, 1.32, 880)]])), 0],
      [177.95, shotQuick, 0],
      [181.6, diningShot(cams(view(1200, 650, 1.75), [[182.4, 184.3, view(1170, 640, 1.9)], [184.5, 186.6, view(1250, 565, 1.25)]]), { runs: run1 }), 0],   // pull back as Marmalade pads past: he stays whole, at set scale
      [187.2, shotSafe, 0],
      [190.0, diningShot(cams(HV(DN.view.cushion), [[190.4, 196.1, view(540, 620, 1.62)]]), { runs: run1 }), 0],
      [196.1, shotPhew, 0],
      [204.0, shotGrape, 0],
      [209.55, diningShot(cams(DWIDE, [[211.0, 213.0, view(1181, 600, 1.3)], [215.3, 216.9, view(1000, 600, 1.3)]])), 0],
      [217.85, shotJelly, 0],
      [222.75, diningShot(cams(view(1100, 600, 1.6), []), { runs: run2, peep: 1 }), 0],
      [224.1, shotCup, 0],
      [230.9, diningShot(cams(DWIDE, [[233.3, 236.0, view(1181, 600, 1.25)]]), { peep: 1 }), 0],
      [238.9, shotCupOut, 0],
      [240.5, diningShot(cams(view(1150, 600, 1.5), [[241.0, 243.4, view(1110, 600, 1.65)]]), { runs: run3, peep: 1 }), 0],
      [243.4, shotChoice, 1.0],
      [280.0, shotRide, 1.8],
      [284.5, shotEve, 1.8],
      [307.15, shotTownCut, 0],
      [309.9, shotEve2, 0],
      [320.6, shotCatNight(cams(HV(DN.view.cushion), [[320.8, 326.4, view(540, 620, 1.62)]])), 2.0],
      [326.2, shotTownNight, 1.4],
      [330.6, burrowNight(cams(BV(1, -160, 20), [[330.8, 333.6, BV(1.05, -140, 20)]]), herBedtime, 330), 1.6],
      [333.3, burrowNight(cams(BV(1.05, -60, 0), [[333.4, 340.4, BV(1.15, -20, 0)]]), herBed, 333), 1.8],
      [340.4, countryNight(cams(view(760, 560, 1.15), [[342.4, 345.4, view(880, 430, 1.25)]])), 1.6],
      [345.4, burrowNight(cams(BV(1.1, -20, 0), [[345.6, 360.0, BV(1.3, 0, 0)]]), herBed, 333), 1.8],
      [362, countryNight(cams(view(900, 460, 1.12), [[362, 400, view(760, 560, 1.15)]])), 6.0],
      [398, burrowNight(cams(BV(1.0, -40, 0), [[398, 438, BV(1.15, 0, 0)]]), herBed, 333), 6.0],
      [436, shotCatNight(cams(HV(DN.view.cushion), [[436, 470, view(500, 600, 1.4)]])), 6.0],
      [468, burrowNight(cams(BV(1.25, 0, 0), [[468, 510, BV(1.05, -40, 0)]]), herBed, 333), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
