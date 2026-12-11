// The traveller: design options (stills only). A thick brown coat, a red woolly scarf, a hat with a feather.
// A friendly, slightly round storybook character: a big head (about a third of his height), a round coat, short legs.
// FACING LEFT, feet on the ground at y = 0, about 300 units to the top of the hat (the old draft badger was ~300).
// The head is ONE form (the badger's and hedgehog's snouts are part of the head outline, never a stuck-on cone).
//   drawTraveller(g, O, st, res)   st.pose: 'walk' | 'windy' | 'sit'      drawHat(g, O, res)  (centred on the brim)
import { smooth, ellipse, fluffy, rgba, shade, tint, mix, penLine, path, pool, rng } from '../../engine/watercolor.js';
import { buttonEye } from '../../engine/characters/kit.js';
import { smileMouth } from '../../engine/characters/rig3.js';
import { baked, form, ink, limb, tube, INK } from './paint.js';

export const TRAV = {
  A: { name: 'A  "Mr Badger"', note: 'the old draft\'s kindly badger, rounder: white face with two soft black stripes, grey cheeks, little round ears poking past his hat',
    kind: 'badger', skin: '#f3eee6', hand: '#3a3330', leg: '#7d705e' },
  B: { name: 'B  "Grandpa Tom"', note: 'a round, rosy old gentleman: a button nose, a fluffy white beard (the mouth stays clear above it) and white hair tufts',
    kind: 'man', skin: '#f3cfb0', hand: '#efc4a4', leg: '#7d705e' },
  C: { name: 'C  "Mr Prickles"', note: 'a plump hedgehog: a soft tan face with a round black nose, a crown of soft brown prickles behind, tiny ears',
    kind: 'hedgehog', skin: '#ecd3ac', hand: '#d9a88e', leg: '#6f6a5a' },
};
const COAT = '#8a5a38', SCARF = '#c8463a', HAT = '#6a5844', BAND = '#c08a3c', FEATHER = '#4f8a78', BOOT = '#4e3626', SHIRT = '#f4efe4', VEST = '#6c8a58';
const r = 58, TAU = Math.PI * 2;

// ------------------------------------------------------------------ the hat (on its own, centred on the brim)
function hatRaw(g) {
  // the feather first (behind the crown), then the crown, band and brim
  const F = smooth([[24, -14], [40, -40], [62, -64], [80, -72], [72, -52], [54, -30], [34, -10]]);
  form(g, F, FEATHER, { base: '#8fbcaa', sh: 0.25, shw: 8, w: 1.6, seed: 5, paint: (gg) => { for (let k = 0; k < 6; k++) penLine(gg, [[30 + k * 8, -16 - k * 9], [40 + k * 8, -22 - k * 9]], { color: '#e8e0c8', w: 1.4, alpha: 0.6 }); } });
  penLine(g, smooth([[28, -10], [50, -40], [76, -68]], false), { color: INK, w: 1.4, alpha: 0.6 });
  const crown = smooth([[-34, 0], [-31, -30], [-16, -44], [6, -46], [26, -38], [32, 0]]);
  form(g, crown, HAT, { base: '#8a7a64', sh: 0.35, shw: 16, dx: 6, dy: 0, seed: 7, paint: (gg) => pool(gg, -12, -30, 18, 10, '#b0a088', 0.5) });
  penLine(g, smooth([[-22, -38], [-6, -30], [12, -38]], false), { color: INK, w: 1.4, alpha: 0.5 }); // the dent
  const band = smooth([[-33, -2], [-32, -14], [0, -10], [31, -14], [32, -2], [0, 2]]);
  form(g, band, BAND, { sh: 0.2, shw: 6, w: 1.6, seed: 8 });
  const brim = smooth([[-64, 2], [-50, -8], [0, -6], [52, -8], [64, 2], [40, 12], [0, 14], [-40, 12]]);
  form(g, brim, HAT, { base: '#8a7a64', sh: 0.3, shw: 10, dx: 0, dy: -4, seed: 9 });
}
export function drawHat(g, O, res = 2) { baked(g, 'hat', [-80, -90, 100, 30], res, hatRaw); }

// ------------------------------------------------------------------ heads (centred on 0, 0; facing left)
const P = (pts) => smooth(pts.map(([x, y]) => [x * r, y * r]));
const BADGER = P([[-1.3, 0.2], [-1.24, 0.02], [-0.9, -0.36], [-0.4, -0.82], [0.2, -0.96], [0.76, -0.72], [1.0, -0.16], [0.88, 0.46], [0.44, 0.82], [-0.2, 0.76], [-0.78, 0.54], [-1.16, 0.38]]);
const HOG = P([[-1.42, 0.18], [-1.3, 0.02], [-0.9, -0.3], [-0.45, -0.72], [0.1, -0.86], [0.5, -0.5], [0.62, 0.1], [0.45, 0.62], [-0.1, 0.78], [-0.7, 0.58], [-1.2, 0.36]]);
const MAN = ellipse(0, 0, r * 1.0, r * 0.98, 48);

function face(g, O, st, F) {
  // F: eye positions, nose, mouth, cheek positions (in head coords)
  const ex = st.eyes || 'open';
  for (const [x, y] of F.cheeks) pool(g, x, y, 0.26 * r, 0.17 * r, '#ec8a7a', 0.55);
  for (const [x, y] of F.eyes) {
    if (F.rim) { g.save(); g.fillStyle = 'rgba(244,238,226,0.95)'; g.beginPath(); g.ellipse(x, y, 0.2 * r, 0.2 * r, 0, 0, TAU); g.fill(); g.restore(); }
    if (ex === 'squint') { g.save(); g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 7, y - 2); g.quadraticCurveTo(x, y + 3, x + 7, y - 2); g.stroke(); g.restore(); }
    else buttonEye(g, x, y, ex === 'closed' ? 0 : 1, { R: 0.15 * r, happy: ex === 'happy' });
  }
  if (!st.scarfUp) {
    const [mx, my, mw] = F.mouth;
    if (st.mouth === 'talk') smileMouth(g, mx, my, mw, 0.7, 0.8, { deep: 9, lw: 2 });
    else if (st.mouth === 'munch') { g.save(); g.fillStyle = '#5c2622'; g.beginPath(); g.ellipse(mx, my + 2, 5, 6, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 1.6; g.stroke(); g.restore(); }
    else smileMouth(g, mx, my, mw, 0, 0.9, { lw: 2 });
  }
}
function head(g, O, st) {
  const K = O.kind;
  if (K === 'man') {
    const fx = -0.2 * r;
    // the far ear peeking at the left edge, the near ear at the right
    form(g, ellipse(-0.95 * r, 0.05 * r, 0.12 * r, 0.2 * r, 18), O.skin, { sh: 0.2, shw: 6, w: 1.6, seed: 3 });
    form(g, ellipse(0.9 * r, 0.04 * r, 0.17 * r, 0.24 * r, 18), O.skin, { sh: 0.3, shw: 8, w: 1.8, seed: 4, paint: (gg) => pool(gg, 0.9 * r, 0.04 * r, 6, 10, '#d88a7a', 0.5) });
    form(g, MAN, O.skin, { sh: 0.3, shw: 26, dx: 8, dy: 6, shCol: '#c08a70', seed: 5, paint: (gg) => pool(gg, fx - 0.2 * r, -0.4 * r, 0.5 * r, 0.3 * r, '#fff0e0', 0.6) });
    // white hair tufts at the sides under the hat
    for (const [x, y, s] of [[0.72, -0.5, 1], [-0.9, -0.42, -1]]) form(g, fluffy(x * r, y * r, 0.26 * r, 0.2 * r, 7, 0.35, 11 + s), '#f2efe8', { base: '#f8f6f0', sh: 0.2, shw: 8, shCol: '#a09a90', w: 1.6, seed: 12 + s });
    // the beard: fluffy and white, round under the chin, the mouth clear above it
    if (!st.scarfUp) form(g, fluffy(fx + 0.12 * r, 0.8 * r, 0.78 * r, 0.36 * r, 11, 0.22, 13), '#f2efe8', { base: '#f8f6f0', sh: 0.25, shw: 14, dy: 8, shCol: '#a09a90', w: 1.8, seed: 14 });
    // nose: a round button
    form(g, ellipse(fx - 0.04 * r, 0.14 * r, 0.17 * r, 0.14 * r, 20), '#e9a48c', { sh: 0.2, shw: 6, w: 1.6, seed: 15, paint: (gg) => pool(gg, fx - 0.1 * r, 0.09 * r, 4, 3, '#ffffff', 0.8) });
    face(g, O, st, { eyes: [[fx - 0.34 * r, -0.08 * r], [fx + 0.36 * r, -0.08 * r]], cheeks: [[fx - 0.52 * r, 0.24 * r], [fx + 0.56 * r, 0.24 * r]], mouth: [fx + 0.02 * r, 0.42 * r, 0.42 * r] });
    // (the nose sits on the face, above the mouth; draw it again over the cheeks)
  }
  if (K === 'badger') {
    form(g, BADGER, O.skin, { sh: 0.25, shw: 22, dx: 8, dy: 6, shCol: '#8a847c', seed: 21, fur: 40, furCol: '#a8a29a', paint: (gg) => {
      pool(gg, 0.55 * r, 0.35 * r, 0.6 * r, 0.5 * r, '#8f8a84', 0.85); // grey cheek at the back
      // the two soft black stripes: from the snout back over the eyes to the ears
      for (const [a, b, w] of [[[-1.02, -0.18], [-0.05, -1.0], 0.36], [[-0.62, -0.06], [0.72, -0.62], 0.42]])
        { const sh = tube([[a[0] * r, a[1] * r], [(a[0] + b[0]) / 2 * r, ((a[1] + b[1]) / 2 - 0.08) * r], [b[0] * r, b[1] * r]], w * 0.6 * r, w * r); gg.save(); gg.fillStyle = '#2e2a28'; gg.filter = 'blur(1.5px)'; path(gg, sh); gg.fill(); gg.restore(); }
    } });
    face(g, O, st, { rim: true, eyes: [[-0.62 * r, -0.2 * r], [0.02 * r, -0.28 * r]], cheeks: [[-0.5 * r, 0.28 * r], [0.3 * r, 0.22 * r]], mouth: [-0.82 * r, 0.5 * r, 0.36 * r] });
    form(g, ellipse(-1.22 * r, 0.12 * r, 0.16 * r, 0.12 * r, 18), '#2a2422', { base: '#2a2422', sh: 0, w: 1.4, seed: 23, paint: (gg) => pool(gg, -1.26 * r, 0.07 * r, 3, 2, '#ffffff', 0.8) });
  }
  if (K === 'hedgehog') {
    // the crown of prickles behind the face (soft, rounded points)
    const N = 30, sp = []; for (let i = 0; i < N; i++) { const a = -2.3 + (i / (N - 1)) * 3.9, rr = (i % 2 ? 1.2 : 1.02) * r; sp.push([0.3 * r + Math.cos(a) * rr * 1.05, -0.05 * r + Math.sin(a) * rr]); }
    sp.push([0.0, 0.7 * r], [-0.5 * r, 0.2 * r]);
    form(g, smooth(sp, true, 3), '#8a6a4a', { base: '#9a7a5a', sh: 0.35, shw: 20, dx: 8, dy: 6, seed: 31, paint: (gg) => { const q = rng(3); for (let k = 0; k < 40; k++) { const a = -2.3 + q() * 3.9, d = r * (0.5 + q() * 0.6); const x = 0.3 * r + Math.cos(a) * d, y = Math.sin(a) * d; penLine(gg, [[x, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 9]], { color: '#f0e0c0', w: 1.4, alpha: 0.6 }); } } });
    for (const [x, y, s] of [[0.44, -0.8, 1], [-0.52, -0.86, -1]]) form(g, ellipse(x * r, y * r, 0.17 * r, 0.15 * r, 18), '#d9b48e', { sh: 0.25, shw: 6, w: 1.6, seed: 33 + s, paint: (gg) => pool(gg, x * r, y * r + 2, 5, 4, '#c47a6a', 0.6) });
    form(g, HOG, O.skin, { sh: 0.25, shw: 20, dx: 8, dy: 6, shCol: '#a8865e', seed: 35, fur: 30, furCol: '#b8986e', paint: (gg) => pool(gg, -0.5 * r, -0.35 * r, 0.5 * r, 0.3 * r, '#fff4e0', 0.6) });
    face(g, O, st, { eyes: [[-0.78 * r, -0.18 * r], [-0.12 * r, -0.22 * r]], cheeks: [[-0.66 * r, 0.24 * r], [0.08 * r, 0.2 * r]], mouth: [-0.9 * r, 0.48 * r, 0.36 * r] });
    form(g, ellipse(-1.36 * r, 0.1 * r, 0.15 * r, 0.13 * r, 18), '#2a2422', { base: '#2a2422', sh: 0, w: 1.4, seed: 37, paint: (gg) => pool(gg, -1.4 * r, 0.05 * r, 3, 2, '#ffffff', 0.8) });
  }
}
// the bits that sit on top of the hat brim (the badger's ears poke out past it)
function overHat(g, O, hatOn = true) {
  // the hedgehog's tiny ears hide under the brim, so with his hat on they peek up beside the crown instead
  if (O.kind === 'hedgehog' && hatOn) for (const [x, y, s] of [[0.84, -0.98, 1], [-0.7, -1.02, -1]]) form(g, ellipse(x * r, y * r, 0.16 * r, 0.15 * r, 18), '#d9b48e', { sh: 0.25, shw: 6, w: 1.6, seed: 45 + s, paint: (gg) => pool(gg, x * r, y * r + 2, 5, 4, '#c47a6a', 0.6) });
  // little round ears (dark, with a pale rim) poking up beside the hat's crown, behind it: both always show
  if (O.kind === 'badger') for (const [x, y, s] of [[0.9, -1.0, 1], [-0.74, -1.04, -1]]) {
    form(g, ellipse(x * r, y * r, 0.19 * r, 0.21 * r, 20), '#3e3834', { base: '#3e3834', sh: 0, w: 1.8, seed: 41 + s });
    g.save(); g.strokeStyle = 'rgba(240,235,226,0.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x * r, y * r, 0.14 * r, 0.16 * r, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.restore();
  }
}

// ------------------------------------------------------------------ the body
const boot = (x, y, a = 0) => { const b = smooth([[-26, 0], [-22, -14], [4, -20], [16, -14], [16, 0]]); return b.map(([px, py]) => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]); };
function legs(g, O, L) { // L: [[hip, knee, ankle, bootAngle, far], ...]
  for (const [hip, knee, ank, ba, far] of L) {
    const col = far ? shade(O.leg, 0.15) : O.leg;
    limb(g, [hip, knee, ank], 30, 24, col, { seed: 50 + hip[0] });
    form(g, boot(ank[0] + 4, ank[1] + 12, ba), far ? shade(BOOT, 0.15) : BOOT, { base: '#6a4a36', sh: 0.25, shw: 8, seed: 52 + hip[0], paint: (gg) => pool(gg, ank[0] - 8, ank[1] - 2, 8, 4, '#a88a70', 0.5) });
  }
}
function hand(g, O, x, y) {
  form(g, ellipse(x, y, 11, 10, 18), O.hand, { base: O.hand, sh: 0.25, shw: 6, w: 1.8, seed: 60 + x });
}
function arm(g, O, pts, col = COAT, far = false) {
  limb(g, pts, 26, 22, far ? shade(col, 0.15) : col, { seed: 62 + pts[0][0] });
  const e = pts[pts.length - 1]; hand(g, O, e[0], e[1]);
}
const COATSH = smooth([[-56, -50], [-68, -96], [-58, -138], [-32, -164], [0, -170], [32, -164], [54, -138], [64, -96], [60, -50], [30, -40], [0, -37], [-30, -40]]);
function coat(g) {
  form(g, COATSH, COAT, { base: '#a07a5a', sh: 0.35, shw: 30, dx: 10, dy: 4, seed: 70, paint: (gg) => { pool(gg, -24, -120, 30, 40, '#b88a62', 0.45); } });
  penLine(g, smooth([[-16, -166], [-24, -110], [-20, -40]], false), { color: INK, w: 1.8, alpha: 0.7 }); // the front opening
  for (const y of [-140, -112, -84, -58]) { g.save(); g.fillStyle = '#d8b070'; g.beginPath(); g.arc(-28 + (y + 100) * (y + 100) / 900, y, 4.5, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.2; g.stroke(); g.restore(); }
  penLine(g, smooth([[14, -80], [34, -82], [36, -66]], false), { color: INK, w: 1.5, alpha: 0.5 }); // a pocket
}
function scarfRing(g, hx, hy) {
  const ring = smooth([[hx - 42, -176], [hx - 30, -190], [hx + 20, -192], [hx + 44, -180], [hx + 36, -160], [hx - 10, -156], [hx - 40, -162]]);
  form(g, ring, SCARF, { base: '#d87a6a', sh: 0.3, shw: 10, dy: 4, seed: 80, paint: (gg) => { for (let k = -4; k <= 4; k++) penLine(gg, [[hx + k * 10, -190], [hx + k * 10 + 2, -158]], { color: '#f0d8c8', w: 1.2, alpha: 0.35 }); } });
}
function scarfTail(g, pts, w = 26) {
  const sh = tube(pts, w, w * 0.9);
  form(g, sh, SCARF, { base: '#d87a6a', sh: 0.3, shw: 10, seed: 82 + pts.length, paint: (gg) => { const e = pts[pts.length - 1]; for (let k = 0; k < 3; k++) penLine(gg, [[e[0] - 14 + k * 3, e[1] - 18 + k * 8], [e[0] + 14 + k * 3, e[1] - 18 + k * 8]], { color: '#f0d8c8', w: 3, alpha: 0.5 }); } });
  const e = pts[pts.length - 1], p = pts[pts.length - 2], a = Math.atan2(e[1] - p[1], e[0] - p[0]);
  for (let k = -2; k <= 2; k++) penLine(g, [[e[0] + Math.cos(a + k * 0.25) * 10, e[1] + Math.sin(a + k * 0.25) * 10], [e[0] + Math.cos(a + k * 0.25) * 22, e[1] + Math.sin(a + k * 0.25) * 22]], { color: '#b8382e', w: 3, alpha: 0.9 }); // fringe
}

function drawRaw(g, O, st) {
  const pose = st.pose || 'walk';
  if (pose === 'sit') return drawSit(g, O, st);
  const windy = pose === 'windy';
  g.save();
  if (windy) { g.rotate(-0.1); g.translate(6, 0); }
  const H = [-6, -226];
  // prickles behind the coat collar for the hedgehog
  if (O.kind === 'hedgehog') form(g, fluffy(18, -160, 52, 30, 12, 0.4, 7), '#8a6a4a', { base: '#9a7a5a', sh: 0.3, shw: 10, seed: 90 });
  if (windy) {
    scarfTail(g, [[30, -178], [70, -186], [110, -172], [150, -184], [180, -170]], 24);   // streaming behind him like a flag
    arm(g, O, [[38, -146], [30, -112], [-6, -128]], COAT, true);                            // the far arm hugging the coat
    legs(g, O, [[[12, -56], [20, -30], [26, -12], 0, true], [[-12, -56], [-22, -32], [-30, -12], 0.1, false]]);
    coat(g); scarfRing(g, H[0], H[1]);
    g.save(); g.translate(...H); g.rotate(0.08); g.save(); g.translate(0, 0.08 * r); overHat(g, O, false); g.restore(); head(g, O, { ...st, eyes: 'squint', scarfUp: true });
    // the scarf wound round and round, right up to his nose
    const up = smooth([[-1.12 * r, 0.12 * r], [-0.6 * r, 0.06 * r], [0.2 * r, 0.12 * r], [0.95 * r, 0.12 * r], [1.0 * r, 0.75 * r], [0.2 * r, 1.0 * r], [-0.7 * r, 0.9 * r], [-1.15 * r, 0.6 * r]]);
    form(g, up, SCARF, { base: '#d87a6a', sh: 0.3, shw: 14, seed: 84, paint: (gg) => { for (let k = 0; k < 4; k++) penLine(gg, smooth([[-1.1 * r, (0.25 + k * 0.2) * r], [0, (0.33 + k * 0.2) * r], [1.0 * r, (0.25 + k * 0.2) * r]], false), { color: '#9a3028', w: 1.6, alpha: 0.5 }); } });
    // the hair / prickles tousled by the wind (no hat: it is off tumbling down the road)
    g.restore();
    arm(g, O, [[-34, -146], [-40, -110], [16, -124]], COAT);                                // the near arm clutching the coat shut
  } else {
    const p = st.phase ?? 0.25, sw = Math.sin(p * TAU);
    arm(g, O, [[38, -146], [44 - 14 * sw, -112], [40 - 26 * sw, -84]], COAT, true);
    legs(g, O, [[[12, -56], [12 + 16 * sw, -32], [14 + 30 * sw, -12], -0.15 * sw, true], [[-12, -56], [-14 - 16 * sw, -32], [-16 - 30 * sw, -12], 0.15 * sw, false]]);
    coat(g); scarfRing(g, H[0], H[1]);
    scarfTail(g, [[-30, -170], [-36, -140], [-32, -112]], 24);
    g.save(); g.translate(...H); head(g, O, { mouth: 'talk', ...st });
    overHat(g, O); g.save(); g.translate(0, -0.66 * r); g.rotate(-0.08); hatRaw(g); g.restore();
    g.restore();
    arm(g, O, [[-34, -146], [-40 + 12 * sw, -110], [-36 + 26 * sw, -82]], COAT);
  }
  g.restore();
}
// the coat, taken off and folded on the grass beside him: a folded bundle with its collar, a sleeve and buttons
function foldedCoat(g, x, y) {
  const body = smooth([[x - 46, y], [x - 50, y - 20], [x - 42, y - 34], [x + 40, y - 36], [x + 50, y - 22], [x + 48, y]]);
  form(g, body, COAT, { base: '#a07a5a', sh: 0.3, shw: 14, dx: 4, dy: -4, seed: 111, paint: (gg) => pool(gg, x - 10, y - 26, 30, 8, '#b88a62', 0.5) });
  penLine(g, smooth([[x - 48, y - 14], [x, y - 17], [x + 49, y - 14]], false), { color: INK, w: 1.4, alpha: 0.5 }); // the fold
  // the collar: two lapels in a V on top of the bundle
  const col = smooth([[x - 40, y - 33], [x - 22, y - 44], [x - 4, y - 34], [x + 14, y - 44], [x + 32, y - 33], [x + 14, y - 28], [x - 4, y - 20], [x - 22, y - 28]]);
  form(g, col, shade(COAT, 0.15), { base: '#8a6448', sh: 0.2, shw: 6, w: 1.8, seed: 112 });
  penLine(g, [[x - 4, y - 34], [x - 4, y - 20]], { color: INK, w: 1.4, alpha: 0.6 });
  // a sleeve laid across the front, with its cuff
  const sl = tube([[x + 44, y - 30], [x + 20, y - 14], [x - 18, y - 8]], 17, 15);
  form(g, sl, COAT, { base: '#a07a5a', sh: 0.3, shw: 8, seed: 113 });
  penLine(g, [[x - 12, y - 17], [x - 13, y + 1]], { color: INK, w: 1.6, alpha: 0.7 });
  for (const bx of [x + 30, x + 40]) { g.save(); g.fillStyle = '#d8b070'; g.beginPath(); g.arc(bx, y - 4 - (bx - x - 30) * 0.2, 4.2, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.2; g.stroke(); g.restore(); }
  g.save(); g.fillStyle = '#d8b070'; g.beginPath(); g.arc(x - 4, y - 14, 4.2, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.2; g.stroke(); g.restore();
}
function drawSit(g, O, st) {
  // sitting on the grass under the tree, coat off (a green waistcoat over a white shirt), knees up, one leg crossed
  // over the other, sharing an apple; his coat folded on the grass beside him
  g.save(); g.translate(142, 0); g.scale(1.25, 1.25); foldedCoat(g, 0, 0); g.restore();
  const H = [0, -186];
  if (O.kind === 'hedgehog') form(g, fluffy(30, -122, 50, 30, 12, 0.4, 7), '#8a6a4a', { base: '#9a7a5a', sh: 0.3, shw: 10, seed: 90 });
  arm(g, O, [[42, -110], [60, -70], [62, -26]], SHIRT, true);                         // the far arm, hand on the grass
  // the far leg: knee up, boot flat on the grass
  legs(g, O, [[[10, -24], [-64, -80], [-92, -14], 0, true]]);
  const torso = smooth([[-48, -18], [-56, -60], [-46, -102], [-24, -124], [10, -130], [38, -120], [56, -90], [58, -48], [48, -16], [0, -8]]);
  form(g, torso, SHIRT, { base: '#f8f4ea', sh: 0.25, shw: 18, seed: 103 });
  const vest = smooth([[-48, -18], [-56, -60], [-46, -100], [-28, -118], [-8, -84], [14, -126], [38, -118], [56, -90], [58, -48], [48, -16], [0, -8]]);
  form(g, vest, VEST, { base: '#8aa478', sh: 0.3, shw: 18, seed: 104 });
  penLine(g, smooth([[-8, -84], [-12, -50], [-10, -12]], false), { color: INK, w: 1.5, alpha: 0.6 });
  for (const y of [-72, -52, -32]) { g.save(); g.fillStyle = '#d8b070'; g.beginPath(); g.arc(-15, y, 3.8, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1; g.stroke(); g.restore(); }
  // the near leg crossed over: the thigh forward, the ankle resting on the far knee, the boot sticking out past it
  limb(g, [[-20, -26], [-50, -46], [-74, -86]], 30, 24, O.leg, { seed: 57 });
  form(g, boot(-80, -80, -0.45), BOOT, { base: '#6a4a36', sh: 0.25, shw: 8, seed: 58, paint: (gg) => pool(gg, -84, -92, 8, 4, '#a88a70', 0.5) });
  g.save(); g.translate(...H); g.rotate(-0.04); head(g, O, { mouth: 'talk', eyes: 'happy', ...st });
  overHat(g, O); g.save(); g.translate(0, -0.66 * r); g.rotate(0.06); hatRaw(g); g.restore();
  g.restore();
  // the near arm, holding out a crisp red apple to share
  arm(g, O, [[-34, -108], [-64, -112], [-90, -132]], SHIRT);
  const ax = -98, ay = -148;
  form(g, smooth([[ax - 15, ay], [ax - 12, ay - 13], [ax, ay - 15], [ax + 12, ay - 13], [ax + 15, ay], [ax + 8, ay + 14], [ax, ay + 15], [ax - 9, ay + 14]]), '#c83a30', { base: '#d8584a', sh: 0.3, shw: 8, w: 1.8, seed: 107, paint: (gg) => pool(gg, ax - 5, ay - 6, 5, 4, '#ffffff', 0.7) });
  penLine(g, [[ax, ay - 14], [ax + 2, ay - 22]], { color: '#5a3a20', w: 2.4, alpha: 0.9 });
  form(g, smooth([[ax + 2, ay - 18], [ax + 12, ay - 24], [ax + 16, ay - 18], [ax + 8, ay - 16]]), '#7f9e5a', { sh: 0, w: 1.2, seed: 108 });
  hand(g, O, -90, -134);
}
export function drawTraveller(g, O, st = {}, res = 2) {
  baked(g, 'trav' + O.kind + JSON.stringify(st), [-160, -370, 200, 20], res, (gg) => drawRaw(gg, O, st));
}
