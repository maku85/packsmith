import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

const run = (...args) => new Promise((resolve) => execFile('node', args, (err, stdout, stderr) => resolve({ code: err?.code ?? 0, stdout, stderr })));

test('a broken asset is named, variant and line, and does not take the others down', async () => {
  const theme = 'zz-broken-test';
  const file = `themes/${theme}.js`;
  const dir = `out/pack/${theme}-meadow`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/pack.json`, 'previous manifest');
  writeFileSync(`${dir}/old.glb`, 'previous asset');
  writeFileSync(file, `import * as THREE from 'three';
const box = (k, w, o = {}) => { const g = new THREE.Group(); k.box(w, 0.5, 0.5, 'wood', { sharp: true, parent: g, ...o }); return g; };
export const ASSETS = [
  { name: 'good', kind: 'prop', footprint: [1, 1], build: (k) => box(k, 0.5) },
  { name: 'wide', kind: 'prop', variants: 2, footprint: [1, 1], build: (k) => box(k, k.variant ? 3 : 0.5) },
  { name: 'missed', kind: 'prop', footprint: [1, 1], build(k) {
    const g = box(k, 0.5);
    k.carve(g.children[0], k.box(0.1, 0.1, 0.1, 'stone', { at: [4, 0, 0], parent: g }));
    return g;
  } },
];
export const layout = (place) => { ASSETS.forEach((a, i) => place(a.name, [i * 3, 4])); place('wide-2', [2, 7]); place('ghost', [1, 1]); };
`);
  try {
    const [check, scene, exported] = await Promise.all([
      run('scripts/check.mjs', 'meadow', theme),
      run('scripts/capture.mjs', 'meadow', 'post', `theme=${theme}&view=scene`),
      run('scripts/export.mjs', 'meadow', theme),
    ]);
    assert.equal(check.code, 1);
    assert.match(check.stdout, /^good +12 tris/m);
    assert.match(check.stdout, /^wide +12 tris/m);
    assert.match(check.stdout, /^wide-2 +ERROR +3\.00×0\.50 spills/m);
    assert.match(check.stdout, new RegExp(`^missed +ERROR +k\\.carve: cutter 1 \\('stone'\\) cuts nothing.*\\(themes/${theme}\\.js:8\\)`, 'm'));
    assert.match(check.stdout, /layout +ERROR .*"ghost"/);
    // the scene is still drawn, and says what is wrong with it
    assert.equal(scene.code, 1);
    for (const p of ['wide-2: 3.00', 'missed: k.carve', 'places "ghost"']) assert.ok(scene.stderr.includes(p), `${p} in ${scene.stderr}`);
    assert.ok(readFileSync(scene.stdout.trim()).length > 10_000);
    assert.notEqual(exported.code, 0, 'a broken pack is not exported');
    assert.match(exported.stdout, /^good\.glb.*re-imported: ok/m, 'failure occurs after writing an asset');
    assert.deepEqual(readdirSync(dir).sort(), ['old.glb', 'pack.json']);
    assert.equal(readFileSync(`${dir}/pack.json`, 'utf8'), 'previous manifest');
    assert.equal(readFileSync(`${dir}/old.glb`, 'utf8'), 'previous asset');

    writeFileSync(file, `import { ASSETS as village } from './village.js';
const tile = village[0];
export const ASSETS = [{ ...tile, variants: 2 }, { ...tile, name: tile.name + '-2', variants: 1 }];
export const layout = (place) => place(tile.name, [0, 0]);
`);
    const duplicate = await run('scripts/export.mjs', 'meadow', theme);
    assert.notEqual(duplicate.code, 0);
    assert.match(duplicate.stderr, /name "tile-grass-2" is shared by asset "tile-grass" \(variant 2\) and asset "tile-grass-2"/);
    assert.deepEqual(readdirSync(dir).sort(), ['old.glb', 'pack.json']);

    writeFileSync(file, readFileSync(file, 'utf8').replace(", { ...tile, name: tile.name + '-2', variants: 1 }", ''));
    const fixed = await run('scripts/export.mjs', 'meadow', theme);
    assert.equal(fixed.code, 0, fixed.stderr);
    assert.deepEqual(readdirSync(dir).sort(), ['pack.json', 'tile-grass-2.glb', 'tile-grass.glb']);
    assert.ok(!readdirSync('out/pack').some((name) => name.startsWith(`.${theme}-meadow-`) || name === `${theme}-meadow.publish`));
  } finally {
    rmSync(file, { force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});

test('k.carve cuts from another group, k.lathe takes a profile in either order', async () => {
  const page = await openPage('scene=meadow&view=none', [300, 200]);
  try {
    const r = await page.evaluate(`(async () => {
      const THREE = await import('three');
      const { createKit, toSolid } = await import('/src/kit.js');
      const k = createKit({ name: 't', palette: { stone: '#888888' }, round: 0, facets: 12, jitter: 0, chunk: 1, roofPitch: 1 }, 7);
      const g = new THREE.Group(), side = new THREE.Group();
      side.position.x = 2; side.rotation.y = Math.PI / 2; g.add(side);
      const wall = k.box(1, 1, 1, 'stone', { at: [2, 0, 0], sharp: true, parent: g });
      k.carve(wall, k.box(0.5, 1, 0.5, 'stone', { sharp: true, parent: side }));
      const volume = (m) => +toSolid(m).volume().toFixed(3);
      const cone = [[0, 0], [0.5, 0], [0, 1]];
      return [volume(wall), volume(k.lathe(cone, 'stone', { parent: g })), volume(k.lathe([...cone].reverse(), 'stone', { parent: g }))];
    })()`);
    assert.equal(r[0], 0.75, 'cut where the cutter stands');
    assert.equal(r[1], 0.25);
    assert.equal(r[2], 0.25, 'not inside out');
  } finally {
    page.close();
  }
});
