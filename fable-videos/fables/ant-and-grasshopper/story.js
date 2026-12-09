// The Ant and the Grasshopper: shots, camera, timing and acting (hopper3 + ant3 + ant3 siblings on the painted sets of
// scene.js).
//
// Same architecture as fables/tortoise-and-hare/story.js. The cast are rigs drawn with drawAt (follow-through) from a
// pose FUNCTION of time, so every number eases and nothing pops. Each place is one continuous performance (the summer
// meadow, the trail to the door, the autumn bank, the snowy morning, the front door, the snug room, goodnight); the
// shots are cameras on it, eased, cut or dissolved. Gaits are distance-driven (the root moves by exactly gait phase x
// stride x scale), so feet stay planted. Mouths follow the voice envelopes (grasshopper g*, ant a*).
// THE ANT IS SMALL (a third of his height): her lines are played in close views (z 2.2..2.5), he leans / looks down to
// her, and the two-shots are framed on both (his antennae inside the top edge, the feet above the caption band).
// Phrase times were measured from the voice envelopes (build/ant-and-grasshopper/timeline.json, 24 Hz speech runs).
import { W, H, canvas, clamp, lerp, span, ease } from '../../engine/watercolor.js';
import { cam, zzz, makeStage } from '../../engine/stage.js';
import { makeHopper3, HOP_STRIDE, STRIDE as HWALK, drawHopperFiddle, drawHopperBowl } from '../../engine/characters/hopper3.js';
import { makeAnt3, STRIDE as AWALK, drawAntSeed } from '../../engine/characters/ant3.js';
import { view, MEADOW, drawMeadow, ROOTS, drawRoots, HOME, drawHome, bees, butterflies } from './scene.js';

let S;
const R = {};
const TAU = Math.PI * 2;
const HOP_D = 0.36;                                     // hopper3's hop stance fraction (rest phase = HOP_D / 2)
const say = (id, t) => S.talking(id, t);
const hopTalk = (t) => S.talk(['g01', 'g02', 'g03', 'g05', 'g06', 'g07', 'g08', 'g09'], t);
const antTalk = (t) => S.talk(['a01', 'a02', 'a03', 'a04', 'a05', 'a06', 'a07'], t);

// ---------------------------------------------------------------- timing helpers
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const sm = (t, a, b) => s5((t - a) / (b - a));
const bump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));
const hold = (t, a, b, r = 0.4) => bump(t, a - r, a, b, b + r);
const phase = (t, a, len) => { const u = (t - a) / len; return u > 0 && u < 1 ? u : 0; };
const once = (t, a, len) => clamp((t - a) / len, 0, 1.0001);     // a phase that stays done (flop, achoo, tumble)
const mixv = (a, b, k) => { const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); return { z, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
function camPath(t, v0, moves) {
  let c = typeof v0 === 'function' ? v0(t) : v0;
  for (const m of moves) {
    if (m.cut !== undefined) { if (t >= m.cut) c = typeof m.v === 'function' ? m.v(t) : m.v; continue; }
    c = mixv(c, typeof m[2] === 'function' ? m[2](t) : m[2], sm(t, m[0], m[1]));
  }
  return c;
}
// a camera on (cx, ground gy) at zoom z, with that ground at screen y sy (so the cast stand clear of the caption band)
const V = (cx, gy, z, sy = 790) => view(cx, gy - (sy - 540) / z, z);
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
const gaitAmt = (t, t0, t1, out = 0.45) => bump(t, t0 - 0.12, t0 + 0.12, t1, t1 + out);
// arc-length table of a parametric path f(u) -> {x, y, ...}; at(d) -> the point at distance d along it
function arcTable(f, u0 = 0, u1 = 1, n = 400) {
  const P = []; let s = 0, prev = null;
  for (let i = 0; i <= n; i++) { const p = f(lerp(u0, u1, i / n)); if (prev) s += Math.hypot(p.x - prev.x, p.y - prev.y); P.push({ ...p, s }); prev = p; }
  const at = (d) => { d = clamp(d, 0, s); let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < d) lo = m; else hi = m; }
    const a = P[lo], b = P[hi], k = b.s > a.s ? (d - a.s) / (b.s - a.s) : 0; return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), a: lerp(a.a || 0, b.a || 0, k) }; };
  return { at, len: s };
}

// ---------------------------------------------------------------- drawing the cast
// A = { pose(t), root(t) -> {x, y, s, face, rot?} }; face +1: as drawn (facing LEFT), -1: mirrored (facing RIGHT)
function drawRig(g, rig, A, t, since, shadow = true) {
  const r = A.root(t);
  g.save(); g.translate(r.x, r.y); if (r.rot) g.rotate(r.rot); g.scale(r.face * r.s, r.s);
  if (shadow) rig.shadow(g, A.pose(t));
  rig.drawAt(g, A.pose, t, { since });
  g.restore();
}
let ABUF;
// draw fn into a buffer and lay it down at alpha a (no see-through overlaps inside the rig)
function faded(g, a, fn) {
  if (a <= 0.01) return; if (a >= 0.99) { fn(g); return; }
  const b = ABUF.getContext('2d');
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.setTransform(g.getTransform()); fn(b);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(ABUF, 0, 0); g.restore();
}
const item = (rig, A, t, since, on = true, o = {}) => ({ on, y: on ? A.root(t).y + (o.dy || 0) : 0,
  draw: (g) => faded(g, o.alpha ?? 1, (h) => drawRig(h, rig, A, t, since, o.shadow ?? true)) });
function drawCast(g, list) { list.filter((a) => a && a.on).sort((a, b) => a.y - b.y).forEach((a) => a.draw(g)); }
const oOf = (A, t, since) => { const r = A.root(t); return { x: r.x, y: r.y, scale: r.s, face: r.face, since }; };

// free props (rig drawings placed in the world): the seed set down, the fiddle laid on the floor, the bowl handed over
function propAt(g, x, y, k, fn) { g.save(); g.translate(x, y); g.scale(k, k); fn(g); g.restore(); }
const seedProp = (g, p, r) => propAt(g, p.x, p.y, AS, (h) => drawAntSeed(h, 0, 0, r / AS, -0.12));
const fiddleProp = (g, p) => propAt(g, p.x, p.y, HS, (h) => drawHopperFiddle(h, 0, 0, p.ang || 0, 1, 1));
const bowlProp = (g, p, w) => propAt(g, p.x, p.y, 1, (h) => drawHopperBowl(h, 0, -8 * w / 50, w));
const arcLerp = (a, b, u, lift = 30) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - lift * Math.sin(Math.PI * u), ang: lerp(a.ang || 0, b.ang || 0, u) });
const propItem = (y, draw) => ({ on: true, y, draw });
// a single snowflake (the one that lands on his nose)
function flake(g, x, y, r, a, rot = 0) {
  if (a <= 0.01) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = r * 0.22; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.28, -r * 0.8); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.28, -r * 0.8); g.stroke(); }
  g.strokeStyle = 'rgba(90,110,150,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r * 0.18, 0, TAU); g.stroke();
  g.restore();
}

// ================================================================ TITLE CARD (0 .. 6.6)
const TITLE_Y = 840;
const titleHop = (t) => ({ t, fiddle: 1, play: sm(t, 1.4, 2.0), playBliss: 1, smile: 0.8, happy: 0.3 });
const titleAnt = (t) => ({ t, wave: bump(t, 2.3, 2.7, 4.6, 5.2), happy: 0.7 * bump(t, 2.4, 2.8, 4.4, 5.0), smile: 0.85, lookUp: 0.35, hop: phase(t, 5.2, 0.5) });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,220,160,0.12)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = '#4a3226';
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '112px "Fell"'; g.fillText('The Ant', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Grasshopper', 960, 365 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 450);
  g.restore();
  faded(g, span(t, 0.2, 1.4), (h) => {
    h.save(); h.translate(1130, TITLE_Y); h.scale(0.72, 0.72); R.hop.shadow(h, titleHop(t)); R.hop.drawAt(h, titleHop, t, { since: 0 }); h.restore();
    h.save(); h.translate(830, TITLE_Y); h.scale(-0.72 * 0.62, 0.72 * 0.62); R.ant.shadow(h, titleAnt(t)); R.ant.drawAt(h, titleAnt, t, { since: 0 }); h.restore();
  });
}

// ================================================================ THE SUMMER MEADOW (s1, s2): 6.6 .. 97
const HS = MEADOW.s, AS = MEADOW.antS;
const ASP = AWALK * AS, HSP = HOP_STRIDE * HS;          // the ant's march stride, his hop stride (px)
// ---- the grasshopper: on the tall stalk, fiddling; calls down to the ant; jumps down beside her ("Look!"); the grass blade
const J0 = 79.15, J1 = 79.95, J2 = 80.35;               // the jump off the stalk: take off, touch down, settled
const HG = { x: 985, y: 0 };                            // where he lands (y set in setup)
function hopMeadowPose(t) {
  const play = Math.max(hold(t, 21.5, 31.0, 0.4), hold(t, 34.8, 37.9, 0.3), 0.9 * hold(t, 39.6, 55.4, 0.6), hold(t, 61.3, 63.6, 0.25));
  const sing = Math.max(hold(t, 31.25, 33.0, 0.3), 0.7 * hold(t, 58.5, 61.0, 0.3), 0.8 * hold(t, 75.9, 78.8, 0.35), hold(t, J2, 81.2, 0.25));
  const fl = clamp((t - J0) / (J1 - J0)), land = clamp((t - J1) / (J2 - J1));
  return {
    t, perch: 1 - sm(t, J0 + 0.05, J0 + 0.5), hold: 1, fiddle: play, play,
    playBliss: 1 - 0.7 * hold(t, 29.4, 30.9, 0.2) - 0.6 * hold(t, 34.8, 37.9, 0.2),
    delighted: hold(t, 34.8, 37.6, 0.3) + 0.8 * hold(t, 61.3, 63.2, 0.3) + 0.6 * hold(t, J2, 81.2, 0.3),
    happy: 0.5 * hold(t, 8.0, 19.4, 0.8) + 0.6 * hold(t, 74.5, 75.8, 0.2),
    headRoll: 0.12 * Math.sin(t * 5.5) * hold(t, 34.8, 37.6, 0.3) + 0.1 * wig(t, 58.6, 60.4, 3),
    sing, lookUp: 0.35 * hold(t, 8.0, 19.4, 0.8) + 0.6 * hold(t, 31.25, 33.0, 0.3), turn: 0.3 * hold(t, 31.25, 33.0, 0.4),
    wave: hold(t, 33.2, 34.6, 0.25) + hold(t, 94.7, 96.8, 0.3),
    callDown: hold(t, 56.0, 58.3, 0.35),
    lean: 0.22 * hold(t, 64.1, 74.0, 0.6) + 0.12 * hold(t, 58.4, 61.2, 0.4), lookDown: 0.75 * hold(t, 64.1, 74.0, 0.6) + 0.4 * hold(t, 58.4, 63.6, 0.4),
    laugh: 0.8 * hold(t, 74.5, 75.8, 0.2) + 0.45 * hold(t, 76.0, 78.6, 0.3) + 0.6 * hold(t, 89.1, 93.0, 0.4),
    headTurn: 0.35 * wig(t, 79.9, 81.0, 4),
    // the jump: the hop's flight, then its squashy landing; arms up in the air
    hop: t < J1 ? HOP_D + (1 - HOP_D) * fl : 1 + HOP_D / 2 * land, hopAmt: bump(t, J0 - 0.05, J0 + 0.05, J2, J2 + 0.25),
    wheee: 0.8 * bump(t, J0, J0 + 0.15, J1 - 0.2, J1),
    // the grass blade: up on his nose, wobbling, then flop! over his eyes; off again as she marches away
    grassNose: sm(t, 82.4, 83.0) * (1 - sm(t, 94.1, 94.6)), balance: hold(t, 83.0, 88.3, 0.4), flop: once(t, 86.7, 1.5),
    relax: hold(t, 88.3, 94.4, 0.4), mouth: hopTalk(t),
  };
}
let P_J0 = null;                                         // his perched root at take-off (setup)
const perchRoot = (t) => { const P = MEADOW.seatAt(t), o = R.hop.seatAt(hopMeadowPose, t, { x: 0, y: 0, scale: HS, face: 1, since: 6 }); return { x: P.x - o.x, y: P.y - o.y }; };
function hopMeadowRoot(t) {
  if (t < J0) { const p = perchRoot(t); return { x: p.x, y: p.y, s: HS, face: 1 }; }
  const u = clamp((t - J0) / (J1 - J0)), xl = HG.x + HSP * HOP_D / 2;   // touch down half a stance behind the spot
  if (t < J1) return { x: lerp(P_J0.x, xl, ease(u)), y: lerp(P_J0.y, HG.y, u * u) - 90 * u * (1 - u), s: HS, face: 1 };
  return { x: lerp(xl, HG.x, clamp((t - J1) / (J2 - J1))), y: HG.y, s: HS, face: 1 };
}
const hopMeadow = { pose: hopMeadowPose, root: hopMeadowRoot };
// ---- the ant: marches in along the path with her seed ("hup, hup, hup!"), "Oof! nearly home", stops below the stalk,
// turns up to him; marches off home (left) after "you are silly!"
const AM = { m1: [38.9, 51.95, 32], m2: [53.7, 56.5, 6], m3: [93.95, 97.6, 8], stop: 760 };
const amD = (t) => travel(t, AM.m1[0], AM.m1[1], AM.m1[2] * ASP, 0.08, 0.2) + travel(t, AM.m2[0], AM.m2[1], AM.m2[2] * ASP, 0.15, 0.3);
const amOff = (t) => travel(t, AM.m3[0], AM.m3[1], AM.m3[2] * ASP, 0.2, 0);
const AM_X0 = AM.stop + (AM.m1[2] + AM.m2[2]) * ASP;
const amX = (t) => AM_X0 - amD(t) - amOff(t);
const SEED_DOWN = [58.6, 59.35], SEED_UP = [93.15, 93.85];     // she sets the seed down beside her to talk; picks it up to go
let SEED_HI = null, SEED_HI2 = null, SEED_GND = null, SEED_R = 40;
function antMeadowPose(t) {
  return {
    t, carry: 1 - sm(t, SEED_DOWN[0], SEED_DOWN[1]) + sm(t, SEED_UP[0], SEED_UP[1]), noSeed: t > SEED_DOWN[0] && t < SEED_UP[1],
    lean: 0.35 * bump(t, SEED_DOWN[0], SEED_DOWN[0] + 0.35, SEED_DOWN[1] - 0.1, SEED_DOWN[1] + 0.3) + 0.35 * bump(t, SEED_UP[0] - 0.3, SEED_UP[0] + 0.1, SEED_UP[1] - 0.35, SEED_UP[1]),
    lookDown: 0.5 * bump(t, SEED_DOWN[0], SEED_DOWN[0] + 0.3, SEED_DOWN[1] - 0.1, SEED_DOWN[1] + 0.3) + 0.5 * bump(t, SEED_UP[0] - 0.3, SEED_UP[0], SEED_UP[1] - 0.3, SEED_UP[1]),
    point: hold(t, 72.3, 73.6, 0.3), smile: 0.85,
    walk: 0.05 + (amD(t) + amOff(t)) / ASP, walkAmt: gaitAmt(t, AM.m1[0], AM.m1[1]) + gaitAmt(t, AM.m2[0], AM.m2[1]) + gaitAmt(t, AM.m3[0], AM.m3[1], 0.3),
    happy: 0.6 * hold(t, 48.4, 51.6, 0.3) + hold(t, 72.3, 73.8, 0.3),
    puff: hold(t, 52.0, 53.4, 0.25), look: 0.5 * hold(t, 52.5, 53.6, 0.2),
    surprise: hold(t, 56.25, 56.9, 0.2) + 0.8 * hold(t, J0 + 0.05, J2 + 0.1, 0.15),
    turn: 0.8 * sm(t, 56.5, 57.5) * (1 - sm(t, 93.6, 94.15)),
    lookUp: sm(t, 56.4, 57.2) * (1 - 0.35 * sm(t, J1, J2 + 0.3)) * (1 - sm(t, 93.6, 94.2)),
    kind: 0.9 * hold(t, 64.2, 66.2, 0.3) + 0.5 * hold(t, 57.4, 63.8, 0.5), nod: phase(t, 66.4, 0.8) || phase(t, 72.3, 0.8),
    worry: 0.85 * hold(t, 68.6, 71.4, 0.4) + 0.35 * hold(t, 74.4, 78.8, 0.5), headTurn: 0.35 * wig(t, 70.0, 71.3, 8),
    hop: phase(t, 72.6, 0.5) || phase(t, 93.2, 0.5),
    giggle: hold(t, 87.4, 90.4, 0.4), laugh: 0.85 * hold(t, 90.5, 92.9, 0.3), mouth: antTalk(t),
  };
}
const antMeadow = { pose: antMeadowPose, root: (t) => { const x = amX(t); return { x, y: MEADOW.groundAt(x), s: AS, face: 1 }; } };
const withSeed = (t) => ({ ...antMeadowPose(t), noSeed: false, carry: 1 });
function seedMeadowItem(t) {   // the seed while it is out of the rig's hands: lowered, resting beside her, lifted again
  if (t <= SEED_DOWN[0] || t >= SEED_UP[1]) return null;
  let p, moving = true;
  if (t < SEED_DOWN[1]) p = arcLerp(SEED_HI, SEED_GND, ease((t - SEED_DOWN[0]) / (SEED_DOWN[1] - SEED_DOWN[0])), 10);
  else if (t > SEED_UP[0]) p = arcLerp(SEED_GND, SEED_HI2, ease((t - SEED_UP[0]) / (SEED_UP[1] - SEED_UP[0])), 10);
  else { p = SEED_GND; moving = false; }
  return propItem(moving ? 1e4 : SEED_GND.y + SEED_R * 0.62, (g) => seedProp(g, p, SEED_R));
}
function meadowSummerShot(cams) {
  return (g, t) => {
    S.paperBg(g);
    drawMeadow(g, t, cams(t), 'morning', {
      butterflies: 2,
      actors: (h) => drawCast(h, [item(R.hop, hopMeadow, t, 6, true, { shadow: t > J1 }), item(R.ant, antMeadow, t, 36, t > 38.5 && amX(t) > -80), seedMeadowItem(t)]),
      after: (h) => {
        // a bee comes to say good morning past his face; two more hum about the flowers through the opening
        if (t > 31.5 && t < 35.5) { const k = bump(t, 31.8, 32.6, 34.6, 35.4); bees(h, t, [[860, 230]], 45, 21, k, 2.6); }
        if (t < 21) bees(h, t, [[700, 560], [1260, 600]], 80, 23, 0.9, 2.2);
      },
    });
  };
}
// ---- the cameras
const TRACK_A = (t) => { const x = amX(t); return V(clamp(x - 120, 760, 1480), MEADOW.groundAt(x), 1.9 + 0.5 * hold(t, 44.3, 47.6, 0.9) + 0.25 * hold(t, 51.9, 53.6, 0.5), 790); };
const camMeadowA = (t) => camPath(t, view(940, 540, 1.02), [
  [7.2, 18.8, view(1060, 520, 1.1)],                       // once upon a time... the meadow hummed with bees
  [19.8, 23.2, view(1000, 420, 1.55)],                     // there lived a grasshopper who loved to make music
  [24.0, 26.2, view(1000, 470, 1.45)],                     // he sat on a tall stalk of grass
  [26.3, 28.6, view(985, 300, 2.05)],                      // with a tiny fiddle under his chin
  [29.4, 37.8, view(1010, 310, 1.85)],                     // La la la! Good morning, sunshine! Good morning, bees!
  [38.4, 40.8, TRACK_A],                                   // down below, along a dusty path, came a little ant
]);
const TWO_HIGH = view(890, 573, 1.11);                     // he on the stalk, she on the path: both, antennae inside
const HIM_UP = view(1000, 330, 1.75);
const HER_LOW = (z = 2.4) => V(800, 807, z, 797);
const TWO_LOW = (z = 1.9) => V(872, 812, z, 795);          // standing side by side after the jump
const camMeadowB = (t) => camPath(t, TWO_HIGH, [            // s2: the meet
  [56.2, 58.3, view(895, 560, 1.14)],
  { cut: 58.45, v: HIM_UP }, [58.6, 63.9, view(995, 320, 1.85)],
  { cut: 64.05, v: HER_LOW(2.35) }, [64.2, 71.8, HER_LOW(2.55)],
  { cut: 71.9, v: TWO_HIGH },
  { cut: 74.35, v: HIM_UP }, [74.5, 78.7, view(990, 330, 1.9)],
  { cut: 78.9, v: TWO_HIGH }, [80.1, 82.0, TWO_LOW(1.9)],
  [82.2, 89.6, TWO_LOW(2.05)],
  { cut: 90.4, v: HER_LOW(2.2) }, [90.6, 93.4, V(790, 807, 2.3, 797)],
  { cut: 93.75, v: V(760, 812, 1.55, 790) }, [94.0, 97.5, V(700, 812, 1.45, 790)],
]);

// ================================================================ ALL SUMMER LONG: the trail to the door (s3) 96 .. 122
const RT = { v: 54, gap: 118, n: 12, t0: 96.1, lead: 830 };
let TRAIL = null;                                       // arc-length table of ROOTS.trailAt (setup)
const MAIN_IDX = 3;
function trailAnt(i) {
  const rig = i === MAIN_IDX ? 'ant' : 'sib', sp = (i === MAIN_IDX ? AWALK : R.sibs[i % R.sibs.length].STRIDE) * AS;
  const s = (t) => RT.lead - RT.gap * i + RT.v * (t - RT.t0);
  return {
    rig, s,
    A: {
      pose: (t) => ({ t, walk: 0.05 + s(t) / sp, walkAmt: 1, carry: i === MAIN_IDX || i % 2 === 0 ? 1 : 0, seedR: i === MAIN_IDX ? 96 : 64, smile: 0.85, happy: 0.3 * (i % 3 === 0) }),
      root: (t) => { const d = s(t), L = TRAIL.len, p = TRAIL.at(d), inside = clamp((d - L) / 70);
        return { x: p.x - 70 * inside, y: p.y + 4 * Math.sin(d * 0.022 + i) * (1 - inside), s: AS, face: 1, alpha: 1 - inside }; },
    },
  };
}
let TRAIL_ANTS = [];
function trailItems(t) {
  return TRAIL_ANTS.map((a, i) => { const d = a.s(t), r = a.A.root(t), rig = a.rig === 'ant' ? R.ant : R.sibs[i % R.sibs.length];
    return item(rig, a.A, t, 94, d > -60 && d < TRAIL.len + 70 && r.x < 2010, { alpha: r.alpha }); });
}
// he fiddles for the butterflies on the moss by the trail, dancing; then snoozes in the buttercup
const FID = { x: 1300, y: 812 };
const hopFiddle = { pose: (t) => ({ t, hold: 1, fiddle: 1, play: 1, playBliss: 0.6, happy: 0.4, delighted: 0.4 * hold(t, 113.6, 115.3, 0.4), dance: (t - 110) * 1.2, danceAmt: 1, headRoll: 0.08 * Math.sin(t * 2.4), mouth: 0 }),
  root: () => ({ x: FID.x, y: FID.y, s: HS, face: 1 }) };
const hopCup = { pose: (t) => ({ t, lie: 1, sleep: 1, smile: 0.9, walk: (t - 119.2) * 1.6, walkAmt: 0.3 * hold(t, 119.3, 121.4, 0.3) }),
  root: () => ({ x: ROOTS.cup.x - 95, y: ROOTS.cup.y - 46, s: ROOTS.cup.s, face: 1 }) };   // lifted: his feet stick up over the rim
const drawTrail = (cams) => (g, t) => {
  S.paperBg(g);
  drawRoots(g, t, cams(t), 'late', { door: 0.85, actors: (h) => drawCast(h, [...trailItems(t), item(R.hop, hopFiddle, t, 108, t > 109.5 && t < 116.5)]) });
};
const drawCup = (cams) => (g, t) => {
  S.paperBg(g);
  drawRoots(g, t, cams(t), 'late', { door: 0.85, ambient: false,
    actors: (h) => drawCast(h, [...trailItems(t), item(R.hop, hopCup, t, 114, true, { shadow: false })]),
    after: (h) => { const m = R.hop.mouthAt(hopCup.pose, t, oOf(hopCup, t, 114)); zzz(h, t, m.x + 8, m.y - 40, 116.2, 1e9); bees(h, t, [[1150, 560], [1840, 420]], 70, 13, 1, 2.4); } });
};
const camTrail = (t) => camPath(t, view(1080, 640, 1.08), [
  [96.3, 100.4, view(1180, 660, 1.25)],                    // all summer long the ant worked...
  [100.6, 105.6, V(1000, 830, 1.7, 790)],                  // ...in a long wiggly line, carrying crumbs and berries
  [105.8, 109.8, V(720, 810, 1.75, 790)],                  // down into their cosy home under the old oak tree
]);
const camFiddle = (t) => camPath(t, V(1330, 812, 1.6, 780), [[110.4, 115.6, V(1300, 812, 1.8, 780)]]);
const camCup = (t) => camPath(t, view(1480, 480, 1.85), [[115.8, 121.8, view(1500, 500, 2.2)]]);

// ================================================================ AUTUMN: the leaf sledge (s4) 121.8 .. 160
const U0 = 0.42;                                         // where he waits with his leaf on the bank
const SL = { hopOn: [129.65, 130.55], slide: [132.6, 140.5], end: 1250 };
let SLED = null;                                        // arc table: the bank from U0, then the path to SL.end
const sledD = (t) => travel(t, SL.slide[0], SL.slide[1], SLED.len, 0.4, 0.28);
function hopSledPose(t) {
  const sled = sm(t, 130.4, 130.85) * (1 - sm(t, 146.6, 147.5)), u = clamp((t - SL.hopOn[0]) / (SL.hopOn[1] - SL.hopOn[0]));
  const play = hold(t, 156.6, 162, 0.4);
  return {
    t, leaf: 1, hold: 1, sled, wheee: 0.25 + 0.75 * hold(t, 136.2, 141.3, 0.25),
    // the hop onto the leaf: a crouch, up, and plop down into it
    hop: t < SL.hopOn[0] ? HOP_D / 2 + HOP_D / 2 * clamp((t - 129.4) / (SL.hopOn[0] - 129.4)) : HOP_D + (1 - HOP_D) * u, hopAmt: bump(t, 129.35, 129.55, SL.hopOn[1] - 0.1, SL.hopOn[1] + 0.15),
    delighted: 0.7 * hold(t, 129.4, 141.5, 0.4) + hold(t, 153.3, 155.0, 0.3),
    lookDown: 0.3 * hold(t, 142.2, 146.6, 0.4), kind: 0,
    surprise: hold(t, 147.3, 148.6, 0.25) + 0.7 * hold(t, 148.8, 149.3, 0.15),
    scratch: hold(t, 149.4, 152.3, 0.3), sheepish: hold(t, 149.6, 152.3, 0.4), laugh: 0.5 * hold(t, 151.3, 152.4, 0.3),
    wave: hold(t, 153.4, 155.0, 0.3), nod: phase(t, 153.6, 0.8),
    fiddle: play, play, playBliss: 0.6, dance: (t - 150) * 1.4, danceAmt: hold(t, 157.0, 162, 0.5),
    mouth: hopTalk(t),
  };
}
function hopSledRoot(t) {
  const d = t < SL.slide[0] ? 0 : sledD(t), p = SLED.at(d), flat = sm(d, SLED.len - 90, SLED.len - 10);
  return { x: p.x, y: p.y, s: HS, face: 1, rot: p.a * (1 - flat) };
}
const hopSled = { pose: hopSledPose, root: hopSledRoot };
const AU = { m1: [122.4, 128.6, 6], m2: [156.0, 160.4, 9], stop: 880 };
const auD = (t) => travel(t, AU.m1[0], AU.m1[1], AU.m1[2] * ASP, 0.1, 0.2) + travel(t, AU.m2[0], AU.m2[1], AU.m2[2] * ASP, 0.25, 0);
const AU_X0 = AU.stop + AU.m1[2] * ASP;
const antAutumn = {
  pose: (t) => ({
    t, carry: 1, smile: 0.75, walk: 0.05 + auD(t) / ASP, walkAmt: gaitAmt(t, AU.m1[0], AU.m1[1]) + gaitAmt(t, AU.m2[0], AU.m2[1], 0.3),
    turn: 0.8 * sm(t, 136.4, 137.4) * (1 - sm(t, 155.4, 156.0)), lookUp: 0.7 * sm(t, 136.6, 137.4) * (1 - sm(t, 155.4, 156.0)),
    surprise: hold(t, 136.4, 137.2, 0.2), worry: 0.9 * hold(t, 142.2, 146.6, 0.4) + 0.4 * hold(t, 150.4, 152.6, 0.4),
    kind: 0.6 * hold(t, 147.2, 149.4, 0.4), headTurn: 0.3 * wig(t, 155.4, 156.3, 7), giggle: 0.5 * hold(t, 151.2, 152.6, 0.3), happy: 0.3 * hold(t, 153.4, 155.4, 0.4),
    mouth: antTalk(t),
  }),
  root: (t) => { const x = AU_X0 - auD(t); return { x, y: MEADOW.groundAt(x), s: AS, face: 1 }; },
};
const drawAutumn = (cams) => (g, t) => {
  S.paperBg(g);
  drawMeadow(g, t, cams(t), 'autumn', { leaves: 1.3,
    actors: (h) => drawCast(h, [item(R.hop, hopSled, t, 127, t > 128.5), item(R.ant, antAutumn, t, 120, AU_X0 - auD(t) > -80)]) });
};
const SLEDCAM = (t) => { const r = hopSledRoot(t); return V(clamp(r.x - 160, 1000, 1600), r.y, 1.75, 760); };
const camAutumnA = (t) => camPath(t, view(960, 540, 1.0), [
  [122.0, 126.0, view(760, 450, 1.12)],                    // the days grew shorter; the oak leaves turned red and gold
  [126.3, 129.0, view(900, 520, 1.05)],                    // ...and came twirling down
  { cut: 129.25, v: view(1560, 470, 2.0) },                // the grasshopper hopped onto a big crinkly leaf
  [132.5, 134.0, SLEDCAM],                                 // ...and went sliding down the hill like a little sledge
  [140.2, 141.8, V(1065, 820, 1.75, 790)],                 // I'm flying!
  [142.0, 146.6, V(1030, 818, 1.95, 795)],                  // Grasshopper, the wind is getting chilly!
  { cut: 147.1, v: V(1110, 822, 2.0, 790) },               // My cupboard? Oh! Um...
  [147.3, 154.8, V(1100, 822, 2.1, 790)],
  [155.3, 159.9, view(980, 520, 1.15)],                    // but tomorrow, there was always another song to play
]);

// ================================================================ SNOW (s5) 159.7 .. 192.4
const SN = { x: 1180, hop: [189.35, 192.55, 5] };
const snD = (t) => travel(t, SN.hop[0], SN.hop[1], SN.hop[2] * HSP, 0.12, 0);
const ACHOO = [175.4, 3.2];                              // the sneeze phase: "choo!" at 0.58 -> 177.25
const FLAKE = [171.8, 173.55];                           // the snowflake drifting down onto his nose
function hopSnowPose(t) {
  return {
    t, scarf: 1, sit: 1 - sm(t, 164.6, 165.7), sleep: 1 - sm(t, 160.85, 161.0), wake: phase(t, 160.85, 1.1), smile: 0.75,
    surprise: hold(t, 162.5, 164.2, 0.3) + 0.6 * hold(t, 187.2, 188.2, 0.2),
    delighted: 0.8 * hold(t, 165.2, 170.4, 0.5) + 0.8 * hold(t, 188.2, 189.4, 0.3),
    headTurn: 0.35 * Math.sin((t - 165) * 0.9) * hold(t, 165.3, 170.2, 0.6), lookUp: 0.4 * hold(t, 165.3, 170.2, 0.6),
    shiver: 0.25 + 0.6 * hold(t, 178.4, 182.6, 0.3), pinkNose: 0.3 + 0.6 * sm(t, 176, 190),
    snowflake: sm(t, FLAKE[1] - 0.05, FLAKE[1] + 0.05), look: 0.8 * hold(t, 172.4, 175.3, 0.4), lookDown: 0.5 * hold(t, 172.4, 175.3, 0.4),
    achoo: once(t, ACHOO[0], ACHOO[1]),
    dance: (t - 179) * 2.4, danceAmt: hold(t, 179.5, 181.8, 0.3),               // chilly toes: hopping from foot to foot
    sheepish: hold(t, 182.9, 186.4, 0.4), nod: phase(t, 185.5, 0.8),
    hop: HOP_D / 2 + snD(t) / HSP, hopAmt: gaitAmt(t, SN.hop[0], SN.hop[1] + 1, 0.3),
    mouth: hopTalk(t),
  };
}
const hopSnow = { pose: hopSnowPose, root: (t) => { const x = SN.x - snD(t); return { x, y: MEADOW.groundAt(x) + 2, s: HS, face: 1 }; } };
const drawSnow = (cams) => (g, t) => {
  S.paperBg(g);
  drawMeadow(g, t, cams(t), 'snow', {
    actors: (h) => drawCast(h, [item(R.hop, hopSnow, t, 158)]),
    after: (h) => { if (t > FLAKE[0] - 0.3 && t < FLAKE[1] + 0.1) { const n = R.hop.noseAt(hopSnow.pose, FLAKE[1], oOf(hopSnow, FLAKE[1], 158)), u = clamp((t - FLAKE[0]) / (FLAKE[1] - FLAKE[0]));
      flake(h, n.x + 70 * (1 - u) + 14 * Math.sin(u * 7), n.y - 8 - 230 * (1 - ease(u)), 7, sm(t, FLAKE[0] - 0.3, FLAKE[0]) * (1 - sm(t, FLAKE[1], FLAKE[1] + 0.1)), u * 3); }
      if (t < 161) zzz(h, t, SN.x - 60, MEADOW.groundAt(SN.x) - 260, 158, 160.9); },
  });
};
const camSnow = (t) => camPath(t, V(1170, 824, 2.2, 770), [
  [162.4, 166.6, view(960, 530, 1.02)],                    // ...and the meadow was white!
  [167.2, 171.0, view(1080, 560, 1.22)],                   // soft snow, like a big fluffy blanket
  { cut: 171.6, v: V(1150, 824, 2.15, 790) },              // a snowflake landed on the tip of his nose... achoo!
  [172.0, 177.6, V(1160, 824, 2.3, 790)],
  { cut: 178.3, v: V(1130, 824, 1.75, 790) },              // Oof! Chilly toes and a grumbly tummy
  [182.8, 186.4, V(1150, 824, 2.0, 790)],                  // Oh dear, I didn't get ready at all, did I?
  [187.1, 189.3, V(1060, 822, 1.55, 790)],                 // then he remembered the little ant...
  [189.3, 191.0, (tt) => V(SN.x - snD(tt) - 120, 815, 1.5, 790)],
]);

// ================================================================ THE FRONT DOOR (s5 end, s6) 192.4 .. 236
const KN = ROOTS.knock, DW = ROOTS.doorway;
const DH = { hop: [192.1, 195.9, 6] };
const dhD = (t) => travel(t, DH.hop[0], DH.hop[1], DH.hop[2] * HSP, 0.08, 0.3);
// he hops right up to the door so his knuckles land ON the panel (KX: setup), knocks, then takes two little steps back
// (feet planted) to a spot clear of the door's swing before it opens (the door swings in on its left hinge: x <= DOOR_R)
const DOORFACE = ROOTS.door.x + ROOTS.door.rx * 0.62;    // where his knuckles land on the door's face
let KX = 760, DH_X0 = KX + DH.hop[2] * HSP, KNOCK_HAND = { x: DOORFACE, y: 640 };
const KNOCK = [201.15, 0.86];                            // the hand lifts and lands three times, on "knock, knock, knock"
const HITS = [0.15, 0.3, 0.45].map((q) => KNOCK[0] + q / 0.45 * KNOCK[1]);
const BACK = [202.45, 203.45, 2];                        // two steps back (walk cycles), done before the door moves
const backD = (t) => travel(t, BACK[0], BACK[1], BACK[2] * HWALK * HS, 0.3, 0.3);
const DOOR = [203.55, 204.9], WALKIN = [234.3, 236.6, 3];
const knockQ = (t) => t < KNOCK[0] ? 0.7 : 1 + Math.min(0.5, (t - KNOCK[0]) / KNOCK[1] * 0.45);
function hopDoorPose(t) {
  const wD = travel(t, WALKIN[0], WALKIN[1], WALKIN[2] * HWALK * HS, 0.3, 0.3);
  return {
    t, scarf: 1, smile: 0.7, pinkNose: 1,
    hop: HOP_D / 2 + dhD(t) / HSP, hopAmt: gaitAmt(t, DH.hop[0], DH.hop[1], 0.3),
    walk: 0.05 + (wD - backD(t)) / (HWALK * HS), walkAmt: gaitAmt(t, WALKIN[0], WALKIN[1]) + gaitAmt(t, BACK[0], BACK[1], 0.35),
    shiver: 0.4 * (1 - sm(t, 205.5, 208)) + 0.15,
    lookUp: 0.35 * bump(t, 196.9, 197.4, 197.9, 198.4), lean: -0.08 * bump(t, 196.9, 197.4, 197.9, 198.4) + 0.2 * hold(t, 219.6, 228.6, 0.6),
    knock: (0.8 * sm(t, 198.2, 199.0) + 0.2 * sm(t, 200.8, 201.12)) * (1 - sm(t, 202.25, 202.6)), knockRate: knockQ(t) / Math.max(t, 1),
    sheepish: 0.35 * hold(t, 199.6, 201.3, 0.3) + 0.5 * hold(t, 214.0, 216.2, 0.3) + hold(t, 219.6, 228.7, 0.5),
    surprise: hold(t, 203.6, 205.0, 0.25),
    bliss: hold(t, 206.0, 210.9, 0.5), happy: 0.4 * hold(t, 211.8, 213.8, 0.3) + hold(t, 231.2, 234.2, 0.4),
    look: 0.9 * hold(t, 214.3, 215.9, 0.25),
    lookDown: 0.5 * hold(t, 214.3, 215.9, 0.25) + 0.55 * hold(t, 219.6, 228.7, 0.6),
    sing: 0.35 * hold(t, 222.7, 223.7, 0.25), nod: phase(t, 227.9, 0.8),
    delighted: hold(t, 232.9, 234.4, 0.3), mouth: hopTalk(t),
  };
}
const hopDoor = { pose: hopDoorPose, root: (t) => { const x = DH_X0 - dhD(t) + backD(t) - travel(t, WALKIN[0], WALKIN[1], WALKIN[2] * HWALK * HS, 0.3, 0.3);
  return { x, y: t < 196 ? lerp(ROOTS.groundAt(x), KN.y, sm(x, KX + 200, KX)) : KN.y, s: HS, face: 1 }; } };
// each knock lands: a soft ring off the panel and a little snow shaken down off the top of the door
function knockHits(g, t) {
  const P = KNOCK_HAND;
  for (const h of HITS) {
    const u = (t - h) / 0.55; if (u <= 0 || u >= 1) continue;
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const v = u - i * 0.18; if (v <= 0) continue;
      const r = 8 + 34 * ease(v), a = 0.6 * Math.sin(Math.PI * Math.min(1, v));
      g.strokeStyle = `rgba(74,50,38,${a})`; g.lineWidth = 2.4 - 1.2 * v; g.beginPath(); g.arc(P.x - 4, P.y, r, -0.8, 0.8); g.stroke();
      g.beginPath(); g.arc(P.x - 4, P.y, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); }
    g.restore();
    const top = ROOTS.door.y - ROOTS.door.ry * 0.97;
    for (let k = 0; k < 5; k++) { const ph = clamp(u * 1.3 - k * 0.05), x = ROOTS.door.x - 50 + k * 26 + 6 * Math.sin(k * 3 + ph * 4), y = top + 4 + ph * ph * 140;
      flake(g, x, y, 2.2 + (k % 2), 0.8 * Math.sin(Math.PI * ph), ph * 2); }
  }
}
const DA = { out: [229.3, 230.9, 3] };
const daD = (t) => travel(t, DA.out[0], DA.out[1], DA.out[2] * ASP, 0.3, 0.3);
const antDoor = {
  pose: (t) => ({
    t, smile: 0.8, lookUp: 0.9, open: hold(t, 203.4, 205.2, 0.4), kind: 0.6 * hold(t, 205.5, 211.6, 0.5) + 0.8 * hold(t, 219.6, 231.0, 0.5),
    surprise: hold(t, 211.8, 212.8, 0.2), happy: hold(t, 212.8, 214.0, 0.3) + hold(t, 232.9, 234.2, 0.3),
    point: hold(t, 214.0, 215.9, 0.3), giggle: 0.6 * hold(t, 214.6, 216.2, 0.3), welcome: hold(t, 216.6, 218.9, 0.3) + hold(t, 231.1, 232.6, 0.3),
    worry: 0.2 * hold(t, 224.2, 228.6, 0.4), nod: phase(t, 229.3, 0.8), hop: phase(t, 233.1, 0.5),
    walk: 0.05 + daD(t) / ASP, walkAmt: gaitAmt(t, DA.out[0], DA.out[1]), mouth: antTalk(t),
  }),
  root: (t) => { const x = DW.x + daD(t); return { x, y: lerp(DW.y, ROOTS.groundAt(x), sm(x, DW.x, DW.x + 60)), s: AS, face: -1 }; },
};
const drawDoor = (cams) => (g, t) => {
  S.paperBg(g);
  const door = sm(t, DOOR[0], DOOR[1]), puff = bump(t, 205.1, 206.2, 208.0, 210.4);
  drawRoots(g, t, cams(t), 'snow', { door, puff,
    actors: (h) => drawCast(h, [item(R.hop, hopDoor, t, 191, true), item(R.ant, antDoor, t, 202, t > 204.3, { alpha: sm(t, 204.4, 205.1) })]),
    after: (h) => knockHits(h, t) });
};
const TWO_DOOR = (z = 2.2) => V(690, 806, z, 800);
const HIM_DOOR = (z = 2.2) => view(770, 650, z);
const camDoor = (t) => camPath(t, V(1200, 830, 1.4, 790), [
  [192.6, 195.8, V(760, 808, 1.55, 790)],                  // ...to a little round door under the old oak tree
  [196.8, 202.6, V(700, 810, 2.0, 790)],                   // a deep breath... knock, knock, knock!
  [203.3, 205.4, V(700, 806, 1.7, 790)],                   // the door swung open, and out puffed warm air
  [207.6, 211.4, V(680, 806, 1.85, 795)],                  // that smelled of toasted seeds and honey
  { cut: 211.7, v: TWO_DOOR(2.2) },                        // Why, Grasshopper!
  { cut: 214.0, v: HIM_DOOR(2.15) }, [214.1, 216.3, HIM_DOOR(2.3)],   // your nose is as pink as a berry!
  { cut: 216.5, v: TWO_DOOR(2.15) },                       // Come in, out of the cold!
  { cut: 219.5, v: HIM_DOOR(2.05) }, [219.6, 228.9, HIM_DOOR(2.35)],  // Oh Ant, you were right... I'm sorry
  { cut: 229.05, v: TWO_DOOR(2.2) }, [233.0, 236.6, V(700, 806, 1.75, 790)],
]);

// ================================================================ THE SNUG HOME (s7) 235.8 .. 298.7
const HB = HOME.blanket, HA = HOME.ant;
const RING = { x: 900, y: 862, rx: 150, ry: 28, w: 0.55, t0: 275.6 };
const SEAT = [[930, 870], [1000, 862], [1070, 874], [1140, 866]];   // the siblings watching, sitting in a row
const STANDUP = [270.9, 271.9];
// the props in the room: the soup bowl waits by the hearth (she fetches it, hands it to him, he sets it down when he
// gets up), his fiddle lies by his cushion until he picks it up to play
const BOWL_FLOOR = { x: 508, y: 850 }, BOWL_DOWN = { x: 712, y: 862 }, FID_FLOOR = { x: 752, y: 852, ang: 0.08 };
const AW = 50 * 0.5, HW = 56 * 0.85;                      // the bowl's width in her hands / in his
const BW = { lift: [249.6, 249.95], hand: [250.6, 250.93], down: [270.0, 270.45] }, FID_UP = [271.95, 272.45];
const KF = {};                                           // keyframes from the rigs (setup)
function homeProps(t) {
  const out = [];
  if (t < BW.lift[1]) { const u = ease((t - BW.lift[0]) / (BW.lift[1] - BW.lift[0])), p = t < BW.lift[0] ? BOWL_FLOOR : arcLerp(BOWL_FLOOR, KF.bHer, u, 10);
    out.push(propItem(t < BW.lift[0] ? BOWL_FLOOR.y : 1e4, (g) => bowlProp(g, p, AW))); }
  else if (t > BW.hand[0] && t < BW.hand[1]) { const u = ease((t - BW.hand[0]) / (BW.hand[1] - BW.hand[0]));
    out.push(propItem(1e4, (g) => bowlProp(g, arcLerp(KF.bHer2, KF.bHim, u, 8), lerp(AW, HW, u)))); }
  else if (t > BW.down[0]) { const u = ease((t - BW.down[0]) / (BW.down[1] - BW.down[0])), p = t < BW.down[1] ? arcLerp(KF.bHim2, BOWL_DOWN, u, 0) : BOWL_DOWN;
    out.push(propItem(t < BW.down[1] ? 1e4 : BOWL_DOWN.y, (g) => bowlProp(g, p, HW))); }
  if (t < FID_UP[1]) { const u = ease((t - FID_UP[0]) / (FID_UP[1] - FID_UP[0])), p = t < FID_UP[0] ? FID_FLOOR : arcLerp(FID_FLOOR, KF.fUp, u, 20);
    out.push(propItem(t < FID_UP[0] ? FID_FLOOR.y : 1e4, (g) => fiddleProp(g, p))); }
  return out;
}
function hopHomePose(t) {
  const play = sm(t, 272.5, 273.0), fid = sm(t, 272.35, 272.55);
  return {
    t, scarf: 1, sit: 1 - sm(t, STANDUP[0], STANDUP[1]), pinkNose: 1 - 0.75 * sm(t, 238, 252), smile: 0.8,
    delighted: 0.7 * hold(t, 236.2, 239.0, 0.5) + hold(t, 257.6, 261.6, 0.4) + 0.8 * hold(t, 269.8, 271.8, 0.3) + 0.6 * hold(t, 272.6, 282.0, 0.5),
    headTurn: 0.3 * Math.sin((t - 236) * 1.1) * hold(t, 236.2, 239.0, 0.5),
    turn: 0.55 * hold(t, 242.2, 246.6, 0.5), wave: hold(t, 243.2, 245.8, 0.3), sheepish: 0.5 * hold(t, 242.4, 246.4, 0.4),
    blanket: sm(t, 247.7, 249.5) * (1 - sm(t, 270.2, 270.9)),
    bowl: sm(t, 250.6, 251.0) * (1 - sm(t, 269.95, 270.05)), slurp: bump(t, 252.7, 253.1, 254.3, 254.8) * (0.85 + 0.15 * Math.sin(t * 9)),
    moustache: sm(t, 254.6, 254.95), happy: hold(t, 255.0, 257.0, 0.3) + 0.6 * hold(t, 263.0, 266.4, 0.4), nod: phase(t, 263.2, 0.8) || phase(t, 265.6, 0.8),
    lookDown: 0.35 * hold(t, 247.3, 251.4, 0.4) + 0.3 * hold(t, 267.2, 269.6, 0.4),
    hold: fid, fiddle: fid, play, playBliss: 0.8, dance: (t - 270) * 1.2, danceAmt: hold(t, 273.0, 281.6, 0.5),
    mouth: hopTalk(t),
  };
}
const hopHome = { pose: hopHomePose, root: () => ({ x: HB.x, y: HB.y, s: HS, face: 1 }) };
// the dancers: the ant and four siblings on a ring round the rug; they twirl, then tumble into the giggling heap
const ringAt = (th, k = 1) => ({ x: RING.x + RING.rx * k * Math.cos(th), y: RING.y + RING.ry * k * Math.sin(th) });
const ringTh = (th0, t) => th0 + RING.w * Math.max(0, t - RING.t0) * sm(t, RING.t0 - 0.3, RING.t0 + 0.6) - 0.35 * RING.w * Math.max(0, t - 279.4) * sm(t, 279.4, 280.4);
const ringK = (t) => 1 - 0.68 * sm(t, 278.9, 280.4);
const heapPose = (t, t0) => ({ tumble: once(t, t0, 1.05), heap: t > t0 + 1.05 ? 1 - sm(t, 286.2, 287.4) : 0, laugh: sm(t, t0 + 0.9, t0 + 1.2) * (1 - sm(t, 287.0, 288.5)) });
const AH = { walk: [246.3, 247.5, 3], toRing: [272.7, 275.4, 7] };
const ahD1 = (t) => travel(t, AH.walk[0], AH.walk[1], AH.walk[2] * ASP, 0.3, 0.3);
const AH_X1 = HA.x + AH.walk[2] * ASP;                   // beside him (tucking him in)
const RING_A = Math.PI;                                  // she joins the ring at its left end
let AH_RING0 = null;
function antHomePose(t) {
  const d2 = travel(t, AH.toRing[0], AH.toRing[1], 1, 0.3, 0.3), th = ringTh(RING_A, t), dance = sm(t, 275.2, 275.8) * (1 - sm(t, 279.4, 279.9));
  return {
    t, smile: 0.85, lookUp: 0.6 * (1 - dance), kind: 0.7 * hold(t, 236.0, 246.0, 0.5) + 0.6 * hold(t, 257.6, 266.6, 0.5),
    walk: 0.05 + (ahD1(t) + d2 * AH.toRing[2] * ASP) / ASP, walkAmt: gaitAmt(t, AH.walk[0], AH.walk[1]) + gaitAmt(t, AH.toRing[0], AH.toRing[1]),
    reach: hold(t, 247.4, 249.2, 0.3) + hold(t, 249.45, 249.95, 0.15) + hold(t, 250.3, 251.2, 0.3), reachY: 0.2 - 1.2 * hold(t, 249.45, 249.95, 0.15),
    lean: 0.3 * hold(t, 249.45, 249.95, 0.2), turn: hold(t, 249.1, 250.0, 0.3) + (0.5 - 0.5 * Math.sin(th)) * dance,
    bowl: sm(t, 249.9, 250.0) * (1 - sm(t, 250.55, 250.65)), giggle: hold(t, 255.2, 257.0, 0.3), happy: hold(t, 265.4, 266.8, 0.3) + hold(t, 269.7, 271.6, 0.3), hop: phase(t, 265.6, 0.5),
    shy: hold(t, 267.2, 269.6, 0.4),
    dance: (t - 270) * 2.0, danceAmt: dance, spin: ease((t - 277.2) / 2.0), spinAmt: hold(t, 277.2, 279.2, 0.2),
    ...heapPose(t, 279.55), sit: sm(t, 286.2, 287.4),
    mouth: antTalk(t),
  };
}
function antHomeRoot(t) {
  if (t < AH.toRing[0]) { const x = HA.x + ahD1(t); return { x, y: HA.y, s: AS, face: -1 }; }
  const R0 = AH_RING0, k = travel(t, AH.toRing[0], AH.toRing[1], 1, 0.3, 0.3), p = ringAt(ringTh(RING_A, t), ringK(t));
  if (t < RING.t0) return { x: lerp(AH_X1, R0.x, k), y: lerp(HA.y, R0.y, k) - 30 * Math.sin(Math.PI * k), s: AS, face: -1 };   // round behind him
  return { x: p.x, y: p.y, s: AS, face: -1 };
}
const antHome = { pose: antHomePose, root: antHomeRoot };
// siblings: peep round the doorways (until 247), then sit watching by the rug, then dance
const SIB_TH = [-1.885, -0.628, 0.628, 1.885];
const PEEP = (i) => { const d = HOME.doorways[i >> 1], a = (i & 1) === 0, t0 = 240.5 + 0.5 * (i >> 1) + (a ? 0 : 0.8);
  return { from: a ? d.x - d.rx - 40 : d.x + d.rx + 40, to: a ? d.x - d.rx * 0.45 : d.x + d.rx * 0.35, y: d.y + d.ry * 0.94, t0 }; };
function sibPose(i) {
  const t1 = 279.55 + 0.18 * (i + 1);
  return (t) => {
    const th = ringTh(SIB_TH[i], t), dance = sm(t, 272.7, 273.4) * (1 - sm(t, t1 - 0.1, t1 + 0.3)), pp = PEEP(i);
    return {
      t, smile: 0.85, surprise: hold(t, pp.t0 + 1.0, 244.2, 0.3), giggle: 0.6 * hold(t, 244.4, 246.8, 0.3) + hold(t, 255.2, 257.4, 0.4),
      lean: 0.18 * hold(t, pp.t0 + 0.5, 246.8, 0.5), lookUp: 0.3 * (t < 247) + 0.45 * (t >= 247) * (1 - dance), shy: 0.5 * hold(t, 244.6, 246.8, 0.4),
      wave: (i === 1) * hold(t, 245.0, 246.6, 0.3), happy: 0.6 * hold(t, 257.6, 270, 0.6) + hold(t, 270, 272.6, 0.4),
      sit: t >= 247 ? 1 - sm(t, 272.6, 273.2) + sm(t, 286.4 + 0.2 * i, 287.6 + 0.2 * i) : 0,
      turn: (0.5 - 0.5 * Math.sin(th)) * dance * sm(t, RING.t0 - 0.3, RING.t0 + 0.5),
      dance: (t - 270) * (2.0 + 0.2 * i), danceAmt: dance,
      spin: ease((t - 277.3 - 0.15 * i) / (t1 - 0.3 - 277.3 - 0.15 * i)), spinAmt: hold(t, 277.3 + 0.15 * i, t1 - 0.3, 0.2),
      ...heapPose(t, t1),
    };
  };
}
function sibRoot(i) {
  return (t) => {
    if (t < 247) { const pp = PEEP(i); return { x: lerp(pp.from, pp.to, sm(t, pp.t0, pp.t0 + 1.1)), y: pp.y, s: AS, face: 1 }; }
    const p = ringAt(ringTh(SIB_TH[i], t), ringK(t)), k = sm(t, 272.8 + 0.2 * i, 275.4);
    return { x: lerp(SEAT[i][0], p.x, k), y: lerp(SEAT[i][1], p.y, k), s: AS, face: 1 };
  };
}
let SIBS_HOME = [];
const drawHomeShot = (cams) => (g, t) => {
  S.paperBg(g);
  drawHome(g, t, cams(t), 'hearth', {
    peep: (h) => { if (t < 247) SIBS_HOME.forEach((A, i) => drawRig(h, R.sibs[i], A, t, 238, false)); },
    actors: (h) => drawCast(h, [item(R.hop, hopHome, t, 234, true, { shadow: false }), item(R.ant, antHome, t, 234),
      ...SIBS_HOME.map((A, i) => item(R.sibs[i], A, t, 246, t >= 247)), ...homeProps(t)]),
  });
};
const camHome = (t) => camPath(t, view(960, 540, 1.0), [
  [236.0, 239.0, view(900, 560, 1.07)],                    // inside, the ant's home was snug and golden
  { cut: 238.95, v: view(1530, 650, 1.95) }, [239.1, 244.3, view(1520, 660, 2.1)],   // ...peeped round the doorways
  { cut: 244.35, v: V(600, 846, 2.0, 790) },               // at the big green visitor!
  { cut: 247.05, v: V(585, 850, 2.0, 795) },               // she tucked him in a thistledown blanket, a bowl of soup...
  [252.5, 256.6, V(625, 848, 2.3, 795)],                   // ...he slurped it all up: a little soup moustache!
  { cut: 257.4, v: V(660, 846, 2.35, 815) }, [257.6, 266.8, V(650, 846, 2.45, 815)],   // the most delicious soup...
  { cut: 267.1, v: V(545, 852, 2.2, 800) },                // and maybe, in the evenings, you could play us a song?
  { cut: 272.45, v: V(760, 866, 1.45, 800) },              // so the grasshopper played the merriest tune
  [275.5, 279.4, V(850, 866, 1.65, 800)],                  // ...danced round and round...
  [279.6, 282.4, V(890, 866, 2.05, 800)],                  // ...until they tumbled in a giggling heap!
  [283.0, 289.8, V(760, 862, 1.4, 795)],                   // and do you know?
  [290.2, 298.6, V(600, 860, 1.32, 795)],                  // ...and sharing makes everything better
]);

// ================================================================ GOODNIGHT (s8) and the night tail
const SL_H = HOME.sleepers;
const SLEEP_SIB = [SL_H[2], SL_H[3], SL_H[4], { who: 'sib', x: 640, y: 884, s: HOME.antS }];
const NFID = { x: 872, y: 866, ang: -0.12 }, NF = [313.2, 313.75];   // he lays the fiddle down beside his cushion
const hopNight = { pose: (t) => { const c = sm(t, 313.6, 315.4);
  return { t, sit: 1 - c, curl: c, sleepy: 0.7 * (1 - sm(t, 314.6, 316)), sleep: sm(t, 314.8, 316.4), smile: 0.95, hold: 1 - sm(t, NF[0] - 0.05, NF[0] + 0.05),
    fiddle: 1 - sm(t, 312.4, 313.2), play: 1 - sm(t, 312.0, 312.8), playBliss: 1, playRate: 0.7 }; },
  root: () => ({ x: SL_H[0].x, y: SL_H[0].y, s: SL_H[0].s, face: 1 }) };
const antNight = { pose: (t) => ({ t, sit: 1 - sm(t, 313.3, 314.9), curl: sm(t, 313.3, 314.9), sleepy: 0.6 * (1 - sm(t, 314.0, 315.5)), sleep: sm(t, 314.0, 315.6), smile: 0.95, lookUp: 0.3 * (1 - sm(t, 312.8, 313.6)) }),
  root: () => ({ x: SL_H[1].x, y: SL_H[1].y, s: SL_H[1].s, face: -1 }) };
const sibNight = (i) => ({ pose: (t) => { const a = 315.4 + 0.45 * i; return { t, sit: 1 - sm(t, a, a + 1.4), curl: sm(t, a, a + 1.4), sleepy: 0.6 * (1 - sm(t, a + 0.6, a + 2)), sleep: sm(t, a + 0.7, a + 2.1), smile: 0.95 }; },
  root: () => ({ x: SLEEP_SIB[i].x, y: SLEEP_SIB[i].y, s: SLEEP_SIB[i].s, face: i % 2 ? 1 : -1 }) });
let SIBS_NIGHT = [];
const roomNight = (cams) => (g, t) => {
  S.paperBg(g);
  drawHome(g, t, cams(t), 'night', {
    actors: (h) => drawCast(h, [item(R.hop, hopNight, t, 306, true, { shadow: false }), item(R.ant, antNight, t, 306, true, { shadow: false }),
      ...SIBS_NIGHT.map((A, i) => item(R.sibs[i], A, t, 306, true, { shadow: false })),
      t > NF[0] ? propItem(t < NF[1] ? 1e4 : NFID.y, (g) => fiddleProp(g, t < NF[1] ? arcLerp(KF.fNight, NFID, ease((t - NF[0]) / (NF[1] - NF[0])), 14) : NFID)) : null]),
    after: (h) => { if (t > 317) { const m = R.hop.mouthAt(hopNight.pose, t, oOf(hopNight, t, 306)); zzz(h, t, m.x + 6, m.y - 50, 317.5, 1e9); } },
  });
};
const outsideNight = (cams) => (g, t) => { S.paperBg(g); drawRoots(g, t, cams(t), 'night', {}); };
const NR = (z, dx = 0) => V(700 + dx, 872, z, 790);       // the sleepers, the ground clear of the band

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n26'), END = S.TL.duration;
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
    R.hop = makeHopper3(2, 21); R.ant = makeAnt3(2, 11); R.sibs = [1, 2, 3, 4, 5, 6].map((sd) => makeAnt3(2, 30 + sd, { sibling: true }));
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false); ABUF = canvas(W, H, false);
    HG.y = MEADOW.groundAt(HG.x);
    P_J0 = perchRoot(J0);
    TRAIL = arcTable((u) => ROOTS.trailAt(u));
    TRAIL_ANTS = Array.from({ length: RT.n }, (_, i) => trailAnt(i));
    { const pts = arcTable((u) => MEADOW.slopeAt(u), U0, 1), e = MEADOW.slopeAt(1);
      SLED = arcTable((u) => (u < 0.9 ? { ...pts.at(u / 0.9 * pts.len) } : { x: lerp(e.x, SL.end, (u - 0.9) / 0.1), y: MEADOW.groundAt(lerp(e.x, SL.end, (u - 0.9) / 0.1)), a: 0 }), 0, 1, 500); }
    AH_RING0 = ringAt(RING_A, 1);
    SIBS_HOME = SIB_TH.map((_, i) => ({ pose: sibPose(i), root: sibRoot(i) }));
    SIBS_NIGHT = SLEEP_SIB.map((_, i) => sibNight(i));
    // the free props' keyframes, taken from the rigs
    { const S0 = R.ant.seedAt(withSeed, SEED_DOWN[0], oOf(antMeadow, SEED_DOWN[0], 36)), S1 = R.ant.seedAt(withSeed, SEED_UP[1], oOf(antMeadow, SEED_UP[1], 36));
      SEED_R = S0.r; SEED_HI = S0; SEED_HI2 = S1; const gx = AM.stop - 100; SEED_GND = { x: gx, y: MEADOW.groundAt(gx) - SEED_R * 0.6 }; }
    const mid = (H) => ({ x: (H[0].x + H[1].x) / 2, y: (H[0].y + H[1].y) / 2 });
    KF.bHer = mid(R.ant.handsAt(antHome.pose, BW.lift[1], oOf(antHome, BW.lift[1], 234)));
    KF.bHer2 = mid(R.ant.handsAt(antHome.pose, BW.hand[0], oOf(antHome, BW.hand[0], 234)));
    KF.bHim = mid(R.hop.handsAt(hopHome.pose, BW.hand[1], oOf(hopHome, BW.hand[1], 234)));
    KF.bHim2 = mid(R.hop.handsAt(hopHome.pose, BW.down[0], oOf(hopHome, BW.down[0], 234)));
    KF.fUp = R.hop.fiddleAt(hopHome.pose, 272.6, oOf(hopHome, 272.6, 234)) || { x: 640, y: 640, ang: 0 };
    KF.fNight = R.hop.fiddleAt(hopNight.pose, NF[0] - 0.1, oOf(hopNight, NF[0] - 0.1, 306)) || { x: 760, y: 800, ang: 0 };
    // the knock: his knuckles (near hand, resting at the door between taps) land on the door's face
    { const H = R.hop.handsAt(hopDoorPose, HITS[2] + 0.05, { x: 0, y: 0, scale: HS, face: 1, since: 191 }); KX = DOORFACE - H[1].x; DH_X0 = KX + DH.hop[2] * HSP;
      KNOCK_HAND = { x: DOORFACE, y: KN.y + H[1].y }; }
    console.warn('[story] spots', JSON.stringify({ PJ0: [P_J0.x | 0, P_J0.y | 0], HG: [HG.x, HG.y | 0], AM_X0: AM_X0 | 0, trail: TRAIL.len | 0, sled: SLED.len | 0, KX: KX | 0, KH: [KNOCK_HAND.x | 0, KNOCK_HAND.y | 0], back: (KX + BACK[2] * HWALK * HS) | 0, door: [ROOTS.door.x - ROOTS.door.rx, ROOTS.door.x + ROOTS.door.rx], seed: SEED_GND, KF, AU_X0: AU_X0 | 0 }));
    const drawMeadowA = meadowSummerShot((t) => (t < 40.8 ? camMeadowA(t) : TRACK_A(t)));
    const drawMeadowB = meadowSummerShot(camMeadowB);
    const night = (v0, moves) => (t) => camPath(t, v0, moves);
    SHOTS = [
      [0, drawTitle],
      [6.6, drawMeadowA, 1.8],
      [55.95, drawMeadowB, 0],
      [96.1, drawTrail(camTrail), 1.6],
      [110.3, drawTrail(camFiddle), 1.2],
      [115.6, drawCup(camCup), 1.4],
      [121.8, drawAutumn(camAutumnA), 1.8],
      [159.7, drawSnow(camSnow), 2.0],
      [192.4, drawDoor(camDoor), 0],
      [235.8, drawHomeShot(camHome), 2.0],
      [298.6, outsideNight(night(view(960, 560, 1.0), [[298.8, 301.8, view(990, 570, 1.04)], [301.9, 307.4, view(1150, 400, 1.24)]])), 2.4],
      [308.4, roomNight(night(view(820, 600, 1.08), [[308.6, 313.2, NR(1.3, 60)], [313.3, 318.2, NR(1.38, -60)], [318.3, 322.6, NR(1.45, 0)]])), 2.0],
      [322.7, roomNight(night(view(360, 690, 1.5), [[322.8, 325.6, view(380, 680, 1.65)]])), 1.4],
      [325.0, outsideNight(night(view(1000, 520, 1.06), [[325.1, 328.6, view(1060, 500, 1.12)]])), 1.6],
      [327.6, roomNight(night(NR(1.4, 40), [[327.7, 340.0, NR(1.7, 20)], [340.0, 372.0, NR(1.5, -80)]])), 1.8],
      [368, outsideNight(night(view(960, 540, 1.04), [[368, 410, view(1120, 440, 1.16)]])), 6.0],
      [406, roomNight(night(view(820, 620, 1.12), [[406, 448, NR(1.55, -20)]])), 6.0],
      [444, outsideNight(night(view(1100, 460, 1.14), [[444, 482, view(940, 560, 1.03)]])), 6.0],
      [476, roomNight(night(NR(1.5, 40), [[476, 512, view(800, 600, 1.12)]])), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
