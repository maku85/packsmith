import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { OUT, findChrome, openPage } from '../scripts/chrome.mjs';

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

// The page loads its libraries from a CDN: one request lost there must not hang the run.
for (const [what, lose] of [['hangs', () => {}], ['fails', (res) => res.destroy()]])
  test(`a library that ${what} is asked for again, and named if it never comes`, async () => {
    let asked = 0;
    let recovers = true;
    const cdn = createServer((req, res) => {
      if (recovers && ++asked > 1) res.writeHead(200, { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' }).end('document.body.dataset.ready = 1');
      else lose(res);
    });
    await new Promise((resolve) => cdn.listen(0, resolve));
    mkdirSync(OUT, { recursive: true });
    const file = `cdn-${what}-${process.pid}.html`;
    writeFileSync(OUT + file, `<body><script type="module" src="http://localhost:${cdn.address().port}/lib.js"></script>`);
    try {
      (await openPage('', [200, 200], `/out/${file}`, { quiet: 1500 })).close();
      assert.equal(asked, 2);
      recovers = false;
      await assert.rejects(openPage('', [200, 200], `/out/${file}`, { quiet: 500 }), /did not load .*lib\.js/);
    } finally {
      rmSync(OUT + file);
      cdn.closeAllConnections();
      cdn.close();
    }
  });
