// The Town Mouse and the Country Mouse: MICE design options (a design gate, stills only; no new rig yet).
// Both cousins are the series mice3 rig (the same picture book as mouse3 / Belling-the-Cat: button eyes on one head
// sphere, one-piece mouth, pink ears and paws, line-and-wash fur) with a new outfit each. The outfits are painted onto
// mice3's body sprites through its paintProfile / paintFront hooks, so they turn with the body; earScale / tailScale
// vary the proportions. Everything here is outfit data: whichever option the owner picks becomes an outfit preset.
//
// The series hero mouse3 (Lion and the Mouse) is soft grey-taupe with big ears and a rust-red striped scarf, so no
// option uses grey-taupe fur with red at the throat.
import { wash, smooth, shadeEdge, penLine, rgba, shade, tint, mix, path, bbox, rng, ellipse, glaze } from '../../engine/watercolor.js';
import { INK } from '../../engine/characters/kit.js';

// ---------------------------------------------------------------- fabric helpers
function gingham(g, shape, col, step = 7) {
  const b = bbox(shape);
  g.save(); path(g, shape); g.clip();
  g.fillStyle = rgba(col, 0.42);
  for (let x = b.x0 - step; x < b.x1 + step; x += step) g.fillRect(x, b.y0 - 4, step / 2, b.h + 8);
  for (let y = b.y0 - step; y < b.y1 + step; y += step) g.fillRect(b.x0 - 4, y, b.w + 8, step / 2);
  g.restore();
}
function sprigs(g, shape, cols, seed, n = 26, r = 2.1) { // tiny printed flowers
  const b = bbox(shape), R = rng(seed);
  g.save(); path(g, shape); g.clip();
  for (let i = 0; i < n; i++) {
    const x = b.x0 + R() * b.w, y = b.y0 + R() * b.h, c = cols[i % cols.length];
    g.fillStyle = rgba(c, 0.9);
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + i; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.8, 0, 7); g.fill(); }
    g.fillStyle = rgba('#e8c050', 0.95); g.beginPath(); g.arc(x, y, r * 0.6, 0, 7); g.fill();
  }
  g.restore();
}
function dots(g, shape, col, seed, n = 18, r = 1.8) {
  const b = bbox(shape), R = rng(seed);
  g.save(); path(g, shape); g.clip(); g.fillStyle = rgba(col, 0.92);
  for (let i = 0; i < n; i++) { g.beginPath(); g.arc(b.x0 + R() * b.w, b.y0 + R() * b.h, r, 0, 7); g.fill(); }
  g.restore();
}
const cloth = (g, shape, col, sd, o = {}) => {
  wash(g, shape, { color: col, opacity: o.op ?? 0.95, seed: sd, under: true });
  if (o.pattern) o.pattern(g, shape);
  shadeEdge(g, shape, { color: shade(col, 0.55), alpha: o.sa ?? 0.38, width: o.sw ?? 10, dx: o.dx ?? -4, dy: o.dy ?? -2 });
};
const ink = (g, shape, o = {}) => penLine(g, shape, { closed: o.open ? false : true, w: o.w ?? 1.4, alpha: o.a ?? 0.7, color: INK });
function button(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 0.8; g.stroke(); g.fillStyle = 'rgba(255,250,220,0.8)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, 7); g.fill(); }
function bow(g, x, y, w, col, o = {}) { // a little bow tie / ribbon bow, front-on; o.squeeze < 1 for a side view
  const k = o.squeeze ?? 1;
  g.save(); g.translate(x, y); g.scale(k, 1);
  const L = smooth([[0, 0], [-w, -w * 0.6], [-w * 1.05, 0], [-w, w * 0.6]]), R = L.map(([a, b]) => [-a, b]);
  for (const s of [L, R]) { wash(g, s, { color: col, opacity: 0.97, seed: 5, under: true, edge: 0.2 }); shadeEdge(g, s, { color: shade(col, 0.5), alpha: 0.35, width: 5, dy: -2 }); ink(g, s, { w: 1.1 }); }
  if (o.tails) for (const sx of [-1, 1]) { const t = smooth([[0, 0], [sx * w * 0.35, w * 0.9], [sx * w * 0.6, w * 1.5], [sx * w * 0.2, w * 1.4], [sx * w * 0.05, w * 0.6]]); wash(g, t, { color: col, opacity: 0.97, seed: 6, under: true }); ink(g, t, { w: 1 }); }
  const kn = ellipse(0, 0, w * 0.32, w * 0.36, 12); wash(g, kn, { color: shade(col, 0.1), opacity: 1, seed: 7, under: true }); ink(g, kn, { w: 1 });
  g.restore();
}
function pocket(g, cx, cy, w, h, col, o = {}) {
  const p = smooth([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h * 0.3], [cx, cy + h / 2], [cx - w / 2, cy + h * 0.3]]);
  if (o.berry) blackberry(g, cx + w * 0.1, cy - h / 2 + 1, o.berry); // tucked in: drawn first, the pocket covers its bottom
  if (o.barley) barley(g, cx - w * 0.15, cy - h / 2 + 4);
  wash(g, p, { color: col, opacity: 0.97, seed: 9, under: true }); shadeEdge(g, p, { color: shade(col, 0.4), alpha: 0.3, width: 4, dy: -2 });
  ink(g, p, { w: 1.1, a: 0.6 }); penLine(g, [[cx - w / 2, cy - h / 2 + 2], [cx + w / 2, cy - h / 2 + 2]], { w: 0.8, alpha: 0.4, color: INK });
}
export function blackberry(g, x, y, r = 5) {
  const R = rng(3);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? r * 0.55 : 0; g.fillStyle = mix('#3a1e3a', '#6a3a6a', R()); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, r * 0.45, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, 7); g.fill();
  g.strokeStyle = '#6a8a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y - r * 0.8); g.lineTo(x + 1, y - r * 1.4); g.stroke();
}
function barley(g, x, y) {
  g.save(); g.strokeStyle = '#b8964a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x - 2, y - 10, x - 7, y - 22); g.stroke();
  for (let k = 0; k < 6; k++) { const t = k / 6, px = x - 2 - 5 * t, py = y - 8 - 13 * t; g.fillStyle = '#e0bc68'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(px + s * 2, py, 1.8, 3, s * 0.5, 0, 7); g.fill(); } g.strokeStyle = 'rgba(160,120,50,0.7)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(px, py - 2); g.lineTo(px - 4, py - 9); g.stroke(); }
  g.restore();
}

// ---------------------------------------------------------------- body-sprite coordinates (mice3 internal space)
// PROFILE faces RIGHT: the chest is at +x (about x = 40), the back at x = -46, the shoulders y = -100, ground 0.
// FRONT: centred on x = 0, the body spans x = -45..45.
const DRESS_P = smooth([[-44, -56], [-26, -94], [22, -96], [40, -62], [45, -14], [-48, -14]]);
const DRESS_F = smooth([[-46, -14], [-40, -60], [-27, -94], [27, -94], [40, -60], [46, -14]]);
const hem = (g, y, x0, x1, col) => { for (let x = x0; x <= x1; x += 9) { g.fillStyle = rgba(col, 0.95); g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 0.6; g.stroke(); } };

// pinafore dress + apron with a pocket (country A) / a sprigged frock + bow (country B)
function frock(col, pattern, o = {}) {
  return {
    paintProfile(g, s) {
      cloth(g, DRESS_P, col, s(81), { pattern });
      if (o.apron) { const ap = smooth([[6, -86], [34, -84], [44, -40], [43, -16], [12, -16], [6, -56]]); cloth(g, ap, o.apron, s(82), { sw: 6 }); ink(g, ap, { w: 1.2, a: 0.6 }); pocket(g, 30, -40, 15, 13, o.apron, { barley: o.barley }); }
      penLine(g, [[-26, -94], [-14, -112]], { w: 5, color: col, alpha: 0.95 }); penLine(g, [[22, -96], [14, -114]], { w: 5, color: col, alpha: 0.95 }); // straps
      ink(g, DRESS_P, { w: 1.5 }); hem(g, -14, -44, 42, o.hem || '#f6eedc');
      if (o.bow) bow(g, 33, -106, 8, o.bow, { squeeze: 0.55, tails: true });
    },
    paintFront(g, s) {
      cloth(g, DRESS_F, col, s(91), { pattern, dx: 0, dy: -6, sw: 12 });
      if (o.apron) { const ap = smooth([[-19, -88], [19, -88], [22, -58], [28, -18], [-28, -18], [-21, -58]]); cloth(g, ap, o.apron, s(92), { dx: 0, dy: -4, sw: 6 }); ink(g, ap, { w: 1.2, a: 0.6 }); pocket(g, 8, -42, 17, 14, o.apron, { barley: o.barley }); }
      for (const sx of [-1, 1]) penLine(g, [[sx * 26, -94], [sx * 18, -114]], { w: 5, color: col, alpha: 0.95 });
      ink(g, DRESS_F, { w: 1.5 }); hem(g, -14, -42, 44, o.hem || '#f6eedc');
      if (o.bow) bow(g, 0, -108, 9, o.bow, { tails: true });
    },
  };
}
// a neckerchief knotted at the throat + a plain apron with a pocket (country C)
function kerchief(col, spot, apron) {
  // worn cowboy-style: a band round the neck, the point hanging down the chest, the knot at the back of the neck
  const KP = smooth([[-30, -104], [-10, -116], [20, -116], [38, -104], [40, -92], [32, -70], [22, -86], [4, -98], [-20, -94], [-32, -96]]);
  const KF = smooth([[-36, -104], [-18, -116], [18, -116], [36, -104], [22, -96], [0, -66], [-22, -96]]);
  const pat = (sd) => (gg, sh) => dots(gg, sh, spot, sd, 18, 1.6);
  return {
    paintProfile(g, s) {
      const ap = smooth([[-6, -64], [30, -66], [42, -40], [43, -16], [0, -16], [-8, -40]]); cloth(g, ap, apron, s(83), { sw: 7 }); ink(g, ap, { w: 1.2, a: 0.6 });
      penLine(g, [[-36, -62], [-6, -64]], { w: 4, color: apron, alpha: 0.95 }); pocket(g, 26, -40, 16, 13, apron, { barley: true });
      for (const [dx, dy] of [[-8, 16], [4, 14]]) { const t = smooth([[-28, -100], [-28 + dx * 0.5, -100 + dy * 0.6], [-28 + dx, -100 + dy], [-24 + dx, -98 + dy], [-24, -98]]); wash(g, t, { color: col, opacity: 1, seed: 4, under: true }); ink(g, t, { w: 1 }); }
      cloth(g, KP, col, s(84), { pattern: pat(s(85)) }); ink(g, KP);
      const knot = ellipse(-29, -101, 6, 5, 12); wash(g, knot, { color: shade(col, 0.12), opacity: 1, seed: 3, under: true }); ink(g, knot, { w: 1 });
    },
    paintFront(g, s) {
      const ap = smooth([[-24, -64], [24, -64], [30, -18], [-30, -18]]); cloth(g, ap, apron, s(93), { dx: 0, dy: -4, sw: 7 }); ink(g, ap, { w: 1.2, a: 0.6 });
      penLine(g, [[-44, -62], [44, -62]], { w: 4, color: apron, alpha: 0.95 }); pocket(g, 10, -40, 17, 14, apron, { barley: true });
      cloth(g, KF, col, s(94), { pattern: pat(s(95)), dx: 0, dy: -5 }); ink(g, KF);
    },
  };
}
// the town waistcoat: cut to two points at the front, a shirt front, buttons; extras: neck ('bow' | 'cravat'),
// a watch chain, a pocket (with a blackberry)
function waistcoat(col, o = {}) {
  const WP = smooth([[-40, -40], [-36, -94], [-8, -116], [20, -114], [36, -90], [42, -52], [40, -24], [26, -32], [10, -22], [-20, -24]]);
  const WF = smooth([[-44, -36], [-39, -96], [-16, -118], [16, -118], [39, -96], [44, -36], [30, -18], [14, -28], [0, -16], [-14, -28], [-30, -18]]);
  const trim = o.trim, btn = o.buttons || '#d8b050';
  return {
    paintProfile(g, s) {
      cloth(g, WP, col, s(86), { sa: 0.45 });
      wash(g, smooth([[18, -114], [34, -100], [40, -72], [32, -60], [22, -80]]), { color: '#f6f0e2', opacity: 0.97, seed: s(87) });
      penLine(g, [[18, -112], [14, -70], [24, -30]], { w: 1.4, alpha: 0.7, color: INK });
      if (trim) penLine(g, [[18, -112], [14, -70], [24, -30]], { w: 1.6, alpha: 0.8, color: trim });
      for (const y of [-80, -64, -48]) button(g, 19, y, 3.2, btn);
      if (o.pocket) pocket(g, 2, -50, 16, 9, shade(col, 0.08), { berry: o.berry ? 5 : 0 });
      if (o.chain) { g.save(); g.strokeStyle = '#d8b050'; g.lineWidth = 1.4; g.setLineDash([2, 1.5]); g.beginPath(); g.moveTo(19, -64); g.quadraticCurveTo(12, -50, 0, -54); g.stroke(); g.restore(); }
      ink(g, WP, { w: 1.5 });
      if (o.neck === 'bow') bow(g, 34, -108, 8, o.neckCol, { squeeze: 0.5 });
      if (o.neck === 'cravat') cravat(g, 34, -104, o.neckCol, 0.6);
    },
    paintFront(g, s) {
      cloth(g, WF, col, s(96), { dx: 0, dy: -6, sw: 12, sa: 0.45 });
      wash(g, smooth([[-12, -116], [12, -116], [6, -72], [0, -54], [-6, -72]]), { color: '#f6f0e2', opacity: 0.97, seed: s(97) });
      for (const sx of [-1, 1]) { penLine(g, [[sx * 12, -114], [sx * 3, -62], [sx * 8, -26]], { w: 1.3, alpha: 0.6, color: INK }); if (trim) penLine(g, [[sx * 12, -114], [sx * 3, -62], [sx * 8, -26]], { w: 1.6, alpha: 0.8, color: trim }); }
      for (const y of [-80, -64, -48]) button(g, -5, y, 3.2, btn);
      if (o.pocket) pocket(g, 26, -52, 15, 9, shade(col, 0.08), { berry: o.berry ? 5 : 0 });
      if (o.chain) { g.save(); g.strokeStyle = '#d8b050'; g.lineWidth = 1.4; g.setLineDash([2, 1.5]); g.beginPath(); g.moveTo(-5, -64); g.quadraticCurveTo(10, -48, 24, -57); g.stroke(); g.restore(); }
      ink(g, WF, { w: 1.5 });
      if (o.neck === 'bow') bow(g, 0, -110, 9, o.neckCol);
      if (o.neck === 'cravat') cravat(g, 0, -106, o.neckCol, 1);
    },
  };
}
function cravat(g, x, y, col, k) {
  g.save(); g.translate(x, y); g.scale(k, 1);
  const c = smooth([[-12, -8], [12, -8], [14, 4], [8, 18], [0, 24], [-8, 18], [-14, 4]]);
  wash(g, c, { color: col, opacity: 0.98, seed: 8, under: true });
  shadeEdge(g, c, { color: shade(col, 0.4), alpha: 0.4, width: 6, dy: -3 });
  for (const dx of [-5, 3]) penLine(g, [[dx, -4], [dx + 1, 16]], { w: 0.8, alpha: 0.35, color: INK });
  ink(g, c, { w: 1.1 });
  g.fillStyle = '#d8b050'; g.beginPath(); g.arc(0, 6, 2.4, 0, 7); g.fill(); // tie pin
  g.restore();
}

// ---------------------------------------------------------------- the options
export const COUNTRY = {
  A: { name: 'A  "Hazel & gingham"', note: 'warm hazel fur, a green gingham pinafore, a cream apron with a pocket', fur: '#b07a4e', belly: '#f4e4cc',
    headScale: 1.1, earScale: 1.0, tailScale: 1.0, ...frock('#6f9a5c', (g, sh) => gingham(g, sh, '#f4f0dc', 7), { apron: '#f4ecd8', hem: '#f6eedc' }) },
  B: { name: 'B  "Fawn & flowers"', note: 'soft fawn fur, round ears, a cornflower sprigged frock, a straw-yellow bow', fur: '#c8a67e', belly: '#f8ecd8',
    headScale: 1.12, earScale: 1.22, tailScale: 1.1, ...frock('#7d98c0', (g, sh) => sprigs(g, sh, ['#f6efe0', '#f2b8c0'], 11, 30, 2.0), { bow: '#e2bc5c', hem: '#f6efe0' }) },
  C: { name: 'C  "Harvest kerchief"', note: 'field-brown fur, small ears, a long tail, an ochre neckerchief, an oat apron with barley', fur: '#9a6a46', belly: '#f2dcbc',
    headScale: 1.08, earScale: 0.9, tailScale: 1.32, tailW: 1.1, ...kerchief('#d4a03e', '#fbf3e0', '#e6d8bc') },
};
export const TOWN = {
  A: { name: 'A  "Silver gentleman"', note: 'cool silver fur, a royal-blue waistcoat, brass buttons, a gold watch chain', fur: '#a6a9b4', belly: '#f4f0ea',
    headScale: 1.1, earScale: 1.0, tailScale: 1.05, ...waistcoat('#3e63a6', { chain: true, pocket: true }) },
  B: { name: 'B  "Sleek dandy"', note: 'glossy chestnut fur, a sky-blue waistcoat piped in cream, a white cravat with a pin', fur: '#8a5c3e', belly: '#f2dcc4',
    headScale: 1.1, earScale: 0.95, tailScale: 1.15, ...waistcoat('#5f86c6', { trim: '#f6eedc', neck: 'cravat', neckCol: '#fbf6ec' }) },
  C: { name: 'C  "Well-fed townsman"', note: 'smoky dark fur, plump, a deep-blue waistcoat, a cream bow tie, a blackberry in his pocket', fur: '#776a64', belly: '#efe4d8',
    headScale: 1.12, earScale: 1.05, tailScale: 1.0, bodyW: 1.16, ...waistcoat('#2f4f8c', { chain: true, pocket: true, berry: true, neck: 'bow', neckCol: '#f4ead0' }) },
};
// posture: the town mouse stands tall (chest out, nose up); the country mouse stands easy
export const POSE = { country: { lean: 0.02, headTilt: 0.02 }, town: { lean: -0.07, headTilt: 0.16, crouch: -0.12 } };
