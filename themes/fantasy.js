// Theme: fantasy. A wizard's tower by an enchanted glade: a crooked-hatted stone tower, timber
// cottages, a mushroom house, a moon well, an old elven arch, elder trees, giant mushrooms,
// glowing crystals, braziers and a bubbling cauldron, by a lily pond. Every size and colour comes
// from the style kit. Front is +z, metres on a 1 m grid, origin at the base centre.
import * as THREE from 'three';
import { shoreAt } from '../src/kit.js';

const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  parent?.add(g);
  return g;
};

/** An arched opening's outline (xy, base at y = 0): windows, doors, their cutters and panes. */
const arch = (w, h) => {
  const pts = [[w / 2, 0], [w / 2, h - w / 2]];
  for (let i = 1; i < 6; i++) pts.push([(w / 2) * Math.cos((i / 6) * Math.PI), h - w / 2 + (w / 2) * Math.sin((i / 6) * Math.PI)]);
  return [...pts, [-w / 2, h - w / 2], [-w / 2, 0]];
};

/** A crystal shard: a six-sided prism with a pointed tip, as a convex hull (~30 triangles). */
function shard(k, g, { r, h, at, tilt, role }) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pts.push([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 0.9, h * 0.75, Math.sin(a) * r * 0.9]);
  }
  pts.push([k.jit(r * 0.3), h, k.jit(r * 0.3)]);
  // the base sinks a little into what it grows from, so a leaning shard never floats
  return k.hull(pts, role, { at, rot: tilt, parent: g });
}

/** A mushroom: a bulging stem and a domed cap with pale spots, base at `at`. */
function mushroom(k, g, { h, r, at = [0, 0, 0], spots = 5, role = 'cap' }) {
  const s = r * 0.32;
  k.lathe([[0, 0], [s * 1.25, 0], [s * 1.1, h * 0.3], [s * 0.85, h * 0.8], [s * 0.8, h + 0.02], [0, h + 0.02]], 'stem', { at, parent: g });
  // listed from the axis below up to the crown: a lathe's faces point out only in that order
  const cap = [[0, h - 0.01], [s, h - 0.01], [r * 0.92, h - r * 0.05], [r, h + r * 0.05], [r * 0.85, h + r * 0.35], [r * 0.5, h + r * 0.66], [0, h + r * 0.75]];
  k.lathe(cap, role, { at, parent: g });
  for (let i = 0; i < spots; i++) {
    // on the dome between its crown and its brim, sunk halfway into it
    const a = (i / spots) * Math.PI * 2 + k.rand();
    const t = 0.25 + k.rand() * 0.5;
    const rr = r * (0.5 + 0.38 * t) * 0.97;
    const y = h + r * (0.66 - 0.36 * t);
    k.blob(r * 0.09, 'capDot', { at: [at[0] + Math.cos(a) * rr, at[1] + y, at[2] + Math.sin(a) * rr], scale: [1, 0.6, 1], detail: r < 0.3 ? 0 : 1, lumpy: 0, parent: g }); // small spots: 20 triangles read round enough
  }
}

const pondBank = { land: 'grass', bed: 'bed', water: 'water' };

export const ASSETS = [
  // ── tiles ───────────────────────────────────────────────────────────────
  { name: 'tile-grass', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'grass');
    const tufts = 2 + Math.floor(k.rand() * 3);
    for (let i = 0; i < tufts; i++) k.tuft(i % 2 ? 'grassDark' : 'moss', { at: [k.inside(), 0, k.inside()], h: 0.1 + k.rand() * 0.06, parent: g });
    if (k.rand() < 0.6) for (let i = 0; i < 3; i++) k.cyl(0.02, 0.02, 0.035, 'flower', { at: [k.inside(0.35), 0, k.inside(0.35)], sides: 5, parent: g });
    return g;
  } },
  { name: 'tile-path', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    // old flagstones in the earth: each a slab from a few scattered points
    const g = group();
    k.slab(g, 'dirt');
    for (const [cx, cz] of [[-0.22, -0.22], [0.22, -0.2], [-0.2, 0.22], [0.23, 0.24]]) {
      if (k.rand() < 0.2) continue; // a stone missing here and there
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + k.jit(0.3);
        const r = 0.15 + k.rand() * 0.05;
        return [Math.cos(a) * r, Math.sin(a) * r];
      });
      k.extrude(pts, 0.03, k.rand() < 0.3 ? 'stoneDark' : 'stone', { hull: true, at: [cx, 0, cz], rot: [-Math.PI / 2, 0, 0], parent: g });
    }
    return g;
  } },
  { name: 'tile-glade', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    // the enchanted glade: soft moss and a fairy ring of tiny toadstools (an arc of one, half of another)
    const g = group();
    k.slab(g, 'moss');
    const c = [k.inside(0.1), k.inside(0.1)];
    const n = 7;
    const from = k.rand() * Math.PI * 2;
    const span = k.variant ? Math.PI : Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * span;
      const at = [c[0] + Math.cos(a) * 0.3, 0, c[1] + Math.sin(a) * 0.3];
      const h = 0.04 + k.rand() * 0.03;
      k.cyl(0.012, 0.016, h, 'capDot', { at, sides: 5, parent: g });
      k.cone(0.035, 0.03, 'cap', { at: [at[0], h - 0.005, at[2]], sides: 6, parent: g });
    }
    k.tuft('grassDark', { at: [k.inside(0.2), 0, k.inside(0.2)], h: 0.1, parent: g });
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 4, footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'bed', water: 'water' });
    return g;
  } },
  // shore tiles: picked and turned by shoreAt(isWater, x, z) in the layout
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, pondBank);
      return g;
    },
  })),

  // ── structures ──────────────────────────────────────────────────────────
  { name: 'wizard-tower', kind: 'structure', footprint: [2, 2], shape: 'cylinder', build(k) {
    // a tapering stone tower, arched door and windows cut into it, under a tall hat bent at the tip
    const g = group();
    const H = 2.3;
    const [rb, rt] = [0.7, 0.6];
    const r = (y) => rb + ((rt - rb) * (y - 0.15)) / H;
    k.cyl(rb + 0.12, rb + 0.16, 0.15, 'stoneDark', { parent: g });
    const body = k.cyl(rt, rb, H, 'stone', { at: [0, 0.15, 0], parent: g });
    // openings: [angle round from the front, height, width, tall]
    const holes = [[0, 0.15, 0.4, 0.75], [0.5, 1.05, 0.18, 0.34], [-0.9, 1.6, 0.18, 0.34], [Math.PI - 0.3, 1.25, 0.18, 0.34], [Math.PI / 2 + 0.6, 1.9, 0.18, 0.34]];
    const cutters = [];
    for (const [a, y, w, h] of holes) {
      const rr = r(y + h / 2);
      const o = (d) => ({ at: [Math.sin(a) * (rr + d), y, Math.cos(a) * (rr + d)], rot: [0, a, 0], parent: g });
      cutters.push(k.extrude(arch(w, h), 0.4, 'stone', o(0)));
      // a door of planks, or a glowing pane, set back in the opening
      k.extrude(arch(w, h), 0.04, a === 0 ? 'woodDark' : 'glow', o(-0.09));
    }
    k.carve(body, ...cutters);
    k.box(0.5, 0.06, 0.24, 'stoneDark', { at: [0, 0, rb + 0.12], parent: g }); // the doorstep
    k.box(0.04, 0.04, 0.04, 'gold', { at: [0.1, 0.5, rb - 0.06], sharp: true, parent: g }); // its ring
    for (const y of [0.9, 1.75]) k.torus(r(y) + 0.01, 0.03, 'stoneDark', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    // the brim the hat sits on, and the hat: a cone bent over toward the back-right as it rises
    const top = 0.15 + H;
    k.cyl(rt + 0.2, rt + 0.06, 0.14, 'stoneDark', { at: [0, top, 0], parent: g });
    const hat = 1.25 * k.style.roofPitch;
    const bend = 0.45;
    const roof = k.cone(rt + 0.24, hat, 'spire', { at: [0, top + 0.14, 0], parent: g });
    k.deform(roof, (p) => {
      const t = Math.max(0, (p[1] - top - 0.14) / hat);
      p[0] += bend * t ** 2.5;
      p[2] -= bend * 0.4 * t ** 2.5;
    }, { edge: hat / 5 });
    // a star of gold on the tip, sunk into it
    k.blob(0.07, 'gold', { at: [bend, top + 0.14 + hat - 0.03, -bend * 0.4], detail: 1, lumpy: 0, parent: g });
    // a band of the hat's ribbon just over the brim, and a crystal on the side of the door
    const R0 = rt + 0.24;
    k.cyl(R0 * (1 - 0.26 / hat) + 0.03, R0 * (1 - 0.12 / hat) + 0.03, 0.14, 'cloth', { at: [0, top + 0.26, 0], parent: g });
    shard(k, g, { r: 0.07, h: 0.32, at: [0.45, 0.12, 0.62], tilt: [0.25, 0, -0.2], role: 'crystal' });
    shard(k, g, { r: 0.05, h: 0.2, at: [0.58, 0.12, 0.5], tilt: [0.1, 0, -0.45], role: 'glow' });
    return g;
  } },
  { name: 'cottage', kind: 'structure', variants: 3, footprint: [2, 2], build(k) {
    // a half-timbered cottage under a steep shingled roof, gable to the front; per seed its size,
    // door, chimney side, side windows and a flower box
    const g = group();
    const w = 1.25 + k.rand() * 0.35;
    const d = 1.2 + k.rand() * 0.35;
    const h = 0.85 + k.rand() * 0.3;
    k.box(w + 0.1, 0.15, d + 0.1, 'stoneDark', { parent: g });
    const body = k.box(w, h, d, 'plaster', { at: [0, 0.15, 0], parent: g });
    const top = 0.15 + h;
    // openings first, carved, then the timbers over the wall
    const door = [-0.25, 0, 0.25][Math.floor(k.rand() * 3)] * (w / 1.4);
    const holes = [k.extrude(arch(0.32, 0.62), 0.3, 'plaster', { at: [door, 0.15, d / 2], parent: g })];
    k.extrude(arch(0.32, 0.62), 0.04, 'woodDark', { at: [door, 0.15, d / 2 - 0.07], parent: g });
    const windows = [];
    for (const x of [-w / 2 + 0.28, w / 2 - 0.28]) if (Math.abs(x - door) > 0.36) windows.push([x, 0.55, d / 2, 0]);
    const side = k.rand() < 0.5 ? 1 : -1;
    for (const z of k.rand() < 0.5 ? [0] : [-d / 4, d / 4]) windows.push([side * w / 2, 0.55, z, side * Math.PI / 2]);
    windows.push([-side * w / 2, 0.55, 0, -side * Math.PI / 2]);
    for (const [x, y, z, turn] of windows) {
      const o = (dz) => ({ at: [x + Math.sin(turn) * dz, 0.15 + y - 0.2, z + Math.cos(turn) * dz], rot: [0, turn, 0], parent: g });
      holes.push(k.extrude(arch(0.24, 0.3), 0.24, 'plaster', o(0)));
      k.extrude(arch(0.24, 0.3), 0.02, 'glow', o(-0.07));
      k.box(0.3, 0.04, 0.06, 'woodDark', { ...o(0.02), sharp: true });
    }
    k.carve(body, ...holes);
    // timbers: corner posts, a beam round the top, braces on the front either side of the door
    const t = k.chunk(0.06);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(t, h, t, 'woodDark', { at: [sx * (w / 2 - t / 2 + 0.01), 0.15, sz * (d / 2 - t / 2 + 0.01)], sharp: true, parent: g });
    for (const sz of [-1, 1]) k.box(w + 0.02, t, t, 'woodDark', { at: [0, top - t, sz * (d / 2 - t / 2 + 0.01)], sharp: true, parent: g });
    for (const sx of [-1, 1]) k.box(t, t, d + 0.02, 'woodDark', { at: [sx * (w / 2 - t / 2 + 0.01), top - t, 0], sharp: true, parent: g });
    // the roof: gable outline along z, shingles on both slopes, a ridge on top
    const pitch = k.style.roofPitch * 1.15;
    const half = w / 2 + 0.16;
    k.extrude([[-half, 0], [half, 0], [0, half * pitch]], d + 0.24, 'roof', { at: [0, top, 0], parent: g });
    const slope = Math.atan(pitch);
    for (const s of [1, -1]) {
      const sl = group(g, [0, top + half * pitch, 0], [0, (s * Math.PI) / 2, 0]);
      k.shingles(d + 0.24, half * Math.hypot(1, pitch), 'roof', { rot: [slope, 0, 0], parent: sl });
    }
    k.box(0.09, 0.07, d + 0.28, 'woodDark', { at: [0, top + half * pitch - 0.03, 0], parent: g });
    if (k.rand() < 0.6) {
      // a flower box under a front window
      const wx = windows.find(([, , , turn]) => turn === 0);
      if (wx) {
        k.box(0.32, 0.08, 0.1, 'wood', { at: [wx[0], 0.15 + wx[1] - 0.3, d / 2 + 0.05], sharp: true, parent: g });
        for (let i = 0; i < 4; i++) k.blob(0.04, i % 2 ? 'flower' : 'leaf', { at: [wx[0] - 0.12 + i * 0.08, 0.15 + wx[1] - 0.2, d / 2 + 0.05], detail: 1, parent: g });
      }
    }
    // chimney through the back of a slope; smoke last so its draws move nothing above
    const cx = (k.rand() < 0.5 ? -1 : 1) * half * 0.45;
    const roofAt = top + (half - Math.abs(cx)) * pitch;
    const ch = [cx, top, -d / 4];
    k.box(0.22, roofAt - top + 0.45, 0.22, 'stoneDark', { at: ch, parent: g });
    k.smoke('smoke', { at: [cx, roofAt + 0.45, -d / 4], parent: g });
    return g;
  } },
  { name: 'mushroom-house', kind: 'structure', variants: 2, footprint: [2, 2], build(k) {
    // a house grown from a giant toadstool: a door and round windows in the stem, a crooked stove
    // pipe through the cap (first seed) or a little toadstool annex grown at its side (second)
    const g = group();
    const H = 1.05 + k.rand() * 0.25;
    const R = 0.9;
    const s = R * 0.62;
    const stem = k.lathe([[0, 0], [s * 1.12, 0], [s * 1.08, 0.12], [s, H * 0.5], [s * 0.86, H + 0.03], [0, H + 0.03]], 'stem', { parent: g });
    const cutters = [k.extrude(arch(0.34, 0.6), 0.5, 'stem', { at: [0, 0.02, s], parent: g })];
    k.extrude(arch(0.34, 0.6), 0.04, 'woodDark', { at: [0, 0.02, s - 0.12], parent: g });
    for (const [a, y] of [[0.95, 0.55], [-1.1, 0.75], [Math.PI - 0.4, 0.6]]) {
      const rr = s * 0.98;
      // a round window: a cylinder facing out from the stem cuts it, a pane set back in it, a frame
      const out = group(g, [0, y, 0], [0, a, 0]);
      // the cutter in the stem's own group (k.carve needs both in one parent), turned to point out at a
      cutters.push(k.cyl(0.11, 0.11, 0.4, 'stem', { at: [Math.sin(a) * (rr - 0.2), y, Math.cos(a) * (rr - 0.2)], rot: [0, a - Math.PI / 2, -Math.PI / 2], sides: 8, parent: g }));
      k.cyl(0.11, 0.11, 0.02, 'glow', { at: [0, 0, rr - 0.1], rot: [Math.PI / 2, 0, 0], sides: 8, parent: out });
      k.torus(0.12, 0.022, 'woodDark', { at: [0, 0, rr - 0.02], sides: 10, parent: out });
    }
    k.carve(stem, ...cutters);
    // the cap, spotted
    const cap = [[0, H], [s * 0.9, H], [R * 0.93, H - R * 0.06], [R, H + R * 0.06], [R * 0.85, H + R * 0.38], [R * 0.5, H + R * 0.7], [0, H + R * 0.8]];
    k.lathe(cap, 'cap', { parent: g });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + k.rand() * 0.5;
      const t = 0.15 + k.rand() * 0.6;
      const rr = R * (0.5 + 0.35 * t) * 0.97;
      k.blob(0.07 + k.rand() * 0.03, 'capDot', { at: [Math.cos(a) * rr, H + R * (0.7 - 0.32 * t), Math.sin(a) * rr], scale: [1, 0.55, 1], detail: 1, lumpy: 0, parent: g });
    }
    // stepping stones to the door
    for (const [x, z] of [[0.05, s + 0.2], [-0.08, s + 0.45]]) k.cyl(0.13, 0.14, 0.04, 'stone', { at: [x, 0, z], scale: [1.2, 1, 1], sides: 7, parent: g });
    if (k.variant % 2 === 0) {
      // a crooked stove pipe out of the back of the cap, smoking
      const pipe = group(g, [-0.3, H + R * 0.45, -0.35], [-0.2, 0, 0.15]);
      k.cyl(0.06, 0.06, 0.55, 'metal', { sides: 8, parent: pipe });
      k.cyl(0.09, 0.08, 0.06, 'metal', { at: [0, 0.55, 0], sides: 8, parent: pipe });
      pipe.updateMatrixWorld();
      const tip = new THREE.Vector3(0, 0.62, 0).applyMatrix4(pipe.matrix);
      k.smoke('smoke', { at: tip.toArray(), parent: g });
    } else {
      // a small toadstool annex grown against its side
      mushroom(k, g, { h: 0.45, r: 0.36, at: [0.72, 0, -0.35], spots: 4 });
    }
    return g;
  } },
  { name: 'moon-well', kind: 'structure', footprint: [1.5, 1.5], shape: 'cylinder', build(k) {
    // a round stone well brimming with glowing water, under an arch of stone with a crystal hung in it
    const g = group();
    const ring = k.cyl(0.52, 0.56, 0.48, 'stone', { parent: g });
    k.carve(ring, k.cyl(0.4, 0.4, 0.5, 'stone', { at: [0, 0.1, 0], parent: g }));
    k.cyl(0.405, 0.405, 0.02, 'glow', { at: [0, 0.36, 0], parent: g });
    k.torus(0.48, 0.05, 'stoneDark', { at: [0, 0.48, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    // two posts and an arch over the well, across x
    const p = k.chunk(0.1);
    for (const s of [-1, 1]) k.box(p, 1.15, p, 'stone', { at: [s * 0.6, 0, 0], parent: g });
    k.lathe([[0.6 - p / 2, -p / 2], [0.6 + p / 2, -p / 2], [0.6 + p / 2, p / 2], [0.6 - p / 2, p / 2]], 'stone', { turn: 180, at: [0, 1.15, 0], rot: [Math.PI / 2, 0, 0], parent: g });
    // the crystal hangs on a chain from the arch's crown and turns slowly
    const hang = group(g, [0, 1.75 - p / 2, 0]);
    k.cyl(0.008, 0.008, 0.2, 'metal', { at: [0, -0.2, 0], sides: 4, parent: hang });
    k.hull([[0, -0.2, 0], [0.07, -0.3, 0], [0, -0.3, 0.07], [-0.07, -0.3, 0], [0, -0.3, -0.07], [0, -0.48, 0]], 'glow', { parent: hang });
    k.swing(hang, 0.25, 'z');
    // ivy on the arch
    for (let i = 0; i < 4; i++) {
      const a = 0.4 + (i / 3) * (Math.PI - 0.8);
      k.blob(0.07 + k.rand() * 0.03, i % 2 ? 'leaf' : 'leafDark', { at: [Math.cos(a) * (0.6 + p / 2), 1.15 + Math.sin(a) * (0.6 + p / 2), 0], detail: 1, parent: g });
    }
    return g;
  } },
  // walked through between the pillars: a box for each pillar only
  { name: 'elven-arch', kind: 'structure', footprint: [1.8, 0.5], collider: [-1, 1].map((s) => ({ shape: 'cylinder', size: [0.34, 1.7, 0.34], at: [s * 0.7, 0.85, 0] })), build(k) {
    // an old gateway: two slender pillars and a pointed arch, a crystal set in its keystone
    const g = group();
    const p = k.chunk(0.24);
    for (const s of [-1, 1]) {
      k.box(p + 0.08, 0.14, p + 0.08, 'stoneDark', { at: [s * 0.7, 0, 0], parent: g });
      k.extrude([[-p / 2, 0], [p / 2, 0], [p / 2 - 0.02, 1.4], [-p / 2 + 0.02, 1.4]], p, 'stone', { at: [s * 0.7, 0.14, 0], parent: g });
      k.box(p + 0.06, 0.1, p + 0.06, 'stoneDark', { at: [s * 0.7, 1.52, 0], parent: g });
    }
    // a pointed arch springing from the capitals: each side an arc centred past the other side, as
    // one outline (outer curve up and over, inner curve back) so the opening needs no hole
    const lancet = (hw) => {
      const R = 1.3 * hw;
      const end = Math.acos((R - hw) / R);
      return Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6) * end;
        return [R - hw - R * Math.cos(a), R * Math.sin(a)];
      });
    };
    const side = (pts) => [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    const outer = side(lancet(0.7 + p / 2));
    const inner = side(lancet(0.7 - p / 2)).reverse();
    k.extrude([...outer, ...inner], p * 0.9, 'stone', { at: [0, 1.62, 0], parent: g });
    const top = 1.62 + Math.max(...outer.map(([, y]) => y));
    shard(k, g, { r: 0.07, h: 0.28, at: [0, top - 0.14, p * 0.3], tilt: [0, 0, 0], role: 'crystal' });
    // ivy along the left of the arch
    for (const [x, y] of lancet(0.7 + p / 2).slice(1, 6)) k.blob(0.07 + k.rand() * 0.04, k.rand() < 0.5 ? 'leaf' : 'leafDark', { at: [x + 0.03, 1.62 + y - 0.03, p * 0.4], detail: 1, parent: g });
    return g;
  } },

  // ── nature ──────────────────────────────────────────────────────────────
  { name: 'elder-tree', kind: 'nature', sway: true, variants: 2, footprint: [1.5, 1.5], shape: 'cylinder', collider: [0.3, 1.5, 0.3], build(k) {
    // an old elder: a gnarled trunk forking into boughs, a clump of leaves on every twig, blossoms
    const g = group();
    const { tips } = k.branch(0.62 + k.rand() * 0.15, k.chunk(0.1), 'woodDark', { ...(k.variant % 2 ? { levels: 1, split: 4, shrink: 0.8, lift: 0.2 } : { levels: 2, split: 2, shrink: 0.7, lift: 0.05 }), spread: 0.85, wobble: 0.3, parent: g });
    const clumps = tips.map((t) => ['sphere', t.at, 0.27 + k.rand() * 0.06]);
    // and one in the middle over the fork, so the crown reads as one mass rather than balls on sticks
    const mid = [0, 2].map((i) => tips.reduce((sum, t) => sum + t.at[i], 0) / tips.length);
    clumps.push(['sphere', [mid[0], Math.max(...tips.map((t) => t.at[1])) - 0.05, mid[1]], 0.32]);
    // coarser than the default: trees are what a level repeats most
    k.fuse(clumps, 'leaf', { blend: 0.13, edge: 1 / (0.6 * k.style.facets), parent: g });
    for (const [, at, r] of clumps.slice(0, 4)) k.blob(0.05, 'flower', { at: [at[0], at[1] + r * 0.9, at[2]], detail: 0, lumpy: 0, parent: g });
    return g;
  } },
  { name: 'giant-mushroom', kind: 'nature', variants: 3, footprint: [1, 1], build(k) {
    // one tall toadstool, a pair, or a cluster of three small ones
    const g = group();
    const form = k.variant % 3;
    if (form === 0) mushroom(k, g, { h: 0.7 + k.rand() * 0.2, r: 0.42 });
    else if (form === 1) {
      mushroom(k, g, { h: 0.6 + k.rand() * 0.15, r: 0.34, at: [-0.13, 0, -0.08] });
      mushroom(k, g, { h: 0.3, r: 0.22, at: [0.24, 0, 0.2], spots: 3 });
    } else for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + k.rand();
      mushroom(k, g, { h: 0.2 + k.rand() * 0.15, r: 0.15 + k.rand() * 0.05, at: [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24], spots: 3, role: i ? 'cap' : 'capAlt' });
    }
    return g;
  } },
  { name: 'crystal-cluster', kind: 'nature', variants: 2, footprint: [0.6, 0.6], build(k) {
    // shards of crystal out of a rock, the biggest glowing at its heart
    const g = group();
    // a low mound of rock: a ring of points on the ground, a few higher toward the middle
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + k.jit(0.3);
      const r = (i % 2 ? 0.13 : 0.26) * (0.85 + k.rand() * 0.3);
      return [Math.cos(a) * r, i % 2 ? 0.12 + k.rand() * 0.08 : 0, Math.sin(a) * r * 0.85];
    });
    k.hull(pts, 'stoneDark', { parent: g });
    const n = 3 + Math.floor(k.rand() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k.rand();
      const d = i ? 0.1 + k.rand() * 0.06 : 0;
      const lean = i ? 0.35 + k.rand() * 0.25 : k.jit(0.1);
      shard(k, g, { r: i ? 0.06 + k.rand() * 0.03 : 0.11, h: i ? 0.3 + k.rand() * 0.2 : 0.6 + k.rand() * 0.15, at: [Math.cos(a) * d, 0.12, -Math.sin(a) * d], tilt: [Math.sin(a) * lean, 0, Math.cos(a) * lean], role: 'crystal' });
    }
    // the light at its heart: short shards in 'glow' (the only emissive role) at the foot of the tall ones
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      shard(k, g, { r: 0.04, h: 0.14 + k.rand() * 0.06, at: [Math.cos(a) * 0.17, 0.08, -Math.sin(a) * 0.17], tilt: [Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], role: 'glow' });
    }
    return g;
  } },
  { name: 'rock', kind: 'nature', variants: 2, footprint: [0.6, 0.6], shape: 'hull', build(k) {
    // a mossy boulder, or a boulder and a smaller one: faceted stones from scattered points
    const g = group();
    const n = 1 + Math.floor(k.rand() * 2);
    for (let i = 0; i < n; i++) {
      const R = i ? 0.15 : 0.3 + k.rand() * 0.06;
      const c = i ? [0.28, 0, 0.18] : [0, 0, 0];
      const pts = Array.from({ length: 11 }, () => {
        const v = new THREE.Vector3(k.rand() - 0.5, k.rand() * 0.9, k.rand() - 0.5).normalize().multiplyScalar(R * (0.8 + k.rand() * 0.4));
        return [c[0] + v.x, c[1] + v.y * 0.8, c[2] + v.z];
      });
      pts.push([c[0], 0, c[2]], [c[0] + R * 0.8, 0, c[2]], [c[0] - R * 0.8, 0, c[2]], [c[0], 0, c[2] + R * 0.8], [c[0], 0, c[2] - R * 0.8]);
      k.hull(pts, i ? 'stoneDark' : 'stone', { parent: g });
      if (!i) k.blob(R * 0.6, 'moss', { at: [0, R * 0.72, 0], scale: [1.1, 0.35, 1], detail: 1, parent: g });
    }
    return g;
  } },
  { name: 'lily-pads', kind: 'nature', footprint: [0.8, 0.8], base: -0.07, collider: false, build(k) {
    // round pads with a notch, one with a flower
    const g = group();
    for (let i = 0; i < 3; i++) {
      const r = 0.1 + k.rand() * 0.06;
      const notch = k.rand() * Math.PI * 2;
      const pts = [[0, 0]];
      for (let j = 1; j < 12; j++) {
        const a = notch + (j / 12) * Math.PI * 2;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      const at = [[-0.15, 0, -0.1], [0.17, 0, -0.05], [0, 0, 0.18]][i];
      k.extrude(pts, 0.02, i % 2 ? 'leafDark' : 'leaf', { at: [at[0], 0.01, at[2]], rot: [-Math.PI / 2, 0, 0], parent: g });
      if (i === 0) k.cone(0.06, 0.07, 'flower', { at: [at[0], 0.02, at[2]], sides: 6, parent: g });
    }
    return g;
  } },

  // ── props ───────────────────────────────────────────────────────────────
  { name: 'brazier', kind: 'prop', footprint: [0.5, 0.5], light: true, build(k) {
    // a stone pedestal with an iron bowl of fire
    const g = group();
    k.lathe([[0, 0], [0.19, 0], [0.19, 0.07], [0.11, 0.12], [0.08, 0.5], [0.14, 0.56], [0, 0.56]], 'stone', { parent: g });
    k.lathe([[0, 0.54], [0.1, 0.54], [0.21, 0.66], [0.22, 0.7], [0.19, 0.7], [0, 0.66]], 'metal', { parent: g });
    k.cyl(0.17, 0.17, 0.02, 'ash', { at: [0, 0.665, 0], parent: g });
    k.flame(0.12, 0.34, 'flame', { at: [0, 0.67, 0], parent: g });
    return g;
  } },
  { name: 'cauldron', kind: 'prop', footprint: [0.8, 0.8], shape: 'cylinder', collider: [0.6, 0.6, 0.6], light: true, build(k) {
    // a pot on three legs over a small fire, a potion simmering in it, coloured steam rising
    const g = group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      k.cyl(0.02, 0.025, 0.22, 'metal', { at: [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], rot: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25], sides: 5, parent: g });
    }
    k.lathe([[0, 0.14], [0.14, 0.15], [0.27, 0.27], [0.3, 0.4], [0.26, 0.52], [0.28, 0.55], [0.24, 0.55], [0, 0.5]], 'metal', { parent: g });
    k.cyl(0.25, 0.25, 0.02, 'potion', { at: [0, 0.51, 0], parent: g });
    for (let i = 0; i < 3; i++) k.blob(0.03, 'potion', { at: [k.jit(0.12), 0.525, k.jit(0.12)], detail: 1, lumpy: 0, parent: g });
    // firewood under the pot, crossed, and the flame between the legs
    for (let i = 0; i < 3; i++) k.cyl(0.025, 0.025, 0.36, 'woodDark', { at: [-0.18, 0.025, 0], rot: [0, 0, -Math.PI / 2], sides: 5, parent: group(g, [0, 0, 0], [0, (i / 3) * Math.PI, 0]) });
    k.flame(0.09, 0.14, 'flame', { at: [0, 0.03, 0], tongues: 3, parent: g });
    k.smoke('potion', { at: [0, 0.56, 0], rise: 0.5, r: 0.05, puffs: 3, parent: g });
    return g;
  } },
  { name: 'lantern-post', kind: 'prop', footprint: [0.5, 0.5], shape: 'cylinder', collider: [0.15, 1.6, 0.15], light: true, build(k) {
    // a crooked wooden post with an arm, a lantern hanging from it on a short chain
    const g = group();
    const t = k.chunk(0.05);
    k.cyl(t * 0.8, t, 1.6, 'woodDark', { rot: [k.jit(0.04), 0, k.jit(0.04)], sides: 6, parent: g });
    k.box(0.34, t * 1.3, t * 1.3, 'woodDark', { at: [0.14, 1.48, 0], sharp: true, parent: g });
    const hang = group(g, [0.27, 1.48, 0]);
    k.cyl(0.006, 0.006, 0.12, 'metal', { at: [0, -0.12, 0], sides: 4, parent: hang });
    k.cone(0.07, 0.06, 'metal', { at: [0, -0.16, 0], sides: 6, parent: hang });
    k.cyl(0.05, 0.05, 0.11, 'glow', { at: [0, -0.27, 0], sides: 6, parent: hang });
    k.cyl(0.06, 0.06, 0.02, 'metal', { at: [0, -0.29, 0], sides: 6, parent: hang });
    k.swing(hang, 0.2, 'z');
    return g;
  } },
  { name: 'signpost', kind: 'prop', footprint: [0.7, 0.3], build(k) {
    // a post with arrow boards pointing both ways along x, and a smaller one higher up
    const g = group();
    k.cyl(k.chunk(0.035), k.chunk(0.045), 1.3, 'woodDark', { sides: 6, parent: g });
    const board = (y, dir, len, turn) => {
      const pts = [[0, -0.06], [len - 0.08, -0.06], [len, 0], [len - 0.08, 0.06], [0, 0.06]].map(([x, yy]) => [x * dir, yy]);
      k.extrude(pts, 0.025, 'wood', { at: [0, y, 0.04], rot: [0, turn, k.jit(0.08)], parent: g });
    };
    board(1.1, 1, 0.33, 0);
    board(0.9, -1, 0.3, 0.1);
    board(0.7, 1, 0.26, -0.15);
    k.cone(0.06, 0.08, 'woodDark', { at: [0, 1.3, 0], sides: 6, parent: g });
    return g;
  } },
  { name: 'lectern', kind: 'prop', footprint: [0.6, 0.5], build(k) {
    // a spellbook open on a carved stand
    const g = group();
    k.box(0.36, 0.06, 0.28, 'woodDark', { sharp: true, parent: g });
    k.lathe([[0, 0], [0.06, 0], [0.04, 0.2], [0.07, 0.4], [0.04, 0.75], [0, 0.75]], 'wood', { at: [0, 0.06, 0], parent: g });
    const top = group(g, [0, 0.82, 0], [0.45, 0, 0]);
    k.box(0.44, 0.04, 0.32, 'wood', { at: [0, -0.02, 0], sharp: true, parent: top });
    k.box(0.4, 0.02, 0.28, 'cloth', { at: [0, 0.02, 0], sharp: true, parent: top });
    for (const s of [-1, 1]) k.box(0.18, 0.03, 0.25, 'paper', { at: [s * 0.095, 0.04, 0], rot: [0, 0, -s * 0.12], sharp: true, parent: top });
    k.box(0.01, 0.01, 0.3, 'gold', { at: [0.05, 0.05, 0.02], sharp: true, parent: top }); // a ribbon marker
    return g;
  } },
];

const POND = ['..........', '..........', '..........', '..........', '..........', '.......WWW', '......WWWW', '......WWWW', '.......WWW', '.......WWW'];
/** The pond runs off the near edges of the map: cells past the edge copy the nearest map cell. */
const pond = (x, z) => POND[Math.min(9, Math.max(0, z))][Math.min(9, Math.max(0, x))] === 'W';
const path = (x, z) => (z === 3 && x >= 1 && x <= 5) || (x === 3 && z >= 3);
const glade = (x, z) => x >= 6 && z <= 3;

/** A 10×10 enchanted hamlet: place(asset, [col, row], rotationY). [0, 0] is the far-left cell. */
export function layout(place) {
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(pond, x, z);
      if (shore?.[0] === 'tile-water') {
        // open water: a variant and a quarter turn picked by the cell, so neighbours' waves differ
        const h = Math.imul(x + 1, 73856093) ^ Math.imul(z + 1, 19349663);
        place(['tile-water', 'tile-water-2', 'tile-water-3', 'tile-water-4'][(h >>> 0) % 4], [x, z], ((h >>> 4) % 4) * (Math.PI / 2));
      } else if (shore) place(shore[0], [x, z], shore[1]);
      else place(path(x, z) ? 'tile-path' : glade(x, z) ? 'tile-glade' : 'tile-grass', [x, z]);
    }
  // the tower at the back, its door onto the path; braziers either side, the lectern by it
  place('wizard-tower', [1.5, 1.5]);
  for (const p of [[0.8, 3.1], [2.3, 3.2]]) place('brazier', p);
  place('lectern', [0.3, 3.5], 0.5);
  // the glade with the moon well, crystals and toadstools round it
  place('moon-well', [7.5, 1.5]);
  for (const p of [[6.3, 3.2], [9.3, 2.6]]) place('crystal-cluster', p);
  for (const p of [[9.4, 0.4], [6, 0.4], [8.6, 3.5]]) place('giant-mushroom', p);
  // the hamlet down the path
  place('cottage', [4.6, 1.5]);
  place('cauldron', [5.6, 3.6]);
  place('cottage', [1.5, 5.5], Math.PI / 2);
  place('elven-arch', [3, 7]);
  place('mushroom-house', [1.5, 8.5], Math.PI / 2);
  place('cottage', [5, 8.5], -Math.PI / 2);
  place('signpost', [3.6, 4.2], 0.3);
  for (const p of [[2.4, 3.9], [3.6, 6.4]]) place('lantern-post', p);
  // the pond
  for (const p of [[8.3, 7.2], [7.3, 8.8]]) place('lily-pads', p);
  place('rock', [5.6, 5.4]);
  place('rock', [9.5, 4.4]);
  // trees round the edges
  for (const p of [[0.4, 0.4], [3.3, 0.3], [5.2, 6.4], [4.8, 4.6], [0.3, 7.2]]) place('elder-tree', p);
  place('giant-mushroom', [6.8, 4.6]);
}
