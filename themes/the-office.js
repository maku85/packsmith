// Theme: the-office. The sprite source for the-office's isometric floor (scripts/sprite.mjs), not a
// showcase theme: themes/office.js is the office as a pack of its own.
// Office scale, not real scale: a tile is 1 m and heights follow the-office's drawings (a desk top at
// 0.56 m), so the sprites sit next to what it draws in code. Small things keep a 1×1 footprint on
// purpose: the-office anchors a sprite on its tile, so the lint's 'shrink the footprint' stays.
// turn: how scripts/sprite.mjs turns the sprite, so its back is on the wall it stands against in the
// office (the camera sees only the south and east faces: 1 against the west wall, 2 the south, 3 the east).
import * as THREE from 'three';

const group = () => new THREE.Group();

export const ASSETS = [
  { name: 'plant', kind: 'nature', footprint: [1, 1], sway: true, build(k) {
    const g = group();
    // a tapered pot with a rim and dark soil
    k.lathe([[0, 0], [0.13, 0], [0.17, 0.26], [0, 0.26]], 'pot', { parent: g });
    k.cyl(0.19, 0.19, 0.04, 'potRim', { at: [0, 0.25, 0], parent: g });
    k.cyl(0.16, 0.16, 0.02, 'soil', { at: [0, 0.28, 0], parent: g });
    // broad leaves on arching stems, in rings, two greens
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k.jit(0.2);
      const tilt = 0.5 + (i % 3) * 0.25 + k.jit(0.08);
      const len = 0.28 + (i % 2) * 0.08;
      const stem = group();
      stem.position.set(0, 0.29, 0);
      stem.rotation.set(0, a, 0);
      g.add(stem);
      const arm = group();
      arm.rotation.set(0, 0, -tilt);
      stem.add(arm);
      k.cyl(0.008, 0.012, len, 'stem', { sides: 5, parent: arm });
      k.blob(0.11, i % 2 ? 'leaf' : 'leafDark', { at: [0, len + 0.04, 0], scale: [1.5, 0.3, 0.8], lumpy: 0.05, parent: arm });
    }
    k.blob(0.12, 'leafLight', { at: [0, 0.62, 0], scale: [1, 0.9, 1], lumpy: 0.1, parent: g });
    return g;
  } },
  { name: 'desk', kind: 'prop', footprint: [2, 1], build(k) {
    const g = group();
    const w = 1.6;
    const d = 0.88;
    const top = 0.56;
    const t = k.chunk(0.04);
    k.box(w, t, d, 'wood', { at: [0, top - t, 0], parent: g });
    // two legs on the left, a drawer pedestal on the right
    const leg = k.chunk(0.045);
    for (const z of [-1, 1]) k.box(leg, top - t, leg, 'metal', { at: [-w / 2 + 0.06, 0, z * (d / 2 - 0.06)], sharp: true, parent: g });
    k.box(0.44, top - t, d - 0.1, 'woodDark', { at: [w / 2 - 0.26, 0, 0], parent: g });
    for (const y of [0.08, 0.28]) {
      k.box(0.38, 0.16, 0.02, 'wood', { at: [w / 2 - 0.26, y, d / 2 - 0.05], sharp: true, parent: g });
      k.box(0.12, 0.02, 0.02, 'metal', { at: [w / 2 - 0.26, y + 0.12, d / 2 - 0.03], sharp: true, parent: g });
    }
    // monitor on the far side, its screen toward the seat (+z)
    k.box(0.16, 0.02, 0.1, 'metal', { at: [0, top, -0.25], parent: g });
    k.box(0.04, 0.18, 0.03, 'metal', { at: [0, top, -0.27], sharp: true, parent: g });
    k.box(0.62, 0.38, 0.04, 'plastic', { at: [0, top + 0.12, -0.25], parent: g });
    k.box(0.56, 0.32, 0.01, 'glow', { at: [0, top + 0.15, -0.225], sharp: true, parent: g });
    // keyboard, mouse, a mug, papers, a lamp
    k.box(0.42, 0.02, 0.14, 'keys', { at: [0, top, 0.08], sharp: true, parent: g });
    k.box(0.06, 0.02, 0.09, 'keys', { at: [0.3, top, 0.09], parent: g });
    k.cyl(0.04, 0.04, 0.1, 'mug', { at: [-0.45, top, -0.18], parent: g });
    k.box(0.22, 0.01, 0.3, 'paper', { at: [0.48, top, 0.12], rot: [0, 0.15, 0], sharp: true, parent: g });
    k.box(0.18, 0.02, 0.24, 'notebook', { at: [-0.4, top, 0.16], rot: [0, -0.2, 0], sharp: true, parent: g });
    k.cyl(0.06, 0.07, 0.02, 'metal', { at: [-0.66, top, -0.25], parent: g });
    k.cyl(0.012, 0.012, 0.3, 'metal', { at: [-0.66, top, -0.25], sides: 5, parent: g });
    k.cone(0.08, 0.1, 'lamp', { at: [-0.66, top + 0.27, -0.25], parent: g }); // the shade, open below
    return g;
  } },
  // against a wall at the back of its tile (-z), the books facing +z; variants stock it differently
  { name: 'shelf', kind: 'prop', footprint: [1, 1], variants: 3, turn: 1, build(k) {
    const g = group();
    const w = 0.92;
    const d = 0.42;
    const h = 1.02;
    const z0 = -0.5 + 0.04 + d / 2; // the case's centre, its back on the wall
    const t = k.chunk(0.035);
    for (const s of [-1, 1]) k.box(t, h, d, 'case', { at: [s * (w - t) / 2, 0, z0], sharp: true, parent: g });
    k.box(w, t, d, 'case', { at: [0, h - t, z0], parent: g });
    k.box(w - 2 * t, h - t, 0.02, 'caseDark', { at: [0, 0, z0 - d / 2 + 0.01], sharp: true, parent: g });
    const rows = 3;
    const inner = w - 2 * t;
    for (let row = 0; row < rows; row++) {
      const y = 0.04 + row * 0.32;
      k.box(inner, t * 0.7, d - 0.03, 'board', { at: [0, y, z0 + 0.01], sharp: true, parent: g });
      // a row of books, one gap per shelf with its neighbour leaning in, sometimes a box file
      const gap = Math.floor(k.rand() * 5) + 1;
      let x = -inner / 2 + 0.03;
      for (let i = 0; x < inner / 2 - 0.08; i++) {
        const bw = 0.05 + k.rand() * 0.04;
        const bh = 0.17 + k.rand() * 0.08;
        const spine = `spine${1 + Math.floor(k.rand() * 6)}`;
        const at = [x + bw / 2, y + t * 0.7, z0 + 0.03];
        if (i === gap) {
          k.box(bw, bh, 0.24, spine, { at: [x + bw / 2 + 0.06, y + t * 0.7, z0 + 0.03], rot: [0, 0, -0.45], sharp: true, parent: g });
          x += bw + 0.1;
          continue;
        }
        if ((row + k.variant) % 3 === 2 && i === 0) {
          k.box(0.12, 0.24, 0.28, 'file', { at: [x + 0.06, at[1], at[2]], parent: g }); // a box file
          x += 0.14;
          continue;
        }
        k.box(bw, bh, 0.24, spine, { at, sharp: true, parent: g });
        k.box(bw * 0.7, 0.03, 0.005, 'label', { at: [at[0], at[1] + bh * 0.7, at[2] + 0.12], sharp: true, parent: g });
        x += bw + 0.005;
      }
    }
    // something on top: a small plant, a stack of books or nothing
    const top = ['plant', 'stack', 'none'][k.variant % 3];
    if (top === 'plant') {
      k.cyl(0.06, 0.05, 0.08, 'pot', { at: [0.25, h, z0], parent: g });
      k.blob(0.09, 'leaf', { at: [0.25, h + 0.13, z0], lumpy: 0.15, parent: g });
    } else if (top === 'stack')
      for (let i = 0; i < 3; i++) k.box(0.26 - i * 0.03, 0.04, 0.2, `spine${i + 2}`, { at: [-0.2, h + i * 0.04, z0], rot: [0, k.jit(0.2), 0], sharp: true, parent: g });
    return g;
  } },
  { name: 'coffee', kind: 'prop', footprint: [1, 1], turn: 1, build(k) {
    const g = group();
    // a bean-to-cup machine: a red body with a niche for the cup, the front toward +z
    const body = k.box(0.56, 0.5, 0.48, 'red', { parent: g });
    const niche = k.box(0.24, 0.24, 0.2, 'red', { at: [-0.1, 0.07, 0.2], sharp: true, parent: g });
    k.carve(body, niche);
    k.box(0.23, 0.01, 0.12, 'panel', { at: [-0.1, 0.3, 0.17], sharp: true, parent: g }); // the niche's dark roof
    k.box(0.23, 0.24, 0.01, 'panel', { at: [-0.1, 0.07, 0.11], sharp: true, parent: g }); // and back
    k.box(0.22, 0.03, 0.13, 'steel', { at: [-0.1, 0.07, 0.175], sharp: true, parent: g }); // the drip tray
    k.cyl(0.025, 0.02, 0.03, 'steel', { at: [-0.1, 0.27, 0.17], sides: 8, parent: g }); // the spout
    k.lathe([[0, 0], [0.035, 0], [0.045, 0.07], [0, 0.07]], 'cup', { at: [-0.1, 0.1, 0.17], parent: g });
    // a control panel beside it: a screen and two buttons
    k.box(0.18, 0.22, 0.01, 'panel', { at: [0.15, 0.2, 0.24], sharp: true, parent: g });
    k.box(0.12, 0.06, 0.01, 'glow', { at: [0.15, 0.33, 0.245], sharp: true, parent: g });
    for (const x of [0.11, 0.19]) k.cyl(0.016, 0.016, 0.012, 'glowRed', { at: [x, 0.25, 0.245], rot: [Math.PI / 2, 0, 0], sides: 8, parent: g });
    // a steel lid with cups warming on it
    k.box(0.54, 0.03, 0.46, 'steel', { at: [0, 0.5, 0], parent: g });
    for (const [x, z] of [[-0.15, -0.08], [0, -0.1], [0.14, -0.06]]) k.lathe([[0, 0], [0.035, 0], [0.045, 0.07], [0, 0.07]], 'cup', { at: [x, 0.53, z], parent: g });
    return g;
  } },
  // the kitchen, its fronts toward +z: the-office turns them to face the room (--turn 1)
  { name: 'fridge', kind: 'prop', footprint: [1, 1], turn: 1, build(k) {
    const g = group();
    k.box(0.74, 1.17, 0.7, 'white', { parent: g });
    k.box(0.72, 0.01, 0.02, 'grey', { at: [0, 0.66, 0.35], sharp: true, parent: g }); // the door split
    for (const [y, h] of [[0.3, 0.26], [0.74, 0.28]]) k.box(0.04, h, 0.04, 'grey', { at: [0.27, y, 0.37], parent: g });
    k.box(0.14, 0.18, 0.01, 'note', { at: [-0.2, 0.86, 0.355], rot: [0, 0, 0.08], sharp: true, parent: g });
    k.cyl(0.03, 0.03, 0.02, 'magnet', { at: [-0.02, 0.84, 0.35], rot: [Math.PI / 2, 0, 0], sides: 8, parent: g });
    return g;
  } },
  { name: 'counter', kind: 'prop', footprint: [1, 1], turn: 1, build(k) {
    const g = group();
    k.box(0.94, 0.36, 0.78, 'counterWood', { parent: g });
    k.box(0.86, 0.26, 0.01, 'counterDark', { at: [0, 0.05, 0.395], sharp: true, parent: g });
    k.box(0.1, 0.02, 0.02, 'handle', { at: [0, 0.24, 0.405], sharp: true, parent: g });
    const top = k.box(0.98, 0.04, 0.82, 'worktop', { at: [0, 0.36, 0], parent: g });
    const sink = k.box(0.3, 0.06, 0.34, 'worktop', { at: [-0.25, 0.35, 0], sharp: true, parent: g });
    k.carve(top, sink);
    k.box(0.3, 0.01, 0.34, 'steel', { at: [-0.25, 0.36, 0], sharp: true, parent: g });
    k.cyl(0.015, 0.015, 0.16, 'steel', { at: [-0.25, 0.4, -0.22], sides: 6, parent: g }); // the tap
    k.box(0.02, 0.02, 0.1, 'steel', { at: [-0.25, 0.55, -0.18], sharp: true, parent: g });
    // a microwave: a dark window, a green light
    k.box(0.4, 0.3, 0.32, 'steel', { at: [0.24, 0.4, -0.08], parent: g });
    k.box(0.22, 0.2, 0.01, 'panel', { at: [0.19, 0.45, 0.085], sharp: true, parent: g });
    k.box(0.05, 0.03, 0.01, 'glowGreen', { at: [0.38, 0.6, 0.085], sharp: true, parent: g });
    return g;
  } },
  { name: 'island', kind: 'prop', footprint: [2, 1], build(k) {
    const g = group();
    const w = 1.84;
    const d = 0.7;
    k.box(w - 0.12, 0.56, d - 0.12, 'teal', { parent: g });
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.14 + (i + 0.5) * ((w - 0.28) / 4);
      k.box((w - 0.28) / 4 - 0.04, 0.44, 0.01, 'tealDark', { at: [x, 0.06, (d - 0.12) / 2], sharp: true, parent: g });
      k.box(0.08, 0.02, 0.02, 'handle', { at: [x, 0.4, (d - 0.12) / 2 + 0.01], sharp: true, parent: g });
    }
    k.box(w, 0.06, d, 'worktop', { at: [0, 0.56, 0], parent: g });
    // a fruit bowl, two mugs
    k.lathe([[0, 0], [0.08, 0], [0.14, 0.07], [0.12, 0.07], [0, 0.02]], 'mug', { at: [0, 0.62, -0.05], parent: g });
    for (const [x, c] of [[-0.05, 'orange'], [0.05, 'apple'], [0, 'lime']]) k.blob(0.045, c, { at: [x, 0.69, -0.05 + (c === 'lime' ? 0.05 : 0)], lumpy: 0, parent: g });
    for (const x of [-0.6, 0.55]) k.cyl(0.04, 0.04, 0.1, 'mug', { at: [x, 0.62, -0.15], parent: g });
    // stools tucked under the near edge
    for (const x of [-0.45, 0.45]) {
      k.cyl(0.13, 0.13, 0.02, 'lamp', { at: [x, 0, 0.4], parent: g });
      k.cyl(0.02, 0.02, 0.4, 'lamp', { at: [x, 0.02, 0.4], sides: 6, parent: g });
      k.cyl(0.16, 0.15, 0.07, 'wood', { at: [x, 0.4, 0.4], parent: g });
    }
    return g;
  } },
  { name: 'snack', kind: 'prop', footprint: [1, 1], turn: 1, build(k) {
    const g = group();
    const body = k.box(0.72, 1.07, 0.6, 'purple', { parent: g });
    const win = k.box(0.56, 0.66, 0.14, 'purple', { at: [0, 0.27, 0.27], sharp: true, parent: g });
    k.carve(body, win); // a window the snacks stand in
    k.box(0.56, 0.66, 0.01, 'panel', { at: [0, 0.27, 0.205], sharp: true, parent: g });
    const cols = ['candy1', 'candy2', 'candy3', 'candy4', 'candy5'];
    for (let row = 0; row < 4; row++) {
      k.box(0.56, 0.01, 0.13, 'steel', { at: [0, 0.34 + row * 0.15, 0.27], sharp: true, parent: g });
      for (let i = 0; i < 4; i++) k.box(0.08, 0.09, 0.05, cols[(i + row * 2) % 5], { at: [-0.18 + i * 0.12, 0.35 + row * 0.15, 0.27], sharp: true, parent: g });
    }
    k.box(0.56, 0.06, 0.01, 'glowYellow', { at: [0, 0.98, 0.3], sharp: true, parent: g }); // the lit sign
    k.box(0.36, 0.12, 0.03, 'panel', { at: [0, 0.1, 0.3], sharp: true, parent: g }); // the drop
    return g;
  } },
  { name: 'water', kind: 'prop', footprint: [1, 1], turn: 2, build(k) {
    const g = group();
    k.box(0.44, 0.46, 0.44, 'grey', { parent: g });
    k.box(0.28, 0.08, 0.01, 'panel', { at: [0, 0.2, 0.22], sharp: true, parent: g });
    for (const [x, c] of [[-0.07, 'tapBlue'], [0.07, 'tapRed']]) k.box(0.05, 0.03, 0.04, c, { at: [x, 0.26, 0.23], parent: g });
    k.lathe([[0, 0], [0.16, 0], [0.17, 0.06], [0.17, 0.34], [0.12, 0.4], [0.05, 0.42], [0, 0.42]], 'bottle', { at: [0, 0.46, 0], parent: g });
    return g;
  } },
  // the lounge and the rest of the floor
  { name: 'coffee-table', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    k.cyl(0.12, 0.14, 0.02, 'lamp', { parent: g });
    k.cyl(0.03, 0.03, 0.2, 'lamp', { at: [0, 0.02, 0], sides: 6, parent: g });
    k.cyl(0.36, 0.36, 0.04, 'tableTop', { at: [0, 0.22, 0], sides: 24, parent: g });
    k.box(0.22, 0.03, 0.16, 'notebook', { at: [-0.06, 0.26, 0.02], rot: [0, 0.3, 0], sharp: true, parent: g });
    k.cyl(0.04, 0.04, 0.09, 'mug', { at: [0.17, 0.26, -0.07], parent: g });
    return g;
  } },
  { name: 'floor-lamp', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    k.cyl(0.14, 0.15, 0.04, 'lamp', { parent: g });
    k.cyl(0.015, 0.015, 1.1, 'lamp', { at: [0, 0.04, 0], sides: 6, parent: g });
    k.lathe([[0.12, 0], [0.18, 0], [0.13, 0.3], [0.08, 0.3]], 'shade', { at: [0, 1.12, 0], parent: g });
    k.cyl(0.11, 0.11, 0.01, 'glowYellow', { at: [0, 1.4, 0], parent: g });
    return g;
  } },
  { name: 'coat-rack', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    for (const r of [0, Math.PI / 2]) k.box(0.46, 0.03, 0.05, 'lamp', { rot: [0, r, 0], sharp: true, parent: g });
    k.cyl(0.025, 0.03, 1.36, 'woodDark', { at: [0, 0.03, 0], sides: 6, parent: g });
    // two coats on the sides the camera sees, a hat on top
    k.box(0.06, 0.56, 0.28, 'coatBlue', { at: [0.07, 0.62, 0.02], rot: [0, 0, -0.05], parent: g });
    k.box(0.26, 0.52, 0.06, 'coatRed', { at: [0, 0.68, 0.07], rot: [0.05, 0, 0], parent: g });
    k.cyl(0.16, 0.16, 0.02, 'lamp', { at: [0, 1.36, 0], parent: g });
    k.cyl(0.09, 0.1, 0.1, 'lamp', { at: [0, 1.38, 0], parent: g });
    return g;
  } },
  { name: 'printer', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    k.box(0.72, 0.36, 0.7, 'stand', { parent: g });
    k.box(0.52, 0.15, 0.01, 'standDark', { at: [0, 0.1, 0.35], sharp: true, parent: g });
    k.box(0.64, 0.34, 0.62, 'white', { at: [0, 0.36, 0], parent: g });
    k.box(0.4, 0.02, 0.44, 'grey', { at: [-0.08, 0.7, -0.02], sharp: true, parent: g }); // the scanner lid
    k.box(0.42, 0.14, 0.03, 'paper', { at: [0, 0.7, -0.24], rot: [-0.3, 0, 0], sharp: true, parent: g }); // paper in
    k.box(0.4, 0.01, 0.26, 'paper', { at: [0, 0.5, 0.3], sharp: true, parent: g }); // a printout
    k.box(0.05, 0.03, 0.01, 'glowGreen', { at: [0.24, 0.6, 0.31], sharp: true, parent: g });
    return g;
  } },
  { name: 'cactus', kind: 'nature', footprint: [1, 1], build(k) {
    const g = group();
    k.lathe([[0, 0], [0.16, 0], [0.19, 0.2], [0, 0.2]], 'pot', { parent: g });
    k.cyl(0.21, 0.21, 0.03, 'potRim', { at: [0, 0.19, 0], parent: g });
    k.fuse([
      ['capsule', [0, 0.2, 0], [0, 0.82, 0], 0.08],
      ['capsule', [0, 0.45, 0], [-0.17, 0.45, 0], 0.05],
      ['capsule', [-0.17, 0.45, 0], [-0.17, 0.66, 0], 0.05],
      ['capsule', [0, 0.36, 0], [0.16, 0.36, 0], 0.05],
      ['capsule', [0.16, 0.36, 0], [0.16, 0.54, 0], 0.05],
    ], 'cactus', { blend: 0.03, parent: g });
    k.blob(0.045, 'flower', { at: [0, 0.91, 0], lumpy: 0.2, parent: g });
    return g;
  } },
  // a long planter of big leaves, filling the space it blocks in the-office
  { name: 'planter', kind: 'nature', footprint: [2, 3], sway: true, build(k) {
    const g = group();
    k.box(0.9, 0.34, 2.2, 'planterBox', { parent: g });
    k.box(0.8, 0.02, 2.1, 'soil', { at: [0, 0.33, 0], sharp: true, parent: g });
    for (const [z, hgt, n] of [[-0.7, 0.75, 5], [0, 1.05, 7], [0.7, 0.65, 5]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k.jit(0.2);
        const stem = group();
        stem.position.set(0, 0.34, z);
        stem.rotation.set(0, a, 0);
        g.add(stem);
        const arm = group();
        arm.rotation.set(0, 0, -(0.35 + (i % 3) * 0.2));
        stem.add(arm);
        const len = hgt * (0.6 + (i % 2) * 0.3);
        k.cyl(0.01, 0.015, len, 'stem', { sides: 5, parent: arm });
        k.blob(0.21, i % 2 ? 'leaf' : 'leafDark', { at: [0, len + 0.07, 0], scale: [1.4, 0.3, 0.75], lumpy: 0.05, detail: 0, parent: arm });
      }
      k.blob(0.16, 'leafLight', { at: [0, 0.34 + hgt * 0.75, z], lumpy: 0.1, detail: 1, parent: g });
    }
    return g;
  } },
  { name: 'bin', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    const bin = k.cyl(0.19, 0.16, 0.33, 'metal', { parent: g });
    const hollow = k.cyl(0.17, 0.14, 0.33, 'metal', { at: [0, 0.03, 0], parent: g });
    k.carve(bin, hollow);
    return g;
  } },
  // new pieces, for the empty spots of the-office's floor
  { name: 'server-rack', kind: 'prop', footprint: [1, 1], turn: 3, build(k) {
    const g = group();
    k.box(0.6, 1.24, 0.66, 'rack', { parent: g });
    // units front and back, as in a real rack: the back is what shows with it against a wall
    for (const side of [1, -1]) {
      const face = (z) => side * z;
      k.box(0.52, 1.1, 0.01, 'panel', { at: [0, 0.07, face(0.33)], sharp: true, parent: g });
      for (let i = 0; i < 7; i++) {
        const y = 0.12 + i * 0.15;
        k.box(0.48, 0.11, 0.02, 'rackUnit', { at: [0, y, face(0.335)], sharp: true, parent: g });
        for (let j = 0; j < 3; j++) k.box(0.02, 0.02, 0.01, ['glowGreen', 'glowBlue', 'glowYellow'][(i + j + k.variant) % 3], { at: [side * (0.12 + j * 0.04), y + 0.045, face(0.35)], sharp: true, parent: g });
        if (side > 0) k.box(0.2, 0.015, 0.01, 'vent', { at: [-0.1, y + 0.045, 0.35], sharp: true, parent: g });
        else for (let j = 0; j < 4; j++) k.box(0.03, 0.03, 0.01, 'vent', { at: [0.1 - j * 0.05, y + 0.04, -0.35], sharp: true, parent: g }); // ports
      }
    }
    k.box(0.62, 0.03, 0.68, 'rack', { at: [0, 1.24, 0], parent: g });
    return g;
  } },
  { name: 'lockers', kind: 'prop', footprint: [1, 1], turn: 1, build(k) {
    const g = group();
    k.box(0.9, 1.3, 0.5, 'lockerBody', { parent: g });
    const cols = ['locker1', 'locker2', 'locker3'];
    for (let i = 0; i < 3; i++) {
      const x = -0.29 + i * 0.29;
      k.box(0.27, 1.22, 0.02, cols[i], { at: [x, 0.04, 0.255], sharp: true, parent: g });
      for (let v = 0; v < 3; v++) k.box(0.14, 0.01, 0.01, 'lockerBody', { at: [x, 1.08 + v * 0.03, 0.27], sharp: true, parent: g }); // vents
      k.box(0.02, 0.1, 0.02, 'steel', { at: [x + 0.09, 0.6, 0.27], parent: g }); // the handle
    }
    k.box(0.16, 0.12, 0.01, 'note', { at: [0, 0.82, 0.27], rot: [0, 0, -0.06], sharp: true, parent: g });
    k.box(0.32, 0.12, 0.28, 'file', { at: [-0.15, 1.3, 0], rot: [0, 0.2, 0], parent: g }); // a box on top
    return g;
  } },
  // a whiteboard on a wheeled stand, its face toward +z
  { name: 'whiteboard', kind: 'prop', footprint: [1, 1], turn: 1, build(k) {
    const g = group();
    for (const x of [-0.42, 0.42]) {
      k.box(0.06, 0.03, 0.4, 'lamp', { at: [x, 0.05, 0], sharp: true, parent: g });
      for (const z of [-0.17, 0.17]) k.cyl(0.03, 0.03, 0.05, 'lamp', { at: [x, 0, z], sides: 6, parent: g });
      k.box(0.03, 1.2, 0.03, 'steel', { at: [x, 0.08, 0], sharp: true, parent: g });
    }
    k.box(0.86, 0.6, 0.03, 'steel', { at: [0, 0.6, 0], parent: g });
    k.box(0.8, 0.54, 0.01, 'surface', { at: [0, 0.63, 0.02], sharp: true, parent: g });
    // a sketch: a few boxes and arrows in marker colours
    for (const [x, y, w, c] of [[-0.25, 1.0, 0.16, 'ink1'], [0.02, 1.0, 0.16, 'ink2'], [0.25, 0.86, 0.16, 'ink3'], [-0.12, 0.76, 0.34, 'ink1']])
      k.box(w, 0.05, 0.005, c, { at: [x, y, 0.028], sharp: true, parent: g });
    k.box(0.3, 0.02, 0.05, 'steel', { at: [0, 0.6, 0.04], sharp: true, parent: g }); // the pen tray
    for (const [x, c] of [[-0.08, 'ink1'], [0, 'ink2'], [0.08, 'ink3']]) k.cyl(0.008, 0.008, 0.07, c, { at: [x, 0.625, 0.045], rot: [0, 0, Math.PI / 2], sides: 5, parent: g });
    return g;
  } },
  { name: 'umbrella-stand', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    k.cyl(0.13, 0.12, 0.42, 'metal', { parent: g });
    k.cyl(0.135, 0.135, 0.03, 'steel', { at: [0, 0.42, 0], parent: g });
    // furled umbrellas leaning out, their hooked handles on top
    for (const [a, c, lean] of [[0.4, 'coatRed', 0.12], [2.4, 'ink2', 0.18], [4.3, 'locker2', 0.1]]) {
      const u = group();
      u.position.set(Math.cos(a) * 0.04, 0.05, Math.sin(a) * 0.04);
      u.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean);
      g.add(u);
      k.cone(0.045, 0.6, c, { at: [0, 0.8, 0], rot: [Math.PI, 0, 0], sides: 6, parent: u }); // tip down
      k.cyl(0.01, 0.01, 0.12, 'handle', { at: [0, 0.8, 0], sides: 5, parent: u });
      k.torus(0.03, 0.009, 'handle', { at: [0.03, 0.93, 0], parent: u });
    }
    return g;
  } },
  { name: 'recycling', kind: 'prop', footprint: [1, 1], turn: 2, build(k) {
    const g = group();
    for (const [x, c] of [[-0.29, 'binBlue'], [0, 'binYellow'], [0.29, 'binGreen']]) {
      k.box(0.26, 0.48, 0.34, c, { at: [x, 0, 0], parent: g });
      k.box(0.28, 0.04, 0.36, c, { at: [x, 0.48, 0], parent: g });
      k.box(0.14, 0.01, 0.05, 'panel', { at: [x, 0.52, 0.04], sharp: true, parent: g }); // the slot
      k.box(0.12, 0.08, 0.01, 'label', { at: [x, 0.32, 0.175], sharp: true, parent: g });
    }
    return g;
  } },
  // the sofa in three seats, one sprite each: the-office draws a seat at a time, so whoever sits on
  // one is drawn between it and the next. Each is a 1×1 tile: the back on -z, the seat toward +z
  ...['left', 'mid', 'right'].map((seat) => ({ name: `sofa-${seat}`, kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    const x0 = seat === 'left' ? -0.44 : -0.5;
    const x1 = seat === 'right' ? 0.44 : 0.5;
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const arm = 0.2;
    // the frame runs on into the next seat, sharp where they meet so the seam does not show
    k.box(w, 0.18, 0.82, 'sofaBase', { at: [cx, 0, 0.01], sharp: true, parent: g });
    k.box(w, 0.66, 0.12, 'sofaBack', { at: [cx, 0, -0.34], sharp: true, parent: g });
    // a seat cushion and a back cushion per seat, between the arms at the ends
    const s0 = seat === 'left' ? x0 + arm : x0 + 0.01;
    const s1 = seat === 'right' ? x1 - arm : x1 - 0.01;
    k.box(s1 - s0, 0.1, 0.62, 'sofaSeat', { at: [(s0 + s1) / 2, 0.18, 0.1], parent: g });
    k.box(s1 - s0, 0.4, 0.16, 'sofaSeat', { at: [(s0 + s1) / 2, 0.2, -0.22], rot: [-0.12, 0, 0], parent: g });
    for (const [end, x] of [['left', x0 + arm / 2], ['right', x1 - arm / 2]])
      if (seat === end) k.box(arm, 0.44, 0.82, 'sofaArm', { at: [x, 0, 0.01], parent: g });
    if (seat === 'left') k.box(0.22, 0.22, 0.08, 'pillow', { at: [x0 + arm + 0.16, 0.28, -0.08], rot: [-0.25, 0.3, 0.1], parent: g });
    return g;
  } })),
  // the swivel chair in two sprites, as the-office draws it: the seat before whoever sits, the back
  // (with the arm rests) before or after them by which way they face. chair-back has the back on -z
  // (they face +z, "down"); chair-back-up is the same piece turned, the back toward the camera
  // The back's arm rests and cushion float on their own (the lint says so): they meet the seat's sprite.
  { name: 'chair-seat', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      k.box(0.24, 0.025, 0.04, 'chairFrame', { at: [Math.cos(a) * 0.12, 0.04, -Math.sin(a) * 0.12], rot: [0, a, 0], sharp: true, parent: g });
      k.cyl(0.025, 0.025, 0.04, 'caster', { at: [Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24], sides: 6, parent: g });
    }
    k.cyl(0.025, 0.025, 0.16, 'chairFrame', { at: [0, 0.04, 0], sides: 6, parent: g });
    k.box(0.6, 0.12, 0.6, 'chairCushion', { at: [0, 0.2, 0], parent: g });
    return g;
  } },
  ...[['chair-back', 0], ['chair-back-up', 2]].map(([name, turn]) => ({ name, kind: 'prop', footprint: [1, 1], turn, base: 0.2, build(k) {
    const g = group();
    k.box(0.06, 0.16, 0.06, 'chairFrame', { at: [0, 0.2, -0.27], sharp: true, parent: g }); // the bracket to the seat
    k.box(0.58, 0.48, 0.08, 'chairCushion', { at: [0, 0.34, -0.29], rot: [-0.08, 0, 0], parent: g });
    k.box(0.44, 0.12, 0.02, 'chairHighlight', { at: [0, 0.68, -0.245], rot: [-0.08, 0, 0], sharp: true, parent: g });
    for (const x of [-0.33, 0.33]) {
      k.box(0.04, 0.14, 0.04, 'chairFrame', { at: [x, 0.32, 0], sharp: true, parent: g });
      k.box(0.06, 0.03, 0.42, 'chairFrame', { at: [x, 0.46, -0.02], parent: g });
    }
    return g;
  } })),
  // the working desks, at the-office's own measures (a world unit there is 1/39.2 m up, a tile across),
  // so what it still draws on top meets them: the screen (lit while someone works) and the lamps' light.
  // Their front is +z, where the chair is. The nook desks come in three sprites, drawn around the chair:
  // the nook's back and left side, the desk, and its right side with the shelf
  ...[['workdesk', 'open'], ['workdesk-lamp', 'lamp'], ['workdesk-nook', 'nook']].map(([name, form]) => ({
    name, kind: 'prop', footprint: form === 'nook' ? [1, 1] : [2, 1], build(k) {
      const g = group();
      const z = (u) => u / 39.2; // the-office's heights
      const nook = form === 'nook';
      const [x0, x1] = nook ? [-0.43, 0.43] : [-0.8, 0.8];
      const [y0, y1] = [-0.44, 0.44];
      const zt = z(22);
      for (const [lx, ly] of [[x0 + 0.06, y0 + 0.06], [x1 - 0.06, y0 + 0.06], [x0 + 0.06, y1 - 0.06], [x1 - 0.06, y1 - 0.06]])
        k.box(0.08, zt - z(4), 0.08, 'metal', { at: [lx, 0, ly], sharp: true, parent: g });
      k.box(x1 - x0, z(4), y1 - y0, 'wood', { at: [0, zt - z(4), 0], parent: g });
      if (!nook) {
        k.box(0.46, zt - z(4), y1 - y0 - 0.12, 'pedestal', { at: [x1 - 0.27, 0, 0], parent: g });
        for (const u of [3, 11]) {
          k.box(0.38, z(6), 0.01, 'drawer', { at: [x1 - 0.27, z(u), y1 - 0.055], sharp: true, parent: g });
          k.box(0.14, z(1), 0.01, 'drawerHandle', { at: [x1 - 0.27, z(u + 3), y1 - 0.045], sharp: true, parent: g });
        }
      }
      // the monitor on the far side: its face, at z -0.18, is where the-office draws the screen
      k.box(0.16, z(3), 0.06, 'lamp', { at: [0, zt, -0.23], sharp: true, parent: g });
      k.box(0.6, z(16), 0.1, 'plastic', { at: [0, zt + z(2), -0.23], parent: g });
      // keyboard, mouse, a mug of coffee
      k.box(0.4, z(1.5), 0.13, 'keys', { at: [0, zt, 0.085], sharp: true, parent: g });
      k.box(0.09, z(1.5), 0.09, 'mouse', { at: [0.325, zt, 0.085], parent: g });
      const mx = x0 + 0.4;
      k.cyl(0.06, 0.06, z(6), 'mugWhite', { at: [mx, zt, -0.32], parent: g });
      k.cyl(0.05, 0.05, 0.005, 'handle', { at: [mx, zt + z(6), -0.32], parent: g });
      if (!nook) {
        k.box(0.2, 0.005, 0.28, 'paper', { at: [x1 - 0.85, zt, 0.18], sharp: true, parent: g });
        k.box(0.2, 0.005, 0.28, 'paper2', { at: [x1 - 0.8, zt + 0.006, 0.22], sharp: true, parent: g });
        k.box(0.22, z(1.6), 0.2, 'notebookBlue', { at: [x0 + 0.61, zt, 0.2], sharp: true, parent: g });
      }
      if (form === 'lamp') {
        k.box(0.12, z(1), 0.12, 'lamp', { at: [x0 + 0.16, zt, y1 - 0.18], sharp: true, parent: g });
        k.box(0.02, z(12), 0.02, 'lamp', { at: [x0 + 0.16, zt + z(1), y1 - 0.18], sharp: true, parent: g });
        k.box(0.22, z(1), 0.2, 'lamp', { at: [x0 + 0.19, zt + z(12), y1 - 0.18], sharp: true, parent: g }); // its light: drawn by the-office
      }
      return g;
    },
  })),
  { name: 'nook-back', kind: 'structure', footprint: [1, 1], build(k) {
    const g = group();
    const h = 50 / 39.2;
    k.box(1, h, 0.05, 'nookPanel', { at: [0, 0, -0.475], sharp: true, parent: g });
    for (const x of [-0.25, 0, 0.25]) k.box(0.015, h - 0.2, 0.005, 'slat', { at: [x, 0.05, -0.448], sharp: true, parent: g });
    k.box(0.05, h, 0.55, 'case', { at: [-0.475, 0, -0.225], sharp: true, parent: g });
    return g;
  } },
  { name: 'nook-front', kind: 'structure', footprint: [1, 1], build(k) {
    const g = group();
    const z = (u) => u / 39.2;
    k.box(0.05, z(50), 0.55, 'case', { at: [0.475, 0, -0.225], sharp: true, parent: g });
    k.box(0.9, z(4), 0.35, 'case', { at: [0, z(46), -0.275], sharp: true, parent: g });
    // two books and a small plant on the shelf, a lamp under it (its light: drawn by the-office)
    k.box(0.08, z(7), 0.2, 'notebookBlue', { at: [-0.32, z(50), -0.28], sharp: true, parent: g });
    k.box(0.07, z(6), 0.2, 'notebook', { at: [-0.235, z(50), -0.28], sharp: true, parent: g });
    k.cyl(0.06, 0.05, z(4), 'pot', { at: [0.26, z(50), -0.29], parent: g });
    k.blob(0.07, 'leaf', { at: [0.26, z(50) + 0.12, -0.29], lumpy: 0.15, parent: g });
    k.box(0.16, z(5), 0.24, 'lamp', { at: [0, z(41), -0.32], sharp: true, parent: g });
    return g;
  } },
  // the meeting table, 2×1 tiles at the-office's measures: its laptop's screen still blinks there, drawn on top
  { name: 'meeting-table', kind: 'prop', footprint: [2, 1], build(k) {
    const g = group();
    const z = (u) => u / 39.2;
    const [x0, x1, y0, y1] = [-0.92, 0.92, -0.38, 0.38];
    const zt = z(22);
    for (const [lx, ly] of [[x0 + 0.15, y0 + 0.13], [x1 - 0.15, y0 + 0.13], [x0 + 0.15, y1 - 0.13], [x1 - 0.15, y1 - 0.13]])
      k.box(0.1, zt - z(4), 0.1, 'tableLeg', { at: [lx, 0, ly], sharp: true, parent: g });
    k.box(x1 - x0, z(5), y1 - y0, 'tableWood', { at: [0, zt - z(5), 0], parent: g });
    k.box(0.3, 0.005, 0.3, 'paper', { at: [-0.05, zt, -0.03], sharp: true, parent: g });
    k.box(0.3, 0.005, 0.3, 'paper2', { at: [0.03, zt + 0.006, 0.05], sharp: true, parent: g });
    // a laptop at one end (its screen, the face at z -0.12, is drawn by the-office), a mug at the other
    k.box(0.36, z(1), 0.28, 'keys', { at: [x0 + 0.32, zt, -0.02], sharp: true, parent: g });
    k.box(0.36, z(10), 0.04, 'laptopLid', { at: [x0 + 0.32, zt + z(1), -0.14], sharp: true, parent: g });
    k.cyl(0.06, 0.06, z(5), 'mugWhite', { at: [x1 - 0.3, zt, 0.04], parent: g });
    return g;
  } },
  // the requests tray on its post: the notes in it and the flag are drawn by the-office, by how many are open
  { name: 'inbox', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    const z = (u) => u / 39.2;
    k.box(0.32, 0.02, 0.32, 'metal', { parent: g });
    k.box(0.12, z(14), 0.12, 'metal', { parent: g });
    k.box(0.64, z(4), 0.56, 'tray', { at: [0, z(14), 0], parent: g });
    for (const [w, d, x, zz] of [[0.64, 0.03, 0, 0.265], [0.64, 0.03, 0, -0.265], [0.03, 0.56, 0.305, 0], [0.03, 0.56, -0.305, 0]])
      k.box(w, z(2), d, 'trayRim', { at: [x, z(18), zz], sharp: true, parent: g });
    k.box(0.36, z(5), 0.01, 'label', { at: [0, z(9), 0.065], sharp: true, parent: g }); // a sign on the post
    return g;
  } },
];

// Not a showcase: the pieces are what the-office draws, exported with
//   node scripts/sprite.mjs officeink the-office --outline '#262a36'
export function layout(place) {
  ASSETS.forEach((a, i) => place(a.name, [(i % 8) * 2.5, Math.floor(i / 8) * 2.5]));
}
