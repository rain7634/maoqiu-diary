/* 本地冒烟测试：逐页打开、收集报错、截图 */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1320, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  const base = 'file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html';
  const routes = ['home', 'weight', 'mood', 'care', 'recipe', 'shop', 'avatar', 'ai', 'health', 'reminders', 'profile'];
  for (const r of routes) {
    await page.goto(base + '#/' + r);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `scripts/shots/${r}.png`, fullPage: true });
    const len = await page.evaluate(() => document.getElementById('view').innerText.length);
    console.log(r, 'textlen', len);
  }

  // 交互冒烟：记录体重
  await page.goto(base + '#/weight');
  await page.waitForTimeout(300);
  await page.click('[data-action="open-weight-modal"]');
  await page.waitForTimeout(200);
  await page.fill('form[data-form="weight"] input[name="weight"]', '5.12');
  await page.click('form[data-form="weight"] button[type="submit"], form[data-form="weight"] .btn-primary');
  await page.waitForTimeout(400);
  console.log('after weight add:', await page.evaluate(() => Store.latestWeight('p1').weight));

  // 商城加购
  await page.goto(base + '#/shop');
  await page.waitForTimeout(300);
  await page.click('[data-action="cart-add"]');
  await page.waitForTimeout(300);
  console.log('cart count:', await page.evaluate(() => Store.cartCount()));

  // AI 发送
  await page.goto(base + '#/ai');
  await page.waitForTimeout(300);
  await page.fill('form[data-form="ai"] input[name="q"]', '最近掉毛有点多');
  await page.click('form[data-form="ai"] button[type="submit"]');
  await page.waitForTimeout(900);
  console.log('ai messages:', await page.evaluate(() => Store.chatOf('p1').length));
  await page.screenshot({ path: 'scripts/shots/ai-after.png', fullPage: true });

  console.log('ERRORS', JSON.stringify(errors, null, 1));
  await browser.close();
})();
