// The Sun: design options (stills only). Warm, gentle and kindly (a she); soft and never blinding, no hard spikes.
// Face centred on 0, 0, disc R = 100 units (the old draft's disc was R 112 with straight and wavy flame rays).
// One disc, every feature a point on it; the rays sit BEHIND the disc, each with an opaque base.
//   drawSun(g, O, st, res)   st.pose: 'smile' | 'shine' | 'talk' | 'sleepy'
import { smooth, ellipse, rgba, shade, tint, mix, penLine, path, pool, rng } from '../../engine/watercolor.js';
import { buttonEye } from '../../engine/characters/kit.js';
import { smileMouth } from '../../engine/characters/rig3.js';
import { baked, form, ink } from './paint.js';

export const SUN = {
  A: { name: 'A  "Rosy Petals"', note: 'a round, rosy-cheeked face in a ring of soft rounded petal rays, like a marigold; a little kiss-curl on her brow',
    kind: 'petal', col: '#f2bf4a', ray: '#f4a648', ray2: '#f7cf62', ink: '#8a4e1a', cheek: '#ef8a76' },
  B: { name: 'B  "Golden Freckles"', note: 'a golden face with a ring of soft wavy rays and freckles on her cheeks: the old draft\'s wavy flames, all rounded off',
    kind: 'wavy', col: '#efb444', ray: '#f0b23e', ray2: '#e8953a', ink: '#8a4e1a', cheek: '#ec8670' },
  C: { name: 'C  "Gentle Glow"', note: 'a simple glowing disc with a gentle face: no rays at all, just a soft halo of warm light and a scalloped rim',
    kind: 'glow', col: '#f4c65a', ray: '#f8dc8a', ray2: '#fbe9b4', ink: '#8e5420', cheek: '#ef8c78' },
};
const R = 100, TAU = Math.PI * 2;

function petal(len, w) { return smooth([[0, 0], [w * 0.55, -len * 0.3], [w * 0.5, -len * 0.75], [0, -len], [-w * 0.5, -len * 0.75], [-w * 0.55, -len * 0.3]]); }
function wavyRay(len, w, ph) {
  const L = [], Rr = [];
  for (let k = 0; k <= 12; k++) { const u = k / 12, x = Math.sin(u * Math.PI * 2 + ph) * w * 0.35 * u, ww = w * (1 - u * 0.75) / 2; L.push([x - ww, -u * len]); Rr.push([x + ww, -u * len]); }
  const tip = []; const [lx, ly] = L[12], [rx] = Rr[12]; for (let k = 1; k < 6; k++) { const a = Math.PI + (k / 6) * Math.PI; tip.push([(lx + rx) / 2 + Math.cos(a) * (rx - lx) / 2, ly + Math.sin(a) * (rx - lx) / 2]); }
  return smooth(L.concat(tip, Rr.reverse()), true, 4);
}

function drawRaw(g, O, st) {
  const pose = st.pose || 'smile', shine = pose === 'shine' ? 1 : 0, sleepy = pose === 'sleepy' ? 1 : 0, K = O.kind;
  // the glow round her (soft, never a hard light)
  pool(g, 0, 0, R * (1.9 + 0.6 * shine), R * (1.9 + 0.6 * shine), '#fff1c0', 0.55 + 0.3 * shine);
  if (K === 'glow') {
    // a soft halo: warm pools only (no hard edge), and a faint watercolour ring
    pool(g, 0, 0, R * (1.75 + 0.3 * shine), R * (1.75 + 0.3 * shine), '#ffe9a6', 0.8);
    pool(g, 0, 0, R * (1.4 + 0.2 * shine), R * (1.4 + 0.2 * shine), '#fff2c4', 0.9);
    g.save(); g.strokeStyle = rgba(O.ray, 0.45); g.lineWidth = 10; g.filter = 'blur(4px)'; g.beginPath(); g.arc(0, 0, R * (1.22 + 0.08 * shine), 0, TAU); g.stroke(); g.restore();
  }
  if (K === 'petal') {
    const n = 14, len = R * (0.62 + 0.22 * shine);
    for (let k = 0; k < n; k++) { g.save(); g.rotate((k / n) * TAU + 0.11); g.translate(0, -R * 0.82); form(g, petal(len * (k % 2 ? 0.86 : 1), R * 0.42), k % 2 ? O.ray2 : O.ray, { base: '#fbe6b0', sh: 0.2, shw: 10, dx: 0, dy: 6, inkCol: O.ink, inkA: 0.6, w: 1.6, seed: 60 + k }); g.restore(); }
  }
  if (K === 'wavy') {
    const n = 16, len = R * (0.58 + 0.26 * shine);
    for (let k = 0; k < n; k++) { g.save(); g.rotate((k / n) * TAU + 0.07); g.translate(0, -R * 0.86); form(g, wavyRay(len * (k % 2 ? 0.75 : 1), R * 0.32, k), k % 2 ? O.ray2 : O.ray, { base: '#fbe2a8', sh: 0.2, shw: 8, dx: 0, dy: 5, inkCol: O.ink, inkA: 0.6, w: 1.6, seed: 60 + k }); g.restore(); }
  }
  // the face disc (C: a softly scalloped rim)
  const disc = K === 'glow' ? (() => { const p = []; for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, r = R * (1 + 0.025 * Math.cos(a * 12)); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; })() : ellipse(0, 0, R, R, 72);
  form(g, disc, O.col, { base: '#fbe7b0', sh: 0.35, shw: 34, dx: 6, dy: 10, shCol: shade(O.ray2, 0.25), inkCol: O.ink, inkA: 0.7, w: 2.4, seed: 21, paint: (gg) => {
    pool(gg, -0.3 * R, -0.42 * R, 0.6 * R, 0.4 * R, '#fff4d4', 0.85);
    pool(gg, 0, 0.1 * R, 0.8 * R, 0.6 * R, '#ffd88a', 0.3);
  } });
  // her face: kind button eyes set wide, big rosy cheeks, a small warm smile
  const ey = -0.1 * R;
  for (const s of [-1, 1]) {
    pool(g, s * 0.5 * R, 0.24 * R, 0.24 * R, 0.16 * R, O.cheek, 0.6 + 0.15 * shine);
    if (K === 'wavy') { const r = rng(9 + s); for (let k = 0; k < 5; k++) { g.fillStyle = rgba('#b0602a', 0.55); g.beginPath(); g.arc(s * 0.5 * R + (r() - 0.5) * 0.3 * R, 0.2 * R + (r() - 0.5) * 0.14 * R, 2.4, 0, TAU); g.fill(); } }
    if (sleepy) buttonEye(g, s * 0.34 * R, ey, 0, { R: 0.1 * R });
    else buttonEye(g, s * 0.34 * R, ey, 1, { R: 0.1 * R, happy: shine > 0 });
  }
  if (K === 'petal' || K === 'glow') { // a little kiss-curl on her brow
    const c = []; for (let k = 0; k <= 18; k++) { const u = k / 18, a = -0.3 + u * Math.PI * 1.6, rr = 0.13 * R * (1 - u * 0.6); c.push([0.02 * R + Math.cos(a) * rr, -0.62 * R + Math.sin(a) * rr]); }
    penLine(g, [[0.02 * R, -0.98 * R], [0.07 * R, -0.82 * R], ...c], { color: O.ink, w: 2.6, alpha: 0.75, weight: (t) => 0.4 + 0.8 * Math.sin(Math.PI * t) });
  }
  const my = 0.3 * R;
  if (pose === 'talk') smileMouth(g, 0, my, 0.36 * R, 0.75, 0.8, { deep: 0.12 * R, lw: 2.2 });
  else if (sleepy) { g.save(); g.fillStyle = '#7a3020'; g.beginPath(); g.ellipse(0, my + 0.04 * R, 0.06 * R, 0.075 * R, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(O.ink, 0.85); g.lineWidth = 2; g.stroke(); g.restore(); }
  else smileMouth(g, 0, my, (0.32 + 0.06 * shine) * R, shine * 0.45, 0.9, { deep: 0.1 * R, lw: 2.2 });
  // shining: soft sparkles in the glow (round dots, not spikes)
  if (shine) { const r = rng(4); for (let k = 0; k < 10; k++) { const a = r() * TAU, d = R * (1.75 + r() * 0.35); pool(g, Math.cos(a) * d, Math.sin(a) * d, 12, 12, '#fff8d8', 0.95); } }
}
export function drawSun(g, O, st = {}, res = 2) {
  baked(g, 'sun' + O.kind + JSON.stringify(st), [-2.6 * R, -2.6 * R, 2.6 * R, 2.6 * R], res, (gg) => drawRaw(gg, O, st));
}
