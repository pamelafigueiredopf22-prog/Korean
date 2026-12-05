// The Lion and the Mouse: shots, camera, timing and acting (lion3 + mouse3 on the painted sets of scene.js).
//
// The cast are rigs, always drawn with drawAt (follow-through) from a pose FUNCTION of time, so every number eases and
// nothing pops. Each place is one continuous performance (the glade at dusk, the forest, the mouse's home, the run,
// the summer night); the shots are cameras on it, eased, cut or dissolved. Walks and runs are distance-driven (walk =
// distance / stride, from a monotone distance curve), so feet never slide; on the run the ground itself scrolls under
// her at exactly her speed. The mouse is drawn at half the lion's scale. Talking mouths follow the voice envelope of
// whoever is speaking. The net is draped over the lion's actual outline every frame (rect.profile), and the ropes the
// mouse bites are found on that same drape, so she gnaws where the rope really is; each snap lands on a narration beat.
// Phrase onsets (WORD) were measured from the voice envelope (build/lion-and-mouse/timeline.json, 24 Hz).
import { W, H, canvas, clamp, lerp, span, rgba, pool, ease } from '../../engine/watercolor.js';
import { INK, cam, zzz, makeStage } from '../../engine/stage.js';
import { makeLionRig } from '../../engine/characters/lion3.js';
import { makeMouse3, climbOffset, hopX } from '../../engine/characters/mouse3.js';
import { view, GLADE, drawGlade, drawMoonPhases, RUN_PAN, runParallax, drawRunParallax, HILLS, drawHills, HOME, drawHome,
  FOREST, NET, drawForest, netCutPoint, softStars } from './scene.js';

let S;
const R = {};
const TAU = Math.PI * 2;
const say = (id, t) => S.talking(id, t);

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
// a monotone cubic through [[t, v, slope?], ...]: a distance that never goes backwards
function monotone(keys) {
  const n = keys.length, T = keys.map((k) => k[0]), Vv = keys.map((k) => k[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (Vv[i + 1] - Vv[i]) / (T[i + 1] - T[i]);
  m[0] = keys[0][2] ?? d[0]; m[n - 1] = keys[n - 1][2] ?? d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = keys[i][2] ?? (d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (t) => {
    if (t <= T[0]) return Vv[0];
    if (t >= T[n - 1]) return Vv[n - 1];
    let i = 0; while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * Vv[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Vv[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}
function walkDist(u) {
  const a = 0.3, v = 1 / (1 - a);
  if (u <= 0) return 0; if (u >= 1) return 1;
  if (u < a) return v * u * u / (2 * a);
  if (u > 1 - a) return 1 - v * (1 - u) * (1 - u) / (2 * a);
  return v * (a / 2 + (u - a));
}

// phrase onsets measured from the voice envelope
const WORD = {
  lived: 15.06, big: 18.44, mane: 20.52, sleepy: 26.46, lay: 28.34, asleep: 32.3,
  mouse: 34.49, pitter: 38.82, rush: 42.51, look: 44.46, ran: 48.21, nose: 49.6,
  eye: 51.66, gently: 55.58, paw: 57.33, tail: 58.7,
  well: 61.82, tickling: 63.98, dream: 65.44, oh: 70.0, sorry: 70.58, mean: 71.62, hurrying: 75.12,
  please: 77.51, maybe: 79.84, help: 81.09, chuckle: 84.54, deep: 86.71, thunder: 89.33,
  hoho: 92.74, you: 93.57, helpme: 94.57, small: 96.24, still: 100.3, off: 102.26, hurry: 103.72,
  lifted: 106.5, letgo: 108.55, thanks: 111.58, kind: 112.91, never: 115.04,
  scampered: 118.25, stars: 120.71, oneByOne: 121.83, days: 125.2, round: 127.12,
  walking: 135.66, looking: 138.12, hidden: 141.18, net: 142.93, hunters: 145.13,
  swish: 148.73, fell: 149.23, pulled: 150.85, wriggled: 153.31, held: 157.19,
  ohdear: 159.8, cannot: 163.05, lifted2: 166.21, roar: 168.16, rolled: 169.54,
  heard: 178.26, knew: 180.8, friend: 184.06, needs: 186.64, coming: 188.39,
  pitter2: 190.47, grass: 192.43, roots: 193.8, ferns: 195.01, fast: 196.47,
  worry: 199.54, still2: 201.46, know: 203.75, teeth: 209.67, nibble: 211.96,
  snapped: 215.51, another: 217.22, another2: 218.31, atLast: 219.51, fellAway: 220.56, free: 222.64,
  saved: 227.2, laughed: 229.61, right: 233.32, kindToMe: 235.33, scared: 237.04, soNow: 239.83,
  friends: 247.89, summer: 252.61, glow: 257.44, littlest: 268.65, biggest: 269.36,
  yawning: 272.2, curled: 274.58, inside: 277.66, stars2: 282.26, quiet: 284.18, close: 286.51, goodnight: 291.29,
};

// ---------------------------------------------------------------- actors
// An actor moves only sideways, turns round on the spot, and is drawn with drawAt.
//   rig, s, x0, y (feet), face0 (+1 facing right, -1 facing left)
//   dist(t): distance travelled so far (page px, >= 0, monotone) along the facing direction of the moment, or
//   moves [{ t0, t1, to | by }] (eased walks snapped to whole half-cycles)
//   turns [{ a, b, swap }]: turn 0 -> 1 from a to b, mirror at swap (turn 0, fresh follow-through)
//   dx(t), dy(t): extra root offsets (not walking: hops, climbs);  pose(t) -> state
function actor(o) {
  const half = 0.5 * o.s * o.rig.STRIDE;
  const turns = o.turns || [];
  const faceAt = (t) => { let f = o.face0; for (const T of turns) if (t >= T.swap) f = -f; return f; };
  let from = o.x0;
  const moves = (o.moves || []).map((m) => {
    const to = m.by !== undefined ? from + m.by : m.to;
    const d = Math.round((to - from) / half) * half, r = { ...m, from, d };
    if (d * faceAt(m.t0 + 1e-3) < 0) console.warn('[story] walking backwards!', o.name, JSON.stringify(m));
    from += d; return r;
  });
  // a free distance curve: each piece goes the way the actor faces at its start
  const segs = o.legs || [];
  const A = {
    name: o.name, rig: o.rig, s: o.s, o,
    x(t) {
      let x = o.x0;
      for (const m of moves) x += m.d * walkDist(clamp((t - m.t0) / (m.t1 - m.t0)));
      for (const L of segs) x += faceAt(L.t0 + 1e-3) * (L.d(Math.max(L.t0, Math.min(t, L.t1))) - L.d(L.t0));
      return x + (o.dx ? o.dx(t) : 0);
    },
    y(t) { return o.y + (o.dy ? o.dy(t) : 0); },
    face: faceAt,
    since(t, s0) { let s = s0; for (const T of turns) if (t >= T.swap) s = Math.max(s, T.swap); return s; },
    st(t) {
      let walk = 0, amt = 0;
      for (const m of moves) {
        walk += Math.abs(m.d) * walkDist(clamp((t - m.t0) / (m.t1 - m.t0))) / (o.s * o.rig.STRIDE);
        amt = Math.max(amt, bump(t, m.t0 - 0.15, m.t0 + 0.3, m.t1 - 0.3, m.t1 + 0.15));
      }
      for (const L of segs) {
        walk += (L.d(Math.max(L.t0, Math.min(t, L.t1))) - L.d(L.t0)) / (o.s * o.rig.STRIDE);
        amt = Math.max(amt, L.amt ? L.amt(t) : bump(t, L.t0 - 0.1, L.t0 + 0.25, L.t1 - 0.3, L.t1 + 0.1));
      }
      let turn = 0;
      for (const T of turns) if (t >= T.a - 0.02 && t < T.swap) turn = sm(t, T.a, T.b);
      const st = { t, walk, walkAmt: amt, turn, ...(o.pose ? o.pose(t) : {}) };
      if (st.walkAmt === undefined) st.walkAmt = amt;
      if (st.walkMul !== undefined) st.walkAmt *= st.walkMul;
      return st;
    },
    tf(t, since0) { return { x: A.x(t), y: A.y(t), scale: o.s, face: -A.face(t), since: since0 === undefined ? undefined : A.since(t, since0) }; },
    visible: o.visible || (() => true),
  };
  A.poseFn = (tt) => A.st(tt);
  return A;
}
function drawActor(g, A, t, since0, o = {}) {
  if (!A.visible(t)) return;
  const x = A.x(t), y = A.y(t), f = A.face(t), s = A.s;
  g.save(); g.translate(x, y); g.scale(-f * s, s);
  if (o.shadow !== false && o.layer !== 'front') A.rig.shadow(g, A.st(t), o.shadowH || 0);
  A.rig.drawAt(g, A.poseFn, t, { since: A.since(t, since0), layer: o.layer });
  g.restore();
}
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
// lion (back layer), then whatever goes between (a mouse under his paw or in his mane), then his near paw and tufts
function sandwich(g, lion, t, since0, between) {
  drawActor(g, lion, t, since0, { layer: 'back' });
  if (between) between(g);
  drawActor(g, lion, t, since0, { layer: 'front', shadow: false });
}

// ---------------------------------------------------------------- little effects
// the sound of a gentle roar: soft warm rings drifting out from his mouth (dir -1: to the left)
function roarRings(g, t, x, y, t0, t1, s = 1, dir = -1, k = 1) {
  if (t < t0 || t > t1 + 2.4) return;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const born = t0 + i * (t1 - t0) / 7, u = (t - born) / 2.4;
    if (u <= 0 || u >= 1) continue;
    const r = (30 + 340 * ease(u)) * s, a = k * 0.42 * Math.sin(Math.PI * u) * (1 - u * 0.5);
    g.strokeStyle = `rgba(255,236,196,${a})`; g.lineWidth = (7 - 4.5 * u) * s;
    g.beginPath(); g.arc(x, y, r, dir < 0 ? Math.PI - 0.55 : -0.55, dir < 0 ? Math.PI + 0.55 : 0.55); g.stroke();
  }
  g.restore();
}
// a little firefly that comes close (glow + tiny wings)
function firefly(g, x, y, t, k = 1) {
  if (k <= 0) return;
  const glow = k * (0.65 + 0.35 * Math.sin(t * 2.6));
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(x, y, 0, x, y, 40); gr.addColorStop(0, `rgba(255,240,170,${0.9 * glow})`); gr.addColorStop(0.25, `rgba(255,214,120,${0.35 * glow})`); gr.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = gr; g.fillRect(x - 40, y - 40, 80, 80); g.restore();
  g.save(); g.globalAlpha = 0.5 * k; g.fillStyle = 'rgba(230,230,255,0.6)'; const w = Math.sin(t * 40) * 3;
  g.beginPath(); g.ellipse(x - 3, y - 4, 4, 2 + w * 0.3, -0.5, 0, TAU); g.ellipse(x + 3, y - 4, 4, 2 - w * 0.3, 0.5, 0, TAU); g.fill(); g.restore();
}
// a rope snapping: the two frayed ends flick apart, a puff of fibres and a tiny twinkle (u: 0..1 over ~0.6 s)
function snapBurst(g, x, y, u, s = 1) {
  if (u <= 0 || u >= 1) return;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.42 + 0.2 * Math.sin(i * 7.1), d = (10 + 34 * ease(u) * (0.6 + 0.4 * ((i * 37) % 10) / 10)) * s;
    g.strokeStyle = `rgba(214,186,130,${0.85 * (1 - u)})`; g.lineWidth = 1.6 * s;
    g.beginPath(); g.moveTo(x + Math.cos(a) * d * 0.5, y + Math.sin(a) * d * 0.5 + 18 * u * u * s); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + 26 * u * u * s); g.stroke();
  }
  g.globalCompositeOperation = 'lighter';
  pool(g, x, y, 26 * s, 26 * s, '#fff0c8', 0.5 * (1 - u));
  g.restore();
}
// a sunflower seed (held while she nibbles, then dropped)
function seed(g, x, y, a, s) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.fillStyle = '#4a4038'; g.beginPath(); g.ellipse(0, 0, 9, 5, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(240,232,214,0.85)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-6, -1.5); g.lineTo(6, -1.5); g.moveTo(-5, 1.8); g.lineTo(5, 1.8); g.stroke();
  g.restore();
}

// ================================================================ TITLE CARD (0 .. 5.6)
const TITLE_Y = 860;
const titleLion = (t) => ({ t, lie: 1, sleep: 1 - sm(t, 2.2, 3.4), eyeN: sm(t, 2.3, 3.0), eyeF: sm(t, 3.2, 3.8), smile: 0.8, happy: 0.6 * bump(t, 4.2, 4.6, 5.2, 5.8) });
const titleMouse = (t) => ({ t, wave: bump(t, 1.4, 1.8, 3.6, 4.1), happy: 0.6 * bump(t, 4.0, 4.4, 5.2, 5.8), headTurn: 0.45, smile: 0.85 });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,200,150,0.14)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = INK;
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '112px "Fell"'; g.fillText('The Lion', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Mouse', 960, 365 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 450);
  g.restore();
  g.save(); g.globalAlpha = span(t, 0.2, 1.4);
  pool(g, 1100, TITLE_Y + 4, 420, 24, '#8a7058', 0.2);
  const ls = 0.62, ms = 0.31;
  g.save(); g.translate(1240, TITLE_Y); g.scale(ls, ls); R.lion.shadow(g, titleLion(t)); R.lion.drawAt(g, titleLion, t, { since: 0 }); g.restore();
  g.save(); g.translate(760, TITLE_Y); g.scale(-ms, ms); R.mouse.shadow(g, titleMouse(t)); R.mouse.drawAt(g, titleMouse, t, { since: 0 }); g.restore();
  g.restore();
}

// ================================================================ THE GLADE AT DUSK (n01 .. m03), then night, then days
// The lion lies under his old oak, facing left. n02 he lifts his head, proud; shakes out his warm mane; n03 a big
// yawn and he settles to sleep. n04 the mouse comes scurrying along the grass from the right, n05 glancing back as she
// runs, and leaps right over his sleeping nose; she lands, stops short with a squeak. n06 he opens one big golden eye,
// then the other; she tiptoes away... and very gently his paw comes down on the end of her tail. She looks back at him
// over her shoulder while they talk; he chuckles; he lifts his paw and lets her go; she turns round to thank him,
// waves, and scampers away into the grass as night falls.
const GL = { x: GLADE.lion.x, y: GLADE.groundAt(GLADE.lion.x), s: 0.8 };
const GMS = GL.s * 0.5;
const PR = 70, PY = 5;                                // the paw's reach and resting height on her tail (lion units)
let glade, GSP;                                       // the cast, and spots measured from the rigs
function lionGladePose(t) {
  const awake1 = sm(t, WORD.lived + 0.1, WORD.lived + 1.7) * (1 - sm(t, WORD.lay - 0.2, WORD.asleep + 0.3));
  const awake2 = sm(t, WORD.eye + 0.1, WORD.eye + 0.8) * (1 - sm(t, 118.2, 121.0));
  const drowsy = t > 45 && t < 60 ? sm(t, WORD.eye - 0.3, WORD.eye + 0.3) * (1 - sm(t, 54.4, 56.4)) : 0;   // head still down, one eye open
  const pawUp = bump(t, WORD.paw, WORD.paw + 0.5, WORD.paw + 1.05, WORD.paw + 1.6) + bump(t, WORD.lifted + 0.1, WORD.lifted + 0.7, WORD.letgo - 0.2, WORD.letgo + 0.6);
  const reach = PR * sm(t, WORD.paw + 0.2, WORD.paw + 1.5) * (1 - sm(t, WORD.letgo - 0.3, WORD.letgo + 0.9));
  const py = PY * sm(t, WORD.paw + 1.0, WORD.paw + 1.6) * (1 - sm(t, WORD.lifted, WORD.lifted + 0.4));
  const chk = 0.85 * hold(t, 85.0, 91.4, 0.5) + 0.55 * hold(t, 92.7, 94.4, 0.3);
  return {
    lie: 1, sleep: 1 - Math.max(awake1, awake2), tired: 0.85 * drowsy,
    eyeN: t < 45 ? 0.9 : sm(t, WORD.eye + 0.2, WORD.eye + 1.0) * 0.95, eyeF: t < 45 ? 0.9 : 0.95 * sm(t, 54.6, 55.3),
    browUp: 0.45 * bump(t, 52.0, 52.6, 55.0, 56.0) + 0.35 * bump(t, 80.9, 81.4, 83.0, 84.0) + 0.3 * hold(t, 62.0, 63.6),
    headTilt: 0.14 * bump(t, WORD.big - 0.2, WORD.big + 0.4, 20.0, 20.6) - 0.08 * hold(t, 57.5, 117.0, 0.8) + 0.06 * bump(t, 62.6, 63.0, 63.6, 64.2) - 0.06 * bump(t, 96.0, 96.6, 98.6, 99.4),
    headTurn: 0.25 * bump(t, 22.2, 23.4, 24.6, 25.6) - 0.18 * hold(t, 58.0, 116.5, 0.8),
    smile: 0.6 + 0.3 * hold(t, 16, 24) + 0.3 * hold(t, 100.6, 117, 0.6),
    shake: phase(t, WORD.mane + 0.2, 1.7), maneFluff: bump(t, WORD.mane + 0.1, WORD.mane + 0.6, 23.0, 24.5),
    happy: 0.7 * bump(t, 22.0, 22.4, 23.6, 24.2) + 0.5 * bump(t, 100.8, 101.2, 102.0, 102.5) + 0.4 * bump(t, 112.6, 113.0, 114.4, 115.0),
    yawn: phase(t, WORD.sleepy - 0.3, 3.0), sleepy: 0.8 * bump(t, 28.6, 29.6, 31.4, 32.6) + 0.35 * bump(t, WORD.dream - 0.2, WORD.dream + 0.4, 67.6, 68.4) + 0.3 * bump(t, WORD.hurry, WORD.hurry + 0.4, 105.4, 106.0),
    earsBack: -0.4 * bump(t, 49.3, 49.5, 49.9, 50.4),
    mouth: Math.max(say('l01', t), say('l02', t), say('l03', t)) * 0.9,
    chuckle: chk, grateful: 0.5 * bump(t, 112.6, 113.2, 115.6, 116.4),
    pawLift: pawUp, pawReach: reach, pawY: py,
  };
}
function makeGlade() {
  const lion = actor({ name: 'lion', rig: R.lion, s: GL.s, x0: GL.x, y: GL.y, face0: -1, pose: lionGladePose });
  const tf = lion.tf(0);
  const nose = R.lion.noseAt(() => ({ t: 0, lie: 1, sleep: 1 }), 0, tf);
  const head = R.lion.headAt(() => ({ t: 0, lie: 1 }), 0, tf);
  const pad = R.lion.pawPadAt(() => ({ t: 0, lie: 1, pawReach: PR, pawY: PY }), 0, tf);
  const pad0 = R.lion.pawPadAt(() => ({ t: 0, lie: 1 }), 0, tf);
  // the mouse: her tail tip lies under the pad when she has tiptoed away; she leapt his nose from the right
  const TAIL = 150 * GMS, MY = GL.y + 10;
  const xEnd = pad.x - TAIL, tip = 2 * R.mouse.STRIDE * GMS, xLand = xEnd + tip;
  const hopH = Math.max(80, (MY - nose.y) / GMS + 8), xHop0 = nose.x + 90, x0 = 1790;
  const D1 = x0 - xHop0, D2 = x0 - xLand;
  const run = monotone([[WORD.mouse - 0.1, 0, 70], [WORD.ran + 0.6, D1 - 60], [48.95, D1], [49.95, D2 - 12], [50.5, D2, 0]]);
  const hopU = (t) => clamp((t - 48.7) / 1.4);
  const mouse = actor({ name: 'mouse', rig: R.mouse, s: GMS, x0, y: MY, face0: -1, visible: (t) => t > 33.6,
    turns: [{ a: 109.1, b: 110.2, swap: 110.25 }, { a: 116.5, b: 117.5, swap: 117.55 }],
    legs: [
      { t0: WORD.mouse - 0.1, t1: 50.5, d: run, amt: (t) => sm(t, 34.3, 34.6) * (1 - 0.9 * bump(t, 48.85, 49.0, 49.7, 49.85)) * (1 - sm(t, 50.2, 50.6)) },
      { t0: 55.7, t1: 57.5, d: (t) => tip * walkDist((t - 55.7) / 1.8) },
      { t0: 117.6, t1: 120.6, d: monotone([[117.6, 0, 0], [118.4, 90], [120.6, 900]]), amt: (t) => sm(t, 117.5, 117.8) },
    ],
    pose: (t) => ({
      scurry: 0.9 * sm(t, 34.3, 34.8) * (1 - sm(t, 50.0, 50.5)) + sm(t, 117.6, 118.0), hop: phase(t, 48.7, 1.4), hopHeight: hopH,
      squeak: bump(t, 50.3, 50.5, 51.2, 51.8) + bump(t, 58.85, 59.0, 59.8, 60.6) + 0.7 * bump(t, WORD.oh - 0.05, WORD.oh + 0.15, 70.5, 70.9),
      headTurn: 0.6 * bump(t, WORD.look, WORD.look + 0.5, 46.2, 46.8) + 0.55 * bump(t, 50.8, 51.4, 54.6, 55.4) + 0.75 * hold(t, 60.0, 108.8, 0.7) + 0.2 * hold(t, 110.4, 116.4),
      eyeBig: 0.7 * bump(t, 52.0, 52.4, 55.0, 55.6) + 0.5 * bump(t, 108.6, 108.9, 109.6, 110.2),
      shy: 0.6 * hold(t, 61.0, 69.6, 0.4) + 0.4 * hold(t, 96.3, 99.6, 0.3), sheepish: 0.8 * hold(t, WORD.sorry + 0.1, 74.4, 0.4) + 0.5 * hold(t, 86.0, 91.2, 0.5),
      explain: 0.7 * hold(t, WORD.hurrying, 76.6, 0.3), plead: hold(t, WORD.please, 80.4, 0.4) + 0.5 * hold(t, 82.6, 84.0, 0.3),
      cheer: 0.6 * bump(t, WORD.help - 0.1, WORD.help + 0.3, 82.2, 82.7), toes: 0.6 * hold(t, WORD.small + 0.2, 98.2, 0.4),
      thank: hold(t, WORD.thanks + 0.05, 113.8, 0.35), wave: hold(t, WORD.never + 0.1, 116.3, 0.35),
      happy: 0.6 * hold(t, 100.8, 105.4, 0.5) + 0.8 * hold(t, 110.4, 116.4, 0.4), smile: 0.55 + 0.35 * hold(t, 100.8, 117, 0.6) - 0.3 * hold(t, 58.9, 77.2, 0.5),
      sad: 0.5 * hold(t, 59.2, 69.6, 0.5), earsBack: 0.3 * hold(t, 61.0, 77.3, 0.6),
      mouth: Math.max(say('m01', t), say('m02', t), say('m03', t)) * 0.9,
      tailLift: 0.25 * hold(t, 34.6, 49.8, 0.3) - 0.35 * hold(t, 59.0, 108.6, 0.4),
    }),
  });
  glade = { lion, mouse };
  GSP = { nose, head, pad, pad0, xEnd, xLand, xHop0 };
  console.warn('[story] glade', JSON.stringify({ nose: [nose.x | 0, nose.y | 0], head: [head.x | 0, head.y | 0], pad: [pad.x | 0, pad.y | 0], pad0: [pad0.x | 0, pad0.y | 0], xEnd: xEnd | 0, xLand: xLand | 0, hopH: hopH | 0 }));
}
function gladeActors(h, t, since0, night = 0) {
  const { lion, mouse } = glade;
  const col = night ? '#262a5c' : '#e8906a', a = night ? 0.33 * night : 0.08;
  tinted(h, col, a, (hh) => { sandwich(hh, lion, t, since0, null); if (t < 121) drawActor(hh, mouse, t, since0); });
}
// the shots on the glade
const camGladeA = (t) => camPath(t, V(1220, 846, 1.12), [
  [7.4, 14.2, V(980, 846, 1.0, 806)],                      // the quiet forest's edge, the gold grass
  [14.6, 18.2, V(GSP.head.x + 70, 846, 1.75)],              // "there lived a great lion"
  [20.2, 22.0, V(GSP.head.x + 40, 846, 2.0)],               // his warm mane
  [24.4, 28.6, V(860, 846, 1.35)],                         // under his favourite old tree
  [30.6, 34.4, V(820, 846, 1.45)],
]);
function camGladeB(t) {
  const mx = glade.mouse.x(t);
  const track = V(clamp(mx - 140, 400, 1700), 846, 2.0);
  const fixed = camPath(t, V(GSP.nose.x + 200, 846, 1.65), [[47.6, 49.4, V(GSP.nose.x + 40, 846, 1.95)]]);
  return mixv(track, fixed, sm(t, 41.6, 46.4));
}
const camGladeC = (t) => {
  const mid = (GSP.xEnd + GSP.head.x) / 2, mx = GSP.xEnd;
  return camPath(t, V(GSP.head.x - 30, 846, 2.5, 760), [
    [55.4, 57.8, V(mid, 846, 2.05)],                       // the paw comes down on her tail
    [69.4, 71.0, V(mx + 90, 846, 2.2)],                    // m01: close on her
    [76.9, 78.6, V(mx + 110, 846, 2.1)],
    [83.8, 86.0, V(mid, 846, 1.95)],                       // the chuckle
    [92.2, 93.6, V(mid + 40, 846, 2.15)],
    [99.8, 101.4, V(mid, 846, 2.0)],
    [105.8, 107.6, V(mid - 10, 846, 2.15)],                // he lifts his paw
    [110.6, 112.2, V(mx + 90, 846, 2.15)],                 // thank you!
    [116.0, 118.8, V(mx - 100, 846, 1.6)],                 // she scampers off
  ]);
};
function drawGladeDusk(g, t, c, since0) { S.paperBg(g); drawGlade(g, t, c, 'dusk', { actors: (h) => gladeActors(h, t, since0) }); }
function drawGladeNight(g, t) {
  S.paperBg(g);
  const c = camPath(t, V(780, 846, 1.5), [[119.0, 124.6, V(960, 846, 1.0, 806)]]);
  drawGlade(g, t, c, 'night', { starsAppear: WORD.stars - 0.2, fireflies: 8, actors: (h) => gladeActors(h, t, 116, 1),
    after: (h) => zzz(h, t, GSP.head.x - 20, GSP.head.y - 80, 121.5, 1e9) });
}
function drawDays(g, t) {
  S.paperBg(g);
  const k = sm(t, 125.6, 132.6);
  drawMoonPhases(g, t, k, { c: camPath(t, V(960, 846, 1.0, 806), [[125.2, 133.4, V(1040, 846, 1.06, 800)]]), actors: (h) => gladeActors(h, t, 116, 1),
    after: (h) => zzz(h, t, GSP.head.x - 20, GSP.head.y - 80, 121.5, 1e9) });
}

// ================================================================ THE FOREST AND THE NET (n11 .. n14), and the rescue (m05 .. n19)
// He pads in from the right looking for a cool place to rest, looks about, lies down with a contented sigh; the
// camera finds the bundle of rope hidden in the leaves above him. Swish: the net drops and drapes itself over him;
// he is surprised, pulls and pushes and wriggles, then lies tired and worried; he lifts his head and gives a long,
// low, sleepy roar (soft rings rolling away through the trees). Later, by night, the mouse scurries in, talks to him,
// and nibbles the ropes one by one (each snap on its word); the net slides away; he shakes out his mane, thanks her,
// and nuzzles her; the very best of friends.
const FT = { x: FOREST.trap.x + 40, y: FOREST.trap.y, s: 0.74 };
const FMS = FT.s * 0.5;
const FREE = WORD.fellAway + 0.3;                                    // the net starts to slide away
const SNAPS = [WORD.snapped + 0.55, WORD.another + 0.15, WORD.another2 + 0.45, 219.45, 219.9, 220.3, 220.7];
let forest, FSP;
const netK = (t) => sm(t, WORD.swish + 0.02, WORD.swish + 0.95);
// ropes cut so far: each one frays while she gnaws and snaps on its beat
function netCuts(t) {
  let c = 0;
  SNAPS.forEach((ts, i) => { const t0 = i === 0 ? 209.2 : SNAPS[i - 1] + 0.15; c += i < 3 ? 0.8 * clamp((t - t0) / (ts - t0)) ** 1.5 + 0.2 * sm(t, ts - 0.04, ts + 0.04) : sm(t, ts - 0.15, ts + 0.1); });
  return c;
}
function lionForestPose(t) {
  const struggle = hold(t, WORD.pulled - 0.2, 156.8, 0.7);
  const tired = sm(t, 156.6, 158.4) * (1 - 0.65 * hold(t, 166.6, 173.0, 0.8)) * (1 - sm(t, 199.8, 201.6) * 0.6) * (1 - sm(t, FREE, FREE + 1.0));
  return {
    lie: sm(t, 140.4, 142.8), headTurn: 0.45 * bump(t, WORD.looking, WORD.looking + 0.7, 139.0, 139.8) - 0.25 * bump(t, 139.3, 139.9, 140.4, 141.0) - 0.2 * hold(t, 200, 250, 1),
    happy: 0.6 * bump(t, 142.6, 143.1, 144.2, 145.0) + 0.6 * bump(t, 222.8, 223.2, 224.8, 225.6) + 0.5 * hold(t, 243.6, 250, 0.6) + 0.45 * bump(t, 239.9, 240.3, 241.0, 241.4),
    sleepy: 0.55 * hold(t, 144.6, 148.5, 0.6),
    surprise: bump(t, WORD.swish + 0.05, WORD.swish + 0.3, 150.0, 150.8) + 0.4 * bump(t, 199.7, 200.0, 200.8, 201.4) + 0.6 * bump(t, FREE + 0.6, FREE + 0.9, FREE + 1.6, FREE + 2.0),
    struggle, worry: 0.6 * hold(t, 150.2, 165.8, 0.6) + 0.3 * hold(t, 173.4, 203.6, 0.6), tired,
    sad: 0.8 * hold(t, WORD.ohdear - 0.2, 166.0, 0.5) + 0.4 * hold(t, 173.4, 203.6, 0.6),
    roar: hold(t, WORD.roar + 0.1, 172.9, 0.6), headTilt: 0.18 * hold(t, WORD.lifted2 + 0.2, 168.3, 0.6) - 0.1 * hold(t, 200.4, 221.0, 0.6),
    eyeBig: 0.3 * bump(t, 216.0, 216.2, 216.6, 217.0) + 0.3 * bump(t, 217.6, 217.8, 218.2, 218.6),
    smile: lerp(0.6, 0.2, hold(t, 149, 203.6, 0.6)) + 0.4 * hold(t, 223.0, 250, 0.6),
    shake: phase(t, FREE + 2.2, 1.7), grateful: hold(t, 225.8, 234.2, 0.5) + 0.5 * hold(t, 243.4, 250, 0.6),
    chuckle: 0.45 * hold(t, WORD.laughed, 231.0, 0.3) + 0.35 * hold(t, 246.8, 249.6, 0.4),
    nuzzle: hold(t, 233.9, 235.6, 0.5) + hold(t, 241.0, 247.0, 0.7), browUp: 0.3 * hold(t, 236.0, 240.6, 0.5),
    mouth: Math.max(say('l04', t), say('l05', t)) * 0.9,
  };
}
function fitNet(lion, t, since0) {
  // the real back line (the body's own outline, not its convex hull, so the net sags between mane and rump) and the mane
  const o = lion.tf(t, since0), ol = R.lion.outlineAt(lion.poseFn, t, o), polys = [ol.body, ol.mane];
  let x0 = 1e9, x1 = -1e9; for (const P of polys) for (const [x] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const N = 48, top = new Array(N + 1).fill(o.y);
  const put = (x, y) => { const i = Math.round((x - x0) / (x1 - x0) * N); if (i >= 0 && i <= N) top[i] = Math.min(top[i], y); };
  for (const P of polys) for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; for (let k = 0; k <= 8; k++) put(lerp(ax, bx, k / 8), lerp(ay, by, k / 8)); }
  for (let i = 1; i < N; i++) if (top[i] >= o.y) top[i] = Math.min(top[i - 1], top[i + 1]);
  const prof = top.map((y) => Math.max(0, o.y - y)), h = Math.max(...prof);
  const profile = (x) => { const f = (x - x0) / (x1 - x0) * N; if (f <= 0 || f >= N) return 0; const i = Math.floor(f), k = f - i; return lerp(prof[i], prof[i + 1], k) * 0.97; };
  return { x: (x0 + x1) / 2, y: o.y + 6, w: (x1 - x0) * 1.04, h, profile };
}
// she bites the ropes low on his front, near the hem, where a mouse can reach (rows 5..6 of 8)
NET.cutList = [[2, 6, 0], [2, 6, 1], [3, 6, 0], [1, 5, 1], [2, 5, 0], [2, 5, 1], [3, 5, 0]];
function makeForest() {
  const D = 6 * R.lion.STRIDE * FT.s;
  const lion = actor({ name: 'lion', rig: R.lion, s: FT.s, x0: FT.x + D, y: FT.y, face0: -1, moves: [{ t0: 133.3, t1: 140.3, by: -D }], pose: lionForestPose });
  // where the ropes she bites are, on the net draped over him lying tired
  const tiredFn = () => ({ t: 0, lie: 1, tired: 1 });
  const probe = { ...lion, poseFn: tiredFn, tf: () => ({ x: FT.x, y: FT.y, scale: FT.s, face: 1 }) };
  const rect = fitNet(probe, 0);
  const cuts = NET.cutList.map((_, i) => netCutPoint(i, rect));
  // her mouth at the first rope: the root sits a mouth-offset to the left of it
  const mpose = () => ({ t: 0, gnaw: 1, gnawPhase: 0 });
  const mo = R.mouse.mouthAt(mpose, 0, { x: 0, y: 0, scale: FMS, face: -1 });
  const nib = cuts.slice(0, 3).map((p) => p[0] - mo.x);
  for (let i = 1; i < 3; i++) if (nib[i] < nib[i - 1] + 6) nib[i] = nib[i - 1];   // she only steps forward along the hem
  const xArrive = nib[0], x0 = xArrive - 3 * R.mouse.STRIDE * FMS * 2;
  const mouse = actor({ name: 'mouse', rig: R.mouse, s: FMS, x0, y: FT.y + 8, face0: 1,
    moves: [{ t0: 198.8, t1: 200.9, to: xArrive }, ...(Math.abs(nib[1] - nib[0]) > 6 ? [{ t0: SNAPS[0] + 0.15, t1: SNAPS[0] + 0.6, to: nib[1] }] : []), ...(Math.abs(nib[2] - nib[1]) > 6 ? [{ t0: SNAPS[1] + 0.15, t1: SNAPS[1] + 0.6, to: nib[2] }] : [])],
    pose: (t) => ({
      scurry: 0.9 * bump(t, 198.7, 198.9, 200.4, 200.9),
      mouth: Math.max(say('m05', t), say('m06', t)) * 0.9, headTurn: 0.25 * hold(t, 201.2, 207.0, 0.5) + 0.2 * hold(t, 235, 242.5),
      explain: 0.6 * hold(t, 199.8, 201.2, 0.3), point: 0.7 * hold(t, WORD.still2 + 0.1, 203.3, 0.3), pointUp: 0.3,
      cheer: 0.6 * bump(t, WORD.know + 0.3, WORD.know + 0.6, 205.4, 206.0) + bump(t, FREE + 0.4, FREE + 0.8, FREE + 2.0, FREE + 2.6) + 0.8 * bump(t, 248.6, 249.0, 250.0, 250.6),
      gnaw: hold(t, 208.0, 220.6, 0.4) * (1 - bump(t, SNAPS[0] + 0.05, SNAPS[0] + 0.2, SNAPS[0] + 0.55, SNAPS[0] + 0.75) * 0.8) * (1 - bump(t, SNAPS[1] + 0.05, SNAPS[1] + 0.2, SNAPS[1] + 0.55, SNAPS[1] + 0.75) * 0.8),
      gnawPhase: t * 5.5,
      squeak: 0.6 * bump(t, SNAPS[0], SNAPS[0] + 0.1, SNAPS[0] + 0.3, SNAPS[0] + 0.5),
      happy: 0.6 * bump(t, WORD.know + 0.2, WORD.know + 0.5, 205.4, 206.0) + 0.5 * bump(t, SNAPS[2], SNAPS[2] + 0.2, SNAPS[2] + 0.5, SNAPS[2] + 0.8) + hold(t, FREE + 0.4, 229.0, 0.5) + hold(t, 239.8, 250.4, 0.5),
      shy: 0.7 * hold(t, WORD.saved, 234.0, 0.5) + 0.5 * hold(t, WORD.scared, 239.6, 0.4), sad: 0.4 * hold(t, WORD.scared, 239.4, 0.4),
      thank: 0.8 * hold(t, WORD.kindToMe, 236.9, 0.35), smile: 0.7 + 0.3 * hold(t, 239.8, 250.4),
      wave: hold(t, 245.0, 248.4, 0.4),
    }) });
  forest = { lion, mouse };
  FSP = { rect, cuts };
  console.warn('[story] forest', JSON.stringify({ rect: { x: rect.x | 0, w: rect.w | 0, h: rect.h | 0 }, cuts: cuts.map((p) => [p[0] | 0, p[1] | 0]), mouth: [mo.x | 0, mo.y | 0], nib: nib.map((x) => x | 0) }));
}
const ftint = (night) => (night ? ['#202a5c', 0.3] : ['#a06080', 0.1]);
function forestFrame(g, t, c, night, since0) {
  S.paperBg(g);
  const { lion, mouse } = forest, [col, a] = ftint(night), k = netK(t);
  const net = { k, cuts: t > 208 ? netCuts(t) : 0, wiggle: hold(t, WORD.pulled - 0.2, 156.8, 0.7) * 0.9 + 0.15 * hold(t, 168.4, 172.8, 0.6), slip: sm(t, FREE, FREE + 2.4) };
  if (k > 0.001) net.rect = fitNet(lion, t, since0);
  drawForest(g, t, c, night ? 'night' : 'evening', {
    net,
    actors: (h) => tinted(h, col, a, (hh) => drawActor(hh, lion, t, since0)),
    after: (h) => {
      if (t > 198.5) tinted(h, col, a * 0.8, (hh) => drawActor(hh, mouse, t, since0));
      const m = R.lion.mouthAt(lion.poseFn, t, lion.tf(t, since0));
      roarRings(h, t, m.x - 10, m.y, WORD.roar + 0.3, 172.6, 1, -1, 0.9);
      if (t > 215) SNAPS.forEach((ts, i) => { const p = netCutPoint(i, net.rect || FSP.rect); snapBurst(h, p[0], p[1], (t - ts) / 0.6, 0.9); });
    },
  });
}
const camForestEve = (t) => camPath(t, V(1250, FT.y, 1.12), [
  [134.0, 140.6, V(FT.x - 20, FT.y, 1.28)],                // he pads in, looking for a cool place to rest
  [142.6, 145.2, view(NET.hide[0] - 20, 600, 1.2)],       // the net hidden among the leaves, above him
  [146.2, 148.4, V(FT.x - 10, FT.y, 1.12, 790)],           // the net above him
  [150.4, 152.6, V(FT.x - 40, FT.y, 1.5)],                 // he pulls and pushes and wriggles
  [158.6, 160.6, V(FT.x - 140, FT.y, 1.85)],               // "oh dear"
  [166.0, 167.8, V(FT.x - 190, FT.y, 2.0)],                // he lifts his head
  [169.2, 174.0, V(FT.x - 100, FT.y, 1.12, 800)],          // the roar rolls across the whole forest
]);
const camForestNight = (t) => camPath(t, V(FT.x - 260, FT.y, 1.75), [
  [205.8, 208.4, V(FSP.cuts[0][0] + 60, FT.y, 2.3)],       // nibble, nibble
  [219.6, 222.0, V(FT.x - 80, FT.y, 1.45)],                // the whole net falls away
  [225.4, 227.4, V(FT.x - 230, FT.y, 1.9)],                // "you saved me!"
  [240.4, 242.4, V(FT.x - 260, FT.y, 2.15)],               // the nuzzle
  [244.6, 250.8, V(FT.x - 120, FT.y, 1.5)],
]);

// ================================================================ HOME: SHE HEARS THE ROAR (n15 .. m04)
// By candlelight she sits on the edge of her walnut-shell bed nibbling a sunflower seed; the roar comes faintly
// through the round window; her ears go up, the seed drops; she knows that voice; she hops down, and runs for the
// round door, which swings open.
const HS = 0.82;
let home;
function makeHome() {
  const bedY = HOME.bed.y + 2, x0 = HOME.bed.x - 60, xFloor = x0 - 150, xDoor = HOME.door.x + 70;
  const hop = { t0: WORD.needs - 0.2, len: 1.0 };
  const legD = monotone([[hop.t0 + hop.len - 0.1, 0, 0], [WORD.coming + 0.2, xFloor - xDoor - 60], [189.6, xFloor - xDoor + 40]]);
  const mouse = actor({ name: 'mouse', rig: R.mouse, s: HS, x0, y: bedY, face0: 1,
    turns: [{ a: 185.0, b: 186.0, swap: 186.05 }],
    dx: (t) => -(x0 - xFloor) * hopX(clamp((t - hop.t0) / hop.len)) * (t >= 186.05 ? 1 : 0),
    dy: (t) => (HOME.floor - bedY) * hopX(clamp((t - hop.t0) / hop.len)),
    legs: [{ t0: hop.t0 + hop.len - 0.1, t1: 189.6, d: legD, amt: (t) => sm(t, hop.t0 + hop.len - 0.2, hop.t0 + hop.len) }],
    pose: (t) => ({
      sit: 1 - sm(t, WORD.friend + 0.3, 185.0), gnaw: 0.7 * (1 - sm(t, 178.4, 178.9)), gnawPhase: t * 3,
      squeak: bump(t, WORD.heard + 0.1, WORD.heard + 0.35, 179.6, 180.2), headTurn: 0.6 * hold(t, 178.6, 180.4, 0.4) + 0.4 * hold(t, 180.8, 184.4, 0.4),
      eyeBig: hold(t, WORD.knew, 183.4, 0.3), shy: 0.8 * hold(t, WORD.knew + 0.1, 183.4, 0.3), browUp: 0.6 * hold(t, WORD.knew, 183.4, 0.3),
      cheer: 0.8 * bump(t, WORD.friend + 0.2, WORD.friend + 0.5, 185.2, 185.6),
      hop: phase(t, hop.t0, hop.len), hopHeight: 40,
      scurry: sm(t, hop.t0 + hop.len - 0.2, hop.t0 + hop.len + 0.2), mouth: say('m04', t) * 0.9, smile: 0.6,
      happy: 0.5 * bump(t, 175.4, 175.8, 177.0, 177.6),
    }) });
  home = { mouse, hop, x0, bedY };
}
function drawHomeShot(g, t) {
  S.paperBg(g);
  const { mouse } = home;
  const c = camPath(t, V(HOME.bed.x + 80, HOME.floor, 1.55, 830), [
    [177.6, 179.4, V(HOME.bed.x + 180, HOME.floor, 1.3, 820)],        // the roar comes through the window
    [180.6, 182.6, V(HOME.bed.x - 40, HOME.floor, 1.85, 860)],        // she knows that voice
    [185.6, 188.6, V(HOME.door.x + 280, HOME.floor, 1.25, 820)],      // off to the door
  ]);
  drawHome(g, t, c, 'night', { candle: 1, door: sm(t, 187.4, 188.4),
    actors: (h) => tinted(h, '#f0a060', 0.05, (hh) => {
      drawActor(hh, mouse, t, 174);
      // the seed in her paws, dropping when she hears
      const ms = R.mouse.mouthAt(mouse.poseFn, t, mouse.tf(t, 174)), drop = clamp((t - 178.5) / 0.45);
      if (t < 178.5) seed(hh, ms.x + 4, ms.y + 4, 0.4, 0.9);
      else { const m0 = home.seedAt || (home.seedAt = R.mouse.mouthAt(mouse.poseFn, 178.5, mouse.tf(178.5, 174))), e = Math.min(1, drop);
        seed(hh, m0.x + 4 + 22 * e, m0.y + 4 + (home.bedY - 4 - m0.y - 4) * e * e, 0.4 + 1.2 * e, 0.9); }
    }),
    after: (h) => roarRings(h, t, HOME.window.x + 60, HOME.window.y, 177.6, 180.4, 0.45, -1, 0.7),
  });
}

// ================================================================ OVER THE HILLS, AND THE RUN (n16)
// A wide view under the moon: a tiny mouse scurrying along the winding path; then side-on, at her own size, cut
// with quick dissolves: through the grass and over the stream's stones, over the roots, under the ferns, to the
// forest's edge. The ground scrolls at exactly her running speed.
const HMS = 0.55;
let hillsRun;
function makeHills() {
  // walk phase from the arc length along the path, divided by her (shrinking) scale
  const N = 400, u0 = 0.13, u1 = 0.3, cum = [0];
  let prev = HILLS.pathAt(u0);
  for (let i = 1; i <= N; i++) { const p = HILLS.pathAt(lerp(u0, u1, i / N)); cum.push(cum[i - 1] + Math.hypot(p.x - prev.x, p.y - prev.y) / (HMS * (prev.s + p.s) / 2 * R.mouse.STRIDE)); prev = p; }
  const uAt = (t) => lerp(u0, u1, walkDist((t - 188.9) / 3.9) * 0.98 + 0.02 * clamp((t - 188.9) / 3.9));
  hillsRun = { uAt, walkAt: (u) => { const f = clamp((u - u0) / (u1 - u0)) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(cum[i], cum[i + 1], f - i); } };
}
function drawHillsShot(g, t) {
  S.paperBg(g);
  const u = hillsRun.uAt(t), p = HILLS.pathAt(u), s = HMS * p.s;
  const st = (tt) => ({ t: tt, walk: hillsRun.walkAt(hillsRun.uAt(tt)), walkAmt: 1, scurry: 1 });
  drawHills(g, t, camPath(t, view(860, 640, 1.15), [[189, 192.6, view(960, 630, 1.08)]]), 'night', { actors: (h) => tinted(h, '#1a2050', 0.4, (hh) => {
    hh.save(); hh.translate(p.x, p.y); hh.rotate(p.a * 0.5); hh.scale(-s, s); R.mouse.shadow(hh, st(t)); R.mouse.drawAt(hh, st, t, { since: 188 }); hh.restore();
  }) });
}
const RS = 1.1, RV = 250;
const RUNS = [[192.3, 960], [193.85, 2010], [195.15, 2900], [196.55, 3290]];
function drawRunShot(i) {
  const [t0, s0] = RUNS[i];
  return (g, t) => {
    S.paperBg(g);
    const sc = Math.min(RUN_PAN.max, s0 + RV * (t - t0));
    const st = (tt) => ({ t: tt, walk: (s0 + RV * (tt - t0)) / (RS * R.mouse.STRIDE), walkAmt: 1, scurry: 1, tailLift: 0.2, smile: 0.4, browUp: 0.3 });
    const c = view(960 + 30 * Math.sin(t * 0.7), 640, 1.12);
    drawRunParallax(g, runParallax('night'), c, sc, t, { actors: (h) => tinted(h, '#1a2050', 0.3, (hh) => {
      const y = RUN_PAN.groundAt(960, sc) - RUN_PAN.hopAt(sc);
      hh.save(); hh.translate(960, y); hh.scale(-RS, RS); R.mouse.shadow(hh, st(t), RUN_PAN.hopAt(sc) / RS); R.mouse.drawAt(hh, st, t, { since: t0 - 0.5 }); hh.restore();
    }), after: i === 2 ? (h) => tinted(h, '#1a2050', 0.3, (hh) => {
      // under the ferns: she shows through the fronds a little, so she never quite disappears
      const y = RUN_PAN.groundAt(960, sc) - RUN_PAN.hopAt(sc);
      hh.save(); hh.globalAlpha = 0.4; hh.translate(960, y); hh.scale(-RS, RS); R.mouse.drawAt(hh, st, t, { since: t0 - 0.5 }); hh.restore();
    }) : undefined });
  };
}

// ================================================================ THE SUMMER NIGHT (n20 .. the end)
// Under the old tree on a warm summer night: the lion lying awake, the mouse sitting by his paws; they watch the
// fireflies; one comes close and she reaches for it. The moral: he looks down at her fondly; she cheers on "the
// biggest things". He yawns; she climbs up his foreleg and hops into his mane; the mane tufts tuck her in; they sleep
// under the stars; the whispered goodnight.
let summer, SUM;
function makeSummer() {
  const LX = GLADE.under.x, LY = GLADE.groundAt(LX), LS = GL.s, ms = LS * 0.5;
  const curl = (t) => ({
    lie: 1, headTilt: 0.14 * hold(t, 252.6, 259.4, 0.8) - 0.08 * hold(t, 261.6, 268.4, 0.8), headTurn: -0.15 * hold(t, 261.6, 268.4, 0.8),
    smile: 0.75 + 0.2 * hold(t, 262, 271), happy: 0.6 * bump(t, 258.0, 258.5, 259.4, 260.0) + 0.5 * bump(t, 265.0, 265.5, 266.8, 267.4),
    chuckle: 0.3 * bump(t, 269.6, 269.9, 270.6, 271.0), yawn: phase(t, WORD.yawning + 0.2, 3.0),
    sleepy: sm(t, 275.0, 276.4) * (1 - sm(t, 279.0, 279.6)), sleep: sm(t, 278.6, 281.0), blanket: sm(t, 278.2, 279.8),
  });
  const lion = actor({ name: 'lion', rig: R.lion, s: LS, x0: LX, y: LY, face0: -1, pose: curl });
  const x0 = LX - 370 * LS, arm = 52 * LS, armD = 80;
  const C0 = 274.2, C1 = 276.6, H1 = 277.6;          // the climb (C0..C1), then the hop into the mane (C1..H1)
  SUM = { LX, LY, LS, ms, x0, arm, armD, C0, C1, H1 };
  summer = { lion, curl };
  console.warn('[story] summer', JSON.stringify({ x0: x0 | 0, nest: (() => { const n = R.lion.maneNestAt(lion.poseFn, 280, lion.tf(280, 250)); return [n.x | 0, n.y | 0]; })() }));
}
function summerMouseState(tt) {
  const { C0, C1, H1, arm, armD, ms } = SUM;
  if (tt < C1) return { t: tt, sit: 1 - sm(tt, 273.4, 274.1), gaze: 0.6 * hold(tt, 252.8, 259.4, 0.6), headTilt: 0.2 * hold(tt, 252.8, 259.4, 0.6) + 0.1 * hold(tt, 261.4, 268.0, 0.6),
    headTurn: 0.3 * hold(tt, 261.4, 268.0, 0.6), point: hold(tt, WORD.glow - 0.6, 259.6, 0.4), pointUp: 0.8, happy: 0.7 * bump(tt, 258.4, 258.8, 259.8, 260.4) + 0.4 * hold(tt, 262, 267.6),
    cheer: bump(tt, WORD.biggest - 0.1, WORD.biggest + 0.3, 270.6, 271.2), smile: 0.8,
    climb: clamp((tt - C0) / (C1 - C0)), climbHeight: arm / ms, climbDist: armD, climbEdge: 60 };
  return { t: tt, hop: clamp((tt - C1) / (H1 - C1)), hopHeight: 30, snuggle: sm(tt, H1 - 0.2, 279.4), happy: 0.6 * bump(tt, H1, H1 + 0.3, 278.4, 279.0) };
}
function drawSummerCast(h, t) {
  const { lion, curl } = summer, { C1, H1, x0, LY, ms, armD, arm } = SUM;
  sandwich(h, lion, t, 250, (hh) => {
    let x = x0, y = LY;
    if (t >= C1) {
      const c = climbOffset(1, armD, arm / ms), top = [x0 - c[0] * ms, LY + c[1] * ms];
      const n = R.lion.maneNestAt(lion.poseFn, t, lion.tf(t, 250)), u = hopX(clamp((t - C1) / (H1 - C1)));
      x = lerp(top[0], n.x, u); y = lerp(top[1], n.y, u);
    }
    hh.save(); hh.translate(x, y); hh.scale(-ms, ms);
    if (t < SUM.C0) R.mouse.shadow(hh, summerMouseState(t));
    R.mouse.drawAt(hh, summerMouseState, t, { since: t < C1 ? 250 : C1 }); hh.restore();
    void curl;
  });
}
function drawSummer(g, t) {
  S.paperBg(g);
  const { LX, LY } = SUM, hx = LX - 300 * SUM.LS;
  const c = camPath(t, V(LX - 120, LY, 1.5), [
    [252.4, 257.0, V(LX - 160, LY, 1.6, 780)],                  // watching the fireflies glow
    [260.6, 263.6, V(hx, LY, 1.95)],                            // the moral: the two of them
    [271.6, 274.4, V(hx + 40, LY, 2.15)],                       // he yawns; she climbs into his mane
    [281.6, 288.4, V(1020, LY, 1.0, 800)],                      // the stars are twinkling, the forest is quiet
    [289.4, 294.6, V(hx + 40, LY, 1.6, 790)],                   // goodnight, little one
    [296.4, 331.0, V(1000, LY, 1.02, 810)],
  ]);
  drawGlade(g, t, c, 'summer-night', { moonPhase: 0.5, fireflies: 18,
    actors: (h) => tinted(h, '#3a3070', 0.26, (hh) => drawSummerCast(hh, t)),
    after: (h) => {
      // one firefly comes close, circles, and she reaches up toward it
      const k = bump(t, 254.6, 255.6, 260.2, 261.4), fx = SUM.x0 + 40 + 60 * Math.sin(t * 0.9) - 120 * (1 - sm(t, 254.6, 257.4)), fy = SUM.LY - 170 + 26 * Math.sin(t * 1.7);
      firefly(h, fx, fy, t, k);
      const hd = R.lion.headAt(summer.lion.poseFn, t, summer.lion.tf(t, 250));
      zzz(h, t, hd.x - 30, hd.y - 90, 281.2, 1e9);
    } });
}

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n24'), END = S.TL.duration;
  const a = span(t, last.end + 1.5, last.end + 4.5) * (1 - span(t, Math.min(END - 12, last.end + 28), Math.min(END - 7, last.end + 34))); // with a long music tail, the words drift away and the night plays on
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center';
  g.fillStyle = `rgba(250,238,210,${0.85 * a})`; g.font = 'italic 76px "Fell"'; g.fillText('Sweet dreams', 960, 300);
  g.font = 'italic 34px "Fell"'; g.fillStyle = `rgba(250,238,210,${0.6 * a})`; g.fillText('the end', 960, 355);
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
    R.lion = makeLionRig(2, 1); R.mouse = makeMouse3(2, 52);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false); ABUF = canvas(W, H, false);
    makeGlade(); makeForest(); makeHome(); makeHills(); makeSummer();
    SHOTS = [
      [0, drawTitle],
      [5.6, (g, t) => drawGladeDusk(g, t, camGladeA(t), 5), 2.0],
      [WORD.mouse - 0.2, (g, t) => drawGladeDusk(g, t, camGladeB(t), 5), 0],
      [WORD.eye - 0.1, (g, t) => drawGladeDusk(g, t, camGladeC(t), 5), 0],
      [118.6, drawGladeNight, 2.0],
      [125.0, drawDays, 1.6],
      [133.2, (g, t) => forestFrame(g, t, camForestEve(t), false, 132), 1.8],
      [175.1, drawHomeShot, 1.8],
      [188.9, drawHillsShot, 1.4],
      [RUNS[0][0], drawRunShot(0), 0.6],
      [RUNS[1][0], drawRunShot(1), 0.4],
      [RUNS[2][0], drawRunShot(2), 0.4],
      [RUNS[3][0], drawRunShot(3), 0.4],
      [199.2, (g, t) => forestFrame(g, t, camForestNight(t), true, 132), 1.0],
      [250.8, drawSummer, 2.2],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
