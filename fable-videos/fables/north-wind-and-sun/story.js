// The North Wind and the Sun: shots, camera, timing and acting (badger3 Mr Badger, biscuit3 Biscuit, wind3 the North
// Wind, sun3 the Sun) on the painted sets of scene.js (SKY, ROAD, HOME, COTTAGE).
//
// Same architecture as fables/town-and-country-mouse/story.js. The cast are rigs drawn with drawAt (follow-through) from
// a pose FUNCTION of time, so every number eases and nothing pops. Each place is one continuous performance (the sky
// over the valley, the road in the wind, the road in the sun and the apple tree, the evening road, home by the fire, the
// cottage at sunset and at night); the shots are cameras on it, eased, cut or dissolved. Gaits are distance-driven (the
// root moves by exactly gait phase x stride x scale), so feet stay planted. Mouths follow the voice envelopes (wind w*,
// sun s*, traveller t*). Beat times were measured from the voice envelopes (build/north-wind-and-sun/timeline.json,
// 24 Hz speech runs). The journey reads LEFT TO RIGHT (home is over the hill to the right): the badger and Biscuit face
// and walk right (face -1); the North Wind blows into the badger's face from the right. The rigs mirror themselves
// (st.face): never scale(-1, 1) them here.
import { W, H, canvas, clamp, lerp, span, ease } from '../../engine/watercolor.js';
import { cam, makeStage, zzz } from '../../engine/stage.js';
import { makeBadger3, drawHat, drawCoat, drawApple, drawArmchair } from '../../engine/characters/badger3.js';
import { makeBiscuit3 } from '../../engine/characters/biscuit3.js';
import { makeWind3, drawBreath } from '../../engine/characters/wind3.js';
import { makeSun3, drawCloud } from '../../engine/characters/sun3.js';
import { INK } from '../../engine/characters/kit.js';
import * as SC from './scene.js';
const { view, SKY: SK, ROAD: RO, HOME: HO, COTTAGE: CO } = SC;

let S;
const R = {};
const wTalk = (t) => S.talk(['w01', 'w02', 'w03', 'w04', 'w05', 'w06', 'w07'], t);
const sTalk = (t) => S.talk(['s01', 's02', 's03', 's04', 's05'], t);
const bTalk = (t) => S.talk(['t01', 't02', 't03', 't04'], t);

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
const HV = (v, dz = 1, dx = 0, dy = 0) => view(v.cx + dx, v.cy + dy + (v.lift || 0) / (v.z * dz), v.z * dz);   // lift: screen px the subject rides up (clear of the caption)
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
// a steady stroll from t0 at v per s, easing in over r seconds (distance)
const stroll = (t, t0, v, r = 1.2) => (t < t0 ? 0 : t < t0 + r ? v * (t - t0) ** 2 / (2 * r) : v * (r / 2 + (t - t0 - r)));
const gaitAmt = (t, t0, t1, out = 0.35) => bump(t, t0 - 0.12, t0 + 0.12, t1, t1 + out);

// ---------------------------------------------------------------- drawing the cast
// A = { pose(t) (with face), root(t) -> {x, y, s} }. The rigs mirror themselves from pose.face (1 LEFT, -1 RIGHT).
function drawRig(g, rig, A, t, since, o = {}) {
  const r = A.root(t);
  g.save(); g.translate(r.x, r.y); g.scale(r.s, r.s);
  if (o.shadow !== false && rig.shadow) rig.shadow(g, A.pose(t));
  rig.drawAt(g, A.pose, t, { since });
  g.restore();
}
const item = (rig, A, t, since, on = true, o = {}) => ({ on, y: on ? (o.y ?? A.root(t).y) : 0, draw: (g) => drawRig(g, rig, A, t, since, o) });
function drawCast(g, list) { list.filter((a) => a && a.on).sort((a, b) => a.y - b.y).forEach((a) => a.draw(g)); }
const oOf = (A, t) => { const r = A.root(t); return { x: r.x, y: r.y, scale: r.s }; };
// the Wind's breath from his lips toward a point (page coordinates)
function breath(g, A, t, since, to, k, sc = 1, seed = 3) { if (k <= 0.01) return; const m = R.wind.mouthAt(A.pose, t, { ...oOf(A, t), since }); drawBreath(g, [m.x, m.y], to, t, k, { scale: sc, spread: 0.22, seed }); }

// ================================================================ TITLE CARD (0 .. 6.6)
const titleB = (t) => ({ t, face: -1, wave: bump(t, 2.3, 2.7, 4.6, 5.2), happy: 0.4 * bump(t, 2.4, 2.8, 4.4, 5.0), smile: 0.85 });
const titleD = (t) => ({ t, face: -1, wag: 0.8, happy: 0.5, headTilt: 0.15 * Math.sin(t * 1.4) });
const titleW = (t) => ({ t, face: -1, boast: 0.5 * bump(t, 2.0, 2.6, 4.0, 4.8), puff: 0.4 * bump(t, 3.2, 3.6, 4.4, 5.0) });
const titleS = (t) => ({ t, face: 1, shine: 0.5, intensity: 0.35, amused: 0.4 });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(200,225,250,0.10)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = '#4a3226';
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '110px "Fell"'; g.fillText('The North Wind', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Sun', 960, 360 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 445);
  g.restore();
  // the Wind and the Sun float down into the top corners, the traveller and Biscuit rise with the paper (all opaque)
  const dn = (1 - s5(span(t, 0.3, 1.9))) * 420, up = (1 - s5(span(t, 0.2, 1.6))) * 420;
  g.save(); g.translate(270, 250 - dn); g.scale(0.72, 0.72); R.wind.drawAt(g, titleW, t, { since: 0 }); g.restore();
  g.save(); g.translate(1650, 250 - dn); g.scale(0.72, 0.72); R.sun.drawAt(g, titleS, t, { since: 0 }); g.restore();
  g.save(); g.translate(860, 930 + up); g.scale(1.05, 1.05); R.bad.shadow(g, titleB(t)); R.bad.drawAt(g, titleB, t, { since: 0 }); g.restore();
  g.save(); g.translate(1120, 930 + up); g.scale(1.05, 1.05); R.dog.shadow(g, titleD(t)); R.dog.drawAt(g, titleD, t, { since: 0 }); g.restore();
}

// ================================================================ THE SKY (s1): 6.0 .. 51.9, and the cutaway (s2): 74 .. 89.4
const SWX = SK.wind, SSX = SK.sun;
SK.view.wind.lift = 90; SK.view.flop.lift = 220;   // the Wind's beard and cloud pillow ride clear of the caption band
const windSky = {
  pose: (t) => ({ t, face: -1, smile: 0.7,
    puff: 0.8 * hold(t, 20.6, 21.6, 0.3) + 0.55 * hold(t, 84.1, 84.6, 0.15) + 0.7 * hold(t, 85.5, 86.1, 0.15),
    laugh: 0.7 * hold(t, 22.0, 22.9, 0.25) + 0.6 * hold(t, 45.0, 46.1, 0.25) + 0.8 * hold(t, 82.4, 83.8, 0.25),
    boast: hold(t, 30.8, 34.4, 0.4) + hold(t, 35.0, 38.6, 0.3) + 0.7 * hold(t, 46.8, 48.2, 0.3) + hold(t, 48.6, 50.8, 0.3) + hold(t, 86.4, 89.6, 0.3),
    roll: 0.12 * wig(t, 31.1, 34.2, 3.2), lookX: 0.4 * hold(t, 74.4, 89, 0.5), lookY: 0.7 * hold(t, 74.4, 83.0, 0.5) + 0.5 * hold(t, 87.2, 89.0, 0.3),
    tilt: -0.1 * hold(t, 74.4, 80.5, 0.5), mouth: wTalk(t) }),
  root: (t) => { const k = s5(span(t, 15.3, 17.3)); return { x: lerp(-380, SWX.x, k) + 1700 * s5(span(t, 88.9, 90.0)), y: SWX.y - 70 * Math.sin(Math.PI * k) - 40 * s5(span(t, 88.9, 90.0)), s: SWX.s }; },
};
const sunSky = {
  pose: (t) => ({ t, face: 1, intensity: 0.25 + 0.35 * hold(t, 25.0, 27.8, 0.6) + 0.15 * hold(t, 41, 44.4, 0.5), shine: 0.9 * hold(t, 25.2, 27.6, 0.4),
    amused: 0.6 * hold(t, 30.4, 38.8, 0.6) + hold(t, 41.2, 44.3, 0.3) + 0.6 * hold(t, 45.0, 51.5, 0.5) + 0.5 * hold(t, 82.0, 89.4, 0.5),
    teach: hold(t, 39.3, 40.5, 0.3) + 0.6 * hold(t, 77.0, 80.8, 0.3), lookY: 0.7 * hold(t, 74.3, 76.6, 0.4), mouth: sTalk(t) }),
  root: (t) => { const k = s5(span(t, 16.4, 18.3)); return { x: lerp(2340, SSX.x, k), y: SSX.y - 60 * Math.sin(Math.PI * k), s: SSX.s }; },
};
const skyShot = (camf, mood = 'morning') => (g, t) => {
  S.paperBg(g);
  SC.drawSky(g, t, camf(t), mood, { actors: (h) => { drawRig(h, R.wind, windSky, t, 6, { shadow: false }); drawRig(h, R.sun, sunSky, t, 6, { shadow: false }); } });
};
const shotSky1 = skyShot(cams(view(960, 400, 1.12), [[10.2, 13.8, view(960, 700, 1.22)], [15.0, 17.6, HV(SK.view.two)],
  [19.2, 20.5, HV(SK.view.wind)], [23.4, 24.8, HV(SK.view.sun)], { cut: 28.3, v: HV(SK.view.two, 1.05) }, [30.6, 33.8, HV(SK.view.wind, 0.9)], [35.0, 37.0, HV(SK.view.wind)],
  { cut: 39.0, v: HV(SK.view.sun) }, [41.0, 44.2, HV(SK.view.sun, 1.06)], { cut: 44.7, v: HV(SK.view.wind) }, [48.6, 50.8, HV(SK.view.two)]]));
const shotSky2 = skyShot(cams(HV(SK.view.sun), [[76.8, 79.0, HV(SK.view.two)], { cut: 81.5, v: HV(SK.view.wind) }, [86.5, 88.8, HV(SK.view.wind, 1.08)], [88.9, 89.6, HV(SK.view.two)]]), 'bright');

// ================================================================ THE ROAD (s2): 51.2 .. 74
const RS = RO.s, VW = 74;                         // badger units / s: a stroll
const W0 = 51.2, BX0 = 230, DGAP = 215;           // Biscuit trots a little behind him (spaced apart, never crossing)
const r2d = (t) => stroll(t, W0 - 1.2, VW, 1.2);  // units walked (already strolling as the shot dissolves in)
const r2cam = (t) => stroll(t, 56.6, VW * RS, 3.0); // px of road the camera has tracked
const r2bx = (t) => BX0 + r2d(t) * RS - r2cam(t);
const badgerWalk = {
  pose: (t) => ({ t, face: -1, walk: r2d(t) / R.bad.STRIDE, walkAmt: 1, smile: 0.8, happy: 0.25 + 0.5 * hold(t, 72.0, 73.6, 0.3),
    wave: hold(t, 69.9, 71.6, 0.3), headTurn: 0.18 + 0.3 * hold(t, 69.8, 71.0, 0.3), windAmt: 0.15, mouth: bTalk(t) }),
  root: (t) => { const x = r2bx(t); return { x, y: RO.walkY(x, r2cam(t)), s: RS }; },
};
const dogWalk = {
  pose: (t) => ({ t, face: -1, walk: (r2d(t) + 30) / R.dog.STRIDE, walkAmt: 1, happy: 0.4 + 0.4 * hold(t, 70.4, 72.4, 0.3),
    earUp: -0.5 * hold(t, 67.0, 67.6, 0.15) + 0.4 * hold(t, 67.75, 68.2, 0.12), earDown: 0.8 * hold(t, 66.8, 67.3, 0.15), headRoll: 0.22 * hold(t, 66.6, 68.9, 0.4),
    woof: phase(t, 70.45, 0.55), wag: hold(t, 70.3, 73.6, 0.4), windAmt: 0.15 }),
  root: (t) => { const x = r2bx(t) - DGAP; return { x, y: RO.walkY(x, r2cam(t)) - 4, s: RS }; },
};
const r2gy = (t) => RO.walkY(r2bx(t), r2cam(t));
const shotRoad = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, V(820, r2gy(t), 1.15, 790), [[54.4, 57.2, (tt) => V(r2bx(tt) + 60, r2gy(tt), 1.6)], [57.6, 59.6, (tt) => V(r2bx(tt) + 40, r2gy(tt), 2.05, 815)],
    [62.6, 64.6, (tt) => V(r2bx(tt) - DGAP + 30, r2gy(tt), 2.2, 805)], [69.0, 70.6, (tt) => V(r2bx(tt) - DGAP / 2 + 20, r2gy(tt), 1.6)]]);
  SC.drawRoad(g, t, c, 'morning', { camX: r2cam(t), actors: (h) => drawCast(h, [item(R.bad, badgerWalk, t, 50), item(R.dog, dogWalk, t, 50)]) });
};

// ================================================================ THE WIND ON THE ROAD (s3): 89.2 .. 155.5
const WCX = RO.cams.wind;                         // the open stretch: no tree, open sky on the right
const WP = { x: 1560, y: 400, s: 0.95 };          // the North Wind, high on the right, blowing LEFT into the badger's face
const wgy = (x) => RO.walkY(x, WCX);
const WA = (t) => clamp(0.12 + 0.88 * (sm(t, 96.3, 97.2) - 0.5 * bump(t, 120.4, 121.4, 125.3, 126.3) - sm(t, 150.6, 152.6)) + 0.25 * hold(t, 153.2, 153.8, 0.2));
// the badger: strolls in and stops as the wind rises; the hat flies off behind him; he turns to watch Biscuit fetch it
const BW = { x0: 520, x1: 900, w: [89.2, 96.6] };
const TURN1 = [104.2, 105.0], TURN2 = [111.25, 112.05];
const HAT_T = 103.25, HAND_T = [109.3, 109.75], HAT_ON = [110.05, 1.0];   // the hat goes straight back on, then he turns back into the wind
let BW_D = 0, REACH = { x: 70, y: -110 };
const STEP = [112.2, 113.45];
const bwD = (t) => travel(t, BW.w[0], BW.w[1], BW_D, 0, 0.45) + travel(t, STEP[0], STEP[1], R.bad.STRIDE, 0.3, 0.4);   // one more stride after the hand-off: room between them
const bwX = (t) => BW.x0 + bwD(t) * RS;
const bFace = (t) => (t < TURN1[1] || t >= TURN2[1] ? -1 : 1);
const bSince = (t) => (t < TURN1[1] ? 89 : t < TURN2[1] ? TURN1[1] : TURN2[1]);
const badgerWind = {
  pose: (t) => { const f = bFace(t), wa = WA(t);
    return { t, face: f, turn: t < TURN1[1] ? sm(t, TURN1[0], TURN1[1]) : t < TURN2[1] ? sm(t, TURN2[0], TURN2[1]) : 0,
      walk: bwD(t) / R.bad.STRIDE, walkAmt: gaitAmt(t, BW.w[0], BW.w[1]) + gaitAmt(t, STEP[0], STEP[1], 0.25),
      windAmt: wa * (f < 0 ? 1 : 0.3), windDir: f < 0 ? 1 : -1, smile: 0.7 - 0.3 * sm(t, 97, 98), happy: 0.3 * (1 - sm(t, 95, 96.5)) + 0.7 * hold(t, 109.0, 110.7, 0.3),
      lean: 0.24 * sm(t, 96.6, 97.6) * (f < 0 ? 1 : 0) * (1 - 0.6 * bump(t, 120.4, 121.4, 125.3, 126.3)) * (1 - sm(t, 150.8, 152.8)),
      surprised: hold(t, 103.4, 105.4, 0.25) + 0.7 * hold(t, 108.5, 108.95, 0.15),
      chilly: 0.8 * sm(t, 97.4, 99.0) * (1 - 0.8 * hold(t, 103.3, 110.6, 0.4)) + 0.2 * hold(t, 111.2, 114.4, 0.4),
      hat: t < HAT_T ? 1 : t >= HAT_ON[0] + HAT_ON[1] ? 1 : 0, holdHat: t >= HAND_T[1] && t < HAT_ON[0] + HAT_ON[1] ? 1 : 0, hatOn: phase(t, HAT_ON[0], HAT_ON[1]),
      hatPull: hold(t, 115.6, 117.1, 0.3), reach: hold(t, 109.0, 109.9, 0.4), reachX: REACH.x, reachY: REACH.y,
      clutch: (hold(t, 117.7, 121.2, 0.4) + hold(t, 126.0, 152.2, 0.5) + 0.6 * hold(t, 99.2, 102.9, 0.3)) * (1 - hold(t, 143.15, 145.85, 0.3)),
      scarfWind: hold(t, 143.25, 145.8, 0.3), scarfUp: 0.72 * sm(t, 143.4, 145.6) + 0.28 * sm(t, 146.2, 147.3),
      headTurn: 0.18 + 0.35 * hold(t, 105.0, 108.4, 0.4), mouth: bTalk(t) }; },
  root: (t) => { const x = bwX(t); return { x, y: wgy(x), s: RS }; },
};
// Biscuit: trots behind him, bounds back down the road after the hat, picks it up and trots it back to him
const DW = { x0: 300, flip1: 105.85, bound: [105.85, 107.0], sniff: [106.95, 107.55], turn2: [107.45, 107.95], back: [107.95, 109.15] };
let DW_X = { stop: 685, catch: 320, give: 700 }, DW_BD = 0, DW_TD = 0;
const dFace = (t) => (t < DW.flip1 || t >= DW.turn2[1] ? -1 : 1);
const dSince = (t) => (t < DW.flip1 ? 89 : t < DW.turn2[1] ? DW.flip1 : DW.turn2[1]);
const dwX = (t) => {
  if (t < DW.flip1) return DW.x0 + travel(t, BW.w[0], BW.w[1], (DW_X.stop - DW.x0) / RS, 0, 0.45) * RS;
  if (t < DW.turn2[1]) return DW_X.stop - travel(t, DW.bound[0], DW.bound[1], DW_BD, 0.25, 0.3) * RS;
  return DW_X.catch + travel(t, DW.back[0], DW.back[1], DW_TD, 0.25, 0.4) * RS;
};
const dogWind = {
  pose: (t) => { const f = dFace(t), wa = WA(t);
    const trot = t < DW.flip1 ? travel(t, BW.w[0], BW.w[1], (DW_X.stop - DW.x0) / RS, 0, 0.45) : t >= DW.turn2[1] ? travel(t, DW.back[0], DW.back[1], DW_TD, 0.25, 0.4) : 0;
    return { t, face: f, turn: t < DW.flip1 ? sm(t, 105.3, DW.flip1) : t < DW.turn2[1] ? sm(t, DW.turn2[0], DW.turn2[1]) : 0,
      walk: trot / R.dog.STRIDE, walkAmt: t < DW.flip1 ? gaitAmt(t, BW.w[0], BW.w[1]) : t >= DW.turn2[1] ? gaitAmt(t, DW.back[0], DW.back[1], 0.25) : 0,
      bound: t >= DW.flip1 && t < DW.turn2[1] ? travel(t, DW.bound[0], DW.bound[1], DW_BD, 0.25, 0.3) / R.dog.BSTRIDE : 0, boundAmt: t >= DW.flip1 && t < DW.turn2[1] ? bump(t, DW.bound[0] - 0.1, DW.bound[0] + 0.1, DW.bound[1] - 0.12, DW.bound[1] + 0.1) : 0,
      sniff: t >= DW.flip1 && t < DW.turn2[1] ? hold(t, 107.05, 107.3, 0.18) : 0,
      windAmt: f < 0 ? wa : 0.3 * wa, oops: 0.7 * hold(t, 96.9, 98.6, 0.3) + 0.4 * hold(t, 103.3, 104.4, 0.2) + 0.35 * hold(t, 126.5, 150.5, 0.8),
      excited: 0.8 * hold(t, 105.2, 106.9, 0.3), happy: 0.4 * (1 - sm(t, 96, 97)) + 0.9 * hold(t, 109.3, 111.0, 0.3), wag: hold(t, 107.6, 111.4, 0.4),
      sit: sm(t, 99.6, 100.4) * (1 - sm(t, 104.6, 105.2)) + sm(t, 110.0, 110.6), headTurn: 0.25 + 0.15 * hold(t, 112, 150, 1), mouth: 0.35 * hold(t, 107.3, 109.6, 0.15) }; },
  root: (t) => { const x = dwX(t); return { x, y: wgy(x) - 4, s: RS }; },
};
const dogWindA = { pose: dogWind.pose, root: dogWind.root };
// the hat: lifts off his head, tumbles back down the road (high over Biscuit's head), bounces to rest; in Biscuit's mouth;
// handed up into the badger's near paw
let HAT0 = null, HAT_REST = null;
const HAT_FLY = [HAT_T, 105.35], HAT_BOUNCE = 106.3, HAT_LIFT = [107.2, 107.5];
function hatState(t) {
  if (t < HAT_T || t >= HAND_T[1]) return null;
  const mouth = (tt) => { const m = R.dog.mouthAt(dogWindA.pose, tt, { ...oOf(dogWindA, tt), since: dSince(tt) }); return { x: m.x - 40 * dFace(tt), y: m.y + 20 }; };
  if (t < HAT_FLY[1]) { const u = (t - HAT_FLY[0]) / (HAT_FLY[1] - HAT_FLY[0]), ux = 1 - (1 - u) ** 1.6;
    return { x: lerp(HAT0.x, HAT_REST.x + 50, ux), y: lerp(HAT0.y, HAT_REST.y, u * u) - 190 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.3), r: HAT0.rot - 4 * Math.PI * (1 - (1 - u) ** 1.4) }; }
  if (t < HAT_LIFT[0]) { const u = clamp((t - HAT_FLY[1]) / (HAT_BOUNCE - HAT_FLY[1])), e = 1 - (1 - u) ** 2;
    return { x: HAT_REST.x + 50 * (1 - e), y: HAT_REST.y - 34 * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u), r: HAT0.rot - 4 * Math.PI + 0.35 * Math.sin(u * Math.PI * 3) * (1 - u) }; }
  const rest = { x: HAT_REST.x, y: HAT_REST.y, r: HAT0.rot - 4 * Math.PI };
  const rr = Math.round(rest.r / (2 * Math.PI)) * 2 * Math.PI;   // the tumbles end the right way up
  if (t < HAT_LIFT[1]) { const k = sm(t, HAT_LIFT[0], HAT_LIFT[1]), m = mouth(t); return { x: lerp(rest.x, m.x, k), y: lerp(rest.y, m.y, k), r: lerp(rest.r, rr + 0.25, k) }; }
  const m = mouth(t);
  if (t < HAND_T[0]) return { x: m.x, y: m.y, r: rr + 0.25 + 0.06 * Math.sin(t * 7) };
  const hn = R.bad.handsAt(badgerWind.pose, t, { ...oOf(badgerWind, t), since: bSince(t) }).near, k = sm(t, HAND_T[0], HAND_T[1]);
  return { x: lerp(m.x, hn.x - 4, k), y: lerp(m.y, hn.y - 8, k), r: rr + 0.25 - 0.6 * k };
}
// the North Wind on the road shot: breathes in, puffs, blows; a bigger puff; out of puff
const WE = [89.2, 90.5];
const windRoad = {
  pose: (t) => ({ t, face: 1, inhale: hold(t, 91.3, 93.0, 0.3), puff: hold(t, 93.25, 95.1, 0.25) + 0.6 * hold(t, 153.3, 153.8, 0.12),
    blow: sm(t, 95.1, 95.5) * (1 - sm(t, 120.25, 120.6)) + sm(t, 125.8, 126.2) * (1 - sm(t, 150.6, 151.3)),
    strain: 0.35 * hold(t, 97.2, 120.0, 0.6) + sm(t, 126.4, 128.4) * (1 - sm(t, 150.4, 151.0)),
    tired: sm(t, 150.8, 151.6), sheepish: hold(t, 121.0, 122.8, 0.3), boast: hold(t, 123.3, 125.2, 0.3),
    mouth: Math.max(wTalk(t), 0.55 * hold(t, 153.3, 153.8, 0.1), 0.45 * hold(t, 154.35, 155.4, 0.1) * (0.5 + 0.5 * Math.sin(t * 22))) }),
  root: (t) => ({ x: WP.x, y: lerp(-260, WP.y, s5(span(t, WE[0], WE[1]))), s: WP.s }),
};
const BRS = (t) => 0.82 * sm(t, 95.2, 95.8) * (1 - sm(t, 120.2, 120.6)) + 0.08 * hold(t, 96.8, 97.6, 0.2) + 0.95 * sm(t, 125.8, 126.4) * (1 - sm(t, 150.6, 151.4)) + 0.32 * hold(t, 153.3, 153.8, 0.15);
const WIND_CU = view(1560, 375, 2.0), WV0 = V(1060, RO.walkY(900, RO.cams.wind), 1.3, 780);
const shotWind = (g, t) => {
  S.paperBg(g);
  const gy = wgy(900);
  const c = camPath(t, WV0, [[90.6, 92.2, WIND_CU], [94.6, 96.6, WV0], [98.2, 100.0, V(820, gy, 1.4, 780)], [100.2, 101.7, V(800, gy, 1.65, 800)], [102.6, 105.2, V(640, gy, 1.35, 780)],
    { cut: 108.3, v: V(800, gy, 1.75, 800) }, [115.0, 116.6, V(980, gy, 2.1, 815)], { cut: 120.5, v: WIND_CU }, [125.6, 127.6, WV0], { cut: 128.9, v: V(1000, gy, 2.2, 820) },
    { cut: 137.4, v: WV0 }, [139.4, 141.2, V(960, gy, 1.9, 810)], [145.8, 147.4, V(1000, gy, 2.45, 860)], { cut: 149.2, v: WIND_CU }]);
  SC.drawRoad(g, t, c, 'windy', { camX: WCX, windAmt: WA(t), dir: -1, sheepTurn: t > 97.5 ? 1 : 0,
    behind: (h) => { drawRig(h, R.wind, windRoad, t, 89, { shadow: false }); const b = badgerWind.root(t); breath(h, windRoad, t, 89, [b.x + 70, b.y - 330], BRS(t), 0.95); },
    actors: (h) => {
      drawCast(h, [item(R.bad, badgerWind, t, bSince(t)), item(R.dog, dogWind, t, dSince(t))]);
      const hs = hatState(t); if (hs) drawHat(h, hs.x, hs.y, hs.r, RS, { face: -1, windAmt: 1, t });
    } });
};
// the sheep turn their woolly backs, all fluffed up like dandelions
const shotSheep = (g, t) => { S.paperBg(g); SC.drawRoad(g, t, camPath(t, view(940, 640, 1.9), [[132.0, 136.8, view(970, 645, 2.1)]]), 'windy',
  { camX: 0, sheepLift: 62, noSheep: [870, 1010], windAmt: 1, dir: -1, sheepTurn: t > 132.95 ? 1 : 0, fluff: 0.25 + 0.75 * sm(t, 134.4, 135.6) }); };

// ================================================================ OUT OF PUFF, ON THE CLOUD (s3 end, s4 start): 155.5 .. 174.6
const CB = SK.cloudBed;
const windFlop = {
  pose: (t) => ({ t, face: -1, tired: 1 - sm(t, 156.2, 156.9), flop: sm(t, 155.8, 156.6), mouth: wTalk(t), lookX: 0.5 * hold(t, 164.8, 168.2, 0.4), smile: 0.6 + 0.3 * hold(t, 164.8, 167.5, 0.3) }),
  root: (t) => { const k = s5(span(t, 155.6, 156.6)), b = t > 156.6 ? 10 * Math.sin((t - 156.6) * 7) * Math.exp(-(t - 156.6) * 2.4) : 0; return { x: CB.x + 40 * (1 - k), y: CB.y - 240 * (1 - k) + b, s: CB.s }; },
};
const sunFlop = {
  pose: (t) => ({ t, face: 1, intensity: 0.25 + 0.2 * sm(t, 171.6, 173.4), amused: 0.6 * hold(t, 160, 168.2, 0.6), teach: hold(t, 168.7, 170.5, 0.3), shine: 0.7 * hold(t, 171.8, 174.6, 0.4), mouth: sTalk(t) }),
  root: () => ({ x: SSX.x, y: SSX.y, s: SSX.s }),
};
const shotFlop = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, HV(SK.view.flop), [[165.0, 167.2, HV(SK.view.two)], [168.2, 169.8, HV(SK.view.sun)]]);
  SC.drawSky(g, t, c, 'bright', { actors: (h) => {
    const r = windFlop.root(t), st = windFlop.pose(t);
    h.save(); h.translate(r.x, r.y); h.scale(r.s, r.s); R.wind.drawCloudBed(h, 'back', st); R.wind.drawAt(h, windFlop.pose, t, { since: 155 }); R.wind.drawCloudBed(h, 'front', st); h.restore();
    drawRig(h, R.sun, sunFlop, t, 155, { shadow: false }); } });
};

// ================================================================ THE SUN ON THE ROAD (s4): 174.6 .. 207.9
const SU = { bx: 700, dx: 470 };
const SUN_R = { x: 380, y: 260, s: 0.8 };   // over the gate on the left, behind them: clear of the apple tree
const SA = (t) => 0.05 + 0.3 * sm(t, 176.5, 185) + 0.65 * sm(t, 186.3, 188.0);
const SUW = [205.0, 208.6];
const suD = (t) => travel(t, SUW[0], SUW[1], 330, 0.25, 0);
const suCam = (t) => suD(t) * RS * 0.75;
const UNB = [200.8, 1.6], COFF = [202.6, 2.4];
const badgerSun = {
  pose: (t) => ({ t, face: -1, windAmt: 0.08, chilly: 0.8 * (1 - sm(t, 178.5, 184.5)), clutch: 1 - sm(t, 180.0, 184.0), warm: 0.8 * sm(t, 181.0, 185.0) + 0.2 * sm(t, 193.6, 194.6),
    happy: 0.5 * hold(t, 194.2, 198.0, 0.3) + 0.3 * hold(t, 205, 209, 0.4), scarfUp: (t < 199 ? 1 - 0.7 * sm(t, 193.5, 194.2) : 0.3 * (1 - sm(t, 199.1, 200.3))),
    scarfWind: hold(t, 199.05, 200.3, 0.25), unbutton: phase(t, UNB[0], UNB[1]), coatOpen: t >= UNB[0] + UNB[1] ? 1 : 0,
    coatOff: phase(t, COFF[0], COFF[1]), coat: t >= COFF[0] + COFF[1] ? 0 : 1, holdCoat: t >= COFF[0] + COFF[1] ? 1 : 0,
    headTilt: 0.18 * hold(t, 194.2, 195.6, 0.4) + 0.12 * hold(t, 179, 186, 1), walk: suD(t) / R.bad.STRIDE, walkAmt: gaitAmt(t, SUW[0], SUW[1]), mouth: bTalk(t) }),
  root: (t) => { const x = SU.bx + suD(t) * RS - suCam(t); return { x, y: RO.walkY(x, suCam(t)), s: RS }; },
};
const dogSun = {
  pose: (t) => ({ t, face: -1, sit: (1 - sm(t, 188.7, 189.4)) * (1 - sm(t, 205.0, 205.4)) + sm(t, 194.6, 195.4) * (1 - sm(t, 205.0, 205.4)), roll: hold(t, 189.0, 194.4, 0.5), rollWiggle: hold(t, 189.8, 193.6, 0.5),
    happy: 0.3 + 0.7 * hold(t, 189.2, 194.4, 0.4), oops: 0.3 * (1 - sm(t, 177, 181)), windAmt: 0.08, headTurn: 0.3, wag: hold(t, 195.0, 198.0, 0.5),
    walk: travel(t, SUW[0] + 0.3, SUW[1], 330, 0.25, 0) / R.dog.STRIDE, walkAmt: gaitAmt(t, SUW[0] + 0.3, SUW[1]) }),
  root: (t) => { const x = SU.dx + travel(t, SUW[0] + 0.3, SUW[1], 330, 0.25, 0) * RS - suCam(t); return { x, y: RO.walkY(x, suCam(t)) - 4, s: RS }; },
};
const sunRoad = {
  pose: (t) => ({ t, face: -1, intensity: 0.12 + 0.3 * sm(t, 178.2, 181) + 0.25 * sm(t, 181.6, 183.2) + 0.33 * sm(t, 183.6, 185.3), shine: sm(t, 178.3, 179.6), lookY: 0.5, lookX: -0.3 * (1 - sm(t, 177, 178.4)) }),
  root: (t) => ({ x: SUN_R.x - 60 * (1 - s5(span(t, 175.4, 177.6))), y: SUN_R.y, s: SUN_R.s }),
};
const shotSun = (g, t) => {
  S.paperBg(g);
  const gy = RO.walkY(SU.bx, 0), trk = (tt) => { const r = badgerSun.root(tt); return V(r.x + 90, r.y, 1.75, 800); };
  const c = camPath(t, HV(RO.view.sky), [[175.0, 177.4, view(400, 250, 2.0)], { cut: 178.6, v: V(760, gy, 1.05, 780) }, [179.0, 182.0, V(760, gy, 1.1, 780)], [182.4, 185.2, V(720, gy, 1.75, 800)],
    [185.6, 187.6, V(540, gy, 2.1, 810)], [193.4, 194.8, V(730, gy, 2.0, 810)], [198.8, 200.4, V(740, gy, 1.85, 805)], [204.6, 206.0, trk]]);
  SC.drawRoad(g, t, c, 'sunny', { camX: suCam(t), sunAmt: SA(t), windAmt: 0.08,
    behind: (h) => { drawRig(h, R.sun, sunRoad, t, 174, { shadow: false }); const k = s5(span(t, 175.3, 178.2)); drawCloud(h, SUN_R.x + 20 - 420 * k, SUN_R.y + 10 - 30 * k, 360, 170, { seed: 41, t, res: 1.5 }); },
    actors: (h) => drawCast(h, [item(R.bad, badgerSun, t, 174), item(R.dog, dogSun, t, 174)]) });
};

// ================================================================ UNDER THE APPLE TREE (s4 end, s5): 207.9 .. 220.4, 256.9 .. 267.6
let TCX = RO.cams.tree;
const TR = RO.tree;
let TB_X = 720, TB_Y = TR.shade.y, TD_X = 980, TD_X0 = 1000, COAT_AT = null;
const TD_GAP = 64, TD_LEAN = 30;   // Biscuit sits clear of the badger's arm; for his crunch he leans in (neck TD_LEAN units) and shuffles the rest   // he sits left of the trunk; Biscuit between him and it
// at the cut he is standing under the low bough: he picks an apple, sits down with it in his lap, and offers it to Biscuit,
// who sits up, steps in for his crunch and settles beside him
const PICK = [207.95, 208.75], TC_APPLE = 208.42, BITE = 217.3, DSTEP = [214.35, 214.95];
let APPLE_SRC = null;
const badgerTree = {
  pose: (t) => ({ t, face: -1, coat: 0, coatOpen: 1, sitGround: sm(t, 208.85, 209.95), warm: 0.6 + 0.4 * hold(t, 256.9, 267.6, 0.6), happy: 0.35 + 0.4 * hold(t, 215.0, 218.4, 0.4),
    reach: hold(t, PICK[0] + 0.25, PICK[1] - 0.25, 0.25), reachX: 125, reachY: -265, prop: t >= TC_APPLE ? (t >= BITE ? 'appleBitten' : 'apple') : undefined,
    offer: hold(t, 214.6, 218.0, 0.45), windAmt: 0.08 + 0.2 * hold(t, 257.1, 259.8, 0.5), headTurn: 0.25, headTilt: 0.25 * hold(t, PICK[0], PICK[1], 0.2) + 0.12 * hold(t, 257.1, 259.8, 0.5),
    mouth: bTalk(t) }),
  root: () => ({ x: TB_X, y: TB_Y, s: RS }),
};
const leanK = (t) => hold(t, 216.85, 217.95, 0.25);
const tdD = (t) => travel(t, DSTEP[0], DSTEP[1], (TD_X0 - TD_X) / RS, 0.3, 0.4);
const dogTree = {
  pose: (t) => ({ t, face: 1, sit: 1 - sm(t, 211.3, 212.4) + sm(t, 213.8, 214.3), lie: sm(t, 211.3, 212.4) * (1 - sm(t, 213.8, 214.3)) + sm(t, 218.8, 219.8),
    walk: tdD(t) / R.dog.STRIDE, walkAmt: gaitAmt(t, DSTEP[0], DSTEP[1], 0.2),
    beg: hold(t, 215.1, 217.9, 0.35), excited: 0.4 * hold(t, 213.8, 214.8, 0.3), happy: 0.5 + 0.5 * hold(t, 217.8, 219.5, 0.3), headTurn: 0.3, headX: TD_LEAN * leanK(t),
    woof: phase(t, 217.15, 0.45) || phase(t, 217.65, 0.45), mouth: 0.5 * hold(t, 216.4, 216.9, 0.15), tongue: hold(t, 218.0, 219.0, 0.3),
    sleep: sm(t, 258.0, 259.6), wag: hold(t, 207.9, 210.0, 0.4) + 0.6 * hold(t, 214.4, 218.0, 0.4) }),
  root: (t) => ({ x: TD_X0 - tdD(t) * RS - 26 * leanK(t), y: TB_Y + 2, s: RS }),
};
// the Wind and the Sun in the sky over the tree (the wide at the end of the lesson)
const windTreeSky = { pose: (t) => ({ t, face: -1, gentle: 1, smile: 0.8 }), root: () => ({ x: 330, y: 200, s: 0.55 }) };
const sunTreeSky = { pose: (t) => ({ t, face: 1, shine: 0.6, intensity: 0.7 }), root: () => ({ x: 1590, y: 190, s: 0.6 }) };
const treeShot = (camf, o = {}) => (g, t) => {
  S.paperBg(g);
  SC.drawRoad(g, t, camf(t), 'sunny', { camX: TCX, noSheep: [790, 1010], windAmt: o.wind ? o.wind(t) : 0.08,
    behind: (h) => {
      if (o.sky) { drawRig(h, R.wind, windTreeSky, t, 256, { shadow: false }); drawRig(h, R.sun, sunTreeSky, t, 256, { shadow: false }); }
      // the apple hanging on its twig from the lowest bough, right where his paw will reach; picked, the twig springs back
      if (t < TC_APPLE + 1.2) { const a = APPLE_SRC, k = t < TC_APPLE ? 0 : sm(t, TC_APPLE, TC_APPLE + 0.5), sw = 3 * Math.sin(t * 1.7);
        h.save(); h.strokeStyle = '#5a4a2e'; h.lineWidth = 3.2; h.lineCap = 'round'; h.beginPath(); h.moveTo(a.x + 70, a.y - 150); h.quadraticCurveTo(a.x + 30 + sw, a.y - 90 - 40 * k, a.x + sw * (1 - k), a.y - 14 * RS - 40 * k); h.stroke();
        h.fillStyle = '#6e8a3e'; h.beginPath(); h.ellipse(a.x + 30, a.y - 82 - 30 * k, 16, 7, -0.6, 0, 7); h.fill(); h.restore();
        if (t < TC_APPLE) drawApple(h, a.x + sw, a.y, RS, false); }
      drawCoat(h, 'folded', COAT_AT.x, COAT_AT.y, RS * 1.3, { face: -1 });
    },
    actors: (h) => { drawCast(h, [item(R.bad, badgerTree, t, o.since ?? 207.5), item(R.dog, dogTree, t, o.since ?? 207.5)]); } });
};

// ================================================================ THE LESSON IN THE SKY (s5): 220.4 .. 256.9
const windLesson = {
  pose: (t) => ({ t, face: -1, sheepish: hold(t, 220.8, 228.9, 0.4), laugh: 0.5 * hold(t, 221.4, 222.7, 0.2) + 0.5 * hold(t, 242.1, 242.9, 0.2), puff: 0.45 * hold(t, 227.8, 228.5, 0.15),
    gentle: hold(t, 239.6, 256.9, 0.5) * (1 - 0.7 * hold(t, 253.0, 256.6, 0.3)), lookY: -0.6 * hold(t, 239.6, 241.6, 0.4), lookX: 0.5 * hold(t, 223.1, 225.6, 0.3),
    nod: 0.5 * hold(t, 247.2, 252.2, 0.3) * (0.5 + 0.5 * Math.sin(t * 4)), push: hold(t, 253.0, 256.7, 0.3), tilt: -0.25 * hold(t, 253.0, 256.7, 0.3), mouth: wTalk(t) }),
  root: () => ({ x: SWX.x, y: SWX.y, s: SWX.s }),
};
const sunLesson = {
  pose: (t) => ({ t, face: 1, intensity: 0.55 + 0.2 * hold(t, 232.5, 234.4, 0.4), teach: hold(t, 229.5, 231.6, 0.3) + hold(t, 234.4, 238.6, 0.3) + hold(t, 247.1, 248.6, 0.3),
    shine: 0.7 * hold(t, 232.5, 234.4, 0.4), amused: 0.4 * hold(t, 220.6, 229.0, 0.5) + hold(t, 249.2, 252.1, 0.3) + 0.5 * hold(t, 239.4, 246.5, 0.5), mouth: sTalk(t) }),
  root: () => ({ x: SSX.x, y: SSX.y, s: SSX.s }),
};
const shotLesson = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, HV(SK.view.wind), [{ cut: 229.3, v: HV(SK.view.sun) }, [233, 238.6, HV(SK.view.sun, 1.06)], { cut: 239.3, v: HV(SK.view.wind) }, { cut: 246.9, v: HV(SK.view.two) }, [252.8, 254.4, HV(SK.view.wind, 0.92, 80, 40)]]);
  SC.drawSky(g, t, c, 'bright', { windAmt: 0.1 * hold(t, 253, 256.8, 0.3), actors: (h) => { drawRig(h, R.wind, windLesson, t, 220, { shadow: false }); drawRig(h, R.sun, sunLesson, t, 220, { shadow: false });
    breath(h, windLesson, t, 220, [SK.road.x + 250, SK.road.y - 100], 0.3 * hold(t, 253.2, 256.6, 0.4), 1.0, 7); } });
};

// ================================================================ THE EVENING ROAD (s6): 267.6 .. 279.4
const EV = { bx: 830, dx: 1050, w: 272.8 };
const evD = (t) => stroll(t, EV.w, VW, 1.0);
const evCam = (t) => evD(t) * RS;
const COP = [270.35, 2.4];
const badgerEve = {
  pose: (t) => ({ t, face: -1, coat: t >= COP[0] + COP[1] ? 1 : 0, holdCoat: t < COP[0] ? 1 : 0, coatPutOn: phase(t, COP[0], COP[1]), happy: 0.35 + 0.3 * hold(t, 275.4, 278.6, 0.5),
    walk: evD(t) / R.bad.STRIDE, walkAmt: sm(t, EV.w - 0.1, EV.w + 0.2), windAmt: 0.06 + 0.28 * hold(t, 275.2, 279.4, 0.5), windDir: -1, smile: 0.8 }),
  root: (t) => { const x = EV.bx; return { x, y: RO.walkY(x, evCam(t)), s: RS }; },
};
const dogEve = {
  pose: (t) => ({ t, face: -1, sit: 1 - sm(t, 272.3, 272.8), walk: (evD(t) + 40) / R.dog.STRIDE, walkAmt: sm(t, EV.w - 0.1, EV.w + 0.2), happy: 0.5, wag: hold(t, 268, 272.6, 0.5), headTurn: 0.3 }),
  root: (t) => { const x = EV.dx; return { x, y: RO.walkY(x, evCam(t)) - 4, s: RS }; },
};
const windEve = { pose: (t) => ({ t, face: -1, push: hold(t, 275.2, 278.8, 0.3), gentle: 0.6, smile: 0.85 }), root: (t) => ({ x: lerp(-220, 330, s5(span(t, 274.0, 275.3))), y: 330, s: 0.6 }) };
const shotEve = (g, t) => {
  S.paperBg(g);
  const gy = RO.walkY(EV.bx, 0);
  const c = camPath(t, V(930, gy, 1.6, 800), [[272.8, 275.0, V(900, gy, 1.1, 770)]]);
  SC.drawRoad(g, t, c, 'evening', { camX: TCX + evCam(t), windAmt: 0.06 + 0.3 * hold(t, 275.2, 279.4, 0.5), dir: 1,
    behind: (h) => { if (t > 273.8) { drawRig(h, R.wind, windEve, t, 273.5, { shadow: false }); breath(h, windEve, t, 273.5, [EV.bx - 30, RO.walkY(EV.bx, evCam(t)) - 240], 0.3 * hold(t, 275.3, 278.7, 0.4), 0.8, 11); } },
    actors: (h) => drawCast(h, [item(R.bad, badgerEve, t, 267), item(R.dog, dogEve, t, 267)]) });
};

// ================================================================ HOME BY THE FIRE (s6): 279.4 .. 292.6, goodnight 312.2 ..
const CH = HO.chair, RUG = HO.rug;
const pegs = (h) => { drawCoat(h, 'hang', HO.peg.x, HO.peg.y, 1, { face: 1 }); drawHat(h, HO.peg.x - 96, HO.peg.y + 6, -0.15, 0.9, { face: 1 }); };
function homeCast(h, t, bp, dp, since) {
  drawArmchair(h, 'back', CH.x, CH.y, CH.s, 1);
  drawRig(h, R.bad, { pose: bp, root: () => ({ x: CH.x, y: CH.y, s: CH.s }) }, t, since, { shadow: false });
  drawArmchair(h, 'front', CH.x, CH.y, CH.s, 1);
  drawRig(h, R.dog, { pose: dp, root: () => ({ x: RUG.x, y: RUG.y, s: RUG.s }) }, t, since);
}
const badgerSoup = (t) => ({ t, face: 1, sitChair: 1, coat: 0, hat: 0, bowl: 1, sip: hold(t, 283.4, 284.3, 0.3) + hold(t, 292.0, 293, 0.3), warm: 0.6, happy: 0.7 * hold(t, 289.4, 291.8, 0.3),
  headTurn: 0.18 + 0.25 * hold(t, 286.3, 288.6, 0.4), mouth: bTalk(t) });
const dogSoup = (t) => ({ t, face: -1, lie: 1, happy: 0.6, wag: hold(t, 286.5, 288.4, 0.4) + 0.5 * hold(t, 289.6, 291.6, 0.4), headTilt: 0.15 * hold(t, 287.0, 288.5, 0.4), headTurn: 0.4 });
const shotHome = (g, t) => {
  S.paperBg(g);
  const c = camPath(t, HV(HO.view.fire, 0.95), [[280.0, 283.0, HV(HO.view.fire)], [284.3, 285.8, view(640, 620, 1.75)], [286.2, 287.6, HV(HO.view.chair, 0.95, -60)], [289.2, 291.6, HV(HO.view.fire, 1.04)]]);
  SC.drawHome(g, t, c, 'evening', { kettle: 0.4 + 0.6 * hold(t, 284.4, 286.4, 0.5), actors: (h) => { pegs(h); homeCast(h, t, badgerSoup, dogSoup, 279); } });
};
const badgerNight = (t) => ({ t, face: 1, sitChair: 1, coat: 0, hat: 0, yawn: phase(t, 312.7, 2.2), sleepy: 0.5 + 0.5 * sm(t, 312.4, 314.6), doze: sm(t, 314.6, 315.8), sleep: sm(t, 314.8, 316) });
const dogNight = (t) => ({ t, face: -1, lie: 1, sleep: 1 });
const homeNight = (camf, since = 312) => (g, t) => {
  S.paperBg(g);
  SC.drawHome(g, t, camf(t), 'goodnight', { actors: (h) => { pegs(h); homeCast(h, t, t < 330 ? badgerNight : (tt) => ({ ...badgerNight(tt), yawn: 0 }), dogNight, t < 330 ? since : 330); },
    after: (h) => zzz(h, t, RUG.x + 40, RUG.y - 120, 313.0, 1e9) });
};

// ================================================================ THE COTTAGE: sunset (n18) and night (n18, n19, n21, the tail)
const sunSet = { pose: (t) => ({ t, face: 1, sleepy: 1, yawn: phase(t, 294.0, 2.2), intensity: 0.6 }), root: (t) => ({ x: CO.setSun.x, y: CO.setSun.y - 110 + 270 * sm(t, 293.8, 298.8), s: CO.setSun.s }) };
const shotSunset = (g, t) => { S.paperBg(g); SC.drawCottage(g, t, camPath(t, HV(CO.view.sunset), [[295.8, 298.8, HV(CO.view.wide, 1.05)]]), 'sunset', { sun: (h) => drawRig(h, R.sun, sunSet, t, 292, { shadow: false }) }); };
// the Wind sweeps in and curls once round the chimney (behind it on the far half), then hums by it
const WC = { in: [304.4, 305.25], loop: [305.25, 307.5] };
function windCurl(t) {
  const P = CO.wind, C = CO.chimney, rx = P.x - C.x;
  if (t < WC.in[1]) { const k = s5(span(t, WC.in[0], WC.in[1])); return { x: lerp(2100, P.x, k), y: P.y - 80 * (1 - k), back: false }; }
  const a = 2 * Math.PI * s5(span(t, WC.loop[0], WC.loop[1]));
  return { x: C.x + rx * Math.cos(a), y: P.y - 30 * Math.sin(a), back: Math.sin(a) > 0 };
}
const windNight = { pose: (t) => ({ t, face: 1, hum: sm(t, 307.4, 308.2), gentle: 1 - sm(t, 307.4, 308.2), smile: 0.8 }), root: (t) => { const p = windCurl(t); return { x: p.x, y: p.y, s: CO.wind.s }; } };
const cottageNight = (camf, o = {}) => (g, t) => {
  S.paperBg(g);
  const on = t > WC.in[0], p = windCurl(t), wd = (h) => { drawRig(h, R.wind, windNight, t, 304, { shadow: false }); SC.notes(h, t, CO.wind.x - 80, CO.wind.y - 40, sm(t, 307.6, 308.6), 3, 0.8, '#f0ecff'); };
  SC.drawCottage(g, t, camf(t), 'night', { moonRise: (t - 299) * 8, behind: (h) => { if (on && p.back) wd(h); }, actors: (h) => { if (on && !p.back) wd(h); } });
};

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n21'), END = S.TL.duration;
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
    R.bad = makeBadger3(2, 7); R.dog = makeBiscuit3(2, 43); R.wind = makeWind3(2, 7); R.sun = makeSun3(2, 7);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false);
    // the sets paint their layers on first use (cached per mood): a worker rendering one range only paints what it shows
    // the windy road: he strolls in and stops on a resting step
    BW_D = Math.ceil((BW.x1 - BW.x0) / RS / R.bad.STRIDE * 2) / 2 * R.bad.STRIDE;
    // the hat: where it leaves his head, where it comes to rest (back down the road, clear of Biscuit)
    { const h = R.bad.hatAt(badgerWind.pose, HAT_T - 0.01, { ...oOf(badgerWind, HAT_T - 0.01), since: 89 }); HAT0 = { x: h.x, y: h.y, rot: h.rot || 0 };
      const rx = 300; HAT_REST = { x: rx, y: wgy(rx) - 10 * RS }; }
    // Biscuit: stops behind him; bounds to where his mouth (nose down) meets the hat; trots it back so his mouth meets the
    // badger's reaching paw
    { DW_X.stop = BW.x1 - DGAP;
      const m = R.dog.mouth({ t: 0, face: 1, sniff: 1 }, { x: 0, y: 0, scale: RS }); DW_X.catch = HAT_REST.x - m.x - 4; DW_BD = (DW_X.stop - DW_X.catch) / RS;
      const md = R.dog.mouth({ t: 0, face: -1 }, { x: 0, y: 0, scale: RS });
      REACH = { x: 96, y: md.y / RS + 6 };
      const hn = R.bad.hands({ t: 0, face: 1, reach: 1, reachX: REACH.x, reachY: REACH.y, windAmt: 0.6, windDir: -1 }, { x: BW.x1, y: 0, scale: RS }).near;
      DW_X.give = hn.x - md.x - 10; DW_TD = (DW_X.give - DW_X.catch) / RS; }
    // under the tree: the folded coat behind him, the apple on its twig where his reaching paw closes on it, Biscuit
    // sitting where his mouth meets the offered apple
    COAT_AT = { x: TB_X - 150, y: TB_Y + 8 };
    { const hn = R.bad.hands({ ...badgerTree.pose(TC_APPLE), reach: 1 }, { x: TB_X, y: TB_Y, scale: RS }).near; APPLE_SRC = { x: hn.x + 2, y: hn.y - 12 * RS };
      const ho = R.bad.hands({ ...badgerTree.pose(216.5), offer: 1, reach: 0 }, { x: TB_X, y: TB_Y, scale: RS }).near;
      const md = R.dog.mouth({ t: 0, face: 1, sit: 1, beg: 1 }, { x: 0, y: 0, scale: RS }); TD_X = ho.x + 14 - md.x + TD_GAP; TD_X0 = TD_X + 120; }
    console.warn('[story] spots', JSON.stringify({ BW_D, HAT0, HAT_REST, DW_X, REACH, APPLE_SRC, TD_X, TD_X0, COAT_AT }));
    const NV = (dz = 1, dx = 0, dy = 0) => HV(HO.view.fire, dz, dx, dy), CV = (v, dz = 1, dx = 0, dy = 0) => HV(CO.view[v], dz, dx, dy);
    const LONG = treeShot(cams(V(860, TB_Y, 1.5, 800), [[257.2, 259.6, V(860, TB_Y, 1.75, 800)], [260.2, 263.4, V(900, TB_Y, 1.1, 760)]]), { since: 256.5, sky: true, wind: (t) => 0.08 + 0.2 * hold(t, 257.1, 259.8, 0.5) });
    SHOTS = [
      [0, drawTitle],
      [5.6, shotSky1, 1.8],
      [51.2, shotRoad, 1.6],
      [74.0, shotSky2, 1.0],
      [89.2, shotWind, 1.0],
      [131.7, shotSheep, 0],
      [137.4, shotWind, 0],
      [155.5, shotFlop, 1.0],
      [174.6, shotSun, 1.2],
      [207.9, treeShot(cams(HV(RO.view.tree, 0.97), [[208.6, 210.4, V(TB_X + 40, TB_Y, 1.7, 800)], [211.0, 212.6, V(TB_X + 60, TB_Y, 1.75, 800)], [213.4, 214.8, V(TB_X + 50, TB_Y, 1.95, 830)], [214.9, 216.4, V(TB_X + 70, TB_Y, 2.05, 810)]])), 0],
      [220.4, shotLesson, 1.2],
      [256.9, LONG, 0],
      [267.6, shotEve, 1.8],
      [279.4, shotHome, 1.8],
      [292.6, shotSunset, 1.8],
      [299.0, cottageNight(cams(CV('wide'), [[303.6, 305.4, CV('chimney')], [309.4, 312.0, view(1100, 480, 1.3)]])), 2.0],
      [312.2, homeNight(cams(NV(0.95), [[313.2, 315.0, HV(HO.view.rug)], { cut: 315.9, v: view(1230, 340, 2.2) }, [316.0, 317.5, view(1230, 330, 2.3)], { cut: 317.6, v: NV(0.92) }, [317.7, 322.6, NV(0.98)]])), 1.6],
      [322.6, cottageNight(cams(CV('wide'), [[323.0, 333.0, CV('window', 0.85)]])), 1.6],
      [332.4, homeNight(cams(NV(1.0, -40), [[332.6, 345.0, NV(1.12)]])), 2.0],
      [345.0, cottageNight(cams(CV('chimney', 0.9), [[345.2, 362.0, CV('chimney', 1.0)]])), 1.8],
      [362, homeNight(cams(HV(HO.view.rug, 0.95), [[362, 400, HV(HO.view.rug, 1.08)]])), 6.0],
      [398, cottageNight(cams(CV('wide', 1.05), [[398, 438, CV('wide', 1.0)]])), 6.0],
      [436, homeNight(cams(HV(HO.view.chair, 0.95), [[436, 470, NV(1.0)]])), 6.0],
      [468, cottageNight(cams(CV('window', 0.9), [[468, 510, CV('wide', 1.02)]])), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
