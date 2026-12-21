// Build the example packs for a GitHub release:  node scripts/release.mjs
//   → out/release/<theme>-<style>.zip for every pair in themes/index.json: the .glb files,
//   pack.json and a CC0 notice. Each pack is exported (and re-import checked) first.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { zip } from '../src/zip.js';
import { OUT } from './chrome.mjs';

const CC0 = `This asset pack was generated with packsmith (https://github.com/maku85/packsmith).
It is dedicated to the public domain under CC0 1.0:
https://creativecommons.org/publicdomain/zero/1.0/
Use it for anything, commercial or not, with or without credit.
`;
const pairs = JSON.parse(readFileSync(new URL('../themes/index.json', import.meta.url), 'utf8'));
mkdirSync(`${OUT}release`, { recursive: true });
for (const [theme, styles] of Object.entries(pairs)) {
  for (const style of styles) {
    // stderr shown: a failing export says which asset broke which rule
    execFileSync('node', [fileURLToPath(new URL('export.mjs', import.meta.url)), style, theme], { stdio: ['ignore', 'ignore', 'inherit'] });
    const dir = `${OUT}pack/${theme}-${style}/`;
    const files = readdirSync(dir).sort().map((name) => ({ name, bytes: readFileSync(dir + name) }));
    files.push({ name: 'LICENSE.txt', bytes: new TextEncoder().encode(CC0) });
    const file = `${OUT}release/${theme}-${style}.zip`;
    const data = zip(files);
    writeFileSync(file, data);
    console.log(`${file}\t${files.length - 2} assets\t${(data.length / 1024).toFixed(0)} KB`);
  }
}
