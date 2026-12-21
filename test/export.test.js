// End to end: every theme exports in every style written for it, each file re-imported, plus pack.json.
// A style is written for a theme's palette roles: themes/index.json lists which go together.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const PAIRS = JSON.parse(readFileSync('themes/index.json', 'utf8'));

for (const [theme, styles] of Object.entries(PAIRS)) for (const style of styles) {
  test(`${theme} in ${style} exports and re-imports`, () => {
    const out = execFileSync('node', ['scripts/export.mjs', style, theme], { encoding: 'utf8' });
    const meta = JSON.parse(readFileSync(`out/pack/${theme}-${style}/pack.json`, 'utf8'));
    const ok = out.split('\n').filter((l) => l.endsWith('re-imported: ok'));
    assert.equal(ok.length, meta.assets.reduce((n, a) => n + a.variants, 0));
    assert.ok(meta.layout.length > 0);
    if (theme === 'oasis') {
      const market = ['sunbaked', 'violet-dusk'].includes(style);
      assert.equal(meta.assets.some(({ name }) => name === 'caravan-gate'), market);
      assert.equal(meta.assets.some(({ name }) => name === 'camel'), !market);
    }
  });
}

test('collider shapes, dynamic bodies and compact vertices are in the files', () => {
  execFileSync('node', ['scripts/export.mjs', 'meadow', 'village'], { encoding: 'utf8' });
  const read = (name) => {
    const b = readFileSync(`out/pack/village-meadow/${name}.glb`);
    const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    const bodies = json.nodes.map((n) => n.extensions?.OMI_physics_body).filter(Boolean);
    return { json, motion: bodies.find((x) => x.motion)?.motion, shape: json.extensions.OMI_physics_shape.shapes[bodies.find((x) => x.collider).collider.shape] };
  };
  const barrel = read('barrel');
  assert.equal(barrel.shape.type, 'cylinder');
  // 0.44 m wide, 0.5 m tall, at 300 kg/m³
  assert.ok(barrel.motion.type === 'dynamic' && barrel.motion.mass > 18 && barrel.motion.mass < 28, `barrel ${JSON.stringify(barrel.motion)}`);
  const rock = read('rock');
  assert.equal(rock.motion, undefined, 'a rock stays put');
  assert.equal(rock.shape.type, 'convex');
  assert.ok(rock.json.meshes[rock.shape.convex.mesh], 'the hull is in the file');
  assert.ok(!rock.json.nodes.some((n) => n.mesh === rock.shape.convex.mesh), 'and no node shows it');
  assert.equal(read('house').shape.type, 'box');
  // small files: no UVs (there are no textures) but on morphing meshes, vertex colours in bytes
  for (const { json } of [barrel, rock]) for (const { attributes: at } of json.meshes.flatMap((m) => m.primitives)) {
    assert.equal(at.TEXCOORD_0, undefined, 'no UVs');
    if (at.COLOR_0 !== undefined) assert.deepEqual([json.accessors[at.COLOR_0].componentType, json.accessors[at.COLOR_0].normalized], [5121, true]);
  }
});
