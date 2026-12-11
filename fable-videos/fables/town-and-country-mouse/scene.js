// The Town Mouse and the Country Mouse: every set, painted in the Goodnight Fables' cosy pen-and-wash, told at MOUSE
// HEIGHT. The mice (cousins3, ~215 units tall, drawn facing LEFT) are the heroes and fill a good part of the frame; the
// world around them is enormous: wheat towers, cart wheels loom, table legs are tree trunks, the maid is only ever a
// skirt hem, apron, shoes and broom. Nothing is ever scary: the puppy and Marmalade are big but friendly.
//
// Usage: every set exports its SPOTS (const), a layers(mood) painter (heavy, cached per mood: call it in setup) and a
// draw(g, t, c, mood, o) for one frame (c = camera from view(cx, cy, z), as in the other fables). Hooks in o draw the
// actors in the right layer: behind(g) behind everything near, actors(g) in the main actor layer, after(g) on top, plus
// clip hooks for props that hold a mouse. layersFor(set, mood) paints any set; TIMING holds the paint times.
// Actor scales: MS = 0.8 outdoors (country, journey, town); 1.0 indoors close (burrow, table, hole); on the dining floor
// MS * DINING.k(y) (perspective). Captions sit at y > 842: every spot keeps faces above that line.
//
// 1. COUNTRY  countryLayers / drawCountry(g, t, c, mood, o)   moods: 'morning' | 'late' | 'evening' | 'night'
//    The oak burrow by the golden wheat: round green door in the roots, doorstep stone, a stream over pebbles in front,
//    wheat towering over the mice (real ears and awns; the front stalks sway in FRONT of the actors), barley, brambles
//    with blackberries, acorns. evening: blue sky, apricot band, crickets, the big moon rising over the wheat, first
//    stars; night: moon, stars, fireflies, the round window lit (the goodnight far-away shot).
//    o.door 0..1 (the round door swings open on its left hinge), o.puff 0..1 (a warm puff from the doorway), o.breeze,
//    o.crickets, o.fireflies, o.ambient=false, behind/actors/after.
//    COUNTRY: doorstep (welcome), doorway (in/out), meet, visitor (arrives from the right), berries (+ picking spot),
//    barley, window, moon, stream, groundAt(x), walkY(x) (the feet line, incl. the doorstep).
// 2. BURROW   burrowLayers / drawBurrow   moods: 'day' | 'night'
//    Root-lined walls, a pressed-flower picture, shelf of jars, the hazelnut lamp, the stump table with supper on a
//    green leaf (barley, two acorns, a blackberry), a walnut-shell bed with a thistledown coverlet in a niche under the
//    round window (night: moonlight through it, the acorn-cup nightlight).
//    o.lamp 0..1, o.nightlight 0..1, o.supper (false: no leaf of supper on the table), o.bed (actors(g) are drawn between the bed's back and its woven front).
//    BURROW: table, leaf, host (mirror her), guest, bed {x, y, s} (cousins3 curl + blanket at this root: the rig's own
//    coverlet covers her, the walnut's front rim over that), window, lamp, nightlight, bedView (goodnight close-up).
// 3. JOURNEY  journeyLayers / drawJourney   moods: 'day' (going) | 'arrival' (starlit, the town's lit windows) | 'return'
//    The farmer's cart (big spoked wheels turning, the horse off frame left) with the cabbage basket on its tail, on a
//    multiplane lane (far hills/town 0.05, fields 0.22, hedge 0.6, lane 1, verge 1.6 parallax) with a bumpety road.
//    o.dist (lane px travelled; default t * speed), o.dir (-1 mirrors: going home to the right), actors(g) INSIDE the
//    basket (between its back + cabbages and its wicker front, already moved by the bump).
//    JOURNEY: basket {x, y, rx, rim}, seats[2] (cousins3 ride: root = seat, paws on the rim), speed, bumpAt(d), tiltAt(d).
// 4. TOWN     townLayers / drawTown   moods: 'night' (arrival) | 'dawn' (goodbye on the step)
//    The grand house's foot from mouse level: ashlar wall, mossy plinth, the drainpipe, the crack at the foot they creep
//    through, the warm lit window high above, a street lamp, starlight; dawn: the cart waiting far down the lane.
//    o.window 0..1, o.cart, o.inCrack(g) (clipped inside the crack's dark: a mouse squeezing in), behind/actors/after.
//    TOWN: crack, creep, corner, hug[0] (nose to nose), window, lamp, cart, groundAt(x).
// 5. DINING   diningLayers / drawDining   moods: 'party' (candle and firelight) | 'goodnight' (low fire, cool, dim)
//    The grand dining room from the floor: polished boards in perspective (vanishing point 960,380), four carved turned
//    mahogany legs (near legs in FRONT of the actors), the lace hem of the cloth above, the fireplace on the left with
//    Marmalade's velvet cushion, wallpaper, dado and wainscot, the tall skirting with the mousehole, the door on the
//    right opening onto the warm hall. Ambient: flames, embers, firelight, dust motes, candle shimmer.
//    o.door 0..1 (opens: hall light spills across the boards), o.fire 0..1, o.hole(g, sill) (actors INSIDE the mousehole,
//    clipped, under its gnawed rim: peep with rimY = hole.y, passing sill as the peep's front so the paws rest on it), o.cat(g) (between the cushion's back and front),
//    o.cushion=false, o.maid {x, F, s, sweep, face} (drawMaid), o.grade=false (no night grade over actors),
//    behind/actors/after.
//    DINING: k(y) (depth scale: mice MS*k(y)), floorY, hole {x, y, w, h, s}, holeRun, cushion {x, y, s}, cat {x, y, s}
//    (marmalade3 hopUp 1 + curl at this root, cushion in cat space as _marm/anim), door, enter, skid (puppy3 at s 1.2),
//    run (the scurry to the hole), maid, legs, view.{hole, cushion, door}.
//    drawMaid(g, t, {x, F, s=2.4, sweep, face}): the maid prop (skirt hem, petticoat, apron, stockings, buckled shoes,
//    broom swishing with a dust puff each stroke; sweep = stroke cycles, default t * 0.9).
// 6. TABLE    tableLayers / drawTable   mood: 'party'
//    The feast at mouse height on the damask: a cheese wedge, a cake stand of iced cakes, grapes, the wobbly pink jelly
//    with a cherry, the cream jug, two silver candlesticks (flames flicker), crumbs, the far room in warm blur, and the
//    teacup to hide in. o.jelly 0..1 (wobble amplitude, default 0.12 shimmer), o.jellyT (its clock), o.cup(g, front)
//    (draw the mouse INSIDE the cup, calling front(g) between head and paws: the rim is over the body, the paws over
//    the rim), behind(g) (behind the jelly), actors/after. drawJelly(g, t, a) is exported for close-ups.
//    TABLE: s 1, walkY, cheese, cakes, grapes, jelly {x, y, h, rx}, jug, cup {x, y, rim, lip, rx}, candles, nibble,
//    feast[2], view.{cup, jelly}.
// 7. HOLE     holeLayers / drawHole   moods: 'party' (bright room through the arch) | 'night' (the goodbye by the stub)
//    Inside the mousehole: brick and lath, a beam, cobwebs, a matchbox bed with a hanky, a cotton-reel table with a
//    thimble cup and berries, a button, the flickering candle stub; through the arch the REAL dining room (magnified,
//    soft focus). o.outside(g) (actors seen through the arch, in DINING coordinates), o.grade=false, behind/actors/after.
//    HOLE: s 1, floorY, arch, out {cx, cy, z}, hug {x, y, s}, safe[2], bed, reel, stub, view.hug.
// 8. GOODNIGHT / FAR AWAY: drawDining(..., 'goodnight') with Marmalade curled on his cushion by the low fire, and
//    drawCountry(..., 'night') with the burrow's round window lit (or drawBurrow 'night' + bed for the close shot).
// GOODBYE: drawHole 'night' (as the script: "back in the mousehole ... hugged goodbye") or drawTown 'dawn' (the step,
// the cart waiting down the lane).
// Hero framings: COUNTRY.view.{door, berries, moon} (+ COUNTRY.pick), TOWN.view.{crack, hug}, JOURNEY.view.{basket, ride},
// DINING.view.*, TABLE.view.*, HOLE.view.*: pass to view(cx, cy, z); layers are painted at 2x so a 2x zoom stays crisp.
// Night grading: in the night moods (country evening/night, burrow night, town night, journey arrival, dining goodnight,
// hole night) the actor hooks are drawn through gradeActors(g, NIGHT_GRADE.*, fn): tinted to the night with warm rim light
// from the windows, lamps and nightlight. o.grade = false turns it off. The journey's cart-horse (hindquarters, a swishing
// tail, plodding hind legs) stands at the left edge under the shafts.
// Exported ambient helpers: crickets, glints, dustMotes, warmPuff, embers. Test page: fables/_tcmset/index.html.
import { W, H, rng, canvas, pool, smooth, ellipse, fluffy, rgba, shade, tint, mix, noise1, penLine, path, ink, hatch, clamp, lerp, shadeEdge, glaze } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { INK } from '../../engine/characters/kit.js';
import * as LM from '../lion-and-mouse/scene.js';
import * as FC from '../fox-and-crow/scene.js';
import * as TH from '../tortoise-and-hare/scene.js';

const { dwash: wash, brushW, stone, hlayer, drawH, paintSky, breeze, sunMotes, mist, flame, flicker, candleGlow, glowFlies, nightSky, roundTree, hillBand, hillLine } = LM;
const { bough, leafClump, leaf, paintDaySky, butterflies, bees, hedge, cottageFar } = FC;
const { atop, lightPass, glazeFor, hazeBand, cloneC, to8, maskOf, grain, castShadow } = TH;
export { view, RES, breeze, glowFlies, sunMotes, mist, softStars, drawMoon, flicker } from '../lion-and-mouse/scene.js';
export { butterflies, bees } from '../fox-and-crow/scene.js';
const RES = LM.RES;
const INKC = '#3a2c24';
const TAU = Math.PI * 2;
const MS = 0.8;            // the mice's story scale (cousins3 ~215 units -> ~172 px standing)

// ---------------------------------------------------------------- moods
export const MOODS = {
  morning: { ...TH.MOODS.morning, sun: [1640, 160], kind: 'day' },
  late: { name: 'late', kind: 'day', sky: ['#7ea2cc', '#c8d0cc', '#f8dca4'], cloud: '#fff4e0', cloudShade: '#c8b4a4', sun: [1700, 380], sunCol: '#fff4d0', glow: '#ffd890',
    haze: '#f4e2b8', hazeK: 0.26, shadow: '#5a5638', shadowA: 0.28, light: '#ffdc98', warm: 0.3 },
  // evening: a deep clear blue overhead, a warm apricot band low down, the big round moon rising (never mauve)
  evening: { name: 'evening', kind: 'evening', sky: ['#33467a', '#5d7aa6', '#e8c49a'], cloud: '#e8d4c0', cloudShade: '#6a7a9c', moon: [850, 420], glow: '#ffcf90',
    haze: '#9aa8b8', hazeK: 0.3, shadow: '#2c3a5a', shadowA: 0.3 },
  night: { ...LM.MOODS.night, kind: 'night', moon: [900, 300] },
  dawn: { name: 'dawn', kind: 'day', sky: ['#8eaed4', '#e6dcd0', '#fcdcaa'], cloud: '#fff2e2', cloudShade: '#d0b8ac', sun: [1760, 600], sunCol: '#fff6dc', glow: '#ffdca0',
    haze: '#f4e6d2', hazeK: 0.3, shadow: '#5a5a5a', shadowA: 0.24, light: '#ffe2b0', warm: 0.26 },
  // interiors
  day: { name: 'day', kind: 'in' }, party: { name: 'party', kind: 'in' }, goodnight: { name: 'goodnight', kind: 'in' },
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.morning);
const isNight = (m) => m.kind === 'night';
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };
const pageTr = (x0 = -M, y0 = -MY, res = RES) => (g) => g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
const BIG = (g, f) => { g.fillStyle = f; g.fillRect(-8000, -2000, 24000, 5000); };
// the mood glaze for an outdoor layer: morning / late / dawn = the tortoise-and-hare day glaze (dawn as morning);
// evening = a clear blue dusk with the warmth kept low and near the moon (blue-green shadows, never mauve);
// night = the cool blue-grey with green in it
// Glaze a layer as if it were opaque, then give it back its own alpha: blend modes on soft, nearly transparent edges
// would otherwise paint the glaze colour itself into the fringe (a pale halo round every prop against the sky).
function opaqueGlaze(c, fn) {
  const g = c.getContext('2d'), w = c.width, h = c.height; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const id = g.getImageData(0, 0, w, h), d = id.data, n = w * h, A = new Uint8Array(n); for (let i = 0; i < n; i++) { A[i] = d[4 * i + 3]; d[4 * i + 3] = 255; } g.putImageData(id, 0, 0); g.restore();
  fn(c);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const id2 = g.getImageData(0, 0, w, h), d2 = id2.data; for (let i = 0; i < n; i++) d2[4 * i + 3] = A[i]; g.putImageData(id2, 0, 0); g.restore();
}
function glazeOut(c, m, seed, T) { opaqueGlaze(c, (cc) => glazeOut0(cc, m, seed, T)); }
function glazeOut0(c, m, seed, T) {
  if (m.kind === 'evening') {
    atop(c, 'multiply', 0.92, (g) => { const lg = g.createLinearGradient(0, -MY, 0, H + MY); lg.addColorStop(0, '#5a74a4'); lg.addColorStop(0.55, '#7a90b0'); lg.addColorStop(1, '#8e98a0'); BIG(g, lg); }, T);
    atop(c, 'soft-light', 0.4, (g) => { const rg = g.createRadialGradient(m.moon[0], 640, 60, m.moon[0], 640, 1500); rg.addColorStop(0, '#ffd8a0'); rg.addColorStop(0.5, '#c8b8a0'); rg.addColorStop(1, '#40507a'); BIG(g, rg); }, T);
    return;
  }
  const mm = m.name === 'dawn' ? { ...m, name: 'morning' } : m;
  glazeFor(c, mm, seed, T ? { T } : {});
}
function skyOut(g, m, o = {}) {
  if (m.kind === 'night') return paintSky(g, 'night', { moon: o.moon || m.moon, clouds: 3, ...o });
  if (m.kind === 'evening') {
    paintSky(g, { ...m, name: 'evening-sky' }, { moon: m.moon, clouds: 3, ...o });
    const hz = o.hz ?? 640, hg = g.createLinearGradient(0, hz - 380, 0, hz + 40); hg.addColorStop(0, 'rgba(240,190,140,0)'); hg.addColorStop(0.7, 'rgba(244,196,140,0.45)'); hg.addColorStop(1, 'rgba(250,214,160,0.7)');
    g.fillStyle = hg; g.fillRect(-M - 20, hz - 380, LW + 40, 440); pool(g, m.moon[0], m.moon[1] + 80, 700, 320, '#ffe0b0', 0.22);
    return;
  }
  paintDaySky(g, m, { clouds: 5, sunX: o.sunX ?? m.sun[0], sunY: o.sunY ?? m.sun[1], ...o });
}
function spriteOf(box, fn) {
  const [x0, y0, x1, y1] = box, c = canvas((x1 - x0) * RES, (y1 - y0) * RES, false), g = c.getContext('2d');
  g.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES); fn(g); return { c, x0, y0, w: x1 - x0, h: y1 - y0 };
}
const spriteT = (S) => pageTr(S.x0, S.y0);
const drawS = (g, S, a = 1) => { if (!S) return; const k = g.globalAlpha; g.globalAlpha = k * a; g.drawImage(S.c, S.x0, S.y0, S.w, S.h); g.globalAlpha = k; };
function drawSway(g, S, bx, by, a = 0) { g.save(); g.translate(bx, by); g.rotate(a); g.translate(-bx, -by); g.drawImage(S.c, S.x0, S.y0, S.w, S.h); g.restore(); }
const swayA = (t, ph, k = 1, wind = null) => k * (0.01 * Math.sin(t * 0.9 + ph) + 0.005 * Math.sin(t * 2.1 + ph * 1.7) + 0.02 * ((wind ?? breeze(t)) - 0.35));
function finish(L, keys = ['back', 'near', 'front']) { for (const k of keys) if (L[k]) { grain(L[k], 0.2, 5 + k.length); L[k] = to8(L[k]); } return L; }
const rect = (x0, y0, x1, y1) => LM.rect(x0, y0, x1, y1);
// an opaque prop: a solid base fill (nothing shows through), then the broken wash for texture
function solid(g, sh, col, seed, o = {}) { g.fillStyle = o.base || col; path(g, sh); g.fill(); wash(g, sh, { color: col, opacity: o.opacity ?? 0.9, seed, layers: o.layers ?? 10, edge: o.edge ?? 0.3, bleed: 0.01 }); }
// densify a short polygon (so the pen's smoothing never bows a straight edge)
function dense(pts, closed = true, n = 10) { if (pts.length > 8) return pts; const out = []; const m = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } if (!closed) out.push(pts[pts.length - 1]); return out; }
const outline = (g, sh, o = {}) => penLine(g, dense(sh, !o.open), { closed: o.open ? false : true, color: INK, w: o.w ?? 2, alpha: o.a ?? 0.7, seed: o.seed ?? 3, wobble: 0.4 });
// a glow (additive) and a soft dark (multiply), both cheap
const glow = (g, x, y, rx, ry, col, a) => { g.save(); g.globalCompositeOperation = 'lighter'; pool(g, x, y, rx, ry, col, a); g.restore(); };
const dark = (g, x, y, rx, ry, col, a) => { g.save(); g.globalCompositeOperation = 'multiply'; pool(g, x, y, rx, ry, col, a); g.restore(); };
// night-grade the ACTORS (the rigs are painted in daylight): draw them on a scratch canvas with the same transform,
// tint them toward the night colour (source-atop: only where they are), add warm or cool light from nearby sources,
// then lay them on the frame. spec: { tint: 'rgba(...)', lights: [[x, y, r, '#hex', a], ...] } (world coords)
let GRC = null;
export function gradeActors(g, spec, fn) {
  if (!spec) { fn(g); return; }
  const cv = g.canvas; if (!GRC || GRC.width !== cv.width || GRC.height !== cv.height) GRC = canvas(cv.width, cv.height, false);
  const og = GRC.getContext('2d'); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, GRC.width, GRC.height); og.setTransform(g.getTransform());
  fn(og);
  og.save(); og.globalCompositeOperation = 'source-atop'; og.fillStyle = spec.tint; og.fillRect(-6000, -4000, 14000, 10000);
  for (const [x, y, r, col, a] of spec.lights || []) { const rg = og.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, rgba(col, a)); rg.addColorStop(0.5, rgba(col, a * 0.45)); rg.addColorStop(1, rgba(col, 0)); og.fillStyle = rg; og.fillRect(x - r, y - r, 2 * r, 2 * r); }
  og.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(GRC, 0, 0); g.restore();
}
export const NIGHT_GRADE = {
  country_evening: { tint: 'rgba(46,64,112,0.30)', lights: [[628, 604, 560, '#ffb060', 0.32], [850, 420, 900, '#e4e8ff', 0.10]] },
  country_night: { tint: 'rgba(22,34,78,0.46)', lights: [[628, 604, 520, '#ffb060', 0.38], [400, 680, 360, '#ffb060', 0.2], [900, 300, 1100, '#c8d4ff', 0.12]] },
  town_night: { tint: 'rgba(22,34,78,0.42)', lights: [[440, 200, 820, '#ffb860', 0.3], [1730, 420, 700, '#ffc870', 0.34], [760, 740, 240, '#ffb060', 0.3]] },
  journey_arrival: { tint: 'rgba(22,34,78,0.40)', lights: [[1500, 480, 900, '#ffb860', 0.24], [1500, 170, 700, '#d0dcff', 0.08]] },
  burrow_night: { tint: 'rgba(70,40,22,0.22)', lights: [[1318, 590, 520, '#ffb868', 0.34], [1630, 536, 420, '#b8ccf4', 0.12]] },
};
function vGrad(g, x0, y0, x1, y1, stops) { const lg = g.createLinearGradient(x0, y0, x1, y1); for (const [u, c] of stops) lg.addColorStop(u, c); return lg; }

// ================================================================ SHARED PAINTERS
// Bark on a ROUND trunk (after the ant-and-grasshopper oak): dark to both edges with a lit band right of centre,
// broken ridge-plates crowding toward the edges, cross-cracks, lichen, moss low down and on the shaded side.
function barkRound(g, sh, box, seed, o = {}) {
  const r = rng(seed), bark = o.bark || '#8a7a64', [xL, xR] = o.cyl, cx = (xL + xR) / 2, R = (xR - xL) / 2, eye = o.eye ?? 780;
  const X = (u) => cx + R * Math.sin((u - 0.5) * Math.PI);
  solid(g, sh, bark, seed, { base: shade(bark, 0.1) });
  brushW(g, sh, [bark, shade(bark, 0.15), tint(bark, 0.2), '#7a7466', '#958670'], { seed: seed + 1, count: 140, width: [16, 46], len: [120, 380], alpha: [0.12, 0.26], base: 0.2, angle: () => -Math.PI / 2 + r.gauss(0, 0.05) });
  g.save(); path(g, sh); g.clip();
  { const lg = g.createLinearGradient(xL, 0, xR, 0); for (const [u, a] of [[0, 0.7], [0.12, 0.5], [0.3, 0.2], [0.5, 0.04], [0.64, 0], [0.8, 0.14], [0.92, 0.42], [1, 0.62]]) lg.addColorStop(u, `rgba(36,26,18,${a})`);
    g.fillStyle = lg; g.fillRect(box[0] - 100, box[1] - 100, box[2] - box[0] + 200, box[3] - box[1] + 200); }
  const cols = o.ridges ?? 40;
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
  for (let k = 0; k < 30; k++) { const u = r.range(0.04, 0.96), w = r.range(0.015, 0.04), y = r.range(box[1], box[3] - 20), pts = [];
    for (let i = 0; i <= 6; i++) { const uu = u - w / 2 + w * i / 6; pts.push([X(uu), y + (y - eye) * 0.06 * (1 - Math.cos((uu - 0.5) * Math.PI))]); }
    ink(g, pts, { width: 0.9, alpha: 0.3, gaps: 0.8, seed: seed + 900 + k, color: INKC }); }
  for (let k = 0; k < 20; k++) { const u = r.range(0.08, 0.95), x = X(u), y = r.range(box[1] + 40, box[3] - 60), rr = r.range(8, 20) * (0.4 + 0.6 * Math.cos((u - 0.5) * Math.PI)), col = r.pick(['#a8b490', '#b4bc98', '#9aa884']);
    for (let q = 0; q < 12; q++) { g.fillStyle = rgba(col, r.range(0.3, 0.55)); g.beginPath(); g.ellipse(x + r.gauss(0, rr * 0.6), y + r.gauss(0, rr * 0.5), r.range(2, rr * 0.5), r.range(1.5, rr * 0.35), r() * 3, 0, TAU); g.fill(); } }
  for (let k = 0; k < (o.moss ?? 24); k++) { const low = k % 2 === 0, u = low ? r.range(0.05, 0.75) : r.range(0.02, 0.3), y = low ? r.range(box[3] - 220, box[3] - 20) : r.range(box[1] + 100, box[3] - 100);
    mossPatch(g, X(u), y, r.range(24, 60) * (0.5 + 0.5 * Math.cos((u - 0.5) * Math.PI)), r.range(14, 30), seed + 700 + k); }
  g.restore();
}
function mossPatch(g, x, y, rx, ry, seed) {
  const r = rng(seed);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d, top = (y - py) / ry;
    g.fillStyle = rgba(top > 0.2 ? r.pick(['#9ab060', '#a8bc6c', '#8aa458']) : r.pick(['#6a8a3c', '#5a7a34', '#7a9a48']), r.range(0.55, 0.85)); g.beginPath(); g.ellipse(px, py, r.range(4, 9), r.range(3, 6), r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 8; i++) { g.fillStyle = rgba('#c4d488', 0.7); g.beginPath(); g.arc(x + r.gauss(0, rx * 0.4), y - ry * r.range(0.3, 0.8), r.range(1.5, 3), 0, TAU); g.fill(); }
}
// a curved centre line: up from (x, y), h long, leaning, bending over at the top (arch rad at the tip, + to the right)
function stemLine(x, y, h, lean, arch, n = 16) {
  let px = x, py = y; const pts = [[x, y]];
  for (let i = 1; i <= n; i++) { const u = i / n, a = -Math.PI / 2 + lean + arch * u * u; px += Math.cos(a) * h / n; py += Math.sin(a) * h / n; pts.push([px, py]); }
  return pts;
}
function ribbonF(line, wf) {
  const L = [], R = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = wf(i / (line.length - 1)) / 2; L.push([line[i][0] - dy * w, line[i][1] + dx * w]); R.push([line[i][0] + dy * w, line[i][1] - dx * w]);
  }
  return { sh: L.concat(R.slice().reverse()), L, R };
}
const WHEAT = { stalk: ['#d8b866', '#cca85a', '#e2c47a', '#c49c50'], ear: ['#e4b85a', '#d8a84a', '#ecc670', '#d09c44'], leaf: ['#c8b06a', '#b8a460', '#a8a058', '#d0bc78'] };
// one wheat stalk: a straw stem with knots, a long ribbon leaf or two, and a real ear (plump grains in two staggered
// rows, short awns) nodding at the top. h = the stalk's height, s = the ear's scale (1: a ~70 px ear). o.haze 0..1
function wheatStalk(g, x, y, h, lean, arch, s, seed, o = {}) {
  const r = rng(seed), hz = o.haze || 0, hc = o.hazeCol || '#e8e0c8', col = (c) => mix(c, hc, hz), line = stemLine(x, y, h, lean, arch, 14), w = Math.max(1.2, 5.5 * s);
  const { sh, R } = ribbonF(line, (u) => w * (1 - u * 0.35));
  g.fillStyle = col(r.pick(WHEAT.stalk)); path(g, sh); g.fill();
  if (hz < 0.6) { g.strokeStyle = rgba(col('#fff2c8'), 0.5); g.lineWidth = w * 0.3; path(g, line, false); g.stroke(); penLine(g, R, { w: Math.max(0.6, 1.1 * s), alpha: 0.55 * (1 - hz), color: INKC, seed }); }
  for (let k = 1; k < 3; k++) { const p = line[Math.round(k * 4)]; g.fillStyle = rgba(col('#a88a44'), 0.8); g.beginPath(); g.ellipse(p[0], p[1], w * 0.75, w * 0.35, 0, 0, TAU); g.fill(); }
  // leaves: long thin ribbons off the lower stem, curving out and drooping
  for (let k = 0; k < (o.leaves ?? 2); k++) {
    const p = line[3 + k * 3], side = r() < 0.5 ? -1 : 1, L = h * r.range(0.25, 0.4), pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([p[0] + side * L * Math.sin(u * 1.4) * 0.8, p[1] - L * 0.55 * Math.sin(u * 2.2) + L * 0.2 * u * u]); }
    const lf = ribbonF(pts, (u) => w * 1.6 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08)));
    g.fillStyle = col(r.pick(WHEAT.leaf)); path(g, lf.sh); g.fill();
    if (hz < 0.6) penLine(g, lf.R, { w: 0.8 * Math.max(0.6, s), alpha: 0.45 * (1 - hz), color: INKC, seed: seed + k });
  }
  // the ear: along the last part of the line's direction
  const tp = line[line.length - 1], pp = line[line.length - 3], a = Math.atan2(tp[1] - pp[1], tp[0] - pp[0]), L = 74 * s, n = 9;
  g.save(); g.translate(tp[0], tp[1]); g.rotate(a);
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
    const u = (i + (sd > 0 ? 0.5 : 0)) / n, gx = u * L, gy = sd * 5.5 * s * Math.sin(Math.PI * (0.25 + 0.6 * u)), rx = 6.5 * s * (1 - u * 0.35), ry = 4.4 * s * (1 - u * 0.3), ga = sd * 0.5;
    const c0 = col(r.pick(WHEAT.ear));
    // the awn: a short whisker out of each grain
    g.strokeStyle = rgba(col('#b89448'), 0.75 * (1 - hz * 0.5)); g.lineWidth = Math.max(0.5, 0.8 * s); g.beginPath(); g.moveTo(gx + rx * 0.6, gy + sd * ry * 0.4); g.lineTo(gx + rx + 18 * s, gy + sd * (ry + 9 * s)); g.stroke();
    g.fillStyle = c0; g.beginPath(); g.ellipse(gx, gy, rx, ry, ga, 0, TAU); g.fill();
    g.fillStyle = rgba(col('#fff0c0'), 0.55); g.beginPath(); g.ellipse(gx - rx * 0.15, gy - ry * 0.3, rx * 0.5, ry * 0.35, ga, 0, TAU); g.fill();
    if (hz < 0.5) { g.strokeStyle = rgba(INKC, 0.45 * (1 - hz)); g.lineWidth = Math.max(0.5, 0.75 * s); g.beginPath(); g.ellipse(gx, gy, rx, ry, ga, 0.3, Math.PI + 0.6); g.stroke(); }
  }
  g.restore();
  return { tip: tp, line };
}
// a barley stalk: a slimmer stem, the ear nodding right over, with LONG awns (the bearded look)
function barleyStalk(g, x, y, h, lean, seed, s = 1) {
  const r = rng(seed), line = stemLine(x, y, h, lean, 0.75 + r.gauss(0, 0.12), 16), w = 4.5 * s;
  const { sh, R } = ribbonF(line, (u) => w * (1 - u * 0.4));
  g.fillStyle = r.pick(['#c8c070', '#b8b468', '#d0c47a']); path(g, sh); g.fill(); penLine(g, R, { w: 1, alpha: 0.5, color: INKC, seed });
  { const p = line[4], L = h * 0.35, pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([p[0] - L * Math.sin(u * 1.3) * 0.7, p[1] - L * 0.5 * Math.sin(u * 2) + L * 0.25 * u * u]); }
    const lf = ribbonF(pts, (u) => w * 1.7 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08))); g.fillStyle = '#a8b060'; path(g, lf.sh); g.fill(); penLine(g, lf.R, { w: 0.8, alpha: 0.4, color: INKC }); }
  const tp = line[line.length - 1], pp = line[line.length - 3], a = Math.atan2(tp[1] - pp[1], tp[0] - pp[0]), L = 80 * s, n = 10;
  g.save(); g.translate(tp[0], tp[1]); g.rotate(a);
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
    const u = (i + (sd > 0 ? 0.5 : 0)) / n, gx = u * L, gy = sd * 4 * s, rx = 6 * s * (1 - u * 0.3), ry = 3.8 * s;
    g.strokeStyle = rgba('#c8b870', 0.8); g.lineWidth = 0.8 * s; g.beginPath(); g.moveTo(gx, gy); g.quadraticCurveTo(gx + 30 * s, gy + sd * 14 * s, gx + 64 * s, gy + sd * 30 * s + 10 * s); g.stroke();
    g.fillStyle = r.pick(['#e0d088', '#d4c27a', '#e8d898']); g.beginPath(); g.ellipse(gx, gy, rx, ry, sd * 0.4, 0, TAU); g.fill();
    g.strokeStyle = rgba(INKC, 0.4); g.lineWidth = 0.7 * s; g.beginPath(); g.ellipse(gx, gy, rx, ry, sd * 0.4, 0.3, 3.6); g.stroke();
  }
  g.restore();
}
// an acorn (lying or standing), s 1 = ~44 px long; o.cap false: a bare nut
function acorn(g, x, y, s, a, seed, o = {}) {
  const r = rng(seed);
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  const nut = smooth([[-15, -2], [-14, 14], [-6, 26], [0, 30], [6, 26], [14, 14], [15, -2]]);
  solid(g, nut, r.pick(['#b8863e', '#a8762e', '#c89448', '#9a8a3a']), seed, { layers: 6 });
  g.save(); path(g, nut); g.clip(); pool(g, 6, 16, 10, 14, '#4a2e14', 0.35); pool(g, -6, 8, 5, 10, '#fff0c8', 0.55); g.restore();
  outline(g, nut, { w: 1.4, a: 0.7 });
  if (o.cap !== false) {
    const cap = smooth([[-18, 2], [-17, -8], [-8, -14], [8, -14], [17, -8], [18, 2], [0, 5]]);
    solid(g, cap, '#8a6a42', seed + 1, { layers: 5 });
    g.save(); path(g, cap); g.clip(); g.strokeStyle = rgba('#4a3220', 0.55); g.lineWidth = 1;
    for (let i = -18; i < 20; i += 5) for (let j = -14; j < 4; j += 5) { g.beginPath(); g.arc(i + (j % 2) * 2.5, j, 2.2, 0, Math.PI); g.stroke(); } g.restore();
    outline(g, cap, { w: 1.4, a: 0.75 });
    penLine(g, [[0, -14], [1, -20], [4, -23]], { w: 2.2, alpha: 0.8, color: '#5a4228' });
  }
  g.restore();
}
// a blackberry: a cluster of glossy drupelets (ripe: black-plum; unripe: red); r ~ radius
function berry(g, x, y, R, seed, ripe = 1) {
  const r = rng(seed), base = ripe > 0.5 ? '#3a1e2c' : ripe > 0.2 ? '#a8342e' : '#c86848';
  g.fillStyle = shade(base, 0.2); g.beginPath(); g.ellipse(x, y, R, R * 1.1, 0, 0, TAU); g.fill();
  for (let i = 0; i < 16; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.7, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 1.1, rr = R * 0.36;
    g.fillStyle = mix(base, '#000000', r.range(0, 0.2)); g.beginPath(); g.arc(px, py, rr, 0, TAU); g.fill();
    g.fillStyle = rgba('#ffffff', ripe > 0.5 ? 0.55 : 0.4); g.beginPath(); g.arc(px - rr * 0.35, py - rr * 0.35, rr * 0.28, 0, TAU); g.fill(); }
  g.strokeStyle = rgba(INKC, 0.5); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, R * 1.02, R * 1.12, 0, 0, TAU); g.stroke();
  g.fillStyle = '#5a7a3a'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.5, y - R * 1.05 + Math.sin(a) * 3, R * 0.35, R * 0.12, a, 0, TAU); g.fill(); }
}
// a serrated bramble leaf (s 1 ~ 60 px long) at (x, y) pointing along a
function brambleLeaf(g, x, y, s, a, seed, col) {
  const r = rng(seed); g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, th = u * TAU, rr = 1 + 0.07 * (i % 2); pts.push([30 + Math.cos(th) * 30 * rr, Math.sin(th) * 19 * rr * (Math.cos(th) > 0 ? 0.8 : 1)]); }
  const c = col || r.pick(['#4e7a3a', '#5a8642', '#466e34', '#62884a']);
  solid(g, pts, c, seed, { layers: 6, base: shade(c, 0.05) });
  g.save(); path(g, pts); g.clip(); pool(g, 36, 10, 30, 12, shade(c, 0.4), 0.35); pool(g, 26, -8, 18, 7, tint(c, 0.4), 0.3); g.restore();
  g.strokeStyle = rgba(shade(c, 0.45), 0.6); g.lineWidth = 1.1 / s; g.beginPath(); g.moveTo(0, 0); g.lineTo(58, 0); for (let q = 1; q < 5; q++) { g.moveTo(q * 11, 0); g.lineTo(q * 11 + 9, -12); g.moveTo(q * 11, 0); g.lineTo(q * 11 + 9, 12); } g.stroke();
  outline(g, pts, { w: 1 / s, a: 0.55 });
  g.restore();
}
// a bramble: arching thorny canes with leaves, flowers and clusters of berries; returns the ripe berries' positions
function bramble(g, x0, x1, gy, top, seed, o = {}) {
  const r = rng(seed), out = [];
  const canes = [];
  for (let k = 0; k < (o.canes ?? 6); k++) { const bx = r.range(x0, x1), h = r.range(gy - top - 60, gy - top + 40), dir = r() < 0.5 ? -1 : 1, span = r.range(160, 320) * dir;
    canes.push(smooth([[bx, gy + 6], [bx + span * 0.15, gy - h * 0.7], [bx + span * 0.45, gy - h], [bx + span * 0.8, gy - h * 0.8], [bx + span, gy - h * 0.35]], false, 6)); }
  for (const cn of canes) {
    penLine(g, cn, { w: 7, alpha: 0.95, color: '#7a4a3a', weight: (u) => 1 - u * 0.6 }); penLine(g, cn.map(([x, y]) => [x - 1.5, y - 1.5]), { w: 2, alpha: 0.5, color: '#c8907a', weight: (u) => 1 - u * 0.6 });
    for (let i = 3; i < cn.length - 1; i += 3) { const [px, py] = cn[i]; g.strokeStyle = rgba('#5a2e24', 0.8); g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px + r.gauss(0, 4), py - 6); g.stroke(); }
    for (let i = 4; i < cn.length; i += 4) { const [px, py] = cn[i], a = r.range(-Math.PI, 0) + r.gauss(0, 0.4); for (const da of [-0.7, 0, 0.7]) brambleLeaf(g, px, py, r.range(0.75, 1.05), a + da, seed + i * 7 + Math.round(da * 5)); }
  }
  for (const cn of canes) for (let i = 6; i < cn.length; i += 6) { const [px, py] = cn[i];
    if (r() < 0.25) { for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.fillStyle = 'rgba(252,244,246,0.95)'; g.beginPath(); g.ellipse(px + Math.cos(a) * 8, py + Math.sin(a) * 8, 7, 5, a, 0, TAU); g.fill(); } g.fillStyle = '#e8d070'; g.beginPath(); g.arc(px, py, 3, 0, TAU); g.fill(); continue; }
    for (let q = 0; q < 3; q++) { const bx = px + r.gauss(0, 18), by = py + 18 + r.range(0, 30), ripe = r() < 0.75 ? 1 : r() < 0.5 ? 0.3 : 0.1;
      penLine(g, [[px, py], [bx, by - 12]], { w: 1.4, alpha: 0.7, color: '#5a6a34' }); berry(g, bx, by, ripe > 0.5 ? 13 : 9, seed + i * 11 + q, ripe); if (ripe > 0.5) out.push([bx, by]); } }
  return out;
}
// a tuft of grass blades (inked), from (x, y), h tall
function bladeTuft(g, x, y, h, seed, cols = ['#5e7a3e', '#6e8a46', '#7a9a4e', '#4e6a34']) {
  const r = rng(seed);
  for (let i = 0; i < 9; i++) { const lean = r.gauss(0, 0.35), hh = h * r.range(0.5, 1), line = stemLine(x + r.gauss(0, h * 0.12), y, hh, lean, lean * 0.8, 8), { sh, R } = ribbonF(line, (u) => h * 0.09 * (1 - u));
    g.fillStyle = r.pick(cols); path(g, sh); g.fill(); penLine(g, R, { w: 0.9, alpha: 0.5, color: INKC, seed: seed + i }); }
}
// a little pebble beach / stones on the bank
function pebbles(g, n, area, seed, s = 1, cols = ['#c8bca8', '#b4aca0', '#d4c8b0', '#a8a4a4', '#bcb098']) {
  const r = rng(seed); for (let i = 0; i < n; i++) { const x = r.range(area.x0, area.x1), y = r.range(area.y0, area.y1), k = s * (0.6 + (y - area.y0) / ((area.y1 - area.y0) || 1) * 0.8);
    stone(g, x, y, r.range(16, 40) * k, r.range(9, 18) * k, r.pick(cols), seed + i, { lw: 0.9, inkA: 0.5 }); }
}
// a wood-grain plank wash in a shape: grain lines along direction a (rad), a few knots; col
function woodGrain(g, sh, box, col, seed, o = {}) {
  const r = rng(seed), a = o.a ?? 0, [x0, y0, x1, y1] = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0);
  solid(g, sh, col, seed, { base: o.base, layers: 8 });
  g.save(); path(g, sh); g.clip(); g.translate(cx, cy); g.rotate(a);
  for (let i = 0; i < (o.n ?? 26); i++) { const v = r.range(-L / 2, L / 2), pts = []; for (let u = -L / 2; u <= L / 2; u += L / 20) pts.push([u, v + Math.sin(u * 0.01 + i) * 4 + noise1(u * 0.004 + i, seed) * 10]);
    g.strokeStyle = rgba(r() < 0.5 ? shade(col, 0.35) : tint(col, 0.25), r.range(0.15, 0.35)); g.lineWidth = r.range(0.8, 2.2); path(g, pts, false); g.stroke(); }
  for (let k = 0; k < (o.knots ?? 2); k++) { const kx = r.range(-L * 0.3, L * 0.3), ky = r.range(-20, 20); for (let q = 0; q < 4; q++) { g.strokeStyle = rgba(shade(col, 0.4), 0.4); g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, 6 + q * 6, 3 + q * 3, 0, 0, TAU); g.stroke(); } }
  g.restore();
}
// a cylinder's round shading inside a shape spanning [xL, xR]: dark edges, a lit band (lit at u ~ 0.65)
function roundShade(g, sh, xL, xR, k = 1, litU = 0.64, litCol = '255,244,220') {
  g.save(); path(g, sh); g.clip();
  const lg = g.createLinearGradient(xL, 0, xR, 0); for (const [u, a] of [[0, 0.55], [0.18, 0.28], [0.4, 0.06], [litU, 0], [0.86, 0.22], [1, 0.5]]) lg.addColorStop(u, `rgba(40,24,14,${a * k})`);
  g.fillStyle = lg; g.fillRect(xL - 10, -4000, xR - xL + 20, 9000);
  const lb = g.createLinearGradient(xL, 0, xR, 0); lb.addColorStop(clamp(litU - 0.12), `rgba(${litCol},0)`); lb.addColorStop(litU, `rgba(${litCol},${0.35 * k})`); lb.addColorStop(clamp(litU + 0.1), `rgba(${litCol},0)`);
  g.globalCompositeOperation = 'screen'; g.fillStyle = lb; g.fillRect(xL - 10, -4000, xR - xL + 20, 9000);
  g.restore();
}
// crickets: a few tiny chirp marks pulsing near the grass (cheap, gentle)
export function crickets(g, t, spots, k = 1) {
  if (k <= 0) return; g.save();
  spots.forEach(([x, y], i) => { const ph = (t * 1.7 + i * 0.37) % 1.6; if (ph > 0.6) return; const a = Math.sin(ph / 0.6 * Math.PI) * 0.55 * k;
    g.strokeStyle = `rgba(255,246,214,${a})`; g.lineWidth = 1.6; g.lineCap = 'round';
    for (let q = 0; q < 2; q++) { g.beginPath(); g.arc(x, y, 8 + q * 7 + ph * 10, -Math.PI * 0.85, -Math.PI * 0.55); g.stroke(); g.beginPath(); g.arc(x, y, 8 + q * 7 + ph * 10, -Math.PI * 0.45, -Math.PI * 0.15); g.stroke(); } });
  g.restore();
}
// twinkling glints on water in an area (sun or moon light)
export function glints(g, t, area, n = 16, seed = 9, col = '255,255,246', k = 1) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const u = noise1(i * 7.7, seed), v = noise1(i * 3.3, seed + 4), x = area.x0 + (area.x1 - area.x0) * ((u + t * 0.03 * (0.6 + v)) % 1), y = area.y0 + (area.y1 - area.y0) * v;
    const a = k * Math.max(0, Math.sin(t * (2.2 + v * 2) + i * 1.9)) ** 3; if (a < 0.03) continue;
    g.fillStyle = `rgba(${col},${0.85 * a})`; g.beginPath(); g.ellipse(x, y, 6 + (i % 3) * 3, 1.4, 0, 0, TAU); g.fill();
    g.fillStyle = `rgba(${col},${0.25 * a})`; g.beginPath(); g.ellipse(x, y, 16, 4, 0, 0, TAU); g.fill();
  }
  g.restore();
}
// motes of dust drifting in warm light
export function dustMotes(g, t, n, area, seed = 5, k = 1) { sunMotes(g, t, n, area, seed, k); }
// a warm puff of air out of a doorway (rising curls)
export function warmPuff(g, t, x, y, k = 1) {
  if (k <= 0) return; g.save(); g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) { const u = ((t * 0.35 + i / 6) % 1), px = x + 40 * u + 16 * Math.sin(t * 1.3 + i), py = y - 180 * u; pool(g, px, py, 40 + 60 * u, 30 + 40 * u, '#ffe0b0', 0.18 * k * Math.sin(u * Math.PI)); }
  g.restore();
}
// a little painted moon disc for windows (no halo)
function moonDisc(g, x, y, r) { g.fillStyle = '#f7eed6'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(214,200,170,0.5)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, TAU); g.arc(x + r * 0.25, y + r * 0.3, r * 0.15, 0, TAU); g.fill(); }
// stars in a clip region: tiny twinkles (for windows and small skies)
function twinkles(g, t, n, area, seed = 3, k = 1) {
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const x = r.range(area.x0, area.x1), y = r.range(area.y0, area.y1), a = k * (0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i)); g.fillStyle = `rgba(255,250,220,${0.8 * a})`; g.beginPath(); g.arc(x, y, r.range(0.8, 2), 0, TAU); g.fill(); }
  g.restore();
}

// ================================================================ 1. COUNTRY: the burrow under the old oak (s1, s2, s4, s10, s11)
const CD = { x: 400, y: 672, rx: 92, ry: 120 }, CSILL = 792;
const CGROUND = smooth([[-160, 806], [120, 800], [300, 798], [560, 806], [800, 818], [1000, 826], [1300, 830], [1600, 832], [1900, 832], [2080, 834]], false, 6);
const yOn = (line, x) => LM.yOn(line, x);
export const COUNTRY = {
  s: MS,
  door: { ...CD, sill: CSILL, hinge: CD.x - CD.rx },
  doorstep: { x: 412, y: 797, s: MS },              // ON the doorstep stone (she stands here to welcome him)
  doorway: { x: CD.x + 6, y: CSILL + 2, s: MS },    // in the open doorway (going in / coming out)
  meet: { x: 700, y: 811, s: MS },                  // the grass before the door (she meets her cousin here)
  visitor: { x: 1000, y: 826, s: MS },              // he arrives from the wheat on the right and stops here
  berries: { x: 1230, y: 700 },                     // the fattest blackberries hang here (picking: stand at {x 1190, y 828})
  barley: { x: 880, y: 820 },                       // the barley stalks' foot
  window: { x: 628, y: 604, r: 30 },
  moon: { evening: MOODS.evening.moon, night: MOODS.night.moon },
  stream: { x0: -M, x1: W + M, y0: 872, y1: 990 },
  groundAt: (x) => yOn(CGROUND, x),
  walkY: (x) => (x > 290 && x < 540 ? 797 : yOn(CGROUND, x)),
  // hero framings (mice ~30% of frame height; feet above the caption line): pass to view(cx, cy, z)
  view: { door: { cx: 560, cy: 640, z: 1.9 }, berries: { cx: 1180, cy: 650, z: 1.75 }, moon: { cx: 820, cy: 600, z: 1.4 } },
  pick: { x: 1190, y: 828 },
};
const CLAY = {}; let CBASE = null; const CREF = {};
function countryFar(g) {
  const r = rng(1201);
  // soft far hills, a hedgerow with little trees, a farm far off, the distant wheat between
  hillBand(g, hillLine(-M - 40, W + M + 40, 600, 70, 4, 40), 760, ['#a8bca8', '#b4c4ac', '#9cb4a4', '#c0c8b0'], 1202, { inkA: 0.18, base: 0.7 });
  hillBand(g, hillLine(-M - 40, W + M + 40, 642, 46, 9, 30), 760, ['#a8b888', '#b4c08c', '#9cb080', '#c4c490'], 1203, { inkA: 0.25, base: 0.75 });
  for (let x = 560; x < 1500; x += r.range(70, 140)) roundTree(g, x, 650, r.range(22, 44), 1210 + Math.round(x), { haze: 0.45, hazeCol: '#c8d4c4', tall: 1.1, inkA: 0.2 });
  hedge(g, 520, 1500, 662, 30, 1220, { haze: 0.4, hazeCol: '#c8d4c4', inkA: 0.25 });
  cottageFar(g, 960, 664, 0.45, 1230, { haze: 0.35, hazeCol: '#d8dcd0' });
  // the far wheat field: a golden band of tiny ears
  const band = smooth([[-M - 40, 676], [400, 668], [900, 672], [1400, 666], [W + M + 40, 670], [W + M + 40, 900], [-M - 40, 900]]);
  brushW(g, band, ['#e0c47a', '#d4b46a', '#e8d08c', '#c8a860'], { seed: 1240, count: 120, width: [14, 40], len: [60, 220], alpha: [0.2, 0.36], base: 0.9, under: true, angle: () => -0.02 });
  for (let i = 0; i < 700; i++) { const x = r.range(-M, W + M), y = r.range(664, 720), k = 0.5 + (y - 664) / 56;
    g.strokeStyle = rgba(r.pick(['#b8944a', '#c8a458', '#a88a44']), 0.5); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y + 10 * k); g.lineTo(x + r.gauss(0, 1), y); g.stroke();
    g.fillStyle = rgba(r.pick(WHEAT.ear), 0.8); g.beginPath(); g.ellipse(x, y - 2 * k, 1.5 * k, 4 * k, r.gauss(0, 0.2), 0, TAU); g.fill(); }
}
function countryNear(g) {
  const r = rng(1300);
  // ---- the wheat field's standing edge on the right (back rows, hazed), behind everything else; its soil first
  { const soil = smooth([[900, 744], [1300, 736], [W + M + 40, 732], [W + M + 40, 880], [900, 880]]);
    brushW(g, soil, ['#b8a070', '#a89060', '#c4ac7c', '#9a8a5a'], { seed: 1301, count: 90, width: [14, 40], len: [60, 200], alpha: [0.2, 0.34], base: 0.95, under: true, angle: () => 0.01 });
    for (let i = 0; i < 400; i++) { const x = r.range(900, W + M), y = r.range(736, 860); g.strokeStyle = rgba(r.pick(['#a89050', '#8a7a44', '#c0a868']), 0.55); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.gauss(0, 2), y - r.range(10, 40)); g.stroke(); } }
  for (let i = 0; i < 150; i++) { const x = r.range(980, W + M + 30), k = clamp((x - 980) / 500); wheatStalk(g, x, 740 + r.range(-6, 8), r.range(220, 320) * (0.6 + 0.4 * k), r.gauss(0, 0.04), r.gauss(0.3, 0.3), 0.55 * (0.7 + 0.3 * k), 1300 + i, { haze: 0.42, hazeCol: '#efe2c0', leaves: 1 }); }
  for (let i = 0; i < 90; i++) { const x = r.range(1120, W + M + 30); wheatStalk(g, x, 776 + r.range(-6, 8), r.range(380, 520), r.gauss(-0.02, 0.05), r.gauss(0.35, 0.3), 0.78, 1500 + i, { haze: 0.18, hazeCol: '#f0e4c4' }); }
  // ---- the ground: a grassy bank, a trodden path from the doorstep to the right, the stream's near lip
  const gr = CGROUND.concat([[W + M + 40, 880], [-M - 40, 880]]);
  brushW(g, gr, ['#8aa058', '#7a9450', '#9aae64', '#a8a868'], { seed: 1310, count: 220, width: [20, 60], len: [60, 260], alpha: [0.18, 0.34], base: 0.95, under: true, angle: () => r.gauss(0, 0.04) });
  const pathS = smooth([[300, 812], [560, 806], [820, 822], [1100, 832], [1400, 836], [1700, 838], [W + M + 40, 840], [W + M + 40, 862], [1500, 860], [1100, 856], [800, 846], [520, 834], [300, 828]]);
  brushW(g, pathS, ['#dcc49a', '#ccb48a', '#e4d0aa', '#c4a880'], { seed: 1311, count: 120, width: [14, 40], len: [60, 200], alpha: [0.2, 0.36], base: 0.85, angle: () => 0.02 });
  LM.tallGrass(g, -M, W + M, (x) => yOn(CGROUND, x) + 10, 60, 260, 1312, { sc: 1.2 });
  // ---- the stream: a bright ribbon chuckling over pebbles below the bank
  const bankLip = smooth([[-M - 40, 862], [300, 868], [700, 860], [1100, 870], [1500, 864], [W + M + 40, 868]], false, 6);
  const water = bankLip.concat([[W + M + 40, 990], [1200, 996], [600, 988], [-M - 40, 994]]);
  solid(g, water, '#8cb4b8', 1320, { base: '#a8c4c0' });
  g.save(); path(g, water); g.clip();
  g.fillStyle = vGrad(g, 0, 860, 0, 1000, [[0, 'rgba(60,90,96,0.55)'], [0.3, 'rgba(120,170,176,0.1)'], [1, 'rgba(200,226,220,0.3)']]); g.fillRect(-M - 40, 850, LW + 80, 160);
  pebbles(g, 70, { x0: -M, x1: W + M, y0: 900, y1: 990 }, 1321, 1, ['#b4a890', '#a89c88', '#c4b8a0', '#988c7c']);
  g.globalAlpha = 0.45; g.fillStyle = '#9cc4c8'; g.fillRect(-M - 40, 850, LW + 80, 160); g.globalAlpha = 1;
  for (let i = 0; i < 60; i++) { const x = r.range(-M, W + M), y = r.range(880, 990), w = r.range(30, 90); penLine(g, [[x - w, y], [x, y - 3], [x + w, y]], { w: 1.6, alpha: 0.5, color: '#f4fbf8', weight: () => 1 }); }
  g.restore();
  for (let i = 0; i < 26; i++) { const x = r.range(-M, W + M); stone(g, x, yOn(bankLip, x) + 4, r.range(30, 70), r.range(14, 24), r.pick(['#c8bca8', '#b4aca0', '#d4c8b0']), 1330 + i, { lw: 1, inkA: 0.55 }); }
  ink(g, bankLip, { width: 1.4, alpha: 0.5, gaps: 0.8, seed: 1331 });
  // ---- the old oak: a great trunk on the LEFT rising out of frame, flaring into roots, the door between them
  const trunk = smooth([[-M - 60, -MY - 60], [548, -MY - 60], [560, 120], [576, 320], [604, 470], [650, 590], [726, 700], [838, 784], [960, 822], [-M - 60, 822]]);
  CREF.trunk = trunk;
  barkRound(g, trunk, [-M - 60, -MY - 60, 960, 822], 1340, { cyl: [-360, 660], eye: 760, bark: '#9a8a70', ridges: 44 });
  penLine(g, trunk.slice(1, 9), { w: 3, alpha: 0.75, color: INKC, seed: 1339 });
  // roots: buttresses either side of the door, one running off right along the ground, one off left
  bough(g, [[150, 800], [220, 700], [268, 600], [300, 530]], 110, 40, 1341, { bark: '#7e6c56', barkK: 0.9 });
  bough(g, [[520, 810], [520, 700], [500, 590], [470, 540]], 90, 36, 1342, { bark: '#7e6c56', barkK: 0.9 });
  bough(g, [[600, 760], [740, 790], [880, 812], [1010, 826]], 70, 14, 1343, { bark: '#847260' });
  bough(g, [[180, 790], [40, 806], [-140, 814]], 80, 50, 1344, { bark: '#847260' });
  // the door's hole and its ring of bark (the door itself is a sprite, so it can open)
  const hole = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; hole.push([CD.x + Math.cos(a) * CD.rx, Math.min(CSILL, CD.y + Math.sin(a) * CD.ry)]); } CREF.hole = hole;
  const ring = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; ring.push([CD.x + Math.cos(a) * (CD.rx + 22), Math.min(CSILL + 4, CD.y + Math.sin(a) * (CD.ry + 20))]); }
  solid(g, ring, '#5a4230', 1345, { layers: 6 }); ink(g, ring.filter(([, y]) => y < CSILL), { width: 1.6, alpha: 0.6, seed: 1346 });
  // the inside, seen when the door is open: a warm little hall, a rush mat, a lamp glow
  g.save(); path(g, hole); g.clip();
  g.fillStyle = '#6a4228'; g.fillRect(CD.x - 120, CD.y - 140, 240, 280);
  g.fillStyle = vGrad(g, 0, CD.y - CD.ry, 0, CSILL, [[0, '#4a2c1a'], [0.6, '#8a5a32'], [1, '#c08a4c']]); g.fillRect(CD.x - 120, CD.y - 140, 240, 280);
  pool(g, CD.x + 10, CD.y + 20, 80, 90, '#ffc070', 0.45); wash(g, rect(CD.x - 70, CSILL - 24, CD.x + 80, CSILL), { color: '#c8a060', opacity: 0.8, seed: 1347 });
  g.restore();
  // the doorstep: a flat stone slab
  const step = smooth([[282, 800], [300, 788], [412, 782], [530, 788], [548, 800], [540, 812], [410, 818], [290, 812]]);
  stone(g, 414, 803, 270, 26, '#c8bca4', 1348, { lw: 1.4, inkA: 0.7 });
  // the round window in the trunk, with its frame (glass painted live)
  const Wn = COUNTRY.window; solid(g, ellipse(Wn.x, Wn.y, Wn.r + 9, Wn.r + 9, 24), '#6a4a30', 1349, { layers: 4 }); ink(g, ellipse(Wn.x, Wn.y, Wn.r + 9, Wn.r + 9, 24), { closed: true, width: 1.4, alpha: 0.7, seed: 1350 });
  // a little flower box under the window, a peg and a lantern hook by the door
  const box = rect(Wn.x - 40, Wn.y + 40, Wn.x + 40, Wn.y + 58); woodGrain(g, box, [Wn.x - 40, Wn.y + 40, Wn.x + 40, Wn.y + 58], '#8a6440', 1351, { n: 6, knots: 0 }); outline(g, box, { w: 1.4 });
  for (let i = 0; i < 7; i++) { const x = Wn.x - 34 + i * 11; penLine(g, [[x, Wn.y + 42], [x + r.gauss(0, 4), Wn.y + 22]], { w: 1.4, alpha: 0.8, color: '#4e7a3a' }); g.fillStyle = i % 2 ? '#f0e8f0' : '#e8a8b8'; g.beginPath(); g.arc(x + r.gauss(0, 3), Wn.y + 22, 4.5, 0, TAU); g.fill(); }
  // ---- acorns, caps and an oak leaf or two on the ground by the roots
  for (const [x, y, a, s, cap] of [[640, 818, 0.4, 1, 1], [700, 824, -1.2, 0.9, 1], [596, 826, 1.4, 0.85, 0], [770, 830, 0.2, 1.05, 1], [210, 816, -0.3, 0.9, 1], [96, 818, 1.1, 0.8, 0]]) acorn(g, x, y - 12 * s, s, a, 1360 + x, { cap: !!cap });
  for (const [x, y] of [[660, 836], [150, 826]]) { g.fillStyle = '#7a5a30'; g.beginPath(); g.ellipse(x, y, 15, 6, 0.1, 0, TAU); g.fill(); ink(g, ellipse(x, y, 15, 6, 14), { closed: true, width: 1, alpha: 0.5, seed: x }); }
  // ---- the bramble: arching canes and fat berries between the door and the wheat
  for (const [x, y, rr] of [[1150, 790, 80], [1260, 770, 100], [1360, 790, 80], [1090, 810, 50]]) leafClump(g, x, y, rr, 1365 + x, { dark: 0.35, cols: ['#4e7a3a', '#466e34', '#3e6430', '#5a8642'] });
  CREF.berries = bramble(g, 1080, 1380, 830, 420, 1370, { canes: 7 });
  // ---- the canopy: the oak's great bough over the top, leaves hanging, framing the sky
  bough(g, [[420, 80], [700, 40], [1000, -10], [1300, -30], [1600, -60], [W + M + 80, -80]], 120, 40, 1380, { bark: '#7a6a56' });
  bough(g, [[880, 10], [1000, 90], [1110, 150]], 34, 8, 1381, { bark: '#7a6a56' });
  for (const [x, y, rr] of [[640, -20, 110], [820, 60, 90], [1000, 20, 120], [1120, 150, 70], [1260, 30, 110], [1460, 0, 120], [1660, 40, 110], [1860, -10, 130], [1980, 80, 90], [740, -60, 100], [1120, -50, 100]]) leafClump(g, x, y, rr, 1390 + x, { lightX: 0.4, lightY: -0.6 });
  for (const [pts, w] of [[[[1000, -10], [1080, 60], [1150, 120], [1200, 190]], 16], [[[1460, -40], [1420, 60], [1380, 140]], 14], [[[1700, -60], [1760, 40], [1800, 120]], 14], [[[700, 40], [660, 110], [640, 170]], 12]]) {
    bough(g, pts, w, 3, 1395 + pts[0][0], { bark: '#6e5e4a', knots: 0, lw: 1.2 }); const e = pts[pts.length - 1]; for (const [dx, dy, rr] of [[-40, -6, 40], [34, -14, 44], [0, 26, 38], [-10, -40, 34]]) leafClump(g, e[0] + dx, e[1] + dy, rr, 1396 + pts[0][0] + dx, { lightX: 0.4, lightY: -0.6 }); }
}
// a hanging oak leaf (lobed), s ~ half-length
function oakLeafBig(g, x, y, s, a, seed) {
  const r = rng(seed), pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, th = u * TAU, lob = 1 + 0.18 * Math.cos(th * 5); pts.push([s + Math.cos(th) * s * lob, Math.sin(th) * s * 0.5 * lob]); }
  g.save(); g.translate(x, y); g.rotate(a); const c = r.pick(['#5f7a3e', '#6d8744', '#58703a', '#7a9048']); g.fillStyle = c; path(g, pts); g.fill();
  g.strokeStyle = rgba(shade(c, 0.4), 0.6); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 1.9, 0); g.stroke(); ink(g, pts, { closed: true, width: 0.8, alpha: 0.4, seed }); g.restore();
}
function paintCountryDoor(g) {
  const sh = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; sh.push([CD.x + Math.cos(a) * CD.rx, Math.min(CSILL, CD.y + Math.sin(a) * CD.ry)]); }
  const col = '#5e9a5a';
  solid(g, sh, col, 1450, { base: '#5a9456', layers: 8 });
  g.save(); path(g, sh); g.clip();
  for (let i = -4; i <= 4; i++) { const x = CD.x + i * 22; g.strokeStyle = rgba('#2e5a30', 0.55); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 11, CD.y - CD.ry); g.lineTo(x + 11, CSILL); g.stroke();
    g.strokeStyle = rgba('#a8d0a0', 0.25); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, CD.y - CD.ry); g.lineTo(x - 6, CSILL); g.stroke(); }
  pool(g, CD.x + 40, CD.y + 40, 90, 120, '#1e3a20', 0.3); pool(g, CD.x - 30, CD.y - 50, 50, 60, '#d8f0c8', 0.25);
  g.restore();
  // iron straps, a round brass knob, a tiny round peep window
  for (const y of [CD.y - 60, CD.y + 60]) { penLine(g, [[CD.x - CD.rx + 6, y], [CD.x + 20, y]], { w: 6, alpha: 0.9, color: '#3a3430', weight: () => 1 }); g.fillStyle = '#3a3430'; g.beginPath(); g.arc(CD.x + 22, y, 5, 0, TAU); g.fill(); }
  g.fillStyle = '#d8b050'; g.beginPath(); g.arc(CD.x + 56, CD.y + 14, 9, 0, TAU); g.fill(); pool(g, CD.x + 53, CD.y + 11, 4, 4, '#fff6d0', 0.9); ink(g, ellipse(CD.x + 56, CD.y + 14, 9, 9, 14), { closed: true, width: 1, alpha: 0.7, seed: 1451 });
  solid(g, ellipse(CD.x, CD.y - 66, 20, 20, 18), '#6a4a30', 1452, { layers: 3 });
  outline(g, sh, { w: 2.4, a: 0.8, seed: 1453 });
}
function countryWheatFront() {
  // tall front wheat in swaying groups on the right (in FRONT of the actors), and barley by the door (behind them)
  const groups = [[1500, 1640, 880, 9], [1640, 1790, 884, 10], [1780, 1930, 880, 10], [1900, W + M + 20, 886, 9]];
  const W8 = groups.map(([x0, x1, y, n], gi) => { const r = rng(1600 + gi), stalks = []; for (let i = 0; i < n; i++) stalks.push([r.range(x0, x1), y + r.range(-6, 6), r.range(620, 940), r.gauss(-0.05, 0.05), r.gauss(0.5, 0.35), r.range(0.95, 1.2), 1610 + gi * 20 + i]);
    const xb = (x0 + x1) / 2; return { x: xb, y, S: spriteOf([x0 - 260, -MY - 40, x1 + 260, y + 20], (g) => stalks.forEach(([x, yy, h, l, a, s, sd]) => wheatStalk(g, x, yy, h, l, a, s, sd))) }; });
  const bar = [[860, 822, 300, -0.12], [896, 824, 360, -0.06], [934, 826, 270, 0.0]].map(([x, y, h, l], i) => ({ x, y, S: spriteOf([x - 160, y - h - 60, x + 260, y + 10], (g) => barleyStalk(g, x, y, h, l, 1650 + i, 1.05)) }));
  return { wheat: W8, barley: bar };
}
function countryFront(g) {
  const r = rng(1700);
  // the near bank of the stream: soft grass, a few big blades and flowers in the corners
  const nb = smooth([[-M - 40, 1000], [400, 990], [900, 1002], [1400, 994], [W + M + 40, 1000], [W + M + 40, H + MY + 40], [-M - 40, H + MY + 40]]);
  brushW(g, nb, ['#6e8a46', '#7a9a4e', '#5e7a3e', '#86a058'], { seed: 1701, count: 160, width: [20, 60], len: [60, 260], alpha: [0.2, 0.36], base: 0.95, under: true, angle: () => r.gauss(0, 0.05) });
  ink(g, nb.slice(0, 40), { width: 1.4, alpha: 0.5, gaps: 0.8, seed: 1702 });
  for (let i = 0; i < 26; i++) { const x = r.range(-M, W + M); if (x > 300 && x < 1620 && r() < 0.7) continue; bladeTuft(g, x, 1010 + r.range(0, 30), r.range(50, 110), 1704 + i); }
  for (const [x, k] of [[60, 0], [140, 1], [1840, 0], [1760, 2], [1900, 1]]) LM.flowerAt(g, x, 1000 - r.range(30, 90), 1.6, k, 1710 + x);
}
function countryLight(g, m) {
  const night = isNight(m) || m.kind === 'evening';
  castShadow(g, [ellipse(980, 846, 380, 26, 20), ellipse(414, 820, 150, 12, 16), ellipse(1230, 846, 200, 18, 16)], m.kind === 'evening' ? { ...m, shadow: '#2c3a5a', shadowA: 0.3 } : m, night ? 0.4 : 0.9, 10);
  g.save(); g.globalCompositeOperation = 'screen';
  if (night) { pool(g, MOODS[m.name].moon[0], 860, 900, 160, '#a8b8d8', m.kind === 'evening' ? 0.18 : 0.24); pool(g, COUNTRY.window.x, COUNTRY.window.y + 200, 260, 160, '#ffb860', 0.2); }
  else { pool(g, 1100, 820, 900, 130, m.light, 0.26); pool(g, 600, 500, 200, 500, m.light, 0.12); }
  g.restore();
}
function countryBase() {
  if (CBASE) return CBASE;
  const far = tm('country-far', () => hlayer((g) => countryFar(g)));
  const near = tm('country-near', () => hlayer((g) => countryNear(g)));
  const front = tm('country-front', () => hlayer((g) => countryFront(g)));
  const door = spriteOf([CD.x - CD.rx - 8, CD.y - CD.ry - 8, CD.x + CD.rx + 8, CSILL + 4], (g) => paintCountryDoor(g));
  return (CBASE = { far, near, front, door, ...tm('country-wheat', () => countryWheatFront()) });
}
export function countryLayers(mood = 'morning') {
  const m = MD(['morning', 'late', 'evening', 'night'].includes(mood) ? mood : 'morning');
  if (CLAY[m.name]) return CLAY[m.name];
  const B = countryBase();
  const back = tm('country-sky', () => hlayer((g) => skyOut(g, m, { hz: 680, seed: 1210 })));
  const far = cloneC(B.far), near = cloneC(B.near), front = cloneC(B.front);
  tm('country-glaze', () => { glazeOut(far, m, 1211); glazeOut(near, m, 1212); glazeOut(front, m, 1213); });
  hazeBand(far, m, 560, 760, 1.2);
  lightPass(near, (g) => countryLight(g, m));
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  const gz = (S, sd) => { const c = cloneC(S.c); glazeOut(c, m, sd, spriteT(S)); return { ...S, c: to8(c) }; };
  const L = finish({ back, near, front, skyMask, mood: m.name });
  L.door = gz(B.door, 1214); L.wheat = B.wheat.map((w, i) => ({ ...w, S: gz(w.S, 1220 + i) })); L.barley = B.barley.map((w, i) => ({ ...w, S: gz(w.S, 1230 + i) }));
  return (CLAY[m.name] = L);
}
// glass that glows (a round window or a peep hole), breathing a little
function glassGlow(g, t, x, y, r, k = 1, night = false) {
  const f = flicker(t, 3);
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
  const gr = g.createRadialGradient(x - r * 0.2, y - r * 0.2, 1, x, y, r); gr.addColorStop(0, '#fff2c0'); gr.addColorStop(0.6, '#ffc868'); gr.addColorStop(1, '#e08a38');
  g.globalAlpha = k * (0.85 + 0.15 * f); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
  glow(g, x, y, r * (night ? 4 : 2.4), r * (night ? 3.4 : 2), '#ffa848', (night ? 0.22 : 0.1) * k * f);
}
// The country set for one frame. o: door 0..1, puff 0..1, breeze, ambient, crickets (k), fireflies (k), behind/actors/after.
export function drawCountry(g, t, c, mood = 'morning', o = {}) {
  const L = countryLayers(mood), m = MD(L.mood), night = isNight(m), eve = m.kind === 'evening', dark = night || eve, amb = o.ambient !== false, wind = o.breeze ?? null, open = clamp(o.door ?? 0);
  drawH(g, c, L.back);
  if (eve) { cam(g, c, 1); glow(g, m.moon[0], m.moon[1] - Math.min(40, t * 1.2), 260, 220, '#ffd8a0', 0.16); }
  if (dark) { const mn = m.moon, rise = eve ? Math.min(40, t * 1.2) : 0; nightSky(g, t, c, L.skyMask, 1, eve ? t - 1.8 : -99, [mn[0] + (night ? t * 0.15 : 0), mn[1] - rise], 1, 0.5, eve ? 66 : 44); }
  cam(g, c, 1);
  g.drawImage(L.near, -M, -MY, LW, LH);
  // the stream: glints (sun or moon) and the chuckle of little ripples
  if (amb) { const S = COUNTRY.stream; glints(g, t, { x0: S.x0, x1: S.x1, y0: S.y0 + 10, y1: S.y1 - 10 }, dark ? 18 : 30, 9, dark ? '220,230,255' : '255,255,240', dark ? 0.7 : 1);
    g.save(); g.strokeStyle = `rgba(250,255,252,${dark ? 0.25 : 0.4})`; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const x = ((i * 173 + t * 40) % (W + 200)) - 100, y = 900 + (i * 37) % 80, w = 26 + (i % 4) * 8; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 4, x + w, y); g.stroke(); } g.restore(); }
  // the window and the door (swinging in on its left hinge, warm light spilling out)
  const Wn = COUNTRY.window; glassGlow(g, t, Wn.x, Wn.y, Wn.r, night ? 1 : eve ? 0.9 : 0.35, dark);
  g.save(); g.strokeStyle = 'rgba(70,46,28,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(Wn.x - Wn.r, Wn.y); g.lineTo(Wn.x + Wn.r, Wn.y); g.moveTo(Wn.x, Wn.y - Wn.r); g.lineTo(Wn.x, Wn.y + Wn.r); g.stroke(); g.restore();
  if (open > 0) { g.save(); path(g, CREF.hole); g.clip(); glow(g, CD.x + 20, CD.y + 30, CD.rx * 1.2, CD.ry, '#ffc070', 0.3 * open * flicker(t, 5)); g.restore(); }
  { const th = open * 1.35, sx = Math.cos(th), hx = CD.x - CD.rx; g.save(); g.translate(hx, 0); g.scale(Math.max(0.06, sx), 1); g.translate(-hx, 0); drawS(g, L.door); g.restore();
    if (open > 0.02) { const ex = hx + CD.rx * 2 * sx, w = 12 * Math.sin(th); g.fillStyle = '#3e6a3a'; g.fillRect(ex - 1, CD.y - CD.ry * 0.86, w, CSILL - (CD.y - CD.ry * 0.86)); } }
  if (open > 0) { g.save(); g.globalCompositeOperation = 'screen'; const f = flicker(t, 5); pool(g, CD.x + 60, CSILL + 12, 260 * (0.6 + 0.4 * open), 40, '#ffc070', (dark ? 0.55 : 0.3) * open * f); g.restore(); }
  L.barley.forEach((b, i) => drawSway(g, b.S, b.x, b.y, swayA(t, i * 1.3 + 0.5, 1.3, wind)));
  gradeActors(g, dark && o.grade !== false ? NIGHT_GRADE[eve ? 'country_evening' : 'country_night'] : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (o.puff) warmPuff(g, t, CD.x + 30, CD.y + 30, o.puff);
  L.wheat.forEach((w, i) => drawSway(g, w.S, w.x, w.y, swayA(t, i * 1.7 + 1, 1.2, wind)));
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) {
    if (!dark) { butterflies(g, t, 2, { x0: 700, x1: 1500, y0: 300, y1: 700 }, 6, 1, 1.6); sunMotes(g, t, m.name === 'late' ? 40 : 22, { x0: 600, x1: 1900, y0: 200, y1: 840 }, 7, 0.9); }
    else { glowFlies(g, t, eve ? 10 : 7, { x0: 600, x1: 1800, y0: 480, y1: 860 }, 21, o.fireflies ?? 1); crickets(g, t, [[760, 800], [1480, 812], [1180, 790], [180, 790], [1700, 830]], o.crickets ?? 1); }
  }
  if (o.after) o.after(g);
}

// ================================================================ 2. BURROW: her snug burrow, inside (s3, s11)
const BF = 734;  // the back wall's foot
export const BURROW = {
  s: 1,
  table: { x: 770, y: 850, top: 716, rx: 180, ry: 38 },          // the stump table: y its front foot, top the top's centre y
  leaf: { x: 770, y: 710 },                                       // the supper leaf on it (barley, two acorns, a blackberry)
  host: { x: 520, y: 838, s: 1 },                                 // she, beside the table (facing RIGHT: mirror her)
  guest: { x: 1024, y: 840, s: 1 },                               // he, the other side (facing LEFT)
  bed: { x: 1520, y: 812, s: 0.95 },                              // cousins3 curl + blanket 1 at this root (facing LEFT, as drawn)
  door: { x: 214, y: 572, rx: 112, ry: 156, sill: BF + 2 },
  window: { x: 1630, y: 536, r: 62 },                           // in the niche's back wall, above the bed
  bedView: { cx: 1500, cy: 640, z: 1.5 },                         // the goodnight close-up (face above the captions, the window in shot)
  lamp: { x: 1000, y: 392 },                                      // the hazelnut lantern hanging over the table
  nightlight: { x: 1318, y: 596 },                                // the acorn-cup candle in the bed's niche
};
const BLAY = {}; let BBASE = null; const BREF = {};
function burrowRoom(g) {
  const r = rng(2100);
  const room = rect(-M - 40, -MY - 40, W + M + 40, H + MY + 40);
  brushW(g, room, ['#c8925a', '#b07c48', '#d8a868', '#9a6a3e', '#bc8850'], { seed: 2101, count: 360, width: [20, 60], len: [60, 260], alpha: [0.18, 0.34], base: 0.95, under: true, angle: () => r.gauss(0, 0.6) });
  hatch(g, room, { color: '#5a3a22', count: 1800, len: 12, width: 0.9, alpha: 0.2, seed: 2102, dir: () => 0.3, curve: 0.6 });
  for (let k = 0; k < 26; k++) { const y0 = r.range(-MY, BF - 20), pts = []; for (let x = -M - 40; x <= W + M + 40; x += 60) pts.push([x, y0 + 14 * Math.sin(x * 0.004 + k) + noise1(x * 0.003 + k, 2105) * 30]);
    g.filter = `blur(${6 * RES}px)`; g.strokeStyle = rgba(k % 3 ? '#7a4a24' : '#f0c080', k % 3 ? 0.14 : 0.12); g.lineWidth = r.range(8, 26); path(g, pts, false); g.stroke(); g.filter = 'none';
    if (k % 3 === 0) ink(g, pts.slice(Math.floor(r.range(0, 10)), Math.floor(r.range(14, 30))), { width: 0.9, alpha: 0.28, gaps: 1.2, seed: 2106 + k, color: '#5a3418' }); }
  for (let k = 0; k < 120; k++) stone(g, r.range(-M, W + M), r.range(-MY, BF - 10), r.range(6, 16), r.range(4, 10), r.pick(['#e0b070', '#a8743c', '#c8945a', '#d8a868']), 2110 + k, { lw: 0.7, inkA: 0.35 });
  // earth strata, embedded pebbles and fine root hairs threading the back walls
  for (let k = 0; k < 9; k++) { const y0 = 140 + k * 64 + r.range(-20, 20), pts = []; for (let x = -M - 40; x <= W + M + 40; x += 40) pts.push([x, y0 + 10 * Math.sin(x * 0.006 + k * 1.7) + noise1(x * 0.01, k) * 12]);
    g.strokeStyle = rgba(k % 2 ? '#6a3e1e' : '#e8b878', 0.16); g.lineWidth = r.range(3, 7); path(g, pts, false); g.stroke(); }
  for (let k = 0; k < 70; k++) { const x = r.range(-M, W + M), y = r.range(60, BF - 30); g.fillStyle = rgba(r.pick(['#5a3a20', '#7a5030', '#e8c08a']), 0.35); g.beginPath(); g.ellipse(x, y, r.range(2, 6), r.range(1.5, 4), r() * 3, 0, TAU); g.fill(); }
  for (let k = 0; k < 34; k++) { let x = r.range(-M, W + M), y = r.range(40, 300); const pts = [[x, y]]; for (let i = 0; i < 8; i++) { x += r.gauss(0, 14); y += r.range(14, 40); pts.push([x, y]); }
    penLine(g, pts, { color: '#5e3c22', w: r.range(1.2, 3), alpha: 0.55, weight: (u) => 1 - u * 0.85 }); }
  g.save(); const vg = g.createRadialGradient(860, 640, 260, 900, 620, 1400); vg.addColorStop(0, 'rgba(46,20,8,0)'); vg.addColorStop(0.55, 'rgba(46,20,8,0.2)'); vg.addColorStop(1, 'rgba(40,16,6,0.7)'); g.fillStyle = vg; g.fillRect(-M - 40, -MY - 40, LW + 80, LH + 80); g.restore();
  // the floor: packed earth swept clean, warm
  const fl = smooth([[-M - 40, BF + 8], [600, BF - 2], [1300, BF], [W + M + 40, BF + 6], [W + M + 40, H + MY + 40], [-M - 40, H + MY + 40]]);
  brushW(g, fl, ['#b07c46', '#9e6c3e', '#c08c52', '#8c6038'], { seed: 2103, count: 160, width: [20, 60], len: [80, 300], alpha: [0.16, 0.3], base: 0.95, under: true, angle: () => 0.01 });
  ink(g, fl.slice(0, 30), { width: 1.3, alpha: 0.45, gaps: 1, seed: 2104 });
  g.save(); path(g, fl); g.clip(); for (let k = 0; k < 260; k++) { g.fillStyle = rgba(r.pick(['#d8b88a', '#a88660', '#c8a070']), 0.6); g.beginPath(); g.ellipse(r.range(-M, W + M), r.range(BF, H + MY), r.range(1.5, 5), r.range(1, 3), 0, 0, TAU); g.fill(); } g.restore();
  // roots for rafters, with rootlets hanging
  const beams = [[[-M - 60, 250], [300, 140], [700, 80], [1100, 70], [1500, 100], [W + M + 60, 190]], [[-M - 60, 30], [400, -20], [900, -40], [1400, -30], [W + M + 60, 10]],
    [[W + M + 60, 740], [1990, 480], [1900, 260], [1720, 110], [1460, 10], [1220, -80]], [[-M - 60, 800], [-60, 540], [30, 330], [200, 150], [460, 30], [720, -80]]];
  beams.forEach((Bm, i) => { const bb = bough(g, Bm, i > 1 ? 110 : 86, i > 1 ? 64 : 70, 2120 + i, { barkK: 0.9, knots: 1, lw: 1.8, bark: '#74523a' });
    if (i > 1) return;
    for (let k = 0; k < 6; k++) { const p = bb.line[Math.floor(r.range(0.12, 0.88) * bb.line.length)], l = r.range(30, 80); penLine(g, [[p[0], p[1] + 10], [p[0] + r.gauss(0, 6), p[1] + l * 0.6], [p[0] + r.gauss(0, 10), p[1] + l]], { color: '#6a4c34', w: 2.4, alpha: 0.8, weight: (u) => 1 - u * 0.8 }); } });
  // roots running down the walls to the floor (root-lined walls), with rootlets
  for (const [pts, w] of [[[[120, 140], [150, 300], [130, 420]], 18], [[[700, 90], [720, 220], [690, 360], [710, 440]], 20], [[[1540, 110], [1520, 250], [1550, 360]], 18], [[[960, 60], [940, 160], [970, 230]], 12], [[[330, 120], [300, 300], [320, 520], [290, BF + 6]], 30], [[[1180, 80], [1200, 260], [1170, 460], [1196, BF + 6]], 26], [[[1880, 200], [1860, 420], [1880, BF + 6]], 34], [[[560, 110], [590, 240], [570, 330]], 16], [[[1360, 100], [1330, 230], [1350, 330]], 14]]) {
    const bb = bough(g, pts, w, w * 0.6, 2160 + pts[0][0], { bark: '#7a563a', knots: 1, lw: 1.5 });
    for (let k = 0; k < 4; k++) { const p = bb.line[Math.floor(r.range(0.1, 0.9) * bb.line.length)], d = r() < 0.5 ? -1 : 1, l = r.range(20, 60); penLine(g, [[p[0], p[1]], [p[0] + d * l * 0.6, p[1] + l * 0.4], [p[0] + d * l, p[1] + l]], { color: '#6a4c34', w: 2, alpha: 0.75, weight: (u) => 1 - u * 0.8 }); } }
  // a pressed flower in a twig frame, and a little calendar leaf with scratched days
  { const x = 830, y = 300, fr = rect(x - 60, y - 70, x + 60, y + 70); solid(g, fr, '#f2e6cc', 2170, { base: '#efe2c6' });
    penLine(g, [[x, y + 50], [x + 4, y - 10]], { w: 2, alpha: 0.8, color: '#5a8442' }); for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.fillStyle = '#e8a0b8'; g.beginPath(); g.ellipse(x + 4 + Math.cos(a) * 14, y - 24 + Math.sin(a) * 14, 12, 7, a, 0, TAU); g.fill(); } g.fillStyle = '#f0d070'; g.beginPath(); g.arc(x + 4, y - 24, 6, 0, TAU); g.fill();
    brambleLeaf(g, x + 2, y + 20, 0.45, -0.6, 2171, '#6a9a4a'); bough(g, fr.concat([fr[0]]), 10, 10, 2172, { bark: '#7a5a3a', knots: 0, lw: 1.2 }); }
  // a gathering basket of blackberries by the door, and her twig broom leaning on the wall
  { const x = 420, y = 812, w = 70; for (let k = 0; k < 9; k++) berry(g, x - 44 + (k % 5) * 22, y - 56 - Math.floor(k / 5) * 14 + (k % 2) * 4, 12, 2174 + k, 1);
    const bk = smooth([[x - w, y - 50], [x + w, y - 50], [x + w * 0.8, y], [x - w * 0.8, y]]); solid(g, bk, '#c8a464', 2180); weave(g, bk, 2181); outline(g, bk, { w: 1.6 });
    penLine(g, [[x - w + 6, y - 50], [x - 20, y - 130], [x + 20, y - 130], [x + w - 6, y - 50]], { w: 5, alpha: 0.9, color: '#a8844a' }); }
  // the round door, from inside: green planks, a latch, a peg with her little shawl
  const D = BURROW.door, dsh = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; dsh.push([D.x + Math.cos(a) * D.rx, Math.min(D.sill, D.y + Math.sin(a) * D.ry)]); }
  const ring = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; ring.push([D.x + Math.cos(a) * (D.rx + 22), Math.min(D.sill + 4, D.y + Math.sin(a) * (D.ry + 20))]); }
  bough(g, ring.filter(([, y]) => y < D.sill), 30, 30, 2130, { bark: '#6e4c34', knots: 0, lw: 1.4 });
  solid(g, dsh, '#5e9a5a', 2131, { base: '#5a9456' });
  g.save(); path(g, dsh); g.clip(); for (let i = -5; i <= 5; i++) { const x = D.x + i * 24; g.strokeStyle = rgba('#2e5a30', 0.55); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 12, 300); g.lineTo(x + 12, BF + 10); g.stroke(); }
    for (const y of [D.y - 70, D.y + 70]) { g.fillStyle = rgba('#3e6a3a', 0.9); g.fillRect(D.x - D.rx, y - 10, 2 * D.rx, 20); g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 1; g.strokeRect(D.x - D.rx, y - 10, 2 * D.rx, 20); }
    pool(g, D.x - 40, D.y + 60, 100, 140, '#1e3a20', 0.3); g.restore();
  outline(g, dsh, { w: 2.4, a: 0.8 });
  penLine(g, [[D.x + 60, D.y - 4], [D.x + 96, D.y - 4]], { w: 6, alpha: 0.9, color: '#3a3430', weight: () => 1 }); g.fillStyle = '#d8b050'; g.beginPath(); g.arc(D.x + 66, D.y + 16, 8, 0, TAU); g.fill();
  // a peg by the door with a little red-checked shawl, a basket for gathering below it
  { const px = 410, py = 460; penLine(g, [[px - 6, py], [px + 22, py + 6]], { w: 9, alpha: 1, color: '#6a4a30', weight: () => 1 });
    const sw = smooth([[px + 4, py + 2], [px + 40, py + 30], [px + 46, py + 120], [px + 20, py + 150], [px - 10, py + 120], [px - 16, py + 30]]); solid(g, sw, '#c85a4a', 2132, { base: '#c05848' });
    g.save(); path(g, sw); g.clip(); g.strokeStyle = 'rgba(250,240,230,0.55)'; g.lineWidth = 5; for (let k = -6; k < 8; k++) { g.beginPath(); g.moveTo(px - 40 + k * 14, py); g.lineTo(px - 40 + k * 14, py + 160); g.stroke(); g.beginPath(); g.moveTo(px - 40, py + k * 14 + 60); g.lineTo(px + 60, py + k * 14 + 60); g.stroke(); } g.restore();
    outline(g, sw, { w: 1.6 }); }
  // the shelf on the back wall: jars of seeds and berries, acorn cups, a hazelnut, a sprig of dried barley
  { const y = 470, x0 = 740, x1 = 1160; const sh = rect(x0, y, x1, y + 18); woodGrain(g, sh, [x0, y, x1, y + 18], '#8a6440', 2140, { n: 8, knots: 1 }); outline(g, sh, { w: 1.6 });
    for (const x of [x0 + 30, x1 - 30]) penLine(g, [[x, y + 18], [x - 10, y + 56]], { w: 7, alpha: 0.95, color: '#6a4a30' });
    const jar = (x, w, h, fill, sd) => { const j = smooth([[x - w / 2, y], [x - w / 2 - 2, y - h * 0.8], [x - w * 0.34, y - h], [x + w * 0.34, y - h], [x + w / 2 + 2, y - h * 0.8], [x + w / 2, y]]);
      solid(g, j, '#e8eef0', sd, { base: '#dfe8ea', layers: 4 }); g.save(); path(g, j); g.clip(); g.fillStyle = fill; g.fillRect(x - w, y - h * 0.62, 2 * w, h); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - w * 0.3, y - h * 0.9, w * 0.14, h * 0.8); g.restore();
      wash(g, rect(x - w * 0.36, y - h - 10, x + w * 0.36, y - h), { color: '#b8945a', opacity: 0.95, seed: sd + 1, layers: 4, under: true }); outline(g, j, { w: 1.4, a: 0.65 }); };
    jar(800, 46, 70, '#7a3248', 2141); jar(858, 40, 56, '#d8b060', 2142); jar(1110, 44, 64, '#8a6a3a', 2144);
    acorn(g, 930, y - 14, 0.8, 0.1, 2145); acorn(g, 968, y - 12, 0.7, -0.4, 2146, { cap: false });
    for (const [x, s] of [[1010, 1], [1046, 0.8]]) { const cup = smooth([[x - 18 * s, y - 24 * s], [x + 18 * s, y - 24 * s], [x + 14 * s, y - 4], [x, y], [x - 14 * s, y - 4]]); solid(g, cup, '#8a6a42', 2147 + x, { layers: 4 }); outline(g, cup, { w: 1.2 }); } }
  // hanging bunches of dried barley and berries from the root rafter
  for (const [x, y0, n] of [[560, 150, 5], [1300, 150, 4]]) { for (let k = 0; k < n; k++) { const xx = x + (k - n / 2) * 10; penLine(g, [[x, y0], [xx, y0 + 120]], { w: 2, alpha: 0.8, color: '#b8a060' }); g.save(); g.translate(xx, y0 + 120); g.rotate(Math.PI / 2 + (k - n / 2) * 0.06);
      for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) { g.fillStyle = '#d8c078'; g.beginPath(); g.ellipse(i * 9, sd * 3.5, 5.5, 3.4, sd * 0.4, 0, TAU); g.fill(); g.strokeStyle = rgba('#c0a860', 0.8); g.lineWidth = 0.7; g.beginPath(); g.moveTo(i * 9, sd * 3); g.lineTo(i * 9 + 40, sd * 18); g.stroke(); }
      g.restore(); } penLine(g, [[x - 10, y0 + 6], [x + 10, y0 + 6]], { w: 5, alpha: 0.9, color: '#c85a4a', weight: () => 1 }); }
  // the bed's niche in the back wall (right): a rounded alcove, darker, a little shelf for the nightlight
  const N = smooth([[1250, BF + 4], [1250, 500], [1300, 400], [1520, 350], [1740, 400], [1790, 500], [1790, BF + 4]]);
  BREF.niche = N;
  wash(g, N, { color: '#8a5a34', opacity: 0.6, seed: 2150, layers: 10 });
  g.save(); path(g, N); g.clip(); g.fillStyle = vGrad(g, 0, 370, 0, BF, [[0, 'rgba(50,24,10,0.45)'], [1, 'rgba(50,24,10,0.15)']]); g.fillRect(1240, 360, 560, 400); g.restore();
  bough(g, N.slice(1, -1), 26, 26, 2151, { bark: '#7a5a3c', knots: 0, lw: 1.4 });
  { const sh = rect(1270, 606, 1370, 618); woodGrain(g, sh, [1270, 606, 1370, 618], '#8a6440', 2152, { n: 4, knots: 0 }); outline(g, sh, { w: 1.3 }); }
  // the round window above the bed (the glass is painted live), with a deep earthen reveal
  const Wn = BURROW.window; solid(g, ellipse(Wn.x, Wn.y, Wn.r + 24, Wn.r + 24, 30), '#7a5034', 2153, { layers: 6 });
  bough(g, ellipse(Wn.x, Wn.y, Wn.r + 14, Wn.r + 14, 40).concat([[Wn.x + Wn.r + 14, Wn.y + 1]]), 18, 18, 2154, { bark: '#6e4c34', knots: 0, lw: 1.4 });
}
// the clean green leaf and supper on it (a sprite: o.supper = false leaves the table bare, for a leaf brought in by hand)
function burrowSupper(g) {
  // the clean green leaf, and supper on it: barley, two shiny acorns, the plumpest blackberry
  g.save(); g.translate(BURROW.leaf.x, BURROW.leaf.y); g.scale(1.2, 1.2); g.translate(-BURROW.leaf.x, -BURROW.leaf.y);
  const Lf = BURROW.leaf, lsh = smooth([[Lf.x - 120, Lf.y + 4], [Lf.x - 60, Lf.y - 22], [Lf.x + 30, Lf.y - 26], [Lf.x + 116, Lf.y - 6], [Lf.x + 128, Lf.y + 2], [Lf.x + 40, Lf.y + 22], [Lf.x - 60, Lf.y + 20]]);
  solid(g, lsh, '#6a9a48', 2204, { base: '#62904a' }); g.save(); path(g, lsh); g.clip(); pool(g, Lf.x + 20, Lf.y + 12, 120, 14, '#3e6a30', 0.4); pool(g, Lf.x - 30, Lf.y - 10, 80, 8, '#c8e0a0', 0.4); g.restore();
  penLine(g, [[Lf.x - 118, Lf.y + 3], [Lf.x + 126, Lf.y]], { w: 1.4, alpha: 0.6, color: '#3e6030' }); for (let k = -4; k <= 4; k++) penLine(g, [[Lf.x + k * 24, Lf.y + 2], [Lf.x + k * 24 + 16, Lf.y - 14]], { w: 0.9, alpha: 0.45, color: '#3e6030' });
  outline(g, lsh, { w: 1.6 });
  g.save(); g.translate(Lf.x - 70, Lf.y - 6); g.rotate(-0.12); for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) { g.fillStyle = '#e0cc80'; g.beginPath(); g.ellipse(i * 9, sd * 4, 6, 3.6, sd * 0.4, 0, TAU); g.fill(); g.strokeStyle = rgba(INKC, 0.45); g.lineWidth = 0.8; g.stroke();
    g.strokeStyle = rgba('#c8b470', 0.9); g.beginPath(); g.moveTo(i * 9 + 4, sd * 4); g.lineTo(i * 9 + 50, sd * 20); g.stroke(); } g.restore();
  acorn(g, Lf.x + 8, Lf.y - 22, 0.62, 1.4, 2205); acorn(g, Lf.x + 44, Lf.y - 18, 0.62, 1.9, 2206);
  berry(g, Lf.x + 88, Lf.y - 12, 15, 2207, 1);
  g.restore();
}
// the stump table (in front of the back wall, behind the actors)
function burrowProps(g) {
  const r = rng(2200), T = BURROW.table;
  // a woven rug under the table
  const rug = ellipse(T.x + 20, T.y + 34, 420, 64, 40); solid(g, rug, '#c8a060', 2201, { base: '#c09858' });
  g.save(); path(g, rug); g.clip(); for (let k = 0; k < 9; k++) { g.strokeStyle = rgba(['#a8483a', '#5e8a4a', '#e8d8a8'][k % 3], 0.65); g.lineWidth = 6; g.beginPath(); g.ellipse(T.x + 20, T.y + 34, 400 - k * 42, 60 - k * 6.4, 0, 0, TAU); g.stroke(); } g.restore(); outline(g, rug, { w: 1.4, a: 0.5 });
  // the stump: a cut log standing on end, bark sides, the rings on top
  const top = ellipse(T.x, T.top, T.rx, T.ry, 40), side = smooth([[T.x - T.rx, T.top], [T.x - T.rx - 6, T.y - 20], [T.x - T.rx - 20, T.y], [T.x, T.y + 10], [T.x + T.rx + 20, T.y], [T.x + T.rx + 6, T.y - 20], [T.x + T.rx, T.top]], false, 4).concat([[T.x, T.top]]);
  barkRound(g, side, [T.x - T.rx - 30, T.top, T.x + T.rx + 30, T.y + 12], 2202, { cyl: [T.x - T.rx - 20, T.x + T.rx + 20], eye: T.top, bark: '#8a6e52', ridges: 18, moss: 4 });
  outline(g, side, { w: 2 });
  solid(g, top, '#e0bc88', 2203, { base: '#d8b480' });
  g.save(); path(g, top); g.clip(); for (let k = 1; k < 9; k++) { g.strokeStyle = rgba('#a07848', 0.4); g.lineWidth = 1.4; g.beginPath(); g.ellipse(T.x + 6, T.top + 2, T.rx * k / 9, T.ry * k / 9, 0, 0, TAU); g.stroke(); }
    g.strokeStyle = rgba('#7a5434', 0.4); g.lineWidth = 2; g.beginPath(); g.moveTo(T.x + 6, T.top + 2); g.lineTo(T.x + T.rx * 0.7, T.top - T.ry * 0.5); g.stroke(); g.restore();
  outline(g, top, { w: 2 });
  // a little three-legged stool by the bed and a thimble-sized bucket by the door
  for (const [x, y] of [[1180, 800]]) { const seat = ellipse(x, y - 64, 40, 10, 20); for (const dx of [-28, 0, 26]) penLine(g, [[x + dx * 0.7, y - 60], [x + dx, y + (dx === 0 ? 6 : 0)]], { w: 7, alpha: 0.95, color: '#7a5434' }); solid(g, seat, '#a07a4e', 2208); outline(g, seat, { w: 1.4 }); }
}
// the bed: a woven grass basket heaped with thistledown (the sleeper's pillow and coverlet are drawn by cousins3)
function bedBack(g) {
  const B = BURROW.bed, s = B.s, x = B.x, y = B.y, w = 200 * s;
  // half a walnut shell for a bed: its pale inside shows above the far rim; a heap of thistledown in it
  const shell = smooth([[x - w, y - 4], [x - w * 0.96, y - 40 * s], [x - w * 0.6, y - 64 * s], [x, y - 72 * s], [x + w * 0.6, y - 64 * s], [x + w * 0.96, y - 40 * s], [x + w, y - 4], [x, y + 6]]);
  solid(g, shell, '#d8b484', 2301, { base: '#d0ac7c' }); walnut(g, shell, 2302, '#a87a4a');
  g.save(); path(g, shell); g.clip(); pool(g, x, y - 10, w * 0.9, 30 * s, '#7a5430', 0.35); g.restore(); outline(g, shell, { w: 1.8 });
  const down = fluffy(x, y - 8 * s, w * 0.94, 30 * s, 26, 0.28, 2307); solid(g, down, '#f8f4ec', 2308, { base: '#f6f0e4' });
  g.save(); path(g, down); g.clip(); const r = rng(2309); for (let k = 0; k < 70; k++) { g.strokeStyle = 'rgba(190,180,170,0.4)'; g.lineWidth = 1; g.beginPath(); g.arc(x + r.range(-w, w), y - 8 * s + r.range(-24, 24) * s, r.range(6, 16), 3.4, 6); g.stroke(); } g.restore();
  ink(g, down, { closed: true, width: 1, alpha: 0.35, seed: 2310 });
  // a sprig of heather tucked at the head end
  for (let k = 0; k < 5; k++) { const bx = x - w * 0.92 + k * 6; penLine(g, [[bx, y - 30 * s], [bx - 14 + k * 4, y - 120 * s]], { w: 1.6, alpha: 0.8, color: '#6a7a3a' }); for (let q = 0; q < 6; q++) { g.fillStyle = '#c89ac0'; g.beginPath(); g.arc(bx - 10 + k * 4 + q * 0.6, y - 70 * s - q * 8, 3.4, 0, TAU); g.fill(); } }
}
function bedFront(g) {
  const B = BURROW.bed, s = B.s, x = B.x, y = B.y, w = 200 * s;
  // the walnut's near half: a wrinkly brown lip that covers the coverlet's lowest edge, never the sleeper's face
  const fr = smooth([[x - w - 6, y - 2], [x - w * 0.5, y + 14], [x + w * 0.5, y + 14], [x + w + 6, y - 2], [x + w * 0.9, y + 46 * s], [x + w * 0.5, y + 74 * s], [x, y + 80 * s], [x - w * 0.5, y + 74 * s], [x - w * 0.9, y + 46 * s]]);
  solid(g, fr, '#a8784a', 2311, { base: '#9c7044' }); walnut(g, fr, 2312, '#6a4424');
  g.save(); path(g, fr); g.clip(); pool(g, x + w * 0.3, y + 70 * s, w, 30, '#3a2210', 0.4); pool(g, x - w * 0.3, y + 16, w * 0.6, 10, '#f0d4a8', 0.45); g.restore();
  outline(g, fr, { w: 2.2 }); penLine(g, [[x - w - 6, y - 2], [x - w * 0.5, y + 14], [x + w * 0.5, y + 14], [x + w + 6, y - 2]], { w: 3, alpha: 0.6, color: '#e8c89a' });
}
// a walnut shell's wrinkles: meandering grooves
function walnut(g, sh, seed, col) {
  const r = rng(seed), b = sh.reduce((a, [x, y]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)], [1e9, 1e9, -1e9, -1e9]);
  g.save(); path(g, sh); g.clip();
  for (let k = 0; k < 46; k++) { let x = r.range(b[0], b[2]), y = r.range(b[1], b[3]), a = r() * TAU; const pts = [[x, y]]; for (let i = 0; i < 8; i++) { a += r.gauss(0, 0.8); x += Math.cos(a) * 9; y += Math.sin(a) * 6; pts.push([x, y]); }
    g.strokeStyle = rgba(col, 0.5); g.lineWidth = r.range(1.5, 3.5); path(g, pts, false); g.stroke(); g.strokeStyle = rgba('#f0d8b0', 0.3); g.lineWidth = 1; path(g, pts.map(([px, py]) => [px - 1.5, py - 1.5]), false); g.stroke(); }
  g.restore();
}
// a woven texture inside a shape (basketry): over-under strands
function weave(g, sh, seed) {
  const r = rng(seed), b = sh.reduce((a, [x, y]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)], [1e9, 1e9, -1e9, -1e9]);
  g.save(); path(g, sh); g.clip();
  let row = 0; for (let y = b[1]; y < b[3] + 10; y += 7, row++) { g.strokeStyle = rgba('#6a4a22', 0.35); g.lineWidth = 0.9; g.beginPath(); g.moveTo(b[0], y + 3.5); g.lineTo(b[2], y + 3.5); g.stroke();
    for (let x = b[0] + (row % 2) * 7 + r.range(-2, 2); x < b[2] + 10; x += 14) { g.fillStyle = rgba(r() < 0.5 ? '#ecd49a' : '#d8bc80', 0.5); g.beginPath(); g.ellipse(x, y, 6.5, 2.6, 0.12, 0, TAU); g.fill(); } }
  for (let x = b[0]; x < b[2]; x += 28) { g.strokeStyle = rgba('#6a4a22', 0.22); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, b[1]); g.lineTo(x + 4, b[3]); g.stroke(); }
  g.restore();
}
function burrowFront(g) {
  // roots and earth framing the top corners and the bottom, nearer than the actors
  bough(g, [[-M - 60, 180], [60, 120], [200, 20], [280, -MY - 60]], 120, 80, 2401, { bark: '#6a4a32', barkK: 0.8 });
  bough(g, [[W + M + 60, 120], [1880, 40], [1800, -MY - 60]], 120, 90, 2402, { bark: '#6a4a32', barkK: 0.8 });
  const r = rng(2403); for (let k = 0; k < 10; k++) { const x = r.range(-40, 260), y = r.range(60, 200), l = r.range(40, 120); penLine(g, [[x, y], [x + r.gauss(0, 8), y + l]], { color: '#5a3c26', w: 3, alpha: 0.8, weight: (u) => 1 - u * 0.8 }); }
  const lip = smooth([[-M - 40, 1010], [500, 1020], [1100, 1012], [W + M + 40, 1018], [W + M + 40, H + MY + 40], [-M - 40, H + MY + 40]]);
  brushW(g, lip, ['#8a5a34', '#7a4e2c', '#9a6a3e'], { seed: 2404, count: 80, width: [20, 60], len: [80, 300], alpha: [0.2, 0.34], base: 0.95, under: true, angle: () => 0.01 });
  ink(g, lip.slice(0, 30), { width: 1.4, alpha: 0.5, gaps: 0.9, seed: 2405 });
}
function burrowGlaze(c, night, T) { opaqueGlaze(c, (cc) => burrowGlaze0(cc, night, T)); }
function burrowGlaze0(c, night, T) {
  const Lp = BURROW.lamp, Wn = BURROW.window, Nl = BURROW.nightlight;
  if (!night) {
    atop(c, 'soft-light', 0.25, (g) => { const rg = g.createRadialGradient(Lp.x, Lp.y + 200, 100, Lp.x, Lp.y + 200, 1800); rg.addColorStop(0, '#ffc070'); rg.addColorStop(1, '#6a6050'); BIG(g, rg); }, T);
    atop(c, 'multiply', 0.5, (g) => { const rg = g.createRadialGradient(900, 700, 300, 900, 600, 1500); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.6, '#f0d4b0'); rg.addColorStop(1, '#8a6040'); BIG(g, rg); }, T);
  } else {
    // warm-brown night: amber round the nightlight and the bed, deepening to warm umber shadows (never grey)
    atop(c, 'multiply', 0.92, (g) => { const rg = g.createRadialGradient(Nl.x + 60, Nl.y + 150, 60, Nl.x + 60, Nl.y + 160, 1500); rg.addColorStop(0, '#fff0d8'); rg.addColorStop(0.08, '#f0c088'); rg.addColorStop(0.2, '#9a5c34'); rg.addColorStop(0.36, '#5a341c'); rg.addColorStop(0.6, '#4a2a18'); rg.addColorStop(1, '#341c10'); BIG(g, rg); }, T);
    atop(c, 'soft-light', 0.3, (g) => { const rg = g.createRadialGradient(Nl.x, Nl.y + 100, 40, Nl.x, Nl.y + 100, 700); rg.addColorStop(0, '#ffb050'); rg.addColorStop(1, 'rgba(255,176,80,0)'); BIG(g, rg); }, T);
    atop(c, 'screen', 0.2, (g) => { const rg = g.createRadialGradient(Wn.x - 40, Wn.y + 260, 30, Wn.x - 60, Wn.y + 280, 360); rg.addColorStop(0, '#b4c8f0'); rg.addColorStop(1, 'rgba(180,200,240,0)'); BIG(g, rg); }, T);
  }
}
function burrowLight(g, night) {
  const Lp = BURROW.lamp, T = BURROW.table; g.save(); g.globalCompositeOperation = 'screen';
  if (!night) { pool(g, T.x, T.top + 20, 420, 160, '#ffd090', 0.32); pool(g, Lp.x, Lp.y + 160, 700, 520, '#ffc870', 0.16); pool(g, BURROW.window.x, BURROW.bed.y, 380, 120, '#fff0d0', 0.2); }
  else { pool(g, BURROW.nightlight.x, BURROW.nightlight.y + 60, 420, 320, '#ffb868', 0.34); pool(g, BURROW.bed.x - 60, BURROW.bed.y - 30, 360, 130, '#ffc078', 0.3); pool(g, BURROW.bed.x + 40, BURROW.bed.y - 10, 200, 60, '#c0d0f0', 0.16); }
  g.restore();
}
function burrowBase() {
  if (BBASE) return BBASE;
  const near = tm('burrow-near', () => hlayer((g) => { burrowRoom(g); burrowProps(g); }));
  const front = tm('burrow-front', () => hlayer((g) => burrowFront(g)));
  const B = BURROW.bed, w = 220 * B.s;
  const supper = spriteOf([BURROW.leaf.x - 170, BURROW.leaf.y - 70, BURROW.leaf.x + 170, BURROW.leaf.y + 50], (g) => burrowSupper(g));
  const bedB = spriteOf([B.x - w - 40, B.y - 200 * B.s, B.x + w + 40, B.y + 40], (g) => bedBack(g)), bedF = spriteOf([B.x - w - 20, B.y - 20, B.x + w + 20, B.y + 100 * B.s], (g) => bedFront(g));
  return (BBASE = { near, front, bedB, bedF, supper });
}
export function burrowLayers(mood = 'day') {
  const night = mood === 'night', key = night ? 'night' : 'day';
  if (BLAY[key]) return BLAY[key];
  const B = burrowBase(), near = cloneC(B.near), front = cloneC(B.front);
  burrowGlaze(near, night); burrowGlaze(front, night);
  lightPass(near, (g) => burrowLight(g, night));
  const gz = (S) => { const c = cloneC(S.c); burrowGlaze(c, night, spriteT(S)); return { ...S, c: to8(c) }; };
  const L = finish({ near, front, mood: key }); L.bedB = gz(B.bedB); L.bedF = gz(B.bedF); L.supper = gz(B.supper);
  return (BLAY[key] = L);
}
// The burrow for one frame. o: lamp 0..1 (default day 1, night 0), nightlight 0..1 (default night 1, day 0),
// bed (default true: the bed is drawn; actors(g) are drawn between its back and its woven front), behind/actors/after.
export function drawBurrow(g, t, c, mood = 'day', o = {}) {
  const L = burrowLayers(mood), night = L.mood === 'night', amb = o.ambient !== false, f = flicker(t, 2), lamp = o.lamp ?? (night ? 0 : 1), nl = o.nightlight ?? (night ? 1 : 0);
  g.fillStyle = '#3a2618'; g.fillRect(0, 0, W, H);
  drawH(g, c, L.near);
  cam(g, c, 1);
  // the window: outside, sky and wheat ears by day; the moon and stars by night
  { const Wn = BURROW.window; g.save(); g.beginPath(); g.arc(Wn.x, Wn.y, Wn.r, 0, TAU); g.clip();
    g.fillStyle = vGrad(g, 0, Wn.y - Wn.r, 0, Wn.y + Wn.r, night ? [[0, '#16223e'], [1, '#34466e']] : [[0, '#8ab4dc'], [1, '#e8eedc']]); g.fillRect(Wn.x - Wn.r, Wn.y - Wn.r, 2 * Wn.r, 2 * Wn.r);
    if (night) { twinkles(g, t, 14, { x0: Wn.x - Wn.r, x1: Wn.x + Wn.r, y0: Wn.y - Wn.r, y1: Wn.y + Wn.r * 0.4 }, 7); moonDisc(g, Wn.x + 26, Wn.y - 24, 18); glow(g, Wn.x + 26, Wn.y - 24, 60, 60, '#c8d4f0', 0.25); }
    for (let k = 0; k < 7; k++) { const x = Wn.x - Wn.r + k * 26 + 10, a = 0.03 * Math.sin(t * 0.9 + k); g.save(); g.translate(x, Wn.y + Wn.r + 10); g.rotate(a);
      g.strokeStyle = night ? '#2a3450' : '#c8a458'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -Wn.r * 0.9); g.stroke(); g.fillStyle = night ? '#34405e' : '#e0b85a';
      for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 4, -Wn.r * 0.9 - i * 9, 4, 6, sd * 0.4, 0, TAU); g.fill(); } g.restore(); }
    g.restore();
    g.save(); g.strokeStyle = 'rgba(80,52,30,0.95)'; g.lineWidth = 6; g.beginPath(); g.moveTo(Wn.x - Wn.r, Wn.y); g.lineTo(Wn.x + Wn.r, Wn.y); g.moveTo(Wn.x, Wn.y - Wn.r); g.lineTo(Wn.x, Wn.y + Wn.r); g.stroke(); g.restore(); }
  // the hazelnut lantern on its thread, and the nightlight in the niche
  { const Lp = BURROW.lamp, sw = 0.04 * Math.sin(t * 0.7); g.save(); g.translate(Lp.x, 170); g.rotate(sw); const ly = Lp.y - 170;
    penLine(g, [[0, 0], [0, ly - 34]], { w: 1.6, alpha: 0.8, color: '#4a3424', weight: () => 1 });
    const nut = smooth([[-30, ly - 30], [0, ly - 44], [30, ly - 30], [34, ly + 6], [20, ly + 30], [-20, ly + 30], [-34, ly + 6]]);
    g.fillStyle = night ? '#4a3424' : '#9a6a3a'; path(g, nut); g.fill(); g.save(); path(g, nut); g.clip(); g.fillStyle = `rgba(255,214,140,${0.2 + 0.75 * lamp * f})`; g.beginPath(); g.ellipse(0, ly, 22, 22, 0, 0, TAU); g.fill(); g.restore();
    outline(g, nut, { w: 1.6 }); g.restore();
    if (lamp > 0) { flame(g, t, Lp.x, Lp.y + 8, 16, lamp, 3); candleGlow(g, t, Lp.x, Lp.y, 420, lamp, 3); }
    const Nl = BURROW.nightlight; const cup = smooth([[Nl.x - 16, Nl.y - 14], [Nl.x + 16, Nl.y - 14], [Nl.x + 12, Nl.y + 6], [Nl.x - 12, Nl.y + 6]]); g.fillStyle = '#7a5a36'; path(g, cup); g.fill(); outline(g, cup, { w: 1.2 });
    g.fillStyle = '#f4ead0'; g.fillRect(Nl.x - 5, Nl.y - 30, 10, 18);
    if (nl > 0) { flame(g, t, Nl.x, Nl.y - 28, 14, nl, 5); candleGlow(g, t, Nl.x, Nl.y - 34, 300, nl * 0.9, 5); } }
  if (night) { // moonlight: a soft cool shaft from the round window down onto the bed
    const Wn = BURROW.window, Bd = BURROW.bed; g.save(); g.globalCompositeOperation = 'screen';
    for (const [k, a] of [[1.3, 0.06], [1, 0.08], [0.7, 0.1]]) { g.fillStyle = vGrad(g, Wn.x, Wn.y, Bd.x, Bd.y, [[0, `rgba(176,200,244,${a * 1.3})`], [1, `rgba(176,200,244,${a * 0.5})`]]);
      g.beginPath(); g.moveTo(Wn.x - Wn.r * 0.7 * k, Wn.y); g.lineTo(Wn.x + Wn.r * 0.7 * k, Wn.y); g.lineTo(Bd.x + 220 * k - 40, Bd.y + 10); g.lineTo(Bd.x - 220 * k - 40, Bd.y + 10); g.closePath(); g.fill(); }
    pool(g, Bd.x + 40, Bd.y - 20, 220, 50, '#c0d2f4', 0.22); g.restore(); }
  if (o.supper !== false) drawS(g, L.supper);
  if (o.bed !== false) drawS(g, L.bedB);
  gradeActors(g, night && o.grade !== false ? NIGHT_GRADE.burrow_night : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (o.bed !== false) drawS(g, L.bedF);
  if (night) { const Bd = BURROW.bed, Nl = BURROW.nightlight; // the bed and coverlet catch the nightlight's amber
    glow(g, Bd.x - 80, Bd.y - 70, 300, 130, '#ffb060', 0.12 * (0.9 + 0.1 * f)); glow(g, Nl.x, Nl.y - 30, 130, 120, '#ffc070', 0.12 * f); }
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) sunMotes(g, t, night ? 10 : 22, night ? { x0: 1300, x1: 1700, y0: 360, y1: 800 } : { x0: 600, x1: 1300, y0: 300, y1: 800 }, 9, night ? 0.5 : 0.8);
  if (o.after) o.after(g);
}

// ================================================================ 3. THE JOURNEY: the farmer's cart on the lane (s4, s5, s10)
// A travelling multiplane shot: the camera rides beside the cart. Planes (periodic strips, scrolling at their own
// parallax): sky (still), far hills and the town (0.05), fields and hedgerows (0.22), the lane-side hedge (0.6) - town
// houses with lit windows on 'arrival' -, the lane (1), the near verge (1.6, in front). The cart stays put on screen,
// bumping over the ruts; its wheels turn with the distance.
const JW = { far: 3200, mid: 3000, hedge: 2600, lane: 2200, verge: 2400 };
const JPAR = { far: 0.05, mid: 0.22, hedge: 0.6, lane: 1, verge: 1.6 };
const WHEEL = { x: 930, y: 800, r: 200 }, LANE_Y = 1000;
export const JOURNEY = {
  s: MS,
  basket: { x: 1310, y: 604, rx: 196, rim: 545 },                 // the cabbage basket on the cart's tail: y = the riders' root (seat)
  seats: [{ x: 1232, y: 604, s: MS }, { x: 1376, y: 606, s: MS }], // two riders side by side (cousins3 ride, facing LEFT = the way they go)
  wheel: WHEEL,
  speed: 260,                                                      // px/s of lane at the default pace
  bumpAt: (d) => { const k = d / 90; return -5 * Math.abs(Math.sin(k * 1.3)) ** 3 - 9 * Math.max(0, Math.sin(k * 0.37 + 1)) ** 16 - 2 * Math.sin(k * 3.1); },
  tiltAt: (d) => 0.006 * Math.sin(d / 90 * 0.7) + 0.01 * Math.max(0, Math.sin(d / 90 * 0.37 + 1)) ** 16,
  view: { basket: { cx: 1200, cy: 600, z: 1.7 }, ride: { cx: 1050, cy: 640, z: 1.35 } },   // close on the riders / the ride with the wheel
  horse: { x: 150, y: 1000 },                                      // the cart-horse's hindquarters at the left edge (plodding with the lane)
};
const JLAY = {}; const JBASE = {}; const JWIN = [], JLAMP = [];
function stripCanvas(w, y0, y1) { const c = canvas(w * RES, (y1 - y0) * RES, false), g = c.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, -y0 * RES); return { c, g, w, y0, y1 }; }
// paint fn(g, x0) three times so the strip wraps seamlessly (fn paints within [x0, x0 + w])
function wrapPaint(st, fn) { for (const dx of [-st.w, 0, st.w]) { st.g.save(); st.g.translate(dx, 0); fn(st.g); st.g.restore(); } }
function drawStrip(g, st, off) { const o = ((off % st.w) + st.w) % st.w; for (let x = -o - st.w; x < W + M + st.w; x += st.w) if (x + st.w > -M - 20 && x < W + M + 20) g.drawImage(st.c, x, st.y0, st.w, st.y1 - st.y0); }
function townFar(g, x, y, s, seed, haze, hc, lit = 0) {
  const r = rng(seed), col = (c) => mix(c, hc, haze);
  // a little town on its hill: roofs, a church spire, chimneys; lit windows at night
  hillBand(g, smooth([[x - 420 * s, y + 20], [x - 200 * s, y - 30 * s], [x + 200 * s, y - 34 * s], [x + 440 * s, y + 20]], false, 6), y + 80, [col('#a8b090'), col('#b4b898')], seed, { inkA: 0.15, base: 0.8 });
  for (let i = 0; i < 16; i++) { const bx = x - 300 * s + i * 40 * s + r.gauss(0, 6), bh = r.range(40, 90) * s, bw = r.range(30, 46) * s, by = y - 20 * s + Math.abs(i - 8) * 2 * s;
    g.fillStyle = col(r.pick(['#e8dcc4', '#d8c8a8', '#e4d0b4', '#c8b8a0'])); g.fillRect(bx - bw / 2, by - bh, bw, bh);
    g.fillStyle = col(r.pick(['#a86a50', '#8a6a5a', '#9a5a48', '#7a6a6a'])); g.beginPath(); g.moveTo(bx - bw / 2 - 3, by - bh); g.lineTo(bx, by - bh - bw * 0.6); g.lineTo(bx + bw / 2 + 3, by - bh); g.fill();
    if (lit) for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(255,${190 + q * 10},110,${lit * r.range(0.6, 1)})`; g.fillRect(bx - bw * 0.3 + q * bw * 0.25, by - bh * r.range(0.3, 0.7), 3.5 * s, 5 * s); } }
  const sx = x + 60 * s, sy = y - 40 * s; g.fillStyle = col('#d8ccb4'); g.fillRect(sx - 14 * s, sy - 110 * s, 28 * s, 110 * s); g.fillStyle = col('#8a7a70'); g.beginPath(); g.moveTo(sx - 16 * s, sy - 110 * s); g.lineTo(sx, sy - 190 * s); g.lineTo(sx + 16 * s, sy - 110 * s); g.fill();
  ink(g, [[sx - 16 * s, sy - 110 * s], [sx, sy - 190 * s], [sx + 16 * s, sy - 110 * s]], { width: 0.8, alpha: 0.4 * (1 - haze), seed });
}
function journeyStrips(kind) {
  if (JBASE[kind]) return JBASE[kind];
  const town = kind === 'town', r = rng(kind.length + 3100);
  // far: soft hills, and the town on its hill (far off on the way; big and near on arrival)
  const far = stripCanvas(JW.far, 300, 800);
  wrapPaint(far, (g) => {
    hillBand(g, hillLine(-40, JW.far + 40, 560, 80, 3, 40, 0.0019), 800, ['#a8bca8', '#b4c4ac', '#9cb4a4'], 3101, { inkA: 0.15, base: 0.7 });
    hillBand(g, hillLine(-40, JW.far + 40, 610, 50, 7, 30, 0.0031), 800, ['#a8b888', '#b4c08c', '#c4c490'], 3102, { inkA: 0.2, base: 0.75 });
    townFar(g, 700, 590, town ? 1.6 : 1, 3103, town ? 0.15 : 0.45, '#d4dcd4', town ? 1 : 0);
    for (let x = 1500; x < 3000; x += 160) roundTree(g, x + r.range(-40, 40), 626, r.range(24, 40), 3104 + x, { haze: 0.45, hazeCol: '#c8d4c4', tall: 1.1, inkA: 0.2 });
  });
  // mid: a patchwork of fields with hedgerows and round trees
  const mid = stripCanvas(JW.mid, 480, 860);
  wrapPaint(mid, (g) => {
    const cols = town ? [['#b8b494', '#aaa888'], ['#c4bc9a', '#b4ac8c']] : [['#d8c07a', '#e0cc88'], ['#9cb46c', '#a8bc78'], ['#c8b46c', '#d4c07c'], ['#8aa862', '#98b06c']];
    for (let i = 0; i < 12; i++) { const x0 = i * JW.mid / 12, x1 = x0 + JW.mid / 12 + 4, c = cols[i % cols.length];
      const sh = [[x0, 650 + 10 * Math.sin(i)], [x1, 650 + 10 * Math.sin(i + 1)], [x1, 860], [x0, 860]]; brushW(g, sh, c.concat([shade(c[0], 0.1)]), { seed: 3110 + i, count: 30, width: [12, 30], len: [40, 160], alpha: [0.2, 0.36], base: 0.92, under: true, angle: () => 0.02 }); }
    for (let i = 0; i < 12; i++) hedge(g, i * JW.mid / 12, i * JW.mid / 12 + JW.mid / 12, 662, 24, 3130 + i, { haze: 0.25, hazeCol: '#d0d8c8', inkA: 0.3, blossom: !town });
    for (let x = 100; x < JW.mid; x += r.range(220, 420)) roundTree(g, x, 672, r.range(36, 64), 3150 + Math.round(x), { haze: 0.2, hazeCol: '#d0d8c8', tall: 1.15, inkA: 0.35 });
    if (!town) for (let i = 0; i < 4; i++) cottageFar(g, 400 + i * 700, 676, 0.6, 3170 + i, { haze: 0.2, hazeCol: '#d8dcd0' });
  });
  // hedge: the lane-side hedgerow (country) or the first town houses (arrival)
  const hdg = stripCanvas(JW.hedge, 200, 880);
  wrapPaint(hdg, (g) => {
    if (!town) {
      const top = []; for (let x = -40; x <= JW.hedge + 40; x += 40) top.push([x, 700 + 30 * Math.sin(x * 0.006) + 24 * noise1(x * 0.01, 3180)]);
      const body = top.concat([[JW.hedge + 40, 880], [-40, 880]]); solid(g, body, '#5a7a3e', 3181, { base: '#56743c' });
      for (let x = 0; x < JW.hedge; x += 70) leafClump(g, x + r.range(-20, 20), 712 + 30 * Math.sin(x * 0.006) + r.range(0, 30), r.range(44, 64), 3182 + x, { cols: ['#5e7a3e', '#6d8744', '#58703a', '#7a9048'] });
      for (let x = 30; x < JW.hedge; x += 90) leafClump(g, x + r.range(-20, 20), 780 + r.range(0, 30), r.range(40, 56), 3400 + x, { dark: 0.25 });
      for (let x = 200; x < JW.hedge; x += 900) { bough(g, [[x, 830], [x + 10, 600], [x - 10, 420]], 40, 16, 3450 + x, { bark: '#7a6a56' }); for (const [dx, dy, rr] of [[-60, 420, 90], [50, 400, 100], [0, 330, 90], [-20, 500, 80], [70, 500, 70]]) leafClump(g, x + dx, dy, rr, 3460 + x + dx); }
      for (let i = 0; i < 60; i++) { const x = r.range(0, JW.hedge), y = r.range(700, 810); if (i % 3 === 0) { for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.fillStyle = 'rgba(248,214,224,0.95)'; g.beginPath(); g.ellipse(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7, 5, a, 0, TAU); g.fill(); } g.fillStyle = '#e8c860'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } else berry(g, x, y, 8, 3500 + i, r() < 0.7 ? 1 : 0.2); }
      const foot = smooth([[-40, 830], [JW.hedge + 40, 830], [JW.hedge + 40, 880], [-40, 880]]); brushW(g, foot, ['#6a8a46', '#7a9a4e', '#86a058'], { seed: 3183, count: 60, width: [20, 50], len: [60, 200], alpha: [0.2, 0.34], base: 0.9, under: true });
    } else {
      // the edge of town: tall old houses, warm windows, a lamp post
      for (let i = 0; i < 6; i++) { const x0 = i * JW.hedge / 6 + 10, w = JW.hedge / 6 - 20, top = 330 + (i % 3) * 50, wall = rect(x0, top, x0 + w, 860);
        const wc = r.pick(['#d8c4a0', '#c8a888', '#dcc8a8', '#b89878']); solid(g, wall, wc, 3190 + i, { base: wc });
        g.save(); path(g, wall); g.clip(); for (let y = top; y < 860; y += 22) for (let x = x0 + ((y / 22) % 2) * 20; x < x0 + w; x += 40) { g.strokeStyle = rgba(shade(wc, 0.3), 0.35); g.lineWidth = 1; g.strokeRect(x, y, 40, 22); } g.restore();
        outline(g, wall, { w: 1.6 });
        for (let q = 0; q < 2; q++) { const wx = x0 + w * (0.22 + q * 0.4), wy = top + 80, win = rect(wx, wy, wx + w * 0.2, wy + 120); if (!JWIN.some((v) => v[0] === wx)) JWIN.push([wx, wy, w * 0.2, 120]); g.fillStyle = '#f8c878'; path(g, win); g.fill(); g.save(); path(g, win); g.clip(); pool(g, wx + w * 0.1, wy + 60, 60, 80, '#fff0c0', 0.7); g.restore();
          g.strokeStyle = '#5a4030'; g.lineWidth = 3; g.strokeRect(wx, wy, w * 0.2, 120); g.beginPath(); g.moveTo(wx + w * 0.1, wy); g.lineTo(wx + w * 0.1, wy + 120); g.moveTo(wx, wy + 60); g.lineTo(wx + w * 0.2, wy + 60); g.stroke(); }
        const dr = rect(x0 + w * 0.36, 700, x0 + w * 0.64, 860); solid(g, dr, r.pick(['#3e6a5a', '#6a3a34', '#2e4a6a']), 3200 + i); outline(g, dr, { w: 1.4 });
        const ch = rect(x0 + w * 0.7, top - 60, x0 + w * 0.82, top); solid(g, ch, '#a87a60', 3210 + i); outline(g, ch, { w: 1.2 });
        if (i % 2 === 0) { const rf = [[x0 - 14, top + 4], [x0 + w / 2, top - w * 0.42], [x0 + w + 14, top + 4]]; solid(g, rf, '#8a5a48', 3215 + i); g.save(); path(g, rf); g.clip(); for (let y = top - w * 0.42; y < top; y += 14) { g.strokeStyle = rgba('#4a2a20', 0.4); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 - 20, y); g.lineTo(x0 + w + 20, y); g.stroke(); } g.restore(); outline(g, rf, { w: 1.8 }); }
        else { const rf = rect(x0 - 10, top - 26, x0 + w + 10, top + 4); solid(g, rf, '#6a5a58', 3215 + i); outline(g, rf, { w: 1.6 }); } }
      for (const x of [JW.hedge * 0.33, JW.hedge * 0.83]) { if (!JLAMP.includes(x)) JLAMP.push(x); penLine(g, [[x, 860], [x, 520]], { w: 9, alpha: 1, color: '#2e2a2a', weight: () => 1 }); const lm = smooth([[x - 24, 520], [x + 24, 520], [x + 16, 470], [x - 16, 470]]); g.fillStyle = '#ffe0a0'; path(g, lm); g.fill(); outline(g, lm, { w: 2 }); }
    }
  });
  // the lane: earth with two ruts, a grassy hump down the middle, stones
  const lane = stripCanvas(JW.lane, 820, 1140);
  wrapPaint(lane, (g) => {
    const L = rect(-40, 830, JW.lane + 40, 1140);
    brushW(g, L, town ? ['#b8aa94', '#a89c88', '#c4b8a0'] : ['#c8aa7c', '#b89a6c', '#d4b88a', '#a88c62'], { seed: 3220, count: 160, width: [16, 50], len: [80, 300], alpha: [0.2, 0.34], base: 0.95, under: true, angle: () => 0.005 });
    if (town) { for (let y = 840; y < 1140; y += 30) for (let x = ((y / 30) % 2) * 22; x < JW.lane; x += 44) stone(g, x, y, 40 + (y - 840) * 0.04, 14 + (y - 840) * 0.03, r.pick(['#a8a094', '#b4ac9c', '#9c968a', '#c0b8a8']), 3230 + x + y, { lw: 0.8, inkA: 0.45 }); }
    else { for (const [y0, y1] of [[900, 940], [1040, 1100]]) { g.fillStyle = 'rgba(110,80,50,0.18)'; g.fillRect(-40, y0, JW.lane + 80, y1 - y0); }
      LM.tallGrass(g, 0, JW.lane, 980, 40, 200, 3240, { sc: 1 }); pebbles(g, 90, { x0: 0, x1: JW.lane, y0: 850, y1: 1120 }, 3250, 1); }
    g.fillStyle = rgba('#6a8a46', 0.85); g.fillRect(-40, 826, JW.lane + 80, 8);
  });
  // the near verge: tall grasses, cow parsley, a foxglove (in front of everything, low)
  const verge = stripCanvas(JW.verge, 760, 1140);
  wrapPaint(verge, (g) => {
    for (let x = 60; x < JW.verge; x += r.range(160, 340)) bladeTuft(g, x, 1140, r.range(140, 260), 3260 + Math.round(x), town ? ['#6a7a5a', '#5a6a4a', '#7a8a62'] : undefined);
    if (!town) for (let i = 0; i < 5; i++) { const x = 200 + i * 470 + r.range(-60, 60); const fy = 1140 - r.range(110, 160); penLine(g, [[x, 1140], [x + 4, fy]], { w: 3, alpha: 0.8, color: '#5a7a3e' }); LM.flowerAt(g, x + 4, fy, 2.2, i % 2 ? 3 : 1, 3280 + i); }
  });
  return (JBASE[kind] = { far, mid, hedge: hdg, lane, verge });
}
// a cabbage head: layers of crinkly pale-green leaves round a tight heart
function cabbage(g, x, y, R, seed) {
  const r = rng(seed);
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.7, lx = x + Math.cos(a) * R * 0.45, ly = y + Math.sin(a) * R * 0.25 + R * 0.15, sh = fluffy(lx, ly, R * 0.75, R * 0.6, 10, 0.12, seed + k, a);
    solid(g, sh, r.pick(['#8ab868', '#9cc47a', '#7aa85a']), seed + k, { layers: 4 }); g.strokeStyle = rgba('#e8f4d0', 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + R * 0.2); g.lineTo(lx + Math.cos(a) * R * 0.5, ly + Math.sin(a) * R * 0.3); g.stroke(); ink(g, sh, { closed: true, width: 1, alpha: 0.5, seed: seed + 10 + k }); }
  const heart = ellipse(x, y - R * 0.05, R * 0.55, R * 0.5, 20); solid(g, heart, '#c8e0a0', seed + 20, { layers: 4 }); pool(g, x - R * 0.15, y - R * 0.2, R * 0.25, R * 0.2, '#f4fae0', 0.6); ink(g, heart, { closed: true, width: 1.2, alpha: 0.6, seed: seed + 21 });
}
function cartWheel(g, R) {
  // drawn about (0, 0): an iron tyre, a wooden felloe, twelve spokes, a hub
  const ring = (r0, r1, col, seed) => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.arc(0, 0, r1, 0, TAU, true); g.fill(); };
  ring(R, R - 12, '#3a3430'); ring(R - 12, R - 40, '#9a7048');
  g.save(); g.beginPath(); g.arc(0, 0, R - 12, 0, TAU); g.arc(0, 0, R - 40, 0, TAU, true); g.clip(); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; g.strokeStyle = rgba('#5a3a22', 0.3); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R - 18 - (k % 4) * 5, a, a + 0.12); g.stroke(); } for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.6; g.beginPath(); g.moveTo(Math.cos(a) * (R - 12), Math.sin(a) * (R - 12)); g.lineTo(Math.cos(a) * (R - 40), Math.sin(a) * (R - 40)); g.stroke(); } g.restore();
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, sp = [[Math.cos(a - 0.05) * 34, Math.sin(a - 0.05) * 34], [Math.cos(a - 0.025) * (R - 38), Math.sin(a - 0.025) * (R - 38)], [Math.cos(a + 0.025) * (R - 38), Math.sin(a + 0.025) * (R - 38)], [Math.cos(a + 0.05) * 34, Math.sin(a + 0.05) * 34]];
    g.fillStyle = '#a87a4e'; path(g, sp); g.fill(); g.strokeStyle = rgba('#f0d0a0', 0.4); g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * (R - 44), Math.sin(a) * (R - 44)); g.stroke(); outline(g, sp, { w: 1.3, a: 0.7 }); }
  g.fillStyle = '#8a6440'; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); g.fillStyle = '#3a3430'; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.fillStyle = '#6a625a'; g.beginPath(); g.arc(-5, -5, 9, 0, TAU); g.fill();
  g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 2; for (const rr of [R, R - 12, R - 40, 44]) { g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); }
}
// the cart's body: the side boards with stakes and irons, its load (sacks, a churn), the shafts going off to the horse
function cartBody(g) {
  const r = rng(3300), y0 = 636, y1 = 770, x0 = 340, x1 = 1560;
  // shafts out to the left (the horse is off the frame)
  for (const [dy, w] of [[0, 16], [26, 18]]) { const sh = smooth([[x0 + 40, 722 + dy], [-M - 60, 770 + dy * 1.4], [-M - 60, 770 + dy * 1.4 + w], [x0 + 40, 722 + dy + w]]); woodGrain(g, sh, [-M - 60, 720, x0 + 40, 800], '#8a6440', 3301 + dy, { n: 4, knots: 0 }); outline(g, sh, { w: 1.6 }); }
  // the load behind the side boards: a sack, a churn, a crate of cabbages
  const sack = smooth([[520, 650], [530, 520], [580, 480], [640, 500], [660, 560], [650, 650]]); solid(g, sack, '#d8c49a', 3302); hatch(g, sack, { color: '#8a7450', count: 80, len: 8, width: 0.8, alpha: 0.35, seed: 3303 }); outline(g, sack, { w: 1.8 }); penLine(g, [[570, 500], [610, 510]], { w: 4, alpha: 0.9, color: '#8a6a3a' });
  const churn = smooth([[720, 650], [716, 520], [740, 500], [744, 470], [800, 470], [804, 500], [828, 520], [824, 650]]); solid(g, churn, '#c8ccd0', 3304); roundShade(g, churn, 716, 828, 0.9); outline(g, churn, { w: 1.8 }); g.fillStyle = '#9aa0a8'; g.fillRect(740, 462, 64, 10);
  const crate = rect(880, 520, 1080, 650); woodGrain(g, crate, [880, 520, 1080, 650], '#b89060', 3305, { n: 10, knots: 1 }); outline(g, crate, { w: 1.8 });
  for (const [x, y, R] of [[920, 520, 42], [990, 508, 46], [1050, 522, 40]]) cabbage(g, x, y, R, 3306 + x);
  // the side boards
  const side = [[x0, y0], [x1, y0 - 6], [x1 + 10, y1 - 10], [x0 + 20, y1]];
  woodGrain(g, side, [x0, y0 - 10, x1 + 10, y1], '#a8784a', 3310, { n: 30, knots: 3 });
  for (let k = 1; k < 4; k++) { const y = y0 + k * (y1 - y0) / 4; penLine(g, [[x0 + 6, y], [x1 + 4, y - 4]], { w: 1.6, alpha: 0.6, color: INKC, weight: () => 1 }); g.strokeStyle = 'rgba(250,224,180,0.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 6, y + 2); g.lineTo(x1 + 4, y - 2); g.stroke(); }
  for (const x of [x0 + 30, 760, 1180, x1 - 20]) { const st = rect(x - 12, y0 - 30, x + 12, y1 + 4); woodGrain(g, st, [x - 12, y0 - 30, x + 12, y1 + 4], '#8a5e38', 3320 + x, { a: Math.PI / 2, n: 5, knots: 0 }); outline(g, st, { w: 1.6 }); g.fillStyle = '#3a3430'; for (const y of [y0 + 10, y1 - 20]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } }
  g.save(); path(g, side); g.clip(); g.fillStyle = vGrad(g, 0, y0, 0, y1, [[0, 'rgba(255,240,210,0.18)'], [1, 'rgba(40,20,10,0.3)']]); g.fillRect(x0, y0 - 10, x1 - x0 + 20, y1 - y0 + 20); g.restore();
  outline(g, side, { w: 2.4 });
  // the undercarriage and the axle bed
  const bed = rect(x0 + 60, y1, x1 - 40, y1 + 26); solid(g, bed, '#5a4230', 3330); outline(g, bed, { w: 1.6 });
  void r;
}
// the cabbage basket: the back (inside, with cabbages behind the riders) and the front (wicker, in front of them)
function basketBack(g) {
  const B = JOURNEY.basket, x = B.x, y = B.rim, w = B.rx;
  const inside = ellipse(x, y, w, 26, 40); solid(g, inside, '#5a4024', 3340); weave(g, inside, 3341);
  for (const [dx, dy, R] of [[-150, -10, 56], [154, -14, 58], [-60, -30, 44], [70, -34, 46], [0, -40, 40]]) cabbage(g, x + dx, y + dy, R, 3342 + dx);
}
function basketFront(g) {
  const B = JOURNEY.basket, x = B.x, y = B.rim, w = B.rx;
  // the wicker front: from the rim (at the riders' paws) down into the cart, slightly bellied
  const fr = smooth([[x - w - 4, y], [x - w * 0.5, y + 22], [x + w * 0.5, y + 22], [x + w + 4, y], [x + w - 14, y + 150], [x, y + 160], [x - w + 14, y + 150]]);
  solid(g, fr, '#c49a5e', 3350, { base: '#bc9458' }); weave(g, fr, 3351);
  g.save(); path(g, fr); g.clip(); pool(g, x + 60, y + 140, w, 50, '#4a2e14', 0.35); pool(g, x - 60, y + 30, w * 0.7, 20, '#fff0c8', 0.3); g.restore();
  outline(g, fr, { w: 2.2 });
  // the rim: a thick twisted willow band (the riders' paws rest on it)
  const rim = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * (1 - i / 30); rim.push([x + Math.cos(a) * (w + 4), y + Math.sin(-a) * -0 + 22 * Math.sin(Math.PI * i / 30)]); }
  penLine(g, rim, { w: 14, alpha: 1, color: '#a8804a', weight: () => 1 }); for (let i = 0; i < 30; i += 2) { const [px, py] = rim[i]; g.strokeStyle = rgba('#6a4a24', 0.6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px - 6, py - 6); g.lineTo(px + 6, py + 6); g.stroke(); }
  penLine(g, rim.map(([px, py]) => [px, py - 6]), { w: 1.6, alpha: 0.7, color: INKC }); penLine(g, rim.map(([px, py]) => [px, py + 7]), { w: 1.6, alpha: 0.7, color: INKC });
  // a handle each side, and one big cabbage leaf flopped over the front
  const lf = smooth([[x + 90, y + 18], [x + 150, y + 10], [x + 176, y + 60], [x + 140, y + 96], [x + 100, y + 70]]); solid(g, lf, '#8ab868', 3352, { layers: 4 }); penLine(g, [[x + 100, y + 22], [x + 150, y + 80]], { w: 1.4, alpha: 0.6, color: '#e8f4d0' }); outline(g, lf, { w: 1.4 });
}
// the gentle cart-horse: a chestnut rump with a breeching strap, the far hind leg (the near leg and the tail are live)
const HCOL = '#9a6038';
function horseBody(g) {
  const body = smooth([[-M - 80, 440], [-40, 392], [120, 372], [250, 408], [320, 490], [336, 600], [300, 700], [210, 742], [60, 748], [-M - 80, 752]]);
  solid(g, body, HCOL, 3403, { base: shade(HCOL, 0.05) }); roundShade(g, body, -200, 340, 0.9, 0.62, '255,224,180');
  g.save(); path(g, body); g.clip(); g.fillStyle = 'rgba(255,230,190,0.25)'; g.beginPath(); g.ellipse(170, 450, 110, 50, -0.3, 0, TAU); g.fill();
  for (let i = 0; i < 40; i++) { const x = -100 + i * 11, y = 420 + (i % 5) * 60; g.strokeStyle = 'rgba(80,40,20,0.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + 30, x + 14, y + 70); g.stroke(); } g.restore();
  outline(g, body, { w: 2.2 });
  // the breeching strap round the rump, and its brass ring, to the shafts
  const st = smooth([[-M - 80, 610], [100, 596], [250, 560], [326, 540], [330, 568], [256, 592], [110, 626], [-M - 80, 640]]); solid(g, st, '#4a2e1e', 3404); outline(g, st, { w: 1.4 });
  g.strokeStyle = '#d8b050'; g.lineWidth = 5; g.beginPath(); g.arc(250, 580, 12, 0, TAU); g.stroke();
}
function horseLive(g, t, dist, ph, part) {
  // the tail, swishing gently
  const sw = 26 * Math.sin(t * 1.2) + 10 * Math.sin(t * 2.7);
  if (part === 'front') for (let i = 0; i < 9; i++) { const d = (i - 4) * 6; g.strokeStyle = i % 3 ? '#4a2c1a' : '#6a4228'; g.lineWidth = 12 - Math.abs(i - 4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(318 + d * 0.3, 450); g.bezierCurveTo(350 + d, 560, 340 + sw * 0.5 + d, 680, 330 + sw + d * 1.4, 810 + Math.abs(d)); g.stroke(); }
  // the hind legs, plodding in turn: thigh, gaskin, the hock bending back, cannon, a feathered fetlock, a big hoof
  const leg = (ox, p, col, back) => { const lift = Math.max(0, Math.sin(p)) * 30, sw = 34 * Math.cos(p), fx = 262 + ox + sw, fy = 994 - lift, kx = 316 + ox + sw * 0.5, ky = 838 - lift * 0.4;
    const sh = smooth([[170 + ox, 600], [318 + ox, 610], [336 + ox, 720], [kx + 18, ky - 10], [kx + 6, ky + 30], [fx + 22, fy - 70], [fx - 16, fy - 70], [kx - 30, ky + 10], [250 + ox, 760], [196 + ox, 700]]);
    g.fillStyle = col; path(g, sh); g.fill(); if (!back) { g.fillStyle = 'rgba(255,226,186,0.25)'; g.beginPath(); g.ellipse(270 + ox, 650, 46, 30, -0.4, 0, TAU); g.fill(); } outline(g, sh, { w: back ? 1.4 : 1.8 });
    for (let i = 0; i < 12; i++) { const a = -0.5 + i / 11, x = fx + a * 40; g.strokeStyle = i % 2 ? '#f4ecdc' : '#dcd0bc'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x * 0.8 + (fx + 3) * 0.2, fy - 72); g.quadraticCurveTo(x + a * 10, fy - 40, x + a * 14, fy - 18); g.stroke(); }
    const hf = smooth([[fx - 30, fy], [fx - 24, fy - 22], [fx + 26, fy - 22], [fx + 32, fy]]); g.fillStyle = '#3a2a22'; path(g, hf); g.fill(); outline(g, hf, { w: 1.4 }); };
  if (part === 'back') leg(-90, ph + Math.PI, shade(HCOL, 0.3), true); else leg(0, ph, shade(HCOL, 0.04), false);
  void dist;
}
function journeyBase() {
  if (JBASE.cart) return JBASE.cart;
  const body = spriteOf([-M - 60, 440, 1600, 810], (g) => cartBody(g));
  const R = WHEEL.r, wc = canvas((2 * R + 8) * RES, (2 * R + 8) * RES, false), wg = wc.getContext('2d'); wg.setTransform(RES, 0, 0, RES, (R + 4) * RES, (R + 4) * RES); cartWheel(wg, R);
  const B = JOURNEY.basket, bb = spriteOf([B.x - B.rx - 80, B.rim - 120, B.x + B.rx + 80, B.rim + 40], (g) => basketBack(g)), bf = spriteOf([B.x - B.rx - 30, B.rim - 30, B.x + B.rx + 30, B.rim + 170], (g) => basketFront(g));
  const horse = spriteOf([-M - 80, 300, 380, 1010], (g) => horseBody(g));
  return (JBASE.cart = { body, wheel: { c: wc, R }, bb, bf, horse });
}
const JMOOD = { day: 'morning', arrival: 'night', return: 'late' };
export function journeyLayers(mood = 'day') {
  const key = JMOOD[mood] ? mood : 'day'; if (JLAY[key]) return JLAY[key];
  const m = MD(JMOOD[key]), kind = key === 'arrival' ? 'town' : 'country', P = journeyStrips(kind), C = journeyBase();
  const sky = tm('journey-sky', () => hlayer((g) => skyOut(g, m, { hz: 700, seed: 3001 })));
  const gzS = (st, sd, k = 1) => { const c = cloneC(st.c); glazeOut(c, m, sd, (g) => g.setTransform(RES, 0, 0, RES, 0, -st.y0 * RES)); if (k < 1) hazeBand(c, m, st.y0, st.y1, 1, (g) => g.setTransform(RES, 0, 0, RES, 0, -st.y0 * RES)); return { ...st, c: to8(c), g: null }; };
  const gz = (S, sd) => { const c = cloneC(S.c); glazeOut(c, m, sd, spriteT(S)); return { ...S, c: to8(c) }; };
  const wheel = (() => { const c = cloneC(C.wheel.c), R = C.wheel.R; glazeOut(c, m, 3009, (g) => g.setTransform(RES, 0, 0, RES, (R + 4 - WHEEL.x) * RES, (R + 4 - WHEEL.y) * RES)); return { c: to8(c), R }; })();
  const L = { mood: key, m, sky: to8(sky), far: gzS(P.far, 3002, 0.5), mid: gzS(P.mid, 3003, 0.8), hedge: gzS(P.hedge, 3004), lane: gzS(P.lane, 3005), verge: gzS(P.verge, 3006),
    body: gz(C.body, 3007), bb: gz(C.bb, 3008), bf: gz(C.bf, 3010), horse: gz(C.horse, 3011), wheel };
  L.skyMask = null;
  return (JLAY[key] = L);
}
// The journey for one frame. o: dist (px of lane travelled; default t * JOURNEY.speed), dir (1: going LEFT, the way
// the rigs face; -1: the whole picture mirrored, going RIGHT, e.g. her ride home), actors(g) (drawn INSIDE the basket:
// after its back and cabbages, before its wicker front, already moved by the bump: use JOURNEY.seats as they are),
// behind(g), after(g), ambient.
export function drawJourney(g, t, c, mood = 'day', o = {}) {
  const L = journeyLayers(mood), m = L.m, night = isNight(m), dist = o.dist ?? t * JOURNEY.speed, dir = o.dir ?? 1, amb = o.ambient !== false;
  g.save();
  if (dir < 0) { g.translate(W, 0); g.scale(-1, 1); }
  drawH(g, c, L.sky);
  cam(g, c, 1);
  if (night) { softStarsMasked(g, t); LM.drawMoon(g, 1500, 170, 40, 0.5, 1); }
  for (const k of ['far', 'mid', 'hedge', 'lane']) drawStrip(g, L[k], -dist * JPAR[k]);
  // the cart: shadow, body, the wheel turning, the basket (all bumping together)
  const bump = JOURNEY.bumpAt(dist), tilt = JOURNEY.tiltAt(dist);
  g.save(); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(10px)'; g.fillStyle = rgba(night ? '#2a3050' : '#5a4a30', 0.4); g.beginPath(); g.ellipse(980, LANE_Y + 4, 720, 24, 0, 0, TAU); g.fill(); g.restore();
  // the horse (plodding: its rump rises and falls a touch with each step), under the shafts
  { const ph = dist / 110, hb = -6 * Math.abs(Math.sin(ph)), gr = night ? NIGHT_GRADE.journey_arrival : null;
    gradeActors(g, gr, (gg) => { gg.save(); gg.translate(0, hb); horseLive(gg, t, dist, ph, 'back'); gg.restore(); });
    g.save(); g.translate(0, hb); drawS(g, L.horse); g.restore();
    gradeActors(g, gr, (gg) => { gg.save(); gg.translate(0, hb); horseLive(gg, t, dist, ph, 'front'); gg.restore(); }); }
  g.save(); g.translate(WHEEL.x, WHEEL.y + bump); g.rotate(tilt); g.translate(-WHEEL.x, -WHEEL.y);
  drawS(g, L.body);
  drawS(g, L.bb);
  gradeActors(g, night && o.grade !== false ? NIGHT_GRADE.journey_arrival : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  drawS(g, L.bf);
  g.restore();
  { const R = L.wheel.R, a = -dist / R; g.save(); g.translate(WHEEL.x, WHEEL.y + bump * 0.3); g.rotate(a); g.drawImage(L.wheel.c, -R - 4, -R - 4, 2 * R + 8, 2 * R + 8); g.restore(); }
  drawStrip(g, L.verge, -dist * JPAR.verge);
  if (amb) {
    if (night) { const off = -dist * JPAR.hedge, wr = (x) => ((x + off) % JW.hedge + JW.hedge) % JW.hedge;
      for (const [wx, wy, ww, wh] of JWIN) for (const k of [-1, 0]) { const x = wr(wx) + k * JW.hedge; if (x < -M - 200 || x > W + M) continue; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,180,90,0.55)'; g.fillRect(x + 3, wy + 3, ww - 6, wh - 6); g.restore(); glow(g, x + ww / 2, wy + wh / 2, ww * 1.6, wh, '#ffb860', 0.2 * flicker(t, wx)); }
      for (const lx of JLAMP) for (const k of [-1, 0]) { const x = wr(lx) + k * JW.hedge; glow(g, x, 495, 150, 150, '#ffc870', 0.3 * flicker(t, lx)); glow(g, x, 860, 200, 30, '#ffc870', 0.15); } }
    else { butterflies(g, t, 2, { x0: 200, x1: 1700, y0: 380, y1: 640 }, 4, 1, 1.4); sunMotes(g, t, 20, { x0: 200, x1: 1800, y0: 300, y1: 800 }, 5, 0.7);
      // dust puffing up behind the wheel
      g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { const u = ((t * 1.3 + i / 5) % 1); pool(g, WHEEL.x + 160 + u * 260, LANE_Y - 10 - u * 50, 30 + u * 50, 16 + u * 24, '#f0e0c0', 0.25 * (1 - u)); } g.restore(); }
  }
  if (o.after) o.after(g);
  g.restore();
}
function softStarsMasked(g, t) { g.save(); g.beginPath(); g.rect(-M, -MY, LW, 600); g.clip(); LM.softStars(g, t, 1, -99); g.restore(); }

// ================================================================ 4. TOWN: the grand house's wall at mouse level (s5 arrival, s9 goodbye)
const TF = 772, TCORNER = 1400;
export const TOWN = {
  s: MS,
  crack: { x: 760, y: TF, w: 180, h: 160 },                       // the crack in the wall's foot (they creep in here); its inside is dark
  creep: { x: 1180, y: TF + 50, s: MS },                          // along the wall's foot toward the crack (walk LEFT to crack.x)
  corner: { x: TCORNER },                                         // the house's corner: the lane and the town open beyond it
  hug: [{ x: 1400, y: 846, s: MS }],                              // goodbye, nose to nose on the flags: she here facing RIGHT, he to her right facing LEFT (align the noses)
  window: { x0: 120, x1: 760, sill: 236 },                        // the lit window high up (its bottom panes and sill)
  lamp: { x: 1730, y: 420 },
  cart: { x: 1790, y: 772 },                                      // dawn: the farmer's cart waiting far down the lane (o.cart)
  groundAt: (x) => TF + 50 + (x > TCORNER ? 10 : 0),
  view: { crack: { cx: 900, cy: 680, z: 1.8 }, hug: { cx: 1440, cy: 700, z: 1.8 } },   // hero framings
};
const TLAY = {}; let TBASE = null;
function townBack(g) {
  // beyond the corner: the street's far houses, roofs and chimneys, a church tower
  const r = rng(4100);
  for (let i = 0; i < 9; i++) { const x0 = 1300 + i * 110 + r.range(-10, 10), w = r.range(90, 140), top = r.range(430, 560), wall = rect(x0, top, x0 + w, 760);
    const wc = r.pick(['#d8c8a8', '#c8b498', '#dcc8a4', '#bca888']); solid(g, wall, wc, 4101 + i, { base: wc }); outline(g, wall, { w: 1.2, a: 0.5 });
    const rf = i % 2 ? [[x0 - 8, top + 2], [x0 + w / 2, top - w * 0.4], [x0 + w + 8, top + 2]] : rect(x0 - 6, top - 16, x0 + w + 6, top + 2); solid(g, rf, r.pick(['#8a6050', '#7a6a66', '#946a54']), 4110 + i); outline(g, rf, { w: 1.2, a: 0.5 });
    const ch = rect(x0 + w * 0.65, top - 60, x0 + w * 0.78, top - 6); solid(g, ch, '#a87a60', 4120 + i);
    for (let q = 0; q < 4; q++) { const wx = x0 + 14 + (q % 2) * (w - 46), wy = top + 30 + Math.floor(q / 2) * 90; const win = rect(wx, wy, wx + 22, wy + 40); solid(g, win, '#4a4a58', 4130 + i * 4 + q, { layers: 2 }); TBASE_WIN.push([wx, wy, 22, 40, r() < 0.6]); } }
  const tw = rect(1560, 300, 1620, 520); solid(g, tw, '#cfc0a4', 4140); outline(g, tw, { w: 1.2, a: 0.5 }); const sp = [[1552, 300], [1590, 200], [1628, 300]]; solid(g, sp, '#7a6a66', 4141); outline(g, sp, { w: 1.2, a: 0.5 });
}
const TBASE_WIN = [];
function townNear(g) {
  const r = rng(4200);
  // the ground: big paving flags and cobbles in perspective toward the lane
  const gr = rect(-M - 40, TF - 10, W + M + 40, H + MY + 40);
  brushW(g, gr, ['#b8b0a0', '#a8a090', '#c4bcaa', '#9c9484'], { seed: 4201, count: 160, width: [20, 60], len: [80, 300], alpha: [0.2, 0.34], base: 0.95, under: true, angle: () => 0.004 });
  const vx = 1500, vy = 560;
  for (let row = 0; row < 9; row++) { const y0 = TF + 4 + row * row * 6 + row * 18, y1 = TF + 4 + (row + 1) * (row + 1) * 6 + (row + 1) * 18; if (y0 > H + MY) break; const k = (y0 - vy) / (TF - vy);
    for (let x = -M - 200 + (row % 2) * 90 * k; x < W + M + 100; x += 180 * k) { const sx = (X) => vx + (X - vx) * ((y1 - vy) / (y0 - vy)); const st = [[x + 4, y0 + 3], [x + 180 * k - 4, y0 + 3], [sx(x + 180 * k) - 4, y1 - 3], [sx(x) + 4, y1 - 3]];
      const c = r.pick(['#c4bcac', '#b4ac9c', '#ccc4b0', '#aca494', '#bcb4a0']); g.fillStyle = c; path(g, st); g.fill(); g.save(); path(g, st); g.clip(); pool(g, (x + sx(x)) / 2 + 40 * k, y0 + 6, 70 * k, 10 * k, '#f4eee0', 0.4); g.restore(); outline(g, st, { w: 1, a: 0.45, seed: row * 50 + x }); } }
  // the wall: honey-coloured ashlar (great blocks at mouse size), a plinth course, mortar lines, weathering
  const wall = rect(-M - 40, -MY - 40, TCORNER, TF + 2); solid(g, wall, '#d8c094', 4210, { base: '#d4bc90' });
  g.save(); path(g, wall); g.clip();
  g.fillStyle = '#a89470'; g.fillRect(-M - 40, -MY - 40, TCORNER + M + 40, TF + MY + 44);   // the mortar
  for (let row = 0; row * 120 < TF + MY + 40; row++) { const y1 = TF - row * 120, y0 = y1 - 120; let x = -M - 200 - (row % 2) * 150; while (x < TCORNER) { const bw = r.pick([220, 260, 300, 340, 380, 180]);
    const j = () => r.range(-2.5, 2.5), bl = smooth([[x + 6 + j(), y0 + 6 + j()], [x + bw - 6 + j(), y0 + 6 + j()], [x + bw - 6 + j(), y1 - 6 + j()], [x + 6 + j(), y1 - 6 + j()]], true, 2), c = r.pick(['#dcc498', '#d0b688', '#e2cc9e', '#c8ae84', '#d8bc8c', '#bfa47a', '#e6d0a6']);
    g.fillStyle = c; path(g, bl); g.fill(); g.save(); path(g, bl); g.clip();
    pool(g, x + bw * 0.4, y0 + 30, bw * 0.45, 30, '#f8ead0', 0.35); pool(g, x + bw * 0.6, y1 - 20, bw * 0.5, 24, '#7a5a34', 0.26);
    for (let q = 0; q < 16; q++) { g.fillStyle = rgba(r.pick(['#b89c70', '#e8d8b4', '#a88c64', '#8a7454']), 0.35); g.beginPath(); g.ellipse(x + r.range(10, bw - 10), r.range(y0 + 10, y1 - 10), r.range(2, 8), r.range(1, 4), 0, 0, TAU); g.fill(); }
    if (r() < 0.35) { g.strokeStyle = rgba('#5a4428', 0.5); g.lineWidth = 1.2; const cx = x + r.range(30, bw - 30); g.beginPath(); g.moveTo(cx, y0 + 6); g.lineTo(cx + r.gauss(0, 12), y0 + 40); g.lineTo(cx + r.gauss(0, 18), y0 + 70); g.stroke(); }   // a hairline crack
    if (r() < 0.3) { g.fillStyle = rgba('#8a7050', 0.5); g.beginPath(); g.moveTo(x + bw - 6, y0 + 6); g.lineTo(x + bw - 30, y0 + 6); g.lineTo(x + bw - 6, y0 + 28); g.fill(); }   // a chipped corner
    g.restore(); ink(g, dense(bl), { closed: true, width: 1.3, alpha: 0.6, gaps: 0.6, seed: 4220 + row * 20 + Math.round(x) });
    if (row < 2 && r() < 0.6) for (let q = 0; q < 5; q++) { g.fillStyle = rgba(r.pick(['#6a8a3e', '#7a9a48', '#58763a']), 0.7); g.beginPath(); g.ellipse(x + r.range(0, bw), y0 + r.range(-3, 3), r.range(6, 14), r.range(3, 5), 0, 0, TAU); g.fill(); }   // moss in the joints
    x += bw; } }
  // damp streaks running down from the sill, the pipe's joints and the plinth
  for (const [x0, x1, y0, n] of [[TOWN.window.x0, TOWN.window.x1, TOWN.window.sill + 40, 9], [1170, 1240, 0, 5], [-M, TCORNER, 300, 14]]) for (let k = 0; k < n; k++) { const x = r.range(x0, x1), y = y0 + r.range(0, 80), l = r.range(120, 420), w = r.range(8, 26);
    g.fillStyle = vGrad(g, 0, y, 0, y + l, [[0, 'rgba(90,72,44,0.28)'], [1, 'rgba(90,72,44,0)']]); g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.3, y + l * 0.6, x + r.gauss(0, 4), y + l); g.quadraticCurveTo(x + w * 0.3, y + l * 0.6, x + w / 2, y); g.fill(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = rgba(r.pick(['#d8d0a0', '#c8c890', '#e0d8b8']), 0.45); g.beginPath(); g.arc(r.range(-M, TCORNER), r.range(-MY, TF), r.range(3, 9), 0, TAU); g.fill(); }   // lichen rosettes
  // the plinth: one great projecting course at the foot, darker, with moss and lichen
  g.fillStyle = vGrad(g, 0, TF - 130, 0, TF, [[0, 'rgba(90,70,40,0)'], [1, 'rgba(90,70,40,0.3)']]); g.fillRect(-M - 40, TF - 130, TCORNER + M + 40, 132);
  for (let k = 0; k < 30; k++) mossPatch(g, r.range(-M, TCORNER - 20), TF - r.range(4, 40), r.range(20, 50), r.range(8, 16), 4230 + k);
  // the warm window light spilling down the wall from the lit window above
  g.restore();
  // the corner quoins, and the wall's shaded end
  for (let y = TF; y > -MY - 120; y -= 120) { const q = rect(TCORNER - (((TF - y) / 120) % 2 ? 140 : 220), y - 118, TCORNER, y - 2); solid(g, q, '#e2cc9e', 4240 + y); outline(g, q, { w: 1.2, a: 0.5 }); }
  penLine(g, [[TCORNER, -MY - 40], [TCORNER, TF + 2]], { w: 3, alpha: 0.8, color: INKC, weight: () => 1 });
  // the window high up: its stone sill and the bottom of the lit sash (the glass is painted live)
  const Wn = TOWN.window; const frame = rect(Wn.x0 - 30, -MY - 40, Wn.x1 + 30, Wn.sill + 10); solid(g, frame, '#efe6d4', 4250); outline(g, frame, { w: 1.8 });
  const sill = rect(Wn.x0 - 60, Wn.sill, Wn.x1 + 60, Wn.sill + 40); solid(g, sill, '#e8dcc0', 4251); pool(g, (Wn.x0 + Wn.x1) / 2, Wn.sill + 34, 400, 10, '#6a5a40', 0.35); outline(g, sill, { w: 1.8 });
  // the drainpipe, with its shoe turning out at the foot
  { const x = 1200; const pp = rect(x - 18, -MY - 40, x + 18, TF - 70); solid(g, pp, '#3e4246', 4260); roundShade(g, pp, x - 18, x + 18, 0.9); outline(g, pp, { w: 1.6 });
    for (let y = 60; y < TF - 80; y += 260) { const b = rect(x - 26, y, x + 26, y + 20); solid(g, b, '#36393c', 4261 + y); outline(g, b, { w: 1.2 }); }
    const shoe = smooth([[x - 18, TF - 80], [x + 18, TF - 80], [x + 22, TF - 40], [x + 70, TF - 22], [x + 70, TF + 4], [x + 20, TF + 2], [x - 18, TF - 30]]); solid(g, shoe, '#3e4246', 4262); outline(g, shoe, { w: 1.6 }); }
  // the crack: a corner of the plinth crumbled away, dark inside, a little rubble of mortar on the ground
  const C = TOWN.crack, cr = smooth([[C.x - C.w / 2, TF + 2], [C.x - C.w / 2 + 10, TF - C.h * 0.55], [C.x - C.w * 0.2, TF - C.h * 0.9], [C.x + 6, TF - C.h], [C.x + C.w * 0.3, TF - C.h * 0.82], [C.x + C.w / 2 - 4, TF - C.h * 0.4], [C.x + C.w / 2, TF + 2]]);
  const crO = cr.map(([x, y]) => [C.x + (x - C.x) * 1.12, TF + (y - TF) * 1.1]); solid(g, crO, '#b09468', 4270); outline(g, crO, { w: 1.4, a: 0.6 });
  g.fillStyle = '#20160f'; path(g, cr); g.fill(); g.save(); path(g, cr); g.clip(); pool(g, C.x + 10, TF - C.h * 0.35, C.w * 0.4, C.h * 0.35, '#8a5a28', 0.5); g.restore(); outline(g, cr, { w: 2.2, a: 0.85 });
  TBASE_CRACK.length = 0; TBASE_CRACK.push(...cr);
  for (let k = 0; k < 14; k++) stone(g, C.x + r.range(-C.w, C.w * 1.1), TF + r.range(6, 40), r.range(8, 22), r.range(5, 12), r.pick(['#d8c49c', '#c8b08a', '#e0d0b0']), 4280 + k, { lw: 0.8, inkA: 0.5 });
  // weeds at the wall's foot: a dandelion rosette and grass in the joints
  for (const [x, h] of [[420, 120], [1000, 90], [1320, 140], [40, 160]]) bladeTuft(g, x, TF + 30, h, 4290 + x);
  dandelion(g, 520, TF + 40, 1.4, 4300);
}
const TBASE_CRACK = [];
// a dandelion: a rosette of toothed leaves and one yellow flower on a hollow stalk (s 1 ~ 120 px leaves)
function dandelion(g, x, y, s, seed) {
  const r = rng(seed);
  for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI + r.gauss(0, 0.1), L = 120 * s * r.range(0.7, 1), pts = [[x, y]];
    for (let i = 1; i <= 10; i++) { const u = i / 10, w = 16 * s * Math.sin(Math.PI * u) * (i % 2 ? 1 : 0.55); pts.push([x + Math.cos(a) * L * u - Math.sin(a) * w, y + Math.sin(a) * L * u * 0.45 + Math.cos(a) * w * 0.4]); }
    for (let i = 9; i >= 1; i--) { const u = i / 10, w = 16 * s * Math.sin(Math.PI * u) * (i % 2 ? 1 : 0.55); pts.push([x + Math.cos(a) * L * u + Math.sin(a) * w, y + Math.sin(a) * L * u * 0.45 - Math.cos(a) * w * 0.4]); }
    solid(g, pts, r.pick(['#5e8a3e', '#6a9444', '#527e38']), seed + k, { layers: 4 }); outline(g, pts, { w: 1, a: 0.5 }); }
  const fx = x + 30 * s, fy = y - 170 * s; penLine(g, [[x, y], [x + 18 * s, y - 90 * s], [fx, fy]], { w: 4 * s, alpha: 0.9, color: '#7a9a4a' });
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = r.range(4, 26) * s; g.fillStyle = r.pick(['#f4c830', '#f8d848', '#e8b828']); g.beginPath(); g.ellipse(fx + Math.cos(a) * d, fy + Math.sin(a) * d * 0.6, 7 * s, 3 * s, a, 0, TAU); g.fill(); }
  ink(g, ellipse(fx, fy, 28 * s, 17 * s, 18), { closed: true, width: 1, alpha: 0.5, seed });
}
function townBase() {
  if (TBASE) return TBASE;
  const far = tm('town-far', () => hlayer((g) => townBack(g))), near = tm('town-near', () => hlayer((g) => townNear(g)));
  return (TBASE = { far, near });
}
export function townLayers(mood = 'night') {
  const key = mood === 'dawn' ? 'dawn' : 'night'; if (TLAY[key]) return TLAY[key];
  const m = MD(key), B = townBase();
  const back = tm('town-sky', () => hlayer((g) => skyOut(g, m, { hz: 700, seed: 4001, moon: [1720, 170] })));
  const far = cloneC(B.far), near = cloneC(B.near);
  glazeOut(far, m, 4002); glazeOut(near, m, 4003); hazeBand(far, m, 300, 780, 1);
  if (key === 'dawn') lightPass(near, (g) => { g.globalCompositeOperation = 'screen'; pool(g, 1600, 840, 900, 160, '#ffd8a0', 0.3); pool(g, TCORNER - 40, 400, 120, 500, '#ffe0b0', 0.2); });
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  return (TLAY[key] = finish({ back, near, skyMask, mood: key, m }));
}
// The wall for one frame. o: window 0..1 (the lit window's strength; default night 1, dawn 0.25), cart (dawn: the
// farmer's cart waiting down the lane), inCrack(g) (drawn INSIDE the crack's dark, clipped: a mouse squeezing in),
// behind/actors/after, ambient.
export function drawTown(g, t, c, mood = 'night', o = {}) {
  const L = townLayers(mood), m = L.m, night = L.mood === 'night', amb = o.ambient !== false, wk = o.window ?? (night ? 1 : 0.25), f = flicker(t, 4);
  drawH(g, c, L.back);
  if (night) nightSky(g, t, c, L.skyMask, 1, -99, [1720, 170], 1, 0.5, 40);
  cam(g, c, 1);
  // the far windows, warm at night
  if (night) for (const [wx, wy, ww, wh, on] of TBASE_WIN) if (on) { g.fillStyle = 'rgba(255,196,110,0.9)'; g.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); glow(g, wx + ww / 2, wy + wh / 2, 30, 34, '#ffb860', 0.25); }
  g.drawImage(L.near, -M, -MY, LW, LH);
  // the lit window high up: warm glass, a curtain edge, light falling down the wall
  { const Wn = TOWN.window, gl = rect(Wn.x0, -MY - 40, Wn.x1, Wn.sill - 4); g.save(); path(g, gl); g.clip();
    g.fillStyle = vGrad(g, 0, -MY, 0, Wn.sill, [[0, `rgba(255,${night ? 196 : 226},${night ? 110 : 190},${0.3 + 0.65 * wk})`], [1, `rgba(255,${night ? 216 : 236},${night ? 150 : 210},${0.4 + 0.6 * wk})`]]); g.fillRect(Wn.x0, -MY - 40, Wn.x1 - Wn.x0, Wn.sill + MY + 40);
    g.fillStyle = 'rgba(150,60,60,0.85)'; g.beginPath(); g.moveTo(Wn.x0, -MY - 40); g.quadraticCurveTo(Wn.x0 + 90, 100, Wn.x0 + 40, Wn.sill); g.lineTo(Wn.x0, Wn.sill); g.fill(); g.beginPath(); g.moveTo(Wn.x1, -MY - 40); g.quadraticCurveTo(Wn.x1 - 90, 100, Wn.x1 - 40, Wn.sill); g.lineTo(Wn.x1, Wn.sill); g.fill();
    g.restore(); g.save(); g.strokeStyle = 'rgba(240,232,214,0.95)'; g.lineWidth = 14; g.beginPath(); for (const x of [Wn.x0 + (Wn.x1 - Wn.x0) / 3, Wn.x0 + 2 * (Wn.x1 - Wn.x0) / 3]) { g.moveTo(x, -MY - 40); g.lineTo(x, Wn.sill); } g.moveTo(Wn.x0, 90); g.lineTo(Wn.x1, 90); g.stroke(); g.restore();
    if (wk > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(30px)'; g.fillStyle = `rgba(255,180,90,${0.16 * wk * f})`; g.beginPath(); g.moveTo(Wn.x0, Wn.sill + 40); g.lineTo(Wn.x1, Wn.sill + 40); g.lineTo(Wn.x1 + 260, TF); g.lineTo(Wn.x0 + 160, TF); g.closePath(); g.fill(); g.restore(); glow(g, (Wn.x0 + Wn.x1) / 2, 120, 520, 260, '#ffb860', 0.18 * wk * f); } }
  // the crack: a faint warm glow from the house inside; whoever is squeezing in
  { g.save(); path(g, TBASE_CRACK); g.clip(); glow(g, TOWN.crack.x + 20, TF - 40, 70, 60, '#ffb060', (night ? 0.35 : 0.15) * f); if (o.inCrack) o.inCrack(g); g.restore(); }
  // wet paving at night: the lamp and the window glint in the damp flags
  if (night) { const Lp = TOWN.lamp, Wn = TOWN.window; g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x, rx, ry, a] of [[Lp.x, 34, 150, 0.22], [Lp.x - 8, 12, 110, 0.3], [(Wn.x0 + Wn.x1) / 2 + 120, 220, 50, 0.08]]) pool(g, x, 900 + (rx < 40 ? 20 : -40), rx, ry, '#ffc870', a * f);
    for (let i = 0; i < 26; i++) { const x = (i * 263) % 1900 + 10, y = 800 + (i * 89) % 240, a = 0.25 + 0.25 * Math.sin(t * 1.7 + i * 2.1); g.fillStyle = `rgba(255,${210 + (i % 3) * 15},150,${Math.max(0, a) * (x > 1400 ? 0.9 : 0.5)})`; g.beginPath(); g.ellipse(x, y, 6 + (i % 4) * 3, 1.6, 0, 0, TAU); g.fill(); }
    g.restore(); }
  // the street lamp beyond the corner (night) / the cart waiting (dawn)
  if (night) { const Lp = TOWN.lamp; penLine(g, [[Lp.x, 780], [Lp.x, Lp.y + 30]], { w: 10, alpha: 1, color: '#2e2a2a', weight: () => 1 }); const lm = smooth([[Lp.x - 26, Lp.y + 30], [Lp.x + 26, Lp.y + 30], [Lp.x + 18, Lp.y - 26], [Lp.x - 18, Lp.y - 26]]);
    g.fillStyle = '#ffe2a8'; path(g, lm); g.fill(); outline(g, lm, { w: 2 }); g.fillStyle = '#2e2a2a'; g.beginPath(); g.moveTo(Lp.x - 34, Lp.y - 24); g.lineTo(Lp.x, Lp.y - 50); g.lineTo(Lp.x + 34, Lp.y - 24); g.fill();
    glow(g, Lp.x, Lp.y, 220, 220, '#ffc870', 0.3 * f); glow(g, Lp.x, 800, 300, 40, '#ffc870', 0.18); }
  if (o.cart ?? !night) { const C = TOWN.cart; g.save(); g.translate(C.x, C.y); g.scale(0.16, 0.16); g.translate(-930, -1000); const J = journeyLayers('day'); drawS(g, J.body); drawS(g, J.bf); g.drawImage(J.wheel.c, WHEEL.x - J.wheel.R - 4, WHEEL.y - J.wheel.R - 4, 2 * J.wheel.R + 8, 2 * J.wheel.R + 8); g.restore(); }
  gradeActors(g, night && o.grade !== false ? NIGHT_GRADE.town_night : null, (gg) => { if (o.behind) o.behind(gg); if (o.actors) o.actors(gg); });
  if (amb) { if (night) { sunMotes(g, t, 12, { x0: 100, x1: 900, y0: 260, y1: 760 }, 4, 0.6); } else { sunMotes(g, t, 26, { x0: 1300, x1: 1900, y0: 300, y1: 840 }, 4, 0.9); mist(g, t, 0.18, 800); } }
  if (o.after) o.after(g);
}

// ================================================================ 5. THE GRAND DINING ROOM, from the floor (s5, s6, s7, s8, s11)
// The camera lies on the polished boards. The room is enormous: the table's turned legs are tree trunks rising out of
// the frame to the lace hem of the cloth, the back wall's skirting is a cliff with the mousehole in it, the hearth glows
// on the LEFT with Marmalade's velvet cushion in front of it, the door is on the RIGHT. Grand and warm, never looming.
const VX = 960, VY = 380, DWF = 660;                     // vanishing point (eye level) and the back wall's foot
const dk = (y) => (y - VY) / (830 - VY);                 // depth factor on the floor (1 at y 830, 0.62 at the wall)
const CAT_S = 1.3, PUP_S = 1.2;
export const DINING = {
  s: MS, catS: CAT_S, pupS: PUP_S, k: dk,                         // k(y): scale factor at floor depth y (mice: MS * k(y))
  floorY: 830,                                                     // the near floor line the actors use
  hole: { x: 1074, y: DWF - 24, w: 136, h: 150, s: MS * dk(DWF + 2) }, // the mousehole in the skirting: y = its gnawed sill, 24 above the boards (peep: rimY = y)
  holeRun: { x: 1074, y: 700 },                                    // the floor just before the hole (scurry here, then tumble in)
  cushion: { x: 420, y: 806, s: CAT_S * 0.8 },                     // cat3 drawCushion(g, x, y, s, 'back' / 'front')
  cat: { x: 420 + 280 * CAT_S, y: 806, s: CAT_S },                 // Marmalade's root for hopUp 1 / curl on the cushion (as _marm/anim)
  door: { x0: 1490, x1: 1990, y: DWF, top: -MY - 40 },             // the door (opens o.door 0..1: its edge slides toward the hinge on the right)
  enter: { x: 1700, y: 760 },                                      // the cat / the puppy come in here (walk LEFT)
  skid: { x0: 1560, x1: 880, y: 846, s: PUP_S },                   // the puppy's skid across the boards (puppy3 skid; move root by skidX(u))
  run: { x0: 1300, x1: 1074, y0: 840, y1: 702 },                   // the mice's scurry to the hole (scale MS * k(y))
  maid: { x: 1420, F: 1004, s: 2.4 },                              // the maid prop (drawMaid): her shoes stand on F; the broom sweeps LEFT of her
  legs: [{ x: 700, y: 900, k: 1.02 }, { x: 1520, y: 896, k: 1.0 }, { x: 860, y: 706, k: 0.66 }, { x: 1300, y: 704, k: 0.64 }],
  hearth: { x: 40, y: 640 },
  view: { hole: { cx: 1074, cy: 560, z: 2 }, cushion: { cx: 520, cy: 600, z: 1.5 }, door: { cx: 1600, cy: 560, z: 1.4 } },
};
const DLAY = {}; let DBASE = null; const DREF = {};
// a turned and carved table leg: a bun foot, rings, a taper, a big carved vase, a square block above (out of the frame)
function turnedLeg(g, cx, yb, k, seed, o = {}) {
  const W0 = 92 * k, col = o.col || '#8a4a2c', prof = [];
  const R = (v) => { v /= k; if (v < 64) return 1.05 * Math.sqrt(Math.max(0, 1 - ((v - 34) / 36) ** 2)) * 0.9 + 0.12; if (v < 84) return 0.6; if (v < 104) return 0.86; if (v < 380) return lerp(0.56, 0.7, (v - 104) / 276);
    if (v < 410) return 0.86; if (v < 630) return 0.72 + 0.42 * Math.sin(Math.PI * (v - 410) / 220); if (v < 660) return 0.88; if (v < 690) return 0.62; if (v < 730) return 0.94; return 1.02; };
  const H = yb - (-MY - 60); for (let v = 0; v <= H; v += 4) prof.push([v, R(v)]);
  const L = prof.map(([v, r]) => [cx - r * W0, yb - v]), Rr = prof.map(([v, r]) => [cx + r * W0, yb - v]);
  const sh = L.concat(Rr.slice().reverse());
  solid(g, sh, col, seed, { base: shade(col, 0.1) });
  roundShade(g, sh, cx - 1.05 * W0, cx + 1.05 * W0, 1, 0.66, '255,226,190');
  g.save(); path(g, sh); g.clip();
  // the grain, and polished highlights catching the candlelight
  for (let i = 0; i < 16; i++) { const x = cx + (i / 15 - 0.5) * 2 * W0 * 0.9; g.strokeStyle = rgba(shade(col, 0.4), 0.2); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, -MY - 60); g.lineTo(x + Math.sin(i) * 3, yb); g.stroke(); }
  g.strokeStyle = 'rgba(255,236,200,0.5)'; g.lineWidth = 5 * k; g.beginPath(); for (let v = 0; v < H; v += 4) { const r = R(v), x = cx + r * W0 * 0.36; v ? g.lineTo(x, yb - v) : g.moveTo(x, yb - v); } g.stroke();
  // ring edges and the carved acanthus on the vase
  for (const v of [64, 84, 104, 380, 410, 630, 660, 690, 730]) { const y = yb - v * k, r = R(v * k + 1) * W0; g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx, y, r, 5 * k, 0, 0, Math.PI); g.stroke(); g.strokeStyle = 'rgba(255,230,200,0.35)'; g.beginPath(); g.ellipse(cx, y - 3, r * 0.9, 4 * k, 0, Math.PI, TAU); g.stroke(); }
  for (let q = -2; q <= 2; q++) { const x = cx + q * W0 * 0.34, y0 = yb - 420 * k, y1 = yb - 600 * k; g.strokeStyle = rgba(shade(col, 0.5), 0.55); g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x - 18 * k * Math.sign(q || 1), y0 - 60 * k, x + 10 * k, y1 + 60 * k, x + q * 4, y1); g.stroke(); g.strokeStyle = 'rgba(255,230,200,0.25)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 4, y0); g.bezierCurveTo(x - 14 * k, y0 - 60 * k, x + 14 * k, y1 + 60 * k, x + q * 4 + 4, y1); g.stroke(); }
  g.restore();
  outline(g, L, { open: true, w: 2.4 * Math.max(0.8, k) }); outline(g, Rr, { open: true, w: 2.4 * Math.max(0.8, k) });
  return sh;
}
function diningWall(g) {
  const r = rng(5100);
  // wallpaper: warm cream-gold with a soft damask and stripes
  const wp = rect(-M - 40, -MY - 40, W + M + 40, 300);
  solid(g, wp, '#e8d4a8', 5101, { base: '#e4d0a4' });
  g.save(); path(g, wp); g.clip();
  for (let x = -M - 40; x < W + M + 40; x += 120) { g.fillStyle = 'rgba(200,170,110,0.25)'; g.fillRect(x, -MY - 40, 40, 400); }
  for (let x = -M; x < W + M + 40; x += 120) for (let y = -MY + 20; y < 300; y += 140) { const yy = y + ((x / 120) % 2) * 70; g.strokeStyle = 'rgba(170,130,80,0.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + 80, yy, 16, 30, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x + 80, yy - 40); g.lineTo(x + 80, yy + 40); g.moveTo(x + 60, yy); g.quadraticCurveTo(x + 80, yy - 16, x + 100, yy); g.stroke(); }
  g.restore();
  // the dado rail and the wainscot panels
  const dado = rect(-M - 40, 288, W + M + 40, 312); solid(g, dado, '#9a5a34', 5102); g.fillStyle = 'rgba(255,230,190,0.4)'; g.fillRect(-M - 40, 290, LW + 80, 5); outline(g, dado, { w: 1.6 });
  const wn = rect(-M - 40, 312, W + M + 40, 470); solid(g, wn, '#c8b48a', 5103, { base: '#c4b088' });
  for (let x = -M - 60; x < W + M + 40; x += 260) { const pn = rect(x + 24, 334, x + 236, 450); g.fillStyle = 'rgba(255,244,220,0.35)'; g.fillRect(x + 24, 334, 212, 6); g.fillStyle = 'rgba(80,60,30,0.25)'; g.fillRect(x + 24, 444, 212, 6); outline(g, pn, { w: 1.2, a: 0.5, seed: x }); }
  // the skirting: a tall polished mahogany board with a moulded top
  const sk = rect(-M - 40, 470, W + M + 40, DWF + 2); woodGrain(g, sk, [-M - 40, 470, W + M + 40, DWF + 2], '#7a3e24', 5104, { n: 30, knots: 2 });
  g.save(); path(g, sk); g.clip(); g.fillStyle = vGrad(g, 0, 470, 0, DWF, [[0, 'rgba(255,220,180,0.35)'], [0.12, 'rgba(255,220,180,0)'], [0.85, 'rgba(30,10,4,0)'], [1, 'rgba(30,10,4,0.35)']]); g.fillRect(-M - 40, 470, LW + 80, 200); g.restore();
  penLine(g, [[-M - 40, 486], [W + M + 40, 486]], { w: 2, alpha: 0.5, color: INK, weight: () => 1 }); penLine(g, [[-M - 40, 470], [W + M + 40, 470]], { w: 2.4, alpha: 0.7, color: INK, weight: () => 1 });
  // the mousehole: an arch gnawed through the skirting; dark inside (actors in it go via o.hole)
  const Hh = DINING.hole, arch = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; arch.push([Hh.x + Math.cos(a) * Hh.w / 2, DWF - Hh.h + Hh.w / 2 + Math.sin(a) * Hh.w / 2 * 1.05]); }
  const hole = [[Hh.x - Hh.w / 2, DWF - 24]].concat(arch, [[Hh.x + Hh.w / 2, DWF - 24]]); DREF.hole = hole;
  const rim = hole.map(([x, y]) => [Hh.x + (x - Hh.x) * 1.14, DWF - 24 + (y - DWF + 24) * 1.08]); solid(g, rim, '#a8683e', 5105); outline(g, rim, { w: 1.6, a: 0.6 });
  // the fireplace on the LEFT: a marble pillar, the dark opening, the hearth slab and a brass fender
  const fp = rect(-M - 40, 120, 270, DWF + 2); solid(g, fp, '#ece4d8', 5110, { base: '#e8e0d4' });
  g.save(); path(g, fp); g.clip(); for (let k = 0; k < 12; k++) { const pts = []; let x = r.range(-M, 270), y = 120; for (let i = 0; i < 12; i++) { x += r.gauss(0, 14); y += r.range(20, 60); pts.push([x, y]); } g.strokeStyle = rgba(r.pick(['#a8a0a0', '#c0b8b0', '#9a8a8a']), 0.45); g.lineWidth = r.range(1, 3); path(g, pts, false); g.stroke(); } g.restore();
  outline(g, fp, { w: 2 });
  const op = smooth([[-M - 40, DWF + 2], [-M - 40, 300], [40, 280], [130, 330], [150, 420], [150, DWF + 2]]); DREF.fire = op;
  g.fillStyle = '#24140c'; path(g, op); g.fill(); outline(g, op, { w: 2.2 });
  // the grate and coals
  { const gr = rect(-M, 560, 130, 600); g.fillStyle = '#2e2a28'; path(g, gr); g.fill(); for (let x = -M + 10; x < 130; x += 22) { g.fillStyle = '#3a3634'; g.fillRect(x, 520, 8, 90); } for (let k = 0; k < 22; k++) { g.fillStyle = r.pick(['#c8501e', '#e88a30', '#8a2e14', '#f0b040']); g.beginPath(); g.ellipse(r.range(-M, 130), r.range(540, 570), r.range(8, 18), r.range(6, 10), 0, 0, TAU); g.fill(); } }
  const slab = [[-M - 40, DWF - 6], [620, DWF - 6], [660, 706], [-M - 40, 706]]; solid(g, slab, '#cfc4b4', 5111); g.fillStyle = 'rgba(255,250,240,0.5)'; g.fillRect(-M - 40, DWF - 6, 700, 6); outline(g, slab, { w: 1.8 });
  penLine(g, [[-M - 40, 690], [600, 690]], { w: 10, alpha: 1, color: '#c8a040', weight: () => 1 }); penLine(g, [[-M - 40, 686], [600, 686]], { w: 2, alpha: 0.8, color: '#fff0b0', weight: () => 1 });
  for (const x of [100, 300, 500]) { g.fillStyle = '#c8a040'; g.beginPath(); g.arc(x, 690, 9, 0, TAU); g.fill(); }
  // the door on the RIGHT: tall panelled and painted; its frame (the door itself is a sprite so it can open)
  const D = DINING.door, frm = rect(D.x0 - 40, D.top, D.x1 + 60, DWF + 2); solid(g, frm, '#f0e6d2', 5120); outline(g, frm, { w: 2 });
  const gap = rect(D.x0, D.top, D.x1, DWF + 2); DREF.doorGap = gap;
  // the hall beyond (seen when the door opens): warm light, a runner rug, a lamp table
  g.fillStyle = '#c8a070'; path(g, gap); g.fill(); g.save(); path(g, gap); g.clip(); g.fillStyle = vGrad(g, 0, D.top, 0, DWF, [[0, '#e8c890'], [0.7, '#f0d49a'], [1, '#a87a48']]); g.fillRect(D.x0, D.top, D.x1 - D.x0, DWF - D.top + 2);
    solid(g, rect(D.x0, 560, D.x1, DWF + 2), '#9a6a40', 5121); solid(g, [[D.x0 + 140, DWF + 2], [D.x0 + 200, 560], [D.x0 + 300, 560], [D.x0 + 380, DWF + 2]], '#b04a3a', 5122); pool(g, D.x0 + 200, 300, 200, 300, '#fff0c0', 0.6); g.restore();
}
function diningFloor(g) {
  const r = rng(5200);
  const fl = rect(-M - 40, DWF, W + M + 40, H + MY + 40); solid(g, fl, '#a0623a', 5201, { base: '#9a5e38' });
  g.save(); path(g, fl); g.clip();
  // boards converging on the eye: seams from the wall foot to the front, staggered end joints, grain, polish
  const xAt = (x0, y) => VX + (x0 - VX) * (y - VY) / (DWF - VY);
  for (let i = -30; i <= 30; i++) { const x0 = VX + i * 92, xb = xAt(x0, H + MY + 40), c = r.pick(['#a8683e', '#9a5c34', '#b0703e', '#94582e', '#a46438']);
    const bd = [[x0, DWF], [x0 + 92, DWF], [xAt(x0 + 92, H + MY + 40), H + MY + 40], [xb, H + MY + 40]]; g.fillStyle = c; path(g, bd); g.fill();
    for (let q = 0; q < 4; q++) { const u = r(), x1 = lerp(x0, x0 + 92, u), pts = [[x1, DWF], [xAt(x1, H + MY + 40), H + MY + 40]]; g.strokeStyle = rgba(r() < 0.5 ? '#6a3a1e' : '#c88a58', 0.3); g.lineWidth = r.range(0.8, 2.5); path(g, pts, false); g.stroke(); }
    let y = DWF + r.range(10, 160); while (y < H + MY) { const xa = xAt(x0, y), xc = xAt(x0 + 92, y); g.strokeStyle = rgba('#3a1e10', 0.5); g.lineWidth = 1.6; g.beginPath(); g.moveTo(xa, y); g.lineTo(xc, y); g.stroke(); y += r.range(180, 520) * dk(y); }
    g.strokeStyle = rgba('#3a1e10', 0.6); g.lineWidth = 1.4 + 1.2 * dk(H); g.beginPath(); g.moveTo(x0, DWF); g.lineTo(xb, H + MY + 40); g.stroke(); }
  // the polish: a soft sheen, warm reflections of the fire and the door
  g.fillStyle = vGrad(g, 0, DWF, 0, H, [[0, 'rgba(255,230,190,0.25)'], [0.4, 'rgba(255,230,190,0.05)'], [1, 'rgba(40,16,6,0.2)']]); g.fillRect(-M - 40, DWF, LW + 80, H + MY);
  g.restore();
  penLine(g, [[-M - 40, DWF], [W + M + 40, DWF]], { w: 2.4, alpha: 0.75, color: INK, weight: () => 1 });
  // crumbs fallen from the feast
  for (let k = 0; k < 40; k++) { const x = r.range(500, 1600), y = r.range(700, 900), s = 3 + dk(y) * 5; g.fillStyle = r.pick(['#e8c88a', '#f4dcae', '#d8a868']); g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, TAU); g.fill(); }
}
function diningTable(g) {
  // the table above: the underside's shadow and the lace hem of the cloth along the top of the frame
  const cloth = smooth([[-M - 40, -MY - 40], [W + M + 40, -MY - 40], [W + M + 40, 40], [1500, 56], [960, 62], [400, 54], [-M - 40, 44]], true, 6);
  solid(g, cloth, '#f6f2ea', 5301, { base: '#f4efe6' });
  g.save(); path(g, cloth); g.clip(); for (let x = -M - 40; x < W + M + 40; x += 140) { g.strokeStyle = 'rgba(180,170,160,0.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, -MY - 40); g.quadraticCurveTo(x + 30, 20, x + 10, 70); g.stroke(); } g.restore();
  for (let x = -M - 40; x < W + M + 40; x += 34) { const y = 50 + 8 * Math.sin(x * 0.004); g.fillStyle = '#fbf8f2'; g.beginPath(); g.arc(x + 17, y, 17, 0, Math.PI); g.fill(); g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 1.2; g.stroke(); g.fillStyle = 'rgba(160,150,140,0.5)'; g.beginPath(); g.arc(x + 17, y + 6, 4, 0, TAU); g.fill(); }
  outline(g, cloth.slice(Math.floor(cloth.length * 0.3)), { open: true, w: 1.8, a: 0.6 });
}
function diningLegs(g, which) { DINING.legs.forEach((L, i) => { if ((L.k > 1) === (which === 'near')) { if (which === 'near') { dark(g, L.x + 40, L.y + 6, 200 * L.k, 22, '#3a1e10', 0.5); } else dark(g, L.x + 20, L.y + 4, 130 * L.k, 14, '#3a1e10', 0.45); turnedLeg(g, L.x, L.y, L.k, 5400 + i); } }); }
function diningDoor(g) {
  const D = DINING.door, pn = rect(D.x0, D.top, D.x1, DWF + 2);
  solid(g, pn, '#d8cbb0', 5501, { base: '#d4c6aa' });
  for (const [y0, y1] of [[-20, 300], [340, 620]]) { const p0 = rect(D.x0 + 50, y0, D.x1 - 50, y1); g.fillStyle = 'rgba(255,250,240,0.4)'; g.fillRect(D.x0 + 50, y0, D.x1 - D.x0 - 100, 8); g.fillStyle = 'rgba(90,70,40,0.25)'; g.fillRect(D.x0 + 50, y1 - 8, D.x1 - D.x0 - 100, 8); outline(g, p0, { w: 1.4, a: 0.6 }); }
  g.fillStyle = '#d8b050'; g.beginPath(); g.arc(D.x0 + 50, 330, 16, 0, TAU); g.fill(); pool(g, D.x0 + 46, 326, 6, 6, '#fff6d0', 0.9); ink(g, ellipse(D.x0 + 50, 330, 16, 16, 16), { closed: true, width: 1.2, alpha: 0.7, seed: 5502 });
  outline(g, pn, { w: 2.2 });
}
function diningLight(g, night) {
  g.save(); g.globalCompositeOperation = 'screen';
  if (!night) { pool(g, 960, 760, 900, 220, '#ffd090', 0.3); pool(g, 120, 640, 520, 300, '#ffb060', 0.4); pool(g, 1074, 600, 300, 160, '#ffd8a0', 0.15); }
  else { pool(g, 140, 660, 520, 260, '#ff9a50', 0.35); pool(g, 1200, 760, 800, 200, '#8aa8e0', 0.18); }
  g.restore();
}
function diningGlaze(c, night, T) { opaqueGlaze(c, (cc) => {
  if (!night) { atop(cc, 'soft-light', 0.35, (g) => { const rg = g.createRadialGradient(960, -200, 100, 960, 200, 1800); rg.addColorStop(0, '#ffd890'); rg.addColorStop(1, '#8a6a50'); BIG(g, rg); }, T);
    atop(cc, 'multiply', 0.35, (g) => { const rg = g.createRadialGradient(400, 640, 200, 700, 600, 1600); rg.addColorStop(0, '#fff4e0'); rg.addColorStop(0.6, '#f0d8b4'); rg.addColorStop(1, '#a8805a'); BIG(g, rg); }, T); }
  else { atop(cc, 'multiply', 0.9, (g) => { const rg = g.createRadialGradient(60, 600, 60, 100, 620, 1900); rg.addColorStop(0, '#ffd8a8'); rg.addColorStop(0.2, '#b8a8a0'); rg.addColorStop(0.45, '#6a7c9c'); rg.addColorStop(1, '#38486c'); BIG(g, rg); }, T); }
}); }
function diningBase() {
  if (DBASE) return DBASE;
  const near = tm('dining-near', () => hlayer((g) => { diningWall(g); diningFloor(g); diningLegs(g, 'far'); }));
  const front = tm('dining-front', () => hlayer((g) => { diningTable(g); diningLegs(g, 'near'); }));
  const D = DINING.door, door = spriteOf([D.x0 - 4, D.top, D.x1 + 4, DWF + 4], (g) => diningDoor(g));
  const Hh = DINING.hole, holeIn = spriteOf([Hh.x - Hh.w, DWF - Hh.h - 20, Hh.x + Hh.w, DWF + 10], (g) => { g.fillStyle = '#1e140e'; path(g, DREF.hole); g.fill(); g.save(); path(g, DREF.hole); g.clip(); pool(g, Hh.x, DWF - 30, Hh.w * 0.5, 40, '#5a3a22', 0.6); for (let k = 0; k < 5; k++) { const y = DWF - 20 - k * 30; g.strokeStyle = 'rgba(110,74,46,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Hh.x - 70, y); g.quadraticCurveTo(Hh.x, y + 4, Hh.x + 70, y - 2); g.stroke(); } pool(g, Hh.x + 20, DWF - 50, 26, 30, '#c88a40', 0.35); g.restore(); });
  const holeRim = spriteOf([Hh.x - Hh.w, DWF - Hh.h - 20, Hh.x + Hh.w, DWF + 10], (g) => { const arch = DREF.hole.slice(1, -1); penLine(g, arch, { w: 7, alpha: 1, color: '#6a3a1e' }); penLine(g, arch.map(([x, y]) => [x, y - 4]), { w: 2, alpha: 0.6, color: '#e8b080' }); outline(g, DREF.hole, { open: true, w: 2.2 }); });
  return (DBASE = { near, front, door, holeIn, holeRim });
}
export function diningLayers(mood = 'party') {
  const night = mood === 'goodnight', key = night ? 'goodnight' : 'party'; if (DLAY[key]) return DLAY[key];
  const B = diningBase(), near = cloneC(B.near), front = cloneC(B.front);
  diningGlaze(near, night); diningGlaze(front, night); lightPass(near, (g) => diningLight(g, night));
  const gz = (S) => { const c = cloneC(S.c); diningGlaze(c, night, spriteT(S)); return { ...S, c: to8(c) }; };
  const L = finish({ near, front, mood: key }); L.door = gz(B.door); L.holeIn = B.holeIn; L.holeRim = gz(B.holeRim);
  return (DLAY[key] = L);
}
// The dining room floor for one frame. o: door 0..1 (it creaks open: warm hall light spills in), fire 0..1 (default
// party 1, goodnight 0.4), hole(g) (actors INSIDE the mousehole: drawn over its dark, clipped to it, under its arch rim),
// behind(g) (after the room, before the cushion), cushion (default true; its 'back' is drawn, then o.cat(g), then its
// 'front'), cat(g), actors(g) (between the far legs and the near legs + cloth), maid ({x, F, s, sweep} or null),
// after(g), ambient.
export function drawDining(g, t, c, mood = 'party', o = {}) {
  const L = diningLayers(mood), night = L.mood === 'goodnight', amb = o.ambient !== false, f = flicker(t, 6), fire = o.fire ?? (night ? 0.12 : 1), open = clamp(o.door ?? 0);
  g.fillStyle = '#2a1a10'; g.fillRect(0, 0, W, H);
  drawH(g, c, L.near);
  cam(g, c, 1);
  // the fire, breathing
  { g.save(); path(g, DREF.fire); g.clip(); glow(g, 20, 560, 220, 160, '#ff9a40', (0.12 + 0.38 * fire) * f);
    // the embers' glowing bed, breathing slowly; a soft low flame or two over them
    const eb = 0.75 + 0.25 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1); glow(g, 30, 556, 120, 22, '#ff6a20', 0.5 * eb); glow(g, 30, 552, 70, 12, '#ffb050', 0.45 * eb);
    for (const [dx, h, sd] of [[-60, 90, 1], [-20, 140, 2], [20, 110, 3], [60, 80, 4], [100, 60, 5]]) if (fire > 0.3 || sd % 2) flame(g, t, dx, 566, h * (0.18 + 0.82 * fire), fire > 0.3 ? 1.1 : 0.6, sd); g.restore();
    glow(g, 60, 600, 700 * (0.95 + 0.05 * f), 420, '#ff9040', (0.06 + 0.1 * fire) * f); glow(g, 300, 720, 600, 80, '#ffb060', (0.05 + 0.15 * fire) * f); }
  // the door: its edge slides toward the hinge, the hall light spills over the boards
  { const D = DINING.door, ex = lerp(D.x0, D.x1 - 30, open); if (open > 0) { g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(16px)'; g.fillStyle = `rgba(255,210,140,${0.4 * open})`; g.beginPath(); g.moveTo(D.x0, DWF); g.lineTo(ex, DWF); g.lineTo(ex - 300, H + 60); g.lineTo(D.x0 - 700 * open, H + 60); g.closePath(); g.fill(); g.restore(); }
    g.save(); g.translate(D.x1, 0); g.scale(Math.max(0.06, 1 - open), 1); g.translate(-D.x1, 0); drawS(g, L.door); g.restore();
    if (open > 0.02) { g.fillStyle = '#b8a888'; g.fillRect(ex - 2, D.top, 18 * Math.sin(open * 1.4), DWF - D.top); } }
  // the mousehole: its dark inside, whoever is in it, then its gnawed rim
  { drawS(g, L.holeIn); if (o.hole) { const Hh = DINING.hole, sc = L.near.width / LW, x0 = Hh.x - Hh.w / 2 - 12, y0 = DWF - 26, w = Hh.w + 24, h = 30;
    const sill = (gg) => { gg.drawImage(L.near, (x0 + M) * sc, (y0 + MY) * sc, w * sc, h * sc, x0, y0, w, h); penLine(gg, [[Hh.x - Hh.w / 2, DWF - 24], [Hh.x + Hh.w / 2, DWF - 24]], { w: 2, color: INK, alpha: 0.6 }); };
    g.save(); g.beginPath(); g.rect(Hh.x - Hh.w * 0.6, DWF - Hh.h - 10, Hh.w * 1.2, Hh.h + 50); g.clip(); g.save(); path(g, DREF.hole); g.rect(x0, y0, w, h + 20); g.clip(); o.hole(g, sill); g.restore(); g.restore(); } drawS(g, L.holeRim); }
  if (o.behind) o.behind(g);
  if (o.cushion !== false) { const Cu = DINING.cushion; drawCushion3(g, Cu.x, Cu.y, Cu.s, 'back'); if (o.cat) o.cat(g); drawCushion3(g, Cu.x, Cu.y, Cu.s, 'front'); }
  if (o.actors) o.actors(g);
  if (o.maid) drawMaid(g, t, o.maid);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) { embers(g, t, 30, 560, fire > 0.6 ? 8 : 4, 0.8); dustMotes(g, t, night ? 14 : 34, { x0: 300, x1: 1700, y0: 120, y1: 820 }, 6, night ? 0.5 : 0.9); if (!night) { const k = 0.06 + 0.03 * Math.sin(t * 3.1) * Math.sin(t * 1.3); glow(g, 960, 120, 1100, 260, '#ffd890', k); } }
  // the night grade: everything (the actors too) cools and dims away from the embers
  if (night && o.grade !== false) { g.save(); g.globalCompositeOperation = 'multiply'; const rg = g.createRadialGradient(60, 560, 80, 200, 600, 1700); rg.addColorStop(0, '#ffe8cc'); rg.addColorStop(0.25, '#c8b0a0'); rg.addColorStop(1, '#5a6684'); g.fillStyle = rg; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  if (o.after) o.after(g);
}
export function embers(g, t, x, y, n = 8, k = 1, seed = 7) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const u = ((t * 0.4 + noise1(i, seed)) % 1), px = x + (noise1(i * 3.1, seed) - 0.5) * 120 + Math.sin(t * 2 + i) * 10, py = y - u * 220; g.fillStyle = `rgba(255,${160 + (i % 3) * 30},80,${k * 0.8 * Math.sin(u * Math.PI)})`; g.beginPath(); g.arc(px, py, 2 + (i % 2), 0, TAU); g.fill(); }
  g.restore();
}
// Marmalade's velvet cushion (cat3's own painter, loaded with the page's modules)
let CUSH = null;
export function useCushion(fn) { CUSH = fn; }
function drawCushion3(g, x, y, s, part) { if (CUSH) CUSH(g, x, y, s, part); }
// ---------------------------------------------------------------- the maid (only ever skirt hem, apron, shoes and broom)
// drawMaid(g, t, { x, F, s, sweep, face }): x the middle of her skirt, F the floor under her shoes, s scale (2.4: at
// mouse height her shoe is longer than a mouse), sweep (cycles of the broom: the head swishes LEFT and back, a puff of
// dust at each stroke), face 1 = facing LEFT (sweeping left), -1 mirrored. The skirt sways a little with the sweep.
let MAIDS = null;
function maidSprite() {
  if (MAIDS) return MAIDS;
  const paint = (g) => {
    const X = 0, Y = -560, F = 0, cx = X + 190, hem = F - 250;
    for (const [x, k] of [[cx - 50, 0], [cx + 40, 1]]) {
      const leg = smooth([[x - 27, hem - 20], [x + 27, hem - 20], [x + 23, F - 50], [x - 21, F - 50]]);
      solid(g, leg, '#6a6476', 11 + k); shadeEdge(g, leg, { color: '#2a2030', alpha: 0.3, width: 12, dx: 6, dy: 0 }); outline(g, leg, { w: 2 });
      const shoe = smooth([[x - 30, F - 6], [x - 28, F - 46], [x + 4, F - 56], [x - 52 - 0, F - 40].map((v, i) => (i ? v : x - 52)), [x - 76, F - 22], [x - 72, F - 4]].map((p) => p));
      const sh2 = smooth([[x + 30, F - 6], [x + 28, F - 46], [x - 4, F - 56], [x - 52, F - 40], [x - 76, F - 22], [x - 72, F - 4]]);
      solid(g, sh2, '#3a2e34', 13 + k); pool(g, x - 30, F - 36, 22, 9, '#a898a8', 0.5); outline(g, sh2, { w: 2.2 });
      g.strokeStyle = '#3a2e34'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 20, F - 46); g.lineTo(x - 18, F - 50); g.stroke();
      g.fillStyle = '#e0b850'; g.fillRect(x - 17, F - 56, 13, 11); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.2; g.strokeRect(x - 17, F - 56, 13, 11); void shoe;
    }
    const sk = smooth([[X - 20, Y - 20], [X + 330, Y - 20], [X + 372, hem - 30], [X + 340, hem], [cx, hem + 6], [X + 30, hem], [X - 20, hem - 20]]);
    const pet = []; for (let i = 0; i <= 16; i++) pet.push([X + 8 + i * 22, hem + (i % 2 ? 22 : 12)]);
    const petS = smooth([[X + 4, hem - 30], [X + 362, hem - 30], ...pet.reverse()]);
    solid(g, petS, '#fbf6ea', 21); outline(g, petS, { w: 1.6, a: 0.6 });
    solid(g, sk, '#8fa6cc', 22, { base: '#8aa2c8' });
    g.save(); path(g, sk); g.clip(); g.strokeStyle = 'rgba(250,246,234,0.6)'; g.lineWidth = 9; for (let x = X - 40; x < X + 420; x += 34) { g.beginPath(); g.moveTo(x, Y - 30); g.lineTo(x + (x - cx) * 0.18, hem + 20); g.stroke(); }
    for (let x = X; x < X + 380; x += 60) penLine(g, [[x, Y + 60], [x + (x - cx) * 0.12, hem]], { color: '#4a5a80', w: 1.4, alpha: 0.35 }); g.restore();
    shadeEdge(g, sk, { color: '#3a4a70', alpha: 0.35, width: 40, dx: -14, dy: -16 }); outline(g, sk, { w: 2.6 });
    const ap = smooth([[cx - 120, Y - 20], [cx + 110, Y - 20], [cx + 130, hem - 50], [cx + 104, hem - 34], [cx, hem - 28], [cx - 104, hem - 36], [cx - 134, hem - 50]]);
    solid(g, ap, '#fbf6ea', 23); shadeEdge(g, ap, { color: '#9a8a70', alpha: 0.3, width: 18, dx: -6, dy: -8 });
    for (let i = 0; i < 18; i++) { const x = cx - 128 + i * 14.5; g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(x, hem - 40 + Math.abs(i - 9) * -0.4, 6, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 0.8; g.stroke(); }
    outline(g, ap, { w: 2 });
    const pk = smooth([[cx - 70, hem - 170], [cx - 10, hem - 170], [cx - 12, hem - 112], [cx - 40, hem - 104], [cx - 68, hem - 112]]); solid(g, pk, '#f4ecda', 24); outline(g, pk, { w: 1.6, a: 0.6 });
  };
  const body = spriteOf([-60, -600, 420, 30], paint);
  const head = spriteOf([-90, -110, 110, 6], (g) => { const hd = smooth([[-30, -92], [34, -92], [84, -2], [-60, -2]]); solid(g, hd, '#e2c278', 31);
    g.save(); path(g, hd); g.clip(); for (let i = 0; i < 22; i++) { const u = i / 21; penLine(g, [[-26 + 58 * u, -86], [-58 + 140 * u, 0]], { color: '#a8803a', w: 1.2, alpha: 0.6 }); } g.restore(); shadeEdge(g, hd, { color: '#8a6a2a', alpha: 0.3, width: 16, dx: 0, dy: -8 }); outline(g, hd, { w: 2.2 });
    const band = smooth([[-32, -96], [36, -96], [40, -76], [-36, -76]]); solid(g, band, '#b8504a', 32); outline(g, band, { w: 1.8 }); });
  return (MAIDS = { body, head });
}
export function drawMaid(g, t, o = {}) {
  const S = maidSprite(), s = o.s ?? 2.4, sw = o.sweep ?? t * 0.9, ph = Math.sin(sw * TAU), face = o.face ?? 1, x = o.x ?? 1400, F = o.F ?? 1000;
  g.save(); g.translate(x, F); g.scale(face * s, s);
  // the broom: the handle from her hands (above the frame) to the head on the floor, swishing left and back
  const hx = -40 + 0 * ph, hy = -700, bx = -120 - 110 * ph, by = 0;
  g.save(); g.lineCap = 'round'; g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 17; g.beginPath(); g.moveTo(hx, hy); g.lineTo(bx + 8, by - 62); g.stroke(); g.strokeStyle = '#a8784a'; g.lineWidth = 13; g.stroke(); g.strokeStyle = 'rgba(240,210,160,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - 3, hy); g.lineTo(bx + 5, by - 62); g.stroke(); g.restore();
  g.save(); g.translate(bx, by); g.scale(0.7, 0.7); g.transform(1, 0, -0.25 * Math.cos(sw * TAU), 1, 0, 0); g.drawImage(S.head.c, S.head.x0, S.head.y0, S.head.w, S.head.h); g.restore();
  // a puff of dust ahead of each stroke
  { const u = (sw % 1), a = Math.max(0, Math.sin(u * TAU)); g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) pool(g, bx - 90 - i * 30 - u * 40, -16 - (i % 2) * 18 - u * 20, 26 + u * 20, 14 + u * 8, '#f0e4c8', 0.45 * a); g.restore();
    g.save(); g.strokeStyle = rgba(INK, 0.35 * a); g.lineWidth = 2.2; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(bx - 40, -40 - i * 4, 70 + i * 16, Math.PI - 0.1, Math.PI + 0.5); g.stroke(); } g.restore(); }
  // her skirt, apron, stockings and shoes (swaying a touch with the sweep)
  g.transform(1, 0, 0.02 * ph, 1, 0, 0); g.drawImage(S.body.c, S.body.x0, S.body.y0, S.body.w, S.body.h);
  g.restore();
}

// ================================================================ 6. THE FEAST, on the tabletop (s6)
// Mouse height on the damask cloth: a cheese like a golden cliff, a cake stand of iced cakes, a bowl of grapes, a tall
// wobbly pink jelly, a cream jug, silver candlesticks with breathing flames, crumbs everywhere, and near the front the
// teacup a mouse can hide in. The far room melts into warm candlelit blur behind.
const TB = 470, TVX = 960, TVY = 300;          // the cloth's far edge; its vanishing point
export const TABLE = {
  s: 1, floorY: 830,                                              // mice on the cloth at scale 1 (the feast is at their size)
  walkY: (x) => 830,
  cheese: { x: 430, y: 720 }, cakes: { x: 760, y: 560 }, grapes: { x: 1250, y: 560 },
  jelly: { x: 1060, y: 730, h: 250, rx: 120 },                    // o.jelly 0..1 = wobble amplitude (default 0.12 shimmer); o.jellyT phase clock
  jug: { x: 1370, y: 712 },
  cup: { x: 1580, y: 846, rim: 700, lip: 726, rx: 128 },          // the teacup (rim: its mouth's centre line); peep with rimY = cup.lip (the front rim)
  candles: [{ x: 250, y: 120, base: 600 }, { x: 1690, y: 116, base: 596 }],   // the two silver candlesticks (flame tips flicker)
  nibble: { x: 600, y: 830 }, feast: [{ x: 640, y: 832 }, { x: 900, y: 834 }],   // where they stand to eat (face LEFT toward the cheese)
  view: { cup: { cx: 1500, cy: 620, z: 1.6 }, jelly: { cx: 1000, cy: 560, z: 1.4 } },
};
let FLAY = null; const FREF = {};
function tableRoom(g) {
  const r = rng(6100);
  // the far room, soft and warm: wallpaper, a gilt mirror glowing, a chandelier's candle points, a far doorway
  g.fillStyle = vGrad(g, 0, -MY, 0, TB, [[0, '#6a3a2a'], [0.5, '#8a5236'], [1, '#a8683e']]); g.fillRect(-M - 40, -MY - 40, LW + 80, TB + MY + 60);
  for (let x = -M; x < W + M; x += 110) { g.fillStyle = 'rgba(255,200,140,0.06)'; g.fillRect(x, -MY - 40, 38, TB + 80); }
  pool(g, 960, 160, 300, 220, '#e8b878', 0.45); g.save(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(240,206,140,0.35)'; g.fillRect(830, 40, 260, 300); g.strokeStyle = 'rgba(200,150,70,0.5)'; g.lineWidth = 14; g.strokeRect(830, 40, 260, 300); g.restore();
  for (let i = 0; i < 9; i++) { const x = 600 + i * 90, y = -20 + Math.abs(i - 4) * 14; glow(g, x, y, 40, 40, '#ffd890', 0.25); g.fillStyle = 'rgba(255,240,200,0.8)'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
  pool(g, 1720, 250, 140, 260, '#f0c888', 0.3); pool(g, 200, 300, 200, 200, '#e0a060', 0.25);
  for (let k = 0; k < 26; k++) glow(g, r.range(-M, W + M), r.range(-MY, TB - 40), r.range(14, 40), r.range(14, 40), r.pick(['#ffd890', '#ffc070', '#fff0c0']), r.range(0.08, 0.2));
  g.save(); g.filter = 'blur(3px)'; for (const x of [140, 560, 1360, 1800]) { g.fillStyle = 'rgba(70,36,22,0.5)'; g.fillRect(x - 18, 260, 36, TB - 260); } g.restore();
  // the cloth: white damask in perspective, its weave and woven motifs, and its far edge
  const cl = rect(-M - 40, TB, W + M + 40, H + MY + 40); solid(g, cl, '#f6f0e4', 6101, { base: '#f4eee2' });
  g.save(); path(g, cl); g.clip();
  const xAt = (x0, y) => TVX + (x0 - TVX) * (y - TVY) / (TB - TVY);
  for (let i = -24; i <= 24; i++) { const x0 = TVX + i * 70; g.strokeStyle = i % 2 ? 'rgba(200,190,170,0.18)' : 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, TB); g.lineTo(xAt(x0, H + MY + 40), H + MY + 40); g.stroke(); }
  for (let y = TB + 20, k = 0; y < H + MY; k++) { const d = (y - TVY) / (TB - TVY); for (let i = -14; i <= 14; i++) { const x = TVX + (i * 140 + (k % 2) * 70) * d; g.strokeStyle = 'rgba(190,176,150,0.3)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, 18 * d, 6 * d, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x - 26 * d, y); g.lineTo(x + 26 * d, y); g.stroke(); } y += 34 * d; }
  g.fillStyle = vGrad(g, 0, TB, 0, H + MY, [[0, 'rgba(160,110,60,0.25)'], [0.25, 'rgba(255,240,210,0)'], [1, 'rgba(120,90,60,0.12)']]); g.fillRect(-M - 40, TB, LW + 80, H + MY);
  g.restore();
  penLine(g, [[-M - 40, TB], [W + M + 40, TB]], { w: 2, alpha: 0.5, color: INK, weight: () => 1 });
}
function plate(g, x, y, rx, seed, col = '#fbf8f0') { const sh = ellipse(x, y, rx, rx * 0.22, 40); dark(g, x + 10, y + 8, rx * 1.05, rx * 0.25, '#6a5040', 0.35); solid(g, sh, col, seed); g.strokeStyle = 'rgba(120,150,200,0.6)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 2, rx * 0.8, rx * 0.16, 0, 0, TAU); g.stroke(); outline(g, sh, { w: 1.6, a: 0.6 }); }
function cheese(g, x, y, seed) {
  const r = rng(seed); plate(g, x + 20, y + 4, 260, seed);
  // a big wedge: its point toward us on the left, the cut face lit, the waxy rind at the back right
  const P = [x - 250, y - 10], T = [x - 240, y - 120], B1 = [x + 170, y + 20], B2 = [x + 230, y - 60], U1 = [x + 160, y - 250], U2 = [x + 230, y - 300];
  const face = [P, B1, U1, T], top = [T, U1, U2], rind = [B1, B2, U2, U1];
  solid(g, rind, '#d89a3a', seed + 1); solid(g, top, '#f8dc88', seed + 3); solid(g, face, '#f2c860', seed + 2);
  g.save(); path(g, rind); g.clip(); g.fillStyle = 'rgba(170,100,30,0.35)'; g.fillRect(x + 150, y - 310, 100, 340); g.restore();
  const side = face;
  for (const sh of [face]) { g.save(); path(g, sh); g.clip(); for (let k = 0; k < 14; k++) { const hx = r.range(x - 230, x + 170), hy = r.range(y - 240, y); g.fillStyle = '#c89030'; g.beginPath(); g.ellipse(hx, hy, r.range(8, 22), r.range(6, 15), 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,180,0.6)'; g.beginPath(); g.ellipse(hx + 2, hy + 3, r.range(4, 10), 3, 0, 0, Math.PI); g.fill(); } g.restore(); }
  for (const sh of [rind, top, face]) outline(g, sh, { w: 2 });
  g.fillStyle = '#f4d070'; for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + r.range(-200, 280), y + r.range(6, 40), r.range(5, 12), 4, 0, 0, TAU); g.fill(); }
}
function cakeStand(g, x, y, seed) {
  const r = rng(seed); // a silver stand with two tiers of little iced cakes, at the far side (half scale)
  const col = smooth([[x - 12, y], [x - 8, y - 160], [x + 8, y - 160], [x + 12, y]]); solid(g, col, '#c8c8d0', seed); roundShade(g, col, x - 12, x + 12, 1, 0.6);
  for (const [yy, rx] of [[y, 90], [y - 160, 150]]) { const sh = ellipse(x, yy, rx, rx * 0.16, 40); solid(g, sh, '#d8d8e0', seed + yy); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(x - rx * 0.3, yy - 3, rx * 0.3, 3, 0, 0, TAU); g.fill(); outline(g, sh, { w: 1.4 }); }
  for (let i = 0; i < 5; i++) { const cx = x - 110 + i * 55, cy = y - 166 - (i % 2) * 4, ic = r.pick(['#f8c8d8', '#fbf2e0', '#c8e0f0', '#f8e0a0']);
    const cake = smooth([[cx - 24, cy], [cx - 22, cy - 34], [cx + 22, cy - 34], [cx + 24, cy]]); solid(g, cake, '#d8a870', seed + i); const icing = smooth([[cx - 25, cy - 30], [cx - 20, cy - 46], [cx + 20, cy - 46], [cx + 25, cy - 30], [cx + 12, cy - 22], [cx, cy - 28], [cx - 12, cy - 22]], true); solid(g, icing, ic, seed + 10 + i);
    g.fillStyle = '#d83a3a'; g.beginPath(); g.arc(cx, cy - 50, 6, 0, TAU); g.fill(); outline(g, cake, { w: 1.2 }); outline(g, icing, { w: 1.2 }); }
}
function grapes(g, x, y, seed) {
  const r = rng(seed); const bowl = smooth([[x - 130, y - 70], [x + 130, y - 70], [x + 90, y - 10], [x + 30, y], [x - 30, y], [x - 90, y - 10]]); 
  for (let k = 0; k < 34; k++) { const a = r.range(-1, 1), gx = x + a * 120 * (1 - k / 60), gy = y - 70 - r.range(0, 90) * (1 - Math.abs(a) * 0.6); const gc = r() < 0.5 ? '#7a4a8a' : '#94a84a'; g.fillStyle = gc; g.beginPath(); g.ellipse(gx, gy, 16, 19, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(gx - 5, gy - 6, 4, 0, TAU); g.fill(); }
  solid(g, bowl, '#c8c8d4', seed + 1); roundShade(g, bowl, x - 130, x + 130, 1, 0.6); outline(g, bowl, { w: 1.6 });
}
// a little silver tazza (a low cake stand on a stem) standing on the cloth at mouse height: base y on the cloth, top the
// plate's surface. Painted once per size and place; what sits on it (iced cakes, a sprig of grapes) is drawn by the story
// on top, so a mouse can take one from it and it is gone from the stand.
const TAZ = new Map();
function tazza(g, x, base, top, rx, seed) {
  dark(g, x + 8, base + 4, rx * 0.8, 10, '#6a5040', 0.35);
  const foot = ellipse(x, base - 4, rx * 0.5, rx * 0.1, 30); solid(g, foot, '#d0d0d8', seed); outline(g, foot, { w: 1.2 });
  const col = smooth([[x - rx * 0.38, base - 4], [x - 7, base - 22], [x - 6, top + 14], [x - rx * 0.2, top + 6], [x + rx * 0.2, top + 6], [x + 6, top + 14], [x + 7, base - 22], [x + rx * 0.38, base - 4]]);
  solid(g, col, '#c8c8d0', seed + 1); roundShade(g, col, x - rx * 0.38, x + rx * 0.38, 1, 0.6); outline(g, col, { w: 1.2 });
  const pl = ellipse(x, top, rx, rx * 0.17, 40); solid(g, pl, '#dcdce4', seed + 2);
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(x - rx * 0.3, top - 2, rx * 0.3, 2.5, 0, 0, TAU); g.fill(); outline(g, pl, { w: 1.4 });
}
export function drawTazza(g, x, base, top, rx, seed = 6230) {
  const key = [x, base, top, rx].map((v) => Math.round(v)).join(',');
  let S = TAZ.get(key);
  if (!S) { S = spriteOf([x - rx - 24, top - rx * 0.3 - 12, x + rx + 24, base + 18], (gg) => tazza(gg, x, base, top, rx, seed)); TAZ.set(key, S); }
  drawS(g, S);
}
function creamJug(g, x, y, seed) {
  dark(g, x + 16, y + 6, 110, 18, '#6a5040', 0.35);
  const body = smooth([[x - 70, y], [x - 92, y - 90], [x - 74, y - 170], [x - 96, y - 200], [x + 60, y - 196], [x + 66, y - 160], [x + 84, y - 80], [x + 66, y]]);
  const hd = smooth([[x + 62, y - 170], [x + 120, y - 160], [x + 124, y - 90], [x + 74, y - 60]], false); penLine(g, hd, { w: 18, color: '#3a5a90', alpha: 1 }); penLine(g, hd, { w: 11, color: '#f4f2ec', alpha: 1 });
  solid(g, body, '#f4f2ec', seed); roundShade(g, body, x - 92, x + 84, 1, 0.62); g.save(); path(g, body); g.clip(); for (const yy of [y - 40, y - 140]) { g.strokeStyle = '#4a6aa0'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 100, yy); g.lineTo(x + 100, yy); g.stroke(); } for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(70,100,160,0.7)'; g.beginPath(); g.arc(x - 50 + i * 34, y - 90, 8, 0, TAU); g.fill(); } g.restore();
  g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x - 14, y - 196, 74, 12, 0, 0, TAU); g.fill(); outline(g, body, { w: 2 });
  g.fillStyle = '#fffcf4'; g.beginPath(); g.moveTo(x - 92, y - 200); g.quadraticCurveTo(x - 110, y - 170, x - 100, y - 120); g.quadraticCurveTo(x - 92, y - 150, x - 80, y - 186); g.fill(); // a drip of cream
}
function candlestick(g, x, tip, seed, base) {
  // a tall silver candlestick standing on the cloth, a cream candle in it
  dark(g, x + 20, base + 4, 120, 18, '#6a5040', 0.4);
  const prof = [[base, 150], [base - 16, 150], [base - 40, 90], [base - 60, 40], [base - 80, 64], [base - 96, 32], [tip + 270, 30], [tip + 250, 58], [tip + 236, 36], [tip + 220, 96], [tip + 206, 50]];
  const L = prof.map(([y, w]) => [x - w / 2, y]), R = prof.map(([y, w]) => [x + w / 2, y]); const sh = smooth(L.concat(R.reverse()), true, 3);
  solid(g, sh, '#c4c4cc', seed, { base: '#b8b8c4' }); roundShade(g, sh, x - 75, x + 75, 1.2, 0.58, '255,250,236'); g.save(); path(g, sh); g.clip(); g.strokeStyle = 'rgba(255,224,170,0.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 10, tip + 210); g.lineTo(x + 10, base); g.stroke(); g.restore(); outline(g, sh, { w: 2 });
  const cd = rect(x - 22, tip + 30, x + 22, tip + 210); solid(g, cd, '#f8f0dc', seed + 1); roundShade(g, cd, x - 22, x + 22, 0.8, 0.6); outline(g, cd, { w: 1.6 });
  g.fillStyle = '#fbf4e2'; g.beginPath(); g.moveTo(x + 14, tip + 30); g.quadraticCurveTo(x + 26, tip + 60, x + 20, tip + 96); g.lineTo(x + 14, tip + 50); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, tip + 32); g.lineTo(x + 2, tip + 20); g.stroke();
}
function teacupBack(g) { const C = TABLE.cup, x = C.x, y = C.rim;
  dark(g, x + 20, C.y + 8, 240, 30, '#6a5040', 0.4); const sc = ellipse(x, C.y - 6, 220, 40, 50); solid(g, sc, '#fbf8f2', 6301); g.strokeStyle = 'rgba(90,130,190,0.7)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, C.y - 8, 190, 32, 0, 0, TAU); g.stroke(); outline(g, sc, { w: 1.6 });
  const inner = ellipse(x, y, C.rx, 30, 50); g.fillStyle = '#e8e0d0'; path(g, inner); g.fill(); g.save(); path(g, inner); g.clip(); g.fillStyle = '#b07a48'; g.beginPath(); g.ellipse(x, y + 14, C.rx * 0.9, 20, 0, 0, TAU); g.fill(); g.restore(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y, C.rx, 30, 0, Math.PI, TAU); g.stroke(); FREF.inner = inner; }
function teacupFront(g) { const C = TABLE.cup, x = C.x, y = C.rim, rx = C.rx;
  const hd = smooth([[x + rx - 8, y + 20], [x + rx + 70, y + 10], [x + rx + 60, y + 100], [x + rx - 24, y + 110]], false); penLine(g, hd, { w: 26, color: INK, alpha: 0.8 }); penLine(g, hd, { w: 20, color: '#fbf8f2', alpha: 1 });
  const body = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI; body.push([x + Math.cos(a) * rx, y + Math.sin(a) * 30]); } const bw = [[x - rx, y]].concat([[x - rx * 0.92, y + 70], [x - rx * 0.6, C.y - 40], [x + rx * 0.6, C.y - 40], [x + rx * 0.92, y + 70], [x + rx, y]]);
  const sh = smooth(bw, false, 4).concat(body.slice().reverse().map(([a, b]) => [a, b]).reverse()); const shape = smooth([[x - rx, y], [x - rx * 0.92, y + 70], [x - rx * 0.6, C.y - 40], [x + rx * 0.6, C.y - 40], [x + rx * 0.92, y + 70], [x + rx, y]], false, 4).concat(body.slice(1, -1).reverse().map((p) => p).reverse().slice().reverse());
  const cup = smooth([[x - rx, y], [x - rx * 0.92, y + 70], [x - rx * 0.6, C.y - 40], [x + rx * 0.6, C.y - 40], [x + rx * 0.92, y + 70], [x + rx, y]], false, 4).concat(body.slice(1, -1).map(([a, b]) => [a, b]).filter(() => true).map((p) => p).slice().reverse().reverse().map(([a, b]) => [a, b]).reverse().map((p) => p).reverse().slice(0).reverse());
  void sh; void shape; const pts = smooth([[x - rx, y], [x - rx * 0.92, y + 70], [x - rx * 0.6, C.y - 40], [x + rx * 0.6, C.y - 40], [x + rx * 0.92, y + 70], [x + rx, y]], false, 4); for (let i = 1; i <= 29; i++) { const a = i / 30 * Math.PI; pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * 30]); } void cup;
  solid(g, pts, '#fbf8f2', 6302); roundShade(g, pts, x - rx, x + rx, 0.9, 0.62);
  g.save(); path(g, pts); g.clip(); for (let i = 0; i < 6; i++) { const fx = x - rx * 0.6 + i * rx * 0.24, fy = y + 70 + (i % 2) * 14; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; g.fillStyle = 'rgba(232,140,160,0.85)'; g.beginPath(); g.ellipse(fx + Math.cos(a) * 9, fy + Math.sin(a) * 9, 7, 5, a, 0, TAU); g.fill(); } g.fillStyle = '#e8c050'; g.beginPath(); g.arc(fx, fy, 4, 0, TAU); g.fill(); }
    g.strokeStyle = '#d8b050'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI; i ? g.lineTo(x + Math.cos(a) * rx, y + 6 + Math.sin(a) * 30) : g.moveTo(x + Math.cos(a) * rx, y + 6 + Math.sin(a) * 30); } g.stroke(); g.restore();
  outline(g, pts, { w: 2.2 }); }
function tableLight(g) { g.save(); g.globalCompositeOperation = 'screen'; for (const C of TABLE.candles) pool(g, C.x, 760, 420, 160, '#ffd090', 0.25); pool(g, 960, 700, 900, 260, '#ffe0a8', 0.18); g.restore(); }
export function tableLayers() {
  if (FLAY) return FLAY;
  const near = tm('table-near', () => hlayer((g) => { tableRoom(g); for (const [i, C] of TABLE.candles.entries()) candlestick(g, C.x, C.y, 6210 + i, C.base); cakeStand(g, TABLE.cakes.x, TABLE.cakes.y, 6201); grapes(g, TABLE.grapes.x, TABLE.grapes.y, 6202); plate(g, TABLE.jelly.x, TABLE.jelly.y + 4, 190, 6203); cheese(g, TABLE.cheese.x, TABLE.cheese.y, 6204); creamJug(g, TABLE.jug.x, TABLE.jug.y, 6205);
    const r = rng(6206); for (let k = 0; k < 60; k++) { const y = r.range(740, 1000), x = r.range(-60, 1980), s = 3 + (y - 700) / 40; g.fillStyle = r.pick(['#e8c88a', '#f4dcae', '#d8a868', '#f8e8c8']); g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,80,40,0.35)'; g.lineWidth = 1; g.stroke(); } }));
  const front = tm('table-front', () => hlayer((g) => { const r = rng(6220); for (let k = 0; k < 14; k++) { const x = r.range(-80, 2000), y = r.range(960, 1100); g.fillStyle = r.pick(['#e8c88a', '#f4dcae']); g.beginPath(); g.ellipse(x, y, 14, 8, r() * 3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,80,40,0.4)'; g.lineWidth = 1.4; g.stroke(); } }));
  const gz = (c, T) => opaqueGlaze(c, (cc) => { atop(cc, 'soft-light', 0.3, (g) => BIG(g, '#ffc880'), T); atop(cc, 'multiply', 0.3, (g) => { const rg = g.createRadialGradient(960, 600, 200, 960, 600, 1500); rg.addColorStop(0, '#fff8ec'); rg.addColorStop(1, '#b0886a'); BIG(g, rg); }, T); });
  gz(near); gz(front); lightPass(near, tableLight);
  const cupB = spriteOf([1340, 640, 1840, 900], teacupBack), cupF = spriteOf([1340, 640, 1840, 900], teacupFront); for (const S of [cupB, cupF]) { const c = cloneC(S.c); gz(c, spriteT(S)); S.c = to8(c); }
  return (FLAY = finish({ near, front, cupB, cupF, mood: 'party' }));
}
// the jelly: a fluted castle mould in wobbling pink, painted each frame. a = amplitude 0..1, tt = its clock
export function drawJelly(g, tt, a = 0.12, o = {}) {
  const J = { ...TABLE.jelly, ...o }, x = J.x, y = J.y, h = J.h, rx = J.rx, w = a * (Math.sin(tt * 9) * 0.8 + Math.sin(tt * 14.3) * 0.2), sq = 1 + 0.06 * a * Math.cos(tt * 18);
  const prof = (u) => { const tier = u < 0.42 ? [0, 0.42, 1, 0.84] : u < 0.76 ? [0.42, 0.76, 0.84, 0.66] : [0.76, 1, 0.66, 0.46]; const v = (u - tier[0]) / (tier[1] - tier[0]); return lerp(tier[2], tier[3], v) + 0.08 * Math.sin(Math.PI * v) - (u > 0.94 ? (u - 0.94) * 2.6 : 0); };
  const off = (u) => w * 70 * Math.pow(u, 1.3), Y = (u) => y - u * h / sq;
  const L = [], R = []; for (let i = 0; i <= 24; i++) { const u = i / 24; L.push([x + off(u) - rx * prof(u) * (1 + 0.04 * a * Math.sin(tt * 18)), Y(u)]); R.push([x + off(u) + rx * prof(u) * (1 + 0.04 * a * Math.sin(tt * 18)), Y(u)]); }
  const topY = Y(1), topX = x + off(1), topR = rx * prof(1); const top = []; for (let i = 0; i <= 20; i++) { const b = Math.PI + i / 20 * Math.PI; top.push([topX + Math.cos(b) * topR, topY + Math.sin(b) * topR * 0.22]); }
  const sh = L.concat(top.slice(1, -1).map(([px, py]) => [px, py]).reverse().reverse().slice().map((p) => p).filter(Boolean)).concat(R.slice().reverse());
  const shape = [...L, ...top.slice(1, -1), ...R.slice().reverse()]; void sh;
  dark(g, x + 16, y + 6, rx * 1.1, 18, '#a03050', 0.3);
  g.fillStyle = '#e8708a'; path(g, shape); g.fill();
  g.save(); path(g, shape); g.clip();
  const lg = g.createLinearGradient(x - rx, 0, x + rx, 0); lg.addColorStop(0, 'rgba(150,30,60,0.5)'); lg.addColorStop(0.35, 'rgba(255,170,190,0.15)'); lg.addColorStop(0.6, 'rgba(255,200,210,0.3)'); lg.addColorStop(1, 'rgba(140,30,60,0.55)'); g.fillStyle = lg; g.fillRect(x - rx * 1.5, y - h - 60, rx * 3, h + 80);
  for (let k = -3; k <= 3; k++) { g.strokeStyle = 'rgba(160,40,70,0.35)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, px = x + off(u) + Math.sin(k / 3.6 * Math.PI / 2) * rx * prof(u); i ? g.lineTo(px, Y(u)) : g.moveTo(px, Y(u)); } g.stroke(); }
  g.fillStyle = 'rgba(255,240,244,0.75)'; g.beginPath(); for (let i = 3; i <= 20; i++) { const u = i / 24; g.lineTo(x + off(u) - rx * prof(u) * 0.55, Y(u)); } for (let i = 20; i >= 3; i--) { const u = i / 24; g.lineTo(x + off(u) - rx * prof(u) * 0.42, Y(u)); } g.fill();
  g.fillStyle = 'rgba(255,200,150,0.4)'; g.beginPath(); g.ellipse(x + off(0.1) + 10, y - 20, rx * 0.5, 14, 0, 0, TAU); g.fill();
  g.restore();
  g.fillStyle = '#f4a0b0'; path(g, top); g.fill(); g.fillStyle = 'rgba(255,240,244,0.6)'; g.beginPath(); g.ellipse(topX - topR * 0.3, topY - 3, topR * 0.3, 4, 0, 0, TAU); g.fill();
  penLine(g, shape, { closed: true, color: '#8a2a44', w: 2, alpha: 0.7, wobble: 0.3 });
  // a cherry on top, riding the wobble
  g.fillStyle = '#c8202e'; g.beginPath(); g.arc(topX, topY - 18, 18, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.6; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(topX - 6, topY - 24, 5, 0, TAU); g.fill();
  g.strokeStyle = '#5a7a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(topX, topY - 34); g.quadraticCurveTo(topX + 10 + w * 20, topY - 70, topX + 26, topY - 80); g.stroke();
}
// The tabletop for one frame. o: jelly (wobble amplitude 0..1, default 0.12), jellyT (its clock, default t),
// behind(g) (behind the jelly, e.g. a mouse half-hidden by it), actors(g) (in front of the cheese, jelly and jug),
// cup(g, front) (actors INSIDE the teacup: draw the mouse, calling front(g) between its head and its paws; default just
// draws the front), after(g), ambient.
export function drawTable(g, t, c, mood = 'party', o = {}) {
  const L = tableLayers(), amb = o.ambient !== false;
  g.fillStyle = '#4a2a1a'; g.fillRect(0, 0, W, H);
  drawH(g, c, L.near); cam(g, c, 1);
  if (amb) { const f = flicker(t, 3); glow(g, 960, 0, 700, 200, '#ffd890', 0.08 * f); }
  if (o.behind) o.behind(g);
  drawJelly(g, o.jellyT ?? t, o.jelly ?? 0.12);
  if (o.actors) o.actors(g);
  drawS(g, L.cupB); const front = (gg) => drawS(gg, L.cupF); if (o.cup) o.cup(g, front); else front(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  for (const [i, C] of TABLE.candles.entries()) { const f = flicker(t, 11 + i); flame(g, t, C.x, C.y + 34, 54, 1.4, 21 + i); glow(g, C.x, C.y, 160 * f, 170 * f, '#ffc870', 0.32 * f); glow(g, C.x, C.y + 30, 40, 60, '#fff4d0', 0.4); }
  if (amb) dustMotes(g, t, 26, { x0: 200, x1: 1700, y0: 60, y1: 700 }, 8, 0.8);
  if (o.after) o.after(g);
}

// ================================================================ 7. INSIDE THE MOUSEHOLE (s9 safe, s10 goodbye)
// The town mouse's snug: lath and old brick, a matchbox bed with a hanky, a cotton-reel table with a thimble cup, a
// button, a candle stub. Through the arched hole on the right the bright dining room glows (the real dining set,
// magnified and softly out of focus). Moods: 'party' (the room ablaze outside) and 'night' (the room dim outside, the
// stub lit inside, for the goodbye).
export const HOLE = {
  s: 1, floorY: 840,
  arch: { x: 1340, w: 600, top: 150, foot: 800 },                 // the opening onto the room (o.outside draws INSIDE it, in dining-room coords)
  out: { cx: 420, cy: 600, z: 1.5 },                              // which part of the dining room shows through the arch (centre, zoom)
  hug: { x: 800, y: 842, s: 1 },                                  // the goodbye hug (country on the LEFT facing right, nose to nose with town)
  safe: [{ x: 800, y: 838 }, { x: 1020, y: 840 }],                 // tumbling in, panting safe
  bed: { x: 300, y: 820 }, reel: { x: 1810, y: 830 }, stub: { x: 580, y: 770 },
  view: { hug: { cx: 860, cy: 600, z: 1.45 } },
};
const HLAY = {};
function holeRoom(g, night) {
  const r = rng(7100), A = HOLE.arch;
  // walls: old brick behind laths, beams; the floor: rough plank
  const wall = rect(-M - 40, -MY - 40, W + M + 40, 790); solid(g, wall, '#6a4a38', 7101, { base: '#5e4232' });
  g.save(); path(g, wall); g.clip();
  for (let y = -MY, row = 0; y < 790; y += 52, row++) for (let x = -M - 40 + (row % 2) * 60; x < W + M + 40; x += 120) { const c = r.pick(['#6a4a3a', '#5e4234', '#745040', '#58402f', '#7a5644']); const bk = rect(x + 4 + r.range(-3, 3), y + 4, x + 114 + r.range(-6, 4), y + 48 + r.range(-3, 2)); g.fillStyle = c; path(g, bk); g.fill(); g.fillStyle = 'rgba(255,220,180,0.08)'; g.fillRect(x + 6, y + 6, 106, 8); }
  for (let x = -M; x < W + M + 40; x += 210) { const lt = rect(x, -MY - 40, x + 34, 790); solid(g, lt, '#8a6a48', 7102 + x); outline(g, lt, { w: 1.4, a: 0.5 }); }
  const bm = rect(-M - 40, -MY - 40, W + M + 40, 40); woodGrain(g, bm, [-M - 40, -MY - 40, W + M + 40, 40], '#5a3a24', 7103, { n: 16 });
  for (let k = 0; k < 4; k++) { const x = r.range(100, 1700); g.strokeStyle = 'rgba(240,240,240,0.25)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + Math.cos(i) * 80, 40 + Math.abs(Math.sin(i)) * 80); g.stroke(); } } // a cobweb or two (friendly, dusty)
  g.restore(); outline(g, [[-M - 40, 40], [W + M + 40, 40]], { open: true, w: 2 });
  const fl = rect(-M - 40, 780, W + M + 40, H + MY + 40); woodGrain(g, fl, [-M - 40, 780, W + M + 40, H + MY + 40], '#7a5434', 7104, { n: 40 }); penLine(g, [[-M - 40, 782], [W + M + 40, 782]], { w: 2.2, alpha: 0.7, color: INK, weight: () => 1 });
  // the arch's opening (filled per frame with the room) and its thick gnawed reveal
  const op = []; op.push([A.x - A.w / 2, A.foot + 20]); for (let i = 0; i <= 30; i++) { const a = Math.PI + i / 30 * Math.PI; op.push([A.x + Math.cos(a) * A.w / 2, A.top + A.w / 2 + Math.sin(a) * A.w / 2 * (A.foot - A.top - A.w / 2 + A.w / 2) / (A.w / 2) * 0.5 + 0]); } op.push([A.x + A.w / 2, A.foot + 20]);
  const arch = []; arch.push([A.x - A.w / 2, A.foot + 20]); const rr = A.w / 2, sy = A.top + rr; for (let i = 0; i <= 30; i++) { const a = Math.PI + i / 30 * Math.PI; arch.push([A.x + Math.cos(a) * rr, sy + Math.sin(a) * rr]); } arch.push([A.x + rr, A.foot + 20]); void op;
  HREF.arch = arch; const rev = arch.map(([x, y]) => [A.x + (x - A.x) * 1.12, A.foot + (y - A.foot) * 1.08]); solid(g, rev, '#8a5a3a', 7105); g.save(); path(g, rev); g.clip(); for (let k = 0; k < 30; k++) { g.strokeStyle = 'rgba(60,30,16,0.4)'; g.lineWidth = 2; const a = Math.PI + r() * Math.PI; g.beginPath(); g.moveTo(A.x + Math.cos(a) * rr * 1.12, sy + Math.sin(a) * rr * 1.1); g.lineTo(A.x + Math.cos(a) * rr * 1.02, sy + Math.sin(a) * rr); g.stroke(); } g.restore(); outline(g, rev, { w: 2 });
  g.fillStyle = '#000'; path(g, arch); g.fill();
  // the snug's things: a matchbox bed with a hanky, a cotton-reel table, a thimble cup, a button, a candle stub
  { const B = HOLE.bed; dark(g, B.x + 20, B.y + 10, 220, 22, '#2a1a10', 0.5); const box = rect(B.x - 200, B.y - 90, B.x + 200, B.y); solid(g, box, '#d8c088', 7110); g.save(); path(g, box); g.clip(); g.fillStyle = '#c8402e'; g.fillRect(B.x - 200, B.y - 90, 400, 26); g.fillStyle = '#2a4a8a'; g.fillRect(B.x - 60, B.y - 60, 120, 40); g.fillStyle = '#f4e8c8'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(B.x - 36 + i * 36, B.y - 40, 9, 12, 0, 0, TAU); g.fill(); } g.fillStyle = '#c8402e'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(B.x - 36 + i * 36, B.y - 46, 5, 0, TAU); g.fill(); } g.restore(); outline(g, box, { w: 2 });
    const hk = smooth([[B.x - 190, B.y - 90], [B.x - 120, B.y - 140], [B.x + 60, B.y - 136], [B.x + 196, B.y - 96], [B.x + 210, B.y - 40], [B.x + 150, B.y - 70], [B.x - 180, B.y - 70]]); solid(g, hk, '#f4eee0', 7111); g.save(); path(g, hk); g.clip(); for (let x = B.x - 220; x < B.x + 220; x += 30) { g.fillStyle = 'rgba(200,80,80,0.35)'; g.fillRect(x, B.y - 150, 10, 90); } g.restore(); outline(g, hk, { w: 1.8 });
    const pl = ellipse(B.x - 130, B.y - 112, 60, 26, 30); solid(g, pl, '#fbf6ea', 7112); outline(g, pl, { w: 1.6 }); }
  { const R = HOLE.reel; dark(g, R.x + 10, R.y + 8, 110, 16, '#2a1a10', 0.5); const rl = rect(R.x - 70, R.y - 150, R.x + 70, R.y); solid(g, rl, '#5a8ab0', 7113); g.save(); path(g, rl); g.clip(); for (let y = R.y - 140; y < R.y; y += 6) { g.strokeStyle = 'rgba(30,60,100,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(R.x - 70, y); g.lineTo(R.x + 70, y + 3); g.stroke(); } g.restore();
    for (const yy of [R.y - 150, R.y]) { const e = ellipse(R.x, yy, 100, 18, 30); solid(g, e, '#c89a68', 7114 + yy); outline(g, e, { w: 1.6 }); } outline(g, rl, { w: 1.8 });
    const th = smooth([[R.x + 10, R.y - 166], [R.x + 14, R.y - 226], [R.x + 64, R.y - 226], [R.x + 70, R.y - 166]]); solid(g, th, '#c8c8d0', 7115); g.save(); path(g, th); g.clip(); for (let k = 0; k < 20; k++) { g.fillStyle = 'rgba(80,80,100,0.5)'; g.beginPath(); g.arc(R.x + 18 + (k % 5) * 12, R.y - 176 - Math.floor(k / 5) * 12, 2.4, 0, TAU); g.fill(); } g.restore(); outline(g, th, { w: 1.6 });
    g.fillStyle = '#4a2a5a'; g.beginPath(); g.arc(R.x - 30, R.y - 172, 14, 0, TAU); g.fill(); g.fillStyle = '#c8202e'; g.beginPath(); g.arc(R.x - 46, R.y - 168, 10, 0, TAU); g.fill(); }
  { const b = ellipse(700, 880, 70, 20, 30); solid(g, b, '#c88a3a', 7116); for (const [dx, dy] of [[-14, -4], [14, -4], [-14, 6], [14, 6]]) { g.fillStyle = '#5a3a14'; g.beginPath(); g.ellipse(700 + dx, 836 + dy, 5, 2.5, 0, 0, TAU); g.fill(); } outline(g, b, { w: 1.4 }); }
  { const S = HOLE.stub; const cd = rect(S.x - 22, S.y - 60, S.x + 22, S.y + 50); solid(g, cd, '#f4e8cc', 7117); outline(g, cd, { w: 1.6 }); const sc = ellipse(S.x, S.y + 54, 54, 12, 30); solid(g, sc, '#a8a8b4', 7118); outline(g, sc, { w: 1.4 }); g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(S.x, S.y - 60); g.lineTo(S.x + 2, S.y - 72); g.stroke(); }
}
const HREF = {};
export function holeLayers(mood = 'party') {
  const night = mood === 'night', key = night ? 'night' : 'party'; if (HLAY[key]) return HLAY[key];
  const near = tm('hole-' + key, () => hlayer((g) => holeRoom(g, night)));
  opaqueGlaze(near, (cc) => { if (!night) { atop(cc, 'multiply', 0.8, (g) => { const rg = g.createRadialGradient(1340, 640, 200, 1100, 640, 1400); rg.addColorStop(0, '#ffe8c8'); rg.addColorStop(0.45, '#b89070'); rg.addColorStop(1, '#4a3a38'); BIG(g, rg); }); }
    else { atop(cc, 'multiply', 0.85, (g) => { const rg = g.createRadialGradient(580, 700, 60, 700, 700, 1500); rg.addColorStop(0, '#ffe0b0'); rg.addColorStop(0.35, '#a89088'); rg.addColorStop(1, '#4a5470'); BIG(g, rg); }); } });
  lightPass(near, (g) => { g.save(); g.globalCompositeOperation = 'screen'; if (!night) { pool(g, 1300, 800, 600, 140, '#ffd8a0', 0.35); pool(g, 900, 820, 700, 120, '#ffc890', 0.15); } else pool(g, 600, 740, 520, 260, '#ffc070', 0.35); g.restore(); });
  return (HLAY[key] = finish({ near, mood: key }));
}
// The snug for one frame. o: outside(g) (actors seen through the arch, in DINING coordinates, e.g. Marmalade's
// paw), behind(g), actors(g), after(g), ambient.
export function drawHole(g, t, c, mood = 'party', o = {}) {
  const L = holeLayers(mood), night = L.mood === 'night', A = HOLE.arch, O = HOLE.out, amb = o.ambient !== false;
  g.fillStyle = '#2a1a12'; g.fillRect(0, 0, W, H);
  drawH(g, c, L.near); cam(g, c, 1);
  // through the arch: the dining room, magnified and a little out of focus, brighter than in here
  g.save(); path(g, HREF.arch); g.clip();
  g.save(); g.translate(A.x, (A.top + A.foot) / 2 + 40); g.scale(O.z, O.z); g.translate(-O.cx, -O.cy);
  const D = diningLayers(night ? 'goodnight' : 'party'); g.filter = 'blur(1.5px)'; g.drawImage(D.near, -M, -MY, LW, LH); g.filter = 'none'; if (o.outside) o.outside(g); g.filter = 'blur(2px)'; g.drawImage(D.front, -M, -MY, LW, LH); g.filter = 'none'; g.restore();
  glow(g, A.x, A.foot - 100, A.w * 0.7, 300, night ? '#8aa0d0' : '#ffd8a0', night ? 0.2 : 0.22); if (amb && !night) dustMotes(g, t, 16, { x0: A.x - A.w / 2, x1: A.x + A.w / 2, y0: A.top, y1: A.foot }, 12, 1);
  g.restore(); penLine(g, HREF.arch.slice(1, -1), { w: 3, color: INK, alpha: 0.7 });
  // the light from the room falls in across the floor
  g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(20px)'; g.fillStyle = night ? 'rgba(120,140,200,0.12)' : 'rgba(255,210,150,0.3)'; g.beginPath(); g.moveTo(A.x - A.w / 2, A.foot); g.lineTo(A.x + A.w / 2, A.foot); g.lineTo(A.x + A.w * 0.2, H + 40); g.lineTo(A.x - A.w * 1.4, H + 40); g.fill(); g.restore();
  // the candle stub
  { const S = HOLE.stub, f = flicker(t, 5), k = night ? 1 : 0.6; flame(g, t, S.x + 2, S.y - 70, 44, 1.1, 9); glow(g, S.x, S.y - 90, 240 * f, 220 * f, '#ffc070', 0.28 * k * f); }
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  if (night && o.grade !== false) { g.save(); g.globalCompositeOperation = 'multiply'; const rg = g.createRadialGradient(580, 700, 80, 700, 700, 1500); rg.addColorStop(0, '#fff4e4'); rg.addColorStop(0.45, '#d8ccc4'); rg.addColorStop(1, '#8a92b0'); g.fillStyle = rg; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  if (o.after) o.after(g);
}

// ================================================================ registry
// @@REGISTRY@@
export function layersFor(set, mood) { const f = { country: countryLayers, burrow: burrowLayers, journey: journeyLayers, town: townLayers, dining: diningLayers, table: tableLayers, hole: holeLayers }[set]; return f && f(mood); }
