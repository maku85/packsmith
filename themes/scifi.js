// Theme: scifi. A small research outpost on a rust-red world, around a pool of teal coolant:
// habitat modules and a dome, a landing pad with its shuttle, a comms dish, solar panels, a rover,
// beacon pylons, cargo, glowing crystals and alien plants. Sizes and colours come from the style kit.
import * as THREE from 'three';
import { platform, shoreAt } from '../src/kit.js';

const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  if (parent) parent.add(g);
  return g;
};

const ALONG_X = [0, 0, -Math.PI / 2]; // a cylinder's axis (y) turned toward +x
const TO_Z = [Math.PI / 2, 0, 0]; // a cylinder's axis turned toward +z
const TO_NZ = [-Math.PI / 2, 0, 0]; // ... toward -z

// A round window on a surface facing +z (or -z with s = -1): a dark frame and a lit pane.
function porthole(k, g, x, y, z, s, r = 0.07) {
  k.cyl(r + 0.02, r + 0.02, 0.03, 'hullDark', { at: [x, y, z - s * 0.01], rot: s > 0 ? TO_Z : TO_NZ, sides: 10, parent: g });
  k.cyl(r, r, 0.035, 'glow', { at: [x, y, z - s * 0.01], rot: s > 0 ? TO_Z : TO_NZ, sides: 10, parent: g });
}

export const ASSETS = [
  // ---------- tiles ----------
  { name: 'tile-regolith', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'regolith');
    // pebbles: low hexagonal lumps, cheap because tiles repeat everywhere
    for (let i = 0; i < 3; i++) k.cyl(0.02 + k.rand() * 0.02, 0.035 + k.rand() * 0.02, 0.025, 'regolithDark', { at: [k.inside(), 0, k.inside()], rot: [0, k.rand(), 0], sides: 6, parent: g });
    // now and then a small impact crater: a raised rim around a dark floor
    if (k.variant === 1 || k.rand() < 0.2) {
      const at = [k.inside(0.25), 0, k.inside(0.25)];
      k.cyl(0.13, 0.16, 0.025, 'regolith', { at, sides: 12, parent: g });
      k.cyl(0.1, 0.1, 0.027, 'regolithDark', { at, sides: 12, parent: g });
    }
    return g;
  } },
  { name: 'tile-plate', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'plateDark', -0.02);
    // four deck plates with a seam between them; one variant has a hazard edge, one a vent grate
    for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) k.box(0.47, 0.035, 0.47, 'plate', { at: [x, -0.02, z], sharp: true, parent: g });
    if (k.variant === 1) for (let i = 0; i < 5; i++) k.box(0.1, 0.006, 0.08, 'accent', { at: [-0.4 + i * 0.2, 0.015, -0.42], sharp: true, parent: g });
    if (k.variant === 2) {
      k.box(0.3, 0.006, 0.3, 'hullDark', { at: [0.25, 0.015, 0.25], sharp: true, parent: g });
      for (let i = 0; i < 4; i++) k.box(0.26, 0.008, 0.025, 'metal', { at: [0.25, 0.015, 0.15 + i * 0.065], sharp: true, parent: g });
    }
    return g;
  } },
  { name: 'tile-track', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    // a rover track along z: two ruts of packed dust with tread marks
    const g = group();
    k.slab(g, 'regolith');
    for (const x of [-0.2, 0.2]) {
      k.box(0.14, 0.004, 1, 'regolithDark', { at: [x, 0, 0], sharp: true, parent: g });
      for (let z = -0.42; z < 0.45; z += 0.12) k.box(0.12, 0.008, 0.03, 'regolithDark', { at: [x, 0, z + k.jit(0.01)], sharp: true, parent: g });
    }
    if (k.variant === 1) k.blob(0.04, 'rock', { at: [0.42 * (k.rand() < 0.5 ? -1 : 1) * 0.9, 0.01, k.inside(0.2)], scale: [1, 0.6, 1], parent: g });
    return g;
  } },
  { name: 'tile-water', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'regolithDark', water: 'water' });
    return g;
  } },
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'regolith', bed: 'regolithDark', water: 'water' });
      return g;
    },
  })),

  // ---------- structures ----------
  { name: 'hab-module', kind: 'structure', variants: 3, footprint: [2, 1], build(k) {
    // A pressurised tube on skids, with an airlock porch on the front. Three forms: plain,
    // a solar wing on the roof, a mast with a beacon.
    const g = group();
    const form = ['plain', 'solar', 'mast'][k.variant % 3];
    const r = 0.42;
    const len = 1.1 + k.rand() * 0.25;
    const yc = 0.14 + r;
    for (const z of [-0.26, 0.26]) k.box(len + 0.2, 0.16, k.chunk(0.1), 'hullDark', { at: [0, 0, z], parent: g });
    k.cyl(r, r, len, 'hull', { at: [-len / 2, yc, 0], rot: ALONG_X, parent: g });
    // rounded ends
    const cap = [];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI / 2;
      cap.push([Math.max(0.001, r * Math.cos(a)), r * 0.55 * Math.sin(a)]);
    }
    cap.unshift([0, 0]);
    cap.push([0, r * 0.55]);
    k.lathe(cap, 'hull', { at: [len / 2, yc, 0], rot: ALONG_X, parent: g });
    k.lathe(cap, 'hull', { at: [-len / 2, yc, 0], rot: [0, 0, Math.PI / 2], parent: g });
    // ribs and an orange band
    for (const x of [-len / 2, len / 2]) k.cyl(r + 0.02, r + 0.02, 0.06, 'hullDark', { at: [x - 0.03, yc, 0], rot: ALONG_X, parent: g });
    k.cyl(r + 0.01, r + 0.01, 0.1, 'accent', { at: [-len / 2 + 0.18, yc, 0], rot: ALONG_X, parent: g });
    // portholes front and back
    const px = len / 2 - 0.25;
    porthole(k, g, px, yc + 0.05, r - 0.02, 1);
    for (const x of [-0.15, px]) porthole(k, g, x, yc + 0.05, -r + 0.02, -1);
    // the airlock porch: a box on the front with a door set into it
    const dx = -0.12 + k.jit(0.1);
    const porch = k.box(0.46, 0.7, 0.3, 'hull', { at: [dx, 0.12, 0.33], parent: g });
    k.carve(porch, k.box(0.28, 0.5, 0.2, 'hull', { at: [dx, 0.16, 0.48], sharp: true, parent: g }));
    k.box(0.28, 0.5, 0.03, 'hullDark', { at: [dx, 0.16, 0.39], sharp: true, parent: g });
    k.box(0.2, 0.03, 0.02, 'glow', { at: [dx, 0.71, 0.48], sharp: true, parent: g });
    k.box(0.5, 0.06, 0.34, 'accent', { at: [dx, 0.82, 0.33], parent: g });
    k.box(0.4, 0.06, 0.14, 'hullDark', { at: [dx, 0, 0.53], sharp: true, parent: g });
    if (form === 'solar') {
      const top = yc + r;
      k.cyl(0.03, 0.03, 0.22, 'metal', { at: [0.1, top - 0.03, 0], sides: 6, parent: g });
      const wing = group(g, [0.1, top + 0.19, 0], [-0.35, 0, 0]);
      k.box(0.9, 0.03, 0.42, 'hullDark', { sharp: true, parent: wing });
      for (const x of [-0.22, 0.22]) k.box(0.4, 0.02, 0.36, 'panel', { at: [x, 0.03, 0], sharp: true, parent: wing });
    }
    if (form === 'mast') {
      const top = yc + r;
      k.cyl(0.02, 0.03, 0.7, 'metal', { at: [len / 2 - 0.2, top - 0.05, -0.1], sides: 6, parent: g });
      k.blob(0.05, 'glow', { at: [len / 2 - 0.2, top + 0.68, -0.1], lumpy: 0, parent: g });
      k.box(0.24, 0.02, 0.02, 'metal', { at: [len / 2 - 0.2, top + 0.45, -0.1], sharp: true, parent: g });
    }
    return g;
  } },
  { name: 'hab-dome', kind: 'structure', footprint: [2, 2], build(k) {
    const g = group();
    const R = 0.82;
    const drum = 0.32;
    k.cyl(R + 0.05, R + 0.08, 0.1, 'hullDark', { parent: g });
    const wall = k.cyl(R, R, drum, 'hull', { at: [0, 0.1, 0], parent: g });
    // dome: a lathe profile, ringed with dark ribs
    const tall = R * (0.55 + 0.25 * k.style.roofPitch);
    const prof = [[0, 0]];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI / 2;
      prof.push([Math.max(0.001, R * Math.cos(a)), tall * Math.sin(a)]);
    }
    prof.push([0, tall]);
    const base = 0.1 + drum;
    k.lathe(prof, 'hull', { at: [0, base, 0], parent: g });
    for (const t of [0.35, 0.68]) {
      const a = Math.asin(t);
      k.torus(R * Math.cos(a), 0.02, 'hullDark', { at: [0, base + tall * t, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    }
    k.torus(R, 0.03, 'accent', { at: [0, base, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    // a glass cupola on top with a beacon
    k.cyl(0.2, 0.24, 0.1, 'hullDark', { at: [0, base + tall - 0.03, 0], parent: g });
    k.lathe([[0, 0], [0.18, 0], [0.16, 0.08], [0.1, 0.14], [0, 0.16]], 'glass', { at: [0, base + tall + 0.07, 0], parent: g });
    k.cyl(0.012, 0.012, 0.3, 'metal', { at: [0.12, base + tall + 0.05, 0], sides: 6, parent: g });
    k.blob(0.035, 'glow', { at: [0.12, base + tall + 0.37, 0], lumpy: 0, parent: g });
    // windows in the drum, all round except at the airlock
    const holes = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i / 6) * Math.PI * 2;
      if (Math.abs(a - Math.PI / 2) < 0.4) continue; // +z: the tunnel
      const at = (d) => [Math.cos(a) * d, 0.17, Math.sin(a) * d];
      const rot = [0, Math.PI / 2 - a, 0];
      holes.push(k.box(0.24, 0.14, 0.2, 'hull', { at: at(R), rot, sharp: true, parent: g }));
      k.box(0.24, 0.14, 0.02, 'glow', { at: at(R - 0.07), rot, sharp: true, parent: g });
    }
    k.carve(wall, ...holes);
    // the airlock tunnel on the front
    const ty = 0.36;
    k.box(0.5, 0.1, 0.5, 'hullDark', { at: [0, 0, R + 0.1], sharp: true, parent: g });
    k.cyl(0.27, 0.27, 0.45, 'hull', { at: [0, ty, R - 0.25], rot: TO_Z, parent: g });
    k.cyl(0.3, 0.3, 0.06, 'hullDark', { at: [0, ty, R + 0.14], rot: TO_Z, parent: g });
    k.box(0.26, 0.4, 0.03, 'hullDark', { at: [0, 0.12, R + 0.2], sharp: true, parent: g });
    k.box(0.04, 0.4, 0.035, 'glow', { at: [0, 0.12, R + 0.2], sharp: true, parent: g });
    k.box(0.36, 0.04, 0.05, 'accent', { at: [0, 0.56, R + 0.19], sharp: true, parent: g });
    return g;
  } },
  // stepped onto from any side: a deck at the plates' top and a ramp down each edge
  { name: 'landing-pad', kind: 'structure', footprint: [2, 2], collider: platform({ width: 2, depth: 2, deck: 0.046 }), build(k) {
    const g = group();
    k.cyl(1, 1.02, 0.035, 'plateDark', { sides: 8, rot: [0, Math.PI / 8, 0], parent: g });
    k.cyl(0.92, 0.92, 0.04, 'plate', { sides: 8, rot: [0, Math.PI / 8, 0], parent: g });
    // painted markings: a ring and a cross bar
    k.cyl(0.62, 0.62, 0.044, 'accent', { sides: 24, parent: g });
    k.cyl(0.54, 0.54, 0.046, 'plate', { sides: 24, parent: g });
    for (const s of [-1, 1]) k.box(0.1, 0.004, 0.6, 'hull', { at: [s * 0.18, 0.044, 0], sharp: true, parent: g });
    k.box(0.36, 0.004, 0.1, 'hull', { at: [0, 0.044, 0], sharp: true, parent: g });
    // edge lights at the eight corners
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.cyl(0.035, 0.035, 0.012, 'glow', { at: [Math.cos(a) * 0.85, 0.035, Math.sin(a) * 0.85], sides: 6, parent: g });
    }
    return g;
  } },
  { name: 'shuttle', kind: 'structure', footprint: [2, 2], build(k) {
    // a small lander, nose to the front (+z), standing on three legs
    const g = group();
    const body = group(g, [0, 0, 0], [0, -Math.PI / 2, 0]); // its x runs to the front
    const side = [[-0.8, 0.28], [0.45, 0.28], [0.85, 0.42], [0.75, 0.55], [0.4, 0.72], [-0.65, 0.78], [-0.82, 0.62]];
    k.extrude(side, 0.66, 'hull', { parent: body });
    k.extrude([[0.42, 0.6], [0.72, 0.54], [0.4, 0.73]], 0.5, 'glass', { at: [0, 0, 0], parent: body });
    k.extrude([[-0.79, 0.4], [0.5, 0.4], [0.5, 0.46], [-0.79, 0.46]], 0.68, 'accent', { parent: body });
    k.extrude([[-0.7, 0.76], [-0.42, 0.74], [-0.68, 1.12], [-0.8, 1.12]], 0.05, 'hullDark', { parent: body });
    // swept wings: a flat outline laid in the xz plane
    k.extrude([[-0.98, 0.62], [0.98, 0.62], [0.32, -0.05], [-0.32, -0.05]], 0.05, 'hull', { at: [0, 0.4, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
    for (const s of [-1, 1]) k.box(0.06, 0.07, 0.3, 'accent', { at: [s * 0.93, 0.38, -0.47], sharp: true, parent: g });
    // two engines at the back, lit inside
    for (const s of [-1, 1]) {
      k.cyl(0.13, 0.16, 0.22, 'hullDark', { at: [s * 0.2, 0.52, -0.72], rot: TO_NZ, parent: g });
      k.cyl(0.1, 0.1, 0.02, 'glow', { at: [s * 0.2, 0.52, -0.93], rot: TO_NZ, parent: g });
    }
    // landing legs with pads
    for (const [x, z] of [[0, 0.55], [-0.38, -0.5], [0.38, -0.5]]) {
      k.cyl(k.chunk(0.025), k.chunk(0.03), 0.32, 'metal', { at: [x, 0.02, z], sides: 8, parent: g });
      k.cyl(0.08, 0.09, 0.03, 'hullDark', { at: [x, 0, z], sides: 8, parent: g });
    }
    return g;
  } },
  { name: 'comm-dish', kind: 'structure', footprint: [1, 1], collider: [0.5, 1.6, 0.5], build(k) {
    const g = group();
    k.box(0.5, 0.14, 0.5, 'hullDark', { parent: g });
    k.box(0.32, 0.3, 0.32, 'hull', { at: [0, 0.14, 0], parent: g });
    k.box(0.1, 0.06, 0.02, 'glow', { at: [0, 0.3, 0.16], sharp: true, parent: g });
    k.cyl(k.chunk(0.05), k.chunk(0.07), 0.7, 'metal', { at: [0, 0.4, 0], parent: g });
    // the head turns slowly on its mast, the dish tilted up toward the sky
    const head = group(g, [0, 1.1, 0], [0, -0.9, 0]); // turned away from the preview camera, so it reads as a dish
    k.cyl(0.09, 0.09, 0.1, 'hullDark', { at: [0, -0.06, 0], parent: head });
    const tilt = group(head, [0, 0.06, 0], [0.6, 0, 0]);
    k.lathe([[0, 0], [0.12, 0.01], [0.3, 0.07], [0.44, 0.16], [0.42, 0.17], [0.28, 0.1], [0.1, 0.045], [0, 0.04]], 'plate', { parent: tilt });
    k.torus(0.43, 0.015, 'accent', { at: [0, 0.165, 0], rot: [Math.PI / 2, 0, 0], parent: tilt });
    k.cyl(0.012, 0.012, 0.36, 'metal', { at: [0, 0.03, 0], sides: 6, parent: tilt });
    k.cyl(0.035, 0.03, 0.06, 'hullDark', { at: [0, 0.38, 0], sides: 8, parent: tilt });
    k.blob(0.025, 'glow', { at: [0, 0.45, 0], lumpy: 0, parent: tilt });
    k.swing(head, 0.5, 'y');
    return g;
  } },

  // ---------- nature ----------
  { name: 'rock', kind: 'nature', variants: 3, footprint: [1, 1], shape: 'hull', build(k) {
    // three forms: a low boulder pair, a leaning spire, a split slab
    const g = group();
    const form = ['boulder', 'spire', 'slab'][k.variant % 3];
    const parts = {
      boulder: [['ellipsoid', [0, 0.12, 0], [0.34, 0.26, 0.28]], ['ellipsoid', [0.26, 0.06, 0.18], [0.16, 0.14, 0.17]]],
      spire: [['ellipsoid', [0, 0.1, 0], [0.3, 0.2, 0.26]], ['capsule', [0, 0.1, 0], [0.1, 0.75, -0.05], 0.13]],
      slab: [['box', [-0.12, 0.2, 0], [0.22, 0.48, 0.42], 0.06], ['box', [0.16, 0.14, 0.04], [0.22, 0.34, 0.38], 0.06]],
    }[form];
    // rocks repeat across a level: a coarser mesh than the default
    const rock = k.fuse(parts, 'rock', { blend: 0.05, lumpy: 0.04, edge: 0.8 / (0.6 * k.style.facets), rot: [0, k.rand() * 3, 0], parent: g });
    k.carve(rock, k.box(2, 1, 2, 'rock', { at: [0, -1, 0], sharp: true, parent: g }));
    k.blob(0.08, 'rockDark', { at: [-0.32, 0.05, 0.22], scale: [1, 0.6, 1], detail: 1, parent: g });
    return g;
  } },
  { name: 'crystal', kind: 'nature', variants: 3, footprint: [0.8, 0.8], build(k) {
    // hexagonal crystals growing out of a dark stone, leaning outward
    const g = group();
    k.blob(0.2, 'rockDark', { at: [0, 0.08, 0], scale: [1.2, 0.5, 1], lumpy: 0.2, parent: g });
    const n = 3 + k.variant + Math.floor(k.rand() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k.rand();
      const tall = i === 0 ? 0.55 + k.rand() * 0.2 : 0.2 + k.rand() * 0.25;
      const r = i === 0 ? 0.07 : 0.04 + k.rand() * 0.02;
      const lean = i === 0 ? k.jit(0.1) : 0.35 + k.rand() * 0.3;
      const c = group(g, [Math.cos(a) * (i ? 0.1 : 0), 0.04, Math.sin(a) * (i ? 0.1 : 0)], [0, -a, 0]);
      const tilt = group(c, [0, 0, 0], [0, 0, -lean]);
      k.cyl(r, r, tall, 'crystal', { sides: 6, parent: tilt });
      k.cone(r, r * 2.2, 'crystal', { sides: 6, at: [0, tall, 0], parent: tilt });
    }
    k.blob(0.03, 'glow', { at: [0.12, 0.13, 0.08], lumpy: 0, parent: g });
    return g;
  } },
  { name: 'alien-plant', kind: 'nature', sway: true, variants: 3, footprint: [0.8, 0.8], collider: [0.25, 0.8, 0.25], build(k) {
    // three forms: stalks with lit bulbs, a fan of fronds, a cluster of tubes
    const g = group();
    const form = ['bulbs', 'fan', 'tubes'][k.variant % 3];
    if (form === 'bulbs') {
      const n = 3 + Math.floor(k.rand() * 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k.rand();
        const tall = 0.45 + k.rand() * 0.35;
        const stem = group(g, [0, 0, 0], [0, -a, 0]);
        const bend = group(stem, [0, 0, 0], [0, 0, -0.15 - k.rand() * 0.2]);
        k.cyl(0.015, 0.03, tall, 'plantDark', { sides: 6, parent: bend });
        k.blob(0.07, 'glow', { at: [0, tall + 0.04, 0], scale: [1, 1.3, 1], lumpy: 0, parent: bend });
      }
      k.blob(0.12, 'plant', { at: [0, 0.05, 0], scale: [1.3, 0.5, 1.3], lumpy: 0.1, parent: g });
    }
    if (form === 'fan') {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k.jit(0.3);
        const L = 0.24 + k.rand() * 0.06;
        k.blob(L, i % 2 ? 'plant' : 'plantDark', { at: [Math.cos(a) * L * 0.7, L * 0.8, -Math.sin(a) * L * 0.7], rot: [0, a, 0.9], scale: [1, 0.12, 0.35], parent: g });
      }
      k.cyl(0.05, 0.06, 0.12, 'glow', { sides: 6, parent: g });
    }
    if (form === 'tubes') {
      const n = 4 + Math.floor(k.rand() * 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k.rand();
        const d = i ? 0.13 : 0;
        const tall = i ? 0.25 + k.rand() * 0.25 : 0.6;
        const r = i ? 0.05 : 0.07;
        const at = [Math.cos(a) * d, 0, Math.sin(a) * d];
        k.cyl(r * 1.2, r, tall, i % 2 ? 'plantDark' : 'plant', { at, rot: [k.jit(0.15), 0, k.jit(0.15)], parent: g });
        k.cyl(r * 0.8, r * 0.8, 0.012, 'glow', { at: [at[0], tall - 0.005, at[2]], rot: [k.jit(0.15), 0, k.jit(0.15)], parent: g });
      }
    }
    return g;
  } },

  // ---------- props ----------
  { name: 'crate', kind: 'prop', variants: 2, footprint: [0.6, 0.6], dynamic: true, build(k) {
    // a hard-shell cargo case: dark corner caps, an orange band, a lit status strip
    const g = group();
    const w = k.variant ? 0.5 : 0.56;
    const h = k.variant ? 0.5 : 0.36;
    k.box(w, h, w * 0.8, 'hull', { parent: g });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.08, h + 0.01, 0.08, 'hullDark', { at: [x * (w / 2 - 0.03), 0, z * (w * 0.4 - 0.03)], sharp: true, parent: g });
    k.box(w + 0.01, 0.06, w * 0.8 + 0.01, 'accent', { at: [0, h * 0.55, 0], sharp: true, parent: g });
    k.box(0.14, 0.03, 0.02, 'glow', { at: [0, h * 0.3, w * 0.4], sharp: true, parent: g });
    k.box(0.2, 0.03, 0.05, 'hullDark', { at: [0, h, 0], sharp: true, parent: g });
    g.rotation.y = k.jit(0.3);
    return g;
  } },
  { name: 'canister', kind: 'prop', footprint: [0.4, 0.4], build(k) {
    const g = group();
    k.lathe([[0, 0], [0.15, 0], [0.16, 0.04], [0.16, 0.6], [0.12, 0.68], [0.05, 0.7], [0, 0.7]], 'accent', { parent: g });
    for (const y of [0.1, 0.5]) k.cyl(0.165, 0.165, 0.04, 'hullDark', { at: [0, y, 0], parent: g });
    k.cyl(0.03, 0.03, 0.08, 'metal', { at: [0, 0.68, 0], sides: 6, parent: g });
    k.box(0.1, 0.05, 0.02, 'glow', { at: [0, 0.3, 0.155], sharp: true, parent: g });
    return g;
  } },
  { name: 'beacon', kind: 'prop', footprint: [0.3, 0.3], light: { range: 4, intensity: 2.5 }, build(k) {
    const g = group();
    k.cyl(0.13, 0.15, 0.08, 'hullDark', { sides: 6, parent: g });
    k.cyl(k.chunk(0.04), k.chunk(0.05), 1.1, 'hull', { sides: 6, at: [0, 0.08, 0], parent: g });
    k.cyl(0.055, 0.055, 0.08, 'accent', { sides: 6, at: [0, 0.6, 0], parent: g });
    k.cyl(0.07, 0.07, 0.04, 'hullDark', { sides: 6, at: [0, 1.15, 0], parent: g });
    k.cyl(0.06, 0.06, 0.14, 'glow', { sides: 6, at: [0, 1.19, 0], parent: g });
    k.cone(0.08, 0.08, 'hullDark', { sides: 6, at: [0, 1.33, 0], parent: g });
    return g;
  } },
  { name: 'solar-panel', kind: 'prop', footprint: [1, 0.6], build(k) {
    const g = group();
    k.box(0.2, 0.08, 0.2, 'hullDark', { parent: g });
    k.cyl(0.035, 0.04, 0.5, 'metal', { sides: 8, at: [0, 0.08, 0], parent: g });
    // tilted toward the front and the sky
    const tilt = group(g, [0, 0.58, 0], [0.5, 0, 0]);
    k.box(0.96, 0.03, 0.52, 'hullDark', { sharp: true, at: [0, -0.015, 0], parent: tilt });
    for (const x of [-0.24, 0.24]) for (const z of [-0.12, 0.12]) k.box(0.44, 0.012, 0.22, 'panel', { at: [x, 0.012, z], sharp: true, parent: tilt });
    return g;
  } },
  { name: 'rover', kind: 'prop', footprint: [0.8, 1.1], build(k) {
    // six-wheeled, nose to the front (+z)
    const g = group();
    const r = 0.12;
    for (const s of [-1, 1]) for (const z of [-0.36, 0, 0.36]) {
      // turned on z, a cylinder runs from its base toward -x
      k.cyl(r, r, 0.09, 'hullDark', { at: [s > 0 ? 0.37 : -0.28, r, z], rot: [0, 0, Math.PI / 2], sides: 10, parent: g });
      k.cyl(0.05, 0.05, 0.1, 'metal', { at: [s > 0 ? 0.4 : -0.3, r, z], rot: [0, 0, Math.PI / 2], sides: 6, parent: g });
    }
    for (const z of [-0.36, 0, 0.36]) k.cyl(0.03, 0.03, 0.66, 'metal', { at: [0.33, r, z], rot: [0, 0, Math.PI / 2], sides: 6, parent: g }); // axles into the body
    k.box(0.5, 0.16, 0.98, 'hull', { at: [0, 0.14, 0], parent: g });
    k.box(0.52, 0.05, 1, 'accent', { at: [0, 0.2, 0], sharp: true, parent: g });
    // cabin with a dark windshield, cargo rack behind, headlights and an antenna
    k.box(0.44, 0.2, 0.38, 'hull', { at: [0, 0.3, 0.18], sharp: true, parent: g });
    k.box(0.38, 0.12, 0.03, 'glass', { at: [0, 0.35, 0.37], sharp: true, parent: g });
    for (const s of [-1, 1]) k.box(0.08, 0.04, 0.02, 'glow', { at: [s * 0.15, 0.15, 0.49], sharp: true, parent: g });
    k.box(0.42, 0.1, 0.36, 'hullDark', { at: [0, 0.3, -0.26], sharp: true, parent: g });
    k.box(0.18, 0.12, 0.16, 'accent', { at: [0.08, 0.4, -0.28], sharp: true, parent: g });
    k.cyl(0.008, 0.008, 0.4, 'metal', { at: [-0.16, 0.5, 0.1], sides: 6, parent: g });
    k.blob(0.02, 'glow', { at: [-0.16, 0.9, 0.1], lumpy: 0, parent: g });
    return g;
  } },
];

/** A 10×10 showcase: the landing pad top-left, the habitats top-right, the track across the
 *  middle, the coolant pool and the alien growth bottom-right. */
export function layout(place) {
  const pool = (x, z) => x >= 5 && x <= 8 && z >= 6 && z <= 8;
  const plate = (x, z) => (x <= 2 && z <= 2) || (x >= 4 && z <= 2);
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(pool, x, z);
      if (shore) place(shore[0], [x, z], shore[1]);
      else if (z === 4) place('tile-track', [x, z], Math.PI / 2);
      else place(plate(x, z) ? 'tile-plate' : 'tile-regolith', [x, z]);
    }
  place('landing-pad', [1, 1]);
  place('shuttle', [1, 1], 0.4, 0.046); // on the pad's deck
  place('hab-dome', [7.5, 1.5]);
  place('hab-module', [4.5, 1]);
  place('hab-module', [5, 2.4]);
  place('hab-module', [2, 8.6]);
  place('comm-dish', [3, 0]);
  place('rover', [2.6, 4], Math.PI / 2);
  for (const x of [0.5, 4.5, 8.5]) place('beacon', [x, 3.4]);
  place('beacon', [3.6, 2.6]);
  for (const p of [[2.6, 1.9], [2.6, 2.5]]) place('crate', p);
  place('crate', [0, 2.6], 0.4);
  place('crate', [9.2, 3.0]);
  place('canister', [9.6, 2.4]);
  for (const p of [[3.3, 1.8], [3.6, 1.5]]) place('canister', p);
  for (const p of [[0.5, 6], [1.6, 6], [0.5, 7.2], [1.6, 7.2]]) place('solar-panel', p);
  for (const p of [[3.4, 6.3], [9.2, 5.6], [4.3, 8.7], [9.4, 9.3]]) place('crystal', p);
  for (const p of [[4.6, 6.0], [4.4, 7.5], [9.3, 7.2], [6.4, 9.4], [7.8, 9.4], [8.4, 5.3]]) place('alien-plant', p);
  for (const p of [[0.4, 9.3], [3.6, 9.2], [6.3, 5.2], [9.1, 8.3]]) place('rock', p);
}
