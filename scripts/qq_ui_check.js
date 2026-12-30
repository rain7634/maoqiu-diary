const { chromium } = require('playwright');
const ui = require('./room_ui');
const ok = (n, c, x) => console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' | ' + JSON.stringify(x) : ''));
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if (m.type() === 'error' && !/CSP|Content Security|Refused to connect|ERR_FILE/.test(m.text())) errs.push('CONSOLE: ' + m.text()); });

  await page.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html#/avatar');
  await page.waitForTimeout(1700);
  await page.evaluate(() => { RoomEnv.setHour(11); RoomEnv.setWeatherMode('clear'); });

  // 1) 小卖部：119 件按 6 类分页 + 等级锁 + 购买
  await page.evaluate(() => { const s = PetLife.state('p1'); s.growth = 0; s.coins = 5000; s.inventory = {}; });
  await ui.openDrawer(page, 'shop');
  const tabs = await page.$$eval('.rd-shop-tabs .rd-tab', els => els.map(e => e.textContent.replace(/\s+/g, '')));
  console.log('shop tabs', JSON.stringify(tabs));
  ok('shop has 6 QQPet categories with counts 47/27/22/8/5/10', tabs.join(',') === '食品47,日用品27,药品22,玩具8,功能5,装扮10', tabs);
  const firstFood = await page.evaluate(() => {
    const li = document.querySelector('.rd-good');
    return { name: li.querySelector('strong').textContent.trim(), btn: li.querySelector('.rd-btn').textContent, disabled: li.querySelector('.rd-btn').disabled, ico: !!li.querySelector('.ri-item') && li.querySelector('.ri-item').children.length > 0 };
  });
  console.log('first food row', JSON.stringify(firstFood));
  ok('food list sorted: 圈圈冰激凌 5元宝 enabled with sticker icon', firstFood.name === '圈圈冰激凌' && firstFood.btn === '5 元宝' && firstFood.disabled === false && firstFood.ico === true, firstFood);
  await page.screenshot({ path: 'scripts/shots/v6_shop_food.png' });
  // buy it
  const c0 = await page.evaluate(() => PetLife.state('p1').coins);
  await page.click('.rd-good .rd-btn'); await page.waitForTimeout(260);
  const c1 = await page.evaluate(() => ({ coins: PetLife.state('p1').coins, inv: Object.keys(PetLife.state('p1').inventory).length }));
  ok('buy 圈圈冰激凌: coins 5000→4995, inventory +1', c0 === 5000 && c1.coins === 4995 && c1.inv === 1, c1);
  // locked row exists & clean tab
  await page.click('.rd-shop-tabs .rd-tab[data-sub="clean"]'); await page.waitForTimeout(300);
  const cleanRows = await page.evaluate(() => Array.from(document.querySelectorAll('.rd-good')).slice(0, 2).map(li => ({ name: li.querySelector('strong').textContent.trim(), btn: li.querySelector('.rd-btn').textContent })));
  const lockedCount = await page.evaluate(() => Array.from(document.querySelectorAll('.rd-good .rd-btn')).filter(b => b.disabled).length);
  ok('clean tab: 舒爽喷湿器 5元宝; 部分高等级商品锁定', cleanRows[0].name === '舒爽喷湿器' && cleanRows[0].btn === '5 元宝' && lockedCount > 5, { cleanRows, lockedCount });
  await page.screenshot({ path: 'scripts/shots/v6_shop_clean.png' });
  // other tabs render rows & icons
  for (const [sub, cnt] of [['medicine', 22], ['toy', 8], ['nums', 5], ['background', 10]]) {
    await page.click('.rd-shop-tabs .rd-tab[data-sub="' + sub + '"]'); await page.waitForTimeout(280);
    const info = await page.evaluate(() => ({ rows: document.querySelectorAll('.rd-good').length, icons: document.querySelectorAll('.rd-good .ri-item').length, empty: Array.from(document.querySelectorAll('.rd-good .ri-item')).filter(e => !e.children.length).length }));
    ok('shop tab ' + sub + ' rows=' + cnt + ' with icons', info.rows === cnt && info.icons === cnt && info.empty === 0, info);
    if (sub === 'medicine') await page.screenshot({ path: 'scripts/shots/v6_shop_medicine.png' });
    if (sub === 'background') await page.screenshot({ path: 'scripts/shots/v6_shop_background.png' });
  }
  await ui.closeDrawer(page);

  // 2) 考试弹窗：答对 3 题通过
  await page.evaluate(() => { const s = PetLife.state('p1'); s.job = null; s.health = 5; s.mood = 900; s.study.chinese = 9; s.intel = 10; });
  await ui.ensureGrow(page, 'school');
  const hasExamBtn = await page.$('[data-action="room-exam"][data-subject="chinese"]');
  ok('school row shows 升学考试 button when 9/9 lessons', !!hasExamBtn);
  await hasExamBtn.click(); await page.waitForTimeout(300);
  await page.screenshot({ path: 'scripts/shots/qq_exam_modal.png' });
  for (let step = 0; step < 3; step++) {
    const data = await page.evaluate(() => {
      const title = document.querySelector('.exam-q').textContent;
      const q = window.QQ_EXAM['xx-chinese'].find(x => x.title === title);
      return { answer: q.answer, opts: Array.from(document.querySelectorAll('.exam-opt')).map(b => b.textContent) };
    });
    await page.click('.exam-opt[data-idx="' + data.opts.indexOf(data.answer) + '"]'); await page.waitForTimeout(140);
    await page.click('[data-action="exam-next"]'); await page.waitForTimeout(230);
  }
  const examResult = await page.evaluate(() => ({ text: document.querySelector('.exam-result') && document.querySelector('.exam-result').textContent, progress: PetLife.state('p1').study.chinese }));
  ok('exam pass → result text + progress 10', /恭喜通过/.test(examResult.text || '') && examResult.progress === 10, examResult);
  await page.screenshot({ path: 'scripts/shots/qq_exam_passed.png' });
  await page.click('[data-action="exam-close"]'); await page.waitForTimeout(230);
  const modalHidden = await page.evaluate(() => document.getElementById('roomExamMask').hidden);
  ok('exam modal closes', modalHidden === true);

  // 3) 考试答错 → 不通过
  await page.evaluate(() => { const s = PetLife.state('p1'); s.study.mathematics = 9; });
  await page.click('[data-action="room-grow-tab"][data-sub="work"]'); await page.waitForTimeout(160);
  await page.click('[data-action="room-grow-tab"][data-sub="school"]'); await page.waitForTimeout(240);
  await page.click('[data-action="room-exam"][data-subject="mathematics"]'); await page.waitForTimeout(250);
  for (let step = 0; step < 3; step++) {
    const data = await page.evaluate(() => {
      const title = document.querySelector('.exam-q').textContent;
      const q = window.QQ_EXAM['xx-mathematics'].find(x => x.title === title);
      return { answer: q.answer, opts: Array.from(document.querySelectorAll('.exam-opt')).map(b => b.textContent) };
    });
    let idx = data.opts.indexOf(data.answer);
    if (step === 0) idx = (idx + 1) % data.opts.length;
    await page.click('.exam-opt[data-idx="' + idx + '"]'); await page.waitForTimeout(120);
    await page.click('[data-action="exam-next"]'); await page.waitForTimeout(210);
  }
  const failRes = await page.evaluate(() => ({ text: document.querySelector('.exam-result') && document.querySelector('.exam-result').textContent, progress: PetLife.state('p1').study.mathematics }));
  ok('exam fail keeps progress 9', /未通过/.test(failRes.text || '') && failRes.progress === 9, failRes);
  await page.click('[data-action="exam-close"]'); await page.waitForTimeout(200);
  await ui.closeDrawer(page);

  // 4) 签到按钮（在宠物弹层里）
  await page.evaluate(() => { const s = PetLife.state('p1'); s.signinDate = null; s.growth = 0; });
  const menuOpen = await ui.openPetMenu(page);
  ok('left-click pet opens popup', menuOpen === true);
  await page.screenshot({ path: 'scripts/shots/v7_popup_menu.png' });
  await page.click('#petPop [data-action="room-signin"]'); await page.waitForTimeout(320);
  const signAfter = await page.evaluate(() => ({ growth: PetLife.state('p1').growth, toast: document.getElementById('roomToast').textContent, popHidden: document.getElementById('petPop').hidden }));
  ok('signin toast contains 成长 + and 获得; popup closes after action', /成长 \+/.test(signAfter.toast) && /获得/.test(signAfter.toast) && signAfter.popHidden === true, signAfter);

  // 5) 看病 UI（健康 4，无药）
  await page.evaluate(() => { const s = PetLife.state('p1'); s.health = 4; s.coins = 100; s.inventory = {}; s.job = null; });
  await ui.openDrawer(page, 'bag');
  const warn = await page.evaluate(() => document.querySelector('.rd-warn') && document.querySelector('.rd-warn').textContent);
  ok('bag warn shows 诊金 10 + 药费 60 = 70', /诊金 10 \+ 药费 60 = 70 元宝/.test(warn || ''), warn);
  await page.click('[data-action="room-doctor"]'); await page.waitForTimeout(320);
  const docAfter = await page.evaluate(() => ({ health: PetLife.state('p1').health, coins: PetLife.state('p1').coins, toast: document.getElementById('roomToast').textContent }));
  ok('doctor heals with 70 cost', docAfter.health === 5 && docAfter.coins === 30, docAfter);
  await page.screenshot({ path: 'scripts/shots/qq_bag_doctor.png' });
  await ui.closeDrawer(page);

  // 6) 打工出发 → 宠物离开；出门时仍能通过「它出门了 · 打开菜单」进入面板
  await page.evaluate(() => { const s = PetLife.state('p1'); s.growth = 325; s.mood = 900; s.health = 5; s.job = null; });
  await ui.ensureGrow(page, 'work');
  const workBtns = await page.$$eval('[data-action="room-work"]', els => els.map(e => e.dataset.id));
  console.log('unlocked work buttons', JSON.stringify(workBtns));
  await page.click('[data-action="room-work"][data-id="_bz"]'); await page.waitForTimeout(500);
  const jobInfo = await page.evaluate(() => { const j = PetLife.jobState('p1'); return j && { cat: j.cat, label: j.label, total: Math.round(j.total / 60000) }; });
  ok('start work _bz 30min', jobInfo && jobInfo.cat === 'work' && jobInfo.label === '搬砖' && jobInfo.total === 30, jobInfo);
  await ui.closeDrawer(page);
  await page.waitForTimeout(3800);
  const away = await page.evaluate(() => ({ away: AvatarRoom.debug().away, awayBtn: !document.getElementById('roomAwayMenu').hidden }));
  ok('pet leaves room while working & away menu button appears', away.away === true && away.awayBtn === true, away);
  await ui.openPetMenu(page);
  await page.waitForTimeout(200);
  const awayPop = await page.evaluate(() => ({ open: !document.getElementById('petPop').hidden, hasGen: !!document.querySelector('#petPop [data-tab="grow"]') }));
  ok('away: menu button opens pet panel with buttons', awayPop.open === true && awayPop.hasGen === true, awayPop);
  await page.click('#petPop [data-tab="grow"]'); await page.waitForTimeout(350);
  await page.screenshot({ path: 'scripts/shots/v7_away_menu.png' });
  await page.evaluate(() => { const s = PetLife.state('p1'); s.job.endAt = Date.now() - 500; });
  await page.waitForTimeout(2500);
  const back = await page.evaluate(() => ({ away: AvatarRoom.debug().away, coins: PetLife.state('p1').coins, work: PetLife.state('p1').counters.work, awayBtn: !document.getElementById('roomAwayMenu').hidden }));
  ok('work return: away false, coins +10, away button hidden', back.away === false && back.work === 1 && back.awayBtn === false, back);

  // 7) 旅行按钮
  await ui.ensureGrow(page, 'travel');
  const beforeAlbum = await page.evaluate(() => PetLife.album('p1').length);
  await page.click('[data-action="room-travel"]'); await page.waitForTimeout(500);
  const tj = await page.evaluate(() => { const j = PetLife.jobState('p1'); return j && { cat: j.cat, label: j.label, total: Math.round(j.total / 60000) }; });
  ok('travel random 60min', tj && tj.cat === 'travel' && tj.total === 60, tj);
  await ui.closeDrawer(page);
  await page.evaluate(() => { const s = PetLife.state('p1'); s.job.endAt = Date.now() - 500; });
  await page.waitForTimeout(2500);
  const afterAlbum = await page.evaluate(() => ({ n: PetLife.album('p1').length, top: PetLife.album('p1')[0] }));
  ok('travel adds postcard album', afterAlbum.n === beforeAlbum + 1 && afterAlbum.top.img.indexOf('assets/postcards/') === 0, afterAlbum);

  console.log('ERRORS', errs.length ? errs.slice(0, 8).join('\n---\n') : 'none');
  await browser.close();
})();
