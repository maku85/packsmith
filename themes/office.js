// Theme: office. An open-plan office at night or by day: work desks with their screens and lamps lit,
// a meeting corner, a kitchen, a lounge. The furniture is drawn at the heights of themes/the-office.js
// (an isometric game's squat proportions) and stood up to real scale by TALL; walls, floor and carpet
// are built at real scale. Screens and lamps glow and carry a light, so they show at night.
import * as THREE from 'three';

const group = () => new THREE.Group();

function sofaSeat(k, g, seat) {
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
}

const WALL_H = 2.6;
const TALL = 1.3; // the-office's heights to real ones: a desk top at 0.56 m becomes 0.73 m

const ASSETS_AT_OFFICE_HEIGHT = [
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
  // against a wall at the back of its tile (-z), the books facing +z; variants stock it differently
  { name: 'shelf', kind: 'prop', footprint: [1, 1], variants: 3, build(k) {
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
  { name: 'coffee', kind: 'prop', footprint: [0.6, 0.5], build(k) {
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
  // the kitchen, its fronts toward +z
  { name: 'fridge', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    k.box(0.74, 1.17, 0.7, 'white', { parent: g });
    k.box(0.72, 0.01, 0.02, 'grey', { at: [0, 0.66, 0.35], sharp: true, parent: g }); // the door split
    for (const [y, h] of [[0.3, 0.26], [0.74, 0.28]]) k.box(0.04, h, 0.04, 'grey', { at: [0.27, y, 0.37], parent: g });
    k.box(0.14, 0.18, 0.01, 'note', { at: [-0.2, 0.86, 0.355], rot: [0, 0, 0.08], sharp: true, parent: g });
    k.cyl(0.03, 0.03, 0.02, 'magnet', { at: [-0.02, 0.84, 0.35], rot: [Math.PI / 2, 0, 0], sides: 8, parent: g });
    return g;
  } },
  { name: 'counter', kind: 'prop', footprint: [1, 1], build(k) {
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
  { name: 'snack', kind: 'prop', footprint: [1, 1], build(k) {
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
  { name: 'water', kind: 'prop', footprint: [0.5, 0.5], build(k) {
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
  { name: 'floor-lamp', kind: 'prop', footprint: [0.4, 0.4], light: { range: 3.5, intensity: 2.5 }, build(k) {
    const g = group();
    k.cyl(0.14, 0.15, 0.04, 'lamp', { parent: g });
    k.cyl(0.015, 0.015, 1.1, 'lamp', { at: [0, 0.04, 0], sides: 6, parent: g });
    k.lathe([[0.12, 0], [0.18, 0], [0.13, 0.3], [0.08, 0.3]], 'shade', { at: [0, 1.12, 0], parent: g });
    k.cyl(0.11, 0.11, 0.01, 'glowLamp', { at: [0, 1.4, 0], parent: g });
    k.cyl(0.1, 0.1, 0.01, 'glowLamp', { at: [0, 1.13, 0], parent: g }); // the bulb's light, seen from below
    return g;
  } },
  { name: 'coat-rack', kind: 'prop', footprint: [0.5, 0.5], build(k) {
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
  { name: 'cactus', kind: 'nature', footprint: [0.5, 0.5], build(k) {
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
  // a long planter of big leaves, a divider between areas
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
  { name: 'bin', kind: 'prop', footprint: [0.4, 0.4], build(k) {
    const g = group();
    const bin = k.cyl(0.19, 0.16, 0.33, 'metal', { parent: g });
    const hollow = k.cyl(0.17, 0.14, 0.33, 'metal', { at: [0, 0.03, 0], parent: g });
    k.carve(bin, hollow);
    return g;
  } },
  // more pieces for the floor
  { name: 'server-rack', kind: 'prop', footprint: [1, 1], build(k) {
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
  { name: 'lockers', kind: 'prop', footprint: [1, 1], build(k) {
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
  { name: 'whiteboard', kind: 'prop', footprint: [1, 1], build(k) {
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
  { name: 'umbrella-stand', kind: 'prop', footprint: [0.4, 0.4], build(k) {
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
  { name: 'recycling', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    for (const [x, c] of [[-0.29, 'binBlue'], [0, 'binYellow'], [0.29, 'binGreen']]) {
      k.box(0.26, 0.48, 0.34, c, { at: [x, 0, 0], parent: g });
      k.box(0.28, 0.04, 0.36, c, { at: [x, 0.48, 0], parent: g });
      k.box(0.14, 0.01, 0.05, 'panel', { at: [x, 0.52, 0.04], sharp: true, parent: g }); // the slot
      k.box(0.12, 0.08, 0.01, 'label', { at: [x, 0.32, 0.175], sharp: true, parent: g });
    }
    return g;
  } },
  // a swivel chair, the back on -z: it faces +z
  { name: 'chair', kind: 'prop', footprint: [0.7, 0.7], build(k) {
    const g = group();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      k.box(0.24, 0.025, 0.04, 'chairFrame', { at: [Math.cos(a) * 0.12, 0.04, -Math.sin(a) * 0.12], rot: [0, a, 0], sharp: true, parent: g });
      k.cyl(0.025, 0.025, 0.04, 'caster', { at: [Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24], sides: 6, parent: g });
    }
    k.cyl(0.025, 0.025, 0.16, 'chairFrame', { at: [0, 0.04, 0], sides: 6, parent: g });
    k.box(0.6, 0.12, 0.6, 'chairCushion', { at: [0, 0.2, 0], parent: g });
    k.box(0.06, 0.16, 0.06, 'chairFrame', { at: [0, 0.2, -0.27], sharp: true, parent: g }); // the bracket to the seat
    k.box(0.58, 0.48, 0.08, 'chairCushion', { at: [0, 0.34, -0.29], rot: [-0.08, 0, 0], parent: g });
    k.box(0.44, 0.12, 0.02, 'chairHighlight', { at: [0, 0.68, -0.245], rot: [-0.08, 0, 0], sharp: true, parent: g });
    for (const x of [-0.33, 0.33]) {
      k.box(0.04, 0.14, 0.04, 'chairFrame', { at: [x, 0.32, 0], sharp: true, parent: g });
      k.box(0.06, 0.03, 0.42, 'chairFrame', { at: [x, 0.46, -0.02], parent: g });
    }
    return g;
  } },
  // a three-seat sofa, the back on -z: the seats run into each other, sharp where they meet
  { name: 'sofa', kind: 'prop', footprint: [2.2, 0.9], build(k) {
    const g = group();
    for (const [i, seat] of ['left', 'mid', 'right'].entries()) {
      const s = group();
      s.position.x = (i - 1) * 0.72;
      s.scale.x = 0.72;
      g.add(s);
      sofaSeat(k, s, seat);
    }
    return g;
  } },
  // the work desks: their front is +z, where the chair goes. The screen and the lamps glow and light
  // the desk (the lamp first: an asset's light takes its first glowing colour). desk-nook is a single
  // desk in its own booth: panels behind and on the sides, a shelf with a lamp under it
  ...[['desk', 'open'], ['desk-lamp', 'lamp'], ['desk-nook', 'nook']].map(([name, form]) => ({
    name, kind: 'prop', footprint: form === 'nook' ? [1, 1] : [1.6, 0.9], light: { range: 2.5, intensity: 1.6 }, build(k) {
      const g = group();
      const z = (u) => u / 39.2; // the-office's heights, in its world units
      const nook = form === 'nook';
      const [x0, x1] = nook ? [-0.43, 0.43] : [-0.8, 0.8];
      const [y0, y1] = [-0.44, 0.44];
      const zt = z(22);
      if (form === 'lamp') {
        k.box(0.12, z(1), 0.12, 'lamp', { at: [x0 + 0.16, zt, y1 - 0.18], sharp: true, parent: g });
        k.box(0.02, z(12), 0.02, 'lamp', { at: [x0 + 0.16, zt + z(1), y1 - 0.18], sharp: true, parent: g });
        k.box(0.22, z(1.5), 0.2, 'lamp', { at: [x0 + 0.19, zt + z(12), y1 - 0.18], sharp: true, parent: g });
        k.box(0.18, z(0.4), 0.16, 'glowLamp', { at: [x0 + 0.19, zt + z(11.7), y1 - 0.18], sharp: true, parent: g });
      }
      if (nook) {
        const h = z(50);
        k.box(0.16, z(5), 0.24, 'lamp', { at: [0, z(41), -0.32], sharp: true, parent: g }); // under the shelf
        k.box(0.14, z(0.4), 0.2, 'glowLamp', { at: [0, z(40.7), -0.32], sharp: true, parent: g });
        k.box(1, h, 0.05, 'nookPanel', { at: [0, 0, -0.475], sharp: true, parent: g });
        for (const x of [-0.25, 0, 0.25]) k.box(0.015, h - 0.2, 0.005, 'slat', { at: [x, 0.05, -0.448], sharp: true, parent: g });
        for (const x of [-0.475, 0.475]) k.box(0.05, h, 0.55, 'case', { at: [x, 0, -0.225], sharp: true, parent: g });
        k.box(0.9, z(4), 0.35, 'case', { at: [0, z(46), -0.275], sharp: true, parent: g });
        k.box(0.08, z(7), 0.2, 'notebookBlue', { at: [-0.32, z(50), -0.28], sharp: true, parent: g });
        k.box(0.07, z(6), 0.2, 'notebook', { at: [-0.235, z(50), -0.28], sharp: true, parent: g });
        k.cyl(0.06, 0.05, z(4), 'pot', { at: [0.26, z(50), -0.29], parent: g });
        k.blob(0.07, 'leaf', { at: [0.26, z(50) + 0.12, -0.29], lumpy: 0.15, parent: g });
      }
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
      // the monitor on the far side, its screen toward the chair
      k.box(0.16, z(3), 0.06, 'lamp', { at: [0, zt, -0.23], sharp: true, parent: g });
      k.box(0.6, z(16), 0.1, 'plastic', { at: [0, zt + z(2), -0.23], parent: g });
      k.box(0.54, z(13), 0.01, 'glowScreen', { at: [0, zt + z(3.5), -0.175], sharp: true, parent: g });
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
      return g;
    },
  })),
  // the meeting table: a laptop left open at one end, its screen lit, a mug at the other
  { name: 'meeting-table', kind: 'prop', footprint: [1.9, 0.8], light: { range: 2, intensity: 1 }, build(k) {
    const g = group();
    const z = (u) => u / 39.2;
    const [x0, x1, y0, y1] = [-0.92, 0.92, -0.38, 0.38];
    const zt = z(22);
    for (const [lx, ly] of [[x0 + 0.15, y0 + 0.13], [x1 - 0.15, y0 + 0.13], [x0 + 0.15, y1 - 0.13], [x1 - 0.15, y1 - 0.13]])
      k.box(0.1, zt - z(4), 0.1, 'tableLeg', { at: [lx, 0, ly], sharp: true, parent: g });
    k.box(x1 - x0, z(5), y1 - y0, 'tableWood', { at: [0, zt - z(5), 0], parent: g });
    k.box(0.3, 0.005, 0.3, 'paper', { at: [-0.05, zt, -0.03], sharp: true, parent: g });
    k.box(0.3, 0.005, 0.3, 'paper2', { at: [0.03, zt + 0.006, 0.05], sharp: true, parent: g });
    k.box(0.36, z(1), 0.28, 'keys', { at: [x0 + 0.32, zt, -0.02], sharp: true, parent: g });
    k.box(0.36, z(10), 0.04, 'laptopLid', { at: [x0 + 0.32, zt + z(1), -0.14], sharp: true, parent: g });
    k.box(0.32, z(8), 0.01, 'glowScreen', { at: [x0 + 0.32, zt + z(2), -0.115], sharp: true, parent: g });
    k.cyl(0.06, 0.06, z(5), 'mugWhite', { at: [x1 - 0.3, zt, 0.04], parent: g });
    return g;
  } },
];

// Stood up to real height. Inside a group, so the export bakes the scale into the parts.
const real = (a) => ({ ...a, build(k) {
  const g = group();
  const inner = a.build(k);
  inner.scale.y = TALL;
  g.add(inner);
  return g;
} });

export const ASSETS = [
  ...ASSETS_AT_OFFICE_HEIGHT.map(real),
  // ---------- the room: floor, carpet and walls, at real scale ----------
  // the floor alternates two tones tile by tile: place tile-floor-1 and -2 in a checker
  { name: 'tile-floor', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, k.variant ? 'floorB' : 'floorA');
    return g;
  } },
  { name: 'tile-carpet', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'carpet', 0.01);
    return g;
  } },
  // a wall 2.6 m high on the edge of a tile, with a skirting board; the window's glass is not lit,
  // so the room goes dark at night but for its own lamps and screens
  ...[false, true].map((window) => ({ name: window ? 'wall-window' : 'wall', kind: 'structure', footprint: [1, 0.12], build(k) {
    const g = group();
    k.box(1, WALL_H, 0.12, 'wallpaper', { sharp: true, parent: g });
    for (const s of [-1, 1]) k.box(1, 0.1, 0.02, 'skirting', { at: [0, 0, s * 0.07], sharp: true, parent: g });
    if (window) {
      k.box(0.78, 1.26, 0.16, 'steel', { at: [0, 0.92, 0], sharp: true, parent: g });
      k.box(0.7, 1.18, 0.17, 'glass', { at: [0, 0.96, 0], sharp: true, parent: g });
      k.box(0.7, 0.04, 0.18, 'steel', { at: [0, 1.5, 0], sharp: true, parent: g });
      k.box(0.86, 0.04, 0.24, 'steel', { at: [0, 0.88, 0], sharp: true, parent: g }); // the sill
    }
    return g;
  } })),
  { name: 'wall-corner', kind: 'structure', footprint: [0.12, 0.12], build(k) {
    const g = group();
    k.box(0.12, WALL_H, 0.12, 'wallpaper', { sharp: true, parent: g });
    return g;
  } },
];

// An open-plan office, 12×10 tiles, walled on the north (z −) and the west (x −): a lounge in the
// corner, shelves and the kitchen along the west wall, a pod of four desks in the middle, booths on
// the north wall and a meeting corner on its carpet. Chairs face their desk; rot turns what stands
// against the west wall (E: its back to the wall) or faces the other way (S: toward −z).
export function layout(place) {
  const W = 12;
  const D = 10;
  const E = Math.PI / 2;
  const S = Math.PI;
  const carpet = (x, z) => x >= 8 && z >= 6 && z <= 8;
  for (let x = 0; x < W; x++)
    for (let z = 0; z < D; z++) place(carpet(x, z) ? 'tile-carpet' : `tile-floor-${((x + z) % 2) + 1}`, [x, z]);
  for (let x = 0; x < W; x++) place([2, 5, 9].includes(x) ? 'wall-window' : 'wall', [x, -0.56]);
  for (let z = 0; z < D; z++) place([6, 8].includes(z) ? 'wall-window' : 'wall', [-0.56, z], E);
  place('wall-corner', [-0.56, -0.56]);
  // the lounge in the corner, the shelves beside it on the west wall
  place('floor-lamp', [0, 0]);
  place('sofa', [2, 0.05]);
  place('coffee-table', [2, 1.3]);
  place('plant', [3.7, 0.1]);
  for (const z of [1, 2, 3]) place('shelf', [0, z], E);
  place('lockers', [0, 4], E);
  // the kitchen
  place('fridge', [0, 5], E);
  place('counter', [0, 6], E);
  place('coffee', [0, 7], E);
  place('snack', [0, 8], E);
  place('recycling', [0, 9], E);
  place('island', [2.5, 6.2]);
  place('bin', [1, 9]);
  // the printer corner on the north wall
  place('printer', [5, 0]);
  place('water', [6, 0]);
  place('cactus', [7, 0]);
  // a pod of four desks back to back, each chair on its open side
  for (const [x, z, rot, name] of [[4.5, 3, S, 'desk'], [6.5, 3, S, 'desk-lamp'], [4.5, 4, 0, 'desk-lamp'], [6.5, 4, 0, 'desk']]) {
    place(name, [x, z], rot);
    place('chair', [x, z + (rot ? -0.75 : 0.75)], rot ? 0 : S);
  }
  place('bin', [3.2, 4.6]);
  // the booths, and the server rack at the end of the row
  for (const x of [8, 9, 10]) {
    place('desk-nook', [x, 0]);
    place('chair', [x, 0.8], S);
  }
  place('server-rack', [11, 0]);
  place('plant', [11, 2]);
  // the meeting corner: a table on the carpet, the whiteboard at its end
  place('meeting-table', [9.5, 7]);
  for (const x of [9, 10]) {
    place('chair', [x, 6.35]);
    place('chair', [x, 7.65], S);
  }
  place('whiteboard', [11, 7], -E);
  // the planter between the pod and the kitchen, coats and umbrellas by the way in
  place('planter', [5.5, 7.2], E);
  place('coat-rack', [8, 9.2]);
  place('umbrella-stand', [8.8, 9.2]);
  place('plant', [11, 9]);
}
