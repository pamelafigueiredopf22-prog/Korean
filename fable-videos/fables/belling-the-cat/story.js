// Belling the Cat: shots, camera, timing and acting (staged to the long voice timeline, 34 lines).
//
// The cast are rigs (engine/characters/mice3.js, cat3.js), always drawn with drawAt (follow-through) from a pose
// FUNCTION of time, so every number eases and nothing pops. Each place is one continuous performance (the kitchen in
// the evening, the mice's home in the evening, the cat's game of chase, the night meeting by the candle, the nests,
// the kitchen at night); the shots are just cameras on them, eased, cut or dissolved. Walks are distance-driven
// (walk = distance / stride, stopping on a half cycle so both feet are down); hops move the root only in the air
// (hopX), so feet never slide. Turns use the rig's `turn`, then the mirrored transform with a fresh `since`.
// The meeting: the mice sit in a circle on thimbles and walnut shells (scene.js drawSeat), the elder on his cork
// stool; the young one jumps up onto the cotton reel, which rocks (scene.js drawReel / reelPoint); the dance is a
// ring of hops round the candle (each dancer turns round in the air at the ends of the ring).
// The word onsets the action is locked to were read off the voice's loudness envelope (the pauses between words,
// 24 Hz); words inside a phrase are placed by their syllables between the measured phrase onsets (WORD below).
import { W, H, canvas, clamp, lerp, span, rgba, pool, noise1 } from '../../engine/watercolor.js';
import { INK, cam, zzz, makeStage } from '../../engine/stage.js';
import { makeMouseRig, hopX } from '../../engine/characters/mice3.js';
import { makeCatRig, pounceX } from '../../engine/characters/cat3.js';
import { HOME, KITCHEN, SEATS, view, homeLayers, drawHome, kitchenLayers, drawKitchen, drawThoughtBubble, candleShadow, darkK,
  drawSeat, reelPoint } from './scene.js';

let S, MICE = {}, CAT;
const TAU = Math.PI * 2;
const say = (id, t) => S.talking(id, t);

// ---------------------------------------------------------------- timing helpers
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };       // smootherstep
const sm = (t, a, b) => s5((t - a) / (b - a));                                          // eased ramp a..b
const bump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));                        // up a..b, down c..d
const hold = (t, a, b, r = 0.4) => bump(t, a - r, a, b, b + r);                          // on from a to b (eased edges)
const mixv = (a, b, k) => { const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); // zoom eased in log space
  return { z, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
const phase = (t, a, len) => { const u = (t - a) / len; return u > 0 && u < 1 ? u : 0; }; // a one-off event phase
// a camera path: [[t0, t1, view], ...] eased one after the other from a first view; { cut: t, v } jumps
function camPath(t, v0, moves) {
  let c = v0;
  for (const m of moves) {
    if (m.cut !== undefined) { if (t >= m.cut) c = m.v; continue; }
    c = mixv(c, m[2], sm(t, m[0], m[1]));
  }
  return c;
}
// distance profile of a walk: speeds up, cruises, slows down (C1-continuous), 0..1 -> 0..1
function walkDist(u) {
  const a = 0.3, v = 1 / (1 - a);
  if (u <= 0) return 0; if (u >= 1) return 1;
  if (u < a) return v * u * u / (2 * a);
  if (u > 1 - a) return 1 - v * (1 - u) * (1 - u) / (2 * a);
  return v * (a / 2 + (u - a));
}
// mouth chewing in little bursts (nibbling)
const chew = (t, seed = 0) => clamp(0.3 * (0.5 + 0.5 * Math.sin(t * 11 + seed)) * s5((Math.sin(t * 0.9 + seed) + 0.2) * 2));

// one or more hops (phases of `len` seconds starting at each time in ts)
const hopsAt = (t, ts, len = 0.9) => { for (const a of ts) { const u = phase(t, a, len); if (u) return u; } return 0; };

// Word onsets (s): build/belling-the-cat/timeline.json
const WORD = {
  // n01 .. n03 (the farmhouse, the mice's home)
  kettle: 10.7, creaked: 13.6, friends: 14.4, mice: 17.4, wall: 19.6,
  nests: 24.44, reel: 26.3, button: 28.5, crumbs: 30.65, cheese: 31.3, cake: 33.65,
  nibbled: 36.3, yawned: 38.35, bounced: 40.4, worry: 46.9,
  // n04, n05, t01 (the cat; the game of chase)
  cat: 49.6, fluffy: 50.8, whiskers: 52.3, softest: 54.1, paws: 56.06, harm: 62.9, chase: 66.0, popped: 67.58, crumb: 69.04,
  creep: 70.37, pounce: 74.0, oh: 75.66, missed: 76.53, pity: 77.95, play: 79.49,
  // n06, y01 (home again)
  puffing: 84.24, pitter: 87.99, thatcat: 89.62, quiet: 91.62, whisker: 94.83,
  // n07 .. y04 (the meeting)
  night: 97.9, gathered: 100.9, candle: 103.4, thimbles: 107.0, stood: 110.7, smoothed: 111.66,
  friendsE: 114.18, idea: 119.35, murmured: 121.6, wondered: 122.25, scratched: 123.25, plump: 124.37, cream: 128.0,
  full: 132.6, never: 136.37, game: 138.8, jumped: 142.0, wobbled: 145.24, know: 147.13, bell: 149.0, neck: 150.8,
  near: 153.6, jingle1: 155.78, jingle2: 156.45, run: 159.2, hide: 160.0,
  wonderful: 162.3, cheered: 164.3, clapped: 165.4, danced: 166.35, flickered: 170.3, hooray: 175.66,
  // n12 .. n15 (who will bell the cat?)
  didnt: 181.0, still: 185.4, cough: 187.9, plan: 189.6, tellme: 194.49, who: 198.56, quietRoom: 204.9, crumbDrop: 208.2,
  toes: 211.0, ceiling: 213.7, plumpCake: 215.18, slowly: 221.0, oh2: 226.79, high: 230.5, big: 232.8,
  allright: 235.72, easy: 238.3, hard: 241.88, close: 247.0, ears: 248.9, nowThat: 251.52, moral: 257.74,
  // n16 .. n20 (goodnight)
  blew: 268.6, snuggled: 270.2, nose: 275.02, gnY: 277.84, kitchen: 286.5, stove: 288.35, curled: 290.4, purred: 291.4,
  moon: 302.95, kettleN: 306.4, whole: 308.83, miceSleep: 313.88, catSleep: 316.29, closeEyes: 318.58,
};
const OUT_AT = 269.25;                 // the candle goes out ("...blew out the candle")

// ---------------------------------------------------------------- little drawn things
// a crumb of seed cake (in a paw, on the floor)
function drawCakeCrumb(g, x, y, r = 9) {
  g.save(); g.fillStyle = '#e8c890'; g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1;
  g.beginPath(); g.moveTo(x - r, y + r * 0.5); g.lineTo(x - r * 0.4, y - r * 0.8); g.lineTo(x + r, y - r * 0.2); g.lineTo(x + r * 0.7, y + r * 0.7); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#7a4a2a'; for (const [dx, dy] of [[-3, 0], [2, -3], [3, 3]]) { g.beginPath(); g.arc(x + dx * r / 9, y + dy * r / 9, 1.1 * Math.max(0.6, r / 9), 0, TAU); g.fill(); }
  g.restore();
}
// a twinkle (four soft points): the silver glint on the whiskers
function twinkle(g, x, y, r, a) {
  if (a <= 0.01) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(240,244,255,${a})`;
  g.beginPath(); for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rr = i % 2 ? r * 0.22 : r; g.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); } g.closePath(); g.fill();
  pool(g, x, y, r * 1.4, r * 1.4, '#e8eeff', 0.5 * a); g.restore();
}
// a little hand-drawn note drifting up from the singing kettle
function note(g, x, y, s, a) {
  if (a <= 0.01) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a; g.strokeStyle = '#5a4030'; g.fillStyle = '#5a4030'; g.lineWidth = 2.2; g.lineCap = 'round';
  g.beginPath(); g.ellipse(0, 0, 7, 5, -0.4, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(6, -2); g.lineTo(6, -26); g.quadraticCurveTo(12, -20, 16, -16); g.stroke(); g.restore();
}
// the creak of a floorboard: two little pairs of arcs either side of a spot, for a moment
function creak(g, t, x, y, t0) {
  const u = (t - t0) / 0.9; if (u <= 0 || u >= 1) return;
  const a = Math.sin(u * Math.PI) * 0.7, d = 18 + u * 16;
  g.save(); g.strokeStyle = `rgba(70,48,32,${a})`; g.lineWidth = 2; g.lineCap = 'round';
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const r = d + k * 9; g.beginPath(); g.arc(x, y, r, sx > 0 ? -0.5 : Math.PI - 0.5, sx > 0 ? 0.3 : Math.PI + 0.3); g.stroke(); }
  g.restore();
}
// a pulsing little heart (pitter-pat)
function heart(g, x, y, r, a) {
  if (a <= 0.01) return;
  g.save(); g.translate(x, y); g.scale(r / 10, r / 10); g.globalAlpha = a;
  g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-12, 0, -10, -10, 0, -5); g.bezierCurveTo(10, -10, 12, 0, 0, 8); g.closePath();
  g.fillStyle = '#d8504a'; g.fill(); g.strokeStyle = rgba('#5a2018', 0.7); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = 'rgba(255,220,210,0.7)'; g.beginPath(); g.ellipse(-4, -3, 2.2, 1.4, -0.6, 0, TAU); g.fill(); g.restore();
}
// soft purr waves (moonlit), drifting out of the door's crack in a slow rhythm (the cat purring in the kitchen)
const PURR = 2.7;
function purrMarks(g, t, x, y, k = 1) {
  if (k <= 0) return;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const u = ((t / PURR) + i * 0.5) % 1, a = Math.sin(u * Math.PI) * 0.22 * k;
    if (a < 0.01) continue;
    const px = x - 20 - u * 60, py = y - u * 26;
    g.strokeStyle = `rgba(200,210,250,${a})`; g.lineWidth = 2.2; g.beginPath();
    for (let q = 0; q <= 16; q++) { const v = q / 16; g.lineTo(px - v * 46, py + Math.sin(v * TAU * 1.5 + t * 2) * 4); }
    g.stroke();
  }
  g.restore();
}
// ---------------------------------------------------------------- actors
// An actor walks only sideways (no depth walks), turns round on the spot, and is drawn with drawAt.
//   rig, s (page units per rig unit), x0, y (feet), face0 (+1 facing right, -1 facing left)
//   moves [{ t0, t1, to }]: distance-driven walks along x, snapped to whole half-cycles (both feet down at the end)
//   turns [{ a, b, swap }]: turn 0 -> 1 from a to b, hold, mirror at swap (turn 0, fresh follow-through)
//   dx(t), dy(t): extra root offsets (hops, jumps);  pose(t) -> state (everything else)
function actor(o) {
  const half = 0.5 * o.s * o.rig.STRIDE;
  let from = o.x0, face = o.face0;
  const turns = o.turns || [];
  const moves = (o.moves || []).map((m) => {
    face = o.face0 * (turns.filter((q) => q.swap <= m.t0).length % 2 ? -1 : 1);
    const to = m.by !== undefined ? from + m.by : m.to;
    const d = Math.round((to - from) / half) * half, r = { ...m, from, d };
    if (d * face < 0) console.warn('[story] walking backwards!', o.name, m);
    from += d; return r;
  });
  const A = {
    name: o.name, rig: o.rig, s: o.s, o,
    x(t) { let x = o.x0; for (const m of moves) x += m.d * walkDist(clamp((t - m.t0) / (m.t1 - m.t0))); return x + (o.dx ? o.dx(t) : 0); },
    y(t) { return o.y + (o.dy ? o.dy(t) : 0); },
    face(t) { let f = o.face0; for (const T of turns) if (t >= T.swap) f = -f; return f; },
    since(t, s0) { let s = s0; for (const T of turns) if (t >= T.swap) s = Math.max(s, T.swap); return s; },
    st(t) {
      let walk = 0, amt = 0;
      for (const m of moves) {
        walk += Math.abs(m.d) * walkDist(clamp((t - m.t0) / (m.t1 - m.t0))) / (o.s * o.rig.STRIDE);
        amt = Math.max(amt, bump(t, m.t0 - 0.15, m.t0 + 0.3, m.t1 - 0.3, m.t1 + 0.15));
      }
      let turn = 0;
      for (const T of turns) if (t >= T.a - 0.02 && t < T.swap) turn = sm(t, T.a, T.b);
      const st = { t, walk, walkAmt: amt, turn, ...(o.pose ? o.pose(t) : {}) };
      if (st.walkAmt === undefined) st.walkAmt = amt;
      return st;
    },
    // the transform for the rig's helpers (pawsAt, mouthAt, headAt ...)
    tf(t) { return { x: A.x(t), y: A.y(t), scale: o.s, face: -A.face(t) }; },
    visible: o.visible || (() => true),
    ground: o.ground || ((t) => o.y),      // the floor under it (for its shadow and the drawing order)
  };
  A.poseFn = (tt) => A.st(tt);
  return A;
}
// draw one actor: its shadow, then the rig with follow-through. o: { since, shadow: fn(g, x, y, A) | 'rig' | false }
function drawActor(g, A, t, since0, o = {}) {
  if (!A.visible(t)) return;
  const x = A.x(t), y = A.y(t), f = A.face(t), s = A.sc ? A.sc(t) : A.s;
  if (typeof o.shadow === 'function') o.shadow(g, x, y, A);
  g.save(); g.translate(x, y); g.scale(-f * s, s);
  if (o.shadow === 'rig' && !o.noShadow) A.rig.shadow(g, A.st(t), o.ground !== undefined ? (o.ground - y) / s : 0);
  A.rig.drawAt(g, A.poseFn, t, { since: A.since(t, since0) });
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

// ---------------------------------------------------------------- the home: drawing actors (and seats) in the candlelight
const homeShade = (x) => 0.32 * clamp((Math.abs(x - HOME.CANDLE.x) - 160) / 700);
// list: actors and props ({ prop: true, x, w, h, ground(), visible(), draw(g, t) }); drawn in order of the floor they
// stand on. An actor lifted off the floor (on a seat, on the reel) casts no floor shadow (its seat does).
function homeActors(g, t, list, since0, o = {}) {
  const items = list.filter((A) => A.visible(t)).sort((a, b) => a.ground(t) - b.ground(t));
  const dk = o.dark || 0;
  for (const A of items) {
    const x = A.prop ? A.x : A.x(t), gy = A.ground(t), sc = A.prop ? 1 : (A.sc ? A.sc(t) : A.s);
    const sk = A.prop ? 1 : clamp(1 - (gy - A.y(t)) / 30);
    if (!o.noShadow && sk > 0) {
      const w = A.prop ? A.w : 70 * sc * A.rig.size, h = A.prop ? A.h : 170 * sc * A.rig.size;
      if (dk < 1) candleShadow(g, x, gy, w, h, 0.75 * (1 - dk) * sk);
      if (dk > 0) pool(g, x, gy + 2, w * 0.66, 8 * sc, '#141428', 0.4 * dk * sk);
    }
    const sh = dk > 0 ? lerp(homeShade(x), 0.55, dk) : homeShade(x);
    tinted(g, dk > 0 ? '#1e2250' : '#3a2214', sh, (h) => (A.prop ? A.draw(h, t) : drawActor(h, A, t, since0)));
    if (o.each) o.each(g, A, t);
  }
}
const seatProp = (kind, x, y) => ({ prop: true, kind, x, w: SEATS[kind].rx * 2.2, h: SEATS[kind].h * 1.4, ground: () => y - 0.5, visible: () => true,
  draw: (h) => drawSeat(h, kind, x, y) });

// ================================================================ THE KITCHEN, EVENING: OPENING (n01)
// "a cosy old farmhouse" (wide) ... "the kettle sang on the stove" (steam and little notes) ... "the floorboards
// creaked" (creaks by the table) ... "a family of little mice, tucked away behind the kitchen wall" (in to the
// mouse door, the candle's glow under it), and through it, into their home.
const camKitchenOpen = (t) => camPath(t, view(960, 540, 1.0), [
  [WORD.kettle - 1.2, WORD.kettle + 0.6, view(1190, 400, 1.9)],
  [12.3, 13.7, view(960, 640, 1.45)],
  [15.4, 19.2, view(1056, 690, 2.7)],
]);
function drawKitchenOpen(g, t) {
  S.paperBg(g);
  const sing = hold(t, WORD.kettle - 0.3, 14.2, 0.6);
  drawKitchen(g, t, camKitchenOpen(t), 'evening', {
    steam: 1 + 1.2 * sing,
    after: (h) => {
      for (let i = 0; i < 4; i++) {                         // the kettle's song: notes curling up from the spout
        const t0 = WORD.kettle - 0.2 + i * 0.75, u = (t - t0) / 2.4; if (u <= 0 || u >= 1) continue;
        note(h, 1188 - u * 70 + Math.sin(u * 7 + i) * 10, 316 - u * 150, 0.9 + 0.2 * (i % 2), Math.sin(u * Math.PI) * 0.75 * sing);
      }
      creak(h, t, 760, 800, 12.75); creak(h, t, 1150, 770, 13.45); creak(h, t, 900, 840, 14.15);
    },
  });
}

// ================================================================ THE MICE'S HOME, EVENING (n02, n03; n06, y01)
// Mother and baby come home along the floor; the elder dozes on his cork stool; the plump one nibbles seed cake by the
// button table; the shy one tends the nests, then yawns; the young one bounces by the cotton reel. On "one big worry"
// everyone stops and looks round. Later (n06) the young one is back through the door, puffing, heart pitter-pat.
const HS = 0.95;
const SEATY = HOME.SEAT.y, SEAT_TOP = HOME.SEAT.top[1] + 6;   // the elder's cork stool: its floor; where he sits
let homeCast, backCast;
const worry = (t) => bump(t, WORD.worry - 0.7, WORD.worry + 0.2, 47.7, 48.6);
function makeHomeCast() {
  const mother = actor({ name: 'mother', rig: MICE.mother, s: HS, x0: 1420, y: 838, face0: -1,
    moves: [{ t0: 20.4, t1: 26.4, to: 1190 }],
    pose: (t) => ({ smile: 0.65, headTurn: 0.45 * bump(t, 26.8, 27.5, 29.6, 30.4) + 0.5 * worry(t), happy: 0.5 * bump(t, 27.0, 27.5, 29.4, 30.0),
      earsBack: 0.5 * worry(t), sad: 0.5 * worry(t), gaze: 0.2 * worry(t), nod: 0.6 * bump(t, 28.0, 28.3, 29.2, 29.6) }) });
  const baby = actor({ name: 'baby', rig: MICE.baby, s: HS, x0: 1520, y: 864, face0: -1,
    moves: [{ t0: 20.6, t1: 26.7, to: 1284 }],
    pose: (t) => ({ hop: hopsAt(t, [27.4, 28.4]), hopHeight: 28, happy: 0.7 * bump(t, 27.3, 27.6, 29.5, 30.0),
      headTurn: 0.3 * bump(t, 22.6, 23.2, 24.6, 25.2) + 0.35 * worry(t), earsBack: 0.4 * worry(t), sad: 0.6 * worry(t), shy: 0.6 * worry(t) }) });
  const plump = actor({ name: 'plump', rig: MICE.plump, s: HS, x0: 724, y: 834, face0: 1,
    pose: (t) => { const w = worry(t), nib = 0.3 + 0.7 * hold(t, WORD.cake - 0.3, 37.4, 0.4);
      return { shy: 0.95 * (1 - 0.4 * w), mouth: chew(t, 1) * (1 - w) * nib,
        happy: 0.8 * bump(t, WORD.cake + 0.1, WORD.cake + 0.5, 35.0, 35.6) + 0.5 * bump(t, 36.4, 36.8, 37.4, 38.0) + 0.3 * bump(t, 22, 23, 26, 27),
        headTilt: -0.05 + 0.06 * Math.sin(t * 1.3), earsBack: 0.6 * w, sad: 0.7 * w, eyeBig: 0.5 * bump(t, WORD.worry - 0.8, WORD.worry - 0.4, 47.0, 47.6),
        headTurn: 0.35 * bump(t, WORD.cheese - 0.6, WORD.cheese, 32.4, 33.0) }; } });
  const young = actor({ name: 'young', rig: MICE.young, s: HS, x0: 606, y: 884, face0: -1,
    pose: (t) => ({ bounce: 0.8 * (1 - worry(t)), hop: hopsAt(t, [WORD.reel - 0.35, WORD.bounced - 0.4, WORD.bounced + 0.5, WORD.bounced + 1.4]), hopHeight: 34,
      happy: 0.6 * bump(t, WORD.bounced - 0.2, WORD.bounced + 0.2, 42.6, 43.2) + 0.4 * bump(t, 26.0, 26.4, 27.2, 27.8),
      headTurn: 0.45 * bump(t, 26.6, 27.1, 28.0, 28.6) + 0.45 * worry(t), earsBack: 0.4 * worry(t), sad: 0.45 * worry(t), eyeBig: 0.4 * worry(t) }) });
  const shy = actor({ name: 'shy', rig: MICE.shy, s: HS, x0: 330, y: 900, face0: -1,
    pose: (t) => ({ yawn: phase(t, WORD.yawned - 0.8, 2.4), explain: 0.6 * bump(t, 23.6, 24.2, 26.2, 27.0), lean: 0.08 * bump(t, 23.6, 24.2, 26.2, 27.0),
      happy: 0.5 * bump(t, 40.4, 40.8, 42.0, 42.6), headTurn: 0.5 * worry(t), earsBack: 0.4 * worry(t), sad: 0.5 * worry(t) }) });
  // the elder dozing on his stool (one paw on his stick), waking at the worry
  const elder = actor({ name: 'elder', rig: MICE.elder, s: HS, x0: 1338, y: SEATY, dy: () => SEAT_TOP - SEATY, face0: -1, ground: () => SEATY + 1,
    pose: (t) => ({ sit: 1, perch: 52, stickLean: 0, happy: 0.45 * (1 - worry(t)), nod: 0.35 * bump(t, 30, 31, 34, 35), headTilt: -0.1 + 0.04 * Math.sin(t * 0.5) + 0.12 * worry(t),
      eyeBig: 0.4 * worry(t), headTurn: 0.3 * worry(t), sad: 0.3 * worry(t), smile: 0.65 }) });
  homeCast = [mother, baby, plump, young, shy, elder];

  // ---- back home (n06, y01): the young one just inside the door, puffing; mother comes over to see
  const yb = actor({ name: 'young', rig: MICE.young, s: HS, x0: 1192, y: 792, face0: -1,
    pose: (t) => { const puff = 1 - sm(t, 88.4, 89.6);
      return { crouch: 0.32 * puff, lean: 0.22 * puff, bodyY: 2.5 * Math.sin(t * 13) * puff, headY: 1.5 * Math.sin(t * 13 + 0.6) * puff,
        mouth: Math.max(0.22 * puff * (0.6 + 0.4 * Math.sin(t * 13)), say('y01', t) * 0.95), eye: 1 - 0.5 * puff * bump(t, 82, 82.5, 85.5, 86.5),
        tummy: 0.7 * bump(t, WORD.pitter - 1.4, WORD.pitter - 0.9, 88.8, 89.4), earsBack: 0.3 * puff + 0.4 * hold(t, 92.3, 93.9),
        explain: 0.8 * hold(t, WORD.thatcat, 91.3, 0.3) + 0.6 * hold(t, 92.3, 93.9, 0.3), whisper: 0.8 * hold(t, WORD.quiet, 92.2, 0.25),
        shake: 0.7 * hold(t, WORD.whisker, 96.0, 0.3), point: 0.5 * hold(t, WORD.whisker + 0.3, 96.2, 0.3), pointUp: 0.3,
        eyeBig: 0.5 * hold(t, WORD.thatcat - 0.1, 90.6, 0.2), headTurn: 0.35 * hold(t, 89.4, 96.4), sad: 0.3 * puff, smile: 0.4 + 0.2 * (1 - puff) }; } });
  const mb = actor({ name: 'mother', rig: MICE.mother, s: HS, x0: 1054, y: 830, face0: 1, moves: [{ t0: 83.0, t1: 85.2, by: 40 }],
    pose: (t) => ({ listen: 0.8 * hold(t, 86.6, 96.6), eyeBig: 0.4 * bump(t, 82.3, 82.6, 83.4, 84.0), sad: 0.4 * hold(t, 84, 89), nod: 0.6 * bump(t, 93.3, 93.6, 94.4, 94.8),
      tummy: 0.5 * hold(t, 86.8, 88.8), smile: 0.6 }) });
  const bb = actor({ name: 'baby', rig: MICE.baby, s: HS, x0: 880, y: 856, face0: 1,
    pose: (t) => ({ shy: hold(t, 87.0, 96.6, 0.5), eyeBig: 0.6 * hold(t, 89.5, 91.0, 0.3), listen: 0.6 * hold(t, 87, 96) }) });
  const eb = actor({ name: 'elder', rig: MICE.elder, s: HS, x0: 1338, y: SEATY, dy: () => SEAT_TOP - SEATY, face0: -1, ground: () => SEATY + 1,
    pose: (t) => ({ sit: 1, perch: 52, stickLean: 0, headTurn: 0.2, listen: 0.6 * hold(t, 89.6, 96.4), nod: 0.5 * bump(t, 95.4, 95.7, 96.4, 96.8), browUp: 0.4 * hold(t, 91.6, 94), smile: 0.6 }) });
  backCast = [yb, mb, bb, eb];
}
const camHome1 = (t) => camPath(t, view(1215, 660, 2.0), [
  [19.6, 23.4, view(960, 650, 1.2)],                         // "Their home had everything a mouse could wish for"
  [WORD.nests - 0.4, WORD.nests + 0.8, view(390, 700, 1.75)], // nests of soft wool
  [WORD.reel - 0.3, WORD.reel + 0.9, view(590, 700, 1.75)],   // a cotton reel
  [WORD.button - 0.3, WORD.button + 0.9, view(770, 680, 2.0)], // a button for a table
  [WORD.crumbs - 0.2, WORD.cheese + 0.3, view(745, 650, 2.25)],
  [WORD.cake - 0.4, WORD.cake + 0.8, view(740, 650, 2.6)],     // the seed cake, and the plump mouse nibbling it
  [WORD.yawned - 1.2, WORD.yawned - 0.2, view(350, 815, 2.0)], // the shy mouse yawning
  [WORD.bounced - 1.0, WORD.bounced, view(620, 790, 1.85)],    // the young mouse bouncing by the reel
  [44.0, 46.0, view(960, 650, 1.22)],                          // "But they all had one big worry."
]);
function drawHome1(g, t) {
  S.paperBg(g);
  drawHome(g, t, camHome1(t), {
    actors: (h) => homeActors(h, t, homeCast, 19.2, { each: (hh, A, tt) => {
      if (A.name !== 'plump') return;
      const p = A.rig.pawsAt(A.poseFn, tt, A.tf(tt));
      drawCakeCrumb(hh, (p.near.x + p.far.x) / 2 + 3, (p.near.y + p.far.y) / 2 - 4, 8);
    } }),
  });
}
const camHomeBack = (t) => camPath(t, view(1150, 650, 2.1), [[89.0, 90.6, view(1060, 660, 1.75)], [94.6, 97.5, view(1040, 650, 1.6)]]);
function drawHomeBack(g, t) {
  S.paperBg(g);
  drawHome(g, t, camHomeBack(t), {
    actors: (h) => homeActors(h, t, backCast, 81.9, { each: (hh, A, tt) => {
      if (A.name !== 'young') return;
      // pitter-pat: a little heart beating at her chest
      const hd = A.rig.headAt(A.poseFn, tt, A.tf(tt)), beat = 0.5 + 0.5 * Math.sin((tt - WORD.pitter) * TAU * 2.6);
      heart(hh, hd.x - 22, hd.y + 72, 14 + 5 * beat, bump(tt, WORD.pitter - 1.2, WORD.pitter - 0.7, 89.0, 89.6));
    } }),
  });
}

// ================================================================ THE KITCHEN, EVENING: THE CAT (n04, n05, t01)
// She sits on the hearth in front of the range: "The farmhouse cat!" (a look at us), "big and fluffy" (sits up tall,
// tail swishing), "whiskers like silver threads" (close: they glint), "the softest, quietest paws" (a long slow
// stretch, paws forward), "never meant any harm" (a loving smile). A little mouse slips out of the mouse door for a
// crumb; she gets up and creeps, closer and closer; the mouse sees her and darts home; she pounces (playfully, on
// nothing at all), sits back, and says so.
const KCS = 0.46, KMS = 0.26;
const CRUMB = { x: 1112, y: 724 };
const GAP_X = 1064;                    // the mouse door is ajar: its dark gap starts here (the mouse comes and goes there)
const POUNCE = { t0: WORD.pounce + 0.05 - 0.42 * 2.2, len: 2.2, dist: 214 };
const CREEP = { t0: 70.25, t1: 73.0, from: 1478, d: 2.0 };   // d: cycles
const PICK = 69.45;                    // the mouse picks up the crumb
let kitCat, kitMouse;
function makeKitchenCast() {
  const creepD = CREEP.d * CAT.STRIDE * KCS;
  const catX = (t) => CREEP.from - creepD * walkDist(clamp((t - CREEP.t0) / (CREEP.t1 - CREEP.t0))) - POUNCE.dist * pounceX(clamp((t - POUNCE.t0) / POUNCE.len));
  const st0 = (t) => {
    const pu = phase(t, POUNCE.t0, POUNCE.len);
    const sit = clamp(1 - sm(t, 53.5, 54.1) + sm(t, 57.3, 58.4) - sm(t, 69.2, 70.1)) + sm(t, POUNCE.t0 + POUNCE.len - 0.55, POUNCE.t0 + POUNCE.len + 0.5);
    return { t, sit, stretch: phase(t, 54.1, 3.1),
      walk: CREEP.d * walkDist(clamp((t - CREEP.t0) / (CREEP.t1 - CREEP.t0))), walkAmt: bump(t, CREEP.t0 - 0.2, CREEP.t0 + 0.4, CREEP.t1 - 0.4, CREEP.t1 + 0.1),
      creep: bump(t, 69.9, 70.6, POUNCE.t0 + 0.1, POUNCE.t0 + 0.5), pounce: pu,
      blink: phase(t, 58.6, 1.6) || phase(t, 60.9, 1.6) || phase(t, 63.9, 1.4),
      headTurn: 0.5 * bump(t, 48.5, 49.2, 51.0, 51.8) + 0.3 * bump(t, 51.8, 52.4, 53.6, 54.2) + 0.45 * bump(t, 61.9, 62.5, 63.8, 64.5) - 0.15 * bump(t, 66.0, 66.6, 68.6, 69.2)
        + 0.4 * bump(t, 75.4, 75.9, 81.0, 81.8),
      happy: 0.5 * bump(t, 49.0, 49.5, 50.6, 51.2) + 0.75 * bump(t, 62.2, 62.7, 63.6, 64.0) + 0.55 * bump(t, WORD.play, WORD.play + 0.4, 81.2, 81.8),
      eyeBig: 0.7 * bump(t, 64.6, 65.1, 66.0, 66.6) + 0.5 * bump(t, 67.6, 68.0, 69.4, 70.0) + 0.9 * bump(t, WORD.oh - 0.1, WORD.oh + 0.1, 76.3, 76.8),
      eye: 0.86 - 0.28 * bump(t, WORD.pity - 0.2, WORD.pity + 0.2, 79.0, 79.6),
      earsBack: 0.45 * bump(t, WORD.pity - 0.2, WORD.pity + 0.2, 79.1, 79.7),
      mouth: say('t01', t) * 0.9, glint: bump(t, WORD.whiskers - 0.3, WORD.whiskers + 0.3, 53.7, 54.3),
      tailCurl: 0.6 * Math.sin(t * 1.6) * bump(t, 50.2, 50.8, 52.0, 52.6) + 0.5 * bump(t, 79.8, 80.4, 81.4, 82.0),
      tailLift: 0.12 * bump(t, 50.2, 50.8, 52.0, 52.6) + 0.1 * bump(t, 64.6, 65.2, 66.2, 66.8) + 0.1 * bump(t, 70, 70.6, 72.6, 73.0),
      headTilt: 0.08 * bump(t, 50.2, 50.8, 52.0, 52.6) + 0.06 * bump(t, 52.2, 52.6, 53.6, 54.0) - 0.06 * bump(t, 68.5, 69.1, 72.6, 73.0)
        - 0.22 * bump(t, WORD.missed - 0.1, WORD.missed + 0.3, 77.6, 78.1) - 0.08 * bump(t, 77.8, 78.2, 79.0, 79.6) + 0.1 * bump(t, WORD.play, WORD.play + 0.5, 81.0, 81.8) };
  };
  kitCat = { x: catX, y: () => 752, st: st0 };
  kitCat.poseFn = (tt) => kitCat.st(tt);
  kitCat.tf = (t) => ({ x: kitCat.x(t), y: 752, scale: KCS, face: 1 });
  // the little mouse: out of the gap, a few tiptoe steps to the crumb, pick it up, look round, turn, dart home
  kitMouse = actor({ name: 'kmouse', rig: MICE.young, s: KMS, x0: 1036, y: 722, face0: 1,
    moves: [{ t0: WORD.popped - 0.1, t1: 69.0, to: 1098 }, { t0: 73.4, t1: 74.2, to: 1010 }],
    turns: [{ a: 72.75, b: 73.25, swap: 73.35 }],
    pose: (t) => ({ toes: 0.8 * bump(t, 68.9, 69.1, 69.4, 69.8), crouch: 0.35 * bump(t, 69.0, 69.25, 69.45, 69.8), shy: sm(t, 69.35, 69.75),
      eyeBig: 0.9 * bump(t, 72.4, 72.6, 73.5, 73.9), earsBack: 0.5 * bump(t, 72.5, 72.8, 73.9, 74.3), scurry: bump(t, 73.35, 73.5, 74.1, 74.3),
      headTurn: 0.3 * bump(t, 71.4, 71.8, 72.0, 72.4), mouth: 0.6 * chew(t, 2) * bump(t, 69.8, 70.0, 71.0, 71.3), walkAmt: undefined }),
    visible: (t) => t > 67.3 && t < 74.4 });
}
let camKitchenCat;
function makeKitchenCam() {
  const hd = (t) => CAT.headAt(kitCat.poseFn, t, kitCat.tf(t));
  const h1 = hd(52.8), h2 = hd(77.0);
  camKitchenCat = (t) => camPath(t, view(1460, 610, 1.9), [
    [WORD.whiskers - 0.6, WORD.whiskers + 0.3, view(h1.x + 10, h1.y + 30, 2.55)],   // whiskers like silver threads
    [53.8, 55.2, view(1410, 690, 2.0)],                                              // the softest, quietest paws
    [56.8, 58.8, view(1440, 620, 1.9)],
    [61.8, 62.8, view(1460, 600, 2.15)],                                             // she never meant any harm
    [65.4, 67.4, view(1270, 650, 1.9)],                                              // the mouse door and the cat
    [74.9, 75.7, view(h2.x + 40, h2.y + 70, 2.35)],                                  // "Oh! Missed again."
    [79.2, 81.9, view(h2.x + 30, h2.y + 70, 2.45)],
  ]);
}
function drawKitchenCat(g, t) {
  S.paperBg(g);
  drawKitchen(g, t, camKitchenCat(t), 'evening', {
    actors: (h) => {
      if (t < PICK) drawCakeCrumb(h, CRUMB.x, CRUMB.y - 2, 3.2);          // the crumb, until it is picked up
      if (kitMouse.visible(t)) {
        h.save(); h.beginPath(); h.rect(GAP_X, -2000, 4000, 4000); h.clip();
        drawActor(h, kitMouse, t, 67, { shadow: 'rig' });
        if (t >= PICK) { const p = MICE.young.pawsAt(kitMouse.poseFn, t, kitMouse.tf(t)); drawCakeCrumb(h, (p.near.x + p.far.x) / 2, (p.near.y + p.far.y) / 2 - 1, 3.2); }
        h.restore();
      }
      const x = kitCat.x(t), y = 752;
      h.save(); h.translate(x, y); h.scale(KCS, KCS);
      CAT.shadow(h, kitCat.st(t), 0);
      CAT.drawAt(h, kitCat.poseFn, t, { since: 47.8 });
      h.restore();
    },
  });
}

// ================================================================ THE MEETING BY THE CANDLE (n07 .. n16)
const CQ = 99.8;                       // the place's start (follow-through since)
const CS = 0.9;                        // mice size at the meeting
const RING = { x: 960, y: 800, rx: 300, ry: 100 };                  // the dance round the candle
const ringAt = (a) => ({ x: RING.x + Math.cos(a) * RING.rx, y: RING.y + Math.sin(a) * RING.ry });
const depthS = (y) => 0.86 + 0.14 * (y - (RING.y - RING.ry)) / (2 * RING.ry);
// one whole lap round the candle in N skipping hops each. The dancers set off one after another (LAG hops apart) from
// their places along the front, so once all are going they are a quarter of the ring apart and never overlap; the
// last one is home just as the elder waits "until everyone was still".
const DANCE = { t0: WORD.danced + 0.05, P: 0.5, N: 20, LAG: 4 };
const DSTEP = TAU / DANCE.N, dStart = (j) => DANCE.t0 + j * DANCE.LAG * DANCE.P, dEnd = (j) => dStart(j) + DANCE.N * DANCE.P;
const DANCE_END = dEnd(0);
// the audience sits in a half circle on the left of the candle (front row: thimbles; back row: walnut shells),
// facing the elder on his stool across the flame
const SEAT_AT = { young: { kind: 'thimble', x: 430, y: 858 }, shy: { kind: 'thimble', x: 606, y: 882 }, mother: { kind: 'walnut', x: 690, y: 778 },
  baby: { kind: 'thimble', x: 790, y: 892 }, plump: { kind: 'walnut', x: 852, y: 790 } };
const A0 = { plump: Math.PI / 2 - 0.25, baby: Math.PI / 2 + 0.1, mother: Math.PI / 2 + 0.45, shy: Math.PI / 2 + 0.8 };  // ring places (a = PI/2: front)
const REEL_TOP = { x: HOME.REEL.top[0], y: HOME.REEL.top[1] + 2 };
const JUMP = { t0: WORD.jumped - 0.44, len: 1.3 };                 // from his thimble up onto the reel
const REEL_SIT = { a: WORD.slowly, b: 224.8, up0: 246.3, up1: 247.1 };
const REEL_DOWN = { t0: 260.6, len: 1.1, to: { x: 652, y: 884 } };
const ELDER_DOWN = { t0: 258.6, len: 1.0, dx: -46 };
// how far round the ring the dance has gone: { om (radians), u (the current hop's phase, 0 if none), n (hop index) }
function danceProg(t, j = 0) {
  const v = (t - dStart(j)) / DANCE.P;
  if (v <= 0) return { om: 0, u: 0, n: -1 };
  if (v >= DANCE.N) return { om: TAU, u: 0, n: DANCE.N };
  const n = Math.floor(v), u = v - n;
  return { om: DSTEP * (n + hopX(u)), u, n };
}
// the hops in which a dancer starting at a0 passes an end of the ring (it turns round in the air there)
function danceTurns(a0, j) {
  const out = [], t0 = dStart(j);
  for (let m = 0; m < 3; m++) { const oc = a0 - m * Math.PI; if (oc > 0 && oc < TAU) { const n = Math.min(DANCE.N - 1, Math.floor(oc / DSTEP)); out.push({ n, a: t0 + n * DANCE.P, swap: t0 + (n + 0.92) * DANCE.P }); } }
  return out;
}
// the reel's rocking: a jolt when he lands, wobbling away ("so fast that it wobbled"); a little sway as he dances
function reelTilt(t) {
  const land = JUMP.t0 + 0.72 * JUMP.len, u = t - land;
  let a = u > 0 ? 0.075 * Math.exp(-u * 0.62) * Math.sin(TAU * 1.45 * u) : 0;
  a += 0.022 * Math.sin(Math.PI * (t - DANCE.t0) / DANCE.P) * hold(t, 166.0, 177.4, 0.5);
  a += 0.012 * Math.sin(t * 9) * hold(t, 147.1, 148.2, 0.3);
  const dn = t - (REEL_DOWN.t0 + 0.4); if (dn > 0) a += 0.03 * Math.exp(-dn * 1.2) * Math.sin(TAU * 1.6 * dn);
  return a;
}
let council, youngC, plumpC, seatProps;
// what the whole audience does together; i: a little offset per mouse
function crowd(t, i) {
  const o = i * 0.13, st = {};
  st.listen = 0.7 * hold(t, 114.2, 120.6, 0.5) + 0.6 * hold(t, 147.2 + o, 160.6) + 0.7 * hold(t, 189.3, 201.2, 0.5) + 0.5 * hold(t, 235.6, 245.4) + 0.4 * hold(t, 251.5, 256.6);
  st.nod = 0.5 * bump(t, 118.2 + o, 118.5 + o, 119.2 + o, 119.6 + o) + 0.6 * bump(t, 243.9 + o, 244.2 + o, 245.0, 245.4) + 0.6 * bump(t, 254.6 + o, 254.9 + o, 255.6, 256.0)
    + 0.5 * bump(t, 264.0 + o, 264.3 + o, 265.0, 265.4);
  // n09: murmur (heads together), wonder (eyes up), scratch their ears
  st.headTurn = 0.5 * bump(t, WORD.murmured - 0.1 + o, WORD.murmured + 0.3, 122.1, 122.5) * (i % 2 ? 1 : 0.4) + 0.6 * hold(t, 147.3 + o, 160.6, 0.5) + 0.45 * hold(t, 226.8, 234.8, 0.5)
    + 0.35 * hold(t, 246.3, 250.6, 0.5);
  st.whisper = 0.7 * bump(t, WORD.murmured + o, WORD.murmured + 0.3 + o, 122.0, 122.4) * (i % 2 ? 1 : 0);
  st.gaze = 0.5 * bump(t, WORD.wondered, WORD.wondered + 0.3, 123.0, 123.4) + 0.4 * hold(t, WORD.bell + 0.3 + o, 160.8, 0.5);
  st.headTilt = 0.12 * bump(t, WORD.wondered, WORD.wondered + 0.3, 123.0, 123.4);
  st.sheepish = 0.9 * bump(t, WORD.scratched + o * 0.5, WORD.scratched + 0.3 + o * 0.5, 124.1, 124.5);
  st.eyeBig = 0.8 * bump(t, WORD.know - 0.05 + o * 0.3, WORD.know + 0.2, 147.8, 148.4) + 0.5 * bump(t, 202.4, 202.8, 205.4, 206.4) + 0.5 * bump(t, 198.4, 198.8, 201.4, 202.2)
    + 0.4 * bump(t, WORD.ears - 0.2, WORD.ears + 0.2, 250.4, 250.9);
  st.happy = 0.6 * bump(t, WORD.never + 0.6 + o, WORD.never + 1.0 + o, 139.2, 139.8) + 0.45 * bump(t, WORD.hide - 0.4, WORD.hide, 160.8, 161.4)
    + 0.7 * bump(t, WORD.wonderful - 0.2, WORD.wonderful + 0.2, 163.4, 164.0) + 0.5 * hold(t, 164.4, 177.2) * (1 - sm(t, 182.0, 185.0))
    + 0.4 * bump(t, 252.4 + o, 252.8 + o, 255.0, 256.0) + 0.3 * hold(t, 258.0, 266.4);
  st.chuckle = 0.5 * bump(t, WORD.never + 0.8 + o, WORD.never + 1.1 + o, 138.8, 139.4);
  st.cover = bump(t, WORD.run - 0.2 + o * 0.5, WORD.run + 0.2 + o * 0.5, 160.8 + o, 161.3 + o);
  st.peek = bump(t, 160.0 + o, 160.3 + o, 160.8 + o, 161.2 + o);
  st.cheer = bump(t, WORD.cheered - 0.5 + o * 0.3, WORD.cheered - 0.1 + o * 0.3, 165.0, 165.3) + bump(t, WORD.hooray - 0.2 + o * 0.3, WORD.hooray + 0.1 + o * 0.3, 177.3, 177.9);
  st.clap = bump(t, 165.05, 165.3, 166.2, 166.5); st.clapPhase = (t - WORD.clapped) * 2.6 + 0.25 + o;
  st.dance = bump(t, DANCE.t0 - 0.3, DANCE.t0 + 0.1, DANCE_END - 0.1, DANCE_END + 0.4); st.dancePhase = (t - DANCE.t0) / DANCE.P + i * 0.25;
  st.smile = 0.6 + 0.25 * hold(t, 161.6, 178.0) - 0.3 * hold(t, 202.4, 226.0, 0.6);
  // "the room went very, very quiet": a freeze (the idle life drops away), ears down
  const frz = hold(t, WORD.quietRoom - 0.4, 226.0, 0.5) * (1 - 0.5 * sm(t, 235.6, 238.0));
  st.life = 1 - 0.75 * frz; st.earsBack = 0.35 * frz;
  st.listen += hold(t, WORD.ears - 0.1, 250.6, 0.3) * 0.6;           // "keep our ears wide open!"
  return st;
}
// an audience mouse: walks in beside its seat, hops up and sits; (a dancer) hops down, claps, dances one lap of the
// ring round the candle, and stays there for the question.
function audience(name, i, j, extra = () => ({}), step = 0, walk2 = null) {
  const rig = MICE[name], seat = SEAT_AT[name], sh = SEATS[seat.kind].h, half = 0.5 * rig.STRIDE * CS;
  const inD = Math.round(220 / half) * half, xs = seat.x - 26, tIn = 100.15 + 0.22 * i, tInE = tIn + 3.5, tUp = 105.4 + 0.42 * i, UPL = 1.0;
  const tDn = 164.45 + 0.13 * j, DNL = 0.9, spot = ringAt(A0[name]), turns = danceTurns(A0[name], j), D0 = dStart(j), D1 = dEnd(j);
  const w2D = walk2 ? walk2.d * rig.STRIDE * CS : 0, w2 = (t) => (walk2 ? walkDist(clamp((t - walk2.t0) / (walk2.t1 - walk2.t0))) : 0);
  const perch = (seat.kind === 'thimble' ? 44 : 30);
  const stepD = step * rig.STRIDE * CS, ST = { t0: WORD.close + 0.1 * i, t1: WORD.close + 1.3 + 0.1 * i };
  const upK = (t) => hopX(clamp((t - tUp) / UPL)), dnK = (t) => hopX(clamp((t - tDn) / DNL));
  const ringPos = (t) => ringAt(A0[name] - danceProg(t, j).om);
  const A = {
    name, rig, s: CS,
    x(t) {
      if (t < tUp) return xs - inD + inD * walkDist(clamp((t - tIn) / (tInE - tIn)));
      if (t < tDn) return xs + 26 * upK(t);
      if (t < D0) return lerp(seat.x, spot.x, dnK(t));
      return ringPos(t).x + stepD * walkDist(clamp((t - ST.t0) / (ST.t1 - ST.t0))) + w2D * w2(t);
    },
    y(t) {
      if (t < tUp) return seat.y;
      if (t < tDn) { const k = upK(t); return seat.y - sh * (1 - (1 - k) * (1 - k)); }
      if (t < D0) { const k = dnK(t); return lerp(seat.y - sh, spot.y, k * k); }
      return ringPos(t).y;
    },
    ground(t) { return t < tUp + 0.4 ? seat.y : t < tDn ? seat.y + 0.5 : t < D0 ? lerp(seat.y + 0.5, spot.y, s5(dnK(t) * 1.5)) : A.y(t); },
    sc(t) { return CS * (t < tDn ? 1 : lerp(1, depthS(A.y(t)), dnK(t))); },
    face(t) { let f = 1; for (const T of turns) if (t >= T.swap) f = -f; return f; },
    since(t, s0) { let s = s0; for (const T of turns) if (t >= T.swap) s = Math.max(s, T.swap); return s; },
    visible: () => true,
    st(t) {
      const c = crowd(t, i), dp = danceProg(t, j);
      let turn = 0; for (const T of turns) if (t >= T.a && t < T.swap) turn = sm(t, T.a + 0.12 * DANCE.P, T.a + 0.8 * DANCE.P);
      const walkIn = inD * walkDist(clamp((t - tIn) / (tInE - tIn))) / (CS * rig.STRIDE), stepW = step * walkDist(clamp((t - ST.t0) / (ST.t1 - ST.t0)));
      const dancing = t > D0 && t < D1;
      const w2W = walk2 ? walk2.d * w2(t) : 0;
      return { t, ...c,
        walk: walkIn + stepW + w2W, walkAmt: bump(t, tIn - 0.15, tIn + 0.3, tInE - 0.3, tInE + 0.1) + (step ? bump(t, ST.t0 - 0.1, ST.t0 + 0.3, ST.t1 - 0.3, ST.t1 + 0.1) : 0)
          + (walk2 ? bump(t, walk2.t0 - 0.1, walk2.t0 + 0.4, walk2.t1 - 0.4, walk2.t1 + 0.1) : 0),
        turn,
        hop: phase(t, tUp, UPL) || phase(t, tDn, DNL) || (dancing ? dp.u : 0), hopHeight: dancing ? 26 : t > 150 ? 30 : 34,
        dance: bump(t, D0 - 0.3, D0 + 0.1, D1 - 0.1, D1 + 0.4), dancePhase: (t - D0) / DANCE.P + i * 0.25,
        clap: Math.max(c.clap, 0.9 * hold(t, 165.3, D0 - 0.2, 0.25)), clapPhase: (t - WORD.clapped) * 2.6 + i * 0.3,
        sit: sm(t, tUp + 0.72, tUp + 1.3) * (1 - sm(t, WORD.cheered - 0.6 + 0.1 * j, WORD.cheered - 0.1 + 0.1 * j)), perch,
        ...extra(t, c) };
    },
  };
  A.poseFn = (tt) => A.st(tt);
  A.tf = (t) => ({ x: A.x(t), y: A.y(t), scale: A.sc(t), face: -A.face(t) });
  return A;
}
function makeCouncil() {
  const R = MICE;
  const say5 = (t) => Math.max(say('e01', t), say('e02', t), say('e03', t), say('e04', t), say('e05', t));
  // the elder: sits on his cork stool, stands up on it (n08) and holds the meeting from there; hops down (n15), walks to
  // the candle and blows it out (n16)
  const elder = actor({ name: 'elder', rig: R.elder, s: CS, x0: 1338, y: SEATY, face0: -1,
    moves: [{ t0: 259.9, t1: 264.8, by: -200 }],
    dx: (t) => ELDER_DOWN.dx * hopX(clamp((t - ELDER_DOWN.t0) / ELDER_DOWN.len)),
    dy: (t) => { const k = hopX(clamp((t - ELDER_DOWN.t0) / ELDER_DOWN.len)); return (SEAT_TOP - SEATY) * (1 - k * k); },
    ground: (t) => SEATY + (t < ELDER_DOWN.t0 + 0.6 ? 1 : 0),
    pose: (t) => ({
      sit: 1 - sm(t, WORD.stood - 0.6, WORD.stood + 0.4), perch: 52, stickLean: 0,
      mouth: say5(t) * 0.9 + 0.3 * bump(t, WORD.cough - 0.05, WORD.cough + 0.05, WORD.cough + 0.15, WORD.cough + 0.35),
      hop: phase(t, ELDER_DOWN.t0, ELDER_DOWN.len), hopHeight: 24,
      whisper: 0.85 * hold(t, WORD.smoothed, 113.1, 0.35) + 0.9 * hold(t, WORD.cough - 0.3, WORD.cough + 0.6, 0.3),
      headTilt: 0.08 * Math.sin((t - WORD.smoothed) * 5) * hold(t, WORD.smoothed, 113.1, 0.3) + 0.06 * hold(t, 116.4, 118.2) - 0.08 * hold(t, 194.4, 197.6)
        + 0.12 * hold(t, WORD.who, 201.4, 0.4) + 0.15 * bump(t, 268.2, 268.5, 269.1, 269.6),
      lean: 0.05 * bump(t, WORD.cough, WORD.cough + 0.08, WORD.cough + 0.25, WORD.cough + 0.5) + 0.1 * hold(t, 194.4, 197.6) + 0.26 * bump(t, 268.0, 268.5, 269.2, 269.7),
      explain: 0.55 * hold(t, 115.0, 118.4, 0.5) + 0.8 * hold(t, WORD.idea, 120.6, 0.4) + 0.5 * hold(t, WORD.plan, 192.4, 0.5) + 0.6 * hold(t, WORD.easy, 240.6, 0.5)
        + 0.5 * hold(t, 252.4, 255.6, 0.5),
      point: 0.9 * hold(t, WORD.tellme - 0.15, 197.6, 0.45) + 0.9 * hold(t, WORD.who - 0.1, 201.3, 0.3), pointUp: t < 198 ? 0.2 : 0.75,
      specs: phase(t, 189.25, 1.5),
      happy: 0.45 * bump(t, 162.0, 162.6, 177.4, 178.4) + 0.4 * bump(t, 252.0, 252.4, 254.0, 254.8) + 0.4 * bump(t, 111.8, 112.2, 112.8, 113.3),
      clap: 0.45 * hold(t, 165.3, 175.2, 0.5), clapPhase: (t - 165.3) * 1.6,
      chuckle: bump(t, WORD.allright, WORD.allright + 0.3, 236.8, 237.4) + 0.8 * bump(t, WORD.nowThat - 0.1, WORD.nowThat + 0.2, 252.4, 253.0),
      nod: 0.5 * bump(t, 175.8, 176.1, 176.8, 177.2) + 0.6 * bump(t, 242.6, 242.9, 244.0, 244.5) + 0.5 * bump(t, 255.0, 255.3, 256.0, 256.4) + 0.4 * bump(t, 261.6, 261.9, 262.8, 263.2),
      gaze: -0.3 * hold(t, 194.4, 197.0) + 0.3 * hold(t, 165, 175),
      browUp: 0.6 * hold(t, WORD.idea, 120.6) + 0.5 * hold(t, 194.4, 201.4) + 0.3 * hold(t, 183.0, 186.0),
      listen: 0.4 * hold(t, 147.3, 160.6) + 0.4 * hold(t, 226.8, 234.8) + 0.4 * hold(t, 246.3, 250.8),
      smile: 0.62 + 0.15 * hold(t, 235, 257) - 0.1 * hold(t, 198.4, 201.4),
      headTurn: 0.35 * hold(t, 114.1, 115.6) + 0.4 * hold(t, WORD.moral, 262.4),
      ...(t > 268.25 && t < 269.6 ? { mouth: 0.35 * bump(t, 268.4, 268.6, 269.1, 269.45), smile: 0.2 } : {}),
    }) });
  // the young one: beside his thimble, up onto it, then the leap onto the reel; all his lines up there; slowly sits down
  // (n14), stands again (y06), hops down (n15)
  const yseat = SEAT_AT.young, ysh = SEATS.thimble.h, half = 0.5 * R.young.STRIDE * CS, inD = Math.round(200 / half) * half;
  const yIn = { t0: 100.1, t1: 103.5 }, yUp = { t0: 105.35, len: 1.0 };
  const jK = (t) => hopX(clamp((t - JUMP.t0) / JUMP.len)), dK = (t) => hopX(clamp((t - REEL_DOWN.t0) / REEL_DOWN.len)), uK = (t) => hopX(clamp((t - yUp.t0) / yUp.len));
  const onReel = (t) => reelPoint(REEL_TOP.x, REEL_TOP.y, reelTilt(t));
  const young = {
    name: 'young', rig: R.young, s: CS,
    x(t) {
      if (t < yUp.t0) return yseat.x - 26 - inD + inD * walkDist(clamp((t - yIn.t0) / (yIn.t1 - yIn.t0)));
      if (t < JUMP.t0) return yseat.x - 26 + 26 * uK(t);
      if (t < REEL_DOWN.t0) { const k = jK(t); return lerp(yseat.x, onReel(t)[0], k); }
      return lerp(onReel(t)[0], REEL_DOWN.to.x, dK(t));
    },
    y(t) {
      if (t < yUp.t0) return yseat.y;
      if (t < JUMP.t0) { const k = uK(t); return yseat.y - ysh * (1 - (1 - k) * (1 - k)); }
      if (t < REEL_DOWN.t0) { const k = jK(t); return lerp(yseat.y - ysh, onReel(t)[1], 1 - (1 - k) * (1 - k)); }
      const k = dK(t); return lerp(onReel(t)[1], REEL_DOWN.to.y, k * k);
    },
    ground(t) { return t < yUp.t0 + 0.4 ? yseat.y : t < JUMP.t0 + 0.5 ? yseat.y + 0.5 : t < REEL_DOWN.t0 + 0.7 ? HOME.REEL.y + 1 : young.y(t); },
    face: () => 1, since: (t, s0) => s0, visible: () => true,
    st(t) {
      const c = crowd(t, 0);
      const talk = Math.max(say('y02', t), say('y03', t), say('y04', t), say('y05', t), say('y06', t));
      const wob = reelTilt(t), shaky = hold(t, JUMP.t0 + 1.0, WORD.wobbled + 1.0, 0.4);
      return { t, ...c,
        walk: inD * walkDist(clamp((t - yIn.t0) / (yIn.t1 - yIn.t0))) / (CS * R.young.STRIDE), walkAmt: bump(t, yIn.t0 - 0.15, yIn.t0 + 0.3, yIn.t1 - 0.3, yIn.t1 + 0.1),
        hop: phase(t, yUp.t0, yUp.len) || phase(t, JUMP.t0, JUMP.len) || phase(t, REEL_DOWN.t0, REEL_DOWN.len), hopHeight: t < 120 ? 34 : t < 150 ? 46 : 22,
        sit: sm(t, yUp.t0 + 0.72, yUp.t0 + 1.3) * (1 - sm(t, 140.2, 141.0)) + sm(t, REEL_SIT.a, REEL_SIT.b) * (1 - sm(t, REEL_SIT.up0, REEL_SIT.up1)), perch: t < 141 ? 44 : 56,
        crouch: 0.35 * bump(t, REEL_SIT.a + 0.3, REEL_SIT.b, 225.6, 227.0),
        mouth: talk * 0.9,
        // the wobble: windmilling arms, leaning against the tilt
        wave: 0.9 * shaky + 0.9 * hold(t, WORD.jingle1 - 0.05, 157.0, 0.25), lean: -wob * 2.4 * shaky + 0.05 * hold(t, 230.4, 232.6),
        cheer: Math.max(c.cheer, 0.5 * shaky * (0.5 + 0.5 * Math.sin(t * 9)), 0.7 * hold(t, WORD.big - 0.1, 234.4, 0.3)),
        eyeBig: Math.max(c.eyeBig, 0.9 * bump(t, JUMP.t0 + 0.9, JUMP.t0 + 1.1, 145.4, 146.0), 0.9 * bump(t, WORD.know - 0.1, WORD.know + 0.1, 148.0, 148.6), 0.6 * hold(t, WORD.big, 234.4, 0.3)),
        bounce: 0.6 * hold(t, 146.8, 152.0) + 0.3 * hold(t, 152.0, 161.0) + 0.3 * hold(t, 118, 139.8, 0.5),
        point: hold(t, WORD.know - 0.1, 148.1, 0.3) + 0.8 * hold(t, WORD.high, 232.5, 0.3), pointUp: 1,
        explain: 0.8 * hold(t, 148.3, 151.4, 0.35) + 0.7 * hold(t, 152.4, 155.4, 0.4) + 0.6 * hold(t, 246.6, 248.4, 0.4),
        cover: c.cover * 0.9, peek: c.peek, clap: c.clap, dance: bump(t, DANCE.t0 - 0.3, DANCE.t0 + 0.1, 175.4, 175.9), dancePhase: (t - DANCE.t0) / DANCE.P,
        ceiling: 0.8 * hold(t, WORD.high, 232.6, 0.4), gaze: 0.3 * bump(t, 140.4, 140.8, 141.4, 141.6) - 0.3 * hold(t, REEL_SIT.a, 226.6, 0.6),
        headTilt: 0.1 * hold(t, 147.1, 148.1, 0.3) - 0.12 * hold(t, 221.0, 226.6, 0.6),
        happy: Math.max(c.happy, 0.6 * bump(t, 145.4, 145.8, 146.4, 147.0), 0.6 * hold(t, WORD.close - 0.6, 250.6, 0.5), 0.5 * bump(t, 252.6, 253.0, 255.0, 255.8)),
        sad: 0.55 * hold(t, 220.6, 230.0, 0.8) + 0.25 * hold(t, 230, 236, 0.8), sheepish: hold(t, WORD.oh2, 230.2, 0.5),
        headTurn: 0.25 * hold(t, 226.8, 234.6), listen: c.listen * 0.5 + hold(t, WORD.ears - 0.1, 250.6, 0.3),
        smile: c.smile + 0.2 * hold(t, 146.8, 178) };
    },
  };
  young.poseFn = (tt) => young.st(tt);
  young.tf = (t) => ({ x: young.x(t), y: young.y(t), scale: CS, face: -1 });
  youngC = young;
  // the audience (the dancers, in the ring's order: plump leads)
  const shy = audience('shy', 1, 3, (t, c) => ({ shy: hold(t, 202.8, 226.0, 0.6), earsBack: c.earsBack + 0.3 * hold(t, 202.8, 226.0, 0.6) }), 1);
  const mother = audience('mother', 2, 2, (t, c) => ({
    ceiling: hold(t, WORD.ceiling, 226.0, 0.45), headTilt: c.headTilt + 0.3 * hold(t, WORD.ceiling, 226.0, 0.45), gaze: Math.max(c.gaze, 0.6 * hold(t, WORD.ceiling, 226.0, 0.45)),
    tummy: 0.4 * hold(t, 252.6, 256.0), yawn: phase(t, 264.4, 2.2),
  }), 1);
  const baby = audience('baby', 3, 1, (t, c) => ({
    toes: hold(t, WORD.toes, 226.0, 0.45), sad: 0.3 * hold(t, WORD.toes, 226.0), headTilt: c.headTilt - 0.22 * hold(t, WORD.toes, 226.0, 0.45), gaze: c.gaze - 0.5 * hold(t, WORD.toes, 226.0, 0.45), happy: Math.max(c.happy, 0.6 * bump(t, 250.2, 250.6, 251.2, 251.8)),
    yawn: phase(t, 262.6, 2.2),
  }));
  // the plump one: stands up on his walnut to tell his idea (cream!), sits back down; after the dance he has a slice
  // of seed cake (nibbling it through the elder's speech; a crumb drops; then it is very interesting indeed)
  const plump = audience('plump', 4, 0, (t, c) => {
    const tell = hold(t, WORD.plump + 0.2, WORD.never - 0.2, 0.5), cake = sm(t, 182.6, 183.6);
    const look = hold(t, WORD.plumpCake, 219.6, 0.45);
    return {
      explain: 0.7 * tell * (1 - hold(t, WORD.full, 134.4, 0.3)), tummy: 0.9 * hold(t, WORD.full, 134.6, 0.35), shrug: 0.7 * bump(t, 137.3, 137.7, 138.8, 139.3),
      happy: Math.max(c.happy, 0.6 * bump(t, WORD.cream - 0.2, WORD.cream + 0.3, 129.6, 130.2), 0.7 * hold(t, WORD.full + 0.2, 134.4, 0.3)), headTurn: c.headTurn + 0.35 * tell,
      shy: cake * (1 - c.dance) * (1 - hold(t, WORD.hooray - 0.2, 177.6, 0.3)) * (1 - c.cheer), mouth: cake * chew(t, 4) * hold(t, 189.0, 197.8, 0.4),
      gaze: c.gaze - 0.6 * look, headTilt: c.headTilt - 0.25 * look, eyeBig: Math.max(c.eyeBig, 0.6 * look), headX: -3 * look,
      tailCurl: 0.6 * look };
  }, 0, { t0: 251.7, t1: 255.9, d: 4 });
  // he stands to tell it (the seat stays under him)
  const pst = plump.st; plump.st = (t) => { const s = pst(t); s.sit *= 1 - hold(t, WORD.plump + 0.2, 139.3, 0.5); return s; };
  plumpC = plump;
  seatProps = Object.entries(SEAT_AT).map(([n, s]) => seatProp(s.kind, s.x, s.y));
  return [elder, young, shy, mother, baby, plump];
}
// the thought bubbles: the plump one's (the cat with a saucer of cream, too full ... never too full for a game!) and the
// young one's (the belled cat: she comes near, the bell goes jingle, jingle)
const BUBC = { x: 1000, y: 392, w: 660, h: 410, t0: 125.5, t1: 140.2 };
const BUB = { x: 1010, y: 392, w: 660, h: 410, t0: WORD.bell - 0.4, t1: 161.5 };
const bubK = (t, B) => sm(t, B.t0, B.t0 + 1.3) * (1 - sm(t, B.t1 - 0.9, B.t1));
const CC = { s: 0.56, x: BUBC.x + 90, y: BUBC.y + 118 };
function creamCatSt(t) {
  const full = sm(t, WORD.full - 0.4, WORD.full + 0.8) * (1 - sm(t, WORD.never, WORD.never + 0.5));
  return { t, sit: (1 - full) * (1 - sm(t, 137.0, 137.2)), sleep: 0.55 * full, happy: 0.7 * full + 0.4 * bump(t, 127, 127.5, 131, 131.6), purr: full,
    headTilt: -0.24 * hold(t, 126.4, WORD.full - 0.3, 0.4), mouth: 0.6 * chew(t * 1.4, 1) * hold(t, 126.6, 131.6, 0.3),
    eyeBig: 0.9 * bump(t, WORD.never + 0.1, WORD.never + 0.4, 138.6, 139.4), pounce: phase(t, 137.1, 2.0), pounceHeight: 60, tailCurl: 0.4 * Math.sin(t * 1.3) };
}
function drawCreamBubble(g, t) {
  const k = bubK(t, BUBC); if (k <= 0) return;
  const hd = plumpC.rig.headAt(plumpC.poseFn, t, plumpC.tf(t));
  drawThoughtBubble(g, BUBC.x, BUBC.y, BUBC.w, BUBC.h, t, k, { tail: [hd.x + 30, hd.y - 50], inside: (h) => {
    // the saucer of cream (it goes down as she laps), then the cat
    const sx = BUBC.x - 118, sy = BUBC.y + 118, lvl = 1 - sm(t, 126.8, 131.6);
    h.save(); h.translate(sx, sy); h.scale(1.35, 1.35); h.translate(-sx, -sy); h.fillStyle = '#eef0f4'; h.strokeStyle = rgba(INK, 0.7); h.lineWidth = 1.6;
    h.beginPath(); h.ellipse(sx, sy, 52, 13, 0, 0, TAU); h.fill(); h.stroke();
    h.fillStyle = '#8aa8c8'; h.beginPath(); h.ellipse(sx, sy - 1, 44, 9, 0, 0, TAU); h.globalAlpha = 0.35; h.fill(); h.globalAlpha = 1;
    if (lvl > 0.02) { h.fillStyle = '#fff8e4'; h.beginPath(); h.ellipse(sx, sy - 2, 38 * (0.5 + 0.5 * lvl), 7 * (0.5 + 0.5 * lvl), 0, 0, TAU); h.fill(); }
    h.restore();
    h.save(); h.translate(CC.x, CC.y); h.scale(CC.s, CC.s); CAT.shadow(h, creamCatSt(t), 0); CAT.drawAt(h, creamCatSt, t, { since: 125 }); h.restore();
  } });
}
const BC = { s: 0.56, x0: BUB.x + 80, y: BUB.y + 118, walk: { t0: WORD.near - 0.7, t1: WORD.near + 1.6, d: 1.5 } };
function bubbleCatX(t) { return BC.x0 - BC.walk.d * CAT.STRIDE * BC.s * walkDist(clamp((t - BC.walk.t0) / (BC.walk.t1 - BC.walk.t0))); }
function bubbleCatSt(t) {
  const w = BC.walk;
  return { t, sit: 1 - sm(t, w.t0 - 0.6, w.t0 + 0.2) + sm(t, 157.0, 157.9), walk: w.d * walkDist(clamp((t - w.t0) / (w.t1 - w.t0))),
    walkAmt: bump(t, w.t0 - 0.1, w.t0 + 0.4, w.t1 - 0.4, w.t1 + 0.1), happy: 0.6 * bump(t, 150.4, 150.9, 151.8, 152.2) + 0.5 * bump(t, 158.0, 158.5, 159.6, 160),
    headTurn: 0.5 * bump(t, WORD.jingle1 - 0.2, WORD.jingle1 + 0.1, 156.9, 157.3), eyeBig: 0.5 * bump(t, WORD.jingle1 - 0.1, WORD.jingle1 + 0.1, 156.8, 157.2), blink: phase(t, 158.1, 1.4) };
}
function drawBellBubble(g, t) {
  const k = bubK(t, BUB); if (k <= 0) return;
  const hd = youngC.rig.headAt(youngC.poseFn, t, youngC.tf(t));
  drawThoughtBubble(g, BUB.x, BUB.y, BUB.w, BUB.h, t, k, { tail: [hd.x + 40, hd.y - 50], inside: (h) => drawBelledCat(h, bubbleCatX(t), BC.y, BC.s, bubbleCatSt, t, 148) });
}
const camCouncil = (t) => camPath(t, view(760, 690, 1.35), [
  [WORD.candle - 0.8, WORD.candle + 0.8, view(900, 690, 1.55)],      // by the light of a little candle
  [105.0, 106.6, view(700, 760, 1.75)],                              // they sat in a circle on thimbles and walnut shells
  [108.6, 110.4, view(1300, 640, 1.95)],                             // the wise old mouse stood up, smoothed his whiskers
  [116.6, 118.8, view(1230, 650, 1.7)],
  [121.0, 122.6, view(740, 720, 1.6)],                               // murmured, wondered, scratched their ears
  [124.0, 126.2, view(880, 560, 1.32)],                              // the plump one's idea (and its bubble)
  [139.4, 141.2, view(560, 640, 1.65)],                              // the young one leaps up onto the reel
  [WORD.know - 0.2, 149.4, view(790, 550, 1.3)],                     // "I know!" and the bell bubble
  [161.0, 163.0, view(930, 690, 1.28)],                              // cheering and clapping
  [164.9, 166.6, view(985, 750, 1.9)],                               // dancing round the candle (the reel at the left edge)
  [169.6, 171.2, view(970, 748, 2.0)],                               // ... until the flame flickered
  [172.2, 174.0, view(985, 750, 1.9)],
  [179.4, 181.4, view(1290, 640, 1.8)],                              // the wise old mouse didn't dance
  [182.8, 185.2, view(980, 670, 1.28)],                              // he waited until everyone was still
  [187.0, 188.4, view(1310, 630, 1.9)],                              // a little cough
  [192.6, 197.0, view(1300, 640, 2.0)],
  [197.8, 201.0, view(1325, 620, 2.35)],                             // "Who will put the bell on the cat?"
  { cut: 202.25, v: view(900, 690, 1.3) },                           // wide: the room goes very, very quiet
  [207.4, 208.6, view(870, 720, 1.5)],                               // a crumb drops
  { cut: 210.0, v: view(930, 800, 2.2) },                            // one looks at his toes ...
  [212.9, 214.0, view(830, 790, 2.1)],                               // ... another at the ceiling
  [214.9, 216.0, view(1030, 800, 2.15)],                             // the plump one and his seed cake
  [WORD.slowly - 1.4, WORD.slowly - 0.2, view(580, 600, 2.0)],       // the young one slowly sits back down
  [234.8, 236.4, view(1290, 640, 1.9)],                              // "That's quite all right."
  [245.8, 247.4, view(820, 670, 1.32)],                              // "Then we'll all stay close together"
  [251.0, 252.6, view(1230, 650, 1.65)],                             // "Now that, little one, is a plan"
  [257.2, 259.8, view(960, 640, 1.16)],                              // "So you see, little one ..."
  [265.0, 268.0, view(1010, 690, 1.65)],                             // and they blew out the candle
]);
function drawCouncil(g, t) {
  S.paperBg(g);
  const c = camCouncil(t), dk = darkK(t, OUT_AT);
  const back = (A) => !A.prop && A.ground(t) < HOME.CANDLE.y - 4;
  const list = [...seatProps, ...council];
  const flick = 0.35 * Math.sin(t * 7.3) * Math.sin(t * 2.1) * hold(t, WORD.flickered - 0.4, 171.6, 0.4) + 0.12 * Math.sin(t * 5) * hold(t, 167, 175, 0.6);
  const each = (hh, A, tt) => {
    if (A.name !== 'plump' || tt < 182.6) return;
    const p = A.rig.pawsAt(A.poseFn, tt, A.tf(tt)), cx = (p.near.x + p.far.x) / 2 + 2, cy = (p.near.y + p.far.y) / 2 - 6;
    tinted(hh, '#3a2214', homeShade(cx), (q) => drawCakeCrumb(q, cx, cy, 11 * sm(tt, 182.6, 183.4)));
    // the crumb that drops ("you could have heard a crumb drop"), lying on the floor after
    const u = clamp((tt - WORD.crumbDrop) / 0.42), gy = A.ground(tt) + 6;
    if (tt > WORD.crumbDrop) { const yy = u < 1 ? lerp(cy + 6, gy, u * u) : gy - 6 * Math.max(0, Math.sin((tt - WORD.crumbDrop - 0.42) * 14)) * Math.exp(-(tt - WORD.crumbDrop - 0.42) * 8);
      drawCakeCrumb(hh, cx - 4 - 6 * u, yy, 3.4); }
  };
  drawHome(g, t, c, {
    outAt: OUT_AT, blow: bump(t, 268.55, 268.8, OUT_AT, OUT_AT + 0.1) + flick, reelTilt: reelTilt(t),
    behind: (h) => homeActors(h, t, list.filter(back), CQ, { dark: dk }),
    actors: (h) => homeActors(h, t, list.filter((A) => !back(A)), CQ, { dark: dk, each }),
    after: (h) => { drawCreamBubble(h, t); drawBellBubble(h, t); },
  });
}
const bellSwing = (t) => 0.22 * Math.sin(t * 7.4) * bump(t, BC.walk.t0, BC.walk.t0 + 0.4, BC.walk.t1, BC.walk.t1 + 0.6)
  + 0.5 * Math.sin((t - WORD.jingle1) * 15) * (bump(t, WORD.jingle1 - 0.05, WORD.jingle1 + 0.05, WORD.jingle1 + 0.2, WORD.jingle1 + 0.4) + bump(t, WORD.jingle2 - 0.05, WORD.jingle2 + 0.05, WORD.jingle2 + 0.2, WORD.jingle2 + 0.45))
  + 0.06 * Math.sin(t * 2.1);
function drawBelledCat(g, x, y, s, poseFn, t, since) {
  g.save(); g.translate(x, y); g.scale(s, s); CAT.shadow(g, poseFn(t), 0); CAT.drawAt(g, poseFn, t, { since }); g.restore();
  const n = CAT.neckAt(poseFn, t, { x, y, scale: s, face: 1 });
  // a red ribbon round the neck (its near half, from the throat back to the nape), the bell hanging at the throat
  const r = 34 * s, k = s * 2.6;
  const p0 = [n.x - r * 0.45, n.y + r * 0.42], pc = [n.x + r * 0.2, n.y + r * 0.62], p1 = [n.x + r * 0.95, n.y - r * 0.2];
  g.save(); g.lineCap = 'round';
  g.strokeStyle = rgba('#3a1c18', 0.7); g.lineWidth = 7.4 * k;
  g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...pc, ...p1); g.stroke();
  g.strokeStyle = '#c8443c'; g.lineWidth = 5.4 * k; g.stroke();
  g.strokeStyle = 'rgba(255,190,170,0.6)'; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(p0[0], p0[1] - 1.2 * k); g.quadraticCurveTo(pc[0], pc[1] - 1.2 * k, p1[0], p1[1] - 1.2 * k); g.stroke();
  // the bell
  const bx = n.x - r * 0.2, by = n.y + r * 0.55, a = bellSwing(t), L = 12 * s * 2.4, R = 14 * s * 2.2;
  const cx = bx + Math.sin(a) * L, cy = by + Math.cos(a) * L;
  g.strokeStyle = rgba('#5a3a18', 0.8); g.lineWidth = 1.4; g.beginPath(); g.moveTo(bx, by); g.lineTo(cx, cy - R * 0.7); g.stroke();
  const gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.35, 1, cx, cy, R * 1.1); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.45, '#e8c050'); gr.addColorStop(1, '#a87a20');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.strokeStyle = rgba('#5a3a18', 0.8); g.lineWidth = 1.3; g.stroke();
  g.fillStyle = '#4a3020'; g.beginPath(); g.arc(cx + Math.sin(a) * R * 0.4, cy + R * 0.45, R * 0.24, 0, TAU); g.fill();
  g.strokeStyle = rgba('#4a3020', 0.7); g.lineWidth = 1; g.beginPath(); g.moveTo(cx - R * 0.9, cy + R * 0.05); g.lineTo(cx + R * 0.9, cy + R * 0.05); g.stroke();
  // "jingle": little ringing marks
  for (const [w0, k0] of [[WORD.jingle1, 0], [WORD.jingle2, 1]]) {
    const u = (t - w0) / 1.0; if (u <= 0 || u >= 1) continue;
    const al = Math.sin(u * Math.PI) * 0.85;
    g.strokeStyle = `rgba(150,110,40,${al})`; g.lineWidth = 3.4;
    for (let q = 0; q < 3; q++) {
      const ang = -1.9 + q * 0.55 + k0 * 0.25, d0 = R * (1.6 + u * 1.4), d1 = d0 + R * 0.9;
      g.beginPath(); g.moveTo(cx + Math.cos(ang) * d0, cy + Math.sin(ang) * d0); g.lineTo(cx + Math.cos(ang) * d1, cy + Math.sin(ang) * d1); g.stroke();
    }
  }
  g.restore();
}

// ================================================================ THE NESTS IN THE DARK (n16, y07; n19; the night tail)
// One performance from the candle going out to the end: they wriggle down into the wool (nose to tail), the young one
// yawns and says goodnight, then everyone just breathes. The blown-out wick still sends up a thread of smoke, the
// moonlight lies in its thread on the floor, and soft purrs drift in through the crack of the door.
const NS = 0.74, SINK = 22;
let sleepers;
function makeSleepers() {
  const N = HOME.NESTS;
  const sleep = (d) => (t) => ({ sleep: lerp(0.35, 1, sm(t, WORD.snuggled + 0.2 + d, 274.6 + d)), feet: false, yawn: 0, smile: 0.6,
    bodyX: 3 * Math.sin(t * 6 + d * 3) * bump(t, 270.2 + d, 270.8 + d, 272.8 + d, 273.8 + d), headTurn: 0.15 * bump(t, 271 + d, 271.6 + d, 273 + d, 274 + d) });
  const mk = (name, x, y, face, s, d, extra = () => ({})) => actor({ name, rig: MICE[name], s, x0: x, y, face0: face, pose: (t) => ({ ...sleep(d)(t), ...extra(t) }) });
  return [
    mk('mother', N[0].sleep[0] + 12, N[0].sleep[1] + SINK, 1, NS, 0, (t) => ({ happy: 0.5 * bump(t, WORD.nose - 0.4, WORD.nose, 276.4, 277.2) })),
    mk('baby', N[0].sleep[0] - 30, N[0].sleep[1] + SINK + 4, 1, NS, 0.5),
    mk('young', N[1].sleep[0] + 4, N[1].sleep[1] + SINK, 1, NS * 0.9, 0.3, (t) => {
      const awake = hold(t, 275.8, 284.3, 0.6);
      return { sleep: lerp(0.35, 1, sm(t, 270.5, 274.6)) * (1 - 0.75 * awake), yawn: phase(t, 275.6, 1.9), mouth: clamp(say('y07', t) * 1.2), headTilt: 0.15 * awake,
        happy: 0.4 * hold(t, 280.2, 284.2), eye: 1 - 0.45 * awake, smile: 0.7 };
    }),
    mk('elder', N[2].sleep[0] - 4, N[2].sleep[1] + SINK, -1, NS * 0.9, 1.0, () => ({ stickLean: 0 })),
    mk('plump', N[3].sleep[0] + 16, N[3].sleep[1] + SINK, -1, NS * 0.85, 0.6),
    mk('shy', N[3].sleep[0] - 26, N[3].sleep[1] + SINK + 6, -1, NS * 0.75, 0.8),
  ];
}
function drawSleep(g, t, c, lift = 0) {
  S.paperBg(g);
  const draw = (h, list) => { for (const A of list) tinted(h, '#1e2250', 0.26, (hh) => drawActor(hh, A, t, 270)); };
  const [cx, cy0] = HOME.DOOR.crack;
  drawHome(g, t, c, {
    outAt: OUT_AT, wispAt: OUT_AT, wispLife: 240,
    sleepers: (h) => draw(h, sleepers),
    actors: (h) => homeActors(h, t, seatProps, 270, { dark: 1 }),
    after: (h) => {
      zzz(h, t, HOME.NESTS[2].sleep[0] - 50, HOME.NESTS[2].sleep[1] - 80, 273.0, 1e9);
      zzz(h, t, HOME.NESTS[0].sleep[0] + 40, HOME.NESTS[0].sleep[1] - 90, 287.0, 1e9);
      purrMarks(h, t, cx - 4, cy0 + 120, sm(t, 292, 300));
      // soft moonlight lying across the sleepers (so they read in the dark), breathing very slightly
      h.save(); h.globalCompositeOperation = 'lighter';
      const ml = sm(t, 270.4, 272.5) * (1 + 0.8 * lift);
      for (const [i, n] of HOME.NESTS.entries()) {
        const br = 1 + 0.06 * Math.sin(t * 0.7 + i);
        pool(h, n.sleep[0], n.sleep[1] - 14, 240, 130, '#a8b0e0', 0.08 * ml * br);    // the soft outer edge
        pool(h, n.sleep[0], n.sleep[1] - 16, 130, 70, '#e4dcf0', 0.13 * ml * br);      // warm-silver core on the sleeper
      }
      h.restore();
      // the night tail: lift the night grade a little, so cups, nests and reel read as shapes in the dark
      if (lift > 0) { h.save(); h.globalCompositeOperation = 'screen'; h.fillStyle = rgba('#343a6c', 0.26 * lift); h.fillRect(-3000, -3000, 8000, 8000); h.restore(); }
    },
  });
}
const camNests = (t) => camPath(t, view(420, 690, 1.95), [
  [272.6, 274.8, view(410, 660, 2.15)],                       // close together, nose to tail
  [276.4, 277.8, view(275, 770, 2.45)],                      // the young one: "Goodnight, everyone."
  [283.6, 286.0, view(700, 650, 1.35)],
]);
const camNests2 = (t) => camPath(t, view(430, 670, 1.8), [[313.0, 316.4, view(450, 680, 1.95)]]);    // "The mice are sleeping."
const camTail = (t) => camPath(t, view(760, 640, 1.3), [[320.5, 327.0, view(415, 590, 2.8)], [327.0, 356, view(420, 585, 3.0)]]);  // mother and baby, nose to tail
const camTail2 = (t) => camPath(t, view(1440, 772, 2.05), [[352, 388, view(1430, 770, 2.2)]]);                            // the cat by the stove
const camTail3 = (t) => camPath(t, view(1600, 730, 2.3), [[384, 420, view(1605, 735, 2.45)]]);                            // the elder; plump and shy
const camTail4 = (t) => camPath(t, view(336, 728, 2.45), [[416, 452, view(330, 732, 2.55)]]);                              // the young one
const camTail5 = (t) => camPath(t, view(760, 650, 1.35), [[478, 510, view(720, 650, 1.5)]]);                              // all of them

// ================================================================ THE KITCHEN AT NIGHT (n07 establishing; n17 .. n18; n19)
const NCS = 0.58;
const NCAT = { x: KITCHEN.CAT[0] + 30, y: KITCHEN.CAT[1] };
function nightCatSt(t) {
  const c = WORD.curled;
  const talk = hold(t, 294.3, 301.6, 0.5);
  return { t, sit: 1 - sm(t, c - 0.3, c + 1.5), sleep: sm(t, c, c + 2.0) * (1 - 0.3 * talk), headTilt: 0.12 * talk, yawn: phase(t, 285.8, 2.3), blink: phase(t, 288.6, 1.6),
    purr: sm(t, WORD.purred - 0.4, WORD.purred + 0.6), headTurn: 0.3 * bump(t, 288.3, 288.9, 289.6, 290.2),
    mouth: clamp(say('t02', t) * 1.3), sleepTalk: talk, happy: 0.4 * hold(t, 294.6, 301.4), smile: 0.75 };
}
function drawNightKitchen(g, t, c, o = {}) {
  S.paperBg(g);
  drawKitchen(g, t, c, 'night', {
    doorGlow: o.doorGlow || 0,
    actors: (h) => {
      if (!o.cat) return;
      // the embers' warm glow on the rug and on her fur (the stove is right behind her)
      h.save(); h.globalCompositeOperation = 'lighter'; const em = 0.9 + 0.1 * Math.sin(t * 1.3) * Math.sin(t * 0.7);
      pool(h, NCAT.x - 20, NCAT.y - 10, 330, 90, '#ff9040', 0.14 * em); h.restore();
      tinted(h, '#262a5c', 0.2, (hh) => {
        hh.save(); hh.translate(NCAT.x, NCAT.y); hh.scale(NCS, NCS);
        CAT.shadow(hh, nightCatSt(t), 0); CAT.drawAt(hh, nightCatSt, t, { since: o.since ?? 285 });
        hh.restore();
      });
      h.save(); h.globalCompositeOperation = 'lighter'; pool(h, NCAT.x + 30, NCAT.y - 70, 190, 80, '#ffb070', 0.1 * em); h.restore();
    },
    after: (h) => { if (o.cat) zzz(h, t, NCAT.x - 60, NCAT.y - 130, 293.0, 1e9); },
  });
}
const camNightOpen = (t) => camPath(t, view(960, 540, 1.0), [[97.6, 100.6, view(1056, 690, 2.4)]]);
const camNightCat = (t) => camPath(t, view(1450, 690, 1.6), [
  [WORD.stove - 0.8, WORD.stove + 0.6, view(1430, 690, 1.45)],     // by the warm stove
  [WORD.curled - 0.4, 291.8, view(1440, 760, 2.0)],                // curled up, purring
  [294.0, 296.0, view(1440, 770, 2.2)],                            // "Warm milk ..."
  [302.2, 304.4, view(745, 230, 1.7)],                             // the moon peeked in through the window
  [305.8, 307.6, view(1220, 390, 1.9)],                            // the kettle had stopped its singing
  [308.4, 312.6, view(960, 540, 1.0)],                             // the whole farmhouse, quiet and still
]);
const camNightCat2 = (t) => camPath(t, view(1440, 760, 2.05), [[316.0, 319.8, view(1440, 770, 2.2)]]);   // "The cat is sleeping."

function drawEnd(g, t) {
  const last = S.line('n20'), END = S.TL.duration;
  const a = span(t, last.end + 1.5, last.end + 4.5) * (1 - span(t, Math.min(END - 12, last.end + 28), Math.min(END - 7, last.end + 34)));
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center';
  g.fillStyle = `rgba(250,238,210,${0.85 * a})`; g.font = 'italic 76px "Fell"'; g.fillText('Sweet dreams', END_XY[0], END_XY[1] - 30 * (1 - a));
  g.font = 'italic 34px "Fell"'; g.fillStyle = `rgba(250,238,210,${0.6 * a})`; g.fillText('the end', END_XY[0], END_XY[1] + 55 - 30 * (1 - a));
  g.restore();
}
const END_XY = [1380, 220];
// ================================================================ TITLE CARD
const TITLE_Y = 870;
const titleMouseSt = (t) => {
  const D = 7, u = clamp((t - 0.6) / 3.2);
  return { t, walk: D * walkDist(u), walkAmt: bump(t, 0.5, 0.9, 3.4, 3.9), headTurn: 0.45 * bump(t, 4.6, 5.1, 6.6, 7.2), happy: 0.5 * bump(t, 4.8, 5.2, 6.4, 6.9),
    wave: 0.8 * bump(t, 5.0, 5.4, 6.2, 6.7), smile: 0.75, eyeBig: 0.4 * bump(t, 3.9, 4.1, 4.6, 4.9) };
};
const titleCatSt = (t) => ({ t, sleep: 1, purr: 1, smile: 0.7 });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,214,160,0.16)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = INK;
  const a1 = span(t, 0.6, 2.4), a2 = span(t, 1.4, 3.2), a3 = span(t, 2.4, 4.0);
  g.globalAlpha = a1 * 0.9; g.font = '112px "Fell"'; g.fillText('Belling', 960, 330 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('the Cat', 960, 450 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 545);
  g.restore();
  // the sleepy cat curled up on the right, a little mouse tiptoeing in from the left to peek at her
  g.save(); g.globalAlpha = span(t, 0.2, 1.4);
  pool(g, 1330, TITLE_Y + 4, 230, 18, '#8a7058', 0.2);
  g.save(); g.translate(1330, TITLE_Y); g.scale(0.5, 0.5); CAT.drawAt(g, titleCatSt, t, { since: 0 }); g.restore();
  zzz(g, t, 1240, TITLE_Y - 150, 1.0, 1e9);
  const M = MICE.young, s = 0.62, x = 470 + 7 * M.STRIDE * s * walkDist(clamp((t - 0.6) / 3.2));
  g.save(); g.translate(x, TITLE_Y); g.scale(-s, s); M.shadow(g, titleMouseSt(t), 0); M.drawAt(g, titleMouseSt, t, { since: 0 }); g.restore();
  g.restore();
}
// ---------------------------------------------------------------- the edit: shots with cuts, dissolves and fades
// [start, draw, transition into it: seconds (watercolour dissolve), 0 (cut), or { fade: seconds } (plain cross-fade)]
let SHOTS;
let BUF_A, BUF_B, MASKC;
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
    const OUT = { elder: 'elder', young: 'young', mother: 'mother', baby: 'baby', plump: 'plump', shy: 'shy' };
    let sd = 61; for (const n in OUT) MICE[n] = makeMouseRig(2, sd++, OUT[n]);
    CAT = makeCatRig(1.2);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false); ABUF = canvas(W, H, false);
    homeLayers(); kitchenLayers();
    makeHomeCast(); makeKitchenCast(); makeKitchenCam(); council = makeCouncil(); sleepers = makeSleepers();
    // [start, draw, transition into it: seconds (watercolour dissolve), 0 (cut), or { fade: seconds }]
    SHOTS = [
      [0, drawTitle],
      [5.8, drawKitchenOpen, 1.8],                                              // n01 the farmhouse kitchen
      [19.3, drawHome1, 1.6],                                                   // n02, n03 the mice's home
      [47.9, drawKitchenCat, 1.1],                                              // n04, n05, t01 the cat; the chase
      [81.95, drawHomeBack, 0],                                                 // n06, y01 home again (a cut)
      [97.1, (g, t) => drawNightKitchen(g, t, camNightOpen(t), { doorGlow: 1 }), 1.5],   // n07 that night ...
      [CQ, drawCouncil, 1.6],                                                   // n07 .. n16 the meeting
      [270.2, (g, t) => drawSleep(g, t, camNests(t)), 1.3],                     // n16, y07 the nests
      [285.2, (g, t) => drawNightKitchen(g, t, camNightCat(t), { cat: true }), 1.8],  // n17, t02, n18 the cat by the stove
      [313.3, (g, t) => drawSleep(g, t, camNests2(t)), 1.4],                    // n19 "The mice are sleeping."
      [315.8, (g, t) => drawNightKitchen(g, t, camNightCat2(t), { cat: true, since: 315 }), 1.3],  // "The cat is sleeping."
      [319.3, (g, t) => drawSleep(g, t, camTail(t), 1), 2.6],                      // "close your eyes, too" ... the night tail:
      [352.0, (g, t) => drawNightKitchen(g, t, camTail2(t), { cat: true, since: 350 }), 3.5],   // slow dissolves between
      [384.0, (g, t) => drawSleep(g, t, camTail3(t), 1), 3.5],                     // the sleepers, the cat and the mice in turn
      [416.0, (g, t) => drawSleep(g, t, camTail4(t), 1), 3.5],
      [448.0, (g, t) => drawNightKitchen(g, t, camTail2(t), { cat: true, since: 446 }), 3.5],
      [478.0, (g, t) => drawSleep(g, t, camTail5(t), 1), 3.5],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
