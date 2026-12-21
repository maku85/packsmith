// Verify an exported pack in Godot 4: node scripts/verify-godot.mjs <style> <theme>
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { OUT } from './chrome.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { godot: { type: 'string' }, keep: { type: 'boolean' } },
});
if (positionals.length !== 2 || !positionals.every((value) => /^[a-z0-9-]+$/.test(value)))
  throw new Error('usage: verify-godot.mjs <style> <theme> [--godot /path/to/godot] [--keep]');
const [style, theme] = positionals;
const sourcePack = resolve(OUT, 'pack', `${theme}-${style}`);
if (!existsSync(join(sourcePack, 'pack.json')))
  throw new Error(`pack not found at ${sourcePack}. Export it first with node scripts/export.mjs ${style} ${theme}.`);

const executable = findGodot(values.godot);
const work = mkdtempSync(resolve(OUT, `godot-verify-${theme}-${style}-`));
const project = join(work, 'project');
cpSync(fileURLToPath(new URL('../godot/', import.meta.url)), project, { recursive: true });
cpSync(sourcePack, join(project, 'pack'), { recursive: true });

console.log(`Godot: ${executable}`);
console.log(`Project: ${project}`);
console.log(`Pack: ${theme}/${style}`);
try {
  run('import', ['--headless', '--path', project, '--import']);
  run('asset validation and layout', ['--headless', '--path', project]);
  run('collision and tile playtest', ['--headless', '--path', project, 'playtest.tscn']);
  console.log('Godot verification passed.');
} finally {
  if (values.keep) console.log(`Kept temporary project at ${project}`);
  else rmSync(work, { recursive: true, force: true });
}

function findGodot(override) {
  if (override) return resolve(override);
  if (process.env.GODOT) return resolve(process.env.GODOT);
  const command = process.platform === 'win32' ? 'godot.exe' : 'godot';
  const paths = (process.env.PATH ?? '').split(delimiter).map((dir) => join(dir, command));
  const found = paths.find(existsSync);
  if (!found) throw new Error('Godot 4 was not found. Set GODOT=/path/to/godot or pass --godot.');
  return found;
}

function run(label, args) {
  console.log(`\n--- ${label} ---`);
  const result = spawnSync(executable, args, {
    encoding: 'utf8',
    timeout: 180_000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw new Error(`Godot ${label} failed to start or timed out: ${result.error.message}`, { cause: result.error });
  if (result.status !== 0) throw new Error(`Godot ${label} failed with exit code ${result.status ?? result.signal}`);
}
