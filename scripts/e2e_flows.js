/* 主要交互流程冒烟：切换宠物 / 新增宠物 / 心情 / 打卡 / 提醒 / 台账 / 下单 / 反馈 */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1320, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  const base = 'file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html';
  const log = (k, v) => console.log(k, '=>', JSON.stringify(v));

  await page.goto(base + '#/home');
  await page.waitForTimeout(400);

  // 切换宠物
  await page.click('.pet-pill[data-id="p2"]');
  await page.waitForTimeout(300);
  log('active pet', await page.evaluate(() => Store.activePet().name));

  // 首页截图（狗狗）
  await page.screenshot({ path: 'scripts/shots/home-dog.png', fullPage: true });

  // 新增宠物
  await page.click('.top-actions'); // noop to blur
  await page.goto(base + '#/profile');
  await page.waitForTimeout(300);
  await page.click('[data-action="open-pet-modal"]');
  await page.waitForTimeout(200);
  await page.fill('form[data-form="pet"] input[name="name"]', '奶盖');
  await page.selectOption('form[data-form="pet"] select[name="species"]', 'cat');
  await page.fill('form[data-form="pet"] input[name="targetWeight"]', '4');
  await page.click('form[data-form="pet"] .btn-primary');
  await page.waitForTimeout(300);
  log('pets', await page.evaluate(() => Store.getState().pets.map(p => p.name)));
  log('active after add', await page.evaluate(() => Store.activePet().name));
  // 切回年糕
  await page.evaluate(() => { Store.setActivePet('p1'); });
  await page.goto(base + '#/mood');
  await page.waitForTimeout(300);

  // 心情打卡：今天已打卡(开心)，改成平静
  await page.click('.mood-opt[data-mood="calm"]');
  await page.fill('form[data-form="mood"] input[name="note"]', '测试打卡');
  await page.click('form[data-form="mood"] button[type="submit"]');
  await page.waitForTimeout(300);
  log('today mood', await page.evaluate(() => Store.todayMood('p1')));

  // 日常打卡
  await page.goto(base + '#/care');
  await page.waitForTimeout(300);
  await page.fill('form[data-form="care"] input[name="item"]', '测试护理');
  await page.fill('form[data-form="care"] input[name="detail"]', '3 分钟');
  await page.click('form[data-form="care"] button[type="submit"]');
  await page.waitForTimeout(300);
  log('care count today', await page.evaluate(() => Store.caresOf('p1').filter(c => c.date === Store.today()).length));

  // 提醒
  await page.goto(base + '#/reminders');
  await page.waitForTimeout(300);
  await page.click('[data-action="open-reminder-modal"]');
  await page.fill('form[data-form="reminder"] input[name="title"]', '测试提醒');
  await page.click('form[data-form="reminder"] .btn-primary');
  await page.waitForTimeout(300);
  log('reminders', await page.evaluate(() => Store.remindersOf('p1').length));

  // 健康台账
  await page.goto(base + '#/health');
  await page.waitForTimeout(300);
  await page.click('[data-action="open-record-modal"]');
  await page.fill('form[data-form="record"] input[name="title"]', '测试病历');
  await page.fill('form[data-form="record"] textarea[name="content"]', '内容测试');
  await page.click('form[data-form="record"] .btn-primary');
  await page.waitForTimeout(300);
  log('records top', await page.evaluate(() => Store.recordsOf('p1')[0].title));

  // 商城 → 购物车 → 下单
  await page.goto(base + '#/shop');
  await page.waitForTimeout(300);
  await page.click('[data-action="cart-add"]');
  await page.waitForTimeout(250);
  await page.click('[data-action="cart-add"]');
  await page.waitForTimeout(250);
  log('cart items', await page.evaluate(() => Store.cartItems().map(x => x.product.name + '×' + x.qty)));
  await page.click('[data-action="shop-tab"][data-tab="cart"]');
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'scripts/shots/cart.png', fullPage: true });
  await page.click('[data-action="cart-checkout"]');
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'scripts/shots/order-modal.png', fullPage: true });
  log('orders', await page.evaluate(() => Store.getState().orders.length));
  log('cart count after order', await page.evaluate(() => Store.cartCount()));
  await page.click('[data-action="modal-close"]');
  await page.waitForTimeout(200);

  // 食谱反馈
  await page.goto(base + '#/recipe');
  await page.waitForTimeout(300);
  await page.selectOption('form[data-form="meal"] select[name="appetite"]', 'good');
  await page.selectOption('form[data-form="meal"] select[name="stool"]', 'normal');
  await page.click('form[data-form="meal"] button[type="submit"]');
  await page.waitForTimeout(300);
  log('meals today', await page.evaluate(() => Store.mealsOf('p1').filter(m => m.date === Store.today()).length));

  // 删除体重记录（confirm 流）
  await page.goto(base + '#/weight');
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => Store.getState().weights.length);
  await page.click('.icon-btn[data-action="delete-weight"]');
  await page.waitForTimeout(200);
  await page.click('[data-action="confirm-ok"]');
  await page.waitForTimeout(300);
  log('weights before/after delete', [before, await page.evaluate(() => Store.getState().weights.length)]);

  // 数字分身（狗狗）截图
  await page.evaluate(() => { Store.setActivePet('p2'); });
  await page.goto(base + '#/avatar');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'scripts/shots/avatar-dog.png', fullPage: true });

  console.log('ERRORS', JSON.stringify(errors, null, 1));
  await browser.close();
})();
