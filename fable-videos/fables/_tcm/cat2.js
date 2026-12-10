// The new cat (Marmalade, round 2): design options for a DESIGN GATE (stills only; the rig is built after the owner
// picks one). A big, heavy, sleepy ginger house cat: plush and fluffy (fur breaks the outline everywhere), a proper
// neck/shoulder line with a fluffy chest ruff (never a hanging dewlap or a bag under the chin), a round friendly face
// that is ONE form (house rule: cheek tufts are part of the head's own outline, nothing stuck on), small nose, and the
// soft crescent sleepy lids the owner liked.
//
// FACING LEFT, paws on the ground at y = 0, ~370 units to the ear tips standing (~420 sitting); a mouse is ~215.
// The head is ONE sphere: each feature is a point on it seen at the head yaw (0 = facing us, + = turned to the left)
// and pitch (+ = nose up), so every view and the yawn are the same head.
//   const c = makeCat2(CAT2.A, res)
//   c.side(g, st)    standing side view; st.stretch 0..1 bends it into the yawn-stretch (front paws pushed forward, bum up)
//   c.sit(g, st)     sitting, 3/4 view, the tail round the front paws
//   c.curl(g, st)    curled asleep (draw on drawCushion at y = -CUSHION_TOP)
//   c.head(g, st, yaw)   the head alone, centred on 0, 0
//   st (head): lid 0..1 sleepy lids, shut (asleep), squeeze 0..1 (yawn: eyes screwed shut), yawn 0..1 (mouth open),
//              pitch rad (nose up), tilt rad (2D roll), earsBack 0..1, whisk 0..1 (whiskers swept forward)
//   YAWN(u) gives the whole yawn (u 0..1) as a state: stretch, then the head goes up and back, the mouth opens tall.
import { wash, pool, smooth, ellipse, shadeEdge, furEdge, rgba, shade, tint, mix, clamp, lerp, penLine, path, rng, ribbon, hatch, blooms } from '../../engine/watercolor.js';
import { INK, buttonEye } from '../../engine/characters/kit.js';
import { baked } from './puppy.js';

const PAPER = '#f2e7d3';
export const CAT2 = {
  A: { name: 'A  "Plush Persian-ish longhair"', note: 'soft apricot ginger, long plush coat, a big cream ruff and cheek tufts, a huge plume tail, small round ears',
    key: 'A', fur: '#e8a466', deep: '#c27236', cream: '#f7e4c6', ruff: '#f9ecd6', nose: '#d88a8a', ears: 0.82, tuft: 15, cheek: 0.2, tail: 46, legs: 1, round: 1.04, stripes: 0, socks: 0 },
  B: { name: 'B  "Chunky fluffy ginger tabby"', note: 'marmalade stripes, white chest, muzzle and socks, medium-long fluffy coat, tufted ears',
    key: 'B', fur: '#e2924c', deep: '#b8622c', cream: '#fbf3e6', ruff: '#fbf1e2', nose: '#d77f78', ears: 1, tuft: 10, cheek: 0.14, tail: 36, legs: 1, round: 1, stripes: 1, socks: 1 },
  C: { name: 'C  "Round ginger loaf"', note: 'softest and roundest: a plump loaf of a cat, short plush coat, a cream bib, short legs, sleepy forever',
    key: 'C', fur: '#e9a35e', deep: '#c87c3c', cream: '#f6e2c0', ruff: '#f9eacf', nose: '#e29590', ears: 0.9, tuft: 7, cheek: 0.16, tail: 34, legs: 0.8, round: 1.14, stripes: 0.35, socks: 0 },
};

const HR = 74, HSX = 1.1;
const ink = (g, pts, o = {}) => penLine(g, pts, { closed: !o.open, color: INK, w: o.w ?? 2.3, alpha: o.a ?? 0.75, seed: o.seed ?? 7, wobble: 0.4,
  weight: (t) => 0.35 + 0.75 * Math.max(0, Math.sin(t * Math.PI * 2 * (o.f ?? 4) + 1)) });
const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const key = (u, ks) => { if (u <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (u <= ks[i][0]) { const [a, va] = ks[i - 1], [b, vb] = ks[i]; return lerp(va, vb, ease((u - a) / (b - a))); } return ks[ks.length - 1][1]; };

// one soft silhouette from several circles (a ray-cast union, its radius smoothed so the joins melt together)
function blob(circles, n = 160, sm = 4) {
  let cx = 0, cy = 0, W = 0; for (const [x, y, r] of circles) { cx += x * r * r; cy += y * r * r; W += r * r; } cx /= W; cy /= W;
  const R = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
    for (const [x, y, r] of circles) { const ox = x - cx, oy = y - cy, b = ox * dx + oy * dy, d = b * b - (ox * ox + oy * oy) + r * r; if (d >= 0) best = Math.max(best, b + Math.sqrt(d)); }
    R.push(best);
  }
  const S = R.map((_, i) => { let s = 0, w = 0; for (let k = -sm; k <= sm; k++) { const ww = 1 + sm - Math.abs(k); s += R[(i + k + n) % n] * ww; w += ww; } return s / w; });
  return S.map((r, i) => [cx + Math.cos(i / n * Math.PI * 2) * r, cy + Math.sin(i / n * Math.PI * 2) * r]);
}
// fur breaking the outline: tufted points along a closed outline, combed backward (lean), sized by amp(x, y)
function fur(pts, amp, seed, o = {}) {
  const r = rng(seed), n = pts.length, N = o.n ?? Math.round(n / 3.2), lean = o.lean ?? 0.5, out = [];
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
  // irregular locks: random widths and heights (never a regular pinking-shears edge); some lie flat
  const A = Array.from({ length: N }, () => (r() < 0.25 ? r.range(0.1, 0.35) : r.range(0.5, 1))), Wd = Array.from({ length: N }, () => r.range(0.5, 1.7));
  const tot = Wd.reduce((a, b) => a + b, 0), cum = [0]; for (const w of Wd) cum.push(cum[cum.length - 1] + w / tot);
  const ph = r();
  const M = n * 3;
  for (let j = 0; j < M; j++) {
    const t = j / M * n, i0 = Math.floor(t), f = t - i0, p = L2(pts[i0 % n], pts[(i0 + 1) % n], f);
    const a = pts[(i0 + n - 1) % n], b = pts[(i0 + 2) % n];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) { nx = -nx; ny = -ny; }
    const uu = ((j / M) + ph) % 1; let k = 0; while (k < N - 1 && cum[k + 1] <= uu) k++;
    const fr = (uu - cum[k]) / (cum[k + 1] - cum[k]), s = Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * Math.pow(fr, 0.7)), 1.3) * A[k]; // a soft lock, its tip combed over
    const h = amp(p[0], p[1], nx, ny) * s;
    out.push([p[0] + nx * h - ny * h * lean, p[1] + ny * h + nx * h * lean]);
  }
  return out;
}

export function makeCat2(O, res = 2) {
  const fk = O.tuft;
  // ------------------------------------------------------------------ the head (centred on 0, 0)
  function hp(a, e, r, yaw, pitch = 0) { const az = yaw + a, el = e - pitch; return { x: -HSX * HR * r * Math.sin(az) * Math.cos(el), y: HR * r * Math.sin(el), z: Math.cos(az) * Math.cos(el) }; }
  function headShape(st, yaw) {
    const yawn = st.yawn || 0, pitch = st.pitch || 0, n = 140, pts = [];
    const mth = hp(0, 0.4, 1, yaw, pitch);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      // round and a bit wider at the cheeks; the chin is SMALL (narrower than the cheeks): no bag under it
      const cheek = O.cheek * (Math.exp(-(((a - (Math.PI / 2 + 0.95)) / 0.42) ** 2)) + Math.exp(-(((a - (Math.PI / 2 - 0.95)) / 0.42) ** 2)));
      const chin = 0.1 * Math.exp(-(((a - Math.PI / 2) / 0.4) ** 2));
      const r = 1 + cheek - chin;
      let x = c * HR * HSX * r * O.round ** 0.3, y = s * HR * 0.95 * r;
      // the open jaw drops the bottom of the same outline under the mouth (one form, never a separate jaw)
      if (y > 0) y += yawn * 34 * Math.exp(-(((x - mth.x) / 62) ** 2)) * clamp(y / (HR * 0.6));
      pts.push([x, y]);
    }
    // tufts: big at the cheeks, small elsewhere (combed down and back)
    return fur(pts, (x, y) => { const cz = clamp((y + 5) / 40) * clamp((Math.abs(x) - 20) / 40); return 2 + fk * (0.15 + 0.7 * cz); }, 77, { n: 40, lean: 0.55 });
  }
  function ear(g, yaw, side, st) {
    const pitch = st.pitch || 0, eb = st.earsBack || 0, p = hp(side * 0.66, -0.74, 0.92, yaw, pitch * 0.3);
    const sk = 0.55 + 0.45 * Math.abs(Math.cos(yaw + side * 0.66)), H = 54 * O.ears * (1 - 0.3 * eb), Wd = 34 * O.ears;
    g.save(); g.translate(p.x, p.y + 6); g.rotate(-side * 0 + (p.x < 0 ? -1 : 1) * (0.3 + 0.55 * eb) + (st.tilt || 0) * 0); g.scale(sk, 1);
    const E = smooth([[-Wd, 10], [-Wd * 0.7, -H * 0.45], [-Wd * 0.12, -H * 0.97], [Wd * 0.12, -H * 0.97], [Wd * 0.62, -H * 0.5], [Wd, 10]], true, 6);
    const I = smooth([[-Wd * 0.62, 4], [-Wd * 0.42, -H * 0.42], [-Wd * 0.06, -H * 0.8], [Wd * 0.1, -H * 0.8], [Wd * 0.4, -H * 0.4], [Wd * 0.6, 4]], true, 6);
    wash(g, E, { color: O.fur, opacity: 0.97, under: PAPER, seed: 31 + side });
    wash(g, I, { color: '#eab0a0', opacity: 0.9, under: PAPER, seed: 33 + side });
    shadeEdge(g, I, { color: '#a8605a', alpha: 0.3, width: 10, dy: 6 });
    // fluffy ear furnishings: pale tufts curling out of the ear
    g.save(); g.lineCap = 'round';
    for (let k = -2; k <= 2; k++) { g.strokeStyle = rgba(O.cream, 0.9); g.lineWidth = 2.2; g.beginPath(); g.moveTo(k * 6, 6); g.quadraticCurveTo(k * 8, -H * 0.3, k * 5 + (k >= 0 ? 4 : -4), -H * (0.45 + 0.08 * (2 - Math.abs(k)))); g.stroke(); }
    if (O.key === 'B') { g.strokeStyle = rgba(O.deep, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -H * 0.95); g.lineTo(2, -H * 1.12); g.stroke(); }
    g.restore();
    furEdge(g, E, { color: shade(O.fur, 0.15), count: 18, len: 5, width: 1.2, alpha: 0.6, seed: 35 + side });
    ink(g, E, { w: 2 });
    g.restore();
  }
  function eye(g, x, y, w, st) {
    const R = 9.5, lid = clamp(st.lid ?? 0.75), sq = st.squeeze || 0;
    g.save(); g.translate(x, y); g.scale(w, 1); g.lineCap = 'round';
    if (sq > 0.4) { // screwed shut in the yawn: a tight crease bowing up, a little crinkle at the outer corner
      g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(-R * 1.15, 2); g.quadraticCurveTo(0, -R * 0.9 * sq, R * 1.15, 2); g.stroke();
      g.lineWidth = 1.6; g.strokeStyle = rgba(INK, 0.55); g.beginPath(); g.moveTo(-R * 0.7, 6); g.quadraticCurveTo(0, 1, R * 0.7, 6); g.stroke();
    } else if (st.shut) { // asleep: a soft closed curve
      g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-R * 1.1, -1); g.quadraticCurveTo(0, R * 0.75, R * 1.1, -1); g.stroke();
      g.lineWidth = 1.3; g.strokeStyle = rgba(INK, 0.5); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * R * 1.05, 0); g.lineTo(s * R * 1.35, 3); g.stroke(); }
    } else { // the sleepy eyes the owner liked: a soft heavy lid with a gently sagging edge -> a contented crescent
      const ry = R * 0.95, cover = clamp(lid * 0.82);
      const edge = (xx) => -ry + 2 * ry * cover * (0.6 + 0.35 * (xx / R) ** 2); // the lid ARCHES (content, relaxed); never a droop in the middle
      buttonEye(g, 0, 0, 1, { R });
      g.save(); g.beginPath(); g.ellipse(0, 0, R + 2, ry + 2.5, 0, 0, 7); g.clip();
      g.beginPath(); g.moveTo(-R - 4, -ry - 6); for (let i = 0; i <= 12; i++) { const xx = -R - 3 + (2 * R + 6) * i / 12; g.lineTo(xx, edge(xx)); } g.lineTo(R + 4, -ry - 6); g.closePath();
      g.fillStyle = mix(O.fur, O.cream, 0.45); g.fill(); g.restore();
      g.strokeStyle = rgba('#6a3a22', 0.5); g.lineWidth = 1.4; g.beginPath();
      for (let i = 0; i <= 12; i++) { const xx = -R - 1 + (2 * R + 2) * i / 12; i ? g.lineTo(xx, edge(xx)) : g.moveTo(xx, edge(xx)); } g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(-R * 0.32, Math.max(edge(-R * 0.32) + 2.6, ry * 0.05), 2.2, 0, 7); g.fill();
    }
    g.restore();
  }
  function headRaw(g, st = {}, yaw = 0.35) {
    const pitch = st.pitch || 0, yawn = st.yawn || 0, whisk = st.whisk ?? yawn;
    g.save(); g.rotate(st.tilt || 0);
    for (const s of [-1, 1]) ear(g, yaw, s, st); // both ears sit behind the one head form
    const H = headShape(st, yaw);
    wash(g, H, { color: O.fur, opacity: 0.97, under: PAPER, seed: 41 });
    g.save(); path(g, H); g.clip();
    blooms(g, H, [tint(O.fur, 0.15), shade(O.fur, 0.08), mix(O.fur, '#d89050', 0.4)], { n: 6, size: 0.3, seed: 42, alpha: 0.28 });
    const fc = hp(0, 0.22, 0.95, yaw, pitch);
    // pale lower face and cheeks (A, C) / white muzzle and chin (B): soft pools, no edges
    pool(g, fc.x, fc.y + 18 + yawn * 26, 62 + 6 * O.cheek * 40, 44 + yawn * 26, O.cream, O.key === 'B' ? 0.95 : 0.75);
    if (O.stripes) { // tabby: an M on the brow, stripes swept back over the cheeks
      const b = hp(0, -0.55, 1, yaw, pitch);
      for (let k = -2; k <= 2; k++) penLine(g, [[b.x + k * 9, b.y - 26], [b.x + k * 8, b.y - 8], [b.x + k * 6, b.y + 4 - Math.abs(k) * 3]], { color: O.deep, w: 5 * O.stripes, alpha: 0.6 * O.stripes, weight: (t) => Math.sin(Math.PI * t) });
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const q = hp(s * (1.0 + k * 0.2), 0.05 + k * 0.17, 1, yaw, pitch); if (q.z > -0.2) penLine(g, [[q.x - s * 4, q.y], [q.x + s * 22 * Math.cos(yaw), q.y - 4]], { color: O.deep, w: 5 * O.stripes, alpha: 0.55 * O.stripes, weight: (t) => Math.sin(Math.PI * t) }); }
    }
    const lt = hp(-0.3, -0.6, 0.8, yaw, pitch); pool(g, lt.x, lt.y, 46, 30, '#fff3e0', 0.3);
    g.restore();
    shadeEdge(g, H, { color: shade(O.fur, 0.5), alpha: 0.3, width: 24, dx: 6 - 8 * Math.sin(yaw), dy: -8 });
    furEdge(g, H, { color: shade(O.fur, 0.12), count: 170, len: 11 + fk * 0.3, width: 1.5, alpha: 0.75, seed: 43, inner: 0.35 });
    ink(g, H, { w: 2.1, f: 7, a: 0.55 });
    // fur strokes radiating from the nose: plush, not a smooth ball
    hatch(g, H, { color: shade(O.fur, 0.35), count: 40, len: 9, width: 1, alpha: 0.3, seed: 44, dir: (x, y) => Math.atan2(y - fc.y, x - fc.x) });
    // eyes
    for (const s of [-1, 1]) {
      const q = hp(s * 0.45, -0.12, 1, yaw, pitch); if (q.z < 0.15) continue;
      pool(g, q.x + s * 6, q.y + 24, 15, 9, '#ec8a80', 0.38);
      eye(g, q.x, q.y, 0.55 + 0.45 * q.z, st);
    }
    // nose, whisker pads, mouth
    const n = hp(0, 0.2, 1.05, yaw, pitch), nk = 0.75 + 0.25 * Math.cos(yaw);
    if (yawn > 0.05) { // the yawn: a tall oval (taller than wide), the tongue curled up at the tip, tiny fang hints at most
      const rx = (15 + 7 * yawn) * nk, ry = 6 + 29 * yawn, cy = n.y + 11 + ry;
      const MO = ellipse(n.x, cy, rx, ry, 40);
      g.save(); path(g, MO); g.fillStyle = '#7a2a34'; g.fill(); g.clip();
      const gr = g.createRadialGradient(n.x, cy - ry * 0.3, 2, n.x, cy, ry * 1.2); gr.addColorStop(0, '#4a141e'); gr.addColorStop(1, '#9a3a42'); g.fillStyle = gr; g.fillRect(n.x - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);
      // the tongue: a soft pink scoop lying in the bottom of the mouth, its tip curling up
      const ty = cy + ry * 0.25, T = smooth([[n.x - rx * 0.95, cy + ry], [n.x - rx * 0.85, ty + 2], [n.x - rx * 0.4, ty - ry * 0.1], [n.x, ty - ry * 0.32 * yawn], [n.x + rx * 0.4, ty - ry * 0.1], [n.x + rx * 0.85, ty + 2], [n.x + rx * 0.95, cy + ry]], true, 6);
      g.fillStyle = '#ec8c98'; path(g, T); g.fill();
      g.fillStyle = 'rgba(255,220,226,0.75)'; g.beginPath(); g.ellipse(n.x, ty - ry * 0.18 * yawn + 4, rx * 0.42, ry * 0.08 + 2, 0, 0, 7); g.fill(); // the curled-up tip catching the light
      penLine(g, [[n.x - rx * 0.55, ty + 1], [n.x, ty - ry * 0.32 * yawn], [n.x + rx * 0.55, ty + 1]], { color: '#b04a5a', w: 1.6, alpha: 0.8 });
      penLine(g, [[n.x, ty - ry * 0.25 * yawn + 4], [n.x, ty + ry * 0.4]], { color: '#c05a6a', w: 1.2, alpha: 0.5 });
      g.restore();
      // tiny fang hints in the top corners only
      g.fillStyle = '#fffaf0'; for (const s of [-1, 1]) { const fx = n.x + s * rx * 0.62, fy = cy - ry * 0.72; g.beginPath(); g.moveTo(fx - 3, fy - 2); g.lineTo(fx + 3, fy - 2); g.lineTo(fx + s * 0.5, fy + 5); g.closePath(); g.fill(); }
      ink(g, MO, { w: 2.2, f: 2 });
    }
    // whisker pads: two little puffs either side of the nose; in the yawn they ride up and apart
    const pads = [-1, 1].map((s) => { const q = hp(s * 0.17, 0.34, 1.02, yaw, pitch); return { s, x: q.x + s * yawn * 12 * nk, y: q.y - yawn * 4 }; });
    for (const p of pads) { const pd = ellipse(p.x, p.y, 15 * nk, 11, 20); wash(g, pd, { color: O.cream, opacity: 0.95, under: PAPER, seed: 51 + p.s }); for (let k = 0; k < 3; k++) { g.fillStyle = rgba(INK, 0.5); g.beginPath(); g.arc(p.x + p.s * (2 + k * 4) * nk, p.y - 2 + (k % 2) * 4, 1, 0, 7); g.fill(); } }
    if (yawn <= 0.05) { // closed: a small 'w' and a little chin
      const m = hp(0, 0.42, 1.0, yaw, pitch);
      penLine(g, [[n.x, n.y + 6], [m.x, m.y - 4]], { color: INK, w: 1.4, alpha: 0.6 });
      penLine(g, [[m.x - 15 * nk, m.y - 5], [m.x - 7 * nk, m.y + 4], [m.x, m.y - 3]], { color: INK, w: 1.6, alpha: 0.7 });   // a contented little smile
      penLine(g, [[m.x, m.y - 3], [m.x + 7 * nk, m.y + 4], [m.x + 15 * nk, m.y - 5]], { color: INK, w: 1.6, alpha: 0.7 });
    }
    // the small pink nose
    g.save(); g.translate(n.x, n.y); g.scale(nk, 1);
    g.fillStyle = O.nose; g.beginPath(); g.moveTo(-10, -5); g.quadraticCurveTo(0, -9, 10, -5); g.quadraticCurveTo(4, 5, 0, 6); g.quadraticCurveTo(-4, 5, -10, -5); g.fill();
    g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-3, -4, 3.5, 1.6, -0.2, 0, 7); g.fill();
    g.restore();
    // whiskers: out to the sides at rest; swept FORWARD in the yawn (toward us / toward the nose)
    for (const p of pads) for (let k = 0; k < 3; k++) {
      const a0 = 0.05 + k * 0.16 - whisk * (0.5 + k * 0.05), Lw = (58 - k * 4) * (1 - 0.3 * whisk);
      const dx = p.s * Math.cos(a0) * Lw * (1 - 0.5 * whisk) - Math.sin(yaw) * whisk * Lw * 0.55, dy = Math.sin(a0) * Lw;
      penLine(g, [[p.x + p.s * 6, p.y - 2 + k * 3], [p.x + p.s * 6 + dx * 0.55, p.y - 2 + k * 3 + dy * 0.5 - 3], [p.x + p.s * 6 + dx, p.y - 2 + k * 3 + dy]], { color: INK, w: 1.1, alpha: 0.5, weight: (t) => 1 - t * 0.8 });
    }
    g.restore();
  }

  // ------------------------------------------------------------------ the fluffy pieces shared by every pose
  const furAmp = (base, belly = 0, cy = 0) => (x, y) => base + belly * clamp((y - cy) / 60);
  function bodyForm(g, circles, o = {}) {
    const B = fur(blob(circles), furAmp(3 + fk * 0.45, fk * 0.9, o.bellyY ?? -100), o.seed ?? 71, { lean: o.lean ?? 0.6 });
    wash(g, B, { color: O.fur, opacity: 0.97, under: PAPER, seed: (o.seed ?? 71) + 1 });
    g.save(); path(g, B); g.clip();
    blooms(g, B, [tint(O.fur, 0.15), shade(O.fur, 0.1), mix(O.fur, '#d08848', 0.4)], { n: 10, size: 0.22, seed: 73, alpha: 0.3 });
    if (o.inside) o.inside(B);
    g.restore();
    shadeEdge(g, B, { color: shade(O.fur, 0.55), alpha: 0.3, width: 34, dx: 4, dy: 12 });
    // long watercolour fur strokes combed back along the coat
    hatch(g, B, { color: shade(O.fur, 0.3), count: 70 + fk * 4, len: 12 + fk * 0.6, width: 1.1, alpha: 0.32, seed: 74, dir: o.dir ?? (() => 0.35) });
    furEdge(g, B, { color: shade(O.fur, 0.12), count: 320, len: 12 + fk * 0.5, width: 1.5, alpha: 0.75, seed: 75, inner: 0.35 });
    furEdge(g, B, { color: tint(O.fur, 0.2), count: 120, len: 10 + fk * 0.4, width: 1.8, alpha: 0.6, seed: 76, inner: 0.5 });
    ink(g, B, { w: 2.2, f: 11, a: 0.55 });
    return B;
  }
  function ruff(g, cx, cy, rx, ry, seed = 81, rot = 0) { // the chest ruff: a fluffy collar of pale fur below the chin (no dewlap)
    const base = ellipse(cx, cy, rx, ry, 60, rot);
    const R = fur(base, (x, y) => 3 + fk * (0.3 + 1.3 * clamp((y - cy + ry * 0.3) / ry)), seed, { n: 22, lean: 0.35 });
    // no outline: a soft pale wash that melts into the coat, combed down and out (it is fur, not a bib)
    g.save(); g.filter = 'blur(2px)'; wash(g, R, { color: mix(O.ruff, O.fur, 0.22), opacity: 0.97, under: PAPER, seed, edge: 0.05 }); g.restore();
    g.save(); path(g, R); g.clip(); pool(g, cx, cy - ry * 0.1, rx * 0.85, ry * 0.8, O.ruff, 0.95); pool(g, cx, cy - ry * 0.25, rx * 0.5, ry * 0.45, tint(O.ruff, 0.3), 0.6); g.restore(); // pale at the heart, fur-coloured at its edge: it grows out of the coat
    hatch(g, R, { color: shade(O.ruff, 0.28), count: 46, len: 14, width: 1, alpha: 0.35, seed: seed + 1, dir: (x, y) => Math.atan2(y - cy + ry * 1.4, x - cx) });
    furEdge(g, R, { color: tint(O.ruff, 0.3), count: 60, len: 12, width: 2, alpha: 0.8, seed: seed + 2, skip: (x, y) => y < cy - ry * 0.4 });
    furEdge(g, R, { color: shade(O.ruff, 0.3), count: 40, len: 10, width: 1.1, alpha: 0.5, seed: seed + 3, skip: (x, y) => y < cy });
    return R;
  }
  function leg(g, pts, w0, w1, far, seed, sock = 0) {
    const col = far ? shade(O.fur, 0.12) : O.fur, Lg = ribbon(pts, w0, w1, 6), end = pts[pts.length - 1];
    const Lf = fur(Lg, () => 1.5 + fk * 0.25, seed, { lean: 0.7 });
    wash(g, Lf, { color: col, opacity: 0.97, under: PAPER, seed });
    if (sock) { g.save(); path(g, Lf); g.clip(); pool(g, end[0], end[1] - 6, 40, 34, O.cream, 0.97); g.restore(); }
    shadeEdge(g, Lf, { color: shade(O.fur, 0.55), alpha: 0.3, width: 12, dx: 4 });
    furEdge(g, Lf, { color: shade(col, 0.1), count: 30, len: 7, width: 1.3, alpha: 0.6, seed: seed + 1 });
    const n4 = Lf.length; ink(g, Lf.slice(Math.floor(n4 * 0.08), Math.floor(n4 * 0.44)), { open: true, w: 2, f: 3, a: 0.65 }); ink(g, Lf.slice(Math.floor(n4 * 0.56), Math.floor(n4 * 0.92)), { open: true, w: 2, f: 3, a: 0.65 });
  }
  function paw(g, x, y, far, seed, sock = 0, flat = 0) {
    const P = ellipse(x, y - 11, 25 + flat * 6, 13, 22), col = sock ? O.cream : far ? shade(O.fur, 0.1) : tint(O.fur, 0.1);
    wash(g, P, { color: col, opacity: 0.97, under: PAPER, seed });
    shadeEdge(g, P, { color: shade(O.fur, 0.5), alpha: 0.25, width: 8, dy: -4 });
    furEdge(g, P, { color: shade(col, 0.15), count: 14, len: 5, width: 1.1, alpha: 0.5, seed: seed + 1 });
    ink(g, P, { w: 1.9 });
    for (const t of [-7, 3]) penLine(g, [[x - 2 + t, y - 3], [x - 1 + t, y - 11]], { color: INK, w: 1.2, alpha: 0.5 });
  }
  function plume(line, W) {
    const c = smooth(line, false, 8), Lp = [], Rp = [], n = c.length;
    for (let i = 0; i < n; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const t = i / (n - 1), w = W * (0.5 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15) * 0.85)) / 2; Lp.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rp.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
    const e = c[n - 1], p = c[n - 2], a0 = Math.atan2(e[1] - p[1], e[0] - p[0]), wE = Math.hypot(Lp[n - 1][0] - e[0], Lp[n - 1][1] - e[1]), cap = [];
    for (let k = 1; k < 10; k++) { const a = a0 + Math.PI / 2 - k / 10 * Math.PI; cap.push([e[0] + Math.cos(a) * wE, e[1] + Math.sin(a) * wE]); }
    return Lp.concat(cap, Rp.reverse());
  }
  function tail(g, pts, w0, w1, seed) { // a big fluffy plume
    const T = fur(plume(pts, (w0 + w1) * 0.62), (x, y) => 2.5 + fk * 0.45, seed, { lean: 0.8 });
    wash(g, T, { color: O.fur, opacity: 0.97, under: PAPER, seed });
    g.save(); path(g, T); g.clip();
    if (O.stripes) for (let i = 1; i < pts.length; i++) { const p = pts[i]; pool(g, p[0], p[1], w0 * 0.55, w0 * 0.22, O.deep, 0.55 * O.stripes); }
    const e = pts[pts.length - 1]; if (O.key === 'C' || O.key === 'A') pool(g, e[0], e[1], w1 * 0.9, w1 * 0.9, tint(O.fur, 0.3), 0.5);
    g.restore();
    shadeEdge(g, T, { color: shade(O.fur, 0.5), alpha: 0.28, width: 14, dx: 3, dy: 5 });
    hatch(g, T, { color: shade(O.fur, 0.3), count: 30, len: 12, width: 1, alpha: 0.3, seed: seed + 2, dir: () => -1.2 });
    furEdge(g, T, { color: shade(O.fur, 0.12), count: 150, len: 11 + fk * 0.4, width: 1.4, alpha: 0.75, seed: seed + 1, inner: 0.35 });
    ink(g, T, { w: 2, f: 8, a: 0.55 });
  }

  // ------------------------------------------------------------------ standing side view (stretch bends it into the yawn-stretch)
  function sideRaw(g, st = {}) {
    const k = ease(st.stretch || 0), R = O.round, Lk = O.legs;
    const legY = (1 - Lk) * 34;   // a loaf's legs are shorter: the body sits lower
    const S = L2([-84, -150 + legY], [-112, -86 + legY * 0.5], k), Hh = L2([104, -152 + legY], [118, -196 + legY], k);
    const neck = L2([-118, -214 + legY], [-176, -132 + legY * 0.5], k), headC = L2([-160, -276 + legY], [-226, -186 + legY * 0.5], k);
    const circles = [[Hh[0], Hh[1], 80 * R], [lerp(S[0], Hh[0], 0.5), lerp(S[1], Hh[1], 0.5) + 6, 84 * R], [S[0], S[1], 76 * R], [neck[0], neck[1], 52], [lerp(S[0], Hh[0], 0.5), lerp(S[1], Hh[1], 0.5) + 30 * R, 64 * R]];
    // far legs
    const footF = L2([-96, 0], [-250, 0], k), footH = L2([132, 0], [150, 0], k);
    leg(g, [[S[0] + 26, S[1] + 20], L2([S[0] + 20, -60], [S[0] - 50, S[1] + 50], k), [footF[0] + 34, -14]], 42, 34, true, 91, O.socks);
    paw(g, footF[0] + 34, -6, true, 92, O.socks, k);
    leg(g, [[Hh[0] - 6, Hh[1] + 30], [Hh[0] + 30 - 4 * k, lerp(-70, -96, k)], [footH[0] - 22, -14]], 46, 34, true, 93, O.socks);
    paw(g, footH[0] - 22, -6, true, 94, O.socks);
    leg(g, [[S[0] - 6, S[1] + 10], L2([S[0] - 10, -60], [S[0] - 80, S[1] + 56], k), [footF[0], -14]], 50, 38, false, 96, O.socks);
    paw(g, footF[0], -4, false, 97, O.socks, k);
    leg(g, [[Hh[0] + 20, Hh[1] + 24], [Hh[0] + 54 - 4 * k, lerp(-66, -92, k)], [footH[0], -14]], 54, 38, false, 98, O.socks);
    paw(g, footH[0], -4, false, 99, O.socks);
    // the tail, out of the rump: a big question-mark plume (held up high in the stretch)
    const t0 = [Hh[0] + 64, Hh[1] - 26];
    tail(g, [t0, [t0[0] + 60, t0[1] - 30 - 20 * k], [t0[0] + 86, t0[1] - 100 - 30 * k], [t0[0] + 66, t0[1] - 168 - 30 * k], [t0[0] + 30, t0[1] - 190 - 30 * k]], O.tail * 0.9, O.tail * 1.1, 95);
    bodyForm(g, circles, { bellyY: lerp(-110, -100, k), inside: () => {
      if (O.stripes) for (let i = 0; i < 6; i++) { const x = lerp(S[0] + 10, Hh[0] + 40, i / 5), y = lerp(S[1], Hh[1], i / 5); penLine(g, [[x - 10, y - 90], [x + 6, y - 40], [x - 6, y + 10]], { color: O.deep, w: 14 * O.stripes, alpha: 0.42 * O.stripes, weight: (t) => Math.sin(Math.PI * t) }); }
      pool(g, S[0] - 10, S[1] + 40, 70, 40, O.cream, O.key === 'B' ? 0.95 : 0.6);   // pale chest and belly
      pool(g, lerp(S[0], Hh[0], 0.5), Hh[1] + 70, 100, 26, O.cream, 0.45);
    } });
    // (near legs were drawn before the body; see below)
    if (0) leg(g, [[S[0] - 6, S[1] + 20], L2([S[0] - 10, -60], [S[0] - 80, S[1] + 56], k), [footF[0], -14]], 46, 36, false, 96, O.socks);
    // the ruff: a fluffy collar on the chest under the chin, the head sits on a clear neck line above it
    ruff(g, neck[0] - 16 + 10 * k, neck[1] + 26 - 6 * k, 58, 46, 81, -0.3 + 0.5 * k);
    g.save(); g.translate(headC[0], headC[1]); headRaw(g, st, st.yaw ?? 0.95); g.restore();
  }
  // ------------------------------------------------------------------ sitting, 3/4 view
  function sitRaw(g, st = {}) {
    const R = O.round, Lk = O.legs;
    const circles = [[22, -106, 100 * R], [-30, -172, 76 * R], [10, -72, 104 * R], [56, -104, 90 * R], [-34, -232, 50]];
    bodyForm(g, circles, { bellyY: -30, dir: () => 1.25, inside: () => {
      if (O.stripes) for (let i = 0; i < 5; i++) { const y = -220 + i * 40; penLine(g, [[60, y - 10], [96, y + 6], [120, y + 30]], { color: O.deep, w: 14 * O.stripes, alpha: 0.42 * O.stripes, weight: (t) => Math.sin(Math.PI * t) }); }
      pool(g, -40, -150, 64, 90, O.cream, O.key === 'B' ? 0.95 : 0.55);
    } });
    penLine(g, ellipse(60, -96, 74, 70, 30).slice(16, 28), { color: INK, w: 1.7, alpha: 0.4 });   // the haunch: one soft form line
    // the front legs come straight down from the chest to two round paws (the near one in front)
    const fy = -116 + (1 - Lk) * 20;
    leg(g, [[-8, fy], [-4, -60], [0, -14]], 46, 38, true, 103, O.socks); paw(g, 2, -4, true, 104, O.socks);
    leg(g, [[-64, fy], [-66, -60], [-62, -14]], 50, 40, false, 105, O.socks); paw(g, -62, -2, false, 106, O.socks);
    tail(g, [[120, -24], [70, 4], [-10, 6], [-90, 0], [-128, -22], [-128, -54]], O.tail * 0.8, O.tail * 0.7, 107); // round the front of the paws
    ruff(g, -40, -196, 72, 58, 108, 0);
    g.save(); g.translate(-38, -278); headRaw(g, st, st.yaw ?? 0.32); g.restore();
  }
  // ------------------------------------------------------------------ curled asleep (on a cushion top at y = 0)
  function curlRaw(g, st = {}) {
    const R = O.round;
    const circles = [[20, -96, 112 * R], [-90, -74, 84 * R], [110, -80, 94 * R], [40, -52, 110 * R]];
    bodyForm(g, circles, { bellyY: 40, dir: () => -0.3, inside: () => {
      if (O.stripes) for (let i = 0; i < 6; i++) { const x = -60 + i * 40; penLine(g, [[x - 14, -200], [x + 4, -150], [x + 14, -110]], { color: O.deep, w: 14 * O.stripes, alpha: 0.42 * O.stripes, weight: (t) => Math.sin(Math.PI * t) }); }
      pool(g, 100, -140, 90, 40, tint(O.fur, 0.25), 0.4);
    } });
    paw(g, -120, -16, false, 111, O.socks); paw(g, -78, -12, false, 112, O.socks);
    tail(g, [[170, -40], [110, -6], [0, 2], [-110, 0], [-186, -16], [-214, -50]], O.tail * 0.95, O.tail * 0.8, 113);
    ruff(g, -150, -66, 56, 36, 114, 0.4);
    g.save(); g.translate(-160, -114); headRaw(g, { lid: 1, shut: 1, pitch: -0.28, tilt: -0.22, ...st }, st.yaw ?? 0.28); g.restore();
  }
  const K = (n, st) => O.key + n + JSON.stringify(st);
  return {
    side: (g, st = {}) => baked(g, K('side', st), [-420, -480, 400, 30], res, (gg) => sideRaw(gg, st)),
    sit: (g, st = {}) => baked(g, K('sit', st), [-300, -480, 260, 30], res, (gg) => sitRaw(gg, st)),
    curl: (g, st = {}) => baked(g, K('curl', st), [-330, -330, 330, 40], res, (gg) => curlRaw(gg, st)),
    head: (g, st = {}, yaw = 0.3) => baked(g, K('head' + yaw, st), [-190, -190, 190, 200], res, (gg) => headRaw(gg, st, yaw)),
    shadow: (g, w = 200) => pool(g, 0, 2, w, 20, '#2a1e12', 0.3),
  };
}

// the whole yawn as one state (u 0..1): a sleepy start, the front-leg stretch (paws forward, bum up), the head goes up
// and back with the eyes screwed shut, ears flattened a little, whiskers forward, the mouth a TALL oval with the
// tongue curled up; then it closes into a contented sleepy smile.
export function YAWN(u) {
  const op = key(u, [[0.15, 0], [0.45, 1], [0.72, 1], [0.92, 0]]);
  return {
    stretch: key(u, [[0, 0], [0.3, 1], [0.78, 1], [1, 0.1]]),
    yawn: op, squeeze: key(u, [[0.2, 0], [0.38, 1], [0.78, 1], [0.9, 0]]), pitch: 0.36 * op, tilt: 0.14 * op,
    earsBack: 0.45 * op, whisk: op, lid: 1,
  };
}
