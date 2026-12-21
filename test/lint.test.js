// The lint catches what it claims: a floating part (or piece of one, or one whose box touches but
// whose surface does not), a buried part, a part sticking out of its collider at leg height, a small part with many
// triangles, placed assets inside each other, an oversized footprint, twin colours.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('lint flags floating and buried parts, big footprints and twin colours', async () => {
  const page = await openPage('scene=meadow&view=none', [400, 300]);
  try {
    const r = await page.evaluate(`(async () => {
      const THREE = await import('three');
      const { lint, lintFootprint, lintLayout, lintPalette } = await import('/src/lint.js');
      const box = (w, h, d, at) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ name: 'stone' }));
        m.position.set(...at);
        return m;
      };
      const g = new THREE.Group();
      g.add(box(1, 1, 1, [0, 0, 0]), box(0.2, 0.2, 0.2, [0, 0.4, 0]), box(0.2, 0.2, 0.2, [0, 1.5, 0]), box(0.2, 0.3, 0.2, [0.5, 1, 0]));
      const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
      const solo = (geo) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ name: 'stone' }));
      // a diamond off the top corner: its box comes within 1 cm, its surface stays 11 cm away
      const tilted = new THREE.Group().add(box(1, 1, 1, [0, 0, 0]), solo(new THREE.BoxGeometry(0.2, 0.2, 0.2).rotateZ(Math.PI / 4).translate(0.65, 1.15, 0)));
      // one part in two pieces, the upper one hanging in the air
      const split = new THREE.Group().add(solo(mergeGeometries([new THREE.BoxGeometry(0.5, 0.5, 0.5).translate(0, 0.25, 0), new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(0, 1.5, 0)])));
      const clean = new THREE.Group().add(box(1, 1, 1, [0, 0, 0]), box(0.2, 0.2, 0.2, [0, 1, 0]));
      return {
        bad: [...lint({ kind: 'prop', footprint: [3, 3] }, g), ...lintFootprint({ kind: 'prop', footprint: [3, 3] }, [[1, 1], [1.5, 1]]), ...lintFootprint({ kind: 'prop', footprint: [1, 1] }, [[0.5, 0.5], [0.9, 0.5]])],
        tilted: lint({ kind: 'prop', footprint: [1, 1] }, tilted),
        split: lint({ kind: 'prop', footprint: [1, 1] }, split),
        // a post 0.4 m off a collider set at the centre: walked into; the same post on it: fine
        offCollider: lint({ kind: 'prop', footprint: [1, 1], collider: [0.3, 1, 0.3] }, new THREE.Group().add(box(0.1, 1, 0.1, [0.4, 0, 0]))),
        onCollider: lint({ kind: 'prop', footprint: [1, 1], collider: [0.3, 1, 0.3] }, new THREE.Group().add(box(0.1, 1, 0.1, [0, 0, 0]))),
        // a 3 cm ball in 320 triangles on a 1 m box
        dense: lint({ kind: 'prop', footprint: [1, 1] }, new THREE.Group().add(box(1, 1, 1, [0, 0, 0]), solo(new THREE.IcosahedronGeometry(0.03, 3).translate(0, 1.02, 0)))),
        // two 1 m boxes placed 0.5 m apart (half inside each other), and 0.98 m apart (a joint)
        overlap: lintLayout([0, 0.5].map((x) => ({ name: 'block', obj: new THREE.Group().add(box(1, 1, 1, [0, 0, 0])), at: [x, 0, 0], rot: 0 }))),
        joint: lintLayout([0, 0.98].map((x) => ({ name: 'block', obj: new THREE.Group().add(box(1, 1, 1, [0, 0, 0])), at: [x, 0, 0], rot: 0 }))),
        clean: lint({ kind: 'prop', footprint: [1, 1] }, clean),
        palette: lintPalette({ a: '#808080', b: '#828282', c: '#ff0000', d: '#838383' }, [['a', 'b', 'c'], ['d']]),
      };
    })()`);
    assert.equal(r.bad.filter((w) => w.startsWith('floats')).length, 1, r.bad.join('\n'));
    assert.equal(r.bad.filter((w) => w.startsWith('hidden')).length, 1, r.bad.join('\n'));
    assert.equal(r.bad.filter((w) => w.startsWith('footprint')).length, 1, r.bad.join('\n'));
    assert.deepEqual(r.tilted.filter((w) => w.startsWith('floats')).length, 1, r.tilted.join('\n'));
    assert.match(r.split.join('\n'), /floats: 'stone' piece \(the part came apart\) at \[0\.00, 1\.50, 0\.00\]/);
    assert.equal(r.offCollider.filter((w) => w.startsWith('collider')).length, 1, r.offCollider.join('\n'));
    assert.deepEqual(r.onCollider, []);
    assert.equal(r.dense.filter((w) => w.startsWith('dense')).length, 1, r.dense.join('\n'));
    assert.equal(r.overlap.length, 1, r.overlap.join('\n'));
    assert.deepEqual(r.joint, []);
    assert.deepEqual(r.clean, []);
    assert.equal(r.palette.length, 1);
  } finally {
    page.close();
  }
});
