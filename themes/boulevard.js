// Theme: boulevard. A sunny seaside city, a little worn: a two-lane road along the beach and a side
// street, a deco motel, a corner shop, a tired apartment block, a lifeguard hut, three vehicles,
// street furniture, palms and low planting. Signs carry shapes, never lettering.
// One road tile is one lane: its kerb on -z, the centre line on +z. Two back to back make a street.
import * as THREE from 'three';
import { shoreAt } from '../src/kit.js';

const Q = Math.PI / 2;
const TO_Z = [Q, 0, 0]; // a cylinder's axis (y) turned toward +z
const ALONG_X = [0, 0, -Q]; // ... toward +x
const group = (parent, at = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.set(...rot);
  parent?.add(g);
  return g;
};
/** `n` sides in a smooth style, fewer in a faceted one, never under `min`. */
const sides = (k, n, min = 6) => Math.max(min, Math.round((n * k.style.facets) / 14));
/** A sharp box: most of a street is thin, square things. */
const slat = (k, g, w, h, d, role, at, rot) => k.box(w, h, d, role, { at, rot, sharp: true, parent: g });
/** A square bar from p to q, t thick: rails, pillars, braces. */
function bar(k, g, p, q, t, role) {
  const points = [];
  for (const [x, y, z] of [p, q]) for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) points.push([x + (a * t) / 2, y + (b * t) / 2, z + (c * t) / 2]);
  return k.hull(points, role, { parent: g });
}
/** A plan outline [[x, z], …] raised h metres from y. */
const prism = (k, g, plan, y, h, role, holes = []) =>
  k.extrude(plan.map(([x, z]) => [x, -z]), h, role, { at: [0, y + h / 2, 0], rot: [-Q, 0, 0], holes: holes.map((p) => p.map(([x, z]) => [x, -z])), parent: g });
/** A rectangle in plan whose front (+z) corners are cut by r: round in a smooth style, chamfered in a faceted one. */
function plan(k, x0, x1, z0, z1, rl = 0, rr = rl) {
  const n = Math.max(1, Math.round(k.style.facets / 3) - 1);
  const arc = (cx, cz, r, a0) => (r ? Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + (Q * i) / n), cz + r * Math.sin(a0 + (Q * i) / n)]) : [[cx, cz]]);
  return [[x0, z0], [x1, z0], ...arc(x1 - rr, z1 - rr, rr, 0), ...arc(x0 + rl, z1 - rl, rl, Q)];
}
/** A flat roof seen from above: a dark deck inside a parapet. */
function flatRoof(k, g, outer, inner, y, h, role) {
  prism(k, g, inner, y, 0.02, 'roof');
  prism(k, g, outer, y - 0.01, h, role, [inner]);
}
/** A window set into a wall that faces `turn` (0: +z, Q: +x, 2Q: -z). Returns the cutter for k.carve. */
function pane(k, g, [x, y, z], turn, w, h, role = 'glass', { sill = 'trim', bars = 1 } = {}) {
  const f = group(g, [x, y, z], [0, turn, 0]);
  slat(k, f, w, h, 0.03, role, [0, 0, -0.06]);
  for (let i = 1; i <= bars; i++) slat(k, f, 0.02, h, 0.02, 'trim', [-w / 2 + (w * i) / (bars + 1), 0, -0.04]);
  if (sill) slat(k, f, w + 0.08, 0.03, 0.07, sill, [0, -0.03, 0.015]);
  return slat(k, f, w, h, 0.14, 'glass', [0, 0, 0]);
}
/** A door in the same wall, 0.6 m tall. */
function door(k, g, [x, y, z], turn, role, w = 0.32) {
  const f = group(g, [x, y, z], [0, turn, 0]);
  slat(k, f, w, 0.62, 0.03, role, [0, 0, -0.055]);
  slat(k, f, 0.02, 0.05, 0.03, 'lineAlt', [w / 2 - 0.05, 0.28, -0.035]);
  return slat(k, f, w, 0.62, 0.14, role, [0, 0, 0]);
}
/** An air conditioner: a pale box with a dark grille on its front. */
function cooler(k, g, at, turn, s = 1) {
  const f = group(g, at, [0, turn, 0]);
  slat(k, f, 0.22 * s, 0.15 * s, 0.14 * s, 'trim', [0, 0, 0]);
  slat(k, f, 0.15 * s, 0.1 * s, 0.02, 'dark', [-0.02 * s, 0.025 * s, 0.07 * s]);
}

// ---------- vehicles ----------
/**
 * A car body from cross-sections [z, bottom, top, half width], front +z: their convex hull, softened
 * by the style, wheel arches cut out, wheels that a game can turn. Returns ring(z, grow): the outline there.
 */
function chassis(k, g, sections, paint, { r = 0.155, axles, track, shoulder = 0.05 }) {
  const at = (z) => {
    const i = Math.max(1, sections.findIndex((s) => s[0] <= z));
    const [a, b] = [sections[i - 1], sections[i]];
    const t = (a[0] - z) / (a[0] - b[0]);
    return a.map((v, c) => v + (b[c] - v) * t);
  };
  const ring = (z, grow = 0) => {
    const [, lo, hi, w] = at(z);
    const mid = lo + (hi - lo) * 0.55;
    return [-1, 1].flatMap((s) => [[s * (w - 0.03 + grow), lo - grow, z], [s * (w + grow), mid, z], [s * (w - shoulder + grow), hi + grow, z]]);
  };
  const body = k.hull(sections.flatMap(([z]) => ring(z)), paint, { parent: g });
  if (k.style.round > 0.1) k.smooth(body, { round: 0.07 * k.style.round });
  const cutters = [];
  for (const [end, z] of [['front', axles[0]], ['back', axles[1]]])
    for (const s of [-1, 1]) {
      cutters.push(k.cyl(r + 0.025, r + 0.025, 0.24, 'dark', { at: [s > 0 ? track - 0.16 : -track - 0.08, r, z], rot: ALONG_X, sides: sides(k, 16, 10), parent: g }));
      const wheel = group(g, [s * (track - 0.065), r, z]);
      k.cyl(r, r, 0.13, 'dark', { at: [-0.065, 0, 0], rot: ALONG_X, sides: sides(k, 16, 10), parent: wheel });
      k.cyl(r * 0.6, r * 0.6, 0.15, 'metal', { at: [-0.075, 0, 0], rot: ALONG_X, sides: sides(k, 10, 5), parent: wheel });
      k.joint(`wheel-${end}-${s > 0 ? 'left' : 'right'}`, wheel, { axis: 'x' });
    }
  k.carve(body, ...cutters);
  for (const z of axles) k.cyl(0.025, 0.025, 2 * track - 0.285, 'dark', { at: [0.1425 - track, r, z], rot: ALONG_X, sides: 6, parent: g }); // axles hold the wheels to the body
  return { ring, at };
}
/** Paint that wraps the body between two z: a two-tone door, a stripe. */
const band = (k, g, ring, z0, z1, role, grow = 0.006) => k.hull([...ring(z0, grow), ...ring(z1, grow)], role, { parent: g });
/** The gap round a door: a thin dark line down the body's side at z, from its top to its foot. */
function seam(k, g, at, z, s, shoulder = 0.05) {
  const [, lo, hi, w] = at(z);
  const mid = [s * w, lo + (hi - lo) * 0.55, z];
  bar(k, g, [s * (w - 0.025), lo + 0.04, z], mid, 0.014, 'dark');
  bar(k, g, mid, [s * (w - shoulder * 0.8), hi - (hi - lo) * 0.08, z], 0.014, 'dark');
}
/** A cabin: glass between a base and a smaller roof [y, front z, back z, half width], painted roof and pillars. */
function cabin(k, g, base, roof, paint, posts = []) {
  const quad = ([y, f, b, w], o = 0) => [[-w - o, y, f + o], [w + o, y, f + o], [-w - o, y, b - o], [w + o, y, b - o]];
  k.hull([...quad(base), ...quad(roof)], 'glass', { parent: g });
  const top = [...roof];
  top[0] += 0.03;
  k.hull([...quad(roof, 0.012), ...quad(top, -0.02)], paint, { parent: g });
  for (const s of [-1, 1]) {
    for (const end of [1, 2]) bar(k, g, [s * base[3], base[0], base[end]], [s * roof[3], roof[0], roof[end]], 0.035, paint);
    for (const t of posts) {
      const mix = (a, b) => a + (b - a) * t;
      bar(k, g, [s * base[3], base[0], mix(base[1], base[2])], [s * roof[3], roof[0], mix(roof[1], roof[2])], 0.035, paint);
    }
  }
}

export const ASSETS = [
  // ---------- tiles ----------
  // A lane: kerb on -z, centre line on +z. Turn it half round for the other lane.
  { name: 'tile-road', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'asphalt');
    kerb(k, g);
    slat(k, g, 1, 0.006, 0.03, 'lineAlt', [0, 0, 0.465]);
    if (k.variant === 1) { // a repair, and tar run along the cracks
      slat(k, g, 0.4, 0.005, 0.3, 'asphaltDark', [0.18, 0, 0.12]);
      tar(k, g, [[-0.44, -0.2], [-0.3, -0.05], [-0.24, 0.1], [-0.08, 0.2]]);
    }
    if (k.variant === 2) { // a drain in the gutter, a manhole in the lane
      slat(k, g, 0.3, 0.006, 0.1, 'dark', [-0.15, 0, -0.35]);
      for (let i = 0; i < 4; i++) slat(k, g, 0.03, 0.012, 0.1, 'metal', [-0.255 + i * 0.07, 0, -0.35]);
      manhole(k, g, 0.2, 0.1);
    }
    return g;
  } },
  { name: 'tile-crosswalk', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'asphalt');
    kerb(k, g, true);
    for (const z of [-0.125, 0.125, 0.375]) slat(k, g, 0.66, 0.007, 0.13, 'line', [0, 0, z]);
    slat(k, g, 0.66, 0.007, 0.05, 'line', [0, 0, -0.33]);
    return g;
  } },
  // Where streets meet: open asphalt with the corner stone of the kerb on -x -z. The second one is the
  // closed side of a T, a kerb along -z.
  { name: 'tile-junction', kind: 'tile', variants: 2, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'asphalt');
    if (k.variant) {
      kerb(k, g);
      tar(k, g, [[-0.3, 0.38], [-0.1, 0.22], [0.12, 0.24], [0.3, 0.02]]);
    } else {
      slat(k, g, 0.09, 0.035, 0.09, 'kerb', [-0.455, 0, -0.455]);
      // somebody left in a hurry: two curved tyre marks
      const n = Math.max(3, Math.round(k.style.facets / 2));
      for (const r of [0.5, 0.72]) {
        const arc = (q, back) => Array.from({ length: n + 1 }, (_, i) => 0.25 + (1.15 * (back ? n - i : i)) / n).map((a) => [-0.36 + q * Math.cos(a), -0.36 + q * Math.sin(a)]);
        prism(k, g, [...arc(r), ...arc(r + 0.05, true)], 0, 0.005, 'asphaltDark');
      }
    }
    return g;
  } },
  // A street turning a corner is 2×2 tiles: this one outside, a straight lane on each side of it and
  // tile-bend-inner across. Unturned, the kerb curves from -x to -z round a paved corner.
  { name: 'tile-bend-outer', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'asphalt');
    const n = Math.max(4, Math.round(k.style.facets * 0.6));
    const arc = (r) => Array.from({ length: n + 1 }, (_, i) => Math.PI + (Q * i) / n).map((a) => [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
    prism(k, g, [...arc(1), [-0.5, -0.5]], 0, 0.025, 'paving');
    prism(k, g, [...arc(1), ...arc(0.91).reverse()], 0, 0.035, 'kerb');
    prism(k, g, [...arc(0.91), ...arc(0.85).reverse()], 0, 0.004, 'asphaltDark');
    slat(k, g, 0.05, 0.006, 0.05, 'lineAlt', [0.475, 0, 0.475]);
    return g;
  } },
  // ... the lane inside the turn: the corner stone on -x -z, the centre line along +x and +z.
  { name: 'tile-bend-inner', kind: 'tile', footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'asphalt');
    slat(k, g, 0.09, 0.035, 0.09, 'kerb', [-0.455, 0, -0.455]);
    slat(k, g, 0.98, 0.006, 0.03, 'lineAlt', [-0.01, 0, 0.465]);
    slat(k, g, 0.03, 0.006, 0.95, 'lineAlt', [0.465, 0, -0.025]);
    return g;
  } },
  { name: 'tile-pavement', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'pavingDark');
    for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) {
      if (k.variant === 2 && x > 0 && z > 0) { // a slab broken in two, weeds in the crack
        prism(k, g, [[0.012, 0.012], [0.488, 0.012], [0.488, 0.15], [0.012, 0.3]], 0, 0.025, 'paving');
        prism(k, g, [[0.012, 0.35], [0.488, 0.2], [0.488, 0.488], [0.012, 0.488]], 0, 0.02, 'paving');
        k.tuft('leaf', { at: [0.2, 0, 0.27], h: 0.09, blades: 4, parent: g });
      } else slat(k, g, 0.476, 0.025, 0.476, 'paving', [x, 0, z]);
    }
    if (k.variant === 1) slat(k, g, 0.2, 0.03, 0.14, 'metal', [-0.25, 0, 0.25]); // a meter's lid
    return g;
  } },
  // 1 rippled, 2 with footprints, 3 with a shell and a starfish
  { name: 'tile-sand', kind: 'tile', variants: 3, footprint: [1, 1], build(k) {
    const g = group();
    k.slab(g, 'sand');
    if (k.variant === 0) for (let i = 0; i < 4; i++) {
      const [x, z, l] = [k.inside(0.15), -0.33 + i * 0.22, 0.14 + k.rand() * 0.12];
      k.hull([[x - l, 0, z], [x + l, 0, z + 0.03], [x - l * 0.3, 0, z + 0.06], [x, 0.018, z + 0.01], [x + l * 0.3, 0, z - 0.04]], 'sand', { parent: g });
    }
    if (k.variant === 1) for (let i = 0; i < 6; i++) k.cyl(0.03, 0.03, 0.004, 'sandDark', { at: [-0.4 + i * 0.16, 0, (i % 2 ? 0.06 : -0.06) + i * 0.03], scale: [1.5, 1, 0.8], sides: 6, parent: g });
    if (k.variant === 2) {
      const star = Array.from({ length: 10 }, (_, i) => [0.18 + Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.025 : 0.07), 0.2 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.025 : 0.07)]);
      prism(k, g, star, 0, 0.018, 'accent');
      k.cone(0.03, 0.035, 'trim', { at: [-0.25, 0, -0.18], sides: 6, scale: [1.3, 1, 1], parent: g });
      k.cyl(0.03, 0.035, 0.006, 'sandDark', { at: [0.1, 0, -0.3], sides: 6, parent: g });
    }
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 4, footprint: [1, 1], build(k) {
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

  // ---------- structures ----------
  { name: 'motel', kind: 'structure', footprint: [4, 2], build(k) {
    // Deco by the sea: a lobby tower with rounded corners, eyebrow ledges and a tall fin, and two
    // floors of rooms behind a gallery.
    const g = group();
    const [x0, x1, z0, z1] = [-0.72, 1.9, -0.92, 0.12];
    const H = 0.88; // a floor
    // rooms
    const rooms = prism(k, g, plan(k, x0 - 0.1, x1, z0, z1), 0, 2 * H, 'wallPink');
    const cut = [];
    const doors = ['teal', 'accent', 'teal'];
    for (const f of [0, 1]) for (let i = 0; i < 3; i++) {
      const x = -0.48 + i * 0.86;
      cut.push(door(k, g, [x, f * H + 0.05, z1], 0, doors[(i + f) % 3], 0.28));
      cut.push(pane(k, g, [x + 0.4, f * H + 0.26, z1], 0, 0.34, 0.34, (i + 2 * f) % 3 === 1 ? 'glowLit' : 'glass'));
      cut.push(pane(k, g, [x + 0.2, f * H + 0.36, z0], 2 * Q, 0.3, 0.24, i === f ? 'glowLit' : 'glass'));
    }
    for (const f of [0, 1]) cut.push(pane(k, g, [x1, f * H + 0.28, -0.42], Q, 0.42, 0.34, f ? 'glowLit' : 'glass', { bars: 2 }));
    k.carve(rooms, ...cut);
    for (const [x, y] of [[0.15, 0.1], [1.2, 0.98]]) cooler(k, g, [x, y, z0 - 0.05], 2 * Q);
    // gallery: floor, posts, rail with a low panel
    const gz = z1 + 0.46;
    slat(k, g, x1 - x0, 0.05, 0.5, 'kerb', [(x0 + x1) / 2, 0, z1 + 0.25]);
    slat(k, g, x1 - x0, 0.07, 0.5, 'trim', [(x0 + x1) / 2, H - 0.05, z1 + 0.25]);
    const p = k.chunk(0.05);
    for (const x of [-0.1, 0.9, x1 - p / 2]) slat(k, g, p, 2 * H, p, 'trim', [x, 0, gz]);
    for (const y of [0.12, 0.2, 0.28]) slat(k, g, x1 - x0 - 0.02, k.chunk(0.022), 0.025, 'teal', [(x0 + x1) / 2, H + y, gz]);
    for (const y of [0.12, 0.28]) slat(k, g, 0.025, k.chunk(0.022), 0.46, 'teal', [x1 - 0.02, H + y, z1 + 0.23]);
    // roof: a slab out over the gallery, its edge a coloured line
    const over = plan(k, x0 - 0.1, x1 + 0.06, z0 - 0.04, gz + 0.1, 0, 0.18);
    prism(k, g, over, 2 * H, 0.09, 'trim');
    slat(k, g, x1 - x0 - 0.16, 0.05, 0.025, 'glowNeon', [(x0 + x1) / 2 - 0.08, 2 * H + 0.02, gz + 0.105]);
    flatRoof(k, g, plan(k, x0, x1, z0, z1 + 0.1), plan(k, x0 + 0.07, x1 - 0.07, z0 + 0.07, z1 + 0.03), 2 * H + 0.09, 0.12, 'wallPink');
    cooler(k, g, [1.35, 2 * H + 0.1, -0.5], 0, 1.7);
    cooler(k, g, [0.85, 2 * H + 0.1, -0.6], Q, 1.7);
    k.cyl(0.05, 0.05, 0.2, 'metal', { at: [0.2, 2 * H + 0.1, -0.55], sides: 6, parent: g });
    // the lobby tower
    const T = 2.12;
    const [tx0, tx1, tz] = [-1.88, x0, 0.8];
    const tower = prism(k, g, plan(k, tx0, tx1, z0, tz, 0.34), 0, T, 'wallMint');
    const mid = (tx0 + tx1) / 2;
    const holes = [
      door(k, g, [mid, 0.05, tz], 0, 'teal', 0.4),
      pane(k, g, [mid, 1.12, tz], 0, 0.42, 0.44, 'glow', { bars: 2 }),
      pane(k, g, [tx1, 1.16, 0.36], Q, 0.16, 0.4, 'glow', { bars: 0 }),
      pane(k, g, [tx0, 1.16, -0.3], -Q, 0.4, 0.4, 'glass'),
      pane(k, g, [mid, 1.12, z0], 2 * Q, 0.4, 0.34, 'glass'),
      door(k, g, [mid, 0.05, z0], 2 * Q, 'accent'),
    ];
    k.carve(tower, ...holes);
    slat(k, g, 0.6, 0.05, 0.16, 'kerb', [mid, 0, tz + 0.07]);
    // eyebrow ledges wrap the corners; a taller canopy over the door
    for (const [y, o] of [[0.94, 0.1], [1.66, 0.07], [1.78, 0.07]]) prism(k, g, plan(k, tx0 - o * 0.6, tx1 + o * 0.6, 0.12, tz + o, 0.36), y, 0.05, 'trim');
    flatRoof(k, g, plan(k, tx0 - 0.03, tx1 + 0.03, z0 - 0.03, tz + 0.03, 0.36), plan(k, tx0 + 0.07, tx1 - 0.07, z0 + 0.07, tz - 0.07, 0.28), T, 0.1, 'trim');
    // the fin: three stepped blades up the front, taller where the style's roofs are
    const fin = 0.75 + 0.75 * k.style.roofPitch;
    for (const [dx, h, role] of [[0, fin, 'accent'], [-0.09, fin * 0.72, 'trim'], [0.09, fin * 0.72, 'trim']]) slat(k, g, 0.085, h, 0.42, role, [mid + dx, 1.86, tz - 0.12]);
    const disc = 1.86 + fin + 0.12;
    k.cyl(0.21, 0.21, 0.08, 'accent', { at: [mid, disc, tz - 0.16], rot: TO_Z, sides: sides(k, 20, 9), parent: g });
    k.cyl(0.165, 0.165, 0.11, 'glow', { at: [mid, disc, tz - 0.175], rot: TO_Z, sides: sides(k, 20, 9), parent: g });
    for (let i = 0; i < 4; i++) slat(k, g, 0.1, 0.035, 0.02, 'glow', [mid, 1.94 + i * (fin * 0.17), tz + 0.095]);
    return g;
  } },
  { name: 'corner-shop', kind: 'structure', footprint: [2, 2], build(k) {
    // Shop below, a flat above, the door on the cut corner (+x +z).
    const g = group();
    const [a, b, c] = [-0.92, 0.8, 0.42]; // back, front, size of the cut corner
    const shape = (o = 0) => [[a - o, a - o], [b + o, a - o], [b + o, b - c + o * 0.4], [b - c + o * 0.4, b + o], [a - o, b + o]];
    const low = prism(k, g, shape(), 0, 0.95, 'teal');
    const up = prism(k, g, shape(-0.02), 0.95, SHOP - 0.95 - 0.02, 'wallCream');
    const m = b - c / 2;
    k.carve(low,
      door(k, g, [m, 0.04, m], Q / 2, 'accent', 0.36),
      pane(k, g, [-0.28, 0.2, b], 0, 1.0, 0.48, 'glow', { bars: 2 }),
      pane(k, g, [b, 0.2, -0.28], Q, 1.0, 0.48, 'glow', { bars: 2 }),
      door(k, g, [-0.4, 0.04, a], 2 * Q, 'woodDark'),
      pane(k, g, [a, 0.4, 0], -Q, 0.5, 0.26, 'glass', { bars: 2 }));
    k.carve(up, ...[-0.6, 0].flatMap((t, i) => [
      pane(k, g, [t, 1.16, b - 0.02], 0, 0.3, 0.38, i ? 'glass' : 'glowLit'),
      pane(k, g, [b - 0.02, 1.16, t], Q, 0.3, 0.38, i ? 'glowLit' : 'glass'),
      pane(k, g, [t, 1.16, a + 0.02], 2 * Q, 0.3, 0.38, 'glass'),
      pane(k, g, [a + 0.02, 1.16, t], -Q, 0.3, 0.38, 'glass'),
    ]), pane(k, g, [m - 0.014, 1.12, m - 0.014], Q / 2, 0.3, 0.44, 'glass'));
    prism(k, g, shape(0.05), 0.93, 0.07, 'trim');
    prism(k, g, shape(0.065), 0.95, 0.025, 'glowNeon'); // a tube along the ledge
    // parapet with a raised, stepped front over the corner
    flatRoof(k, g, shape(0.03), shape(-0.06), SHOP - 0.02, 0.1, 'trim');
    const crest = group(g, [m, SHOP, m], [0, Q / 2, 0]);
    slat(k, crest, 0.5, 0.2, 0.07, 'wallCream', [0, 0, -0.02]);
    // half a fruit, lit
    const n = sides(k, 12, 6);
    const half = (rr) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((Math.PI * i) / n) * rr, Math.sin((Math.PI * i) / n) * rr * (0.8 + 0.4 * k.style.roofPitch)]);
    k.extrude(half(0.23), 0.09, 'accent', { at: [0, 0.14, -0.02], parent: crest });
    k.extrude(half(0.17), 0.12, 'glow', { at: [0, 0.165, -0.02], parent: crest });
    for (const a of [-0.07, 0, 0.07]) slat(k, crest, 0.02, 0.08, 0.13, 'accent', [a, 0.2, -0.02]);
    // goods stacked in the windows
    for (const turn of [0, 1]) {
      const f = group(g, turn ? [b - 0.03, 0.2, -0.28] : [-0.28, 0.2, b - 0.03], [0, turn * Q, 0]);
      [['red', 0.16], ['blue', 0.24], ['trim', 0.12], ['teal', 0.2], ['lineAlt', 0.14], ['red', 0.22]].forEach(([role, h], i) => slat(k, f, 0.1, h, 0.02, role, [-0.4 + i * 0.16, 0, 0]));
    }
    // awnings: striped cloth on both streets, sloping out
    for (const turn of [0, 1]) {
      const f = group(g, turn ? [b, 0.86, -0.28] : [-0.28, 0.86, b], [0, turn * Q, 0]);
      const n = 8;
      for (let i = 0; i < n; i++) {
        const x = -0.56 + (1.12 / n) * (i + 0.5);
        const w = 1.12 / n;
        const [r0, r1] = [0, 0.28];
        const drop = 0.1 + 0.07 * k.style.roofPitch;
        k.hull([-w / 2, w / 2].flatMap((e) => [[x + e, 0, r0], [x + e, -0.03, r0], [x + e, -drop, r1], [x + e, -drop - 0.07, r1], [x + e, -drop - 0.07, r1 - 0.02]]), i % 2 ? 'trim' : 'accent', { parent: f });
      }
    }
    // a blade sign hung from a bracket: a fruit cut in half, no lettering
    slat(k, g, k.chunk(0.025), k.chunk(0.025), 0.42, 'dark', [-0.84, 1.62, b + 0.16]);
    const sign = group(g, [-0.84, 1.62, b + 0.2]);
    slat(k, sign, 0.012, 0.08, 0.012, 'dark', [0, -0.08, 0]);
    k.cyl(0.15, 0.15, 0.04, 'accent', { at: [-0.02, -0.21, 0], rot: ALONG_X, sides: sides(k, 16, 8), parent: sign });
    k.cyl(0.115, 0.115, 0.06, 'glow', { at: [-0.03, -0.21, 0], rot: ALONG_X, sides: sides(k, 16, 8), parent: sign });
    k.swing(sign, 0.12, 'x');
    // crates of fruit out on the pavement
    for (const [x, fruit] of [[-0.62, 'lineAlt'], [-0.24, 'red']]) {
      const f = group(g, [x, 0, b + 0.13], [0.0, 0, 0]);
      slat(k, f, 0.32, 0.16, 0.2, 'wood', [0, 0, 0]);
      for (let i = 0; i < 6; i++) k.blob(0.045, fruit, { at: [-0.1 + (i % 3) * 0.1, 0.175, i < 3 ? -0.045 : 0.045], detail: 0, lumpy: 0, parent: f });
    }
    cooler(k, g, [-0.62, SHOP, -0.6], 0, 1.6);
    return g;
  } },
  { name: 'apartments', kind: 'structure', footprint: [2, 2], build(k) {
    // Three tired floors: balconies in front, a fire escape on the side, plaster fallen off the brick.
    const g = group();
    const F = 0.84;
    const [x0, x1, z0, z1] = [-0.95, 0.68, -0.92, 0.62];
    const H = 3 * F;
    const body = prism(k, g, plan(k, x0, x1, z0, z1), 0, H, 'concrete');
    const cut = [door(k, g, [-0.12, 0.05, z1], 0, 'teal', 0.34)];
    // ground floor: a roll-down shutter somebody painted on
    cut.push(slat(k, g, 0.52, 0.6, 0.14, 'metal', [-0.6, 0.05, z1]), slat(k, g, 0.4, 0.3, 0.14, 'metal', [0.4, 0.28, z1]));
    slat(k, g, 0.52, 0.6, 0.03, 'metal', [-0.6, 0.05, z1 - 0.05]);
    for (let i = 0; i < 5; i++) slat(k, g, 0.52, 0.02, 0.02, 'concreteDark', [-0.6, 0.12 + i * 0.11, z1 - 0.032]);
    const paint = (points, role, d) => k.extrude(points, 0.012, role, { at: [-0.6, 0.32, z1 - 0.022 + d], parent: g });
    paint([[-0.22, -0.16], [-0.1, 0.1], [0.02, -0.04], [0.12, 0.14], [0.22, -0.12], [0.05, -0.2]], 'accent', 0);
    paint([[-0.12, -0.12], [-0.06, 0.02], [0.03, -0.12], [0.1, 0.05], [0.15, -0.1], [0.02, -0.16]], 'lineAlt', 0.008);
    slat(k, g, 0.4, 0.3, 0.03, 'glass', [0.4, 0.28, z1 - 0.05]);
    for (let i = 0; i < 4; i++) slat(k, g, 0.018, 0.3, 0.02, 'dark', [0.27 + i * 0.087, 0.28, z1 - 0.02]);
    slat(k, g, 0.5, 0.05, 0.16, 'concreteDark', [-0.12, 0, z1 + 0.07]);
    slat(k, g, 0.46, 0.05, 0.24, 'concreteDark', [-0.12, 0.72, z1 + 0.1]);
    // upper floors
    for (let f = 1; f < 3; f++) {
      const y = f * F;
      cut.push(pane(k, g, [-0.62, y + 0.24, z1], 0, 0.36, 0.38, f === 1 ? 'glowLit' : 'glass'));
      if (f === 2) for (const a of [0.12, -0.1]) slat(k, g, 0.44, 0.06, 0.02, 'wood', [-0.62, y + 0.42 + a * 0.6, z1 + 0.02], [0, 0, a]); // boarded up
      else cooler(k, g, [-0.62, y + 0.05, z1 + 0.06], 0);
      // a balcony with its door and rail
      cut.push(door(k, g, [0.02, y + 0.05, z1], 0, f === 1 ? 'woodDark' : 'glass', 0.28), pane(k, g, [0.4, y + 0.26, z1], 0, 0.3, 0.32, f === 2 ? 'glowLit' : 'glass'));
      slat(k, g, 0.86, 0.06, 0.36, 'concreteDark', [0.2, y - 0.02, z1 + 0.18]);
      for (const h of [0.14, 0.32]) {
        slat(k, g, 0.86, 0.022, 0.022, 'dark', [0.2, y + h, z1 + 0.345]);
        for (const x of [-0.22, 0.62]) slat(k, g, 0.022, 0.022, 0.34, 'dark', [x, y + h, z1 + 0.18]);
      }
      for (let i = 0; i < 5; i++) slat(k, g, 0.02, 0.32, 0.02, 'dark', [-0.22 + i * 0.21, y + 0.03, z1 + 0.345]);
      // back
      for (const x of [-0.5, 0.25]) cut.push(pane(k, g, [x, y + 0.26, z0], 2 * Q, 0.3, 0.34, x > 0 && f === 2 ? 'glowLit' : 'glass'));
      // side, onto the fire escape
      cut.push(pane(k, g, [x1, y + 0.2, -0.55], Q, 0.32, 0.42, f === 2 ? 'glass' : 'glowLit'));
      slat(k, g, 0.3, 0.03, 1.1, 'dark', [x1 + 0.15, y, -0.28]);
      for (const h of [0.16, 0.32]) slat(k, g, 0.02, 0.02, 1.1, 'dark', [x1 + 0.29, y + h, -0.28]);
      for (const z of [-0.82, -0.28, 0.26]) slat(k, g, 0.022, 0.32, 0.022, 'dark', [x1 + 0.29, y, z]);
      if (f < 2) for (const x of [0.07, 0.22]) bar(k, g, [x1 + x, y + 0.03, 0.2], [x1 + x, y + F, -0.42], 0.025, 'dark');
      if (f < 2) for (let i = 1; i < 6; i++) slat(k, g, 0.15, 0.015, 0.06, 'metal', [x1 + 0.145, y + 0.03 + (i * (F - 0.03)) / 6, 0.2 - (i * 0.62) / 6]);
    }
    cut.push(door(k, g, [-0.12, 0.05, z0], 2 * Q, 'woodDark'));
    for (const [f, z] of [[0, 0.1], [1, -0.4], [1, 0.1], [2, -0.4]]) cut.push(pane(k, g, [x0, f * F + 0.26, z], -Q, 0.3, 0.34, f === 1 && z > 0 ? 'glowLit' : 'glass'));
    k.cyl(0.03, 0.03, H, 'metal', { at: [0.5, 0, z0 - 0.025], sides: 6, parent: g });
    cooler(k, g, [-0.5, F + 0.07, z0 - 0.05], 2 * Q);
    k.carve(body, ...cut);
    // washing on the first balcony, over the rail
    for (const [x, w, h, role] of [[-0.05, 0.16, 0.24, 'accent'], [0.16, 0.18, 0.18, 'trim'], [0.42, 0.2, 0.26, 'teal']]) {
      const cloth = group(g, [x, F + 0.33, z1 + 0.365]);
      slat(k, cloth, w, h, 0.014, role, [0, -h, 0]);
      k.swing(cloth, 0.07, 'x');
    }
    // bare brick and streaks of damp
    k.stones(0.44, 0.36, 'brick', { course: 0.075, depth: 0.03, at: [x1 - 0.01, 0.12, 0.3], rot: [0, Q, 0], parent: g });
    k.stones(0.3, 0.3, 'brick', { course: 0.075, depth: 0.03, at: [-0.28, H - 0.36, z1 - 0.01], parent: g });
    for (const [x, y, h] of [[-0.86, H - 0.6, 0.6], [-0.36, 1.1, 0.5], [0.62, 0.1, 0.62]]) slat(k, g, 0.05, h, 0.012, 'concreteDark', [x, y, z1]);
    // roof: parapet, water tank on legs, aerial
    slat(k, g, x1 - x0 + 0.08, 0.06, z1 - z0 + 0.08, 'concreteDark', [(x0 + x1) / 2, H, (z0 + z1) / 2]);
    flatRoof(k, g, plan(k, x0, x1, z0, z1), plan(k, x0 + 0.08, x1 - 0.08, z0 + 0.08, z1 - 0.08), H + 0.06, 0.14, 'concrete');
    for (const x of [0.12, 0.42]) for (const z of [0.02, 0.32]) slat(k, g, 0.035, 0.2, 0.035, 'dark', [x, H + 0.06, z]);
    k.cyl(0.24, 0.24, 0.32, 'wood', { at: [0.27, H + 0.24, 0.17], sides: sides(k, 14, 8), parent: g });
    k.cone(0.27, 0.18 * k.style.roofPitch, 'woodDark', { at: [0.27, H + 0.56, 0.17], sides: sides(k, 14, 8), parent: g });
    k.cyl(0.245, 0.245, 0.025, 'dark', { at: [0.27, H + 0.36, 0.17], sides: sides(k, 14, 8), parent: g });
    slat(k, g, 0.4, 0.3, 0.4, 'concreteDark', [0.3, H + 0.06, -0.55]);
    slat(k, g, 0.02, 0.4, 0.02, 'metal', [-0.6, H + 0.06, -0.3]);
    for (const [y, w] of [[0.3, 0.26], [0.38, 0.18], [0.45, 0.1]]) slat(k, g, w, 0.016, 0.016, 'metal', [-0.6, H + y, -0.3]);
    cooler(k, g, [-0.55, H + 0.08, 0.2], 0, 1.6);
    return g;
  } },
  { name: 'lifeguard-hut', kind: 'structure', footprint: [1.5, 1.8], collider: [1.24, 1.5, 1.66], build(k) {
    // Striped boards on crossed stilts, facing the water, with a deck and a ladder.
    const g = group();
    const D = 0.46;
    const s = k.chunk(0.07);
    for (const x of [-0.5, 0.5]) for (const z of [-0.58, 0.05, 0.58]) slat(k, g, s, D, s, 'woodDark', [x, 0, z]);
    for (const x of [-0.5, 0.5]) for (const [p, q] of [[-0.58, 0.05], [0.05, -0.58]]) bar(k, g, [x, 0.05, p], [x, D - 0.04, q], 0.035, 'wood');
    k.planks(1.2, 1.36, 'wood', { at: [0, D, 0], parent: g });
    const y0 = D + k.chunk(0.04);
    // the cabin: bands of colour, walls leaning out toward the roof
    const [w, d, h] = [0.96, 0.74, 0.72];
    const n = 5;
    const front = -0.26 + d / 2;
    const wall = [];
    for (let i = 0; i < n; i++) {
      const o = (t) => 0.05 * t;
      const ring = (y, e) => [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * (w / 2 + e), y, -0.26 + b * (d / 2 + e)]));
      wall.push(k.hull([...ring(y0 + (h * i) / n, o(i / n)), ...ring(y0 + (h * (i + 1)) / n, o((i + 1) / n))], i % 2 ? 'trim' : 'wallPink', { parent: g }));
    }
    const hole = (hw, hh, x, y) => (i) => {
      const [lo, hi] = [y0 + (h * i) / n, y0 + (h * (i + 1)) / n];
      if (y + hh > lo + 0.002 && y < hi - 0.002) k.carve(wall[i], slat(k, g, hw, hh, 0.2, 'glass', [x, y, front + 0.03]));
    };
    for (let i = 0; i < n; i++) {
      hole(0.4, 0.32, 0.18, y0 + 0.26)(i);
      hole(0.26, 0.6, -0.27, y0)(i);
    }
    slat(k, g, 0.44, 0.36, 0.02, 'glass', [0.18, y0 + 0.24, front - 0.06]);
    slat(k, g, 0.3, 0.62, 0.02, 'teal', [-0.27, y0, front - 0.06]);
    slat(k, g, 0.5, 0.03, 0.1, 'teal', [0.18, y0 + 0.23, front + 0.05]);
    // roof: one slope, higher toward the sea
    const rise = 0.2 * k.style.roofPitch;
    const [rb, rf] = [-0.26 - d / 2 - 0.12, front + 0.3];
    const roof = (y) => [-1, 1].flatMap((a) => [[a * (w / 2 + 0.14), y, rb], [a * (w / 2 + 0.14), y + rise, rf]]);
    k.hull([...roof(y0 + h - 0.02), ...roof(y0 + h + 0.05)], 'accent', { parent: g });
    const wedge = -0.26 - d / 2 - 0.05;
    k.hull([-1, 1].flatMap((a) => [[a * (w / 2 + 0.05), y0 + h - 0.01, wedge], [a * (w / 2 + 0.05), y0 + h - 0.01, front + 0.05], [a * (w / 2 + 0.05), y0 + h + (rise * (front + 0.05 - rb)) / (rf - rb), front + 0.05]]), 'wallPink', { parent: g });
    // rail round the deck, open at the ladder
    for (const x of [-0.57, 0.57]) {
      for (const z of [0.2, 0.65]) slat(k, g, 0.04, 0.34, 0.04, 'trim', [x, y0 - 0.01, z]);
      slat(k, g, 0.045, 0.035, 0.5, 'trim', [x, y0 + 0.32, 0.42]);
      slat(k, g, 0.025, 0.03, 0.46, 'trim', [x, y0 + 0.17, 0.42]);
    }
    slat(k, g, 0.7, 0.035, 0.045, 'trim', [0.235, y0 + 0.32, 0.65]);
    slat(k, g, 0.7, 0.03, 0.025, 'trim', [0.235, y0 + 0.17, 0.65]);
    slat(k, g, 0.04, 0.34, 0.04, 'trim', [-0.12, y0 - 0.01, 0.65]);
    for (const x of [-0.5, -0.2]) bar(k, g, [x, 0.02, 0.86], [x, D + 0.03, 0.68], 0.035, 'woodDark');
    for (let i = 0; i < 3; i++) slat(k, g, 0.3, 0.025, 0.05, 'wood', [-0.35, 0.1 + i * 0.13, 0.83 - i * 0.05]);
    // a rescue ring and a board on the side, a flag on the roof
    k.torus(0.13, 0.035, 'red', { at: [w / 2 + 0.06, y0 + 0.36, -0.42], rot: [0, Q, 0], parent: g });
    for (const a of [0, 1, 2, 3]) slat(k, g, 0.08, 0.05, 0.085, 'trim', [w / 2 + 0.055, y0 + 0.335 + Math.sin(a * Q) * 0.13, -0.42 + Math.cos(a * Q) * 0.13]);
    k.cyl(0.015, 0.02, 0.7, 'metal', { at: [0.42, y0 + h + 0.02, -0.5], sides: 6, parent: g });
    const flag = group(g, [0.42, y0 + h + 0.52, -0.5]);
    k.extrude([[0, 0], [0.32, 0.03], [0.28, 0.1], [0.32, 0.19], [0, 0.18]], 0.015, 'lineAlt', { parent: flag });
    k.swing(flag, 0.4);
    return g;
  } },
  { name: 'billboard', kind: 'structure', footprint: [2, 0.6], build(k) {
    // The picture is only shapes: a sun going down behind hills and water. Stands on a roof or the ground.
    const g = group();
    const [w, h, y] = [1.9, 0.96, 0.42];
    const t = k.chunk(0.055);
    for (const x of [-0.7, 0, 0.7]) {
      slat(k, g, t, y + h, t, 'dark', [x, 0, -0.08]);
      bar(k, g, [x, 0.02, -0.28], [x, y + h * 0.6, -0.1], 0.035, 'metal');
    }
    slat(k, g, w + 0.1, h + 0.1, 0.05, 'trim', [0, y - 0.05, -0.03]);
    slat(k, g, w, h, 0.02, 'lineAlt', [0, y, 0.0]);
    const layer = (points, role, z) => k.extrude(points.map(([a, b]) => [a * (w / 2), y + b * h]), 0.012, role, { at: [0, 0, z], parent: g });
    const n = sides(k, 14, 6);
    layer([[-1, 0.62], [1, 0.62], [1, 1], [-1, 1]], 'accent', 0.013);
    k.extrude(Array.from({ length: n + 1 }, (_, i) => [Math.cos((Math.PI * i) / n) * 0.34, Math.sin((Math.PI * i) / n) * 0.34]), 0.012, 'glow', { at: [0.18, y + 0.4 * h, 0.022], parent: g });
    layer([[-1, 0.4], [-1, 0.72], [-0.62, 0.86], [-0.3, 0.6], [-0.05, 0.4]], 'teal', 0.03);
    layer([[1, 0.4], [1, 0.6], [0.78, 0.68], [0.5, 0.4]], 'teal', 0.03);
    layer([[-1, 0], [1, 0], [1, 0.4], [-1, 0.4]], 'blue', 0.034);
    // its path on the water, one wavering shape: separate bars would read as lines of text
    layer([[0.38, 0.4], [0.33, 0.33], [0.4, 0.27], [0.27, 0.2], [0.33, 0.14], [0.19, 0.03], [0.09, 0.14], [0.14, 0.2], [0.02, 0.27], [0.08, 0.33], [0, 0.4]], 'glow', 0.042);
    // a walkway for whoever changes the picture, and lamps over it
    slat(k, g, w, 0.025, 0.2, 'metal', [0, y - 0.09, 0.1]);
    for (const x of [-0.6, 0, 0.6]) {
      bar(k, g, [x, y + h + 0.03, 0], [x, y + h + 0.12, 0.17], 0.02, 'dark');
      slat(k, g, 0.16, 0.045, 0.08, 'dark', [x, y + h + 0.09, 0.19]);
    }
    return g;
  } },

  // ---------- vehicles: front +z, wheels are parts a game can turn ----------
  { name: 'sports-car', kind: 'structure', variants: 2, footprint: [1, 2.1], build(k) {
    // A low wedge. Two forms: a coupe with a slatted back window and a wing, an open two-seater.
    const g = group();
    const open = k.variant === 1;
    const paint = open ? 'paintC' : 'paintA';
    const axles = [0.62, -0.62];
    const { ring, at } = chassis(k, g, [[1.03, 0.13, 0.23, 0.36], [0.86, 0.09, 0.3, 0.44], [0.3, 0.08, 0.39, 0.46], [-0.55, 0.08, 0.44, 0.47], [-1.0, 0.17, 0.43, 0.43]], paint, { axles, track: 0.47, shoulder: 0.07 });
    if (open) {
      k.carve(g.children[0], slat(k, g, 0.62, 0.3, 0.62, 'dark', [0, 0.22, -0.12]));
      slat(k, g, 0.6, 0.02, 0.6, 'dark', [0, 0.215, -0.12]);
      for (const x of [-0.16, 0.16]) {
        slat(k, g, 0.22, 0.08, 0.26, 'wallCream', [x, 0.23, -0.14]);
        slat(k, g, 0.22, 0.27, 0.07, 'wallCream', [x, 0.25, -0.33], [-0.2, 0, 0]);
      }
      slat(k, g, 0.6, 0.07, 0.08, 'dark', [0, 0.33, 0.15]);
      k.torus(0.06, 0.01, 'dark', { at: [0.16, 0.4, 0.08], rot: [-0.4, 0, 0], sides: sides(k, 12, 7), parent: g });
      const [lo, hi] = [[0.38, 0.38, 0.3], [0.31, 0.58, 0.02]];
      k.hull([-1, 1].flatMap((s) => [[s * lo[0], lo[1], lo[2]], [s * hi[0], hi[1], hi[2]], [s * lo[0], lo[1], lo[2] - 0.02], [s * hi[0], hi[1], hi[2] - 0.02]]), 'glass', { parent: g });
      for (const s of [-1, 1]) bar(k, g, [s * lo[0], lo[1], lo[2]], [s * hi[0], hi[1], hi[2]], 0.028, 'trim');
      bar(k, g, [-hi[0], hi[1], hi[2]], [hi[0], hi[1], hi[2]], 0.028, 'trim');
      for (const x of [-0.16, 0.16]) k.hull([[x - 0.1, 0.43, -0.42], [x + 0.1, 0.43, -0.42], [x - 0.08, 0.52, -0.46], [x + 0.08, 0.52, -0.46], [x - 0.05, 0.43, -0.85], [x + 0.05, 0.43, -0.85]], paint, { parent: g });
    } else {
      cabin(k, g, [0.39, 0.42, -0.8, 0.38], [0.6, -0.02, -0.38, 0.28], paint, [0.55]);
      // slats down the back window
      for (let i = 0; i < 4; i++) slat(k, g, 0.56 + i * 0.03, 0.02, 0.085, 'dark', [0, 0.585 - i * 0.045, -0.45 - i * 0.09]);
      for (const x of [-0.3, 0.3]) slat(k, g, 0.03, 0.1, 0.07, 'dark', [x, 0.42, -0.9]);
      k.hull([-1, 1].flatMap((s) => [[s * 0.44, 0.51, -0.83], [s * 0.44, 0.53, -0.83], [s * 0.44, 0.53, -1.02], [s * 0.44, 0.56, -1.02]]), paint, { parent: g });
    }
    // a pale stripe over the nose, two slots in the bonnet
    const nose = (z) => at(z)[2];
    for (const x of [-0.17, 0.17]) k.hull([0.52, 0.72].flatMap((z) => [-0.06, 0.06].flatMap((e) => [[x + e, nose(z) - 0.02, z], [x + e, nose(z) + 0.008, z]])), 'dark', { parent: g });
    band(k, g, ring, 0.9, 0.86, 'trim');
    for (const s of [-1, 1]) {
      slat(k, g, 0.2, 0.05, 0.04, 'glowLit', [s * 0.22, 0.17, 1.02]);
      slat(k, g, 0.03, 0.05, 0.8, 'dark', [s * 0.44, 0.085, 0]);
      k.hull([[0.02, 0.22, -0.2], [0.02, 0.33, -0.26], [0.02, 0.33, -0.42], [0.02, 0.22, -0.4], [-0.03, 0.27, -0.3], [-0.03, 0.27, -0.38]].map(([x, y, z]) => [s * (x + 0.455), y, z]), 'dark', { parent: g }); // side intake
      bar(k, g, [s * 0.38, 0.42, 0.24], [s * 0.48, 0.45, 0.22], 0.045, paint); // mirror
      k.cyl(0.03, 0.03, 0.06, 'metal', { at: [s * 0.2, 0.19, -1.05], rot: TO_Z, sides: 6, parent: g });
    }
    slat(k, g, 0.3, 0.04, 0.03, 'dark', [0, 0.135, 1.015]);
    slat(k, g, 0.74, 0.06, 0.03, 'dark', [0, 0.32, -1.0]);
    for (const s of [-1, 1]) slat(k, g, 0.26, 0.045, 0.035, 'glowRed', [s * 0.23, 0.327, -1.005]);
    return g;
  } },
  { name: 'patrol-car', kind: 'structure', footprint: [1, 2.2], build(k) {
    // A plain town patrol car: pale doors on a dark saloon, a light bar, a push bar. No badge.
    const g = group();
    const { ring } = chassis(k, g, [[1.08, 0.14, 0.34, 0.41], [0.92, 0.1, 0.4, 0.45], [0.35, 0.1, 0.44, 0.46], [-0.6, 0.1, 0.45, 0.46], [-0.95, 0.11, 0.43, 0.45], [-1.08, 0.16, 0.37, 0.41]], 'patrolDark', { axles: [0.68, -0.66], track: 0.47 });
    band(k, g, ring, 0.4, -0.44, 'patrol');
    cabin(k, g, [0.44, 0.42, -0.72, 0.39], [0.69, 0.1, -0.46, 0.31], 'patrol', [0.5]);
    // a line of colour along the doors, and the gap between them
    for (const s of [-1, 1]) {
      slat(k, g, 0.02, 0.045, 0.82, 'accent', [s * 0.462, 0.27, -0.02]);
      slat(k, g, 0.02, 0.24, 0.012, 'patrolDark', [s * 0.462, 0.17, 0.0]);
      for (const z of [0.09, -0.33]) slat(k, g, 0.02, 0.015, 0.07, 'metal', [s * 0.458, 0.355, z]);
      slat(k, g, 0.13, 0.08, 0.04, 'glowLit', [s * 0.3, 0.25, 1.06]);
      slat(k, g, 0.13, 0.07, 0.03, 'glowRed', [s * 0.3, 0.26, -1.075]);
      bar(k, g, [s * 0.4, 0.47, 0.3], [s * 0.5, 0.5, 0.28], 0.05, 'patrolDark');
    }
    slat(k, g, 0.8, 0.055, 0.06, 'metal', [0, 0.14, 1.07]);
    slat(k, g, 0.8, 0.055, 0.06, 'metal', [0, 0.16, -1.08]);
    slat(k, g, 0.4, 0.07, 0.03, 'dark', [0, 0.25, 1.065]);
    // push bar
    for (const x of [-0.17, 0.17]) slat(k, g, 0.035, 0.24, 0.035, 'dark', [x, 0.13, 1.115]);
    slat(k, g, 0.44, 0.035, 0.035, 'dark', [0, 0.33, 1.115]);
    // light bar
    slat(k, g, 0.5, 0.03, 0.13, 'dark', [0, 0.715, -0.15]);
    k.box(0.21, 0.075, 0.12, 'glowRed', { at: [0.135, 0.74, -0.15], sharp: true, parent: g });
    k.box(0.21, 0.075, 0.12, 'glowBlue', { at: [-0.135, 0.74, -0.15], sharp: true, parent: g });
    slat(k, g, 0.06, 0.06, 0.12, 'patrol', [0, 0.74, -0.15]);
    slat(k, g, 0.01, 0.3, 0.01, 'dark', [0.25, 0.44, -0.85]);
    return g;
  } },
  { name: 'van', kind: 'structure', variants: 2, footprint: [1, 2.1], build(k) {
    // A tall box van. Two forms: boards on the roof rack, a snack hatch with an awning.
    const g = group();
    const snack = k.variant === 1;
    const paint = snack ? 'wallMint' : 'paintB';
    const { at } = chassis(k, g, [[1.04, 0.15, 0.44, 0.41], [0.99, 0.12, 0.52, 0.43], [0.72, 0.11, 1.0, 0.43], [-0.98, 0.11, 1.02, 0.43], [-1.03, 0.14, 0.97, 0.42]], paint, { axles: [0.62, -0.62], track: 0.45, shoulder: 0.05 });
    // windscreen: a sheet of glass on the raked front
    const screen = (y) => 0.99 - ((y - 0.52) / 0.48) * 0.27;
    k.hull([0.57, 0.91].flatMap((y) => [-1, 1].flatMap((s) => [[s * 0.36, y, screen(y) + 0.012], [s * 0.36, y, screen(y) - 0.02]])), 'glass', { parent: g });
    bar(k, g, [0, 0.56, screen(0.56) + 0.012], [0, 0.92, screen(0.92) + 0.012], 0.022, paint);
    for (const s of [-1, 1]) {
      const side = group(g, [s * 0.428, 0, 0], [0, s * Q, 0]); // its +z out of the side, its x along the van
      const f = -s; // toward the front in side's x
      slat(k, side, 0.32, 0.24, 0.03, 'glass', [f * 0.5, 0.6, -0.012]);
      if (!snack) for (const z of [0.02, -0.46]) slat(k, side, 0.38, 0.22, 0.03, 'glass', [f * z, 0.62, -0.012]);
      // stripes along the side
      for (const [y, role] of [[0.43, 'trim'], [0.475, 'accent'], [0.52, 'trim']]) slat(k, side, 1.84, 0.045, 0.02, role, [f * -0.05, y, -0.002]);
      seam(k, g, at, 0.29, s);
      if (!snack || s < 0) seam(k, g, at, -0.2, s);
      slat(k, side, 0.07, 0.02, 0.02, 'metal', [f * 0.36, 0.4, 0.008]);
      k.cyl(0.075, 0.075, 0.04, 'glowLit', { at: [s * 0.29, 0.32, 1.005], rot: TO_Z, sides: sides(k, 12, 6), parent: g });
      slat(k, g, 0.07, 0.15, 0.03, 'glowRed', [s * 0.34, 0.3, -1.03]);
      bar(k, g, [s * 0.42, 0.62, 0.8], [s * 0.51, 0.64, 0.82], 0.03, 'dark');
      slat(k, g, 0.03, 0.12, 0.06, 'dark', [s * 0.51, 0.58, 0.82]);
    }
    slat(k, g, 0.84, 0.07, 0.07, 'trim', [0, 0.13, 1.02]);
    slat(k, g, 0.84, 0.07, 0.07, 'trim', [0, 0.13, -1.02]);
    for (const y of [0.24, 0.29, 0.34]) slat(k, g, 0.36, 0.022, 0.02, 'dark', [0, y, 1.035]);
    slat(k, g, 0.6, 0.24, 0.03, 'glass', [0, 0.62, -1.02]);
    slat(k, g, 0.012, 0.76, 0.02, 'dark', [0, 0.2, -1.03]);
    if (snack) {
      // the hatch on the left: a lit opening, a counter, a propped awning; a cone of ice on the roof
      slat(k, g, 0.03, 0.3, 0.72, 'glowLit', [0.42, 0.58, -0.32]);
      slat(k, g, 0.12, 0.03, 0.8, 'wood', [0.46, 0.55, -0.32]);
      for (let i = 0; i < 6; i++) {
        const [z0, z1] = [-0.72 + i * 0.133, -0.72 + (i + 1) * 0.133];
        k.hull([z0, z1].flatMap((z) => [[0.41, 0.93, z], [0.41, 0.9, z], [0.56, 0.86, z], [0.56, 0.82, z]]), i % 2 ? 'trim' : 'accent', { parent: g });
      }
      k.cone(0.12, 0.26, 'wood', { at: [0, 1.29, -0.3], rot: [Math.PI, 0, 0], sides: sides(k, 12, 6), parent: g });
      for (const [r, y, role] of [[0.13, 1.33, 'flower'], [0.1, 1.46, 'trim']]) k.blob(r, role, { at: [0, y, -0.3], lumpy: 0, detail: 1, parent: g });
      k.cyl(0.05, 0.07, 0.07, 'metal', { at: [0, 1.0, -0.3], sides: 6, parent: g });
      k.box(0.3, 0.07, 0.3, 'trim', { at: [0, 1.0, 0.3], sharp: true, parent: g });
    } else {
      for (const z of [0.42, -0.62]) {
        slat(k, g, 0.8, 0.025, 0.03, 'dark', [0, 1.06, z]);
        for (const x of [-0.34, 0.34]) slat(k, g, 0.025, 0.08, 0.03, 'dark', [x, 0.99, z]);
      }
      const board = Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 0.13, Math.sin(a) * 0.72];
      });
      for (const [x, role, stripe, turn] of [[-0.17, 'trim', 'accent', 0.04], [0.16, 'teal', 'lineAlt', -0.05]]) {
        const b = group(g, [x, 1.105, -0.12], [-Q, 0, turn]);
        k.extrude(board, 0.035, role, { parent: b });
        slat(k, b, 0.03, 1.3, 0.04, stripe, [0, -0.65, 0]);
      }
    }
    return g;
  } },

  // ---------- nature ----------
  { name: 'palm', kind: 'nature', sway: true, variants: 3, footprint: [1.5, 1.5], collider: [0.24, 1.6, 0.24], shape: 'cylinder', build(k) {
    // tall and thin with a skirt of dead leaves, leaning over, or low and full
    const g = group();
    const form = ['tall', 'lean', 'low'][k.variant % 3];
    const H = { tall: 3, lean: 2.4, low: 1.35 }[form] + k.rand() * 0.2;
    const lean = { tall: 0.1, lean: 0.42, low: 0.06 }[form];
    const r = k.chunk(form === 'low' ? 0.08 : 0.055);
    const at = (y) => lean * Math.max(0, y / H) ** 1.8;
    k.deform(k.cyl(r * 0.72, r, H, 'trunk', { sides: sides(k, 8, 6), parent: g }), (p) => { p[0] += at(p[1]); }, { edge: H / 6 });
    k.cyl(r * 1.1, r * 1.6, 0.1, 'trunkDark', { at: [at(0), 0, 0], sides: sides(k, 8, 6), parent: g });
    // rings where old leaves came off
    const rings = Math.round(H / 0.42);
    for (let i = 1; i < rings - (form === 'tall' ? 1 : 0); i++) {
      const y = (H * i) / rings;
      k.cyl(r * (1.12 - 0.28 * (y / H)), r * (1.02 - 0.28 * (y / H)), 0.035, 'trunkDark', { at: [at(y), y, 0], sides: sides(k, 8, 6), parent: g });
    }
    const top = [at(H), H, 0];
    if (form === 'tall') k.lathe([[0, -0.42], [0.1, -0.4], [0.15, -0.2], [0.09, 0], [0, 0.02]], 'trunkDark', { at: top, parent: g });
    k.blob(0.1, 'leafDark', { at: [top[0], H + 0.02, 0], detail: 1, parent: g });
    const n = 9;
    for (let ring = 0; ring < 2; ring++) {
      const count = ring ? 3 : n;
      for (let i = 0; i < count; i++) {
        const L = (ring ? 0.66 : 0.88) + k.rand() * 0.06;
        const f = group(g, [top[0], H, 0], [0, (i / count) * Math.PI * 2 + ring * 0.4 + k.jit(0.3), 0]);
        // a feathered blade: teeth along both edges
        const edge = [[0, 0.025], [0.24, 0.115], [0.34, 0.06], [0.56, 0.125], [0.64, 0.05], [0.84, 0.07], [1, 0]];
        const leaf = k.extrude([...edge, ...edge.slice(0, -1).reverse().map(([x, y]) => [x, -y])].map(([x, y]) => [x * L, y * 1.4]), 0.014, ring || i % 2 ? 'leaf' : 'leafDark', { rot: [-Q, 0, 0], parent: f });
        const [up, down] = ring ? [0.85, 0.95] : [0.42 + k.jit(0.2), i % 2 ? 1.0 : 0.72];
        k.deform(leaf, (p) => {
          const t = p[0] / L;
          p[1] += L * (up * t - down * t * t) - Math.abs(p[2]) * 0.55;
          p[0] *= 1 - 0.12 * t;
        }, { edge: L / 2, simplify: 0.004 }); // the default would merge away a blade this thin
      }
    }
    if (form === 'low') for (const a of [0.5, 2.9]) k.blob(0.06, 'lineAlt', { at: [top[0] + Math.cos(a) * 0.12, H - 0.08, Math.sin(a) * 0.12], detail: 1, lumpy: 0, parent: g });
    return g;
  } },
  { name: 'planting', kind: 'nature', sway: true, variants: 3, footprint: [0.8, 0.8], build(k) {
    // an agave, a bird of paradise, a concrete tub of grasses
    const g = group();
    const form = ['agave', 'paradise', 'tub'][k.variant % 3];
    if (form === 'agave') {
      k.cyl(0.07, 0.1, 0.06, 'leafDark', { sides: 6, parent: g });
      for (const [n, tilt, L, role] of [[8, 1.12, 0.36, 'leafDark'], [6, 0.7, 0.38, 'leaf'], [3, 0.22, 0.36, 'leaf']])
        for (let i = 0; i < n; i++) {
          const f = group(g, [0, 0.04, 0], [0, (i / n) * Math.PI * 2 + tilt, 0]);
          const b = group(f, [0.02, 0, 0], [0, 0, -tilt + k.jit(0.1)]);
          k.hull([[0, 0, -0.035], [0, 0, 0.035], [0.02, 0, 0], [0, L * 0.45, -0.055], [0, L * 0.45, 0.055], [0.03, L * 0.45, 0], [0, L, 0]], role, { parent: b });
        }
    }
    if (form === 'paradise') {
      // bird of paradise: paddle leaves on long stalks, folded along the middle, and beaked flowers
      const stalk = (turn, tilt, h, role) => {
        const f = group(group(g, [0, 0, 0], [0, turn, 0]), [0.03, 0, 0], [0, 0, -tilt]);
        k.cyl(0.01, 0.016, h, role, { sides: 5, parent: f });
        return group(f, [0, h, 0]);
      };
      k.cyl(0.08, 0.11, 0.05, 'leafDark', { sides: 7, parent: g });
      for (const [n, tilt, h, L] of [[7, 0.78, 0.16, 0.3], [5, 0.38, 0.26, 0.34], [2, 0.08, 0.32, 0.32]])
        for (let i = 0; i < n; i++) {
          const f = stalk((i / n) * Math.PI * 2 + tilt * 2 + k.jit(0.15), tilt + k.jit(0.08), h, 'leafDark');
          f.rotation.z = -0.25;
          for (const s of [-1, 1]) k.hull([[0, -0.02, 0], [0.012, -0.02, 0], [0.03, L * 0.35, s * 0.085], [0.035, L * 0.7, s * 0.075], [0, L, 0], [0.012, L * 0.5, 0], [0, L * 0.5, 0]], i % 2 ? 'leaf' : 'leafDark', { parent: f });
        }
      for (const [turn, tilt, h] of [[0.5, 0.3, 0.44], [2.5, 0.42, 0.38], [4.4, 0.22, 0.5]]) {
        const f = stalk(turn, tilt, h, 'leaf');
        k.hull([[-0.05, 0, 0], [0, 0.035, 0.018], [0, 0.035, -0.018], [0, -0.012, 0], [0.17, 0.02, 0]], 'flower', { parent: f });
        for (const a of [0.15, 0.55, 0.95]) k.hull([[0, 0.02, 0.012], [0, 0.02, -0.012], [0.03, 0.02, 0], [Math.sin(a) * 0.12 - 0.01, 0.03 + Math.cos(a) * 0.13, 0], [Math.sin(a) * 0.06 + 0.02, 0.02 + Math.cos(a) * 0.07, 0.014]], 'lineAlt', { parent: f });
      }
    }
    if (form === 'tub') {
      const tub = k.box(0.7, 0.26, 0.36, 'kerb', { parent: g });
      k.carve(tub, slat(k, g, 0.6, 0.1, 0.26, 'dark', [0, 0.2, 0]));
      slat(k, g, 0.6, 0.02, 0.26, 'trunkDark', [0, 0.195, 0]);
      slat(k, g, 0.72, 0.04, 0.38, 'teal', [0, 0.08, 0]);
      for (let i = 0; i < 5; i++) k.tuft(i % 2 ? 'leaf' : 'leafDark', { at: [-0.22 + i * 0.11, 0.21, k.inside(0.06)], h: 0.26, blades: 6, parent: g });
      for (let i = 0; i < 4; i++) k.blob(0.05, 'flower', { at: [-0.2 + i * 0.14, 0.23, i % 2 ? 0.08 : -0.07], detail: 0, lumpy: 0, parent: g });
    }
    return g;
  } },

  // ---------- street furniture ----------
  { name: 'street-lamp', kind: 'prop', footprint: [0.4, 1], collider: [0.18, 2.2, 0.18], light: { range: 4.5, intensity: 3 }, build(k) {
    // twin globes on arms, along z
    const g = group();
    k.cyl(k.chunk(0.06), k.chunk(0.08), 0.16, 'teal', { sides: sides(k, 12), parent: g });
    k.cyl(k.chunk(0.026), k.chunk(0.036), 2.15, 'teal', { sides: sides(k, 10), parent: g });
    k.blob(k.chunk(0.045), 'teal', { at: [0, 2.17, 0], detail: 1, lumpy: 0, parent: g });
    const n = Math.max(2, Math.round(k.style.facets / 4));
    for (const s of [-1, 1]) {
      const arm = (i) => { const a = (i / n) * Q; return [0, 1.8 + 0.26 * Math.sin(a), s * 0.36 * (1 - Math.cos(a)) ]; };
      for (let i = 0; i < n; i++) bar(k, g, arm(i), arm(i + 1), k.chunk(0.026), 'teal');
      k.cyl(0.035, 0.12, 0.05, 'teal', { at: [0, 2.0, s * 0.38], sides: sides(k, 12), parent: g });
      k.blob(0.105, 'glow', { at: [0, 1.93, s * 0.38], detail: 1, lumpy: 0, parent: g });
    }
    return g;
  } },
  // the pole stands on +x, the arm reaches over the lane toward -x; the lamps face +z
  { name: 'traffic-light', kind: 'prop', footprint: [1.4, 0.4], collider: [{ size: [0.16, 2.1, 0.16], at: [0.55, 1.05, 0] }], build(k) {
    const g = group();
    const px = 0.55;
    k.cyl(k.chunk(0.06), k.chunk(0.075), 0.14, 'lineAlt', { at: [px, 0, 0], sides: sides(k, 12), parent: g });
    k.cyl(k.chunk(0.03), k.chunk(0.04), 2.1, 'dark', { at: [px, 0, 0], sides: sides(k, 10), parent: g });
    bar(k, g, [px, 2.0, 0], [-0.62, 2.08, 0], k.chunk(0.04), 'dark');
    bar(k, g, [px, 1.72, 0], [0.22, 2.02, 0], k.chunk(0.026), 'dark');
    const head = (f, lens) => {
      slat(k, f, 0.17, 0.46, 0.12, 'dark', [0, -0.46, 0]);
      slat(k, f, 0.22, 0.51, 0.02, 'lineAlt', [0, -0.485, -0.03]);
      ['red', 'lineAlt', 'glowGo'].forEach((role, i) => {
        const y = -0.09 - i * 0.14;
        k.cyl(lens, lens, 0.02, role, { at: [0, y, 0.055], rot: TO_Z, sides: sides(k, 12, 7), parent: f });
        slat(k, f, 0.13, 0.016, 0.07, 'dark', [0, y + 0.052, 0.09]);
      });
    };
    const hung = group(g, [-0.5, 2.06, 0]);
    head(hung, 0.045);
    k.swing(hung, 0.06, 'x');
    head(group(g, [px, 1.62, 0.09]), 0.045);
    // the button box
    slat(k, g, 0.09, 0.13, 0.05, 'lineAlt', [px, 0.62, 0.05]);
    slat(k, g, 0.04, 0.04, 0.02, 'red', [px, 0.665, 0.075]);
    return g;
  } },
  { name: 'hydrant', kind: 'prop', footprint: [0.35, 0.35], shape: 'cylinder', build(k) {
    const g = group();
    const n = sides(k, 12, 7);
    k.cyl(0.11, 0.12, 0.04, 'dark', { sides: n, parent: g });
    k.lathe([[0, 0.03], [0.085, 0.03], [0.075, 0.07], [0.075, 0.27], [0.1, 0.275], [0.1, 0.305], [0.08, 0.31], [0.06, 0.37], [0.025, 0.4], [0, 0.4]], 'red', { parent: g });
    k.cyl(0.022, 0.026, 0.035, 'lineAlt', { at: [0, 0.395, 0], sides: 5, parent: g });
    for (const s of [-1, 1]) {
      k.cyl(0.036, 0.036, 0.13, 'red', { at: [0, 0.2, 0], rot: [0, 0, s * Q], sides: 8, parent: g });
      k.cyl(0.044, 0.044, 0.03, 'lineAlt', { at: [s * 0.115, 0.2, 0], rot: [0, 0, -s * Q], sides: 6, parent: g });
    }
    k.cyl(0.05, 0.05, 0.12, 'red', { at: [0, 0.19, 0], rot: TO_Z, sides: 8, parent: g });
    k.cyl(0.06, 0.06, 0.03, 'lineAlt', { at: [0, 0.19, 0.11], rot: TO_Z, sides: 6, parent: g });
    return g;
  } },
  { name: 'bin', kind: 'prop', footprint: [0.4, 0.4], shape: 'cylinder', dynamic: { mass: 30 }, build(k) {
    // a slatted litter bin with a domed lid, knocked over by the first car that jumps the kerb
    const g = group();
    k.cyl(0.16, 0.15, 0.3, 'dark', { sides: sides(k, 12, 8), parent: g });
    const n = sides(k, 12, 8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      slat(k, g, 0.06, 0.26, 0.018, 'teal', [Math.sin(a) * 0.168, 0.022, Math.cos(a) * 0.168], [0, a, 0]);
    }
    k.cyl(0.185, 0.185, 0.03, 'metal', { at: [0, 0.29, 0], sides: n, parent: g });
    k.lathe([[0, 0.32], [0.18, 0.32], [0.155, 0.38], [0.08, 0.425], [0, 0.435]], 'teal', { parent: g });
    slat(k, g, 0.14, 0.05, 0.05, 'dark', [0, 0.335, 0.15]);
    return g;
  } },
  { name: 'parasol', kind: 'prop', footprint: [1, 1], collider: [{ size: [0.16, 0.9, 0.16], at: [-0.06, 0.45, -0.08] }], build(k) {
    // a striped parasol over a towel, a cool box beside it
    const g = group();
    const t = group(g, [0.2, 0, 0.12], [0, 0.35, 0]);
    slat(k, t, 0.34, 0.014, 0.72, 'trim', [0, 0, 0]);
    for (let i = 0; i < 4; i++) slat(k, t, 0.342, 0.018, 0.09, i % 2 ? 'teal' : 'accent', [0, 0, -0.27 + i * 0.18]);
    slat(k, g, 0.18, 0.11, 0.13, 'blue', [-0.2, 0, 0.26], [0, 0.4, 0]);
    slat(k, g, 0.19, 0.03, 0.14, 'trim', [-0.2, 0.11, 0.26], [0, 0.4, 0]);
    const rise = 0.1 + 0.12 * k.style.roofPitch;
    const lean = group(g, [-0.08, 0, -0.1], [0.12, 0, -0.12]);
    k.cyl(k.chunk(0.014), k.chunk(0.014), 0.81 + rise, 'trim', { sides: 6, parent: lean });
    const n = 8;
    const rim = (i, r, y) => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r];
    for (let i = 0; i < n; i++) // one wedge of cloth per rib, a little thickness under it
      k.hull([[0, 0.8 + rise, 0], [0, 0.77 + rise, 0], ...[i, i + 1].flatMap((e) => [rim(e, 0.42, 0.8), rim(e, 0.42, 0.75), rim(e, 0.24, 0.8 + rise * 0.7)])], i % 2 ? 'trim' : 'accent', { parent: lean });
    k.cyl(0.02, 0.025, 0.05, 'accent', { at: [0, 0.79 + rise, 0], sides: 6, parent: lean });
    return g;
  } },
  { name: 'phone-box', kind: 'prop', footprint: [0.6, 0.6], build(k) {
    // a glazed booth open at the front, a lit band round the top
    const g = group();
    const s = 0.52;
    const p = k.chunk(0.04);
    k.box(s, 0.06, s, 'metal', { sharp: true, parent: g });
    for (const x of [-1, 1]) for (const z of [-1, 1]) slat(k, g, p, 1.1, p, 'teal', [x * (s / 2 - p / 2), 0.05, z * (s / 2 - p / 2)]);
    for (const [at, w, d, tall = 0.72] of [[[-s / 2 + p / 2, 0.3, 0], 0.015, s - 2 * p], [[s / 2 - p / 2, 0.3, 0], 0.015, s - 2 * p, 0.34], [[0, 0.3, -s / 2 + p / 2], s - 2 * p, 0.015]]) {
      slat(k, g, w, tall, d, 'wallMint', at);
      slat(k, g, w + 0.01, 0.03, d, 'teal', [at[0], 0.28, at[2]]);
      slat(k, g, w + 0.01, 0.03, d, 'teal', [at[0], 0.64, at[2]]);
    }
    slat(k, g, s + 0.02, 0.13, s + 0.02, 'glow', [0, 1.14, 0]);
    k.box(s + 0.1, 0.06, s + 0.1, 'teal', { at: [0, 1.27, 0], sharp: true, parent: g });
    slat(k, g, s + 0.05, 0.03, s + 0.05, 'teal', [0, 1.12, 0]);
    // the telephone: a box, a cradle, a handset on its cord
    slat(k, g, 0.22, 0.3, 0.1, 'dark', [0.02, 0.55, -s / 2 + 0.08]);
    slat(k, g, 0.12, 0.1, 0.02, 'metal', [0.05, 0.68, -s / 2 + 0.135]);
    slat(k, g, 0.035, 0.2, 0.05, 'accent', [-0.055, 0.62, -s / 2 + 0.15]);
    slat(k, g, 0.3, 0.025, 0.16, 'metal', [0, 0.5, -s / 2 + 0.1]);
    return g;
  } },
];

/** The kerb along -z: two stones and a gutter; `dropped`: sunk almost flush for a crossing. */
function kerb(k, g, dropped = false) {
  for (const x of [-0.25, 0.25]) slat(k, g, 0.494, dropped ? 0.014 : 0.035, 0.09, dropped ? 'lineAlt' : 'kerb', [x, 0, -0.455]);
  if (!dropped) slat(k, g, 1, 0.004, 0.06, 'asphaltDark', [0, 0, -0.38]);
}
/** Tar poured along a crack: flat strips from point to point [x, z]. */
function tar(k, g, points) {
  for (let i = 1; i < points.length; i++) {
    const [[x0, z0], [x1, z1]] = [points[i - 1], points[i]];
    slat(k, g, Math.hypot(x1 - x0, z1 - z0) + 0.02, 0.005 + i * 0.0006, 0.03, 'asphaltDark', [(x0 + x1) / 2, 0, (z0 + z1) / 2], [0, -Math.atan2(z1 - z0, x1 - x0), 0]);
  }
}
function manhole(k, g, x, z) {
  k.cyl(0.13, 0.13, 0.006, 'asphaltDark', { at: [x, 0, z], sides: sides(k, 16, 8), parent: g });
  k.cyl(0.1, 0.1, 0.011, 'metal', { at: [x, 0, z], sides: sides(k, 16, 8), parent: g });
}
/** Height of the corner shop's roof: the showcase stands a billboard on it. */
const SHOP = 1.78;

/** A 10×10 showcase: the beach road and a side street (columns 4, 5) that runs into it. Homes and
 *  shops behind, a promenade, then sand and a small bay in front. */
export function layout(place) {
  const sea = (x, z) => z >= 9 || (z >= 8 && x >= 3) || (z >= 7 && x >= 7);
  const pick = (x, z, n) => ((Math.imul(x + 1, 73856093) ^ Math.imul(z + 1, 19349663)) >>> 3) % n;
  const nth = (name, v) => `${name}-${v + 1}`;
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const street = x === 4 || x === 5;
      const shore = shoreAt(sea, x, z);
      if (shore?.[0] === 'tile-water') place(nth('tile-water', pick(x, z, 4)), [x, z], pick(z, x, 4) * Q);
      else if (shore) place(shore[0], [x, z], shore[1]);
      else if (street && z === 3) place('tile-junction-1', [x, z], x === 4 ? 0 : -Q);
      else if (street && z === 4) place('tile-junction-2', [x, z], Math.PI);
      else if (z === 3 || z === 4) place(x === 3 ? 'tile-crosswalk' : nth('tile-road', pick(x, z, 3)), [x, z], z === 3 ? 0 : Math.PI);
      else if (street && z <= 2) place(z === 2 ? 'tile-crosswalk' : nth('tile-road', pick(x, z, 3)), [x, z], x === 4 ? Q : -Q);
      else if (z <= 5) place(nth('tile-pavement', pick(x, z, 3)), [x, z]);
      else place(nth('tile-sand', pick(x, z, 3)), [x, z]);
    }
  const PAVED = 0.025; // the paving stones' top
  const on = (name, cell, rot = 0) => place(name, cell, rot, PAVED);
  on('apartments', [0.5, 0.6]);
  on('corner-shop', [2.55, 0.7]);
  place('billboard', [2.3, 0.35], 0.5, SHOP + PAVED);
  on('motel', [7.5, 0.75]);
  // traffic: the lane by the promenade runs toward +x, the far one toward -x
  place('sports-car', [1.6, 4], Q);
  place('van', [7.6, 3], -Q);
  place('sports-car-2', [7.9, 4], Q);
  place('patrol-car', [4, 0.6], 0);
  // the far pavement
  on('street-lamp', [0.2, 2.25]);
  on('traffic-light', [2.9, 2.35], Q);
  on('hydrant', [1.5, 2.3]);
  on('street-lamp', [8.6, 2.25]);
  on('planting-3', [9.3, 2.1]);
  on('bin', [6.5, 2.1]);
  // the promenade
  on('palm', [0.5, 5.1]);
  on('street-lamp', [2.4, 4.95]);
  on('planting-1', [1.5, 5.2]);
  on('bin', [3.4, 5.1]);
  on('phone-box', [4.5, 5.05]);
  on('street-lamp', [6.5, 4.95]);
  on('planting-2', [7.6, 5.2]);
  on('palm', [9.35, 5.3], 2); // the low one
  // the beach
  place('lifeguard-hut', [1.9, 7.2]);
  place('palm-2', [0.3, 6.6], 2.4);
  place('palm-3', [6.3, 6.1], 1.2);
  place('parasol', [4.3, 6.9]);
  place('parasol', [8.2, 6.0], 1.9);
  place('planting-2', [3.4, 6.2]);
}
