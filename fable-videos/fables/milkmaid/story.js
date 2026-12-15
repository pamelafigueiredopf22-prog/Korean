// The Milkmaid and Her Pail: shots, camera, timing and acting (staged to the long voice timeline, 32 lines).
//
// The cast are folk3 / cow / hen rigs, always drawn with drawAt (follow-through) from a pose FUNCTION of time, so every
// number eases and nothing pops. Each place is one continuous performance (the farmyard at dawn, the lane, the
// farmyard again, dusk, the hen house at night, the bedroom); the shots are cameras on it, eased, cut or dissolved.
// Walks are distance-driven (walk = distance / stride, stopping on a half cycle so both feet are down); on the lane the
// ground itself scrolls under her (the multiplane set) at exactly her walking speed. Turns use the rig's `turn` and
// then the mirrored transform with a fresh `since`. Things that change hands (the pail onto her head, the empty pail
// picked up off the lane) only change across a cut on the action. The word onsets the action is locked to were read
// off the voice's loudness envelope (WORD below). After the whisper the night tail alternates gentle shots of the
// sleepers (Molly, Buttercup, the hens, the farm) to the fade at the end.
import { W, H, canvas, clamp, lerp, span, rgba, pool, noise1, ease } from '../../engine/watercolor.js';
import { INK, cam, zzz, makeStage } from '../../engine/stage.js';
import { makeMilkmaid, TOSS_RELEASE, PAIL } from '../../engine/characters/milkmaid.js';
import { makeMother } from '../../engine/characters/farmwife.js';
import { makeCow } from '../../engine/characters/cow.js';
import { makeHen, makeChick } from '../../engine/characters/hens.js';
import { view, FARM, BYRE, BEDROOM, LANE_PAN, drawFarm, laneParallax, drawLaneParallax, drawSpill, drawDream, dreamSpot,
  drawDreamEgg, drawBedroom, bees } from './scene.js';

let S;
const R = {};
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
// a monotone cubic through [[t, v, slope?], ...] (Fritsch-Carlson): a distance that never goes backwards
function monotone(keys) {
  const n = keys.length, T = keys.map((k) => k[0]), V = keys.map((k) => k[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (V[i + 1] - V[i]) / (T[i + 1] - T[i]);
  m[0] = keys[0][2] ?? d[0]; m[n - 1] = keys[n - 1][2] ?? d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = keys[i][2] ?? (d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (t) => {
    if (t <= T[0]) return V[0] + m[0] * (t - T[0]);
    if (t >= T[n - 1]) return V[n - 1] + m[n - 1] * (t - T[n - 1]);
    let i = 0; while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * V[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}


// Word onsets read off the voice's loudness envelope (build/milkmaid/timeline.json, 24 Hz): the pauses between words,
// and inside a phrase by its syllables. The action is locked to these.
const WORD = {
  farm: 9.6, valley: 11.0, grass: 12.7, apple: 14.5, gate0: 16.0, lived: 17.2, milkmaid: 18.6, molly: 20.0,
  rosy: 22.2, laugh: 23.6, daydreams: 25.6, wonder: 26.9, room: 28.5,
  milked: 32.5, buttercup: 33.2, hens: 35.6, clucked: 36.2, scratched: 36.8, sun: 38.2, hills: 39.5,
  swish1: 41.15, swish2: 41.7, intoPail: 43.4, frothy: 45.0, swished: 46.4, tail: 47.3, inTime: 48.0,
  goodMorning: 50.8, buttercup2: 51.5, lovely: 53.6, given: 55.3, best: 57.2, valley2: 58.4,
  leaned: 61.2, gate: 61.6, kind: 63.0,
  take: 64.85, market: 66.0, whatever: 67.8, keep: 69.0, mind: 69.9, go: 71.3,
  thank: 73.2, careful: 75.4, promise: 76.8,
  set: 78.9, head: 80.4, off: 81.25, lane: 83.2, buttercups: 84.6, bees: 85.6,
  heavy: 88.3, warm: 89.8, walked: 91.2, dream: 92.6,
  money: 95.6, eggs: 98.2, basketful: 99.6, speckled: 100.8,
  hatch: 104.5, fluffy: 105.3, chicks: 106.2, peeping: 107.8, grow: 109.6, hens2: 111.5,
  skip: 114.5, slosh: 116.3, notice: 118.4,
  sell: 120.8, dress: 124.4, blue: 125.4, ribbons: 126.6, sky: 128.9,
  fair: 132.0, everyone: 132.8, look: 134.1, toss: 136.9, likeThis: 137.9,
  tossed: 139.86, headN: 140.23, gasp: 140.86, splash: 141.45, down: 143.06, spilled: 146.2, puddle: 149.0,
  ohno: 151.66, milk7: 153.55, eggs7: 155.45, chicks7: 157.0, hens7: 158.35, dress7: 160.3, sigh: 161.9, allGone: 163.2,
  picked: 165.8, peeped: 167.9, single: 169.5, kitten: 173.3,
  walkedHome: 175.3, swinging: 176.2, told: 178.5,
  onlyDreaming: 182.5, dreamingHard: 185.1, forgot: 187.6, myHead: 189.3,
  wiped: 191.6, nose: 193.3, laughed: 194.1,
  darling: 197.4, never: 198.54, spilt: 199.83, mopped: 200.9, remember: 201.46, chickens: 203.1, hatched: 205.0,
  dreamMuch: 207.0, keepEyes: 209.71, lane3: 211.0, pailHead: 211.88, head3: 212.9,
  remember2: 214.4, oneStep: 216.88, atATime: 217.88,
  soYouSee: 220.36, lovelyDream: 222.23, bestDreams: 224.40, oneLittle: 226.69, step: 227.48,
  evening: 230.8, sunset: 231.76, lay: 235.2, straw: 237.67,
  tucked: 240.3, wings: 241.8, lastCluck: 242.93, cluck: 245.2,
  curled: 247.7, bed: 248.6, window: 249.6, moon: 250.9,
  gnButtercup: 253.34, gnHens: 255.30, tomorrow: 257.01, bothHands: 260.01,
  stars: 263.4, dreamed: 265.01, dresses: 266.63, fairs: 267.71, sunny: 270.46, oneStep2: 272.38,
  bcSleeping: 276.65, hensSleeping: 278.90, closeEyes: 281.65, eyes: 283.27,
  night: 286.26, sweet: 288.76,
};

// ---------------------------------------------------------------- actors
// An actor walks only sideways (no depth walks), turns round on the spot, and is drawn with drawAt.
//   rig, s (page units per rig unit), x0, y (feet), face0 (+1 facing right, -1 facing left)
//   moves [{ t0, t1, to | by }]: distance-driven walks along x, snapped to whole half-cycles (both feet down at the end)
//   turns [{ a, b, swap }]: turn 0 -> 1 from a to b, hold, mirror at swap (turn 0, fresh follow-through)
//   dx(t), dy(t): extra root offsets;  pose(t) -> state (everything else)
function actor(o) {
  const half = 0.5 * o.s * o.rig.STRIDE;
  let from = o.x0;
  const turns = o.turns || [];
  const moves = (o.moves || []).map((m) => {
    const face = o.face0 * (turns.filter((q) => q.swap <= m.t0).length % 2 ? -1 : 1);
    const to = m.by !== undefined ? from + m.by : m.to;
    const d = Math.round((to - from) / half) * half, r = { ...m, from, d };
    if (d * face < 0) console.warn('[story] walking backwards!', o.name, m);
    from += d; return r;
  });
  const A = {
    name: o.name, rig: o.rig, s: o.s, o, moves,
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
    // the transform for the rig's helpers (headAt, handsAt, pailAt ...)
    tf(t) { return { x: A.x(t), y: A.y(t), scale: o.s, face: -A.face(t) }; },
    visible: o.visible || (() => true),
  };
  A.poseFn = (tt) => A.st(tt);
  return A;
}
// draw one actor: its shadow, then the rig with follow-through. o: { shadow: false, layer }
function drawActor(g, A, t, since0, o = {}) {
  if (!A.visible(t)) return;
  const x = A.x(t), y = A.y(t), f = A.face(t), s = A.s;
  g.save(); g.translate(x, y); g.scale(-f * s, s);
  if (o.shadow !== false && o.layer !== 'front') A.rig.shadow(g, A.st(t), 0);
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
// draw a list of depth items { y, draw(h) } far to near
const drawItems = (h, items) => { for (const it of items.sort((a, b) => a.y - b.y)) it.draw(h); };
const act = (A, since0, o = {}) => ({ y: A.y(0) + (o.dy || 0), draw: (h) => drawActor(h, A, o.t, since0, o) });

// ---------------------------------------------------------------- little props
// the three-legged milking stool (Molly's own, so it stays when she stands up)
function drawStool(g, x, y, s) {
  const top = y - 60 * s, rx = 30 * s, ry = 9 * s;
  g.save(); g.lineCap = 'round';
  for (const [dx0, dx1, dy] of [[-16, -30, 0], [16, 30, 0], [2, 4, -4]]) {
    g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 7.5 * s; g.beginPath(); g.moveTo(x + dx0 * s, top + 4 * s); g.lineTo(x + dx1 * s, y + dy * s); g.stroke();
    g.strokeStyle = '#9a6a44'; g.lineWidth = 5 * s; g.stroke();
  }
  g.fillStyle = '#a8744a'; g.beginPath(); g.ellipse(x, top + 4 * s, rx, ry + 3 * s, 0, 0, TAU); g.fill();
  g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = '#c08a5c'; g.beginPath(); g.ellipse(x, top, rx, ry, 0, 0, TAU); g.fill(); g.stroke();
  g.restore();
}
// a stream of milk from a teat into the pail (k: how hard it squirts)
function milkStream(g, x0, y0, x1, y1, k, t, seed) {
  if (k <= 0.02) return;
  g.save(); g.lineCap = 'round';
  const wob = Math.sin(t * 23 + seed) * 1.5, mx = (x0 + x1) / 2 + wob, my = (y0 + y1) / 2;
  g.strokeStyle = `rgba(255,253,246,${0.85 * k})`; g.lineWidth = 2.4 * k + 0.6;
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
  g.strokeStyle = `rgba(200,190,170,${0.35 * k})`; g.lineWidth = 0.8; g.stroke();
  // a little froth where it lands
  g.fillStyle = `rgba(255,255,250,${0.7 * k})`;
  for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2.1 + seed; g.beginPath(); g.arc(x1 + Math.cos(a) * 3, y1 + Math.sin(a) * 1.2, 1.3, 0, TAU); g.fill(); }
  g.restore();
}
// a soap-bubble sphere with a little picture inside; pop 0..1 (bursting into droplets)
function bubble(g, x, y, r, t, alpha, inside, pop = 0) {
  if (alpha <= 0.01) return;
  const grow = 1 + 0.18 * ease(pop / 0.35), a = alpha * (1 - ease((pop - 0.25) / 0.2));
  g.save();
  if (a > 0.01) {
    g.globalAlpha = a;
    g.save(); g.beginPath(); g.arc(x, y, r * grow, 0, TAU); g.clip();
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * grow);
    gr.addColorStop(0, 'rgba(255,250,244,0.55)'); gr.addColorStop(0.7, 'rgba(250,232,240,0.38)'); gr.addColorStop(1, 'rgba(210,220,250,0.55)');
    g.fillStyle = gr; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    g.globalAlpha = a * (1 - ease(pop / 0.25)); inside(g);
    g.restore();
    g.globalAlpha = a;
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r * grow, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(200,150,190,0.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r * grow - 2, 0.3, 2.2); g.stroke();
    g.strokeStyle = 'rgba(140,180,230,0.4)'; g.beginPath(); g.arc(x, y, r * grow - 2, 3.4, 5.0); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x - r * 0.42, y - r * 0.45, r * 0.16, r * 0.08, -0.7, 0, TAU); g.fill();
  }
  // the burst: little droplets and a twinkle flying out
  if (pop > 0.2 && pop < 1) {
    const u = (pop - 0.2) / 0.8;
    g.globalAlpha = alpha * (1 - u);
    for (let i = 0; i < 10; i++) {
      const ang = i / 10 * TAU + 0.3, d = r * (1.05 + 0.9 * ease(u));
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(250,220,235,0.9)';
      g.beginPath(); g.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d + 20 * u * u, 2.6 * (1 - u) + 0.8, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    pool(g, x, y, r * 0.9, r * 0.9, '#fff4e8', 0.35 * (1 - u));
  }
  g.restore();
}
// the dreamed-of blue dress with ribbons (for its bubble)
function drawDress(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  const skirt = [[-14, -20], [14, -20], [34, 30], [20, 36], [0, 38], [-20, 36], [-34, 30]];
  const bod = [[-14, -48], [14, -48], [16, -20], [-16, -20]];
  const fill = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.4 / s; g.stroke(); };
  fill(skirt, '#8fa6c8'); fill(bod, '#9ab0d0');
  for (const sg of [-1, 1]) { g.fillStyle = '#9ab0d0'; g.beginPath(); g.ellipse(sg * 18, -44, 8, 7, sg * 0.4, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.stroke(); }
  g.fillStyle = 'rgba(255,252,245,0.85)'; for (let i = 0; i < 26; i++) { const px = -26 + (i * 37 % 52), py = -16 + (i * 23 % 50); g.beginPath(); g.arc(px * (0.4 + 0.6 * (py + 20) / 56), py, 1.2, 0, TAU); g.fill(); }
  g.fillStyle = '#f8f2e6'; g.beginPath(); g.ellipse(0, -47, 10, 4, 0, 0, TAU); g.fill();
  g.fillStyle = '#e8a0b0'; g.fillRect(-16, -24, 32, 5);
  g.beginPath(); g.ellipse(-6, -22, 6, 4, -0.5, 0, TAU); g.ellipse(6, -22, 6, 4, 0.5, 0, TAU); g.fill();
  g.strokeStyle = '#e8a0b0'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-2, -20); g.quadraticCurveTo(-6, -8, -10, 2); g.moveTo(2, -20); g.quadraticCurveTo(6, -8, 9, 3); g.stroke();
  g.restore();
}


// a dab of spilt milk on Molly's nose (from the splash until Mother wipes it off)
const NOSE0 = WORD.splash + 0.12, NOSE1 = WORD.nose - 0.3;
function noseDab(g, A, t) {
  const k = sm(t, NOSE0, NOSE0 + 0.15) * (1 - sm(t, NOSE1 - 0.2, NOSE1)); if (k <= 0.01) return;
  const tf = A.tf(t), m = A.rig.mouthAt(A.poseFn, t, tf), hd = A.rig.headAt(A.poseFn, t, tf);
  const x = lerp(m.x, hd.x, 0.42) + (m.x - hd.x) * 0.55, y = lerp(m.y, hd.y, 0.42), s = tf.scale;
  g.save(); g.globalAlpha = k;
  g.fillStyle = 'rgba(255,253,246,0.95)'; g.beginPath(); g.ellipse(x, y, 8.5 * s, 6.8 * s, 0.3, 0, TAU); g.fill();
  g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1; g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 2 * s, y - 2 * s, 1.6 * s, 0, TAU); g.fill();
  g.restore();
}
// little thought-bubbles of things she dreams of, rising from her head and crowding together (n02)
const HEADBUBS = [
  { t0: 25.2, dx: -190, dy: -150, r: 60, what: 'egg' }, { t0: 25.6, dx: -40, dy: -215, r: 66, what: 'dress' },
  { t0: 26.0, dx: 120, dy: -170, r: 60, what: 'chick' }, { t0: 26.5, dx: -150, dy: -320, r: 58, what: 'hen' },
  { t0: 27.0, dx: 20, dy: -360, r: 56, what: 'egg' }, { t0: 27.5, dx: 180, dy: -320, r: 58, what: 'dress' },
];
function bubbleThing(h, what, x, y, r, t, since) {
  if (what === 'egg') drawDreamEgg(h, x, y + r * 0.45, r * 0.95, 0, '#f4e6cc', 3);
  else if (what === 'chick') { h.save(); h.translate(x, y + r * 0.42); h.scale(r / 39, r / 39); R.chicks[0].drawAt(h, (tt) => ({ t: tt, peep: 0.4 * Math.max(0, Math.sin(tt * 3)) }), t, { since }); h.restore(); }
  else if (what === 'hen') { h.save(); h.translate(x + 4, y + r * 0.58); h.scale(-0.62 * r / 64, 0.62 * r / 64); R.hens[0].drawAt(h, (tt) => ({ t: tt }), t, { since }); h.restore(); }
  else if (what === 'milk') R.molly.drawPail(h, x, y + r * 0.5, 0, 0.9, { scale: r / 48, face: 1, bail: 1.2 });
  else drawDress(h, x, y + 6 * r / 52, r / 52);
}
function headBubbles(g, t, hx, hy) {
  HEADBUBS.forEach((b, i) => {
    const out = ease(clamp((t - b.t0) / 1.2)); if (out <= 0) return;
    const pop = clamp((t - (WORD.room + 0.6 + i * 0.22)) / 0.6); if (pop >= 1) return;
    const jost = sm(t, WORD.room - 0.4, WORD.room + 0.3) * Math.sin(t * 7 + i * 2) * 5;    // crowding: no room for anything else!
    const x = hx + lerp(0, b.dx, out) + Math.sin(t * 0.9 + i * 1.7) * 6 + jost, y = hy + lerp(-20, b.dy, out) + Math.sin(t * 1.3 + i) * 5;
    const r = b.r * (0.35 + 0.65 * out);
    bubble(g, x, y, r, t, out, (h) => bubbleThing(h, b.what, x, y, r, t, 20), pop);
  });
}

// ================================================================ TITLE CARD (0 .. 7)
const TITLE_Y = 868;
const titleMolly = (t) => ({ t, pailOn: 'ground', milkLevel: 0.85, wave: bump(t, 1.6, 2.1, 4.4, 5.0), headTurn: 0.5 + 0.2 * bump(t, 1.4, 1.9, 4.6, 5.2), smile: 0.85,
  happy: 0.6 * bump(t, 2.0, 2.4, 3.0, 3.4) + 0.6 * bump(t, 5.3, 5.7, 6.5, 7.0), bounce: 0.5 * bump(t, 5.1, 5.4, 6.3, 6.8) });
const titleCow = (t) => ({ t, chew: 1 - bump(t, 3.6, 3.9, 4.8, 5.2), headTurn: 0.55 * bump(t, 0.8, 1.6, 6.0, 7.0), moo: 0.8 * bump(t, 3.7, 4.0, 4.6, 5.0),
  happy: 0.6 * bump(t, 5.4, 5.8, 6.4, 6.9), tailSwish: bump(t, 2.2, 2.6, 3.2, 3.6) });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,214,160,0.16)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = INK;
  const a1 = span(t, 0.6, 2.4), a2 = span(t, 1.4, 3.2), a3 = span(t, 2.4, 4.0);
  g.globalAlpha = a1 * 0.9; g.font = '112px "Fell"'; g.fillText('The Milkmaid', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& Her Pail', 960, 365 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 450);
  g.restore();
  g.save(); g.globalAlpha = span(t, 0.2, 1.4);
  pool(g, 1240, TITLE_Y + 4, 300, 20, '#8a7058', 0.2);
  const cs = 0.8, ms = 0.95;
  g.save(); g.translate(1250, TITLE_Y); g.scale(cs, cs); R.cow.shadow(g, titleCow(t)); R.cow.drawAt(g, titleCow, t, { since: 0 }); g.restore();
  g.save(); g.translate(720, TITLE_Y); g.scale(-ms, ms); R.molly.shadow(g, titleMolly(t)); R.molly.drawAt(g, titleMolly, t, { since: 0 }); g.restore();
  g.restore();
}

// ================================================================ THE FARMYARD AT DAWN (n01 .. n06)
// Buttercup stands in the yard in front of the byre, facing left; Molly sits on her stool at Buttercup's hind end,
// milking into the pail. "called Molly": she looks round at us; n02: rosy cheeks, a giggle, and a head so full of
// daydreams that little bubbles of them rise and crowd above her (and pop). n03: Buttercup looks back at her name, the
// hens cluck and scratch, the sun clears the hills. n04: close on the milking: the two squirts land on "Swish, swish",
// the pail froths up, and Buttercup's tail swishes in time with the squeezes. m01: Molly pats Buttercup, admires the
// milk, proud bounce; a moo. n05: Mother is leaning on the gate (behind it: it hides her skirts) with a kind smile; w01
// close on her: "Take the milk to market" (pointing the way), "you may keep" (an open hand), "But mind how you go!" (a
// wagging finger). m02: Molly delighted, hands clasped, "I promise!" with a nod; she stands, kneels and takes the pail
// -- cut on the action to the wide: she rises with it on her head, turns, and skips off; Mother waves from the gate.
const fs = (y) => FARM.personH(y) / 440;          // page px per rig unit for someone standing at page y (Mother: 440 units tall)
const F = { cowX: 1560, cowY: 838, mY: 862, mumX: 1118, mumY: 705 };
const CUT_C = 79.5;                               // the cut on the action: kneeling at the pail -> rising with it on her head
const MILK_AT = [110, 8, -212], GIVE_Y = -140;
const MILK_RATE = 1.852, milkPh = (t) => MILK_RATE * (t - WORD.swish1) + 0.25;   // a squeeze (and a squirt) lands on each "swish"
let farmCast, PAILF;
function makeFarmCast() {
  const cow = actor({ name: 'cow', rig: R.cow, s: fs(F.cowY), x0: F.cowX, y: F.cowY, face0: -1,
    pose: (t) => ({ chew: 1 - hold(t, 59.3, 60.3, 0.3),
      lookBack: 0.45 * bump(t, WORD.buttercup - 0.3, WORD.buttercup + 0.5, 35.0, 36.0) + 0.85 * bump(t, 50.9, 51.7, 58.9, 60.0) + 0.45 * bump(t, 46.2, 47.0, 48.8, 49.6),
      headTurn: 0.4 * bump(t, 8.5, 10.0, 13.0, 14.5) + 0.3 * bump(t, 61.0, 62.0, 70.0, 71.5) + 0.35 * bump(t, 81.0, 82.0, 85, 86) + 0.3 * bump(t, 37.6, 38.6, 40.4, 41.0),
      happy: 0.8 * bump(t, 53.4, 53.8, 55.6, 56.0) + 0.6 * bump(t, 57.4, 57.8, 58.8, 59.2) + 0.5 * bump(t, 20.0, 20.4, 21.0, 21.4) + 0.6 * bump(t, 47.2, 47.6, 48.6, 49.0),
      tailSwish: 0.8 * bump(t, 11.5, 12.0, 13.0, 13.5) + 0.7 * bump(t, 24.0, 24.4, 25.4, 25.8) + bump(t, WORD.swished - 0.4, WORD.swished, 49.0, 49.8) + 0.7 * bump(t, 68.0, 68.4, 69.4, 69.8),
      tailPh: milkPh(t) / 2,
      moo: 0.75 * bump(t, 59.3, 59.65, 60.0, 60.4) }) });
  // the pail stands under the udder, the stool behind it; Molly's milking hands reach the teats
  const u = R.cow.udderAt({ t: 0 }, cow.tf(0)), teats = u.teats;
  const tx = teats.reduce((a, q) => a + q.x, 0) / teats.length, ms = fs(F.mY);
  PAILF = { x: tx - 20, y: 850, s: fs(850), teats };
  const MX = tx + 34 * ms + 34;
  const molly = actor({ name: 'molly', rig: R.molly, s: ms, x0: MX, y: F.mY, face0: -1,
    turns: [{ a: 81.0, b: 81.9, swap: 81.95 }],
    moves: [{ t0: 77.9, t1: 78.6, by: -0.5 * 140 * ms }, { t0: 82.1, t1: 85.6, by: 3.5 * 140 * ms }],
    pose: (t) => {
      const after = t >= CUT_C;
      return {
        sit: 1 - sm(t, 77.0, 77.9), milk: 1 - sm(t, 50.2, 50.8), milkAt: MILK_AT, milkPhase: milkPh(t),
        pailOn: after ? 'head' : 'none', pailHands: after ? 2 - sm(t, 80.6, 81.3) : 0, milkLevel: 0.85,
        kneel: after ? 1 - sm(t, CUT_C + 0.05, CUT_C + 0.9) : sm(t, 78.45, 79.25),
        give: after ? 0 : sm(t, 78.75, 79.45), giveY: GIVE_Y,
        mouth: Math.max(say('m01', t), say('m02', t)) * 0.9,
        headTurn: 0.65 * bump(t, 19.6, 20.2, 22.6, 23.4) + 0.3 * bump(t, 60.4, 61.4, 72.0, 73.0) + 0.3 * bump(t, 46.4, 47.0, 48.4, 49.0) + 0.3 * hold(t, 73.0, 77.0),
        happy: 0.7 * bump(t, 19.9, 20.3, 21.2, 21.7) + 0.8 * bump(t, WORD.laugh - 0.1, WORD.laugh + 0.2, 24.5, 25.0) + 0.6 * bump(t, 51.0, 51.3, 51.9, 52.3)
          + 0.6 * bump(t, 57.2, 57.5, 58.4, 58.9) + 0.6 * bump(t, 63.0, 63.4, 64.0, 64.4) + 0.8 * bump(t, 73.6, 73.9, 74.6, 75.0) + 0.5 * bump(t, CUT_C + 0.6, CUT_C + 1.0, 80.6, 81.0),
        smile: 0.75, eyeBig: 0.5 * bump(t, 68.9, 69.1, 69.8, 70.2) + 0.4 * bump(t, WORD.frothy - 0.2, WORD.frothy + 0.1, 45.6, 46.0),
        gaze: 0.7 * bump(t, 25.1, 25.8, 28.4, 29.0) - 0.6 * bump(t, 53.4, 53.8, 55.4, 55.9) - 0.55 * bump(t, 42.9, 43.4, 45.8, 46.3) - 0.6 * bump(t, 78.3, 78.7, 79.3, 79.5) + 0.15 * hold(t, 61, 72),
        nod: 0.1 * bump(t, 25.1, 25.8, 28.4, 29.0) - 0.1 * bump(t, 53.4, 53.8, 55.4, 55.9) - 0.12 * bump(t, WORD.promise - 0.1, WORD.promise + 0.15, WORD.promise + 0.3, WORD.promise + 0.55)
          + 0.06 * Math.sin((t - 46.4) * TAU * MILK_RATE / 2) * bump(t, 46.4, 46.9, 48.6, 49.2),          // nodding in time with the swishes
        stroke: bump(t, 51.0, 51.5, 53.0, 53.5), strokeF: 96, strokeY: -262,
        gasp: 0.8 * bump(t, 72.95, 73.15, 73.6, 74.0) + 0.5 * bump(t, 27.0, 27.2, 27.7, 28.0), bounce: 0.6 * bump(t, 57.3, 57.6, 58.4, 58.8) + bump(t, 74.0, 74.3, 75.0, 75.4) + 0.4 * bump(t, 23.6, 23.9, 24.4, 24.8),
        clasp: 0.8 * bump(t, 73.6, 74.0, 76.4, 76.9),
        skip: after ? 0.7 * sm(t, 82.2, 82.9) : 0,
      };
    } });
  // Mother: leaning on the gate (drawn behind it), arms folded on the top rail; then talking; then waving Molly off
  const mum = actor({ name: 'mum', rig: R.mum, s: fs(F.mumY), x0: F.mumX, y: F.mumY, face0: 1,
    visible: (t) => t > 50,
    pose: (t) => ({ mouth: say('w01', t), bend: 0.2 * (1 - sm(t, 64.3, 64.9)) + 0.12 * sm(t, 71.8, 72.6) * (1 - sm(t, 80.6, 81.2)),
      clasp: 0.9 * (1 - sm(t, 64.6, 65.0)) + 0.9 * sm(t, 72.0, 72.6) * (1 - sm(t, 81.0, 81.4)),
      happy: 0.7 * bump(t, WORD.kind - 0.1, WORD.kind + 0.3, 63.9, 64.4) + 0.45 * bump(t, 74.0, 74.4, 75.6, 76.1) + 0.4 * bump(t, 82, 82.4, 84, 85),
      headTilt: 0.14 * bump(t, 62.6, 63.2, 64.2, 64.7) + 0.08 * hold(t, 69.8, 71.8), smile: 0.75 + 0.15 * hold(t, 62.5, 86),
      point: 0.8 * bump(t, 65.2, 65.6, 66.6, 67.1) + 0.9 * bump(t, WORD.mind - 0.25, WORD.mind + 0.1, 71.4, 71.9),
      reach: 0.7 * bump(t, 67.8, 68.2, 69.2, 69.6), nodding: 0.6 * bump(t, 70.0, 70.3, 71.2, 71.6) + 0.5 * bump(t, 76.6, 76.9, 77.6, 78.0),
      wave: bump(t, 81.6, 82.0, 85.0, 85.5), headTurn: 0.35 * bump(t, 64.6, 65.2, 71.6, 72.2) + 0.2 * bump(t, 81.6, 82.2, 85, 85.5) }) });
  // hens and chicks pecking about the yard
  const hen = (name, rig, x, y, f, pose) => actor({ name, rig, s: fs(y), x0: x, y, face0: f, pose });
  const hens = [
    hen('hen1', R.hens[0], 1215, 858, 1, (t) => ({ pecking: 1 - hold(t, WORD.hens - 0.2, 37.6, 0.3), cluck: hold(t, WORD.clucked - 0.1, 37.4, 0.25) + hold(t, 59.8, 60.6, 0.2) })),
    hen('hen2', R.hens[1], 1312, 872, -1, (t) => ({ cluck: hold(t, WORD.clucked + 0.1, 37.0, 0.25) + hold(t, 66.5, 67.4, 0.3),
      scratch: phase(t, WORD.scratched - 0.1, 1.6) || phase(t, 12.0, 1.6) || phase(t, 54.6, 1.6) || phase(t, 74.2, 1.6), pecking: 0.6 * hold(t, 14, 19) + 0.6 * hold(t, 44, 52) })),
    hen('hen3', R.hens[2], 940, 748, -1, (t) => ({ pecking: 1 - hold(t, 35.8, 37.6, 0.3), cluck: hold(t, 36.0, 37.2, 0.3), scratch: phase(t, 37.0, 1.6) })),
    hen('chick1', R.chicks[0], 1178, 864, 1, (t) => ({ peep: hold(t, 36.3, 37.3, 0.2) + hold(t, 9.5, 10.4, 0.2), peck: phase(t, 13.0, 0.9) || phase(t, 17.5, 0.9) || phase(t, 33.0, 0.9) || phase(t, 56.0, 0.9), hop: phase(t, 24.0, 0.8) || phase(t, 36.6, 0.8) || phase(t, 74.4, 0.8) })),
    hen('chick2', R.chicks[1], 1262, 878, -1, (t) => ({ peep: hold(t, 36.6, 37.6, 0.2), peck: phase(t, 11.0, 0.9) || phase(t, 19.0, 0.9) || phase(t, 31.5, 0.9) || phase(t, 62.0, 0.9), hop: phase(t, 37.0, 0.8) || phase(t, 75.0, 0.8) })),
  ];
  farmCast = { cow, molly, mum, hens };
}
// how hard each squirt is (strongest on the two "swish"es)
const squirt = (t, i) => Math.pow(Math.max(0, Math.sin((milkPh(t) + i * 0.5) * TAU)), 0.6) * (0.8 + 0.5 * bump(t, 40.9, 41.1, 41.9, 42.3));
// everything in the yard, far to near, in the dawn light
function farmActors(h, t, since0) {
  const { cow, molly, hens } = farmCast, items = [];
  items.push(act(cow, since0, { t }));
  // the pail (while it stands on the ground) and the milk streaming into it, frothing up
  if (t < CUT_C) items.push({ y: PAILF.y, draw: (hh) => {
    const lvl = lerp(0.3, 0.88, sm(t, 6, 47));
    R.molly.drawPail(hh, PAILF.x, PAILF.y, 0, lvl, { scale: PAILF.s, face: 1, bail: 1.2 });
    const mk = 1 - sm(t, 50.0, 50.6), rim = PAILF.y - PAIL.H * PAILF.s + 4;
    // froth: little bubbles on the milk, more and more ("all warm and frothy")
    const fk = 0.3 + 0.7 * sm(t, 42.5, 45.2);
    hh.save(); for (let i = 0; i < 9; i++) { const a = i * 2.39 + t * 0.4, rr = (8 + (i * 7) % 15) * PAILF.s * 1.6, bx = PAILF.x + Math.cos(a) * rr, by = rim + 1 + Math.sin(a) * rr * 0.22;
      hh.globalAlpha = fk * (0.6 + 0.4 * Math.sin(t * 2 + i)); hh.fillStyle = '#fffdf6'; hh.beginPath(); hh.arc(bx, by, (2.2 + (i % 3)) * PAILF.s * 1.4, 0, TAU); hh.fill(); }
    hh.restore();
    if (mk > 0) PAILF.teats.slice(1, 3).forEach((q, i) => milkStream(hh, q.x - 2, q.y + 6, PAILF.x - 4 + i * 9, rim, mk * squirt(t, i), t, i));
  } });
  items.push({ y: F.mY - 0.5, draw: (hh) => drawStool(hh, farmCast.stoolX, F.mY, molly.s) });
  items.push(act(molly, since0, { t }));
  for (const A of hens) items.push(act(A, since0, { t }));
  tinted(h, '#f0a080', 0.07, (hh) => drawItems(hh, items));
}
// Mother behind the gate
const farmMum = (h, t, since0) => tinted(h, '#f0a080', 0.07, (hh) => drawActor(hh, farmCast.mum, t, since0));
const camFarmA = (t) => camPath(t, view(1000, 470, 1.12), [
  [7.2, 13.0, view(1150, 520, 1.14)],                        // the valley, the dewy grass
  [13.6, 16.8, view(1060, 560, 1.22)],                       // the apple tree leaning over the gate
  [17.4, 20.4, view(1590, 690, 1.95)],                       // "...a young milkmaid called Molly!"
  [25.0, 26.4, view(1580, 640, 1.9)],                        // room above her head for the daydreams
  [30.4, 32.8, view(1520, 715, 1.6)],                        // she milked Buttercup
  [34.9, 36.3, view(1290, 790, 1.85)],                       // the hens clucked and scratched
  [37.4, 39.8, view(1280, 560, 1.15)],                       // the sun came up over the hills
]);
const camFarmB = (t) => camPath(t, view(1600, 770, 2.35), [    // n04 (cut in at 40.9) .. m01 .. n05
  [42.6, 44.2, view(1585, 795, 2.6)],                        // "went the milk into the pail"
  [45.6, 47.2, view(1640, 745, 2.05)],                       // Buttercup swished her tail in time
  [49.8, 51.2, view(1600, 738, 2.2)],                        // m01
  [59.6, 61.4, view(1290, 690, 1.7)],                        // Mother leaning on the gate
  [61.4, 63.4, view(1035, 615, 2.9)],                        // her kind smile; w01 close on her (Buttercup out of frame)
  [65.4, 72.6, view(1028, 608, 3.0)],
]);
const camFarmD = (t) => camPath(t, view(1470, 735, 1.75), [[76.8, 79.3, view(1600, 760, 2.1)]]);  // m02: Molly delighted; to the pail
const camFarmC = (t) => camPath(t, view(1420, 630, 1.3), [[81.6, 85.5, view(1520, 640, 1.3)]]);   // the wide, from the cut
function drawFarmMorning(g, t, c, since0) {
  S.paperBg(g);
  drawFarm(g, t, c, 'dawn', { mistLift: sm(t, 6, 30), mistK: 0.5, sunK: 1 + 0.7 * bump(t, 37.6, 39.0, 40.4, 41.5),
    beforeGate: (h) => farmMum(h, t, since0), actors: (h) => farmActors(h, t, since0),
    after: (h) => { if (t > 24.5 && t < 32) { const hd = R.molly.headAt(farmCast.molly.poseFn, t, farmCast.molly.tf(t)); headBubbles(h, t, hd.x, hd.y - 40); } } });
}

// ================================================================ THE LANE (n06 .. n10)
// The side-on travelling set: Molly walks left to right at page x LX, the lane scrolling under her at exactly her
// walking speed. Skipping at first ("off she went ... past the buttercups and the bumblebees"), then slower under the
// heavy pail in the warm sun; "she began to dream": the rosy cloud swells up above the lane ahead of her, its pictures
// melting one into the next (eggs, the hatching chicks, the fat hens, the blue dress in the shop, the fair). n08: a
// little skip over the bridge -- the milk goes "slosh" in the pail (a splash leaps out), but her eyes stay on the dream.
// She stops for "like this!", the toss, the pail flies off; "Splash!"; a close look at the pail on its side and the milk
// glugging out into a great white puddle. m07: the dream bursts into little bubbles that pop as she names what was in
// them. n10: she trudges to the pail -- cut on the action -- and peeps into it: not a drop; a rueful shake.
const LS = 0.95, LSTR = 140 * LS, LX = 820;
const TOSS0 = 137.6, TOSSD = 7.0, RELEASE = TOSS0 + TOSSD * TOSS_RELEASE, SPLASH = WORD.splash;
const STOP = 137.3;                               // she stops on the stony bit (the near verge is clear of tall plants there)
const DROPS_T = WORD.slosh - 0.1;                 // the slosh
const CUT_P = 165.75;                             // the cut on the action: kneeling at the pail -> holding it up
let laneScroll, laneMolly, LPH0, FLIGHT, PWALK;
const laneY = (sc) => LANE_PAN.groundAt(LX, sc);
const dreamW = (t) => 0.85 * bump(t, 92.4, 93.6, 113.6, 114.2) + 0.6 * bump(t, 116.9, 117.5, 130.2, 130.8) + 0.5 * bump(t, 131.0, 131.6, 135.6, 136.2);
function makeLane() {
  const keys = [[83.0, 0, 150], [86.0, 430], [88.0, 620], [100, 1420], [113.6, 2340], [115.0, 2560], [116.8, 2830], [125, 3380], [131, 3860], [135.5, 4320], [STOP, 4500, 0]];
  const D = keys[keys.length - 1][1], Dq = Math.round(D / (LSTR / 2)) * (LSTR / 2);
  keys[keys.length - 1][1] = Dq;
  laneScroll = monotone(keys);
  const sc = (t) => laneScroll(Math.min(t, STOP));
  LPH0 = 0;
  const skipW = (t) => 0.65 * (1 - sm(t, 86.4, 87.6)) + 0.75 * bump(t, 113.7, 114.2, 116.4, 117.0) + 0.45 * bump(t, 131.2, 131.8, 135.4, 136.4);
  // after the spill: a few slow steps to the pail (distance-driven), stopping with both feet down
  PWALK = { t0: 163.7, t1: 165.3, d: 0 };
  const walkX = (t) => PWALK.d * walkDist(clamp((t - PWALK.t0) / (PWALK.t1 - PWALK.t0)));
  laneMolly = {
    rig: R.molly, s: LS,
    x: (t) => LX + walkX(t), y: (t) => laneY(sc(t)),
    face: () => 1,
    since: (t, s0) => (t >= CUT_P ? Math.max(s0, CUT_P) : s0),
    st(t) {
      const dw = dreamW(t), toss = phase(t, TOSS0, TOSSD), after = t >= CUT_P;
      const pw = bump(t, PWALK.t0 - 0.15, PWALK.t0 + 0.3, PWALK.t1 - 0.3, PWALK.t1 + 0.15);
      return { t, walk: LPH0 + sc(t) / LSTR + Math.abs(walkX(t)) / LSTR, walkAmt: Math.max(1 - sm(t, STOP - 0.35, STOP + 0.1), pw), skip: skipW(t) * (1 - sm(t, STOP - 0.6, STOP)),
        sadWalk: pw,
        pailOn: t < RELEASE ? 'head' : after ? 'hand' : 'none', pailHands: (1 - dw) * (1 + 0.8 * bump(t, 87.6, 88.2, 90.0, 90.8)) + 0.8 * bump(t, 116.2, 116.4, 116.8, 117.2), milkLevel: after ? 0 : 0.85,
        pailTilt: 0.12 * Math.sin((t - DROPS_T) * 14) * Math.exp(-Math.max(0, t - DROPS_T) * 2.2) * (t > DROPS_T ? 1 : 0),
        daydream: dw, toss, tossSurprise: 1,
        give: after ? 1 : sm(t, 165.25, 165.75), giveY: after ? lerp(-160, -262, sm(t, 167.3, 168.1)) * (1 - 0) - 30 * bump(t, 169.5, 169.8, 170.4, 170.8) : GIVE_Y,
        kneel: after ? 1 - sm(t, CUT_P + 0.05, CUT_P + 1.0) : sm(t, 164.95, 165.7),
        bodyX: after ? 3 * Math.sin(t * 22) * bump(t, 169.5, 169.7, 170.5, 170.8) : 0,
        mouth: Math.max(say('m03', t), say('m04', t), say('m05', t), say('m06', t), say('m07', t)) * 0.9,
        happy: 0.6 * bump(t, 98.0, 98.4, 99.0, 99.4) + 0.7 * bump(t, 105.2, 105.5, 106.2, 106.6) + 0.6 * bump(t, 111.3, 111.7, 112.4, 112.9) + 0.4 * bump(t, 84.4, 84.8, 85.8, 86.3),
        eyeBig: 0.6 * bump(t, 104.3, 104.6, 105.2, 105.7) + 0.7 * bump(t, 125.2, 125.5, 126.4, 127.0) + 0.5 * bump(t, 141.4, 141.6, 142.9, 143.5) + 0.4 * bump(t, 169.4, 169.7, 170.6, 171.0),
        gasp: 0.85 * bump(t, 125.25, 125.55, 126.1, 126.6) + bump(t, WORD.gasp, WORD.gasp + 0.2, 142.2, 142.8) + 0.9 * bump(t, 150.95, 151.2, 152.3, 152.8),
        sad: (sm(t, 142.6, 143.8) * (0.7 + 0.3 * sm(t, 161.9, 163.2))) * (1 - 0.5 * sm(t, 171.6, 172.4)), tear: sm(t, 161.6, 163.6) * (1 - sm(t, 167, 168)),
        browUp: 0.6 * bump(t, 171.7, 172.2, 173.8, 174.4),
        gaze: (-0.55 * hold(t, 143.4, 150.6) - 0.5 * hold(t, 153.3, 154.6) + 0.55 * (bump(t, 155.2, 155.5, 156.0, 156.4) + bump(t, 156.8, 157.1, 157.7, 158.0) + bump(t, 158.1, 158.4, 159.0, 159.4) + bump(t, 160.0, 160.3, 161.0, 161.5))
          + 0.5 * bump(t, 128.4, 128.9, 129.8, 130.4) - 0.9 * hold(t, 167.7, 171.4, 0.3) - 0.5 * hold(t, 163.6, 165.6)),
        headTurn: 0.25 * (bump(t, 155.2, 155.6, 156.0, 156.4) + bump(t, 160.0, 160.4, 161.0, 161.5)) - 0.2 * bump(t, 156.8, 157.2, 157.8, 158.2) + 0.55 * bump(t, 171.6, 172.3, 173.9, 174.5) - 0.12 * hold(t, 167.7, 171.4),
        nod: -0.1 * hold(t, 162.6, 164.5) - 0.22 * hold(t, 167.8, 171.3, 0.3) + 0.18 * bump(t, 128.4, 128.9, 129.8, 130.4),
      };
    },
    tf(t) { return { x: laneMolly.x(t), y: laneY(sc(t)), scale: LS, face: -laneMolly.face(t) }; },
    visible: () => true,
  };
  laneMolly.poseFn = (tt) => laneMolly.st(tt);
  // the pail's flight: thrown from its last motion on her head; the fall is timed to land exactly on "Splash!"
  const o = laneMolly.tf(RELEASE), p0 = R.molly.pailAt(laneMolly.poseFn, RELEASE - 1e-3, o), p1 = R.molly.pailAt(laneMolly.poseFn, RELEASE - 1 / 30 - 1e-3, o);
  const T = SPLASH - RELEASE, gr = 2300, gy = laneY(Dq) + 2;
  const v = [(p0.x - p1.x) * 30 + 150, (gy - p0.y - 0.5 * gr * T * T) / T], a1 = Math.PI / 2 + 0.35, w = (a1 - p0.angle) / T;
  FLIGHT = { p0, v, w, gr, T, landX: p0.x + v[0] * T, landY: gy, a1, dir: 1, a0: p0.angle };
  // the walk to the pail: stop so her kneeling hands are over it
  const want = FLIGHT.landX + 30 - 70 * LS - LX, half = LSTR / 2;
  PWALK.d = Math.max(half, Math.round(want / half) * half);
  const cx = FLIGHT.landX + 40, PX = LX + PWALK.d;
  camLaneMoves = [                                           // medium shots: she is ~40-45% of the frame, left of centre
    [84.0, 86.4, view(1010, 672, 1.88)],                       // past the buttercups and the bumblebees
    [87.4, 90.6, view(990, 680, 1.8)],                         // the pail was heavy, the sun was warm
    [91.0, 93.4, view(1000, 680, 1.8)],                        // the dream begins: room for the cloud
    [113.4, 115.0, view(960, 672, 1.88)],                      // n08: the skip, the slosh
    [118.0, 120.4, view(1000, 680, 1.8)],
    [131.6, 136.8, view(950, 700, 1.95)],                      // m06: closer, toward the toss
    [137.2, 139.2, view(920, 700, 2.05)],                      // the toss: the flick and the pail flying off, big
    [142.5, 143.8, view(cx - 10, 700, 1.75)],                  // "Down came the pail": onto the pail glugging out at her feet
    [143.8, 147.6, view(cx + 10, 708, 1.9)],
    [147.6, 149.8, view(915, 668, 1.65)],                      // "...in a great white puddle"; m07
    [163.2, 165.6, view(PX - 10, 690, 1.75)],                  // to the pail
    { cut: CUT_P, v: view(PX + 30, 728, 1.95) },                // cut on the action: she lifts it and peeps in
    [CUT_P, 168.4, view(PX + 30, 722, 2.1)],
    [171.2, 173.8, view(PX + 20, 712, 1.9)],
  ];

  console.warn('[story] pail flight', JSON.stringify({ p0x: Math.round(p0.x), p0y: Math.round(p0.y), T: T.toFixed(2), land: Math.round(FLIGHT.landX), walk: Math.round(PWALK.d) }));
}
// the pail: on the head (drawn by the rig), flying, landing on its side, the milk splashing out and spreading
function pailFlight(t) {
  const F = FLIGHT, dt = t - RELEASE;
  if (dt < 0 || t >= CUT_P) return null;
  if (dt < F.T) return { x: F.p0.x + F.v[0] * dt, y: F.p0.y + F.v[1] * dt + 0.5 * F.gr * dt * dt, a: F.p0.angle + F.w * dt, milk: lerp(0.85, 0.5, clamp(dt / F.T)), flying: true };
  const u = dt - F.T, k = ease(clamp(u / 0.35)), bounce = Math.sin(clamp(u / 0.3) * Math.PI) * 10 * (1 - k);
  const aEnd = F.dir * (Math.PI / 2 - 0.12), rock = 0.05 * Math.sin(u * 9) * Math.exp(-u * 2.5);
  return { x: F.landX + F.v[0] * 0.06 * ease(clamp(u / 0.5)), y: lerp(F.landY, F.landY - 26 * LS, k) - bounce, a: lerp(F.a1, aEnd, k) + rock, milk: lerp(0.5, 0, sm(t, 143.0, 147.5)), landed: u };
}
// the great white puddle: grows as the pail glugs out ("Down came the pail ... spilled out ... in a great white puddle")
const PUDDLE = (t) => 0.08 + 0.5 * ease(clamp((t - SPLASH) / 0.8)) + 0.42 * sm(t, 143.2, 149.4);
function drawPuddle(g, t) {
  if (t < SPLASH) return;
  const F = FLIGHT, sx = F.landX + F.dir * 110 * LS;
  drawSpill(g, sx, F.landY + 4, PUDDLE(t), t, { scale: LS * 2.0, seed: 7 });
}
function drawPailFlight(g, t) {
  const p = pailFlight(t); if (!p) return;
  const F = FLIGHT;
  if (p.landed !== undefined) {
    const sx = p.x + F.dir * 70 * LS, u = p.landed;
    // the first big splash: droplets leaping up and falling back
    if (u < 0.9) for (let i = 0; i < 26; i++) {
      const ang = -Math.PI / 2 + (noise1(i * 3.7, 2) - 0.5) * 2.4 + F.dir * 0.35, sp = 300 + 420 * noise1(i * 1.3, 5), x = sx + Math.cos(ang) * sp * u, y = F.landY - 6 + Math.sin(ang) * sp * u + 1300 * u * u;
      if (y > F.landY + 8) continue;
      g.fillStyle = `rgba(253,250,240,${0.92 * (1 - u / 0.9)})`; g.beginPath(); g.ellipse(x, y, 8 - i % 4, 9.5 - i % 4, ang, 0, TAU); g.fill();
    }
    // the milk glugging out of the mouth of the pail lying on its side, in pulses
    const gl = bump(t, 142.6, 143.2, 146.8, 147.8);
    if (gl > 0) { const mx = p.x + Math.sin(p.a) * PAIL.H * LS * 0.98, my = p.y - Math.cos(p.a) * PAIL.H * LS * 0.98 + 4, pulse = 0.6 + 0.4 * Math.sin(t * 9);
      g.save(); g.fillStyle = `rgba(253,250,240,${0.92 * gl})`; g.beginPath(); g.ellipse(mx + 12 * LS, F.landY - 8 * LS, 20 * LS * pulse + 8, 9 * LS * pulse + 3, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(mx, my - 16 * LS); g.quadraticCurveTo(mx + 20 * LS * pulse, my - 10 * LS, mx + 26 * LS, F.landY - 8); g.lineTo(mx + 8, F.landY - 6); g.quadraticCurveTo(mx, my, mx, my + 10 * LS); g.closePath(); g.fill(); g.restore();
      // a bubble or two popping at the glug
      const bp = (t * 1.4) % 1; g.save(); g.strokeStyle = `rgba(255,255,255,${0.8 * gl * (1 - bp)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(mx + 10 * LS, my - 4 - 10 * bp, 3 + 5 * bp, 0, TAU); g.stroke(); g.restore(); }
  } else {
    // a slosh of milk leaving the rim as it tips
    const dt = t - RELEASE;
    g.save(); g.fillStyle = 'rgba(252,248,238,0.92)';
    for (let i = 0; i < 9; i++) { const d = dt - i * 0.03; if (d < 0.02) continue;
      const a = F.a0 + F.w * d, rx = F.p0.x + F.v[0] * d + Math.sin(a) * PAIL.H * LS * 0.95, ry = F.p0.y + F.v[1] * d + 0.5 * F.gr * d * d - Math.cos(a) * PAIL.H * LS * 0.95;
      const e = dt - d; g.beginPath(); g.ellipse(rx + (F.v[0] * 0.6 + 60) * e, ry + (F.v[1] * 0.8 - 80) * e + 0.5 * F.gr * e * e, 6.5 - i * 0.5, 5 - i * 0.35, a, 0, TAU); g.fill(); }
    g.restore();
  }
  R.molly.drawPail(g, p.x, p.y, p.a, p.milk, { scale: LS, face: 1, bail: 1.35 });
}
// "The milk went slosh in the pail": a splash leaps out of the pail on her head and falls behind her
function drawSlosh(g, t) {
  const u = t - DROPS_T; if (u < 0 || u > 1.1) return;
  const p = R.molly.pailAt(laneMolly.poseFn, t, laneMolly.tf(t)), top = [p.x + Math.sin(p.angle) * PAIL.H * LS, p.y - Math.cos(p.angle) * PAIL.H * LS];
  g.save();
  for (let i = 0; i < 9; i++) {
    const ang = -Math.PI / 2 + (i - 4) * 0.22 - 0.25, sp = 220 + 90 * noise1(i * 2.1, 8), x = top[0] + Math.cos(ang) * sp * u - 60 * u, y = top[1] + Math.sin(ang) * sp * u + 900 * u * u;
    const a = 0.92 * (1 - sm(u, 0.7, 1.1)); g.fillStyle = `rgba(253,250,240,${a})`; g.beginPath(); g.ellipse(x, y, 5.5 - (i % 3), 6.5 - (i % 3), ang, 0, TAU); g.fill();
  }
  // the crest of the slosh standing up over the rim for a moment
  const cr = bump(u, 0, 0.08, 0.2, 0.4); if (cr > 0) { g.fillStyle = `rgba(253,250,240,${0.95 * cr})`; g.beginPath(); g.ellipse(top[0] - 6, top[1] - 10 * cr, 22 * LS, 12 * cr * LS, -0.2, 0, TAU); g.fill(); }
  g.restore();
}
// the dream: which pictures, melting one into the next
function dreamState(t) {
  if (t < 109.4) return { scene: 'eggs' };
  if (t < 120.6) return { scene: 'hens', from: 'eggs', mix: sm(t, 109.4, 110.9) };
  if (t < 130.9) return { scene: 'shop', from: 'hens', mix: sm(t, 120.6, 122.1) };
  return { scene: 'fair', from: 'shop', mix: sm(t, 130.9, 132.3) };
}
const EGGS = [1, 2, 4, 5, 6];                       // the dream basket's eggs that are bought (spots), each hatching a chick
const eggAppear = (t, i) => sm(t, WORD.eggs - 0.1 + i * 0.35, WORD.eggs + 0.3 + i * 0.35) * 0.5 + 0.5 * sm(t, WORD.basketful + i * 0.2, WORD.basketful + 0.5 + i * 0.2);
const eggCrack = (t, i) => sm(t, WORD.hatch - 0.15 + i * 0.16, WORD.hatch + 0.95 + i * 0.16);
const dreamHen = (i) => (t) => ({ t, walk: 2.2 * walkDist(clamp((t - 110.4 - i * 0.2) / 1.8)), walkAmt: bump(t, 110.3 + i * 0.2, 110.6 + i * 0.2, 112.0 + i * 0.2, 112.3 + i * 0.2),
  cluck: hold(t, 111.4 + i * 0.25, 112.6 + i * 0.2, 0.25), pecking: hold(t, 112.8, 120, 0.3), happy: 0.4 });
const dreamChick = (i) => (t) => ({ t, peep: hold(t, WORD.fluffy + i * 0.15, WORD.fluffy + 0.6 + i * 0.15, 0.15) + hold(t, WORD.peeping + i * 0.2, WORD.peeping + 0.7 + i * 0.2, 0.15) });
const blueMolly = (t) => ({ t, twirl: phase(t, WORD.everyone - 0.2, 2.6), toss: phase(t, WORD.toss - 0.44 * 2.5, 2.5), smile: 0.9, happy: 0.4 * hold(t, 131.4, 132.4) + 0.5 * bump(t, 134.0, 134.4, 135.2, 135.7) });
// the fair's onlookers: two little faces in the crowd ("oh, look at Molly!")
function dreamInside(g, t, x, y, w, h) {
  const ds = dreamState(t), bob = Math.sin(t * 0.8) * 4, Y = y + bob;
  const aOf = (sc) => (ds.scene === sc ? (ds.from ? ease(ds.mix) : 1) : ds.from === sc ? 1 - ease(ds.mix) : 0);
  const aE = aOf('eggs');
  if (aE > 0) {
    const spots = dreamSpot('eggs', 'eggs', x, Y, w, h), es = h / 520 * 48;
    g.save(); g.globalAlpha *= aE;
    EGGS.map((si, i) => [si, i]).sort((a, b) => spots[a[0]][1] - spots[b[0]][1]).forEach(([si, i]) => {
      const k = eggAppear(t, i); if (k <= 0) return;
      const [ex, ey] = spots[si], s = es * (0.9 + 0.1 * (si % 3)) * (0.6 + 0.4 * k), cr = eggCrack(t, i);
      g.save(); g.globalAlpha *= k; drawDreamEgg(g, ex, ey, s, cr, ['#f4e6cc', '#e8cca4', '#f8eedc', '#d8b088', '#f0dcc0', '#ead2b0', '#f6e8d0'][si], si); g.restore();
      const rise = ease(clamp((cr - 0.55) / 0.4));
      if (rise > 0) {
        const grow = 1 + 0.45 * sm(t, WORD.grow - 0.3, WORD.grow + 0.9), cs = es / 34 * 0.95 * grow, cy = ey - s * 0.3 + (1 - rise) * s * 0.7;
        g.save(); g.beginPath(); g.rect(ex - 200, ey - s * 0.5 - 400, 400, 400); g.clip();
        g.translate(ex, cy); g.scale((i % 2 ? 1 : -1) * cs, cs); R.chicks[i % 2].drawAt(g, dreamChick(i), t, { since: 100 }); g.restore();
      }
    });
    g.restore();
  }
  const aH = aOf('hens');
  if (aH > 0) {
    g.save(); g.globalAlpha *= aH;
    ['hen1', 'hen2', 'hen3'].forEach((n, i) => {
      const [hx, hy] = dreamSpot('hens', n, x, Y, w, h), hs = h / 470 * 0.62 * (i === 1 ? 1.08 : 1), f = i === 2 ? 1 : -1;
      const fn = dreamHen(i), D = 2.2 * R.hens[i].STRIDE * hs, wd = walkDist(clamp((t - 110.4 - i * 0.2) / 1.8));
      g.save(); g.translate(hx + (f > 0 ? 1 : -1) * D * (1 - wd), hy);
      g.scale(f * hs, hs); R.hens[i].shadow(g, fn(t)); R.hens[i].drawAt(g, fn, t, { since: 108 }); g.restore();
    });
    g.restore();
  }
  const aF = aOf('fair');
  if (aF > 0) {
    const [mx, my] = dreamSpot('fair', 'molly', x, Y, w, h), bs = h / 470 * 0.45;
    g.save(); g.globalAlpha *= aF; g.translate(mx, my); g.scale(-bs, bs); R.blue.shadow(g, blueMolly(t)); R.blue.drawAt(g, blueMolly, t, { since: 129 }); g.restore();
  }
  const aS = aOf('shop');
  if (aS > 0) {
    const [dx, dy] = dreamSpot('shop', 'dress', x, Y, w, h), k = aS * (bump(t, WORD.blue - 0.2, WORD.blue + 0.3, 127.4, 128.0) + bump(t, WORD.sky - 0.2, WORD.sky + 0.3, 130.0, 130.6));
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.6, r = (70 + 26 * Math.sin(t * 2 + i)) * h / 400, tw = k * Math.pow(Math.max(0, Math.sin(t * 3 + i * 1.7)), 2);
      if (tw < 0.03) continue; const px = dx + Math.cos(a) * r, py = dy + Math.sin(a) * r * 1.3, L = 9 * tw + 3;
      g.fillStyle = `rgba(255,240,215,${0.9 * tw})`; g.beginPath(); g.moveTo(px, py - L); g.quadraticCurveTo(px, py, px + L * 0.6, py); g.quadraticCurveTo(px, py, px, py + L); g.quadraticCurveTo(px, py, px - L * 0.6, py); g.quadraticCurveTo(px, py, px, py - L); g.fill(); }
    g.restore();
  }
}
// the dream cloud keeps one size and place on the SCREEN while the camera moves (so it never grows out of frame)
const DREAM_SCR = { x: 1360, y: 290, w: 720, h: 470 };
const dreamBox = (c) => ({ x: c.x + W / 2 + (DREAM_SCR.x - 960) / c.z, y: c.y + H / 2 + (DREAM_SCR.y - 540) / c.z, w: DREAM_SCR.w / c.z, h: DREAM_SCR.h / c.z });
// after the splash: four little bubbles, each holding one piece of the dream, that pop one by one as she names them
const BUBS = [
  { pop: WORD.eggs7 + 0.05, dx: -250, dy: -350, r: 64, what: 'egg' },
  { pop: WORD.chicks7 + 0.05, dx: -95, dy: -425, r: 64, what: 'chick' },
  { pop: WORD.hens7 + 0.1, dx: 95, dy: -415, r: 68, what: 'hen' },
  { pop: WORD.dress7 + 0.3, dx: 255, dy: -345, r: 68, what: 'dress' },
];
function drawBubbles(g, t, db) {
  if (t < SPLASH || t > 162) return;
  const hx = LX + 10, hy = laneY(laneScroll(STOP));
  BUBS.forEach((b, i) => {
    const out = ease(clamp((t - 148.2 - i * 0.25) / 1.6));     // the dream comes back to her as bubbles, just before "Oh no!"
    if (out <= 0) return;
    const pop = clamp((t - b.pop) / 0.6); if (pop >= 1) return;
    const sx = hx + (i - 1.5) * 30, sy = hy - 330;
    const x = lerp(sx, hx + b.dx, out) + Math.sin(t * 0.9 + i * 1.7) * 10, y = lerp(sy, hy + b.dy, out) + Math.sin(t * 1.3 + i) * 8, r = b.r * (0.4 + 0.6 * out);
    bubble(g, x, y, r, t, out, (h) => bubbleThing(h, b.what, x, y, r, t, 140), pop);
  });
}
let camLaneMoves;
const camLaneT = (t) => camPath(t, view(990, 680, 1.8), camLaneMoves);
function drawLane(g, t) {
  S.paperBg(g);
  const c = camLaneT(t), sc = laneScroll(Math.min(t, STOP)), db = dreamBox(c);
  drawLaneParallax(g, laneParallax('morning'), c, sc, t, {
    actors: (h) => {
      drawPuddle(h, t);
      if (t > RELEASE && pailFlight(t) && pailFlight(t).landed !== undefined) drawPailFlight(h, t);
      drawActor(h, laneMolly, t, 82.5);
      noseDab(h, laneMolly, t);
      if (t > RELEASE && pailFlight(t) && pailFlight(t).landed === undefined) drawPailFlight(h, t);
      drawSlosh(h, t);
    },
    after: (h) => {
      const k = sm(t, WORD.dream - 0.4, WORD.dream + 1.0) * (1 - sm(t, SPLASH, SPLASH + 0.5));
      if (k > 0) {
        const hd = R.molly.headAt(laneMolly.poseFn, t, laneMolly.tf(t));
        drawDream(h, db.x, db.y, db.w, db.h, t, k, { ...dreamState(t), tail: [hd.x + 40, hd.y - 70], eggs: { show: 0 },
          inside: (hh) => dreamInside(hh, t, db.x, db.y, db.w, db.h) });
      }
      drawBubbles(h, t, db);
      const bk = bump(t, 83.8, 84.8, 88.4, 89.6);
      if (bk > 0) { h.save(); h.globalAlpha = bk; bees(h, t, 3, { x0: LX - 150, x1: LX + 230, y0: 600, y1: 800 }, 13, 2.4); h.restore(); }
    },
  });
}

// ================================================================ THE WALK HOME (n11)
const HX = 1150;
let homeLane;
function makeHomeLane() {
  const S0 = 2000, v = 92;            // px/s: slow, swinging the empty pail
  homeLane = {
    rig: R.molly, s: LS, sc: (t) => S0 - v * (t - 174.0),
    x: () => HX, y: (t) => LANE_PAN.groundAt(HX, homeLane.sc(t)), face: () => -1, since: (t, s0) => s0,
    st: (t) => ({ t, walk: (S0 - homeLane.sc(t)) / LSTR, walkAmt: 1, sadWalk: 0.8, pailOn: 'hand', milkLevel: 0, sad: 0.6, smile: 0.4 }),
    tf: (t) => ({ x: HX, y: homeLane.y(t), scale: LS, face: 1 }),
    visible: () => true,
  };
  homeLane.poseFn = (tt) => homeLane.st(tt);
}
function drawHomeLane(g, t) {
  S.paperBg(g);
  const c = camPath(t, view(1075, 690, 1.75), [[174.2, 179, view(1040, 692, 1.85)]]);
  drawLaneParallax(g, laneParallax('morning'), c, homeLane.sc(t), t, { actors: (h) => { drawActor(h, homeLane, t, 174.0); noseDab(h, homeLane, t); } });
}

// ================================================================ HOME AGAIN: MOTHER'S KINDNESS (n11 .. n13)
// Mother waits in the yard; Molly trudges in with the empty pail, drops it, and Mother kneels to her. m08 "I was only
// dreaming" (eyes down; "dreaming so hard": the dreamy clasp; "the pail on my head": a pat on her own head). n12 Mother
// wipes the milk off her nose and laughs. w02: a hug ("Oh, my darling"), "Spilt milk is soon mopped up" (an open hand,
// smiling), "don't count your chickens" (she points at the hen and her chicks; a chick hops on "hatched"). w03: "keep
// your eyes on the lane" (pointing the way), "and your pail on your head" (a pat on Molly's head). m09: Molly giggles,
// "One step at a time!" -- and takes one careful little step; a last hug. n13: the camera rises to the whole farm while
// the hen leads her chicks across the yard, one little step at a time.
const RY = 872;
let homeCast, DROP;
function makeHomeCast() {
  const s = fs(RY), WX = 1075, MX = WX + 100 * s;      // (clear of the pump handle behind)
  const molly = actor({ name: 'molly', rig: R.molly, s, x0: MX + 4.5 * 140 * s + 0.5 * 140 * s, y: RY, face0: -1,
    moves: [{ t0: 177.0, t1: 181.4, to: MX + 0.5 * 140 * s }, { t0: 216.95, t1: 217.85, to: MX }],
    pose: (t) => ({ sadWalk: 1 - sm(t, 181.0, 181.6), pailOn: t < DROP.t ? 'hand' : 'none', milkLevel: 0,
      sad: 0.7 * (1 - sm(t, 194.0, 195.2)) * (1 - 0.6 * hold(t, 185.0, 187.4)), tear: 0,
      daydream: 0.75 * hold(t, WORD.dreamingHard - 0.1, 187.3, 0.4) + 0.35 * hold(t, 207.1, 208.9, 0.4),
      brush: 0.9 * hold(t, 188.5, 190.1, 0.3) + 0.9 * hold(t, WORD.pailHead + 0.4, 213.6, 0.3), brushAt: [16, 14, -342],   // her own head: "the pail on my head" / "your pail on your head"
      hug: hold(t, 197.0, 199.4, 0.5) + hold(t, 218.6, 221.6, 0.5),
      mouth: Math.max(say('m08', t), say('m09', t)) * 0.9,
      happy: 0.6 * bump(t, 188.8, 189.2, 190.0, 190.4) + 0.6 * bump(t, 212.5, 212.9, 213.5, 213.9) + 0.7 * bump(t, 194.2, 194.5, 195.4, 195.9) + 0.8 * bump(t, 214.2, 214.5, 215.1, 215.5) + 0.5 * hold(t, 217.9, 221.5) + 0.4 * bump(t, 224.4, 224.8, 226.0, 226.6),
      smile: lerp(0.3, 0.85, sm(t, 194.0, 195.0)), bounce: 0.8 * bump(t, 214.2, 214.5, 215.1, 215.5) + 0.4 * bump(t, 194.3, 194.6, 195.3, 195.7),
      eyeBig: 0.5 * bump(t, 191.4, 191.7, 193.0, 193.4) + 0.5 * bump(t, 210.0, 210.3, 211.0, 211.4),
      nod: 0.12 * bump(t, 215.2, 215.5, 215.8, 216.1) - 0.06 * bump(t, 215.8, 216.1, 216.4, 216.7) - 0.12 * hold(t, 182.4, 185.0),
      gaze: -0.4 * hold(t, 182.4, 185.0) + 0.35 * hold(t, 201.4, 206.0) + 0.2 * hold(t, 212.0, 216.5) - 0.5 * hold(t, 216.8, 217.9, 0.25),
      headTurn: 0.15 * hold(t, 201.6, 206) + 0.35 * bump(t, 202.6, 203.2, 204.6, 205.2) + 0.3 * bump(t, 209.9, 210.4, 211.2, 211.7) }) });
  const mum = actor({ name: 'mum', rig: R.mum, s, x0: WX, y: RY, face0: 1,
    pose: (t) => ({ kneel: sm(t, 180.6, 182.0) * (1 - sm(t, 222.4, 224.0)),
      comfort: hold(t, 197.0, 199.4, 0.5) + hold(t, 218.6, 221.6, 0.5),
      brush: hold(t, WORD.wiped - 0.25, 193.2, 0.35),
      reach: 0.7 * hold(t, 199.9, 201.2, 0.3) + 0.6 * hold(t, WORD.pailHead + 0.1, 213.4, 0.3),   // an open hand: "...and your pail on your head"
      point: 0.85 * hold(t, 202.5, 204.6, 0.3) + 0.8 * hold(t, WORD.keepEyes + 0.1, 211.5, 0.3),
      mouth: Math.max(say('w02', t), say('w03', t)) * 0.9,
      happy: 0.6 * bump(t, 181.6, 182.0, 182.4, 182.8) + 0.8 * bump(t, WORD.laughed - 0.1, WORD.laughed + 0.2, 195.6, 196.2) + 0.6 * bump(t, 200.6, 200.9, 201.4, 201.8) + 0.5 * hold(t, 218.8, 221.4) + 0.4 * bump(t, 207.0, 207.4, 208.6, 209.0),
      smile: 0.8, nodding: 0.5 * hold(t, 198.5, 199.6, 0.25) + 0.6 * bump(t, 194.2, 194.5, 195.6, 196.0) + 0.4 * hold(t, 215.0, 216.4, 0.3),
      headTilt: 0.12 * hold(t, 182.4, 190.6) + 0.1 * hold(t, 207.0, 209.4), headTurn: 0.35 * bump(t, 202.5, 203.0, 204.4, 205.0) - 0.1 * hold(t, 182.4, 190.4),
      sad: 0.3 * hold(t, 179, 182.0) }) });
  // a hen and her chicks, pecking beside them (Mother points at them: "don't count your chickens"), and in n13 the
  // hen leads her chicks across the yard: one little step at a time
  const famY = [902, 912, 916, 908], famX = [1373, 1437, 1475, 1411];
  const fam = famY.map((y, i) => {
    const isHen = i === 0, rig = isHen ? R.hens[1] : R.chicks[i % 2], ss = fs(y) * (isHen ? 1 : 1);
    const t0 = 223.6 + i * 0.5, t1 = t0 + 6.0;
    return actor({ name: 'fam' + i, rig, s: ss, x0: famX[i], y, face0: -1,
      moves: [{ t0, t1, by: -(isHen ? 4 : 7) * 0.5 * rig.STRIDE * ss * (isHen ? 1 : 1) }],
      pose: isHen ? (t) => ({ pecking: hold(t, 186, 202.2, 0.4) + hold(t, 206, 222, 0.4), cluck: hold(t, WORD.chickens - 0.1, 204.2, 0.25) + hold(t, 224.0, 225.0, 0.25), happy: 0.3 })
        : (t) => ({ peep: hold(t, 203.3 + i * 0.2, 204.2 + i * 0.2, 0.15) + hold(t, 224.6 + i * 0.3, 225.3 + i * 0.3, 0.15), peck: phase(t, 188 + i * 2.1, 0.9) || phase(t, 196 + i, 0.9) || phase(t, 209 + i * 1.5, 0.9),
          hop: phase(t, WORD.hatched - 0.1 + (i - 1) * 0.25, 0.8) || phase(t, 214.4 + i * 0.3, 0.8) }) });
  });
  homeCast = { molly, mum, fam };
  // the empty pail slips from her hand and drops beside her, upright
  DROP = { t: 181.65 };
  const p = R.molly.pailAt(molly.poseFn, DROP.t - 1e-3, molly.tf(DROP.t));
  DROP.p = p; DROP.gy = RY + 6;
}
function drawDroppedPail(g, t) {
  if (t < DROP.t) return;
  const p = DROP.p, u = t - DROP.t, T = Math.sqrt(2 * Math.max(1, DROP.gy - p.y) / 2400);
  let y, a;
  if (u < T) { y = p.y + 0.5 * 2400 * u * u; a = p.angle * (1 - u / T); }
  else { const w = u - T; y = DROP.gy - 5 * Math.abs(Math.sin(w * 12)) * Math.exp(-w * 6); a = 0.12 * Math.sin(w * 14) * Math.exp(-w * 5); }
  R.molly.drawPail(g, p.x, y, a, 0, { scale: homeCast.molly.s, face: 1, bail: 1.25 });
}
const camHome = (t) => camPath(t, view(1215, 730, 1.9), [
  [180.0, 182.6, view(1155, 742, 2.15)],                     // m08
  [190.4, 192.0, view(1140, 752, 2.35)],                     // the wipe
  [201.8, 203.4, view(1225, 760, 1.9)],                      // "don't count your chickens": the hen and her chicks
  [206.4, 208.4, view(1155, 748, 2.2)],                      // w03
  [213.6, 215.6, view(1165, 745, 2.1)],                      // m09
  [219.6, 225.0, view(1195, 640, 1.3)],                      // n13: up and back
  [225.0, 231, view(1175, 620, 1.22)],
]);
function drawHome(g, t) {
  S.paperBg(g);
  const c = camHome(t), { molly, mum, fam } = homeCast;
  drawFarm(g, t, c, 'dawn', { mistK: 0, sunK: 0.5, actors: (h) => tinted(h, '#f0b090', 0.05, (hh) => {
    if (DROP && t >= DROP.t) drawDroppedPail(hh, t);
    drawActor(hh, mum, t, 177, { layer: 'back' });
    drawActor(hh, molly, t, 177);
    noseDab(hh, molly, t);
    drawActor(hh, mum, t, 177, { layer: 'front', shadow: false });
    drawItems(hh, fam.map((A) => act(A, 177, { t })));
  }) });
}

// ================================================================ DUSK: BUTTERCUP LIES DOWN IN THE STRAW (n14)
const CB = { x: BYRE.straw.x, y: BYRE.straw.y + 6 };
let duskCow, duskHens;
function makeDusk() {
  duskCow = actor({ name: 'cow', rig: R.cow, s: fs(CB.y), x0: CB.x, y: CB.y, face0: -1,
    pose: (t) => ({ chew: 1 - sm(t, 234.6, 235.2), lie: sm(t, WORD.lay - 0.1, 237.6), sleep: sm(t, 237.9, 240.0), headTurn: 0.3 * bump(t, 231.6, 232.6, 233.6, 234.2), happy: 0.5 * bump(t, WORD.straw - 0.2, WORD.straw + 0.3, 238.6, 239.4) }) });
  duskHens = [0, 1].map((i) => { const y = 742 + i * 10, s = fs(y);
    return actor({ name: 'dhen' + i, rig: R.hens[i], s, x0: 1110 + i * 40, y, face0: -1, moves: [{ t0: 229.6 + i * 0.4, t1: 235.6 + i * 0.4, by: -(150 + i * 40) }],
      pose: (t) => ({ cluck: hold(t, 231.6 + i, 232.4 + i, 0.2), pecking: hold(t, 236.2 + i * 0.3, 240, 0.3) }) }); });
}
const camDusk = (t) => camPath(t, view(820, 470, 1.08), [[WORD.sunset - 0.4, 234.0, view(900, 470, 1.12)], [234.3, 236.4, view(1630, 600, 2.15)]]);
function drawDusk(g, t) {
  S.paperBg(g);
  drawFarm(g, t, camDusk(t), 'dusk', { actors: (h) => tinted(h, '#c87060', 0.14, (hh) => drawItems(hh, [act(duskCow, 229, { t }), ...duskHens.map((A) => act(A, 229, { t }))])) });
}

// ================================================================ NIGHT: THE HENS TUCK THEIR HEADS UNDER THEIR WINGS (n15, n18)
// moonlight lying softly over sleepers so they read in the dark (breathing a little)
function moonPool(h, x, y, rx, ry, k, t, i = 0) {
  if (k <= 0) return;
  const br = 1 + 0.06 * Math.sin(t * 0.7 + i);
  h.save(); h.globalCompositeOperation = 'lighter';
  pool(h, x, y, rx * 1.8, ry * 1.8, '#a8b0e0', 0.09 * k * br);
  pool(h, x, y, rx, ry, '#e4dcf0', 0.14 * k * br);
  h.restore();
}
let nightHens;
function makeNightHens() {
  nightHens = [[842, 722, 1, 0], [902, 730, -1, 1], [960, 724, -1, 2]].map(([x, y, f, i]) => actor({ name: 'nhen' + i, rig: R.hens[i], s: fs(y), x0: x, y, face0: f,
    pose: (t) => {
      const last = i === 1 ? bump(t, 244.5, 244.9, 245.9, 246.6) : 0;        // the last sleepy cluck: she lifts her head, clucks, tucks back
      return { sleep: sm(t, WORD.tucked - 0.4 + i * 0.45, WORD.tucked + 1.2 + i * 0.45) * (1 - 0.75 * last), cluck: hold(t, 239.4 + i * 0.3, 240.1 + i * 0.3, 0.15) + 0.8 * hold(t, 245.0, 245.7, 0.15) * (i === 1 ? 1 : 0) };
    } }));
}
function drawNightHens(g, t, c) {
  S.paperBg(g);
  drawFarm(g, t, c, 'night', { starsAppear: 236, actors: (h) => {
    tinted(h, '#262a5c', 0.3, (hh) => drawItems(hh, nightHens.map((A) => act(A, 238, { t }))));
    moonPool(h, 900, 704, 150, 52, 1.6, t);
  }, after: (h) => zzz(h, t, 930, 650, 246.8, 1e9) });
}
const camNightHens = (t) => camPath(t, view(890, 640, 2.3), [[239.0, 244.0, view(900, 650, 2.5)]]);

// ================================================================ THE BEDROOM (n16 .. n17, n18)
// Molly sits up in her little bed under the window; Mother kneels at the bedside. "curled up": she lies back and Mother
// tucks her in; the moon peeps in at the window. m10: drowsy, she says goodnight (a sleepy giggle at "both hands").
// Mother gets up and tiptoes out. n17: the stars come out, she falls asleep and dreams: a big dream cloud, at first of
// the fair (the blue dress), which melts away -- "but of tomorrow's sunny morning": the sunny hen run, Buttercup, and
// Molly herself carrying the pail on her head with both hands, one careful step at a time. The candle burns down.
let bed, BEDS;
function makeBedroom() {
  const s = 1.0;
  const probe = (st) => () => ({ t: 0, bed: 1, nightgown: true, lie: 1, ...st });
  const hd = R.molly.headAt(probe({}), 0, { x: 0, y: 0, scale: s, face: -1 });
  BEDS = { s, x: BEDROOM.head[0] - hd.x, y: BEDROOM.head[1] - hd.y + 4 };
  const mumS = 1.12;
  bed = {
    molly: actor({ name: 'molly', rig: R.molly, s, x0: BEDS.x, y: BEDS.y, face0: 1,
      pose: (t) => ({ bed: 1, nightgown: true, lie: sm(t, 247.3, 249.3), sleep: 0.3 * hold(t, 252.0, 262.0, 1.0) + sm(t, 264.2, 266.6), smile: 0.8,
        mouth: say('m10', t) * 0.85,
        happy: 0.6 * bump(t, 246.8, 247.2, 247.8, 248.2) + 0.7 * bump(t, WORD.bothHands - 0.2, WORD.bothHands + 0.1, 260.8, 261.4), headTurn: 0.3 * (1 - sm(t, 247.3, 248.6)) }) }),
    mum: actor({ name: 'mum', rig: R.mum, s: mumS, x0: BEDROOM.head[0] + 430, y: 905, face0: -1,
      turns: [{ a: 262.3, b: 263.2, swap: 263.25 }],
      moves: [{ t0: 263.4, t1: 267.4, by: 4 * 170 * mumS }],
      visible: (t) => t < 268.5,
      pose: (t) => ({ kneel: 1 - sm(t, 261.2, 262.3), tuck: hold(t, 248.4, 251.2, 0.6), tuckAt: [110, 0, -110], bend: 0.3 * hold(t, 248.4, 251.2, 0.6), smile: 0.85, clasp: 0.7 * hold(t, 252.0, 261.0, 0.6),
        happy: 0.6 * hold(t, 252.4, 260.6, 0.6), headTilt: 0.12 * hold(t, 252.5, 261), nodding: 0.4 * bump(t, 258.4, 258.8, 260.4, 260.9), wave: 0.6 * bump(t, 264.6, 265.0, 266.2, 266.7), headTurn: 0.3 * bump(t, 264.6, 265.0, 266.2, 266.7) }) }),
  };
}
const sunnyCow = (t) => ({ t, chew: 1, headDown: 0.4 + 0.3 * Math.sin(t * 0.5), happy: 0.4 });
// tomorrow's Molly in the dream: the pail on her head, both hands on it, walking carefully (distance-driven)
const TMW = { t0: 270.6, t1: 275.6, d: 3.0 };
const tomorrowMolly = (t) => ({ t, walk: TMW.d * walkDist(clamp((t - TMW.t0) / (TMW.t1 - TMW.t0))), walkAmt: bump(t, TMW.t0 - 0.1, TMW.t0 + 0.4, TMW.t1 - 0.4, TMW.t1 + 0.1),
  pailOn: 'head', pailHands: 2, milkLevel: 0.85, smile: 0.9, gaze: -0.3 });
const BDREAM = { x: 1080, y: 330, w: 620, h: 420 };
function bedroomDream(h, t) {
  const k = sm(t, WORD.dreamed - 0.2, WORD.dreamed + 1.4) * (1 - sm(t, 275.4, 276.6));
  if (k <= 0) return;
  const hd = R.molly.headAt(bed.molly.poseFn, t, bed.molly.tf(t)), B = BDREAM, mix = sm(t, 268.6, 270.6);
  drawDream(h, B.x, B.y, B.w, B.h, t, k, { scene: 'hens', from: 'fair', mix, tail: [hd.x + 40, hd.y - 40],
    inside: (hh) => {
      const bob = Math.sin(t * 0.8) * 4;
      // not of dresses and fairs: the blue-dress Molly at the fair, melting away
      if (mix < 1) { const [mx, my] = dreamSpot('fair', 'molly', B.x, B.y + bob, B.w, B.h), bs = B.h / 470 * 0.45;
        hh.save(); hh.globalAlpha *= 1 - ease(mix); hh.translate(mx, my); hh.scale(-bs, bs); R.blue.drawAt(hh, blueMolly, t - 133, { since: 0 }); hh.restore(); }
      const a = ease(mix); if (a <= 0) return;
      const [gx, gy] = dreamSpot('hens', 'ground', B.x, B.y + bob, B.w, B.h);
      hh.save(); hh.globalAlpha *= a;
      hh.save(); hh.translate(gx + B.w * 0.2, gy - 6); hh.scale(0.2, 0.2); R.cow.drawAt(hh, sunnyCow, t, { since: 266 }); hh.restore();
      const ms = B.h / 470 * 0.42, mx0 = gx - B.w * 0.28, mx = mx0 + TMW.d * R.molly.STRIDE * ms * walkDist(clamp((t - TMW.t0) / (TMW.t1 - TMW.t0)));
      hh.save(); hh.translate(mx, gy + 4); hh.scale(-ms, ms); R.molly.shadow(hh, tomorrowMolly(t)); R.molly.drawAt(hh, tomorrowMolly, t, { since: 268 }); hh.restore();
      hh.restore();
    } });
}
function drawRoom(g, t, c, o = {}) {
  S.paperBg(g);
  const candle = 1 - sm(t, 268.0, 276.0), late = sm(t, 268, 276);
  drawBedroom(g, t, c, {
    candle, starsK: 0.15 + 0.85 * sm(t, WORD.stars - 0.4, 265.0), moonK: 0.3 + 0.7 * sm(t, 250.2, 251.8),
    sleeper: (h) => drawActor(h, bed.molly, t, 246, { shadow: false }),
    actors: (h) => drawActor(h, bed.mum, t, 246, { shadow: false }),
    after: (h) => {
      // the candle out: a deeper, bluer night in the room ...
      // (the same deep moonlit blue as the other night shots: darken toward indigo, then lift the shadows to blue)
      if (late > 0) { h.save(); h.globalCompositeOperation = 'multiply'; h.fillStyle = `rgba(52,64,140,${0.68 * late})`; h.fillRect(-3000, -3000, 8000, 8000);
        h.globalCompositeOperation = 'screen'; h.fillStyle = `rgba(30,40,96,${0.3 * late})`; h.fillRect(-3000, -3000, 8000, 8000); h.restore();
        // a faint warm ember where the candle was
        h.save(); h.globalCompositeOperation = 'lighter'; pool(h, BEDROOM.flame[0], BEDROOM.flame[1] + 10, 70, 50, '#ffb070', 0.07 * late * (0.9 + 0.1 * Math.sin(t * 1.7))); h.restore(); }
      // ... and moonlight from the window lying over the pillow and quilt: she stays the brightest thing in the room
      moonPool(h, BEDROOM.head[0] + 120, BEDROOM.head[1] + 20, 260, 90, 0.3 + 1.4 * late, t);
      if (late > 0) moonPool(h, BEDROOM.head[0] + 10, BEDROOM.head[1] + 4, 80, 55, 1.2 * late, t, 1);
      if (!o.noDream) bedroomDream(h, t);
      zzz(h, t, BEDROOM.head[0] + 30, BEDROOM.head[1] - 70, 266.5, 1e9);
    },
  });
}
const camRoom = (t) => camPath(t, view(880, 560, 1.45), [
  [247.6, 249.4, view(850, 540, 1.55)],                      // curled up; Mother tucks her in
  [WORD.window - 0.3, 251.8, view(900, 470, 1.6)],           // the window, the moon peeping in
  [252.2, 253.6, view(820, 570, 1.85)],                      // m10: close on her
  [261.6, 264.0, view(900, 470, 1.5)],                       // n17: the stars come out
  [264.4, 266.4, view(930, 470, 1.42)],                      // the dream
]);

// ================================================================ NIGHT SHOTS: BUTTERCUP ASLEEP IN THE BYRE, THE NIGHT FARM (n18, n19, the tail)
const byreCow = { pose: (t) => ({ t, lie: 1, sleep: 1, chew: 0 }) };
function drawByreNight(g, t, c) {
  S.paperBg(g);
  drawFarm(g, t, c, 'night', { starsAppear: 200, fireflies: 6, actors: (h) => {
    tinted(h, '#262a5c', 0.28, (hh) => { hh.save(); hh.translate(CB.x, CB.y); const s = fs(CB.y); hh.scale(s, s); R.cow.shadow(hh, byreCow.pose(t)); R.cow.drawAt(hh, byreCow.pose, t, { since: 270 }); hh.restore(); });
    // the lantern's warm glow on her and the straw, and the moon
    h.save(); h.globalCompositeOperation = 'lighter'; pool(h, CB.x - 40, CB.y - 70, 300, 120, '#ffcc88', 0.12 * (0.95 + 0.05 * Math.sin(t * 3))); h.restore();
    moonPool(h, CB.x, CB.y - 60, 200, 70, 0.8, t, 2);
  }, after: (h) => zzz(h, t, CB.x - 160, CB.y - 150, 272, 1e9) });
}
function drawNightFarm(g, t, c) {
  S.paperBg(g);
  drawFarm(g, t, c, 'night', { starsAppear: 200, fireflies: 10 });
}

function drawEnd(g, t) {
  const last = S.line('n19'), END = S.TL.duration;
  const a = span(t, last.end + 1.5, last.end + 4.5) * (1 - span(t, Math.min(END - 12, last.end + 28), Math.min(END - 7, last.end + 34)));
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center';
  g.fillStyle = `rgba(250,238,210,${0.85 * a})`; g.font = 'italic 76px "Fell"'; g.fillText('Sweet dreams', END_XY[0], END_XY[1] - 30 * (1 - a));
  g.font = 'italic 34px "Fell"'; g.fillStyle = `rgba(250,238,210,${0.6 * a})`; g.fillText('the end', END_XY[0], END_XY[1] + 55 - 30 * (1 - a));
  g.restore();
}
const END_XY = [760, 200];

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
    R.molly = makeMilkmaid(2); R.blue = makeMilkmaid(2, 71, { dress: 'blue' }); R.mum = makeMother(2); R.cow = makeCow(2);
    R.hens = [makeHen(2, 41, 'brown'), makeHen(2, 42, 'speckled'), makeHen(2, 43, 'white')]; R.chicks = [makeChick(2, 47), makeChick(2, 48)];
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false); ABUF = canvas(W, H, false);
    makeFarmCast(); farmCast.stoolX = farmCast.molly.x(0) + 4 * farmCast.molly.s;
    makeLane(); makeHomeLane(); makeHomeCast(); makeDusk(); makeNightHens(); makeBedroom();
    const farmShot = (camf, since) => (g, t) => drawFarmMorning(g, t, camf(t), since);
    const drift = (v0, t0, t1, v1) => (t) => camPath(t, v0, [[t0, t1, v1]]);
    const room = (cf, o) => (g, t) => drawRoom(g, t, cf(t), o);
    const hens = (cf) => (g, t) => drawNightHens(g, t, cf(t));
    const byre = (cf) => (g, t) => drawByreNight(g, t, cf(t));
    const farmN = (cf) => (g, t) => drawNightFarm(g, t, cf(t));
    SHOTS = [
      [0, drawTitle],
      [5.6, farmShot(camFarmA, 5), 2.0],                     // n01 the farm, the valley, "called Molly!"; n02 her daydreams; n03 milking, hens, sunrise
      [40.9, farmShot(camFarmB, 40.9), 0],                   // n04 "Swish, swish": close on the milking; m01; n05 Mother at the gate; w01 close on her
      [72.7, farmShot(camFarmD, 72.7), 0],                   // m02 Molly delighted; to the pail
      [CUT_C, farmShot(camFarmC, CUT_C), 0],                 // n06 cut on the action: the pail on her head, off she goes
      [83.0, drawLane, 1.6],                                 // the lane .. the dream .. the slosh .. the toss .. the spill .. m07 .. n10
      [174.0, drawHomeLane, 1.0],                            // n11 she walked slowly home, swinging the empty pail
      [178.2, drawHome, 1.5],                                // "...and told her mother": m08 .. n13
      [229.4, drawDusk, 1.8],                                // n14 sunset; Buttercup lies down in the straw
      [238.6, hens(camNightHens), 1.6],                      // n15 the hens tuck their heads under their wings
      [246.4, room(camRoom), 1.6],                           // n16 Molly curled up in bed; m10; n17 the stars, the dream
      [275.8, byre(drift(view(1640, 625, 2.0), 275.8, 279, view(1625, 615, 2.12))), 1.0],     // n18 "Buttercup is sleeping."
      [278.3, hens(drift(view(900, 650, 2.4), 278.3, 281.6, view(905, 655, 2.55))), 1.0],   // "The hens are sleeping."
      [280.9, room(drift(view(800, 580, 1.9), 280.9, 285.6, view(790, 585, 2.05)), { noDream: 1 }), 1.2],   // "...close your eyes, too."
      [284.8, farmN(drift(view(700, 470, 1.45), 284.8, 326, view(960, 520, 1.06))), { fade: 3.0 }],      // n19 the whisper; Sweet dreams
      [324, room(drift(view(900, 540, 1.3), 324, 366, view(850, 565, 1.45)), { noDream: 1 }), 6.0],      // the night goes on
      [362, byre(drift(view(1560, 600, 1.6), 362, 404, view(1620, 612, 1.8))), 6.0],
      [400, hens(drift(view(900, 620, 1.9), 400, 442, view(890, 645, 2.15))), 6.0],
      [438, farmN(drift(view(960, 520, 1.05), 438, 480, view(1040, 480, 1.15))), 6.0],
      [476, room(drift(view(820, 570, 1.7), 476, 510, view(800, 578, 1.85)), { noDream: 1 }), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
