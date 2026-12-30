/* 页面：首页 / 档案 / 体重 / 心情 / 日常记录 */
window.Views = window.Views || {};
window.Actions = window.Actions || {};
window.Forms = window.Forms || {};

(function () {
  var V = window.Views, A = window.Actions, F = window.Forms;
  var esc = Store.esc, icon = UI.icon;

  /* ---------- 公共小件 ---------- */
  V.sprite = function (pet, state, size, cls) {
    return '<canvas class="diary-pet" role="img" aria-label="'+esc(pet.name)+'" width="420" height="420" data-companion="'+esc(pet.id)+'" style="width:'+size+'px;height:'+size+'px"></canvas>';
  };

  V.productImg = function (product, size) {
    return '<div class="product-img" style="width:' + (size || 56) + 'px;height:' + (size || 56) + 'px">' +
      '<img src="' + esc(product.image) + '" alt="" onerror="this.remove()"><span class="product-img-fallback">' + icon('box') + '</span></div>';
  };

  function statusChip(r) {
    var st = Store.reminderStatus(r);
    var map = { overdue: 'chip-danger', today: 'chip-warn', soon: 'chip-warn', ok: 'chip-neutral' };
    return '<span class="chip ' + map[st.key] + '">' + esc(st.label) + '</span>';
  }

  function moodChip(m) {
    var mood = Store.moodByKey(m);
    return '<span class="mood-chip">' + mood.emoji + ' ' + mood.label + '</span>';
  }


  /* ---------- 宠物档案 ---------- */
  V.profileInfo=function(pet){
    var h='';
    // 当前宠物详细档案
    h += '<section class="card profile-detail"><h1>'+esc(pet.name)+'</h1>';
    h += '<div class="card-head"><h3>' + icon('id') + esc(pet.name) + ' 的档案</h3><button class="btn btn-sm" data-action="open-pet-modal" data-id="' + pet.id + '">' + icon('edit') + '编辑</button></div>';
    var fields = [
      ['物种', Seed.SPECIES[pet.species]], ['品种', pet.breed || '—'], ['生日', pet.birthday ? pet.birthday + '（' + Store.ageLabel(pet) + '）' : '—'],
      ['性别', Seed.GENDERS[pet.gender] + (pet.neutered ? ' · 已绝育' : '')], ['毛色', pet.color || '—'],
      ['最近体重',Store.latestWeight(pet.id)?.weight?Store.latestWeight(pet.id).weight+' kg':'未记录'],
      ['体重目标', Seed.WEIGHT_GOALS[pet.weightGoal] + ' · 目标 ' + (pet.targetWeight || '—') + ' kg'],
      ['活动量', Seed.ACTIVITY[pet.activity]], ['皮肤/掉毛问题', pet.skinIssue ? '有' : pet.skinIssue===false?'无':'未记录'],
      ['肠胃敏感', pet.gutSensitive ? '是' : pet.gutSensitive===false?'否':'未记录'], ['过敏原', pet.allergies && pet.allergies.length ? pet.allergies.join('、') : '未记录'],
      ['分身形象', Garden.label(pet)]
    ];
    h += '<dl class="field-grid">';
    fields.forEach(function (f) { h += '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; });
    h += '</dl>'+PetDetails.fields(pet,false);
    if(Store.getState().pets.length>1)h+='<button class="btn btn-danger" data-action="delete-pet" data-id="'+esc(pet.id)+'">删除档案</button>';
    h+='</section>';
    return h;
  };

  A['open-pet-modal'] = function (el) {
    var id = el && el.dataset ? el.dataset.id : null;
    var pet = id ? Store.petById(id) : null;
    var editing = !!pet;
    var p = pet || {
      name: '', species: 'cat', breed: '', birthday: '', gender: 'unknown', neutered: false, color: '',
      weightGoal: 'maintain', targetWeight: '', activity: 'normal', skinIssue: false, gutSensitive: false,
      allergies: [], avatarType: 'cat_orange'
    };
    function opt(map, val) {
      return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + map[k] + '</option>'; }).join('');
    }
    var h = '<form data-form="pet" class="modal-body" data-id="' + (editing ? p.id : '') + '">';
    h += '<h3 class="modal-title">' + (editing ? '编辑档案' : '新增宠物') + '</h3>';
    h += '<div class="form-grid">';
    h += '<div class="field"><label>名字</label><input name="name" required maxlength="12" value="' + esc(p.name) + '" placeholder="例如 年糕"></div>';
    h += '<div class="field"><label>物种</label><select name="species">' + opt(Seed.SPECIES, p.species) + '</select></div>';
    h += '</div><details class="more-pet"><summary>更多资料（选填）</summary><div class="form-grid"><div class="field"><label>品种</label><input name="breed" maxlength="20" value="' + esc(p.breed) + '" placeholder="例如 橘猫 / 柴犬"></div>';
    h += '<div class="field"><label>生日</label><input type="date" name="birthday" max="'+Store.today()+'" value="' + esc(p.birthday) + '"></div>';
    h += '<div class="field"><label>性别</label><select name="gender">' + opt(Seed.GENDERS, p.gender) + '</select></div>';
    h += '<div class="field"><label>毛色</label><input name="color" maxlength="12" value="' + esc(p.color) + '" placeholder="例如 橘白"></div>';
    h += '<div class="field"><label>体重目标</label><select name="weightGoal">' + opt(Seed.WEIGHT_GOALS, p.weightGoal) + '</select></div>';
    h += '<div class="field"><label>目标体重（kg）</label><input type="number" step="0.01" min="0.1" max="120" name="targetWeight" value="' + esc(p.targetWeight||'') + '"></div>';
    h += '<div class="field"><label>活动量</label><select name="activity">' + opt(Seed.ACTIVITY, p.activity) + '</select></div>';
    h += '</div>';
    h += '<div class="field"><label>过敏原 / 忌口（逗号分隔）</label><input name="allergies" value="' + esc((p.allergies || []).join(',')) + '" placeholder="例如 鸡肉,牛肉"></div>';
    h += '<div class="check-row"><label class="check"><input type="checkbox" name="neutered"' + (p.neutered ? ' checked' : '') + '>已绝育</label>' +
      '<label class="check"><input type="checkbox" name="skinIssue"' + (p.skinIssue ? ' checked' : '') + '>皮肤/掉毛问题</label>' +
      '<label class="check"><input type="checkbox" name="gutSensitive"' + (p.gutSensitive ? ' checked' : '') + '>肠胃敏感</label></div></details>';
    h+=PetDetails.fields(p,true);
    h += '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button><button class="btn btn-primary">保存</button></div>';
    h += '</form>';
    UI.openModal(h, { wide: true });
    const extra=document.querySelector('.more-pet')
    extra.closest('form').addEventListener('invalid',e=>{const group=e.target.closest('details');if(group)group.open=true},true);
  };

  F.pet = function (fd, form) {
    var species = fd.get('species');
    var avatarType = form.dataset.id ? Store.petById(form.dataset.id).avatarType : 'cat_orange';
    if (Seed.AVATAR_TYPES[avatarType].species !== species) {
      avatarType = species === 'cat' ? 'cat_orange' : 'dog_shiba';
    }
    var data = {
      name: (fd.get('name') || '').trim(),
      species: species,
      breed: (fd.get('breed') || '').trim(),
      birthday: fd.get('birthday') || '',
      gender: fd.get('gender'),
      neutered: fd.get('neutered') === 'on' || null,
      color: (fd.get('color') || '').trim(),
      weightGoal: fd.get('weightGoal'),
      targetWeight: Number(fd.get('targetWeight')) || 0,
      activity: fd.get('activity'),
      skinIssue: fd.get('skinIssue') === 'on' || null,
      gutSensitive: fd.get('gutSensitive') === 'on' || null,
      allergies: (fd.get('allergies') || '').split(/[,，、\s]+/).map(function (s) { return s.trim(); }).filter(Boolean),
      avatarType: avatarType
    };
    PetDetails.read(fd,data);
    if (!data.name) { UI.toast('请填写名字', 'warn'); return; }
    var id = form.dataset.id;
    if (id) { Store.updatePet(id, data); UI.toast('档案已更新'); }
    else { Store.addPet(data); UI.toast('已添加宠物'); }
    UI.closeModal();
    window.render();
  };

  A['switch-pet'] = function (el, e) {
    if (e.target.closest('[data-action="open-pet-modal"],[data-action="delete-pet"]')) return;
    Store.setActivePet(el.dataset.id);
    UI.toast('已切换到 ' + Store.petById(el.dataset.id).name);
    window.render();
  };

  A['delete-pet'] = function (el, e) {
    e.stopPropagation();
    var pet = Store.petById(el.dataset.id);
    UI.confirmBox('删除宠物', '将删除「' + pet.name + '」及其全部记录、日记、分身回忆与对话。请先在家庭与数据中备份，删除后无法撤销。', '确认删除', function () {
      if (!Store.deletePet(el.dataset.id)) UI.toast('至少保留一只宠物', 'warn');
      else UI.toast('已删除');
      UI.closeModal();
      window.render();
    });
  };

  /* ---------- 体重记录 ---------- */
  V.weight = function (pet) {
    var trend = Store.weightTrend(pet.id);
    var series = Store.weightSeries(pet.id);
    var latest = trend ? trend.latest : null;
    var h = '';
    h += '<header class="page-head"><div><h2>体重记录</h2><p>晨起空腹、同一台秤，数据最稳。</p></div>' +
      '<div class="page-actions"><button class="btn" data-action="open-weight-modal">' + icon('plus') + '记录体重</button></div></header>';

    h += '<div class="stat-row">';
    h += '<div class="card stat-card"><span class="stat-label">最新体重</span><span class="stat-value">' + (latest ? latest.weight.toFixed(2) : '—') + '<small>kg</small></span><span class="stat-note">' + (latest ? latest.date : '暂无记录') + '</span></div>';
    h += '<div class="card stat-card"><span class="stat-label">近 30 天变化</span><span class="stat-value">' + (trend && trend.ch30 != null ? (trend.ch30 > 0 ? '+' : '') + trend.ch30.toFixed(2) : '—') + '<small>kg</small></span><span class="stat-note">' + (trend && trend.pct30 != null ? trend.pct30 + '%' : '数据不足') + '</span></div>';
    h += '<div class="card stat-card"><span class="stat-label">目标体重</span><span class="stat-value">' + (pet.targetWeight || '—') + '<small>kg</small></span><span class="stat-note">' + (trend && trend.diff != null ? (trend.diff > 0 ? '还差 ' + trend.diff.toFixed(1) + ' kg' : trend.diff < 0 ? '低于目标 ' + Math.abs(trend.diff).toFixed(1) + ' kg' : '已达成') : '未设置') + '</span></div>';
    h += '</div>';

    h += '<section class="card"><div class="card-head"><h3>' + icon('scale') + '体重曲线</h3><span class="muted">' + series.length + ' 条记录</span></div>';
    h += '<div class="chart-wrap">' + Charts.weightLine(series, { target: pet.targetWeight }) + '</div>';
    if (trend && trend.lines.length) {
      h += '<ul class="insight-list">';
      trend.lines.forEach(function (l) { h += '<li>' + esc(l) + '</li>'; });
      h += '</ul>';
    }
    h += '</section>';

    h += '<section class="card"><div class="card-head"><h3>' + icon('calendar') + '历史记录</h3></div>';
    if (!series.length) h += '<p class="empty-line">还没有记录，点击右上角「记录体重」开始。</p>';
    else {
      h += '<div class="table-wrap"><table class="table"><thead><tr><th>日期</th><th>体重</th><th>变化</th><th>备注</th><th></th></tr></thead><tbody>';
      var desc = series.slice().reverse();
      desc.forEach(function (w, idx) {
        var prev = desc[idx + 1];
        var delta = prev ? (w.weight - prev.weight) : null;
        var deltaHtml = '—';
        if (delta != null) {
          var cls = delta > 0 ? 'up' : delta < 0 ? 'down' : '';
          deltaHtml = '<span class="delta ' + cls + '">' + (delta > 0 ? '+' : '') + delta.toFixed(2) + '</span>';
        }
        h += '<tr><td>' + esc(w.date) + '</td><td><strong>' + w.weight.toFixed(2) + ' kg</strong></td><td>' + deltaHtml + '</td><td class="muted">' + esc(w.note || '—') + '</td>' +
          '<td><button class="icon-btn danger" data-action="delete-weight" data-id="' + w.id + '" title="删除">' + icon('trash') + '</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</section>';
    return h;
  };

  A['open-weight-modal'] = function () {
    var pet = Store.activePet();
    var lw = Store.latestWeight(pet.id);
    var h = '<form data-form="weight" class="modal-body">';
    h += '<h3 class="modal-title">记录体重 · ' + esc(pet.name) + '</h3>';
    h += '<div class="form-grid">';
    h += '<div class="field"><label>日期</label><input type="date" name="date" value="' + Store.today() + '" required></div>';
    h += '<div class="field"><label>体重（kg）</label><input type="number" name="weight" step="0.01" min="0.1" max="120" placeholder="例如 ' + (lw ? lw.weight.toFixed(2) : '5.20') + '" required></div>';
    h += '</div>';
    h += '<div class="field"><label>备注（可选）</label><input type="text" name="note" maxlength="60" placeholder="例如 换粮第 3 天"></div>';
    h += '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button><button class="btn btn-primary">保存</button></div>';
    h += '</form>';
    UI.openModal(h);
  };

  F.weight = function (fd) {
    var pet = Store.activePet();
    var w = Number(fd.get('weight'));
    if (!w || w <= 0 || w > 120) { UI.toast('请输入 0.1–120 之间的体重', 'warn'); return; }
    if(Store.weightSeries(pet.id).some(r=>r.date===fd.get('date'))&&!confirm('已有当天体重，确认替换？'))return;
    Store.addWeight(pet.id, { date: fd.get('date') || Store.today(), weight: w, note: (fd.get('note') || '').trim() });
    UI.closeModal();
    UI.toast('已记录 ' + w.toFixed(2) + ' kg');
    window.render();
  };

  A['delete-weight'] = function (el) {
    UI.confirmBox('删除体重记录', '删除后无法恢复，确定删除这条记录吗？', '删除', function () {
      Store.deleteWeight(el.dataset.id);
      UI.closeModal();
      UI.toast('已删除');
      window.render();
    });
  };

  /* ---------- 心情记录 ---------- */
  V.mood = function (pet) {
    var todayRec = Store.todayMood(pet.id);
    var moods = Store.moodsOf(pet.id);
    var h = '';
    h += '<header class="page-head"><div><h2>心情记录</h2><p>记录它今天的状态，会同步影响数字分身的心情。</p></div></header>';

    h += '<section class="card mood-card">';
    h += '<div class="card-head"><h3>' + icon('smile') + '今天 · ' + Store.today() + '</h3></div>';
    h += '<form data-form="mood">';
    h += '<input type="hidden" name="mood" value="' + (todayRec ? todayRec.mood : '') + '">';
    h += '<div class="mood-picker" id="moodPicker">';
    Seed.MOODS.forEach(function (m) {
      h += '<button type="button" class="mood-opt' + (todayRec && todayRec.mood === m.key ? ' is-picked' : '') + '" data-action="pick-mood" data-mood="' + m.key + '">' +
        '<span class="mood-emoji">' + m.emoji + '</span><span>' + m.label + '</span></button>';
    });
    h += '</div>';
    h += '<div class="field"><input type="text" name="note" maxlength="60" placeholder="想补充点什么？比如：今天主动蹭腿" value="' + esc(todayRec ? todayRec.note : '') + '"></div>';
    h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + (todayRec ? '更新今日记录' : '保存今日记录') + '</button></div>';
    h += '</form></section>';

    // 最近 28 天日历
    var map = {};
    moods.forEach(function (m) { map[m.date] = m; });
    h += '<section class="card"><div class="card-head"><h3>' + icon('calendar') + '最近 28 天</h3></div>';
    h += '<div class="mood-grid">';
    for (var i = 27; i >= 0; i--) {
      var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
      var ds = Seed.fmtDate(d);
      var rec = map[ds];
      var mood = rec ? Store.moodByKey(rec.mood) : null;
      h += '<div class="mood-cell' + (mood ? ' tone-' + mood.tone : '') + '" title="' + ds + (mood ? ' · ' + mood.label : '') + '">' +
        '<span class="mood-cell-day">' + d.getDate() + '</span><span class="mood-cell-emoji">' + (mood ? mood.emoji : '') + '</span></div>';
    }
    h += '</div></section>';

    // 历史
    h += '<section class="card"><div class="card-head"><h3>' + icon('calendar') + '历史心情</h3></div>';
    var desc = moods.slice().reverse().slice(0, 12);
    if (!desc.length) h += '<p class="empty-line">还没有心情记录</p>';
    else {
      h += '<ul class="list">';
      desc.forEach(function (m) {
        var mood = Store.moodByKey(m.mood);
        h += '<li class="list-item"><span class="mood-chip">' + mood.emoji + ' ' + mood.label + '</span><span class="list-main">' + esc(m.note || '—') + '</span><span class="muted">' + esc(m.date) + '</span>' +
          '<button class="icon-btn danger" data-action="delete-mood" data-id="' + m.id + '">' + icon('trash') + '</button></li>';
      });
      h += '</ul>';
    }
    h += '</section>';
    return h;
  };

  A['pick-mood'] = function (el) {
    var form = el.closest('form');
    var input = form.querySelector('input[name="mood"]');
    input.value = el.dataset.mood;
    form.querySelectorAll('.mood-opt').forEach(function (b) { b.classList.remove('is-picked'); });
    el.classList.add('is-picked');
  };

  F.mood = function (fd) {
    var pet = Store.activePet();
    var mood = fd.get('mood');
    if (!mood) { UI.toast('先选一个心情吧', 'warn'); return; }
    Store.saveMood(pet.id, Store.today(), mood, (fd.get('note') || '').trim());
    UI.toast('今日心情已记录');
    window.render();
  };

  A['delete-mood'] = function (el) {
    Store.deleteMood(el.dataset.id);
    UI.toast('已删除');
    window.render();
  };

  /* ---------- 日常记录 ---------- */
  V.care = function (pet) {
    var tab = V._careTab || 'all';
    var list = Store.caresOf(pet.id);
    var filtered = tab === 'all' ? list : list.filter(function (c) { return c.type === tab; });
    var today = Store.today();
    var todayList = list.filter(function (c) { return c.date === today; });
    var h = '';
    h += '<header class="page-head"><div><h2>日常记录</h2><p>喂食、用药、护理都记在这里，会同步显示在生活时间轴。</p></div></header>';

    h += '<section class="card">';
    h += '<div class="card-head"><h3>' + icon('bowl') + '记一笔 · ' + today + '</h3><span class="muted">今日已记录 ' + todayList.length + ' 次</span></div>';
    h += '<form data-form="care" class="care-form">';
    h += '<div class="form-grid">';
    h += '<div class="field"><label>类型</label><select name="type"><option value="feed">喂食</option><option value="med">用药</option><option value="care">护理</option></select></div>';
    h += '<div class="field"><label>日期</label><input type="date" name="date" value="' + today + '"></div>';
    h += '<div class="field"><label>项目</label><input type="text" name="item" required maxlength="30" placeholder="例如 鸭肉低敏粮 / 梳毛"></div>';
    h += '<div class="field"><label>详情</label><input type="text" name="detail" maxlength="40" placeholder="例如 40 g / 5 分钟"></div>';
    h += '</div>';
    h += '<div class="quick-chips"><span class="muted">快捷：</span>';
    [['feed', '早餐 40g'], ['feed', '晚餐 40g'], ['care', '梳毛'], ['care', '刷牙'], ['care', '剪指甲'], ['med', '益生菌'], ['care', '清猫砂']].forEach(function (q) {
      h += '<button type="button" class="chip chip-btn" data-action="fill-care" data-type="' + q[0] + '" data-item="' + q[1] + '">' + q[1] + '</button>';
    });
    h += '</div>';
    h += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon('plus') + '添加记录</button></div>';
    h += '</form></section>';

    // tab
    h += '<div class="seg-tabs">';
    [['all', '全部'], ['feed', '喂食'], ['med', '用药'], ['care', '护理']].forEach(function (t) {
      h += '<button class="seg' + (tab === t[0] ? ' is-active' : '') + '" data-action="care-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    h += '</div>';

    h += '<section class="card">';
    if (!filtered.length) h += '<p class="empty-line">这里还没有记录</p>';
    else {
      h += '<ul class="list">';
      filtered.slice(0, 40).forEach(function (c) {
        var label = Seed.CARE_TYPES[c.type] || '护理';
        h += '<li class="list-item"><span class="chip chip-neutral">' + label + '</span><span class="list-main">' + esc(c.item) + (c.detail ? ' <span class="muted">· ' + esc(c.detail) + '</span>' : '') + '</span><span class="muted">' + esc(c.date) + '</span>' +
          '<button class="icon-btn danger" data-action="delete-care" data-id="' + c.id + '">' + icon('trash') + '</button></li>';
      });
      h += '</ul>';
    }
    h += '</section>';
    return h;
  };

  A['fill-care'] = function (el) {
    var form = el.closest('form');
    var typeSel = form.querySelector('select[name="type"]');
    typeSel.value = el.dataset.type;
    form.querySelector('input[name="item"]').value = el.dataset.item;
    form.querySelector('input[name="item"]').focus();
  };

  F.care = function (fd) {
    var pet = Store.activePet();
    var item = (fd.get('item') || '').trim();
    if (!item) { UI.toast('请填写项目', 'warn'); return; }
    Store.addCare(pet.id, { type: fd.get('type'), date: fd.get('date') || Store.today(), item: item, detail: (fd.get('detail') || '').trim() });
    UI.toast('已记录');
    window.render();
  };

  A['care-tab'] = function (el) { V._careTab = el.dataset.tab; window.render(); };

  A['delete-care'] = function (el) {
    Store.deleteCare(el.dataset.id);
    UI.toast('已删除');
    window.render();
  };
})();


