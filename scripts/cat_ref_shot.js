const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const coat of ['orange', 'dog']) {
    const page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1 });
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/scripts/cat_ref.html?k=4&coat=' + coat);
    await page.waitForTimeout(1200);
    const info = await page.evaluate(() => { const p = window.__p; return p ? { x: +p.x.toFixed(1), y: +p.y.toFixed(1), scale: p.scale } : null; });
    console.log(coat, 'info', JSON.stringify(info), 'errs', errs);
    await page.locator('#c').screenshot({ path: 'scripts/shots/cat_ref_' + coat + '_raw.png', omitBackground: true });
    await page.close();
  }
  await browser.close();
})();
