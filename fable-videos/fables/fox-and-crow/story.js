// The Fox and the Crow: shots, camera, timing and acting (fox3 + crow3 on the painted sets of scene.js).
//
// Same architecture as fables/lion-and-mouse/story.js. The cast are rigs drawn with drawAt (follow-through) from a
// pose FUNCTION of time, so every number eases and nothing pops. Each place is one continuous performance (the oak in
// the morning, the windowsill, the trot, the nest, the den); the shots are cameras on it, eased, cut or dissolved.
// The fox's walks are distance-driven along the oak's winding path (walk = arc length / (scale * STRIDE), so his paws
// never slide); on the trot the meadow scrolls under him at exactly his speed. The crow is drawn at 0.8 x the fox's
// scale. Mouths follow the voice envelope of whoever is speaking (fox mouth, crow beak). The cheese is ONE prop handed
// on exactly: sill -> crow's beak grip -> the limb in front of her feet (on "Caw!") -> a slow storybook tumble on
// "Plop! Down, down, down" -> the fox's mouth (catch snap) -> his paw at his chest -> back to his mouth as he trots off.
// Phrase onsets (WORD) were measured from the voice envelopes (build/fox-and-crow/timeline.json, 24 Hz).
import { W, H, canvas, clamp, lerp, span, pool, ease } from '../../engine/watercolor.js';
import { INK, cam, zzz, makeStage } from '../../engine/stage.js';
import { makeFox3, drawCheese, STRIDE as FSTRIDE } from '../../engine/characters/fox3.js';
import { makeCrow3, hopX } from '../../engine/characters/crow3.js';
import { view, OAK, drawOak, WINDOW, drawWindow, TROT_PAN, trotParallax, drawTrot, NEST, drawNest, DEN, drawDen } from './scene.js';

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
const wig = (t, a, b, f = 9) => hold(t, a, b, 0.25) * Math.sin((t - a) * f);

// phrase onsets measured from the voice envelope
const WORD = {
  crow: 15.14, gleamed: 18.39, proud: 22.14, every: 25.73, special: 33.86, cheese: 36.71, smelling: 41.42,
  swooped: 44.21, snatched: 45.87, flapped: 47.41, sat: 52.42, wiggling: 53.67, word: 56.62,
  just: 63.02, tail: 65.81, twinkle: 67.72, twitched: 71.44, sniff1: 73.27, sniff2: 74.89, looked: 76.98, there: 78.02, high: 79.6, beak: 80.73,
  ohmy: 83.76, delicious: 85.14, imean: 87.85, delightful: 88.85,
  satdown: 91.56, curled: 93.65, smile: 97.15,
  morning: 100.98, mymy: 103.14, beautiful: 104.81, nothing: 107.76, taller: 110.3,
  shine: 113.28, sparkle: 116.82, stars: 118.61, fluffed: 120.86, thisway: 123.02, thatway: 124.36, sunshine: 125.36,
  elegant: 128.05, dainty: 129.34, tail2: 130.97, queen: 133.38, ball: 139.79, lovely: 144.25,
  sobeautiful: 149.1, oh: 155.44, sing: 156.06, once: 158.06,
  well: 160.75, resist: 161.91, lifted: 164.54, closed: 166.04, opened: 167.75, and: 170.95,
  caw1: 172.54, caw2: 173.25, caw3: 173.96, plop: 176.07, down1: 176.69, down2: 177.69, paws: 181.32,
  ohno: 184.71, mycheese: 186.16, breakfast: 188.62,
  thanks: 192.47, voice: 195.18, loud: 197.18, secret: 199.55, when: 202.72, careful: 207.39, sweet: 208.87, notTrue: 211.46,
  swish: 214.19, bow: 216.4, trotted: 218.36, munching: 221.19,
  thinking: 227.2, well2: 228.62, busy: 229.91, forgot: 232.83, next: 236.12, singing: 239.16,
  laughed: 241.91, croaky: 243.66, better: 246.36, flew: 250.28, crumbs: 252.19, lovelyB: 255.44,
  evening: 259.77, pink: 261.98, home: 264.86, tucked: 267.61, faraway: 272.71, blanket: 277.04,
  because: 281.49, wise: 285.03, holds: 288.15, twinkling: 292.14, quiet: 294.77, close: 297.77, goodnight: 303.57,
};

// ---------------------------------------------------------------- drawing the cast
// face +1: as drawn (facing LEFT), -1: mirrored (facing RIGHT). The rigs' o = { x, y, scale, face } is the same.
const O = (x, y, s, face) => ({ x, y, scale: s, face });
function drawFox(g, A, t, since, layer) {
  const { x, y, s, face } = A.root(t);
  g.save(); g.translate(x, y); g.scale(face * s, s);
  if (layer !== 'front' && A.shadow !== false) R.fox.shadow(g, A.pose(t));
  R.fox.drawAt(g, A.pose, t, { since, layer });
  g.restore();
}
function drawCrow(g, A, t, since, shadowH = null) {
  const { x, y, s, face } = A.root(t);
  g.save(); g.translate(x, y); g.scale(face * s, s);
  if (shadowH !== null) R.crow.shadow(g, A.pose(t), shadowH);
  R.crow.drawAt(g, A.pose, t, { since });
  g.restore();
}
const crowO = (A, t) => { const r = A.root(t); return O(r.x, r.y, r.s, r.face); };
const foxO = (A, t) => { const r = A.root(t); return O(r.x, r.y, r.s, r.face); };
// the cheese in the crow's beak (grip), at page size sz
function cheeseInBeak(g, A, t, since, sz) {
  const o = crowO(A, t), b = R.crow.beakTipAt(A.pose, t, { ...o, since });
  drawCheese(g, b.gripX, b.gripY + 4 * o.scale, o.face * 0.15, sz);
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

// ---------------------------------------------------------------- little effects
// a four-point twinkle (gleaming feathers, the cheese, the fox's clever eye)
function twinkle(g, x, y, r, k) {
  if (k <= 0.01) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y);
  pool(g, 0, 0, r * 1.6, r * 1.6, '#fff4d0', 0.35 * k);
  g.fillStyle = `rgba(255,250,228,${0.95 * k})`; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.18 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fill(); g.restore();
}
// glints that pop on and off round a point (feathers catching the sun)
function glints(g, t, x, y, R0, k, n = 5, seed = 1) {
  if (k <= 0.01) return;
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.9 + i / n + seed * 0.37) % 1, a = (i * 2.4 + seed) % TAU;
    twinkle(g, x + Math.cos(a) * R0 * (0.8 + 0.3 * ((i * 37) % 10) / 10), y + Math.sin(a) * R0 * 0.75, 6 + 3 * ((i * 13) % 3), 0.8 * k * Math.sin(Math.PI * ph) ** 4);
  }
}
// humming: little ink notes floating up and away from her (k: how much she hums)
function hum(g, t, x, y, k, s = 1, dir = 1) {
  if (k <= 0.01) return;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ph = (t / 2.2 + i / 3) % 1, a = k * Math.sin(Math.PI * ph) * 0.85;
    if (a < 0.02) continue;
    const nx = x + dir * (ph * 60 + Math.sin(ph * 7 + i) * 10) * s, ny = y - ph * 90 * s, r = (6 + 2 * (i % 2)) * s;
    g.globalAlpha = a; g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 2.2 * s;
    g.beginPath(); g.ellipse(nx, ny, r * 1.2, r * 0.85, -0.4, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(nx + r * 1.05, ny - 1); g.lineTo(nx + r * 1.05, ny - r * 4); g.quadraticCurveTo(nx + r * 2.4, ny - r * 3.4, nx + r * 2.2, ny - r * 2.4); g.stroke();
  }
  g.restore();
}
// the "Caw!": soft rings out of her open beak
function cawRings(g, t, x, y, onsets, s = 1, dir = 1) {
  g.save(); g.lineCap = 'round';
  for (const t0 of onsets) for (let i = 0; i < 3; i++) {
    const u = (t - t0 - i * 0.12) / 0.9; if (u <= 0 || u >= 1) continue;
    const r = (14 + 80 * ease(u)) * s, a = 0.55 * Math.sin(Math.PI * u);
    g.strokeStyle = `rgba(74,50,38,${a})`; g.lineWidth = (3.2 - 2 * u) * s;
    const a0 = dir > 0 ? -0.6 : Math.PI - 0.6;
    g.beginPath(); g.arc(x, y, r, a0 - 0.3, a0 + 0.9); g.stroke();
  }
  g.restore();
}

// ---------------------------------------------------------------- the crow's flights
// A flight is a smooth curve through pts; the root leaves the ground at the take-off's spring (0.42) or starts in the
// air, and touches down exactly at the landing's 0.55. Facing follows the travel; turns in the air swap the mirror.
function catmull(pts, u) {
  const n = pts.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  const c = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * k + (2 * a - 5 * b + 4 * c2 - d) * k * k + (-a + 3 * b - 3 * c2 + d) * k * k * k);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
// F: { pts, t0 (start: take-off begins, or already flying), takeoff: len|0, t1 (touchdown) | null (flies off), tEnd (off screen) }
function flight(F) {
  const TO = F.takeoff || 0, launch = F.t0 + 0.42 * TO, LL = 1.4, landStart = F.t1 ? F.t1 - 0.55 * LL : 1e9, tEnd = F.t1 || F.tEnd;
  const p = (t) => {
    const u = clamp((t - launch) / (tEnd - launch));
    if (TO && F.t1) return u * u * (3 - 2 * u);
    if (TO) return u * u * (1.6 - 0.6 * u);        // speeding up, then off
    if (F.t1) return 1 - (1 - u) * (1 - u) * (1 - 0.3 * u);
    return u;
  };
  return {
    t0: F.t0, launch, landStart, tEnd, active: (t) => t > F.t0 && t < (F.t1 ? landStart + LL : tEnd),
    at: (t) => catmull(F.pts, p(t)),
    pose: (t) => {
      const st = {}, tu = TO ? (t - F.t0) / TO : 2, lu = (t - landStart) / LL;
      st.beat = Math.max(0, t - launch) * 2.9; st.glide = 0.4 * bump(t, launch + 0.9, launch + 1.3, landStart - 0.5, landStart);
      if (tu > 0 && tu < 1) st.takeoff = tu; else if (t >= F.t0 && (tu >= 1 || !TO) && lu <= 0) st.fly = 1;
      if (lu > 0 && lu < 1) st.land = lu;
      return st;
    },
  };
}

// ================================================================ TITLE CARD (0 .. 6.6)
const TITLE_Y = 860;
const titleFox = (t) => ({ t, sit: 1, lookUp: 0.3, smile: 0.8, happy: 0.6 * bump(t, 3.8, 4.2, 5.2, 5.8), smug: 0.4 * bump(t, 1.5, 2.0, 3.2, 3.8), heart: bump(t, 4.2, 4.8, 5.8, 6.4) });
const titleCrow = (t) => ({ t, fluff: 0.3 + 0.3 * bump(t, 2.0, 2.6, 4.4, 5.0), happy: 0.7 * bump(t, 2.2, 2.6, 4.4, 5.0), headTilt: 0.2 * bump(t, 2.0, 2.6, 4.4, 5.0), crouch: -0.3 * bump(t, 2.0, 2.6, 4.4, 5.0) });
function drawTitle(g, t) {
  S.paperBg(g); g.fillStyle = 'rgba(250,210,150,0.12)'; g.fillRect(0, 0, W, H);
  cam(g, { z: 1 + t * 0.004, x: 0, y: 0 }, 1);
  g.save(); g.textAlign = 'center'; g.fillStyle = INK;
  const a1 = span(t, 0.5, 2.2), a2 = span(t, 1.2, 3.0), a3 = span(t, 2.2, 3.8);
  g.globalAlpha = a1 * 0.9; g.font = '112px "Fell"'; g.fillText('The Fox', 960, 250 + (1 - a1) * 10);
  g.globalAlpha = a2 * 0.9; g.font = 'italic 100px "Fell"'; g.fillText('& the Crow', 960, 365 + (1 - a2) * 10);
  g.globalAlpha = a3 * 0.75; g.font = 'italic 40px "Fell"'; g.fillText('an Aesop’s fable, for sleepy little ones', 960, 450);
  g.restore();
  g.save(); g.globalAlpha = span(t, 0.2, 1.4);
  pool(g, 960, TITLE_Y + 4, 520, 24, '#8a7058', 0.2);
  const fs = 0.62, cs = 0.5;
  g.save(); g.translate(1170, TITLE_Y); g.scale(fs, fs); R.fox.shadow(g, titleFox(t)); R.fox.drawAt(g, titleFox, t, { since: 0 }); g.restore();
  g.save(); g.translate(760, TITLE_Y); g.scale(-cs, cs); R.crow.shadow(g, titleCrow(t), 0); R.crow.drawAt(g, titleCrow, t, { since: 0 }); g.restore();
  { const o = O(760, TITLE_Y, cs, -1), b = R.crow.beakTipAt(titleCrow, t, { ...o, since: 0 }); drawCheese(g, b.gripX, b.gripY + 4 * cs, -0.15, cs * 1.9); }
  g.restore();
}

// ================================================================ THE OAK: the main stage
// One continuous performance from the crow's first appearance to the fox trotting off with the cheese.
const CS = OAK.perch.s, CHZ = 0.7;                            // the crow's scale on the limb; the cheese's size on this set
let fox, crowOak, PU, ch;                                    // the actors, the path tables, cheese spots
// ---- the path: arc length in strides at the local scale
function makePath() {
  const N = 600, cum = [0], P = [];
  for (let i = 0; i <= N; i++) P.push(OAK.pathAt(i / N));
  for (let i = 1; i <= N; i++) { const a = P[i - 1], b = P[i]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y) / (OAK.fox.s * 0.5 * (a.k + b.k) * FSTRIDE)); }
  let uf = 0, best = 1e9; for (let i = 0; i <= N; i++) { const d = Math.abs(P[i].x - OAK.fox.x) + Math.abs(P[i].y - OAK.fox.y); if (d < best) { best = d; uf = i / N; } }
  let uin = 0; for (let i = 0; i <= N; i++) if (P[i].x > 1880) uin = i / N;
  const cumAt = (u) => { const f = clamp(u) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(cum[i], cum[i + 1], f - i); };
  PU = { uf, uin, cumAt };
}
const T_IN = 70.2, T_STOP = 73.4, T_UP = 218.7, T_GO = 219.3, T_OUT = 224.0;
const SIT0 = WORD.satdown + 0.15, SIT1 = SIT0 + 1.05;             // he sits, eased over about a second
function foxU(t) {
  if (t < T_STOP) { const p = clamp((t - T_IN) / (T_STOP - T_IN)); return lerp(PU.uin, PU.uf, 1 - (1 - p) * (1 - p)); }
  if (t < T_GO) return PU.uf;
  const p = clamp((t - T_GO) / (T_OUT - T_GO)), a = 0.3, f = p < a ? p * p / (2 * a * (1 - a / 2)) : (p - a / 2) / (1 - a / 2);
  return lerp(PU.uf, 1, f * 0.98);
}
const BOW1 = WORD.morning - 0.05, BOW2 = 135.85, BOW3 = WORD.thanks - 0.2, BOW4 = WORD.bow - 0.15;
const CATCH = WORD.paws + 0.55 - 0.672;                          // catch phase start: the snap (0.42 of 1.6 s) on "waiting"
const SNAP = CATCH + 0.672, TO_PAW = [189.7, 190.3], TO_MOUTH = [218.2, 218.7];
function foxOakPose(t) {
  const u = foxU(t), walk = PU.cumAt(u) - PU.cumAt(PU.uf);
  const walkAmt = Math.max(bump(t, T_IN - 0.3, T_IN, T_STOP - 0.5, T_STOP), sm(t, T_GO - 0.1, T_GO + 0.3));
  const sit = sm(t, SIT0, SIT1) * (1 - sm(t, T_UP, T_GO + 0.05));
  const fd = (id) => say(id, t);
  return {
    t, walk, walkAmt, trot: t < 100 ? lerp(1, 0.35, sm(t, 71.6, T_STOP)) : 0.8, sit,
    sniff: 0.5 * bump(t, 71.4, 71.8, 72.6, 73.0) + hold(t, WORD.sniff1 - 0.1, 74.2, 0.25) + hold(t, WORD.sniff2 - 0.1, 76.0, 0.25) + 0.5 * hold(t, WORD.delicious, 86.6, 0.3),
    bliss: 0.7 * hold(t, 73.3, 76.4, 0.4) + 0.8 * hold(t, 85.1, 86.6, 0.3) + 0.6 * hold(t, WORD.oh - 0.1, 156.1, 0.3) + 0.6 * hold(t, 114.0, 116.0, 0.4),
    lookUp: hold(t, WORD.looked + 0.05, 83.6, 0.5) + 0.85 * hold(t, 91.0, 176.5, 0.8) * (1 - 0.6 * hold(t, 82.6, 91.0, 0.5))
      + (t > 176 && t < 185 ? lerp(0.9, 0.2, sm(t, 176.6, 181.0)) * bump(t, 176.0, 176.5, 183.0, 184.4) : 0) + 0.6 * hold(t, 184.4, 213.6, 0.6),
    surprise: bump(t, 77.0, 77.4, 78.6, 79.6) + 0.8 * bump(t, WORD.imean - 0.05, WORD.imean + 0.1, 88.3, 88.8) + 0.4 * hold(t, 167.8, 171.8, 0.5) + bump(t, WORD.plop, WORD.plop + 0.2, 177.0, 177.8),
    eyeBig: 0.6 * bump(t, WORD.ohmy, WORD.ohmy + 0.2, 84.6, 85.0) + 0.5 * hold(t, WORD.queen, 134.6, 0.3) + 0.5 * hold(t, 177.8, CATCH, 0.4),
    happy: 0.5 * bump(t, WORD.ohmy, WORD.ohmy + 0.2, 84.6, 85.0) + 0.6 * bump(t, WORD.smile + 0.4, WORD.smile + 0.8, 98.6, 99.2) + 0.7 * hold(t, 197.4, 198.6, 0.25),
    smile: 0.6 + 0.4 * hold(t, WORD.smile, 100, 0.6) + 0.2 * hold(t, 100, 170, 1),
    smug: 0.7 * hold(t, WORD.delightful + 0.1, 90.6, 0.4) + 0.7 * hold(t, 108.0, 111.6, 0.5) + 0.8 * hold(t, 140.2, 143.4, 0.5) + 0.5 * hold(t, 161.0, 166.6, 0.5)
      + 0.7 * hold(t, WORD.voice, 196.8, 0.3) + 0.6 * hold(t, WORD.notTrue + 0.2, 213.4, 0.3),
    kind: 0.6 * hold(t, 121.0, 127.2, 0.5) + 0.5 * hold(t, 144.2, 148.0, 0.5) + hold(t, WORD.secret, 211.3, 0.5) + 0.5 * hold(t, 185.0, 189.4, 0.6),
    turn: 0.3 * hold(t, WORD.imean + 0.25, 90.4, 0.4) + 0.3 * hold(t, WORD.smile + 0.1, 99.4, 0.5) + 0.25 * hold(t, 140.4, 143.0, 0.4),
    headTilt: 0.12 * hold(t, WORD.secret + 0.3, 201.6, 0.4) - 0.1 * hold(t, WORD.when, 206.6, 0.5) + 0.1 * wig(t, 211.5, 213.0, 6),
    headTurn: 0.25 * Math.sin((t - 123) * 1.6) * hold(t, 123.0, 126.6, 0.5) + 0.4 * wig(t, WORD.notTrue + 0.2, 213.0, 5),
    earsBack: 0.9 * (bump(t, WORD.caw1, WORD.caw1 + 0.1, WORD.caw1 + 0.4, WORD.caw1 + 0.6) + bump(t, WORD.caw2, WORD.caw2 + 0.1, WORD.caw2 + 0.4, WORD.caw2 + 0.6) + hold(t, WORD.caw3 + 0.1, 175.1, 0.2))
      + 0.4 * hold(t, WORD.loud + 0.5, 198.5, 0.3),
    eye: 0.95 * (1 - 0.6 * hold(t, WORD.caw3 + 0.1, 175.1, 0.2)),
    lick: phase(t, 86.62, 1.2) || phase(t, 190.4, 1.2),
    nod: phase(t, WORD.mymy, 1.0) || phase(t, WORD.dainty, 1.0) || phase(t, WORD.loud + 0.1, 1.0) || phase(t, WORD.careful, 1.0),
    wave: 0.8 * hold(t, WORD.delightful + 0.1, 90.4, 0.35) + 0.8 * hold(t, WORD.sparkle, 119.8, 0.4) + 0.7 * hold(t, WORD.elegant, 129.1, 0.3) + 0.7 * hold(t, WORD.sing, 159.2, 0.4),
    waveRate: 0.8,
    heart: hold(t, WORD.beautiful - 0.1, 106.9, 0.4) + hold(t, WORD.shine - 0.1, 116.2, 0.4) + hold(t, WORD.sobeautiful - 0.1, 155.3, 0.4) + 0.9 * hold(t, TO_PAW[0], TO_MOUTH[0], 0.3),
    bow: phase(t, BOW1, 2.4) || phase(t, BOW2, 2.4) || phase(t, BOW3, 2.4) || phase(t, BOW4, 2.4),
    catch: phase(t, CATCH, 1.6),
    munch: hold(t, 182.7, 184.4, 0.3) + 0.9 * hold(t, 185.4, 189.3, 0.3) + hold(t, 219.4, 230, 0.4), munchRate: 2.2,
    tailLift: 0.35 * bump(t, WORD.tail, WORD.tail + 0.4, 67.0, 67.6) + 0.25 * bump(t, WORD.curled, WORD.curled + 0.6, 95.6, 96.4) + 0.4 * hold(t, WORD.tail2, 132.4, 0.4)
      + 0.5 * bump(t, WORD.swish, WORD.swish + 0.4, 215.4, 216.0),
    tailCurl: 0.6 * Math.sin((t - WORD.curled) * 3) * hold(t, WORD.curled, 95.8, 0.4) + 0.8 * Math.sin((t - WORD.swish) * 7) * hold(t, WORD.swish, 215.6, 0.3) + 0.5 * Math.sin((t - WORD.tail2) * 5) * hold(t, WORD.tail2, 132.4, 0.3),
    mouth: Math.max(fd('f01'), fd('f02'), fd('f03'), fd('f04'), fd('f05'), fd('f06'), fd('f07'), fd('f08')) * 0.95 + (t > SNAP && t < TO_PAW[0] + 0.3 ? 0.12 : 0) + (t > TO_MOUTH[1] ? 0.12 : 0),
  };
}
// the crow on the oak: perched, away (s1), back with the cheese, through the lesson to her flight to breakfast
const IN1 = flight({ pts: [[-200, 260], [300, 250], [700, 330], [OAK.perch.x - 60, OAK.perch.y - 60], [OAK.perch.x, OAK.perch.y]], t0: 50.0, t1: 52.3 });
const OUT1 = flight({ pts: [[OAK.perch.x, OAK.perch.y], [OAK.perch.x + 140, OAK.perch.y - 120], [OAK.perch.x + 500, OAK.perch.y - 220], [2200, 200]], t0: 249.3, takeoff: 1.2, tEnd: 252.4 });
const CAW_OFF = WORD.caw1 + 0.12;                                 // the cheese slips off on the first "Caw!"
function crowOakPose(t) {
  const fd = (id) => say(id, t);
  const st = { t };
  if (IN1.active(t)) Object.assign(st, IN1.pose(t));
  if (OUT1.active(t)) Object.assign(st, OUT1.pose(t));
  const foxHere = t > 76 && t < 223;
  Object.assign(st, {
    lookUp: -0.55 * hold(t, 77.0, 222.0, 0.6) * (1 - hold(t, 164.0, 176.4, 0.4)) - 0.5 * hold(t, 176.4, 183.0, 0.3) + 0.3 * hold(t, 224.0, 227.6, 0.5),
    headTilt: 0.25 * hold(t, WORD.proud, 25, 0.5) + 0.2 * hold(t, 110.2, 112.4, 0.4) + 0.35 * hold(t, WORD.elegant, 129.2, 0.3) + 0.15 * hold(t, 133.4, 148.6, 0.8)
      + 0.55 * hold(t, WORD.lifted, 175.3, 0.5) - 0.25 * hold(t, 176.6, 183.4, 0.4) + 0.45 * hold(t, WORD.breakfast, 191.2, 0.4) - (foxHere ? 0.18 : 0) * hold(t, 77.0, 160.0, 0.6)
      - 0.15 * hold(t, WORD.busy, 235.0, 0.5) + 0.3 * hold(t, WORD.singing, 240.9, 0.3) + 0.15 * wig(t, 59.6, 61.4, 9),
    headTurn: 0.25 * hold(t, WORD.nothing, 109.6, 0.4) + 0.7 * hold(t, WORD.thatway, 125.5, 0.4) + 0.75 * hold(t, 219.6, 222.8, 0.6),
    headY: 3 * wig(t, 144.3, 148.0, 9) + 4 * wig(t, 155.4, 159.3, 10) + 3 * wig(t, 207.4, 208.6, 7) + 6 * Math.abs(Math.sin((t - WORD.laughed) * 11)) * hold(t, 242.0, 245.6, 0.3),
    turn: 0.42 * hold(t, WORD.thisway, 124.2, 0.4),
    fluff: 0.25 * hold(t, WORD.gleamed, 25, 1) + 0.2 * hold(t, 110.3, 120.6, 0.6) + 0.6 * hold(t, WORD.fluffed, 139.6, 1.0) + 0.95 * hold(t, WORD.ball, 160.6, 1.0)
      + 0.55 * hold(t, 161.0, 167.6, 0.5) + 0.9 * hold(t, WORD.opened, 175.3, 0.6) + 0.4 * hold(t, 246.4, 249.4, 0.6),
    squash: 0.25 * hold(t, WORD.ball, 148.4, 0.8),
    crouch: -0.4 * hold(t, WORD.proud, 25, 0.5) - 0.5 * hold(t, WORD.taller, 160.0, 0.8) - 0.3 * hold(t, WORD.opened, 175.2, 0.5) + 0.3 * hold(t, 185.5, 222, 0.8) + 0.25 * hold(t, WORD.well2, 235.6, 0.6) - 0.3 * hold(t, 236.6, 241.0, 0.5),
    happy: 0.8 * hold(t, WORD.proud + 0.2, 24.8, 0.4) + 0.8 * hold(t, WORD.wiggling, 55.9, 0.4) + 0.5 * hold(t, 78.0, 82.0, 0.6) + 0.6 * bump(t, 105.0, 105.4, 106.6, 107.2)
      + 0.7 * bump(t, 114.4, 114.8, 115.8, 116.4) + 0.8 * hold(t, WORD.queen + 0.3, 138.6, 0.4) + hold(t, WORD.ball, 148.4, 0.6) + 0.5 * hold(t, 156.2, 159.4, 0.4)
      + hold(t, WORD.laughed, 245.6, 0.3) + 0.6 * hold(t, 246.4, 249.2, 0.5) + 0.6 * hold(t, 237.2, 240.9, 0.4),
    eye: 1 - 0.95 * hold(t, WORD.closed + 0.1, 176.1, 0.3) - 0.45 * hold(t, WORD.well2, 229.8, 0.3),
    eyeBig: 0.6 * bump(t, WORD.morning + 0.3, WORD.morning + 0.6, 102.2, 102.8) + 0.8 * hold(t, WORD.sparkle, 119.6, 0.4) + 0.6 * bump(t, 151.0, 151.4, 153.6, 154.2)
      + hold(t, WORD.plop + 0.15, 183.4, 0.3) + 0.8 * hold(t, WORD.ohno, 188.4, 0.3),
    tailLift: 0.3 * Math.sin((t - WORD.wiggling) * 15) * hold(t, WORD.wiggling, 55.9, 0.3) + 0.4 * hold(t, WORD.tail2, 132.6, 0.3) + 0.2 * Math.sin((t - WORD.tail2) * 12) * hold(t, WORD.tail2 + 0.3, 132.4, 0.3)
      + 0.15 * Math.sin((t - 22) * 10) * hold(t, 22.2, 24.4, 0.3),
    footUp: hold(t, WORD.dainty, 130.4, 0.3),
    wingLift: 0.45 * hold(t, 168.0, 175.2, 0.6) + 0.7 * hold(t, 184.8, 187.2, 0.3) + 0.5 * hold(t, 188.8, 190.8, 0.3) + 0.5 * bump(t, 233.0, 233.5, 234.2, 234.8),
    flap: 0.35 * hold(t, WORD.caw3, 175.1, 0.2) + 0.9 * hold(t, 185.0, 187.0, 0.2) + 0.5 * hold(t, 189.0, 190.6, 0.2),
    wingDroop: 0.7 * hold(t, 189.4, 222.0, 0.8) + 0.8 * hold(t, WORD.well2, 235.2, 0.6),
    think: hold(t, 224.6, 228.2, 0.8),
    idea: phase(t, WORD.next - 0.2, 1.2),
    beak: Math.max(fd('c01') * 1.15, fd('c02'), fd('c03'), fd('c04')) * 0.95 + 0.3 * hold(t, WORD.opened + 0.4, WORD.caw1, 0.4)
      + 0.55 * Math.max(0, Math.sin((t - WORD.laughed) * 13)) * hold(t, WORD.laughed + 0.1, 245.4, 0.2),
  });
  return st;
}
// in the fox + crow two-shots she is drawn 1.3x so her acting reads (the scale changes only on cuts)
const TWO_SPANS = [[91.3, 107.5], [127.8, 139.5], [160.4, 164.3], [175.9, 184.4], [189.4, 194.9], [208.7, 213.9]];
const crowK = (t) => (TWO_SPANS.some(([a, b]) => t >= a && t < b) ? 1.3 : 1);
function crowOakRoot(t) {
  if (IN1.active(t) && t < IN1.landStart + 0.77) { const [x, y] = IN1.at(t); return { x, y, s: CS, face: -1 }; }
  if (OUT1.active(t) && t > OUT1.launch) { const [x, y] = OUT1.at(t); return { x, y, s: CS, face: -1 }; }
  return { x: OAK.perch.x, y: OAK.perch.y, s: CS * crowK(t), face: -1 };
}
// where the cheese is on the oak (null: not on this set)
function cheeseOak(t) {
  if (t < 26) return null;
  if (t < 50) return null;
  if (t < CAW_OFF) return { beak: true };
  const L = ch.limb;
  if (t < WORD.plop) {                                           // pops off the beak, plonks on the limb, teeters on the edge
    const u = clamp((t - CAW_OFF) / 0.45), b = ch.release;
    const x = lerp(b.x, L.x, u), y = lerp(b.y, L.y, u) - 40 * Math.sin(Math.PI * u);
    const rock = u < 1 ? 0 : 0.18 * Math.sin((t - CAW_OFF) * 9) * (0.6 + 0.4 * Math.sin((t - CAW_OFF) * 2.3));
    return { x, y, rot: -0.15 + (TAU + 0.2) * ease(u) + rock, sz: CHZ };
  }
  if (t < SNAP) {                                                // Plop! down, down, down... into his mouth
    const p = clamp((t - WORD.plop) / (SNAP - WORD.plop)), M = ch.mouth;
    const tip = clamp(p / 0.08);
    const fy = 0.65 * (1 - (1 - p) ** 2.4) + 0.35 * p + 0.03 * Math.sin(p * TAU * 3) * (1 - p);
    const sway = 46 * Math.sin(p * Math.PI * 3.2) * (1 - p) ** 0.8;
    return { x: lerp(L.x, M.x, ease(p)) + sway + 10 * tip, y: lerp(L.y, M.y, fy), rot: 0.2 + 0.6 * Math.sin(p * Math.PI * 3.2) + 3.4 * p, sz: CHZ };
  }
  return { fox: true };
}
function makeOak() {
  makePath();
  fox = { pose: foxOakPose, root: (t) => { const p = OAK.pathAt(foxU(t)); return { x: p.x, y: p.y, s: OAK.fox.s * p.k, face: 1 }; } };
  crowOak = { pose: crowOakPose, root: crowOakRoot };
  const o = crowO(crowOak, CAW_OFF), b = R.crow.beakTipAt(crowOak.pose, CAW_OFF, { ...o, since: 51 });
  const lx = OAK.perch.x + 52, ly = OAK.perchTopAt(lx) - 9;
  const m = R.fox.mouthAt(fox.pose, SNAP, { ...foxO(fox, SNAP), since: 70 });
  ch = { release: { x: b.gripX, y: b.gripY + 4 * CS }, limb: { x: lx, y: ly }, mouth: { x: m.x, y: m.y + 5 * OAK.fox.s } };
  console.warn('[story] oak', JSON.stringify({ perch: [OAK.perch.x, OAK.perch.y | 0], fox: [OAK.fox.x, OAK.fox.y | 0], uf: PU.uf, uin: PU.uin, release: [ch.release.x | 0, ch.release.y | 0], limb: [lx | 0, ly | 0], mouth: [m.x | 0, m.y | 0] }));
}
// the cheese held by the fox: in his mouth, handed to his paw at his chest, and back again
function foxCheese(g, t, since, sz) {
  const o = { ...foxO(fox, t), since };
  const mouth = () => { const m = R.fox.mouthAt(fox.pose, t, o); return [m.x, m.y + 5 * o.scale]; };
  const paw = () => { const p = R.fox.pawsAt(fox.pose, t, o)[3].ball; return [p.x - 6 * o.scale, p.y - 26 * o.scale]; };
  let p, k;
  if (t < TO_PAW[0]) p = mouth();
  else if (t < TO_PAW[1]) { k = ease((t - TO_PAW[0]) / (TO_PAW[1] - TO_PAW[0])); const a = mouth(), b = paw(); p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 10 * Math.sin(Math.PI * k)]; }
  else if (t < TO_MOUTH[0]) p = paw();
  else if (t < TO_MOUTH[1]) { k = ease((t - TO_MOUTH[0]) / (TO_MOUTH[1] - TO_MOUTH[0])); const a = paw(), b = mouth(); p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 10 * Math.sin(Math.PI * k)]; }
  else p = mouth();
  drawCheese(g, p[0], p[1], 0.15, sz);
}
// cheese bites: he nibbles it smaller while he munches
const cheeseLeft = (t) => CHZ * (1 - 0.12 * sm(t, 182.7, 184.4) - 0.12 * sm(t, 185.4, 189.3) - 0.2 * sm(t, 219.4, 224));
function oakActors(h, t, since, mood) {
  const tint = mood === 'sunset' ? ['#d07060', 0.1] : ['#ffd8a0', 0.0];
  tinted(h, tint[0], tint[1], (g) => {
    const c = cheeseOak(t);
    const foxOn = t > T_IN - 0.5 && t < T_OUT + 0.2;
    if (foxOn) {
      drawFox(g, fox, t, since, 'back');
      if (c && c.fox && t > TO_PAW[0] + 0.15 && t < TO_MOUTH[1] - 0.15) foxCheese(g, t, since, cheeseLeft(t));
      drawFox(g, { ...fox, shadow: false }, t, since, 'front');
      if (c && c.fox && !(t > TO_PAW[0] + 0.15 && t < TO_MOUTH[1] - 0.15)) foxCheese(g, t, since, cheeseLeft(t));
    }
    const crowOn = (t < 26) || (t > 50 && t < OUT1.tEnd);
    if (crowOn) {
      drawCrow(g, crowOak, t, since);
      if (c && c.beak) cheeseInBeak(g, crowOak, t, since, CHZ * crowK(t));
    }
    if (c && c.x !== undefined) drawCheese(g, c.x, c.y, c.rot, c.sz);
  });
}
function oakAfter(h, t, since) {
  // feathers gleaming, the clever twinkle, the cheese gleaming up high, the eyes like stars, the sunshine on her feathers
  const o = crowO(crowOak, t), cx = o.x, cy = o.y - 60 * CS;
  if (t < 26) glints(h, t, cx, cy, 70 * CS, hold(t, WORD.gleamed, 21.4, 0.4), 5, 1);
  if (t > 76 && t < 83) { const b = R.crow.beakTipAt(crowOak.pose, t, { ...o, since }); twinkle(h, b.gripX + 8, b.gripY - 4, 16, bump(t, WORD.beak, WORD.beak + 0.3, 81.6, 82.2)); }
  if (t > 116 && t < 121) { const e = { x: cx + 18, y: cy - 36 * CS }; twinkle(h, e.x - 6, e.y - 4, 12, bump(t, WORD.stars, WORD.stars + 0.3, 119.4, 120.0)); twinkle(h, e.x + 10, e.y - 16, 9, bump(t, WORD.stars + 0.25, WORD.stars + 0.55, 119.6, 120.2)); }
  if (t > 125 && t < 128) glints(h, t, cx, cy, 80 * CS, hold(t, WORD.sunshine, 127.0, 0.4), 6, 3);
  if (t > 132 && t < 139) glints(h, t, cx, cy - 20 * CS, 90 * CS, 0.7 * hold(t, WORD.queen + 0.5, 138.4, 0.5), 5, 5);
  // she can't say a word: she hums through her cheese, and nods
  hum(h, t, cx + 30 * CS, cy - 50 * CS, hold(t, 59.4, 61.6, 0.3) + hold(t, WORD.lovely, 148.0, 0.4) + 0.7 * hold(t, 155.4, 159.4, 0.4), 0.8, 1);
  // Caw! Caw! Caaaw!
  if (t > 172 && t < 177) { const b = R.crow.beakTipAt(crowOak.pose, t, { ...o, since }); cawRings(h, t, b.x, b.y, [WORD.caw1, WORD.caw2, WORD.caw3, WORD.caw3 + 0.45], 0.9, 1); }
  // the crow's croaky laugh
  if (t > 241 && t < 246) { const b = R.crow.beakTipAt(crowOak.pose, t, { ...o, since }); hum(h, t, b.x + 10, b.y - 10, 0.6 * hold(t, WORD.croaky, 245.4, 0.3), 0.7, 1); }
}
function drawOakShot(g, t, c, mood, since, extra = {}) {
  S.paperBg(g);
  drawOak(g, t, c, mood, { actors: (h) => oakActors(h, t, since, mood), after: (h) => { oakAfter(h, t, since); if (extra.after) extra.after(h); }, ...extra.o });
}
// ---- the shots on the oak
const PCH = () => OAK.perch, FX = () => OAK.fox;
const two = (z = 1.3) => V((OAK.perch.x + OAK.fox.x) / 2 + 10, OAK.fox.y, z + 0.1, 800);
const crowClose = (z = 2.3) => view(OAK.perch.x + 24, OAK.perch.y - 34, z);
const foxClose = (z = 2.0) => V(OAK.fox.x - 40, OAK.fox.y, z, 820);
const camOakA = (t) => camPath(t, view(860, 520, 1.04), [
  [7.0, 14.4, view(1020, 520, 1.1)],                          // the meadow full of buttercups, the bees humming
  [14.8, 17.8, view(PCH().x + 20, PCH().y + 10, 1.9)],        // there lived a shiny black crow
  [21.4, 24.4, crowClose(2.4)],                               // very, very proud
]);
const camOakB = (t) => camPath(t, view(700, 420, 1.25), [
  [50.4, 52.8, view(PCH().x + 10, PCH().y - 10, 1.9)],        // she flies in and sits
  [55.8, 58.0, crowClose(2.5)],                               // her beak full of cheese
]);
function camOakMain(t) {
  return camPath(t, V(1420, FX().y, 1.15, 820), [
    [70.4, 73.4, V(1260, FX().y, 1.25, 820)],                 // he trots in along the path
    [73.4, 75.4, foxClose(1.9)],                              // sniff, sniff
    { cut: 77.85, v: crowClose(2.1) },                        // he looked up... there it was, way up high
    [80.6, 82.4, crowClose(2.6)],                             // in the crow's beak
    { cut: 83.0, v: foxClose(1.95) },                         // f01
    [86.0, 90.0, foxClose(2.15)],
    { cut: 91.3, v: two(1.4) },                               // n09: he sits down
    [96.6, 98.4, foxClose(2.05)],                             // his very best smile
    { cut: 100.8, v: two(1.3) },                              // f02 good morning, Miss Crow (the bow)
    { cut: 107.5, v: crowClose(2.3) },                        // n10 said nothing... sat up taller
    [108.0, 112.0, crowClose(2.45)],
    { cut: 112.9, v: foxClose(2.0) },                         // f03
    [113.0, 119.8, foxClose(2.2)],
    { cut: 120.5, v: crowClose(2.15) },                       // n11 fluffed, this way and that
    { cut: 127.8, v: two(1.3) },                              // f04 such an elegant beak...
    [128.0, 138.4, two(1.42)],
    { cut: 139.5, v: crowClose(2.2) },                        // n12 round as a ball
    [139.6, 148.0, crowClose(2.5)],
    { cut: 148.8, v: foxClose(2.0) },                         // f05 if only I could hear you sing
    [149.0, 159.4, foxClose(2.3)],
    { cut: 160.4, v: two(1.3) },                              // n13 well! she could not resist
    { cut: 164.3, v: crowClose(2.2) },                        // she lifted her head... closed her eyes... opened her beak
    [164.4, 171.8, crowClose(2.7)],
    [171.9, 172.5, crowClose(2.45)],                          // Caw! Caw! Caaaw!
    { cut: 175.9, v: two(1.3) },                              // Plop! down, down, down
    [176.4, 181.8, V(OAK.fox.x - 40, OAK.fox.y, 1.6, 830)],    // ...right into the fox's waiting paws
    { cut: 184.4, v: crowClose(2.2) },                        // c02 oh no! my cheese!
    { cut: 189.4, v: two(1.35) },                             // he licks his lips; f06 thank you (the bow)
    { cut: 194.9, v: foxClose(2.0) },                         // you do have a voice... a very loud one
    [199.4, 207.8, foxClose(2.3)],                            // f07 the secret, kindly
    { cut: 208.7, v: two(1.35) },                             // f08 sweet words...
    { cut: 213.9, v: V(1000, OAK.fox.y, 1.12, 800) },          // n15 the swish, the bow, off into the woods
    [218.8, 223.0, V(640, OAK.fox.y, 1.08, 790)],
  ]);
}
const camOakLate = (t) => camPath(t, crowClose(1.9), [
  [223.6, 228.0, crowClose(2.2)],                             // thinking
  [236.0, 237.4, crowClose(2.4)],                             // next time!
  [241.6, 243.4, crowClose(2.1)],                             // the big croaky laugh
  [247.4, 250.6, view(OAK.perch.x + 260, OAK.perch.y - 60, 1.4)], // off she flies
]);

// ================================================================ THE WINDOWSILL (n03 .. n05, and n18 breakfast)
const WS = WINDOW.land.s, WCH = WINDOW.cheese.size;
const W_ROOT = WINDOW.cheese.x + 96 * WS;                     // her root when the beak reaches the cheese (peck aim -96)
const W_IN = flight({ pts: [[2080, 120], [1700, 220], [1380, 430], [W_ROOT + 60, WINDOW.sill.y - 60], [W_ROOT, WINDOW.sill.y]], t0: WORD.swooped - 0.6, t1: 45.45 });
const W_GRAB = 46.85;
const W_OUT = flight({ pts: [[W_ROOT, WINDOW.sill.y], [W_ROOT - 80, WINDOW.sill.y - 120], [W_ROOT + 60, WINDOW.sill.y - 330], [1400, 330], [1700, 380], [WINDOW.oakFar[0] + 10, WINDOW.oakFar[1] - 30]], t0: 47.35, takeoff: 1.2, tEnd: 51.0 });
const W_TURN = [48.0, 49.0];                                     // she turns round in the air, toward the oak
let crowWin, crowLate;
function crowWinPose(t) {
  const st = { t };
  if (W_IN.active(t)) Object.assign(st, W_IN.pose(t));
  if (W_OUT.active(t)) Object.assign(st, W_OUT.pose(t));
  if (t < W_TURN[1]) st.turn = sm(t, W_TURN[0], W_TURN[1]);
  return Object.assign(st, {
    eyeBig: hold(t, 45.5, 46.0, 0.25), headTilt: -0.15 * hold(t, 45.4, 46.1, 0.3), happy: 0.6 * bump(t, 47.0, 47.3, 47.8, 48.2),
    peck: bump(t, 46.2, 46.75, 46.95, 47.4), fluff: 0.3 * bump(t, 45.5, 45.8, 46.0, 46.3),
  });
}
function crowWinRoot(t) {
  let x = W_ROOT, y = WINDOW.sill.y;
  if (t < W_IN.landStart + 0.77) [x, y] = W_IN.at(t);
  else if (t > W_OUT.launch) [x, y] = W_OUT.at(t);
  const s = t > W_OUT.launch ? WS * lerp(1, 0.25, sm(t, 48.6, 51.0)) : WS;  // shrinking as she flies off to the far oak
  return { x, y, s, face: t < W_TURN[1] ? 1 : -1 };
}
function drawWindowShot(g, t) {
  S.paperBg(g);
  const since = t < W_TURN[1] ? 25 : W_TURN[1];
  const c = camPath(t, view(960, 540, 1.02), [
    [26.0, 31.0, view(900, 520, 1.12)],                          // the farmer's wife's kitchen windowsill, the crumbs
    [32.2, 35.4, view(WINDOW.cheese.x + 40, WINDOW.cheese.y - 80, 1.75)],   // something special
    [36.6, 39.2, view(WINDOW.cheese.x + 20, WINDOW.cheese.y - 60, 2.3)],    // a little piece of golden cheese!
    [42.0, 44.4, view(WINDOW.cheese.x + 160, WINDOW.cheese.y - 140, 1.5)],  // ... the crow swoops down
    [47.6, 50.2, view(1180, 480, 1.1)],                          // off to the old oak
  ]);
  drawWindow(g, t, c, 'morning', { cheese: t < W_GRAB,
    actors: (h) => { if (t > W_IN.t0 && t < W_OUT.tEnd) { drawCrow(h, crowWin, t, since, t > W_OUT.launch ? null : 0); if (t >= W_GRAB) cheeseInBeak(h, crowWin, t, since, WCH * crowWin.root(t).s / WS); } },
    after: (h) => { twinkle(h, WINDOW.cheese.x + 18, WINDOW.cheese.y - 20, 22, bump(t, WORD.cheese + 0.2, WORD.cheese + 0.6, 39.0, 39.8)); twinkle(h, WINDOW.cheese.x - 14, WINDOW.cheese.y - 8, 14, bump(t, 39.9, 40.3, 40.9, 41.5)); },
  });
}
// breakfast after all: fresh crumbs
const L_IN = flight({ pts: [[2100, 160], [1700, 260], [1350, 470], [1110, WINDOW.sill.y - 70], [1060, WINDOW.sill.y]], t0: 251.0, t1: 253.0 });
function crowLatePose(t) {
  const st = { t };
  if (L_IN.active(t)) Object.assign(st, L_IN.pose(t));
  const pk = t > 253.6 && t < 258.4 ? Math.max(0, Math.sin((t - 253.6) * 3.0)) ** 2 : 0;
  return Object.assign(st, { peck: pk * hold(t, 253.6, 258.2, 0.2), happy: 0.7 * hold(t, 253.2, 253.8, 0.3) + 0.8 * hold(t, WORD.lovelyB + 0.3, 259.4, 0.4) * (1 - pk), fluff: 0.3 });
}
function drawWindowLate(g, t) {
  S.paperBg(g);
  const c = camPath(t, view(1060, 520, 1.15), [[253.4, 256.4, view(1000, WINDOW.sill.y - 70, 1.7)]]);
  const r = (tt) => { if (tt < L_IN.landStart + 0.77) { const [x, y] = L_IN.at(tt); return { x, y, s: WS, face: 1 }; } return { x: 1060, y: WINDOW.sill.y, s: WS, face: 1 }; };
  drawWindow(g, t, c, 'late', { cheese: false, crumbs: 1 - 0.35 * sm(t, 253.6, 258.4),
    actors: (h) => { if (t > L_IN.t0) drawCrow(h, { pose: crowLatePose, root: r }, t, 250, 0); } });
}

// ================================================================ THE TROT (n07)
// Side-on and multiplane: the fox trots LEFT at the camera's pace while the meadow slides by under him.
const TR0 = 62.4, TRV = 200, TRS0 = 900;
const trotScroll = (t) => TRS0 + TRV * (t - TR0);
function foxTrotPose(t) {
  return { t, walk: trotScroll(t) / (FSTRIDE * TROT_PAN.foxS), walkAmt: 1, trot: 1, smile: 0.75,
    smug: hold(t, WORD.twinkle + 0.4, 70.4, 0.4), tailLift: 0.3 * bump(t, WORD.tail, WORD.tail + 0.5, 67.0, 67.6), tailCurl: 0.5 * Math.sin((t - WORD.tail) * 6) * hold(t, WORD.tail, 67.2, 0.3) };
}
function drawTrotShot(g, t) {
  S.paperBg(g);
  const sc = trotScroll(t), gy = TROT_PAN.groundAt(960, sc), s = TROT_PAN.foxS;
  const c = camPath(t, view(960, 560, 1.0), [
    [WORD.tail - 0.2, WORD.tail + 1.2, V(1030, gy, 1.45, 800)],      // his bushy red tail
    [WORD.twinkle - 0.2, WORD.twinkle + 1.2, V(900, gy, 2.0, 840)],  // the clever twinkle in his eye
  ]);
  const A = { pose: foxTrotPose, root: () => ({ x: 960, y: gy, s, face: 1 }) };
  drawTrot(g, trotParallax('morning'), c, sc, t, { actors: (h) => drawFox(h, A, t, TR0 - 0.5),
    after: (h) => { const e = R.fox.eyeAt(A.pose, t, { x: 960, y: gy, scale: s, face: 1, since: TR0 - 0.5 }); twinkle(h, e.x - 4, e.y - 6, 18, bump(t, 68.6, 69.0, 69.5, 70.0)); } });
}

// ================================================================ GOODNIGHT
// the sun goes down over the oak (the limb empty), then the nest, the den, the night
function drawOakSunset(g, t) {
  drawOakShot(g, t, camPath(t, view(1000, 520, 1.02), [[259.4, 264.6, view(1080, 470, 1.1)]]), 'sunset', 259);
}
const N_IN = flight({ pts: NEST.landFrom.map((p) => [p[0], p[1]]), t0: 264.0, t1: 266.9 });
const crowNestPose = (t) => {
  const st = { t };
  if (N_IN.active(t)) Object.assign(st, N_IN.pose(t));
  return Object.assign(st, { fluff: 0.3 * hold(t, 267.0, 268.4, 0.4), happy: 0.6 * bump(t, 266.9, 267.3, 267.9, 268.4), sleep: sm(t, WORD.tucked, 270.6), legs: t < 267.4 });
};
const crowNestRoot = (t) => { if (t < N_IN.landStart + 0.77) { const [x, y] = N_IN.at(t); return { x, y, s: NEST.crow.s, face: 1 }; } return { x: NEST.crow.x, y: NEST.crow.y, s: NEST.crow.s, face: 1 }; };
const crowNest = { pose: crowNestPose, root: crowNestRoot };
function drawNestShot(mood, cams, since) {
  return (g, t) => {
    S.paperBg(g);
    const inNest = t > N_IN.landStart + 0.5;
    drawNest(g, t, cams(t), mood, {
      sleeper: (h) => { if (!inNest) return; if (mood === 'night') { h.save(); h.globalCompositeOperation = 'screen'; pool(h, NEST.crow.x, NEST.crow.y - 50, 190, 90, '#a4b0e4', 0.5); h.restore(); }
        tinted(h, '#b4c0f0', mood === 'night' ? 0.32 : 0, (hh) => drawCrow(hh, crowNest, t, since)); },
      actors: (h) => { if (!inNest && t > N_IN.t0) drawCrow(h, crowNest, t, since); },
      after: (h) => { if (mood === 'night') zzz(h, t, NEST.crow.x + 20, NEST.crow.y - 110, 282, 1e9); },
    });
  };
}
// the fox comes home to his den, lies down and curls up, his tail round him like a blanket
const D_X0 = 1480, D_WALK = [271.2, 274.2], D_CURL = [274.3, 276.6];
const denX = (t) => lerp(D_X0, DEN.fox.x, ((u) => 1 - (1 - u) ** 2)(clamp((t - D_WALK[0]) / (D_WALK[1] - D_WALK[0]))));
const denY = (x) => { const P = DEN.walkIn; for (let i = 1; i < P.length; i++) if (x >= P[i][0]) { const k = (x - P[i][0]) / (P[i - 1][0] - P[i][0]); return lerp(P[i][1], P[i - 1][1], k) - (DEN.walkIn[P.length - 1][1] - DEN.fox.y); } return DEN.fox.y; };
const foxDenPose = (t) => ({ t, walk: -(denX(t) - DEN.fox.x) / (DEN.fox.s * FSTRIDE), walkAmt: bump(t, D_WALK[0] - 0.4, D_WALK[0], D_WALK[1] - 0.4, D_WALK[1]), trot: 0.2,
  curl: sm(t, D_CURL[0], D_CURL[1]), sleepy: hold(t, 273.6, 276.0, 0.5), sleep: sm(t, 276.4, 279.6), happy: 0.4 * bump(t, 274.0, 274.4, 275.4, 275.8), smile: 0.8 });
const foxDen = { pose: foxDenPose, root: (t) => { const x = denX(t); return { x, y: denY(x), s: DEN.fox.s, face: 1 }; } };
function drawDenShot(mood, cams, since) {
  return (g, t) => {
    S.paperBg(g);
    drawDen(g, t, cams(t), mood, {
      sleeper: (h) => tinted(h, mood === 'night' ? '#26306a' : '#c06070', mood === 'night' ? 0.32 : 0.1, (hh) => drawFox(hh, foxDen, t, since)),
      after: (h) => { if (mood === 'night') zzz(h, t, DEN.fox.x - 40, DEN.fox.y - 120, 280, 1e9); },
    });
  };
}
function drawOakNight(cams, appear) {
  return (g, t) => { S.paperBg(g); drawOak(g, t, cams(t), 'night', { starsAppear: appear, fireflies: 18 }); };
}

// ---------------------------------------------------------------- the end titles
function drawEnd(g, t) {
  const last = S.line('n23'), END = S.TL.duration;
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
    R.fox = makeFox3(2, 5); R.crow = makeCrow3(2, 4);
    BUF_A = canvas(W, H, false); BUF_B = canvas(W, H, false); MASKC = canvas(240, 135, false); ABUF = canvas(W, H, false);
    makeOak();
    crowWin = { pose: crowWinPose, root: crowWinRoot };
    crowLate = null;
    const nestCamSun = (t) => camPath(t, view(1060, 480, 1.0), [[265.0, 268.6, view(NEST.crow.x, NEST.crow.y - 80, 1.6)], [268.8, 271.4, view(NEST.crow.x, NEST.crow.y - 70, 1.8)]]);
    const nestCamNight = (t) => camPath(t, view(NEST.crow.x, NEST.crow.y - 120, 1.25), [[284.4, 290.4, view(NEST.crow.x, NEST.crow.y - 80, 1.75)]]);
    const nestCamEnd = (t) => camPath(t, view(NEST.crow.x + 20, NEST.crow.y - 100, 1.75), [[303.0, 349.0, view(NEST.crow.x, NEST.crow.y - 140, 1.3)]]);
    const denCamSun = (t) => camPath(t, view(1180, 600, 1.15), [[273.6, 277.4, view(DEN.fox.x, DEN.fox.y - 90, 1.65)], [277.4, 281.4, view(DEN.fox.x, DEN.fox.y - 80, 1.8)]]);
    const denCamNight = (t) => camPath(t, view(DEN.fox.x, DEN.fox.y - 110, 1.45), [[297.4, 303.0, view(DEN.fox.x, DEN.fox.y - 80, 1.8)]]);
    const denCamEnd = (t) => camPath(t, view(DEN.fox.x, DEN.fox.y - 100, 1.7), [[350, 418, view(DEN.fox.x - 40, DEN.fox.y - 150, 1.3)]]);
    const nestCamEnd2 = (t) => camPath(t, view(NEST.crow.x - 60, NEST.crow.y - 160, 1.25), [[412, 464, view(NEST.crow.x + 10, NEST.crow.y - 90, 1.6)]]);
    const denCamEnd2 = (t) => camPath(t, view(DEN.fox.x + 60, DEN.fox.y - 140, 1.3), [[458, 510, view(DEN.fox.x, DEN.fox.y - 90, 1.75)]]);
    SHOTS = [
      [0, drawTitle],
      [6.6, (g, t) => drawOakShot(g, t, camOakA(t), 'morning', 6), 1.8],
      [WORD.every - 0.35, drawWindowShot, 1.4],
      [50.4, (g, t) => drawOakShot(g, t, camOakB(t), 'morning', 49), 0],
      [TR0, drawTrotShot, 1.0],
      [T_IN, (g, t) => drawOakShot(g, t, camOakMain(t), 'morning', 69), 0],
      [223.3, (g, t) => drawOakShot(g, t, camOakLate(t), 'late', 222), 2.0],
      [251.1, drawWindowLate, 0],
      [258.9, drawOakSunset, 2.2],
      [263.9, drawNestShot('sunset', nestCamSun, 263), 1.4],
      [271.2, drawDenShot('sunset', denCamSun, 270), 1.6],
      [280.8, drawNestShot('night', nestCamNight, 263), 2.2],
      [291.6, drawOakNight((t) => camPath(t, view(960, 540, 1.04), [[291.6, 297.6, view(1000, 560, 1.1)]]), 290), 2.0],
      [297.2, drawDenShot('night', denCamNight, 270), 2.0],
      [302.6, drawNestShot('night', nestCamEnd, 263), 2.4],
      [350, drawDenShot('night', denCamEnd, 270), 5.0],
      [412, drawNestShot('night', nestCamEnd2, 263), 6.0],
      [458, drawDenShot('night', denCamEnd2, 270), 6.0],
    ];
  },
  frame(t) { S.frame(t, [[0, master]]); },
};
