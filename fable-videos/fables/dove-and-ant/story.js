// The Dove and the Ant: shots, camera, timing and acting (dove3 Dulcie, ant3 Pip with look PIP, fox3 Rufus at ~0.72) on
// the painted sets of scene.js (STREAM wide, EDGE and MEADOW at ant scale, HOME, NEST).
//
// Same architecture as fables/north-wind-and-sun/story.js: the cast are rigs drawn with drawAt (follow-through) from a
// pose FUNCTION of time, so every number eases and nothing pops; each place is one continuous performance and the shots
// are cameras on it, eased, cut or dissolved. Gaits are distance-driven (walk = distance / STRIDE), so feet stay planted.
// Mouths follow the voice envelopes (dove d*, ant a*, fox f*). Beat times come from build/dove-and-ant/timeline.json
// (24 Hz speech runs; the word times used are noted beside the beats).
//
// TWO SCALES: Pip is ~4 px in the wide shots, so all her beats are on the macro sets (EDGE: the pebble and the water,
// MEADOW: the clover and Rufus's paw, HOME). Where she must share a wide frame with Dulcie (the thank-you two-shot and the
// lesson) she is drawn at a modest storybook cheat (PIP_CHEAT).
// FACING: ant3 / fox3 face LEFT as drawn (mirror m: -1 faces right; Pip's turnarounds use `turn` so nothing pops);
// dove3 mirrors herself from pose.face (-1 = facing RIGHT). Downstream is to the RIGHT; Pip's home (the roots) is LEFT;
// Rufus comes from the RIGHT, toward the tree.
import { W, H, canvas, clamp, lerp, span } from '../../engine/watercolor.js';
import { cam, makeStage, zzz } from '../../engine/stage.js';
import { makeAnt3, PIP, drawAntBed } from '../../engine/characters/ant3.js';
import { makeDove3, drawLeaf, leafFall, takeoffLift, landDrop } from '../../engine/characters/dove3.js';
import { makeFox3, drawNet } from '../../engine/characters/fox3.js';
import * as SC from './scene.js';
const { view, STREAM: ST, EDGE: ED, MEADOW: ME, HOME: HO, NEST: NE } = SC;

let S;
const R = {};
const dTalk = (t) => S.talk(['d01', 'd02', 'd03', 'd04'], t);
const aTalk = (t) => S.talk(['a01', 'a02', 'a03', 'a04', 'a05', 'a06'], t);
const fTalk = (t) => S.talk(['f01', 'f02', 'f03'], t);

// ---------------------------------------------------------------- timing helpers (as north-wind-and-sun)
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const sm = (t, a, b) => s5((t - a) / (b - a));
const bump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));
const hold = (t, a, b, r = 0.4) => bump(t, a - r, a, b, b + r);
const phase = (t, a, len) => { const u = (t - a) / len; return u > 0 && u < 1 ? u : u >= 1 ? 1 : 0; };
const ph01 = (t, a, len) => { const u = (t - a) / len; return u > 0 && u < 1 ? u : 0; };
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
// a camera on (cx, ground gy) at zoom z, with that ground at screen y sy (faces stay clear of the caption band)
const V = (cx, gy, z, sy = 790) => view(cx, gy - (sy - 540) / z, z);
const HV = (v, dz = 1, dx = 0, dy = 0) => view(v.cx + dx, v.cy + dy, v.z * dz);
// distance 0 -> D over [t0, t1], easing in over the fraction ai and out over ao
function travel(t, t0, t1, D, ai = 0.25, ao = 0.25) {
  const u = clamp((t - t0) / (t1 - t0)), area = 1 - ai / 2 - ao / 2;
  let s;
  if (ai > 0 && u < ai) s = u * u / (2 * ai);
  else if (u < 1 - ao || ao <= 0) s = ai / 2 + (Math.min(u, 1) - ai);
  else { const r = 1 - u; s = area - r * r / (2 * ao); }
  return D * s / area;
}
const gaitAmt = (t, t0, t1, out = 0.35) => bump(t, t0 - 0.12, t0 + 0.12, t1, t1 + out);
const bez = (p, k) => { const u = 1 - k; return { x: u * u * u * p[0][0] + 3 * u * u * k * p[1][0] + 3 * u * k * k * p[2][0] + k * k * k * p[3][0], y: u * u * u * p[0][1] + 3 * u * u * k * p[1][1] + 3 * u * k * k * p[2][1] + k * k * k * p[3][1] }; };

// ---------------------------------------------------------------- drawing the cast
// A = { pose(t), root(t) -> {x, y, s, m (mirror: -1 faces right, ant / fox only), rot} }
function drawRig(g, rig, A, t, since, o = {}) {
  const r = A.root(t);
  g.save(); g.translate(r.x, r.y); if (r.rot) g.rotate(r.rot); g.scale(r.s * (r.m || 1), r.s);
  if (o.shadow && rig.shadow) rig.shadow(g, A.pose(t));
  rig.drawAt(g, A.pose, t, { since });
  g.restore();
}
const item = (rig, A, t, since, on = true, o = {}) => ({ on, y: on ? (o.y ?? A.root(t).y) : 0, draw: (g) => drawRig(g, rig, A, t, since, o) });
function drawCast(g, list) { list.filter((a) => a && a.on).sort((a, b) => a.y - b.y).forEach((a) => a.draw(g)); }
const PIP_CHEAT = 0.2;    // Pip in the wide two-shots (~43 px tall in the world; the true ratio would be ~4 px)

// ================================================================ TITLE CARD (0 .. 6.6)
const titleD = (t) => ({ t, face: -1, coo: 0.6, happy: 0.3 * bump(t, 2.4, 2.8, 4.4, 5.0) });
const titleA = (t) => ({ t, wave: bump(t, 2.3, 2.7, 4.6, 5.2), happy: 0.5 * bump(t, 2.4, 2.8, 4.4, 5.0), smile: 0.85 });
const titleF = (t) => ({ t, upright: 0, smug: 0.4, tailLift: 0.2, headTurn: -0.3 });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(200,230,200,0.10)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = '#4a3226';
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '110px "Fell"'; g.fillText('The Dove', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Ant', 960, 360 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 445);
  g.restore();
  const up = (1 - s5(span(t, 0.2, 1.6))) * 460, up2 = (1 - s5(span(t, 0.5, 1.9))) * 460;
  g.save(); g.translate(1430, 900 + up2); g.scale(0.8, 0.8); R.fox.shadow(g, titleF(t)); R.fox.drawAt(g, titleF, t, { since: 0 }); g.restore();
  g.save(); g.translate(760, 860 + up); g.scale(1.05, 1.05); R.dove.drawAt(g, titleD, t, { since: 0 }); g.restore();
  g.save(); g.translate(1010, 900 + up); g.scale(-0.75, 0.75); R.ant.shadow(g, titleA(t)); R.ant.drawAt(g, titleA, t, { since: 0 }); g.restore();
}

// ================================================================ s1 THE STREAM, morning (wide): 5.6 .. 17.6
const DOV = ST.dove;
let PLUCK = { x: -170, y: -90 };
const doveBranch = (extra) => ({ pose: (t) => ({ t, face: DOV.face, ...extra(t) }), root: () => ({ x: DOV.x, y: DOV.y, s: DOV.s }) });
const doveMorning = doveBranch((t) => ({ coo: 0.8, happy: 0.2 * hold(t, 10, 13, 0.6) }));
const shotStream1 = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, view(960, 520, 1.02), [[7.5, 16.8, V(1060, 800, 1.7, 760)]]);
  SC.drawStream(g, t, c, 'morning', { camX: 10 * Math.sin(t * 0.1), actors: (h) => drawRig(h, R.dove, doveMorning, t, 5) });
};

// ================================================================ s1 THE WATER'S EDGE, morning (macro): 16.6 .. 63.6
const ES = ED.s;
const P1 = { x0: 420, x1: 0, w: [16.6, 24.4], w2: [37.6, 40.0], lean: [40.0, 44.6], fall: [44.65, 45.35] };
let P1_D = 0, P1_D2 = 0, SWIM_X = ED.swim.x;
const edgeY = (x) => ED.pebbleTop(x) + 4;
const p1X = (t) => t < P1.w2[0] ? P1.x0 + travel(t, P1.w[0] - 1.2, P1.w[1], P1_D, 0.15, 0.3) * ES : P1.x1 + travel(t, P1.w2[0], P1.w2[1], P1_D2, 0.3, 0.4) * ES;
// in the water: she drifts slowly downstream and, at "round and round", bobs round a little circle
const swimX = (t) => SWIM_X - 2 * (t - P1.fall[1]) + 40 * Math.sin((t - 58.4) * 1.3) * hold(t, 58.4, 63.4, 0.8);
const pipFall = (t) => {
  const u = s5(span(t, P1.fall[0], P1.fall[1])), a = { x: ED.lean.x + 20, y: edgeY(ED.lean.x) }, sw = ED.swimRoot(SWIM_X, t, ES);
  return { x: lerp(a.x, sw.x, u), y: lerp(a.y, sw.y, u) - 140 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.3), rot: 2.2 * u * (1 - u) + sw.a * u };
};
const pipEdge1 = {
  pose: (t) => {
    const inW = t >= P1.fall[1], walking = t < P1.w2[0];
    const D = walking ? travel(t, P1.w[0] - 1.2, P1.w[1], P1_D, 0.15, 0.3) : P1_D + travel(t, P1.w2[0], P1.w2[1], P1_D2, 0.3, 0.4);
    return { t, walk: D / R.ant.STRIDE, walkAmt: walking ? gaitAmt(t, P1.w[0] - 1.3, P1.w[1]) : gaitAmt(t, P1.w2[0], P1.w2[1]),
      happy: 0.5 * hold(t, 22.8, 26.0, 0.4) + 0.6 * hold(t, 35.0, 36.6, 0.3), smile: 0.75,
      turn: 0.45 * hold(t, 22.9, 27.8, 0.6), headRoll: 0.12 * Math.sin(t * 3) * hold(t, 26.1, 28.4, 0.3),
      puff: 0.8 * hold(t, 29.4, 30.9, 0.3), laugh: 0.45 * hold(t, 35.0, 36.5, 0.3), relax: 0.4 * hold(t, 31.2, 34.6, 0.4),
      leanOver: inW ? 0 : lerp(0.35, 1, sm(t, 41.6, 43.6)) * sm(t, P1.lean[0] - 0.3, P1.lean[0] + 0.8),
      surprise: hold(t, 44.2, 45.6, 0.2),
      swim: inW ? 1 : sm(t, P1.fall[0], P1.fall[1]), worry: inW ? 0.6 + 0.4 * hold(t, 50.7, 57.6, 0.5) : 0,
      mouth: aTalk(t) };
  },
  root: (t) => {
    if (t >= P1.fall[1]) { const p = ED.swimRoot(swimX(t), t, ES); return { x: p.x, y: p.y, s: ES, m: -1, rot: p.a + 0.08 * Math.sin(t * 2.3) }; }
    if (t >= P1.fall[0]) { const p = pipFall(t); return { x: p.x, y: p.y, s: ES, m: -1, rot: -p.rot }; }
    const x = p1X(t); return { x, y: edgeY(x), s: ES, m: -1, rot: 0.25 * Math.atan(ED.pebbleTop(x + 6) - ED.pebbleTop(x - 6)) / 1.2 };
  },
};
// the splash: a crown of droplets and a spreading ring where she lands
function splash(g, t, x, t0, k = 1) {
  const u = (t - t0) / 1.1; if (u <= 0 || u >= 1) return;
  const y0 = ED.waterY(x, t);
  g.save(); g.fillStyle = `rgba(245,252,255,${0.9 * (1 - u)})`; g.strokeStyle = `rgba(60,110,140,${0.5 * (1 - u)})`; g.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.12 + 0.76 * i / 11), v = (220 + 60 * ((i * 7) % 3)) * k;
    const px = x + Math.cos(a) * v * u * 0.8, py = y0 + Math.sin(a) * v * u + 520 * u * u; if (py > y0 + 4) continue;
    g.beginPath(); g.ellipse(px, py, 7 * k, 9 * k, a, 0, 7); g.fill(); g.stroke(); }
  g.strokeStyle = `rgba(250,255,255,${0.8 * (1 - u)})`; g.lineWidth = 3;
  for (const d of [0, 0.25]) { const v = clamp(u - d); if (v <= 0) continue; g.beginPath(); g.ellipse(x, y0 + 4, 40 + 190 * v, 10 + 26 * v, 0, 0, 7); g.stroke(); }
  g.restore();
}
const shotEdge1 = (g, t) => {
  S.paperBg(g);
  const px = (tt) => (tt < P1.fall[0] ? p1X(tt) : swimX(tt));
  const c = camPath(t, view(760, 560, 1.15), [[17.2, 23.8, (tt) => V(px(tt) + 40, edgeY(px(tt)), 1.45, 740)],
    [23.6, 25.0, (tt) => V(p1X(tt) + 10, edgeY(p1X(tt)), 2.1, 760)], [36.6, 38.6, (tt) => V(p1X(tt) + 120, edgeY(p1X(tt)), 1.6, 760)],
    [41.0, 43.8, V(940, edgeY(900), 1.9, 740)], [44.5, 46.0, (tt) => V(swimX(tt) - 120, ED.waterY(1160, 0) + 50, 1.5, 700)],
    [49.6, 52.0, (tt) => V(swimX(tt), ED.waterY(1160, 0) + 50, 1.95, 700)], [57.6, 60.0, (tt) => V(swimX(tt) - 40, ED.waterY(1160, 0) + 50, 1.5, 680)]]);
  SC.drawEdge(g, t, c, 'morning', { actors: (h) => drawRig(h, R.ant, pipEdge1, t, 16, { shadow: t < P1.fall[0] - 0.1 }), onWater: (h) => splash(h, t, SWIM_X, P1.fall[1] - 0.05) });
};

// ================================================================ s2 THE STREAM, bright: Dulcie hears, plucks a leaf: 63.6 .. 93.7
const LEAF_GO = 89.0, LEAF_DOWN = 93.4, PL = 85.7;
const doveLeaf = doveBranch((t) => ({ coo: 0.8 * (1 - sm(t, 73.6, 74.4)), happy: 0.4 * hold(t, 67.5, 71.0, 0.5),
  peep: hold(t, 74.4, 84.6, 0.5) + 0.8 * hold(t, 88.9, 94, 0.4), surprise: hold(t, 74.3, 76.0, 0.3) + 0.6 * hold(t, 79.2, 80.8, 0.3),
  worry: 0.7 * hold(t, 76.0, 84.0, 0.4), kind: 0.6 * hold(t, 81.6, 83.8, 0.3),
  pluck: ph01(t, PL, 1.1), aimX: PLUCK.x, aimY: PLUCK.y, leaf: t >= PL + 0.47 && t < LEAF_GO, mouth: dTalk(t) }));
let LEAF0 = { x: 900, y: 400, rot: 0 };
const leafWide = (t) => leafFall(span(t, LEAF_GO, LEAF_DOWN), LEAF0, ST.leafLand, { swing: 45, swings: 3 });
// Pip in the wide: a speck bobbing beside where the leaf comes down (clipped at the surface: her legs are under the water)
function pipSpeck(h, t, x, y, k = 1) {
  if (k <= 0) return;
  h.save(); h.beginPath(); h.rect(x - 60, y - 80, 120, 80 + 1.5); h.clip();
  drawRig(h, R.ant, { pose: (tt) => ({ t: tt, swim: 1, worry: 1 }), root: (tt) => ({ x, y: y + 9 + 1.5 * Math.sin(tt * 2.2), s: 0.16, m: -1 }) }, t, 60);
  h.restore();
}
const shotLeaf = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, HV(ST.view.dove, 0.92, 0, -80), [[64.2, 72.0, HV(ST.view.dove, 1.02, 0, -80)], [74.2, 76.0, HV(ST.view.dove, 1.12, 30, -50)],
    [84.6, 86.0, HV(ST.view.dove, 1.0, 20, -70)], [89.0, 92.6, view(1010, 560, 1.32)]]);
  SC.drawStream(g, t, c, 'bright', { actors: (h) => {
    drawRig(h, R.dove, doveLeaf, t, 63);
    pipSpeck(h, t, ST.leafLand.x + 46, ST.leafLand.y + 2, 1);
    if (t >= LEAF_GO) { const p = leafWide(t); drawLeaf(h, p.x, p.y, p.rot, DOV.s, { flat: 0.75 * sm(t, LEAF_DOWN - 0.3, LEAF_DOWN) }); }
  } });
};

// ================================================================ s2 THE WATER'S EDGE, bright: aboard, ashore: 93.5 .. 114.6, 120.4 .. 130
const LS = ED.leafS;
const Q = { land: 95.0, scr: [95.4, 97.0], ride: [97.2, 102.6], off: [102.7, 103.5], shake: [120.9, 124.6], turn: [124.4, 125.1], home: [125.2, 130.4] };
const PIP_SW = 1300, LEAF_X0 = PIP_SW + 190, LEAF_X1 = 1090, DECK = -70;   // Pip sits DECK px behind the leaf's centre
let BANK = { x: 960, y: 700 }, HOME_D = 0;
const leafX = (t) => LEAF_X0 + (LEAF_X1 - LEAF_X0) * travel(t, Q.ride[0], Q.ride[1], 1, 0.2, 0.35) + (t < Q.ride[0] ? 4 * Math.sin(t * 1.3) : 0);
const leafFall2 = (t) => leafFall(span(t, 93.5, Q.land), { x: LEAF_X0 + 150, y: 120, rot: -1.2 }, { x: LEAF_X0, y: ED.waterY(LEAF_X0, Q.land) - 10 }, { swing: 70, swings: 1.5 });
const goHomeX = (t) => BANK.x - travel(t, Q.home[0], Q.home[1], HOME_D, 0.2, 0) * ES;
const pipEdge2 = {
  pose: (t) => {
    const ashore = t >= Q.off[0], onLeaf = t >= Q.scr[1] && !ashore, homeD = travel(t, Q.home[0], Q.home[1], HOME_D, 0.2, 0);
    return { t, swim: 1 - sm(t, Q.scr[0], Q.scr[1] - 0.3), scramble: bump(t, Q.scr[0] - 0.2, Q.scr[0] + 0.3, Q.scr[1] - 0.4, Q.scr[1] + 0.2),
      worry: 0.8 * (1 - sm(t, 95.0, 96.4)), surprise: hold(t, 94.4, 95.4, 0.2),
      happy: onLeaf ? 0.4 + 0.5 * hold(t, 98.0, 100.6, 0.4) : ashore ? 0.6 * hold(t, 104.0, 106.2, 0.3) + 0.7 * hold(t, 115.0, 120.2, 0.4) : 0,
      laugh: 0.6 * hold(t, 104.3, 106.0, 0.3), kind: 0.7 * hold(t, 106.8, 114.6, 0.4), sit: onLeaf ? 0.5 * hold(t, 98.2, 102.0, 0.5) : 0,
      lookUp: 0.9 * hold(t, 106.6, 114.6, 0.5) + 0.8 * hold(t, 115.0, 120.3, 0.3), wave: hold(t, 109.0, 112.8, 0.4), waveRate: 1.6,
      hop: ph01(t, Q.off[0] - 0.1, 0.6),
      shake: hold(t, Q.shake[0], Q.shake[1], 0.25), turn: t < Q.turn[0] ? 1 : 1 - sm(t, Q.turn[0], Q.turn[1]),
      walk: homeD / R.ant.STRIDE, walkAmt: gaitAmt(t, Q.home[0], Q.home[1] + 5), run: 0.4 * sm(t, Q.home[0], Q.home[0] + 1),
      mouth: aTalk(t) };
  },
  root: (t) => {
    const ashore = t >= Q.off[0];
    if (ashore) {
      const x = t < Q.off[1] ? lerp(leafX(Q.off[0]) + DECK, BANK.x, s5(span(t, Q.off[0], Q.off[1]))) : goHomeX(t);
      const yb = x > 952 ? lerp(ED.waterY(x, t) - 8, BANK.y, s5(span(t, Q.off[0], Q.off[1]))) : Math.min(BANK.y, edgeY(x));
      return { x, y: yb - (t < Q.off[1] ? 60 * Math.sin(Math.PI * span(t, Q.off[0], Q.off[1])) : 0), s: ES, m: 1 };
    }
    const lx = leafX(t), P = ED.leafAt(lx, t), sw = ED.swimRoot(PIP_SW + 24 * Math.sin(t * 0.6) * (1 - sm(t, 94, 95)) - 3 * (Math.min(t, Q.scr[0]) - 93.5), t, ES);
    const k = s5(span(t, Q.scr[0], Q.scr[1])), b = ED.bob(lx + DECK, t);
    return { x: lerp(sw.x, lx + DECK, k), y: lerp(sw.y, P.deck, k), s: ES, m: 1, rot: lerp(sw.a, b.a, k) };
  },
};
const edge2Water = (h, t) => {
  if (t < Q.land) { const p = leafFall2(t); drawLeaf(h, p.x, p.y, p.rot, LS, { flat: 0 }); }
  else { const P = ED.leafAt(leafX(t), t); drawLeaf(h, P.x, P.y, P.rot, P.s, { flat: P.flat * sm(t, Q.land, Q.land + 0.25) }); }
  splash(h, t, LEAF_X0, Q.land, 0.5);
};
const shotEdge2 = (g, t) => {
  S.paperBg(g);
  const onWater = (h) => { edge2Water(h, t); if (t >= Q.scr[0] + 0.7 && t < Q.off[0]) drawRig(h, R.ant, pipEdge2, t, 93); };
  const actors = (h) => { if (t < Q.scr[0] + 0.7 || t >= Q.off[0]) drawRig(h, R.ant, pipEdge2, t, 93, { shadow: t >= Q.off[1] }); };
  const wy = ED.waterY(1200, 0);
  const c = camPath(t, V(PIP_SW + 80, wy + 50, 1.55, 690), [[95.4, 98.0, V(LEAF_X0 - 40, wy, 1.45, 700)],
    [97.8, 102.6, (tt) => V(leafX(tt) + 40, wy, 1.45, 700)], [103.2, 105.0, V(BANK.x + 60, BANK.y, 1.9, 770)], [106.6, 108.6, V(BANK.x + 80, BANK.y, 1.6, 800)]]);
  SC.drawEdge(g, t, c, 'bright', { actors, onWater });
};
const shotEdge3 = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, V(BANK.x + 40, BANK.y, 1.8, 780), [[124.8, 128.6, V(620, edgeY(600), 1.2, 700)]]);
  SC.drawEdge(g, t, c, 'bright', { actors: (h) => drawRig(h, R.ant, pipEdge2, t, 120, { shadow: true }) });
};
// d02: Dulcie answers from the branch
const doveThanks = doveBranch((t) => ({ peep: 0.9, kind: 0.8, happy: 0.4 * hold(t, 117.2, 119.9, 0.3), mouth: dTalk(t) }));
const shotDove2 = (g, t) => { S.paperBg(g); SC.drawStream(g, t, camPath(t, HV(ST.view.dove, 1.1, 20, -60), [[114.6, 120.4, HV(ST.view.dove, 1.18, 20, -55)]]), 'bright', { actors: (h) => drawRig(h, R.dove, doveThanks, t, 114) }); };

// ================================================================ s3 THE FOX (wide): 129.6 .. 171.2, 197.4 .. 220.6
const FS = ST.fox.s;
const FX = { x0: 2120, stops: [[137.6, 149.6, 1600], [151.2, 155.0, 1480], [163.2, 166.2, 1340]], admire: [166.6, 170.4], ouch: [197.6, 207.0], fling: 207.2, hopAbout: [202.6, 206.6] };
let FX_X = [], FX_D = [];
let FOXY = null;
const foxY = (x) => { if (!FOXY) { FOXY = []; for (let u = 0; u <= 1; u += 0.002) FOXY.push(ST.foxPath(u)); } let b = FOXY[0]; for (const p of FOXY) if (Math.abs(p.x - x) < Math.abs(b.x - x)) b = p; return b.y; };
const foxD = (t) => { let d = 0; FX.stops.forEach(([a, b], i) => { d += travel(t, a, b, FX_D[i], 0.3, 0.35); }); return d; };
const foxX = (t) => FX.x0 - foxD(t) * FS + 34 * Math.sin((t - FX.hopAbout[0]) * 1.6) * hold(t, FX.hopAbout[0], FX.hopAbout[1], 0.5);
const foxWalkAmt = (t) => Math.max(...FX.stops.map(([a, b]) => gaitAmt(t, a, b)));
const SIT = [235.9, 237.4];
const foxPose = (t) => ({ t, walk: foxD(t) / R.fox.STRIDE, walkAmt: foxWalkAmt(t), sneak: 1 - sm(t, 197.5, 198.0),
  holdNet: t < FX.fling + 0.95 ? 1 : 0, fling: phase(t, FX.fling, 0.9),
  upright: 1 - sm(t, 218.0, 219.4), smug: 0.7 * hold(t, 141.6, 149.6, 0.5) + 0.8 * hold(t, 152.8, 162.4, 0.4), happy: 0.5 * hold(t, 157.7, 159.7, 0.3),
  tailLift: 0.35 * hold(t, 146.0, 150.2, 0.5) + 0.3 * hold(t, 160, 162.4, 0.4),
  admire: hold(t, 160.6, 162.4, 0.3) + hold(t, FX.admire[0], FX.admire[1], 0.4) + hold(t, 251.4, 253.8, 0.4),
  ouch: bump(t, 197.6, 197.85, 206.5, 207.0) + hold(t, 208.3, 213.6, 0.3), surprise: hold(t, 213.0, 216.5, 0.3) + 0.6 * hold(t, 207.2, 207.9, 0.15), netOwn: true,
  lookUp: 0.8 * hold(t, 213.2, 220.5, 0.5) + 0.7 * hold(t, 241.0, 253.0, 0.5),
  sit: sm(t, SIT[0], SIT[1]), rubToe: hold(t, 237.6, 241.0, 0.4), wistful: hold(t, 241.0, 246.2, 0.5) + 0.6 * hold(t, 247.0, 251.2, 0.4),
  kind: 0.6 * hold(t, 247.0, 251.2, 0.4), mouth: fTalk(t) });
const JUMP = [197.62, 198.22];   // 'Ow!': a jump straight up
const fox = { pose: foxPose, root: (t) => { const x = foxX(t); return { x, y: foxY(x) - 80 * Math.sin(Math.PI * span(t, JUMP[0], JUMP[1])), s: FS }; } };
// the bramble bush by the fox path, and the net: released at FL_REL (0.3 of the fling), it flies into the bush and
// hangs there, tangled in the branches (the rig stops drawing it at the release: netOwn)
const BUSHP = { x: 1060, y: 0, s: 0.85 };
const NREL = FX.fling + 0.3 * 0.9, NETLAND = FX.fling + 1.05;
let NET0 = null, NETW = null;
function netNow(t) {
  if (!NET0 || t < NREL) return null;
  const u = s5(span(t, NREL, NETLAND)), k = span(t, NREL, NETLAND);
  const c0 = [(NET0.x0 + NET0.x1) / 2, (NET0.y0 + NET0.y1) / 2], c1 = [(NETW.x0 + NETW.x1) / 2, (NETW.y0 + NETW.y1) / 2];
  const a0 = Math.atan2(NET0.y1 - NET0.y0, NET0.x1 - NET0.x0), a1 = Math.atan2(NETW.y1 - NETW.y0, NETW.x1 - NETW.x0) - 2 * Math.PI;
  const hl = Math.hypot(NETW.x1 - NETW.x0, NETW.y1 - NETW.y0) / 2, a = lerp(a0, a1, u) + 0.08 * Math.sin((t - NETLAND) * 5) * Math.exp(-(t - NETLAND) * 1.5) * (t > NETLAND ? 1 : 0);
  const cx = lerp(c0[0], c1[0], k), cy = lerp(c0[1], c1[1], k) - 230 * 4 * k * (1 - k);
  return { x0: cx - Math.cos(a) * hl, y0: cy - Math.sin(a) * hl, x1: cx + Math.cos(a) * hl, y1: cy + Math.sin(a) * hl, r: NETW.r, landed: t >= NETLAND, swing: 0.25 * Math.sin(t * 1.4) };
}
const netRest = (h, t) => {
  SC.drawBush(h, 'back', BUSHP.x, BUSHP.y, BUSHP.s);
  const n = netNow(t), dn = (q) => drawNet(h, q.x0, q.y0, q.x1, q.y1, q.r, { lying: 0.25, swing: q.swing });
  if (n && n.landed) dn(n);
  SC.drawBush(h, 'front', BUSHP.x, BUSHP.y, BUSHP.s);
  if (n && !n.landed) dn(n);
};
// the long grass parts round Rufus (the trodden fox path): to his knees while he sneaks, all of him from the Ow! on
const clearing = (t) => { const x = foxX(t), y = foxY(x); return { x0: x - 240, x1: x + 330, y: t < 197.4 ? y - 36 : y + 40 }; };
// Dulcie through the fox scenes: cooing, oblivious; the clap and away up into the sky (n14)
const TK = 212.5, FLY = [213.7, 219.6];
const doveFox = {
  pose: (t) => ({ t, face: DOV.face, coo: 0.8 * (1 - sm(t, 211.8, 212.4)), happy: 0.3 * hold(t, 132.0, 136.4, 0.5), surprise: hold(t, 197.8, 199.4, 0.3) + 0.5 * hold(t, 207.4, 208.6, 0.3),
    peep: 0.6 * hold(t, 198.4, 211.2, 0.6), takeoff: phase(t, TK, 1.25), fly: t >= TK + 1.25 ? 1 : 0, beat: (t - TK) * 3.2, glide: 0.3 * hold(t, 218, 221, 0.5), happyFly: 0, pitch: -0.2 * hold(t, 214, 219, 0.5) }),
  root: (t) => {
    const lift = takeoffLift(clamp((t - TK) / 1.25)) * 70;
    if (t < FLY[0]) return { x: DOV.x, y: DOV.y - lift, s: DOV.s };
    const p = bez([[DOV.x, DOV.y - 70], [DOV.x + 220, DOV.y - 200], [DOV.x + 600, DOV.y - 330], [DOV.x + 1100, -220]], s5(span(t, FLY[0], FLY[1])) * 0.6 + 0.4 * span(t, FLY[0], FLY[1]));
    return { x: p.x, y: p.y, s: DOV.s };
  },
};
const foxShot = (camf, since) => (g, t) => {
  S.paperBg(g);
  SC.drawStream(g, t, camf(t), 'bright', { clearing: t > 135 ? clearing(t) : null, actors: (h) => { netRest(h, t); drawRig(h, R.dove, doveFox, t, since); if (t > 135) drawRig(h, R.fox, fox, t, since, { shadow: true }); } });
};
// a MEDIUM on Rufus: all of him (~45% of the frame), his paws at screen y sy (700: Dulcie's branch stays out of the top)
const foxCam = (dz = 1, dx = 0, sy = 700) => (t) => { const x = foxX(t); return V(x - 40 + dx, foxY(x), 1.5 * dz, sy); };

// ================================================================ s3 THE MEADOW (macro): Pip watching, the run, the pinch: 171.2 .. 197.5
const MS = ME.s;
const RUN = { x0: 1740, t: [184.5, 191.6], hop: [191.6, 192.5], pinch: [194.6, 197.6] };
let TOE = { x: 600, y: 760 };
// keyed to the words: through the clover (188.7), over a twig (190.0 .. 190.8), onto the toe (191.2 .. 193)
let RUNK = [];
function runD(t) {   // x along the lane, a smooth monotone curve through the keys (Catmull-Rom on x)
  const K = RUNK; if (t <= K[0][0]) return K[0][1]; if (t >= K[K.length - 1][0]) return K[K.length - 1][1];
  let i = 0; while (t > K[i + 1][0]) i++;
  const [t1, x1] = K[i], [t2, x2] = K[i + 1], x0 = i > 0 ? K[i - 1][1] : x1 - (x2 - x1), x3 = i + 2 < K.length ? K[i + 2][1] : x2 + (x2 - x1) * 0, u = (t - t1) / (t2 - t1);
  const m1 = (x2 - x0) / 2, m2 = (x3 - x1) / 2, h = (a) => a;
  return h(x1 + u * m1 + u * u * (3 * (x2 - x1) - 2 * m1 - m2) + u * u * u * (m1 + m2 - 2 * (x2 - x1)));
}
const runX = (t) => t < RUN.hop[0] ? runD(t) : lerp(TOE.x + 70, TOE.x, s5(span(t, RUN.hop[0], RUN.hop[1])));
const twigW = (x) => sm(x, 1452, 1410) * sm(x, 1040, 1085);
const runY = (t) => {
  const x = runX(t);
  if (t >= RUN.hop[0]) { const u = span(t, RUN.hop[0], RUN.hop[1]); return lerp(ME.groundY(TOE.x + 70), TOE.y, s5(u)) - 70 * Math.sin(Math.PI * u); }
  const gy = ME.groundY(x), ty = ME.twig.topY(x); return lerp(gy, Math.min(gy, ty), twigW(x));
};
const pipMeadow = {
  pose: (t) => ({ t, surprise: hold(t, 171.6, 173.4, 0.3) + 0.6 * hold(t, 177.0, 178.2, 0.2), worry: 0.7 * hold(t, 173.2, 181.0, 0.4),
    lookUp: 0.8 * hold(t, 171.6, 183.6, 0.5), point: hold(t, 181.4, 183.6, 0.3), smile: 0.55 - 0.6 * hold(t, 181.2, 184.4, 0.3) - 0.4 * hold(t, 194.4, 197.6, 0.3),
    walk: (RUN.x0 - runX(t)) / MS / R.ant.STRIDE, walkAmt: gaitAmt(t, RUN.t[0], RUN.t[1], 0.2), run: hold(t, RUN.t[0], RUN.t[1], 0.4),
    pinch: hold(t, RUN.pinch[0], RUN.pinch[1], 0.3), mouth: aTalk(t) }),
  root: (t) => ({ x: runX(t), y: runY(t), s: MS }),
};
const shotMeadow = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, V(1500, ME.groundY(1600), 1.35, 780), [[172.0, 174.6, V(1580, ME.groundY(1600), 1.75, 800)], [178.6, 180.4, V(1520, ME.groundY(1600), 1.5, 790)],
    [184.4, 191.6, (tt) => V(clamp(runX(tt) - 120, 760, 1400), ME.groundY(runX(tt)), 1.4, 780)], [191.2, 193.4, V(TOE.x + 60, TOE.y, 1.75, 740)],
    [194.6, 196.6, V(TOE.x + 30, TOE.y, 2.05, 720)]]);
  SC.drawMeadow(g, t, c, 'bright', { actors: (h) => SC.drawFoxPaw(h, t, { lift: 0.15 * sm(t, 196.6, 197.4), breath: 1 }), after: (h) => drawRig(h, R.ant, pipMeadow, t, 171, { shadow: t < RUN.hop[0] }) });
};

// ================================================================ s4 THE LESSON (wide two-shot, cheat scale): 220.6 .. 265.6
const TWO = { dx: 640, px: 732, y: 842 };   // on the near bank under the low branch, well clear of Rufus and the net
const LAND = [220.6, 221.9], TK2 = 240.9, FLY2 = [242.1, 247.0], LAND2 = [247.0, 248.3];
const doveLesson = {
  pose: (t) => ({ t, face: t < TK2 ? -1 : 1, land: ph01(t, LAND[0], LAND[1] - LAND[0]) || ph01(t, LAND2[0], LAND2[1] - LAND2[0]), fly: (t < LAND[0]) || (t >= TK2 + 1.2 && t < LAND2[0]) ? 1 : 0,
    beat: t * 3.1, takeoff: ph01(t, TK2, 1.2), surprise: hold(t, 221.3, 222.6, 0.3), happy: 0.6 * hold(t, 224.2, 227.9, 0.4) + 0.6 * hold(t, 233, 236, 0.4),
    kind: 0.7 * hold(t, 228.4, 235.0, 0.4) + 0.6 * hold(t, 249, 266, 0.5), coo: 0.6 * hold(t, 249.5, 266, 0.5), headTurn: 0.4 * hold(t, 256, 265, 0.6), mouth: dTalk(t) }),
  root: (t) => {
    if (t < LAND[1]) return { x: TWO.dx, y: TWO.y - 260 * landDrop(span(t, LAND[0], LAND[1])), s: DOV.s * 0.92 };
    if (t < TK2 + 1.2) return { x: TWO.dx, y: TWO.y - 70 * takeoffLift(clamp((t - TK2) / 1.2)), s: DOV.s * 0.92 };
    if (t < LAND2[0]) { const p = bez([[TWO.dx, TWO.y - 70], [TWO.dx + 160, TWO.y - 300], [DOV.x + 260, DOV.y - 260], [DOV.x, DOV.y - 160]], s5(span(t, FLY2[0] - 0.8, LAND2[0]))); return { x: p.x, y: p.y, s: lerp(DOV.s * 0.92, DOV.s, span(t, FLY2[0], LAND2[0])) }; }
    return { x: DOV.x, y: DOV.y - 160 * landDrop(span(t, LAND2[0], LAND2[1])), s: DOV.s };
  },
};
const pipLesson = {
  pose: (t) => ({ t, happy: 0.5 * hold(t, 224, 228, 0.4) + 0.7 * hold(t, 230.0, 232.0, 0.3), shy: 0.8 * hold(t, 232.6, 235.2, 0.3), lookUp: 0.5 * hold(t, 221, 236, 0.5) + 0.9 * hold(t, 241.5, 265, 0.6),
    surprise: hold(t, 220.8, 221.8, 0.2), wave: hold(t, 256.0, 260.4, 0.5) + hold(t, 248.2, 250.4, 0.4), waveRate: 1.4, kind: 0.6 * hold(t, 260, 266, 0.5), mouth: aTalk(t) }),
  root: () => ({ x: TWO.px, y: TWO.y, s: PIP_CHEAT }),
};
const lessonShot = (camf, since) => (g, t) => {
  S.paperBg(g);
  SC.drawStream(g, t, camf(t), 'bright', { clearing: clearing(t), actors: (h) => { netRest(h, t); drawRig(h, R.fox, fox, t, since, { shadow: true }); drawRig(h, R.ant, pipLesson, t, since, { shadow: true }); drawRig(h, R.dove, doveLesson, t, since, { shadow: t < TK2 + 0.4 }); } });
};

// ================================================================ s5 THE NEST at sunset, HOME, the goodnights
const NN = NE.nest;
const NIN = [265.4, 268.4], NLAND = [268.4, 269.7];
const doveNest = {
  pose: (t) => ({ t, face: 1, fly: t < NIN[1] ? 1 : 0, beat: t * 3, glide: 0.4, land: ph01(t, NLAND[0], NLAND[1] - NLAND[0]),
    nest: sm(t, 270.9, 273.6), fluff: 0.4 * sm(t, 272, 274), kind: 0.6 * hold(t, 273.5, 281.4, 0.5), sleepy: 0.4 * sm(t, 276, 279), coo: 0.5 * hold(t, 274.2, 277.0, 0.4),
    peep: 0.6 * hold(t, 277.0, 281.4, 0.5), mouth: dTalk(t) }),
  root: (t) => {
    if (t < NIN[1]) { const p = bez([[2040, 200], [1700, 250], [1300, NN.y - 330], [NN.x, NN.y - 200]], s5(span(t, NIN[0], NIN[1]))); return { x: p.x, y: p.y, s: NN.s }; }
    return { x: NN.x, y: NN.y - 200 * landDrop(span(t, NLAND[0], NLAND[1])), s: NN.s };
  },
};
const doveAsleep = { pose: (t) => ({ t, face: 1, nest: 1, sleep: 1 }), root: () => ({ x: NN.x, y: NN.y, s: NN.s }) };
const nestCast = (A, since) => (h, t) => { SC.nestBowl(h, 'back', NN.x, NN.y, NN.s); drawRig(h, R.dove, A, t, since); SC.nestBowl(h, 'front', NN.x, NN.y, NN.s); };
const shotNest = (g, t) => { S.paperBg(g); SC.drawNest(g, t, camPath(t, HV(NE.view.nest, 0.82, 120, -40), [[266.0, 270.8, HV(NE.view.nest, 1.0)], [276.4, 280.8, HV(NE.view.nest, 1.1)]]), 'sunset', { actors: (h) => nestCast(doveNest, 265)(h, t) }); };
const nestNight = (camf) => (g, t) => { S.paperBg(g); SC.drawNest(g, t, camf(t), 'night', { actors: (h) => nestCast(doveAsleep, 300)(h, t) }); };
// home: Pip calls goodnight up at the window, turns, trots to her walnut bed and curls up; the honey-cake crumb on the table
const BED = HO.bed, HS = HO.s;
let WINX = 540;
const HW = [287.2, 289.0];
let HW_D = 0;
const homeX = (t) => WINX - travel(t, HW[0], HW[1], HW_D, 0.3, 0.4) * HS;   // she calls from the right of the bed, then trots LEFT into it (facing left all along)
const pipHome = {
  pose: (t) => ({ t, call: hold(t, 281.8, 285.0, 0.3), lookUp: 0.7 * hold(t, 281.6, 285.4, 0.4), happy: 0.5 * hold(t, 283.9, 285.2, 0.3), 
    walk: travel(t, HW[0], HW[1], HW_D, 0.3, 0.4) / R.ant.STRIDE, walkAmt: gaitAmt(t, HW[0], HW[1]), curl: sm(t, 289.3, 290.9), sleepy: sm(t, 286.6, 289),
    sleep: sm(t, 290.6, 292.4), mouth: aTalk(t) }),
  root: (t) => ({ x: homeX(t), y: HO.stand.y, s: HS }),
};
const pipHomePose = (t) => pipHome.pose(t);   // at the bed she turns back to lie down facing left
const pipAsleep = { pose: (t) => ({ t, curl: 1, sleep: 1 }), root: () => ({ x: BED.x, y: BED.y, s: BED.s }) };
const homeCast = (A, since, pf) => (h, t) => {
  drawAntBed(h, 'back', BED.x, BED.y, BED.s);
  drawRig(h, R.ant, pf ? { pose: pf, root: A.root } : A, t, since, { shadow: false });
  drawAntBed(h, 'front', BED.x, BED.y, BED.s);
};
const shotHome = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, V(WINX - 220, HO.stand.y, 1.45, 800), [[285.4, 288.8, HV(HO.view.bed, 1.0)], [292.2, 294.6, view(1080, 640, 1.35)]]);
  SC.drawHome(g, t, c, 'evening', { actors: (h) => homeCast(pipHome, 281, pipHomePose)(h, t) });
};
const homeNight = (camf) => (g, t) => {
  S.paperBg(g);
  SC.drawHome(g, t, camf(t), 'night', { actors: (h) => homeCast(pipAsleep, 300)(h, t), after: (h) => zzz(h, t, BED.x + 70, BED.y - 120, 312.5, 1e9) });
};
const streamNight = (camf) => (g, t) => { S.paperBg(g); SC.drawStream(g, t, camf(t), 'night', { starsAppear: 297.6, actors: (h) => nestCast(doveAsleep, 296)(h, t) }); };
// the nest seen from the stream: the dove in the nest high in the tree (STREAM.nest)
const nestCastStream = (A, since) => (h, t) => { const N = ST.nest; SC.nestBowl(h, 'back', N.x, N.y, N.s); drawRig(h, R.dove, { pose: A.pose, root: () => ({ x: N.x, y: N.y, s: N.s }) }, t, since); SC.nestBowl(h, 'front', N.x, N.y, N.s); };
const streamNight2 = (camf) => (g, t) => { S.paperBg(g); SC.drawStream(g, t, camf(t), 'night', { starsAppear: 297.6, actors: (h) => nestCastStream(doveAsleep, 296)(h, t) }); };

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n21'), END = S.TL.duration;
  const a = span(t, last.end + 1.5, last.end + 4.5) * (1 - span(t, Math.min(END - 12, last.end + 28), Math.min(END - 7, last.end + 34)));
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center';
  g.fillStyle = `rgba(250,238,210,${0.85 * a})`; g.font = 'italic 76px "Fell"'; g.fillText('Sweet dreams', 1640, 215 - 30 * (1 - a));
  g.font = 'italic 34px "Fell"'; g.fillStyle = `rgba(250,238,210,${0.6 * a})`; g.fillText('the end', 1640, 270 - 30 * (1 - a));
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
    R.ant = makeAnt3(2, 11, { look: PIP }); R.dove = makeDove3(2, 4); R.fox = makeFox3(2, 5);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false);
    // s1: she marches over the pebble to a resting step at the top, then on to the lean spot at its edge
    SC.setEdgeFlow(-1);   // the water's edge flows LEFT: downstream is toward the mossy bank, so the leaf boat rides with the current
    const st = R.ant.STRIDE;
    P1_D = Math.round((ED.stand.x - P1.x0) / ES / st) * st; P1.x1 = P1.x0 + P1_D * ES;
    P1_D2 = Math.round((ED.lean.x - P1.x1) / ES / st) * st;
    // s1: the leaf twig in front of Dulcie's beak; the leaf leaves her beak where the rig says it hangs
    PLUCK = { x: -(ST.pluck.x - DOV.x) / DOV.s, y: (ST.pluck.y - DOV.y) / DOV.s };
    { const pf = (t) => doveLeaf.pose(t), L = R.dove.leafAt(pf, LEAF_GO - 0.02, { x: DOV.x, y: DOV.y, scale: DOV.s }); LEAF0 = { x: L.x, y: L.y, rot: L.rot || 0 }; }
    // s2: the bank where the leaf boat comes ashore; the walk home (whole strides, out of frame to the left)
    BANK = { x: ED.bank.x - 30, y: Math.min(ED.bank.y + 6, edgeY(ED.bank.x - 30)) };
    HOME_D = Math.ceil((BANK.x + 260) / ES / st) * st;
    // s3: Rufus's walk: whole strides to each stop
    let x = FX.x0; FX_D = FX.stops.map(([, , x1]) => { const d = Math.round((x - x1) / FS / R.fox.STRIDE * 2) / 2 * R.fox.STRIDE; x -= d * FS; return d; });
    // the bush on the ground by the fox path; the net leaves his paws at the release and flies into it
    BUSHP.y = foxY(BUSHP.x) + 8;
    { const fx = foxX(NREL - 0.01); NET0 = R.fox.netAt(foxPose, NREL - 0.01, { x: fx, y: foxY(fx), scale: FS, face: 1, since: 197 });
      const b = BUSHP, sc = b.s;   // hanging in the bush: the hoop caught high in its crown, the stick poking out down to the right
      NETW = { x0: b.x + 150 * sc, y0: b.y - 70 * sc, x1: b.x + 40 * sc, y1: b.y - 170 * sc, r: (NET0 && NET0.r) || 39 }; }
    // s3 macro: the toe she pinches
    TOE = ME.toes[2];
    RUNK = [[184.5, RUN.x0], [185.4, RUN.x0 - 40], [188.5, 1450], [190.8, 1045], [RUN.hop[0], TOE.x + 70]];
    // s5: window -> bed in whole strides
    HW_D = Math.round(240 / HS / st) * st; WINX = BED.x + HW_D * HS;   // she stops exactly on the bed's root (no jump into the night shots)
    console.warn('[story] spots', JSON.stringify({ P1_D, P1_D2, P1x1: P1.x1, PLUCK, LEAF0, BANK, HOME_D, FX_D, NETW, TOE, HW_D }));
    const fc = foxShot, LG = (dz = 1, dx = 0, dy = 0) => HV(ST.view.goodnight, dz, dx, dy), BV = (dz = 1) => view(BED.x + 10, BED.y - 80, 2.0 * dz);   // BV: close on Pip's sleeping face
    SHOTS = [
      [0, drawTitle],
      [5.6, shotStream1, 1.8],
      [16.6, shotEdge1, 1.2],
      [63.6, shotLeaf, 1.2],
      [93.5, shotEdge2, 0],
      [114.6, shotDove2, 0],
      [120.4, shotEdge3, 0],
      [129.6, fc(cams(HV(ST.view.dove, 0.85, 40, 20), [[131.0, 136.4, HV(ST.view.dove, 0.95, 40, 20)], [136.8, 140.6, HV(ST.view.meadow, 1.0, 120)], [141.6, 148.8, HV(ST.view.meadow, 1.08, 200, 30)]]), 129), { fade: 1.6 }],
      [150.6, fc(cams(foxCam(0.95), [[151, 162.4, foxCam(1.04)]]), 150), 0],
      [163.0, fc(cams(HV(ST.view.meadow, 1.05, 80), [[166.4, 168.6, foxCam(1.0)]]), 162), 0],
      [171.2, shotMeadow, 0],
      [197.5, fc(cams(foxCam(1.0, -60, 640), [[202.0, 204.0, foxCam(1.0, -110, 620)], [211.0, 214.6, view(1100, 420, 1.0)]]), 197), 0],   // Ow! on Rufus (medium, the bush in shot), then up after Dulcie
      [220.6, lessonShot(cams(V(TWO.dx + 50, TWO.y, 2.6, 760), [[221.4, 222.6, V(TWO.dx + 56, TWO.y, 2.9, 760)], [228.4, 229.6, V(TWO.dx + 70, TWO.y, 3.1, 770)]]), 220), 1.0],
      [235.8, lessonShot(cams(foxCam(1.0, 0, 720), [[240.6, 243.4, (t) => V(foxX(t) - 300, foxY(foxX(t)), 1.15, 760)]]), 234), 0],
      [246.0, lessonShot(cams(foxCam(1.0, 0), [[246.2, 253.6, foxCam(1.06, 0)]]), 234), 0],
      [254.3, lessonShot(cams(HV(ST.view.meadow, 1.0, -40), [[254.6, 265.2, HV(ST.view.meadow, 0.88, -80, -20)]]), 234), 0],
      [265.4, shotNest, { fade: 1.8 }],
      [281.0, shotHome, 0],
      [296.6, streamNight2(cams(LG(1.0), [[297.0, 309.6, LG(1.08)]])), 2.0],
      [309.4, nestNight(cams(HV(NE.view.nest, 1.0), [[309.4, 312.4, HV(NE.view.nest, 1.08)]])), 1.2],
      [311.9, homeNight(cams(BV(1.0), [[311.9, 314.6, BV(1.08)]])), 1.0],
      [314.2, streamNight2(cams(LG(1.0), [[314.6, 354, view(760, 330, 1.55)]])), 1.6],   // a slow push toward the tree and the nest; the end text in the open sky
      [352, nestNight(cams(HV(NE.view.nest, 0.92), [[352, 382, HV(NE.view.nest, 1.02)]])), 6.0],
      [378, homeNight(cams(BV(0.92), [[378, 412, BV(1.04)]])), 6.0],
      [408, streamNight2(cams(view(840, 400, 1.3), [[408, 442, LG(1.02)]])), 6.0],
      [438, nestNight(cams(HV(NE.view.wide, 1.05), [[438, 472, HV(NE.view.nest, 0.95)]])), 6.0],
      [468, homeNight(cams(BV(0.85), [[468, 510, BV(0.95)]])), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
