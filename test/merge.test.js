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
    assert.equal(lid(chest).extras, undefined);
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
