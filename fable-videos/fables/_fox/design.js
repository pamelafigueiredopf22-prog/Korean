// Fox DESIGN options (stills only): a cute storybook fox in the lion3 / mouse3 house style (big round head,
// button eyes, rosy cheeks, a tiny smile, a short soft muzzle, a chubby pear body, short legs with dark socks,
// a huge fluffy tail with a white tip). Not a rig: a painter used by design.html to compare options.
//
//   const f = makeFoxDesign(opt, res)   opt: one of OPTIONS
//   f.drawSit(g, face)                  sitting, facing LEFT, bottom at y = 0
//   f.drawHead(g, face)                 just the head, centred on its skull
//   face = { mouth 0..1, smug 0..1, happy 0..1, sleepy 0..1, tilt rad }
import { wash, pool, ellipse, smooth, bbox, sprite, drawSprite, glaze, shadeEdge, rgba, mix, lerp, clamp, path, penLine } from '../../engine/watercolor.js';
import { makeFurPart, INK, PAPER } from '../../engine/characters/kit.js';

const FUR = '#de8442', FUR_D = '#b85d2a', CREAM = '#f7ead2', SOCK = '#5e3a2a', SOCK_L = '#7a5040', SHADOW = '#8a4320', PINK = '#ec8a80', NOSE = '#3a241c';
const PAL = { fur: FUR, blooms: ['#eb9a5a', '#cc6a30', '#f0b070', '#d77a3a'], shadow: SHADOW, hatch: '#a85020' };

// A: plush toy        B: picture-book classic       C: round roly-poly
export const OPTIONS = {
  A: { name: 'A  plush toy', R: 100, mz: 0.14, eyeR: 0.125, eyeGap: 0.5, bw: 205, tw: 120, bh: 175, ear: 0.92, earW: 0.62, tail: 'wrap', bridge: false, ruff: 0.06, legW: 40 },
  B: { name: 'B  picture-book classic', R: 86, mz: 0.48, eyeR: 0.1, bw: 180, tw: 104, bh: 215, ear: 1.0, earW: 0.56, tail: 'plume', bridge: true, ruff: 0.12, legW: 34 },
  C: { name: 'C  roly-poly', R: 104, mz: 0.3, eyeR: 0.11, earRound: true, bw: 230, tw: 160, bh: 180, ear: 0.98, earW: 0.8, tail: 'curl', bridge: false, ruff: 0.16, legW: 42, round: true },
};

const S = (pts, k) => pts.map(([x, y]) => [x * k, y * k]);
// a soft limb / plume outline along a centre line with a width profile
function limb(pts, ws, seg = 6) {
  const c = smooth(pts, false, seg), n = c.length, L = [], Rr = [];
  const wAt = (t) => { const x = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(x)); return lerp(ws[i], ws[i + 1], x - i); };
  const tn = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (let i = 0; i < n; i++) { const [dx, dy] = tn(i), w = wAt(i / (n - 1)) / 2; L.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rr.push([c[i][0] + dy * w, c[i][1] - dx * w]); }
  const cap = (i, a0) => { const [dx, dy] = tn(i), w = wAt(i ? 1 : 0) / 2, o = []; for (let k = 1; k < 8; k++) { const a = a0(dx, dy) - Math.PI * k / 8; o.push([c[i][0] + Math.cos(a) * w, c[i][1] + Math.sin(a) * w]); } return o; };
  return { shape: L.concat(cap(n - 1, (dx, dy) => Math.atan2(dx, -dy)), Rr.reverse(), cap(0, (dx, dy) => Math.atan2(-dx, dy))), line: c };
}

export function makeFoxDesign(o, res = 2, seed = 7) {
  const part = makeFurPart(res, seed, PAL);
  const R = o.R;
  // ---------------------------------------------------------------- head (centre 0,0), facing left 3/4
  const rf = o.ruff;
  const HEAD = smooth(S([[0, -0.97], [0.52, -0.85], [0.88, -0.5], [1.02, 0.0], [1.0 + rf * 0.5, 0.3], [0.96 + rf, 0.5], [0.72, 0.76],
    [0.38, 0.92], [0.0, 0.97], [-0.38, 0.92], [-0.72, 0.76], [-0.92 - rf * 0.6, 0.46], [-1.0, 0.2], [-0.98, 0.0], [-0.86, -0.5], [-0.5, -0.86]], R), true, 6);
  // muzzle: a short soft wedge forward and a little down; nose at its tip
  const nx = -(0.72 + o.mz) * R, ny = 0.2 * R;
  const MUZ = smooth([[-0.48 * R, -0.04 * R], [lerp(-0.48 * R, nx, 0.55), 0.02 * R], [nx - 0.06 * R, ny - 0.07 * R], [nx - 0.1 * R, ny + 0.04 * R], [nx - 0.02 * R, ny + 0.16 * R],
    [lerp(nx, -0.5 * R, 0.5), 0.47 * R], [-0.42 * R, 0.55 * R], [-0.3 * R, 0.3 * R]], true, 6);
  // the cream face: cheeks and chin as one smooth shape (like the lion's muzzle patch)
  const MASK = smooth(S([[-1.1, 0.2], [-0.8, 0.07], [-0.55, 0.09], [-0.36, 0.24], [-0.16, 0.15], [0.1, 0.1], [0.42, 0.16], [0.76, 0.3], [1.15, 0.48], [0.9, 0.88], [0.3, 1.08], [-0.4, 1.08], [-1.0, 0.78]], R), true, 6);
  const EAR = smooth((o.earRound ? [[-0.5, 0.05], [-0.46, -0.4], [-0.3, -0.8], [-0.1, -1], [0.1, -1], [0.3, -0.8], [0.46, -0.4], [0.5, 0.05], [0, 0.15]]
    : [[-0.5, 0.05], [-0.42, -0.4], [-0.2, -0.82], [0, -1], [0.2, -0.82], [0.42, -0.4], [0.5, 0.05], [0, 0.15]]).map(([x, y]) => [x * o.earW * R, y * o.ear * R]), true, 5);
  const EAR_IN = smooth([[-0.3, 0.0], [-0.24, -0.38], [-0.08, -0.72], [0.08, -0.72], [0.24, -0.38], [0.3, 0.0]].map(([x, y]) => [x * o.earW * R, y * o.ear * R]), true, 4);
  const earSpr = (far) => sprite(bbox(EAR), res, (g) => {
    const col = far ? mix(FUR, SHADOW, 0.2) : FUR;
    wash(g, EAR, { color: col, opacity: 0.95, under: PAPER, seed: seed + (far ? 3 : 2) });
    wash(g, EAR_IN, { color: far ? mix(CREAM, FUR, 0.3) : '#f4dcc0', opacity: 0.9, seed: seed + 4, edge: 0.1 });
    g.save(); path(g, EAR); g.clip(); // dark tips
    wash(g, smooth([[-R, -o.ear * R * 0.62], [R, -o.ear * R * 0.7], [R, -2 * R], [-R, -2 * R]]), { color: SOCK, opacity: 0.9, seed: seed + 5, edge: 0 });
    g.restore();
    shadeEdge(g, EAR, { color: SHADOW, alpha: 0.3, width: 10, dy: 6 });
    penLine(g, EAR.slice(0, Math.floor(EAR.length * 0.8)), { w: 2.0, alpha: 0.75, seed: seed + 6 });
  }, { granulate: false });
  const earN = earSpr(false), earF = earSpr(true);
  const head = part(HEAD, { sd: 20, fur: 70, furLen: 6, hatch: 60, hlen: 7, shadeW: 22, sdy: -8,
    paint: (g) => {
      glaze(g, HEAD, -0.1 * R, -0.55 * R, 0.6 * R, 0.3 * R, '#f0a868', 0.5);
      g.save(); path(g, HEAD); g.clip();
      wash(g, MASK, { color: CREAM, opacity: 1, under: CREAM, seed: seed + 21, edge: 0.15, bleed: 0.03 });
      g.restore();
    } });
  const muz = part(MUZ, { sd: 30, color: CREAM, op: 1, reserves: 0, blooms: ['#fbf2e2', '#efdcc0'], fur: 0, hatch: 0, shadeW: 8, shadeA: 0.08, sdy: 4,
    paint: (g) => { if (o.bridge) { // a soft orange bridge down the top of the muzzle
      g.save(); path(g, MUZ); g.clip();
      wash(g, smooth([[-0.5 * R, -0.2 * R], [-0.3 * R, 0.06 * R], [lerp(-0.4 * R, nx, 0.6), 0.1 * R], [nx + 0.05 * R, ny - 0.04 * R], [nx - 0.2 * R, ny - 0.3 * R]]), { color: FUR, opacity: 0.9, seed: seed + 31, edge: 0 });
      g.restore(); } },
    penPts: MUZ.slice(Math.floor(MUZ.length * 0.1), Math.floor(MUZ.length * 0.62)) });

  function eye(g, x, y, r, f) {
    g.save(); g.lineCap = 'round';
    const sleepy = clamp(f.sleepy || 0), happy = clamp(f.happy || 0), smug = clamp(f.smug || 0);
    if (sleepy > 0.5) { // shut, a soft downward curve with two tiny lashes
      g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.4; g.beginPath(); g.arc(x, y - r * 0.7, r * 1.25, Math.PI * 0.22, Math.PI * 0.78); g.stroke();
    } else if (happy > 0.5) {
      g.strokeStyle = rgba(INK, 0.9); g.lineWidth = 2.6; g.beginPath(); g.arc(x, y + r * 0.8, r * 1.25, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
    } else {
      // smug: content, smiling half-closed eyes (the cheek pushes up into a soft crescent), glancing sideways toward the muzzle
      const lid = smug * 0.06, cheek = smug * 0.34, dx = -smug * r * 0.3;
      g.save(); g.beginPath(); g.rect(x - 2 * r, y - r + 2 * r * lid, 4 * r, 4 * r);
      if (cheek > 0) { g.moveTo(x - 2 * r, y + 2 * r); g.lineTo(x - 2 * r, y + r * (1.3 - 1.6 * cheek)); g.quadraticCurveTo(x, y - r * (1.6 * cheek - 0.2), x + 2 * r, y + r * (1.3 - 1.6 * cheek)); g.lineTo(x + 2 * r, y + 2 * r); g.closePath(); }
      g.clip('evenodd');
      const ig = g.createRadialGradient(x + dx - 2, y - 2, 1, x + dx, y, r); ig.addColorStop(0, '#5a3a26'); ig.addColorStop(0.55, '#24160f'); ig.addColorStop(1, '#120a06');
      g.fillStyle = ig; g.beginPath(); g.ellipse(x + dx, y, r, r * 1.08, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(x + dx - r * 0.3, y - r * 0.35 + r * lid * 0.9, Math.max(1.6, r * 0.3), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x + dx + r * 0.35, y + r * 0.4, Math.max(0.8, r * 0.12), 0, 7); g.fill();
      g.restore();
      if (false) { g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - r * 1.2, y + r * (1.05 - 1.6 * cheek) + r * 0.25); g.quadraticCurveTo(x, y - r * (1.6 * cheek - 0.2) * 0.5 - r * 0.05, x + r * 1.2, y + r * (1.05 - 1.6 * cheek) + r * 0.25); g.stroke(); }
    }
    g.restore();
  }
  function features(g, f) {
    const er = (o.eyeR || 0.105) * R, ey = -0.1 * R, gap = (o.eyeGap || 0.54) * R;
    // rosy cheeks
    pool(g, 0.18 * R, 0.3 * R, 0.24 * R, 0.15 * R, PINK, 0.5);
    pool(g, -0.66 * R, 0.24 * R, 0.13 * R, 0.1 * R, PINK, 0.3);
    eye(g, -0.06 * R - gap, ey - 0.02 * R, er * 0.88, f);
    eye(g, -0.06 * R, ey, er, f);
    // the button nose
    g.save(); g.translate(nx, ny - 0.02 * R); const k = R / 100;
    g.fillStyle = NOSE; g.beginPath(); g.moveTo(-11 * k, -7 * k); g.bezierCurveTo(-10 * k, -13 * k, 11 * k, -13 * k, 12 * k, -6 * k); g.quadraticCurveTo(8 * k, 5 * k, 0, 7 * k); g.quadraticCurveTo(-9 * k, 4 * k, -11 * k, -7 * k); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-2 * k, -8 * k, 4 * k, 2 * k, -0.1, 0, 7); g.fill();
    g.restore();
    // the mouth: a tiny curved smile; talking: a small soft dark oval
    const m = clamp(f.mouth || 0), sm = 0.6 + 0.4 * clamp((f.smug || 0) + (f.happy || 0)), mx = nx + 0.1 * R, my = ny + 0.16 * R;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgba(INK, 0.8); g.lineWidth = 2.1;
    g.beginPath(); g.moveTo(nx + 0.01 * R, ny + 0.06 * R); g.lineTo(mx, my); g.stroke();
    if (m > 0.05) {
      const w = 0.1 * R, h = 0.03 * R + 0.1 * R * m;
      g.fillStyle = '#5c2622'; g.beginPath(); g.ellipse(mx + 0.06 * R, my + h * 0.75, w, h, 0.1, 0, 7); g.fill();
      g.save(); g.clip(); g.fillStyle = '#d8857c'; g.beginPath(); g.ellipse(mx + 0.07 * R, my + h * 1.6, w * 0.7, h * 0.55, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.4; g.beginPath(); g.ellipse(mx + 0.06 * R, my + h * 0.75, w, h, 0.1, 0, 7); g.stroke();
    } else {
      g.beginPath(); g.moveTo(mx - 0.09 * R, my - 0.03 * R * sm); g.quadraticCurveTo(mx - 0.05 * R, my + 0.05 * R, mx, my);
      g.quadraticCurveTo(mx + 0.13 * R, my + 0.1 * R * sm, mx + 0.26 * R, my - 0.04 * R - 0.06 * R * sm); g.stroke();
    }
    g.restore();
    // whisker dots
    g.fillStyle = rgba(INK, 0.35); for (const [dx, dy] of [[0.1, 0.02], [0.2, -0.01], [0.17, 0.07]]) { g.beginPath(); g.arc(nx + dx * R, ny + dy * R, 1.5, 0, 7); g.fill(); }
  }
  function drawHead(g, f = {}) {
    g.save(); g.rotate(f.tilt || 0);
    const droop = clamp(f.sleepy || 0) * 0.18;
    const earAt = (spr, x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); drawSprite(g, spr); g.restore(); };
    earAt(earF, -0.42 * R, -0.66 * R, -0.42 - droop);
    earAt(earN, 0.38 * R, -0.7 * R, 0.32 + droop);
    drawSprite(g, head); drawSprite(g, muz);
    features(g, f);
    g.restore();
  }

  // ---------------------------------------------------------------- body (sitting, facing left, bottom y = 0)
  const bw = o.bw, tw = o.tw, bh = o.bh;
  const BODY = smooth([[-bw * 0.42, -4], [-bw * 0.5, -bh * 0.22], [-bw * 0.42, -bh * 0.55], [-tw * 0.55, -bh * 0.86], [-tw * 0.2, -bh * 1.0],
    [tw * 0.35, -bh * 0.96], [tw * 0.55, -bh * 0.72], [bw * 0.48, -bh * 0.4], [bw * 0.52, -bh * 0.12], [bw * 0.4, -2], [0, 4]], true, 6);
  const HAUNCH = ellipse(bw * 0.16, -bh * 0.3, bw * 0.34, bh * 0.32, 30, -0.2);
  const BIB = smooth([[-tw * 0.62, -bh * 0.95], [-tw * 0.1, -bh * 0.98], [-bw * 0.05, -bh * 0.62], [-bw * 0.14, -bh * 0.3], [-bw * 0.3, -bh * 0.22], [-bw * 0.46, -bh * 0.45], [-bw * 0.43, -bh * 0.75]], true, 6);
  const LW = o.legW, legH = bh * 0.58;
  const leg = (x) => smooth([[x - LW / 2, -legH], [x + LW / 2, -legH], [x + LW / 2 + 2, -8], [x + LW * 0.6, 4], [x - LW * 0.75, 6], [x - LW * 0.7, -6], [x - LW / 2 - 1, -12]], true, 5);
  const fx1 = -bw * 0.3, fx2 = -bw * 0.06;
  const legPart = (x, far) => part(leg(x), { sd: far ? 50 : 40, penPts: leg(x).slice(4, -3), color: far ? mix(FUR, SHADOW, 0.25) : FUR, fur: 0, hatch: 30, shadeW: 12, sdy: 0, sdx: far ? 0 : 6,
    paint: (g) => { g.save(); path(g, leg(x)); g.clip(); // dark socks, fading softly up into the orange
      const sc = far ? '#4a2c20' : SOCK, gr = g.createLinearGradient(0, -legH * 0.62, 0, -legH * 0.3);
      gr.addColorStop(0, rgba(sc, 0)); gr.addColorStop(0.6, rgba(sc, 0.75)); gr.addColorStop(1, rgba(sc, 0.92));
      g.fillStyle = gr; g.fillRect(x - 80, -legH, 160, legH + 30);
      glaze(g, leg(x), x - 4, -10, LW * 0.32, 6, SOCK_L, 0.7); g.restore();
      for (const dx of [-0.18, 0.12]) penLine(g, [[x + dx * LW, 5], [x + dx * LW + 1, -4]], { w: 1.3, alpha: 0.5 }); } });
  const legN = legPart(fx1, false), legF = legPart(fx2, true);
  const HFOOT = smooth([[-bw * 0.1, -2], [-bw * 0.12, -16], [-bw * 0.02, -26], [bw * 0.14, -22], [bw * 0.2, -8], [bw * 0.14, 3], [-bw * 0.02, 4]], true, 5);
  const hfoot = part(HFOOT, { sd: 60, color: SOCK, op: 1, reserves: 0, blooms: [SOCK_L, '#4a2c20'], fur: 0, hatch: 0, shadeW: 8, shadeA: 0.3, sdy: -4,
    paint: (g) => { g.fillStyle = rgba(SOCK, 0.6); path(g, HFOOT); g.fill(); glaze(g, HFOOT, 0, -16, bw * 0.08, 5, SOCK_L, 0.7);
      for (const dx of [-0.07, -0.01]) penLine(g, [[bw * dx, 3], [bw * dx + 1, -6]], { w: 1.2, alpha: 0.45 }); } });
  const body = part(BODY, { sd: 70, fur: 90, furLen: 7, hatch: 160, shadeW: 28, sdy: -10,
    paint: (g) => { glaze(g, BODY, -tw * 0.1, -bh * 0.8, tw * 0.5, bh * 0.2, '#f0a868', 0.4);
      g.save(); path(g, BODY); g.clip(); wash(g, BIB, { color: CREAM, opacity: 1, under: CREAM, seed: seed + 71, edge: 0.12 }); g.restore(); } });
  const haunch = part(HAUNCH, { sd: 80, fur: 0, hatch: 60, shadeW: 22, sdx: -8, sdy: -6, penPts: HAUNCH.slice(2, 22), phase: 1.2 });

  // ---- the tail: huge and fluffy, a white tip
  let TL, tailFront = false;
  if (o.tail === 'wrap') { // curls round from behind, along the ground in front of the paws
    TL = limb([[bw * 0.16, -bh * 0.3], [bw * 0.58, -bh * 0.12], [bw * 0.55, 6], [bw * 0.1, 10], [-bw * 0.35, 4], [-bw * 0.72, -16]], [44, 92, 104, 104, 96, 82, 40]); tailFront = true;
  } else if (o.tail === 'plume') { // sweeping up behind in a big S
    TL = limb([[bw * 0.32, -bh * 0.12], [bw * 0.72, -bh * 0.2], [bw * 0.86, -bh * 0.6], [bw * 0.7, -bh * 1.05], [bw * 0.5, -bh * 1.3]], [46, 92, 116, 118, 96, 44]);
  } else { // a big round curl behind, tip forward over the top
    TL = limb([[bw * 0.3, -bh * 0.08], [bw * 0.72, -bh * 0.04], [bw * 0.95, -bh * 0.38], [bw * 0.9, -bh * 0.8], [bw * 0.66, -bh * 1.04]], [50, 104, 128, 124, 100, 46]);
  }
  const tipC = TL.line[TL.line.length - 1], tipP = TL.line[Math.floor(TL.line.length * 0.7)];
  const tail = part(TL.shape, { sd: 90, fur: 160, furLen: 11, hatch: 200, hlen: 10, shadeW: 30, sdy: -12,
    dir: () => Math.atan2(tipC[1] - tipP[1], tipC[0] - tipP[0]),
    paint: (g) => { g.save(); path(g, TL.shape); g.clip();
      const ax = tipC[0] - tipP[0], ay = tipC[1] - tipP[1], d = Math.hypot(ax, ay), ux = ax / d, uy = ay / d;
      const cx = tipC[0] - ux * 30, cy = tipC[1] - uy * 30;
      // a white tip: everything past a soft wavy line across the tail
      const n0 = [-uy, ux], pts = [];
      for (let k = -6; k <= 6; k++) { const s = k / 6 * 90; pts.push([cx + n0[0] * s + ux * 8 * Math.sin(k * 1.7), cy + n0[1] * s + uy * 8 * Math.sin(k * 1.7)]); }
      pts.push([cx + n0[0] * 90 + ux * 160, cy + n0[1] * 90 + uy * 160], [cx - n0[0] * 90 + ux * 160, cy - n0[1] * 90 + uy * 160]);
      wash(g, smooth(pts.slice(0, 13).concat([pts[14], pts[13]]), true, 3), { color: CREAM, opacity: 1, under: CREAM, seed: seed + 91, edge: 0.1 });
      g.restore(); } });

  const headPos = [o.round ? -bw * 0.08 : -bw * 0.12, -bh - R * (o.round ? 0.62 : 0.68)];
  function drawSit(g, f = {}) {
    if (!tailFront) { drawSprite(g, tail); drawSprite(g, legF); }
    drawSprite(g, body);
    if (tailFront) { drawSprite(g, tail); drawSprite(g, haunch); drawSprite(g, legF); } // the wrapped tail comes round in front; the paws rest on it
    else { drawSprite(g, haunch); drawSprite(g, hfoot); }
    drawSprite(g, legN);
    g.save(); g.translate(...headPos); drawHead(g, f); g.restore();
  }
  function shadow(g) { pool(g, bw * 0.08, 2, bw * 0.85, 22, '#5a3a24', 0.32); }
  return { drawSit, drawHead, shadow, height: bh + R * 1.65, R, headPos };
}
