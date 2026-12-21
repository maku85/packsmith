// Export every asset of a style as binary glTF:  node scripts/export.mjs <style> [theme=village] [--parts]
//   → out/pack/<theme>-<style>/<asset>.glb and pack.json (sizes, layout), each re-imported in the page to check it survived export.
// --parts: every part stays a mesh of its own, named, for moving them one by one; the default joins
// the still ones per material, about a third of the meshes to draw.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { OUT, openPage } from './chrome.mjs';

const parts = process.argv.includes('--parts');
const [style = 'meadow', theme = 'village'] = process.argv.slice(2).filter((a) => a !== '--parts');
if (![style, theme].every((s) => /^[a-z0-9-]+$/.test(s))) throw new Error('style and theme: lowercase letters, digits, dashes');
const dir = `${OUT}pack/${theme}-${style}/`;
rmSync(dir, { recursive: true, force: true }); // no stale files from an earlier export of this pack
mkdirSync(dir, { recursive: true });
const page = await openPage(`scene=${style}&theme=${theme}&view=none`, [400, 300]);
let bytes = 0;
let tris = 0;
try {
  for (const name of await page.evaluate('pack.names')) {
    const r = await page.evaluate(`pack.glb(${JSON.stringify(name)}, { parts: ${parts} })`);
    if (!r.verified) throw new Error(`${name}: re-imported file does not match the asset`);
    const buf = Buffer.from(r.b64, 'base64');
    writeFileSync(`${dir}${name}.glb`, buf);
    bytes += buf.length;
    tris += r.tris;
    console.log(`${name}.glb\t${r.tris} tris\t${(buf.length / 1024).toFixed(1)} KB\tre-imported: ok`);
  }
  // Sizes, colliders, variants and the showcase layout, so an engine can check the assets and rebuild the scene.
  const meta = await page.evaluate('pack.meta()');
  writeFileSync(`${dir}pack.json`, JSON.stringify(meta, null, 1));
} finally {
  page.close();
}
console.log(`${dir} · ${tris} tris · ${(bytes / 1024).toFixed(0)} KB`);
