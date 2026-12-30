const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/CSP|Content Security|cannot load|Refused to connect|ERR_FILE/.test(m.text())) errs.push('CONSOLE: ' + m.text()); });
  const base = 'file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html';
  for (const [r, shot] of [['home', 'v5_home'], ['shop', 'v5_shop'], ['mood', 'v5_mood'], ['profile', 'v5_profile'], ['avatar', 'v5_avatar']]) {
    await page.goto(base + '#/' + r);
    await page.waitForTimeout(r === 'avatar' ? 1800 : 900);
    if (r === 'avatar') { await page.evaluate(() => { RoomEnv.setHour(11); RoomEnv.setWeatherMode('clear'); }); await page.waitForTimeout(700); }
    const info = await page.evaluate(() => {
      const ris = Array.from(document.querySelectorAll('.ri'));
      return {
        ri: ris.length,
        empty: ris.filter(x => !x.children.length).length,
        oldIco: document.querySelectorAll('svg.ico:not(.ri)').length,
        navIcons: document.querySelectorAll('.nav-item .ri').length,
        bodyClass: document.body.className
      };
    });
    console.log(r, JSON.stringify(info));
    await page.screenshot({ path: 'scripts/shots/' + shot + '.png' });
  }
  // avatar drawer shop + work
  const ui = require('./room_ui');
  await ui.openDrawer(page, 'shop'); await page.waitForTimeout(350);
  await page.screenshot({ path: 'scripts/shots/v5_avatar_shop.png' });
  await ui.openDrawer(page, 'grow'); await page.waitForTimeout(350);
  await page.screenshot({ path: 'scripts/shots/v5_avatar_grow.png' });
  await ui.closeDrawer(page);
  console.log('ERRORS', errs.length ? errs.slice(0, 5).join('\n') : 'none');
  await browser.close();
})();
