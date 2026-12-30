const { chromium } = require('playwright');
const ui = require('./room_ui');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if (m.type() === 'error' && !/CSP|Content Security|Refused to connect|ERR_FILE_NOT_FOUND/.test(m.text())) errors.push('CONSOLE: ' + m.text()); });
  const shot = n => page.screenshot({ path: 'scripts/shots/' + n + '.png' });
  const dbg = () => page.evaluate(() => AvatarRoom.debug());
  const setEnv = (h, w) => page.evaluate(([h, w]) => { RoomEnv.setHour(h); RoomEnv.setWeatherMode(w); }, [h, w]);

  /* 通过「点击宠物 → 弹层动作按钮」触发照顾动作；若宠物刚好在自主行为里则重试 */
  async function actFromMenu(act, kind) {
    for (let attempt = 0; attempt < 6; attempt++) {
      for (let i = 0; i < 60; i++) {
        const d = await dbg();
        if (!d.busy) break;
        await page.waitForTimeout(180);
      }
      const opened = await ui.openPetMenu(page);
      if (!opened) { await page.waitForTimeout(200); continue; }
      await page.click('#petPop [data-action="room-act"][data-act="' + act + '"]');
      await page.waitForTimeout(260);
      const d = await dbg();
      if (d.actKind === kind) return true;
      await page.waitForTimeout(300);
    }
    return false;
  }

  await page.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html#/avatar');
  await page.waitForTimeout(1600);

  // ---- 环境四态截图（沉浸式：没有任何常驻 HUD） ----
  await setEnv(11, 'clear'); await page.waitForTimeout(900); await shot('v3_env_day');
  await setEnv(17.6, 'rain'); await page.waitForTimeout(900); await shot('v3_env_rain');
  await setEnv(22.5, 'snow'); await page.waitForTimeout(900); await shot('v3_env_snow');
  await setEnv(21.5, 'thunder'); await page.waitForTimeout(1500); await shot('v3_env_thunder');
  await setEnv(10.5, 'clear'); await page.waitForTimeout(700);
  console.log('env after set', JSON.stringify((await dbg()).env));

  // ---- 点墙面：不越界 ----
  await page.mouse.click(700, 130);
  await page.waitForTimeout(2200);
  const dWall = await dbg();
  console.log('wall click -> pet at', Math.round(dWall.x), Math.round(dWall.y), '(floor yTop=456)');

  // ---- 喂食 / 洗澡 / 玩耍动画（弹层按钮触发） ----
  await page.evaluate(() => {
    const s = PetLife.state('p1'); s.inventory = {}; s.buffs = {};
    const set = (name, n) => { const g = PetLife.goodByName(name); s.inventory[g.id] = n; };
    set('圈圈冰激凌', 3); set('舒爽喷湿器', 2); set('棒球', 2);
    s.hunger = 400; s.clean = 500; s.mood = 600; s.health = 5; s.job = null;
  });
  const h0 = await page.evaluate(() => PetLife.state('p1').hunger);
  const okFeed = await actFromMenu('feed', 'feed');
  let sawEat = false, feedShot = false;
  for (let i = 0; i < 34; i++) {
    await page.waitForTimeout(230);
    const d = await dbg();
    if (d.mods.eat) { sawEat = true; if (!feedShot) { feedShot = true; await shot('v3_feed'); } }
    if (!d.busy && i > 8) break;
  }
  console.log('feed act', okFeed, 'sawEat', sawEat, 'hunger', h0, '->', Math.round(await page.evaluate(() => PetLife.state('p1').hunger)));

  const okBath = await actFromMenu('clean', 'bath');
  let sawShake = false, bathShot = false;
  for (let i = 0; i < 36; i++) {
    await page.waitForTimeout(230);
    const d = await dbg();
    if (d.mods.shake) { sawShake = true; if (!bathShot) { bathShot = true; await shot('v3_bath'); } }
    if (!d.busy && i > 8) break;
  }
  console.log('bath act', okBath, 'sawShake', sawShake, 'clean', Math.round(await page.evaluate(() => PetLife.state('p1').clean)));

  const okPlay = await actFromMenu('play', 'play');
  let sawBall = false, playShot = false;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(230);
    const d = await dbg();
    if (d.ball) { sawBall = true; if (!playShot && i > 4) { playShot = true; await shot('v3_play'); } }
    if (!d.busy && i > 8) break;
  }
  console.log('play act', okPlay, 'sawBall', sawBall, 'mood', Math.round(await page.evaluate(() => PetLife.state('p1').mood)));

  // ---- 小卖部 / 背包 ----
  await ui.openDrawer(page, 'shop'); await page.waitForTimeout(300); await shot('v3_shop');
  const c0 = await page.evaluate(() => PetLife.state('p1').coins);
  const iceId = await page.evaluate(() => PetLife.goodByName('圈圈冰激凌').id);
  await page.click('[data-action="room-buy"][data-id="' + iceId + '"]'); await page.waitForTimeout(250);
  console.log('buy 圈圈冰激凌 coins', c0, '->', await page.evaluate(() => PetLife.state('p1').coins));
  await ui.openDrawer(page, 'bag'); await page.waitForTimeout(300); await shot('v3_bag');
  await ui.closeDrawer(page);

  // ---- 上学：上课 -> 知识 -> 考试 ----
  await ui.ensureGrow(page, 'school');
  await shot('v3_grow_school');
  await page.click('[data-action="room-course"][data-subject="chinese"]'); await page.waitForTimeout(600);
  console.log('job after course', JSON.stringify(await page.evaluate(() => { const j = PetLife.jobState('p1'); return j && { cat: j.cat, label: j.label }; })));
  await page.waitForTimeout(3900);
  const dAway = await dbg();
  console.log('away while studying', dAway.away);
  await shot('v3_away');
  await page.evaluate(() => { const s = PetLife.state('p1'); s.job.endAt = Date.now() - 500; });
  await page.waitForTimeout(2300);
  console.log('after class', JSON.stringify(await page.evaluate(() => { const s = PetLife.state('p1'); return { chinese: s.study.chinese, intel: s.intel, away: AvatarRoom.debug().away }; })));
  await page.evaluate(() => { const s = PetLife.state('p1'); s.study.chinese = 9; });
  await ui.ensureGrow(page, 'work');
  await ui.ensureGrow(page, 'school');
  await shot('v3_exam_ready');
  await page.click('[data-action="room-exam"][data-subject="chinese"]'); await page.waitForTimeout(400);
  for (let step = 0; step < 3; step++) {
    const d = await page.evaluate(() => {
      const title = document.querySelector('.exam-q').textContent;
      const q = window.QQ_EXAM['xx-chinese'].find(x => x.title === title);
      return { answer: q.answer, opts: Array.from(document.querySelectorAll('.exam-opt')).map(b => b.textContent) };
    });
    await page.click('.exam-opt[data-idx="' + d.opts.indexOf(d.answer) + '"]'); await page.waitForTimeout(120);
    await page.click('[data-action="exam-next"]'); await page.waitForTimeout(220);
  }
  await shot('v3_exam_done');
  console.log('after exam', JSON.stringify(await page.evaluate(() => { const s = PetLife.state('p1'); return { chinese: s.study.chinese }; })));
  await page.click('[data-action="exam-close"]').catch(() => {}); await page.waitForTimeout(200);

  // ---- 打工 ----
  await page.evaluate(() => { const s = PetLife.state('p1'); s.growth = 325; s.mood = 900; s.health = 5; });
  await ui.ensureGrow(page, 'work');
  await shot('v3_grow_work');
  await page.click('[data-action="room-work"][data-id="_bz"]'); await page.waitForTimeout(500);
  await page.evaluate(() => { const s = PetLife.state('p1'); s.job.endAt = Date.now() - 500; });
  await page.waitForTimeout(2500);
  console.log('after work coins', await page.evaluate(() => PetLife.state('p1').coins), 'counter', await page.evaluate(() => PetLife.state('p1').counters.work));

  // ---- 旅游 ----
  await page.evaluate(() => { const s = PetLife.state('p1'); s.mood = 900; s.health = 5; s.job = null; });
  await ui.ensureGrow(page, 'travel');
  await shot('v3_grow_travel');
  await page.click('[data-action="room-travel"]'); await page.waitForTimeout(4600);
  await ui.closeDrawer(page); await page.waitForTimeout(350);
  await shot('v3_away_suitcase');
  console.log('travel away', JSON.stringify(await page.evaluate(() => { const d = AvatarRoom.debug(); return { away: d.away, busy: d.busy }; })));
  await page.evaluate(() => { const s = PetLife.state('p1'); s.job.endAt = Date.now() - 500; });
  await page.waitForTimeout(2600);
  await ui.ensureGrow(page, 'travel');
  await page.waitForTimeout(350);
  await shot('v3_album');
  console.log('album', JSON.stringify(await page.evaluate(() => PetLife.album('p1').map(a => a.name + '/' + a.theme))));
  await ui.closeDrawer(page);

  // ---- 环境面板（从宠物弹层进入） ----
  await ui.openEnvPanel(page); await page.waitForTimeout(300); await shot('v3_env_panel');
  console.log('env panel place', await page.evaluate(() => document.getElementById('envPlace').textContent));
  await page.evaluate(() => { const el = document.getElementById('roomEnvTime'); el.value = '15.5'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('[data-action="room-env-weather"][data-mode="rain"]'); await page.waitForTimeout(300);
  console.log('manual via UI ->', JSON.stringify((await dbg()).env));
  await page.click('[data-action="room-env-now"]'); await page.click('[data-action="room-env-weather"][data-mode="auto"]'); await page.waitForTimeout(300);
  console.log('back to real ->', JSON.stringify((await dbg()).env));
  await page.click('[data-action="room-env-close"]'); await page.waitForTimeout(200);

  // ---- 手机竖屏 ----
  const mp = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const merrs = [];
  mp.on('pageerror', e => merrs.push(e.message));
  await mp.goto('file:///E:/ALL/from/2026-12-28-15-33-55/pet-app/index.html#/avatar');
  await mp.waitForTimeout(1700);
  await mp.evaluate(() => { RoomEnv.setHour(12); RoomEnv.setWeatherMode('clear'); });
  await mp.waitForTimeout(600);
  await mp.screenshot({ path: 'scripts/shots/v3_mobile.png' });
  const mOpen = await ui.openPetMenu(mp, 'tap');
  await mp.waitForTimeout(300);
  await mp.screenshot({ path: 'scripts/shots/v3_mobile_popup.png' });
  await mp.tap('#petPop [data-tab="grow"]');
  await mp.waitForTimeout(400);
  await mp.screenshot({ path: 'scripts/shots/v3_mobile_drawer.png' });
  console.log('mobile popup', mOpen, 'errs', merrs.length, 'env', JSON.stringify((await mp.evaluate(() => AvatarRoom.debug())).env));

  console.log('ERRORS', errors.length ? errors.slice(0, 8).join('\n---\n') : 'none');
  await browser.close();
})();
