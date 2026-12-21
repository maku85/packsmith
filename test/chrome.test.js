import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findChrome } from '../scripts/chrome.mjs';

const only = (path) => (p) => p === path;

test('CHROME overrides the search', () => {
  assert.equal(findChrome({ platform: 'linux', env: { CHROME: '/x/chrome' }, exists: () => false }), '/x/chrome');
});
test('linux: first browser found on PATH', () => {
  const env = { PATH: '/usr/local/bin:/usr/bin' };
  assert.equal(findChrome({ platform: 'linux', env, exists: only('/usr/bin/chromium') }), '/usr/bin/chromium');
});
test('windows: Program Files, then local app data', () => {
  const env = { PROGRAMFILES: 'C:\\Program Files', LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local' };
  const found = findChrome({ platform: 'win32', env, exists: (p) => p.startsWith('C:\\Users') });
  assert.match(found, /AppData.Local.Google.Chrome.Application.chrome\.exe$/);
});
test('nothing found: says how to fix it', () => {
  assert.throws(() => findChrome({ platform: 'linux', env: { PATH: '/bin' }, exists: () => false }), /set CHROME=/);
});
