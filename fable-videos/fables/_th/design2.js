// Hare + tortoise, design round 2 (stills only; a design gate, not a rig yet).
// Same picture book as fox3 / lion3 / mouse3: line and wash, button eyes, rosy cheeks, one-piece smiles, but with real
// species shapes: a hare with a long muzzle and split lip, eye rings, black-tipped ears, cheek fluff and long hind feet;
// a tortoise with a high domed shell of painted scutes (a darker ring, a lighter centre, growth lines), a raised front
// rim over a wrinkled neck, a rounded beaky head with heavy lids, and thick column legs with scale pads and toenails.
//
// FACING LEFT, feet on the ground at y = 0, in fox3 units (draw beside fox3 at the same scale; mouse3 at 0.7 x).
//   const h = makeHare2(HARE2.A, res); h.shadow(g); h.draw(g, st); h.drawHead(g, st)   (head centred on 0, 0)
//   const t = makeTortoise2(TORT2.A, res); t.shadow(g); t.draw(g, st); t.drawHead(g, st)
//   st: happy, surprise, sleepy, mouth (0..1)
import { fluffy, pool, smooth, bbox, sprite, drawSprite, shadeEdge, glaze, furEdge, rgba, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, rng, ellipse, tuft, wash, canvas, granulate } from '../../engine/watercolor.js';
import { PAPER, INK } from '../../engine/characters/kit.js';

const TAU = Math.PI * 2;
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const hexRGB = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixA = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- value noise (for the painted shell)
function h2(x, y, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y, s) => (0.5 * vn(x, y, s) + 0.25 * vn(2 * x, 2 * y, s + 1) + 0.125 * vn(4 * x, 4 * y, s + 2) + 0.0625 * vn(8 * x, 8 * y, s + 3)) / 0.9375;

// ---------------------------------------------------------------- shared painting
// a big painted field of one colour (washes, blooms, fur/scale strokes), clipped into shapes as fox3 does
function field(res, col, seed, hcol, o = {}) {
  const R = o.R || 300, F = [[-R, -R], [R, -R], [R, R], [-R, R]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = col; path(g, F); g.fill();
    looseWash(g, F, mix(col, '#2a1a12', 0.07), { opacity: 0.5, seed: seed, shift: 3, reserves: 0 });
    blooms(g, F, [col, mix(col, '#2a1a12', 0.12), mix(col, '#ffffff', 0.28), ...(o.blooms || [])], { n: o.nb || 40, size: 0.05, seed: seed + 1, alpha: 0.3 });
    soften(g, res);
    if (hcol) hatch(g, F, { color: hcol, count: o.count ?? 1400, len: o.len || 7, width: 0.7, alpha: o.ha ?? 0.3, seed: seed + 2, dir: o.dir || (() => Math.PI * 1.05), curve: 0.2 });
  }, { seed: seed + 3, grain: 0.13, margin: 0 });
}
function fillWith(g, shape, spr, dx = 0, dy = 0) { g.save(); path(g, shape); g.clip(); g.translate(dx, dy); drawSprite(g, spr); g.restore(); }
// pigment pooling at the drying edge (all round), the shadow side (lower right) and a lifted light (upper left)
function form(g, shape, o = {}) {
  const b = bbox(shape);
  g.save(); path(g, shape); g.clip();
  if (o.light !== 0) pool(g, b.x0 + b.w * (o.lx ?? 0.32), b.y0 + b.h * (o.ly ?? 0.28), b.w * 0.42, b.h * 0.34, o.lightC || '#fff1d6', o.light ?? 0.35);
  g.restore();
  shadeEdge(g, shape, { color: o.shadow, alpha: o.sa ?? 0.32, width: o.sw ?? 22, dx: o.sdx ?? -7, dy: o.sdy ?? -9 });
  shadeEdge(g, shape, { color: o.shadow, alpha: o.ea ?? 0.22, width: o.ew ?? 5, dx: 0, dy: 0 }); // the wet edge
}
const pen = (g, pts, o = {}) => penLine(g, pts, { color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.78, seed: o.seed ?? 7, closed: o.closed, wobble: o.wob ?? 0.5,
  weight: o.weight || ((t) => 0.38 + 0.75 * Math.max(0, Math.sin(t * TAU * (o.f ?? 3) + (o.ph ?? 1)))) });
// limb: a tapered ribbon round a centre line (widths along it), with round caps
function limb(pts, ws, seg = 5) {
  const c = smooth(pts, false, seg), n = c.length, Lf = [], Rt = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; Lf.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rt.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i === 0 ? 0 : 1) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  const tip = cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), root = cap(0, (dx, dy) => Math.atan2(-dx, dy));
  return { shape: Lf.concat(tip, Rt.slice().reverse(), root), left: Lf, right: Rt, line: c };
}
function ribbonPts(line, w0, w1) { const c = smooth(line, false, 6), L = [], R = []; for (let i = 0; i < c.length; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, i / (c.length - 1)) / 2; L.push([c[i][0] - dy / d * w, c[i][1] + dx / d * w]); R.push([c[i][0] + dy / d * w, c[i][1] - dx / d * w]); } return smooth(L.concat(R.reverse()), true, 1); }
// draw() into a full-canvas layer, then lay it down fading in from a0 (transparent) to a1 (opaque), in local units
let FADE_C = null;
function faded(g, a0, a1, draw) {
  const c = g.canvas; if (!FADE_C) FADE_C = document.createElement('canvas');
  FADE_C.width = c.width; FADE_C.height = c.height; const o = FADE_C.getContext('2d');
  o.setTransform(g.getTransform()); o.save(); draw(o); o.restore();
  o.globalCompositeOperation = 'destination-in'; const gr = o.createLinearGradient(a0[0], a0[1], a1[0], a1[1]);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); o.fillStyle = gr; o.fillRect(-9000, -9000, 18000, 18000);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FADE_C, 0, 0); g.restore();
}
function hullPts(pts) {
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// the button eye (fox3's): open 0..1, big (surprise), happy (closed smiling crescent), lid 0..1 (a heavy upper lid in skin colour)
function eye(g, x, y, R, st, o = {}) {
  const open = clamp(st.open ?? 1), big = st.big || 0;
  g.save(); g.translate(x, y); g.scale(o.sx || 1, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  if (st.happy > 0.5) { g.strokeStyle = rgba(INK, 0.9); g.lineWidth = R * 0.24; g.beginPath(); g.arc(0, R * 0.75, R * 1.2, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); g.restore(); return; }
  if (open < 0.15) { g.strokeStyle = rgba(INK, 0.88); g.lineWidth = R * 0.22; g.beginPath(); g.arc(0, -R * 0.75, R * 1.2, Math.PI * 0.24, Math.PI * 0.76); g.stroke();
    if (o.lashes) for (const a of [0.42, 0.58]) { const px = Math.cos(Math.PI * a) * R * 1.2, py = -R * 0.75 + Math.sin(Math.PI * a) * R * 1.2; g.lineWidth = R * 0.12; g.beginPath(); g.moveTo(px, py); g.lineTo(px * 1.25, py + R * 0.28); g.stroke(); }
    g.restore(); return; }
  const Rb = R * (1 + 0.22 * big), ry = Rb * 1.08;
  if (o.ring) { pool(g, 0, 0, Rb * 2.1, Rb * 2.0, o.ring, 0.9); g.fillStyle = rgba(o.ring, 0.75); g.beginPath(); g.ellipse(0, 0, Rb * 1.42, ry * 1.36, 0, 0, TAU); g.fill(); }
  const ig = g.createRadialGradient(-Rb * 0.2, -Rb * 0.25, 1, 0, 0, Rb); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
  g.save(); g.beginPath(); g.ellipse(0, 0, Rb, ry, 0, 0, TAU); g.clip();
  g.fillStyle = ig; g.fillRect(-Rb * 1.2, -ry * 1.2, Rb * 2.4, ry * 2.4);
  g.fillStyle = 'rgba(255,255,255,0.94)'; g.beginPath(); g.arc(-Rb * 0.3, ry * (o.hiY ?? -0.36), Math.max(1.6, Rb * 0.32), 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(Rb * 0.36, ry * 0.36, Math.max(0.8, Rb * 0.13), 0, TAU); g.fill();
  // the lid: skin over the top of the eye down to a soft curve, with the lid line and a crease above
  if (o.cres && big < 0.5) { // a kind, smiling eye: the cheek pushes up into the bottom of it
    g.fillStyle = o.cresC; g.beginPath(); g.moveTo(-Rb * 1.5, ry * 1.5); g.lineTo(-Rb * 1.5, ry * (1.05 - 0.5 * o.cres)); g.quadraticCurveTo(0, ry * (0.1 - 0.6 * o.cres), Rb * 1.5, ry * (1.05 - 0.5 * o.cres)); g.lineTo(Rb * 1.5, ry * 1.5); g.fill();
    g.strokeStyle = rgba(INK, 0.4); g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(-Rb * 0.95, ry * (0.75 - 0.4 * o.cres)); g.quadraticCurveTo(0, ry * (0.1 - 0.6 * o.cres), Rb * 0.95, ry * (0.75 - 0.4 * o.cres)); g.stroke(); }
  const lid = clamp((o.lid || 0) * (1 - big) + (1 - open) * 0.9);
  if (lid > 0.02) { const yl = -ry + 2 * ry * lid;
    g.fillStyle = o.lidC; g.beginPath(); g.moveTo(-Rb * 1.4, -ry * 1.4); g.lineTo(Rb * 1.4, -ry * 1.4); g.lineTo(Rb * 1.4, yl + ry * 0.5); g.quadraticCurveTo(0, yl - ry * 0.5, -Rb * 1.4, yl + ry * 0.5); g.closePath(); g.fill();
    g.fillStyle = rgba(o.lidS || '#000000', 0.22); g.beginPath(); g.moveTo(-Rb * 1.4, yl - ry * 0.5); g.lineTo(Rb * 1.4, yl - ry * 0.5); g.lineTo(Rb * 1.4, yl + ry * 0.5); g.quadraticCurveTo(0, yl - ry * 0.5, -Rb * 1.4, yl + ry * 0.5); g.fill(); }
  g.restore();
  g.strokeStyle = rgba(INK, 0.85); g.lineWidth = Math.max(1.3, R * 0.13);
  if (lid > 0.02) { const yl = -ry + 2 * ry * lid; g.lineWidth = R * 0.2; g.beginPath(); g.moveTo(-Rb * 1.08, yl + ry * 0.42); g.quadraticCurveTo(0, yl - ry * 0.48, Rb * 1.08, yl + ry * 0.4); g.stroke();
    g.lineWidth = R * 0.08; g.globalAlpha = 0.3; g.beginPath(); g.moveTo(-Rb * 0.7, yl - ry * 0.45); g.quadraticCurveTo(0, yl - ry * 0.85, Rb * 0.8, yl - ry * 0.45); g.stroke(); g.globalAlpha = 1; }
  else { g.lineWidth = R * 0.12; g.beginPath(); g.ellipse(0, 0, Rb + 0.4, ry + 0.4, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
  g.restore();
}

// =====================================================================================================  THE TORTOISE
export const TORT2 = {
  A: { key: 'A', name: 'A  Old Moss: an olive dome, a daisy',
    k: 1.15, A: 128, B: 104, C: 150, p: 0.36, lift: 44, front: 36, back: 12, MH: 30, vw: 0.46, ringW: 7, growth: 6.5, NM: 24,
    centre: '#c7b36c', ring: '#7d6a3a', seam: '#3e2f1c', rim: '#c4a868', rimRing: '#8a6e3c', tints: ['#b9b06a', '#c9a45c', '#a9a868', '#cdb877'],
    moss: '#7f9645', mossK: 0.9, shadow: '#4f4128', light: '#fff2cf',
    skin: '#b4a878', skinL: '#dcd2ae', skinD: '#7c7154', headC: '#ab9d63', jawC: '#f0e2b0', belly: '#ece2c0', blush: '#e99b8a', daisy: true },
  B: { key: 'B', name: 'B  Grandpa Amber: a knitted scarf',
    k: 1.15, A: 124, B: 106, C: 160, p: 0.36, lift: 44, front: 38, back: 14, MH: 28, vw: 0.5, ringW: 9, growth: 5.5, NM: 22, knobs: 1,
    centre: '#e2b45c', ring: '#7c4a24', seam: '#3c2414', rim: '#d8a85a', rimRing: '#8a5a2c', tints: ['#e6be68', '#d9a050', '#e8b85e', '#cf9c52'],
    moss: null, mossK: 0, shadow: '#5a3218', light: '#fff0d0',
    skin: '#bea486', skinL: '#e2d6b8', skinD: '#82735a', headC: '#b4946a', jawC: '#f4e2bc', belly: '#efe4c6', blush: '#ea9888', scarf: ['#5f8f86', '#f2e8d2', '#c9604a'] },
};

export function makeTortoise2(o, res = 2, seed = 3) {
  const { A, B, C, p } = o, sp = Math.sin(p), cp = Math.cos(p), by = -o.lift - B * sp;
  const ry = Math.sqrt((B * sp) ** 2 + (C * cp) ** 2);
  const zcut = (X) => { const f = -X / A; return o.front * Math.pow(clamp((f - 0.28) / 0.72), 1.5) + o.back * Math.pow(clamp((-f - 0.55) / 0.45), 2); };
  const azi = (X, Y) => Math.atan2(Y / B, -X / A); // 0 at the front, +pi/2 at the near side
  const scal = (X, Y) => { const u = (azi(X, Y) / TAU) * o.NM + 0.5, fr = u - Math.floor(u); return 4.5 * (1 - Math.sqrt(Math.sin(Math.PI * fr))); };
  const proj = (X, Y, Z) => [X, -Z * cp + Y * sp + by];
  const on = (xi, psi) => { const s = Math.sqrt(1 - xi * xi); return [xi * A, B * s * Math.cos(psi), C * s * Math.sin(psi)]; };
  const CENS = [...[-0.8, -0.41, 0, 0.41, 0.8].map((x) => on(x, Math.PI / 2)), ...[-0.62, -0.2, 0.22, 0.63].map((x) => on(x, 0.6)), ...[-0.62, -0.2, 0.22, 0.63].map((x) => on(x, Math.PI - 0.6))];
  const rgb = (c) => hexRGB(c), CEN = rgb(o.centre), RING = rgb(o.ring), SEAM = rgb(o.seam), RIM = rgb(o.rim), RIMR = rgb(o.rimRing), SH = rgb(o.shadow), LI = rgb(o.light),
    TINTS = o.tints.map(rgb), MOSS = o.moss ? rgb(o.moss) : null, INSIDE = rgb('#2e2014');
  const Lv = (() => { const v = [-0.55, 0.5, 0.72], d = Math.hypot(...v); return v.map((x) => x / d); })();

  // ---- the shell, painted pixel by pixel on the true dome (ray / ellipsoid), then finished with washes and the pen
  const shell = (() => {
    const x0 = -A - 12, x1 = A + 12, y0 = by - ry - 12, y1 = by + B * sp + 14, W = Math.ceil((x1 - x0) * res), H = Math.ceil((y1 - y0) * res);
    const c = canvas(W, H, false), g = c.getContext('2d'), img = g.createImageData(W, H), D = img.data;
    const a2 = (cp * cp) / (B * B) + (sp * sp) / (C * C);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const sx = x0 + (i + 0.5) / res, sy = y0 + (j + 0.5) / res, syr = sy - by, Rr = 1 - (sx / A) ** 2; if (Rr <= 0) continue;
      const Y0 = sp * syr, Z0 = -cp * syr, b2 = 2 * (Y0 * cp / (B * B) + Z0 * sp / (C * C)), c2 = Y0 * Y0 / (B * B) + Z0 * Z0 / (C * C) - Rr, disc = b2 * b2 - 4 * a2 * c2;
      if (disc < 0) continue;
      const t1 = (-b2 + Math.sqrt(disc)) / (2 * a2), X = sx, Y = Y0 + t1 * cp, Z = Z0 + t1 * sp, zc = zcut(X), zcs = zc + scal(X, Y);
      let col, k = (j * W + i) * 4;
      const nz = fbm(sx * 0.035, sy * 0.035, seed), nz2 = fbm(sx * 0.11 + 7, sy * 0.11, seed + 9);
      if (Z < zcs) { // cut away at the front: we look into the shell (dark), above the far rim
        const t2 = (-b2 - Math.sqrt(disc)) / (2 * a2), Z2 = Z0 + t2 * sp, Y2 = Y0 + t2 * cp; if (Z2 < zcut(X) + scal(X, Y2)) continue;
        col = mixA(INSIDE, SH, 0.3 + 0.4 * clamp((Z2 - zcut(X)) / 40));
      } else {
        const hgt = Z - zc, xi = X / A, s = Math.sqrt(Math.max(1e-4, 1 - xi * xi)), psi = Math.atan2(Z / (C * s), Y / (B * s)), Rarc = (B + C) * 0.5 * s;
        let d, cell, base = CEN, ringC = RING, ringW = o.ringW;
        if (hgt < o.MH) { // the marginal scutes: a rim all round
          const u = (azi(X, Y) / TAU) * o.NM + 0.5, fr = u - Math.floor(u); cell = 100 + ((Math.floor(u) % o.NM) + o.NM) % o.NM;
          d = Math.min(Z - zcs + 1.5, o.MH - hgt, Math.min(fr, 1 - fr) * TAU * (A + B) * 0.5 / o.NM); base = RIM; ringC = RIMR; ringW = o.ringW * 0.65;
        } else { // costals and vertebrals: the nearest scute centre on the dome (soft hexagons), d = distance to the seam
          const jx = 7 * (fbm(X * 0.02 + 5, Z * 0.02, seed + 2) - 0.5), jy = 7 * (fbm(Y * 0.02, Z * 0.02 + 3, seed + 3) - 0.5);
          const q = [X + jx, Y + jy, Z]; let b1 = 1e9, i1 = 0;
          for (let n = 0; n < CENS.length; n++) { const c3 = CENS[n], dd = (q[0] - c3[0]) ** 2 + (q[1] - c3[1]) ** 2 + (q[2] - c3[2]) ** 2; if (dd < b1) { b1 = dd; i1 = n; } }
          d = hgt - o.MH; const c1 = CENS[i1];
          for (let n = 0; n < CENS.length; n++) { if (n === i1) continue; const c3 = CENS[n], dl = Math.hypot(c3[0] - c1[0], c3[1] - c1[1], c3[2] - c1[2]);
            const dd = ((q[0] - c3[0]) ** 2 + (q[1] - c3[1]) ** 2 + (q[2] - c3[2]) ** 2 - b1) / (2 * dl); if (dd < d) d = dd; }
          cell = i1;
        }
        const tint = TINTS[Math.floor(h2(cell, 3, seed) * TINTS.length)], tk = 0.5 * h2(cell, 7, seed);
        base = mixA(base, tint, tk);
        // a darker ring round each scute, a lighter centre, faint growth lines between
        const ring = Math.exp(-Math.max(0, d) / ringW), cen = sstep(ringW * 1.2, ringW * 3.5, d);
        col = mixA(base, ringC, 0.88 * ring ** 0.85);
        col = mixA(col, LI, 0.22 * cen * (o.knobs ? 1.4 : 1));
        const gr = Math.exp(-(((d - ringW * 1.45) / 1.1) ** 2)) + 0.7 * Math.exp(-(((d - ringW * 2.5) / 1.1) ** 2));
        col = mixA(col, ringC, 0.3 * gr * (0.5 + 0.8 * nz2));
        // the seams: a pen groove that swells and thins
        const sw = 1.1 + 1.5 * fbm(X * 0.06, Z * 0.06 + Y * 0.03, seed + 4);
        col = mixA(col, SEAM, 0.92 * (1 - sstep(sw * 0.45, sw, d)));
        // moss in the old grooves on the top
        if (MOSS) { const m = sstep(0.5, 0.72, fbm(X * 0.022 + 3, (Y + Z) * 0.025, seed + 11)) * clamp((Z / C - 0.35) * 2) * o.mossK;
          col = mixA(col, MOSS, m * (0.55 + 0.45 * ring) * (0.6 + 0.4 * nz2)); }
        // light from the upper left, the shadow side warm and dark
        let nx = X / (A * A), ny = Y / (B * B), nzv = Z / (C * C); const nl = Math.hypot(nx, ny, nzv); nx /= nl; ny /= nl; nzv /= nl;
        let lam = nx * Lv[0] + ny * Lv[1] + nzv * Lv[2];
        if (o.knobs) lam += 0.12 * (cen - 0.5) * (1 - ring);
        col = mixA(col, SH, clamp(0.55 * (1 - lam) - 0.08) );
        col = mixA(col, LI, clamp((lam - 0.78) * 1.6) * 0.5);
        // a little underside shadow on the rim
        col = mixA(col, SH, 0.35 * (1 - sstep(0, 9, Z - zcs)));
      }
      const w = 0.93 + 0.14 * nz + 0.05 * (h2(i, j, seed) - 0.5);
      D[k] = clamp(col[0] * w, 0, 255); D[k + 1] = clamp(col[1] * w, 0, 255); D[k + 2] = clamp(col[2] * w, 0, 255); D[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const spr = { c, x0, y0, w: x1 - x0, h: y1 - y0 };
    // the outline: a radial scan of what was painted
    const cx = 0, cy = by - ry * 0.35, out = [];
    for (let a = 0; a < 360; a += 1.5) { const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180); let last = 0;
      for (let r = 0; r < A + 30; r += 0.5) { const px = Math.floor((cx + ca * r - x0) * res), py = Math.floor((cy + sa * r - y0) * res);
        if (px < 0 || py < 0 || px >= W || py >= H) break; if (D[(py * W + px) * 4 + 3] > 0) last = r; }
      out.push([cx + ca * last, cy + sa * last]); }
    // finish with washes on top: soften, a loose glaze, the wet edge, the shadow side, then the pen
    const fin = canvas(W, H, false), f = fin.getContext('2d'); f.filter = `blur(${0.55 * res}px)`; f.drawImage(c, 0, 0); f.filter = 'none';
    f.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    f.save(); path(f, out); f.clip();
    blooms(f, out, [o.centre, o.ring, o.light, o.rim], { n: 14, size: 0.12, seed: seed + 20, alpha: 0.16 });
    f.restore();
    shadeEdge(f, out, { color: o.shadow, alpha: 0.4, width: 30, dx: -8, dy: -12 });
    shadeEdge(f, out, { color: o.shadow, alpha: 0.3, width: 6, dx: 0, dy: 0 });
    f.save(); path(f, out); f.clip(); hatch(f, out, { color: o.ring, count: 500, len: 6, width: 0.7, alpha: 0.22, seed: seed + 30, dir: (x, y) => Math.atan2(y - cy, x - cx) + Math.PI / 2, curve: 0.3 }); f.restore();
    f.setTransform(1, 0, 0, 1, 0, 0); granulate(f, W, H, 0.16, seed + 31);
    return { spr: { ...spr, c: fin }, out };
  })();

  // ---- the skin (legs, neck, head): a dry, finely scaled wash
  const skinF = field(res, o.skin, seed * 10 + 1, mix(o.skinD, '#000000', 0.1), { count: 900, len: 4, ha: 0.22, dir: () => Math.PI * 0.5 + 0.4, R: 260 });
  const skinLF = field(res, o.skinL, seed * 10 + 5, o.skinD, { count: 300, len: 4, ha: 0.12, R: 200 });

  // the legs: thick columns, an elephant foot, scale pads, little toenails
  function leg(g, cx, top, bot, w, far) {
    const hw = w / 2, sh = smooth([[cx - hw * 0.92, top], [cx - hw * 0.98, lerp(top, bot, 0.55)], [cx - hw * 1.16, bot - 12], [cx - hw * 1.1, bot - 2], [cx - hw * 0.3, bot + 1.5],
      [cx + hw * 0.7, bot + 0.5], [cx + hw * 1.08, bot - 5], [cx + hw * 1.02, lerp(top, bot, 0.5)], [cx + hw * 0.96, top]], true, 6);
    fillWith(g, sh, skinF, cx, bot);
    // scale pads: rows of soft rounded plates on the front of the leg
    g.save(); path(g, sh); g.clip();
    const r = rng(seed + Math.round(cx));
    for (let row = 0; row < 3; row++) { const y = top + 16 + row * 17;
      for (let k = 0; k < 3 - (row > 1 ? 1 : 0); k++) { const x = cx - hw * 0.62 + k * 17 + (row % 2) * 8 + r.range(-2, 2), q = r.range(0.85, 1.15) * (1 - row * 0.12);
        const sc = smooth([[x - 9 * q, y + 1], [x - 5 * q, y - 7 * q], [x + 6 * q, y - 7.5 * q], [x + 9.5 * q, y], [x + 5 * q, y + 7 * q], [x - 5 * q, y + 6.5 * q]], true, 3);
        g.fillStyle = rgba(o.skinL, 0.45); path(g, sc); g.fill(); pool(g, x - 2, y - 2, 6, 4, '#fff6e0', 0.35);
        g.strokeStyle = rgba(o.skinD, 0.4); g.lineWidth = 1.1; path(g, sc); g.stroke(); } }
    // soft folds at the ankle
    for (let k = 0; k < 2; k++) pen(g, [[cx - hw * 0.8, bot - 20 - k * 8], [cx, bot - 23 - k * 8], [cx + hw * 0.7, bot - 20 - k * 8]], { w: 1.2, a: 0.3, seed: seed + 3 + k, f: 1 });
    g.restore();
    form(g, sh, { shadow: o.shadow, sa: far ? 0.5 : 0.36, sw: 18, light: far ? 0 : 0.25 });
    if (far) { g.save(); path(g, sh); g.clip(); g.fillStyle = rgba(o.shadow, 0.3); g.fillRect(cx - w, top - 10, 2 * w, bot - top + 20); g.restore(); }
    // toenails at the front of the foot
    for (let k = 0; k < 3; k++) { const x = cx - hw * 0.95 + k * hw * 0.48, y = bot - 3.5 + k * 0.4;
      const nl = smooth([[x - 5, y - 4], [x + 1, y - 5.5], [x + 5, y - 2], [x + 3, y + 3], [x - 4, y + 3]], true, 3);
      g.fillStyle = far ? '#cfc2a0' : '#efe6cc'; path(g, nl); g.fill(); pen(g, nl, { closed: true, w: 1.1, a: 0.6, seed: seed + k }); }
    pen(g, sh.slice(0, Math.floor(sh.length * 0.98)), { w: 2.2, a: far ? 0.6 : 0.78, seed: seed + 31 + Math.round(cx), f: 2 });
    return sh;
  }
  // where things sit (screen, facing left)
  const rimY = (X, near = 1) => { const xi = X / A, zc = zcut(X), Y = near * B * Math.sqrt(Math.max(0, 1 - xi * xi - (zc / C) ** 2)); return proj(X, Y, zc)[1]; };
  const LEGS = { foreFar: [-A * 0.5, 0.0, 38], hindFar: [A * 0.62, 0, 36], foreNear: [-A * 0.46, 1, 50], hindNear: [A * 0.5, 1, 48] };
  const NECK0 = (() => { const X = -A * 0.9; return [X + 6, rimY(X, 0.2) - 10]; })();

  const HS = 1.12;
  function headPose(st) {
    const tuck = st.tuck || 0, slp = st.sleepy || 0;
    const H = L2([NECK0[0] - 66, NECK0[1] - 52], [NECK0[0] - 22, NECK0[1] - 4], ease(tuck));
    return { H: [H[0], H[1] + 10 * slp], tilt: -0.08 * slp + 0.05 * (st.surprise || 0) + 0.04 * (st.happy || 0) };
  }
  // ---- the head (head-local, facing left, about 112 x 92)
  const SKULL = smooth([[-75, 6], [-72, -10], [-61, -29], [-42, -46], [-16, -55], [12, -52], [34, -40], [47, -18], [47, 8], [35, 28], [10, 40], [-22, 41], [-48, 34], [-66, 22]], true, 6);
  const headF = field(res, o.headC, seed * 10 + 21, mix(o.headC, '#000000', 0.35), { count: 500, len: 4, ha: 0.2, dir: () => 0.6, R: 120 });
  const jawF = field(res, o.jawC, seed * 10 + 25, mix(o.jawC, '#000000', 0.25), { count: 200, len: 4, ha: 0.14, R: 120 });
  const PLATES = [[[-36, -44], [-20, -52], [-6, -46], [-14, -34], [-30, -33]], [[-6, -46], [12, -49], [26, -38], [12, -30], [-4, -34]], [[-52, -30], [-38, -42], [-28, -32], [-38, -22], [-50, -20]],
    [[12, -30], [26, -38], [38, -24], [30, -12], [16, -18]]];
  function head(g, st) {
    const hap = st.happy || 0, sur = st.surprise || 0, slp = st.sleepy || 0, m = clamp(st.mouth || 0);
    const sm = clamp(0.5 + 0.5 * hap - 0.5 * sur), cx = -8 + 4 * hap, cyy = 11 - 7 * sm;
    const lip = [[-68, 11], [-54, 16 + 2 * sm], [-36, 18 + 2.5 * sm], [-20, 16 + sm], [cx, cyy]];
    fillWith(g, SKULL, headF, 0, 0);
    g.save(); path(g, SKULL); g.clip();
    // the pale lower jaw and throat, under the long mouth line (the beaky two-tone of a tortoise face)
    g.save(); path(g, smooth(lip.concat([[cx + 10, cyy + 2], [30, 14], [60, 30], [60, 80], [-90, 80], [-90, 12]]), true, 3)); g.clip(); drawSprite(g, jawF); g.restore();
    // the horn of the beak at the snout
    g.save(); path(g, smooth([[-90, -30], [-62, -22], [-56, -6], [-58, 10], [-90, 30]], true, 4)); g.clip(); pool(g, -70, 0, 22, 20, o.jawC, 0.55); g.restore();
    pool(g, -22, -36, 50, 22, '#fff4dc', 0.45);                         // light on the brow (upper left)
    // crown plates: little scutes, darker edges and lighter middles (an echo of the shell)
    for (const pl of PLATES) { const sc = smooth(pl, true, 3), b = bbox(sc);
      g.fillStyle = rgba(mix(o.headC, '#000000', 0.15), 0.35); path(g, sc); g.fill(); pool(g, b.x0 + b.w * 0.45, b.y0 + b.h * 0.45, b.w * 0.4, b.h * 0.35, o.skinL, 0.55);
      g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 1.2; path(g, sc); g.stroke(); }
    pool(g, -22, 20, 15 * (1 + 0.2 * hap), 9, o.blush, 0.6 + 0.15 * hap);          // rosy cheek
    g.restore();
    shadeEdge(g, SKULL, { color: o.shadow, alpha: 0.36, width: 22, dx: -8, dy: -10 });
    shadeEdge(g, SKULL, { color: o.shadow, alpha: 0.22, width: 5, dx: 0, dy: 0 });
    pen(g, [[-60, -20], [-56, -8], [-58, 6]], { w: 1.3, a: 0.32, seed: 46, f: 1 });                     // the edge of the beak
    // the mouth line: long and soft, curling up at the corner (big smile: further and deeper)
    if (m > 0.03 || sur > 0.3) { // open: a dark wedge under the upper lip, a pink tongue
      const k = Math.max(m, sur * 0.45), low = sur > m ? [[-62, 16], [-54, 22 + 10 * k], [-44, 23 + 12 * k], [-34, 19]] : [[-66, 13], [-52, 20 + 12 * k], [-36, 22 + 13 * k], [-20, 20 + 5 * k], [-16, 15]];
      const up = sur > m ? [[-62, 15], [-54, 14], [-44, 14], [-34, 18]] : lip.slice(0, 4).concat([[-16, 15]]);
      const mo = smooth(up.concat(low.slice().reverse()), true, 4);
      g.fillStyle = '#5c2622'; path(g, mo); g.fill();
      g.save(); path(g, mo); g.clip(); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(-40, 22 + 12 * k, 16, 6 + 4 * k, 0, 0, TAU); g.fill(); g.restore();
      pen(g, mo, { closed: true, w: 1.8, a: 0.75, seed: 41 });
      if (sur <= m) pen(g, [[-16, 15], [cx, cyy]], { w: 1.8, a: 0.7 });
    } else pen(g, lip, { w: 2.3, a: 0.85, seed: 42, weight: (t) => 0.5 + 0.6 * Math.sin(Math.PI * t) });
    pen(g, [[cx + 2, cyy + 4], [cx + 9, cyy + 12], [cx + 12, cyy + 24]], { w: 1.5, a: 0.4, seed: 43 });   // the jaw line
    pen(g, [[cx + 4, cyy - 6], [cx + 9, cyy - 1]], { w: 1.2, a: 0.35, seed: 47 });                       // a smile crease
    // nostrils
    g.fillStyle = rgba(INK, 0.7); for (const [x, y] of [[-67, -7], [-60, -9.5]]) { g.beginPath(); g.ellipse(x, y, 1.8, 1.3, -0.3, 0, TAU); g.fill(); }
    // eyes: buttons under heavy, kind lids (closed: sleepy; crescents: smiling)
    const es = { open: 1 - slp, big: sur, happy: hap };
    eye(g, -39, -15, 12.5, es, { lid: 0.24, lidC: o.headC, lidS: o.skinD, hiY: 0.02 });
    eye(g, -3, -13, 12.5, es, { lid: 0.24, lidC: o.headC, lidS: o.skinD, hiY: 0.02 });
    if (hap < 0.5) pen(g, [[-26, 2], [-12, 5], [0, 1]], { w: 1.2, a: 0.3, seed: 44, f: 1 });            // the soft under-eye wrinkle
    pen(g, SKULL, { closed: true, w: 2.5, a: 0.8, seed: 45, f: 2, weight: (t) => (0.45 + 0.7 * Math.max(0, Math.sin(t * TAU * 2 + 0.3))) * (t > 0.3 && t < 0.42 ? 0.3 : 1) });
  }
  function neck(g, st) {
    const hp = headPose(st), H = hp.H, base = NECK0;
    const pts = [[base[0] + 30, base[1] + 10], L2(base, H, 0.3), L2(base, H, 0.65), [H[0] + 20, H[1] + 10]];
    const ls = limb(pts, [80, 72, 66, 66]);
    fillWith(g, ls.shape, headF, 0, 0); g.save(); path(g, ls.shape); g.clip(); g.globalAlpha = 0.5; drawSprite(g, skinF); g.restore();
    // the paler throat underneath
    g.save(); path(g, ls.shape); g.clip(); g.translate(0, 0);
    g.save(); path(g, ls.left.concat(ls.left.map(([x, y]) => [x, y + 60]).reverse())); g.clip(); drawSprite(g, skinLF); g.restore();
    g.restore();
    form(g, ls.shape, { shadow: o.shadow, sa: 0.3, sw: 16, light: 0.2 });
    // wrinkles: soft arcs round the neck, scale dots
    const r = rng(seed + 50);
    for (let k = 0; k < 5; k++) { const u = 0.18 + k * 0.15, c = ls.line[Math.floor(u * (ls.line.length - 1))], c2 = ls.line[Math.min(ls.line.length - 1, Math.floor(u * (ls.line.length - 1)) + 2)];
      const dx = c2[0] - c[0], dy = c2[1] - c[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = 24;
      pen(g, [[c[0] - nx * w, c[1] - ny * w], [c[0] + dx / d * 4, c[1] + dy / d * 4 + 2], [c[0] + nx * w * 0.8, c[1] + ny * w * 0.8]], { w: 1.4, a: 0.42, seed: seed + 60 + k, f: 1, ph: -1.2 }); }
    g.fillStyle = rgba(o.skinD, 0.45); for (let k = 0; k < 26; k++) { const q = ls.line[Math.floor(r() * ls.line.length)]; g.beginPath(); g.arc(q[0] + r.range(-18, 18), q[1] + r.range(-20, 6), r.range(1, 2), 0, TAU); g.fill(); }
    pen(g, ls.right, { w: 2.2, a: 0.75, seed: seed + 70, f: 1.5 }); pen(g, ls.left, { w: 2, a: 0.7, seed: seed + 71, f: 1.5 });
    return ls;
  }
  function drawHead(g, st = {}) { // with a short wrinkled neck behind it
    const ls = limb([[16, 18], [40, 40], [52, 56]], [62, 66, 66]); fillWith(g, ls.shape, headF); form(g, ls.shape, { shadow: o.shadow, sa: 0.3, sw: 14, light: 0 });
    for (let k = 0; k < 2; k++) pen(g, [[42 + k * 12, 18 + k * 10], [36 + k * 12, 36 + k * 10], [24 + k * 12, 52 + k * 10]], { w: 1.3, a: 0.4, seed: 90 + k, f: 1 });
    pen(g, ls.right, { w: 2.1, a: 0.7, f: 1.5 }); pen(g, ls.left, { w: 2, a: 0.7, f: 1.5 });
    head(g, st); }
  function scarf(g, ls) {
    const [c1, c2, c3] = o.scarf, n = ls.line.length, i0 = Math.floor(n * 0.2), c = ls.line[i0], c2p = ls.line[i0 + 3];
    const dx = c2p[0] - c[0], dy = c2p[1] - c[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, px = -uy, py = ux, hw = 40, bw = 30;
    // the band round the neck (stripes along the neck, i.e. across the knitted length)
    const P = (a, b) => [c[0] + px * a + ux * b, c[1] + py * a + uy * b];
    const band = smooth([P(-hw - 2, -bw / 2), P(0, -bw / 2 - 6), P(hw + 2, -bw / 2), P(hw + 6, 0), P(hw + 2, bw / 2), P(0, bw / 2 + 6), P(-hw - 2, bw / 2), P(-hw - 6, 0)], true, 5);
    // the end hanging down in front, swinging a little
    const top = P(-hw * 0.55, 4), tl = ribbonPts([top, [top[0] - 10, top[1] + 30], [top[0] - 6, top[1] + 62], [top[0] - 14, top[1] + 86]], 30, 26);
    const knit = (sh, ang, step) => { wash(g, sh, { color: c2, opacity: 0.97, under: PAPER, seed: seed + 80, edge: 0.4 });
      g.save(); path(g, sh); g.clip(); const b = bbox(sh), cxx = (b.x0 + b.x1) / 2, cyy = (b.y0 + b.y1) / 2; g.translate(cxx, cyy); g.rotate(ang);
      for (let k = -10; k <= 10; k++) { g.fillStyle = rgba(k % 3 === 0 ? c3 : c1, 0.9); g.fillRect(-200, k * step - step * 0.32, 400, step * (k % 3 === 0 ? 0.3 : 0.55)); }
      g.strokeStyle = rgba('#000000', 0.1); g.lineWidth = 1; for (let yy = -100; yy < 100; yy += 5) for (let xx = -100; xx < 100; xx += 6) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 3, yy + 3); g.lineTo(xx + 6, yy); g.stroke(); }
      g.restore(); form(g, sh, { shadow: '#2e3a4a', sa: 0.35, sw: 12, light: 0.35 }); pen(g, sh, { closed: true, w: 2, a: 0.75, seed: seed + 81 }); };
    knit(tl, 0, 15); knit(band, Math.atan2(uy, ux), 12);
    for (let k = 0; k < 6; k++) { const q = [top[0] - 26 + k * 5, top[1] + 84]; pen(g, [q, [q[0] - 1, q[1] + 9]], { w: 2.4, a: 0.65, seed: seed + 90 + k }); }
  }
  function daisy(g) {
    const X = -A * 0.05, top = proj(X, -B * 0.05, C * 0.985)[1];
    pen(g, [[X + 6, top + 4], [X + 4, top - 10], [X - 2, top - 26]], { w: 2.4, a: 0.7, f: 1 });
    g.fillStyle = '#7c9a46'; g.beginPath(); g.ellipse(X + 10, top - 10, 9, 4, -0.5, 0, TAU); g.fill();
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.save(); g.translate(X - 2, top - 30); g.rotate(a); g.fillStyle = '#fbf6ea'; g.beginPath(); g.ellipse(9, 0, 8, 3.6, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 0.9; g.stroke(); g.restore(); }
    pool(g, X - 2, top - 30, 7, 7, '#e8b030', 1); g.fillStyle = '#e8b030'; g.beginPath(); g.arc(X - 2, top - 30, 4.5, 0, TAU); g.fill();
  }
  function draw(g, st = {}) {
    g.save(); g.scale(o.k, o.k); drawIn(g, st); g.restore();
  }
  function drawIn(g, st) {
    const lg = (k) => { const [X, near, w] = LEGS[k], top = rimY(X, near ? 0.75 : -0.2) - 16; return leg(g, X + (near ? 0 : 14), top, near ? 0 : -9, w, !near); };
    lg('hindFar'); lg('foreFar');
    // the little pointed tail
    { const X = A * 0.98, y = rimY(X, 0.3) + 2, tl = smooth([[X - 14, y - 12], [X + 18, y + 4], [X + 22, y + 9], [X - 6, y + 10]], true, 4); fillWith(g, tl, skinF); form(g, tl, { shadow: o.shadow, light: 0 }); pen(g, tl, { closed: true, w: 1.8, a: 0.7 }); }
    // the underside: a dark plastron edge between the legs
    { const pl = smooth([[-A * 0.8, rimY(-A * 0.8) - 10], [0, rimY(0) - 6], [A * 0.8, rimY(A * 0.8) - 10], [A * 0.7, rimY(A * 0.7) + 8], [0, rimY(0) + 10], [-A * 0.7, rimY(-A * 0.7) + 8]], true, 5);
      wash(g, pl, { color: mix(o.rimRing, '#000000', 0.25), opacity: 0.95, under: PAPER, seed: seed + 5 }); }
    lg('hindNear');
    const NL = neck(g, st);
    lg('foreNear');
    drawSprite(g, shell.spr);
    pen(g, shell.out, { closed: true, w: 2.8, a: 0.82, seed: seed + 9, f: 4 });
    if (o.daisy) daisy(g);
    if (o.scarf) scarf(g, NL);
    const hp = headPose(st); g.save(); g.translate(hp.H[0], hp.H[1]); g.rotate(hp.tilt); g.scale(HS, HS); head(g, st); g.restore();
  }
  function shadow(g) { pool(g, -20, 2, A * 1.4 * o.k, 22, '#5a4630', 0.38); pool(g, -20, 0, A * 1.0 * o.k, 10, '#4a3622', 0.3); }
  const headAt = (st = {}) => { const H = headPose(st).H; return [o.k * H[0], o.k * H[1]]; };
  return { draw, drawHead, shadow, headAt, R: 60, height: -(by - ry) };
}

// =====================================================================================================  THE HARE
export const HARE2 = {
  A: { key: 'A', name: 'A  Golden Sprinter: lanky, natural',
    fur: '#c98f50', light: '#ecc088', dark: '#8c5a30', tip: '#2f221b', cream: '#f8eed9', earIn: '#f1bfae', nose: '#df8a86', shadow: '#76401f', blush: '#ee8c84',
    hatch: '#7a4520', earLen: 222, earW: 68, headK: 1.06, ruff: 0.8, chub: 0, flop: 0, scarf: null },
  B: { key: 'B', name: 'B  Cheeky Plush: fluffy, a red neckerchief',
    fur: '#c47c46', light: '#eab07a', dark: '#87502a', tip: '#2f221b', cream: '#f8eed9', earIn: '#f3c2b2', nose: '#e08c88', shadow: '#723c1c', blush: '#ef8a82',
    hatch: '#74401c', earLen: 192, earW: 78, headK: 1.22, ruff: 1.4, chub: 1, flop: 1, scarf: ['#c9503e', '#f4e6cc'] },
};

export function makeHare2(o, res = 2, seed = 7) {
  const s = (n) => seed * 100 + n, C = o.chub;
  const furF = field(res, o.fur, s(1), o.hatch, { count: 2200, len: 8, ha: 0.32, dir: () => 0.35, blooms: [o.light, o.dark], R: 340 });
  const creamF = field(res, o.cream, s(5), '#c9b294', { count: 500, len: 6, ha: 0.22, dir: () => Math.PI * 0.5, R: 260 });
  const earInF = field(res, o.earIn, s(9), '#c99a8a', { count: 120, len: 6, ha: 0.18, R: 200 });
  const darkF = field(res, o.dark, s(13), mix(o.dark, '#000000', 0.3), { count: 600, len: 7, ha: 0.3, dir: () => 0.35, R: 200 });

  // ---------------- the head (head-local; facing left; cranium ~ 160 x 145)
  const CR = ellipse(6, -4, 74 + 4 * C, 70 + 3 * C, 40, -0.06), MZ = ellipse(-50, 24, 38, 30, 30, -0.12);
  const JAW = [[60, 38], [38, 58], [2, 68], [-30, 62]];
  // an explicit outline: a long soft muzzle in front of a round cranium, full cheeks behind
  const fz = 1 + 0.5 * C;
  const HEAD = smooth([[-90, 10], [-88, -4], [-78, -16], [-64, -32], [-44, -54], [-16, -70], [18, -73 - 3 * C], [50, -60], [74, -36], [84 + 3 * C, -6], [83 + 3 * C, 16],
    [86 + 3 * fz, 30], [82 + 3 * fz, 44], [70 + 2 * fz, 56 + 2 * fz], [52, 66 + 3 * fz], [30, 72 + 3 * fz], [6, 74 + 2 * fz], [-18, 70 + fz], [-38, 62], [-56, 54], [-72, 40], [-86, 26]], true, 6);
  const MASK = smooth([[130, 30], [84, 24], [76, 32], [50, 36], [30, 32], [8, 24], [-16, 17], [-36, 13], [-54, 10], [-72, 10], [-140, 8]], false, 4).concat([[-140, 160], [130, 160]]);
  const N = [-77, 3];   // the nose
  function ear(g, side, st) {
    const near = side > 0, sur = st.surprise || 0, slp = st.sleepy || 0, hap = st.happy || 0;
    const base = near ? [26, -44] : [-12, -50];
    let a = -Math.PI / 2 + (near ? 0.26 : -0.04);
    a += (near ? -0.18 : -0.1) * sur + (near ? 0.95 : 0.78) * slp + 0.12 * hap;
    const L = o.earLen * (1 + 0.07 * sur) * (near ? 1 : 0.96), Wd = o.earW * (near ? 1 : 0.86);
    const flop = o.flop * (near ? 1 : 0) * (1 - sur) * (1 - slp);
    const cl = [], n = 16;
    let p = base.slice(), ang = a;
    for (let i = 0; i <= n; i++) { const t = i / n; cl.push(p.slice()); const bend = (near ? 0.07 : -0.05) + (t > 0.56 ? flop * -0.62 : 0);
      ang += bend * (1 / n) * 6; p = [p[0] + Math.cos(ang) * L / n, p[1] + Math.sin(ang) * L / n]; }
    const prof = (t) => t < 0.14 ? lerp(1.32, 0.9, ease(t / 0.14)) : t < 0.45 ? lerp(0.9, 1, Math.sin(((t - 0.14) / 0.31) * Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** 2.4));
    const Lf = [], Rt = [];
    for (let i = 0; i <= n; i++) { const t = i / n, q = cl[i], q2 = cl[Math.min(n, i + 1)], q1 = cl[Math.max(0, i - 1)], dx = q2[0] - q1[0], dy = q2[1] - q1[1], d = Math.hypot(dx, dy) || 1, w = Wd / 2 * prof(t);
      Lf.push([q[0] + dy / d * w, q[1] - dx / d * w]); Rt.push([q[0] - dy / d * w, q[1] + dx / d * w]); }
    const shape = smooth(Lf.concat(Rt.slice().reverse()), true, 3);
    fillWith(g, shape, furF, 0, 0); if (!near) glaze(g, shape, cl[8][0], cl[8][1], 30, 120, o.dark, 0.6);
    g.save(); path(g, shape); g.clip();
    if (near) { // the pink inside, with a cream fringe of hair along its edges
      const In = [], Ir = []; for (let i = 2; i <= n - 2; i++) { const t = i / n, k = 0.6 * prof(t); In.push(L2(cl[i], Lf[i], k * 0.95)); Ir.push(L2(cl[i], Rt[i], k * 0.7)); }
      const inner = smooth(In.concat(Ir.slice().reverse()), true, 3);
      fillWith(g, inner, earInF, base[0], base[1]); shadeEdge(g, inner, { color: '#b86a5a', alpha: 0.3, width: 10, dx: 3, dy: 0 });
      furEdge(g, inner, { color: o.cream, count: 50, len: 7, width: 1.6, alpha: 0.85, seed: s(20) });
      pool(g, cl[4][0], cl[4][1], 18, 30, '#d98f80', 0.25);
    }
    // the black tip, soft-edged
    const tb = cl[Math.round(n * 0.8)], te = cl[n], tq = L2(tb, te, 0.45), gr = g.createLinearGradient(tb[0], tb[1], tq[0], tq[1]);
    gr.addColorStop(0, rgba(o.tip, 0)); gr.addColorStop(1, rgba(o.tip, 0.85)); g.fillStyle = gr; g.fillRect(-600, -900, 1200, 1200);
    g.restore();
    form(g, shape, { shadow: o.shadow, sa: near ? 0.3 : 0.45, sw: 14, sdx: near ? -5 : -3, light: near ? 0.25 : 0 });
    furEdge(g, shape, { color: o.fur, count: 80, len: 8, width: 1.5, alpha: 0.7, seed: s(21 + side), skip: (x, y) => Math.hypot(x - base[0], y - base[1]) < L * 0.2 });
    if (near) furEdge(g, shape, { color: o.cream, count: 30, len: 7, width: 1.5, alpha: 0.7, seed: s(24), skip: (x, y) => Math.hypot(x - base[0], y - base[1]) < L * 0.25 });
    const k0 = Math.floor(shape.length * 0.13), k1 = Math.floor(shape.length * 0.87);
    pen(g, shape.slice(k0, k1), { w: 2.2, a: 0.75, seed: s(22 + side), f: 2, weight: (t) => Math.min(1, t * 5, (1 - t) * 5) * (0.5 + 0.5 * Math.sin(t * TAU * 2 + 1)) });
    return { shape, base, cl, L };
  }
  function earGeo(side, st) { const near = side > 0, sur = st.surprise || 0, slp = st.sleepy || 0, hap = st.happy || 0, base = near ? [26, -44] : [-12, -50];
    let a = -Math.PI / 2 + (near ? 0.26 : -0.04) + (near ? -0.18 : -0.1) * sur + (near ? 0.95 : 0.78) * slp + 0.12 * hap; const L = o.earLen * (1 + 0.07 * sur) * (near ? 1 : 0.96), cl = []; let p = base.slice();
    for (let i = 0; i <= 16; i++) { cl.push(p.slice()); a += (near ? 0.07 : -0.05) * 6 / 16; p = [p[0] + Math.cos(a) * L / 16, p[1] + Math.sin(a) * L / 16]; } return { base, cl, L }; }
  // the root of an ear, painted again over the head so the ear grows out of the skull fur (no seam, no outline)
  function earRoot(g, E) {
    const up = E.cl[Math.round(E.cl.length * 0.3)];
    faded(g, up, E.base, (q) => { q.save(); path(q, E.shape); q.clip(); q.globalAlpha = 1; drawSprite(q, furF); q.restore(); });
    furEdge(g, E.shape, { color: o.fur, count: 20, len: 9, width: 1.6, alpha: 0.6, seed: s(26), skip: (x, y) => Math.hypot(x - E.base[0], y - E.base[1]) > E.L * 0.3 });
  }
  function head(g, st = {}) {
    const hap = st.happy || 0, sur = st.surprise || 0, slp = st.sleepy || 0, m = clamp(st.mouth || 0);
    ear(g, -1, st); ear(g, 1, st);   // behind the head first; again below, fading in over the skull fur
    // the head: fur, the cream lower face, eye rings, light on the brow, rosy cheeks
    fillWith(g, HEAD, furF, 0, 0);
    g.save(); path(g, HEAD); g.clip();
    pool(g, 10, -52, 70, 30, o.dark, 0.3);                                   // a darker crown
    pool(g, -24, -38, 50, 26, o.light, 0.6);                                 // the light on the brow (upper left)
    g.save(); path(g, MASK); g.clip(); drawSprite(g, creamF); g.restore();
    pool(g, -56, -14, 26, 12, o.light, 0.5);                                 // light along the top of the muzzle
    pool(g, -40, 4, 20, 26, o.dark, 0.16);                                   // the side of the muzzle in shade
    for (const [x, y, k] of [[-63, 24, 1], [-86, 24, 0.6]]) pool(g, x, y, 16 * k, 13, '#ffffff', 0.5); // whisker pads
    pool(g, 26, 30, 22 * (1 + 0.15 * hap), 14, o.blush, 0.6 + 0.15 * hap);   // the rosy cheek
    g.restore();
    form(g, HEAD, { shadow: o.shadow, sa: 0.3, sw: 22, light: 0 });
    furEdge(g, HEAD, { color: o.cream, count: 90 + 40 * C, len: 11 + 3 * o.ruff, width: 2.1, alpha: 0.9, seed: s(29), skip: (x, y) => y < 24 || x < -50, inner: 0.3 });
    furEdge(g, HEAD, { color: '#d9c4a4', count: 40, len: 10, width: 1.2, alpha: 0.6, seed: s(28), skip: (x, y) => y < 24 || x < -50, inner: 0.2 });
    furEdge(g, HEAD, { color: o.fur, count: 60, len: 8, width: 1.6, alpha: 0.65, seed: s(31), skip: (x, y) => y > 12 });
    // ONE ink line round the head (broken under the chin, where the fluff is)
    pen(g, HEAD, { closed: true, w: 2.5, a: 0.8, seed: s(32), f: 2, weight: (t) => { const q = HEAD[Math.floor(t * (HEAD.length - 1))]; return (q[1] > 20 && q[0] > -40 ? (st.onBody ? 0 : 0.22) : (st.onBody && q[0] > 40 && q[1] > -10 ? 0.15 : 1)) * (0.45 + 0.7 * Math.max(0, Math.sin(t * TAU * 2 + 1))); } });
    for (const sd of [-1, 1]) { const E = earGeo(sd, st), d = [E.cl[2][0] - E.base[0], E.cl[2][1] - E.base[1]], k = Math.hypot(...d);
      faded(g, [E.base[0] - d[0] / k * 4, E.base[1] - d[1] / k * 4], E.cl[5], (q) => ear(q, sd, st)); }
    // the muzzle: a soft line where the whisker pads stand out
    pen(g, [[-70, 36], [-60, 39], [-48, 36], [-40, 28]], { w: 1.4, a: 0.35, seed: s(33) });
    // eyes: big buttons with a pale ring (a hare mark)
    const es = { open: 1 - slp, big: sur, happy: hap };
    eye(g, -31, -11, 15, es, {});
    eye(g, 17, -10, 15, es, {});
    // the nose: a soft pink heart, the split lip below it
    g.save(); g.translate(N[0], N[1]); g.fillStyle = o.nose;
    g.beginPath(); g.moveTo(-8, -4); g.bezierCurveTo(-9, -10, 9, -11, 9, -4); g.quadraticCurveTo(7, 3, 0, 6); g.quadraticCurveTo(-7, 3, -8, -4); g.fill();
    g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.3; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-2, -6, 3.4, 1.8, -0.1, 0, TAU); g.fill(); g.restore();
    const sm = clamp(0.55 + 0.45 * hap - 0.6 * sur), x0 = N[0] + 1, y0 = N[1] + 17;
    g.save(); g.lineCap = 'round';
    const open = Math.max(m, 0.55 * hap, 0.4 * sur);
    if (open > 0.04) { const w = sur > 0.5 ? 8 : 11 + 6 * hap, h = 6 + 18 * open, cy = y0 + 3 + h * 0.5;
      const mo = sur > 0.5 ? ellipse(x0 + 2, cy, w * 0.8, h * 0.6, 20) : smooth([[x0 - w * 0.5, y0 + 1], [x0 + w * 0.5, y0 + 2], [x0 + w * 1.5, y0 - 1 - 3 * sm], [x0 + w * 1.2, cy + h * 0.15], [x0 + w * 0.4, y0 + 2 + h], [x0 - w * 0.5, cy + h * 0.2]], true, 4);
      g.fillStyle = '#5c2622'; path(g, mo); g.fill();
      g.save(); path(g, mo); g.clip(); g.fillStyle = '#e08a80'; g.beginPath(); g.ellipse(x0 + 4, y0 + 2 + h * 0.95, w * 1.1, h * 0.5, 0, 0, TAU); g.fill();
      // two little buck teeth
      g.fillStyle = '#fbf6ea'; g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 0.7;
      for (const tx of [x0 - 3.4, x0 + 0.4]) { g.beginPath(); g.roundRect(tx, y0 - 2, 3.6, 4.5 + 1.5 * open, [0, 0, 1.5, 1.5]); g.fill(); g.stroke(); }
      g.restore(); pen(g, mo, { closed: true, w: 1.5, a: 0.7, seed: s(34) });
    }
    g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.1;
    g.beginPath(); g.moveTo(N[0], N[1] + 6); g.lineTo(x0, y0); g.stroke();                                  // the split
    if (!(open > 0.04 && sur > 0.5)) {
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 10, y0 + 6 + 3 * sm, x0 + 20 + 4 * sm, y0 - 1 - 4 * sm); g.stroke();      // near lip, curling up
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 - 5, y0 + 4, x0 - 9, y0 + 1 - sm); g.stroke(); }                        // far lip
    g.restore();
    // whisker dots and a few fine whiskers
    g.fillStyle = rgba(INK, 0.45); for (const [x, y] of [[-66, 19], [-58, 22], [-64, 27], [-56, 29]]) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
    for (const [a, b] of [[[-88, 18], [-124, 8]], [[-89, 23], [-128, 22]], [[-87, 28], [-122, 36]]]) pen(g, [a, L2(a, b, 0.5), b], { w: 1.1, a: 0.45, seed: s(35), weight: (t) => 1 - t * 0.85 });
    for (const [a, b] of [[[-48, 22], [-12, 16]], [[-48, 28], [-14, 32]]]) pen(g, [a, L2(a, b, 0.5), b], { w: 1, a: 0.3, seed: s(36), weight: (t) => 1 - t * 0.85 });
  }

  // ---------------- the body (sitting tall, facing left)
  const KY = 1 - 0.2 * C, cx = (x) => x * (1 + 0.06 * C), cp = ([x, y]) => [cx(x), y * KY];
  const BODY = smooth([[-48, -238], [-72, -200], [-80 - 8 * C, -150], [-68 - 8 * C, -104], [-44, -70], [0, -48], [50, -34], [92, -32], [116, -60], [120, -104], [106, -152], [76, -196], [36, -228], [-6, -248]].map(cp), true, 6);
  const HC = cp([46, -88]), HR = [66 + 8 * C, 62 + 4 * C];
  const FOOT = smooth([[120, -34], [100, -42], [64, -32], [20, -27], [-24, -25], [-46, -21], [-56, -11], [-52, -1], [-30, 2], [40, 2], [104, 1], [124, -12]].map(([x, y]) => [cx(x), y]), true, 4);
  function foreleg(g, near) {
    const dx = near ? 0 : 24, pts = [[-30 + dx, -196 * KY], [-40 + dx, -120 * KY], [-50 + dx, -46], [-58 + dx, -12]];
    const ls = limb(pts, [74 + 8 * C, 46 + 8 * C, 36 + 6 * C, 32 + 6 * C]);
    const top = ls.line[0], mid = ls.line[Math.floor(ls.line.length * 0.42)];
    faded(g, top, mid, (q) => {
      fillWith(q, ls.shape, furF, 0, -120); if (!near) { q.save(); path(q, ls.shape); q.clip(); q.fillStyle = rgba(o.shadow, 0.35); q.fillRect(-200, -400, 400, 420); q.restore(); }
      q.save(); path(q, ls.shape); q.clip(); pool(q, ls.line[0][0] - 22, -110 * KY, 26, 90, o.cream, near ? 0.8 : 0.35); pool(q, -54 + dx, -40, 18, 40, o.cream, near ? 0.7 : 0.3); q.restore(); // cream down the front
      shadeEdge(q, ls.shape, { color: o.shadow, alpha: near ? 0.28 : 0.4, width: 12, dx: -6, dy: 0 });
      furEdge(q, ls.shape, { color: o.fur, count: 30, len: 7, width: 1.4, alpha: 0.5, seed: s(43) });
    });
    const paw = smooth([[-76 + dx, -10], [-72 + dx, -21], [-54 + dx, -24], [-40 + dx, -15], [-40 + dx, -2], [-60 + dx, 1], [-76 + dx, -2]], true, 4);
    fillWith(g, paw, creamF); form(g, paw, { shadow: o.shadow, sa: near ? 0.3 : 0.55, sw: 8, light: 0 });
    pen(g, paw, { closed: true, w: 1.8, a: near ? 0.72 : 0.55, seed: s(40) });
    for (const x of [-64, -55]) pen(g, [[x + dx, -1], [x + 1 + dx, -9]], { w: 1.2, a: 0.45 });
    const nn = ls.right.length; pen(g, ls.right.slice(Math.floor(nn * 0.45), -1), { w: 2.1, a: near ? 0.72 : 0.5, seed: s(41), f: 1.5, weight: (t) => Math.min(1, t * 3) * (0.55 + 0.45 * Math.sin(t * 5)) }); pen(g, ls.left.slice(Math.floor(nn * 0.5), -1), { w: 1.8, a: near ? 0.65 : 0.45, seed: s(42), f: 1.5, weight: (t) => Math.min(1, t * 3) * 0.8 });
  }
  // the neck: one soft bridge of fur from the back of the head down into the shoulders and chest (no outline)
  function neckBridge(g) {
    const hy = HEADP[1], sh = smooth([[HEADP[0] + 10, hy + 40], [HEADP[0] + 60, hy - 10], [HEADP[0] + 84 + 6 * C, hy + 40], [70, -200 * KY], [10, -212 * KY]], true, 6);
    fillWith(g, sh, furF, 0, -120);
    g.save(); path(g, sh); g.clip(); pool(g, 60, -220 * KY, 60, 26, o.dark, 0.3); g.restore();
    furEdge(g, sh, { color: o.fur, count: 30, len: 8, width: 1.5, alpha: 0.55, seed: s(44), skip: (x, y) => y > -200 * KY });
  }
  function body(g) {
    fillWith(g, BODY, furF, 0, -120);
    g.save(); path(g, BODY); g.clip();
    // the cream chest and belly: one soft shape down the front
    for (const [x, y, rx, ry, a] of [[-74, -214, 44, 52, 0.95], [-80, -160, 44, 56, 0.95], [-70, -108, 42, 46, 0.92], [-44, -66, 48, 30, 0.9], [-4, -46, 52, 22, 0.85], [36, -36, 40, 14, 0.6], [-62, -190, 30, 80, 0.6]])
      pool(g, x, y * KY, rx, ry, o.cream, a);
    pool(g, 30, -214 * KY, 90, 30, o.dark, 0.35);                  // the darker back
    pool(g, -10, -220 * KY, 60, 20, o.light, 0.45);                // light on the shoulders
    pool(g, HC[0] - 14, HC[1] - 40, 48, 30, o.light, 0.5);          // the round haunch catching the light
    pool(g, HC[0] + 20, HC[1] + 40, 70, 26, o.shadow, 0.35);        // and its shadow on the ground side
    pool(g, -40, -130, 30, 50, o.shadow, 0.12);
    g.restore();
    form(g, BODY, { shadow: o.shadow, sa: 0.3, sw: 24, light: 0 });
    furEdge(g, BODY, { color: o.fur, count: 90, len: 8, width: 1.5, alpha: 0.6, seed: s(50) });
    pen(g, BODY, { closed: true, w: 2.6, a: 0.75, seed: s(51), f: 3, weight: (t) => { const q = BODY[Math.floor(t * (BODY.length - 1))]; return (q[1] < -205 * KY && q[0] < 60 ? 0 : 1) * (0.4 + 0.75 * Math.max(0, Math.sin(t * TAU * 3 + 1))); } });
    // the haunch: a soft ink arc over the front of the big thigh
    const arc = []; for (let i = 0; i <= 18; i++) { const t = -1.75 - 1.3 * i / 18; arc.push([HC[0] + HR[0] * Math.cos(t), HC[1] + HR[1] * Math.sin(t)]); }
    pen(g, arc, { w: 2, a: 0.32, seed: s(52), weight: (t) => Math.sin(Math.PI * t) ** 0.7 });
    hatch(g, ellipse(HC[0], HC[1], HR[0], HR[1], 30), { color: o.hatch, count: 50, len: 9, width: 0.8, alpha: 0.35, seed: s(53), dir: (x, y) => Math.atan2(y - HC[1], x - HC[0]) + 1.5 });
  }
  function foot(g) {
    fillWith(g, FOOT, furF, 0, -120);
    g.save(); path(g, FOOT); g.clip(); g.save(); path(g, ellipse(cx(-34), -8, 34, 18, 20)); g.clip(); drawSprite(g, creamF); g.restore();
    pool(g, cx(40), 0, 90, 8, o.shadow, 0.35); g.restore();
    form(g, FOOT, { shadow: o.shadow, sa: 0.25, sw: 10, light: 0.2 });
    pen(g, FOOT, { closed: true, w: 2.2, a: 0.75, seed: s(54), f: 2, weight: (t) => (t < 0.28 ? 0.12 + t : 1) * (0.55 + 0.45 * Math.sin(t * TAU * 2)) });
    for (const x of [-46, -36]) pen(g, [[cx(x), 0], [cx(x) + 2, -11]], { w: 1.3, a: 0.45 });
  }
  function tail(g) {
    const T = [cx(122), -58], sh = smooth(hullPts(ellipse(T[0], T[1], 20, 18, 16).concat(ellipse(T[0] + 6, T[1] - 6, 16, 14, 12))), true, 3);
    fillWith(g, sh, creamF); glaze(g, sh, T[0] + 2, T[1] - 18, 22, 12, o.tip, 0.6);
    furEdge(g, sh, { color: o.cream, count: 40, len: 7, width: 2, alpha: 0.9, seed: s(56) }); pen(g, sh, { closed: true, w: 1.6, a: 0.5 });
  }
  function scarf(g) { // a little triangle kerchief on the chest, tied behind the neck
    const [c1, c2] = o.scarf, top = -184 * KY - 18 * C;
    const tri = smooth([[-100, top + 6], [-56, top - 4], [-6, top - 10], [-22, top + 22], [-58, top + 58], [-74, top + 66], [-86, top + 46]], true, 5);
    wash(g, tri, { color: c1, opacity: 0.96, under: PAPER, seed: s(60), edge: 0.45 });
    g.save(); path(g, tri); g.clip(); g.fillStyle = rgba(c2, 0.9);
    for (let yy = top - 20; yy < top + 80; yy += 13) for (let xx = -110; xx < 10; xx += 13) { g.beginPath(); g.arc(xx + (Math.round((yy - top) / 13) % 2 ? 6.5 : 0), yy, 2.4, 0, TAU); g.fill(); }
    g.restore();
    form(g, tri, { shadow: '#5a1a12', sa: 0.4, sw: 12, light: 0.35 });
    pen(g, tri, { closed: true, w: 2, a: 0.78, seed: s(61) });
    pen(g, [[-64, top + 14], [-56, top + 30], [-62, top + 44]], { w: 1.2, a: 0.35, seed: s(62) });     // a soft fold
  }
  const HEADP = [cx(-36), -312 * KY - 4 * C];
  function draw(g, st = {}) {
    foreleg(g, false); tail(g); body(g); foot(g); neckBridge(g); foreleg(g, true);
    if (o.scarf) scarf(g);
    g.save(); g.translate(HEADP[0], HEADP[1]); g.rotate(-(st.tilt || 0)); g.scale(o.headK, o.headK); head(g, { ...st, onBody: true }); g.restore();
  }
  function shadow(g) { pool(g, cx(30), 2, 160, 18, '#5a4630', 0.4); pool(g, cx(20), 0, 110, 8, '#4a3622', 0.3); }
  return { draw, drawHead: (g, st) => head(g, st), shadow, R: 80 };
}
