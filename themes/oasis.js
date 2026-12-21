// Theme: oasis. A desert trading post around a pond: mud-brick houses, a market, palms and a camel.
// Every size and colour comes from the style kit, so a new style re-dresses the whole pack.
import * as THREE from 'three';
import { shoreAt } from '../src/kit.js';

export const designs = { market: () => import('./oasis/market.js') };

const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  if (parent) parent.add(g);
  return g;
};

// A flat-roofed block: plastered mud walls, a parapet, a reed-mat roof, beam ends (vigas) and a
// patch of bare brick where the plaster has fallen. Returns the wall body so openings can be carved.
// patch: which end (-1 / 1) of the front and back faces shows bare brick, away from the door.
function block(k, g, w, h, d, at = [0, 0, 0], patch = [1, -1]) {
  const [x0, y0, z0] = at;
  // sharp: the style's rounding on a 1.5 m box would swell the walls into a pillow
  const body = k.box(w, h, d, 'plaster', { at, sharp: true, parent: g });
  const t = 0.08;
  for (const s of [1, -1]) {
    k.box(w + 0.04, 0.14, t, 'plaster', { at: [x0, y0 + h - 0.02, z0 + s * (d / 2 - t / 2 + 0.02)], parent: g });
    k.box(t, 0.14, d + 0.04, 'plaster', { at: [x0 + s * (w / 2 - t / 2 + 0.02), y0 + h - 0.02, z0], parent: g });
  }
  k.planks(w - 0.16, d - 0.16, 'reed', { at: [x0, y0 + h - 0.01, z0], board: 0.1, parent: g });
  for (const s of [1, -1]) {
    for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.3)
      k.cyl(k.chunk(0.022), k.chunk(0.022), 0.12, 'woodDark', { sides: 6, at: [x0 + x, y0 + h - 0.16, z0 + s * (d / 2 - 0.02)], rot: [s * Math.PI / 2, 0, 0], parent: g });
    // bare brick showing through the plaster, at a random corner of each face
    const side = patch[s > 0 ? 0 : 1];
    k.stones(0.42, 0.3, 'mud', { alt: 'mudDark', course: 0.1, depth: 0.025, at: [x0 + side * (w / 2 - 0.3), y0 + 0.08, z0 + s * d / 2], rot: [0, s > 0 ? 0 : Math.PI, 0], parent: g });
  }
  return body;
}

// A window or door hole in a wall facing `turn` (0: +z, PI/2: +x), with something set in its back.
function opening(k, g, [x, y, z], turn, [w, h], fill, holes) {
  const o = (dz, extra = {}) => ({ at: [x + Math.sin(turn) * dz, y, z + Math.cos(turn) * dz], rot: [0, turn, 0], parent: g, ...extra });
  holes.push(k.box(w, h, 0.2, 'plaster', o(0, { sharp: true })));
  k.box(w, h, 0.03, fill, o(-0.07, { sharp: true }));
  k.box(w + 0.08, 0.04, 0.07, 'woodDark', o(0.02, { at: [x + Math.sin(turn) * 0.02, y + h, z + Math.cos(turn) * 0.02], sharp: true }));
}

export const ASSETS = [
  { name: 'tile-sand', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'sand');
    // wind ripples, and now and then a pebble or a dry tuft
    const a = k.rand() * Math.PI;
    for (let i = 0; i < 4; i++) k.box(0.22 + k.rand() * 0.12, 0.012, 0.025, 'sandDark', { at: [k.inside(0.3), 0, k.inside(0.3)], rot: [0, a + k.jit(0.15), 0], sharp: true, parent: g });
    if (k.rand() < 0.5) k.blob(0.04, 'stone', { at: [k.inside(), 0.01, k.inside()], scale: [1, 0.5, 1], parent: g });
    if (k.rand() < 0.4) for (let i = 0; i < 3; i++) k.cone(0.02, 0.1, 'reed', { at: [0.2, 0, -0.15], rot: [0.4 * (i - 1), 0, 0.3 * (1 - i)], parent: g });
    return g;
  } },
  { name: 'tile-paving', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'pavingDark', -0.02);
    // flagstones: a masonry face laid flat, so the courses run across the tile
    k.stones(0.98, 0.98, 'paving', { alt: 'stone', course: 0.245, depth: 0.02, at: [0, -0.02, 0.49], rot: [-Math.PI / 2, 0, 0], parent: g });
    return g;
  } },
  { name: 'tile-water', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'sandDark', water: 'water' });
    return g;
  } },
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'sand', bed: 'sandDark', water: 'water' });
      return g;
    },
  })),

  { name: 'house', kind: 'structure', variants: 3, footprint: [2, 2], build(k) {
    // Three forms: a plain block, a block with an upper room, a block with stairs to the roof.
    const g = group();
    const form = ['single', 'upper', 'stairs'][k.variant % 3];
    const w = (form === 'stairs' ? 1.25 : 1.4) + k.rand() * 0.25;
    const d = 1.2 + k.rand() * 0.3;
    const h = 0.95 + k.rand() * 0.3;
    const x0 = form === 'stairs' ? -0.15 : 0;
    const doorAt = Math.floor(k.rand() * 3);
    const body = block(k, g, w, h, d, [x0, 0, 0], [doorAt === 0 ? 1 : -1, k.rand() < 0.5 ? 1 : -1]);
    const holes = [];
    const door = x0 + [-0.3, 0, 0.3][doorAt] * (w / 1.5);
    opening(k, g, [door, 0, d / 2], 0, [0.32, 0.66], 'wood', holes);
    for (const x of [-0.42, 0.42]) if (Math.abs(x0 + x - door) > 0.35) opening(k, g, [x0 + x, 0.5, d / 2], 0, [0.2, 0.22], 'woodDark', holes);
    opening(k, g, [x0 + w / 2, 0.55, k.jit(0.3)], Math.PI / 2, [0.2, 0.22], 'woodDark', holes);
    opening(k, g, [x0 + k.jit(0.3), 0.55, -d / 2], Math.PI, [0.2, 0.22], 'woodDark', holes);
    k.carve(body, ...holes);
    // a cloth awning over the door, on two poles
    if (form !== 'upper' || k.rand() < 0.5) {
      k.box(0.6, 0.03, 0.4, 'cloth', { at: [door, 0.8, d / 2 + 0.18], rot: [0.25, 0, 0], sharp: true, parent: g });
      for (const s of [-1, 1]) k.cyl(0.015, 0.015, 0.8, 'woodDark', { sides: 6, at: [door + s * 0.28, 0, d / 2 + 0.36], parent: g });
    }
    if (form === 'upper') {
      const uw = w * 0.5;
      const ud = d * 0.55;
      const at = [x0 + (k.rand() < 0.5 ? -1 : 1) * (w - uw) / 2 * 0.8, h - 0.02, -(d - ud) / 2 + 0.04];
      const up = block(k, g, uw, 0.6, ud, at);
      const uh = [];
      opening(k, g, [at[0], at[1] + 0.2, at[2] + ud / 2], 0, [0.18, 0.2], 'woodDark', uh);
      k.carve(up, ...uh);
    }
    if (form === 'stairs') {
      // mud steps up the +x side to the roof
      const n = 5;
      for (let i = 0; i < n; i++) k.box(0.3, ((i + 1) * h) / n, d / n + 0.01, 'mud', { at: [x0 + w / 2 + 0.15, 0, d / 2 - (d / n) * (i + 0.5)], parent: g });
    }
    return g;
  } },
  { name: 'house-dome', kind: 'structure', footprint: [2, 2], build(k) {
    const g = group();
    const w = 1.4;
    const h = 1.05;
    k.box(w + 0.12, 0.12, w + 0.12, 'stoneDark', { parent: g });
    const body = k.box(w, h, w, 'plaster', { at: [0, 0.12, 0], sharp: true, parent: g });
    const top = 0.12 + h;
    k.box(w + 0.06, 0.08, w + 0.06, 'mud', { at: [0, top - 0.04, 0], parent: g });
    // drum, a tiled band, then the dome
    k.cyl(0.6, 0.62, 0.14, 'plaster', { at: [0, top, 0], parent: g });
    k.torus(0.6, 0.03, 'accent', { at: [0, top + 0.14, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    const r = 0.58;
    const tall = 0.55 + 0.25 * k.style.roofPitch;
    const prof = [[0, 0]];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI / 2;
      prof.push([Math.max(0.001, r * Math.cos(a)), tall * Math.sin(a)]);
    }
    prof.push([0, tall]);
    k.lathe(prof, 'plaster', { at: [0, top + 0.14, 0], parent: g });
    k.cyl(0.015, 0.015, 0.22, 'metal', { at: [0, top + 0.12 + tall, 0], parent: g });
    k.blob(0.04, 'accent', { at: [0, top + 0.3 + tall, 0], lumpy: 0, parent: g });
    // an arched door: a box and a cylinder cut together; arched windows on the sides and back
    const holes = [];
    const arch = (x, y, z, turn, wd, ht) => {
      const at = (dz) => [x + Math.sin(turn) * dz, y, z + Math.cos(turn) * dz];
      holes.push(k.box(wd, ht, 0.24, 'plaster', { at: at(0), rot: [0, turn, 0], sharp: true, parent: g }));
      // the arch top: a cylinder laid across the wall (local matrices only, so no nested group)
      const along = Math.abs(Math.sin(turn)) > 0.5;
      holes.push(k.cyl(wd / 2, wd / 2, 0.24, 'plaster', { at: [x - (along ? 0.12 : 0), y + ht, z - (along ? 0 : 0.12)], rot: along ? [0, 0, -Math.PI / 2] : [Math.PI / 2, 0, 0], parent: g }));
      k.box(wd, ht + wd / 2, 0.03, turn === 0 && y < 0.2 ? 'wood' : 'woodDark', { at: at(-0.08), rot: [0, turn, 0], sharp: true, parent: g });
    };
    arch(0, 0.12, w / 2, 0, 0.4, 0.55);
    for (const z of [-0.3, 0.3]) arch(w / 2, 0.55, z, Math.PI / 2, 0.18, 0.2);
    arch(0, 0.55, -w / 2, Math.PI, 0.2, 0.22);
    k.carve(body, ...holes);
    // a step and two jars at the door
    k.box(0.6, 0.06, 0.2, 'stoneDark', { at: [0, 0, w / 2 + 0.1], parent: g });
    for (const s of [-1, 1]) k.lathe([[0, 0], [0.07, 0], [0.1, 0.12], [0.05, 0.24], [0.06, 0.27], [0, 0.27]], 'clay', { at: [s * 0.45, 0, w / 2 + 0.12], parent: g });
    return g;
  } },
  { name: 'market-stall', kind: 'structure', footprint: [1.6, 1], light: { range: 4, intensity: 2.5 }, build(k) {
    const g = group();
    const w = 1.5;
    const d = 0.9;
    const p = k.chunk(0.05);
    for (const x of [-w / 2 + p, w / 2 - p]) for (const [z, ht] of [[d / 2 - p, 1.3], [-d / 2 + p, 1.55]]) k.box(p, ht, p, 'woodDark', { at: [x, 0, z], rot: [k.jit(0.03), 0, k.jit(0.03)], parent: g });
    // counter: a cloth-hung front and a plank top with goods
    k.box(w - 0.1, 0.55, 0.45, 'wood', { at: [0, 0, 0.12], parent: g });
    k.box(w - 0.06, 0.4, 0.02, 'cloth', { at: [0, 0.12, 0.36], sharp: true, parent: g });
    k.planks(w - 0.02, 0.5, 'wood', { at: [0, 0.55, 0.12], board: 0.12, parent: g });
    const top = 0.55 + k.chunk(0.04);
    for (const [x, role] of [[-0.5, 'cloth'], [-0.32, 'accent'], [-0.14, 'clothAlt']]) k.cyl(0.07, 0.07, 0.4, role, { at: [x, top + 0.07, 0.08], rot: [Math.PI / 2, 0, 0], parent: g });
    for (const x of [0.15, 0.32]) k.lathe([[0, 0], [0.06, 0], [0.09, 0.1], [0.04, 0.2], [0.05, 0.23], [0, 0.23]], 'clay', { at: [x, top, 0.12], parent: g });
    k.lathe([[0, 0], [0.12, 0], [0.15, 0.08], [0.14, 0.09], [0, 0.04]], 'reed', { at: [0.55, top, 0.12], parent: g });
    for (let i = 0; i < 5; i++) k.cyl(0.035, 0.035, 0.05, i % 2 ? 'glow' : 'accent', { at: [0.55 + k.jit(0.06), top + 0.05, 0.12 + k.jit(0.06)], sides: 6, parent: g });
    // striped awning sloping toward the front, and a scalloped hem
    const awn = group(g, [0, 1.42, 0], [Math.atan(0.25 / d), 0, 0]);
    const n = 7;
    // each stripe sags between the back and front poles, the same curve so they stay side by side
    const L = d + 0.16;
    for (let i = 0; i < n; i++) {
      const stripe = k.box(w / n + 0.002, 0.025, L, i % 2 ? 'clothAlt' : 'cloth', { at: [-w / 2 + (w / n) * (i + 0.5), 0, 0], sharp: true, parent: awn });
      k.deform(stripe, (p) => { p[1] -= 0.06 * (1 - ((2 * p[2]) / L) ** 2); }, { edge: L / 5 });
    }
    for (let i = 0; i < n; i++) k.box(w / n - 0.02, 0.09, 0.02, i % 2 ? 'clothAlt' : 'cloth', { at: [-w / 2 + (w / n) * (i + 0.5), -0.08, (d + 0.16) / 2], sharp: true, parent: awn });
    // a lantern hanging from the front, swinging on its hook
    const hang = group(g, [0.45, 1.28, d / 2 - 0.02]);
    k.cyl(0.006, 0.006, 0.14, 'metal', { at: [0, -0.14, 0], parent: hang });
    k.cone(0.06, 0.05, 'metal', { at: [0, -0.19, 0], sides: 6, parent: hang });
    k.cyl(0.045, 0.04, 0.1, 'glow', { at: [0, -0.29, 0], sides: 6, parent: hang });
    k.cyl(0.05, 0.05, 0.02, 'metal', { at: [0, -0.31, 0], sides: 6, parent: hang });
    k.swing(hang, 0.25, 'x');
    return g;
  } },
  { name: 'well', kind: 'structure', footprint: [1, 1], shape: 'cylinder', build(k) {
    const g = group();
    const ring = k.cyl(0.42, 0.45, 0.5, 'stone', { parent: g });
    k.carve(ring, k.cyl(0.31, 0.31, 0.6, 'stone', { at: [0, 0.05, 0], parent: g }));
    k.torus(0.38, 0.06, 'stoneDark', { at: [0, 0.5, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    k.cyl(0.31, 0.31, 0.02, 'water', { at: [0, 0.18, 0], parent: g });
    // two posts, a beam with a pulley, and a bucket on its rope swinging below
    const p = k.chunk(0.06);
    for (const x of [-0.4, 0.4]) k.box(p, 1.25, p, 'woodDark', { at: [x, 0, 0], rot: [0, 0, k.jit(0.03)], parent: g });
    k.box(0.92, k.chunk(0.06), k.chunk(0.07), 'wood', { at: [0, 1.22, 0], parent: g });
    k.torus(0.07, 0.02, 'woodDark', { at: [0, 1.15, 0], parent: g });
    const hang = group(g, [0.07, 1.15, 0]);
    k.cyl(0.006, 0.006, 0.45, 'reed', { at: [0, -0.45, 0], parent: hang });
    k.lathe([[0, 0], [0.07, 0], [0.09, 0.14], [0.085, 0.14], [0, 0.02]], 'wood', { at: [0, -0.59, 0], parent: hang });
    k.torus(0.08, 0.006, 'metal', { at: [0, -0.48, 0], sides: 8, parent: hang }); // a bucket's handle
    k.swing(hang, 0.12, 'x');
    return g;
  } },
  { name: 'tent', kind: 'structure', footprint: [2, 2], build(k) {
    const g = group();
    const ht = 0.75 + 0.25 * k.style.roofPitch;
    const d = 1.6;
    const outline = [[-0.92, 0], [-0.62, ht * 0.55], [-0.08, ht], [0.08, ht], [0.62, ht * 0.55], [0.92, 0]];
    const body = k.extrude(outline, d, 'cloth', { parent: g });
    // the doorway: a triangle cut into the front, with the dark inside behind it
    const door = k.extrude([[-0.32, 0], [0.32, 0], [0, ht * 0.75]], 0.5, 'cloth', { at: [0, 0, d / 2], parent: g });
    k.carve(body, door);
    k.extrude([[-0.32, 0], [0.32, 0], [0, ht * 0.75]], 0.02, 'woodDark', { at: [0, 0, d / 2 - 0.24], parent: g });
    // pale bands woven across the cloth
    for (const z of [-0.45, 0, 0.4]) k.extrude(outline.map(([x, y]) => [x * 1.015, y * 1.012]), 0.1, 'clothAlt', { at: [0, 0, z], parent: g });
    // a rolled flap over the door, the ridge poles, guy ropes and pegs
    k.cyl(0.04, 0.04, 0.5, 'clothAlt', { at: [0.25, ht * 0.75, d / 2 + 0.02], rot: [0, 0, Math.PI / 2], parent: g });
    for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) k.cyl(k.chunk(0.025), k.chunk(0.025), ht + 0.15, 'woodDark', { at: [0, 0, z + (z > 0 ? 0.04 : -0.04)], parent: g });
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) {
      const len = Math.hypot(0.22, ht * 0.55);
      k.box(0.012, len, 0.012, 'reed', { at: [s * 1.06, 0, z], rot: [0, 0, s * Math.atan2(0.4, ht * 0.55)], sharp: true, parent: g });
      k.cyl(0.015, 0.01, 0.06, 'woodDark', { at: [s * 1.06, 0, z], parent: g });
    }
    k.box(0.7, 0.02, 0.4, 'accent', { at: [0, 0, d / 2 + 0.22], sharp: true, parent: g });
    return g;
  } },
  { name: 'wall', kind: 'structure', footprint: [1, 0.4], build(k) {
    const g = group();
    const d = k.chunk(0.28);
    const h = 0.95 + k.jit(0.05);
    k.box(0.98, h, d, 'mudDark', { sharp: true, parent: g });
    for (const s of [1, -1]) k.stones(0.98, h, 'mud', { alt: 'plaster', course: 0.12, at: [0, 0, (s * d) / 2], rot: [0, s > 0 ? 0 : Math.PI, 0], parent: g });
    k.box(1.02, 0.1, d + 0.08, 'mud', { at: [0, h, 0], parent: g });
    return g;
  } },

  { name: 'palm', kind: 'nature', sway: true, variants: 3, footprint: [1.5, 1.5], shape: 'cylinder', collider: [0.3, 2, 0.3], build(k) {
    // Three forms: tall and gently curved, leaning hard, and a pair of trunks.
    const g = group();
    const form = ['tall', 'lean', 'twin'][k.variant % 3];
    const trunk = (at, yaw, segs, bend, crownSize) => {
      let seg = group(g, at, [0, yaw, 0]);
      const len = 0.24;
      for (let i = 0; i < segs; i++) {
        const r = k.chunk(0.075) * (1 - (i / segs) * 0.35);
        k.cyl(r * 0.82, r, len + 0.01, 'trunk', { parent: seg });
        seg = group(seg, [0, len, 0], [0, 0, bend * (0.6 + i / segs)]);
      }
      // crown: fronds in two drooping pieces, around a knot with a few dates
      k.blob(k.chunk(0.07), 'trunk', { lumpy: 0, parent: seg });
      const n = 7 + Math.floor(k.rand() * 3);
      for (let i = 0; i < n; i++) {
        const arm = group(seg, [0, 0.02, 0], [0, (i / n) * Math.PI * 2 + k.jit(0.2), 0]);
        const inner = group(arm, [0, 0, 0], [0, 0, 0.35 + k.jit(0.15) - (i % 2) * 0.25]);
        const L = 0.36 * crownSize;
        const leaf = (l, wd) => [[0, 0], [l * 0.3, wd], [l, wd * 0.5], [l, -wd * 0.5], [l * 0.3, -wd]];
        const role = i % 2 ? 'foliageDark' : 'foliage';
        k.extrude(leaf(L, 0.09), 0.015, role, { rot: [Math.PI / 2, 0, 0], parent: inner });
        const outer = group(inner, [L, 0, 0], [0, 0, -0.75 + k.jit(0.15)]);
        k.extrude([[0, 0.06], [L * 0.5, 0.05], [L, 0.008], [L, -0.008], [L * 0.5, -0.05], [0, -0.06]], 0.015, role, { rot: [Math.PI / 2, 0, 0], parent: outer });
      }
      const out = k.chunk(0.07) + 0.02; // dates hang outside the knot above them, where they show
      for (let i = 0; i < 4; i++) k.cyl(0.025, 0.025, 0.08, 'clay', { at: [Math.cos(i * 1.7) * out, -0.1, Math.sin(i * 1.7) * out], sides: 6, parent: seg });
    };
    const yaw = k.rand() * Math.PI * 2;
    if (form === 'tall') trunk([0, 0, 0], yaw, 8 + Math.floor(k.rand() * 2), 0.03, 1.15);
    if (form === 'lean') trunk([0, 0, 0], yaw, 7, 0.075, 1); // rooted on the collider, the crown leans off it
    if (form === 'twin') {
      trunk([0.1 * Math.cos(yaw), 0, -0.1 * Math.sin(yaw)], yaw, 7, 0.04, 0.95);
      trunk([-0.1 * Math.cos(yaw), 0, 0.1 * Math.sin(yaw)], yaw + Math.PI, 5, 0.05, 0.8);
    }
    return g;
  } },
  { name: 'reeds', kind: 'nature', sway: true, footprint: [0.8, 0.8], collider: false, build(k) {
    const g = group();
    const n = 9 + Math.floor(k.rand() * 4);
    for (let i = 0; i < n; i++) {
      const a = k.rand() * Math.PI * 2;
      const d = k.rand() * 0.26;
      const h = 0.45 + k.rand() * 0.35;
      const at = [Math.cos(a) * d, 0, Math.sin(a) * d];
      const tilt = [Math.sin(a) * 0.15 + k.jit(0.1), 0, -Math.cos(a) * 0.15 + k.jit(0.1)];
      const stem = group(g, at, tilt);
      k.cone(0.018, h, i % 3 ? 'foliage' : 'reed', { sides: 4, parent: stem });
      if (i % 3 === 0) {
        k.cyl(0.003, 0.003, h + 0.1, 'reed', { parent: stem });
        k.cyl(0.022, 0.022, 0.09, 'woodDark', { at: [0, h - 0.04, 0], sides: 6, parent: stem });
      }
    }
    return g;
  } },
  { name: 'rock', kind: 'nature', variants: 3, footprint: [1, 1], shape: 'hull', build(k) {
    // Three forms: a rounded boulder, two stones grown together, a flat layered ledge. Sunk into the sand.
    const g = group();
    const form = ['boulder', 'pair', 'ledge'][k.variant % 3];
    const s = 0.9 + k.rand() * 0.2;
    const shapes = {
      boulder: [['ellipsoid', [0, 0.05, 0], [0.36 * s, 0.32 * s, 0.3 * s]], ['sphere', [0.12, 0.2, 0.08], 0.2 * s]],
      pair: [['ellipsoid', [-0.12, 0.05, 0], [0.26 * s, 0.34 * s, 0.24]], ['ellipsoid', [0.2, 0, 0.08], [0.2, 0.22 * s, 0.2]]],
      ledge: [['box', [0, 0.04, 0], [0.7 * s, 0.16, 0.5], 0.05], ['box', [-0.08, 0.17, -0.04], [0.45, 0.14, 0.36], 0.05], ['box', [0.06, 0.29, 0.02], [0.26, 0.1, 0.22], 0.04]],
    }[form];
    const rock = k.fuse(shapes, 'stone', { blend: form === 'ledge' ? 0.02 : 0.05, lumpy: 0.03, parent: g, rot: [0, k.rand() * 3, 0] });
    k.carve(rock, k.box(2, 1, 2, 'stone', { at: [0, -1, 0], sharp: true, parent: g }));
    if (k.rand() < 0.7) k.blob(0.07 + k.rand() * 0.04, 'stoneDark', { at: [0.32, 0.04, 0.25], scale: [1.2, 0.6, 1], lumpy: 0.3, parent: g });
    return g;
  } },
  { name: 'dune', kind: 'nature', footprint: [2, 2], build(k) {
    const g = group();
    const dune = k.fuse([
      ['ellipsoid', [-0.2, 0, 0], [0.75, 0.55, 0.6]],
      ['ellipsoid', [0.35, 0, 0.25], [0.55, 0.35, 0.5]],
      ['ellipsoid', [0.1, 0, -0.35], [0.5, 0.22, 0.4]],
    ], 'sand', { blend: 0.25, lumpy: 0.015, parent: g });
    k.carve(dune, k.box(3, 1, 3, 'sand', { at: [0, -1, 0], sharp: true, parent: g }));
    // a dry shrub at its foot
    for (let i = 0; i < 5; i++) k.cone(0.015, 0.14, 'reed', { at: [0.65, 0, -0.45], rot: [0.5 * Math.cos(i * 1.3), 0, 0.5 * Math.sin(i * 1.3)], sides: 4, parent: g });
    return g;
  } },

  { name: 'acacia', kind: 'nature', sway: true, variants: 2, footprint: [1.5, 1.5], shape: 'cylinder', collider: [0.25, 1.2, 0.25], build(k) {
    // a thorn tree: a bare trunk forking into a few long arms, a flat shade of leaves on each
    const g = group();
    const { tips } = k.branch(0.75, k.chunk(0.07), 'trunk', { levels: 2, split: 2, spread: 0.6, shrink: 0.6, lift: 0.05, parent: g });
    k.fuse(tips.map((t) => ['ellipsoid', t.at, [0.22, 0.09, 0.22]]), 'foliage', { blend: 0.08, parent: g });
    return g;
  } },
  { name: 'camel', kind: 'prop', footprint: [0.6, 1.5], build(k) {
    // one sculpted body from neck to tail, slim legs kept as plain shapes so they stay crisp
    const g = group();
    k.fuse([
      ['ellipsoid', [0, 0.92, -0.05], [0.22, 0.25, 0.45]],
      ['sphere', [0, 1.14, -0.08], 0.18],
      ['capsule', [0, 1.02, 0.3], [0, 1.32, 0.52], 0.08],
      ['capsule', [0, 1.33, 0.52], [0, 1.27, 0.7], 0.06],
      ['capsule', [0, 1.0, -0.45], [0, 0.75, -0.5], 0.025],
    ], 'camel', { blend: 0.1, edge: k.style.facets >= 10 ? 0.07 : 0.12, parent: g });
    // legs: a thigh tapering into the shin, a knobbly knee, a broad pad of a foot
    for (const x of [-0.1, 0.1]) for (const z of [0.2, -0.3]) {
      k.cyl(k.chunk(0.022), k.chunk(0.018), 0.38, 'camel', { at: [x, 0.03, z], sides: 8, parent: g });
      k.cyl(k.chunk(0.05), k.chunk(0.024), 0.4, 'camel', { at: [x, 0.4, z], sides: 8, parent: g });
      k.blob(k.chunk(0.028), 'camel', { at: [x, 0.41, z], lumpy: 0, parent: g });
      k.cyl(k.chunk(0.03), k.chunk(0.035), 0.04, 'woodDark', { at: [x, 0, z + 0.01], sides: 8, parent: g });
    }
    for (const s of [-1, 1]) k.cone(0.025, 0.06, 'camel', { at: [s * 0.07, 1.39, 0.52], rot: [0, 0, -s * 0.5], parent: g }); // on the head, not in it
    // a saddle blanket over the hump, tassels, and a halter
    // the blanket: a shell a little larger than the back, cut off below the flanks, the hump poking through
    const blanket = k.fuse([['ellipsoid', [0, 0.98, -0.07], [0.265, 0.3, 0.25]]], 'cloth', { edge: 0.07, parent: g });
    k.carve(blanket, k.box(1, 1, 1, 'cloth', { at: [0, -0.2, 0], sharp: true, parent: g }));
    // tassels hang from the blanket's hem (its width at the cut, y 0.8), where it is wider than the body
    for (const s of [-1, 1]) for (const z of [-0.15, -0.07, 0.01]) {
      const x = 0.265 * Math.sqrt(1 - (0.18 / 0.3) ** 2 - ((z + 0.07) / 0.25) ** 2) - 0.003;
      k.cyl(0.014, 0.014, 0.07, 'accent', { at: [s * x, 0.76, z], sides: 5, parent: g });
    }
    k.torus(0.065, 0.012, 'cloth', { at: [0, 1.3, 0.66], rot: [0.3, 0, 0], parent: g });
    return g;
  } },
  { name: 'crate', kind: 'prop', footprint: [0.5, 0.5], dynamic: true, build(k) {
    const g = group();
    const s = 0.44;
    k.box(s, s, s, 'wood', { parent: g });
    for (const z of [1, -1]) for (const y of [0.06, s - 0.06]) k.box(s + 0.02, 0.06, 0.02, 'woodDark', { at: [0, y - 0.03, z * (s / 2 + 0.005)], sharp: true, parent: g });
    for (const x of [1, -1]) for (const y of [0.06, s - 0.06]) k.box(0.02, 0.06, s + 0.02, 'woodDark', { at: [x * (s / 2 + 0.005), y - 0.03, 0], sharp: true, parent: g });
    k.smooth(k.box(0.22, 0.12, 0.2, 'clothAlt', { at: [0.04, s, 0.02], rot: [0, 0.3, 0], sharp: true, parent: g })); // a soft bundle
    g.rotation.y = k.jit(0.3);
    return g;
  } },
  { name: 'jar', kind: 'prop', footprint: [0.4, 0.4], shape: 'cylinder', dynamic: true, build(k) {
    const g = group();
    const tall = 0.5 + k.jit(0.05);
    k.lathe([[0, 0], [0.09, 0], [0.16, tall * 0.25], [0.17, tall * 0.5], [0.09, tall * 0.85], [0.07, tall * 0.9], [0.09, tall], [0.07, tall], [0, tall * 0.92]], 'clay', { parent: g });
    k.torus(0.168, 0.012, 'accent', { at: [0, tall * 0.5, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    for (const s of [-1, 1]) k.torus(0.05, 0.012, 'clay', { at: [s * 0.13, tall * 0.72, 0], rot: [0, Math.PI / 2, 0], parent: g });
    return g;
  } },
  { name: 'rug', kind: 'prop', footprint: [1, 1.5], collider: false, build(k) {
    const g = group();
    k.box(0.9, 0.015, 1.36, 'cloth', { sharp: true, parent: g });
    for (const s of [-1, 1]) {
      k.box(0.07, 0.02, 1.36, 'accent', { at: [s * 0.38, 0, 0], sharp: true, parent: g });
      k.box(0.9, 0.02, 0.07, 'accent', { at: [0, 0, s * 0.62], sharp: true, parent: g });
      for (let i = 0; i < 9; i++) k.box(0.02, 0.008, 0.06, 'clothAlt', { at: [-0.4 + i * 0.1, 0, s * 0.71], sharp: true, parent: g });
    }
    for (const [z, r] of [[0, 0.2], [0.36, 0.09], [-0.36, 0.09]]) k.box(r, 0.02, r, 'clothAlt', { at: [0, 0.001, z], rot: [0, Math.PI / 4, 0], sharp: true, parent: g });
    k.box(0.08, 0.024, 0.08, 'accent', { at: [0, 0.001, 0], rot: [0, Math.PI / 4, 0], sharp: true, parent: g });
    return g;
  } },
  { name: 'reed-boat', kind: 'prop', footprint: [0.6, 1.6], base: -0.15, build(k) {
    // a bundle of reeds tied into a crescent, bow (+z) and stern curling up
    const g = group();
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 4 - 1;
      pts.push([0, 0.15 + 0.32 * t ** 4, t * 0.68]);
    }
    const parts = [];
    for (let i = 0; i < 8; i++) parts.push(['capsule', pts[i], pts[i + 1], 0.16 - Math.abs(i - 3.5) * 0.025]);
    const hull = k.fuse(parts, 'reed', { blend: 0.06, edge: k.style.facets >= 10 ? 0.07 : 0.12, parent: g });
    k.carve(hull, k.blob(0.42, 'reed', { at: [0, 0.3, 0], scale: [0.28, 0.3, 1], lumpy: 0, parent: g }));
    for (const z of [-0.45, -0.15, 0.15, 0.45]) {
      const y = 0.15 + 0.32 * (z / 0.68) ** 4;
      k.torus(0.15 - Math.abs(z) * 0.07, 0.012, 'woodDark', { at: [0, y, z], sides: 12, parent: g }); // bindings: half hidden in the reeds
    }
    k.box(0.04, 0.025, 0.7, 'wood', { at: [0.08, 0.22, -0.05], rot: [0, 0.12, 0.3], sharp: true, parent: g });
    return g;
  } },
  { name: 'lily-pads', kind: 'nature', footprint: [0.8, 0.8], base: -0.07, collider: false, build(k) {
    const g = group();
    const n = 2 + Math.floor(k.rand() * 2);
    for (let i = 0; i < n; i++) {
      const r = i ? 0.1 + k.rand() * 0.04 : 0.16;
      const a = (i / n) * Math.PI * 2 + k.rand();
      const d = i ? 0.22 : 0;
      const pad = [];
      for (let j = 0; j <= 12; j++) {
        const t = 0.35 + (j / 12) * (Math.PI * 2 - 0.7);
        pad.push([Math.cos(t) * r, Math.sin(t) * r]);
      }
      pad.push([0, 0]);
      k.extrude(pad, 0.02, 'lily', { at: [Math.cos(a) * d, 0.01, Math.sin(a) * d], rot: [Math.PI / 2, 0, k.rand() * 6], parent: g });
    }
    // one flower on the big pad
    for (let i = 0; i < 6; i++) k.cone(0.03, 0.07, 'flower', { at: [0, 0.02, 0], rot: [0.6 * Math.cos(i), 0, 0.6 * Math.sin(i)], sides: 4, parent: g });
    k.cyl(0.015, 0.015, 0.05, 'glow', { at: [0, 0.02, 0], sides: 6, parent: g });
    return g;
  } },
];

/** A 10×10 showcase: the pond on the left, houses along the back, the market square on the right. */
export function layout(place) {
  const pond = new Set();
  for (let x = 1; x <= 4; x++) for (let z = 5; z <= 8; z++) pond.add(`${x},${z}`);
  for (const c of ['2,4', '3,4', '5,6', '5,7']) pond.add(c);
  const isWater = (x, z) => pond.has(`${x},${z}`);
  const plaza = (x, z) => x >= 6 && x <= 9 && z >= 3 && z <= 6;
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(isWater, x, z);
      if (shore) place(shore[0], [x, z], shore[1]);
      else place(plaza(x, z) ? 'tile-paving' : 'tile-sand', [x, z]);
    }

  place('house-dome', [1.5, 1.5]);
  place('house', [4.5, 1.5]);
  place('house', [7.5, 1.2]);
  place('house', [8.5, 8.3], -Math.PI / 2);
  for (const z of [3, 4, 5]) place('wall', [9.8, z], Math.PI / 2);
  place('wall', [0.2, 3.5], Math.PI / 2);
  place('market-stall', [7.5, 3.6]);
  place('well', [6.5, 5.8]);
  place('rug', [8.4, 5.4], 0.2);
  place('tent', [5.7, 8.7]);
  place('camel', [3.7, 3.3], Math.PI / 2);
  place('crate', [6.2, 3.3]);
  place('crate', [6.3, 3.8]);
  place('jar', [8.9, 3.3]);
  place('jar', [9.2, 3.6]);
  place('jar', [3.1, 2.6]);
  place('dune', [0.8, 9.1]);
  place('dune', [9.1, 0.4], 1.2);
  for (const p of [[0.4, 4.6], [5.6, 5.0], [0.5, 7.2], [4.6, 9.2], [2.6, 9.3], [6, 4.6]]) place('palm', p);
  for (const p of [[1.2, 4.3], [4.8, 4.4], [5.8, 7.3], [0.7, 6.2]]) place('reeds', p);
  for (const p of [[1.9, 3.0], [0.4, 8.2], [9.3, 9.4]]) place('rock', p);
  place('acacia', [6.0, 2.5]);
  place('reed-boat', [2.6, 6.6], 0.5);
  for (const p of [[3.8, 7.6], [1.6, 5.6], [4.6, 6.4]]) place('lily-pads', p);
}
