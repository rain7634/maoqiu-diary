const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1050, height: 640 }, deviceScaleFactor: 2 });
  await page.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/scripts/icon_style_test.html');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'scripts/shots/icon_style_test.png', fullPage: true });
  await browser.close();
})();
