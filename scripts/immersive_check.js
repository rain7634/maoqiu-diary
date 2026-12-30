const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if (m.type() === 'error' && !/CSP|Content Security|Refused to connect|ERR_FILE/.test(m.text())) errs.push('CONSOLE: ' + m.text()); });
  await page.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html#/avatar');
  await page.waitForTimeout(1900);
  await page.evaluate(() => { RoomEnv.setHour(11); RoomEnv.setWeatherMode('clear'); });
  await page.waitForTimeout(700);
  console.log('initial visible HUD: topbar?', await page.evaluate(() => !!document.querySelector('.room-top')), 'statsPanelVisible', await page.evaluate(() => { const p = document.getElementById('petPop'); return p ? !p.hidden : null; }), 'bottomActs', await page.evaluate(() => document.querySelectorAll('.room-actions [data-action="room-act"]').length));
  await page.screenshot({ path: 'scripts/shots/v7_immersive_1.png' });

  // 先点地板让它停下来，避免自主行为在路上点不到
  await page.mouse.click(800, 780);
  await page.waitForTimeout(2400);
  const dbg = await page.evaluate(() => { const d = AvatarRoom.debug(); return { x: Math.round(d.x), y: Math.round(d.y), s: +d.s.toFixed(2), ox: Math.round(d.ox), oy: Math.round(d.oy), scale: d.scale }; });
  console.log('dbg', JSON.stringify(dbg));

  // click pet -> popup
  const sx = dbg.x * dbg.s + dbg.ox, sy = dbg.y * dbg.s + dbg.oy;
  await page.mouse.click(sx, sy - 70 * dbg.scale * dbg.s);
  await page.waitForTimeout(650);
  console.log('after pet click popup open?', await page.evaluate(() => { const p = document.getElementById('petPop'); const r = p.getBoundingClientRect(); return { open: !p.hidden, left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), text: p.innerText.replace(/\n+/g, ' | ').slice(0, 200) }; }));
  await page.screenshot({ path: 'scripts/shots/v7_immersive_2_popup.png' });

  // click 小卖部 in popup
  await page.click('#petPop [data-action="room-drawer"][data-tab="shop"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'scripts/shots/v7_immersive_3_shop.png' });
  console.log('drawer open', await page.evaluate(() => { const d = document.getElementById('roomDrawer'); return d && !d.hidden; }), 'pop closed', await page.evaluate(() => document.getElementById('petPop').hidden));
  // buy icecream then close drawer
  await page.click('.rd-shop-tabs .rd-tab[data-sub="food"]'); await page.waitForTimeout(250);
  const firstBtn = await page.$eval('.rd-good .rd-btn', b => ({ text: b.textContent, disabled: b.disabled }));
  console.log('first food row btn', JSON.stringify(firstBtn));
  await page.click('[data-action="room-drawer-close"]'); await page.waitForTimeout(250);

  // click pet again (re-read its position), then feed
  const d2 = await page.evaluate(() => { const d = AvatarRoom.debug(); return { x: d.x, y: d.y, s: d.s, ox: d.ox, oy: d.oy, scale: d.scale }; });
  await page.mouse.click(d2.x * d2.s + d2.ox, (d2.y - 70 * d2.scale) * d2.s + d2.oy);
  await page.waitForTimeout(600);
  await page.click('#petPop [data-action="room-act"][data-act="feed"]');
  let sawEat = false;
  for (let i = 0; i < 26; i++) { await page.waitForTimeout(250); const d = await page.evaluate(() => AvatarRoom.debug()); if (d.mods.eat) sawEat = true; if (!d.busy && i > 5) break; }
  console.log('feed animation sawEat', sawEat, 'popup hidden during action?', await page.evaluate(() => document.getElementById('petPop').hidden));
  await page.screenshot({ path: 'scripts/shots/v7_immersive_4_feed.png' });

  // click floor at right side -> pet walks, popup closed
  const before = await page.evaluate(() => { const d = AvatarRoom.debug(); return { x: Math.round(d.x), y: Math.round(d.y) }; });
  await page.mouse.click(1440 * 0.7, 900 * 0.76);
  await page.waitForTimeout(2600);
  const after = await page.evaluate(() => { const d = AvatarRoom.debug(); return { x: Math.round(d.x), y: Math.round(d.y), pop: document.getElementById('petPop').hidden }; });
  console.log('walk before', JSON.stringify(before), 'after', JSON.stringify(after));

  // click wall -> clamp y
  await page.mouse.click(700, 120); await page.waitForTimeout(2400);
  console.log('wall click y', await page.evaluate(() => Math.round(AvatarRoom.debug().y)));

  // mobile
  const mp = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const merrs = [];
  mp.on('pageerror', e => merrs.push(e.message));
  await mp.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html#/avatar');
  await mp.waitForTimeout(1800);
  await mp.evaluate(() => { RoomEnv.setHour(12); RoomEnv.setWeatherMode('clear'); });
  await mp.waitForTimeout(600);
  await mp.screenshot({ path: 'scripts/shots/v7_mobile_1.png' });
  const mdbg = await mp.evaluate(() => { const d = AvatarRoom.debug(); return { x: d.x, y: d.y, s: d.s, ox: d.ox, oy: d.oy }; });
  await mp.touchscreen.tap(mdbg.x * mdbg.s + mdbg.ox, (mdbg.y - 70) * mdbg.s + mdbg.oy);
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: 'scripts/shots/v7_mobile_2_popup.png' });
  console.log('mobile popup open', await mp.evaluate(() => { const p = document.getElementById('petPop'); const r = p.getBoundingClientRect(); return { open: !p.hidden, top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) }; }), 'errs', merrs.length);

  console.log('ERRORS', errs.length ? errs.slice(0, 6).join('\n') : 'none');
  await browser.close();
})();
