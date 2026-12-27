// k.joint(): how a part moves is in the file, on its own node (one with limits: the chest's lid, merge.test.js).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('a joint without a range turns forever: the wheels of a car', () => {
  execFileSync('node', ['scripts/export.mjs', 'sunbleach', 'boulevard', '--asset', 'sports-car'], { encoding: 'utf8' });
  const b = readFileSync('out/selection/boulevard-sunbleach/sports-car.glb');
  const { nodes } = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const wheels = nodes.filter((n) => n.name?.startsWith('wheel-'));
  assert.equal(wheels.length, 4);
  for (const w of wheels) assert.deepEqual(w.extras, { joint: { axis: 'x', slide: false, range: null } });
});
