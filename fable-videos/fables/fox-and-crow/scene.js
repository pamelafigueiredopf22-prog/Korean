// The Fox and the Crow: scenery and environment (the "3" standard, after fables/lion-and-mouse/scene.js).
//
// Pen-and-wash storybook: broken washes with the paper showing, granulation, fine broken ink on everything. Painters
// draw in the page coordinates of a 1920x1080 frame; layers carry the camera margins (M, MY) and the big sets are
// painted at 2x (hlayer) so the camera can push in to ~2.2x and stay crisp. Each set is painted ONCE in its own plain
// colours and cached; a mood is its own sky plus a brushed glaze and a painted light pass (cast shadows, sunlit edges,
// dapples), not a flat tint. Per frame only cached canvases and small live things are drawn.
// Moods: 'morning' (warm summer morning, sun low on the right), 'late' (late morning, higher whiter sun, short
// shadows), 'sunset' (pink and gold), 'night' (moon, stars, fireflies). Not every set has every mood (see below).
//
// Places (every draw function: drawXxx(g, t, c, mood, o); c = view(cx, cy, zoom); hooks o.behind(g) (after the set,
// before the actors), o.actors(g), o.after(g) (over everything); o.ambient false turns the live life off)
//   WINDOW   windowLayers(mood) / drawWindow(g, t, c, mood, o)   moods 'morning', 'late'. The farmer's wife's kitchen
//            window from the garden: limewashed wall under the thatch, gingham curtains, a jug of daisies inside,
//            a stone sill with the bird crumbs and the golden cheese, a flower box, a climbing rose, hollyhocks; past the
//            cottage's corner the meadow and the oak far off (where the crow flies). o.cheese (default true: the
//            cheese on the sill), o.crumbs 0..1 (how many crumbs are left; 'late' has fresh ones).
//            Spots: WINDOW.sill {x0, x1, y} (the sill's top, feet on y), WINDOW.land {x, y, s} (the crow lands here,
//            facing LEFT toward the cheese; s = crow3 scale for this close set), WINDOW.cheese {x, y, size} (drawCheese),
//            WINDOW.flyIn [[x, y]...] (from the sky on the right to land), WINDOW.flyOut [[x, y]...] (off to the oak),
//            WINDOW.oakFar [x, y] (the oak, small, past the corner).
//   OAK      oakLayers(mood) / drawOak(g, t, c, mood, o)   moods 'morning', 'late', 'sunset', 'night'. The main
//            stage: a big friendly oak at the woods' edge, its sturdy low limb reaching out over the path into open
//            sky (so the black crow reads against the sky), the path coming in from the right and winding past the
//            fox's spot, under the oak and into the woods; the meadow of buttercups, the hills and the farmhouse far
//            off on the right. o.starsK, o.starsAppear, o.moonK, o.fireflies (count), o.breeze, o.owl (night).
//            Spots: OAK.perch {x, y, s} (crow3 feet on the limb's top, s 0.37 = 0.8 x the fox's), OAK.perchTopAt(x)
//            (the limb's top at x, for hops along it), OAK.high {x, y, s} (a higher perch, s1 landing), OAK.fox {x, y, s}
//            (the fox's sit spot below the perch, facing LEFT, looking up), OAK.enter (the path's entry, right edge),
//            OAK.path (right -> left, into the woods), OAK.pathAt(u) -> {x, y, k} (u 0 entry .. 1 into the woods;
//            k: scale factor for distance, 1 at the fox's spot), OAK.groundAt(x) (the path's y), OAK.drop {from, to}
//            (the cheese's fall from the crow's beak to the fox's paws; use the rigs' beakTip / mouthAt for exact),
//            OAK.cheeseGround [x, y] (where it would land on the path), OAK.woods [x, y] (where the path enters the
//            woods), OAK.moon, OAK.sun.
//   TROT     trotParallax(mood) / drawTrot(g, P, c, scroll, t, o)   the fox's trot-in along the meadow path, side-on
//            and multiplane: sky .03, far .12 (hills, the farmhouse), mid .35 (meadow, hedgerow, the woods and the oak
//            at the end), back .7 (tall grass, foxgloves, a stile and fence), path 1, near 1.6 (grass and buttercups
//            sweeping past in front, with gaps). The fox trots LEFT and the camera keeps pace, so the world slides
//            RIGHT as scroll grows. moods 'morning', 'late'. TROT_PAN: max, groundAt(x, scroll), foxS (his scale),
//            stileAt / foxglovesAt / oakAt (scrolls that bring each to page x 960).
//   NEST     nestLayers(mood) / drawNest(g, t, c, mood, o)   moods 'sunset', 'night'. High in the oak: the crow's
//            twig nest in a fork of two great limbs, the meadow far below with the farmhouse (its window lit at night),
//            the moon. o.sleeper(g) is drawn INSIDE the nest (between its back and its front wall); o.actors after.
//            Spots: NEST.crow {x, y, s} (crow3 feet, sitting low in the nest; s 0.7 for this close set),
//            NEST.landFrom [[x, y]...] (her flight in), NEST.moon, NEST.farmWindow.
//   DEN      denLayers(mood) / drawDen(g, t, c, mood, o)   moods 'sunset', 'night'. The fox's den under the roots
//            of an old beech in the woods: the roots arch over a snug hollow with a bed of soft dry leaves, ferns and
//            bluebells round it, the sky through the trees. o.sleeper(g) is drawn in the hollow (under the front
//            root lip and ferns). Spots: DEN.fox {x, y, s} (fox3 curled: feet line, s 0.5), DEN.mouth (the hollow's
//            opening, {x, y, rx, ry}), DEN.walkIn [[x, y]...] (his way in from the right), DEN.moon.
// Ambient life (functions of t, cheap): breeze, swayGrass, butterflies, bees, sunMotes, driftLeaves, thistledown;
// at night glowFlies (fireflies), softStars, mist, owl. Keep the lower ~180 px for the captions: no key spot is
// below y 880.
import { W, H, rng, canvas, pool, smooth, ellipse, fluffy, rgba, shade, tint, mix, noise1, penLine, path, ink, sketch,
  hatch, clamp, lerp, granulate, shadeEdge, ribbon, speckle } from '../../engine/watercolor.js';
import { M, MY, LW, LH, cam } from '../../engine/stage.js';
import { drawCheese } from '../../engine/characters/fox3.js';
import { cumulus, grassFlicks } from '../north-wind-and-sun/legacy.js';
import * as LM from '../lion-and-mouse/scene.js';

const { dwash: wash, brushW, dz, rect, yOn, hillLine, hillBand, stone, softShadow, limb, limbShape, clump, oakLeaf, roundTree,
  forestTrunk, grassStalk, tallGrass, flowerAt, foxglove, frond, fernClump, C, moodGlaze, paintSky, drawMoon, nightSky,
  breeze, grassSpots, swayGrass, glowFlies, driftLeaves, thistledown, sunMotes, mist, owl, softStars, hlayer, drawH } = LM;
export { view, RES, breeze, swayGrass, glowFlies, driftLeaves, thistledown, sunMotes, mist, softStars, drawMoon } from '../lion-and-mouse/scene.js';
const RES = LM.RES;
const INKC = '#3a2c24';
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- moods
export const MOODS = {
  morning: { name: 'morning', sky: ['#7fa8d0', '#b4cede', '#f6e6c4'], cloud: '#fdf8ee', cloudShade: '#b4c0d4', sun: [1690, 130], sunCol: '#fff6d8', glow: '#ffe0a0',
    haze: '#e8e8d8', hazeK: 0.2, shadow: '#4c6040', shadowA: 0.26, light: '#ffdca0', warm: 0.3 },
  late: { name: 'late', sky: ['#6e9ed0', '#a2c4e2', '#e4ecdc'], cloud: '#ffffff', cloudShade: '#aabcd2', sun: [1380, 30], sunCol: '#fffbe8', glow: '#fff0c0',
    haze: '#e6eae0', hazeK: 0.16, shadow: '#4a5e40', shadowA: 0.24, light: '#fff0c8', warm: 0.16 },
  sunset: { ...LM.MOODS.dusk, sky: ['#9a8cc0', '#eca8a0', '#fcd090'], sun: [1580, 560], shadow: '#5a4a50', shadowA: 0.34, haze: '#f4d0b0', hazeK: 0.3 },
  night: LM.MOODS.night,
};
const MD = (m) => (typeof m === 'object' ? m : MOODS[m] || MOODS.morning);
const isNight = (m) => m.name === 'night';
const isDay = (m) => m.name === 'morning' || m.name === 'late';
// set-up timing per painter (ms)
export const TIMING = {};
const tm = (k, fn) => { const t0 = performance.now(); const v = fn(); TIMING[k] = (TIMING[k] || 0) + performance.now() - t0; return v; };
function to8(c) { const o = canvas(c.width, c.height, false); o.getContext('2d').drawImage(c, 0, 0); return o; }
function cloneC(c) { const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; }
const pageG = (c, res = RES) => { const g = c.getContext('2d'); g.setTransform(res, 0, 0, res, M * res, MY * res); return g; };
function grain(c, s = 0.2, seed = 5) { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); granulate(g, c.width, c.height, s, seed); g.restore(); }
function maskOf(...layers) {
  const m = canvas(LW, LH, false), g = m.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, LW, LH);
  g.globalCompositeOperation = 'destination-out'; for (const L of layers) g.drawImage(L, 0, 0, LW, LH); return m;
}
// paint fn(g) in page coordinates onto a scratch canvas, keep it only where c is painted, then composite it with op
function atop(c, op, alpha, fn, res = RES) {
  const tmp = canvas(c.width, c.height, false), g = pageG(tmp, res); fn(g);
  const t = tmp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'destination-in'; t.drawImage(c, 0, 0);
  const d = c.getContext('2d'); d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = op; d.globalAlpha = alpha; d.drawImage(tmp, 0, 0); d.restore();
}
// the mood glaze for a land layer: day moods get a warm sun-side glow and a faint cool on the far side (never a cast
// over everything); sunset and night use the brushed glazes of the lion's sets. o.y0/o.y1: the page band of the layer.
function glazeFor(c, m, res = RES, seed = 5, o = {}) {
  const k = o.k ?? 1, BIG = (g, f) => { g.fillStyle = f; g.fillRect(-M - 8000, -MY - 200, 24000, LH + 400); };
  if (isNight(m)) {
    // moonlight: a cool blue-grey with a touch of green in it, so warm bark goes grey-blue, never mauve
    atop(c, 'multiply', 0.94 * k, (g) => { const lg = g.createLinearGradient(0, -MY, 0, H + MY); lg.addColorStop(0, '#6c84b4'); lg.addColorStop(1, '#4e6690'); BIG(g, lg);
      const r = rng(seed); g.filter = 'blur(30px)'; for (let i = 0; i < 40; i++) { g.fillStyle = rgba(r.pick(['#8aa0c8', '#4a5c88', '#6a86a8']), 0.35); g.beginPath(); g.ellipse(r.range(-M, W + M + 3000), r.range(-MY, H + MY), r.range(200, 500), r.range(40, 90), r.gauss(0, 0.1), 0, TAU); g.fill(); } }, res);
    atop(c, 'soft-light', 0.3 * k, (g) => BIG(g, '#1c2650'), res);
    return;
  }
  if (!isDay(m)) {
    // sunset: gold from the sun, a soft peach over the land, a little rose in the shadows (no violet cast)
    const [sx, sy] = o.sun || m.sun;
    atop(c, 'soft-light', 0.62 * k, (g) => { const rg = g.createRadialGradient(sx, sy, 60, sx, sy, 2400); rg.addColorStop(0, '#ffc070'); rg.addColorStop(0.5, '#f4a880'); rg.addColorStop(1, '#a08898'); BIG(g, rg); }, res);
    atop(c, 'multiply', 0.3 * k, (g) => { const lg = g.createLinearGradient(0, 300, 0, H + MY); lg.addColorStop(0, '#fff0dc'); lg.addColorStop(1, '#d8b0a4'); BIG(g, lg); }, res);
    return;
  }
  const [sx, sy] = o.sun || m.sun;
  atop(c, 'soft-light', m.warm * (o.k ?? 1), (g) => { const rg = g.createRadialGradient(sx, sy, 50, sx, sy, 2200); rg.addColorStop(0, '#ffd890'); rg.addColorStop(0.55, '#f8d8a0'); rg.addColorStop(1, '#a8b8d0'); g.fillStyle = rg; g.fillRect(-M - 8000, -MY - 200, 24000, LH + 400); }, res);
  atop(c, 'multiply', 0.1 * (o.k ?? 1), (g) => { g.fillStyle = '#f4e4c4'; g.fillRect(-M - 8000, -MY - 200, 24000, LH + 400); }, res);
}

// ---------------------------------------------------------------- skies
// a summer day sky: blue washed down to a warm horizon, the sun's glow, fat cumulus clouds with pen tops
export function paintDaySky(g, mood, o = {}) {
  const m = MD(mood), { hz = 620, seed = 3, x0 = -M, x1 = W + M, y0 = -MY, y1 = H + MY } = o, r = rng(seed), SW = x1 - x0 + 40;
  g.fillStyle = '#f4ecdc'; g.fillRect(x0 - 20, y0 - 10, SW, y1 - y0 + 20);
  const grd = g.createLinearGradient(0, y0, 0, hz + 40);
  grd.addColorStop(0, m.sky[0]); grd.addColorStop(0.55, m.sky[1]); grd.addColorStop(1, m.sky[2]);
  g.globalAlpha = 0.92; g.fillStyle = grd; g.fillRect(x0 - 20, y0 - 10, SW, y1 - y0 + 20); g.globalAlpha = 1;
  const box = [[x0 - 40, y0 - 40], [x1 + 40, y0 - 40], [x1 + 40, hz + 60], [x0 - 40, hz + 60]];
  brushW(g, box, [m.sky[0], tint(m.sky[0], 0.25), m.sky[1], shade(m.sky[0], 0.06)], { seed, count: Math.round(70 * SW / 2100), width: [30, 90], len: [200, 640], alpha: [0.1, 0.22], base: 0.04, blur: 3, angle: () => -0.03, lifts: 0.22 });
  const sx = o.sunX ?? m.sun[0], sy = o.sunY ?? m.sun[1];
  pool(g, sx, sy, 900, 520, m.glow, 0.45); pool(g, sx, sy, 300, 240, '#fff6dc', 0.7);
  if (o.sun !== false) { g.save(); g.filter = 'blur(3px)'; g.fillStyle = rgba(m.sunCol, 0.95); g.beginPath(); g.arc(sx, sy, 46, 0, TAU); g.fill(); g.restore(); }
  const n = o.clouds ?? (m.name === 'late' ? 4 : 5);
  for (let i = 0; i < n; i++) { const cx = lerp(x0 + 160, x1 - 160, (i + r.range(0.1, 0.9)) / n), cy = r.range(110, hz - 240), w = r.range(150, 260);
    if (Math.hypot(cx - sx, cy - sy) < 260) continue; cumulus(g, m, cx, cy, w, seed + 40 + i); }
  // a few long flat clouds low down
  for (let i = 0; i < 5; i++) { const x = r.range(x0, x1), y = r.range(hz - 200, hz - 60), w = r.range(160, 360), hh = r.range(7, 13);
    const sh = smooth([[x - w, y + hh * 0.3], [x - w * 0.5, y - hh * 0.6], [x + w * 0.2, y - hh], [x + w, y], [x + w * 0.4, y + hh * 0.7], [x - w * 0.5, y + hh * 0.7]]);
    wash(g, sh, { color: m.cloud, opacity: 0.6, seed: seed + 60 + i, bleed: 0.06, layers: 10, edge: 0.1 }); }
}
// any mood's sky
function skyFor(g, m, o = {}) { if (isDay(m)) paintDaySky(g, m, o); else paintSky(g, m.name === 'night' ? 'night' : { ...m, name: 'dusk' }, o); }

// ================================================================ AMBIENT LIFE (functions of t, cheap per frame)
const BFLY = ['#f6e49a', '#fbf6ec', '#f0a868', '#a8bce8', '#f4c8d8'];
// butterflies: brimstones, cabbage whites, orange-tips and blues, drifting and flapping over the flowers
export function butterflies(g, t, n = 3, area = { x0: 1000, x1: 1900, y0: 520, y1: 820 }, seed = 3, k = 1, s = 1) {
  if (k <= 0) return;
  for (let i = 0; i < n; i++) {
    const x = area.x0 + (area.x1 - area.x0) * noise1(t * 0.045 + i * 3.3, seed + i), y = area.y0 + (area.y1 - area.y0) * noise1(t * 0.06 + i * 7.1, seed + i + 20) + Math.sin(t * 2.6 + i) * 10;
    const f = 0.25 + 0.75 * Math.abs(Math.sin(t * (8 + i) + i * 2)), col = BFLY[(i + seed) % BFLY.length], dir = Math.cos(t * 0.3 + i) > 0 ? 1 : -1;
    g.save(); g.globalAlpha *= k; g.translate(x, y); g.scale(dir * s, s); g.rotate(0.15 * Math.sin(t * 2 + i));
    g.fillStyle = rgba(col, 0.95);
    g.beginPath(); g.ellipse(-5 * f, -6, 8 * f, 6.5, -0.5, 0, TAU); g.ellipse(-4 * f, 4, 6 * f, 4.5, 0.4, 0, TAU); g.fill();
    g.fillStyle = rgba(shade(col, 0.15), 0.9); g.beginPath(); g.ellipse(5 * f, -6, 8 * f, 6.5, 0.5, 0, TAU); g.ellipse(4 * f, 4, 6 * f, 4.5, -0.4, 0, TAU); g.fill();
    if (col === '#f0a868' || col === '#fbf6ec') { g.fillStyle = 'rgba(60,40,40,0.55)'; g.beginPath(); g.arc(-7 * f, -8, 1.6, 0, TAU); g.arc(7 * f, -8, 1.6, 0, TAU); g.fill(); }
    g.strokeStyle = rgba(INKC, 0.8); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -7); g.lineTo(0, 6); g.stroke();
    g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -7); g.lineTo(-3, -13); g.moveTo(0, -7); g.lineTo(3, -13); g.stroke();
    g.restore();
  }
}
// bumblebees: round, striped, busy loops round a point (at = [[x, y], ...], one bee per point), R the loop size
export function bees(g, t, at = [[900, 700]], R = 50, seed = 5, k = 1, s = 1) {
  if (k <= 0) return;
  at.forEach(([cx, cy], i) => {
    const a = t * (1.1 + 0.3 * noise1(i, seed)) + i * 2.1, x = cx + Math.cos(a) * R * (0.6 + 0.5 * noise1(t * 0.3 + i, seed + 3)) + Math.sin(t * 5 + i) * 3, y = cy + Math.sin(a * 1.4) * R * 0.45 + Math.sin(t * 7 + i) * 2;
    const dir = Math.sin(a) > 0 ? -1 : 1, f = Math.abs(Math.sin(t * 40 + i));
    g.save(); g.globalAlpha *= k; g.translate(x, y); g.scale(dir * s, s);
    g.fillStyle = 'rgba(240,248,255,0.55)'; g.beginPath(); g.ellipse(1, -6 - f * 2, 5, 3 + f, -0.5, 0, TAU); g.fill();
    g.fillStyle = '#f2c03c'; g.beginPath(); g.ellipse(0, 0, 7, 5.4, 0, 0, TAU); g.fill();
    g.fillStyle = '#3a2c24'; g.fillRect(-1.6, -5, 2.6, 10); g.beginPath(); g.ellipse(5.5, 0, 2.6, 4, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(-7.5, 0, 3.4, 3.4, 0, 0, TAU); g.fill();
    g.restore();
  });
}
// a thin wisp of chimney smoke rising and drifting (x, y the chimney's top)
export function chimneySmoke(g, t, x, y, k = 1, s = 1) {
  if (k <= 0) return;
  g.save();
  for (let i = 0; i < 10; i++) { const u = ((t * 0.08 + i / 10) % 1), px = x + u * 60 * s + Math.sin(u * 6 + t * 0.5) * 6 * s, py = y - u * 120 * s;
    g.fillStyle = `rgba(240,240,236,${0.35 * Math.sin(u * Math.PI) * k})`; g.beginPath(); g.ellipse(px, py, (4 + u * 14) * s, (3 + u * 8) * s, 0, 0, TAU); g.fill(); }
  g.restore();
}
// a glowing window far off (night): warm light that breathes a little
export function windowGlow(g, t, x, y, R = 30, k = 1) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  const f = 0.92 + 0.08 * Math.sin(t * 0.7);
  pool(g, x, y, R * 3, R * 2.4, '#ffb050', 0.14 * k * f); pool(g, x, y, R * 0.7, R * 0.6, '#ffe2a0', 0.45 * k * f);
  g.restore();
}

// ---------------------------------------------------------------- small painters shared by the sets
// a little thatched cottage (far off): limewashed walls, a golden thatch, a chimney, small windows; s 1 = ~150 px wide
function cottageFar(g, x, y, s, seed, o = {}) {
  const r = rng(seed), w = 150 * s, h = 62 * s, haze = o.haze || 0, hc = o.hazeCol || '#e4e4d8', col = (c) => mix(c, hc, haze);
  const wall = rect(x - w / 2, y - h, x + w / 2, y);
  wash(g, wall, { color: col('#efe6d2'), opacity: 0.98, seed, layers: 8, under: true });
  shadeEdge(g, wall, { color: col('#8a8a9a'), alpha: 0.3, width: 14 * s, dx: 6 * s, dy: 0 });
  const roof = smooth([[x - w / 2 - 14 * s, y - h + 6 * s], [x - w * 0.36, y - h - 50 * s], [x + w * 0.36, y - h - 52 * s], [x + w / 2 + 14 * s, y - h + 6 * s], [x, y - h + 12 * s]]);
  wash(g, roof, { color: col('#b8945a'), opacity: 0.98, seed: seed + 1, layers: 10, under: true });
  hatch(g, roof, { color: col('#6a4e2a'), count: Math.round(90 * s), len: 14 * s, width: 0.8, alpha: 0.45, seed: seed + 2, dir: () => Math.PI / 2, curve: 0.2 });
  const ch = rect(x + w * 0.22, y - h - 70 * s, x + w * 0.32, y - h - 36 * s); wash(g, ch, { color: col('#b8a48c'), opacity: 0.98, seed: seed + 3, layers: 6 });
  ink(g, ch, { closed: true, width: 0.8, alpha: 0.5 * (1 - haze), seed: seed + 4 });
  for (const wx of [-0.3, 0.3]) { const wr = rect(x + wx * w - 9 * s, y - h * 0.68, x + wx * w + 9 * s, y - h * 0.34); wash(g, wr, { color: col('#5a5048'), opacity: 0.9, seed: seed + 5 + wx * 10, layers: 4 }); }
  wash(g, rect(x - 7 * s, y - h * 0.62, x + 7 * s, y), { color: col('#7a5a44'), opacity: 0.95, seed: seed + 8, layers: 4 });
  ink(g, roof, { closed: true, width: 0.9, alpha: 0.55 * (1 - haze), seed: seed + 6 }); ink(g, wall, { closed: true, width: 0.8, alpha: 0.5 * (1 - haze), seed: seed + 7 });
  return { chimney: [x + w * 0.27, y - h - 70 * s], window: [x - 0.3 * w, y - h * 0.5] };
}
// a hedgerow along a line: a band of round bushes with a few hawthorn blossoms
function hedge(g, x0, x1, y, h, seed, o = {}) {
  const r = rng(seed);
  for (let x = x0; x < x1; x += r.range(h * 0.5, h * 0.9)) roundTree(g, x, y + h * 0.4, h * r.range(0.5, 0.75), seed + Math.round(x), { haze: o.haze || 0, hazeCol: o.hazeCol, tall: 0.55, squash: 0.75, inkA: o.inkA ?? 0.4, cols: o.cols });
  if (o.blossom !== false) for (let k = 0; k < (x1 - x0) / 12; k++) { g.fillStyle = `rgba(252,246,236,${r.range(0.5, 0.85)})`; g.beginPath(); g.arc(r.range(x0, x1), y - r.range(0, h * 0.7), r.range(1.2, 2.4), 0, TAU); g.fill(); }
}
// a dock leaf from (x, y), length L, toward angle a
function dock(g, x, y, L, a, sd, cols = ['#5e7a40', '#6a8648', '#4e6a38']) {
  const r = rng(sd), sh = smooth([[x, y], [x + Math.cos(a - 0.3) * L * 0.5, y + Math.sin(a - 0.3) * L * 0.5], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.cos(a + 0.3) * L * 0.5, y + Math.sin(a + 0.3) * L * 0.5]]);
  wash(g, sh, { color: r.pick(cols), opacity: 0.95, seed: sd, under: true, layers: 12 }); ink(g, sh, { closed: true, width: 1.2, alpha: 0.6, seed: sd + 1 });
  penLine(g, [[x, y], [x + Math.cos(a) * L * 0.9, y + Math.sin(a) * L * 0.9]], { color: '#3e5a30', w: 1.6, alpha: 0.7 });
}
// a toadstool or a little brown mushroom
function shroom(g, x, y, s, seed, red = true) {
  const cap = smooth([[x - 12 * s, y - 10 * s], [x, y - 21 * s], [x + 12 * s, y - 10 * s], [x, y - 7 * s]]);
  g.fillStyle = '#efe6d2'; g.fillRect(x - 2.5 * s, y - 10 * s, 5 * s, 10 * s); wash(g, cap, { color: red ? '#c8643e' : '#a8805a', opacity: 0.95, seed, layers: 6 });
  if (red) { g.fillStyle = 'rgba(255,250,240,0.9)'; g.beginPath(); g.arc(x - 4 * s, y - 14 * s, 1.6 * s, 0, TAU); g.arc(x + 4 * s, y - 12 * s, 1.3 * s, 0, TAU); g.fill(); }
  ink(g, cap, { closed: true, width: 0.8, alpha: 0.6, seed: seed + 1 });
}
// a twig stroke: a short tapering brown pen line (fine branches reaching into the leaves)
function twig(g, pts, w, col = '#5a4a3a', a = 0.9) { penLine(g, smooth(pts, false, 4), { color: col, w, alpha: a, weight: (u) => 1 - u * 0.75 }); }

// A bough, limb, root or trunk with real bark: a tapered ribbon washed in bark colour, shaded on the side away from
// the light (light from the upper right unless o.light), a lit rim, broken ink fissures running along it (denser in
// the shade), knots, lichen and moss on the top. Returns { sh, L, R, line }.
function bough(g, pts, w0, w1, sd, o = {}) {
  const r = rng(sd), sp = smooth(pts, false, 4), { sh, L, R } = limbShape(sp, w0, w1, sd), bark = o.bark || '#8a7860';
  const [lx, ly] = o.light || [0.6, -0.8];
  wash(g, sh, { color: bark, opacity: 0.98, seed: sd, under: '#dccfb6', bleed: 0.015, layers: 14 });
  const dot = (P) => P.reduce((a, [x, y]) => a + x * lx + y * ly, 0) / P.length, litL = dot(L) > dot(R), lit = litL ? L : R, dark = litL ? R : L;
  g.save(); path(g, sh); g.clip();
  g.filter = `blur(${Math.max(2, w0 * 0.14).toFixed(1)}px)`;
  g.strokeStyle = rgba('#3a2e24', 0.5); g.lineWidth = w0 * 0.6; path(g, smooth(dark, false), false); g.stroke();
  g.strokeStyle = rgba('#5a4a3a', 0.25); g.lineWidth = w0 * 0.3; path(g, sp, false); g.stroke();
  g.strokeStyle = rgba('#f6e8cc', 0.42); g.lineWidth = w0 * 0.2; path(g, smooth(lit, false), false); g.stroke();
  g.filter = 'none';
  // fissures along the grain
  const n = Math.round(sp.length * Math.max(w0, 20) * 0.075 * (o.barkK ?? 1));
  for (let i = 0; i < n; i++) {
    const u = r(), k = u * (sp.length - 1), i0 = Math.min(sp.length - 2, Math.floor(k)), a = sp[i0], b = sp[i0 + 1], f = k - i0;
    const cx = lerp(a[0], b[0], f), cy = lerp(a[1], b[1], f), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / d, ty = (b[1] - a[1]) / d, nx = -ty, ny = tx;
    const w = (w0 + (w1 - w0) * u) / 2, off = r.range(-0.9, 0.9) * w, len = r.range(0.5, 1.5) * Math.max(9, w * 0.8), px = cx + nx * off, py = cy + ny * off;
    const shadeSide = (nx * off * lx + ny * off * ly) < 0, bend = r.gauss(0, 2);
    ink(g, [[px - tx * len / 2, py - ty * len / 2], [px + nx * bend, py + ny * bend], [px + tx * len / 2, py + ty * len / 2]], { width: r.range(0.7, 1.4), alpha: shadeSide ? 0.55 : 0.28, wobble: 0.5, gaps: 0.6, seed: sd + 10 + i, color: INKC });
  }
  // knots and lichen
  for (let k = 0; k < (o.knots ?? Math.round(sp.length / 10)); k++) { const p = sp[Math.floor(r.range(0.15, 0.85) * sp.length)], kw = Math.max(4, w0 * 0.12);
    wash(g, ellipse(p[0], p[1], kw, kw * 0.6, 12), { color: shade(bark, 0.4), opacity: 0.7, seed: sd + 300 + k, layers: 4 }); ink(g, ellipse(p[0], p[1], kw * 1.4, kw * 0.9, 14), { closed: true, width: 1, alpha: 0.5, seed: sd + 310 + k }); }
  for (let k = 0; k < sp.length * (o.lichen ?? 1.2); k++) { const p = r.pick(lit), q = sp[Math.floor(r() * sp.length)], v = r.range(0.1, 0.6);
    g.fillStyle = rgba(r.pick(['#a8b48c', '#b8bc98', '#8a9c6a', '#c4c4a4']), r.range(0.35, 0.6)); g.beginPath(); g.ellipse(lerp(p[0], q[0], v), lerp(p[1], q[1], v), r.range(2, 5), r.range(1.4, 3), r() * 3, 0, TAU); g.fill(); }
  g.restore();
  penLine(g, smooth(lit, false), { w: (o.lw ?? 1.8) * 0.8, alpha: 0.7, seed: sd + 2 }); penLine(g, smooth(dark, false), { w: (o.lw ?? 1.8) * 1.3, alpha: 0.85, seed: sd + 3 });
  return { sh, L, R, line: sp };
}
// a leafy clump: a soft shaded core, the lit side toward the sun, many little almond leaves in three tones over it, and
// leaves on short stalks breaking the edge (so it never reads as a cut-out). o.cols, o.dark (0..), o.lightX/lightY.
function leaf(g, x, y, s, a, col, col2) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.5, -s * 0.42, s * 1.15, 0); g.quadraticCurveTo(s * 0.5, s * 0.42, 0, 0); g.fill();
  if (col2) { g.fillStyle = col2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.5, s * 0.42, s * 1.15, 0); g.quadraticCurveTo(s * 0.5, s * 0.12, 0, 0); g.fill(); }
  g.restore();
}
function leafClump(g, cx, cy, rr, sd, o = {}) {
  const r = rng(sd), cols = o.cols || C.oak, dark = o.dark || 0, lx = o.lightX ?? 0.35, ly = o.lightY ?? -0.4;
  const sh = fluffy(cx, cy, rr, rr * 0.8, 13, 0.16, sd);
  const base = shade(cols[sd % cols.length], dark);
  wash(g, sh, { color: base, opacity: 0.96, seed: sd, under: shade(cols[0], 0.3 + dark), bleed: 0.03, edge: 0.35, layers: 16 });
  g.save(); path(g, sh); g.clip(); g.filter = `blur(${(rr * 0.16).toFixed(1)}px)`;
  g.fillStyle = rgba(shade(cols[0], 0.5 + dark * 0.3), 0.5); g.beginPath(); g.ellipse(cx - lx * rr * 0.4, cy + rr * 0.55, rr * 1.05, rr * 0.55, 0, 0, TAU); g.fill();
  if (dark < 0.25) { g.fillStyle = rgba(tint(cols[3] || cols[2], 0.25), 0.4); g.beginPath(); g.ellipse(cx + lx * rr, cy + ly * rr, rr * 0.55, rr * 0.4, 0, 0, TAU); g.fill(); }
  g.filter = 'none';
  for (let k = 0; k < rr * 1.6; k++) { const a = r() * TAU, d = Math.sqrt(r()), x = cx + Math.cos(a) * rr * d, y = cy + Math.sin(a) * rr * 0.8 * d, lit = ((x - cx) * lx + (y - cy) * ly) / rr;
    const c = lit > 0.25 ? tint(r.pick(cols), 0.22 - dark * 0.3) : lit < -0.3 ? shade(r.pick(cols), 0.32) : r.pick(cols);
    leaf(g, x, y, r.range(7, 11), r() * TAU, rgba(shade(c, dark), 0.75), rgba(shade(c, dark + 0.18), 0.6)); }
  g.restore();
  // edge leaves on little stalks, pointing outward
  for (let k = 0; k < rr * 0.42; k++) { const a = r() * TAU, ex = cx + Math.cos(a) * rr * 0.94, ey = cy + Math.sin(a) * rr * 0.76, lit = (Math.cos(a) * lx + Math.sin(a) * ly);
    const c = lit > 0.2 ? tint(r.pick(cols), 0.12) : shade(r.pick(cols), 0.15); const aa = a + r.gauss(0, 0.5), sz = r.range(8, 12);
    g.strokeStyle = rgba('#4a5a32', 0.6); g.lineWidth = 0.8; g.beginPath(); g.moveTo(ex - Math.cos(aa) * 4, ey - Math.sin(aa) * 4); g.lineTo(ex, ey); g.stroke();
    leaf(g, ex, ey, sz, aa, rgba(shade(c, dark), 0.9), rgba(shade(c, dark + 0.2), 0.7)); }
  ink(g, sh.filter(([x, y]) => (x - cx) * lx + (y - cy) * ly > -rr * 0.2), { width: 1, alpha: dark ? 0.3 : 0.5, gaps: 1.1, seed: sd + 4 });
  return sh;
}

// ================================================================ THE OAK at the woods' edge: the main stage (2x)
// The oak stands at the left third; its crown fills the top left; its sturdy low limb reaches right, out over the path,
// into open sky (no leaves behind the perch, so the black crow reads against the sky). The woods lie behind the oak on
// the left; the meadow opens to the right toward soft hills and the farmhouse. The path comes in from the right edge,
// passes the fox's spot below the perch, runs behind the oak's foot and into the woods. The sun is up on the right.
const OX = 450, OG = 832;
const PERCH_LIMB = { pts: [[500, 610], [640, 528], [800, 470], [960, 448], [1110, 440], [1250, 420], [1360, 392]], w0: 78, w1: 20, sd: 702 };
// the top of a limb at page x (mirrors limbShape's widths, so feet sit exactly on the bark)
function limbTop(L, x) {
  const pts = smooth(L.pts, false, 4); let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++;
  const a = pts[i - 1], b = pts[i], u = clamp((x - a[0]) / ((b[0] - a[0]) || 1)), cy = lerp(a[1], b[1], u), k = (i - 1 + u) / (pts.length - 1);
  const w = (L.w0 + (L.w1 - L.w0) * k) / 2 * (1 + 0.12 * noise1((i - 1 + u) * 1.7, L.sd)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return cy - w / Math.cos(ang) + 3;
}
const OPATH = [[2080, 892], [1800, 874], [1500, 860], [1200, 850], [1000, 836], [820, 812], [660, 782], [520, 752], [380, 726], [240, 706], [110, 690], [-20, 680]];
const OPATH_X = OPATH.slice().reverse();
const oakGround = (x) => yOn(OPATH_X, x);
const pathK = (y) => clamp((y - 620) / (850 - 620), 0.25, 1.6);
export const OAK = {
  trunk: { x: OX, ground: OG },
  perch: { x: 1010, y: 0, s: 0.37 },                 // crow3 feet on the low limb (y set below), facing RIGHT (mirror) to talk to the fox
  perchTopAt: (x) => limbTop(PERCH_LIMB, x),
  high: { x: 760, y: 0, s: 0.3 },                    // a higher perch on the up-right limb (her first landing)
  fox: { x: 1190, y: oakGround(1190), s: 0.46 },     // the fox's sit spot below the perch, facing LEFT, looking up
  enter: { x: 2060, y: oakGround(2060) },
  path: OPATH, groundAt: oakGround,
  pathAt(u) { // u 0 the entry on the right .. 1 into the woods; k: scale factor (1 at the fox's spot)
    const pts = OPATH, segs = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); tot += d; }
    let d = clamp(u) * tot; for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const f = clamp(d / segs[i]), x = lerp(pts[i][0], pts[i + 1][0], f), y = lerp(pts[i][1], pts[i + 1][1], f); return { x, y, k: pathK(y) / pathK(850) }; } d -= segs[i]; }
  },
  drop: { from: [1040, 400], to: [1150, 720] },
  cheeseGround: [1140, oakGround(1140) - 4],
  woods: [110, 690],
  moon: [1480, 170], sun: MOODS.morning.sun,
  owl: [250, 452],
  farm: [1620, 604],
};
OAK.perch.y = limbTop(PERCH_LIMB, OAK.perch.x);
const OAK_LIMBS = [
  { pts: [[430, 520], [330, 420], [210, 300], [100, 190], [-10, 120]], w0: 74, w1: 18, sd: 703 },   // up left
  { pts: [[465, 500], [460, 360], [490, 220], [470, 90], [500, -40]], w0: 80, w1: 20, sd: 704 },    // up the middle
  { pts: [[490, 510], [590, 400], [700, 310], [790, 250]], w0: 62, w1: 16, sd: 705 },              // up right (the high perch)
  { pts: [[420, 590], [300, 540], [160, 512], [20, 508], [-110, 524]], w0: 66, w1: 18, sd: 706 },   // low left (the owl's)
];
OAK.high.y = limbTop(OAK_LIMBS[2], OAK.high.x);
const OREF = {};
function oakFar(g, m, seed = 300) {
  const r = rng(seed);
  // far blue hills, then the green hills with hedgerows and the farmhouse
  const h1 = hillLine(-M - 40, W + M + 40, 560, 70, seed, 30, 0.0017);
  hillBand(g, h1, 760, C.far.map((c) => mix(c, '#dfe4e0', 0.4)), seed + 1, { inkA: 0.22 });
  for (let i = 0; i < 26; i++) { const x = 900 + i * 44 + r.gauss(0, 12); roundTree(g, x, yOn(h1, x) + 10, r.range(9, 16), seed + 10 + i, { haze: 0.55, hazeCol: '#dce2dc', inkA: 0.22 }); }
  const h2 = hillLine(-M - 40, W + M + 40, 628, 40, seed + 5, 30, 0.0028);
  hillBand(g, h2, 780, C.hill.map((c) => mix(c, '#e8e8cc', 0.18)), seed + 6, { inkA: 0.3 });
  for (const [a, b, yy] of [[900, 1500, 20], [1700, W + M, 30]]) { const pts = []; for (let x = a; x <= b; x += 30) pts.push([x, yOn(h2, x) + yy]); ink(g, pts, { width: 0.8, alpha: 0.35, gaps: 1.2, seed: seed + a }); hedge(g, a, b, yOn(h2, (a + b) / 2) + yy, 16, seed + 20 + a, { haze: 0.25, hazeCol: '#e4e8d8', inkA: 0.3 }); }
  OREF.farm = cottageFar(g, OAK.farm[0], yOn(h2, OAK.farm[0]) + 22, 0.62, seed + 60, { haze: 0.12 });
  roundTree(g, OAK.farm[0] + 90, yOn(h2, OAK.farm[0] + 90) + 26, 34, seed + 61, { haze: 0.15, hazeCol: '#e4e8d8' });
  roundTree(g, OAK.farm[0] - 100, yOn(h2, OAK.farm[0] - 100) + 26, 26, seed + 62, { haze: 0.15, hazeCol: '#e4e8d8' });
  // the woods behind the oak, receding to the right: a back row of hazy crowns, the shady floor with trunks, the edge
  const top = (x) => 380 + Math.max(0, x - 200) * 0.17 + 24 * Math.sin(x * 0.012 + 2);
  const woodCols = ['#6a8a4c', '#5e7e44', '#7a9654', '#58763e'];
  for (let x = -M - 40; x < 1100; x += r.range(60, 90)) { const R = lerp(120, 56, clamp((x + 100) / 1200)); roundTree(g, x, top(x) + R * 1.9, R, seed + 100 + Math.round(x), { haze: 0.2, hazeCol: '#d8e0d0', cols: woodCols, inkA: 0.34, tall: 0.9 }); }
  const floorTop = []; for (let x = -M - 40; x <= 1140; x += 40) floorTop.push([x, top(x) + 110]);
  const floor = floorTop.concat([[1140, 700], [-M - 40, 700]]);
  wash(g, smooth(floor), { color: '#44583a', opacity: 0.96, seed: seed + 3, under: '#4e5e40', bleed: 0.02, layers: 16 });
  g.save(); path(g, smooth(floor)); g.clip();
  for (let x = -M; x < 1120; x += r.range(60, 150)) { const w = lerp(26, 9, clamp((x + 100) / 1200)) * r.range(0.5, 1.4), y0 = top(x) + r.range(60, 120);
    wash(g, rect(x - w / 2, y0, x + w / 2 + r.gauss(0, 4), 700), { color: r.pick(['#6a6a52', '#5c604a', '#76725c']), opacity: r.range(0.4, 0.7), seed: seed + 200 + Math.round(x), bleed: 0.02, layers: 6, edge: 0.2 }); }
  // morning light slanting into the wood
  g.globalCompositeOperation = 'screen'; g.filter = 'blur(18px)';
  for (let k = 0; k < 7; k++) { const x = r.range(0, 1000); g.fillStyle = 'rgba(255,236,190,0.22)'; g.beginPath(); g.moveTo(x, 420); g.lineTo(x + 50, 420); g.lineTo(x - 60, 700); g.lineTo(x - 120, 700); g.fill(); }
  g.restore();
  for (let x = 640; x < 1140; x += r.range(70, 100)) { const R = lerp(100, 56, clamp((x - 640) / 500)); clump(g, x, top(x) + R * 0.75, R, seed + 400 + Math.round(x), { cols: ['#64803e', '#5a7638', '#728c44', '#88a050'], lightX: 0.35 }); }
}
function oakMeadow(g, seed = 500) {
  const r = rng(seed);
  const edge = []; for (let x = -M - 40; x <= W + M + 40; x += 40) edge.push([x, x < 1100 ? 676 + 8 * Math.sin(x * 0.01) : lerp(676, 652, clamp((x - 1100) / 700))]);
  const sh = edge.concat([[W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  brushW(g, sh, C.grass.concat(['#c4c47a', '#b8bc72']), { seed, count: 420, angle: (x) => -0.04 + noise1(x * 0.003, seed) * 0.3, width: [10, 40], len: [30, 160], alpha: [0.12, 0.3], base: 0.5, under: true, lifts: 0.18 });
  hatch(g, sh, { color: shade(C.grass[1], 0.35), count: 6500, len: 10, width: 1, alpha: 0.32, seed: seed + 1, dir: () => -Math.PI / 2 + 0.1, curve: 0.5, density: (x, y) => 0.3 + 0.7 * clamp((y - 660) / 300) });
  hatch(g, sh, { color: INKC, count: 1600, len: 9, width: 0.8, alpha: 0.28, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5, density: (x, y) => clamp((y - 660) / 500) });
  g.save(); path(g, sh); g.clip(); g.filter = 'blur(20px)'; g.fillStyle = 'rgba(50,66,40,0.32)'; g.fillRect(-M, 660, 1150, 46);
  g.filter = 'none'; g.globalCompositeOperation = 'multiply'; const fg = g.createLinearGradient(0, 760, 0, H + MY); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, 'rgba(120,150,90,0.55)'); g.fillStyle = fg; g.fillRect(-M, 760, LW, LH);
  g.globalCompositeOperation = 'source-over'; g.filter = 'blur(14px)';
  for (let k = 0; k < 40; k++) { const x = r.range(-M, W + M), y = r.range(720, H + MY); g.fillStyle = rgba(r.pick(['#5e7e40', '#7a9a50', '#a8b868', '#6a8a46']), r.range(0.12, 0.26)); g.beginPath(); g.ellipse(x, y, r.range(80, 260), r.range(14, 40), 0, 0, TAU); g.fill(); }
  g.restore();
  // drifts of buttercups and daisies (dabs of colour, no stems, in clusters), small far away
  for (let k = 0; k < 46; k++) { const cx = r.range(-M, W + M), cy = r.range(700, 1060), d = clamp((cy - 680) / 360), daisy = r() < 0.25;
    if (Math.abs(cy - oakGround(cx)) < 50 * pathK(cy)) continue;
    for (let q = 0; q < 26 + d * 30; q++) { const x = cx + r.gauss(0, 60 + d * 90), y = cy + r.gauss(0, 8 + d * 16), sz = 1.2 + d * 3.2;
      if (Math.abs(y - oakGround(x)) < 40 * pathK(y)) continue;
      g.fillStyle = rgba(daisy ? '#fbf6ea' : r.pick(['#f2c840', '#f6d050', '#e8b830']), 0.9); g.beginPath(); g.ellipse(x, y, sz, sz * 0.7, 0, 0, TAU); g.fill();
      if (sz > 2.5) { g.fillStyle = 'rgba(90,120,60,0.6)'; g.fillRect(x - 0.5, y + sz * 0.6, 1, sz * 2.4); } } }
  // the path: a trodden earth ribbon, wide near us and narrowing into the woods, worn pale in the middle
  const P = smooth(OPATH, false, 6), Lp = [], Rp = [];
  for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 72 * pathK(P[i][1]), wob = 1 + 0.18 * Math.sin(i * 0.7) * noise1(i * 0.3, seed);
    Lp.push([P[i][0], P[i][1] - w * 0.3 * wob]); Rp.push([P[i][0], P[i][1] + w * 0.32 * (2 - wob)]); }
  const road = Lp.concat(Rp.slice().reverse());
  brushW(g, road, C.path.concat(['#e0cca4']), { seed: seed + 5, count: 140, width: [8, 26], len: [30, 120], angle: () => -0.1, alpha: [0.14, 0.3], base: 0.7, under: '#e8dcc0', lifts: 0.25 });
  g.save(); g.filter = 'blur(6px)'; g.strokeStyle = 'rgba(250,240,214,0.5)'; g.lineWidth = 18; g.lineCap = 'round'; path(g, P, false); g.stroke(); g.restore();
  ink(g, Lp, { width: 1, alpha: 0.35, gaps: 2.2, seed: seed + 6 }); ink(g, Rp, { width: 1.1, alpha: 0.42, gaps: 2, seed: seed + 7 });
  for (let i = 0; i < 90; i++) { const p = OAK.pathAt(r()), k = pathK(p.y); ink(g, [[p.x - 16 * k, p.y + r.gauss(0, 6 * k)], [p.x + 16 * k, p.y + r.gauss(0, 6 * k)]], { width: 0.8, alpha: 0.25, gaps: 1, seed: seed + 900 + i, color: '#8a6a48' }); }
  for (let i = 0; i < 70; i++) { const p = OAK.pathAt(r()), k = pathK(p.y); stone(g, p.x + r.gauss(0, 30 * k), p.y + r.gauss(0, 8 * k), r.range(3, 7) * k, r.range(2, 4) * k, r.pick(C.stone), seed + 30 + i, { lw: 0.6, inkA: 0.4 }); }
  for (let i = 0; i < 60; i++) { const p = OAK.pathAt(r()), k = pathK(p.y), sd = r() < 0.5 ? -1 : 1; grassFlicks(g, p.x + r.gauss(0, 10), p.y + sd * 34 * k * 0.5 + 10 * k, 12 * k, { seed: seed + 100 + i, n: 5, colors: C.grass, inkA: 0.4 }); }
  // tall grass: a band at the woods' foot, the meadow on the right, the left edge
  const offPath = (x, y) => Math.abs(y - oakGround(x)) < 40 * pathK(y);
  tallGrass(g, -M, W + M, (x) => edge[Math.max(0, Math.min(edge.length - 1, Math.round((x + M + 40) / 40)))][1] + 4, 50, 700, seed + 3, { sc: 0.65, cols: C.grass.concat(C.grass, C.hay.slice(0, 2)) });
  tallGrass(g, 1340, W + M, (x) => 716 + r.range(0, 60), 90, 360, seed + 4, { sc: 0.9, cols: C.grass.concat(C.grass, C.hay.slice(0, 2)) });
  tallGrass(g, -M, 260, (x) => 740 + r.range(0, 60), 100, 200, seed + 8, { sc: 0.9 });
  for (let i = 0; i < 6; i++) foxglove(g, r.range(-60, 1000), r.range(680, 700), r.range(80, 130), seed + 20 + i);
  // buttercups everywhere, daisies, campion, cow parsley and harebells; keep clear of the path and the fox's spot
  for (let i = 0; i < 200; i++) { const y = r.range(686, 990), x = r.range(-M, W + M); if (offPath(x, y) || (Math.abs(x - OAK.fox.x) < 140 && Math.abs(y - OAK.fox.y) < 50)) continue;
    const kind = r() < 0.55 ? 0 : r() < 0.5 ? 1 : [2, 3, 4][Math.floor(r() * 3)]; flowerAt(g, x, y, 0.45 + (y - 680) / 320, kind, seed + 100 + i); }
  for (let i = 0; i < 150; i++) { const y = r.range(740, 1100), x = r.range(-M, W + M); if (offPath(x, y)) continue; grassFlicks(g, x, y, 8 + (y - 660) * 0.06, { seed: seed + 400 + i, n: 6, colors: C.grass, inkA: 0.4 }); }
}
// the oak: back clumps (shade), roots, trunk and limbs with bark, twigs, front clumps attached to the limbs
function oakTree(g, seed = 700) {
  const r = rng(seed), x = OX, gy = OG;
  g.save(); g.filter = 'blur(24px)'; g.fillStyle = 'rgba(50,70,40,0.3)'; g.beginPath(); g.ellipse(x - 60, gy + 24, 560, 64, 0, 0, TAU); g.fill(); g.restore();
  const oakCols = ['#5e7c3c', '#6a8844', '#547034', '#7c964a'];
  // the crown's shaded mass, behind the limbs (kept left of x 860 and above the perch limb)
  const back = [];
  for (let i = 0; i < 36; i++) { const u = r.range(-1, 1), v = r.range(-1, 1); if (u * u + v * v > 1) { i--; continue; } const cx = 380 + u * 520, cy = 170 + v * 210; if (cx > 860 || (cx > 600 && cy > 330)) { i--; continue; } back.push([cx, cy, r.range(90, 140)]); }
  back.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of back.entries()) leafClump(g, cx, cy, rr, seed + 100 + i, { dark: 0.28, cols: oakCols });
  // twigs in the shade of the crown (seen between the clumps)
  for (let k = 0; k < 26; k++) { const [cx, cy] = r.pick(back), a = r.range(-Math.PI, 0), l = r.range(60, 120); twig(g, [[cx, cy + 40], [cx + Math.cos(a) * l * 0.5, cy + 40 + Math.sin(a) * l * 0.5 + 8], [cx + Math.cos(a) * l, cy + 40 + Math.sin(a) * l]], 3.5, '#3e3428', 0.8); }
  const roots = [
    [[x + 40, gy - 40], [x + 150, gy - 4], [x + 270, gy + 10], [x + 380, gy + 8]],
    [[x - 40, gy - 40], [x - 150, gy - 2], [x - 260, gy + 14], [x - 360, gy + 22]],
    [[x + 10, gy - 20], [x + 60, gy + 26], [x + 140, gy + 48], [x + 200, gy + 52]],
    [[x - 20, gy - 20], [x - 80, gy + 30], [x - 160, gy + 54]],
  ];
  // the side shoot first (the perch limb covers its foot), then the limbs, the trunk over them, the roots
  bough(g, [[1176, 446], [1226, 384], [1258, 322], [1300, 266]], 24, 7, seed + 9, { knots: 0 });
  for (const L of OAK_LIMBS) bough(g, L.pts, L.w0, L.w1, L.sd);
  bough(g, PERCH_LIMB.pts, PERCH_LIMB.w0, PERCH_LIMB.w1, PERCH_LIMB.sd, { lw: 2.2, barkK: 1.3, knots: 3 });
  const trunk = bough(g, [[x + 6, gy + 30], [x - 16, gy - 110], [x + 8, gy - 240], [x - 2, gy - 380]], 220, 140, seed + 1, { barkK: 1.2, knots: 0, lichen: 3 });
  roots.forEach((L, i) => bough(g, L, i < 2 ? 88 : 62, 14, seed + 20 + i, { lw: 1.8, knots: 0 }));
  const foot = smooth([[x - 150, gy + 30], [x - 100, gy - 40], [x - 90, gy - 150], [x + 100, gy - 150], [x + 110, gy - 40], [x + 156, gy + 30], [x, gy + 46]]);
  g.save(); path(g, foot); g.clip(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(70,56,40,0.28)'; g.fillRect(x - 160, gy - 40, 320, 90); g.restore();
  // a friendly round knot hole, ivy, moss at the foot, toadstools in the roots
  wash(g, ellipse(x + 14, gy - 236, 24, 32, 20), { color: '#2e241a', opacity: 0.95, seed: seed + 32 });
  penLine(g, ellipse(x + 14, gy - 236, 30, 38, 20), { closed: true, w: 2.4, alpha: 0.7, seed: seed + 33 });
  g.save(); g.globalCompositeOperation = 'screen'; pool(g, x + 34, gy - 250, 18, 26, '#f4e0b8', 0.25); g.restore();
  for (let k = 0; k < 70; k++) { const v = k / 70, ix = x - 76 + Math.sin(v * 9) * 22 + v * 24, iy = gy + 10 - v * 300; if (k % 3 === 0) twig(g, [[ix, iy], [ix + 6, iy - 12]], 1.6, '#4a5a32'); leaf(g, ix + r.gauss(0, 9), iy, r.range(9, 13), r() * TAU, rgba(r.pick(['#3e5a30', '#4a6a36', '#5a7a40']), 0.92), rgba('#2e4424', 0.6)); }
  g.save(); path(g, foot); g.clip(); for (let k = 0; k < 160; k++) { g.fillStyle = rgba(r.pick(['#8aa060', '#a8b070', '#6a8a48']), 0.65); g.beginPath(); g.ellipse(x + r.gauss(0, 90), gy - r() * 50 + 24, r.range(3, 7), r.range(2, 4), 0, 0, TAU); g.fill(); } g.restore();
  for (const [mx, my, ms] of [[x - 210, gy + 24, 1], [x - 182, gy + 32, 0.7], [x + 300, gy + 20, 0.8]]) shroom(g, mx, my, ms, seed + 40 + mx);
  // twigs reaching into the leaves from every limb's end, then the lit clumps on them
  const front = [];
  for (const L of OAK_LIMBS) { const e = L.pts[L.pts.length - 1], q = L.pts[L.pts.length - 2];
    for (let k = 0; k < 4; k++) { const a = Math.atan2(e[1] - q[1], e[0] - q[0]) + r.gauss(0, 0.7), l = r.range(50, 110); twig(g, [e, [e[0] + Math.cos(a) * l * 0.5, e[1] + Math.sin(a) * l * 0.5 + 6], [e[0] + Math.cos(a) * l, e[1] + Math.sin(a) * l]], 5); }
    front.push([e[0] + r.gauss(0, 16), e[1] - 34, r.range(96, 124)], [q[0] + r.gauss(0, 20), q[1] - 56, r.range(78, 104)]); }
  for (let i = 0; i < 9; i++) { const cx = r.range(-60, 820), cy = r.range(-60, 160); front.push([cx, cy, r.range(84, 116)]); }
  // the perch limb carries sprays near the trunk and on its side shoot and tip, clear above the perch itself
  for (const [px, py, n] of [[1300, 266, 5], [1356, 394, 4], [1250, 330, 2]]) for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + r.gauss(0.4, 0.7), l = r.range(40, 80); twig(g, [[px, py], [px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5 + 4], [px + Math.cos(a) * l, py + Math.sin(a) * l]], 3.6); }
  front.push([1306, 236, 72], [1384, 318, 66], [1436, 384, 50], [1240, 290, 46], [1340, 270, 50], [700, 424, 58], [612, 470, 50]);
  // sprays all along the perch limb: twigs rising off its top with small clumps (behind and above the bark line),
  // a few hanging under it, the perch itself (x 900..1120) and the cheese's fall left open
  const sprays = [[[660, 518], [640, 456], [610, 404], 52], [[730, 492], [744, 430], [770, 380], 46], [[800, 470], [826, 412], [858, 366], 50],
    [[868, 458], [872, 400], [880, 330], 34], [[1150, 436], [1166, 380], [1190, 330], 44], [[1200, 430], [1232, 384], [1266, 356], 40]];
  for (const [a, b, e, rr] of sprays) { twig(g, [a, b, e], 4.2); for (let k = 0; k < 3; k++) { const t0 = r.range(0.3, 0.9), bx = lerp(a[0], e[0], t0), by = lerp(a[1], e[1], t0), sd = r() < 0.5 ? -1 : 1; twig(g, [[bx, by], [bx + sd * r.range(20, 40), by - r.range(10, 30)]], 2.2); }
    front.push([e[0] + r.gauss(0, 6), e[1] - 6, rr], [lerp(b[0], e[0], 0.4) + r.gauss(0, 12) + 18, lerp(b[1], e[1], 0.4), rr * 0.7]); }
  for (const [hx, hy, rr] of [[700, 548, 36], [780, 512, 32], [1240, 456, 30]]) { twig(g, [[hx - 10, hy - 34], [hx, hy - 12], [hx + 4, hy + 6]], 3); front.push([hx, hy, rr]); }
  front.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of front.entries()) leafClump(g, cx, cy, rr, seed + 200 + i, { cols: oakCols });
  OREF.front = front; OREF.back = back; OREF.trunk = trunk.sh;
}
function oakFront(g, seed = 900) {
  const r = rng(seed);
  for (let k = 0; k < 5; k++) dock(g, r.range(-80, 140), r.range(1060, 1120), r.range(110, 170), -Math.PI / 2 + r.gauss(0.4, 0.5), seed + k * 3);
  stone(g, 180, 1062, 110, 44, '#bcb4a4', seed + 9, { lw: 1.4 });
  g.save(); for (let k = 0; k < 60; k++) { g.fillStyle = rgba(r.pick(['#8aa060', '#a8b070', '#6a8a48']), 0.7); g.beginPath(); g.ellipse(180 + r.gauss(0, 40), 1030 + r.gauss(0, 8), r.range(3, 7), r.range(2, 4), 0, 0, TAU); g.fill(); } g.restore();
  tallGrass(g, -M, 260, () => 1110, 250, 140, seed + 30, { sc: 1.8, lean: 0.14, inkK: 0.3 });
  tallGrass(g, 1700, W + M, () => 1110, 270, 150, seed + 31, { sc: 1.8, lean: -0.12, inkK: 0.3 });
  for (let k = 0; k < 4; k++) flowerAt(g, 1790 + k * 50, 1090, 2.4, 3, seed + 20 + k);
  for (let k = 0; k < 14; k++) flowerAt(g, r.range(1580, 1960), r.range(1040, 1110), 1.8, k % 3 ? 0 : 1, seed + 40 + k);
  for (let k = 0; k < 8; k++) flowerAt(g, r.range(-60, 300), r.range(1050, 1110), 1.8, 0, seed + 70 + k);
  for (let i = 0; i < 30; i++) grassFlicks(g, r.range(-M, W + M), r.range(1080, 1140), r.range(40, 70), { seed: seed + 60 + i, n: 6, colors: C.grass, inkA: 0.4 });
}
// the light pass per mood, over the glazed near layer
function oakLight(g, m) {
  const x = OX, gy = OG, r = rng(803);
  if (isDay(m)) {
    const late = m.name === 'late', [sx] = m.sun;
    // the oak's shadow falls left and toward us (short at late morning); sun on the right-hand edges; dapples
    softShadow(g, smooth([[x + 120, gy + 10], [x - 100, gy + 4], [x - (late ? 380 : 620), gy + 40], [x - (late ? 400 : 680), gy + 76], [x + 80, gy + 62]]), m, 0.5, 10, 801);
    softShadow(g, ellipse(x - (late ? 40 : 160), gy + 30, late ? 480 : 600, 62, 20), m, 0.45, 14, 802);
    softShadow(g, ellipse(OAK.fox.x - 160, OAK.fox.y + 30, 260, 18, 16), m, 0.18, 10, 804);
    g.save(); g.globalCompositeOperation = 'screen';
    for (const [cx, cy, rr] of OREF.front) pool(g, cx + rr * 0.42, cy - rr * 0.25, rr * 0.55, rr * 0.45, m.light, 0.3);
    pool(g, sx, 760, 1100, 200, m.light, 0.28);
    const tl = OREF.trunk; g.save(); path(g, tl); g.clip(); pool(g, x + 80, gy - 200, 70, 260, m.light, 0.35); g.restore();
    g.filter = `blur(${4 * RES}px)`;
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(255,236,180,${r.range(0.16, 0.32)})`; g.beginPath(); g.ellipse(r.range(x - 500, x + 300), r.range(gy - 6, gy + 90), r.range(16, 40), r.range(4, 9), 0, 0, TAU); g.fill(); }
    g.restore();
  } else if (!isNight(m)) {
    softShadow(g, smooth([[x + 90, gy + 10], [x - 90, gy + 6], [x - 700, gy + 50], [x - 760, gy + 80], [x + 60, gy + 60]]), m, 0.35, 10, 805);
    g.save(); g.globalCompositeOperation = 'screen';
    pool(g, m.sun[0], 700, 900, 220, '#ffcf90', 0.32);
    for (const [cx, cy, rr] of OREF.front) pool(g, cx + rr * 0.45, cy - rr * 0.1, rr * 0.6, rr * 0.5, '#ffc888', 0.34 * clamp((cx - x + 400) / 900));
    g.globalCompositeOperation = 'soft-light'; for (const [cx, cy, rr] of OREF.front.concat(OREF.back)) pool(g, cx + rr * 0.2, cy - rr * 0.1, rr * 0.8, rr * 0.65, '#d4c048', 0.3);
    g.globalCompositeOperation = 'screen'; for (const [cx, cy, rr] of OREF.front.concat(OREF.back)) pool(g, cx + rr * 0.3, cy - rr * 0.3, rr * 0.5, rr * 0.4, '#f0c868', 0.1);
    g.save(); path(g, OREF.trunk); g.clip(); pool(g, x + 90, gy - 200, 70, 280, '#ffc070', 0.45); g.restore();
    pool(g, 1300, 760, 900, 120, '#ffd098', 0.3);
    g.restore();
  } else {
    g.save(); g.globalCompositeOperation = 'multiply';
    const dg = g.createLinearGradient(0, 640, 0, H + MY); dg.addColorStop(0, 'rgba(255,255,255,0)'); dg.addColorStop(1, 'rgba(70,80,130,0.45)'); g.fillStyle = dg; g.fillRect(-M, 640, LW, LH); g.restore();
    softShadow(g, ellipse(x, gy + 20, 600, 60, 20), m, 1, 14, 811);
    g.save(); g.globalCompositeOperation = 'screen';
    for (const [cx, cy, rr] of OREF.front) pool(g, cx + rr * 0.2, cy - rr * 0.45, rr * 0.6, rr * 0.3, '#b4c4fa', 0.2);
    pool(g, OAK.moon[0], 700, 800, 140, '#7080b0', 0.22);
    g.restore();
  }
}
const OL = {}; let OBASE = null;
function oakBase() {
  if (OBASE) return OBASE;
  const far = tm('oak-far', () => hlayer((g) => oakFar(g)));
  const near = tm('oak-near', () => hlayer((g) => { oakMeadow(g); oakTree(g); }));
  const front = tm('oak-front', () => hlayer((g) => oakFront(g)));
  return (OBASE = { far, near, front });
}
// Builds the oak set for a mood (cached): { back (sky + far land), near, front, skyMask }
export function oakLayers(mood = 'morning') {
  const m = MD(mood);
  if (OL[m.name]) return OL[m.name];
  const B = oakBase();
  const back = tm('oak-sky', () => hlayer((g) => skyFor(g, m, { hz: 620, seed: 7, moon: OAK.moon })));
  const far = cloneC(B.far), near = cloneC(B.near), front = cloneC(B.front);
  tm('oak-glaze', () => { glazeFor(far, m, RES, 9); glazeFor(near, m, RES, 10); glazeFor(front, m, RES, 11); });
  { const g = pageG(far); g.save(); g.globalCompositeOperation = 'source-atop'; const hg = g.createLinearGradient(0, 420, 0, 740); hg.addColorStop(0, rgba(m.haze, 0)); hg.addColorStop(0.55, rgba(m.haze, m.hazeK)); hg.addColorStop(1, rgba(m.haze, 0)); g.fillStyle = hg; g.fillRect(-M, 420, LW, 320);
    if (m.sun) { g.globalCompositeOperation = 'screen'; pool(g, m.sun[0], Math.max(m.sun[1] + 300, 560), 700, 160, m.glow, isDay(m) ? 0.14 : 0.35); } g.restore(); }
  tm('oak-light', () => { const keep = cloneC(near); oakLight(pageG(near), m); const g = near.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore(); });
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  if (!isDay(m)) { const g = pageG(front); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = isNight(m) ? 'rgba(30,36,80,0.32)' : 'rgba(110,60,90,0.12)'; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  grain(back, 0.2, 5); grain(near, 0.2, 6); grain(front, 0.2, 7);
  return (OL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
const OSPOTS = {};
function oakSpots() {
  if (!OSPOTS.back) {
    OSPOTS.back = grassSpots({ x0: 1320, x1: W + M, y0: 740, y1: 820 }, 46, [80, 150], 31, { depth: true, s: 0.9 }).concat(grassSpots({ x0: -M, x1: 260, y0: 760, y1: 830 }, 20, [80, 140], 33, { depth: true, s: 0.9 }))
      .filter((s) => Math.abs(s.y - oakGround(s.x)) > 36);
    OSPOTS.front = grassSpots({ x0: -M, x1: 220, y0: 1090, y1: 1130 }, 16, [220, 320], 35, { s: 1.6, lean: 0.12 }).concat(grassSpots({ x0: 1720, x1: W + M, y0: 1090, y1: 1130 }, 16, [220, 330], 37, { s: 1.6, lean: -0.1 }));
  }
  return OSPOTS;
}
// The oak for one frame. o: behind(g), actors(g), after(g); starsK, starsAppear, moonK, moonPhase, fireflies, breeze,
// owl (night, default on), ambient (default on).
export function drawOak(g, t, c, mood = 'morning', o = {}) {
  const m = MD(mood), L = oakLayers(m), amb = o.ambient !== false, S = oakSpots(), wind = o.breeze ?? null;
  drawH(g, c, L.back);
  if (isNight(m)) nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, OAK.moon, o.moonK ?? 1, o.moonPhase ?? 0.5, 40);
  cam(g, c, 1);
  if (amb && isDay(m) && OREF.farm) chimneySmoke(g, t, OREF.farm.chimney[0], OREF.farm.chimney[1], 0.8, 0.6);
  if (amb && isNight(m) && OREF.farm) windowGlow(g, t, OREF.farm.window[0], OREF.farm.window[1], 8, 1);
  if (amb && !isDay(m)) mist(g, t, 0.3, 680);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.back, t, isDay(m) ? 'dusk' : m.name === 'night' ? 'night' : 'evening', 1, wind);
  if (amb && isNight(m) && o.owl !== false) owl(g, t, OAK.owl[0], OAK.owl[1], 1, 1, m);
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) swayGrass(g, S.front, t, isDay(m) ? 'dusk' : m.name === 'night' ? 'night' : 'evening', 1, wind);
  if (amb) {
    if (isDay(m)) {
      butterflies(g, t, 3, { x0: 1300, x1: 1900, y0: 560, y1: 820 }, 3); butterflies(g, t, 1, { x0: 100, x1: 700, y0: 640, y1: 820 }, 8);
      bees(g, t, [[1500, 800], [300, 860]], 46, 5);
      sunMotes(g, t, 26, { x0: 600, x1: 1800, y0: 260, y1: 860 }, 5, m.name === 'late' ? 0.6 : 1);
      driftLeaves(g, t, 2, { x0: 300, x1: 1200, y0: 120, y1: 880 }, 5, 1, 'dusk'); thistledown(g, t, 4, { x0: 900, x1: 1920, y0: 380, y1: 760 }, 7, 0.7);
    } else if (isNight(m)) glowFlies(g, t, o.fireflies ?? 14, { x0: 0, x1: 1900, y0: 560, y1: 880 }, 21, 0.85);
    else { sunMotes(g, t, 24, { x0: 700, x1: 1900, y0: 300, y1: 860 }, 5); driftLeaves(g, t, 2, { x0: 200, x1: 1200, y0: 120, y1: 880 }, 5, 1, 'dusk'); glowFlies(g, t, o.fireflies ?? 5, { x0: 0, x1: 1200, y0: 600, y1: 880 }, 23, 0.5); }
  }
  if (o.after) o.after(g);
}

// ================================================================ THE WINDOWSILL: the farmer's wife's kitchen window (2x)
// Seen from the garden in the morning sun (from the right): the limewashed wall under the thatch's eaves, the window
// with its gingham curtains and a jug of daisies inside, the stone sill with the crumbs and the cheese, a flower box, a
// climbing rose over the window, hollyhocks. Past the cottage's corner (x 1480) the garden fence, the meadow and the
// oak far off, where the crow flies with the cheese.
// the window, sill, box, rose and hollyhocks are painted in their own units and drawn enlarged by WS about WP
// (wIn(g) applies it); everything exported in WINDOW is in page coordinates
const WF = { x0: 452, x1: 1148, y0: 196, y1: 636 }, RBOX = { x0: 430, x1: 1170, y: 716 }, RCHEESE = { x: 912, y: 646 };
const WS = 1.18, WP = [800, 720], wT = (x, y) => [WP[0] + (x - WP[0]) * WS, WP[1] + (y - WP[1]) * WS];
const wIn = (g) => { g.translate(WP[0], WP[1]); g.scale(WS, WS); g.translate(-WP[0], -WP[1]); };
export const WINDOW = {
  frame: { x0: wT(WF.x0, 0)[0], x1: wT(WF.x1, 0)[0], y0: wT(0, WF.y0)[1], y1: wT(0, WF.y1)[1] },
  sill: { x0: wT(392, 0)[0], x1: wT(1208, 0)[0], y: Math.round(wT(0, 648)[1]) },   // the sill's top (feet on y)
  land: { x: Math.round(wT(1064, 0)[0]), y: Math.round(wT(0, 648)[1]), s: 0.66 },  // the crow lands here facing LEFT, the cheese in front of her
  cheese: { x: Math.round(wT(RCHEESE.x, 0)[0]), y: Math.round(wT(0, RCHEESE.y)[1]), size: 1.25 }, // drawCheese(g, x, y, 0, size)
  flyIn: [[2060, 140], [1760, 230], [1420, 430], [1240, 580], [Math.round(wT(1064, 0)[0]), Math.round(wT(0, 648)[1])]],
  flyOut: [[Math.round(wT(1064, 0)[0]), 630], [1300, 500], [1540, 380], [1700, 400], [1772, 470]],
  oakFar: [1772, 470],
  corner: 1480,
  box: { x0: wT(RBOX.x0, 0)[0], x1: wT(RBOX.x1, 0)[0], y: wT(0, RBOX.y)[1] },
};
const WREF = {};
function windowFar(g, seed = 3500) {
  const r = rng(seed);
  const h1 = hillLine(1300, W + M + 40, 600, 50, seed, 30, 0.002); hillBand(g, h1, 800, C.far.map((c) => mix(c, '#dfe4e0', 0.4)), seed + 1, { inkA: 0.22 });
  const h2 = hillLine(1300, W + M + 40, 660, 30, seed + 3, 30, 0.003); hillBand(g, h2, 860, C.hill.map((c) => mix(c, '#e8e8cc', 0.15)), seed + 4, { inkA: 0.3 });
  hedge(g, 1500, W + M, 676, 16, seed + 5, { haze: 0.2, hazeCol: '#e4e8d8', inkA: 0.3 });
  // the oak, far off on the meadow (a small portrait of the big one: low limb reaching right)
  const [ox] = WINDOW.oakFar, gy = 676;
  bough(g, [[ox - 6, gy + 4], [ox - 10, gy - 70], [ox - 4, gy - 130]], 34, 22, seed + 10, { knots: 0, lichen: 0, barkK: 0.5, lw: 1.2 });
  bough(g, [[ox, gy - 80], [ox + 50, gy - 100], [ox + 110, gy - 104]], 14, 5, seed + 11, { knots: 0, lichen: 0, barkK: 0.5, lw: 1 });
  for (const [dx, dy, rr] of [[-60, -190, 58], [10, -220, 64], [70, -180, 50], [-20, -150, 52], [118, -116, 26], [-90, -140, 40]]) leafClump(g, ox + dx, gy + dy, rr, seed + 20 + dx, { cols: ['#62803e', '#6e8c46', '#587436', '#80984c'] });
  roundTree(g, 1600, 690, 28, seed + 30, { haze: 0.2, hazeCol: '#e4e8d8' }); roundTree(g, 1960, 690, 40, seed + 31, { haze: 0.2, hazeCol: '#e4e8d8' });
  const mead = [[1300, 690], [W + M + 40, 684], [W + M + 40, 900], [1300, 900]];
  brushW(g, mead, C.grass, { seed: seed + 40, count: 60, width: [10, 30], len: [40, 140], alpha: [0.14, 0.3], base: 0.55, lifts: 0.15 });
  for (let k = 0; k < 120; k++) { g.fillStyle = rgba(r.pick(['#f2c840', '#fbf6ea']), 0.85); g.beginPath(); g.arc(r.range(1480, W + M), r.range(696, 760), r.range(1, 2.2), 0, TAU); g.fill(); }
}
function gingham(g, sh, seed, base = '#f6efe2', check = '#d0605a') {
  wash(g, sh, { color: base, opacity: 0.98, seed, under: true, layers: 10 });
  const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of sh) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  g.save(); path(g, sh); g.clip(); g.fillStyle = rgba(check, 0.32);
  for (let x = b[0]; x < b[2]; x += 18) g.fillRect(x, b[1], 9, b[3] - b[1]);
  for (let y = b[1]; y < b[3]; y += 18) g.fillRect(b[0], y, b[2] - b[0], 9);
  g.restore();
}
function windowWall(g, seed = 3600) {
  const r = rng(seed), CX = WINDOW.corner;
  // the limewashed wall
  const wall = rect(-M - 20, 60, CX, H + MY + 20);
  brushW(g, wall, ['#f2e8d4', '#ece0c8', '#f6eedc', '#e4d6bc'], { seed, count: 160, width: [20, 60], len: [60, 240], angle: () => r.gauss(0, 0.3), alpha: [0.14, 0.3], base: 0.92, under: '#efe4cc', lifts: 0.2 });
  for (let k = 0; k < 90; k++) { const x = r.range(-M, CX - 30), y = r.range(140, 1080), w = r.range(30, 70), h = r.range(18, 34);
    if (x > WF.x0 - 60 && x < WF.x1 + 60 && y > WF.y0 - 40 && y < 820) continue;
    const st = smooth([[x - w / 2, y], [x - w * 0.4, y - h / 2], [x + w * 0.4, y - h / 2 + r.gauss(0, 3)], [x + w / 2, y], [x + w * 0.4, y + h / 2], [x - w * 0.4, y + h / 2]]);
    if (r() < 0.3) wash(g, st, { color: r.pick(['#d8c8ac', '#cdbca0', '#e0d2b8']), opacity: 0.6, seed: seed + 10 + k, layers: 6 });
    ink(g, st, { closed: true, width: 0.9, alpha: r.range(0.12, 0.3), gaps: 1.6, seed: seed + 200 + k, color: '#8a7a64' }); }
  // the corner's quoin stones
  for (let y = 150, i = 0; y < 1100; y += 64, i++) { const w = i % 2 ? 70 : 110, st = rect(CX - w, y, CX, y + 58); wash(g, st, { color: r.pick(['#e8dcc4', '#e0d2b8']), opacity: 0.9, seed: seed + 400 + i, layers: 6 }); ink(g, st, { closed: true, width: 1, alpha: 0.35, gaps: 1, seed: seed + 420 + i }); }
  shadeEdge(g, wall, { color: '#8a7a6a', alpha: 0.25, width: 60, dx: 18, dy: 0 });
  // the shadow under the eaves
  g.save(); g.filter = 'blur(22px)'; g.fillStyle = 'rgba(110,96,80,0.4)'; g.fillRect(-M, 100, CX + M, 90); g.restore();
  // the bed along the wall's foot
  const bed = smooth([[-M - 20, 960], [600, 950], [1480, 960], [1480, H + MY + 20], [-M - 20, H + MY + 20]]);
  brushW(g, bed, ['#8a6a4a', '#7a5a40', '#6a8a46', '#5e7e40'], { seed: seed + 500, count: 120, width: [12, 34], len: [30, 120], alpha: [0.16, 0.32], base: 0.8, under: true });
  for (let k = 0; k < 40; k++) grassFlicks(g, r.range(-M, 1480), r.range(960, 1100), r.range(30, 60), { seed: seed + 510 + k, n: 7, colors: C.grass, inkA: 0.4 });
  // a watering can and a flower pot by the wall on the left
  { const cx = 150, cy = 1000, can = smooth([[cx - 50, cy], [cx - 54, cy - 80], [cx + 50, cy - 80], [cx + 46, cy]]); penLine(g, [[cx + 48, cy - 60], [cx + 120, cy - 120], [cx + 134, cy - 126]], { w: 8, color: '#8a9aa0', alpha: 0.95 });
    wash(g, can, { color: '#9aaab0', opacity: 0.97, seed: seed + 20, under: true, layers: 10 }); shadeEdge(g, can, { color: '#4a5a64', alpha: 0.4, width: 30, dx: -12, dy: 0 }); ink(g, can, { closed: true, width: 1.4, alpha: 0.7 });
    penLine(g, smooth([[cx - 40, cy - 80], [cx, cy - 130], [cx + 40, cy - 80]], false, 6), { w: 5, color: '#7a8a90', alpha: 0.95 });
    const pot = smooth([[260, 1010], [250, 950], [330, 950], [320, 1010]]); wash(g, pot, { color: '#c8784e', opacity: 0.97, seed: seed + 21, under: true, layers: 8 }); ink(g, pot, { closed: true, width: 1.2, alpha: 0.65 });
    for (let k = 0; k < 7; k++) flowerAt(g, 290 + r.gauss(0, 18), 950, 1.6, 0, seed + 22 + k); }
  g.save(); wIn(g);
  // inside the window: a sunny kitchen (cream walls, a plate shelf), gingham curtains, a jug of daisies and a teapot
  const inner = rect(WF.x0 + 20, WF.y0 + 20, WF.x1 - 20, WF.y1);
  wash(g, inner, { color: '#ecd8a8', opacity: 1, seed: seed + 30, under: '#e4cc98', layers: 10 });
  g.save(); path(g, inner); g.clip(); g.filter = 'blur(20px)'; g.fillStyle = 'rgba(120,90,60,0.35)'; g.fillRect(WF.x0, WF.y0, WF.x1 - WF.x0, 70); g.fillRect(WF.x0, WF.y0, 60, WF.y1 - WF.y0); g.filter = 'none';
  wash(g, rect(WF.x0, 300, WF.x1, 312), { color: '#a07a52', opacity: 0.95, seed: seed + 31 });
  for (let k = 0; k < 7; k++) { const px = 620 + k * 62; wash(g, ellipse(px, 278, 24, 24, 20), { color: '#f8f4ec', opacity: 0.98, seed: seed + 32 + k }); ink(g, ellipse(px, 278, 17, 17, 16), { closed: true, color: '#5a78b0', width: 2, alpha: 0.7, seed: seed + 40 + k }); ink(g, ellipse(px, 278, 24, 24, 20), { closed: true, width: 1, alpha: 0.5 }); }
  wash(g, rect(WF.x0, 600, WF.x1, WF.y1), { color: '#c8a070', opacity: 0.95, seed: seed + 33 });
  // the jug of daisies, the teapot
  const jug = smooth([[812, 604], [800, 560], [808, 530], [852, 530], [860, 560], [848, 604]]); wash(g, jug, { color: '#e8eef4', opacity: 0.98, seed: seed + 50 }); ink(g, jug, { closed: true, width: 1.2, alpha: 0.6 });
  for (let k = 0; k < 4; k++) ink(g, [[806, 548 + k * 12], [854, 548 + k * 12]], { color: '#6a88c0', width: 1.6, alpha: 0.6, seed: seed + 51 + k });
  for (let k = 0; k < 9; k++) flowerAt(g, 830 + r.gauss(0, 26), 536, 1.5 + r() * 0.4, 1, seed + 60 + k);
  const pot = smooth([[620, 604], [604, 576], [616, 548], [676, 548], [688, 576], [672, 604]]); wash(g, pot, { color: '#7aa0b8', opacity: 0.97, seed: seed + 70 }); ink(g, pot, { closed: true, width: 1.2, alpha: 0.6 });
  penLine(g, [[688, 566], [714, 552], [722, 536]], { w: 4, color: '#6a90a8', alpha: 0.95 }); wash(g, ellipse(646, 544, 22, 7, 14), { color: '#5a8098', opacity: 0.95, seed: seed + 71 });
  g.restore();
  // the curtains (tied back) and the valance
  const cl = smooth([[WF.x0 + 18, WF.y0 + 40], [WF.x0 + 150, WF.y0 + 40], [WF.x0 + 96, 440], [WF.x0 + 70, 480], [WF.x0 + 112, 600], [WF.x0 + 18, 610]]);
  const cr = cl.map(([x, y]) => [WF.x0 + WF.x1 - x, y]);
  for (const [sh, sd] of [[cl, 3], [cr, 4]]) { gingham(g, sh, seed + 80 + sd); g.save(); path(g, sh); g.clip(); for (let k = 0; k < 5; k++) { const fx = lerp(WF.x0 + 30, WF.x0 + 130, k / 4), mx = sd === 4 ? WF.x0 + WF.x1 - fx : fx; ink(g, [[mx, WF.y0 + 50], [mx + (sd === 4 ? 1 : -1) * (k * 8 - 10), 470], [mx, 600]], { width: 1, alpha: 0.35, gaps: 1, seed: seed + 90 + k + sd * 10 }); } g.restore(); ink(g, sh, { closed: true, width: 1.2, alpha: 0.6, seed: seed + 100 + sd }); }
  for (const tx of [WF.x0 + 84, WF.x1 - 84]) { wash(g, ellipse(tx, 470, 22, 8, 12), { color: '#d0605a', opacity: 0.95, seed: seed + 110 + tx }); }
  const val = []; for (let x = WF.x0 + 18; x <= WF.x1 - 18; x += 8) val.push([x, WF.y0 + 64 + 8 * Math.abs(Math.sin((x - WF.x0) / 70 * Math.PI))]);
  const valance = [[WF.x0 + 18, WF.y0 + 20], [WF.x1 - 18, WF.y0 + 20]].concat(val.slice().reverse());
  gingham(g, valance, seed + 120); ink(g, valance, { closed: true, width: 1.2, alpha: 0.55, seed: seed + 121 });
  // the glass: a cool sky reflection at the top, diagonal sheen streaks
  g.save(); path(g, rect(WF.x0, WF.y0, WF.x1, WF.y1)); g.clip();
  const gl = g.createLinearGradient(0, WF.y0, 0, WF.y1); gl.addColorStop(0, 'rgba(190,214,236,0.4)'); gl.addColorStop(0.5, 'rgba(210,226,240,0.12)'); gl.addColorStop(1, 'rgba(255,255,255,0.04)'); g.fillStyle = gl; g.fillRect(WF.x0, WF.y0, WF.x1 - WF.x0, WF.y1 - WF.y0);
  g.filter = 'blur(6px)'; g.fillStyle = 'rgba(255,255,255,0.3)';
  for (const [x0, w] of [[560, 50], [640, 18], [900, 46], [970, 16]]) { g.beginPath(); g.moveTo(x0, WF.y0); g.lineTo(x0 + w, WF.y0); g.lineTo(x0 + w - 220, WF.y1); g.lineTo(x0 - 220, WF.y1); g.fill(); }
  g.restore();
  // the frame: painted wood (soft sage), two casements of six panes each
  const FC = '#8ea88e', fr = (x0, y0, x1, y1) => { const s = rect(x0, y0, x1, y1); wash(g, s, { color: FC, opacity: 0.98, seed: seed + Math.round(x0 + y0), under: '#d8e0d0', layers: 8 }); penLine(g, s, { closed: true, w: 1.4, alpha: 0.7, sharp: true }); };
  fr(WF.x0, WF.y0, WF.x1, WF.y0 + 22); fr(WF.x0, WF.y0, WF.x0 + 22, WF.y1); fr(WF.x1 - 22, WF.y0, WF.x1, WF.y1); fr((WF.x0 + WF.x1) / 2 - 10, WF.y0, (WF.x0 + WF.x1) / 2 + 10, WF.y1);
  for (const [a, b] of [[WF.x0 + 22, (WF.x0 + WF.x1) / 2 - 10], [(WF.x0 + WF.x1) / 2 + 10, WF.x1 - 22]]) {
    for (const y of [340, 488]) fr(a, y - 4, b, y + 4); fr((a + b) / 2 - 4, WF.y0 + 22, (a + b) / 2 + 4, WF.y1); }
  shadeEdge(g, rect(WF.x0, WF.y0, WF.x1, WF.y1), { color: '#4a3a2a', alpha: 0.3, width: 30, dx: 10, dy: 10 });
  // the sill: a stone slab, its top lit, its front in shade, with its shadow on the wall
  const sTop = dz([[396, 632], [1204, 632], [1218, 662], [382, 662]]), sFront = rect(382, 662, 1218, 704);
  g.save(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(90,80,64,0.4)'; g.fillRect(380, 704, 840, 22); g.restore();
  g.fillStyle = '#d6ccb6'; path(g, sTop); g.fill(); g.fillStyle = '#aea290'; path(g, sFront); g.fill();
  wash(g, sTop, { color: '#e4dac6', opacity: 0.9, seed: seed + 140, layers: 10 }); wash(g, sFront, { color: '#b4a894', opacity: 0.9, seed: seed + 141, layers: 10 });
  shadeEdge(g, sFront, { color: '#5a4e40', alpha: 0.35, width: 26, dx: 0, dy: 12 });
  speckle(g, { x0: 386, x1: 1214, y0: 634, y1: 702 }, { color: '#7a7064', count: 320, size: 1.5, alpha: 0.45, seed: seed + 142 });
  penLine(g, sTop, { closed: true, w: 1.6, alpha: 0.75, sharp: true }); penLine(g, sFront, { closed: true, w: 1.8, alpha: 0.8, sharp: true });
  for (let k = 0; k < 10; k++) { const x = r.range(400, 1200); ink(g, [[x, 664], [x + r.gauss(0, 6), 702]], { width: 0.8, alpha: 0.35, seed: seed + 150 + k }); }
  // the flower box: planks, soil, geraniums, daisies, trailing lobelia and ivy
  const B = RBOX, box = rect(B.x0, B.y, B.x1, B.y + 84);
  wash(g, box, { color: '#9a7652', opacity: 0.98, seed: seed + 160, under: true, layers: 12 });
  for (const y of [B.y + 30, B.y + 60]) ink(g, [[B.x0, y], [B.x1, y]], { width: 1.1, alpha: 0.55, seed: seed + y });
  hatch(g, box, { color: '#4a3020', count: 220, len: 40, width: 0.8, alpha: 0.3, dir: () => 0.01, curve: 0.05, seed: seed + 161 });
  shadeEdge(g, box, { color: '#3a2414', alpha: 0.35, width: 30, dx: -10, dy: 0 }); penLine(g, box, { closed: true, w: 1.8, alpha: 0.8, sharp: true });
  for (let k = 0; k < 26; k++) { const x = r.range(B.x0 + 10, B.x1 - 10), L = r.range(40, 150); let px = x, py = B.y + 80; const pts = [[px, B.y + 70]];
    for (let q = 0; q < 6; q++) { px += r.gauss(0, 6); py += L / 6; pts.push([px, py]); }
    twig(g, pts, 1.6, '#4a6a36'); for (const [lx, ly] of pts.slice(1)) leaf(g, lx, ly, r.range(8, 12), r.range(0, TAU), rgba(r.pick(['#4a6a36', '#5a7a40', '#3e5a30']), 0.9), rgba('#2e4424', 0.5));
    if (r() < 0.5) for (const [lx, ly] of pts.slice(2)) { g.fillStyle = rgba(r.pick(['#6a7ed0', '#8a96e0', '#5a6cc0']), 0.9); g.beginPath(); g.arc(lx + r.gauss(0, 5), ly, 3.2, 0, TAU); g.fill(); } }
  for (let k = 0; k < 9; k++) { const x = lerp(B.x0 + 50, B.x1 - 50, k / 8) + r.gauss(0, 14), y = B.y + 14;
    for (let q = 0; q < 5; q++) { const a = -Math.PI / 2 + (q - 2) * 0.6, L = r.range(24, 40); twig(g, [[x, y], [x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.6]], 1.6, '#4a6a36'); const cx = x + Math.cos(a) * L * 0.8, cy = y + Math.sin(a) * L * 0.6;
      wash(g, ellipse(cx, cy, 14, 11, 12), { color: r.pick(['#5e7e40', '#6a8a46']), opacity: 0.95, seed: seed + 170 + k * 7 + q, layers: 5 }); ink(g, ellipse(cx, cy, 14, 11, 12), { closed: true, width: 0.8, alpha: 0.4, seed: seed + 180 + q }); }
    if (k % 3 === 1) for (let q = 0; q < 6; q++) flowerAt(g, x + r.gauss(0, 18), y + 6, 1.4, 1, seed + 190 + k * 7 + q);
    else { const hx = x + r.gauss(0, 6), hy = y - r.range(22, 32); twig(g, [[x, y], [hx, hy]], 2, '#4a6a36');
      for (let q = 0; q < 16; q++) { const a = r() * TAU, d = r.range(0, 15); g.fillStyle = rgba(r.pick(['#d84848', '#e86058', '#c83a3e', '#f07a6a']), 0.95); g.beginPath(); g.arc(hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.8, r.range(3.5, 5.5), 0, TAU); g.fill(); }
      ink(g, ellipse(hx, hy, 18, 15, 14), { closed: true, width: 0.8, alpha: 0.35, gaps: 1.4, seed: seed + 200 + k }); } }
  // the climbing rose: from the ground on the left, up beside the window and over its top
  const rose = [[330, 1100], [340, 820], [372, 560], [384, 330], [420, 170], [560, 140], [760, 150], [960, 140], [1140, 160], [1230, 230], [1250, 330]];
  twig(g, rose, 7, '#5a4a34'); twig(g, rose.slice(3).map(([x, y]) => [x + 20, y + 16]), 4, '#5a4a34');
  const RS = smooth(rose, false, 6);
  for (let k = 0; k < 240; k++) { const [x, y] = r.pick(RS); leaf(g, x + r.gauss(0, 26), y + r.gauss(0, 20), r.range(10, 14), r() * TAU, rgba(r.pick(['#4a6a36', '#56763e', '#3e5a30', '#668444']), 0.92), rgba('#2e4424', 0.55)); }
  WREF.roses = [];
  for (let k = 0; k < 22; k++) { const [x0, y0] = RS[Math.floor(r.range(0.12, 1) * RS.length)], x = x0 + r.gauss(0, 18), y = y0 + r.gauss(0, 14), R = r.range(10, 16);
    wash(g, ellipse(x, y, R, R * 0.9, 14), { color: r.pick(['#f0a8b0', '#f4bcc0', '#e890a0']), opacity: 0.96, seed: seed + 300 + k, layers: 6 });
    ink(g, [[x - R * 0.4, y], [x, y - R * 0.4], [x + R * 0.4, y], [x, y + R * 0.3], [x - R * 0.2, y]], { width: 1, color: '#b0506a', alpha: 0.6, seed: seed + 330 + k }); WREF.roses.push([x, y]); }
  // hollyhocks to the right of the window, rising from the bed
  WREF.holly = [];
  for (const [hx, top, col] of [[1236, 300, '#f0a8c0'], [1300, 230, '#fbeee0'], [1352, 340, '#d07098']]) {
    const sh = [[hx, 1110], [hx + 6, 800], [hx - 4, 560], [hx + 4, top]]; twig(g, sh, 4.5, '#5a7a40');
    // big rough leaves low down, overlapping, with veins
    for (let k = 0; k < 7; k++) { const y = 1070 - k * 42 + r.gauss(0, 6), sd = k % 2 ? 1 : -1, R = r.range(24, 34), lx = hx + sd * R * 0.9;
      const lsh = fluffy(lx, y, R, R * 0.8, 7, 0.14, seed + 400 + hx + k); wash(g, lsh, { color: r.pick(['#5e7e40', '#6a8a46', '#56763c']), opacity: 0.96, seed: seed + 400 + hx + k, under: '#3e5a2e', layers: 8, edge: 0.3 });
      for (let v = 0; v < 5; v++) { const a = -Math.PI / 2 + (v - 2) * 0.55; ink(g, [[hx + sd * 4, y + R * 0.5], [lx + Math.cos(a) * R * 0.75, y + Math.sin(a) * R * 0.6]], { width: 0.7, alpha: 0.35, seed: seed + 420 + k * 5 + v }); }
      ink(g, lsh, { closed: true, width: 1, alpha: 0.5, gaps: 0.8, seed: seed + 410 + k }); }
    // the flowers up the spike: frilled cups with a darker eye, buds at the top
    for (let k = 0; k < 13; k++) { const u = k / 12, y = lerp(720, top + 30, u), R = lerp(21, 10, u), x = hx + (k % 2 ? 13 : -13) * (1 - u * 0.5);
      const cup = fluffy(x, y, R, R * 0.9, 9, 0.12, seed + 430 + hx + k); wash(g, cup, { color: col, opacity: 0.97, seed: seed + 430 + hx + k, under: shade(col, 0.15), layers: 8, edge: 0.4 });
      g.save(); path(g, cup); g.clip(); pool(g, x - R * 0.2, y - R * 0.3, R * 0.5, R * 0.35, '#ffffff', 0.35); g.restore();
      g.fillStyle = rgba(shade(col, 0.45), 0.75); g.beginPath(); g.arc(x, y, R * 0.34, 0, TAU); g.fill(); g.fillStyle = 'rgba(244,220,130,0.95)'; g.beginPath(); g.arc(x, y, R * 0.14, 0, TAU); g.fill();
      for (let v = 0; v < 5; v++) { const a = v / 5 * TAU + k; ink(g, [[x + Math.cos(a) * R * 0.36, y + Math.sin(a) * R * 0.36], [x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.75]], { width: 0.6, alpha: 0.3, color: shade(col, 0.5), seed: seed + 470 + k * 5 + v }); }
      ink(g, cup, { closed: true, width: 0.9, alpha: 0.5, gaps: 1, seed: seed + 460 + k }); }
    for (let k = 0; k < 4; k++) { const y = top + 24 - k * 16; wash(g, ellipse(hx + (k % 2 ? 5 : -5), y, 6 - k, 8 - k, 10), { color: '#6a8a46', opacity: 0.95, seed: seed + 490 + k + hx }); }
    WREF.holly.push([hx, top]); }
  g.restore();
  // the garden past the corner: a picket fence, lavender, the grass
  const gard = [[CX, 760], [W + M + 20, 760], [W + M + 20, H + MY + 20], [CX, H + MY + 20]];
  brushW(g, gard, C.grass, { seed: seed + 520, count: 80, width: [10, 30], len: [40, 140], alpha: [0.14, 0.3], base: 0.6, lifts: 0.12 });
  for (let x = CX + 20; x < W + M; x += 34) { const p = smooth([[x - 8, 790], [x - 8, 700], [x, 690], [x + 8, 700], [x + 8, 790]]); wash(g, p, { color: '#f0ece0', opacity: 0.97, seed: seed + 530 + x, layers: 6 }); ink(g, p, { closed: true, width: 0.9, alpha: 0.5, seed: seed + 531 + x }); }
  for (const y of [716, 760]) { wash(g, rect(CX, y, W + M, y + 9), { color: '#e8e2d4', opacity: 0.95, seed: seed + 540 + y }); ink(g, [[CX, y], [W + M, y]], { width: 0.8, alpha: 0.4 }); }
  for (let k = 0; k < 7; k++) { const lx = r.range(CX + 60, W + M), ly = r.range(830, 920); for (let q = 0; q < 18; q++) { const a = -Math.PI / 2 + r.gauss(0, 0.4), L = r.range(40, 80); penLine(g, [[lx, ly], [lx + Math.cos(a) * L, ly + Math.sin(a) * L]], { color: '#7a9a6a', w: 1.4, alpha: 0.85 });
    for (let s = 0; s < 6; s++) { g.fillStyle = rgba(r.pick(['#9a7ac8', '#a888d0', '#8a6ab8']), 0.9); g.beginPath(); g.arc(lx + Math.cos(a) * L * (0.7 + s * 0.05), ly + Math.sin(a) * L * (0.7 + s * 0.05), 2.4, 0, TAU); g.fill(); } } }
  // the thatch's eaves along the top, over the corner: a thick rolled edge with straw ends, dark beneath
  const eave = []; for (let x = -M - 20; x <= CX + 110; x += 20) eave.push([x, 92 + 6 * Math.sin(x * 0.03) + 4 * noise1(x * 0.1, seed)]);
  const thatch = [[-M - 20, -MY - 20], [CX + 110, -MY - 20], [CX + 110, 40]].concat(eave.slice().reverse());
  g.save(); g.filter = 'blur(16px)'; g.fillStyle = 'rgba(70,56,40,0.5)'; path(g, eave.map(([x, y]) => [x, y + 26]).concat([[CX + 110, 40], [-M - 20, 40]])); g.fill(); g.restore();
  brushW(g, thatch, ['#c4a066', '#b8945a', '#d0ae74', '#a88450'], { seed: seed + 560, count: 140, width: [10, 30], len: [60, 160], angle: () => Math.PI / 2 + r.gauss(0, 0.08), alpha: [0.2, 0.36], base: 0.92, under: true });
  hatch(g, thatch, { color: '#5a3e1e', count: 3400, len: 24, width: 0.9, alpha: 0.42, dir: () => Math.PI / 2 + 0.05, curve: 0.2, seed: seed + 561 });
  const roll = eave.map(([x, y]) => [x, y - 34]); g.save(); path(g, thatch); g.clip(); g.filter = 'blur(8px)'; g.strokeStyle = 'rgba(255,236,190,0.35)'; g.lineWidth = 18; path(g, roll, false); g.stroke(); g.restore();
  ink(g, roll, { width: 1.2, alpha: 0.45, gaps: 1.2, seed: seed + 562 });
  shadeEdge(g, thatch, { color: '#3e2a12', alpha: 0.6, width: 36, dx: 0, dy: -14, edge: eave });
  g.save(); g.lineCap = 'round'; for (let x = -M; x < CX + 100; x += 5) { const y = yOn(eave, x); g.strokeStyle = rgba(r.pick(['#8a6a3a', '#a8844e', '#6a4e28']), 0.8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + r.gauss(0, 2), y + r.range(2, 9)); g.stroke(); } g.restore();
  penLine(g, eave, { w: 2, alpha: 0.7 });
}
function windowFront(g, seed = 3700) {
  const r = rng(seed);
  // lavender and a foxglove in the bottom-left corner, cottage daisies on the right
  for (let k = 0; k < 4; k++) { const lx = r.range(-60, 260), ly = 1120; for (let q = 0; q < 26; q++) { const a = -Math.PI / 2 + r.gauss(0, 0.45), L = r.range(120, 220); penLine(g, [[lx, ly], [lx + Math.cos(a) * L * 0.5, ly + Math.sin(a) * L * 0.5], [lx + Math.cos(a) * L, ly + Math.sin(a) * L]], { color: '#6a8a5a', w: 2.2, alpha: 0.9 });
    for (let s = 0; s < 9; s++) { g.fillStyle = rgba(r.pick(['#9a7ac8', '#a888d0', '#8a6ab8', '#b49ad8']), 0.92); g.beginPath(); g.ellipse(lx + Math.cos(a) * L * (0.72 + s * 0.035) + r.gauss(0, 2), ly + Math.sin(a) * L * (0.72 + s * 0.035), 4, 5.5, a, 0, TAU); g.fill(); } } }
  foxglove(g, 300, 1120, 300, seed + 10);
  for (let k = 0; k < 14; k++) flowerAt(g, r.range(1580, 2000), r.range(1060, 1120), 2.4, k % 4 ? 1 : 0, seed + 20 + k);
  tallGrass(g, 1640, W + M, () => 1120, 200, 80, seed + 30, { sc: 1.6, lean: -0.1, cols: C.grass, heads: C.hay });
}
function windowLight(g, m) {
  // morning sun from the right: the frame and the sill cast soft shadows down-left on the wall; warm light on the wall
  const late = m.name === 'late', dx = late ? -12 : -22, dy = late ? 18 : 12;
  g.save(); wIn(g);
  softShadow(g, rect(WF.x0 + dx, WF.y0 + dy, WF.x0 + 24 + dx, WF.y1 + dy), m, 0.9, 6, 3801);
  softShadow(g, rect(392 + dx, 700, 1208 + dx, 712 + dy * 1.5), m, 0.8, 6, 3802);
  softShadow(g, rect(RBOX.x0 + dx, RBOX.y + 84, RBOX.x1 + dx, RBOX.y + 96 + dy), m, 0.7, 8, 3803);
  for (const [hx, top] of WREF.holly) softShadow(g, smooth([[hx - 20, 1000], [hx - 20 + dx * 3, top + 60], [hx - 4 + dx * 3, top + 40], [hx + 10, 1000]]), m, 0.35, 10, 3804 + hx);
  g.restore();
  g.save(); g.globalCompositeOperation = 'screen';
  pool(g, 1300, 400, 900, 700, m.light, late ? 0.2 : 0.28); pool(g, 820, 650, 520, 40, '#fff4dc', 0.3);
  for (const [x, y] of WREF.roses) pool(g, x + 4, y - 4, 10, 8, '#fff0e0', 0.35);
  g.restore();
}
const WL = {}; let WBASE = null;
export function windowLayers(mood = 'morning') {
  const m = MD(mood === 'late' ? 'late' : 'morning');
  if (WL[m.name]) return WL[m.name];
  if (!WBASE) WBASE = { far: tm('win-far', () => hlayer((g) => windowFar(g))), near: tm('win-near', () => hlayer((g) => windowWall(g))), front: tm('win-front', () => hlayer((g) => windowFront(g))) };
  const back = tm('win-sky', () => hlayer((g) => paintDaySky(g, m, { hz: 660, seed: 31, clouds: 3, sunX: 1800, sunY: m.name === 'late' ? 40 : 120 })));
  const far = cloneC(WBASE.far), near = cloneC(WBASE.near), front = cloneC(WBASE.front);
  glazeFor(far, m, RES, 41); glazeFor(near, m, RES, 42, { k: 0.8 }); glazeFor(front, m, RES, 43);
  { const g = pageG(far); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(m.haze, m.hazeK * 0.8); g.fillRect(-M, 400, LW, 400); g.restore(); }
  { const keep = cloneC(near); windowLight(pageG(near), m); const g = near.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore(); }
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  grain(back, 0.2, 44); grain(near, 0.2, 45); grain(front, 0.2, 46);
  return (WL[m.name] = { back: to8(back), near: to8(near), front: to8(front), mood: m.name });
}
// the crumbs on the sill (live, so they can be pecked away): fraction k of them, seeded
const CRUMBS = (() => { const r = rng(3900), out = []; for (let i = 0; i < 70; i++) { const x = r.range(470, 1170); if (Math.abs(x - RCHEESE.x) < 34) continue; out.push([x, r.range(638, 658), r.range(1.6, 3.6), r() * 3]); } return out; })();
export function drawCrumbs(g, k = 1, late = false) {
  const n = Math.round(CRUMBS.length * clamp(k));
  for (let i = 0; i < n; i++) { const [x, y, s, a] = CRUMBS[late ? CRUMBS.length - 1 - i : i]; g.fillStyle = i % 4 ? '#d8b078' : '#f0dcb0'; g.beginPath(); g.ellipse(x + (late ? 12 : 0), y, s * 1.3, s, a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(90,60,30,0.35)'; g.lineWidth = 0.6; g.stroke(); }
}
// The windowsill for one frame. o: cheese (default true), crumbs 0..1 (default 1), behind / actors / after, ambient.
export function drawWindow(g, t, c, mood = 'morning', o = {}) {
  const L = windowLayers(mood), amb = o.ambient !== false, late = L.mood === 'late';
  drawH(g, c, L.back);
  cam(g, c, 1);
  if (amb) butterflies(g, t, 1, { x0: 1560, x1: 1900, y0: 520, y1: 700 }, 4, 1, 0.8);
  g.drawImage(L.near, -M, -MY, LW, LH);
  g.save(); wIn(g); drawCrumbs(g, o.crumbs ?? 1, late);
  if (o.cheese !== false) { const C0 = RCHEESE; g.fillStyle = 'rgba(80,60,40,0.25)'; g.beginPath(); g.ellipse(C0.x - 6, C0.y + 8, 30, 5, 0, 0, TAU); g.fill(); drawCheese(g, C0.x, C0.y - 2, -0.05, 1.06); }
  g.restore();
  if (o.behind) o.behind(g);
  if (o.actors) o.actors(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (amb) {
    bees(g, t, [[600, 700], [1040, 706], [1440, 560]], 50, 7);
    butterflies(g, t, 2, { x0: 1150, x1: 1500, y0: 300, y1: 760 }, 1);
    sunMotes(g, t, 22, { x0: 500, x1: 1700, y0: 200, y1: 900 }, 9, late ? 0.6 : 1);
    thistledown(g, t, 3, { x0: 1100, x1: 1920, y0: 300, y1: 700 }, 9, 0.7);
  }
  if (o.after) o.after(g);
}

// ================================================================ THE TROT: the fox's trot-in along the meadow path
// Side-on and multiplane. The fox trots LEFT and the camera keeps pace with him, so the planes slide RIGHT by
// scroll * k (the path under his feet at k = 1, the near grass fastest). A plane's world x maps to page x + scroll * k.
// Features arrive at page x 960 at TROT_PAN.stileAt (the stile and fence), foxglovesAt, oakAt (the woods and the oak
// come in on the mid plane, then cut to the OAK set). TROT_PAN.groundAt(x, scroll): the path's page y at page x.
const TPAN = 3200, T_STILE = 1000, T_FOXG = 1900, T_OAK = 2900;
const tw = (F, k) => 960 - F * k;                         // the world x on plane k of a feature that reaches x 960 at scroll F
const trotGround = (X) => 872 + 5 * Math.sin(X * 0.004) + 3 * Math.sin(X * 0.013 + 1);
const TPL = [
  { name: 'sky', k: 0.03, y0: -MY, y1: 720, res: 1 },
  { name: 'far', k: 0.12, y0: 360, y1: 780, res: 2 },
  { name: 'mid', k: 0.35, y0: 200, y1: 860, res: 2 },
  { name: 'back', k: 0.7, y0: 360, y1: 900, res: 2 },
  { name: 'path', k: 1, y0: 760, y1: H + MY, res: 2 },
  { name: 'near', k: 1.6, y0: 640, y1: H + MY, res: 1 },
];
export const TROT_PAN = {
  max: TPAN, planes: TPL.map((p) => ({ name: p.name, k: p.k })),
  stileAt: T_STILE, foxglovesAt: T_FOXG, oakAt: T_OAK,
  groundAt: (x, scroll) => trotGround(x - scroll) + 22,
  worldX: (x, scroll) => x - scroll,
  foxS: 0.5,                                              // his scale here (a little closer than on the oak set)
};
function trotFar(g, x0, x1, seed = 4100) {
  const r = rng(seed), h1 = hillLine(x0, x1, 580, 60, seed, 30, 0.0016);
  hillBand(g, h1, 780, C.far.map((c) => mix(c, '#dfe4e0', 0.4)), seed + 1, { inkA: 0.22, count: 160 });
  for (let x = x0; x < x1; x += r.range(30, 50)) if (noise1(x * 0.004, seed) > 0.45) roundTree(g, x, yOn(h1, x) + 12, r.range(10, 18), seed + Math.round(x), { haze: 0.5, hazeCol: '#dce2dc', inkA: 0.22 });
  const h2 = hillLine(x0, x1, 650, 34, seed + 3, 30, 0.0027);
  hillBand(g, h2, 780, C.hill.map((c) => mix(c, '#e8e8cc', 0.2)), seed + 4, { inkA: 0.3, count: 160 });
  hedge(g, x0, x1, 672, 14, seed + 5, { haze: 0.3, hazeCol: '#e4e8d8', inkA: 0.25 });
  const fx = tw(200, 0.12) + 200; cottageFar(g, fx, yOn(h2, fx) + 24, 0.5, seed + 6, { haze: 0.2 }); roundTree(g, fx + 80, yOn(h2, fx + 80) + 26, 26, seed + 7, { haze: 0.2, hazeCol: '#e4e8d8' });
}
function trotMid(g, x0, x1, seed = 4200) {
  const r = rng(seed), top = []; for (let x = x0; x <= x1; x += 40) top.push([x, 700 + 8 * Math.sin(x * 0.006)]);
  const sh = top.concat([[x1, 860], [x0, 860]]);
  brushW(g, sh, C.grass.concat(['#b8bc72']), { seed, count: Math.round((x1 - x0) / 8), width: [10, 30], len: [40, 160], alpha: [0.12, 0.28], base: 0.55, under: true, lifts: 0.14 });
  hatch(g, sh, { color: shade(C.grass[1], 0.3), count: Math.round((x1 - x0) * 1.2), len: 7, width: 0.9, alpha: 0.3, seed: seed + 1, dir: () => -Math.PI / 2, curve: 0.4 });
  for (let k = 0; k < (x1 - x0) / 6; k++) { g.fillStyle = rgba(r.pick(['#f2c840', '#fbf6ea', '#f2c840']), 0.85); g.beginPath(); g.arc(r.range(x0, x1), r.range(712, 850), r.range(1, 2.2), 0, TAU); g.fill(); }
  const oakX = tw(T_OAK, 0.35);
  for (let x = oakX + 500; x < x1 - 100; x += r.range(300, 560)) roundTree(g, x, 712 + r.range(0, 24), r.range(40, 64), seed + Math.round(x), { haze: 0.1, hazeCol: '#e4dcc8' });
  // the woods' edge at the end and the oak before it (its low limb reaching right)
  for (let x = x0; x < oakX - 80; x += r.range(44, 70)) roundTree(g, x, 712, r.range(70, 110), seed + 900 + Math.round(x), { cols: ['#5e7e44', '#56763e', '#6a8a4c'], tall: 2.1, inkA: 0.35, haze: 0.1, hazeCol: '#d8e0d0' });
  const s = 0.42, gy = 720;
  bough(g, [[oakX, gy + 6], [oakX - 6, gy - 60], [oakX + 4, gy - 120], [oakX, gy - 170]], 220 * s, 140 * s, seed + 10, { knots: 0, barkK: 0.7 });
  bough(g, [[oakX + 10, gy - 110], [oakX + 120, gy - 150], [oakX + 260, gy - 160], [oakX + 380, gy - 176]], 78 * s, 20 * s, seed + 11, { knots: 0, barkK: 0.7 });
  bough(g, [[oakX - 10, gy - 130], [oakX - 110, gy - 210], [oakX - 200, gy - 280]], 70 * s, 18 * s, seed + 12, { knots: 0, barkK: 0.7 });
  for (let k = 0; k < 16; k++) leafClump(g, oakX - 160 + r.range(-120, 260), gy - 300 + r.range(-90, 90), r.range(46, 70), seed + 30 + k, { cols: ['#5e7c3c', '#6a8844', '#547034', '#7c964a'], dark: k < 6 ? 0.25 : 0 });
  for (const [dx, dy, rr] of [[380, -200, 40], [330, -186, 30]]) leafClump(g, oakX + dx, gy + dy, rr, seed + 60 + dx, { cols: ['#5e7c3c', '#6a8844', '#547034', '#7c964a'] });
  tallGrass(g, x0, x1, 712, 36, Math.round((x1 - x0) / 6), seed + 5, { sc: 0.6, cols: C.grass.concat(C.grass, C.hay.slice(0, 2)) });
}
function trotBack(g, x0, x1, seed = 4300) {
  const r = rng(seed);
  tallGrass(g, x0, x1, (x) => 884 + r.range(-6, 6), 200, Math.round((x1 - x0) / 5), seed, { sc: 1.4, inkK: 0.22, cols: C.grass.concat(C.grass, C.hay.slice(0, 2)) });
  for (let x = x0; x < x1; x += r.range(90, 200)) { const k = r(); if (k < 0.35) flowerAt(g, x, 884, r.range(2.4, 3.2), 3, seed + Math.round(x)); else if (k < 0.7) flowerAt(g, x, 884, r.range(2.6, 3.4), 1, seed + Math.round(x)); else flowerAt(g, x, 884, r.range(2.4, 3), 2, seed + Math.round(x)); }
  // foxgloves in a cluster
  const fg = tw(T_FOXG, 0.7); for (let k = 0; k < 7; k++) foxglove(g, fg + r.gauss(0, 90), 884, r.range(220, 320), seed + 40 + k);
  // the fence with its stile: posts and rails, a step, brambles at its foot
  const sx = tw(T_STILE, 0.7), post = (x, h, w) => { const p = rect(x - w / 2, 884 - h, x + w / 2, 888); wash(g, p, { color: '#8a7458', opacity: 0.97, seed: seed + Math.round(x), layers: 8, under: true }); hatch(g, p, { color: '#3a2c20', count: Math.round(h / 3), len: h * 0.3, width: 0.8, alpha: 0.4, dir: () => -Math.PI / 2, curve: 0.1, seed: seed + 3 + Math.round(x) }); penLine(g, p, { closed: true, w: 1.6, alpha: 0.75, sharp: true }); };
  for (let x = sx - 700; x < sx + 700; x += 140) { if (Math.abs(x - sx) < 60) continue; post(x, 150, 18); }
  for (const y of [770, 820]) { const rail = smooth([[sx - 720, y], [sx + 720, y + 6], [sx + 720, y + 18], [sx - 720, y + 12]], true, 2); wash(g, rail, { color: '#9a8466', opacity: 0.96, seed: seed + y, layers: 8, under: true }); penLine(g, rail, { closed: true, w: 1.3, alpha: 0.7 }); }
  post(sx - 40, 190, 22); post(sx + 40, 190, 22); const step = rect(sx - 70, 840, sx + 70, 856); wash(g, step, { color: '#a08a6a', opacity: 0.97, seed: seed + 9, layers: 8 }); penLine(g, step, { closed: true, w: 1.4, alpha: 0.75, sharp: true });
  for (let k = 0; k < 40; k++) { const bx = sx + r.range(-600, 600), by = 884 - r.range(0, 60); leaf(g, bx, by, r.range(10, 14), r() * TAU, rgba(r.pick(['#4a6a36', '#56763e', '#3e5a30']), 0.9), rgba('#2e4424', 0.5));
    if (k % 4 === 0) { g.fillStyle = 'rgba(250,236,244,0.95)'; for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; g.beginPath(); g.ellipse(bx + Math.cos(a) * 5, by - 8 + Math.sin(a) * 5, 4, 2.6, a, 0, TAU); g.fill(); } } }
  g.save(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(70,90,50,0.28)'; g.fillRect(x0, 860, x1 - x0, 40); g.restore();
}
function trotPath(g, x0, x1, seed = 4400) {
  const r = rng(seed), line = []; for (let x = x0; x <= x1; x += 12) line.push([x, trotGround(x)]);
  const sh = line.concat([[x1, H + MY + 10], [x0, H + MY + 10]]);
  brushW(g, sh, C.path.concat(C.earth.slice(0, 2)), { seed, count: Math.round((x1 - x0) / 6), width: [10, 34], len: [40, 180], alpha: [0.14, 0.3], base: 0.6, under: '#e8dcc0', lifts: 0.2 });
  const bank = line.map(([x, y]) => [x, y + 46 + 8 * Math.sin(x * 0.02)]).concat([[x1, H + MY + 10], [x0, H + MY + 10]]);
  brushW(g, bank, C.grass, { seed: seed + 1, count: Math.round((x1 - x0) / 7), width: [10, 30], len: [30, 120], alpha: [0.14, 0.3], base: 0.55, lifts: 0.12 });
  hatch(g, bank, { color: shade(C.grass[1], 0.35), count: Math.round((x1 - x0) * 2), len: 12, width: 1, alpha: 0.36, seed: seed + 2, dir: () => -Math.PI / 2, curve: 0.5 });
  sketch(g, line, { alpha: 0.45, width: 1.2, seed: seed + 3 });
  for (let x = x0; x < x1; x += r.range(16, 44)) stone(g, x, trotGround(x) + r.range(6, 34), r.range(4, 10), r.range(3, 6), r.pick(C.stone), seed + Math.round(x), { lw: 0.7, inkA: 0.45 });
  for (let i = 0; i < (x1 - x0) / 26; i++) { const x = r.range(x0, x1), y = trotGround(x) + 50 + r.range(0, 120); if (r() < 0.5) grassFlicks(g, x, y, r.range(16, 30), { seed: seed + 100 + i, n: 6, colors: C.grass, inkA: 0.4 }); else flowerAt(g, x, y, r.range(1.6, 2.4), r() < 0.6 ? 0 : 1, seed + 300 + i); }
}
function trotNear(g, x0, x1, seed = 4500) {
  const r = rng(seed);
  tallGrass(g, x0, x1, H + MY + 10, 110, Math.round((x1 - x0) / 6), seed, { sc: 2.2, lean: -0.08, inkK: 0.3, cols: C.grass.map((c) => shade(c, 0.12)).concat(C.hay.slice(0, 2)) });
  for (let x = x0 + 200; x < x1; x += r.range(420, 820)) {
    for (let k = 0; k < 7; k++) { const bx = x + r.gauss(0, 36), h = r.range(260, 420), lean = r.gauss(-0.1, 0.12);
      const pts = [[bx, H + MY + 10], [bx + lean * h * 0.4, H + MY - h * 0.5], [bx + lean * h, H + MY - h]];
      wash(g, ribbon(smooth(pts, false, 6), r.range(12, 20), 1), { color: shade(r.pick(C.grass), r.range(0.05, 0.25)), opacity: 0.92, seed: seed + k + Math.round(x), layers: 8, edge: 0.3 });
      ink(g, smooth(pts, false, 6), { width: 1, alpha: 0.35, seed: seed + 200 + k }); }
    for (let k = 0; k < 4; k++) flowerAt(g, x + r.gauss(0, 50), H + MY - r.range(0, 30), r.range(3.6, 4.6), k % 2 ? 0 : 1, seed + 300 + k + Math.round(x));
  }
}
const TPAR = {};
export function trotParallax(mood = 'morning') {
  const m = MD(mood === 'late' ? 'late' : 'morning');
  if (TPAR[m.name]) return TPAR[m.name];
  const arr = TPL.map((P) => {
    const res = P.res, wx0 = -M - Math.ceil(TPAN * P.k) - 80, wx1 = W + M + 40, w = wx1 - wx0, h = P.y1 - P.y0;
    const c = canvas(w * res, h * res), g = c.getContext('2d');
    g.setTransform(res, 0, 0, res, -wx0 * res, -P.y0 * res);
    tm('trot-' + P.name, () => {
      if (P.name === 'sky') paintDaySky(g, m, { hz: 660, seed: 51, x0: wx0, x1: wx1, clouds: 8, sunX: 1500 });
      else if (P.name === 'far') trotFar(g, wx0, wx1);
      else if (P.name === 'mid') trotMid(g, wx0, wx1);
      else if (P.name === 'back') trotBack(g, wx0, wx1);
      else if (P.name === 'path') trotPath(g, wx0, wx1);
      else trotNear(g, wx0, wx1);
    });
    // glaze in this plane's own coordinates (atop uses page coordinates through pageG, so do it here directly)
    if (P.name !== 'sky') { const keep = cloneC(c), k2 = c.getContext('2d'); k2.save(); k2.globalCompositeOperation = 'soft-light'; k2.globalAlpha = m.warm; k2.fillStyle = '#ffd890'; k2.fillRect(wx0, P.y0, w, h); k2.restore(); k2.save(); k2.setTransform(1, 0, 0, 1, 0, 0); k2.globalCompositeOperation = 'destination-in'; k2.drawImage(keep, 0, 0); k2.restore(); }
    if (P.name === 'far' || P.name === 'mid') { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(m.haze, m.hazeK * (P.name === 'far' ? 0.9 : 0.35)); g.fillRect(wx0, P.y0, w, h); g.restore(); }
    grain(c, 0.2, 7);
    return { img: to8(c), k: P.k, x0: wx0, y0: P.y0, w, h, name: P.name };
  });
  arr.mood = m.name;
  return (TPAR[m.name] = arr);
}
// Draw the trot. c: camera; scroll 0..TROT_PAN.max; t: time. o: behind(g) (after the back plane), actors(g) (on the
// path, under the near grass), after(g); ambient (default on).
export function drawTrot(g, P, c, scroll = 0, t = 0, o = {}) {
  cam(g, c, 1);
  const amb = o.ambient !== false;
  for (const L of P) {
    const dx = L.x0 + scroll * L.k + (L.name === 'sky' ? Math.min(120, t * 0.5) : 0);
    g.drawImage(L.img, L.name === 'near' ? dx + Math.sin(t * 0.9) * 4 * breeze(t) : dx, L.y0, L.w, L.h);
    if (amb && L.name === 'mid') butterflies(g, t, 2, { x0: 200, x1: 1700, y0: 560, y1: 780 }, 11, 1, 0.8);
    if (L.name === 'back' && o.behind) o.behind(g);
    if (L.name === 'path' && o.actors) o.actors(g);
  }
  if (amb) { sunMotes(g, t, 24, { x0: 0, x1: W, y0: 300, y1: 880 }, 6, P.mood === 'late' ? 0.6 : 1); bees(g, t, [[300 + (scroll * 0.7) % 1600, 820]], 40, 3); thistledown(g, t, 3, { x0: 0, x1: 1920, y0: 380, y1: 760 }, 7, 0.7); }
  if (o.after) o.after(g);
}

// ================================================================ THE NEST: high in the oak (2x)
// Up in the crown: a fork of two great limbs rising from below, the crow's twig nest snug in the fork, leafy sprays
// round the frame, the open sky above her (the moon there at night), and far below the meadow, the woods and the
// farmhouse (its window lit at night).
export const NEST = {
  crow: { x: 960, y: 706, s: 0.7 },                   // crow3 feet, sitting low in the nest (sleep pose), facing RIGHT (mirror) or LEFT
  rim: { x: 960, y: 690, rx: 196, ry: 34 },
  landFrom: [[1980, 240], [1600, 330], [1240, 520], [1020, 650], [960, 700]],
  moon: [1240, 200], farmWindow: [0, 0],
};
const NREF = {};
function nestFar(g, seed = 5100) {
  const r = rng(seed);
  // far below: hills, the woods, the meadow, the farmhouse
  const h1 = hillLine(-M - 40, W + M + 40, 640, 50, seed, 30, 0.0018); hillBand(g, h1, 820, C.far.map((c) => mix(c, '#dfe4e0', 0.4)), seed + 1, { inkA: 0.22 });
  const h2 = hillLine(-M - 40, W + M + 40, 700, 30, seed + 3, 30, 0.003); hillBand(g, h2, 900, C.hill.map((c) => mix(c, '#e8e8cc', 0.18)), seed + 4, { inkA: 0.28 });
  for (let x = -M; x < 700; x += r.range(26, 40)) roundTree(g, x, yOn(h2, x) + 30, r.range(16, 26), seed + 10 + Math.round(x), { haze: 0.25, hazeCol: '#dce2dc', cols: ['#5e7e44', '#56763e', '#6a8a4c'], inkA: 0.25 });
  hedge(g, 700, W + M, yOn(h2, 1200) + 34, 10, seed + 20, { haze: 0.3, hazeCol: '#e4e8d8', inkA: 0.22 });
  NREF.farm = cottageFar(g, 1560, yOn(h2, 1560) + 40, 0.42, seed + 30, { haze: 0.2 });
  NEST.farmWindow = NREF.farm.window;
  const fl = [[-M - 40, 760], [W + M + 40, 760], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]];
  brushW(g, fl, C.grass.concat(['#c4c47a']), { seed: seed + 40, count: 140, width: [12, 36], len: [60, 200], alpha: [0.12, 0.26], base: 0.5, lifts: 0.15 });
}
function nestTree(g, seed = 5200) {
  const r = rng(seed), oakCols = ['#5e7c3c', '#6a8844', '#547034', '#7c964a'];
  // inside the crown: dense shaded foliage filling both sides and the top corners, an open window of sky above the
  // nest (the far land shows low through it)
  const inWindow = (x, y) => Math.pow((x - 960) / 560, 2) + Math.pow((y - 360) / 420, 2) < 1;
  const back = [];
  for (let i = 0; i < 120 && back.length < 46; i++) { const x = r.range(-M - 60, W + M + 60), y = r.range(-MY - 60, H + MY); if (inWindow(x, y) || (Math.abs(x - 960) < 380 && y > 600)) continue; back.push([x, y, r.range(100, 150)]); }
  back.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of back.entries()) leafClump(g, cx, cy, rr, seed + 10 + i, { cols: oakCols, dark: 0.32 });
  for (let k = 0; k < 40; k++) { const [cx, cy] = r.pick(back), a = r.range(-Math.PI, Math.PI), l = r.range(60, 130); twig(g, [[cx, cy], [cx + Math.cos(a) * l * 0.5, cy + Math.sin(a) * l * 0.5 + 6], [cx + Math.cos(a) * l, cy + Math.sin(a) * l]], 4, '#3e3428', 0.8); }
  // the great limb from below and the fork, side branches reaching into the leaves
  const A = [[960, 760], [800, 560], [640, 360], [520, 120], [420, -80]], B = [[980, 760], [1150, 580], [1330, 400], [1500, 180], [1640, -60]];
  const SA = [[690, 430], [540, 440], [360, 400], [180, 420]], SB = [[1290, 450], [1440, 470], [1620, 440], [1800, 460]];
  bough(g, SA, 40, 10, seed + 4, { knots: 0 }); bough(g, SB, 38, 10, seed + 5, { knots: 0 });
  bough(g, A, 110, 40, seed + 1, { barkK: 1.2, knots: 2 }); bough(g, B, 104, 36, seed + 2, { barkK: 1.2, knots: 2 });
  bough(g, [[1060, 1160], [1020, 1000], [990, 860], [970, 740]], 230, 170, seed + 3, { barkK: 1.1, knots: 1, lichen: 2 });
  // lit clumps along the limbs and side branches, overlapping into masses (never over the sky window's middle)
  const front = [];
  for (const L of [A, B]) for (const p of L.slice(2)) for (let k = 0; k < 3; k++) front.push([p[0] + r.gauss(0, 60), p[1] - r.range(10, 70), r.range(70, 110)]);
  for (const L of [SA, SB]) for (const p of L.slice(1)) for (let k = 0; k < 2; k++) front.push([p[0] + r.gauss(0, 40), p[1] - r.range(20, 60), r.range(60, 90)]);
  for (const [x, y] of [[60, 700], [160, 860], [1820, 720], [1760, 880], [-20, 300], [1940, 300], [300, 980], [1640, 1000]]) front.push([x, y, r.range(100, 140)]);
  // a leafy spray reaching in close beside the nest on each side
  for (const sd of [-1, 1]) { const bx = 960 + sd * 390, by = 690;
    bough(g, [[960 + sd * 120, 800], [960 + sd * 260, 750], [bx, by]], 34, 12, seed + 70 + sd, { knots: 0 });
    bough(g, [[960 + sd * 250, 754], [960 + sd * 310, 790], [960 + sd * 360, 800]], 16, 7, seed + 74 + sd, { knots: 0 });
    front.push([bx, by - 10, 64], [bx + sd * 60, by + 20, 54], [960 + sd * 376, 790, 40]); }
  // two short forks rising from the limbs to cradle the nest's rim
  for (const sd of [-1, 1]) bough(g, [[960 + sd * 60, 790], [960 + sd * 150, 730], [960 + sd * 210, 692]], 30, 12, seed + 80 + sd, { knots: 0 });
  const ok = front.filter(([x, y]) => !(Math.abs(x - 960) < 300 && y > 160 && y < 650));
  ok.sort((p, q) => p[1] - q[1]);
  for (const [i, [cx, cy, rr]] of ok.entries()) leafClump(g, cx, cy, rr, seed + 40 + i, { cols: oakCols });
  NREF.front = ok;
}
// the nest: back (the inner bowl, its lining, the far rim) and front (the woven front wall over the sleeper)
function nestBack(g, seed = 5300) {
  const r = rng(seed), { x, y, rx, ry } = NEST.rim;
  const bowl = ellipse(x, y + 4, rx, ry + 6, 40);
  wash(g, bowl, { color: '#5a4430', opacity: 0.98, seed, layers: 10 });
  // soft lining: moss, wool and a few black feathers
  for (let k = 0; k < 60; k++) { const a = r() * TAU, d = Math.sqrt(r()); pool(g, x + Math.cos(a) * rx * 0.8 * d, y + 6 + Math.sin(a) * ry * 0.6 * d, r.range(10, 22), r.range(5, 9), r.pick(['#8a9a68', '#a8b080', '#e8e0d0', '#d8ccb8']), 0.6); }
  for (let k = 0; k < 4; k++) { const fx = x + r.range(-rx * 0.7, rx * 0.7), fy = y + r.range(-4, 10); leaf(g, fx, fy, 22, r.range(-0.4, 0.4) + (fx < x ? Math.PI : 0), 'rgba(40,40,56,0.85)'); }
  // the far rim: twigs woven along the back
  for (let k = 0; k < 70; k++) { const a = Math.PI + r.range(0.05, 0.95) * Math.PI, ax = x + Math.cos(a) * rx * r.range(0.85, 1.08), ay = y + Math.sin(a) * ry * r.range(0.9, 1.4), l = r.range(40, 110), aa = a + Math.PI / 2 + r.gauss(0, 0.3);
    twig(g, [[ax - Math.cos(aa) * l / 2, ay - Math.sin(aa) * l / 2], [ax, ay + r.gauss(0, 3)], [ax + Math.cos(aa) * l / 2, ay + Math.sin(aa) * l / 2]], r.range(2.2, 4), r.pick(['#6a5034', '#7a5e40', '#5a4430', '#8a7050']), 0.95); }
}
function nestFront(g, seed = 5400) {
  const r = rng(seed), { x, y, rx, ry } = NEST.rim;
  const wall = smooth([[x - rx - 8, y], [x - rx * 0.7, y + ry * 0.7], [x, y + ry + 4], [x + rx * 0.7, y + ry * 0.7], [x + rx + 8, y], [x + rx * 0.9, y + 60], [x + rx * 0.5, y + 96], [x, y + 106], [x - rx * 0.5, y + 96], [x - rx * 0.9, y + 60]]);
  wash(g, wall, { color: '#7a5e40', opacity: 0.98, seed, under: '#5a4430', layers: 12 });
  g.save(); path(g, wall); g.clip(); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(40,28,18,0.5)'; g.beginPath(); g.ellipse(x - 40, y + 100, rx * 1.1, 40, 0, 0, TAU); g.fill(); g.restore();
  // woven twigs across the wall, crossing, and stray ends poking out
  for (let k = 0; k < 140; k++) { const u = r.range(-1, 1), v = r.range(0, 1), cx = x + u * rx * (1 - v * 0.35), cy = y + ry * 0.4 + v * 80 * (1 - u * u * 0.3), l = r.range(40, 120), aa = r.gauss(0, 0.35) + (u * 0.4);
    twig(g, [[cx - Math.cos(aa) * l / 2, cy - Math.sin(aa) * l / 2], [cx, cy + r.gauss(0, 3)], [cx + Math.cos(aa) * l / 2, cy + Math.sin(aa) * l / 2]], r.range(2, 3.6), r.pick(['#6a5034', '#8a7050', '#5a4430', '#9a8060', '#4a3828']), 0.95); }
  for (let k = 0; k < 16; k++) { const sd = r() < 0.5 ? -1 : 1, sx = x + sd * rx * r.range(0.6, 1), sy = y + r.range(0, 60), l = r.range(30, 70), a = sd > 0 ? r.range(-0.6, 0.3) : Math.PI + r.range(-0.3, 0.6);
    twig(g, [[sx, sy], [sx + Math.cos(a) * l, sy + Math.sin(a) * l]], 2.4, '#6a5034'); }
  // moss and a wisp of wool on the rim
  for (let k = 0; k < 24; k++) { const a = r.range(0.05, 0.95) * Math.PI; pool(g, x + Math.cos(a) * rx * 0.96, y + Math.sin(a) * ry * 0.9, r.range(8, 16), r.range(4, 7), r.pick(['#8a9a68', '#a8b080', '#7a8c58']), 0.75); }
  pool(g, x + 120, y + 18, 26, 9, '#f4eee4', 0.85);
  ink(g, wall.slice(Math.floor(wall.length * 0.5)), { width: 1.4, alpha: 0.6, gaps: 0.8, seed: seed + 3 });
}
function nestLight(g, m) {
  if (isNight(m)) { g.save(); g.globalCompositeOperation = 'screen'; for (const [cx, cy, rr] of NREF.front) pool(g, cx + rr * 0.2, cy - rr * 0.45, rr * 0.6, rr * 0.3, '#b4c4fa', 0.2); g.restore(); return; }
  // sunset: gold on the limbs' sunward sides and on the clumps from the low sun on the right
  g.save(); g.globalCompositeOperation = 'screen';
  for (const [cx, cy, rr] of NREF.front) pool(g, cx + rr * 0.45, cy - rr * 0.1, rr * 0.6, rr * 0.5, '#ffc888', 0.3);
  pool(g, 1100, 640, 400, 200, '#ffc070', 0.22);
  g.restore();
}
const NL = {}; let NBASE = null;
export function nestLayers(mood = 'sunset') {
  const m = MD(mood === 'night' ? 'night' : 'sunset');
  if (NL[m.name]) return NL[m.name];
  if (!NBASE) NBASE = { far: tm('nest-far', () => hlayer((g) => nestFar(g))), tree: tm('nest-tree', () => hlayer((g) => { nestTree(g); nestBack(g); })), front: tm('nest-front', () => hlayer((g) => nestFront(g))) };
  const back = tm('nest-sky', () => hlayer((g) => skyFor(g, m, { hz: 660, seed: 61, moon: NEST.moon, sunX: 1500, sunY: 620, clouds: isNight(m) ? 3 : 9 })));
  const far = cloneC(NBASE.far), tree = cloneC(NBASE.tree), front = cloneC(NBASE.front);
  glazeFor(far, m, RES, 62); glazeFor(tree, m, RES, 63); glazeFor(front, m, RES, 64);
  { const g = pageG(far); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(m.haze, m.hazeK * 1.2); g.fillRect(-M, -MY, LW, LH); g.restore(); }
  { const keep = cloneC(tree); nestLight(pageG(tree), m); const g = tree.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore(); }
  const skyMask = maskOf(far, tree);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  grain(back, 0.2, 65); grain(tree, 0.2, 66); grain(front, 0.2, 67);
  return (NL[m.name] = { back: to8(back), tree: to8(tree), front: to8(front), skyMask, mood: m.name });
}
// Draws a sleeper with a soft moonlight rim on its edges that face the moon, and a glint on its highest point (the
// tucked head). Works on any rig: it reads the drawn silhouette, not the rig's parts.
function moonlitSleeper(g, draw, moon, at) {
  const cv = g.canvas, T = canvas(cv.width, cv.height), tg = T.getContext('2d'), tf = g.getTransform(), k = Math.hypot(tf.a, tf.b);
  tg.setTransform(tf); draw(tg);
  const dx = moon[0] - at.x, dy = moon[1] - at.y, dl = Math.hypot(dx, dy), ox = dx / dl * 5 * k, oy = dy / dl * 5 * k;
  const R = canvas(cv.width, cv.height), rg = R.getContext('2d');
  rg.drawImage(T, 0, 0); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(T, -ox, -oy);
  rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#9aaee8'; rg.fillRect(0, 0, R.width, R.height);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(T, 0, 0);
  g.globalCompositeOperation = 'screen'; g.filter = `blur(${(2.5 * k).toFixed(1)}px)`; g.globalAlpha = 0.6; g.drawImage(R, 0, 0); g.filter = 'none'; g.globalAlpha = 0.22; g.drawImage(R, 0, 0); g.globalAlpha = 1;
  // the glint: the highest opaque point near the spot
  const p0 = tf.transformPoint(new DOMPoint(at.x - 260, at.y - 320)), p1 = tf.transformPoint(new DOMPoint(at.x + 260, at.y + 20));
  const x0 = Math.max(0, Math.floor(p0.x)), y0 = Math.max(0, Math.floor(p0.y)), w = Math.min(cv.width, Math.ceil(p1.x)) - x0, h = Math.min(cv.height, Math.ceil(p1.y)) - y0;
  if (w > 0 && h > 0) { const d = tg.getImageData(x0, y0, w, h).data; let top = -1, sx = 0, n = 0;
    for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 200) { top = y; }
    if (top >= 0) { const yy = Math.min(h - 1, top + Math.round(3 * k)); for (let x = 0; x < w; x++) if (d[(yy * w + x) * 4 + 3] > 200) { sx += x; n++; }
      const gx = x0 + sx / n + 9 * k, gy = y0 + top + 12 * k;
      g.filter = `blur(${(3 * k).toFixed(1)}px)`; g.fillStyle = 'rgba(200,214,255,0.4)'; g.beginPath(); g.ellipse(gx, gy, 12 * k, 6 * k, -0.5, 0, TAU); g.fill();
      g.filter = `blur(${(0.8 * k).toFixed(1)}px)`; g.fillStyle = 'rgba(240,246,255,0.9)'; g.beginPath(); g.ellipse(gx + 2 * k, gy - 1 * k, 4.5 * k, 2.4 * k, -0.5, 0, TAU); g.fill(); } }
  g.restore();
}
// a few birds flying home far off at sunset (little ink ticks that flap)
export function homeBirds(g, t, n = 4, at = [600, 300], seed = 3, k = 1) {
  if (k <= 0) return;
  g.save(); g.strokeStyle = rgba(INKC, 0.6 * k); g.lineWidth = 1.6; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = at[0] - ((t * (18 + i * 2) + i * 140) % 1400) + 700, y = at[1] + i * 22 + Math.sin(t * 0.5 + i) * 10, f = Math.sin(t * 7 + i * 2) * 5;
    g.beginPath(); g.moveTo(x - 9, y - f); g.quadraticCurveTo(x - 4, y - 3, x, y); g.quadraticCurveTo(x + 4, y - 3, x + 9, y - f); g.stroke(); }
  g.restore();
}
// The nest for one frame. o: sleeper(g) (inside the nest, between its back and its woven front; at night it gets a
// moonlight rim and a glint on its highest point, off with moonRim: false), actors(g), after(g);
// starsK, starsAppear, moonK, moonPhase, ambient.
export function drawNest(g, t, c, mood = 'sunset', o = {}) {
  const L = nestLayers(mood), m = MD(L.mood === 'night' ? 'night' : 'sunset'), amb = o.ambient !== false, night = isNight(m);
  drawH(g, c, L.back);
  if (night) nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, NEST.moon, o.moonK ?? 1, o.moonPhase ?? 0.5, 46);
  cam(g, c, 1);
  if (amb && night && NREF.farm) windowGlow(g, t, NREF.farm.window[0], NREF.farm.window[1], 7, 1);
  if (amb && !night) homeBirds(g, t, 4, [900, 340], 3);
  if (amb && night) glowFlies(g, t, 10, { x0: 0, x1: 1920, y0: 760, y1: 1000 }, 31, 0.5);
  if (night) { g.save(); g.globalCompositeOperation = 'screen'; pool(g, 960, 640, 520, 260, '#7888c0', 0.4); g.restore(); }
  g.drawImage(L.tree, -M, -MY, LW, LH);
  if (o.behind) o.behind(g);
  if (night) { g.save(); g.globalCompositeOperation = 'screen'; pool(g, NEST.crow.x - 10, NEST.crow.y - 60, 230, 90, '#8494cc', 0.4); pool(g, NEST.crow.x, NEST.rim.y, 180, 30, '#a08a70', 0.35); g.restore(); }
  if (o.sleeper) { if (night && o.moonRim !== false) moonlitSleeper(g, o.sleeper, NEST.moon, NEST.crow); else o.sleeper(g); }
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (o.actors) o.actors(g);
  if (amb) { if (night) mist(g, t, 0.2, 1000); else { sunMotes(g, t, 18, { x0: 400, x1: 1600, y0: 300, y1: 800 }, 4); driftLeaves(g, t, 2, { x0: 300, x1: 1600, y0: 100, y1: 900 }, 6, 1, 'dusk'); } }
  if (o.after) o.after(g);
}

// ================================================================ THE DEN: under the roots of an old beech (2x)
// In the woods: the great grey beech in the middle, its roots arching over a snug hollow lined with soft dry leaves,
// ferns and bluebells round it, moss, toadstools, the forest behind in depth and the sky through the canopy.
export const DEN = {
  fox: { x: 968, y: 870, s: 0.52 },                    // fox3 curled asleep in the hollow (feet line), facing LEFT
  mouth: { x: 960, y: 790, rx: 290, ry: 170 },        // the hollow's opening
  walkIn: [[2040, 930], [1640, 918], [1300, 900], [1080, 884], [968, 872]],
  moon: [1500, 150],
};
const DREF = {};
function denFar(g, seed = 6100) {
  const r = rng(seed);
  // the forest in depth: hazy far trunks, a canopy across the top, the floor
  const floor = [[-M - 40, 740], [W + M + 40, 730], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]];
  wash(g, floor, { color: '#7a6a4a', opacity: 0.9, seed, layers: 10, under: true });
  for (let x = -M; x < W + M; x += r.range(150, 260)) forestTrunk(g, x, 744 + r.range(-10, 10), r.range(12, 22), seed + Math.round(x), { haze: 0.6, hazeCol: '#c8ccc0', inkA: 0.3, lean: r.gauss(0, 0.04) });
  // a soft band of hazy undergrowth between the far trunks and the clearing
  for (let x = -M; x < W + M; x += r.range(50, 90)) roundTree(g, x, 790, r.range(40, 70), seed + 400 + Math.round(x), { haze: 0.35, hazeCol: '#c8ccc0', tall: 0.6, squash: 0.7, cols: ['#5e7e44', '#56763e', '#6a8a4c'], inkA: 0.25 });
  for (const x of [80, 330, 1600, 1840]) forestTrunk(g, x + r.gauss(0, 30), 820 + r.range(0, 20), r.range(34, 50), seed + 50 + x, { haze: 0.12, hazeCol: '#c8ccc0', inkA: 0.7, lean: r.gauss(0, 0.03) });
  const canopy = []; for (let x = -M - 60; x < W + M + 60; x += r.range(70, 110)) { if (Math.abs(x - DEN.moon[0]) < 200) continue; canopy.push([x, r.range(-70, 60), r.range(110, 160)]); }
  for (const [i, [x, y, R]] of canopy.entries()) leafClump(g, x, y - 40, R, seed + 300 + i, { cols: ['#5e7e44', '#56763e', '#6a8a4c', '#7a9654'], dark: 0.3 });
  for (const [i, [x, y, R]] of canopy.entries()) if (i % 2) leafClump(g, x + 30, y + 40, R * 0.8, seed + 600 + i, { cols: ['#5e7e44', '#56763e', '#6a8a4c', '#7a9654'], dark: 0.12 });
}
function denNear(g, seed = 6200) {
  const r = rng(seed), D = DEN.mouth, bark = '#8e8c80';
  // the forest floor round the tree: leaf litter, moss, a soft path coming in from the right
  const fl = smooth([[-M - 40, 820], [600, 806], [1300, 812], [W + M + 40, 820], [W + M + 40, H + MY + 20], [-M - 40, H + MY + 20]]);
  brushW(g, fl, ['#9a7a4e', '#8a6a44', '#a8885a', '#6a8a46', '#7a9a50'], { seed, count: 260, width: [10, 34], len: [30, 120], alpha: [0.16, 0.32], base: 0.7, under: true, lifts: 0.15 });
  for (let k = 0; k < 500; k++) { const x = r.range(-M, W + M), y = r.range(820, H + MY); g.fillStyle = rgba(r.pick(['#c88a48', '#b8743a', '#d8a060', '#a86a3a', '#8a6a3a']), r.range(0.5, 0.85)); leaf(g, x, y, r.range(6, 12), r() * TAU, g.fillStyle); }
  const pth = smooth(DEN.walkIn.map(([x, y]) => [x, y + 14]), false, 6); g.save(); g.filter = 'blur(8px)'; g.strokeStyle = 'rgba(214,190,150,0.5)'; g.lineWidth = 50; g.lineCap = 'round'; path(g, pth, false); g.stroke(); g.restore();
  // the old beech: smooth grey bark, its trunk rising out of the frame and flaring into its roots at the ground
  const tr = bough(g, [[D.x, D.y + 96], [D.x - 20, 460], [D.x + 10, 180], [D.x - 10, -MY - 40]], 560, 300, seed + 2, { bark, barkK: 0.35, knots: 1, lichen: 4 });
  const flare = smooth([[D.x - D.rx * 1.5, D.y + 100], [D.x - D.rx * 1.1, D.y + 20], [D.x - 260, D.y - D.ry - 60], [D.x - 230, 520], [D.x + 230, 520], [D.x + 260, D.y - D.ry - 60], [D.x + D.rx * 1.1, D.y + 20], [D.x + D.rx * 1.5, D.y + 104], [D.x, D.y + 110]]);
  g.save(); path(g, flare); g.clip(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(60,56,50,0.22)'; g.fillRect(D.x - 600, D.y - 40, 1200, 160); g.restore();
  const roots = [
    [[D.x - 200, D.y - 40], [D.x - D.rx * 1.05, D.y + 10], [D.x - D.rx * 1.4, D.y + 80], [D.x - D.rx * 1.9, D.y + 104], [D.x - D.rx * 2.5, D.y + 112]],
    [[D.x + 200, D.y - 40], [D.x + D.rx * 1.05, D.y + 10], [D.x + D.rx * 1.4, D.y + 84], [D.x + D.rx * 1.9, D.y + 108], [D.x + D.rx * 2.5, D.y + 120]],
    [[D.x - 240, D.y - 120], [D.x - 480, D.y + 20], [D.x - 700, D.y + 70]], [[D.x + 240, D.y - 120], [D.x + 490, D.y + 30], [D.x + 720, D.y + 76]],
  ];
  roots.forEach((L, i) => bough(g, L, i < 2 ? 130 : 80, 18, seed + 10 + i, { bark, barkK: 0.5, knots: 0, lichen: 2 }));
  // the hollow cut into the root flare: dark earth inside, warmer toward the floor, rootlets hanging, a bed of leaves
  const hollow = smooth([[D.x - D.rx, D.y + 92], [D.x - D.rx * 0.96, D.y + 10], [D.x - D.rx * 0.7, D.y - D.ry * 0.8], [D.x - D.rx * 0.2, D.y - D.ry * 1.02], [D.x + D.rx * 0.3, D.y - D.ry], [D.x + D.rx * 0.78, D.y - D.ry * 0.7], [D.x + D.rx * 0.98, D.y + 16], [D.x + D.rx * 1.02, D.y + 94], [D.x, D.y + 100]]);
  wash(g, hollow, { color: '#2e2218', opacity: 1, seed: seed + 1, layers: 10 });
  g.save(); path(g, hollow); g.clip(); const hg = g.createRadialGradient(D.x, D.y + 80, 20, D.x, D.y + 40, D.rx * 1.1); hg.addColorStop(0, 'rgba(130,90,54,0.85)'); hg.addColorStop(1, 'rgba(30,20,14,0)'); g.fillStyle = hg; g.fillRect(D.x - D.rx, D.y - D.ry, D.rx * 2, D.ry * 2 + 110);
  for (let k = 0; k < 36; k++) { const x = D.x + r.range(-D.rx * 0.8, D.rx * 0.8), y = D.y - D.ry * 0.9 * Math.sqrt(1 - Math.pow((x - D.x) / D.rx, 2)); penLine(g, [[x, y - 6], [x + r.gauss(0, 6), y + r.range(20, 50)], [x + r.gauss(0, 10), y + r.range(40, 110)]], { color: '#7a5e44', w: r.range(1.4, 3), alpha: 0.75, weight: (u) => 1 - u * 0.85 }); }
  shadeEdge(g, hollow, { color: '#120c08', alpha: 0.6, width: 60, dx: 0, dy: 10 });
  g.restore();
  // the rim: bark rolling into the opening (lit on top, a dark crease), moss and ivy over it
  const rim = hollow.filter(([, y]) => y < D.y + 60);
  penLine(g, rim, { w: 3, alpha: 0.8, seed: seed + 7 });
  g.save(); g.filter = 'blur(5px)'; g.strokeStyle = 'rgba(240,236,220,0.35)'; g.lineWidth = 10; path(g, rim.map(([x, y]) => [x, y - 10]), false); g.stroke(); g.restore();
  for (let k = 0; k < 200; k++) { const p = r.pick(rim); g.fillStyle = rgba(r.pick(['#7a9a50', '#8aa860', '#6a8a46', '#9ab868']), 0.75); g.beginPath(); g.ellipse(p[0] + r.gauss(0, 14), p[1] - r.range(6, 26), r.range(3, 8), r.range(2, 5), 0, 0, TAU); g.fill(); }
  for (let k = 0; k < 260; k++) { const a = r.range(0, Math.PI), d = Math.sqrt(r()), x = D.x + Math.cos(a) * D.rx * 0.9 * d * (r() < 0.5 ? -1 : 1), y = D.y + 92 - Math.sin(a) * 40 * d;
    leaf(g, x, y, r.range(10, 16), r() * TAU, rgba(r.pick(['#d89a58', '#c8843e', '#e8b070', '#b8743a', '#e0a860']), 0.92), rgba('#8a5a2a', 0.4)); }
  for (let k = 0; k < 300; k++) { const L = r.pick(roots.slice(0, 2)), p = L[Math.floor(r() * L.length)]; g.fillStyle = rgba(r.pick(['#7a9a50', '#8aa860', '#6a8a46', '#9ab868']), 0.7); g.beginPath(); g.ellipse(p[0] + r.gauss(0, 40), p[1] - r.range(20, 50), r.range(3, 8), r.range(2, 5), 0, 0, TAU); g.fill(); }
  // ferns, bluebells and toadstools round the den
  for (const [fx, fy, L] of [[420, 900, 220], [1520, 910, 230], [260, 860, 160], [1720, 870, 170]]) fernClump(g, fx, fy, L, seed + fx, { n: 7 });
  for (let k = 0; k < 60; k++) { const bx = r() < 0.5 ? r.range(80, 600) : r.range(1320, 1860), by = r.range(860, 960); penLine(g, [[bx, by], [bx + 4, by - 40], [bx + 12, by - 56]], { color: '#5e7a44', w: 1.4, alpha: 0.85 });
    for (let q = 0; q < 4; q++) { g.fillStyle = rgba(r.pick(['#7a86d0', '#8a90d8', '#6a74c0']), 0.92); g.save(); g.translate(bx + 10 + q * 3, by - 52 + q * 9); g.rotate(0.5); g.beginPath(); g.ellipse(0, 0, 4, 6, 0, 0, TAU); g.fill(); g.restore(); } }
  for (const [mx, my, ms, red] of [[700, 916, 1.4, true], [740, 926, 1, true], [1250, 910, 1.2, false], [1280, 922, 0.9, false]]) shroom(g, mx, my, ms, seed + mx, red);
  DREF.trunk = tr.sh;
}
function denFront(g, seed = 6300) {
  const r = rng(seed), D = DEN.mouth;
  // a soft pile of leaves at the hollow's lip (over his lower edge) and ferns arching in at the frame's corners
  for (let k = 0; k < 220; k++) { const x = D.x + r.range(-D.rx * 1.1, D.rx * 1.1), y = D.y + 100 + r.range(0, 26) - 8 * Math.cos((x - D.x) / D.rx * 1.4);
    leaf(g, x, y, r.range(11, 17), r() * TAU, rgba(r.pick(['#d89a58', '#c8843e', '#e8b070', '#b8743a']), 0.95), rgba('#8a5a2a', 0.45)); }
  for (const [fx, a, sd] of [[-40, -0.9, 1], [60, -1.1, 1], [1880, -2.2, -1], [1980, -2.0, -1]]) { frond(g, fx, 1120, r.range(360, 460), a, seed + fx, { bend: sd * 0.9 }); frond(g, fx + sd * 40, 1120, r.range(280, 340), a + sd * 0.3, seed + fx + 1, { bend: sd * 0.8 }); }
}
function denLight(g, m) {
  const D = DEN.mouth;
  if (isNight(m)) {
    g.save(); g.globalCompositeOperation = 'screen'; pool(g, D.x + 160, 500, 160, 500, '#a8b8f0', 0.18); pool(g, D.x, D.y + 90, D.rx * 1.2, 60, '#a8b8e8', 0.14); g.restore();
    return;
  }
  // sunset: warm low light from the right through the trunks; gold on the beech's right side; soft shafts
  g.save(); g.globalCompositeOperation = 'screen';
  g.save(); path(g, DREF.trunk); g.clip(); pool(g, D.x + 200, 400, 120, 500, '#ffb870', 0.4); g.restore();
  pool(g, 1500, 860, 700, 120, '#ffc888', 0.3);
  g.filter = 'blur(30px)'; for (let k = 0; k < 5; k++) { const x = 1300 + k * 160; g.fillStyle = 'rgba(255,200,140,0.16)'; g.beginPath(); g.moveTo(x, -MY); g.lineTo(x + 70, -MY); g.lineTo(x - 260, 900); g.lineTo(x - 330, 900); g.fill(); }
  g.restore();
}
const DL = {}; let DBASE = null;
export function denLayers(mood = 'night') {
  const m = MD(mood === 'night' ? 'night' : 'sunset');
  if (DL[m.name]) return DL[m.name];
  if (!DBASE) DBASE = { far: tm('den-far', () => hlayer((g) => denFar(g))), near: tm('den-near', () => hlayer((g) => denNear(g))), front: tm('den-front', () => hlayer((g) => denFront(g))) };
  const back = tm('den-sky', () => hlayer((g) => skyFor(g, m, { hz: 700, seed: 71, moon: DEN.moon, sunX: 1700, sunY: 600, clouds: isNight(m) ? 2 : 6 })));
  const far = cloneC(DBASE.far), near = cloneC(DBASE.near), front = cloneC(DBASE.front);
  glazeFor(far, m, RES, 72); glazeFor(near, m, RES, 73); glazeFor(front, m, RES, 74);
  { const g = pageG(far); g.save(); g.globalCompositeOperation = 'source-atop'; const hg = g.createLinearGradient(0, 300, 0, 860); hg.addColorStop(0, rgba(m.haze, 0)); hg.addColorStop(0.7, rgba(m.haze, m.hazeK)); hg.addColorStop(1, rgba(m.haze, 0.1)); g.fillStyle = hg; g.fillRect(-M, 300, LW, 560); g.restore(); }
  { const keep = cloneC(near); denLight(pageG(near), m); const g = near.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(keep, 0, 0); g.restore(); }
  const skyMask = maskOf(far, near);
  const bg = back.getContext('2d'); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(far, 0, 0); bg.restore();
  if (isNight(m)) { const g = pageG(front); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,36,80,0.3)'; g.fillRect(-M, -MY, LW, LH); g.restore(); }
  grain(back, 0.2, 75); grain(near, 0.2, 76); grain(front, 0.2, 77);
  return (DL[m.name] = { back: to8(back), near: to8(near), front: to8(front), skyMask, mood: m.name });
}
// The den for one frame. o: sleeper(g) (in the hollow, under the leaf lip and the ferns), actors(g) (in front: walking
// in), after(g); starsK, moonK, fireflies, ambient.
export function drawDen(g, t, c, mood = 'night', o = {}) {
  const L = denLayers(mood), night = L.mood === 'night', amb = o.ambient !== false;
  drawH(g, c, L.back);
  if (night) nightSky(g, t, c, L.skyMask, o.starsK ?? 1, o.starsAppear ?? -99, DEN.moon, o.moonK ?? 1, o.moonPhase ?? 0.5, 36);
  cam(g, c, 1);
  if (amb) mist(g, t, night ? 0.32 : 0.18, 760);
  g.drawImage(L.near, -M, -MY, LW, LH);
  if (o.behind) o.behind(g);
  if (o.sleeper) o.sleeper(g);
  g.drawImage(L.front, -M, -MY, LW, LH);
  if (o.actors) o.actors(g);
  if (amb) { if (night) { glowFlies(g, t, o.fireflies ?? 12, { x0: 100, x1: 1800, y0: 420, y1: 760 }, 41, 0.9); glowFlies(g, t, 6, { x0: 1250, x1: 1900, y0: 760, y1: 980 }, 43, 0.8); }
    else { sunMotes(g, t, 26, { x0: 900, x1: 1900, y0: 200, y1: 900 }, 7); driftLeaves(g, t, 3, { x0: 200, x1: 1800, y0: 100, y1: 900 }, 8, 1, 'dusk'); } }
  if (o.after) o.after(g);
}
// the painting helpers, for the other fables' sets (tortoise-and-hare/scene.js builds on them)
export { bough, leafClump, leaf, twig, hedge, cottageFar, dock, shroom, limbTop, moonlitSleeper };
