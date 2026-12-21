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
