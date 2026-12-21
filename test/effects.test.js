import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('k.flame, k.smoke, k.tuft and flowing water loop in the idle animation', async () => {
  const page = await openPage('scene=meadow&view=none', [400, 300]);
  try {
    const r = await page.evaluate(`(async () => {
      const THREE = await import('three');
      const { createKit } = await import('/src/kit.js');
      const { motionClip } = await import('/src/motion.js');
      const style = { name: 't', palette: { flame: '#ff8800', glow: '#ffdd66', foliage: '#44aa44', water: '#3388cc', dirt: '#886644' }, round: 0, facets: 8, jitter: 0, chunk: 1, roofPitch: 1 };
      const k = createKit(style, 3);
      const g = new THREE.Group();
      k.flame(0.14, 0.4, 'flame', { parent: g });
      k.smoke('smoke', { at: [0, 0.5, 0], puffs: 4, parent: g });
      k.tuft('foliage', { at: [0.2, 0, 0.2], parent: g });
      const river = new THREE.Group();
      k.shore(river, 'open', { bed: 'dirt', water: 'water', flow: true });
      g.add(river);
      const clip = motionClip({ name: 'x' }, g);
      const track = (n) => clip.tracks.find((t) => t.name === n);
      const morphs = clip.tracks.filter((t) => t.name.includes('-waves-') && t.name.endsWith('[0]'));
      const lift = track('x-smoke-1.position').values.filter((_, i) => i % 3 === 1);
      const grow = track('x-smoke-1.scale').values.filter((_, i) => i % 3 === 0);
      return {
        morphs: morphs.length,
        keys: morphs.map((t) => t.times.length).sort((a, b) => a - b),
        smoke: clip.tracks.filter((t) => t.name.includes('-smoke-')).length,
        top: Math.max(...lift), low: Math.min(...lift), big: Math.max(...grow), small: Math.min(...grow),
        flags: (() => { let n = 0; g.traverse((m) => (m.userData.waves || m.userData.rise) && n++); return n; })(),
      };
    })()`);
    // flame: 1 core + 4 tongues at 8 cycles; tuft at 1; the river at 2
    assert.equal(r.morphs, 7, 'one morph loop per tongue, the tuft and the water');
    assert.deepEqual([r.keys[0], r.keys.at(-1)], [25, 49], 'slow loops use the shared keys, the flicker finer ones');
    assert.equal(r.smoke, 8, 'four puffs, each moving and scaling');
    assert.ok(r.top > 0.5 && r.low < 0.05, 'a puff climbs its whole rise (' + r.low + '…' + r.top + ')');
    assert.ok(r.big > 0.9 && r.small < 0.05, 'and fades in and out (' + r.small + '…' + r.big + ')');
    assert.equal(r.flags, 0, 'no motion flag left for the file');
  } finally {
    page.close();
  }
});

test('what stands in the water does not bob, and a raised floor is not a walkway', async () => {
  const page = await openPage('scene=vinterlys&theme=lofoten&view=none', [400, 300]);
  try {
    const asset = Object.fromEntries((await page.evaluate('window.pack.meta()')).assets.map((a) => [a.name, a]));
    assert.deepEqual([asset.sjark.base < 0, asset.sjark.animation], [true, 'idle-loop'], 'a boat bobs');
    for (const name of ['rorbu', 'jetty', 'skerry']) assert.deepEqual([asset[name].base < 0, asset[name].animation], [true, null], name);
    assert.deepEqual([asset.rorbu.walkway, asset.jetty.walkway, asset.steps.walkway], [false, true, true]);
  } finally {
    page.close();
  }
});

test('every glow… role shines in its own colour, and a restyle keeps it so', async () => {
  const page = await openPage('scene=neontide&theme=boulevard&view=none', [400, 300]);
  try {
    const r = await page.evaluate(`(async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const read = async (name) => {
        const { b64 } = await pack.glb(name);
        const g = await new GLTFLoader().parseAsync(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '');
        const out = {};
        g.scene.traverse((m) => { if (m.isMesh) out[m.material.name] = m.material.emissive.getHexString(); if (m.isPointLight) out.light = m.color.getHexString(); });
        return out;
      };
      const [car, lamp] = [await read('patrol-car'), await read('street-lamp')];
      restyle({ palette: { glowRed: '#112233', glow: '#445566' } });
      return { car, lamp, after: await read('patrol-car'), lampAfter: await read('street-lamp') };
    })()`);
    assert.notEqual(r.car.glowRed, r.car.glowBlue);
    assert.notEqual(r.car.glowRed, '000000');
    assert.equal(r.car.dark, '000000');
    assert.equal(r.lamp.light, r.lamp.glow);
    assert.deepEqual([r.after.glowRed, r.lampAfter.glow, r.lampAfter.light], ['112233', '445566', '445566']);
  } finally {
    page.close();
  }
});
