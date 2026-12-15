// The Crow and the Pitcher: shots, camera, timing and acting (staged to the long voice timeline, 34 lines).
//
// One little crow (engine/characters/crow3.js), always drawn with drawAt (follow-through) from a pose FUNCTION of
// time, so every number eases and nothing pops. Each place has one continuous performance: the flight over the
// fields (fieldsCrow / portraitCrow), the dry places (D), and her whole day in the garden (G). The shots (wide,
// medium, close, the look down into the pitcher, the peek through the clay) are cameras on them, cut or dissolved;
// each shot starts the rig's follow-through afresh (`since`) so a cut never smears.
// The voice timeline gives the lines. The word onsets the action is locked to ("Dry.", "Plip!", "One, two...",
// "drank") were read off its loudness envelope (the pauses between words, 24 Hz) and are written in place below.
import { W, H, canvas, clamp, lerp, span, drawSprite, rgba, pool, noise1 } from '../../engine/watercolor.js';
import { INK, cam, sunlight, zzz, moon, makeStage, M, MY, LW, LH } from '../../engine/stage.js';
import { makeCrow3, hopX, STRIDE } from '../../engine/characters/crow3.js';
import { PITCHER, NEST, MOON, PEBBLES, FIELDS_PAN, CLOSEUP, CAN, view, fieldsParallax, drawFieldsParallax, fieldsGardenAt, gardenLayers,
  drawGarden, drawPitcher, drawPebble, drawPitcherCloseup, drawPitcherCutaway, drawNestFront, dustMotes,
  pitcherSprite, softStars, DRY, dryLayers, drawDry, drawHeron, heronBeakTip, drawSparrow, thoughtCloud, elmSprigs } from './scene.js';

let S, crow;
const TAU = Math.PI * 2;
const CS = 0.5;                       // the crow's size in the garden (page units per rig unit)
const CSD = 0.62;                     // ... and out at the dry places (a wider set)
const say = (id, t) => S.talking(id, t);

// ---------------------------------------------------------------- timing helpers
const s5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };       // smootherstep
const sm = (t, a, b) => s5((t - a) / (b - a));                                          // eased ramp a..b
const bump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));                        // up a..b, down c..d
const mixv = (a, b, k) => { const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); // zoom eased in log space
  return { z, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
// monotone cubic keyframes [[t, v], ...]: no overshoot, no stops at the in-between keys
function keys(u, ks) {
  const n = ks.length;
  if (u <= ks[0][0]) return ks[0][1];
  if (u >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 1; while (u > ks[i][0]) i++;
  const [u0, v0] = ks[i - 1], [u1, v1] = ks[i], h = u1 - u0, d = v1 - v0;
  const tan = (j) => { if (j <= 0 || j >= n - 1) return 0; const va = ks[j - 1][1], v = ks[j][1], vb = ks[j + 1][1]; if ((v - va) * (vb - v) <= 0) return 0; return (vb - va) / (ks[j + 1][0] - ks[j - 1][0]); };
  let m0 = tan(i - 1) * h, m1 = tan(i) * h; const lim = 3 * Math.abs(d); m0 = clamp(m0, -lim, lim); m1 = clamp(m1, -lim, lim);
  const s = (u - u0) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * m1;
}
// a little "no" shake of the head (headTurn swings out and back twice), starting at t0
const shake = (t, t0, a = 0.22) => a * (0.5 - 0.5 * Math.cos((t - t0) * TAU * 2.4)) * bump(t, t0 - 0.05, t0 + 0.1, t0 + 0.7, t0 + 0.85);
// distance profile of a walk: speeds up, cruises, slows down (C1-continuous), 0..1 -> 0..1
function walkDist(u) {
  const a = 0.3, v = 1 / (1 - a);
  if (u <= 0) return 0; if (u >= 1) return 1;
  if (u < a) return v * u * u / (2 * a);
  if (u > 1 - a) return 1 - v * (1 - u) * (1 - u) / (2 * a);
  return v * (a / 2 + (u - a));
}
// Turning round (crow3's `turn`: head leads, body and tail follow; in flight the wings keep beating). It runs 0 -> 1,
// holds at 1 a moment so the follow-through springs settle, then at `swap` we change to the mirrored transform with
// turn 0 and restart the follow-through there (the two pictures are identical).
const TURNS = [{ a: 118.65, b: 120.1, swap: 120.4, from: 1 }, { a: 273.4, b: 274.8, swap: 275.1, from: -1 }];
function turning(t) {
  for (const T of TURNS) if (t >= T.a - 0.5 && t < T.swap + 0.01) return { turn: t < T.swap ? sm(t, T.a, T.b) : 0, face: t < T.swap ? T.from : -T.from };
  return null;
}
const lastSwap = (t) => TURNS.reduce((a, T) => (t >= T.swap ? Math.max(a, T.swap) : a), -1e9);

// ---------------------------------------------------------------- flights
// A short flight from perch to perch: take-off (phase), the flight path, landing (phase). The feet stay planted
// until the launch and are planted again from the touchdown. o: { t0, toLen, from, to, touch, ldLen, rate, bulge,
// via: { x, y, t } (optional middle point, e.g. where she turns round), glide }
function flutter(t, o) {
  const launch = o.t0 + 0.42 * o.toLen, ldStart = o.touch - 0.55 * o.ldLen;
  let x, y;
  const seg = (a, b, ta, tb, bulge) => { const u = clamp((t - ta) / (tb - ta)), e = s5(u);
    return [lerp(a.x, b.x, e), lerp(a.y, b.y, e) - bulge * Math.pow(Math.sin(Math.PI * u), 1.2)]; };
  if (t <= launch) [x, y] = [o.from.x, o.from.y];
  else if (t >= o.touch) [x, y] = [o.to.x, o.to.y];
  else if (o.via && t < o.via.t) [x, y] = seg(o.from, o.via, launch, o.via.t, o.bulge || 0);
  else if (o.via) [x, y] = seg(o.via, o.to, o.via.t, o.touch, o.bulge2 || 0);
  else [x, y] = seg(o.from, o.to, launch, o.touch, o.bulge || 0);
  const st = { beat: Math.max(0, t - launch) * (o.rate || 3), glide: o.glide ? o.glide(t) : 0 };
  if (t >= o.t0 && t < o.t0 + o.toLen) st.takeoff = (t - o.t0) / o.toLen;
  if (t >= ldStart && t < o.touch + 0.45 * o.ldLen) { st.land = (t - ldStart) / o.ldLen; delete st.takeoff; }
  else if (t >= o.t0 + o.toLen && t < ldStart) st.fly = 1;
  const air = t > launch && t < o.touch;
  return { x, y, st, air, active: t >= o.t0 && t < o.touch + 0.45 * o.ldLen };
}
// gliding in to land (already flying, no take-off): from -> to, easing out, landing at `touch`
function glideIn(t, o) {
  const u = clamp((t - o.t0) / (o.touch - o.t0)), ldStart = o.touch - 0.55 * o.ldLen;
  const x = lerp(o.from.x, o.to.x, 1 - Math.pow(1 - u, 2)), y = lerp(o.from.y, o.to.y, 1 - Math.pow(1 - u, 2.3));
  const st = { beat: (t - o.t0) * (o.rate || 2.7), glide: o.glide ? o.glide(t) : 0 };
  if (t >= ldStart && t < o.touch + 0.45 * o.ldLen) st.land = (t - ldStart) / o.ldLen; else if (t < ldStart) st.fly = 1;
  return { x, y, st, air: t < o.touch };
}

// ================================================================ the garden: her whole afternoon
const RIM_L = { x: PITCHER.x - 25, y: PITCHER.rimY - 5 };  // standing on the back lip, left of the mouth (facing right)
const RIM_R = { x: PITCHER.x + 25, y: PITCHER.rimY - 5 };  // ... right of the mouth (facing left)
const MOUTH = { x: PITCHER.mouth.cx, y: PITCHER.mouth.cy, rx: PITCHER.mouth.rx, ry: PITCHER.mouth.ry }; // the opening inside the rim
const PUSH = { x: PITCHER.x + 78, y: PITCHER.y + 16 };     // braced against the pitcher's right side (and where she sits to think)
const pebScale = (p) => 13 / (2.6 * p.r);                  // carried pebbles are small, beak-sized ones
// The fourteen pebbles on the path are the fourteen that go in: each one leaves the path when it is used.
const PEB_A = PEBBLES[3], PEB_B = PEBBLES[7];              // the two she picks up on screen (n12, n14)
const PATH1 = { x: PUSH.x, y: PEB_A.y };                   // hopped down onto the path ...
const WALK = { t0: 181.15, t1: 181.85, from: PATH1, D: 1.5 * STRIDE * CS }; // ... then 3 steps (both feet down at the end)
const PICK1 = { x: PATH1.x - WALK.D, y: PATH1.y };
const PICK7 = { x: PEB_B.x + 50, y: PEB_B.y };
const PATHX = { x: 1262, y: 862 };                         // where she lands at the end of the to-and-fro (n14)
const PICK14 = { x: 1236, y: 858 };                        // ... and takes off with the last pebble (n15)
const WATCH = { x: 1296, y: 850 };                         // on the path, watching the sparrows drink (c11 .. n18)
const RIMPEB = { x: MOUTH.x - 13, y: MOUTH.y - MOUTH.ry + 1.5 };   // "Six!": the pebble she set down on the back lip
const NEST_ROOT = { x: NEST[0] + 4, y: NEST[1] + 8 };
// pebbles taken from the path while we are looking elsewhere (the montage), and when
const GONE = [[188, [0, 1, 2, 4, 5]], [213, [6, 8, 9, 10, 12, 13]], [222, [11]]];

// the hops and flights in the garden
const HOP1 = { t0: 70.5, len: 0.6, from: { x: RIM_L.x - 14, y: RIM_L.y }, to: { x: RIM_L.x - 7, y: RIM_L.y } };   // "hop,
const HOP2 = { t0: 71.0, len: 0.62, from: HOP1.to, to: RIM_L };                                                      //  hop!"
const HOPD = { t0: 180.2, len: 0.95, from: PUSH, to: PATH1 };
const FL = {
  down: { t0: 118.3, toLen: 0.9, from: RIM_L, via: { x: PITCHER.x + 160, y: PITCHER.rimY + 30, t: 119.38 }, to: PUSH, touch: 120.65, ldLen: 1.1, rate: 3.0, bulge: 30, bulge2: 0 },
  up1: { t0: 183.2, toLen: 0.9, from: PICK1, to: RIM_R, touch: 184.75, ldLen: 1.0, rate: 3.1, bulge: 22 },
  down7: { t0: 203.45, toLen: 0.85, from: RIM_R, to: PICK7, touch: 204.95, ldLen: 1.0, rate: 3.0, bulge: 18 },
  up7: { t0: 206.45, toLen: 0.85, from: PICK7, to: RIM_R, touch: 207.95, ldLen: 1.0, rate: 3.1, bulge: 22 },
  down7b: { t0: 208.9, toLen: 0.85, from: RIM_R, to: PATHX, touch: 210.3, ldLen: 1.0, rate: 3.0, bulge: 18 },
  up14: { t0: 227.35, toLen: 0.85, from: PICK14, to: RIM_R, touch: 228.85, ldLen: 1.0, rate: 3.1, bulge: 22 },
  down15: { t0: 253.6, toLen: 0.85, from: RIM_R, to: WATCH, touch: 255.0, ldLen: 1.0, rate: 3.0, bulge: 16 },
  home: { t0: 272.9, toLen: 1.0, from: WATCH, via: { x: WATCH.x - 70, y: PITCHER.rimY - 60, t: 274.3 }, to: NEST_ROOT, touch: 277.25, ldLen: 1.5, rate: 2.7, bulge: 20, bulge2: 60,
    glide: (t) => bump(t, 275.0, 275.5, 276.0, 276.5) * 0.8 },
};
const SWOOP = { t0: 65.1, touch: 70.3, ldLen: 1.2 };
// the moments she lets go of a pebble over the mouth, and when she picks one up
const REL1 = 185.75, REL7 = 208.45, REL14 = 230.05, NUDGE = 202.55;
const GRAB1 = 182.35, GRAB7 = 205.75;

// local rig coordinates of a page point, for a crow at root r facing `face`
const toLocal = (r, face, px, py) => ({ x: (px - r.x) / (-face * CS), y: (py - r.y) / CS });

function G(t) {
  const st = { t };
  let x, y, face = 1, s = CS, ground = null, air = false;
  const fl = (o) => { const f = flutter(t, o); x = f.x; y = f.y; Object.assign(st, f.st); air = f.air; return f; };
  // ---- where she is (root), which way she faces
  if (t < HOP1.t0) { // n05: swooping down past the flowers onto the rim
    x = keys(t, [[SWOOP.t0, -220], [67.4, 520], [69.1, 960], [SWOOP.touch, HOP1.from.x]]);
    y = keys(t, [[SWOOP.t0, 110], [67.4, 600], [69.1, 616], [SWOOP.touch, HOP1.from.y]]);
    const ldStart = SWOOP.touch - 0.55 * SWOOP.ldLen;
    st.beat = (t - SWOOP.t0) * 2.8; st.glide = 0.8 * bump(t, 65.6, 66.1, 68.0, 68.6); st.pitch = -0.35 * (1 - sm(t, 66.0, 67.4));
    if (t >= ldStart) st.land = (t - ldStart) / SWOOP.ldLen; else st.fly = 1;
    air = t < SWOOP.touch;
  } else if (t < HOP2.t0 + HOP2.len) { // "hop, hop": two little hops along the rim
    const H1 = t < HOP2.t0 ? HOP1 : HOP2, u = clamp((t - H1.t0) / H1.len);
    x = lerp(H1.from.x, H1.to.x, hopX(u)); y = H1.from.y;
    if (u > 0 && u < 1) { st.hop = u; st.hopHeight = 16; }
  } else if (t < FL.down.t0) { x = RIM_L.x; y = RIM_L.y; }
  else if (t < HOPD.t0) { fl(FL.down); face = t < TURNS[0].swap ? 1 : -1; if (t > FL.down.touch - 0.2) ground = PUSH.y; }
  else if (t < FL.up1.t0) { // n12: down onto the path, three steps to the pebble, the peck
    const u = clamp((t - HOPD.t0) / HOPD.len), k = hopX(u);
    x = lerp(HOPD.from.x, HOPD.to.x, k); y = lerp(HOPD.from.y, HOPD.to.y, k); face = -1; ground = y;
    if (u > 0 && u < 1) { st.hop = u; st.hopHeight = 36; }
    if (t > WALK.t0) { // the walk phase is the distance covered, so the feet never slide
      const d = WALK.D * walkDist(clamp((t - WALK.t0) / (WALK.t1 - WALK.t0)));
      x = WALK.from.x - d; st.walk = d / CS / STRIDE; st.walkAmt = bump(t, WALK.t0 - 0.1, WALK.t0 + 0.25, WALK.t1 - 0.25, WALK.t1 + 0.1);
    }
  } else if (t < FL.down7.t0) { fl(FL.up1); face = -1; if (t < FL.up1.t0 + 0.42 * FL.up1.toLen) ground = PICK1.y; }
  else if (t < FL.up7.t0) { fl(FL.down7); face = -1; if (t > FL.down7.touch - 0.2) ground = PICK7.y; }
  else if (t < FL.down7b.t0) { fl(FL.up7); face = -1; if (t < FL.up7.t0 + 0.42 * FL.up7.toLen) ground = PICK7.y; }
  else if (t < 211.6) { fl(FL.down7b); face = -1; if (t > FL.down7b.touch - 0.2) ground = PATHX.y; }
  else if (t < 222) { x = RIM_R.x; y = RIM_R.y; face = -1; }                 // (up on the rim during the peek through the clay)
  else if (t < FL.down15.t0) { fl(FL.up14); face = -1; if (t < FL.up14.t0 + 0.42 * FL.up14.toLen) ground = PICK14.y; }
  else if (t < FL.home.t0) { fl(FL.down15); face = -1; if (t > FL.down15.touch - 0.2) ground = WATCH.y; }
  else if (t < FL.home.touch + 1) {
    fl(FL.home); face = t < TURNS[1].swap ? -1 : 1; s = lerp(CS, 0.36, sm(t, 273.6, 276.9));
    if (t < FL.home.t0 + 0.42 * FL.home.toLen) ground = WATCH.y;
  } else { x = NEST_ROOT.x; y = NEST_ROOT.y; face = 1; s = 0.36; }
  const tu = turning(t); if (tu) { face = tu.face; st.turn = tu.turn; }
  const r = { x, y };

  // ---- how she feels and what she does (every weight eases)
  const flying = st.fly || (st.takeoff > 0.35) || (st.land > 0 && st.land < 0.6) ? 1 : 0;
  // thirsty and tired, until the idea; sleepy at the end
  let weary = 0.3 * (1 - sm(t, 171.0, 172.0)) + 0.5 * bump(t, 91.0, 91.6, 93.4, 94.2) + 0.6 * bump(t, 104.3, 105.0, 107.6, 108.4)
    + 0.6 * bump(t, 128.8, 129.5, 131.0, 131.4) + 0.7 * bump(t, 131.6, 132.0, 133.6, 134.2) + 0.45 * bump(t, 278.4, 279.2, 290, 291);
  st.weary = weary * (1 - flying);
  st.eyeBig = 0.9 * bump(t, 88.0, 88.2, 88.8, 89.3) + 0.3 * bump(t, 110.6, 110.9, 111.7, 112.1) + 0.4 * bump(t, 125.6, 125.9, 127.0, 127.5)
    + 0.5 * bump(t, 158.5, 158.8, 160.0, 160.6) + 0.4 * bump(t, 199.8, 200.1, 200.9, 201.2) + 0.7 * bump(t, 217.6, 217.8, 218.4, 218.9);
  st.headTilt = 0.22 * bump(t, 142.7, 143.5, 152.5, 153.5) - 0.18 * bump(t, 150.1, 150.3, 150.5, 150.8) - 0.25 * bump(t, 110.6, 110.9, 111.7, 112.1)
    + 0.25 * bump(t, 178.1, 178.5, 179.2, 179.7) + 0.2 * bump(t, 199.8, 200.1, 200.9, 201.2) + 0.3 * bump(t, 246.6, 246.9, 247.6, 248.0)
    + 0.2 * bump(t, 249.1, 249.5, 251.4, 252.0) - 0.15 * bump(t, 281.2, 281.7, 283.3, 283.9) + 0.1 * bump(t, 71.6, 72.0, 73.2, 73.8)
    + 0.1 * bump(t, 135.6, 136.0, 137.2, 137.8);
  st.lookUp = -0.7 * bump(t, 110.6, 110.9, 111.7, 112.1) + 0.5 * bump(t, 112.4, 112.9, 114.3, 114.8) + 0.4 * bump(t, 125.6, 125.9, 127.0, 127.5)
    - 0.6 * bump(t, 135.6, 136.0, 137.2, 137.8) - 0.8 * bump(t, 157.4, 157.9, 168.6, 169.2) - 0.6 * bump(t, 177.0, 177.3, 177.7, 178.0)
    + 0.7 * bump(t, 178.1, 178.5, 179.2, 179.7) + 0.6 * bump(t, 199.8, 200.1, 200.9, 201.2) + 0.5 * bump(t, 246.6, 246.9, 247.6, 248.0)
    + 0.45 * bump(t, 255.6, 256.4, 266.5, 267.5) + 0.6 * bump(t, 269.5, 270.2, 272.0, 272.6) - 0.7 * bump(t, 281.2, 281.7, 283.3, 283.9)
    + 0.15 * Math.sin(t * 1.4) * bump(t, 157.4, 158, 168, 168.6);   // her eye going from pebble to pebble
  st.headTurn = shake(t, 107.6) + shake(t, 109.2, 0.26) + 0.55 * bump(t, 252.45, 252.9, 253.25, 253.6) + 0.2 * bump(t, 72.0, 72.5, 72.9, 73.4);
  // n06: peering into the pitcher (and down at the pebbles, and counting in c08)
  let peer = bump(t, 74.6, 75.2, 87.9, 88.3) + 0.8 * bump(t, 91.0, 91.6, 93.0, 93.6) + 0.7 * bump(t, 104.4, 105.0, 106.6, 107.1)
    + 0.6 * bump(t, 157.4, 158.0, 168.6, 169.2) + 0.3 * bump(t, 177.0, 177.3, 177.7, 178.0) + bump(t, 216.8, 217.3, 219.3, 219.6);
  for (const n of [196.2, 197.07, 197.95, 198.66, 199.41]) peer += 0.5 * bump(t, n - 0.15, n, n + 0.12, n + 0.35); // "One, two, three, four, five!"
  st.peer = clamp(peer);
  // n07: the beak in as far as it will go; on tiptoe
  st.reach = bump(t, 94.4, 95.4, 97.0, 97.7) + bump(t, 98.2, 98.9, 103.3, 104.0);
  st.crouch = -0.5 * bump(t, 99.9, 100.5, 103.0, 103.6) + 0.85 * bump(t, 139.0, 140.4, 170.9, 171.5);   // tiptoes; sitting down to think
  st.strain = 0.8 * bump(t, 95.6, 96.0, 96.8, 97.3) + 0.9 * bump(t, 100.0, 100.4, 102.9, 103.4)
    + 0.85 * (bump(t, 121.6, 121.9, 122.7, 123.1) + bump(t, 123.3, 123.6, 124.7, 125.1));
  // c04: "Oh, bother!" - a huff and a stamp
  st.fluff = 0.5 * bump(t, 109.0, 109.2, 109.8, 110.2) + 0.25 * bump(t, 139.5, 140.5, 170.5, 171.2) + 0.3 * bump(t, 241.6, 242.2, 245.6, 246.4)
    + 0.5 * bump(t, 249.1, 249.5, 251.4, 252.0);
  st.squash = 0.25 * bump(t, 109.05, 109.15, 109.35, 109.6) + 0.3 * bump(t, 131.55, 131.65, 131.9, 132.3);
  // n08: her shoulder against the pitcher, then her wings
  st.pushChest = bump(t, 121.3, 121.7, 122.8, 123.2);
  st.push = bump(t, 123.0, 123.4, 124.9, 125.3);
  st.flap = bump(t, 123.1, 123.4, 124.8, 125.2);
  st.wingLift = 0.4 * bump(t, 201.2, 201.4, 201.7, 201.95);
  // thinking (c05, n09, c06, n10)
  st.think = 0.7 * bump(t, 112.4, 112.9, 114.3, 114.8) + 0.4 * bump(t, 134.3, 134.9, 135.5, 136.0) + 0.8 * bump(t, 144.4, 145.2, 157.0, 157.6);
  // the idea! (n11 "...she had an idea!") and "I know! I know!"
  for (const [a, l] of [[171.35, 1.35], [173.25, 1.15], [174.85, 1.15]]) { const iu = (t - a) / l; if (iu > 0 && iu < 1) st.idea = iu; }
  st.happy = 0.4 * bump(t, 71.5, 72.0, 73.3, 73.9) + 0.8 * bump(t, 88.5, 89.0, 90.3, 90.9) + 0.8 * bump(t, 115.4, 115.8, 116.9, 117.4)
    + 0.8 * bump(t, 173.1, 173.4, 175.8, 176.4) + 0.5 * bump(t, 178.1, 178.5, 179.3, 179.8) + 0.5 * bump(t, 182.4, 182.7, 183.0, 183.3)
    + 0.3 * bump(t, 195.3, 195.6, 199.6, 199.9) + 0.9 * bump(t, 201.1, 201.35, 201.9, 202.2) + 0.3 * bump(t, 203.5, 204, 210.5, 211)
    + 0.9 * bump(t, 217.6, 217.9, 218.8, 219.2) + 0.9 * bump(t, 241.6, 242.2, 245.6, 246.4) + 0.8 * bump(t, 246.6, 246.9, 248.9, 249.4)
    + 0.6 * bump(t, 249.1, 249.5, 251.4, 252.0) + 0.6 * bump(t, 255.2, 255.6, 271.5, 272.5) + 0.7 * bump(t, 280.2, 280.4, 281.0, 281.3);
  // the pecks (n12, n14) and the pebbles let go over the mouth
  st.peck = bump(t, 181.85, 182.25, 182.5, 182.9) + bump(t, 205.25, 205.6, 205.85, 206.25);
  st.aim = bump(t, 184.95, 185.35, 185.85, 186.2) + bump(t, 202.2, 202.45, 202.7, 203.0) + bump(t, 208.1, 208.35, 208.6, 208.9)
    + bump(t, 229.4, 229.8, 230.15, 230.5);
  st.aimTilt = 1.3;
  // n16: drinking - a dip on each "drank"
  st.drink = bump(t, 235.75, 236.4, 241.0, 241.7);
  st.drinkPhase = keys(t, [[235.6, -0.3], [236.6, 0], [237.05, 0.5], [237.5, 1], [238.05, 1.5], [238.7, 2], [239.3, 2.5], [240.0, 3], [240.7, 3.5], [241.8, 3.5]]);
  // asleep in the nest (n19)
  st.sleep = sm(t, 285.2, 288.2);
  if (t > FL.home.touch + 0.7) st.legs = false;
  if (t > 287) st.fluff = 0.12 * (0.5 + 0.5 * Math.sin(t * 0.9)) * sm(t, 287, 289); // the breeze in her feathers
  // where the beak goes (aim / peck / reach / drink share one target; switched only while unused)
  let tg;
  if (t < 118) tg = toLocal(r, 1, PITCHER.x + 4, PITCHER.rimY + 26);                      // deep in the neck (n07)
  else if (t < 183) tg = toLocal(r, -1, PEB_A.x, PEB_A.y - 0.62 * PEB_A.r * pebScale(PEB_A)); // the pebble
  else if (t < 195) tg = toLocal(RIM_R, -1, PITCHER.x - 8, PITCHER.rimY + 2);             // over the mouth
  else if (t < 203.2) tg = toLocal(RIM_R, -1, RIMPEB.x, RIMPEB.y - 4);                      // the pebble on the lip
  else if (t < 206.3) tg = toLocal(PICK7, -1, PEB_B.x, PEB_B.y - 0.62 * PEB_B.r * pebScale(PEB_B));
  else if (t < 235) tg = toLocal(RIM_R, -1, PITCHER.x - 8, PITCHER.rimY + 2);
  else tg = toLocal(RIM_R, -1, PITCHER.x - 12, PITCHER.rimY + 4);                         // the water at the brim
  st.aimX = tg.x; st.aimY = tg.y;
  // talking
  const talk = Math.max(say('c03', t), say('c04', t), say('c05', t), say('c06', t), say('c07', t), say('c08', t), say('c09', t),
    say('c10', t), say('c11', t), say('c12', t));
  st.beak = Math.max(talk * 0.85, 0.7 * bump(t, GRAB1 - 0.35, GRAB1 - 0.25, GRAB1 - 0.08, GRAB1), 0.65 * bump(t, REL1 - 0.03, REL1 + 0.06, REL1 + 0.3, REL1 + 0.5),
    0.7 * bump(t, GRAB7 - 0.35, GRAB7 - 0.25, GRAB7 - 0.08, GRAB7), 0.65 * bump(t, REL7 - 0.03, REL7 + 0.06, REL7 + 0.3, REL7 + 0.5),
    0.65 * bump(t, REL14 - 0.03, REL14 + 0.06, REL14 + 0.3, REL14 + 0.5), 0.8 * bump(t, 278.6, 279.0, 279.6, 280.0));   // ...and a yawn
  // carrying a pebble?
  let held = null;
  if (t >= GRAB1 && t < REL1) held = PEB_A;
  else if (t >= GRAB7 && t < REL7) held = PEB_B;
  else if (t >= 222 && t < REL14) held = PEBBLES[11];
  return { x: r.x, y: r.y, s, face, st, ground, air, held };
}
const poseG = (t) => G(t).st;

// pebbles still lying on the path
function pathPebbles(t) {
  const gone = new Set(); for (const [tt, ids] of GONE) if (t >= tt) ids.forEach((i) => gone.add(i));
  return PEBBLES.filter((p, i) => i !== 3 && i !== 7 && !gone.has(i));      // 3 and 7 are drawn by us (beak-sized)
}
// the water in the pitcher, 0 (a little at the bottom) .. 1 (at the brim), and the fourteen pebbles that raise it
const DROPS = [186.6, 189.34, 191.25, 192.25, 193.25, NUDGE + 0.4, REL7 + 0.4, 212.0, 213.6, 215.2, 225.3, 225.9, 226.5, REL14 + 0.55];
const INC = [0.05, 0.05, 0.05, 0.05, 0.05, 0.06, 0.07, 0.08, 0.08, 0.08, 0.07, 0.07, 0.07, 0.17];
const level = (t) => DROPS.reduce((a, d, i) => a + INC[i] * (i === 13 ? sm(t, d + 0.1, d + 3.0) : sm(t, d + 0.05, d + 0.8)), 0);
const landed = (t) => DROPS.filter((d) => t >= d).length;
const lastDrop = (t) => { let l = -1; for (const d of DROPS) if (t >= d) l = d; return l; };
const sinking = (t) => DROPS.reduce((a, d) => a + clamp((t - (d - 0.32)) / 0.72), 0);   // stones in, the newest still sinking

function drawCrowAt(g, r, poseFn, t, since, filter) {
  g.save(); g.translate(r.x, r.y); g.scale(-r.face * r.s, r.s);
  if (r.ground != null) crow.shadow(g, r.st, (r.ground - r.y) / r.s);
  if (filter) g.filter = filter; // evening light on her feathers
  crow.drawAt(g, poseFn, t, { since });
  g.restore();
}

// ---------------------------------------------------------------- the sparrows (c11, n17)
// three house sparrows: on the watering can from 236 (unseen), down to the rim to drink, away before sunset
const CANTOP = CAN.y - 47;
const SPOTS = { can: [{ x: CAN.x - 26, y: CANTOP }, { x: CAN.x + 12, y: CANTOP }, { x: CAN.x + 36, y: CANTOP + 2 }],
  rimL: { x: PITCHER.x - 27, y: PITCHER.rimY - 3 }, rimR: { x: PITCHER.x + 27, y: PITCHER.rimY - 3 } };
const SPARROW = [
  { legs: [[255.2, 'can', 0], [256.3, 'rimL', 1], [265.6, 'away', 1]], seed: 0 },
  { legs: [[255.5, 'can', 1], [256.6, 'rimR', -1], [261.0, 'can', -1], [265.9, 'away', 1]], seed: 1 },
  { legs: [[261.3, 'can', 2], [262.5, 'rimR', -1], [266.2, 'away', 1]], seed: 2 },
];
const sparrowAt = (name, i) => (name === 'can' ? SPOTS.can[i] : name === 'away' ? { x: 2150, y: 380 } : SPOTS[name]);
function sparrowState(k, t) {
  const B = SPARROW[k]; if (t < 236 || t > 268) return null;
  let at = sparrowAt('can', k), face = -1, from = null, fl = null;
  for (let i = 0; i < B.legs.length; i++) {
    const [tA, name, f] = B.legs[i], to = sparrowAt(name, k), dur = name === 'away' ? 2.4 : 1.1;
    if (t < tA) break;
    if (t < tA + dur) { from = at; fl = { tA, dur, to }; face = to.x > at.x ? 1 : -1; break; }
    at = to; face = name === 'rimL' ? 1 : name === 'rimR' ? -1 : f;
  }
  const st = { t, seed: B.seed + 1 };
  let x = at.x, y = at.y;
  if (fl) { const u = clamp((t - fl.tA) / fl.dur), e = s5(u); x = lerp(from.x, fl.to.x, e); y = lerp(from.y, fl.to.y, e) - 60 * Math.sin(Math.PI * u); st.fly = clamp(Math.min(u, 1 - u) * 8); st.beat = t * 9; }
  else {
    // on the rim: sipping, head up to swallow; on the can: looking about, a chirp now and then
    const onRim = at === SPOTS.rimL || at === SPOTS.rimR;
    if (onRim) { const ph = (t * 0.55 + k * 0.37) % 1; st.dip = s5(clamp(ph < 0.5 ? ph * 3 : (1 - ph) * 3)); st.sip = st.dip > 0.8 ? 0.5 : 0; }
    else { st.look = 0.4 * Math.sin(t * 0.9 + k * 2); st.sip = Math.max(0, Math.sin(t * 3.3 + k * 1.7)) ** 30; y -= (Math.abs(Math.sin(t * 1.3 + k)) ** 40) * 6; }
  }
  return { x, y, face, st, onRim: !fl && (at === SPOTS.rimL || at === SPOTS.rimR) };
}
function drawSparrows(g, t, which) {
  let onRim = false;
  for (let k = 0; k < SPARROW.length; k++) {
    const s = sparrowState(k, t); if (!s) continue;
    const grp = s.st.fly ? 'fly' : s.onRim ? 'rim' : 'can';
    if (grp !== which) continue;
    onRim = onRim || s.onRim;
    g.save(); g.translate(s.x, s.y); g.scale(-s.face * 1.0, 1.0);
    if (!s.st.fly) { g.fillStyle = 'rgba(90,70,100,0.18)'; g.beginPath(); g.ellipse(4, 0, 16, 3, 0, 0, TAU); g.fill(); }
    drawSparrow(g, s.st); g.restore();
  }
  return onRim;
}

// ---------------------------------------------------------------- the garden with her in it
// mood, camera, the shot's start (for follow-through); o: glow, behind, actors, after, crowAfter, sway
function garden(g, t, c, mood, since, o = {}) {
  S.paperBg(g);
  const r = G(t), lv = level(t), hot = mood === 'hot';
  // she pushes from the right: it rocks a hair to the left and back, wobbles, and sits back down
  const tilt = keys(t, [[121.6, 0], [122.0, -0.02], [122.5, -0.01], [123.0, -0.006], [123.6, -0.03], [124.1, -0.042], [124.7, -0.025], [125.4, -0.04],
    [125.9, -0.005], [126.3, 0.008], [126.8, -0.006], [127.3, 0.004], [127.9, 0]]);
  drawGarden(g, t, c, mood, {
    pebbles: pathPebbles(t), pitcher: { tilt }, sky: mood !== 'night', starsK: 0, glow: o.glow, sway: o.sway || 0,
    behind: o.behind,
    actors: (h) => {
      if (lv > 0.85) drawMouthWater(h, t, sm(lv, 0.85, 0.97), mood);
      if (t > 127.8 && t < 129.2) settleDust(h, t - 127.8);
      if (t < GRAB1) drawPebble(h, PEB_A, { scale: pebScale(PEB_A), mood });
      if (t < GRAB7) drawPebble(h, PEB_B, { scale: pebScale(PEB_B), mood });
      if (t > 195 && t < NUDGE + 0.5) rimPebble(h, t);
      if (t > 162 && t < 169) pebbleGlints(h, t);
      if (hot) drawSparrows(h, t, 'can');
      if (!o.crowAfter) actor(h);
      if (hot && drawSparrows(h, t, 'rim')) { drawPitcher(h, mood, { lipOnly: true }); if (lv > 0.85) drawMouthWater(h, t, sm(lv, 0.85, 0.97), mood, true); }
      if (hot) drawSparrows(h, t, 'fly');
      if (o.actors) o.actors(h);
    },
    after: (h) => { if (o.crowAfter) actor(h); if (o.after) o.after(h); },
  });
  function actor(h) {
    if (t < SWOOP.t0) return;                                     // (she is still up over the fields)
    const sn = Math.max(since, lastSwap(t));
    if (mood === 'night') { h.save(); h.globalCompositeOperation = 'lighter'; pool(h, r.x - 4, r.y - 26, 70, 44, '#b8c4f0', 0.22); h.restore(); }   // moonlight on her
    drawCrowAt(h, r, poseG, t, sn, mood === 'night' ? 'brightness(0.95) saturate(0.85)' : mood === 'sunset' ? 'sepia(0.12) brightness(0.92)' : null);
    if (t > FL.home.touch - 0.8) drawNestFront(h, mood);
    // a pebble in her beak, exactly at the grip; and the one she lets go, falling into the mouth
    if (r.held) {
      const q = crow.beakTipAt(poseG, t, { since: sn, x: r.x, y: r.y, scale: r.s, face: -r.face });
      drawPebble(h, r.held, { x: q.gripX, y: q.gripY + r.held.r * 0.62 * pebScale(r.held), scale: pebScale(r.held), rot: 0.2 * Math.sin(t * 2), shadow: false, mood });
    }
    for (const [rel, p] of [[REL1, PEB_A], [REL7, PEB_B], [REL14, PEBBLES[11]]]) {
      const dt = t - rel; if (dt <= 0 || dt > 0.5) continue;
      const rr = G(rel), q = crow.beakTipAt(poseG, rel, { since: sn, x: rr.x, y: rr.y, scale: rr.s, face: -rr.face });
      drawPebble(h, p, { x: q.gripX, y: q.gripY + 2200 * 0.5 * dt * dt + p.r * 0.62 * pebScale(p), scale: pebScale(p), shadow: false, mood });
    }
    // the pitcher's front lip in front of anything that dips into its mouth
    if (r.y < PITCHER.rimY + 60) {
      drawPitcher(h, mood, { lipOnly: true });
      if (lv > 0.85) drawMouthWater(h, t, sm(lv, 0.85, 0.97), mood, true);
      for (const d of [NUDGE + 0.4, REL7 + 0.4]) if (t > d - 0.05 && t < d + 0.7) plipDrops(h, t - d + 0.05);
    }
  }
}
// n10 "Round ones, flat ones, speckled ones, all warm from the sun": each catches the light as it is named
function pebbleGlints(h, t) {
  const warm = bump(t, 166.3, 166.9, 168.3, 168.9);
  h.save(); h.globalCompositeOperation = 'lighter'; pool(h, PITCHER.x + 40, 856, 260, 40, '#ffd890', 0.18 * warm); h.restore();
  for (const [i, a, b] of [[4, 162.45, 163.6], [9, 163.65, 164.8], [12, 164.85, 166.1]]) {
    const p = PEBBLES[i], k = Math.max(bump(t, a, a + 0.25, b - 0.2, b + 0.2), 0.6 * warm);
    if (k > 0.01) sparkle(h, p.x - p.r * 0.3, p.y - p.r * 1.05, 13 * k, k);
  }
}
// "Six!": the pebble she set on the back of the lip, nudged in
function rimPebble(h, t) {
  const p = PEBBLES[0], sc = pebScale(p), u = clamp((t - NUDGE) / 0.4);
  h.save(); h.beginPath(); h.rect(MOUTH.x - 80, MOUTH.y - 60, 160, 60 + MOUTH.ry * 0.2); h.clip();   // hidden once it is down the neck
  drawPebble(h, p, { x: lerp(RIMPEB.x, MOUTH.x - 4, s5(Math.min(1, u * 2.5))), y: RIMPEB.y + 70 * u * u, scale: sc, rot: u * 2, shadow: u === 0 });
  h.restore();
}
// a little plip of droplets jumping out of the mouth when a pebble goes in (water still deep: just a few)
function plipDrops(h, dt) {
  h.save();
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.35, v = 46 + (k % 3) * 12, x = MOUTH.x + Math.cos(a) * v * dt * 0.6, y = MOUTH.y - 2 + Math.sin(a) * v * dt + 160 * dt * dt;
    if (y > MOUTH.y + 1) continue; h.fillStyle = `rgba(236,248,252,${0.9 * (1 - dt / 0.7)})`; h.beginPath(); h.arc(x, y, 1.6 + (k % 2), 0, TAU); h.fill(); }
  h.restore();
}
// the pitcher sits back down: a puff of dust round its foot
function settleDust(h, dt) {
  const k = clamp(dt / 1.4);
  for (let i = 0; i < 7; i++) { const sd = i < 3.5 ? -1 : 1, x = PITCHER.x + sd * (40 + 40 * k * (0.6 + (i % 3) * 0.3)), y = PITCHER.y - 4 - 14 * k * (0.5 + (i % 2) * 0.5);
    pool(h, x, y, 10 + 18 * k, 6 + 8 * k, '#d8c4a0', 0.35 * (1 - k)); }
}
// cool water right up at the brim, seen in the pitcher's mouth (and its near half again over a dipping beak). At
// night it is a little silver pool with the moon in it.
function drawMouthWater(g, t, k, mood, front = false) {
  const { x, y, rx, ry } = MOUTH, night = mood === 'night';
  g.save(); g.globalAlpha = k;
  g.beginPath(); g.ellipse(x, y + 1, rx * 0.93, ry * 0.8, 0, 0, front ? Math.PI : TAU); g.clip();
  const wg = g.createLinearGradient(0, y - ry, 0, y + ry);
  if (night) { wg.addColorStop(0, '#dfe6f4'); wg.addColorStop(0.5, '#8a9ac0'); wg.addColorStop(1, '#3a4a70'); }
  else { wg.addColorStop(0, mood === 'sunset' ? '#e8b8a0' : '#cfe4e4'); wg.addColorStop(0.5, mood === 'sunset' ? '#9a8090' : '#6e9ea6'); wg.addColorStop(1, '#3e6670'); }
  g.fillStyle = wg; g.fillRect(x - rx, y - ry, rx * 2, ry * 2 + 2);
  if (night) { // the moon in the pitcher
    const mk = sm(t, 296.6, 299.5), tw = 1 + 0.04 * Math.sin(t * 1.7);
    g.globalCompositeOperation = 'lighter'; pool(g, x + 6, y, 16 * tw, 4.5, '#fff6dc', 0.9 * mk); pool(g, x + 6, y, 30, 7, '#e0e8ff', 0.4 * mk);
    g.globalCompositeOperation = 'source-over';
  }
  // rings where her beak (or a sparrow's) touches the water
  const s = G(t).st, d = s.drink * clamp(1 - Math.abs(((s.drinkPhase % 1) + 1) % 1 - 0) * 3);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.8;
  for (let i = 0; i < 2; i++) { const p = (t * 0.6 + i / 2) % 1; g.globalAlpha = k * (0.25 + d) * (1 - p) * 0.8; g.beginPath(); g.ellipse(x - 12, y + 1, 3 + p * 16, 1 + p * 4, 0, 0, TAU); g.stroke(); }
  g.globalAlpha = k * 0.8; g.fillStyle = 'rgba(255,252,236,0.85)'; g.beginPath(); g.ellipse(x + 8, y - 1.5, 6, 1.2, 0, 0, TAU); g.fill();
  g.restore();
}

// ---------------------------------------------------------------- cameras
const RIMV = (dz = 1, dx = 0, dy = 0) => view(PITCHER.x + 10 + dx, PITCHER.rimY + 10 + dy, 2.6 * dz);   // close on the rim
const MIDV = (dz = 1, dx = 0) => view(PITCHER.x + 45 + dx, PITCHER.rimY + 135, 1.95 * dz);            // the rim and the path
function camGarden(t) {
  let c = view(PITCHER.x - 140, PITCHER.rimY + 30, 1.45);                                           // n04: the pitcher by the wall
  c = mixv(c, view(PITCHER.x - 60, PITCHER.rimY + 70, 1.7), sm(t, 55.0, 59.4));
  if (t >= 65) {                                                                                     // n05: she swoops in
    c = view(900, 540, 1.12);
    c = mixv(c, view(PITCHER.x - 20, PITCHER.rimY + 40, 1.7), sm(t, 69.0, 71.4));
    c = mixv(c, view(PITCHER.x, PITCHER.rimY + 20, 2.4), sm(t, 71.6, 74.6));                          // ...right on the rim
    c = mixv(c, view(PITCHER.x + 10, PITCHER.rimY + 6, 2.65), sm(t, 94.0, 101.0));                  // n07: in on the reach
    c = mixv(c, view(PITCHER.x + 70, PITCHER.rimY + 10, 2.3), sm(t, 111.8, 113.0));                 // c04: room for her thought
    c = mixv(c, view(PITCHER.x + 45, PITCHER.rimY + 125, 2.05), sm(t, 118.0, 120.8));               // n08: down with her
    c = mixv(c, view(PITCHER.x + 60, PITCHER.rimY + 135, 2.3), sm(t, 138.5, 145.0));                // n09: sitting, thinking
    c = mixv(c, view(PITCHER.x + 30, PITCHER.rimY + 230, 3.0), sm(t, 157.4, 161.0));                // n10: her eyes fall on the pebbles
    c = mixv(c, view(PITCHER.x + 60, PITCHER.rimY + 120, 2.25), sm(t, 168.6, 171.0));               // n11: the idea
    c = mixv(c, MIDV(1, 0), sm(t, 179.2, 181.0));                                                    // n12
    c = mixv(c, RIMV(0.95), sm(t, 183.4, 185.2));
  }
  if (t >= 195) { c = RIMV(1); c = mixv(c, RIMV(1.05, -4, -4), sm(t, 195, 202)); }                  // c08: counting on the rim
  if (t >= 203.2) c = mixv(c, MIDV(0.97, 15), sm(t, 203.2, 204.6));                                // n14: to and fro
  if (t >= 216) { c = RIMV(1); c = mixv(c, RIMV(1.06), sm(t, 217, 219.3)); }                       // c09
  if (t >= 227) { c = MIDV(1.02); c = mixv(c, RIMV(0.95), sm(t, 227.8, 229.4)); }                   // n15: one more
  if (t >= 235) {                                                                                     // n16: she drinks
    c = view(PITCHER.x + 10, PITCHER.rimY - 20, 3.0);
    c = mixv(c, view(PITCHER.x + 10, PITCHER.rimY - 16, 3.25), sm(t, 236, 246));
    c = mixv(c, view(PITCHER.x + 110, PITCHER.rimY + 110, 1.95), sm(t, 252.6, 255.4));             // c11: room for the sparrows
    c = mixv(c, view(PITCHER.x - 40, PITCHER.rimY + 90, 1.45), sm(t, 258.5, 267.0));                 // n17: pull back a little, the light warming
  }
  return c;
}
function camEvening(t) {
  let c = view(960, 540, 1.0);
  c = mixv(c, view(1440, 440, 1.5), sm(t, 273.2, 277.4));
  c = mixv(c, view(NEST[0] - 10, NEST[1] + 15, 2.6), sm(t, 277.6, 281.4));
  c = mixv(c, view(NEST[0] - 30, NEST[1] + 40, 2.0), sm(t, 287.4, 292.8));    // n19: the branches rocking
  return c;
}

// ---------------------------------------------------------------- the title
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,214,160,0.16)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = INK;
  const a1 = span(t, 0.6, 2.4), a2 = span(t, 1.4, 3.2), a3 = span(t, 2.4, 4.0);
  g.globalAlpha = a1 * 0.9; g.font = '110px "Fell"'; g.fillText('The Crow', 960, 330 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Pitcher', 960, 460 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 550);
  g.restore();
  const GY = 840, PX = 1095, PS = 0.72;
  g.save(); g.globalAlpha = span(t, 0.2, 1.4);
  pool(g, PX + 30, GY + 4, 260, 16, '#8a7058', 0.18);
  g.save(); g.translate(PX, GY); g.scale(PS, PS); g.translate(-PITCHER.x, -PITCHER.y); drawSprite(g, pitcherSprite('hot')); g.restore();
  const r = titleCrow(t);
  g.save(); g.translate(r.x, r.y); g.scale(-0.62, 0.62);
  if (!r.air) crow.shadow(g, r.st, 0);
  crow.drawAt(g, (tt) => titleCrow(tt).st, t, { since: 0 });
  g.restore(); g.restore();
}
function titleCrow(t) {
  const touch = 3.5, t0 = 0.3, ldLen = 1.5, ldStart = touch - 0.55 * ldLen, X = 900, Y = 840;
  const u = clamp((t - t0) / (touch - t0));
  const st = { t, beat: (t - t0) * 2.7, glide: 0.8 * (1 - sm(t, 1.6, 2.3)) };
  if (t < ldStart) st.fly = 1; else if (t < ldStart + ldLen) st.land = (t - ldStart) / ldLen;
  st.headTilt = 0.1 * bump(t, 4.2, 4.6, 5.6, 6.2); st.lookUp = 0.4 * bump(t, 4.2, 4.5, 5.6, 6.2);
  return { x: lerp(-180, X, 1 - Math.pow(1 - u, 2)), y: lerp(420, Y, 1 - Math.pow(1 - u, 2.4)), st, air: t < touch };
}

// ================================================================ over the fields (n01, n02, c01; n04; c02)
// the ground travels under her: the multiplane fields scroll (near planes faster)
const scroll1 = (t) => FIELDS_PAN.max * 0.62 * walkDist(clamp((t - 5.0) / (40.0 - 5.0)));
const scroll2 = (t) => FIELDS_PAN.max * (0.8 + 0.2 * s5(clamp((t - 47.5) / 9)));
const scroll3 = (t) => FIELDS_PAN.max * lerp(0.86, 0.97, clamp((t - 59.0) / 6.5));
// n01 / n02: the wide, and the little crow flapping in over the farms
function wideCrow(t) {
  const st = { t, fly: 1, beat: t * 2.6, glide: s5(clamp((Math.sin(t * TAU / 6.5 + 0.6) - 0.3) * 1.5)) * 0.6 };
  return { x: keys(t, [[17.3, -200], [21.6, 520]]), y: 360 + 14 * Math.sin(t * 0.55), s: 0.72, st };
}
function drawFieldsWide(g, t) {
  const c = mixv(view(940, 540, 1.1), view(970, 530, 1.14), sm(t, 6, 22));
  S.paperBg(g); drawFieldsParallax(g, fieldsParallax('hot'), c, scroll1(t), { t });
  cam(g, c, 1); dustMotes(g, t, 20, { x0: 0, x1: 1920, y0: 300, y1: 1000 }, 3);
  if (t > 17 && t < 22) { const r = wideCrow(t); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.translate(r.x, r.y); g.scale(-r.s, r.s); crow.drawAt(g, (tt) => wideCrow(tt).st, t, { since: 17 }); g.restore(); }
  sunlight(g, 0.35);
}
// the portrait: close beside her as she flies (n02 "shiny feathers, bright beady eyes..." / c01 / c02)
function portraitCrow(t) {
  const st = { t, fly: 1, beat: t * 2.4 };
  st.glide = s5(clamp((Math.sin(t * TAU / 6.5 + 0.6) - 0.15) * 1.5)) * 0.75;
  let x, y;
  if (t < 50) { // n02 / c01
    st.fluff = 0.25 * bump(t, 21.4, 21.8, 22.6, 23.0);
    st.eyeBig = 0.6 * bump(t, 22.9, 23.2, 24.2, 24.6) + 0.3 * bump(t, 27.7, 28.0, 28.8, 29.2);
    st.happy = 0.5 * bump(t, 24.8, 25.2, 26.6, 27.0);
    st.headTilt = 0.2 * bump(t, 24.8, 25.2, 26.6, 27.0) - 0.15 * bump(t, 27.6, 27.9, 28.9, 29.3) - 0.2 * bump(t, 35.0, 35.6, 38.4, 39);
    st.lookUp = -0.7 * bump(t, 27.6, 27.9, 28.9, 29.3) - 0.9 * bump(t, 35.0, 35.6, 38.4, 39);
    st.weary = 0.55 * sm(t, 30.0, 31.0);
    st.beak = Math.max(say('c01', t) * 0.85, 0.95 * bump(t, 33.75, 33.95, 34.3, 34.6));     // "...a piece of toast" - ahh
    st.glide = Math.max(st.glide, sm(t, 37.4, 38.2)); st.pitch = -0.3 * sm(t, 37.4, 38.6);
    x = keys(t, [[21.0, 600], [30, 760], [39.5, 880]]); y = 430 + 18 * Math.sin(t * 0.6) + 160 * sm(t, 37.2, 39.6);
  } else {      // c02: "A pitcher! ... Down we go!"
    st.eyeBig = 0.9 * bump(t, 59.3, 59.5, 60.4, 61.0);
    st.lookUp = -0.8 * bump(t, 59.2, 59.5, 60.6, 61.2);
    st.happy = 0.6 * bump(t, 61.2, 61.6, 62.9, 63.2) + 0.8 * bump(t, 63.35, 63.6, 64.4, 64.8);
    st.headTilt = 0.15 * bump(t, 61.2, 61.6, 62.9, 63.2);
    st.beak = say('c02', t) * 0.85;
    const u = clamp((t - 63.6) / 1.4);
    st.pitch = -0.7 * sm(t, 63.5, 64.2); st.glide = Math.max(st.glide, sm(t, 63.6, 64.0));
    x = 840 + 30 * Math.sin(t * 0.4) + 320 * u * u; y = 440 + 16 * Math.sin(t * 0.6) + 820 * u * u;
  }
  return { x, y, s: 1.15, st };
}
function drawPortrait(g, t) {
  const second = t > 50, c = second ? view(960, 400, 1.5) : mixv(view(960, 380, 1.5), view(960, 420, 1.55), sm(t, 30, 39));
  S.paperBg(g); drawFieldsParallax(g, fieldsParallax('hot'), c, second ? scroll3(t) : scroll1(t), { t });
  cam(g, c, 1); dustMotes(g, t, 16, { x0: 0, x1: 1920, y0: 200, y1: 900 }, 4);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const r = portraitCrow(t), pf = (tt) => portraitCrow(tt).st, since = second ? 59.0 : 21.0;
  g.save(); g.translate(r.x, r.y); g.scale(-r.s, r.s); crow.drawAt(g, pf, t, { since }); g.restore();
  // "shiny feathers": a glint runs along her back
  const sh = bump(t, 21.5, 21.8, 22.4, 22.8); if (sh > 0) sparkle(g, r.x - r.s * lerp(60, -10, sm(t, 21.5, 22.6)), r.y - r.s * 112, 16 * sh, sh);
  // "...as dry as a piece of toast": a little puff of dust from her beak
  if (t > 33.85 && t < 35.4) {
    const q = crow.beakTipAt(pf, 33.95, { since, x: r.x, y: r.y, scale: r.s, face: -1 }), k = clamp((t - 33.85) / 1.5);
    for (let i = 0; i < 4; i++) pool(g, q.x + 20 + k * (40 + i * 22), q.y + 4 - k * (8 + i * 5) + i * 3, 8 + k * 20, 6 + k * 12, '#c8b08a', 0.45 * (1 - k));
  }
  sunlight(g, 0.35);
}
function sparkle(g, x, y, s, a) {
  g.save(); g.globalCompositeOperation = 'lighter'; pool(g, x, y, s * 1.6, s, '#fff6dc', 0.45 * a);
  g.fillStyle = `rgba(255,252,236,${a})`;
  g.beginPath(); g.ellipse(x, y, s, s * 0.09, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y, s * 0.09, s * 0.7, 0, 0, TAU); g.fill();
  g.restore();
}
// n04: back over the fields; she spots the garden, the camera goes down to it
function fields2Crow(t) {
  const st = { t, fly: 1, beat: t * 2.5, glide: 0.4 + 0.3 * Math.sin(t * 0.9) };
  st.eyeBig = 0.8 * bump(t, 50.3, 50.6, 51.8, 52.4); st.lookUp = -0.9 * bump(t, 50.2, 50.6, 52.2, 52.8); st.headTilt = -0.15 * bump(t, 50.2, 50.6, 52.2, 52.8);
  const u = clamp((t - 52.4) / 2.2);
  return { x: keys(t, [[49.2, -160], [52.4, 760]]) + 1300 * u * u, y: 330 + 12 * Math.sin(t * 0.7) - 300 * u * u, s: 0.68 + 0.4 * u, st };
}
function drawFields2(g, t) {
  const sc = scroll2(t), P = fieldsGardenAt(sc).pitcher;
  const c = mixv(view(960, 520, 1.12), view(P[0], P[1] - 10, 2.7), sm(t, 51.4, 57.2));
  S.paperBg(g); drawFieldsParallax(g, fieldsParallax('hot'), c, sc, { t });
  cam(g, c, 1); dustMotes(g, t, 20, { x0: 0, x1: 1920, y0: 300, y1: 1000 }, 3);
  if (t < 55.2) { const r = fields2Crow(t); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.translate(r.x, r.y); g.scale(-r.s, r.s); crow.drawAt(g, (tt) => fields2Crow(tt).st, t, { since: 49.2 }); g.restore(); }
  sunlight(g, 0.35);
}

// ================================================================ the dry places (n03)
const DS = DRY.stand;
const DF = {
  in: { t0: 37.6, from: { x: DS.pond.x - 760, y: DS.pond.y - 560 }, to: DS.pond, touch: 40.1, ldLen: 1.4, rate: 2.7, glide: (t) => 0.7 * (1 - sm(t, 38.8, 39.3)) },
  f1: { t0: 41.45, toLen: 0.8, from: DS.pond, to: DS.ditch, touch: 42.85, ldLen: 1.0, rate: 3.1, bulge: 80 },
  f2: { t0: 44.05, toLen: 0.8, from: DS.ditch, to: DS.trough, touch: 45.5, ldLen: 1.0, rate: 3.1, bulge: 70 },
  out: { t0: 48.4, toLen: 0.9, from: DS.trough, to: { x: 2200, y: 120 }, touch: 50.9, ldLen: 0.01, rate: 3.0, bulge: 0 },
};
function D(t) {
  let f, ground = null;
  if (t < DF.f1.t0) { f = glideIn(t, DF.in); if (t > DF.in.touch - 0.2) ground = DS.pond.y; }
  else if (t < DF.f2.t0) { f = flutter(t, DF.f1); if (t < DF.f1.t0 + 0.34 || t > DF.f1.touch - 0.2) ground = f.y; }
  else if (t < DF.out.t0) { f = flutter(t, DF.f2); if (t < DF.f2.t0 + 0.34 || t > DF.f2.touch - 0.2) ground = f.y; }
  else { f = flutter(t, DF.out); if (t < DF.out.t0 + 0.4) ground = DS.trough.y; }
  const st = Object.assign({ t }, f.st);
  const flying = st.fly || (st.takeoff > 0.35) || (st.land > 0 && st.land < 0.6) ? 1 : 0;
  st.peer = bump(t, 40.35, 40.75, 40.95, 41.25) + bump(t, 42.95, 43.3, 43.6, 43.9) + bump(t, 45.6, 46.0, 46.3, 46.6) + 0.6 * bump(t, 46.9, 47.4, 47.9, 48.2);
  st.headTurn = shake(t, 41.05) + shake(t, 43.72);
  st.weary = (0.3 + 0.5 * bump(t, 46.3, 46.9, 48.0, 48.4)) * (1 - flying);
  st.eyeBig = 0.4 * bump(t, 40.2, 40.4, 40.8, 41.0);
  return { x: f.x, y: f.y, s: CSD, face: 1, st, ground };
}
// the heron, standing in his dry pond: he looks up at her, taps the cracked mud with his beak ("Dry."), and shrugs
function heronSt(t) {
  const dip = bump(t, 40.45, 40.75, 41.35, 41.6), tap = Math.max(0, Math.sin((t - 40.75) * TAU * 2.4)) * bump(t, 40.7, 40.8, 41.3, 41.4);
  return { t, headX: -18 * dip + 6 * sm(t, 41.8, 42.6), headY: 96 * dip + 10 * tap, beakAng: 1.25 * dip, shrug: bump(t, 41.55, 41.85, 42.2, 42.6), happy: bump(t, 39.6, 39.9, 40.3, 40.5) };
}
function dryCam(t) {
  const cx = keys(t, [[38.6, 384], [41.45, 384], [43.3, 900], [44.05, 905], [45.95, 1450], [50, 1450]]);
  const cy = keys(t, [[38.6, 690], [40.4, 745], [48.3, 745], [50, 640]]), z = keys(t, [[38.6, 1.8], [40.6, 2.0]]);
  return view(cx, cy, z);
}
function drawDryShot(g, t) {
  S.paperBg(g);
  const c = dryCam(t), r = D(t), H0 = DRY.heron;
  drawDry(g, t, c, {
    actors: (h) => {
      h.save(); h.translate(H0.x, H0.y); h.scale(1.0, 1.0);
      pool(h, 16, 3, 52, 9, '#6a5a78', 0.32);
      drawHeron(h, heronSt(t)); h.restore();
      // a dry leaf lifts out of the trough on the hot breeze ("Dry as a bone!")
      if (t > 46.5) leaf(h, t);
      h.save(); h.translate(r.x, r.y); h.scale(-r.face * r.s, r.s);
      if (r.ground != null) crow.shadow(h, r.st, (r.ground - r.y) / r.s);
      crow.drawAt(h, (tt) => D(tt).st, t, { since: 38.5 }); h.restore();
    },
  });
  sunlight(g, 0.35);
}
function leaf(h, t) {
  const u = clamp((t - 46.6) / 2.4), T = DRY.trough, x = T.x0 + 170 + 300 * u, y = T.top + 10 - 120 * Math.sin(u * Math.PI * 0.8) - 40 * u;
  h.save(); h.translate(x, y); h.rotate(u * 7); h.scale(1, 0.5 + 0.5 * Math.abs(Math.cos(u * 9)));
  h.fillStyle = 'rgba(176,118,56,0.95)'; h.beginPath(); h.moveTo(-10, 0); h.quadraticCurveTo(0, -7, 10, 0); h.quadraticCurveTo(0, 4, -10, 0); h.fill();
  h.strokeStyle = 'rgba(58,44,36,0.7)'; h.lineWidth = 0.8; h.stroke(); h.restore();
}

// ================================================================ looking down into the pitcher
// the pebbles fall in from where we (she) are, and splash; c09: her own face in the water; at night: the moon
function drawPOV(g, t, o = {}) {
  const lv = level(t), mood = o.night ? 'night' : 'hot';
  S.paperBg(g); cam(g, { z: 1 + 0.06 * sm(t, o.z0 || 0, (o.z0 || 0) + 8) + 0.002 * (t % 100), x: 0, y: 8 * Math.sin(t * 0.3) }, 1);
  const ld = lastDrop(t);
  drawPitcherCloseup(g, lv, t, { stones: landed(t), splashT: ld > 0 ? t - ld : -1, maxStones: 14, mood });
  const e = waterE(lv);
  if (o.night) moonPool(g, t, e);
  if (t > 218.8 && t < 225) reflection(g, t, e);
  // the falling pebble: from just in front of us down the dark neck to the water
  for (const d of DROPS) {
    const u = (t - (d - 0.44)) / 0.44; if (u <= 0 || u >= 1) continue;
    const q = u * u, sc = lerp(5.5, 2.4 * (1 - CLOSEUP.shrink * (1 - lv)), 1 - Math.pow(1 - q, 1.6));
    drawPebble(g, PEBBLES[(DROPS.indexOf(d) + 3) % PEBBLES.length], { x: lerp(CLOSEUP.cx - 140, e.x, q), y: lerp(-80, e.y, q), scale: sc, rot: u * 2, shadow: false });
  }
  // "...something glittered": the far-down water catches the light
  if (t > 85.9 && t < 88.2) { const k = bump(t, 86.1, 86.5, 87.3, 88.0); sparkle(g, e.x - e.rx * 0.2, e.y - e.ry * 0.3, 40 * k, k); sparkle(g, e.x + e.rx * 0.25, e.y - e.ry * 0.1, 22 * k, 0.8 * k); }
}
const waterE = (lv) => { const d = 1 - clamp(lv), k = 1 - CLOSEUP.shrink * d; return { x: CLOSEUP.cx + d * 12, y: CLOSEUP.icy + d * CLOSEUP.DY, rx: CLOSEUP.irx * k, ry: CLOSEUP.iry * k }; };
// c09 "I can see my own face in it now. Hello, you clever bird!": her reflection, upside down at the water's far
// edge, talking back to her
function reflection(g, t, e) {
  const k = bump(t, 219.0, 219.8, 224.2, 224.9);
  if (k <= 0) return;
  const pf = (tt) => ({ t: tt, happy: 0.35 * bump(tt, 221.4, 221.7, 223.0, 223.4), eyeBig: 0.6 * bump(tt, 219.4, 219.7, 220.6, 221.0) + 0.3 * bump(tt, 221.5, 221.8, 222.8, 223.2),
    beak: say('c09', tt) * 0.85, headTilt: 0.1 * Math.sin(tt * 1.1) });
  const s = 2.3, wob = 1 + 0.015 * Math.sin(t * 2.6), hx = e.x + e.rx * 0.02, hy = e.y - e.ry * 0.02;
  if (!REFL) REFL = canvas(W, H, false);
  const b = REFL.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H);
  b.save(); b.translate(hx - 58 * s, hy + 124 * s); b.scale(-s * wob, s); crow.drawAt(b, pf, t, { since: 218.8 }); b.restore();
  // only her face shows, softly fading out into the dark water
  const rg = b.createRadialGradient(hx + 40, hy, 60, hx + 40, hy, 330); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.6, 'rgba(0,0,0,0.85)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  b.globalCompositeOperation = 'destination-in'; b.fillStyle = rg; b.fillRect(0, 0, W, H); b.globalCompositeOperation = 'source-over';
  g.save(); g.beginPath(); g.ellipse(e.x, e.y, e.rx * 0.97, e.ry * 0.95, 0, 0, TAU); g.clip();
  pool(g, hx + 30, hy - 10, 380, 230, '#cfe8ee', 0.55 * k); pool(g, hx + 20, hy - 30, 200, 120, '#f4fbfb', 0.4 * k);   // the sky behind her
  g.globalAlpha = 0.95 * k; g.translate(hx, hy); g.scale(1, 1 + 0.012 * Math.sin(t * 3.1)); g.translate(-hx, -hy);    // a slight ripple
  g.drawImage(REFL, 0, 0);
  g.restore();
  // ripples drawn over her, so it reads as water
  g.save(); g.beginPath(); g.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, TAU); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) { const yy = e.y - e.ry * 0.5 + i * e.ry * 0.3 + 6 * Math.sin(t * 1.3 + i), w = e.rx * (0.5 + 0.1 * i); g.beginPath(); g.moveTo(e.x - w, yy); g.bezierCurveTo(e.x - w * 0.4, yy - 12, e.x + w * 0.3, yy + 12, e.x + w, yy - 2); g.stroke(); }
  g.restore();
}
let REFL;
// the moon, a little silver pool in the water at the top of the pitcher
function moonPool(g, t, e) {
  const x = e.x + e.rx * 0.18, y = e.y - e.ry * 0.12, tw = 1 + 0.025 * Math.sin(t * 1.4);
  g.save(); g.beginPath(); g.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter';
  pool(g, x, y, 260, 110, '#c8d4ff', 0.28); pool(g, x, y, 120 * tw, 52, '#fff4d8', 0.55);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(250,244,224,0.95)'; g.beginPath(); g.ellipse(x, y, 66 * tw, 27, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(214,204,176,0.55)'; for (const [dx, dy, rr] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.15]]) { g.beginPath(); g.ellipse(x + dx * 66, y + dy * 27, rr * 66, rr * 27, 0, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const p = (t * 0.12 + i / 3) % 1; g.globalAlpha = (1 - p) * 0.8; g.beginPath(); g.ellipse(x, y, 70 + p * 300, 28 + p * 120, 0, 0, TAU); g.stroke(); }
  g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const sx = e.x + (noise1(i, 3) - 0.5) * e.rx * 1.6, sy = e.y + (noise1(i, 7) - 0.5) * e.ry * 1.4, a = 0.5 + 0.5 * Math.sin(t * 0.8 + i * 2); g.fillStyle = `rgba(255,250,230,${0.6 * a})`; g.beginPath(); g.arc(sx, sy, 2.2, 0, TAU); g.fill(); }
  g.restore();
}
// the peek through the clay: pebble by pebble, the water rises
let CUTBG;
function drawCutaway(g, t) {
  S.paperBg(g);
  if (!CUTBG) { // the garden behind, soft and out of focus, warmed toward cream
    const a = canvas(W, H, false), b = a.getContext('2d'), L = gardenLayers('hot'), c = view(PITCHER.x - 40, 560, 1.25);
    cam(b, c, 1); b.drawImage(L.back, -M, -MY, LW, LH); b.drawImage(L.front, -M, -MY, LW, LH);
    CUTBG = canvas(W, H, false); const cg = CUTBG.getContext('2d'); cg.filter = 'blur(12px)'; cg.drawImage(a, -30, -30, W + 60, H + 60); cg.filter = 'none';
    cg.fillStyle = 'rgba(248,236,212,0.42)'; cg.fillRect(0, 0, W, H);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(CUTBG, 0, 0);
  cam(g, { z: 1.0 + 0.04 * Math.sin(t * 0.13), x: 0, y: 0 }, 1);
  pool(g, 1000, 866, 330, 34, '#6a5a78', 0.35); pool(g, 975, 862, 180, 16, '#4a3a58', 0.3);   // its shadow on the ground
  drawPitcherCutaway(g, level(t), sinking(t), t, { x: 960, base: 860, h: 640, bg: false });
}
const gardenShot = (since, mood = 'hot') => (g, t) => {
  garden(g, t, camGarden(t), mood, since, { after: (h) => { if (t > 112 && t < 118.2) thoughtHeron(h, t); } });
  if (t > 258) sunlight(g, 0.7 * sm(t, 259, 267), 0.8 * sm(t, 259, 267));
};
// c04 "A heron could reach that. A heron has a beak like a knitting needle!": her thought, in a little cloud
function thoughtHeron(h, t) {
  const k = bump(t, 112.3, 112.8, 117.1, 117.8); if (k <= 0) return;
  const g = h; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const BX = 1430, BY = 300;
  for (const [i, x, y, rr] of [[0, 1080, 470, 9], [1, 1130, 430, 14], [2, 1185, 395, 20]]) { g.globalAlpha = k * clamp((t - 112.3 - i * 0.12) / 0.3); g.fillStyle = '#f8eed8'; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.strokeStyle = 'rgba(74,50,38,0.4)'; g.lineWidth = 1.2; g.stroke(); }
  g.globalAlpha = 1; thoughtCloud(g, BX, BY, k);
  g.globalAlpha = k;
  // a little pitcher and a heron beside it, his long beak right down inside
  const PS = 0.72, PX = BX - 70, GY = BY + 140, mouthY = GY - (PITCHER.y - PITCHER.mouth.cy) * PS, HS = 0.95, HX = PX + 118;
  g.save(); g.translate(PX, GY); g.scale(PS, PS); g.translate(-PITCHER.x, -PITCHER.y); drawSprite(g, pitcherSprite('hot')); g.restore();
  const depth = lerp(-34, 18, sm(t, 113.0, 113.8)) + 26 * sm(t, 115.4, 116.2) + 4 * Math.sin(t * 6) * bump(t, 116.2, 116.4, 117.0, 117.3);
  const st = { t, beakAng: 1.2, happy: bump(t, 115.9, 116.2, 117.4, 117.8), neck: 0.8 };
  const tip0 = heronBeakTip(st), want = { x: (PX + 2 - HX) / HS, y: (mouthY + depth - GY) / HS };
  st.headX = want.x - tip0.x; st.headY = want.y - tip0.y;
  g.save(); g.translate(HX, GY); g.scale(HS, HS); drawHeron(g, st); g.restore();
  g.save(); g.translate(PX, GY); g.scale(PS, PS); g.translate(-PITCHER.x, -PITCHER.y); drawPitcher(g, 'hot', { lipOnly: true, shadow: false }); g.restore();
  g.restore();
}
function drawEvening(g, t) {
  const c = camEvening(t), br = sm(t, 288.0, 290.5);
  garden(g, t, c, 'sunset', 267.3, {
    crowAfter: true, sway: 0.04 * br * Math.sin(t * 0.9),
    after: (h) => { { const x = NEST[0] - 150, y = NEST[1] - 170, rg = h.createRadialGradient(x, y, 20, x, y, 340);   // golden-pink rim light on the green crown
        rg.addColorStop(0, 'rgba(255,184,130,0.24)'); rg.addColorStop(0.6, 'rgba(255,160,140,0.1)'); rg.addColorStop(1, 'rgba(255,160,140,0)');
        h.save(); h.globalCompositeOperation = 'lighter'; h.fillStyle = rg; h.fillRect(x - 340, y - 340, 680, 680); h.restore(); }
      elmSprigs(h, t, 'sunset', 0.4 + 0.9 * br); if (t > 288.5) zzz(h, t, NEST[0] + 28, NEST[1] - 34, 289.0, 1e9); },
  });
  sunlight(g, 0.35, 1);
}
// the night garden: stars and the rising moon in the sky (behind everything), the sleeping crow, the breeze
let SKYBUF;
function nightSkyRising(g, t, c, L) {
  if (!SKYBUF) SKYBUF = canvas(W, H, false);
  const b = SKYBUF.getContext('2d');
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); cam(b, c, 1);
  softStars(b, t, 1, 301.3);
  moon(b, MOON[0], MOON[1] + 120 * (1 - sm(t, 293.6, 299.0)), 40, sm(t, 293.6, 296.0));
  b.globalCompositeOperation = 'destination-in'; b.drawImage(L.skyMask, -M, -MY, LW, LH); b.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(SKYBUF, 0, 0); g.restore();
}
const nightGarden = (camf, since = 292.6) => (g, t) => {
  const c = camf(t), L = gardenLayers('night');
  garden(g, t, c, 'night', since, {
    crowAfter: true, glow: sm(t, 293, 298), sway: 0.035 * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 1.9),
    behind: (h) => nightSkyRising(h, t, c, L),
    after: (h) => { elmSprigs(h, t, 'night', 0.7 + 0.3 * Math.sin(t * 0.21)); zzz(h, t, NEST[0] + 28, NEST[1] - 34, 289.0, 1e9); },
  });
};
const cams = (c0, moves) => (t) => { let c = c0; for (const [a, b, v] of moves) c = mixv(c, v, sm(t, a, b)); return c; };
const povNight = (g, t) => drawPOV(g, t, { night: true, z0: 297 });

// ---------------------------------------------------------------- the end titles (in the open sky, away from the moon and the elm)
function drawEnd(g, t) {
  const last = S.line('n22'), END = S.TL.duration;
  const a = span(t, last.end + 1.5, last.end + 4.5) * (1 - span(t, Math.min(END - 12, last.end + 28), Math.min(END - 7, last.end + 34)));
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center';
  g.fillStyle = `rgba(250,238,210,${0.85 * a})`; g.font = 'italic 76px "Fell"'; g.fillText('Sweet dreams', END_XY[0], END_XY[1] - 30 * (1 - a));
  g.font = 'italic 34px "Fell"'; g.fillStyle = `rgba(250,238,210,${0.6 * a})`; g.fillText('the end', END_XY[0], END_XY[1] + 55 - 30 * (1 - a));
  g.restore();
}
const END_XY = [930, 250];

// ---------------------------------------------------------------- the edit: shots with cuts, dissolves and fades
// [start, draw, transition into it: seconds (watercolour dissolve), 0 (cut), or { fade: seconds } (plain cross-fade)]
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
  const [start, draw, tr] = SHOTS[i], D0 = typeof tr === 'object' ? tr.fade : tr || 0;
  if (i > 0 && D0 > 0 && t < start + D0) dissolveInto(g, t, SHOTS[i - 1][1], draw, (t - start) / D0, typeof tr === 'object');
  else draw(g, t);
  drawEnd(g, t);
}

window.FABLE = {
  async setup(timeline) {
    S = makeStage(timeline);
    await S.setup(document.getElementById('c'));
    crow = makeCrow3(2.0, 4);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false);
    fieldsParallax('hot'); dryLayers('hot'); for (const m of ['hot', 'sunset', 'night']) gardenLayers(m);
    { const g = canvas(8, 8, false).getContext('2d'); drawPitcherCloseup(g, 0, 0); drawPitcherCloseup(g, 1, 0, { mood: 'night' }); drawPitcherCutaway(g, 0.2, 1, 0, { x: 960, base: 860, h: 640 }); }
    const NV = (dz = 1, dx = 0, dy = 0) => view(NEST[0] - 6 + dx, NEST[1] + 2 + dy, 3.3 * dz);       // close on her nest
    const PV = (dz = 1) => view(PITCHER.x - 60, PITCHER.rimY + 40, 1.9 * dz);                           // the pitcher and its silver pool
    SHOTS = [
      [0, drawTitle],
      [5.6, drawFieldsWide, 1.8],               // n01: the parched fields from high up; n02: a little black crow flaps in
      [21.3, drawPortrait, 0],                  // "She had shiny feathers..." - alongside her; c01 "...as dry as toast"
      [38.6, drawDryShot, 1.6],                 // n03: the pond (and its heron), the ditch, the trough: dry, dry, dry
      [49.4, drawFields2, 1.2],                 // n04: up again; she spots the cottage garden below
      [55.0, gardenShot(55), 2.0],              // "A tall clay pitcher, standing in the shade by the garden wall!"
      [59.2, drawPortrait, 0],                  // c02: "A pitcher! ... Down we go!"
      [65.0, gardenShot(64.9), 0],              // n05: down she swoops, and lands, hop, hop, on the rim
      [76.85, (g, t) => drawPOV(g, t, { z0: 77 }), 0],   // n06: "It was cool and dark in there ... something glittered."
      [88.0, gardenShot(87.9), 0],              // c03 "Water!" .. n07 the reach .. c04 the heron thought .. n08 the push .. n11 the idea .. n12
      [185.9, (g, t) => drawPOV(g, t, { z0: 186 }), 0],  // "...and dropped it in. Plip!" ... "Then another. Plop!"
      [190.3, drawCutaway, 0.8],                // "And another, and another, and another."
      [195.3, gardenShot(195.2), 0.8],          // c08 counting, "Six!"; n14 back and forth
      [210.6, drawCutaway, 0.8],                // "And pebble by pebble, the water crept up, higher and higher."
      [217.3, gardenShot(217.2), 0.8],          // c09 "It's working!"
      [219.3, (g, t) => drawPOV(g, t, { z0: 219 }), 0],  // "I can see my own face in it now. Hello, you clever bird!"
      [224.6, drawCutaway, 0.6],                // n15 "Plip, plop, plip."
      [227.4, gardenShot(227.3), 0],            // "Until at last, with one more little pebble,"
      [230.15, (g, t) => drawPOV(g, t, { z0: 230 }), 0], // "...the cool water came shimmering right up to the top!"
      [235.6, gardenShot(235.5), 0.8],          // n16 she drinks; c10; c11 the sparrows; n17 the lesson, pulling back
      [267.4, drawEvening, 2.2],                // n18 sunset, home to the elm; c12; n19 tucked in, the breeze
      [292.8, nightGarden(cams(NV(0.9), [[293.6, 297.0, view(1020, 430, 1.15)]])), { fade: 4.0 }],     // n20 the moon rises
      [297.0, povNight, 1.6],                   // "...shone into the pitcher like a little silver pool."
      [301.0, nightGarden(cams(view(1000, 430, 1.12), [[301, 305.4, view(1000, 400, 1.18)]])), 1.6],  // "And the stars came out to keep watch."
      [305.0, nightGarden(cams(NV(0.95), [[305, 308.5, NV(1.02)]])), 1.4],                            // n21 "The little crow is sleeping."
      [308.1, nightGarden(cams(view(960, 540, 1.0), [[308.5, 340, view(1060, 470, 1.12)]])), 1.6],    // "The garden is sleeping." .. n22 .. Sweet dreams
      [352, nightGarden(cams(NV(0.88), [[352, 390, NV(0.98)]])), 6.0],                                // the night goes on
      [388, nightGarden(cams(PV(0.95), [[388, 428, PV(1.05)]])), 6.0],
      [426, nightGarden(cams(view(960, 520, 1.02), [[426, 468, view(1040, 470, 1.1)]])), 6.0],
      [466, nightGarden(cams(NV(0.85), [[466, 510, NV(0.97)]])), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
