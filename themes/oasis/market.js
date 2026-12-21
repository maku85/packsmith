// A modular oasis market. Doors and displays face +z and shore rotations come from the grid.
import * as THREE from 'three';
import { shoreAt } from '../../src/kit.js';

const group = () => new THREE.Group();
const quarterTurn = Math.PI / 2;

function archOutline(width, height, segments) {
  const radius = width / 2;
  const spring = height - radius;
  return [[-radius, 0], [radius, 0], ...Array.from({ length: segments + 1 }, (_, step) => {
    const angle = Math.PI * step / segments;
    return [radius * Math.cos(angle), spring + radius * Math.sin(angle)];
  })];
}

function adobeOpening(k, g, { x = 0, y, z, width, height, door = false, rotation = 0 }) {
  const position = (depth, up = 0) => [x + Math.sin(rotation) * depth, y + up, z + Math.cos(rotation) * depth];
  const options = (depth, up) => ({ at: position(depth, up), rot: [0, rotation, 0], parent: g });
  const segments = Math.ceil(k.style.facets * 0.6);
  const outline = archOutline(width, height, segments);
  const border = door ? 0.075 : 0.05;
  const molding = archOutline(width + 2 * border, height + 2 * border, segments)
    .map(([px, py]) => [px, py - border]);
  k.extrude(molding, 0.085, 'terracottaLight', {
    ...options(0.01), holes: [outline.map(([px, py]) => [px * (1 - 0.012 / width), py - 0.007])],
  });
  const cutter = k.extrude(outline, 0.27, 'adobe', options(-0.02));
  k.extrude(archOutline(width - 0.025, height - 0.025, segments), 0.035,
    door ? 'woodDark' : 'glowShop', options(-0.107, 0.014));
  if (door) {
    for (const shift of [-0.12, 0.12]) {
      k.box(0.016, height * 0.7, 0.025, 'wood', {
        ...options(-0.083, 0.04), at: position(-0.083, 0.04).map((value, axis) =>
          value + [Math.cos(rotation) * shift, 0, -Math.sin(rotation) * shift][axis]),
        sharp: true,
      });
    }
  } else {
    k.box(width * 0.8, 0.02, 0.018, 'woodDark', {
      ...options(-0.083, height * 0.34), sharp: true,
    });
  }
  return cutter;
}

function adobeBase(k, g, w, d, h) {
  k.box(w + 0.05, 0.17, d + 0.05, 'stone', { parent: g });
  return k.box(w, h, d, 'adobe', { at: [0, 0.15, 0], parent: g });
}

function masonryAccents(k, g, w, d, h) {
  for (const side of [-1, 1]) {
    const rotation = side > 0 ? 0 : Math.PI;
    for (const [shift, y, span] of [[0.08, 0.25, 0.19], [0.18, 0.35, 0.13], [0.1, h - 0.16, 0.15]]) {
      for (const end of [-1, 1]) {
        if (w < 1.6 && side === 1 && end === -1 && y < 0.4) continue;
        k.box(span, 0.065, 0.024, 'terracottaLight', {
          at: [end * (w / 2 - 0.15 - shift), y, side * (d / 2)], rot: [0, rotation, 0],
          sharp: true, parent: g,
        });
      }
    }
  }
}

function dome(k, g, r, base, role, x = 0, z = 0) {
  const height = r * k.style.roofPitch;
  const samples = Math.ceil(k.style.facets * 0.35);
  const profile = [[0, 0], [r, 0]];
  for (let step = 1; step <= samples; step++) {
    const turn = quarterTurn * step / samples;
    profile.push([step === samples ? 0 : r * Math.cos(turn), height * Math.sin(turn)]);
  }
  k.lathe(profile, role, { at: [x, base, z], parent: g });
}

function jar(k, g, x, z, scale, role) {
  const profile = [
    [0, 0], [0.083, 0], [0.116, 0.04], [0.146, 0.13], [0.13, 0.21],
    [0.073, 0.26], [0.071, 0.291], [0.089, 0.298], [0.089, 0.320],
    [0.047, 0.320], [0.045, 0.26], [0, 0.25],
  ];
  k.lathe(profile, role, { at: [x, 0, z], scale: [scale, scale, scale], parent: g });
  k.lathe([[0.144, 0.108], [0.15, 0.119], [0.151, 0.145], [0.144, 0.16]], 'linen', {
    at: [x, 0, z], scale: [scale, scale, scale], parent: g,
  });
}

function awning(k, g, width, base, length, start, cloth, drop) {
  const count = 7;
  const stripe = width / count;
  const arch = [[0, 0.15], [0.27, 0.17], [0.6, 0.12], [1, 0]];
  const profile = [
    ...arch.map(([distance, rise]) => [distance * length, (rise * k.style.roofPitch)]),
    ...[...arch].reverse().map(([distance, rise]) => [distance * length, (rise * k.style.roofPitch) - 0.036]),
  ];
  for (let index = 0; index < count; index++) {
    const x = (index - (count - 1) / 2) * stripe;
    const role = index % 2 ? 'linen' : cloth;
    k.extrude(profile, stripe, role, {
      at: [x, base, start], rot: [0, -quarterTurn, 0], parent: g,
    });
    k.extrude([[-stripe / 2, 0], [stripe / 2, 0], [stripe / 2, -drop * 0.5],
      [stripe / 4, -drop], [-stripe / 4, -drop], [-stripe / 2, -drop * 0.5]],
    0.034, role, { at: [x, base - 0.01, start + length], parent: g });
  }
}

export const ASSETS = [
  { name: 'tile-sand', kind: 'tile', footprint: [1, 1], variants: 3, build(k) {
    const g = group();
    k.slab(g, 'sand');
    const count = [1, 3, 0][k.variant];
    for (let i = 0; i < count; i++) {
      k.blob(0.035 + k.rand() * 0.04, 'trail', {
        at: [k.inside(), 0.006, k.inside()], scale: [1.35, 0.18, 0.8], detail: 0, parent: g,
      });
    }
    return g;
  } },
  { name: 'tile-road', kind: 'tile', footprint: [1, 1], variants: 2, build(k) {
    const g = group();
    k.slab(g, 'trail');
    for (let i = 0; i <= k.variant; i++) {
      const x = k.inside();
      const z = k.inside();
      k.extrude([[-0.09, -0.02], [0.06, -0.05], [0.1, 0.012], [0.015, 0.06], [-0.07, 0.035]],
        0.028, 'sand', { at: [x, -0.008, z], rot: [-quarterTurn, 0, k.rand()], parent: g });
    }
    return g;
  } },
  { name: 'tile-pavers', kind: 'tile', footprint: [1, 1], variants: 2, build(k) {
    const g = group();
    k.slab(g, 'trail');
    for (const z of [-0.33, 0, 0.33]) {
      const shift = (k.variant === 0 ? 0.04 : 0.09) * (z === 0 ? 1 : -1);
      const setters = [[-0.49, -0.17 + shift], [-0.155 + shift, 0.17 + shift], [0.185 + shift, 0.49]];
      for (const [left, right] of setters) {
        const half = (right - left) / 2;
        const bevel = 0.03;
        k.extrude([[-half + bevel, -0.145], [half - bevel, -0.145], [half, -0.115],
          [half, 0.115], [half - bevel, 0.145], [-half + bevel, 0.145],
          [-half, 0.115], [-half, -0.115]], 0.028, 'paving',
        { at: [(left + right) / 2, -0.01, z], rot: [-quarterTurn, 0, 0], parent: g });
      }
    }
    return g;
  } },
  { name: 'tile-water', kind: 'tile', variants: 4, footprint: [1, 1], build(k) {
    const g = group();
    k.shore(g, 'open', { bed: 'bed', water: 'water' });
    return g;
  } },
  ...['edge', 'outer', 'inner'].map((shape) => ({
    name: shape === 'edge' ? 'tile-shore' : `tile-shore-${shape}`, kind: 'tile', footprint: [1, 1],
    build(k) {
      const g = group();
      k.shore(g, shape, { land: 'sand', bed: 'bed', water: 'water' });
      return g;
    },
  })),

  { name: 'trade-hall', kind: 'structure', footprint: [2.4, 1.85], build(k) {
    const g = group();
    const w = 2.2;
    const d = 1.67;
    const h = 1.25;
    const roof = 0.15 + h;
    const wall = adobeBase(k, g, w, d, h);
    const openings = [adobeOpening(k, g, { y: 0.16, z: d / 2, width: 0.54, height: 0.85, door: true })];
    for (const face of [-1, 1]) {
      for (const x of [-0.72, 0.72]) {
        openings.push(adobeOpening(k, g, {
          x, y: 0.58, z: face * d / 2, rotation: face > 0 ? 0 : Math.PI, width: 0.27, height: 0.37,
        }));
      }
    }
    for (const side of [-1, 1]) {
      openings.push(adobeOpening(k, g, {
        x: side * w / 2, y: 0.59, z: 0, rotation: side * quarterTurn, width: 0.34, height: 0.38,
      }));
    }
    k.carve(wall, ...openings);
    masonryAccents(k, g, w, d, h);
    k.box(w + 0.1, 0.075, d + 0.1, 'terracotta', { at: [0, roof - 0.06, 0], sharp: true, parent: g });
    k.box(w + 0.16, 0.085, d + 0.16, 'adobe', { at: [0, roof, 0], sharp: true, parent: g });
    for (const x of [-0.97, -0.50, 0, 0.50, 0.97]) {
      for (const z of [-0.81, 0.81]) {
        k.box(0.23, 0.16, 0.16, 'adobe', { at: [x, roof + 0.07, z], sharp: true, parent: g });
      }
    }
    k.cyl(0.64, 0.66, 0.13, 'terracottaLight', { at: [0, roof + 0.075, -0.04], parent: g });
    dome(k, g, 0.65, roof + 0.18, 'clothAlt', 0, -0.04);
    k.lathe([[0, 0], [0.068, 0], [0.082, 0.045], [0.04, 0.09], [0, 0.14]], 'brass', {
      at: [0, roof + 0.17 + 0.65 * k.style.roofPitch, -0.04], parent: g,
    });
    return g;
  } },
  { name: 'wayhouse', kind: 'structure', variants: 2, footprint: [1.75, 1.65], build(k) {
    const g = group();
    const w = [1.32, 1.55][k.variant];
    const d = [1.43, 1.30][k.variant];
    const h = [1.42, 1.13][k.variant];
    const roof = h + 0.15;
    const wall = adobeBase(k, g, w, d, h);
    const openings = [
      adobeOpening(k, g, { x: -0.25, y: 0.16, z: d / 2, width: 0.40, height: 0.76, door: true }),
      adobeOpening(k, g, { x: 0.33, y: 0.57, z: d / 2, width: 0.28, height: 0.37 }),
      adobeOpening(k, g, { y: 0.56, z: -d / 2, width: 0.36, height: 0.36, rotation: Math.PI }),
      adobeOpening(k, g, { x: w / 2, y: 0.57, z: 0.10, width: 0.27, height: 0.35, rotation: quarterTurn }),
      adobeOpening(k, g, { x: -w / 2, y: 0.57, z: -0.12, width: 0.27, height: 0.35, rotation: -quarterTurn }),
    ];
    k.carve(wall, ...openings);
    masonryAccents(k, g, w, d, h);
    k.box(w + 0.085, 0.09, d + 0.085, 'terracotta', { at: [0, roof - 0.07, 0], sharp: true, parent: g });
    k.box(w + 0.12, 0.095, d + 0.12, 'adobe', { at: [0, roof, 0], sharp: true, parent: g });
    for (const face of [-1, 1]) {
      for (const x of [-0.44, 0, 0.44]) {
        k.cyl(0.037, 0.041, 0.19, 'woodDark', {
          at: [x, roof - 0.18, face * (d / 2 - 0.08)], rot: [face * quarterTurn, 0, 0], sides: 7, parent: g,
        });
      }
    }
    if (k.variant === 0) {
      const shade = group();
      shade.position.set(-0.22, 0, 0);
      g.add(shade);
      awning(k, shade, 0.78, 1.01, 0.14, d / 2 - 0.015, 'clothAlt', 0.075);
      k.box(0.2, 0.27, 0.22, 'adobe', { at: [0.40, roof + 0.04, -0.42], parent: g, sharp: true });
      k.box(0.26, 0.045, 0.27, 'terracotta', {
        at: [0.40, roof + 0.30, -0.42], parent: g, sharp: true,
      });
    } else {
      for (const x of [-0.34, 0.34]) {
        dome(k, g, 0.31, roof + 0.09, 'terracotta', x, -0.12);
      }
    }
    return g;
  } },
  { name: 'market-stall', kind: 'structure', footprint: [1.75, 1.3], variants: 2,
    collider: [
      { size: [1.5, 0.65, 0.37], at: [0, 0.325, 0.38] },
      ...[-0.7, 0.7].map((x) => ({ size: [0.1, 1.35, 0.1], at: [x, 0.675, -0.47] })),
    ], build(k) {
      const g = group();
      const cloth = k.variant === 0 ? 'cloth' : 'clothAlt';
      for (const x of [-0.7, 0.7]) {
        for (const z of [-0.47, 0.49]) {
          k.box(k.chunk(0.075), 1.29, k.chunk(0.075), 'woodDark', {
            at: [x, 0, z], sharp: true, parent: g,
          });
        }
        k.box(0.078, 0.08, 1.07, 'wood', { at: [x, 1.24, 0], sharp: true, parent: g });
      }
      for (const z of [-0.47, 0.49]) {
        k.box(1.59, 0.07, 0.078, 'woodDark', { at: [0, 1.24, z], sharp: true, parent: g });
      }
      awning(k, g, 1.70, 1.32, 1.17, -0.59, cloth, 0.11);
      k.box(1.46, 0.44, 0.30, 'wood', { at: [0, 0.02, 0.39], sharp: true, parent: g });
      k.box(1.60, 0.09, 0.44, 'woodDark', { at: [0, 0.46, 0.37], sharp: true, parent: g });
      for (const x of [-0.60, -0.40, -0.20, 0, 0.20, 0.40, 0.60]) {
        k.box(0.13, 0.40, 0.025, 'woodDark', { at: [x, 0.06, 0.545], sharp: true, parent: g });
      }
      if (k.variant === 0) {
        const goods = group();
        goods.position.y = 0.55;
        g.add(goods);
        jar(k, goods, -0.51, 0.37, 0.77, 'terracotta');
        jar(k, goods, -0.24, 0.37, 0.71, 'clothAlt');
        for (const x of [0.08, 0.34, 0.60]) {
          k.cyl(0.105, 0.075, 0.06, 'linen', { at: [x, 0.55, 0.35], parent: g });
          k.blob(0.09, 'fruit', { at: [x, 0.615, 0.35], scale: [1, 0.65, 1], detail: 0, parent: g });
        }
      } else {
        for (const [i, role] of ['cloth', 'linen', 'terracottaLight', 'clothAlt'].entries()) {
          k.cyl(0.069, 0.069, 0.29, role, {
            at: [-0.48 + i * 0.31, 0.619, 0.22], rot: [quarterTurn, 0, 0], parent: g,
          });
        }
      }
      return g;
    } },
  { name: 'caravan-gate', kind: 'structure', footprint: [2.17, 0.79],
    collider: [
      ...[-0.78, 0.78].map((x) => ({ size: [0.54, 1.65, 0.74], at: [x, 0.825, 0] })),
      { size: [1.12, 0.25, 0.55], at: [0, 1.49, 0] },
    ], build(k) {
      const g = group();
      const outer = [[-1.06, 0], [1.06, 0], [1, 1.52], [0.87, 1.67], [0.57, 1.67],
        [0.49, 1.84], [-0.49, 1.84], [-0.57, 1.67], [-0.87, 1.67], [-1, 1.52]];
      const opening = archOutline(1.04, 1.48, k.style.facets).map(([x, y]) => [x, y - 0.07]);
      const wall = k.extrude(outer, 0.57, 'adobe', { round: k.style.round * 0.11, parent: g });
      const cutter = k.extrude(opening, 0.67, 'adobe', { parent: g });
      k.carve(wall, cutter);
      const trim = archOutline(1.30, 1.61, k.style.facets).map(([x, y]) => [x, y + 0.02]);
      const trimInside = archOutline(1.065, 1.495, k.style.facets).map(([x, y]) => [x, y - 0.08]);
      for (const z of [-0.275, 0.275]) {
        for (let index = 0; index < k.style.facets; index++) {
          const points = [trim[index + 2], trim[index + 3], trimInside[index + 3], trimInside[index + 2]];
          k.extrude(points, 0.10, index % 2 ? 'terracottaLight' : 'stone', {
            at: [0, 0, z], parent: g,
          });
        }
        for (const x of [-0.593, 0.593]) {
          for (let row = 0; row < 7; row++) {
            k.box(0.12, 0.139, 0.11, row % 2 ? 'terracottaLight' : 'stone', {
              at: [x, 0.02 + row * 0.14, z], sharp: true, parent: g,
            });
          }
        }
      }
      for (const x of [-0.79, 0.79]) {
        k.box(0.53, 0.12, 0.74, 'stone', { at: [x, 0, 0], sharp: true, parent: g });
      }
      k.box(1.2, 0.10, 0.66, 'terracotta', { at: [0, 1.78, 0], sharp: true, parent: g });
      return g;
    } },

  { name: 'date-palm', kind: 'nature', footprint: [1.9, 1.9], variants: 3, sway: true,
    shape: 'cylinder', collider: [0.26, 1.65, 0.26], build(k) {
      const g = group();
      const tall = [1.82, 2.12, 1.62][k.variant];
      const lean = [0.19, -0.23, 0.11][k.variant];
      const radius = k.chunk(0.077);
      const trunk = k.lathe([[0, 0], [radius * 1.52, 0], [radius * 1.22, 0.15], [radius, tall * 0.4],
        [radius * 0.85, tall * 0.7], [radius, tall - 0.1], [radius * 1.12, tall], [0, tall]], 'wood', { parent: g });
      k.deform(trunk, (p) => { p[0] += lean * (p[1] / tall) ** 2; }, { edge: tall / 6 });
      for (let i = 1; i < 9; i++) {
        const y = tall * (i / 10);
        const ratio = i < 4 ? 1.30 - i * 0.075 : 0.99 - (i - 4) * 0.03;
        k.cyl(radius * ratio, radius * (ratio + 0.09), 0.025, 'terracottaLight', {
          at: [lean * (y / tall) ** 2, y, 0], sides: Math.max(6, Math.floor(k.style.facets * 0.7)),
          parent: g,
        });
      }
      k.blob(0.145, 'jade', { at: [lean, tall, 0], scale: [1, 0.68, 1], detail: 0, parent: g });
      const fronds = [7, 8, 6][k.variant];
      for (let i = 0; i < fronds; i++) {
        const angle = (i / fronds) * Math.PI * 2 + k.jit(0.25);
        const length = 0.59 + k.rand() * 0.14;
        const upper = i % 2 === 0;
        k.extrude([[0, 0], [length * 0.22, 0.12], [length * 0.53, upper ? 0.21 : 0.12],
          [length * 0.82, upper ? 0.12 : -0.07], [length, upper ? -0.04 : -0.27],
          [length * 0.70, upper ? 0.04 : -0.09], [length * 0.40, 0.055]],
        0.12, upper ? 'leaf' : 'jade', {
          at: [lean + Math.cos(angle) * 0.045, tall, -Math.sin(angle) * 0.045],
          rot: [0, angle, 0], taper: [0.96, 0.74], parent: g,
        });
      }
      for (const [x, z] of [[-0.09, 0.06], [0.05, 0.105], [0.12, -0.02]]) {
        k.blob(0.06, 'fruit', { at: [lean + x, tall - 0.055, z], detail: 0, parent: g });
      }
      return g;
    } },
  { name: 'agave', kind: 'nature', footprint: [0.68, 0.68], sway: true, collider: false, build(k) {
    const g = group();
    for (let i = 0; i < 9; i++) {
      const reach = 0.21 + k.rand() * 0.14;
      const tip = 0.14 + k.rand() * 0.10;
      const stem = [[0, 0], [reach * 0.51, 0.08], [reach, tip], [reach * 0.48, 0.017]];
      k.extrude(stem, 0.064, i % 2 ? 'leaf' : 'jade', { at: [0, 0.016, 0],
        rot: [0, i * 2.4, 0], taper: 0.74, parent: g });
    }
    return g;
  } },
  { name: 'sandstone', kind: 'nature', footprint: [0.95, 0.8], variants: 2, shape: 'hull', build(k) {
    const g = group();
    const height = [0.26, 0.46][k.variant];
    const main = k.blob(0.32, 'stone', {
      at: [-0.08, 0.125, -0.06], scale: [1.1, height / 0.32, 0.75], detail: 1, lumpy: 0.26, parent: g,
    });
    k.trim(main, { below: 0 });
    const piece = k.blob(0.2, 'terracottaLight', {
      at: [0.19, 0.07, 0.12], scale: [1.12, 0.67, 1], detail: 1, lumpy: 0.24, parent: g,
    });
    k.trim(piece, { below: 0 });
    return g;
  } },
  { name: 'pond-reeds', kind: 'nature', footprint: [0.56, 0.5], sway: true, collider: false,
    base: -0.065, bob: false, build(k) {
      const g = group();
      for (const [x, z, h] of [[-0.12, 0.06, 0.32], [-0.06, -0.12, 0.39], [0.08, 0.08, 0.34],
        [0.12, -0.07, 0.42]]) {
        k.cyl(0.009, 0.013, h, 'reed', { at: [x, 0, z], sides: 5, parent: g });
        k.lathe([[0.011, 0], [0.023, 0.025], [0.023, 0.091], [0, 0.105]], 'fruit', {
          at: [x, h - 0.035, z], parent: g,
        });
        k.tuft('leaf', { at: [x, 0, z], h: h * 0.7, blades: 3, parent: g });
      }
      return g;
    } },

  { name: 'amphora', kind: 'prop', variants: 2, footprint: [0.39, 0.36], dynamic: { mass: 26 },
    // Keep the push collider around the vessel body and below the rim.
    collider: [0.33, 0.30, 0.30], build(k) {
      const g = group();
      jar(k, g, 0, 0, [1.0, 1.10][k.variant], ['terracotta', 'clothAlt'][k.variant]);
      for (const sign of [-1, 1]) {
        const outer = [[0.065, 0.28], [0.135, 0.29], [0.182, 0.245], [0.165, 0.19], [0.125, 0.145], [0.10, 0.17]];
        const hole = [[0.091, 0.26], [0.131, 0.265], [0.155, 0.239], [0.138, 0.202], [0.119, 0.182]];
        k.extrude(outer.map(([x, y]) => [sign * x, y]), 0.038,
          k.variant === 0 ? 'terracotta' : 'clothAlt', {
            holes: [hole.map(([x, y]) => [sign * x, y])], parent: g,
          });
      }
      return g;
    } },
  { name: 'date-basket', kind: 'prop', footprint: [0.47, 0.47], shape: 'cylinder', dynamic: { mass: 9 }, build(k) {
    const g = group();
    k.lathe([[0, 0], [0.144, 0], [0.165, 0.042], [0.224, 0.19], [0.206, 0.22],
      [0.172, 0.15], [0.118, 0.035], [0, 0.035]], 'wood', { parent: g });
    for (const [r, y] of [[0.177, 0.075], [0.195, 0.122], [0.215, 0.176], [0.212, 0.205]]) {
      k.torus(r, 0.013, 'linen', { at: [0, y, 0], rot: [quarterTurn, 0, 0], sides: Math.max(8, k.style.facets - 2), parent: g });
    }
    k.cyl(0.167, 0.128, 0.116, 'fruit', { at: [0, 0.05, 0], parent: g });
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.4;
      const r = Math.sqrt(i / 13) * 0.15;
      k.blob(0.03, i % 3 ? 'fruit' : 'terracottaLight', {
        at: [Math.cos(angle) * r, 0.169 + k.jit(0.04), Math.sin(angle) * r],
        scale: [1.4, 0.7, 0.74], rot: [0, angle, 0], detail: 0, parent: g,
      });
    }
    return g;
  } },
  { name: 'woven-rug', kind: 'prop', footprint: [0.81, 1.35], collider: false, variants: 2, build(k) {
    const g = group();
    const role = ['cloth', 'clothAlt'][k.variant];
    k.box(0.78, 0.024, 1.18, role, { sharp: true, parent: g });
    for (const x of [-0.33, 0.33]) {
      k.box(0.045, 0.009, 1.18, 'linen', { at: [x, 0.02, 0], sharp: true, parent: g });
    }
    for (const z of [-0.48, 0.48]) {
      k.box(0.61, 0.009, 0.055, 'linen', { at: [0, 0.02, z], sharp: true, parent: g });
      for (let i = -5; i <= 5; i++) {
        k.box(0.027, 0.018, 0.125, 'linen', { at: [i * 0.064, 0, Math.sign(z) * 0.609],
          sharp: true, parent: g });
      }
    }
    for (const z of [-0.29, 0, 0.29]) {
      const diamond = [[0, 0.126], [0.23, 0], [0, -0.126], [-0.23, 0]];
      k.extrude(diamond, 0.012, 'linen', { at: [0, 0.021, z], rot: [-quarterTurn, 0, 0], parent: g });
      k.extrude(diamond.map(([x, y]) => [x * 0.56, y * 0.60]), 0.008, 'terracotta', {
        at: [0, 0.03, z], rot: [-quarterTurn, 0, 0], parent: g,
      });
    }
    return g;
  } },
  { name: 'goods-crate', kind: 'prop', footprint: [0.60, 0.49], dynamic: { mass: 27 }, build(k) {
    const g = group();
    k.box(0.55, 0.34, 0.44, 'wood', { parent: g, sharp: true });
    k.planks(0.56, 0.45, 'wood', { at: [0, 0.34, 0], board: 0.11, parent: g });
    for (const [x, z] of [[-0.25, -0.20], [-0.25, 0.20], [0.25, -0.20], [0.25, 0.20]]) {
      k.box(0.088, 0.41, 0.084, 'woodDark', { at: [x, 0, z], sharp: true, parent: g });
    }
    for (const z of [-0.223, 0.223]) {
      k.box(0.54, 0.052, 0.027, 'woodDark', { at: [0, 0.09, z], sharp: true, parent: g });
      k.box(0.55, 0.05, 0.027, 'woodDark', { at: [0, 0.275, z], sharp: true, parent: g });
    }
    return g;
  } },
  { name: 'lantern-standard', kind: 'prop', footprint: [0.46, 0.42], shape: 'cylinder',
    collider: [0.25, 1.22, 0.25], light: { range: 3, intensity: 1.8 }, build(k) {
      const g = group();
      k.cyl(0.107, 0.17, 0.09, 'stone', { parent: g });
      k.cyl(0.039, 0.049, 1.01, 'woodDark', { at: [0, 0.08, 0], parent: g });
      k.box(0.26, 0.053, 0.061, 'woodDark', { at: [0.095, 0.98, 0], sharp: true, parent: g });
      const pivot = group();
      pivot.position.set(0.185, 0.99, 0);
      g.add(pivot);
      k.swing(pivot, 0.12, 'z');
      k.torus(0.027, 0.007, 'brass', { at: [0, -0.026, 0], parent: pivot });
      k.cyl(0.065, 0.095, 0.057, 'brass', { at: [0, -0.097, 0], sides: 6, parent: pivot });
      k.cyl(0.079, 0.064, 0.14, 'glow', { at: [0, -0.231, 0], sides: 6, parent: pivot });
      k.cyl(0.065, 0.058, 0.031, 'brass', { at: [0, -0.25, 0], sides: 6, parent: pivot });
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        k.box(0.015, 0.147, 0.015, 'brass', {
          at: [Math.sin(angle) * 0.066, -0.237, Math.cos(angle) * 0.066], sharp: true, parent: pivot,
        });
      }
      return g;
    } },
];

export function layout(place) {
  const isWater = (x, z) => x >= 3 && x <= 6 && z >= 3 && z <= 6
    || x >= 4 && x <= 6 && z === 7;
  for (let x = 0; x < 10; x++) {
    for (let z = 0; z < 10; z++) {
      const shore = shoreAt(isWater, x, z);
      if (shore) {
        const [name, rot] = shore;
        const hash = (x * 73 ^ z * 157) >>> 0;
        const file = name === 'tile-water' ? `${name}-${hash % 4 + 1}` : name;
        place(file, [x, z], rot + (name === 'tile-water' ? quarterTurn * (hash >> 3 & 3) : 0));
      } else {
        const plaza = z === 2 && x >= 1 && x <= 8 || x === 7 && z >= 3 && z <= 8;
        const road = (z >= 4 && z <= 6 && x === 2) || (z === 7 && x >= 1 && x <= 3)
          || (z === 8 && x >= 3 && x <= 7) || (z === 9 && x >= 6 && x <= 7);
        place(plaza ? 'tile-pavers' : road ? 'tile-road' : 'tile-sand', [x, z]);
      }
    }
  }

  place('trade-hall', [2.4, 0.9], 0);
  place('wayhouse-1', [5.26, 0.94], 0);
  place('wayhouse-2', [8.05, 1.20], 0);
  place('market-stall-1', [1.15, 4.35], quarterTurn);
  place('market-stall-2', [8.30, 4.56], -0.20);
  place('caravan-gate', [6.8, 9.02], 0);

  for (const [point, rotation] of [[[0.30, 1.06], 0], [[6.94, 0.25], 1.05], [[9.02, 2.76], 1.5],
    [[2.10, 5.79], 2.4], [[8.81, 6.46], 1.7]]) place('date-palm', point, rotation);
  for (const point of [[0.64, 2.48], [2.7, 6.23], [8.57, 8.59], [9.07, 5.72], [3.74, 8.44]]) place('agave', point);
  for (const point of [[0.18, 7.57], [9.08, 8.27], [3.49, 7.81], [8.78, 0.12]]) place('sandstone', point, 0.7);
  for (const point of [[3.09, 5.35], [6.74, 6.64], [5.68, 2.73], [4.1, 7.16]]) place('pond-reeds', point, 0.4);

  place('woven-rug-1', [8.28, 5.67], quarterTurn - 0.20);
  place('woven-rug-2', [2.03, 4.48], 0.17);
  for (const point of [[1.63, 2.04], [3.30, 1.99], [8.67, 5.31], [5.83, 1.92]]) place('amphora', point);
  for (const point of [[1.00, 5.32], [7.70, 5.43], [6.05, 2.05]]) place('date-basket', point);
  for (const point of [[0.57, 4.91], [4.59, 2.01], [9.13, 4.67]]) place('goods-crate', point, 0.25);
  for (const point of [[3.64, 2.20], [6.86, 2.25], [7.47, 6.65], [5.51, 8.67], [7.97, 8.67]]) {
    place('lantern-standard', point);
  }
}
