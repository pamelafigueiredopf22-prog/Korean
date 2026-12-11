// The Tortoise and the Hare: scenery and environment (the "3" standard, after fables/fox-and-crow/scene.js).
//
// Pen-and-wash storybook in an English spring: broken washes with the paper showing, granulation, fine broken ink on
// everything. Painters draw in the page coordinates of a 1920x1080 frame; layers carry the camera margins (M, MY) and
// the big sets are painted at 2x (hlayer) so the camera can push in to ~2.2x. Each set is painted ONCE in its own plain
// colours and cached; a mood is its own sky plus a brushed glaze and a painted light pass (cast shadows away from the
// sun, sunlit edges, dapples), never a flat tint. Per frame only cached canvases and small live things are drawn.
//
// Moods: 'morning' (bright spring, sun up on the right, dew sparkling), 'noon' (high white sun, short shadows, bees
// busy), 'late' (late afternoon: a low golden sun on the LEFT, long shadows to the right: "the sun is low"),
// 'sunset' (pink and gold), 'night' (moon, twinkling stars, fireflies). Each set lists the moods it has.
// The rigs face LEFT and race LEFT: the start is on the right, the finish on the left, toward the late sun.
//
// Every draw function: drawXxx(g, t, c, mood, o); c = view(cx, cy, zoom); hooks o.behind(g) (after the set, before the
// actors), o.actors(g), o.after(g) (over everything); o.ambient false turns the live life off; o.breeze (0..1 or null).
// Scales: hare3 / tortoise3 share fox3 units (feet at y 0). Sitting hare ~540 units to the ear tips; standing tortoise
// shell top ~205, length ~330. At s 0.46 the hare sits ~250 px tall and the tortoise is ~150 px long.
//
//   MEADOW  meadowLayers(mood) / drawMeadow(g, t, c, mood, o)   moods 'morning', 'noon', 'late', 'sunset'. The spring
//           meadow (s1, s2): far blue hills, a patchwork of fields with hedgerows and two farms, a row of trees and the
//           hedge, the meadow with a winding path from the front right back toward the farm; on the left a short-grazed
//           lawn of daisies with two fallen logs (the hare's leaps), on the right a clover patch by the path with the
//           ladybird. o.daisies 0..1 (the daisies open their eyes: 0 closed buds .. 1 wide open; default 1),
//           o.ladybird (true, or false, or {x, y, a} to put her somewhere else, e.g. on the tortoise's nose),
//           o.dew (morning sparkle, default on in 'morning'), o.fluff {x, y, k} (a puff of dandelion fluff, k 0..1).
//           Spots: MEADOW.tortoise {x, y, s} (on the path, facing LEFT to the ladybird), MEADOW.ladybird {x, y} (on top
//           of the tall clover head he greets), MEADOW.hare {x, y, s} (his talking spot by the clover, facing RIGHT
//           toward the tortoise: mirror him), MEADOW.clover {x, y} (where he falls over laughing), MEADOW.logs [{x0, x1,
//           top, ground}] (top = the log's top at its middle; hop over with leap), MEADOW.hopY (the lawn's ground for
//           his hops, y), MEADOW.enter (where he bounds in, right), MEADOW.pathAt(u) -> {x, y, k} (u 0 far .. 1 near
//           right; k: scale factor, 1 at the tortoise's spot), MEADOW.groundAt(x) (the path's y near the tortoise).
//   RACE    raceLayers(mood) / drawRace(g, t, c, mood, o)   moods 'morning', 'noon', 'late', 'sunset'. The race green
//           (s2 end, s3, s6, s7): the path runs straight across the frame from the start (right) to the finish (left),
//           then turns away up the hill into the distance (the hare a speck far away). Spectators stand along the far
//           side (mice on a log, rabbits, squirrels on a stump, a duck family by the pond) and at the near corners.
//           o.cheer 0..1 (the crowd bobs, hops and waves; ducks flap), o.crowd (default true), o.sing 0..1 (the robin on
//           the start post puffs up and sings, notes rising), o.startLine (default true: white pebbles across the path),
//           o.ribbon: false | true | { broken 0..1, push 0..1, at: t0 } (the mice's daisy chain across the finish: the
//           far half is drawn BEHIND the actors and the near half IN FRONT, so an actor walks through it; push bows its
//           middle forward (left); broken 0..1 parts it in the middle, the two halves swinging down to their posts).
//           RACE.posts {far, near, h} (the ribbon's posts: feet and heights).
//           Spots: RACE.start {tortoise {x, y, s}, hare {x, y, s}} (behind the pebble line, facing LEFT; the tortoise on
//           the near lane), RACE.finishX (the ribbon's x on the lane), RACE.lane(x, side) (side -1 far .. +1 near; the
//           ground y), RACE.s (0.46), RACE.bird {x, y} (the robin's feet), RACE.clover {x, y} (the heap of clover past
//           the line, where the hare lands), RACE.awayAt(u) -> {x, y, k} (u 0 at the bend .. 1 far up the hill),
//           RACE.crowd (the spectators, {kind, x, y, s, face}).
//   PATH    pathParallax(mood) / drawPath(g, P, c, scroll, t, o)   moods 'morning', 'noon', 'late'. The travelling shot
//           (s3, s5, s6), side-on and multiplane: sky .03, far .12 (hills, farms), mid .35 (meadow, hedges, and the
//           big tree ahead), back .7 (buttercups, cow parsley, the stream's reeds and a willow), path 1 (the earth
//           path, a meandering brook with soft grassy banks crossing it under a gently arched plank footbridge that
//           rests on stone footings on the banks, ripple glints moving live), front 1 (the bridge's
//           end posts and the near reeds), near 1.6 (grass and buttercups sweeping past). The actors go LEFT and the
//           camera keeps pace: scroll grows, the world slides RIGHT. For the hare's dash ~600..1400 scroll/s (scroll is clamped to 0..PATH_PAN.max, so plan the pan length); for the
//           tortoise's plod ~40..70 scroll/s. PATH_PAN: max, groundAt(x, scroll) (the path or the bridge deck),
//           s (0.5), buttercupsAt / bridgeAt / treeAt (scrolls that bring each to page x 960), bridge {x0, x1} (world).
//   TREE    treeLayers(mood) / drawTree(g, t, c, mood, o)   moods 'morning', 'noon', 'late'. The big shady tree on the
//           path (s4, s5, s6): a great old oak, its long low limb reaching left over the hare's nap spot, dappled
//           shade, the path passing in front, the meadow and hills far off to the left. A fluffy dandelion clock "just
//           right for a pillow" stands at the nap spot (drawn live: o.dandelion {k, blow} k 1 whole .. 0 bald, blow
//           0..1 seeds lifting off). o.bee { x, y, k, s, from } a bumblebee flying in on a lazy loop (k 0 off-screen
//           top right (or from [x, y]) .. 1 landed with its feet at x, y, e.g. hare.noseAt(...); s 1 ~ 22 px long);
//           bees(...) busy at noon; live dapples drift over the shady ground. beeFlight / bumblebee are exported.
//           Spots: TREE.hare {x, y, s} (lying asleep, facing LEFT, chin on the dandelion), TREE.pillow {x, y, r} (the
//           dandelion clock), TREE.pathAt(u) -> {x, y, k} (u 0 right edge .. 1 left edge, in front of the hare),
//           TREE.tortoise {x, y, s} (where he stops on the path to look at the sleeping hare), TREE.groundAt(x). A cool shade pool lies under the crown at the nap spot (it
//           shifts right in 'late'); o.shade (default on) lays its cool tone over the actors standing in it too.
//   NOOK    nookLayers(mood) / drawNook(g, t, c, mood, o)   moods 'sunset', 'night'. The tortoise's goodnight (s8): a
//           cushion of moss at the foot of the hedge bank under a great arching fern, foxgloves, a mossy stone,
//           stitchwort stars, the meadow and the sky beyond on the right. o.sleeper(g) is drawn on the moss (under the
//           front fronds), glazed in the set's light (o.tint: false | a css colour; default cool at night, warm at
//           sunset) with a moonlight rim at night (o.moonRim false: off). Spots: NOOK.tortoise {x, y, s} (tucked:
//           tuck 1, sleep 1), NOOK.moss {x, y, rx, ry}.
//   BURROW  burrowLayers(mood) / drawBurrow(g, t, c, mood, o)   moods 'sunset', 'night'. The hare's burrow (s8): a
//           snug round doorway in the hedge bank under the hawthorn, a curving earth lip, soft tapered root tendrils
//           curling over it, warm-lit inside with a nest of hay and dry leaves, primroses
//           and violets at the lip. o.sleeper(g) is drawn INSIDE (clipped to the doorway, behind its lip of grass and
//           flowers: partly framed), lightly glazed (o.tint) and moonlit as in NOOK; a warm glow breathes inside.
//           Spots: BURROW.hare {x, y, s .78} (curled: curl 1, sleep 1; fills the doorway's lower half), BURROW.mouth {x, y, rx, ry}, BURROW.walkIn.
// Night ambient in NOOK and BURROW: twinkling stars, the moon drifting slowly (o.moonDrift px/s, default 0.4),
// fireflies, swaying grass, a little mist: lovely for the ~3 minute music tail. o.starsAppear, o.starsK, o.moonK.
// Ambient life (functions of t, cheap): butterflies, bees, beeFlight, sunMotes, dandelionSeeds, dewGlints, dapples,
// swayGrass, glowFlies, mist, softStars. Keep the lower ~180 px for the captions: no key spot is below y 880.
import { W, H, rng, canvas, pool, smooth, ellipse, fluffy, rgba, shade, tint, mix, noise1, penLine, path, ink, sketch,
  hatch, clamp, lerp, granulate, shadeEdge, ribbon } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { cumulus, grassFlicks } from '../north-wind-and-sun/legacy.js';
import * as LM from '../lion-and-mouse/scene.js';
import * as FC from '../fox-and-crow/scene.js';

const { dwash: wash, brushW, rect, yOn, hillLine, hillBand, stone, softShadow, roundTree, tallGrass, flowerAt, foxglove, frond,
  fernClump, C, paintSky, nightSky, breeze, grassSpots, swayGrass, glowFlies, thistledown, sunMotes, mist, hlayer, drawH, waterGlints } = LM;
const { bough, leafClump, leaf, twig, hedge, cottageFar, dock, shroom, moonlitSleeper, paintDaySky, butterflies, bees, chimneySmoke, windowGlow, homeBirds } = FC;
export { view, RES, breeze, swayGrass, glowFlies, sunMotes, mist, softStars, drawMoon } from '../lion-and-mouse/scene.js';
export { butterflies, bees } from '../fox-and-crow/scene.js';
const RES = LM.RES;
const INKC = '#3a2c24';
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- moods
export const MOODS = {
  morning: { name: 'morning', sky: ['#84b0da', '#bad6e6', '#f6ecd2'], cloud: '#fdf8ee', cloudShade: '#b6c2d6', sun: [1660, 150], sunCol: '#fff8e0', glow: '#ffe8b8',
    haze: '#e6ece0', hazeK: 0.22, shadow: '#4c6040', shadowA: 0.24, light: '#ffe8b4', warm: 0.2 },
  noon: { name: 'noon', sky: ['#5e9ad4', '#96c2e6', '#dfeede'], cloud: '#ffffff', cloudShade: '#a8bcd4', sun: [1080, -10], sunCol: '#fffcf0', glow: '#fff4d4',
    haze: '#e2eadc', hazeK: 0.16, shadow: '#44583a', shadowA: 0.28, light: '#fff4cc', warm: 0.12 },
  late: { name: 'late', sky: ['#7a9cca', '#c2cad0', '#fad8a2'], cloud: '#fff2dc', cloudShade: '#c4aca4', sun: [330, 440], sunCol: '#fff2c8', glow: '#ffc87c',
    haze: '#eedcbc', hazeK: 0.2, shadow: '#58523c', shadowA: 0.3, light: '#ffd494', warm: 0.3 },
  sunset: { ...LM.MOODS.dusk, name: 'sunset', sky: ['#8aa2c6', '#f0b8a2', '#fcd090'], cloud: '#fcdcc0', cloudShade: '#c8988e', sun: [360, 560], shadow: '#5a4a50', shadowA: 0.34, haze: '#f4d0b0', hazeK: 0.3 },
  night: LM.MOODS.night,
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.morning);
const isNight = (m) => m.name === 'night';
const isDay = (m) => m.name === 'morning' || m.name === 'noon' || m.name === 'late';
const grassMood = (m) => (isDay(m) ? 'dusk' : isNight(m) ? 'night' : 'evening');
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };
function to8(c) { const o = canvas(c.width, c.height, false); o.getContext('2d').drawImage(c, 0, 0); return o; }
function cloneC(c) { const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; }
const pageT = (res = RES) => (g) => g.setTransform(res, 0, 0, res, M * res, MY * res);
const pageG = (c, res = RES) => { const g = c.getContext('2d'); pageT(res)(g); return g; };
function grain(c, s = 0.2, seed = 5) { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); granulate(g, c.width, c.height, s, seed); g.restore(); }
function maskOf(...layers) {
  const m = canvas(LW, LH, false), g = m.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, LW, LH);
  g.globalCompositeOperation = 'destination-out'; for (const L of layers) g.drawImage(L, 0, 0, LW, LH); return m;
}
// paint fn(g) (in the coordinates set by T) onto a scratch canvas, keep it only where c is painted, composite with op
function atop(c, op, alpha, fn, T = pageT()) {
  const tmp = canvas(c.width, c.height, false), g = tmp.getContext('2d'); T(g); fn(g);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0);
  const d = c.getContext('2d'); d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = op; d.globalAlpha = alpha; d.drawImage(tmp, 0, 0); d.restore();
}
// keep a light pass inside what was painted
function lightPass(c, fn, T = pageT()) { const keep = cloneC(c), g = c.getContext('2d'); g.save(); T(g); fn(g); g.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore(); }
// The mood glaze for a land layer. Day: a warm glow from the sun's side and a faint cool far from it (late: a golden
// low light, stronger, never orange); sunset: gold and peach with a little rose in the shadows (no violet cast);
// night: a cool blue-grey with green in it (so warm bark goes grey-blue, never mauve).
function glazeFor(c, m, seed = 5, o = {}) {
  const k = o.k ?? 1, T = o.T || pageT(), BIG = (g, f) => { g.fillStyle = f; g.fillRect(-8000, -2000, 24000, 5000); };
  if (isNight(m)) {
    atop(c, 'multiply', 0.94 * k, (g) => { const lg = g.createLinearGradient(0, -MY, 0, H + MY); lg.addColorStop(0, '#6c84b4'); lg.addColorStop(1, '#4e6690'); BIG(g, lg);
      const r = rng(seed); g.filter = 'blur(30px)'; for (let i = 0; i < 40; i++) { g.fillStyle = rgba(r.pick(['#8aa0c8', '#4a5c88', '#6a86a8']), 0.35); g.beginPath(); g.ellipse(r.range(-M, W + M), r.range(-MY, H + MY), r.range(200, 500), r.range(40, 90), r.gauss(0, 0.1), 0, TAU); g.fill(); } }, T);
    atop(c, 'soft-light', 0.3 * k, (g) => BIG(g, '#1c2650'), T);
    return;
  }
  const [sx, sy] = o.sun || m.sun;
  if (!isDay(m)) {
    atop(c, 'soft-light', 0.6 * k, (g) => { const rg = g.createRadialGradient(sx, sy, 60, sx, sy, 2400); rg.addColorStop(0, '#ffc070'); rg.addColorStop(0.5, '#f4a880'); rg.addColorStop(1, '#a89090'); BIG(g, rg); }, T);
    atop(c, 'multiply', 0.28 * k, (g) => { const lg = g.createLinearGradient(0, 300, 0, H + MY); lg.addColorStop(0, '#fff0dc'); lg.addColorStop(1, '#d8b4a4'); BIG(g, lg); }, T);
    return;
  }
  const late = m.name === 'late';
  atop(c, 'soft-light', m.warm * k, (g) => { const rg = g.createRadialGradient(sx, sy, 50, sx, sy, late ? 2000 : 2200); rg.addColorStop(0, late ? '#ffc870' : '#ffd890'); rg.addColorStop(0.55, late ? '#f8d090' : '#f8dca4'); rg.addColorStop(1, late ? '#b0b49c' : '#a8b8d0'); BIG(g, rg); }, T);
  atop(c, 'multiply', (late ? 0.18 : 0.08) * k, (g) => BIG(g, late ? '#f8e0b4' : '#f6eccc'), T);
}
// any mood's sky
function skyFor(g, m, o = {}) { if (isDay(m)) paintDaySky(g, m, o); else paintSky(g, isNight(m) ? 'night' : { ...m, name: 'dusk' }, isNight(m) ? o : { streaks: ['#f0c096', '#e8b48e', '#f4cc9c'], ...o }); }
// the far land's haze, in a band over the horizon
function hazeBand(c, m, y0, y1, k = 0.6, T = pageT()) {
  const g = c.getContext('2d'); g.save(); T(g); g.globalCompositeOperation = 'source-atop';
  const hg = g.createLinearGradient(0, y0, 0, y1); hg.addColorStop(0, rgba(m.haze, 0)); hg.addColorStop(0.35, rgba(m.haze, m.hazeK * k)); hg.addColorStop(0.65, rgba(m.haze, m.hazeK * k * 0.6)); hg.addColorStop(1, rgba(m.haze, 0));
  g.fillStyle = hg; g.fillRect(-8000, y0, 24000, y1 - y0);
  if (m.sun && !isNight(m)) { g.globalCompositeOperation = 'screen'; pool(g, m.sun[0], Math.max(m.sun[1] + 260, 560), 800, 180, m.glow, isDay(m) ? 0.12 : 0.3); }
  g.restore();
}

// ---------------------------------------------------------------- spring colours
export const SP = {
  grass: ['#a4bc6c', '#8eb060', '#b8c87a', '#7ea458', '#aec482', '#c4cc86'],
  lawn: ['#b4c878', '#a8c070', '#c2d088', '#9cba6a', '#bccc80'],
  shade: ['#6e8e4e', '#62844a', '#7a9656'],
  leaf: ['#6e9a44', '#7ea84c', '#5e8a3e', '#8cb456'],
  oak: ['#5e8040', '#6a8c46', '#557838', '#7a9a4c'],
  hedge: ['#5a7e3e', '#668a44', '#4e7036', '#729450'],
  fields: ['#c6d48a', '#b0c47c', '#e6dc78', '#d8c898', '#a8c07a', '#cad88e'],
};

// ================================================================ AMBIENT LIFE (functions of t, cheap per frame)
// dew sparkling on the grass in the morning: tiny four-point glints that twinkle at fixed spots
export function dewGlints(g, t, area, n = 40, seed = 3, k = 1) {
  if (k <= 0) return;
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = r.range(area.x0, area.x1), y = r.range(area.y0, area.y1), ph = r() * TAU, sp = r.range(0.6, 1.6), a = Math.pow(Math.max(0, Math.sin(t * sp + ph)), 6) * k;
    if (a < 0.05) continue; const L = (3 + 5 * a) * (0.6 + (y - area.y0) / (area.y1 - area.y0 || 1) * 0.6);
    g.strokeStyle = `rgba(255,255,240,${0.9 * a})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke();
    g.fillStyle = `rgba(255,255,250,${a})`; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill();
  }
  g.restore();
}
// dandelion seeds floating up and across (little white parachutes)
export function dandelionSeeds(g, t, n = 6, area = { x0: 0, x1: 1920, y0: 300, y1: 800 }, seed = 7, k = 1) {
  if (k <= 0) return;
  g.save(); g.strokeStyle = `rgba(255,255,250,${0.8 * k})`; g.fillStyle = `rgba(255,255,250,${0.75 * k})`; g.lineWidth = 0.8;
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.03 * (0.7 + 0.6 * noise1(i, seed)) + noise1(i * 3.3, seed + 1)) % 1), x = area.x0 + (area.x1 - area.x0) * ((noise1(i * 7.1, seed + 2) + u * 0.6) % 1), y = area.y1 - (area.y1 - area.y0) * u + Math.sin(t * 0.8 + i) * 12;
    const a = Math.sin(u * Math.PI); if (a < 0.05) continue;
    g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.7 + i) * 0.3);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 9); g.stroke(); for (let q = 0; q < 7; q++) { const aa = -Math.PI / 2 + (q - 3) * 0.32; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(aa) * 6, Math.sin(aa) * 6); g.stroke(); }
    g.beginPath(); g.ellipse(0, 10, 1.2, 2, 0, 0, TAU); g.fill(); g.restore();
  }
  g.restore();
}
// dappled light under a tree: soft sunny pools that drift and breathe with the breeze
export function dapples(g, t, area, n = 24, seed = 5, k = 1, col = '#fff0c0') {
  if (k <= 0) return;
  const r = rng(seed), b = breeze(t); g.save(); g.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const x = r.range(area.x0, area.x1) + Math.sin(t * 0.6 + i) * 6 * b, y = r.range(area.y0, area.y1), rx = r.range(14, 40) * (0.6 + (y - area.y0) / (area.y1 - area.y0 || 1) * 0.6), a = (0.16 + 0.12 * Math.sin(t * (0.5 + r() * 0.6) + i)) * k;
    pool(g, x, y, rx, rx * 0.3, col, a); }
  g.restore();
}
// a bumblebee at (x, y): round, striped, wings a blur when flying; s scale, dir 1 faces left; still: wings folded
export function bumblebee(g, t, x, y, s = 1, dir = 1, still = 0) {
  const f = still > 0.5 ? 0.15 * Math.max(0, Math.sin(t * 9)) : Math.abs(Math.sin(t * 40));
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  g.fillStyle = 'rgba(240,248,255,0.6)'; g.beginPath(); g.ellipse(3, -8 - f * 3, 7, 4 + f * 1.5, -0.5 - f * 0.4, 0, TAU); g.ellipse(-1, -8 - f * 2, 6, 3.5, -0.9, 0, TAU); g.fill();
  g.fillStyle = '#f2c03c'; g.beginPath(); g.ellipse(0, 0, 9, 7, 0, 0, TAU); g.fill();
  g.fillStyle = '#3a2c24'; g.fillRect(-1.5, -6.5, 3.4, 13); g.beginPath(); g.ellipse(7, 0, 3.4, 5.4, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(-9.5, 0, 4.4, 4.4, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(-10.5, -1.4, 1.2, 0, TAU); g.fill();
  g.strokeStyle = '#3a2c24'; g.lineWidth = 1; g.beginPath(); g.moveTo(-11, -3); g.lineTo(-14, -8); g.moveTo(-10, -3.5); g.lineTo(-11, -9); g.stroke();
  g.restore();
}
// a bee flying in along a lazy loop to land at (x, y): k 0 (off the top right) .. 1 (landed). Returns its position.
export function beeFlight(g, t, x, y, k, s = 1, from = [x + 700, y - 420]) {
  if (k <= 0) return null;
  const u = clamp(k), e = 1 - Math.pow(1 - u, 2.2), lx = lerp(from[0], x, e), ly = lerp(from[1], y, e);
  const wob = (1 - u) * 1, bx = lx + Math.sin(t * 3.1) * 30 * wob + Math.sin(u * 9) * 60 * wob, by = ly + Math.sin(t * 4.3 + 1) * 18 * wob - Math.sin(u * Math.PI) * 60;
  const dir = from[0] > x ? 1 : -1;
  bumblebee(g, t, bx, by - 7 * s * (u >= 1 ? 1 : 0), s, dir, u >= 1 ? 1 : 0);
  return [bx, by];
}
// a ladybird (s 1 ~ 14 px long): red with spots, a black head; a angle (0 = facing left)
export function ladybird(g, x, y, s = 1, a = 0, t = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.strokeStyle = '#2a2018'; g.lineWidth = 0.9; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 3, 2); g.lineTo(i * 4 + Math.sin(t * 12 + i) * 0.6, 6); g.stroke(); }
  g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(-6.5, 0, 3.6, 3.2, 0, 0, TAU); g.fill();
  g.fillStyle = '#d8382a'; g.beginPath(); g.ellipse(0.5, -0.5, 7.5, 6, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,220,200,0.55)'; g.beginPath(); g.ellipse(-1, -3.5, 3, 1.4, -0.3, 0, TAU); g.fill();
  g.fillStyle = '#2a2018'; for (const [px, py, pr] of [[-1.5, -2, 1.5], [3, 1.5, 1.6], [4, -3, 1.2], [-2, 2.5, 1.2]]) { g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill(); }
  g.strokeStyle = '#2a2018'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2.5, -6); g.lineTo(-2.5, 5); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-7.5, -1.2, 0.9, 0, TAU); g.fill();
  g.restore();
}
// a daisy seen a little from above, opening: open 0 a closed pink-tipped bud .. 1 wide open; s ~ petal length
export function daisy(g, x, y, s, open = 1, a = 0, stem = 0) {
  if (stem) { g.strokeStyle = 'rgba(90,128,62,0.9)'; g.lineWidth = Math.max(1, s * 0.16); g.beginPath(); g.moveTo(x, y + stem); g.quadraticCurveTo(x + s * 0.4, y + stem * 0.5, x, y); g.stroke(); }
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.62);
  const o = clamp(open), n = 14, L = s * (0.35 + 0.65 * o);
  for (let i = 0; i < n; i++) { const an = i / n * TAU, sp = o > 0.15 ? an : -Math.PI / 2 + (i / n - 0.5) * 1.2, ll = o > 0.15 ? L : s * 0.7;
    g.save(); g.rotate(lerp(-Math.PI / 2 + (i / n - 0.5) * 0.8, an, o));
    g.fillStyle = o < 0.5 ? mix('#f0a8b8', '#fdfaf2', o * 2) : '#fdfaf2'; g.beginPath(); g.ellipse(ll * 0.55, 0, ll * 0.5, s * 0.12 * (0.6 + o * 0.4), 0, 0, TAU); g.fill();
    if (o > 0.4) { g.fillStyle = 'rgba(236,160,180,0.5)'; g.beginPath(); g.ellipse(ll * 0.98, 0, s * 0.08, s * 0.07, 0, 0, TAU); g.fill(); }
    g.restore(); void sp; }
  g.fillStyle = '#f4c430'; g.beginPath(); g.arc(0, 0, s * (0.16 + 0.1 * o), 0, TAU); g.fill();
  g.fillStyle = 'rgba(200,140,20,0.6)'; g.beginPath(); g.arc(s * 0.04, s * 0.05, s * 0.1 * (0.5 + o * 0.5), 0, TAU); g.fill();
  g.restore();
}
// a clover: three heart-shaped leaflets with a pale chevron, and (head) a round pink-white flower on a stalk
export function clover(g, x, y, s, seed, head = 0, hx = 0) {
  const r = rng(seed), col = r.pick(['#5e8e44', '#6a9a4c', '#548440', '#76a254']);
  if (head) { const tx = x + hx * s, ty = y - 26 * s * head; g.strokeStyle = 'rgba(90,130,60,0.95)'; g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + hx * s * 0.2, ty + 10 * s, tx, ty); g.stroke();
    const pc = r.pick(['#f0c8d4', '#ecb4c8', '#f6e4ea', '#e8a8c0']); for (let q = 0; q < 14; q++) { const a = r() * TAU, d = r() * 5 * s; g.fillStyle = rgba(q % 3 ? pc : shade(pc, 0.15), 0.95); g.beginPath(); g.ellipse(tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.9, 2.4 * s, 1.6 * s, a, 0, TAU); g.fill(); }
    ink(g, ellipse(tx, ty, 6.2 * s, 5.8 * s, 12).slice(2, 10), { width: 0.7, alpha: 0.35, gaps: 0.8, seed }); }
  const lx = x + r.gauss(0, 3) * s, ly = y - 8 * s;
  g.strokeStyle = 'rgba(90,130,60,0.9)'; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke();
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 2.1 + r.gauss(0, 0.15); g.save(); g.translate(lx, ly); g.rotate(a); g.scale(s, s * 0.7);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(4, -6, 12, -6, 11, 1); g.bezierCurveTo(12, 6, 4, 6, 0, 0); g.fill();
    g.strokeStyle = 'rgba(220,234,200,0.3)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(5, -2); g.lineTo(7, 0); g.lineTo(5, 2); g.stroke(); g.restore(); }
}
// a dandelion flower (yellow) or a seed clock (white), s ~ 1 = a 12 px head on a 50 px stalk
function dandelion(g, x, y, s, seed, clock = false) {
  const r = rng(seed), hx = x + r.gauss(0, 6) * s, hy = y - 50 * s;
  g.strokeStyle = 'rgba(110,140,70,0.9)'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r.gauss(0, 4) * s, y - 25 * s, hx, hy); g.stroke();
  for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.8; g.fillStyle = 'rgba(96,134,62,0.9)'; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(9 * s, 0, 10 * s, 2.6 * s, 0, 0, TAU); g.fill(); g.restore(); }
  if (clock) { g.fillStyle = 'rgba(255,255,250,0.55)'; g.beginPath(); g.arc(hx, hy, 11 * s, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,250,0.8)'; g.lineWidth = 0.6;
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * 11 * s, hy + Math.sin(a) * 11 * s); g.stroke(); } }
  else { for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; g.fillStyle = rgba(k % 2 ? '#f4c42c' : '#f8d448', 0.95); g.beginPath(); g.ellipse(hx + Math.cos(a) * 5 * s, hy + Math.sin(a) * 3.5 * s, 4 * s, 1.8 * s, a, 0, TAU); g.fill(); }
    g.fillStyle = '#e8a820'; g.beginPath(); g.ellipse(hx, hy, 3.6 * s, 2.6 * s, 0, 0, TAU); g.fill(); }
}

// ---------------------------------------------------------------- painters shared by the sets
// spring meadow ground in the shape sh: brushed greens, grass hatching, darker under the far edge, a soft gradient
function meadowGround(g, sh, seed, o = {}) {
  const r = rng(seed), cols = o.cols || SP.grass, ytop = o.ytop ?? 660, b = (o.box || [-M, ytop, W + M, H + MY]);
  brushW(g, sh, cols, { seed, count: o.count ?? 420, angle: (x) => -0.04 + noise1(x * 0.003, seed) * 0.3, width: [10, 40], len: [30, 160], alpha: [0.12, 0.3], base: 0.5, under: true, lifts: 0.18 });
  hatch(g, sh, { color: shade(cols[1], 0.32), count: o.hatch ?? 6000, len: 10, width: 1, alpha: 0.3, seed: seed + 1, dir: () => -Math.PI / 2 + 0.1, curve: 0.5, density: (x, y) => 0.3 + 0.7 * clamp((y - ytop) / 300) });
  hatch(g, sh, { color: INKC, count: Math.round((o.hatch ?? 6000) / 4), len: 9, width: 0.8, alpha: 0.24, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5, density: (x, y) => clamp((y - ytop) / 500) });
  g.save(); path(g, sh); g.clip();
  g.filter = 'blur(14px)';
  for (let k = 0; k < 44; k++) { const x = r.range(b[0], b[2]), y = r.range(ytop + 20, b[3]); g.fillStyle = rgba(r.pick(['#6e9248', '#86a854', '#bccc70', '#7ca04e', '#d0d488']), r.range(0.1, 0.24)); g.beginPath(); g.ellipse(x, y, r.range(80, 260), r.range(14, 40), 0, 0, TAU); g.fill(); }
  g.filter = 'none'; g.globalCompositeOperation = 'multiply'; const fg = g.createLinearGradient(0, ytop + 100, 0, H + MY); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, 'rgba(130,160,96,0.45)'); g.fillStyle = fg; g.fillRect(b[0], ytop, b[2] - b[0], H + MY - ytop);
  g.restore();
}
// the far country: blue hills with trees, the green hills patchworked into fields with hedgerows, farms
function farCountry(g, x0, x1, seed, o = {}) {
  const r = rng(seed), y1 = o.y1 ?? 548, y2 = o.y2 ?? 616, bot = o.bottom ?? 800;
  const h1 = hillLine(x0 - 40, x1 + 40, y1, 70, seed, 30, 0.0016);
  hillBand(g, h1, bot, C.far.map((c) => mix(c, '#dfe6e4', 0.3)), seed + 1, { inkA: 0.2, count: Math.round((x1 - x0) / 13) });
  for (let x = x0; x < x1; x += r.range(26, 46)) if (noise1(x * 0.004, seed) > 0.42) roundTree(g, x, yOn(h1, x) + 12, r.range(9, 16), seed + Math.round(x), { haze: 0.55, hazeCol: '#dce4e0', inkA: 0.2 });
  const h2 = hillLine(x0 - 40, x1 + 40, y2, 40, seed + 5, 30, 0.0027);
  hillBand(g, h2, bot, C.hill.map((c) => mix(c, '#e8ecd0', 0.16)), seed + 6, { inkA: 0.28, count: Math.round((x1 - x0) / 13) });
  // the patchwork: fields between hedgerows, spring greens, a yellow field of rape, a ploughed one
  let xa = x0 - 40;
  while (xa < x1 + 40) { const xb = xa + r.range(160, 340), lean = r.range(-40, 40), col = mix(r.pick(SP.fields), '#e6ecd8', 0.12);
    const top = []; for (let x = xa; x <= xb; x += 20) top.push([x, yOn(h2, x) + 6]);
    const fld = top.concat([[xb + lean, bot], [xa + lean, bot]]);
    wash(g, fld, { color: col, opacity: 0.62, seed: seed + Math.round(xa), layers: 6, edge: 0.1 });
    hatch(g, fld, { color: shade(col, 0.3), count: Math.round((xb - xa) / 3), len: 12, width: 0.7, alpha: 0.18, seed: seed + 7 + Math.round(xa), dir: () => r.range(-0.2, 0.2), curve: 0.1 });
    // a hedgerow down the field's edge: a line of tiny round bushes
    const ya = yOn(h2, xb) + 6, yb = Math.min(bot, ya + 90); penLine(g, [[xb, ya], [lerp(xb, xb + lean, (yb - ya) / (bot - ya)), yb]], { color: mix('#5e8040', '#e2e8dc', 0.25), w: 5, alpha: 0.7, weight: (u) => 0.6 + u * 0.6 });
    const n = 12; for (let i = 0; i <= n; i++) { const v = i / n, hy = lerp(ya, yb, v), hx = lerp(xb, xb + lean, (hy - ya) / (bot - ya)); roundTree(g, hx, hy + 3, lerp(4, 7, v), seed + 100 + Math.round(hx) + i, { haze: 0.12, hazeCol: '#e2e8dc', inkA: 0.18, tall: 0.6, cols: SP.hedge }); }
    xa = xb; }
  for (const yy of o.hedgeRows || [42]) { const pts = []; for (let x = x0; x <= x1; x += 30) pts.push([x, yOn(h2, x) + yy]); ink(g, pts, { width: 0.8, alpha: 0.3, gaps: 1.3, seed: seed + yy });
    const band = pts.map(([x, y]) => [x, y + 2]).concat(pts.slice().reverse().map(([x, y]) => [x, y - 7])); wash(g, band, { color: mix('#5e8040', '#e2e8dc', 0.2), opacity: 0.8, seed: seed + yy + 1, layers: 6, edge: 0.2 });
    for (let x = x0; x < x1; x += r.range(12, 20)) if (noise1(x * 0.006, seed + yy) > 0.3) roundTree(g, x, yOn(h2, x) + yy + 6, r.range(7, 12), seed + 300 + Math.round(x), { haze: 0.12, hazeCol: '#e2e8dc', inkA: 0.25, tall: 0.7, squash: 0.8, cols: SP.hedge }); }
  const refs = [];
  for (const [fx, fs] of o.farms || []) { const fy = yOn(h2, fx) + 22 * fs / 0.6; refs.push(cottageFar(g, fx, fy, fs, seed + 60 + fx, { haze: 0.14 }));
    barnFar(g, fx + 150 * fs, fy + 4, fs * 0.9, seed + 61 + fx, 0.14);
    roundTree(g, fx - 120 * fs, fy + 8, 40 * fs, seed + 62 + fx, { haze: 0.14, hazeCol: '#e4e8d8', cols: SP.oak }); roundTree(g, fx + 290 * fs, fy + 6, 30 * fs, seed + 63 + fx, { haze: 0.14, hazeCol: '#e4e8d8', cols: SP.oak }); }
  return { h1, h2, farms: refs };
}
// a little red-brown barn far off
function barnFar(g, x, y, s, seed, haze = 0.15) {
  const col = (c) => mix(c, '#e4e4d8', haze), w = 120 * s, h = 56 * s;
  const wall = rect(x - w / 2, y - h, x + w / 2, y); wash(g, wall, { color: col('#b06a4c'), opacity: 0.97, seed, layers: 8, under: true });
  hatch(g, wall, { color: col('#5a2e20'), count: Math.round(50 * s), len: h * 0.8, width: 0.7, alpha: 0.35, seed: seed + 1, dir: () => -Math.PI / 2, curve: 0 });
  const roof = [[x - w / 2 - 8 * s, y - h + 2 * s], [x - w * 0.2, y - h - 36 * s], [x + w * 0.2, y - h - 36 * s], [x + w / 2 + 8 * s, y - h + 2 * s]];
  wash(g, dzP(roof), { color: col('#6e5a50'), opacity: 0.97, seed: seed + 2, layers: 8 });
  wash(g, rect(x - 12 * s, y - h * 0.7, x + 12 * s, y), { color: col('#5a3a2c'), opacity: 0.95, seed: seed + 3, layers: 4 });
  ink(g, roof, { closed: true, width: 0.8, alpha: 0.5, seed: seed + 4 }); ink(g, wall, { closed: true, width: 0.8, alpha: 0.45, seed: seed + 5 });
}
const dzP = (p) => LM.dz(p);
// A tree with a real structure: a tapered, leaning trunk with bark ink, limbs forking off it with twigs, a shaded back
// mass, and lit leaf clumps sitting ON the limbs' ends and sprays (sky showing between them). s 1 ~ a 330 px trunk.
// o.limbs: [[angle (rad, -PI/2 = up), length, height on the trunk 0..1]...]; o.cols; o.lean; returns {clumps, trunk}.
export function paintTree(g, x, gy, s, seed, o = {}) {
  const r = rng(seed), cols = o.cols || SP.oak, lean = o.lean ?? r.gauss(0, 0.06), H0 = (o.h ?? 330) * s;
  const tpts = []; for (let k = 0; k <= 4; k++) { const v = k / 4; tpts.push([x + lean * H0 * v + Math.sin(v * 2.6 + seed) * 10 * s, gy + 8 * s - H0 * v]); }
  const top = tpts[4], limbs = (o.limbs || [[-2.5, 260, 0.75], [-2.0, 240, 0.95], [-1.45, 230, 1], [-0.95, 250, 0.9], [-0.55, 240, 0.7]]).map(([a, L, h], i) => {
    const bx = lerp(tpts[0][0], top[0], h), by = lerp(tpts[0][1], top[1], h), Ls = L * s, aa = a + r.gauss(0, 0.06);
    const pts = [[bx, by]]; for (let k = 1; k <= 4; k++) { const v = k / 4, cur = (aa < -Math.PI / 2 ? 1 : -1) * 0.25 * v; pts.push([bx + Math.cos(aa + cur) * Ls * v, by + Math.sin(aa + cur) * Ls * v - Math.sin(v * Math.PI) * 14 * s]); }
    return { pts, w0: (o.lw ?? 50) * s * (1 - 0.3 * (1 - h)), w1: 9 * s, sd: seed + 10 + i };
  });
  // the shaded back mass of the crown, behind the limbs
  const ends = limbs.map((L) => L.pts[4]), mids = limbs.map((L) => L.pts[2]);
  const back = []; for (const [ex, ey] of ends) for (let k = 0; k < 2; k++) back.push([ex + r.gauss(0, 40 * s), ey + r.gauss(10, 30) * s, r.range(70, 100) * s]);
  for (const [mx, my] of mids) back.push([mx + r.gauss(0, 20 * s), my - 30 * s, r.range(70, 90) * s]);
  back.push([top[0], top[1] - 120 * s, 110 * s]);
  back.sort((p, q) => p[1] - q[1]);
  if (o.shadow !== false) { g.save(); g.filter = `blur(${(18 * s).toFixed(1)}px)`; g.fillStyle = 'rgba(50,70,40,0.26)'; g.beginPath(); g.ellipse(x, gy + 10 * s, 260 * s, 30 * s, 0, 0, TAU); g.fill(); g.restore(); }
  for (const [i, [cx, cy, rr]] of back.entries()) leafClump(g, cx, cy, rr, seed + 100 + i, { dark: 0.3, cols });
  // limbs (with twigs at their ends), the trunk over them, root flare
  for (const L of limbs) { bough(g, L.pts, L.w0, L.w1, L.sd, { knots: 0, barkK: o.barkK ?? 1, lw: 1.6 * Math.max(0.6, s) });
    const e = L.pts[4], q = L.pts[3]; for (let k = 0; k < 3; k++) { const a = Math.atan2(e[1] - q[1], e[0] - q[0]) + r.gauss(0, 0.6), l = r.range(40, 80) * s; twig(g, [e, [e[0] + Math.cos(a) * l * 0.5, e[1] + Math.sin(a) * l * 0.5 + 4 * s], [e[0] + Math.cos(a) * l, e[1] + Math.sin(a) * l]], Math.max(1.2, 4 * s)); } }
  const trunk = bough(g, tpts, (o.tw ?? 100) * s, (o.tw ?? 100) * 0.55 * s, seed + 1, { knots: s > 0.8 ? 2 : 0, lichen: 2, barkK: o.barkK ?? 1, lw: 1.8 * Math.max(0.6, s) });
  for (const sd of [-1, 1]) bough(g, [[x, gy - 30 * s], [x + sd * 70 * s, gy + 2 * s], [x + sd * 120 * s, gy + 10 * s]], 50 * s, 8 * s, seed + 5 + sd, { knots: 0, lw: 1.4 * Math.max(0.6, s), lichen: 0.5 });
  // lit clumps on the limbs: at each end, and one on the way out (the limb shows between)
  const front = []; for (const L of limbs) { const e = L.pts[4], m = L.pts[3]; front.push([e[0] + r.gauss(0, 12 * s), e[1] - 26 * s, r.range(68, 90) * s], [m[0] + r.gauss(0, 10 * s), m[1] - 46 * s, r.range(52, 70) * s]); }
  front.push([top[0] + r.gauss(0, 20 * s), top[1] - 150 * s, 90 * s]);
  front.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of front.entries()) leafClump(g, cx, cy, rr, seed + 200 + i, { cols, lightX: o.lightX ?? 0.35 });
  return { clumps: front, back, trunk: trunk.sh, limbs };
}
// a cast shadow, fast: all the shapes in one blurred multiply fill in the mood's shadow colour
function castShadow(g, shapes, m, k = 1, blur = 8) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${(blur * RES).toFixed(1)}px)`; g.fillStyle = rgba(m.shadow, Math.min(0.9, m.shadowA * 1.3 * k)); g.beginPath();
  for (const sh of shapes) { g.moveTo(...sh[0]); for (const p of sh) g.lineTo(...p); g.closePath(); } g.fill(); g.restore();
}
// a fallen log lying side-on on the ground at y (its foot), from x0 to x1, radius rr; the cut end on the right
function logSide(g, x0, x1, y, rr, seed) {
  const r = rng(seed), top = y - 2 * rr, body = smooth([[x0 + 10, y - rr * 0.2], [x0, y - rr], [x0 + 14, top + 2], [(x0 + x1) / 2, top - 3], [x1, top], [x1, y], [(x0 + x1) / 2, y + 3]]);
  g.save(); g.filter = 'blur(8px)'; g.fillStyle = 'rgba(50,66,40,0.35)'; g.beginPath(); g.ellipse((x0 + x1) / 2 - 20, y + 2, (x1 - x0) * 0.6, rr * 0.4, 0, 0, TAU); g.fill(); g.restore();
  wash(g, body, { color: '#8a7058', opacity: 0.98, seed, layers: 12, under: '#d8c8b0' });
  g.save(); path(g, body); g.clip(); g.filter = `blur(${(rr * 0.25).toFixed(1)}px)`;
  g.fillStyle = 'rgba(50,38,28,0.5)'; g.fillRect(x0 - 10, y - rr * 0.7, x1 - x0 + 20, rr); g.fillStyle = 'rgba(250,236,200,0.4)'; g.fillRect(x0, top - 4, x1 - x0, rr * 0.5);
  g.filter = 'none';
  for (let k = 0; k < (x1 - x0) / 3; k++) { const yy = r.range(top + 2, y - 2), xx = r.range(x0, x1), l = r.range(12, 40); ink(g, [[xx, yy], [xx + l, yy + r.gauss(0, 1)]], { width: r.range(0.6, 1.2), alpha: yy > y - rr ? 0.5 : 0.3, gaps: 0.6, seed: seed + k }); }
  for (let k = 0; k < (x1 - x0) / 2; k++) { g.fillStyle = rgba(r.pick(['#8aa858', '#9cb864', '#7a9a4c', '#b0c070']), 0.75); g.beginPath(); g.ellipse(r.range(x0 + 10, x1 - 20), top + r.range(0, rr * 0.5), r.range(3, 8), r.range(2, 4), 0, 0, TAU); g.fill(); }
  g.restore();
  penLine(g, body, { closed: true, w: 1.8, alpha: 0.8, seed: seed + 1 });
  // the cut end: pale wood with rings
  const ce = ellipse(x1, y - rr, rr * 0.42, rr, 22);
  wash(g, ce, { color: '#d8bc8c', opacity: 0.98, seed: seed + 2, layers: 8 });
  for (let k = 1; k < 4; k++) ink(g, ellipse(x1 + 1, y - rr, rr * 0.42 * k / 4, rr * k / 4, 18), { closed: true, width: 0.7, alpha: 0.45, seed: seed + 3 + k, color: '#8a6440' });
  penLine(g, ce, { closed: true, w: 1.6, alpha: 0.8, seed: seed + 9 });
  // a stub of a branch, grass and a toadstool at its foot
  bough(g, [[lerp(x0, x1, 0.35), top + 4], [lerp(x0, x1, 0.32), top - rr * 0.6], [lerp(x0, x1, 0.28), top - rr * 1.1]], rr * 0.5, rr * 0.25, seed + 5, { knots: 0, lw: 1.2, lichen: 0.5 });
  for (let k = 0; k < 10; k++) grassFlicks(g, r.range(x0, x1), y + r.range(-2, 6), r.range(14, 24), { seed: seed + 40 + k, n: 5, colors: SP.grass, inkA: 0.4 });
  shroom(g, x0 + 20, y + 4, 0.8, seed + 50, false);
}
// a tree stump with roots (the squirrels' grandstand), top at y - h
function stump(g, x, y, w, h, seed) {
  const body = smooth([[x - w * 0.7, y + 4], [x - w * 0.5, y - h * 0.3], [x - w * 0.5, y - h], [x + w * 0.5, y - h], [x + w * 0.5, y - h * 0.3], [x + w * 0.75, y + 4], [x, y + 8]]);
  wash(g, body, { color: '#8a7462', opacity: 0.98, seed, layers: 10, under: '#d8c8b0' });
  g.save(); path(g, body); g.clip(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(50,38,28,0.45)'; g.fillRect(x + w * 0.1, y - h, w, h + 10); g.restore();
  hatch(g, body, { color: INKC, count: Math.round(w * 0.8), len: h * 0.3, width: 0.8, alpha: 0.4, seed: seed + 1, dir: () => -Math.PI / 2, curve: 0.2 });
  const topE = ellipse(x, y - h, w * 0.5, w * 0.16, 22); wash(g, topE, { color: '#d8bc8c', opacity: 0.98, seed: seed + 2, layers: 6 });
  for (let k = 1; k < 4; k++) ink(g, ellipse(x, y - h, w * 0.5 * k / 4, w * 0.16 * k / 4, 16), { closed: true, width: 0.6, alpha: 0.4, seed: seed + 3 + k, color: '#8a6440' });
  penLine(g, body, { closed: true, w: 1.6, alpha: 0.8, seed: seed + 8 }); penLine(g, topE, { closed: true, w: 1.2, alpha: 0.7, seed: seed + 9 });
}
// a winding earth path along pts (far -> near), width from the y (perspective); worn pale in the middle, stones, edges
function earthPath(g, pts, wAt, seed, o = {}) {
  const r = rng(seed), P = smooth(pts, false, 6), Lp = [], Rp = [];
  for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = wAt(P[i][1]) / 2 * (1 + 0.14 * Math.sin(i * 0.6) * noise1(i * 0.3, seed));
    Lp.push([P[i][0] + nx * w, P[i][1] + ny * w * 0.5]); Rp.push([P[i][0] - nx * w, P[i][1] - ny * w * 0.5]); }
  const road = Lp.concat(Rp.slice().reverse());
  brushW(g, road, ['#e0cca4', '#d6c09a', '#e6d6b4', '#ccb48c'], { seed: seed + 5, count: o.count ?? 160, width: [8, 26], len: [30, 120], angle: () => -0.08, alpha: [0.14, 0.3], base: 0.75, under: '#ece2c8', lifts: 0.25 });
  g.save(); g.filter = 'blur(6px)'; g.strokeStyle = 'rgba(252,244,222,0.55)'; g.lineCap = 'round'; for (let i = 1; i < P.length; i++) { g.lineWidth = wAt(P[i][1]) * 0.28; g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); } g.restore();
  ink(g, Lp, { width: 1, alpha: 0.35, gaps: 2.2, seed: seed + 6 }); ink(g, Rp, { width: 1.1, alpha: 0.4, gaps: 2, seed: seed + 7 });
  for (let i = 0; i < (o.stones ?? 60); i++) { const p = P[Math.floor(r() * P.length)], k = wAt(p[1]) / 100; stone(g, p[0] + r.gauss(0, 24 * k), p[1] + r.gauss(0, 6 * k), r.range(3, 7) * k, r.range(2, 4) * k, r.pick(C.stone), seed + 30 + i, { lw: 0.6, inkA: 0.4 }); }
  for (let i = 0; i < (o.tufts ?? 60); i++) { const p = P[Math.floor(r() * P.length)], k = wAt(p[1]) / 100, sd = r() < 0.5 ? -1 : 1; grassFlicks(g, p[0] + r.gauss(0, 10), p[1] + sd * 40 * k * 0.5 + 8 * k, 12 * k, { seed: seed + 100 + i, n: 5, colors: SP.grass, inkA: 0.4 }); }
  return { Lp, Rp, P };
}
function pathPoint(pts, u, kAt) {
  const segs = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); tot += d; }
  let d = clamp(u) * tot; for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const f = clamp(d / segs[i]), x = lerp(pts[i][0], pts[i + 1][0], f), y = lerp(pts[i][1], pts[i + 1][1], f); return { x, y, k: kAt(y) }; } d -= segs[i]; }
}
// scatter little wildflowers (dabs far, painted flowers near) over a ground band, skipping where skip(x, y)
function flowerDrifts(g, seed, y0, y1, n, skip = () => false, kinds = [0, 0, 0, 1, 1], o = {}) {
  const r = rng(seed);
  for (let k = 0; k < n; k++) { const cx = r.range(o.x0 ?? -M, o.x1 ?? W + M), cy = r.range(y0, y1), d = clamp((cy - y0 + 20) / (y1 - y0 + 200)), kind = r.pick(kinds);
    for (let q = 0; q < 18 + d * 26; q++) { const x = cx + r.gauss(0, 50 + d * 80), y = cy + r.gauss(0, 6 + d * 14), sz = 1.2 + d * 3; if (skip(x, y)) continue;
      g.fillStyle = rgba(kind === 1 ? '#fcf8ee' : kind === 5 ? '#f4c42c' : r.pick(['#f2c840', '#f6d050', '#e8b830']), 0.92); g.beginPath(); g.ellipse(x, y, sz, sz * 0.7, 0, 0, TAU); g.fill();
      if (kind === 1 && sz > 2) { g.fillStyle = '#f0c040'; g.beginPath(); g.arc(x, y, sz * 0.35, 0, TAU); g.fill(); }
      if (sz > 2.5) { g.fillStyle = 'rgba(90,120,60,0.6)'; g.fillRect(x - 0.5, y + sz * 0.6, 1, sz * 2.4); } } }
}

// ================================================================ THE MEADOW: a bright spring morning (2x)
// The far blue hills and the patchwork fields with two farms; a row of trees and a hedge; the meadow with the path
// winding in from the front right and away to the farm; a daisy lawn with two fallen logs on the left; the clover patch
// by the path on the right where the tortoise greets the ladybird.
const MPATH = [[1240, 664], [1130, 682], [980, 702], [840, 724], [800, 748], [900, 776], [1080, 806], [1250, 836], [1370, 872], [1450, 940], [1500, 1150]];
const mpathW = (y) => 110 * clamp((y - 640) / (860 - 640), 0.12, 1.9);
const MPATH_N = MPATH.slice(5);   // near part (monotonic in x)
export const MEADOW = {
  tortoise: { x: 1310, y: 0, s: 0.46 },
  ladybird: { x: 1150, y: 0 },
  hare: { x: 960, y: 820, s: 0.46 },
  clover: { x: 1030, y: 836 },
  logs: [{ x0: 170, x1: 400, ground: 812, r: 26 }, { x0: 520, x1: 690, ground: 790, r: 21 }],
  hopY: 806,
  enter: { x: 2060, y: 820 },
  groundAt: (x) => yOn(MPATH_N, x),
  pathAt: (u) => pathPoint(MPATH, u, (y) => mpathW(y) / mpathW(870)),
  sun: MOODS.morning.sun,
};
MEADOW.tortoise.y = MEADOW.groundAt(MEADOW.tortoise.x) + 6;
MEADOW.logs.forEach((L) => { L.top = L.ground - 2 * L.r; });
const CLOVER_HEAD = { x: 1166, y: 862 };        // the tall clover he greets (its stalk's foot)
MEADOW.ladybird = { x: CLOVER_HEAD.x + 4, y: CLOVER_HEAD.y - 52 - 7 };
const MREF = {};
function meadowFar(g, seed = 1100) {
  const fc = farCountry(g, -M, W + M, seed, { y1: 540, y2: 604, bottom: 760, farms: [[1580, 0.5], [300, 0.36]], hedgeRows: [40] });
  MREF.farm = fc.farms[0];
}
function meadowMid(g, seed = 1100) {
  // a row of trees and the hedge across the meadow's top edge (painted with the near layer: no haze on them)
  hedge(g, -M - 40, 1060, 690, 24, seed + 20, { cols: SP.hedge, inkA: 0.36 });
  hedge(g, 1300, W + M + 40, 680, 22, seed + 21, { cols: SP.hedge, inkA: 0.36 });
  paintTree(g, 1180, 668, 0.3, seed + 30, { cols: SP.oak });
  paintTree(g, 120, 694, 0.5, seed + 31, { cols: SP.oak, lean: 0.04 });
  paintTree(g, 1820, 690, 0.56, seed + 32, { cols: SP.leaf, lean: -0.05 });
  roundTree(g, 1420, 686, 40, seed + 33, { cols: SP.leaf, haze: 0.08, hazeCol: '#e4e8d8' });
  roundTree(g, 1500, 690, 28, seed + 34, { cols: SP.oak, haze: 0.08, hazeCol: '#e4e8d8' });
}
const offMPath = (x, y) => Math.abs(y - (x > 800 ? yOn(MPATH_N, x) : 9999)) < mpathW(y) * 0.45;
function meadowNear(g, seed = 1200) {
  const r = rng(seed); meadowMid(g);
  const edge = []; for (let x = -M - 40; x <= W + M + 40; x += 40) edge.push([x, 690 + 6 * Math.sin(x * 0.012)]);
  const sh = edge.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  meadowGround(g, sh, seed, { ytop: 690 });
  // the grazed lawn on the left: lighter, short, where the hare hops over the logs
  const lawn = smooth([[-M - 40, 760], [200, 746], [520, 742], [820, 760], [900, 820], [760, 880], [400, 890], [-M - 40, 890]]);
  g.save(); g.filter = 'blur(26px)'; wash(g, lawn, { color: '#c4d488', opacity: 0.5, seed: seed + 3, layers: 8, edge: 0 }); g.restore();
  flowerDrifts(g, seed + 4, 700, 760, 30, offMPath, [0, 0, 1, 1, 5]);
  earthPath(g, MPATH, mpathW, seed + 5, { stones: 70, tufts: 70 });
  // tall grass at the hedge's foot and along the right, a few cow parsley and campion
  tallGrass(g, -M, W + M, (x) => 696 + r.range(0, 10), 44, 600, seed + 6, { sc: 0.6, cols: SP.grass.concat(SP.grass, C.hay.slice(0, 2)) });
  tallGrass(g, 1500, W + M, () => 740 + r.range(0, 60), 90, 220, seed + 7, { sc: 0.9, cols: SP.grass.concat(C.hay.slice(0, 1)) });
  for (let i = 0; i < 16; i++) flowerAt(g, r.range(1500, W + M), r.range(720, 800), r.range(1.2, 1.8), r() < 0.5 ? 3 : 2, seed + 40 + i);
  // the logs
  for (const [i, L] of MEADOW.logs.entries()) logSide(g, L.x0, L.x1, L.ground, L.r, seed + 60 + i * 10);
  // the clover patch by the path (right), clover sprinkled over the lawn
  for (let i = 0; i < 90; i++) { const x = r.range(980, 1240), y = r.range(824, 884); if (offMPath(x, y + 10)) continue; clover(g, x, y, r.range(0.9, 1.3), seed + 100 + i, r() < 0.3 ? r.range(0.6, 1) : 0, r.gauss(0, 4)); }
  for (let i = 0; i < 70; i++) { const x = r.range(-M, 900), y = r.range(760, 900); clover(g, x, y, r.range(0.6, 1), seed + 300 + i, r() < 0.15 ? 0.7 : 0); }
  // dandelions and buttercups dotted about
  for (let i = 0; i < 40; i++) { const x = r.range(-M, W + M), y = r.range(720, 900); if (offMPath(x, y) || (Math.abs(x - MEADOW.tortoise.x) < 120 && Math.abs(y - MEADOW.tortoise.y) < 40)) continue; if (r() < 0.5) dandelion(g, x, y, 0.4 + (y - 700) / 400, seed + 500 + i, r() < 0.2); else flowerAt(g, x, y, 0.6 + (y - 700) / 300, 0, seed + 600 + i); }
  for (let i = 0; i < 120; i++) { const y = r.range(740, 1100), x = r.range(-M, W + M); if (offMPath(x, y)) continue; grassFlicks(g, x, y, 8 + (y - 680) * 0.05, { seed: seed + 700 + i, n: 6, colors: SP.grass, inkA: 0.38 }); }
  flowerDrifts(g, seed + 8, 900, 1080, 22, offMPath, [0, 1, 1, 5]);
  for (let i = 0; i < 90; i++) { const y = r.range(900, 1120), x = r.range(-M, W + M); if (offMPath(x, y)) continue; grassFlicks(g, x, y, 18 + (y - 880) * 0.06, { seed: seed + 900 + i, n: 7, colors: SP.grass, inkA: 0.32 }); }
}
function meadowFront(g, seed = 1300) {
  const r = rng(seed);
  for (let k = 0; k < 4; k++) dock(g, r.range(-80, 120), r.range(1070, 1120), r.range(110, 160), -Math.PI / 2 + r.gauss(0.4, 0.5), seed + k * 3, SP.leaf);
  tallGrass(g, -M, 240, () => 1110, 230, 130, seed + 30, { sc: 1.7, lean: 0.14, inkK: 0.3, cols: SP.grass });
  tallGrass(g, 1700, W + M, () => 1110, 250, 140, seed + 31, { sc: 1.7, lean: -0.12, inkK: 0.3, cols: SP.grass });
  for (let k = 0; k < 6; k++) dandelion(g, r.range(1740, 2000), r.range(1080, 1110), 2.4, seed + 50 + k, k === 2);
  for (let k = 0; k < 8; k++) flowerAt(g, r.range(-60, 260), r.range(1050, 1110), 1.8, k % 3 ? 0 : 1, seed + 70 + k);
}
function meadowLight(g, m) {
  const r = rng(1390), [sx] = m.sun || [960, 0], dir = sx > 960 ? -1 : 1, long = m.name === 'late' ? 2.2 : m.name === 'noon' ? 0.4 : 1;
  if (isNight(m)) return;
  castShadow(g, MEADOW.logs.map((L) => ellipse((L.x0 + L.x1) / 2 + dir * L.r * long * 1.4, L.ground + 4, (L.x1 - L.x0) * 0.55 + L.r * long, L.r * 0.4, 18)), m, 0.6, 6);
  castShadow(g, [[120, 694, 0.5], [1820, 690, 0.56], [1180, 668, 0.3]].map(([tx, ty, s]) => ellipse(tx + dir * 200 * s * long, ty + 14, 240 * s * (0.7 + long * 0.5), 26 * s, 20)), m, 0.5, 10);
  g.save(); g.globalCompositeOperation = 'screen';
  if (isDay(m)) { pool(g, sx, 780, 1000, 200, m.light, m.name === 'late' ? 0.3 : 0.2); g.filter = `blur(${4 * RES}px)`; g.fillStyle = rgba(m.light, 0.2); g.beginPath();
    for (let k = 0; k < 24; k++) { const x = r.range(-M, W + M), y = r.range(740, 960), rx = r.range(40, 120); g.moveTo(x + rx, y); g.ellipse(x, y, rx, r.range(6, 14), 0, 0, TAU); } g.fill(); }
  else { pool(g, m.sun[0], 720, 900, 200, '#ffc888', 0.3); }
  g.restore();
}
const ML = {}; let MBASE = null;
export function meadowLayers(mood = 'morning') {
  const m = MD(mood);
  if (ML[m.name]) return ML[m.name];
  if (!MBASE) MBASE = { far: tm('meadow-far', () => hlayer((g) => meadowFar(g))), near: tm('meadow-near', () => hlayer((g) => meadowNear(g))), front: tm('meadow-front', () => hlayer((g) => meadowFront(g))) };
  const back = tm('meadow-sky', () => hlayer((g) => skyFor(g, m, { hz: 600, seed: 11, moon: [1440, 170], sunX: m.sun?.[0], sunY: m.sun?.[1] })));
  const far = cloneC(MBASE.far), near = cloneC(MBASE.near), front = cloneC(MBASE.front);
  tm('meadow-glaze', () => { glazeFor(far, m, 12); glazeFor(near, m, 13); glazeFor(front, m, 14); });
  hazeBand(far, m, 480, 720);
  tm('meadow-light', () => lightPass(near, (g) => meadowLight(g, m)));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  grain(back, 0.2, 15); grain(near, 0.2, 16); grain(front, 0.2, 17);
  return (ML[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
// live daisies on the lawn and by the path (they open their eyes), seeded once
const MDAISIES = (() => { const r = rng(1450), out = []; for (let i = 0; i < 60; i++) { const x = r.range(-60, 1500), y = r.range(760, 900); if (offMPath(x, y) || MEADOW.logs.some((L) => x > L.x0 - 20 && x < L.x1 + 20 && Math.abs(y - L.ground) < 20)) continue; out.push({ x, y, s: 5 + (y - 740) * 0.05, ph: r() * TAU, d: r.range(0, 0.35) }); } return out.sort((a, b) => a.y - b.y); })();
let MSPOTS = null;
function meadowSpots() {
  if (!MSPOTS) MSPOTS = {
    back: grassSpots({ x0: 1480, x1: W + M, y0: 720, y1: 820 }, 36, [70, 130], 41, { depth: true, s: 0.85 }).concat(grassSpots({ x0: -M, x1: 160, y0: 730, y1: 800 }, 14, [70, 120], 43, { depth: true, s: 0.8 })),
    front: grassSpots({ x0: -M, x1: 200, y0: 1090, y1: 1130 }, 14, [200, 300], 45, { s: 1.6, lean: 0.12 }).concat(grassSpots({ x0: 1740, x1: W + M, y0: 1090, y1: 1130 }, 14, [200, 300], 47, { s: 1.6, lean: -0.1 })),
  };
  return MSPOTS;
}
// The meadow for one frame (see the header for o).
export function drawMeadow(g, t, c, mood = 'morning', o = {}) {
  const m = MD(mood), L = meadowLayers(m), amb = o.ambient !== false, S = meadowSpots(), wind = o.breeze ?? null, gm = grassMood(m);
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb && isDay(m) && MREF.farm) chimneySmoke(g, t, MREF.farm.chimney[0], MREF.farm.chimney[1], 0.7, 0.5);
  g.drawImage(L.near, -M, -MY, LW, LH);
  const open = o.daisies ?? 1;
  for (const d of MDAISIES) daisy(g, d.x, d.y, d.s, clamp((open - d.d) / (1 - d.d * 0.9)), Math.sin(t * 0.8 + d.ph) * 0.06 * (wind ?? breeze(t)), d.s * 1.4);
  // the tall clover he greets and its ladybird
  clover(g, CLOVER_HEAD.x, CLOVER_HEAD.y, 1.9, 1460, 1, 2);
  if (o.ladybird !== false) { const lb = typeof o.ladybird === 'object' ? o.ladybird : MEADOW.ladybird; ladybird(g, lb.x, lb.y, lb.s ?? 1, lb.a ?? 0, t); }
  if (amb) swayGrass(g, S.back, t, gm, 1, wind);
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  if (o.fluff) dandelionSeeds(g, t * 3, 10, { x0: o.fluff.x - 80, x1: o.fluff.x + 160, y0: o.fluff.y - 200, y1: o.fluff.y }, 9, o.fluff.k ?? 1);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.front, t, gm, 1, wind);
  if (amb) {
    if ((o.dew ?? m.name === 'morning') && isDay(m)) dewGlints(g, t, { x0: -M, x1: W + M, y0: 720, y1: 900 }, 60, 5, 1);
    if (isDay(m)) { butterflies(g, t, 2, { x0: 1300, x1: 1900, y0: 560, y1: 800 }, 3); butterflies(g, t, 1, { x0: 0, x1: 700, y0: 600, y1: 780 }, 8);
      bees(g, t, m.name === 'noon' ? [[1500, 780], [400, 840], [1100, 760]] : [[1560, 790]], 44, 5); sunMotes(g, t, 20, { x0: 300, x1: 1800, y0: 300, y1: 860 }, 5, 0.7); dandelionSeeds(g, t, 4, { x0: 0, x1: 1920, y0: 300, y1: 800 }, 7, 0.7); }
    else sunMotes(g, t, 20, { x0: 0, x1: 1400, y0: 300, y1: 860 }, 5);
  }
  if (o.after) o.after(g);
}

// ================================================================ THE CROWD, THE ROBIN AND THE RIBBON (live props)
// Spectators are little painted storybook animals baked once per mood into sprites (two poses: paws down / paws up and
// cheering), then bobbed and hopped live. kinds: 'rabbit', 'squirrel', 'mouse', 'duck', 'duckling'. Feet at (0, 0).
function critter(g, kind, up, seed) {
  const W_ = (sh, col, k = 0) => wash(g, sh, { color: col, opacity: 0.98, seed: seed + k, layers: 6, edge: 0.18, bleed: 0.02 });
  const ol = (sh, w = 1.1, a = 0.75) => penLine(g, sh, { closed: true, w, alpha: a, seed: seed + 9 });
  const eyes = (y, dx, sz = 2.4) => { for (const sx of [-1, 1]) { g.fillStyle = '#2a2018'; g.beginPath(); g.arc(sx * dx, y, sz, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx * dx + 0.8, y - 0.9, sz * 0.32, 0, TAU); g.fill(); } };
  const cheeks = (y, dx, R = 4) => { for (const sx of [-1, 1]) pool(g, sx * dx, y, R, R * 0.7, '#f0a0a0', 0.4); };
  const mouth = (y, s = 1) => { if (up) { g.fillStyle = '#8a3a34'; g.beginPath(); g.ellipse(0, y + 1, 2.4 * s, 2.8 * s, 0, 0, TAU); g.fill(); }
    else { g.strokeStyle = rgba(INKC, 0.8); g.lineWidth = 0.9; g.beginPath(); g.moveTo(-2.4 * s, y); g.quadraticCurveTo(-1.2 * s, y + 1.6 * s, 0, y); g.quadraticCurveTo(1.2 * s, y + 1.6 * s, 2.4 * s, y); g.stroke(); } };
  const arm = (x, y, rx, ry, a, col) => { const sh = ellipse(x, y, rx, ry, 14, a); W_(sh, col, 7); ol(sh, 0.9, 0.6); };
  if (kind === 'rabbit') {
    const fur = seed % 2 ? '#b8a48c' : '#a8a098', cream = '#f4ead8';
    for (const sx of [-1, 1]) { const rot = sx * 0.18 + (up ? sx * 0.1 : 0), e = ellipse(sx * 7, -84, 5.5, 17, 16, rot); W_(e, fur, 1); g.fillStyle = 'rgba(240,184,184,0.8)'; g.beginPath(); g.ellipse(sx * 7, -82, 2.6, 12, rot, 0, TAU); g.fill(); ol(e, 1, 0.7); }
    const body = fluffy(0, -26, 20, 24, 10, 0.05, seed); W_(body, fur, 2); ol(body);
    for (const sx of [-1, 1]) { const f = ellipse(sx * 10, -3, 9, 4.2, 12); W_(f, tint(fur, 0.2), 3); ol(f, 0.9, 0.6); }
    W_(ellipse(0, -22, 12, 15, 16), cream, 4);
    if (!up) for (const sx of [-1, 1]) arm(sx * 9, -32, 4, 8, -sx * 0.3, fur);
    const head = fluffy(0, -56, 16, 14, 9, 0.05, seed + 1); W_(head, fur, 5); ol(head);
    W_(ellipse(0, -50, 8, 6, 12), cream, 6);
    if (up) for (const sx of [-1, 1]) arm(sx * 20, -56, 4.5, 10, sx * 0.5, fur);
    eyes(-58, 6); cheeks(-51, 9); g.fillStyle = '#e88a98'; g.beginPath(); g.ellipse(0, -52.5, 2.6, 1.8, 0, 0, TAU); g.fill(); mouth(-49, 0.9);
  } else if (kind === 'squirrel') {
    const fur = '#c87642', cream = '#f2dcb8';
    const tail = smooth([[10, -8], [30, -26], [36, -58], [26, -88], [10, -90], [4, -80], [16, -70], [18, -46], [8, -22]]); W_(tail, '#c06a36', 1);
    hatch(g, tail, { color: '#6a3a1c', count: 40, len: 8, width: 0.7, alpha: 0.4, seed, dir: () => -1.2, curve: 0.3 }); ol(tail, 1, 0.65);
    const body = fluffy(0, -22, 15, 20, 9, 0.05, seed); W_(body, fur, 2); ol(body);
    W_(ellipse(0, -19, 9, 13, 14), cream, 3);
    for (const sx of [-1, 1]) { const f = ellipse(sx * 8, -2.5, 7, 3.4, 12); W_(f, fur, 4); ol(f, 0.8, 0.55); }
    if (!up) for (const sx of [-1, 1]) arm(sx * 7, -28, 3.4, 7, -sx * 0.3, fur);
    for (const sx of [-1, 1]) { const e = [[sx * 4, -60], [sx * 11, -74], [sx * 13, -58]]; W_(dzP(e), fur, 5); ol(e, 0.9, 0.7); }
    const head = fluffy(0, -50, 13, 12, 8, 0.05, seed + 1); W_(head, fur, 6); ol(head);
    W_(ellipse(0, -45, 7, 5, 12), cream, 8);
    if (up) for (const sx of [-1, 1]) arm(sx * 16, -50, 3.6, 8.5, sx * 0.5, fur);
    eyes(-52, 5, 2.2); cheeks(-46, 8, 3.4); g.fillStyle = '#5a3a2c'; g.beginPath(); g.ellipse(0, -47, 2, 1.5, 0, 0, TAU); g.fill(); mouth(-44, 0.8);
  } else if (kind === 'mouse') {
    const fur = '#a8968a', cream = '#f0e6da';
    g.strokeStyle = 'rgba(200,150,150,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(8, -3); g.bezierCurveTo(22, 0, 30, -4, 28, -14); g.stroke();
    const body = fluffy(0, -13, 11, 13, 8, 0.05, seed); W_(body, fur, 2); ol(body, 0.9);
    W_(ellipse(0, -11, 7, 9, 12), cream, 3);
    if (!up) for (const sx of [-1, 1]) arm(sx * 5, -17, 2.4, 4.6, -sx * 0.3, fur);
    for (const sx of [-1, 1]) { const e = ellipse(sx * 9, -39, 6.5, 6.5, 14); W_(e, fur, 4); g.fillStyle = 'rgba(240,176,176,0.85)'; g.beginPath(); g.arc(sx * 9, -39, 4, 0, TAU); g.fill(); ol(e, 0.8, 0.6); }
    const head = fluffy(0, -30, 10, 9, 8, 0.04, seed + 1); W_(head, fur, 5); ol(head, 0.9);
    if (up) for (const sx of [-1, 1]) arm(sx * 11, -30, 2.6, 6, sx * 0.55, fur);
    eyes(-31, 4, 1.7); cheeks(-26, 6, 2.6); g.fillStyle = '#e88a98'; g.beginPath(); g.arc(0, -27, 1.6, 0, TAU); g.fill(); mouth(-24.5, 0.6);
  } else {
    const baby = kind === 'duckling', s = baby ? 0.55 : 1, col = baby ? '#f6d868' : '#f6f2e8', bill = '#f0a040';
    g.save(); g.scale(s, s);
    for (const fx of [-4, 8]) { g.fillStyle = bill; g.beginPath(); g.ellipse(fx, -1.5, 6, 2.2, 0, 0, TAU); g.fill(); }
    const body = smooth([[-18, -20], [-10, -30], [12, -30], [32, -30], [26, -20], [20, -8], [0, -5], [-16, -10]]); W_(body, col, 1);
    g.save(); path(g, body); g.clip(); pool(g, 6, -8, 30, 8, baby ? '#d8a840' : '#c8c4c0', 0.5); g.restore(); ol(body, 1, 0.7);
    const neck = smooth([[-17, -24], [-18, -38], [-8, -40], [-6, -26]]); W_(neck, col, 2);
    const head = ellipse(-13, -44, 11, 10, 16); W_(head, col, 3); ol(head, 1, 0.7);
    if (up) { const w = smooth([[2, -26], [10, -48], [22, -58], [26, -44], [18, -28]]); W_(w, shade(col, 0.06), 4); ol(w, 0.9, 0.65); }
    else { const w = ellipse(9, -20, 14, 7.5, 14, -0.15); W_(w, shade(col, 0.05), 4); ol(w, 0.9, 0.55); }
    const b = up ? smooth([[-22, -45], [-33, -44], [-34, -40], [-22, -40]]) : smooth([[-22, -44], [-34, -42], [-33, -38], [-22, -40]]);
    W_(b, bill, 5); ol(b, 0.8, 0.6); if (up) { g.fillStyle = '#c05a30'; g.beginPath(); g.ellipse(-28, -40, 4, 1.6, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#2a2018'; g.beginPath(); g.arc(-15, -47, 2, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-14.3, -47.7, 0.7, 0, TAU); g.fill();
    pool(g, -11, -40, 3.5, 2.4, '#f0a0a0', 0.4);
    g.restore();
  }
}
const CRES = 3, CS = 150;     // critter sprites: 150 page units square at 3x, feet at (CS/2, CS - 10)
const CSPR = {};
function critterSprite(kind, up, mood, seed) {
  const key = `${kind}|${up}|${mood}|${seed % 2}`; if (CSPR[key]) return CSPR[key];
  const c = canvas(CS * CRES, CS * CRES), g = c.getContext('2d'); g.scale(CRES, CRES); g.translate(CS / 2, CS - 10); critter(g, kind, up, 77 + (seed % 2));
  const tintC = { late: 'rgba(255,206,130,0.16)', sunset: 'rgba(255,170,130,0.2)', night: 'rgba(40,52,100,0.5)' }[mood];
  if (tintC) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tintC; g.fillRect(0, 0, c.width, c.height); }
  return (CSPR[key] = c);
}
// one spectator, live: bob and hop with cheer (0..1), paws up while in the air; face -1 mirrors
export function drawCritter(g, t, cr, cheer = 0, mood = 'morning') {
  const hopH = { rabbit: 16, squirrel: 12, mouse: 7, duck: 4, duckling: 5 }[cr.kind] || 8, rate = { duck: 7, duckling: 9 }[cr.kind] || 5.5;
  const ph = cr.ph ?? 0, w = Math.sin(t * rate + ph), hop = cheer * Math.max(0, w) * hopH, breath = 1 + 0.015 * Math.sin(t * 2 + ph);
  const up = cheer > 0.25 && (cr.kind.startsWith('duck') ? Math.sin(t * 14 + ph) > 0 : w > -0.2), img = critterSprite(cr.kind, up ? 1 : 0, mood, cr.seed ?? 0);
  g.save(); g.fillStyle = `rgba(40,50,30,${isNight(MD(mood)) ? 0.15 : 0.22})`; g.beginPath(); g.ellipse(cr.x, cr.y + 1, (cr.kind === 'mouse' ? 10 : cr.kind === 'duckling' ? 9 : 18) * cr.s * (1 - hop / 60), 3.6 * cr.s, 0, 0, TAU); g.fill();
  g.translate(cr.x, cr.y - hop * cr.s); g.scale((cr.face ?? 1) * cr.s, cr.s * breath); g.rotate(Math.sin(t * rate * 0.5 + ph) * 0.06 * cheer);
  g.drawImage(img, -CS / 2, -(CS - 10), CS, CS); g.restore();
}
// the robin on the start post: puffs up, tips his head back and sings; little notes rise (sing 0..1)
export function robin(g, t, x, y, s = 1, sing = 0, face = 1) {
  const pf = 1 + 0.1 * sing, tilt = -0.35 * sing + Math.sin(t * 0.9) * 0.04, beak = sing * (0.4 + 0.4 * Math.abs(Math.sin(t * 7)));
  g.save(); g.translate(x, y); g.scale(face * s, s);
  g.strokeStyle = '#6a4a34'; g.lineWidth = 1.4; for (const fx of [-3, 3]) { g.beginPath(); g.moveTo(fx, -9); g.lineTo(fx, 0); g.lineTo(fx - 3, 1); g.moveTo(fx, 0); g.lineTo(fx + 2, 1); g.stroke(); }
  g.fillStyle = '#7a5a3e'; g.beginPath(); g.moveTo(12, -16); g.lineTo(26, -26 + Math.sin(t * 3) * 2); g.lineTo(24, -20); g.lineTo(12, -11); g.fill();
  g.fillStyle = '#8a6a48'; g.beginPath(); g.ellipse(2, -18, 15 * pf, 12 * pf, -0.15, 0, TAU); g.fill();
  g.fillStyle = '#e8774a'; g.beginPath(); g.ellipse(-4, -17, 9.5 * pf, 9 * pf, 0, 0, TAU); g.fill();
  g.fillStyle = '#f4ece0'; g.beginPath(); g.ellipse(2, -9, 8, 4, 0, 0, TAU); g.fill();
  g.fillStyle = '#6e5038'; g.beginPath(); g.ellipse(8, -20, 9, 6, -0.4, 0, TAU); g.fill();
  g.save(); g.translate(-6, -28 * pf); g.rotate(tilt);
  g.fillStyle = '#8a6a48'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.fillStyle = '#e8774a'; g.beginPath(); g.ellipse(-4, 3, 6, 6, 0, 0, TAU); g.fill();
  g.fillStyle = '#3a2c24'; g.beginPath(); g.moveTo(-8, -1); g.lineTo(-15, -1 - beak * 3); g.lineTo(-8, 1); g.fill(); g.beginPath(); g.moveTo(-8, 2); g.lineTo(-14, 2 + beak * 4); g.lineTo(-8, 3.5); g.fill();
  g.fillStyle = '#1e1814'; g.beginPath(); g.arc(-3, -2, 1.8, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-2.4, -2.6, 0.6, 0, TAU); g.fill();
  g.restore();
  g.strokeStyle = rgba(INKC, 0.7); g.lineWidth = 1; g.beginPath(); g.ellipse(2, -18, 15 * pf, 12 * pf, -0.15, Math.PI * 1.1, Math.PI * 2.1); g.stroke();
  g.restore();
  if (sing > 0.05) { g.save(); g.strokeStyle = rgba(INKC, 0.8); g.fillStyle = rgba(INKC, 0.8); g.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) { const u = (t * 0.45 + i / 4) % 1, nx = x - face * (22 + u * 60) * s + Math.sin(u * 7 + i) * 8 * s, ny = y - (36 + u * 90) * s, a = Math.sin(u * Math.PI) * sing;
      if (a < 0.05) continue; g.globalAlpha = a; g.beginPath(); g.ellipse(nx, ny, 3.6 * s, 2.6 * s, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(nx + 3.2 * s, ny); g.lineTo(nx + 3.2 * s, ny - 13 * s); g.quadraticCurveTo(nx + 8 * s, ny - 10 * s, nx + 7 * s, ny - 6 * s); g.stroke(); }
    g.restore(); }
}
// a daisy chain along the points (a green stem threading little daisies)
function daisyChain(g, pts, s = 1, seed = 3) {
  const sp = smooth(pts, false, 8); g.strokeStyle = 'rgba(70,110,48,0.95)'; g.lineWidth = 3 * s; g.lineCap = 'round'; path(g, sp, false); g.stroke();
  g.strokeStyle = rgba(INKC, 0.45); g.lineWidth = 0.8; path(g, sp, false); g.stroke();
  let acc = 0, k = 0; for (let i = 1; i < sp.length; i++) { acc += Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]); if (acc >= 10 * s) { acc = 0; k++; const a = (k * 1.7 + seed) % 1;
    if (k % 3 === 0) { g.fillStyle = 'rgba(96,140,64,0.95)'; g.beginPath(); g.ellipse(sp[i][0], sp[i][1] + 4 * s, 4 * s, 1.6 * s, a * 3, 0, TAU); g.fill(); }
    daisy(g, sp[i][0], sp[i][1], 7.5 * s, 1, a); g.strokeStyle = rgba(INKC, 0.35); g.lineWidth = 0.6; g.beginPath(); g.arc(sp[i][0], sp[i][1], 2.6 * s, 0, TAU); g.stroke(); } }
}
// the ribbon of daisies between the far post (A, behind the lane) and the near post (B): {broken, push, at}; returns
// its two halves (far, near) as point lists in page coordinates
function ribbonHalves(t, A, B, rb) {
  const n = 12, sag = 14, push = (rb.push ?? 0) * 34, brk = clamp(rb.broken ?? 0), Mx = (A[0] + B[0]) / 2, My = (A[1] + B[1]) / 2 + sag;
  const whole = []; for (let i = 0; i <= n; i++) { const u = i / n, b = Math.sin(u * Math.PI); whole.push([lerp(A[0], B[0], u) - push * b, lerp(A[1], B[1], u) + sag * 4 * u * (1 - u) + push * 0.15 * b]); }
  const damp = Math.exp(-Math.max(0, t - (rb.at ?? t)) * 0.25);
  const half = (pts, anchor, dir) => pts.map(([x, y], i) => { const d = i / (pts.length - 1), L = d * Math.hypot(Mx - anchor[0], My - anchor[1]) * 1.05, sw = Math.sin(t * 2.6 + dir) * 0.14 * brk * damp;
    const hx = anchor[0] + Math.sin(sw + dir * 0.12) * L - push * 0.4 * d, hy = anchor[1] + Math.cos(sw) * L; return [lerp(x, hx, brk), lerp(y, hy, brk)]; });
  return { far: half(whole.slice(0, n / 2 + 1), A, -1), near: half(whole.slice(n / 2).reverse(), B, 1) };
}
function ribbonPost(g, x, gy, h, s = 1) {
  g.fillStyle = 'rgba(40,50,30,0.25)'; g.beginPath(); g.ellipse(x, gy + 2, 8 * s, 2.4 * s, 0, 0, TAU); g.fill();
  penLine(g, [[x, gy + 2], [x + 2, gy - h * 0.5], [x - 1, gy - h - 4]], { color: '#6a5038', w: 6 * s, alpha: 0.95, weight: (u) => 1 - u * 0.4 });
  for (let k = 0; k < 4; k++) daisy(g, x - 9 * s + k * 6 * s, gy - h - 6 * s + (k % 2) * 4 * s, 8 * s, 1, k * 0.7);
}

// ================================================================ THE RACE GREEN: the start and the finish (2x)
const rg = (x) => 806 + 5 * Math.sin(x * 0.004 + 1);
const RPATH = [[372, 698], [330, 706], [272, 724], [238, 752], [290, 786], [440, 806], [700, rg(700)], [1000, rg(1000)], [1300, rg(1300)], [1600, rg(1600)], [1900, rg(1900)], [2080, rg(2080)]];
const rpathW = (y) => 200 * clamp((y - 630) / (806 - 630), 0.1, 1.4);
const RFIN = 800, RSTART = 1420;
// the way away: along the path from the bend, through the hedge gap and up the far hill
const RACE_AWAY = [[440, 806], [290, 786], [238, 752], [272, 724], [372, 698], [430, 682], [500, 666], [580, 652], [660, 636]];
export const RACE = {
  s: 0.46,
  lane: (x, side = 0) => (x > 440 ? rg(x) : yOn(RPATH.slice(3, 7), x)) + side * 22,
  finishX: RFIN, startX: RSTART,
  posts: { far: [RFIN + 22, rg(RFIN + 22) - 40], near: [RFIN - 22, rg(RFIN - 22) + 44], h: [62, 78] },
  bird: { x: RSTART - 56, y: 0 },
  clover: { x: 420, y: 858 },
  awayAt: (u) => pathPoint(RACE_AWAY, u, (y) => rpathW(y) / rpathW(806)),
  sun: MOODS.morning.sun,
};
RACE.start = { hare: { x: RSTART + 160, y: RACE.lane(RSTART + 160, -1), s: RACE.s }, tortoise: { x: RSTART + 130, y: RACE.lane(RSTART + 130, 1), s: RACE.s } };
const RPOST = { x: RSTART - 56, gy: rg(RSTART + 46) - 40, h: 96 };
RACE.bird.y = RPOST.gy - RPOST.h - 3;
// the crowd: the far side of the path, then the near corners
RACE.crowd = (() => { const out = [], r = rng(2100), add = (kind, x, y, s = 1, face = 1) => out.push({ kind, x, y, s, face, ph: r() * TAU, seed: out.length });
  for (const [x, dy] of [[572, 0], [606, -2], [640, 0], [676, -1]]) add('mouse', x, 742 + dy, 1, r() < 0.5 ? 1 : -1);
  for (const [i, x] of [860, 920, 980, 1040, 1100].entries()) add('rabbit', x + r.gauss(0, 6), (i % 2 ? 754 : 768), i % 2 ? 0.86 : 0.94, i < 2 ? -1 : 1);
  add('squirrel', 1222, 718, 0.85); add('squirrel', 1172, 764, 0.9, -1); add('squirrel', 1278, 766, 0.9);
  add('duck', 1672, 764, 1, 1); for (const [x, y] of [[1716, 768], [1748, 762], [1780, 769]]) add('duckling', x, y, 1, 1);
  add('rabbit', 70, 922, 1.45, -1); add('rabbit', 170, 934, 1.35, -1); add('mouse', RFIN - 64, 866, 1.25, -1);
  add('squirrel', 1850, 930, 1.45, 1); add('duck', 1760, 940, 1.2, 1);
  return out.sort((a, b) => a.y - b.y); })();
const RREF = {};
function churchFar(g, x, y, s, seed, haze = 0.2) {
  const col = (c) => mix(c, '#e4e8dc', haze), nave = rect(x - 40 * s, y - 34 * s, x + 30 * s, y), tower = rect(x + 22 * s, y - 64 * s, x + 46 * s, y);
  wash(g, nave, { color: col('#d8d0bc'), opacity: 0.97, seed, layers: 6 }); wash(g, tower, { color: col('#ccc4b0'), opacity: 0.97, seed: seed + 1, layers: 6 });
  wash(g, dzP([[x - 44 * s, y - 32 * s], [x - 5 * s, y - 52 * s], [x + 26 * s, y - 32 * s]]), { color: col('#8a7a6e'), opacity: 0.95, seed: seed + 2, layers: 6 });
  wash(g, dzP([[x + 20 * s, y - 64 * s], [x + 34 * s, y - 112 * s], [x + 48 * s, y - 64 * s]]), { color: col('#7a7068'), opacity: 0.95, seed: seed + 3, layers: 6 });
  ink(g, [[x + 20 * s, y - 64 * s], [x + 34 * s, y - 112 * s], [x + 48 * s, y - 64 * s]], { width: 0.8, alpha: 0.5, seed });
  ink(g, nave, { closed: true, width: 0.7, alpha: 0.45, seed: seed + 4 }); ink(g, tower, { closed: true, width: 0.7, alpha: 0.45, seed: seed + 5 });
}
function raceFar(g, seed = 2200) {
  const fc = farCountry(g, -M, W + M, seed, { y1: 530, y2: 600, bottom: 760, farms: [[1660, 0.48]], hedgeRows: [38] });
  RREF.farm = fc.farms[0];
  churchFar(g, 1020, yOn(fc.h2, 1020) + 30, 0.6, seed + 9, 0.25);
  // the far part of the race path climbing the hill beyond the hedge gap
  const far = [[372, 700], [430, 682], [500, 666], [580, 652], [660, 636], [720, 626]];
  g.save(); g.strokeStyle = 'rgba(236,222,190,0.85)'; g.lineCap = 'round'; for (let i = 1; i < far.length; i++) { g.lineWidth = lerp(16, 4, i / far.length); g.beginPath(); g.moveTo(...far[i - 1]); g.lineTo(...far[i]); g.stroke(); } g.restore();
}
const offRPath = (x, y) => Math.abs(y - RACE.lane(x)) < (x > 440 ? 44 : 30);
function raceNear(g, seed = 2300) {
  const r = rng(seed);
  // the hedge with a gap for the path, trees along it
  hedge(g, -M - 40, 330, 708, 26, seed + 1, { cols: SP.hedge, inkA: 0.36 }); hedge(g, 470, W + M + 40, 702, 24, seed + 2, { cols: SP.hedge, inkA: 0.36 });
  paintTree(g, 150, 712, 0.5, seed + 3, { cols: SP.oak, lean: 0.03 });
  paintTree(g, 1180, 704, 0.34, seed + 4, { cols: SP.leaf });
  paintTree(g, 1540, 708, 0.48, seed + 5, { cols: SP.oak, lean: -0.04 });
  roundTree(g, 980, 708, 34, seed + 6, { cols: SP.leaf }); roundTree(g, 1440, 706, 26, seed + 7, { cols: SP.oak });
  const edge = []; for (let x = -M - 40; x <= W + M + 40; x += 40) edge.push([x, 708 + 5 * Math.sin(x * 0.013)]);
  meadowGround(g, edge.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]), seed + 8, { ytop: 708 });
  tallGrass(g, -M, W + M, (x) => 712 + r.range(0, 8), 40, 560, seed + 9, { sc: 0.6, cols: SP.grass.concat(SP.grass, C.hay.slice(0, 2)) });
  flowerDrifts(g, seed + 10, 712, 760, 34, offRPath, [0, 0, 1, 1, 5]);
  // the duck pond, the mice's log, the squirrels' stump
  const pond = smooth([[1600, 750], [1660, 734], [1800, 730], [1880, 742], [1820, 758], [1660, 760]]);
  wash(g, pond, { color: '#9cc0c8', opacity: 0.95, seed: seed + 11, layers: 8, under: '#c8dcd8' });
  g.save(); path(g, pond); g.clip(); pool(g, 1740, 738, 120, 8, '#eef6f2', 0.6); for (let k = 0; k < 8; k++) { const x = r.range(1620, 1800), y = r.range(738, 756); ink(g, [[x, y], [x + r.range(20, 50), y]], { width: 0.7, alpha: 0.35, seed: seed + 12 + k, color: '#5a8090' }); } g.restore();
  penLine(g, pond, { closed: true, w: 1.2, alpha: 0.6 });
  for (let k = 0; k < 24; k++) { const x = r() < 0.5 ? r.range(1590, 1640) : r.range(1830, 1890); penLine(g, [[x, 752], [x + r.gauss(0, 3), 752 - r.range(20, 46)]], { color: '#5e7a44', w: 2, alpha: 0.85 }); if (k % 4 === 0) { g.fillStyle = '#7a5a3a'; g.beginPath(); g.ellipse(x, 752 - r.range(30, 44), 2.4, 7, 0, 0, TAU); g.fill(); } }
  logSide(g, 548, 700, 762, 12, seed + 13);
  stump(g, 1222, 764, 64, 46, seed + 14);
  // the path: straight across, then turning away up the hill through the hedge gap
  earthPath(g, RPATH, rpathW, seed + 15, { stones: 90, tufts: 80, count: 220 });
  // the start post (the robin's), the clover where the hare lands, wildflowers, grass
  bough(g, [[RPOST.x, RPOST.gy + 6], [RPOST.x + 2, RPOST.gy - RPOST.h * 0.5], [RPOST.x - 1, RPOST.gy - RPOST.h]], 15, 12, seed + 16, { bark: '#8a7458', knots: 0, lichen: 2, lw: 1.4 });
  for (let i = 0; i < 70; i++) { const x = RACE.clover.x + r.gauss(0, 70), y = RACE.clover.y + r.gauss(10, 14); if (offRPath(x, y)) continue; clover(g, x, y, r.range(1, 1.4), seed + 200 + i, r() < 0.35 ? r.range(0.5, 1) : 0, r.gauss(0, 4)); }
  for (let i = 0; i < 80; i++) { const x = r.range(-M, W + M), y = r.range(760, 900); if (offRPath(x, y)) continue; clover(g, x, y, r.range(0.7, 1.1), seed + 400 + i, r() < 0.2 ? 0.7 : 0); }
  for (let i = 0; i < 60; i++) { const x = r.range(-M, W + M), y = r.range(740, 1000); if (offRPath(x, y)) continue; if (r() < 0.5) dandelion(g, x, y, 0.4 + (y - 700) / 380, seed + 500 + i, r() < 0.2); else flowerAt(g, x, y, 0.6 + (y - 700) / 300, r() < 0.7 ? 0 : 1, seed + 600 + i); }
  flowerDrifts(g, seed + 17, 860, 1080, 26, offRPath, [0, 1, 1, 5]);
  for (let i = 0; i < 170; i++) { const y = r.range(760, 1120), x = r.range(-M, W + M); if (offRPath(x, y)) continue; grassFlicks(g, x, y, 8 + (y - 700) * 0.06, { seed: seed + 700 + i, n: 6, colors: SP.grass, inkA: 0.36 }); }
  // the big tree framing the right edge
  RREF.tree = paintTree(g, 2010, 800, 1.05, seed + 18, { cols: SP.oak, lean: -0.06, limbs: [[-2.7, 300, 0.7], [-2.2, 280, 0.9], [-1.7, 250, 1], [-1.2, 200, 0.95]] });
}
function raceFront(g, seed = 2400) {
  const r = rng(seed);
  tallGrass(g, -M, 260, () => 1110, 220, 120, seed + 1, { sc: 1.7, lean: 0.14, inkK: 0.3, cols: SP.grass });
  tallGrass(g, 1680, W + M, () => 1110, 240, 130, seed + 2, { sc: 1.7, lean: -0.12, inkK: 0.3, cols: SP.grass });
  for (let k = 0; k < 4; k++) dock(g, r.range(1780, 2000), r.range(1070, 1110), r.range(110, 150), -Math.PI / 2 - r.gauss(0.4, 0.4), seed + k * 3, SP.leaf);
  for (let k = 0; k < 8; k++) flowerAt(g, r.range(-60, 260), r.range(1050, 1110), 1.8, k % 3 ? 0 : 1, seed + 70 + k);
}
function raceLight(g, m) {
  if (isNight(m)) return;
  const [sx] = m.sun, dir = sx > 960 ? -1 : 1, long = m.name === 'late' ? 2.4 : m.name === 'noon' ? 0.4 : 1;
  castShadow(g, [[150, 712, 0.5], [1540, 708, 0.48], [1180, 704, 0.34], [2010, 800, 1.05]].map(([tx, ty, s]) => ellipse(tx + dir * 220 * s * long, ty + 16 * s, 260 * s * (0.6 + long * 0.5), 30 * s, 20)), m, 0.5, 10);
  castShadow(g, [ellipse(624 + dir * 30 * long, 764, 110 + 20 * long, 8, 16), ellipse(1222 + dir * 50 * long, 766, 50 + 30 * long, 8, 16)], m, 0.5, 5);
  g.save(); g.globalCompositeOperation = 'screen';
  pool(g, sx, 800, 1100, 220, isDay(m) ? m.light : '#ffc888', m.name === 'late' || !isDay(m) ? 0.3 : 0.18);
  if (RREF.tree) for (const [cx, cy, rr] of RREF.tree.clumps) pool(g, cx - dir * rr * 0.4, cy - rr * 0.3, rr * 0.55, rr * 0.45, isDay(m) ? m.light : '#ffc888', 0.25);
  g.restore();
}
const RL = {}; let RBASE = null;
export function raceLayers(mood = 'morning') {
  const m = MD(mood);
  if (RL[m.name]) return RL[m.name];
  if (!RBASE) RBASE = { far: tm('race-far', () => hlayer((g) => raceFar(g))), near: tm('race-near', () => hlayer((g) => raceNear(g))), front: tm('race-front', () => hlayer((g) => raceFront(g))) };
  const back = tm('race-sky', () => hlayer((g) => skyFor(g, m, { hz: 600, seed: 21, moon: [1440, 170], sunX: m.sun?.[0], sunY: m.sun?.[1] })));
  const far = cloneC(RBASE.far), near = cloneC(RBASE.near), front = cloneC(RBASE.front);
  tm('race-glaze', () => { glazeFor(far, m, 22); glazeFor(near, m, 23); glazeFor(front, m, 24); });
  hazeBand(far, m, 470, 720);
  tm('race-light', () => lightPass(near, (g) => raceLight(g, m)));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  grain(back, 0.2, 25); grain(near, 0.2, 26); grain(front, 0.2, 27);
  return (RL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
let RSPOTS = null;
function raceSpots() {
  if (!RSPOTS) RSPOTS = {
    back: grassSpots({ x0: 1340, x1: 1600, y0: 740, y1: 770 }, 14, [60, 110], 51, { depth: true, s: 0.8 }).concat(grassSpots({ x0: -M, x1: 200, y0: 740, y1: 770 }, 10, [60, 110], 53, { depth: true, s: 0.8 })),
    front: grassSpots({ x0: -M, x1: 220, y0: 1090, y1: 1130 }, 12, [200, 300], 55, { s: 1.6, lean: 0.12 }).concat(grassSpots({ x0: 1720, x1: W + M, y0: 1090, y1: 1130 }, 12, [200, 300], 57, { s: 1.6, lean: -0.1 })),
  };
  return RSPOTS;
}
// The race green for one frame (see the header for o).
export function drawRace(g, t, c, mood = 'morning', o = {}) {
  const m = MD(mood), L = raceLayers(m), amb = o.ambient !== false, S = raceSpots(), wind = o.breeze ?? null, gm = grassMood(m), cheer = o.cheer ?? 0;
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb && isDay(m) && RREF.farm) chimneySmoke(g, t, RREF.farm.chimney[0], RREF.farm.chimney[1], 0.7, 0.5);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.back, t, gm, 1, wind);
  const crowd = o.crowd === false ? [] : RACE.crowd, P = RACE.posts;
  for (const cr of crowd) if (cr.y < 800) drawCritter(g, t, cr, cheer, m.name);
  robin(g, t, RACE.bird.x, RACE.bird.y, 0.95, o.sing ?? 0, 1);
  if (o.startLine ?? true) { const r = rng(2500), a = [RSTART + 12, rg(RSTART) - 34], b = [RSTART - 16, rg(RSTART) + 40];
    ink(g, [a, [lerp(a[0], b[0], 0.5) + 2, lerp(a[1], b[1], 0.5)], b], { width: 1.6, alpha: 0.55, gaps: 0.4, seed: 2501, color: '#7a5a3a' });
    for (let i = 0; i <= 8; i++) { const u = i / 8, x = lerp(a[0], b[0], u) + r.gauss(0, 2) + 6, y = lerp(a[1], b[1], u), s = 0.6 + u * 0.6;
      g.fillStyle = 'rgba(60,60,40,0.25)'; g.beginPath(); g.ellipse(x + 1, y + 1.5, 6 * s, 2.2 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#f6f2e8'; g.beginPath(); g.ellipse(x, y, 5.4 * s, 2.8 * s, r.gauss(0, 0.2), 0, TAU); g.fill(); g.strokeStyle = rgba(INKC, 0.45); g.lineWidth = 0.7; g.stroke(); } }
  const rb = o.ribbon ? (o.ribbon === true ? {} : o.ribbon) : null, hv = rb ? ribbonHalves(t, [P.far[0], P.far[1] - P.h[0]], [P.near[0], P.near[1] - P.h[1]], rb) : null;
  if (rb) { ribbonPost(g, P.far[0], P.far[1], P.h[0], 0.85); daisyChain(g, hv.far, 0.85, 1); }
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  if (rb) { daisyChain(g, hv.near, 1, 2); ribbonPost(g, P.near[0], P.near[1], P.h[1], 1); }
  for (const cr of crowd) if (cr.y >= 800) drawCritter(g, t, cr, cheer, m.name);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.front, t, gm, 1, wind);
  if (amb) {
    if (m.name === 'morning') dewGlints(g, t, { x0: -M, x1: W + M, y0: 760, y1: 900 }, 40, 6, 0.8);
    if (isDay(m)) { butterflies(g, t, 2, { x0: 200, x1: 1800, y0: 560, y1: 760 }, 13); bees(g, t, m.name === 'noon' ? [[400, 860], [1500, 880]] : [[1560, 870]], 40, 7); sunMotes(g, t, 20, { x0: 200, x1: 1800, y0: 300, y1: 860 }, 5, 0.7); dandelionSeeds(g, t, 4, { x0: 0, x1: 1920, y0: 300, y1: 800 }, 8, 0.7); }
    else sunMotes(g, t, 22, { x0: 0, x1: 1400, y0: 300, y1: 860 }, 5);
  }
  if (o.after) o.after(g);
}

// ================================================================ THE PATH: the race on the move (multiplane)
// Side-on, the camera keeping pace with the runner: the path plane moves at k 1 under his feet. The actors go LEFT, so
// the world slides RIGHT as scroll grows. World x on plane k of a feature that reaches page x 960 at scroll F: 960 - F k.
const PPAN = 4800, P_BUTTER = 700, P_BRIDGE = 2100, P_TREE = 3800;
const ptw = (F, k) => 960 - F * k;
const pg = (X) => 852 + 5 * Math.sin(X * 0.004) + 3 * Math.sin(X * 0.013 + 1);
const BX = ptw(P_BRIDGE, 1), BW = 190;                          // the footbridge's middle (path-plane world x), half length
const deckY = (X) => pg(BX) - 14 - 22 * (1 - Math.pow((X - BX) / BW, 2));
// the brook's course in the path plane: v 0 (where it slips under the bridge) .. 1 (the frame bottom): centre x, half width, y
const brookAt = (v) => ({ y: lerp(pg(BX) - 26, H + MY + 10, v), cx: BX + 170 * v * Math.sin(v * 5.2 + 0.2) + 20 * v, hw: 78 + v * v * 170 + v * 40 + 26 * Math.sin(v * 9 + 1) * v });
const groundW = (X) => (Math.abs(X - BX) < BW ? deckY(X) : Math.abs(X - BX) < BW + 40 ? lerp(deckY(BX + Math.sign(X - BX) * BW), pg(X), (Math.abs(X - BX) - BW) / 40) : pg(X));
const PPL = [
  { name: 'sky', k: 0.03, y0: -MY, y1: 720, res: 1 },
  { name: 'far', k: 0.12, y0: 380, y1: 800, res: 2 },
  { name: 'mid', k: 0.35, y0: 240, y1: 880, res: 2 },
  { name: 'back', k: 0.7, y0: 300, y1: 900, res: 2 },
  { name: 'path', k: 1, y0: 640, y1: H + MY, res: 2 },
  { name: 'front', k: 1, y0: 760, y1: H + MY, res: 2 },
  { name: 'near', k: 1.6, y0: 600, y1: H + MY, res: 1 },
];
export const PATH_PAN = {
  max: PPAN, planes: PPL.map((p) => ({ name: p.name, k: p.k })),
  buttercupsAt: P_BUTTER, bridgeAt: P_BRIDGE, treeAt: P_TREE,
  bridge: { x0: BX - BW, x1: BX + BW, mid: BX },
  groundAt: (x, scroll) => groundW(x - scroll) + 6,
  worldX: (x, scroll) => x - scroll,
  s: 0.5,                                                 // the hare's and the tortoise's scale here
};
function pathFar(g, x0, x1, seed = 3100) {
  farCountry(g, x0, x1, seed, { y1: 560, y2: 640, bottom: 800, farms: [[ptw(600, 0.12) + 300, 0.42], [ptw(3200, 0.12) + 200, 0.38]], hedgeRows: [36] });
}
function pathMid(g, x0, x1, seed = 3200) {
  const r = rng(seed), top = []; for (let x = x0; x <= x1; x += 40) top.push([x, 712 + 8 * Math.sin(x * 0.006)]);
  hedge(g, x0, x1, 714, 20, seed + 1, { cols: SP.hedge, inkA: 0.34 });
  const treeX = ptw(P_TREE, 0.35);
  for (let x = x0 + 200; x < x1; x += r.range(380, 700)) { if (Math.abs(x - treeX) < 320) continue; if (r() < 0.6) paintTree(g, x, 722, r.range(0.26, 0.36), seed + Math.round(x), { cols: r() < 0.5 ? SP.oak : SP.leaf }); else roundTree(g, x, 722, r.range(30, 48), seed + Math.round(x), { cols: SP.leaf }); }
  const sh = top.concat([[x1, 880], [x0, 880]]);
  brushW(g, sh, SP.grass.concat(['#c4cc84']), { seed, count: Math.round((x1 - x0) / 8), width: [10, 30], len: [40, 160], alpha: [0.12, 0.28], base: 0.55, under: true, lifts: 0.14 });
  hatch(g, sh, { color: shade(SP.grass[1], 0.3), count: Math.round((x1 - x0) * 1.2), len: 7, width: 0.9, alpha: 0.3, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.4 });
  for (let k = 0; k < (x1 - x0) / 5; k++) { g.fillStyle = rgba(r.pick(['#f2c840', '#fbf6ea', '#f2c840', '#f6d050']), 0.85); g.beginPath(); g.arc(r.range(x0, x1), r.range(722, 870), r.range(1, 2.2), 0, TAU); g.fill(); }
  // the big shady tree ahead on the path (seen from afar)
  paintTree(g, treeX, 736, 0.62, seed + 9, { cols: SP.oak, lean: 0.02, tw: 120, limbs: [[-2.9, 320, 0.7], [-2.3, 280, 0.95], [-1.6, 240, 1], [-0.9, 280, 0.95], [-0.3, 260, 0.72]] });
  tallGrass(g, x0, x1, 722, 34, Math.round((x1 - x0) / 7), seed + 5, { sc: 0.6, cols: SP.grass.concat(SP.grass, C.hay.slice(0, 2)) });
}
function pathBack(g, x0, x1, seed = 3300) {
  const r = rng(seed), gy = (x) => 838 + r.range(-6, 6);
  tallGrass(g, x0, x1, gy, 170, Math.round((x1 - x0) / 6), seed, { sc: 1.25, inkK: 0.2, cols: SP.grass.concat(SP.grass, C.hay.slice(0, 2)) });
  // buttercups everywhere, thick where the meadow is golden; cow parsley, campion, ox-eye daisies
  const bx = ptw(P_BUTTER, 0.7);
  for (let i = 0; i < (x1 - x0) / 9; i++) { const x = r.range(x0, x1), dense = Math.exp(-Math.pow((x - bx) / 500, 2)), y = 836 - r.range(0, 120) * (0.5 + 0.5 * r());
    if (r() < 0.35 + dense * 0.6) flowerAt(g, x, y, r.range(1.4, 2.2), 0, seed + i); }
  for (let x = x0; x < x1; x += r.range(120, 260)) { const k = r(); flowerAt(g, x, 840, r.range(2.2, 3), k < 0.45 ? 3 : k < 0.75 ? 1 : 2, seed + 900 + Math.round(x)); }
  // upstream of the footbridge: a willow, reeds and yellow flag irises where the stream comes from
  const sx = ptw(P_BRIDGE, 0.7);
  const willow = paintTree(g, sx - 60, 828, 0.55, seed + 40, { cols: ['#8aa860', '#9cb86c', '#7a9a54', '#b0c47a'], lean: 0.05 });
  for (let k = 0; k < 70; k++) { const [cx, cy, rr] = r.pick(willow.clumps), x = cx + r.gauss(0, rr * 0.7), y = cy + r.range(0, rr * 0.5), L = r.range(60, 150);
    penLine(g, [[x, y], [x + r.gauss(0, 4), y + L * 0.5], [x + r.gauss(0, 8), y + L]], { color: r.pick(['#8aa860', '#9cb86c', '#7a9a54']), w: 2.2, alpha: 0.8 }); }
  wash(g, smooth([[sx - 110, 842], [sx - 40, 830], [sx + 60, 830], [sx + 120, 842]]), { color: '#9cc4cc', opacity: 0.9, seed: seed + 41, layers: 6 });
  for (let k = 0; k < 40; k++) { const x = sx + r.range(-200, 200), h = r.range(60, 130); penLine(g, [[x, 842], [x + r.gauss(0, 4), 842 - h * 0.6], [x + r.gauss(0, 8), 842 - h]], { color: r.pick(['#5e7a44', '#6a8a48', '#4e6a38']), w: r.range(1.6, 3), alpha: 0.9, weight: (u) => 1 - u * 0.6 });
    if (k % 5 === 0) { g.fillStyle = '#f2c83a'; g.beginPath(); g.ellipse(x + 4, 842 - h * 0.7, 6, 4, 0.4, 0, TAU); g.ellipse(x - 3, 842 - h * 0.7 + 3, 5, 3, -0.6, 0, TAU); g.fill(); } }
  g.save(); g.filter = 'blur(12px)'; g.fillStyle = 'rgba(70,96,50,0.26)'; g.fillRect(x0, 824, x1 - x0, 30); g.restore();
}
const PREF = {};
function pathPath(g, x0, x1, seed = 3400) {
  const r = rng(seed), line = []; for (let x = x0; x <= x1; x += 12) line.push([x, pg(x) - 26]);
  const sh = line.concat([[x1, H + MY + 10], [x0, H + MY + 10]]);
  // a grass verge on the far side, the earth path, the grass bank in front
  brushW(g, line.map(([x, y]) => [x, y - 14]).concat(line.slice().reverse().map(([x, y]) => [x, y + 6])), SP.grass, { seed: seed + 9, count: Math.round((x1 - x0) / 10), width: [6, 14], len: [30, 90], alpha: [0.2, 0.4], base: 0.7 });
  brushW(g, sh, ['#e0cca4', '#d6c09a', '#e6d6b4', '#ccb48c'], { seed, count: Math.round((x1 - x0) / 6), width: [10, 34], len: [40, 180], alpha: [0.14, 0.3], base: 0.75, under: '#ece2c8', lifts: 0.2 });
  g.save(); g.filter = 'blur(6px)'; g.strokeStyle = 'rgba(252,244,222,0.55)'; g.lineWidth = 18; path(g, line.map(([x, y]) => [x, y + 30]), false); g.stroke(); g.restore();
  const bank = line.map(([x, y]) => [x, y + 74 + 8 * Math.sin(x * 0.02)]).concat([[x1, H + MY + 10], [x0, H + MY + 10]]);
  brushW(g, bank, SP.grass, { seed: seed + 1, count: Math.round((x1 - x0) / 7), width: [10, 30], len: [30, 120], alpha: [0.14, 0.3], base: 0.6, lifts: 0.12 });
  hatch(g, bank, { color: shade(SP.grass[1], 0.35), count: Math.round((x1 - x0) * 1.6), len: 12, width: 1, alpha: 0.34, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5 });
  sketch(g, line, { alpha: 0.4, width: 1.1, seed: seed + 3 });
  ink(g, bank.slice(0, -2).filter((_, i) => i % 1 === 0).slice(0, Math.floor((x1 - x0) / 12)), { width: 1, alpha: 0.35, gaps: 2, seed: seed + 4 });
  for (let x = x0; x < x1; x += r.range(18, 46)) { if (Math.abs(x - BX) < BW + 60) continue; stone(g, x, pg(x) + r.range(-14, 40), r.range(4, 9), r.range(3, 5), r.pick(C.stone), seed + Math.round(x), { lw: 0.7, inkA: 0.45 }); }
  for (let i = 0; i < (x1 - x0) / 22; i++) { const x = r.range(x0, x1), y = pg(x) + 80 + r.range(0, 120); if (Math.abs(x - BX) < 300 && y < 1000) continue; if (r() < 0.55) grassFlicks(g, x, y, r.range(16, 30), { seed: seed + 100 + i, n: 6, colors: SP.grass, inkA: 0.4 }); else flowerAt(g, x, y, r.range(1.6, 2.4), r() < 0.7 ? 0 : 1, seed + 300 + i); }
  // the brook crossing under the path: it meanders toward us, soft grassy banks lean over it, the water takes the sky and the banks
  const sy = pg(BX) - 26, N = 28;
  const edge = (v, sd, k = 0) => { const b = brookAt(v); return [b.cx + sd * (b.hw + k + 28 * (noise1(v * 7 + sd * 3, seed) - 0.5) + 12 * (noise1(v * 23 + sd, seed + 1) - 0.5)), b.y]; };
  const side = (sd, k) => { const o = []; for (let i = 0; i <= N; i++) o.push(edge(i / N, sd, k)); return o; };
  const shape = (k) => smooth(side(1, k).concat(side(-1, k).reverse()));
  wash(g, shape(16), { color: '#8a8460', opacity: 0.38, seed: seed + 20, layers: 8 });
  const water = shape(0);
  wash(g, water, { color: '#94b0a4', opacity: 0.97, seed: seed + 21, layers: 10, under: '#c0d0c6' });
  g.save(); path(g, water); g.clip();
  const wg = g.createLinearGradient(0, sy, 0, H + MY); wg.addColorStop(0, 'rgba(236,240,230,0.55)'); wg.addColorStop(0.35, 'rgba(176,200,206,0.22)'); wg.addColorStop(1, 'rgba(58,86,72,0.34)'); g.fillStyle = wg; g.fillRect(BX - 700, sy - 10, 1400, 420);
  g.filter = 'blur(12px)'; for (const sd of [-1, 1]) { g.beginPath(); side(sd, 6).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = 48; g.strokeStyle = 'rgba(72,96,56,0.42)'; g.stroke(); }
  g.filter = 'blur(5px)'; for (let k = 0; k < 10; k++) { const v = r.range(0.08, 0.95), b = brookAt(v), w = b.hw * r.range(0.3, 0.8), x = b.cx + r.gauss(0, b.hw * 0.2); g.strokeStyle = 'rgba(246,248,240,0.42)'; g.lineWidth = 3 + v * 6; g.beginPath(); g.moveTo(x - w / 2, b.y); g.lineTo(x + w / 2, b.y + r.gauss(0, 2)); g.stroke(); } g.filter = 'none';
  for (let k = 0; k < 28; k++) { const v = r.range(0.05, 1), b = brookAt(v), w = 16 + b.hw * 0.25, x = b.cx + r.gauss(0, b.hw * 0.4); ink(g, [[x - w / 2, b.y], [x, b.y - 2], [x + w / 2, b.y]], { width: 0.8, alpha: 0.32, gaps: 0.6, seed: seed + 30 + k, color: '#4e6e60' }); }
  g.restore();
  ink(g, side(-1, 0), { width: 0.9, alpha: 0.2, gaps: 3, seed: seed + 23 }); ink(g, side(1, 0), { width: 0.9, alpha: 0.2, gaps: 3, seed: seed + 24 });
  // a few stones in the stream with a little foam, pebbles along both edges
  for (const [v, dx, s] of [[0.42, -0.3, 1], [0.6, 0.38, 0.8], [0.84, -0.12, 1.3], [0.3, 0.45, 0.6]]) { const b = brookAt(v), x = b.cx + dx * b.hw, sz = s * (11 + v * 14); stone(g, x, b.y, sz * 1.5, sz, r.pick(C.stone), seed + 50 + Math.round(v * 100), { lw: 1, inkA: 0.55 }); g.save(); g.globalCompositeOperation = 'screen'; pool(g, x - sz, b.y + sz * 0.6, sz * 1.3, sz * 0.3, '#f4faf6', 0.55); g.restore(); }
  for (let k = 0; k < 28; k++) { const sd = k % 2 ? 1 : -1, v = r.range(0.08, 1), [x, y] = edge(v, sd, r.range(-6, 8)); stone(g, x, y + 4, r.range(5, 10) * (0.6 + v), r.range(3, 6) * (0.6 + v), r.pick(C.stone), seed + 60 + k, { lw: 0.8, inkA: 0.45 }); }
  // soft grassy banks: grass and reeds leaning out over the water
  for (let k = 0; k < 130; k++) { const sd = k % 2 ? 1 : -1, v = r.range(0, 1), [x, y] = edge(v, sd, r.range(-4, 26)); grassFlicks(g, x, y + 6, 14 + v * 30, { seed: seed + 160 + k, n: 7, colors: SP.grass, inkA: 0.4 }); }
  for (let k = 0; k < 20; k++) { const sd = k % 2 ? 1 : -1, v = r.range(0.2, 1), [x, y] = edge(v, sd, r.range(4, 20)), h = 60 + v * 90;
    penLine(g, [[x, y + 6], [x - sd * h * 0.12, y - h * 0.6], [x - sd * h * 0.5, y - h * 0.85]], { color: r.pick(['#5e7a44', '#6a8a48', '#7a9650']), w: 2 + v * 1.5, alpha: 0.9, weight: (u) => 1 - u * 0.8 }); }
  // the footbridge: a gently arched plank deck resting on stone-and-log footings on each bank (no posts in the water)
  const L = BX - BW, R = BX + BW, dpts = []; for (let x = L; x <= R; x += 10) dpts.push([x, deckY(x)]);
  for (const sd of [-1, 1]) { const ex = BX + sd * (brookAt(0.04).hw + 46); bough(g, [[ex - 30, deckY(ex) + 22], [ex + 30, deckY(ex) + 22]], 12, 12, seed + 70 + sd, { bark: '#7a6650', knots: 0, lichen: 1, lw: 1.2 });
    for (const [dx, dy, s] of [[0, 30, 1], [sd * 40, 30, 0.75], [-sd * 30, 34, 0.6]]) stone(g, ex + dx, deckY(ex) + dy, 24 * s, 12 * s, r.pick(C.stone), seed + 74 + dx, { lw: 1, inkA: 0.55 }); }
  const deck = dpts.concat(dpts.slice().reverse().map(([x, y]) => [x, y + 18]));
  wash(g, deck, { color: '#a08462', opacity: 0.98, seed: seed + 80, layers: 10, under: '#d8c4a4' });
  g.save(); path(g, deck); g.clip(); g.fillStyle = 'rgba(60,40,24,0.35)'; g.fillRect(L, deckY(BX), R - L, 30);
  for (let x = L + 12; x < R; x += 16) { penLine(g, [[x, deckY(x) - 2], [x + 1, deckY(x) + 20]], { w: 1, alpha: 0.6 }); } g.restore();
  g.save(); g.strokeStyle = 'rgba(250,236,210,0.55)'; g.lineWidth = 3; path(g, dpts, false); g.stroke(); g.restore();
  penLine(g, deck, { closed: true, w: 1.6, alpha: 0.85, seed: seed + 81 });
  const rail = (y0) => { for (const px of [L + 14, BX, R - 14]) bough(g, [[px, deckY(px) + 2], [px, deckY(px) - 66]], 9, 8, seed + 90 + px + y0, { bark: '#8a7458', knots: 0, lichen: 1.5, lw: 1.2 });
    bough(g, [[L + 4, deckY(L + 14) - 58], [BX, deckY(BX) - 62], [R - 4, deckY(R - 14) - 58]], 8, 7, seed + 99, { bark: '#8a7458', knots: 0, lichen: 1, lw: 1.2 }); };
  rail(0);
  PREF.bridge = { L, R };
}
function pathFront(g, x0, x1, seed = 3500) {
  const r = rng(seed), L = BX - BW, R = BX + BW;
  // the bridge's near end posts (short, out of the way), reeds and flags on the near banks of the stream
  for (const px of [L - 4, R + 4]) bough(g, [[px, deckY(px) + 28], [px, deckY(px) - 30]], 11, 10, seed + px, { bark: '#8a7458', knots: 0, lichen: 1.5, lw: 1.3 });
  for (let k = 0; k < 60; k++) { const sd = k % 2 ? 1 : -1, y = r.range(1010, 1110), bb = brookAt((y - pg(BX) + 26) / (H + MY + 36 - pg(BX))), x = bb.cx + sd * (bb.hw + r.range(-10, 90)), h = r.range(80, 170);
    penLine(g, [[x, y], [x + r.gauss(0, 5), y - h * 0.6], [x + r.gauss(0, 12), y - h]], { color: r.pick(['#5e7a44', '#6a8a48', '#4e6a38', '#7a9650']), w: r.range(2, 4), alpha: 0.92, weight: (u) => 1 - u * 0.7 });
    if (k % 6 === 0) { g.fillStyle = '#f2c83a'; g.beginPath(); g.ellipse(x + 5, y - h * 0.75, 8, 5, 0.4, 0, TAU); g.ellipse(x - 4, y - h * 0.75 + 4, 7, 4, -0.6, 0, TAU); g.fill(); ink(g, [[x - 8, y - h * 0.75], [x + 10, y - h * 0.75 - 2]], { width: 0.7, alpha: 0.4, seed: seed + k }); }
    if (k % 7 === 3) { g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(x, y - h - 6, 3.4, 10, 0, 0, TAU); g.fill(); } }
}
function pathNear(g, x0, x1, seed = 3600) {
  const r = rng(seed);
  tallGrass(g, x0, x1, H + MY + 10, 100, Math.round((x1 - x0) / 7), seed, { sc: 2.1, lean: -0.08, inkK: 0.3, cols: SP.grass.map((c) => shade(c, 0.1)).concat(C.hay.slice(0, 1)) });
  for (let x = x0 + 200; x < x1; x += r.range(420, 800)) {
    for (let k = 0; k < 7; k++) { const bx = x + r.gauss(0, 36), h = r.range(240, 400), lean = r.gauss(-0.1, 0.12), pts = [[bx, H + MY + 10], [bx + lean * h * 0.4, H + MY - h * 0.5], [bx + lean * h, H + MY - h]];
      wash(g, ribbon(smooth(pts, false, 6), r.range(12, 20), 1), { color: shade(r.pick(SP.grass), r.range(0.05, 0.25)), opacity: 0.92, seed: seed + k + Math.round(x), layers: 8, edge: 0.3 });
      ink(g, smooth(pts, false, 6), { width: 1, alpha: 0.35, seed: seed + 200 + k }); }
    for (let k = 0; k < 5; k++) flowerAt(g, x + r.gauss(0, 50), H + MY - r.range(0, 40), r.range(3.6, 4.6), k % 3 ? 0 : 1, seed + 300 + k + Math.round(x));
  }
}
const PPAR = {};
export function pathParallax(mood = 'morning') {
  const m = MD(isDay(MD(mood)) ? mood : 'late');
  if (PPAR[m.name]) return PPAR[m.name];
  const arr = PPL.map((P) => {
    const res = P.res, wx0 = -M - Math.ceil(PPAN * P.k) - 80, wx1 = W + M + 40, w = wx1 - wx0, h = P.y1 - P.y0;
    const c = canvas(w * res, h * res), g = c.getContext('2d'), T = (gg) => gg.setTransform(res, 0, 0, res, -wx0 * res, -P.y0 * res);
    T(g);
    tm('path-' + P.name, () => {
      if (P.name === 'sky') paintDaySky(g, m, { hz: 660, seed: 31, x0: wx0, x1: wx1, y0: P.y0, y1: P.y1, clouds: 9, sunX: m.sun[0] - PPAN * P.k * 0.5, sunY: m.sun[1] });
      else if (P.name === 'far') pathFar(g, wx0, wx1);
      else if (P.name === 'mid') pathMid(g, wx0, wx1);
      else if (P.name === 'back') pathBack(g, wx0, wx1);
      else if (P.name === 'path') pathPath(g, wx0, wx1);
      else if (P.name === 'front') pathFront(g, wx0, wx1);
      else pathNear(g, wx0, wx1);
    });
    if (P.name !== 'sky') tm('path-glaze', () => glazeFor(c, m, 32, { T, sun: [m.sun[0] - PPAN * P.k * 0.5, m.sun[1]] }));
    if (P.name === 'far' || P.name === 'mid') hazeBand(c, m, P.name === 'far' ? 480 : 600, 820, P.name === 'far' ? 0.7 : 0.3, T);
    if (P.name === 'path' && m.name === 'late') lightPass(c, (gg) => { gg.globalCompositeOperation = 'screen'; gg.fillStyle = rgba(m.light, 0.16); gg.fillRect(wx0, 800, w, 80); }, T);
    grain(c, 0.2, 37);
    return { img: to8(c), k: P.k, x0: wx0, y0: P.y0, w, h, name: P.name };
  });
  arr.mood = m.name;
  return (PPAR[m.name] = arr);
}
// Draw the path. c: camera; scroll 0..PATH_PAN.max; t: time. o: behind(g) (after the back plane), actors(g) (on the
// path, under the bridge's near posts, the reeds and the near grass), after(g); ambient (default on).
export function drawPath(g, P, c, scroll = 0, t = 0, o = {}) {
  scroll = Math.max(0, Math.min(PPAN, scroll)); // the painted world ends at 0 and PATH_PAN.max
  cam(g, c, 1);
  const amb = o.ambient !== false, m = MD(P.mood);
  for (const L of P) {
    const dx = L.x0 + scroll * L.k + (L.name === 'sky' ? Math.min(120, t * 0.5) : 0);
    g.drawImage(L.img, L.name === 'near' ? dx + Math.sin(t * 0.9) * 4 * breeze(t) : dx, L.y0, L.w, L.h);
    if (amb && L.name === 'mid') butterflies(g, t, 2, { x0: 200, x1: 1700, y0: 560, y1: 780 }, 11, 1, 0.8);
    if (L.name === 'back' && o.behind) o.behind(g);
    if (L.name === 'path') { const bx = BX + scroll; if (amb && bx > -600 && bx < W + 600) for (let i = 0; i < 6; i++) { const b0 = brookAt(0.1 + i * 0.15), b1 = brookAt(0.25 + i * 0.15); waterGlints(g, t, { x0: b0.cx + scroll - b0.hw * 0.55, x1: b0.cx + scroll + b0.hw * 0.55, y0: b0.y, y1: b1.y }, 4, 9 + i); } if (o.actors) o.actors(g); }
  }
  if (amb) { sunMotes(g, t, 22, { x0: 0, x1: W, y0: 300, y1: 880 }, 6, m.name === 'noon' ? 0.5 : 0.9);
    bees(g, t, [[300 + (scroll * 0.7) % 1600, 800], [1500 - (scroll * 0.7) % 1200, 760]].slice(0, m.name === 'noon' ? 2 : 1), 40, 3);
    dandelionSeeds(g, t, 4, { x0: 0, x1: 1920, y0: 380, y1: 760 }, 7, 0.7); }
  if (o.after) o.after(g);
}

// ================================================================ THE BIG SHADY TREE on the path (2x)
// A great old oak a little right of centre, its trunk leaning a touch, five limbs: the long low one reaching left over
// the hare's nap spot (sprays hang from it, framing him), the crown filling the top of the frame with sky in its gaps.
// Dappled shade on the grass, roots, clover, the path passing in front from the right to the far left, the meadow,
// hedges and blue hills far off on the left (the way the race goes on).
const TX = 1300, TG = 806;
const TLIMBS = [
  { pts: [[1250, 540], [1110, 450], [930, 396], [730, 376], [540, 392], [380, 424], [270, 452]], w0: 96, w1: 16, sd: 4101 },   // the long low limb, left
  { pts: [[1262, 470], [1160, 330], [1040, 200], [920, 90], [830, 10]], w0: 84, w1: 20, sd: 4102 },
  { pts: [[1300, 430], [1316, 280], [1290, 130], [1316, -40]], w0: 96, w1: 26, sd: 4103 },
  { pts: [[1350, 470], [1520, 396], [1700, 340], [1870, 326], [2050, 346]], w0: 88, w1: 20, sd: 4104 },
  { pts: [[1340, 440], [1470, 290], [1600, 150], [1700, 30]], w0: 74, w1: 18, sd: 4105 },
];
const TPATH = [[-140, 808], [120, 826], [420, 846], [760, 860], [1100, 866], [1450, 870], [1800, 884], [2080, 898]];
const tpathK = (y) => clamp((y - 700) / (866 - 700), 0.3, 1.4);
export const TREE = {
  trunk: { x: TX, ground: TG },
  hare: { x: 850, y: 814, s: 0.46 },              // lying asleep (lie 1, sleep 1), facing LEFT, chin by the dandelion
  pillow: { x: 0, y: 0, r: 42 },                  // the dandelion clock (set below from the hare's head)
  tortoise: { x: 900, y: 0, s: 0.46 },            // on the path in front of the hare, looking at him
  groundAt: (x) => yOn(TPATH, x),
  pathAt: (u) => { const p = pathPoint(TPATH.slice().reverse(), u, (y) => tpathK(y)); return { ...p, y: p.y + 4 }; },
  moon: [520, 160],
};
TREE.tortoise.y = TREE.groundAt(TREE.tortoise.x) + 4;
// the hare's head when lying (hare3 lie 1, s 0.46): the pillow sits under his cheek
TREE.pillow.x = TREE.hare.x - 116; TREE.pillow.y = TREE.hare.y - 34;
const TREF = {};
function treeFar(g, seed = 4200) {
  const fc = farCountry(g, -M, W + M, seed, { y1: 560, y2: 628, bottom: 780, farms: [[260, 0.4]], hedgeRows: [36] });
  TREF.farm = fc.farms[0];
}
function treeNear(g, seed = 4300) {
  const r = rng(seed);
  // the meadow behind: a hedge and a few trees on the left, the ground
  hedge(g, -M - 40, 1100, 704, 22, seed + 1, { cols: SP.hedge, inkA: 0.34 });
  paintTree(g, 140, 712, 0.4, seed + 2, { cols: SP.leaf });
  paintTree(g, 640, 706, 0.26, seed + 3, { cols: SP.oak });
  const edge = []; for (let x = -M - 40; x <= W + M + 40; x += 40) edge.push([x, 708 + 5 * Math.sin(x * 0.011)]);
  meadowGround(g, edge.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]), seed + 4, { ytop: 708 });
  tallGrass(g, -M, W + M, (x) => 712 + r.range(0, 8), 40, 500, seed + 5, { sc: 0.6, cols: SP.grass.concat(SP.grass, C.hay.slice(0, 2)) });
  flowerDrifts(g, seed + 6, 714, 780, 30, () => false, [0, 0, 1, 5]);
  earthPath(g, TPATH, (y) => 150 * tpathK(y), seed + 7, { stones: 80, tufts: 70, count: 200 });
  const offT = (x, y) => Math.abs(y - yOn(TPATH, x)) < 44 * tpathK(y);
  // clover and daisies round the foot of the tree; dandelions; buttercups
  for (let i = 0; i < 110; i++) { const x = r.range(-M, W + M), y = r.range(770, 900); if (offT(x, y)) continue; clover(g, x, y, r.range(0.8, 1.2), seed + 100 + i, r() < 0.2 ? 0.7 : 0); }
  for (let i = 0; i < 50; i++) { const x = r.range(-M, W + M), y = r.range(740, 1000); if (offT(x, y) || (Math.abs(x - TREE.hare.x + 40) < 220 && Math.abs(y - TREE.hare.y) < 30)) continue; if (r() < 0.5) dandelion(g, x, y, 0.5 + (y - 700) / 360, seed + 300 + i, r() < 0.25); else flowerAt(g, x, y, 0.7 + (y - 700) / 280, r() < 0.6 ? 0 : 1, seed + 400 + i); }
  flowerDrifts(g, seed + 8, 900, 1080, 22, offT, [0, 1, 1, 5]);
  for (let i = 0; i < 150; i++) { const y = r.range(760, 1120), x = r.range(-M, W + M); if (offT(x, y)) continue; grassFlicks(g, x, y, 8 + (y - 700) * 0.06, { seed: seed + 600 + i, n: 6, colors: SP.grass, inkA: 0.36 }); }
  // the oak: the crown's shaded mass, the limbs, the trunk, roots; twigs; the lit clumps on the limbs
  const cols = SP.oak, back = [];
  for (const L of TLIMBS) { const n = L.pts.length; for (let i = 2; i < n; i++) back.push([L.pts[i][0] + r.gauss(0, 30), L.pts[i][1] - r.range(30, 70), r.range(90, 130)]); }
  for (const [cx, cy] of [[1100, 120], [1460, 120], [1300, -20], [960, 260], [1620, 260], [1800, 220], [700, 290], [1960, 220]]) back.push([cx + r.gauss(0, 20), cy + r.gauss(0, 20), r.range(100, 140)]);
  back.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of back.entries()) leafClump(g, cx, cy, rr, seed + 700 + i, { dark: 0.32, cols });
  for (let k = 0; k < 30; k++) { const [cx, cy] = r.pick(back), a = r.range(-Math.PI, 0), l = r.range(60, 120); twig(g, [[cx, cy + 40], [cx + Math.cos(a) * l * 0.5, cy + 40 + Math.sin(a) * l * 0.5 + 8], [cx + Math.cos(a) * l, cy + 40 + Math.sin(a) * l]], 3.5, '#3e3428', 0.8); }
  for (const [i, L] of TLIMBS.entries()) if (i !== 2) bough(g, L.pts, L.w0, L.w1, L.sd, { barkK: 1.1, knots: 2 });
  const trunk = bough(g, [[TX + 6, TG + 30], [TX - 14, TG - 120], [TX + 8, TG - 250], [TX - 2, TG - 360]], 240, 160, seed + 9, { barkK: 1.25, knots: 1, lichen: 3, lw: 2.2 });
  // the leader rises out of the trunk's top (drawn over it, so the trunk flows into it with no cut)
  bough(g, [[TX - 2, TG - 330], [TX + 4, TG - 420], ...TLIMBS[2].pts.slice(1)], 150, 26, TLIMBS[2].sd, { barkK: 1.1, knots: 1 });
  const roots = [[[TX - 50, TG - 40], [TX - 150, TG - 2], [TX - 250, TG + 10], [TX - 330, TG + 12]], [[TX + 50, TG - 40], [TX + 170, TG - 4], [TX + 290, TG + 10], [TX + 400, TG + 12]],
    [[TX - 10, TG - 20], [TX - 70, TG + 26], [TX - 150, TG + 46]], [[TX + 20, TG - 20], [TX + 90, TG + 28], [TX + 170, TG + 44]]];
  roots.forEach((L, i) => bough(g, L, i < 2 ? 96 : 64, 14, seed + 20 + i, { lw: 1.8, knots: 0 }));
  const foot = smooth([[TX - 160, TG + 30], [TX - 110, TG - 40], [TX - 100, TG - 150], [TX + 110, TG - 150], [TX + 120, TG - 40], [TX + 166, TG + 30], [TX, TG + 46]]);
  g.save(); path(g, foot); g.clip(); for (let k = 0; k < 180; k++) { g.fillStyle = rgba(r.pick(['#8aa860', '#a8b870', '#6a8a48']), 0.65); g.beginPath(); g.ellipse(TX + r.gauss(0, 90), TG - r() * 60 + 24, r.range(3, 7), r.range(2, 4), 0, 0, TAU); g.fill(); } g.restore();
  wash(g, ellipse(TX + 20, TG - 250, 22, 30, 20), { color: '#2e241a', opacity: 0.95, seed: seed + 32 }); penLine(g, ellipse(TX + 20, TG - 250, 28, 36, 20), { closed: true, w: 2.4, alpha: 0.7, seed: seed + 33 });
  for (const [mx, my, ms, red] of [[TX + 330, TG + 18, 1, true], [TX + 360, TG + 26, 0.7, true], [TX - 330, TG + 24, 0.9, false]]) shroom(g, mx, my, ms, seed + 40 + mx, red);
  const front = [];
  for (const L of TLIMBS) { const n = L.pts.length, e = L.pts[n - 1], q = L.pts[n - 2];
    for (let k = 0; k < 4; k++) { const a = Math.atan2(e[1] - q[1], e[0] - q[0]) + r.gauss(0, 0.7), l = r.range(50, 110); twig(g, [e, [e[0] + Math.cos(a) * l * 0.5, e[1] + Math.sin(a) * l * 0.5 + 6], [e[0] + Math.cos(a) * l, e[1] + Math.sin(a) * l]], 5); }
    front.push([e[0] + r.gauss(0, 16), e[1] - 34, r.range(100, 126)], [q[0] + r.gauss(0, 20), q[1] - 60, r.range(80, 104)]); }
  // sprays along the low limb: rising twigs with clumps, and a few hanging down at its end (over the nap spot)
  const low = TLIMBS[0].pts;
  for (const i of [1, 2, 3, 4]) { const [px, py] = low[i], a = -Math.PI / 2 + r.gauss(-0.2, 0.4), l = r.range(50, 90), e = [px + Math.cos(a) * l, py - 20 + Math.sin(a) * l]; twig(g, [[px, py - 20], [lerp(px, e[0], 0.5) + 6, lerp(py, e[1], 0.5)], e], 4); front.push([e[0], e[1] - 10, r.range(54, 70)]); }
  for (const [hx, rr] of [[600, 40], [440, 38], [760, 34]]) { const ly = yOn(low.slice().reverse(), hx); twig(g, [[hx - 4, ly], [hx, ly + 16], [hx + 6, ly + 34]], 3.4); front.push([hx + 4, ly + 34, rr]); }
  for (let i = 0; i < 6; i++) front.push([r.range(500, 2000), r.range(-60, 120), r.range(90, 120)]);
  front.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of front.entries()) leafClump(g, cx, cy, rr, seed + 800 + i, { cols });
  TREF.front = front; TREF.back = back; TREF.trunk = trunk.sh;
}
function treeFront(g, seed = 4400) {
  const r = rng(seed);
  tallGrass(g, -M, 240, () => 1110, 220, 120, seed + 1, { sc: 1.7, lean: 0.14, inkK: 0.3, cols: SP.grass });
  tallGrass(g, 1720, W + M, () => 1110, 230, 120, seed + 2, { sc: 1.7, lean: -0.12, inkK: 0.3, cols: SP.grass });
  for (let k = 0; k < 4; k++) dock(g, r.range(-80, 140), r.range(1070, 1110), r.range(110, 160), -Math.PI / 2 + r.gauss(0.4, 0.5), seed + k * 3, SP.leaf);
  for (let k = 0; k < 5; k++) dandelion(g, r.range(1760, 2000), r.range(1080, 1110), 2.4, seed + 50 + k, k === 1);
}
const TREE_SHADE = { x: 900 };
function treeLight(g, m) {
  const [sx, sy] = m.sun, late = m.name === 'late', noon = m.name === 'noon', dx = late ? 520 : noon ? 0 : -260;
  // the crown's shade on the grass (under the tree at noon, long to the right in the late sun), the trunk's shadow
  castShadow(g, [ellipse(TX - 120 + dx, 840, late ? 980 : 780, late ? 60 : 80, 28), ellipse(TX - 560 + dx, 826, 300, 40, 20), ellipse(TX + 200 + dx, 836, 380, 46, 20)], m, 1.1, 26);
  castShadow(g, [smooth([[TX + 80, TG + 10], [TX - 80, TG + 6], [TX - 80 + dx * 1.6, TG + 40], [TX + 80 + dx * 1.7, TG + 52]])], m, 0.5, 8);
  // the cool shade pool under the crown where the hare naps (TREE.shade): soft, blue-green, clearly darker than the sunlit grass
  { const sx0 = TREE_SHADE.x + dx * 0.5; g.save(); g.globalCompositeOperation = 'multiply';
    g.filter = `blur(${34 * RES}px)`; g.fillStyle = isDay(m) ? 'rgba(112,140,166,0.5)' : 'rgba(150,124,134,0.36)'; g.beginPath(); g.ellipse(sx0, 828, 620, 70, 0, 0, TAU); g.fill();
    g.filter = `blur(${22 * RES}px)`; g.fillStyle = isDay(m) ? 'rgba(104,132,160,0.36)' : 'rgba(140,116,128,0.26)'; g.beginPath(); g.ellipse(sx0 - 40, 822, 340, 40, 0, 0, TAU); g.fill(); g.restore(); }
  g.save(); g.globalCompositeOperation = 'screen';
  const lit = isDay(m) ? m.light : '#ffc888', side = sx > TX ? 1 : -1;
  for (const [cx, cy, rr] of TREF.front) pool(g, cx + side * rr * 0.42, cy - rr * 0.3, rr * 0.55, rr * 0.45, lit, noon ? 0.22 : 0.3);
  g.save(); path(g, TREF.trunk); g.clip(); pool(g, TX + side * 90, TG - 220, 70, 260, lit, late ? 0.45 : 0.3); g.restore();
  pool(g, late ? 300 : 1700, 760, 700, 200, lit, late ? 0.22 : 0.14);
  const r = rng(4410); g.filter = `blur(${3 * RES}px)`; g.fillStyle = rgba(lit, 0.26); g.beginPath();
  for (let k = 0; k < 40; k++) { const x = r.range(TX - 820 + dx, TX + 560 + dx), y = r.range(800, 900), rx = r.range(14, 40); g.moveTo(x + rx, y); g.ellipse(x, y, rx, rx * 0.28, 0, 0, TAU); } g.fill();
  g.restore();
  void sy;
}
const TL = {}; let TBASE = null;
export function treeLayers(mood = 'noon') {
  const m = MD(isDay(MD(mood)) ? mood : 'late');
  if (TL[m.name]) return TL[m.name];
  if (!TBASE) TBASE = { far: tm('tree-far', () => hlayer((g) => treeFar(g))), near: tm('tree-near', () => hlayer((g) => treeNear(g))), front: tm('tree-front', () => hlayer((g) => treeFront(g))) };
  const back = tm('tree-sky', () => hlayer((g) => skyFor(g, m, { hz: 620, seed: 41, sunX: m.name === 'noon' ? 760 : m.sun[0], sunY: m.name === 'noon' ? 40 : m.sun[1] })));
  const far = cloneC(TBASE.far), near = cloneC(TBASE.near), front = cloneC(TBASE.front);
  tm('tree-glaze', () => { glazeFor(far, m, 42); glazeFor(near, m, 43); glazeFor(front, m, 44); });
  hazeBand(far, m, 490, 740);
  tm('tree-light', () => lightPass(near, (g) => treeLight(g, m)));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  grain(back, 0.2, 45); grain(near, 0.2, 46); grain(front, 0.2, 47);
  return (TL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
// the big dandelion clock (the pillow): a soft white globe of seeds on a stalk; k 1 whole .. 0 bald; blow 0..1 lifts
// seeds off and away to the left (on a snore, or when he dashes off)
export function dandelionClock(g, t, x, y, R, gy, k = 1, blow = 0, seed = 5) {
  const r = rng(seed);
  penLine(g, [[x + 6, gy + 2], [x + 10, lerp(gy, y, 0.5)], [x + 2, y + R * 0.4]], { color: '#6e8a48', w: 3, alpha: 0.95 });
  for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.9; g.fillStyle = 'rgba(96,134,62,0.92)'; g.save(); g.translate(x + 6, gy); g.rotate(a); g.beginPath(); g.ellipse(18, 0, 20, 5, 0, 0, TAU); g.fill(); g.restore(); }
  g.fillStyle = '#c8b078'; g.beginPath(); g.arc(x, y, R * 0.18, 0, TAU); g.fill();
  const n = 90;
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = r() * TAU, el = r.range(-1, 1), len = R * Math.sqrt(1 - el * el * 0.3), gone = r() > k; if (gone) continue;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.96, sway = Math.sin(t * 1.3 + i) * 0.8;
    g.strokeStyle = 'rgba(250,250,242,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(ex + sway, ey); g.stroke();
    g.fillStyle = 'rgba(255,255,250,0.5)'; g.beginPath(); g.arc(ex + sway, ey, R * 0.13, 0, TAU); g.fill(); }
  pool(g, x - R * 0.2, y - R * 0.3, R * 0.6, R * 0.5, '#ffffff', 0.35);
  g.strokeStyle = rgba(INKC, 0.25); g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, R * 1.02, Math.PI * 0.9, Math.PI * 2.1); g.stroke();
  g.restore();
  if (blow > 0) dandelionSeeds(g, t * 2, Math.round(14 * blow), { x0: x - 420, x1: x + 40, y0: y - 260, y1: y }, seed + 3, blow);
}
let TSPOTS = null;
function treeSpots() {
  if (!TSPOTS) TSPOTS = {
    back: grassSpots({ x0: -M, x1: 700, y0: 730, y1: 800 }, 26, [60, 120], 61, { depth: true, s: 0.8 }).concat(grassSpots({ x0: 1560, x1: W + M, y0: 760, y1: 820 }, 18, [70, 130], 63, { depth: true, s: 0.85 })),
    front: grassSpots({ x0: -M, x1: 220, y0: 1090, y1: 1130 }, 12, [200, 300], 65, { s: 1.6, lean: 0.12 }).concat(grassSpots({ x0: 1740, x1: W + M, y0: 1090, y1: 1130 }, 12, [200, 300], 67, { s: 1.6, lean: -0.1 })),
  };
  return TSPOTS;
}
// The tree for one frame (see the header for o).
export function drawTree(g, t, c, mood = 'noon', o = {}) {
  const L = treeLayers(mood), m = MD(L.mood), amb = o.ambient !== false, S = treeSpots(), wind = o.breeze ?? null, gm = grassMood(m);
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb && TREF.farm) chimneySmoke(g, t, TREF.farm.chimney[0], TREF.farm.chimney[1], 0.6, 0.4);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb) { const dx = m.name === 'late' ? 520 : m.name === 'noon' ? 0 : -260; dapples(g, t, { x0: TX - 900 + dx, x1: TX + 600 + dx, y0: 800, y1: 900 }, 26, 7, m.name === 'noon' ? 1 : 0.7, isDay(m) ? m.light : '#ffd0a0'); }
  if (amb) swayGrass(g, S.back, t, gm, 1, wind);
  if (o.dandelion !== false) { const d = o.dandelion || {}, P = TREE.pillow; dandelionClock(g, t, P.x, P.y, P.r, TREE.hare.y + 2, d.k ?? 1, d.blow ?? 0, 5); }
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  if (o.shade !== false) { const sx0 = TREE_SHADE.x + (m.name === 'late' ? 260 : m.name === 'noon' ? 0 : -130), gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);   // the actors in the shade take its cool tone
    gr.addColorStop(0, isDay(m) ? 'rgba(150,172,196,0.42)' : 'rgba(170,150,160,0.3)'); gr.addColorStop(0.7, isDay(m) ? 'rgba(150,172,196,0.25)' : 'rgba(170,150,160,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.globalCompositeOperation = 'multiply'; g.translate(sx0, 780); g.scale(560, 120); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
  if (o.bee) beeFlight(g, t, o.bee.x, o.bee.y, o.bee.k ?? 1, o.bee.s ?? 1, o.bee.from);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.front, t, gm, 1, wind);
  if (amb) {
    butterflies(g, t, 2, { x0: 100, x1: 900, y0: 600, y1: 800 }, 4); if (m.name !== 'late') butterflies(g, t, 1, { x0: 1500, x1: 1900, y0: 640, y1: 820 }, 9);
    bees(g, t, m.name === 'noon' ? [[300, 860], [1600, 850], [700, 800]] : [[1600, 860]], 40, 11);
    sunMotes(g, t, m.name === 'late' ? 34 : 24, { x0: 200, x1: 1800, y0: 300, y1: 860 }, 5, 0.9); dandelionSeeds(g, t, 4, { x0: 0, x1: 1400, y0: 400, y1: 800 }, 12, 0.6);
  }
  if (o.after) o.after(g);
}

// ================================================================ GOODNIGHT: shared bits
// a sleeper painted in the set's light: the rig drawn offscreen, glazed (cool at night, warm at sunset), then a
// moonlight rim at night. o.tint false turns the glaze off; o.moonRim false the rim.
function sleeperIn(g, draw, m, o, moon, at) {
  const night = isNight(m), tintC = o.tint === false ? null : typeof o.tint === 'string' ? o.tint : night ? 'rgba(34,46,94,0.48)' : 'rgba(255,170,110,0.14)';
  const tinted = (tg) => { if (!tintC) return draw(tg); const cv = tg.canvas, T = canvas(cv.width, cv.height), q = T.getContext('2d'); q.setTransform(tg.getTransform()); draw(q);
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = tintC; q.fillRect(0, 0, T.width, T.height);
    tg.save(); tg.setTransform(1, 0, 0, 1, 0, 0); tg.drawImage(T, 0, 0); tg.restore(); };
  if (night && o.moonRim !== false) moonlitSleeper(g, tinted, moon, at); else tinted(g);
}
// the stars and the moon over a set, the moon drifting slowly across (o.moonDrift px/s)
function goodnightSky(g, t, c, L, m, o, moon, R = 40) {
  if (!isNight(m)) return;
  const d = o.moonDrift ?? 0.4, at = [moon[0] + t * d, moon[1] - t * d * 0.25];
  nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, at, o.moonK ?? 1, o.moonPhase ?? 0.5, R);
  return at;
}
// little white star flowers (stitchwort / wood anemone) dotted about
function starFlowers(g, n, area, seed, s = 1, skip = () => false) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const x = r.range(area.x0, area.x1), y = r.range(area.y0, area.y1); if (skip(x, y)) continue; const k = s * (0.7 + (y - area.y0) / (area.y1 - area.y0 || 1) * 0.6);
    g.strokeStyle = 'rgba(96,130,64,0.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 14 * k); g.lineTo(x, y); g.stroke();
    for (let q = 0; q < 5; q++) { const a = q / 5 * TAU + r() * 0.3; g.fillStyle = 'rgba(252,250,242,0.95)'; g.beginPath(); g.ellipse(x + Math.cos(a) * 3.4 * k, y + Math.sin(a) * 3 * k, 2.6 * k, 1.3 * k, a, 0, TAU); g.fill(); }
    g.fillStyle = '#e8d070'; g.beginPath(); g.arc(x, y, 1.1 * k, 0, TAU); g.fill(); }
}
// primroses: pale yellow five-petal flowers in a rosette of crinkled leaves
function primroses(g, x, y, s, seed) {
  const r = rng(seed);
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.5; leaf(g, x, y, r.range(16, 24) * s, a, rgba(r.pick(['#6a9a48', '#7aa652', '#5e8a40']), 0.95), rgba('#4e7036', 0.5)); }
  for (let k = 0; k < 5; k++) { const fx = x + r.gauss(0, 10 * s), fy = y - r.range(6, 18) * s;
    for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.fillStyle = 'rgba(250,236,160,0.97)'; g.beginPath(); g.arc(fx + Math.cos(a) * 3.6 * s, fy + Math.sin(a) * 3.2 * s, 3 * s, 0, TAU); g.fill(); }
    g.fillStyle = '#e8b83a'; g.beginPath(); g.arc(fx, fy, 1.6 * s, 0, TAU); g.fill(); }
}
function violets(g, x, y, s, seed) {
  const r = rng(seed);
  for (let k = 0; k < 4; k++) leaf(g, x + r.gauss(0, 6), y, r.range(9, 13) * s, -Math.PI / 2 + r.gauss(0, 0.7), rgba('#5e8a40', 0.9));
  for (let k = 0; k < 3; k++) { const fx = x + r.gauss(0, 8 * s), fy = y - r.range(10, 20) * s; g.fillStyle = 'rgba(132,104,196,0.95)';
    for (const [dx, dy, rx, ry] of [[-3, -3, 3, 2.4], [3, -3, 3, 2.4], [0, 2, 3.4, 3], [-3.4, 0.5, 2.4, 2], [3.4, 0.5, 2.4, 2]]) { g.beginPath(); g.ellipse(fx + dx * s, fy + dy * s, rx * s, ry * s, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#f4e070'; g.beginPath(); g.arc(fx, fy, 1.1 * s, 0, TAU); g.fill(); }
}
// a velvet cushion of moss (rx, ry about its top at (x, y)): bumps, dotted texture, a lit top
function mossCushion(g, x, y, rx, ry, seed) {
  const r = rng(seed), sh = fluffy(x, y, rx, ry, 16, 0.08, seed);
  wash(g, sh, { color: '#6e9446', opacity: 0.98, seed, layers: 12, under: '#a8c070' });
  g.save(); path(g, sh); g.clip();
  g.filter = 'blur(10px)'; g.fillStyle = 'rgba(40,64,30,0.5)'; g.beginPath(); g.ellipse(x, y + ry * 0.8, rx * 1.1, ry * 0.6, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(200,220,130,0.45)'; g.beginPath(); g.ellipse(x - rx * 0.1, y - ry * 0.5, rx * 0.7, ry * 0.35, 0, 0, TAU); g.fill(); g.filter = 'none';
  for (let k = 0; k < rx * ry * 0.12; k++) { const a = r() * TAU, d = Math.sqrt(r()), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d; g.fillStyle = rgba(r.pick(['#8ab058', '#5e8a3e', '#9cc064', '#4e7434', '#7aa04c']), 0.6); g.beginPath(); g.arc(px, py, r.range(1.2, 3), 0, TAU); g.fill(); }
  for (let k = 0; k < rx * 0.6; k++) { const px = x + r.range(-rx, rx) * 0.9, py = y - ry * Math.sqrt(Math.max(0, 1 - Math.pow((px - x) / rx, 2))) + r.range(2, 10); g.strokeStyle = 'rgba(160,140,70,0.8)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + r.gauss(0, 2), py - r.range(5, 11)); g.stroke(); g.fillStyle = '#b08a4a'; g.beginPath(); g.ellipse(px, py - 11, 1, 2, 0, 0, TAU); g.fill(); }
  g.restore();
  ink(g, sh.filter(([, py]) => py < y + ry * 0.2), { width: 1, alpha: 0.45, gaps: 1.2, seed: seed + 1 });
  return sh;
}
// a hawthorn hedge mass along a top line: leafy clumps, twiggy stems below, white may blossom
function hawthorn(g, x0, x1, base, top, seed, o = {}) {
  const r = rng(seed), cols = SP.hedge;
  // the hedge's shady inside first (so gaps between the clumps show deep leaves, never sky), then twiggy stems at its
  // foot, then many overlapping clumps from the top down to the bank
  const mass = []; for (let x = x0; x <= x1; x += 30) mass.push([x, top(x) + 40 + 20 * noise1(x * 0.02, seed)]);
  for (let x = x1; x >= x0; x -= 30) mass.push([x, base(x) + 6]);
  wash(g, smooth(mass), { color: '#3e5a32', opacity: 0.97, seed: seed + 1, layers: 12, under: '#4e6a3a' });
  for (let k = 0; k < (x1 - x0) / 14; k++) { const x = r.range(x0, x1), b = base(x); twig(g, [[x, b + 8], [x + r.gauss(0, 8), b - r.range(20, 40)], [x + r.gauss(0, 16), b - r.range(50, 80)]], r.range(2.5, 5), '#3e3024'); }
  const cl = []; for (let x = x0; x < x1; x += r.range(34, 54)) { const ty = top(x), by = base(x) - 40, n = Math.max(2, Math.round((by - ty) / 70)); for (let k = 0; k <= n; k++) cl.push([x + r.gauss(0, 14), lerp(ty + 50, by, k / n) + r.gauss(0, 10), r.range(58, 86), k]); }
  cl.sort((a, b) => a[1] - b[1]);
  for (const [i, [cx, cy, rr, k]] of cl.entries()) leafClump(g, cx, cy, rr, seed + 50 + i, { cols, dark: k === 0 ? 0.02 : 0.08 + 0.06 * k + (i % 3 === 0 ? 0.1 : 0), lightX: o.lightX ?? 0.35 });
  for (let k = 0; k < (x1 - x0) * 0.1; k++) { const [cx, cy, rr, kk] = r.pick(cl); if (kk > 1 && r() < 0.7) continue; const px = cx + rr * 0.3 + r.gauss(0, rr * 0.3), py = cy - rr * 0.3 + r.gauss(0, rr * 0.25);
    g.fillStyle = `rgba(252,248,240,${r.range(0.75, 0.95)})`; for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.beginPath(); g.arc(px + Math.cos(a) * 2.4, py + Math.sin(a) * 2.4, 1.9, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(200,120,140,0.8)'; g.beginPath(); g.arc(px, py, 0.9, 0, TAU); g.fill(); }
  return cl;
}

// ================================================================ THE NOOK: the tortoise's goodnight (2x)
// Low down at the foot of the hedge bank: a cushion of moss under a great arching fern, foxgloves and stitchwort,
// a mossy stone, the meadow, the hills and the sky beyond on the right.
export const NOOK = {
  tortoise: { x: 900, y: 818, s: 0.82 },       // tortoise3 tucked asleep on the moss (tuck 1, sleep 1), facing LEFT
  moss: { x: 900, y: 806, rx: 250, ry: 48 },
  moon: [1480, 150],
};
const NKREF = {};
function nookFar(g, seed = 5100) {
  const r = rng(seed);
  const fc = farCountry(g, 700, W + M, seed, { y1: 560, y2: 630, bottom: 760, farms: [[1700, 0.36]], hedgeRows: [34] });
  NKREF.farm = fc.farms[0];
  hedge(g, 900, W + M + 40, 690, 22, seed + 1, { cols: SP.hedge, inkA: 0.34 });
  paintTree(g, 1600, 700, 0.42, seed + 2, { cols: SP.oak });
  const ed = []; for (let x = 700; x <= W + M + 40; x += 40) ed.push([x, 700 + 4 * Math.sin(x * 0.02)]);
  meadowGround(g, ed.concat([[W + M + 40, 800], [700, 800]]), seed + 3, { ytop: 700, count: 160, hatch: 1500, box: [700, 700, W + M, 800] });
  tallGrass(g, 700, W + M, () => 702 + r.range(0, 30), 50, 240, seed + 4, { sc: 0.7, cols: SP.grass });
}
function nookNear(g, seed = 5200) {
  const r = rng(seed), N = NOOK.moss;
  // the hedge bank on the left: earth rising to the hawthorn, roots and stones in it
  const bankTop = (x) => lerp(320, 700, clamp((x + 100) / 1300)) + 30 * Math.sin(x * 0.01);
  const bank = []; for (let x = -M - 40; x <= 1300; x += 30) bank.push([x, bankTop(x)]);
  const bankSh = smooth(bank.concat([[1400, 790], [1300, 830], [-M - 40, 860]]));
  hawthorn(g, -M - 40, 1180, (x) => bankTop(x) + 30, (x) => bankTop(x) - 340 + 60 * Math.sin(x * 0.006), seed + 1);
  wash(g, bankSh, { color: '#8a7052', opacity: 0.98, seed: seed + 2, layers: 12, under: '#c8b090' });
  g.save(); path(g, bankSh); g.clip(); g.filter = 'blur(20px)'; g.fillStyle = 'rgba(40,30,20,0.45)'; g.beginPath(); for (let x = -M; x < 1300; x += 40) g.rect(x, bankTop(x) - 10, 44, 60); g.fill(); g.filter = 'none';
  brushW(g, bankSh, ['#7a6248', '#8a7052', '#6a5a40', '#6e8a48', '#7a9650'], { seed: seed + 3, count: 180, width: [10, 30], len: [20, 90], alpha: [0.2, 0.4], base: 0.2 });
  for (let k = 0; k < 14; k++) { const x = r.range(-M, 1200), y = r.range(bankTop(x) + 20, 780); penLine(g, [[x, y], [x + r.range(30, 70), y + r.range(10, 30)], [x + r.range(60, 120), y + r.range(30, 60)]], { color: '#5a4430', w: r.range(2.5, 5), alpha: 0.8, weight: (u) => 1 - u * 0.7 }); }
  for (let k = 0; k < 90; k++) { const x = r.range(-M, 1250); grassFlicks(g, x, bankTop(x) + r.range(4, 14), r.range(16, 30), { seed: seed + 300 + k, n: 7, colors: SP.grass, inkA: 0.35 }); }
  for (let k = 0; k < 10; k++) { const x = r.range(-M, 1100); stone(g, x, r.range(bankTop(x) + 60, 800), r.range(16, 34), r.range(10, 20), r.pick(C.stone), seed + 40 + k, { lw: 1, inkA: 0.5 }); }
  for (let k = 0; k < 500; k++) { const x = r.range(-M, 1300), y = r.range(bankTop(x), 860); g.fillStyle = rgba(r.pick(['#7a9a50', '#8aa860', '#6a8a46', '#9ab868']), 0.6); g.beginPath(); g.ellipse(x, y, r.range(3, 8), r.range(2, 5), 0, 0, TAU); g.fill(); }
  g.restore();
  ink(g, bank, { width: 1.2, alpha: 0.45, gaps: 1.4, seed: seed + 4 });
  // the ground: moss and short grass, a little path of light toward the meadow
  const gr = smooth([[-M - 40, 820], [600, 790], [1100, 770], [W + M + 40, 760], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  meadowGround(g, gr, seed + 5, { ytop: 760, cols: ['#7e9e52', '#8cac5c', '#6e9048', '#98b464', '#a8bc6c'], count: 260, hatch: 3000 });
  // foxgloves, ferns on the bank; the mossy stone
  for (let i = 0; i < 6; i++) foxglove(g, r.range(220, 560), r.range(770, 800), r.range(240, 330), seed + 60 + i);
  fernClump(g, 1360, 790, 200, seed + 70, { n: 6 });
  const st = smooth([[1180, 800], [1200, 740], [1290, 712], [1400, 730], [1430, 790], [1300, 812]]);
  wash(g, st, { color: '#b4aca0', opacity: 0.98, seed: seed + 80, layers: 10 }); shadeEdge(g, st, { color: '#4a4a50', alpha: 0.4, width: 30, dx: 10, dy: 8 });
  g.save(); path(g, st); g.clip(); for (let k = 0; k < 260; k++) { g.fillStyle = rgba(r.pick(['#7a9a50', '#8aa860', '#9ab868', '#c8c48a']), 0.75); g.beginPath(); g.ellipse(1300 + r.gauss(0, 60), 720 + r.range(0, 40), r.range(3, 8), r.range(2, 4), 0, 0, TAU); g.fill(); } g.restore();
  penLine(g, st, { closed: true, w: 1.6, alpha: 0.7 });
  // the great fern arching over the nook from the bank
  // (fresh spring green with a soft pale halo so they lift off the dark hedge; they arch high over the shell, clear of the face)
  const FERN = ['#8eb05c', '#9cbe68', '#82a654', '#acc876'];
  for (const [fx, fy, L, a, b, sd] of [[520, 800, 620, -0.85, 0.95, 0], [560, 806, 500, -1.1, 0.9, 1], [1210, 792, 470, -2.25, 0.9, 2], [1240, 800, 380, -2.0, 0.8, 3]]) {
    g.save(); g.filter = 'blur(14px)'; frond(g, fx, fy, L * 1.02, a, seed + 90 + sd, { bend: b, cols: ['#e6f0c4'], alpha: 0.42, ink: false }); g.restore();
    frond(g, fx, fy, L, a, seed + 90 + sd, { bend: b, cols: FERN, alpha: 0.95, w: 2.2 }); }
  // the moss cushion and the flowers round it
  mossCushion(g, N.x, N.y, N.rx, N.ry, seed + 100);
  starFlowers(g, 70, { x0: -M, x1: 1500, y0: 760, y1: 960 }, seed + 110, 1.2, (x, y) => Math.abs(x - N.x) < N.rx && Math.abs(y - N.y) < N.ry * 1.4);
  for (const [x, y] of [[560, 860], [1180, 850], [1460, 840]]) violets(g, x, y, 1.4, seed + x);
  primroses(g, 470, 900, 1.5, seed + 120); primroses(g, 1500, 880, 1.4, seed + 121);
  for (const [mx, my, ms] of [[1150, 836, 1.4], [1180, 846, 1], [640, 830, 1.1]]) shroom(g, mx, my, ms, seed + mx, mx > 1000);
}
function nookFront(g, seed = 5300) {
  const r = rng(seed);
  for (const [fx, a, sd] of [[-60, -0.9, 1], [40, -1.15, 1], [1980, -2.25, -1], [2040, -2.0, -1]]) { frond(g, fx, 1130, r.range(380, 480), a, seed + fx, { bend: sd * 0.9 }); frond(g, fx + sd * 40, 1130, r.range(280, 340), a + sd * 0.3, seed + fx + 1, { bend: sd * 0.8 }); }
  tallGrass(g, 1500, W + M, () => 1110, 200, 90, seed + 2, { sc: 1.6, lean: -0.12, inkK: 0.3, cols: SP.grass });
}
function nookLight(g, m) {
  const N = NOOK.moss;
  g.save(); g.globalCompositeOperation = 'screen';
  if (isNight(m)) { pool(g, N.x + 60, N.y - 30, N.rx * 1.2, 90, '#a8b8f0', 0.2); pool(g, 1500, 760, 600, 100, '#8890c0', 0.18); }
  else { pool(g, N.x + 80, N.y - 20, N.rx * 1.3, 100, '#ffc888', 0.35); pool(g, 1500, 740, 700, 140, '#ffc888', 0.35); }
  g.restore();
}
const NKL = {}; let NKBASE = null;
export function nookLayers(mood = 'night') {
  const m = MD(mood === 'night' ? 'night' : 'sunset');
  if (NKL[m.name]) return NKL[m.name];
  if (!NKBASE) NKBASE = { far: tm('nook-far', () => hlayer((g) => nookFar(g))), near: tm('nook-near', () => hlayer((g) => nookNear(g))), front: tm('nook-front', () => hlayer((g) => nookFront(g))) };
  const back = tm('nook-sky', () => hlayer((g) => skyFor(g, m, { hz: 680, seed: 51, moon: NOOK.moon, sunX: 1640, sunY: 600, clouds: isNight(m) ? 2 : 7 })));
  const far = cloneC(NKBASE.far), near = cloneC(NKBASE.near), front = cloneC(NKBASE.front);
  glazeFor(far, m, 52, { sun: [1640, 600] }); glazeFor(near, m, 53, { sun: [1640, 600] }); glazeFor(front, m, 54, { sun: [1640, 600] });
  hazeBand(far, m, 500, 760, 0.8);
  lightPass(near, (g) => nookLight(g, m));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  if (isNight(m)) { const g = pageG(front); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,36,80,0.3)'; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  grain(back, 0.2, 55); grain(near, 0.2, 56); grain(front, 0.2, 57);
  return (NKL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
let NKSPOTS = null;
function nookSpots() {
  if (!NKSPOTS) NKSPOTS = {
    back: grassSpots({ x0: 1150, x1: W + M, y0: 740, y1: 790 }, 24, [60, 120], 71, { depth: true, s: 0.85 }),
    front: grassSpots({ x0: 1500, x1: W + M, y0: 1090, y1: 1130 }, 12, [200, 300], 73, { s: 1.6, lean: -0.1 }).concat(grassSpots({ x0: 200, x1: 420, y0: 1090, y1: 1130 }, 8, [160, 240], 75, { s: 1.4, lean: 0.1 })),
  };
  return NKSPOTS;
}
// The nook for one frame. o: sleeper(g) (on the moss, under the front fronds; a moonlight rim at night unless
// moonRim false), actors(g), after(g); starsK, starsAppear, moonK, moonPhase, moonDrift, fireflies, ambient.
export function drawNook(g, t, c, mood = 'night', o = {}) {
  const L = nookLayers(mood), m = MD(L.mood), night = isNight(m), amb = o.ambient !== false, S = nookSpots(), wind = o.breeze ?? null, gm = grassMood(m);
  drawH(g, c, L.back);
  const moonAt = goodnightSky(g, t, c, L, m, o, NOOK.moon, 40);
  cam(g, c, 1);
  if (amb && night && NKREF.farm) windowGlow(g, t, NKREF.farm.window[0], NKREF.farm.window[1], 7, 1);
  if (amb && !night) homeBirds(g, t, 4, [1300, 300], 3);
  if (amb) mist(g, t, night ? 0.3 : 0.16, 720);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.back, t, gm, 1, wind);
  if (o.behind) o.behind(g);
  if (o.sleeper) sleeperIn(g, o.sleeper, m, o, moonAt || NOOK.moon, NOOK.tortoise);
  if (o.actors) o.actors(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.front, t, gm, 1, wind);
  if (amb) { if (night) { glowFlies(g, t, o.fireflies ?? 12, { x0: 200, x1: 1800, y0: 420, y1: 800 }, 81, 0.9); glowFlies(g, t, 5, { x0: 1100, x1: 1900, y0: 780, y1: 960 }, 83, 0.7); }
    else { sunMotes(g, t, 24, { x0: 800, x1: 1900, y0: 300, y1: 880 }, 7); glowFlies(g, t, 4, { x0: 300, x1: 1600, y0: 560, y1: 860 }, 85, 0.4); } }
  if (o.after) o.after(g);
}

// ================================================================ THE BURROW: the hare's home under the hedge (2x)
// A hedge bank across the frame, the hawthorn on top in blossom; in the bank a round doorway with roots arching over
// it and rootlets hanging, dark warm earth inside and a bed of dry grass; primroses and violets along its lip; to the
// right the bank slopes down to the meadow and the sky (the moon) beyond.
export const BURROW = {
  mouth: { x: 900, y: 716, rx: 190, ry: 150 },
  hare: { x: 905, y: 842, s: 0.78 },            // hare3 curled asleep inside (curl 1, sleep 1), facing LEFT: fills the lower half of the doorway
  walkIn: [[2040, 900], [1700, 892], [1400, 874], [1120, 856], [905, 842]],
  moon: [1600, 160],
};
const BREF = {};
function burrowFar(g, seed = 6100) {
  const r = rng(seed);
  const fc = farCountry(g, 900, W + M, seed, { y1: 560, y2: 628, bottom: 780, farms: [[1520, 0.36]], hedgeRows: [34] });
  BREF.farm = fc.farms[0];
  paintTree(g, 1820, 714, 0.46, seed + 2, { cols: SP.oak });
  const ed = []; for (let x = 900; x <= W + M + 40; x += 40) ed.push([x, 712 + 4 * Math.sin(x * 0.02)]);
  meadowGround(g, ed.concat([[W + M + 40, 820], [900, 820]]), seed + 3, { ytop: 712, count: 140, hatch: 1500, box: [900, 712, W + M, 820] });
  tallGrass(g, 1200, W + M, () => 716 + r.range(0, 30), 50, 200, seed + 4, { sc: 0.7, cols: SP.grass });
}
function burrowNear(g, seed = 6200) {
  const r = rng(seed), D = BURROW.mouth;
  const bankTop = (x) => x < 1300 ? 380 + 20 * Math.sin(x * 0.008) : lerp(380, 760, clamp((x - 1300) / 500)) + 20 * Math.sin(x * 0.008);
  const xEnd = 1820, bank = []; for (let x = -M - 40; x <= xEnd; x += 30) bank.push([x, bankTop(x)]);
  const bankSh = smooth(bank.concat([[xEnd + 120, 820], [xEnd, 880], [-M - 40, 900]]));
  hawthorn(g, -M - 40, 1600, (x) => bankTop(x) + 40, (x) => bankTop(x) - 380 + 70 * Math.sin(x * 0.005), seed + 1);
  wash(g, bankSh, { color: '#8a7052', opacity: 0.98, seed: seed + 2, layers: 12, under: '#c8b090' });
  g.save(); path(g, bankSh); g.clip(); g.filter = 'blur(24px)'; g.fillStyle = 'rgba(40,30,20,0.4)'; g.beginPath(); for (let x = -M; x < xEnd; x += 40) g.rect(x, bankTop(x) - 10, 44, 70); g.fill(); g.filter = 'none';
  brushW(g, bankSh, ['#7a6248', '#8a7052', '#6a5a40', '#6e8a48', '#7a9650', '#8aa058'], { seed: seed + 3, count: 260, width: [10, 34], len: [20, 100], alpha: [0.2, 0.42], base: 0.2 });
  hatch(g, bankSh, { color: INKC, count: 900, len: 10, width: 0.8, alpha: 0.25, seed: seed + 4, dir: () => -Math.PI / 2 + 0.2, curve: 0.4 });
  for (let k = 0; k < 900; k++) { const x = r.range(-M, xEnd), y = r.range(bankTop(x), 900); if (Math.hypot((x - D.x) / D.rx, (y - D.y) / D.ry) < 1.15) continue; g.fillStyle = rgba(r.pick(['#7a9a50', '#8aa860', '#6a8a46', '#9ab868']), 0.6); g.beginPath(); g.ellipse(x, y, r.range(3, 8), r.range(2, 5), 0, 0, TAU); g.fill(); }
  g.restore();
  ink(g, bank, { width: 1.2, alpha: 0.45, gaps: 1.4, seed: seed + 5 });
  for (let k = 0; k < 12; k++) { const x = r.range(-M, 1600); if (Math.abs(x - D.x) < D.rx * 1.4) continue; stone(g, x, r.range(bankTop(x) + 80, 860), r.range(14, 30), r.range(9, 18), r.pick(C.stone), seed + 40 + k, { lw: 1, inkA: 0.5 }); }
  for (const [fx, fy, L] of [[200, 820, 220], [1480, 800, 200], [60, 700, 160]]) fernClump(g, fx, fy, L, seed + fx, { n: 6 });
  for (let i = 0; i < 4; i++) foxglove(g, r.range(1560, 1760), r.range(800, 830), r.range(200, 280), seed + 60 + i);
  // the doorway: a round, snug hole framed by a curving lip of earth; warm and softly lit inside, a nest of hay and leaves
  const holeAt = (k) => smooth([[D.x - D.rx * 0.96 * k, D.y + 132], [D.x - D.rx * k, D.y + 30], [D.x - D.rx * 0.8 * k, D.y - D.ry * 0.62 * k], [D.x - D.rx * 0.2 * k, D.y - D.ry * k], [D.x + D.rx * 0.34 * k, D.y - D.ry * 0.95 * k], [D.x + D.rx * 0.84 * k, D.y - D.ry * 0.56 * k], [D.x + D.rx * 1.02 * k, D.y + 34], [D.x + D.rx * 0.96 * k, D.y + 134], [D.x, D.y + 140]]);
  const ring = holeAt(1.26);
  wash(g, ring, { color: '#9a7650', opacity: 0.9, seed: seed + 5, layers: 10, under: '#a88a64' });
  g.save(); g.filter = 'blur(10px)'; g.strokeStyle = 'rgba(240,214,166,0.55)'; g.lineWidth = 20; path(g, ring.filter(([, y]) => y < D.y - 10), false); g.stroke(); g.restore();
  hatch(g, ring, { color: '#4a3424', count: 160, len: 12, width: 0.9, alpha: 0.3, seed: seed + 7, dir: () => -Math.PI / 2 + 0.5, curve: 0.5 });
  const hole = holeAt(1);
  wash(g, hole, { color: '#4e3422', opacity: 1, seed: seed + 6, layers: 10 });
  g.save(); path(g, hole); g.clip();
  const hg = g.createRadialGradient(D.x, D.y + 80, 10, D.x, D.y + 40, D.rx * 1.15); hg.addColorStop(0, 'rgba(226,170,104,0.95)'); hg.addColorStop(0.55, 'rgba(160,108,62,0.6)'); hg.addColorStop(1, 'rgba(60,40,24,0)'); g.fillStyle = hg; g.fillRect(D.x - D.rx * 1.2, D.y - D.ry * 1.1, D.rx * 2.4, D.ry * 2 + 160);
  for (let k = 0; k < 9; k++) { const rr = D.rx * r.range(0.35, 0.85); ink(g, ellipse(D.x + 20, D.y + 70, rr, rr * 0.8, 24).filter(([, y]) => y < D.y + 40), { width: 0.9, alpha: 0.22, gaps: 1.4, seed: seed + 200 + k, color: '#3a2618' }); }
  for (let k = 0; k < 12; k++) { const x = D.x + r.range(-D.rx * 0.7, D.rx * 0.7), y = D.y - D.ry * 0.9 * Math.sqrt(Math.max(0, 1 - Math.pow((x - D.x) / D.rx, 2))), l = r.range(30, 70); penLine(g, [[x, y - 6], [x + r.gauss(0, 5), y + l * 0.5], [x + r.gauss(0, 9), y + l]], { color: '#8a6a4c', w: r.range(1, 2.2), alpha: 0.6, weight: (u) => 1 - u * 0.85 }); }
  for (let k = 0; k < 420; k++) { const x = D.x + r.range(-D.rx * 0.95, D.rx * 0.95), y = D.y + 132 - r.range(0, 64) * (1 - Math.pow(Math.abs(x - D.x) / D.rx, 2)); g.strokeStyle = rgba(r.pick(['#e2c27e', '#d0a864', '#ecd296', '#c09454']), 0.85); g.lineWidth = r.range(1, 2.2); const a = r.gauss(0, 0.8), l = r.range(14, 34); g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.quadraticCurveTo(x, y - 4, x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke(); }
  for (let k = 0; k < 26; k++) leaf(g, D.x + r.range(-D.rx * 0.85, D.rx * 0.85), D.y + 132 - r.range(0, 40), r.range(8, 12), r() * TAU, rgba(r.pick(['#c0864a', '#a8703c', '#d4a050', '#8a9a50']), 0.92), rgba('#5a3a20', 0.5));
  shadeEdge(g, hole, { color: '#2a1a10', alpha: 0.42, width: 44, dx: 0, dy: 8 });
  g.restore();
  ink(g, hole.filter(([, y]) => y < D.y + 100), { width: 1.2, alpha: 0.5, gaps: 1, seed: seed + 9 });
  const rim = hole.filter(([, y]) => y < D.y + 70);
  // soft root tendrils from the hawthorn curling down over the doorway: tapered, wavy, warm brown, catching a little light
  const tendril = (S, Cc, E, w0, amp, ph, sk) => {
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, v = 1 - u, bx = v * v * S[0] + 2 * u * v * Cc[0] + u * u * E[0], by = v * v * S[1] + 2 * u * v * Cc[1] + u * u * E[1];
      const tx = 2 * v * (Cc[0] - S[0]) + 2 * u * (E[0] - Cc[0]), ty = 2 * v * (Cc[1] - S[1]) + 2 * u * (E[1] - Cc[1]), d = Math.hypot(tx, ty) || 1, o2 = amp * Math.sin(u * Math.PI * 2.4 + ph) * (0.3 + 0.7 * u);
      pts.push([bx - ty / d * o2, by + tx / d * o2]); }
    wash(g, ribbon(pts, w0, 1.2), { color: '#a07a56', opacity: 0.97, seed: seed + sk, layers: 6, edge: 0.3 });
    ink(g, smooth(pts, false, 4), { width: 1, alpha: 0.6, gaps: 1.2, seed: seed + sk + 1 });
    g.save(); g.strokeStyle = 'rgba(244,222,180,0.6)'; g.lineWidth = Math.max(1.4, w0 * 0.26); g.lineCap = 'round'; path(g, smooth(pts.slice(0, 8), false, 4).map(([x, y]) => [x - w0 * 0.12, y - w0 * 0.22]), false); g.stroke(); g.restore();
    for (let q = 0; q < 3; q++) { const p = pts[3 + q * 3]; penLine(g, [p, [p[0] + r.gauss(0, 8), p[1] + r.range(10, 22)], [p[0] + r.gauss(0, 14), p[1] + r.range(20, 40)]], { color: '#6a5038', w: 1.2, alpha: 0.7, weight: (u) => 1 - u * 0.85 }); }
  };
  tendril([D.x - 70, D.y - D.ry * 1.6], [D.x - D.rx * 1.1, D.y - D.ry * 1.3], [D.x - D.rx * 1.12, D.y + 20], 20, 12, 0.4, 10);
  tendril([D.x + 50, D.y - D.ry * 1.65], [D.x + D.rx * 1.12, D.y - D.ry * 1.25], [D.x + D.rx * 1.16, D.y + 40], 22, 14, 1.8, 20);
  tendril([D.x - 30, D.y - D.ry * 1.5], [D.x + D.rx * 0.2, D.y - D.ry * 1.18], [D.x + D.rx * 0.58, D.y - D.ry * 0.62], 13, 8, 2.6, 30);
  tendril([D.x - D.rx * 0.45, D.y - D.ry * 1.5], [D.x - D.rx * 0.78, D.y - D.ry * 0.95], [D.x - D.rx * 0.62, D.y - D.ry * 0.42], 12, 7, 0.9, 40);
  tendril([D.x + D.rx * 1.7, D.y - D.ry * 1.3], [D.x + D.rx * 1.35, D.y - D.ry * 0.4], [D.x + D.rx * 1.5, D.y + 70], 13, 10, 1.3, 50);
  for (let k = 0; k < 220; k++) { const p = r.pick(rim); g.fillStyle = rgba(r.pick(['#7a9a50', '#8aa860', '#6a8a46', '#9ab868']), 0.75); g.beginPath(); g.ellipse(p[0] + r.gauss(0, 18), p[1] - r.range(30, 64), r.range(3, 8), r.range(2, 5), 0, 0, TAU); g.fill(); }
  // grass along the bank's top, tufts and ivy over its face, primroses tucked in
  for (let k = 0; k < 140; k++) { const x = r.range(-M, xEnd); grassFlicks(g, x, bankTop(x) + r.range(4, 16), r.range(18, 34), { seed: seed + 400 + k, n: 7, colors: SP.grass, inkA: 0.35 }); }
  for (let k = 0; k < 90; k++) { const x = r.range(-M, xEnd), y = r.range(bankTop(x) + 40, 860); if (Math.hypot((x - D.x) / D.rx, (y - D.y) / D.ry) < 1.3) continue; grassFlicks(g, x, y, r.range(12, 24), { seed: seed + 600 + k, n: 6, colors: SP.grass, inkA: 0.3 }); }
  for (let k = 0; k < 4; k++) { let ix = r.range(-M, 1500), iy = bankTop(ix) + 10; for (let q = 0; q < 26; q++) { ix += r.gauss(4, 8); iy += r.range(6, 14); if (iy > 860) break; leaf(g, ix, iy, r.range(9, 13), r() * TAU, rgba(r.pick(['#3e5a30', '#4a6a36', '#5a7a40']), 0.92), rgba('#2e4424', 0.5)); } }
  for (const [px, py] of [[260, 640], [420, 760], [1340, 700], [1500, 760], [120, 820]]) primroses(g, px, py, 1.2, seed + px);
  // the ground in front
  const gr = smooth([[-M - 40, 880], [800, 856], [1400, 850], [W + M + 40, 840], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  meadowGround(g, gr, seed + 11, { ytop: 840, count: 200, hatch: 2500 });
  const pth = smooth(BURROW.walkIn.map(([x, y]) => [x, y + 12]), false, 6); g.save(); g.filter = 'blur(8px)'; g.strokeStyle = 'rgba(214,196,150,0.55)'; g.lineWidth = 44; g.lineCap = 'round'; path(g, pth, false); g.stroke(); g.restore();
  starFlowers(g, 50, { x0: -M, x1: W + M, y0: 860, y1: 1000 }, seed + 12, 1.2);
  BREF.hole = hole;
}
function burrowFront(g, seed = 6300) {
  const r = rng(seed), D = BURROW.mouth;
  // the lip of the doorway: a soft hump of grass and moss over the sleeper's lower edge, primroses and violets on it
  const lip = smooth([[D.x - D.rx * 1.2, D.y + 170], [D.x - D.rx * 0.9, D.y + 136], [D.x - D.rx * 0.3, D.y + 146], [D.x + D.rx * 0.4, D.y + 142], [D.x + D.rx * 1.0, D.y + 132], [D.x + D.rx * 1.3, D.y + 170], [D.x, D.y + 184]]);
  wash(g, lip, { color: '#6e8e48', opacity: 0.98, seed, layers: 10, under: '#9ab468' });
  g.save(); path(g, lip); g.clip(); g.filter = 'blur(8px)'; g.fillStyle = 'rgba(40,60,30,0.4)'; g.fillRect(D.x - D.rx * 1.3, D.y + 150, D.rx * 2.6, 40); g.restore();
  for (let k = 0; k < 60; k++) grassFlicks(g, D.x + r.range(-D.rx * 1.1, D.rx * 1.1), D.y + 146 + r.range(-6, 10), r.range(16, 30), { seed: seed + k, n: 7, colors: SP.grass, inkA: 0.4 });
  for (const [dx, k] of [[-0.85, 0], [-0.35, 1], [0.5, 2], [0.95, 3]]) (k % 2 ? violets : primroses)(g, D.x + dx * D.rx, D.y + 150, 1.4, seed + 20 + k);
  ink(g, lip.filter(([, y]) => y < D.y + 160), { width: 1.1, alpha: 0.5, gaps: 1, seed: seed + 30 });
  for (const [fx, a, sd] of [[-60, -0.9, 1], [40, -1.15, 1], [1980, -2.25, -1]]) { frond(g, fx, 1130, r.range(360, 440), a, seed + fx, { bend: sd * 0.9 }); frond(g, fx + sd * 40, 1130, r.range(260, 320), a + sd * 0.3, seed + fx + 1, { bend: sd * 0.8 }); }
}
function burrowLight(g, m) {
  const D = BURROW.mouth;
  g.save(); g.globalCompositeOperation = 'screen';
  if (isNight(m)) { pool(g, D.x + 40, D.y - D.ry * 1.05, D.rx * 1.6, D.ry * 0.65, '#b4c0ec', 0.34); pool(g, D.x, D.y + 40, D.rx * 1.7, D.ry * 1.2, '#c49a70', 0.12); pool(g, 1600, 820, 600, 100, '#8890c0', 0.2); }
  else { pool(g, 1600, 760, 700, 150, '#ffc888', 0.35); pool(g, D.x + D.rx, D.y - 120, 300, 260, '#ffc070', 0.22); }
  g.restore();
}
const BL = {}; let BBASE = null;
export function burrowLayers(mood = 'night') {
  const m = MD(mood === 'night' ? 'night' : 'sunset');
  if (BL[m.name]) return BL[m.name];
  if (!BBASE) BBASE = { far: tm('burrow-far', () => hlayer((g) => burrowFar(g))), near: tm('burrow-near', () => hlayer((g) => burrowNear(g))), front: tm('burrow-front', () => hlayer((g) => burrowFront(g))) };
  const back = tm('burrow-sky', () => hlayer((g) => skyFor(g, m, { hz: 700, seed: 61, moon: BURROW.moon, sunX: 1700, sunY: 620, clouds: isNight(m) ? 2 : 7 })));
  const far = cloneC(BBASE.far), near = cloneC(BBASE.near), front = cloneC(BBASE.front);
  glazeFor(far, m, 62, { sun: [1700, 620] }); glazeFor(near, m, 63, { sun: [1700, 620] }); glazeFor(front, m, 64, { sun: [1700, 620] });
  hazeBand(far, m, 500, 780, 0.8);
  lightPass(near, (g) => burrowLight(g, m));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  if (isNight(m)) { const g = pageG(front); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,36,80,0.3)'; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  grain(back, 0.2, 65); grain(near, 0.2, 66); grain(front, 0.2, 67);
  return (BL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
let BSPOTS = null;
function burrowSpots() {
  if (!BSPOTS) BSPOTS = {
    back: grassSpots({ x0: 1500, x1: W + M, y0: 800, y1: 850 }, 22, [70, 130], 91, { depth: true, s: 0.9 }).concat(grassSpots({ x0: -M, x1: 500, y0: 860, y1: 900 }, 12, [80, 140], 93, { depth: true, s: 0.9 })),
    front: grassSpots({ x0: -M, x1: 220, y0: 1090, y1: 1130 }, 12, [200, 300], 95, { s: 1.6, lean: 0.12 }).concat(grassSpots({ x0: 1740, x1: W + M, y0: 1090, y1: 1130 }, 12, [200, 300], 97, { s: 1.6, lean: -0.1 })),
  };
  return BSPOTS;
}
// The burrow for one frame. o: sleeper(g) (inside the doorway, behind its lip of grass and flowers; a moonlight rim
// at night unless moonRim false), actors(g) (in front: walking in), after(g); starsK, starsAppear, moonK, moonPhase,
// moonDrift, fireflies, ambient.
export function drawBurrow(g, t, c, mood = 'night', o = {}) {
  const L = burrowLayers(mood), m = MD(L.mood), night = isNight(m), amb = o.ambient !== false, S = burrowSpots(), wind = o.breeze ?? null, gm = grassMood(m), D = BURROW.mouth;
  drawH(g, c, L.back);
  const moonAt = goodnightSky(g, t, c, L, m, o, BURROW.moon, 40);
  cam(g, c, 1);
  if (amb && night && BREF.farm) windowGlow(g, t, BREF.farm.window[0], BREF.farm.window[1], 7, 1);
  if (amb && !night) homeBirds(g, t, 4, [1500, 300], 5);
  if (amb) mist(g, t, night ? 0.3 : 0.16, 760);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.back, t, gm, 1, wind);
  if (o.behind) o.behind(g);
  // a soft warm glow inside the burrow, breathing (it is cosy in there)
  { const br = 0.92 + 0.08 * Math.sin(t * 0.5); g.save(); g.globalCompositeOperation = 'screen'; pool(g, D.x, D.y + 110, D.rx * 1.5, D.ry * 0.7, '#c08850', (night ? 0.16 : 0.1) * br);
    path(g, BREF.hole); g.clip(); pool(g, D.x, D.y + 60, D.rx * 1.2, D.ry * 1.0, '#d89e60', (night ? 0.62 : 0.32) * br); g.restore(); }
  if (o.sleeper) { g.save(); path(g, BREF.hole); g.clip(); sleeperIn(g, o.sleeper, m, { tint: night ? 'rgba(80,62,70,0.16)' : 'rgba(255,170,110,0.1)', ...o }, moonAt || BURROW.moon, BURROW.hare);
    g.globalCompositeOperation = 'screen'; pool(g, D.x - 20, D.y + 60, D.rx * 0.8, D.ry * 0.5, '#c89060', night ? 0.06 : 0.04); g.restore(); }
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (o.actors) o.actors(g);
  if (amb) swayGrass(g, S.front, t, gm, 1, wind);
  if (amb) { if (night) { glowFlies(g, t, o.fireflies ?? 12, { x0: 100, x1: 1850, y0: 380, y1: 820 }, 101, 0.9); glowFlies(g, t, 5, { x0: 1300, x1: 1900, y0: 800, y1: 960 }, 103, 0.7); }
    else { sunMotes(g, t, 24, { x0: 900, x1: 1900, y0: 300, y1: 880 }, 7); glowFlies(g, t, 3, { x0: 300, x1: 1600, y0: 560, y1: 860 }, 105, 0.4); } }
  if (o.after) o.after(g);
}
// the set-building helpers, for the other fables' sets (ant-and-grasshopper/scene.js builds on them)
export { atop, lightPass, glazeFor, hazeBand, cloneC, to8, maskOf, grain, pageG, pageT, castShadow, goodnightSky, sleeperIn, starFlowers, skyFor };
