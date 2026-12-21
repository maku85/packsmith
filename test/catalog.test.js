import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCatalog } from '../src/catalog.js';

const crate = { name: 'crate', kind: 'prop', footprint: [1, 1], build() {} };
const catalog = (ASSETS) => readCatalog({ ASSETS, layout() {} }, 'test');

test('catalog rejects invalid declarations before building assets', () => {
  for (const [changes, error] of [
    [{ name: 'Bad name' }, /invalid name/],
    [{ name: 'nul' }, /invalid name/],
    [{ variants: 0 }, /variants must be a positive integer/],
    [{ footprint: [1, Infinity] }, /footprint must contain two positive finite dimensions/],
    [{ kind: 'unknown' }, /invalid kind/],
    [{ build: null }, /build must be a function/],
    [{ base: NaN }, /base must be a finite number/],
  ]) {
    assert.throws(() => catalog([{ ...crate, ...changes }]), error);
  }
  assert.throws(() => catalog([]), /ASSETS must be a non-empty array/);
  assert.throws(() => readCatalog({ ASSETS: [crate] }, 'test'), /layout must be a function/);
});

test('catalog rejects duplicate names and ambiguous first-variant aliases', () => {
  assert.throws(() => catalog([crate, crate]), /name "crate" is shared/);
  assert.throws(() => catalog([{ ...crate, name: 'crate-1' }, crate]), /name "crate-1" is shared/);
  const { byVariant, items } = catalog([{ ...crate, variants: 2 }]);
  assert.equal(byVariant.get('crate-1'), items[0]);
  assert.equal(byVariant.get('crate-2'), items[1]);
});
