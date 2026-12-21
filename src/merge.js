// What an exported file is made of: an asset is built from dozens of small parts, but an engine
// draws each mesh on its own, so the still ones are joined, one mesh per material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Joins the still meshes of one material, in place. What moves stays apart: animated nodes, and
 * k.part()s, each with its own joined meshes inside. keepParts: joins nothing. Either way every
 * mesh gets a name of its own, its material's: wood, wood-2, …
 */
export function mergeParts(obj, clip, keepParts = false) {
  const moving = new Set(clip?.tracks.map((t) => t.name.split('.')[0]));
  const apart = (o) => o === obj || o.userData.part || moving.has(o.name);
  if (!keepParts) {
    obj.updateMatrixWorld(true);
    const joined = new Map();
    const still = [];
    obj.traverse((m) => {
      if (!m.isMesh || apart(m) || m.geometry.morphAttributes.position) return;
      let home = m.parent;
      while (!apart(home)) home = home.parent;
      const to = home.matrixWorld.clone().invert().multiply(m.matrixWorld);
      if (to.determinant() < 0) return; // mirrored: baking it in would turn its faces inside out
      const key = [home.uuid, m.material.uuid, Boolean(m.geometry.index), ...Object.keys(m.geometry.attributes).sort()].join();
      if (!joined.has(key)) joined.set(key, { home, material: m.material, geometries: [] });
      joined.get(key).geometries.push(m.geometry.clone().applyMatrix4(to));
      still.push(m);
    });
    for (const m of still) {
      // a joined mesh may still carry a part: its place is kept, its shape is not
      if (m.children.length) m.parent.add(placeOf(m).add(...m.children));
      m.removeFromParent();
    }
    for (const { home, material, geometries } of joined.values()) home.add(new THREE.Mesh(mergeGeometries(geometries), material));
    const prune = (o) => {
      for (const c of [...o.children]) prune(c);
      if (!o.children.length && !apart(o) && !o.isMesh && !o.isLight) o.removeFromParent();
    };
    prune(obj);
  }
  const names = new Set();
  obj.traverse((o) => {
    if (o.userData.part && names.has(o.name)) throw new Error(`${obj.name}: two parts named '${o.name}'`);
    if (o.name) names.add(o.name);
  });
  obj.traverse((m) => {
    delete m.userData.part; // not for the file's extras
    if (!m.isMesh || m.name) return;
    for (let i = 1; !m.name; i++) {
      const name = i === 1 ? m.material.name : `${m.material.name}-${i}`;
      if (!names.has(name)) names.add((m.name = name));
    }
  });
}

function placeOf(m) {
  const g = new THREE.Group();
  g.applyMatrix4(m.matrix);
  return g;
}

/** A GLTFExporter plugin: leaves out what three writes and glTF does not ask for. */
export class Trim {
  constructor(writer) {
    this.writer = writer;
    this.name = 'trim';
  }
  afterParse() {
    const { json, extensionsUsed } = this.writer;
    // bounds are required on positions and animation times only
    const bounded = new Set();
    for (const { primitives } of json.meshes ?? [])
      for (const p of primitives) for (const a of [p.attributes, ...(p.targets ?? [])]) bounded.add(a.POSITION);
    for (const a of json.animations ?? []) for (const s of a.samplers) bounded.add(s.input);
    json.accessors?.forEach((a, i) => {
      if (!bounded.has(i)) for (const k of ['min', 'max']) delete a[k];
    });
    const strength = 'KHR_materials_emissive_strength';
    let used = false;
    for (const m of json.materials ?? []) {
      if (m.extensions?.[strength]?.emissiveStrength !== 0) used ||= Boolean(m.extensions?.[strength]);
      else if (delete m.extensions[strength] && !Object.keys(m.extensions).length) delete m.extensions;
    }
    if (!used) delete extensionsUsed[strength];
  }
}
