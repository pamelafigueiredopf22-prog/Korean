// mouse3: the little field mouse of "The Lion and the Mouse" (mouse.js' approved look: soft grey fur, a pale tummy,
// big pink ears, a rust-red scarf) as a variant of the mice3 rig (makeMouseRig): idle life, button eyes, one-piece
// mouth, a real front view for turning, gestures, a tail chain, planted feet, follow-through. This module only adds
// the outfit and the story's actions, expressed as weights that it expands into mice3's own parameters, plus two
// things mice3 does not draw: little front teeth while she gnaws, and the squash while she is held under a paw.
//
// FACING (as mice3): facing LEFT, feet at y = 0, about 205 units tall (bigger head). Mirror with scale(-1, 1).
// Next to lion3, draw her at ~0.5 x the lion's scale.
//
//   const m = makeMouse3(res, seed)
//   m.draw(g, st) / m.drawAt(g, poseFn, t, o)      as mice3 (o.since for follow-through)
//   m.STRIDE, m.feetAt / pawsAt / mouthAt / headAt (poseFn, t, o), m.shadow(g, st, height)  (all as mice3)
//   climbOffset(u, dist, height), hopX(u), walkRest(p)  re-exported from mice3
//
// ---- state: everything mice3 takes (walk, walkAmt, scurry, hop, climb, sit, sleep, wave, cheer, mouth, happy, ...),
//      plus these weights (0..1):
//   squeak     stop short with a squeak: wide eyes, ears up, a little "eek" mouth, paws up
//   squish     held under a paw: squashed flat (but still round and cute), wriggling, ears down, looking up at us
//   plead      paws together under the chin, big worried eyes, head tilted: "please"
//   thank      paws together, eyes smiling, nodding: "thank you"
//   gnaw       nibbling a rope: paws up holding it at the mouth, teeth gnawing fast (gnawPhase cycles, default t * 5)
//   snuggle    curled asleep with the face showing (sleep, but the head turned out toward us)
import { makeMouseRig, STRIDE as MS, climbOffset, hopX, walkRest } from './mice3.js';
import { clamp, lerp, rgba } from '../watercolor.js';
import { INK } from './kit.js';
import { TAU } from './rig3.js';
export { climbOffset, hopX, walkRest };

export const MOUSE3_OUTFIT = { fur: '#a99a8e', belly: '#f1e3cf', scarf: '#b4503a', scarfStripe: '#efcfa6', headScale: 1.16, bodyW: 1.08, size: 1 };

export function expandMouse(st) {
  const s = { ...st }, t = st.t || 0, add = (k, v) => { s[k] = (s[k] ?? 0) + v; }, max = (k, v) => { s[k] = Math.max(s[k] ?? 0, v); };
  const sq = clamp(st.squeak || 0), sh = clamp(st.squish || 0), pl = clamp(st.plead || 0), th = clamp(st.thank || 0), gn = clamp(st.gnaw || 0), sn = clamp(st.snuggle || 0);
  if (sq > 0) { max('eyeBig', sq); max('browUp', sq); max('mouth', 0.5 * sq); add('headTilt', 0.16 * sq); add('earsBack', -0.3 * sq); max('shrug', 0.6 * sq); add('crouch', -0.2 * sq); s.smile = lerp(s.smile ?? 0.55, 0.15, sq); }
  if (sh > 0) { const w = Math.sin(t * TAU * 1.7), w2 = Math.sin(t * TAU * 2.6 + 1);
    max('crouch', 0.7 * sh); add('lean', 0.1 * sh * w); add('headTurn', 0.35 * sh); add('headTilt', sh * (0.1 + 0.08 * w2)); max('earsBack', 0.8 * sh);
    max('eyeBig', 0.5 * sh); max('sad', 0.6 * sh); max('shy', 0.6 * sh); add('tailCurl', 0.8 * sh * w2); add('tailLift', 0.15 * sh * w); s.life = (s.life ?? 1) * (1 - sh); }
  if (pl > 0) { max('shy', pl); max('sad', pl); max('eyeBig', 0.7 * pl); max('browUp', 0.4 * pl); add('headTilt', 0.14 * pl); add('headTurn', 0.2 * pl); add('earsBack', 0.3 * pl); }
  if (th > 0) { max('shy', 0.8 * th); max('happy', th); max('nod', 0.7 * th); s.smile = lerp(s.smile ?? 0.55, 1, th); add('headTurn', 0.15 * th); }
  if (gn > 0) { const ph = st.gnawPhase ?? t * 5, b = Math.abs(Math.sin(ph * Math.PI));
    max('shy', gn); max('mouth', gn * (0.12 + 0.3 * b)); add('headTilt', gn * (0.06 + 0.05 * Math.sin(ph * Math.PI * 2))); add('headX', 3 * gn * b); s.eye = (s.eye ?? 1) * (1 - 0.25 * gn); add('earsBack', 0.2 * gn); s.smile = lerp(s.smile ?? 0.55, 0.35, gn); }
  if (sn > 0) { max('sleep', sn); add('headTurn', 0.4 * sn); add('headTilt', 0.18 * sn); s.smile = lerp(s.smile ?? 0.55, 0.8, sn); }
  return s;
}

export function makeMouse3(res = 2, seed = 52) {
  const m = makeMouseRig(res, seed, MOUSE3_OUTFIT);
  const X = (poseFn) => (tt) => expandMouse(poseFn(tt));
  // two little front teeth under the top lip while she gnaws (caller-local space: facing left)
  function teeth(g, pf, t, o) {
    const st = pf(t), gn = clamp(st.gnaw || 0); if (gn < 0.05) return;
    const mq = m.mouthAt(pf, t, o), hq = m.headAt(pf, t, o), a = Math.atan2(mq.y - hq.y, -(mq.x - hq.x)) - 0.75;
    const open = clamp(st.mouth || 0);
    g.save(); g.translate(mq.x, mq.y - 1); g.rotate(-a * 0.6); g.globalAlpha *= clamp(gn * 2) * clamp(open * 4);
    g.fillStyle = '#fbf6ea'; g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 0.9;
    for (const dx of [-3.4, 0.4]) { g.beginPath(); g.roundRect(dx, -1, 3.4, 5 + 3 * open, 1.2); g.fill(); g.stroke(); }
    g.restore();
  }
  const squash = (g, st) => { const k = clamp(st.squish || 0); if (k > 0) { const w = Math.sin((st.t || 0) * TAU * 1.7); g.scale(1 + 0.22 * k + 0.03 * k * w, 1 - 0.34 * k - 0.03 * k * w); } };
  return {
    ...m,
    draw(g, st = {}) { const e = expandMouse(st); g.save(); squash(g, e); m.draw(g, e); teeth(g, () => e, e.t || 0); g.restore(); },
    drawAt(g, poseFn, t, o = {}) { const pf = X(poseFn), e = pf(t); g.save(); squash(g, e); m.drawAt(g, pf, t, o); teeth(g, pf, t, { since: o.since }); g.restore(); },
    feetAt: (poseFn, t, o) => m.feetAt(X(poseFn), t, o),
    pawsAt: (poseFn, t, o) => m.pawsAt(X(poseFn), t, o),
    mouthAt: (poseFn, t, o) => m.mouthAt(X(poseFn), t, o),
    headAt: (poseFn, t, o) => m.headAt(X(poseFn), t, o),
    shadow: (g, st = {}, h) => m.shadow(g, expandMouse(st), h),
    STRIDE: m.STRIDE ?? MS,
  };
}
