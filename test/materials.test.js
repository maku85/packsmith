import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';

// a style's `materials` reach the file as each material's roughness and metalness; roles it leaves
// out keep the kit's defaults; a bad value stops the export instead of shipping a wrong material
test('style materials set roughness, metalness and opacity per role in the exported files', () => {
  const name = `zz-materials-${process.pid}`;
  const themeFile = `themes/${name}.js`;
  const styleFile = `styles/${name}.json`;
  const pack = `out/pack/${name}-${name}`;
  const style = JSON.parse(readFileSync('test/fixtures/tide-station.json', 'utf8'));
  const run = () => spawnSync(process.execPath, ['scripts/export.mjs', name, name], { encoding: 'utf8' });
  try {
    copyFileSync('test/fixtures/tide-station.js', themeFile);
    writeFileSync(styleFile, JSON.stringify({ ...style, materials: { basalt: { roughness: 0.2, metalness: 0.9 }, enamel: { roughness: 0.4, opacity: 0.5 } } }));
    const ok = run();
    assert.equal(ok.status, 0, ok.stderr);
    const glb = readFileSync(`${pack}/tide-gauge.glb`) // basalt, enamel and iron;
    const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
    const pbr = (role) => json.materials.find((m) => m.name === role)?.pbrMetallicRoughness;
    assert.equal(pbr('basalt').roughnessFactor, 0.2);
    assert.equal(pbr('basalt').metallicFactor, 0.9);
    assert.deepEqual([pbr('iron').roughnessFactor, pbr('iron').metallicFactor], [0.35, 0.4], 'iron, left out: a metal by its name');
    assert.equal(pbr('enamel').roughnessFactor, 0.4);
    assert.equal(pbr('enamel').metallicFactor ?? 0, 0, 'metalness left out: the default');
    assert.equal(pbr('enamel').baseColorFactor[3], 0.5);
    assert.equal(json.materials.find((m) => m.name === 'enamel').alphaMode, 'BLEND');
    assert.equal(json.materials.find((m) => m.name === 'basalt').alphaMode ?? 'OPAQUE', 'OPAQUE', 'opacity left out: opaque');

    writeFileSync(styleFile, JSON.stringify({ ...style, materials: { iron: { roughness: 2 } } }));
    const bad = run();
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /materials wants/);
  } finally {
    for (const path of [themeFile, styleFile, pack]) rmSync(path, { recursive: true, force: true });
  }
});
