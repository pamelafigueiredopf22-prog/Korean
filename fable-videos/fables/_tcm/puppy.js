// The puppy: design options (a design gate, stills only; the rig is built after the owner picks).
// Same picture book as fox3 / cat3: line and wash, small solid button eyes (both always the same size), rosy cheeks,
// a one-piece mouth, one soft ink line round each form. A roly-poly pup, not a big dog: a big round head (about 40%
// of the height), a short soft muzzle, a round barrel body, short chunky legs with round paws, a little wagging tail.
//
// FACING LEFT, paws on the ground at y = 0, about 350 units to the top of the head (cat3 is ~400, a mouse ~205).
// The head is ONE sphere: every face feature is a point on it seen at the head yaw (0 = facing us, + = turned to
// the left), so the 3/4 view and the front view are the same head.
//   const p = makePuppy(PUP.A, res);  p.shadow(g); p.draw(g, st, yaw); p.drawHead(g, st, yaw)  (head centred on 0, 0)
//   st: happy (closed smiling eyes), woof (mouth open, ears up), wag (-1..1 tail angle)
import { wash, pool, smooth, ellipse, shadeEdge, glaze, furEdge, rgba, shade, tint, mix, clamp, lerp, penLine, fluffy, path, bbox, rng, sprite, drawSprite } from '../../engine/watercolor.js';

// paint into a float sprite (cached by key): the many faint wash layers round off on an 8-bit canvas and drift the
// colour, so everything is painted the way the rigs paint their parts and then stamped
const CACHE = new Map();
export function baked(g, key, box, res, fn) {
  if (!CACHE.has(key)) CACHE.set(key, sprite({ x0: box[0], y0: box[1], w: box[2] - box[0], h: box[3] - box[1] }, res, fn, { seed: 5, grain: 0.12, margin: 0.02 }));
  drawSprite(g, CACHE.get(key));
}
import { INK, buttonEye } from '../../engine/characters/kit.js';
import { smileMouth } from '../../engine/characters/rig3.js';

export const PUP = {
  A: { name: 'A  "Beagle pup"', note: 'white with a toffee saddle and long silky toffee ears, a white blaze, a white-tipped tail',
    fur: '#f6eee0', patch: '#c98a4e', ear: '#a8693a', muzzle: '#fbf6ec', nose: '#3a2620', earL: 118, earW: 56, kind: 'beagle' },
  B: { name: 'B  "Fluffy spaniel pup"', note: 'cream and fluffy all over, big wavy apricot ear-mops, a plumy tail',
    fur: '#f2e0c0', patch: '#e2b27a', ear: '#d89a5e', muzzle: '#fbf1de', nose: '#5a3a30', earL: 126, earW: 64, kind: 'spaniel' },
  C: { name: 'C  "Scruffy terrier pup"', note: 'wheaten and tufty, a soft grey saddle, folded flop ears, a little beard',
    fur: '#dcc39a', patch: '#9c948a', ear: '#b0906a', muzzle: '#efe0c4', nose: '#2e2220', earL: 54, earW: 48, kind: 'terrier' },
};

const HR = 80, HSX = 1.06;
const ink = (g, pts, o = {}) => penLine(g, pts, { closed: o.open ? false : true, color: INK, w: o.w ?? 2.4, alpha: o.a ?? 0.78, seed: o.seed ?? 7, wobble: 0.4,
  weight: (t) => 0.5 + 0.6 * Math.max(0, Math.sin(t * Math.PI * 2 * 3 + 1)) });

export function makePuppy(O, res = 2) {
  const fluffyK = O.kind === 'spaniel' ? 1 : O.kind === 'terrier' ? 0.7 : 0;
  const EARAT = O.kind === 'terrier' ? [1.1, -0.78] : [1.28, -0.45];
  // ------------------------------------------------------------ head (centred on 0, 0)
  function hp(a, e, r, yaw) { const az = yaw + a; return { x: -HSX * HR * r * Math.sin(az) * Math.cos(e), y: HR * r * Math.sin(e), z: Math.cos(az) * Math.cos(e) }; }
  const SKULL = O.kind === 'spaniel' ? fluffy(0, 0, HR * HSX * 1.02, HR * 1.0, 16, 0.06, 5)
    : O.kind === 'terrier' ? fluffy(0, 0, HR * HSX * 1.02, HR, 22, 0.08, 9) : ellipse(0, 0, HR * HSX, HR * 0.98, 40);
  function earShape(L, W) {
    if (O.kind === 'terrier') return smooth([[-W * 0.45, 0], [W * 0.5, -6], [W * 0.62, L * 0.4], [W * 0.2, L * 0.95], [-W * 0.1, L], [-W * 0.4, L * 0.6]]);
    if (O.kind === 'spaniel') return fluffy(0, L * 0.5, W * 0.55, L * 0.55, 12, 0.14, 21).map(([x, y]) => [x, Math.max(-6, y)]);
    return smooth([[-W * 0.42, 0], [W * 0.46, -6], [W * 0.56, L * 0.45], [W * 0.42, L * 0.88], [0, L], [-W * 0.42, L * 0.86], [-W * 0.52, L * 0.4]]);
  }
  function ear(g, yaw, side, st) {
    const [ea, ee] = EARAT, p = hp(side * ea, ee, 0.92, yaw), L = O.earL, W = O.earW, woof = st.woof || 0;
    const shape = earShape(L, W);
    g.save(); g.translate(p.x, p.y);
    // they hang down outside the cheeks, swinging out a little; a woof flaps them up and out
    const out = p.x < 0 ? -1 : 1;
    g.rotate(-out * (0.12 + 0.55 * woof + (O.kind === 'terrier' ? 0.75 : 0)));
    g.scale(out, 1);
    if (O.kind === 'terrier') g.translate(-6, -14);
    wash(g, shape, { color: O.ear, opacity: 0.95, under: '#f2e7d3', seed: 31 + side });
    if (fluffyK) furEdge(g, shape, { color: shade(O.ear, 0.12), count: 40, len: 6, width: 1.4, alpha: 0.6, seed: 33 });
    if (O.kind === 'spaniel') for (let k = 0; k < 4; k++) penLine(g, [[-12 + k * 8, L * 0.25], [-14 + k * 8, L * 0.5], [-10 + k * 8, L * 0.8]], { color: shade(O.ear, 0.35), w: 1, alpha: 0.4 });
    shadeEdge(g, shape, { color: shade(O.ear, 0.5), alpha: 0.3, width: 12, dx: -out * 4, dy: -6 });
    ink(g, shape, { w: 2 });
    g.restore();
  }
  function drawHeadRaw(g, st = {}, yaw = 0.55) {
    const happy = st.happy > 0.5, woof = st.woof || 0;
    // far ear (behind the skull)
    const eSides = [-1, 1].map((s) => ({ s, z: hp(s * EARAT[0], EARAT[1], 1, yaw).z }));
    for (const e of eSides) if (e.z < 0.2) ear(g, yaw, e.s, st);
    // the skull
    wash(g, SKULL, { color: O.fur, opacity: 0.96, under: '#f2e7d3', seed: 41 });
    g.save(); path(g, SKULL); g.clip();
    if (O.kind === 'beagle') { // toffee cap over the crown and round the eyes' outer sides; a white blaze down the middle
      const c = hp(0, -0.75, 0.75, yaw); pool(g, c.x, c.y - 10, 95, 55, O.patch, 0.85);
      for (const s of [-1, 1]) { const q = hp(s * 0.95, -0.15, 0.9, yaw); if (q.z > -0.3) pool(g, q.x, q.y, 34, 40, O.patch, 0.7); }
      const b = hp(0, -0.35, 1, yaw); pool(g, b.x, b.y, 13, 40, O.fur, 0.95);
    }
    if (O.kind === 'terrier') { const c = hp(0, -0.8, 0.7, yaw); pool(g, c.x, c.y - 6, 80, 40, mix(O.fur, O.patch, 0.4), 0.5); }
    if (O.kind === 'spaniel') { const c = hp(0, -0.85, 0.7, yaw); pool(g, c.x, c.y - 6, 70, 34, O.patch, 0.35); }
    const l = hp(-0.5, -0.5, 1, yaw); pool(g, l.x * 0.4 - 10, -30, 60, 46, '#fff6e6', 0.35);
    g.restore();
    shadeEdge(g, SKULL, { color: shade(O.fur, 0.55), alpha: 0.32, width: 26, dx: -8 * Math.sin(yaw) + 4, dy: -10 });
    if (fluffyK) furEdge(g, SKULL, { color: shade(O.fur, 0.08), count: 70, len: 8 * fluffyK, width: 1.6, alpha: 0.7, seed: 43 });
    ink(g, SKULL, { w: 2.4 });
    if (O.kind === 'terrier') { // tufts on the crown
      const c = hp(0, -0.92, 1, yaw); g.save(); g.strokeStyle = rgba(shade(O.fur, 0.25), 0.8); g.lineWidth = 2; g.lineCap = 'round';
      for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(c.x + k * 7, c.y + 6); g.quadraticCurveTo(c.x + k * 9, c.y - 8, c.x + k * 11 + 3, c.y - 14 - (3 - Math.abs(k)) * 2); g.stroke(); }
      g.restore();
    }
    // the muzzle: a soft round bump on the sphere, low and forward
    const mz = hp(0, 0.34, 0.86, yaw), mk = 0.82 + 0.18 * Math.cos(yaw);
    const MUZ = O.kind === 'terrier' ? fluffy(mz.x, mz.y + 4, 40 * mk, 33, 14, 0.1, 13) : ellipse(mz.x, mz.y, 40 * mk, 31, 30);
    wash(g, MUZ, { color: O.muzzle, opacity: 0.97, under: '#f2e7d3', seed: 45 });
    shadeEdge(g, MUZ, { color: shade(O.fur, 0.45), alpha: 0.25, width: 12, dy: -6, dx: 3 });
    // the near cheek outline only (the muzzle grows out of the face, it is not a stuck-on disc)
    penLine(g, MUZ.slice(Math.floor(MUZ.length * 0.05), Math.floor(MUZ.length * 0.55)), { color: INK, w: 1.6, alpha: 0.55 });
    // eyes: the same small button on both sides; the far one sits nearer the edge, never smaller
    for (const s of [-1, 1]) {
      const q = hp(s * 0.44, -0.1, 1, yaw); if (q.z < 0.12) continue;
      pool(g, q.x + (q.x < mz.x ? -4 : 4), q.y + 26, 15, 9, '#ec8a80', 0.42);
      buttonEye(g, q.x, q.y, 1, { R: 9.5, happy });
    }
    // nose and mouth
    const n = hp(0, 0.16, 1.1, yaw), nk = 0.8 + 0.2 * Math.cos(yaw);
    g.save(); g.translate(n.x, n.y); g.scale(nk, 1);
    g.fillStyle = O.nose; g.beginPath(); g.moveTo(-15, -6); g.bezierCurveTo(-14, -14, 14, -14, 15, -6); g.quadraticCurveTo(6, 9, 0, 10); g.quadraticCurveTo(-6, 9, -15, -6); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-4, -7, 5, 2.4, -0.2, 0, 7); g.fill();
    g.restore();
    const m = hp(0, 0.46, 1.0, yaw);
    penLine(g, [[n.x, n.y + 9], [m.x, m.y - 3]], { color: INK, w: 1.4, alpha: 0.6 });
    smileMouth(g, m.x, m.y, 30 * nk, clamp(woof * 0.85), 0.85, { deep: 14, lw: 1.8 });
    if (O.kind === 'terrier') { const bd = fluffy(m.x, m.y + 16, 22 * nk, 12, 10, 0.25, 17); wash(g, bd, { color: O.muzzle, opacity: 0.9, seed: 47 }); furEdge(g, bd, { color: shade(O.muzzle, 0.15), count: 20, len: 5, width: 1.2, alpha: 0.6, seed: 48 }); if (woof) smileMouth(g, m.x, m.y, 30 * nk, clamp(woof * 0.85), 0.85, { deep: 14, lw: 1.8 }); }
    // near ear (in front)
    for (const e of eSides) if (e.z >= 0.2) ear(g, yaw, e.s, st);
  }

  // ------------------------------------------------------------ the body (a 3/4 view, facing left)
  const BODY = smooth([[-74, -118], [-60, -176], [0, -198], [80, -194], [128, -162], [136, -104], [112, -64], [30, -54], [-42, -60], [-70, -84]]);
  const HAUNCH = ellipse(92, -110, 42, 46, 24);
  const legShape = (x, top, w) => smooth([[x - w / 2, top], [x + w / 2, top], [x + w / 2 + 2, -24], [x + w / 2 - 3, -8], [x - w / 2 + 3, -8], [x - w / 2 - 2, -24]]);
  const paw = (x, y) => ellipse(x - 5, y - 10, 28, 14, 20);
  const LEGS = [ // x, top, width, far?
    [-2, -86, 44, true], [116, -86, 46, true], [-40, -88, 46, false], [84, -88, 48, false],
  ];
  function leg(g, [x, top, w, far]) {
    const dy = far ? -7 : 0, col = far ? shade(O.fur, 0.12) : O.fur;
    g.save(); g.translate(0, dy);
    const L = legShape(x, top, w), P = paw(x, 0);
    wash(g, L, { color: col, opacity: 0.96, under: '#f2e7d3', seed: 51 + x });
    if (O.kind === 'beagle' && !far) glaze(g, L, x, top + 10, w, 30, O.patch, 0.0);
    shadeEdge(g, L, { color: shade(O.fur, 0.5), alpha: 0.3, width: 12, dx: 5, dy: 0 });
    if (fluffyK) furEdge(g, L, { color: shade(col, 0.08), count: 18, len: 5, width: 1.3, alpha: 0.6, seed: 52 });
    ink(g, L.slice(Math.floor(L.length * 0.12)), { open: true, w: 2 });
    wash(g, P, { color: tint(col, 0.2), opacity: 0.97, under: '#f2e7d3', seed: 53 + x });
    shadeEdge(g, P, { color: shade(O.fur, 0.5), alpha: 0.25, width: 8, dy: -4 });
    ink(g, P, { w: 2 });
    for (const t of [-8, 2]) penLine(g, [[x - 4 + t, -4], [x - 3 + t, -12]], { color: INK, w: 1.2, alpha: 0.5 });
    g.restore();
  }
  function tail(g, wag) {
    const a = -1.1 + 0.35 * wag, pts = [];
    for (let i = 0; i <= 10; i++) { const f = i / 10, ang = a - 0.5 * f; pts.push([124 + 66 * f * Math.cos(a + 0.4 * f), -150 + 66 * f * Math.sin(a + 0.4 * f)]); }
    const L = [], Rr = []; const n = pts.length;
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, w = lerp(15, 7, i / (n - 1)) * (O.kind === 'spaniel' ? 1.5 : 1); L.push([p[0] - dy / d * w, p[1] + dx / d * w]); Rr.push([p[0] + dy / d * w, p[1] - dx / d * w]); }
    const e = pts[n - 1]; const shape = smooth(L.concat([[e[0] + 6 * Math.cos(a), e[1] + 6 * Math.sin(a)]], Rr.reverse()), true, 3);
    wash(g, shape, { color: O.kind === 'spaniel' ? O.patch : O.fur, opacity: 0.96, under: '#f2e7d3', seed: 61 });
    if (O.kind === 'beagle') { g.save(); path(g, shape); g.clip(); pool(g, pts[3][0], pts[3][1], 22, 30, O.patch, 0.9); g.restore(); }
    if (fluffyK) furEdge(g, shape, { color: shade(O.patch, 0.1), count: 36, len: 7 * fluffyK, width: 1.4, alpha: 0.7, seed: 62 });
    ink(g, shape, { w: 2 });
  }
  function drawRaw(g, st = {}, yaw = 0.55) {
    for (const l of LEGS.filter((l) => l[3])) leg(g, l);
    tail(g, st.wag || 0);
    wash(g, BODY, { color: O.fur, opacity: 0.96, under: '#f2e7d3', seed: 71 });
    g.save(); path(g, BODY); g.clip();
    if (O.kind === 'beagle') { pool(g, 50, -205, 85, 40, O.patch, 0.92); pool(g, 100, -175, 40, 40, O.patch, 0.7); }
    if (O.kind === 'terrier') pool(g, 40, -200, 95, 34, O.patch, 0.6);
    if (O.kind === 'spaniel') pool(g, 60, -205, 70, 26, O.patch, 0.3);
    pool(g, -30, -110, 50, 26, O.muzzle, 0.6);
    g.restore();
    shadeEdge(g, BODY, { color: shade(O.fur, 0.55), alpha: 0.3, width: 30, dx: 6, dy: 10 });
    // the haunch: one soft form line inside the body (no bolted-on thigh)
    penLine(g, HAUNCH.slice(2, 16), { color: INK, w: 1.6, alpha: 0.4 });
    if (fluffyK) furEdge(g, BODY, { color: shade(O.fur, 0.08), count: 80, len: 8 * fluffyK, width: 1.5, alpha: 0.7, seed: 72 });
    ink(g, BODY, { w: 2.4 });
    for (const l of LEGS.filter((l) => !l[3])) leg(g, l);
    g.save(); g.translate(-56, -236); drawHeadRaw(g, st, yaw); g.restore();
  }
  const K = (n, st, yaw) => n + JSON.stringify(st) + yaw;
  return { draw: (g, st = {}, yaw = 0.55) => baked(g, O.kind + K('b', st, yaw), [-210, -360, 230, 30], res, (gg) => drawRaw(gg, st, yaw)),
    drawHead: (g, st = {}, yaw = 0) => baked(g, O.kind + K('h', st, yaw), [-170, -130, 170, 150], res, (gg) => drawHeadRaw(gg, st, yaw)), height: 320, shadow: (g) => pool(g, 30, 2, 170, 18, '#2a1e12', 0.3) };
}
