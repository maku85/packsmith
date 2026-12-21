// Theme: village. 18 assets, each a function of the style kit only (no fixed colours or sizes).
// Conventions an engine needs: metres, 1 m grid, origin at the centre of the footprint, base at
// y = 0 (tiles: top at y = 0, nothing past ±0.5 so neighbours meet without seams).
import * as THREE from 'three';
import { walkway } from '../src/kit.js';

const group = () => new THREE.Group();


export const ASSETS = [
  { name: 'tile-grass', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'grass');
    for (let i = 0; i < 4; i++) k.tuft(i % 2 ? 'foliage' : 'foliageDark', { at: [k.inside(), 0, k.inside()], parent: g });
    return g;
  } },
  { name: 'tile-path', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'dirt');
    for (let i = 0; i < 5; i++) k.blob(0.045 + k.rand() * 0.03, 'stone', { at: [k.inside(), 0.005, k.inside()], scale: [1, 0.45, 1], detail: 1, parent: g }); // pebbles: a path repeats them
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'dirt', water: 'water', flow: true }); // the river runs along z
    return g;
  } },
  // shore tiles: pick and turn them with shoreAt(isWater, x, z) in the layout
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'grass', bed: 'dirt', water: 'water' });
      return g;
    },
  })),
  { name: 'tile-stone', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'stoneDark', -0.02);
    for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) k.box(0.46 + k.jit(0.03), 0.04, 0.46 + k.jit(0.03), 'stone', { at: [x, -0.02, z], rot: [0, k.jit(0.05), 0], parent: g });
    return g;
  } },
  { name: 'wall', kind: 'structure', footprint: [1, 0.4], build(k) {
    const g = group();
    const d = k.chunk(0.3);
    k.box(0.98, 1.1, d, 'stoneDark', { sharp: true, parent: g }); // the mortar behind the stones
    for (const s of [1, -1]) k.stones(0.98, 1.1, 'stone', { alt: 'stoneDark', at: [0, 0, (s * d) / 2], rot: [0, s > 0 ? 0 : Math.PI, 0], parent: g });
    k.box(1.04, 0.12, d + 0.1, 'stoneDark', { at: [0, 1.1, 0], parent: g });
    return g;
  } },
  { name: 'wall-post', kind: 'structure', footprint: [0.5, 0.5], build(k) {
    const g = group();
    const s = k.chunk(0.42);
    k.box(s, 1.35, s, 'stoneDark', { parent: g });
    k.box(s + 0.08, 0.14, s + 0.08, 'stone', { at: [0, 1.35, 0], parent: g });
    k.blob(s * 0.32, 'stone', { at: [0, 1.55, 0], parent: g });
    return g;
  } },
  { name: 'gate', kind: 'structure', footprint: [1, 0.4], build(k) {
    const g = group();
    const p = k.chunk(0.22);
    for (const x of [-0.5 + p / 2, 0.5 - p / 2]) k.box(p, 1.6, p, 'stoneDark', { at: [x, 0, 0], parent: g });
    k.box(1.02, k.chunk(0.16), p + 0.04, 'woodDark', { at: [0, 1.6, 0], parent: g });
    k.box(0.26, 0.34, 0.03, 'accent', { at: [0, 1.27, p / 2 + 0.02], parent: g }); // hung from the beam
    for (const s of [-1, 1]) k.box(0.27, 1.05, 0.05, 'wood', { at: [s * 0.15, 0, -0.04], rot: [0, s * 0.5, 0], parent: g });
    return g;
  } },
  { name: 'house', kind: 'structure', variants: 3, footprint: [2, 2], build(k) {
    // Variants differ in shape, not only in jitter: width, height, door, windows, chimney.
    const g = group();
    const w = 1.4 + k.rand() * 0.3;
    const h = 1 + k.rand() * 0.45;
    k.box(w + 0.1, 0.18, w + 0.1, 'stoneDark', { parent: g });
    const body = k.box(w, h, w, 'plaster', { at: [0, 0.18, 0], parent: g });
    const top = 0.18 + h;
    const pitch = k.style.roofPitch;
    const half = w / 2 + 0.18;
    k.extrude([[-half, 0], [half, 0], [0, half * pitch]], w + 0.3, 'roof', { at: [0, top, 0], parent: g });
    // shingles on both slopes, and a ridge where they meet
    const slope = Math.atan(pitch);
    for (const s of [1, -1]) {
      const side = group();
      side.position.set(0, top + half * pitch, 0);
      side.rotation.y = (s * Math.PI) / 2;
      g.add(side);
      k.shingles(w + 0.3, half * Math.hypot(1, pitch), 'roof', { rot: [slope, 0, 0], parent: side });
    }
    k.box(0.1, 0.07, w + 0.32, 'roof', { at: [0, top + half * pitch - 0.02, 0], parent: g });
    const chimney = k.rand() < 0.7 && [(k.rand() < 0.5 ? -1 : 1) * 0.4, top + 0.15, -0.3];
    if (chimney) k.box(0.22, 0.6 + half * pitch * 0.4, 0.22, 'stoneDark', { at: chimney, parent: g });
    // door and windows set into the wall, with sills under the windows
    const door = [-0.3, 0, 0.3][Math.floor(k.rand() * 3)];
    const holes = [k.box(0.32, 0.62, 0.16, 'plaster', { at: [door, 0.18, w / 2], parent: g })];
    k.box(0.3, 0.6, 0.06, 'woodDark', { at: [door, 0.18, w / 2 - 0.06], parent: g });
    const windows = [];
    for (const x of [-0.5, 0, 0.5]) if (Math.abs(x - door) > 0.3) windows.push([x, 0.62, w / 2, 0]);
    for (const y of h > 1.3 ? [0.62, 1.12] : [0.62]) for (const z of [-0.35, 0.35]) windows.push([w / 2, y, z, Math.PI / 2]);
    for (const [x, y, z, turn] of windows) {
      const o = (dz) => ({ at: [x + Math.sin(turn) * dz, y, z + Math.cos(turn) * dz], rot: [0, turn, 0], parent: g });
      holes.push(k.box(0.26, 0.28, 0.16, 'plaster', o(0)));
      k.box(0.26, 0.28, 0.03, 'glow', o(-0.06));
      k.box(0.34, 0.04, 0.08, 'woodDark', { ...o(0.02), at: [x + Math.sin(turn) * 0.02, y - 0.04, z + Math.cos(turn) * 0.02] });
    }
    k.carve(body, ...holes);
    // smoke last: its k.rand() draws must not move the door and windows above
    if (chimney) k.smoke('smoke', { at: [chimney[0], chimney[1] + 0.6 + half * pitch * 0.4, chimney[2]], parent: g });
    return g;
  } },
  { name: 'tower', kind: 'structure', footprint: [1.5, 1.5], shape: 'cylinder', build(k) {
    const g = group();
    k.cyl(0.6, 0.68, 2.6, 'stone', { parent: g });
    k.cyl(0.76, 0.76, 0.22, 'stoneDark', { at: [0, 2.6, 0], parent: g });
    k.cone(0.86, 1.4 * k.style.roofPitch, 'roof', { at: [0, 2.82, 0], parent: g });
    k.cyl(0.02, 0.02, 0.6, 'metal', { at: [0, 2.82 + 1.4 * k.style.roofPitch, 0], parent: g });
    // the flag swings from the pole: a group at the pole, the cloth beside it
    const flag = group();
    flag.position.set(0, 3.25 + 1.4 * k.style.roofPitch, 0);
    g.add(flag);
    k.box(0.34, 0.2, 0.02, 'accent', { at: [0.18, 0, 0], parent: flag });
    k.swing(flag, 0.4);
    for (const y of [0.9, 1.8]) k.box(0.12, 0.34, 0.1, 'glow', { at: [0, y, 0.64], parent: g });
    return g;
  } },
  // deck at the planks' top (~7 cm), rails along both sides
  { name: 'bridge', kind: 'structure', footprint: [1, 3], collider: walkway({ width: 0.76, length: 3, deck: 0.07, rails: 0.56 }), build(k) {
    const g = group();
    k.planks(0.9, 3, 'wood', { at: [0, 0.02, 0], parent: g });
    for (const x of [-0.42, 0.42]) {
      k.box(0.08, 0.08, 3, 'woodDark', { at: [x, 0, 0], sharp: true, parent: g });
      for (const z of [-1.4, 0, 1.4]) k.box(k.chunk(0.08), 0.55, k.chunk(0.08), 'woodDark', { at: [x, 0, z], parent: g });
      k.box(0.06, 0.06, 2.9, 'wood', { at: [x, 0.5, 0], sharp: true, parent: g });
    }
    return g;
  } },
  { name: 'tree-round', kind: 'nature', sway: true, variants: 3, footprint: [1, 1], shape: 'cylinder', collider: [0.3, 1.5, 0.3], build(k) {
    const g = group();
    const trunk = 0.6 + k.rand() * 0.35;
    // a gentle lean, its own per seed (k.noise, so k.rand's sequence and the forms stay put)
    const lean = [0.12 * k.noise(1.3, 0.2, 0), 0.12 * k.noise(0, 2.1, 0.7)];
    k.deform(k.cyl(k.chunk(0.07), k.chunk(0.1), trunk, 'woodDark', { parent: g }), (p) => {
      const t = (p[1] / trunk) ** 2;
      p[0] += lean[0] * t;
      p[2] += lean[1] * t;
    }, { edge: trunk / 4 }); // a lean only needs a few cuts along the trunk
    // one canopy of clumps melted together, the way a modeller would sculpt it
    const r = 0.36 + k.rand() * 0.1;
    const clumps = [['sphere', [k.jit(0.05), trunk + r * 0.6, 0], r]];
    const extra = 2 + Math.floor(k.rand() * 3);
    for (let i = 0; i < extra; i++) {
      const a = (i / extra) * Math.PI * 2 + k.rand();
      clumps.push(['sphere', [Math.cos(a) * 0.26, trunk + r * 0.3 + k.rand() * 0.2, Math.sin(a) * 0.26], 0.22 + k.rand() * 0.08]);
    }
    // a small blend: clumps stay clumps, joined by a crease; a little coarser than the default,
    // since trees are what a level repeats most (edge from the style, never a fixed number)
    k.fuse(clumps, 'foliage', { blend: 0.04, edge: 1 / (0.7 * k.style.facets), at: [lean[0], 0, lean[1]], parent: g });
    return g;
  } },
  { name: 'tree-oak', kind: 'nature', sway: true, variants: 2, footprint: [1.5, 1.5], shape: 'cylinder', collider: [0.3, 1.5, 0.3], build(k) {
    // where the wood shows between the clumps, a clump on every twig: a trunk forking twice in
    // two, or once in four long boughs (k.branch: each seed its own crook)
    const g = group();
    const { tips } = k.branch(0.65 + k.rand() * 0.15, k.chunk(0.09), 'woodDark', { ...(k.variant % 2 ? { levels: 1, split: 4, shrink: 0.75 } : { levels: 2, split: 2 }), spread: 0.9, lift: 0.05, parent: g });
    k.fuse(tips.map((t) => ['sphere', t.at, 0.2 + k.rand() * 0.05]), 'foliage', { blend: 0.1, edge: 1 / (0.7 * k.style.facets), parent: g });
    return g;
  } },
  { name: 'tree-pine', kind: 'nature', sway: true, variants: 3, footprint: [1, 1], collider: [0.7, 1.5, 0.7] /* the low boughs block too */, build(k) {
    const g = group();
    const tall = 0.85 + k.rand() * 0.35;
    const tiers = 3 + Math.floor(k.rand() * 2);
    k.cyl(k.chunk(0.06), k.chunk(0.08), 0.4, 'woodDark', { parent: g });
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      k.cone(0.48 - t * 0.3, (0.7 - t * 0.2) * tall, i % 2 ? 'foliage' : 'foliageDark', { at: [0, 0.3 + t * 0.95 * tall, 0], rot: [0, k.jit(0.4), 0], parent: g });
    }
    return g;
  } },
  { name: 'rock', kind: 'nature', variants: 3, footprint: [1, 1], shape: 'hull', build(k) {
    const g = group();
    // Centres at radius × height scale, so the blobs rest on y = 0 whatever their rotation.
    const n = 1 + Math.floor(k.rand() * 3);
    for (let i = 0; i < n; i++) {
      const r = i ? 0.12 + k.rand() * 0.1 : 0.26 + k.rand() * 0.1;
      const sy = 0.6 + k.rand() * 0.3;
      const a = k.rand() * Math.PI * 2;
      const d = i ? 0.3 : 0;
      k.blob(r, i ? 'stoneDark' : 'stone', { at: [Math.cos(a) * d, r * sy, Math.sin(a) * d], scale: [1.2, sy, 1], rot: [0, k.rand() * 3, 0], lumpy: 0.3, parent: g });
    }
    return g;
  } },
  { name: 'bush', kind: 'nature', sway: true, variants: 3, footprint: [0.8, 0.8], build(k) {
    const g = group();
    const n = 3 + Math.floor(k.rand() * 3);
    let r0 = 0;
    for (let i = 0; i < n; i++) {
      const r = i ? 0.13 + k.rand() * 0.07 : 0.22 + k.rand() * 0.04;
      r0 ||= r;
      const a = k.rand() * Math.PI * 2;
      const d = i ? 0.18 : 0;
      k.blob(r, i % 2 ? 'foliageDark' : 'foliage', { at: [Math.cos(a) * d, r, Math.sin(a) * d], parent: g });
    }
    // a berry on the big middle blob, a little sunk into its surface
    if (k.rand() < 0.6) k.blob(0.04, 'accent', { at: [0.3 * r0, r0 + 0.8 * r0, 0.45 * r0], parent: g });
    return g;
  } },
  { name: 'crate', kind: 'prop', footprint: [0.5, 0.5], dynamic: true, build(k) {
    const g = group();
    const s = 0.46;
    const c = 0.07; // corner post: inset so it stays flush with a rounded body
    k.box(s - 0.02, s, s - 0.02, 'wood', { parent: g });
    // posts and strap sharp: rounding thin boards costs ~300 triangles each and is never seen
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(c, s + 0.01, c, 'woodDark', { at: [x * (s / 2 - c / 2), 0, z * (s / 2 - c / 2)], sharp: true, parent: g });
    // the strap runs corner to corner between the posts, not past them
    k.box(Math.hypot(s - 2 * c, s) - 0.1, 0.06, 0.05, 'woodDark', { at: [0, s / 2 - 0.03, s / 2 - 0.01], rot: [0, 0, Math.atan2(s, s - 2 * c)], sharp: true, parent: g });
    g.rotation.y = k.jit(0.2);
    return g;
  } },
  { name: 'barrel', kind: 'prop', footprint: [0.5, 0.5], shape: 'cylinder', dynamic: true, build(k) {
    const g = group();
    k.lathe([[0, 0], [0.18, 0], [0.22, 0.25], [0.18, 0.5], [0, 0.5]], 'wood', { parent: g });
    for (const y of [0.09, 0.41]) k.torus(0.2, 0.014, 'metal', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    return g;
  } },
  { name: 'fence', kind: 'prop', footprint: [1, 0.2], build(k) {
    const g = group();
    for (const x of [-0.45, 0.45]) k.box(k.chunk(0.08), 0.6, k.chunk(0.08), 'woodDark', { at: [x, 0, 0], rot: [k.jit(0.06), 0, k.jit(0.06)], parent: g });
    for (const y of [0.22, 0.45]) k.box(0.98, 0.06, 0.04, 'wood', { at: [0, y + k.jit(0.02), 0.03], parent: g });
    return g;
  } },
  { name: 'lamp-post', kind: 'prop', footprint: [0.3, 0.3], light: true, build(k) {
    const g = group();
    k.cyl(k.chunk(0.07), k.chunk(0.1), 0.12, 'stoneDark', { parent: g });
    k.cyl(k.chunk(0.03), k.chunk(0.035), 1.5, 'metal', { parent: g });
    k.box(0.22, 0.26, 0.22, 'glow', { at: [0, 1.5, 0], parent: g });
    k.cone(0.2, 0.16, 'metal', { at: [0, 1.76, 0], sides: 4, rot: [0, Math.PI / 4, 0], parent: g });
    return g;
  } },
];


/** A 10×10 showcase scene: place(asset, [col, row], rotationY). Cells are 1 m, [0, 0] the far-left corner. */
export function layout(place) {
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++)
      place(x === 6 ? 'tile-water' : z === 4 ? 'tile-path' : x >= 1 && x <= 3 && z >= 1 && z <= 3 ? 'tile-stone' : 'tile-grass', [x, z]);
  place('bridge', [6, 4], Math.PI / 2);
  place('house', [1.5, 1.5]);
  place('tower', [8.5, 1.5]);
  // a post at each end, 5 cm into the wall's end like the one at 4.75
  for (const x of [1, 3, 4]) place('wall', [x, 7]);
  place('gate', [2, 7]);
  place('wall-post', [0.25, 7]);
  place('wall-post', [4.75, 7]);
  for (const x of [8, 9]) place('fence', [x, 3]);
  for (const p of [[4.5, 3.35], [7.5, 4.65]]) place('lamp-post', p);
  place('crate', [3.3, 1.0]);
  place('crate', [3.25, 1.5]);
  place('barrel', [3.35, 2.1]);
  place('barrel', [0.4, 3.2]);
  for (const p of [[8, 6], [9, 7.2], [7.5, 8.6], [9.1, 9], [0.3, 9]]) place('tree-pine', p);
  for (const p of [[8.2, 8.2], [1.6, 8.7], [4, 9], [0, 5.4], [4.3, 0.5]]) place('tree-round', p);
  for (const p of [[5.6, 2.2], [2.6, 5.9]]) place('tree-oak', p);
  for (const p of [[5, 8.4], [7.3, 0.4], [9.2, 5.3]]) place('rock', p);
  for (const p of [[4, 2.4], [0.5, 2.8], [5, 6.1], [3, 9.1], [7.4, 2.6]]) place('bush', p);
}
