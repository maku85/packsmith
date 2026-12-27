// Theme: pirates. A hidden cove: a three-masted ship at the end of a pier, a tavern with a ship's
// stern gallery for a gable, shacks (one roofed with an upturned hull), a watchtower behind a
// palisade, a gun battery on the headland, a fire on the beach. Every size and colour comes from
// the style kit; the style's jitter is also its weather: past 0.5 sails tear and thatch frays.
// Front is +z (the bows, the muzzles, the doors), metres on a 1 m grid, origin at the base centre.
import * as THREE from 'three';
import { shoreAt, walkway } from '../src/kit.js';

const SEA = -0.07; // the water's surface in every water tile
const UP = new THREE.Vector3(0, 1, 0);

const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  parent?.add(g);
  return g;
};
/** A thin square-edged board, on its base centre. */
const board = (k, g, w, h, d, role, at, rot = [0, 0, 0]) => k.box(w, h, d, role, { at, rot, sharp: true, parent: g });
/** A round bar from a to b: spars, braces, ropes. */
function rod(k, g, a, b, r, role, { r2 = r, sides = 6 } = {}) {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const len = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return k.cyl(r2, r, len, role, { at: a, rot: [e.x, e.y, e.z], sides, parent: g });
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A round-headed opening's outline, base at y = 0. */
const arch = (w, h) => [[w / 2, 0], ...[0, 1, 2, 3, 4].map((i) => [(w / 2) * Math.cos((i / 4) * Math.PI), h - w / 2 + (w / 2) * Math.sin((i / 4) * Math.PI)]), [-w / 2, 0]];
/** How weathered the style is: 0 up to a jitter of 0.5, 1 at 1. */
const wear = (k) => Math.max(0, k.style.jitter - 0.5) * 2;
/** Bends a shape by moving only the corners it already has: no triangles added. */
const bend = (k, part, warp) => k.deform(part, warp, { edge: 100, simplify: 0 });

/** A lit window set into the wall at `at`, facing `turn`; its cutter goes in holes. */
function pane(k, g, holes, at, w, h, { turn = 0, shutters = false, bars = true } = {}) {
  const f = group(g, at, [0, turn, 0]);
  holes.push(board(k, f, w, h, 0.12, 'wood', [0, 0, 0]));
  board(k, f, w, h, 0.02, 'glow', [0, 0, -0.045]);
  const b = k.chunk(0.028);
  k.extrude(rect(-w / 2 - b, -b, w / 2 + b, h + b), 0.05, 'woodDark', { holes: [rect(-w / 2, 0, w / 2, h)], parent: f });
  if (bars) {
    board(k, f, b * 0.7, h, 0.025, 'woodDark', [0, 0, -0.02]);
    board(k, f, w, b * 0.7, 0.025, 'woodDark', [0, h * 0.5, -0.02]);
  }
  if (shutters) for (const s of [-1, 1]) board(k, f, w * 0.48, h + 0.02, 0.022, 'shutter', [s * (w * 0.74 + b), -0.01, 0.018], [0, -s * 0.16, k.jit(0.09)]);
}
/** A round-headed plank door set into the wall. */
function door(k, g, holes, at, { turn = 0, w = 0.32, h = 0.62 } = {}) {
  const f = group(g, at, [0, turn, 0]);
  holes.push(k.extrude(arch(w, h), 0.14, 'wood', { parent: f }));
  k.extrude(arch(w, h), 0.03, 'shutter', { at: [0, 0, -0.05], parent: f });
  for (const y of [0.14, 0.38]) board(k, f, w * 0.8, 0.03, 0.015, 'metal', [-0.02, y, -0.03]);
  const b = k.chunk(0.035);
  k.extrude([...arch(w + 2 * b, h + b), [-w / 2, 0], ...arch(w, h).slice(1, -1).reverse(), [w / 2, 0]], 0.05, 'woodDark', { at: [0, 0, 0.005], parent: f });
}
/** A lantern hanging from its own origin: put it in a group at the hook. */
function lantern(k, g, s = 1) {
  k.cyl(0.006, 0.006, 0.05 * s, 'metal', { at: [0, -0.05 * s, 0], sides: 4, parent: g });
  k.cone(0.055 * s, 0.05 * s, 'metal', { at: [0, -0.1 * s, 0], sides: 6, parent: g });
  k.cyl(0.04 * s, 0.032 * s, 0.09 * s, 'glow', { at: [0, -0.19 * s, 0], sides: 6, parent: g });
  k.cyl(0.045 * s, 0.045 * s, 0.018 * s, 'metal', { at: [0, -0.205 * s, 0], sides: 6, parent: g });
}

/** Thatch on one slope: uneven, fringed courses, each lying on the one below. In g x runs along the ridge, z down the slope. */
function thatch(k, g, w, l) {
  const n = Math.round(l / 0.2);
  const row = l / n;
  const t = k.chunk(0.03);
  const teeth = Math.max(4, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) {
    const a = i ? row * (i - 0.5) : 0; // a course starts half a row up under the one above
    const run = row * (i + 1) - a;
    const low = Array.from({ length: teeth + 1 }, (_, j) => [-w / 2 + (w * (j + (j % teeth ? 0.5 * (k.rand() - 0.5) : 0))) / teeth, -(run - (j % 2 ? 0.045 : 0) - k.rand() * (0.035 + 0.06 * wear(k)))]);
    k.extrude([[w / 2, 0], [-w / 2, 0], ...low], t, i % 2 ? 'thatch' : 'thatchDark', { at: [0, t / 2, a], rot: [-Math.PI / 2 - Math.atan((0.85 * t) / row), 0, 0], parent: g });
  }
}
/**
 * A gabled thatched roof, ridge along z, over walls 2 × half wide whose eaves are at y. Returns
 * the ridge's height.
 */
function roof(k, g, { half, len, y, over = 0.16 }) {
  const p = k.style.roofPitch;
  const lean = Math.hypot(1, p);
  const e = half + over;
  const t = k.chunk(0.035) * lean;
  const at = (x) => y + (half - Math.abs(x)) * p;
  k.extrude([[-e, at(e) - 0.01], [0, at(0) - 0.01], [e, at(e) - 0.01], [e, at(e) + t], [0, at(0) + t], [-e, at(e) + t]], len, 'thatchDark', { parent: g });
  for (const s of [-1, 1]) thatch(k, group(group(g, [0, at(0) + t, 0], [0, (s * Math.PI) / 2, 0]), [0, 0, 0], [Math.atan(p), 0, 0]), len + 0.06, e * lean + 0.03);
  // the ridge: a roll of thatch pegged down by crossed poles
  const top = at(0) + t;
  k.cyl(k.chunk(0.055), k.chunk(0.055), len + 0.1, 'thatch', { at: [0, top + 0.01, -len / 2 - 0.05], rot: [Math.PI / 2, 0, 0], sides: 7, parent: g });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const z = (i - 1) * len * 0.36 + k.jit(0.05);
    const c = [s * 0.05, top + 0.1 + k.chunk(0.03), z + s * 0.02];
    rod(k, g, [-s * 0.17, top + k.chunk(0.075) - 0.17 * p, z - s * 0.02], c, 0.014, 'woodDark', { sides: 4 });
  }
  return top;
}

/** Skull over crossed cutlasses, standing through a flag so it shows on both sides: centred at c, s tall. */
function emblem(k, g, [x, y], s, depth, warp) {
  const o = { at: [x, y, 0], parent: g };
  const dome = Array.from({ length: 7 }, (_, i) => [0.3 * s * Math.cos((i / 6) * 3.5 - 0.18), s * (0.17 + 0.29 * Math.sin((i / 6) * 3.5 - 0.18))]);
  const eye = (cx) => [0, 1, 2, 3, 4].map((i) => [s * (cx + 0.08 * Math.cos(i * 1.257)), s * (0.15 + 0.09 * Math.sin(i * 1.257))]);
  const parts = [k.extrude([...dome, [-0.17 * s, 0.02 * s], [-0.16 * s, -0.12 * s], [0.16 * s, -0.12 * s], [0.17 * s, 0.02 * s]], depth, 'bone', { ...o, holes: [eye(-0.125), eye(0.125)] })];
  for (const m of [-1, 1]) {
    const blade = [[-0.52, -0.36], [-0.46, -0.46], [-0.02, -0.33], [0.36, -0.14], [0.56, 0.1], [0.3, -0.05], [-0.04, -0.22]];
    parts.push(k.extrude(blade.map(([a, b]) => [m * a * s, b * s]), depth * 0.8, 'bone', o));
  }
  if (warp) for (const p of parts) k.deform(p, warp, { edge: 0.3 * s, simplify: 0.002 });
}
/** The black flag flying along +x from its hoist at the origin, w × h, rippling, frayed by the weather. */
function flag(k, g, w, h, angle, ripple = 0.055) {
  const f = group(g);
  const warp = (p) => { p[2] += ripple * w * Math.sin((p[0] / w) * 7) * Math.min(1, (3 * p[0]) / w); };
  const n = 6;
  const tear = 0.03 + 0.14 * wear(k);
  const fly = [0, 1, 2, 3, 4].map((i) => [w * (1 - (i % 2 ? tear + k.rand() * tear : 0)), (h * i) / 4]);
  const edge = Array.from({ length: n - 1 }, (_, i) => (w * 0.88 * (i + 1)) / (n - 1));
  const cloth = k.extrude([[0, 0], ...edge.map((x) => [x, 0]), ...fly, ...edge.toReversed().map((x) => [x, h])], 0.016, 'flag', { parent: f });
  if (ripple) k.deform(cloth, warp, { edge: w / 5, simplify: 0.002 });
  emblem(k, f, [w * 0.46, h * 0.52], h * 0.8, 0.036, ripple && warp);
  k.swing(f, angle);
  return f;
}

// ── the ship's lines: z from the stern (-2.05) to the stem (2), y from the keel (-0.15) ──
const STERN = -2.05;
const sheer = (z) => 0.045 * z * z; // the ends ride higher than the waist
/** Half the hull's breadth at (z, y): full amidships, a flat stern, a round bow, sides leaning in on top. */
function half(z, y) {
  const t = (z - STERN) / 4.05;
  const plan = t < 0.45 ? 1 - 0.27 * ((0.45 - t) / 0.45) ** 2 : Math.sqrt(Math.max(0.01, 1 - Math.max(0, (t - 0.45) / 0.552) ** 2.4));
  const v = Math.min(1, Math.max(0, (y - sheer(z) + 0.15) / 0.5));
  const low = 1 - (0.42 + 0.9 * Math.max(0, t - 0.6)) * (1 - v) ** 2;
  return 0.66 * plan * Math.max(0.15, low) * (1 - 0.16 * Math.max(0, y - sheer(z) - 0.35));
}
/** Where the stem is at height y: it rakes forward. */
const STEM = (y) => (y < 0.1 ? 1.4 + 1.28 * (y + 0.15) : y < 0.5 ? 1.72 + 0.5 * (y - 0.1) : 1.92 + 0.17 * (y - 0.5));
/** A solid with this side view ([z, y] outline) and the hull's lines, `out` metres outside them. */
const hullOf = (k, g, side, role, out = 0) =>
  k.deform(k.extrude(side, 1.2, role, { rot: [0, -Math.PI / 2, 0], parent: g }), (p) => { p[0] *= Math.max(0.02, half(p[2], p[1]) + out) / 0.6; }, { edge: 4 / (6 + 0.5 * k.style.facets) });
/** A band round the hull from y0 to y1 above the sheer: wales, a painted strake, the rail. */
function strake(k, g, y0, y1, role, out, [z0, z1] = [STERN - 0.01, 1.97], n = 7, inn = -0.05) {
  const zs = Array.from({ length: n }, (_, i) => z0 + (z1 - z0) * (1 - (1 - i / (n - 1)) ** 1.5));
  for (const s of [-1, 1]) {
    // drawn flat as [side, along]: side s the outer face, 0 the inner one
    const flat = k.extrude([...zs.map((z) => [s, -z]), ...zs.toReversed().map((z) => [0, -z])], y1 - y0, role, { at: [0, (y0 + y1) / 2, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
    bend(k, flat, (p) => {
      p[1] += sheer(p[2]);
      p[2] = Math.min(p[2], STEM(p[1]));
      p[0] = s * Math.max(0.004, half(p[2], p[1]) + (p[0] * s > 0.5 ? out : inn));
    });
  }
}
/** A square sail hung from [0, y, z], full of a wind from astern: cloths sewn side by side, every other one dyed. */
function sail(k, g, [x, y, z], { w, foot, h, cloths = 5, belly = 0.24 }) {
  const f = group(g, [x, y, z]);
  const tear = wear(k);
  const wide = (v) => w + (foot - w) * v;
  for (let i = 0; i < cloths; i++) {
    const [a, b] = [i / cloths - 0.5, (i + 1) / cloths - 0.5];
    // the foot is cut in an arch; the weather eats each cloth to its own length, in points
    const end = (u) => 1 - 0.13 * (1 - 4 * u * u);
    const bite = tear * (0.06 + 0.3 * k.rand());
    const mid = (a + b) / 2;
    const low = tear ? [[a, end(a) - bite * 0.4], [mid - 0.04, end(mid) - bite * 1.2], [mid + 0.04, end(mid) - bite * 0.2], [b, end(b) - bite]] : [[a, end(a)], [mid, end(mid)], [b, end(b)]];
    const pts = [[a, 0], ...low, [b, 0]].map(([u, v]) => [u * wide(v), -v * h]);
    k.deform(k.extrude(pts, 0.022, i % 2 ? 'sailBand' : 'sail', { parent: f }), (p) => {
      const v = -p[1] / h;
      const u = p[0] / wide(v);
      p[2] += belly * (1 - 4 * u * u * 0.8) * Math.sin(Math.min(1, v * 0.85 + 0.02) * 2.6);
    }, { edge: h / 2, simplify: 0.008 });
  }
}

/** A palm: a ringed trunk leaning into a curve from its foot at `at`, a crown of folded, fringed fronds. */
function palm(k, g, { h, lean, turn, fronds = 8, reach = 0.62, notches = 3, at = [0, 0, 0] }) {
  const f = group(g, at, [0, turn, 0]);
  const r = k.chunk(0.052);
  const rings = Math.max(2, Math.round(h / 0.3));
  const profile = [[0, 0], [r * 1.5, 0]];
  for (let i = 0; i < rings; i++) {
    const w = r * (1.15 - (0.4 * i) / rings);
    profile.push([w * 0.84, (h * (i + 0.12)) / rings], [w * 1.14, (h * (i + 1)) / rings]);
  }
  profile.push([0, h]);
  const over = (y) => lean * (y / h) ** 1.7;
  bend(k, k.lathe(profile, 'bark', { parent: f }), (p) => { p[0] += over(p[1]); });
  const crown = group(f, [over(h), h, 0]);
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + k.jit(0.25);
    const L = reach * (0.85 + 0.25 * k.rand());
    const up = i % 2 ? 0.35 : 0.75; // an upper and a lower tier
    const leaf = group(crown, [0, 0, 0], [0, a, 0]);
    for (const s of [-1, 1]) {
      // half a frond: the rib, then the fringe of leaflets back to the root
      const rib = [0, 0.45, 0.8, 1].map((u) => [u * L, 0]);
      const fringe = (notches > 2 ? [[0.86, 0.09], [0.8, 0.04], [0.66, 0.17], [0.6, 0.08], [0.42, 0.21], [0.36, 0.1], [0.16, 0.13]] : [[0.8, 0.13], [0.72, 0.05], [0.46, 0.2], [0.38, 0.09], [0.16, 0.13]]).map(([u, v]) => [u * L, s * v * L * 1.05]);
      const half = k.extrude([...rib, ...fringe], 0.014, (i + (s > 0)) % 2 ? 'foliage' : 'foliageDark', { rot: [-Math.PI / 2, 0, 0], parent: leaf });
      bend(k, half, (p) => {
        const u = p[0] / L;
        p[1] += L * (up * u - (0.75 + 0.2 * wear(k) + up * 0.45) * u * u) - 0.55 * Math.abs(p[2]);
      });
    }
  }
  k.cone(r * 0.8, 0.14, 'foliage', { at: [0, -0.02, 0], sides: 5, parent: crown });
  return crown;
}
const nuts = (k, crown) => { for (let i = 0; i < 3; i++) k.blob(0.055, 'woodDark', { at: [Math.cos(i * 2.1) * k.chunk(0.055), -0.05, Math.sin(i * 2.1) * k.chunk(0.055)], detail: 0, lumpy: 0, parent: crown }); };

/** A boulder from points round a squashed ball. */
function boulder(k, g, [x, z], [rx, ry, rz], role = 'stone') {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const y = 1 - (2 * (i + 0.5)) / 16;
    const a = i * 2.4 + k.rand() * 0.5;
    const r = (0.86 + 0.14 * k.rand()) * Math.sqrt(1 - y * y);
    pts.push([Math.cos(a) * r * rx, Math.max(0, ry * (0.4 + 0.6 * y)), Math.sin(a) * r * rz]);
  }
  return k.hull(pts, role, { at: [x, 0, z], parent: g });
}
/** A cask 0.42 wide and 0.5 tall: staves, a sunk head, hoops from the foot up. open: hollow down to 0.4. */
function cask(k, g, { open = false, hoops = 4 } = {}) {
  k.lathe(open ? [[0, 0], [0.165, 0], [0.205, 0.17], [0.205, 0.33], [0.165, 0.5], [0.135, 0.5], [0.15, 0.4], [0, 0.4]] : [[0, 0], [0.165, 0], [0.205, 0.17], [0.205, 0.33], [0.165, 0.5], [0.14, 0.5], [0.14, 0.475], [0, 0.475]], 'wood', { parent: g });
  for (const [y, r] of [[0.07, 0.188], [0.17, 0.21], [0.33, 0.21], [0.43, 0.188]].slice(0, hoops)) k.cyl(r, r, 0.032, 'metal', { at: [0, y - 0.016, 0], parent: g });
}

/** Shapes joined into one solid, seams gone: what is left of a block once all that is not them is cut away. */
function join(k, g, parts, role) {
  const mould = board(k, g, 2, 2, 2, role, [0, -1, 0]);
  k.carve(mould, ...parts);
  return k.carve(board(k, g, 1.9, 1.9, 1.9, role, [0, -0.95, 0]), mould);
}

export const ASSETS = [
  // ---------- tiles ----------
  { name: 'tile-sand', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'sand');
    // lines the tide left: thin crescents
    const flat = (pts, h, role, at, turn) => k.extrude(pts, h, role, { at, rot: [-Math.PI / 2, 0, turn], parent: g });
    for (let i = 0; i < 3; i++) {
      const L = 0.12 + k.rand() * 0.07;
      flat([[-L, 0], [-L * 0.5, 0.035], [0, 0.048], [L * 0.5, 0.035], [L, 0], [L * 0.45, 0.012], [0, 0.018], [-L * 0.45, 0.012]], 0.012, 'sandDark', [k.inside(0.28), 0.002, k.inside(0.38)], 0.4 + k.jit(0.3));
    }
    if (k.variant === 1) {
      // a starfish
      flat(Array.from({ length: 10 }, (_, i) => [(i % 2 ? 0.022 : 0.062) * Math.cos(i * 0.628), (i % 2 ? 0.022 : 0.062) * Math.sin(i * 0.628)]), 0.024, 'flower', [0.24, 0.01, -0.22], k.rand());
    }
    if (k.variant === 2) for (const [x, z, r] of [[-0.25, 0.2, 0.04], [-0.17, 0.25, 0.026], [0.3, -0.3, 0.032]]) k.blob(r, 'stone', { at: [x, 0.004, z], scale: [1.2, 0.6, 1], detail: 0, parent: g });
    return g;
  } },
  { name: 'tile-grass', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'grass');
    for (let i = 0; i < 4; i++) k.tuft(i % 2 ? 'foliage' : 'foliageDark', { at: [k.inside(0.36), 0, k.inside(0.36)], h: 0.13 + k.rand() * 0.07, parent: g });
    if (k.variant === 1) {
      // a hibiscus: broad leaves close to the ground, two open flowers
      const [x, z] = [0.12, -0.1];
      for (let i = 0; i < 5; i++) k.blob(0.1, i % 2 ? 'foliage' : 'foliageDark', { at: [x + 0.08 * Math.cos(i * 1.26), 0.03, z + 0.08 * Math.sin(i * 1.26)], rot: [0, -i * 1.26, 0.35], scale: [1, 0.25, 0.55], detail: 0, lumpy: 0, parent: g });
      for (const [a, b] of [[0.03, 0.04], [-0.06, -0.03]]) k.cone(0.04, 0.035, 'flower', { at: [x + a, 0.115, z + b], rot: [Math.PI, 0, 0], sides: 5, parent: g });
    }
    if (k.variant === 2) k.extrude(Array.from({ length: 9 }, (_, i) => [(0.17 + 0.07 * k.rand()) * Math.cos(i * 0.698), (0.12 + 0.05 * k.rand()) * Math.sin(i * 0.698)]), 0.008, 'sand', { at: [-0.18, 0.002, 0.16], rot: [-Math.PI / 2, 0, 0.5], parent: g });
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 4, footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'sandDark', water: 'water', surface: SEA });
    return g;
  } },
  // shore tiles: pick and turn them with shoreAt(isWater, x, z) in the layout
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'sand', bed: 'sandDark', water: 'water', surface: SEA });
      return g;
    },
  })),

  // ---------- structures ----------
  // The hero, bow to +z. The collider is the hull with its stern castle: rig and bowsprit hang over the player
  { name: 'ship', kind: 'structure', footprint: [2, 5], base: -0.15,
    collider: [{ size: [1.5, 0.9, 3.3], at: [0, 0.3, -0.1] }, { size: [0.7, 0.9, 0.6], at: [0, 0.35, 1.7] }, { size: [1.2, 1.4, 0.6], at: [0, 0.55, -1.75] }], build(k) {
    const g = group();
    const poop = 0.98 + 0.16 * k.style.roofPitch; // the quarterdeck's rail: a tall castle in a steep style
    const quarter = poop - 0.17;
    const hull = hullOf(k, g, [[STERN + 0.12, -0.15], [1.4, -0.15], [1.72, 0.1], [1.92, 0.5], [2, 0.98], [1.5, 0.93], [1.14, 0.9], [1.1, 0.66], [0, 0.56], [-0.84, 0.58], [-0.92, poop - 0.02], [-1.5, poop], [STERN - 0.05, poop + 0.06], [STERN, 0.55], [STERN + 0.06, 0.1]], 'wood');
    // hollowed to a waist, a quarterdeck and a forecastle inside the bulwarks
    const inner = (z0, z1, y) => hullOf(k, g, rect(z0, y, z1, 2), 'wood', -k.chunk(0.045));
    k.carve(hull, inner(-0.9, 1.06, 0.4), inner(STERN + 0.05, -0.98, quarter), inner(1.12, 1.9, 0.76));
    const deck = (w, l, y, z) => k.planks(l, w, 'plank', { at: [0, y, z], rot: [0, Math.PI / 2, 0], board: 0.14, parent: g });
    deck(1.04, 1.9, 0.385, 0.08);
    deck(0.9, 0.94, quarter - 0.015, -1.47);
    board(k, g, 0.62, 0.04, 0.5, 'plank', [0, 0.745, 1.42]);
    // a tarred wale, the painted gun strake, a second wale, a gilded rail
    strake(k, g, 0.09, 0.38, 'paint', 0.05, [STERN - 0.01, 1.97], 8);
    strake(k, g, 0.38, 0.44, 'woodDark', 0.07, [STERN - 0.01, 1.97], 8);
    strake(k, g, poop - 0.2, poop - 0.14, 'gold', 0.035, [STERN, -0.95], 4);
    strake(k, g, 0.52, 0.57, 'accent', 0.03, [-0.9, 1.08], 5, -0.06);
    // gunports: the lid up, the muzzle run out
    for (const s of [-1, 1]) for (const z of [-1.1, -0.2, 0.7]) {
      const y = 0.2 + sheer(z);
      const x = half(z, y + 0.06) + 0.035;
      const f = group(g, [s * x, y, z], [0, (s * Math.PI) / 2, 0]);
      board(k, f, 0.16, 0.14, 0.02, 'metal', [0, 0, 0.012]);
      board(k, f, 0.17, 0.02, 0.14, 'accent', [0, 0.13, 0.07], [0.35, 0, 0]);
      k.cyl(0.034, 0.04, 0.13, 'metal', { at: [0, 0.055, 0], rot: [Math.PI / 2, 0, 0], sides: 5, parent: f });
    }
    // the stern: a lit gallery of three windows between gilded mouldings, a carved sun, a lantern
    const st = group(g, [0, 0, STERN], [0, Math.PI, 0]);
    const wide = 2 * half(STERN, 0.8);
    board(k, st, wide - 0.06, 0.32, 0.04, 'gold', [0, 0.545, 0.01]);
    for (const x of [-1, 0, 1]) {
      const [px, pw] = [x * wide * 0.29, wide * 0.23];
      k.extrude(arch(pw, 0.27), 0.03, 'glow', { at: [px, 0.575, 0.04], parent: st });
      board(k, st, 0.018, 0.26, 0.02, 'woodDark', [px, 0.575, 0.05]);
      board(k, st, pw, 0.018, 0.02, 'woodDark', [px, 0.69, 0.05]);
    }
    board(k, st, wide + 0.06, 0.05, 0.12, 'accent', [0, 0.49, 0.03]);
    board(k, st, wide + 0.02, 0.045, 0.1, 'gold', [0, poop - 0.03, 0.05]);
    k.extrude(Array.from({ length: 12 }, (_, i) => [(i % 2 ? 0.055 : 0.1) * Math.cos(i * 0.5236), (i % 2 ? 0.055 : 0.1) * Math.sin(i * 0.5236)]), 0.05, 'gold', { at: [0, 0.36, 0], parent: st });
    board(k, st, 0.06, 0.34, 0.16, 'woodDark', [0, -0.12, -0.02]);
    rod(k, st, [0, poop, 0.02], [0, poop + 0.24, 0.05], 0.016, 'metal', { sides: 5 });
    k.cyl(0.055, 0.04, 0.12, 'glow', { at: [0, poop + 0.24, 0.05], sides: 6, parent: st });
    k.cone(0.075, 0.08, 'gold', { at: [0, poop + 0.36, 0.05], sides: 6, parent: st });
    // quarter windows, the cabin door under the quarterdeck, the wheel, a hatch
    for (const s of [-1, 1]) {
      const f = group(g, [s * (half(-1.62, 0.7) - 0.005), 0.58 + sheer(1.62) * 0.4, -1.62], [0, s * (Math.PI / 2 + 0.1), 0]);
      board(k, f, 0.22, 0.2, 0.03, 'gold', [0, 0, 0]);
      board(k, f, 0.17, 0.15, 0.03, 'glow', [0, 0.025, 0.01]);
    }
    k.extrude(arch(0.24, 0.42), 0.03, 'shutter', { at: [0, 0.41, -0.895], parent: g });
    for (const x of [-0.3, 0.3]) board(k, g, 0.14, 0.13, 0.02, 'glow', [x, 0.6, -0.895]);
    const wheel = group(g, [0, quarter + 0.2, -1.12]);
    k.torus(0.09, 0.012, 'woodDark', { sides: 6, parent: wheel });
    for (const a of [0.4, 0.4 + Math.PI / 2]) rod(k, wheel, [-0.13 * Math.sin(a), -0.13 * Math.cos(a), 0], [0.13 * Math.sin(a), 0.13 * Math.cos(a), 0], 0.008, 'woodDark', { sides: 4 });
    board(k, g, 0.05, 0.2, 0.06, 'woodDark', [0, quarter, -1.17]);
    board(k, g, 0.4, 0.05, 0.36, 'woodDark', [0, 0.42, 0.42]);
    board(k, g, 0.3, 0.02, 0.26, 'wood', [0, 0.465, 0.42]);

    // the rig: three raked masts, yards, sails, shrouds with ratlines, stays
    const rake = -0.03 - 0.05 * wear(k);
    const mast = (z, foot, top) => {
      rod(k, g, [0, foot, z], [0, top, z + rake * (top - foot)], k.chunk(0.042), 'woodDark', { r2: k.chunk(0.024), sides: 7 });
      return (y) => z + rake * (y - foot);
    };
    const yard = (z, y, w) => rod(k, g, [-w / 2, y, z], [w / 2, y, z], k.chunk(0.018), 'woodDark', { sides: 5 });
    const main = mast(0.05, 0.38, 3.45);
    const fore = mast(1.18, 0.74, 3.1);
    const mizzen = mast(-1.3, quarter - 0.03, 2.45);
    for (const [at, y, w, foot, h, cloths] of [[main, 2.25, 1.5, 1.72, 1.08, 5], [main, 3.12, 1.1, 1.36, 0.74, 3], [fore, 2.08, 1.3, 1.46, 0.86, 5], [fore, 2.8, 0.9, 1.16, 0.6, 3]]) {
      const z = at(y) + k.chunk(0.045);
      yard(z, y, w + 0.22);
      sail(k, g, [0, y, z], { w, foot, h, cloths, belly: 0.27 * h });
    }
    // the lateen on the mizzen, set along the ship on a slanting yard
    const [lo, hi] = [[0.03, 1.5, -0.72], [0.03, 2.5, -1.95]];
    rod(k, g, lo, hi, k.chunk(0.018), 'woodDark', { sides: 5 });
    const lateen = k.extrude([[lo[2], lo[1]], [hi[2], hi[1]], [-1.98, 1.5 + 0.1 * wear(k)], [-1.5, 1.42]], 0.02, 'sail', { rot: [0, -Math.PI / 2, 0], at: [0.03, 0, 0], parent: g });
    k.deform(lateen, (p) => { const c = Math.hypot(p[2] + 1.6, p[1] - 1.8); p[0] += 0.16 * Math.max(0, 1 - (c / 0.62) ** 2); }, { edge: 0.4, simplify: 0.004 });
    // bowsprit, a jib on its stay, a gilded sea-serpent's head under it
    const sprit = [0, 1.28, 2.5];
    rod(k, g, [0, 0.86, 1.6], sprit, k.chunk(0.035), 'woodDark', { r2: k.chunk(0.02), sides: 6 });
    rod(k, g, sprit, [0, 2.86, fore(2.86)], 0.008, 'rope', { sides: 4 });
    const jib = k.extrude([[2.38, 1.36], [1.33, 2.6], [1.42, 1.3 + 0.12 * wear(k)]], 0.02, 'sailBand', { rot: [0, -Math.PI / 2, 0], parent: g });
    k.deform(jib, (p) => { p[0] += 0.35 * Math.max(0, (p[1] - 1.3) * (2.6 - p[1])) * Math.max(0, 2.4 - p[2]) * Math.max(0, p[2] - 1.35); }, { edge: 0.4, simplify: 0.004 });
    const neck = [[0.55, 1.88, 0.07], [0.8, 2.04, 0.05], [1, 2.06, 0.045]].map(([y, z, r]) => [[r, y, z - r], [-r, y, z - r], [0, y - 0.02, z + r]]);
    k.hull([...neck[0], ...neck[1]], 'gold', { parent: g });
    k.hull([...neck[1], ...neck[2]], 'gold', { parent: g });
    k.hull([[0.045, 0.98, 2.0], [-0.045, 0.98, 2.0], [0, 1.1, 1.98], [0.04, 1.05, 2.12], [-0.04, 1.05, 2.12], [0, 0.96, 2.26], [0, 0.93, 2.1]], 'gold', { parent: g });
    for (const s of [-1, 1]) for (const [at, z, foot, y] of [[main, 0.05, 0.56, 2.35], [fore, 1.15, 0.92, 2.15]]) {
      const x = half(z, foot) - 0.02;
      const top = [0, y, at(y)];
      const feet = [z - 0.24, z - 0.04].map((fz) => [s * (half(fz, foot) - 0.01), foot + sheer(fz) * 0.5 - 0.03, fz]);
      for (const f of feet) rod(k, g, f, top, 0.009, 'rope', { sides: 3 });
      for (const v of [0.35]) rod(k, g, ...feet.map((f) => f.map((c, i) => c + (top[i] - c) * v)), 0.007, 'rope', { sides: 3 });
    }
    // the crow's nest and the flag over it
    k.cyl(0.19, 0.13, 0.17, 'wood', { at: [0, 2.36, main(2.4)], sides: 8, parent: g });
    k.cyl(0.165, 0.165, 0.02, 'woodDark', { at: [0, 2.52, main(2.4)], sides: 8, parent: g });
    flag(k, group(g, [0, 3.18, main(3.3)], [0, -Math.PI / 2, 0]), 0.5, 0.32, 0.3, 0);
    k.blob(0.035, 'gold', { at: [0, 3.46, main(3.45)], detail: 0, lumpy: 0, parent: g });
    return g;
  } },
  // The tavern: a rough-plastered ground floor on stone, a timber storey jettied over it whose +x
  // gable is a ship's stern gallery; half a rowing boat over the door
  { name: 'tavern', kind: 'structure', footprint: [3, 2], build(k) {
    const g = group();
    const [w, d, base, h1, h2] = [2.24, 1.2, 0.12, 0.86, 0.66];
    const cz = -0.04;
    board(k, g, w + 0.14, base, d + 0.14, 'stoneDark', [0, 0, cz]);
    const f = group(g, [0, base, cz]);
    const ground = board(k, f, w, h1, d, 'plaster', [0, 0, 0]);
    const top = h1 + 0.07;
    const upHalf = d / 2 + 0.09;
    const len = w + 0.16;
    const p = k.style.roofPitch;
    const loft = group(f, [0, top, 0], [0, Math.PI / 2, 0]); // its z runs along the ridge, toward +x
    const upper = k.extrude([[-upHalf, 0], [upHalf, 0], [upHalf, h2], [0, h2 + upHalf * p], [-upHalf, h2]], len, 'wood', { parent: loft });
    const ridge = roof(k, loft, { half: upHalf, len: len + 0.26, y: h2 }) + top;
    // joists under the upper storey, posts at the corners, planks standing on its walls
    for (const s of [-1, 1]) board(k, f, len + 0.04, 0.09, 0.07, 'woodDark', [0, h1 - 0.01, s * (upHalf - 0.02)]);
    for (const s of [-1, 1]) board(k, f, 0.07, 0.09, 2 * upHalf, 'woodDark', [s * (len / 2 - 0.02), h1 - 0.01, 0]);
    for (const x of [-0.85, 0.1, 0.55]) board(k, f, 0.06, 0.07, 0.16, 'woodDark', [x, h1 - 0.06, d / 2 + 0.04]);
    const c = k.chunk(0.075);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      board(k, f, c, h1, c, 'woodDark', [x * (w / 2 - 0.01), 0, z * (d / 2 - 0.01)]);
      board(k, f, c, h2, c, 'woodDark', [x * (len / 2 - 0.01), top, z * (upHalf - 0.01)]);
    }
    const fz = d / 2;
    const uz = upHalf;
    const [low, up] = [[], []];
    door(k, f, low, [-0.36, 0, fz], { w: 0.36, h: 0.64 });
    for (const x of [0.28, 0.78]) pane(k, f, low, [x, 0.3, fz], 0.26, 0.28);
    pane(k, f, low, [w / 2, 0.3, 0.05], 0.3, 0.28, { turn: Math.PI / 2 });
    pane(k, f, low, [-w / 2, 0.3, 0], 0.26, 0.28, { turn: -Math.PI / 2, bars: false });
    door(k, f, low, [-0.55, 0, -fz], { turn: Math.PI, w: 0.32, h: 0.6 });
    for (const x of [-0.72, 0, 0.72]) pane(k, f, up, [x, top + 0.18, uz], 0.22, 0.28, { shutters: true });
    for (const x of [-0.1]) pane(k, f, up, [x, top + 0.18, -uz], 0.3, 0.26, { turn: Math.PI, bars: false });
    pane(k, f, up, [-len / 2, top + 0.2, 0], 0.26, 0.28, { turn: -Math.PI / 2 });
    k.carve(ground, ...low);
    k.carve(upper, ...up);
    for (const x of [-0.36, 0.36, 1.0, -1.0]) for (const s of [-1, 1]) if (s > 0 || Math.abs(x) > 0.9) board(k, f, 0.045, h2 - 0.02, 0.025, 'woodDark', [x, top + 0.02, s * (uz + 0.006)]);
    for (const m of [-1, 1]) rod(k, f, [-len / 2 - 0.004, top + 0.04, m * (uz - 0.06)], [-len / 2 - 0.004, top + h2 - 0.02, m * 0.2], 0.03, 'woodDark', { sides: 4 });
    // plaster fallen off the stones at two corners
    k.stones(0.36, 0.3, 'stone', { alt: 'stoneDark', course: 0.1, depth: 0.03, at: [w / 2 - 0.22, 0, fz], parent: f });
    k.stones(0.34, 0.42, 'stone', { alt: 'stoneDark', course: 0.105, depth: 0.03, at: [w / 2, 0, -0.38], rot: [0, Math.PI / 2, 0], parent: f });
    // the stern gallery on the gable: a bay of four lights, gilded sill and cornice, a round light over it
    const bay = group(f, [len / 2, top + 0.13, 0], [0, Math.PI / 2, 0]);
    k.hull([[-0.4, 0, 0], [0.4, 0, 0], [-0.4, 0, 0.13], [0.4, 0, 0.13], [-0.26, -0.17, 0], [0.26, -0.17, 0]], 'woodDark', { parent: bay });
    board(k, bay, 0.8, 0.38, 0.12, 'woodDark', [0, 0, 0.06]);
    for (let i = 0; i < 4; i++) {
      k.extrude(arch(0.145, 0.27), 0.03, 'glow', { at: [-0.285 + i * 0.19, 0.055, 0.12], parent: bay });
      board(k, bay, 0.145, 0.016, 0.03, 'woodDark', [-0.285 + i * 0.19, 0.17, 0.125]);
    }
    board(k, bay, 0.88, 0.04, 0.19, 'gold', [0, 0, 0.08]);
    board(k, bay, 0.88, 0.045, 0.2, 'accent', [0, 0.36, 0.08], [0.12, 0, 0]);
    const oculus = group(f, [len / 2, top + h2 + upHalf * p * 0.36, 0], [0, Math.PI / 2, 0]);
    k.cyl(0.075, 0.075, 0.03, 'glow', { rot: [Math.PI / 2, 0, 0], sides: 8, parent: oculus });
    k.cyl(0.1, 0.1, 0.02, 'gold', { rot: [Math.PI / 2, 0, 0], sides: 8, parent: oculus });
    // half a boat turned over the door, on two brackets
    const porch = group(f, [-0.36, 0.72, fz]);
    k.hull([0, 0.09, 0.2, 0.28].flatMap((y, i) => [-0.38, -0.27, 0, 0.27, 0.38].map((x) => [x * [1, 0.95, 0.8, 0.6][i], y, 0.34 * [1, 0.9, 0.6, 0.12][i] * (1 - (x / 0.42) ** 2)])).concat([[-0.38, 0, 0], [0.38, 0, 0], [-0.23, 0.28, 0], [0.23, 0.28, 0]]), 'paint', { parent: porch });
    for (const s of [-1, 1]) rod(k, porch, [s * 0.27, -0.2, 0], [s * 0.24, 0.02, 0.17], 0.016, 'woodDark', { sides: 4 });
    board(k, g, 0.5, 0.07, 0.24, 'stone', [-0.36, 0, cz + d / 2 + 0.14]);
    // the sign: a tankard on a swinging board, out past the corner
    rod(k, f, [w / 2 - 0.05, 0.78, fz - 0.06], [w / 2 + 0.5, 0.78, fz - 0.06], 0.02, 'metal', { sides: 5 });
    const sign = group(f, [w / 2 + 0.3, 0.77, fz - 0.06]);
    for (const x of [-0.1, 0.1]) board(k, sign, 0.012, 0.07, 0.012, 'metal', [x, -0.07, 0]);
    k.extrude([[-0.1, -0.38], [0.1, -0.38], [0.17, -0.3], [0.17, -0.06], [-0.17, -0.06], [-0.17, -0.3]], 0.035, 'accent', { parent: sign });
    k.cyl(0.055, 0.06, 0.14, 'gold', { at: [-0.015, -0.29, 0], sides: 8, parent: sign });
    k.extrude(rect(0.03, -0.26, 0.085, -0.16), 0.06, 'gold', { holes: [rect(0.035, -0.24, 0.067, -0.18)], parent: sign });
    k.blob(0.06, 'sail', { at: [-0.015, -0.13, 0], scale: [1, 0.55, 1], detail: 0, parent: sign });
    k.swing(sign, 0.12, 'x');
    // a store leaning on the back wall, and the chimney
    const store = group(f, [0.42, 0, -fz]);
    k.extrude([[0, 0], [0.34, 0], [0.34, 0.5], [0, 0.72]], 0.92, 'wood', { rot: [0, Math.PI / 2, 0], parent: store });
    k.shingles(1.04, 0.46, 'plank', { row: 0.15, parent: group(group(store, [0, 0.7, 0], [0, Math.PI, 0]), [0, 0, 0], [0.574, 0, 0]) });
    board(k, store, 0.3, 0.44, 0.03, 'shutter', [0.1, 0, -0.35]);
    const cx = -0.62;
    const r = 0.24;
    const stack = ridge - top - r * p + 0.42;
    board(k, f, r, stack + top - h1 - 0.1, r, 'stone', [cx, h1 + 0.1, -r]);
    board(k, f, r + 0.07, 0.06, r + 0.07, 'stoneDark', [cx, stack + top, -r]);
    k.smoke('smoke', { at: [cx, stack + top + 0.06, -r], puffs: 3, parent: f });
    return g;
  } },
  // Three shacks: a hut on stilts with a porch; one roofed with an upturned hull; a net loft under a sail
  { name: 'shack', kind: 'structure', variants: 3, footprint: [2, 2], build(k) {
    const g = group();
    const holes = [];
    // upright boards' joints on a wall w × h whose middle is z out from f's origin, clear of the openings
    const lines = (f, w, h, z, skip = []) => { for (let x = -w / 2 + 0.16; x < w / 2 - 0.08; x += 0.19) if (!skip.some(([a, b]) => x > a && x < b)) board(k, f, 0.03, h - k.rand() * 0.05, 0.02, 'woodDark', [x, 0, z + 0.004]); };
    if (k.variant % 3 === 0) {
      const [w, d, h, y] = [1.2, 1.05, 0.72, 0.3];
      for (const x of [-0.72, 0, 0.72]) for (const z of [-0.8, 0, 0.72]) k.cyl(k.chunk(0.05), k.chunk(0.055), y, 'woodDark', { at: [x, 0, z], sides: 7, parent: g });
      k.planks(1.64, 1.72, 'plank', { at: [0, y - 0.02, -0.02], board: 0.17, parent: g });
      const f = group(g, [0, y, -0.28]);
      const p = k.style.roofPitch;
      const body = k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + (w / 2) * p], [-w / 2, h]], d, 'wood', { parent: f });
      door(k, f, holes, [-0.2, 0, d / 2], { w: 0.32, h: 0.6 });
      pane(k, f, holes, [0.3, 0.26, d / 2], 0.22, 0.24);
      pane(k, f, holes, [w / 2, 0.26, 0], 0.28, 0.26, { turn: Math.PI / 2, shutters: true });
      pane(k, f, holes, [-w / 2, 0.26, 0], 0.26, 0.24, { turn: -Math.PI / 2 });
      pane(k, f, holes, [0, 0.28, -d / 2], 0.26, 0.24, { turn: Math.PI });
      k.carve(body, ...holes);
      lines(f, w, h, d / 2, [[-0.42, 0.02], [0.13, 0.47]]);
      lines(group(f, [0, 0, 0], [0, Math.PI / 2, 0]), d, h, w / 2, [[-0.36, 0.36]]);
      lines(group(f, [0, 0, 0], [0, -Math.PI / 2, 0]), d, h, w / 2, [[-0.2, 0.2]]);
      lines(group(f, [0, 0, 0], [0, Math.PI, 0]), w, h, d / 2, [[-0.2, 0.2]]);
      // the roof runs out over the porch on two posts; a lamp under it, a rail beside the steps
      roof(k, group(f, [0, 0, 0.2]), { half: w / 2, len: d + 0.62, y: h, over: 0.18 });
      for (const s of [-1, 1]) rod(k, g, [s * 0.68, y, 0.68], [s * 0.6, y + h + 0.02, 0.62], k.chunk(0.035), 'woodDark');
      board(k, f, 2 * 0.62, 0.05, 0.05, 'woodDark', [0, h - 0.03, 0.9]);
      lantern(k, k.swing(group(f, [0.3, h - 0.03, 0.9]), 0.2, 'x'));
      for (const h2 of [0.16, 0.3]) board(k, g, 0.72, 0.03, 0.03, 'woodDark', [0.33, y + h2, 0.69]);
      for (const [i, z] of [0.86, 0.99].entries()) board(k, g, 0.46, 0.05, 0.13, 'plank', [-0.4, 0.16 - i * 0.1, z]);
      for (const x of [-0.6, -0.2]) rod(k, g, [x, 0, 1.03], [x, 0.26, 0.8], 0.025, 'woodDark', { sides: 4 });
    } else if (k.variant % 3 === 1) {
      const [w, d, h] = [1.36, 0.86, 0.66];
      board(k, g, w + 0.1, 0.06, d + 0.1, 'stoneDark', [0, 0, 0]);
      const f = group(g, [0, 0.06, 0]);
      const body = board(k, f, w, h, d, 'wood', [0, 0, 0]);
      door(k, f, holes, [-0.28, 0, d / 2], { w: 0.34, h: 0.58 });
      pane(k, f, holes, [0.3, 0.24, d / 2], 0.32, 0.24);
      pane(k, f, holes, [w / 2, 0.24, 0], 0.3, 0.24, { turn: Math.PI / 2 });
      pane(k, f, holes, [0.2, 0.24, -d / 2], 0.3, 0.24, { turn: Math.PI });
      k.carve(body, ...holes);
      lines(f, w, h, d / 2, [[-0.52, -0.05], [0.07, 0.53]]);
      lines(group(f, [0, 0, 0], [0, -Math.PI / 2, 0]), d, h, w / 2);
      lines(group(f, [0, 0, 0], [0, Math.PI, 0]), w, h, d / 2, [[-0.42, 0.02]]);
      for (const s of [-1, 1]) for (const z of [-1, 1]) board(k, f, 0.09, h, 0.09, 'woodDark', [s * (w / 2), 0, z * (d / 2)]);
      // the hull: rows of points from the gunwale up to the keel
      const tall = 0.46 + 0.2 * k.style.roofPitch;
      const bow = (y, s, out = 0) => [-1, -0.8, -0.45, 0, 0.45, 0.8, 1].flatMap((u) => [-1, 1].map((m) => [u * (1.04 - 0.16 * y) + Math.sign(u) * out, y * tall, m * (0.63 * s * Math.sqrt(1.04 - u * u * u * u) + out)]));
      const boat = group(f, [0, h - 0.04, 0], [k.jit(0.02), 0, k.jit(0.03)]);
      k.hull([...bow(0, 1), ...bow(0.35, 0.93), ...bow(0.7, 0.66), ...bow(0.92, 0.3), ...bow(1, 0.06)], 'paint', { parent: boat });
      for (const [y, s, role] of [[0, 1, 'accent'], [0.33, 0.93, 'woodDark'], [0.62, 0.72, 'woodDark']]) k.hull([...bow(y, s, 0.022), ...bow(y + 0.09, s - (y ? 0.055 : 0.02), 0.022)], role, { parent: boat });
      board(k, boat, 1.8, 0.09, 0.05, 'woodDark', [0, tall - 0.03, 0]);
      // a patch nailed over the hole that ended her sailing, a stove pipe through her side
      board(k, boat, 0.3, 0.03, 0.2, 'plank', [0.36, tall * 0.72, 0.42], [0.72, 0.1, 0]);
      const pipe = [-0.5, tall * 0.55, -0.26];
      k.cyl(0.05, 0.05, tall * 0.45 + 0.24, 'metal', { at: pipe, sides: 7, parent: boat });
      k.cone(0.085, 0.07, 'metal', { at: [pipe[0], tall + 0.27, pipe[2]], sides: 7, parent: boat });
      k.smoke('smoke', { at: [pipe[0], tall + 0.33, pipe[2]], r: 0.05, rise: 0.45, puffs: 3, parent: boat });
      rod(k, g, [0.86, 0, 0.5], [0.62, h + 0.1, 0.46], 0.022, 'plank'); // an oar left leaning
      board(k, g, 0.1, 0.26, 0.02, 'plank', [0.84, 0.04, 0.5], [0, 0, 0.33]);
    } else {
      const [w, d, h] = [1.44, 0.98, 0.78];
      const rise = 0.42 * k.style.roofPitch;
      board(k, g, w + 0.08, 0.06, d + 0.08, 'stoneDark', [0, 0, -0.32]);
      const f = group(g, [0, 0.06, -0.32]);
      const body = k.extrude([[-d / 2, 0], [d / 2, 0], [d / 2, h], [-d / 2, h + rise]], w, 'wood', { rot: [0, Math.PI / 2, 0], parent: f });
      // one slope, high at the front
      const pitch = group(f, [0, h + rise / 2 + 0.01, 0], [-Math.atan2(rise, d), 0, 0]);
      board(k, pitch, w + 0.18, 0.04, (d + 0.2) * Math.hypot(1, rise / d), 'plank', [0, 0, 0]);
      k.shingles(w + 0.16, (d + 0.2) * Math.hypot(1, rise / d), 'plank', { at: [0, 0.04, ((d + 0.2) / 2) * Math.hypot(1, rise / d)], rot: [0, Math.PI, 0], row: 0.2, tile: 0.3, parent: pitch });
      door(k, f, holes, [0.36, 0, d / 2], { w: 0.36, h: 0.62 });
      pane(k, f, holes, [-0.3, 0.28, d / 2], 0.36, 0.26);
      pane(k, f, holes, [0.1, 0.28, -d / 2], 0.3, 0.24, { turn: Math.PI });
      k.carve(body, ...holes);
      lines(f, w, h, d / 2, [[0.14, 0.58], [-0.54, -0.06]]);
      lines(group(f, [0, 0, 0], [0, -Math.PI / 2, 0]), d, h, w / 2);
      lines(group(f, [0, 0, 0], [0, Math.PI, 0]), w, h, d / 2, [[-0.32, 0.12]]);
      // an old sail for an awning, on two spars
      for (const s of [-1, 1]) rod(k, g, [s * 0.66, 0, 0.86], [s * 0.58, 0.78, 0.72], k.chunk(0.026), 'woodDark');
      for (let i = 0; i < 5; i++) {
        const x = -0.64 + i * 0.256;
        const hem = 0.62 + wear(k) * k.rand() * 0.14;
        k.deform(board(k, f, 0.257, 0.018, hem, i % 2 ? 'sailBand' : 'sail', [x, h + 0.03, d / 2 + hem / 2 - 0.02]), (q) => {
          const v = (q[2] - d / 2) / 0.62;
          q[1] -= 0.17 * v + 0.07 * Math.sin(v * 3) * (1 - (q[0] / 0.8) ** 2);
        }, { edge: 0.3, simplify: 0 });
      }
      // a net drying on the side wall, with its floats
      const net = group(f, [w / 2 + 0.03, 0, 0], [0, Math.PI / 2, 0]);
      const hem = (x) => h - 0.5 + 0.5 * x * x;
      const holes2 = [0, 1, 2, 3].flatMap((j) => Array.from({ length: 6 - (j % 2) }, (_, i) => [-0.35 + i * 0.14 + (j % 2) * 0.07, h - 0.09 - j * 0.1]))
        .filter(([x, y]) => y - 0.075 > hem(x)).map(([x, y]) => [[x - 0.055, y], [x, y - 0.08], [x + 0.055, y], [x, y + 0.08]]);
      k.extrude([[-0.43, h], ...[-0.43, -0.2, 0, 0.2, 0.43].map((x) => [x, hem(x)]), [0.43, h]], 0.012, 'rope', { holes: holes2, parent: net });
      board(k, net, 0.95, 0.03, 0.03, 'woodDark', [0, h, 0]);
      for (const x of [-0.3, -0.1, 0.1, 0.3]) k.blob(0.045, 'accent', { at: [x, hem(x), 0.02], detail: 0, lumpy: 0, parent: net });
    }
    return g;
  } },
  { name: 'watchtower', kind: 'structure', footprint: [1.5, 1.5], build(k) {
    const g = group();
    const H = 2.05;
    const p = k.chunk(0.055);
    const [foot, head] = [0.64, 0.46];
    const leg = (x, z, y) => { const r = foot + ((head - foot) * y) / H; return [x * r, y, z * r]; };
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [x, z] of ring) {
      rod(k, g, leg(x, z, 0), leg(x, z, H + 0.02), p * 1.15, 'woodDark', { r2: p, sides: 7 });
      boulder(k, g, [x * foot, z * foot], [0.13, 0.12, 0.13], 'stoneDark');
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % 4]];
      rod(k, g, leg(...a, 0.95), leg(...b, 0.95), p * 0.7, 'wood', { sides: 5 });
      if (i !== 2) for (const [s, t] of [[a, b], [b, a]]) rod(k, g, leg(...s, 1.0), leg(...t, 1.95), p * 0.5, 'wood', { sides: 5 });
      else rod(k, g, leg(...a, 0.1), leg(...b, 0.9), p * 0.5, 'wood', { sides: 5 });
      if (i !== 2) rod(k, g, leg(...(i % 2 ? a : b), 0.1), leg(...(i % 2 ? b : a), 0.9), p * 0.5, 'wood', { sides: 5 });
      const lash = leg(...a, 0.95);
      k.cyl(p * 1.5, p * 1.5, 0.09, 'rope', { at: [lash[0], 0.9, lash[2]], sides: 7, parent: g });
    }
    // a ladder up the front, through the platform
    for (const x of [-0.12, 0.12]) rod(k, g, [x, 0, 0.72], [x, H + 0.3, 0.53], 0.022, 'plank', { sides: 5 });
    for (let i = 1; i < 9; i++) rod(k, g, [-0.13, i * 0.25, 0.72 - i * 0.0202], [0.13, i * 0.25, 0.72 - i * 0.0202], 0.014, 'plank', { sides: 4 });
    // the platform: a boarded breastwork with a gap at the ladder
    for (const s of [-1, 1]) board(k, g, 1.2, 0.07, 0.08, 'woodDark', [0, H - 0.05, s * 0.46]);
    k.planks(1.3, 1.24, 'plank', { at: [0, H + 0.01, 0], board: 0.18, parent: g });
    const y = H + 0.01 + k.chunk(0.04);
    for (const [x, z] of ring) board(k, g, 0.065, 0.88, 0.065, 'woodDark', [x * 0.53, y, z * 0.53]);
    const side = (turn, off, gaps) => {
      const f = group(g, [0, y, 0], [0, turn, 0]);
      for (let i = 0; i < 7; i++) if (!gaps.includes(i)) board(k, f, 0.135, 0.3 + k.rand() * 0.06 + k.jit(0.02), 0.03, i % 2 ? 'wood' : 'plank', [-0.465 + i * 0.155, 0, off], [0, 0, k.jit(0.03)]);
      board(k, f, 1.1, 0.045, 0.05, 'woodDark', [0, 0.36, off - 0.012]);
    };
    side(0, 0.56, [3]);
    side(Math.PI / 2, 0.56, []);
    side(Math.PI, 0.56, []);
    side(-Math.PI / 2, 0.56, []);
    // a cone of thatch in fringed rings, a lantern under it, a pennant over it
    const eave = y + 0.88;
    const R = 0.84;
    const tall = 0.72 * k.style.roofPitch;
    k.cone(R * 0.93, tall, 'thatchDark', { at: [0, eave, 0], sides: 10, parent: g });
    for (let i = 0; i < 4; i++) {
      const v = [0, 0.25, 0.49, 0.7][i];
      const r = R * (1 - v) + 0.03; // each ring stands off the one below
      const star = Array.from({ length: 20 }, (_, j) => { const q = r * (j % 2 ? 0.95 : 1) * (1 - k.rand() * (0.05 + 0.05 * wear(k))); return [q * Math.cos(j * 0.314), q * Math.sin(j * 0.314)]; });
      const h = tall * (i < 3 ? 0.36 : 0.33);
      k.extrude(star, h, i % 2 ? 'thatchDark' : 'thatch', { taper: i < 3 ? (R * (1 - v - h / tall)) / r : 0.05, at: [0, eave + v * tall + h / 2 - 0.02, 0], rot: [-Math.PI / 2, 0, i * 0.2], parent: g });
    }
    lantern(k, k.swing(group(g, [0, eave + 0.02, 0]), 0.2, 'x'), 1.3);
    k.cyl(0.02, 0.028, 0.62, 'woodDark', { at: [0, eave + tall - 0.08, 0], sides: 5, parent: g });
    const pen = k.extrude([[0, 0], [0.24, 0.02], [0.5, 0.1], [0.24, 0.17], [0, 0.2]], 0.016, 'accent', { at: [0, eave + tall + 0.3, 0], rot: [0, 0.7, 0], parent: g });
    k.swing(pen, 0.35);
    return g;
  } },
  // stakes across x: whole; mended with a hatch cover and a round shield; stove in
  { name: 'palisade', kind: 'structure', variants: 3, footprint: [1, 0.4], build(k) {
    const g = group();
    const form = k.variant % 3;
    const n = Math.max(5, Math.round(0.6 / k.chunk(0.085)));
    const r = 0.5 / n;
    for (let i = 0; i < n; i++) {
      const x = -0.5 + r + 2 * r * i;
      const broken = form === 2 && (i === n - 2 || i === n - 3);
      const h = broken ? 0.42 + 0.2 * k.rand() : 1.02 + k.rand() * (0.16 + 0.12 * k.style.jitter);
      const f = group(g, [x, 0, k.jit(0.012)], [k.jit(0.03), k.rand() * 3, k.jit(0.03)]);
      k.cyl(r * 0.94, r, h, i % 2 ? 'wood' : 'woodDark', { sides: 7, parent: f });
      if (broken) k.hull([[-r * 0.8, h, -r * 0.5], [r * 0.8, h, -r * 0.5], [0, h, r * 0.8], [r * 0.5, h + 0.13, 0], [-r * 0.6, h + 0.05, 0]], 'plank', { parent: f });
      else k.cyl(0.008, r * 0.94, r * 2.6, 'plank', { at: [0, h, 0], sides: 7, parent: f });
    }
    // rails back and front, lashed on with rope
    for (const [y, z] of [[0.3, r], [0.78, r], [0.34, -r], [0.8, -r]]) board(k, g, 1, 0.07, 0.05, 'woodDark', [0, y, z + Math.sign(z) * 0.018]);
    for (const x of [-0.25, 0.25]) for (const y of form === 2 && x > 0 ? [0.28] : [0.28, 0.76]) board(k, g, 0.055, 0.11, 2 * r + 0.13, 'rope', [x, y, 0]);
    if (form === 1) {
      for (let i = 0; i < 3; i++) board(k, g, 0.5, 0.11, 0.03, 'plank', [-0.1, 0.36 + i * 0.13, r + 0.055], [0, 0, k.jit(0.04)]);
      const f = group(g, [0.22, 0.82, r + 0.06], [Math.PI / 2, 0, 0]);
      k.cyl(0.13, 0.14, 0.035, 'accent', { sides: 10, parent: f });
      k.cyl(0.02, 0.05, 0.06, 'gold', { sides: 7, parent: f });
    }
    if (form === 2) rod(k, g, [0.42, 0, 0.17], [0.0, 0.92, 0.1], r * 0.7, 'plank', { sides: 6 }); // a prop
    return g;
  } },
  // deck at 16 cm, open sides; stands on the seabed
  { name: 'pier', kind: 'structure', footprint: [1, 3], base: -0.12, bob: false, collider: walkway({ width: 0.9, length: 3, deck: 0.16 }), build(k) {
    const g = group();
    const t = k.chunk(0.04);
    const deck = 0.28; // 16 cm over the ground once lowered to the bed
    k.planks(0.9, 3, 'plank', { at: [0, deck - t, 0], board: 0.15, parent: g });
    for (const x of [-0.36, 0.36]) board(k, g, 0.08, 0.09, 2.96, 'woodDark', [x, deck - t - 0.085, 0]);
    const r = k.chunk(0.05);
    const zs = [-1.36, -0.45, 0.45, 1.36];
    const tops = [];
    for (const s of [-1, 1]) for (const z of zs) {
      const h = deck + 0.26 + k.rand() * 0.12;
      const f = group(g, [s * 0.47, 0, z], [k.jit(0.03), 0, k.jit(0.03)]);
      k.cyl(r * 0.92, r, h, 'woodDark', { sides: 8, parent: f });
      k.cyl(r * 0.5, r * 0.92, 0.03, 'plank', { at: [0, h, 0], sides: 8, parent: f });
      if (z > 0) k.cyl(r * 1.22, r * 1.22, 0.07, 'rope', { at: [0, h - 0.11, 0], sides: 8, parent: f });
      tops.push([s * 0.47, h - 0.07, z]);
    }
    // cross-ties below, a slack rope along one side, a fender, a coil, a lamp at the end
    for (const z of zs) board(k, g, 0.96, 0.06, 0.06, 'woodDark', [0, deck - t - 0.13, z]);
    for (let i = 4; i < 7; i++) {
      const [a, b] = [tops[i], tops[i + 1]];
      const mid = [0.49, Math.min(a[1], b[1]) - 0.12, (a[2] + b[2]) / 2];
      rod(k, g, a, mid, 0.014, 'rope', { sides: 5 });
      rod(k, g, mid, b, 0.014, 'rope', { sides: 5 });
    }
    k.torus(0.085, 0.022, 'rope', { at: [-0.24, deck + 0.018, 0.95], rot: [Math.PI / 2, 0, 0], sides: 10, parent: g });
    k.torus(0.055, 0.02, 'rope', { at: [-0.24, deck + 0.045, 0.95], rot: [Math.PI / 2, 0, 0], sides: 8, parent: g });
    const [lx, , lz] = tops[3];
    rod(k, g, [lx, deck, lz], [lx, deck + 0.84, lz], k.chunk(0.026), 'woodDark');
    rod(k, g, [lx - 0.03, deck + 0.8, lz], [lx + 0.24, deck + 0.8, lz], k.chunk(0.018), 'woodDark', { sides: 5 });
    lantern(k, k.swing(group(g, [lx + 0.2, deck + 0.8, lz]), 0.25, 'x'), 1.2);
    return g;
  } },

  // ---------- nature ----------
  // a tall one leaning out, a pair from one root, a young one: the undergrowth
  { name: 'palm', kind: 'nature', sway: true, variants: 3, footprint: [1.5, 1.5], shape: 'cylinder', collider: [0.34, 0.9, 0.34], build(k) {
    const g = group();
    const form = k.variant % 3;
    if (form === 0) nuts(k, palm(k, g, { h: 2 + k.rand() * 0.2, lean: 0.42, turn: 0.7, at: [-0.04, 0, 0.03] }));
    if (form === 1) {
      nuts(k, palm(k, g, { h: 1.75, lean: 0.24, turn: 0.4, fronds: 5, reach: 0.52, notches: 2, at: [0.05, 0, 0] }));
      palm(k, g, { h: 1.15, lean: 0.26, turn: 0.4 + Math.PI, fronds: 4, reach: 0.46, notches: 2, at: [-0.05, 0, 0.03] });
    }
    if (form === 2) palm(k, g, { h: 1.05, lean: 0.05, turn: k.rand() * 6, fronds: 9, reach: 0.58 });
    return g;
  } },
  // boulders grown together; a sea stack with a tuft on its head; a flat skerry with a starfish
  { name: 'rock', kind: 'nature', variants: 3, footprint: [1, 1], shape: 'hull', build(k) {
    const g = group();
    const form = k.variant % 3;
    if (form === 0) {
      boulder(k, g, [-0.08, 0], [0.4, 0.42, 0.34]);
      boulder(k, g, [0.28, 0.2], [0.24, 0.22, 0.22]);
      boulder(k, g, [-0.3, 0.3], [0.13, 0.12, 0.12], 'stoneDark');
    } else if (form === 1) {
      boulder(k, g, [0, 0], [0.44, 0.34, 0.4], 'stoneDark');
      // weathered blocks piled up out of true, each a ring of points under a smaller one
      const block = (x, z, rr, y0, y1, role, top = 0.72) => k.hull([[y0, 0.85], [y0 + (y1 - y0) * 0.45, 1], [y1, top]].flatMap(([y, q]) => Array.from({ length: 7 }, (_, i) => {
        const a = i * 0.898 + k.rand() * 0.5;
        return [x + rr * q * (0.85 + 0.2 * k.rand()) * Math.cos(a), y + (k.rand() - 0.5) * 0.06, z + rr * q * (0.85 + 0.2 * k.rand()) * Math.sin(a)];
      })), role, { parent: g });
      block(0, 0, 0.34, 0.12, 0.58, 'stone');
      block(0.05, -0.03, 0.25, 0.52, 0.84, 'stoneDark');
      block(0.02, 0.02, 0.29, 0.78, 1.08, 'stone', 0.8);
      block(0.03, 0.02, 0.26, 1.04, 1.16, 'grass', 0.6);
      for (let i = 0; i < 2; i++) k.tuft('foliageDark', { at: [0.02 + i * 0.09, 1.13, i * 0.06], h: 0.16, parent: g });
    } else {
      boulder(k, g, [0, 0.05], [0.5, 0.2, 0.36]);
      boulder(k, g, [-0.2, -0.22], [0.26, 0.3, 0.22], 'stoneDark');
      boulder(k, g, [0.36, -0.2], [0.14, 0.13, 0.13]);
    }
    return g;
  } },

  // ---------- props ----------
  // seven parts in two colours, the lid a node of its own hinged at the back
  { name: 'chest', kind: 'prop', footprint: [0.6, 0.5], build(k) {
    const g = group();
    const [w, h, d] = [0.52, 0.25, 0.33];
    const box = board(k, g, w, h, d, 'accent', [0, 0, 0]);
    // hollow; boards parted by grooves front and back, and standing on a plinth
    k.carve(box, board(k, g, w - 0.07, h, d - 0.07, 'accent', [0, 0.05, 0]), ...[-1, 1].flatMap((s) => [0.075, 0.155].map((y) => board(k, g, w + 0.1, 0.012, 0.02, 'accent', [0, y, s * (d / 2)]))));
    for (const x of [-0.18, 0.18]) k.extrude([[-d / 2 - 0.014, 0], [d / 2 + 0.014, 0], [d / 2 + 0.014, h + 0.008], [d / 2 - 0.04, h + 0.008], [d / 2 - 0.04, 0.03], [-d / 2 + 0.03, 0.03], [-d / 2 + 0.03, h - 0.01], [-d / 2 - 0.014, h - 0.01]], 0.055, 'gold', { at: [x, 0, 0], rot: [0, -Math.PI / 2, 0], parent: g });
    // a hoard: coins heaped to one side, a cup and an ingot on top of it
    const coins = [];
    for (let i = 0; i < 12; i++) {
      const [x, z] = [(k.rand() - 0.5) * 0.36, (k.rand() - 0.5) * 0.2];
      const c = k.cyl(0.034, 0.034, 0.012, 'gold', { at: [x, 0.265 - 0.7 * (x - 0.04) ** 2 - 1.6 * z * z, z], rot: [k.rand() - 0.5, 0, k.rand() - 0.5], sides: 7, parent: g });
      coins.push(c);
    }
    const heap = [0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2, 3, 4].map((j) => [(i / 4 - 0.5) * (w - 0.075), (j / 4 - 0.5) * (d - 0.075)]));
    coins.push(k.hull(heap.flatMap(([x, z]) => [[x, 0.26 - 0.7 * (x - 0.04) ** 2 - 1.6 * z * z, z], [x, 0.06, z]]), 'gold', { parent: g }));
    join(k, g, coins, 'gold');
    k.lathe([[0, 0], [0.036, 0], [0.012, 0.04], [0.046, 0.075], [0.05, 0.13], [0, 0.11]], 'gold', { at: [0.13, 0.235, 0.0], rot: [0.12, 0, -0.2], parent: g });
    k.extrude([[-0.05, -0.05], [0.05, -0.05], [0.05, 0.03], [0.022, 0.06], [-0.022, 0.06], [-0.05, 0.03]], 0.035, 'gold', { at: [0, h - 0.045, d / 2 + 0.012], parent: g });
    // the lid: a coopered half barrel, hollow, thrown back on its hinge
    const r = d / 2;
    const curve = (q, y0) => Array.from({ length: 7 }, (_, i) => [r - q * Math.cos((i / 6) * Math.PI), y0 + q * 0.72 * Math.sin((i / 6) * Math.PI)]);
    const lid = k.extrude([[0, 0], ...curve(r, 0.035), [2 * r, 0]], w, 'accent', { at: [0, h, -r], rot: [0, -Math.PI / 2, 1.75], parent: g });
    k.carve(lid, k.extrude([[0.035, -0.05], ...curve(r - 0.035, 0.03), [2 * r - 0.035, -0.05]], w - 0.07, 'accent', { parent: lid }),
      ...[-0.2, -0.07, 0.07, 0.2].map((z) => k.extrude([...curve(r + 0.05, 0.03), ...curve(r - 0.01, 0.035).reverse()], 0.014, 'accent', { at: [0, 0, z], parent: lid })));
    k.joint('lid', lid, { axis: 'z', range: [-1.75, 0] }); // built open; the minimum shuts it
    return g;
  } },
  // staves and hoops: closed with a tap; open, full of limes; under a tied cloth
  { name: 'barrel', kind: 'prop', variants: 3, footprint: [0.5, 0.5], shape: 'cylinder', collider: [0.42, 0.52, 0.42], dynamic: true, build(k) {
    const g = group();
    const form = k.variant % 3;
    cask(k, g, { open: form === 1, hoops: form === 2 ? 3 : 4 });
    if (form === 0) {
      rod(k, g, [0, 0.13, 0.19], [0, 0.12, 0.25], 0.018, 'gold', { sides: 6 });
      board(k, g, 0.012, 0.05, 0.02, 'gold', [0, 0.13, 0.235]);
    }
    if (form === 1) for (let i = 0; i < 9; i++) k.blob(0.05, i % 3 ? 'foliage' : 'flower', { at: i < 7 ? [0.095 * Math.cos(i * 0.9), 0.44 + 0.02 * k.rand(), 0.095 * Math.sin(i * 0.9)] : [(i - 7.5) * 0.08, 0.49, 0.01], detail: 0, lumpy: 0, parent: g });
    if (form === 2) {
      const skirt = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 0.236 : 0.214; return [r * Math.cos(i * 0.3927), r * Math.sin(i * 0.3927)]; });
      k.extrude(skirt, 0.13, 'sail', { taper: 0.82, at: [0, 0.445, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
      k.cone(0.18, 0.04, 'sail', { at: [0, 0.505, 0], parent: g });
      k.cyl(0.212, 0.216, 0.03, 'rope', { at: [0, 0.445, 0], parent: g });
    }
    return g;
  } },
  // a braced crate; one prised open on its bottles
  { name: 'crate', kind: 'prop', variants: 2, footprint: [0.5, 0.5], dynamic: true, build(k) {
    const g = group();
    const s = 0.42;
    const open = k.variant % 2 === 1;
    const h = open ? 0.34 : s;
    const box = board(k, g, s, h, s, 'wood', [0, 0, 0]);
    // the boards' gaps
    const gaps = [0.33, 0.66].flatMap((v) => [1, -1].flatMap((m) => [board(k, g, s + 0.1, 0.014, 0.024, 'wood', [0, v * h, m * (s / 2)]), board(k, g, 0.024, 0.014, s + 0.1, 'wood', [m * (s / 2), v * h, 0])]));
    if (open) gaps.push(board(k, g, s - 0.06, h, s - 0.06, 'wood', [0, 0.17, 0]));
    k.carve(box, ...gaps);
    const b = 0.055;
    for (let i = 0; i < 4; i++) {
      const f = group(g, [0, 0, 0], [0, (i * Math.PI) / 2, 0]);
      board(k, f, b, h + 0.012, b, 'plank', [s / 2 - 0.014, -0.0, s / 2 - 0.014]);
      for (const y of [0, h - b + 0.012]) board(k, f, s - b, b, 0.026, 'plank', [0, y, s / 2 + 0.002]);
      if (!open) k.extrude([[-0.17, 0.06], [-0.12, 0.06], [0.17, 0.35], [0.17, 0.37], [0.12, 0.37], [-0.17, 0.09]], 0.022, 'plank', { at: [0, 0, s / 2 + 0.002], parent: f });
    }
    if (open) {
      board(k, g, s - 0.07, 0.05, s - 0.07, 'thatch', [0, 0.17, 0]);
      for (let i = 0; i < 6; i++) k.lathe([[0, 0], [0.042, 0], [0.042, 0.13], [0.014, 0.18], [0.014, 0.25], [0, 0.25]], i % 3 ? 'shutter' : 'accent', { at: [-0.11 + (i % 3) * 0.11, 0.18, i < 3 ? -0.07 : 0.07], rot: [k.jit(0.12), 0, k.jit(0.12)], parent: g });
      board(k, g, s, 0.026, 0.13, 'plank', [0.05, 0.02, s / 2 + 0.045], [1.25, 0, 0.06]);
    }
    return g;
  } },
  // a naval gun on a stepped carriage, trucks under it, shot beside it
  { name: 'cannon', kind: 'prop', footprint: [1, 1], build(k) {
    const g = group();
    const step = [[-0.4, 0.07], [0.27, 0.07], [0.27, 0.3], [0.1, 0.34], [0.02, 0.34], [0.0, 0.26], [-0.16, 0.26], [-0.18, 0.19], [-0.32, 0.19], [-0.34, 0.13], [-0.4, 0.13]];
    for (const s of [-1, 1]) k.extrude(step, 0.055, 'wood', { at: [s * 0.13, 0, 0], rot: [0, -Math.PI / 2, 0], parent: g });
    board(k, g, 0.22, 0.05, 0.6, 'woodDark', [0, 0.08, -0.07]);
    for (const [z, r] of [[0.17, 0.095], [-0.27, 0.08]]) {
      rod(k, g, [-0.24, r, z], [0.24, r, z], 0.026, 'metal');
      for (const s of [-1, 1]) {
        k.cyl(r, r, 0.055, 'woodDark', { at: [s * 0.2 - 0.0275, r, z], rot: [0, 0, -Math.PI / 2], sides: 10, parent: g });
        k.cyl(r * 0.45, r * 0.45, 0.07, 'metal', { at: [s * 0.205 - 0.035, r, z], rot: [0, 0, -Math.PI / 2], sides: 6, parent: g });
      }
    }
    const gun = group(g, [0, 0.36, 0.05], [Math.PI / 2 - 0.09, 0, 0]);
    const barrel = k.lathe([[0, -0.45], [0.035, -0.44], [0.038, -0.4], [0.02, -0.38], [0.06, -0.365], [0.112, -0.34], [0.118, -0.31], [0.104, -0.3], [0.1, -0.12], [0.108, -0.115], [0.108, -0.09], [0.094, -0.08], [0.08, 0.34], [0.1, 0.38], [0.1, 0.43], [0.085, 0.45], [0, 0.45]], 'metal', { parent: gun });
    k.carve(barrel, k.cyl(0.05, 0.05, 0.3, 'metal', { at: [0, 0.3, 0], sides: 9, parent: gun }));
    k.cyl(0.106, 0.106, 0.03, 'gold', { at: [0, -0.215, 0], parent: gun });
    rod(k, gun, [-0.17, 0, 0.0], [0.17, 0, 0.0], 0.026, 'metal');
    // a pyramid of shot
    for (const [x, y, z] of [[0, 0.05, 0], [0.1, 0.05, 0], [0.05, 0.05, 0.087], [0.05, 0.13, 0.03]]) k.blob(0.05, 'metal', { at: [0.32 + x, y, 0.16 + z], detail: 1, lumpy: 0, parent: g });
    return g;
  } },
  // bow to +z, like the ship
  { name: 'rowboat', kind: 'prop', footprint: [0.75, 1.5], base: -0.15, build(k) {
    const g = group();
    const sheerline = [[-0.72, 0.2], [-0.45, 0.29], [-0.05, 0.325], [0.32, 0.26], [0.56, 0.14], [0.74, 0.012]];
    const pts = (y, s, dz) => sheerline.flatMap(([z, x]) => [-1, 1].map((m) => [m * x * s, y + (y > 0 ? 0.14 * z * z : 0), z * dz]));
    const hull = k.hull([...pts(-0.15, 0.35, 0.8), ...pts(-0.05, 0.78, 0.92), ...pts(0.13, 1, 1)], 'wood', { parent: g });
    k.carve(hull, k.hull([...pts(-0.03, 0.62, 0.86), ...pts(0.03, 0.84, 0.92), ...pts(0.13, 0.9, 0.95), ...pts(0.4, 0.92, 0.95)], 'wood', { parent: g }));
    // a painted sheer strake with its rubbing band
    const band = (y0, y1, s0, s1, role) => {
      const part = k.hull([...pts(y0, s0, 1.005), ...pts(y1, s1, 1.012)], role, { parent: g });
      k.carve(part, k.hull([...pts(-0.05, 0.9, 0.95), ...pts(0.5, 0.92, 0.95)], role, { parent: g }));
    };
    band(0.07, 0.125, 1.0, 1.04, 'paint');
    band(0.125, 0.155, 1.07, 1.07, 'accent');
    for (const z of [-0.4, 0, 0.36]) board(k, g, 2 * (z > 0.3 ? 0.16 : z ? 0.22 : 0.26), 0.03, 0.12, 'plank', [0, 0.06, z]);
    for (const z of [-0.2, 0.2]) board(k, g, 0.36, 0.02, 0.035, 'woodDark', [0, -0.03, z]);
    board(k, g, 0.2, 0.015, 1.0, 'plank', [0, -0.03, -0.05]);
    // oars shipped across the thwarts
    for (const s of [-1, 1]) {
      const [a, b] = [[s * 0.13, 0.1, -0.42], [s * 0.08, 0.12, 0.5]];
      rod(k, g, a, b, 0.014, 'plank', { sides: 5 });
      board(k, g, 0.075, 0.012, 0.22, 'accent', [s * 0.13, 0.098, -0.5], [0, -s * 0.05, 0]);
    }
    k.torus(0.05, 0.016, 'rope', { at: [0, 0.105, 0.0], rot: [Math.PI / 2, 0, 0], sides: 8, parent: g });
    return g;
  } },
  { name: 'jolly-roger', kind: 'prop', footprint: [1, 0.5], collider: [{ shape: 'cylinder', size: [0.5, 2, 0.5], at: [-0.3, 1, 0] }], build(k) {
    const g = group();
    // an old spar wedged in a cairn
    for (const [a, r] of [[0.3, 0.13], [2.3, 0.12], [4.3, 0.14]]) boulder(k, g, [-0.3 + 0.1 * Math.cos(a), 0.1 * Math.sin(a)], [r, 0.16, r], r > 0.125 ? 'stone' : 'stoneDark');
    rod(k, g, [-0.3, 0, 0], [-0.3, 2.05, 0], k.chunk(0.028), 'woodDark', { r2: k.chunk(0.018) });
    k.blob(0.045, 'gold', { at: [-0.3, 2.07, 0], detail: 1, lumpy: 0, parent: g });
    for (const y of [1.36, 1.92]) k.cyl(k.chunk(0.034), k.chunk(0.034), 0.04, 'rope', { at: [-0.3, y, 0], sides: 7, parent: g });
    flag(k, group(g, [-0.29, 1.42, 0]), 0.74, 0.5, 0.35);
    return g;
  } },
  { name: 'torch', kind: 'prop', footprint: [0.3, 0.3], collider: [0.12, 1.3, 0.12], light: true, build(k) {
    const g = group();
    const r = k.chunk(0.028);
    const lean = [k.jit(0.04), 1.02, k.jit(0.04)];
    rod(k, g, [0, 0, 0], lean, r * 1.25, 'woodDark', { r2: r });
    boulder(k, g, [0.05, 0.03], [0.09, 0.08, 0.08]);
    boulder(k, g, [-0.06, -0.02], [0.08, 0.06, 0.08], 'stoneDark');
    // an iron cage round a pitch-soaked head, a rag tied below
    const f = group(g, lean);
    k.cyl(r * 1.3, r * 1.3, 0.07, 'accent', { at: [0, -0.16, 0], sides: 7, parent: f });
    k.cyl(0.05, 0.035, 0.1, 'thatchDark', { at: [0, -0.02, 0], sides: 7, parent: f });
    for (const [y, q] of [[-0.03, 0.055], [0.09, 0.088]]) k.torus(q, 0.01, 'metal', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], sides: 8, parent: f });
    for (let i = 0; i < 4; i++) rod(k, f, [0.05 * Math.cos(i * 1.571), -0.04, 0.05 * Math.sin(i * 1.571)], [0.1 * Math.cos(i * 1.571), 0.14, 0.1 * Math.sin(i * 1.571)], 0.009, 'metal', { sides: 4 });
    k.flame(0.075, 0.28, 'flame', { at: [0, 0.07, 0], parent: f });
    return g;
  } },
  // a pot over a driftwood fire in a ring of stones
  { name: 'campfire', kind: 'prop', footprint: [1, 1], shape: 'cylinder', collider: [0.8, 0.7, 0.8], light: { range: 5, intensity: 4 }, build(k) {
    const g = group();
    for (let i = 0; i < 8; i++) boulder(k, g, [0.32 * Math.cos(i * 0.785), 0.32 * Math.sin(i * 0.785)], [0.095 + 0.02 * k.rand(), 0.09 + 0.04 * k.rand(), 0.09], i % 3 ? 'stone' : 'stoneDark');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.4;
      rod(k, g, [0.25 * Math.cos(a), 0.035, 0.25 * Math.sin(a)], [-0.05 * Math.cos(a), 0.14, -0.05 * Math.sin(a)], 0.036, i % 2 ? 'wood' : 'woodDark');
    }
    k.flame(0.15, 0.3, 'flame', { tongues: 3, at: [0, 0.08, 0], parent: g });
    // two forked poles and a spit, the pot on its chain
    const H = 0.82;
    for (const s of [-1, 1]) {
      rod(k, g, [s * 0.46, 0, 0], [s * 0.42, H, 0], k.chunk(0.022), 'woodDark');
      rod(k, g, [s * 0.424, H - 0.08, 0], [s * 0.42, H + 0.05, 0.07], k.chunk(0.014), 'woodDark', { sides: 5 });
    }
    rod(k, g, [-0.52, H, 0.01], [0.52, H, 0.01], k.chunk(0.016), 'plank');
    rod(k, g, [0, H - 0.16, 0.01], [0, H, 0.01], 0.009, 'metal', { sides: 4 });
    k.lathe([[0, 0], [0.08, 0.01], [0.125, 0.07], [0.115, 0.14], [0.12, 0.18], [0.1, 0.18], [0, 0.15]], 'metal', { at: [0, H - 0.36, 0.01], parent: g });
    k.torus(0.1, 0.008, 'metal', { at: [0, H - 0.22, 0.01], sides: 6, parent: g });
    k.smoke('smoke', { at: [0, H - 0.18, 0.01], r: 0.06, rise: 0.75, puffs: 3, parent: g });
    return g;
  } },
];

/** A 10×10 cove: the hideout under the palms at the back, the beach, the ship at her pier, guns on the headland. */
export function layout(place) {
  // the shoreline runs down the map in steps two cells wide, which the shore tiles round off
  const coast = [2, 4, 6, 7, 7]; // columns of water in rows 5…9
  const sea = (x, z) => z >= 5 && x < coast[Math.min(z, 9) - 5];
  const jungle = (x, z) => z <= 1 || (z === 2 && (x === 0 || x >= 7)) || (x === 9 && z <= 5);
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(sea, x, z);
      // a variant and a quarter turn picked by the cell, so neighbours differ: waves, tide lines, tufts
      const h = Math.imul(x + 1, 73856093) ^ Math.imul(z + 1, 19349663);
      const turn = ((h >>> 4) % 4) * (Math.PI / 2);
      if (shore?.[0] === 'tile-water') place(['tile-water', 'tile-water-2', 'tile-water-3', 'tile-water-4'][(h >>> 0) % 4], [x, z], turn);
      else if (shore) place(shore[0], [x, z], shore[1]);
      else if (jungle(x, z)) place(['tile-grass', 'tile-grass-2', 'tile-grass-3'][(h >>> 3) % 3], [x, z], turn);
      else place(['tile-sand', 'tile-sand-3', 'tile-sand', 'tile-sand-3', 'tile-sand-2'][(h >>> 3) % 5], [x, z], turn);
    }
  // the hideout, its back to a stockade
  for (let x = 0; x < 10; x++) place('palisade', [x, -0.25]);
  for (const z of [0.3, 1.3]) place('palisade', [-0.25, z], Math.PI / 2);
  place('tavern', [2.75, 1.4]);
  place('shack', [5.85, 1.45]);
  place('shack', [8.45, 4.1]);
  place('shack', [0.65, 3.35]);
  place('watchtower', [8.1, 1.05]);
  // the ship at her pier, the wind in her sails toward the camera
  place('pier', [3, 6.05]);
  place('ship', [2.75, 8.35], Math.PI / 2);
  place('rowboat', [6, 8.75], 0.35);
  // the battery on the headland
  for (const [x, z] of [[7.75, 7.3], [7.95, 8.7]]) place('cannon', [x, z], -Math.PI / 4);
  place('jolly-roger', [9.1, 7.6], 0.3);
  // the fire, the loot, the cargo
  place('campfire', [5.5, 4.25], 0.6);
  place('chest', [6.55, 4.75], -0.5);
  for (const [x, z, turn, y] of [[4.1, 5.05, 0.2], [4.65, 5.3, 1.1], [4.15, 5.05, 0.5, 0.43], [8.9, 8.6, 0.3], [1.75, 3.2, 0.4]]) place('crate', [x, z], turn, y);
  for (const p of [[4.6, 1.9], [4.75, 2.4], [3.75, 4.5], [8.75, 7.9], [9.3, 8.25], [7.1, 4.2]]) place('barrel', p, p[0]);
  for (const p of [[4.55, 3.2], [2.05, 4.95], [7.05, 6.25]]) place('torch', p);
  // palms: tall, paired, young, in turn
  for (const [x, z] of [[4.35, 0.55], [0.35, 1.75], [6.9, 2.7], [9.3, 2.45], [9.35, 5.7], [9.45, 0.5], [0.5, 0.6], [6.95, 0.6], [4.55, 0.95]]) place('palm', [x, z], x * 2);
  place('rock-2', [0.75, 6.25], 0.4, -0.12);
  place('rock-3', [0.1, 9.2], 1, -0.12);
  place('rock', [6.75, 9.2], 2, -0.06);
  place('rock', [9.2, 6.7], 0.5);
  place('rock-3', [5.35, 6.05], 0.3, -0.06);
}
