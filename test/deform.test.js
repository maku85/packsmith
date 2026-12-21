// k.smooth rounds without swelling, k.deform moves the points it is asked to, k.extrude twists,
// tapers, rounds and hulls, k.hull wraps points and shapes,
// k.lathe turns part way, k.trim cuts flat, k.branch grows tips where o.at puts it, k.noise repeats per seed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('k.smooth, k.deform, k.extrude options, k.hull, k.branch, k.lathe turn, k.trim, k.noise', async () => {
  const page = await openPage('scene=meadow&view=none', [400, 300]);
  try {
    const r = await page.evaluate(`(async () => {
      const THREE = await import('three');
      const { createKit } = await import('/src/kit.js');
      const style = { name: 't', palette: { stone: '#888888' }, round: 0, facets: 12, jitter: 0, chunk: 1, roofPitch: 1 };
      const k = createKit(style, 7);
      const size = (m) => new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3));
      const g = new THREE.Group();
      const pillow = k.smooth(k.box(0.5, 0.2, 0.4, 'stone', { sharp: true, parent: g }), { round: 0.05 });
      // a corner point: rounded off, so no vertex sits at the box's corner any more
      const p = pillow.geometry.attributes.position;
      let corner = 0;
      for (let i = 0; i < p.count; i++) corner = Math.max(corner, Math.abs(p.getX(i)) + Math.abs(p.getZ(i)) + Math.abs(p.getY(i) - 0.1));
      const bent = k.deform(k.box(0.1, 1, 0.1, 'stone', { sharp: true, parent: g }), (q) => { q[0] += 0.3 * q[1]; });
      // a 0.2 square, 1 long along z: tapered to half, then twisted 45°
      const sq = [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]];
      const far = (m) => {
        const q = m.geometry.attributes.position;
        let w = 0;
        for (let i = 0; i < q.count; i++) if (q.getZ(i) > 0.49) w = Math.max(w, Math.abs(q.getX(i)));
        return +w.toFixed(3);
      };
      const tapered = far(k.extrude(sq, 1, 'stone', { taper: 0.5, parent: g }));
      const twisted = far(k.extrude(sq, 1, 'stone', { twist: 45, parent: g })); // corners now on the axes
      // the square's corner rounded by 0.05: no point near it; the hull of a star is its tips' polygon
      const near = (m, x, y) => {
        const q = m.geometry.attributes.position;
        let d = 9;
        for (let i = 0; i < q.count; i++) d = Math.min(d, Math.hypot(q.getX(i) - x, q.getY(i) - y));
        return d;
      };
      const rounded = near(k.extrude(sq, 0.1, 'stone', { round: 0.05, parent: g }), 0.1, 0.1);
      const star = [[0.2, 0], [0.05, 0.05], [0, 0.2], [-0.05, 0.05], [-0.2, 0], [-0.05, -0.05], [0, -0.2], [0.05, -0.05]];
      const hull = near(k.extrude(star, 0.1, 'stone', { hull: true, parent: g }), 0.05, 0.05);
      // a cube's corners and its centre: the centre is inside, the hull is the cube (12 triangles)
      const cube = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * 0.1, y * 0.1, z * 0.1])));
      const hullTris = k.hull([...cube, [0, 0, 0]], 'stone', { parent: g }).geometry.index.count / 3;
      const ball = k.blob(0.1, 'stone', { lumpy: 0, parent: g });
      k.hull([ball, [0.5, 0, 0]], 'stone', { parent: g });
      const box = (m) => { const b = new THREE.Box3().setFromObject(m); return [...b.min.toArray(), ...b.max.toArray()].map((v) => +v.toFixed(2)); };
      const quarter = box(k.lathe([[0, 0], [0.5, 0], [0.5, 0.2], [0, 0.2]], 'stone', { turn: 90, parent: g }));
      const sawn = box(k.trim(k.blob(0.3, 'stone', { at: [0, 0.3, 0], lumpy: 0, parent: g }), { below: 0.1, above: 0.5 }));
      const tree = k.branch(1, 0.1, 'stone', { levels: 2, split: 3, at: [2, 0, 0], parent: g });
      const crown = { tips: tree.tips.length, up: tree.tips.every((t) => t.at[1] > 1), moved: tree.tips.every((t) => Math.abs(t.at[0] - 2) < 1), tris: tree.part.geometry.index.count / 3 };
      const a = createKit(style, 7), b = createKit(style, 8);
      return { pillow: size(pillow), corner, bent: size(bent), tapered, twisted, rounded, hull, hullTris, used: !ball.parent, crown, quarter, sawn, same: a.noise(0.3, 0.1, 0.7) === k.noise(0.3, 0.1, 0.7), differs: a.noise(0.3, 0.1, 0.7) !== b.noise(0.3, 0.1, 0.7) };
    })()`);
    assert.deepEqual(r.pillow, [0.5, 0.2, 0.4], 'smooth keeps the size');
    assert.ok(r.corner < 0.25 + 0.1 + 0.2 - 0.02, `corners rounded off (${r.corner})`);
    assert.ok(r.bent[0] > 0.35, `deform moved the top (${r.bent})`);
    assert.equal(r.tapered, 0.05, 'taper halves the far end');
    assert.equal(r.twisted, 0.141, 'twist turns the far end (a corner on the x axis)');
    assert.ok(r.rounded > 0.015, `round cuts the corner (${r.rounded})`);
    assert.ok(r.hull > 0.03, `hull fills the star's notches (${r.hull})`);
    assert.equal(r.hullTris, 12, 'the hull of a cube and its centre is the cube');
    assert.ok(r.used, 'a shape given to k.hull is used up');
    assert.deepEqual([r.crown.tips, r.crown.up, r.crown.moved], [9, true, true], 'k.branch: 3 × 3 tips, above the trunk, where o.at put it');
    assert.ok(r.crown.tris < 1000, 'k.branch stays cheap (' + r.crown.tris + ' triangles)');
    assert.deepEqual(r.quarter, [0, 0, -0.5, 0.5, 0.2, 0], 'a quarter turn runs from +x toward -z');
    assert.deepEqual([r.sawn[1], r.sawn[4]], [0.1, 0.5], 'trim cuts at both heights');
    assert.ok(r.same && r.differs, 'noise repeats per seed');
  } finally {
    page.close();
  }
});
