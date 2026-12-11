// cousins3: the two mice of "The Town Mouse and the Country Mouse", in the owner's approved designs
// (fables/_tcm/mice.js): the COUNTRY MOUSE (she) is option A "Hazel & gingham" (warm hazel fur, a green gingham pinafore
// with a scalloped hem, a cream apron with a pocket); the TOWN MOUSE (he) is option B "Sleek dandy" (glossy chestnut fur,
// a sky-blue waistcoat piped in cream, a white cravat with a gold pin, chest out and nose up, and a waistcoat pocket that
// a blackberry can be tucked into and patted).
//
// Built on mice3's machinery (same picture book: button eyes, pink ears and paws, line-and-wash fur, the body seen in
// profile that squeezes and hands over to a front view through a turn, a tail chain, distance-driven feet, rig3 springs),
// but mice3 itself is untouched (Belling the Cat uses it). What is new:
//  - ONE HEAD FORM (the owner's note): the head is a 3D model of spheres (cranium, back of the skull, two cheeks, and the
//    snout as a sweep of spheres shrinking to the nose) and is drawn EVERY FRAME as the projected UNION of those spheres:
//    one silhouette from crown to nose tip, one fur fill, one continuous shading, one ink line. There is no snout piece,
//    no seam and no tone change between snout and head, in profile, 3/4, front and all through the turn. Head pitch is a
//    true 3D rotation (nose up shows the chin from the front), roll is a 2D tilt.
//  - EQUAL EYES on one sphere: both buttons are always the same size and shape (never squeezed); the far one slides
//    round the cranium's rim and is cut by it as it goes behind (no pop, no squeeze).
//  - a pear body (narrow shoulders, round tummy) with a waist (apron strings / the waistcoat's points), short chunky
//    arms and legs; the dress hem and the waistcoat points swing on a spring (the lower body is drawn in bent strips).
//  - poses for every action in the script, props held by the paws (acorn, blackberry, barley grain, barley stalk, iced
//    cake, grape, a leaf with supper on it), the pocket berry, a lying-down sleep (on her side, head on a pillow, under a
//    thistledown coverlet), a head-and-paws draw for peeping, a near-arm-only draw for hugging.
//
// FACING: drawn facing LEFT, feet on the ground at y = 0, about 215 units tall (as mice3: mirror with scale(-1, 1)).
//   Next to the design gate: same units (the gate drew them at 1.75x). Walking moves the root LEFT.
//
//   const m = makeCousin3(res, seed, { who: 'country' | 'town' })
//   m.draw(g, st) / m.drawAt(g, poseFn, t, o)     o.since: earliest time sampled by the springs (the shot's start)
//        o.only: 'head'    draw just the head and the two paws gripping a rim under the chin (peeping out of a teacup /
//                          a mousehole: m.paws(st) gives the paws, put your rim there; 'paws' redraws just the paws
//                          over your rim)
//                'nearArm' draw just the near arm (hugging: draw mouse A, mouse B, then A's near arm again, over B)
//   m.STRIDE   travel per walk cycle: walk = distance / STRIDE, move the root LEFT by exactly that distance
//   m.feetAt / pawsAt / mouthAt / noseAt / headAt / propAt / pocketAt (poseFn, t, o)  -> page points
//        (feetAt -> [far, near] {x, y, planted}; pawsAt -> {near, far}); o = { x, y, scale, face } your transform
//        translate(x, y) scale(face * scale, scale). m.feet / paws / mouth / nose / head / prop / pocket (st, o): one state.
//   m.shadow(g, st, height)   soft ground shadow (draw first)
//   exports: STRIDE, walkRest(p), hopX(u), tumbleOffset(u, dist), drawProp(g, name, x, y, s), COUSINS (the outfits)
//
// ---- state (numbers; ease them. Weights 0..1. PHASES run 0 -> 1 once; <= 0 or >= 1 = not happening)
//   t          seconds (breathing, blinks, glances, ear flicks, whisker twitches, tail sway). life 0..1 idle life.
//   mouth 0..1 talking / lip-sync (one-piece mouth).  smile -0.4..1 (default 0.55; below 0 a small worried frown)
//   eye 0..1, noBlink, happy (smiling closed eyes), eyeBig, gaze -1..1 (down/up), browUp, sad, cheeks 0..1 (puffed)
//   headTilt rad (+ nose up, 3D), headRoll rad (sideways tilt), headTurn 0..1 (head yaw toward us), headX, headY
//   lean rad, crouch -0.5..1, bodyX, bodyY, earsBack, tailLift, tailCurl
//   turn 0..1  turn round through the front view (0.5); at 1 the picture is the mirrored turn-0 picture (swap the
//              transform, set turn 0 and a fresh since). Feet step round, never slide. Ease over ~1-1.4 s.
//   EXPRESSIONS (weights): happy, delight (wonder: big eyes, open smile, ears up), surprise (round eyes, little 'o'),
//              startle (surprise + a jump: arms up, tail up), worry (worried brows, small frown, ears back),
//              sniffy (disdain: nose in the air, eyes half-lidded, a pursed little mouth: comic, not mean),
//              thoughtful (eyes up and aside, head tilted, mouth pursed to one side), sleepy (heavy lids),
//              sleep (eyes closed, slow breath; standing / sitting: for lying down use curl), crumbs (cake crumbs on
//              the nose)
//   GAITS:     walk (cycles) + walkAmt 0..1; scurry 0..1 (with walk: the quick comic run, paws to the chest, tail
//              streaming); hop (phase; hopHeight default 40; hopFrom: start this high above the root and land on it =
//              hopping DOWN; move the root by hopX(u) * distance); tumble (phase: a somersault forward into the
//              mousehole; the rig travels tumbleDist (default 70) forward: when it reaches 1 move your root by
//              tumbleOffset(1, dist) and drop it to 0)
//   ARMS / ACTIONS (weights unless noted):
//              carry      both paws hold `prop` at the chest ('acorn' | 'blackberry' | 'grain' | 'barley' (a stalk over
//                         the shoulder) | 'cake' | 'grape' | 'leaf')
//              offer      both arms held out with `prop` (default 'leaf': supper on a green leaf)
//              nibble     (town) the near paw holds a barley grain under the nose: sniff and tiny nibbles (nibbling
//                         automatic; pair with sniffy, little finger out)
//              bite       PHASE (~1.6 s): a big bite of the iced cake (lift, chomp, puffed cheeks chewing); after it,
//                         prop 'cakeBitten' + crumbs: 1
//              eat        both paws hold `prop` (default 'grape') at the mouth, nibbling
//              present    the grand gesture: near arm swept out, palm up, far paw on the chest, chest out
//              bow        a deep bow: paw across the tummy, the other arm out behind with a flourish
//              tuck       PHASE (~1.4 s): the near paw shows the blackberry, then slips it into the waistcoat pocket
//                         (after it, set pocketBerry: 1 to keep it there)
//              pat        the near paw pats the pocket (patting automatic)
//              pocketBerry 0/1   the blackberry peeps out of the pocket (town)
//              wave, point (pointUp), explain, clap, cheer, shrug, cover (peek), tummy, shy (as mice3)
//              ride       sitting in a basket, paws on the rim, bumpety-bump (bump: cycles, default t * 2.4)
//              peep       crouched low behind a rim, paws up on it at the chin, eyes wide (use with only: 'head')
//              cower      hiding: crouched small, paws to the cheeks, ears flat, trembling
//              pitapat    the heart going pit-a-pat: a quick breathing pulse
//              think      thinking hard: paw on the chin, the other under the elbow (adds thoughtful)
//              hug        both arms forward round a partner, leaning in, nose to nose (see only: 'nearArm')
//              sit        sitting on the ground, feet out in front, tail round
//              curl       asleep LIKE A LITTLE PERSON, head on a pillow (drawn by the rig). blanket 1 (default):
//                         tucked in: the coverlet shows her curled body (hip hump, knees drawn up) and breathes, head in
//                         3/4 cheek-down on the pillow with happy closed eyes, paws on the coverlet's cuff by her chin,
//                         tail tip curling out at the foot end. blanket 0: lying on her side uncovered. Hold it (cut or
//                         dissolve into it).
//              yawn (phase), nod, shake, listen, toes, ceiling (as mice3)
import { wash, pool, ellipse, smooth, bbox, sprite, drawSprite, shadeEdge, glaze, furEdge, rgba, shade, tint, mix, clamp, lerp, ease,
  penLine, hatch, looseWash, blooms, soften, path, rng } from '../watercolor.js';
import { buttonEye, PAPER, INK } from './kit.js';
import { TAU, fr, easeInOut, bell, key, glance, event, kernel, makeFilter, ik2, tube, taper, rot, add } from './rig3.js';

// ---------------------------------------------------------------- geometry (internal space faces RIGHT; mirrored at the end)
// a pear: narrow shoulders, a round tummy, a soft bottom
const BODY = smooth([[-36, -10], [-45, -50], [-36, -92], [-12, -120], [14, -120], [32, -96], [42, -56], [36, -18], [16, -2], [-12, 1]]);
const FBODY = smooth([[-42, -8], [-47, -50], [-36, -92], [-18, -116], [0, -121], [18, -116], [36, -92], [47, -50], [42, -8], [0, 2]]);
const BP = [-3, -4], BC = [-3, -62], NP = [14, -114], NV0 = [6, -34];
const SH = [12, -100], SHZ = 22, ARM_A = 22, ARM_B = 21;
const HIP = [-4, -18], HIPZ = 12, FOOT_Z = 10, FOOT_X = -3;
const TAIL_ROOT = [-34, -22], TAIL_N = 16, TAIL_L = 150;
const FOOT = smooth([[-8, -7], [22, -9], [34, -2], [28, 4], [-8, 4]]);
const EAR = ellipse(0, 0, 21, 24, 24), EAR_IN = ellipse(1, 2, 13, 16, 20);
const CR = 34;                                   // cranium radius (head-local)
const EYE = [CR * Math.cos(0.18) * Math.cos(0.9), -CR * Math.sin(0.18), CR * Math.cos(0.18) * Math.sin(0.9)]; // azimuth ~52 deg
const NOSE = [67, 12, 0], MOUTH = [50, 25, 0];
const WAIST = -62;                               // below this the dress hem / waistcoat points swing on a spring

export const STRIDE = 44;
const LIFT = 10;
export const hopX = (u) => clamp((u - 0.34) / 0.38);
export const walkRest = (p) => Math.ceil(p * 2 - 1e-6) / 2;
const TUMBLE_X = [[0, 0], [0.15, 0.02], [0.4, 0.4], [0.7, 0.95], [0.8, 1], [1, 1]];
export const tumbleOffset = (u, dist = 70) => -dist * key(clamp(u), TUMBLE_X);

function walkFoot(q) {
  q = fr(q + 0.05) - 0.05;
  if (q < 0.55) return [-STRIDE * (q - 0.25), 0, 0];
  const u = (q - 0.55) / 0.4, s = Math.sin(Math.PI * u);
  return [-STRIDE * 0.3 + STRIDE * 0.6 * easeInOut(u), LIFT * s ** 0.8, 0.35 * s - 0.1 * Math.sin(TAU * u)];
}

// ---------------------------------------------------------------- the outfits (the approved gate designs)
function gingham(g, shape, col, step = 7) {
  const b = bbox(shape);
  g.save(); path(g, shape); g.clip(); g.fillStyle = rgba(col, 0.42);
  for (let x = b.x0 - step; x < b.x1 + step; x += step) g.fillRect(x, b.y0 - 4, step / 2, b.h + 8);
  for (let y = b.y0 - step; y < b.y1 + step; y += step) g.fillRect(b.x0 - 4, y, b.w + 8, step / 2);
  g.restore();
}
const cloth = (g, shape, col, sd, o = {}) => {
  wash(g, shape, { color: col, opacity: o.op ?? 0.95, seed: sd, under: true });
  if (o.pattern) o.pattern(g, shape);
  shadeEdge(g, shape, { color: shade(col, 0.55), alpha: o.sa ?? 0.38, width: o.sw ?? 10, dx: o.dx ?? -4, dy: o.dy ?? -2 });
};
const ink = (g, shape, o = {}) => penLine(g, shape, { closed: !o.open, w: o.w ?? 1.4, alpha: o.a ?? 0.7, color: INK });
function button(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 0.8; g.stroke(); g.fillStyle = 'rgba(255,250,220,0.8)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, 7); g.fill(); }
function pocketShape(cx, cy, w, h) { return smooth([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h * 0.3], [cx, cy + h / 2], [cx - w / 2, cy + h * 0.3]]); }
function pocket(g, cx, cy, w, h, col) {
  const p = pocketShape(cx, cy, w, h);
  wash(g, p, { color: col, opacity: 0.97, seed: 9, under: true }); shadeEdge(g, p, { color: shade(col, 0.4), alpha: 0.3, width: 4, dy: -2 });
  ink(g, p, { w: 1.1, a: 0.6 }); penLine(g, [[cx - w / 2, cy - h / 2 + 2], [cx + w / 2, cy - h / 2 + 2]], { w: 0.8, alpha: 0.4, color: INK });
}
function cravat(g, x, y, col, k) {
  g.save(); g.translate(x, y); g.scale(k, 1);
  const c = smooth([[-12, -8], [12, -8], [14, 4], [8, 18], [0, 24], [-8, 18], [-14, 4]]);
  wash(g, c, { color: col, opacity: 0.98, seed: 8, under: true });
  shadeEdge(g, c, { color: shade(col, 0.4), alpha: 0.4, width: 6, dy: -3 });
  for (const dx of [-5, 3]) penLine(g, [[dx, -4], [dx + 1, 16]], { w: 0.8, alpha: 0.35, color: INK });
  ink(g, c, { w: 1.1 });
  g.fillStyle = '#d8b050'; g.beginPath(); g.arc(0, 6, 2.6, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 0.6; g.stroke();
  g.restore();
}
function bowKnot(g, x, y, col, k = 1) { // apron strings tied in a small bow (at the back in profile)
  g.save(); g.translate(x, y); g.scale(k, 1);
  for (const s of [-1, 1]) { const l = smooth([[0, 0], [s * 9, -6], [s * 11, 1], [s * 8, 5]]); wash(g, l, { color: col, opacity: 0.97, seed: 3, under: true }); ink(g, l, { w: 1 }); }
  for (const s of [-1, 1]) penLine(g, [[0, 1], [s * 3, 9], [s * 5, 14]], { w: 2.4, color: col, alpha: 1 });
  const kn = ellipse(0, 0, 3.2, 3.4, 10); wash(g, kn, { color: shade(col, 0.08), opacity: 1, seed: 4, under: true }); ink(g, kn, { w: 0.9 });
  g.restore();
}

// pocket spots (body-local): profile [x, y] on the near side (z), and the front sprite's x (near side = -x in front)
const TOWN_POCKET = { p: [6, -54], z: 26, fx: -25, w: 17, h: 10 };
export const COUSINS = {
  country: {
    name: 'Country Mouse: "Hazel & gingham"', fur: '#b07a4e', belly: '#f4e4cc', headScale: 1.1, earScale: 1.0, tailScale: 1.0,
    dress: '#6f9a5c', check: '#f4f0dc', apron: '#f4ecd8', hem: '#f6eedc', posture: { lean: 0.02, headTilt: 0.02, crouch: 0 },
    paintProfile(g, s, O) {
      const D = smooth([[-44, -54], [-30, -90], [18, -96], [36, -64], [45, -14], [-47, -14]]);
      cloth(g, D, O.dress, s(81), { pattern: (gg, sh) => gingham(gg, sh, O.check, 7) });
      const ap = smooth([[6, -88], [32, -84], [43, -40], [43, -16], [12, -16], [7, -56]]); cloth(g, ap, O.apron, s(82), { sw: 6 }); ink(g, ap, { w: 1.2, a: 0.6 });
      pocket(g, 30, -40, 15, 13, O.apron);
      penLine(g, [[-30, -90], [-18, -110]], { w: 5, color: O.dress, alpha: 0.95 }); penLine(g, [[18, -96], [12, -114]], { w: 5, color: O.dress, alpha: 0.95 });
      ink(g, D, { w: 1.5 });
      penLine(g, [[-43, -60], [8, -62]], { w: 3, color: O.apron, alpha: 0.95 }); penLine(g, [[-43, -58.5], [8, -60.5]], { w: 0.7, color: INK, alpha: 0.35 }); // apron strings: a waist
      bowKnot(g, -42, -60, O.apron, 0.8);
      for (let x = -46; x <= 44; x += 9) { g.fillStyle = rgba(O.hem, 0.95); g.beginPath(); g.arc(x, -14, 3.4, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 0.6; g.stroke(); }
    },
    paintFront(g, s, O) {
      const D = smooth([[-48, -12], [-40, -58], [-26, -92], [26, -92], [40, -58], [48, -12]]);
      cloth(g, D, O.dress, s(91), { pattern: (gg, sh) => gingham(gg, sh, O.check, 7), dx: 0, dy: -6, sw: 12 });
      const ap = smooth([[-19, -88], [19, -88], [22, -58], [28, -16], [-28, -16], [-21, -58]]); cloth(g, ap, O.apron, s(92), { dx: 0, dy: -4, sw: 6 }); ink(g, ap, { w: 1.2, a: 0.6 });
      pocket(g, 9, -40, 17, 14, O.apron);
      for (const sx of [-1, 1]) penLine(g, [[sx * 26, -92], [sx * 18, -112]], { w: 5, color: O.dress, alpha: 0.95 });
      ink(g, D, { w: 1.5 });
      penLine(g, [[-41, -60], [41, -60]], { w: 3, color: O.apron, alpha: 0.95 }); penLine(g, [[-41, -58.5], [41, -58.5]], { w: 0.7, color: INK, alpha: 0.3 });
      for (let x = -46; x <= 46; x += 9.2) { g.fillStyle = rgba(O.hem, 0.95); g.beginPath(); g.arc(x, -12, 3.4, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 0.6; g.stroke(); }
    },
  },
  town: {
    name: 'Town Mouse: "Sleek dandy"', fur: '#8a5c3e', belly: '#f2dcc4', headScale: 1.1, earScale: 0.95, tailScale: 1.15,
    waistcoat: '#5f86c6', trim: '#f6eedc', neck: '#fbf6ec', buttons: '#d8b050', posture: { lean: -0.07, headTilt: 0.16, crouch: -0.12 },
    pocket: TOWN_POCKET,
    paintProfile(g, s, O) {
      const WP = smooth([[-40, -42], [-34, -92], [-10, -116], [16, -116], [34, -92], [42, -56], [41, -28], [28, -34], [14, -24], [-18, -28]]);
      cloth(g, WP, O.waistcoat, s(86), { sa: 0.45 });
      wash(g, smooth([[16, -116], [32, -102], [38, -76], [31, -62], [21, -82]]), { color: '#f6f0e2', opacity: 0.97, seed: s(87) });
      penLine(g, [[16, -114], [13, -72], [26, -32]], { w: 1.4, alpha: 0.7, color: INK });
      penLine(g, [[16, -114], [13, -72], [26, -32]], { w: 1.7, alpha: 0.85, color: O.trim });
      penLine(g, [[-18, -28], [14, -24], [28, -34], [41, -28]], { w: 1.7, alpha: 0.85, color: O.trim });
      for (const y of [-80, -64, -48]) button(g, 18, y, 3.2, O.buttons);
      const P = O.pocket; pocket(g, P.p[0], P.p[1], P.w, P.h, shade(O.waistcoat, 0.08));
      ink(g, WP, { w: 1.5 });
      cravat(g, 30, -106, O.neck, 0.6);
    },
    paintFront(g, s, O) {
      const WF = smooth([[-45, -38], [-39, -94], [-16, -118], [16, -118], [39, -94], [45, -38], [30, -20], [14, -30], [0, -18], [-14, -30], [-30, -20]]);
      cloth(g, WF, O.waistcoat, s(96), { dx: 0, dy: -6, sw: 12, sa: 0.45 });
      wash(g, smooth([[-12, -118], [12, -118], [6, -74], [0, -56], [-6, -74]]), { color: '#f6f0e2', opacity: 0.97, seed: s(97) });
      for (const sx of [-1, 1]) { penLine(g, [[sx * 12, -116], [sx * 3, -64], [sx * 8, -28]], { w: 1.3, alpha: 0.6, color: INK }); penLine(g, [[sx * 12, -116], [sx * 3, -64], [sx * 8, -28]], { w: 1.7, alpha: 0.85, color: O.trim }); }
      penLine(g, [[-30, -20], [-14, -30], [0, -18], [14, -30], [30, -20]], { w: 1.7, alpha: 0.85, color: O.trim });
      for (const y of [-80, -64, -48]) button(g, -5, y, 3.2, O.buttons);
      const P = O.pocket; pocket(g, P.fx, P.p[1], P.w - 1, P.h, shade(O.waistcoat, 0.08));
      ink(g, WF, { w: 1.5 });
      cravat(g, 0, -108, O.neck, 1);
    },
  },
};

// ---------------------------------------------------------------- props (drawn centred at x, y; s = scale)
export function drawProp(g, name, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.rot || 0); g.lineCap = 'round'; g.lineJoin = 'round';
  const inkS = (w = 1.1, a = 0.7) => { g.strokeStyle = rgba(INK, a); g.lineWidth = w; g.stroke(); };
  if (name === 'acorn') {
    g.beginPath(); g.ellipse(0, 3, 7, 9, 0, 0, TAU); g.fillStyle = '#b8823e'; g.fill(); g.save(); g.clip(); pool(g, -2, 0, 5, 7, '#e8b870', 0.7); pool(g, 3, 8, 6, 5, '#7a4a1c', 0.4); g.restore(); inkS();
    g.beginPath(); g.ellipse(0, -4, 8.5, 5, 0, Math.PI, TAU); g.quadraticCurveTo(0, -1, -8.5, -4); g.fillStyle = '#8a6a44'; g.fill(); inkS();
    g.strokeStyle = 'rgba(60,40,20,0.45)'; g.lineWidth = 0.6; for (let k = -6; k <= 6; k += 3) { g.beginPath(); g.moveTo(k, -8); g.lineTo(k + 1.5, -2); g.stroke(); }
    g.beginPath(); g.moveTo(0, -9); g.lineTo(1.5, -13); g.strokeStyle = '#6a4a2a'; g.lineWidth = 1.6; g.stroke();
  } else if (name === 'blackberry') {
    const R = rng(3), r = 7;
    for (let i = 0; i < 11; i++) { const a = i * 2.4, d = i ? r * 0.56 : 0; g.fillStyle = mix('#3a1e3a', '#6a3a6a', R()); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d * 0.95, r * 0.46, 0, TAU); g.fill(); g.strokeStyle = 'rgba(30,10,30,0.4)'; g.lineWidth = 0.5; g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(-r * 0.35, -r * 0.35, r * 0.18, 0, TAU); g.fill();
    g.strokeStyle = '#6a8a3a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -r * 0.8); g.lineTo(1, -r * 1.45); g.stroke();
    g.fillStyle = '#7a9a4a'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 2.5, -r * 0.85, 2.6, 1.2, sx * 0.5, 0, TAU); g.fill(); }
  } else if (name === 'grain') {
    g.beginPath(); g.ellipse(0, 0, 3.2, 5.6, 0.3, 0, TAU); g.fillStyle = '#e0b860'; g.fill(); inkS(0.9, 0.6);
    g.strokeStyle = 'rgba(150,110,40,0.7)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-1.5, -4.6); g.lineTo(-4, -12); g.stroke();
  } else if (name === 'barley') { // a stalk: from the paws (0, 0) up and back over the shoulder
    g.strokeStyle = '#b8964a'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 18); g.quadraticCurveTo(-14, -36, -52, -84); g.stroke();
    for (let k = 0; k < 9; k++) { const u = k / 9, px = lerp(-44, -72, u), py = lerp(-72, -112, u);
      for (const sd of [-1, 1]) { g.save(); g.translate(px + sd * 2.5, py); g.rotate(-0.35 + sd * 0.45); g.beginPath(); g.ellipse(0, 0, 2.6, 4.6, 0, 0, TAU); g.fillStyle = '#e4c06c'; g.fill(); g.strokeStyle = 'rgba(140,100,40,0.6)'; g.lineWidth = 0.6; g.stroke(); g.restore(); }
      g.strokeStyle = 'rgba(170,130,60,0.6)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(px, py - 3); g.lineTo(px - 9, py - 16); g.stroke(); }
  } else if (name === 'cake' || name === 'cakeBitten') {
    const body = [[-11, -4], [11, -4], [10, 9], [-10, 9]];
    g.save();
    if (name === 'cakeBitten') { g.beginPath(); g.rect(-40, -40, 80, 80); g.arc(10, -6, 7, 0, TAU); g.arc(4, -9, 5, 0, TAU); g.clip('evenodd'); }
    path(g, body); g.fillStyle = '#f2dcaa'; g.fill(); inkS();
    g.beginPath(); g.moveTo(-12, -4); g.quadraticCurveTo(-12, -12, 0, -12); g.quadraticCurveTo(12, -12, 12, -4); g.lineTo(9, 1); g.quadraticCurveTo(7, -1, 5, 2); g.quadraticCurveTo(2, 0, -1, 3); g.quadraticCurveTo(-5, 0, -8, 2); g.lineTo(-12, -4);
    g.fillStyle = '#f4b8c4'; g.fill(); inkS(1, 0.6);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-4, -9, 4, 1.4, -0.1, 0, TAU); g.fill();
    g.restore();
    if (name === 'cake') { g.beginPath(); g.arc(0, -14, 3.6, 0, TAU); g.fillStyle = '#d0303a'; g.fill(); inkS(0.8, 0.6); }
    else { g.fillStyle = '#f2dcaa'; for (const [cx, cy] of [[6, -2], [9, 2]]) { g.beginPath(); g.arc(cx, cy, 1, 0, TAU); g.fill(); } }
  } else if (name === 'grape') {
    g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fillStyle = '#9ab85a'; g.fill(); g.save(); g.clip(); pool(g, -2, -2, 5, 5, '#e6f0b0', 0.7); pool(g, 3, 4, 6, 5, '#5a7a2a', 0.4); g.restore(); inkS();
    g.strokeStyle = '#7a6a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -7); g.lineTo(1, -11); g.stroke();
  } else if (name === 'grapePurple') { // a purple grape, as the bowl's (an oval with ink and a highlight)
    g.beginPath(); g.ellipse(0, 0, 6.4, 7.6, 0, 0, TAU); g.fillStyle = '#7a4a8a'; g.fill(); g.save(); g.clip(); pool(g, -2, -2, 4, 5, '#b080c0', 0.5); pool(g, 3, 4, 5, 4, '#4a2a5a', 0.45); g.restore();
    g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(-2, -3, 1.8, 0, TAU); g.fill();
    g.strokeStyle = '#7a6a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -7.6); g.lineTo(1, -11); g.stroke();
  } else if (name === 'leaf') { // a clean green leaf with supper on it: barley, two shiny acorns, the plumpest blackberry
    const L = smooth([[-34, 0], [-14, -7], [16, -6], [36, -1], [16, 6], [-14, 7]]);
    wash(g, L, { color: '#7aa25a', opacity: 0.96, seed: 12, under: true }); penLine(g, L, { closed: true, w: 1.3, alpha: 0.7, color: INK });
    penLine(g, [[-38, 1], [34, -1]], { w: 0.9, alpha: 0.45, color: '#3e5e2a' });
    drawProp(g, 'grain', -18, -6, 0.9); drawProp(g, 'grain', -12, -8, 0.9, { rot: 0.6 });
    drawProp(g, 'acorn', -2, -9, 0.75); drawProp(g, 'acorn', 9, -8, 0.75, { rot: 0.3 }); drawProp(g, 'blackberry', 21, -8, 0.95);
  }
  g.restore();
}
// the little thistledown coverlet and the pillow (baked once)
function bakeBed(res, seed) {
  // the coverlet's top follows her lying body (a hill over the hip, lower at the feet and the shoulder), softly scalloped
  const bump = []; const N = 30;
  for (let i = 0; i <= N; i++) { const u = i / N, x = lerp(-126, 26, u);
    const hill = 14 * Math.exp(-(((u - 0.4) / 0.34) ** 2)) + 14 * Math.sin(u * Math.PI) ** 0.5;
    bump.push([x, -66 - hill + 2.2 * Math.abs(Math.sin(u * Math.PI * 11))]); }
  const cov = smooth(bump.concat([[36, -40], [30, 2], [-118, 4], [-134, -30]]));
  const blanket = sprite(bbox(cov), res, (g) => {
    wash(g, cov, { color: '#f6f0e4', opacity: 1, under: PAPER, seed: seed + 1 });
    shadeEdge(g, cov, { color: '#9a8aa8', alpha: 0.35, width: 16, dy: -6 });
    const r2 = rng(seed + 5);
    for (let k = 0; k < 16; k++) { const x = lerp(-110, 20, r2()), y = lerp(-60, -10, r2()); // thistle seeds: a tiny seed with a feathery parachute
      g.strokeStyle = 'rgba(150,130,150,0.45)'; g.lineWidth = 0.7; for (let j = -3; j <= 3; j++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + j * 2.4, y - 8 + Math.abs(j) * 0.8); g.stroke(); }
      g.fillStyle = 'rgba(140,110,90,0.6)'; g.beginPath(); g.ellipse(x, y + 2, 1, 2, 0, 0, TAU); g.fill(); }
    furEdge(g, cov, { color: '#ffffff', count: 140, len: 5, width: 1.6, alpha: 0.85, seed: seed + 2 });
    penLine(g, cov, { closed: true, w: 1.4, alpha: 0.55, color: INK });
  }, { granulate: false });
  const PL = smooth([[-36, -14], [-30, -30], [0, -34], [32, -30], [38, -14], [32, 2], [0, 4], [-32, 2]]);
  const pillow = sprite(bbox(PL), res, (g) => {
    wash(g, PL, { color: '#f4ece0', opacity: 1, under: PAPER, seed: seed + 3 });
    shadeEdge(g, PL, { color: '#a89078', alpha: 0.35, width: 10, dy: -4 });
    for (let x = -26; x <= 26; x += 13) { g.fillStyle = 'rgba(200,150,160,0.5)'; g.beginPath(); g.arc(x, -15, 2.4, 0, TAU); g.fill(); } // little sprigs
    penLine(g, PL, { closed: true, w: 1.4, alpha: 0.65, color: INK });
  }, { granulate: false });
  // the tucked-in coverlet: it takes the shape of her curled body underneath (shoulder, a little dip at the waist, the hip
  // hump, the knees drawn up towards her chest, the feet tucked at the far end); its cuff is turned down under her chin
  const TK = smooth([[44, -4], [46, -40], [38, -62], [24, -72], [6, -70], [-14, -74], [-34, -86], [-56, -94], [-80, -88],
    [-100, -68], [-114, -44], [-118, -18], [-110, 2], [-50, 5], [10, 4]]);
  const tucked = sprite(bbox(TK), res, (g) => {
    wash(g, TK, { color: '#f6f0e4', opacity: 1, under: PAPER, seed: seed + 7 });
    g.save(); path(g, TK); g.clip();
    // a soft lilac shadow in the fold in front of the drawn-up thigh, and light on the top of the hip
    const sh = smooth([[-66, -84], [-46, -54], [-18, -36], [12, -28], [12, -8], [-30, -10], [-60, -36], [-80, -68]]);
    path(g, sh); g.fillStyle = 'rgba(150,135,170,0.14)'; g.filter = 'blur(4px)'; g.fill(); g.filter = 'none';
    const hl = g.createRadialGradient(-58, -76, 2, -58, -76, 34); hl.addColorStop(0, 'rgba(255,255,255,0.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(-100, -120, 90, 90);
    g.restore();
    shadeEdge(g, TK, { color: '#9a8aa8', alpha: 0.3, width: 14, dy: -6 });
    const r2 = rng(seed + 9);
    for (let k = 0; k < 9; k++) { const x = lerp(-100, 26, r2()), y = lerp(-56, -12, r2());
      g.strokeStyle = 'rgba(150,130,150,0.42)'; g.lineWidth = 0.7; for (let j = -3; j <= 3; j++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + j * 2.2, y - 7 + Math.abs(j) * 0.7); g.stroke(); }
      g.fillStyle = 'rgba(140,110,90,0.6)'; g.beginPath(); g.ellipse(x, y + 2, 1, 2, 0, 0, TAU); g.fill(); }
    // the fold over the thigh and drawn-up knees, and the turned-down cuff under her chin
    penLine(g, [[-66, -84], [-54, -58], [-32, -40], [-6, -32], [16, -28]], { w: 1.1, alpha: 0.4, color: '#6a5a78' });
    penLine(g, [[-102, -50], [-88, -36], [-72, -28]], { w: 0.9, alpha: 0.3, color: '#6a5a78' });
    penLine(g, [[44, -46], [30, -54], [14, -57], [-2, -56]], { w: 1.1, alpha: 0.45, color: '#6a5a78' });
    furEdge(g, TK, { color: '#ffffff', count: 110, len: 4.5, width: 1.5, alpha: 0.85, seed: seed + 10 });
    penLine(g, TK, { closed: true, w: 1.4, alpha: 0.55, color: INK });
  }, { granulate: false });
  return { blanket, pillow, tucked };
}

// ---------------------------------------------------------------- painting helpers
function furry(res, shape, col, sd, o = {}) {
  return sprite(bbox(shape), res, (g) => {
    wash(g, shape, { color: PAPER, opacity: 1, under: PAPER, seed: sd, edge: 0 });
    looseWash(g, shape, col, { opacity: 0.88, seed: sd + 1, shift: 2, reserves: 1 });
    if (o.blooms) blooms(g, shape, o.blooms, { n: 5, seed: sd + 2, alpha: 0.28 });
    if (o.paint) o.paint(g);
    shadeEdge(g, shape, { color: '#3a2a1e', alpha: 0.32, width: 12, dy: o.sdy ?? -5 });
    soften(g, 0.9 * res);
    if (o.after) o.after(g);
    hatch(g, shape, { color: '#4a3a2e', count: o.hatch || 60, len: 6, width: 0.7, alpha: 0.4, seed: sd + 3, dir: () => Math.PI });
    furEdge(g, shape, { color: col, count: o.fur ?? 30, len: 5, width: 1.4, alpha: 0.7, seed: sd + 4 });
    penLine(g, shape, { closed: true, color: INK, w: 1.8, alpha: 0.8, seed: sd + 5, weight: (t) => 0.3 + 0.8 * Math.max(0, Math.sin(t * Math.PI * 2)) });
  }, { seed: sd + 6, grain: 0.12 });
}
// a square of fur paint (the head is clipped out of it every frame)
function furField(res, col, belly, sd) {
  const F = [[-90, -90], [90, -90], [90, 90], [-90, 90]];
  return sprite(bbox(F), res, (g) => {
    g.fillStyle = PAPER; path(g, F); g.fill();
    looseWash(g, F, col, { opacity: 0.9, seed: sd + 1, shift: 2, reserves: 0 });
    blooms(g, F, [tint(col, 0.12), shade(col, 0.1)], { n: 9, size: 0.16, seed: sd + 2, alpha: 0.26 });
    soften(g, 0.9 * res);
    hatch(g, F, { color: '#4a3a2e', count: 150, len: 6, width: 0.7, alpha: 0.32, seed: sd + 3, dir: () => Math.PI });
  }, { seed: sd + 6, grain: 0.12, margin: 0 });
}
// the union of circles [x, y, r] as ONE soft ring round the origin (every sphere contains / sweeps from the origin)
const NR = 220;
function unionRing(ells) {
  const r = new Float64Array(NR);
  for (let i = 0; i < NR; i++) {
    const a = i / NR * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (const [ex, ey, rr] of ells) { const b = dx * ex + dy * ey, D = b * b - (ex * ex + ey * ey - rr * rr); if (D < 0) continue; const s = b + Math.sqrt(D); if (s > r[i]) r[i] = s; }
  }
  let cur = r;
  for (let pass = 0; pass < 2; pass++) { // soften the joins: a circular blur that only ADDS (fills the necks, never eats the forms)
    const out = new Float64Array(NR);
    for (let i = 0; i < NR; i++) { let m = 0, w = 0; for (let k = -7; k <= 7; k++) { const ww = 8 - Math.abs(k); m += cur[(i + k + NR) % NR] * ww; w += ww; } out[i] = Math.max(cur[i], m / w * 0.99); }
    cur = out;
  }
  const pts = []; for (let i = 0; i < NR; i++) pts.push([Math.cos(i / NR * TAU) * cur[i], Math.sin(i / NR * TAU) * cur[i]]);
  return pts;
}
// the radius of a closed outline round a centre, at NB evenly spaced angles (for the body's turn blend)
const NB = 160;
function polarRing(shape, c) {
  const r = new Float64Array(NB);
  for (let i = 0; i < NB; i++) {
    const a = i / NB * TAU, dx = Math.cos(a), dy = Math.sin(a);
    for (let k = 0; k < shape.length; k++) {
      const p = shape[k], q = shape[(k + 1) % shape.length], ex = q[0] - p[0], ey = q[1] - p[1], px = p[0] - c[0], py = p[1] - c[1];
      const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const tt = (px * ey - py * ex) / den, u = (px * dy - py * dx) / den;
      if (tt > 0 && u >= 0 && u <= 1 && tt > r[i]) r[i] = tt;
    }
  }
  return r;
}
const RING_P = polarRing(BODY, BC), RING_F = polarRing(FBODY, [0, BC[1]]);
// the head model (head-local, facing right, y down, z toward the viewer at yaw 0): spheres [x, y, z, r]
function headSpheres(cheek) {
  const L = [[0, 0, 0, CR], [-12, -1, 0, 30]];
  const cz = 12 + 6 * cheek, cr = 21.5 + 4.5 * cheek;
  L.push([8, 12, cz, cr], [8, 12, -cz, cr]);
  const N = 10;
  for (let i = 0; i < N; i++) { const s = i / (N - 1); L.push([lerp(12, 59, s), lerp(3, 12, s), 0, lerp(29, 9.5, Math.pow(s, 0.72))]); }
  return L;
}

// ---- the mouth: a smile line (frown below 0) that opens into ONE D-shaped mouth, or a little 'o' (ant3's)
function mouthDraw(g, x, y, w, k, M) {
  const open = clamp(M.open), sm = clamp(M.smile, -0.4, 1), oo = clamp(M.oo);
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  const inkS = () => { g.strokeStyle = rgba(INK, 0.85); g.lineWidth = 1.6; g.stroke(); };
  const hw = w * (0.42 + 0.06 * open), lift = w * 0.1 * sm, curve = w * 0.32 * sm;
  if (oo > 0.35 && open < 0.85) {
    const rx = w * (0.14 + 0.06 * oo + 0.06 * open), ry = w * (0.16 + 0.08 * oo + 0.16 * open);
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); g.fillStyle = '#6b2a24'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, ry * 1.3, rx, ry * 0.6, 0, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, ry * 0.5, rx, ry, 0, 0, TAU); inkS();
  } else if (open > 0.04) {
    const top = lerp(curve * 0.9, w * 0.06, clamp(open * 2)), d = Math.max(top + w * 0.08, w * (0.12 + 0.6 * open)) + Math.max(0, lift);
    const sh = () => { g.beginPath(); g.moveTo(-hw, -lift); g.quadraticCurveTo(0, top, hw, -lift); g.quadraticCurveTo(hw * 0.85, d, 0, d); g.quadraticCurveTo(-hw * 0.85, d, -hw, -lift); g.closePath(); };
    sh(); g.fillStyle = '#6b2a24'; g.fill(); g.save(); g.clip(); g.fillStyle = '#e48a80'; g.beginPath(); g.ellipse(0, d, hw * 0.6, (d - top) * 0.5, 0, 0, TAU); g.fill(); g.restore();
    sh(); inkS();
  } else {
    const ws = hw * (M.narrow ?? 1);
    g.beginPath(); g.moveTo(-ws, -lift * 0.8); g.quadraticCurveTo(0, curve * (M.narrow ?? 1), ws, -lift * 0.8); inkS();
  }
  g.restore();
}

// ---------------------------------------------------------------- the pose solver
const DEF = { life: 1, eye: 1, smile: 0.55, hopHeight: 40, hopFrom: 0, tumbleDist: 70 };
const PHASES = new Set(['hop', 'tumble', 'yawn', 'walk', 'bite', 'tuck', 'clapPhase', 'bump']);
const filtered = makeFilter(PHASES, DEF);
const ARMW = ['wave', 'point', 'explain', 'clap', 'cheer', 'shrug', 'cover', 'tummy', 'shy', 'yawnW', 'air', 'back', 'sitW', 'scurry',
  'carry', 'offer', 'nibble', 'biteW', 'eat', 'present', 'bow', 'tuckW', 'pat', 'ride', 'peep', 'cower', 'think', 'hug', 'startle', 'ball'];
const SELF = ['wave', 'point', 'explain', 'clap', 'cheer', 'shrug', 'cover', 'tummy', 'shy', 'carry', 'offer', 'nibble', 'eat', 'present', 'bow', 'pat', 'ride', 'peep', 'cower', 'think', 'hug'];

function solve(st, O, dl = 0) {
  const t = (st.t || 0) - dl, sz = O.size || 1, sd = O.seed || 0;
  const v = (k) => st[k] ?? DEF[k] ?? 0, c = (k) => clamp(v(k));
  const P = {
    lean: v('lean'), bx: v('bodyX'), by: v('bodyY'), sq: v('crouch') * 0.3, sxm: 0,
    nvx: v('headX'), nvy: v('headY'), ha: v('headTilt'), hturn: v('headTurn'), roll: v('headRoll'),
    eye: v('eye'), happy: v('happy'), big: v('eyeBig'), gaze: v('gaze'), brow: v('browUp'), sad: v('sad'), mouth: v('mouth'), smile: v('smile'),
    oo: 0, narrow: 1, mx: 0, sly: 0, cheek: v('cheeks'), crumbs: c('crumbs'), mdeep: 1,
    earBack: v('earsBack'), earPerk: 0, flickN: 0, flickF: 0, whisk: 0, sniff: 0,
    tLift: v('tailLift'), tCurl: v('tailCurl'), tSway: 0, tWrap: 0, tDrag: 0, tFlat: 0,
    rdx: 0, rdy: 0, gy: 0, air: 0, shUp: 0, breathA: 1, breathR: 1, pulse: 0, spin: 0, W: {}, A: {},
  };
  const W = P.W;
  for (const k of ARMW) W[k] = 0;
  for (const k of SELF) W[k] = c(k);
  P.A.pointUp = v('pointUp'); P.A.peek = c('peek'); P.A.prop = st.prop;
  const hop = v('hop'), tum = v('tumble'), sit = Math.max(c('sit'), W.ride), curl = c('curl'), yawn = v('yawn'), bite = v('bite'), tuck = v('tuck');
  const wa = c('walkAmt'), scurry = c('scurry');
  const busy = clamp(Math.max(on(hop), on(tum), curl, on(yawn) * 0.8, wa * 0.6, W.cover, c('toes'), c('ceiling'), on(bite), on(tuck) * 0.7,
    v('turn') > 0 && v('turn') < 1 ? 1 : 0, c('nod'), c('shake'), W.bow, W.cower, W.nibble * 0.6, W.eat * 0.6, W.hug, W.peep * 0.5));
  const life = clamp(v('life')) * (1 - busy);
  const pos = O.posture || {}, pk = 1 - Math.max(curl, W.bow, W.cower, on(tum));
  P.lean += (pos.lean || 0) * pk; P.ha += (pos.headTilt || 0) * pk; P.sq += (pos.crouch || 0) * 0.3 * pk;

  // -- idle life
  const g1 = glance(t, 2.3, 3 + sd, 0.45), g2 = glance(t + 0.9, 3.4, 5 + sd, 0.6);
  P.ha += life * (0.06 * g1 + 0.02); P.hturn += life * 0.07 * Math.max(0, g2); P.nvx += life * 1.5 * g2; P.gaze += life * 0.25 * g1;
  P.lean += life * 0.018 * Math.sin(t * TAU * 0.11 + sd);
  const bl = event(t, 3.7, 0.2, 41 + sd);
  if (!st.noBlink && bl >= 0 && !(st.eyeBig > 0.3) && !(st.surprise > 0.3)) P.eye *= 1 - Math.sin(Math.PI * bl) ** 0.6;
  const fN = event(t + 1.3, 5.3, 0.4, 19 + sd), fF = event(t + 2.9, 6.7, 0.4, 23 + sd);
  if (fN >= 0) P.flickN += Math.sin(Math.PI * fN) * Math.sin(fN * TAU * 1.5) * 0.35;
  if (fF >= 0) P.flickF += Math.sin(Math.PI * fF) * Math.sin(fF * TAU * 1.5) * 0.35;
  const sn = event(t + 0.4, 4.1, 0.7, 31 + sd);
  if (sn >= 0) { const e = Math.sin(Math.PI * sn); P.sniff += e * Math.sin(t * TAU * 7); P.whisk += e * 0.5 * Math.sin(t * TAU * 7 + 0.6); P.ha += life * e * 0.04; }
  P.whisk += 0.08 * Math.sin(t * TAU * 0.37);
  P.tCurl += 0.25 * Math.sin(t * TAU * 0.17 + 1) + 0.12 * Math.sin(t * TAU * 0.29);
  P.tLift += 0.06 * Math.sin(t * TAU * 0.13 + 2);
  P.tSway += Math.sin(t * TAU * 0.21);

  // -- expressions
  const max = (k, x) => { P[k] = Math.max(P[k], x); };
  const dl8 = c('delight'), sur = Math.max(c('surprise'), c('startle')), stl = c('startle'), wor = c('worry'), snf = c('sniffy'), tho = Math.max(c('thoughtful'), W.think), slp = c('sleepy'), asl = c('sleep');
  if (dl8 > 0) { max('big', 0.6 * dl8); P.brow += 0.5 * dl8; max('mouth', 0.4 * dl8); P.smile = lerp(P.smile, 1, dl8); P.earPerk += 0.6 * dl8; P.ha += 0.08 * dl8; P.tLift += 0.2 * dl8; }
  if (sur > 0) { max('big', sur); P.brow += sur; max('oo', sur); max('mouth', 0.3 * sur); P.smile = lerp(P.smile, 0.15, sur); P.earPerk += 0.8 * sur; P.earBack -= 0.3 * sur; }
  if (stl > 0) { P.by -= 7 * stl; P.lean -= 0.1 * stl; P.ha += 0.1 * stl; P.tLift += 0.6 * stl; W.startle = stl; P.tCurl -= 0.6 * stl; }
  if (wor > 0) { max('sad', wor); P.smile = lerp(P.smile, -0.3, wor); max('big', 0.3 * wor); P.earBack += 0.5 * wor; P.ha -= 0.06 * wor; P.tCurl += 0.5 * wor; }
  if (snf > 0) { P.ha += 0.3 * snf; P.eye *= 1 - 0.42 * snf; max('sly', snf); P.brow += 0.7 * snf; P.smile = lerp(P.smile, 0.12, snf); P.narrow = lerp(P.narrow, 0.45, snf); P.earBack += 0.15 * snf; P.lean -= 0.04 * snf; P.mx += 1.5 * snf; P.hturn -= 0.04 * snf; }
  if (tho > 0) { P.gaze += 0.9 * tho; P.hturn += 0.12 * tho; P.roll += 0.14 * tho; P.smile = lerp(P.smile, 0.2, tho); P.narrow = lerp(P.narrow, 0.5, tho); P.mx += 4 * tho; P.ha += 0.06 * tho; P.brow += 0.3 * tho; }
  if (slp > 0) { P.eye *= 1 - 0.58 * slp; max('sly', 0.5 * slp); P.smile = lerp(P.smile, 0.45, slp); P.earBack += 0.35 * slp; P.ha -= 0.1 * slp; P.nvy += 3 * slp; P.breathR *= 1 - 0.3 * slp; }

  // -- walking / scurrying
  if (wa > 0) {
    const ph = v('walk'), s2 = Math.cos(ph * 2 * TAU);
    P.by -= wa * (2 + 2.5 * (1 + 1.6 * scurry) * (0.5 - 0.5 * s2));
    P.lean += wa * (0.05 + 0.02 * Math.sin(ph * TAU));
    P.ha -= wa * 0.03 * s2; P.nvy += wa * 1.5 * s2;
    P.A.swing = wa * Math.sin(ph * TAU) * (1 - scurry);
    P.tDrag += wa * 0.5; P.tCurl += wa * 0.15 * Math.sin(ph * TAU * 2 - 1);
    P.flickN += wa * 0.12 * s2; P.flickF += wa * 0.12 * s2;
  }
  if (scurry > 0) { P.lean += scurry * 0.3; P.nvx += scurry * 6; P.nvy += scurry * 10; P.ha += scurry * 0.22; P.earBack += scurry * 0.6; W.scurry = scurry; P.tDrag += scurry; P.tLift -= scurry * 0.05; max('big', 0.3 * scurry); }

  // -- hop (hopFrom: start up there, land on the root)
  if (hop > 0 && hop < 1) {
    const u = hop, H = v('hopHeight') / sz, F0 = v('hopFrom') / sz, hx = hopX(u);
    P.sq += key(u, [[0, 0], [0.26, 0.32], [0.33, -0.22], [0.42, -0.08], [0.6, 0], [0.72, 0.04], [0.78, 0.3 + 0.004 * F0], [0.9, -0.03], [1, 0]]);
    P.lean += key(u, [[0, 0], [0.26, 0.16], [0.36, -0.12], [0.55, 0], [0.7, 0.1], [0.8, 0.1], [1, 0]]);
    let y = -F0 * (1 - hx);
    if (u > 0.34 && u < 0.72) { const s = (u - 0.34) / 0.38; y -= H * 4 * s * (1 - s); }
    P.rdy += y; P.gy = -F0 * (1 - hx);
    P.air = Math.max(P.air, key(u, [[0.33, 0], [0.4, 1], [0.66, 1], [0.72, 0]]));
    W.back += key(u, [[0, 0], [0.26, 1], [0.34, 0]]);
    W.air += key(u, [[0.28, 0], [0.4, 1], [0.62, 0.7], [0.76, 0], [1, 0]]);
    P.earBack += key(u, [[0.3, 0], [0.42, 0.7], [0.65, 0.4], [0.8, 0], [0.86, 0.3], [1, 0]]);
    P.tLift += key(u, [[0, 0], [0.26, 0.15], [0.4, -0.25], [0.66, 0.1], [0.78, 0.35], [1, 0]]);
    P.nvy += key(u, [[0, 0], [0.26, 6], [0.36, -6], [0.6, 0], [0.78, 7], [1, 0]]);
    P.ha += key(u, [[0, 0], [0.26, -0.08], [0.4, 0.1], [0.7, -0.05], [1, 0]]);
    max('big', bell(u, 0.3, 0.8) * 0.6);
  }
  // -- tumble: a somersault forward (rolled into a ball), a plop, a dizzy little wobble
  if (tum > 0 && tum < 1) {
    const u = tum, ball = key(u, [[0, 0], [0.12, 0.3], [0.22, 1], [0.66, 1], [0.78, 0], [1, 0]]);
    P.spin = TAU * key(u, [[0.15, 0], [0.7, 1]]);
    P.rdx += v('tumbleDist') / sz * key(u, TUMBLE_X);
    P.sq += 0.75 * ball + key(u, [[0.7, 0], [0.76, 0.25], [0.86, 0], [1, 0]]); P.ballK = ball;
    P.nvy += 30 * ball; P.nvx -= 6 * ball; P.ha -= 0.5 * ball; P.lean += 0.25 * ball;
    P.air = Math.max(P.air, ball); W.ball = ball; P.tWrap = Math.max(P.tWrap, ball);
    P.earBack += 0.8 * ball; P.eye *= 1 - 0.9 * ball;
    P.rdy -= 6 * Math.sin(Math.PI * clamp((u - 0.2) / 0.5));
    const dz = bell(u, 0.72, 1); P.roll += 0.18 * dz * Math.sin(u * 40); P.happy = Math.max(P.happy, dz); max('mouth', 0.25 * dz);
  }

  // -- sit (and ride: sitting in a basket, bumpety-bump)
  if (sit > 0) { P.sq += sit * 0.16; P.lean -= sit * 0.1; P.by += sit * 1; P.tFlat += sit; W.sitW = sit * (1 - W.ride); P.nvx -= sit * 2; P.ha += sit * 0.05; }
  if (W.ride > 0) { const r = W.ride, b = v('bump') || t * 2.4, k = Math.abs(Math.sin(Math.PI * b)) ** 0.7;
    P.rdy -= r * 7 * k; P.sq -= r * 0.04 * k; P.flickN += r * 0.3 * Math.sin(Math.PI * b * 2); P.flickF -= r * 0.3 * Math.sin(Math.PI * b * 2 + 0.5); P.nvy -= r * 2 * k; P.lean += r * 0.12; }

  // -- looking at the toes / up / listen / nod / shake
  const toes = c('toes'), ceil = c('ceiling'), listen = c('listen');
  if (toes > 0) { P.ha -= toes * 0.5; P.nvy += toes * 7; P.nvx += toes * 3; P.gaze -= toes * 1.2; P.eye *= 1 - 0.15 * toes; P.lean += toes * 0.06; P.earBack += toes * 0.3; }
  if (ceil > 0) { P.ha += ceil * 0.6; P.nvx -= ceil * 5; P.nvy -= ceil * 2; P.gaze += ceil * 1.2; P.lean -= ceil * 0.07; P.hturn += ceil * 0.06; }
  if (listen > 0) { P.earPerk += listen; P.lean += listen * 0.06; P.nvx += listen * 4; P.ha -= listen * 0.04; P.hturn += listen * 0.05; }
  const nod = c('nod'), shake = c('shake');
  if (nod > 0) { const s = Math.sin(t * TAU * 1.7); P.ha -= nod * (0.06 + 0.12 * s); P.nvy += nod * 2 * s; P.eye *= 1 - nod * 0.1; }
  if (shake > 0) { const s = Math.sin(t * TAU * 2.0); P.hturn += shake * 0.11 * s; P.ha -= shake * 0.06; P.earBack += shake * 0.2; P.flickN += shake * 0.12 * s; P.flickF -= shake * 0.12 * s; }

  // -- gestures and actions that drive the face and body too
  if (W.cheer > 0) { const w = W.cheer, b = Math.abs(Math.sin(t * TAU * 1.5)); P.happy = Math.max(P.happy, w * 0.9); max('mouth', w * (0.45 + 0.15 * b)); P.smile = lerp(P.smile, 1, w); P.by -= w * 4 * b; P.ha += w * 0.14; P.earPerk += w * 0.6; P.tLift += w * 0.3; }
  if (W.clap > 0) { const w = W.clap, cp = st.clapPhase ?? t * 2.4; P.A.clapPhase = cp; P.happy = Math.max(P.happy, w * 0.6); max('mouth', w * 0.3); P.smile = lerp(P.smile, 1, w); P.tLift += w * 0.15; }
  if (W.shrug > 0) { const w = W.shrug; P.shUp += w * 6; P.ha += w * 0.08; P.hturn += w * 0.08; P.brow += w * 0.8; P.smile = lerp(P.smile, 0.3, w); P.nvy += w * 3; }
  if (W.cover > 0) { const w = W.cover; P.ha -= w * 0.22; P.nvy += w * 10; P.lean += w * 0.04; P.earBack += w * 0.4; P.eye *= 1 - w * (1 - P.A.peek); }
  if (W.shy > 0) { const w = W.shy; P.ha -= w * 0.16; P.hturn += w * 0.14; P.earBack += w * 0.45; P.smile = lerp(P.smile, 0.6, w); P.gaze -= w * 0.3; P.tCurl += w * 0.6; }
  if (W.explain > 0) { const w = W.explain; P.ha += w * 0.05 * Math.sin(t * TAU * 0.7); P.brow += w * 0.3 * (0.5 + 0.5 * Math.sin(t * TAU * 0.7)); }
  if (W.point > 0) { const w = W.point; P.ha += w * 0.1 * (P.A.pointUp || 0); P.lean += w * 0.04; P.brow += w * 0.3; }
  if (W.wave > 0) { const w = W.wave; P.shUp += 5 * w; P.happy = Math.max(P.happy, w * 0.3); P.smile = lerp(P.smile, 0.9, w); P.hturn += w * 0.1; }
  if (W.carry > 0) { const w = W.carry; P.ha -= 0.04 * w; P.smile = lerp(P.smile, 0.75, w); P.tLift += 0.1 * w; }
  if (W.offer > 0) { const w = W.offer; P.lean += 0.06 * w; P.hturn += 0.06 * w; P.smile = lerp(P.smile, 0.9, w); P.ha -= 0.04 * w; P.brow += 0.3 * w; }
  if (W.nibble > 0) { const w = W.nibble, ph = v('nibblePhase') || t * 4.5, b = Math.max(0, Math.sin(ph * TAU)) ** 2;
    max('mouth', w * 0.16 * b); P.oo = Math.max(P.oo, 0.5 * w * b); P.nvy += 6 * w; P.nvx -= 6 * w; P.shUp += 4 * w; P.nvx += w * 1.5 * b; P.whisk += w * 0.6 * Math.sin(ph * TAU * 2); P.sniff += w * Math.sin(ph * TAU * 2); P.ha += 0.06 * w; P.A.pinky = w; }
  if (W.eat > 0) { const w = W.eat, ph = v('eatPhase') || t * 3.2, b = Math.max(0, Math.sin(ph * TAU)); max('mouth', w * 0.2 * b); max('cheek', 0.5 * w); P.nvy += 8 * w; P.nvx -= 6 * w; P.ha -= 0.08 * w; P.shUp += 4 * w; P.happy = Math.max(P.happy, w * 0.8 * (b > 0.5 ? 0 : 1)); P.nvx += w * 2 * b; P.ha -= 0.05 * w; P.smile = lerp(P.smile, 0.8, w); }
  if (bite > 0 && bite < 1) { const u = bite, ch = Math.max(0, Math.sin((u - 0.45) * TAU * 3.2));
    W.biteW = key(u, [[0, 0], [0.12, 1], [0.6, 1], [0.8, 0.6], [1, 0.6]]);
    max('mouth', key(u, [[0.15, 0], [0.3, 0.85], [0.38, 0.85], [0.42, 0], [1, 0]]) + 0.12 * ch * bell(u, 0.42, 1)); P.oo = 0;
    max('cheek', key(u, [[0.38, 0], [0.45, 1], [0.85, 0.8], [1, 0.4]]));
    max('big', key(u, [[0.15, 0], [0.3, 0.6], [0.4, 0], [1, 0]])); P.happy = Math.max(P.happy, key(u, [[0.42, 0], [0.5, 1], [0.95, 1], [1, 0]]));
    P.lean += 0.08 * bell(u, 0.15, 0.5); P.nvy += 6 * bell(u, 0.1, 0.7); P.nvx -= 4 * bell(u, 0.1, 0.7); P.shUp += 4 * bell(u, 0.1, 0.7); P.ha -= 0.1 * bell(u, 0.15, 0.45); P.earPerk += 0.6 * bell(u, 0.4, 1);
    P.A.bitten = u > 0.38 ? 1 : 0; P.crumbs = Math.max(P.crumbs, clamp((u - 0.38) / 0.06)); }
  if (W.present > 0) { const w = W.present; P.lean -= 0.12 * w; P.ha += 0.18 * w; P.happy = Math.max(P.happy, w); max('mouth', 0.3 * w); P.smile = lerp(P.smile, 1, w); P.hturn += 0.1 * w; P.tLift += 0.4 * w; P.tCurl += 0.5 * w; P.shUp += 2 * w; }
  if (W.bow > 0) { const w = W.bow; P.lean += 0.55 * w; P.ha -= 0.25 * w; P.happy = Math.max(P.happy, w); P.smile = lerp(P.smile, 0.9, w); P.nvx += 4 * w; P.tLift += 0.7 * w; P.tCurl += 0.8 * w; P.sq += 0.05 * w; }
  if (tuck > 0 && tuck < 1) { const u = tuck, look = bell(u, 0.2, 0.85);
    W.tuckW = key(u, [[0, 0], [0.12, 1], [0.8, 1], [1, 0]]);
    P.ha -= 0.28 * look; P.nvy += 4 * look; P.gaze -= 0.9 * look; P.smile = lerp(P.smile, 0.9, bell(u, 0.5, 1)); P.hturn += 0.18 * bell(u, 0.55, 1);
    P.A.tuck = u; P.A.berryHeld = u < 0.56 ? 1 : 0; P.A.berryIn = u >= 0.56 ? 1 : 0; P.brow += 0.4 * bell(u, 0.55, 1); }
  if (W.pat > 0) { const w = W.pat; P.happy = Math.max(P.happy, w * 0.9); P.smile = lerp(P.smile, 1, w); P.ha -= 0.06 * w; P.hturn += 0.08 * w; P.A.patPhase = v('patPhase') || t * 2.6; }
  if (W.peep > 0) { const w = W.peep; P.sq += 0.12 * w; P.nvy += 4 * w; P.nvx += 4 * w; max('big', 0.5 * w); P.earPerk += 0.5 * w; P.ha -= 0.05 * w; P.hturn += 0.2 * w; P.smile = lerp(P.smile, 0.4, w); }
  if (W.cower > 0) { const w = W.cower, tr = Math.sin(t * TAU * 9);
    P.sq += 0.26 * w; P.lean += 0.06 * w + 0.012 * w * tr; P.nvy += 8 * w; P.ha -= 0.12 * w; P.earBack += 0.9 * w; max('big', 0.6 * w); max('sad', 0.8 * w);
    P.smile = lerp(P.smile, -0.25, w); P.tWrap = Math.max(P.tWrap, 0.7 * w); P.hturn += 0.18 * w; P.flickN += 0.06 * w * tr; }
  if (W.think > 0) { const w = W.think, tap = Math.max(0, Math.sin(t * TAU * 1.3)) ** 4; P.A.tap = tap * w; }
  if (W.hug > 0) { const w = W.hug; P.lean += 0.16 * w; P.hturn += 0.22 * w; P.nvx += 9 * w; P.nvy += 2 * w; P.ha -= 0.04 * w; P.happy = Math.max(P.happy, w); P.smile = lerp(P.smile, 0.95, w); P.tLift += 0.3 * w; P.tCurl += 0.6 * w; P.earBack += 0.2 * w; }
  const pit = c('pitapat');
  if (pit > 0) { const b = Math.max(0, Math.sin(t * TAU * 2.6)) ** 6; P.pulse = pit * b; P.nvy -= 1.2 * pit * b; P.whisk += 0.4 * pit * b; }

  // -- yawn (phase)
  if (yawn > 0 && yawn < 1) {
    const u = yawn;
    max('mouth', key(u, [[0, 0], [0.15, 0.2], [0.3, 1], [0.6, 1], [0.75, 0.1], [0.82, 0.25], [0.9, 0]])); P.mdeep = lerp(1, 1.3, key(u, [[0.2, 0], [0.3, 1], [0.6, 1], [0.75, 0]]));
    P.ha += key(u, [[0, 0], [0.15, -0.05], [0.32, 0.38], [0.6, 0.42], [0.8, 0.02], [1, 0]]);
    P.eye *= 1 - key(u, [[0.15, 0], [0.3, 1], [0.64, 1], [0.8, 0.5], [0.9, 0.3], [1, 0]]);
    P.sq += key(u, [[0, 0], [0.15, 0.08], [0.32, -0.14], [0.6, -0.16], [0.78, 0.04], [1, 0]]);
    P.earBack += key(u, [[0.2, 0], [0.32, 0.8], [0.62, 0.8], [0.8, 0]]);
    W.yawnW = key(u, [[0.12, 0], [0.32, 1], [0.6, 1], [0.8, 0]]);
  }

  // -- breathing (and asleep)
  P.breath = Math.sin(t * TAU * 0.3 * P.breathR) * P.breathA;
  if (asl > 0) { P.eye *= 1 - key(asl, [[0, 0], [0.5, 1]]); P.happy *= 1 - asl; P.big *= 1 - asl; P.mouth *= 1 - asl; P.oo *= 1 - asl; P.smile = lerp(P.smile, 0.7, asl); P.gaze *= 1 - asl;
    P.earBack += 0.35 * asl; P.breath = lerp(P.breath, 2.2 * Math.sin(t * TAU * 0.19), asl); P.whisk *= 1 - 0.7 * asl; P.sniff *= 1 - asl; }
  if (curl > 0) { for (const kk of ARMW) W[kk] *= 1 - curl; P.breath = lerp(P.breath, Math.sin(t * TAU * 0.19), curl); P.curl = curl; P.tWrap = 0; }

  // -- turning round: head leads, body follows, tail last
  const tr = clamp(v('turn'));
  P.turnH = key(tr, [[0, 0], [0.3, 0.36], [0.5, 0.5], [0.7, 0.78], [1, 1]]); P.turnB = ease((tr - 0.12) / 0.76); P.turnT = ease((tr - 0.2) / 0.78);
  P.turnRaw = tr;

  // ---- derived body transform
  const bW = O.bodyW || 1;
  P.sx = (1 + P.sq * 0.22 + P.sxm + P.breath * 0.006 + 0.03 * P.pulse + 0.12 * (P.ballK || 0)) * bW;
  P.sy = (1 - P.sq * 0.25 + P.breath * 0.014 + 0.02 * P.pulse - 0.12 * (P.ballK || 0));
  P.rot = P.lean;
  const M = bodyMat(P);
  P.N = M(NP);
  const hsK = O.headScale ? 1 + (O.headScale - 1) * 0.6 : 1;
  const nv = rot([NV0[0] + P.nvx, NV0[1] * hsK + P.nvy], P.lean * 0.55);
  P.H = add(P.N, nv);
  P.haT = P.ha - P.lean * 0.4;
  return P;
}
function on(u) { return u > 0 && u < 1 ? 1 : 0; }
function bodyMat(P) {
  const c = Math.cos(P.rot), s = Math.sin(P.rot);
  return (p) => { const x = (p[0] - BP[0]) * P.sx, y = (p[1] - BP[1]) * P.sy; return [BP[0] + P.bx + x * c - y * s, BP[1] + P.by + x * s + y * c]; };
}
const OBL = 0.22;
function proj3(x, y, z, phi, obl = OBL) { const c = Math.cos(phi), s = Math.sin(phi), depth = x * s + z * c; return { x: x * c - z * s + obl * depth * c, y, d: depth }; }
// head-local 3D point -> pitched (nose up = +pitch) -> yawed: {x, y, d}
function headProj(p, pitch, phi) { const cp = Math.cos(-pitch), sp = Math.sin(-pitch); const x = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp; return proj3(x, y, p[2], phi, 0); }

// ---- springs
const K = { head: kernel(3.2, 0.6, 0.45, 9), body: kernel(2.4, 0.5, 0.7, 11), arm: kernel(2.2, 0.45, 0.8, 11), ear: kernel(2.0, 0.32, 1.0, 13), tail: kernel(1.7, 0.38, 0.9, 9), hem: kernel(1.6, 0.28, 1.1, 13) };
const LAG = { head: 0, body: 0.05, arm: 0.08, ear: 0.1, tail: 0.12, hem: 0.06 };
const TAIL_DELAYS = [0, 0.07, 0.14, 0.22, 0.3, 0.38];

export function makeCousin3(res = 1, seed = 61, opts = {}) {
  const who = opts.who === 'town' ? 'town' : 'country';
  const O = { ...COUSINS[who], ...(opts.outfit || {}) };
  O.seed = seed % 7; O.who = who;
  const size = O.size || 1;
  const s = (n) => seed * 100 + n;
  const fur = O.fur, belly = O.belly, pink = '#dfa49a';
  const sleeve = fur;

  // -- sprites
  const body = furry(res, BODY, fur, s(10), { blooms: [tint(fur, 0.1), shade(fur, 0.1)], paint: (g) => { glaze(g, BODY, 26, -60, 12, 40, belly, 0.8); O.paintProfile(g, s, O); } });
  const fbody = furry(res, FBODY, fur, s(70), { blooms: [tint(fur, 0.1), shade(fur, 0.1)], paint: (g) => { glaze(g, FBODY, 0, -58, 24, 44, belly, 0.85); O.paintFront(g, s, O); } });
  const field = furField(res * 1.1, fur, belly, s(20));
  const ear = sprite(bbox(EAR), res, (g) => {
    wash(g, EAR, { color: fur, opacity: 0.95, under: PAPER, seed: s(30) });
    wash(g, EAR_IN, { color: '#e8a09a', opacity: 0.8, seed: s(31) }); glaze(g, EAR_IN, -2, -6, 6, 8, '#ffe8e2', 0.6);
    penLine(g, EAR, { closed: true, w: 1.5, alpha: 0.75 });
  }, { granulate: false });
  const foot = sprite(bbox(FOOT), res, (g) => { wash(g, FOOT, { color: pink, opacity: 0.95, under: PAPER, seed: s(40) }); penLine(g, FOOT, { closed: true, w: 1.2, alpha: 0.6 }); }, { granulate: false });
  let BED = null; const bed = () => (BED ||= bakeBed(res, s(50)));

  // ---- the rig: per-part postures -> pieces (internal, facing right)
  function rig(raw, ph, pb, pa, pe, tails, phem) {
    const rd = [raw.rdx, raw.rdy];
    const phiB = Math.PI * (pb.turnB || 0), cB = Math.cos(phiB), sB = Math.sin(phiB);
    const Mb = bodyMat(pb);
    const R = { rd, pb, Mb, phiB, cB, sB, raw };
    R.front = ease(1 - Math.abs(cB) / 0.55);
    R.kB = (cB < 0 ? -1 : 1) * Math.max(Math.abs(cB), 0.6);
    const phiH = Math.PI * clamp((ph.turnH || 0) + ph.hturn, 0, 1);
    const Hs = proj3(ph.H[0], ph.H[1], 0, phiB);
    R.head = { P: ph, phi: phiH, H: [Hs.x + rd[0], Hs.y + rd[1]], ha: ph.haT, roll: ph.roll, ears: pe };
    const roleK = ease((phiB / Math.PI - 0.38) / 0.24);
    R.arms = [+1, -1].map((zs) => armSolve(pa, raw, zs, zs > 0 ? 1 - roleK : roleK, phiB, rd));
    R.feet = feetSolve(raw, pb, phiB, rd);
    R.tail = tailSolve(tails, pb, rd);
    // the hem / waistcoat points: the spring's lag behind the body (lean and bob), plus a little swing with each step
    const wa = clamp(raw.st.walkAmt || 0);
    R.hem = phem ? clamp(70 * (phem.rot - raw.rot) + 0.9 * (phem.by - raw.by) + 1.2 * (phem.rdy - raw.rdy) * 0.5, -9, 9) : 0;
    R.hem += wa * 1.2 * Math.sin((raw.st.walk || 0) * TAU * 2 - 1);
    return R;
  }
  function headPoint(P, hp) { // head-local point -> side-plane point (before the body yaw)
    const q = headProj(hp, P.haT, 0), hs = O.headScale || 1, r = rot([q.x * hs, q.y * hs], P.roll || 0);
    return [P.H[0] + r[0], P.H[1] + r[1]];
  }
  function armSolve(P, raw, zs, nearK, phiB, rd) {
    const W = P.W, A = P.A, tm = P.tt || 0;
    const M = bodyMat(P);
    const sh0 = M([SH[0], SH[1] - P.shUp]);
    const items = [];
    const lerp3 = (a, b, k) => ({ p: [lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k)], z: lerp(a.z, b.z, k), h: [lerp(a.h[0], b.h[0], k), lerp(a.h[1], b.h[1], k)], fist: lerp(a.fist || 0, b.fist || 0, k) });
    const B = (x, y, z, hx = -0.3, hy = 1, fist = 0) => ({ p: M([x, y]), z, h: [hx, hy], fist });
    const Hd = (hp, z, hx = 0.3, hy = 1, fist = 0) => ({ p: headPoint(P, [hp[0], hp[1], 0]), z, h: [hx, hy], fist });
    const sw = A.swing || 0;
    const rest = { n: B(24 + 12 * sw, -60 - 4 * Math.abs(sw), 19), f: B(19 - 12 * sw, -62 - 4 * Math.abs(sw), 19) };
    let wsum = 0;
    const g = (w, n, f) => { if (w > 0.001) { items.push([w, lerp3(f, n, nearK)]); wsum += w; } };
    const PK = O.pocket;
    if (W.wave) { const o = Math.sin(tm * TAU * 2.1); g(W.wave, B(46 + 3 * o, -112 - 7 * Math.abs(o), 42 + 6 * o, -0.6, 1), rest.f); }
    if (W.point) { const a = -0.15 - 0.6 * (A.pointUp || 0), L = 44; g(W.point, B(SH[0] + Math.cos(a) * L + 6, SH[1] + Math.sin(a) * L, 18, -0.2, 1, 1), rest.f); }
    if (W.explain) { const a = tm * TAU * 0.7; g(W.explain, B(42 + 6 * Math.sin(a), -98 + 7 * Math.sin(2 * a), 24, -0.2, 1), B(28 - 4 * Math.sin(a + 1), -84 + 4 * Math.sin(2 * a + 1), 22)); }
    if (W.clap) { const cp = A.clapPhase || 0, gap = 1.5 + 11 * (0.5 + 0.5 * Math.cos(cp * TAU)) ** 0.7; g(W.clap, B(38, -96, gap), B(36, -96, gap)); }
    if (W.cheer) { const o = Math.sin(tm * TAU * 3); g(W.cheer, B(26 + 3 * o, -162, 30, 0.8, 0.2), B(18 - 3 * o, -160, 30, 0.8, 0.2)); }
    if (W.startle) g(W.startle, B(46, -116, 40, -0.3, 1), B(40, -114, 40, -0.3, 1));
    if (W.shrug) g(W.shrug, B(38, -90, 36, -0.2, 1), B(32, -90, 36, -0.2, 1));
    if (W.cover) { const pk = A.peek || 0; g(W.cover, Hd([28 + 6 * pk, -2 + 16 * pk], 20), Hd([24, -4], 20)); }
    if (W.tummy) g(W.tummy, B(30, -58, 8), B(26, -50, 8));
    if (W.shy) g(W.shy, Hd([30, 44], 4, -0.2, 1), Hd([26, 46], 4, -0.2, 1));
    if (W.yawnW) g(W.yawnW, B(20, -170, 34, 0.9, 0.1), B(10, -168, 34, 0.9, 0.1));
    if (W.air) g(W.air, B(32, -134, 26, 0.6, 0.4), B(24, -130, 26, 0.6, 0.4));
    if (W.back) g(W.back, B(-18, -70, 20, 1, 0.2), B(-22, -72, 20, 1, 0.2));
    if (W.ball) g(W.ball, B(24, -46, 12, -0.3, 1, 1), B(20, -44, 12, -0.3, 1, 1));
    if (W.sitW) g(W.sitW * 0.6, B(28, -50, 14), B(24, -48, 14));
    if (W.scurry) { const b = Math.sin((raw.walkPhase || 0) * TAU * 2); g(W.scurry, B(38 + 3 * b, -90, 12, -0.3, 1), B(34 - 3 * b, -88, 12, -0.3, 1)); }
    if (W.carry) { const pr = A.prop || 'acorn', hi = pr === 'barley' ? -8 : 0; g(W.carry, B(34, -80 + hi, 9, -0.3, 1, 1), B(30, -78 + hi, 9, -0.3, 1, 1)); }
    if (W.offer) g(W.offer, B(60, -78, 12, -0.6, 1), B(56, -76, 6, -0.6, 1));
    if (W.nibble) g(W.nibble, Hd([36, 36], 8, -0.2, 1, 1), B(26, -62, 16, -0.6, 1));
    if (W.eat) g(W.eat, Hd([36, 36], 8, -0.3, 1, 1), Hd([32, 38], 6, -0.3, 1, 1));
    if (W.biteW) { const u = A.biteU || 0, up = key(u, [[0, 0], [0.25, 1], [0.42, 1], [0.6, 0.35], [1, 0.35]]);
      const n = lerp3(B(36, -80, 9, -0.3, 1, 1), Hd([38, 36], 8, -0.3, 1, 1), up), f = lerp3(B(32, -78, 9, -0.3, 1, 1), Hd([34, 38], 6, -0.3, 1, 1), up); g(W.biteW, n, f); }
    if (W.present) { const o = Math.sin(tm * TAU * 0.6); g(W.present, B(64 + 3 * o, -98 - 3 * o, 46, -0.4, 1), B(26, -90, 4, -0.3, 1)); }
    if (W.bow) g(W.bow, B(30, -64, 14, -0.3, 1), B(-34, -112, 34, 1, -0.2));
    if (W.tuckW && PK) { const u = A.tuck || 0, sp = PK.p;
      const show = B(44, -96, 24, -0.3, 1, 1), at = B(sp[0] + 4, sp[1] - 9, PK.z + 4, -0.3, 1, 1), rest2 = B(sp[0] + 6, sp[1] - 2, PK.z + 5, -0.3, 1, 0);
      const k1 = easeInOut((u - 0.28) / 0.26), k2 = easeInOut((u - 0.56) / 0.2);
      g(W.tuckW, lerp3(lerp3(show, at, k1), rest2, k2), rest.f); }
    if (W.pat && PK) { const sp = PK.p, b = Math.abs(Math.sin(Math.PI * (A.patPhase || 0))); g(W.pat, B(sp[0] + 5, sp[1] - 1 - 5 * b, PK.z + 4 + 3 * b, -0.3, 1), rest.f); }
    if (W.ride) g(W.ride, B(50, -74, 18, -0.4, 1), B(46, -72, 14, -0.4, 1));
    if (W.peep) g(W.peep, Hd([44, 44], 18, -0.5, 1), Hd([40, 46], 14, -0.5, 1));
    if (W.cower) g(W.cower, Hd([26, 30], 26, -0.2, 1), Hd([22, 32], 24, -0.2, 1));
    if (W.think) { const tp = A.tap || 0; g(W.think, Hd([26, 34 - 3 * tp], 12, -0.4, 1, 1), B(22, -72, 16, -0.4, 1)); }
    if (W.hug) g(W.hug, B(64, -110, 34, -0.5, 1), B(60, -112, 22, -0.5, 1));
    // blend: gestures over the rest pose (weights above 1 normalise)
    const rw = Math.max(0, 1 - wsum);
    let px = 0, py = 0, pz = 0, hx = 0, hy = 0, fist = 0, tot = rw;
    const R0 = lerp3(rest.f, rest.n, nearK);
    px += rw * R0.p[0]; py += rw * R0.p[1]; pz += rw * R0.z; hx += rw * R0.h[0]; hy += rw * R0.h[1];
    for (const [w, it] of items) { px += w * it.p[0]; py += w * it.p[1]; pz += w * it.z; hx += w * it.h[0]; hy += w * it.h[1]; fist += w * (it.fist || 0); tot += w; }
    px /= tot; py /= tot; pz /= tot; hx /= tot; hy /= tot; fist /= tot;
    const Sp = proj3(sh0[0], sh0[1], zs * SHZ, phiB), Tp = proj3(px, py, zs * pz, phiB);
    const S = [Sp.x + rd[0], Sp.y + rd[1]], T = [Tp.x + rd[0], Tp.y + rd[1]];
    const hint = [hx * Math.cos(phiB) - 0.25 * zs * Math.sin(phiB), hy];
    const sol = ik2(S, T, ARM_A, ARM_B, hint, 1.15);
    return { S, E: sol.E, T: sol.T, d: (Sp.d + Tp.d) / 2, pd: Tp.d * 0.7 + Sp.d * 0.3, z: zs, fist, nearK };
  }
  function feetSolve(raw, pb, phiB, rd) {
    const p0 = raw.walkPhase || 0, tr = clamp(raw.turnRaw || 0), air = clamp(raw.air), out = [];
    const sit = clamp(Math.max(raw.W.sitW || 0, raw.st.ride || 0));
    const Mb = bodyMat(pb);
    for (const zs of [-1, +1]) {
      const near = zs > 0, wf = (n) => walkFoot(p0 + (n ? 0 : 0.5));
      let [dx, lift, pitch] = wf(near);
      let x = FOOT_X + dx, y = -lift + (raw.gy || 0), turnX = null;
      if (tr > 0) {
        const [ox] = wf(!near), w = near ? [0.12, 0.42] : [0.46, 0.78], u = clamp((tr - w[0]) / (w[1] - w[0]));
        const X0 = proj3(FOOT_X + dx, 0, zs * FOOT_Z, 0, 0.875).x, X1 = -proj3(FOOT_X + ox, 0, -zs * FOOT_Z, 0, 0.875).x;
        turnX = lerp(X0, X1, easeInOut(u)); const l = Math.sin(Math.PI * u); y -= 9 * l; pitch += 0.3 * l;
      }
      if (sit > 0) { const sx = near ? 30 : 22; x = lerp(x, sx, ease(sit)); y -= 6 * Math.sin(Math.PI * clamp(sit)); pitch = lerp(pitch, -0.22, ease(sit)); }
      let px = x, py = y;
      if (air > 0) { const hip = Mb(HIP), tk = [hip[0] + 6 + (near ? 4 : -2), hip[1] + 14]; px = lerp(x, tk[0] + raw.rdx, air); py = lerp(y, tk[1] + raw.rdy, air); pitch = lerp(pitch, 0.4, air); }
      const phiF = Math.PI * (raw.turnB || 0);
      const q = proj3(px, py, zs * FOOT_Z, phiF, 0.875);
      const fx = turnX !== null && !(air > 0) && !(sit > 0) ? turnX : q.x;
      const hip = Mb(HIP), hq = proj3(hip[0], hip[1], zs * HIPZ, phiB);
      out.push({ foot: [fx, q.y], hip: [hq.x + rd[0], hq.y + rd[1]], pitch, d: q.d, dir: Math.cos(phiF), planted: air <= 0 && Math.abs(q.y - (raw.gy || 0)) < 0.01, z: zs });
    }
    return out;
  }
  function tailShape(P) {
    const angs = [], base = Math.PI - 0.24 + P.rot * 0.9 + P.tLift - P.tDrag * 0.08;
    const curl = (1 + 0.5 * P.tCurl) * (1 - 0.65 * clamp(P.tDrag));
    for (let i = 0; i < TAIL_N; i++) {
      const f = (i + 1) / TAIL_N;
      let a = base + curl * (1.45 * ease(f / 0.8) - 0.75 * ease((f - 0.62) / 0.38)) + P.tSway * 0.14 * Math.sin(f * 3.2);
      a = lerp(a, Math.PI - 0.12 - 0.35 * f + 0.1 * Math.sin(f * 4 + P.tSway), clamp(P.tFlat));
      a = lerp(a, lerp(Math.PI - 0.9, -0.1, ease(f / 0.42)), ease(P.tWrap));
      angs.push(a);
    }
    return angs;
  }
  function tailSolve(tails, pb, rd) {
    const shapes = tails.map((x) => tailShape(x.P)), M = bodyMat(pb), root = M(TAIL_ROOT), ds = TAIL_L * (O.tailScale || 1) / TAIL_N;
    const pts3 = [[root[0], root[1], 0]]; let p = [root[0], root[1]];
    for (let i = 0; i < TAIL_N; i++) {
      const f = i / (TAIL_N - 1), tau = f * (tails.length - 1), j = Math.min(tails.length - 2, Math.floor(tau)), k = tau - j;
      const a = lerp(shapes[j][i], shapes[j + 1][i], k);
      p = [p[0] + Math.cos(a) * ds, p[1] + Math.sin(a) * ds];
      const P = tails[Math.round(tau)].P, z = (P.tSway * 10 + P.tWrap * 34) * ((i + 1) / TAIL_N) ** 1.4;
      pts3.push([p[0], Math.min(p[1], -2 - rd[1] + (tails[0].P.gy || 0)), z]);
    }
    const phiT = Math.PI * (tails[0].P.turnT || 0);
    return { pts: pts3.map(([x, y, z]) => { const q = proj3(x, y, z, phiT, 0); return [q.x + rd[0], q.y + rd[1], q.d]; }), wrap: tails[0].P.tWrap };
  }
  function fill(raw, st) { raw.walkPhase = st.walk || 0; raw.walkAmt = st.walkAmt || 0; raw.st = st; raw.A.biteU = st.bite || 0; return raw; }
  function rigFromState(st) { const p = fill(solve(st, O, 0), st); p.tt = st.t || 0; p.A.biteU = st.bite || 0; return rig(p, p, p, p, p, TAIL_DELAYS.map(() => ({ P: p })), null); }
  function rigAt(poseFn, t, o = {}) {
    const since = o.since ?? -1e9, cache = new Map();
    const cur = poseFn(t); cache.set(Math.round(t * 960) / 960, cur);
    const raw = fill(solve(cur, O, 0), cur); raw.tt = t;
    const f = (k, dt = 0) => ({ ...cur, ...filtered(poseFn, t - dt, K[k], since, cache), t: t - dt });
    const one = (k, dt = 0) => { const ff = f(k, dt); const p = solve(ff, O, LAG[k]); p.tt = t - dt - LAG[k]; p.A.biteU = ff.bite || 0; return p; };
    const ph = one('head'), pb = one('body'), pa = one('arm'), pe = one('ear'), phem = one('hem');
    const tails = TAIL_DELAYS.map((d) => ({ P: one('tail', d), d }));
    return { R: rig(raw, ph, pb, pa, pe, tails, phem), st: cur };
  }

  // ---------------------------------------------------------------- painting (internal: facing right)
  function drawFoot(g, f) {
    g.save(); g.translate(f.foot[0], f.foot[1]);
    const k = (f.dir < 0 ? -1 : 1) * Math.max(Math.abs(f.dir), 0.34);
    g.scale(k, 1); g.rotate(f.pitch); g.translate(-2, 0); drawSprite(g, foot); g.restore();
  }
  function drawLeg(g, f) {
    const a = f.hip, b = [f.foot[0] + 2 * Math.sign(f.dir || 1), f.foot[1] - 4];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 6) return;
    tube(g, [a, b], 11, shade(fur, f.z < 0 ? 0.15 : 0.02), { inkW: 2.2, inkA: 0.6 });
  }
  function drawPaw(g, a, far) {
    const ang = Math.atan2(a.T[1] - a.E[1], a.T[0] - a.E[0]);
    g.save(); g.translate(a.T[0], a.T[1]); g.rotate(ang);
    g.fillStyle = far ? shade(pink, 0.12) : pink; g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1;
    g.beginPath(); g.ellipse(2.5, 0, 6 - a.fist * 0.8, 5, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 0.7;
    if (a.fist < 0.5) for (const y of [-1.6, 1.6]) { g.beginPath(); g.moveTo(5.5, y); g.lineTo(8.4, y * 1.2); g.stroke(); }
    if (a.pinky) { g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 2.6; g.beginPath(); g.moveTo(2, 3.5); g.lineTo(3, 9); g.stroke(); g.strokeStyle = pink; g.lineWidth = 1.4; g.stroke(); } // little finger out
    g.restore();
  }
  function drawArm(g, a, far) {
    const col = far ? shade(sleeve, 0.15) : sleeve;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const seg = (p, q, w, st) => { g.strokeStyle = st; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
    seg(a.S, a.E, 12, rgba(INK, 0.7)); seg(a.E, a.T, 10.4, rgba(INK, 0.7));
    seg(a.S, a.E, 9.6, col); seg(a.E, a.T, 8, col);
    g.globalAlpha *= 0.35; g.translate(-1.2, -1.2); seg(a.S, a.E, 2.4, tint(col, 0.45)); seg(a.E, [lerp(a.E[0], a.T[0], 0.7), lerp(a.E[1], a.T[1], 0.7)], 2, tint(col, 0.45));
    g.restore();
    drawPaw(g, a, far);
  }
  function drawTail(g, R, front) {
    const pts = R.tail.pts.map((p) => [p[0], p[1]]);
    if (!front) { taper(g, pts, 7.5 * (O.tailW || 1), 2.2, pink, { shade: '#b87a74', light: '#f8d8d0', inkW: 1.2, inkA: 0.6 }); return; }
    const w = clamp((R.tail.wrap - 0.35) / 0.4); if (w <= 0) return;
    const i0 = Math.floor(lerp(TAIL_N, TAIL_N * 0.4, w)); if (i0 >= TAIL_N - 1) return;
    taper(g, pts.slice(i0), lerp(7, 2, i0 / TAIL_N), 2.2, pink, { shade: '#b87a74', inkW: 1.2, inkA: 0.6 });
  }

  // ---- THE HEAD: one form (the union of the model's spheres), one fill, one shading, one line
  function drawHead(g, H, P, phi, opts = {}) {
    const c = Math.cos(phi), sn = Math.sin(phi), sg = c < 0 ? -1 : 1, pitch = P.haT, hs = O.headScale || 1;
    const hp = (p) => headProj(p, pitch, phi);
    g.save(); g.translate(H[0], H[1]); g.rotate(P.roll || 0); g.scale(hs, hs);
    const sph = headSpheres(clamp(P.cheek || 0)).map(([x, y, z, r]) => { const q = hp([x, y, z]); return [q.x, q.y, r]; });
    const ring = unionRing(sph);
    const whiskers = (side) => {
      g.save(); g.strokeStyle = rgba(INK, side * sg > 0 ? 0.34 : 0.2); g.lineWidth = 0.75; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const tw = P.whisk * (0.6 + 0.2 * i) * side, y0 = 13 + i * 2.5, dir = [0.62, (-0.22 + i * 0.2) + tw * 0.4, side * 0.78], L = 40 - i * 3;
        const r0 = hp([56, y0, side * 8]), mid = hp([56 + dir[0] * L * 0.5, y0 + dir[1] * L * 0.5 - 2, side * (8 + dir[2] * L * 0.5)]), end = hp([56 + dir[0] * L, y0 + dir[1] * L + 2 * i, side * (8 + dir[2] * L)]);
        g.beginPath(); g.moveTo(r0.x, r0.y + P.sniff * 0.6); g.quadraticCurveTo(mid.x, mid.y, end.x, end.y); g.stroke();
      }
      g.restore();
    };
    // ears (3D roots on the cranium; the head hides the part of an ear behind it: a hole that grows, no pop)
    const earAt = (zs, flick) => {
      const q = hp([-16, -24, zs * 21]), dn = q.d / 26;
      const Y = q.y - 2 - P.earPerk * 4 + (P.earBack || 0) * 6;
      const r = -0.22 * c - 0.32 * zs * sn * 0.8 + 0.12 * dn * c - (P.earBack || 0) * 0.6 * c + flick * c + P.earPerk * 0.1 * c - pitch * c * 0.8;
      const sc = 1 - 0.12 * clamp(P.earBack || 0), es = O.earScale || 1;
      const occ = clamp(0.55 - dn * 0.9);
      g.save();
      if (occ > 0.001) { g.beginPath(); g.rect(-200, -200, 400, 400); g.moveTo(ring[0][0] * occ, ring[0][1] * occ); for (const p of ring) g.lineTo(p[0] * occ, p[1] * occ); g.closePath(); g.clip('evenodd'); }
      g.translate(q.x + 0.5 * q.d * c * 0.3, Y); g.rotate(r); g.scale(sg * sc * es, sc * es); drawSprite(g, ear);
      g.restore();
    };
    whiskers(-sg);
    // the one fill
    g.save(); path(g, ring); g.clip();
    g.save(); g.rotate(-(P.roll || 0) * 0); drawSprite(g, field); g.restore();
    const top = hp([-6, -22, 8]); pool(g, top.x, top.y, 30, 22, '#fff1d6', 0.22);
    const mz = hp([46, 17, 0]); pool(g, mz.x, mz.y + 3, 22 + 2 * Math.abs(sn), 12 + 6 * Math.abs(sn), belly, 0.55 + 0.2 * Math.abs(sn)); // pale muzzle and chin, no edge
    const ch = hp([20, 26, 0]); pool(g, ch.x, ch.y, 26, 12, belly, 0.45);
    g.restore();
    shadeEdge(g, ring, { color: '#3a2a1e', alpha: 0.32, width: 13, dy: -6 });
    furEdge(g, ring, { color: fur, count: 34, len: 5, width: 1.4, alpha: 0.7, seed: s(24) });
    penLine(g, ring, { closed: true, color: INK, w: 1.8, alpha: 0.8, seed: s(25), weight: (u) => 0.35 + 0.75 * Math.max(0, Math.sin(u * Math.PI * 2 + 0.6)) });
    const ed = (zs) => hp([-16, -24, zs * 21]).d;
    const ears = [[-1, P.flickF || 0], [+1, P.flickN || 0]].sort((a, b) => ed(a[0]) - ed(b[0]));
    for (const [zs, fl] of ears) earAt(zs, fl);
    // cheeks, eyes (equal buttons on the cranium; the far one slides round the rim and is cut by it)
    const R0 = 7.6 * (1 + 0.15 * clamp(P.big)), eo = clamp(P.eye * (1 + 0.15 * clamp(P.big)), 0, 1.15), happy = P.happy > 0.5;
    for (const zs of [-1, 1]) { const q = hp([22, 16, zs * 24]); if (q.d > -4) pool(g, q.x, q.y, 10, 6.5, '#e2867a', 0.4 * clamp((q.d + 4) / 12) * (1 - 0.3 * (P.sad || 0))); }
    const eyeAt = (zs) => {
      const q = hp([EYE[0], EYE[1], zs * EYE[2]]);
      if (q.d < -R0 * 1.4) return;
      let x = q.x, y = q.y - P.gaze * 1.6;
      if (q.d < 0) { // behind the rim: slide outward past the silhouette (cut by it, never squeezed)
        const L = Math.hypot(q.x, q.y) || 1, ai = Math.round(((Math.atan2(q.y, q.x) + TAU) % TAU) / TAU * NR) % NR, rimR = Math.hypot(...ring[ai]);
        const k = lerp(L, rimR + -q.d * 1.1, ease(-q.d / R0)) / L; x = q.x * k; y = q.y * k - P.gaze * 1.6; }
      g.save();
      if (q.d < R0 * 2.5) { path(g, ring); g.clip(); }
      g.translate(x, y);
      buttonEye(g, 0, 0, eo, { R: R0, happy, sly: P.sly || 0 });
      const bu = (P.brow || 0) * 5, sad = P.sad || 0;
      g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath();
      g.moveTo(-9 * sg, -12 - bu + sad * 3); g.quadraticCurveTo(0, -17 - bu, 9 * sg, -13 - bu - sad * 4); g.stroke();
      g.restore();
    };
    eyeAt(-sg); eyeAt(sg);
    // nose, crumbs, mouth
    const nq = hp([NOSE[0], NOSE[1] + P.sniff * 0.8, 0]);
    g.fillStyle = '#c96f6c'; g.beginPath(); g.ellipse(nq.x, nq.y, 5.8, 5.4, 0, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 0.8; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(nq.x - 1.5 * sg, nq.y - 2, 1.6, 0, 7); g.fill();
    if (P.crumbs > 0.02) { g.save(); g.globalAlpha *= clamp(P.crumbs); const cr = [[-4, -7, 1.6, '#f2dcaa'], [3, -8, 1.3, '#f4b8c4'], [6, -2, 1.5, '#f2dcaa'], [-7, -1, 1.2, '#f6e6c0'], [1, -12, 1.1, '#f2dcaa'], [-2, 4, 1.2, '#f4b8c4']];
      for (const [dx, dy, r, col] of cr) { g.fillStyle = col; g.beginPath(); g.arc(nq.x + dx, nq.y + dy, r * 1.3, 0, 7); g.fill(); g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 0.5; g.stroke(); } g.restore(); }
    const as = Math.abs(sn), mq = hp([lerp(44, MOUTH[0], as), lerp(19, MOUTH[1], as), 0]);
    mouthDraw(g, mq.x + (P.mx || 0) * sg, mq.y, 17 * (P.mdeep || 1), 0.7 + 0.3 * Math.abs(sn), { open: clamp(P.mouth), smile: P.smile, oo: P.oo, narrow: P.narrow });
    whiskers(sg);
    g.restore();
  }

  // the lower body in strips, each shifted by the hem spring (the dress hem / waistcoat points swing; no seam)
  function spriteBent(g, spr, sway) {
    if (Math.abs(sway) < 0.05) { drawSprite(g, spr); return; }
    const res2 = spr.c.width / spr.w, yA = WAIST, y1 = spr.y0 + spr.h, top = yA - spr.y0;
    const N = 14, hh = (y1 - yA) / N;
    for (let i = N - 1; i >= 0; i--) {
      const y = yA + i * hh, u = (y + hh * 0.5 - yA) / (-12 - yA), off = sway * Math.min(1, Math.max(0, u)) ** 1.6;
      g.drawImage(spr.c, 0, (y - spr.y0) * res2, spr.c.width, (hh + 0.6) * res2, spr.x0 + off, y, spr.w, hh + 0.6);
    }
    g.drawImage(spr.c, 0, 0, spr.c.width, (top + 1) * res2, spr.x0, spr.y0, spr.w, top + 1);   // the top last, overlapping the first strip: no hairline at the waist
  }
  const pocketBerry = (g, cx, cy, w, sc = 1) => { g.save(); g.beginPath(); g.rect(cx - 40, cy - 60, 80, 60 + 1.5); g.clip(); drawProp(g, 'blackberry', cx + w * 0.12, cy + 1.5, 0.9 * sc); g.restore(); };

  function paint(g, R, st, o = {}) {
    const P = R.pb;
    if (P.curl > 0.01) return paintCurl(g, R, st, o);
    g.save();
    g.scale(-size, size);
    const F = R.front;
    if (P.spin) { const C = R.Mb(BC); g.translate(C[0] + R.rd[0], C[1] + R.rd[1] + 12); g.rotate(P.spin); g.translate(-C[0] - R.rd[0], -C[1] - R.rd[1] - 12); }
    // THE BODY THROUGH THE TURN: one interpolated outline (side view -> front view), both paintings drawn inside it
    // (scaled to cover it, their own edges clipped away) and crossfaded, then one fur edge and ink line on the outline:
    // no seam line and no ghost fringe at any angle.
    const sgB = R.cB < 0 ? -1 : 1, wfac = lerp(Math.max(Math.abs(R.cB), 0.62), 1, F);
    const Ab = proj3(...R.Mb(BP), 0, R.phiB, 0);
    const Tc = () => { g.translate(Ab.x + R.rd[0], Ab.y + R.rd[1]); g.rotate(P.rot * R.cB); g.scale(wfac * P.sx, P.sy); g.translate(0, -BP[1]); };
    const bodyT = () => { Tc(); g.scale(sgB, 1); g.translate(-BC[0], 0); };   // profile painting coordinates
    const frontT = () => { Tc(); };                                            // front painting coordinates
    const ringB = (() => {
      const pts = [], kp = { v: 0 }, kf = { v: 0 };
      for (let i = 0; i < NB; i++) {
        const a = i / NB * TAU; let ip = i;
        if (sgB < 0) ip = Math.round(((Math.PI - a + TAU) % TAU) / TAU * NB) % NB;
        const rp = RING_P[ip], rf = RING_F[i], r = lerp(rp, rf, F);
        kp.v = Math.max(kp.v, r / Math.max(rp, 1)); kf.v = Math.max(kf.v, r / Math.max(rf, 1));
        let x = Math.cos(a) * r, y = BC[1] + Math.sin(a) * r;
        if (y > WAIST) { const u = clamp((y - WAIST) / (-12 - WAIST)); x += lerp(sgB * R.hem, 0.4 * R.hem, F) * u ** 1.6; }
        pts.push([x, y]);
      }
      return { pts, kp: kp.v * 1.03, kf: kf.v * 1.03 };
    })();
    const drawBody = () => {
      g.save(); Tc(); path(g, ringB.pts); g.clip();
      if (F < 0.999) { g.save(); g.translate(0, BC[1]); g.scale(sgB * ringB.kp, ringB.kp); g.translate(-BC[0], -BC[1]); spriteBent(g, body, R.hem); g.restore(); }
      if (F > 0.001) { g.save(); g.globalAlpha *= F; g.translate(0, BC[1]); g.scale(ringB.kf, ringB.kf); g.translate(0, -BC[1]); spriteBent(g, fbody, R.hem * 0.4); g.restore(); }
      g.restore();
      g.save(); Tc();
      shadeEdge(g, ringB.pts, { color: '#3a2a1e', alpha: 0.22, width: 10, dy: -4 });
      furEdge(g, ringB.pts, { color: fur, count: 30, len: 5, width: 1.4, alpha: 0.6, seed: s(14) });
      penLine(g, ringB.pts, { closed: true, color: INK, w: 1.8, alpha: 0.8, seed: s(15), weight: (u) => 0.35 + 0.75 * Math.max(0, Math.sin(u * Math.PI * 2 + 1.2)) });
      g.restore();
    };
    const order = (a, b) => (a.d <= b.d ? [a, b] : [b, a]);
    const [footB, footF] = order(R.feet[0], R.feet[1]);
    const showFeet = st.feet !== false && !(R.raw.W.ride > 0.5);
    const props = propInfo(R, st);
    const armDraw = (a) => {
      const occ = clamp(0.4 - a.pd / 22);
      g.save();
      if (occ > 0.001) {
        g.beginPath(); g.rect(-400, -500, 800, 800);
        g.save(); bodyT(); g.translate(BC[0], BC[1]); g.scale(occ, occ); g.translate(-BC[0], -BC[1]); g.moveTo(...BODY[0]); for (const q of BODY) g.lineTo(q[0], q[1]); g.closePath(); g.restore();
        if (F > 0.3) { const C = proj3(...R.Mb(BC), 0, R.phiB, 0); g.ellipse(C.x + R.rd[0], C.y + R.rd[1], 44 * F * occ * P.sx, 60 * occ * P.sy, 0, 0, 7); }
        g.clip('evenodd');
      }
      a.pinky = a === R.arms[0] ? (R.raw.A.pinky || 0) > 0.5 : false;
      drawArm(g, a, a.pd < 0);
      g.restore();
    };
    if (o.only === 'nearArm') { const a = R.arms[0].d >= R.arms[1].d ? R.arms[0] : R.arms[1]; armDraw(a); g.restore(); return; }
    if (o.only === 'paws') { for (const pw of peepPaws(R)) drawPaw(g, pw, pw.far); g.restore(); return; }
    if (o.only === 'head') {
      drawHead(g, R.head.H, R.head.P, R.head.phi);
      for (const pw of peepPaws(R)) drawPaw(g, pw, pw.far);
      g.restore(); return;
    }
    drawTail(g, R, false);
    if (showFeet) { drawLeg(g, footB); drawLeg(g, footF); drawFoot(g, footB); }
    drawBody();
    // the pocket berry (town)
    const PK = O.pocket, berryOn = PK && (st.pocketBerry > 0.5 || R.raw.A.berryIn);
    if (berryOn) {
      if (F < 0.999) { g.save(); Tc(); g.translate(0, BC[1]); g.scale(sgB * ringB.kp, ringB.kp); g.translate(-BC[0], -BC[1]); g.globalAlpha *= 1 - F; pocketBerry(g, PK.p[0], PK.p[1] - PK.h / 2, PK.w); g.restore(); }
      if (F > 0.001) { g.save(); Tc(); g.translate(0, BC[1]); g.scale(ringB.kf, ringB.kf); g.translate(0, -BC[1]); g.globalAlpha *= F; pocketBerry(g, PK.fx, PK.p[1] - PK.h / 2, PK.w); g.restore(); }
    }
    drawTail(g, R, true);
    if (showFeet) drawFoot(g, footF);
    const early = R.arms.filter((a) => a.pd <= 8).sort((a, b) => a.pd - b.pd), late = R.arms.filter((a) => a.pd > 8).sort((a, b) => a.pd - b.pd);
    for (const a of early) armDraw(a);
    if (props && !props.front) drawProp(g, props.name, props.x, props.y, props.s, { rot: props.rot });
    drawHead(g, R.head.H, R.head.P, R.head.phi);
    if (props && props.front) drawProp(g, props.name, props.x, props.y, props.s, { rot: props.rot });
    for (const a of late) armDraw(a);
    g.restore();
  }
  // peeping: two paws gripping a rim just under the chin, either side of it (on the head sphere's frame)
  function peepPaws(R) {
    const h = R.head, out = [];
    for (const zs of [-1, 1]) {
      const q = headProj([32, 38, zs * 24], h.P.haT, h.phi), hs = O.headScale || 1, r = rot([q.x * hs, q.y * hs], h.P.roll || 0);
      const T = [h.H[0] + r[0], h.H[1] + r[1]];
      out.push({ T, E: [T[0], T[1] - 10], fist: 0.3, far: q.d < 0, d: q.d });
    }
    return out.sort((a, b) => a.d - b.d);
  }
  // which prop, where (internal space): between the paws, or in the near paw
  function propInfo(R, st) {
    const A = R.raw.A, W = R.raw.W, [a0, a1] = R.arms, nr = a0.d >= a1.d ? a0 : a1, fr2 = nr === a0 ? a1 : a0;
    const mid = [(a0.T[0] + a1.T[0]) / 2, (a0.T[1] + a1.T[1]) / 2];
    const mo = headPt(R, [44, 22, 0]), toMouth = (p, k) => [lerp(p[0], mo[0], k), lerp(p[1], mo[1], k)];
    if (W.biteW > 0.3 && st.prop !== false) { const up = key(A.biteU || 0, [[0, 0], [0.25, 1], [0.42, 1], [0.6, 0], [1, 0]]), q = toMouth([mid[0] + 5, mid[1] - 6], 0.45 * up); return { name: A.bitten ? 'cakeBitten' : 'cake', x: q[0], y: q[1], s: 1.25, front: true }; }
    if (W.eat > 0.3) { const q = toMouth([mid[0] + 4, mid[1] - 4], 0.45); return { name: st.prop || 'grape', x: q[0], y: q[1], s: 1.2, front: true }; }
    if (W.nibble > 0.3) { const q = toMouth([nr.T[0] + 5, nr.T[1] - 5], 0.4); return { name: st.prop || 'grain', x: q[0], y: q[1], s: 1.9, front: true, rot: -0.4 }; }
    if (W.tuckW > 0.3 && A.berryHeld) return { name: 'blackberry', x: nr.T[0] + 4, y: nr.T[1] - 6, s: 1, front: nr.pd > 8 };
    if (W.offer > 0.3) return { name: st.prop || 'leaf', x: mid[0] + 14, y: mid[1] - 3, s: 1, front: false };
    if (W.carry > 0.3 && st.prop) {
      const pr = st.prop;
      if (pr === 'barley') return { name: 'barley', x: mid[0], y: mid[1], s: 1, front: false };
      const sc = pr === 'acorn' ? 1.5 : pr === 'cake' || pr === 'cakeBitten' ? 1.25 : pr === 'grain' ? 1.8 : 1.6;
      return { name: pr, x: mid[0] + 6, y: mid[1] - 5, s: sc, front: false };
    }
    if (st.prop && st.holdNear) return { name: st.prop, x: nr.T[0] + 4, y: nr.T[1] - 5, s: 1, front: true };
    return null;
  }

  // asleep LIKE A LITTLE PERSON: on her side facing us, head on the pillow, paws under her cheek, tail curled over
  // TUCKED IN BED (curl with the coverlet): a little person asleep on her side. The coverlet shows her curled body,
  // the head lies cheek-down on the pillow in 3/4 towards camera at her standing size, eyes in happy closed curves,
  // ears soft, both paws resting on the coverlet's cuff by her chin, the tail tip curling out at the foot end.
  function paintTucked(g, R, st, o) {
    const P = R.pb, br = P.breath, t = P.tt || 0, B = bed();
    g.save(); g.scale(-size, size);
    g.save(); g.translate(84, 0); g.scale(1.08, 0.9); drawSprite(g, B.pillow); g.restore();
    // the tail tip, out from under the foot end of the coverlet, curling up on the sheet
    const tp = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = lerp(0, 4.2, u ** 1.1), rr = lerp(30, 10, u);
      tp.push([-100 - 30 * u - Math.sin(a) * rr * 0.9, -3 - (1 - Math.cos(a)) * rr * 0.8 + 1.5 * Math.sin(t * 0.6 + u * 3) * u]); }
    taper(g, tp, 6, 2, pink, { shade: '#b87a74', light: '#f8d8d0', inkW: 1.2, inkA: 0.6 });
    const rise = 1.6 * br;     // the slow breathing rise of the coverlet
    g.save(); g.translate(0, 4); g.scale(1, 1 + 0.022 * br); g.translate(0, -4); drawSprite(g, B.tucked); g.restore();
    // the head: 3/4 towards camera, rolled cheek-down onto the pillow
    const H = [82, -66 - rise * 0.35];
    const hp = { ...R.head.P, haT: -0.08, roll: 0.5, eye: 0, happy: 1, sly: 0, gaze: 0, brow: 0, sad: 0, earPerk: 0, earBack: 0.55,
      flickN: 0, flickF: 0, sniff: 0, whisk: 0.05 * Math.sin(t * 0.8), cheek: 0.2, mouth: 0, oo: 0, smile: 0.6 };
    drawHead(g, H, hp, Math.PI * 0.3);
    // both paws resting over the coverlet's cuff by her chin: a furry wrist from under the cuff, a pink paw with toes
    for (const [x, y, a, far] of [[44, -50 - rise * 0.8, -0.25, 1], [46, -34 - rise * 0.6, 0.1, 0]]) {
      g.save(); g.translate(x, y); g.rotate(a);
      const fc = far ? shade(fur, 0.12) : fur;
      g.fillStyle = fc; g.beginPath(); g.ellipse(-9, 3, 8, 6.5, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1.1; g.beginPath(); g.ellipse(-9, 3, 8, 6.5, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = far ? shade(pink, 0.08) : pink; g.beginPath(); g.ellipse(0, 0, 7.5, 5.5, 0, 0, TAU); g.fill();
      for (let j = -1; j <= 1; j++) { g.beginPath(); g.arc(6.5, j * 3.2, 2.1, 0, TAU); g.fill(); }
      g.strokeStyle = rgba(INK, 0.65); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, 7.5, 5.5, 0, -1.9, 1.9); g.stroke();
      for (let j = -1; j <= 1; j++) { g.beginPath(); g.arc(6.5, j * 3.2, 2.1, -1.4, 1.4); g.stroke(); }
      g.restore();
    }
    g.restore();
  }
  function paintCurl(g, R, st, o) {
    if ((st.blanket ?? 1) >= 0.99) return paintTucked(g, R, st, o);
    const P = R.pb, k = P.curl, br = P.breath, t = P.tt || 0;
    g.save(); g.scale(-size, size);
    const B = bed();
    // the pillow under the head
    g.save(); g.translate(64, -2); drawSprite(g, B.pillow); g.restore();
    const ang = Math.PI / 2 - 0.06, C = [-28, -46];
    const toW = (p) => { const q = rot([p[0] - BC[0], p[1] - BC[1]], ang); return [C[0] + q[0], C[1] + q[1]]; };
    // feet: knees tucked up, two little pink feet at the bottom end
    const showB = st.blanket ?? 1;
    if (showB < 0.99) for (const [p, r] of [[[-10, 2], 0.5], [[12, 6], 0.35]]) { const w = toW(p); g.save(); g.translate(w[0] - 8, w[1] + 4); g.rotate(Math.PI + r); drawSprite(g, foot); g.restore(); }
    // the body: the front view, lying on its side
    g.save(); g.translate(C[0], C[1] + 6); g.rotate(ang); g.scale(0.8 + 0.012 * br, 1 + 0.01 * br); g.translate(-BC[0], -BC[1]); drawSprite(g, fbody); g.restore(); // a soft body, sunk into the bed
    // the tail, out from under the foot end, curled on the bed
    const tp = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = lerp(-0.1, 3.6, u ** 1.3), rr = lerp(34, 12, u); tp.push([-124 - 26 * u - Math.sin(a) * rr * 0.9, -4 - (1 - Math.cos(a)) * rr * 0.7 + 2 * Math.sin(t * 0.7 + u * 3) * u]); }
    taper(g, tp, 7, 2.2, pink, { shade: '#b87a74', light: '#f8d8d0', inkW: 1.2, inkA: 0.6 });
    // the coverlet
    if (showB > 0.01) { g.save(); g.globalAlpha *= clamp(showB); g.translate(0, -2 * br * 0.5); drawSprite(g, B.blanket); g.restore(); }
    // the head on the pillow (front view, rolled onto its side with the body), paws under the cheek
    const H = [58, -50 + 0.6 * br];
    const hp = { ...R.head.P, haT: -0.05, roll: ang * 0.55, eye: R.head.P.eye, earPerk: 0, earBack: 0.3, flickN: 0, flickF: 0, sniff: 0, whisk: 0.05 * Math.sin(t), cheek: 0.25, mouth: 0, oo: 0 };
    const sh = [[16, -52], [20, -38]];
    const paws = [[30, -20], [40, -14]];
    for (let i = 0; i < 2; i++) { const sol = ik2(sh[i], paws[i], ARM_A, ARM_B, [1, -0.6], 1.3); drawArm(g, { S: sh[i], E: sol.E, T: sol.T, fist: 0.6, pd: 1 }, i === 0); }
    drawHead(g, H, hp, Math.PI * 0.5);
    g.restore();
  }

  // results in the caller's space (facing left, scaled by size), optionally through the caller's transform
  const toCaller = (p, o = {}) => {
    const lx = -p[0] * size, ly = p[1] * size;
    if (o.x === undefined && o.y === undefined && o.scale === undefined && o.face === undefined) return { x: lx, y: ly };
    const f = o.face ?? 1, k = o.scale ?? 1;
    return { x: (o.x ?? 0) + f * k * lx, y: (o.y ?? 0) + k * ly };
  };
  const pawsOf = (R, o) => { if (R.raw.W.peep > 0.5) { const [f2, nr] = peepPaws(R); return { near: toCaller(nr.T, o), far: toCaller(f2.T, o) }; } const [a, b] = R.arms; const nr = a.d >= b.d ? a : b, f2 = nr === a ? b : a; return { near: toCaller(nr.T, o), far: toCaller(f2.T, o) }; };
  const headPt = (R, p) => { const h = R.head, q = headProj(p, h.P.haT, h.phi), hs = O.headScale || 1, r = rot([q.x * hs, q.y * hs], h.P.roll || 0); return [h.H[0] + r[0], h.H[1] + r[1]]; };
  const pocketOf = (R) => { const PK = O.pocket || { p: [30, -40], z: 20, fx: -9 }; const q = proj3(...R.Mb(PK.p), PK.z, R.phiB); return [q.x + R.rd[0], q.y + R.rd[1]]; };
  const api = (fn) => ({ one: (st = {}, o) => fn(rigFromState(st), o, st), at: (pf, t, o = {}) => { const r = rigAt(pf, t, o); return fn(r.R, o, r.st); } });
  const H_ = api((R, o) => toCaller(R.head.H, o)), M_ = api((R, o) => toCaller(headPt(R, MOUTH), o)), N_ = api((R, o) => toCaller(headPt(R, NOSE), o));
  const PW = api(pawsOf), FT = api((R, o) => R.feet.map((f) => ({ ...toCaller(f.foot, o), planted: f.planted }))), PO = api((R, o) => toCaller(pocketOf(R), o));
  const PR = api((R, o, st) => { const p = propInfo(R, st); return p ? { ...toCaller([p.x, p.y], o), name: p.name } : null; });

  return {
    who, size, outfit: O, STRIDE: STRIDE * size, height: 215 * size,
    draw(g, st = {}, o = {}) { paint(g, rigFromState(st), st, o); },
    drawAt(g, poseFn, t, o = {}) { const { R, st } = rigAt(poseFn, t, o); paint(g, R, st, o); },
    head: H_.one, headAt: H_.at, mouth: M_.one, mouthAt: M_.at, nose: N_.one, noseAt: N_.at, paws: PW.one, pawsAt: PW.at,
    feet: FT.one, feetAt: FT.at, pocket: PO.one, pocketAt: PO.at, prop: PR.one, propAt: PR.at,
    shadow(g, st = {}, height = 0) {
      const p = solve(st, O, 0), hgt = height / size - p.rdy;
      g.save(); g.translate(0, height); g.scale(size, size);
      const k = 1 / (1 + Math.max(0, hgt) / 90);
      g.globalAlpha *= 0.55 * k;
      if (p.curl > 0.5) pool(g, 0, 2, 120, 10, '#2a1e12', 0.45); else pool(g, -(p.rdx || 0) + 4, 2, 62 * (0.7 + 0.3 * k), 8, '#2a1e12', 0.5);
      g.restore();
    },
  };
}
