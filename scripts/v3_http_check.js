const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const resp = await page.goto('http://127.0.0.1:8123/index.html#/avatar', { waitUntil: 'networkidle' });
  console.log('status', resp.status());
  await page.waitForTimeout(1800);
  await page.evaluate(() => { if (window.RoomEnv) { RoomEnv.setHour(11); RoomEnv.setWeatherMode('clear'); } });
  await page.waitForTimeout(700);
  const info = await page.evaluate(() => ({
    envChip: !!document.getElementById('roomEnvChip'),
    sceneCanvas: !!document.getElementById('sceneCanvas'),
    roomIcons: !!(window.RoomIcons && window.RoomIcons.ICONS && Object.keys(window.RoomIcons.ICONS).length),
    roomEnv: !!window.RoomEnv,
    eduApi: !!(window.PetLife && window.PetLife.eduState && window.PetLife.travelList),
    bg: getComputedStyle(document.querySelector('.room-bg')).backgroundImage,
    scripts: Array.from(document.scripts).map(s => s.getAttribute('src')).filter(s => s && s.indexOf('avatar') >= 0)
  }));
  console.log('info', JSON.stringify(info, null, 1));
  await page.screenshot({ path: 'scripts/shots/http_v3_check.png' });
  console.log('errors', errs.length, errs.slice(0, 3));
  await browser.close();
})();
