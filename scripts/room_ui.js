/* 测试辅助：沉浸式房间里的菜单 / 抽屉操作（左键单击宠物才弹出面板） */
async function petPoint(page) {
  return page.evaluate(() => {
    const d = window.AvatarRoom.debug();
    return {
      x: d.x * d.s + d.ox,
      y: (d.y - 72 * d.scale) * d.s + d.oy,
      open: !document.getElementById('petPop').hidden,
      away: d.away
    };
  });
}

async function petMenuOpen(page) {
  return page.evaluate(() => {
    const p = document.getElementById('petPop');
    return !!(p && !p.hidden);
  });
}

async function closePetMenu(page) {
  if (!(await petMenuOpen(page))) return;
  for (let i = 0; i < 4; i++) {
    const pt = await petPoint(page);
    if (!pt.open) return;
    await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(260);
    if (!(await petMenuOpen(page))) return;
  }
}

/* 确保宠物信息/菜单面板打开（在房间时点宠物；出门时点「它出门了 · 打开菜单」） */
async function openPetMenu(page, touch) {
  if (await petMenuOpen(page)) return true;
  const away = await page.evaluate(() => {
    const b = document.getElementById('roomAwayMenu');
    return !!(b && !b.hidden);
  });
  if (away) {
    await page.click('#roomAwayMenu');
    await page.waitForTimeout(350);
    if (await petMenuOpen(page)) return true;
  }
  for (let i = 0; i < 10; i++) {
    const pt = await petPoint(page);
    if (pt.open) return true;
    if (touch === 'tap') await page.touchscreen.tap(pt.x, pt.y);
    else await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(300);
    if (await petMenuOpen(page)) return true;
    await page.waitForTimeout(160);
  }
  return false;
}

async function closeDrawer(page) {
  const open = await page.evaluate(() => {
    const d = document.getElementById('roomDrawer');
    return !!(d && !d.hidden);
  });
  if (open) {
    await page.click('[data-action="room-drawer-close"]');
    await page.waitForTimeout(220);
  }
}

/* 通过宠物菜单打开抽屉：tasks / shop / bag / grow */
async function openDrawer(page, tab) {
  await closeDrawer(page);
  const ok = await openPetMenu(page);
  if (!ok) throw new Error('pet menu did not open');
  await page.click('#petPop [data-action="room-drawer"][data-tab="' + tab + '"]');
  await page.waitForTimeout(360);
}

async function openEnvPanel(page) {
  await closeDrawer(page);
  const ok = await openPetMenu(page);
  if (!ok) throw new Error('pet menu did not open for env');
  await page.click('#roomEnvChip');
  await page.waitForTimeout(380);
}

/* 成长抽屉：切到 school / work / travel 子页 */
async function ensureGrow(page, sub) {
  const state = await page.evaluate(() => {
    const d = document.getElementById('roomDrawer');
    return {
      open: !!(d && !d.hidden),
      hasTabs: !!(d && d.querySelector('[data-action="room-grow-tab"]'))
    };
  });
  if (!state.open || !state.hasTabs) await openDrawer(page, 'grow');
  const btn = await page.$('[data-action="room-grow-tab"][data-sub="' + sub + '"]');
  if (btn) {
    const active = await page.evaluate(s => {
      const b = document.querySelector('[data-action="room-grow-tab"][data-sub="' + s + '"]');
      return !!(b && b.classList.contains('is-active'));
    }, sub);
    if (!active) { await btn.click(); await page.waitForTimeout(320); }
  }
}

module.exports = { petPoint, petMenuOpen, closePetMenu, openPetMenu, closeDrawer, openDrawer, openEnvPanel, ensureGrow };
