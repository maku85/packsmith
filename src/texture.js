// Procedural textures (style.texture): wood grain, shingles, stone, ground, plaster, brushed metal,
// drawn in the browser, tiling, as small JPEGs the .glb carries, so engines show them too. The map
// is a grey detail the material's colour tints; a normal map from the same heights gives relief.
// UVs come from unwrap(): a box projection in each part's own frame, so grain follows a log's length.
import * as THREE from 'three';
import { createNoise4D } from 'simplex-noise';

export const KINDS = ['wood', 'end', 'shingle', 'stone', 'ground', 'plaster', 'metal'];
// what a role's name says it is made of, as src/surface.js does for roughness: stoneDark is stone
const BY_NAME = [
  ['end', /^(woodCut|cut|endGrain)(?![a-z])/],
  ['wood', /^(wood|log|plank|beam|timber|board|deck|crate|barrel|canoe|boat|oar|fence|post)(?![a-z])/],
  ['shingle', /^(roof|shingle)(?![a-z])/],
  ['stone', /^(stone|rock|boulder|scree|cobble|brick|bed|cliff|masonry)(?![a-z])/],
  ['ground', /^(grass|moss|dirt|sand|sawdust|path|soil|mud|earth|gravel)(?![a-z])/],
  ['plaster', /^(plaster|wall|stucco|adobe|clay)(?![a-z])/],
  ['metal', /^(metal|iron|steel|blade|gold|brass|bronze|copper)(?![a-z])/],
];
/** The kind of texture a role gets under style.texture ({ role: kind | false } over the name's), or null. */
export const kindOf = (role, texture) =>
  !texture || role === 'water' || role.startsWith('glow') ? null
    : texture[role] === false ? null : (texture[role] ?? BY_NAME.find(([, name]) => name.test(role))?.[0] ?? null);

const METRES = { wood: 1, end: 0.4, shingle: 1.2, stone: 0.8, ground: 1, plaster: 1.5, metal: 0.6 }; // metres one texture spans
const SIZE = 256;

// seeded (mulberry32), so a pack's textures are the same on every run
let seed = 0x9e3779b9;
const noise = createNoise4D(() => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
});
/** Noise that tiles over u, v in 0…1: walked round two circles in 4D, fu and fv cycles across. */
const T = (u, v, fu, fv, o = 0) => {
  const [a, b] = [u * 2 * Math.PI, v * 2 * Math.PI];
  const [ru, rv] = [fu / (2 * Math.PI), fv / (2 * Math.PI)];
  return noise(Math.cos(a) * ru + o, Math.sin(a) * ru, Math.cos(b) * rv, Math.sin(b) * rv + o);
};
const fbm = (u, v, fu, fv) => 0.6 * T(u, v, fu, fv) + 0.3 * T(u, v, fu * 2, fv * 2, 3) + 0.1 * T(u, v, fu * 4, fv * 4, 7);
// heights 0…1; wood grain and metal brushing run along u
const HEIGHT = {
  wood: (u, v) => 0.6 + 0.2 * T(u, v, 2, 40) + 0.2 * fbm(u, v, 1, 10),
  end: (u, v) => 0.7 + 0.15 * T(u, v, 6, 6) + 0.15 * T(u, v, 40, 40, 5),
  shingle: (u, v) => {
    const rows = 8;
    const row = Math.floor(v * rows);
    const across = (u * 5 + (row % 2) / 2) % 1;
    const down = (v * rows) % 1; // 0 at a row's lower edge, in the shadow of the row above
    const face = 0.62 + 0.18 * T(u, row / rows, 3, rows) + 0.1 * T(u, v, 30, 30, 2);
    return face * (across < 0.04 ? 0.45 : 1) * (0.55 + 0.45 * Math.min(1, down * 5));
  },
  stone: (u, v) => (0.6 + 0.3 * fbm(u, v, 5, 5) + 0.1 * T(u, v, 48, 48, 4)) * (Math.abs(fbm(u, v, 3, 3)) < 0.03 ? 0.55 : 1),
  ground: (u, v) => 0.6 + 0.2 * fbm(u, v, 8, 8) + 0.2 * T(u, v, 64, 64, 6),
  plaster: (u, v) => 0.85 + 0.1 * fbm(u, v, 10, 10) + 0.05 * T(u, v, 80, 80, 8),
  metal: (u, v) => 0.8 + 0.12 * T(u, v, 2, 128) + 0.08 * fbm(u, v, 6, 6),
};

const made = new Map();
/** The kind's colour detail and normal map, drawn once per page. */
function maps(kind) {
  if (!made.has(kind)) {
    const h = new Float32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) h[y * SIZE + x] = Math.min(1, Math.max(0, HEIGHT[kind](x / SIZE, y / SIZE)));
    const at = (x, y) => h[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
    const draw = (pixel) => {
      const c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
      const x = c.getContext('2d');
      const d = x.createImageData(SIZE, SIZE);
      for (let y = 0; y < SIZE; y++) for (let i = 0; i < SIZE; i++) d.data.set([...pixel(i, y), 255], (y * SIZE + i) * 4);
      x.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.userData.mimeType = 'image/jpeg'; // GLTFExporter: a tenth of a PNG for noise like this
      return t;
    };
    const map = draw((x, y) => Array(3).fill(Math.round(255 * (0.5 + 0.5 * at(x, y)))));
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = draw((x, y) => {
      const [dx, dy] = [(at(x + 1, y) - at(x - 1, y)) * 2.5, (at(x, y + 1) - at(x, y - 1)) * 2.5];
      const l = Math.hypot(dx, dy, 1);
      return [(-dx / l) * 127.5 + 127.5, (dy / l) * 127.5 + 127.5, (1 / l) * 127.5 + 127.5];
    });
    made.set(kind, { map, normalMap });
  }
  return made.get(kind);
}

/** What src/kit.js puts on a role's material: its maps (only the colour map on an unlit one), or nothing. */
export function textured(role, texture, unlit) {
  const kind = kindOf(role, texture);
  if (!kind) return {};
  const { map, normalMap } = maps(kind);
  return unlit ? { map } : { map, normalMap };
}

/**
 * UVs for every textured part of obj: each face projected along the axis of the part's own frame it
 * turns to most, in metres over the kind's span; of the other two axes u runs along the part's
 * longest side, so grain follows a log or a plank and shingle rows run along a roof board.
 */
export function unwrap(obj, texture) {
  obj.updateMatrixWorld(true);
  const toObj = obj.matrixWorld.clone().invert();
  const scale = new THREE.Vector3();
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  obj.traverse((m) => {
    const kind = m.isMesh && m.material.map && kindOf(m.material.name, texture);
    if (!kind) return;
    toObj.clone().multiply(m.matrixWorld).decompose(a, new THREE.Quaternion(), scale);
    const g = (m.geometry = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry);
    g.computeBoundingBox();
    const size = g.boundingBox.getSize(new THREE.Vector3()).multiply(scale).toArray();
    const long = size.indexOf(Math.max(...size));
    const pos = g.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    const k = scale.toArray().map((s) => s / METRES[kind]);
    for (let f = 0; f < pos.count; f += 3) {
      [a, b, c].forEach((v, j) => v.fromBufferAttribute(pos, f + j).multiply(scale));
      const n = b.clone().sub(a).cross(c.clone().sub(a)).toArray().map(Math.abs);
      const drop = n.indexOf(Math.max(...n));
      const [i, j] = [0, 1, 2].filter((x) => x !== drop);
      const [ua, va] = long === j || (long === drop && size[j] > size[i]) ? [j, i] : [i, j];
      for (let q = 0; q < 3; q++) uv.set([pos.getComponent(f + q, ua) * k[ua], pos.getComponent(f + q, va) * k[va]], (f + q) * 2);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  });
}
