import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { zip } from '../src/zip.js';

test('the system unzip reads it back byte for byte', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  const files = [
    { name: 'pack.json', bytes: new TextEncoder().encode('{"a":1}') },
    { name: 'house-2.glb', bytes: Uint8Array.from({ length: 5000 }, (_, i) => (i * 7) & 0xff) },
  ];
  writeFileSync(join(dir, 'p.zip'), zip(files));
  execFileSync('unzip', ['-q', join(dir, 'p.zip'), '-d', join(dir, 'x')]);
  for (const f of files) assert.deepEqual(new Uint8Array(readFileSync(join(dir, 'x', f.name))), f.bytes);
});
