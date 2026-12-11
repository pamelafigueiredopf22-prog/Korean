// sun3: the Sun of "The North Wind and the Sun", in the owner's approved design (fables/_nws/sun.js, option A "Rosy
// Petals"): a round, rosy-cheeked golden face in a ring of soft, rounded marigold petal rays (alternating orange and
// yellow), with a little kiss-curl on her brow. Warm, gentle and kindly: a "she". Never blinding, no spikes.
//
// Built like the series' "3" rigs: the face is ONE sphere (the disc is its silhouette): one opaque fill, one warm
// shading, one ink line, and every feature (button eyes, cheeks, the one-piece mouth, the kiss-curl) is a point on that
// sphere, seen at a small 3/4 yaw, so a look round, a nod and a tilt keep the face together. The petals sit BEHIND the
// disc; each is a baked, fully opaque painted petal (base fill, wash, shading, ink) that turns slowly, breathes, and
// stretches out when she shines; shining brightens them by painting a lit petal over the opaque one (never see-through).
// Only the glow round her is a soft radial wash.
//
// UNITS: the face disc is R = 100 (centre = the root, 0, 0); the petals reach ~1.45 R (1.7 R shining); the glow ~2.6 R.
// opts.face / st.face: 1 = facing LEFT (default: her 3/4 turn looks left), -1 = facing RIGHT. The mirror is built in.
//
//   const s = makeSun3(res, seed, { face: 1 })
//   s.draw(g, st) / s.drawAt(g, poseFn, t, { since })   springs: the petal ring and the kiss-curl lag the face a little
//   s.drawClipped(g, st, clip, poseFn?, t?, o?)   draw her only inside a path: clip(g) adds the path (in the same
//        coordinates you draw her in). Setting behind a hill: clip to the sky above the hill line, or simply draw the
//        hill after her. Peeping round a cloud: draw her, then drawCloud(...) in front.
//   exports: makeSun3, drawCloud(g, x, y, w, h, { seed, t, res }) an opaque fluffy sky cloud (with a slow billow),
//            SUN (colours)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once.)
//   t seconds (petal turn, breathing, blinks, glances), life 0..1 (idle bob and glances, default 1), face 1 | -1
//   x, y (offset), tilt rad (+ chin up), roll rad, look -1..1 (turn: -1 more to the side, +1 to the front)
//   lookX, lookY -1..1 (eye glance), mouth 0..1 (one-piece talking mouth, lip-sync), smile (default 0.75), eye 0..1,
//   noBlink, spin (extra petal turn, rad)
//   intensity 0..1   shining: the petals stretch out and glow, the warm glow round her brightens (ramp it slowly)
//   EXPRESSIONS / ACTIONS (weights):
//     shine     shining gently: happy closed crescent eyes, a soft open smile, rosier cheeks (with intensity)
//     amused    kind, gently amused: a lopsided smile, soft crinkled eyes glancing aside, a little tilt
//     teach     teaching: a slow nodding (the face nods, the petals follow), a warm smile
//     sleepy    sleepy and setting: heavy lids, petals drooping shorter and warmer, a slow sway
//     yawn      PHASE (~2.2 s): head tips back, eyes squeezed shut, a tall yawning mouth, then settles
import { pool, ellipse, sprite, drawSprite, rgba, shade, tint, mix, clamp, lerp, penLine, wash, looseWash, blooms, soften, path, shadeEdge, smooth, fluffy } from '../watercolor.js';
import { buttonEye } from './kit.js';
import { TAU, fr, sstep, bell, key, glance, event, kernel, makeFilter, rot } from './rig3.js';

export const SUN = { col: '#f5c24a', base: '#fde6a4', ray: '#f4a648', ray2: '#f7cf62', ink: '#8a4e1a', cheek: '#ef8a76', glow: '#fff1c0',
  mouth: '#7a3020', tongue: '#e48a70', lit: '#ffe7a0' };
const C = SUN, R = 100, NP = 14;

// ---------------------------------------------------------------- the petals (baked, opaque)
function petalShape(len, w) { return smooth([[0, 4], [w * 0.55, -len * 0.3], [w * 0.5, -len * 0.75], [0, -len], [-w * 0.5, -len * 0.75], [-w * 0.55, -len * 0.3]]); }
const PET = new Map();
function petalSprite(res, k, lit) {
  const key_ = [res, k, lit].join('|');
  if (!PET.has(key_)) {
    const len = 0.66 * R, w = 0.42 * R, sh = petalShape(len, w), col = lit ? (k ? '#fad466' : '#f7ad4e') : (k ? C.ray2 : C.ray);
    PET.set(key_, sprite({ x0: -w * 0.6, y0: -len - 4, w: w * 1.2, h: len + 10 }, res, (g) => {
      g.save(); path(g, sh); g.clip();
      g.fillStyle = '#fbe6b0'; g.fillRect(-w, -len - 10, 2 * w, len + 20);
      wash(g, sh, { color: col, opacity: 0.9, seed: 60 + k * 3 + (lit ? 1 : 0), edge: 0.2, bleed: 0.02, layers: 20 });
      pool(g, 0, -len * 0.18, w * 0.5, len * 0.35, lit ? '#ffd27a' : shade(col, 0.2), lit ? 0.35 : 0.25);
      pool(g, -w * 0.15, -len * 0.62, w * 0.25, len * 0.22, '#fff8e0', lit ? 0.7 : 0.45);
      g.restore();
      if (lit) { // a slightly lighter, warm-gold edge just inside the outline (the petal stays orange-gold)
        g.save(); path(g, sh); g.clip(); g.strokeStyle = 'rgba(255,226,140,0.85)'; g.lineWidth = 7; g.filter = `blur(${(1.5 * res).toFixed(1)}px)`; path(g, sh); g.stroke(); g.restore(); }
      penLine(g, sh, { closed: true, color: C.ink, w: 1.8, alpha: lit ? 0.58 : 0.62, seed: 61 + k, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 0.6)) });
      penLine(g, [[0, -len * 0.12], [0, -len * 0.55]], { color: C.ink, w: 1.1, alpha: 0.22, seed: 3 });
    }, { seed: 62 + k, grain: 0.1, margin: 0.06 }));
  }
  return PET.get(key_);
}
// the face's warm paint, clipped out by the disc each frame
const FIELDS = new Map();
function discField(res) {
  if (!FIELDS.has(res)) {
    const F = [[-130, -130], [130, -130], [130, 130], [-130, 130]];
    FIELDS.set(res, sprite({ x0: -130, y0: -130, w: 260, h: 260 }, res, (g) => {
      g.fillStyle = C.base; path(g, F); g.fill();
      looseWash(g, F, C.col, { opacity: 0.85, seed: 31, shift: 2, reserves: 0 });
      blooms(g, F, ['#ffe08a', '#f0b040', '#fff0c0'], { n: 14, size: 0.14, seed: 32, alpha: 0.3 });
      soften(g, 0.9 * res);
    }, { seed: 33, grain: 0.12, margin: 0 }));
  }
  return FIELDS.get(res);
}

// a point on the face sphere: lon (+ toward her back), lat (+ down), yaw Y (+ face to the left), pitch (+ chin up)
function proj(lon, lat, rr, Y, pitch) {
  const x = rr * Math.cos(lat) * Math.sin(lon), y = rr * Math.sin(lat), z = rr * Math.cos(lat) * Math.cos(lon);
  const cp = Math.cos(pitch), sp = Math.sin(pitch), y2 = y * cp - z * sp, z2 = y * sp + z * cp;
  return { x: x * Math.cos(Y) - z2 * Math.sin(Y), y: y2, d: x * Math.sin(Y) + z2 * Math.cos(Y) };
}

// ---------------------------------------------------------------- an opaque sky cloud (for peeping, and for sets)
const CLOUDS = new Map();
export function drawCloud(g, x, y, w, h, o = {}) {
  const res = o.res ?? 2, sd = o.seed ?? 5, t = o.t ?? 0, k = [res, w, h, sd].join('|');
  if (!CLOUDS.has(k)) {
    // one scalloped silhouette: the union of a row of round puffs (bigger in the middle) on a flat-ish base
    const n = Math.max(4, Math.round(w / h * 2.2)), P = [];
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, r = h * (0.32 + 0.3 * Math.sin(Math.PI * u)) * (0.9 + 0.2 * Math.abs(Math.sin(i * 2.3 + sd)));
      P.push([(u - 0.5) * (w - h * 0.5), h * 0.45 - r * 0.95, r]); }
    P.push([0, h * 0.2, h * 0.32]);
    const shapes = P.map(([x, y, r]) => ellipse(x, y, r, r * 0.92, 32));
    const clipAll = (g) => { g.beginPath(); for (const e of shapes) { g.moveTo(e[0][0], e[0][1]); for (const q of e) g.lineTo(q[0], q[1]); g.closePath(); } };
    CLOUDS.set(k, sprite({ x0: -w * 0.6, y0: -h * 0.9, w: w * 1.2, h: h * 1.5 }, res, (g) => {
      for (const e of shapes) penLine(g, e, { closed: true, color: '#5a5a72', w: 4.4, alpha: 0.6, seed: sd + 3, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 1)) });
      g.save(); clipAll(g); g.clip();
      g.fillStyle = '#f8f9fb'; g.fillRect(-w, -2 * h, 2 * w, 4 * h);
      for (const [x, y, r] of P) { pool(g, x + r * 0.2, y + r * 0.5, r * 1.1, r * 0.6, '#9aa6c0', 0.32); pool(g, x - r * 0.3, y - r * 0.35, r * 0.6, r * 0.4, '#ffffff', 0.85); }
      pool(g, 0, h * 0.42, w * 0.55, h * 0.22, '#9aa6c0', 0.35);
      g.restore();
    }, { seed: sd, grain: 0.1, margin: 0.04 }));
  }
  g.save(); g.translate(x + 3 * Math.sin(t * 0.3 + sd), y); g.scale(1 + 0.012 * Math.sin(t * 0.5 + sd), 1 + 0.018 * Math.sin(t * 0.45 + sd * 2)); drawSprite(g, CLOUDS.get(k)); g.restore();
}

// ---------------------------------------------------------------- the pose solver
const DEF = { smile: 0.75, eye: 1, life: 1 };
const filtered = makeFilter(new Set(['yawn']), DEF);
const KP = kernel(1.3, 0.35, 1.2, 11), LAGP = 0.12;
function solve(st) {
  const v = (k) => st[k] ?? DEF[k] ?? 0, w = (k) => clamp(v(k)), t = st.t || 0;
  const I = w('intensity'), shine = w('shine'), amused = w('amused'), teach = w('teach'), sleepy = w('sleepy'), life = w('life');
  const yu = v('yawn'), yw = yu > 0 && yu < 1 ? sstep(yu / 0.25) * (1 - sstep((yu - 0.7) / 0.3)) : 0;
  const br = Math.sin(t * TAU * 0.2), nod = Math.sin(t * TAU * 0.9);
  const P = { t, I, shine, amused, teach, sleepy, yw };
  P.x = v('x') + life * 2 * Math.sin(t * TAU * 0.07);
  P.y = v('y') + life * 2.5 * br + teach * 4 * Math.max(0, nod) + sleepy * 3 * Math.sin(t * TAU * 0.12);
  P.roll = v('roll') + 0.08 * amused + sleepy * 0.06 * Math.sin(t * TAU * 0.1) + life * 0.02 * Math.sin(t * TAU * 0.05) - 0.06 * yw;
  P.pitch = v('tilt') - teach * 0.16 * Math.max(0, nod) + 0.22 * yw - 0.08 * sleepy;
  P.yaw = 0.16 + 0.22 * clamp(v('look'), -1, 1) + 0.08 * amused;
  P.sc = 1 + life * 0.01 * br + 0.03 * yw;
  P.spin = v('spin') + t * 0.045;
  P.petal = (1 + 0.035 * br * life + 0.32 * I + 0.05 * shine) * (1 - 0.14 * sleepy) * (1 + 0.06 * yw);
  P.glow = I;
  const bl = st.noBlink ? -1 : event(t, 4.6, 0.2, 11), blink = bl >= 0 ? Math.sin(bl * Math.PI) : 0;
  P.eye = clamp(v('eye')) * (1 - blink) * (1 - 0.62 * sleepy) * (1 - yw);
  P.happy = shine > 0.5 && yw < 0.3;
  P.squeeze = yw > 0.3;
  P.sly = 0.4 * amused + 0.15 * teach;
  P.gx = clamp(v('lookX') + 0.5 * amused + life * 0.22 * glance(t, 3.4, 5), -1, 1);
  P.gy = clamp(v('lookY') + 0.1 * amused + life * 0.1 * glance(t, 4.1, 8), -1, 1);
  P.blush = 0.55 + 0.25 * shine + 0.15 * I + 0.1 * amused;
  P.open = Math.max(clamp(v('mouth')), 0.35 * shine);
  P.smile = lerp(v('smile'), 0.95, Math.max(shine, teach * 0.5)) * (1 - 0.4 * sleepy);
  P.asym = amused;
  P.yawnM = yw;
  return P;
}

// ---------------------------------------------------------------- the mouth: one piece
function drawMouth(g, x, y, k, P) {
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const w = 0.34 * R, inkS = (lw = 2.3) => { g.strokeStyle = rgba(C.ink, 0.88); g.lineWidth = lw; g.stroke(); };
  if (P.yawnM > 0.15) { // a tall yawn
    const a = P.yawnM, rx = w * (0.16 + 0.12 * a), ry = w * (0.2 + 0.42 * a);
    g.beginPath(); g.ellipse(0, ry * 0.4, rx, ry, 0, 0, TAU); g.fillStyle = C.mouth; g.fill();
    g.save(); g.clip(); g.fillStyle = C.tongue; g.beginPath(); g.ellipse(0, ry * 1.25, rx * 0.8, ry * 0.55, 0, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, ry * 0.4, rx, ry, 0, 0, TAU); inkS();
  } else {
    const open = clamp(P.open), sm = clamp(P.smile, -0.4, 1), as = P.asym, hw = w * (0.46 + 0.08 * open), lift = w * 0.16 * sm, curve = w * 0.3 * sm;
    const lL = -lift - as * w * 0.02, lR = -lift - as * w * 0.16;   // amused: one corner higher
    if (open > 0.04) {
      const top = lerp(curve * 0.8, w * 0.05, clamp(open * 2)), d = Math.max(top + w * 0.1, w * (0.14 + 0.62 * open));
      const sh = () => { g.beginPath(); g.moveTo(-hw, lL); g.quadraticCurveTo(0, top, hw, lR); g.quadraticCurveTo(hw * 0.9, d, 0, d); g.quadraticCurveTo(-hw * 0.9, d, -hw, lL); g.closePath(); };
      sh(); g.fillStyle = C.mouth; g.fill(); g.save(); g.clip(); g.fillStyle = C.tongue; g.beginPath(); g.ellipse(0, d * 1.02, hw * 0.6, (d - top) * 0.5, 0, 0, TAU); g.fill(); g.restore();
      sh(); inkS();
    } else {
      g.beginPath(); g.moveTo(-hw, lL); g.bezierCurveTo(-hw * 0.45, curve * 1.25, hw * (0.45 + 0.2 * as), curve * (1.25 - 0.5 * as), hw, lR); inkS(2.5);
    }
  }
  g.restore();
}

// ---------------------------------------------------------------- the rig
export function makeSun3(res = 1, seed = 7, opts = {}) {
  const FACE0 = opts.face ?? 1, rs = Math.max(1, res) * 1.25, field = discField(rs);
  const PS = [0, 1].map((k) => petalSprite(rs, k, false)), PL = [0, 1].map((k) => petalSprite(rs, k, true));

  function paint(g, P, Lg) {
    const t = P.t, F = P.F, Y = P.yaw, pt = P.pitch;
    g.save(); if (F < 0) g.scale(-1, 1);
    // the glow round her (a soft radial wash: the only translucent part)
    const gr = R * (1.9 + 0.7 * P.glow);
    pool(g, P.x, P.y, gr, gr, C.glow, 0.42 + 0.5 * P.glow);
    if (P.glow > 0.02) { pool(g, P.x, P.y, R * (1.55 + 0.5 * P.glow), R * (1.55 + 0.5 * P.glow), '#ffdf80', 0.75 * P.glow); pool(g, P.x, P.y, gr * 1.35, gr * 1.35, '#fff6d8', 0.35 * P.glow); }
    // the petals, behind the disc: they lag the face a little (springs) and turn slowly
    const lx = (Lg.x - P.x) * 0.7, ly = (Lg.y - P.y) * 0.7, lr = (Lg.roll - P.roll) * 0.7;
    g.save(); g.translate(P.x + lx, P.y + ly); g.rotate(P.roll + lr); g.scale(P.sc, P.sc);
    for (let k = 0; k < NP; k++) {
      const a = (k / NP) * TAU + 0.11 + P.spin, odd = k % 2, wob = Math.sin(t * 0.9 + k * 1.7) * 0.03;
      const L = P.petal * (odd ? 0.86 : 1) * (1 + 0.04 * Math.sin(t * 1.1 + k * 2.3)) * (1 + 0.06 * P.glow * Math.sin(t * 1.6 + k));
      g.save(); g.rotate(a + wob); g.translate(0, -R * 0.8); g.scale(1, L);
      drawSprite(g, PS[odd]);
      if (P.glow > 0.01) drawSprite(g, PL[odd], P.glow);   // a lit petal painted OVER the opaque one: brighter, never see-through
      g.restore();
    }
    g.restore();
    // the face: one sphere
    g.save(); g.translate(P.x, P.y); g.rotate(P.roll); g.scale(P.sc, P.sc);
    const disc = ellipse(0, 0, R, R, 96);
    g.save(); path(g, disc); g.clip();
    g.fillStyle = C.base; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
    g.save(); g.globalAlpha = 0.7; drawSprite(g, field); g.restore();
    const fc = proj(0, 0, R, Y, pt);
    pool(g, fc.x * 0.6, 0.08 * R, 0.8 * R, 0.62 * R, '#ffd88a', 0.3);
    pool(g, -0.32 * R, -0.42 * R, 0.6 * R, 0.42 * R, '#fff4d4', 0.85 + 0.1 * P.glow);
    shadeEdge(g, disc, { color: shade(C.ray, 0.2), alpha: 0.32, width: 34, dx: -6, dy: -10 });
    if (P.glow > 0.02) pool(g, 0, 0, R, R, '#fff0b8', 0.3 * P.glow);
    g.restore();
    penLine(g, disc, { closed: true, color: C.ink, w: 2.5, alpha: 0.72, seed: 21, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 5 + 1)) });
    // cheeks
    for (const s of [-1, 1]) { const q = proj(s * 0.56, 0.25, R, Y, pt), vis = clamp(q.d / R * 1.8 + 0.2);
      pool(g, q.x, q.y, 0.25 * R, 0.17 * R, C.cheek, Math.min(0.95, 0.95 * P.blush) * vis); }
    // eyes: equal buttons on the sphere
    for (const s of [-1, 1]) {
      const q = proj(s * 0.35 + P.gx * 0.05, -0.1 + P.gy * 0.04, R, Y, pt), er = 10;
      if (P.squeeze) { const w = er * 1.1; penLine(g, [[q.x - w, q.y + 1], [q.x, q.y - w * 0.35], [q.x + w, q.y + 1]], { color: '#2a1a12', w: 2.6, alpha: 0.9, weight: () => 1, wobble: 0.1 }); }
      else buttonEye(g, q.x + P.gx * 2.5, q.y + P.gy * 2, P.eye, { R: er, happy: P.happy, sly: P.sly });
    }
    // the kiss-curl on her brow (springs a little after the face)
    { const q0 = proj(0.03, -0.99, R, Y, pt), q1 = proj(0.05, -0.62, R, Y, pt), sw = (Lg.roll - P.roll) * 1.5 + 0.08 * Math.sin(t * 0.8) + (Lg.y - P.y) * 0.01;
      const c = [], cr = 0.13 * R;
      for (let k = 0; k <= 18; k++) { const u = k / 18, a = -0.3 + u * Math.PI * 1.6 + sw, rr = cr * (1 - u * 0.6); c.push([q1.x + Math.cos(a) * rr, q1.y + Math.sin(a) * rr]); }
      penLine(g, [[q0.x, q0.y + 1], [lerp(q0.x, q1.x, 0.5) + 0.05 * R + sw * 6, lerp(q0.y, q1.y, 0.45)], ...c], { color: C.ink, w: 2.7, alpha: 0.78, seed: 5, weight: (u) => 0.4 + 0.8 * Math.sin(Math.PI * u) }); }
    // the mouth
    { const q = proj(0, 0.31, R, Y, pt); drawMouth(g, q.x, q.y, 0.78 + 0.22 * clamp(q.d / R), P); }
    g.restore();
    g.restore();
  }
  const fill = (P, st) => { P.F = (st.face ?? FACE0) < 0 ? -1 : 1; return P; };
  const solveS = (st) => fill(solve(st), st);
  function at(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map(), cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const P = solveS({ ...cur, t }), f = filtered(poseFn, t, KP, since, cache), Lg = solve({ ...cur, ...f, t: t - LAGP });
    return { P, Lg };
  }
  const api = {
    R,
    draw(g, st = {}) { const P = solveS(st); paint(g, P, P); },
    drawAt(g, poseFn, t, o = {}) { const { P, Lg } = at(poseFn, t, o); paint(g, P, Lg); },
    drawClipped(g, st, clip, poseFn, t, o) { g.save(); g.beginPath(); clip(g); g.clip(); if (poseFn) api.drawAt(g, poseFn, t, o); else api.draw(g, st); g.restore(); },
  };
  return api;
}
