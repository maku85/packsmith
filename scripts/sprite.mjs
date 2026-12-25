// Export assets as PNG sprites for a 2D isometric game (2:1, from +x +z, transparent):
//   node scripts/sprite.mjs <style> <theme> [--asset <file> ...] [--tile 128] [--outline #262a36] [--line 3] [--turn 0-3] [--out dir]
//   → out/sprites/<theme>-<style>/<asset>.png (or --out). The footprint's centre is on the image's
//   vertical centre line and its front corner on the bottom edge: anchor the image there.
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { OUT, openPage } from './chrome.mjs';

const { values: v, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    asset: { type: 'string', multiple: true, default: [] },
    tile: { type: 'string', default: '128' },
    outline: { type: 'string' },
    line: { type: 'string', default: '3' },
    out: { type: 'string' },
    turn: { type: 'string' },
  },
});
const [style, theme] = positionals;
const tile = Number(v.tile);
const line = Number(v.line);
const turn = v.turn === undefined ? undefined : Number(v.turn); // default: each asset's own `turn`
if (positionals.length !== 2 || ![style, theme, ...v.asset].every((s) => /^[a-z0-9-]+$/.test(s)))
  throw new Error('usage: sprite.mjs <style> <theme> [--asset <file stem> ...] [--tile px] [--outline #rrggbb] [--line px] [--turn 0-3] [--out dir]');
if (!(tile >= 8 && tile <= 1024) || !(line >= 0 && line <= 16) || (turn !== undefined && ![0, 1, 2, 3].includes(turn))) throw new Error('--tile must be 8–1024, --line 0–16, --turn 0–3');
if (v.outline !== undefined && !/^#[0-9a-f]{6}$/i.test(v.outline)) throw new Error('--outline must be #rrggbb');
const dir = v.out ?? `${OUT}sprites/${theme}-${style}`;
mkdirSync(dir, { recursive: true });

const page = await openPage(`scene=${style}&theme=${theme}&view=none`, [400, 300]);
try {
  const available = await page.evaluate('pack.names');
  const names = v.asset.length ? [...new Set(v.asset)] : available;
  for (const name of names) if (!available.includes(name)) throw new Error(`no asset file "${name}" in ${theme}`);
  const opts = JSON.stringify({ tile, line, turn, outline: v.outline ?? null });
  for (const name of names) {
    const png = Buffer.from(await page.evaluate(`pack.sprite(${JSON.stringify(name)}, ${opts})`), 'base64');
    writeFileSync(`${dir}/${name}.png`, png);
    console.log(`${dir}/${name}.png\t${png.readUInt32BE(16)}×${png.readUInt32BE(20)} px`);
  }
} finally {
  page.close();
}
