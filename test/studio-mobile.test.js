import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPage } from '../scripts/chrome.mjs';

test('phone settings can be scrolled, hidden and restored, and the asset sheet scrolls', async () => {
  const page = await openPage('', [320, 568], '/index.html', { mobile: true });
  try {
    const r = await page.evaluate(`(async () => {
      const byId = (id) => document.getElementById(id);
      const rect = (el) => el.getBoundingClientRect();
      const panel = byId('panel');
      const menu = byId('menu');
      const toolbar = byId('toolbar');
      const scroller = panel.querySelector('.settings');
      const viewport = innerWidth;
      const toolbarFits = [toolbar, ...toolbar.querySelectorAll('button:not([hidden])')].every((el) =>
        rect(el).left >= 0 && rect(el).right <= viewport && rect(el).bottom < rect(panel).top);
      scroller.scrollTop = scroller.scrollHeight;
      const footerReachable = scroller.scrollTop > 0 && rect(byId('reset')).bottom <= rect(scroller).bottom;
      byId('hide').focus();
      byId('hide').click();
      const closed = panel.inert && menu.getAttribute('aria-expanded') === 'false';
      const hit = document.elementFromPoint(rect(menu).x + rect(menu).width / 2, rect(menu).y + rect(menu).height / 2);
      const canReopen = menu.contains(hit) && document.activeElement === menu;
      menu.click();
      const reopened = !panel.inert && menu.getAttribute('aria-expanded') === 'true';
      document.querySelector('[data-view=sheet]').click();
      const deadline = Date.now() + 15000;
      let sheet;
      while (!sheet && Date.now() < deadline) {
        sheet = [...document.querySelectorAll('#stage iframe.shown')].find((f) =>
          new URL(f.src).searchParams.get('view') === 'sheet');
        if (!sheet) await new Promise((resolve) => setTimeout(resolve, 50));
      }
      if (!sheet) throw new Error('The mobile sheet did not finish rendering');
      const doc = sheet.contentDocument;
      doc.scrollingElement.scrollTop = 500;
      const sheetScrolls = doc.scrollingElement.scrollTop > 0 && rect(sheet).top >= rect(toolbar).bottom;
      return { viewport, toolbarFits, footerReachable, closed, canReopen, reopened, sheetScrolls };
    })()`);
    assert.deepEqual(r, {
      viewport: 320, toolbarFits: true, footerReachable: true, closed: true,
      canReopen: true, reopened: true, sheetScrolls: true,
    });
  } finally {
    page.close();
  }
});

test('landscape phones keep the controls and walking pad on screen', async () => {
  const page = await openPage('', [844, 390], '/index.html', { mobile: true });
  try {
    const r = await page.evaluate(`(() => {
      const rect = (el) => el.getBoundingClientRect();
      const toolbar = document.getElementById('toolbar');
      const panel = document.getElementById('panel');
      const width = innerWidth;
      const fits = rect(toolbar).left >= 0 && rect(toolbar).right <= width && rect(toolbar).bottom < rect(panel).top;
      document.getElementById('walk').click();
      const frame = document.querySelector('#stage iframe.shown');
      const pad = rect(frame.contentDocument.querySelector('[aria-label="Drag to walk"]'));
      return { width, fits, settingsClosed: panel.inert, padReachable: pad.height > 0 && pad.bottom <= innerHeight && pad.top > rect(toolbar).bottom };
    })()`);
    assert.deepEqual(r, { width: 844, fits: true, settingsClosed: true, padReachable: true });
  } finally {
    page.close();
  }
});

test('on a phone the scene stands between the toolbar and the panel', async () => {
  const page = await openPage('#theme=village', [390, 844], '/index.html', { mobile: true });
  try {
    const seen = await page.evaluate(`(async () => {
      await new Promise((r) => setTimeout(r, 500));
      const top = document.getElementById('toolbar').getBoundingClientRect().bottom;
      const bottom = document.getElementById('panel').getBoundingClientRect().top;
      const canvas = [...document.querySelectorAll('#stage iframe')].at(-1).contentDocument.querySelector('canvas');
      const c = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight });
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(canvas, 0, 0, innerWidth, innerHeight);
      const at = (px, py) => [...x.getImageData(px, py, 1, 1).data].join();
      const background = at(2, 2);
      let filled = 0;
      for (let i = 0; i < 100; i++) if (at(innerWidth / 2 + (i % 10) * 8 - 36, (top + bottom) / 2 + Math.floor(i / 10) * 6 - 27) !== background) filled++;
      return filled;
    })()`);
    assert.ok(seen > 80, `only ${seen}% of the middle of the free part shows the scene`);
  } finally {
    page.close();
  }
});
