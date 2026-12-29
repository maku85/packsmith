// Theme: lofoten. A row of red rorbuer (fishermen's cabins) on piles over a winter fjord, after a
// photo of the Lofoten islands by Daniel Diemer. Metres, 1 m grid, origin at the footprint's centre.
// What stands in the sea (rorbu, jetty, skerry) is built up from y = 0 and then lowered onto the
// SEABED by its `base`; `bob: false` keeps it from rocking like a boat.
import * as THREE from 'three';
import { shoreAt, walkway } from '../src/kit.js';

const SEABED = -0.12; // where piles stand, below the snow (y = 0) and the water (y = -0.05)
const FLOOR = 0.8; // a rorbu's floor above the seabed: its piles are two thirds as tall as its walls
const DECK = FLOOR + SEABED; // the same floor above the snow: colliders are not lowered with the parts

const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  parent?.add(g);
  return g;
};
/** A thin board, never rounded. */
const board = (k, g, w, h, d, role, at, rot = [0, 0, 0]) => k.box(w, h, d, role, { at, rot, sharp: true, parent: g });
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/**
 * A window set into a wall: white frame with cols × rows panes, glass behind. at: the middle of
 * its foot on the wall's face, turn: the way the face looks (0: +z). Its cutter goes in `holes`.
 */
function pane(k, g, holes, at, w, h, { turn = 0, cols = 2, rows = 2 } = {}) {
  const f = group(g, at, [0, turn, 0]);
  const t = k.chunk(0.022);
  holes.push(board(k, f, w, h, 0.1, 'trim', [0, 0, 0]));
  board(k, f, w, h, 0.03, 'glass', [0, 0, -0.027]);
  const [cw, ch] = [(w - t * (cols - 1)) / cols, (h - t * (rows - 1)) / rows];
  const open = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const [x, y] = [-w / 2 + c * (cw + t), r * (ch + t)];
    open.push(rect(x, y, x + cw, y + ch));
  }
  k.extrude(rect(-w / 2 - 0.035, -0.035, w / 2 + 0.035, h + 0.035), 0.032, 'trim', { at: [0, 0, 0.004], holes: open, parent: f });
}
/** A door 0.6 m tall, glazed in its upper half, set into a wall. */
function door(k, g, holes, at, { turn = 0, role = 'trim', w = 0.28, h = 0.6 } = {}) {
  const f = group(g, at, [0, turn, 0]);
  holes.push(board(k, f, w, h, 0.1, role, [0, 0, 0]));
  board(k, f, w, h, 0.03, role, [0, 0, -0.035]);
  board(k, f, w * 0.62, h * 0.4, 0.02, 'glass', [0, h * 0.48, -0.025]);
  k.extrude([[-w / 2 - 0.03, 0], [w / 2 + 0.03, 0], [w / 2 + 0.03, h + 0.03], [-w / 2 - 0.03, h + 0.03]], 0.04, 'trim', { holes: [rect(-w / 2, 0.012, w / 2, h)], parent: f });
}

/**
 * A gabled house body, ridge along z: walls w × d, eaves at `h` above its foot, slate roof in
 * courses, white bargeboards. Returns the walls (to carve) and slope(side): a frame on that slope,
 * x along the ridge, z down the slope from the ridge, y out of the roof.
 */
function house(k, g, { w, d, h, wall, roofs = ['roof', 'roof'], over = 0.1, front = 0.12 }) {
  const p = k.style.roofPitch;
  const half = w / 2;
  const soft = k.style.round > 0.3 ? { round: 0.05 } : {};
  const walls = k.extrude([[-half, 0], [half, 0], [half, h], [0, h + half * p], [-half, h]], d, wall, { ...soft, parent: g });
  const e = half + over;
  const lean = Math.hypot(1, p);
  const chevron = (lo, hi) => {
    const y = (x) => h + (half - Math.abs(x)) * p;
    return [[-e, y(e) + lo], [0, y(0) + lo], [e, y(e) + lo], [e, y(e) + hi], [0, y(0) + hi], [-e, y(e) + hi]];
  };
  const t = k.chunk(0.045) * lean;
  const len = d + 2 * front;
  k.extrude(chevron(-0.005, t), len - 0.04, 'roof', { parent: g });
  for (const s of [-1, 1]) k.extrude(chevron(-0.05, t + 0.035), 0.035, 'trim', { at: [0, 0, s * (len / 2 - 0.01)], parent: g });
  const slope = (s) => group(group(g, [0, h + half * p + t, 0], [0, (s * Math.PI) / 2, 0]), [0, 0, 0], [Math.atan(p), 0, 0]);
  const run = e * lean;
  [-1, 1].forEach((s, i) => k.shingles(len - 0.05, run, roofs[i], { row: 0.27, parent: slope(s) }));
  board(k, g, 0.09, 0.05, len - 0.04, 'roof', [0, h + half * p + t, 0]);
  return { walls, slope, run, top: h + half * p + t };
}
/** How far k.shingles' courses stand off a slope() frame. */
const shingled = (k) => k.chunk(0.04) + 0.015;
/** A sheet lying on a slope() frame, `thick` above its shingles: outline in [along the ridge, down the slope]. */
const lay = (k, frame, outline, thick, role, holes) =>
  k.extrude(outline.map(([x, z]) => [x, -z]), thick + shingled(k), role, { at: [0, (thick + shingled(k)) / 2, 0], rot: [-Math.PI / 2, 0, 0], ...(holes && { holes: holes.map((o) => o.map(([x, z]) => [x, -z])) }), parent: frame });

/** Pickets from y0 to y1 on the line a → b ([x, z]), green with algae up to `tide`. */
function pickets(k, g, a, b, y0, y1, { gap = 0.11, tide = 0 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.round(len / gap));
  const f = group(g, [a[0], 0, a[1]], [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
  for (let i = 0; i <= n; i++) {
    const x = (len * i) / n;
    const at = tide ? tide + k.jit(0.05) : y0;
    if (tide) board(k, f, 0.06, at - y0, 0.025, 'algae', [x, y0, 0]);
    board(k, f, 0.06, y1 - at, 0.025, 'trim', [x, at, 0]);
  }
  return { f, len };
}

export const ASSETS = [
  // ---------- tiles ----------
  { name: 'tile-snow', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'snow');
    // wind-packed swells, a shade darker
    for (let i = 0; i < 2; i++) k.blob(0.14 + k.rand() * 0.08, i ? 'snow' : 'snowShade', { at: [k.inside(0.24), -0.005, k.inside(0.24)], scale: [1.15, 0.12, 0.8], rot: [0, k.rand() * 0.6, 0], detail: 1, parent: g });
    return g;
  } },
  // the ploughed road runs along x: packed snow, two ruts, a ridge of snow on both sides
  { name: 'tile-road', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'road', -0.01);
    for (const z of [-0.17, 0.17]) board(k, g, 1, 0.004, 0.09, 'rut', [0, -0.01, z]);
    for (const s of [-1, 1]) {
      board(k, g, 1, 0.035, 0.1, 'snow', [0, -0.01, s * 0.45]);
      for (let i = 0; i < 2; i++) k.blob(0.07 + k.rand() * 0.03, 'snow', { at: [k.inside(0.36), 0.01, s * 0.4], scale: [1.2, 0.5, 0.7], detail: 1, parent: g });
    }
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 4, footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'rockDark', water: 'water' });
    return g;
  } },
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'snow', bed: 'rockDark', water: 'water' });
      return g;
    },
  })),

  // ---------- structures ----------
  // The hero: gable to the sea, a tall window up to the roof on the left, balcony over a recessed
  // porch on the right, deck behind a picket screen down to the water. Stands on the seabed.
  { name: 'rorbu', kind: 'structure', wear: true, variants: 3, footprint: [2, 3], base: SEABED, bob: false,
    collider: [
      { size: [1.5, 1.8, 2], at: [-0.2, DECK + 0.9, -0.35] },
      { size: [0.42, 0.04, 2.7], at: [0.75, DECK - 0.02, -0.05], walk: true },
      { size: [1.14, 0.04, 0.65], at: [0.38, DECK - 0.02, 0.98], walk: true },
      { size: [0.05, 0.4, 2.7], at: [0.95, DECK + 0.2, -0.05] },
      { size: [1.14, 0.4, 0.05], at: [0.38, DECK + 0.2, 1.29] },
      { size: [0.05, 0.4, 0.65], at: [-0.17, DECK + 0.2, 0.98] },
      { size: [1.14, DECK, 0.05], at: [0.38, DECK / 2, 1.3] }, // the picket screen: no way in under the terrace
    ], build(k) {
    const g = group();
    const [w, d, h, cx, cz] = [1.5, 2, 1.08, -0.2, -0.35];
    const p = k.style.roofPitch;
    const front = cz + d / 2;
    const [right, split, porch] = [cx + w / 2, cx + 0.03, 0.34]; // porch: how far its wall stands back
    const back = front - porch;
    // piles, the beams on them and the floor
    const r = k.chunk(0.042);
    for (const z of [-1.2, -0.3, 0.56]) for (const x of [-0.86, -0.18, 0.5]) k.cyl(r, r, FLOOR - 0.1, 'pile', { at: [x, 0, z], sides: 5, parent: g });
    for (const z of [-1.2, -0.3, 0.56]) k.cyl(r, r, FLOOR - 0.05, 'pile', { at: [0.9, 0, z], sides: 5, parent: g });
    for (const x of [-0.86, -0.18, 0.5]) board(k, g, 0.07, 0.08, d - 0.04, 'pile', [x, FLOOR - 0.14, cz]);
    board(k, g, 0.045, Math.hypot(0.68, 0.6), 0.03, 'pile', [-0.86, 0.06, 0.58], [0, 0, -Math.atan2(0.68, 0.6)]);
    board(k, g, w + 0.04, 0.07, d + 0.04, 'trim', [cx, FLOOR - 0.07, cz]);

    const body = group(g, [cx, FLOOR, cz]);
    const form = k.variant % 3;
    const { walls, slope, top } = house(k, body, { w, d, h, wall: 'wall', roofs: ['roof', form === 1 ? 'roofMoss' : 'roof'] });
    const holes = [];
    // the porch and the balcony over it: the front right corner cut away, a post at its corner
    holes.push(board(k, body, 1, 2.4, porch * 2, 'wall', [split - cx + 0.5, 0, d / 2]));
    board(k, g, 0.06, h - 0.02, 0.06, 'wall', [right - 0.03, FLOOR, front - 0.03]);
    const mid = (split + right) / 2;
    const span = right - split;
    const bal = FLOOR + 0.68;
    board(k, g, span, 0.05, porch, 'trim', [mid, bal, front - porch / 2]);
    pickets(k, g, [split + 0.04, front - 0.012], [right - 0.07, front - 0.012], bal + 0.05, bal + 0.22, { gap: 0.075 });
    board(k, g, span, 0.03, 0.045, 'trim', [mid, bal + 0.22, front - 0.012]);
    pickets(k, g, [right - 0.012, front - 0.1], [right - 0.012, back + 0.03], bal + 0.05, bal + 0.22, { gap: 0.09 });
    board(k, g, 0.045, 0.03, porch, 'trim', [right - 0.012, bal + 0.22, front - porch / 2]);
    // two storeys of doors and windows on the wall behind
    const face = back - cz;
    door(k, body, holes, [split - cx + 0.19, 0.01, face]);
    pane(k, body, holes, [split - cx + 0.52, 0.3, face], 0.24, 0.22);
    door(k, body, holes, [split - cx + 0.19, 0.73, face], { h: 0.5 });
    pane(k, body, holes, [split - cx + 0.49, 0.88, face], 0.18, 0.2);

    // the tall window: from the floor to under the roof, its top cut along the slope
    const [x0, x1] = [-0.42, -0.06];
    const roofAt = (x) => h + (w / 2 - Math.abs(x)) * p - 0.09;
    const tall = [[x0, 0.06], [x1, 0.06], [x1, roofAt(x1)], [x0, roofAt(x0)]];
    const bar = k.chunk(0.026);
    const steps = 4;
    const cut = [0.06 + bar, ...Array.from({ length: steps - 1 }, (_, i) => 0.06 + ((roofAt(x0) - 0.06) * (i + 1)) / steps)];
    k.extrude(tall, 0.05, 'trim', { at: [0, 0, d / 2 + 0.02], parent: body, holes: cut.map((y, i) => {
      const [a, b] = [x0 + bar, x1 - bar];
      return i < steps - 1 ? rect(a, y + bar / 2, b, cut[i + 1] - bar / 2) : [[a, y + bar / 2], [b, y + bar / 2], [b, roofAt(b) - bar], [a, roofAt(a) - bar]];
    }) });
    k.extrude(tall.map(([x, y]) => [x + (x === x0 ? 0.01 : -0.01), y + (y > 0.1 ? -0.015 : 0.01)]), 0.02, 'glass', { at: [0, 0, d / 2 + 0.008], parent: body });
    pane(k, body, holes, [-0.6, 0.26, d / 2], 0.17, 0.22);
    // the sides and the back
    const side = [-0.3, 0.1, -0.55][form];
    pane(k, body, holes, [w / 2, 0.42, side], 0.24, 0.24, { turn: Math.PI / 2 });
    pane(k, body, holes, [-w / 2, 0.42, 0.1], 0.24, 0.24, { turn: -Math.PI / 2 });
    door(k, body, holes, [0.4, 0.01, -d / 2], { turn: Math.PI });
    pane(k, body, holes, [-0.25, 0.32, -d / 2], 0.3, 0.24, { turn: Math.PI });
    pane(k, body, holes, [0, 1, -d / 2], 0.24, 0.26, { turn: Math.PI });
    k.carve(walls, ...holes);
    for (const s of [-1, 1]) board(k, body, 0.05, h - 0.06, 0.05, 'trim', [s * (w / 2 + 0.003), 0, -d / 2 - 0.003 + 0.02]); // corner boards

    // standing battens on the long walls, clear of the windows
    for (const [s, at, end] of [[1, side, face], [-1, 0.1, d / 2]])
      for (let z = -d / 2 + 0.2; z < end - 0.04; z += 0.25) if (Math.abs(z - at) > 0.18) board(k, body, 0.02, h - 0.03, 0.03, 'wall', [s * (w / 2 + 0.006), 0, z]);

    // on the roof: a black flue, a skylight
    const cz2 = [-0.45, 0.1, -0.2][form];
    board(k, body, 0.13, top + 0.2 - h - 0.2, 0.13, 'metal', [-0.18, h + 0.32, cz2]);
    const sky = slope(1);
    const sx = [0.1, -0.35, 0.3][form];
    board(k, sky, 0.3, 0.07, 0.17, 'trim', [sx, 0, 0.45]);
    board(k, sky, 0.24, 0.02, 0.11, 'glass', [sx, 0.06, 0.45]);

    // the deck: a walkway along the right side and a terrace in front of the porch
    const edge = 1.3;
    board(k, g, 0.4, 0.05, 2.7, 'deck', [0.75, FLOOR - 0.05, -0.05]);
    k.planks(0.95 - split - 0.4, edge - front - 0.03, 'deck', { at: [(split + 0.55) / 2, FLOOR - 0.045, (edge + front + 0.03) / 2], board: 0.12, parent: g });
    board(k, g, span - 0.02, 0.012, porch, 'deck', [mid, FLOOR, front - porch / 2]); // the porch floor
    // trodden snow left on it
    const snow = (pts) => k.extrude(pts.map(([x, z]) => [x, -z]), 0.03, 'snow', { at: [0, FLOOR + 0.012, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
    const n = () => k.rand() * 0.07;
    snow([[0.58, -1.36], [0.9, -1.36], [0.9, 1.24], [0.62 - n(), 1.24], [0.4 - n(), 1.2], [0.28 + n(), 1.08], [0.44 + n(), 0.93], [0.57, 0.84], [0.62 + n(), -0.2]]);
    // the white boarded rail along the walkway, a light rail with posts round the terrace
    const rail = pickets(k, g, [0.94, -1.36], [0.94, edge - 0.02], FLOOR - 0.05, FLOOR + 0.27, { gap: 0.21 });
    board(k, rail.f, rail.len, 0.035, 0.045, 'trim', [rail.len / 2, FLOOR + 0.26, 0]);
    for (const x of [split + 0.04, (split + 0.94) / 2]) board(k, g, 0.035, 0.32, 0.035, 'pile', [x, FLOOR - 0.03, edge - 0.02]);
    for (const y of [0.13, 0.26]) board(k, g, 0.94 - split, 0.022, 0.022, 'pile', [(split + 0.94) / 2, FLOOR + y, edge - 0.02]);
    for (const y of [0.13, 0.26]) board(k, g, 0.022, 0.022, edge - front, 'pile', [split + 0.04, FLOOR + y, (edge + front) / 2]);
    // the screen: pickets from the deck into the water, green where the tide reaches
    const tide = 0.33;
    const s1 = pickets(k, g, [split, edge], [0.95, edge], 0, FLOOR - 0.03, { tide });
    pickets(k, g, [split, back + 0.3], [split, edge - 0.09], 0, FLOOR - 0.03, { tide, gap: 0.3 });
    pickets(k, g, [0.95, 0.68], [0.95, edge - 0.09], 0, FLOOR - 0.06, { tide, gap: 0.17 });
    board(k, s1.f, s1.len, 0.05, 0.03, 'pile', [s1.len / 2, 0.52, -0.025]);
    for (const x of [split + 0.05, 0.9]) board(k, g, 0.07, FLOOR - 0.04, 0.07, 'pile', [x, 0, edge - 0.06]);
    return g;
  } },
  // the white semi-detached cottages on the shore, snow on the roof
  { name: 'cottage', kind: 'structure', wear: true, variants: 2, footprint: [3, 2], build(k) {
    const g = group();
    const [w, d, h] = [1.35, 2.6, 0.85];
    board(k, g, d + 0.04, 0.06, w + 0.04, 'rock', [0, 0, 0]);
    const body = group(g, [0, 0.06, 0], [0, -Math.PI / 2, 0]); // its +x slope looks to the front
    const { walls, slope, run, top } = house(k, body, { w, d, h, wall: 'paint', over: 0.14 });
    const holes = [board(k, body, 0.36, 0.72, 1.0, 'paint', [w / 2, 0, 0])]; // the porch between the two homes
    const [out, inn] = [w / 2, w / 2 - 0.18];
    const quarter = Math.PI / 2;
    for (const s of [-1, 1]) {
      pane(k, body, holes, [out, 0.26, s * 0.88], 0.5, 0.36, { turn: quarter, cols: 4 });
      door(k, body, holes, [inn, 0.02, s * 0.34], { turn: quarter, role: 'wall' });
      pane(k, body, holes, [0, 0.3, (s * d) / 2], 0.3, 0.28, { turn: s > 0 ? 0 : Math.PI });
      pane(k, body, holes, [0, 0.86, (s * d) / 2], 0.24, 0.24, { turn: s > 0 ? 0 : Math.PI });
      pane(k, body, holes, [-out, 0.3, s * 0.7], 0.34, 0.28, { turn: -quarter });
      board(k, body, 0.13, 0.5, 0.13, 'metal', [-0.12, top - 0.24, s * (k.variant ? 0.95 : 0.7)]);
    }
    pane(k, body, holes, [inn, 0.4, 0], 0.16, 0.16, { turn: quarter });
    k.carve(walls, ...holes);
    for (const s of [-1, 1]) board(k, body, 0.05, 0.78, 0.05, 'trim', [out - 0.02, -0.02, s * 0.5]);
    // a blanket of snow slid a little off the ridge, melted round the skylights
    for (const s of [1, -1]) {
      const f = slope(s);
      const L = d / 2;
      const n = 9;
      const edge = (i, z, a) => [-L + 0.12 + ((2 * L - 0.24) * i) / n, z + a * (k.rand() - 0.5)];
      const outline = [...Array.from({ length: n + 1 }, (_, i) => edge(i, 0.13, 0.12)), ...Array.from({ length: n + 1 }, (_, i) => edge(n - i, run - 0.05, 0.1))];
      const lights = s > 0 ? [-0.38, 0.38] : [];
      lay(k, f, outline, k.chunk(0.05), 'snow', lights.map((x) => rect(x - 0.15, 0.4, x + 0.15, 0.62)));
      for (const x of lights) {
        board(k, f, 0.27, shingled(k) + 0.01, 0.2, 'trim', [x, 0, 0.51]);
        board(k, f, 0.21, 0.02, 0.14, 'glass', [x, shingled(k), 0.51]);
      }
    }
    return g;
  } },
  // the green hall by the harbour, snow blown off its roof in streaks
  { name: 'warehouse', kind: 'structure', wear: true, footprint: [2, 2], build(k) {
    const g = group();
    const [w, d, h] = [1.8, 1.7, 1.15];
    board(k, g, w + 0.04, 0.08, d + 0.04, 'rock', [0, 0, 0]);
    const body = group(g, [0, 0.08, 0]);
    const { walls, slope, run } = house(k, body, { w, d, h, wall: 'hall', over: 0.08, front: 0.08 });
    const holes = [board(k, body, 0.74, 0.86, 0.12, 'hall', [-0.3, 0, d / 2])];
    // a sliding door on its rail, boards showing, half open on the dark inside
    board(k, body, 0.74, 0.86, 0.02, 'metal', [-0.3, 0, d / 2 - 0.045]);
    for (let i = 0; i < 4; i++) board(k, body, 0.13, 0.84, 0.03, 'deck', [-0.02 + i * 0.135, 0.01, d / 2 + 0.02]);
    for (const y of [0.16, 0.62]) board(k, body, 0.53, 0.06, 0.02, 'trim', [0.18, y, d / 2 + 0.042]);
    board(k, body, 1.2, 0.05, 0.05, 'metal', [-0.08, 0.87, d / 2 + 0.025]);
    pane(k, body, holes, [0, 1.25, d / 2], 0.3, 0.26);
    for (const z of [-0.4, 0.4]) for (const s of [-1, 1]) pane(k, body, holes, [(s * w) / 2, 0.55, z], 0.3, 0.2, { turn: (s * Math.PI) / 2, rows: 1 });
    door(k, body, holes, [0.4, 0, -d / 2], { turn: Math.PI });
    k.carve(walls, ...holes);
    // battens on the long walls
    for (const s of [-1, 1]) for (const z of [-0.8, -0.1, 0.1, 0.8]) board(k, body, 0.02, h - 0.02, 0.04, 'hall', [s * (w / 2 + 0.008), 0, z]);
    for (const s of [-1, 1]) {
      const f = slope(s);
      for (let i = 0; i < 9; i++) {
        const x = -0.76 + i * 0.19;
        const [a, len] = [0.1 + k.rand() * 0.35, 0.35 + k.rand() * 0.4];
        lay(k, f, [[x, a], [x + 0.05 + k.rand() * 0.05, a + 0.06], [x + 0.06, Math.min(run - 0.03, a + len)], [x - 0.02, Math.min(run - 0.05, a + len * 0.8)]], 0.012, 'snow');
      }
    }
    return g;
  } },
  { name: 'shed', kind: 'structure', wear: true, footprint: [1, 1], build(k) {
    const g = group();
    const [w, d, h] = [0.78, 0.82, 0.68];
    board(k, g, w + 0.04, 0.05, d + 0.04, 'rock', [0, 0, 0]);
    const body = group(g, [0, 0.05, 0]);
    const { walls } = house(k, body, { w, d, h, wall: 'wall', over: 0.08, front: 0.08 });
    const holes = [];
    door(k, body, holes, [-0.12, 0, d / 2]);
    pane(k, body, holes, [w / 2, 0.28, 0], 0.24, 0.22, { turn: Math.PI / 2 });
    pane(k, body, holes, [0, 0.28, -d / 2], 0.24, 0.22, { turn: Math.PI });
    k.carve(walls, ...holes);
    for (const x of [-1, 1]) for (const z of [-1, 1]) board(k, body, 0.05, h - 0.05, 0.05, 'trim', [x * (w / 2 - 0.018), 0, z * (d / 2 - 0.018)]);
    return g;
  } },
  // from the snow up to a rorbu's walkway: front (+z) is the foot. Top level with the deck
  { name: 'steps', kind: 'structure', footprint: [0.5, 1],
    collider: [{ size: [0.4, 0.04, Math.hypot(0.96, DECK)], at: [0, DECK / 2 - 0.02, 0], rot: [Math.atan2(DECK, 0.96), 0, 0], walk: true }], build(k) {
    const g = group();
    const top = DECK;
    const n = 6;
    const run = 0.96 / n;
    for (const x of [-0.19, 0.19]) {
      k.extrude([[-0.48, top - 0.02], [-0.48, top - 0.16], [0.36, 0], [0.48, 0], [0.48, 0.06]], 0.035, 'pile', { at: [x, 0, 0], rot: [0, -Math.PI / 2, 0], parent: g });
      board(k, g, 0.05, top - 0.12, 0.05, 'pile', [x, 0, -0.44]);
    }
    for (let i = 0; i < n; i++) {
      const y = (top * (i + 1)) / n;
      board(k, g, 0.42, 0.035, run + 0.02, 'deck', [0, y - 0.035, 0.48 - (i + 0.5) * run]);
      if (i % 2) board(k, g, 0.36, 0.02, run - 0.03, 'snow', [k.jit(0.02), y, 0.48 - (i + 0.5) * run]);
    }
    for (const [z, y] of [[0.4, top / n], [-0.44, top]]) board(k, g, 0.045, 0.4, 0.045, 'trim', [0.19, y - 0.04, z]);
    const slope = Math.atan2(top * (1 - 1 / n), 0.84);
    board(k, g, 0.045, 0.035, 0.84 / Math.cos(slope) + 0.06, 'trim', [0.19, (top / n + top) / 2 + 0.33, -0.02], [slope, 0, 0]);
    return g;
  } },
  // a low working jetty on the seabed, its deck 8 cm above the snow
  { name: 'jetty', kind: 'structure', footprint: [1, 3], base: SEABED, bob: false, collider: walkway({ width: 0.84, length: 2.96, deck: 0.2 + SEABED }), build(k) {
    const g = group();
    k.planks(0.84, 2.96, 'deck', { at: [0, 0.2 - k.chunk(0.04), 0], parent: g });
    for (const x of [-0.36, 0.36]) {
      board(k, g, 0.07, 0.08, 2.96, 'pile', [x, 0.2 - k.chunk(0.04) - 0.08, 0]);
      for (const z of [-1.3, 0, 1.36]) k.cyl(k.chunk(0.05), k.chunk(0.05), z ? 0.42 : 0.3, 'pile', { at: [x * 1.24, 0, z], sides: 7, parent: g });
    }
    // tyres hung as fenders, a coil of rope, snow swept to one side
    for (const z of [-0.65, 0.65]) k.torus(0.085, 0.03, 'metal', { at: [0.445, 0.14, z], rot: [0, Math.PI / 2, 0], sides: 10, parent: g });
    k.torus(0.08, 0.022, 'rope', { at: [0.18, 0.215, 1.15], rot: [Math.PI / 2, 0, 0], sides: 10, parent: g });
    k.extrude([[-0.4, -1.4], [-0.12, -1.3], [-0.2, -0.6], [-0.08, 0], [-0.24, 0.7], [-0.4, 0.8]].map(([x, z]) => [x, -z]), 0.04, 'snow', { at: [0, 0.215, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
    return g;
  } },
  // the hjell: cod hung in pairs to dry in the winter wind
  { name: 'fish-rack', kind: 'structure', footprint: [2, 1], build(k) {
    const g = group();
    const H = 1.15;
    const lean = 0.3;
    const r = k.chunk(0.028);
    const leg = Math.hypot(H, lean);
    for (const x of [-0.7, 0, 0.7]) for (const s of [-1, 1]) k.cyl(r * 0.8, r, leg + 0.1, 'pile', { at: [x, 0, s * lean], rot: [-s * Math.atan2(lean, H), 0, 0], sides: 6, parent: g });
    // poles lying on the crossed legs: one at the top, two lower down each side
    const at = (y) => lean * (1 - y / H);
    for (const [y, z] of [[H, 0], [0.8, at(0.8)], [0.8, -at(0.8)]]) {
      k.cyl(r * 0.8, r * 0.8, 1.6, 'pile', { at: [0.8, y, z], rot: [0, 0, Math.PI / 2], sides: 6, parent: g });
      for (let i = 0; i < 9; i++) {
        const x = -0.6 + i * 0.15;
        if (Math.abs(x) < 0.05 || (y < H && i % 4 === 3 && k.rand() < 0.5)) continue;
        const l = 0.26 + k.rand() * 0.07;
        // a split cod: tail over the pole, widest near the shoulders
        k.extrude([[-0.02, 0.02], [0.02, 0.02], [0.055, -l * 0.65], [0.02, -l], [-0.02, -l], [-0.055, -l * 0.65]], 0.035, 'fish', { at: [x + k.jit(0.02), y, z], rot: [0, k.jit(0.5), 0], parent: g });
      }
    }
    for (const s of [-1, 1]) board(k, g, 0.035, Math.hypot(0.7, 0.8), 0.025, 'pile', [s * 0.7, 0.02, -s * 0.28], [0, 0, s * Math.atan2(0.7, 0.8)]);
    return g;
  } },

  // ---------- nature ----------
  // a low islet or a boulder: dark where the tide reaches, snow on top
  { name: 'skerry', kind: 'nature', variants: 3, footprint: [1, 1], base: SEABED, bob: false, shape: 'hull', build(k) {
    const g = group();
    const n = 2 + (k.variant % 3);
    const spin = k.rand() * 6;
    for (let i = 0; i < n; i++) {
      const [r, h] = i ? [0.17 + k.rand() * 0.06, 0.22 + k.rand() * 0.12] : [0.32, 0.36 + k.rand() * 0.1];
      const a = spin + (i / Math.max(1, n - 1)) * 5;
      const [x, z] = i ? [Math.cos(a) * 0.3, Math.sin(a) * 0.3] : [0, 0];
      const ring = (y, s, m) => Array.from({ length: m }, (_, j) => { const b = spin + (j / m) * Math.PI * 2; const q = r * s * (0.85 + 0.25 * k.rand()); return [x + Math.cos(b) * q, y * (0.94 + 0.12 * k.rand()), z + Math.sin(b) * q]; });
      const [mid, crown] = [ring(h * 0.55, 0.95, 7), ring(h, 0.6, 6)];
      k.hull([...ring(0, 1, 8), ...mid], 'rockDark', { parent: g });
      k.hull([...mid, ...crown], 'rock', { parent: g });
      k.hull([...crown.map(([p, y, q]) => [x + (p - x) * 1.12, y - 0.03, z + (q - z) * 1.12]), ...crown.map(([p, y, q]) => [x + (p - x) * 0.7, y + 0.06, z + (q - z) * 0.7])], 'snow', { parent: g });
    }
    return g;
  } },
  { name: 'snow-bank', kind: 'nature', variants: 3, footprint: [1, 1], shape: 'hull', build(k) {
    const g = group();
    const n = 3 + (k.variant % 3);
    const heaps = Array.from({ length: n }, (_, i) => {
      const a = k.rand() * 6;
      const r = i ? 0.17 + k.rand() * 0.07 : 0.3;
      return ['ellipsoid', [i ? Math.cos(a) * 0.24 : 0, 0, i ? Math.sin(a) * 0.2 : 0], [r, (i ? 0.16 : 0.3) + k.rand() * 0.08, r * 0.9]];
    });
    k.trim(k.fuse(heaps, 'snow', { blend: 0.06, lumpy: 0.03, parent: g }), { below: 0 });
    return g;
  } },
  // bare mountain birch: crooked, twiggy, two or three stems from one foot
  { name: 'birch', kind: 'nature', sway: true, variants: 3, footprint: [1, 1], shape: 'cylinder', collider: [0.25, 1.2, 0.25], build(k) {
    const g = group();
    const stems = 1 + (k.variant % 3);
    for (let i = 0; i < stems; i++) {
      const a = (i / stems) * Math.PI * 2 + k.rand();
      const out = stems > 1 ? 0.05 : 0;
      k.branch((stems > 1 ? 0.36 : 0.46) + k.rand() * 0.08, k.chunk(stems > 1 ? 0.03 : 0.042), 'birch', { levels: stems > 1 ? 2 : 3, split: stems === 2 ? 3 : 2, spread: 0.45, shrink: 0.66, lift: 0.22, wobble: 0.3, at: [Math.cos(a) * out, 0, Math.sin(a) * out], rot: [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12], parent: g });
    }
    k.blob(0.16, 'snow', { at: [0, 0.02, 0], scale: [1, 0.35, 1], detail: 1, parent: g });
    return g;
  } },

  // ---------- props ----------
  { name: 'lamp-post', kind: 'prop', footprint: [0.3, 0.3], light: true, shape: 'cylinder', build(k) {
    const g = group();
    k.cyl(k.chunk(0.045), k.chunk(0.06), 0.1, 'metal', { sides: 8, parent: g });
    k.cyl(k.chunk(0.02), k.chunk(0.026), 1.4, 'metal', { sides: 6, parent: g });
    k.blob(0.1, 'glow', { at: [0, 1.48, 0], lumpy: 0, detail: 1, parent: g });
    k.cyl(0.03, 0.07, 0.04, 'metal', { at: [0, 1.56, 0], sides: 8, parent: g });
    return g;
  } },
  // a parked estate car, nose to +z, snow still on its roof
  { name: 'car', kind: 'prop', footprint: [0.75, 1.5], build(k) {
    const g = group();
    const across = (outline, wide, role) => k.extrude(outline.map(([z, y]) => [-z, y]), wide, role, { rot: [0, Math.PI / 2, 0], ...(k.style.round > 0.3 && { round: 0.02 }), parent: g });
    const body = across([[-0.62, 0.1], [0.62, 0.1], [0.64, 0.24], [0.58, 0.29], [0.3, 0.32], [-0.62, 0.33]], 0.54, 'car');
    k.carve(body, ...[-0.38, 0.38].map((z) => k.cyl(0.125, 0.125, 0.7, 'car', { at: [-0.35, 0.11, z], rot: [0, 0, -Math.PI / 2], sides: 10, parent: g })));
    across([[-0.6, 0.31], [0.32, 0.31], [0.12, 0.49], [-0.54, 0.49]], 0.46, 'glass');
    across([[-0.56, 0.48], [0.13, 0.48], [0.09, 0.515], [-0.53, 0.515]], 0.47, 'car');
    for (const z of [-0.565, -0.2, 0.0]) for (const s of [-1, 1]) board(k, g, 0.02, 0.19, 0.045, 'car', [s * 0.225, 0.3, z]);
    for (const x of [-0.25, 0.25]) for (const z of [-0.38, 0.38]) {
      k.cyl(0.105, 0.105, 0.08, 'metal', { at: [x - 0.04, 0.105, z], rot: [0, 0, -Math.PI / 2], sides: 10, parent: g });
      k.cyl(0.055, 0.055, 0.09, 'trim', { at: [x - 0.045, 0.105, z], rot: [0, 0, -Math.PI / 2], sides: 8, parent: g });
    }
    for (const x of [-0.2, 0.2]) {
      board(k, g, 0.09, 0.05, 0.03, 'glow', [x, 0.2, 0.625]);
      board(k, g, 0.07, 0.07, 0.03, 'wall', [x, 0.21, -0.615]);
    }
    k.blob(0.3, 'snow', { at: [0, 0.515, -0.22], scale: [0.7, 0.16, 1], detail: 1, parent: g });
    return g;
  } },
  // a sjark, the small coastal fishing boat, bow to +z
  { name: 'sjark', kind: 'prop', footprint: [1, 2], base: -0.15, build(k) {
    const g = group();
    // half-breadths [z, x] of the sheer line; the waterline is the same drawn in
    const sheer = [[-0.88, 0.25], [-0.45, 0.33], [0.1, 0.34], [0.5, 0.25], [0.78, 0.11], [0.93, 0.015]];
    const rise = (z) => 0.2 + 0.13 * Math.max(0, z) ** 2;
    const pts = (y, s, dz) => sheer.flatMap(([z, x]) => [-1, 1].map((m) => [m * x * s, typeof y === 'function' ? y(z) : y, z * dz]));
    k.hull([...pts(-0.15, 0.45, 0.8), ...pts(0.03, 0.86, 0.93)], 'wall', { parent: g }); // red below the waterline
    const top = k.hull([...pts(0.02, 0.85, 0.93), ...pts(rise, 1, 1)], 'paint', { parent: g });
    // hollowed out to a deck
    k.carve(top, k.hull([...pts(0.12, 0.82, 0.92), ...pts(0.5, 0.88, 0.93)], 'paint', { parent: g }));
    k.hull([...pts(0.115, 0.84, 0.92), ...pts(0.135, 0.84, 0.92)], 'deck', { parent: g });
    // the wheelhouse aft, glass all round under a flat roof
    board(k, g, 0.4, 0.2, 0.42, 'paint', [0, 0.13, -0.38]);
    board(k, g, 0.37, 0.13, 0.39, 'glass', [0, 0.33, -0.38]);
    for (const x of [-0.18, 0, 0.18]) for (const z of [-0.565, -0.195]) board(k, g, 0.035, 0.13, 0.035, 'paint', [x, 0.33, z]);
    k.box(0.46, 0.05, 0.5, 'wall', { at: [0, 0.46, -0.38], sharp: true, parent: g });
    k.box(0.36, 0.04, 0.36, 'snow', { at: [0, 0.51, -0.4], sharp: true, parent: g });
    // mast with boom and stay, a net winch and a fish hold forward
    k.cyl(0.015, 0.022, 0.75, 'pile', { at: [0, 0.5, -0.5], sides: 6, parent: g });
    k.cyl(0.012, 0.012, 0.62, 'pile', { at: [0, 0.75, -0.5], rot: [Math.PI / 2 - 0.35, 0, 0], sides: 5, parent: g });
    k.swing(board(k, g, 0.01, 0.1, 0.15, 'wall', [0, 1.12, -0.58]), 0.35);
    board(k, g, 0.24, 0.07, 0.24, 'pile', [0, 0.13, 0.2]);
    k.cyl(0.05, 0.05, 0.2, 'metal', { at: [-0.1, 0.2, 0.52], rot: [0, 0, -Math.PI / 2], sides: 8, parent: g });
    board(k, g, 0.08, 0.09, 0.08, 'metal', [0, 0.12, 0.52]);
    for (const [s, z] of [[-1, -0.2], [1, -0.2], [-1, 0.3], [1, 0.3]]) k.blob(0.055, 'buoy', { at: [s * (z > 0 ? 0.325 : 0.345), 0.13, z], scale: [0.8, 1.2, 0.8], lumpy: 0, detail: 1, parent: g });
    return g;
  } },
  // plastic fish boxes, the top one full of cod
  { name: 'fish-boxes', kind: 'prop', footprint: [0.5, 0.5], dynamic: { mass: 30 }, build(k) {
    const g = group();
    for (let i = 0; i < 3; i++) {
      const f = group(g, [k.jit(0.02), i * 0.14, 0], [0, k.jit(0.15), 0]);
      k.carve(board(k, f, 0.44, 0.145, 0.32, 'crate', [0, 0, 0]), board(k, f, 0.4, 0.2, 0.28, 'crate', [0, 0.03, 0]), ...[-1, 1].map((s) => board(k, f, 0.12, 0.035, 0.1, 'crate', [0, 0.085, s * 0.16])));
      board(k, f, 0.46, 0.02, 0.34, 'crate', [0, 0.015, 0]);
    }
    for (let i = 0; i < 4; i++) k.hull([[-0.17, 0.4, 0], [-0.08, 0.43, 0.035], [-0.08, 0.43, -0.035], [0.02, 0.45, 0], [0.13, 0.42, 0], [0.17, 0.44, 0.03], [0.17, 0.44, -0.03], [0, 0.35, 0]], 'fish', { at: [k.jit(0.02), i % 2 ? 0.012 : 0, -0.1 + i * 0.066], rot: [0, i % 2 ? Math.PI : 0, 0], parent: g });
    return g;
  } },
  { name: 'buoy', kind: 'prop', footprint: [0.4, 0.4], base: -0.15, shape: 'cylinder', build(k) {
    const g = group();
    k.lathe([[0, -0.15], [0.12, -0.11], [0.17, -0.02], [0.15, 0.07], [0.06, 0.14], [0, 0.14]], 'buoy', { parent: g });
    k.cyl(0.016, 0.016, 0.42, 'pile', { at: [0, 0.12, 0], sides: 6, parent: g });
    k.swing(board(k, group(g, [0, 0.42, 0]), 0.17, 0.11, 0.012, 'wall', [0.09, 0, 0]), 0.3);
    return g;
  } },
];

/** A 10×10 bay: the fjord behind, a strip of snow with the road, the row of rorbuer
 *  over the water in front. */
export function layout(place) {
  const sea = (x, z) => z <= 1 || z >= 5;
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(sea, x, z);
      if (shore?.[0] === 'tile-water') {
        const h = Math.imul(x + 1, 73856093) ^ Math.imul(z + 1, 19349663);
        place(['tile-water', 'tile-water-2', 'tile-water-3', 'tile-water-4'][(h >>> 0) % 4], [x, z], ((h >>> 4) % 4) * (Math.PI / 2));
      } else if (shore) place(shore[0], [x, z], shore[1]);
      else place(z === 3 ? 'tile-road' : 'tile-snow', [x, z]);
    }
  for (const x of [0.5, 2.5, 4.5, 6.5]) {
    place('rorbu', [x, 6]);
    place('steps', [x + 0.75, 4.12], Math.PI);
  }
  place('jetty', [8.2, 6]);
  place('sjark', [9.06, 6.9], 0.05);
  place('sjark', [2.2, 8.7], Math.PI / 2 - 0.2);
  place('warehouse', [0.9, 1.95]);
  place('cottage', [3.4, 1.9]);
  place('cottage', [6.4, 1.9]);
  place('shed', [8.6, 4.05]);
  for (const p of [[0.6, 0.1], [2.6, 0], [4.4, 0.1], [7.3, 0.2], [8.9, 0]]) place('skerry', p, p[0]);
  place('skerry', [6.6, 8.9], 1);
  place('car', [5.9, 2.9], Math.PI / 2);
  for (const p of [[2.3, 3.6], [7.5, 3.62]]) place('lamp-post', p);
  for (const p of [[2.2, 4.1], [9.4, 3.85], [6.1, 4.1]]) place('snow-bank', p, p[0]);
  for (const p of [[4.2, 4.1], [9.4, 1.25], [0.2, 3.95]]) place('birch', p);
  place('fish-rack', [8.65, 2.0]);
  place('fish-boxes', [8.3, 5.3], 0.2, 0.08);
  for (const p of [[5, 8.9], [8.4, 8.7]]) place('buoy', p);
}
