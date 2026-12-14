// Pip, the tiny brown busy ant of "The Dove and the Ant": design options. NOT a new ant: the EXISTING rig
// engine/characters/ant3.js drawn with its `look` option (colours + a small accessory), so she is clearly not the
// cinnamon-red ant with the red polka-dot headscarf from The Ant and the Grasshopper. The script: "tiny and brown and
// very busy, with two wiggly feelers on her head".
//   makeAnt3(res, seed, { look: PIP.A.look })
const BROWN = (body, light, shadow, dark) => ({ body, light, shadow, dark, boot: dark, face: '#f4e2c8', blush: '#f0907e' });
export const PIP = {
  A: { name: 'A  "Conker"', note: 'a warm chestnut brown, no headscarf: a tiny green leaf cap with a curly stem instead',
    look: { ...BROWN('#7c4a2a', '#c48c5c', '#2e170a', '#4a2814'), hat: 'leaf' } },
  B: { name: 'B  "Hazelnut"', note: 'a lighter caramel-hazel brown, bare head, a little white daisy tucked behind her feeler',
    look: { ...BROWN('#a8703e', '#e2b282', '#48280e', '#6a3e1a'), hat: 'daisy' } },
  C: { name: 'C  "Cocoa"', note: 'a deep cocoa brown with a plain sunny-yellow headscarf (no dots), knotted at the back',
    look: { ...BROWN('#5e3a26', '#a87250', '#24120a', '#3a2214'), hat: 'scarf', dots: false, scarf: '#e2a83a', scarfSh: '#7a4a0a', face: '#f6e6cc' } },
};
