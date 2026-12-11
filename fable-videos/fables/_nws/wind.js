// The North Wind: design options (stills only). Boastful, comic, never menacing; puffy cheeks and a cloudy beard.
// Drawn facing LEFT (he blows to the left), head centred on 0, 0, R = 100 units (the old draft's face was R ~145).
// The head is ONE form: a single cloud outline whose cheeks swell out of the silhouette when he puffs (no stuck-on
// cheek discs), with every face feature placed on it. Hair and beard are cloud curls / wisps painted over its edges.
//   drawWind(g, O, st, res)   st.pose: 'puff' | 'laugh' | 'flop' | 'sheepish' | 'hum' | 'smile'
import { smooth, ellipse, fluffy, rgba, shade, tint, mix, penLine, ribbon, path, pool } from '../../engine/watercolor.js';
import { buttonEye } from '../../engine/characters/kit.js';
import { smileMouth } from '../../engine/characters/rig3.js';
import { baked, form, ink, curlPuff } from './paint.js';

export const WIND = {
  A: { name: 'A  "Puffball"', note: 'a round cloud face with a big curly cloud beard and curly cloud hair, a short cloud tail behind: the old draft, made rounder and softer',
    kind: 'curly', rx: 1.0, ry: 0.95, col: '#e2e8f2', sh: '#8e9ab8', ink: '#4a4a62', cheek: '#eda7b2' },
  B: { name: 'B  "Old Billow"', note: 'a tall, billowy old-man cloud: an egg-shaped face, bushy cloud brows, long wispy hair and beard streaming back in the wind',
    kind: 'wispy', rx: 0.84, ry: 1.06, col: '#e9ebf0', sh: '#9a94b4', ink: '#4c4660', cheek: '#e9a6ae' },
  C: { name: 'C  "Cherub Gust"', note: 'a chubby cherub cloud: a baby-round face with one curl on top, a little cloud body and stubby cloud arms that can gesture',
    kind: 'cherub', rx: 1.0, ry: 0.97, col: '#dde8f6', sh: '#8aa0c4', ink: '#44506a', cheek: '#f0a0ae' },
};
const R = 100, TAU = Math.PI * 2;
const gauss = (d, s = 0.3) => { d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; return Math.exp(-(d * d) / (2 * s * s)); };

function headShape(O, puff) {
  const pts = [], N = 90;
  for (let i = 0; i < N; i++) {
    const th = (i / N) * TAU;
    const bump = puff * 0.2 * (gauss(th - (Math.PI - 0.32)) + gauss(th - 0.32));
    const wob = O.kind === 'cherub' ? 0 : 0.022 * Math.sin(th * 9 + 1);
    const r = 1 + bump + wob;
    pts.push([Math.cos(th) * O.rx * R * r, Math.sin(th) * O.ry * R * r]);
  }
  return pts;
}
// a wisp: a tapered ribbon along a wavy line that ends in a little curl
function wisp(base, ang, len, w0, wave, curl, seed = 0) {
  const C = [], n = 14, dx = Math.cos(ang), dy = Math.sin(ang);
  for (let k = 0; k <= n; k++) { const u = k / n, s = Math.sin(u * Math.PI * 1.4 + wave) * len * 0.07; C.push([base[0] + dx * len * u - dy * s, base[1] + dy * len * u + dx * s]); }
  if (curl) { const [tx, ty] = C[n], a0 = ang + curl * Math.PI / 2, cr = len * 0.09; const cx = tx + Math.cos(a0) * cr, cy = ty + Math.sin(a0) * cr;
    for (let k = 1; k <= 8; k++) { const u = k / 8, a = a0 + Math.PI - curl * u * Math.PI * 1.3; C.push([cx + Math.cos(a) * cr * (1 - u * 0.5), cy + Math.sin(a) * cr * (1 - u * 0.5)]); } }
  return ribbon(C, w0, 3);
}
function ovalMouth(g, x, y, w, h, O) {
  g.save(); g.fillStyle = '#5c2a36'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill();
  g.clip(); g.fillStyle = '#d98a94'; g.beginPath(); g.ellipse(x, y + h * 0.85, w * 0.75, h * 0.55, 0, 0, TAU); g.fill(); g.restore();
  g.save(); g.strokeStyle = rgba(O.ink, 0.85); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.stroke(); g.restore();
}
function note(g, x, y, s, col) { // a little music note
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 2.4;
  g.beginPath(); g.ellipse(0, 0, 7, 5, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(6, -2); g.lineTo(6, -26); g.quadraticCurveTo(12, -20, 16, -14); g.stroke(); g.restore();
}
function breath(g, O, mx, my) {
  // the breath stream: soft ribbons of air from his lips, curling at the ends, with a leaf or two caught in it
  const defs = [[-0.06, 2.5, 34, 0.0, 1], [0.16, 2.1, 26, 1.4, -1], [-0.26, 1.8, 22, 2.2, 1], [0.32, 1.4, 18, 0.6, -1]];
  for (const [da, L, w, wave, cu] of defs) {
    const sh = wisp([mx + 4, my + da * 40], Math.PI + da, L * R, w, wave, cu);
    g.save(); g.globalAlpha = 0.8; g.fillStyle = '#f4f8fc'; path(g, sh); g.fill(); g.restore();
    const C = sh.slice(0, Math.floor(sh.length / 2));
    penLine(g, C, { color: shade(O.sh, 0.15), w: 2, alpha: 0.6, seed: w, weight: (t) => 0.3 + Math.sin(t * Math.PI) });
  }
  for (const [x, y, a, c] of [[-1.9, -0.25, 0.6, '#8fae5a'], [-2.3, 0.15, -0.8, '#d9a441']]) {
    g.save(); g.translate(mx + x * R, my + y * R); g.rotate(a);
    const lf = smooth([[-17, 0], [0, -9], [17, 0], [0, 9]]); form(g, lf, c, { sh: 0.2, shw: 6, w: 1.4, seed: 7 }); g.restore();
  }
}

function drawRaw(g, O, st) {
  const pose = st.pose || 'smile', puff = pose === 'puff' ? 1 : 0, K = O.kind;
  const fx = -0.16 * R, ey = -0.08 * R;
  const cloud = (sh, sd, o = {}) => form(g, sh, O.col, { base: '#f6f7fa', sh: 0.32, shw: 30, dx: 10, dy: 12, shCol: O.sh, inkCol: O.ink, inkA: 0.75, seed: sd, ...o });
  const puffAt = (x, y, r, sd, o = {}) => curlPuff(g, x, y, r, O.col, O.ink, { shCol: O.sh, seed: sd, ...o });
  // a chain of shrinking puffs along a gentle wave, painted tip first so each overlaps the next
  // a billow: a chain of shrinking puffs along a gentle wave, painted as ONE form (the union of the puffs: ink every
  // puff, cover the inner lines with the fill, so only the outer scalloped silhouette stays), with a curl at the tip
  const billow = (bx, by, a, n, r0, sd) => {
    const P = []; let x = bx * R, y = by * R;
    for (let i = 0; i < n; i++) { const r = r0 * R * (1 - 0.7 * i / (n - 1)), w = Math.sin(i * 0.9 + sd) * 0.45; P.push([x, y, r]); x += Math.cos(a + w) * r * 0.75; y += Math.sin(a + w) * r * 0.75; }
    const shapes = P.map(([x, y, r], i) => ellipse(x, y, r, r * 0.9, 28));
    for (const sh of shapes) ink(g, sh, { color: O.ink, a: 0.75, w: 2.4 });
    for (const sh of shapes) { g.save(); g.fillStyle = '#eceff5'; path(g, sh); g.fill(); g.restore(); }
    g.save(); g.beginPath(); for (const sh of shapes) { sh.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.clip();
    for (const [x, y, r] of P) { pool(g, x + r * 0.25, y + r * 0.45, r * 1.1, r * 0.7, O.sh, 0.35); pool(g, x - r * 0.3, y - r * 0.35, r * 0.6, r * 0.4, '#ffffff', 0.7); }
    g.restore();
    const [tx, ty, tr] = P[n - 1], sp = [];
    for (let k = 0; k <= 20; k++) { const u = k / 20, rr = tr * 0.6 * (1 - u * 0.8), an = -2.2 + u * Math.PI * 1.7; sp.push([tx + Math.cos(an) * rr, ty + Math.sin(an) * rr]); }
    penLine(g, sp, { color: O.ink, w: 1.6, alpha: 0.55, weight: (t) => 1 - 0.7 * t });
    for (let i = 1; i < n - 2; i += 2) { const [x, y, r] = P[i]; penLine(g, smooth([[x - r * 0.5, y - r * 0.1], [x, y + r * 0.25], [x + r * 0.6, y + r * 0.05]], false), { color: O.ink, w: 1.3, alpha: 0.3 }); }
  };
  g.save();
  if (pose === 'flop') { // the pillow cloud behind him, then he lies on it, tipped over
    for (const [x, y, r] of [[-1.2, 1.15, 0.5], [2.0, 1.15, 0.5], [-0.5, 0.9, 0.62], [1.3, 0.9, 0.62], [0.4, 0.85, 0.7]]) curlPuff(g, x * R, y * R, r * R, '#eef1f7', O.ink, { curl: false, shCol: O.sh, seed: 32 + x * 3 });
    g.translate(0.15 * R, 0.25 * R); g.rotate(-0.42);
  }
  // ---------------------------------------------------------- behind the head
  if (K === 'curly') {
    puffAt(2.05 * R, 0.25 * R, 0.2 * R, 3, { curl: false }); puffAt(1.65 * R, 0.05 * R, 0.32 * R, 4, { dir: -1 }); puffAt(1.12 * R, 0.18 * R, 0.46 * R, 5, { dir: -1 });
    for (const [a, rr, d] of [[-2.55, 0.27, 1], [-2.05, 0.3, 1], [-1.5, 0.31, -1], [-0.95, 0.3, -1], [-0.45, 0.27, -1]]) puffAt(Math.cos(a) * 0.92 * R * O.rx, Math.sin(a) * 0.92 * R * O.ry, rr * R, 10 + a * 3, { dir: d });
  }
  if (K === 'wispy') {
    // long billows of hair streaming back off the crown: chains of cloud puffs, each ending in a curl
    for (const [bx, by, a, n, r0, sd] of [[0.6, 0.25, 0.3, 7, 0.32, 1], [0.45, -0.7, -0.4, 8, 0.36, 2], [0.68, -0.25, -0.04, 9, 0.4, 3]]) billow(bx, by, a, n, r0, sd);
  }
  if (K === 'cherub') {
    const arms = st.arms || 'down';
    if (arms === 'spread') puffAt(1.0 * R, 0.55 * R, 0.24 * R, 61, { curl: false });
    puffAt(1.5 * R, 0.85 * R, 0.24 * R, 62, { dir: -1 }); puffAt(1.85 * R, 0.62 * R, 0.15 * R, 63, { curl: false });
    for (const [x, y, rx, ry, a] of [[1.0, -0.55, 0.42, 0.2, -0.7], [1.12, -0.3, 0.42, 0.18, -0.35], [1.15, -0.05, 0.36, 0.15, 0]]) // little cloud wings
      cloud(ellipse(x * R, y * R, rx * R, ry * R, 30, a), 60 + x * 10, { shw: 12, sh: 0.2 });
    cloud(fluffy(0.3 * R, 1.05 * R, 0.95 * R, 0.6 * R, 9, 0.1, 64), 65);
  }
  // ---------------------------------------------------------- the head: one cloud form
  const HEAD = headShape(O, puff);
  cloud(HEAD, 21, { paint: (gg) => {
    pool(gg, fx - 0.2 * R, -0.45 * R, 0.6 * R, 0.35 * R, '#ffffff', 0.55);
    pool(gg, fx + 0.1 * R, 0.1 * R, 0.8 * R, 0.6 * R, '#fbe8e0', 0.25);
  } });
  // cheeks: rosy, and round and shiny when puffed (painted on the one head form)
  for (const s of [-1, 1]) {
    const cx = fx + s * (puff ? 0.66 : 0.48) * R + (s < 0 ? 0.02 : 0) * R, cy = 0.24 * R;
    pool(g, cx, cy, (puff ? 0.34 : 0.17) * R, (puff ? 0.28 : 0.12) * R, O.cheek, puff ? 0.55 : (pose === 'sheepish' ? 0.75 : 0.5));
    if (puff) { pool(g, cx - 0.08 * R, cy - 0.1 * R, 0.08 * R, 0.05 * R, '#ffffff', 0.9);
      penLine(g, smooth([[cx - s * 0.25 * R, cy - 0.12 * R], [cx - s * 0.32 * R, cy + 0.06 * R], [cx - s * 0.22 * R, cy + 0.24 * R]], false), { color: O.ink, w: 1.6, alpha: 0.4 }); }
  }
  // eyes (the same small buttons; a glance moves both)
  const eyeOpen = pose === 'flop' || pose === 'hum' ? 0 : 1, happy = pose === 'laugh';
  const gx = pose === 'sheepish' ? 0.07 * R : 0, gy = pose === 'sheepish' ? -0.03 * R : 0;
  for (const s of [-1, 1]) buttonEye(g, fx + s * 0.29 * R + gx, ey + gy, eyeOpen, { R: (puff ? 0.105 : 0.095) * R, happy });
  if (K === 'wispy') for (const s of [-1, 1]) { // bushy cloud brows
    const b = fluffy(fx + s * 0.3 * R, ey - 0.27 * R + (pose === 'sheepish' ? -0.05 * R : 0), 0.17 * R, 0.07 * R, 6, 0.3, 70 + s, s * -0.1);
    form(g, b, '#f4f5f8', { base: '#f8f9fb', sh: 0, inkCol: O.ink, inkA: 0.6, w: 1.4, seed: 71 + s });
  }
  // nose
  g.save(); g.fillStyle = '#e8bcc6'; g.beginPath(); g.ellipse(fx - 0.03 * R, 0.13 * R, 0.1 * R, 0.08 * R, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(fx - 0.06 * R, 0.1 * R, 0.03 * R, 0.018 * R, -0.3, 0, TAU); g.fill();
  g.strokeStyle = rgba(O.ink, 0.6); g.lineWidth = 1.5; g.beginPath(); g.arc(fx - 0.03 * R, 0.13 * R, 0.09 * R, 0.15 * Math.PI, 0.9 * Math.PI); g.stroke(); g.restore();
  // ---------------------------------------------------------- the beard (over the chin) and cherub bits
  if (K === 'curly') {
    for (const [x, y, rr, d] of [[0.95, 0.42, 0.24, -1], [-1.05, 0.38, 0.22, 1], [0.7, 0.72, 0.28, -1], [-0.78, 0.7, 0.26, 1], [0.32, 0.92, 0.3, -1], [-0.3, 0.92, 0.3, 1], [0.02, 1.12, 0.26, 1], [0.6, 1.08, 0.22, -1], [-0.6, 1.06, 0.2, 1]])
      puffAt(x * R + fx * 0.3, y * R, rr * R, 80 + x * 10 + y, { dir: d });
  }
  if (K === 'wispy') {
    // one long cloud beard flowing down and back from the chin, curling at the tip
    billow(fx / R + 0.1, 1.02, 1.15, 9, 0.46, 9);
  }
  if (K === 'cherub') {
    puffAt(fx + 0.08 * R, -1.0 * R, 0.2 * R, 66, { dir: -1, a0: 0.4 }); // the curl on top
    const arms = st.arms || 'down';
    const A = { down: [[-0.95, 0.9], [0.95, 0.95]], tummy: [[-0.55, 1.1], [0.4, 1.15]], scratch: [[-0.95, 0.9], [0.92, -0.55]], spread: [[-1.35, 0.6], [1.25, 0.45]], blow: [[-0.95, 0.85], [1.0, 0.85]] }[arms];
    A.forEach(([x, y], i) => puffAt(x * R, y * R, 0.25 * R, 67 + i, { curl: false, ry: 0.85 }));
  }
  // ---------------------------------------------------------- the mouth (one piece)
  const mx = fx - 0.01 * R, my = 0.43 * R;
  if (pose === 'puff') {
    const px = fx - 0.12 * R, rr = 0.075 * R;
    g.save(); g.fillStyle = '#dd8f9c'; g.beginPath(); g.ellipse(px, my - 0.02 * R, rr + 6, rr * 1.2 + 6, 0, 0, TAU); g.fill();
    g.fillStyle = '#5a3040'; g.beginPath(); g.ellipse(px - 2, my - 0.02 * R, rr * 0.6, rr * 0.8, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba(O.ink, 0.85); g.lineWidth = 2; g.beginPath(); g.ellipse(px, my - 0.02 * R, rr + 6, rr * 1.2 + 6, 0, 0, TAU); g.stroke(); g.restore();
    breath(g, O, px - rr - 6, my - 0.02 * R);
  } else if (pose === 'laugh') smileMouth(g, mx, my - 0.04 * R, 0.46 * R, 1, 0.95, { deep: 0.2 * R, lw: 2 });
  else if (pose === 'flop') ovalMouth(g, mx, my, 0.09 * R, 0.11 * R, O);
  else if (pose === 'hum') ovalMouth(g, mx, my, 0.045 * R, 0.04 * R, O);
  else if (pose === 'sheepish') { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push([mx - 0.16 * R + u * 0.32 * R, my + Math.sin(u * Math.PI * 3) * 3 - u * 6]); } penLine(g, pts, { color: O.ink, w: 2.4, alpha: 0.85 }); }
  else smileMouth(g, mx, my, 0.34 * R, 0, 0.85, { lw: 2 });
  // ---------------------------------------------------------- the acting extras
  if (pose === 'flop') {
    for (const [x, y] of [[-0.95, -0.55], [0.9, -0.75]]) { g.save(); g.fillStyle = '#bcd8f0'; g.beginPath(); g.moveTo(x * R, y * R - 12); g.quadraticCurveTo(x * R + 9, y * R + 4, x * R, y * R + 8); g.quadraticCurveTo(x * R - 9, y * R + 4, x * R, y * R - 12); g.fill(); g.strokeStyle = rgba(O.ink, 0.6); g.lineWidth = 1.4; g.stroke(); g.restore(); }
  }
  if (pose === 'sheepish') { g.save(); g.fillStyle = '#bcd8f0'; const x = fx + 0.62 * R, y = -0.5 * R; g.beginPath(); g.moveTo(x, y - 12); g.quadraticCurveTo(x + 9, y + 4, x, y + 8); g.quadraticCurveTo(x - 9, y + 4, x, y - 12); g.fill(); g.strokeStyle = rgba(O.ink, 0.6); g.lineWidth = 1.4; g.stroke(); g.restore(); }
  g.restore();
  if (pose === 'flop') { // the pillow's front lip, and a puff of 'phew'
    for (const [x, y, r] of [[-1.5, 1.55, 0.42], [2.3, 1.55, 0.4], [-0.75, 1.62, 0.5], [1.55, 1.62, 0.5], [0.4, 1.68, 0.56]]) curlPuff(g, x * R, y * R, r * R, '#eef1f7', O.ink, { curl: false, shCol: O.sh, seed: 34 + x * 3 });
    for (const [x, y, r] of [[-1.25, 0.25, 0.1], [-1.5, 0.05, 0.07], [-1.7, -0.1, 0.05]]) curlPuff(g, x * R, y * R, r * R, '#eef3fa', O.ink, { curl: false, seed: 35 });
  }
  if (pose === 'hum') { note(g, -1.1 * R, -0.35 * R, 1.1, '#f3e2a8'); note(g, -1.45 * R, -0.8 * R, 0.85, '#f3e2a8'); note(g, -0.95 * R, -1.05 * R, 0.7, '#f3e2a8'); }
}
export function drawWind(g, O, st = {}, res = 2) {
  baked(g, 'wind' + O.kind + JSON.stringify(st), [-3.2 * R, -1.7 * R, 3.0 * R, 2.4 * R], res, (gg) => drawRaw(gg, O, st));
}
