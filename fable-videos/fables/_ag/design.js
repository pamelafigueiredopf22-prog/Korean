// Ant + grasshopper, design round 1 (stills only; a design gate, not a rig yet).
// Same picture book as fox3 / hare3 / tortoise3: line and wash, small solid button eyes (both always the same size),
// rosy cheeks, a one-piece mouth, one soft ink line round each form. Storybook insects, never bug-like: no mandibles,
// no hairs or spikes, no compound-eye bulges; two arms + two legs; antennae with soft round tips; smooth rounded body
// segments joined by one continuous outline.
//
// FACING LEFT, feet on the ground at y = 0. The head is a sphere (an ellipsoid): every face feature is a point on it,
// projected with the head yaw `th` (0 = facing us, PI/2 = full profile left). VIEW.q = the 3/4 view, VIEW.s = the side.
//   const a = makeAnt(ANT.A, res);       a.shadow(g); a.draw(g, st, th); a.drawHead(g, st, th)  (head centred on 0, 0)
//   const h = makeHopper(HOP.A, res);    h.shadow(g); h.draw(g, st, th); h.drawHead(g, st, th)
//   st: happy, sleepy, surprise (0/1), carry (ant: a seed held overhead), pose (hopper: 'fiddle' | 'wave' | 'hold')
// Heights (to the top of the head): ant ~235, hopper ~405 (x tall) -> at the true ratio draw the ant at ~0.58 x.
import { pool, smooth, bbox, sprite, drawSprite, shadeEdge, rgba, mix, clamp, lerp, penLine, looseWash, blooms, soften, path, ellipse } from '../../engine/watercolor.js';
import { INK } from '../../engine/characters/kit.js';

const TAU = Math.PI * 2;
export const VIEW = { q: 0.5, s: 1.36 };
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

// ---------------------------------------------------------------- shared painting (as fables/_th/design2.js)
function field(res, col, seed, o = {}) {
  const R = o.R || 260, F = [[-R, -R], [R, -R], [R, R], [-R, R]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = col; path(g, F); g.fill();
    looseWash(g, F, mix(col, '#2a1a12', 0.07), { opacity: 0.45, seed, shift: 3, reserves: 0 });
    blooms(g, F, [col, mix(col, '#2a1a12', 0.1), mix(col, '#ffffff', 0.25)], { n: o.nb || 36, size: 0.05, seed: seed + 1, alpha: 0.26 });
    soften(g, res);
  }, { seed: seed + 3, grain: 0.13, margin: 0 });
}
function fillWith(g, shape, spr, dx = 0, dy = 0) { g.save(); path(g, shape); g.clip(); g.translate(dx, dy); drawSprite(g, spr); g.restore(); }
function form(g, shape, o = {}) {
  const b = bbox(shape);
  if (o.light) { g.save(); path(g, shape); g.clip(); pool(g, b.x0 + b.w * 0.32, b.y0 + b.h * 0.28, b.w * 0.42, b.h * 0.34, o.lightC || '#fff1d6', o.light); g.restore(); }
  shadeEdge(g, shape, { color: o.shadow, alpha: o.sa ?? 0.3, width: o.sw ?? 18, dx: o.sdx ?? -6, dy: o.sdy ?? -8 });
  shadeEdge(g, shape, { color: o.shadow, alpha: o.ea ?? 0.2, width: 5, dx: 0, dy: 0 });
}
const pen = (g, pts, o = {}) => penLine(g, pts, { color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.78, seed: o.seed ?? 7, closed: o.closed, wobble: o.wob ?? 0.4,
  weight: o.weight || ((t) => 0.45 + 0.65 * Math.max(0, Math.sin(t * TAU * (o.f ?? 3) + (o.ph ?? 1)))) });
function limb(pts, ws, seg = 5) {
  const c = smooth(pts, false, seg), n = c.length, Lf = [], Rt = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; Lf.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rt.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), left: Lf, right: Rt, line: c, n, open: (k) => Lf.slice(Math.floor(n * k)).concat(tip, Rt.slice(Math.floor(n * k)).reverse()) };
}
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// the series button eye (fox3 / hare3): a small solid dark-brown button, one soft highlight. Same R for both eyes, always.
function eye(g, x, y, R, st) {
  const open = clamp(st.open ?? 1), big = st.big || 0;
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  if (st.happy > 0.5) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = Math.max(2, R * 0.26); g.beginPath(); g.arc(0, R * 0.8, R * 1.2, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.restore(); return; }
  if (open < 0.14) { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(1.9, R * 0.24); g.beginPath(); g.arc(0, -R * 0.7, R * 1.2, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); g.restore(); return; }
  const Rb = R * (1 + 0.18 * big), ry = Rb * 1.08;
  const ig = g.createRadialGradient(-2, -3, 1, 0, 0, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
  g.fillStyle = ig; g.beginPath(); g.ellipse(0, 0, Rb, ry, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.beginPath(); g.arc(-Rb * 0.3, -ry * 0.36, Math.max(1.6, Rb * 0.3), 0, TAU); g.fill();
  g.restore();
}
// the one-piece mouth: a small smile; happy = an open smile; surprised = a little round 'o'. k squeezes it for the turn.
function mouth(g, x, y, w, st, k) {
  const hap = st.happy || 0, sur = st.surprise || 0, slp = st.sleepy || 0;
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const inkS = () => { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(1.6, w * 0.09); g.stroke(); };
  if (sur > 0.5) {
    const rx = w * 0.17, ry = w * 0.22; g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); g.fillStyle = '#6b2a24'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, ry * 1.3, rx, ry * 0.6, 0, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); inkS();
  } else if (hap > 0.5) {
    const hw = w * 0.5, d = w * 0.48, sh = () => { g.beginPath(); g.moveTo(-hw, -1); g.quadraticCurveTo(0, w * 0.1, hw, -1); g.quadraticCurveTo(hw * 0.8, d, 0, d); g.quadraticCurveTo(-hw * 0.8, d, -hw, -1); g.closePath(); };
    sh(); g.fillStyle = '#6b2a24'; g.fill(); g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, d, hw * 0.6, d * 0.5, 0, 0, TAU); g.fill(); g.restore();
    sh(); inkS();
  } else {
    const ws = w * (slp > 0.5 ? 0.3 : 0.42);
    g.beginPath(); g.moveTo(-ws, 0); g.quadraticCurveTo(0, ws * 0.75, ws, 0); inkS();
  }
  g.restore();
}

// ---------------------------------------------------------------- the head (shared): an ellipsoid with a soft muzzle
// S: Rx, Ry, eyeLat, eyeLon, eyeK, mLat, mDepth, mR, fLat, fR, antenna(g, P, near, st), scarf (headscarf colours)
function paintHead(g, S, F, FD, c, th, st) {
  const { Rx, Ry, o } = S, hap = st.happy || 0, sur = st.surprise || 0, slp = st.sleepy || 0;
  // the skull is a little wider at the brow than at the chin (taper); every feature is warped the same way
  const Wp = (x, y) => [c[0] + (x - c[0]) * (1 - (S.taper || 0) * (y - c[1]) / Ry), y];
  const P = (lon, lat, d = 1) => { const a = th + lon, ca = Math.cos(lat); return [...Wp(c[0] - Rx * d * Math.sin(a) * ca, c[1] - Ry * d * Math.sin(lat)), Math.cos(a) * ca]; };
  const Mc = P(0, S.mLat, S.mDepth), mrx = S.mR * Rx * (0.8 + 0.2 * Math.sin(th)), mry = S.mR * Ry * 0.78;
  const parts = ellipse(c[0], c[1], Rx, Ry, 48).map(([x, y]) => Wp(x, y)).concat(ellipse(Mc[0], Mc[1], mrx, mry, 24));
  if (S.dome) { const D = P(0, S.dome[0], S.dome[1]); parts.push(...ellipse(D[0], D[1], S.dome[2] * Rx, S.dome[3] * Ry, 24)); }
  const HEAD = smooth(hullPts(parts), true, 3);
  P.th = th; S.antenna(g, P, false, st);
  fillWith(g, HEAD, F, FD[0], FD[1]);
  g.save(); path(g, HEAD); g.clip();
  // the light, soft face: one painted patch round the eyes and muzzle
  if (S.mask) { // a soft-edged lighter face: a heart-shaped patch on the sphere (it wraps to the profile edge)
    const [ml, mc, mh, ma] = S.mask, pts = [];
    for (let i = 0; i < 48; i++) { const u = i / 48 * TAU, lon = ml * Math.cos(u); let lat = mc + mh * Math.sin(u); if (Math.sin(u) > 0) lat -= (S.dip ?? 0.14) * Math.exp(-((lon / 0.28) ** 2));
      const a = clamp(th + lon, -Math.PI / 2, Math.PI / 2), ca = Math.cos(lat); pts.push(Wp(c[0] - Rx * Math.sin(a) * ca, c[1] - Ry * Math.sin(lat))); }
    g.filter = 'blur(2.5px)'; g.fillStyle = rgba(o.face, ma); path(g, smooth(pts, true, 2)); g.fill();
    S.maskPts = pts;
    g.beginPath(); g.ellipse(Mc[0], Mc[1], mrx, mry, 0, 0, TAU); g.fill(); g.filter = 'none';
    pool(g, Mc[0] - mrx * 0.2, Mc[1] - mry * 0.3, mrx * 0.7, mry * 0.5, '#ffffff', 0.3);
  }
  if (S.pale) { // the pale muzzle: one soft shape from under the eyes down round the snout, following the face
    const lf = P(0, -0.2, 0.96), sh = smooth(hullPts(ellipse(Mc[0], Mc[1], mrx * 1.02, mry * 1.02, 24).concat(ellipse(lf[0], lf[1], 0.5 * Rx * (0.55 + 0.45 * Math.cos(th)), 0.3 * Ry, 20))), true, 3);
    g.filter = 'blur(2px)'; g.fillStyle = rgba(o.face, 0.93); path(g, sh); g.fill(); g.filter = 'none';
    pool(g, Mc[0] - mrx * 0.25, Mc[1] - mry * 0.35, mrx * 0.7, mry * 0.45, '#ffffff', 0.35);
    shadeEdge(g, sh, { color: o.shadow, alpha: 0.12, width: 8, dx: -2, dy: -3 }); S.paleSh = sh;
  }
  const lp = P(-0.25, 0.55); pool(g, lp[0], lp[1], 0.5 * Rx, 0.26 * Ry, o.light, 0.5);
  const sp = P(-0.45, 0.55); pool(g, sp[0], sp[1], 0.16 * Rx, 0.1 * Ry, '#ffffff', 0.35);         // a soft sheen
  for (const s of [-1, 1]) { const q = P(s * (S.eyeLon + 0.24), S.eyeLat - 0.34), v = q[2]; if (v > 0.12) pool(g, q[0], q[1], 0.2 * Rx * Math.max(0.4, v), 0.12 * Ry, o.blush, 0.5 * Math.min(1, v * 1.6) + 0.15 * hap); }
  g.restore();
  form(g, HEAD, { shadow: o.shadow, sa: 0.32, sw: Rx * 0.32, sdx: -Rx * 0.08, sdy: -Ry * 0.1 });
  if (S.scarf) headScarf(g, S, HEAD, P, c, th);
  if (S.maskLine && S.maskPts) { const n = S.maskPts.length, top = S.maskPts.slice(Math.floor(n * 0.08), Math.floor(n * 0.45)).filter((p, i, A) => true);
    g.save(); path(g, HEAD); g.clip(); pen(g, top, { w: 1.5, a: 0.32, weight: (t) => Math.sin(Math.PI * t) ** 0.8 }); g.restore(); }
  if (S.cheek) { // the cheek plate: one soft line from behind the near eye down to the jaw
    const a = P(-(S.eyeLon + 0.2), S.eyeLat - 0.1), b = P(-(S.eyeLon + 0.05), -0.45), e = [Mc[0] + mrx * (0.55 + 0.35 * Math.cos(th)), Mc[1] + mry * 0.55];
    if (a[2] > 0.05) { g.save(); path(g, HEAD); g.clip(); pen(g, [a.slice(0, 2), b.slice(0, 2), e], { w: 1.6, a: 0.4, weight: (t) => Math.sin(Math.PI * t) ** 0.7 }); g.restore(); } }
  pen(g, HEAD, { closed: true, w: 2.6, a: 0.82, f: 2, seed: 41 });
  const es = { open: 1 - slp, big: sur, happy: hap }, R = S.eyeK * Rx;
  for (const s of [-1, 1]) { const q = P(s * S.eyeLon, S.eyeLat); if (q[2] > 0.2) eye(g, q[0], q[1], R, es); }
  const mp = [Mc[0] - mrx * (S.mFront ?? 0.55) * Math.sin(th), Mc[1] + mry * (S.mDown ?? 0.2)];
  mouth(g, mp[0], mp[1], 0.36 * Rx, st, 0.5 + 0.5 * Math.cos(th * 0.9));
  S.antenna(g, P, true, st);
  return { HEAD, P };
}
// a polka-dot kerchief over the crown, knotted at the back of the head (the ant, option B)
function headScarf(g, S, HEAD, P, c, th) {
  const [c1, c2] = S.scarf, latB = (lon) => 0.12 + 0.3 * Math.cos(lon), bnd = [];
  for (let i = 0; i <= 30; i++) { const a = Math.PI / 2 - Math.PI * i / 30, lon = a - th; bnd.push(P(lon, latB(lon)).slice(0, 2)); }
  const sh = bnd.concat([[c[0] + 3 * S.Rx, c[1] - 3 * S.Ry], [c[0] - 3 * S.Rx, c[1] - 3 * S.Ry]]);
  const big = HEAD.map(([x, y]) => [c[0] + (x - c[0]) * 1.035, c[1] + (y - c[1]) * 1.035 - 1]);
  g.save(); path(g, big); g.clip(); path(g, sh); g.clip();
  g.fillStyle = c1; g.fillRect(c[0] - 3 * S.Rx, c[1] - 3 * S.Ry, 6 * S.Rx, 6 * S.Ry);
  pool(g, c[0] - S.Rx * 0.3, c[1] - S.Ry * 0.75, S.Rx * 0.6, S.Ry * 0.3, '#ffe8d6', 0.35);
  g.fillStyle = rgba(c2, 0.92);
  for (let la = 0.2; la < 1.5; la += 0.24) for (let lo = -3.2; lo < 3.2; lo += 0.36 / Math.cos(Math.min(1.3, la))) {
    const q = P(lo + (Math.round(la / 0.24) % 2) * 0.18, la); if (q[2] > 0.05) { g.beginPath(); g.ellipse(q[0], q[1], 3.6 * (0.4 + 0.6 * q[2]), 3.6 * (0.5 + 0.5 * Math.cos(la)), 0, 0, TAU); g.fill(); } }
  g.restore();
  shadeEdge(g, big, { color: '#5a1a12', alpha: 0.3, width: S.Rx * 0.3, dx: -6, dy: -8 });
  pen(g, bnd, { w: 2.2, a: 0.75, seed: 43, f: 1.5 });
  // the knot and two little tails at the back
  const kn = P(-Math.PI / 2 - th + 0.15, latB(-Math.PI / 2 - th) - 0.05), kp = [kn[0] + 4, kn[1]];
  for (const [dx, dy, w] of [[30, -14, 15], [26, 18, 14]]) {
    const t = limb([kp, [kp[0] + dx * 0.5, kp[1] + dy * 0.4], [kp[0] + dx, kp[1] + dy]], [8, w, 3]);
    g.save(); path(g, t.shape); g.fillStyle = c1; g.fill(); g.restore();
    shadeEdge(g, t.shape, { color: '#5a1a12', alpha: 0.35, width: 6, dx: -2, dy: -3 }); pen(g, t.shape, { closed: true, w: 1.8, a: 0.75 });
  }
  g.save(); g.beginPath(); g.ellipse(kp[0], kp[1], 9, 8, 0, 0, TAU); g.fillStyle = c1; g.fill(); g.restore();
  pen(g, ellipse(kp[0], kp[1], 9, 8, 16), { closed: true, w: 1.8, a: 0.8 });
}
// an antenna: a tapered stalk in the dark body colour with a soft round tip
function antenna(g, pts, w0, w1, tipR, col, tipC, near) {
  const L = limb(pts, [w0, w1], 6);
  g.save(); path(g, L.shape); g.fillStyle = col; g.fill(); g.restore();
  pen(g, L.shape, { closed: true, w: 1.5, a: near ? 0.7 : 0.55, f: 2 });
  const t = pts[pts.length - 1];
  g.save(); g.beginPath(); g.arc(t[0], t[1], tipR, 0, TAU); g.fillStyle = tipC; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(t[0] - tipR * 0.3, t[1] - tipR * 0.35, tipR * 0.35, 0, TAU); g.fill(); g.restore();
  pen(g, ellipse(t[0], t[1], tipR, tipR, 16), { closed: true, w: 1.6, a: near ? 0.75 : 0.6 });
}
// a fat golden seed (what the ant carries)
export function drawSeed(g, x, y, r, rot = -0.15) {
  const sh = smooth(ellipse(x, y, r, r * 0.66, 32, rot).map(([px, py]) => [px, py - (px < x ? 0 : 0) ]), true, 1);
  g.save(); path(g, sh); g.fillStyle = '#e2ac48'; g.fill(); g.clip();
  pool(g, x - r * 0.3, y - r * 0.25, r * 0.6, r * 0.3, '#fbe3a0', 0.8); pool(g, x + r * 0.3, y + r * 0.35, r * 0.7, r * 0.3, '#9a5e1c', 0.45); g.restore();
  shadeEdge(g, sh, { color: '#7a4a14', alpha: 0.35, width: r * 0.25, dx: -4, dy: -5 });
  pen(g, sh, { closed: true, w: 2.4, a: 0.8 });
  const cr = []; for (let i = 0; i <= 10; i++) { const t = -0.7 + 1.4 * i / 10; cr.push([x + Math.cos(rot) * r * 0.75 * t, y + Math.sin(rot) * r * 0.75 * t + r * 0.08 * (1 - t * t)]); }
  pen(g, cr, { w: 1.6, a: 0.45, weight: (t) => Math.sin(Math.PI * t) });
}

// =====================================================================================================  THE ANT
export const ANT = {
  A: { key: 'A', name: 'A  Little Russet: cinnamon red, nothing to wear',
    body: '#b4532f', light: '#e9a070', shadow: '#5a2312', face: '#f3c9a4', blush: '#ef7f72', dark: '#7a3018',
    Rx: 64, Ry: 60, mask: [0.95, -0.28, 0.56, 0.6], thor: [24, 34], gas: [46, 40], legK: 1, limbK: 1, waist: 5, stripes: 1 },
  B: { key: 'B', name: 'B  Cocoa Bean: chocolate, cream face, a dotty headscarf',
    body: '#64402c', light: '#a5765a', shadow: '#2b160e', face: '#f4e2c6', blush: '#f08a7e', dark: '#3e2418',
    Rx: 70, Ry: 64, mask: [1.0, -0.28, 0.6, 0.95], thor: [26, 33], gas: [52, 46], legK: 0.82, limbK: 1.15, waist: 6, stripes: 0, scarf: ['#c9503e', '#f6ecd8'] },
  C: { key: 'C', name: 'C  Honey Helper: amber gold, a leaf apron',
    body: '#c27a2a', light: '#f2c06c', shadow: '#6c3a10', face: '#f8e6c2', blush: '#ef8a72', dark: '#87501a',
    Rx: 66, Ry: 54, mask: [0.95, -0.3, 0.58, 0.8], thor: [22, 37], gas: [42, 37], legK: 1.15, limbK: 0.92, waist: 4.5, stripes: 1, apron: '#f4ead2', leaf: '#86a94f' },
};

export function makeAnt(o, res = 2, seed = 11) {
  const F = field(res, o.body, seed, { R: 260 }), FD = [0, -150];
  const legH = 70 * o.legK, tr = o.thor, gr = o.gas, T = [-2, -legH - tr[1] * 0.72], dir = 0.6;
  const ed = (rx, ry, a) => rx * ry / Math.hypot(ry * Math.cos(a), rx * Math.sin(a));
  const arc = (C, rx, ry, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([C[0] + rx * Math.cos(t), C[1] + ry * Math.sin(t)]); } return p; };
  function geo(th, kx = 0.62 + 0.38 * Math.sin(th)) {
    const dr = Math.atan2(Math.sin(dir), Math.cos(dir) * kx);
    const ax = [Math.cos(dr), Math.sin(dr)], nx = [-ax[1], ax[0]], grx = gr[0] * (0.86 + 0.14 * Math.sin(th));
    const t0 = ed(tr[0], tr[1], dr), g0 = ed(grx, gr[1], dr), gap = t0 + g0 + 11, G = [T[0] + ax[0] * gap, T[1] + ax[1] * gap];
    const mid = [T[0] + ax[0] * (t0 + 5.5), T[1] + ax[1] * (t0 + 5.5)], w = o.waist, d = 0.62;
    const BODY = smooth([...arc(T, tr[0], tr[1], dr + d, dr + TAU - d, 30), [mid[0] - nx[0] * w, mid[1] - nx[1] * w],
      ...arc(G, grx, gr[1], dr + Math.PI + d, dr + Math.PI + TAU - d, 40), [mid[0] + nx[0] * w, mid[1] + nx[1] * w]], true, 3);
    if (G[1] + gr[1] > -6 && kx < 1.6) return geo(th, kx + 0.05);   // keep the gaster off the ground
    return { ax, nx, G, BODY };
  }
  const H = [T[0] - 8, T[1] - tr[1] - o.Ry * 0.6];
  const S = { Rx: o.Rx, Ry: o.Ry, o, eyeLat: -0.02, eyeLon: 0.5, eyeK: 0.135, mLat: -0.4, mDepth: 0.8, mR: 0.34, mFront: 0.3, taper: 0.07, mask: o.mask, scarf: o.scarf,
    antenna: (g, P, near, st) => { // elbowed (the ant's tell), with soft round tips
      const sd = near ? -1 : 1, r = P(sd * 0.36, 0.7), L = o.Rx * 0.95, sur = st.surprise || 0;
      const bk = near ? 0 : Math.max(0, Math.sin(P.th) - 0.5) * 2;   // side view: the far antenna sits behind the near one
      const el = [r[0] + 4 - sd * 6 + 12 * bk, r[1] - L * (0.5 + 0.1 * sur) + 6 * bk], tp = [el[0] - L * (0.5 - 0.12 * sd) + 18 * bk, el[1] - L * (0.26 + 0.2 * sur) + 6 * sd + 4 * bk];
      antenna(g, [r.slice(0, 2), L2(r, el, 0.6), el, L2(el, tp, 0.5), tp], 5.4, 3.8, 6.5, o.dark, o.body, near); } };
  const limbF = (g, L, near, k = 0.3) => {
    fillWith(g, L.shape, F, FD[0], FD[1]);
    g.save(); path(g, L.shape); g.clip(); if (!near) { g.fillStyle = rgba(o.shadow, 0.3); g.fillRect(-400, -600, 800, 800); } g.restore();
    pen(g, L.open(k), { w: 2, a: near ? 0.78 : 0.6, f: 2 });
  };
  function leg(g, hip, foot, near) {
    const kn = [lerp(hip[0], foot[0], 0.5) - 7, lerp(hip[1], foot[1], 0.5)], k = o.limbK;
    const L = limb([hip, kn, foot], [13 * k, 11 * k, 10 * k]);
    limbF(g, L, near, 0.25);
    const boot = smooth(ellipse(foot[0] - 7, foot[1] - 2, 14 * k, 8 * k, 20), true, 1);
    fillWith(g, boot, F, FD[0], FD[1]); g.save(); path(g, boot); g.fillStyle = rgba(o.shadow, near ? 0.35 : 0.5); g.fill(); g.restore();
    pool(g, foot[0] - 11, foot[1] - 6, 5, 3, '#ffffff', 0.3);
    pen(g, boot, { closed: true, w: 1.9, a: near ? 0.78 : 0.6 });
  }
  function arm(g, sh, el, hand, near) {
    const k = o.limbK, L = limb([sh, el, hand], [12 * k, 10 * k, 9 * k]);
    limbF(g, L, near, 0.3);
    const hs = ellipse(hand[0], hand[1], 8.5 * k, 8 * k, 18);
    fillWith(g, hs, F, FD[0], FD[1]); if (!near) { g.save(); path(g, hs); g.fillStyle = rgba(o.shadow, 0.3); g.fill(); g.restore(); }
    pool(g, hand[0] - 3, hand[1] - 3, 4, 3, '#ffffff', 0.3);
    pen(g, hs, { closed: true, w: 1.8, a: near ? 0.78 : 0.6 });
  }
  function body(g, th) {
    const { ax, nx, G, BODY } = geo(th);
    fillWith(g, BODY, F, FD[0], FD[1]);
    g.save(); path(g, BODY); g.clip();
    pool(g, T[0] - 8, T[1] - 12, tr[0] * 0.8, tr[1] * 0.6, o.light, 0.55);
    pool(g, G[0] - gr[0] * 0.3, G[1] - gr[1] * 0.35, gr[0] * 0.6, gr[1] * 0.4, o.light, 0.55);
    pool(g, G[0] - gr[0] * 0.38, G[1] - gr[1] * 0.45, gr[0] * 0.2, gr[1] * 0.12, '#ffffff', 0.35);
    if (o.stripes) { g.filter = 'blur(1.2px)'; g.strokeStyle = rgba(o.shadow, 0.28); g.lineWidth = 4; g.lineCap = 'round';
      for (const kk of [0.12, 0.48]) { const cc = add(G, [ax[0] * kk * gr[0], ax[1] * kk * gr[0]]); g.beginPath();
        for (let i = 0; i <= 12; i++) { const s = -1.1 + 2.2 * i / 12, b = -0.3 * gr[0] * (1 - (s / 1.1) ** 2) * 0.6; const p = [cc[0] + nx[0] * s * gr[1] + ax[0] * b, cc[1] + nx[1] * s * gr[1] + ax[1] * b]; i ? g.lineTo(...p) : g.moveTo(...p); }
        g.stroke(); } g.filter = 'none'; }
    g.restore();
    form(g, BODY, { shadow: o.shadow, sa: 0.32, sw: 16 });
    pen(g, BODY, { closed: true, w: 2.5, a: 0.8, seed: 13 });
  }
  function apron(g, th) {
    const cx = T[0] - tr[0] * Math.sin(th) * 0.5, top = T[1] - tr[1] * 0.5, bot = T[1] + tr[1] + 18, f = 0.55 + 0.45 * Math.cos(th);
    const wt = tr[0] * 0.6 * f, wb = tr[0] * 1.05 * f, my = lerp(top, bot, 0.55);
    const A = smooth([[cx - wt, top], [cx + wt, top], [cx + wb, my], [cx + wb * 0.55, bot - 5], [cx, bot + 2], [cx - wb * 0.55, bot - 5], [cx - wb, my]], true, 5);
    g.save(); path(g, A); g.fillStyle = o.apron; g.fill(); g.clip();
    pool(g, cx - wb * 0.3, top + 12, wb * 0.8, 16, '#ffffff', 0.5); g.restore();
    shadeEdge(g, A, { color: '#8a6a40', alpha: 0.35, width: 9, dx: -3, dy: -4 });
    pen(g, A, { closed: true, w: 2, a: 0.78 });
    const lf = smooth([[cx - wb * 0.45, my + 4], [cx, my - 6], [cx + wb * 0.45, my + 2], [cx, my + 12]], true, 5);   // a little leaf pocket
    g.save(); path(g, lf); g.fillStyle = o.leaf; g.fill(); g.restore(); pen(g, lf, { closed: true, w: 1.4, a: 0.7 });
    pen(g, [[cx - wb * 0.4, my + 4], [cx + wb * 0.4, my + 2]], { w: 1, a: 0.45 });
    pen(g, [[cx - wt + 2, top], [cx - 2, top - 14], [cx + wt - 2, top]], { w: 1.4, a: 0.6 });               // neck strap
  }
  function draw(g, st = {}, th = VIEW.q) {
    const c = Math.cos(th), s = Math.sin(th), hipY = T[1] + tr[1] * 0.72;
    const hipN = [T[0] + 8 * c, hipY], hipF = [T[0] - 8 * c, hipY];
    const fN = [T[0] - 6 + 10 * c + 10 * s, -4], fF = [T[0] - 14 - 10 * c - 12 * s, -4];
    const shN = [T[0] + 12 * c, T[1] - tr[1] * 0.45], shF = [T[0] - tr[0] * 0.75 * c - 4 * s, T[1] - tr[1] * 0.5];
    let aN, aF;
    if (st.carry) { const Rx = o.Rx, top = H[1] - o.Ry;
      aN = [shN, [shN[0] + 34, shN[1] - 40], [H[0] + Rx * 0.95, top - 4]]; aF = [shF, [shF[0] - 34, shF[1] - 40], [H[0] - Rx * 0.85, top - 10]]; }
    else { aN = [shN, [shN[0] + 30, shN[1] + 12], [shN[0] + 58, shN[1] - 12]]; aF = [shF, [shF[0] - 14, shF[1] + 26], [shF[0] - 36, shF[1] + 12]]; }
    leg(g, hipF, fF, false); arm(g, ...aF, false);
    leg(g, hipN, fN, true); body(g, th);
    if (o.apron) apron(g, th);
    if (!st.carry) arm(g, ...aN, true);
    paintHead(g, S, F, FD, H, th, st);
    if (st.carry) { drawSeed(g, H[0] + 6, H[1] - o.Ry - 52, 96); arm(g, ...aN, true); }
  }
  return { draw, drawHead: (g, st = {}, th = VIEW.q) => paintHead(g, S, F, FD, [0, 0], th, st), shadow: (g) => { pool(g, 28, 2, 90, 12, '#5a4630', 0.4); pool(g, 20, 0, 60, 6, '#4a3622', 0.3); },
    H, height: -(H[1] - o.Ry), headR: o.Rx };
}

// =====================================================================================================  THE GRASSHOPPER
// A picture-book grasshopper gentleman: a long gentle face (a forehead dome with the antennae and the wide-set eyes,
// the profile sloping down-forward to a rounded pale muzzle, a cheek-plate line), a little saddle "jacket" over the
// shoulders (the pronotum), folded wings lying back from under it like coat tails, a short soft abdomen, and ONE big
// drumstick thigh lying back along the body with the knee up behind the back and the shin folded down to a big foot.
export const HOP = {
  A: { key: 'A', name: 'A  Spring Fiddler: fresh green, a tiny fiddle', pose: 'fiddle',
    body: '#6dab3c', light: '#bfe07e', shadow: '#2f5a1e', belly: '#e2e68e', wing: '#4f8a35', wingL: '#8cc060', face: '#dcebA0', blush: '#ef8f7c', dark: '#3f7426',
    jacket: '#4a8a30', trim: '#a8d46a', Rx: 50, Ry: 54, tall: 1, chub: 1, fem: 40, eyeLat: 0.16 },
  B: { key: 'B', name: 'B  Lanky Minstrel: apple green, a striped winter scarf', pose: 'wave',
    body: '#8cbd55', light: '#d4e8a0', shadow: '#3e6328', belly: '#f0eaa8', wing: '#6a9a44', wingL: '#a8cc78', face: '#eaf0bc', blush: '#f0907e', dark: '#4f7a32',
    jacket: '#78ac4a', trim: '#d8e8a8', Rx: 46, Ry: 58, tall: 1.14, chub: 0.88, fem: 35, eyeLat: 0.18, long: 1.15, scarf: ['#d0604a', '#f3e7cc'] },
  C: { key: 'C', name: 'C  Little Sprout: round and bright, a red bow tie', pose: 'hold',
    body: '#86b934', light: '#cfe67e', shadow: '#3c6318', belly: '#f2dc6c', wing: '#5f9a2e', wingL: '#a6d062', stripe: '#41761e', face: '#eef0a8', blush: '#f08c76', dark: '#4a7c22',
    jacket: '#5c9a2c', trim: '#f2dc6c', Rx: 56, Ry: 50, tall: 0.9, chub: 1.14, fem: 44, eyeLat: 0.14, long: 0.85, bow: '#c9503e' },
};

// a tiny fiddle; local: the neck points to -x, the body centred on 0
export function drawFiddle(g, x, y, ang, s = 1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  const B = smooth([[30, 0], [28, -14], [18, -18], [8, -13], [0, -9], [-6, -12], [-16, -14], [-24, -8], [-26, 0], [-24, 8], [-16, 14], [-6, 12], [0, 9], [8, 13], [18, 18], [28, 14]], true, 4);
  g.save(); path(g, B); g.fillStyle = '#b0642a'; g.fill(); g.clip(); pool(g, 4, -8, 26, 10, '#f0b070', 0.7); pool(g, 10, 12, 26, 8, '#6a3010', 0.45); g.restore();
  pen(g, B, { closed: true, w: 1.8, a: 0.8 });
  g.fillStyle = rgba(INK, 0.6); for (const sy of [-1, 1]) { g.save(); g.translate(2, sy * 6); g.rotate(0.1 * sy); g.beginPath(); g.ellipse(0, 0, 5, 1.1, 0, 0, TAU); g.fill(); g.restore(); }
  const nk = [[-22, -2.6], [-62, -2.2], [-62, 2.2], [-22, 2.6], [18, 3], [18, -3]];
  g.save(); path(g, nk); g.fillStyle = '#3a2418'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.arc(-67, 0, 5.2, 0, TAU); g.fillStyle = '#8a4c20'; g.fill(); g.restore(); pen(g, ellipse(-67, 0, 5.2, 5.2, 12), { closed: true, w: 1.3, a: 0.75 });
  g.strokeStyle = 'rgba(250,240,220,0.8)'; g.lineWidth = 0.7; for (const sy of [-1.2, 1.2]) { g.beginPath(); g.moveTo(20, sy); g.lineTo(-62, sy * 0.8); g.stroke(); }
  g.fillStyle = '#e8d0a0'; g.fillRect(9, -6, 2.4, 12);
  g.restore();
}
function drawBow(g, a, b) {
  pen(g, [a, b], { w: 2.4, a: 0.85, weight: () => 1 });
  g.save(); g.strokeStyle = 'rgba(250,240,220,0.85)'; g.lineWidth = 1; g.beginPath(); const n = [b[1] - a[1], a[0] - b[0]], d = Math.hypot(...n);
  g.moveTo(a[0] + n[0] / d * 3, a[1] + n[1] / d * 3); g.lineTo(b[0] + n[0] / d * 3, b[1] + n[1] / d * 3); g.stroke(); g.restore();
}

export function makeHopper(o, res = 2, seed = 21) {
  const k = o.tall, ch = o.chub, lg = o.long || 1, F = field(res, o.body, seed, { R: 340 }), FD = [10, -230];
  const WF = field(res, o.wing, seed + 5, { R: 340 }), JF = field(res, o.jacket, seed + 9, { R: 340 });
  const J = [0, -250 * k];
  const S = { Rx: o.Rx, Ry: o.Ry, o, eyeLat: o.eyeLat, eyeLon: 0.64, eyeK: 0.17, mLat: -0.56, mDepth: 1.08 + 0.15 * lg, mR: 0.46, mFront: 0.4, mDown: 0.3,
    dome: [0.5, 0.6, 0.6, 0.42], pale: 1, cheek: 1,
    antenna: (g, P, near, st) => { // two antennae from two roots on the brow, curving gently back, soft round tips
      const sd = near ? -1 : 1, r = P(sd * 0.26, 0.66, 1.02), sur = st.surprise || 0, L = o.Ry * 1.45;
      const pts = near ? [r.slice(0, 2), add(r, [-4, -0.32 * L]), add(r, [0.3 * L, -0.66 * L - 0.1 * L * sur]), add(r, [0.86 * L, -0.74 * L - 0.1 * L * sur])]
        : [r.slice(0, 2), add(r, [-8, -0.42 * L]), add(r, [0.16 * L, -0.88 * L - 0.1 * L * sur]), add(r, [0.66 * L, -1.02 * L - 0.1 * L * sur])];
      antenna(g, pts, 5, 3.2, 6, o.dark, o.body, near); } };
  const dark = (g, sh, a = 0.32) => { g.save(); path(g, sh); g.fillStyle = rgba(o.shadow, a); g.fill(); g.restore(); };
  function arm(g, sh, el, hand, near) {
    const L = limb([sh, el, hand], [13, 11, 10]);
    fillWith(g, L.shape, F, FD[0], FD[1]); if (!near) dark(g, L.shape);
    pen(g, L.open(0.28), { w: 2, a: near ? 0.78 : 0.6, f: 2 });
    const hs = ellipse(hand[0], hand[1], 10, 9.5, 18);
    fillWith(g, hs, F, FD[0], FD[1]); if (!near) dark(g, hs, 0.3);
    pool(g, hand[0] - 3, hand[1] - 3, 4, 3, '#ffffff', 0.3); pen(g, hs, { closed: true, w: 1.8, a: near ? 0.78 : 0.6 });
  }
  function shin(g, knee, ank, near) { // the shin folded down from the knee, and a big friendly foot
    const L = limb([knee, add(L2(knee, ank, 0.5), [4, 0]), ank], [15, 12, 11]);
    fillWith(g, L.shape, F, FD[0], FD[1]); if (!near) dark(g, L.shape);
    pen(g, L.shape, { closed: true, w: 1.9, a: near ? 0.75 : 0.55, f: 2 });
    const ft = smooth([[ank[0] + 8, ank[1] - 2], [ank[0] - 4, ank[1] - 9], [ank[0] - 26, ank[1] - 6], [ank[0] - 36, ank[1] + 4], [ank[0] - 30, ank[1] + 13], [ank[0] - 2, ank[1] + 14], [ank[0] + 10, ank[1] + 8]], true, 4);
    fillWith(g, ft, F, FD[0], FD[1]); dark(g, ft, near ? 0.3 : 0.45);
    pool(g, ank[0] - 24, ank[1] + 1, 8, 4, '#ffffff', 0.35); pen(g, ft, { closed: true, w: 2, a: near ? 0.8 : 0.6 });
  }
  function thigh(g, hip, knee, near) { // ONE plump drumstick, lying back along the body
    const md = add(L2(hip, knee, 0.4), [5, 2]), fem = limb([hip, md, knee], [o.fem * 0.92, o.fem, 18]);
    fillWith(g, fem.shape, F, FD[0], FD[1]);
    g.save(); path(g, fem.shape); g.clip();
    if (!near) { g.fillStyle = rgba(o.shadow, 0.32); g.fillRect(-400, -800, 800, 1000); }
    else { pool(g, md[0] - 8, md[1] - 4, o.fem * 0.45, o.fem * 1.1, o.light, 0.55);
      g.strokeStyle = rgba(o.light, 0.7); g.lineWidth = 3; g.lineCap = 'round'; g.filter = 'blur(0.8px)';
      const n = fem.line.length; for (const tt of [0.35, 0.52, 0.69]) { const i = Math.floor(tt * (n - 1)), p = fem.line[i], q = fem.line[Math.min(n - 1, i + 2)], dx = q[0] - p[0], dy = q[1] - p[1], dd = Math.hypot(dx, dy) || 1, ww = o.fem * 0.3;
        g.beginPath(); g.moveTo(p[0] - dy / dd * ww + dx / dd * 7, p[1] + dx / dd * ww + dy / dd * 7); g.lineTo(p[0], p[1]); g.lineTo(p[0] + dy / dd * ww + dx / dd * 7, p[1] - dx / dd * ww + dy / dd * 7); g.stroke(); }
      g.filter = 'none'; }
    g.restore();
    shadeEdge(g, fem.shape, { color: o.shadow, alpha: near ? 0.3 : 0.2, width: 12, dx: -4, dy: -5 });
    pen(g, fem.open(0.1), { w: 2.3, a: near ? 0.8 : 0.6, f: 2 });
  }
  function draw(g, st = {}, th = VIEW.q) {
    const c = Math.cos(th), s = Math.sin(th), q = clamp((1.36 - th) / 0.86), pose = st.pose || o.pose;   // q: 1 at 3/4, 0 in profile
    // the abdomen (short and soft) and the wing coat-tails, both coming from under the jacket
    const AB = limb([[4, J[1] + 26], [14 - 8 * q, J[1] + 92 * k], [34 - 16 * q, J[1] + 158 * k]], [64 * ch * (1 + 0.12 * q), 56 * ch * (1 + 0.15 * q), 22]);
    const WG = limb([[22 - 6 * q, J[1] + 4], [46 - 12 * q, J[1] + 96 * k], [72 - 20 * q, J[1] + 196 * k]], [24, 34 * ch * (1 - 0.3 * q), 10]);
    const jw = 1 + 0.16 * q, JK = smooth([[-26, -40], [0, -46], [28, -40], [42, -14], [42, 18], [30, 38], [0, 42], [-26, 38], [-38, 24], [-42, -8]]
      .map(([x, y]) => [J[0] + x * ch * jw - 4 * q, J[1] + y * (0.9 + 0.1 * k)]), true, 5);
    const H = [J[0] - 12 - 6 * q, J[1] - 46 - 0.95 * o.Ry];
    // legs: the knee up behind the back, the shin folded down to the foot; the far leg turns out in 3/4
    const hipN = [60 - 10 * q, J[1] + 112 * k], kneeN = [120 - 10 * q, J[1] - 26 * k], ankN = [52 - 14 * q, -16];
    const hipF = [40 - 12 * q, J[1] + 108 * k], kneeF = [88 - 34 * q, J[1] - 34 * k], ankF = [28 - 50 * q, -16];
    const shN = [J[0] + 18 * c - 10, J[1] - 18], shF = [J[0] - 36 * c * ch - 6 * s, J[1] - 20];
    let aN, aF, fid = null, bow = null;
    const chin = [H[0] - 0.55 * o.Rx * s, H[1] + 0.95 * o.Ry];
    if (pose === 'fiddle') { const FC = [chin[0] - 6, chin[1] + 18]; fid = [FC[0], FC[1], -0.12, 1.05]; const hn = [FC[0] + 42, FC[1] + 28], hf = [FC[0] - 60, FC[1] + 6];
      aF = [shF, [shF[0] - 20, shF[1] + 34], hf]; aN = [shN, [shN[0] + 30, shN[1] + 34], hn]; bow = [[hn[0] + 14, hn[1] + 8], [hn[0] - 104, hn[1] - 56]]; }
    else if (pose === 'wave') { aN = [shN, [shN[0] + 40, shN[1] - 22], [shN[0] + 60, shN[1] - 68]]; aF = [shF, [shF[0] - 24, shF[1] + 40], [shF[0] - 4, shF[1] + 70]]; }
    else { const hn = [shN[0] + 10, shN[1] + 98]; aN = [shN, [shN[0] + 20, shN[1] + 50], hn]; fid = [hn[0] + 4, hn[1] + 44, Math.PI / 2 + 0.12, 0.95, true];
      aF = [shF, [shF[0] - 26, shF[1] + 22], [shF[0] - 58, shF[1] + 4]]; }
    // far side first
    shin(g, kneeF, ankF, false); thigh(g, hipF, kneeF, false); arm(g, ...aF, false);
    shin(g, kneeN, ankN, true);
    // the abdomen with its pale belly
    fillWith(g, AB.shape, F, FD[0], FD[1]);
    g.save(); path(g, AB.shape); g.clip();
    const n = AB.line.length;
    for (let i = 0; i < n; i += 2) { const t = i / (n - 1), p = L2(AB.line[i], AB.left[i], 0.45 - 0.2 * q), r = (16 + 20 * q) * ch * (1 - 0.5 * t); pool(g, p[0], p[1], r + 8, 18, o.belly, 0.9); }
    g.strokeStyle = rgba(o.shadow, 0.2); g.lineWidth = 2.2; g.lineCap = 'round';
    for (const t of [0.4, 0.6, 0.8]) { const i = Math.floor(t * (n - 1)), a = AB.left[i], b = L2(AB.line[i], AB.left[i], 0.1 - 0.4 * q), m = add(L2(a, b, 0.5), [3, 5]);
      g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); }
    g.restore();
    form(g, AB.shape, { shadow: o.shadow, sa: 0.3, sw: 16 });
    pen(g, AB.open(0), { w: 2.4, a: 0.8, seed: 23 });
    thigh(g, hipN, kneeN, true);
    // the wing coat-tails
    fillWith(g, WG.shape, WF, FD[0], FD[1]);
    g.save(); path(g, WG.shape); g.clip(); pool(g, WG.line[2][0] - 6, WG.line[2][1] + 30, 16, 60, o.wingL, 0.5);
    if (o.stripe) { g.strokeStyle = rgba(o.stripe, 0.7); g.lineWidth = 6; g.filter = 'blur(1px)'; g.beginPath(); WG.line.map((p, i) => L2(p, WG.right[i], 0.45)).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.filter = 'none'; }
    g.restore();
    shadeEdge(g, WG.shape, { color: o.shadow, alpha: 0.35, width: 10, dx: -4, dy: -6 });
    pen(g, WG.shape, { closed: true, w: 2.2, a: 0.78, seed: 27 });
    pen(g, WG.line.slice(4, -3).map((p, i) => L2(p, WG.left[i + 4], 0.3)), { w: 1.1, a: 0.32, weight: (t) => Math.sin(Math.PI * t) });
    // the jacket (pronotum): a little saddle over the shoulders, with a soft trim along its lower edge
    fillWith(g, JK, JF, FD[0], FD[1]);
    g.save(); path(g, JK); g.clip();
    pool(g, J[0] - 12, J[1] - 26, 34, 18, o.light, 0.45);
    g.filter = 'blur(1.5px)'; g.strokeStyle = rgba(o.trim, 0.85); g.lineWidth = 7; g.beginPath(); path(g, JK.filter(([, y]) => y > J[1] + 14), false); g.stroke(); g.filter = 'none';
    if (q > 0.2) pool(g, J[0] - 30 * ch, J[1] + 10, 10, 34, o.light, 0.35 * q);      // the jacket front, turned to us
    g.restore();
    form(g, JK, { shadow: o.shadow, sa: 0.35, sw: 14 });
    pen(g, JK, { closed: true, w: 2.5, a: 0.82, seed: 29 });
    if (o.scarf) neckScarf(g, H);
    if (fid && fid[4]) drawFiddle(g, fid[0], fid[1], fid[2], fid[3]);
    if (pose !== 'fiddle') arm(g, ...aN, true);
    paintHead(g, S, F, FD, H, th, st);
    if (o.bow) bowTie(g, H, th);
    if (pose === 'fiddle') { drawFiddle(g, fid[0], fid[1], fid[2], fid[3]); const hf = aF[2], hs = ellipse(hf[0], hf[1], 10, 9.5, 18); fillWith(g, hs, F, FD[0], FD[1]); pen(g, hs, { closed: true, w: 1.8, a: 0.75 });
      drawBow(g, bow[0], bow[1]); arm(g, ...aN, true); }
  }
  function neckScarf(g, H) {
    const [c1, c2] = o.scarf, N = [J[0] - 4, J[1] - 44];
    const tail = limb([[N[0] + 24, N[1] + 6], [N[0] + 40, N[1] + 46], [N[0] + 48, N[1] + 92]], [22, 21, 20]);
    const stripes = (sh, horiz) => { g.save(); path(g, sh); g.fillStyle = c1; g.fill(); g.clip(); g.fillStyle = rgba(c2, 0.95);
      for (let i = -12; i < 12; i++) { g.beginPath(); if (horiz) g.rect(N[0] - 40, N[1] + i * 14, 140, 6); else g.rect(N[0] + i * 13, N[1] - 40, 6, 90); g.fill(); }
      g.restore(); shadeEdge(g, sh, { color: '#5a1a12', alpha: 0.35, width: 9, dx: -3, dy: -4 }); pen(g, sh, { closed: true, w: 2, a: 0.78 }); };
    stripes(tail.shape, true);
    for (let i = 0; i < 5; i++) { const x = N[0] + 38 + i * 5, y = N[1] + 100; pen(g, [[x, y], [x + 1, y + 9]], { w: 1.6, a: 0.6 }); }
    stripes(smooth(ellipse(N[0], N[1], 44, 17, 24, -0.08), true, 1), false);
  }
  function bowTie(g, H, th) {
    const N = [J[0] - 20 - 12 * Math.cos(th), J[1] - 40], f = 0.6 + 0.4 * Math.cos(th);
    for (const s of [-1, 1]) { const w = smooth([[N[0], N[1]], [N[0] + s * 20 * f, N[1] - 11], [N[0] + s * 24 * f, N[1]], [N[0] + s * 20 * f, N[1] + 11]], true, 4);
      g.save(); path(g, w); g.fillStyle = o.bow; g.fill(); g.clip(); pool(g, N[0] + s * 10, N[1] - 4, 10, 5, '#ffd0c0', 0.5); g.restore(); pen(g, w, { closed: true, w: 1.8, a: 0.8 }); }
    g.save(); g.beginPath(); g.ellipse(N[0], N[1], 6 * f + 1, 6, 0, 0, TAU); g.fillStyle = mix(o.bow, '#2a1a12', 0.2); g.fill(); g.restore(); pen(g, ellipse(N[0], N[1], 6 * f + 1, 6, 12), { closed: true, w: 1.6, a: 0.8 });
  }
  const H0 = [J[0] - 12, J[1] - 46 - 0.95 * o.Ry];
  return { draw, drawHead: (g, st = {}, th = VIEW.q) => paintHead(g, S, F, FD, [0, 0], th, st), shadow: (g) => { pool(g, 30, 2, 110, 13, '#5a4630', 0.4); pool(g, 30, 0, 70, 6, '#4a3622', 0.3); },
    H: H0, height: -(H0[1] - o.Ry * 1.15), headR: o.Rx };
}
