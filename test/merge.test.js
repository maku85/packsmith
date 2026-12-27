import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('export joins still parts, keeps named and moving ones, and { parts } keeps them all', async () => {
  const page = await openPage('scene=tortuga&theme=pirates&view=none', [400, 300]);
  try {
    const read = async (name, o = {}) => {
      const { b64, verified } = await page.evaluate(`pack.glb('${name}', ${JSON.stringify(o)})`);
      const b = Buffer.from(b64, 'base64');
      const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
      return { json, verified, meshes: json.nodes.filter((n) => 'mesh' in n) };
    };
    const [chest, apart, flag] = [await read('chest'), await read('chest', { parts: true }), await read('jolly-roger')];
    assert.ok(chest.verified && apart.verified && flag.verified);
    assert.deepEqual(chest.meshes.map((n) => n.name).sort(), ['accent', 'gold', 'lid']);
    const lid = (f) => f.json.nodes.find((n) => n.name === 'lid');
    assert.ok(lid(chest).rotation, 'the lid keeps its hinge');
    assert.deepEqual(lid(chest).translation, lid(apart).translation);
    assert.deepEqual(lid(chest).extras, { joint: { axis: 'z', slide: false, range: [-1.75, 0] } }, 'how it moves, and nothing internal');
    assert.equal(apart.meshes.length, 7);
    assert.equal(new Set(apart.meshes.map((n) => n.name)).size, 7, 'each with a name of its own');
    // every animated node is still there
    for (const c of flag.json.animations[0].channels) assert.match(flag.json.nodes[c.target.node].name, /^jolly-roger-/);
    // no bounds but on positions, no emission of nothing
    const { attributes: at } = chest.json.meshes[0].primitives[0];
    assert.ok(chest.json.accessors[at.POSITION].min && !chest.json.accessors[at.NORMAL].min);
    assert.ok(!JSON.stringify(chest.json).includes('"emissiveStrength":0}'));
  } finally {
    page.close();
  }
});

test('tufts that sway alike are one mesh, moving exactly as the separate ones do', async () => {
  const page = await openPage('scene=meadow&view=none', [400, 300]);
  try {
    const r = await page.evaluate(`(async () => {
      const THREE = await import('three');
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const read = async (name, parts) => {
        const { b64, verified } = await pack.glb(name, { parts });
        const f = await new GLTFLoader().parseAsync(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '');
        const mixer = new THREE.AnimationMixer(f.scene);
        mixer.clipAction(f.animations[0]).play();
        const meshes = [];
        f.scene.traverse((m) => m.isMesh && m.morphTargetInfluences && meshes.push(m));
        const at = (time) => {
          mixer.setTime(time);
          f.scene.updateMatrixWorld(true);
          return meshes.flatMap((m) => Array.from({ length: m.geometry.attributes.position.count }, (_, i) =>
            m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld).toArray()));
        };
        return { verified, meshes: meshes.length, materials: new Set(meshes.map((m) => m.material.name)).size, tracks: f.animations[0].tracks.length, poses: [0.4, 1.7, 3.1].map(at) };
      };
      // farthest any vertex is from its nearest in the other file, at three moments
      const off = (a, b) => Math.max(...a.poses.map((pose, t) => Math.max(...pose.map((p) => Math.min(...b.poses[t].map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))))));
      const [one, apart] = [await read('tile-grass', false), await read('tile-grass', true)];
      const again = await read('tile-grass', true); // the clip is shared: joining must not strip it
      return { one: { ...one, poses: 0 }, apart: { ...apart, poses: 0 }, again: again.tracks, off: Math.max(off(one, apart), off(apart, one)), moves: off({ poses: [one.poses[0]] }, { poses: [one.poses[1]] }) };
    })()`);
    assert.ok(r.one.verified && r.apart.verified);
    assert.ok(r.apart.meshes > r.one.meshes, `${r.apart.meshes} → ${r.one.meshes}`);
    assert.equal(r.one.meshes, r.one.materials, 'one morphing mesh per material');
    assert.equal(r.one.tracks, r.one.meshes, 'and a track for each');
    assert.equal(r.again, r.apart.tracks);
    assert.ok(r.moves > 0.002, 'the grass moves');
    assert.ok(r.off < 1e-4, `same place at every moment (off by ${r.off} m)`);
  } finally {
    page.close();
  }
});

test('every position in a file with a hull collider has its bounds', async () => {
  const page = await openPage('scene=meadow&view=none', [400, 300]);
  try {
    const { b64 } = await page.evaluate(`pack.glb('rock')`);
    const b = Buffer.from(b64, 'base64');
    const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    assert.equal(json.extensions.OMI_physics_shape.shapes[0].type, 'convex');
    for (const { primitives } of json.meshes)
      for (const p of primitives) assert.ok(json.accessors[p.attributes.POSITION].min && json.accessors[p.attributes.POSITION].max);
  } finally {
    page.close();
  }
});
