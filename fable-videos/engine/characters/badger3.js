// badger3: Mr Badger, the traveller of "The North Wind and the Sun", in the owner's approved design (fables/_nws/
// traveller.js, option A "Mr Badger"): a round, kindly badger in a thick brown coat with brass buttons, a red woolly
// scarf, a brown felt hat with a green feather, grey trousers and brown boots. White face, two soft black stripes from
// beside the nose (either side of a white centre stripe that runs up over the crown) up and back over the eyes to the
// little round dark ears (both always show past the hat), white cheeks, dark button eyes set IN the black stripes (a
// highlight, no white ring), a black nose, rosy cheeks. Under the coat: a green waistcoat and white
// shirt sleeves.
//
// Built like puppy3 / cousins3: ONE 3D MODEL seen at a yaw. The HEAD is the projected UNION of a few spheres (cranium,
// back of the skull, jowls, chin and a snout sweep): one silhouette from crown to nose, one fill, one ink line; every face
// feature (stripes, eyes, nose, mouth, cheeks, ears) is a point on that model, so 3/4, front and the whole turn agree.
// The round BODY is a union of spheres too; arms and legs are 3D two-bone limbs (IK): short, stout legs in trousers
// whose KNEES BEND FORWARD (walking, sitting), boots with a heel and a toe; short arms in coat (or shirt) sleeves
// ending in round dark paws. The scarf tails, the coat hem and the hat feather follow through on springs and flap in
// the wind (windAmt).
//
// FACING: about 300 units from the soles (y = 0) to the top of his hat. opts.face (or st.face): 1 = facing LEFT (the
// series convention, default), -1 = facing RIGHT. The mirror is built in: do NOT scale(-1, 1) yourself. Facing right
// we see his right side: the hat feather (on his LEFT, at the back of the band) moves to the far side behind the
// crown, the scarf knot and the stripes stay where they belong on him. Walking moves the root in the facing direction
// (face 1 -> LEFT, face -1 -> RIGHT) by exactly walk * STRIDE. turn 0..1 turns him round through the front view (0.5);
// at 1 the picture equals the opposite face at turn 0 (flip face, set turn 0 and a fresh since). Biscuit (biscuit3)
// is built in the same units: draw both at the same scale.
//
//   const b = makeBadger3(res, seed, { face: 1 })
//   b.draw(g, st) / b.drawAt(g, poseFn, t, { since })   springs: head, body, the coat hem, scarf tails and feather
//   b.STRIDE                       travel per walk cycle (two steps): walk = distance / STRIDE
//   b.handsAt(poseFn, t, o) / b.hands(st, o) -> { near, far } page points;  b.headAt / head, b.hatAt / hat (where the
//        hat sits on his head: {x, y, rot}), b.feet(st, o) -> [far, near] {x, y, planted}
//        o = { x, y, scale } gives page coordinates through your transform translate(x, y) scale(scale)
//   b.shadow(g, st, height)        soft ground shadow (draw it first)
//   exports: makeBadger3, STRIDE, walkRest(p), drawHat(g, x, y, rot, s, {face, windAmt, t}), drawCoat(g, kind, x, y, s,
//        {face}) kind 'hang' | 'spread' (laid out on the grass to sit on) | 'folded', drawApple(g, x, y, s, bitten),
//        drawBowl(g, x, y, s), drawArmchair(g, part 'back' | 'front', x, y, s, face) (SEAT_Y: sit with sitChair: 1 with
//        the root at the chair's feet), BADGER (colours)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t seconds (breathing, blinks, glances), life 0..1 (idle life), face 1 | -1, turn 0..1
//   mouth 0..1 (one-piece talking mouth, lip-sync), smile (default 0.6), eye 0..1, noBlink, eyeBig
//   headTilt rad (+ nose up), headRoll rad, headTurn (default 0.18: the face a little toward us), headX, headY, lean rad
//   EXPRESSIONS (weights): happy (smiling closed eyes), surprised (round eyes, little 'o', ears up), chilly (squinting,
//        hunched, a shiver, a small wobbly mouth), warm (content: soft closed eyes, rosy cheeks, a sigh of a smile),
//        sleepy (heavy lids), sleep (eyes shut, slow breath)
//   WIND:     windAmt 0..1 (the wind's strength; scarf, coat hem and feather flap), windDir 1 = blowing in his face
//             (default; things stream back), -1 = from behind (a friendly push: they stream forward)
//   GAITS:    walk (cycles) + walkAmt 0..1   a round little walk; walk = distance / STRIDE; stop on walkRest(p)
//   OUTFIT:   coat 0/1 (worn), coatOpen 0..1 (unbuttoned, the waistcoat shows), scarfUp 0..1 (wound up to his nose),
//             hat 0/1 (on his head; when 0 draw it yourself with drawHat at hatAt / anywhere), holdHat 0..1 (in his near
//             paw), holdCoat 0..1 (the coat hangs from his near paw), prop: 'apple' | 'appleBitten' (held with offer)
//   ACTIONS (weights unless noted):
//        clutch      both paws hold the coat tight shut at the chest, shoulders hunched
//        scarfWind   winding the scarf round and round (paws circling at the neck; scarfUp rises with it on its own if you
//                    ramp scarfUp alongside)
//        reach       the near arm reaching FORWARD for the flying hat, roughly level, elbow a little bent, paw open past the
//                    snout (reachX, reachY, reachZ override the target in his own units: forward = +x, up = -y, toward us = +z)
//        (raised arms: 'come on' beckons with the NEAR forearm up in front of the snout; hatOn, hatPull and wipe use the FAR
//         paw behind his head -- only the paw shows at the brim / temple -- so nothing ever crosses his eyes, snout or mouth.
//         These poses lengthen the bones and lift / rotate the shoulder for the duration.)
//        hatOn       PHASE (~1 s): the far paw takes the hat from the near one, lifts it up behind his head and settles it
//                    on from the far side (hat swaps onto the head at .62); the near paw drops to his side
//        hatPull     both paws pull the hat down tight on his head
//        lean        leaning into the wind (rad, ~0.25), head down
//        wipe        wiping his brow with the back of his near paw (wiping automatic), puffing
//        unbutton    PHASE (~1.6 s): the near paw undoes the buttons top to bottom (coatOpen follows it; keep coatOpen 1
//                    afterwards)
//        coatOff     PHASE (~2.4 s): 0-.24 shrugs the coat back off his shoulders (the waistcoat shows), .24-.36 pulls the
//                    near arm out, .42-.54 the far arm, .54-.64 takes it by the collar, .66-.82 it slips off his back into
//                    his near paw (one outline morphing, no swap), and he ends holding it small at his side by the collar
//                    (afterwards: coat 0, holdCoat 1 -- the same picture; later put it down with drawCoat 'folded')
//        coatPutOn   PHASE (~2.4 s): coatOff played in reverse
//        sitGround   sitting on the grass, both knees up, boots flat in front (put the folded coat BESIDE him)
//        offer       the near paw held out, sharing the `prop` (default 'apple')
//        wave        a 'come on!' beckon: the near arm up and waving forward, the way he is going
//        sitChair    sitting in the wing armchair by the fire (root at the chair's feet; drawArmchair 'back' before him and
//                    'front' after; knees forward over the seat, boots dangling)
//        bowl        both paws hold a soup bowl at the chest; sip 0..1 lifts it to his mouth
//        yawn        PHASE (~2.2 s): a big stretchy yawn (head back, eyes squeezed, tall mouth, arms up)
//        doze        the goodnight doze (in the armchair): head on one side, eyes shut, paws folded on the tummy, slow
//                    breathing (add sleep: 1)
import { pool, smooth, ellipse, bbox, sprite, drawSprite, furEdge, rgba, shade, tint, mix, clamp, lerp, ease, penLine, hatch, looseWash, blooms, soften, path } from '../watercolor.js';
import { buttonEye, PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, rot, on } from './rig3.js';

export const BADGER = { fur: '#f3eee6', stripe: '#2e2a28', cheek: '#9a948c', dark: '#3a3330', nose: '#231c1a', blush: '#ec8a7a',
  coat: '#8a5a38', coatHi: '#b88a62', button: '#d8b070', scarf: '#c8463a', scarfHi: '#e88a7a', hat: '#6a5844', band: '#c08a3c',
  feather: '#4f8a78', boot: '#5a3a28', trousers: '#7d705e', vest: '#6c8a58', shirt: '#f4efe4' };
const C = BADGER;

// ---------------------------------------------------------------- geometry (internal: facing RIGHT, y down, z toward us)
const PIV = [0, -60];                                   // hips: the body pivots here
const TORSO_S = [[0, -92, 0, 44], [4, -114, 0, 56], [2, -142, 0, 46], [4, -114, 22, 50], [4, -114, -22, 50], [0, -92, 20, 40], [0, -92, -20, 40], [2, -160, 0, 36]];
const HC = [8, -222], NECK = [4, -176];
const SHOULDER = [0, -148], SZ = 40, HIP = [0, -66], HZ = 19;
const UPPER = 35, FORE = 33, THIGH = 39, SHIN = 37, ANK = 13, LEGUP = 14;   // LEGUP: the body rides this much higher on his legs, so knee to boot shows below the coat
const BY = 0.48;                                        // the body's yaw at turn 0: a little toward us
// the head model (head-local: x forward, y down, z toward us)
const CR = 54;
const HEAD_S = (() => {
  const L = [[0, 0, 0, CR], [-12, -2, 0, 50], [4, 20, 30, 34], [4, 20, -30, 34], [16, 28, 0, 30]];
  const N = 8; for (let i = 0; i < N; i++) { const s = i / (N - 1); L.push([lerp(24, 68, s), lerp(8, 13, s), 0, lerp(34, 15, Math.pow(s, 0.85))]); }
  return L;
})();
const EYE = (() => { const a = 0.6, e = 0.19, r = CR; return [r * Math.cos(e) * Math.cos(a), -r * Math.sin(e), r * Math.cos(e) * Math.sin(a)]; })();
const NOSE = [76, 11, 0], MOUTH = [54, 32, 0];
// each black stripe starts beside the nose (either side of the white centre stripe), runs up and back over the eye and on to the ear
const STRIPE = [[68, 0, 9], [58, -7, 16], [44, -15, 28], [28, -29, 36], [10, -40, 41], [-10, -47, 42]];
const STRIPE_W = [9, 17, 27, 27, 24, 22];
// the white centre stripe: from the nose up between the black ones and over the crown
const BLAZE = [[74, 0, 0], [62, -10, 0], [46, -24, 0], [26, -40, 0], [4, -52, 0], [-22, -56, 0]];
const BLAZE_W = [10, 13, 16, 20, 24, 26];
const EAR = [-14, -44, 40], EAR_R = 15;
const HAT0 = [-4, -36, 0];                              // the hat's brim centre on the head
const SEAT_Y = -40;
// raised-paw targets (body units): the 'come on' beckon in front of and above the snout, the forward reach for the hat, the
// far paw on the far side of the brim / at the far temple (behind his head)
const WAVE = [117, -236, 6], WAVE_U = 1.5, WAVE_F = 2.2, WAVE_SH = [32, -13, -10], WAVE_H = [0.5, 1, 0.2];
const RCH = [112, -192, 30], BRIM_HI = [44, -294, -40], BRIM_F = [46, -272, -40], TEMPLE_F = [54, -242, -40];

export const STRIDE = 120;
const DUTY = 0.62, LIFT = 20;
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
function footAt(q) { // [dx, lift, swing 0..1, toe pitch]
  q = fr(q + 0.02) - 0.02;
  if (q < DUTY) { const u = q / DUTY; return [-STRIDE * (q - DUTY / 2), 0, 0, u > 0.8 ? -0.35 * (u - 0.8) / 0.2 : 0]; }
  const u = (q - DUTY) / (1 - DUTY), s = Math.sin(Math.PI * u);
  return [STRIDE * DUTY * (-0.5 + easeInOut(u)), LIFT * s ** 0.8, s, 0.25 * s - 0.2 * (1 - u) * (u < 0.3 ? 1 : 0)];
}

// ---------------------------------------------------------------- 3D helpers
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const toW = (p, phi) => { const c = Math.cos(phi), s = Math.sin(phi); return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; };
function ik3(S, T, a, b, hint, stretch = 1.12) {
  const D = v3.sub(T, S), L = v3.len(D) || 1e-6, u = v3.mul(D, 1 / L);
  if (L > a + b) { const k = Math.min(stretch, L / (a + b)); a *= k; b *= k; }
  const dd = clamp(L, Math.abs(a - b) + 0.01, (a + b) * 0.9999);
  const x = (a * a - b * b + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, a * a - x * x));
  const p = v3.norm(v3.sub(hint, v3.mul(u, v3.dot(hint, u))));
  return { E: v3.add(S, v3.add(v3.mul(u, x), v3.mul(p, h))), T: v3.add(S, v3.mul(u, dd)) };
}
function headProj(p, pitch, phi) { const cp = Math.cos(-pitch), sp = Math.sin(-pitch); const x = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp; const c = Math.cos(phi), s = Math.sin(phi); return { x: x * c - p[2] * s, y, d: x * s + p[2] * c }; }
const NR = 200;
function unionRing(ells, scruff = 0, sd = 0) {
  const r = new Float64Array(NR);
  for (let i = 0; i < NR; i++) {
    const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (const [ex, ey, rr] of ells) { const b = dx * ex + dy * ey, D = b * b - (ex * ex + ey * ey - rr * rr); if (D < 0) continue; const s = b + Math.sqrt(D); if (s > r[i]) r[i] = s; }
  }
  let cur = r;
  for (let pass = 0; pass < 2; pass++) {
    const out = new Float64Array(NR);
    for (let i = 0; i < NR; i++) { let m = 0, w = 0; for (let k = -6; k <= 6; k++) { const ww = 7 - Math.abs(k); m += cur[(i + k + NR) % NR] * ww; w += ww; } out[i] = Math.max(cur[i], m / w * 0.99); }
    cur = out;
  }
  const pts = [];
  for (let i = 0; i < NR; i++) { const a = i / NR * TAU, tuft = scruff ? scruff * Math.max(0, Math.sin(a * 23 + sd + 1.3 * Math.sin(a * 7 + sd))) ** 3 : 0; pts.push([Math.cos(a) * cur[i] * (1 + tuft), Math.sin(a) * cur[i] * (1 + tuft)]); }
  return pts;
}
// several closed shapes, star-shaped round the origin, merged into ONE smooth outline (the max radius at each angle)
function radialUnion(polys, smoothK = 5) {
  const r = new Float64Array(NR);
  for (let i = 0; i < NR; i++) {
    const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (const P of polys) for (let k = 0; k < P.length; k++) { const A = P[k], B = P[(k + 1) % P.length], ex = B[0] - A[0], ey = B[1] - A[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue; const tt = (A[0] * ey - A[1] * ex) / den, u = (A[0] * dy - A[1] * dx) / den; if (tt > 0 && u >= 0 && u <= 1 && tt > r[i]) r[i] = tt; }
  }
  const out = new Float64Array(NR);
  for (let i = 0; i < NR; i++) { let m = 0, w = 0; for (let k = -smoothK; k <= smoothK; k++) { const ww = smoothK + 1 - Math.abs(k); m += r[(i + k + NR) % NR] * ww; w += ww; } out[i] = Math.max(r[i] * 0.985, m / w); }
  const pts = []; for (let i = 0; i < NR; i++) { const a = i / NR * TAU; pts.push([Math.cos(a) * out[i], Math.sin(a) * out[i]]); }
  return pts;
}
function capsule(A, B, ra, rb, n = 10) {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1e-6, ang = Math.atan2(dy, dx);
  const s = clamp((ra - rb) / d, -0.95, 0.95), off = Math.acos(s), pts = [];
  for (let k = 0; k <= n; k++) { const a = ang + off + (TAU - 2 * off) * k / n; pts.push([A[0] + ra * Math.cos(a), A[1] + ra * Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = ang - off + 2 * off * k / n; pts.push([B[0] + rb * Math.cos(a), B[1] + rb * Math.sin(a)]); }
  return pts;
}
function ribbon(pts, w0, w1) { // a closed band along a polyline
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, i / (n - 1)) / 2;
    L.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); R.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]); }
  return smooth(L.concat(R.reverse()), true, 4);
}
// a square of paint for one material, clipped out by every form that wears it (forms that touch share one fill)
const FIELDS = new Map();
function field(res, col, half, sd, o = {}) {
  const k = col + half + sd + (o.hatch ?? '') + res; if (FIELDS.has(k)) return FIELDS.get(k);
  const F = [[-half, -half], [half, -half], [half, half], [-half, half]];
  const s = sprite(bbox(F), res, (g) => {
    g.fillStyle = PAPER; path(g, F); g.fill();
    looseWash(g, F, col, { opacity: 0.94, seed: sd + 1, shift: 2, reserves: 0 });
    blooms(g, F, o.blooms || [tint(col, 0.16), shade(col, 0.1)], { n: o.n || 12, size: 0.12, seed: sd + 2, alpha: 0.28 });
    soften(g, 0.9 * res);
    if (o.hatch !== 0) hatch(g, F, { color: shade(col, 0.45), count: o.hatch ?? Math.round(half * half / 90), len: 7, width: 0.8, alpha: 0.22, seed: sd + 3, dir: () => Math.PI * 0.5 + 0.3 });
  }, { seed: sd + 6, grain: 0.12, margin: 0 });
  FIELDS.set(k, s); return s;
}
// ---- the mouth: a smile that opens into ONE D-shaped mouth with a pink tongue, or a little 'o' (puppy3's)
function mouthDraw(g, x, y, w, k, M) {
  const open = clamp(M.open), sm = clamp(M.smile, -0.4, 1), oo = clamp(M.oo);
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const inkS = () => { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 2.2; g.stroke(); };
  const hw = w * (0.44 + 0.08 * open), lift = w * 0.1 * sm, curve = w * 0.3 * sm;
  if (oo > 0.35 && open < 0.85) {
    const rx = w * (0.13 + 0.05 * oo + 0.06 * open + 0.1 * M.tall), ry = w * (0.15 + 0.07 * oo + 0.16 * open + 0.4 * M.tall);
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); g.fillStyle = '#6b2a24'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, ry * (1.3 - 0.3 * M.tall), rx * (1 - 0.2 * M.tall), ry * 0.6, 0, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); inkS();
  } else if (open > 0.04) {
    const top = lerp(curve * 0.9, w * 0.06, clamp(open * 2)), d = Math.max(top + w * 0.08, w * (0.12 + 0.62 * open)) + Math.max(0, lift);
    const sh = () => { g.beginPath(); g.moveTo(-hw, -lift); g.quadraticCurveTo(0, top, hw, -lift); g.quadraticCurveTo(hw * 0.9, d, 0, d); g.quadraticCurveTo(-hw * 0.9, d, -hw, -lift); g.closePath(); };
    sh(); g.fillStyle = '#6b2a24'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ec8e86'; g.beginPath(); g.ellipse(0, d * 1.02, hw * 0.62, (d - top) * 0.52, 0, 0, TAU); g.fill(); g.restore();
    sh(); inkS();
  } else {
    const wob = M.wobble || 0;
    g.beginPath(); g.moveTo(-hw, -lift * 0.8); g.quadraticCurveTo(-hw * 0.5, curve * 1.1 + wob, 0, curve * 0.35 - wob); g.quadraticCurveTo(hw * 0.5, curve * 1.1 + wob, hw, -lift * 0.8); inkS();
  }
  g.restore();
}

// ---------------------------------------------------------------- props (standalone; also used in his paws)
function inkFill(g, sh, col, o = {}) {
  penLine(g, sh, { closed: true, color: INK, w: o.w || 3, alpha: 0.82, seed: o.seed || 7, weight: (u) => 0.5 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 0.7)) });
  g.save(); path(g, sh); g.clip(); g.fillStyle = PAPER; g.fill(); g.fillStyle = col; g.fill();
  if (o.field) { g.save(); g.globalAlpha *= 0.45; drawSprite(g, o.field); g.restore(); }
  if (o.paint) o.paint(g);
  if (o.shade !== 0) { const b = bbox(sh), gr = g.createLinearGradient(b.x0, b.y0, b.x0 + b.w * 0.4, b.y1); gr.addColorStop(0, 'rgba(255,246,226,0.14)'); gr.addColorStop(1, `rgba(50,32,22,${o.shade ?? 0.22})`); g.fillStyle = gr; g.fill(); }
  g.restore();
}
// the hat, centred on the brim's centre, facing right (internal); side: where the feather is: +1 near, -1 behind
function hatRaw(g, o = {}) {
  const side = o.side ?? 1, lag = o.lag || 0, fl = o.flutter || 0, squash = o.squash || 0;
  const feather = () => { // the feather tucked in the band at the back, swinging on its spring
    const lean = o.lean ?? 1, a = -Math.PI / 2 - 0.45 * lean + lag * 0.5 * lean + fl * 0.12, L = 62, b0 = [o.fx ?? -22, -12];
    const tip = [b0[0] + Math.cos(a) * L, b0[1] + Math.sin(a) * L], mid = [b0[0] + Math.cos(a + 0.18) * L * 0.5, b0[1] + Math.sin(a + 0.18) * L * 0.5];
    const sh = ribbon(smooth([b0, mid, tip], false, 6), 6, 2), wide = [];
    const pts = smooth([b0, mid, tip], false, 6), n = pts.length;
    for (let i = 0; i < n; i++) { const a2 = pts[Math.max(0, i - 1)], b2 = pts[Math.min(n - 1, i + 1)], dx = b2[0] - a2[0], dy = b2[1] - a2[1], d = Math.hypot(dx, dy) || 1, w = 9 * Math.sin(Math.PI * clamp(i / (n - 1) * 0.92 + 0.08)) ** 0.7; wide.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); }
    for (let i = n - 1; i >= 0; i--) { const a2 = pts[Math.max(0, i - 1)], b2 = pts[Math.min(n - 1, i + 1)], dx = b2[0] - a2[0], dy = b2[1] - a2[1], d = Math.hypot(dx, dy) || 1, w = 9 * Math.sin(Math.PI * clamp(i / (n - 1) * 0.92 + 0.08)) ** 0.7; wide.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]); }
    inkFill(g, wide, side > 0 ? C.feather : shade(C.feather, 0.15), { w: 2, seed: 5, shade: 0.15, paint: (gg) => { for (let k = 1; k < 6; k++) { const p = pts[Math.round(k / 6 * (n - 1))]; gg.strokeStyle = 'rgba(232,224,200,0.55)'; gg.lineWidth = 1.3; gg.beginPath(); gg.moveTo(p[0], p[1]); gg.lineTo(p[0] + 7 * Math.cos(a + 0.9), p[1] + 7 * Math.sin(a + 0.9)); gg.stroke(); } } });
    penLine(g, pts, { color: INK, w: 1.3, alpha: 0.6 }); void sh;
  };
  if (side < 0) feather();
  const ch = 44 * (1 - squash * 0.15);
  const crown = smooth([[-34, 0], [-31, -ch * 0.68], [-16, -ch], [6, -ch * 1.04], [26, -ch * 0.86], [32, 0]]);
  inkFill(g, crown, C.hat, { seed: 7, field: o.field, paint: (gg) => pool(gg, -12, -ch * 0.7, 18, 10, '#9a8a74', 0.5) });
  penLine(g, smooth([[-22, -ch * 0.86], [-6, -ch * 0.68], [12, -ch * 0.86]], false), { color: INK, w: 1.4, alpha: 0.5 }); // the dent
  inkFill(g, smooth([[-33, -2], [-32, -14], [0, -10], [31, -14], [32, -2], [0, 2]]), C.band, { w: 1.8, seed: 8, shade: 0.12 });
  if (side > 0) feather();
  inkFill(g, smooth([[-64, 2], [-50, -8], [0, -6], [52, -8], [64, 2], [40, 12], [0, 14], [-40, 12]]), C.hat, { seed: 9, field: o.field });
}
export function drawHat(g, x, y, r = 0, s = 1, o = {}) {
  const F = (o.face ?? 1) < 0 ? -1 : 1, t = o.t || 0, w = o.windAmt || 0;
  g.save(); g.translate(x, y); g.scale(-F * s, s); g.rotate(r); hatRaw(g, { side: o.side ?? 1, flutter: w * Math.sin(t * TAU * 3.3), lag: o.lag || 0 }); g.restore();
}
function coatShape(kind) {
  if (kind === 'spread') return { body: smooth([[-120, 0], [-104, -12], [-30, -16], [60, -14], [116, -8], [124, 2], [60, 8], [-40, 8]]), sleeve: smooth([[-60, -12], [-40, -22], [0, -22], [10, -12], [-20, -6]]) };
  if (kind === 'folded') return { body: smooth([[-46, 0], [-50, -20], [-42, -34], [40, -36], [50, -22], [48, 0]]), sleeve: smooth([[44, -30], [20, -16], [-18, -10], [-16, -2], [22, -4], [48, -20]]) };
  // hang: held by the collar at (0, 0), hanging down
  return { body: smooth([[-16, 0], [16, 0], [30, 30], [38, 80], [40, 120], [6, 126], [-30, 122], [-36, 80], [-30, 30]]), sleeve: smooth([[22, 16], [36, 30], [42, 70], [36, 74], [26, 40]]) };
}
// the folded coat on the grass: a squared-off bundle, collar turned down at one end, one sleeve folded across the front
// with its cuff, the button placket and a pocket flap, so it reads as a COAT at a glance, not a loaf
function foldedCoat(g) {
  const btn = (x, y, r = 4.4) => { g.fillStyle = C.button; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.65); g.lineWidth = 1.2; g.stroke(); };
  const body = smooth([[-64, 0], [-68, -22], [-62, -50], [-30, -54], [30, -54], [62, -50], [68, -26], [66, 0], [0, 3]]);
  inkFill(g, body, C.coat, { seed: 111, paint: (gg) => pool(gg, 0, -36, 60, 16, C.coatHi, 0.45) });
  penLine(g, smooth([[-64, -24], [0, -27], [66, -25]], false), { color: INK, w: 1.5, alpha: 0.55 });            // the fold
  penLine(g, smooth([[-30, -52], [-26, -30]], false), { color: INK, w: 1.3, alpha: 0.5 });                       // the placket
  for (const bx of [-10, 14, 38]) btn(bx, -41);
  inkFill(g, smooth([[22, -18], [56, -18], [56, -8], [22, -8]]), shade(C.coat, 0.12), { w: 1.8, seed: 116 });   // pocket flap
  btn(39, -12, 3.2);
  // the collar: a turned-down lapel at the left end
  inkFill(g, smooth([[-66, -50], [-56, -66], [-30, -62], [-22, -50], [-36, -38], [-56, -36]]), C.coatHi, { w: 2.2, seed: 114 });
  penLine(g, smooth([[-52, -60], [-40, -46]], false), { color: INK, w: 1.2, alpha: 0.55 });
  // a sleeve folded across the front, its cuff turned up
  inkFill(g, smooth([[64, -36], [40, -26], [-4, -16], [-30, -12], [-30, 0], [0, -2], [44, -10], [68, -20]]), C.coat, { w: 2.4, seed: 113 });
  inkFill(g, smooth([[-30, -13], [-46, -12], [-46, 1], [-30, 1]]), shade(C.coat, 0.2), { w: 2, seed: 115 });
}
export function drawCoat(g, kind = 'folded', x = 0, y = 0, s = 1, o = {}) {
  const F = (o.face ?? 1) < 0 ? -1 : 1, sw = o.swing || 0;
  g.save(); g.translate(x, y); g.scale(-F * s, s); g.rotate(sw);
  if (kind === 'folded') { foldedCoat(g); g.restore(); return; }
  const S = coatShape(kind);
  inkFill(g, S.body, C.coat, { seed: 111, paint: (gg) => { const b = bbox(S.body); pool(gg, (b.x0 + b.x1) / 2 - 10, b.y0 + b.h * 0.35, 40, 20, C.coatHi, 0.45); } });
  if (kind === 'spread') { penLine(g, smooth([[-110, -4], [0, -10], [110, -4]], false), { color: INK, w: 1.4, alpha: 0.45 }); for (const bx of [-20, 6, 32]) { g.fillStyle = C.button; g.beginPath(); g.arc(bx, -6, 3.8, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.1; g.stroke(); } }
  if (kind === 'hang') { penLine(g, [[2, 4], [4, 122]], { color: INK, w: 1.6, alpha: 0.6 }); for (const by of [24, 50, 76, 100]) { g.fillStyle = C.button; g.beginPath(); g.arc(-4, by, 4, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.1; g.stroke(); }
    inkFill(g, smooth([[-18, -4], [0, 8], [18, -4], [10, 14], [0, 18], [-10, 14]]), shade(C.coat, 0.15), { w: 2, seed: 112, shade: 0.1 }); }
  inkFill(g, S.sleeve, C.coat, { w: 2.4, seed: 113 });
  g.restore();
}
export function drawApple(g, x, y, s = 1, bitten = false) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const sh = smooth([[-15, 0], [-12, -13], [0, -15], [12, -13], [15, 0], [8, 14], [0, 15], [-9, 14]]);
  inkFill(g, sh, '#c83a30', { w: 2, seed: 107, shade: 0.15, paint: (gg) => { pool(gg, -5, -6, 6, 5, '#ffffff', 0.55); if (bitten) { gg.fillStyle = '#f4ecd0'; gg.beginPath(); gg.arc(15, -2, 8, 0, TAU); gg.fill(); } } });
  if (bitten) { g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.6; g.beginPath(); g.arc(15, -2, 8, Math.PI * 0.55, Math.PI * 1.45); g.stroke(); }
  penLine(g, [[0, -14], [2, -22]], { color: '#5a3a20', w: 2.4, alpha: 0.9 });
  inkFill(g, smooth([[2, -18], [12, -24], [16, -18], [8, -16]]), '#7f9e5a', { w: 1.2, seed: 108, shade: 0 });
  g.restore();
}
export function drawBowl(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  inkFill(g, smooth([[-30, -12], [30, -12], [24, 6], [10, 14], [-10, 14], [-24, 6]]), '#e8dcc0', { w: 2.2, seed: 120, paint: (gg) => { gg.strokeStyle = 'rgba(70,110,150,0.7)'; gg.lineWidth = 2.5; gg.beginPath(); gg.moveTo(-24, -2); gg.quadraticCurveTo(0, 4, 24, -2); gg.stroke(); } });
  g.save(); g.fillStyle = '#d88a3a'; g.beginPath(); g.ellipse(0, -12, 28, 5, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.7); g.lineWidth = 1.6; g.stroke(); g.restore();
  g.save(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.lineCap = 'round';
  for (const k of [-10, 4, 16]) { g.beginPath(); g.moveTo(k, -20); g.bezierCurveTo(k - 6, -28, k + 6, -34, k, -42); g.stroke(); } g.restore();   // steam
  g.restore();
}
export function drawArmchair(g, part, x = 0, y = 0, s = 1, face = 1) {
  // a cosy wing armchair seen three-quarter on, facing the way he faces: a tall buttoned back with wings, two rolled arms,
  // a plump seat cushion with piping, a skirt and four short turned legs. 'back' goes behind him, 'front' (the near arm
  // and the front legs) over him.
  const F = face < 0 ? -1 : 1, red = '#a24a3e', dark = shade(red, 0.22), lite = tint(red, 0.16), wood = '#5a3a28', pip = '#e8d2b0';
  const leg = (lx, ly, w = 10, h = 14) => inkFill(g, smooth([[lx - w / 2, ly - h], [lx + w / 2, ly - h], [lx + w * 0.35, ly - 3], [lx + w * 0.2, ly], [lx - w * 0.2, ly], [lx - w * 0.35, ly - 3]], true, 2), wood, { w: 1.8, seed: 135 + lx, shade: 0.2 });
  const piping = (pts) => { penLine(g, smooth(pts, false), { color: pip, w: 2.2, alpha: 0.85 }); };
  g.save(); g.translate(x, y); g.scale(-F * s, s);
  if (part === 'back') {
    leg(-92, 0, 9, 12); leg(36, 0, 9, 12);                                              // the far legs
    // the back: tall, its top rolling over, buttoned
    inkFill(g, smooth([[-104, -52], [-114, -170], [-108, -264], [-80, -292], [-44, -288], [-26, -268], [-30, -160], [-24, -52]], true, 4), red, { seed: 131, paint: (gg) => {
      pool(gg, -70, -220, 34, 46, tint(red, 0.3), 0.5);
      for (const [bx, by] of [[-82, -238], [-56, -238], [-82, -194], [-56, -194], [-69, -216], [-69, -172]]) { gg.fillStyle = rgba('#3a1a14', 0.5); gg.beginPath(); gg.arc(bx, by, 2.4, 0, TAU); gg.fill(); }
      penLine(gg, smooth([[-102, -258], [-66, -278], [-32, -262]], false), { color: INK, w: 1.3, alpha: 0.45 }); } });
    // the wing: a curved ear at the top front of the back
    inkFill(g, smooth([[-36, -272], [-6, -262], [8, -224], [0, -178], [-20, -164], [-28, -218]], true, 4), lite, { seed: 136, shade: 0.25 });
    // the far arm, behind the seat: a long roll
    inkFill(g, smooth([[-98, -64], [-96, -100], [14, -104], [34, -100], [38, -80], [32, -62]], true, 3), dark, { seed: 137, shade: 0.2 });
    inkFill(g, ellipse(30, -90, 14, 14, 18), shade(red, 0.12), { w: 2, seed: 138, shade: 0.2 });
    // the seat: the skirt and the plump cushion with its piping
    inkFill(g, smooth([[-106, -10], [-106, -58], [52, -58], [54, -10]], true, 2), red, { seed: 132, shade: 0.3, paint: (gg) => { penLine(gg, [[-106, -16], [54, -16]], { color: pip, w: 2, alpha: 0.7 }); for (let k = -96; k < 52; k += 16) penLine(gg, [[k, -16], [k + 3, -10]], { color: INK, w: 1, alpha: 0.3 }); } });
    inkFill(g, smooth([[-92, -48], [-86, -68], [40, -70], [58, -60], [56, -46], [42, -40], [-80, -38]], true, 4), lite, { seed: 133, shade: 0.2, paint: (gg) => pool(gg, -10, -60, 50, 8, tint(red, 0.35), 0.5) });
    piping([[-90, -46], [-20, -40], [56, -48]]);
  } else {
    // the near arm: a rolled arm in front of him (low and short, so his knees and boots show past it), a scroll at the front
    inkFill(g, smooth([[-84, -40], [-86, -86], [-72, -94], [8, -94], [20, -90], [24, -40]], true, 3), red, { seed: 134, paint: (gg) => { pool(gg, -30, -88, 50, 6, tint(red, 0.3), 0.6); penLine(gg, [[-82, -82], [12, -84]], { color: INK, w: 1.2, alpha: 0.35 }); } });
    inkFill(g, smooth(ellipse(22, -74, 16, 20, 20), true, 2), shade(red, 0.06), { w: 2.4, seed: 139, shade: 0.25, paint: (gg) => { gg.strokeStyle = rgba(INK, 0.45); gg.lineWidth = 1.4; gg.beginPath(); gg.arc(22, -74, 8, 0.5, 5.6); gg.stroke(); } });
    piping([[-84, -42], [-30, -42], [22, -52]]);
    leg(-80, 0, 10, 14); leg(42, 0, 10, 14);                                             // the near legs
  }
  g.restore();
}
export { SEAT_Y };

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 1, smile: 0.6, headTurn: 0.18, coat: 1, hat: 1, windDir: 1 };
const PHASES = new Set(['walk', 'hatOn', 'unbutton', 'coatOff', 'coatPutOn', 'yawn']);
const filtered = makeFilter(PHASES, DEF);
function solve(st, dl = 0) {
  const t = (st.t || 0) - dl, v = (k) => st[k] ?? DEF[k] ?? 0;
  const P = { bx: 0, by: -LEGUP, pitch: v('lean'), sx: 1, sy: 1, shY: 0,
    nvx: v('headX'), nvy: v('headY'), ha: v('headTilt'), roll: v('headRoll'), hturn: v('headTurn'),
    eye: v('eye'), happy: v('happy'), big: v('eyeBig'), mouth: v('mouth'), smile: v('smile'), oo: 0, tall: 0, squint: 0, lids: 0, blush: 0.5, earUp: 0, wob: 0,
    wind: clamp(v('windAmt')), wdir: v('windDir') < 0 ? -1 : 1, coat: clamp(v('coat')), open: clamp(v('coatOpen')), scarfUp: clamp(v('scarfUp')),
    hat: v('hat') > 0.5 ? 1 : 0, holdHat: clamp(v('holdHat')), holdCoat: clamp(v('holdCoat')), prop: st.prop, drag: 0,
    hands: null, sitG: 0, sitC: 0, coatSlide: 0, coatMorph: 0, outN: 0, outF: 0, sleepK: 0, hatSquash: 0, hatFar: 0, openN: 0,
    // per-arm rig adjustments for raised poses: bone-length scale (u upper, f fore), shoulder offset (lift / protract) and elbow hint
    armN: { u: 1, f: 1, sh: [0, 0, 0], hint: null, hw: 0 }, armF: { u: 1, f: 1, sh: [0, 0, 0], hint: null, hw: 0 } };
  const arm = (A, k, u, f, sh, hint) => { A.u = lerp(A.u, u, k); A.f = lerp(A.f, f, k); A.sh = v3.add(v3.mul(A.sh, 1 - k), v3.mul(sh, k)); if (hint) { A.hint = A.hint ? v3.add(v3.mul(A.hint, 1 - k), v3.mul(hint, k)) : hint; A.hw = Math.max(A.hw, k); } };
  const wa = clamp(v('walkAmt')), happy = clamp(v('happy')), sur = clamp(v('surprised')), chilly = clamp(v('chilly')), warm = clamp(v('warm')), sleepy = clamp(v('sleepy')), sleep = clamp(v('sleep'));
  const busy = clamp(Math.max(wa, sleep));
  const life = clamp(v('life')) * (1 - busy);
  const g1 = glance(t, 3.1, 3, 0.5), g2 = glance(t + 1.3, 3.9, 6, 0.5);
  P.ha += life * 0.05 * g1; P.hturn += life * 0.07 * g2; P.roll += life * 0.03 * g2;
  const bl = event(t, 4.3, 0.24, 12);
  if (!st.noBlink && bl >= 0) P.eye *= 1 - Math.sin(Math.PI * bl) ** 1.5;
  // expressions
  if (happy > 0) { P.smile = lerp(P.smile, 0.95, happy); P.blush += 0.2 * happy; }
  if (sur > 0) { P.big += sur; P.oo = Math.max(P.oo, sur); P.earUp += sur; P.ha += 0.06 * sur; P.smile = lerp(P.smile, 0.2, sur); P.shY -= 3 * sur; }
  if (chilly > 0) { P.squint = Math.max(P.squint, chilly); P.smile = lerp(P.smile, -0.15, chilly); P.wob = chilly * 2 * Math.sin(t * TAU * 6); P.shY += 6 * chilly; P.nvy += 6 * chilly; P.ha -= 0.06 * chilly;
    P.bx += chilly * 1.2 * Math.sin(t * TAU * 9); P.blush += 0.3 * chilly; }
  if (warm > 0) { P.happy = Math.max(P.happy, warm); P.smile = lerp(P.smile, 0.85, warm); P.blush += 0.5 * warm; P.ha += 0.06 * warm; }
  if (sleepy > 0) { P.lids = Math.max(P.lids, 0.55 * sleepy); P.smile = lerp(P.smile, 0.4, sleepy); P.nvy += 2 * sleepy; }
  if (sleep > 0) { P.sleepK = sleep; P.eye *= 1 - sleep; P.happy *= 1 - sleep; const br = Math.sin(t * TAU * 0.2); P.sy *= 1 + 0.02 * sleep * br; P.sx *= 1 + 0.012 * sleep * br; P.nvy += 2 * sleep * br; }
  // hands: [near, far] targets in body-local 3D (x forward, y down, z toward us), blended by weights
  const H = { near: [[8, -88, 44], 1], far: [[8, -88, -44], 1] };
  const want = (k, w, near, far) => { if (w <= 0) return; if (near) { const [p, ww] = H.near; H.near = [v3.add(v3.mul(p, 1 - w), v3.mul(near, w)), ww]; } if (far) { const [p, ww] = H.far; H.far = [v3.add(v3.mul(p, 1 - w), v3.mul(far, w)), ww]; } };
  P.hold = { hat: P.holdHat, coat: P.holdCoat };
  // walk: bob twice a cycle, arms swing opposite the legs, the coat and scarf drag back a little
  if (wa > 0) { const ph = v('walk'); P.by -= wa * 4 * Math.cos(ph * 2 * TAU); P.roll += wa * 0.03 * Math.sin(ph * TAU); P.nvy += wa * 2 * Math.cos(ph * 2 * TAU + 0.5);
    const sw = Math.sin(ph * TAU); want('walk', wa, [8 - 16 * sw, -90, 44], [8 + 16 * sw, -90, -44]); P.drag += 0.35 * wa; P.pitch += 0.04 * wa; P.walkSw = sw * wa; }
  const W = (k) => clamp(v(k));
  // lean into the wind
  if (P.pitch > 0.05) { P.nvy += 20 * P.pitch; P.ha -= 0.3 * P.pitch; }
  // clutch the coat tight
  if (W('clutch') > 0) { const k = ease(W('clutch')); want('clutch', k, [52, -136, 12], [50, -126, -8]); P.shY += 5 * k; P.nvy += 3 * k; }
  // winding the scarf: paws circling at the neck
  if (W('scarfWind') > 0) { const k = ease(W('scarfWind')), a = t * TAU * 1.1; want('sw', k, [48 + 10 * Math.cos(a), -174 + 9 * Math.sin(a), 16], [44 + 10 * Math.cos(a + Math.PI), -170 + 9 * Math.sin(a + Math.PI), -12]); P.shY += 3 * k; }
  // reach for the hat
  if (W('reach') > 0) { const k = ease(W('reach')); want('reach', k, [st.reachX ?? RCH[0], st.reachY ?? RCH[1], st.reachZ ?? RCH[2]], null); arm(P.armN, k, 1.5, 1.6, [14, -10, -4], [0.1, 1, 0.4]); P.openN = Math.max(P.openN, k); P.ha += 0.12 * k; P.big += 0.4 * k; P.pitch += 0.06 * k; }
  // the hat held in the near paw (at the chest unless reaching)
  if (P.holdHat > 0 && W('reach') < 0.5) want('holdHat', ease(P.holdHat) * (1 - W('reach')), [58, -118, 44], null);
  // put it back on (phase)
  const hatOn = v('hatOn');
  if (hatOn > 0 && hatOn < 1) { const u = hatOn;
    // the FAR paw takes the hat from the near one at his chest, lifts it over and settles it on from behind his head; the near
    // paw drops back down, so nothing crosses his face but the hat itself
    const meet = key(u, [[0, 0], [0.16, 1]]), up = key(u, [[0.16, 0], [0.42, 1], [0.78, 1], [0.95, 0]]), down = key(u, [[0.48, 0], [0.62, 1]]);
    P.hatFar = key(u, [[0.08, 0], [0.2, 1]]);
    want('hatOnN', meet * (1 - P.hatFar), [58, -118, 44], null); want('hatOnN2', P.hatFar, [8, -88, 44], null);
    want('hatOnF', meet, null, [56, -120, 6]);
    want('hatOnF2', up, null, v3.add(v3.mul(BRIM_HI, 1 - down), v3.mul(BRIM_F, down)));
    arm(P.armF, up, 2.0, 2.0, [6, -26, 8], [-0.6, 0.2, -0.8]);
    P.hold.hat = u < 0.62 ? 1 : 0; P.hat = u < 0.62 ? 0 : 1; P.hatSquash = 0.4 * bell(u, 0.6, 0.85); P.ha -= 0.1 * up; }
  // pull the hat down tight
  if (W('hatPull') > 0) { const k = ease(W('hatPull')); want('pull', k, null, v3.add(BRIM_F, [0, 4 * Math.sin(t * TAU * 1.2), 0])); arm(P.armF, k, 1.7, 1.7, [6, -26, 8], [-0.6, 0.2, -0.8]); P.hatSquash = Math.max(P.hatSquash, 0.6 * k); P.nvy += 2 * k; P.squint = Math.max(P.squint, 0.6 * k); }
  // wipe the brow
  if (W('wipe') > 0) { const k = ease(W('wipe')); want('wipe', k, null, v3.add(TEMPLE_F, [4 * Math.sin(t * TAU * 1.6), 5 * Math.sin(t * TAU * 1.6 + 1.2), 0])); arm(P.armF, k, 1.7, 1.7, [6, -26, 8], [-0.6, 0.2, -0.8]); P.happy = Math.max(P.happy, 0.8 * k); P.oo = Math.max(P.oo, 0.5 * k); P.ha += 0.08 * k; }
  // unbutton (phase): the near paw travels down the buttons
  const unb = v('unbutton');
  if (unb > 0 && unb < 1) { const u = unb, k = key(u, [[0, 0], [0.12, 1], [0.88, 1], [1, 0]]); want('unb', k, [52, lerp(-150, -84, clamp((u - 0.1) / 0.8)), 18], [44, -116, -16]);
    P.open = Math.max(P.open, clamp((u - 0.15) / 0.8)); P.nvy += 8 * k; P.ha -= 0.3 * k; }
  // take the coat off / put it on (phases): shrug back off the shoulders, arms out, held in the near paw
  let co = v('coatOff'); const cpo = v('coatPutOn'); if (cpo > 0 && cpo < 1) co = 1 - cpo;
  if (co > 0 && co < 1) { const u = co;
    // 1 shrug the coat back off the shoulders (the waistcoat shows), 2 pull the near arm out, 3 then the far one,
    // 4 take it by the collar, 5 it slips off the back and hangs from his near paw at his side (one continuous shape: no swap)
    P.open = 1; P.coatSlide = key(u, [[0, 0], [0.24, 1]]);
    const back = key(u, [[0, 0], [0.16, 1], [0.26, 1], [0.36, 0]]), nOut = key(u, [[0.24, 0], [0.36, 1], [0.56, 1], [0.64, 0]]), fOut = key(u, [[0.42, 0], [0.54, 1], [0.7, 1], [0.82, 0]]);
    const grab = key(u, [[0.54, 0], [0.64, 1]]), carry = key(u, [[0.66, 0], [0.92, 1]]), slip = key(u, [[0.66, 0], [0.82, 1]]);
    want('off', back, [-18, -104, 46], [-18, -104, -46]);
    want('outN', nOut, [48, -104 + 6 * Math.sin(Math.PI * clamp((u - 0.24) / 0.12)), 50], null);
    want('outF', fOut, null, [44, -100, -48]);
    want('grab', grab * (1 - carry), [-14, -128, 52], null);
    want('carry', carry, [-26, -96, 54], null);
    P.outN = u > 0.31 ? 1 : 0; P.outF = u > 0.49 ? 1 : 0; P.coatMorph = ease(slip);
    if (u >= 0.92) { P.coat = 0; P.hold.coat = 1; P.coatMorph = 0; }
    P.pitch += 0.06 * back + 0.04 * nOut - 0.03 * fOut; P.shY -= 3 * back; P.ha -= 0.05 * back; P.hturn += 0.12 * nOut; }
  if (P.hold.coat > 0 && !(co > 0 && co < 0.92)) want('holdCoat', ease(P.hold.coat), [-26, -96, 54], null);
  // sit on the ground, legs crossed
  if (W('sitGround') > 0) { const k = ease(W('sitGround')); P.sitG = k; P.by += (46 + LEGUP) * k; P.pitch -= 0.1 * k; want('sitG', k, [44, -60, 44], [46, -58, -40]); }
  // the armchair
  if (W('sitChair') > 0) { const k = ease(W('sitChair')); P.sitC = k; P.by += LEGUP * k; P.bx -= 4 * k; P.pitch -= 0.12 * k; want('sitC', k, [30, -74, 46], [30, -74, -46]); }
  // offer (share the apple)
  if (W('offer') > 0) { const k = ease(W('offer')); want('offer', k, [74, -120 + 30 * P.sitG, 30], null); P.prop = st.prop || 'apple'; P.smile = lerp(P.smile, 0.9, k); P.ha += 0.05 * k; }
  // wave: 'come on!' -- the near forearm up in front of the snout, the paw beckoning (curling back toward him and out again)
  if (W('wave') > 0) { const k = ease(W('wave')), b = 0.5 + 0.5 * Math.sin(t * TAU * 1.6); want('wave', k, v3.add(WAVE, [-9 * b, 9 * b, 0]), null); arm(P.armN, k, WAVE_U, WAVE_F, WAVE_SH, WAVE_H); P.ha += 0.08 * k; P.nvx -= 4 * k; P.mouth = Math.max(P.mouth, 0); }
  // soup bowl
  if (W('bowl') > 0) { const k = ease(W('bowl')), sip = ease(W('sip')); want('bowl', k, [48, lerp(-122, -188, sip), 14], [48, lerp(-118, -184, sip), -14]); P.ha -= 0.12 * k * (1 - sip); P.nvy += 4 * k; P.warmBowl = k; P.sipK = sip; }
  // doze: head on one side, paws folded
  if (W('doze') > 0) { const k = ease(W('doze')); want('doze', k, [40, -98, 10], [38, -94, -12]); P.roll += 0.32 * k; P.ha -= 0.18 * k; P.nvy += 8 * k; P.nvx -= 4 * k; P.smile = lerp(P.smile, 0.5, k); P.hturn += 0.15 * k; }
  // yawn (phase): head back, eyes squeezed, tall mouth, arms stretch up
  const yw = v('yawn');
  if (yw > 0 && yw < 1) { const u = yw, k = key(u, [[0, 0], [0.3, 1], [0.7, 1], [1, 0]]); P.ha += 0.4 * k; P.nvy -= 4 * k; P.tall = k; P.oo = Math.max(P.oo, k); P.squint = Math.max(P.squint, k); P.earUp -= 0.5 * k;
    want('yawn', k, [-22, -268, 70], [-22, -264, -60]); P.shY -= 4 * k; P.armsBack = k; }
  // the wind on his scarf, hem and feather: a flutter (and he squints into it)
  P.flut = P.wind * (0.6 * Math.sin(t * TAU * 2.7) + 0.4 * Math.sin(t * TAU * 4.6 + 1));
  const br = Math.sin(t * TAU * 0.3); P.sy *= 1 + 0.01 * br * (1 - P.sleepK);
  P.hands = H;
  return P;
}

const K = { head: kernel(2.6, 0.55, 0.5, 9), body: kernel(2.0, 0.55, 0.7, 11), cloth: kernel(1.6, 0.25, 1.1, 13) };
const LAG = { head: 0, body: 0.04, cloth: 0.1 };

const MAT_A = { fur: 0.8, shirt: 0.8, coat: 0.6, dark: 0.25, boot: 0.35, scarf: 0.45, hat: 0.5, trousers: 0.55, vest: 0.55 };
export function makeBadger3(res = 1, seed = 7, opts = {}) {
  const FACE0 = opts.face ?? 1;
  const s = (n) => seed * 100 + n;
  const F_ = {
    fur: field(res * 1.2, C.fur, 110, s(1), { blooms: ['#ffffff', '#e8e2d8'], hatch: 60 }),
    coat: field(res, C.coat, 200, s(2), { blooms: [C.coatHi, shade(C.coat, 0.12)], hatch: 120 }),
    trousers: field(res, C.trousers, 120, s(3), { hatch: 40 }),
    vest: field(res, C.vest, 120, s(4), { hatch: 40 }),
    shirt: field(res, C.shirt, 160, s(5), { blooms: ['#ffffff', '#e8e0d4'], hatch: 0 }),
    scarf: field(res, C.scarf, 140, s(6), { blooms: [C.scarfHi, shade(C.scarf, 0.15)], hatch: 0 }),
    dark: field(res, C.dark, 80, s(7), { hatch: 0 }),
    boot: field(res, C.boot, 80, s(8), { hatch: 0 }),
    hat: field(res, C.hat, 80, s(9), { hatch: 30 }),
  };
  function fill(raw, st) { raw.walkPh = st.walk || 0; raw.tt = st.t || 0; raw.F = (st.face ?? FACE0) < 0 ? -1 : 1; raw.turn = clamp(st.turn ?? 0); return raw; }
  const solveT = (st, dl) => { const P = solve(st, dl); P.turn = clamp(st.turn ?? 0); return P; };
  const phiB = (turn) => BY + turn * (Math.PI - 2 * BY);
  const bodyMat = (P) => { const c = Math.cos(P.pitch), sn = Math.sin(P.pitch); return (p) => { const x = (p[0] - PIV[0]) * P.sx, y = (p[1] - PIV[1]) * P.sy; return [PIV[0] + P.bx + x * c - y * sn, PIV[1] + P.by + x * sn + y * c]; }; };

  function rig(raw, ph, pb, pc) {
    const R = { raw, ph, pb, pc, F: raw.F };
    const fB = phiB(pb.turn), fH = fB + ph.hturn * (1 - 2 * pb.turn), Mb = bodyMat(pb);
    R.fB = fB; R.fH = fH; R.cB = Math.cos(fB);
    const W = (p3) => { const q = toW(p3, fB); return { x: q[0], y: q[1], d: q[2] }; };
    const B3 = (p, z = 0) => { const q = Mb(p); return [q[0], q[1], z]; };
    R.W = W; R.B3 = B3;
    // torso
    const bc = Mb([0, -110]); R.bc = W([bc[0], bc[1], 0]);
    R.torso = TORSO_S.map(([x, y, z, r]) => { const q = W(B3([x, y], z)); return [q.x - R.bc.x, q.y - R.bc.y, r * (pb.sx + pb.sy) / 2]; });
    // head
    const hm = bodyMat({ ...ph, pitch: pb.pitch, bx: pb.bx, by: pb.by }), hc = hm([HC[0] + ph.nvx, HC[1] + ph.nvy + pb.shY * 0.6]);
    R.head = { S: W([hc[0], hc[1], 0]), P: ph, pitch: ph.ha - pb.pitch * 0.5, roll: ph.roll, lagX: (pc.bx - pb.bx) + pc.drag * 10, lagY: pc.by - pb.by };
    // legs
    R.legs = [-1, 1].map((zs) => {
      const side = zs, hip = W(B3([HIP[0], HIP[1]], zs * HZ));
      let fx = 0, fy = 0, sw = 0, toe = 0;
      const wa = clamp(raw.st.walkAmt || 0);
      if (typeof raw.st.walk === 'number' && wa > 0) { const [dx, lift, s2, tp] = footAt(raw.walkPh + (zs > 0 ? 0 : 0.5)); fx = dx * wa; fy = -lift * wa; sw = s2 * wa; toe = tp * wa; }
      let foot = [fx + 2, -ANK + fy, zs * 20], hint = [1, -0.15, 0];
      if (raw.sitG > 0) { const k = raw.sitG; foot = v3.add(v3.mul(foot, 1 - k), v3.mul(zs > 0 ? [58, -13, 26] : [50, -13, -14], k)); hint = v3.norm(v3.add(v3.mul(hint, 1 - k), v3.mul([0.3, -1, 0.05 * zs], k))); }   // both knees up, boots flat on the grass
      if (raw.sitC > 0) { const k = raw.sitC, dg = 4 * Math.sin(raw.tt * TAU * 0.4 + zs); foot = v3.add(v3.mul(foot, 1 - k), v3.mul([60 + dg, -24, zs * 20], k)); hint = v3.norm(v3.add(v3.mul(hint, 1 - k), v3.mul([0.8, -1, 0], k))); }
      // turning: each boot steps round
      let phiF = fB;
      if (raw.turn > 0 && raw.turn < 1) { const uq = raw.turn * 2, b0 = Math.floor(uq), f = clamp((uq - b0 - (zs > 0 ? 0.1 : 0.5)) / 0.4); phiF = phiB(clamp((b0 + ease(f)) / 2)); foot[1] -= 8 * Math.sin(Math.PI * f); }
      const FW = toW(foot, phiF), H3 = toW(B3([HIP[0], HIP[1]], zs * HZ), fB);
      const { E, T } = ik3(H3, FW, THIGH, SHIN, toW(hint, phiF), 1.1);   // the knee FORWARD
      const planted = Math.abs(fy) < 0.01 && raw.sitG < 0.01 && raw.sitC < 0.01 && (raw.turn <= 0 || raw.turn >= 1);
      return { zs: side, S: [H3, E, T].map((p) => ({ x: p[0], y: p[1], d: p[2] })), phiF, toe: toe + (raw.sitC > 0 ? 0.1 * raw.sitC : 0), planted, d: (H3[2] + T[2]) / 2 };
    });
    // arms (shoulders on the body, paws at the targets, elbows back and down)
    const Hn = raw.hands || pb.hands;
    R.arms = [-1, 1].map((zs) => {
      const AR = (zs > 0 ? pb.armN : pb.armF) || { u: 1, f: 1, sh: [0, 0, 0], hint: null, hw: 0 }, tg = zs > 0 ? Hn.near[0] : Hn.far[0], sh = W(B3([SHOULDER[0] + AR.sh[0], SHOULDER[1] + pb.shY + AR.sh[1]], zs * SZ + AR.sh[2] * zs));
      const T3 = toW(B3([tg[0], tg[1]], tg[2]), fB), S3 = [sh.x, sh.y, sh.d];
      const h0 = [-0.5, 0.7, 0.45 * zs], hn = AR.hint ? v3.add(v3.mul(h0, 1 - AR.hw), v3.mul([AR.hint[0], AR.hint[1], AR.hint[2] * zs], AR.hw)) : h0;
      const { E, T } = ik3(S3, T3, UPPER * AR.u, FORE * AR.f, toW(hn, fB), 1.1);   // raised poses scale the bones and steer the elbow
      return { zs, S: [S3, E, T].map((p) => ({ x: p[0], y: p[1], d: p[2] })), d: (S3[2] + T[2]) / 2 };
    });
    // scarf: the neck ring and the knot (at the front, a little to his left)
    const nk = Mb(NECK); R.neck = W([nk[0], nk[1], 0]);
    R.ring = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU; R.ring.push(W(B3([NECK[0] + 40 * Math.cos(a), NECK[1] + 4 * Math.sin(a) + pb.shY * 0.5], 34 * Math.sin(a)))); }
    R.knot = W(B3([NECK[0] + 36, NECK[1] + 10 + pb.shY * 0.5], 12 * raw.F));
    // scarf tails: chains hanging from the knot; gravity, the walk's drag, the wind and a flutter; springs through pc
    R.tails = [0, 1].map((i) => {
      const n = 6, L = (i ? 64 : 78) * (1 + 0.9 * clamp(pc.wind)), ds = L / n; let p = [R.knot.x, R.knot.y]; const pts = [p];
      const back = clamp(pc.drag * 0.8 + pc.wind * pc.wdir * 1.3, -1.3, 1.4) - pb.pitch * 0.5;   // + streams back
      R.tailBack = back;
      for (let k = 0; k < n; k++) { const f = k / (n - 1);
        let a = Math.PI / 2 + 0.25 * (i ? 1 : -1) * 0.4 - (pc.bx - pb.bx) * 0.02;
        a += back * 1.3 * (0.75 + 0.25 * f);
        a += pc.flut * (0.25 + 0.5 * f) * Math.sin(raw.tt * TAU * 2 + k * 0.9 + i * 2) + (pc.walkSw || 0) * 0.1 * f;
        p = [p[0] + Math.cos(a) * ds, p[1] + Math.sin(a) * ds]; pts.push(p); }
      // project the internal 'back' (-x) direction with the body yaw: in profile it is -x on screen
      const cb = Math.cos(fB); return pts.map(([x, y]) => [R.knot.x + (x - R.knot.x) * cb, y]);
    });
    // the coat's hem: a flared ring below the hips, swinging back with the drag / wind
    const hemBack = clamp(pc.drag * 0.3 + pc.wind * pc.wdir * 0.8 + (pc.bx - pb.bx) * 0.03, -1, 1.2) * 12 + pc.flut * 4;
    R.hem = { y: -64, back: hemBack };
    return R;
  }
  function rigFromState(st) { const p = fill(solveT(st, 0), st); p.st = st; return rig(p, p, p, p); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map();
    const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = fill(solveT(cur, 0), cur); raw.st = cur;
    const one = (k) => { const f = { ...cur, ...filtered(poseFn, t, K[k], since, cache), t }; const p = solveT(f, LAG[k]); p.tt = t - LAG[k]; return p; };
    return { R: rig(raw, one('head'), one('body'), one('cloth')), st: cur };
  }

  // ---------------------------------------------------------------- painting (internal: facing right)
  const fAt = (g, R, f) => { g.save(); g.translate(R.bc.x, R.bc.y); drawSprite(g, f); g.restore(); };
  // one form from several shapes: ink under-stroke, one OPAQUE fill of a material, its paint, a soft shading
  function form(g, R, shapes, mat, o = {}) {
    g.save();
    if (o.hide) { g.beginPath(); g.rect(-2000, -2000, 4000, 4000); g.arc(o.hide[0], o.hide[1], o.hide[2], 0, TAU); g.clip('evenodd'); }
    for (const sh of shapes) penLine(g, sh, { closed: true, color: INK, w: o.w || 3.4, alpha: 0.82, seed: o.seed || 3, weight: (u) => 0.55 + 0.6 * Math.max(0, Math.sin(u * TAU * 2 + 0.8)) });
    g.restore();
    g.save(); g.beginPath(); for (const sh of shapes) { g.moveTo(sh[0][0], sh[0][1]); for (const p of sh) g.lineTo(p[0], p[1]); g.closePath(); } g.clip();
    g.fillStyle = PAPER; g.fillRect(-2000, -2000, 4000, 4000); g.fillStyle = C[mat] || mat; g.fillRect(-2000, -2000, 4000, 4000);
    if (F_[mat]) { g.save(); g.globalAlpha *= MAT_A[mat] ?? 0.5; if (o.rel) drawSprite(g, F_[mat]); else fAt(g, R, F_[mat]); g.restore(); }
    if (o.paint) o.paint(g);
    if (o.light !== 0) { const b = o.box || [R.bc.x - 80, R.bc.y - 120, R.bc.x + 80, R.bc.y + 120], gr = g.createLinearGradient(b[0], b[1], b[2], b[3]);
      gr.addColorStop(0, 'rgba(255,246,226,0.14)'); gr.addColorStop(0.5, 'rgba(50,32,22,0)'); gr.addColorStop(1, `rgba(50,32,22,${o.shade ?? 0.24})`); g.fillStyle = gr; g.fillRect(-2000, -2000, 4000, 4000); }
    if (o.dark) { g.fillStyle = rgba('#2a1a12', o.dark); g.fillRect(-2000, -2000, 4000, 4000); }
    g.restore();
  }
  const pts2 = (S) => S.map((p) => [p.x, p.y]);
  function drawLeg(g, R, L, far) {
    const S = pts2(L.S), r = [16, 14, 12.5];
    const caps = [capsule(S[0], S[1], r[0], r[1]), capsule(S[1], S[2], r[1], r[2])];
    const lb = [Math.min(S[0][0], S[2][0]) - 20, S[0][1], Math.max(S[0][0], S[2][0]) + 20, S[2][1]];
    form(g, R, caps, 'trousers', { seed: 50 + L.zs, dark: far ? 0.12 : 0, box: [lb[2], lb[1], lb[0], lb[3]], hide: R.raw.sitG < 0.5 && R.raw.sitC < 0.5 ? [S[0][0], S[0][1], 16] : null });
    // a soft crease at the front of the knee
    const k = S[1], a1 = Math.atan2(S[0][1] - k[1], S[0][0] - k[0]), a2 = Math.atan2(S[2][1] - k[1], S[2][0] - k[0]), mid = Math.atan2(Math.sin(a1) + Math.sin(a2), Math.cos(a1) + Math.cos(a2));
    if (!far) penLine(g, [[k[0] + Math.cos(mid) * 4, k[1] + Math.sin(mid) * 4], [k[0] + Math.cos(mid) * 12, k[1] + Math.sin(mid) * 12]], { color: INK, w: 1.5, alpha: 0.45, weight: (u) => Math.sin(Math.PI * u) });
    // the boot: heel under the ankle, toe forward (forward = the foot's facing on screen), a turned-down cuff
    const cF = Math.cos(L.phiF), sF = Math.abs(Math.sin(L.phiF)), dir = cF >= 0 ? 1 : -1, len = lerp(12, 22, Math.abs(cF)), A = S[2];
    const ang = -L.toe * dir;
    const bpts = [[-11 + 4 * sF, 0], [-12, -11], [-6, -17], [6, -16], [len * 0.6, -12], [len, -6], [len + 2, 2], [len * 0.4, 4], [-8, 4]].map(([x, y]) => { const q = rot([x * dir, y], ang); return [A[0] + q[0], A[1] + ANK - 2 + q[1]]; });
    const boot = smooth(bpts, true, 4);
    form(g, R, [boot], 'boot', { w: 3, seed: 52 + L.zs, dark: far ? 0.12 : 0, shade: 0.2, paint: (gg) => pool(gg, A[0] + dir * 6, A[1] + 2, 10, 4, '#a88a70', 0.45) });
    const cuff = smooth([[A[0] - 13, A[1] - 7], [A[0] + 13, A[1] - 7], [A[0] + 12, A[1] + 1], [A[0] - 12, A[1] + 1]]);
    form(g, R, [cuff], 'boot', { w: 2, seed: 54 + L.zs, dark: far ? 0.12 : 0.05, shade: 0.1 });
  }
  const handOf = (A) => { const S = A.S, a = Math.atan2(S[2].y - S[1].y, S[2].x - S[1].x); return [S[2].x + Math.cos(a) * 9, S[2].y + Math.sin(a) * 9, a]; };
  function drawArm(g, R, A, far, sleeveMat) {
    const S = pts2(A.S), coat = sleeveMat === 'coat', dk = far ? 0.12 : 0;
    const a1 = Math.atan2(S[1][1] - S[0][1], S[1][0] - S[0][0]), a = Math.atan2(S[2][1] - S[1][1], S[2][0] - S[1][0]);
    // the sleeve: a full shoulder cap tapering to the elbow and on to a slightly narrower wrist (the shoulder's ink is
    // hidden inside the body so it grows out of it), shaded across its width: lit on top, darker underneath
    const r0 = coat ? 17 : 15, r1 = coat ? 13.5 : 12, r2 = coat ? 12.5 : 10.5;
    const caps = [capsule(S[0], S[1], r0, r1, 12), capsule(S[1], S[2], r1, r2, 12)];
    const nx = -Math.sin(a1), ny = Math.cos(a1), up = ny > 0 ? -1 : 1;   // the side of the sleeve facing up
    form(g, R, caps, sleeveMat, { seed: 60 + A.zs, dark: dk, hide: [S[0][0], S[0][1], r0 - 2], shade: 0.3,
      box: [S[1][0] + nx * up * r1, S[1][1] + ny * up * r1, S[1][0] - nx * up * r1, S[1][1] - ny * up * r1],
      paint: (gg) => { // a soft fold at the inside of the elbow and a seam round the shoulder
        const e = S[1], bis = Math.atan2(Math.sin(a1 + Math.PI) + Math.sin(a), Math.cos(a1 + Math.PI) + Math.cos(a));
        penLine(gg, [[e[0] + Math.cos(bis) * 3, e[1] + Math.sin(bis) * 3], [e[0] + Math.cos(bis) * 11, e[1] + Math.sin(bis) * 11]], { color: INK, w: 1.4, alpha: 0.45, weight: (u) => Math.sin(Math.PI * u) });
        if (coat) { const c0 = [S[0][0] + Math.cos(a1) * 9, S[0][1] + Math.sin(a1) * 9]; gg.save(); gg.strokeStyle = rgba(INK, 0.35); gg.lineWidth = 1.3; gg.beginPath(); gg.ellipse(c0[0], c0[1], 4, r0 * 0.95, a1, -Math.PI / 2, Math.PI / 2); gg.stroke(); gg.restore(); } } });
    // the cuff: a turned-back band at the wrist
    const ca = (d, w) => [S[2][0] + Math.cos(a) * d - Math.sin(a) * w, S[2][1] + Math.sin(a) * d + Math.cos(a) * w];
    const cw = r2 + 2.2, cuff = smooth([ca(-9, -cw), ca(1, -cw - 0.5), ca(2, 0), ca(1, cw + 0.5), ca(-9, cw), ca(-10, 0)], true, 3);
    form(g, R, [cuff], coat ? shade(C.coat, 0.18) : C.shirt, { w: 2, seed: 64 + A.zs, dark: dk, shade: 0.15, box: [S[2][0], S[2][1] - 10, S[2][0], S[2][1] + 10] });
    if (!coat) { const b = ca(-4, 0); g.fillStyle = C.button; g.beginPath(); g.arc(b[0], b[1], 2.2, 0, TAU); g.fill(); }
    // the paw: a round dark mitt coming out of the cuff, with a thumb on top
    const [hx, hy] = handOf(A), mitt = smooth(ellipse(hx, hy, 12, 10.5, 14).map(([x, y]) => { const dx = x - hx, dy = y - hy; return [hx + dx * Math.cos(a) - dy * Math.sin(a), hy + dx * Math.sin(a) + dy * Math.cos(a)]; }), true, 2);
    const th = up > 0 ? -1 : 1;
    // an open paw (reaching): three little fingers spread at its front
    if (A.zs > 0 && (R.raw.openN || 0) > 0.5) for (const k of [-0.55, 0, 0.55]) { const fx = hx + Math.cos(a + k) * 13, fy = hy + Math.sin(a + k) * 13; form(g, R, [ellipse(fx, fy, 4.6, 4.6, 10)], 'dark', { w: 1.8, seed: 66 + k * 10, shade: 0.1, box: [fx - 5, fy - 5, fx + 5, fy + 5] }); }
    form(g, R, [mitt, ellipse(hx + Math.cos(a + th * 1.3) * 9, hy + Math.sin(a + th * 1.3) * 9, 5, 5, 10)], 'dark', { w: 2.4, seed: 62 + A.zs, dark: far ? 0.1 : 0, shade: 0.2, box: [hx - 12, hy - 12, hx + 12, hy + 12] });
    A.hand = [hx, hy, a];
  }
  function coatGeom(R) { // the coat's silhouette: the torso spheres a little bigger, and the flared skirt down to the hem
    const sl = R.raw.coatSlide || 0;
    const sph = R.torso.map(([x, y, r]) => [x, y, r + 5]);
    // shrugged off the shoulders: the collar drops down the back, the hem stays put (a warp of the finished outline)
    const hy = R.hem.y + 110, f = (y) => Math.pow(clamp((hy - y) / (hy + 62)), 1.2), wp = sl > 0 ? ([x, y]) => [x - 20 * sl * f(y) * R.cB, y + 54 * sl * f(y)] : (p) => p;
    // the skirt: a frustum from the hips (y -70, r 52) to the hem (y -38, r 60), seen at the body yaw, with the swing
    const top = [], bot = [];
    for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, c = Math.cos(a), sn = Math.sin(a);
      const pT = R.W(R.B3([2 + 54 * c, -96], 48 * sn)), back = c < 0 ? -c : 0;
      const cut = CUT * Math.pow(Math.max(0, c), 1.6);   // a cutaway front: the hem sweeps up at the front so his knees show as he walks
      const pB = R.W(R.B3([4 + 44 * c - R.hem.back * (0.4 + 0.6 * back), R.hem.y - cut + 4 * back * R.hem.back / 14 - (c < -0.6 ? 6 * R.raw.wind : 0)], 42 * sn));
      top.push([pT.x - R.bc.x, pT.y - R.bc.y]); bot.push([pB.x - R.bc.x, pB.y - R.bc.y]); }
    // the outline of the skirt: the hull of the two rings
    const hull = convexHull(top.concat(bot));
    return { sph, hull, wp };
  }
  const CUT = 24;
  function convexHull(P) {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return smooth(lo.slice(0, -1).concat(up.slice(0, -1)), true, 3);
  }
  // a point on the torso's front surface (angle a from the front, toward us = +), for buttons and the coat opening
  const front = (R, y, a, rr = 56) => { const q = R.W(R.B3([4 + rr * Math.cos(a), y], rr * Math.sin(a))); return [q.x - R.bc.x, q.y - R.bc.y, q.d - R.W(R.B3([4, y], 0)).d]; };
  function drawTorso(g, R) {
    const ring = unionRing(R.torso, 0, 2);
    g.save(); g.translate(R.bc.x, R.bc.y);
    // the waistcoat and shirt (and trousers below the waist), seen whenever the coat is open or off
    const inner = (gg) => {
      const w = front(R, -66, 0); gg.save(); gg.fillStyle = C.trousers; gg.fillRect(-200, w[1], 400, 200); gg.globalAlpha = 0.6; drawSprite(gg, F_.trousers); gg.restore();
      gg.save(); gg.beginPath(); gg.rect(-200, -300, 400, 300 + w[1]); gg.clip(); gg.fillStyle = C.vest; gg.fillRect(-200, -300, 400, 400); drawSprite(gg, F_.vest); gg.restore();
      // the shirt's V and the waistcoat buttons
      const a0 = front(R, -168, 0.25), a1 = front(R, -168, -0.25), v = front(R, -132, 0);
      gg.fillStyle = C.shirt; gg.beginPath(); gg.moveTo(a0[0], a0[1]); gg.lineTo(v[0], v[1]); gg.lineTo(a1[0], a1[1]); gg.closePath(); gg.fill();
      penLine(gg, [[a0[0], a0[1]], [v[0], v[1]], [a1[0], a1[1]]], { color: INK, w: 1.5, alpha: 0.6 });
      for (const y of [-120, -100, -80]) { const b = front(R, y, 0.05); if (b[2] > -8) { gg.fillStyle = C.button; gg.beginPath(); gg.arc(b[0], b[1], 3.4, 0, TAU); gg.fill(); gg.strokeStyle = rgba(INK, 0.6); gg.lineWidth = 1; gg.stroke(); } }
      penLine(gg, [[-200, w[1]], [200, w[1]]], { color: INK, w: 1.5, alpha: 0.5 });
    };
    form(g, R, [ring], 'shirt', { rel: 1, seed: 70, box: [-60, -120, 60, 120], paint: inner });
    g.restore();
  }
  // resample a closed outline to n points by arc length, clockwise, starting at its top: two outlines then morph point to point
  function resample(P, n = 120) {
    let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }
    let Q = A < 0 ? P.slice().reverse() : P.slice(); let i0 = 0; Q.forEach((p, i) => { if (p[1] < Q[i0][1]) i0 = i; }); Q = Q.slice(i0).concat(Q.slice(0, i0));
    const L = [0]; for (let i = 1; i <= Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i % Q.length][0] - Q[i - 1][0], Q[i % Q.length][1] - Q[i - 1][1]));
    const out = []; let j = 0; for (let k = 0; k < n; k++) { const d = k / n * L[L.length - 1]; while (L[j + 1] < d) j++; const u = (d - L[j]) / ((L[j + 1] - L[j]) || 1), a = Q[j], b = Q[(j + 1) % Q.length]; out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); }
    return out;
  }
  // the coat held by the collar in his near paw, hanging small at his side (internal coords). Every part is a polygon so the
  // worn coat can morph into exactly this shape
  const HANG_K = 0.72;
  function heldCoat(R, hand) {
    const sw = clamp(-(R.pc.bx - R.pb.bx) * 0.02 + R.pc.wind * 0.3 * R.pc.wdir + (R.pc.walkSw || 0) * 0.08, -0.6, 0.6) + 0.12 * R.cB;
    const c = Math.cos(sw), sn = Math.sin(sw), T = ([x, y]) => [hand[0] + (x * c - y * sn) * HANG_K, hand[1] + 2 + (x * sn + y * c) * HANG_K];
    const body = smooth([[-14, -2], [14, -2], [28, 22], [34, 70], [36, 116], [4, 122], [-28, 118], [-32, 70], [-26, 22]], true, 4).map(T);
    const sleeve = smooth([[16, 14], [30, 24], [38, 60], [40, 92], [28, 94], [24, 58], [18, 34]], true, 3).map(T);
    const cuff = smooth([[27, 86], [41, 84], [42, 96], [28, 98]], true, 2).map(T);
    const collar = smooth([[-17, -4], [0, 10], [17, -4], [12, 14], [0, 20], [-12, 14]], true, 3).map(T);
    const front = [[-2, 8], [-4, 120]].map(T), buttons = [26, 50, 74, 98].map((y) => T([-10, y])), pocket = [[8, 84], [26, 82], [27, 92]].map(T);
    return { body, sleeve, cuff, collar, front, buttons, pocket };
  }
  function drawHeldCoatDetails(g, R, H, alpha = 1) {
    if (alpha <= 0.01) return;
    g.save(); g.globalAlpha *= alpha;
    penLine(g, smooth(H.front, false), { color: INK, w: 1.6, alpha: 0.6 });
    for (const b of H.buttons) { g.fillStyle = C.button; g.beginPath(); g.arc(b[0], b[1], 3.6, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.1; g.stroke(); }
    penLine(g, H.pocket, { color: INK, w: 1.4, alpha: 0.5 });
    form(g, R, [H.sleeve], 'coat', { w: 2.4, seed: 113, shade: 0.3, box: [H.sleeve[0][0] - 10, H.sleeve[0][1], H.sleeve[0][0] + 10, H.sleeve[0][1] + 60] });
    form(g, R, [H.cuff], shade(C.coat, 0.18), { w: 1.8, seed: 114, shade: 0.1 });
    form(g, R, [H.collar], shade(C.coat, 0.12), { w: 2, seed: 112, shade: 0.12 });
    g.restore();
  }
  function drawCoatOn(g, R, hand) {
    const { sph, hull, wp } = coatGeom(R), ring = unionRing(sph, 0, 3), open = Math.max(R.raw.open, R.raw.coatSlide);
    const m = R.raw.coat > 0.5 ? (R.raw.coatMorph || 0) : 1, H = m > 0 ? heldCoat(R, hand) : null;
    g.save(); g.translate(R.bc.x, R.bc.y);
    let outline = radialUnion([ring, hull]).map(wp);
    if (m > 0) { const A = resample(outline), B = resample(H.body.map(([x, y]) => [x - R.bc.x, y - R.bc.y])); outline = A.map((p, i) => [lerp(p[0], B[i][0], m), lerp(p[1], B[i][1], m)]); }
    const shapes = [outline], worn = clamp(1 - m / 0.3);
    // the opening at the front: two edges that part as he unbuttons (a wedge from the collar down)
    const edge = (sgn) => { const pts = []; for (let k = 0; k <= 8; k++) { const y = lerp(-170, R.hem.y - CUT - 2, k / 8), a = sgn * (0.06 + 0.42 * open * Math.sin(Math.PI * clamp(0.15 + k / 8 * 0.85)) ** 0.6); const q = front(R, y, a, 58 + (y > -74 ? (y + 74) * 0.25 : 0)), w = wp(q); pts.push([w[0], w[1], q[2]]); } return pts; };
    const eN = edge(1), eF = edge(-1);
    form(g, R, shapes, 'coat', { rel: 1, seed: 80, box: [-60, -110, 70, 110], shade: 0.28, paint: (gg) => {
      pool(gg, -20, -50, 34, 40, C.coatHi, 0.35);
      if (worn > 0) { gg.save(); gg.globalAlpha *= worn;
      if (open > 0.02) { // the waistcoat seen between the parted fronts
        const wedge = eN.map((p) => [p[0], p[1]]).concat(eF.slice().reverse().map((p) => [p[0], p[1]]));
        gg.save(); path(gg, smooth(wedge, true, 2)); gg.clip(); gg.fillStyle = C.vest; gg.fillRect(-300, -300, 600, 600); drawSprite(gg, F_.vest);
        const w = front(R, -66, 0); gg.fillStyle = C.trousers; gg.fillRect(-300, w[1], 600, 300);
        gg.fillStyle = rgba('#2a1a12', 0.25); gg.fillRect(-300, -300, 600, 600); gg.restore();
        penLine(gg, smooth(eF.map((p) => [p[0], p[1]]), false), { color: INK, w: 1.8, alpha: 0.7 });
      }
      penLine(gg, smooth(eN.map((p) => [p[0], p[1]]), false), { color: INK, w: 1.8, alpha: 0.75 });
      // buttons down the near front edge (brass), they swing open with it
      for (const k of [1, 3, 5, 7]) { const p = eN[k]; if (p[2] > -14) { gg.fillStyle = C.button; gg.beginPath(); gg.arc(p[0] + 6 * (open > 0.3 ? 0 : 1) * Math.sign(R.cB), p[1], 4.4, 0, TAU); gg.fill(); gg.strokeStyle = rgba(INK, 0.7); gg.lineWidth = 1.2; gg.stroke(); } }
      // a pocket flap on the near side
      const pk = wp(front(R, -76, 0.95)); if (front(R, -76, 0.95)[2] > -10) penLine(gg, [[pk[0] - 16, pk[1] - 4], [pk[0] + 14, pk[1] - 6], [pk[0] + 15, pk[1] + 8]], { color: INK, w: 1.5, alpha: 0.5 });
      gg.restore(); }
    } });
    furEdge(g, shapes[0], { color: shade(C.coat, 0.2), count: 30, len: 5, width: 1.2, alpha: 0.4, seed: s(81) });
    g.restore();
    if (H) drawHeldCoatDetails(g, R, H, clamp((m - 0.3) / 0.6));
  }
  function drawScarfRing(g, R) {
    const ring = R.ring, cd = R.neck.d;
    const band = []; for (const q of ring) if (q.d >= cd - 6) band.push([q.x, q.y]);
    if (band.length < 3) return;
    const sh = ribbon(band, 26, 26);
    form(g, R, [sh], 'scarf', { w: 2.8, seed: 90, shade: 0.2, box: [R.neck.x, R.neck.y - 14, R.neck.x, R.neck.y + 14], paint: (gg) => { for (let k = 2; k < band.length - 2; k += 3) { const p = band[k]; gg.strokeStyle = 'rgba(160,40,30,0.45)'; gg.lineWidth = 1.4; gg.beginPath(); gg.moveTo(p[0] - 2, p[1] - 11); gg.lineTo(p[0] + 2, p[1] + 11); gg.stroke(); } } });
    // the knot
    const kn = R.knot; form(g, R, [ellipse(kn.x, kn.y, 13, 11, 16)], 'scarf', { w: 2.6, seed: 91, shade: 0.25, box: [kn.x - 13, kn.y - 11, kn.x + 13, kn.y + 11] });
  }
  function drawScarfTails(g, R, which) {
    for (const i of which) {
      const pts = smooth(R.tails[i], false, 4), sh = ribbon(pts, 22, 20);
      form(g, R, [sh], 'scarf', { w: 2.6, seed: 92 + i, shade: 0.2, dark: i ? 0.1 : 0, paint: (gg) => { const n = pts.length; for (const f of [0.55, 0.7, 0.85]) { const p = pts[Math.round(f * (n - 1))], q = pts[Math.min(n - 1, Math.round(f * (n - 1)) + 1)], a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        gg.strokeStyle = 'rgba(245,225,210,0.6)'; gg.lineWidth = 2.4; gg.beginPath(); gg.moveTo(p[0] - Math.sin(a) * 11, p[1] + Math.cos(a) * 11); gg.lineTo(p[0] + Math.sin(a) * 11, p[1] - Math.cos(a) * 11); gg.stroke(); } } });
      const e = pts[pts.length - 1], p = pts[pts.length - 3], a = Math.atan2(e[1] - p[1], e[0] - p[0]);
      g.save(); g.strokeStyle = '#b8382e'; g.lineWidth = 3; g.lineCap = 'round';
      for (let k = -2; k <= 2; k++) { const bx = e[0] - Math.sin(a) * k * 4.5, by = e[1] + Math.cos(a) * k * 4.5, fa = a + k * 0.08 + (R.pc.flut || 0) * 0.3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(fa) * 12, by + Math.sin(fa) * 12); g.stroke(); }
      g.restore();
    }
  }

  // ---- THE HEAD: one form (the union of the model's spheres), one fill, one shading, one line
  function drawHead(g, R) {
    const h = R.head, P = h.P, phi = R.fH, pitch = h.pitch, sn = Math.sin(phi), c = Math.cos(phi), sg = c < 0 ? -1 : 1, F = R.F, t = R.raw.tt;
    const hp = (p) => headProj(p, pitch, phi);
    g.save(); g.translate(h.S.x, h.S.y); g.rotate(h.roll || 0);
    const sph = HEAD_S.map(([x, y, z, r]) => { const q = hp([x, y, z]); return [q.x, q.y, r]; });
    const ring = unionRing(sph, 0.012, 5);
    const lag = clamp(h.lagX * 0.03 + h.lagY * 0.02, -0.8, 0.8);
    // ears first (behind the head's silhouette, poking out above it: both always show), lifted a touch when surprised
    // (with the hat on they poke up beside its crown, over the brim: pushed out to either side so both always show)
    const earAt = (zs) => { const q = hp([EAR[0], EAR[1] - 4 * P.earUp, EAR[2] * zs + 4 * zs * P.earUp]); if (!P.hat) return q;
      const hc = hp(HAT0), side = Math.abs(sn) > 0.05 ? -zs * Math.sign(sn) : -zs, dx = q.x - hc.x;
      return { x: hc.x + side * Math.max(Math.abs(dx) * (Math.sign(dx) === side ? 1 : 0), 37), y: hc.y - 14 - 4 * P.earUp, d: q.d }; };
    const earDraw = (zs) => { const q = earAt(zs), e = ellipse(q.x, q.y - 3, EAR_R, EAR_R * 1.08, 18);
      g.save(); penLine(g, e, { closed: true, color: INK, w: 2.4, alpha: 0.85, seed: s(40) + zs }); path(g, e); g.fillStyle = C.dark; g.fill();
      g.strokeStyle = 'rgba(240,235,226,0.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y - 3, EAR_R * 0.7, EAR_R * 0.76, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.restore(); };
    if (!P.hat) for (const zs of [-1, 1]) earDraw(zs);
    // the one fill
    g.save(); path(g, ring); g.clip();
    g.fillStyle = PAPER; g.fillRect(-150, -150, 300, 300); g.fillStyle = C.fur; g.fillRect(-150, -150, 300, 300); g.save(); g.globalAlpha = 0.8; drawSprite(g, F_.fur); g.restore();
    // grey cheeks low at the back of the head (both sides, seen where they face us)
    for (const zs of [-1, 1]) { const q = hp([-14, 22, 38 * zs]); if (q.d > -20) pool(g, q.x, q.y + 14, 20, 14, C.cheek, 0.12 * clamp((q.d + 20) / 30)); }
    const bk = hp([-40, 10, 0]); pool(g, bk.x, bk.y, 30, 40, C.cheek, 0.5 * (1 - Math.abs(sn)));
    // the two stripes: soft black bands on the head's surface, from beside the nose back over the eyes to the ears
    for (const zs of [-1, 1]) {
      g.save(); g.filter = 'blur(1.2px)'; g.fillStyle = C.stripe; g.lineCap = 'round'; g.lineJoin = 'round';
      const Q = STRIPE.map(([x, y, z]) => hp([x, y, z * zs]));
      for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; if (Math.min(a.d, b.d) < -12) continue; g.strokeStyle = C.stripe; g.lineWidth = (STRIPE_W[i] + STRIPE_W[i + 1]) * 0.5 * 1.25 * lerp(0.6, 1, clamp((a.d + b.d) / 60 + 0.5));
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      g.restore();
    }
    // the white centre stripe painted over their inner edges, so the two never merge into a band across the face
    { g.save(); g.filter = 'blur(1px)'; g.lineCap = 'round'; g.lineJoin = 'round'; const Q = BLAZE.map((p) => hp(p));
      for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; if (Math.min(a.d, b.d) < -20) continue; g.strokeStyle = C.fur; g.lineWidth = (BLAZE_W[i] + BLAZE_W[i + 1]) * 0.5 * lerp(0.75, 1, Math.abs(sn)); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      g.restore(); }
    const gr = g.createLinearGradient(-CR, -CR, CR * 0.6, CR + 10); gr.addColorStop(0, 'rgba(255,250,240,0.14)'); gr.addColorStop(0.6, 'rgba(70,60,60,0)'); gr.addColorStop(1, 'rgba(70,60,60,0.2)');
    g.fillStyle = gr; g.fillRect(-150, -150, 300, 300);
    g.restore();
    furEdge(g, ring, { color: '#c8c0b4', count: 40, len: 6, width: 1.3, alpha: 0.7, seed: s(24) });
    penLine(g, ring, { closed: true, color: INK, w: 2.4, alpha: 0.85, seed: s(25), weight: (u) => 0.45 + 0.7 * Math.max(0, Math.sin(u * TAU * 2 + 0.6)) });
    // rosy cheeks
    for (const zs of [-1, 1]) { const q = hp([40, 20, zs * 34]); if (q.d > -6) pool(g, q.x, q.y, 13, 8, C.blush, (0.35 + 0.4 * clamp(P.blush - 0.5)) * clamp((q.d + 6) / 14)); }
    // eyes: equal buttons in the stripes on a small white ring; the far one slides round the rim
    const R0 = 7.6 * (1 + 0.16 * clamp(P.big)), eo = clamp(P.eye * (1 + 0.12 * clamp(P.big)) * (1 - P.lids * 0.5), 0, 1.1), happy = P.happy > 0.5 && P.sleepK < 0.5;
    const eyeAt = (zs) => {
      const q = hp([EYE[0], EYE[1], zs * EYE[2]]);
      if (q.d < -R0 * 1.6) return;
      let x = q.x, y = q.y;
      if (q.d < 0) { const L = Math.hypot(q.x, q.y) || 1, ai = Math.round(((Math.atan2(q.y, q.x) + TAU) % TAU) / TAU * NR) % NR, rimR = Math.hypot(...ring[ai]); const k = lerp(L, rimR + -q.d * 1.1, ease(-q.d / R0)) / L; x = q.x * k; y = q.y * k; }
      g.save(); if (q.d < R0 * 2.5) { path(g, ring); g.clip(); }
      // a dark button set in the black stripe (no white ring): a faint warm rim and the highlight make it read on the black
      const LID = 'rgba(236,228,214,0.92)';
      if (P.squint > 0.4 && !happy) { // chilly / yawning: squeezed shut against the wind (pale creases, drawn on the black)
        g.strokeStyle = LID; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 7, y - 2); g.quadraticCurveTo(x, y + 3, x + 7, y - 2); g.stroke();
        g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 9, y - 6); g.lineTo(x - 5, y - 4); g.moveTo(x + 9, y - 6); g.lineTo(x + 5, y - 4); g.stroke();
      } else if (happy || eo < 0.12) { g.strokeStyle = LID; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath();
        if (happy) g.arc(x, y + R0 * 0.7, R0 * 1.1, Math.PI * 1.2, Math.PI * 1.8); else g.arc(x, y - R0 * 0.6, R0 * 1.1, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
      } else { g.fillStyle = 'rgba(110,88,74,0.4)'; g.beginPath(); g.ellipse(x, y, R0 + 1.6, R0 * 0.95 * eo + 1.6, 0, 0, TAU); g.fill(); buttonEye(g, x, y, eo, { R: R0, happy }); }
      g.restore();
    };
    eyeAt(-sg); eyeAt(sg);
    // the nose: a round black button on the snout's tip
    const nq = hp(NOSE), nk = 0.75 + 0.25 * Math.abs(sn);
    g.save(); g.translate(nq.x, nq.y); g.scale(nk, 1);
    g.fillStyle = C.nose; g.beginPath(); g.ellipse(0, 0, 11, 9, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-3 * sg, -4, 3.5, 2, -0.2, 0, TAU); g.fill(); g.restore();
    // the one-piece mouth (hidden behind the scarf when it is wound up)
    const as = Math.abs(sn), mq = hp([lerp(60, MOUTH[0], as), lerp(26, MOUTH[1], as), 0]);
    if (P.scarfUp < 0.55) mouthDraw(g, mq.x, mq.y, 26, 0.7 + 0.3 * as, { open: clamp(P.mouth), smile: P.smile, oo: P.oo, tall: P.tall, wobble: P.wob });
    // the scarf wound up to his nose: a woolly red wrap over the lower face (only the nose and eyes peep out)
    if (P.scarfUp > 0.02) {
      const k = ease(P.scarfUp), lowY = lerp(64, 14, k);
      const wrap = HEAD_S.filter((q, i) => i !== 1).map(([x, y, z, r]) => { const q = hp([x * 0.98, y + 4, z]); return [q.x, q.y, r + 6]; });
      wrap.push([hp([0, 30, 0]).x, hp([0, 30, 0]).y, 60]);
      const wr = unionRing(wrap, 0, 9);
      g.save(); g.beginPath(); const cut = hp([0, lowY, 0]), cutF = hp([80, lowY + 2, 0]); g.moveTo(-200, 200); g.lineTo(-200, cut.y); g.lineTo(cut.x, cut.y); g.lineTo(cutF.x + 30 * sg, cutF.y); g.lineTo(200 * sg, cutF.y); g.lineTo(200 * sg, 200); g.closePath(); g.clip();
      penLine(g, wr, { closed: true, color: INK, w: 3, alpha: 0.85, seed: s(95) });
      g.save(); path(g, wr); g.clip(); g.fillStyle = PAPER; g.fillRect(-200, -200, 400, 400); g.fillStyle = C.scarf; g.fillRect(-200, -200, 400, 400); drawSprite(g, F_.scarf);
      for (let j = 0; j < 5; j++) { const yy = cut.y + 6 + j * 14; penLine(g, smooth([[-90, yy + 4], [0, yy + 9], [90, yy + 4]], false), { color: '#9a3028', w: 1.6, alpha: 0.6 }); }
      g.fillStyle = 'rgba(50,20,10,0.15)'; g.fillRect(-200, cut.y + 30, 400, 200); g.restore();
      g.restore();
      // the top edge of the wrap, rolled
      penLine(g, [[cut.x - 60, cut.y + 2], [cut.x, cut.y], [cutF.x + 6 * sg, cutF.y]], { color: INK, w: 2.4, alpha: 0.8 });
      // the nose drawn again over the wrap, peeping out
      g.save(); g.translate(nq.x, nq.y); g.scale(nk, 1); g.fillStyle = C.nose; g.beginPath(); g.ellipse(0, 0, 11, 9, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-3 * sg, -4, 3.5, 2, -0.2, 0, TAU); g.fill(); g.restore();
    }
    // the hat: on the brim's centre, tilted with the head; the feather on his LEFT at the back of the band
    if (P.hat) {
      for (const zs of [-1, 1]) earDraw(zs);
      const hq = hp(HAT0), fside = hp([-20, -40, 30 * F]).d >= hp([-20, -40, 0]).d ? 1 : -1;
      g.save(); g.translate(hq.x, hq.y); g.rotate(-pitch * 0.6); g.scale(1, 1 - 0.12 * P.hatSquash);
      hatRaw(g, { side: fside, fx: hp([-24, -40, 26 * F]).x - hq.x, lean: Math.cos(phi), lag: lag + (R.pc.drag || 0) * 0.3 + R.pc.wind * R.pc.wdir * 0.5, flutter: R.pc.flut || 0, squash: P.hatSquash, field: F_.hat });
      g.restore();
    }
    g.restore();
  }

  function drawHeld(g, R, hand, which = 'all') {
    const P = R.ph, [hx, hy] = hand;
    if (R.raw.hold.hat > 0.5 && which !== 'noHat') { const hf = R.raw.hatFar || 0, fh = R.farHand; const x = fh ? lerp(hx, fh[0], hf) : hx, y = fh ? lerp(hy, fh[1], hf) : hy; g.save(); g.translate(x + 4, y - 8); g.rotate(-0.4); g.scale(0.95, 0.95); hatRaw(g, { side: 1, field: F_.hat, flutter: R.pc.flut }); g.restore(); }
    if (which !== 'hat' && (P.prop === 'apple' || P.prop === 'appleBitten')) drawApple(g, hx + 4, hy - 16, 1, P.prop === 'appleBitten');
  }

  function paint(g, R) {
    const raw = R.raw;
    g.save(); g.scale(-R.F, 1);
    const coatOn = raw.coat > 0.5, holding = !coatOn && raw.hold.coat > 0.5, sitting = raw.sitG > 0.5 || raw.sitC > 0.5;
    const legs = R.legs.slice().sort((a, b) => a.d - b.d), arms = R.arms.slice().sort((a, b) => a.d - b.d);
    // the bowl / doze hands are in front of the body; elsewhere depth decides
    const farArm = arms[0], nearArm = arms[1];
    const sleeveN = coatOn && !raw.outN ? 'coat' : 'shirt', sleeveF = coatOn && !raw.outF ? 'coat' : 'shirt';
    const streaming = R.tailBack > 0.45;   // streaming back in the wind: both tails fly behind him
    drawScarfTails(g, R, streaming ? [1, 0] : [1]);
    drawArm(g, R, farArm, true, sleeveF); R.farHand = farArm.hand;
    drawLeg(g, R, legs[0], true);
    if (!sitting) drawLeg(g, R, legs[1], false);
    drawTorso(g, R);
    if (coatOn || holding) drawCoatOn(g, R, handOf(nearArm.zs > 0 ? nearArm : farArm));
    if (sitting) drawLeg(g, R, legs[1], false);
    if (raw.hold.hat > 0.5 && (raw.hatFar || 0) > 0.5) drawHeld(g, R, nearArm.hand || handOf(nearArm), 'hat');
    drawScarfRing(g, R);
    if (raw.armsBack > 0.3) { drawArm(g, R, nearArm, false, sleeveN); }
    drawHead(g, R);
    if (!streaming) drawScarfTails(g, R, [0]);
    if (raw.warmBowl > 0.5) { const hn = nearArm.S[2], hf = farArm.S[2]; drawBowl(g, (hn.x + hf.x) / 2 + 6, (hn.y + hf.y) / 2 - 4, 1); }
    if (!(raw.armsBack > 0.3)) drawArm(g, R, nearArm, false, sleeveN);
    drawHeld(g, R, nearArm.hand, (raw.hatFar || 0) > 0.5 ? 'noHat' : 'all');
    g.restore();
  }
  const toCaller = (R, p, o = {}) => { const k = o.scale ?? 1; return { x: (o.x ?? 0) + k * -R.F * p[0], y: (o.y ?? 0) + k * p[1] }; };
  const api = (fn) => ({ one: (st = {}, o) => fn(rigFromState(st), o), at: (poseFn, t, o = {}) => fn(rigAt(poseFn, t, o).R, o) });
  const H_ = api((R, o) => toCaller(R, [R.head.S.x, R.head.S.y], o));
  const HAT_ = api((R, o) => { const h = R.head, q = headProj(HAT0, h.pitch, R.fH), r = rot([q.x, q.y], h.roll || 0); return { ...toCaller(R, [h.S.x + r[0], h.S.y + r[1]], o), rot: -R.F * ((h.roll || 0) - h.pitch * 0.6) }; });
  const HN = api((R, o) => { const a = R.arms.slice().sort((p, q) => p.d - q.d); const hp = (A) => { const S = A.S, an = Math.atan2(S[2].y - S[1].y, S[2].x - S[1].x); return toCaller(R, [S[2].x + Math.cos(an) * 8, S[2].y + Math.sin(an) * 8], o); }; return { far: hp(a[0]), near: hp(a[1]) }; });
  const FT = api((R, o) => R.legs.slice().sort((p, q) => p.d - q.d).map((L) => ({ ...toCaller(R, [L.S[2].x, L.S[2].y + ANK], o), planted: L.planted })));
  return {
    STRIDE,
    draw(g, st = {}) { paint(g, rigFromState(st)); },
    drawAt(g, poseFn, t, o = {}) { paint(g, rigAt(poseFn, t, o).R); },
    head: H_.one, headAt: H_.at, hat: HAT_.one, hatAt: HAT_.at, hands: HN.one, handsAt: HN.at, feet: FT.one, feetAt: FT.at,
    shadow(g, st = {}, height = 0) {
      const k = 1 / (1 + Math.max(0, height) / 120), F = (st.face ?? FACE0) < 0 ? -1 : 1, w = 74 + 20 * clamp((st.sitGround || 0) + (st.sitChair || 0));
      g.save(); g.translate(0, height); g.globalAlpha *= 0.6 * k; pool(g, -F * 6, 3, w * (0.7 + 0.3 * k), 10, '#2a1e12', 0.45); g.restore();
    },
  };
}
