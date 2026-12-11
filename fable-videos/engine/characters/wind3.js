// wind3: the North Wind of "The North Wind and the Sun", in the owner's approved design (fables/_nws/wind.js, option A
// "Puffball"): a round, chubby cloud face with a big curly cloud beard, curly cloud hair round the crown and a short
// cloud tail behind; comic, boastful and good-natured, never menacing. Small dark button eyes, a little rosy nose,
// rosy cheeks that swell into round shiny balls when he puffs.
//
// Built like the series' "3" rigs: the HEAD is ONE 3D form seen at a yaw: the projected union of the cranium sphere and
// two cheek spheres (which swell up to 1.5x when he puffs), merged into a single scalloped cloud silhouette with one
// opaque fill, one shading and one ink line. Every face feature (eyes, nose, cheeks, mouth) is a point on that sphere,
// so the 3/4 view, a look round and a tilt agree. Hair, beard and tail are painted cloud curls (each an opaque baked
// puff with its own ink and spiral curl) riding on the head with spring follow-through and a slow, constant billow.
// Nothing is ever faded: every part is opaque; the breath stream grows in length, its leaves grow in and out in size.
//
// FACING: the head is R = 100 units (centre = the root, 0, 0); the beard hangs to y ~ +140, the tail reaches x ~ +225
// behind him. opts.face (or st.face): 1 = facing LEFT (default; he blows to the left), -1 = facing RIGHT. The mirror is
// built in: do NOT scale(-1, 1) yourself. Badger3 is ~300 units tall: in a sky shot the Wind is drawn at about the
// same scale as the badger (or bigger, he is a sky giant); the design sheet had him at R 100 beside a 300-unit badger.
//
//   const w = makeWind3(res, seed, { face: 1 })
//   w.draw(g, st) / w.drawAt(g, poseFn, t, { since })   springs: hair, beard and tail follow the head
//   w.mouth(st, o) / w.mouthAt(poseFn, t, o) -> {x, y} the lips in page coordinates (start the breath there)
//        o = { x, y, scale } gives page coordinates through your transform translate(x, y) scale(scale)
//   w.drawCloudBed(g, part, st)   part 'back' (draw before him) | 'front' (after him): the cushion cloud he flops onto
//        (drawn at his root, in his units; pass the same st for face / t)
//   exports: makeWind3, drawBreath(g, from, to, t, strength, o), drawCloudBed(g, part, x, y, s, { face, t, res }), WIND
//
//   drawBreath(g, from, to, t, strength 0..1, o)   the breath stream, in PAGE coordinates (draw it after him, outside
//        your scale): curling white wind lines with blue-grey ink, gusting along from `from` (his lips) toward `to`,
//        fanning out, with a few swirling leaves. strength sets how far it reaches (0.7 ~ all the way), its width and
//        the gusts' speed; ramp it up over ~0.5 s as he starts to blow. o: { lines 5, spread 0.22 (fraction of the
//        length), leaves 4, seed, scale 1 (line widths; use your stage scale), ink }
//        A gentle push / softest breeze: strength ~0.3.
//
// ---- state (numbers; ease them. Weights 0..1.)
//   t seconds (breathing, blinks, glances, billow), life 0..1 (idle bob and glances, default 1), face 1 | -1
//   x, y (offset), tilt rad (+ chin up), roll rad, look -1..1 (turns the head: -1 more profile, +1 toward front)
//   lookX, lookY -1..1 (eye glance), mouth 0..1 (one-piece talking mouth, lip-sync), smile (default 0.6), eye 0..1,
//   noBlink, puff 0..1 (cheeks: 1 = 1.5x), red 0..1 (extra red cheeks)
//   EXPRESSIONS / ACTIONS (weights):
//     boast     chin up, swelling with pride, a big grin, cheeks up (eyes a little crinkled)
//     laugh     a big belly laugh: eyes squeezed, mouth wide open, the head bouncing so the beard bounces after it
//     inhale    the enormous breath: chin up, cheeks swell to 1.5x, lips pressed into a little bud, eyes wide
//     blow      blowing: pursed open lips, round cheeks, head pushed forward (draw drawBreath from w.mouth(...))
//     strain    puffing harder and harder (use with blow): red cheeks, eyes squeezed tight, a trembling shake, sweat
//     tired     out of puff: cheeks deflated and red, heavy lids, panting open mouth, head drooping, sweat drops
//     flop      flopped exhausted onto the cloud cushion (tipped back, eyes shut, 'phew' mouth, little puffs of
//               breath); draw drawCloudBed 'back' before and 'front' after him
//     sheepish  "Well, blow me down!": a wobbly embarrassed smile, eyes glancing up and away, head tipped, a sweat drop
//     gentle    listening and learning: a soft smile, soft crinkled eyes, a small attentive tilt
//     hum       the lullaby hum at night: eyes closed, a small 'o' mouth, a slow gentle sway
//     push      the friendly little push: a small soft puff (small pursed lips, cheeks a little round; drawBreath ~0.3)
//     nod       PHASE-free: nod 0..1 tips the head down (drive it with a sine for nodding)
import { pool, ellipse, sprite, drawSprite, rgba, shade, tint, mix, clamp, lerp, penLine, wash, looseWash, blooms, soften, path, shadeEdge, smooth } from '../watercolor.js';
import { buttonEye, INK } from './kit.js';
import { TAU, fr, hash, sstep, glance, event, kernel, makeFilter, rot } from './rig3.js';

export const WIND = { col: '#e2e8f2', base: '#f4f6fa', sh: '#8e9ab8', ink: '#4a4a62', cheek: '#eda7b2', red: '#e66a76', nose: '#e8bcc6',
  lip: '#dd8f9c', mouth: '#5c2a36', tongue: '#d98a94', drop: '#bcd8f0' };
const C = WIND, R = 100;

// ---------------------------------------------------------------- the cloud curls (in head units, facing left)
// hair: [angle on the crown (screen, about the head centre), radius, curl dir]; drawn behind the head, peeking out
const HAIR = Array.from({ length: 7 }, (_, i) => { const a = -2.78 + i * (2.4 / 6); return [a, 0.27 + 0.03 * Math.sin(i * 1.9), a < -1.57 ? 1 : -1]; });
// the curly fringe: smaller curls sitting ON the rim, painted over the head's outline from brow to brow, so the crown
// is wrapped evenly in curls and no bare sphere edge shows
const FRINGE = Array.from({ length: 8 }, (_, i) => { const a = -2.62 + i * (2.1 / 7); return [a, i % 2 ? 0.16 : 0.19, a < -1.57 ? 1 : -1]; });
// tail: [x, y, r, dir] behind the head (far tip first)
const TAIL = [[2.08, 0.28, 0.19, 0], [1.68, 0.08, 0.31, -1], [1.14, 0.2, 0.45, -1]];
// beard: [x, y, r, dir] round the chin (drawn in this order, over the head)
const BEARD = [[0.95, 0.42, 0.24, -1], [-1.05, 0.38, 0.22, 1], [0.7, 0.72, 0.28, -1], [-0.78, 0.7, 0.26, 1], [0.32, 0.92, 0.3, -1],
  [-0.3, 0.92, 0.3, 1], [0.6, 1.08, 0.22, -1], [-0.6, 1.06, 0.2, 1], [0.02, 1.12, 0.26, 1]];
// the cushion cloud (in his root's units; back row before him, front lip after)
const BED_BACK = [[-1.2, 1.15, 0.5], [2.0, 1.15, 0.5], [-0.5, 0.9, 0.62], [1.3, 0.9, 0.62], [0.4, 0.85, 0.7]];
const BED_FRONT = [[-1.5, 1.55, 0.42], [2.3, 1.55, 0.4], [-0.75, 1.62, 0.5], [1.55, 1.62, 0.5], [0.4, 1.68, 0.56]];

// one opaque cloud puff (baked): base fill, a wash clipped inside, form shading, one ink line, a spiral curl
function paintPuff(g, r, dir, sd, o = {}) {
  const sh = ellipse(0, 0, r, r * 0.9, 44);
  g.save(); path(g, sh); g.clip();
  g.fillStyle = o.base || C.base; g.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  wash(g, sh, { color: o.col || C.col, opacity: 0.85, seed: sd, edge: 0.15, bleed: 0.02, layers: 18 });
  pool(g, r * 0.22, r * 0.42, r * 1.05, r * 0.7, C.sh, 0.42);
  pool(g, -r * 0.3, -r * 0.36, r * 0.62, r * 0.42, '#ffffff', 0.8);
  g.restore();
  penLine(g, sh, { closed: true, color: C.ink, w: Math.min(2.4, 1.2 + r * 0.025), alpha: 0.75, seed: sd + 5, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 3 + sd)) });
  if (dir) {
    const sp = [];
    for (let k = 0; k <= 22; k++) { const u = k / 22, rr = r * 0.6 * (1 - u * 0.8), a = -2.2 + dir * u * Math.PI * 1.7; sp.push([Math.cos(a) * rr, 0.12 * r + Math.sin(a) * rr]); }
    penLine(g, sp, { color: C.ink, w: Math.min(2, 1 + r * 0.02), alpha: 0.55, seed: 3, weight: (t) => 1 - 0.7 * t });
  }
}
const PUFFS = new Map();
function puffSprite(res, r, dir, sd, o = {}) {
  const k = [res, r.toFixed(1), dir, sd, o.col || ''].join('|');
  if (!PUFFS.has(k)) PUFFS.set(k, sprite({ x0: -r, y0: -r, w: 2 * r, h: 2 * r }, res, (g) => paintPuff(g, r, dir, sd, o), { seed: sd, grain: 0.1, margin: 0.06 }));
  return PUFFS.get(k);
}
// a little soft cloud of 'phew' (three overlapping puffs as ONE scalloped, opaque form)
function miniCloud(res) {
  const k = 'mini|' + res;
  if (!PUFFS.has(k)) {
    const P = [[-9, 2, 8], [0, -4, 10], [10, 2, 8], [1, 5, 8]], E = P.map(([x, y, r]) => ellipse(x, y, r, r * 0.9, 24));
    PUFFS.set(k, sprite({ x0: -20, y0: -16, w: 40, h: 28 }, res * 1.5, (g) => {
      for (const e of E) penLine(g, e, { closed: true, color: C.ink, w: 2.6, alpha: 0.7, seed: 4, weight: () => 1, wobble: 0.1 });
      g.save(); g.beginPath(); for (const e of E) { g.moveTo(...e[0]); for (const q of e) g.lineTo(q[0], q[1]); g.closePath(); } g.clip();
      g.fillStyle = '#f6f8fb'; g.fillRect(-30, -30, 60, 60); pool(g, 2, 7, 20, 7, C.sh, 0.4); pool(g, -4, -5, 8, 5, '#ffffff', 0.9); g.restore();
    }, { seed: 4, grain: 0.08, margin: 0.1 }));
  }
  return PUFFS.get(k);
}
const stamp = (g, s, x, y, k = 1, a = 0) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (k !== 1) g.scale(k, k); drawSprite(g, s); g.restore(); };

// the head's cloud texture: a square of paint, clipped out by the head each frame
const FIELDS = new Map();
function headField(res) {
  if (!FIELDS.has(res)) {
    const F = [[-190, -190], [190, -190], [190, 190], [-190, 190]];
    FIELDS.set(res, sprite({ x0: -190, y0: -190, w: 380, h: 380 }, res, (g) => {
      g.fillStyle = C.base; path(g, F); g.fill();
      looseWash(g, F, C.col, { opacity: 0.8, seed: 21, shift: 2, reserves: 0 });
      blooms(g, F, ['#ffffff', '#d6deec', '#f4ecee'], { n: 14, size: 0.14, seed: 22, alpha: 0.35 });
      soften(g, 0.9 * res);
    }, { seed: 23, grain: 0.1, margin: 0 }));
  }
  return FIELDS.get(res);
}

// ---------------------------------------------------------------- geometry
// a point on the head sphere: lon (+ toward his back), lat (+ down), radius; pitch (+ chin up), yaw Y (+ face to the left)
function proj(lon, lat, rr, Y, pitch) {
  const x = rr * Math.cos(lat) * Math.sin(lon), y = rr * Math.sin(lat), z = rr * Math.cos(lat) * Math.cos(lon);
  const cp = Math.cos(pitch), sp = Math.sin(pitch), y2 = y * cp - z * sp, z2 = y * sp + z * cp;
  return { x: x * Math.cos(Y) - z2 * Math.sin(Y), y: y2, d: x * Math.sin(Y) + z2 * Math.cos(Y) };
}
const NR = 180;
// the union of circles (projected spheres) round the origin as ONE outline, with a slow cloud scallop
function unionRing(circles, t) {
  const r = new Float64Array(NR);
  for (let i = 0; i < NR; i++) {
    const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (const [ex, ey, rr] of circles) { const b = dx * ex + dy * ey, D = b * b - (ex * ex + ey * ey - rr * rr); if (D < 0) continue; const s = b + Math.sqrt(D); if (s > r[i]) r[i] = s; }
  }
  let cur = r;
  for (let pass = 0; pass < 2; pass++) {
    const out = new Float64Array(NR);
    for (let i = 0; i < NR; i++) { let m = 0, w = 0; for (let k = -5; k <= 5; k++) { const ww = 6 - Math.abs(k); m += cur[(i + k + NR) % NR] * ww; w += ww; } out[i] = Math.max(cur[i], m / w * 0.995); }
    cur = out;
  }
  const pts = [];
  for (let i = 0; i < NR; i++) { const a = i / NR * TAU, sc = 1 + 0.012 * Math.sin(a * 9 + 1 + 0.5 * Math.sin(t * 0.45)); pts.push([Math.cos(a) * cur[i] * sc, Math.sin(a) * cur[i] * sc]); }
  return pts;
}

// ---------------------------------------------------------------- the pose solver
const DEF = { smile: 0.6, eye: 1, life: 1 };
const filtered = makeFilter(new Set(), DEF);
const KC = kernel(1.5, 0.3, 1.2, 13), LAGC = 0.12;
function solve(st) {
  const v = (k) => st[k] ?? DEF[k] ?? 0, w = (k) => clamp(v(k)), t = st.t || 0;
  const boast = w('boast'), laugh = w('laugh'), inhale = w('inhale'), blow = w('blow'), strain = w('strain'), tired = w('tired'),
    flop = w('flop'), sheep = w('sheepish'), gentle = w('gentle'), hum = w('hum'), push = w('push'), life = w('life');
  const br = Math.sin(t * TAU * 0.22), lb = Math.sin(t * TAU * 2.4), pant = 0.5 + 0.5 * Math.sin(t * TAU * 1.5);
  const P = { t, boast, laugh, inhale, blow, strain, tired, flop, sheep, gentle, hum, push };
  P.x = v('x') - 10 * blow - 5 * push + strain * 2.4 * Math.sin(t * TAU * 7.3) + 14 * flop;
  P.y = v('y') + life * 3 * br * (1 - flop) - 6 * boast - 9 * inhale + 8 * tired - laugh * 8 * Math.abs(lb) + hum * 4 * Math.sin(t * TAU * 0.16) + 26 * flop
    + tired * 2.5 * pant + strain * 1.6 * Math.sin(t * TAU * 6.1);
  P.roll = v('roll') + 0.11 * sheep + 0.07 * gentle + hum * 0.08 * Math.sin(t * TAU * 0.13) + laugh * 0.05 * lb - 0.42 * flop + 0.06 * tired;
  P.pitch = v('tilt') + 0.17 * boast + 0.15 * inhale - 0.07 * blow + 0.12 * laugh - 0.15 * tired - 0.05 * gentle + 0.05 * hum - 0.22 * w('nod') + 0.05 * sheep;
  P.sc = 1 + 0.05 * boast + 0.05 * inhale + life * 0.012 * br - 0.03 * tired;
  P.yaw = 0.2 + 0.25 * clamp(v('look'), -1, 1) - 0.06 * sheep;
  P.cheek = clamp(Math.max(v('puff'), inhale, blow * 0.62 + strain * 0.3, push * 0.4, boast * 0.18)) * (1 - 0.85 * tired);
  // eyes
  const bl = st.noBlink ? -1 : event(t, 4.3, 0.2, 7);
  const blink = bl >= 0 ? Math.sin(bl * Math.PI) : 0;
  P.eye = clamp(v('eye')) * (1 - blink) * (1 - 0.5 * tired) * (1 - hum) * (1 - flop);
  P.happy = laugh > 0.45 && strain < 0.5;
  P.squeeze = strain > 0.55 && !P.happy;
  P.sly = 0.35 * boast + 0.3 * gentle;
  P.eyeR = 9.6 * (1 + 0.14 * inhale);
  P.gx = clamp(v('lookX') + 0.45 * sheep + life * 0.25 * glance(t, 3.1, 9) * (1 - sheep), -1, 1);
  P.gy = clamp(v('lookY') - 0.4 * sheep + life * 0.12 * glance(t, 3.7, 13), -1, 1);
  P.blush = clamp(0.45 + 0.15 * boast + 0.35 * strain + 0.3 * tired + 0.25 * sheep + 0.12 * laugh + v('red'), 0, 1.2);
  P.redK = clamp(0.85 * strain + 0.6 * tired + v('red'));
  // mouth (one piece)
  P.open = Math.max(clamp(v('mouth')), 0.95 * laugh, 0.3 * boast, tired * (0.25 + 0.35 * pant), 0.45 * flop);
  P.smile = lerp(lerp(lerp(v('smile'), 1, Math.max(boast, laugh)), 0.05, tired), 0.85, gentle * (1 - laugh));
  P.oo = Math.max(blow, hum, push, inhale * (1 - blow), flop);
  P.ooOpen = (0.7 * blow + 0.22 * hum + 0.45 * push + 0.9 * flop) / Math.max(0.01, blow + hum + push + inhale * (1 - blow) + flop);
  P.wobble = sheep;
  P.sweat = Math.max(clamp((strain - 0.4) / 0.6), tired, sheep * 0.8);
  return P;
}

// ---------------------------------------------------------------- the mouth: one piece
function drawMouth(g, x, y, k, P) {
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const w = 0.36 * R, inkS = (lw = 2.2) => { g.strokeStyle = rgba(C.ink, 0.88); g.lineWidth = lw; g.stroke(); };
  if (P.oo > 0.5) {
    // pursed lips: one rosy ring with the dark opening inside (a closed bud when ooOpen is 0)
    const ho = clamp(P.ooOpen), rx = w * (0.2 + 0.06 * ho), ry = rx * 1.12, px = -w * 0.08;
    g.beginPath(); g.ellipse(px, 0, rx, ry, 0, 0, TAU); g.fillStyle = C.lip; g.fill();
    g.save(); g.clip(); pool(g, px - rx * 0.3, -ry * 0.4, rx * 0.6, ry * 0.4, '#ffffff', 0.5); g.restore();
    if (ho > 0.05) { g.beginPath(); g.ellipse(px - 1, 0, rx * (0.2 + 0.4 * ho), ry * (0.25 + 0.45 * ho), 0, 0, TAU); g.fillStyle = C.mouth; g.fill(); }
    else { g.beginPath(); g.moveTo(px - rx * 0.45, 1); g.quadraticCurveTo(px, 3, px + rx * 0.45, 1); g.strokeStyle = rgba(C.mouth, 0.85); g.lineWidth = 1.8; g.stroke(); }
    g.beginPath(); g.ellipse(px, 0, rx, ry, 0, 0, TAU); inkS(2);
  } else if (P.open > 0.04) {
    const open = clamp(P.open), sm = clamp(P.smile, -0.4, 1), hw = w * (0.48 + 0.1 * open), lift = w * 0.14 * sm, curve = w * 0.3 * sm;
    const top = lerp(curve * 0.8, w * 0.04, clamp(open * 2)), d = Math.max(top + w * 0.1, w * (0.14 + 0.72 * open));
    const sh = () => { g.beginPath(); g.moveTo(-hw, -lift); g.quadraticCurveTo(0, top, hw, -lift); g.quadraticCurveTo(hw * 0.92, d, 0, d); g.quadraticCurveTo(-hw * 0.92, d, -hw, -lift); g.closePath(); };
    sh(); g.fillStyle = C.mouth; g.fill(); g.save(); g.clip(); g.fillStyle = C.tongue; g.beginPath(); g.ellipse(0, d * 1.02, hw * 0.6, (d - top) * 0.5, 0, 0, TAU); g.fill(); g.restore();
    sh(); inkS();
  } else {
    const sm = clamp(P.smile, -0.4, 1), hw = w * 0.48, lift = w * 0.14 * sm, curve = w * 0.32 * sm;
    g.beginPath();
    if (P.wobble > 0.3) { for (let i = 0; i <= 14; i++) { const u = i / 14; const yy = Math.sin(u * Math.PI * 3) * 3.2 * P.wobble - u * 6 * P.wobble + curve * 0.4 * Math.sin(u * Math.PI); i ? g.lineTo(-hw * 0.8 + u * hw * 1.6, yy) : g.moveTo(-hw * 0.8, yy); } }
    else { g.moveTo(-hw, -lift); g.bezierCurveTo(-hw * 0.45, curve * 1.25, hw * 0.45, curve * 1.25, hw, -lift); }
    inkS(2.4);
  }
  g.restore();
}
function drop(g, x, y, s = 1, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(9, 4, 0, 8); g.quadraticCurveTo(-9, 4, 0, -12); g.closePath();
  g.fillStyle = C.drop; g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(-2.5, 1, 1.8, 3, 0.3, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(9, 4, 0, 8); g.quadraticCurveTo(-9, 4, 0, -12); g.closePath(); g.strokeStyle = rgba(C.ink, 0.65); g.lineWidth = 1.4; g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- the cushion cloud
export function drawCloudBed(g, part = 'back', x = 0, y = 0, s = 1, o = {}) {
  const res = o.res ?? 2, t = o.t ?? 0, F = (o.face ?? 1) < 0 ? -1 : 1;
  g.save(); g.translate(x, y); g.scale(F * s, s);
  const L = part === 'front' ? BED_FRONT : BED_BACK;
  L.forEach(([bx, by, r], i) => {
    const sd = 30 + i + (part === 'front' ? 10 : 0), k = 1 + 0.025 * Math.sin(t * 0.7 + i * 1.9);
    stamp(g, puffSprite(res, r * R, 0, sd, { col: '#e8ecf4' }), bx * R + 3 * Math.sin(t * 0.5 + i), by * R + 2 * Math.cos(t * 0.6 + i * 1.3), k);
  });
  g.restore();
}

// ---------------------------------------------------------------- the breath stream (page coordinates)
function leafShape(s) { return smooth([[-1, 0], [-0.45, -0.5], [0.4, -0.42], [1, 0], [0.4, 0.42], [-0.45, 0.5]].map(([a, b]) => [a * s, b * s])); }
export function drawBreath(g, from, to, t, strength = 1, o = {}) {
  strength = clamp(strength); if (strength < 0.02) return;
  const n = o.lines ?? 5, seed = o.seed ?? 3, sc = o.scale ?? 1, inkC = o.ink || '#5a6a8e';
  const dx0 = to[0] - from[0], dy0 = to[1] - from[1], L0 = Math.hypot(dx0, dy0) || 1, ux = dx0 / L0, uy = dy0 / L0, nx = -uy, ny = ux;
  // it starts just in front of the pursed lips, a narrow bundle (spread0) for one head-width (fan), then fans out
  const st0 = o.start ?? 14 * sc; from = [from[0] + ux * st0, from[1] + uy * st0];
  const L = Math.max(1, L0 - st0), uf = clamp((o.fan ?? 200 * sc) / L, 0.02, 0.6), spread0 = o.spread0 ?? 0.08;
  const reach = clamp(strength * 1.45), spread = (o.spread ?? 0.22) * L * (0.55 + 0.45 * strength), amp = (14 + 18 * strength) * sc;
  const waves = Math.max(1, L / (360 * sc)), glen = clamp(0.34 / waves, 0.1, 0.34), ng = Math.max(2, Math.round(0.75 / glen));
  const P = (lane, u, ph) => {
    const off = lane * (spread0 * L * Math.min(u, uf) * 0.5 + spread * Math.pow(Math.max(0, (u - uf) / (1 - uf)), 0.8))
      + Math.sin(u * 6.5 * waves - t * 4.2 + ph) * amp * (0.12 + 0.88 * sstep(u / uf)) * Math.min(1, u * 4 * waves);
    return [from[0] + ux * u * L + nx * off, from[1] + uy * u * L + ny * off];
  };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // the body of air: soft white bands along each lane, as far as it reaches
  for (let i = 0; i < n; i++) {
    const lane = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0, ph = i * 1.7 + seed, pts = [];
    for (let k = 0; k <= 60; k++) pts.push(P(lane, reach * k / 60, ph));
    const bw = (26 + 22 * strength) * sc, Lb = [], Rb = [];
    pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(60, k + 1)]; let ex = b[0] - a[0], ey = b[1] - a[1]; const d = Math.hypot(ex, ey) || 1;
      const ww = bw * 0.5 * sstep(k / 60 * reach / (uf * 1.5)) + 0.5; Lb.push([p[0] - ey / d * ww, p[1] + ex / d * ww]); Rb.push([p[0] + ey / d * ww, p[1] - ex / d * ww]); });
    g.fillStyle = 'rgba(255,255,255,0.15)'; path(g, Lb.concat(Rb.reverse())); g.fill();
  }
  // the gusts: tapered white wind lines with an ink edge travelling along the lanes, some curling at the front
  for (let i = 0; i < n; i++) {
    const lane = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0, ph = i * 1.7 + seed;
    for (let k = 0; k < ng; k++) {
      const len = glen * (1 + 0.3 * hash(i, seed + k)), sp = (0.42 + 0.5 * strength + 0.12 * hash(i * 3 + k, seed)) / Math.sqrt(waves);
      const head = fr(t * sp + hash(i, seed + 5) + k / ng) * (reach + len);
      const u1 = Math.min(head, reach), u0 = Math.max(0, head - len);
      if (u1 - u0 < 0.02) continue;
      const C = []; for (let m = 0; m <= 24; m++) C.push(P(lane, lerp(u0, u1, m / 24), ph));
      const curl = (i + k) % 2 === 0 && head < reach && u1 > uf * 1.3;
      if (curl) { // a spiral at the front end, turning away from the centre line
        const [tx, ty] = C[C.length - 1], side = lane >= 0 ? 1 : -1, cr = (16 + 10 * strength) * sc;
        const cx = tx + nx * cr * side, cy = ty + ny * cr * side, a0 = Math.atan2(ty - cy, tx - cx);
        for (let m = 1; m <= 16; m++) { const u = m / 16, rr = cr * (1 - 0.65 * u), a = a0 + side * u * Math.PI * 1.6; C.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      }
      const W = (7 + 8 * strength) * sc * (1 - 0.35 * u0) * (0.55 + 0.45 * sstep(u0 / uf)), Lp = [], Rp = [], N = C.length;
      for (let m = 0; m < N; m++) {
        const a = C[Math.max(0, m - 1)], b = C[Math.min(N - 1, m + 1)]; let ex = b[0] - a[0], ey = b[1] - a[1]; const d = Math.hypot(ex, ey) || 1; ex /= d; ey /= d;
        const f = m / (N - 1), ww = W * 0.5 * Math.sin(Math.PI * Math.min(1, f * 1.1 + 0.04)) ** 0.7 + 0.4;
        Lp.push([C[m][0] - ey * ww, C[m][1] + ex * ww]); Rp.push([C[m][0] + ey * ww, C[m][1] - ex * ww]);
      }
      const sh = Lp.concat(Rp.reverse());
      g.fillStyle = 'rgba(255,255,255,0.93)'; path(g, sh); g.fill();
      penLine(g, C.map(([x, y]) => [x + ny * W * 0.32, y - nx * W * 0.32 + W * 0.25]), { color: inkC, w: 1.9 * sc, alpha: 0.62, seed: i * 7 + k, weight: (u) => 0.2 + Math.sin(Math.PI * u) });
    }
  }
  // a few leaves caught in it, swirling (they grow in at the lips and shrink away at the front: no fading)
  const nl = o.leaves ?? 4, cols = ['#8fae5a', '#d9a441', '#c8703a', '#9cb85e'];
  for (let j = 0; j < nl; j++) {
    const u = fr(t * (0.22 + 0.2 * strength) + j / nl + hash(j, seed + 9) * 0.2) * 1.02;
    if (u > reach) continue;
    const grow = sstep((u - uf * 0.7) / 0.1) * sstep((reach - u) / 0.08);
    if (grow < 0.05) continue;
    const lane = (hash(j, seed + 11) - 0.5) * 1.6, [px, py] = P(lane, u, j * 2.3 + seed), sw = (16 + 10 * hash(j, 4)) * sc, wa = t * 3.1 + j * 2;
    const s = 12 * sc * grow;
    g.save(); g.translate(px + Math.cos(wa) * sw, py + Math.sin(wa) * sw * 0.7); g.rotate(t * 4 + j * 1.3); g.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(t * 3 + j)));
    const lf = leafShape(s);
    g.fillStyle = cols[j % cols.length]; path(g, lf); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(-s * 0.2, -s * 0.15, s * 0.4, s * 0.18, 0, 0, TAU); g.fill();
    penLine(g, lf, { closed: true, color: '#4a4030', w: 1.2 * sc, alpha: 0.7, seed: j });
    g.strokeStyle = rgba('#4a4030', 0.5); g.lineWidth = 0.9 * sc; g.beginPath(); g.moveTo(-s * 0.9, 0); g.lineTo(s * 0.85, 0); g.stroke();
    g.restore();
  }
  g.restore();
}

// ---------------------------------------------------------------- the rig
export function makeWind3(res = 1, seed = 7, opts = {}) {
  const FACE0 = opts.face ?? 1, rs = Math.max(1, res) * 1.25;
  const field = headField(rs);
  const sp = { hair: HAIR.map(([, r, d], i) => puffSprite(rs, r * R, d, 40 + i)), tail: TAIL.map(([, , r, d], i) => puffSprite(rs, r * R, d, 50 + i)),
    beard: BEARD.map(([, , r, d], i) => puffSprite(rs, r * R, d, 60 + i)), fringe: FRINGE.map(([, r, d], i) => puffSprite(rs, r * R, d, 80 + i)), mini: miniCloud(rs) };

  // where the head sits and how the face looks (internal: facing left)
  function head(P) {
    const Y = P.yaw, pt = P.pitch, cs = 1 + 0.5 * P.cheek;
    const cheeks = [-1, 1].map((s) => { const c = proj(s * 0.85, 0.27, 0.6 * R * (1 + 0.12 * P.cheek), Y, pt); return { s, x: c.x + (s > 0 ? 0.16 * R * P.cheek : 0), y: c.y, d: c.d, r: 0.45 * R * cs }; });
    return { Y, pt, cs, cheeks, ring: unionRing([[0, 0, R], ...cheeks.map((c) => [c.x, c.y, c.r])], P.t) };
  }
  const local = (P, p) => { const q = rot([p[0] * P.sc, p[1] * P.sc], P.roll); return [P.x + q[0], P.y + q[1]]; };

  function paint(g, P, Lg) {
    const F = P.F, t = P.t, Hd = head(P);
    // the springs: how far the lagging head is from the head, in head-local units, and the lagging roll
    const dv = rot([Lg.x - P.x, Lg.y - P.y], -P.roll), dr = Lg.roll - P.roll;
    const follow = (p, k) => { const q = rot(p, dr * k); return [q[0] + dv[0] * k / P.sc, q[1] + dv[1] * k / P.sc]; };
    const fc = proj(0, 0, R, Hd.Y, Hd.pt);  // the face centre
    g.save(); if (F < 0) g.scale(-1, 1);
    g.save(); g.translate(P.x, P.y); g.rotate(P.roll); g.scale(P.sc, P.sc);
    // ---- the tail (far tip first) and hair, behind the head
    TAIL.forEach(([x, y, r], i) => {
      const k = 0.55 + 0.5 * (x / 2.1), bil = Math.sin(t * 0.8 + i * 1.7);
      const p = follow([x * R + 4 * Math.sin(t * 0.55 + i) - P.boast * 6, y * R + 6 * Math.sin(t * 0.9 + i * 1.1) * (x / 2) - P.pitch * 30], k);
      stamp(g, sp.tail[i], p[0], p[1], 1 + 0.045 * bil, 0.05 * bil);
    });
    HAIR.forEach(([a, r], i) => {
      const bil = Math.sin(t * 0.7 + i * 1.3), rr = 0.9 * R + 3 * bil;
      const p = follow([Math.cos(a) * rr + fc.x * 0.12, Math.sin(a) * rr * 0.97], 0.35 + 0.25 * Math.max(0, -Math.sin(a)));
      stamp(g, sp.hair[i], p[0], p[1], 1 + 0.035 * bil, 0.04 * bil);
    });
    // ---- the head: ONE form (cranium + cheeks), opaque, textured, shaded, inked
    const ring = Hd.ring;
    g.save(); path(g, ring); g.clip();
    g.fillStyle = C.base; g.fillRect(-260, -260, 520, 520);
    g.save(); g.globalAlpha = 0.8; drawSprite(g, field); g.restore();
    pool(g, fc.x, fc.y + 0.15 * R, 0.85 * R, 0.62 * R, '#fbe8e0', 0.28);
    pool(g, -0.36 * R, -0.46 * R, 0.62 * R, 0.4 * R, '#ffffff', 0.7);
    for (const c of Hd.cheeks) { const k = clamp((Hd.cs - 1) * 2.4);
      if (k > 0.01) { // a soft painted crescent of shadow under the ball of the cheek (blurred fill, no ink line)
        g.save(); g.filter = `blur(${(c.r * 0.09 * Math.hypot(...[g.getTransform().a, g.getTransform().b])).toFixed(1)}px)`;
        g.beginPath(); g.rect(c.x - c.r * 1.2, c.y + c.r * 0.15, c.r * 2.4, c.r * 1.2); g.clip(); g.beginPath(); g.ellipse(c.x, c.y + c.r * 0.04, c.r * 0.94, c.r * 0.9, 0, 0, TAU); g.ellipse(c.x, c.y - c.r * 0.22, c.r * 1.02, c.r * 0.86, 0, 0, TAU, true);
        g.fillStyle = rgba(C.sh, 0.55 * k); g.fill('evenodd'); g.restore();
        pool(g, c.x - c.r * 0.12 * c.s, c.y + c.r * 0.82, c.r * 0.8, c.r * 0.22, C.sh, 0.3 * k); } }
    shadeEdge(g, ring, { color: C.sh, alpha: 0.4, width: 38, dx: -12, dy: -14 });
    g.restore();
    penLine(g, ring, { closed: true, color: C.ink, w: 2.6, alpha: 0.8, seed: 25, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 6 + 1)) });
    // ---- the curly fringe over the crown's outline (springs and billow like the hair)
    FRINGE.forEach(([a], i) => {
      const bil = Math.sin(t * 0.75 + i * 1.1), rr = 0.97 * R + 1.5 * bil;
      const p = follow([Math.cos(a) * rr, Math.sin(a) * rr], 0.25 + 0.2 * Math.max(0, -Math.sin(a)));
      stamp(g, sp.fringe[i], p[0], p[1], 1 + 0.03 * bil, 0.05 * bil);
    });
    // ---- blush (rosier and redder with effort)
    const bc = mix(C.cheek, C.red, P.redK);
    for (const c of Hd.cheeks) { const k = clamp((Hd.cs - 1) * 2), q0 = proj(c.s * 0.6, 0.24, R, Hd.Y, Hd.pt), vis = clamp(q0.d / R * 1.8 + 0.25);
      const qx = lerp(q0.x, c.x + c.r * 0.05 * -c.s, k), qy = lerp(q0.y, c.y - c.r * 0.05, k), rr = lerp(0.19 * R, c.r * 0.62, k);
      pool(g, qx, qy, rr, rr * 0.7, bc, Math.min(0.95, 0.8 * P.blush + 0.3 * k) * vis);
      if (k > 0.05) { pool(g, qx - rr * 0.3, qy - rr * 0.42, rr * 0.5, rr * 0.3, '#ffffff', 0.95 * k * vis);
        g.save(); g.fillStyle = rgba('#ffffff', 0.85 * k * vis); g.beginPath(); g.ellipse(qx - rr * 0.32, qy - rr * 0.45, rr * 0.16, rr * 0.09, -0.35, 0, TAU); g.fill(); g.restore(); } }
    // ---- eyes: equal buttons on the sphere (cheeks up when grinning)
    const eyeLat = -0.1 - 0.03 * P.boast - 0.03 * P.laugh;
    for (const s of [-1, 1]) {
      const q = proj(s * 0.3 + P.gx * 0.06, eyeLat + P.gy * 0.05, R, Hd.Y, Hd.pt), er = P.eyeR;
      if (P.squeeze) { // squeezed tight: two soft chevrons > <
        const w = er * 1.05, dir = -s;
        penLine(g, [[q.x - w * dir, q.y - w * 0.75], [q.x + w * 0.5 * dir, q.y], [q.x - w * dir, q.y + w * 0.75]], { color: INK, w: 2.6, alpha: 0.9, weight: () => 1, wobble: 0.1 });
      } else buttonEye(g, q.x + P.gx * 2.5, q.y + P.gy * 2, P.eye, { R: er, happy: P.happy, sly: P.sly });
    }
    // ---- the nose: a little rosy ball on the sphere
    { const q = proj(0, 0.13, 1.03 * R, Hd.Y, Hd.pt), nr = 0.095 * R;
      g.save(); g.fillStyle = mix(C.nose, C.red, P.redK * 0.4); g.beginPath(); g.ellipse(q.x, q.y, nr, nr * 0.82, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(q.x - nr * 0.35, q.y - nr * 0.3, nr * 0.3, nr * 0.18, -0.3, 0, TAU); g.fill();
      g.strokeStyle = rgba(C.ink, 0.6); g.lineWidth = 1.6; g.beginPath(); g.arc(q.x, q.y, nr * 0.92, 0.15 * Math.PI, 0.9 * Math.PI); g.stroke(); g.restore(); }
    // ---- the beard, over the chin (bouncing after the head; puffed out when he swells with pride)
    BEARD.forEach(([x, y, r], i) => {
      const bil = Math.sin(t * 0.75 + i * 1.37), dist = Math.hypot(x, y);
      const bx = x * R * (1 + 0.08 * P.boast) + fc.x * 0.4 + 3 * Math.sin(t * 0.6 + i), by = y * R + P.pitch * -45 * (0.6 + 0.4 * y) + 2.5 * Math.cos(t * 0.7 + i * 1.7) + P.boast * 6 * y
        + P.laugh * 5 * y * Math.sin(t * TAU * 2.4 - 0.9 - i * 0.2);
      const p = follow([bx, by], 0.4 + 0.45 * clamp(dist / 1.2));
      stamp(g, sp.beard[i], p[0], p[1], (1 + 0.04 * bil) * (1 + 0.1 * P.boast), 0.05 * bil);
    });
    // ---- the mouth (one piece), on the sphere
    { const q = proj(0.02, 0.41 + (P.oo > 0.5 ? -0.02 : 0), R, Hd.Y, Hd.pt); drawMouth(g, q.x, q.y, 0.72 + 0.28 * clamp(q.d / R), P); }
    // ---- sweat drops, and little puffs of 'phew' when flopped
    if (P.sweat > 0.05) {
      const q = proj(0.55, -0.55, R * 1.05, Hd.Y, Hd.pt);
      drop(g, q.x + 6, q.y + 4 * Math.sin(t * 2), 0.9 * sstep(P.sweat * 1.5), 0.2);
      if (P.tired > 0.3 || P.strain > 0.6) { const u = fr(t * 0.8), q2 = proj(-0.7, -0.5, R * 1.08, Hd.Y, Hd.pt); drop(g, q2.x - 8 - u * 22, q2.y - 6 - Math.sin(u * Math.PI) * 18, 0.85 * Math.sin(u * Math.PI) * sstep(P.sweat), -0.5); }
    }
    if (P.flop > 0.4) {
      const q = proj(0.02, 0.41, R, Hd.Y, Hd.pt);
      for (let k = 0; k < 3; k++) { const u = fr(t * 0.5 + k / 3), s = Math.sin(u * Math.PI) * (1 - 0.4 * u) * (1.3 - 0.25 * k) * sstep((P.flop - 0.4) / 0.4);
        if (s > 0.05) stamp(g, sp.mini, q.x - 30 - u * 80, q.y - 12 - u * 50 + 6 * Math.sin(u * 7), s * 0.9, 0.2 * Math.sin(t + k)); }
    }
    g.restore(); g.restore();
  }

  function fill(P, st) { P.F = (st.face ?? FACE0) < 0 ? -1 : 1; return P; }
  const solveS = (st) => fill(solve(st), st);
  function at(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map(), cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const P = solveS({ ...cur, t }), f = filtered(poseFn, t, KC, since, cache), Lg = solve({ ...cur, ...f, t: t - LAGC });
    return { P, Lg };
  }
  const toCaller = (P, p, o = {}) => { const k = o.scale ?? 1; return { x: (o.x ?? 0) + k * P.F * p[0], y: (o.y ?? 0) + k * p[1] }; };
  const mouthPt = (P) => { const Hd = head(P), q = proj(0.02, 0.39, R, Hd.Y, Hd.pt); return local(P, [q.x - 0.36 * R * 0.08 - 0.06 * R, q.y]); };
  return {
    R,
    draw(g, st = {}) { const P = solveS(st); paint(g, P, P); },
    drawAt(g, poseFn, t, o = {}) { const { P, Lg } = at(poseFn, t, o); paint(g, P, Lg); },
    mouth(st = {}, o = {}) { const P = solveS(st); return toCaller(P, mouthPt(P), o); },
    mouthAt(poseFn, t, o = {}) { const P = solveS({ ...poseFn(t), t }); return toCaller(P, mouthPt(P), o); },
    drawCloudBed(g, part = 'back', st = {}) { drawCloudBed(g, part, 0, 0, 1, { face: st.face ?? FACE0, t: st.t || 0, res: rs }); },
  };
}
