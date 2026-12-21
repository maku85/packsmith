// A style downloaded from Studio must reproduce its edited pack through the CLI.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

const cases = [
  { style: 'meadow', theme: 'village', palette: [['roof', '#d122a0'], ['accent', '#23b6b0']], samples: ['house', 'tile-grass', 'tree-oak', 'bridge', 'barrel'] },
  { style: 'violet-dusk', theme: 'oasis', palette: [['sand', '#d122a0'], ['water', '#23b6b0']], samples: ['trade-hall', 'caravan-gate', 'amphora', 'tile-water', 'date-palm'] },
];

test('downloaded Studio styles round-trip through CLI export', async () => {
  for (const [i, sample] of cases.entries()) {
    const alias = `roundtrip-${i}`;
    const stylePath = `styles/${alias}.json`;
    const packPath = `out/pack/${sample.theme}-${alias}`;
    const page = await openPage('', [1400, 900], '/index.html');
    try {
      const saved = await page.evaluate(`(async () => {
        const delay = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
        const ready = async () => {
          for (let i = 0; i < 200; i++) {
            const frame = [...document.querySelectorAll('#stage iframe')].at(-1);
            if (frame?.contentDocument?.body.dataset.ready === '1') return frame.contentWindow;
            await delay();
          }
          throw new Error('preview did not finish loading');
        };
        let win = await ready();
        const clickChip = async (selector, label) => {
          const button = [...document.querySelectorAll(selector)].find((item) => item.textContent.trim() === label);
          if (!button) throw new Error('missing option ' + label);
          button.click();
          await delay(250);
          win = await ready();
        };
        if (${JSON.stringify(sample.theme)} !== 'village') await clickChip('#themes button', ${JSON.stringify(sample.theme)});
        if (${JSON.stringify(sample.style)} !== 'meadow') await clickChip('#styles button', ${JSON.stringify(sample.style)});
        const set = (input, value) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
        set(document.querySelector('#tune [data-key=hue] input'), ${i === 0 ? 35 : -35});
        set(document.querySelector('#tune [data-key=sat] input'), 0.3);
        for (const [role, colour] of ${JSON.stringify(sample.palette)}) {
          const swatch = document.querySelector('#palette input[aria-label="' + role + '"]');
          if (!swatch) throw new Error('missing palette role ' + role);
          set(swatch, colour);
        }
        const round = [...document.querySelectorAll('#knobs label')].find((item) => item.textContent.startsWith('Roundness'))?.querySelector('input');
        set(round, ${i === 0 ? 0.15 : 0.1});
        await delay(350);
        win = await ready();
        let blob;
        const createUrl = URL.createObjectURL;
        URL.createObjectURL = (value) => (blob = value, 'blob:roundtrip');
        const click = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {};
        document.querySelector('#save-style').click();
        HTMLAnchorElement.prototype.click = click;
        URL.createObjectURL = createUrl;
        const style = JSON.parse(await blob.text());
        return { style };
      })()`);
      const result = saved;
      assert.equal(result.style.round, i === 0 ? 0.15 : 0.1);
      assert.equal('tune' in result.style, false);
      if (sample.theme === 'oasis') assert.equal(result.style.design, 'market');
      for (const [role, colour] of sample.palette) assert.equal(result.style.palette[role], colour);
      writeFileSync(stylePath, JSON.stringify(result.style, null, 2));
      page.close();
      const reopened = await openPage(`scene=${alias}&theme=${sample.theme}&view=none`, [400, 300]);
      const preview = await reopened.evaluate(`(async () => ({
        meta: pack.meta(),
        samples: Object.fromEntries(await Promise.all(${JSON.stringify(sample.samples)}.map(async (name) => [name, (await pack.glb(name)).b64]))),
      }))()`);
      reopened.close();
      execFileSync('node', ['scripts/export.mjs', alias, sample.theme], { encoding: 'utf8', timeout: 180_000 });
      const meta = JSON.parse(readFileSync(`${packPath}/pack.json`, 'utf8'));
      assert.deepEqual(meta, preview.meta, `${sample.theme}/${sample.style}: catalog or layout changed`);
      for (const [name, b64] of Object.entries(preview.samples))
        assert.equal(readFileSync(`${packPath}/${name}.glb`).toString('base64'), b64, `${sample.theme}/${sample.style}: ${name} geometry or materials changed`);
      if (sample.theme === 'oasis') assert.ok(meta.assets.some(({ name }) => name === 'caravan-gate'), 'the market gate is missing');
    } finally {
      page.close();
      rmSync(stylePath, { force: true });
      rmSync(packPath, { recursive: true, force: true });
      rmSync(`${packPath}.publish`, { recursive: true, force: true });
    }
  }
});
