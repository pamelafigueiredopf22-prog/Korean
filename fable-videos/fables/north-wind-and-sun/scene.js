// The North Wind and the Sun: every set, in the Goodnight Fables' cosy pen-and-wash (the "3" standard, after
// town-and-country-mouse/scene.js). The heroes: Mr Badger (badger3, ~300 units to his hat) and Biscuit (biscuit3, ~160,
// same units), the North Wind (wind3, head R 100) and the Sun (sun3, disc R 100). All rigs face LEFT by default; the
// journey reads LEFT TO RIGHT (home is over the hill to the right), so walking shots draw them with face -1.
//
// Usage (as the other fables): every set exports SPOTS (const), a layers(mood) painter (heavy, cached per mood: call it in
// setup) and draw(g, t, c, mood, o) for one frame; c = view(cx, cy, z). Hooks: o.behind(g) (after the set, before the
// actors), o.actors(g), o.after(g) (over everything), o.ambient = false turns the live life off, o.grade = false turns
// off the night grading of the actor hooks. layersFor(set, mood) paints any set; TIMING holds the paint times.
// Captions sit at y > 842: every spot keeps faces above that line. Hero framings: SET.view.* -> view(cx, cy, z) (layers
// are painted at 2x, so a 2x push stays crisp).
//
// 1. SKY    skyLayers / drawSky(g, t, c, mood, o)   moods 'morning' | 'bright' | 'sunset'   (s1, s2 cutaways, s3, s5)
//    High in a big soft sky: far cloud banks on the horizon, great billowing mid banks to the left and right (they drift),
//    rig-style cloud puffs in front (drift with o.drift), and far below the green hills, the patchwork fields, hedgerows,
//    a village and the winding road. No painted sun: the Sun is the character.
//    o.behindLand(g) (drawn before the land: the Sun sinking behind the hills), o.clouds (false: no front puffs),
//    o.drift (front puffs' drift speed, default 1; o.windAmt pushes them faster), behind/actors/after.
//    SKY: wind {x, y, s, face -1} (left, facing the Sun), sun {x, y, s, face 1} (right, facing the Wind), cloudBed
//    {x, y, s} (where the Wind flops: draw wind3 flop at this root with drawCloudBed back/front; a painted bank sits
//    under it), road {x, y} (the road far below, where he blows toward), setSun {x, y, s} (sunset: sinking behind the
//    far hills; use o.behindLand), view.{wide, two, wind, sun, flop}.
// 2. ROAD   roadLayers / drawRoad(g, t, c, mood, o)   moods 'morning' | 'windy' | 'sunny' | 'evening'   (s2, s3, s4, s5, s6)
//    The winding country road: a multiplane world that runs on to the right (period ROAD.period px of road, wrapping):
//    far blue hills with the road winding over the hill toward home (0.12), patchwork fields (0.35), the sheep meadow
//    (0.7) with its sheep, then the road plane (1): hedgerows with a field gate, the dry-stone wall with the stile, the old
//    apple tree with red apples and dappled shade, a finger post pointing home, daisies; front verge grass (1.3).
//    o.camX (px of road: the camera's road position; 0 = the main stage), o.windAmt 0..1 (grass bows, leaves whirl,
//    hedges toss, the tree sways, the sheep fluff up), o.dir (-1: the wind blows toward the LEFT, into the face of a
//    traveller walking right (default); +1 toward the right: the friendly push home), o.longShadow (evening default: the
//    actors cast long shadows to the RIGHT from the ground line o.shadowY, default the road at screen x 960), o.sunAmt 0..1 (warm light, daisies
//    open their petals, the shade softens and dapples), o.fluff (sheep, default windAmt), o.sheepTurn 0..1 (sheep turn
//    their woolly backs to the wind; default windAmt > 0.45), behind/actors/after, o.front(g) (drawn after the front
//    verge). Defaults per mood: morning wind 0.15 sun 0.6; windy 0.85 / 0.05; sunny 0.08 / 1; evening 0.12 / 0.45 (the evening
//    sun is low on the LEFT: golden rims on the hedges, tree, wall and posts, long shadows to the right).
//    ROAD: s (badger/biscuit scale on the road, 0.85), period, walkY(x, camX) (feet on the road at screen x),
//    toScreen(worldX, camX), toWorld(x, camX), tree {x (world), y, shade {x, y} (sit: badger sitGround here, coat
//    'spread' at coat {x, y}, Biscuit at pup {x, y})}, stile {x, y}, gate {x, y}, post {x, y}, sheepField {x0, x1},
//    sheepS, cams.{start, sheep, tree, stile, post, wind} (camX values), view.{wide, walk, tree (at cams.tree), sheep, sky
//    (room for the Wind and the Sun over the road), stile, wind (at cams.wind: no tree, open sky on the right for the Wind
//    to blow from)} (at cams.start unless noted). The tree's spots are in WORLD x: screen x = toScreen(x, camX).
//    o.noSheep [x0, x1]: leave out the sheep whose screen x falls in that range (keeps the field clear behind a face).
//    drawSheep(g, t, x, y, s, { fluff, face, graze, seed }) is exported for close-ups.
// 3. HOME   homeLayers / drawHome(g, t, c, mood, o)   moods 'evening' | 'goodnight'   (s6, s7 close)
//    The badger's cottage, inside: the stone inglenook with a crackling fire, the singing kettle on the hob, the soup pot
//    on the crane, the mantel (clock, jug, candlesticks), a deep window with geraniums showing the sky, a lamp on a little
//    table, the peg rail by the door, a braided rug, a dresser of blue-and-white plates, herbs and onions on the beam.
//    o.fire 0..1, o.lamp 0..1 (goodnight default 1), o.kettle 0..1 (the kettle sings: steam + notes), o.soup 0..1 (steam),
//    behind/actors/after. Actors are graded warm (evening) / lamplit (goodnight).
//    HOME: s (1.0), chair {x, y, s, face 1} (badger3 drawArmchair back/front at this root, sitChair), rug {x, y, s}
//    (Biscuit lies by the fire, face -1 so he looks toward the chair... or 1 to the fire), stand {x, y, s} (the door side,
//    hanging up the coat), peg {x, y} (drawCoat 'hang' here), bowl {x, y} (the soup pot), fire {x, y}, window {x0, y0,
//    x1, y1}, lamp {x, y}, view.{fire (both by the fire), chair, rug, window}.
// 4. COTTAGE  cottageLayers / drawCottage(g, t, c, mood, o)   moods 'sunset' | 'night'   (s6 arrival, s7)
//    The cottage on the hill: thatch, a chimney with its pot, roses round the green door, a picket fence and hollyhocks,
//    the path winding down the hill, far hills behind. night: deep blue, the big moon rising, stars, warm lit windows,
//    chimney smoke, fireflies, mist in the hollow. sunset: pink and gold, the windows just lit.
//    o.sun(g) (drawn between the sky and the far hills: the Sun sinking behind them), o.behind(g) (before the chimney:
//    the Wind curling round behind it), o.window 0..1, o.smoke 0..1, o.moonRise (night: seconds of rise; default t),
//    actors/after.
//    COTTAGE: wind {x, y, s} (humming round the chimney, s 0.5), chimney {x, y} (its top), setSun {x, y, s} (the Sun
//    sinking behind the far hill), moon {x, y}, window(s), door, path, view.{wide, chimney, sunset, window}.
// Night grading: gradeActors(g, NIGHT_GRADE.*, fn) as in town-and-country-mouse (the rigs are painted in daylight); the
// draw functions grade their actor hooks themselves (evening road, sunset sky, home, cottage).
// Exported ambient helpers: whirlLeaves, windStreaks, smoke (chimney), notes (kettle / lullaby, colour param), drawSheep.
// legacy.js holds the first draft (and the brush helpers other fables import): do not import scene.js from other
// fables' scene modules (it imports lion-and-mouse, fox-and-crow and tortoise-and-hare: a cycle).
import { W, H, rng, canvas, pool, smooth, ellipse, fluffy, rgba, shade, tint, mix, noise1, penLine, path, ink, hatch, clamp, lerp, shadeEdge, glaze } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { INK } from '../../engine/characters/kit.js';
import { drawCloud } from '../../engine/characters/sun3.js';
import * as LM from '../lion-and-mouse/scene.js';
import * as FC from '../fox-and-crow/scene.js';
import * as TH from '../tortoise-and-hare/scene.js';
import { gradeActors } from '../town-and-country-mouse/scene.js';

const { dwash: wash, brushW, stone, hlayer, drawH, breeze, sunMotes, flame, flicker, glowFlies, softStars, drawMoon, grassStalk, flowerAt, hillLine, hillBand, roundTree } = LM;
const { bough, leafClump, butterflies, hedge, cottageFar, chimneySmoke } = FC;
const { atop, lightPass, cloneC, to8, maskOf, grain, paintTree, daisy, dapples, dandelionSeeds } = TH;
export { view, RES, breeze, glowFlies, sunMotes, softStars, drawMoon, flicker } from '../lion-and-mouse/scene.js';
export { butterflies } from '../fox-and-crow/scene.js';
export { gradeActors };
const RES = LM.RES;
const INKC = '#3a2c24';
const TAU = Math.PI * 2;
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };
const BIG = (g, f) => { g.fillStyle = f; g.fillRect(-12000, -3000, 30000, 7000); };
const rect = (x0, y0, x1, y1) => LM.rect(x0, y0, x1, y1);
function vGrad(g, y0, y1, stops) { const lg = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => lg.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c)); return lg; }
// an opaque prop: a solid base fill (nothing shows through), then the broken wash for texture
function solid(g, sh, col, seed, o = {}) { g.fillStyle = o.base || col; path(g, sh); g.fill(); wash(g, sh, { color: col, opacity: o.opacity ?? 0.9, seed, layers: o.layers ?? 10, edge: o.edge ?? 0.3, bleed: 0.01 }); }
const outline = (g, sh, o = {}) => penLine(g, sh, { closed: !o.open, color: INK, w: o.w ?? 2, alpha: o.a ?? 0.7, seed: o.seed ?? 3, wobble: 0.4 });
const glow = (g, x, y, rx, ry, col, a) => { g.save(); g.globalCompositeOperation = 'lighter'; pool(g, x, y, rx, ry, col, a); g.restore(); };
const darkPool = (g, x, y, rx, ry, col, a) => { g.save(); g.globalCompositeOperation = 'multiply'; pool(g, x, y, rx, ry, col, a); g.restore(); };
function spriteOf(box, fn, float = true) {
  const [x0, y0, x1, y1] = box, c = canvas((x1 - x0) * RES, (y1 - y0) * RES, float), g = c.getContext('2d');
  g.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES); fn(g); return { c, x0, y0, w: x1 - x0, h: y1 - y0 };
}
const spriteT = (S) => (g) => g.setTransform(RES, 0, 0, RES, -S.x0 * RES, -S.y0 * RES);
const drawS = (g, S) => g.drawImage(S.c, S.x0, S.y0, S.w, S.h);
// a sprite swaying in the wind: sheared about its ground line (the foot stays put, the top moves k px per px of height)
function drawShear(g, S, gy, k, dx = 0) { g.save(); g.transform(1, 0, k, 1, dx - k * gy, 0); drawS(g, S); g.restore(); }

// ---------------------------------------------------------------- moods
// Each mood: a sky (top, middle, horizon), a cloud colour, the land glaze (a list of [op, alpha, [colours top -> bottom]],
// soft and never mauve), a shadow colour, and the light. kind: day | eve | night | in.
export const MOODS = {
  morning: { name: 'morning', kind: 'day', sky: ['#7eaed8', '#b8d4e8', '#f4ead2'], cloud: '#fdf8ee', cloudSh: '#b4c2d6', sun: [1500, 160], glow: '#ffeec4', sunCol: '#fff8e0',
    glaze: [['soft-light', 0.22, ['#ffe2a8', '#f6e4bc']], ['multiply', 0.05, ['#f6eccc']]], shadow: '#4c6040', shadowA: 0.26, light: '#ffeab8', haze: '#e4ecec', hazeK: 0.3 },
  bright: { name: 'bright', kind: 'day', sky: ['#5e9ad6', '#9cc6ea', '#e6f0ea'], cloud: '#ffffff', cloudSh: '#a4b8d4', sun: [1380, 200], glow: '#fff4d4', sunCol: '#fffcf0',
    glaze: [['soft-light', 0.18, ['#fff0c4', '#f8ecc8']]], shadow: '#44583a', shadowA: 0.28, light: '#fff4cc', haze: '#e2ecee', hazeK: 0.28 },
  windy: { name: 'windy', kind: 'day', sky: ['#8496b2', '#aebccc', '#d8dad4'], cloud: '#eef0f0', cloudSh: '#8a96aa', sun: [1500, 120], glow: '#eef0ea', sunCol: '#f4f4ee',
    glaze: [['saturation', 0.22, ['#808080']], ['multiply', 0.22, ['#c4ccd4', '#cdd2cc']]], shadow: '#3e4c48', shadowA: 0.12, light: '#e8ecec', haze: '#d4dadc', hazeK: 0.4 },
  sunny: { name: 'sunny', kind: 'day', sky: ['#6aa2d8', '#a6cbe8', '#f8e8c4'], cloud: '#fffaf0', cloudSh: '#c0c8d8', sun: [1300, 120], glow: '#ffe8a8', sunCol: '#fff6d8',
    glaze: [['soft-light', 0.38, ['#ffd27a', '#ffe0a0']], ['multiply', 0.07, ['#fbe4b8']]], shadow: '#4a5c34', shadowA: 0.32, light: '#ffe4a0', haze: '#f0ead0', hazeK: 0.28 },
  evening: { name: 'evening', kind: 'eve', sky: ['#5e88c4', '#a8c4d8', '#f6d4a4', '#ffd08a'], cloud: '#fde2c4', cloudSh: '#c8a094', sun: [160, 600], glow: '#ffc880', sunCol: '#fff0c8',
    glaze: [['soft-light', 0.62, ['#ffb050', '#ffbc68']], ['multiply', 0.22, ['#fadcaa', '#eec8a0']]], shadow: '#4e4a3a', shadowA: 0.36, light: '#ffcc80', haze: '#f6d8b4', hazeK: 0.36 },
  sunset: { name: 'sunset', kind: 'eve', sky: ['#4c76bc', '#94b2d2', '#f4c4a0', '#fccc88'], cloud: '#fcd8bc', cloudSh: '#c08c90', sun: [1560, 620], glow: '#ffb870', sunCol: '#fff0c8',
    glaze: [['soft-light', 0.55, ['#ffae68', '#f8b880']], ['multiply', 0.22, ['#f8dcc0', '#e4bca4']]], shadow: '#4c4048', shadowA: 0.34, light: '#ffc078', haze: '#f2c8a8', hazeK: 0.4 },
  night: { name: 'night', kind: 'night', sky: ['#0e1838', '#1e3466', '#3a5688'], cloud: '#8090b8', cloudSh: '#2e3a66', moon: [420, 250],
    glaze: [['multiply', 0.9, ['#6a86bc', '#4a6496']], ['soft-light', 0.22, ['#1c2a5a']]], shadow: '#1c2448', shadowA: 0.3, light: '#c8d4f4', haze: '#4a5c8c', hazeK: 0.3 },
  goodnight: { name: 'goodnight', kind: 'in' },
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.morning);
// glaze a painted canvas (T maps world coords onto it) with the mood's list; keeps the canvas's own alpha
function glazeWith(c, m, T, y0 = -MY, y1 = H + MY) { for (const [op, a, cols] of m.glaze || []) atop(c, op, a, (g) => BIG(g, vGrad(g, y0, y1, cols)), T); }
const pageT = (g) => g.setTransform(RES, 0, 0, RES, M * RES, MY * RES);
function finish(c, seed = 5) { grain(c, 0.2, seed); return to8(c); }

// night-grade presets for the actor hooks ({ tint, lights: [[x, y, r, colour, a]] }, world coordinates)
export const NIGHT_GRADE = {
  road_evening: { tint: 'rgba(110,72,30,0.05)', lights: [[0, 620, 1400, '#ffd898', 0.14]] },
  road_windy: { tint: 'rgba(70,86,104,0.10)', lights: [] },
  sky_sunset: { tint: 'rgba(120,60,50,0.10)', lights: [[1560, 640, 1100, '#ffb870', 0.25]] },
  home_evening: { tint: 'rgba(90,46,14,0.12)', lights: [[700, 690, 900, '#ffa850', 0.3]] },
  home_goodnight: { tint: 'rgba(36,34,70,0.30)', lights: [[700, 700, 760, '#ff9a48', 0.3], [1500, 600, 700, '#ffd080', 0.34]] },
  cottage_sunset: { tint: 'rgba(110,60,60,0.12)', lights: [[1560, 620, 1000, '#ffb870', 0.25]] },
  cottage_night: { tint: 'rgba(22,36,84,0.40)', lights: [[420, 250, 1200, '#d4dcff', 0.16], [1000, 560, 500, '#ffb060', 0.3]] },
};

// ================================================================ SHARED PAINTERS
// A cumulus bank: a row of round puffs on a flat base. The puffs are inked first, then the union is filled opaque on top,
// so only the outer edge of the ink shows (the rigs' cloud style). Lit tops, blue-grey bellies; o.haze fades it to far.
function cloudBank(g, x0, x1, base, h, seed, o = {}) {
  const r = rng(seed), hz = o.haze || 0, hc = o.hazeCol || '#dfe8f0', col = (c) => mix(c, hc, hz), P = [];
  for (let x = x0; x < x1;) { const u = (x - x0) / (x1 - x0), rr = h * (0.3 + 0.55 * Math.sin(Math.PI * clamp(u * 1.05 - 0.02)) ** 0.7) * r.range(0.75, 1.15); P.push([x, base - rr * r.range(0.55, 0.95), rr]); x += rr * r.range(0.7, 1.1); }
  for (let k = 0; k < P.length * 0.5; k++) { const p = r.pick(P); P.push([p[0] + r.gauss(0, p[2] * 0.4), p[1] - p[2] * r.range(0.3, 0.7), p[2] * r.range(0.45, 0.7)]); }
  const shapes = P.map(([x, y, rr]) => ellipse(x, y, rr, rr * 0.9, 30)).concat([rect(x0, base - h * 0.25, x1, base)]);
  const all = (gg) => { gg.beginPath(); for (const e of shapes) { gg.moveTo(e[0][0], e[0][1]); for (const q of e) gg.lineTo(q[0], q[1]); gg.closePath(); } };
  if ((o.inkA ?? 0.5) > 0) for (const [i, e] of shapes.slice(0, P.length).entries()) penLine(g, e, { closed: true, color: o.ink || '#5a5a72', w: o.lw ?? 3, alpha: (o.inkA ?? 0.5) * (1 - hz), seed: seed + i, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 1)) });
  g.save(); all(g); g.clip();
  g.fillStyle = col(o.cloud || '#fbfbf8'); g.fillRect(x0 - h * 2, base - h * 3, x1 - x0 + h * 4, h * 3.2);
  for (const [x, y, rr] of P) { pool(g, x + rr * 0.15, y + rr * 0.55, rr * 1.1, rr * 0.55, col(o.shade || '#9eaac4'), 0.34); pool(g, x - rr * 0.25, y - rr * 0.35, rr * 0.6, rr * 0.4, col(o.lit || '#ffffff'), 0.8); }
  pool(g, (x0 + x1) / 2, base - h * 0.08, (x1 - x0) * 0.55, h * 0.3, col(o.shade || '#9eaac4'), 0.4);
  if (o.warm) pool(g, o.warm[0], o.warm[1], (x1 - x0) * 0.5, h, o.warmCol || '#ffd0a0', 0.45);
  g.restore();
  return P;
}
// a flat, soft far cloud streak
function streak(g, x, y, w, hh, col, a, seed) {
  const sh = smooth([[x - w, y + hh * 0.3], [x - w * 0.5, y - hh * 0.6], [x + w * 0.2, y - hh], [x + w, y], [x + w * 0.4, y + hh * 0.7], [x - w * 0.5, y + hh * 0.7]]);
  wash(g, sh, { color: col, opacity: a, seed, bleed: 0.06, layers: 10, edge: 0.1 });
}
// the sky gradient with brushed texture (no sun disc: the Sun is a character); a warm glow where the light comes from
function skyWash(g, m, o = {}) {
  const { hz = 700, seed = 3, x0 = -M, x1 = W + M, y0 = -MY, y1 = H + MY } = o, SW = x1 - x0 + 40;
  g.fillStyle = '#f4ecdc'; g.fillRect(x0 - 20, y0 - 10, SW, y1 - y0 + 20);
  g.globalAlpha = 0.94; g.fillStyle = vGrad(g, y0, hz + 40, m.sky); g.fillRect(x0 - 20, y0 - 10, SW, y1 - y0 + 20); g.globalAlpha = 1;
  if (m.kind === 'night') return;
  brushW(g, [[x0 - 40, y0 - 40], [x1 + 40, y0 - 40], [x1 + 40, hz + 60], [x0 - 40, hz + 60]], [m.sky[0], tint(m.sky[0], 0.25), m.sky[1], shade(m.sky[0], 0.05)],
    { seed, count: Math.round(60 * SW / 2100), width: [30, 90], len: [200, 640], alpha: [0.08, 0.18], base: 0.03, blur: 3, angle: () => -0.03, lifts: 0.22 });
  if (o.glow !== false && m.sun) { pool(g, o.gx ?? m.sun[0], o.gy ?? m.sun[1], 900, 520, m.glow, m.kind === 'eve' ? 0.55 : 0.35); }
}
// the night sky: deep blue, a teal-blue glow low down, a soft milky band, moonlit cloud wisps
function nightSkyWash(g, m, o = {}) {
  const { hz = 700, seed = 3 } = o, r = rng(seed);
  g.fillStyle = vGrad(g, -MY, hz + 60, m.sky); g.fillRect(-M - 20, -MY - 10, LW + 40, LH + 20);
  pool(g, W / 2, hz + 40, 1400, 260, '#5a7aa8', 0.45);
  const mn = o.moon || m.moon; pool(g, mn[0], mn[1], 700, 520, '#8ea4d8', 0.35);
  g.save(); g.filter = 'blur(28px)'; g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 24; i++) { const u = i / 23; g.fillStyle = `rgba(150,170,220,${r.range(0.05, 0.1)})`; g.beginPath(); g.ellipse(lerp(1900, 900, u) + r.gauss(0, 40), lerp(-40, hz - 120, u), r.range(80, 160), r.range(40, 70), 0.5, 0, TAU); g.fill(); }
  g.restore();
  for (let i = 0; i < 5; i++) { const x = r.range(-M, W + M), y = r.range(120, hz - 200); streak(g, x, y, r.range(160, 320), r.range(8, 14), m.cloudSh, 0.45, seed + 30 + i); glaze(g, ellipse(x, y - 4, 200, 8, 16), x, y - 6, 200, 8, '#a8b8e0', 0.35); }
}
// a little painted moon for windows
function moonDisc(g, x, y, r) { g.fillStyle = '#f7eed6'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(214,200,170,0.5)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, TAU); g.arc(x + r * 0.25, y + r * 0.3, r * 0.15, 0, TAU); g.fill(); }
function twinkles(g, t, n, area, seed = 3, k = 1) {
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const x = r.range(area.x0, area.x1), y = r.range(area.y0, area.y1), a = k * (0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i)), s = r.range(0.8, 2.2);
    g.fillStyle = `rgba(255,250,220,${0.85 * a})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); if (s > 1.8) { g.fillRect(x - s * 3, y - 0.4, s * 6, 0.8); g.fillRect(x - 0.4, y - s * 3, 0.8, s * 6); } }
  g.restore();
}
// patchwork fields inside a band shape: tilted quads of field colours, hedge lines between, the odd tree and haystack
function patchwork(g, band, x0, x1, y0, y1, seed, o = {}) {
  const r = rng(seed), cols = o.cols || ['#b8c882', '#a8be74', '#d8d484', '#c8c08c', '#9cb870', '#c4d290', '#e0d08c'], hz = o.haze || 0, hc = o.hazeCol || '#d8e0dc', col = (c) => mix(c, hc, hz);
  g.save(); path(g, band); g.clip();
  g.fillStyle = col('#a4b878'); g.fillRect(x0 - 50, y0 - 50, x1 - x0 + 100, y1 - y0 + 100);
  const rows = o.rows || 5; let yy = y0;
  for (let j = 0; j < rows; j++) {
    const hh = (y1 - y0) / rows * (0.6 + j * 0.25) , yb = Math.min(y1 + 40, yy + hh); let x = x0 - 60;
    while (x < x1 + 60) { const w = r.range(110, 260) * (0.7 + j * 0.25), sk = r.gauss(0, 30), q = [[x, yy], [x + w, yy + r.gauss(0, 6)], [x + w + sk, yb], [x + sk, yb]];
      wash(g, q, { color: col(r.pick(cols)), opacity: 0.95, seed: seed + j * 97 + Math.round(x), layers: 6, edge: 0.15, bleed: 0.01 });
      if (r() < 0.35) for (let k = 0; k < 6 + j * 2; k++) { const u = k / (6 + j * 2); g.strokeStyle = rgba(col('#8a9a5c'), 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(lerp(x, x + sk, 0) + u * w, yy + 2); g.lineTo(x + sk + u * w, yb - 2); g.stroke(); }
      x += w; }
    // the hedge line under this row, with little round trees on it
    const hl = []; for (let x2 = x0 - 60; x2 <= x1 + 60; x2 += 40) hl.push([x2, yb + r.gauss(0, 2)]);
    penLine(g, hl, { color: col('#4e6a38'), w: 3 + j * 1.2, alpha: 0.75, seed: seed + j });
    for (let k = 0; k < 4 + j * 2; k++) { const tx = r.range(x0, x1); roundTree(g, tx, yb + 2, 8 + j * 4, seed + 400 + j * 30 + k, { haze: hz + 0.1, hazeCol: hc, inkA: 0.25 }); }
    yy = yb;
  }
  g.restore();
}
// wind-whirled leaves (green, with the odd early gold) flying downwind; k 0..1; dir -1 left, 1 right
export function whirlLeaves(g, t, n, area, dir = -1, k = 1, seed = 5, s = 1) {
  if (k <= 0.02) return; const r = rng(seed), wdt = area.x1 - area.x0;
  for (let i = 0; i < n; i++) {
    const v = r.range(260, 520) * (0.4 + k), ph = r() * TAU, y0 = r.range(area.y0, area.y1), off = r() * wdt, sz = r.range(13, 21) * s, col = r.pick(['#6e9a44', '#7ea84c', '#8cb456', '#5e8a3e', '#c8b050']);
    const u = ((t * v + off) % wdt), x = dir < 0 ? area.x1 - u : area.x0 + u, y = y0 + Math.sin(t * 2.2 + ph) * 40 - Math.sin(u / wdt * Math.PI) * 60;
    const a = k * Math.min(1, u / 120, (wdt - u) / 120); if (a <= 0) continue;
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(t * 6 * (i % 2 ? 1 : -1) + ph); g.scale(1, Math.cos(t * 5 + ph) * 0.8 + 0.2);
    g.fillStyle = col; g.beginPath(); g.moveTo(-sz, 0); g.quadraticCurveTo(0, -sz * 0.6, sz, 0); g.quadraticCurveTo(0, sz * 0.6, -sz, 0); g.fill();
    g.strokeStyle = rgba(INKC, 0.6); g.lineWidth = 0.8; g.stroke(); g.beginPath(); g.moveTo(-sz, 0); g.lineTo(sz * 0.8, 0); g.stroke();
    g.restore();
  }
}
// wind streaks: a few soft curling white lines gusting along (k 0..1), for windy wide shots
export function windStreaks(g, t, area, dir = -1, k = 1, n = 6, seed = 9) {
  if (k <= 0.02) return; const r = rng(seed), wdt = area.x1 - area.x0 + 800;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const v = r.range(500, 800), y = r.range(area.y0, area.y1), off = r() * wdt, L = r.range(160, 320), u = (t * v + off) % wdt, xh = dir < 0 ? area.x1 + 400 - u : area.x0 - 400 + u;
    const pts = []; for (let q = 0; q <= 12; q++) { const v2 = q / 12, x = xh - dir * L * v2; pts.push([x, y + Math.sin(v2 * 5 + t * 3 + i) * 8 + (q > 9 ? -(q - 9) * 6 : 0)]); }
    g.strokeStyle = `rgba(255,255,255,${0.7 * k})`; g.lineWidth = 4; path(g, pts, false); g.stroke();
    g.strokeStyle = `rgba(90,106,142,${0.35 * k})`; g.lineWidth = 1.2; path(g, pts.map(([x, yy]) => [x, yy + 2.5]), false); g.stroke();
  }
  g.restore();
}

// ================================================================ 1. SKY
export const SKY = {
  wind: { x: 600, y: 400, s: 1.25, face: -1 },         // the Wind (left, facing right toward the Sun)
  sun: { x: 1360, y: 360, s: 1.15, face: 1 },          // the Sun (right, facing left toward the Wind)
  cloudBed: { x: 560, y: 470, s: 1.25 },               // the Wind flops here (wind3 flop + drawCloudBed at this root)
  road: { x: 900, y: 1010 },                           // the winding road far below (aim the breath here)
  setSun: { x: 1000, y: 735, s: 1.0 },                 // sunset: the Sun sinking behind the far hills, between the banks (o.behindLand)
  view: { wide: { cx: 960, cy: 540, z: 1 }, two: { cx: 970, cy: 420, z: 1.22 }, wind: { cx: 640, cy: 420, z: 1.7 }, sun: { cx: 1330, cy: 380, z: 1.7 }, flop: { cx: 600, cy: 470, z: 1.6 } },
  land: 790,                                           // the far hills' line
};
const SKYLAY = {};
let SKYBASE = null;
function skyLand(g) {
  const r = rng(5100);
  // far blue hills, then rolling green hills with patchwork, the winding road, a village with a church
  hillBand(g, hillLine(-M - 40, W + M + 40, 800, 60, 3, 40), H + MY, ['#a8bcc4', '#b4c4c8', '#9cb4bc', '#bcc8c4'], 5101, { inkA: 0.15, base: 0.85 });
  const h1 = hillLine(-M - 40, W + M + 40, 850, 50, 7, 30); const b1 = h1.concat([[W + M + 40, H + MY], [-M - 40, H + MY]]);
  patchwork(g, b1, -M, W + M, 830, 960, 5102, { rows: 3, haze: 0.35, hazeCol: '#d4e0dc' }); penLine(g, h1, { w: 1.2, alpha: 0.35, seed: 5103 });
  const h2 = hillLine(-M - 40, W + M + 40, 930, 70, 11, 30); const b2 = h2.concat([[W + M + 40, H + MY], [-M - 40, H + MY]]);
  patchwork(g, b2, -M, W + M, 900, H + MY, 5104, { rows: 3, haze: 0.12, hazeCol: '#d8e4dc' }); penLine(g, h2, { w: 1.4, alpha: 0.45, seed: 5105 });
  // the winding road: a pale ribbon from the bottom up and over the hills
  const road = smooth([[200, H + MY + 20], [420, 1060], [760, 1030], [900, 1000], [1080, 980], [1180, 950], [1060, 920], [1150, 890], [1320, 870], [1500, 850]], false, 8);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c, a] of [[16, '#a8946c', 0.5], [11, '#eadcb8', 0.95]]) { g.beginPath(); road.forEach(([x, y], i) => { const k = clamp((y - 840) / 240); g.lineWidth = w * (0.3 + 0.9 * k); if (!i) g.moveTo(x, y); else g.lineTo(x, y); }); g.strokeStyle = rgba(c, a); g.stroke(); }
  g.restore();
  // a village far off: a church tower, cottages, a windmill
  for (const [x, y, s] of [[1460, 862, 0.22], [1530, 868, 0.18], [1610, 858, 0.2]]) cottageFar(g, x, y, s, 5110 + x, { haze: 0.35, hazeCol: '#d8e0dc' });
  { const x = 1560, y = 852; solid(g, rect(x - 7, y - 46, x + 7, y), '#c8c0b0', 5120, { layers: 4 }); solid(g, smooth([[x - 9, y - 46], [x, y - 66], [x + 9, y - 46]]), '#8a8a90', 5121, { layers: 4 }); }
  { const x = 420, y = 876; solid(g, smooth([[x - 7, y], [x - 5, y - 40], [x + 5, y - 40], [x + 7, y]]), '#e0d8c4', 5122, { layers: 4 }); g.strokeStyle = rgba(INKC, 0.7); g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; g.beginPath(); g.moveTo(x, y - 36); g.lineTo(x + Math.cos(a) * 26, y - 36 + Math.sin(a) * 26); g.stroke(); } }
  for (let k = 0; k < 30; k++) { const x = r.range(-M, W + M), y = r.range(900, H + MY), sc = (y - 880) / 200; roundTree(g, x, y, 10 + sc * 10, 5130 + k, { inkA: 0.3 }); }
}
function skyBase() {
  if (SKYBASE) return SKYBASE;
  const land = tm('sky-land', () => hlayer((g) => skyLand(g)));
  // the mid cloud banks (left and right: the Wind's bank and the Sun's), drift a little
  const left = spriteOf([-M - 200, 300, 900, 760], (g) => { cloudBank(g, -M - 160, 820, 700, 170, 5201); cloudBank(g, -M - 120, 560, 740, 110, 5202); });
  const right = spriteOf([1100, 400, W + M + 200, 780], (g) => { cloudBank(g, 1180, W + M + 160, 740, 150, 5203); });
  const bed = spriteOf([SKY.cloudBed.x - 300, SKY.cloudBed.y - 40, SKY.cloudBed.x + 300, SKY.cloudBed.y + 170], (g) => cloudBank(g, SKY.cloudBed.x - 250, SKY.cloudBed.x + 260, SKY.cloudBed.y + 150, 110, 5204));
  return (SKYBASE = { land, left, right, bed });
}
export function skyLayers(mood = 'morning') {
  const m = MD(['morning', 'bright', 'sunset'].includes(mood) ? mood : 'morning');
  if (SKYLAY[m.name]) return SKYLAY[m.name];
  const B = skyBase();
  const back = tm('sky-back', () => hlayer((g) => {
    skyWash(g, m, { hz: 840, seed: 5301 });
    if (m.kind === 'eve') { const hg = vGrad(g, 400, 860, ['rgba(250,190,150,0)', 'rgba(252,196,140,0.5)', 'rgba(255,214,150,0.8)']); g.fillStyle = hg; g.fillRect(-M - 20, 400, LW + 40, 480); pool(g, SKY.setSun.x, 820, 700, 260, '#ffd8a0', 0.5); }
    const r = rng(5302), cl = m.kind === 'eve' ? '#f8d0b8' : m.cloud, cs = m.kind === 'eve' ? '#c4949a' : m.cloudSh;
    for (let i = 0; i < 9; i++) { const x = r.range(-M, W + M), y = r.range(80, 520); streak(g, x, y, r.range(160, 380), r.range(8, 16), cs, 0.35, 5310 + i); streak(g, x + 20, y - 6, r.range(140, 300), r.range(6, 12), cl, 0.6, 5320 + i); }
    // the far cloud bank on the horizon (hazy) and a second, nearer row
    cloudBank(g, -M - 100, 900, 820, 120, 5330, { haze: 0.55, hazeCol: m.sky[2], inkA: 0.3, shade: m.kind === 'eve' ? '#d4a0a0' : '#aab8d0', warm: m.kind === 'eve' ? [SKY.setSun.x, 800] : null });
    cloudBank(g, 1000, W + M + 100, 810, 100, 5331, { haze: 0.5, hazeCol: m.sky[2], inkA: 0.3, shade: m.kind === 'eve' ? '#d4a0a0' : '#aab8d0', warm: m.kind === 'eve' ? [SKY.setSun.x, 800] : null });
  }));
  const land = cloneC(B.land); glazeWith(land, m, pageT);
  TH.hazeBand(land, { ...m, sun: null }, 760, 960, 1.4);
  const gz = (S, sd) => { const c = cloneC(S.c); glazeWith(c, { glaze: m.kind === 'eve' ? [['multiply', 0.3, ['#ffd8c0', '#f0b8a8']], ['soft-light', 0.4, ['#ffb070']]] : m.glaze }, spriteT(S)); return { ...S, c: finish(c, sd) }; };
  return (SKYLAY[m.name] = { m, back: finish(back, 3), land: finish(land, 4), left: gz(B.left, 5), right: gz(B.right, 6), bed: gz(B.bed, 7) });
}
// one frame of the sky. Front puffs (rig-style clouds) drift across; the banks drift slowly and breathe.
export function drawSky(g, t, c, mood = 'morning', o = {}) {
  const L = skyLayers(mood), m = L.m, amb = o.ambient !== false, wa = o.windAmt ?? 0, eve = m.kind === 'eve';
  drawH(g, c, L.back);
  if (o.behindLand) { cam(g, c, 1); o.behindLand(g); }
  drawH(g, c, L.land);
  cam(g, c, 1);
  const dr = Math.sin(t * 0.05) * 30 + t * 2;
  g.save(); g.translate(dr * 0.6 - 10, 0); drawS(g, L.right); g.restore();
  g.save(); g.translate(-dr * 0.4, 0); drawS(g, L.left); g.restore();
  if (o.bed !== false) drawS(g, L.bed);
  if (amb) { cam(g, c, 1); if (!eve) sunMotes(g, t, 12, { x0: 200, x1: 1800, y0: 120, y1: 700 }, 5, 0.6); windStreaks(g, t, { x0: -M, x1: W + M, y0: 150, y1: 720 }, o.dir ?? -1, wa); }
  gradeActors(g, eve && o.grade !== false ? NIGHT_GRADE.sky_sunset : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (o.clouds !== false) {
    cam(g, c, 1); const sp = (o.drift ?? 1) * (6 + 40 * wa);
    for (const [x0, y, w, h, sd] of [[200, 130, 260, 80, 21], [1150, 90, 300, 90, 22], [1700, 640, 340, 100, 23], [-60, 700, 360, 110, 24]]) {
      const x = ((x0 + t * sp + 400) % (W + 800)) - 400; drawCloud(g, x, y, w, h, { seed: sd, t, res: 1.5 });
    }
  }
  if (o.after) { cam(g, c, 1); o.after(g); }
}

// ================================================================ 2. ROAD
// The road world wraps every PER px; strips wrap at their own periods. World x 0 at camX 0 = the screen's left edge.
const PER = 3600, PAR = { far: 0.12, mid: 0.35, field: 0.7, near: 1, front: 1.3 };
const SPER = { far: 2600, mid: 3000, field: 3200, near: PER, front: 3000 };
const TX = 1500, TGY = 802;                                     // the apple tree's foot (world)
const roadTop = (x) => 832 + 10 * Math.sin(x / PER * TAU * 2 + 1) + 6 * Math.sin(x / PER * TAU * 5);
const roadBot = (x) => 936 + 14 * Math.sin(x / PER * TAU * 3 + 2);
const walkW = (x) => roadTop(x) + 50;
const wrapX = (x) => ((x % PER) + PER) % PER;
export const ROAD = {
  s: 0.85, period: PER, par: PAR,
  walkY: (x, camX = 0) => walkW(wrapX(x + camX)),
  toScreen: (wx, camX = 0) => wx - camX,
  toWorld: (x, camX = 0) => x + camX,
  tree: { x: TX, y: TGY, shade: { x: TX - 150, y: 812 }, coat: { x: TX - 150, y: 818 }, pup: { x: TX - 330, y: 818 }, apples: { x: TX + 60, y: 640 } },
  stile: { x: 960, y: 790 }, gate: { x: 360, y: 790 }, post: { x: 2330, y: 812 },
  sheepField: { x0: 560, x1: 1340 }, sheepS: 0.38,
  cams: { start: 0, sheep: 0, tree: 520, stile: 0, post: 1500, wind: -900 },
  // framings at cams.start (tree: at cams.tree)
  view: { wide: { cx: 960, cy: 540, z: 1 }, walk: { cx: 960, cy: 650, z: 1.5 }, tree: { cx: 900, cy: 640, z: 1.55 }, sheep: { cx: 820, cy: 660, z: 1.6 },
    sky: { cx: 960, cy: 470, z: 1.05 }, stile: { cx: 900, cy: 660, z: 1.5 }, wind: { cx: 1060, cy: 500, z: 1.18 } },   // wind: at cams.wind (no tree: open sky, the sheep on the right)
};
// the sheep: round wool puffs (inked, then filled so only the outline shows), a soft grey face with button eyes, little
// black legs. fluff 0..1 puffs the wool out like a dandelion clock (bigger, spikier, tufts blowing off downwind).
export function drawSheep(g, t, x, y, s = 1, o = {}) {
  const fl = clamp(o.fluff ?? 0), F = (o.face ?? 1) < 0 ? -1 : 1, sd = o.seed ?? 1, r = rng(sd), graze = clamp(o.graze ?? 0), wd = o.windDir ?? -1;
  g.save(); g.translate(x, y); g.scale(F * s, s);
  // shadow
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(60,70,40,0.25)'; g.beginPath(); g.ellipse(0, 2, 80 + 20 * fl, 10, 0, 0, TAU); g.fill(); g.restore();
  // legs
  g.strokeStyle = '#2e2622'; g.lineCap = 'round'; g.lineWidth = 9;
  for (const [lx, ph] of [[-48, 0], [-28, 1.5], [36, 3], [52, 4.5]]) { g.beginPath(); g.moveTo(lx, -50); g.lineTo(lx + Math.sin(t * 0.5 + ph + sd) * 1.5, -2); g.stroke(); }
  // wool: fluff swells the fleece itself (about 1.3x at 1): the scallops grow and stream downwind, a tail of puffs trails
  // off the downwind side, and little tufts lift away (the "fluffed up like dandelions" joke)
  const dw = wd * F, N = 16, P = [], gr = 1 + 0.3 * fl, cy0 = -82 - 12 * fl, sh = (k) => 1 + 0.05 * Math.sin(t * 6 + k * 1.7) * fl;
  for (let k = 0; k < N; k++) { const a = k / N * TAU, ca = Math.cos(a), down = Math.max(0, ca * dw), rr = (24 + 4 * Math.sin(k * 2.3 + sd)) * gr * (1 + 0.3 * fl * down);
    P.push([(ca * 62 + 4) * gr + dw * fl * 16 * down * (1 + 0.25 * Math.sin(t * 5 + k)), cy0 + Math.sin(a) * 40 * gr - 6 * fl * down, rr * sh(k)]); }
  P.push([4, cy0, 50 * gr]);
  if (fl > 0.05) for (let k = 0; k < 4; k++) { const u = (k + 1) / 4; P.push([4 + dw * (60 * gr + 34 * u * fl + 8 * Math.sin(t * 4 + k)), cy0 + ((k % 2) ? -1 : 1) * 18 * gr - 8 * k * fl, (30 - 5 * k) * gr * Math.min(1, fl * 2) * sh(k + 20)]); }
  for (const [px, py, pr] of P) { g.strokeStyle = rgba('#5a5048', 0.7); g.lineWidth = 3.2; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.stroke(); }
  g.save(); g.beginPath(); for (const [px, py, pr] of P) { g.moveTo(px + pr, py); g.arc(px, py, pr, 0, TAU); } g.clip();
  g.fillStyle = '#f6f1e6'; g.fillRect(-160, -200, 320, 200);
  g.fillStyle = 'rgba(190,180,170,0.45)'; g.beginPath(); g.ellipse(10, -48, 90 * gr, 30, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-6, -112, 50, 18, 0, 0, TAU); g.fill();
  for (const [px, py, pr] of P) { g.strokeStyle = 'rgba(170,158,146,0.35)'; g.lineWidth = 1.4; g.beginPath(); g.arc(px - 3, py + 2, pr * 0.55, 0.4, 2.6); g.stroke(); }
  g.restore();
  // tufts lifting off downwind (opaque little scalloped puffs; they shrink away instead of fading)
  if (fl > 0.2) for (let k = 0; k < 3; k++) { const u = ((t * 0.45 + k / 3 + sd * 0.13) % 1), z = 13 * Math.sin(u * Math.PI) ** 0.6 * fl; if (z < 2) continue;
    const tx = 4 + dw * (70 * gr + u * 240), ty = cy0 - 40 - u * 110 + 14 * Math.sin(t * 3 + k);
    const pf = [[tx - z * 0.7, ty + z * 0.2, z * 0.7], [tx + z * 0.6, ty + z * 0.15, z * 0.65], [tx, ty - z * 0.35, z * 0.8]];
    for (const [px, py, pr] of pf) { g.strokeStyle = rgba('#5a5048', 0.7); g.lineWidth = 2.4; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.stroke(); }
    g.fillStyle = '#f8f4ea'; g.beginPath(); for (const [px, py, pr] of pf) { g.moveTo(px + pr, py); g.arc(px, py, pr, 0, TAU); } g.fill(); }
  // head: a soft grey-brown face, ears out, button eyes, a pink nose (head drops when grazing)
  const hx = -78 - 18 * fl, hy = -84 + graze * 52 + Math.sin(t * 1.1 + sd) * 2;
  g.save(); g.translate(hx, hy); g.rotate(-0.25 + graze * -0.5);
  for (const sx of [-1, 1]) { g.save(); g.rotate(sx * 0.4 + 0.08 * Math.sin(t * 2 + sd)); g.fillStyle = '#5a4c46'; g.beginPath(); g.ellipse(sx * 4, -20, 9, 20, sx * 1.1 + 0.3, 0, TAU); g.fill(); g.restore(); }
  g.fillStyle = '#6a5c54'; g.beginPath(); g.ellipse(-6, 4, 21, 27, 0.35, 0, TAU); g.fill(); g.strokeStyle = rgba(INKC, 0.75); g.lineWidth = 2; g.stroke();
  g.fillStyle = '#f6f1e6'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-4 + (k - 2) * 7, -20 + Math.abs(k - 2) * 2, 7 + fl * 3, 0, TAU); g.fill(); }
  g.fillStyle = '#171110'; for (const ex of [-14, 4]) { g.beginPath(); g.arc(ex, -2, 3.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(ex - 1, -3.2, 1.1, 0, TAU); g.fill(); g.fillStyle = '#171110'; }
  g.fillStyle = '#e8a0a0'; g.beginPath(); g.ellipse(-16, 20, 5, 3.5, 0.3, 0, TAU); g.fill();
  g.restore();
  g.restore();
}
// golden rim light from a low sun on the LEFT: the left edges of everything painted on c (d px wide) catch the light
function rimLight(c, d, col, a) {
  const w = c.width, h = c.height, tmp = canvas(w, h, false), t = tmp.getContext('2d');
  t.drawImage(c, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'destination-out'; t.drawImage(c, d, d * 0.25);
  const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.filter = 'blur(3px)'; g.drawImage(tmp, 0, 0); g.restore();
}
// long evening shadows of the actors: their silhouette, flipped about the ground line gy and stretched to the RIGHT
let LSC = null;
function longShadow(g, fn, gy, k = 1.7, col = 'rgba(78,64,40,0.36)') {
  const cv = g.canvas; if (!LSC || LSC.width !== cv.width || LSC.height !== cv.height) LSC = canvas(cv.width, cv.height, false);
  const og = LSC.getContext('2d'); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, LSC.width, LSC.height); og.setTransform(g.getTransform()); fn(og);
  og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'source-in'; og.fillStyle = col; og.fillRect(0, 0, LSC.width, LSC.height); og.globalCompositeOperation = 'source-over';
  const T = g.getTransform(), Y0 = T.d * gy + T.f;
  g.save(); g.setTransform(1, 0, -k, -0.22, k * Y0, 1.22 * Y0); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(4px)'; g.drawImage(LSC, 0, 0); g.restore();
}
// ---- strips (period w, painted three times so the seams wrap)
function stripC(w, y0, y1) { const c = canvas(w * RES, (y1 - y0) * RES, false), g = c.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, -y0 * RES); return { c, g, w, y0, y1 }; }
function wrapPaint(st, fn) { for (const dx of [-st.w, 0, st.w]) { st.g.save(); st.g.translate(dx, 0); fn(st.g); st.g.restore(); } }
function drawStrip(g, st, off) { const o = ((off % st.w) + st.w) % st.w; for (let x = -o - st.w; x < W + M + st.w; x += st.w) if (x + st.w > -M - 40 && x < W + M + 40) g.drawImage(st.c, x, st.y0, st.w, st.y1 - st.y0); }
const stT = (st) => (g) => g.setTransform(RES, 0, 0, RES, 0, -st.y0 * RES);
function roadFar(g) {
  const w = SPER.far, r = rng(6100);
  hillBand(g, hillLine(-200, w + 200, 490, 70, 2, 40, TAU / w * 2), 760, ['#9cb0c4', '#a8bccc', '#94aabe', '#b0c0cc'], 6101, { inkA: 0.18, base: 0.8 });
  const h = hillLine(-200, w + 200, 545, 70, 5, 30, TAU / w * 3);
  hillBand(g, h, 760, ['#a4b88c', '#b0c094', '#9cb488', '#bcc898'], 6102, { inkA: 0.25, base: 0.85 });
  // the road winding up and over the far hill toward home, a tiny cottage with smoke on the top
  const hx = 1900, road = smooth([[hx - 460, 610], [hx - 300, 598], [hx - 340, 580], [hx - 170, 566], [hx - 60, 550], [hx, LM.yOn(h, hx) + 6]], false, 8);
  g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(236,222,186,0.9)'; road.forEach(([x, y], i) => { if (i) { g.lineWidth = 3 + (y - 500) * 0.06; g.beginPath(); g.moveTo(...road[i - 1]); g.lineTo(x, y); g.stroke(); } }); g.restore();
  cottageFar(g, hx + 40, LM.yOn(h, hx + 40) + 4, 0.3, 6103, { haze: 0.3, hazeCol: '#d4dce0' });
  for (let k = 0; k < 40; k++) { const x = r.range(0, w), y = LM.yOn(h, x) + r.range(10, 140); roundTree(g, x, y, r.range(6, 12), 6110 + k, { haze: 0.35, hazeCol: '#d4dce0', inkA: 0.2 }); }
}
function roadMid(g) {
  const w = SPER.mid, r = rng(6200), h = hillLine(-200, w + 200, 612, 40, 9, 30, TAU / w * 4);
  const band = h.concat([[w + 200, 800], [-200, 800]]);
  patchwork(g, band, -200, w + 200, 572, 760, 6201, { rows: 3, haze: 0.2, hazeCol: '#dfe6e0' });
  penLine(g, h, { w: 1.2, alpha: 0.35, seed: 6202 });
  for (let k = 0; k < 9; k++) { const x = r.range(0, w); roundTree(g, x, LM.yOn(h, x) + 30, r.range(22, 36), 6210 + k, { haze: 0.2, hazeCol: '#dfe6e0' }); }
  hedge(g, -200, w + 200, 640, 18, 6220, { haze: 0.25, hazeCol: '#dfe6e0', inkA: 0.25 });
}
function roadField(g) {
  const w = SPER.field, r = rng(6300), top = hillLine(-200, w + 200, 664, 30, 13, 30, TAU / w * 3);
  const band = top.concat([[w + 200, 830], [-200, 830]]);
  brushW(g, band, ['#a2bc6c', '#94b062', '#b0c478', '#8aa85c'], { seed: 6301, count: 220, width: [16, 50], len: [60, 260], alpha: [0.16, 0.3], base: 0.95, under: true, angle: () => r.gauss(-0.02, 0.05) });
  // the meadow's far hedge along its top, and a few big trees
  hedge(g, -200, w + 200, LM.yOn(top, 0) + 6, 34, 6302, { inkA: 0.35 });
  for (const x of [300, 1650, 2700]) roundTree(g, x, LM.yOn(top, x) + 20, 60, 6310 + x, { inkA: 0.45 });
  for (let k = 0; k < 160; k++) { const x = r.range(0, w), y = r.range(LM.yOn(top, x) + 20, 820); g.fillStyle = rgba(r.pick(['#fbf6ea', '#f2c840', '#fbf6ea']), 0.85); g.beginPath(); g.arc(x, y, 1.6 + (y - 640) / 120, 0, TAU); g.fill(); }
}
// the apple tree (a sprite: it sways in the wind), with red apples on the front clumps
function appleTreePaint(g) {
  const cols = ['#5e8a3e', '#6e9a44', '#4e7a36', '#82a84e'];
  const T = paintTree(g, TX, TGY, 1.1, 6400, { cols, h: 290, tw: 96, lean: -0.05, lw: 56, shadow: false,
    limbs: [[-2.75, 300, 0.7], [-2.35, 280, 0.9], [-1.75, 240, 1], [-1.2, 270, 0.92], [-0.6, 300, 0.75], [-0.3, 220, 0.55]] });
  const r = rng(6401);
  for (const [cx, cy, rr] of T.clumps) for (let k = 0; k < 3; k++) {
    if (r() < 0.25) continue; const a = r() * TAU, d = r.range(0.2, 0.75) * rr, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.7 + rr * 0.15, R = r.range(7.5, 10);
    g.fillStyle = '#c83a2c'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,20,20,0.5)'; g.beginPath(); g.arc(x + R * 0.3, y + R * 0.35, R * 0.6, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,240,220,0.85)'; g.beginPath(); g.arc(x - R * 0.4, y - R * 0.35, R * 0.25, 0, TAU); g.fill();
    g.strokeStyle = rgba(INKC, 0.7); g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x, y - R); g.lineTo(x + 2, y - R - 6); g.stroke();
  }
  return T;
}
function roadNear(g) {
  const r = rng(6500), w = PER;
  // the back verge (from the wall's foot to the road), the road, the front verge
  const verge = [[-200, 760]]; for (let x = -200; x <= w + 200; x += 40) verge.push([x, 762 + 4 * Math.sin(x * 0.01)]); verge.push([w + 200, 1000], [-200, 1000]);
  brushW(g, verge, ['#8eaa5c', '#7e9c52', '#9cb468', '#a8b86c'], { seed: 6501, count: 300, width: [16, 50], len: [50, 220], alpha: [0.18, 0.34], base: 0.95, under: true, angle: () => r.gauss(0, 0.05) });
  const road = []; for (let x = -200; x <= w + 200; x += 20) road.push([x, roadTop(x)]); for (let x = w + 200; x >= -200; x -= 20) road.push([x, roadBot(x)]);
  brushW(g, road, ['#e2cfa6', '#d6c29a', '#e8d8b6', '#ccb48c'], { seed: 6502, count: 380, width: [10, 30], len: [40, 160], angle: () => r.gauss(-0.01, 0.03), alpha: [0.14, 0.3], base: 0.85, under: '#ecdcb8' });
  // ruts, the worn pale middle, stones, grass down the crown, inked edges
  g.save(); g.filter = 'blur(5px)'; for (const [dy, c, lw] of [[20, 'rgba(160,130,90,0.3)', 7], [64, 'rgba(160,130,90,0.3)', 8], [42, 'rgba(252,244,222,0.5)', 22]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let x = -200; x <= w + 200; x += 20) g.lineTo(x, roadTop(x) + dy * (roadBot(x) - roadTop(x)) / 100); g.stroke(); } g.restore();
  const top = [], bot = []; for (let x = -200; x <= w + 200; x += 20) { top.push([x, roadTop(x)]); bot.push([x, roadBot(x)]); }
  ink(g, top, { width: 1.1, alpha: 0.45, gaps: 1.6, seed: 6503 }); ink(g, bot, { width: 1.3, alpha: 0.5, gaps: 1.4, seed: 6504 });
  for (let k = 0; k < 140; k++) { const x = r.range(-100, w + 100), y = r.range(roadTop(x) + 6, roadBot(x) - 4); stone(g, x, y, r.range(4, 11), r.range(3, 6), r.pick(['#c8bca8', '#b4aca0', '#d4c8b0', '#a8a4a4']), 6510 + k, { lw: 0.7, inkA: 0.45 }); }
  for (let k = 0; k < 50; k++) { const x = r.range(-100, w + 100); LM.tallGrass(g, x - 6, x + 6, roadTop(x) + r.range(-2, 4), r.range(14, 30), 4, 6700 + k, { sc: 0.8, inkK: 0.3 }); LM.tallGrass(g, x - 6, x + 6, roadBot(x) + r.range(0, 8), r.range(16, 34), 4, 6900 + k, { sc: 0.9, inkK: 0.3 }); }
  // the front verge below the road
  const fv = []; for (let x = -200; x <= w + 200; x += 40) fv.push([x, roadBot(x) + 2]); fv.push([w + 200, H + MY + 20], [-200, H + MY + 20]);
  brushW(g, fv, ['#7a9a4c', '#6e8e46', '#86a656', '#94ac5e'], { seed: 6505, count: 260, width: [16, 50], len: [60, 240], alpha: [0.2, 0.36], base: 0.95, under: true, angle: () => r.gauss(0, 0.05) });
  for (let k = 0; k < 70; k++) flowerAt(g, r.range(0, w), r.range(960, 1060), r.range(0.9, 1.3), r.pick([0, 0, 1, 2, 4]), 6520 + k);
  // the dry-stone wall (the sheep field) from x 520 to 1420, and again from 2600 to 3300: coursed stones, a cope of
  // upright stones; the stile over it at ROAD.stile
  for (const [x0, x1] of [[520, 1420], [2580, 3320]]) {
    const wall = [[x0, 770], [x0 + 6, 706], [x1 - 6, 704], [x1, 770]];
    solid(g, LM.dz(wall), '#a8a094', 6530 + x0, { layers: 6 });
    for (let row = 0; row < 4; row++) for (let x = x0 + r.range(0, 30); x < x1 - 10; x += r.range(26, 46)) stone(g, x, 760 - row * 14, r.range(24, 40), r.range(11, 15), r.pick(['#c8bca8', '#b8b0a4', '#d0c4b0', '#a8a49c', '#bcb4a0']), 6540 + row * 100 + Math.round(x), { lw: 0.9, inkA: 0.55 });
    for (let x = x0 + 8; x < x1 - 8; x += r.range(12, 17)) stone(g, x, 700, r.range(10, 14), r.range(18, 24), r.pick(['#b8b0a4', '#a8a49c', '#c4bcac']), 6600 + Math.round(x), { lw: 0.8, inkA: 0.6 });
    for (let k = 0; k < (x1 - x0) / 30; k++) { const x = r.range(x0, x1); g.fillStyle = rgba(r.pick(['#8aa458', '#9ab060', '#c4c488']), 0.6); g.beginPath(); g.ellipse(x, r.range(700, 760), r.range(6, 14), r.range(3, 6), 0, 0, TAU); g.fill(); }
    LM.tallGrass(g, x0, x1, 772, 40, Math.round((x1 - x0) / 8), 6620 + x0, { sc: 1, inkK: 0.25 });
  }
  // the stile: two posts, two steps and a rail over the wall
  { const { x } = ROAD.stile, wood = '#8a6a48';
    for (const px of [x - 70, x + 70]) { const p = rect(px - 9, 640, px + 9, 792); solid(g, p, wood, 6650 + px, { layers: 5 }); outline(g, p, { w: 1.6 }); }
    const rail = rect(x - 86, 652, x + 86, 666); solid(g, rail, '#9a7a58', 6653); outline(g, rail, { w: 1.6 });
    for (const [sx, sy, sw] of [[x - 30, 760, 70], [x + 30, 728, 70]]) { const st = rect(sx - sw / 2, sy - 10, sx + sw / 2, sy); solid(g, st, '#a88660', 6654 + sx); outline(g, st, { w: 1.6 }); }
    hatch(g, rect(x - 86, 652, x + 86, 666), { color: INKC, count: 8, len: 40, width: 0.7, alpha: 0.4, seed: 6656, dir: () => 0, curve: 0 }); }
  // the finger post pointing on, toward home (right): a post with an arrow board and a little painted house
  { const { x, y } = ROAD.post; const p = rect(x - 8, 600, x + 8, y); solid(g, p, '#7a5e44', 6660, { layers: 5 }); outline(g, p, { w: 1.6 });
    const b = LM.dz([[x - 14, 610], [x + 120, 610], [x + 146, 630], [x + 120, 650], [x - 14, 650]]); solid(g, b, '#efe4c8', 6661); outline(g, b, { w: 1.8 });
    solid(g, LM.dz([[x + 50, 640], [x + 50, 626], [x + 62, 616], [x + 74, 626], [x + 74, 640]]), '#c84a3a', 6662, { layers: 3 }); penLine(g, [[x + 6, 630], [x + 40, 630]], { w: 2, alpha: 0.7 });
    LM.tallGrass(g, x - 30, x + 30, y + 2, 40, 14, 6663, { sc: 1 }); }
  // fallen apples in the grass under the tree, a few big daisy-clumps along the back verge (painted, closed buds)
  for (const [ax, ay] of [[TX + 90, 812], [TX + 140, 818], [TX - 260, 808]]) { g.fillStyle = '#c03828'; g.beginPath(); g.arc(ax, ay - 8, 9, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,220,0.8)'; g.beginPath(); g.arc(ax - 3, ay - 11, 2.4, 0, TAU); g.fill(); g.strokeStyle = rgba(INKC, 0.7); g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay - 8, 9, 0, TAU); g.stroke(); }
  for (let k = 0; k < 18; k++) { const x = r.range(0, w); bladeTuftBack(g, x, 790 + r.range(-10, 20), r.range(30, 60), 6670 + k); }
}
function bladeTuftBack(g, x, y, h, seed) { const r = rng(seed); g.save(); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + r.gauss(0, 0.35), l = h * r.range(0.5, 1); g.strokeStyle = rgba(r.pick(['#5e7a3e', '#6e8a46', '#7a9a4e', '#4e6a34']), 0.85); g.lineWidth = r.range(2, 4); g.beginPath(); g.moveTo(x + r.gauss(0, 5), y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l + r.gauss(0, 6), y + Math.sin(a) * l); g.stroke(); } g.restore(); }
// the hedgerows: a band of hawthorn and hazel clumps on the near plane (a sprite strip that tosses in the wind), the
// gaps left for the walls; the five-bar gate in the first one
function roadHedge(g) {
  const r = rng(6800);
  for (const [x0, x1, h] of [[-160, 540, 190], [1400, 2600, 170], [3300, 3780, 190]]) {
    for (let x = x0; x < x1; x += r.range(50, 80)) { const R = h * r.range(0.3, 0.4); roundTree(g, x, 790, R, 6810 + Math.round(x), { tall: 0.85 + r.range(0, 0.2), squash: 0.85, inkA: 0.45, cols: ['#4e7036', '#5a7e3e', '#668a44', '#46663a'] }); }
    for (let k = 0; k < (x1 - x0) / 10; k++) { g.fillStyle = `rgba(252,246,236,${r.range(0.5, 0.9)})`; g.beginPath(); g.arc(r.range(x0, x1), 790 - r.range(30, h * 0.9), r.range(1.4, 2.8), 0, TAU); g.fill(); }
    for (let k = 0; k < (x1 - x0) / 60; k++) { const x = r.range(x0, x1); g.fillStyle = '#b83828'; g.beginPath(); g.arc(x, 790 - r.range(40, h * 0.7), 3, 0, TAU); g.fill(); }
  }
  // the five-bar gate (closed) in the first hedge, with its posts
  { const { x } = ROAD.gate, wood = '#c8b090';
    for (const px of [x - 110, x + 110]) { const p = rect(px - 11, 650, px + 11, 795); solid(g, p, '#8a6a48', 6850 + px, { layers: 5 }); outline(g, p, { w: 1.8 }); }
    for (let k = 0; k < 5; k++) { const y = 676 + k * 22, b = rect(x - 100, y - 5, x + 100, y + 5); solid(g, b, wood, 6852 + k, { layers: 3 }); outline(g, b, { w: 1.2, a: 0.6 }); }
    for (const [a, b] of [[[x - 100, 766], [x + 100, 676]], [[x - 4, 676], [x - 4, 766]]]) { penLine(g, [a, b], { w: 7, color: wood, alpha: 1 }); penLine(g, [a, b], { w: 1.2, alpha: 0.6 }); } }
}
function roadFront(g) {
  const w = SPER.front, r = rng(6900);
  // clumps in the foreground at intervals (corners of most framings): tall grass, dock leaves, a poppy or two
  for (const cx of [60, 1780, 2480]) {
    LM.tallGrass(g, cx - 140, cx + 140, 1120, 230, 50, 6910 + cx, { sc: 1.6, inkK: 0.25, lean: 0.05 });
    for (let k = 0; k < 4; k++) { const x = cx + r.range(-120, 120), y = 1110; bladeTuftBack(g, x, y, r.range(90, 160), 6930 + cx + k); }
    flowerAt(g, cx + r.range(-80, 80), 1080, 2.2, 2, 6950 + cx); flowerAt(g, cx + r.range(-80, 80), 1090, 2.4, 0, 6960 + cx);
  }
}
const RLAY = {}; let RBASE = null;
function roadBase() {
  if (RBASE) return RBASE;
  const S = {};
  for (const [k, y0, y1, fn] of [['far', 380, 780, roadFar], ['mid', 540, 820, roadMid], ['field', 560, 840, roadField], ['near', 600, H + MY, roadNear], ['hedge', 560, 820, roadHedge], ['front', 860, H + MY, roadFront]]) {
    S[k] = tm('road-' + k, () => { const st = stripC(k === 'hedge' ? PER : SPER[k], y0, y1); wrapPaint(st, fn); return st; });
  }
  S.tree = tm('road-tree', () => spriteOf([TX - 620, -MY - 60, TX + 640, TGY + 40], (g) => appleTreePaint(g)));
  // live props (positions in their plane's world coordinates)
  const r = rng(7000);
  S.sheep = [[600, 716, 1, 1], [760, 722, -1, 0.92], [900, 716, 1, 1], [1040, 728, 1, 1.12], [1200, 718, -1, 0.95], [1320, 724, 1, 1.05], [2280, 730, 1, 1.12], [2440, 720, -1, 1]].map(([x, y, f, k], i) => ({ x, y, f, k, sd: 7010 + i }));
  S.grass = []; for (let i = 0; i < 280; i++) { const x = r.range(0, PER), back = r() < 0.5; S.grass.push({ x, y: back ? r.range(786, 816) : roadBot(x) + r.range(10, 60), h: back ? r.range(60, 110) : r.range(80, 150), kind: i % 3, c: i % 4, ph: r() * TAU, s: back ? 1.3 : 1.6 }); }
  S.daisies = []; for (let i = 0; i < 70; i++) { const x = r.range(0, PER), back = r() < 0.55; S.daisies.push({ x, y: back ? r.range(790, 826) : roadBot(x) + r.range(18, 90), s: back ? r.range(10, 13) : r.range(14, 20), ph: r() * TAU }); }
  return (RBASE = S);
}
const RDEF = { morning: { wind: 0.15, sun: 0.6 }, windy: { wind: 0.85, sun: 0.05 }, sunny: { wind: 0.08, sun: 1 }, evening: { wind: 0.12, sun: 0.45 } };
export function roadLayers(mood = 'morning') {
  const m = MD(RDEF[mood] ? mood : 'morning'); if (RLAY[m.name]) return RLAY[m.name];
  const B = roadBase();
  const sky = tm('road-sky', () => hlayer((g) => {
    skyWash(g, m, { hz: 760, seed: 7101, gx: m.name === 'evening' ? 160 : 1300, gy: m.name === 'evening' ? 620 : 140 });
    const r = rng(7102), cl = m.cloud, cs = m.cloudSh;
    for (let i = 0; i < (m.name === 'windy' ? 14 : 7); i++) { const x = r.range(-M, W + M), y = r.range(60, 480); streak(g, x, y, r.range(160, 380), r.range(8, 16), cs, 0.35, 7110 + i); streak(g, x + 20, y - 6, r.range(140, 300), r.range(6, 12), cl, 0.6, 7120 + i); }
    if (m.name === 'windy') for (let i = 0; i < 4; i++) cloudBank(g, -M + i * 560, -M + i * 560 + 460, 330 + (i % 2) * 120, 90, 7130 + i, { cloud: '#e8eaee', shade: '#7c88a0', inkA: 0.35 });
    else cloudBank(g, -M - 80, 760, 560, 90, 7140, { haze: 0.35, hazeCol: m.sky[2], inkA: 0.3, shade: m.kind === 'eve' ? '#d0a098' : '#a8b8d0', warm: m.kind === 'eve' ? [200, 540] : null });
    if (m.kind === 'eve') { pool(g, 160, 640, 900, 260, '#ffc878', 0.55); pool(g, 160, 660, 300, 140, '#fff0c0', 0.6); g.fillStyle = vGrad(g, 360, 760, ['rgba(252,196,130,0)', 'rgba(255,204,130,0.6)', 'rgba(255,214,140,0.9)']); g.fillRect(-M - 20, 380, LW + 40, 400); }
  }));
  const gz = (st, sd, hazeK = 0) => { const c = cloneC(st.c); glazeWith(c, m, stT(st)); if (hazeK) TH.hazeBand(c, { ...m, sun: null }, st.y0, st.y1, hazeK, stT(st)); return { ...st, c: finish(c, sd), g: null }; };
  const L = { m, sky: finish(sky, 2), far: gz(B.far, 3, 1.3), mid: gz(B.mid, 4, 0.7), field: gz(B.field, 5), hedge: gz(B.hedge, 6), front: gz(B.front, 8) };
  // the near strip + the mood's shadows (long in the evening, faint when windy) and light
  { const st = B.near, c = cloneC(st.c); glazeWith(c, m, stT(st));
    lightPass(c, (g) => { for (const dx of [-PER, 0, PER]) { g.save(); g.translate(dx, 0);
      const eve = m.name === 'evening', sx = m.name === 'morning' ? 120 : 20, k = m.name === 'windy' ? 0.35 : 1;
      if (eve) {   // the low sun on the LEFT: long shadows stretching right from the tree, the posts and the hedges
        const post = (px, by, L, w = 12) => LM.dz([[px - w / 2, by], [px + w / 2, by], [px + L + w, by + 16], [px + L - w * 0.3, by + 18]]);
        TH.castShadow(g, [ellipse(TX + 620, 832, 760, 30, 28), post(TX, 806, 900, 70), post(ROAD.stile.x - 70, 792, 300), post(ROAD.stile.x + 70, 792, 300), post(ROAD.post.x, 812, 340), post(ROAD.gate.x - 110, 794, 280, 16), post(ROAD.gate.x + 110, 794, 280, 16),
          rect(-200, 772, 540, 800), rect(1400, 772, 2600, 800), rect(3300, 772, PER + 200, 800)], { ...m, shadowA: 0.42 }, 1, 6);
        g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(3px)'; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,214,140,0.55)';
        for (const [x0, x1] of [[520, 1420], [2580, 3320]]) { g.lineWidth = 6; g.beginPath(); g.moveTo(x0 + 6, 702); g.lineTo(x1, 700); g.stroke(); }
        g.lineWidth = 5; g.beginPath(); for (let x = -200; x <= PER + 200; x += 20) g.lineTo(x, roadTop(x) + 3); g.stroke();
        g.lineWidth = 5; for (const px of [ROAD.stile.x - 79, ROAD.stile.x + 61, ROAD.post.x - 8]) { g.beginPath(); g.moveTo(px, 610); g.lineTo(px, 800); g.stroke(); }
        g.restore(); pool(g, 400, 860, 1400, 90, '#ffd080', 0.22);
      } else TH.castShadow(g, [ellipse(TX + sx, 826, 400, 50, 24), ellipse(ROAD.stile.x + sx * 0.3, 800, 120, 10, 12), ellipse(ROAD.post.x + sx * 0.4, 816, 60 + Math.abs(sx) * 0.3, 6, 12)], m, k, 10);
      g.globalCompositeOperation = 'screen'; pool(g, 900, 880, 1400, 80, m.light, m.name === 'windy' ? 0.1 : 0.22); g.restore(); } }, stT(st));
    L.near = { ...st, c: finish(c, 7), g: null }; }
  { const S = B.tree, c = cloneC(S.c); glazeWith(c, m, spriteT(S)); if (m.name === 'evening') rimLight(c, 10 * RES, '#ffd890', 0.85); L.tree = { ...S, c: finish(c, 9) }; }
  if (m.name === 'evening') { const c = cloneC(L.hedge.c); rimLight(c, 8 * RES, '#ffd890', 0.75); L.hedge = { ...L.hedge, c }; }
  return (RLAY[m.name] = L);
}
// one frame of the road
export function drawRoad(g, t, c, mood = 'morning', o = {}) {
  const L = roadLayers(mood), m = L.m, B = RBASE, D = RDEF[m.name], camX = o.camX ?? 0, amb = o.ambient !== false;
  const wa = clamp(o.windAmt ?? D.wind), sa = clamp(o.sunAmt ?? D.sun), dir = (o.dir ?? -1) < 0 ? -1 : 1, br = breeze(t);
  const gust = wa * (0.75 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1)) + 0.15 * br * (1 - wa);   // 0..1 now
  drawH(g, c, L.sky);
  cam(g, c, 1);
  // drifting sky clouds (scud with the wind)
  if (amb) { const sp = 8 + 120 * wa; for (const [x0, y, w, h, sd] of [[300, 170, 240, 70, 31], [1300, 120, 280, 80, 32], [900, 330, 200, 60, 33]]) { const x = ((x0 + dir * t * sp - camX * 0.05) % (W + 800) + W + 800) % (W + 800) - 400; drawCloud(g, x, y, w, h, { seed: sd, t, res: 1.5 }); } }
  drawStrip(g, L.far, -camX * PAR.far); drawStrip(g, L.mid, -camX * PAR.mid); drawStrip(g, L.field, -camX * PAR.field);
  // the sheep in their meadow (backs to the wind when it blows)
  { const off = camX * PAR.field, fl = clamp(o.fluff ?? wa), turn = (o.sheepTurn ?? (wa > 0.45 ? 1 : 0)) > 0.5;
    for (const s of B.sheep) for (const k of [-1, 0, 1]) { const x = s.x - off + k * SPER.field; if (x < -M - 200 || x > W + M + 200 || (o.noSheep && x > o.noSheep[0] && x < o.noSheep[1])) continue;
      drawSheep(g, t, x, s.y, ROAD.sheepS * s.k, { fluff: fl, windDir: dir, face: turn ? -dir : s.f, graze: turn ? 0 : 0.5 + 0.5 * Math.sin(t * 0.4 + s.sd), seed: s.sd }); } }
  // the hedges toss: sheared about their foot by the gust (plus a ripple)
  const hk = dir * (0.03 * gust + 0.025 * wa * Math.sin(t * 4.1)) + 0.006 * Math.sin(t * 0.8);
  { const o2 = ((camX % PER) + PER) % PER; for (let x = -o2 - PER; x < W + M + PER; x += PER) if (x + PER > -M - 40 && x < W + M + 40) { g.save(); g.transform(1, 0, hk, 1, x - hk * 792, 0); g.drawImage(L.hedge.c, 0, L.hedge.y0, PER, L.hedge.y1 - L.hedge.y0); g.restore(); } }
  drawStrip(g, L.near, -camX);
  // live: the shade under the tree (soft and dappled in the sun), the daisies (open with the sun), the grass (bows)
  const vis = (wx, pad = 200) => { const x = wx - camX; for (const k of [-1, 0, 1]) { const xx = x + k * PER; if (xx > -M - pad && xx < W + M + pad) return xx; } return null; };
  { const tx = vis(TX, 800); if (tx !== null) { darkPool(g, tx - 80, 834, 560, 64, '#3e5a2c', (0.22 + 0.26 * sa) * (m.name === 'windy' ? 0.5 : 1)); darkPool(g, tx - 60, 824, 300, 34, '#3e5a2c', 0.2 * sa); if (sa > 0.05) dapples(g, t, { x0: tx - 520, x1: tx + 360, y0: 790, y1: 880 }, 40, 7201, sa, '#fff0c0'); } }
  g.save(); g.lineCap = 'round';
  for (const s of B.grass) { const x = vis(s.x, 60); if (x === null) continue; const lean = dir * (0.15 + 0.75 * gust) * (0.7 + 0.3 * Math.sin(t * 3 + s.ph)) + 0.06 * Math.sin(t * 1.1 + s.ph);
    grassStalk(g, x, s.y, s.h * (1 - 0.25 * gust), lean, s.kind, ['#7e9a52', '#8ea85a', '#6e8a46', '#a0a860'][s.c], ['#d8c47c', '#c8b070', '#e4d496', '#b8a060'][s.c], s.s, 0.92); }
  g.restore();
  for (const d of B.daisies) { const x = vis(d.x, 40); if (x === null) continue; const open = clamp(0.15 + 0.85 * sa - 0.3 * wa * 0), a = dir * 0.5 * gust + 0.05 * Math.sin(t * 1.3 + d.ph);
    daisy(g, x + dir * gust * 6, d.y - d.s * 1.4, d.s, open, a, d.s * 1.4); }
  // the tree (sways and tosses with the gust)
  { const tx = vis(TX, 800); if (tx !== null) { const k = dir * (0.012 * gust + 0.01 * wa * Math.sin(t * 3.3)) + 0.003 * Math.sin(t * 0.7); drawShear(g, L.tree, TGY, k, tx - TX); } }
  if (amb) windStreaks(g, t, { x0: -M, x1: W + M, y0: 250, y1: 700 }, dir, clamp(wa * 1.2 - 0.3), 10, 7302);   // behind the actors: never across a face
  if (amb && wa < 0.5 && m.name !== 'evening') butterflies(g, t, 3, { x0: 200, x1: 1800, y0: 560, y1: 760 }, 7304, 1 - wa * 2, 1.3);   // behind the actors: never spots on them
  if ((o.longShadow ?? m.name === 'evening') && (o.actors || o.behind)) longShadow(g, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); }, o.shadowY ?? walkW(wrapX(960 + camX)));
  gradeActors(g, o.grade !== false ? (m.name === 'evening' ? NIGHT_GRADE.road_evening : m.name === 'windy' ? NIGHT_GRADE.road_windy : null) : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  drawStrip(g, L.front, -camX * PAR.front);
  if (o.front) o.front(g);
  if (amb) {
    // warm light when the sun shines on the road
    if (sa > 0.02) { g.save(); g.globalCompositeOperation = 'soft-light'; pool(g, 1200, 300, 1500, 800, '#ffd890', 0.26 * sa); g.restore(); }
    whirlLeaves(g, t, Math.round(4 + 22 * wa), { x0: -M - 100, x1: W + M + 100, y0: 200, y1: 900 }, dir, clamp(wa * 1.4 - 0.1), 7301);
    if (wa > 0.4) dandelionSeeds(g, t * (1 + wa * 3), 10, { x0: 0, x1: 1920, y0: 400, y1: 860 }, 7303, wa);
    sunMotes(g, t, m.name === 'evening' ? 36 : 14 + Math.round(16 * sa), { x0: 200, x1: 1800, y0: 300, y1: 860 }, 7305, 0.4 + 0.6 * Math.max(sa, m.name === 'evening' ? 1 : 0));
  }
  if (o.after) o.after(g);
}

// ================================================================ 3. HOME: the badger's cottage, inside
const HF = 742;   // the back wall's foot
export const HOME = {
  s: 1.0,
  chair: { x: 1250, y: 912, s: 1.0, face: 1 },          // drawArmchair back/front at this root; badger sitChair here
  rug: { x: 800, y: 936, s: 1.0 },                       // Biscuit lies here by the fire
  stand: { x: 1560, y: 900, s: 1.0 },                    // by the peg rail (taking off / hanging up the coat)
  peg: { x: 1640, y: 470 },                              // drawCoat 'hang' at the middle peg
  fire: { x: 700, y: 712 }, kettle: { x: 575, y: 676 }, pot: { x: 790, y: 640 },
  window: { x0: 1080, y0: 190, x1: 1380, y1: 480 }, lamp: { x: 1500, y: 600 },
  view: { fire: { cx: 960, cy: 680, z: 1.35 }, chair: { cx: 1180, cy: 690, z: 1.7 }, rug: { cx: 820, cy: 800, z: 1.8 }, window: { cx: 1230, cy: 420, z: 1.8 } },
};
function homeRoom(g) {
  const r = rng(8000), WN = HOME.window;
  // the plastered walls (warm limewash), darker into the corners
  const wall = rect(-M - 20, -MY - 20, W + M + 20, HF + 4);
  solid(g, wall, '#e8d4b0', 8001, { base: '#e0caa4' });
  brushW(g, wall, ['#e8d4b0', '#dcc49c', '#f0dcb8', '#d4bc94'], { seed: 8002, count: 260, width: [30, 90], len: [100, 360], angle: () => r.gauss(0, 0.6), alpha: [0.1, 0.24], base: 0.2, lifts: 0.2 });
  shadeEdge(g, wall, { color: '#7a5a3a', alpha: 0.45, width: 260, dx: 0, dy: 0 });
  // the oak beam and the joists
  { const bm = rect(-M - 20, -MY - 20, W + M + 20, 40); solid(g, bm, '#6a4a32', 8003); hatch(g, bm, { color: INKC, count: 80, len: 120, width: 0.8, alpha: 0.4, seed: 8004, dir: () => 0, curve: 0.1 }); outline(g, rect(-M - 20, 40, W + M + 20, 40.5), { open: true, w: 2.4 }); }
  // the floor: wide boards in perspective toward (960, 300)
  { const fl = rect(-M - 20, HF, W + M + 20, H + MY + 20); solid(g, fl, '#a07850', 8010, { base: '#94704a' });
    g.save(); path(g, fl); g.clip();
    for (let k = -14; k <= 14; k++) { const xb = 960 + k * 150, xt = 960 + k * 150 * 0.62; brushW(g, LM.dz([[xt, HF], [xt + 93, HF], [xb + 150, H + MY + 20], [xb, H + MY + 20]]), ['#a88058', '#9a7450', '#b08a60', '#906c48'], { seed: 8011 + k, count: 14, width: [8, 20], len: [100, 300], alpha: [0.15, 0.3], base: 0.3, angle: () => Math.atan2(H - HF, xb - xt) });
      ink(g, [[xt, HF], [xb, H + MY + 20]], { width: 1.1, alpha: 0.5, gaps: 0.8, seed: 8040 + k }); }
    for (const y of [HF + 90, HF + 230]) ink(g, [[-M, y], [W + M, y]], { width: 0.8, alpha: 0.25, gaps: 3, seed: 8070 + y });
    g.restore(); outline(g, [[-M - 20, HF], [W + M + 20, HF]], { open: true, w: 2.2 }); }
  // skirting
  { const sk = rect(-M - 20, HF - 22, W + M + 20, HF); solid(g, sk, '#7a5a3e', 8080, { layers: 4 }); }
  // the dresser on the left with blue-and-white plates
  { const x0 = -M - 20, x1 = 300, d = rect(x0, 160, x1, HF); solid(g, d, '#8a6040', 8100); hatch(g, d, { color: INKC, count: 60, len: 200, width: 0.7, alpha: 0.3, seed: 8101, dir: () => Math.PI / 2, curve: 0.05 });
    for (const y of [300, 440]) { const sh = rect(x0, y - 10, x1, y); solid(g, sh, '#6a4628', 8102 + y, { layers: 3 }); outline(g, [[x0, y], [x1, y]], { open: true, w: 1.6 }); for (let k = 0; k < 4; k++) { const px = 10 + k * 72, py = y - 50, pl = ellipse(px, py, 32, 38, 26); solid(g, pl, '#f4f0e6', 8110 + k + y, { layers: 3 }); ink(g, ellipse(px, py, 22, 27, 22), { closed: true, color: '#3a5a9a', width: 2.2, alpha: 0.8, seed: 8120 + k }); pool(g, px, py, 12, 14, '#5a7ab8', 0.5); outline(g, pl, { w: 1.4 }); } }
    const cb = rect(x0, 500, x1, HF); solid(g, cb, '#7a5434', 8130); for (const dx of [40, 170]) outline(g, rect(dx, 530, dx + 110, HF - 30), { w: 1.6 }); outline(g, d, { w: 2.2 }); }
  // the inglenook: a stone chimney breast with a wide arched opening, the mantel beam, the hearth
  { const x0 = 410, x1 = 1000, ch = rect(x0, -MY - 20, x1, HF);
    solid(g, ch, '#c4b49c', 8200, { base: '#b8a890' });
    for (let y = HF - 20; y > -MY; y -= r.range(34, 46)) for (let x = x0 + r.range(-20, 10); x < x1; x += r.range(60, 110)) stone(g, x + 30, y, r.range(56, 100), r.range(28, 38), r.pick(['#c8bca8', '#b8ac98', '#d0c4ac', '#aca290', '#bcb098']), 8210 + Math.round(x + y * 7), { lw: 1, inkA: 0.5 });
    outline(g, ch, { w: 2.4 });
    const op = smooth([[520, HF], [520, 470], [560, 440], [850, 440], [890, 470], [890, HF]], true, 6);
    g.fillStyle = '#2a1a12'; path(g, op); g.fill(); wash(g, op, { color: '#3a2618', opacity: 0.9, seed: 8230, layers: 8 });
    g.save(); path(g, op); g.clip(); for (let y = HF; y > 430; y -= 30) for (let x = 520 + (y % 60 ? 0 : 30); x < 900; x += 60) { g.strokeStyle = 'rgba(90,60,40,0.5)'; g.lineWidth = 1.2; g.strokeRect(x, y - 30, 60, 30); } pool(g, 705, 690, 260, 200, '#8a4a20', 0.6); g.restore();
    outline(g, op, { w: 2.6 });
    const mb = rect(440, 392, 970, 430); solid(g, mb, '#5e3e28', 8231); hatch(g, mb, { color: INKC, count: 40, len: 160, width: 0.8, alpha: 0.4, seed: 8232, dir: () => 0, curve: 0.05 }); outline(g, mb, { w: 2.2 });
    // on the mantel: a clock, a jug with flowers, two brass candlesticks, a little picture of the apple tree
    { const cl = smooth([[630, 392], [630, 330], [650, 300], [700, 300], [720, 330], [720, 392]], true, 4); solid(g, cl, '#7a4a2a', 8240); const fc = ellipse(675, 340, 26, 26, 24); solid(g, fc, '#f4ecd8', 8241, { layers: 3 }); outline(g, fc, { w: 1.4 }); penLine(g, [[675, 340], [675, 322]], { w: 2, alpha: 0.8 }); penLine(g, [[675, 340], [688, 346]], { w: 2, alpha: 0.8 }); outline(g, cl, { w: 1.8 }); }
    { const jg = smooth([[790, 392], [784, 360], [796, 336], [826, 336], [838, 360], [832, 392]], true, 4); solid(g, jg, '#4a74a8', 8242); outline(g, jg, { w: 1.6 }); for (let k = 0; k < 7; k++) flowerAt(g, 811 + (k - 3) * 9, 336, 1.2, k % 2 ? 1 : 2, 8243 + k); }
    for (const x of [500, 920]) { const cs = smooth([[x - 14, 392], [x - 6, 380], [x - 5, 344], [x + 5, 344], [x + 6, 380], [x + 14, 392]], true, 3); solid(g, cs, '#d8a840', 8250 + x, { layers: 3 }); outline(g, cs, { w: 1.4 }); const cd = rect(x - 5, 300, x + 5, 344); solid(g, cd, '#f6eedc', 8252 + x, { layers: 2 }); outline(g, cd, { w: 1.2 }); }
    { const pf = rect(540, 300, 600, 380); solid(g, pf, '#8a6040', 8255, { layers: 3 }); const pc = rect(548, 308, 592, 372); solid(g, pc, '#cfe0c4', 8256, { layers: 3 }); roundTree(g, 570, 366, 16, 8257, { inkA: 0.3 }); for (const [ax, ay] of [[564, 344], [578, 350], [572, 336]]) { g.fillStyle = '#c83a2c'; g.beginPath(); g.arc(ax, ay, 2.2, 0, TAU); g.fill(); } outline(g, pf, { w: 1.4 }); }
    // the hearth slab and a basket of logs, the poker and bellows
    const hs = LM.dz([[470, HF - 4], [940, HF - 4], [980, HF + 40], [430, HF + 40]]); solid(g, hs, '#a8a090', 8260); outline(g, hs, { w: 2 });
    { const bk = smooth([[930, HF + 30], [920, HF - 50], [1040, HF - 50], [1030, HF + 30]], true, 4); solid(g, bk, '#b08850', 8261); hatch(g, bk, { color: '#6a4a24', count: 40, len: 80, width: 1, alpha: 0.5, seed: 8262, dir: () => Math.PI / 2, curve: 0.1 });
      for (let k = 0; k < 5; k++) { const lx = 940 + k * 20, lg = ellipse(lx, HF - 60 - (k % 2) * 10, 14, 14, 14); solid(g, lg, '#d8b888', 8263 + k, { layers: 2 }); ink(g, ellipse(lx, HF - 60 - (k % 2) * 10, 7, 7, 10), { closed: true, width: 0.8, alpha: 0.5, color: '#8a6440' }); outline(g, lg, { w: 1.2 }); } outline(g, bk, { w: 1.8 }); }
    penLine(g, [[460, HF - 10], [430, 560]], { w: 4, color: '#3a3430', alpha: 0.95 }); }
  // the window: deep reveal, a cross bar, gingham curtains, the sill with a geranium (the sky is painted per mood)
  { const { x0, y0, x1, y1 } = WN, rv = rect(x0 - 24, y0 - 24, x1 + 24, y1 + 30); solid(g, rv, '#d8c4a0', 8300); shadeEdge(g, rv, { color: '#7a5a3a', alpha: 0.4, width: 30, dx: 0, dy: 0 });
    for (const [cx0, cx1, sd] of [[x0 - 70, x0 + 30, 8310], [x1 - 30, x1 + 70, 8311]]) { const cu = smooth([[cx0, y0 - 40], [cx1, y0 - 40], [cx1 - 10, y1 + 20], [cx1 + 6, y1 + 60], [cx0 - 4, y1 + 60], [cx0 + 6, y1 + 10]], true, 4); solid(g, cu, '#e8b8a0', sd);
      g.save(); path(g, cu); g.clip(); for (let x = cx0 - 10; x < cx1 + 10; x += 16) { g.fillStyle = 'rgba(200,80,70,0.28)'; g.fillRect(x, y0 - 50, 8, 600); } for (let y = y0 - 40; y < y1 + 70; y += 16) { g.fillStyle = 'rgba(200,80,70,0.22)'; g.fillRect(cx0 - 20, y, 200, 8); } g.restore(); outline(g, cu, { w: 1.6 }); }
    penLine(g, [[x0 - 90, y0 - 44], [x1 + 90, y0 - 44]], { w: 5, color: '#5a3e28', alpha: 1 });
    const sl = rect(x0 - 40, y1 + 22, x1 + 40, y1 + 40); solid(g, sl, '#8a6040', 8320); outline(g, sl, { w: 1.8 }); }
  // the peg rail by the door (right), the door's edge and latch
  { const pr = rect(1560, 450, 1800, 470); solid(g, pr, '#6a4a32', 8400); outline(g, pr, { w: 1.6 }); for (const px of [1590, 1640, 1720]) { penLine(g, [[px, 458], [px + 4, 486]], { w: 7, color: '#5a3a24', alpha: 1 }); penLine(g, [[px, 458], [px + 4, 486]], { w: 1.2, alpha: 0.6 }); }
    const dr = rect(1820, 140, W + M + 20, HF); solid(g, dr, '#7a5a3a', 8401); hatch(g, dr, { color: INKC, count: 30, len: 300, width: 0.8, alpha: 0.4, seed: 8402, dir: () => Math.PI / 2, curve: 0 }); outline(g, dr, { w: 2.2 });
    penLine(g, [[1850, 430], [1900, 430]], { w: 4, color: '#2e2622', alpha: 0.9 });
  }
  // the lamp table (right of the chair) with an oil lamp, a book and spectacles
  { const L = HOME.lamp, tb = ellipse(L.x, 700, 90, 16, 26); const leg = rect(L.x - 8, 700, L.x + 8, HF + 120); solid(g, leg, '#6a4a32', 8500, { layers: 3 }); outline(g, leg, { w: 1.4 }); const ft = ellipse(L.x, HF + 120, 46, 9, 20); solid(g, ft, '#6a4a32', 8501, { layers: 3 }); outline(g, ft, { w: 1.4 });
    solid(g, tb, '#7a5434', 8502); outline(g, tb, { w: 1.8 });
    const bs = smooth([[L.x - 30, 700], [L.x - 22, 674], [L.x + 22, 674], [L.x + 30, 700]], true, 3); solid(g, bs, '#c89a48', 8503); outline(g, bs, { w: 1.4 });
    const gl = smooth([[L.x - 16, 674], [L.x - 26, 640], [L.x - 16, 600], [L.x - 8, 570], [L.x + 8, 570], [L.x + 16, 600], [L.x + 26, 640], [L.x + 16, 674]], true, 4); g.fillStyle = 'rgba(244,238,224,0.28)'; path(g, gl); g.fill(); penLine(g, [[L.x - 12, 660], [L.x - 18, 630], [L.x - 8, 590]], { w: 3, color: '#ffffff', alpha: 0.6 }); outline(g, gl, { w: 1.4, a: 0.6 }); const wk2 = rect(L.x - 3, 640, L.x + 3, 674); solid(g, wk2, '#e8dcc0', 8506, { layers: 2 });
    const bk = LM.dz([[L.x + 34, 694], [L.x + 82, 690], [L.x + 84, 680], [L.x + 36, 684]]); solid(g, bk, '#2e5a3a', 8505, { layers: 3 }); outline(g, bk, { w: 1.2 }); }
  // herbs and onions hanging from the beam
  for (let k = 0; k < 9; k++) { const x = 1040 + k * 80 + r.range(-10, 10); if (x > 1520 && x < 1580) continue; const L2 = r.range(60, 120); penLine(g, [[x, 40], [x, 40 + L2]], { w: 1.2, alpha: 0.7 });
    if (k % 3 === 0) for (let q = 0; q < 4; q++) { const on = ellipse(x + (q % 2 ? 8 : -8), 40 + L2 + q * 12, 11, 13, 16); solid(g, on, '#c8904a', 8600 + k * 10 + q, { layers: 2 }); outline(g, on, { w: 1 }); }
    else for (let q = 0; q < 12; q++) { g.fillStyle = rgba(r.pick(['#6a8a46', '#7a9a50', '#8a9a5a']), 0.85); g.beginPath(); g.ellipse(x + r.gauss(0, 10), 40 + L2 - r.range(0, 40), 5, 11, r.gauss(0, 0.6), 0, TAU); g.fill(); } }
  // the braided rug by the fire
  { const R = HOME.rug, rg = ellipse(R.x, R.y + 4, 380, 64, 40); solid(g, rg, '#b8603e', 8700); for (let k = 1; k < 6; k++) ink(g, ellipse(R.x, R.y + 4, 380 * (1 - k * 0.15), 64 * (1 - k * 0.15), 36), { closed: true, color: ['#e0b860', '#5a7a9a', '#f0dcb0', '#7a9a5a', '#c84a3a'][k - 1], width: 6, alpha: 0.7, seed: 8710 + k }); outline(g, rg, { w: 1.8 }); }
}
function homeWindowSky(g, night) {
  const { x0, y0, x1, y1 } = HOME.window;
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  g.fillStyle = vGrad(g, y0, y1, night ? ['#0e1a40', '#1e3266', '#30487a'] : ['#6a84bc', '#e8b89a', '#fcd090']); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (!night) { pool(g, x0 + 220, y1 - 40, 200, 80, '#ffe0a0', 0.6); for (let i = 0; i < 3; i++) streak(g, x0 + 60 + i * 90, y0 + 60 + i * 40, 70, 7, '#f8c8b0', 0.6, 8800 + i); }
  const hl = []; for (let x = x0 - 10; x <= x1 + 10; x += 20) hl.push([x, y1 - 70 + 20 * Math.sin(x * 0.012) + 12 * Math.sin(x * 0.03)]); const hill = hl.concat([[x1 + 10, y1 + 10], [x0 - 10, y1 + 10]]);
  solid(g, hill, night ? '#24345a' : '#7a8a5c', 8810, { layers: 4 }); penLine(g, hl, { w: 1.2, alpha: 0.5 });
  for (const tx of [x0 + 50, x0 + 230]) roundTree(g, tx, y1 - 50, 18, 8820 + tx, { cols: night ? ['#1c2a48', '#22304e'] : undefined, inkA: 0.4 });
  g.restore();
  // the window frame and glazing bars over the sky
  g.save(); g.strokeStyle = '#f0e6d0'; g.lineWidth = 12; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = 8; g.beginPath(); g.moveTo((x0 + x1) / 2, y0); g.lineTo((x0 + x1) / 2, y1); g.moveTo(x0, (y0 + y1) / 2); g.lineTo(x1, (y0 + y1) / 2); g.stroke(); g.restore();
  outline(g, rect(x0 - 6, y0 - 6, x1 + 6, y1 + 6), { w: 1.8 });
  // the geranium on the sill (in front of the glass)
  { const x = x1 - 60, y = y1 + 22, pt = smooth([[x - 26, y - 46], [x + 26, y - 46], [x + 18, y], [x - 18, y]], true, 3); for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.35; leafClumpSmall(g, x + Math.cos(a) * 34, y - 58 + Math.sin(a) * 26, 14, 8830 + k); }
    for (let k = 0; k < 4; k++) { const fx = x - 30 + k * 20, fy = y - 96 - (k % 2) * 14; for (let q = 0; q < 6; q++) { g.fillStyle = '#d83a3a'; g.beginPath(); g.arc(fx + Math.cos(q) * 6, fy + Math.sin(q) * 6, 5, 0, TAU); g.fill(); } }
    solid(g, pt, '#c46a44', 8840); outline(g, pt, { w: 1.4 }); }
}
function leafClumpSmall(g, x, y, R, sd) { const sh = fluffy(x, y, R, R * 0.8, 7, 0.2, sd); solid(g, sh, '#5e8a3e', sd, { layers: 4 }); ink(g, sh, { closed: true, width: 0.9, alpha: 0.5, seed: sd + 1 }); }
const HLAY = {}; let HBASE = null;
export function homeLayers(mood = 'evening') {
  const key = mood === 'goodnight' ? 'goodnight' : 'evening'; if (HLAY[key]) return HLAY[key];
  if (!HBASE) HBASE = tm('home-room', () => hlayer((g) => homeRoom(g)));
  const near = cloneC(HBASE), night = key === 'goodnight';
  { const g = near.getContext('2d'); g.save(); pageT(g); homeWindowSky(g, night); g.restore(); }
  // the firelight (and at night the lamp) shapes the room: a warm multiply falling off from the fire, a glow pass
  atop(near, 'multiply', night ? 1 : 0.6, (g) => { const rg = g.createRadialGradient(700, 660, 80, 820, 640, night ? 1500 : 1900); rg.addColorStop(0, '#fff0d8'); rg.addColorStop(0.45, night ? '#b89888' : '#e8c8a8'); rg.addColorStop(1, night ? '#2e3458' : '#8a6a58'); BIG(g, rg); if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(150,150,190,0.5)'; g.fillRect(-M, -MY, LW, LH); g.globalCompositeOperation = 'source-over'; }
    if (night) { g.globalCompositeOperation = 'screen'; pool(g, HOME.lamp.x, HOME.lamp.y, 520, 460, '#806040', 0.9); } });
  lightPass(near, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, 705, 760, 600, 180, '#ffb060', night ? 0.3 : 0.42); pool(g, 705, 560, 300, 260, '#ffa040', 0.25);
    if (night) { pool(g, HOME.lamp.x, 640, 420, 360, '#ffd080', 0.45); pool(g, HOME.chair.x, 760, 300, 260, '#ffc070', 0.25); const { x0, y0, x1, y1 } = HOME.window; pool(g, (x0 + x1) / 2, y1 + 200, 260, 180, '#8aa0d8', 0.12); } g.restore(); });
  return (HLAY[key] = { near: finish(near, 11), mood: key });
}
// one frame of the room
export function drawHome(g, t, c, mood = 'evening', o = {}) {
  const L = homeLayers(mood), night = L.mood === 'goodnight', amb = o.ambient !== false, F = HOME.fire, fk = o.fire ?? (night ? 0.6 : 1), lk = o.lamp ?? (night ? 1 : 0);
  g.fillStyle = '#2a1a12'; g.fillRect(0, 0, W, H);
  drawH(g, c, L.near); cam(g, c, 1);
  // the window at night: the moon and stars; by day the evening star
  { const { x0, y0, x1, y1 } = HOME.window; g.save(); g.beginPath(); g.rect(x0 + 6, y0 + 6, (x1 - x0) / 2 - 10, (y1 - y0) / 2 - 10); g.rect((x0 + x1) / 2 + 4, y0 + 6, (x1 - x0) / 2 - 10, (y1 - y0) / 2 - 10); g.rect(x0 + 6, (y0 + y1) / 2 + 4, (x1 - x0) / 2 - 10, (y1 - y0) / 2 - 80); g.rect((x0 + x1) / 2 + 4, (y0 + y1) / 2 + 4, (x1 - x0) / 2 - 10, (y1 - y0) / 2 - 80); g.clip();
    if (night) { twinkles(g, t, 26, { x0, x1, y0, y1: y1 - 80 }, 8900, 1); glow(g, x0 + 90, y0 + 80, 110, 110, '#c8d4ff', 0.25); moonDisc(g, x0 + 90, y0 + 80, 30); } else twinkles(g, t, 2, { x0: x0 + 40, x1: x0 + 120, y0: y0 + 30, y1: y0 + 80 }, 8901, 0.7);
    g.restore(); }
  // the fire: logs, flames, embers; the glow flickers over the hearth and room
  { const f = flicker(t, 3);
    g.save(); for (const [a, b, w2] of [[[610, 728], [800, 716], 24], [[640, 712], [780, 732], 22]]) { penLine(g, [a, b], { w: w2, color: '#5a3a24', alpha: 1 }); penLine(g, [a, b], { w: 1.6, alpha: 0.7 }); } g.restore();
    glow(g, F.x, F.y - 20, 150 * f, 90 * f, '#ffb040', 0.5 * fk);
    for (const [dx, h, sd] of [[-50, 70, 1], [0, 110, 2], [46, 80, 3], [-20, 90, 4], [24, 60, 5]]) flame(g, t, F.x + dx, F.y + 6, h * (0.6 + 0.4 * fk), 1, sd);
    TCM_embers(g, t, F.x, F.y - 30, 10, fk);
    glow(g, F.x, F.y + 30, 520 * f, 180 * f, '#ff9a40', 0.16 * fk); glow(g, F.x + 300, 700, 900, 400, '#ffa850', 0.06 * fk * f); }
  // the soup pot on the crane, the kettle on the hob: steam, and the kettle singing (little notes)
  { const P = HOME.pot, K = HOME.kettle;
    penLine(g, [[540, 470], [540, 560], [P.x, 560], [P.x, P.y - 54]], { w: 6, color: '#2e2a28', alpha: 1 });
    const pot = smooth([[P.x - 62, P.y - 40], [P.x + 62, P.y - 40], [P.x + 70, P.y + 6], [P.x + 44, P.y + 46], [P.x - 44, P.y + 46], [P.x - 70, P.y + 6]], true, 4);
    g.fillStyle = '#2a2624'; path(g, pot); g.fill(); g.save(); path(g, pot); g.clip(); pool(g, P.x - 20, P.y - 10, 40, 30, '#6a6460', 0.6); pool(g, P.x, P.y + 46, 80, 30, '#ff8a30', 0.5 * fk); g.restore(); outline(g, pot, { w: 2 });
    const rim = ellipse(P.x, P.y - 40, 64, 10, 24); g.fillStyle = '#3a3430'; path(g, rim); g.fill(); g.fillStyle = '#b8682e'; path(g, ellipse(P.x, P.y - 40, 56, 7, 20)); g.fill(); outline(g, rim, { w: 1.6 });
    penLine(g, smooth([[P.x - 62, P.y - 40], [P.x, P.y - 90], [P.x + 62, P.y - 40]], false), { w: 2.4, alpha: 0.9 });
    const kt = smooth([[K.x - 40, K.y + 40], [K.x - 46, K.y], [K.x - 30, K.y - 30], [K.x + 30, K.y - 30], [K.x + 46, K.y], [K.x + 40, K.y + 40]], true, 4);
    const sp = smooth([[K.x + 36, K.y + 6], [K.x + 74, K.y - 24], [K.x + 80, K.y - 30], [K.x + 44, K.y + 22]], true, 3);
    solid(g, sp, '#2e3a46', 8950, { layers: 2 }); outline(g, sp, { w: 1.4 });
    g.fillStyle = '#34424e'; path(g, kt); g.fill(); g.save(); path(g, kt); g.clip(); pool(g, K.x - 16, K.y - 10, 22, 26, '#8aa0b0', 0.6); pool(g, K.x + 30, K.y + 30, 40, 20, '#ff8a30', 0.35 * fk); g.restore(); outline(g, kt, { w: 2 });
    penLine(g, smooth([[K.x - 26, K.y - 30], [K.x, K.y - 62], [K.x + 26, K.y - 30]], false), { w: 3, alpha: 0.9 }); g.fillStyle = '#2e2a28'; g.beginPath(); g.arc(K.x, K.y - 34, 6, 0, TAU); g.fill();
    if (amb) { const ks = o.kettle ?? (night ? 0.3 : 1), ss = o.soup ?? (night ? 0.4 : 1);
      steam(g, t, K.x + 82, K.y - 34, ks, 1, 1.4); steam(g, t + 3, P.x, P.y - 46, ss, 2, 1.2);
      if (ks > 0.3) notes(g, t, K.x + 100, K.y - 70, ks); }
  }
  // the lamp: a warm flame and halo
  if (lk > 0) { const Lp = HOME.lamp, f = flicker(t, 7); flame(g, t, Lp.x, Lp.y + 30, 30, 1, 9); glow(g, Lp.x, Lp.y + 10, 70 * f, 80 * f, '#ffe0a0', 0.5 * lk); glow(g, Lp.x, Lp.y + 40, 360, 320, '#ffc070', 0.16 * lk * f); }
  gradeActors(g, o.grade !== false ? NIGHT_GRADE[night ? 'home_goodnight' : 'home_evening'] : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (amb) { cam(g, c, 1); LM.sunMotes(g, t, night ? 8 : 16, { x0: 450, x1: 1100, y0: 380, y1: 820 }, 8960, 0.6); }
  if (o.after) o.after(g);
}
// chimney smoke: soft blurred wisps that rise, widen and drift off with the breeze
export function smoke(g, t, x, y, k = 1, night = false, s = 1) {
  if (k <= 0) return; g.save(); const col = night ? '#b8c4dc' : '#f0e8e4';
  for (let i = 0; i < 14; i++) { const u = ((t * 0.06 + i / 14) % 1), px = x + u * 140 * s + Math.sin(u * 5 + t * 0.4 + i) * 12 * s, py = y - u * 300 * s;
    pool(g, px, py, (14 + u * 50) * s, (10 + u * 30) * s, col, 0.42 * k * Math.sin(u * Math.PI) ** 0.8); }
  g.restore();
}
function steam(g, t, x, y, k = 1, seed = 1, s = 1) {
  if (k <= 0) return; g.save();
  for (let i = 0; i < 8; i++) { const u = ((t * 0.35 + i / 8 + seed * 0.13) % 1), px = x + Math.sin(u * 5 + t * 0.8 + seed) * 14 * s + u * 20 * s, py = y - u * 150 * s;
    g.fillStyle = `rgba(250,248,244,${0.38 * Math.sin(u * Math.PI) * k})`; g.beginPath(); g.ellipse(px, py, (6 + u * 22) * s, (5 + u * 14) * s, 0, 0, TAU); g.fill(); }
  g.restore();
}
// little ink music notes floating up and away (the kettle singing; the Wind's lullaby)
export function notes(g, t, x, y, k = 1, seed = 2, s = 1, col = '#4a3a30') {
  if (k <= 0) return; g.save(); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const u = ((t * 0.28 + i / 3 + seed * 0.1) % 1), a = Math.sin(u * Math.PI) * k; if (a < 0.03) continue; const px = x + u * 80 * s + Math.sin(u * 7 + i) * 12 * s, py = y - u * 120 * s;
    g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2 * s; g.save(); g.translate(px, py); g.rotate(Math.sin(t * 2 + i) * 0.25);
    g.beginPath(); g.ellipse(0, 0, 6 * s, 4.5 * s, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(5 * s, -1 * s); g.lineTo(5 * s, -24 * s); g.quadraticCurveTo(12 * s, -18 * s, 14 * s, -10 * s); g.stroke(); g.restore(); }
  g.restore();
}
function TCM_embers(g, t, x, y, n = 8, k = 1) {
  if (k <= 0) return; g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const u = ((t * (0.3 + 0.07 * (i % 4)) + i / n) % 1), px = x + Math.sin(t * 1.3 + i * 2.1) * 30 * u + (i - n / 2) * 6, py = y - u * 160; g.fillStyle = `rgba(255,${170 + (i % 3) * 20},80,${0.8 * (1 - u) * k})`; g.beginPath(); g.arc(px, py, 2.2 * (1 - u * 0.5), 0, TAU); g.fill(); }
  g.restore();
}

// ================================================================ 4. COTTAGE on the hill (night exterior + sunset)
const CX = 1000, CG = 700;   // the cottage's centre and its ground line
export const COTTAGE = {
  wind: { x: 1300, y: 296, s: 0.55, face: 1 },          // the Wind humming round the chimney (face 1: toward it)
  chimney: { x: 1218, y: 296 },                        // the chimney pot's top (smoke rises here)
  setSun: { x: 1580, y: 640, s: 0.9 },                 // sunset: the Sun sinking behind the far hill (use o.sun)
  moon: { x: 420, y: 250 },
  windows: [{ x: 880, y: 590, w: 84, h: 74 }, { x: 1160, y: 590, w: 84, h: 74 }, { x: 1080, y: 446, w: 60, h: 46 }],
  door: { x: 1010, y: CG }, path: [[1000, 700], [960, 790], [800, 860], [700, 960], [560, 1140]],
  view: { wide: { cx: 960, cy: 540, z: 1 }, chimney: { cx: 1230, cy: 380, z: 1.85 }, sunset: { cx: 1250, cy: 560, z: 1.3 }, window: { cx: 1000, cy: 560, z: 1.7 } },
};
function cottageFarHills(g) {
  hillBand(g, hillLine(-M - 40, W + M + 40, 640, 90, 4, 40), H + MY, ['#9cb0c4', '#a8bccc', '#94aabe', '#b0c0cc'], 9001, { inkA: 0.2, base: 0.85 });
  const h = hillLine(-M - 40, W + M + 40, 700, 60, 8, 30); patchwork(g, h.concat([[W + M + 40, H + MY], [-M - 40, H + MY]]), -M, W + M, 690, 860, 9002, { rows: 2, haze: 0.3, hazeCol: '#d4dce0' }); penLine(g, h, { w: 1.2, alpha: 0.35, seed: 9003 });
}
function cottageHill(g) {
  const r = rng(9100);
  // the hill, rising to the cottage, grassy, with a hedge and a little apple tree on the left
  const top = smooth([[-M - 40, 880], [200, 850], [500, 780], [760, 716], [1000, 694], [1300, 706], [1600, 760], [1850, 820], [W + M + 40, 860]], false, 8);
  const hill = top.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  brushW(g, hill, ['#8aa85a', '#7e9c52', '#96b062', '#a4b86a'], { seed: 9101, count: 320, width: [16, 50], len: [60, 260], alpha: [0.18, 0.34], base: 0.95, under: true, angle: () => r.gauss(-0.02, 0.06) });
  penLine(g, top, { w: 1.8, alpha: 0.6, seed: 9102 });
  g.save(); path(g, hill); g.clip(); pool(g, 200, 1100, 900, 300, '#4e6a34', 0.35); pool(g, 1800, 1080, 700, 260, '#4e6a34', 0.3); pool(g, 1000, 760, 700, 120, '#d8e0a0', 0.3); g.restore();
  // drifts of wildflowers and grass tufts over the hillside, denser and bigger toward us
  for (let k = 0; k < 140; k++) { const x = r.range(-M, W + M), y = r.range(LM.yOn(top, x) + 30, H + MY), d = clamp((y - 760) / 360); if (Math.abs(x - lerp(1000, 560, clamp((y - 700) / 440))) < 60 + d * 60) continue; if (k % 2) flowerAt(g, x, y, 0.8 + d * 1.6, r.pick([0, 1, 1, 2, 4]), 9120 + k); else bladeTuftBack(g, x, y, 20 + d * 60, 9130 + k); }
  hedge(g, 1460, W + M + 40, 800, 54, 9140, { inkA: 0.45 });
  for (let k = 0; k < 7; k++) stone(g, r.range(1300, 1700), r.range(880, 1000), r.range(20, 40), r.range(12, 20), '#c0b8a8', 9150 + k, { lw: 1, inkA: 0.5 });
  // the path winding down from the door
  { const P = smooth(COTTAGE.path, false, 8), L = [], R = []; P.forEach(([x, y], i) => { const w = 18 + (y - 700) * 0.22; L.push([x - w, y]); R.push([x + w, y]); });
    const sh = L.concat(R.reverse()); brushW(g, sh, ['#e2cfa6', '#d6c29a', '#e8d8b6'], { seed: 9103, count: 120, width: [8, 24], len: [30, 100], alpha: [0.18, 0.3], base: 0.9, under: '#ecdcb8' });
    ink(g, L, { width: 1, alpha: 0.4, gaps: 1.5, seed: 9104 }); for (let k = 0; k < 30; k++) { const p = P[Math.floor(r() * P.length)]; stone(g, p[0] + r.gauss(0, 10), p[1] + r.gauss(0, 4), r.range(8, 18) * (p[1] / 800), r.range(5, 9), '#c8bca8', 9110 + k, { lw: 0.8, inkA: 0.5 }); } }
  // the picket fence along the garden front, and the garden: hollyhocks, lavender, roses
  for (let x = 640; x < 1400; x += 26) { if (Math.abs(x - 1000) < 40) continue; const y = 760 + (x - 1000) * (x - 1000) * 0.00004; const pk = LM.dz([[x - 7, y], [x - 7, y - 52], [x, y - 62], [x + 7, y - 52], [x + 7, y]]); solid(g, pk, '#f2ece0', 9200 + x, { layers: 3 }); outline(g, pk, { w: 1.2 }); }
  penLine(g, [[640, 736], [960, 726]], { w: 6, color: '#ece4d4', alpha: 1 }); penLine(g, [[1040, 726], [1400, 744]], { w: 6, color: '#ece4d4', alpha: 1 });
  for (const x of [700, 740, 1300, 1350]) { penLine(g, [[x, 720], [x + 4, 520]], { w: 3, color: '#5a7a3e', alpha: 0.9 }); for (let k = 0; k < 7; k++) { g.fillStyle = r.pick(['#e88aa8', '#f4b0c4', '#d86a8a']); g.beginPath(); g.arc(x + 4 + (k % 2 ? 7 : -7), 540 + k * 24, 10, 0, TAU); g.fill(); g.strokeStyle = rgba(INKC, 0.5); g.lineWidth = 1; g.stroke(); } }
  // a small apple tree on the left and the hedge
  hedge(g, -M - 40, 520, 850, 60, 9300, { inkA: 0.45 });
  roundTree(g, 360, 800, 110, 9310, { inkA: 0.55 }); LM.tallGrass(g, 260, 460, 806, 40, 30, 9311, { sc: 1 }); for (let k = 0; k < 14; k++) { g.fillStyle = '#c83a2c'; g.beginPath(); g.arc(360 + r.gauss(0, 60), 640 + r.gauss(0, 40), 6, 0, TAU); g.fill(); }
  // the cottage: whitewashed stone walls, a deep golden thatch with an eyebrow over the upstairs window, the green door
  const wl = rect(CX - 260, 500, CX + 260, CG); solid(g, wl, '#f0e6d2', 9400);
  for (let k = 0; k < 60; k++) stone(g, r.range(CX - 250, CX + 250), r.range(510, CG - 10), r.range(30, 50), r.range(16, 22), '#e4d8c2', 9410 + k, { lw: 0.6, inkA: 0.3, alpha: 0.6 });
  shadeEdge(g, wl, { color: '#8a8070', alpha: 0.35, width: 40, dx: -10, dy: 0 }); outline(g, wl, { w: 2.2 });
  const roof = smooth([[CX - 300, 520], [CX - 250, 400], [CX - 160, 330], [CX + 160, 326], [CX + 250, 400], [CX + 300, 520], [CX + 120, 506], [CX + 80, 470], [CX, 470], [CX - 40, 506]], true, 6);
  solid(g, roof, '#c4a060', 9420); hatch(g, roof, { color: '#7a5a2a', count: 260, len: 28, width: 0.9, alpha: 0.5, seed: 9421, dir: () => Math.PI / 2 + 0.2, curve: 0.2 });
  g.save(); path(g, roof); g.clip(); pool(g, CX - 80, 360, 200, 60, '#f0d898', 0.5); pool(g, CX + 160, 480, 220, 60, '#6a4a20', 0.35); g.restore(); outline(g, roof, { w: 2.4 });
  penLine(g, smooth([[CX - 180, 340], [CX, 326], [CX + 180, 336]], false), { w: 6, color: '#a8823e', alpha: 0.9 });
  // the door (round-topped, green) with a lamp beside it, roses round it; the windows (dark glass: lit live)
  const dr = smooth([[CX - 36, CG], [CX - 36, 600], [CX - 20, 578], [CX + 20, 578], [CX + 36, 600], [CX + 36, CG]], true, 4); solid(g, dr, '#4a7a46', 9430); outline(g, dr, { w: 2 }); g.fillStyle = '#d8b040'; g.beginPath(); g.arc(CX + 22, 646, 4, 0, TAU); g.fill();
  for (let k = 0; k < 40; k++) { const a = r.range(-0.3, Math.PI + 0.3), rr = r.range(60, 80); g.fillStyle = rgba(r.pick(['#5e8a3e', '#6e9a44']), 0.9); g.beginPath(); g.ellipse(CX + Math.cos(a) * rr * 0.8, 640 - Math.sin(a) * rr, 8, 5, a, 0, TAU); g.fill(); if (k % 3 === 0) { g.fillStyle = '#e06a7a'; g.beginPath(); g.arc(CX + Math.cos(a) * rr * 0.8, 640 - Math.sin(a) * rr, 5, 0, TAU); g.fill(); } }
  for (const w of COTTAGE.windows) { const wr = rect(w.x - w.w / 2 - 8, w.y - w.h / 2 - 8, w.x + w.w / 2 + 8, w.y + w.h / 2 + 8); solid(g, wr, '#f4eee2', 9440 + w.x, { layers: 3 }); const gl = rect(w.x - w.w / 2, w.y - w.h / 2, w.x + w.w / 2, w.y + w.h / 2); solid(g, gl, '#3a4a64', 9441 + w.x, { layers: 3 }); outline(g, wr, { w: 1.6 }); }
  // window boxes of flowers under the two downstairs windows
  { const gp = [[CX - 46, 760], [CX + 46, 760]]; for (const [px, py] of gp) { const p2 = rect(px - 8, py - 72, px + 8, py); solid(g, p2, '#ece4d4', 9205 + px, { layers: 3 }); outline(g, p2, { w: 1.4 }); } }
  cottageFront(g);
  for (const w of COTTAGE.windows.slice(0, 2)) { const bx = rect(w.x - 56, w.y + 46, w.x + 56, w.y + 66); solid(g, bx, '#8a6040', 9450 + w.x, { layers: 3 }); outline(g, bx, { w: 1.4 }); for (let k = 0; k < 9; k++) { g.fillStyle = r.pick(['#e8608a', '#f4d050', '#f8f0e8']); g.beginPath(); g.arc(w.x - 48 + k * 12, w.y + 42 - r.range(0, 8), 5, 0, TAU); g.fill(); } }
}
function cottageFront(g) {
  // the foreground: a hawthorn bush and tall grass framing the bottom corners, foxgloves on the right
  roundTree(g, -40, 1180, 170, 9160, { inkA: 0.5, tall: 0.7 }); roundTree(g, 140, 1200, 110, 9161, { inkA: 0.5, tall: 0.7 });
  roundTree(g, 1980, 1180, 150, 9162, { inkA: 0.5, tall: 0.7 });
  LM.tallGrass(g, -M, 380, H + MY, 200, 60, 9163, { sc: 1.6 }); LM.tallGrass(g, 1560, W + M, H + MY, 200, 60, 9164, { sc: 1.6 });
  for (const [x, h] of [[1700, 260], [1760, 220], [1820, 280]]) LM.foxglove(g, x, H + 20, h, 9170 + x);
}
function chimneyPaint(g) {
  const { x, y } = COTTAGE.chimney, ch = rect(x - 34, y + 10, x + 34, 420);
  solid(g, ch, '#a86a4a', 9500); for (let yy = y + 20; yy < 420; yy += 16) for (let xx = x - 34 + ((yy / 16) % 2) * 12; xx < x + 34; xx += 24) { g.strokeStyle = 'rgba(80,40,24,0.45)'; g.lineWidth = 1; g.strokeRect(xx, yy, 24, 16); }
  outline(g, ch, { w: 2 }); const cap = rect(x - 42, y, x + 42, y + 14); solid(g, cap, '#8a5a3e', 9501, { layers: 3 }); outline(g, cap, { w: 1.6 });
  const pot = LM.dz([[x - 14, y], [x - 12, y - 26], [x + 12, y - 26], [x + 14, y]]); solid(g, pot, '#c47a50', 9502, { layers: 3 }); outline(g, pot, { w: 1.6 });
}
const CLAY = {}; let CBASE = null;
export function cottageLayers(mood = 'night') {
  const m = MD(mood === 'sunset' ? 'sunset' : 'night'); if (CLAY[m.name]) return CLAY[m.name];
  if (!CBASE) CBASE = { far: tm('cot-far', () => hlayer((g) => cottageFarHills(g))), hill: tm('cot-hill', () => hlayer((g) => cottageHill(g))), chim: spriteOf([1160, 250, 1280, 430], (g) => chimneyPaint(g)) };
  const night = m.kind === 'night';
  const sky = tm('cot-sky', () => hlayer((g) => { if (night) nightSkyWash(g, m, { hz: 720, seed: 9601, moon: [COTTAGE.moon.x, COTTAGE.moon.y] }); else { skyWash(g, m, { hz: 720, seed: 9601, gx: COTTAGE.setSun.x, gy: 620 }); const r = rng(9602);
    for (let i = 0; i < 9; i++) { const x = r.range(-M, W + M), y = r.range(80, 520), sh = smooth([[x - 260, y + 5], [x - 120, y - 9], [x + 60, y - 14], [x + 260, y], [x + 100, y + 10], [x - 120, y + 10]]); wash(g, sh, { color: r.pick(['#f0b0a0', '#f4c0a0', '#e8a8a4']), opacity: 0.55, seed: 9610 + i, bleed: 0.06, layers: 12, edge: 0.15 }); glaze(g, sh, x + (COTTAGE.setSun.x - x) * 0.06, y + 8, 220, 10, '#ffd090', 0.7); }
    g.fillStyle = vGrad(g, 380, 720, ['rgba(252,190,140,0)', 'rgba(254,200,140,0.5)', 'rgba(255,214,150,0.85)']); g.fillRect(-M - 20, 380, LW + 40, 360); } }));
  const far = cloneC(CBASE.far), hill = cloneC(CBASE.hill), chim = cloneC(CBASE.chim.c);
  glazeWith(far, m, pageT); glazeWith(hill, m, pageT); glazeWith(chim, m, spriteT(CBASE.chim));
  TH.hazeBand(far, { ...m, sun: null }, 600, 820, night ? 0.8 : 1.4);
  if (night) {
    lightPass(hill, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, COTTAGE.moon.x + 300, 760, 900, 220, '#7a90c8', 0.3); pool(g, CX - 140, 370, 260, 70, '#9cb0e0', 0.4); pool(g, CX - 230, 560, 60, 160, '#8aa0d8', 0.25); for (const w of COTTAGE.windows.slice(0, 2)) pool(g, w.x, w.y + 140, 180, 90, '#ffb060', 0.35); pool(g, CX, 760, 200, 80, '#ffb060', 0.3); g.restore(); });
    lightPass(far, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, COTTAGE.moon.x, 640, 800, 120, '#8aa0d8', 0.3); g.restore(); });
  } else lightPass(hill, (g) => { g.save(); g.globalCompositeOperation = 'screen'; pool(g, COTTAGE.setSun.x, 720, 700, 200, '#ffc080', 0.35); g.restore(); });
  const skyMask = maskOf(far, hill);
  return (CLAY[m.name] = { m, sky: finish(sky, 21), far: finish(far, 22), hill: finish(hill, 23), chim: { ...CBASE.chim, c: finish(chim, 24) }, skyMask });
}
export function drawCottage(g, t, c, mood = 'night', o = {}) {
  const L = cottageLayers(mood), m = L.m, night = m.kind === 'night', amb = o.ambient !== false, wk = o.window ?? (night ? 1 : 0.6);
  drawH(g, c, L.sky);
  if (night) { const rise = Math.min(60, (o.moonRise ?? t) * 1.5); LM.nightSky(g, t, c, L.skyMask, 1, -99, [COTTAGE.moon.x, COTTAGE.moon.y + 60 - rise], 1, 0.5, 58); }
  cam(g, c, 1);
  if (o.sun) o.sun(g);
  drawH(g, c, L.far); cam(g, c, 1);
  if (night && amb) LM.mist(g, t, 0.5, 820);
  cam(g, c, 1); g.drawImage(L.hill, -M, -MY, LW, LH);
  // the windows: warm lamplight that breathes, a cross of glazing bars over it
  for (const w of COTTAGE.windows) { const f = flicker(t, w.x); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${180 + 20 * f},90,${0.75 * wk * f})`; g.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h); g.restore();
    glow(g, w.x, w.y, w.w * 1.8, w.h * 1.6, '#ffb050', (night ? 0.26 : 0.12) * wk * f);
    g.save(); g.strokeStyle = '#f2ece0'; g.lineWidth = 5; g.beginPath(); g.moveTo(w.x, w.y - w.h / 2); g.lineTo(w.x, w.y + w.h / 2); g.moveTo(w.x - w.w / 2, w.y); g.lineTo(w.x + w.w / 2, w.y); g.stroke(); g.restore(); }
  if (night) glow(g, CX + 52, 600, 60, 60, '#ffc070', 0.35 * flicker(t, 2));   // the lamp by the door
  if (amb) smoke(g, t, COTTAGE.chimney.x, COTTAGE.chimney.y - 28, o.smoke ?? 1, night);
  gradeActors(g, o.grade !== false ? NIGHT_GRADE[night ? 'cottage_night' : 'cottage_sunset'] : null, (gg) => { if (o.behind) o.behind(gg); });
  drawS(g, L.chim);
  gradeActors(g, o.grade !== false ? NIGHT_GRADE[night ? 'cottage_night' : 'cottage_sunset'] : null, (gg) => { if (o.actors) o.actors(gg); });
  if (amb) { if (night) glowFlies(g, t, 14, { x0: 100, x1: 1800, y0: 700, y1: 1000 }, 9700, 1); else { sunMotes(g, t, 20, { x0: 600, x1: 1900, y0: 400, y1: 900 }, 9701, 0.7); } }
  if (o.after) o.after(g);
}

// ================================================================ registry
export function layersFor(set, mood) { const f = { sky: skyLayers, road: roadLayers, home: homeLayers, cottage: cottageLayers }[set]; return f && f(mood); }
export const SETS = { sky: ['morning', 'bright', 'sunset'], road: ['morning', 'windy', 'sunny', 'evening'], home: ['evening', 'goodnight'], cottage: ['sunset', 'night'] };
