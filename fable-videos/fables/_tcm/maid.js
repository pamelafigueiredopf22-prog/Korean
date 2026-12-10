// The maid, framing proposal: only ever seen at mouse level (a skirt hem, the apron's edge, stockinged ankles, two
// buckled shoes and a sweeping broom), never a full person: kinder to the eye than a giant face, and it keeps the
// camera down with the mice. A quick sketch for the owner to approve, not a rig.
import { wash, smooth, shadeEdge, penLine, pool, rgba, shade, tint, ellipse } from '../../engine/watercolor.js';
import { INK } from '../../engine/characters/kit.js';
import { baked } from './puppy.js';

const ink = (g, pts, o = {}) => penLine(g, pts, { closed: !o.open, color: INK, w: o.w ?? 2.4, alpha: o.a ?? 0.75, wobble: 0.4 });
function paint(g, X, Y, W, F) {
  const cx = X + 190, hem = F - 250;
  // the broom handle behind her skirt, slanting down to the right
  const h0 = [X + 120, Y - 10], h1 = [X + 360, F - 70];
  g.save(); g.lineCap = 'round';
  g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 17; g.beginPath(); g.moveTo(...h0); g.lineTo(...h1); g.stroke();
  g.strokeStyle = '#a8784a'; g.lineWidth = 13; g.stroke();
  g.strokeStyle = 'rgba(240,210,160,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(h0[0] - 3, h0[1]); g.lineTo(h1[0] - 3, h1[1]); g.stroke();
  g.restore();
  // stockings and shoes
  for (const [x, k] of [[cx - 50, 0], [cx + 40, 1]]) {
    const leg = smooth([[x - 27, hem - 20], [x + 27, hem - 20], [x + 23, F - 50], [x - 21, F - 50]]);
    wash(g, leg, { color: '#6a6476', opacity: 0.95, under: true, seed: 11 + k }); shadeEdge(g, leg, { color: '#2a2030', alpha: 0.3, width: 12, dx: 6, dy: 0 }); ink(g, leg, { w: 2 });
    const shoe = smooth([[x - 30, F - 6], [x - 28, F - 46], [x + 4, F - 56], [x + 52, F - 40], [x + 76, F - 22], [x + 72, F - 4]]);
    wash(g, shoe, { color: '#3a2e34', opacity: 0.96, under: true, seed: 13 + k });
    pool(g, x + 30, F - 36, 22, 9, '#a898a8', 0.5);
    ink(g, shoe, { w: 2.2 });
    g.strokeStyle = '#3a2e34'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 20, F - 46); g.lineTo(x + 18, F - 50); g.stroke();
    g.fillStyle = '#e0b850'; g.fillRect(x + 4, F - 56, 13, 11); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.2; g.strokeRect(x + 4, F - 56, 13, 11);
  }
  // the skirt: a soft cornflower stripe, a frilled petticoat peeping below; the white apron over the front
  const sk = smooth([[X - 20, Y - 20], [X + 330, Y - 20], [X + 372, hem - 30], [X + 340, hem], [cx, hem + 6], [X + 30, hem], [X - 20, hem - 20]]);
  const pet = []; for (let i = 0; i <= 16; i++) { const x = X + 8 + i * 22; pet.push([x, hem + (i % 2 ? 22 : 12)]); }
  const petS = smooth([[X + 4, hem - 30], [X + 362, hem - 30], ...pet.reverse()]);
  wash(g, petS, { color: '#fbf6ea', opacity: 0.97, under: true, seed: 21 }); ink(g, petS, { w: 1.6, a: 0.6 });
  wash(g, sk, { color: '#8fa6cc', opacity: 0.95, under: true, seed: 22 });
  g.save(); g.beginPath(); sk.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
  g.strokeStyle = 'rgba(250,246,234,0.6)'; g.lineWidth = 9; for (let x = X - 40; x < X + 420; x += 34) { g.beginPath(); g.moveTo(x, Y - 30); g.lineTo(x + (x - cx) * 0.18, hem + 20); g.stroke(); }
  for (let x = X; x < X + 380; x += 60) penLine(g, [[x, Y + 60], [x + (x - cx) * 0.12, hem]], { color: '#4a5a80', w: 1.4, alpha: 0.35 });
  g.restore();
  shadeEdge(g, sk, { color: '#3a4a70', alpha: 0.35, width: 40, dx: -14, dy: -16 });
  ink(g, sk, { w: 2.6 });
  const ap = smooth([[cx - 120, Y - 20], [cx + 110, Y - 20], [cx + 130, hem - 50], [cx + 104, hem - 34], [cx, hem - 28], [cx - 104, hem - 36], [cx - 134, hem - 50]]);
  wash(g, ap, { color: '#fbf6ea', opacity: 0.97, under: true, seed: 23 }); shadeEdge(g, ap, { color: '#9a8a70', alpha: 0.3, width: 18, dx: -6, dy: -8 });
  for (let i = 0; i < 18; i++) { const x = cx - 128 + i * 14.5; g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(x, hem - 40 + Math.abs(i - 9) * -0.4, 6, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 0.8; g.stroke(); }
  ink(g, ap, { w: 2 });
  const pk = smooth([[cx - 70, hem - 170], [cx - 10, hem - 170], [cx - 12, hem - 112], [cx - 40, hem - 104], [cx - 68, hem - 112]]);
  wash(g, pk, { color: '#f4ecda', opacity: 0.97, seed: 24 }); ink(g, pk, { w: 1.6, a: 0.6 });
  // the broom head on the floor, sweeping right (toward the mice), with a puff of dust
  const bx = h1[0], by = F;
  const head = smooth([[bx - 30, by - 92], [bx + 34, by - 92], [bx + 84, by - 2], [bx - 60, by - 2]]);
  wash(g, head, { color: '#e2c278', opacity: 0.97, under: true, seed: 31 });
  g.save(); g.beginPath(); head.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
  for (let i = 0; i < 22; i++) { const t = i / 21; penLine(g, [[bx - 26 + 58 * t, by - 86], [bx - 58 + 140 * t, by]], { color: '#a8803a', w: 1.2, alpha: 0.6 }); }
  g.restore(); shadeEdge(g, head, { color: '#8a6a2a', alpha: 0.3, width: 16, dx: 0, dy: -8 }); ink(g, head, { w: 2.2 });
  const band = smooth([[bx - 32, by - 96], [bx + 36, by - 96], [bx + 40, by - 76], [bx - 36, by - 76]]); wash(g, band, { color: '#b8504a', opacity: 0.97, under: true, seed: 32 }); ink(g, band, { w: 1.8 });
  for (let i = 0; i < 3; i++) pool(g, bx + 96 + i * 22, by - 14 - (i % 2) * 14, 22, 13, '#d8c8a8', 0.5);
  g.save(); g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 2.2; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(bx + 30, by - 40 - i * 4, 70 + i * 16, -0.6, 0.0); g.stroke(); }
  g.restore();
}
export function drawMaid(g, X, Y, W, F) { baked(g, 'maid', [X - 30, Y - 40, X + W + 30, F + 30], 1.5, (gg) => paint(gg, X, Y, W, F)); }
