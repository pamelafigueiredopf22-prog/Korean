// The Dove and the Ant: every set, in the Goodnight Fables' cosy pen-and-wash (the "3" standard, after
// north-wind-and-sun/scene.js and the ant-scale world of ant-and-grasshopper/scene.js, whose painters it borrows).
// The cast: Pip the ant (ant3 with look: PIP, ~217 units to her head top), Dulcie the dove (dove3, ~170 units to her
// head top), Rufus the young fox (fox3 drawn at ~0.72 in the wide shots). All rigs face LEFT by default (dove3: face -1
// = facing RIGHT; ant3 / fox3: mirror with scale(-1, 1) or turn: 1).
//
// TWO SCALES OF ONE PLACE. The wide shots (STREAM) show the stream, the big leaning tree, the meadow, the dove and the
// fox; the ant is ~4 px there, so every ant moment has an ANT-SCALE MACRO set (EDGE, MEADOW, HOME) where Pip is
// ~150-250 px tall. Grass blades are trees there, a clover leaf is an umbrella, a pebble is a boulder.
//
// Usage (as the other fables): every set exports a SPOTS object (positions + scales for each actor), a xxxLayers(mood)
// painter (heavy, cached per mood: call it in setup) and drawXxx(g, t, c, mood, o) for one frame; c = view(cx, cy, z).
// Hooks: o.behind(g) (after the set, before the actors), o.actors(g), o.after(g) (over everything); o.ambient = false
// turns the live life off; o.grade = false turns off the mood grading of the actor hooks (the rigs are painted in
// daylight: gradeActors(g, NIGHT_GRADE.*, fn) warms or cools them to the set). layersFor(set, mood) paints any set;
// SETS lists the moods; TIMING holds the paint times. Layers are painted ONCE at 2x (hlayer), so a 2x push stays crisp.
// Captions sit at y > 842 (the bottom ~22%): every spot keeps faces above that line and the ground there stays calm.
//
// 1. STREAM  streamLayers / drawStream(g, t, c, mood, o)   moods 'morning' | 'bright' | 'golden' | 'night'
//    (s1, s2 wide, s3 wide, s4, s5 the final goodnight image). A friendly stream crosses the middle of the frame over
//    its pebbles; the far bank's meadow, hedgerows, trees and blue hills beyond; on the near bank (left) the big leafy
//    tree leans out over the water: a LOW BRANCH reaching right over the stream (Dulcie's perch, with a leafy twig to
//    pluck from), a higher branch with her NEST, and among its roots Pip's tiny round window and door (they glow at
//    golden and night). The near bank: moss, pebbles (Pip's round pebble at the water's edge), clover and daisies, and
//    on the right the LONG GRASS (a front layer: it hides Rufus to the chest as he sneaks along the fox path).
//    Parallax: o.camX (-80..80 px: a gentle drift; sky 0.15, hills 0.4, far bank + water 0.75, near 1, long grass 1.2;
//    the actor hooks are drawn at 1, in WORLD x: screen x = x - camX). o.windAmt 0..1 (grass and leaves stir).
//    Night: stars and the moon, the stream "singing" (o.notes, default 1 at night: faint drifting notes over the
//    water), the moon's shimmering path on the water, fireflies, the glowing root window, mist on the far meadow.
//    Live: water glints and ripples drifting DOWNSTREAM (to the RIGHT, STREAM.drift = 1), bees, butterflies, drifting
//    dandelion seeds, sun motes (day); fireflies (night).
//    STREAM spots: dove {x, y, s, face} (on the low branch, facing RIGHT toward the water: dove3 face -1), pluck {x, y}
//    (the leafy twig in front of her: aimX/aimY target), nest {x, y, s} (nestBowl 'back', the dove with nest: 1,
//    nestBowl 'front', all at this root and scale), fox {x, y, s} (Rufus in the long grass, facing LEFT toward the tree),
//    foxPath(u) -> {x, y} (u 0 the right edge .. 1 just below the low branch), pebble {x, y} (Pip's pebble on the
//    water's edge), leafLand {x, y} (where the leaf comes down on the water), bank {x, y} (where the leaf boat lands),
//    lowBranchY(x) (the low branch's top at x), water {top(x), bot(x)} (the stream's banks), window {x, y, r}, door,
//    moon {x, y}, view.{wide, dove, meadow, nest, roots, goodnight}.
//    Set 3 MEADOW (wide) and set 6 NIGHT (wide) are views of this one world: STREAM.view.meadow (golden or bright: the
//    low branch over the stream with Dulcie and the long grass with Rufus sneaking below her) and drawStream 'night' at
//    STREAM.view.goodnight (the tree, the nest high up, the glow among the roots, the stream under the stars).
// 2. EDGE    edgeLayers / drawEdge(g, t, c, mood, o)   moods 'morning' | 'bright' | 'golden'   (s1, s2 macro)
//    The water's edge at Pip's size: the big smooth round PEBBLE on the mossy bank (left), its right side over the
//    water; giant grass blades, clover umbrellas and a daisy behind it on the bank; across the water the far bank's
//    hazy blades and clover; the moving water fills the lower right. Draw order: sky, far bank, back water (live
//    ripples and glints), the bank and pebble, o.behind, o.actors (things IN the water: a swimming Pip), the FRONT
//    WATER (opaque: a solid painted body under a live wavy surface, so nothing below the surface shows through),
//    o.onWater (things floating ON the surface: the leaf, Pip aboard it), the front sprites (a clover in the bottom left,
//    a reed in the water on the right), ambient sparkles, o.after.
//    EDGE.waterY(x, t) the surface height; EDGE.bob(x, t) -> {x, y, a} (a floating thing's root and tilt, rad);
//    EDGE.swimRoot(x, t, s) -> {x, y, a} (Pip's root while swimming: her waist at the surface; s = her scale);
//    EDGE.drift = 1 (downstream is to the RIGHT), EDGE.flow (px/s: how fast floating things drift),
//    EDGE.pebbleTop(x) (the pebble's top y), EDGE.lean {x, y, s} (Pip leaning out over the pebble's right edge, facing
//    RIGHT: mirror her), EDGE.stand {x, y, s} (on top of the pebble), EDGE.swim {x, s} (where she bobs, below the edge),
//    EDGE.leafLand {x} (where the leaf touches down beside her; drawLeaf at bob(x, t) with rot -PI/2, flat 0.75, s
//    EDGE.leafS), EDGE.bank {x, y} (the leaf boat comes ashore against the bank), view.{wide, lean, swim}.
// 3. MEADOW  meadowLayers / drawMeadow(g, t, c, mood, o)   moods 'bright' | 'golden'   (s3 macro)
//    Low in the meadow grass: hazy giant blades and flower heads far off, clover umbrellas and daisies, a twig lying
//    across the ground, Pip's running lane along the ground from the right toward Rufus's huge black-socked paws, which
//    come down into the left of the frame (drawFoxPaw: painted for this scale, his body out of frame above). Front layer: swaying
//    corner blades and a low clover sprig she runs behind (drawn after the actors).
//    MEADOW spots: s (Pip, 0.85), groundY(x), run {x0, x1} (her lane, right to left), twig {x0, x1, topY(x)} (hop it),
//    paw {x, y} (where the fox's NEAR FORE paw is planted; he faces RIGHT, his body out of frame to the left and above),
//    toes[0..3] {x, y} (the tops of his four toes, left to right: Pip stands on one and pinches it), view.{wide, run, toe}.
//    drawFoxPaw(g, t, { lift 0..1 (the 'ouch'), breath }) paints Rufus's belly fur, far leg and near leg + paw; call it
//    in the actors hook (soft fur edges, a black sock, thin ink). foxS (4.6) is kept for anyone still using the rig.
// 4. HOME    homeLayers / drawHome(g, t, c, mood, o)   moods 'evening' | 'night'   (s4, s5)
//    Pip's snug house in the foot of the same tree, cut away like a storybook: the bark and the pale cut wood all round,
//    inside a warm room of honey-coloured heartwood with growth rings: a round window on the left (the golden evening /
//    the moon and stars outside), a little round door on the right, the WALNUT BED on a woven leaf rug, a pebble table
//    with a seed lamp and a crumb of honey cake, a shelf of seeds, a bunch of dried flowers from a rootlet; moss, grass
//    and clover outside at the foot. o.lamp 0..1 (default 1 evening, 0.6 night), o.moonbeam (night, default 1).
//    HOME spots: s (Pip, 0.85), bed {x, y, s} (drawAntBed back, Pip curl: 1 sleep: 1, drawAntBed front, all at this
//    root), stand {x, y, s}, table {x, y, top}, crumb {x, y}, lamp {x, y}, window {x, y, r}, door {x, y, rx, ry},
//    view.{wide, bed, window}.
// 5. NEST    nestLayers / drawNest(g, t, c, mood, o)   moods 'sunset' | 'night'   (s4, s5)
//    High in the tree: a great limb from the left, Dulcie's nest in a fork on it, leaves above and around; the whole
//    country far below (meadow, the stream's silver ribbon, the far hills). Sunset: pink and gold, homing birds;
//    night: deep blue, the moon, stars, fireflies far below.
//    NEST spots: nest {x, y, s} (nestBowl back / dove3 nest: 1 / nestBowl front at this root), perch {x, y, s, face}
//    (on the limb beside the nest), moon {x, y}, setSun {x, y}, view.{wide, nest}.
// Night / evening grading: NIGHT_GRADE.{stream_golden, stream_night, edge_golden, meadow_golden, home_evening,
// home_night, nest_sunset, nest_night}; the draw functions grade their actor hooks themselves (gradeActors: night
// specs carry `dim`, a filter that takes pale fur and feathers down to moonlit blue-grey before the tint).
// nestBowl(g, 'back' | 'front', x, y, s): Dulcie's deep twig nest (use it in place of dove3's drawNest).
// Exported ambient helpers: ripples (drifting water lines), streamSong (the stream's notes), moonPath, plus breeze,
// glowFlies, sunMotes, softStars, drawMoon, flicker, butterflies, bees, dandelionSeeds re-exported.
import { W, H, rng, canvas, pool, smooth, ellipse, rgba, shade, tint, mix, noise1, penLine, path, ink, hatch, clamp, lerp } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { grassFlicks } from '../north-wind-and-sun/legacy.js';
import * as LM from '../lion-and-mouse/scene.js';
import * as FC from '../fox-and-crow/scene.js';
import * as TH from '../tortoise-and-hare/scene.js';
import * as AG from '../ant-and-grasshopper/scene.js';

const { dwash: wash, brushW, stone, hlayer, drawH, breeze, sunMotes, flicker, glowFlies, hillLine, hillBand, roundTree } = LM;
const { bough, leafClump, butterflies, bees, hedge } = FC;
const { atop, lightPass, cloneC, to8, maskOf, grain, daisy, dandelionSeeds } = TH;
const { blade, cloverBig, barkRound, mossPatch, groundIn } = AG;
export { view, RES, breeze, glowFlies, sunMotes, softStars, drawMoon, flicker } from '../lion-and-mouse/scene.js';
export { butterflies, bees } from '../fox-and-crow/scene.js';
export { dandelionSeeds } from '../tortoise-and-hare/scene.js';
const RES = LM.RES;
const INKC = '#3a2c24';
const TAU = Math.PI * 2;
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };
const BIG = (g, f) => { g.fillStyle = f; g.fillRect(-8000, -3000, 24000, 7000); };
function vGrad(g, y0, y1, stops) { const lg = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => lg.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c)); return lg; }
const pageTr = (x0 = -M, y0 = -MY, res = RES) => (g) => g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
function spriteOf(box, fn) {
  const [x0, y0, x1, y1] = box, c = canvas((x1 - x0) * RES, (y1 - y0) * RES, false), g = c.getContext('2d');
  g.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES); fn(g); return { c, x0, y0, w: x1 - x0, h: y1 - y0 };
}
const spriteT = (S) => pageTr(S.x0, S.y0);
const drawS = (g, S) => g.drawImage(S.c, S.x0, S.y0, S.w, S.h);
function drawSway(g, S, bx, by, a = 0) { g.save(); g.translate(bx, by); g.rotate(a); g.translate(-bx, -by); drawS(g, S); g.restore(); }
const swayA = (t, ph, k = 1, wind = null) => k * (0.008 * Math.sin(t * 0.9 + ph) + 0.004 * Math.sin(t * 2.1 + ph * 1.7) + 0.016 * ((wind ?? breeze(t)) - 0.35));
const glow = (g, x, y, rx, ry, col, a) => { g.save(); g.globalCompositeOperation = 'lighter'; pool(g, x, y, rx, ry, col, a); g.restore(); };
// an opaque prop: a solid base fill, then the broken wash for texture (nothing shows through)
function solid(g, sh, col, seed, o = {}) { g.fillStyle = o.base || col; path(g, sh); g.fill(); wash(g, sh, { color: col, opacity: o.opacity ?? 0.9, seed, layers: o.layers ?? 10, edge: o.edge ?? 0.3, bleed: 0.01 }); }
const outline = (g, sh, o = {}) => penLine(g, sh, { closed: !o.open, color: INKC, w: o.w ?? 2, alpha: o.a ?? 0.7, seed: o.seed ?? 3, wobble: 0.4 });
function finishC(c, seed = 5) { grain(c, 0.2, seed); return to8(c); }
const lineY = (pts, x) => LM.yOn(pts, x);
const SP_LEAF = ['#6e9a44', '#7ea84c', '#5e8a3e', '#8cb456'];
const BLADE = ['#7fae4a', '#94bc56', '#6a9a3e', '#a8c460', '#88b04e', '#76a446'];

// ---------------------------------------------------------------- moods
// kind: day | gold | eve | night | in. Each: a sky (top, middle, horizon), clouds, the sun (or moon), the haze, the
// shadow colour, the light and the water's sky colour. The glaze is soft and never mauve.
const NIGHT0 = LM.MOODS.night;
export const MOODS = {
  morning: { name: 'morning', kind: 'day', sky: ['#84b0da', '#bad6e6', '#f6ecd2'], cloud: '#fdf8ee', cloudShade: '#b6c2d6', sun: [1640, 160], sunCol: '#fff8e0', glow: '#ffe8b8',
    haze: '#e6ece0', hazeK: 0.26, shadow: '#4c6040', shadowA: 0.24, light: '#ffe8b4', warm: 0.22, waterSky: '#c4dcea' },
  bright: { name: 'bright', kind: 'day', sky: ['#5e9ad4', '#96c2e6', '#e2eede'], cloud: '#ffffff', cloudShade: '#a8bcd4', sun: [1300, 70], sunCol: '#fffcf0', glow: '#fff4d4',
    haze: '#e2eadc', hazeK: 0.2, shadow: '#44583a', shadowA: 0.28, light: '#fff4cc', warm: 0.16, waterSky: '#b4d6ec' },
  golden: { name: 'golden', kind: 'gold', sky: ['#7a9cca', '#c8cccc', '#fad8a2'], cloud: '#fff2dc', cloudShade: '#c4aca4', sun: [1580, 430], sunCol: '#fff2c8', glow: '#ffc87c',
    haze: '#f0dcb8', hazeK: 0.24, shadow: '#58523c', shadowA: 0.3, light: '#ffd494', warm: 0.4, waterSky: '#f4dcb0' },
  evening: { name: 'evening', kind: 'gold', sky: ['#7a94c4', '#d8c0b0', '#fcd09a'], cloud: '#fde2c4', cloudShade: '#c8a094', sun: [380, 560], sunCol: '#fff0c8', glow: '#ffbc78',
    haze: '#f2d4b0', hazeK: 0.28, shadow: '#58463c', shadowA: 0.3, light: '#ffc888', warm: 0.45, waterSky: '#f8d0a4' },
  sunset: { name: 'sunset', kind: 'eve', sky: ['#7a90c2', '#eab0a8', '#fcd08e'], cloud: '#fcdcc0', cloudShade: '#c8988e', sun: [1540, 640], sunCol: '#fff0c8', glow: '#ffb878',
    haze: '#f4d0b0', hazeK: 0.3, shadow: '#5a4a48', shadowA: 0.32, light: '#ffc080', warm: 0.5, waterSky: '#f8c8a4' },
  night: { ...NIGHT0, name: 'night', kind: 'night', moon: [1500, 170], haze: '#4a5c8c', hazeK: 0.3, light: '#c8d4f4', waterSky: '#5a74a8' },
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.bright);
const GL = { gold: [['#ffc870', '#f8d090', '#b0b49c'], 0.16, '#f8e0b4'], eve: [['#ffc070', '#f6ac84', '#b0a494'], 0.2, '#f8e0c8'] };
// the mood glaze on a painted canvas (T maps page coordinates onto it); keeps the canvas's own alpha
function glazeMood(c, m, seed = 5, T = pageTr()) {
  if (m.kind === 'in') return;
  if (m.kind === 'night') return TH.glazeFor(c, { name: 'night' }, seed, { T });
  const [sx, sy] = m.sun, P = m.kind === 'day' ? [['#ffd890', '#f8dca4', '#a8b8d0'], 0.08, '#f6eccc'] : GL[m.kind];
  atop(c, 'soft-light', m.warm, (g) => { const rg = g.createRadialGradient(sx, sy, 50, sx, sy, 2300); rg.addColorStop(0, P[0][0]); rg.addColorStop(0.55, P[0][1]); rg.addColorStop(1, P[0][2]); BIG(g, rg); }, T);
  atop(c, 'multiply', P[1], (g) => BIG(g, P[2]), T);
}
function glazedSprite(S, m, seed) { const c = cloneC(S.c); glazeMood(c, m, seed, spriteT(S)); grain(c, 0.16, seed); return { ...S, c: to8(c) }; }
function skyOf(g, m, o = {}) {
  if (m.kind === 'night') { LM.paintSky(g, 'night', { moon: o.moon || m.moon, clouds: 2, hz: o.hz, seed: o.seed }); return; }
  FC.paintDaySky(g, m, { clouds: m.kind === 'day' ? 5 : 4, hz: o.hz ?? 620, seed: o.seed ?? 3, sunX: o.sunX ?? m.sun[0], sunY: o.sunY ?? m.sun[1], sun: o.sun });
  if (m.kind !== 'day') { const r = rng((o.seed ?? 3) + 50);
    for (let i = 0; i < 8; i++) { const x = r.range(-M, W + M), y = r.range(90, (o.hz ?? 620) - 140), w = r.range(180, 320), sh = smooth([[x - w, y + 5], [x - w * 0.45, y - 9], [x + w * 0.2, y - 14], [x + w, y], [x + w * 0.4, y + 10], [x - w * 0.45, y + 10]]);
      wash(g, sh, { color: r.pick(m.kind === 'eve' ? ['#f0b0a0', '#f4c0a0', '#eab4a4'] : ['#f6d0a8', '#f2c4a0', '#fadcb4']), opacity: 0.5, seed: 60 + i, bleed: 0.06, layers: 10, edge: 0.15 }); }
    g.fillStyle = vGrad(g, (o.hz ?? 620) - 300, (o.hz ?? 620) + 20, ['rgba(252,196,140,0)', 'rgba(255,210,150,0.55)']); g.fillRect(-M - 20, (o.hz ?? 620) - 300, LW + 40, 340); }
}
function nightStars(g, t, c, L, m, o, R = 34) {
  if (m.kind !== 'night') return;
  LM.nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, [m.moon[0] + (o.moonDrift ?? 0.3) * t, m.moon[1] - (o.moonDrift ?? 0.3) * 0.2 * t], o.moonK ?? 1, o.moonPhase ?? 0.5, R);
}

// night / evening grades for the actor hooks ({ tint, lights: [[x, y, r, colour, a]] }, world coordinates)
export const NIGHT_GRADE = {
  stream_golden: { tint: 'rgba(120,80,30,0.05)', lights: [[1580, 430, 1500, '#ffc878', 0.16]] },
  stream_night: { dim: 'brightness(0.56) saturate(0.5)', tint: 'rgba(30,44,96,0.30)', lights: [[1500, 170, 1300, '#c8d4f4', 0.10], [270, 800, 160, '#ffb060', 0.25]] },
  edge_golden: { tint: 'rgba(120,80,30,0.05)', lights: [[1580, 430, 1500, '#ffc878', 0.18]] },
  meadow_golden: { tint: 'rgba(120,80,30,0.05)', lights: [[1580, 430, 1500, '#ffc878', 0.18]] },
  home_evening: { tint: 'rgba(110,60,20,0.07)', lights: [[1250, 700, 700, '#ffb060', 0.2]] },
  home_night: { tint: 'rgba(36,36,80,0.26)', lights: [[1250, 700, 700, '#ffa850', 0.32], [470, 520, 500, '#c8d4ff', 0.1]] },
  nest_sunset: { tint: 'rgba(120,60,50,0.08)', lights: [[1540, 640, 1300, '#ffb870', 0.26]] },
  nest_night: { dim: 'brightness(0.56) saturate(0.5)', tint: 'rgba(30,44,96,0.30)', lights: [[1560, 190, 1300, '#c8d4f4', 0.12]] },
};
// gradeActors(g, spec, fn): draw fn's actors off-screen, then (spec.dim: a CSS filter that darkens them first, so pale
// fur and feathers really go down to moonlit blue-grey) tint them source-atop and add the soft lights; null = as is
let GRC = null, GRT = null;
export function gradeActors(g, spec, fn) {
  if (!spec) { fn(g); return; }
  const cv = g.canvas; if (!GRC || GRC.width !== cv.width || GRC.height !== cv.height) { GRC = canvas(cv.width, cv.height, false); GRT = canvas(cv.width, cv.height, false); }
  const og = GRC.getContext('2d'); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, GRC.width, GRC.height); og.setTransform(g.getTransform());
  fn(og);
  if (spec.dim) { const tg = GRT.getContext('2d'); tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, GRT.width, GRT.height); tg.filter = spec.dim; tg.drawImage(GRC, 0, 0); tg.filter = 'none';
    og.save(); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, GRC.width, GRC.height); og.drawImage(GRT, 0, 0); og.restore(); }
  og.save(); og.globalCompositeOperation = 'source-atop'; og.fillStyle = spec.tint; og.fillRect(-6000, -4000, 14000, 10000);
  for (const [x, y, r, col, a] of spec.lights || []) { const rg = og.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, rgba(col, a)); rg.addColorStop(0.5, rgba(col, a * 0.45)); rg.addColorStop(1, rgba(col, 0)); og.fillStyle = rg; og.fillRect(x - r, y - r, 2 * r, 2 * r); }
  og.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(GRC, 0, 0); g.restore();
}
const GR = (o, k) => (o.grade !== false ? NIGHT_GRADE[k] || null : null);

// ================================================================ AMBIENT (functions of t, cheap)
// light ripple dashes drifting downstream inside area (dir +1 = to the right); k strength; perspective: longer lower down
export function ripples(g, t, area, n = 30, seed = 7, k = 1, dir = 1, speed = 30, col = '255,255,250', dark = false) {
  if (k <= 0) return;
  const r = rng(seed), wd = area.x1 - area.x0;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const v = r(), y = area.y0 + (area.y1 - area.y0) * v, sp = speed * (0.6 + 0.8 * r()) * (0.5 + v), x = area.x0 + ((r() * wd + dir * t * sp) % wd + wd) % wd;
    const len = (14 + 46 * v) * r.range(0.6, 1.3), a = k * (0.25 + 0.3 * Math.sin(t * (0.8 + r()) + i)) * Math.min(1, Math.min(x - area.x0, area.x1 - x) / 60);
    if (a <= 0.02) continue;
    g.strokeStyle = dark ? `rgba(30,60,80,${a * 0.6})` : `rgba(${col},${a})`; g.lineWidth = 1.2 + 2 * v;
    g.beginPath(); g.moveTo(x - len / 2, y); g.quadraticCurveTo(x, y - 2 - 3 * v, x + len / 2, y); g.stroke();
  }
  g.restore();
}
// glints on the water: little stars of light that wink (area; clip it to the water first)
function sparkles(g, t, area, n = 14, seed = 3, k = 1, s = 1) {
  if (k <= 0) return;
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const x = r.range(area.x0, area.x1) + ((t * 18 * r.range(0.6, 1.4)) % 120), y = r.range(area.y0, area.y1), a = k * Math.pow(Math.max(0, Math.sin(t * (1.5 + r() * 2) + i * 2.3)), 3), z = s * r.range(2, 5);
    if (a < 0.03) continue; g.fillStyle = `rgba(255,252,230,${a})`; g.beginPath(); g.ellipse(x, y, z * 1.6, z * 0.5, 0, 0, TAU); g.fill(); g.fillRect(x - z * 4, y - 0.6 * s, z * 8, 1.2 * s); g.fillRect(x - 0.6 * s, y - z * 2.4, 1.2 * s, z * 4.8); }
  g.restore();
}
// the moon's path on the water: a column of shimmering dashes under (mx), between y0 and y1
export function moonPath(g, t, mx, y0, y1, k = 1, seed = 4) {
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const v = r(), y = lerp(y0, y1, v), w = (16 + 70 * v) * (0.5 + 0.5 * Math.sin(t * (1 + r()) + i)), x = mx + r.gauss(0, 10 + 30 * v) + Math.sin(t * 0.8 + i) * 6;
    g.fillStyle = `rgba(230,236,255,${(0.35 + 0.3 * Math.sin(t * 2 + i * 1.7)) * k})`; g.fillRect(x - w / 2, y, w, 1.6 + 1.5 * v); }
  g.restore();
}
// the stream singing: a few faint notes drifting up and downstream from (x, y)
export function streamSong(g, t, x, y, k = 1, col = '#e8eeff', s = 1) {
  if (k <= 0) return;
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 1.6 * s;
  for (let i = 0; i < 4; i++) { const u = ((t * 0.07 + i / 4) % 1), px = x + u * 260 * s + Math.sin(t * 0.9 + i * 2) * 14 * s, py = y - u * 120 * s, a = Math.sin(u * Math.PI) * 0.45 * k;
    if (a < 0.03) continue; g.globalAlpha = a; g.save(); g.translate(px, py); g.rotate(-0.25); g.beginPath(); g.ellipse(0, 0, 6 * s, 4.4 * s, -0.4, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(5.5 * s, -1 * s); g.lineTo(5.5 * s, -22 * s); if (i % 2) g.lineTo(14 * s, -17 * s); g.stroke(); g.restore(); }
  g.restore();
}

// ================================================================ 1. STREAM (wide)
const SB = { far: (x) => 632 + 9 * Math.sin(x * 0.004 + 1) - (x - 960) * 0.016, near: (x) => 752 + 10 * Math.sin(x * 0.0035 + 2) - (x - 960) * 0.022 };
const TRUNK = [[300, 842], [312, 724], [338, 604], [380, 486], [424, 376], [452, 266], [466, 156], [470, 46], [466, -96]];
const LOWB = [[392, 520], [500, 488], [620, 464], [740, 450], [860, 442], [980, 438], [1090, 428], [1180, 410]];
const NESTB = [[440, 352], [540, 302], [640, 264], [740, 240], [840, 228], [920, 226]];
const branchW = (pts, w0, w1) => (x) => { const u = clamp((x - pts[0][0]) / (pts[pts.length - 1][0] - pts[0][0])); return lerp(w0, w1, u); };
const lowW = branchW(LOWB, 62, 12), nestW = branchW(NESTB, 46, 10);
const lowTop = (x) => lineY(LOWB, x) - lowW(x) * 0.42;
const nestTop = (x) => lineY(NESTB, x) - nestW(x) * 0.42;
const FOXP = smooth([[2060, 884], [1800, 876], [1560, 870], [1380, 866], [1220, 860], [1100, 852]], false, 6);
export const STREAM = {
  drift: 1,
  dove: { x: 800, y: lowTop(800), s: 0.65, face: -1 },
  pluck: { x: 912, y: 344 },
  nest: { x: 690, y: nestTop(690) + 4, s: 0.62 },
  fox: { x: 1380, y: 866, s: 0.72, face: 1 },
  foxPath: (u) => { const n = FOXP.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return { x: lerp(FOXP[i][0], FOXP[i + 1][0], k), y: lerp(FOXP[i][1], FOXP[i + 1][1], k) }; },
  pebble: { x: 1082, y: SB.near(1082) + 8 },
  leafLand: { x: 1040, y: SB.near(1040) - 26 },
  bank: { x: 1150, y: SB.near(1150) + 4 },
  lowBranchY: lowTop,
  water: { top: SB.far, bot: SB.near },
  window: { x: 254, y: 808, r: 9 }, door: { x: 340, y: 818, w: 15, h: 21 },
  moon: { x: 1500, y: 170 },
  view: { wide: { cx: 960, cy: 540, z: 1 }, dove: { cx: 900, cy: 520, z: 1.9 }, meadow: { cx: 1090, cy: 600, z: 1.32 }, nest: { cx: 700, cy: 230, z: 2.2 },
    roots: { cx: 330, cy: 760, z: 3 }, goodnight: { cx: 900, cy: 520, z: 1.06 } },
};
const PAR = { sky: 0.15, far: 0.4, mid: 0.75, near: 1, front: 1.2 };
function streamFar(g) {
  const r = rng(3001);
  hillBand(g, hillLine(-M - 40, W + M + 40, 520, 80, 3, 40), H + MY, ['#9cb0c4', '#a8bccc', '#94aabe', '#b0c0cc'], 3002, { inkA: 0.2, base: 0.85 });
  const h2 = hillLine(-M - 40, W + M + 40, 572, 50, 9, 40);
  hillBand(g, h2, H + MY, ['#a6bc90', '#b2c69a', '#9cb488', '#bccc9c'], 3003, { inkA: 0.25, base: 0.9 });
  for (let k = 0; k < 18; k++) { const x = r.range(-M, W + M), y = LM.yOn(h2, x) + r.range(8, 30); roundTree(g, x, y, r.range(16, 30), 3010 + k, { inkA: 0.3, haze: 0.45, hazeCol: '#c8d4d0' }); }
  hedge(g, 1150, W + M + 40, 600, 32, 3030, { inkA: 0.3, haze: 0.35, hazeCol: '#cfd8cc' });
}
function streamMid(g) {
  const r = rng(3100), xs = []; for (let x = -M - 40; x <= W + M + 40; x += 30) xs.push(x);
  const fb = xs.map((x) => [x, SB.far(x)]), nb = xs.map((x) => [x, SB.near(x)]);
  // the far bank's meadow, with hedgerows, a few trees and drifts of flowers
  const mt = hillLine(-M - 40, W + M + 40, 600, 18, 7, 40);
  const msh = mt.concat(fb.slice().reverse());
  brushW(g, msh, ['#a8c47c', '#9cbc70', '#b4cc84', '#c4d08c'], { seed: 3101, count: 160, width: [14, 40], len: [60, 220], alpha: [0.16, 0.3], base: 0.92, under: true, angle: () => r.gauss(-0.02, 0.04) });
  hedge(g, -M - 40, 760, 606, 44, 3102, { inkA: 0.35, haze: 0.18, hazeCol: '#d8e0d0' });
  for (const [x, R] of [[1250, 44], [1330, 34], [1700, 52]]) roundTree(g, x, 612, R, 3103 + x, { inkA: 0.4, haze: 0.15, hazeCol: '#d8e0d0' });
  g.save(); path(g, msh); g.clip(); for (let k = 0; k < 220; k++) { const x = r.range(-M, W + M), y = r.range(600, 640); g.fillStyle = rgba(r.pick(['#f8f4e8', '#f6e070', '#f0c8d8', '#fffaf0']), 0.8); g.beginPath(); g.arc(x, y, r.range(1, 2.2), 0, TAU); g.fill(); } g.restore();
  // the water: a sky-blue band with the far bank's green reflected under it, brushed and rippled
  const wsh = fb.concat(nb.slice().reverse());
  g.fillStyle = vGrad(g, 610, 770, ['#7ea4ac', '#9cc0cc', '#b8d6e2', '#a6c8d6']); path(g, wsh); g.fill();
  brushW(g, wsh, ['#a8cad8', '#bcd8e4', '#92b8c8', '#c8e0ea'], { seed: 3110, count: 120, width: [6, 16], len: [80, 300], alpha: [0.18, 0.4], base: 0.1, angle: () => r.gauss(0.01, 0.02) });
  g.save(); path(g, wsh); g.clip();
  g.filter = `blur(${6 * RES}px)`; g.fillStyle = 'rgba(70,104,72,0.45)'; g.beginPath(); for (const [x, y] of fb) g.lineTo(x, y + 14); for (let i = fb.length - 1; i >= 0; i--) g.lineTo(fb[i][0], fb[i][1] - 4); g.fill();
  for (let k = 0; k < 16; k++) { const x = r.range(-M, 800); g.fillStyle = 'rgba(60,92,60,0.35)'; g.beginPath(); g.ellipse(x, SB.far(x) + 18, r.range(20, 40), r.range(10, 16), 0, 0, TAU); g.fill(); }
  g.filter = 'none';
  for (let k = 0; k < 90; k++) { const x = r.range(-M, W + M), y = r.range(SB.far(x) + 14, SB.near(x) - 4), v = (y - SB.far(x)) / (SB.near(x) - SB.far(x)), len = 16 + 40 * v;
    penLine(g, [[x - len / 2, y], [x, y - 2], [x + len / 2, y]], { color: k % 3 ? '#f4faff' : '#4a7a8a', w: 1 + v, alpha: k % 3 ? 0.5 : 0.35, seed: 3120 + k }); }
  g.restore();
  // stones in the water with little white rushes of foam
  for (const [x, w, h] of [[560, 40, 18], [612, 26, 12], [860, 34, 15], [1300, 44, 18], [1352, 24, 11], [1620, 36, 15], [140, 30, 13]]) {
    const y = lerp(SB.far(x), SB.near(x), 0.55); stone(g, x, y, w, h, '#b0a898', 3130 + x, { lw: 1, inkA: 0.55 });
    g.save(); g.globalAlpha = 0.85; for (let q = 0; q < 3; q++) penLine(g, [[x - w * 0.7 - q * 6, y + h * 0.2 + q * 3], [x - w * 0.2, y + h * 0.5 + q * 2], [x + w * 0.4 + q * 4, y + h * 0.45 + q * 3]], { color: '#ffffff', w: 2 - q * 0.4, alpha: 0.8 - q * 0.2, seed: 3140 + q + x }); g.restore(); }
  // the far bank's lip: a grassy fringe, a few reeds
  penLine(g, fb, { w: 1.6, alpha: 0.5, seed: 3150 });
  for (let x = -M; x < W + M; x += 22) grassFlicks(g, x, SB.far(x) + 3, r.range(10, 24), { seed: 3160 + x, n: 5, colors: ['#6a8a46', '#7a9a50', '#5a7a3e'], inkA: 0.35 });
  for (const x of [1480, 1500, 1520, 180, 200]) LM.grassStalk(g, x, SB.far(x) + 4, 60, r.gauss(0, 0.06), 1, '#6a8048', '#8a6a3a', 0.9);
}
// the big leaning tree: roots, trunk, the low branch out over the water, the nest branch, the crown
function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const CROWN = smooth([[-170, 380], [-160, 150], [-70, -30], [80, -110], [400, -120], [700, -110], [900, -70], [1010, 0], [1050, 90], [1020, 180], [950, 248], [870, 284], [760, 292], [620, 316], [480, 352], [300, 384], [100, 400]], true, 6);
const NESTAT = [690, 200];
function leafSpray(g, pts, n, seed, cols, s = 1) {
  // leaves on short stalks along a twig, alternating sides (never a lollipop clump)
  const r = rng(seed), sp = smooth(pts, false, 6);
  penLine(g, sp, { color: '#5a4a3a', w: 4 * s, alpha: 0.85, weight: (u) => 1 - u * 0.75 });
  for (let k = 0; k < n; k++) { if (r() < 0.38) continue; const u = clamp(0.2 + 0.8 * k / n + r.gauss(0, 0.04)), i = Math.min(sp.length - 2, Math.floor(u * (sp.length - 1))), [x, y] = sp[i], [x2, y2] = sp[i + 1], a = Math.atan2(y2 - y, x2 - x) + (r() < 0.5 ? 1 : -1) * r.range(0.35, 1.3) + r.gauss(0, 0.2), c = r.pick(cols);
    g.strokeStyle = rgba('#4a5a32', 0.7); g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s); g.stroke();
    FC.leaf(g, x + Math.cos(a) * 5 * s, y + Math.sin(a) * 5 * s, r.range(19, 27) * s, a, rgba(shade(c, r.range(0, 0.15)), 0.97), rgba(shade(c, 0.3), 0.85)); }
  const e = sp[sp.length - 1], q = sp[sp.length - 2]; FC.leaf(g, e[0], e[1], 20 * s, Math.atan2(e[1] - q[1], e[0] - q[0]), rgba(SP_LEAF[1], 0.97), rgba(shade(SP_LEAF[1], 0.22), 0.85));
}
function streamTree(g) {
  const r = rng(3300), cols = SP_LEAF;
  // the crown: a dark inner mass (so it never shows holes), shaded clumps filling it, the limbs, then lit clumps
  { const cx = 450, cy = 140, inner = CROWN.map(([x, y]) => [cx + (x - cx) * 0.86, cy + (y - cy) * 0.82]); g.save(); g.filter = `blur(${10 * RES}px)`; g.fillStyle = '#3e5c30'; path(g, inner); g.fill(); g.restore(); }
  const back = []; for (let y = -100; y < 400; y += 70) for (let x = -170; x < 1090; x += 80) { const px = x + r.gauss(0, 26) + (y % 140 ? 40 : 0), py = y + r.gauss(0, 18); if (inPoly(CROWN, px, py)) back.push([px, py, r.range(66, 96)]); }
  back.forEach(([x, y, R], i) => leafClump(g, x, y, R, 3301 + i, { dark: 0.34, cols }));
  bough(g, [[456, 250], [380, 180], [280, 120], [160, 80], [40, 60], [-80, 40]], 50, 10, 3320, { knots: 0 });
  bough(g, [[466, 120], [560, 60], [660, 16], [780, -16], [900, -20]], 44, 10, 3321, { knots: 0 });
  bough(g, [[462, 170], [400, 60], [340, -40]], 34, 8, 3323, { knots: 0 });
  bough(g, NESTB, 46, 10, 3322, { knots: 1 });
  // roots and the trunk
  for (const [pts, w0] of [[[[296, 806], [220, 826], [150, 838], [80, 842]], 64], [[[330, 812], [410, 830], [490, 840]], 52], [[[262, 820], [236, 846]], 36]]) bough(g, pts, w0, 8, 3330 + w0, { knots: 0, lichen: 0.6 });
  bough(g, LOWB, 62, 12, 3350, { knots: 1 });
  bough(g, TRUNK, 176, 80, 3340, { knots: 3, lichen: 2.2 });
  // lit clumps over the limbs (the nest keeps its gap), and leaves hanging from the crown's lower edge
  const front = []; for (let y = -80; y < 380; y += 96) for (let x = -150; x < 1080; x += 104) { const px = x + r.gauss(0, 24), py = y + r.gauss(0, 20);
    if (!inPoly(CROWN, px, py + 30) || Math.hypot(px - NESTAT[0], (py - NESTAT[1]) * 1.3) < 150 || r() < 0.22) continue; front.push([px, py, r.range(54, 80)]); }
  front.sort((p, q) => p[1] - q[1]).forEach(([x, y, R], i) => leafClump(g, x, y, R, 3400 + i, { cols, lightX: 0.45 }));
  // a broken, bumpy outer edge: smaller clumps pushed out round the rim (never a cut-out silhouette)
  for (let i = 0; i < CROWN.length; i += 2) { const [x, y] = CROWN[i]; if (x < -120 || y < -60) continue; const d = Math.hypot(x - 450, y - 140), ox = (x - 450) / d, oy = (y - 140) / d, k = r.range(-10, 34);
    if (r() < 0.75) leafClump(g, x + ox * k + r.gauss(0, 14), y + oy * k * 0.6 + r.gauss(0, 10), r.range(36, 62), 3480 + i, { cols, lightX: 0.45, dark: x > 700 ? 0.05 : 0.2 }); }
  for (let i = 0; i < CROWN.length; i += 3) { const [x, y] = CROWN[i]; if (y < 240 || x < -100) continue; for (let k = 0; k < 5; k++) FC.leaf(g, x + r.gauss(0, 30), y + r.range(-10, 22), r.range(13, 18), Math.PI / 2 + r.gauss(0, 0.5), rgba(r.pick(cols), 0.95), rgba(shade(r.pick(cols), 0.25), 0.8)); }
  // the low branch out over the water: leafy sprays along its outer half, a leafy twig in front of Dulcie to pluck from
  leafSpray(g, [[990, 436], [1040, 400], [1080, 372]], 12, 3361, cols);
  leafSpray(g, [[1120, 420], [1180, 444], [1230, 474]], 11, 3362, cols);
  leafSpray(g, [[1170, 412], [1230, 392], [1290, 386]], 11, 3363, cols);
  leafSpray(g, [[1060, 430], [1090, 462], [1100, 496]], 6, 3364, cols);
  leafSpray(g, [[620, 462], [600, 420], [606, 390]], 6, 3365, cols);
  leafSpray(g, [[880, 440], [896, 392], [912, 344]], 11, 3366, cols, 1.05);
  for (let k = 0; k < 16; k++) { const x = r.range(560, 1170), y = lineY(LOWB, x) + r.gauss(0, 6); FC.leaf(g, x, y, r.range(13, 18), (r() < 0.5 ? -1 : 1) * r.range(0.8, 2.2), rgba(r.pick(cols), 0.95), rgba(shade(r.pick(cols), 0.25), 0.8)); }
  // the root window and the little round door (dark glass: lit live)
  const W0 = STREAM.window, D0 = STREAM.door;
  solid(g, ellipse(W0.x, W0.y, W0.r + 3, W0.r + 3, 16), '#c8a878', 3370, { layers: 3 }); solid(g, ellipse(W0.x, W0.y, W0.r, W0.r, 16), '#3a3a48', 3371, { layers: 3 });
  const dr = smooth([[D0.x - D0.w / 2, D0.y], [D0.x - D0.w / 2, D0.y - D0.h * 0.6], [D0.x, D0.y - D0.h], [D0.x + D0.w / 2, D0.y - D0.h * 0.6], [D0.x + D0.w / 2, D0.y]], true, 4);
  solid(g, dr, '#8a5a34', 3372, { layers: 3 }); outline(g, dr, { w: 1 }); g.fillStyle = '#e8c060'; g.beginPath(); g.arc(D0.x + 4, D0.y - 8, 1.4, 0, TAU); g.fill();
  for (const x of [236, 300, 372]) mossPatch(g, x, 838, 30, 8, 3380 + x);
}
function streamNear(g) {
  const r = rng(3200), xs = []; for (let x = -M - 40; x <= W + M + 40; x += 30) xs.push(x);
  const nb = xs.map((x) => [x, SB.near(x)]), ground = nb.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  brushW(g, ground, ['#8aa85a', '#7e9c52', '#96b062', '#a4b86a', '#9aac60'], { seed: 3201, count: 340, width: [16, 50], len: [60, 260], alpha: [0.18, 0.34], base: 0.95, under: true, angle: () => r.gauss(-0.02, 0.06) });
  g.save(); path(g, ground); g.clip(); pool(g, 200, 1080, 900, 260, '#4e6a34', 0.3); pool(g, 1700, 1100, 800, 260, '#4e6a34', 0.25); pool(g, 900, 820, 700, 70, '#d8e0a0', 0.25);
  // the wet edge and the mossy lip along the water
  g.fillStyle = 'rgba(70,84,56,0.45)'; g.beginPath(); for (const [x, y] of nb) g.lineTo(x, y + 2); for (let i = nb.length - 1; i >= 0; i--) g.lineTo(nb[i][0], nb[i][1] + 10); g.fill(); g.restore();
  for (let x = -M; x < W + M; x += r.range(28, 60)) mossPatch(g, x, SB.near(x) + 12, r.range(24, 50), r.range(8, 14), 3210 + Math.round(x));
  penLine(g, nb, { w: 1.8, alpha: 0.6, seed: 3202 });
  // pebbles at the water's edge (Pip's round pebble among them) and down the bank
  for (const [x, w, h, dy] of [[960, 30, 14, 10], [1010, 22, 11, 14], [1082, 30, 20, 6], [1130, 20, 10, 16], [1180, 34, 15, 12], [720, 26, 12, 12], [560, 22, 10, 14], [1460, 28, 12, 12]]) stone(g, x, SB.near(x) + dy, w, h, x === 1082 ? '#cfc6b6' : '#bdb4a4', 3220 + x, { lw: 1, inkA: 0.55 });
  // drifts of clover, daisies, buttercups; bigger toward us; the fox's trail through the long grass on the right
  for (let k = 0; k < 150; k++) { const x = r.range(-M, W + M), y = r.range(SB.near(x) + 22, 1060), d = clamp((y - 760) / 300); if (x < 520 && y < 860) continue;
    const kind = k % 5; if (kind < 2) TH.clover(g, x, y, 0.5 + d * 0.9, 3230 + k, k % 7 === 0 ? 1 : 0, 6); else if (kind < 4) daisy(g, x, y, 3 + d * 5, 1, r.gauss(0, 0.2), 6 + d * 14); else LM.flowerAt(g, x, y, 0.6 + d, r.pick([0, 1, 2]), 3240 + k); }
  for (let k = 0; k < 220; k++) { const x = r.range(-M, W + M), y = r.range(SB.near(x) + 16, 1110), d = clamp((y - 760) / 300); grassFlicks(g, x, y, 12 + d * 40, { seed: 3260 + k, n: 7, colors: BLADE, inkA: 0.3 + 0.15 * d }); }
  g.save(); path(g, ground); g.clip(); for (let k = 0; k < 14; k++) { const x = r.range(-M, W + M), y = r.range(800, 1060); pool(g, x, y, r.range(120, 260), r.range(20, 40), k % 2 ? '#5a7a3a' : '#c8d890', 0.22); } g.restore();
  ink(g, FOXP.map(([x, y]) => [x, y + 10]), { width: 1, alpha: 0.18, gaps: 2, seed: 3203 });
  streamTree(g);
  // a shadow under the tree on the bank
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${18 * RES}px)`; g.fillStyle = 'rgba(70,90,50,0.35)'; g.beginPath(); g.ellipse(360, 850, 300, 30, 0, 0, TAU); g.fill(); g.restore();
}
// the long grass in front (the fox path), and a few tufts on the left corner
function streamFront(g) {
  const r = rng(3500);
  { const topY = (x) => 812 + 14 * Math.sin(x * 0.02) + 230 * Math.pow(clamp((1140 - x) / 300), 1.6), top = []; for (let x = 840; x <= W + M + 40; x += 14) top.push([x, topY(x) + r.range(-12, 12)]);
    const sh = top.concat([[W + M + 40, H + MY + 20], [840, H + MY + 20]]);
    brushW(g, sh, ['#7e9c4e', '#6e8e44', '#8aa858', '#5e7e3e'], { seed: 3504, count: 160, width: [12, 36], len: [40, 140], alpha: [0.25, 0.45], base: 0.97, under: true, angle: () => -Math.PI / 2 + r.gauss(0, 0.3) });
    g.save(); path(g, sh); g.clip(); pool(g, 1500, 1000, 700, 160, '#4e6a34', 0.3); g.restore();
    for (let x = 850; x < W + M; x += 9) grassFlicks(g, x, Math.max(846, topY(x) + 34) + r.range(-8, 14), r.range(50, 100), { seed: 3505 + x, n: 5, colors: ['#7e9c4e', '#8aa858', '#6a8a42', '#9cb460'], inkA: 0.35 }); }
  const GC = { cols: ['#7e9c4e', '#8aa858', '#6a8a42', '#9cb460', '#a8b868'], heads: ['#b8b878', '#c8c088', '#a8aa70'] };
  LM.tallGrass(g, 1060, W + M + 40, 912, 230, 130, 3501, { sc: 1.35, ...GC });
  LM.tallGrass(g, 1180, W + M + 40, 950, 200, 80, 3502, { sc: 1.6, ...GC });
  for (let k = 0; k < 40; k++) { const x = r.range(1080, W + M), y = r.range(890, 960); grassFlicks(g, x, y, r.range(60, 130), { seed: 3510 + k, n: 9, colors: ['#7e9c4e', '#8aa858', '#a4b468', '#c4b878'], inkA: 0.4 }); }
  for (const x of [1240, 1480, 1700, 1880]) LM.flowerAt(g, x, 930, 1.6, 2, 3530 + x);
  LM.tallGrass(g, -M - 40, 160, 1000, 150, 30, 3503, { sc: 1.4, ...GC });
}
const SLAY = {}; let SBASE = null;
export function streamLayers(mood = 'bright') {
  const m = MD(['morning', 'bright', 'golden', 'night'].includes(mood) ? mood : 'bright'); if (SLAY[m.name]) return SLAY[m.name];
  if (!SBASE) SBASE = { far: tm('stream-far', () => hlayer(streamFar)), mid: tm('stream-mid', () => hlayer(streamMid)), near: tm('stream-near', () => hlayer(streamNear)), front: tm('stream-front', () => hlayer(streamFront)) };
  const night = m.kind === 'night';
  const sky = tm('stream-sky', () => hlayer((g) => skyOf(g, m, { hz: 600, seed: 3601, moon: [STREAM.moon.x, STREAM.moon.y] })));
  const L = { m };
  for (const k of ['far', 'mid', 'near', 'front']) { L[k] = cloneC(SBASE[k]); tm('stream-glaze', () => glazeMood(L[k], m, 3610 + k.length)); }
  TH.hazeBand(L.far, m, 420, 640, night ? 0.8 : 1.5); TH.hazeBand(L.mid, m, 560, 660, 0.7);
  // the light: the water takes the sky's colour; golden rims; at night the moon on the water and the root window's warm spill
  lightPass(L.mid, (g) => { g.save(); g.globalCompositeOperation = 'screen'; const wsh = []; for (let x = -M - 40; x <= W + M + 40; x += 30) wsh.push([x, SB.far(x) + 10]); for (let x = W + M + 40; x >= -M - 40; x -= 30) wsh.push([x, SB.near(x)]);
    path(g, wsh); g.clip(); g.fillStyle = rgba(m.waterSky, night ? 0.25 : 0.35); g.fillRect(-M, 600, LW, 200); if (!night) pool(g, m.sun[0], 700, 600, 60, m.light, 0.35); g.restore(); });
  lightPass(L.near, (g) => { g.save(); g.globalCompositeOperation = 'screen';
    if (night) { pool(g, STREAM.window.x + 30, 830, 110, 30, '#ffb060', 0.45); pool(g, 1200, 900, 900, 160, '#7a90c8', 0.2); }
    else { pool(g, m.sun[0] > 960 ? 1300 : 500, 860, 900, 140, m.light, m.kind === 'gold' ? 0.3 : 0.2); if (m.kind === 'gold') { pool(g, 700, 300, 500, 200, m.glow, 0.25); pool(g, 470, 500, 60, 300, '#ffd090', 0.3); } }
    g.restore(); });
  L.skyMask = maskOf(L.far, L.mid, L.near);
  for (const k of ['far', 'mid', 'near', 'front']) L[k] = finishC(L[k], 3620 + k.length);
  L.sky = finishC(sky, 3630);
  return (SLAY[m.name] = L);
}
const drawPar = (g, c, img, p, camX) => { cam(g, c, 1); g.translate(-camX * p, 0); g.drawImage(img, -M, -MY, LW, LH); };
// o.clearing {x0, x1, y} (world): the long front grass is parted there above y (a soft-edged gap: the trodden fox path), so
// an actor standing in it reads from that line up (y = his paws + a little: all of him; y = his knees: hidden to the knees)
let FRC = null;
function frontCleared(g, c, img, camX, cl) {
  const cv = g.canvas; if (!FRC || FRC.width !== cv.width || FRC.height !== cv.height) FRC = canvas(cv.width, cv.height, false);
  const fg = FRC.getContext('2d'); fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, FRC.width, FRC.height);
  drawPar(fg, c, img, PAR.front, camX);
  cam(fg, c, 1); fg.translate(-camX, 0);
  fg.save(); fg.globalCompositeOperation = 'destination-out'; fg.filter = `blur(${Math.round(16 * c.z)}px)`; fg.fillStyle = '#000';
  for (const q of [].concat(cl)) { fg.beginPath(); fg.ellipse((q.x0 + q.x1) / 2, q.y - 30, (q.x1 - q.x0) / 2, 40, 0, 0, TAU); fg.rect(q.x0, q.y - 1400, q.x1 - q.x0, 1370); fg.fill(); }
  fg.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FRC, 0, 0); g.restore();
}
function waterClip(g) { g.beginPath(); for (let x = -M - 40; x <= W + M + 40; x += 30) g.lineTo(x, SB.far(x) + 6); for (let x = W + M + 40; x >= -M - 40; x -= 30) g.lineTo(x, SB.near(x) - 2); g.closePath(); g.clip(); }
export function drawStream(g, t, c, mood = 'bright', o = {}) {
  const L = streamLayers(mood), m = L.m, night = m.kind === 'night', amb = o.ambient !== false, camX = o.camX || 0, wind = o.windAmt ?? null;
  const G = GR(o, night ? 'stream_night' : m.kind === 'gold' ? 'stream_golden' : null);
  drawPar(g, c, L.sky, PAR.sky, camX);
  if (night) nightStars(g, t, c, L, m, o, 30);
  drawPar(g, c, L.far, PAR.far, camX);
  if (night && amb) { cam(g, c, 1); g.translate(-camX * PAR.far, 0); LM.mist(g, t, 0.45, 600); }
  drawPar(g, c, L.mid, PAR.mid, camX);
  // the live water: ripples drifting downstream, glints, the moon's path
  if (amb) { g.save(); waterClip(g); const A = { x0: -M, x1: W + M, y0: 620, y1: 770 };
    if (night) { moonPath(g, t, STREAM.moon.x + 0.3 * t, 640, 760, 0.9); ripples(g, t, A, 30, 3701, 0.5, 1, 24, '200,214,250'); }
    else { ripples(g, t, A, 46, 3701, 0.9, 1, 30); ripples(g, t, A, 24, 3702, 0.7, 1, 30, '', true); LM.waterGlints(g, t, A, 22, 3703); sparkles(g, t, A, 12, 3704, m.kind === 'gold' ? 1 : 0.8); }
    g.restore(); }
  drawPar(g, c, L.near, PAR.near, camX);
  cam(g, c, 1); g.translate(-camX, 0);
  // the root window and door glow (golden: just lit; night: warm and breathing)
  const wk = o.window ?? (night ? 1 : m.kind === 'gold' ? 0.7 : 0);
  if (wk > 0) { const W0 = STREAM.window, f = flicker(t, 3); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${180 + 30 * f},90,${0.8 * wk * f})`; g.beginPath(); g.arc(W0.x, W0.y, W0.r, 0, TAU); g.fill(); g.restore();
    glow(g, W0.x, W0.y, 40, 32, '#ffb050', 0.3 * wk * f); g.strokeStyle = 'rgba(232,210,170,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(W0.x - W0.r, W0.y); g.lineTo(W0.x + W0.r, W0.y); g.moveTo(W0.x, W0.y - W0.r); g.lineTo(W0.x, W0.y + W0.r); g.stroke(); }
  gradeActors(g, G, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (o.clearing) frontCleared(g, c, L.front, camX, o.clearing); else drawPar(g, c, L.front, PAR.front, camX);
  cam(g, c, 1); g.translate(-camX, 0);
  if (amb) {
    if (night) { glowFlies(g, t, 22, { x0: -50, x1: 1950, y0: 560, y1: 1000 }, 3710, 1); if ((o.notes ?? 1) > 0) streamSong(g, t, 760, 690, o.notes ?? 1); }
    else {
      butterflies(g, t, o.butterflies ?? 2, { x0: 1000, x1: 1850, y0: 560, y1: 820 }, 3711, 1, 1);
      bees(g, t, [[1500, 820], [700, 900]], 60, 3712, 1, 1);
      sunMotes(g, t, m.kind === 'gold' ? 34 : 18, { x0: 200, x1: 1800, y0: 200, y1: 860 }, 3713, 0.8);
      dandelionSeeds(g, t, 4, { x0: 0, x1: 1900, y0: 200, y1: 700 }, 3714, 0.8);
      if (wind) LM.driftLeaves(g, t, 3, { x0: 300, x1: 1400, y0: 100, y1: 700 }, 3715, wind, 'dusk');
    }
  }
  if (o.after) o.after(g);
}

// ================================================================ 2. EDGE (ant scale: the water's edge)
const EWL = 694;
const PEB = { cx: 640, cy: 660, rx: 330, ry: 180 };
const SHORE = smooth([[952, EWL], [936, 744], [902, 800], [884, 858], [836, 918], [800, 990], [744, 1050], [716, 1150]], false, 6);
const pebShape = () => { const pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, k = 1 + 0.03 * Math.sin(a * 3 + 1) - 0.05 * Math.max(0, Math.sin(a)); pts.push([PEB.cx + Math.cos(a) * PEB.rx * k, PEB.cy + Math.sin(a) * PEB.ry * k * (Math.sin(a) > 0 ? 0.8 : 1)]); } return smooth(pts, true, 2); };
const PEBSH = pebShape();
// the edge set's current: +1 flows to the RIGHT (as painted), -1 to the LEFT (setEdgeFlow: the waves, ripples and glints all follow)
let EFLOW = 1;
export function setEdgeFlow(d) { EFLOW = d < 0 ? -1 : 1; EDGE.drift = EFLOW; }
export function edgeWaterY(x, t) { t *= EFLOW; return EWL + 5 * Math.sin(x * 0.011 - t * 1.7) + 3 * Math.sin(x * 0.027 - t * 2.9 + 1.3) + 1.4 * Math.sin(x * 0.06 - t * 4.1 + 0.4); }
const ANTE = 0.9;
export const EDGE = {
  s: ANTE, drift: 1, flow: 34, leafS: 4.2,
  waterY: edgeWaterY,
  bob: (x, t) => { const y = edgeWaterY(x, t), d = edgeWaterY(x + 6, t) - edgeWaterY(x - 6, t); return { x, y, a: Math.atan2(d, 12) }; },
  swimRoot: (x, t, s = ANTE) => { const b = EDGE.bob(x, t); return { x, y: b.y + 54 * s, a: b.a }; },
  leafAt: (x, t, s = EDGE.leafS) => { const b = EDGE.bob(x, t); return { x: x - 39 * s * Math.cos(b.a), y: b.y - 3 - 39 * s * Math.sin(b.a), rot: -Math.PI / 2 + b.a, s, flat: 0.75, deck: b.y - 8 }; },
  pebbleTop: (x) => { const u = (x - PEB.cx) / PEB.rx; return PEB.cy - PEB.ry * Math.sqrt(Math.max(0, 1 - u * u)); },
  lean: { x: 900, y: 0, s: ANTE }, stand: { x: 700, y: 0, s: ANTE },
  swim: { x: 1160, s: ANTE }, leafLand: { x: 1420 }, bank: { x: 990, y: EWL },
  view: { wide: { cx: 960, cy: 540, z: 1 }, lean: { cx: 900, cy: 560, z: 1.4 }, swim: { cx: 1200, cy: 640, z: 1.3 } },
};
EDGE.lean.y = EDGE.pebbleTop(EDGE.lean.x) + 4; EDGE.stand.y = EDGE.pebbleTop(EDGE.stand.x) + 4;
function edgeBack(g) {
  const r = rng(4001), hz = '#dfe8d8';
  // the far bank: hazy giant blades, clover and flower heads across the water
  const fb = []; for (let x = -M - 40; x <= W + M + 40; x += 40) fb.push([x, 470 + 8 * Math.sin(x * 0.006 + 2)]);
  brushW(g, fb.concat([[W + M + 40, 560], [-M - 40, 560]]), ['#a8c494', '#b4cc9c', '#9cbc8c'], { seed: 4002, count: 100, width: [20, 50], len: [80, 260], alpha: [0.14, 0.28], base: 0.8 });
  g.save(); g.filter = `blur(${8 * RES}px)`; for (let k = 0; k < 26; k++) { g.fillStyle = rgba(r.pick(['#b2cca0', '#c6d8aa', '#f4ecb0', '#f8f0e4', '#e8c8d8']), r.range(0.35, 0.6)); g.beginPath(); g.ellipse(r.range(-M, W + M), r.range(320, 470), r.range(40, 140), r.range(30, 70), 0, 0, TAU); g.fill(); } g.restore();
  for (let k = 0; k < 40; k++) { const x = r.range(-M, W + M); blade(g, x, 476, r.range(200, 520), r.range(12, 26), 4010 + k, { haze: r.range(0.55, 0.75), hazeCol: hz, arch: r.gauss(0, 0.6) }); }
  for (const [x, h, R] of [[1260, 240, 70], [1690, 300, 80], [420, 200, 60]]) { g.save(); g.globalAlpha = 0.55; cloverBig(g, x, 478, h, R, 4060 + x); g.restore(); }
  for (const x of [880, 1500]) { g.save(); g.globalAlpha = 0.6; daisy(g, x, 300, 46, 1, 0.1, 170); g.restore(); }
  // the back water: the far bank reflected (soft green streaks), sky light lower down, rippled; finer far away
  const ws = [[-M - 40, 474], ...fb.map(([x, y]) => [x, y + 2]), [W + M + 40, 474], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]];
  g.fillStyle = vGrad(g, 470, 1100, ['#7a9e8a', '#8cb2b6', '#a8cad8', '#8ab4c8', '#6e9cb4']); path(g, ws); g.fill();
  g.save(); path(g, ws); g.clip();
  g.filter = `blur(${5 * RES}px)`; for (let k = 0; k < 70; k++) { const x = r.range(-M, W + M); g.fillStyle = rgba(r.pick(['#6a8e62', '#7a9a6a', '#5e8458', '#a4b88a']), 0.4); g.fillRect(x, 478, r.range(8, 22), r.range(30, 120)); } g.filter = 'none';
  brushW(g, ws, ['#a8cad8', '#bcd8e4', '#92b8c8', '#c8e0ea'], { seed: 4003, count: 160, width: [4, 14], len: [80, 360], alpha: [0.16, 0.36], base: 0.08, angle: () => r.gauss(0, 0.015) });
  for (let k = 0; k < 160; k++) { const y = lerp(480, 1100, Math.pow(r(), 1.4)), v = (y - 480) / 620, x = r.range(-M, W + M), len = 20 + 120 * v;
    penLine(g, [[x - len / 2, y], [x, y - 1 - 3 * v], [x + len / 2, y]], { color: k % 3 ? '#f0f8fc' : '#3e6c80', w: 0.8 + 2.4 * v, alpha: k % 3 ? 0.45 : 0.3, seed: 4020 + k }); }
  g.restore();
  penLine(g, fb, { w: 1.4, alpha: 0.35, seed: 4004 });
}
function edgeNear(g) {
  const r = rng(4100);
  // our bank: moss and earth from the left, down to the shore line; giant blades, clover, a daisy behind the pebble
  const top = smooth([[-M - 40, 556], [60, 566], [220, 590], [380, 640], [560, 690], [760, 704], [952, EWL + 4]], false, 6);
  const bank = top.concat(SHORE.slice(1), [[-M - 40, H + MY + 20]]);
  for (let k = 0; k < 16; k++) { const x = r.range(-M, 420); blade(g, x, LM.yOn(top, Math.max(-M, x)) + 30, r.range(380, 760), r.range(26, 44), 4110 + k, { arch: r.gauss(0.2, 0.5), haze: 0.12, hazeCol: '#dfe8d8' }); }
  cloverBig(g, 250, 600, 330, 120, 4150); cloverBig(g, 470, 660, 250, 96, 4151); daisy(g, 120, 330, 56, 1, -0.1, 250);
  groundIn(g, bank, 'summer', 4101, [-M, 540, 960, H + MY], { count: 260, crumbs: 200, hatch: 1200 });
  g.save(); path(g, bank); g.clip(); pool(g, 300, 1060, 600, 200, '#4e6a34', 0.35); g.fillStyle = 'rgba(60,70,48,0.4)'; g.filter = `blur(${6 * RES}px)`; path(g, SHORE.map(([x, y]) => [x - 18, y]), false); g.lineWidth = 34; g.strokeStyle = 'rgba(60,70,48,0.5)'; g.stroke(); g.restore();
  for (let k = 0; k < 18; k++) { const p = LM.yOn(top, r.range(-M, 900)); mossPatch(g, r.range(-M, 900), r.range(p + 10, 1080), r.range(40, 90), r.range(16, 30), 4160 + k); }
  // the pebble: smooth, round and warm grey, a soft shine on top, its shadow on the moss
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${14 * RES}px)`; g.fillStyle = 'rgba(60,70,40,0.45)'; g.beginPath(); g.ellipse(PEB.cx - 40, PEB.cy + PEB.ry * 0.72, PEB.rx * 1.05, 40, 0, 0, TAU); g.fill(); g.restore();
  solid(g, PEBSH, '#c4bcae', 4170, { base: '#bab2a4', layers: 14 });
  g.save(); path(g, PEBSH); g.clip(); g.filter = `blur(${24 * RES}px)`;
  g.fillStyle = 'rgba(70,62,54,0.5)'; g.beginPath(); g.ellipse(PEB.cx + 40, PEB.cy + 150, PEB.rx * 1.1, 110, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,250,236,0.55)'; g.beginPath(); g.ellipse(PEB.cx - 60, PEB.cy - 110, 170, 50, -0.12, 0, TAU); g.fill(); g.filter = 'none';
  for (let k = 0; k < 220; k++) { g.fillStyle = rgba(r.pick(['#8a8276', '#a8a092', '#ded6c6', '#9a9284']), r.range(0.25, 0.5)); g.beginPath(); g.arc(PEB.cx + r.gauss(0, 150), PEB.cy + r.gauss(0, 80), r.range(0.8, 2.6), 0, TAU); g.fill(); }
  penLine(g, smooth([[PEB.cx - 200, PEB.cy + 40], [PEB.cx - 40, PEB.cy + 70], [PEB.cx + 160, PEB.cy + 50]], false), { color: '#9a9082', w: 3, alpha: 0.35 });
  g.restore(); ink(g, PEBSH, { closed: true, width: 1.6, alpha: 0.7, gaps: 0.5, seed: 4171, color: INKC });
  for (const [x, y, rx] of [[360, 820, 80], [520, 836, 70], [250, 790, 60]]) mossPatch(g, x, y, rx, 22, 4180 + x);
  for (let k = 0; k < 14; k++) { const x = r.range(-M, 760); grassFlicks(g, x, r.range(860, 1100), r.range(40, 90), { seed: 4190 + k, n: 7, colors: BLADE, inkA: 0.4 }); }
  for (const [x, y, w, h] of [[160, 940, 70, 36], [610, 1000, 50, 26], [80, 860, 40, 20]]) stone(g, x, y, w, h, '#c0b8a8', 4200 + x, { lw: 1.2, inkA: 0.6 });
}
// the front water's painted body (opaque): lit near the surface, deeper below, rippled; texture under the live surface
function edgeWaterBody(g) {
  const r = rng(4300), x0 = 560, y0 = EWL - 40, x1 = W + M + 20, y1 = H + MY + 20, box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  g.fillStyle = vGrad(g, y0, y1, ['#98c0c8', '#86b2c4', '#6e9cb4', '#5e8ca6']); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  brushW(g, box, ['#a8cad8', '#8cb8cc', '#76a4bc', '#b8d6e2'], { seed: 4301, count: 140, width: [8, 22], len: [120, 420], alpha: [0.2, 0.4], base: 0.1, angle: () => r.gauss(0, 0.02) });
  g.save(); g.filter = `blur(${10 * RES}px)`; for (let k = 0; k < 20; k++) { g.fillStyle = rgba(r.pick(['#c8e2ec', '#4e7e98', '#e4f0f4']), 0.3); g.beginPath(); g.ellipse(r.range(x0, x1), r.range(y0 + 60, y1), r.range(100, 260), r.range(14, 34), 0, 0, TAU); g.fill(); } g.restore();
  for (let k = 0; k < 120; k++) { const y = r.range(y0 + 40, y1), v = (y - y0) / (y1 - y0), x = r.range(x0, x1), len = 40 + 160 * v;
    penLine(g, [[x - len / 2, y], [x, y - 2 - 5 * v], [x + len / 2, y]], { color: k % 3 ? '#e8f4fa' : '#2e5a72', w: 1.2 + 3 * v, alpha: k % 3 ? 0.4 : 0.3, seed: 4310 + k }); }
}
// the bank's lip over the water's edge: wet sand, little pebbles, moss tufts and grass leaning out over the water
function edgeLip(g) {
  const r = rng(4450), Lp = SHORE.map(([x, y]) => [x + 10, y]), In = SHORE.map(([x, y]) => [x - 40, y]);
  const band = smooth(In.concat(Lp.slice().reverse()), true, 2);
  wash(g, band, { color: '#a89870', opacity: 0.95, seed: 4451, layers: 8, under: '#b8a880', edge: 0.4 });
  g.save(); path(g, band); g.clip(); g.filter = `blur(${4 * RES}px)`; g.strokeStyle = 'rgba(70,60,40,0.5)'; g.lineWidth = 16; path(g, Lp, false); g.stroke(); g.filter = 'none';
  for (let k = 0; k < 120; k++) { const p = SHORE[Math.floor(r() * SHORE.length)]; g.fillStyle = rgba(r.pick(['#d8c8a0', '#8a7a5e', '#c4b48c']), 0.8); g.beginPath(); g.ellipse(p[0] + r.range(-40, 6), p[1] + r.gauss(0, 6), r.range(1.5, 4), r.range(1, 3), 0, 0, TAU); g.fill(); }
  g.restore();
  ink(g, Lp, { width: 1.3, alpha: 0.55, gaps: 0.8, seed: 4452, color: INKC });
  for (let i = 1; i < SHORE.length - 1; i += 2) { const [x, y] = SHORE[i]; if (r() < 0.6) stone(g, x - r.range(0, 20), y + r.range(-4, 8), r.range(18, 34) * (y / 900), r.range(10, 16) * (y / 900), '#c4bcac', 4460 + i, { lw: 1, inkA: 0.6 });
    if (r() < 0.7) mossPatch(g, x - 26, y - 4, r.range(26, 44), r.range(8, 14), 4470 + i);
    if (r() < 0.5) grassFlicks(g, x - 30, y, r.range(40, 80) * (y / 900), { seed: 4480 + i, n: 6, colors: BLADE, inkA: 0.4, lean: 0.3 }); }
}
function edgeFront(g) {
  // a clover in the bottom-left corner, a reed standing in the water on the right
  cloverBig(g, 60, 1150, 300, 150, 4400);
  blade(g, -40, 1150, 640, 56, 4401, { arch: 0.9, lean: 0.25 });
  blade(g, 1990, 1150, 820, 50, 4402, { arch: -0.5, lean: -0.08, col: '#7e9a4a' });
  blade(g, 1900, 1150, 560, 40, 4403, { arch: -1.1, lean: -0.2 });
}
const ELAY = {}; let EBASE = null;
export function edgeLayers(mood = 'bright') {
  const m = MD(['morning', 'bright', 'golden'].includes(mood) ? mood : 'bright'); if (ELAY[m.name]) return ELAY[m.name];
  if (!EBASE) EBASE = { back: tm('edge-back', () => hlayer(edgeBack)), near: tm('edge-near', () => hlayer(edgeNear)),
    water: tm('edge-water', () => spriteOf([560, EWL - 40, W + M + 20, H + MY + 20], edgeWaterBody)), front: tm('edge-front', () => hlayer((g) => { edgeLip(g); edgeFront(g); })) };
  const sky = tm('edge-sky', () => hlayer((g) => skyOf(g, m, { hz: 470, seed: 4501, sunX: m.kind === 'day' ? 1500 : m.sun[0], sunY: m.kind === 'day' ? 120 : 330 })));
  const L = { m, back: cloneC(EBASE.back), near: cloneC(EBASE.near), front: cloneC(EBASE.front) };
  for (const k of ['back', 'near', 'front']) glazeMood(L[k], m, 4510 + k.length);
  TH.hazeBand(L.back, m, 260, 520, 1.2);
  lightPass(L.back, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, m.kind === 'day' ? 1400 : m.sun[0], 620, 700, 120, m.waterSky, 0.4); pool(g, 1200, 900, 900, 200, m.waterSky, 0.25); g.restore(); });
  lightPass(L.near, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, PEB.cx + 60, PEB.cy - 130, 260, 60, m.light, 0.35); if (m.kind === 'gold') pool(g, PEB.cx + 260, PEB.cy - 40, 80, 160, '#ffc880', 0.35); g.restore(); });
  L.water = glazedSprite(EBASE.water, m, 4520);
  { const wg = L.water.c.getContext('2d'); wg.save(); spriteT(L.water)(wg); wg.globalCompositeOperation = 'screen'; pool(wg, 1500, EWL + 60, 700, 80, m.waterSky, 0.35); wg.restore(); }
  const bg = sky.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(L.back, 0, 0); bg.restore();
  L.back = finishC(sky, 4530); L.near = finishC(L.near, 4531); L.front = finishC(L.front, 4532);
  return (ELAY[m.name] = L);
}
function frontWaterPoly(t) {
  const P = SHORE.slice().reverse(); for (let x = SHORE[0][0]; x <= W + M + 20; x += 10) P.push([x, edgeWaterY(x, t)]);
  P.push([W + M + 20, H + MY + 20]); return P;
}
export function drawEdge(g, t, c, mood = 'bright', o = {}) {
  const L = edgeLayers(mood), m = L.m, amb = o.ambient !== false, G = GR(o, m.kind === 'gold' ? 'edge_golden' : null);
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb) { ripples(g, t, { x0: -M, x1: W + M, y0: 486, y1: EWL + 40 }, 50, 4601, 0.8, EFLOW, 22); sparkles(g, t, { x0: 900, x1: 1900, y0: 520, y1: 680 }, 10, 4602, 0.8, 1); }
  g.drawImage(L.near, -M, -MY, LW, LH);
  gradeActors(g, G, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  // the front water: opaque body under the live surface, the lit rim, ripples drifting downstream
  const P = frontWaterPoly(t);
  g.save(); path(g, P); g.clip(); drawS(g, L.water);
  if (amb) { ripples(g, t, { x0: 860, x1: W + M, y0: EWL + 20, y1: H + MY }, 40, 4603, 1, EFLOW, 34); ripples(g, t, { x0: 860, x1: W + M, y0: EWL + 30, y1: H + MY }, 20, 4604, 0.8, EFLOW, 34, '', true); }
  g.fillStyle = 'rgba(40,80,100,0.22)'; g.beginPath(); for (let x = SHORE[0][0]; x <= W + M + 20; x += 10) g.lineTo(x, edgeWaterY(x, t) + 6); for (let x = W + M + 20; x >= SHORE[0][0]; x -= 10) g.lineTo(x, edgeWaterY(x, t) + 16); g.fill();
  g.restore();
  const rim = P.filter(([x, y], i) => i >= SHORE.length && i < P.length - 1);
  penLine(g, rim, { color: '#f2f8fa', w: 3.2, alpha: 0.9, seed: 4605 }); ink(g, rim.map(([x, y]) => [x, y + 2]), { width: 1, alpha: 0.3, gaps: 1.4, seed: 4606, color: '#2e5468' });
  penLine(g, SHORE, { color: '#f4f8f8', w: 2.4, alpha: 0.55, seed: 4607 });
  if (amb) sparkles(g, t, { x0: 980, x1: 1900, y0: EWL - 8, y1: EWL + 6 }, 12, 4608, 1, 1.4);
  gradeActors(g, G, (gg) => { if (o.onWater) o.onWater(gg); });
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) { sunMotes(g, t, m.kind === 'gold' ? 30 : 16, { x0: 100, x1: 1800, y0: 100, y1: 800 }, 4609, 0.8); dandelionSeeds(g, t, 2, { x0: 0, x1: 1900, y0: 120, y1: 520 }, 4610, 0.7); }
  if (o.after) o.after(g);
}

// ================================================================ 3. MEADOW (ant scale)
const mGround = (x) => 822 + 8 * Math.sin(x * 0.0035 + 0.6);
const TWIG = [[1040, 836], [1180, 818], [1320, 802], [1450, 794]];
const ANTM = 0.85, FOXS = 4.6;
export const MEADOW = {
  s: ANTM, foxS: FOXS,
  groundY: mGround,
  run: { x0: 1960, x1: 640 },
  twig: { x0: 1050, x1: 1440, topY: (x) => lineY(TWIG, x) - lerp(17, 11, clamp((x - 1040) / 410)) },
  paw: { x: 560, y: mGround(560) + 6 },
  // the tops of his four toes (drawFoxPaw), left to right: stand Pip on one (root = her feet) to pinch it
  get toes() { return TOES.map((T) => ({ x: T.cx, y: T.cy - T.ry + 3 })); },
  view: { wide: { cx: 960, cy: 540, z: 1 }, run: { cx: 1100, cy: 640, z: 1.3 }, toe: { cx: 560, cy: 640, z: 1.45 } },
};
// ---------------------------------------------------------------- Rufus at ant scale: his soft furry legs and paw
// drawFoxPaw(g, t, o): painted for this scale (the fox3 rig's ink is far too heavy at 4.6x): his belly fur across the
// top-left, the far foreleg in the shade behind, the near foreleg with a black sock fading up, planted on
// MEADOW.paw, and four toes (MEADOW.toes[k] = the top of toe k, where Pip can stand). o.lift 0..1 lifts the near paw
// (the 'ouch'); o.breath 0..1 (default 1) the belly's slow breathing. Draw it inside the actors hook.
const PAW = { x: 560, g: mGround(560) + 6 };
const TOES = [[-10, 38, 33], [56, 40, 35], [122, 38, 34], [180, 32, 29]].map(([dx, rx, ry]) => ({ cx: PAW.x + dx, cy: PAW.g - ry + 2, rx, ry }));
const LEGL = [[360, -90], [372, 150], [394, 360], [418, 520], [432, 620], [424, 700], [412, 760]], LEGR = [[626, -90], [606, 40], [596, 250], [600, 450], [612, 600], [632, 700], [690, PAW.g - 96]];
const LEG = smooth([...LEGL, [430, 806], [480, PAW.g + 2], [700, PAW.g + 2], [752, PAW.g - 30], [740, PAW.g - 70], ...LEGR.slice().reverse()], true, 4);
const legCol = (y) => (y < 380 ? '#cf7a3c' : y > 640 ? '#2c221e' : mix('#cf7a3c', '#2c221e', ((y - 380) / 260) ** 1.2));
function furFringe(g, pts, side, r, colAt, o = {}) {
  // short tufts across a silhouette edge, combed downward (side: +1 outward to the right of travel, -1 left)
  for (let i = 0; i < pts.length - 1; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], L = Math.hypot(xb - xa, yb - ya), nx = side * (yb - ya) / L, ny = -side * (xb - xa) / L;
    for (let d = r.range(0, 6); d < L; d += r.range(0.6, 1.9) * (o.step ?? 6)) { const x0 = xa + (xb - xa) * d / L, y0 = ya + (yb - ya) * d / L, nT = 1 + Math.floor(r() * 3), big = r() < 0.18 ? 1.6 : 1;
      for (let j = 0; j < nT; j++) { const x = x0 + r.gauss(0, 2), y = y0 + r.gauss(0, 2), len = r.range(o.len?.[0] ?? 8, o.len?.[1] ?? 18) * big * r.range(0.6, 1), sp = r.gauss(0, 0.35), c = colAt(y);
        const ex = nx * Math.cos(sp) - ny * Math.sin(sp), ey = nx * Math.sin(sp) + ny * Math.cos(sp), cm = (o.comb ?? 0.6) * r.range(0.5, 1.3);
        g.strokeStyle = rgba(r() < 0.5 ? shade(c, r.range(0, 0.2)) : tint(c, r.range(0, 0.2)), r.range(0.55, 0.9)); g.lineWidth = r.range(1.4, 3.4); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - ex * r.range(3, 9), y - ey * r.range(3, 9));
        g.quadraticCurveTo(x + ex * len * 0.5, y + ey * len * 0.5 + len * cm * 0.3, x + ex * len * 0.75, y + ey * len * 0.75 + len * cm); g.stroke(); } } }
}
function furStrokes(g, sh, box, r, colAt, n, o = {}) {
  g.save(); path(g, sh); g.clip(); const [x0, y0, x1, y1] = box;
  for (let k = 0; k < n; k++) { const x = r.range(x0, x1), y = r.range(y0, y1), len = r.range(10, 26), a = Math.PI / 2 + r.gauss(o.lean ?? 0.15, 0.25), c = colAt(y);
    g.strokeStyle = rgba(r() < 0.5 ? shade(c, 0.25) : tint(c, 0.25), r.range(0.15, 0.35)); g.lineWidth = r.range(1.5, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
  g.restore();
}
function paintLeg(g, r, far) {
  const box = [360, -100, 770, PAW.g + 4];
  // the column: orange fur, a soft black sock coming up from the paw, round (shaded both sides, lit right of centre)
  const lg = g.createLinearGradient(0, 360, 0, 660); lg.addColorStop(0, '#cf7a3c'); lg.addColorStop(0.4, '#8a4e32'); lg.addColorStop(0.75, '#3e2c24'); lg.addColorStop(1, '#2c221e');
  g.fillStyle = lg; path(g, LEG); g.fill();
  g.save(); path(g, LEG); g.clip();
  const hg = g.createLinearGradient(380, 0, 700, 0); hg.addColorStop(0, 'rgba(40,20,10,0.4)'); hg.addColorStop(0.55, 'rgba(255,220,170,0.12)'); hg.addColorStop(0.8, 'rgba(255,220,170,0.04)'); hg.addColorStop(1, 'rgba(40,20,10,0.32)');
  g.fillStyle = hg; g.fillRect(360, -100, 420, 1000);
  pool(g, 500, 120, 60, 200, '#f0a868', 0.2); pool(g, 560, 700, 120, 60, '#4a3a34', 0.4);
  g.restore();
  furStrokes(g, LEG, box, r, legCol, 1400);
  // the paw: toes from the front, each with a little crease, a lighter top, a pad peeping underneath and a small claw
  for (const T of TOES) {
    g.fillStyle = '#2e2420'; g.beginPath(); g.ellipse(T.cx, T.cy, T.rx, T.ry, 0, 0, TAU); g.fill();
    pool(g, T.cx - T.rx * 0.1, T.cy - T.ry * 0.45, T.rx * 0.7, T.ry * 0.35, '#5a4c46', 0.55);
    g.fillStyle = rgba('#8a6a66', 0.75); g.beginPath(); g.ellipse(T.cx + 2, T.cy + T.ry * 0.78, T.rx * 0.62, T.ry * 0.22, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba('#e8dccc', 0.75); g.lineWidth = 2.2; g.beginPath(); g.moveTo(T.cx + T.rx * 0.55, T.cy + T.ry * 0.5); g.quadraticCurveTo(T.cx + T.rx * 0.95, T.cy + T.ry * 0.7, T.cx + T.rx * 1.05, T.cy + T.ry * 0.98); g.stroke();
    penLine(g, [[T.cx - T.rx * 0.7, T.cy - T.ry * 0.75], [T.cx - T.rx * 0.98, T.cy], [T.cx - T.rx * 0.7, T.cy + T.ry * 0.75]], { color: '#140c0a', w: 1.6, alpha: 0.7, seed: Math.round(T.cx) });
    pool(g, T.cx + T.rx * 0.2, T.cy - T.ry * 0.55, T.rx * 0.45, T.ry * 0.2, '#8a7068', 0.45);
    furFringe(g, [[T.cx - T.rx * 0.9, T.cy - T.ry * 0.5], [T.cx, T.cy - T.ry * 1.02], [T.cx + T.rx * 0.9, T.cy - T.ry * 0.5]], -1, r, () => '#3a2e2a', { len: [4, 9], step: 5, comb: 0.2 }); }
  // fur edges up both sides (the silhouette is fur, not a line), and a whisper-thin ink
  const left = LEGL, right = LEGR;
  furFringe(g, left, 1, r, legCol, { len: [8, 20] }); furFringe(g, right, -1, r, legCol, { len: [8, 18] });
  g.save(); g.globalAlpha = 0.35; penLine(g, left, { color: INKC, w: 1.2, alpha: 0.6, seed: 7201 }); penLine(g, right, { color: INKC, w: 1.2, alpha: 0.6, seed: 7202 }); g.restore();
  if (far) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120,110,110,0.28)'; g.fillRect(300, -200, 600, 1300); g.restore(); }
}
const BELLY = smooth([[-M - 60, -MY - 60], [900, -MY - 60], [880, -20], [800, 60], [660, 118], [470, 140], [260, 128], [60, 100], [-M - 60, 70]], true, 4);
function paintBelly(g, r) {
  const bg = g.createLinearGradient(0, -MY, 0, 140); bg.addColorStop(0, '#c4703a'); bg.addColorStop(0.6, '#d88a4c'); bg.addColorStop(0.88, '#f0d0a8'); bg.addColorStop(1, '#f6e2c4');
  g.fillStyle = bg; path(g, BELLY); g.fill();
  g.save(); path(g, BELLY); g.clip(); pool(g, 300, -20, 500, 70, '#a85a2e', 0.3); pool(g, 520, 90, 300, 40, '#fff2dc', 0.35); g.restore();
  furStrokes(g, BELLY, [-M - 40, -MY - 40, 900, 150], r, (y) => (y > 70 ? '#f0d4b0' : '#cf7a3c'), 1100, { lean: -0.2 });
  const edge = [[-M - 60, 70], [60, 100], [260, 128], [470, 140], [660, 118], [800, 60], [880, -20], [900, -MY - 60]];
  furFringe(g, edge, -1, r, (y) => '#f4dcc0', { len: [10, 24], step: 5, comb: 0.5 });
}
let FPAW = null;
function foxPawSprites() {
  if (FPAW) return FPAW; const r = rng(7200);
  FPAW = { far: spriteOf([340, -110, 790, PAW.g + 20], (g) => paintLeg(g, r, true)), near: spriteOf([340, -110, 790, PAW.g + 20], (g) => paintLeg(g, r, false)),
    belly: spriteOf([-M - 70, -MY - 70, 960, 190], (g) => paintBelly(g, r)) };
  return FPAW;
}
export function drawFoxPaw(g, t, o = {}) {
  const S = foxPawSprites(), lift = clamp(o.lift || 0), br = (o.breath ?? 1) * 3 * Math.sin(t * 1.1);
  g.save(); g.translate(-340, -26); g.globalAlpha = 0.95; drawS(g, S.far); g.restore();
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${8 * RES}px)`; g.fillStyle = 'rgba(60,70,40,0.45)'; g.beginPath(); g.ellipse(PAW.x + 70, PAW.g, 240 - 80 * lift, 18, 0, 0, TAU); g.fill(); g.restore();
  g.save(); g.translate(0, -70 * ease01(lift)); drawS(g, S.near); g.restore();
  g.save(); g.translate(0, br); drawS(g, S.belly); g.restore();
}
const ease01 = (u) => u * u * (3 - 2 * u);

function meadowBack(g, m) {
  const r = rng(5001), hz = '#dfe8d8';
  const fl = []; for (let x = -M - 40; x <= W + M + 40; x += 40) fl.push([x, 640 + 14 * Math.sin(x * 0.006)]);
  brushW(g, fl.concat([[W + M + 40, 800], [-M - 40, 800]]), ['#b2cca0', '#bcd4a6', '#a6c49a', '#c6d8aa'], { seed: 5002, count: 120, width: [20, 50], len: [80, 260], alpha: [0.14, 0.28], base: 0.7, lifts: 0.2 });
  g.save(); g.filter = `blur(${10 * RES}px)`; for (let k = 0; k < 30; k++) { g.fillStyle = rgba(r.pick(['#b2cca0', '#c6d8aa', '#f4e8a0', '#f8f0e4', '#f0d0dc']), r.range(0.3, 0.6)); g.beginPath(); g.ellipse(r.range(-M, W + M), r.range(520, 700), r.range(60, 200), r.range(30, 80), 0, 0, TAU); g.fill(); } g.restore();
  // the great tree's trunk far off on the left, pale with distance
  { const tr = smooth([[-M - 60, 700], [-M - 60, -MY - 60], [170, -MY - 60], [180, 260], [210, 520], [270, 640], [360, 690], [120, 700]]); g.save(); g.globalAlpha = 0.75; AG.barkWall(g, tr, [-M, -MY, 360, 700], 5003, { bark: mix('#8a7a64', hz, 0.4), ridges: 16 }); g.restore(); }
  for (let k = 0; k < 44; k++) { const x = r.range(200, W + M); blade(g, x, 660 + r.range(0, 40), r.range(300, 760), r.range(14, 30), 5010 + k, { haze: r.range(0.45, 0.7), hazeCol: hz, arch: r.gauss(0, 0.6) }); }
  for (const [x, y, s] of [[760, 330, 40], [1500, 380, 44], [1180, 250, 36]]) { g.save(); g.globalAlpha = 0.65; daisy(g, x, y, s, 1, r.gauss(0, 0.2), 360); g.restore(); }
}
function meadowNear(g) {
  const r = rng(5100);
  // mid blades and clover umbrellas behind the lane, daisies on tall stems
  for (let k = 0; k < 26; k++) { let x = r.range(-M, W + M); blade(g, x, mGround(x) - r.range(10, 40), r.range(340, 700), r.range(24, 40), 5110 + k, { arch: r.gauss(0, 0.6), haze: 0.15, hazeCol: '#dfe8d8' }); }
  cloverBig(g, 820, 790, 420, 130, 5150); cloverBig(g, 1640, 794, 360, 120, 5151); cloverBig(g, 1250, 780, 520, 110, 5152, 'summer', { flower: true });
  daisy(g, 1020, 390, 60, 1, 0.15, 420); daisy(g, 1860, 430, 54, 1, -0.2, 380);
  // the ground: earth, moss, crumbs; a seed or two
  const gl = []; for (let x = -M - 40; x <= W + M + 40; x += 30) gl.push([x, mGround(x) - 14]);
  const gs = gl.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  groundIn(g, gs, 'summer', 5101, [-M, 800, W + M, H + MY], { count: 320, crumbs: 300 });
  g.save(); path(g, gs); g.clip(); pool(g, 960, 1100, 1300, 200, '#4e6a34', 0.3); pool(g, 1200, 830, 800, 50, '#e8dcb0', 0.3); g.restore();
  g.save(); g.filter = `blur(${8 * RES}px)`; for (let x = -M; x < W + M; x += 60) { g.fillStyle = rgba(r.pick(['#8aa858', '#a4b870', '#7e9c4e']), 0.5); g.beginPath(); g.ellipse(x + r.gauss(0, 20), mGround(x) - 14, r.range(50, 90), r.range(10, 18), 0, 0, TAU); g.fill(); } g.restore();
  for (let x = -M; x < W + M; x += r.range(10, 22)) grassFlicks(g, x, mGround(x) - 10 + r.range(-6, 6), r.range(16, 54), { seed: 5160 + Math.round(x), n: 6, colors: BLADE, inkA: 0.35 });
  for (let k = 0; k < 10; k++) { const x = r.range(-M, W + M); mossPatch(g, x, r.range(880, 1060), r.range(40, 90), r.range(14, 26), 5180 + k); }
  for (const [x, a] of [[1540, 0.3], [700, -0.5]]) AG.seedAt(g, x, mGround(x) + 4, 1.3, a, 5190 + x);
  // the twig lying across the lane: a little log at this scale, with a bud and a leaf
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${6 * RES}px)`; g.fillStyle = 'rgba(60,70,40,0.4)'; g.beginPath(); g.ellipse(1250, 836, 220, 14, -0.1, 0, TAU); g.fill(); g.restore();
  bough(g, TWIG, 36, 22, 5195, { knots: 1, lichen: 1.5 });
  FC.leaf(g, 1452, 790, 46, -0.5, '#8aa850', '#6a8a3e');
}
const MFRONT = [[-60, 1150, 900, 64, 0.9, 0.18], [60, 1150, 640, 50, 1.3, 0.3], [1990, 1150, 980, 62, -0.95, -0.16], [1890, 1150, 660, 48, -1.4, -0.26]];
function meadowFrontStatic(g) {
  // a low clover sprig on the lane (Pip runs behind it) and the bottom edge's tufts
  cloverBig(g, 1500, 920, 150, 62, 5300);
  cloverBig(g, 300, 1130, 260, 120, 5301);
  for (let k = 0; k < 20; k++) { const r = rng(5310 + k), x = r.range(-M, W + M); grassFlicks(g, x, r.range(1000, 1120), r.range(50, 100), { seed: 5320 + k, n: 7, colors: BLADE, inkA: 0.4 }); }
}
const MLAY = {}; let MBASE = null;
export function meadowLayers(mood = 'bright') {
  const m = MD(['bright', 'golden', 'morning'].includes(mood) ? mood : 'bright'); if (MLAY[m.name]) return MLAY[m.name];
  if (!MBASE) MBASE = { back: tm('meadow-back', () => hlayer((g) => meadowBack(g))), near: tm('meadow-near', () => hlayer(meadowNear)), front: tm('meadow-front', () => hlayer(meadowFrontStatic)),
    blades: MFRONT.map(([x, y, h, w, arch, lean], i) => ({ x, y, S: spriteOf([x - h * 0.9, y - h * 1.05, x + h * 0.9, y + 10], (g) => blade(g, x, y, h, w, 5400 + i, { arch, lean })) })) };
  const sky = hlayer((g) => skyOf(g, m, { hz: 640, seed: 5501, sunX: m.kind === 'day' ? 1560 : m.sun[0], sunY: m.kind === 'day' ? 140 : 360 }));
  const L = { m, back: cloneC(MBASE.back), near: cloneC(MBASE.near), front: cloneC(MBASE.front) };
  for (const k of ['back', 'near', 'front']) glazeMood(L[k], m, 5510 + k.length);
  TH.hazeBand(L.back, m, 300, 760, 1.2);
  lightPass(L.near, (g) => { TH.castShadow(g, [ellipse(820, 840, 160, 20, 20), ellipse(1640, 840, 140, 18, 18), ellipse(1250, 830, 120, 16, 16)], m, 0.8, 10);
    g.save(); g.globalCompositeOperation = 'screen'; pool(g, 1300, 830, 800, 60, m.light, 0.25); g.restore(); });
  const bg = sky.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(L.back, 0, 0); bg.restore();
  L.back = finishC(sky, 5530); L.near = finishC(L.near, 5531); L.front = finishC(L.front, 5532);
  L.blades = MBASE.blades.map((b, i) => ({ ...b, S: glazedSprite(b.S, m, 5540 + i) }));
  return (MLAY[m.name] = L);
}
export function drawMeadow(g, t, c, mood = 'bright', o = {}) {
  const L = meadowLayers(mood), m = L.m, amb = o.ambient !== false, G = GR(o, m.kind === 'gold' ? 'meadow_golden' : null);
  drawH(g, c, L.back); cam(g, c, 1);
  g.drawImage(L.near, -M, -MY, LW, LH);
  gradeActors(g, G, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  g.drawImage(L.front, -M, -MY, LW, LH);
  L.blades.forEach((b, i) => drawSway(g, b.S, b.x, b.y, swayA(t, i * 1.7, 0.9, o.windAmt ?? null)));
  if (amb) { butterflies(g, t, 2, { x0: 980, x1: 1750, y0: 180, y1: 520 }, 5601, 1, 2.6); bees(g, t, [[1700, 520], [1250, 380]], 70, 5602, 1, 2.4);
    sunMotes(g, t, m.kind === 'gold' ? 36 : 20, { x0: 100, x1: 1800, y0: 200, y1: 840 }, 5603, 0.9); dandelionSeeds(g, t, 3, { x0: 0, x1: 1900, y0: 200, y1: 700 }, 5604, 0.7); }
  if (o.after) o.after(g);
}

// ================================================================ 4. HOME (Pip's house in the tree's foot, cut away)
const HC = { x: 960, y: 560, rx: 740, ry: 430 }, HFLOOR = 850;
const ANTH = 0.85;
export const HOME = {
  s: ANTH,
  bed: { x: 700, y: HFLOOR, s: ANTH }, stand: { x: 1020, y: HFLOOR, s: ANTH },
  table: { x: 1290, y: HFLOOR, top: 742 }, crumb: { x: 1250, y: 734 }, lamp: { x: 1350, y: 700 },
  window: { x: 470, y: 470, r: 118 }, door: { x: 1530, y: 700, rx: 96, ry: 150 },
  view: { wide: { cx: 960, cy: 540, z: 1 }, bed: { cx: 760, cy: 700, z: 1.6 }, window: { cx: 520, cy: 540, z: 1.7 } },
};
const roomShape = (k = 1) => { const pts = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; pts.push([HC.x + Math.cos(a) * HC.rx * k, Math.min(HC.y + Math.sin(a) * HC.ry * k * (Math.sin(a) > 0 ? 0.92 : 1), HFLOOR + 60 + (k - 1) * 120)]); } return smooth(pts, true, 2); };
function homeRoom(g) {
  const r = rng(6001);
  // the trunk's foot all round: bark, moss low down
  const all = [[-M - 40, -MY - 40], [W + M + 40, -MY - 40], [W + M + 40, H + MY + 40], [-M - 40, H + MY + 40]];
  barkRound(g, all, [-M, -MY, W + M, H + MY], 6002, { cyl: [-M - 500, W + M + 500], eye: 600, ridges: 60 });
  // the cut: a ring of pale sapwood between the bark and the room
  const ring = roomShape(1.07), room = roomShape(1);
  solid(g, ring, '#e2c894', 6003, { base: '#dcc08a', layers: 10 });
  g.save(); path(g, ring); g.clip(); for (let k = 0; k < 6; k++) penLine(g, roomShape(1 + k * 0.012), { closed: true, color: '#b08a58', w: 1.2, alpha: 0.4, seed: 6010 + k }); g.restore();
  outline(g, ring, { w: 2.4 });
  // the room: warm honey heartwood with growth rings, a soft dark round the edge
  solid(g, room, '#d8a868', 6004, { base: '#cc9c5e', layers: 14 });
  g.save(); path(g, room); g.clip();
  for (let k = 0; k < 14; k++) { const kk = 0.3 + k * 0.05; penLine(g, ellipse(HC.x + 40, HC.y + 80, HC.rx * kk * 1.1, HC.ry * kk, 60), { closed: true, color: '#a87440', w: 1.6, alpha: 0.28, seed: 6020 + k }); }
  g.filter = `blur(${40 * RES}px)`; g.strokeStyle = 'rgba(70,40,16,0.6)'; g.lineWidth = 140; path(g, room); g.stroke(); g.filter = 'none';
  // the floor: packed earth, a woven leaf rug
  const fl = smooth([[HC.x - HC.rx, HFLOOR - 20], [HC.x - 400, HFLOOR - 30], [HC.x + 400, HFLOOR - 30], [HC.x + HC.rx, HFLOOR - 20], [HC.x + HC.rx, H + MY], [HC.x - HC.rx, H + MY]], true, 4);
  solid(g, fl, '#9a7650', 6005, { layers: 8 });
  for (let k = 0; k < 160; k++) { g.fillStyle = rgba(r.pick(['#b8946a', '#7a5a3a', '#c8a47a']), 0.6); g.beginPath(); g.ellipse(r.range(250, 1700), r.range(HFLOOR - 20, 1000), r.range(1.5, 4), r.range(1, 2.4), 0, 0, TAU); g.fill(); }
  const rug = ellipse(760, HFLOOR + 18, 330, 44, 40); solid(g, rug, '#a8b45c', 6006, { layers: 8 });
  g.save(); path(g, rug); g.clip(); for (let k = -10; k <= 10; k++) penLine(g, [[760 + k * 34, HFLOOR - 30], [760 + k * 34 + 10, HFLOOR + 70]], { color: '#7a8a3e', w: 2, alpha: 0.4 }); g.restore(); outline(g, rug, { w: 1.4, a: 0.5 });
  // rootlets poking through the ceiling, a bunch of dried flowers hanging from one
  for (let k = 0; k < 9; k++) { const x = r.range(500, 1500), y0 = HC.y - HC.ry * Math.sqrt(Math.max(0, 1 - ((x - HC.x) / HC.rx) ** 2)) - 10; penLine(g, smooth([[x, y0], [x + r.gauss(0, 10), y0 + 30], [x + r.gauss(0, 16), y0 + r.range(50, 90)]], false), { color: '#6a4a2e', w: r.range(3, 6), alpha: 0.9, weight: (u) => 1 - u * 0.8 }); }
  { const x = 1080, y0 = 160; penLine(g, [[x, y0], [x + 2, y0 + 70]], { color: '#6a4a2e', w: 4, alpha: 0.9 }); for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.12; penLine(g, [[x + 2, y0 + 70], [x + 2 + Math.sin(a) * 70, y0 + 70 + Math.cos(a) * 70]], { color: '#8a7a40', w: 1.6, alpha: 0.8 }); g.fillStyle = r.pick(['#e8a0b0', '#f4d070', '#c8b0e0', '#f0f0e8']); g.beginPath(); g.arc(x + 2 + Math.sin(a) * 74, y0 + 74 + Math.cos(a) * 74, 7, 0, TAU); g.fill(); }
    penLine(g, [[x - 14, y0 + 72], [x + 18, y0 + 68]], { color: '#c84a4a', w: 4, alpha: 0.9 }); }
  g.restore();
  // the round window (glass painted dark: the sky outside is drawn live behind a hole... see homeWindow)
  const Wn = HOME.window;
  solid(g, ellipse(Wn.x, Wn.y, Wn.r + 22, Wn.r + 22, 40), '#a8784a', 6030, { layers: 6 }); outline(g, ellipse(Wn.x, Wn.y, Wn.r + 22, Wn.r + 22, 40), { w: 2 });
  // the shelf of seeds and a thimble pot under the window
  const sh = [[Wn.x - 170, 640], [Wn.x + 170, 640], [Wn.x + 170, 656], [Wn.x - 170, 656]]; solid(g, sh, '#8a6040', 6031, { layers: 4 }); outline(g, sh, { w: 1.4 });
  for (let k = 0; k < 7; k++) AG.seedAt(g, Wn.x - 140 + k * 40, 628, 1.4, 0.1 * (k % 3), 6040 + k);
  // the round door on the right wall, planks and a knob, a lantern peg
  const D = HOME.door, dsh = smooth([[D.x - D.rx, D.y + D.ry], [D.x - D.rx, D.y - D.ry * 0.2], [D.x - D.rx * 0.6, D.y - D.ry * 0.85], [D.x, D.y - D.ry], [D.x + D.rx * 0.6, D.y - D.ry * 0.85], [D.x + D.rx, D.y - D.ry * 0.2], [D.x + D.rx, D.y + D.ry]], true, 6);
  solid(g, smooth([[D.x - D.rx - 16, D.y + D.ry], [D.x - D.rx - 16, D.y - D.ry * 0.25], [D.x, D.y - D.ry - 18], [D.x + D.rx + 16, D.y - D.ry * 0.25], [D.x + D.rx + 16, D.y + D.ry]], true, 6), '#7a5432', 6050, { layers: 4 });
  solid(g, dsh, '#a86e3e', 6051, { layers: 10 });
  g.save(); path(g, dsh); g.clip(); for (let k = -2; k <= 2; k++) penLine(g, [[D.x + k * 38, D.y - D.ry], [D.x + k * 38, D.y + D.ry]], { color: '#6a4224', w: 1.6, alpha: 0.6 }); pool(g, D.x - 30, D.y - 60, 60, 80, '#e8b070', 0.3); g.restore();
  outline(g, dsh, { w: 2.2 }); g.fillStyle = '#e8c060'; g.beginPath(); g.arc(D.x + D.rx * 0.6, D.y + 10, 9, 0, TAU); g.fill(); outline(g, ellipse(D.x + D.rx * 0.6, D.y + 10, 9, 9, 12), { w: 1.2 });
  // the dresser on the back wall: shelves of honey pots, seeds and berries; a pressed-flower picture; her scarf on a peg
  { const x0 = 840, x1 = 1140, y0 = 300, y1 = HFLOOR - 6, dr2 = [[x0, y1], [x0, y0 + 30], [x0 + 20, y0], [x1 - 20, y0], [x1, y0 + 30], [x1, y1]];
    g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${10 * RES}px)`; g.fillStyle = 'rgba(80,46,20,0.4)'; path(g, dr2.map(([x, y]) => [x + 18, y + 10])); g.fill(); g.restore();
    solid(g, dr2, '#a8743e', 6100, { layers: 10 }); outline(g, dr2, { w: 2.2 });
    const inner = [[x0 + 16, y1 - 120], [x0 + 16, y0 + 36], [x1 - 16, y0 + 36], [x1 - 16, y1 - 120]]; solid(g, inner, '#7a5030', 6101, { layers: 4 });
    for (const yy of [y0 + 150, y0 + 270, y1 - 120]) { const sh2 = [[x0 + 8, yy], [x1 - 8, yy], [x1 - 8, yy + 14], [x0 + 8, yy + 14]]; solid(g, sh2, '#b88450', 6102 + yy, { layers: 3 }); outline(g, sh2, { w: 1.2 }); }
    const pot = (x, yb, h, col, lid) => { const ps = smooth([[x - h * 0.42, yb], [x - h * 0.5, yb - h * 0.55], [x - h * 0.34, yb - h], [x + h * 0.34, yb - h], [x + h * 0.5, yb - h * 0.55], [x + h * 0.42, yb]], true, 4); solid(g, ps, col, 6110 + x + yb, { layers: 5 }); pool(g, x - h * 0.18, yb - h * 0.62, h * 0.12, h * 0.22, '#ffffff', 0.4); outline(g, ps, { w: 1.3 });
      if (lid) { const ls = ellipse(x, yb - h, h * 0.38, h * 0.12, 16); solid(g, ls, lid, 6120 + x, { layers: 3 }); outline(g, ls, { w: 1 }); } };
    pot(900, y0 + 150, 70, '#e8b040', '#c88a3a'); pot(980, y0 + 150, 56, '#e0a838', '#f0e0c0'); pot(1070, y0 + 150, 80, '#d8c8a8', '#8a6a44');
    for (let k = 0; k < 9; k++) AG.seedAt(g, 880 + k * 28, y0 + 262 - (k % 3) * 6, 1.2, 0.2 * (k % 2), 6130 + k);
    for (let k = 0; k < 6; k++) { g.fillStyle = r.pick(['#c83a3a', '#7a3a8a', '#d85a4a']); g.beginPath(); g.arc(880 + k * 40 + r.gauss(0, 4), y1 - 140, 14, 0, TAU); g.fill(); pool(g, 876 + k * 40, y1 - 146, 5, 4, '#ffffff', 0.6); }
    for (const yy of [y1 - 70]) { const dw = [[x0 + 24, yy - 40], [x1 - 24, yy - 40], [x1 - 24, yy + 40], [x0 + 24, yy + 40]]; outline(g, dw, { w: 1.4, a: 0.5 }); g.fillStyle = '#e8c060'; g.beginPath(); g.arc((x0 + x1) / 2, yy, 6, 0, TAU); g.fill(); } }
  { const px = 1300, py = 400, fr = [[px - 70, py - 56], [px + 70, py - 56], [px + 70, py + 56], [px - 70, py + 56]]; solid(g, fr, '#8a5a34', 6140, { layers: 4 }); const pin = [[px - 56, py - 42], [px + 56, py - 42], [px + 56, py + 42], [px - 56, py + 42]]; solid(g, pin, '#f4ead4', 6141, { layers: 4 });
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.fillStyle = '#e88aa8'; g.beginPath(); g.ellipse(px + Math.cos(a) * 14, py - 6 + Math.sin(a) * 14, 12, 7, a, 0, TAU); g.fill(); } g.fillStyle = '#f4d050'; g.beginPath(); g.arc(px, py - 6, 7, 0, TAU); g.fill(); penLine(g, [[px, py + 8], [px - 4, py + 38]], { color: '#5a8a3e', w: 2.4 }); outline(g, fr, { w: 1.6 });
    penLine(g, [[1640, 470], [1666, 466]], { color: '#6a4a2e', w: 6 }); const sc = smooth([[1648, 470], [1690, 480], [1700, 560], [1676, 600], [1660, 520]], true, 4); solid(g, sc, '#c84a4a', 6142, { layers: 4 }); for (let k = 0; k < 6; k++) { g.fillStyle = '#f8eedb'; g.beginPath(); g.arc(1660 + (k % 2) * 18, 490 + k * 18, 3.5, 0, TAU); g.fill(); } outline(g, sc, { w: 1.2 }); }
  // the pebble table with an acorn-cup bowl, the honey-cake crumb and the seed lamp
  const T = HOME.table, tp = ellipse(T.x, T.top, 150, 30, 30), leg = smooth([[T.x - 70, T.top], [T.x - 50, HFLOOR], [T.x + 50, HFLOOR], [T.x + 70, T.top]], true, 4);
  solid(g, leg, '#a8a092', 6060, { layers: 6 }); outline(g, leg, { w: 1.6 }); solid(g, tp, '#c8c0b2', 6061, { layers: 8 }); g.save(); path(g, tp); g.clip(); pool(g, T.x - 40, T.top - 14, 90, 12, '#ffffff', 0.4); g.restore(); outline(g, tp, { w: 1.8 });
  // the honey-cake crumb: golden, crumbly, a drip of honey
  { const C = HOME.crumb, cs = smooth([[C.x - 44, C.y + 6], [C.x - 40, C.y - 32], [C.x - 10, C.y - 44], [C.x + 30, C.y - 38], [C.x + 44, C.y - 6], [C.x + 30, C.y + 8], [C.x - 20, C.y + 10]], true, 4);
    solid(g, cs, '#e0a850', 6070, { base: '#d89a40', layers: 10 }); g.save(); path(g, cs); g.clip(); pool(g, C.x - 10, C.y - 30, 30, 10, '#fff0b0', 0.6); for (let k = 0; k < 30; k++) { g.fillStyle = rgba(r.pick(['#b8782a', '#f4d080', '#a86a20']), 0.6); g.beginPath(); g.arc(C.x + r.gauss(0, 22), C.y + r.gauss(-14, 12), r.range(1.5, 3.5), 0, TAU); g.fill(); } g.restore();
    outline(g, cs, { w: 1.6 }); const drip = smooth([[C.x - 30, C.y - 40], [C.x + 20, C.y - 44], [C.x + 26, C.y - 30], [C.x + 18, C.y - 12], [C.x + 12, C.y - 30], [C.x - 26, C.y - 30]], true, 4); solid(g, drip, '#f4b830', 6071, { layers: 4, opacity: 0.95 }); pool(g, C.x - 4, C.y - 40, 14, 3, '#ffffff', 0.7);
    for (const [dx, dy] of [[60, 4], [72, -2], [-60, 6]]) { g.fillStyle = '#d89a40'; g.beginPath(); g.arc(C.x + dx, C.y + dy, 5, 0, TAU); g.fill(); } }
  { const Lp = HOME.lamp; penLine(g, [[Lp.x, T.top - 4], [Lp.x, Lp.y + 20]], { color: '#6a4a2e', w: 4, alpha: 0.9 }); const cup = smooth([[Lp.x - 22, Lp.y + 22], [Lp.x - 26, Lp.y], [Lp.x + 26, Lp.y], [Lp.x + 22, Lp.y + 22]], true, 3); solid(g, cup, '#8a6040', 6080, { layers: 4 }); outline(g, cup, { w: 1.4 }); }
  // an acorn-cap stool by the table
  { const sx = 1110, sy = HFLOOR; const cap = smooth([[sx - 50, sy - 60], [sx + 50, sy - 60], [sx + 40, sy - 20], [sx + 14, sy], [sx - 14, sy], [sx - 40, sy - 20]], true, 4); solid(g, cap, '#8a6a44', 6090, { layers: 6 });
    g.save(); path(g, cap); g.clip(); for (let k = 0; k < 40; k++) { g.strokeStyle = rgba('#4a3424', 0.5); g.lineWidth = 1; g.beginPath(); g.arc(sx + r.range(-46, 46), sy - r.range(4, 58), 5, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); } g.restore(); outline(g, cap, { w: 1.6 }); }
}
function homeOutsideFront(g) {
  // moss, grass, clover and a little mushroom along the foot, over the bottom of the cut
  const r = rng(6200), fg = smooth([[-M - 40, 1010], [300, 990], [700, 1004], [1200, 996], [1700, 984], [W + M + 40, 990], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  brushW(g, fg, ['#6e9a42', '#5e8a3a', '#7aa04a', '#8aa858'], { seed: 6201, count: 140, width: [16, 50], len: [40, 160], alpha: [0.2, 0.4], base: 0.92, under: true });
  for (let k = 0; k < 12; k++) mossPatch(g, r.range(-M, W + M), r.range(990, 1060), r.range(40, 90), r.range(14, 24), 6210 + k);
  for (let k = 0; k < 50; k++) grassFlicks(g, r.range(-M, W + M), r.range(1000, 1110), r.range(40, 110), { seed: 6230 + k, n: 7, colors: BLADE, inkA: 0.4 });
  cloverBig(g, 1820, 1120, 260, 100, 6250); cloverBig(g, 90, 1130, 200, 90, 6251);
}
const HLAY = {}; let HBASE = null;
export function homeLayers(mood = 'evening') {
  const m = MD(mood === 'night' ? 'night' : 'evening'), night = m.kind === 'night'; if (HLAY[m.name]) return HLAY[m.name];
  if (!HBASE) HBASE = { room: tm('home-room', () => hlayer(homeRoom)), front: tm('home-front', () => hlayer(homeOutsideFront)) };
  const W0 = HOME.window;
  // the view out of the window: the sky, the meadow and the stream far off
  const out = spriteOf([W0.x - W0.r - 4, W0.y - W0.r - 4, W0.x + W0.r + 4, W0.y + W0.r + 4], (g) => {
    g.save(); g.beginPath(); g.arc(W0.x, W0.y, W0.r, 0, TAU); g.clip();
    if (night) { g.fillStyle = vGrad(g, W0.y - W0.r, W0.y + W0.r, ['#14224a', '#24386a', '#3a5288']); g.fillRect(W0.x - W0.r, W0.y - W0.r, W0.r * 2, W0.r * 2); }
    else { g.fillStyle = vGrad(g, W0.y - W0.r, W0.y + W0.r, ['#86a0cc', '#e8c8b0', '#fcd498']); g.fillRect(W0.x - W0.r, W0.y - W0.r, W0.r * 2, W0.r * 2); pool(g, W0.x + 50, W0.y + 30, 80, 50, '#fff0c0', 0.8); }
    const hz = W0.y + 30; g.fillStyle = night ? '#2a3a5a' : '#9cae84'; g.beginPath(); g.moveTo(W0.x - W0.r, hz); for (let x = -W0.r; x <= W0.r; x += 10) g.lineTo(W0.x + x, hz - 10 * Math.sin(x * 0.03)); g.lineTo(W0.x + W0.r, W0.y + W0.r); g.lineTo(W0.x - W0.r, W0.y + W0.r); g.fill();
    g.fillStyle = night ? '#5e78a8' : '#f4dcae'; g.beginPath(); g.ellipse(W0.x - 10, hz + 40, W0.r, 12, -0.08, 0, TAU); g.fill();
    g.fillStyle = night ? '#1e2c48' : '#7a9a5a'; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(W0.x - W0.r + k * 18, W0.y + W0.r - 10, 14, 40, 0.2 * Math.sin(k), 0, TAU); g.fill(); }
    g.restore();
    // the window's cross bars and a pair of petal curtains
    g.strokeStyle = '#8a5a34'; g.lineWidth = 9; g.beginPath(); g.moveTo(W0.x - W0.r, W0.y); g.lineTo(W0.x + W0.r, W0.y); g.moveTo(W0.x, W0.y - W0.r); g.lineTo(W0.x, W0.y + W0.r); g.stroke();
    outline(g, ellipse(W0.x, W0.y, W0.r, W0.r, 40), { w: 2.2 });
  });
  const curt = spriteOf([W0.x - W0.r - 60, W0.y - W0.r - 30, W0.x + W0.r + 60, W0.y + W0.r + 40], (g) => { for (const sd of [-1, 1]) { const x = W0.x + sd * (W0.r - 6), cs = smooth([[x - sd * 10, W0.y - W0.r - 20], [x + sd * 54, W0.y - W0.r - 20], [x + sd * 40, W0.y - 10], [x + sd * 52, W0.y + W0.r + 20], [x + sd * 10, W0.y + W0.r + 26], [x - sd * 22, W0.y + 20], [x - sd * 30, W0.y - 60]], true, 5);
    solid(g, cs, '#e4b0a8', 7000 + sd, { layers: 10, base: '#dca69e' }); g.save(); path(g, cs); g.clip(); pool(g, x + sd * 30, W0.y, 30, 120, '#b8787a', 0.4); for (let q = 0; q < 4; q++) penLine(g, [[x + sd * (6 + q * 10), W0.y - W0.r - 10], [x + sd * (10 + q * 9), W0.y + W0.r + 10]], { color: '#b87878', w: 1.4, alpha: 0.5 }); g.restore(); outline(g, cs, { w: 1.6 }); } });
  const L = { m, room: cloneC(HBASE.room), front: cloneC(HBASE.front) };
  // the room: lamplit (no daylight glaze inside); outside the cut, the evening or the night on the bark
  lightPass(L.room, (g) => { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = night ? 'rgba(120,120,170,0.5)' : 'rgba(250,220,180,0.25)'; g.fillRect(-M, -MY, LW, LH); g.restore();
    g.save(); g.globalCompositeOperation = 'screen'; pool(g, HOME.lamp.x, HOME.lamp.y, 700, 420, '#ffb860', night ? 0.3 : 0.25); pool(g, W0.x, W0.y, 360, 360, night ? '#8aa0d8' : '#ffd8a0', night ? 0.18 : 0.3);
    if (night) { g.fillStyle = 'rgba(200,214,255,0.12)'; g.beginPath(); g.moveTo(W0.x - 60, W0.y); g.lineTo(W0.x + 60, W0.y); g.lineTo(W0.x + 380, HFLOOR + 40); g.lineTo(W0.x + 120, HFLOOR + 40); g.closePath(); g.fill(); }
    g.restore(); });
  glazeMood(L.front, m, 7010);
  L.room = finishC(L.room, 7020); L.front = finishC(L.front, 7021);
  L.out = { ...out, c: to8(out.c) }; L.curt = { ...curt, c: to8(curt.c) };
  return (HLAY[m.name] = L);
}
export function drawHome(g, t, c, mood = 'evening', o = {}) {
  const L = homeLayers(mood), m = L.m, night = m.kind === 'night', amb = o.ambient !== false, lk = o.lamp ?? (night ? 0.6 : 1), W0 = HOME.window, Lp = HOME.lamp;
  drawH(g, c, L.room); cam(g, c, 1);
  drawS(g, L.out);
  if (night && amb) { g.save(); g.beginPath(); g.arc(W0.x, W0.y, W0.r - 4, 0, TAU); g.clip(); const r = rng(7100);
    for (let i = 0; i < 26; i++) { const x = W0.x + r.range(-W0.r, W0.r), y = W0.y + r.range(-W0.r, 20), a = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i); g.fillStyle = `rgba(255,250,220,${0.8 * a})`; g.beginPath(); g.arc(x, y, r.range(0.8, 2), 0, TAU); g.fill(); }
    LM.drawMoon(g, W0.x + 50, W0.y - 50, 22, 0.5, 1); g.restore(); }
  drawS(g, L.curt);
  // the seed lamp: a little flame and its warm breathing glow
  LM.flame(g, t, Lp.x, Lp.y + 2, 30, lk, 2); glow(g, Lp.x, Lp.y - 10, 260, 220, '#ffb050', 0.22 * lk * flicker(t, 4));
  gradeActors(g, GR(o, night ? 'home_night' : 'home_evening'), (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) { if (night) glowFlies(g, t, 6, { x0: 0, x1: 1920, y0: 940, y1: 1080 }, 7110, 0.9); else sunMotes(g, t, 14, { x0: W0.x, x1: W0.x + 700, y0: 360, y1: 840 }, 7111, 0.7); }
  if (o.after) o.after(g);
}

// ---------------------------------------------------------------- Dulcie's nest: a deep cosy bowl of twigs
// nestBowl(g, 'back' | 'front', x, y, s): the same root and scale as dove3 (draw 'back', the dove with nest: 1, then
// 'front'). The front rim stands up to her wing line, so she sits IN it; twig ends and two feathers stick out.
const NBK = 4, NB_BOX = [-170, -120, 190, 70];
const NB_BACK = smooth([[-124, -40], [-112, -66], [-70, -82], [0, -90], [70, -86], [122, -70], [146, -46], [110, -48], [20, -56], [-80, -50]], true, 4);
const NB_FRONT = smooth([[-138, -38], [-122, -56], [-76, -62], [-16, -57], [44, -62], [108, -60], [146, -48], [152, -28], [134, 2], [92, 28], [30, 40], [-34, 38], [-94, 24], [-128, -2]], true, 4);
const NB_TW = ['#5a3e26', '#6e4c2e', '#7c5836', '#8a6640', '#4a321e'], NB_LIT = ['#a07a50', '#b48c5e', '#c49c6c', '#94704a'];
function nbTwig(g, x, y, L, a, bend, col, w, alpha) {
  const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2, nx = -Math.sin(a) * bend, ny = Math.cos(a) * bend;
  g.strokeStyle = rgba(col, alpha); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dx, y - dy); g.quadraticCurveTo(x + nx, y + ny, x + dx, y + dy); g.stroke();
  if (L > 40 && w > 2) { g.lineWidth = w * 0.5; g.beginPath(); g.moveTo(x + dx * 0.4, y + dy * 0.4); g.lineTo(x + dx * 0.4 + Math.cos(a - 0.6) * L * 0.25, y + dy * 0.4 + Math.sin(a - 0.6) * L * 0.25); g.stroke(); }
}
function nbFeather(g, x, y, a, L, col = '#f2ece4') {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = rgba(col, 0.95); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.35, -L * 0.22, L, -L * 0.04); g.quadraticCurveTo(L * 0.45, L * 0.2, 0, 0); g.fill();
  pool(g, L * 0.3, 0, L * 0.25, L * 0.08, '#c8bcc0', 0.4);
  g.strokeStyle = rgba('#9a8a84', 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(-L * 0.12, 0.5); g.quadraticCurveTo(L * 0.5, 0, L * 0.98, -L * 0.04); g.stroke(); g.restore();
}
function nbPaint(part) {
  const [x0, y0, x1, y1] = NB_BOX, c = canvas((x1 - x0) * NBK, (y1 - y0) * NBK, false), g = c.getContext('2d');
  g.setTransform(NBK, 0, 0, NBK, -x0 * NBK, -y0 * NBK);
  const r = rng(part === 'back' ? 7101 : 7102), sh = part === 'back' ? NB_BACK : NB_FRONT;
  if (part === 'back') {
    solid(g, sh, '#5a3e26', 7103, { base: '#4a321e' });
    g.save(); path(g, sh); g.clip(); pool(g, 10, -52, 120, 16, '#26160c', 0.55);
    for (let k = 0; k < 90; k++) { const x = r.range(-125, 145), y = r.range(-90, -44); nbTwig(g, x, y, r.range(20, 50), r.gauss(0, 0.25) + (x - 10) * 0.002, r.gauss(0, 3), r.pick(NB_TW), r.range(1.6, 3), 0.8); }
    for (let k = 0; k < 40; k++) { const x = r.range(-110, 135), y = -84 + Math.abs(x - 10) * 0.2 + r.range(-4, 6); nbTwig(g, x, y, r.range(26, 56), r.gauss(0, 0.2), r.gauss(0, 3), r.pick(NB_LIT), r.range(1.8, 3), 0.85); }
    g.restore();
    for (let k = 0; k < 8; k++) { const x = r.range(-100, 125), y = -84 + Math.abs(x - 10) * 0.2; nbTwig(g, x, y - 4, r.range(30, 50), -0.2 + r.gauss(0, 0.5), r.gauss(0, 4), r.pick(NB_TW), 2, 0.75); }
  } else {
    solid(g, sh, '#6e4c2e', 7104, { base: '#5a3e26' });
    g.save(); path(g, sh); g.clip();
    pool(g, 0, 40, 160, 30, '#2e1c10', 0.5); pool(g, -120, 0, 40, 50, '#2e1c10', 0.3);
    // the woven body of the bowl: twigs following its curve, darker toward the bottom
    for (let k = 0; k < 260; k++) { const x = r.range(-140, 152), y = r.range(-56, 40), u = clamp((y + 56) / 96);
      nbTwig(g, x, y, r.range(22, 62), r.gauss(0, 0.22) + (x - 6) * 0.0022 * (y + 20) * 0.04, r.gauss(0, 4), u > 0.55 ? r.pick(NB_TW.slice(0, 2).concat(['#4a321e'])) : r.pick(NB_TW), r.range(1.6, 3.4), 0.85); }
    // the rim: a thick roll of lighter twigs catching the light, and a little moss and straw
    for (let k = 0; k < 110; k++) { const x = r.range(-132, 148), y = -58 + Math.abs(x - 6) * 0.05 + r.range(-2, 16); nbTwig(g, x, y, r.range(24, 60), r.gauss(0, 0.16), r.gauss(0, 3), r.pick(NB_LIT), r.range(1.8, 3.2), 0.9); }
    for (let k = 0; k < 8; k++) pool(g, r.range(-120, 130), r.range(-50, 20), r.range(8, 16), r.range(4, 7), r.pick(['#7a8a4a', '#8a9a56']), 0.55);
    for (let k = 0; k < 10; k++) nbTwig(g, r.range(-120, 130), r.range(-52, 10), r.range(30, 60), r.gauss(0, 0.3), r.gauss(0, 5), '#d8c08a', 1.4, 0.8);
    pool(g, 20, -50, 150, 8, '#e8c890', 0.2);
    g.restore();
    // twig ends poking out past the silhouette, and two soft feathers tucked into the rim
    for (let k = 0; k < 18; k++) { const side = k % 2 ? 1 : -1, x = side > 0 ? r.range(118, 150) : r.range(-140, -108), y = r.range(-56, 10);
      nbTwig(g, x + side * 14, y, r.range(30, 52), side * r.range(0.1, 0.6) * (y < -20 ? -1 : 1) + (side < 0 ? Math.PI : 0), r.gauss(0, 4), r.pick(NB_TW), r.range(1.6, 2.6), 0.85); }
    for (let k = 0; k < 7; k++) { const x = r.range(-90, 100); nbTwig(g, x, 30 + r.range(0, 10) - Math.abs(x) * 0.08, r.range(34, 50), r.gauss(0.3, 0.3), r.gauss(0, 4), '#4a321e', 2, 0.8); }
    nbFeather(g, -118, -50, -2.5, 40); nbFeather(g, 136, -44, -0.5, 32, '#e8dcd8');
    g.save(); g.globalAlpha = 0.45; outline(g, sh, { w: 1.2, a: 0.5, seed: 7105 }); g.restore();
  }
  grain(c, 0.15, 7106);
  return c;
}
const NBC = {};
export function nestBowl(g, part, x = 0, y = 0, s = 1) {
  const c = NBC[part] || (NBC[part] = nbPaint(part)), [x0, y0, x1, y1] = NB_BOX;
  g.save(); g.translate(x, y); g.scale(s, s); g.drawImage(c, x0, y0, x1 - x0, y1 - y0); g.restore();
}

// ================================================================ 5. NEST (high in the tree)
const LIMB = [[-160, 830], [120, 770], [420, 712], [700, 672], [960, 650], [1220, 618], [1480, 568], [1700, 526], [1860, 500]];
const limbW = (x) => lerp(150, 22, clamp((x + 160) / 2020));
const limbTop = (x) => lineY(LIMB, x) - limbW(x) * 0.42;
export const NEST = {
  nest: { x: 980, y: limbTop(980) + 22, s: 1.25 },
  perch: { x: 1360, y: limbTop(1360) + 2, s: 1.15, face: 1 },
  moon: { x: 1560, y: 190 }, setSun: { x: 1540, y: 640 },
  view: { wide: { cx: 960, cy: 540, z: 1 }, nest: { cx: 980, cy: 520, z: 1.6 } },
};
function nestBelow(g) {
  // the country far below: blue hills, then a patchwork of fields with hedgerows and little trees, the stream's silver
  // ribbon winding through; rows grow taller toward us (we look down and out from high in the tree)
  const r = rng(8001);
  hillBand(g, hillLine(-M - 40, W + M + 40, 590, 60, 5, 40), H + MY, ['#9cb0c4', '#a8bccc', '#94aabe'], 8002, { inkA: 0.15, base: 0.8 });
  hillBand(g, hillLine(-M - 40, W + M + 40, 640, 34, 13, 40), H + MY, ['#a6b89a', '#b0c0a0', '#9cb090'], 8003, { inkA: 0.2, base: 0.85 });
  const FC0 = ['#b8c882', '#a8be74', '#d8d484', '#c8c08c', '#9cb870', '#c4d290', '#e0d08c', '#aac47c'];
  let y = 668; const rows = [];
  for (let k = 0; y < H + MY + 40; k++) { const hgt = 26 + k * 16; rows.push([y, hgt]); y += hgt; }
  for (const [y0, hgt] of rows) { let x = -M - 60 - r.range(0, 200); const sk = r.gauss(0, 0.08);
    while (x < W + M + 60) { const w = r.range(160, 380) * (1 + (y0 - 668) / 400), q = [[x, y0], [x + w, y0 + sk * w], [x + w + hgt * 0.3, y0 + hgt + sk * w], [x + hgt * 0.3, y0 + hgt]];
      wash(g, q, { color: r.pick(FC0), opacity: 0.95, seed: 8004 + Math.round(x + y0), layers: 6, under: true, edge: 0.15 });
      if (r() < 0.35) for (let i = 0; i < 4; i++) penLine(g, [[x + 8, y0 + hgt * (i + 1) / 5], [x + w - 8, y0 + hgt * (i + 1) / 5 + sk * w]], { color: '#8a9a5a', w: 1, alpha: 0.35 });
      x += w; }
    // the hedgerow along the row's top, with a few round trees
    for (let x2 = -M; x2 < W + M; x2 += r.range(6, 22)) { if (noise1(x2 * 0.004 + y0, 8030) < 0.32) continue; const sz = (5 + hgt * 0.06) * r.range(0.6, 1.5); g.fillStyle = rgba(r.pick(['#5e7a44', '#6a8a4a', '#54703e', '#7a9450']), 0.8); g.beginPath(); g.ellipse(x2, y0 + r.gauss(0, 2) - sz * 0.3, sz, sz * r.range(0.5, 0.8), 0, 0, TAU); g.fill(); }
    for (let i = 0; i < 3; i++) roundTree(g, r.range(-M, W + M), y0 + 4, 7 + hgt * 0.18, 8040 + i + y0, { inkA: 0.3, tall: 0.9 }); }
  const st = smooth([[-M - 40, 980], [260, 930], [560, 950], [860, 880], [1160, 830], [1460, 760], [1760, 720], [W + M + 40, 700]], false, 8);
  penLine(g, st, { color: '#6a8a5a', w: 30, alpha: 0.6, seed: 8006 }); penLine(g, st, { color: '#a9bfc6', w: 18, alpha: 0.85, seed: 8004 }); penLine(g, st, { color: '#dce8ea', w: 4, alpha: 0.35, seed: 8005 });
}
const NCAN = [smooth([[-180, -80], [940, -80], [900, 40], [760, 140], [560, 190], [360, 300], [180, 420], [-180, 540]], true, 6), smooth([[1480, -80], [2040, -80], [2040, 600], [1900, 540], [1760, 420], [1620, 260], [1500, 110]], true, 6)];
function nestTree(g) {
  const r = rng(8100), cols = SP_LEAF;
  for (const C of NCAN) { const bb = [Math.min(...C.map((p) => p[0])), Math.min(...C.map((p) => p[1])), Math.max(...C.map((p) => p[0])), Math.max(...C.map((p) => p[1]))];
    for (let y = bb[1]; y < bb[3]; y += 72) for (let x = bb[0]; x < bb[2]; x += 84) { const px = x + r.gauss(0, 24), py = y + r.gauss(0, 18); if (inPoly(C, px, py)) leafClump(g, px, py, r.range(70, 100), 8101 + Math.round(px + py * 3), { dark: 0.32, cols }); } }
  bough(g, [[400, 716], [330, 590], [250, 470], [170, 360], [80, 260]], 74, 16, 8110, { knots: 1, barkK: 1.6 });
  bough(g, [[1500, 566], [1620, 440], [1730, 310], [1820, 180]], 50, 12, 8111, { knots: 0, barkK: 1.6 });
  bough(g, LIMB, 150, 22, 8113, { knots: 3, lichen: 2.5, barkK: 1.8 });
  for (const C of NCAN) { const bb = [Math.min(...C.map((p) => p[0])), Math.min(...C.map((p) => p[1])), Math.max(...C.map((p) => p[0])), Math.max(...C.map((p) => p[1]))];
    for (let y = bb[1]; y < bb[3]; y += 96) for (let x = bb[0]; x < bb[2]; x += 104) { const px = x + r.gauss(0, 26), py = y + r.gauss(0, 20); if (inPoly(C, px, py + 30) && r() > 0.2) leafClump(g, px, py, r.range(52, 78), 8300 + Math.round(px + py * 3), { cols, lightX: 0.45 }); }
    for (let i = 0; i < C.length; i += 2) { const [x, y] = C[i]; if (y < -40 || x < -150 || x > 2000) continue; if (r() < 0.8) leafClump(g, x + r.gauss(0, 16), y + r.gauss(0, 12), r.range(36, 58), 8500 + i + Math.round(x), { cols, lightX: 0.45, dark: 0.1 }); } }
  // leafy sprays round the nest's fork, so it sits snug among leaves
  leafSpray(g, [[880, 650], [850, 590], [830, 530]], 9, 8601, cols, 1.2);
  leafSpray(g, [[1090, 640], [1130, 590], [1180, 560]], 9, 8602, cols, 1.2);
  leafSpray(g, [[1240, 616], [1300, 650], [1350, 700]], 8, 8603, cols, 1.2);
  leafSpray(g, [[700, 672], [660, 730], [640, 780]], 7, 8604, cols, 1.2);
}
const NLAY = {}; let NBASE = null;
export function nestLayers(mood = 'sunset') {
  const m = MD(mood === 'night' ? 'night' : 'sunset'), night = m.kind === 'night'; if (NLAY[m.name]) return NLAY[m.name];
  if (!NBASE) NBASE = { below: tm('nest-below', () => hlayer(nestBelow)), tree: tm('nest-tree', () => hlayer(nestTree)) };
  const sky = hlayer((g) => skyOf(g, m, { hz: 640, seed: 8201, sunX: NEST.setSun.x, sunY: NEST.setSun.y, moon: [NEST.moon.x, NEST.moon.y] }));
  const L = { m, below: cloneC(NBASE.below), tree: cloneC(NBASE.tree) };
  glazeMood(L.below, m, 8210); glazeMood(L.tree, m, 8211);
  TH.hazeBand(L.below, m, 520, 900, night ? 1 : 2.2);
  if (night) lightPass(L.tree, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, NEST.moon.x - 300, 500, 900, 300, '#8aa0d8', 0.25); g.restore(); });
  else lightPass(L.tree, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, NEST.setSun.x, 560, 900, 220, '#ffb070', 0.35); g.restore(); });
  L.skyMask = maskOf(L.below, L.tree);
  L.sky = finishC(sky, 8220); L.below = finishC(L.below, 8221); L.tree = finishC(L.tree, 8222);
  return (NLAY[m.name] = L);
}
export function drawNest(g, t, c, mood = 'sunset', o = {}) {
  const L = nestLayers(mood), m = L.m, night = m.kind === 'night', amb = o.ambient !== false;
  drawH(g, c, L.sky);
  if (night) nightStars(g, t, c, L, { ...m, moon: [NEST.moon.x, NEST.moon.y] }, o, 40);
  drawH(g, c, L.below); cam(g, c, 1);
  if (amb) { if (night) glowFlies(g, t, 16, { x0: 0, x1: 1920, y0: 760, y1: 1080 }, 8301, 0.6); else FC.homeBirds(g, t, 5, [1300, 360], 8302, 1); }
  drawH(g, c, L.tree); cam(g, c, 1);
  gradeActors(g, GR(o, night ? 'nest_night' : 'nest_sunset'), (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (amb && !night) sunMotes(g, t, 24, { x0: 300, x1: 1800, y0: 200, y1: 800 }, 8303, 0.8);
  if (o.after) o.after(g);
}

// ================================================================ registry
export function layersFor(set, mood) { const f = { stream: streamLayers, edge: edgeLayers, meadow: meadowLayers, home: homeLayers, nest: nestLayers }[set]; return f && f(mood); }
export const SETS = { stream: ['morning', 'bright', 'golden', 'night'], edge: ['morning', 'bright', 'golden'], meadow: ['bright', 'golden'], home: ['evening', 'night'], nest: ['sunset', 'night'] };

// ================================================================ a bramble bush on the near bank (by the fox path)
// drawBush(g, 'back' | 'front', x, y, s): a round bramble / elder bush, its root (ground centre) at (x, y); 'back' is the
// whole dome, 'front' a few low clumps and the berries, to draw OVER anything caught in it (the net). ~300 x 230 at s = 1.
const BUSH = {};
function bushSprite(part) {
  if (BUSH[part]) return BUSH[part];
  const K = 2, c = canvas(380 * K, 300 * K), g = c.getContext('2d'); g.scale(K, K); g.translate(190, 270);
  const cols = ['#5e8a3e', '#6e9a48', '#4e7a34', '#86aa58', '#a4c070'];
  if (part === 'back') {
    g.save(); g.globalAlpha = 0.35; g.fillStyle = '#3a4a2a'; g.filter = 'blur(10px)'; g.beginPath(); g.ellipse(0, 4, 150, 16, 0, 0, TAU); g.fill(); g.restore();
    for (const [i, [x, y, r]] of [[-96, -70, 62], [96, -66, 60], [-40, -150, 70], [44, -146, 68], [0, -96, 80], [-120, -30, 48], [124, -28, 46]].entries()) FC.leafClump(g, x, y, r, 8100 + i, { cols, dark: y > -100 ? 0.22 : 0.05, lightX: 0.4 });
  } else {
    for (const [i, [x, y, r]] of [[-70, -34, 46], [10, -26, 50], [86, -36, 44]].entries()) FC.leafClump(g, x, y, r, 8200 + i, { cols, lightX: 0.4 });
    const r = rng(8300); for (let k = 0; k < 16; k++) { const x = r.range(-130, 130), y = r.range(-190, -30); if (k % 3) { g.fillStyle = '#4a2a4e'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 1.4, 0, TAU); g.fill(); }
      else { g.fillStyle = '#fbf6ea'; for (let a = 0; a < 5; a++) { g.beginPath(); g.ellipse(x + 5 * Math.cos(a * 1.257), y + 5 * Math.sin(a * 1.257), 4, 2.6, a * 1.257, 0, TAU); g.fill(); } g.fillStyle = '#e8c050'; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); } }
  }
  return (BUSH[part] = c);
}
export function drawBush(g, part, x, y, s = 1) { const c = bushSprite(part); g.drawImage(c, x - 190 * s, y - 270 * s, 380 * s, 300 * s); }
