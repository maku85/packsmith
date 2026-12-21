// Theme: lumbercamp. An alpine lakeside lumber camp: log cabins, a sawmill, a jetty, a canoe,
// stacked logs, pines and birches, boulders, stumps, a campfire. Every size and colour comes
// from the style kit. Front is +z, metres on a 1 m grid, origin at the base centre.
import * as THREE from 'three';
import { shoreAt, walkway } from '../src/kit.js';

const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  parent?.add(g);
  return g;
};
const ALONG_X = [0, 0, -Math.PI / 2]; // a cylinder turned to run from `at` toward +x
const ALONG_Z = [Math.PI / 2, 0, 0]; // … toward +z

/** A log of radius r from x0 to x0 + len (or along z), axis at height y, with cut ends. */
function log(k, g, { r, len, at, z = false, role = 'log' }) {
  const rot = z ? ALONG_Z : ALONG_X;
  // straight on purpose: crooked logs (k.deform) were tried, and in a stack they cut into each other
  k.cyl(r, r, len, role, { at, rot, parent: g });
  const end = (d) => (z ? [at[0], at[1], at[2] + d] : [at[0] + d, at[1], at[2]]);
  const sides = Math.min(k.style.facets, 8); // end grain: few sides are enough
  k.cyl(r * 0.8, r * 0.8, 0.012, 'woodCut', { at: end(-0.006), rot, sides, parent: g });
  k.cyl(r * 0.8, r * 0.8, 0.012, 'woodCut', { at: end(len - 0.006), rot, sides, parent: g });
}

/** A pitched roof of two sharp slabs over a ridge running along z, eaves at `eave`. */
function gableRoof(k, g, { half, eave, depth, pitch, role = 'roof', t = 0.07 }) {
  const rise = half * pitch;
  const a = Math.atan2(rise, half);
  const len = Math.hypot(half, rise) + 0.12;
  for (const s of [-1, 1]) {
    const side = group(g, [0, eave + rise, 0], [0, 0, -s * a]);
    k.box(len, t, depth, role, { at: [s * len / 2, 0, 0], sharp: true, parent: side });
  }
  // gable triangles fill the ends under the slabs
  k.extrude([[-half, 0], [half, 0], [0, rise]], depth - 0.16, 'log', { at: [0, eave, 0], parent: g });
  return rise;
}

const lakeBank = { land: 'grass', bed: 'bed', water: 'water' };

export const ASSETS = [
  // ── tiles ───────────────────────────────────────────────────────────────
  { name: 'tile-grass', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'grass');
    const tufts = 2 + Math.floor(k.rand() * 5);
    for (let i = 0; i < tufts; i++) k.tuft(i % 2 ? 'needleDark' : 'moss', { at: [k.inside(), 0, k.inside()], h: 0.1 + k.rand() * 0.06, parent: g });;
    if (k.rand() < 0.6) k.blob(0.05 + k.rand() * 0.04, 'stone', { at: [k.inside(0.3), 0, k.inside(0.3)], scale: [1.3, 0.5, 1], detail: 1, parent: g });
    if (k.rand() < 0.5) for (let i = 0; i < 3; i++) k.cyl(0.018, 0.018, 0.035, 'flower', { at: [k.inside(0.35), 0, k.inside(0.35)], sides: 5, parent: g });
    return g;
  } },
  { name: 'tile-dirt', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    // the camp yard: trodden earth with wood chips and sawdust
    const g = group();
    k.slab(g, 'dirt');
    if (k.rand() < 0.5) k.box(0.5 + k.rand() * 0.3, 0.008, 0.4 + k.rand() * 0.3, 'sawdust', { at: [k.inside(0.15), 0, k.inside(0.15)], rot: [0, k.rand() * 3, 0], sharp: true, parent: g });
    const chips = 3 + Math.floor(k.rand() * 6);
    for (let i = 0; i < chips; i++) k.box(0.07, 0.015, 0.035, 'woodCut', { at: [k.inside(), 0, k.inside()], rot: [0, k.rand() * 3, 0], sharp: true, parent: g });
    return g;
  } },
  { name: 'tile-scree', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    // alpine scree: grey ground strewn with flat stones
    const g = group();
    k.slab(g, 'scree');
    const n = 3 + Math.floor(k.rand() * 4);
    for (let i = 0; i < n; i++) {
      const r = 0.05 + k.rand() * 0.07;
      k.cyl(r * 0.8, r, 0.03 + r * 0.3, i % 2 ? 'stoneDark' : 'stone', { at: [k.inside(0.32), -0.01, k.inside(0.32)], rot: [k.jit(0.15), k.rand() * 3, k.jit(0.15)], scale: [1.3, 1, 1], sides: 6, parent: g });
    }
    return g;
  } },
  { name: 'tile-water', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'bed', water: 'water' });
    return g;
  } },
  // shore tiles: picked and turned by shoreAt(isWater, x, z) in the layout
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, lakeBank);
      return g;
    },
  })),

  // ── structures ──────────────────────────────────────────────────────────
  { name: 'cabin', kind: 'structure', variants: 3, footprint: [2, 2], build(k) {
    // Shape decisions per seed: size, wall height, porch, chimney side, side window, door position.
    const g = group();
    const w = 1.3 + k.rand() * 0.4; // across (x)
    const d = 1.2 + k.rand() * 0.5; // deep (z)
    const courses = 5 + Math.floor(k.rand() * 3);
    const porch = k.rand() < 0.55;
    const r = k.chunk(0.055);
    const step = r * 1.85;
    const body = porch ? d - 0.4 : d;
    const z0 = -d / 2;
    k.box(w + 0.06, 0.1, body + 0.06, 'stoneDark', { at: [0, 0, z0 + body / 2], sharp: true, parent: g });
    // log courses: front/back logs along x, side logs along z, offset half a course like real notching
    for (let i = 0; i < courses; i++) {
      const y = 0.1 + r + i * step;
      for (const s of [-1, 1]) {
        k.cyl(r, r, w + 0.1, 'log', { at: [-(w + 0.1) / 2, y, z0 + (s < 0 ? r : body - r)], rot: ALONG_X, parent: g });
        k.cyl(r, r, body + 0.1, 'log', { at: [s * (w / 2 - r), y + step / 2, z0 - 0.05], rot: ALONG_Z, parent: g });
      }
    }
    const eave = 0.1 + courses * step + r;
    k.box(w - 0.1, eave - 0.1, body - 0.1, 'logDark', { at: [0, 0.1, z0 + body / 2], sharp: true, parent: g }); // core behind the logs
    const rise = gableRoof(k, g, { half: w / 2 + 0.06, eave, depth: d + 0.12, pitch: k.style.roofPitch * 0.9 });
    // front: door and window on the gable wall
    const front = z0 + body;
    const door = [-0.28, 0, 0.28][Math.floor(k.rand() * 3)] * (w / 1.6);
    k.box(0.3, 0.6, 0.04, 'plankDark', { at: [door, 0.1, front], parent: g });
    k.box(0.04, 0.04, 0.04, 'metal', { at: [door + 0.1, 0.4, front + 0.03], sharp: true, parent: g });
    const win = door > 0 ? -w / 4 - 0.05 : w / 4 + 0.05;
    if (Math.abs(win - door) > 0.3) {
      k.box(0.26, 0.24, 0.03, 'glow', { at: [win, 0.42, front + 0.01], sharp: true, parent: g });
      k.box(0.3, 0.04, 0.06, 'plank', { at: [win, 0.4, front + 0.01], sharp: true, parent: g });
    }
    if (k.rand() < 0.6) k.box(0.03, 0.24, 0.24, 'glow', { at: [w / 2 + 0.005, 0.42, z0 + body * 0.45], sharp: true, parent: g });
    if (porch) {
      k.box(w, 0.06, 0.4, 'plank', { at: [0, 0.04, front + 0.2], sharp: true, parent: g });
      for (const s of [-1, 1]) k.cyl(k.chunk(0.035), k.chunk(0.035), eave - 0.1, 'log', { at: [s * (w / 2 - 0.08), 0.1, front + 0.34], sides: 6, parent: g });
    }
    if (k.rand() < 0.75) {
      const cx = (k.rand() < 0.5 ? -1 : 1) * (w / 2 - 0.12);
      k.box(0.24, eave + rise * 0.7 + 0.3, 0.24, 'stoneDark', { at: [cx * 0.75, 0, z0 + 0.3], parent: g });
      k.smoke('smoke', { at: [cx * 0.75, eave + rise * 0.7 + 0.3, z0 + 0.3], parent: g });
    } else {
      k.cyl(0.04, 0.04, 0.4 + 0.5 * k.style.roofPitch, 'metal', { at: [w * 0.2, eave, z0 + 0.3], sides: 6, parent: g });
    }
    return g;
  } },
  { name: 'sawmill', kind: 'structure', footprint: [2, 3], build(k) {
    // an open shed over the saw carriage: front (+z) is where logs come in
    const g = group();
    const w = 1.8;
    const d = 2.6;
    const p = k.chunk(0.08);
    k.box(w, 0.08, d, 'plank', { sharp: true, parent: g });
    const eave = 1.25;
    for (const x of [-1, 1]) for (const z of [-1, 0, 1]) k.box(p, eave, p, 'log', { at: [x * (w / 2 - p / 2), 0.08, z * (d / 2 - p / 2)], rot: [0, 0, k.jit(0.03)], parent: g });
    for (const x of [-1, 1]) k.box(p, p, d, 'logDark', { at: [x * (w / 2 - p / 2), eave, 0], sharp: true, parent: g });
    gableRoof(k, g, { half: w / 2, eave: eave + p, depth: d + 0.1, pitch: k.style.roofPitch * 0.7, role: 'roof' });
    // back wall of planks
    for (let i = 0; i < 8; i++) k.box(w / 8 - 0.01, eave, 0.04, i % 2 ? 'plank' : 'plankDark', { at: [-w / 2 + (i + 0.5) * (w / 8), 0.08, -d / 2 + 0.03], sharp: true, parent: g });
    // saw carriage with a log on it, running front to back
    k.box(0.5, 0.35, d - 0.2, 'logDark', { at: [-0.25, 0.08, 0], sharp: true, parent: g });
    log(k, g, { r: k.chunk(0.12), len: d - 0.3, at: [-0.25, 0.43 + k.chunk(0.12), -(d - 0.3) / 2], z: true });
    // the circular saw blade beside the log, in a housing
    k.box(0.3, 0.45, 0.5, 'metal', { at: [0.25, 0.08, 0.1], parent: g });
    k.cyl(0.32, 0.32, 0.02, 'blade', { at: [0.18, 0.6, 0.1], rot: [0, 0, Math.PI / 2], parent: g });
    k.cyl(0.05, 0.05, 0.08, 'metal', { at: [0.17, 0.6, 0.1], rot: [0, 0, Math.PI / 2], sides: 6, parent: g });
    // sawn planks stacked by the side
    for (let i = 0; i < 4; i++) k.box(0.4, 0.04, 1.3, 'plank', { at: [0.62, 0.08 + i * 0.045, -0.4 + k.jit(0.03)], rot: [0, k.jit(0.04), 0], sharp: true, parent: g });
    return g;
  } },
  // deck at ~10 cm above the bank, open sides
  { name: 'jetty', kind: 'structure', footprint: [1, 3], base: -0.15, bob: false, collider: walkway({ width: 0.8, length: 2.9, deck: 0.095 }), build(k) {
    // the deck sits a little above the bank; the posts stand on the lake bed
    const g = group();
    const L = 2.9;
    for (let z = -L / 2 + 0.08; z < L / 2; z += 0.16) k.box(0.8, 0.035, 0.14, 'plank', { at: [k.jit(0.015), 0.06, z], rot: [0, k.jit(0.03), 0], sharp: true, parent: g });
    for (const x of [-0.33, 0.33]) {
      k.box(0.07, 0.06, L, 'plankDark', { at: [x, 0, 0], sharp: true, parent: g });
      for (const z of [-L / 2 + 0.1, 0, L / 2 - 0.1]) k.cyl(k.chunk(0.045), k.chunk(0.05), 0.42, 'log', { at: [x * 1.15, -0.15, z], sides: 7, parent: g });
    }
    // a mooring post and coiled rope at the lake end (front, +z)
    k.cyl(k.chunk(0.05), k.chunk(0.05), 0.55, 'log', { at: [0.4, -0.15, L / 2 - 0.1], sides: 7, parent: g });
    k.torus(0.08, 0.02, 'rope', { at: [0.2, 0.11, L / 2 - 0.25], rot: [Math.PI / 2, 0, 0], parent: g });
    return g;
  } },
  { name: 'woodshed', kind: 'structure', footprint: [2, 1], build(k) {
    // a lean-to of split firewood: open front (+z), roof sloping to the back
    const g = group();
    const w = 1.8;
    const d = 0.8;
    const p = k.chunk(0.07);
    const hf = 1.15;
    const hb = hf - 0.45 * k.style.roofPitch * 0.7;
    for (const x of [-1, 1]) {
      k.box(p, hf, p, 'log', { at: [x * (w / 2 - p / 2), 0, d / 2 - p / 2], parent: g });
      k.box(p, hb, p, 'log', { at: [x * (w / 2 - p / 2), 0, -d / 2 + p / 2], parent: g });
    }
    const a = Math.atan2(hf - hb, d);
    const roof = group(g, [0, (hf + hb) / 2, 0], [a, 0, 0]);
    k.box(w + 0.08, 0.06, Math.hypot(d, hf - hb) + 0.08, 'roof', { sharp: true, parent: roof });
    k.box(w, hb, 0.04, 'plankDark', { at: [0, 0, -d / 2 + 0.02], sharp: true, parent: g });
    // firewood: rows of short split logs, ends facing out
    const r = 0.075;
    const rows = 5;
    k.box(w - 0.3, rows * r * 1.75, d - 0.25, 'logDark', { at: [0, 0, -0.04], sharp: true, parent: g });
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < 9; i++) {
        const x = -w / 2 + 0.24 + i * 0.16 + (row % 2) * 0.08;
        if (x > w / 2 - 0.2) continue;
        k.cyl(r, r, 0.02, row % 3 === 1 ? 'log' : 'woodCut', { at: [x, r + row * r * 1.72, d / 2 - 0.17], rot: ALONG_Z, sides: 6, parent: g });
      }
    return g;
  } },

  // ── nature ──────────────────────────────────────────────────────────────
  { name: 'pine', kind: 'nature', sway: true, variants: 3, footprint: [1, 1], collider: [0.7, 2, 0.7] /* the low boughs block too */, build(k) {
    // form per seed: slender spruce (many narrow tiers), broad fir, or a windblown one with a bare trunk
    const g = group();
    const tall = 1.3 + k.rand() * 1;
    const tiers = 3 + Math.floor(k.rand() * 4);
    const wide = 0.3 + k.rand() * 0.25;
    const bare = 0.12 + k.rand() * 0.5;
    k.cyl(k.chunk(0.045), k.chunk(0.075), bare + 0.2, 'logDark', { parent: g });
    const lean = k.rand() < 0.35 ? 0.05 : 0;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const h = ((tall - bare) / tiers) * 1.7;
      k.cone(wide * (1 - t * 0.75), h, i % 2 ? 'needle' : 'needleDark', { at: [lean * i, bare + t * (tall - bare - h * 0.6), 0], rot: [k.jit(0.05), 0, k.jit(0.05)], parent: g });
    }
    return g;
  } },
  { name: 'birch', kind: 'nature', sway: true, variants: 3, footprint: [1, 1], shape: 'cylinder', collider: [0.36, 2, 0.36], build(k) {
    // white trunk(s) with dark marks and a loose airy crown; one, two or three stems per seed
    const g = group();
    const stems = 1 + Math.floor(k.rand() * 3);
    for (let s = 0; s < stems; s++) {
      const a = (s / stems) * Math.PI * 2 + k.rand();
      const d = stems > 1 ? 0.1 : 0;
      const tilt = stems > 1 ? 0.12 + k.rand() * 0.08 : k.jit(0.06);
      const h = 1.1 + k.rand() * 0.5 - s * 0.15;
      const stem = group(g, [Math.cos(a) * d, 0, Math.sin(a) * d], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt]);
      k.cyl(k.chunk(0.03), k.chunk(0.045), h, 'birch', { sides: 7, parent: stem });
      // marks on the bare trunk only: above ~0.55 h the crown hides them
      for (let m = 0; m < 3; m++) k.box(k.chunk(0.07), 0.025, k.chunk(0.07), 'birchMark', { at: [0, 0.15 + ((m + k.rand() * 0.6) / 3) * (h * 0.55 - 0.43), 0], rot: [0, k.rand() * 3, 0], sharp: true, parent: stem });
      const blobs = 3 + Math.floor(k.rand() * 2);
      for (let b = 0; b < blobs; b++) {
        const r = 0.2 - stems * 0.025 + k.rand() * 0.05;
        const ba = k.rand() * Math.PI * 2;
        const off = b ? 0.12 : 0;
        k.blob(r, b % 2 ? 'leafDark' : 'leaf', { at: [Math.cos(ba) * off, h * (0.55 + 0.45 * (b / blobs)) + r * 0.4, Math.sin(ba) * off], scale: [1, 1.35, 1], parent: stem });
      }
    }
    return g;
  } },
  { name: 'boulder', kind: 'nature', variants: 3, footprint: [1, 1], shape: 'hull', build(k) {
    // a glacial erratic: one big stone, or a pile of two or three
    const g = group();
    const n = 1 + Math.floor(k.rand() * 3);
    const big = n === 1 ? 0.36 : 0.28;
    for (let i = 0; i < n; i++) {
      const r = i ? 0.12 + k.rand() * 0.08 : big + k.rand() * 0.06;
      const sy = i ? 0.6 + k.rand() * 0.2 : 0.55 + k.rand() * 0.45;
      const a = k.rand() * Math.PI * 2;
      const d = i ? 0.3 : 0;
      k.blob(r, i ? 'stoneDark' : 'stone', { at: [Math.cos(a) * d, r * sy, Math.sin(a) * d], scale: [1.15, sy, 1], rot: [0, k.rand() * 3, 0], parent: g });
    }
    return g;
  } },
  { name: 'stump', kind: 'nature', variants: 2, footprint: [0.6, 0.6], shape: 'cylinder', build(k) {
    // a felled tree's stump: height, roots and a sawn or broken top per seed
    const g = group();
    const r = k.chunk(0.13) + k.rand() * 0.04;
    const h = 0.18 + k.rand() * 0.2;
    if (k.rand() < 0.5) k.cyl(r * 0.85, r * 0.85, 0.012, 'woodCut', { at: [0, h, 0], parent: g });
    else k.cone(r * 0.9, 0.12, 'woodCut', { at: [0, h, 0], rot: [k.jit(0.3), 0, 0.25], sides: 5, parent: g });
    // trunk and roots in one piece, the roots flaring into the trunk; cut flat at the ground and the top
    const parts = [['capsule', [0, -r, 0], [0, h + r, 0], r]];
    const roots = 2 + Math.floor(k.rand() * 3);
    for (let i = 0; i < roots; i++) {
      const a = (i / roots) * Math.PI * 2 + k.rand();
      parts.push(['capsule', [Math.cos(a) * r * 0.5, 0.08, -Math.sin(a) * r * 0.5], [Math.cos(a) * (r + 0.08), -0.01, -Math.sin(a) * (r + 0.08)], 0.045]);
    }
    const stump = k.fuse(parts, 'log', { blend: 0.07, edge: 0.45 / k.style.facets, parent: g });
    k.carve(stump, k.box(2, 1, 2, 'log', { at: [0, -1, 0], sharp: true, parent: g }), k.box(2, 1, 2, 'log', { at: [0, h, 0], sharp: true, parent: g }));
    return g;
  } },

  // ── props ───────────────────────────────────────────────────────────────
  { name: 'canoe', kind: 'prop', footprint: [0.6, 2], base: -0.15, build(k) {
    // bow toward +z; a pointed hull in two layers so the sides flare, dark inside, two thwarts
    const g = group();
    const L = 1.85;
    const hull = (w, n = 12) => Array.from({ length: n * 2 }, (_, i) => {
      const t = (i / (n * 2)) * Math.PI * 2;
      return [Math.sign(Math.sin(t)) * (w / 2) * Math.abs(Math.sin(t)) ** 0.75, (L / 2) * Math.cos(t)];
    });
    const flat = (outline, bottom, top, role, s = 1) => k.extrude(outline.map(([x, z]) => [x * s, -z * s]), top - bottom, role, { at: [0, (top + bottom) / 2, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
    flat(hull(0.36), -0.15, -0.06, 'canoeDark', 0.92);
    flat(hull(0.48), -0.06, 0.08, 'canoe');
    flat(hull(0.38), 0.08, 0.085, 'canoeIn', 0.9);
    for (const z of [-0.4, 0.4]) k.box(0.4, 0.03, 0.08, 'plank', { at: [0, 0.07, z], sharp: true, parent: g });
    // a paddle laid across
    k.box(0.04, 0.02, 1.1, 'plank', { at: [0.05, 0.09, 0], rot: [0, 0.12, 0], sharp: true, parent: g });
    k.box(0.12, 0.02, 0.28, 'plank', { at: [0.11, 0.09, 0.55], rot: [0, 0.12, 0], parent: g });
    return g;
  } },
  { name: 'log-stack', kind: 'prop', variants: 2, footprint: [1.5, 1], build(k) {
    // felled trunks in a pyramid between two stakes; 2 or 3 rows, length per seed
    const g = group();
    const rows = 2 + Math.floor(k.rand() * 2);
    const r = k.chunk(0.1);
    const len = 1.2 + k.rand() * 0.25;
    for (let row = 0; row < rows; row++) {
      const n = rows + 1 - row;
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * r * 2.02;
        log(k, g, { r, len, at: [-len / 2 + k.jit(0.05), r + row * r * 1.75, z] });
      }
    }
    for (const x of [-0.4, 0.4]) for (const s of [-1, 1]) k.box(0.05, r * 2 * rows, 0.05, 'logDark', { at: [x, 0, s * (rows + 1) * r * 1.05], sharp: true, parent: g });
    return g;
  } },
  { name: 'campfire', kind: 'prop', footprint: [0.8, 0.8], collider: [0.6, 0.3, 0.6], light: true, build(k) {
    const g = group();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      k.cyl(0.06, 0.075, 0.08 + k.rand() * 0.04, 'stoneDark', { at: [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], rot: [0, k.rand() * 3, 0], sides: 6, parent: g });
    }
    k.cyl(0.25, 0.25, 0.015, 'ash', { sides: 10, parent: g });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const leg = group(g, [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16], [Math.sin(a) * -0.55, 0, Math.cos(a) * 0.55]);
      k.cyl(0.028, 0.028, 0.36, 'log', { sides: 6, parent: leg });
    }
    // a sitting log beside the fire
    log(k, g, { r: 0.06, len: 0.5, at: [-0.25, 0.06, 0.38] });
    k.flame(0.14, 0.42, 'flame', { at: [0, 0.02, 0], parent: g });
    k.smoke('smoke', { at: [0, 0.4, 0], rise: 0.7, r: 0.06, parent: g });
    return g;
  } },
  { name: 'chopping-block', kind: 'prop', footprint: [0.6, 0.6], build(k) {
    const g = group();
    k.cyl(k.chunk(0.13), k.chunk(0.14), 0.3, 'log', { parent: g });
    k.cyl(k.chunk(0.12), k.chunk(0.12), 0.012, 'woodCut', { at: [0, 0.3, 0], parent: g });
    // axe bitten into the top, handle toward the front
    const axe = group(g, [0.02, 0.31, 0], [0.75, 0, 0]);
    k.box(0.03, 0.08, 0.12, 'metal', { at: [0, -0.04, 0], sharp: true, parent: axe });
    k.cyl(0.015, 0.015, 0.42, 'plank', { at: [0, 0.02, 0.03], rot: [-0.3, 0, 0], sides: 5, parent: axe });
    for (let i = 0; i < 3; i++) k.box(0.05, 0.05, 0.2, 'woodCut', { at: [-0.18 + k.jit(0.05), 0, k.jit(0.12)], rot: [0, k.rand() * 3, Math.PI / 2 * (i % 2)], sharp: true, parent: g });
    return g;
  } },
  { name: 'snag', kind: 'nature', variants: 2, footprint: [1.5, 1.5], shape: 'cylinder', collider: [0.25, 1.3, 0.25], build(k) {
    // a dead tree left standing at the clearing's edge: bare, crooked, forking three times
    const g = group();
    k.branch(0.6 + k.rand() * 0.15, k.chunk(0.07), 'logDark', { levels: 3, split: 2, spread: 0.55, wobble: 0.35, lift: 0.1, parent: g });
    return g;
  } },
  { name: 'sawhorse', kind: 'prop', footprint: [1, 0.5], build(k) {
    const g = group();
    const h = 0.5;
    // each pair of legs meets right under the beam, an A-frame
    for (const x of [-0.35, 0.35]) for (const s of [-1, 1]) k.box(0.05, h + 0.05, 0.05, 'plankDark', { at: [x, 0, s * (h - 0.04) * Math.tan(0.45)], rot: [-s * 0.45, 0, 0], sharp: true, parent: g });
    k.box(0.9, 0.06, 0.08, 'plank', { at: [0, h - 0.04, 0], sharp: true, parent: g });
    // a two-man crosscut saw resting on it
    k.box(0.85, 0.09, 0.01, 'blade', { at: [0, h + 0.02, 0.03], rot: [0.2, 0, 0], sharp: true, parent: g });
    for (const s of [-1, 1]) k.cyl(0.02, 0.02, 0.16, 'plank', { at: [s * 0.44, h + 0.02, 0.03], sides: 5, parent: g });
    return g;
  } },
];

const LAKE = ['....WWW.WW', '...WWWW.WW', '...WWWWWWW', '....WWWWWW', '.....WWWW.', '......WW..'];
/** The lake runs off the far edge of the map: cells past the edge copy the nearest map cell. */
const lake = (x, z) => {
  const cx = Math.min(9, Math.max(0, x));
  const cz = Math.min(9, Math.max(0, z));
  return LAKE[cz]?.[cx] === 'W';
};
const yard = (x, z) => x >= 1 && x <= 6 && z >= 6 && z <= 8;
const scree = (x, z) => x + z <= 1;

/** A 10×10 lumber camp on a lake: place(asset, [col, row], rotationY). [0, 0] is the far-left cell. */
export function layout(place) {
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(lake, x, z);
      if (shore) place(shore[0], [x, z], shore[1]);
      else place(scree(x, z) ? 'tile-scree' : yard(x, z) || (z === 5 && x <= 3) ? 'tile-dirt' : 'tile-grass', [x, z]);
    }
  // on the lake: jetty from the west bank, canoe moored beside it
  place('jetty', [4, 2], Math.PI / 2);
  place('canoe', [5, 1.35], Math.PI / 2 + 0.1);
  place('pine', [7, 0.6]); // on the spit
  place('boulder', [7.1, 1.4]);
  // sawmill by the water, its open front toward the jetty
  place('sawmill', [1, 3.5], Math.PI / 2);
  place('log-stack', [3, 4.2]);
  place('sawhorse', [2.7, 5.4], 0.3);
  // cabins around the yard
  place('cabin', [0.5, 7.5], Math.PI / 2);
  place('cabin', [3.5, 9], Math.PI);
  place('cabin', [8.5, 7.5], -Math.PI / 2);
  place('woodshed', [6.5, 9.2]);
  place('campfire', [4.5, 6.8]);
  place('chopping-block', [6.2, 6.3]);
  place('log-stack', [2.4, 6.1], Math.PI / 2);
  // forest edge: pines up the slope, birches by the water, stumps where the camp cleared it
  for (const p of [[0.2, 0.3], [1.3, 0.2], [0.1, 1.4], [2.2, 0.6], [9.3, 9.3], [8.2, 9.5], [9.5, 5.6], [0.2, 9.5], [1.7, 9.6]]) place('pine', p);
  for (const p of [[2.5, 1.3], [8.8, 5.2], [7.8, 6], [5, 5.4], [9.4, 4.3]]) place('birch', p);
  for (const p of [[4.4, 4.6], [3.5, 3.3], [8.3, 4.6], [0.4, 5.2]]) place('boulder', p);
  for (const p of [[2.1, 7.4], [6.8, 7.8], [7.3, 5.3], [5.6, 8]]) place('stump', p);
  place('snag', [3.1, 7.7]);
}
