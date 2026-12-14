// Shared painting helpers for the Dove and the Ant design gate (stills only; the rig comes after the owner picks; copied from _nws).
// Every part gets an OPAQUE base fill first, then watercolour washes, form shading, optional fur and one ink line.
import { wash, pool, smooth, ellipse, shadeEdge, furEdge, rgba, shade, tint, penLine, path, ribbon, sprite, drawSprite } from '../../engine/watercolor.js';
import { INK } from '../../engine/characters/kit.js';

// paint into a float sprite (cached by key) and stamp it: the faint wash layers would drift on an 8-bit canvas
const CACHE = new Map();
export function baked(g, key, box, res, fn) {
  if (!CACHE.has(key)) CACHE.set(key, sprite({ x0: box[0], y0: box[1], w: box[2] - box[0], h: box[3] - box[1] }, res, fn, { seed: 5, grain: 0.12, margin: 0.02 }));
  drawSprite(g, CACHE.get(key));
}
export const ink = (g, pts, o = {}) => penLine(g, pts, { closed: !o.open, color: o.color || INK, w: o.w ?? 2.2, alpha: o.a ?? 0.8, seed: o.seed ?? 7, wobble: 0.4,
  weight: o.weight || ((t) => 0.5 + 0.6 * Math.max(0, Math.sin(t * Math.PI * 6 + 1))) });

// one painted form: opaque base, wash, optional clipped detail, shading, fur, ink
export function form(g, shape, col, o = {}) {
  g.save(); g.fillStyle = o.base || tint(col, 0.25); path(g, shape); g.fill(); g.restore();
  wash(g, shape, { color: col, opacity: o.op ?? 0.92, seed: o.seed ?? 11, edge: o.edge ?? 0.3, bleed: o.bleed ?? 0.03 });
  if (o.paint) { g.save(); path(g, shape); g.clip(); o.paint(g); g.restore(); }
  if (o.sh !== 0) shadeEdge(g, shape, { color: o.shCol || shade(col, 0.55), alpha: o.sh ?? 0.3, width: o.shw ?? 22, dx: o.dx ?? 6, dy: o.dy ?? -8 });
  if (o.fur) furEdge(g, shape, { color: o.furCol || shade(col, 0.18), count: o.fur, len: o.furLen ?? 7, width: 1.4, alpha: 0.7, seed: (o.seed ?? 11) + 3 });
  if (o.ink !== false) ink(g, shape, { w: o.w ?? 2.2, color: o.inkCol, a: o.inkA, seed: (o.seed ?? 11) + 5 });
}
// a limb or tube along a centre line, with round caps
export function tube(line, w0, w1 = w0) {
  const r = ribbon(line, w0, w1), n = r.length / 2;
  const cap = (c, p, w, out) => { const a = Math.atan2(c[1] - p[1], c[0] - p[0]), pts = []; for (let k = 1; k < 8; k++) { const u = a - Math.PI / 2 + (k / 8) * Math.PI; pts.push([c[0] + Math.cos(u) * w / 2, c[1] + Math.sin(u) * w / 2]); } return out ? pts : pts.reverse(); };
  const L = r.slice(0, n), R = r.slice(n);
  const a = line[0], b = line[line.length - 1];
  return L.concat(cap(b, line[line.length - 2], w1, true), R, cap(a, line[1], w0, true));
}
export const limb = (g, line, w0, w1, col, o = {}) => form(g, tube(line, w0, w1), col, { shw: Math.min(w0, w1) * 0.8, dx: 3, dy: -3, ...o });
// a soft cloud puff with a little spiral curl inked in it
export function curlPuff(g, x, y, r, col, inkCol, o = {}) {
  const sh = ellipse(x, y, r, r * (o.ry ?? 0.9), 26);
  form(g, sh, col, { base: o.base || '#f6f7fa', sh: 0.28, shw: r * 0.6, dx: r * 0.2, dy: r * 0.25, shCol: o.shCol, inkCol, inkA: 0.7, w: 1.8, seed: o.seed });
  if (o.curl !== false) {
    const sp = []; const dir = o.dir ?? 1;
    for (let k = 0; k <= 20; k++) { const u = k / 20, rr = r * 0.62 * (1 - u * 0.8), a = (o.a0 ?? -2.2) + dir * u * Math.PI * 1.7; sp.push([x + Math.cos(a) * rr, y + 0.12 * r + Math.sin(a) * rr]); }
    penLine(g, sp, { color: inkCol, w: 1.6, alpha: 0.55, seed: 3, weight: (t) => 1 - 0.7 * t });
  }
}
export { pool, smooth, ellipse, rgba, shade, tint, INK };
