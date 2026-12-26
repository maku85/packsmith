// The studio's instant edits: colours and shading recolour the scene on show, no rebuild;
// a shape knob rebuilds it, with the busy spinner up meanwhile.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('colour and shading edits are instant, shape edits rebuild', async () => {
  const page = await openPage('', [1400, 900], '/index.html');
  try {
    const r = await page.evaluate(`(async () => {
      const frames = () => document.querySelectorAll('#stage iframe').length;
      const win = () => [...document.querySelectorAll('#stage iframe')].at(-1).contentWindow;
      // what the files would carry: the house's roof colour and its mean vertex colour
      const house = async () => {
        const { GLTFLoader } = await win().eval("import('three/addons/loaders/GLTFLoader.js')"); // the preview's importmap
        const { b64 } = await win().pack.glb('house');
        const g = await new GLTFLoader().parseAsync(win().Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '') /* a buffer of the preview's own realm */;
        let roof = null, sum = 0, blue = 0, n = 0;
        g.scene.traverse((m) => {
          if (!m.isMesh) return;
          if (m.material.name === 'roof') roof = m.material.color.getHexString();
          const c = m.geometry.attributes.color;
          for (let i = 0; i < c.count; i++) (sum += c.getX(i)), (blue += c.getZ(i)), n++;
        });
        return { roof, shade: sum / n, blue: blue / n };
      };
      const start = await house();
      const set = (input, v) => { input.value = v; input.dispatchEvent(new Event('input')); };
      const before = frames();
      const swatch = document.querySelector('#palette input[aria-label=roof]');
      const t0 = performance.now();
      set(swatch, '#123456');
      const colourMs = performance.now() - t0;
      const ao = [...document.querySelectorAll('#knobs label')].find((l) => l.textContent.startsWith('Contact')).querySelector('input');
      const t1 = performance.now();
      set(ao, 1);
      const aoMs = performance.now() - t1;
      await new Promise((r) => setTimeout(r, 400));
      const afterInstant = frames();
      const edited = await house();
      const knob = document.querySelector('#knobs [data-key=warmth] input');
      set(knob, -1);
      const cool = await house();
      set(knob, 1);
      const warm = await house();
      const afterWarmth = frames();
      // the palette's hue shift: also instant, and it reaches the files
      const hue = document.querySelector('#tune [data-key=hue] input');
      set(hue, 120);
      await new Promise((r) => setTimeout(r, 300));
      const turned = await house();
      let saved;
      const createUrl = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => (saved = blob, 'blob:style-test');
      let filename;
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { filename = this.download; };
      document.getElementById('save-style').click();
      HTMLAnchorElement.prototype.click = click;
      URL.createObjectURL = createUrl;
      const style = JSON.parse(await saved.text());
      const afterTune = frames();
      const tris = document.getElementById('tris').textContent;
      const busyAfterInstant = document.getElementById('status').classList.contains('busy');
      const round = [...document.querySelectorAll('#knobs label')].find((l) => l.textContent.startsWith('Roundness')).querySelector('input');
      set(round, 0.1);
      const busy = document.getElementById('status').classList.contains('busy');
      return { before, afterInstant, busyAfterInstant, busy, colourMs, aoMs, start, edited, cool, warm, afterWarmth, turned, afterTune, style, filename, tris, hash: location.hash };
    })()`);
    assert.equal(r.afterInstant, r.before, 'a colour or shading edit loaded a new preview');
    assert.equal(r.busyAfterInstant, false);
    assert.equal(r.edited.roof, '123456', 'the roof colour did not reach the file');
    assert.ok(r.edited.shade < r.start.shade - 0.01, `contact shadows did not darken: ${r.start.shade} → ${r.edited.shade}`);
    assert.equal(r.afterWarmth, r.before, 'shadow warmth loaded a new preview');
    assert.ok(r.cool.blue > r.cool.shade + 0.02 && r.warm.shade > r.warm.blue + 0.02, `shadows did not turn cool, then warm: ${JSON.stringify([r.cool, r.warm])}`);
    // loose: the suite runs tests side by side; a rebuild takes seconds
    assert.equal(r.afterTune, r.before, 'the hue shift loaded a new preview');
    assert.notEqual(r.turned.roof, r.edited.roof, 'the hue shift did not reach the files');
    assert.equal(r.filename, 'meadow-custom.json');
    assert.equal(r.style.name, 'meadow');
    assert.equal(r.style.round, 0.55);
    assert.equal(r.style.ao, 1);
    assert.equal(r.style.palette.roof, `#${r.turned.roof}`, 'the downloaded palette did not include the final hue shift');
    assert.equal('tune' in r.style, false, 'the saved style kept a transient palette transform');
    assert.match(r.tris, /^scene [\d,]+ triangles · .* · pack [\d,]+$/, `no triangle count: ${r.tris}`);
    assert.ok(r.colourMs < 300 && r.aoMs < 1000, `not instant: colour ${r.colourMs} ms, shadows ${r.aoMs} ms`);
    assert.ok(r.busy, 'no busy spinner while a shape edit rebuilds');
    assert.match(decodeURIComponent(r.hash), /123456/, 'the link lost the colour edit');
  } finally {
    page.close();
  }
});

test('the toon toggle rebuilds the pack unlit with an outline, and the style file keeps it', async () => {
  const page = await openPage('', [1400, 900], '/index.html');
  try {
    const r = await page.evaluate(`(async () => {
      const last = () => [...document.querySelectorAll('#stage iframe')].at(-1);
      const before = last();
      const box = document.querySelector('#knobs [data-key=toon] input');
      box.checked = true;
      box.dispatchEvent(new Event('change'));
      while (last() === before || last().contentDocument?.body?.dataset.ready !== '1') await new Promise((ok) => setTimeout(ok, 100));
      const { GLTFLoader } = await last().contentWindow.eval("import('three/addons/loaders/GLTFLoader.js')");
      const materials = async (name) => {
        const { b64 } = await last().contentWindow.pack.glb(name);
        const g = await new GLTFLoader().parseAsync(last().contentWindow.Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '');
        const mats = new Set();
        g.scene.traverse((m) => m.isMesh && mats.add(m.material));
        return [...mats];
      };
      const mats = await materials('house');
      const tile = await materials('tile-grass');
      let saved;
      const createUrl = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => ((saved = blob), 'blob:toon-test');
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = () => {};
      document.getElementById('save-style').click();
      HTMLAnchorElement.prototype.click = click;
      URL.createObjectURL = createUrl;
      return { unlit: mats.every((m) => m.isMeshBasicMaterial), outline: mats.some((m) => m.name === 'outline'), tileOutline: tile.some((m) => m.name === 'outline'), style: JSON.parse(await saved.text()), hash: location.hash };
    })()`);
    assert.ok(r.unlit, 'toon materials are unlit');
    assert.ok(r.outline, 'the house has an outline');
    assert.ok(!r.tileOutline, 'no outline on a tile: it would draw the grid');
    assert.deepEqual(r.style.toon, {}, 'the style file switches toon on, with its defaults');
    assert.match(decodeURIComponent(r.hash), /"toon":\{\}/, 'the link keeps the toggle');
  } finally {
    page.close();
  }
});

test('the material sliders start from the role name, rebuild the pack, and the style file keeps them', async () => {
  const page = await openPage('', [1400, 900], '/index.html');
  try {
    const r = await page.evaluate(`(async () => {
      const last = () => [...document.querySelectorAll('#stage iframe')].at(-1);
      while (last()?.contentDocument?.body?.dataset.ready !== '1') await new Promise((ok) => setTimeout(ok, 100));
      const pick = document.querySelector('#materials select');
      pick.value = 'metal';
      pick.dispatchEvent(new Event('change'));
      const slider = (k) => document.querySelector('#materials [data-key=' + k + '] input');
      const start = { roughness: Number(slider('roughness').value), metalness: Number(slider('metalness').value), opacity: Number(slider('opacity').value) };
      const before = last();
      for (const [k, v] of [['roughness', 0.1], ['metalness', 0.9]]) {
        slider(k).value = v;
        slider(k).dispatchEvent(new Event('input'));
      }
      while (last() === before || last().contentDocument?.body?.dataset.ready !== '1') await new Promise((ok) => setTimeout(ok, 100));
      const { GLTFLoader } = await last().contentWindow.eval("import('three/addons/loaders/GLTFLoader.js')");
      const { b64 } = await last().contentWindow.pack.glb('lamp-post');
      const g = await new GLTFLoader().parseAsync(last().contentWindow.Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '');
      let metal;
      g.scene.traverse((m) => m.isMesh && m.material.name === 'metal' && (metal = { roughness: m.material.roughness, metalness: m.material.metalness }));
      let saved;
      const createUrl = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => ((saved = blob), 'blob:materials-test');
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = () => {};
      document.getElementById('save-style').click();
      HTMLAnchorElement.prototype.click = click;
      URL.createObjectURL = createUrl;
      return { start, metal, style: JSON.parse(await saved.text()) };
    })()`);
    assert.deepEqual(r.start, { roughness: 0.35, metalness: 0.4, opacity: 1 }, 'metal starts as a metal');
    assert.deepEqual(r.metal, { roughness: 0.1, metalness: 0.9 }, 'the rebuilt pack carries the sliders');
    assert.deepEqual(r.style.materials, { metal: { roughness: 0.1, metalness: 0.9 } }, 'the style file keeps them');
  } finally {
    page.close();
  }
});

test('the textures toggle puts JPEG maps and UVs in the files, on named roles only', async () => {
  const page = await openPage('', [1400, 900], '/index.html');
  try {
    const r = await page.evaluate(`(async () => {
      const last = () => [...document.querySelectorAll('#stage iframe')].at(-1);
      const before = last();
      const box = document.querySelector('#knobs [data-key=texture] input');
      box.checked = true;
      box.dispatchEvent(new Event('change'));
      while (last() === before || last().contentDocument?.body?.dataset.ready !== '1') await new Promise((ok) => setTimeout(ok, 100));
      // the file's own JSON chunk: what an engine reads
      const { b64 } = await last().contentWindow.pack.glb('house');
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + new DataView(bytes.buffer).getUint32(12, true))));
      const byName = Object.fromEntries(json.materials.map((m, i) => [m.name, { m, i }]));
      const uvOf = (name) => json.meshes.flatMap((x) => x.primitives).filter((p) => p.material === byName[name].i).every((p) => p.attributes.TEXCOORD_0 !== undefined);
      return { images: json.images?.map((i) => i.mimeType), roof: Boolean(byName.roof?.m.pbrMetallicRoughness.baseColorTexture && byName.roof.m.normalTexture), roofUv: uvOf('roof'), glass: byName.glow ? Boolean(byName.glow.m.pbrMetallicRoughness.baseColorTexture) : false, hash: location.hash };
    })()`);
    assert.ok(r.images?.length && r.images.every((m) => m === 'image/jpeg'), `JPEG maps in the file: ${r.images}`);
    assert.ok(r.roof && r.roofUv, 'the roof has a colour and a normal map, and UVs');
    assert.equal(r.glass, false, 'glowing windows stay plain');
    assert.match(decodeURIComponent(r.hash), /"texture":true/, 'the link keeps the toggle');
  } finally {
    page.close();
  }
});
