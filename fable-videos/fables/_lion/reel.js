// The Lion and the Mouse characters' test reel (lion3 + mouse3): every action, in labelled segments on plain paper.
//   node tools/render.js _lion --video --fps 30 --blur 5 --shutter 0.4 --workers 2
// Each segment returns items: rig actors { rig, x, y, s, face, pose(q) -> state, layer, sinceK } (drawn with drawAt, so
// follow-through is on) or props { draw(g, k, t, t0) }. Items are drawn in order (so: lion 'back', mouse, lion 'front').
import { paper, clamp, lerp, ease, span, rgba, path } from '../../engine/watercolor.js';
import { makeLionRig, STRIDE as LS } from '../../engine/characters/lion3.js';
import { makeMouse3, climbOffset, hopX } from '../../engine/characters/mouse3.js';

let PAPER; const R = {};
const GROUND = 930;
const talk = (k) => clamp(0.55 * Math.max(0, Math.sin(k * 13) * 0.7 + Math.sin(k * 5.3) * 0.5) + 0.1 * Math.sin(k * 29));
const on = (q, a, b, r = 0.4) => span(q, a, a + r) * (1 - span(q, b - r, b));
function smoothDist(u) { const a = 0.22, vmax = 1 / (1 - a); if (u <= 0) return 0; if (u >= 1) return 1; if (u < a) return vmax * u * u / (2 * a); if (u > 1 - a) return 1 - vmax * (1 - u) * (1 - u) / (2 * a); return vmax * (a / 2 + (u - a)); }
export const SEGS = [];
const seg = (len, label, fn) => { const t0 = SEGS.length ? SEGS[SEGS.length - 1][1] : 0; SEGS.push([t0, t0 + len, label, fn]); };
const act = (rig, x, y, s, pose, o = {}) => ({ rig, x, y, s, pose, face: o.face || 1, sinceK: o.sinceK || 0, layer: o.layer, noShadow: o.noShadow });
const prop = (draw) => ({ draw });
const LX = 1120, S = 0.95, MS = 0.5; // the lion's place and scale; the mouse's scale (~0.5 x the lion's)
// the mouse in lion-local units -> page
const lp = (x, y = 0) => [LX + x * S, GROUND + y * S];

// ---- the net: ropes over the lion's outline (hull), knotted diamonds, and the cut gap the mouse makes
function drawNet(g, hull, cut = 0, t = 0) {
  if (!hull || hull.length < 3) return;
  g.save(); path(g, hull); g.clip();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of hull) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  g.lineCap = 'round';
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? 'rgba(196,160,108,0.95)' : 'rgba(70,48,30,0.7)'; g.lineWidth = pass ? 3.2 : 6;
    for (let d = -1; d <= 1; d += 2) for (let k = x0 - (y1 - y0); k < x1 + (y1 - y0); k += 46) {
      if (cut > 0 && k > x0 - 60 && k < x0 + 260 * cut - 60) continue; // ropes nibbled through, from the front edge
      g.beginPath(); g.moveTo(k, y1); g.lineTo(k + d * (y1 - y0) * 0.9, y0); g.stroke();
    }
  }
  g.restore();
  g.save(); g.strokeStyle = 'rgba(70,48,30,0.7)'; g.lineWidth = 7; path(g, hull); g.stroke(); g.strokeStyle = 'rgba(196,160,108,0.95)'; g.lineWidth = 3.6; path(g, hull); g.stroke(); g.restore();
}
const pf = (pose, t0) => (tt) => ({ ...pose(tt - t0), t: tt });
const lo = (x = LX, s = S, since) => ({ x, y: GROUND, scale: s, face: 1, since });

// ================================================================ THE LION
seg(4, 'Asleep under his tree: slow breathing, an ear twitch, a lazy flick of the tail', () =>
  [act(R.lion, LX, GROUND, S, () => ({ lie: 1, sleep: 1 }))]);
seg(6, 'He opens one big golden eye... then the other; awake, a kind smile, talking', () =>
  [act(R.lion, LX, GROUND, S, (q) => ({ lie: 1, sleep: 1 - span(q, 0.5, 2.6), eyeN: span(q, 0.6, 1.6), eyeF: span(q, 2.4, 3.2), smile: 0.6 + 0.4 * span(q, 3, 3.6), mouth: q > 3.8 ? talk(q) * on(q, 3.8, 5.8, 0.2) : 0, browUp: 0.4 * on(q, 0.6, 2.4, 0.4) }))]);
// the paw: lift, place it gently on the mouse (layers: lion back, mouse, lion paw), hold, lift to let her go
const PAW_X = 70, mouseX = lp(-300 - PAW_X)[0];
const pawPose = (q) => ({ lie: 1, pawLift: on(q, 0.4, 1.8, 0.5) + on(q, 5.8, 7.4, 0.5), pawReach: PAW_X * span(q, 0.6, 1.8) * (1 - span(q, 6.4, 7.6)),
  pawY: 66 * span(q, 1.2, 1.9) * (1 - span(q, 6.0, 6.6)), smile: 0.8, mouth: q > 2.4 && q < 3.8 ? talk(q) * 0.7 : 0, browUp: 0.3, headTilt: -0.08 * span(q, 0.4, 1.2), headTurn: -0.2 });
const mousePawPose = (q) => ({ squish: on(q, 1.75, 6.3, 0.25), plead: on(q, 3.9, 5.9, 0.3), thank: on(q, 6.8, 8.5, 0.3), mouth: q > 4 && q < 5.6 ? talk(q) * 0.8 : 0, squeak: on(q, 1.5, 2.2, 0.15) });
seg(9, 'He lifts a paw and very gently places it on a tiny mouse; she pleads; he lets her go; she thanks him', () => [
  act(R.lion, LX, GROUND, S, pawPose, { layer: 'back' }),
  act(R.mouse, mouseX, GROUND, S * MS, mousePawPose, { face: -1 }),
  act(R.lion, LX, GROUND, S, pawPose, { layer: 'front', noShadow: true })]);
seg(4, 'A deep, rumbly chuckle: the shoulders shake', () => [act(R.lion, LX, GROUND, S, (q) => ({ lie: 1, chuckle: on(q, 0.4, 3.7, 0.4), headTurn: -0.15 }))]);
seg(4.5, 'A big sleepy yawn, then sleepy eyes', () => [act(R.lion, LX, GROUND, S, (q) => ({ lie: 1, yawn: clamp((q - 0.4) / 2.6), sleepy: span(q, 3, 3.8) }))]);
seg(4, 'Standing up (front end first)', () => [act(R.lion, LX, GROUND, S, (q) => ({ lie: 1 - span(q, 0.4, 3.2) }))]);
seg(5.5, 'Walking: distance-driven stride, planted paws, the mane and tail trailing', (k) => {
  const D = 2.7 * LS, dist = (q) => D * smoothDist(clamp((q - 0.3) / 4.8));
  return [act(R.lion, 1550 - dist(k) * S, GROUND, S, (q) => ({ walk: dist(q) / LS, walkAmt: on(q, 0.1, 5.3, 0.6), mouth: q > 2 && q < 3.5 ? talk(q) * 0.5 : 0 }))];
});
seg(5, 'Padding softly, low and slow', (k) => {
  const D = 1.8 * LS, dist = (q) => D * smoothDist(clamp((q - 0.3) / 4.4));
  return [act(R.lion, 1450 - dist(k) * S, GROUND, S, (q) => ({ walk: dist(q) / LS, walkAmt: on(q, 0.1, 4.9, 0.6), prowl: on(q, 0.1, 4.8, 0.8) }))];
});
seg(6, 'Sitting down; a gentle roar (head up, mouth open, the mane ruffling)', () =>
  [act(R.lion, LX, GROUND, S, (q) => ({ sit: span(q, 0.3, 1.8), roar: on(q, 2.4, 5.0, 0.5) }))]);
// the net
const netPose = (q) => ({ lie: 1, struggle: on(q, 0.2, 5.6, 0.6), tired: span(q, 5.2, 6.6) });
seg(7.5, 'Caught in a net: pushing, pulling, rolling a little... then lying down, tired', (k, t, t0) => [
  act(R.lion, LX, GROUND, S, netPose),
  prop((g, kk, tt, tt0) => drawNet(g, R.lion.outlineAt(pf(netPose, tt0), tt, lo(LX, S, tt0)).all, 0, tt))]);

// ================================================================ THE MOUSE
seg(6, 'The mouse: a scurrying run (pitter-patter), then she stops short with a squeak', (k) => {
  const D = 9 * R.mouse.STRIDE, dist = (q) => D * smoothDist(clamp((q - 0.2) / 3.6));
  return [act(R.mouse, 1500 - dist(k) * 1.0, GROUND, 1.0, (q) => ({ walk: dist(q) / R.mouse.STRIDE, walkAmt: on(q, 0.05, 3.9, 0.3), scurry: on(q, 0.1, 3.8, 0.3), squeak: on(q, 3.9, 5.4, 0.2) }))];
});
seg(4, 'Waving, cheering', () => [act(R.mouse, 760, GROUND, 1.1, (q) => ({ wave: on(q, 0.3, 2.0, 0.3), cheer: on(q, 2.2, 3.9, 0.3) })),
  act(R.mouse, 1160, GROUND, 1.1, (q) => ({ cheer: on(q, 0.4, 1.9, 0.3), happy: on(q, 2.2, 3.8, 0.3), plead: on(q, 2.2, 3.8, 0.3) }), { face: -1 })]);
// running to the rescue, then nibbling the net
const tiredPose = () => ({ lie: 1, tired: 1, struggle: 0 });
seg(9, 'Running to the rescue, then nibbling through the ropes, the lion lying tired', (k) => {
  const D = 16 * R.mouse.STRIDE, dist = (q) => D * smoothDist(clamp((q - 0.2) / 2.6));
  const mx = (q) => 380 + dist(q) * S * MS;
  const items = [act(R.lion, LX, GROUND, S, (q) => ({ ...tiredPose(), eyeN: 0.4 + 0.6 * span(q, 3, 3.8), smile: 0.2 + 0.4 * span(q, 5, 7), sad: 1 - span(q, 5, 7) }))];
  items.push(prop((g, kk, tt, tt0) => drawNet(g, R.lion.outlineAt(pf(tiredPose, tt0), tt, lo(LX, S, tt0)).all, span(kk, 3.4, 8.6), tt)));
  items.push(act(R.mouse, mx(k), GROUND, S * MS, (q) => ({ walk: dist(q) / R.mouse.STRIDE, walkAmt: on(q, 0.05, 3.0, 0.3), scurry: on(q, 0.1, 2.9, 0.3), gnaw: on(q, 3.3, 8.7, 0.3) }), { face: -1 }));
  return items;
});

// ================================================================ TOGETHER
seg(5, 'Freed! He stands and shakes out his mane', () => [act(R.lion, LX, GROUND, S, (q) => ({ lie: 1 - span(q, 0.2, 2.2), shake: clamp((q - 2.6) / 1.7), happy: on(q, 4.3, 5, 0.2) }))]);
seg(5.5, 'Grateful; he nuzzles the little mouse, she waves', () => [
  act(R.lion, LX, GROUND, S, (q) => ({ lie: 1, grateful: on(q, 0.2, 2.2, 0.4), nuzzle: on(q, 2.2, 5.3, 0.6), mouth: q > 0.4 && q < 1.8 ? talk(q) * 0.6 : 0 })),
  act(R.mouse, lp(-430)[0], GROUND, S * MS, (q) => ({ thank: on(q, 0.4, 2.4, 0.3), wave: on(q, 2.8, 5.2, 0.3), happy: on(q, 2.8, 5.2, 0.3) }), { face: -1 })]);
// climbing: onto his forearm, then a hop up into the mane by his cheek
const curl = (q) => ({ lie: 1, sleep: span(q, 4.6, 6.6), blanket: span(q, 6.4, 7.6) });
seg(9, 'She climbs up his leg and into his mane; he curls up to sleep with her snuggled in, her face showing', (k, t, t0) => {
  const x0 = lp(-370)[0], arm = 52 * S, armD = 80;
  const climbU = (q) => clamp((q - 0.4) / 2.2);
  const nest = R.lion.maneNest(curl(9), lo());
  return [act(R.lion, LX, GROUND, S, curl, { layer: 'back' }),
    { draw(g, kk, tt, tt0) {
      const ms = S * MS, q = kk;
      const c = climbOffset(1, armD, arm / ms); // the rig climbs by itself; after it, the root moves by this (mirrored)
      let x = x0, y = GROUND;
      const hu = clamp((q - 3.0) / 1.0), top = [x0 - c[0] * ms, GROUND + c[1] * ms];
      const n = R.lion.maneNestAt(pf(curl, tt0), tt, lo(LX, S, tt0));
      if (q > 3.0) { x = lerp(top[0], n.x, hopX(hu)); y = lerp(top[1], n.y, hopX(hu)); }
      const pose = (qq) => (qq < 3.0 ? { climb: climbU(qq), climbHeight: arm / ms, climbDist: armD, climbEdge: 60 } : { hop: clamp((qq - 3.0) / 1.0), hopHeight: 30, snuggle: span(qq, 4.4, 6.4), happy: on(qq, 4.2, 5.2, 0.2) });
      g.save(); g.translate(x, y); g.scale(-ms, ms); R.mouse.drawAt(g, (tt2) => ({ ...pose(tt2 - tt0), t: tt2 }), tt, { since: tt0 + (q < 3.0 ? 0 : 3.0) }); g.restore();
      void nest;
    } },
    act(R.lion, LX, GROUND, S, curl, { layer: 'front', noShadow: true })];
});

export const REEL = {
  async setup() { PAPER = paper(); R.lion = makeLionRig(2); R.mouse = makeMouse3(2); },
  duration: () => SEGS[SEGS.length - 1][1],
  frame(g, t) {
    g.drawImage(PAPER, 0, 0);
    const sg = SEGS.find(([a, b]) => t >= a && t < b) || SEGS[SEGS.length - 1];
    const [t0, t1, label, fn] = sg, k = t - t0;
    g.save(); g.strokeStyle = 'rgba(90,70,50,0.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, GROUND + 2); g.lineTo(1840, GROUND + 2); g.stroke(); g.restore();
    for (const it of fn(k, t, t0)) {
      if (it.draw) { it.draw(g, k, t, t0); continue; }
      g.save(); g.translate(it.x, it.y); g.scale(it.s * it.face, it.s);
      const poseFn = (tt) => ({ ...it.pose(tt - t0), t: tt });
      if (!it.noShadow && it.layer !== 'front') it.rig.shadow(g, poseFn(t));
      it.rig.drawAt(g, poseFn, t, { since: t0 + it.sinceK, layer: it.layer });
      g.restore();
    }
    const a = span(t, t0, t0 + 0.4) * (1 - span(t, t1 - 0.3, t1));
    g.save(); g.globalAlpha = a; g.fillStyle = '#4a3a2c'; g.font = 'italic 44px Fell, serif'; g.fillText(label, 90, 100);
    g.globalAlpha = a * 0.6; g.font = 'italic 26px Fell, serif'; g.fillText(`lion & mouse characters test - ${k.toFixed(1)} s`, 92, 140); g.restore();
  },
};
