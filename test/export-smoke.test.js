import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { test } from 'node:test';

test('a small pack exports and a selection preserves the complete pack', () => {
  const theme = `zz-tide-station-${process.pid}`;
  const style = theme;
  const themeFile = `themes/${theme}.js`;
  const styleFile = `styles/${style}.json`;
  const pack = `out/pack/${theme}-${style}`;
  const selection = `out/selection/${theme}-${style}`;
  const run = (...options) => spawnSync(process.execPath, ['scripts/export.mjs', style, theme, ...options], { encoding: 'utf8' });
  try {
    copyFileSync('test/fixtures/tide-station.js', themeFile);
    copyFileSync('test/fixtures/tide-station.json', styleFile);
    const full = run();
    assert.equal(full.status, 0, full.stderr);
    const files = ['beacon.glb', 'pack.json', 'quay.glb', 'sample-marker-2.glb', 'sample-marker.glb', 'tide-gauge.glb'];
    assert.deepEqual(readdirSync(pack).sort(), files);
    assert.equal(full.stdout.match(/re-imported: ok/g)?.length, 5);
    const manifest = readFileSync(`${pack}/pack.json`, 'utf8');
    assert.ok(JSON.parse(manifest).layout.some(({ file }) => file === 'sample-marker-2'));

    const partial = run('--asset', 'sample-marker-2', '--asset', 'beacon', '--asset', 'sample-marker-2', '--parts');
    assert.equal(partial.status, 0, partial.stderr);
    assert.deepEqual(readdirSync(selection).sort(), ['beacon.glb', 'sample-marker-2.glb', 'selection.json']);
    const index = readFileSync(`${selection}/selection.json`, 'utf8');
    assert.deepEqual(JSON.parse(index), { theme, style, files: ['sample-marker-2.glb', 'beacon.glb'] });
    assert.deepEqual(readdirSync(pack).sort(), files);
    assert.equal(readFileSync(`${pack}/pack.json`, 'utf8'), manifest);

    const invalid = run('--asset', 'missing');
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /no asset file "missing"/);
    assert.equal(readFileSync(`${selection}/selection.json`, 'utf8'), index);
  } finally {
    for (const path of [themeFile, styleFile, pack, selection]) rmSync(path, { recursive: true, force: true });
  }
});
