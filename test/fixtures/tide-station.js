import * as THREE from 'three';

export const ASSETS = [
  { name: 'quay', kind: 'tile', footprint: [1, 1], build(k) {
    const g = new THREE.Group();
    k.box(1, 0.18, 1, 'basalt', { at: [0, -0.18, 0], sharp: true, parent: g });
    return g;
  } },
  { name: 'tide-gauge', kind: 'structure', footprint: [0.36, 0.36], build(k) {
    const g = new THREE.Group();
    k.box(0.34, 0.15, 0.34, 'basalt', { parent: g });
    k.box(0.16, 1.22, 0.14, 'enamel', { at: [0, 0.13, 0], parent: g });
    for (let i = 0; i < 6; i++) {
      k.box(i % 2 ? 0.06 : 0.11, 0.03, 0.02, 'iron', { at: [0, 0.29 + i * 0.155, 0.07], sharp: true, parent: g });
    }
    return g;
  } },
  { name: 'beacon', kind: 'prop', footprint: [0.5, 0.5], light: true, build(k) {
    const g = new THREE.Group();
    k.cyl(0.15, 0.24, 0.23, 'iron', { parent: g });
    k.cyl(0.14, 0.14, 0.16, 'glow', { at: [0, 0.22, 0], parent: g });
    k.cyl(0.08, 0.2, 0.12, 'iron', { at: [0, 0.37, 0], parent: g });
    return g;
  } },
  { name: 'sample-marker', kind: 'prop', footprint: [0.4, 0.4], variants: 2, build(k) {
    const g = new THREE.Group();
    const height = k.variant ? 0.46 : 0.28;
    k.cyl(0.12, 0.18, 0.12, 'basalt', { parent: g });
    k.cyl(0.085, 0.12, height, 'enamel', { at: [0, 0.11, 0], sides: k.variant ? 4 : 6, parent: g });
    return g;
  } },
];

export function layout(place) {
  for (let z = 2; z < 5; z++) {
    for (let x = 2; x < 6; x++) place('quay', [x, z]);
  }
  place('tide-gauge', [2, 3]);
  place('beacon', [5, 2]);
  place('sample-marker-1', [3, 4]);
  place('sample-marker-2', [4, 4]);
}
