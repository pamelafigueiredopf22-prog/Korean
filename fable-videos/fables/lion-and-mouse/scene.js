// The Lion and the Mouse: scenery and environment.
//
// Pen-and-wash after the classic English storybook (broken washes with the paper showing, granulation, fine broken
// ink lines on everything). Painters draw in the page coordinates of a 1920x1080 frame; layers carry the usual camera
// margins (M, MY), and the big sets are painted at 2x (hlayer) so the camera can push in to ~2.3x and stay crisp.
// Every set is painted ONCE in its own plain colours and cached; a mood is its own painted sky plus a brushed glaze and
// a painted light pass (cast shadows, rim light, glows), not a flat tint. Per frame only cached canvases and a few
// small live things (grass, fireflies, stars, the net, flames) are drawn.
//
// Places
//   GLADE      gladeLayers(mood) -> { back, near, front, skyMask }   moods 'dusk', 'night', 'summer-night'
//              drawGlade(g, t, c, mood, o)   the lion's glade at the forest edge for one frame: the great old oak with
//                                            its roots, tall seeding grass, wildflowers, the forest behind, the sunset
//                                            (or moon) over the meadow. Hooks behind / actors / after; o.starsK,
//                                            o.starsAppear, o.moonPhase (0 new .. 0.5 full .. 1 new), o.moonK,
//                                            o.fireflies (count), o.ambient, o.breeze.
//              Spots: GLADE.lion (sleeping spot between the roots, {x, y, s} s = lion scale), GLADE.nose (where the
//              mouse runs over his nose), GLADE.mousePath (her run past, right to left, over his nose), GLADE.groundAt(x),
//              GLADE.under (the friends' spot under the tree on summer nights), GLADE.moon, GLADE.owl.
//   MEADOW RUN runParallax(mood) / drawRunParallax(g, P, c, scroll, t, o)   the mouse's run, side-on and multiplane
//              (sky, far hills, the forest edge, tall grass behind the path, the path itself with the stream, the big
//              roots and the ferns, then tall blades and seed heads streaming past in front). moods 'dusk', 'night'.
//              RUN_PAN: max, planes, groundAt(x, scroll), hopAt(scroll) (lift for a natural hop over the stream),
//              streamAt / rootsAt / fernsAt / forestAt (scrolls that bring each to page x 960), mouseS (her scale).
//              hillsLayers(mood) / drawHills(g, t, c, mood, o)   the wide "over the hills" view under the moon (2x);
//              HILLS.pathAt(u) -> {x, y, s, a} (u 0 the near left .. 1 the far forest), HILLS.forest, HILLS.moon.
//   HOME       homeLayers(mood) / drawHome(g, t, c, mood, o)   the mouse's cosy home under the oak root: round door,
//              round window (she hears the roar through it), a walnut-shell bed of thistledown, a thimble candle on a
//              cotton-reel table, shelves of seeds. moods 'evening', 'night'. o.candle 0..1, o.door 0..1 (opening),
//              o.sleeper(g) (between bed and quilt). Spots: HOME (floor, bed, pillow, window, door, table, mouseS).
//   FOREST     forestLayers(mood) / drawForest(g, t, c, mood, o)   the deep forest for the net: tall trunks in depth,
//              ferns, a dappled path, a low leafy bough where the net hangs hidden. moods 'evening', 'night'.
//              drawNet(g, rect, k, cuts, o)   the hunters' net, live: k 0 hidden bundle among the leaves .. 1 draped
//              over the lion (falling between); cuts 0..NET.ropes ropes snapped one by one (fractions fray the next);
//              o.slip 0..1 the net sliding away when he is free. Spots: FOREST.trap {x, y, s}, FOREST.walk (his path
//              in), NET (hide point, rect, cut points), FOREST.nibble (where the mouse sits to nibble).
//              drawForest's o.net = { k, cuts, wiggle, slip } draws the net in the right order (bundle behind the leaves).
//   DAYS       drawMoonPhases(g, t, k, o)   "days went by": the glade by night, the moon growing round, thin, round
//              again as k goes 0..1, the stars wheeling a little. moonPhaseAt(k); drawMoon(g, x, y, r, phase, k).
// Ambient life (functions of t, cheap): breeze, swayGrass (seed heads), glowFlies (fireflies), softStars (stars one
// by one), driftLeaves, thistledown, mist, owl, moths, sunMotes, candleGlow / flame.
// Keep the lower ~180 px for the captions: nothing important is painted below y = 900; key spots are above 880.
// The painting helpers (limb, clump, roundTree, tallGrass, flowerAt, frond, stone, softShadow, hillBand, C, ...) are
// exported for the other fables' sets (fox-and-crow/scene.js builds on them).
import { W, H, rng, canvas, wash as wash0, pool, smooth, ellipse, fluffy, rgba, shade, tint, mix, noise1, glaze, penLine, sprite, drawSprite,
  bbox, path, ink, sketch, hatch, clamp, lerp, ease, span, granulate, shadeEdge, blooms, strokes, ribbon, speckle } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { plant, fern as fern0 } from '../../engine/scenery.js';
import { brushWash, softStars } from '../crow-and-pitcher/scene.js';
import { grassFlicks, cumulus } from '../north-wind-and-sun/legacy.js';

export { softStars };
const INKC = '#3a2c24';
const TAU = Math.PI * 2;
// every wash goes through dz() first, so long straight edges do not bulge
export const dwash = (g, shape, o) => wash0(g, dz(shape), o);
const wash = (g, shape, o) => wash0(g, dz(shape), o);
export const brushW = (g, shape, cols, o) => brushWash(g, dz(shape, 40), cols, o);

// ---------------------------------------------------------------- moods
export const MOODS = {
  dusk: { name: 'dusk', sky: ['#8c86bc', '#e6a8a4', '#fbcf92'], cloud: '#fbdcc4', cloudShade: '#bc88a2', sun: [1560, 548], sunCol: '#ffe6a8', glow: '#ffc07c',
    haze: '#f4c8ac', hazeK: 0.38, shadow: '#6a4a86', shadowA: 0.38 },
  evening: { name: 'evening', sky: ['#6e6ea8', '#c890a6', '#f0b08a'], cloud: '#f0c4b4', cloudShade: '#a07898', sun: [1700, 600], sunCol: '#ffd8a0', glow: '#ffb070',
    haze: '#d8a8a8', hazeK: 0.4, shadow: '#4e3e78', shadowA: 0.42 },
  night: { name: 'night', sky: ['#141c3a', '#26345e', '#46547e'], cloud: '#7c86a8', cloudShade: '#38426a', moon: [1430, 170], glow: '#ffb860',
    haze: '#56648c', hazeK: 0.35, shadow: '#262c5a', shadowA: 0.32 },
  'summer-night': { name: 'summer-night', sky: ['#1a1c46', '#383870', '#80648a'], cloud: '#9088b0', cloudShade: '#4a4272', moon: [1480, 200], glow: '#ffc070',
    haze: '#8a7096', hazeK: 0.38, shadow: '#2e2a5a', shadowA: 0.3 },
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.dusk);
const isNight = (m) => m.name === 'night' || m.name === 'summer-night';
// the land's colours (an English June evening, before any mood)
export const C = {
  grass: ['#9cb06c', '#87a05e', '#b2bc76', '#7a9256', '#a6b882', '#c0c482'], hay: ['#d8c27c', '#c8ae68', '#e4d496', '#b89c5c', '#cdbb7e'],
  leaf: ['#6f8a46', '#7f9a52', '#5e7640', '#94a85c'], oak: ['#5f7a3e', '#6d8744', '#58703a', '#7a9048'], dark: ['#3f4d2e', '#46563a', '#36442a'],
  bark: '#857766', barkDark: '#4e4236', earth: ['#a8865e', '#94744e', '#b8986e', '#8a6a48'], path: ['#d6c29e', '#c8b28c', '#dccaa8', '#bfa880'],
  stone: ['#c8bca8', '#b4aca0', '#d4c8b0', '#a8a4a4'], far: ['#a8b8a0', '#9cb094', '#b4c0a4'], hill: ['#b8c08c', '#a8b884', '#c4bc8c', '#9cae7c'],
  water: ['#8cb4b8', '#a8c8c4', '#78a0a8'], fern: ['#6a8a48', '#7a9a50', '#587a3e', '#8aa858'],
};
// set-up timing per painter (ms)
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };

// ---------------------------------------------------------------- cameras and layers
// a camera looking at (cx, cy) with zoom z, kept inside the painted page
export function view(cx, cy, z) {
  const hw = W / 2 / z, hh = H / 2 / z;
  return { z, x: clamp(cx, -M + hw, W + M - hw) - W / 2, y: clamp(cy, -MY + hh, H + MY - hh) - H / 2 };
}
export const RES = 2;
export function hlayer(fn, res = RES) {
  const c = canvas(LW * res, LH * res), g = c.getContext('2d'); g.scale(res, res); g.translate(M, MY); fn(g, c); return c;
}
export const drawH = (g, c, img, alpha = 1) => { cam(g, c, 1); const a = g.globalAlpha; g.globalAlpha = a * alpha; g.drawImage(img, -M, -MY, LW, LH); g.globalAlpha = a; };
function to8(c) { return tm('to8', () => { const o = canvas(c.width, c.height, false); o.getContext('2d').drawImage(c, 0, 0); return o; }); }
function cloneC(c) { const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; }
const pageG = (c, res = RES) => { const g = c.getContext('2d'); g.setTransform(res, 0, 0, res, M * res, MY * res); return g; };
function grain(c, s = 0.2, seed = 5) { tm('grain', () => { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); granulate(g, c.width, c.height, s, seed); g.restore(); }); }
function maskOf(...layers) {
  const m = canvas(LW, LH, false), g = m.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, LW, LH);
  g.globalCompositeOperation = 'destination-out'; for (const L of layers) g.drawImage(L, 0, 0, LW, LH); return m;
}

// Glaze everything already painted on canvas c (not the empty parts) for a mood, with broad uneven brush strokes rather
// than a flat tint (after milkmaid's moodGlaze). res: pixels per page unit of that canvas; o.k strength.
export function moodGlaze(c, mood, res = 1, seed = 5, o = {}) {
  const m = MD(mood), k = o.k ?? 1;
  const w = c.width, h = c.height, q = 4, small = canvas(Math.ceil(w / q), Math.ceil(h / q)), t = small.getContext('2d'), r = rng(seed);
  t.setTransform(1 / q, 0, 0, 1 / q, 0, 0);
  const tmp = canvas(w, h), tf = tmp.getContext('2d');
  const keep = canvas(w, h); keep.getContext('2d').drawImage(c, 0, 0);
  const strokesOf = (cols, n, wid, alpha, ang = 0) => {
    t.lineCap = 'round'; t.filter = `blur(${(wid * 0.25 * res / q).toFixed(1)}px)`;
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, l = r.range(0.2, 0.5) * w, a = ang + r.gauss(0, 0.08);
      t.strokeStyle = rgba(cols[i % cols.length], r.range(alpha * 0.6, alpha)); t.lineWidth = wid * res * r.range(0.6, 1.4);
      t.beginPath(); t.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); t.quadraticCurveTo(x, y + r.gauss(0, 20 * res), x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); t.stroke();
    }
    t.filter = 'none';
  };
  const apply = (op, alpha = 1) => {
    tf.clearRect(0, 0, w, h); tf.imageSmoothingQuality = 'high'; tf.drawImage(small, 0, 0, w, h);
    tf.globalCompositeOperation = 'destination-in'; tf.drawImage(c, 0, 0); tf.globalCompositeOperation = 'source-over';
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.globalAlpha = alpha; g.drawImage(tmp, 0, 0); g.restore();
    t.clearRect(0, 0, w, h);
  };
  if (m.name === 'night') {
    t.fillStyle = '#6474b4'; t.fillRect(0, 0, w, h);
    strokesOf(['#4a5a9c', '#7a88c0', '#56649e', '#8a90b8'], 46, 90, 0.55, -0.05);
    apply('multiply', 0.94 * k);
    t.fillStyle = 'rgba(30,40,100,1)'; t.fillRect(0, 0, w, h); apply('soft-light', 0.3 * k);
  } else if (m.name === 'summer-night') {
    // warmer and softer than night: violet-blue above, a rosy warmth low down where the day's heat still lies
    const lg = t.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#6a6cb4'); lg.addColorStop(0.55, '#7c70ac'); lg.addColorStop(1, '#8a6e9c');
    t.fillStyle = lg; t.fillRect(0, 0, w, h); strokesOf(['#5c5ca4', '#8a7cb8', '#7468a8', '#9c80a8'], 46, 90, 0.5, -0.04);
    apply('multiply', 0.88 * k);
    const lg2 = t.createLinearGradient(0, 0, 0, h); lg2.addColorStop(0, 'rgba(40,40,110,1)'); lg2.addColorStop(1, 'rgba(150,90,90,1)');
    t.fillStyle = lg2; t.fillRect(0, 0, w, h); apply('soft-light', 0.32 * k);
  } else if (m.name === 'dusk' || m.name === 'evening') {
    const ev = m.name === 'evening';
    const lg = t.createLinearGradient(w, 0, 0, h * 0.4);
    lg.addColorStop(0, 'rgba(255,190,120,1)'); lg.addColorStop(0.6, 'rgba(240,150,140,1)'); lg.addColorStop(1, 'rgba(170,110,150,1)');
    t.fillStyle = lg; t.fillRect(0, 0, w, h); strokesOf(['#ffb070', '#f08a8a', '#c87ab0', '#ffd090'], 36, 80, 0.5, 0.03);
    apply('soft-light', (ev ? 0.62 : 0.7) * k);
    t.fillStyle = ev ? '#dcbcc4' : '#f4d2c4'; t.fillRect(0, 0, w, h); strokesOf(ev ? ['#c8a0b4', '#d8b0a8', '#b498b8'] : ['#e8b4b0', '#f4c8a0', '#d4acc4'], 30, 90, 0.6, 0.03);
    apply('multiply', (ev ? 0.66 : 0.46) * k);
  }
  const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore();
}

// ---------------------------------------------------------------- small painting helpers
export function dz(poly, step = 22) {
  const out = [];
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  return out;
}
export const rect = (x0, y0, x1, y1) => dz([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
export function yOn(line, x) { if (x <= line[0][0]) return line[0][1]; for (let i = 1; i < line.length; i++) if (line[i][0] >= x) { const a = line[i - 1], b = line[i]; return lerp(a[1], b[1], (x - a[0]) / ((b[0] - a[0]) || 1)); } return line[line.length - 1][1]; }
export const hillLine = (x0, x1, y, amp, seed, step = 30, f = 0.0022) => { const pts = []; for (let x = x0; x <= x1; x += step) pts.push([x, y - amp * (0.5 + 0.5 * Math.sin(x * f + seed) * Math.sin(x * f * 0.43 + seed * 2)) - amp * 0.3 * noise1(x * 0.008, seed)]); return smooth(pts, false, 3); };
export function hillBand(g, top, bottom, cols, seed, o = {}) {
  const sh = top.concat([[top[top.length - 1][0], bottom], [top[0][0], bottom]]);
  brushW(g, sh, cols, { seed, count: o.count || 90, width: o.width || [16, 44], len: o.len || [80, 300], angle: o.angle || (() => -0.03), alpha: [0.12, 0.28], base: o.base ?? 0.55, under: o.under ?? true, lifts: o.lifts ?? 0.18 });
  if (o.inkA !== 0) sketch(g, top, { alpha: o.inkA ?? 0.4, width: o.lw ?? 1, seed: seed + 1 });
  return sh;
}
// a rounded stone: body, a lit top, a shaded foot, and a broken pen outline
export function stone(g, x, y, w, h, col, seed, o = {}) {
  const r = rng(seed), j = () => r.range(-0.08, 0.08);
  const st = smooth([[x - w * (0.5 + j()), y], [x - w * (0.42 + j()), y - h * (0.42 + j())], [x, y - h * (0.5 + j())], [x + w * (0.44 + j()), y - h * (0.4 + j())], [x + w * (0.5 + j()), y + h * j()],
    [x + w * (0.42 + j()), y + h * (0.42 + j())], [x, y + h * (0.5 + j())], [x - w * (0.44 + j()), y + h * (0.4 + j())]], true, 3);
  g.fillStyle = rgba(col, o.alpha ?? 0.95); path(g, st); g.fill();
  g.save(); path(g, st); g.clip();
  g.fillStyle = rgba(tint(col, 0.55), 0.6); g.beginPath(); g.ellipse(x - w * 0.12, y - h * 0.22, w * 0.36, h * 0.24, 0, 0, TAU); g.fill();
  g.fillStyle = rgba(shade(col, 0.4), 0.4); g.beginPath(); g.ellipse(x + w * 0.1, y + h * 0.5, w * 0.55, h * 0.3, 0, 0, TAU); g.fill();
  g.restore();
  if (o.ink !== false) ink(g, st, { closed: true, width: o.lw ?? 1.1, alpha: o.inkA ?? 0.6, wobble: 0.3, gaps: 0.6, seed: seed + 1 });
  return st;
}
// a soft cast shadow: a textured wash, blurred at the edges, multiplied onto what is there
export function softShadow(g, shp, m, k = 1, blur = 6, seed = 1) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${(blur * RES).toFixed(1)}px)`;
  wash(g, shp, { color: m.shadow, opacity: m.shadowA * 1.3 * k, seed, bleed: 0.03, layers: 8, edge: 0 });
  g.restore();
}
// a limb or root: a tapered ribbon of bark with shading, bark hatching and pen edges
export function limbShape(pts, w0, w1, sd) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2 * (1 + 0.12 * noise1(i * 1.7, sd));
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  return { sh: smooth(L.concat(R.slice().reverse())), L, R };
}
export function limb(g, pts, w0, w1, sd, o = {}) {
  const bark = o.bark || C.bark, { sh, L, R } = limbShape(smooth(pts, false, 4), w0, w1, sd);
  wash(g, sh, { color: bark, opacity: 0.98, seed: sd, under: o.under ?? '#d8ccb8', bleed: 0.015 });
  g.save(); path(g, sh); g.clip(); g.filter = `blur(${Math.max(2, w0 * 0.08).toFixed(1)}px)`;
  g.strokeStyle = rgba('#3e342c', 0.5); g.lineWidth = w0 * 0.5; path(g, smooth(o.lightL ? R : L, false), false); g.stroke();
  g.strokeStyle = rgba('#e8dcc8', 0.35); g.lineWidth = w0 * 0.18; path(g, smooth(o.lightL ? L : R, false), false); g.stroke(); g.restore();
  hatch(g, sh, { count: Math.round(w0 * (o.hatchK ?? 4)), len: Math.max(6, w0 * 0.35), dir: o.dir || (() => -Math.PI / 2 + 0.05), alpha: 0.38, width: 0.8, seed: sd + 1, curve: 0.2 });
  penLine(g, smooth(L, false), { w: o.lw ?? 2, alpha: 0.8, seed: sd + 2 }); penLine(g, smooth(R, false), { w: (o.lw ?? 2) * 1.15, alpha: 0.8, seed: sd + 3 });
  return { sh, L, R };
}
// a leafy clump: a dark core, sunlit dabs on top, leaves breaking the edge, ink on the lit edge
export function clump(g, cx, cy, rr, sd, o = {}) {
  const r = rng(sd), cols = o.cols || C.oak, dark = o.dark || 0;
  const sh = fluffy(cx, cy, rr, rr * 0.78, 11, 0.24, sd);
  wash(g, sh, { color: shade(cols[sd % cols.length], dark), opacity: 1, seed: sd, under: shade(cols[0], 0.35 + dark), bleed: 0.03, edge: 0.3, layers: 16 });
  g.save(); path(g, sh); g.clip(); g.filter = `blur(${(rr * 0.12).toFixed(1)}px)`;
  g.fillStyle = rgba(shade(cols[0], 0.5), 0.55); g.beginPath(); g.ellipse(cx + rr * 0.15, cy + rr * 0.55, rr, rr * 0.5, 0, 0, TAU); g.fill();
  if (!dark) { g.fillStyle = rgba(tint(cols[3] || cols[2], 0.45), 0.55); g.beginPath(); g.ellipse(cx + (o.lightX ?? -0.25) * rr, cy - rr * 0.38, rr * 0.55, rr * 0.3, 0, 0, TAU); g.fill(); }
  g.restore();
  g.save(); path(g, sh); g.clip();
  for (let k = 0; k < rr * 1.5; k++) { const a = r() * TAU, d = Math.sqrt(r()), lx = cx + Math.cos(a) * rr * d, ly = cy + Math.sin(a) * rr * 0.78 * d, up = (cy - ly) / rr;
    const c = up > 0.15 && !dark ? tint(r.pick(cols), 0.3) : up < -0.25 ? shade(r.pick(cols), 0.35) : r.pick(cols);
    g.save(); g.translate(lx, ly); g.rotate(r() * TAU); g.fillStyle = rgba(shade(c, dark), 0.7); g.beginPath(); g.moveTo(-5.5, 0); g.quadraticCurveTo(0, -4, 6, 0); g.quadraticCurveTo(0, 3.6, -5.5, 0); g.fill(); g.restore(); }
  g.restore();
  // oak leaves breaking the edge
  for (let k = 0; k < rr / 4; k++) { const a = Math.PI * r.range(0.9, 2.1), lx = cx + Math.cos(a) * rr * r.range(0.95, 1.05), ly = cy + Math.sin(a) * rr * 0.78 * r.range(0.95, 1.05);
    g.fillStyle = rgba(shade(tint(r.pick(cols), 0.12), dark), 0.85); g.beginPath(); g.ellipse(lx, ly, 6, 3.6, a + 1.4, 0, TAU); g.fill(); }
  ink(g, sh.slice(Math.floor(sh.length * 0.5)).concat(sh.slice(0, Math.floor(sh.length * 0.06))), { width: 1, alpha: dark ? 0.32 : 0.52, gaps: 1, seed: sd + 4 });
  return sh;
}
// a lobed oak leaf (tiny), pointing along a
export function oakLeaf(g, x, y, s, a, col) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, s);
  for (let k = 0; k <= 4; k++) { const v = s - k * s * 0.5; g.quadraticCurveTo(-s * 0.75, v - s * 0.12, -s * 0.3, v - s * 0.25); }
  g.lineTo(0, -s * 1.1);
  for (let k = 4; k >= 0; k--) { const v = s - k * s * 0.5; g.quadraticCurveTo(s * 0.3, v - s * 0.25, s * 0.75, v - s * 0.12); }
  g.closePath(); g.fill(); g.restore();
}
// a small round tree (distant or middle)
export function roundTree(g, x, gy, R, seed, o = {}) {
  const r = rng(seed), cols = o.cols || C.dark.concat(C.oak), haze = o.haze || 0, hc = o.hazeCol || '#e8e4d4', col = (c) => mix(c, hc, haze);
  const cy = gy - R * (o.tall || 1.2);
  g.strokeStyle = rgba(col('#5a4636'), 0.85); g.lineWidth = Math.max(1, R * 0.12); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, gy); g.quadraticCurveTo(x + R * 0.05, (gy + cy) / 2, x - R * 0.04, cy + R * 0.2); g.stroke();
  const sh = fluffy(x, cy, R, R * (o.squash || 0.88), 8, 0.2, seed);
  wash(g, sh, { color: col(cols[seed % cols.length]), opacity: 0.95, seed, layers: 12, under: o.under ?? col('#e6ddc4'), bleed: 0.04, edge: 0.3 });
  g.save(); path(g, sh); g.clip(); g.filter = `blur(${Math.max(1, R * 0.18).toFixed(1)}px)`;
  g.fillStyle = rgba(col(shade(cols[0], 0.4)), 0.5); g.beginPath(); g.ellipse(x + R * 0.2, cy + R * 0.55, R, R * 0.45, 0, 0, TAU); g.fill();
  g.fillStyle = rgba(col(tint(C.leaf[3], 0.4)), 0.45); g.beginPath(); g.ellipse(x + R * 0.3, cy - R * 0.4, R * 0.5, R * 0.3, 0, 0, TAU); g.fill();
  g.restore();
  if (R > 14) { g.save(); path(g, sh); g.clip();
    for (let k = 0; k < R * 1.1; k++) { const a = r() * TAU, d = Math.sqrt(r()), lx = x + Math.cos(a) * R * d, ly = cy + Math.sin(a) * R * 0.85 * d, up = (cy - ly) / R;
      g.fillStyle = rgba(col(up > 0.1 ? tint(r.pick(C.leaf), 0.3) : shade(r.pick(C.leaf), 0.3)), 0.55); g.beginPath(); g.ellipse(lx, ly, R * 0.09, R * 0.06, r() * 3, 0, TAU); g.fill(); }
    g.restore(); }
  ink(g, sh.filter(([, py]) => py < cy + R * 0.1), { width: o.lw || 0.8, alpha: o.inkA ?? 0.45, gaps: 1.2, seed: seed + 3 });
  return sh;
}
// a tall straight forest trunk (beech/oak) from gy up past the top of the page
export function forestTrunk(g, x, gy, w, seed, o = {}) {
  const r = rng(seed), top = o.top ?? -MY - 40, haze = o.haze || 0, hc = o.hazeCol || '#d8d4c4', col = (c) => mix(c, hc, haze);
  const lean = o.lean ?? r.gauss(0, 0.035), pts = []; for (let k = 0; k <= 8; k++) { const v = k / 8, yy = lerp(gy + 6, top, v); pts.push([x + lean * (gy - yy) + r.gauss(0, w * 0.06) + Math.sin(v * 3 + seed) * w * 0.14, yy]); }
  const { sh, L, R } = limbShape(pts, w * 1.22, w * r.range(0.55, 0.75), seed);
  // root flare
  const flare = smooth([[x - w * 1.1, gy + 8], [x - w * 0.55, gy - w * 0.35], [x - w * 0.5, gy - w * 1.2], [x + w * 0.5, gy - w * 1.2], [x + w * 0.6, gy - w * 0.3], [x + w * 1.05, gy + 10], [x, gy + 14]]);
  for (const s of [sh, flare]) wash(g, s, { color: col(o.bark || r.pick(['#8a8072', '#7c7468', '#948a7a'])), opacity: 0.98, seed: seed + 1, under: col('#d4ccbc'), bleed: 0.012, layers: 14 });
  g.save(); path(g, sh); g.clip(); g.filter = `blur(${Math.max(1.5, w * 0.12).toFixed(1)}px)`;
  g.strokeStyle = rgba(col('#3a3028'), 0.55); g.lineWidth = w * 0.55; path(g, smooth(R, false), false); g.stroke();
  g.strokeStyle = rgba(col('#efe4d0'), 0.32); g.lineWidth = w * 0.2; path(g, smooth(L, false), false); g.stroke(); g.restore();
  if (!o.plain) {
    hatch(g, sh, { color: col(INKC), count: Math.round(w * 9), len: w * 0.5, width: 0.8, alpha: 0.42, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.1, density: (px) => 0.3 + 0.7 * clamp((px - x + w * 0.2) / w) });
    for (let k = 0; k < w * 0.12; k++) { const ky = lerp(gy - w * 0.5, top + 100, r()), kx = x + lean * (gy - ky); ink(g, [[kx - w * 0.4, ky], [kx, ky + w * 0.06], [kx + w * 0.38, ky + r.gauss(0, 2)]], { width: 0.8, alpha: 0.3, gaps: 1.2, seed: seed + 40 + k }); }
    for (let k = 0; k < 4; k++) { const ky = lerp(gy - w * 2, top + 200, r()), kx = x + r.gauss(0, w * 0.15); ink(g, ellipse(kx, ky, w * 0.08, w * 0.14, 10), { closed: true, width: 0.9, alpha: 0.45, seed: seed + 9 + k }); }
    // moss at the foot
    g.save(); path(g, flare); g.clip(); for (let k = 0; k < w * 1.2; k++) { g.fillStyle = rgba(col(r.pick(['#8aa060', '#a8b070', '#6a8a48'])), 0.6); g.beginPath(); g.ellipse(x + r.gauss(0, w * 0.6), gy - r() * w * 0.9, r.range(2, 5), r.range(1.5, 3), 0, 0, TAU); g.fill(); } g.restore();
  }
  penLine(g, smooth(L, false), { w: o.lw ?? 1.6, alpha: (o.inkA ?? 0.75) * (1 - haze * 0.6), seed: seed + 4 }); penLine(g, smooth(R, false), { w: (o.lw ?? 1.6) * 1.2, alpha: (o.inkA ?? 0.75) * (1 - haze * 0.6), seed: seed + 5 });
  ink(g, flare.slice(0, Math.floor(flare.length * 0.4)), { width: 1.2, alpha: 0.5 * (1 - haze * 0.6), seed: seed + 6 });
  return sh;
}

// ---------------------------------------------------------------- grass, flowers, ferns (painted)
// one stalk of seeding grass from (x, y), h tall, leaning, with a seed head of the given kind
export function grassStalk(g, x, y, h, lean, kind, col, headCol, sc = 1, alpha = 0.9) {
  const ex = x + lean * h, ey = y - h, mx = x + lean * h * 0.3, my = y - h * 0.55;
  g.strokeStyle = rgba(col, alpha); g.lineWidth = 1.5 * sc; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  g.fillStyle = rgba(headCol, alpha);
  if (kind === 0) { // a foxtail: a soft fat spike
    g.save(); g.translate(ex, ey); g.rotate(Math.atan2(ey - my, ex - mx) + Math.PI / 2); g.beginPath(); g.ellipse(0, -h * 0.07, 2.6 * sc, h * 0.08, 0, 0, TAU); g.fill(); g.restore();
  } else if (kind === 1) { // oat-grass: little spikelets hanging from the tip
    for (let k = 0; k < 6; k++) { const u = k / 6, px = lerp(mx, ex, 0.5 + u * 0.5), py = lerp(my, ey, 0.5 + u * 0.5), sd = k % 2 ? 1 : -1;
      g.beginPath(); g.ellipse(px + sd * 4 * sc, py + 4 * sc, 1.6 * sc, 4 * sc, sd * 0.5, 0, TAU); g.fill(); }
  } else { // feathery seed head: a fan of ticks
    g.strokeStyle = rgba(headCol, alpha * 0.9); g.lineWidth = 1 * sc;
    for (let k = 0; k < 7; k++) { const u = k / 7, px = lerp(mx, ex, 0.6 + u * 0.4), py = lerp(my, ey, 0.6 + u * 0.4); g.beginPath(); g.moveTo(px, py); g.lineTo(px + (k % 2 ? 5 : -5) * sc, py - 4 * sc); g.stroke(); }
  }
}
// a band of tall seeding grass along a ground line: many stalks of greens and straw golds, with ink in a few
export function tallGrass(g, x0, x1, groundY, h, n, seed, o = {}) {
  const r = rng(seed), cols = o.cols || C.grass.concat(C.hay), heads = o.heads || C.hay, sc = o.sc || 1;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r.range(x0, x1), y = (typeof groundY === 'function' ? groundY(x) : groundY) + r.range(-h * 0.06, h * 0.06), hh = h * r.range(0.45, 1.1), lean = r.gauss(o.lean ?? 0.08, 0.14);
    grassStalk(g, x, y, hh, lean, r() < 0.4 ? 0 : r() < 0.6 ? 1 : 2, r.pick(cols), r.pick(heads), sc * r.range(0.8, 1.2), r.range(0.6, 0.95));
    if (r() < (o.inkK ?? 0.18)) { g.strokeStyle = rgba(INKC, 0.5); g.lineWidth = 0.9 * sc; g.beginPath(); g.moveTo(x + 2, y); g.quadraticCurveTo(x + lean * hh * 0.3 + 2, y - hh * 0.5, x + lean * hh * 0.9 + 2, y - hh * 0.9); g.stroke(); }
  }
  g.restore();
}
// wildflowers: buttercups (0), ox-eye daisies (1), red campion (2), cow parsley (3), harebells (4)
export function flowerAt(g, x, y, s, kind, seed = 1) {
  const r = rng(seed);
  const stem = (h) => penLine(g, [[x, y], [x + r.gauss(0, 2) * s, y - h * 0.5], [x + r.gauss(0, 3) * s, y - h]], { color: '#5e7a44', w: 1.4 * s, alpha: 0.85, weight: () => 1 });
  if (kind === 3) { const h = 70 * s; stem(h); const hx = x, hy = y - h; g.strokeStyle = 'rgba(110,130,80,0.8)'; g.lineWidth = 0.8 * s;
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.32, ux = hx + Math.cos(a) * 12 * s, uy = hy + Math.sin(a) * 9 * s; g.beginPath(); g.moveTo(hx, hy); g.lineTo(ux, uy); g.stroke();
      g.fillStyle = 'rgba(250,248,240,0.92)'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(ux + (q - 2) * 1.6 * s, uy - Math.abs(q - 2) * -0.6 * s - 1.2 * s, 1.3 * s, 0, TAU); g.fill(); } } return; }
  const h = (kind === 1 ? 40 : kind === 4 ? 34 : 28) * s; stem(h);
  const hx = x + r.gauss(0, 3) * s, hy = y - h;
  if (kind === 4) { g.fillStyle = 'rgba(140,150,220,0.92)'; g.save(); g.translate(hx, hy); g.rotate(0.6); g.beginPath(); g.moveTo(-3.5 * s, 0); g.quadraticCurveTo(-4 * s, 8 * s, 0, 9 * s); g.quadraticCurveTo(4 * s, 8 * s, 3.5 * s, 0); g.closePath(); g.fill(); g.restore(); return; }
  const col = ['#f2c840', '#fbf6ea', '#d86a8a'][kind], R = (kind === 1 ? 6 : 4) * s, np = kind === 1 ? 10 : 5;
  for (let k = 0; k < np; k++) { const a = k / np * TAU + r() * 0.3; g.fillStyle = rgba(col, 0.94); g.beginPath(); g.ellipse(hx + Math.cos(a) * R * 0.8, hy + Math.sin(a) * R * 0.6, R * (kind === 1 ? 0.55 : 0.62), R * 0.36, a, 0, TAU); g.fill(); }
  g.fillStyle = kind === 1 ? '#e8b030' : kind === 0 ? '#e0a020' : '#f4d8e0'; g.beginPath(); g.arc(hx, hy, R * 0.32, 0, TAU); g.fill();
  if (s > 0.9) ink(g, ellipse(hx, hy, R * 1.1, R * 0.7, 12), { closed: true, width: 0.6, alpha: 0.35, gaps: 1.5, seed: seed + 3 });
}
// a foxglove spire (forest edge)
export function foxglove(g, x, y, h, seed) {
  const r = rng(seed), s = h / 200, lean = r.gauss(0, 0.06);
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.6, L = h * 0.22; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = rgba(r.pick(C.leaf), 0.85); g.beginPath(); g.ellipse(L * 0.55, 0, L * 0.6, L * 0.2, 0, 0, TAU); g.fill(); g.restore(); }
  penLine(g, [[x, y], [x + lean * h * 0.5, y - h * 0.5], [x + lean * h, y - h]], { color: '#5e7640', w: 3 * s, alpha: 0.95, weight: () => 1 });
  for (let k = 0; k < 11; k++) { const u = 0.35 + k / 11 * 0.62, bx = x + lean * h * u, by = y - h * u, sd = k % 2 ? 1 : -1, bs = (1 - u * 0.6) * 11 * s;
    g.fillStyle = rgba(r.pick(['#c868a0', '#d888b8', '#b8588c']), 0.92); g.save(); g.translate(bx + sd * bs * 0.6, by); g.rotate(sd * 0.5 + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, bs, bs * 0.55, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(250,236,240,0.7)'; g.beginPath(); g.arc(bs * 0.6, 0, bs * 0.25, 0, TAU); g.fill(); g.restore(); }
}
// a bracken/fern frond arching from (x, y), length L, toward angle a (radians), curling at the tip
export function frond(g, x, y, L, a, seed, o = {}) {
  const r = rng(seed), cols = o.cols || C.fern, bend = o.bend ?? 0.9, pts = [];
  for (let k = 0; k <= 12; k++) { const u = k / 12, aa = a + bend * u * u * Math.sign(Math.cos(a) || 1); pts.push(k === 0 ? [x, y] : [pts[k - 1][0] + Math.cos(aa) * L / 12, pts[k - 1][1] + Math.sin(aa) * L / 12]); }
  for (let k = 1; k < 12; k++) {
    const [px, py] = pts[k], [qx, qy] = pts[k + 1], da = Math.atan2(qy - py, qx - px), ll = L * 0.17 * Math.sin(Math.PI * (k / 12) * 0.95 + 0.1);
    for (const sd of [-1, 1]) {
      const la = da + sd * 1.05, ex = px + Math.cos(la) * ll, ey = py + Math.sin(la) * ll;
      g.fillStyle = rgba(r.pick(cols), o.alpha ?? 0.88); g.beginPath(); g.moveTo(px, py);
      g.quadraticCurveTo((px + ex) / 2 - Math.sin(la) * ll * 0.18, (py + ey) / 2 + Math.cos(la) * ll * 0.18, ex, ey);
      g.quadraticCurveTo((px + ex) / 2 + Math.sin(la) * ll * 0.18, (py + ey) / 2 - Math.cos(la) * ll * 0.18, px, py); g.fill();
    }
  }
  g.strokeStyle = rgba('#4e6a38', 0.9); g.lineWidth = o.w || 1.6; g.lineCap = 'round'; path(g, smooth(pts, false, 3), false); g.stroke();
  if (o.ink !== false) ink(g, pts, { width: 0.8, alpha: 0.5, gaps: 1, seed: seed + 2 });
}
export function fernClump(g, x, y, L, seed, o = {}) {
  const r = rng(seed), n = o.n || 7;
  for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, a = -Math.PI / 2 + (u - 0.5) * 2.6 + r.gauss(0, 0.12); frond(g, x + r.gauss(0, L * 0.05), y, L * r.range(0.75, 1.1), a, seed + k * 7, o); }
}

// ---------------------------------------------------------------- skies
export function paintSky(g, mood, o = {}) {
  const m = MD(mood), { hz = 600, seed = 3, x0 = -M, x1 = W + M, y0 = -MY, y1 = H + MY } = o, r = rng(seed), SW = x1 - x0 + 40;
  g.fillStyle = '#f4ecdc'; g.fillRect(x0 - 20, y0 - 10, SW, y1 - y0 + 20);
  const grd = g.createLinearGradient(0, y0, 0, hz + 30);
  grd.addColorStop(0, m.sky[0]); grd.addColorStop(0.6, m.sky[1]); grd.addColorStop(1, m.sky[2]);
  g.globalAlpha = 0.9; g.fillStyle = grd; g.fillRect(x0 - 20, y0 - 10, SW, y1 - y0 + 20); g.globalAlpha = 1;
  const box = [[x0 - 40, y0 - 40], [x1 + 40, y0 - 40], [x1 + 40, hz + 60], [x0 - 40, hz + 60]];
  brushW(g, box, [m.sky[0], tint(m.sky[0], 0.3), m.sky[1], shade(m.sky[0], 0.08)], { seed, count: Math.round(70 * SW / 2100), width: [30, 90], len: [200, 640], alpha: [0.1, 0.24], base: 0.04, blur: 3, angle: () => -0.03, lifts: isNight(m) ? 0 : 0.18 });
  const sunX = o.sunX ?? m.sun?.[0], sunY = o.sunY ?? m.sun?.[1];
  if (m.sun) {
    if (o.sun !== false) {
      pool(g, sunX, sunY, 820, 440, m.glow, 0.55); pool(g, sunX, sunY, 320, 210, '#fff0c8', 0.7);
      g.save(); g.filter = 'blur(2.5px)'; g.fillStyle = rgba(m.sunCol, 0.97); g.beginPath(); g.arc(sunX, sunY, 52, 0, TAU); g.fill(); g.restore();
      ink(g, ellipse(sunX, sunY, 54, 54, 30), { closed: true, color: '#d08a50', width: 1, alpha: 0.3, gaps: 1.4, seed: seed + 3 });
    }
    // long streaky clouds, lit from below by the low sun
    for (let i = 0; i < (o.clouds ?? 11); i++) {
      const x = r.range(x0 - 60, x1), y = r.range(50, hz - 120), w = r.range(140, 400), hh = r.range(9, 20);
      const sh = smooth([[x - w, y + hh * 0.3], [x - w * 0.5, y - hh * 0.6], [x + w * 0.2, y - hh], [x + w, y], [x + w * 0.4, y + hh * 0.7], [x - w * 0.5, y + hh * 0.7]]);
      wash(g, sh, { color: r.pick(o.streaks ? o.streaks : m.name === 'evening' ? ['#a87ea0', '#9a7ca4', '#b08aa0'] : ['#c88aa4', '#b88aa8', '#d098a4']), opacity: 0.55, seed: seed + 50 + i, bleed: 0.06, layers: 14, edge: 0.15 });
      glaze(g, sh, x + (sunX - x) * 0.05, y + hh * 0.6, w * 0.9, hh * 0.7, '#ffc888', 0.75);
      ink(g, sh.slice(0, Math.floor(sh.length * 0.5)), { width: 0.8, alpha: 0.28, gaps: 1.5, seed: seed + 70 + i });
    }
  } else {
    // night: a pale glow round the moon, a band of the milky way on summer nights, a few soft moonlit clouds
    const mn = o.moon ?? m.moon;
    if (mn) pool(g, mn[0], mn[1], 620, 480, m.name === 'summer-night' ? '#a8a0d0' : '#9aa8d0', 0.3);
    if (m.name === 'summer-night') {
      // the warm last light still low along the horizon
      const hg = g.createLinearGradient(0, hz - 260, 0, hz + 20); hg.addColorStop(0, 'rgba(200,140,150,0)'); hg.addColorStop(1, 'rgba(214,150,140,0.42)');
      g.fillStyle = hg; g.fillRect(x0 - 20, hz - 260, SW, 300);
      g.save(); g.filter = 'blur(26px)'; g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 26; i++) { const u = i / 25, bx = lerp(x0 + 100, x1 - 100, u), by = lerp(hz - 60, y0 + 60, u) + r.gauss(0, 30); g.fillStyle = `rgba(170,170,220,${r.range(0.06, 0.13)})`; g.beginPath(); g.ellipse(bx, by, r.range(90, 180), r.range(30, 60), -0.45, 0, TAU); g.fill(); }
      g.restore();
    }
    for (let i = 0; i < (o.clouds ?? 4); i++) {
      const x = r.range(x0, x1), y = r.range(120, hz - 160), w = r.range(160, 340), hh = r.range(8, 16);
      const sh = smooth([[x - w, y + hh * 0.3], [x - w * 0.5, y - hh * 0.6], [x + w * 0.2, y - hh], [x + w, y], [x + w * 0.4, y + hh * 0.7], [x - w * 0.5, y + hh * 0.7]]);
      wash(g, sh, { color: m.cloudShade, opacity: 0.5, seed: seed + 50 + i, bleed: 0.06, layers: 12, edge: 0.1 });
      glaze(g, sh, x, y - hh * 0.5, w * 0.8, hh * 0.6, m.cloud, 0.5);
    }
  }
}
// The moon in a phase: 0 new, 0.25 first quarter (lit on the right), 0.5 full, 0.75 last quarter, 1 new again.
// k: strength. A faint earthshine shows the dark part; a soft halo grows with the light.
export function drawMoon(g, x, y, r, phase = 0.5, k = 1) {
  if (k <= 0) return;
  const f = ((phase % 1) + 1) % 1, lit = 0.5 - 0.5 * Math.cos(f * TAU), kx = Math.cos(f * TAU), side = f < 0.5 ? 1 : -1;
  g.save(); g.globalAlpha *= k;
  pool(g, x, y, r * 4.5, r * 4.5, '#f4e6c0', 0.08 + 0.14 * lit, 'lighter');
  g.fillStyle = 'rgba(200,206,230,0.1)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  if (lit > 0.01) {
    g.beginPath();
    for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI; g.lineTo(x + side * Math.cos(a) * r, y + Math.sin(a) * r); }
    for (let i = 24; i >= 0; i--) { const a = -Math.PI / 2 + i / 24 * Math.PI; g.lineTo(x + side * kx * Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = '#f7eed6'; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(214,200,170,0.5)';
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.15], [0.1, -0.4, 0.1], [0.35, -0.1, 0.12]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, rr * r, 0, TAU); g.fill(); }
    g.restore();
  }
  g.restore();
}
// the night sky (stars and moon) kept to where the sky shows (a layer's skyMask)
let SKYBUF = null;
export function nightSky(g, t, c, skyMask, k = 1, appear = -99, moonAt = MOODS.night.moon, moonK = 1, phase = 0.5, moonR = 40) {
  if (k <= 0 || !skyMask) return;
  if (!SKYBUF) SKYBUF = canvas(W, H, false);
  const b = SKYBUF.getContext('2d');
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H);
  cam(b, c, 1); softStars(b, t, k, appear); drawMoon(b, moonAt[0], moonAt[1], moonR, phase, moonK * k);
  b.globalCompositeOperation = 'destination-in'; b.drawImage(skyMask, -M, -MY, LW, LH); b.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(SKYBUF, 0, 0); g.restore();
}

// ================================================================ AMBIENT LIFE (functions of t, cheap per frame)
// the breeze: 0..1, slow gusts (shared by the grass, leaves and seeds so they move together)
export function breeze(t, seed = 3) { return clamp(0.35 + 0.45 * (noise1(t * 0.11, seed) - 0.5) * 2 * 0.5 + 0.2 * Math.sin(t * 0.37 + seed)); }
// live stalks of seeding grass: grassSpots(area, n, h, seed) -> stalks; swayGrass draws them bending with the breeze.
export function grassSpots(area, n = 40, h = [90, 180], seed = 11, o = {}) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const x = r.range(area.x0, area.x1), y = r.range(area.y0, area.y1), d = o.depth ? lerp(0.55, 1, (y - area.y0) / ((area.y1 - area.y0) || 1)) : 1;
    out.push({ x, y, h: r.range(...h) * d, lean: r.gauss(o.lean ?? 0.06, 0.1), kind: r() < 0.4 ? 0 : r() < 0.6 ? 1 : 2, c: Math.floor(r() * 4), ph: r() * TAU, s: (o.s ?? 1) * d });
  }
  return out.sort((a, b) => a.y - b.y);
}
const LIVECOL = {
  dusk: { st: ['#a49a5c', '#8e8e50', '#b8a060', '#9c8a58'], hd: ['#e8c47c', '#f0d090', '#d8b070', '#f4dca0'] },
  evening: { st: ['#8c8058', '#7a7650', '#9c8a5c', '#867a54'], hd: ['#d8a87c', '#e4bc8c', '#c89a74', '#e8c49c'] },
  night: { st: ['#3e4866', '#46506c', '#384260', '#4c5470'], hd: ['#6a7498', '#7a84a4', '#5c668c', '#8890b0'] },
  'summer-night': { st: ['#4a4868', '#544e6c', '#424062', '#5a5070'], hd: ['#8a7c9c', '#9a8aa8', '#7a6e94', '#a898b0'] },
};
export function swayGrass(g, spots, t, mood = 'dusk', k = 1, wind = null) {
  const P = LIVECOL[MD(mood).name] || LIVECOL.dusk, b = wind ?? breeze(t);
  g.save(); g.lineCap = 'round';
  for (const s of spots) {
    const sway = (Math.sin(t * 1.1 + s.ph + s.x * 0.004) * 0.05 + b * 0.12) * k;
    grassStalk(g, s.x, s.y, s.h, s.lean + sway, s.kind, P.st[s.c], P.hd[s.c], s.s, 0.92);
  }
  g.restore();
}
// fireflies: little green-gold lights that glow and fade, drifting slowly (k: strength)
export function glowFlies(g, t, n, area, seed = 21, k = 1) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = area.x0 + (area.x1 - area.x0) * noise1(t * 0.04 + i * 3.1, seed + i), y = area.y0 + (area.y1 - area.y0) * noise1(t * 0.035 + i * 5.7, seed + i + 50);
    const glow = Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + (i % 5) * 0.21) + i * 1.3), 2) * k;
    if (glow < 0.04) continue;
    const R = 16 + (i % 3) * 4, grd = g.createRadialGradient(x, y, 0, x, y, R);
    grd.addColorStop(0, `rgba(250,250,190,${0.9 * glow})`); grd.addColorStop(0.18, `rgba(220,240,130,${0.4 * glow})`); grd.addColorStop(1, 'rgba(200,220,100,0)');
    g.fillStyle = grd; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  g.restore();
}
// a few leaves drifting down, turning over (oak greens and the first gold)
export function driftLeaves(g, t, n = 4, area = { x0: 0, x1: 1300, y0: 80, y1: 900 }, seed = 5, k = 1, mood = 'dusk') {
  if (k <= 0) return;
  const night = isNight(MD(mood)), cols = night ? ['#4a5470', '#56607a', '#5e5a6e'] : ['#7f9a52', '#a8a050', '#c8a050', '#6f8a46'];
  for (let i = 0; i < n; i++) {
    const period = 16 + 6 * noise1(i, seed), ph = (((t + i * period / n) % period) + period) % period / period;
    const x = area.x0 + (area.x1 - area.x0) * noise1(i * 7.1, seed + 1) + Math.sin(ph * 9 + i) * 70 + ph * 120 * breeze(t), y = lerp(area.y0, area.y1, ph);
    const a = Math.sin(ph * Math.PI) * k; if (a < 0.03) continue;
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(ph * 10 + i); g.scale(1, Math.cos(t * 2.2 + i)); oakLeaf(g, 0, 0, 9, 0, rgba(cols[i % cols.length], 0.92)); g.restore();
  }
}
// thistledown seeds floating on the warm air: tiny parachutes catching the light
export function thistledown(g, t, n = 6, area = { x0: 0, x1: 1920, y0: 200, y1: 800 }, seed = 7, k = 1, col = '255,248,232') {
  if (k <= 0) return;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const sp = 0.012 + 0.008 * noise1(i, seed), u = (t * sp + noise1(i * 3.3, seed + 1)) % 1;
    const x = area.x0 + (area.x1 - area.x0) * u, y = area.y0 + (area.y1 - area.y0) * noise1(i * 5.1 + t * 0.02, seed + 2) + Math.sin(t * 0.6 + i) * 16;
    const a = Math.sin(u * Math.PI) * 0.8 * k; if (a < 0.03) continue;
    g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = 0.9;
    for (let q = 0; q < 7; q++) { const aa = -Math.PI / 2 + (q - 3) * 0.32 + Math.sin(t + i) * 0.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * 7, y + Math.sin(aa) * 7); g.stroke(); }
    g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y + 1.5, 1.4, 0, TAU); g.fill();
  }
  g.restore();
}
// golden motes in the low sun (dusk), drifting up
export function sunMotes(g, t, n = 30, area = { x0: 300, x1: 1700, y0: 300, y1: 880 }, seed = 5, k = 1) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const u = noise1(i * 7.3, seed), v = ((t * 0.012 * (0.6 + noise1(i, seed + 3))) + noise1(i * 3.1, seed + 9)) % 1;
    const x = area.x0 + u * (area.x1 - area.x0) + Math.sin(t * 0.3 + i) * 12, y = area.y1 - v * (area.y1 - area.y0);
    const a = Math.sin(v * Math.PI) * (0.3 + 0.3 * Math.sin(t * 1.3 + i * 2)) * k; if (a <= 0.02) continue;
    g.fillStyle = `rgba(255,232,180,${a})`; g.beginPath(); g.arc(x, y, 1.2 + (i % 3) * 0.6, 0, TAU); g.fill();
  }
  g.restore();
}
// mist lying low and drifting (k strength, centred on page y)
let MIST = null;
function mistSprite() {
  if (MIST) return MIST;
  const w = 2600, h = 260, c = canvas(w, h, false), g = c.getContext('2d'), r = rng(909);
  g.filter = 'blur(18px)';
  for (let i = 0; i < 70; i++) { const x = r() * w, y = h * 0.5 + r.gauss(0, h * 0.13), rx = r.range(120, 360), ry = r.range(12, 34), a = r.range(0.12, 0.3);
    for (const ox of [0, w, -w]) { g.fillStyle = `rgba(255,248,244,${a})`; g.beginPath(); g.ellipse(x + ox, y, rx, ry, 0, 0, TAU); g.fill(); } }
  return (MIST = c);
}
export function mist(g, t, k = 1, y = 680) {
  if (k <= 0) return;
  const s = mistSprite();
  g.save();
  for (const [sp, dy, sc, al] of [[5, -30, 0.8, 0.7], [9, 20, 1, 1], [13, 80, 1.2, 0.7]]) {
    const off = ((t * sp) % s.width + s.width) % s.width; g.globalAlpha = k * al;
    for (let x = -M - off; x < W + M; x += s.width) g.drawImage(s, x, y + dy - s.height * sc / 2, s.width, s.height * sc);
  }
  g.restore();
}
// an owl on a branch: a soft dark silhouette with pale eyes that blink; it turns its head now and then. s 1 = ~70 px tall
export function owl(g, t, x, y, s = 1, k = 1, mood = 'night') {
  if (k <= 0) return;
  const q = Math.sin(t * 0.21), turn = q > 0.6 ? 1 : q < -0.7 ? -1 : 0, bl = ((t + 1.3) % 5.3) < 0.18;
  const body = MD(mood).name === 'dusk' ? '#5a4a44' : '#24263e';
  g.save(); g.globalAlpha *= k; g.translate(x, y); g.scale(s, s);
  g.fillStyle = body;
  g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-22, -24, -12, -40); g.quadraticCurveTo(0, -46, 12, -40); g.quadraticCurveTo(22, -24, 15, 0); g.quadraticCurveTo(0, 6, -15, 0); g.fill();
  g.save(); g.translate(turn * 3, 0);
  g.beginPath(); g.ellipse(0, -50, 15, 13, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-12, -56); g.lineTo(-11, -67); g.lineTo(-4, -60); g.closePath(); g.moveTo(12, -56); g.lineTo(11, -67); g.lineTo(4, -60); g.closePath(); g.fill();
  if (!bl) { g.fillStyle = 'rgba(250,220,150,0.9)'; for (const ex of [-6, 6]) { if (turn && Math.sign(ex) !== turn) continue; g.beginPath(); g.arc(ex + turn * 3, -51, 3, 0, TAU); g.fill(); } }
  g.restore();
  g.restore();
}
// moths fluttering round a light (at = [x, y])
export function moths(g, t, n = 2, at = [0, 0], seed = 9, R = 60) {
  g.save(); g.fillStyle = 'rgba(240,226,200,0.75)';
  for (let i = 0; i < n; i++) { const a = t * (1.3 + i * 0.4) + i * 2, x = at[0] + Math.cos(a) * R * (0.6 + 0.4 * noise1(t * 0.3, seed + i)), y = at[1] + Math.sin(a * 1.3) * R * 0.5, f = Math.abs(Math.sin(t * 22 + i));
    g.beginPath(); g.ellipse(x - 3, y, 4, 2.5 + f * 2, 0.4, 0, TAU); g.ellipse(x + 3, y, 4, 2.5 + f * 2, -0.4, 0, TAU); g.fill(); }
  g.restore();
}
export function flicker(t, seed = 0) { return 0.88 + 0.07 * noise1(t * 2.3, 31 + seed) + 0.05 * Math.sin(t * 7.3 + seed) * noise1(t * 0.9, 32 + seed); }
// warm light round a flame at (x, y), radius R
export function candleGlow(g, t, x, y, R = 260, k = 1, seed = 0) {
  if (k <= 0) return;
  const f = flicker(t, seed);
  g.save(); g.globalCompositeOperation = 'lighter';
  pool(g, x, y, R * (0.96 + 0.04 * f), R * 0.9, '#ffb050', 0.16 * k * f);
  pool(g, x, y, R * 0.35, R * 0.32, '#ffe6a8', 0.2 * k * f);
  g.restore();
}
// a little painted flame (teardrop) standing on (x, y), h tall, swaying
export function flame(g, t, x, y, h = 26, k = 1, seed = 0) {
  if (k <= 0) return;
  const f = flicker(t, seed), sway = (noise1(t * 1.7, 40 + seed) - 0.5) * h * 0.25, hh = h * (0.9 + 0.15 * f);
  g.save(); g.globalAlpha *= k;
  g.globalCompositeOperation = 'lighter'; pool(g, x, y - hh * 0.4, h * 1.4, h * 1.6, '#ffc060', 0.35 * f);
  g.globalCompositeOperation = 'source-over';
  const fl = (w, hgt, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w, y - hgt * 0.15); g.quadraticCurveTo(x - w, y - hgt * 0.55, x + sway, y - hgt); g.quadraticCurveTo(x + w, y - hgt * 0.55, x + w, y - hgt * 0.15); g.quadraticCurveTo(x, y + w * 0.6, x - w, y - hgt * 0.15); g.fill(); };
  fl(h * 0.2, hh, 'rgba(255,170,60,0.9)'); fl(h * 0.12, hh * 0.72, 'rgba(255,236,170,0.95)');
  g.restore();
}

// ================================================================ THE LION'S GLADE at the forest edge (2x)
// The great old oak stands left of centre, its crown spreading over the lion's spot; the forest lies dark behind
// and to the left, the meadow of tall seeding grass opens to the right toward soft hills and the low sun (or moon).
// Ground: about y 660 at the forest's foot, the lion lies at y 842; the mouse's run comes in from the right.
const OAK_X = 430, OAK_G = 822;
const gladeGround = (x) => 846 + 6 * Math.sin(x * 0.004 + 1) + 4 * Math.sin(x * 0.011);
export const GLADE = {
  oak: { x: OAK_X, ground: OAK_G },
  lion: { x: 930, y: 846, s: 0.82 },                 // the lion's sleeping spot (makeLion origin, facing left), and his scale
  nose: [658, 792],                                   // about where his nose is when he sleeps there
  under: { x: 930, y: 846, s: 0.82 },                 // the friends' spot under the tree on summer nights (the same hollow)
  mousePath: [[2040, 862], [1700, 872], [1420, 866], [1260, 872], [1180, 860], [900, 812], [700, 790], [640, 800], [560, 852], [380, 870], [-120, 880]], // right to left, over his nose
  groundAt: gladeGround,
  moon: [1480, 190], sun: MOODS.dusk.sun,
  owl: [150, 474],                                    // a perch on the long low limb (the owl sits here at night)
  mouseS: 0.55,                                       // a good mouse scale at the lion's spot
};
const GREF = {};
function gladeFar(g, seed = 300) {
  const r = rng(seed);
  // far hills under the sunset, a hazy tree line on them
  const h1 = hillLine(-M - 40, W + M + 40, 610, 60, seed, 30, 0.0019);
  hillBand(g, h1, 760, C.far.map((c) => mix(c, '#e8d8cc', 0.35)), seed + 1, { inkA: 0.25 });
  for (let i = 0; i < 30; i++) { const x = 900 + i * 40 + r.gauss(0, 12); roundTree(g, x, yOn(h1, x) + 10, r.range(10, 20), seed + 10 + i, { haze: 0.55, hazeCol: '#e4d8cc', inkA: 0.25 }); }
  const h2 = hillLine(-M - 40, W + M + 40, 652, 36, seed + 5, 30, 0.003);
  hillBand(g, h2, 780, C.hill.map((c) => mix(c, '#e8dcc4', 0.2)), seed + 6, { inkA: 0.32 });
  for (let i = 0; i < 9; i++) { const x = 1150 + i * 110 + r.gauss(0, 30); roundTree(g, x, yOn(h2, x) + 8, r.range(18, 30), seed + 40 + i, { haze: 0.3, hazeCol: '#e8dcc4', inkA: 0.35 }); }
  // the forest: a back row of crowns, the dark forest floor with trunks, then the edge trees, receding to the right
  const top = (x) => 360 + Math.max(0, x - 300) * 0.16 + 26 * Math.sin(x * 0.013 + 2);
  for (let x = -M - 40; x < 1500; x += r.range(60, 90)) { const R = lerp(120, 50, clamp((x + 100) / 1600)); roundTree(g, x, top(x) + R * 1.9, R, seed + 100 + Math.round(x), { haze: 0.4, hazeCol: '#c8c4b8', cols: C.dark.concat(['#566a40']), inkA: 0.3, tall: 0.9 }); }
  const floorTop = []; for (let x = -M - 40; x <= 1560; x += 40) floorTop.push([x, top(x) + 110]);
  const floor = floorTop.concat([[1560, 700], [-M - 40, 700]]);
  wash(g, smooth(floor), { color: '#3a4630', opacity: 0.96, seed: seed + 3, under: '#4a5040', bleed: 0.02, layers: 16 });
  g.save(); path(g, smooth(floor)); g.clip();
  for (let x = -M; x < 1520; x += r.range(34, 70)) { const w = lerp(26, 8, clamp((x + 100) / 1600)) * r.range(0.6, 1.3), y0 = top(x) + 60;
    wash(g, rect(x - w / 2, y0, x + w / 2, 700), { color: r.pick(['#5a5648', '#4c4a40', '#68604e']), opacity: 0.8, seed: seed + 200 + Math.round(x), bleed: 0.02, layers: 6, edge: 0.2 }); }
  g.filter = 'blur(10px)'; g.fillStyle = 'rgba(30,36,24,0.5)'; g.fillRect(-M, 560, 1600, 80); g.restore();
  // edge crowns closer in, leaning out over the meadow
  for (let x = 700; x < 1520; x += r.range(70, 110)) { const R = lerp(110, 60, clamp((x - 700) / 820)); clump(g, x, top(x) + R * 0.7, R, seed + 400 + Math.round(x), { cols: ['#56703a', '#4e6636', '#64803e', '#7a9048'], lightX: 0.3 }); }
}
function gladeMeadow(g, seed = 500) {
  const r = rng(seed);
  // the meadow from the forest's foot to us: broken greens and straw golds
  const edge = []; for (let x = -M - 40; x <= W + M + 40; x += 40) edge.push([x, x < 1500 ? 668 + 8 * Math.sin(x * 0.01) : lerp(668, 646, clamp((x - 1500) / 500))]);
  const sh = edge.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  brushW(g, sh, C.grass.concat(['#c0b878', '#b4ac70']), { seed, count: 420, angle: (x) => -0.04 + noise1(x * 0.003, seed) * 0.3, width: [10, 40], len: [30, 160], alpha: [0.12, 0.3], base: 0.5, under: true, lifts: 0.15 });
  hatch(g, sh, { color: shade(C.grass[1], 0.35), count: 7000, len: 10, width: 1, alpha: 0.34, seed: seed + 1, dir: () => -Math.PI / 2 + 0.1, curve: 0.5, density: (x, y) => 0.3 + 0.7 * clamp((y - 660) / 300) });
  hatch(g, sh, { color: INKC, count: 1800, len: 9, width: 0.8, alpha: 0.3, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5, density: (x, y) => clamp((y - 660) / 500) });
  // a shady hollow at the forest's foot
  g.save(); path(g, sh); g.clip(); g.filter = 'blur(20px)'; g.fillStyle = 'rgba(50,60,40,0.4)'; g.fillRect(-M, 650, 1500, 50); g.restore();
  // a trodden mouse-run through the grass, paler, coming in from the right toward the tree
  const run = smooth(GLADE.mousePath.slice(0, 6).map(([x, y]) => [x, y + 6]), false, 6);
  g.save(); g.filter = 'blur(6px)'; g.strokeStyle = rgba('#d8c89c', 0.55); g.lineWidth = 34; g.lineCap = 'round'; path(g, run, false); g.stroke(); g.restore();
  // tall seeding grass: a distant band at the forest's foot, then deeper grass over the meadow (smaller far away)
  tallGrass(g, -M, W + M, 676, 70, 1100, seed + 3, { sc: 0.7 });
  tallGrass(g, 1100, W + M, (x) => 720 + r.range(0, 60), 120, 700, seed + 4, { sc: 0.9 });
  tallGrass(g, -M, 380, (x) => 720 + r.range(0, 70), 110, 260, seed + 5, { sc: 0.9 });
  // foxgloves and campion along the forest edge, buttercups, daisies, cow parsley and harebells in the grass
  for (let i = 0; i < 7; i++) foxglove(g, r.range(-60, 1400), r.range(672, 700), r.range(90, 150), seed + 20 + i);
  for (let i = 0; i < 220; i++) { const y = r.range(690, 960), x = r.range(-M, W + M); if (Math.abs(x - GLADE.lion.x) < 300 && y > 760 && y < 880) continue;
    flowerAt(g, x, y, 0.5 + (y - 680) / 300, i % 5, seed + 100 + i); }
  for (let i = 0; i < 160; i++) { const y = r.range(740, 1100), x = r.range(-M, W + M); grassFlicks(g, x, y, 8 + (y - 660) * 0.06, { seed: seed + 400 + i, n: 6, colors: C.grass, inkA: 0.4 }); }
}
// the great oak: back clumps (dark), roots, trunk and limbs, front clumps; returns refs for the light passes
function gladeOak(g, seed = 700) {
  const r = rng(seed), x = OAK_X, gy = OAK_G;
  // its soft shadow pool on the ground under the crown
  g.save(); g.filter = 'blur(24px)'; g.fillStyle = 'rgba(60,70,40,0.35)'; g.beginPath(); g.ellipse(x + 220, gy + 26, 620, 70, 0, 0, TAU); g.fill(); g.restore();
  const limbs = [
    [[x - 20, gy - 230], [x - 150, gy - 300], [x - 300, gy - 340], [x - 470, gy - 356], [x - 620, gy - 380]],  // the long low limb (the owl's perch)
    [[x - 10, gy - 300], [x - 110, gy - 420], [x - 230, gy - 540], [x - 330, gy - 640]],
    [[x + 4, gy - 320], [x - 10, gy - 460], [x + 20, gy - 600], [x + 10, gy - 720]],
    [[x + 14, gy - 300], [x + 140, gy - 420], [x + 280, gy - 520], [x + 380, gy - 600]],
    [[x + 20, gy - 250], [x + 190, gy - 320], [x + 380, gy - 380], [x + 560, gy - 420], [x + 700, gy - 470]],  // reaching out over the lion
  ];
  const cw = 680, cy = gy - 500, back = [], front = [];
  for (let i = 0; i < 30; i++) { const u = r.range(-1, 1), v = r.range(-1, 0.6); if (u * u + v * v > 1.05) { i--; continue; } back.push([x + 40 + u * cw, cy + v * 230, r.range(100, 150)]); }
  for (const L of limbs) { const e = L[L.length - 1], m = L[L.length - 2]; front.push([e[0] + r.gauss(0, 16), e[1] - 30 + r.gauss(0, 12), r.range(100, 130)]); front.push([m[0] + r.gauss(0, 20), m[1] - 50, r.range(80, 110)]); }
  for (const L of limbs) for (let q = 1; q < L.length - 2; q++) front.push([L[q][0] + r.gauss(0, 20), L[q][1] - 40, r.range(70, 95)]);
  for (let i = 0; i < 12; i++) front.push([x + 40 + r.range(-0.85, 0.85) * cw, cy - r.range(40, 200), r.range(85, 120)]);
  front.sort((a, b) => b[1] - a[1]);
  for (const [i, [cx, cyy, rr]] of back.entries()) clump(g, cx, cyy, rr, seed + 100 + i, { dark: 0.32 });
  // roots: one snaking right behind the lion's spot, one to the left, a knobbly one curling toward us
  const roots = [
    [[x + 40, gy - 40], [x + 140, gy - 6], [x + 260, gy + 8], [x + 380, gy + 4], [x + 470, gy + 12]],
    [[x - 40, gy - 40], [x - 140, gy - 4], [x - 250, gy + 14], [x - 360, gy + 26]],
    [[x + 10, gy - 20], [x + 50, gy + 24], [x + 130, gy + 48], [x + 200, gy + 54]],
    [[x - 20, gy - 20], [x - 70, gy + 30], [x - 150, gy + 58]],
  ];
  // the trunk: broad, gnarled, with a flared foot
  const bark = { bark: '#766a5c' };
  const trunk = limb(g, [[x + 4, gy + 30], [x - 14, gy - 100], [x + 6, gy - 220], [x, gy - 330]], 200, 130, seed + 1, { hatchK: 6, ...bark });
  limbs.forEach((L, i) => limb(g, L, i === 0 || i === 4 ? 70 : 56, 16, seed + 2 + i, { hatchK: 3, dir: () => 0, ...bark }));
  roots.forEach((L, i) => limb(g, L, i < 2 ? 80 : 60, 14, seed + 20 + i, { lw: 1.8, dir: () => 0, ...bark }));
  const foot = smooth([[x - 130, gy + 30], [x - 90, gy - 40], [x - 80, gy - 150], [x + 90, gy - 150], [x + 100, gy - 40], [x + 140, gy + 30], [x, gy + 46]]);
  wash(g, foot, { color: C.bark, opacity: 0.9, seed: seed + 30, bleed: 0.02, layers: 12 });
  hatch(g, foot, { count: 300, len: 24, width: 0.9, alpha: 0.36, seed: seed + 31, dir: () => -Math.PI / 2, curve: 0.3 });
  // a knot hole, ivy climbing the trunk, moss and toadstools among the roots
  wash(g, ellipse(x + 10, gy - 200, 20, 32, 20), { color: '#2e241c', opacity: 0.95, seed: seed + 32 });
  penLine(g, ellipse(x + 10, gy - 200, 24, 36, 20), { closed: true, w: 2, alpha: 0.6, seed: seed + 33 });
  for (let k = 0; k < 60; k++) { const v = k / 60, ix = x - 60 + Math.sin(v * 9) * 26 + v * 30, iy = gy - v * 300; oakLeaf(g, ix + r.gauss(0, 8), iy, r.range(6, 9), r() * TAU, rgba(r.pick(['#3e5a30', '#4a6a36', '#5a7a40']), 0.9)); }
  g.save(); path(g, foot); g.clip(); for (let k = 0; k < 120; k++) { g.fillStyle = rgba(r.pick(['#8aa060', '#a8b070', '#6a8a48']), 0.6); g.beginPath(); g.ellipse(x + r.gauss(0, 80), gy - r() * 60 + 20, r.range(3, 7), r.range(2, 4), 0, 0, TAU); g.fill(); } g.restore();
  for (const [mx, my, ms] of [[x - 190, gy + 22, 1], [x - 160, gy + 30, 0.7], [x + 300, gy + 18, 0.8]]) {
    const cap = smooth([[mx - 12 * ms, my - 10 * ms], [mx, my - 20 * ms], [mx + 12 * ms, my - 10 * ms], [mx, my - 7 * ms]]);
    g.fillStyle = '#efe6d2'; g.fillRect(mx - 2.5 * ms, my - 10 * ms, 5 * ms, 10 * ms); wash(g, cap, { color: '#c8643e', opacity: 0.95, seed: seed + 40 + mx, layers: 6 });
    g.fillStyle = 'rgba(255,250,240,0.9)'; g.beginPath(); g.arc(mx - 4 * ms, my - 14 * ms, 1.6 * ms, 0, TAU); g.arc(mx + 4 * ms, my - 12 * ms, 1.3 * ms, 0, TAU); g.fill();
    ink(g, cap, { closed: true, width: 0.8, alpha: 0.6 });
  }
  const shapes = [];
  for (const [i, [cx, cyy, rr]] of front.entries()) shapes.push(clump(g, cx, cyy, rr, seed + 200 + i));
  GREF.front = front; GREF.trunk = trunk.sh; GREF.limbs = limbs;
}
// the foreground corners (over the actors): long grass, cow parsley, a dock leaf, buttercups
function gladeFront(g, seed = 900) {
  const r = rng(seed);
  const dock = (x, y, L, a, sd) => { const sh = smooth([[x, y], [x + Math.cos(a - 0.3) * L * 0.5, y + Math.sin(a - 0.3) * L * 0.5], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.cos(a + 0.3) * L * 0.5, y + Math.sin(a + 0.3) * L * 0.5]]);
    wash(g, sh, { color: r.pick(['#5e7a40', '#6a8648', '#4e6a38']), opacity: 0.95, seed: sd, under: true, layers: 12 }); ink(g, sh, { closed: true, width: 1.2, alpha: 0.6, seed: sd + 1 });
    penLine(g, [[x, y], [x + Math.cos(a) * L * 0.9, y + Math.sin(a) * L * 0.9]], { color: '#3e5a30', w: 1.6, alpha: 0.7 }); };
  for (let k = 0; k < 5; k++) dock(r.range(-80, 140), r.range(1060, 1120), r.range(110, 170), -Math.PI / 2 + r.gauss(0.4, 0.5), seed + k * 3);
  for (let k = 0; k < 3; k++) flowerAt(g, 60 + k * 60, 1080, 2.4, 3, seed + 20 + k);
  tallGrass(g, -M, 260, (x) => 1110, 260, 140, seed + 30, { sc: 1.8, lean: 0.14, inkK: 0.3 });
  tallGrass(g, 1680, W + M, (x) => 1110, 280, 150, seed + 31, { sc: 1.8, lean: -0.12, inkK: 0.3 });
  for (let k = 0; k < 12; k++) flowerAt(g, r.range(1600, 1960), r.range(1040, 1110), 1.8, k % 2 ? 0 : 1, seed + 40 + k);
  for (let i = 0; i < 30; i++) grassFlicks(g, r.range(-M, W + M), r.range(1080, 1140), r.range(40, 70), { seed: seed + 60 + i, n: 6, colors: C.grass, inkA: 0.4 });
}
// the light pass per mood, over the glazed land
function gladeLight(g, m) {
  const x = OAK_X, gy = OAK_G;
  if (m.name === 'dusk') {
    // long violet shadows reaching left from the low sun on the right; gold on the sunward edges; warm meadow
    softShadow(g, smooth([[x + 90, gy + 10], [x - 90, gy + 6], [x - 700, gy + 50], [x - 760, gy + 80], [x + 60, gy + 60]]), m, 0.35, 10, 801);
    softShadow(g, ellipse(x + 200, gy + 20, 640, 60, 20), m, 0.3, 14, 802);
    g.save(); g.globalCompositeOperation = 'screen';
    pool(g, m.sun[0], 700, 900, 220, '#ffcf90', 0.35); pool(g, 1400, 840, 700, 140, '#ffd8a0', 0.18);
    g.filter = `blur(${3 * RES}px)`; g.lineCap = 'round';
    g.filter = 'none'; for (const [cx, cy, rr] of GREF.front) { if (cx < x - 200) continue; pool(g, cx + rr * 0.45, cy - rr * 0.1, rr * 0.6, rr * 0.5, '#ffc888', 0.32 * clamp((cx - x + 200) / 900)); }
    g.restore();
    // dapples of sunlight through the leaves on the shaded ground
    g.save(); g.globalCompositeOperation = 'screen'; g.filter = `blur(${4 * RES}px)`; const r = rng(803);
    for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(255,210,140,${r.range(0.15, 0.3)})`; g.beginPath(); g.ellipse(r.range(x - 400, x + 800), r.range(gy - 10, gy + 90), r.range(16, 40), r.range(4, 9), 0, 0, TAU); g.fill(); }
    g.restore();
  } else {
    const sn = m.name === 'summer-night';
    g.save(); g.globalCompositeOperation = 'multiply';
    const dg = g.createLinearGradient(0, 640, 0, H + MY); dg.addColorStop(0, 'rgba(255,255,255,0)'); dg.addColorStop(1, sn ? 'rgba(110,90,140,0.45)' : 'rgba(70,80,130,0.5)'); g.fillStyle = dg; g.fillRect(-M, 640, LW, LH);
    g.restore();
    softShadow(g, ellipse(x + 200, gy + 20, 620, 64, 20), m, 1, 14, 811);
    // moonlight on the tops of the crown and the meadow toward the moon
    g.save(); g.globalCompositeOperation = 'screen'; g.filter = `blur(${4 * RES}px)`; g.lineCap = 'round';
    g.filter = 'none'; for (const [cx, cy, rr] of GREF.front) pool(g, cx + rr * 0.2, cy - rr * 0.45, rr * 0.6, rr * 0.3, sn ? '#c8bcf0' : '#b4c4fa', 0.22); pool(g, GLADE.moon[0], 680, 800, 140, sn ? '#a890c0' : '#7080b0', 0.25);
    if (sn) pool(g, 1500, 640, 900, 90, '#d0a0a0', 0.2);
    g.restore();
  }
}
const GL = {};
let GLBASE = null;
function gladeBase() {
  if (GLBASE) return GLBASE;
  const far = tm('glade-far', () => hlayer((g) => gladeFar(g)));
  const near = tm('glade-near', () => hlayer((g) => { gladeMeadow(g); gladeOak(g); }));
  const front = tm('glade-front', () => hlayer((g) => gladeFront(g)));
  return (GLBASE = { far, near, front });
}
// Builds the glade for a mood (cached): { back (sky + far land), near, front, skyMask }
export function gladeLayers(mood = 'dusk') {
  const m = MD(mood);
  if (GL[m.name]) return GL[m.name];
  const B = gladeBase();
  const back = tm('glade-sky', () => hlayer((g) => paintSky(g, m, { hz: 640, seed: 7 })));
  const far = cloneC(B.far), near = cloneC(B.near), front = cloneC(B.front);
  tm('glade-glaze', () => { moodGlaze(far, m, RES, 9); moodGlaze(near, m, RES, 10); moodGlaze(front, m, RES, 11); });
  { const g = pageG(far); g.save(); g.globalCompositeOperation = 'source-atop'; const hg = g.createLinearGradient(0, 430, 0, 740); hg.addColorStop(0, rgba(m.haze, 0)); hg.addColorStop(0.55, rgba(m.haze, m.hazeK)); hg.addColorStop(1, rgba(m.haze, 0)); g.fillStyle = hg; g.fillRect(-M, 430, LW, 310);
    if (m.sun) { g.globalCompositeOperation = 'screen'; pool(g, m.sun[0], m.sun[1] + 50, 600, 130, m.glow, 0.4); } g.restore(); }
  tm('glade-light', () => { const keep = cloneC(near); gladeLight(pageG(near), m); const g = near.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore(); });
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  { const g = pageG(front); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = { night: 'rgba(30,36,80,0.32)', 'summer-night': 'rgba(50,36,80,0.26)', dusk: 'rgba(110,60,90,0.14)' }[m.name]; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  grain(back, 0.2, 5); grain(near, 0.2, 6); grain(front, 0.2, 7);
  return (GL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
const GSPOTS = { back: null, front: null };
function gladeSpots() {
  if (!GSPOTS.back) {
    GSPOTS.back = grassSpots({ x0: 1180, x1: W + M, y0: 740, y1: 830 }, 46, [90, 160], 31, { depth: true, s: 0.9 }).concat(grassSpots({ x0: -M, x1: 300, y0: 760, y1: 840 }, 20, [90, 150], 33, { depth: true, s: 0.9 }));
    GSPOTS.front = grassSpots({ x0: -M, x1: 220, y0: 1090, y1: 1130 }, 16, [220, 330], 35, { s: 1.6, lean: 0.12 }).concat(grassSpots({ x0: 1720, x1: W + M, y0: 1090, y1: 1130 }, 16, [220, 340], 37, { s: 1.6, lean: -0.1 }));
  }
  return GSPOTS;
}
// The glade for one frame. c: camera (view()). o: behind(g) (before the actors), actors(g), after(g); starsK, starsAppear,
// moonPhase (0..1, 0.5 full), moonK, moonAt; fireflies (count); ambient (default on); breeze (override 0..1); owl (default on at night).
export function drawGlade(g, t, c, mood = 'dusk', o = {}) {
  const m = MD(mood), L = gladeLayers(m), amb = o.ambient !== false, S = gladeSpots(), wind = o.breeze ?? null;
  drawH(g, c, L.back);
  if (isNight(m)) nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, o.moonAt ?? GLADE.moon, o.moonK ?? 1, o.moonPhase ?? 0.5, o.moonR ?? 40);
  cam(g, c, 1);
  if (amb) mist(g, t, m.name === 'dusk' ? 0.25 : 0.3, 680);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.back, t, m, 1, wind);
  if (amb && isNight(m) && o.owl !== false) owl(g, t, GLADE.owl[0], GLADE.owl[1], 1, 1, m);
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.front, t, m, 1, wind);
  if (amb) {
    if (m.name === 'dusk') { sunMotes(g, t, 30, { x0: 500, x1: 1800, y0: 300, y1: 860 }, 5); driftLeaves(g, t, 3, { x0: 100, x1: 1200, y0: 120, y1: 880 }, 5, 1, m); thistledown(g, t, 5, { x0: 900, x1: 1920, y0: 380, y1: 760 }, 7, 0.8); }
    else if (m.name === 'night') glowFlies(g, t, o.fireflies ?? 10, { x0: 0, x1: 1900, y0: 560, y1: 880 }, 21, 0.8);
    else { glowFlies(g, t, o.fireflies ?? 26, { x0: -60, x1: 1980, y0: 420, y1: 900 }, 41, 1); thistledown(g, t, 4, { x0: 600, x1: 1920, y0: 380, y1: 760 }, 9, 0.5, '230,220,250'); }
  }
  if (o.after) o.after(g);
}

// ================================================================ THE MEADOW RUN: side-on, multiplane (a mouse's-eye view)
// Seven planes painted wide and drawn far to near, each sliding left by scroll * k (the mouse runs left to right and the
// camera keeps pace with her, so the path under her feet moves at k = 1 and the near blades stream past fastest):
//   sky (0.03), far (0.1: blue hills, the far forest), mid (0.3: the meadow with round trees, the forest at the end),
//   back (0.7: giant seeding grass and wildflowers behind the path), path (1: the trodden earth, the stream with its
//   stepping stones, the big oak roots, the ferns' feet), front (1: fern fronds arching over the path, drawn over her),
//   near (1.7: tall blades and seed heads sweeping past in front, with gaps so she stays in view).
// Scroll is in path units (page px of the path plane). Features arrive at page x 960 at RUN_PAN.streamAt 1200,
// rootsAt 2200, fernsAt 3100, forestAt 3800 (max 4000). RUN_PAN.groundAt(x, scroll): the walking line's page y at page x
// (over the stones and over the roots); hopAt(scroll): extra lift at page x 960 for her hops over the stream.
const RPAN = 4000, RSTREAM = 960 + 1200, RROOTS = 960 + 2200, RFERNS = 960 + 3100, RFOREST_MID = 960 + 3800 * 0.3;
const RHOPS = [RSTREAM - 140, RSTREAM - 50, RSTREAM + 50, RSTREAM + 140];
const hump = (u) => (Math.abs(u) < 1 ? Math.pow(Math.cos(u * Math.PI / 2), 2) : 0);
function runGround(X) {
  let y = 862 + 4 * Math.sin(X * 0.0041) + 3 * Math.sin(X * 0.013 + 1);
  y -= 66 * hump((X - RROOTS) / 230) + 34 * hump((X - RROOTS - 330) / 120);
  if (X > RHOPS[0] && X < RHOPS[3]) { const tops = [862, 872, 872, 862]; for (let i = 0; i < 3; i++) if (X <= RHOPS[i + 1]) return lerp(tops[i], tops[i + 1], (X - RHOPS[i]) / (RHOPS[i + 1] - RHOPS[i])); }
  return y;
}
function runHop(X) { for (let i = 0; i < 3; i++) if (X > RHOPS[i] && X < RHOPS[i + 1]) return 46 * Math.sin(Math.PI * (X - RHOPS[i]) / (RHOPS[i + 1] - RHOPS[i])); return 0; }
const RPL = [
  { name: 'sky', k: 0.03, y0: -MY, y1: 720, res: 1 },
  { name: 'far', k: 0.1, y0: 330, y1: 760, res: 2 },
  { name: 'mid', k: 0.3, y0: 380, y1: 860, res: 2 },
  { name: 'back', k: 0.7, y0: 160, y1: 900, res: 2 },
  { name: 'path', k: 1, y0: 640, y1: H + MY, res: 2 },
  { name: 'front', k: 1, y0: 380, y1: H + MY, res: 2 },
  { name: 'near', k: 1.7, y0: 260, y1: H + MY, res: 1 },
];
export const RUN_PAN = {
  max: RPAN, planes: RPL.map((p) => ({ name: p.name, k: p.k })),
  streamAt: 1200, rootsAt: 2200, fernsAt: 3100, forestAt: 3800,
  groundAt: (x, scroll) => runGround(x + scroll),
  hopAt: (scroll, x = 960) => runHop(x + scroll),
  worldX: (x, scroll) => x + scroll,
  mouseS: 1.1,                                            // a good scale for the mouse on this set (about 110 px long)
};
function runFar(g, x0, x1, seed = 1100) {
  const r = rng(seed), h1 = hillLine(x0, x1, 560, 70, seed, 30, 0.0016);
  hillBand(g, h1, 760, C.far.map((c) => mix(c, '#d8d0d8', 0.35)), seed + 1, { inkA: 0.25, count: 160 });
  for (let x = x0; x < x1; x += r.range(28, 46)) if (noise1(x * 0.004, seed) > 0.45) roundTree(g, x, yOn(h1, x) + 12, r.range(12, 22), seed + Math.round(x), { haze: 0.5, hazeCol: '#dcd4d4', inkA: 0.22 });
  const h2 = hillLine(x0, x1, 640, 40, seed + 3, 30, 0.0027);
  hillBand(g, h2, 760, C.hill.map((c) => mix(c, '#e0d8cc', 0.25)), seed + 4, { inkA: 0.3, count: 160 });
}
function runMid(g, x0, x1, seed = 1200) {
  const r = rng(seed), top = []; for (let x = x0; x <= x1; x += 40) top.push([x, 700 + 10 * Math.sin(x * 0.006)]);
  const sh = top.concat([[x1, 860], [x0, 860]]);
  brushW(g, sh, C.grass.concat(C.hay.slice(0, 2)), { seed, count: Math.round((x1 - x0) / 8), width: [10, 30], len: [40, 160], alpha: [0.12, 0.28], base: 0.55, under: true, lifts: 0.12 });
  hatch(g, sh, { color: shade(C.grass[1], 0.3), count: Math.round((x1 - x0) * 1.2), len: 7, width: 0.9, alpha: 0.32, seed: seed + 1, dir: () => -Math.PI / 2, curve: 0.4 });
  for (let x = x0 + 120; x < RFOREST_MID - 300; x += r.range(260, 520)) { const gy = 706 + r.range(0, 30); roundTree(g, x, gy, r.range(40, 70), seed + Math.round(x), { haze: 0.12, hazeCol: '#e4dcc8' }); }
  // the forest's edge at the end of the run: dark crowns and tall trunks
  for (let x = RFOREST_MID - 160; x < x1 + 100; x += r.range(40, 70)) roundTree(g, x, 720, r.range(70, 110), seed + 900 + Math.round(x), { cols: C.dark.concat(['#566a40']), tall: 2.2, inkA: 0.35 });
  for (let x = RFOREST_MID - 120; x < x1; x += r.range(50, 90)) wash(g, rect(x - 7, 560, x + 7, 724), { color: '#4e463c', opacity: 0.85, seed: seed + Math.round(x), layers: 6 });
  tallGrass(g, x0, x1, 712, 40, Math.round((x1 - x0) / 5), seed + 5, { sc: 0.6 });
}
function runBack(g, x0, x1, seed = 1300) {
  const r = rng(seed);
  // giant grass behind the path: from the mouse's height it towers like a wood
  tallGrass(g, x0, x1, (x) => 884 + r.range(-6, 6), 520, Math.round((x1 - x0) / 7), seed, { sc: 2.4, inkK: 0.25 });
  for (let x = x0; x < x1; x += r.range(140, 320)) {
    const k = r(), y = 884;
    if (k < 0.3) flowerAt(g, x, y, r.range(4.5, 6.5), 3, seed + Math.round(x));
    else if (k < 0.5) foxglove(g, x, y, r.range(380, 520), seed + Math.round(x));
    else if (k < 0.75) flowerAt(g, x, y, r.range(5, 8), 1, seed + Math.round(x));
    else flowerAt(g, x, y, r.range(5, 7.5), 2, seed + Math.round(x));
  }
  g.save(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(70,80,50,0.32)'; g.fillRect(x0, 850, x1 - x0, 50); g.restore();
}
function runPath(g, x0, x1, seed = 1400) {
  const r = rng(seed), line = []; for (let x = x0; x <= x1; x += 12) line.push([x, runGround(x)]);
  // earth and the grassy bank below the path
  const sh = line.concat([[x1, H + MY + 10], [x0, H + MY + 10]]);
  brushW(g, sh, C.earth.concat(C.path), { seed, count: Math.round((x1 - x0) / 6), width: [10, 34], len: [40, 180], alpha: [0.14, 0.3], base: 0.6, under: '#e4d4b8', lifts: 0.15 });
  const bank = line.map(([x, y]) => [x, y + 40 + 8 * Math.sin(x * 0.02)]).concat([[x1, H + MY + 10], [x0, H + MY + 10]]);
  brushW(g, bank, C.grass, { seed: seed + 1, count: Math.round((x1 - x0) / 7), width: [10, 30], len: [30, 120], alpha: [0.14, 0.3], base: 0.55, lifts: 0.1 });
  hatch(g, bank, { color: shade(C.grass[1], 0.35), count: Math.round((x1 - x0) * 2), len: 12, width: 1, alpha: 0.38, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5 });
  sketch(g, line, { alpha: 0.5, width: 1.2, seed: seed + 3 });
  for (let x = x0; x < x1; x += r.range(14, 40)) { const y = runGround(x); if (Math.abs(x - RSTREAM) < 170) continue; stone(g, x, y + r.range(6, 30), r.range(5, 12), r.range(3, 7), r.pick(C.stone), seed + Math.round(x), { lw: 0.7, inkA: 0.5 }); }
  for (let i = 0; i < (x1 - x0) / 30; i++) { const x = r.range(x0, x1); grassFlicks(g, x, runGround(x) + 44 + r.range(0, 120), r.range(16, 30), { seed: seed + 100 + i, n: 6, colors: C.grass, inkA: 0.4 }); }
  // the stream crossing the path: a little channel of water with stepping stones
  const sx = RSTREAM, water = smooth([[sx - 130, 880], [sx + 130, 880], [sx + 190, H + MY + 10], [sx - 190, H + MY + 10]]);
  wash(g, smooth([[sx - 160, 866], [sx + 160, 866], [sx + 230, H + MY + 10], [sx - 230, H + MY + 10]]), { color: '#8a7458', opacity: 0.95, seed: seed + 5, under: true, layers: 12 });
  brushW(g, water, C.water, { seed: seed + 6, count: 60, width: [8, 24], len: [40, 120], angle: () => 1.3, alpha: [0.2, 0.4], base: 0.8, under: '#e8eeea', lifts: 0.4 });
  for (let k = 0; k < 14; k++) { const y = r.range(890, 1120), w = lerp(130, 190, (y - 880) / 250) * r.range(0.3, 0.8); ink(g, [[sx - w, y], [sx, y - 2], [sx + w, y]], { color: '#4a6a72', width: 0.9, alpha: 0.4, wobble: 0.3, seed: seed + 20 + k }); }
  for (const [px, s] of [[RHOPS[1], 1], [RHOPS[2], 1.1]]) stone(g, px, 886, 64 * s, 30 * s, r.pick(C.stone), seed + 40 + px, { lw: 1.3 });
  for (let k = 0; k < 10; k++) stone(g, sx + r.range(-200, 200), r.range(900, 1100), r.range(14, 30), r.range(8, 14), r.pick(C.stone), seed + 60 + k);
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { const bx = sx + sd * r.range(150, 200); grassStalk(g, bx, 880, r.range(140, 240), sd * 0.1 + r.gauss(0, 0.06), 2, '#6a8448', '#8a9a5c', 1.8); }
  // the oak's great roots across the path: she runs up and over them
  const rl = []; for (let x = RROOTS - 300; x <= RROOTS + 480; x += 30) rl.push([x, runGround(x) + 30]);
  limb(g, rl, 80, 40, seed + 80, { lw: 2.2, dir: () => 0, bark: '#7a6c5c' });
  limb(g, [[RROOTS + 120, runGround(RROOTS + 120) + 40], [RROOTS + 260, 930], [RROOTS + 340, 1000]], 40, 12, seed + 81, { dir: () => 0, bark: '#7a6c5c' });
  for (let k = 0; k < 40; k++) { const x = RROOTS + r.range(-240, 400); g.fillStyle = rgba(r.pick(['#8aa060', '#a8b070', '#6a8a48']), 0.6); g.beginPath(); g.ellipse(x, runGround(x) + r.range(4, 26), r.range(3, 8), r.range(2, 4), 0, 0, TAU); g.fill(); }
  // the ferns' feet (their fronds are on the front plane)
  for (const fx of [RFERNS - 200, RFERNS + 60, RFERNS + 260]) fernClump(g, fx, 900, 160, seed + fx, { n: 6 });
}
function runFront(g, x0, x1, seed = 1500) {
  const r = rng(seed);
  // great fern fronds arching over the path from both sides
  for (const [fx, sd] of [[RFERNS - 260, 1], [RFERNS - 120, 1], [RFERNS + 120, -1], [RFERNS + 300, -1], [RFERNS + 420, 1]]) {
    frond(g, fx, 930, r.range(360, 460), -Math.PI / 2 + sd * 0.55, seed + fx, { bend: sd * 1.1 });
    frond(g, fx + sd * 30, 930, r.range(260, 340), -Math.PI / 2 + sd * 0.25, seed + fx + 1, { bend: sd * 0.9 });
  }
  // a dandelion and a clover patch on the bank now and then
  for (let x = x0 + 400; x < x1; x += r.range(500, 900)) { if (Math.abs(x - RSTREAM) < 300 || Math.abs(x - RFERNS) < 500) continue; flowerAt(g, x, 1000, 3.2, r() < 0.5 ? 0 : 1, seed + Math.round(x)); }
}
function runNear(g, x0, x1, seed = 1600) {
  const r = rng(seed);
  // a low band of grass along the bottom, and clusters of tall blades sweeping up in front (with gaps)
  tallGrass(g, x0, x1, H + MY + 10, 150, Math.round((x1 - x0) / 5), seed, { sc: 2.6, lean: 0.1, inkK: 0.3, cols: C.grass.map((c) => shade(c, 0.15)).concat(C.hay) });
  for (let x = x0 + 200; x < x1; x += r.range(380, 760)) {
    for (let k = 0; k < 9; k++) { const bx = x + r.gauss(0, 40), h = r.range(400, 760), lean = r.gauss(0.12, 0.12);
      const pts = [[bx, H + MY + 10], [bx + lean * h * 0.4, H + MY - h * 0.5], [bx + lean * h, H + MY - h]];
      const blade = ribbon(smooth(pts, false, 6), r.range(14, 24), 1);
      wash(g, blade, { color: shade(r.pick(C.grass), r.range(0.1, 0.3)), opacity: 0.92, seed: seed + k + Math.round(x), layers: 8, edge: 0.3 });
      if (r() < 0.4) grassStalk(g, bx + 10, H + MY + 10, h * 1.05, lean, r() < 0.5 ? 0 : 1, shade(C.hay[1], 0.2), C.hay[0], 4);
      ink(g, smooth(pts, false, 6), { width: 1, alpha: 0.35, seed: seed + 200 + k });
    }
  }
}
// --- the multiplane set (cached per mood)
const RPAR = {};
export function runParallax(mood = 'dusk') {
  const m = MD(mood);
  if (RPAR[m.name]) return RPAR[m.name];
  const arr = RPL.map((P) => {
    const res = P.res, x1 = W + M + Math.ceil(RPAN * P.k) + 80, w = x1 + M, h = P.y1 - P.y0;
    const c = canvas(w * res, h * res), g = c.getContext('2d');
    g.setTransform(res, 0, 0, res, M * res, -P.y0 * res);
    tm('run-' + P.name, () => {
      if (P.name === 'sky') paintSky(g, m, { hz: 640, seed: 41, x1: x1 + 200, moon: [1300, 170], clouds: m.sun ? 9 : 3, sunX: 1500 });
      else if (P.name === 'far') runFar(g, -M, x1);
      else if (P.name === 'mid') runMid(g, -M, x1);
      else if (P.name === 'back') runBack(g, -M, x1);
      else if (P.name === 'path') runPath(g, -M, x1);
      else if (P.name === 'front') runFront(g, -M, x1);
      else runNear(g, -M, x1);
    });
    if (P.name !== 'sky') moodGlaze(c, m, res, 17 + P.k * 10, { k: 1 });
    if (P.name === 'far' || P.name === 'mid') { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(m.haze, m.hazeK * (P.name === 'far' ? 0.7 : 0.3)); g.fillRect(-M, P.y0, w, h); g.restore(); }
    if (P.name === 'near' && isNight(m)) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,24,50,0.35)'; g.fillRect(-M, P.y0, w, h); g.restore(); }
    grain(c, 0.2, 7);
    return { img: to8(c), k: P.k, x0: -M, y0: P.y0, w, h, name: P.name };
  });
  arr.mood = m.name;
  return (RPAR[m.name] = arr);
}
// glints on running water, cheap
export function waterGlints(g, t, area, n = 12, seed = 9) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const u = noise1(i * 7.7, seed), v = ((t * 0.18 * (0.7 + 0.6 * noise1(i, seed + 1)) + noise1(i * 3.1, seed + 2)) % 1);
    const x = area.x0 + (area.x1 - area.x0) * u, y = area.y0 + (area.y1 - area.y0) * v, a = Math.sin(v * Math.PI) * (0.4 + 0.4 * Math.sin(t * 3 + i * 1.7));
    if (a <= 0.03) continue;
    g.fillStyle = `rgba(255,255,250,${a})`; g.beginPath(); g.ellipse(x, y, 5 + (i % 3) * 2, 1.3, 0, 0, TAU); g.fill();
  }
  g.restore();
}
// Draw the run. c: camera; scroll 0..RUN_PAN.max; t: time. o: actors(g) (on the path, under the ferns and the near
// blades), behind(g) (after the back grass), after(g); ambient (default on).
export function drawRunParallax(g, P, c, scroll = 0, t = 0, o = {}) {
  cam(g, c, 1);
  const amb = o.ambient !== false, night = isNight(MD(P.mood));
  for (const L of P) {
    const dx = L.x0 - scroll * L.k - (L.name === 'sky' ? Math.min(150, t * 0.6) : 0), off = -scroll * L.k;
    if (L.name === 'near') { // sway the near blades a little with the breeze
      g.save(); g.translate(0, 0); g.drawImage(L.img, dx + Math.sin(t * 0.9) * 4 * breeze(t), L.y0, L.w, L.h); g.restore();
    } else g.drawImage(L.img, dx, L.y0, L.w, L.h);
    if (L.name === 'sky' && night) { drawMoon(g, 1300 + dx + M, 170, 34, o.moonPhase ?? 0.5, 1); softStars(g, t, 1, o.starsAppear ?? -99); }
    if (amb && L.name === 'mid') glowFlies(g, t, 8, { x0: 0, x1: W, y0: 560, y1: 820 }, 13, night ? 0.8 : 0);
    if (amb && L.name === 'path') waterGlints(g, t, { x0: RSTREAM - 170 + off, x1: RSTREAM + 170 + off, y0: 900, y1: 1120 }, 16, 5);
    if (L.name === 'back' && o.behind) o.behind(g);
    if (L.name === 'path' && o.actors) o.actors(g);
  }
  if (amb && !night) sunMotes(g, t, 24, { x0: 0, x1: W, y0: 300, y1: 880 }, 6);
  if (amb && night) glowFlies(g, t, 6, { x0: 0, x1: W, y0: 500, y1: 900 }, 17, 0.9);
  if (o.after) o.after(g);
}

// ================================================================ OVER THE HILLS: the wide view under the moon (2x)
// Rolling hills fold away to the far forest on the right (where the lion is caught); a winding path climbs the near
// hill from the left and runs away over the hills toward it. HILLS.pathAt(u) -> { x, y, s, a }: u 0 the near left
// (s = 1: a mouse at scale ~0.5 looks right there) .. 1 at the forest's edge (s ~0.15); a: the path's slope (radians).
const HPATH = smooth([[-60, 1000], [200, 930], [480, 850], [760, 790], [960, 770], [1150, 760], [1300, 724], [1420, 690], [1560, 664], [1660, 640], [1740, 622]], false, 8);
export const HILLS = {
  path: HPATH, moon: [1340, 230], forest: [1760, 600], oak: [330, 700],
  pathAt(u) {
    const P = HPATH, f = clamp(u) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, a = P[i], b = P[i + 1];
    return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), s: lerp(1, 0.15, Math.pow(clamp(u), 0.8)), a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  },
};
function hillsBase(g, seed = 1700) {
  const r = rng(seed);
  // far hills in folds, bluer and paler away
  const bands = [[600, 50, 0.45, 0.0021], [650, 60, 0.3, 0.0017], [720, 70, 0.15, 0.0013]];
  bands.forEach(([y, a, hz, f], i) => { const top = hillLine(-M - 40, W + M + 40, y, a, seed + i * 7, 30, f); hillBand(g, top, H + MY, C.hill.map((c) => mix(c, '#d8d4dc', hz)), seed + i * 7 + 1, { inkA: 0.3 - hz * 0.2 });
    for (let x = -M; x < W + M; x += r.range(60, 140)) if (noise1(x * 0.005, seed + i) > 0.55) roundTree(g, x, yOn(top, x) + 14, r.range(10, 18) * (1 + i * 0.6), seed + i * 100 + Math.round(x), { haze: hz, hazeCol: '#d8d4dc', inkA: 0.25 }); });
  // the far forest where the lion waits
  for (let x = 1600; x < W + M + 40; x += r.range(24, 40)) roundTree(g, x, 640 + (x - 1600) * 0.05, r.range(30, 46), seed + 500 + Math.round(x), { cols: C.dark, tall: 1.6, haze: 0.15, hazeCol: '#d8d4dc', inkA: 0.35 });
  // the near hill the path climbs, with the oak on its shoulder
  const near = smooth([[-M - 40, 880], [200, 840], [500, 790], [800, 760], [1000, 756], [1200, 790], [1500, 860], [W + M + 40, 930]], false, 8);
  hillBand(g, near, H + MY + 10, C.grass, seed + 50, { inkA: 0.45, count: 200 });
  hatch(g, near.concat([[W + M + 40, H + MY], [-M - 40, H + MY]]), { color: shade(C.grass[1], 0.35), count: 4000, len: 9, width: 1, alpha: 0.32, seed: seed + 51, dir: () => -Math.PI / 2, curve: 0.4 });
  roundTree(g, HILLS.oak[0], HILLS.oak[1] + 110, 120, seed + 60, { tall: 1.6, inkA: 0.5 });
  // the path: a pale winding ribbon, wider near us
  const w = (y) => lerp(4, 40, clamp((y - 620) / 380));
  const L = [], R = []; HPATH.forEach(([x, y], i) => { const a = HPATH[Math.max(0, i - 1)], b = HPATH[Math.min(HPATH.length - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]); L.push([x - Math.sin(ang) * w(y), y + Math.cos(ang) * w(y) * 0.5]); R.push([x + Math.sin(ang) * w(y), y - Math.cos(ang) * w(y) * 0.5]); });
  const ps = L.concat(R.reverse());
  wash(g, ps, { color: C.path[0], opacity: 0.9, seed: seed + 70, layers: 14, edge: 0.3, under: '#efe2c8' });
  sketch(g, L, { alpha: 0.5, width: 1.1, seed: seed + 71 }); sketch(g, R, { alpha: 0.5, width: 1.1, seed: seed + 72 });
  tallGrass(g, -M, W + M, (x) => yOn(near, x) + 6, 60, 500, seed + 80, { sc: 0.8 });
  tallGrass(g, -M, 700, H + MY, 240, 140, seed + 81, { sc: 1.8, lean: 0.1 });
  tallGrass(g, 1500, W + M, H + MY, 240, 120, seed + 82, { sc: 1.8, lean: -0.1 });
}
const HL = {}; let HBASE = null;
export function hillsLayers(mood = 'night') {
  const m = MD(mood);
  if (HL[m.name]) return HL[m.name];
  if (!HBASE) HBASE = tm('hills', () => hlayer((g) => hillsBase(g)));
  const back = hlayer((g) => paintSky(g, m, { hz: 640, seed: 61, moon: HILLS.moon, sunX: 1500, sunY: 600 }));
  const land = cloneC(HBASE); moodGlaze(land, m, RES, 63);
  { const g = pageG(land); g.save(); g.globalCompositeOperation = 'source-atop'; const hg = g.createLinearGradient(0, 520, 0, 800); hg.addColorStop(0, rgba(m.haze, m.hazeK * 0.6)); hg.addColorStop(1, rgba(m.haze, 0)); g.fillStyle = hg; g.fillRect(-M, 520, LW, 280);
    if (isNight(m)) pool(g, HILLS.moon[0], 700, 700, 160, '#8090c0', 0.25); g.restore(); }
  const skyMask = maskOf(land);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(land, 0, 0); bg.restore();
  grain(back, 0.2, 9);
  return (HL[m.name] = { back: to8(back), skyMask });
}
// The hills for one frame. o: actors(g), after(g); starsK, moonPhase, moonK; ambient.
export function drawHills(g, t, c, mood = 'night', o = {}) {
  const m = MD(mood), L = hillsLayers(m);
  drawH(g, c, L.back);
  if (isNight(m)) nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, HILLS.moon, o.moonK ?? 1, o.moonPhase ?? 0.5, 70);
  cam(g, c, 1);
  if (o.ambient !== false) mist(g, t, 0.14, 760);
  if (o.actors) o.actors(g);
  if (o.ambient !== false && isNight(m)) glowFlies(g, t, 8, { x0: 0, x1: W, y0: 760, y1: 960 }, 51, 0.8);
  if (o.after) o.after(g);
}

// ================================================================ THE MOUSE'S COSY HOME under the oak root (2x)
// A round burrow room seen at mouse scale: earth walls with pebbles, the oak's roots across the ceiling with rootlets,
// a round plank door on the left, a round window on the right looking out at the grass and the sky (she hears the
// roar through it), a walnut-shell bed with a thistledown mattress and a petal quilt, a thimble candle on a cotton-reel
// table, a shelf of seeds and acorn cups, dried herbs hanging. Mice here are about 125 px long (HOME.mouseS 1.25).
export const HOME = {
  floor: 872, mouseS: 1.25,
  bed: { x: 1010, y: 792, w: 380 },                    // the middle of the mattress top (where she lies), and its width
  pillow: [866, 770],                                  // her head on the dandelion-clock pillow
  window: { x: 1520, y: 380, r: 118 },                 // the round window (centre, radius)
  door: { x: 286, y: 690, r: 176 },                    // the round door (centre, radius); its foot is on the floor
  table: { x: 1330, top: 748 }, flame: [1330, 700],    // the cotton-reel table, the thimble candle's flame
  shelf: { x0: 470, x1: 760, y: 470 },
};
const HO = HOME;
function homeBack(g, seed = 2000) {
  const r = rng(seed);
  // the earth room: warm packed earth, darker toward the edges, a rounded vault
  const all = rect(-M - 20, -MY - 20, W + M + 20, H + MY + 20);
  wash(g, all, { color: '#6a4c34', opacity: 1, seed, under: '#5a3e2a', bleed: 0.004, layers: 8 });
  const vault = smooth([[-40, H + MY], [-20, 520], [80, 250], [360, 90], [960, 40], [1560, 90], [1840, 250], [1940, 520], [1960, H + MY]], true, 10);
  brushW(g, vault, ['#b48a62', '#a87c56', '#c09a70', '#9c7450'], { seed: seed + 1, count: 200, width: [20, 60], len: [60, 220], angle: () => r.gauss(0.2, 0.6), alpha: [0.18, 0.34], base: 0.85, lifts: 0.2 });
  blooms(g, vault, ['#c8a07a', '#a8805c', '#d4b08a', '#946c4a'], { n: 18, seed: seed + 2, alpha: 0.45, size: 0.16 });
  shadeEdge(g, vault, { color: '#3a2618', alpha: 0.7, width: 280, dx: 0, dy: 0 });
  for (let k = 0; k < 9; k++) { const y = 200 + k * 76 + r.gauss(0, 10); ink(g, [[r.range(-40, 300), y], [r.range(600, 900), y + r.gauss(0, 14)], [r.range(1100, 1500), y + r.gauss(0, 14)], [r.range(1700, 1960), y + r.gauss(0, 10)]], { width: 1, alpha: 0.28, gaps: 1.6, seed: seed + 600 + k, color: '#4a3020' }); }
  strokes(g, vault, { color: '#5a3e28', count: 900, len: 18, width: 1, alpha: 0.18, seed: seed + 3, dir: () => r.gauss(0, 0.8), curve: 0.4 });
  sketch(g, vault.slice(0, Math.floor(vault.length)), { alpha: 0.5, width: 1.4, seed: seed + 4, closed: false });
  // pebbles set in the walls
  for (let k = 0; k < 70; k++) { const x = r.range(0, 1920), y = r.range(120, 860); if (Math.hypot(x - HO.door.x, y - HO.door.y) < HO.door.r + 30 || Math.hypot(x - HO.window.x, y - HO.window.y) < HO.window.r + 40) continue;
    stone(g, x, y, r.range(10, 26), r.range(7, 16), r.pick(['#b8a894', '#a49888', '#c4b4a0', '#9a8e84']), seed + 10 + k, { lw: 0.9, inkA: 0.45, alpha: 0.85 }); }
  // the floor: packed earth, a woven grass rug
  const floor = smooth([[-M - 20, HO.floor - 10], [400, HO.floor - 4], [960, HO.floor], [1500, HO.floor - 4], [W + M + 20, HO.floor - 12], [W + M + 20, H + MY + 20], [-M - 20, H + MY + 20]]);
  brushW(g, floor, ['#8c6a4a', '#7a5a3e', '#9a7656'], { seed: seed + 5, count: 120, width: [14, 40], len: [80, 260], angle: () => r.gauss(0, 0.05), alpha: [0.18, 0.34], base: 0.9, under: true, lifts: 0.12 });
  penLine(g, floor.slice(0, 40), { w: 1.6, alpha: 0.55 });
  const rug = ellipse(980, 930, 520, 70, 40);
  wash(g, rug, { color: '#c8a868', opacity: 0.95, seed: seed + 6, under: true, layers: 12 });
  for (let k = 1; k < 6; k++) ink(g, ellipse(980, 930, 520 * (1 - k * 0.15), 70 * (1 - k * 0.15), 40), { closed: true, color: k % 2 ? '#8a6a3a' : '#b06a4a', width: 2, alpha: 0.55, seed: seed + 7 + k });
  ink(g, rug, { closed: true, width: 1.4, alpha: 0.6 });
  // roots across the ceiling, with hanging rootlets
  for (const [i, L] of [[[-M, 120], [300, 70], [700, 110], [1100, 60], [1500, 120], [W + M, 80]], [[-M, 260], [200, 220], [420, 140], [700, 40]], [[1300, 30], [1600, 160], [1800, 260], [W + M, 300]]].entries()) {
    limb(g, L, 70 - i * 14, 40 - i * 8, seed + 20 + i, { bark: '#8a6c4e', dir: () => 0, lw: 2 });
  }
  for (let k = 0; k < 30; k++) { const x = r.range(-40, 1960), y = yOn([[-M, 130], [300, 80], [700, 120], [1100, 70], [1500, 130], [W + M, 90]], x) + 20, L = r.range(30, 110);
    penLine(g, [[x, y], [x + r.gauss(0, 6), y + L * 0.5], [x + r.gauss(0, 10), y + L]], { color: '#6a4e36', w: 2.2, alpha: 0.8, weight: (t) => 1 - t * 0.8 }); }
  // the round door: a plank door in a frame of bent twigs
  const D = HO.door;
  wash(g, ellipse(D.x, D.y, D.r + 26, D.r + 26, 40), { color: '#5a4030', opacity: 0.95, seed: seed + 30, layers: 10 });
  for (let k = 0; k < 3; k++) ink(g, ellipse(D.x, D.y, D.r + 8 + k * 7, D.r + 8 + k * 7, 40), { closed: true, color: '#3a2818', width: 3 - k * 0.6, alpha: 0.7, seed: seed + 31 + k });
  wash(g, ellipse(D.x, D.y, D.r, D.r, 40), { color: '#1e1a20', opacity: 1, seed: seed + 34, under: '#1a1618', layers: 6 }); // the opening behind the door (the night outside)
  // the round window: deep earth reveal, a sill, the glass (the view is painted per mood)
  const Wn = HO.window;
  wash(g, ellipse(Wn.x, Wn.y, Wn.r + 40, Wn.r + 40, 40), { color: '#5a3e2a', opacity: 0.9, seed: seed + 40, layers: 10 });
  shadeEdge(g, ellipse(Wn.x, Wn.y, Wn.r + 40, Wn.r + 40, 40), { color: '#2a1a10', alpha: 0.5, width: 30, dx: 0, dy: 10 });
  wash(g, smooth([[Wn.x - Wn.r - 60, Wn.y + Wn.r + 10], [Wn.x + Wn.r + 60, Wn.y + Wn.r + 10], [Wn.x + Wn.r + 70, Wn.y + Wn.r + 40], [Wn.x - Wn.r - 70, Wn.y + Wn.r + 40]]), { color: '#a07a52', opacity: 0.98, seed: seed + 41, under: true, layers: 10 });
  penLine(g, [[Wn.x - Wn.r - 66, Wn.y + Wn.r + 12], [Wn.x + Wn.r + 66, Wn.y + Wn.r + 12]], { w: 2, alpha: 0.7 });
  // a jar of buttercups on the sill
  wash(g, smooth([[Wn.x + 50, Wn.y + Wn.r + 12], [Wn.x + 46, Wn.y + Wn.r - 30], [Wn.x + 86, Wn.y + Wn.r - 30], [Wn.x + 82, Wn.y + Wn.r + 12]]), { color: '#a8c0c0', opacity: 0.7, seed: seed + 42 });
  for (let k = 0; k < 4; k++) flowerAt(g, Wn.x + 58 + k * 7, Wn.y + Wn.r - 20, 1.6, 0, seed + 43 + k);
  // a shelf of seeds, hazelnuts and acorn cups
  const S = HO.shelf;
  wash(g, rect(S.x0, S.y, S.x1, S.y + 16), { color: '#9a7450', opacity: 0.98, seed: seed + 50, under: true, layers: 8 }); penLine(g, rect(S.x0, S.y, S.x1, S.y + 16), { closed: true, w: 1.6, alpha: 0.7, sharp: true });
  for (const px of [S.x0 + 30, S.x1 - 30]) limb(g, [[px, S.y + 16], [px - 6, S.y + 50]], 12, 8, seed + 51 + px, { bark: '#7a5a40', dir: () => 0, lw: 1.2 });
  for (let k = 0; k < 6; k++) { const x = S.x0 + 30 + k * 46, kind = k % 3;
    if (kind === 0) { wash(g, ellipse(x, S.y - 14, 15, 14, 16), { color: '#9a6a3a', opacity: 0.95, seed: seed + 60 + k }); wash(g, ellipse(x, S.y - 26, 16, 7, 16), { color: '#6a4a2a', opacity: 0.95, seed: seed + 61 + k }); hatch(g, ellipse(x, S.y - 26, 16, 7, 16), { count: 30, len: 4, alpha: 0.5, seed: k }); }
    else if (kind === 1) { wash(g, ellipse(x, S.y - 13, 14, 13, 16), { color: '#b08850', opacity: 0.95, seed: seed + 62 + k }); pool(g, x - 4, S.y - 18, 5, 4, '#f0dcb0', 0.6); }
    else { wash(g, smooth([[x - 14, S.y], [x - 15, S.y - 34], [x + 15, S.y - 34], [x + 14, S.y]]), { color: '#d8e0d4', opacity: 0.5, seed: seed + 63 + k }); speckle(g, { x0: x - 12, x1: x + 12, y0: S.y - 28, y1: S.y - 4 }, { color: '#6a4a2a', count: 30, size: 2, alpha: 0.8, seed: k }); }
    ink(g, ellipse(x, S.y - 15, 16, 15, 14), { closed: true, width: 0.9, alpha: 0.5, seed: seed + 70 + k }); }
  // dried herbs and a little bunch of lavender hanging from the root
  for (const [hx, hy, col] of [[700, 150, '#8a9a5c'], [760, 142, '#9a88b8']]) { penLine(g, [[hx, hy - 30], [hx, hy]], { w: 1.2, alpha: 0.7 });
    for (let k = 0; k < 7; k++) penLine(g, [[hx, hy], [hx + (k - 3) * 7, hy + 70 + r.range(0, 20)]], { color: col, w: 3, alpha: 0.85, seed: seed + 80 + k }); }
  // the cotton-reel table with a thimble candle
  const T = HO.table;
  for (const [y0, y1, w, col] of [[T.top, T.top + 18, 92, '#c8a070'], [HO.floor - 18, HO.floor, 92, '#c8a070'], [T.top + 18, HO.floor - 18, 70, '#c85a48']]) {
    wash(g, rect(T.x - w, y0, T.x + w, y1), { color: col, opacity: 0.97, seed: seed + 90 + y0, under: true, layers: 10 }); penLine(g, rect(T.x - w, y0, T.x + w, y1), { closed: true, w: 1.6, alpha: 0.7, sharp: true }); }
  hatch(g, rect(T.x - 70, T.top + 18, T.x + 70, HO.floor - 18), { color: '#8a3428', count: 160, len: 120, width: 1, alpha: 0.35, dir: () => 0.02, curve: 0.02, seed: seed + 93 });
  shadeEdge(g, rect(T.x - 70, T.top + 18, T.x + 70, HO.floor - 18), { color: '#4a1a10', alpha: 0.4, width: 40, dx: 30, dy: 0 });
  const th = smooth([[T.x - 26, T.top], [T.x - 22, T.top - 34], [T.x + 22, T.top - 34], [T.x + 26, T.top]]);
  wash(g, th, { color: '#c4c0c4', opacity: 0.97, seed: seed + 94, under: true }); speckle(g, { x0: T.x - 22, x1: T.x + 22, y0: T.top - 32, y1: T.top - 2 }, { color: '#6a6470', count: 40, size: 1.5, alpha: 0.7 }); ink(g, th, { closed: true, width: 1.2, alpha: 0.7 });
  wash(g, rect(T.x - 12, T.top - 34 - 20, T.x + 12, T.top - 34), { color: '#f4ead4', opacity: 0.98, seed: seed + 95, under: true }); penLine(g, rect(T.x - 12, T.top - 54, T.x + 12, T.top - 34), { closed: true, w: 1.2, alpha: 0.6, sharp: true });
  // a coat peg by the door with a tiny satchel
  limb(g, [[520, 520], [556, 512]], 10, 7, seed + 96, { bark: '#7a5a40', dir: () => 0, lw: 1.2 });
  wash(g, smooth([[530, 520], [560, 520], [566, 580], [524, 582]]), { color: '#8a9a5c', opacity: 0.95, seed: seed + 97, under: true }); ink(g, smooth([[530, 520], [560, 520], [566, 580], [524, 582]]), { closed: true, width: 1.1, alpha: 0.6 });
}
// the bed: a walnut shell, a thistledown mattress, a dandelion-clock pillow (back) and the petal quilt (front, over a sleeper)
function homeBed(g, seed = 2100) {
  const r = rng(seed), B = HO.bed, x0 = B.x - B.w / 2, x1 = B.x + B.w / 2, top = B.y + 6;
  const shell = smooth([[x0 - 10, top], [x0 + 20, top + 70], [B.x, top + 86], [x1 - 20, top + 70], [x1 + 10, top], [B.x, top + 12]]);
  wash(g, shell, { color: '#9a6a3e', opacity: 0.98, seed, under: true, layers: 14 });
  hatch(g, shell, { color: '#4a2a14', count: 300, len: 26, width: 1.1, alpha: 0.45, seed: seed + 1, dir: (x) => (x - B.x) / 400 + Math.PI / 2 * 0.0, curve: 0.6 });
  for (let k = 0; k < 6; k++) ink(g, [[x0 + 20 + k * 60, top + 12], [x0 + 30 + k * 60 + r.gauss(0, 8), top + 50], [x0 + 26 + k * 60, top + 76]], { width: 1.1, alpha: 0.5, seed: seed + 2 + k });
  shadeEdge(g, shell, { color: '#3a2010', alpha: 0.5, width: 40, dx: 0, dy: 16 }); penLine(g, shell, { closed: true, w: 2, alpha: 0.75 });
  // thistledown mattress
  for (let k = 0; k < 26; k++) { const x = r.range(x0 + 10, x1 - 10), y = top - r.range(-2, 18); pool(g, x, y, r.range(20, 40), r.range(10, 16), '#fbf6ec', 0.75); }
  g.save(); g.strokeStyle = 'rgba(240,232,220,0.8)'; g.lineWidth = 1; for (let k = 0; k < 90; k++) { const x = r.range(x0, x1), y = top - r.range(0, 24), a = -Math.PI / 2 + r.gauss(0, 0.9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); } g.restore();
  // pillow: a soft round dandelion clock
  const [px, py] = HO.pillow; pool(g, px, py, 50, 36, '#fffaf0', 0.95); g.save(); g.strokeStyle = 'rgba(220,214,200,0.9)'; g.lineWidth = 0.9; for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 44, py + Math.sin(a) * 30); g.stroke(); } g.restore();
  ink(g, ellipse(px, py, 46, 32, 24), { closed: true, width: 0.9, alpha: 0.4, gaps: 1.5 });
}
function homeQuilt(g, seed = 2200) {
  const r = rng(seed), B = HO.bed, x0 = B.x - B.w / 2 + 60, x1 = B.x + B.w / 2 - 6, top = B.y - 22;
  const q = smooth([[x0, top + 8], [x0 + 60, top - 6], [x1 - 40, top - 4], [x1 + 8, top + 18], [x1 + 4, top + 50], [x0 + 6, top + 52]]);
  wash(g, q, { color: '#e8a0a8', opacity: 0.96, seed, under: true, layers: 14 });
  g.save(); path(g, q); g.clip();
  for (let k = 0; k < 8; k++) { const px = x0 + k * (x1 - x0) / 7; pool(g, px, top + 20, 40, 30, r.pick(['#f4c0b8', '#d88090', '#f0b0a0', '#e4c8a0']), 0.6); ink(g, [[px + 20, top - 10], [px + 18, top + 60]], { width: 0.8, alpha: 0.35, seed: seed + k, color: '#8a4a4a' }); }
  g.restore();
  shadeEdge(g, q, { color: '#8a4050', alpha: 0.35, width: 26, dx: 0, dy: 10 }); ink(g, q, { closed: true, width: 1.3, alpha: 0.65, seed: seed + 20 });
  for (let k = 0; k < 20; k++) { const x = r.range(x0, x1); g.fillStyle = 'rgba(255,250,240,0.7)'; g.beginPath(); g.arc(x, top + 52 + r.range(-2, 2), 2, 0, TAU); g.fill(); }
}
// the outside seen through the window, per mood (painted into the glass)
function windowView(g, m, seed = 2300) {
  const Wn = HO.window, r = rng(seed); g.save(); g.beginPath(); g.arc(Wn.x, Wn.y, Wn.r, 0, TAU); g.clip();
  const sg = g.createLinearGradient(0, Wn.y - Wn.r, 0, Wn.y + Wn.r); sg.addColorStop(0, m.sky[0]); sg.addColorStop(0.7, m.sky[1]); sg.addColorStop(1, m.sky[2]);
  g.fillStyle = sg; g.fillRect(Wn.x - Wn.r, Wn.y - Wn.r, Wn.r * 2, Wn.r * 2);
  if (m.sun) pool(g, Wn.x + 40, Wn.y + 60, 120, 80, m.glow, 0.6);
  // grass stalks and a seed head right outside, big at mouse scale, and a far hill
  wash(g, smooth([[Wn.x - Wn.r, Wn.y + 50], [Wn.x, Wn.y + 30], [Wn.x + Wn.r, Wn.y + 46], [Wn.x + Wn.r, Wn.y + Wn.r], [Wn.x - Wn.r, Wn.y + Wn.r]]), { color: isNight(m) ? '#2a3050' : '#8a8a5c', opacity: 0.9, seed: seed + 1 });
  tallGrass(g, Wn.x - Wn.r, Wn.x + Wn.r, Wn.y + Wn.r + 10, 170, 26, seed + 2, { sc: 1.6, cols: isNight(m) ? ['#2c3450', '#343c58'] : ['#6a7448', '#7a7e50', '#8a804c'], heads: isNight(m) ? ['#4a5070'] : ['#d8b070', '#e0c080'] });
  g.restore();
}
function windowFrame(g, seed = 2400) {
  const Wn = HO.window;
  pool(g, Wn.x - 40, Wn.y - 50, 50, 30, '#ffffff', 0.18);
  for (const [a, b] of [[[Wn.x - Wn.r, Wn.y], [Wn.x + Wn.r, Wn.y]], [[Wn.x, Wn.y - Wn.r], [Wn.x, Wn.y + Wn.r]]]) penLine(g, [a, b], { w: 7, alpha: 0.95, color: '#5a3e28', weight: () => 1, sharp: true });
  for (let k = 0; k < 2; k++) ink(g, ellipse(Wn.x, Wn.y, Wn.r + 2 + k * 8, Wn.r + 2 + k * 8, 40), { closed: true, width: 6 - k * 2, color: '#5a3e28', alpha: 0.95, seed: seed + k });
}
// the round door as a sprite (opening swings it toward us, hinged on its left)
let DOORS = null;
function doorSprite() {
  if (DOORS) return DOORS;
  const R = HO.door.r;
  return (DOORS = sprite({ x0: -R, y0: -R, x1: R, y1: R, w: 2 * R, h: 2 * R }, 2, (g) => {
    const sh = ellipse(0, 0, R, R, 48);
    wash(g, sh, { color: '#9a6e48', opacity: 0.98, seed: 2501, under: true, layers: 14 });
    g.save(); path(g, sh); g.clip(); for (let k = -3; k <= 3; k++) { const x = k * R / 3.5; penLine(g, [[x, -R], [x, R]], { w: 1.8, alpha: 0.6, sharp: true }); hatch(g, rect(x - R / 7, -R, x + R / 7, R), { color: '#5a3a20', count: 40, len: 40, width: 0.8, alpha: 0.35, dir: () => Math.PI / 2, curve: 0.1, seed: 2510 + k }); } g.restore();
    for (const y of [-R * 0.5, R * 0.5]) wash(g, rect(-R * 0.86, y - 9, R * 0.86, y + 9), { color: '#4a4440', opacity: 0.9, seed: 2520 + y, layers: 6 });
    wash(g, ellipse(R * 0.62, 0, 12, 12, 16), { color: '#c8a050', opacity: 0.98, seed: 2530 }); ink(g, ellipse(R * 0.62, 0, 12, 12, 16), { closed: true, width: 1.2, alpha: 0.7 });
    shadeEdge(g, sh, { color: '#3a2010', alpha: 0.4, width: 40, dx: 10, dy: 10 }); ink(g, sh, { closed: true, width: 2, alpha: 0.8 });
  }, { grain: 0.15, seed: 2540 }));
}
const HM = {}; let HOMEBASE = null;
export function homeLayers(mood = 'evening') {
  const m = MD(mood === 'evening' ? 'evening' : 'night');
  if (HM[m.name]) return HM[m.name];
  if (!HOMEBASE) HOMEBASE = { back: tm('home-back', () => hlayer((g) => { homeBack(g); homeBed(g); })), quilt: tm('home-quilt', () => hlayer((g) => homeQuilt(g))) };
  const back = cloneC(HOMEBASE.back), quilt = cloneC(HOMEBASE.quilt);
  // the mood: the earth room is dim and warm in the evening, deep blue at night (the candle's light is live)
  for (const [c, sd] of [[back, 71], [quilt, 72]]) {
    moodGlaze(c, m, RES, sd, { k: m.name === 'night' ? 0.8 : 0.7 });
    const g = pageG(c); g.save(); g.globalCompositeOperation = 'source-atop';
    const v = g.createRadialGradient(HO.flame[0], HO.flame[1], 100, HO.flame[0], HO.flame[1], 1400);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, m.name === 'night' ? 'rgba(14,16,40,0.6)' : 'rgba(40,20,20,0.45)'); g.fillStyle = v; g.fillRect(-M, -MY, LW, LH); g.restore();
  }
  { const g = pageG(back); windowView(g, m); windowFrame(g); }
  grain(back, 0.2, 73); grain(quilt, 0.2, 74);
  return (HM[m.name] = { back: to8(back), quilt: to8(quilt), mood: m.name });
}
// The home for one frame. o: sleeper(g) (between the bed and the quilt), actors(g), after(g); candle 0..1 (default 1),
// door 0..1 (0 shut .. 1 swung open), starsK, moonPhase; ambient (default on).
export function drawHome(g, t, c, mood = 'evening', o = {}) {
  const L = homeLayers(mood), k = o.candle ?? 1, night = L.mood === 'night', Wn = HO.window, D = HO.door;
  drawH(g, c, L.back);
  cam(g, c, 1);
  // the window's sky: stars and the moon at night, a drifting thistledown in the evening
  g.save(); g.beginPath(); g.arc(Wn.x, Wn.y, Wn.r, 0, TAU); g.clip();
  if (night) { g.save(); g.translate(Wn.x - Wn.r, Wn.y - Wn.r); g.scale(Wn.r * 2 / 1920, Wn.r * 1.2 / 420); softStars(g, t, o.starsK ?? 1); g.restore(); drawMoon(g, Wn.x - 40, Wn.y - 50, 22, o.moonPhase ?? 0.5, 1); }
  else thistledown(g, t, 2, { x0: Wn.x - Wn.r, x1: Wn.x + Wn.r, y0: Wn.y - 80, y1: Wn.y + 20 }, 3, 1);
  g.restore();
  // the door, swinging open toward us (hinged on its left edge)
  { const s = doorSprite(), open = ease(o.door || 0); g.save(); g.translate(D.x - D.r, D.y); g.scale(Math.max(0.02, Math.cos(open * 1.35)), 1); g.translate(D.r, 0); drawSprite(g, s, 1); g.restore(); }
  if (o.sleeper) o.sleeper(g);
  g.drawImage(L.quilt, -M, -MY, LW, LH);
  flame(g, t, HO.flame[0], HO.flame[1] + 8, 26, k, 5);
  if (o.actors) o.actors(g);
  // the candle's warm light on the room (live, flickering)
  if (k > 0) { const f = flicker(t, 5), [x, y] = HO.flame; g.save(); g.globalCompositeOperation = 'soft-light'; pool(g, x - 200, y + 40, 1100 * (0.97 + 0.03 * f), 700, '#ffb060', 0.55 * k * f);
    g.globalCompositeOperation = 'lighter'; pool(g, x, y, 420 * (0.96 + 0.04 * f), 360, '#ff9a40', 0.07 * k * f); pool(g, x, y - 6, 120, 110, '#ffe0a0', 0.22 * k * f); g.restore(); }
  if (night) { g.save(); g.globalCompositeOperation = 'screen'; pool(g, Wn.x - 120, HO.floor + 10, 260, 40, '#8898d0', 0.25); g.restore(); }
  if (o.ambient !== false && k > 0) sunMotes(g, t, 8, { x0: HO.flame[0] - 300, x1: HO.flame[0] + 200, y0: 400, y1: 800 }, 8, 0.8 * k);
  if (o.after) o.after(g);
}

// ================================================================ THE DEEP FOREST and the hunters' net (2x)
// Looking along a dappled path into the forest: tall trunks in depth (hazy far ones, middle ones, two great near trunks
// framing it), a leafy canopy above, ferns and foxgloves along the path, and a low leafy bough reaching out from the
// right-hand trunk over the path, where the net hangs hidden among the leaves (NET.hide).
// Spots: FOREST.trap { x, y, s } (where the lion stops and is caught, makeLion/lion-walk origin, s = his scale),
// FOREST.walk (his way in along the path, page points), FOREST.nibble (where the mouse sits to nibble the edge rope).
export const FOREST = {
  trap: { x: 1000, y: 872, s: 0.62 },
  walk: [[2100, 905], [1700, 892], [1350, 880], [1000, 872]],
  nibble: [742, 874],
  vp: [1010, 600],
};
export const NET = {
  hide: [1000, 342],                                   // the bundle among the leaves of the bough
  rect: { x: 990, y: 878, w: 640, h: 250 },             // the net draped over the lion: centre x, ground y, width, height
  ropes: 7,                                             // how many ropes the mouse nibbles through (cuts 0..ropes)
  NX: 15, NY: 8,
};
// the ropes she bites, in order: [col, row, side] (the rope from knot (col, row) down-left (0) or down-right (1) to the next row)
NET.cutList = [[2, 4, 0], [2, 4, 1], [1, 4, 1], [2, 3, 0], [3, 4, 0], [1, 3, 1], [2, 5, 0]];
// The draped net follows the lion's body: NET.profile(x, R) is the height of his back, mane and head above the ground at
// page x (a soft side view of a lion lying facing left at FOREST.trap; pass rect.profile to fit another pose). Rows run
// from the ridge (v 0) down his front to the hem (v 1) lying unevenly on the ground; beyond his body it bunches in folds.
const bump = (x, c, w) => { const d = (x - c) / w; return Math.abs(d) < 1 ? 0.5 + 0.5 * Math.cos(d * Math.PI) : 0; };
NET.profile = (x, R) => R.h * Math.max(0.86 * bump(x, R.x + 0.06 * R.w, 0.36 * R.w), 0.95 * bump(x, R.x - 0.26 * R.w, 0.17 * R.w), 0.32 * bump(x, R.x + 0.33 * R.w, 0.18 * R.w));
function netRest(u, v, R) {
  const x0 = R.x + (u - 0.5) * R.w * 1.02, prof = (R.profile || NET.profile)(x0, R), hem = R.y + 5 * Math.sin(u * 23) + 4 * Math.sin(u * 9 + 1);
  const vv = Math.pow(v, 1.35), x = x0 + (x0 - R.x) * 0.1 * vv + 6 * Math.sin(u * 31 + v * 3) * v;
  const fold = (1 - prof / R.h) * (1 - v) * 10 * (0.6 + 0.4 * Math.sin(u * 17));   // where he is not, the net heaps in low folds
  return [x, lerp(hem - prof, hem, vv) - fold]; }
NET.cutPoints = NET.cutList.map(([i, j]) => netNode(i, j + 0.5, NET.rect, 1, 0, 0, 0));   // page points of the ropes she bites
// the page point of the c-th rope she bites, for any draped rect (e.g. one fitted to the lion's pose with rect.profile)
export const netCutPoint = (c, R = NET.rect) => { const [i, j] = NET.cutList[Math.min(NET.cutList.length - 1, c)]; return netNode(i, j + 0.5, R, 1, 0, 0, 0); };
function netNode(i, j, R, k, t, wiggle, slip) {
  const u = clamp((i + (j % 2 ? 0.5 : 0)) / (NET.NX - 0.5)), v = j / (NET.NY - 1), [rx, ry0] = netRest(u, v, R);
  const ry = ry0 + slip * R.h * 0.8 * (1 - v) + slip * 24;
  const bx = NET.hide[0] + (u - 0.5) * 60 + Math.sin(j * 1.7 + i) * 8, by = NET.hide[1] + (v - 0.5) * 46 + Math.cos(i * 1.3) * 6;
  const sp = ease(clamp(k * 1.5)), drop = k * k;
  let x = lerp(bx, rx, sp), y = lerp(by, ry, drop);
  const fl = k > 0 && k < 1 ? Math.sin(Math.PI * k) * 18 : 0;
  x += fl * Math.sin(t * 9 + u * 5); y += fl * Math.cos(t * 7 + v * 4 + u * 3) * 0.6;
  if (wiggle) { x += (noise1(t * 2 + i * 0.7, 3 + j) - 0.5) * 12 * wiggle * (1 - v); y += (noise1(t * 2.3 + j * 0.9, 9 + i) - 0.5) * 10 * wiggle * (1 - v); }
  return [x, y];
}
function rope(g, pts, w = 3.4) {
  if (pts.length < 2) return;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = rgba(INKC, 0.45); g.lineWidth = w + 1.1; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  g.strokeStyle = '#9c8460'; g.lineWidth = w; g.stroke();
  g.strokeStyle = 'rgba(236,214,160,0.5)'; g.lineWidth = w * 0.35; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x - w * 0.2, y - w * 0.2) : g.moveTo(x - w * 0.2, y - w * 0.2))); g.stroke();
}
// The hunters' net, live. rect: where it lies draped ({x, y, w, h}, default NET.rect); k: 0 hidden as a bundle among the
// leaves at NET.hide (tied to the bough) .. 1 draped over the lion (falling, opening and fluttering between);
// cuts: 0..NET.ropes ropes snapped (the fraction frays the next one); o: t, wiggle 0..1 (the lion struggling),
// slip 0..1 (sliding off and fading when he is free), alpha.
export function drawNet(g, rect = NET.rect, k = 1, cuts = 0, o = {}) {
  const R = rect || NET.rect, t = o.t || 0, wig = o.wiggle || 0, slip = clamp(o.slip || 0), NX = NET.NX, NY = NET.NY;
  const a = (o.alpha ?? 1) * (1 - slip * slip);
  if (a <= 0) return;
  const N = []; for (let i = 0; i < NX; i++) { N.push([]); for (let j = 0; j < NY; j++) N[i].push(netNode(i, j, R, k, t, wig, slip)); }
  const cut = new Map(); NET.cutList.forEach(([i, j, d], c) => { const f = clamp(cuts - c); if (f > 0) cut.set(`${i},${j},${d}`, f); });
  g.save(); g.globalAlpha *= a;
  if (k < 0.02) { // the tied bundle: a sagging lump of rope, hung by a cord from the bough
    rope(g, [[NET.hide[0] + 4, NET.hide[1] - 58], [NET.hide[0], NET.hide[1] - 26]], 2.4);
    wash(g, ellipse(NET.hide[0], NET.hide[1], 38, 30, 20), { color: '#a88a62', opacity: 0.85, seed: 77, under: '#e8dcc4', layers: 10 });
  }
  const w = k < 0.02 ? 1.8 : 1.8;
  const seg = (A, B, f) => {
    if (!f) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), s = L * 0.07 * Math.abs(B[0] - A[0]) / (L || 1) + 1; return rope(g, [A, [lerp(A[0], B[0], 0.25), lerp(A[1], B[1], 0.25) + s * 0.75], [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + s], [lerp(A[0], B[0], 0.75), lerp(A[1], B[1], 0.75) + s * 0.75], B], w); }
    if (f < 1) { rope(g, [A, B], w * (1 - f * 0.7)); g.fillStyle = 'rgba(220,200,160,0.8)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc((A[0] + B[0]) / 2 + Math.sin(t * 5 + q) * 5, (A[1] + B[1]) / 2 + Math.cos(t * 4 + q * 2) * 4, 1.4, 0, TAU); g.fill(); } return; }
    // snapped: two loose ends hanging down
    const m1 = [lerp(A[0], B[0], 0.4), lerp(A[1], B[1], 0.4) + 14], m2 = [lerp(A[0], B[0], 0.6), lerp(A[1], B[1], 0.6) + 16];
    rope(g, [A, [lerp(A[0], m1[0], 0.6), lerp(A[1], m1[1], 0.4)], m1], w); rope(g, [B, [lerp(B[0], m2[0], 0.6), lerp(B[1], m2[1], 0.4)], m2], w);
  };
  // a diamond mesh: each knot ties to the two knots below it (rows are staggered by half a mesh), and a rope along the hem
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX; i++) { const a = j % 2 ? i : i - 1, b = j % 2 ? i + 1 : i;
    if (a >= 0) seg(N[i][j], N[a][j + 1], cut.get(`${i},${j},0`)); if (b < NX) seg(N[i][j], N[b][j + 1], cut.get(`${i},${j},1`)); }
  for (let i = 0; i < NX - 1; i++) seg(N[i][NY - 1], N[i + 1][NY - 1], 0);
  // knots where the ropes cross
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const [x, y] = N[i][j]; g.fillStyle = '#7a5e3c'; g.beginPath(); g.arc(x, y, w * 0.75, 0, TAU); g.fill(); g.strokeStyle = rgba(INKC, 0.6); g.lineWidth = 1; g.stroke(); }
  // leaves shaken loose as it falls
  if (k > 0 && k < 1) for (let q = 0; q < 8; q++) { const u = clamp(k * 1.3 - q * 0.04), lx = NET.hide[0] + Math.sin(q * 2.3) * 140 * u + Math.sin(t * 3 + q) * 10, ly = NET.hide[1] + u * u * 520 * (0.6 + 0.08 * q);
    oakLeaf(g, lx, ly, 9, t * 3 + q, rgba(r6[q % 3], 0.9 * (1 - u * 0.5))); }
  g.restore();
}
const r6 = ['#6f8a46', '#8a9a50', '#a8a050'];
const FBARK = ['#7c6c5a', '#6e6050', '#86765e'];
function forestBack(g, seed = 3000) {
  const r = rng(seed), [vx, vy] = FOREST.vp;
  // the deep green gloom and the far light at the end of the path
  wash(g, rect(-M - 20, -MY - 20, W + M + 20, H + MY + 20), { color: '#6a7a58', opacity: 1, seed, under: '#5a6a4a', layers: 6, bleed: 0.004 });
  brushW(g, rect(-M, -MY, W + M, 760), ['#8a9a70', '#7a8c64', '#a0a87c', '#6c7c58'], { seed: seed + 1, count: 160, width: [30, 90], len: [80, 300], angle: () => -Math.PI / 2 + r.gauss(0, 0.1), alpha: [0.15, 0.3], base: 0.3, lifts: 0.2 });
  pool(g, vx, vy - 60, 420, 300, '#f0e4c0', 0.6);
  // far trunks in the haze, then middle ones
  for (let k = 0; k < 34; k++) { const x = r.range(-M, W + M), d = r.range(0, 1), gy = lerp(640, 700, d); if (Math.abs(x - vx) < 60 && d < 0.5) continue; forestTrunk(g, x, gy, lerp(10, 26, d), seed + 10 + k, { bark: FBARK[k % 3], haze: lerp(0.72, 0.5, d), hazeCol: '#b4bcc8', plain: true, lw: 1 }); }
  // the forest floor: mossy ground, leaf litter, receding
  const floor = smooth([[-M - 20, 660], [vx - 200, 640], [vx + 200, 640], [W + M + 20, 664], [W + M + 20, H + MY + 20], [-M - 20, H + MY + 20]]);
  brushW(g, floor, ['#7a8a50', '#6a7a46', '#8a8c58', '#968a5a'], { seed: seed + 2, count: 300, width: [10, 40], len: [40, 200], angle: () => r.gauss(0, 0.05), alpha: [0.15, 0.3], base: 0.75, under: true, lifts: 0.15 });
  for (let k = 0; k < 24; k++) { const x = r.range(-M, W + M), d = r.range(0, 1), gy = lerp(690, 760, d); if (Math.abs(x - vx) < 90) continue; forestTrunk(g, x, gy, lerp(26, 46, d), seed + 100 + k, { bark: FBARK[k % 3], haze: lerp(0.38, 0.12, d), hazeCol: '#b8bec4', lw: 1.3 });
    fernClump(g, x + r.gauss(0, 20), gy + 6, lerp(40, 80, d), seed + 150 + k, { n: 5, ink: false }); grassFlicks(g, x, gy + 4, 18, { seed: seed + 170 + k, n: 6, colors: C.grass, inkA: 0.35 }); }
  // the path: pale earth winding to us, dappled
  const pw = (y) => lerp(16, 520, clamp((y - 640) / 500)), px = (y) => vx + Math.sin((y - 640) * 0.008) * 80 * clamp((y - 640) / 400);
  const L = [], Rr = []; for (let y = 640; y <= H + MY + 20; y += 20) { L.push([px(y) - pw(y) / 2, y]); Rr.push([px(y) + pw(y) / 2, y]); }
  const ps = L.concat(Rr.reverse());
  brushW(g, ps, C.path, { seed: seed + 3, count: 120, width: [10, 30], len: [40, 160], angle: () => r.gauss(0, 0.05), alpha: [0.18, 0.32], base: 0.85, under: true, lifts: 0.2 });
  sketch(g, L, { alpha: 0.4, seed: seed + 4 }); sketch(g, Rr, { alpha: 0.4, seed: seed + 5 });
  for (let k = 0; k < 70; k++) { const y = r.range(660, H + MY), x = px(y) + r.range(-0.6, 0.6) * pw(y), s = lerp(2, 6, (y - 640) / 500); g.fillStyle = rgba(r.pick(['#a8884a', '#b8984e', '#8a7040', '#9a8a4c']), 0.5); g.beginPath(); g.ellipse(x, y, s * 1.6, s * 0.7, r.gauss(0, 0.4), 0, TAU); g.fill(); }
  // ferns and foxgloves along the path's edges, bigger nearer
  for (let k = 0; k < 26; k++) { const y = r.range(680, 960), side = r() < 0.5 ? -1 : 1, x = px(y) + side * (pw(y) / 2 + r.range(20, 200)), s = lerp(50, 230, (y - 660) / 300);
    if (r() < 0.8) fernClump(g, x, y, s, seed + 200 + k, { n: 6 }); else foxglove(g, x, y, s * 1.4, seed + 300 + k); }
  // the canopy: dark leafy masses across the top, with gaps of pale light
  for (let k = 0; k < 26; k++) { const x = -M + k * 90 + r.gauss(0, 20), y = r.range(-40, 120); clump(g, x, y, r.range(90, 140), seed + 400 + k, { cols: ['#4e6636', '#56703a', '#3f5530', '#64803e'], dark: 0.1 }); }
  // the two great near trunks framing the path
  forestTrunk(g, 220, 900, 150, seed + 500, { lw: 2.4, bark: FBARK[0] });
  forestTrunk(g, 1720, 920, 170, seed + 501, { lw: 2.4, bark: FBARK[1] });
  // the low bough from the right trunk over the path, thick with leaves where the net is hidden
  limb(g, [[1716, 560], [1640, 470], [1540, 418], [1400, 392], [1250, 384], [1110, 358], [980, 330], [860, 318], [760, 290]], 96, 14, seed + 510, { dir: () => 0, bark: FBARK[1], hatchK: 5 });
  for (const tw of [[[1400, 392], [1350, 440], [1300, 470]], [[1250, 384], [1210, 330], [1170, 300]], [[1060, 345], [1030, 400], [990, 420]], [[900, 322], [880, 270], [840, 240]], [[1530, 420], [1500, 360], [1480, 320]]]) limb(g, tw, 18, 4, seed + 515 + tw[2][0], { dir: () => 0, bark: FBARK[1], lw: 1.1 });
  const ix = NET.hide[0], iy = NET.hide[1];
  { const lr = rng(seed + 519);   // leafy sprays along the bough and its twigs, smaller toward the tip, some drooping
    for (const [cx, cy, rr] of [[1480, 300, 60], [1420, 360, 46], [1300, 470, 44], [1340, 330, 54], [1170, 290, 58], [1200, 360, 40], [990, 430, 42], [1060, 300, 50], [840, 236, 48], [760, 280, 40], [920, 280, 44], [1600, 400, 50], [700, 300, 30]])
      clump(g, cx + lr.gauss(0, 8), cy + lr.gauss(0, 6), rr * lr.range(0.85, 1.15), seed + 520 + cx, { cols: ['#5e7a3e', '#6d8744', '#4e6636', '#7a9048'] }); }
  // light shafts falling through the canopy onto the path (painted soft, warmed per mood)
  FREF2.shafts = [[860, -40, 1040, 900], [1180, -40, 1240, 880], [560, -40, 780, 880]];
}
const FREF2 = {};
// leaves in front of the hidden net: the bundle shows only a little among them
function forestBough(g, seed = 3100) {
  const ix = NET.hide[0], iy = NET.hide[1];
  for (const [dx, dy, rr] of [[-80, 10, 48], [84, 18, 50], [0, 62, 40], [-30, -30, 36]]) clump(g, ix + dx, iy + dy, rr, seed + dx, { cols: ['#5e7a3e', '#6d8744', '#4e6636', '#7a9048'] });
}
function forestFront(g, seed = 3200) {
  const r = rng(seed);
  fernClump(g, 30, H + MY + 10, 300, seed + 1, { n: 8 });
  fernClump(g, 1890, H + MY + 10, 320, seed + 2, { n: 8 });
  for (let i = 0; i < 20; i++) grassFlicks(g, r.range(-M, W + M), r.range(1090, 1140), r.range(40, 70), { seed: seed + 10 + i, n: 6, colors: C.grass, inkA: 0.4 });
}
function forestLight(g, m) {
  const night = isNight(m);
  g.save(); g.globalCompositeOperation = 'source-atop';
  // dark edges, the far end of the path bright
  const v = g.createRadialGradient(FOREST.vp[0], FOREST.vp[1], 150, FOREST.vp[0], FOREST.vp[1], 1300);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, night ? 'rgba(10,14,40,0.55)' : 'rgba(40,24,40,0.4)'); g.fillStyle = v; g.fillRect(-M, -MY, LW, LH);
  // dapples of light on the path and the trunks
  const r = rng(3300); g.filter = `blur(${4 * RES}px)`;
  for (let k = 0; k < 40; k++) { const y = r.range(660, 1060), x = FOREST.vp[0] + r.gauss(0, 140 + (y - 660) * 0.6); g.fillStyle = night ? `rgba(170,190,240,${r.range(0.12, 0.25)})` : `rgba(255,206,140,${r.range(0.2, 0.38)})`; g.beginPath(); g.ellipse(x, y, r.range(14, 46) * (0.5 + (y - 640) / 400), r.range(4, 10) * (0.5 + (y - 640) / 400), 0, 0, TAU); g.fill(); }
  g.restore();
}
const FL2 = {}; let FBASE = null;
export function forestLayers(mood = 'evening') {
  const m = MD(mood === 'evening' ? 'evening' : 'night');
  if (FL2[m.name]) return FL2[m.name];
  if (!FBASE) FBASE = { back: tm('forest-back', () => hlayer((g) => forestBack(g))), bough: tm('forest-bough', () => hlayer((g) => forestBough(g))), front: tm('forest-front', () => hlayer((g) => forestFront(g))) };
  const out = { mood: m.name };
  for (const [key, sd] of [['back', 81], ['bough', 82], ['front', 83]]) {
    const c = cloneC(FBASE[key]); moodGlaze(c, m, RES, sd, { k: m.name === 'night' ? 0.95 : 0.55 });
    if (key === 'back') forestLight(pageG(c), m);
    else { const g = pageG(c); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = m.name === 'night' ? 'rgba(20,24,60,0.3)' : 'rgba(60,30,50,0.15)'; g.fillRect(-M, -MY, LW, LH); g.restore(); }
    grain(c, 0.2, sd); out[key] = to8(c);
  }
  return (FL2[m.name] = out);
}
// soft shafts of light through the trees (evening gold, night moonlight), breathing slowly
export function lightShafts(g, t, mood = 'evening', k = 1) {
  if (k <= 0 || !FREF2.shafts) return;
  const night = isNight(MD(mood));
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(18px)';
  FREF2.shafts.forEach(([x0, y0, x1, y1], i) => { const a = k * (0.13 + 0.05 * Math.sin(t * 0.3 + i * 2)), w = 50 + i * 16;
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, night ? `rgba(170,190,250,${a})` : `rgba(255,214,150,${a})`); gr.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - w * 0.4, y0); g.lineTo(x0 + w * 0.4, y0); g.lineTo(x1 + w, y1); g.lineTo(x1 - w, y1); g.closePath(); g.fill(); });
  g.restore();
}
// The forest for one frame. o: net { k, cuts, wiggle, slip } (drawn in the right order: the hidden bundle behind the bough's
// front leaves, the falling or draped net over the actors), behind(g), actors(g), after(g); ambient (default on).
export function drawForest(g, t, c, mood = 'evening', o = {}) {
  const L = forestLayers(mood), night = L.mood === 'night', amb = o.ambient !== false, N = o.net;
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb) lightShafts(g, t, L.mood, 1);
  if (N && (N.k ?? 0) < 0.02) drawNet(g, N.rect, 0, 0, { t });
  g.drawImage(L.bough, -M, -MY, LW, LH);
  if (amb) mist(g, t, night ? 0.3 : 0.2, 700);
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  if (N && (N.k ?? 0) >= 0.02) drawNet(g, N.rect, N.k, N.cuts || 0, { t, wiggle: N.wiggle, slip: N.slip });
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) { if (night) { glowFlies(g, t, 12, { x0: 200, x1: 1700, y0: 500, y1: 880 }, 61, 0.9); owl(g, t, 1430, 352, 0.9, 1, 'night'); } else { sunMotes(g, t, 30, { x0: 500, x1: 1500, y0: 200, y1: 880 }, 9); driftLeaves(g, t, 3, { x0: 400, x1: 1500, y0: 100, y1: 900 }, 9, 1, 'evening'); } }
  if (o.after) o.after(g);
}

// ================================================================ DAYS WENT BY: the moon growing round, thin, round again
// moonPhaseAt(k): k 0..1 -> a phase: a thin new crescent, waxing to full, waning thin, waxing round again (0.12 .. 1.5).
export const moonPhaseAt = (k) => 0.12 + 1.38 * clamp(k);
// The glade by night with the moon passing through its phases as k goes 0..1, slowly crossing the sky.
// o: c (camera; default the wide view), mood ('night'), actors(g) (e.g. the lion asleep), starsK.
export function drawMoonPhases(g, t, k, o = {}) {
  const kk = clamp(k), x = lerp(1180, 1620, kk), y = 230 - Math.sin(kk * Math.PI) * 70;
  drawGlade(g, t, o.c || view(960, 540, 1), o.mood || 'night', { moonPhase: moonPhaseAt(kk), moonAt: [x, y], moonR: o.moonR ?? 44, starsK: o.starsK ?? 1, actors: o.actors, after: o.after });
}
