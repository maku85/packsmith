// Theme: pirates. 20 assets for a pirate cove: jungle edge, beach, docks, shallows.
// Metres, 1 m grid, origin at footprint centre, base at y = 0. Ships and boats are built
// with their length along x and the bow toward +x; cannons fire toward +z.
import * as THREE from 'three';
import { shoreAt, walkway } from '../src/kit.js';

const group = () => new THREE.Group();

/** Palm: a leaning trunk of stacked segments, fronds drooping from the crown. */
function palm(k, height, lean, frond = 1) {
  const g = group();
  const segs = 5;
  const len = height / segs;
  let x = -lean * height * 0.35;
  let y = 0;
  let tilt = 0;
  for (let i = 0; i < segs; i++) {
    const r = k.chunk(0.07) * (1 - i * 0.08);
    k.cyl(r * 0.9, r, len + 0.02, i % 2 ? 'wood' : 'woodDark', { at: [x, y, 0], rot: [0, 0, -tilt], parent: g });
    x += Math.sin(tilt) * len;
    y += Math.cos(tilt) * len;
    tilt += lean / segs;
  }
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + k.jit(0.2);
    const L = (0.36 + k.rand() * 0.08) * frond;
    const droop = 0.45 + k.rand() * 0.25;
    const dx = Math.cos(a) * L * 0.85;
    const dz = -Math.sin(a) * L * 0.85;
    k.blob(L, i % 2 ? 'foliage' : 'foliageDark', { at: [x + dx, y - 0.03 - Math.sin(droop) * L * 0.6, dz], rot: [0, a, -droop], scale: [1, 0.12, 0.3], parent: g });
  }
  // coconuts around the top of the trunk, not inside it
  const out = k.chunk(0.07) * 0.6 + 0.03;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + k.jit(0.3);
    k.blob(0.05, 'woodDark', { at: [x + Math.cos(a) * out, y - 0.06, Math.sin(a) * out], parent: g });
  }
  return g;
}

export const ASSETS = [
  // ---------- tiles ----------
  { name: 'tile-sand', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'sand');
    for (let i = 0; i < 3; i++) k.blob(0.05 + k.rand() * 0.03, 'sandDark', { at: [k.inside(), 0, k.inside()], scale: [1.4, 0.3, 1], detail: 1, parent: g }); // the beach repeats them
    if (k.rand() < 0.6) k.blob(0.03, 'bone', { at: [k.inside(), 0.01, k.inside()], scale: [1, 0.5, 1], detail: 1, parent: g });
    return g;
  } },
  { name: 'tile-grass', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'grass');
    for (let i = 0; i < 5; i++) k.cone(0.04, 0.1 + k.rand() * 0.08, i % 2 ? 'foliage' : 'foliageDark', { at: [k.inside(), 0, k.inside()], rot: [k.jit(0.3), 0, k.jit(0.3)], parent: g });
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 4, footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'sandDark', water: 'water', surface: -0.07 });
    return g;
  } },
  // shore tiles: pick and turn them with shoreAt(isWater, x, z) in the layout
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'sand', bed: 'sandDark', water: 'water', surface: -0.07 });
      return g;
    },
  })),
  { name: 'tile-dock', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'sandDark', water: 'water', surface: -0.07 });
    for (const x of [-0.4, 0.4]) k.box(0.08, 0.1, 1, 'woodDark', { at: [x, -0.16, 0], sharp: true, parent: g });
    for (let i = 0; i < 5; i++) k.box(0.18, 0.05, 0.98, i % 2 ? 'plank' : 'wood', { at: [-0.4 + i * 0.2, -0.05 + k.jit(0.006), 0], sharp: true, parent: g });
    return g;
  } },

  // ---------- structures ----------
  { name: 'shack', kind: 'structure', footprint: [2, 2], build(k) {
    const g = group();
    const w = 1.5;
    const h = 1.05;
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(k.chunk(0.1), 0.25, k.chunk(0.1), 'woodDark', { at: [x * 0.7, 0, z * 0.7], parent: g });
    k.box(w + 0.2, 0.08, w + 0.2, 'plank', { at: [0, 0.25, 0], parent: g });
    k.box(w, h, w, 'wood', { at: [0, 0.33, 0], parent: g });
    for (let i = 0; i < 5; i++) k.box(0.05, h * (0.85 + k.rand() * 0.1), 0.03, 'woodDark', { at: [-0.6 + i * 0.3, 0.33, w / 2 + 0.01], sharp: true, parent: g });
    const top = 0.33 + h;
    const half = w / 2 + 0.25;
    const rise = half * k.style.roofPitch * 0.9;
    // lean-to roof: one slope, higher at the back
    k.extrude([[-half, 0], [half, 0], [half, 0.12], [-half, 0.12 + rise]], w + 0.4, 'thatch', { at: [0, top, 0], rot: [0, Math.PI / 2, k.jit(0.05)], parent: g });
    k.box(0.36, 0.66, 0.05, 'woodDark', { at: [0.25, 0.33, w / 2 + 0.02], parent: g });
    k.box(0.26, 0.24, 0.05, 'glow', { at: [-0.4, 0.75, w / 2 + 0.02], parent: g });
    k.box(0.32, 0.05, 0.06, 'woodDark', { at: [-0.4, 0.99, w / 2 + 0.03], sharp: true, parent: g });
    k.box(0.26, 0.22, 0.04, 'accent', { at: [w / 2 + 0.02, 0.6, 0.2], rot: [0, Math.PI / 2, 0.15], parent: g });
    return g;
  } },
  { name: 'tavern', kind: 'structure', footprint: [3, 2], build(k) {
    const g = group();
    const w = 2.5;
    const d = 1.5;
    k.box(w + 0.15, 0.2, d + 0.15, 'stoneDark', { parent: g });
    k.box(w, 1.0, d, 'plank', { at: [0, 0.2, 0], parent: g });
    k.box(w + 0.16, 0.08, d + 0.16, 'woodDark', { at: [0, 1.2, 0], parent: g });
    k.box(w + 0.1, 0.8, d + 0.1, 'wood', { at: [0, 1.28, 0], parent: g });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(k.chunk(0.08), 1.9, k.chunk(0.08), 'woodDark', { at: [x * (w / 2 + 0.03), 0.2, z * (d / 2 + 0.03)], sharp: true, parent: g });
    const top = 2.08;
    const half = d / 2 + 0.2;
    k.extrude([[-half, 0], [half, 0], [0, half * k.style.roofPitch * 1.1]], w + 0.35, 'thatch', { at: [0, top, 0], rot: [0, Math.PI / 2, 0], parent: g });
    k.box(0.5, 0.75, 0.05, 'woodDark', { at: [0, 0.2, d / 2 + 0.01], parent: g });
    for (const x of [-0.85, 0.85]) k.box(0.34, 0.3, 0.05, 'glow', { at: [x, 0.5, d / 2 + 0.01], sharp: true, parent: g });
    for (const x of [-0.7, 0, 0.7]) k.box(0.28, 0.26, 0.05, 'glow', { at: [x, 1.55, d / 2 + 0.06], sharp: true, parent: g });
    // hanging sign on an arm
    k.box(0.9, 0.06, 0.06, 'woodDark', { at: [w / 2 + 0.05, 1.75, d / 2 - 0.1], sharp: true, parent: g });
    k.box(0.04, 0.12, 0.04, 'metal', { at: [w / 2 + 0.25, 1.63, d / 2 - 0.1], parent: g });
    k.box(0.42, 0.3, 0.05, 'accent', { at: [w / 2 + 0.25, 1.33, d / 2 - 0.1], rot: [0, 0, k.jit(0.05)], parent: g });
    k.blob(0.07, 'gold', { at: [w / 2 + 0.25, 1.48, d / 2 - 0.07], scale: [1, 1, 0.4], parent: g });
    return g;
  } },
  { name: 'watchtower', kind: 'structure', footprint: [1.5, 1.5], build(k) {
    const g = group();
    const p = k.chunk(0.09);
    const H = 2.3;
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(p, H, p, 'woodDark', { at: [x * 0.5, 0, z * 0.5], rot: [z * k.jit(0.03), 0, x * k.jit(0.03)], parent: g });
    for (const s of [-1, 1]) {
      // diagonal braces long enough to reach the legs (1 m apart) at their 0.9 rad slope
      k.box(1.6, 0.06, 0.05, 'wood', { at: [0, 0.7, s * 0.5], rot: [0, 0, 0.9], sharp: true, parent: g });
      k.box(0.05, 0.06, 1.6, 'wood', { at: [s * 0.5, 0.7, 0], rot: [0.9, 0, 0], sharp: true, parent: g });
    }
    k.box(1.4, 0.1, 1.4, 'plank', { at: [0, H, 0], parent: g });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.06, 0.55, 0.06, 'woodDark', { at: [x * 0.65, H + 0.1, z * 0.65], sharp: true, parent: g });
    for (const s of [-1, 1]) {
      k.box(1.36, 0.06, 0.05, 'wood', { at: [0, H + 0.45, s * 0.65], sharp: true, parent: g });
      k.box(0.05, 0.06, 1.36, 'wood', { at: [s * 0.65, H + 0.45, 0], sharp: true, parent: g });
    }
    k.cyl(0.03, 0.03, 0.85, 'woodDark', { at: [0, H + 0.1, 0], parent: g });
    k.cone(0.85, 0.7 * k.style.roofPitch, 'thatch', { at: [0, H + 0.95, 0], parent: g });
    k.cyl(0.02, 0.02, 0.5, 'woodDark', { at: [0, H + 0.95 + 0.7 * k.style.roofPitch, 0], parent: g });
    k.swing(k.extrude([[0, 0], [0.4, 0], [0.34, 0.12], [0.4, 0.24], [0, 0.24]], 0.02, 'flag', { at: [0, H + 1.2 + 0.7 * k.style.roofPitch, 0], parent: g })); // the outline starts at the pole: it swings from there
        return g;
  } },
  // deck at 16 cm, open sides
  { name: 'pier', kind: 'structure', footprint: [1, 3], collider: walkway({ width: 0.9, length: 3, deck: 0.16 }), build(k) {
    const g = group();
    for (let z = -1.4; z <= 1.41; z += 0.2) k.box(0.9, 0.06, 0.18, z * 5 % 2 ? 'plank' : 'wood', { at: [k.jit(0.02), 0.1 + k.jit(0.008), z], sharp: true, parent: g });
    for (const x of [-0.42, 0.42]) {
      k.box(0.08, 0.08, 3, 'woodDark', { at: [x, 0.03, 0], sharp: true, parent: g });
      for (const z of [-1.4, -0.45, 0.45, 1.4]) k.cyl(k.chunk(0.06), k.chunk(0.065), 0.55 + k.rand() * 0.1, 'woodDark', { at: [x, 0, z], parent: g });
    }
    k.torus(0.07, 0.02, 'cloth', { at: [0.42, 0.55, 1.4], rot: [Math.PI / 2, 0, 0], parent: g });
    return g;
  } },
  { name: 'palisade', kind: 'structure', footprint: [1, 0.4], build(k) {
    const g = group();
    const r = k.chunk(0.08);
    const n = Math.max(4, Math.round(0.9 / (2 * r)));
    for (let i = 0; i < n; i++) {
      const x = -0.5 + r + (i * (1 - 2 * r)) / (n - 1);
      const h = 1.1 + k.rand() * 0.2;
      k.cyl(r, r, h, i % 2 ? 'wood' : 'woodDark', { at: [x, 0, 0], rot: [k.jit(0.03), 0, k.jit(0.03)], parent: g });
      k.cone(r, r * 2.5, 'wood', { at: [x, h, 0], parent: g });
    }
    for (const y of [0.3, 0.85]) k.box(1, 0.08, 0.06, 'woodDark', { at: [0, y, r + 0.03], parent: g });
    return g;
  } },
  { name: 'ship', kind: 'structure', footprint: [4, 1.5], base: -0.15, build(k) {
    const g = group();
    // hull: a lathe bowl stretched along x
    k.lathe([[0, 0], [0.25, 0.03], [0.45, 0.25], [0.52, 0.55], [0.5, 0.62]], 'woodDark', { scale: [3.5, 1, 1.2], parent: g });
    k.cyl(0.5, 0.5, 0.04, 'plank', { at: [0, 0.5, 0], scale: [3.4, 1, 1.15], parent: g });
    k.torus(0.5, 0.025, 'accent', { at: [0, 0.6, 0], rot: [Math.PI / 2, 0, 0], scale: [3.5, 1.2, 1], parent: g });
    // stern castle and cabin windows
    k.box(0.7, 0.4, 0.9, 'wood', { at: [-1.25, 0.5, 0], parent: g });
    k.box(0.04, 0.12, 0.6, 'glow', { at: [-1.62, 0.65, 0], parent: g });
    // masts, yards and sails
    for (const [x, h, s] of [[0.45, 2.9, 1.25], [-0.55, 2.4, 1]]) {
      k.cyl(k.chunk(0.04), k.chunk(0.05), h, 'woodDark', { at: [x, 0.5, 0], parent: g });
      k.cyl(0.025, 0.025, 1.4 * s, 'woodDark', { at: [x, 0.5 + h * 0.85, -0.7 * s], rot: [Math.PI / 2, 0, 0], parent: g });
      const sail = k.extrude([[-0.62 * s, 0], [0.62 * s, 0], [0.66 * s, 1.0 * s], [-0.66 * s, 1.0 * s]], 0.03, 'cloth', { at: [x + 0.05, 0.5 + h * 0.85 - 1.0 * s, 0], rot: [0, Math.PI / 2, 0], parent: g });
      // filled by a wind from astern: bellied toward the bow, most at the foot, none at the yard
      const top = 0.5 + h * 0.85;
      k.deform(sail, (p) => {
        const v = (top - p[1]) / s; // 0 at the yard … 1 at the foot
        p[0] += 0.2 * s * (1 - (p[2] / (0.66 * s)) ** 2) * (1 - (1 - v) ** 2);
      });
    }
    // flag and skull swing together from the mast
    const flag = group();
    flag.position.set(0.45, 3.25, 0);
    g.add(flag);
    k.extrude([[0, 0], [0.45, 0], [0.38, 0.14], [0.45, 0.28], [0, 0.28]], 0.02, 'flag', { parent: flag });
    k.blob(0.055, 'bone', { at: [0.21, 0.14, 0.015], scale: [1, 1, 0.6], parent: flag });
    k.swing(flag, 0.3);
    // bowsprit
    k.cyl(0.03, 0.04, 0.7, 'woodDark', { at: [1.6, 0.55, 0], rot: [0, 0, -1.2], parent: g });
    return g;
  } },

  // ---------- nature ----------
  { name: 'palm', kind: 'nature', sway: true, footprint: [1.5, 1.5],
    // the trunk starts a third of a metre off centre and leans back over it: a box leaning along it
    collider: [{ shape: 'cylinder', size: [0.3, 2, 0.3], at: [-0.14, 1, 0], rot: [0, 0, -0.18] }], build(k) { return palm(k, 2.0, 0.45 + k.jit(0.1)); } },
  { name: 'palm-short', kind: 'nature', sway: true, footprint: [1, 1], shape: 'cylinder', collider: [0.3, 1.1, 0.3], build(k) { return palm(k, 1.2, 0.2, 0.72); } },
  { name: 'rock', kind: 'nature', footprint: [1, 1], shape: 'hull', build(k) {
    const g = group();
    // two boulders grown together and sunk into the sand, a loose pebble beside them
    const rock = k.fuse([['ellipsoid', [0, 0.12, 0], [0.37, 0.27, 0.3]], ['ellipsoid', [0.28, 0.05, 0.17], [0.18, 0.15, 0.2]]], 'stone', { blend: 0.06, lumpy: 0.05, rot: [0, k.rand() * 3, 0], parent: g });
    k.trim(rock, { below: 0 });
    k.blob(0.1, 'stoneDark', { at: [-0.3, 0.1 * 0.6, 0.2], scale: [1, 0.6, 1], rot: [0, k.rand() * 3, 0], parent: g });
    return g;
  } },
  { name: 'fern', kind: 'nature', sway: true, footprint: [0.8, 0.8], collider: false, build(k) {
    const g = group();
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k.jit(0.3);
      const L = 0.22 + k.rand() * 0.06;
      k.blob(L, i % 2 ? 'foliage' : 'foliageDark', { at: [Math.cos(a) * L * 0.8, L * 0.7, -Math.sin(a) * L * 0.8], rot: [0, a, 0.7], scale: [1, 0.12, 0.35], parent: g });
    }
    k.blob(0.05, 'accent', { at: [0.02, 0.06, 0.03], parent: g }); // where the fronds meet
    return g;
  } },

  // ---------- props ----------
  { name: 'barrel', kind: 'prop', footprint: [0.5, 0.5], shape: 'cylinder', dynamic: true, build(k) {
    const g = group();
    k.lathe([[0, 0], [0.17, 0], [0.21, 0.25], [0.17, 0.5], [0, 0.5]], 'wood', { parent: g });
    for (const y of [0.09, 0.41]) k.torus(0.19, 0.014, 'metal', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    return g;
  } },
  { name: 'chest', kind: 'prop', footprint: [0.6, 0.5], build(k) {
    const g = group();
    const w = 0.5;
    const d = 0.34;
    k.box(w, 0.26, d, 'accent', { parent: g });
    for (const x of [-0.17, 0.17]) k.box(0.05, 0.27, d + 0.02, 'gold', { at: [x, 0, 0], parent: g });
    k.blob(0.2, 'gold', { at: [0, 0.24, 0], scale: [1.1, 0.3, 0.75], parent: g });
    k.blob(0.05, 'gold', { at: [0.12, 0.3, 0.05], parent: g });
    // open lid tilted back on its hinge, a part of its own: a game can shut it
    k.part('lid', k.box(w, d * 0.9, 0.06, 'accent', { at: [0, 0.26, -d / 2 + 0.02], rot: [-0.35, 0, 0], parent: g }));
    k.box(0.12, 0.08, 0.04, 'gold', { at: [0, 0.18, d / 2], parent: g });
    return g;
  } },
  { name: 'cannon', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    k.box(0.4, 0.16, 0.66, 'wood', { at: [0, 0.1, -0.05], parent: g });
    for (const z of [-0.25, 0.2]) {
      const r = z > 0 ? 0.13 : 0.11;
      k.cyl(r, r, 0.06, 'woodDark', { at: [0.27, r, z], rot: [0, 0, Math.PI / 2], parent: g });
      k.cyl(r, r, 0.06, 'woodDark', { at: [-0.21, r, z], rot: [0, 0, Math.PI / 2], parent: g });
    }
    k.lathe([[0, 0], [0.12, 0], [0.13, 0.05], [0.1, 0.12], [0.085, 0.65], [0.11, 0.68], [0.1, 0.72], [0.06, 0.72], [0, 0.6]], 'metal', { at: [0, 0.34, -0.35], rot: [Math.PI / 2 - 0.15, 0, 0], parent: g });
    k.blob(0.05, 'metal', { at: [0, 0.34, -0.38], parent: g });
    for (const [x, z] of [[0.3, -0.38], [0.38, -0.28]]) k.blob(0.055, 'metal', { at: [x, 0.055, z], parent: g });
    return g;
  } },
  { name: 'rowboat', kind: 'prop', footprint: [1.5, 0.75], base: -0.15, build(k) {
    const g = group();
    k.lathe([[0, 0], [0.15, 0.01], [0.26, 0.1], [0.3, 0.24]], 'wood', { scale: [2.3, 1, 1.05], parent: g });
    k.cyl(0.27, 0.27, 0.02, 'woodDark', { at: [0, 0.1, 0], scale: [2.2, 1, 1], parent: g });
    k.torus(0.3, 0.018, 'woodDark', { at: [0, 0.24, 0], rot: [Math.PI / 2, 0, 0], scale: [2.3, 1.05, 1], parent: g });
    for (const x of [-0.2, 0.22]) k.box(0.08, 0.03, 0.52, 'plank', { at: [x, 0.17, 0], parent: g });
    k.cyl(0.015, 0.015, 0.9, 'plank', { at: [0.42, 0.24, 0.12], rot: [0, 0.25, Math.PI / 2 + 0.05], parent: g });
    return g;
  } },
  { name: 'jolly-roger', kind: 'prop', footprint: [1, 0.5], build(k) {
    const g = group();
    k.cyl(k.chunk(0.08), k.chunk(0.1), 0.15, 'stoneDark', { at: [-0.3, 0, 0], parent: g });
    k.cyl(0.025, 0.03, 2.0, 'woodDark', { at: [-0.3, 0, 0], parent: g });
    k.blob(0.04, 'gold', { at: [-0.3, 2.02, 0], parent: g });
    // flag and skull swing together from the pole
    const flag = group();
    flag.position.set(-0.29, 1.5, 0);
    flag.rotation.y = k.jit(0.15);
    g.add(flag);
    k.extrude([[0, 0], [0.62, 0], [0.54, 0.2], [0.62, 0.4], [0, 0.4]], 0.02, 'flag', { parent: flag });
    k.blob(0.08, 'bone', { at: [0.26, 0.23, 0.015], scale: [1, 1, 0.3], detail: 1, parent: flag });
    k.swing(flag, 0.35);
    for (const s of [-1, 1]) k.box(0.28, 0.04, 0.01, 'bone', { at: [-0.03, 1.58, 0.015], rot: [0, 0, s * 0.6], parent: g });
    return g;
  } },
  { name: 'torch', kind: 'prop', footprint: [0.2, 0.2], light: true, build(k) {
    const g = group();
    k.cyl(k.chunk(0.035), k.chunk(0.045), 1.1, 'woodDark', { rot: [k.jit(0.05), 0, k.jit(0.05)], parent: g });
    k.cyl(0.08, 0.05, 0.1, 'metal', { at: [0, 1.08, 0], parent: g });
    k.cone(0.075, 0.24, 'glow', { at: [0, 1.15, 0], parent: g });
    return g;
  } },
];

/** A 10×10 cove: jungle at the back (low rows), beach in the middle, sea at the front. */
export function layout(place) {
  const sea = (x, z) => z >= 7 || (z >= 6 && x >= 7);
  const dock = (x, z) => z === 6 && x <= 2;
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt((x2, z2) => sea(x2, z2) || dock(x2, z2), x, z); // the dock stands on water
      if (dock(x, z)) place('tile-dock', [x, z]);
      else if (shore?.[0] === 'tile-water') {
        // open sea: a variant and a quarter turn picked by the cell, so neighbours' waves differ
        const h = Math.imul(x + 1, 73856093) ^ Math.imul(z + 1, 19349663);
        place(['tile-water', 'tile-water-2', 'tile-water-3', 'tile-water-4'][(h >>> 0) % 4], [x, z], ((h >>> 4) % 4) * (Math.PI / 2));
      } else if (shore) place(shore[0], [x, z], shore[1]);
      else place(z <= 1 ? 'tile-grass' : 'tile-sand', [x, z]);
    }
  place('tavern', [1, 3.5]);
  place('shack', [5.5, 2.5]);
  place('watchtower', [8.5, 3.5]);
  for (const x of [0, 1, 2, 3, 4]) place('palisade', [x, 0]);
  place('pier', [4, 8]);
  place('ship', [7, 8.5]);
  place('rowboat', [2, 8], 0.4);
  for (const x of [6.5, 8.5]) place('cannon', [x, 5]);
  place('jolly-roger', [3.3, 5.3]);
  place('chest', [5.3, 4.6], -0.4);
  for (const p of [[2.7, 2.6], [2.9, 3.1], [2.6, 5.4]]) place('barrel', p);
  for (const p of [[3, 4.5], [4.6, 6.4], [7.5, 2.2]]) place('torch', p);
  for (const p of [[9, 1], [6.8, 0.7], [0.2, 5.7]]) place('palm', p);
  for (const p of [[4.4, 3.6], [9.4, 4.6], [8, 0.4]]) place('palm-short', p);
  for (const p of [[5.3, 0.3], [9.4, 6.8]]) place('rock', p);
  for (const p of [[6, 1.4], [3.9, 1.3], [9.4, 2.5]]) place('fern', p);
}
