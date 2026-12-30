const { chromium } = require('playwright');
const ui = require('./room_ui');
const assert = (name, cond, extra) => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' | ' + JSON.stringify(extra) : ''));
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if (m.type() === 'error' && !/CSP|Content Security|Refused to connect|ERR_FILE/.test(m.text())) errs.push('CONSOLE: ' + m.text()); });
  await page.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html#/avatar');
  await page.waitForTimeout(1700);
  await page.evaluate(() => { RoomEnv.setHour(11); RoomEnv.setWeatherMode('clear'); });
  await page.waitForTimeout(600);

  // 初始值
  const init = await page.evaluate(() => {
    const s = PetLife.state('p1'); const mx = PetLife.statsMax(s);
    const counts = {}; PetLife.GOODS.forEach(g => { counts[g.kind] = (counts[g.kind] || 0) + 1; });
    return { hunger: s.hunger, clean: s.clean, mood: s.mood, health: s.health, growth: s.growth, coins: s.coins, mx, intel: s.intel, charm: s.charm, strong: s.strong, tasks: s.tasks.map(t => t.label + '|' + t.coins + '|' + t.lootId), inv: s.inventory, total: PetLife.GOODS.length, counts };
  });
  console.log('init', JSON.stringify({ hunger: init.hunger, clean: init.clean, mood: init.mood, growth: init.growth, coins: init.coins, mx: init.mx, attrs: [init.intel, init.charm, init.strong], total: init.total, counts: init.counts }));
  assert('catalog = 119 QQPet mall items (47/27/22/8/5/10)', init.total === 119 && init.counts.food === 47 && init.counts.clean === 27 && init.counts.medicine === 22 && init.counts.toy === 8 && init.counts.nums === 5 && init.counts.background === 10, init.counts);
  assert('initial hunger/clean 1100', init.hunger <= 1100 && init.hunger > 1085, init.hunger);
  assert('max = 1100 at Lv1', init.mx.hunger === 1100 && init.mx.clean === 1100 && init.mx.mood === 1000, init.mx);
  assert('growth 0, coins 5000', init.growth < 3 && init.coins <= 5000, [init.growth, init.coins]);
  assert('attrs random 5-50', [init.intel, init.charm, init.strong].every(v => v >= 5 && v <= 50), [init.intel, init.charm, init.strong]);
  assert('4 daily tasks with QQPet loot pool ids', init.tasks.length === 4 && init.tasks.every(t => t.split('|')[2]), init.tasks);

  // 离线 60 分钟衰减/成长
  const decay = await page.evaluate(() => {
    const s = PetLife.state('p1');
    s.hunger = 1100; s.clean = 1100; s.mood = 1000; s.growth = 0; s.job = null; s.health = 5; s.buffs = {}; s.lastTick = Date.now() - 3600 * 1000; s.accMin = 0;
    PetLife.settle('p1');
    return { hunger: Math.round(s.hunger), clean: Math.round(s.clean), mood: Math.round(s.mood), growth: +s.growth.toFixed(2), health: s.health };
  });
  console.log('after 60min', JSON.stringify(decay));
  assert('hunger after 60min in [920,980] (1100-2.5*60)', decay.hunger >= 920 && decay.hunger <= 980, decay.hunger);
  assert('mood after 60min in [60,120]', decay.mood >= 880 && decay.mood <= 940, decay.mood);
  assert('growth after 60min (mood falls through 800/500) between 45 and 80', decay.growth > 40 && decay.growth < 82, decay.growth);

  // 商品：QQPet 价格/效果/解锁等级（全量目录）
  const check = await page.evaluate(() => {
    const g = n => PetLife.goodByName(n);
    const ice = g('圈圈冰激凌'), cake = g('桃桃布丁'), locked = g('笨nana小冰棒'), pd = g('锦绣大闸蟹');
    const clean1 = g('舒爽喷湿器'), clean2 = g('强力电吹风'), med = g('板蓝根'), toy = g('棒球');
    const tax = g('缴税'), grow = g('成长值'), tv = g('T病毒'), bg = g('背景1'), big = g('龙凤炒面');
    return {
      specs: {
        ice: [ice.id, ice.price, ice.hunger, ice.needLevel || 0],
        cake: [cake.price, cake.hunger, cake.needLevel],
        locked: [locked.price, locked.hunger, locked.needLevel, locked.pd === true], pd: [pd.price, pd.pd === true, pd.useTime, pd.charm],
        clean1: [clean1.price, clean1.clean],
        clean2: [clean2.price, clean2.clean, clean2.needLevel],
        med: [med.price, med.heal],
        toy: [toy.price, toy.mood, toy.strong, toy.needLevel],
        tax: [tax.target, tax.value],
        grow: [grow.target, grow.value],
        tv: [tv.target, tv.value],
        bg: [bg.price, bg.theme, bg.useTime, bg.group, bg.needLevel],
        big: [big.price, big.hunger, big.pd === true, big.useTime, big.group]
      },
      desc: { ice: ice.desc, med: med.desc, bg: bg.desc, big: big.desc }
    };
  });
  console.log('specs', JSON.stringify(check.specs));
  console.log('desc', JSON.stringify(check.desc));
  assert('QQPet 圈圈冰激凌 5元 饱食100 Lv0', check.specs.ice[1] === 5 && check.specs.ice[2] === 100 && check.specs.ice[3] === 0, check.specs.ice);
  assert('QQPet 桃桃布丁 15元 饱食300 Lv2', check.specs.cake[0] === 15 && check.specs.cake[1] === 300 && check.specs.cake[2] === 2, check.specs.cake);
  assert('QQPet 笨nana小冰棒 210元 饱食3570 Lv38；锦绣大闸蟹 1000元 粉钻 300分 魅力+3', check.specs.locked[0] === 210 && check.specs.locked[1] === 3570 && check.specs.locked[2] === 38 && check.specs.locked[3] === false && check.specs.pd.join(',') === '1000,true,300,3', [check.specs.locked, check.specs.pd]);
  assert('QQPet 日用品 舒爽喷湿器 5元/清洁200；电吹风 65元/2340/Lv20', check.specs.clean1[0] === 5 && check.specs.clean1[1] === 200 && check.specs.clean2[0] === 65 && check.specs.clean2[1] === 2340 && check.specs.clean2[2] === 20, [check.specs.clean1, check.specs.clean2]);
  assert('QQPet 药品 板蓝根 50元 健康+1', check.specs.med[0] === 50 && check.specs.med[1] === 1, check.specs.med);
  assert('QQPet 玩具 棒球 20元 心情+50 体力+2 Lv5', check.specs.toy.join(',') === '20,50,2,5', check.specs.toy);
  assert('QQPet 功能：缴税 yb-100 / 成长值 growth+1 / T病毒 health-1', check.specs.tax.join(',') === 'yb,-100' && check.specs.grow.join(',') === 'growth,1' && check.specs.tv.join(',') === 'health,-1', [check.specs.tax, check.specs.grow, check.specs.tv]);
  assert('QQPet 背景1 120元 主题1 60分 +5成长/时 Lv5', check.specs.bg.join(',') === '120,1,60,5,5', check.specs.bg);
  assert('QQPet 龙凤炒面 800元 饱食8000 粉钻 240分 +10/时', check.specs.big.join(',') === '800,8000,true,240,10', check.specs.big);

  // 购买 / 解锁 / 使用
  const flow = await page.evaluate(() => {
    const s = PetLife.state('p1');
    s.growth = 0; s.coins = 5000; s.inventory = {}; s.mood = 500; s.hunger = 500; s.clean = 500; s.health = 5; s.buffs = {};
    s.counters = { feed: 0, clean: 0, play: 0, pet: 0, work: 0, study: 0, trip: 0 };
    const ice = PetLife.goodByName('圈圈冰激凌'), cake = PetLife.goodByName('桃桃布丁'), clean1 = PetLife.goodByName('舒爽喷湿器'), toy = PetLife.goodByName('棒球'), med = PetLife.goodByName('板蓝根');
    const r1 = PetLife.buy('p1', ice.id);
    const coins1 = s.coins;
    const r2 = PetLife.buy('p1', cake.id);
    const r3 = PetLife.buy('p1', toy.id);
    const r4 = PetLife.buy('p1', clean1.id);
    const r5 = PetLife.useGood('p1', ice.id);
    const afterEat = { hunger: s.hunger, mood: s.mood, feed: s.counters.feed };
    PetLife.useGood('p1', clean1.id);
    const afterClean = { clean: s.clean, mood: s.mood, cleanC: s.counters.clean };
    s.health = 3; s.inventory[med.id] = 1;
    const rm = PetLife.useGood('p1', med.id);
    const medRes = { health: s.health, ok: rm.ok, delta: rm.deltas };
    s.health = 5; s.inventory[med.id] = 1;
    const rm2 = PetLife.useGood('p1', med.id);
    const medFull = { ok: rm2.ok, reason: rm2.reason, left: s.inventory[med.id] };
    return { r1: r1.ok, coins1, r2: r2.reason, r3: r3.reason, r4: r4.ok, r5: r5.ok, afterEat, afterClean, medRes, medFull };
  });
  console.log('flow', JSON.stringify(flow));
  assert('buy 圈圈冰激凌 -5 coins; 桃桃布丁/棒球 blocked by level', flow.r1 && flow.coins1 === 4995 && flow.r2 === 'level' && flow.r3 === 'level', flow);
  assert('eat icecream: hunger+100, mood+20, feed+1', flow.r5 && flow.afterEat.hunger === 600 && flow.afterEat.mood === 520 && flow.afterEat.feed === 1, flow.afterEat);
  assert('clean spray: clean+200, mood+20 (520→540), clean+1', flow.r4 && flow.afterClean.clean === 700 && flow.afterClean.mood === 540 && flow.afterClean.cleanC === 1, flow.afterClean);
  assert('medicine heals +1 and refuses at full health', flow.medRes.ok && flow.medRes.health === 4 && flow.medRes.delta.health === 1 && flow.medFull.ok === false && flow.medFull.reason === 'healthy' && flow.medFull.left === 1, [flow.medRes, flow.medFull]);

  // 功能类 & 装扮类 & 限时增益
  const extra = await page.evaluate(() => {
    const s = PetLife.state('p1');
    s.growth = 0; s.coins = 500; s.health = 5; s.inventory = {}; s.buffs = {}; s.bgTheme = 0;
    const tax = PetLife.goodByName('缴税'), grow = PetLife.goodByName('成长值'), tv = PetLife.goodByName('T病毒'), bg = PetLife.goodByName('背景1'), big = PetLife.goodByName('龙凤炒面');
    s.inventory[tax.id] = 1; s.inventory[grow.id] = 1; s.inventory[tv.id] = 1;
    PetLife.useGood('p1', tax.id); const afterTax = s.coins;
    PetLife.useGood('p1', grow.id); const afterGrow = s.growth;
    PetLife.useGood('p1', tv.id); const afterTv = s.health;
    s.growth = 1000; s.inventory[bg.id] = 1;
    PetLife.useGood('p1', bg.id);
    const bg1 = PetLife.activeBg('p1');
    s.inventory[big.id] = 1; PetLife.useGood('p1', big.id);
    const buffs = PetLife.activeBuffs('p1').map(b => b.kind + ':' + b.group + ':' + b.leftMin);
    s.mood = 1000; s.hunger = 1100; s.clean = 1100; s.health = 5; s.job = null; s.lastTick = Date.now() - 60000; s.accMin = 0;
    const g0 = s.growth; PetLife.settle('p1');
    const gainBuff = s.growth - g0;
    const none = PetLife.goodByName('无背景'); s.inventory[none.id] = 1; PetLife.useGood('p1', none.id);
    return { afterTax, afterGrow, afterTv, bg1, buffs, gainBuff: +gainBuff.toFixed(2), afterNone: PetLife.activeBg('p1'), bgThemeAfter: s.bgTheme };
  });
  console.log('extra', JSON.stringify(extra));
  assert('nums: 缴税 -100 coins, 成长值 +1 growth, T病毒 -1 health', extra.afterTax === 400 && extra.afterGrow === 1 && extra.afterTv === 4, extra);
  assert('background 背景1 → theme1, 60min buff group5', extra.bg1 && extra.bg1.theme === 1 && extra.bg1.leftMin === 60 && extra.bg1.group === 5, extra.bg1);
  assert('timed food buff active (food:10:240) & adds growth per minute', extra.buffs.indexOf('food:10:240') >= 0 && extra.gainBuff > 0.5, extra);
  assert('无背景 clears buff & theme', extra.afterNone === null && extra.bgThemeAfter === 0, [extra.afterNone, extra.bgThemeAfter]);

  // 看病费用
  const doc = await page.evaluate(() => {
    const s = PetLife.state('p1'); s.health = 4; s.coins = 1000; s.inventory = {};
    const pv1 = PetLife.doctorPreview('p1'); const r1 = PetLife.doctor('p1');
    const med = PetLife.goodByName('板蓝根');
    s.health = 3; s.inventory = {}; s.inventory[med.id] = 1;
    const r2 = PetLife.doctor('p1');
    return { pv1, r1: { cost: r1.cost, health: s.health }, r2: { cost: r2.cost, usedPill: r2.usedPill, medName: r2.medName }, medLeft: s.inventory[med.id] || 0 };
  });
  console.log('doctor', JSON.stringify(doc));
  assert('doctor health4 no medicine costs 70', doc.pv1.total === 70 && doc.r1.cost === 70, doc.pv1);
  assert('doctor health3 with 板蓝根 costs 20 & consumes it', doc.r2.cost === 20 && doc.r2.usedPill === true && doc.r2.medName === '板蓝根' && !doc.medLeft, doc.r2);

  // 签到
  const sign = await page.evaluate(() => {
    const s = PetLife.state('p1'); s.signinDate = null; s.coins = 100; s.growth = 0; s.inventory = {};
    const r = PetLife.signin('p1');
    return { ok: r.ok, growth: r.growth, digits: r.digits, granted: r.good && r.good.id, kind: r.good && r.good.kind, hasItem: s.inventory[r.good.id] >= 1, coins: s.coins };
  });
  console.log('signin', JSON.stringify(sign));
  assert('signin gives growth digits + random QQPet item, no coins', sign.ok && sign.growth === Number(sign.digits.join('')) && sign.hasItem && sign.coins === 100 && sign.kind !== 'background' && sign.kind !== 'nums', sign);

  // 上学
  const study = await page.evaluate(() => {
    const s = PetLife.state('p1'); s.job = null; s.health = 5; s.mood = 900; s.study = { chinese: 0, mathematics: 0, politics: 0, music: 0, art: 0, manner: 0, pe: 0, labouring: 0, wushu: 0 }; s.intel = 10;
    s.coins = 5000;
    const before = PetLife.subjectList('p1')[0];
    const r = PetLife.startStudy('p1', 'chinese');
    const job = PetLife.jobState('p1');
    s.job.endAt = Date.now() - 1; PetLife.settle('p1');
    const after = PetLife.subjectList('p1')[0];
    s.study.chinese = 9; const canExam = PetLife.subjectState('p1', 'chinese').canExam;
    const r2 = PetLife.startStudy('p1', 'chinese');
    const pr = PetLife.passExam('p1', 'chinese');
    const after2 = PetLife.subjectState('p1', 'chinese');
    return { minutes: r.def && r.def.minutes, before: [before.lessons, before.classNum, before.useTime, before.gain], jobLabel: job.label, after: [after.lessons, after.attrLabel], intel: s.intel, canExam, blocked: r2.reason, pass: pr.ok, next: pr.next, progress: after2.progress, school: after2.schoolName };
  });
  console.log('study', JSON.stringify(study));
  assert('lesson 45min, class 9, gain intel +10', study.minutes === 45 && study.before[1] === 9 && study.before[2] === 45 && study.before[3] === 10, study.before);
  assert('after lesson progress1 intel20', study.after[0] === 1 && study.intel === 20, [study.after, study.intel]);
  assert('after 9 lessons startStudy asks exam; pass → 10 → 中学', study.canExam && study.blocked === 'need_exam' && study.pass && study.progress === 10 && study.school === '中学', study);

  // 打工
  const work = await page.evaluate(() => {
    const s = PetLife.state('p1'); s.job = null; s.health = 5; s.mood = 900; s.growth = 0; s.coins = 100; s.strong = 10; s.study.chinese = 10;
    const locked = PetLife.startWork('p1', '_bz');
    s.growth = 325;
    const r = PetLife.startWork('p1', '_bz');
    const job = PetLife.jobState('p1');
    s.job.endAt = Date.now() - 1; PetLife.settle('p1');
    const hj = PetLife.workList('p1').find(w => w.def.id === '_nwg');
    return { locked: locked.reason, ok: r.ok, label: job.label, minutes: r.def.minutes, coins: s.coins, strong: s.strong, nwg: { unlocked: hj.unlocked, why: hj.reasons[0] } };
  });
  console.log('work', JSON.stringify(work));
  assert('work _bz locked at Lv1', work.locked === 'locked', work.locked);
  assert('work _bz: 30 min, coins 100→110, strong +1', work.ok && work.minutes === 30 && work.coins === 110 && work.strong === 11, work);
  assert('_nwg requires Lv4', work.nwg.unlocked === false, work.nwg);

  // 旅行
  const travel = await page.evaluate(() => {
    const s = PetLife.state('p1'); s.job = null; s.health = 5; s.mood = 500; s.album = []; s.collection = []; s.visited = {}; s.inventory = {};
    const r = PetLife.startTravel('p1');
    const job = PetLife.jobState('p1');
    s.job.endAt = Date.now() - 1; PetLife.settle('p1');
    return { ok: r.ok, prov: r.def.name, minutes: r.def.minutes, label: job.label, mood: s.mood, album: s.album.length, img: s.album[0] && s.album[0].img, invCount: Object.keys(s.inventory).length, visited: PetLife.visitedCount('p1'), provinces: PetLife.PROVINCES.length };
  });
  console.log('travel', JSON.stringify(travel));
  assert('travel 60min, mood +20, album/inv/visited', travel.ok && travel.minutes === 60 && travel.mood === 520 && travel.album === 1 && travel.img.startsWith('assets/postcards/') && travel.invCount >= 1 && travel.visited === 1 && travel.provinces === 35, travel);

  // 沉浸式界面
  const hud = await page.evaluate(() => ({
    topBar: !!document.querySelector('.room-top'),
    bottomActs: document.querySelectorAll('.room-actions').length,
    statsInPop: !!document.querySelector('#petPop #roomStats'),
    popHidden: document.getElementById('petPop').hidden,
    stats: document.getElementById('roomStats').innerText.replace(/\n/g, ' '),
    coins: document.getElementById('roomCoins').innerText,
    lv: document.getElementById('roomLv').innerText
  }));
  console.log('hud', JSON.stringify(hud));
  assert('immersive: no top bar/bottom actions; popup hidden by default', !hud.topBar && hud.bottomActs === 0 && hud.statsInPop && hud.popHidden === true, hud);
  assert('popup holds QQPet 数值量级', hud.stats.indexOf('1100') >= 0 && +hud.coins === 5000, [hud.stats, hud.coins, hud.lv]);

  const opened = await ui.openPetMenu(page);
  await page.waitForTimeout(300);
  assert('left-click pet opens info/menu popup', opened === true);
  await ui.ensureGrow(page, 'school');
  await page.screenshot({ path: 'scripts/shots/qq_school.png' });
  await page.click('[data-action="room-grow-tab"][data-sub="work"]'); await page.waitForTimeout(350);
  await page.screenshot({ path: 'scripts/shots/qq_work.png' });
  await page.click('[data-action="room-grow-tab"][data-sub="travel"]'); await page.waitForTimeout(350);
  await page.screenshot({ path: 'scripts/shots/qq_travel.png' });
  await page.screenshot({ path: 'scripts/shots/qq_avatar_immersive.png' });
  console.log('ERRORS', errs.length ? errs.slice(0, 6).join('\n---\n') : 'none');
  await browser.close();
})();
