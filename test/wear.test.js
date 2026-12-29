// style.wear: the paint of assets with wear: true peels, in the files and through the studio's instant colours.
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

const base = JSON.parse(readFileSync('styles/vinterlys.json', 'utf8'));

test('wear peels the paint of the assets that ask for it, and follows a colour edit', async () => {
  const name = `zz-wear-${process.pid}`;
  const file = `styles/${name}.json`;
  let page;
  try {
    writeFileSync(file, JSON.stringify({ ...base, wear: { wall: 'deck' } }));
    page = await openPage(`scene=${name}&theme=lofoten&view=none`, [400, 300]);
    const r = await page.evaluate(`(async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const wall = async (asset) => {
        const { b64, verified } = await pack.glb(asset);
        const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '');
        let mesh;
        scene.traverse((m) => m.isMesh && m.material.name === 'wall' && (mesh ??= m));
        const { map, normalMap, color } = mesh.material;
        if (!map) return { verified, map: false, color: color.getHexString() };
        const c = Object.assign(document.createElement('canvas'), { width: map.image.width, height: map.image.height });
        const x = c.getContext('2d');
        x.drawImage(map.image, 0, 0);
        const { data } = x.getImageData(0, 0, c.width, c.height);
        const near = (y0, y1, [r, g, b]) => { // share of those rows close to a colour
          let n = 0;
          for (let i = y0 * c.width * 4; i < y1 * c.width * 4; i += 4) n += Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b) < 45;
          return n / ((y1 - y0) * c.width);
        };
        const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
        const shares = (hex) => [near(c.height - 20, c.height, rgb(hex)), near(0, 60, rgb(hex))]; // top, foot: a glTF image starts at v = 0
        return { verified, map: true, normal: Boolean(normalMap), uv: Boolean(mesh.geometry.attributes.uv), color: color.getHexString(), red: shares('${base.palette.wall}'), wood: shares('${base.palette.deck}'), blue: shares('#2040c0') };
      };
      const shed = await wall('shed');
      const buoy = await wall('buoy');
      restyle({ palette: { wall: '#2040c0' } });
      return { shed, buoy, blueShed: await wall('shed'), blueBuoy: await wall('buoy') };
    })()`);
    const { shed, buoy, blueShed, blueBuoy } = r;
    assert.ok(shed.verified && shed.map && shed.normal && shed.uv, 'the shed carries its maps and UVs');
    assert.equal(shed.color, 'ffffff', 'the colours are in the map');
    assert.ok(shed.red[0] > 0.95, `painted at the top: ${shed.red}`);
    assert.ok(shed.wood[1] > 0.3 && shed.red[1] > 0.02, `mostly bare at the foot: ${shed.wood}, ${shed.red}`);
    assert.deepEqual([buoy.map, buoy.color], [false, base.palette.wall.slice(1)], 'the buoy does not ask for it: its flag stays plain');
    assert.equal(blueShed.color, 'ffffff', 'a new paint colour does not tint the map');
    assert.ok(blueShed.blue[0] > 0.95 && blueShed.red[0] < 0.05, 'the map is painted again');
    assert.equal(blueBuoy.color, '2040c0');
  } finally {
    page?.close();
    rmSync(file, { force: true });
  }
});

test('wear naming a role the palette lacks is refused', async () => {
  const name = `zz-wear-bad-${process.pid}`;
  const file = `styles/${name}.json`;
  try {
    writeFileSync(file, JSON.stringify({ ...base, wear: { wall: 'nope' } }));
    await assert.rejects(async () => (await openPage(`scene=${name}&theme=lofoten&view=none`, [400, 300])).close(), /wear wants/);
  } finally {
    rmSync(file, { force: true });
  }
});
