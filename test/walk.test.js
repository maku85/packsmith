// The studio's walk mode: the walker moves with the keys and never ends up inside a collider.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('walk mode moves with the keys and stays out of every collider', async () => {
  const page = await openPage('scene=meadow&theme=village&view=scene&live=1', [1200, 800]);
  try {
    const r = await page.evaluate(`(async () => {
      const { pushOut } = await import('/src/walk.js');
      const THREE = await import('three');
      viewer.walk(true);
      const start = viewer.where;
      const inside = [];
      const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
      // walk a square, so it meets walls on the way
      for (const code of ['KeyW', 'KeyD', 'KeyS', 'KeyA', 'KeyW']) {
        key('keydown', code);
        for (let i = 0; i < 20; i++) {
          await new Promise((r) => setTimeout(r, 50));
          const [x, , z] = viewer.where;
          for (const s of viewer.solids) {
            const b = new THREE.Box3(new THREE.Vector3(s[0], s[1], s[2]), new THREE.Vector3(s[3], s[4], s[5]));
            if (b.max.y > 0.08 && b.min.y < 0.9 && pushOut(new THREE.Vector3(x, 0, z).clone(), b.clone().expandByScalar(-0.02))) inside.push([x, z, s]);
          }
        }
        key('keyup', code);
      }
      // pushOut itself: a circle touching a box's side is pushed to RADIUS from it
      const p = new THREE.Vector3(1.1, 0, 0);
      pushOut(p, new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1)));
      return { start, end: viewer.where, inside: inside.length, detail: inside, pushed: p.x };
    })()`);
    assert.notDeepEqual(r.start, r.end, 'the walker did not move');
    assert.equal(r.inside, 0, JSON.stringify(r.detail));
    assert.ok(Math.abs(r.pushed - 1.18) < 1e-9, `pushed to ${r.pushed}`);
  } finally {
    page.close();
  }
});

test('walk mode follows the thumb pad on a touch screen', async () => {
  const page = await openPage('scene=meadow&theme=village&view=scene&live=1', [400, 800]);
  try {
    const r = await page.evaluate(`(async () => {
      viewer.walk(true);
      const pad = [...document.querySelectorAll('div[role=application]')].at(-1);
      pad.style.display = 'block'; // a desktop browser in the test: show it as a phone would
      const start = viewer.where;
      const box = pad.getBoundingClientRect();
      const at = (dx, dy) => ({ pointerId: 1, clientX: box.left + box.width / 2 + dx, clientY: box.top + box.height / 2 + dy, bubbles: true });
      pad.setPointerCapture = () => {}; // no real pointer to capture
      pad.hasPointerCapture = () => true;
      pad.dispatchEvent(new PointerEvent('pointerdown', at(0, -60))); // thumb pushed up: walk ahead
      await new Promise((r) => setTimeout(r, 800));
      const moved = viewer.where;
      pad.dispatchEvent(new PointerEvent('pointerup', at(0, -60)));
      await new Promise((r) => setTimeout(r, 300));
      const after = viewer.where;
      await new Promise((r) => setTimeout(r, 300));
      return { start, moved, after, still: viewer.where };
    })()`);
    assert.notDeepEqual(r.start, r.moved, 'the pad did not move the walker');
    assert.deepEqual(r.after, r.still, 'the walker kept going after the thumb lifted');
  } finally {
    page.close();
  }
});
