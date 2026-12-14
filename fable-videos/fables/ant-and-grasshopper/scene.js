// The Ant and the Grasshopper: scenery and environment (the "3" standard, after fables/tortoise-and-hare/scene.js).
//
// AN INSECT'S-EYE WORLD. The camera lies in the grass: grass blades are trees, clover leaves are umbrellas, a buttercup is
// a cup to sit in, an acorn is a boulder, the old oak's roots are hills and its trunk is a cliff of bark that rises out of
// the frame; snowflakes are the size of their hands. Pen-and-wash as the other sets: broken washes, granulation, fine
// broken ink. Painters draw in the page coordinates of a 1920x1080 frame; layers carry the camera margins (M, MY) and are
// painted at 2x (hlayer) so the camera can push in to ~2.2x. Each set is painted ONCE per season and cached; a mood is its
// own sky plus a brushed glaze and a painted light pass, never a flat tint. Per frame only cached canvases, swaying blade
// sprites and small live things are drawn. Keep the lower ~22% (y > 842) for the captions: every key spot is above it.
//
// Scales (hopper3 / ant3, feet at y 0): the grasshopper stands ~330 units (antennae ~395); the ant is drawn at 0.58x his
// scale (a third of his height); the little siblings at ant3's sibling scale (0.78 of hers). Story scale S = 0.85: he
// stands ~280 px, she ~105 px. Every set exports .s (his scale) and .antS (hers = 0.58 s); a sibling is antS (the rig's
// sibling option shrinks it). The rigs face LEFT and walk LEFT: home (the oak) is always on the LEFT.
//
// Moods: 'morning' (bright, the sun up on the right, dew), 'noon' (high white sun, bees busy), 'late' (a hot golden
// summer afternoon, haze and motes), 'autumn' (the same meadow red and gold, a low warm sun on the left, oak leaves
// twirling down, the wind up a little), 'snow' (the meadow white and soft, pale morning light, big slow flakes),
// 'night' (snow falling softly, moon and stars, the glowing round window), and for the home 'hearth' (snug and golden,
// firelight) and 'night' (the fire low, everyone asleep). Seasons follow the mood: morning/noon/late summer, autumn,
// snow/night winter.
//
// Every draw function: drawXxx(g, t, c, mood, o); c = view(cx, cy, zoom); hooks o.behind(g) (after the set, before the
// actors), o.actors(g), o.after(g) (over everything); o.ambient false turns the live life off; o.breeze (0..1 or null).
//
//   MEADOW  meadowLayers(mood) / drawMeadow(g, t, c, mood, o)   moods 'morning', 'noon', 'late', 'autumn', 'snow'.
//           (s1, s2, s4, s5) Low among the grass stems: the old oak's trunk far off on the LEFT (a tiny round door in its
//           roots where the path ends), a dusty ant path winding from the front right past the tall stalk to it, giant
//           blades, clover umbrellas on the left, an acorn boulder, pebbles, a seed patch, wild strawberries on the right,
//           big daisies and buttercups against the sky, and a mossy bank on the right (the leaf-sledge slope). Autumn: the
//           same meadow gold and russet with great fallen oak leaves; snow: white and soft, snow on every blade and leaf.
//           Spots: MEADOW.s (0.85), MEADOW.antS, MEADOW.stalk {base, top} (the tall stalk, which sways),
//           MEADOW.seatAt(t, wind) -> {x, y, a} (the stalk's top at t, for hopper3 perch: put seatAt there),
//           MEADOW.ant {x, y, s} (on the path below the stalk, the meet), MEADOW.hopper {x, y, s} (his ground spot on the
//           path, right of her), MEADOW.pathAt(u) -> {x, y, k} (u 0 front right .. 1 far left at the oak; k scale factor,
//           1 at the meet), MEADOW.groundAt(x) (the path's middle y), MEADOW.seeds {x, y} (the seed patch),
//           MEADOW.slopeAt(u) -> {x, y, a} (the leaf-sledge run down the bank, u 0 top right .. 1 onto the path; a the
//           ground's angle, rad), MEADOW.meet (a suggested close view {cx, cy, z} for s2), MEADOW.snowFlake {x, y}.
//           o.dew (morning sparkle), o.butterflies (count), o.leaves (autumn falling leaves k), o.snow (k).
//   ROOTS   rootsLayers(mood) / drawRoots(g, t, c, mood, o)   moods 'late', 'snow', 'night'. (s3, s5 end, s6, s8)
//           The ant's front door: the oak's trunk is a cliff of bark on the LEFT, a round wooden door in it between its
//           roots, a doorstep, a little round window glowing beside it, a seed-lantern on a peg, a woodpile of twigs; the
//           path comes in from the right; a huge drooping oak twig hangs into the top right (the moon hangs by it like a
//           silver lantern at night). Summer: the big buttercup on the right (he snoozes in it), clover, the ant trail.
//           o.door 0..1 (open: swings in on its left hinge, warm light spilling out over the step and the snow),
//           o.puff 0..1 (a puff of warm air out of the doorway), o.cupFront (default true: the buttercup's front petals
//           are drawn after the actors, so he lies IN the cup).
//           Spots: ROOTS.s, ROOTS.antS, ROOTS.door {x, y, rx, ry, hinge, sill} (sill: the threshold y), ROOTS.doorway
//           {x, y, s} (the ant standing in the open doorway, facing RIGHT: mirror her), ROOTS.knock {x, y, s} (where he
//           stands to knock, facing LEFT), ROOTS.trailAt(u) -> {x, y, k} (u 0 right edge .. 1 the doorstep: the ant trail),
//           ROOTS.cup {x, y, s, R} (hopper3 lie 1 in the buttercup), ROOTS.window {x, y, r}, ROOTS.moon.
//   HOME    homeLayers(mood) / drawHome(g, t, c, mood, o)   moods 'hearth', 'night'. (s7, s8) The snug room under the
//           oak: earth walls, roots for rafters, a pebble hearth with a twig fire on the left, the famous cupboard
//           (shelves of seeds, berries, nuts and honey), a round window (snow falling outside), a seed-lamp, a little
//           slab table with acorn-cup bowls, a thistledown cushion by the fire, a woven rug, two round doorways to
//           the other rooms on the right (warm-lit). o.peep(g) is drawn INSIDE the doorways (behind their jambs) for
//           the siblings peeping round; o.fire 0..1 (default 1 hearth, 0.35 night), o.lamp 0..1.
//           Spots: HOME.s, HOME.antS, HOME.blanket {x, y, s} (he sits there, blanket + bowl), HOME.ant {x, y, s},
//           HOME.table {x, y, top}, HOME.hearth {x, y} (the fire's foot), HOME.cupboard {x, y, w, h},
//           HOME.doorways [{x, y, rx, ry, peep {x, y, s}}], HOME.dance {x, y} (the giggling heap),
//           HOME.sleepers [{who, x, y, s}] (night: curled asleep on the rug by the fire), HOME.window {x, y, r}.
// Ambient life (functions of t, cheap): snowfall, fallingLeaves, embers, warmPuff, plus breeze, swayGrass, sunMotes,
// mist, softStars, drawMoon, butterflies, bees, dewGlints, dandelionSeeds, glowFlies re-exported from the other sets.
import { W, H, rng, canvas, pool, smooth, ellipse, fluffy, rgba, shade, tint, mix, noise1, penLine, path, ink, hatch, clamp, lerp, shadeEdge } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { grassFlicks } from '../north-wind-and-sun/legacy.js';
import * as LM from '../lion-and-mouse/scene.js';
import * as FC from '../fox-and-crow/scene.js';
import * as TH from '../tortoise-and-hare/scene.js';

const { dwash: wash, brushW, stone, hlayer, drawH, paintSky, breeze, sunMotes, mist, flame, flicker, oakLeaf } = LM;
const { bough, leafClump, leaf, shroom, paintDaySky, butterflies, bees } = FC;
const { daisy, dewGlints, dandelionSeeds, atop, lightPass, glazeFor, hazeBand, cloneC, to8, maskOf, grain, pageG, castShadow, goodnightSky } = TH;
export { view, RES, breeze, swayGrass, glowFlies, sunMotes, mist, softStars, drawMoon } from '../lion-and-mouse/scene.js';
export { butterflies, bees } from '../fox-and-crow/scene.js';
export { dewGlints, dandelionSeeds, ladybird, bumblebee } from '../tortoise-and-hare/scene.js';
const RES = LM.RES;
const INKC = '#3a2c24';
const TAU = Math.PI * 2;
const S0 = 0.85, ANT0 = S0 * 0.58;

// ---------------------------------------------------------------- moods
export const MOODS = {
  morning: { ...TH.MOODS.morning, sun: [1640, 170] },
  noon: { ...TH.MOODS.noon },
  late: { name: 'late', sky: ['#7ea2cc', '#c6d0cc', '#f8dca4'], cloud: '#fff4e0', cloudShade: '#c8b4a4', sun: [1460, 250], sunCol: '#fff4d0', glow: '#ffd890',
    haze: '#f4e2b8', hazeK: 0.3, shadow: '#5a5638', shadowA: 0.28, light: '#ffdc98', warm: 0.28 },
  autumn: { name: 'autumn', sky: ['#7898c0', '#c8c6bc', '#f0d4ac'], cloud: '#fff0dc', cloudShade: '#c4a89c', sun: [380, 420], sunCol: '#fff0c8', glow: '#f6d09c',
    haze: '#f0dcc0', hazeK: 0.11, shadow: '#5a4a38', shadowA: 0.3, light: '#ffcc88', warm: 0.35 },
  snow: { name: 'snow', sky: ['#98b6d6', '#c8d8e6', '#f6eedc'], cloud: '#fbfcfe', cloudShade: '#b4c4d8', sun: [1500, 250], sunCol: '#fffaf0', glow: '#fff0d0',
    haze: '#e8eef4', hazeK: 0.34, shadow: '#7088a8', shadowA: 0.24, light: '#fff4dc', warm: 0.15 },
  night: { ...LM.MOODS.night, moon: [1210, 220] },
  hearth: { name: 'hearth', shadow: '#5a3a24', shadowA: 0.3 },
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.morning);
const isNight = (m) => m.name === 'night';
const seasonOf = (m) => (m.name === 'autumn' ? 'autumn' : m.name === 'snow' || m.name === 'night' ? 'winter' : 'summer');
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };

// the season's colours
const SEA = {
  summer: { blade: ['#7fae4a', '#94bc56', '#6a9a3e', '#a8c460', '#88b04e', '#76a446'], far: ['#b2cca0', '#bcd4a6', '#a6c49a', '#c6d8aa'],
    ground: ['#8aa058', '#7a9450', '#9aae64', '#a09a66'], moss: ['#7a9a48', '#8aa852', '#6a8a40', '#9cb45c'], path: ['#e4cea2', '#d8c296', '#ecdab2', '#cfb88a'],
    clover: ['#5e9444', '#6aa04c', '#548a3e', '#78aa54'], fg: ['#5e8a3a', '#6e9a42', '#4e7a34'] },
  autumn: { blade: ['#c8a85a', '#b89448', '#d6ba6a', '#a88a44', '#c49a50', '#9c9a4c', '#c88a46'], far: ['#e6cc9c', '#dcc090', '#ecd8ac', '#d8b888'],
    ground: ['#a8984e', '#988a4a', '#b4a058', '#8a8044'], moss: ['#9a9a4a', '#a8a050', '#8a8a42', '#b4a858'], path: ['#e4c89a', '#d8ba8c', '#ecd4a6', '#cfae80'],
    clover: ['#8a9a4a', '#a09848', '#7a8a40', '#b0a050'], fg: ['#8a7a3a', '#a08440', '#7a6a34'] },
  winter: { blade: ['#7e9a7c', '#8aa284', '#70907a', '#98aa8c', '#8a9a7c'], far: ['#dae4ec', '#e4eaf0', '#d0dce6', '#e8eef2'],
    ground: ['#f6f6f2', '#eef2f4', '#f8f6f0', '#e6ecf2'], moss: ['#f4f4f0', '#eaf0f4', '#f8f8f4'], path: ['#f4f2ec', '#eceff2', '#f6f4ee'],
    clover: ['#4e7a44', '#5a8448', '#46703e'], fg: ['#56705a', '#62785e', '#4a6450'] },
};
const SNOW = '#fbfaf6', SNOWSH = '#bccde0';

// ---------------------------------------------------------------- set-building plumbing
const pageTr = (x0 = -M, y0 = -MY, res = RES) => (g) => g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
// the mood glaze: the tortoise-and-hare glaze for morning / noon / late / night; autumn a warm gold from the low sun on
// the left; snow a pale clean light (cool in the shade, a touch of gold toward the sun, never grey)
function glazeMood(c, m, seed, T) {
  if (m.name === 'hearth') return;
  if (m.name !== 'autumn' && m.name !== 'snow') return glazeFor(c, m, seed, T ? { T } : {});
  const BIG = (g, f) => { g.fillStyle = f; g.fillRect(-8000, -2000, 24000, 5000); }, [sx, sy] = m.sun;
  if (m.name === 'autumn') {
    atop(c, 'soft-light', 0.32, (g) => { const rg = g.createRadialGradient(sx, sy, 50, sx, sy, 2300); rg.addColorStop(0, '#ffcc84'); rg.addColorStop(0.5, '#f4c890'); rg.addColorStop(1, '#a8a490'); BIG(g, rg); }, T);
    atop(c, 'multiply', 0.12, (g) => BIG(g, '#f8dcb0'), T);
  } else {
    atop(c, 'soft-light', 0.24, (g) => { const rg = g.createRadialGradient(sx, sy, 50, sx, sy, 2300); rg.addColorStop(0, '#fff0cc'); rg.addColorStop(0.5, '#e8ecf0'); rg.addColorStop(1, '#b4c4d8'); BIG(g, rg); }, T);
    atop(c, 'multiply', 0.05, (g) => BIG(g, '#e6eef8'), T);
  }
}
function skyOf(g, m, o = {}) {
  if (isNight(m)) return paintSky(g, 'night', { moon: o.moon || m.moon, clouds: 2, ...o });
  paintDaySky(g, m, { clouds: m.name === 'snow' ? 3 : m.name === 'noon' ? 4 : 5, sunX: o.sunX ?? m.sun[0], sunY: o.sunY ?? m.sun[1], ...o });
  if (m.name === 'snow') { g.save(); g.globalCompositeOperation = 'screen'; pool(g, 960, 300, 1400, 500, '#f4f6fa', 0.35); g.restore(); }
}
// a sprite: fn painted in page coordinates into its own small 2x canvas over box [x0, y0, x1, y1]
function spriteOf(box, fn) {
  const [x0, y0, x1, y1] = box, c = canvas((x1 - x0) * RES, (y1 - y0) * RES, false), g = c.getContext('2d');
  g.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES); fn(g); return { c, x0, y0, w: x1 - x0, h: y1 - y0 };
}
const spriteT = (S) => pageTr(S.x0, S.y0);
function glazedSprite(S, m, seed) { const c = cloneC(S.c); glazeMood(c, m, seed, spriteT(S)); return { ...S, c: to8(c) }; }
// draw a sprite rotated by a about its root (bx, by)
function drawSway(g, S, bx, by, a = 0) { g.save(); g.translate(bx, by); g.rotate(a); g.translate(-bx, -by); g.drawImage(S.c, S.x0, S.y0, S.w, S.h); g.restore(); }
const swayA = (t, ph, k = 1, wind = null) => k * (0.008 * Math.sin(t * 0.9 + ph) + 0.004 * Math.sin(t * 2.1 + ph * 1.7) + 0.016 * ((wind ?? breeze(t)) - 0.35));
function finish(L) { for (const k of ['back', 'near', 'front']) if (L[k]) { grain(L[k], 0.2, 5 + k.length); L[k] = to8(L[k]); } return L; }

// ================================================================ PAINTERS (insect scale)
// a ribbon round a centre line with a width function wf(u) (u 0 base .. 1 tip)
function ribbonF(line, wf) {
  const L = [], R = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = wf(i / (line.length - 1)) / 2; L.push([line[i][0] - dy * w, line[i][1] + dx * w]); R.push([line[i][0] + dy * w, line[i][1] - dx * w]);
  }
  return { sh: L.concat(R.slice().reverse()), L, R };
}
// a blade's centre line: up from (x, y), h long, leaning, the top arching over (arch rad at the tip; + to the right)
function bladeLine(x, y, h, lean, arch, n = 16) {
  let px = x, py = y; const pts = [[x, y]];
  for (let i = 1; i <= n; i++) { const u = i / n, a = -Math.PI / 2 + lean + arch * u * u; px += Math.cos(a) * h / n; py += Math.sin(a) * h / n; pts.push([px, py]); }
  return pts;
}
// a soft lump of snow (rx, ry) sitting on (x, y): white, a cool shadow underneath, a faint ink top
function snowLump(g, x, y, rx, ry, seed, inkA = 0.3) {
  const r = rng(seed), pts = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, a = Math.PI + u * Math.PI; pts.push([x + Math.cos(a) * rx * (1 + r.gauss(0, 0.03)), y + Math.sin(a) * ry * 1.25 * (0.85 + 0.15 * Math.sin(u * 9 + seed))]); }
  pts.push([x + rx * 0.9, y + ry * 0.25], [x + rx * 0.4, y + ry * 0.42], [x - rx * 0.3, y + ry * 0.38], [x - rx * 0.9, y + ry * 0.22]);
  const sh = smooth(pts, true, 3);
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(SNOWSH, 0.35); g.beginPath(); g.ellipse(x + rx * 0.1, y + ry * 0.45, rx * 1.02, ry * 0.35, 0, 0, TAU); g.fill(); g.restore();
  const gr = g.createLinearGradient(0, y - ry * 1.2, 0, y + ry * 0.4); gr.addColorStop(0, '#fdfdfa'); gr.addColorStop(0.55, SNOW); gr.addColorStop(1, '#d4e0ec');
  g.fillStyle = gr; path(g, sh); g.fill();
  if (inkA) ink(g, sh.slice(2, 46), { width: 0.8, alpha: inkA * 0.8, gaps: 1.4, seed: seed + 1, color: '#6a7488' });
}
// snow lying along a line wherever it is near level (a blade, a twig, a leaf's top): a continuous soft ridge on its
// upper edge over each level run, thickest where it is flattest, and a little cap on the tip
function snowAlong(g, line, wf, seed, k = 1) {
  const r = rng(seed), n = line.length, lev = [], up = [];
  for (let i = 0; i < n; i++) { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = wf(i / (n - 1)) / 2, s = ny < 0 ? 1 : -1;
    lev.push(clamp((Math.abs(b[0] - a[0]) / d - 0.4) / 0.5)); up.push([line[i][0] + nx * w * s, line[i][1] + ny * w * s]); }
  let i = 0;
  while (i < n) {
    if (lev[i] <= 0) { i++; continue; }
    let j = i; while (j + 1 < n && lev[j + 1] > 0) j++;
    if (j - i >= 1) {
      const T = [], B = [];
      for (let q = i; q <= j; q++) { const u = (q - i) / Math.max(1, j - i), th = k * lev[q] * Math.sin(Math.PI * (0.15 + 0.7 * u)) * Math.max(5, wf(q / (n - 1)) * 0.7) * r.range(0.85, 1.15);
        T.push([up[q][0], up[q][1] - th]); B.push([up[q][0], up[q][1] + 1.5]); }
      const sh = smooth(T.concat(B.reverse()), true, 3);
      g.fillStyle = SNOW; path(g, sh); g.fill();
      g.save(); path(g, sh); g.clip(); g.strokeStyle = rgba(SNOWSH, 0.6); g.lineWidth = 3; path(g, B, false); g.stroke(); g.restore();
      ink(g, smooth(T, false, 3), { width: 0.8, alpha: 0.22, gaps: 1.4, seed: seed + i, color: '#6a7488' });
    }
    i = j + 1;
  }
  const tip = line[n - 1]; if (r() < 0.5) snowLump(g, tip[0], tip[1] + 2, 5 * k, 4 * k, seed + 99, 0.15);
}
// a giant grass blade from (x, y), h tall, w wide at the base. o: sea, lean, arch, haze (0..1 toward o.hazeCol), col
function blade(g, x, y, h, w, seed, o = {}) {
  const r = rng(seed), sea = o.sea || 'summer', P = SEA[sea], hz = o.haze || 0;
  const line = bladeLine(x, y, h, o.lean ?? r.gauss(0, 0.07), o.arch ?? r.gauss(0, 0.5), 18);
  const wf = (u) => Math.max(1, w * (u < 0.5 ? 1 - u * 0.2 : (1 - u) / 0.5 * 0.9));
  const { sh, R } = ribbonF(line, wf);
  let col = o.col || r.pick(P.blade); if (hz) col = mix(col, o.hazeCol || '#dfe8e0', hz);
  wash(g, sh, { color: col, opacity: 0.97, seed, layers: hz > 0.4 ? 6 : 10, under: hz > 0.5 ? false : mix(col, '#f4ecd8', 0.45), edge: 0.25, bleed: 0.015 });
  g.save(); path(g, sh); g.clip();
  g.fillStyle = rgba(shade(col, 0.4), 0.34 * (1 - hz * 0.7)); path(g, line.concat(R.slice().reverse())); g.fill();
  g.strokeStyle = rgba(tint(col, 0.55), 0.45 * (1 - hz * 0.5)); g.lineWidth = Math.max(1, w * 0.1); path(g, line.map(([px, py], i) => [px + w * 0.16 * (1 - i / line.length), py]), false); g.stroke();
  if (sea === 'autumn' && !hz) { const tp = line[line.length - 1]; pool(g, tp[0], tp[1], h * 0.45, h * 0.45, r.pick(['#c0642e', '#b8583a', '#d08a3a', '#a86a30']), 0.55); }
  if (sea === 'summer' && !hz && r() < 0.5) { const tp = line[Math.floor(line.length * 0.7)]; pool(g, tp[0], tp[1], h * 0.3, h * 0.3, '#c8d870', 0.3); }
  g.restore();
  if (hz < 0.55) { ink(g, R, { width: 1.1, alpha: 0.55 * (1 - hz), gaps: 0.9, seed, color: INKC }); ink(g, sh.slice(0, line.length), { width: 0.8, alpha: 0.3 * (1 - hz), gaps: 1.4, seed: seed + 1, color: INKC }); }
  if (sea === 'winter' && o.snow !== false) snowAlong(g, line, wf, seed + 7, hz ? 0.7 : 1);
  return { line, sh, wf };
}
// a clover plant: a stalk up to three heart-shaped leaflets (an umbrella overhead); o.flower: a round pink head instead
function cloverBig(g, x, y, h, R, seed, sea = 'summer', o = {}) {
  const r = rng(seed), P = SEA[sea], tx = x + r.gauss(0, 0.1) * h, ty = y - h;
  penLine(g, [[x, y], [x + (tx - x) * 0.2 + r.gauss(0, 8), y - h * 0.5], [tx, ty]], { color: sea === 'winter' ? '#4a6a40' : '#5a8a3e', w: Math.max(3, R * 0.11), alpha: 0.95, weight: (u) => 1 - u * 0.25 });
  if (o.flower) {
    const fr = R * 0.62, pc = sea === 'autumn' ? '#c8a088' : '#eeb8cc';
    for (let q = 0; q < 46; q++) { const a = r() * TAU, d = Math.sqrt(r()) * fr; g.fillStyle = rgba(q % 3 ? pc : shade(pc, 0.18), 0.95); g.beginPath(); g.ellipse(tx + Math.cos(a) * d, ty - fr * 0.6 + Math.sin(a) * d * 0.95, fr * 0.2, fr * 0.11, a, 0, TAU); g.fill(); }
    g.fillStyle = rgba('#ffffff', 0.3); g.beginPath(); g.ellipse(tx - fr * 0.3, ty - fr * 0.95, fr * 0.4, fr * 0.25, 0, 0, TAU); g.fill();
    ink(g, ellipse(tx, ty - fr * 0.6, fr * 1.05, fr, 20).slice(10, 20), { width: 1, alpha: 0.4, gaps: 1, seed });
    return;
  }
  const col0 = r.pick(P.clover);
  const lf = (a, sc, front) => {
    g.save(); g.translate(tx, ty); g.rotate(a); g.scale(sc, sc * (front ? 0.85 : 0.62));
    const sh = [[0, 0], [R * 0.4, -R * 0.42], [R * 0.78, -R * 0.5], [R * 0.98, -R * 0.24], [R * 0.86, -R * 0.02], [R * 0.98, R * 0.22], [R * 0.78, R * 0.5], [R * 0.4, R * 0.42]];
    const s2 = smooth(sh); const col = front ? tint(col0, 0.08) : shade(col0, 0.12);
    wash(g, s2, { color: col, opacity: 0.97, seed: seed + Math.round(a * 10), layers: 8, under: mix(col, '#f4ecd8', 0.4), edge: 0.3 });
    g.save(); path(g, s2); g.clip();
    g.fillStyle = rgba(shade(col, 0.35), 0.35); g.beginPath(); g.ellipse(R * 0.3, R * 0.35, R * 0.7, R * 0.3, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba('#e8f0d8', sea === 'winter' ? 0.25 : 0.42); g.lineWidth = R * 0.07; g.beginPath(); g.moveTo(R * 0.36, -R * 0.3); g.lineTo(R * 0.56, 0); g.lineTo(R * 0.36, R * 0.3); g.stroke();
    if (sea === 'autumn') { for (let q = 0; q < 5; q++) { g.fillStyle = rgba(r.pick(['#a8602e', '#8a5a2a', '#c07a3a']), 0.45); g.beginPath(); g.arc(R * r.range(0.3, 0.9), R * r.range(-0.4, 0.4), R * r.range(0.05, 0.12), 0, TAU); g.fill(); } }
    g.restore();
    penLine(g, [[0, 0], [R * 0.86, 0]], { color: shade(col, 0.45), w: 1.4 / sc, alpha: 0.6 });
    ink(g, s2, { closed: true, width: 1.1 / sc, alpha: 0.55, gaps: 0.7, seed: seed + 3 });
    g.restore();
  };
  lf(-Math.PI + 0.25, 1, false); lf(-0.25, 1, false); lf(Math.PI / 2 - 0.1, 0.85, true);
  if (sea === 'winter') { snowLump(g, tx - R * 0.6, ty - R * 0.12, R * 0.5, R * 0.22, seed + 20); snowLump(g, tx + R * 0.62, ty - R * 0.1, R * 0.48, R * 0.2, seed + 21); snowLump(g, tx + R * 0.02, ty + R * 0.24, R * 0.4, R * 0.18, seed + 22); }
  return [tx, ty];
}
// a wild strawberry plant: serrated trifoliate leaves, white flowers, red berries hanging (s 1 ~ a 60 px leaflet)
function strawberry(g, x, y, s, seed, sea = 'summer') {
  const r = rng(seed);
  const lcol = sea === 'autumn' ? ['#b8502e', '#c8703a', '#a84a2e'] : sea === 'winter' ? ['#6a4a3e', '#5a5a44', '#704a3a'] : ['#4e8a3a', '#5a9640', '#467e34'];
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI / 2 + (k - 1.5) * 0.55 + r.gauss(0, 0.1), L = s * r.range(150, 210), tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L;
    penLine(g, [[x, y], [x + Math.cos(a) * L * 0.5 + r.gauss(0, 6), y + Math.sin(a) * L * 0.5], [tx, ty]], { color: '#6a7a3e', w: 3 * s, alpha: 0.9, weight: (u) => 1 - u * 0.4 });
    for (const da of [-0.95, 0, 0.95]) {
      g.save(); g.translate(tx, ty); g.rotate(a + da); g.scale(s, s * 0.7);
      const pts = []; for (let i = 0; i <= 18; i++) { const u = i / 18, th = u * TAU, rr = 34 + 4 * (i % 2); pts.push([30 + Math.cos(th) * rr * 1.0, Math.sin(th) * rr * 0.62]); }
      const col = r.pick(lcol); wash(g, pts, { color: col, opacity: 0.96, seed: seed + k * 7 + Math.round(da * 3), layers: 7, under: mix(col, '#f4ecd8', 0.4), edge: 0.3 });
      g.strokeStyle = rgba(shade(col, 0.4), 0.6); g.lineWidth = 1.2 / s; g.beginPath(); g.moveTo(0, 0); g.lineTo(62, 0); for (let q = 1; q < 5; q++) { g.moveTo(q * 12, 0); g.lineTo(q * 12 + 10, -14); g.moveTo(q * 12, 0); g.lineTo(q * 12 + 10, 14); } g.stroke();
      ink(g, pts, { closed: true, width: 1 / s, alpha: 0.5, gaps: 0.8, seed: seed + k });
      g.restore();
      if (sea === 'winter') snowLump(g, tx + Math.cos(a + da) * 36 * s, ty + Math.sin(a + da) * 30 * s - 10 * s, 26 * s, 9 * s, seed + k * 5 + Math.round(da * 9));
    }
  }
  if (sea !== 'summer') return;
  const berry = (bx, by, bs, ripe) => { const col = ripe ? '#d8382c' : '#e8d07c', sh = smooth([[bx, by - 4 * bs], [bx + 14 * bs, by + 6 * bs], [bx + 10 * bs, by + 26 * bs], [bx, by + 36 * bs], [bx - 10 * bs, by + 26 * bs], [bx - 14 * bs, by + 6 * bs]]);
    wash(g, sh, { color: col, opacity: 0.98, seed: seed + bx, layers: 8, under: true, edge: 0.35 }); pool(g, bx - 5 * bs, by + 6 * bs, 6 * bs, 8 * bs, '#ffffff', 0.45);
    for (let q = 0; q < 14; q++) { g.fillStyle = 'rgba(250,224,120,0.85)'; g.beginPath(); g.arc(bx + r.range(-9, 9) * bs, by + r.range(2, 30) * bs, 1.1 * bs, 0, TAU); g.fill(); }
    ink(g, sh, { closed: true, width: 1, alpha: 0.55, gaps: 0.6, seed: seed + by });
    for (let q = 0; q < 5; q++) { const a = Math.PI + (q - 2) * 0.55; leaf(g, bx, by - 3 * bs, 9 * bs, a - Math.PI / 2 - 0.5, '#4e8a3a'); } };
  for (let k = 0; k < 3; k++) { const bx = x + r.range(-90, 110) * s, top = y - r.range(140, 200) * s, by = top + r.range(60, 90) * s;
    penLine(g, [[x, y], [lerp(x, bx, 0.4), top], [bx, by - 4 * s]], { color: '#6a7a3e', w: 2.2 * s, alpha: 0.9 }); berry(bx, by, s * 1.2, k !== 2); }
  const fx = x - 70 * s, fy = y - 230 * s; penLine(g, [[x, y], [fx + 20 * s, fy + 80 * s], [fx, fy]], { color: '#6a7a3e', w: 2 * s, alpha: 0.9 });
  for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.fillStyle = 'rgba(252,250,244,0.97)'; g.beginPath(); g.ellipse(fx + Math.cos(a) * 14 * s, fy + Math.sin(a) * 9 * s, 12 * s, 8 * s, a, 0, TAU); g.fill(); }
  g.fillStyle = '#e8c040'; g.beginPath(); g.arc(fx, fy, 6 * s, 0, TAU); g.fill(); ink(g, ellipse(fx, fy, 26 * s, 17 * s, 20), { closed: true, width: 0.8, alpha: 0.35, gaps: 1.2, seed });
}
// an acorn boulder lying on its side on the ground at (x, gy); s 1 ~ 150 px long
function acorn(g, x, gy, s, seed, sea = 'summer') {
  const r = rng(seed), a = -0.35, cx = x, cy = gy - 52 * s, body = ellipse(cx, cy, 70 * s, 54 * s, 30, a);
  const bc = sea === 'summer' ? '#a08a48' : '#a8743c';
  wash(g, body, { color: bc, opacity: 0.98, seed, layers: 12, under: true, edge: 0.3 });
  g.save(); path(g, body); g.clip();
  for (let k = 0; k < 8; k++) penLine(g, [[cx - 70 * s, cy - 60 * s + k * 16 * s], [cx + 70 * s, cy - 80 * s + k * 16 * s]], { color: shade(bc, 0.2), w: 1.2, alpha: 0.25 });
  pool(g, cx - 10 * s, cy - 26 * s, 46 * s, 18 * s, '#fff2d8', 0.5); pool(g, cx + 20 * s, cy + 40 * s, 80 * s, 30 * s, shade(bc, 0.5), 0.45);
  g.restore(); ink(g, body, { closed: true, width: 1.3, alpha: 0.65, gaps: 0.6, seed: seed + 1 });
  // the cap on the right end, scaly, with its stalk
  const capC = [cx + 54 * s, cy - 18 * s], cap = ellipse(capC[0], capC[1], 34 * s, 50 * s, 26, a);
  wash(g, cap, { color: '#8a6a44', opacity: 0.98, seed: seed + 2, layers: 10, under: true, edge: 0.3 });
  g.save(); path(g, cap); g.clip(); for (let k = 0; k < 70; k++) { const px = capC[0] + r.range(-34, 34) * s, py = capC[1] + r.range(-50, 50) * s; g.strokeStyle = rgba('#4a3424', 0.5); g.lineWidth = 1; g.beginPath(); g.arc(px, py, 5 * s, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); }
  pool(g, capC[0] + 14 * s, capC[1] + 20 * s, 30 * s, 40 * s, '#2e2018', 0.35); g.restore();
  ink(g, cap, { closed: true, width: 1.3, alpha: 0.7, gaps: 0.5, seed: seed + 3 });
  penLine(g, [[capC[0] + 30 * s, capC[1] - 8 * s], [capC[0] + 46 * s, capC[1] - 20 * s], [capC[0] + 52 * s, capC[1] - 34 * s]], { color: '#5a4430', w: 5 * s, alpha: 0.9 });
  if (sea === 'winter') { snowLump(g, cx - 6 * s, cy - 46 * s, 70 * s, 20 * s, seed + 7); snowLump(g, capC[0] + 4 * s, capC[1] - 42 * s, 30 * s, 12 * s, seed + 8); }
  return body;
}
// a big lobed oak leaf (s ~ its half-length), with a midrib and veins; lying flat (o.flat squashes it) or hanging
function bigOakLeaf(g, x, y, s, a, col, seed, o = {}) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, o.flat ?? 1);
  const pts = [], n = 28, lob = (u, ph) => Math.pow(Math.sin(u * Math.PI), 0.8) * (0.5 + 0.16 * Math.cos(u * Math.PI * 7 + ph));
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(-s, s * 1.08, u), -lob(u, 0) * s * 0.62]); }
  for (let i = n; i >= 0; i--) { const u = i / n; pts.push([lerp(-s, s * 1.08, u), lob(u, 0.6) * s * 0.62]); }
  const sh = smooth(pts, true, 2);
  wash(g, sh, { color: col, opacity: 0.97, seed, layers: 10, under: mix(col, '#f4ecd8', 0.4), edge: 0.35 });
  g.save(); path(g, sh); g.clip(); pool(g, s * 0.2, s * 0.3, s * 0.9, s * 0.4, shade(col, 0.35), 0.4); pool(g, -s * 0.1, -s * 0.25, s * 0.6, s * 0.25, tint(col, 0.4), 0.35); g.restore();
  penLine(g, [[-s * 1.1, 0], [s * 1.05, 0]], { color: shade(col, 0.4), w: Math.max(1.2, s * 0.035), alpha: 0.7 });
  g.save(); path(g, sh); g.clip(); g.strokeStyle = rgba(shade(col, 0.35), 0.5); g.lineWidth = Math.max(0.8, s * 0.015);
  for (let i = 1; i < 8; i++) { const u = lerp(-0.8, 0.9, i / 8) * s; g.beginPath(); g.moveTo(u, 0); g.lineTo(u + s * 0.22, -s * 0.38); g.moveTo(u, 0); g.lineTo(u + s * 0.22, s * 0.38); g.stroke(); } g.restore();
  ink(g, sh, { closed: true, width: 1.2, alpha: 0.6, gaps: 0.6, seed: seed + 1 });
  g.restore();
  return sh;
}
// the big buttercup: a cup of five glossy petals on a stalk. part 'back' (the stalk, sepals and the inside of the back
// petals) or 'front' (the two front petals, drawn over whoever lies in it). (cx, cy): the middle of the cup's mouth.
function buttercup(g, cx, cy, R, seed, part = 'back', gy = null) {
  const r = rng(seed), Y = '#f6c624', Y2 = '#eaa818', ry = R * 0.3;
  if (part === 'back') {
    if (gy != null) { penLine(g, [[cx + R * 0.32, gy], [cx + R * 0.22, lerp(gy, cy, 0.5)], [cx + R * 0.02, cy + R * 0.78]], { color: '#5e8a3a', w: R * 0.16, alpha: 0.97, weight: (u) => 1 - u * 0.3 });
      for (let k = 0; k < 3; k++) { const lx = cx + R * 0.3 + (k - 1) * R * 0.9, ly = gy - R * 0.1; bigOakLeafLike(g, lx, ly, R * 0.7, -Math.PI / 2 + (k - 1) * 0.9, seed + k); } }
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.5; leaf(g, cx, cy + R * 0.72, R * 0.42, a + Math.PI, rgba('#6a9a40', 0.95), rgba('#4e7a30', 0.7)); }
    const backPet = (ox, top, w, sd) => { const sh = smooth([[cx + ox - w, cy + ry * 0.2], [cx + ox - w * 1.05, cy - top * 0.6], [cx + ox - w * 0.5, cy - top], [cx + ox + w * 0.5, cy - top], [cx + ox + w * 1.05, cy - top * 0.6], [cx + ox + w, cy + ry * 0.2], [cx + ox, cy + ry * 0.5]]);
      wash(g, sh, { color: Y, opacity: 0.98, seed: sd, layers: 10, under: true, edge: 0.3 });
      g.save(); path(g, sh); g.clip(); pool(g, cx + ox, cy + ry * 0.5, w * 1.2, top * 0.7, '#c88a10', 0.5); pool(g, cx + ox - w * 0.2, cy - top * 0.6, w * 0.5, top * 0.22, '#fffbe8', 0.85); g.restore();
      ink(g, sh, { closed: true, width: 1.2, alpha: 0.55, gaps: 0.6, seed: sd + 1 }); };
    backPet(-R * 0.62, R * 0.62, R * 0.42, seed + 11); backPet(R * 0.62, R * 0.6, R * 0.42, seed + 12); backPet(0, R * 0.78, R * 0.46, seed + 13);
    // the inside: the floor of the cup with its green-gold heart and stamens
    const mouth = ellipse(cx, cy, R, ry, 30);
    wash(g, mouth, { color: '#e8b020', opacity: 0.95, seed: seed + 14, layers: 8 });
    g.save(); path(g, mouth); g.clip(); pool(g, cx, cy + ry * 0.4, R * 0.7, ry, '#a88a20', 0.5); g.restore();
    for (let k = 0; k < 26; k++) { const a = r() * TAU, d = r() * R * 0.3; penLine(g, [[cx, cy + 4], [cx + Math.cos(a) * d, cy - R * 0.12 + Math.sin(a) * d * 0.3]], { color: '#c8a030', w: 1.2, alpha: 0.7 }); g.fillStyle = '#f4dc60'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy - R * 0.12 + Math.sin(a) * d * 0.3, 3, 0, TAU); g.fill(); }
    return;
  }
  // front petals: from the front rim down round the bowl
  const rim = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; rim.push([cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * ry]); }
  const frontPet = (from, to, sd, col) => { const a0 = from * Math.PI, a1 = to * Math.PI, pts = [];
    for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10); pts.push([cx + Math.cos(a) * R * 1.04, cy + Math.sin(a) * ry - Math.sin(i / 10 * Math.PI) * R * 0.26]); }
    const xm = cx + Math.cos((a0 + a1) / 2) * R * 0.7; pts.push([lerp(pts[10][0], xm, 0.3), cy + R * 0.5], [xm, cy + R * 0.78], [lerp(pts[0][0], xm, 0.3), cy + R * 0.5]);
    const sh = smooth(pts); wash(g, sh, { color: col, opacity: 0.99, seed: sd, layers: 10, under: true, edge: 0.3 });
    g.save(); path(g, sh); g.clip(); pool(g, xm, cy + R * 0.7, R * 0.6, R * 0.3, '#b07a10', 0.45); pool(g, xm - R * 0.1, cy + R * 0.12, R * 0.3, R * 0.12, '#fffbe8', 0.8);
    for (let q = 0; q < 5; q++) penLine(g, [[xm + (q - 2) * R * 0.1, cy + R * 0.7], [xm + (q - 2) * R * 0.18, cy + R * 0.1]], { color: '#d09010', w: 1, alpha: 0.3 }); g.restore();
    ink(g, sh, { closed: true, width: 1.3, alpha: 0.6, gaps: 0.5, seed: sd + 1 }); };
  frontPet(0.52, 1.02, seed + 21, Y2); frontPet(-0.02, 0.5, seed + 22, Y);
  void rim;
}
// a buttercup leaf (deeply lobed, low) for the plant's foot
function bigOakLeafLike(g, x, y, s, a, seed) {
  g.save(); g.translate(x, y); g.rotate(a);
  for (let k = 0; k < 3; k++) { const aa = (k - 1) * 0.7; g.save(); g.rotate(aa); const sh = smooth([[0, 0], [s * 0.4, -s * 0.28], [s * 0.85, -s * 0.2], [s, 0], [s * 0.85, s * 0.2], [s * 0.4, s * 0.28]]);
    wash(g, sh, { color: '#5a8e3e', opacity: 0.96, seed: seed + k, layers: 6, under: '#a8c48c', edge: 0.3 }); ink(g, sh, { closed: true, width: 1, alpha: 0.5, gaps: 0.8, seed: seed + k + 5 }); g.restore(); }
  g.restore();
}
// a grass seed (a fat golden oval): the seed patch, the cupboard
function seedAt(g, x, y, s, a, seed, col = null) {
  const c = col || ['#e8bc58', '#dcae48', '#f0c868', '#d4a040'][seed % 4];
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 11 * s, 6.5 * s, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,248,220,0.6)'; g.beginPath(); g.ellipse(-3 * s, -2 * s, 5 * s, 2 * s, 0, 0, TAU); g.fill();
  g.strokeStyle = rgba('#8a6024', 0.6); g.lineWidth = 0.8; g.beginPath(); g.moveTo(-9 * s, 0); g.lineTo(9 * s, 0); g.stroke();
  g.strokeStyle = rgba(INKC, 0.55); g.lineWidth = 0.9; g.beginPath(); g.ellipse(0, 0, 11 * s, 6.5 * s, 0, 0.3, Math.PI + 0.2); g.stroke(); g.restore();
}
// ground: earth and moss in shape sh, brushed, with crumbs (grains of sand are pebbles here); winter: soft snow
function groundIn(g, sh, sea, seed, box, o = {}) {
  const r = rng(seed), P = SEA[sea];
  if (sea === 'winter') {
    brushW(g, sh, ['#f8f8f4', '#eef2f6', '#f4f4f0', '#e4ecf4'], { seed, count: o.count ?? 220, width: [20, 60], len: [60, 220], alpha: [0.1, 0.24], base: 0.9, under: true, lifts: 0.1, angle: () => -0.02 });
    g.save(); path(g, sh); g.clip(); g.filter = `blur(${16 * RES}px)`;
    for (let k = 0; k < 40; k++) { g.fillStyle = rgba(r.pick(['#c8d6e6', '#d4deea', '#b8cadf']), r.range(0.18, 0.36)); g.beginPath(); g.ellipse(r.range(box[0], box[2]), r.range(box[1] + 20, box[3]), r.range(80, 240), r.range(10, 26), 0, 0, TAU); g.fill(); }
    g.filter = 'none'; for (let k = 0; k < 260; k++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(r.range(box[0], box[2]), r.range(box[1], box[3]), r.range(0.8, 1.8), 0, TAU); g.fill(); }
    g.restore(); return;
  }
  brushW(g, sh, P.ground.concat(P.moss), { seed, count: o.count ?? 300, width: [12, 40], len: [30, 140], alpha: [0.14, 0.3], base: 0.6, under: true, lifts: 0.15, angle: (x) => -0.04 + noise1(x * 0.003, seed) * 0.3 });
  hatch(g, sh, { color: INKC, count: o.hatch ?? 1800, len: 8, width: 0.8, alpha: 0.24, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5 });
  g.save(); path(g, sh); g.clip();
  for (let k = 0; k < (o.crumbs ?? 260); k++) { const x = r.range(box[0], box[2]), y = r.range(box[1], box[3]), d = clamp((y - box[1]) / (box[3] - box[1])), rr = lerp(1.5, 6, d) * r.range(0.6, 1.4);
    g.fillStyle = rgba(r.pick(['#c8b088', '#a88a66', '#d8c4a0', '#8a7a5e']), 0.85); g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, 0, 0, TAU); g.fill();
    if (rr > 3.5) { g.strokeStyle = rgba(INKC, 0.35); g.lineWidth = 0.7; g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, 0, 0.2, Math.PI - 0.2); g.stroke(); } }
  g.restore();
}
// the dusty ant path along centre line pts (width wAt(y)): pale earth, a worn middle, grains, edge tufts; winter: a
// softly trodden line in the snow
function antPath(g, pts, wAt, sea, seed) {
  const r = rng(seed), P = SEA[sea], L = [], R = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wAt(pts[i][1]) / 2;
    L.push([pts[i][0] + (b[1] - a[1]) / d * w * 0.5, pts[i][1] - w * 0.5 + r.gauss(0, w * 0.04)]); R.push([pts[i][0] - (b[1] - a[1]) / d * w * 0.5, pts[i][1] + w * 0.5 + r.gauss(0, w * 0.04)]); }
  const sh = smooth(L.concat(R.slice().reverse()), true, 2);
  if (sea === 'winter') {
    g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${6 * RES}px)`; g.fillStyle = 'rgba(190,206,226,0.45)'; path(g, sh); g.fill(); g.restore();
    for (let i = 0; i < 70; i++) { const p = pts[Math.floor(r() * pts.length)], w = wAt(p[1]); g.fillStyle = 'rgba(176,196,220,0.35)'; g.beginPath(); g.ellipse(p[0] + r.gauss(0, w * 0.2), p[1] + r.gauss(0, w * 0.12), w * 0.06, w * 0.03, 0, 0, TAU); g.fill(); }
    return sh;
  }
  wash(g, sh, { color: P.path[0], opacity: 0.92, seed, layers: 12, edge: 0.15 });
  brushW(g, sh, P.path, { seed: seed + 1, count: 120, width: [8, 26], len: [30, 120], alpha: [0.14, 0.3], base: 0.2, angle: () => 0.02 });
  g.save(); path(g, sh); g.clip();
  for (let k = 0; k < 520; k++) { const p = pts[Math.floor(r() * pts.length)], w = wAt(p[1]), x = p[0] + r.gauss(0, w * 0.3), y = p[1] + r.gauss(0, w * 0.18), rr = lerp(1.2, 5.5, clamp((y - 690) / 220)) * r.range(0.6, 1.5);
    g.fillStyle = rgba(r.pick(['#d8c4a0', '#c4ac84', '#e8dcc0', '#b8a07c', '#cfc0a8']), 0.9); g.beginPath(); g.ellipse(x, y, rr, rr * 0.62, r() * 3, 0, TAU); g.fill();
    if (rr > 3) { g.strokeStyle = rgba(INKC, 0.3); g.lineWidth = 0.7; g.beginPath(); g.ellipse(x, y, rr, rr * 0.62, 0, 0.1, Math.PI - 0.1); g.stroke(); } }
  g.restore();
  ink(g, L, { width: 1, alpha: 0.32, gaps: 1.6, seed: seed + 3 }); ink(g, R, { width: 1.1, alpha: 0.4, gaps: 1.4, seed: seed + 4 });
  for (let k = 0; k < 90; k++) { const side = r() < 0.5 ? L : R, p = side[Math.floor(r() * side.length)], h = lerp(8, 34, clamp((p[1] - 690) / 220));
    grassFlicks(g, p[0], p[1] + 2, h, { seed: seed + 100 + k, n: 5, colors: SEA[sea].blade, inkA: 0.4 }); }
  return sh;
}
const pathPt = (P, u) => { const n = P.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; };
// a trunk wall of bark (shape sh) with vertical fissures, ridges catching light, moss at its foot; light from the right
function barkWall(g, sh, box, seed, o = {}) {
  const r = rng(seed), bark = o.bark || '#8a7a64';
  wash(g, sh, { color: bark, opacity: 0.99, seed, layers: 14, under: '#cfc2a8', edge: 0.2 });
  brushW(g, sh, [bark, shade(bark, 0.15), tint(bark, 0.2), '#7a7466', '#958670'], { seed: seed + 1, count: 160, width: [16, 46], len: [120, 380], alpha: [0.14, 0.3], base: 0.2, angle: () => -Math.PI / 2 + r.gauss(0, 0.05) });
  g.save(); path(g, sh); g.clip();
  // ridges: long wavy plates, each with a lit right edge and an inked dark fissure on its left
  for (let k = 0; k < (o.ridges ?? 40); k++) {
    const x0 = r.range(box[0], box[2]), y0 = box[3] + 40, len = r.range(300, 900), pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([x0 + Math.sin(u * 5 + k) * 10 + noise1(u * 4 + k, seed) * 24 - u * 14 * (o.flare ?? 0), y0 - len * u]); }
    g.filter = `blur(${3 * RES}px)`; g.strokeStyle = rgba('#3a2e24', 0.28); g.lineWidth = r.range(8, 18); path(g, pts, false); g.stroke();
    g.strokeStyle = rgba('#e8dcc4', 0.13); g.lineWidth = r.range(4, 9); path(g, pts.map(([x, y]) => [x + 12, y]), false); g.stroke(); g.filter = 'none';
    ink(g, pts, { width: r.range(1, 2), alpha: 0.55, gaps: 0.9, seed: seed + 10 + k, color: INKC });
  }
  for (let k = 0; k < 120; k++) { const x = r.range(box[0], box[2]), y = r.range(box[1], box[3]); g.strokeStyle = rgba(INKC, 0.3); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.gauss(0, 3), y - r.range(10, 30)); g.stroke(); }
  for (let k = 0; k < 60; k++) { g.fillStyle = rgba(r.pick(['#a8b48c', '#b8bc98', '#8a9c6a', '#c4c4a4', '#d0c890']), r.range(0.3, 0.55)); g.beginPath(); g.ellipse(r.range(box[0], box[2]), r.range(box[1], box[3]), r.range(6, 22), r.range(4, 12), r() * 3, 0, TAU); g.fill(); }
  // the shaded side (away from the light) and a soft dark at the foot
  if (o.shadeX != null) { const lg = g.createLinearGradient(o.shadeX[0], 0, o.shadeX[1], 0); lg.addColorStop(0, 'rgba(40,30,24,0.45)'); lg.addColorStop(1, 'rgba(40,30,24,0)'); g.fillStyle = lg; g.fillRect(box[0] - 100, box[1] - 100, box[2] - box[0] + 200, box[3] - box[1] + 200); }
  g.restore();
}

// Bark on a ROUND trunk: dark to both edges with a lit band right of centre; broken ridge-plates whose spacing crowds
// toward the edges (they wrap round the form) and short cross-cracks bowing over the eye-line; lichen rosettes, moss
// on the shaded side and low down. cyl [xL, xR] = the trunk's full width; rim = its visible edge (darkened); eye = eye-line y.
function barkRound(g, sh, box, seed, o = {}) {
  const r = rng(seed), bark = o.bark || '#8a7a64', [xL, xR] = o.cyl, cx = (xL + xR) / 2, R = (xR - xL) / 2, eye = o.eye ?? 780;
  const X = (u) => cx + R * Math.sin((u - 0.5) * Math.PI);
  wash(g, sh, { color: bark, opacity: 0.99, seed, layers: 14, under: '#cfc2a8', edge: 0.2 });
  brushW(g, sh, [bark, shade(bark, 0.15), tint(bark, 0.2), '#7a7466', '#958670'], { seed: seed + 1, count: 140, width: [16, 46], len: [120, 380], alpha: [0.12, 0.26], base: 0.2, angle: () => -Math.PI / 2 + r.gauss(0, 0.05) });
  g.save(); path(g, sh); g.clip();
  // the round form
  { const lg = g.createLinearGradient(xL, 0, xR, 0); for (const [u, a] of [[0, 0.7], [0.12, 0.5], [0.3, 0.2], [0.5, 0.04], [0.64, 0], [0.8, 0.14], [0.92, 0.42], [1, 0.62]]) lg.addColorStop(u, `rgba(36,26,18,${a})`);
    g.fillStyle = lg; g.fillRect(box[0] - 100, box[1] - 100, box[2] - box[0] + 200, box[3] - box[1] + 200);
    const lb = g.createLinearGradient(xL, 0, xR, 0); lb.addColorStop(0.46, 'rgba(244,228,196,0)'); lb.addColorStop(0.64, 'rgba(244,228,196,0.22)'); lb.addColorStop(0.8, 'rgba(244,228,196,0)');
    g.globalCompositeOperation = 'screen'; g.fillStyle = lb; g.fillRect(box[0] - 100, box[1] - 100, box[2] - box[0] + 200, box[3] - box[1] + 200); g.globalCompositeOperation = 'source-over'; }
  // ridge-plates: broken lengths, thinner and closer toward the edges
  const cols = o.ridges ?? 44;
  for (let k = 0; k < cols; k++) {
    const u0 = (k + r.range(0.15, 0.85)) / cols, sq = Math.cos((u0 - 0.5) * Math.PI); let y = box[3] + 30, q = 0;
    while (y > box[1] - 60) {
      const len = r.range(80, 260), pts = [], du = r.gauss(0, 0.006);
      for (let i = 0; i <= 8; i++) { const v = i / 8, uu = clamp(u0 + du * v + noise1(v * 1.6 + k * 3.1 + y * 0.004, seed) * 0.012, 0, 1); pts.push([X(uu), y - len * v]); }
      g.filter = `blur(${3 * RES}px)`; g.strokeStyle = rgba('#30241a', 0.34); g.lineWidth = r.range(7, 15) * (0.35 + 0.65 * sq); path(g, pts, false); g.stroke();
      g.strokeStyle = rgba('#efe0c4', 0.2 * sq); g.lineWidth = r.range(4, 8) * sq; path(g, pts.map(([x, yy]) => [x + 11 * sq, yy]), false); g.stroke(); g.filter = 'none';
      ink(g, pts, { width: r.range(0.9, 1.8), alpha: 0.55, gaps: 0.6, seed: seed + 10 + k * 37 + q, color: INKC });
      y -= len + r.range(16, 70); q++;
    }
  }
  // cross-cracks between the plates, bowing up over the eye-line as they wrap the trunk
  for (let k = 0; k < 34; k++) { const u = r.range(0.04, 0.96), w = r.range(0.015, 0.04), y = r.range(box[1], box[3] - 20), pts = [];
    for (let i = 0; i <= 6; i++) { const uu = u - w / 2 + w * i / 6; pts.push([X(uu), y + (y - eye) * 0.06 * (1 - Math.cos((uu - 0.5) * Math.PI))]); }
    g.filter = `blur(${2 * RES}px)`; g.strokeStyle = rgba('#30241a', 0.22); g.lineWidth = 4; path(g, pts, false); g.stroke(); g.filter = 'none';
    ink(g, pts, { width: 0.9, alpha: 0.3, gaps: 0.8, seed: seed + 900 + k, color: INKC }); }
  // lichen: pale grey-green rosettes and a few golden spots
  for (let k = 0; k < 22; k++) { const u = r.range(0.08, 0.95), x = X(u), y = r.range(box[1] + 40, box[3] - 60), rr = r.range(8, 20) * (0.4 + 0.6 * Math.cos((u - 0.5) * Math.PI)), col = r.pick(['#a8b490', '#b4bc98', '#9aa884']);
    for (let q = 0; q < 12; q++) { g.fillStyle = rgba(col, r.range(0.3, 0.55)); g.beginPath(); g.ellipse(x + r.gauss(0, rr * 0.6), y + r.gauss(0, rr * 0.5), r.range(2, rr * 0.5), r.range(1.5, rr * 0.35), r() * 3, 0, TAU); g.fill(); } }
  for (let k = 0; k < 16; k++) { g.fillStyle = rgba(r.pick(['#d8b850', '#c8a040', '#e0c868']), r.range(0.5, 0.75)); g.beginPath(); g.ellipse(X(r.range(0.3, 0.9)), r.range(box[1], box[3]), r.range(4, 10), r.range(3, 7), r() * 3, 0, TAU); g.fill(); }
  // moss: on the shaded side and around the foot
  for (let k = 0; k < (o.moss ?? 26); k++) { const low = k % 2 === 0, u = low ? r.range(0.05, 0.75) : r.range(0.02, 0.3), y = low ? r.range(box[3] - 220, box[3] - 20) : r.range(box[1] + 100, box[3] - 100);
    mossPatch(g, X(u), y, r.range(24, 60) * (0.5 + 0.5 * Math.cos((u - 0.5) * Math.PI)), r.range(14, 30), seed + 700 + k); }
  if (o.rim) { g.filter = `blur(${16 * RES}px)`; g.strokeStyle = 'rgba(30,22,16,0.5)'; g.lineWidth = 70; path(g, o.rim, false); g.stroke(); g.filter = 'none'; }
  g.restore();
}
// a soft cushion of moss: many little dabs, light on top
function mossPatch(g, x, y, rx, ry, seed) {
  const r = rng(seed);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d, top = (y - py) / ry;
    g.fillStyle = rgba(top > 0.2 ? r.pick(['#9ab060', '#a8bc6c', '#8aa458']) : r.pick(['#6a8a3c', '#5a7a34', '#7a9a48']), r.range(0.55, 0.85)); g.beginPath(); g.ellipse(px, py, r.range(4, 9), r.range(3, 6), r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 8; i++) { g.fillStyle = rgba('#c4d488', 0.7); g.beginPath(); g.arc(x + r.gauss(0, rx * 0.4), y - ry * r.range(0.3, 0.8), r.range(1.5, 3), 0, TAU); g.fill(); }
}

// ================================================================ AMBIENT LIFE (functions of t, cheap)
// big soft snowflakes drifting down (insect scale: the size of a hand). size [min, max] px radius; area; k strength
export function snowfall(g, t, n = 60, area = { x0: -60, x1: 1980, y0: -40, y1: 1100 }, seed = 3, k = 1, size = [3, 9], speed = 1, wind = 0.3) {
  if (k <= 0) return;
  const r = rng(seed), hgt = area.y1 - area.y0;
  g.save();
  for (let i = 0; i < n; i++) {
    const sz = lerp(size[0], size[1], Math.pow(r(), 1.6)), v = (14 + sz * 3.2) * speed * r.range(0.8, 1.2), off = r() * hgt, x0 = r.range(area.x0, area.x1), ph = r() * TAU, amp = r.range(12, 40);
    const y = area.y0 + ((t * v + off) % hgt), x = x0 + Math.sin(t * 0.5 + ph) * amp + (t * v * wind * 0.3) % 200 - 100 + Math.sin(y * 0.004 + ph) * 20;
    const a = k * Math.min(1, (y - area.y0) / 60, (area.y1 - y) / 60);
    if (a <= 0) continue;
    const gr = g.createRadialGradient(x, y, 0, x, y, sz * 1.6); gr.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); gr.addColorStop(0.45, `rgba(250,252,255,${0.75 * a})`); gr.addColorStop(1, 'rgba(240,246,255,0)');
    g.fillStyle = gr; g.fillRect(x - sz * 1.6, y - sz * 1.6, sz * 3.2, sz * 3.2);
    if (sz > 7) { g.strokeStyle = `rgba(255,255,255,${0.55 * a})`; g.lineWidth = Math.max(0.8, sz * 0.12); const rot = t * 0.3 + ph; g.beginPath();
      for (let q = 0; q < 6; q++) { const aa = rot + q * Math.PI / 3; g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * sz * 1.5, y + Math.sin(aa) * sz * 1.5); } g.stroke(); }
  }
  g.restore();
}
// oak leaves twirling down (red, gold, russet), turning over as they fall; s scale (1 ~ 30 px)
export function fallingLeaves(g, t, n = 6, area = { x0: -100, x1: 2000, y0: -80, y1: 1000 }, seed = 5, k = 1, s = 1, wind = 0.5) {
  if (k <= 0) return;
  const r = rng(seed), hgt = area.y1 - area.y0;
  for (let i = 0; i < n; i++) {
    const sz = s * r.range(22, 46), v = r.range(28, 50) * (0.7 + 0.6 * wind), off = r() * hgt, x0 = r.range(area.x0, area.x1), ph = r() * TAU, col = r.pick(['#c8582e', '#e09a34', '#b8402a', '#d8b040', '#a86a30', '#e07a30']);
    const u = ((t * v + off) % hgt), y = area.y0 + u, x = x0 - u * (0.3 + wind * 0.5) + Math.sin(t * 0.9 + ph) * 60;
    const a = k * Math.min(1, u / 80, (hgt - u) / 80); if (a <= 0) continue;
    const L = leafSprite(i % 6); g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(Math.sin(t * 1.3 + ph) * 0.9 + t * 0.4); g.scale(Math.cos(t * 1.7 + ph), 1);
    g.drawImage(L, -sz, -sz * 0.7, sz * 2, sz * 1.4); void col;
    g.restore();
  }
}
// six painted oak leaves (red, gold, russet) for the falling leaves
const LEAFS = [];
function leafSprite(i) { if (!LEAFS[i]) { const c = canvas(200, 140, false), g = c.getContext('2d'); g.translate(100, 70); bigOakLeaf(g, 0, 0, 84, 0, ['#c8582e', '#e09a34', '#b8402a', '#d8b040', '#a86a30', '#e07a30'][i], 8800 + i); LEAFS[i] = c; } return LEAFS[i]; }
// sparks rising from a fire at (x, y)
export function embers(g, t, x, y, n = 10, k = 1, seed = 7) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const p = ((t * (0.25 + 0.15 * noise1(i, seed)) + i / n) % 1), ex = x + Math.sin(t * 1.3 + i * 2) * 14 * p + (noise1(i * 3, seed) - 0.5) * 60 * p, ey = y - p * 240;
    const a = k * Math.sin(p * Math.PI) * (0.6 + 0.4 * Math.sin(t * 9 + i)); pool(g, ex, ey, 6, 6, '#ffb050', 0.6 * a); g.fillStyle = `rgba(255,230,160,${0.9 * a})`; g.beginPath(); g.arc(ex, ey, 1.6, 0, TAU); g.fill(); }
  g.restore();
}
// a puff of warm air curling out of a doorway (x, y) toward the right, k 0..1
export function warmPuff(g, t, x, y, k = 1) {
  if (k <= 0) return;
  g.save();
  for (let i = 0; i < 9; i++) { const u = ((t * 0.18 + i / 9) % 1), px = x + u * 260 + Math.sin(u * 6 + t) * 18, py = y - u * 160 - Math.sin(u * 3) * 30;
    g.fillStyle = `rgba(255,244,224,${0.3 * Math.sin(u * Math.PI) * k})`; g.beginPath(); g.ellipse(px, py, 18 + u * 50, 12 + u * 30, 0, 0, TAU); g.fill(); }
  g.restore();
}

// ================================================================ THE MEADOW (s1, s2, s4, s5)
const MPATH = smooth([[2040, 890], [1720, 858], [1420, 836], [1140, 822], [880, 814], [640, 800], [440, 780], [280, 756], [150, 732], [40, 712], [-110, 694]], false, 6);
const mpathW = (y) => 22 + clamp((y - 690) / 200) * 120;
const STALK = { base: [978, 740], top: [1004, 416] };   // top lowered 44 (hopper-rig: he sits ON it; keeps his head in the meet view)
const SLOPE = smooth([[2030, 520], [1820, 566], [1620, 636], [1440, 710], [1300, 768], [1190, 806]], false, 6);
const bankTop = (x) => (x < 1190 ? 806 : x > 2030 ? 520 : (() => { for (let i = 1; i < SLOPE.length; i++) if (SLOPE[i][0] <= x) { const a = SLOPE[i - 1], b = SLOPE[i]; return lerp(a[1], b[1], (a[0] - x) / ((a[0] - b[0]) || 1)); } return 806; })());
export const MEADOW = {
  s: S0, antS: ANT0,
  stalk: STALK,
  ant: { x: 860, y: 816, s: ANT0 },
  hopper: { x: 1220, y: 826, s: S0 },
  seeds: { x: 700, y: 806 },
  meet: { cx: 980, cy: 560, z: 1.45 },
  snowFlake: { x: 1060, y: 240 },
  groundAt: (x) => LM.yOn(MPATH.slice().reverse(), x),
  pathAt: (u) => { const [x, y] = pathPt(MPATH, u); return { x, y, k: clamp((y - 690) / (816 - 690), 0.25, 1.4) }; },
  slopeAt: (u) => { const [x, y] = pathPt(SLOPE, u), [x2, y2] = pathPt(SLOPE, Math.min(1, u + 0.02)), [x1, y1] = pathPt(SLOPE, Math.max(0, u - 0.02)); return { x, y, a: Math.atan2(y1 - y2, x1 - x2) }; },
  seatAt: (t, wind = null) => { const a = swayA(t, 1.3, 0.6, wind), dx = STALK.top[0] - STALK.base[0], dy = STALK.top[1] - STALK.base[1];
    return { x: STALK.base[0] + dx * Math.cos(a) - dy * Math.sin(a), y: STALK.base[1] + dx * Math.sin(a) + dy * Math.cos(a), a }; },
};
// layout: shared by every season (same rng), so the meadow is the same place all year
const ML = (() => {
  const r = rng(7100), far = [], mid = [];
  for (let i = 0; i < 46; i++) far.push({ x: r.range(-M, W + M), y: r.range(640, 700), h: r.range(420, 900), w: r.range(16, 34), arch: r.gauss(0, 0.6), sd: 7200 + i });
  for (let i = 0; i < 34; i++) { let x = r.range(-M, W + M); if (Math.abs(x - 1000) < 170) x += x < 1000 ? -200 : 200; mid.push({ x, y: r.range(700, 742), h: r.range(320, 720), w: r.range(26, 46), arch: r.gauss(0, 0.55), sd: 7300 + i }); }
  return { far: far.sort((a, b) => a.y - b.y), mid: mid.sort((a, b) => a.y - b.y) };
})();
const MREF = {};
function meadowFar(g, sea) {
  const r = rng(7110), P = SEA[sea], hz = sea === 'winter' ? '#e4eaf0' : sea === 'autumn' ? '#f0dcb8' : '#dfe8d8';
  // the far meadow floor and soft masses of grass and flowers
  const fl = []; for (let x = -M - 40; x <= W + M + 40; x += 40) fl.push([x, 650 + 14 * Math.sin(x * 0.006)]);
  brushW(g, fl.concat([[W + M + 40, 760], [-M - 40, 760]]), P.far, { seed: 7111, count: 120, width: [20, 50], len: [80, 260], alpha: [0.14, 0.28], base: 0.6, lifts: 0.2 });
  g.save(); g.filter = `blur(${10 * RES}px)`;
  for (let k = 0; k < 30; k++) { g.fillStyle = rgba(r.pick(P.far.concat(sea === 'summer' ? ['#f4e8a0', '#f8f0e4'] : sea === 'autumn' ? ['#e8cc9c', '#dcb88c'] : ['#f4f6f8'])), r.range(0.3, 0.6)); g.beginPath(); g.ellipse(r.range(-M, W + M), r.range(560, 700), r.range(60, 200), r.range(30, 80), 0, 0, TAU); g.fill(); }
  g.restore();
  // the old oak far off on the LEFT: a great trunk rising out of the frame, roots like hills, the little round door
  const tr = smooth([[-M - 60, 720], [-M - 60, -MY - 60], [250, -MY - 60], [262, 200], [290, 460], [340, 600], [430, 670], [560, 706], [380, 712], [120, 716]]);
  barkWall(g, tr, [-M, -MY, 560, 716], 7120, { bark: mix('#8a7a64', hz, 0.12), ridges: 26, shadeX: [-M, 160] });
  g.save(); path(g, tr); g.clip(); g.globalCompositeOperation = 'screen'; pool(g, 230, 300, 90, 600, '#f6ecd4', 0.3); g.restore();
  ink(g, tr.filter(([x, y]) => x > 150 && y > -MY), { width: 1.6, alpha: 0.5, gaps: 0.6, seed: 7123 });
  for (const [pts, w0] of [[[[240, 640], [330, 690], [450, 712], [560, 718]], 70], [[[60, 660], [20, 700], [-40, 716], [-120, 722]], 60], [[[180, 680], [230, 712], [300, 724]], 34]]) bough(g, pts, w0, 10, 7124 + w0, { barkK: 0.5, knots: 0, lw: 1.2, bark: mix('#8a7a64', hz, 0.3) });
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(hz, 0.2); g.fillRect(-M - 80, -MY - 80, 700, 900); g.restore();
  const door = ellipse(160, 690, 15, 19, 18); wash(g, door, { color: '#a06a3a', opacity: 0.95, seed: 7121, layers: 4 }); ink(g, door, { closed: true, width: 0.9, alpha: 0.5, seed: 7122 });
  MREF.farDoor = [160, 688];
  if (sea === 'winter') for (let k = 0; k < 5; k++) snowLump(g, r.range(240, 520), r.range(690, 712), r.range(40, 90), 10, 7130 + k, 0.1);
  // big soft flowers against the sky (insect scale: daisies the size of cartwheels)
  if (sea === 'summer') {
    for (const [x, y, s, hz2] of [[300, 400, 46, 0.45], [1560, 330, 52, 0.4], [760, 300, 36, 0.55], [1860, 420, 40, 0.5]]) {
      penLine(g, [[x + 10, 700], [x + 4, (y + 700) / 2], [x, y]], { color: mix('#6a9a48', hz, hz2), w: 7, alpha: 0.85 });
      g.save(); g.filter = `blur(${1.2 * RES}px)`; g.globalAlpha = 1 - hz2 * 0.5; daisy(g, x, y, s, 1, r.gauss(0, 0.1)); g.restore();
    }
    for (const [x, y] of [[1240, 420], [520, 470], [1700, 520]]) { penLine(g, [[x, 700], [x - 6, y]], { color: mix('#6a9a48', hz, 0.5), w: 5, alpha: 0.8 });
      g.save(); g.filter = `blur(${1.2 * RES}px)`; g.globalAlpha = 0.75; for (let q = 0; q < 5; q++) { const a = -Math.PI / 2 + (q - 2) * 0.55; g.fillStyle = rgba('#f4cc3c', 0.9); g.beginPath(); g.ellipse(x + Math.cos(a) * 18, y + Math.sin(a) * 12, 16, 11, a, 0, TAU); g.fill(); } g.restore(); }
  } else if (sea === 'autumn') {
    for (const [x, y] of [[300, 420], [1560, 360], [1860, 440]]) { penLine(g, [[x + 10, 700], [x, y]], { color: mix('#8a7a48', hz, 0.4), w: 6, alpha: 0.8 }); g.save(); g.filter = `blur(${1.2 * RES}px)`; g.fillStyle = rgba('#fbf6ee', 0.55); g.beginPath(); g.arc(x, y, 34, 0, TAU); g.fill(); g.restore(); }
  }
  // giant grass far off: pale, soft
  for (const b of ML.far) blade(g, b.x, b.y, b.h, b.w, b.sd, { sea, arch: b.arch, haze: 0.62, hazeCol: hz });
}
function meadowNear(g, sea) {
  const r = rng(7200), P = SEA[sea], winter = sea === 'winter';
  // middle-distance blades (kept clear of the stalk's sky)
  for (const b of ML.mid) blade(g, b.x, b.y, b.h, b.w, b.sd, { sea, arch: b.arch, haze: 0.25, hazeCol: winter ? '#e6ecf2' : '#e4ead8' });
  // the ground
  const top = []; for (let x = -M - 40; x <= W + M + 40; x += 40) top.push([x, 706 + 8 * Math.sin(x * 0.01)]);
  const gsh = top.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  groundIn(g, gsh, sea, 7201, [-M, 700, W + M, H + MY]);
  // the bank on the right (the leaf-sledge slope): moss, a few short blades on its back edge
  const bank = []; for (let x = 1150; x <= W + M + 60; x += 30) bank.push([x, bankTop(x)]);
  const bsh = smooth(bank.concat([[W + M + 60, 900], [1600, 860], [1300, 836], [1150, 812]]));
  if (winter) groundIn(g, bsh, sea, 7202, [1150, 560, W + M, 900], { count: 120 });
  else { brushW(g, bsh, P.moss.concat(P.ground.slice(0, 2)), { seed: 7202, count: 200, width: [10, 34], len: [20, 90], alpha: [0.2, 0.4], base: 0.7, under: true });
    g.save(); path(g, bsh); g.clip(); for (let k = 0; k < 900; k++) { const x = r.range(1150, W + M), y = r.range(bankTop(x), 900); g.fillStyle = rgba(r.pick(P.moss), 0.7); g.beginPath(); g.ellipse(x, y, r.range(3, 8), r.range(2, 5), 0, 0, TAU); g.fill(); } g.restore(); }
  ink(g, bank, { width: 1.2, alpha: 0.45, gaps: 1.2, seed: 7203 });
  for (let k = 0; k < 50; k++) { const x = r.range(1240, W + M); grassFlicks(g, x, bankTop(x) + 4, r.range(18, 40), { seed: 7210 + k, n: 6, colors: P.blade, inkA: 0.35 }); }
  if (winter) for (let k = 0; k < 6; k++) { const x = r.range(1300, 2000); snowLump(g, x, bankTop(x) + 6, r.range(40, 90), r.range(8, 14), 7230 + k, 0.2); }
  // big daisies / buttercups in the middle distance
  if (sea === 'summer') { for (const [x, y, s] of [[1420, 700, 8], [1700, 690, 9], [560, 704, 7], [210, 700, 8]]) LM.flowerAt(g, x, y, s, 0, 7240 + x); daisy(g, 1820, 560, 30, 1, 0.1, 140); daisy(g, 120, 560, 28, 1, -0.1, 150); }
  // the acorn boulder behind the path on the left; pebbles; mushrooms in autumn
  MREF.acorn = acorn(g, 600, 748, 1, 7250, sea);
  for (const [x, y, w, h, sd] of [[1180, 884, 96, 50, 1], [770, 760, 46, 26, 2], [1480, 800, 60, 34, 3], [380, 820, 40, 22, 4]]) { stone(g, x, y - h * 0.4, w, h, r.pick(LM.C.stone), 7260 + sd, { lw: 1.2, inkA: 0.6 }); if (winter) snowLump(g, x - w * 0.05, y - h * 0.85, w * 0.45, h * 0.3, 7270 + sd); }
  if (sea === 'autumn') { for (const [x, y, s, red] of [[700, 760, 3.2, true], [760, 768, 2.2, true], [1600, 700, 2.6, false]]) shroom(g, x, y, s, 7280 + x, red); }
  // the path
  antPath(g, MPATH, mpathW, sea, 7300);
  // the seed patch by the meet spot
  if (sea !== 'winter') for (let k = 0; k < 16; k++) seedAt(g, MEADOW.seeds.x + r.gauss(0, 48), MEADOW.seeds.y + r.gauss(0, 9), r.range(0.8, 1.15), r.range(-0.6, 0.6), k);
  // great fallen oak leaves (autumn), lying in the grass
  if (sea === 'autumn') for (const [x, y, s, a, c] of [[330, 830, 110, 0.2, '#c8582e'], [1560, 880, 130, -0.3, '#d89a36'], [880, 760, 70, 0.6, '#b8482a'], [1450, 740, 90, -0.1, '#a86a30'], [80, 880, 120, 0.4, '#e0a83c']]) bigOakLeaf(g, x, y, s, a, c, 7290 + x, { flat: 0.42 });
  // the clover umbrellas on the left (in front of the path's far end) and one by the bank
  for (const [x, y, h, R, sd, fl] of [[300, 880, 330, 78, 1, false], [470, 868, 250, 66, 2, false], [170, 872, 400, 70, 3, true], [610, 880, 190, 58, 4, false], [1690, 860, 230, 64, 5, false]]) cloverBig(g, x, y, h, R, 7310 + sd, sea, { flower: fl && sea !== 'winter' });
  // wild strawberries on the right, in front
  if (!winter) { strawberry(g, 1560, 900, 0.9, 7330, sea); strawberry(g, 1780, 910, 0.75, 7331, sea); }
  if (winter) for (let k = 0; k < 10; k++) snowLump(g, r.range(-M, W + M), r.range(860, 1000), r.range(50, 140), r.range(10, 20), 7340 + k, 0.15);
}
// the perch stalk (a sprite: it sways)
function meadowStalk(g, sea) {
  const [bx, by] = STALK.base, [tx, ty] = STALK.top, line = smooth([[bx, by + 30], [bx + 6, lerp(by, ty, 0.35)], [tx - 8, lerp(by, ty, 0.7)], [tx, ty]], false, 8);
  const wf = (u) => lerp(30, 19, u), { sh, L, R } = ribbonF(line, wf), col = sea === 'autumn' ? '#b89a50' : sea === 'winter' ? '#7e9878' : '#7aa848';
  // two long leaves peeling off the nodes
  blade(g, line[Math.floor(line.length * 0.34)][0], line[Math.floor(line.length * 0.34)][1], 300, 30, 7401, { sea, lean: -0.5, arch: -1.3 });
  blade(g, line[Math.floor(line.length * 0.66)][0], line[Math.floor(line.length * 0.66)][1], 240, 24, 7402, { sea, lean: 0.55, arch: 1.4 });
  wash(g, sh, { color: col, opacity: 0.99, seed: 7403, layers: 12, under: mix(col, '#f4ecd8', 0.4), edge: 0.3 });
  g.save(); path(g, sh); g.clip(); g.fillStyle = rgba(shade(col, 0.4), 0.35); path(g, line.concat(R.slice().reverse())); g.fill();
  g.strokeStyle = rgba(tint(col, 0.55), 0.55); g.lineWidth = 4; path(g, line.map(([x, y]) => [x + 6, y]), false); g.stroke(); g.restore();
  ink(g, R, { width: 1.4, alpha: 0.65, gaps: 0.6, seed: 7404 }); ink(g, L, { width: 1, alpha: 0.4, gaps: 1, seed: 7405 });
  for (const u of [0.34, 0.66]) { const p = line[Math.floor(line.length * u)]; wash(g, ellipse(p[0], p[1], 18, 7, 14), { color: shade(col, 0.25), opacity: 0.9, seed: 7406, layers: 4 }); ink(g, ellipse(p[0], p[1], 18, 7, 14).slice(0, 8), { width: 1.2, alpha: 0.6, seed: 7407 }); }
  // the top: a little cushion of seed husks to sit on, a soft plume drooping to the right
  for (let k = 0; k < 9; k++) leaf(g, tx + (k - 4) * 3, ty + 4, 16, -Math.PI / 2 + (k - 4) * 0.32, rgba(sea === 'winter' ? '#c8b894' : '#d8c27c', 0.95), rgba('#a8904c', 0.6));
  for (let k = 0; k < 7; k++) penLine(g, [[tx + 8, ty - 4], [tx + 30 + k * 5, ty - 18 + k * 4], [tx + 46 + k * 7, ty + 6 + k * 9]], { color: sea === 'winter' ? '#c4b89c' : '#d8c890', w: 2, alpha: 0.85 });
  if (sea === 'winter') { snowLump(g, tx + 4, ty + 4, 22, 10, 7410); snowAlong(g, line, wf, 7411, 0.6); }
}
function meadowFront(g, sea) {
  const r = rng(7500), P = SEA[sea];
  const fg = smooth([[-M - 40, 960], [300, 940], [700, 960], [1200, 950], [1700, 930], [W + M + 40, 940], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  if (sea === 'winter') groundIn(g, fg, sea, 7501, [-M, 930, W + M, H + MY], { count: 100 });
  else { brushW(g, fg, P.fg.concat(P.ground.slice(0, 2)), { seed: 7501, count: 160, width: [16, 50], len: [40, 160], alpha: [0.2, 0.4], base: 0.85, under: true });
    for (let k = 0; k < 70; k++) grassFlicks(g, r.range(-M, W + M), r.range(950, 1120), r.range(40, 90), { seed: 7510 + k, n: 7, colors: P.blade, inkA: 0.4 }); }
  ink(g, fg.slice(0, 40), { width: 1.2, alpha: 0.4, gaps: 1.2, seed: 7502 });
}
// the framing blades in front (sprites, swaying): [x, y, h, w, arch, lean]
const MFRONT = [[-40, 1130, 980, 62, 0.9, 0.18], [70, 1130, 760, 52, 1.3, 0.3], [-80, 1130, 560, 46, 0.4, 0.5], [1960, 1130, 1000, 64, -0.95, -0.16], [1860, 1130, 720, 50, -1.4, -0.26], [2010, 1130, 600, 48, -0.3, -0.5]];
function bladeBox(x, y, h) { return [x - h * 0.9, y - h * 1.05, x + h * 0.9, y + 10]; }
let MBASE = {}; const MLAY = {};
function meadowBase(sea) {
  if (MBASE[sea]) return MBASE[sea];
  const far = tm('meadow-far', () => hlayer((g) => meadowFar(g, sea))), near = tm('meadow-near', () => hlayer((g) => meadowNear(g, sea))), front = tm('meadow-front', () => hlayer((g) => meadowFront(g, sea)));
  const stalk = spriteOf([STALK.base[0] - 340, STALK.top[1] - 60, STALK.base[0] + 340, STALK.base[1] + 50], (g) => meadowStalk(g, sea));
  const blades = MFRONT.map(([x, y, h, w, arch, lean], i) => ({ x, y, S: spriteOf(bladeBox(x, y, h), (g) => blade(g, x, y, h, w, 7600 + i, { sea, arch, lean })) }));
  return (MBASE[sea] = { far: to8(far), near: to8(near), front: to8(front), stalk, blades });
}
function meadowLight(g, m) {
  const [sx] = m.sun, side = sx > 960 ? 1 : -1, snow = m.name === 'snow';
  // shadows under the clover umbrellas, the acorn, the stalk; the sunlit pools on the path and bank
  castShadow(g, [ellipse(330, 880, 160, 22, 20), ellipse(480, 868, 120, 18, 18), ellipse(600, 756, 90, 14, 18), ellipse(1700, 862, 100, 14, 16), ellipse(STALK.base[0] - side * 40, 760, 60, 10, 14)], m, 0.9, 10);
  g.save(); g.globalCompositeOperation = 'screen';
  pool(g, side > 0 ? 1500 : 500, 800, 800, 140, m.light, snow ? 0.18 : 0.26);
  pool(g, 900, 812, 520, 60, m.light, 0.2);
  if (m.name === 'late' || m.name === 'autumn') pool(g, sx, 640, 900, 260, m.glow, m.name === 'autumn' ? 0.12 : 0.2);
  g.restore();
}
export function meadowLayers(mood = 'morning') {
  const m = MD(['morning', 'noon', 'late', 'autumn', 'snow'].includes(mood) ? mood : 'morning');
  if (MLAY[m.name]) return MLAY[m.name];
  const sea = seasonOf(m), B = meadowBase(sea);
  const back = tm('meadow-sky', () => hlayer((g) => skyOf(g, m, { hz: 660, seed: 81 })));
  const far = cloneC(B.far), near = cloneC(B.near), front = cloneC(B.front);
  tm('meadow-glaze', () => { glazeMood(far, m, 82); glazeMood(near, m, 83); glazeMood(front, m, 84); });
  hazeBand(far, m, 300, 760, 1.2);
  tm('meadow-light', () => lightPass(near, (g) => meadowLight(g, m)));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  const L = finish({ back, near, front, skyMask, mood: m.name, sea });
  L.stalk = glazedSprite(B.stalk, m, 85); L.blades = B.blades.map((b, i) => ({ ...b, S: glazedSprite(b.S, m, 86 + i) }));
  return (MLAY[m.name] = L);
}
// The meadow for one frame (see the header for o).
export function drawMeadow(g, t, c, mood = 'morning', o = {}) {
  const L = meadowLayers(mood), m = MD(L.mood), amb = o.ambient !== false, sea = L.sea, wind = o.breeze ?? (sea === 'autumn' ? clamp(breeze(t) + 0.3) : null);
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb && sea === 'winter') snowfall(g, t, 50, { x0: -100, x1: 2020, y0: -60, y1: 760 }, 11, (o.snow ?? 1) * 0.7, [1.5, 3.5], 0.6);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb && m.name === 'morning' && o.dew !== false) { dewGlints(g, t, { x0: 150, x1: 700, y0: 560, y1: 610 }, 12, 5, 1); dewGlints(g, t, { x0: 1200, x1: 1900, y0: 800, y1: 900 }, 14, 6, 1); }
  // the stalk, swaying (its top is MEADOW.seatAt(t))
  const sa = MEADOW.seatAt(t, wind).a; drawSway(g, L.stalk, STALK.base[0], STALK.base[1], sa);
  if (o.behind) o.behind(g);
  if (amb && sea === 'winter') snowfall(g, t, 26, { x0: -100, x1: 2020, y0: -60, y1: 900 }, 13, (o.snow ?? 1) * 0.85, [3, 6], 0.8);
  if (o.actors) o.actors(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  L.blades.forEach((b, i) => drawSway(g, b.S, b.x, b.y, swayA(t, i * 1.7, 0.9, wind)));
  if (amb) {
    if (sea === 'summer') {
      butterflies(g, t, o.butterflies ?? 2, { x0: 200, x1: 1750, y0: 160, y1: 560 }, 4, 1, 2.6);
      bees(g, t, m.name === 'noon' ? [[1700, 520], [330, 640], [1420, 640]] : [[1700, 540], [330, 640]], 70, 11, 1, 2.4);
      sunMotes(g, t, m.name === 'late' ? 40 : 22, { x0: 100, x1: 1800, y0: 200, y1: 840 }, 5, 0.9);
      dandelionSeeds(g, t, 3, { x0: 0, x1: 1900, y0: 200, y1: 700 }, 12, 0.7);
    } else if (sea === 'autumn') {
      fallingLeaves(g, t, 7, { x0: 200, x1: 2200, y0: -100, y1: 980 }, 21, o.leaves ?? 1, 2.2, wind);
      sunMotes(g, t, 24, { x0: 100, x1: 1800, y0: 200, y1: 840 }, 5, 0.8);
    } else snowfall(g, t, 16, { x0: -100, x1: 2020, y0: -80, y1: 1120 }, 17, o.snow ?? 1, [7, 13], 1);
  }
  if (o.after) o.after(g);
}

// ================================================================ THE ROOTS: the ant's front door (s3, s5, s6, s8)
const RD = { x: 560, y: 650, rx: 118, ry: 142 };
const RSILL = 798;
const RPATH = smooth([[2050, 900], [1760, 872], [1460, 850], [1180, 832], [940, 818], [760, 810], [620, 806]], false, 6);
const rpathW = (y) => 40 + clamp((y - 800) / 100) * 140;
const CUP = { cx: 1500, cy: 500, R: 165, gy: 806 };
export const ROOTS = {
  s: S0, antS: ANT0,
  door: { x: RD.x, y: RD.y, rx: RD.rx, ry: RD.ry, hinge: RD.x - RD.rx, sill: RSILL },
  doorway: { x: RD.x + 6, y: RSILL + 2, s: ANT0 },
  knock: { x: 830, y: 812, s: S0 },
  cup: { x: CUP.cx - 6, y: CUP.cy + CUP.R * 0.36, s: S0 * 0.8, R: CUP.R },
  window: { x: 280, y: 540, r: 46 },
  lantern: { x: 742, y: 600 },
  moon: [1210, 210],
  trailAt: (u) => { const [x, y] = pathPt(RPATH, u); return { x, y, k: 1 }; },
  groundAt: (x) => LM.yOn(RPATH.slice().reverse(), x),
};
const TRUNK_R = [[1000, 836], [880, 790], [812, 700], [792, 560], [790, 380], [806, 180], [830, -80]];
const RREF = {};
function rootsFar(g, sea) {
  const r = rng(8100), P = SEA[sea], hz = sea === 'winter' ? '#e4eaf0' : '#e6ecd8';
  const fl = []; for (let x = 600; x <= W + M + 40; x += 40) fl.push([x, 680 + 10 * Math.sin(x * 0.007)]);
  brushW(g, fl.concat([[W + M + 40, 800], [600, 800]]), P.far, { seed: 8101, count: 80, width: [20, 50], len: [80, 260], alpha: [0.14, 0.28], base: 0.6 });
  g.save(); g.filter = `blur(${10 * RES}px)`; for (let k = 0; k < 18; k++) { g.fillStyle = rgba(r.pick(P.far), r.range(0.3, 0.6)); g.beginPath(); g.ellipse(r.range(800, W + M), r.range(600, 720), r.range(60, 200), r.range(30, 80), 0, 0, TAU); g.fill(); } g.restore();
  for (let i = 0; i < 26; i++) blade(g, r.range(840, W + M), r.range(660, 720), r.range(380, 820), r.range(16, 30), 8110 + i, { sea, arch: r.gauss(0, 0.6), haze: 0.6, hazeCol: hz });
}
// a root flaring out of the trunk: a bough whose upper end melts into the bark. It is painted (same seed) clipped to
// rings round fade = [x, y, r] at rising opacity: no scratch canvas (drawing one onto the layer makes the rest of the
// layer's painting very slow).
function flare(g, pts, w0, w1, seed, fade) {
  const o = { barkK: 0.9, knots: 1, lw: 2, bark: '#725c46' }, [fx, fy, fr] = fade, ring = (r0) => { g.beginPath(); g.rect(-4000, -4000, 8000, 8000); g.arc(fx, fy, r0, 0, TAU, true); };
  let b; g.save(); ring(fr); g.clip(); b = bough(g, pts, w0, w1, seed, o); g.restore();
  for (const [r0, r1, a] of [[fr * 0.78, fr, 0.8], [fr * 0.56, fr * 0.78, 0.55], [fr * 0.34, fr * 0.56, 0.3]]) {
    g.save(); g.beginPath(); g.arc(fx, fy, r1, 0, TAU); g.arc(fx, fy, r0, 0, TAU, true); g.clip(); g.globalAlpha = a; bough(g, pts, w0, w1, seed, o); g.restore(); }
  return b;
}
function rootsNear(g, sea) {
  const r = rng(8200), P = SEA[sea], winter = sea === 'winter';
  for (let i = 0; i < 16; i++) { const x = r.range(980, W + M); if (Math.abs(x - CUP.cx) < 160) continue; blade(g, x, r.range(740, 780), r.range(280, 620), r.range(26, 42), 8201 + i, { sea, arch: r.gauss(0, 0.55), haze: 0.2, hazeCol: winter ? '#e6ecf2' : '#e4ead8' }); }
  const top = []; for (let x = 700; x <= W + M + 40; x += 40) top.push([x, 770 + 6 * Math.sin(x * 0.013)]);
  groundIn(g, top.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20], [-M - 40, 820]]), sea, 8202, [-M, 760, W + M, H + MY]);
  // the trunk: a cliff of bark on the left
  const trunk = smooth([[-M - 60, 860], [-M - 60, -MY - 60], [850, -MY - 60], ...TRUNK_R.slice().reverse(), [600, 846], [200, 860]]);
  barkRound(g, trunk, [-M, -MY, 1000, 860], 8210, { ridges: 48, cyl: [-200, 810], eye: 780, rim: TRUNK_R.slice(1, 6).map(([x, y]) => [x + 12, y]) });
  // the light on the trunk's right flank
    ink(g, TRUNK_R.slice().reverse(), { width: 2.2, alpha: 0.8, gaps: 0.4, seed: 8211 });
  // a root running right along the ground behind the path (a low hill)
  const soil = (pts, a, b = 10) => { g.save(); g.filter = `blur(${b * RES}px)`; g.fillStyle = rgba('#2a1c12', a); path(g, pts); g.fill(); g.restore(); };
  // the foot of the trunk sinks into dark soil; the door sits in a nook between two big flaring roots
  soil(smooth([[-M - 60, 900], [-M - 60, 820], [300, 800], [760, 790], [900, 830], [700, 870], [200, 900]]), 0.42, 14);
  g.save(); g.globalCompositeOperation = 'multiply'; pool(g, RD.x, RSILL - 30, 260, 120, '#8a7058', 0.4); g.restore();
  soil(smooth([[20, 930], [200, 880], [330, 800], [400, 760], [430, 830], [300, 900], [100, 940]]), 0.55);
  const lroot = flare(g, [[396, 600], [372, 690], [320, 770], [220, 832], [80, 874], [-M - 70, 906]], 120, 54, 8205, [396, 610, 110]);
  soil(smooth([[820, 820], [860, 770], [960, 752], [1080, 770], [1160, 828], [1060, 846], [900, 846]]), 0.7, 8);
  const root = flare(g, [[720, 690], [760, 740], [830, 700], [930, 684], [1060, 712], [1160, 790], [1236, 852]], 120, 16, 8212, [716, 700, 100]);
  if (!winter) { mossPatch(g, 360, 716, 40, 18, 8203); mossPatch(g, 800, 724, 34, 16, 8204); }
  if (!winter) { for (const [rt, w0, w1, n, sd] of [[lroot, 108, 54, 7, 8206], [root, 116, 16, 6, 8207]]) for (let k = 0; k < n; k++) { const u = (k + 0.5) / n * 0.85, p = rt.line[Math.floor(u * (rt.line.length - 1))]; mossPatch(g, p[0], p[1] - lerp(w0, w1, u) * 0.34, lerp(w0, w1, u) * 0.36, 9, sd + k * 7); } }
  if (winter) snowAlong(g, lroot.line, (u) => lerp(108, 54, u), 8208, 1.6);
  if (winter) snowAlong(g, root.line, (u) => lerp(120, 10, u), 8214, 1.6);
  for (let k = 0; k < 14; k++) grassFlicks(g, 1230 + r.range(-30, 40), 826 + r.range(-6, 6), r.range(20, 36), { seed: 8213 + k, n: 6, colors: P.blade, inkA: 0.35 });
  // the doorway: a carved round hollow with a rim of bark; inside a warm glimpse of the hall (the door covers it)
  const hole = doorShape(1), ring = doorShape(1.2);
  wash(g, ring, { color: '#6a5444', opacity: 0.96, seed: 8220, layers: 10 });
  g.save(); g.filter = `blur(${6 * RES}px)`; g.strokeStyle = 'rgba(240,220,180,0.45)'; g.lineWidth = 16; path(g, ring.filter(([x, y]) => y < RD.y && x > RD.x - 40), false); g.stroke(); g.restore();
  ink(g, ring, { closed: true, width: 1.6, alpha: 0.7, gaps: 0.5, seed: 8221 });
  wash(g, hole, { color: '#c8843c', opacity: 1, seed: 8222, layers: 8, under: '#e8b060' });
  g.save(); path(g, hole); g.clip();
  const hg = g.createRadialGradient(RD.x + 30, RD.y + 30, 10, RD.x, RD.y, RD.rx * 1.3); hg.addColorStop(0, '#fff0c0'); hg.addColorStop(0.45, '#f2b864'); hg.addColorStop(1, '#a8682e'); g.fillStyle = hg; g.fillRect(RD.x - 200, RD.y - 200, 400, 400);
  wash(g, ellipse(RD.x + 30, RD.y + 10, RD.rx * 0.6, RD.ry * 0.7, 24), { color: '#8a5a30', opacity: 0.4, seed: 8223, layers: 6 });   // the inner arch of the hall
  pool(g, RD.x + 30, RD.y - 30, 40, 40, '#fff8d8', 0.8);
  g.fillStyle = 'rgba(120,80,40,0.5)'; g.fillRect(RD.x - RD.rx, RSILL - 30, RD.rx * 2, 40);
  g.restore();
  RREF.hole = hole;
  // the doorstep: a flat slab of bark; a little mat of woven grass
  const step = smooth([[RD.x - RD.rx - 40, RSILL + 2], [RD.x - RD.rx - 30, RSILL - 10], [RD.x + RD.rx + 40, RSILL - 10], [RD.x + RD.rx + 56, RSILL + 4], [RD.x + RD.rx + 40, RSILL + 26], [RD.x - RD.rx - 30, RSILL + 26]]);
  wash(g, step, { color: '#8a7058', opacity: 0.98, seed: 8230, layers: 10, under: true }); ink(g, step, { closed: true, width: 1.3, alpha: 0.6, gaps: 0.6, seed: 8231 });
  g.save(); path(g, step); g.clip(); pool(g, RD.x, RSILL - 6, 200, 10, '#e8d8b8', 0.5); g.restore();
  // the round window in the bark (glazing drawn live), with a sill
  const Wn = ROOTS.window; wash(g, ellipse(Wn.x, Wn.y, Wn.r * 1.32, Wn.r * 1.32, 24), { color: '#6a5444', opacity: 0.96, seed: 8240, layers: 8 });
  wash(g, ellipse(Wn.x, Wn.y, Wn.r, Wn.r, 24), { color: '#e8a850', opacity: 1, seed: 8241, layers: 6, under: true });
  ink(g, ellipse(Wn.x, Wn.y, Wn.r * 1.32, Wn.r * 1.32, 24), { closed: true, width: 1.5, alpha: 0.7, seed: 8242 });
  const sill = smooth([[Wn.x - 70, Wn.y + 56], [Wn.x + 70, Wn.y + 56], [Wn.x + 66, Wn.y + 72], [Wn.x - 66, Wn.y + 72]]); wash(g, sill, { color: '#9a7c5c', opacity: 0.98, seed: 8243, layers: 6, under: true }); ink(g, sill, { closed: true, width: 1, alpha: 0.6, seed: 8244 });
  if (!winter) for (let k = 0; k < 3; k++) LM.flowerAt(g, Wn.x - 40 + k * 40, Wn.y + 58, 2.2, k === 1 ? 1 : 0, 8245 + k);
  // the seed-lantern's peg and frame (its glow is live)
  const Ln = ROOTS.lantern; penLine(g, [[Ln.x - 30, Ln.y - 74], [Ln.x, Ln.y - 70]], { color: '#5a4430', w: 7, alpha: 0.95 }); penLine(g, [[Ln.x, Ln.y - 70], [Ln.x, Ln.y - 34]], { color: '#4a3a2a', w: 1.6, alpha: 0.9 });
  wash(g, ellipse(Ln.x, Ln.y, 22, 30, 18), { color: '#f0c070', opacity: 0.9, seed: 8250, layers: 6, under: true }); ink(g, ellipse(Ln.x, Ln.y, 22, 30, 18), { closed: true, width: 1.2, alpha: 0.7, seed: 8251 });
  wash(g, smooth([[Ln.x - 18, Ln.y - 26], [Ln.x, Ln.y - 40], [Ln.x + 18, Ln.y - 26], [Ln.x, Ln.y - 20]]), { color: '#7a5a3a', opacity: 0.95, seed: 8252, layers: 4 });
  // the woodpile of twigs against the trunk, left of the door
  for (let k = 0; k < 9; k++) { const row = Math.floor(k / 3), col = k % 3, cx = -36 + col * 48 + row * 22, cy = 822 - row * 40; const lg = ellipse(cx, cy, 22, 20, 16);
    wash(g, lg, { color: '#9a7a54', opacity: 0.98, seed: 8260 + k, layers: 6, under: true }); for (let q = 1; q < 3; q++) ink(g, ellipse(cx, cy, 22 * q / 3, 20 * q / 3, 12), { closed: true, width: 0.8, alpha: 0.4, seed: 8270 + k + q }); ink(g, lg, { closed: true, width: 1.2, alpha: 0.65, seed: 8280 + k }); }
  if (winter) snowLump(g, 34, 746, 80, 16, 8290);
  // the path to the door
  antPath(g, RPATH, rpathW, sea, 8300);
  // summer: the buttercup's stalk and back petals (its front petals are a sprite), clover, flowers; winter: snow
  if (!winter) {
    buttercup(g, CUP.cx, CUP.cy, CUP.R, 8310, 'back', CUP.gy);
    for (const [x, y, h, R, sd, fl] of [[1800, 820, 270, 72, 1, false], [1240, 800, 200, 58, 2, true], [1920, 860, 360, 80, 3, false]]) cloverBig(g, x, y, h, R, 8320 + sd, sea, { flower: fl });
    for (const [x, y, s] of [[1110, 780, 6], [1360, 790, 7]]) LM.flowerAt(g, x, y, s, 0, 8330 + x);
  } else {
    for (const [x, y, h, R, sd] of [[1800, 820, 270, 72, 1], [1920, 860, 360, 80, 3]]) cloverBig(g, x, y, h, R, 8320 + sd, sea);
    // snow banked on the roots and the step, on the window sill, ledges of bark
    snowLump(g, Wn.x, Wn.y + 58, 74, 14, 8342); snowLump(g, RD.x - RD.rx - 20, RSILL - 6, 50, 12, 8343); snowLump(g, RD.x + RD.rx + 36, RSILL - 6, 44, 11, 8344);
    snowLump(g, Ln.x - 20, Ln.y - 74, 22, 8, 8345);
    for (let k = 0; k < 8; k++) snowLump(g, r.range(800, W + M), r.range(800, 880), r.range(60, 160), r.range(12, 22), 8360 + k, 0.15);
    snowLump(g, 80, 860, 260, 30, 8370); snowLump(g, 700, 830, 160, 18, 8371);
  }
}
function doorShape(k = 1) { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, x = RD.x + Math.cos(a) * RD.rx * k, y = RD.y + Math.sin(a) * RD.ry * k; pts.push([x, Math.min(y, RSILL + (k - 1) * 20)]); } return pts; }
// the door itself (a sprite): vertical planks with grain, a round rim, a hazelnut knob, a little round peep window
function paintDoor(g, sea) {
  const sh = doorShape(1.0), r = rng(8400);
  wash(g, sh, { color: '#a8784a', opacity: 1, seed: 8401, layers: 10, under: '#c89868' });
  g.save(); path(g, sh); g.clip();
  for (let k = -3; k <= 3; k++) { const x = RD.x + k * RD.rx * 0.3; g.fillStyle = rgba(k % 2 ? '#b8885a' : '#9a6c42', 0.5); g.fillRect(x - RD.rx * 0.15, RD.y - RD.ry, RD.rx * 0.3, RD.ry * 2);
    ink(g, [[x - RD.rx * 0.15, RD.y - RD.ry * 1.1], [x - RD.rx * 0.15, RSILL]], { width: 1.3, alpha: 0.6, seed: 8410 + k, gaps: 0.3 });
    for (let q = 0; q < 6; q++) { const gx = x + r.range(-RD.rx * 0.1, RD.rx * 0.1), gy = r.range(RD.y - RD.ry, RSILL); penLine(g, [[gx, gy], [gx + r.gauss(0, 2), gy + r.range(30, 70)]], { color: '#6a4a2e', w: 1, alpha: 0.4 }); } }
  // two cross battens and a soft round shadow inside the rim
  for (const y of [RD.y - RD.ry * 0.35, RD.y + RD.ry * 0.5]) { const b = smooth([[RD.x - RD.rx, y - 9], [RD.x + RD.rx, y - 9], [RD.x + RD.rx, y + 9], [RD.x - RD.rx, y + 9]]); wash(g, b, { color: '#8a5e38', opacity: 0.9, seed: 8420 + y, layers: 4 }); ink(g, b, { closed: true, width: 1, alpha: 0.5, seed: 8421 }); for (const x of [RD.x - RD.rx * 0.6, RD.x, RD.x + RD.rx * 0.6]) { g.fillStyle = '#4a3424'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } }
  pool(g, RD.x - RD.rx * 0.3, RD.y - RD.ry * 0.5, RD.rx * 0.8, RD.ry * 0.5, '#f8e0b8', 0.25);
  g.restore();
  g.save(); path(g, sh); g.clip(); g.strokeStyle = 'rgba(60,40,24,0.35)'; g.lineWidth = 18; g.filter = `blur(${5 * RES}px)`; path(g, sh); g.stroke(); g.restore();
  // the peep window (round, glazed: its glow is live) and the knob
  const pw = [RD.x, RD.y - RD.ry * 0.62], pr = 22; wash(g, ellipse(pw[0], pw[1], pr + 6, pr + 6, 20), { color: '#6a4a30', opacity: 1, seed: 8430, layers: 4 });
  wash(g, ellipse(pw[0], pw[1], pr, pr, 20), { color: '#f0b860', opacity: 1, seed: 8431, layers: 4, under: true }); penLine(g, [[pw[0] - pr, pw[1]], [pw[0] + pr, pw[1]]], { color: '#5a3c24', w: 2.4, alpha: 0.9 }); penLine(g, [[pw[0], pw[1] - pr], [pw[0], pw[1] + pr]], { color: '#5a3c24', w: 2.4, alpha: 0.9 });
  ink(g, ellipse(pw[0], pw[1], pr + 6, pr + 6, 20), { closed: true, width: 1.2, alpha: 0.7, seed: 8432 });
  const kn = [RD.x + RD.rx * 0.62, RD.y + RD.ry * 0.12]; wash(g, ellipse(kn[0], kn[1], 13, 13, 16), { color: '#7a4e2a', opacity: 1, seed: 8433, layers: 4, under: true }); pool(g, kn[0] - 4, kn[1] - 4, 5, 5, '#ffe8c0', 0.8); ink(g, ellipse(kn[0], kn[1], 13, 13, 16), { closed: true, width: 1.2, alpha: 0.8, seed: 8434 });
  ink(g, sh, { closed: true, width: 1.8, alpha: 0.85, gaps: 0.3, seed: 8435 });
  if (sea === 'winter') snowLump(g, RD.x + 10, RD.y - RD.ry * 0.92, 50, 8, 8436, 0.2);
}
function rootsFront(g, sea) {
  const r = rng(8500), P = SEA[sea], winter = sea === 'winter';
  // a great root sweeping out of the trunk down past the bottom left corner (frames the door)
  const fg = smooth([[-M - 40, 980], [400, 960], [900, 975], [1400, 960], [W + M + 40, 950], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  if (winter) groundIn(g, fg, sea, 8503, [-M, 950, W + M, H + MY], { count: 100 });
  else { brushW(g, fg, P.fg.concat(P.ground.slice(0, 2)), { seed: 8503, count: 140, width: [16, 50], len: [40, 160], alpha: [0.2, 0.4], base: 0.85, under: true });
    for (let k = 0; k < 60; k++) grassFlicks(g, r.range(200, W + M), r.range(960, 1120), r.range(40, 90), { seed: 8510 + k, n: 7, colors: P.blade, inkA: 0.4 }); }
}
// the drooping oak twig from the top right, with great leaves (summer green; winter two dry brown ones, snowy)
function rootsTwig(g, sea) {
  const winter = sea === 'winter', pts = [[2080, -80], [1880, -10], [1680, 40], [1480, 70], [1360, 100]];
  bough(g, pts, 26, 9, 8601, { barkK: 1, knots: 1, lw: 1.6 });
  const lv = winter ? [[1520, 120, 70, 1.9, '#a8743c'], [1720, 90, 80, 1.3, '#9a6a38']] : [[1380, 170, 90, 1.7, '#6a9a44'], [1560, 150, 100, 1.2, '#5e8e3e'], [1760, 110, 110, 1.6, '#76a24c'], [1940, 60, 100, 0.9, '#5a8a3c'], [1460, 30, 80, -0.6, '#6e9e46']];
  for (const [x, y, s, a, c] of lv) { penLine(g, [[x - Math.cos(a) * s, y - Math.sin(a) * s - 0], [x - Math.cos(a) * s * 1.2, y - Math.sin(a) * s * 1.2 - 20]], { color: '#5a4a34', w: 3, alpha: 0.8 }); bigOakLeaf(g, x, y, s, a, c, 8610 + x); if (winter) snowLump(g, x + 4, y - s * 0.28, s * 0.5, 10, 8620 + x); }
  if (winter) for (const [x, y] of [[1880, -6], [1620, 50]]) snowLump(g, x, y - 2, 46, 8, 8630 + x, 0.2);
}
let RBASE = {}; const RLAY = {};
function rootsBase(sea) {
  if (RBASE[sea]) return RBASE[sea];
  const far = tm('roots-far', () => hlayer((g) => rootsFar(g, sea))), near = tm('roots-near', () => hlayer((g) => rootsNear(g, sea))), front = tm('roots-front', () => hlayer((g) => rootsFront(g, sea)));
  const twig = spriteOf([1150, -MY - 60, W + M + 60, 320], (g) => rootsTwig(g, sea));
  const door = spriteOf([RD.x - RD.rx - 10, RD.y - RD.ry - 10, RD.x + RD.rx + 10, RSILL + 6], (g) => paintDoor(g, sea));
  const cup = sea === 'winter' ? null : spriteOf([CUP.cx - CUP.R * 1.3, CUP.cy - CUP.R * 0.4, CUP.cx + CUP.R * 1.3, CUP.cy + CUP.R * 1.0], (g) => buttercup(g, CUP.cx, CUP.cy, CUP.R, 8310, 'front'));
  const blades = [[1990, 1130, 900, 60, -1.0, -0.18], [1890, 1130, 640, 48, -1.4, -0.3], [-60, 1130, 700, 56, 1.2, 0.3], [40, 1130, 480, 44, 0.6, 0.45]].map(([x, y, h, w, arch, lean], i) => ({ x, y, S: spriteOf(bladeBox(x, y, h), (g) => blade(g, x, y, h, w, 8700 + i, { sea, arch, lean })) }));
  return (RBASE[sea] = { far: to8(far), near: to8(near), front: to8(front), twig, door, cup, blades });
}
function rootsLight(g, m) {
  const night = isNight(m);
  castShadow(g, [ellipse(1000, 820, 200, 20, 20), ellipse(CUP.cx + 30, CUP.gy + 6, 120, 14, 16), ellipse(1820, 826, 100, 12, 14)], m, night ? 0.4 : 0.9, 10);
  g.save(); g.globalCompositeOperation = 'screen';
  if (night) { pool(g, 1300, 820, 900, 150, '#9aaad8', 0.28); pool(g, ROOTS.window.x, ROOTS.window.y + 200, 260, 160, '#ffb860', 0.2); pool(g, ROOTS.lantern.x, ROOTS.lantern.y + 160, 220, 200, '#ffb860', 0.22); }
  else { pool(g, 1400, 800, 900, 150, m.light, 0.24); pool(g, 820, 500, 200, 600, m.light, 0.16); }
  g.restore();
}
export function rootsLayers(mood = 'late') {
  const m = MD(['late', 'snow', 'night', 'morning', 'noon'].includes(mood) ? mood : 'late');
  if (RLAY[m.name]) return RLAY[m.name];
  const sea = seasonOf(m), B = rootsBase(sea);
  const back = tm('roots-sky', () => hlayer((g) => skyOf(g, m, { hz: 700, seed: 91, moon: ROOTS.moon })));
  const far = cloneC(B.far), near = cloneC(B.near), front = cloneC(B.front);
  tm('roots-glaze', () => { glazeMood(far, m, 92); glazeMood(near, m, 93); glazeMood(front, m, 94); });
  hazeBand(far, m, 400, 800, 1.1);
  lightPass(near, (g) => rootsLight(g, m));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  if (isNight(m)) { const gq = pageG(front); gq.save(); gq.globalCompositeOperation = 'source-atop'; gq.fillStyle = 'rgba(30,36,80,0.25)'; gq.fillRect(-M, -MY, LW, LH); gq.restore(); }
  const L = finish({ back, near, front, skyMask, mood: m.name, sea });
  L.twig = glazedSprite(B.twig, m, 95); L.door = glazedSprite(B.door, m, 96); L.cup = B.cup && glazedSprite(B.cup, m, 97); L.blades = B.blades.map((b, i) => ({ ...b, S: glazedSprite(b.S, m, 98 + i) }));
  return (RLAY[m.name] = L);
}
// a warm round glazing (window / peep hole) that breathes
function glassGlow(g, t, x, y, r, k = 1, night = false) {
  const f = flicker(t, 3);
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
  const gr = g.createRadialGradient(x - r * 0.2, y - r * 0.2, 1, x, y, r); gr.addColorStop(0, '#fff2c0'); gr.addColorStop(0.6, '#ffc868'); gr.addColorStop(1, '#e08a38');
  g.globalAlpha = k * (0.85 + 0.15 * f); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; pool(g, x, y, r * (night ? 4 : 2.4), r * (night ? 3.4 : 2), '#ffa848', (night ? 0.22 : 0.1) * k * f); g.restore();
}
// The door set for one frame (see the header for o).
export function drawRoots(g, t, c, mood = 'late', o = {}) {
  const L = rootsLayers(mood), m = MD(L.mood), night = isNight(m), amb = o.ambient !== false, sea = L.sea, wind = o.breeze ?? null, open = clamp(o.door ?? 0);
  drawH(g, c, L.back);
  const moonAt = goodnightSky(g, t, c, L, m, { moonDrift: 0.15, ...o }, ROOTS.moon, 46);
  cam(g, c, 1);
  if (amb && sea === 'winter') snowfall(g, t, 46, { x0: 700, x1: 2020, y0: -60, y1: 780 }, 31, 0.7, [1.5, 3.5], 0.5);
  g.drawImage(L.near, -M, -MY, LW, LH);
  drawSway(g, L.twig, 2080, -80, swayA(t, 0.4, 0.4, wind));
  // the window and the lantern glow; the door, swinging in on its left hinge
  const Wn = ROOTS.window; glassGlow(g, t, Wn.x, Wn.y, Wn.r, night ? 1 : sea === 'winter' ? 0.8 : 0.45, night);
  g.save(); g.strokeStyle = 'rgba(70,46,28,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(Wn.x - Wn.r, Wn.y); g.lineTo(Wn.x + Wn.r, Wn.y); g.moveTo(Wn.x, Wn.y - Wn.r); g.lineTo(Wn.x, Wn.y + Wn.r); g.stroke(); g.restore();
  { const Ln = ROOTS.lantern, k = night || sea === 'winter' ? 1 : 0.5; flame(g, t, Ln.x, Ln.y + 12, 26, k, 2); g.save(); g.globalCompositeOperation = 'lighter'; pool(g, Ln.x, Ln.y, night ? 200 : 110, night ? 180 : 100, '#ffb050', 0.18 * k * flicker(t, 2)); g.restore(); }
  if (open > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const f = flicker(t, 5); path(g, RREF.hole); g.clip(); pool(g, RD.x + 20, RD.y + 20, RD.rx * 1.2, RD.ry, '#ffc070', 0.35 * open * f); g.restore(); }
  { const th = open * 1.35, sx = Math.cos(th), hx = RD.x - RD.rx; g.save(); g.translate(hx, 0); g.scale(Math.max(0.06, sx), 1); g.translate(-hx, 0); g.drawImage(L.door.c, L.door.x0, L.door.y0, L.door.w, L.door.h); g.restore();
    if (open > 0.02) { const ex = hx + RD.rx * 2 * sx, w = 14 * Math.sin(th); g.fillStyle = '#6a4a30'; g.fillRect(ex - 1, RD.y - RD.ry * 0.9, w, RSILL - (RD.y - RD.ry * 0.9)); }
    if (open < 0.4) glassGlow(g, t, hx + (RD.rx) * sx, RD.y - RD.ry * 0.62, 18 * Math.max(0.2, sx), (1 - open * 2.5) * (night ? 1 : 0.6), false); }
  if (open > 0) { g.save(); g.globalCompositeOperation = 'screen'; const f = flicker(t, 5);
    pool(g, RD.x + 80, RSILL + 30, 360 * (0.6 + 0.4 * open), 70, '#ffc070', 0.55 * open * f); pool(g, RD.x + 260, RSILL + 70, 560 * open, 90, '#ffb860', 0.3 * open * f);
    g.globalCompositeOperation = 'lighter'; g.filter = `blur(${10}px)`; g.fillStyle = `rgba(255,190,110,${0.14 * open})`; g.beginPath(); g.moveTo(RD.x - RD.rx * 0.6, RSILL); g.lineTo(RD.x + RD.rx, RSILL - RD.ry * 1.6); g.lineTo(RD.x + 900 * open + 200, RSILL + 120); g.lineTo(RD.x + 100, RSILL + 140); g.closePath(); g.fill(); g.restore(); }
  if (o.behind) o.behind(g);
  if (amb && sea === 'winter') snowfall(g, t, 22, { x0: -100, x1: 2020, y0: -60, y1: 900 }, 33, 0.85, [3, 6], 0.8);
  if (o.actors) o.actors(g);
  if (L.cup && o.cupFront !== false) g.drawImage(L.cup.c, L.cup.x0, L.cup.y0, L.cup.w, L.cup.h);
  if (o.puff) warmPuff(g, t, RD.x + 40, RD.y + 20, o.puff);
  g.drawImage(L.front, -M, -MY, LW, LH);
  L.blades.forEach((b, i) => drawSway(g, b.S, b.x, b.y, swayA(t, i * 1.9 + 1, 0.9, wind)));
  if (amb) {
    if (sea === 'summer') { butterflies(g, t, 2, { x0: 900, x1: 1850, y0: 160, y1: 600 }, 6, 1, 2.6); bees(g, t, [[1180, 600], [1820, 560]], 70, 13, 1, 2.4); sunMotes(g, t, m.name === 'late' ? 44 : 24, { x0: 700, x1: 1900, y0: 160, y1: 840 }, 7, 0.9); mist(g, t, 0.12, 700); }
    else snowfall(g, t, night ? 14 : 16, { x0: -100, x1: 2020, y0: -80, y1: 1120 }, 37, night ? 0.85 : 1, [7, 13], night ? 0.8 : 1);
    if (night) glowWindowMotes(g, t);
  }
  if (o.after) o.after(g);
  void moonAt;
}
// a few warm motes drifting in the light by the window and lantern (night)
function glowWindowMotes(g, t) { sunMotes(g, t, 10, { x0: 200, x1: 820, y0: 460, y1: 800 }, 9, 0.6); }

// ================================================================ THE HOME: inside, under the oak (s7, s8)
const HF = 772;  // the back wall's foot
export const HOME = {
  s: S0, antS: ANT0,
  hearth: { x: 270, y: 778 },
  blanket: { x: 640, y: 846, s: S0 },
  ant: { x: 470, y: 852, s: ANT0 },
  table: { x: 1150, y: 818, top: 712 },
  cupboard: { x: 840, y: 520, w: 340, h: 450 },
  doorways: [{ x: 1440, y: 640, rx: 100, ry: 132 }, { x: 1780, y: 648, rx: 92, ry: 124 }],
  dance: { x: 980, y: 862 },
  window: { x: 1150, y: 300, r: 58 },
  lamp: { x: 1290, y: 214 },
  sleepers: [{ who: 'hopper', x: 760, y: 862, s: S0 }, { who: 'ant', x: 520, y: 866, s: ANT0 }, { who: 'sib', x: 990, y: 874, s: ANT0 }, { who: 'sib', x: 1110, y: 868, s: ANT0 }, { who: 'sib', x: 390, y: 878, s: ANT0 }],
};
HOME.doorways.forEach((d) => { d.peep = { x: d.x - d.rx * 0.5, y: d.y + d.ry * 0.94, s: ANT0 }; });
const HREF = {};
function homeRoom(g) {
  const r = rng(9100);
  // the earth walls and the vaulted ceiling
  const room = rect(-M - 40, -MY - 40, W + M + 40, H + MY + 40);
  brushW(g, room, ['#c48c4c', '#a8723c', '#d8a05a', '#8e5c32', '#ba8044'], { seed: 9101, count: 360, width: [20, 60], len: [60, 260], alpha: [0.18, 0.36], base: 0.95, under: true, angle: () => r.gauss(0, 0.6) });
  hatch(g, room, { color: '#5a3a22', count: 2200, len: 12, width: 0.9, alpha: 0.22, seed: 9102, dir: () => 0.3, curve: 0.6 });
  // strata of the earth: soft wavy bands and the odd crack
  for (let k = 0; k < 30; k++) { const y0 = r.range(-MY, HF - 20), pts = []; for (let x = -M - 40; x <= W + M + 40; x += 60) pts.push([x, y0 + 14 * Math.sin(x * 0.004 + k) + noise1(x * 0.003 + k, 9105) * 30]);
    g.filter = `blur(${6 * RES}px)`; g.strokeStyle = rgba(k % 3 ? '#7a4a24' : '#e8b870', k % 3 ? 0.16 : 0.12); g.lineWidth = r.range(8, 26); path(g, pts, false); g.stroke(); g.filter = 'none';
    if (k % 3 === 0) ink(g, pts.slice(Math.floor(r.range(0, 10)), Math.floor(r.range(14, 30))), { width: 0.9, alpha: 0.3, gaps: 1.2, seed: 9106 + k, color: '#5a3418' }); }
  for (let k = 0; k < 140; k++) { const x = r.range(-M, W + M), y = r.range(-MY, HF); stone(g, x, y, r.range(6, 16), r.range(4, 10), r.pick(['#e0b070', '#a8743c', '#c8945a', '#d8a868']), 9110 + k, { lw: 0.7, inkA: 0.35 }); }
  // the vault: darker toward the top corners
  g.save(); const vg = g.createRadialGradient(700, 700, 240, 800, 660, 1300); vg.addColorStop(0, 'rgba(46,20,8,0)'); vg.addColorStop(0.5, 'rgba(46,20,8,0.22)'); vg.addColorStop(1, 'rgba(40,16,6,0.8)'); g.fillStyle = vg; g.fillRect(-M - 40, -MY - 40, LW + 80, LH + 80); g.restore();
  // the floor: packed earth, warm
  const fl = smooth([[-M - 40, HF + 10], [600, HF - 4], [1300, HF - 2], [W + M + 40, HF + 8], [W + M + 40, H + MY + 40], [-M - 40, H + MY + 40]]);
  brushW(g, fl, ['#a8743e', '#96663a', '#b8844a', '#845a32'], { seed: 9103, count: 160, width: [20, 60], len: [80, 300], alpha: [0.16, 0.3], base: 0.95, under: true, angle: () => 0.01 });
  ink(g, fl.slice(0, 30), { width: 1.3, alpha: 0.45, gaps: 1, seed: 9104 });
  g.save(); path(g, fl); g.clip(); for (let k = 0; k < 300; k++) { const x = r.range(-M, W + M), y = r.range(HF, H + MY); g.fillStyle = rgba(r.pick(['#d8b88a', '#a88660', '#c8a070']), 0.7); g.beginPath(); g.ellipse(x, y, r.range(1.5, 5), r.range(1, 3), 0, 0, TAU); g.fill(); } g.restore();
  // roots for rafters across the ceiling, rootlets hanging
  const beams = [[[-M - 60, 260], [300, 150], [700, 90], [1100, 80], [1500, 110], [W + M + 60, 200]], [[-M - 60, 40], [400, -10], [900, -30], [1400, -20], [W + M + 60, 20]], [[200, -80], [380, 40], [500, 120], [580, 160]],
    [[W + M + 60, 760], [1966, 500], [1880, 280], [1700, 120], [1440, 20], [1200, -80]], [[-M - 60, 820], [-50, 560], [60, 330], [240, 150], [500, 30], [760, -80]]];
  beams.forEach((B, i) => { const bb = bough(g, B, i === 2 ? 60 : i > 2 ? 110 : 86, i === 2 ? 8 : i > 2 ? 64 : 70, 9120 + i, { barkK: 0.9, knots: 1, lw: 1.8, bark: '#6e4c30' });
    if (i > 2) return;
    for (let k = 0; k < (i === 2 ? 3 : 7); k++) { const p = bb.line[Math.floor(r.range(0.1, 0.9) * bb.line.length)], l = r.range(30, 90); penLine(g, [[p[0], p[1] + 10], [p[0] + r.gauss(0, 6), p[1] + l * 0.6], [p[0] + r.gauss(0, 10), p[1] + l]], { color: '#6a4c34', w: r.range(1.5, 3), alpha: 0.75, weight: (u) => 1 - u * 0.85 }); } });
  // the hearth: a pebble fireplace with a hood rising to the ceiling, warm-dark inside, a twig fire, a little pot
  const hx = HOME.hearth.x;
  const hood = smooth([[hx - 190, HF + 6], [hx - 186, 520], [hx - 120, 420], [hx - 80, 160], [hx - 70, -MY - 40], [hx + 90, -MY - 40], [hx + 100, 160], [hx + 140, 420], [hx + 196, 520], [hx + 200, HF + 6]]);
  wash(g, hood, { color: '#94704e', opacity: 0.98, seed: 9130, layers: 10, under: true });
  g.save(); path(g, hood); g.clip(); for (let k = 0; k < 110; k++) { const y = r.range(-MY, HF), x = hx + r.range(-200, 200); stone(g, x, y, r.range(30, 54), r.range(20, 34), r.pick(['#a8845e', '#987456', '#b8926a', '#8a6648', '#ae8a66']), 9131 + k, { lw: 1, inkA: 0.5 }); }
  const hg = g.createLinearGradient(0, -MY, 0, HF); hg.addColorStop(0, 'rgba(40,20,10,0.45)'); hg.addColorStop(0.6, 'rgba(40,20,10,0)'); g.fillStyle = hg; g.fillRect(hx - 220, -MY - 40, 440, HF + MY + 60); g.restore();
  ink(g, hood, { closed: true, width: 1.5, alpha: 0.6, gaps: 0.6, seed: 9132 });
  const mouth = smooth([[hx - 130, HF + 4], [hx - 128, 600], [hx - 70, 520], [hx + 70, 520], [hx + 130, 600], [hx + 132, HF + 4]]);
  wash(g, mouth, { color: '#4a2c1a', opacity: 1, seed: 9133, layers: 8 });
  g.save(); path(g, mouth); g.clip(); const mg = g.createRadialGradient(hx, HF, 10, hx, HF - 40, 200); mg.addColorStop(0, 'rgba(255,200,110,1)'); mg.addColorStop(0.5, 'rgba(210,110,46,0.7)'); mg.addColorStop(1, 'rgba(60,30,16,0)'); g.fillStyle = mg; g.fillRect(hx - 140, 500, 280, 300); g.restore();
  ink(g, mouth.slice(1, -1), { width: 1.6, alpha: 0.7, seed: 9134 });
  const mantel = smooth([[hx - 220, 500], [hx + 226, 500], [hx + 220, 524], [hx - 214, 524]]); wash(g, mantel, { color: '#8a6a4c', opacity: 1, seed: 9135, layers: 6, under: true }); ink(g, mantel, { closed: true, width: 1.3, alpha: 0.6, seed: 9136 });
  // on the mantel: an acorn-cap cup, a sprig of dried lavender... a little row of hazelnuts
  for (let k = 0; k < 4; k++) { const x = hx - 160 + k * 46, y = 484; wash(g, ellipse(x, y, 16, 16, 14), { color: '#9a6a3a', opacity: 1, seed: 9137 + k, layers: 4, under: true }); pool(g, x - 5, y - 5, 6, 5, '#ffe8c8', 0.6); ink(g, ellipse(x, y, 16, 16, 14), { closed: true, width: 1, alpha: 0.6, seed: 9140 + k }); }
  // logs (twigs) in the grate
  for (const [x0, x1, y] of [[hx - 90, hx + 80, HF - 6], [hx - 70, hx + 96, HF - 22]]) { bough(g, [[x0, y], [x1, y - 8]], 22, 18, 9141 + x0, { barkK: 0.5, knots: 0, lw: 1.2, bark: '#6a4a30' }); }
  // the famous cupboard: a carved alcove, shelves full; two little round-topped doors stand open
  const C = HOME.cupboard, cx0 = C.x - C.w / 2, cx1 = C.x + C.w / 2, cy0 = C.y - C.h / 2, cy1 = C.y + C.h / 2;
  const alc = smooth([[cx0, cy1], [cx0, cy0 + 90], [cx0 + 40, cy0 + 20], [C.x, cy0], [cx1 - 40, cy0 + 20], [cx1, cy0 + 90], [cx1, cy1]]);
  wash(g, alc, { color: '#7a5434', opacity: 1, seed: 9150, layers: 10, under: true });
  g.save(); path(g, alc); g.clip(); pool(g, C.x, C.y, C.w * 0.7, C.h * 0.6, '#c89058', 0.45); g.restore();
  shadeEdge(g, alc, { color: '#2a1a10', alpha: 0.4, width: 30, dx: 10, dy: 10 });
  const shelves = [cy0 + 150, cy0 + 280, cy1 - 20];
  for (const sy of shelves) { const sh = smooth([[cx0 - 6, sy], [cx1 + 6, sy], [cx1 + 6, sy + 16], [cx0 - 6, sy + 16]]); wash(g, sh, { color: '#a8804e', opacity: 1, seed: 9151 + sy, layers: 6, under: true }); ink(g, sh, { closed: true, width: 1.1, alpha: 0.6, seed: 9152 + sy }); }
  const items = (sy, row) => { const rr = rng(9160 + row);
    if (row === 0) { // golden seeds heaped, a honey pot (an acorn cup), blackberries
      for (let k = 0; k < 40; k++) seedAt(g, cx0 + 40 + rr.range(0, 140), sy - 8 - Math.abs(rr.gauss(0, 1)) * 18 * (1 - Math.abs(k / 40 - 0.5)), 1.2, rr.range(-0.8, 0.8), k);
      const px = cx1 - 80; wash(g, smooth([[px - 40, sy - 70], [px + 40, sy - 70], [px + 34, sy - 4], [px - 34, sy - 4]]), { color: '#a87a48', opacity: 1, seed: 9170, layers: 6, under: true }); pool(g, px, sy - 74, 38, 8, '#f0b030', 0.9);
      ink(g, smooth([[px - 40, sy - 70], [px + 40, sy - 70], [px + 34, sy - 4], [px - 34, sy - 4]]), { closed: true, width: 1.1, alpha: 0.6, seed: 9171 }); g.fillStyle = 'rgba(240,176,48,0.9)'; g.beginPath(); g.moveTo(px + 30, sy - 70); g.quadraticCurveTo(px + 40, sy - 50, px + 36, sy - 30); g.lineTo(px + 31, sy - 30); g.quadraticCurveTo(px + 33, sy - 50, px + 26, sy - 68); g.fill();
    } else if (row === 1) { // red berries, hazelnuts, blackberries
      for (let k = 0; k < 9; k++) { const x = cx0 + 30 + k * 16 + rr.gauss(0, 3), y = sy - 14 - (k % 3) * 10; g.fillStyle = '#c83a2c'; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); pool(g, x - 4, y - 4, 5, 4, '#ffffff', 0.55); ink(g, ellipse(x, y, 13, 13, 12), { closed: true, width: 0.8, alpha: 0.5, seed: 9180 + k }); }
      for (let k = 0; k < 4; k++) { const x = cx1 - 120 + k * 32, y = sy - 22; wash(g, ellipse(x, y, 18, 20, 14), { color: '#9a6a38', opacity: 1, seed: 9190 + k, layers: 4, under: true }); g.fillStyle = '#c8a878'; g.beginPath(); g.ellipse(x, y + 12, 14, 7, 0, 0, TAU); g.fill(); pool(g, x - 6, y - 8, 6, 5, '#ffe8c8', 0.6); ink(g, ellipse(x, y, 18, 20, 14), { closed: true, width: 1, alpha: 0.6, seed: 9195 + k }); }
    } else { // sacks of seeds (seed-husk bags) and a heap of acorns
      for (let k = 0; k < 2; k++) { const x = cx0 + 70 + k * 90, y = sy; const bag = smooth([[x - 40, y], [x - 44, y - 60], [x - 20, y - 96], [x, y - 86], [x + 20, y - 96], [x + 44, y - 60], [x + 40, y]]); wash(g, bag, { color: '#d8bc88', opacity: 1, seed: 9200 + k, layers: 8, under: true }); hatch(g, bag, { color: '#8a6a40', count: 60, len: 8, width: 0.8, alpha: 0.4, seed: 9201 + k, dir: () => 0.2 }); ink(g, bag, { closed: true, width: 1.2, alpha: 0.6, seed: 9202 + k }); for (let q = 0; q < 4; q++) seedAt(g, x - 14 + q * 10, y - 92, 0.9, q, q); }
      for (let k = 0; k < 3; k++) acorn(g, cx1 - 70 + (k - 1) * 30, sy - (k === 1 ? 30 : 0), 0.32, 9210 + k, 'autumn');
    } };
  shelves.forEach((sy, i) => items(sy, i));
  for (const [x, dir] of [[cx0 - 6, -1], [cx1 + 6, 1]]) { const dw = 64, dd = smooth([[x, cy1], [x, cy0 + 110], [x + dir * dw * 0.5, cy0 + 60], [x + dir * dw, cy0 + 100], [x + dir * dw, cy1 + 10]]);
    wash(g, dd, { color: '#a8784a', opacity: 1, seed: 9220 + x, layers: 8, under: true }); for (let q = 1; q < 3; q++) ink(g, [[x + dir * dw * q / 3, cy0 + 80], [x + dir * dw * q / 3, cy1]], { width: 1, alpha: 0.4, seed: 9221 + q }); ink(g, dd, { closed: true, width: 1.3, alpha: 0.7, seed: 9223 + x });
    g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(x + dir * dw * 0.8, C.y + 30, 5, 0, TAU); g.fill(); }
  ink(g, alc, { closed: true, width: 1.6, alpha: 0.7, gaps: 0.4, seed: 9224 });
  // the round window (its sky is live) with a deep sill
  const Wn = HOME.window; wash(g, ellipse(Wn.x, Wn.y, Wn.r * 1.36, Wn.r * 1.36, 24), { color: '#8a6040', opacity: 1, seed: 9230, layers: 8, under: true }); ink(g, ellipse(Wn.x, Wn.y, Wn.r * 1.36, Wn.r * 1.36, 24), { closed: true, width: 1.4, alpha: 0.7, seed: 9231 });
  const ws = smooth([[Wn.x - 90, Wn.y + Wn.r + 14], [Wn.x + 90, Wn.y + Wn.r + 14], [Wn.x + 84, Wn.y + Wn.r + 34], [Wn.x - 84, Wn.y + Wn.r + 34]]); wash(g, ws, { color: '#a07a50', opacity: 1, seed: 9232, layers: 6, under: true }); ink(g, ws, { closed: true, width: 1.1, alpha: 0.6, seed: 9233 });
  for (let k = 0; k < 2; k++) shroom(g, Wn.x - 50 + k * 100, Wn.y + Wn.r + 16, 1.6, 9234 + k, k === 0);
  // the doorways to the other rooms (warm-lit, their jambs are a sprite drawn over the peeping siblings)
  HREF.doorHoles = HOME.doorways.map((d, i) => { const h = archShape(d, 1), fy = d.y + d.ry * 0.5, xr = d.x + d.rx;
    wash(g, h, { color: '#3e2414', opacity: 1, seed: 9240 + i, layers: 8, under: '#4a2c18' });
    g.save(); path(g, h); g.clip();
    const cdl = d.candle = i === 0 ? { x: d.x - d.rx * 0.02, y: fy - 30 } : { x: d.x + d.rx * 0.42, y: d.y - d.ry * 0.12 - 22 };
    const dg = g.createRadialGradient(cdl.x, cdl.y, 4, cdl.x, cdl.y, d.rx * 1.3); dg.addColorStop(0, 'rgba(255,206,130,0.95)'); dg.addColorStop(0.3, 'rgba(206,124,60,0.6)'); dg.addColorStop(1, 'rgba(60,28,12,0)'); g.fillStyle = dg; g.fillRect(d.x - 200, d.y - 200, 400, 400);
    // the far room's floor
    g.fillStyle = 'rgba(96,56,28,0.85)'; g.fillRect(d.x - 200, fy, 400, 200); ink(g, [[d.x - d.rx, fy], [xr, fy - 2]], { width: 1, alpha: 0.45, seed: 9246 + i, color: '#2a1408' });
    g.save(); g.globalCompositeOperation = 'screen'; pool(g, cdl.x, fy + 16, d.rx * 0.7, 14, '#c88040', 0.5); g.restore();
    if (i === 0) { // a tiny bed: a round headboard, a rust quilt with a cream stripe, a pillow
      const bx0 = d.x + 6, bx1 = xr + 10, by = fy + 22;
      wash(g, ellipse(bx0 + 4, by - 40, 18, 30, 16), { color: '#6a4026', opacity: 1, seed: 9250, layers: 4 });
      const quilt = smooth([[bx0, by], [bx0 + 2, by - 26], [bx0 + 30, by - 34], [bx1, by - 30], [bx1, by + 4]]); wash(g, quilt, { color: '#a84a2c', opacity: 1, seed: 9251, layers: 6 });
      g.save(); path(g, quilt); g.clip(); g.fillStyle = 'rgba(240,224,190,0.85)'; g.fillRect(bx0 + 44, by - 40, 9, 50); g.fillRect(bx0 + 60, by - 40, 4, 50); g.restore();
      wash(g, ellipse(bx0 + 20, by - 30, 16, 8, 14), { color: '#efe2c8', opacity: 1, seed: 9252, layers: 4 }); ink(g, quilt, { closed: true, width: 0.9, alpha: 0.5, seed: 9253 });
    } else { // a shelf with jars of seeds and honey
      const sy = d.y - d.ry * 0.12; penLine(g, [[d.x - 10, sy], [xr + 10, sy]], { color: '#6a4426', w: 7, alpha: 1 });
      for (const [jx, col, jh] of [[d.x + 4, '#d89a3a', 20], [d.x + 24, '#8a9a5a', 16], [d.x + 62, '#c8b080', 18]]) { wash(g, smooth([[jx - 7, sy - 3], [jx - 7, sy - jh], [jx + 7, sy - jh], [jx + 7, sy - 3]]), { color: col, opacity: 1, seed: 9254 + jx, layers: 3 }); }
      wash(g, ellipse(d.x - 30, fy + 26, 40, 8, 14), { color: '#8a5a3a', opacity: 0.9, seed: 9258, layers: 3 });
    }
    // the candle
    g.fillStyle = '#efe0c0'; g.fillRect(cdl.x - 3, cdl.y + 4, 6, 18); g.fillStyle = '#fff4c0'; g.beginPath(); g.ellipse(cdl.x, cdl.y - 1, 3, 6, 0, 0, TAU); g.fill();
    // depth: dark toward the arch
    const eg = g.createRadialGradient(d.x + 10, d.y + 10, d.rx * 0.4, d.x, d.y, d.rx * 1.15); eg.addColorStop(0, 'rgba(30,14,6,0)'); eg.addColorStop(1, 'rgba(30,14,6,0.75)'); g.fillStyle = eg; g.fillRect(d.x - 200, d.y - 200, 400, 400);
    g.restore(); return h; });
  // a pressed leaf and a pressed flower in little frames, hung on the wall
  leafFrame(g, 1590, 352, 46, 58, 9260, 'leaf'); leafFrame(g, 1736, 318, 38, 38, 9265, 'flower'); leafFrame(g, 1010, 196, 30, 36, 9268, 'fern');
  // bunches of dried berries and of herbs hanging from the rafter
  hangBunch(g, 568, 140, 190, 9270, 'berry'); hangBunch(g, 1452, 116, 170, 9275, 'herb');
  // the seed-lamp's hanger
  penLine(g, [[HOME.lamp.x, 90], [HOME.lamp.x, HOME.lamp.y - 30]], { color: '#4a3424', w: 1.6, alpha: 0.9 });
  HREF.room = true;
}
// a little frame on a string with a pressed leaf / flower / fern sprig
function leafFrame(g, x, y, rx, ry, seed, kind) {
  const r = rng(seed); penLine(g, [[x - rx * 0.6, y - ry * 0.8], [x, y - ry - 26], [x + rx * 0.6, y - ry * 0.8]], { color: '#4a3020', w: 1.2, alpha: 0.85 });
  g.fillStyle = '#3a2416'; g.beginPath(); g.arc(x, y - ry - 26, 3, 0, TAU); g.fill();
  g.save(); g.globalCompositeOperation = 'multiply'; pool(g, x + 10, y + 12, rx * 1.2, ry * 1.2, '#7a5030', 0.45); g.restore();
  const fr = ellipse(x, y, rx, ry, 28), pa = ellipse(x, y, rx * 0.78, ry * 0.8, 28);
  wash(g, fr, { color: '#7a5030', opacity: 1, seed, layers: 5, under: true }); wash(g, pa, { color: '#f0e2c4', opacity: 1, seed: seed + 1, layers: 4, under: true });
  if (kind === 'leaf') bigOakLeaf(g, x, y, ry * 0.62, -1.3, '#c8643a', seed + 2);
  else if (kind === 'flower') { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.fillStyle = rgba('#d87a8a', 0.85); g.beginPath(); g.ellipse(x + Math.cos(a) * 10, y + Math.sin(a) * 10, 9, 5, a, 0, TAU); g.fill(); } g.fillStyle = '#e8b840'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
  else { penLine(g, [[x, y + ry * 0.6], [x + 2, y - ry * 0.6]], { color: '#6a7a40', w: 1.4, alpha: 0.9 }); for (let k = 0; k < 6; k++) for (const sd of [-1, 1]) { g.fillStyle = rgba('#7a8c48', 0.9); g.beginPath(); g.ellipse(x + 1 + sd * 7, y + ry * 0.45 - k * ry * 0.17, 7 - k * 0.6, 2.6, sd * 0.5, 0, TAU); g.fill(); } }
  ink(g, fr, { closed: true, width: 1.1, alpha: 0.65, seed: seed + 3 }); ink(g, pa, { closed: true, width: 0.8, alpha: 0.45, seed: seed + 4 }); void r;
}
// a bunch of dried berries or herbs hung from a rafter by a string
function hangBunch(g, x, y0, len, seed, kind) {
  const r = rng(seed), ty = y0 + len * 0.3;
  penLine(g, [[x, y0], [x + 2, ty]], { color: '#4a3020', w: 1.5, alpha: 0.9 });
  g.save(); g.globalCompositeOperation = 'multiply'; pool(g, x + 16, ty + len * 0.4, 40, len * 0.4, '#8a5a34', 0.35); g.restore();
  for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.1 + r.gauss(0, 0.03), l = len * r.range(0.5, 0.7), ex = x + 2 + Math.sin(a) * l, ey = ty + Math.cos(a) * l;
    penLine(g, [[x + 2, ty], [ex, ey]], { color: kind === 'herb' ? '#7a7a48' : '#5a4028', w: 2, alpha: 0.9, weight: (u) => 1 - u * 0.5 });
    if (kind === 'herb') { for (let q = 0; q < 6; q++) { const u = 0.3 + q * 0.12, px = lerp(x + 2, ex, u), py = lerp(ty, ey, u); for (const sd of [-1, 1]) { g.fillStyle = rgba(r.pick(['#8a9058', '#9a9c64', '#7a8048', '#a8a070']), 0.9); g.beginPath(); g.ellipse(px + sd * 6, py + 2, 8, 3.2, sd * 0.9 + a, 0, TAU); g.fill(); } }
      for (let q = 0; q < 4; q++) { g.fillStyle = rgba('#8a72a8', 0.9); g.beginPath(); g.ellipse(ex, ey - q * 6, 3.6, 4.2, 0, 0, TAU); g.fill(); } }
    else { for (let q = 0; q < 5; q++) { const bx = ex + r.gauss(0, 7), by = ey - r.range(0, 26); g.fillStyle = r.pick(['#a83228', '#8a2a2a', '#c04a30', '#5a2a3a']); g.beginPath(); g.arc(bx, by, r.range(5, 8), 0, TAU); g.fill(); pool(g, bx - 2, by - 2, 2.5, 2.5, '#ffffff', 0.5); } }
  }
  wash(g, ellipse(x + 2, ty, 9, 6, 12), { color: '#a8483a', opacity: 1, seed: seed + 9, layers: 3 });
}
function archShape(d, k) { const pts = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; pts.push([d.x + Math.cos(a) * d.rx * k, Math.min(d.y + Math.sin(a) * d.ry * k, d.y + d.ry * 0.96 + (k - 1) * 10)]); } return pts; }
function homeProps(g) {
  const r = rng(9300);
  // the woven rug
  const rb = 834, rf = 936, rug = smooth([[470, rb], [1330, rb], [1426, rf - 6], [1418, rf], [384, rf], [376, rf - 6]]);
  const bands = [['#a8452a', 0.13], ['#f0e2c2', 0.07], ['#d89a3e', 0.07], ['#f0e2c2', 0.05], ['#8a3a26', 0.1], ['#f0e2c2', 0.07], ['#5e7a6a', 0.05], ['#f0e2c2', 0.07], ['#d89a3e', 0.08], ['#f0e2c2', 0.06], ['#a8452a', 0.25]];
  g.save(); path(g, rug); g.clip(); let v = 0;
  bands.forEach(([col, dv], i) => { const y0 = lerp(rb, rf, v) - 1, y1 = lerp(rb, rf, v + dv) + 1; wash(g, rect(300, y0, 1500, y1), { color: col, opacity: 0.96, seed: 9301 + i, layers: 4, under: true }); v += dv; });
  hatch(g, rug, { color: '#5a3018', count: 900, len: 6, width: 0.8, alpha: 0.3, seed: 9302, dir: () => 1.45 });
  for (let x = 380; x < 1430; x += 7) { g.strokeStyle = 'rgba(255,240,210,0.08)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + (x - 900) * 0.0, rb); g.lineTo(x + (x - 900) * 0.1, rf); g.stroke(); }
  g.restore(); ink(g, rug, { closed: true, width: 1.2, alpha: 0.55, gaps: 0.6, seed: 9303 });
  for (const [x0, y0, x1, y1] of [[470, rb, 376, rf - 6], [1330, rb, 1426, rf - 6]]) for (let k = 0; k <= 12; k++) { const u = k / 12, x = lerp(x0, x1, u), y = lerp(y0, y1, u), dx = x0 < 900 ? -12 : 12; penLine(g, [[x, y], [x + dx, y + 3]], { color: '#e8d4b0', w: 2, alpha: 0.85 }); }
  // the thistledown cushion by the fire (his blanket spot)
  const B = HOME.blanket, cush = fluffy(B.x, B.y - 10, 150, 34, 16, 0.18, 9310);
  wash(g, cush, { color: '#efe6da', opacity: 0.98, seed: 9311, layers: 10, under: true }); g.save(); path(g, cush); g.clip(); pool(g, B.x, B.y + 10, 160, 30, '#c8b49c', 0.5); g.restore();
  for (let k = 0; k < 30; k++) { const a = r() * Math.PI + Math.PI, x = B.x + Math.cos(a) * 150 * r.range(0.6, 1), y = B.y - 10 + Math.sin(a) * 34; g.strokeStyle = 'rgba(255,252,246,0.85)'; g.lineWidth = 0.8; for (let q = 0; q < 5; q++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + (q - 2) * 0.3) * 16, y + Math.sin(a + (q - 2) * 0.3) * 16); g.stroke(); } }
  ink(g, cush.filter(([, y]) => y < B.y - 10), { width: 1, alpha: 0.35, gaps: 1.2, seed: 9312 });
  // the slab table: a round of twig on a stalk leg, acorn-cup bowls, a spoon; two mushroom stools
  const T = HOME.table; penLine(g, [[T.x, T.y], [T.x - 4, T.top + 14]], { color: '#7a5a3c', w: 26, alpha: 1 }); ink(g, [[T.x - 13, T.y], [T.x - 16, T.top + 14]], { width: 1.2, alpha: 0.6, seed: 9320 }); ink(g, [[T.x + 13, T.y], [T.x + 9, T.top + 14]], { width: 1.2, alpha: 0.6, seed: 9321 });
  const top = ellipse(T.x, T.top, 130, 26, 30), side = smooth([[T.x - 130, T.top], [T.x + 130, T.top], [T.x + 128, T.top + 20], [T.x - 128, T.top + 20]]);
  wash(g, side, { color: '#8a6440', opacity: 1, seed: 9322, layers: 6, under: true }); wash(g, top, { color: '#c8a070', opacity: 1, seed: 9323, layers: 8, under: true });
  for (let k = 1; k < 4; k++) ink(g, ellipse(T.x, T.top, 130 * k / 4, 26 * k / 4, 24), { closed: true, width: 0.8, alpha: 0.35, gaps: 1, seed: 9324 + k }); ink(g, top, { closed: true, width: 1.3, alpha: 0.7, seed: 9328 });
  for (const [x, steam] of [[T.x - 88, 1], [T.x + 88, 0]]) { const bw = smooth([[x - 26, T.top - 18], [x + 26, T.top - 18], [x + 20, T.top - 2], [x - 20, T.top - 2]]); wash(g, bw, { color: '#8a5a30', opacity: 1, seed: 9330 + x, layers: 6, under: true }); pool(g, x, T.top - 19, 24, 5, '#e8b860', 0.9); ink(g, bw, { closed: true, width: 1, alpha: 0.6, seed: 9331 + x }); void steam; }
  { const px = T.x + 4, py = T.top - 2, body = smooth([[px - 32, py - 4], [px - 40, py - 28], [px - 26, py - 50], [px + 26, py - 50], [px + 40, py - 28], [px + 32, py - 4]]);
    penLine(g, [[px + 34, py - 22], [px + 50, py - 30], [px + 60, py - 50]], { color: '#9a4a2c', w: 9, alpha: 1, weight: (u) => 1 - u * 0.45 });
    g.strokeStyle = '#7a3a22'; g.lineWidth = 6; g.beginPath(); g.arc(px - 42, py - 28, 15, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
    wash(g, body, { color: '#b85a36', opacity: 1, seed: 9341, layers: 6, under: true }); g.save(); path(g, body); g.clip(); pool(g, px - 12, py - 36, 14, 10, '#ffe0b8', 0.6); g.fillStyle = 'rgba(240,224,190,0.85)'; g.fillRect(px - 40, py - 26, 80, 5); g.restore();
    ink(g, body, { closed: true, width: 1.1, alpha: 0.65, seed: 9342 }); wash(g, ellipse(px, py - 51, 22, 6, 14), { color: '#8a4026', opacity: 1, seed: 9343, layers: 3 }); g.fillStyle = '#7a3a22'; g.beginPath(); g.arc(px, py - 59, 6, 0, TAU); g.fill();
    penLine(g, [[px + 62, py - 56], [px + 54, py - 72], [px + 64, py - 88], [px + 56, py - 104]], { color: '#fff4e4', w: 3, alpha: 0.35 }); }
  for (const x of [T.x - 190, T.x + 190]) shroom(g, x, T.y + 8, 4.2, 9340 + x, false);
  // the seed lamp (body; the glow is live)
  const Lp = HOME.lamp; wash(g, ellipse(Lp.x, Lp.y, 30, 40, 20), { color: '#f4cc70', opacity: 1, seed: 9350, layers: 6, under: true }); wash(g, smooth([[Lp.x - 22, Lp.y - 30], [Lp.x, Lp.y - 50], [Lp.x + 22, Lp.y - 30], [Lp.x, Lp.y - 24]]), { color: '#7a5a3a', opacity: 1, seed: 9351, layers: 4 });
  ink(g, ellipse(Lp.x, Lp.y, 30, 40, 20), { closed: true, width: 1.2, alpha: 0.6, seed: 9352 });
  // a basket of seeds and a stack of acorn caps by the cupboard
  const bk = smooth([[960, HF + 20], [1060, HF + 20], [1052, HF - 40], [968, HF - 40]]); wash(g, bk, { color: '#b8904c', opacity: 1, seed: 9360, layers: 6, under: true }); hatch(g, bk, { color: '#6a4a24', count: 80, len: 10, width: 0.9, alpha: 0.45, seed: 9361, dir: () => 0.9 }); ink(g, bk, { closed: true, width: 1.2, alpha: 0.6, seed: 9362 });
  for (let k = 0; k < 9; k++) seedAt(g, 980 + k * 8, HF - 44 - (k % 3) * 6, 1, k * 0.4, k);
  // by the right wall: a heap of thistledown pillows, a basket of berries
  for (const [x, y, rx, col] of [[1620, 864, 88, '#f0e8dc'], [1614, 834, 78, '#ecd0bc'], [1624, 806, 64, '#f2ead8']]) { const pl = fluffy(x, y - 14, rx, 24, 12, 0.16, 9370 + y); wash(g, pl, { color: col, opacity: 0.98, seed: 9371 + x, layers: 8, under: true }); g.save(); path(g, pl); g.clip(); pool(g, x, y, rx, 20, '#c8b49c', 0.5); g.restore(); ink(g, pl.filter(([, yy]) => yy < y - 14), { width: 1, alpha: 0.35, gaps: 1.2, seed: 9372 + y }); }
  const bb = smooth([[1380, 870], [1480, 870], [1490, 820], [1370, 820]]); wash(g, bb, { color: '#b8904c', opacity: 1, seed: 9380, layers: 6, under: true }); hatch(g, bb, { color: '#6a4a24', count: 80, len: 10, width: 0.9, alpha: 0.45, seed: 9381, dir: () => 0.9 }); ink(g, bb, { closed: true, width: 1.2, alpha: 0.6, seed: 9382 });
  for (let k = 0; k < 7; k++) { const x = 1392 + k * 14, y = 814 - (k % 2) * 8; g.fillStyle = k % 3 ? '#c83a2c' : '#3a2a4a'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); pool(g, x - 3, y - 3, 3, 3, '#ffffff', 0.5); }
}
function homeFront(g) {
  // roots curving down the near corners (a frame), a dark warm edge, a spill of seeds
  bough(g, [[-M - 60, 380], [-20, 560], [30, 780], [0, 1000], [-80, 1140]], 120, 70, 9401, { barkK: 0.7, knots: 1, lw: 2, bark: '#6a4c34' });
  bough(g, [[W + M + 60, 300], [1940, 520], [1880, 760], [1900, 980], [1980, 1140]], 110, 60, 9402, { barkK: 0.7, knots: 1, lw: 2, bark: '#6a4c34' });
  bough(g, [[-M - 60, -10], [300, 40], [700, 30], [900, -60]], 90, 30, 9403, { barkK: 0.7, knots: 0, lw: 1.8, bark: '#6a4c34' });
}
// the jambs of the round doorways (a sprite over the peeping siblings)
function homeJambs(g) { HOME.doorways.forEach((d, i) => { const ring = archShape(d, 1.18), hole = archShape(d, 1); const sh = ring.concat(hole.slice().reverse());
  g.save(); g.beginPath(); addPath(g, ring); addPath(g, hole); g.fillStyle = '#9a7048'; g.fill('evenodd'); g.restore();
  g.save(); path(g, ring); g.clip(); g.filter = `blur(${4 * RES}px)`; g.strokeStyle = 'rgba(250,224,180,0.5)'; g.lineWidth = 10; path(g, hole.filter(([x, y]) => x < d.x && y < d.y + d.ry * 0.9), false); g.stroke(); g.restore();
  ink(g, ring, { closed: true, width: 1.4, alpha: 0.7, seed: 9500 + i }); ink(g, hole, { closed: true, width: 1.2, alpha: 0.6, seed: 9510 + i }); void sh; }); }
let HBASE = null; const HLAY = {};
function homeLight(g, night) {
  const hx = HOME.hearth.x;
  g.save(); g.globalCompositeOperation = 'screen';
  pool(g, hx, HF - 60, night ? 500 : 900, night ? 300 : 520, '#ffb868', night ? 0.22 : 0.4); pool(g, hx + 300, 870, night ? 420 : 760, 120, '#ffc880', night ? 0.16 : 0.36);
  if (!night) { pool(g, HOME.lamp.x, HOME.lamp.y + 200, 600, 500, '#ffd890', 0.16); const C = HOME.cupboard; pool(g, C.x - C.w / 2 - 20, C.y + 120, 110, 260, '#ffb060', 0.35); pool(g, HOME.table.x - 60, HOME.table.top, 200, 60, '#ffc070', 0.25); pool(g, hx + 220, 300, 260, 200, '#ffa850', 0.18);
    HOME.doorways.forEach((d) => pool(g, d.x, d.y + d.ry, 200, 40, '#ffc070', 0.12)); }
  g.restore();
}
export function homeLayers(mood = 'hearth') {
  const night = mood === 'night', key = night ? 'night' : 'hearth';
  if (HLAY[key]) return HLAY[key];
  if (!HBASE) HBASE = { near: to8(tm('home-near', () => hlayer((g) => { homeRoom(g); homeProps(g); }))), front: to8(tm('home-front', () => hlayer((g) => homeFront(g)))),
    jambs: spriteOf([1300, 480, W + M, 800], (g) => homeJambs(g)) };
  const near = cloneC(HBASE.near), front = cloneC(HBASE.front), jambs = cloneC(HBASE.jambs.c);
  const BIG = (g, f) => { g.fillStyle = f; g.fillRect(-8000, -2000, 24000, 5000); };
  // night: a deep blue-brown evening over everything (the fire's warmth painted back in near the hearth); hearth: a gentle golden glaze
  const gl = (c, T) => { if (night) { atop(c, 'multiply', 0.9, (g) => { const rg = g.createRadialGradient(HOME.hearth.x, HF - 40, 80, HOME.hearth.x, HF, 1700); rg.addColorStop(0, '#f8cca0'); rg.addColorStop(0.16, '#b090a0'); rg.addColorStop(0.4, '#7078b0'); rg.addColorStop(1, '#424c8c'); BIG(g, rg); }, T);
      atop(c, 'color', 0.4, (g) => { const rg = g.createRadialGradient(HOME.hearth.x, HF - 40, 160, HOME.hearth.x, HF, 1300); rg.addColorStop(0, 'rgba(70,90,170,0)'); rg.addColorStop(0.5, 'rgba(70,90,170,0.8)'); rg.addColorStop(1, 'rgba(70,90,170,1)'); BIG(g, rg); }, T); }
    else { atop(c, 'soft-light', 0.45, (g) => { const rg = g.createRadialGradient(HOME.hearth.x, HF - 80, 100, HOME.hearth.x, HF, 1900); rg.addColorStop(0, '#ffb860'); rg.addColorStop(1, '#7a5040'); BIG(g, rg); }, T);
      atop(c, 'multiply', 0.8, (g) => { const rg = g.createRadialGradient(HOME.hearth.x + 300, 740, 200, HOME.hearth.x + 400, 640, 1400); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.4, '#ecc8a0'); rg.addColorStop(0.75, '#a8683c'); rg.addColorStop(1, '#4a2210'); BIG(g, rg); }, T); } };
  gl(near); gl(front); gl(jambs, spriteT(HBASE.jambs));
  if (night) atop(near, 'multiply', 0.4, (g) => { const rg = g.createRadialGradient(HOME.hearth.x + 300, 760, 300, HOME.hearth.x + 400, 700, 1500); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, '#5c5a88'); BIG(g, rg); });
  lightPass(near, (g) => homeLight(g, night));
  const L = finish({ near, front, mood: key, sea: 'winter' });
  L.jambs = { ...HBASE.jambs, c: to8(jambs) };
  return (HLAY[key] = L);
}
// The home for one frame (see the header for o).
export function drawHome(g, t, c, mood = 'hearth', o = {}) {
  const L = homeLayers(mood), night = L.mood === 'night', amb = o.ambient !== false, fire = o.fire ?? (night ? 0.35 : 1), lamp = o.lamp ?? (night ? 0 : 1), f = flicker(t, 1);
  g.fillStyle = '#3a2618'; g.fillRect(0, 0, W, H);
  drawH(g, c, L.near);
  cam(g, c, 1);
  // the window: the snowy sky outside, flakes drifting past
  { const Wn = HOME.window; g.save(); g.beginPath(); g.arc(Wn.x, Wn.y, Wn.r, 0, TAU); g.clip();
    const sg = g.createLinearGradient(0, Wn.y - Wn.r, 0, Wn.y + Wn.r); sg.addColorStop(0, night ? '#1a2448' : '#3a4c80'); sg.addColorStop(1, night ? '#3a4a78' : '#8a8cb0'); g.fillStyle = sg; g.fillRect(Wn.x - Wn.r, Wn.y - Wn.r, 2 * Wn.r, 2 * Wn.r);
    LM.drawMoon(g, Wn.x + 22, Wn.y - 20, 12, 0.5, night ? 1 : 0.6); snowfall(g, t, 16, { x0: Wn.x - Wn.r, x1: Wn.x + Wn.r, y0: Wn.y - Wn.r - 10, y1: Wn.y + Wn.r + 10 }, 41, 0.9, [1.5, 4], 0.6);
    g.fillStyle = 'rgba(248,250,255,0.85)'; g.beginPath(); g.ellipse(Wn.x, Wn.y + Wn.r, Wn.r * 1.1, 14, 0, 0, TAU); g.fill(); g.restore();
    g.save(); g.strokeStyle = 'rgba(80,52,30,0.95)'; g.lineWidth = 5; g.beginPath(); g.moveTo(Wn.x - Wn.r, Wn.y); g.lineTo(Wn.x + Wn.r, Wn.y); g.moveTo(Wn.x, Wn.y - Wn.r); g.lineTo(Wn.x, Wn.y + Wn.r); g.stroke(); g.restore(); }
  // the fire and its light, breathing
  const hx = HOME.hearth.x;
  if (fire > 0) { g.save(); g.globalCompositeOperation = 'lighter'; pool(g, hx + 10, HF - 30, 110, 60, '#ffb050', 0.55 * fire * f); g.restore();
    for (const [dx, h, sd] of fire < 0.6 ? [[-34, 50, 1], [-4, 96, 5], [22, 70, 2], [50, 30, 6]] : [[-64, 56, 4], [-36, 92, 1], [-8, 130, 5], [18, 116, 2], [44, 86, 6], [66, 56, 3]]) flame(g, t, hx + dx, HF - 14, h * fire + 14, 1.15, sd);
    g.save(); g.globalCompositeOperation = 'lighter'; pool(g, hx, HF - 40, 120, 70, '#ff9a40', 0.5 * (0.5 + fire * 0.5)); g.restore(); }
  { g.save(); g.globalCompositeOperation = 'lighter'; pool(g, hx + 40, HF - 100, 760 * (0.95 + 0.05 * f), 520, '#ff9040', (0.04 + 0.08 * fire) * f); pool(g, hx + 200, HF + 80, 560 * (0.96 + 0.04 * f), 90, '#ffb060', (0.06 + 0.22 * fire) * f);
    const eb = 0.75 + 0.25 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1); pool(g, hx, HF - 12, 110, 22, '#ff6a28', (night ? 0.6 : 0.4) * eb); g.restore(); }
  if (lamp > 0) { const Lp = HOME.lamp; g.save(); g.globalCompositeOperation = 'lighter'; pool(g, Lp.x, Lp.y, 70, 80, '#fff0b0', 0.55 * lamp); pool(g, Lp.x, Lp.y + 60, 460, 400, '#ffc870', 0.12 * lamp * (0.97 + 0.03 * f)); g.restore(); }
  // the doorways' warm glow and whoever peeps out of them, then their jambs
  if (night) { // moonlight: a cool shaft from the round window down across the floor; the doorways dark
    const Wn = HOME.window, fx = 860, fy = 900; g.save(); g.globalCompositeOperation = 'screen';
    for (const [k, a] of [[1.25, 0.05], [1, 0.07], [0.75, 0.08]]) { const lg = g.createLinearGradient(Wn.x, Wn.y, fx, fy); lg.addColorStop(0, `rgba(110,150,240,${a * 1.2})`); lg.addColorStop(1, `rgba(110,150,240,${a * 0.35})`); g.fillStyle = lg;
      g.beginPath(); g.moveTo(Wn.x - Wn.r * 0.7 * k, Wn.y - Wn.r * 0.5); g.lineTo(Wn.x + Wn.r * 0.7 * k, Wn.y + Wn.r * 0.5); g.lineTo(fx + 230 * k, fy + 6); g.lineTo(fx - 210 * k, fy - 12); g.closePath(); g.fill(); }
    pool(g, fx, fy, 280, 56, '#8aaaf0', 0.42); pool(g, fx, fy, 150, 30, '#b8ccf8', 0.3); pool(g, Wn.x, Wn.y + Wn.r + 26, 110, 16, '#c0d0f8', 0.4); g.restore();
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(52,46,86,0.8)'; g.beginPath(); HREF.doorHoles.forEach((h) => addPath(g, h)); g.fill(); g.restore(); }
  else { g.save(); g.globalCompositeOperation = 'lighter'; HOME.doorways.forEach((d, i) => { const cf = 0.9 + 0.1 * Math.sin(t * 5 + i * 2) * Math.sin(t * 2.3 + i); pool(g, d.candle.x, d.candle.y, 9, 12, '#fff0b0', 0.8 * cf); pool(g, d.candle.x, d.candle.y + 10, d.rx * 0.6, d.ry * 0.4, '#ffb860', 0.16 * cf); }); g.restore(); }
  if (o.peep) { g.save(); g.beginPath(); HREF.doorHoles.forEach((h) => addPath(g, h)); g.clip(); o.peep(g); g.restore(); }
  g.drawImage(L.jambs.c, L.jambs.x0, L.jambs.y0, L.jambs.w, L.jambs.h);
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) { embers(g, t, hx + 10, HF - 40, night ? 5 : 9, night ? 0.6 : 1, 7); sunMotes(g, t, 18, { x0: 200, x1: 1400, y0: 200, y1: 800 }, 9, night ? 0.4 : 0.7); }
  if (night) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(200,190,210,${0.05 * (1 - f)})`; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  if (o.after) o.after(g);
}
const rect = (x0, y0, x1, y1) => LM.rect(x0, y0, x1, y1);
function addPath(g, pts) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }

// painters shared with fables/dove-and-ant/scene.js (the same ant at her own scale)
export { blade, bladeLine, ribbonF, cloverBig, barkRound, barkWall, mossPatch, groundIn, seedAt, bigOakLeaf, SEA as AG_SEA };
