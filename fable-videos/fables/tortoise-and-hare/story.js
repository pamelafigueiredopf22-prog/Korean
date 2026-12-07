// The Tortoise and the Hare: shots, camera, timing and acting (hare3 + tortoise3 on the painted sets of scene.js).
//
// Same architecture as fables/fox-and-crow/story.js. The cast are rigs drawn with drawAt (follow-through) from a pose
// FUNCTION of time, so every number eases and nothing pops. Each place is one continuous performance (the meadow in
// the morning, the race green, the nap tree, the path, the goodnight nooks); the shots are cameras on it, eased, cut or
// dissolved. Every gait is distance-driven: the root moves by exactly gait phase x stride x scale (hop / run / walk
// start at their rest phase and stop after whole cycles), so feet never slide; on the travelling path the world
// scrolls under the runner at exactly his speed. Mouths follow the voice envelopes (hare h*, tortoise t*).
// In the two-shots the tortoise is drawn ~1.3x the set's spot scale so his acting reads next to the taller hare.
// Phrase onsets (WORD) were measured from the voice envelopes (build/tortoise-and-hare/timeline.json, 24 Hz).
import { W, H, canvas, clamp, lerp, span, pool, ease } from '../../engine/watercolor.js';
import { INK, cam, zzz, makeStage } from '../../engine/stage.js';
import { makeHare3, STRIDE as HOP, RUN_STRIDE as RUN, WALK_STRIDE as HWALK } from '../../engine/characters/hare3.js';
import { makeTortoise3, WALK_STRIDE as TWALK } from '../../engine/characters/tortoise3.js';
import { view, MEADOW, drawMeadow, ladybird, clover, RACE, drawRace, drawCritter, PATH_PAN, pathParallax, drawPath, TREE, drawTree,
  NOOK, drawNook, BURROW, drawBurrow } from './scene.js';

let S;
const R = {};
const TAU = Math.PI * 2;
const say = (id, t) => S.talking(id, t);
const hareTalk = (t) => Math.max(say('h01', t), say('h02', t), say('h03', t), say('h04', t), say('h05', t), say('h06', t), say('h07', t), say('h08', t));
const tortTalk = (t) => Math.max(say('t01', t), say('t02', t), say('t05', t), say('t06', t), say('t07', t));

// ---------------------------------------------------------------- timing helpers
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const sm = (t, a, b) => s5((t - a) / (b - a));
const bump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));
const hold = (t, a, b, r = 0.4) => bump(t, a - r, a, b, b + r);
const phase = (t, a, len) => { const u = (t - a) / len; return u > 0 && u < 1 ? u : 0; };
const mixv = (a, b, k) => { const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); return { z, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
function camPath(t, v0, moves) {
  let c = v0;
  for (const m of moves) { if (m.cut !== undefined) { if (t >= m.cut) c = m.v; continue; } c = mixv(c, m[2], sm(t, m[0], m[1])); }
  return c;
}
// a camera on (cx, ground gy) at zoom z, with that ground at screen y sy (so the cast stand clear of the caption band)
const V = (cx, gy, z, sy = 800) => view(cx, gy - (sy - 540) / z, z);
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
// a gait's weight for a move over [t0, t1]: in quickly, out over the steps home after the distance stops
const gaitAmt = (t, t0, t1, out = 0.5) => bump(t, t0 - 0.12, t0 + 0.12, t1, t1 + out);

// phrase onsets measured from the voice envelope (speech runs between pauses, and syllable peaks)
const WORD = {
  morning: 8.5, dew: 10.37, daisies: 12.62,
  hare: 16.12, fast: 18.33, floppy: 20.07, feet: 21.6, boing1: 23.15, boing2: 23.65, boing3: 24.19, across: 24.73,
  whee: 27.07, look: 27.98, logs: 28.89, carrots: 31.38,
  tortoise: 32.78, hill: 37.03, notfast: 39.49, stop: 41.28, ladybirds: 42.7,
  gm: 45.82, spots: 47.48, slow: 49.43, onefoot: 51.0, other: 51.47,
  bounding: 54.41, fluff: 57.32,
  gmT: 60.68, going: 62.88, speed: 64.88, tuesday: 66.05,
  wellHare: 68.99, nice: 69.78, beat: 72.16,
  ears: 76.19, shot: 77.0, laughed: 78.68, fell: 80.72,
  you: 83.58, funniest: 84.29, allright: 88.4, race: 89.44,
  word: 91.19, lined: 93.77, mice: 98.0, ribbon: 98.79, finish: 101.7,
  bird: 104.07, sang: 106.28, ready: 107.52, steady: 108.19, go: 109.43,
  whoosh: 110.86, offwent: 111.2, ears2: 112.4, feet2: 114.19, speck: 115.68, faraway: 119.84,
  andT: 123.13, step1: 124.71, step2: 126.71, cheered: 128.5,
  ha: 133.09, start: 133.71, hop: 135.55, win: 137.63,
  sun: 139.2, bees: 141.12, tree: 143.28, dandelion: 146.41, pillow: 148.12,
  nap: 150.62, till: 153.57,
  rested: 156.1, snoring: 159.6, whistling: 162.22,
  meanwhile: 166.08, buttercups: 168.75, bridge: 169.91, sbs: 171.86,
  there: 175.24, saw: 177.9, flopped: 180.73,
  sleepWell: 184.88, keepGoing: 186.7, slow2: 188.36,
  suddenly: 193.07, bee: 193.82, nose: 196.14,
  wha: 199.57, sunMoved: 200.44, low: 202.23, where: 204.65,
  ohno: 206.85, legs: 209.18, come: 210.75,
  zoomed: 212.37, faster: 213.7, springy: 215.02,
  oneMore: 218.29, gently: 221.46, through: 224.46, daisies2: 227.46,
  hooray: 229.51, clapped: 230.64, ducks: 233.3, quack1: 234.26, quack2: 234.76, quack3: 235.22,
  moment: 237.38, tumbling: 238.46, heap: 240.99,
  wellRun: 244.43, veryFast: 245.67, didnt: 247.53,
  lay: 249.93, laugh: 252.21, floppyLaugh: 254.45,
  napped: 258.76, lost: 259.93, hill2: 261.46, tortoiseH: 265.28, friend: 266.86,
  like: 268.73, nextTime: 270.64,
  doyou: 273.44, funn: 274.9, slowSteady: 276.93, carry: 279.84, finishLine: 281.79,
  evening: 284.46, pink: 286.91, tucked: 289.57, snug: 292.73,
  hedge: 296.29, curled: 297.33, folded: 300.11, smiled: 302.68,
  stars: 306.82, quiet: 309.41, close: 311.66, goodnight: 316.07,
};

// ---------------------------------------------------------------- drawing the cast
// face +1: as drawn (facing LEFT), -1: mirrored (facing RIGHT). A = { pose(t), root(t) -> {x, y, s, face} }
function drawHare(g, A, t, since, shadow = true) {
  const { x, y, s, face } = A.root(t);
  g.save(); g.translate(x, y); g.scale(face * s, s);
  if (shadow) R.hare.shadow(g, A.pose(t));
  R.hare.drawAt(g, A.pose, t, { since });
  g.restore();
}
function drawTort(g, A, t, since, shadow = true) {
  const { x, y, s, face } = A.root(t);
  g.save(); g.translate(x, y); g.scale(face * s, s);
  if (shadow) R.tort.shadow(g, A.pose(t));
  R.tort.drawAt(g, A.pose, t, { since });
  g.restore();
}
const oOf = (A, t, since) => { const r = A.root(t); return { x: r.x, y: r.y, scale: r.s, face: r.face, since }; };
// the cast drawn back to front (by their feet)
function drawCast(g, t, list) {
  list.filter((a) => a && a.on).sort((a, b) => a.y - b.y).forEach((a) => a.draw(g));
}
const hareItem = (A, t, since, on = true, shadow = true) => ({ on, y: on ? A.root(t).y : 0, draw: (g) => drawHare(g, A, t, since, shadow) });
const tortItem = (A, t, since, on = true) => ({ on, y: on ? A.root(t).y : 0, draw: (g) => drawTort(g, A, t, since) });
// draw into a buffer, then tint everything drawn there (the colour of the light the actors stand in)
let ABUF;
function tinted(g, col, a, fn) {
  if (a <= 0.01) { fn(g); return; }
  const b = ABUF.getContext('2d');
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H);
  b.setTransform(g.getTransform()); fn(b);
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = a; b.fillStyle = col; b.fillRect(0, 0, W, H);
  b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ABUF, 0, 0); g.restore();
}
const LIGHT = { morning: null, noon: null, late: ['#ffb070', 0.08], sunset: ['#e08070', 0.1] };
const lit = (g, mood, fn) => { const L = LIGHT[mood]; if (L) tinted(g, L[0], L[1], fn); else fn(g); };

// ---------------------------------------------------------------- little effects
// soft dust puffs left behind along a runner's track (posAt(t) -> {x, y} or null)
function dust(g, t, posAt, t0, t1, s = 1, col = '#c8b08a') {
  for (let k = 1; k <= 9; k++) {
    const tk = t - k * 0.08; if (tk < t0 || tk > t1) continue;
    const p = posAt(tk); if (!p) continue;
    const a = 0.26 * (1 - k / 10);
    pool(g, p.x + 6 * k * s, p.y - (8 + 3 * k) * s, (16 + 6 * k) * s, (8 + 3 * k) * s, col, a);
  }
}
// speed lines trailing a runner (dir +1: he runs LEFT, the lines trail to his right)
function speedLines(g, t, x, y, s, k, dir = 1) {
  if (k <= 0.01) return;
  g.save(); g.lineCap = 'round'; g.strokeStyle = INK;
  for (let i = 0; i < 6; i++) {
    const ph = (t * 2.6 + i * 0.37) % 1, yy = y - (40 + i * 34) * s, len = (90 + 50 * ((i * 7) % 3)) * s, xx = x + dir * (120 * s + ph * 260 * s);
    g.globalAlpha = 0.32 * k * Math.sin(Math.PI * ph); g.lineWidth = 2.4 * s;
    g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + dir * len, yy + 2 * s); g.stroke();
  }
  g.restore();
}
// soft rings out of a mouth or bill (a call: the quack, the robin's "go!")
function rings(g, t, x, y, onsets, s = 1, dir = 1) {
  g.save(); g.lineCap = 'round';
  for (const t0 of onsets) for (let i = 0; i < 3; i++) {
    const u = (t - t0 - i * 0.1) / 0.7; if (u <= 0 || u >= 1) continue;
    const r = (8 + 46 * ease(u)) * s, a = 0.55 * Math.sin(Math.PI * u);
    g.strokeStyle = `rgba(74,50,38,${a})`; g.lineWidth = (2.8 - 1.6 * u) * s;
    const a0 = dir > 0 ? -2.2 : -0.9;
    g.beginPath(); g.arc(x, y, r, a0 - 0.5, a0 + 0.5); g.stroke();
  }
  g.restore();
}
// the funny little whistling snore: a curly wisp and a tiny note out of his mouth on each breath
function whistle(g, t, x, y, k, s = 1) {
  if (k <= 0.01) return;
  const per = 2.3, ph = ((t - 0.4) / per) % 1, a = k * Math.sin(Math.PI * clamp(ph / 0.8)) ** 1.5;
  if (a < 0.02) return;
  g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(74,50,38,${0.6 * a})`; g.lineWidth = 2 * s;
  const dx = -ph * 40 * s, dy = -ph * 50 * s;
  g.beginPath();
  for (let i = 0; i <= 16; i++) { const u = i / 16, r = (4 + 8 * u) * s, ang = u * TAU * 1.2; g.lineTo(x + dx + Math.cos(ang) * r - u * 18 * s, y + dy + Math.sin(ang) * r * 0.7 - u * 10 * s); }
  g.stroke();
  g.fillStyle = `rgba(74,50,38,${0.7 * a})`; const nx = x + dx - 30 * s, ny = y + dy - 30 * s;
  g.beginPath(); g.ellipse(nx, ny, 5 * s, 3.6 * s, -0.4, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(nx + 4.5 * s, ny); g.lineTo(nx + 4.5 * s, ny - 16 * s); g.stroke();
  g.restore();
}
// dizzy stars circling over the heap
function dizzyStars(g, t, x, y, k, s = 1) {
  if (k <= 0.01) return;
  g.save(); g.globalAlpha = 0.85 * k;
  for (let i = 0; i < 3; i++) {
    const a = t * 3 + i * TAU / 3, px = x + Math.cos(a) * 46 * s, py = y + Math.sin(a) * 12 * s, r = 9 * s;
    g.fillStyle = '#f4d070'; g.strokeStyle = 'rgba(90,60,30,0.7)'; g.lineWidth = 1.2 * s; g.beginPath();
    for (let j = 0; j < 10; j++) { const b = j * Math.PI / 5 - Math.PI / 2, rr = j % 2 ? r * 0.45 : r; g.lineTo(px + Math.cos(b) * rr, py + Math.sin(b) * rr); }
    g.closePath(); g.fill(); g.stroke();
  }
  g.restore();
}

// ================================================================ TITLE CARD (0 .. 6.6)
const TITLE_Y = 860;
const titleHare = (t) => ({ t, sit: 1, smug: 0.4 * bump(t, 1.4, 1.9, 3.2, 3.8), happy: 0.7 * bump(t, 3.8, 4.2, 5.4, 6.0), earsFlop: 0.3 * wig(t, 2.0, 3.0, 7) });
const titleTort = (t) => ({ t, kind: 0.6, happy: 0.6 * bump(t, 2.2, 2.6, 4.4, 5.0), nod: phase(t, 4.6, 1.2), smile: 0.8 });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,220,160,0.12)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = INK;
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '112px "Fell"'; g.fillText('The Tortoise', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Hare', 960, 365 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 450);
  g.restore();
  g.save(); g.globalAlpha = span(t, 0.2, 1.4);
  pool(g, 960, TITLE_Y + 4, 560, 24, '#8a7058', 0.2);
  g.save(); g.translate(1150, TITLE_Y); g.scale(0.56, 0.56); R.hare.shadow(g, titleHare(t)); R.hare.drawAt(g, titleHare, t, { since: 0 }); g.restore();
  g.save(); g.translate(760, TITLE_Y); g.scale(-0.8, 0.8); R.tort.shadow(g, titleTort(t)); R.tort.drawAt(g, titleTort, t, { since: 0 }); g.restore();
  g.restore();
}

// ================================================================ THE MEADOW (s1, s2): one performance, 6.6 .. 92
const HSM = 0.55, TSM = 0.6;                     // the hare's and the tortoise's scales on the meadow
const HL = HOP * HSM, RL = RUN * HSM, TL = TWALK * TSM;
// ---- the hare: runs in from the right, sits, boing boing boing, over the logs and away (left); then back from the
// left, bounding past to his talking spot facing the tortoise (right)
const MH = {
  run: [16.15, 18.95, 6], boing: [23.05, 25.85, 5], logs: [28.85, 32.15, 11], back: [53.5, 58.7, 14],
  x0: 2090, spot: 990,
};
const mhRun = (t) => travel(t, MH.run[0], MH.run[1], MH.run[2] * RL, 0.15, 0.35);
const mhBoing = (t) => travel(t, MH.boing[0], MH.boing[1], MH.boing[2] * HL, 0.1, 0.15);
const mhLogs = (t) => travel(t, MH.logs[0], MH.logs[1], MH.logs[2] * HL, 0.1, 0);
const mhBack = (t) => travel(t, MH.back[0], MH.back[1], MH.back[2] * HL, 0, 0.2);
const MH_BACK_X0 = MH.spot - MH.back[2] * HL;
function mhX(t) { return t < 40 ? MH.x0 - mhRun(t) - mhBoing(t) - mhLogs(t) : MH_BACK_X0 + mhBack(t); }
const lawnY = (x) => lerp(MEADOW.hopY, MEADOW.hare.y, sm(x, 760, 960));
const onLog = (x) => Math.max(...MEADOW.logs.map((L) => bump(x, L.x0 + 4, L.x0 + 34, L.x1 - 34, L.x1 - 4)));
const nearLog = (x) => Math.max(...MEADOW.logs.map((L) => bump(x, L.x0 - 80, L.x0 - 20, L.x1 + 20, L.x1 + 80)));
function mhY(x) { let y = lawnY(x); for (const L of MEADOW.logs) y = lerp(y, L.top + 4, bump(x, L.x0 + 4, L.x0 + 34, L.x1 - 34, L.x1 - 4)); return y; }
const FALL = WORD.fell + 0.05;
function hareMeadowPose(t) {
  const x = mhX(t);
  const sitA = sm(t, MH.run[1] + 0.05, MH.run[1] + 0.6) * (1 - sm(t, MH.boing[0] - 0.25, MH.boing[0]));
  const sitB = sm(t, MH.back[1] + 0.1, MH.back[1] + 0.7);
  const back = t >= FALL + 0.85 * 1.6 ? 1 - sm(t, 88.0, 88.8) : 0;
  return {
    t, sit: Math.max(sitA, sitB) * (1 - hold(t, 89.4, 92, 0.3)),
    run: 0.12 + mhRun(t) / RL, runAmt: gaitAmt(t, MH.run[0], MH.run[1], 0.35),
    hop: 0.17 + (t < 40 ? mhBoing(t) + mhLogs(t) : mhBack(t)) / HL,
    hopAmt: gaitAmt(t, MH.boing[0], MH.boing[1], 0.3) + gaitAmt(t, MH.logs[0], MH.logs[1], 0.3) + gaitAmt(t, MH.back[0], MH.back[1], 0.3),
    leap: nearLog(x),
    upright: hold(t, WORD.whee - 0.1, 28.55, 0.3) + hold(t, WORD.race - 0.1, 92, 0.35), puff: 0.6 * hold(t, WORD.look, 28.5, 0.3),
    pump: hold(t, WORD.whee, 28.4, 0.3) + hold(t, WORD.race, 91.5, 0.3) + 0.6 * hold(t, WORD.gmT, 61.6, 0.25),
    happy: 0.7 * hold(t, 16.3, 22.9, 0.5) + hold(t, WORD.boing1, 26.8, 0.3) + hold(t, WORD.whee, WORD.look, 0.2) + hold(t, WORD.logs, 32.2, 0.3) + 0.8 * hold(t, 53.5, 58.8, 0.4),
    smug: 0.8 * hold(t, WORD.look, 28.6, 0.2) + 0.5 * hold(t, WORD.gmT, 62.3, 0.3) + hold(t, WORD.speed, 67.9, 0.3) + 0.6 * hold(t, 68.9, 72.0, 0.5) + 0.5 * hold(t, WORD.allright, 89.3, 0.3),
    giggle: hold(t, WORD.tuesday, 68.2, 0.3),
    headTilt: 0.16 * hold(t, WORD.going, 64.2, 0.3) - 0.12 * hold(t, WORD.nice, 71.6, 0.4) + 0.1 * wig(t, WORD.floppy, 21.4, 7),
    earsFlop: 0.45 * Math.abs(Math.sin((t - WORD.floppy) * 4.5)) * hold(t, WORD.floppy, 21.5, 0.3),
    earsBack: 0.25 * hold(t, 66.0, 68.2, 0.3),
    eyeBig: 0.5 * hold(t, 73.4, 75.6, 0.5) + 0.4 * hold(t, WORD.feet, 22.9, 0.3),
    surprise: hold(t, WORD.shot - 0.25, 78.3, 0.15),
    laugh: hold(t, WORD.laughed - 0.1, 88.2, 0.3), fall: phase(t, FALL, 1.6), back,
    mouth: hareTalk(t),
  };
}
const hareMeadow = { pose: hareMeadowPose, root: (t) => { const x = mhX(t); return { x, y: mhY(x), s: HSM, face: t < 40 ? 1 : -1 }; } };
// ---- the tortoise: plods in along the path, stops by the tall clover, stretches up to greet the ladybird, walks on
let TSTOP = 1300;                                       // set in setup: his nose stretched reaches the ladybird
const MT = { walk: [32.9, 41.3, 7], on: [49.5, 52.3, 1] };
const mtWalk = (t) => travel(t, MT.walk[0], MT.walk[1], MT.walk[2] * TL, 0.08, 0.3) + travel(t, MT.on[0], MT.on[1], MT.on[2] * TL, 0.3, 0.3);
const mtX = (t) => TSTOP + MT.walk[2] * TL - mtWalk(t);
function tortMeadowPose(t) {
  return {
    t, walk: 0.08 + mtWalk(t) / TL, walkAmt: gaitAmt(t, MT.walk[0], MT.walk[1], 0.6) + gaitAmt(t, MT.on[0], MT.on[1], 0.6),
    smile: 0.7, stretch: 0.95 * hold(t, WORD.gm - 0.1, 49.3, 0.55),
    lookUp: 0.35 * hold(t, 41.4, 45.6, 0.5), look: 0.7 * hold(t, 47.7, 49.9, 0.4),
    kind: 0.8 * hold(t, WORD.gm, 47.2, 0.4) + 0.6 * hold(t, WORD.wellHare, 71.6, 0.4) + 0.4 * hold(t, 84, 88.2, 0.5),
    happy: 0.8 * hold(t, WORD.spots, 48.9, 0.3) + 0.5 * hold(t, 36.9, 38.6, 0.4) + 0.6 * hold(t, 79.0, 83.4, 0.5),
    hum: 0.8 * hold(t, WORD.slow, 52.4, 0.3) + 0.5 * hold(t, 33.2, 36.6, 0.5),
    amused: 0.7 * hold(t, WORD.speed, 68.6, 0.4) + 0.8 * hold(t, 72.9, 75.6, 0.4) + 0.6 * hold(t, WORD.you, 87.8, 0.4),
    pleased: hold(t, WORD.race, 93, 0.4),
    surprise: 0.4 * bump(t, 53.6, 53.9, 54.6, 55.2),
    nod: phase(t, WORD.beat, 1.2) || phase(t, WORD.race + 0.2, 1.2),
    headTilt: 0.06 * wig(t, WORD.funniest, 87.4, 4),
    mouth: tortTalk(t),
  };
}
const tortMeadow = { pose: tortMeadowPose, root: (t) => { const x = mtX(t); return { x, y: MEADOW.groundAt(x) + 6, s: TSM, face: 1 }; } };
// the ladybird: on the tall clover; she walks onto his stretched nose ("lovely spots"), then flies home
function ladyAt(t) {
  const C = MEADOW.ladybird;
  if (t < 46.9 || t > 50.9) return { x: C.x, y: C.y, a: 0.15 * Math.sin(t * 0.7) };
  const n = R.tort.noseAt(tortMeadow.pose, t, oOf(tortMeadow, t, 30)), N = { x: n.x - 2, y: n.y - 7 };
  if (t < 47.6) { const u = ease((t - 46.9) / 0.7); return { x: lerp(C.x, N.x, u), y: lerp(C.y, N.y, u) - 8 * Math.sin(Math.PI * u), a: 0.6 }; }
  if (t < 50.0) return { ...N, a: 0.2 * Math.sin(t * 2) };
  const u = ease((t - 50.0) / 0.9); return { x: lerp(N.x, C.x, u), y: lerp(N.y, C.y, u) - 50 * Math.sin(Math.PI * u), a: -0.6 };
}
function meadowActors(g, t) {
  drawCast(g, t, [hareItem(hareMeadow, t, 15, t > 15.9 && t < 33.5 || t > 53.3), tortItem(tortMeadow, t, 30, t > 31)]);
}
function meadowAfter(g, t) {
  const L = ladyAt(t); ladybird(g, L.x, L.y, 1, L.a, t);
  // dandelion fluff flying up behind the hare as he bounds by
}
function drawMeadowShot(g, t, c, mood = 'morning') {
  S.paperBg(g);
  const fx = MH_BACK_X0 + mhBack(WORD.fluff - 0.6) - 120;
  drawMeadow(g, t, c, mood, {
    daisies: 0.05 + 0.95 * sm(t, 8.6, 15.0), ladybird: false,
    fluff: t > 55 && t < 62 ? { x: fx, y: MEADOW.hopY + 10, k: bump(t, 56.4, 57.0, 59.6, 61.2) } : null,
    actors: mood === 'sunset' ? null : (h) => meadowActors(h, t),
    after: mood === 'sunset' ? null : (h) => meadowAfter(h, t),
  });
}
// ---- the cameras on the meadow
const TFOL = (t, z, dx = -80) => V(mtX(t) + dx, MEADOW.groundAt(mtX(t)) + 6, z, 790);
const camMeadowA = (t) => camPath(t, view(940, 520, 1.03), [
  [7.2, 15.4, view(1060, 540, 1.1)],                          // the dew, the daisies opening their eyes
  [15.6, 18.6, V(1250, 816, 1.35)],                           // there lived a hare... very, very fast (he runs in)
  [19.6, 21.6, V(1150, 816, 1.95, 790)],                      // long floppy ears and big springy feet
  [22.6, 25.6, V(880, 812, 1.5)],                             // boing, boing, boing
  [26.6, 28.2, V(760, 806, 1.7)],                             // Whee! Look at me!
  [28.8, 31.6, V(520, 800, 1.3)],                             // over the logs and back again
]);
const camMeadowB = (t) => camPath(t, TFOL(32.4, 1.85), [   // the tortoise: follow him along the path
  [32.4, 41.8, TFOL(41.3, 1.95)],
  [41.6, 44.4, V(TSTOP - 70, MEADOW.groundAt(TSTOP), 2.15, 780)],  // ...and say good morning to the ladybirds
  [45.6, 47.4, V(TSTOP - 110, MEADOW.groundAt(TSTOP), 2.4, 770)],  // Good morning, ladybird. Lovely spots today.
  [49.3, 52.4, V(TSTOP - 90, MEADOW.groundAt(TSTOP), 2.0, 780)],   // slow and steady, one foot, then the other
]);
const TWO_M = () => V((MH.spot + TSTOP - 36) / 2 + 20, 820, 1.75, 800);
const HARE_M = (z = 2.1) => V(MH.spot + 40, 820, z, 760);
const TORT_M = (z = 2.3) => V(TSTOP - 130, MEADOW.groundAt(TSTOP), z, 760);
const camMeadowC = (t) => camPath(t, view(860, 560, 1.18), [
  [53.6, 58.6, V(MH.spot - 60, 815, 1.4)],                    // the hare came bounding by... the dandelion fluff
  [58.4, 59.9, TWO_M()],
  { cut: 60.4, v: HARE_M(2.0) },                              // h02 Good morning, Tortoise!
  [64.6, 67.4, HARE_M(2.25)],
  { cut: 68.75, v: TORT_M(2.25) },                            // t02 Well, Hare, Tuesday is a very nice day
  [71.8, 75.2, TORT_M(2.5)],
  { cut: 75.95, v: HARE_M(2.1) },                             // n06 ears shot straight up... laughed... fell over
  [78.4, 81.8, V(MH.spot - 20, 830, 1.75, 780)],
  { cut: 83.2, v: TWO_M() },                                  // h03 You? Beat me? ... let's race!
  [87.6, 90.6, V(MH.spot + 60, 820, 1.95, 800)],
]);

// ================================================================ THE RACE GREEN (s2 end, s3 start; s6, s7 the finish)
const HSR = 0.5, TSR = 0.6, HRL = RUN * HSR, TRL = TWALK * TSR;
const RS = RACE.start, HX0 = 1840, TX0 = 1600;          // the start: the tortoise's nose on the pebble line, the hare clear of him
const RIBX = RACE.finishX - 14;                       // where the daisy chain crosses the tortoise's (near) lane
// ---- the start: the crowd gathers, the mice stretch the ribbon, ready steady go, whoosh!
const WHOOSH = WORD.whoosh + 0.08, WV = 820, WA = WV / 0.75;
const whooshD = (t) => { const d = t - WHOOSH; return d <= 0 ? 0 : d < 0.75 ? 0.5 * WA * d * d : 0.5 * WA * 0.5625 + WV * (d - 0.75); };
function hareStartPose(t) {
  return {
    t, sit: 1 - sm(t, WORD.ready - 0.2, WORD.ready + 0.3), crouch: sm(t, WORD.ready - 0.2, WORD.ready + 0.3) * (1 - sm(t, WHOOSH - 0.05, WHOOSH + 0.25)),
    run: 0.12 + whooshD(t) / HRL, runAmt: sm(t, WHOOSH - 0.05, WHOOSH + 0.15),
    smug: 0.7 * hold(t, 96, WORD.go, 0.5), happy: 0.6 * hold(t, 91, 95.5, 0.5), earsBack: 0.4 * hold(t, WORD.steady, WHOOSH, 0.2),
    headTurn: 0.3 * hold(t, 104.2, 106.8, 0.5), giggle: 0.6 * hold(t, 104.6, 106.0, 0.3),
  };
}
const hareStart = { pose: hareStartPose, root: (t) => { const x = HX0 - whooshD(t); return { x, y: RACE.lane(Math.max(x, 460), -1), s: HSR, face: 1 }; } };
// ...a little brown speck far away, up the hill
function hareAwayRoot(t) { const u = 0.18 + 0.82 * sm(t, 115.4, 121.2), p = RACE.awayAt(u); return { x: p.x, y: p.y, s: HSR * p.k, face: 1 }; }
const hareAway = { pose: (t) => ({ t, run: t * 4.2, runAmt: 1 }), root: hareAwayRoot };
// the tortoise at the start: one step, then another, then on and on
const RT = [[WORD.step1, WORD.step1 + 1.1, 1], [WORD.step2, WORD.step2 + 1.1, 1], [128.3, 139.0, 8]];
const rtD = (t) => RT.reduce((a, [t0, t1, n]) => a + travel(t, t0, t1, n * TRL, 0.4, n > 1 ? 0 : 0.4), 0);
function tortStartPose(t) {
  return {
    t, walk: 0.08 + rtD(t) / TRL, walkAmt: gaitAmt(t, WORD.step1 - 0.1, 140, 0.6), smile: 0.75,
    surprise: bump(t, WHOOSH, WHOOSH + 0.15, 111.9, 112.6) + 0.5 * hold(t, 116.0, 117.5, 0.5),
    kind: 0.5 * hold(t, 91, 103, 1) + 0.8 * hold(t, WORD.andT, 124.4, 0.4),
    headTurn: -0.55 * hold(t, WORD.andT + 0.1, 124.3, 0.35),
    headTilt: -0.12 * hold(t, WHOOSH, 112.3, 0.2), blink: bump(t, WHOOSH + 0.05, WHOOSH + 0.15, 111.5, 111.8),
    hum: 0.7 * hold(t, WORD.cheered, 140, 0.5), pleased: 0.6 * hold(t, WORD.cheered + 0.4, 140, 0.6),
  };
}
const tortStart = { pose: tortStartPose, root: (t) => { const x = TX0 - rtD(t); return { x, y: RACE.lane(x, 1), s: TSR, face: 1 }; } };
// ---- the finish (late): one more step, through the ribbon; the hare tumbles over the line into the clover
const FT = [[WORD.oneMore + 0.1, 220.4, 1], [221.5, 227.1, 4], [227.6, 237.2, 14]];
let FT_X0 = 1030;                                   // set in setup: his nose starts just short of the ribbon
const ftD = (t) => FT.reduce((a, [t0, t1, n]) => a + travel(t, t0, t1, n * TRL, 0.3, 0.3), 0);
const ftX = (t) => FT_X0 - ftD(t);
let NOSEX = -176, BREAK = 226.3;                       // the tortoise's nose ahead of his root; when the chain parts
function tortFinishPose(t) {
  return {
    t, walk: 0.08 + ftD(t) / TRL, walkAmt: FT.reduce((a, [t0, t1]) => a + gaitAmt(t, t0, t1, 0.6), 0), smile: 0.75,
    kind: 0.6 * hold(t, WORD.gently, 225, 0.5) + hold(t, WORD.veryFast, 247.4, 0.4) + 0.8 * hold(t, WORD.like, 273, 0.5),
    pleased: hold(t, BREAK + 0.3, 237.0, 0.5), happy: 0.8 * hold(t, WORD.hooray, 233, 0.4) + 0.7 * hold(t, WORD.laugh, 258.4, 0.6) + 0.6 * hold(t, WORD.friend, 270.4, 0.4),
    surprise: 0.6 * bump(t, 239.7, 240.0, 241.0, 241.8),
    headTurn: -0.35 * hold(t, 229.6, 232.8, 0.5) - 0.6 * hold(t, 238.7, TURN[0], 0.3), turn: sm(t, TURN[0], TURN[1]),
    amused: 0.8 * hold(t, WORD.didnt, 249.6, 0.4) + 0.6 * hold(t, WORD.napped, 264, 0.5),
    nod: phase(t, WORD.wellRun - 0.05, 1.2) || phase(t, WORD.like + 0.1, 1.2),
    hum: 0.6 * hold(t, WORD.nextTime + 0.5, 274, 0.4), lookUp: 0.2 * hold(t, 264.4, 271, 0.5),
    mouth: tortTalk(t),
  };
}
const tortFinish = { pose: tortFinishPose, root: (t) => { const x = ftX(t); return { x, y: RACE.lane(x, 1), s: TSR, face: 1 }; } };
const RUNIN = 238.45, TUMBLE = 239.65, TUMBLE_LEN = 1.4, RUNIN_X0 = 1880, RUNIN_V = 800;
const CLV = { x: 712, y: 850 };                         // the hare's heap of clover, just over the line (the tortoise has walked on)
const TURN = [241.5, 243.2];                            // the tortoise turns round to face the hare
function hareFinishXY(t) {
  if (t < TUMBLE) { const x = RUNIN_X0 - RUNIN_V * Math.max(0, t - RUNIN); return { x, y: RACE.lane(x, -1) }; }
  const x1 = RUNIN_X0 - RUNIN_V * (TUMBLE - RUNIN), u = clamp((t - TUMBLE) / (TUMBLE_LEN * 0.92)), k = 1 - (1 - u) * (1 - u);
  return { x: lerp(x1, CLV.x, k), y: lerp(RACE.lane(x1, -1), CLV.y, ease(u)) };
}
function hareFinishPose(t) {
  const tu = (t - TUMBLE) / TUMBLE_LEN, heaped = tu >= 0.92;
  const backK = sm(t, 250.0, 250.9) * (1 - sm(t, 263.5, 264.4));
  return {
    t, run: 0.12 + RUNIN_V * Math.max(0, Math.min(t, TUMBLE) - RUNIN) / HRL, runAmt: t < TUMBLE ? 1 : 0,
    tumble: phase(t, TUMBLE, TUMBLE_LEN), heap: heaped ? 1 - sm(t, 250.0, 250.9) : 0, dizzy: heaped ? 1 - sm(t, 249.0, 250.4) : 0,
    worry: t < TUMBLE ? 0.7 : 0, back: backK, sit: sm(t, 263.5, 264.4),
    laugh: hold(t, WORD.laugh - 0.1, 258.5, 0.3), giggle: 0.7 * hold(t, WORD.napped, 263.6, 0.3) + 0.4 * hold(t, 264.4, 265.2, 0.3),
    happy: 0.7 * hold(t, 264.2, 275, 0.4), kind: 0.6 * hold(t, WORD.tortoiseH, 267.9, 0.3),
    offer: hold(t, WORD.friend - 0.4, 270.4, 0.45), eyeBig: 0.5 * hold(t, WORD.friend, 268.6, 0.3),
    upright: hold(t, 271.3, 275, 0.4), pump: hold(t, 271.5, 275, 0.3),
    mouth: hareTalk(t),
  };
}
const hareFinish = { pose: hareFinishPose, root: (t) => { const p = hareFinishXY(t); return { x: p.x, y: p.y, s: HSR, face: 1 }; } };
// ---- the crowd: they gather staggered on "lined up", hop when they cheer; the ribbon mice; quacks
const XMICE = [{ kind: 'mouse', x: RACE.posts.far[0] + 16, y: RACE.posts.far[1] + 3, s: 1, face: -1, ph: 1.3, seed: 40 }];
const POSTMOUSE = RACE.crowd.find((c) => c.kind === 'mouse' && c.y > 800);
function crowdAt(t, gather) {
  const all = RACE.crowd.concat(XMICE).filter((c) => t < 200 || c !== POSTMOUSE), n = all.length;
  const order = all.map((c, i) => i).sort((a, b) => all[a].x - all[b].x);
  return all.map((c, i) => {
    if (!gather) return { c, a: 1, dx: 0 };
    const rank = order.indexOf(i), ta = c === XMICE[0] ? WORD.ribbon - 0.4 : WORD.lined + 4.4 * rank / n, u = clamp((t - ta) / 0.9);
    return { c: { ...c, x: c.x + (c.x < 960 ? -1 : 1) * 140 * (1 - ease(u)) }, a: clamp(u / 0.4), dx: 1 - u };
  });
}
function drawCrowd(g, t, cheer, mood, gather, pass) {
  for (const { c, a, dx } of crowdAt(t, gather)) {
    if (a <= 0.01 || (pass === 'far') !== (c.y < 800)) continue;
    g.save(); g.globalAlpha = a; drawCritter(g, t, c, Math.max(cheer, dx > 0 && dx < 1 ? 0.9 : 0, c.kind === 'mouse' && gather ? 0.8 * hold(t, WORD.ribbon, 102.4, 0.4) : 0), mood); g.restore();
  }
}
const HEAP = [[-60, 4, 1.5, 1], [-24, 10, 1.8, 0], [10, 2, 1.6, 1], [44, 9, 1.7, 0], [76, 3, 1.4, 1], [-40, -8, 1.3, 0], [30, -10, 1.4, 1]];
function cloverHeap(g) { HEAP.forEach(([dx, dy, s, hd], i) => clover(g, CLV.x + dx, CLV.y + dy, s, 2600 + i, hd ? 0.8 : 0, 0)); }
function raceShot(mood, actors, o = {}) {
  return (g, t, c) => {
    S.paperBg(g);
    const cheer = o.cheer ? o.cheer(t) : 0, gather = !!o.gather;
    drawRace(g, t, c, mood, {
      crowd: false, cheer, sing: o.sing ? o.sing(t) : 0, ribbon: o.ribbon ? o.ribbon(t) : true,
      behind: (h) => { drawCrowd(h, t, cheer, mood, gather, 'far'); if (mood === 'late') cloverHeap(h); },
      actors: (h) => { lit(h, mood, (q) => actors(q, t)); drawCrowd(h, t, cheer, mood, gather, 'near'); },
      after: o.after ? (h) => o.after(h, t) : null,
    });
  };
}
const robinSing = (t) => Math.max(0.75 * hold(t, WORD.bird + 0.3, 106.9, 0.4), hold(t, WORD.ready, 107.95, 0.15), hold(t, WORD.steady, 108.85, 0.15), hold(t, WORD.go, 110.1, 0.2));
const cheerStart = (t) => 0.12 + 0.3 * hold(t, 93.6, 98.5, 0.5) + 0.85 * hold(t, WORD.cheered, 133, 0.5) + 0.6 * bump(t, WHOOSH, WHOOSH + 0.3, 113, 114);
const ribbonStart = (t) => ({ broken: 1 - sm(t, WORD.ribbon + 0.6, WORD.finish - 0.2) });
const drawStart = raceShot('morning', (g, t) => {
  const hx = hareStart.root(t).x;
  if (t > WHOOSH) dust(g, t, (tk) => { const r = hareStart.root(tk); return r.x > -200 ? { x: r.x + 60 * HSR, y: r.y } : null; }, WHOOSH, 113, 1.2);
  drawCast(g, t, [hareItem(hareStart, t, 88, hx > -300 && t < 114), tortItem(tortStart, t, 88)]);
  if (t > WHOOSH && hx > -300) speedLines(g, t, hx + 40, hareStart.root(t).y, HSR * 1.4, sm(t, WHOOSH + 0.2, WHOOSH + 0.5));
}, { gather: true, cheer: cheerStart, sing: robinSing, ribbon: ribbonStart });
const drawAway = raceShot('morning', (g, t) => {
  drawCast(g, t, [{ on: t < 121.6, y: 0, draw: (h) => { h.save(); h.globalAlpha = 1 - sm(t, 120.6, 121.5); drawHare(h, hareAway, t, 114, false); h.restore(); } }, tortItem(tortStart, t, 88)]);
}, { cheer: cheerStart, ribbon: () => true });
const camStartA = (t) => camPath(t, view(960, 540, 1.02), [
  [91.4, 98.2, view(1040, 560, 1.12)],                           // word hopped... they all lined up to watch
  { cut: 98.7, v: V(RACE.finishX + 10, RACE.lane(RACE.finishX), 1.95, 790) },   // the mice stretched a ribbon of daisies
  [99.0, 102.8, V(RACE.finishX - 10, RACE.lane(RACE.finishX), 2.1, 790)],
  { cut: 103.9, v: view(RACE.bird.x + 60, RACE.bird.y + 40, 2.2) },              // a little bird puffed out her chest
  [104.2, 107.0, view(RACE.bird.x + 30, RACE.bird.y + 30, 2.45)],
  { cut: 107.45, v: V(1720, RACE.lane(HX0), 1.75, 790) },      // ready, steady, go! ... Whoosh!
  [108.0, 110.6, V(1720, RACE.lane(HX0), 1.85, 790)],
  [110.9, 111.9, V(1300, RACE.lane(HX0), 1.6, 790)],
]);
const camAway = (t) => camPath(t, view(980, 560, 1.02), [
  [115.6, 121.6, view(900, 560, 1.06)],                          // until he was just a little brown speck far away
  { cut: 123.0, v: V(TX0 - 90, RACE.lane(TX0, 1), 2.3, 770) },   // And the tortoise? one step, then another
  [124.4, 127.8, V(TX0 - 130, RACE.lane(TX0, 1), 2.4, 770)],
  { cut: 128.35, v: V(1360, 810, 1.5, 790) },                    // and the animals cheered just the same
  [128.5, 132.9, V(1320, 810, 1.58, 790)],
]);
// the finish
const RIBBON_PUSH = (t) => { const n = ftX(t) + NOSEX; return clamp((RIBX + 4 - n) / 36) * (1 - sm(t, BREAK - 0.1, BREAK + 0.6)); };
const ribbonFinish = (t) => ({ broken: sm(t, BREAK, BREAK + 0.9), push: RIBBON_PUSH(t), at: BREAK });
const cheerFinish = (t) => 0.1 + 0.9 * hold(t, BREAK + 0.2, 236.4, 0.5) + 0.5 * hold(t, 240.2, 243.6, 0.6) + 0.5 * hold(t, WORD.laugh, 258.4, 0.8) + 0.6 * hold(t, WORD.like, 273.4, 0.8);
const DUCK = RACE.crowd.find((c) => c.kind === 'duck');
const drawFinish = raceShot('late', (g, t) => {
  const hx = hareFinish.root(t).x;
  if (t > RUNIN && t < TUMBLE + 1.2) dust(g, t, (tk) => { const p = hareFinishXY(tk); return { x: p.x + 50 * HSR, y: p.y }; }, RUNIN, TUMBLE + 1.0, 1.1);
  drawCast(g, t, [hareItem(hareFinish, t, 236, t > RUNIN && hx < 2100), tortItem(tortFinish, t, 216)]);
  if (t > RUNIN && t < TUMBLE) speedLines(g, t, hx + 40, hareFinish.root(t).y, HSR * 1.4, 1);
}, {
  cheer: cheerFinish, ribbon: ribbonFinish,
  after: (g, t) => {
    if (t > 233 && t < 237) rings(g, t, DUCK.x - 18, DUCK.y - 34, [WORD.quack1, WORD.quack2, WORD.quack3], 0.9, -1);
    if (t > TUMBLE + 1.0 && t < 250.6) { const r = hareFinish.root(t); dizzyStars(g, t, r.x + 10, r.y - 150 * HSR, (1 - sm(t, 249.0, 250.4)) * sm(t, TUMBLE + 1.0, TUMBLE + 1.5), 1); }
  },
});
const TWO_F = (z = 1.75, dx = 0) => V((CLV.x + ftX(256)) / 2 + 10 + dx, CLV.y - 10, z, 780);
const camFinish = (t) => camPath(t, V(FT_X0 - 120, RACE.lane(FT_X0, 1), 2.0, 790), [
  [218.4, 220.6, V(FT_X0 - 160, RACE.lane(FT_X0, 1), 2.15, 790)],  // but the tortoise took one more step
  { cut: 221.4, v: V(1000, 820, 1.3, 790) },                      // and then, ever so gently...
  [221.6, 224.2, V(960, 820, 1.4, 790)],
  { cut: 224.4, v: V(RIBX + 10, RACE.lane(RIBX, 1), 2.05, 780) },  // he walked right through the ribbon of daisies!
  [224.6, 228.6, V(RIBX - 40, RACE.lane(RIBX, 1), 2.15, 780)],
  { cut: 229.4, v: V(960, 810, 1.3, 790) },                      // Hooray! cheered and clapped and hopped about
  [229.6, 233.0, V(1000, 810, 1.4, 790)],
  { cut: 233.25, v: view(DUCK.x + 20, DUCK.y + 30, 2.2) },        // and the ducks went quack, quack, quack!
  { cut: 237.3, v: V(960, 806, 1.06, 790) },                     // a moment later, the hare came tumbling over the line
  [240.4, 243.4, V(560, 840, 1.45, 790)],                          // ...and landed in a heap of clover
  { cut: 244.35, v: TWO_F(1.7) },                                 // t06 Well run, Hare!
  [244.5, 249.0, TWO_F(1.85)],
  { cut: 249.85, v: V(CLV.x - 30, CLV.y, 2.15, 770) },            // n25 on his back... a big happy floppy-eared laugh
  [252.0, 257.4, V(CLV.x - 20, CLV.y, 2.3, 770)],
  { cut: 258.55, v: TWO_F(1.9) },                                 // h08 ... will you be my friend?
  [264.4, 267.6, TWO_F(2.05, 10)],
  { cut: 268.5, v: V(ftX(260) + 60, RACE.lane(ftX(260), 1), 2.3, 770) },   // t07 I'd like that very much
  { cut: 270.55, v: TWO_F(1.7) },                                 // but next time, let's walk together
  [270.8, 273.6, TWO_F(1.55)],
]);

// ================================================================ THE PATH: the race on the move (multiplane)
const HSP = 0.5, TSP = 0.62, PS = PATH_PAN;
const pathShot = (mood, scrollAt, actors, cams, o = {}) => (g, t) => {
  S.paperBg(g);
  const sc = scrollAt(t);
  drawPath(g, pathParallax(mood), cams(t, sc), sc, t, { actors: (h) => lit(h, mood, (q) => actors(q, t, sc)), after: o.after ? (h) => o.after(h, t, sc) : null });
};
const PGY = (x, sc) => PS.groundAt(x, sc);
// n10: ears flying, feet flashing (morning)
const P1 = { t0: 112.2, s0: 380, v: 950, x: 1060 };
const p1Scroll = (t) => P1.s0 + P1.v * (t - P1.t0);
const drawPathDash1 = pathShot('morning', p1Scroll, (g, t, sc) => {
  const A = { pose: (tt) => ({ t: tt, run: 0.12 + p1Scroll(tt) / (RUN * HSP), runAmt: 1, happy: 0.8, smug: 0.3 }), root: (tt) => ({ x: P1.x, y: PGY(P1.x, p1Scroll(tt)), s: HSP, face: 1 }) };
  dust(g, t, (tk) => ({ x: P1.x + 60 * HSP + P1.v * (t - tk), y: PGY(P1.x, sc) }), P1.t0 - 1, 200, 1.1);
  drawHare(g, A, t, P1.t0 - 1.5);
  speedLines(g, t, P1.x + 40, PGY(P1.x, sc), HSP * 1.5, 0.9);
}, (t, sc) => camPath(t, V(1000, PGY(1000, sc), 1.35, 800), [[112.4, 115.4, V(1020, PGY(1020, sc), 1.55, 790)]]));
// h04: he skids to a stop and looks back, smugly; then hops on toward the big tree (morning)
const P2 = { s0: 3020, stop: [132.4, 133.45, 2], hop: [138.4, 141.4, 9], x: 980 };
const p2Run = (t) => travel(t, P2.stop[0], P2.stop[1], P2.stop[2] * RUN * HSP, 0, 1);
const p2Hop = (t) => travel(t, P2.hop[0], P2.hop[1], P2.hop[2] * HOP * HSP, 0.3, 0);
const p2Scroll = (t) => P2.s0 + p2Run(t) + p2Hop(t);
const hareP2 = {
  pose: (t) => ({ t, run: 0.12 + p2Run(t) / (RUN * HSP), runAmt: gaitAmt(t, P2.stop[0], P2.stop[1], 0.3), hop: 0.17 + p2Hop(t) / (HOP * HSP), hopAmt: gaitAmt(t, P2.hop[0], 142, 0.3),
    lookBack: hold(t, WORD.ha - 0.1, 137.9, 0.35), smug: hold(t, WORD.ha, 138.3, 0.3), giggle: 0.8 * hold(t, WORD.hop, 138.2, 0.3) + 0.5 * hold(t, WORD.ha, 133.6, 0.2),
    happy: 0.6 * hold(t, 138.4, 142, 0.3), earsBack: 0.2 * hold(t, 133.5, 137.8, 0.5), mouth: hareTalk(t) }),
  root: (t) => ({ x: P2.x, y: PGY(P2.x, p2Scroll(t)), s: HSP, face: 1 }),
};
const drawPathLook = pathShot('morning', p2Scroll, (g, t) => drawHare(g, hareP2, t, 131.5),
  (t, sc) => camPath(t, V(1020, PGY(1020, sc), 1.45, 800), [[133.4, 135.6, V(1000, PGY(1000, sc), 1.85, 800)], [137.6, 139.4, V(940, PGY(940, sc), 1.5, 800)]]));
// n15: the tortoise plods on, through the buttercups ... and over the little bridge (noon)
const P3 = { a: [165.8, 560], b: [169.85, 1985], v: 45, x: 960 };
const p3Scroll = (t) => (t < P3.b[0] ? P3.a[1] + P3.v * (t - P3.a[0]) : P3.b[1] + P3.v * (t - P3.b[0]));
const tortP3 = {
  pose: (t) => ({ t, walk: 0.08 + P3.v * (t - P3.a[0]) / (TWALK * TSP), walkAmt: 1, smile: 0.75, hum: 0.8, happy: 0.4 * hold(t, WORD.buttercups, 169.4, 0.4) + 0.5 * hold(t, WORD.sbs, 175, 0.4) }),
  root: (t) => ({ x: P3.x, y: PGY(P3.x, p3Scroll(t)), s: TSP, face: 1 }),
};
const drawPathPlod = pathShot('noon', p3Scroll, (g, t) => drawTort(g, tortP3, t, 164),
  (t) => (t < P3.b[0] ? camPath(t, V(990, PGY(990, p3Scroll(t)), 1.5, 780), [[166.0, 169.6, V(980, PGY(980, p3Scroll(t)), 1.6, 780)]])
    : camPath(t, V(930, 846, 1.45, 780), [[170.0, 174.6, V(910, 846, 1.6, 780)]])));
// n21: off zoomed the hare, faster than ever (late)
const P4 = { t0: 211.9, s0: 300, v: 430, x: 1120 };
const p4Scroll = (t) => P4.s0 + P4.v * (t - P4.t0);
const hareP4 = {
  pose: (t) => ({ t, run: 0.12 + (p4Scroll(t) - P4.s0) / (RUN * HSP), runAmt: 1, worry: 0.5, smile: 0.2 + 0.5 * hold(t, WORD.springy, 218, 0.5) }),
  root: (t) => ({ x: P4.x, y: PGY(P4.x, p4Scroll(t)), s: HSP, face: 1 }),
};
const drawPathDash2 = pathShot('late', p4Scroll, (g, t, sc) => {
  dust(g, t, (tk) => ({ x: P4.x + 60 * HSP + P4.v * (t - tk), y: PGY(P4.x, sc) }), P4.t0 - 1, 300, 1.1);
  drawHare(g, hareP4, t, P4.t0 - 1.5);
  speedLines(g, t, P4.x + 40, PGY(P4.x, sc), HSP * 1.5, 1);
}, (t, sc) => camPath(t, V(1000, 858, 1.45, 800), [[212.6, 217.6, V(1040, 858, 1.6, 800)]]));
// n27: walking home together at golden hour (late); side by side, the hare on the far side
const P5 = { t0: 272.6, s0: 2700, v: 40, xh: 1190, xt: 900 };
const p5Scroll = (t) => P5.s0 + P5.v * (t - P5.t0);
const hareP5 = {
  pose: (t) => ({ t, walk: (p5Scroll(t) - P5.s0) / (HWALK * HSP), walkAmt: 1, happy: 0.6 + 0.4 * hold(t, WORD.funn, 276.4, 0.4), kind: 0.4,
    look: 0.3, headTurn: 0.2 * hold(t, 277, 281, 0.8), earsFlop: 0.25 * Math.abs(Math.sin((t - WORD.funn) * 4)) * hold(t, WORD.funn, 276.3, 0.3) }),
  root: (t) => ({ x: P5.xh, y: PGY(P5.xh, p5Scroll(t)) - 14, s: HSP, face: 1 }),
};
const tortP5 = {
  pose: (t) => ({ t, walk: 0.08 + (p5Scroll(t) - P5.s0) / (TWALK * TSP), walkAmt: 1, smile: 0.8, pleased: 0.6, hum: 0.7 * hold(t, WORD.slowSteady, 281.4, 0.5), lookUp: 0.25 * hold(t, 274.6, 278.6, 0.6) }),
  root: (t) => ({ x: P5.xt, y: PGY(P5.xt, p5Scroll(t)) + 4, s: TSP, face: 1 }),
};
const drawPathHome = pathShot('late', p5Scroll, (g, t) => { drawHare(g, hareP5, t, 271); drawTort(g, tortP5, t, 271); },
  (t, sc) => camPath(t, V(1000, PGY(1000, sc), 1.5, 790), [[279.6, 284.8, V(990, PGY(990, sc), 1.18, 780)]]));

// ================================================================ THE BIG SHADY TREE (s4 noon, s5 noon, s6 late)
const TH = TREE.hare, HST = TH.s, TST = 0.58;
// the hare hops in from the right to the nap spot, sits, yawns, lies down, sleeps
const NAP_FROM = (() => { const dx = 1, dy = -0.035, n = Math.hypot(dx, dy); return { dx: dx / n, dy: dy / n }; })();
const NAP_HOP = [141.0, 147.4, 17];
const napD = (t) => NAP_HOP[2] * HOP * HST - travel(t, NAP_HOP[0], NAP_HOP[1], NAP_HOP[2] * HOP * HST, 0.08, 0.2);
function hareNapPose(t) {
  const lie = sm(t, 154.0, 155.7);
  return {
    t, hop: 0.17 + (NAP_HOP[2] * HOP * HST - napD(t)) / (HOP * HST), hopAmt: gaitAmt(t, NAP_HOP[0], NAP_HOP[1], 0.3),
    sit: sm(t, NAP_HOP[1] + 0.05, NAP_HOP[1] + 0.6) * (1 - lie), lie,
    happy: 0.7 * hold(t, 141, 147.6, 0.4) + 0.8 * hold(t, WORD.pillow, 150.2, 0.4), look: 0.4 * hold(t, 147.8, 150.2, 0.4),
    yawn: phase(t, 150.95, 3.0), sleepy: 0.8 * hold(t, 152.6, 158.6, 0.6),
    sleep: sm(t, 157.2, 159.0), snore: 0.8 * sm(t, WORD.snoring, 161.0),
    earsFlop: 0.5 * sm(t, 158.0, 160.0) + 0.5 * sm(t, WORD.flopped + 0.1, WORD.flopped + 0.9),
    mouth: hareTalk(t),
  };
}
const hareNap = { pose: hareNapPose, root: (t) => { const d = napD(t); return { x: TH.x + NAP_FROM.dx * d, y: TH.y - NAP_FROM.dy * d, s: HST, face: 1 }; } };
// the tortoise passes on the path: stops, sees the hare asleep, "sleep well", walks on
const TT = [[175.3, 179.5, 5], [WORD.slow2 - 0.1, 196.0, 6]];
const TT_X0 = 1420;
const ttD = (t) => TT.reduce((a, [t0, t1, n]) => a + travel(t, t0, t1, n * TWALK * TST, 0.3, n > 5 ? 0 : 0.35), 0);
const ttX = (t) => TT_X0 - ttD(t);
const tortTree = {
  pose: (t) => ({ t, walk: 0.08 + ttD(t) / (TWALK * TST), walkAmt: TT.reduce((a, [t0, t1]) => a + gaitAmt(t, t0, t1, 0.6), 0), smile: 0.7,
    lookUp: 0.3 * hold(t, 178.0, 188.2, 0.5), headTurn: -0.25 * hold(t, 178.0, 184.6, 0.5), kind: 0.9 * hold(t, WORD.saw, 192, 0.6),
    happy: 0.3 * hold(t, 181.0, 184.2, 0.5), hum: 0.7 * hold(t, WORD.slow2, 193, 0.4), mouth: tortTalk(t) * 0.8 }),
  root: (t) => { const x = ttX(t); return { x, y: TREE.groundAt(x) + 4, s: TST, face: 1 }; },
};
// late: the bee lands on his nose; cross-eyed; Wha? the low sun; panic; Here I come!
const WAKE = 196.0, SITUP = [WORD.wha, WORD.wha + 0.6], DASH = WORD.come + 0.05, DV = 1500, DA = DV / 0.6;
const dashD = (t) => { const d = t - DASH; return d <= 0 ? 0 : d < 0.6 ? 0.5 * DA * d * d : 0.5 * DA * 0.36 + DV * (d - 0.6); };
function hareWakePose(t) {
  const sit = sm(t, SITUP[0], SITUP[1]);
  return {
    t, lie: 1 - sit, sit: sit * (1 - sm(t, 206.3, 206.9)), upright: hold(t, 206.5, DASH, 0.35) * (1 - sm(t, WORD.legs - 0.1, WORD.legs + 0.2)),
    sleep: 1 - sm(t, WAKE, WAKE + 0.5), snore: 0.6 * (1 - sm(t, WAKE - 1.6, WAKE)), earsFlop: 1 - sm(t, WAKE - 0.4, WAKE + 0.3) * 0.75 - 0.25 * sm(t, SITUP[0], SITUP[1]),
    twitch: hold(t, WAKE - 0.4, 199.4, 0.2), cross: hold(t, WAKE + 0.35, 199.4, 0.25),
    gasp: phase(t, WORD.wha - 0.05, 0.8), lookUp: 0.55 * hold(t, WORD.sunMoved, 202.0, 0.4),
    scratch: hold(t, WORD.low, 203.7, 0.3), worry: 0.6 * hold(t, WORD.where, 206.0, 0.3) + hold(t, 206.0, 212, 0.3),
    lookBack: 0.85 * hold(t, WORD.where + 0.1, 205.3, 0.3), headTurn: 0.6 * wig(t, WORD.ohno, 208.3, 9),
    spin: hold(t, WORD.legs - 0.05, DASH, 0.15), spinRate: 3.2,
    run: 0.12 + dashD(t) / (RUN * HST), runAmt: sm(t, DASH - 0.05, DASH + 0.12),
    mouth: hareTalk(t),
  };
}
const hareWake = { pose: hareWakePose, root: (t) => ({ x: TH.x - dashD(t), y: TH.y + 10 * sm(t, DASH, DASH + 0.6), s: HST, face: 1 }) };
const BEE = [194.0, 195.9, 199.55, 200.6];
function treeShot(mood, cams, actors, o = {}) {
  return (g, t) => {
    S.paperBg(g);
    drawTree(g, t, cams(t), mood, { actors: (h) => lit(h, mood, (q) => actors(q, t)), bee: o.bee ? o.bee(t) : null, after: o.after ? (h) => o.after(h, t) : null });
  };
}
const NAPC = (z = 2.1) => V(TREE.pillow.x + 90, TH.y, z, 760);
const camTreeNoon = (t) => camPath(t, view(1040, 520, 1.0), [
  [139.4, 142.8, view(1060, 500, 1.04)],                         // the sun was warm, the bees were buzzing
  [143.0, 145.8, view(1150, 470, 1.1)],                          // there stood a big shady tree
  [145.6, 149.4, V(TH.x + 40, TH.y, 1.6, 790)],                  // with a fluffy dandelion just right for a pillow
  [150.3, 152.4, V(TH.x - 10, TH.y, 1.95, 790)],                 // maybe just a tiny little nap
  { cut: 156.0, v: NAPC(2.1) },                                  // n14 rested his head... snoring... a whistling snore
  [158.0, 165.0, NAPC(2.35)],
  { cut: 175.15, v: V(1100, 850, 1.25, 790) },                   // n17 under the shady tree... fast asleep
  [175.4, 179.6, V(1040, 850, 1.4, 790)],
  { cut: 180.65, v: NAPC(2.3) },                                 // ...with his ears flopped over his eyes
  { cut: 184.8, v: V(1000, 846, 1.65, 780) },                    // t05 Sleep well, Hare. I'll just keep going.
  [186.8, 192.8, V(960, 846, 1.5, 780)],
]);
const camTreeLate = (t) => camPath(t, NAPC(2.0), [
  [193.2, 196.0, NAPC(2.25)],                                    // a bumblebee landed right on the tip of his nose
  { cut: 199.35, v: V(TH.x + 40, TH.y, 1.75, 780) },             // Wha?
  { cut: 200.35, v: V(700, 814, 1.25, 770) },                    // who moved the sun? why is it so low?
  [200.5, 202.1, V(680, 814, 1.32, 770)],
  { cut: 202.15, v: V(TH.x + 20, TH.y, 1.95, 780) },
  [204.4, 205.8, V(TH.x + 10, TH.y, 2.1, 780)],                  // where's the tortoise?
  { cut: 206.1, v: V(TH.x - 60, TH.y, 1.55, 790) },              // oh no, no, no! wait for me, legs! here I come!
  [209.0, 210.8, V(TH.x - 90, TH.y, 1.7, 790)],
]);
const drawTreeNoon = treeShot('noon', camTreeNoon, (g, t) => {
  drawCast(g, t, [hareItem(hareNap, t, 139, t > NAP_HOP[0] - 0.2), tortItem(tortTree, t, 173, t > 174.5)]);
}, {
  after: (g, t) => {
    if (t > 159 && t < 196) {
      const m = R.hare.mouthAt(hareNap.pose, t, oOf(hareNap, t, 139));
      whistle(g, t, m.x - 6, m.y - 4, 0.9 * sm(t, WORD.whistling - 0.3, WORD.whistling + 0.5), 1.1);
      zzz(g, t, m.x + 10, m.y - 70, 160.0, 1e9);
    }
  },
});
const drawTreeLate = treeShot('late', camTreeLate, (g, t) => {
  if (t > DASH) dust(g, t, (tk) => { const r = hareWake.root(tk); return { x: r.x + 60 * HST, y: r.y }; }, DASH + 0.2, 213, 1.1);
  drawCast(g, t, [hareItem(hareWake, t, 190, hareWake.root(t).x > -300)]);
}, {
  bee: (t) => {
    if (t < BEE[0] || t > BEE[3]) return null;
    const n = R.hare.noseAt(hareWake.pose, Math.min(t, BEE[2]), oOf(hareWake, Math.min(t, BEE[2]), 190));
    return { x: n.x - 2, y: n.y - 4, k: sm(t, BEE[0], BEE[1]) * (1 - sm(t, BEE[2], BEE[3])), s: 1.1 };
  },
  after: (g, t) => { if (t < WAKE) { const m = R.hare.mouthAt(hareWake.pose, t, oOf(hareWake, t, 190)); zzz(g, t, m.x + 10, m.y - 70, 160, WAKE - 0.5); } },
});

// ================================================================ GOODNIGHT: the nook and the burrow
const NT = NOOK.tortoise, BH = BURROW.hare;
const tortNook = { pose: (t) => ({ t, smile: 0.75, kind: 0.6, sleepy: hold(t, 289.0, 292.4, 0.6), tuck: sm(t, 290.3, 292.5), sleep: sm(t, 291.8, 293.8) }), root: () => ({ x: NT.x, y: NT.y, s: NT.s, face: 1 }) };
const hareBurrow = { pose: (t) => ({ t, lie: 1 - sm(t, 297.6, 299.6), curl: sm(t, 297.6, 299.6), sleepy: 0.8 * (1 - sm(t, 298.4, 300.2)), sleep: sm(t, 298.4, 300.2), happy: 0.5 * (1 - sm(t, 298, 299)), smile: 1 }), root: () => ({ x: BH.x, y: BH.y, s: BH.s, face: 1 }) };
function nookShot(mood, cams, appear = 306.6) {
  return (g, t) => { S.paperBg(g); drawNook(g, t, cams(t), mood, { starsAppear: appear, fireflies: 14, sleeper: (h) => drawTort(h, tortNook, t, 287) }); };
}
function burrowShot(mood, cams, appear = 306.6) {
  return (g, t) => { S.paperBg(g); drawBurrow(g, t, cams(t), mood, { starsAppear: appear, fireflies: 14, sleeper: (h) => drawHare(h, hareBurrow, t, 294, false),
    after: (h) => { if (mood === 'night') zzz(h, t, BH.x + 30, BH.y - 150, 300, 1e9); } }); };
}
const NK = (z, dy = 0) => V(NT.x - 20, NT.y + dy, z, 760);
const BU = (z, dy = 0) => V(BH.x, BH.y + dy, z, 780);

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n32'), END = S.TL.duration;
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
    R.hare = makeHare3(2, 7); R.tort = makeTortoise3(2, 3);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false); ABUF = canvas(W, H, false);
    // where the tortoise stops so that his stretched nose reaches the ladybird on the clover
    { const n = R.tort.noseAt(() => ({ t: 0, stretch: 0.95, life: 0 }), 0, { x: 0, y: 0, scale: TSM, face: 1 }); TSTOP = MEADOW.ladybird.x + 10 - n.x; }
    // his nose ahead of his root on the race green; when the daisy chain parts (his nose well through it)
    { const n = R.tort.noseAt(() => ({ t: 0, walkAmt: 0, life: 0 }), 0, { x: 0, y: 0, scale: TSR, face: 1 }); NOSEX = n.x; FT_X0 = RIBX - NOSEX + 70;
      for (let t = 221.5; t < 228; t += 0.02) if (ftX(t) + NOSEX < RIBX - 40) { BREAK = t; break; } }
    console.warn('[story] spots', JSON.stringify({ TSTOP: TSTOP | 0, NOSEX: NOSEX | 0, BREAK: +BREAK.toFixed(2), ladybird: [MEADOW.ladybird.x | 0, MEADOW.ladybird.y | 0], hareSpot: MH.spot, back0: MH_BACK_X0 | 0 }));
    const drawMeadowA = (g, t) => drawMeadowShot(g, t, camMeadowA(t));
    const drawMeadowB = (g, t) => drawMeadowShot(g, t, camMeadowB(t));
    const drawMeadowC = (g, t) => drawMeadowShot(g, t, camMeadowC(t));
    const drawMeadowSunset = (g, t) => drawMeadowShot(g, t, camPath(t, view(960, 500, 1.03), [[284.4, 290.4, view(1000, 480, 1.1)]]), 'sunset');
    const drawStartShot = (g, t) => drawStart(g, t, camStartA(t));
    const drawAwayShot = (g, t) => drawAway(g, t, camAway(t));
    const drawFinishShot = (g, t) => drawFinish(g, t, camFinish(t));
    SHOTS = [
      [0, drawTitle],
      [6.6, drawMeadowA, 1.8],
      [32.35, drawMeadowB, 1.4],
      [53.3, drawMeadowC, 1.2],
      [91.1, drawStartShot, 1.6],
      [112.25, drawPathDash1, 0],
      [115.55, drawAwayShot, 0],
      [132.75, drawPathLook, 0],
      [139.1, drawTreeNoon, 1.6],
      [165.85, drawPathPlod, 1.4],
      [175.1, drawTreeNoon, 1.4],
      [192.85, drawTreeLate, 1.8],
      [212.2, drawPathDash2, 0],
      [218.1, drawFinishShot, 1.2],
      [273.2, drawPathHome, 1.8],
      [284.3, drawMeadowSunset, 2.2],
      [289.3, nookShot('sunset', (t) => camPath(t, NK(1.45), [[289.6, 295.6, NK(1.75)]])), 1.8],
      [296.0, burrowShot('sunset', (t) => camPath(t, BU(1.4), [[296.3, 305.6, BU(1.7)]])), 1.8],
      [306.5, nookShot('night', (t) => camPath(t, view(960, 500, 1.04), [[306.6, 309.6, view(980, 520, 1.1)]])), 2.0],
      [309.2, burrowShot('night', (t) => camPath(t, view(960, 520, 1.05), [[309.3, 312.0, view(940, 540, 1.12)]])), 1.6],
      [311.4, nookShot('night', (t) => camPath(t, NK(1.5), [[311.5, 316.4, NK(1.8)]])), 1.6],
      [315.8, burrowShot('night', (t) => camPath(t, BU(1.55), [[316.0, 360, BU(1.85, -10)]])), 2.0],
      [358, nookShot('night', (t) => camPath(t, NK(1.8), [[358, 402, view(980, 500, 1.15)]])), 6.0],
      [398, burrowShot('night', (t) => camPath(t, view(960, 520, 1.12), [[398, 442, BU(1.7)]])), 6.0],
      [438, nookShot('night', (t) => camPath(t, view(1000, 500, 1.1), [[438, 482, NK(1.65)]])), 6.0],
      [476, burrowShot('night', (t) => camPath(t, BU(1.75), [[476, 512, view(960, 500, 1.15)]])), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
