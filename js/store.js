/* 数据层：localStorage 持久化 + 计算 + CRUD */
window.Store = (function () {
  const mode=new URLSearchParams(location.search).get('preview')
  const preview=window.householdPreview=(mode??localStorage.getItem('maoqiu_mode20'))!=='0'
  if(mode==='0'||mode==='1')localStorage.setItem('maoqiu_mode20',mode)
  var KEY = preview?'maoqiu_household21':'maoqiu_diary_v1';
  var state = null, previous;
  const tables=['weights','moods','cares','meals','reminders','records','notes'];
  function prepare(s){
    // Both storage formats used version 2. Keep checkins untouched as the original archive.
    for(const key of tables)s[key]??=[];
    if(Array.isArray(s.checkins)&&!s.checkinsImported){
      const labels={feed:'喂食',water:'饮水',groom:'梳毛护理',med:'用药'};
      const existing=new Set(tables.flatMap(k=>s[k].map(r=>r.petId+'|'+r.id)));
      for(const c of s.checkins){
        if(!c?.date||!c.petId||!c.id)continue;
        const original=String(c.id).replace(/^ck_/,'');
        if([original,c.id].some(id=>existing.has(c.petId+'|'+id)))continue;
        const row={id:c.id,petId:c.petId,date:c.date,created:Number(c.ts)||0,source:c.source||(c.src==='legacy'&&/^[wmc]\d{1,2}$/.test(original)&&/^p[12]$/.test(c.petId)?'demo':'legacy')};
        if(c.itemId==='weight'){
          if(Number.isFinite(+c.value)&&+c.value>0)s.weights.push({...row,weight:+c.value,note:c.note||''});
        }else if(c.itemId==='mood'){
          if(c.option)s.moods.push({...row,mood:c.option,note:c.note||''});
        }else{
          const custom=s.customCheckinItems?.find(x=>x.id===c.itemId);
          s.cares.push({...row,type:['feed','med'].includes(c.itemId)?c.itemId:'care',
            item:custom?.name||labels[c.itemId]||'护理',productId:c.productId,
            detail:[c.option,c.value!=null?String(c.value)+(custom?.unit||''):'',c.note].filter(Boolean).join(' · ')});
        }
        existing.add(c.petId+'|'+c.id);
      }
      s.checkinsImported=true;
    }
    s.version=2;
    for(const k of tables) for(const r of s[k]||[]){
      r.source??=/^(?:hr|[wmcfr])\d{1,2}$/.test(r.id)&&/^p[12]$/.test(r.petId)?'demo':'legacy';
    }
    return s;
  }

  function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function today() { return Seed.fmtDate(new Date()); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) state = JSON.parse(raw);else state=null;
    } catch (e) { state = null; if(raw){UI.toast('本机档案无法读取，已停止写入');throw e;} }
    if(raw&&(!Array.isArray(state?.pets)||!state.pets.length)){UI.toast('档案格式异常，已停止写入');throw Error('Invalid archive')}
    if (!state || !state.pets || !state.pets.length) {
      state=Seed.defaultState();
      if(preview)populateHousehold(state)
      else if(!raw){
        state.pets=[{id:uid('pet'),name:'毛球',species:'cat',breed:'',birthday:'',gender:'unknown',neutered:null,color:'',weightGoal:'maintain',targetWeight:0,activity:'normal',skinIssue:null,gutSensitive:null,allergies:[],avatarType:'cat_orange',createdAt:today(),placeholder:true}];
        state.activePetId=state.pets[0].id;
        for(const k of tables)state[k]=[];
      }
    }
    prepare(state);
    previous=raw||null;
    if (!state.carts) state.carts = [];
    if (!state.orders) state.orders = [];
    if (!state.chats) state.chats = {};
    if (!state.settings) state.settings = { aiEndpoint: '' };
    return state;
  }
  function save() {
    try {
      if(localStorage.getItem(KEY)!==previous) throw Error('其他窗口已更新记录，请刷新后再试');
      for(const k of tables)for(const r of state[k])if(!r.source){
        r.source='user'; r.author=state.settings.caregiver||'';r.created=Date.now();
      }
      const next=JSON.stringify(state);
      localStorage.setItem(KEY,next);previous=next;
    }catch(e){
      load(); UI.toast(e.message.startsWith('其他')?e.message:'保存失败，请检查本机存储空间','warn'); throw e;
    }
  }

  function restore(data){state=prepare(data);save()}
  function getState() { return state; }

  /* ---------- 宠物 ---------- */
  function activePet() {
    var p = state.pets.find(function (x) { return x.id === state.activePetId; });
    return p || state.pets[0];
  }
  function setActivePet(id) { state.activePetId = id; save(); }
  function petById(id) {
    return state.pets.find(function (x) { return x.id === id; }) || state.pets[0];
  }
  function productById(id) { return Seed.PRODUCTS.find(function (p) { return p.id === id; }); }

  function addPet(data) {
    var pet = Object.assign({
      id: uid('pet'), name: '新宠物', species: 'cat', breed: '', birthday: today(),
      gender: 'female', neutered: false, color: '', weightGoal: 'maintain',
      targetWeight: 4, activity: 'normal', skinIssue: false, gutSensitive: false,
      allergies: [], avatarType: 'cat_orange', createdAt: today()
    }, data);
    state.pets.push(pet);
    state.activePetId = pet.id;
    save();
    return pet;
  }
  function updatePet(id, patch) {
    var p = petById(id);
    if (!p) return;
    Object.assign(p, patch);delete p.placeholder;
    save();
  }
  function deletePet(id) {
    if (state.pets.length <= 1) return false;
    state.pets = state.pets.filter(function (p) { return p.id !== id; });
    tables.forEach(function (k) {
      state[k] = state[k].filter(function (r) { return r.petId !== id; });
    });
    if(state.petRoom)delete state.petRoom[id];
    if (state.chats) delete state.chats[id];
    if (state.activePetId === id) state.activePetId = state.pets[0].id;
    save();
    return true;
  }

  function petAgeMonths(pet) {
    if (!pet.birthday) return pet.ageYears!=null&&pet.ageYears!==''?Math.round(Number(pet.ageYears)*12):null;
    var b = new Date(pet.birthday + 'T00:00:00');
    var n = new Date();
    var m = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
    if (n.getDate() < b.getDate()) m -= 1;
    return Math.max(1, m);
  }
  function ageLabel(pet) {
    if(!pet.birthday)return petAgeMonths(pet)==null?'年龄未记录':'约 '+pet.ageYears+' 岁';
    var m = petAgeMonths(pet);
    if (m < 12) return m + ' 个月';
    var y = Math.floor(m / 12), r = m % 12;
    return r ? (y + ' 岁 ' + r + ' 个月') : (y + ' 岁');
  }

  /* ---------- 体重 ---------- */
  function weightSeries(petId) {
    return state.weights.filter(function (w) { return w.petId === petId; })
      .slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  function latestWeight(petId) {
    var s = weightSeries(petId);
    return s.length ? s[s.length - 1] : null;
  }
  function addWeight(petId, rec) {
    var item = { id: uid('w'), petId: petId, date: rec.date || today(), weight: Number(rec.weight), note: rec.note || '' };
    // 同一天同体重重复提交则覆盖
    state.weights = state.weights.filter(function (w) {
      return !(w.petId === petId && w.date === item.date);
    });
    state.weights.push(item);
    save();
    return item;
  }
  function deleteWeight(id) {
    state.weights = state.weights.filter(function (w) { return w.id !== id; });
    save();
  }
  function weightTrend(petId) {
    var pet = petById(petId);
    var s = weightSeries(petId);
    if (!s.length) return null;
    var latest = s[s.length - 1];
    var target = Number(pet.targetWeight) || null;
    function pickBefore(days) {
      var cutoff = Seed.daysAgo(days);
      var cand = s.filter(function (w) { return w.date >= cutoff && w.date < latest.date && w.source===latest.source; });
      return cand[0] || null;
    }
    var p7 = pickBefore(7), p30 = pickBefore(30);
    var ch30 = p30 ? +(latest.weight - p30.weight).toFixed(2) : null;
    var pct30 = p30 ? +(ch30 / p30.weight * 100).toFixed(1) : null;
    var diff = target ? +(latest.weight - target).toFixed(2) : null;
    var lines = [];
    if (ch30 != null) {
      var dir = ch30 < 0 ? '下降' : ch30 > 0 ? '上升' : '持平';
      var txt = '近 30 天体重' + (ch30 === 0 ? '基本持平' : (dir + ' ' + Math.abs(ch30).toFixed(2) + ' kg（' + pct30 + '%）'));
      lines.push(txt+'（'+p30.date+' 至 '+latest.date+'）');
    }
    return { latest: latest, p7: p7, p30: p30, ch30: ch30, pct30: pct30, diff: diff, lines: lines };
  }

  /* ---------- 心情 ---------- */
  function moodsOf(petId) {
    return state.moods.filter(function (m) { return m.petId === petId; })
      .slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  function moodByKey(k) { return Seed.MOODS.find(function (m) { return m.key === k; }) || Seed.MOODS[1]; }
  function todayMood(petId) {
    var t = today();
    return state.moods.find(function (m) { return m.petId === petId && m.date === t; }) || null;
  }
  function saveMood(petId, date, mood, note) {
    var found = state.moods.find(function (m) { return m.petId === petId && m.date === date; });
    if (found) { delete found.source;found.mood = mood; found.note = note || ''; }
    else state.moods.push({ id: uid('m'), petId: petId, date: date, mood: mood, note: note || '' });
    save();
  }
  function deleteMood(id) { state.moods = state.moods.filter(function (m) { return m.id !== id; }); save(); }

  /* ---------- 日常记录 ---------- */
  function caresOf(petId) {
    return state.cares.filter(function (c) { return c.petId === petId; })
      .slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
  function addCare(petId, rec) {
    var item = { id: uid('c'), petId: petId, date: rec.date || today(), type: rec.type || 'care', item: rec.item || '', detail: rec.detail || '' };
    state.cares.push(item); save(); return item;
  }
  function deleteCare(id) { state.cares = state.cares.filter(function (c) { return c.id !== id; }); save(); }

  /* ---------- 食谱执行反馈 ---------- */
  function addMeal(petId, rec) {
    state.meals.push({
      id: uid('f'), petId: petId, date: rec.date || today(), appetite: rec.appetite || null,
      stool: rec.stool || null, vomit: rec.vomit ?? null, note: rec.note || ''
    });
    save();
  }
  function deleteMeal(id) { state.meals = state.meals.filter(function (m) { return m.id !== id; }); save(); }
  function mealsOf(petId) {
    return state.meals.filter(function (m) { return m.petId === petId; })
      .slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function recentMealIssues(petId) {
    var cutoff = Seed.daysAgo(6);
    var list = state.meals.filter(function (m) { return m.petId === petId && m.date >= cutoff && m.date<=today() && m.source!=='demo'; });
    var issues = 0, soft = 0, vomit = 0, lowAppetite = 0;
    list.forEach(function (m) {
      if (m.stool === 'soft' || m.stool === 'loose') { issues++; soft++; }
      if (m.vomit) { issues++; vomit++; }
      if (m.appetite === 'little' || m.appetite === 'half') lowAppetite++;
    });
    return { issues: issues, soft: soft, vomit: vomit, lowAppetite: lowAppetite, total: list.length, list: list };
  }

  /* ---------- 当日饮食 ---------- */
  function todayFeeds(petId) {
    var t = today();
    return state.cares.filter(function (c) { return c.petId === petId && c.date === t && c.type === 'feed'; });
  }

  /* ---------- 提醒 ---------- */
  function remindersOf(petId,all=false) {
    if(!all&&petById(petId).memorial)return [];
    return state.reminders.filter(function (r) { return r.petId === petId && !r.done && (all||r.priority!=="quiet"); })
      .slice().sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
  }
  function reminderStatus(r) {
    var t = today();
    if (r.dueDate < t) return { key: 'overdue', label: '待确认 · ' + r.dueDate.slice(5) };
    if (r.dueDate === t) return { key: 'today', label: '今天' };
    var dd = dayDiff(t, r.dueDate);
    if (dd <= (r.priority==='early'?14:7)) return { key: 'soon', label: dd + ' 天后' };
    return { key: 'ok', label: dd + ' 天后' };
  }
  function dayDiff(a, b) {
    var da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00');
    return Math.round((db - da) / 86400000);
  }
  function addReminder(petId, rec) {
    state.reminders.push({ id: uid('r'), petId: petId, type: rec.type || 'other', title: rec.title || '', dueDate: rec.dueDate, priority:rec.priority||'normal', done: false });
    save();
  }
  function toggleReminder(id) {
    var r = state.reminders.find(function (x) { return x.id === id; });
    if (!r) return;
    r.done = !r.done;
    if(r.done&&r.source!=='demo')delete r.source;
    r.doneAt = r.done ? today() : null;
    save();
  }
  function deleteReminder(id) { state.reminders = state.reminders.filter(function (r) { return r.id !== id; }); save(); }
  function upcoming(petId){
    return remindersOf(petId).find(r=>dayDiff(today(),r.dueDate)<=(r.priority==='early'?14:7))||null;
  }
  function pendingReminderCount(petId) {
    return remindersOf(petId).filter(function (r) { return dayDiff(today(), r.dueDate) <= (r.priority==="early"?14:7); }).length;
  }

  /* ---------- 健康台账 ---------- */
  function recordsOf(petId) {
    return state.records.filter(function (r) { return r.petId === petId; })
      .slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function addRecord(petId, rec) {
    state.records.push({
      id: uid('hr'), petId: petId, date: rec.date || today(), type: rec.type || 'visit',
      title: rec.title || '', content: rec.content || '', images: rec.images || []
    });
    save();
  }
  function deleteRecord(id) { state.records = state.records.filter(function (r) { return r.id !== id; }); save(); }

  /* ---------- 购物车 / 订单 ---------- */
  function cartAdd(productId, qty) {
    qty = qty || 1;
    var c = state.carts.find(function (x) { return x.productId === productId; });
    if (c) c.qty += qty; else state.carts.push({ productId: productId, qty: qty });
    save();
  }
  function cartSetQty(productId, qty) {
    var c = state.carts.find(function (x) { return x.productId === productId; });
    if (!c) return;
    if (qty <= 0) state.carts = state.carts.filter(function (x) { return x.productId !== productId; });
    else c.qty = qty;
    save();
  }
  function cartRemove(productId) { state.carts = state.carts.filter(function (x) { return x.productId !== productId; }); save(); }
  function cartCount() { return state.carts.reduce(function (a, c) { return a + c.qty; }, 0); }
  function cartItems() {
    return state.carts.map(function (c) {
      var p = productById(c.productId);
      return p ? { product: p, qty: c.qty, subtotal: p.price * c.qty } : null;
    }).filter(Boolean);
  }
  function cartTotal() { return cartItems().reduce(function (a, x) { return a + x.subtotal; }, 0); }
  function checkout() {
    var items = cartItems();
    if (!items.length) return null;
    var order = {
      petId:activePet().id, id: 'ORD' + Date.now().toString().slice(-8), date: today(),
      items: items.map(function (x) { return { productId: x.product.id, name: x.product.name, price: x.product.price, qty: x.qty, image: x.product.image }; }),
      total: cartTotal(), status: '模拟下单成功（未接支付）'
    };
    state.orders.unshift(order);
    state.carts = [];
    save();
    return order;
  }

  /* ---------- AI 会话 ---------- */
  function chatOf(petId) {
    if (!state.chats[petId]) state.chats[petId] = [];
    return state.chats[petId];
  }
  function pushChat(petId, role, content) {
    chatOf(petId).push({ role: role, content: content, ts: Date.now() });
    save();
  }
  function clearChat(petId) { state.chats[petId] = []; save(); }

  return {
    esc: esc, uid: uid, today: today,
    tables, restore, upcoming, load: load, save: save, getState: getState,
    activePet: activePet, setActivePet: setActivePet, petById: petById, productById: productById,
    addPet: addPet, updatePet: updatePet, deletePet: deletePet,
    petAgeMonths: petAgeMonths, ageLabel: ageLabel,
    weightSeries: weightSeries, latestWeight: latestWeight, addWeight: addWeight, deleteWeight: deleteWeight, weightTrend: weightTrend,
    moodsOf: moodsOf, moodByKey: moodByKey, todayMood: todayMood, saveMood: saveMood, deleteMood: deleteMood,
    caresOf: caresOf, addCare: addCare, deleteCare: deleteCare,
    addMeal: addMeal, deleteMeal: deleteMeal, mealsOf: mealsOf, recentMealIssues: recentMealIssues,
    todayFeeds: todayFeeds,
    remindersOf: remindersOf, reminderStatus: reminderStatus, dayDiff: dayDiff,
    addReminder: addReminder, toggleReminder: toggleReminder, deleteReminder: deleteReminder, pendingReminderCount: pendingReminderCount,
    recordsOf: recordsOf, addRecord: addRecord, deleteRecord: deleteRecord,
    cartAdd: cartAdd, cartSetQty: cartSetQty, cartRemove: cartRemove, cartCount: cartCount,
    cartItems: cartItems, cartTotal: cartTotal, checkout: checkout,
    chatOf: chatOf, pushChat: pushChat, clearChat: clearChat
  };
})();
