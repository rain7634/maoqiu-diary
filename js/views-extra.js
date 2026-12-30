/* 页面：像素数字分身 / AI 健康咨询 / 健康台账 / 提醒中心 */
(function () {
  var V = window.Views, A = window.Actions, F = window.Forms;
  var esc = Store.esc, icon = UI.icon;

  /* ---------- 数字分身 ---------- */
  var STATE_GALLERY = [
    ['normal', '状态平稳'], ['happy', '心情不错'], ['celebrate', '达成庆祝'],
    ['sleepy', '犯困'], ['hungry', '有点饿了'], ['unwell', '不太舒服']
  ];

  V.avatar = function (pet) {
    var coat = pet.species === 'dog' ? 'dog' : (pet.avatarType === 'cat_orange' ? 'orange' : 'black');
    var RI = window.RoomIcons;
    function ico(n, cls) { return RI ? RI.svg(n, cls) : ''; }
    var MOBILE = '<svg viewBox="0 0 90 150" aria-hidden="true">' +
      '<line x1="45" y1="0" x2="45" y2="44" stroke="#c99a5f" stroke-width="3"/>' +
      '<line x1="45" y1="44" x2="22" y2="92" stroke="#d7b07a" stroke-width="2.5"/>' +
      '<line x1="45" y1="44" x2="68" y2="104" stroke="#d7b07a" stroke-width="2.5"/>' +
      '<g stroke="#ffffff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">' +
      '<path d="M8 92 C14 82 26 82 32 92 C26 102 14 102 8 92 Z" fill="#f0a860"/><path d="M32 92 L42 84 V100 Z" fill="#e8893f"/>' +
      '<path d="M68 100 L72 110 L83 112 L75 121 L77 133 L68 127 L59 133 L61 121 L53 112 L64 110 Z" fill="#f6c445"/>' +
      '</g><circle cx="15" cy="90" r="2" fill="#7a4a20"/></svg>';
    function weatherBtn(mode, ic, label) {
      return '<button class="env-wbtn" data-action="room-env-weather" data-mode="' + mode + '">' + ico(ic) + '<span>' + label + '</span></button>';
    }
    var h = '';
    h += '<div class="room-stage" id="petRoom" data-pet-id="' + esc(pet.id) + '" data-coat="' + esc(coat) + '" data-species="' + esc(pet.species) + '" data-pet-name="' + esc(pet.name) + '">';
    h += '<div class="room-world" id="roomWorld">';
    h += '<div class="room-bg" id="roomBg"></div>';
    h += '<div class="room-theme-layer" id="roomTheme"></div>';
    h += '<canvas class="room-layer scene-canvas" id="sceneCanvas" aria-hidden="true"></canvas>';
    h += '<div class="room-props room-props-back" id="roomPropsBack"></div>';
    h += '<canvas class="pet-canvas" id="petCanvas" aria-hidden="true"></canvas>';
    h += '<div class="room-props room-props-front" id="roomPropsFront"></div>';
    h += '<canvas class="room-layer room-fx" id="fxCanvas" aria-hidden="true"></canvas>';
    h += '<div class="room-mobile" id="roomMobile">' + MOBILE + '</div>';
    h += '<div class="room-lampglow" id="roomLampGlow"></div>';
    h += '<div class="room-tint" id="roomTint"></div>';
    h += '<div class="room-flash" id="roomFlash"></div>';
    h += '</div>';

    h += '<button class="room-back room-back-mini" data-action="go" data-route="#/home" title="生活手账">' + ico('back') + '<span>手账</span></button>';
    h += '<button class="room-jobpill" id="roomJobPill" data-action="outings" hidden></button>';
    h += '<button class="room-away-menu" id="roomAwayMenu" data-action="room-away-menu" hidden>' + ico('bag') + '<span>它出门了 · 打开菜单</span></button>';

    /* QQPet 风格：宠物信息与菜单弹层，默认隐藏；左键单击宠物才弹出 */
    h += '<div class="pet-pop" id="petPop" hidden>';
    h += '<div class="pet-pop-head">';
    h += '<div class="pet-pop-name"><strong>' + esc(pet.name) + '</strong><span id="roomLv" class="room-lv"></span></div>';
    h += '<span id="roomCoins" class="room-coins"></span>';
    h += '</div>';
    h += '<div class="room-stats" id="roomStats">' + Studio.status(pet) + '</div>';
    h += '<div class="pet-pop-acts">';
    h += '<button class="pop-act" data-action="room-act" data-act="feed">' + ico('feed') + '<span>喂食</span></button>';
    h += '<button class="pop-act" data-action="room-act" data-act="clean">' + ico('clean') + '<span>洗澡</span></button>';
    h += '<button class="pop-act" data-action="room-act" data-act="play">' + ico('play') + '<span>玩耍</span></button>';
    h += '<button class="pop-act" data-action="room-act" data-act="love">' + ico('love') + '<span>逗它</span></button>';
    h += '</div>';
    h += '<div class="quiet-links"><button data-action="capture">记一笔</button><a href="#/ai">宠物健康</a><a href="#/companion">外观与性格</a></div>';
    h += '<button class="room-env-chip pop-env" id="roomEnvChip" data-action="room-env-toggle" aria-label="环境与天气"></button>';
    h += '<div class="pet-pop-tip"><button data-action="outings">学习 · 打工 · 旅行</button>　<button data-action="supply">商城与库存</button></div>';
    h += '</div>';
    h += '<div class="room-tip">点地板走过去　·　点宠物打开信息与菜单　·　点食盆 / 浴盆 / 毛线球 / 小窝互动</div>';
    h += '<div class="room-toast" id="roomToast"></div>';
    h += '<div class="pet-bubble" id="petBubble"></div>';

    h += '<aside class="room-env-panel" id="roomEnvPanel" hidden>';
    h += '<div class="rd-head"><strong>' + ico('env') + ' 环境与天气</strong><button class="rd-close" data-action="room-env-close" aria-label="关闭">' + ico('close') + '</button></div>';
    h += '<div class="rd-body">';
    h += '<p class="rd-note" id="envPlace">正在获取位置与天气…</p>';
    h += '<label class="env-row"><span>跟随真实时间</span><input type="checkbox" id="envFollow" checked></label>';
    h += '<div class="env-row"><span>当前时间</span><strong id="envTimeVal"></strong></div>';
    h += '<input type="range" id="roomEnvTime" class="env-slider" min="0" max="23.75" step="0.25" value="12" aria-label="手动时间">';
    h += '<h4 class="rd-h">天气（演示用）</h4><div class="env-weather-grid">';
    h += weatherBtn('auto', 'env', '自动');
    h += weatherBtn('clear', 'sun', '晴');
    h += weatherBtn('cloudy', 'cloud', '阴');
    h += weatherBtn('rain', 'rain', '雨');
    h += weatherBtn('snow', 'snow', '雪');
    h += weatherBtn('thunder', 'thunder', '雷');
    h += weatherBtn('wind', 'wind', '风');
    h += '</div>';
    h += '<div class="pet-pop-tip">刷新时将向 Open-Meteo 发送保留一位小数的经纬度。</div>';
    h += '<div class="env-actions"><button class="rd-btn" data-action="room-env-refresh">' + ico('pin') + ' 使用大致位置刷新天气</button><button class="rd-btn" data-action="room-env-now">' + ico('clock') + ' 回到真实时间</button></div>';
    h += '<p class="rd-note">手动切换只用于演示；勾选「跟随真实时间」并选「自动」天气即可恢复真实环境。</p>';
    h += '</div></aside>';
    h += '<aside class="room-drawer" id="roomDrawer" hidden></aside>';
    h += '<div class="exam-mask" id="roomExamMask" hidden></div>';
    h += '</div>';
    return h;
  };

  /* ---------- AI 健康咨询 ---------- */
  var QUICK_QS = ['最近有哪些提醒？','最近健康情况怎么样？','体重有什么变化？','最近记了什么？'];
  V.assistant = function(pet){
    return `<section class="jungle">
      
      ${consultation(pet)}</section>`;
  };

  var pendingChats = new Set();
  function messages(pet) {
    var question = '';
    var items = Store.chatOf(pet.id).map(function (m) {
      if(m.role==='user')question=m.content;
      const [route,label]=/提醒|待办|到期|要做什么|安排/.test(question)?['reminders','查看提醒']:
        /陪伴空间|分身|陪它玩/.test(question)?['avatar','去陪它']:
        /家庭|备份|导出|恢复数据/.test(question)?['family','家庭与数据']:
        /档案|生日|品种|几岁/.test(question)?['profile','宠物档案']:
        /日记|手账|记了什么|时间轴|近况/.test(question)?['home','查看手账']:
        /护理|喂食/.test(question)?['care','查看护理']:['ai','查看宠物健康'];
      const memory=m.role!=='user'&&m.content.startsWith('本机手帐 ·')?Album.search(pet,question)[0]:null;
      const link=memory?'<a class="reply-link" href="#/home?memory='+encodeURIComponent(memory.id)+'">翻到这一页 →</a>':m.role==='user'?'':'<a class="reply-link" href="#/'+route+'">'+label+' →</a>';
      var type = m.role === 'user' ? 'bubble-user' : 'bubble-ai';
      return '<div class="bubble ' + type + '">' + esc(m.content).replace(/\n/g, '<br>') + link + '</div>';
    });
    if (pendingChats.has(pet.id)) {
      items.push('<div class="bubble bubble-ai bubble-typing">正在整理' + esc(pet.name) + '的记录…</div>');
    }
    return items.join('');
  }

  document.addEventListener('keydown',e=>{
    if(e.target.id==='j-input'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
      e.preventDefault();e.target.form.requestSubmit()
    }
  });
  document.addEventListener('click',e=>{
    if(e.target.closest('.j-pop button'))e.target.closest('details').open=false
    document.querySelectorAll('.j-pop[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})
  });
  function consultation(pet) {
    var connected = (Store.getState().settings || {}).aiEndpoint;
    var history = messages(pet);
    var pending = pendingChats.has(pet.id);
    return `<section class="chat-card" id="consultation" aria-label="AI 助手">
      
      <h1>关于它的日常，<br>想知道些什么？</h1>
      <p>查查最近的体重变化，回顾一起度过的日子。<br>也可以说「明天提醒我驱虫」，确认后再保存。</p>
      <button class="history-toggle" data-action="toggle-history" aria-controls="chatLog" aria-expanded="${!!history}" ${history?'':'hidden'}>${history?'收起对话':'查看对话'}</button>
      <div class="chat-log" id="chatLog" role="log" aria-label="咨询记录" ${history?'':'hidden'}>${history}</div>
      <form data-form="ai" class="j-form">
        <textarea id="j-input" rows="3" name="q" aria-label="咨询 AI 助手" maxlength="200" placeholder="最近有哪些提醒？" required></textarea>
        <div class="j-bar"><details class="j-pop j-tag"><summary aria-label="切换宠物">${esc(pet.name)} ▾</summary>
        <div>${Store.getState().pets.map(p=>`<button type="button" data-action="switch-pet" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}<button type="button" data-action="open-pet-modal">新增宠物</button></div>
      </details>
          <details class="j-pop"><summary aria-label="常用问题">＋</summary><div>${QUICK_QS.map(q=>`<button type="button" data-action="ai-quick" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></details>
          <small>${connected?'咨询将发送给已配置的服务':'健康咨询为示例'} · 仅供参考</small>
          <details class="j-pop j-settings"><summary aria-label="助手设置"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg></summary><div><button type="button" data-action="ai-config">接口设置</button><button type="button" data-action="ai-clear" ${pending||!history?'disabled':''}>清空对话</button></div></details>
          <button type="submit" aria-label="发送" ${pending?'disabled':''}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>
        </div>
      </form>
    </section>`;
  }

  function showHistory(open) {
    var log = document.getElementById('chatLog');
    var toggle = document.querySelector('.history-toggle');
    log.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '收起对话' : '查看对话';
    if (open) log.scrollTop = log.scrollHeight;
  }

  A['toggle-history'] = function () {
    showHistory(document.getElementById('chatLog').hidden);
  };

  function refreshChat(pet, open) {
    var panel = document.getElementById('consultation');
    var log = panel.querySelector('#chatLog');
    var pending = pendingChats.has(pet.id);
    log.innerHTML = messages(pet);
    panel.querySelector('.history-toggle').hidden = !log.childElementCount;
    panel.querySelector('[data-action="ai-clear"]').disabled = pending || !log.childElementCount;
    panel.querySelector('[type="submit"]').disabled = pending;
    showHistory(open && log.childElementCount > 0);
  }

  function sendAI(text) {
    var pet = Store.activePet();
    text = (text || '').trim();
    if (!text || pendingChats.has(pet.id)) return;
    if (/^(请)?(帮我)?(记一下|记录一下|记一笔|记录[:：])/.test(text)) {
      A.capture();
      const field=document.querySelector('[data-form=capture] textarea');
      field.value=text.replace(/^(请)?(帮我)?(记一下|记录一下|记一笔|记录[:：])\s*/,'');
      field.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    if (/提醒我|^(请)?(帮我)?(设置|添加|新增|创建|新建)提醒/.test(text) && !/[？?]|有哪些|什么时候/.test(text)){
      A['open-reminder-modal']();
      const fields=document.querySelector('[data-form=reminder]').elements;
      fields.title.value=text.replace(/^(请)?(帮我)?(设置|添加|新增|创建|新建)?提醒我?|今天|明天|后天|提醒我/g,'').trim().slice(0,30);
      fields.type.value=/驱虫/.test(text)?'deworm':/疫苗/.test(text)?'vaccine':/体检/.test(text)?'checkup':'other';
      fields.dueDate.value=/后天/.test(text)?Seed.daysLater(2):/明天/.test(text)?Seed.daysLater(1):/今天/.test(text)?Store.today():'';
      return;
    }
    Store.pushChat(pet.id, 'user', text);
    pendingChats.add(pet.id);
    var panel = document.getElementById('consultation');

    refreshChat(pet, true);
    panel.querySelector('textarea').focus({preventScroll:true});
    panel.scrollIntoView({block:'nearest'});
    var petId = pet.id;
    AI.ask(pet, text).then(function (reply) {
      Store.pushChat(petId, 'assistant', reply);
      pendingChats.delete(petId);
      if (!document.getElementById('consultation') || Store.activePet().id !== petId) { UI.toast(pet.name + ' 的AI 助手有新回复'); return; }
      var log = document.getElementById('chatLog');
      var following = !log.hidden && panel.contains(document.activeElement);
      refreshChat(pet, !log.hidden);
      if (following) panel.scrollIntoView({block:'nearest'});
    });
  }

  F.ai = function (fd, form) {
    var q = (fd.get('q') || '').trim();
    if (!q || pendingChats.has(Store.activePet().id)) return;
    form.reset();
    sendAI(q);
  };
  A['ai-quick'] = function (el) {
    sendAI(el.dataset.q);
  };
  A['ai-clear'] = function () {
    var pet = Store.activePet();
    if (!Store.chatOf(pet.id).length) return;
    UI.confirmBox('清空对话', '将清空与「' + pet.name + '」的全部咨询记录。', '清空', function () {
      Store.clearChat(pet.id);
      UI.closeModal();
      refreshChat(pet, false);
    });
  };

  /* ---------- 健康台账 ---------- */
  function readImageFile(file) {
    return new Promise(function (resolve) {
      if (!file || !/^image\//.test(file.type)) return resolve(null);
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxW = 720;
          var scale = Math.min(1, maxW / img.width);
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          try { resolve(canvas.toDataURL('image/jpeg', 0.72)); } catch (e) { resolve(reader.result); }
        };
        img.onerror = function () { resolve(null); };
        img.src = reader.result;
      };
      reader.onerror = function () { resolve(null); };
      reader.readAsDataURL(file);
    });
  }

  function healthReminder(pet) {
    var next = Store.upcoming(pet.id);
    var status = next && Store.reminderStatus(next);
    return `<a href="#/reminders" class="next-reminder">
      <span class="reminder-caption">${next ? '近期提醒' : '提醒中心'}</span>
      <strong>${next ? esc(next.title) : '暂无待办'}</strong>
      <span class="reminder-date ${status ? status.key : ''}">${next ? esc(status.label) : '添加提醒'}</span>
      <span class="reminder-arrow" aria-hidden="true">↗</span>
    </a>`;
  }

  function careSummary(pet) {
    var mood = Store.todayMood(pet.id);
    var feeds = Store.todayFeeds(pet.id).length;
    return `<nav class="care-summary" aria-label="今日照护">
      <a href="#/care">今日喂食 ${feeds ? feeds + ' 次' : '未记录'}</a>
      <a href="#/mood">心情 ${mood ? esc(Store.moodByKey(mood.mood).label) : '未记录'}</a>
      <a href="#/timeline">生活时间轴 ↗</a>
    </nav>`;
  }

  V.ai = function (pet) {
    var weights = Store.weightSeries(pet.id).filter(w=>w.source!=="demo"&&w.date<=Store.today()).slice(-12);
    var values = weights.map(w => Number(w.weight));
    var low = Math.min(...values), high = Math.max(...values);
    const goal=Number(pet.targetWeight)
    if(goal>0){low=Math.min(low,goal);high=Math.max(high,goal)}
    const gy=high===low?54:88-68*(goal-low)/(high-low)
    const noteAt=weights.map(w=>[w.note,...Store.getState().records.filter(r=>r.petId===pet.id&&r.source!=='demo'&&r.date===w.date&&r.type==='visit').map(r=>r.title)].filter(Boolean).join(' · '))
    var points = values.map((value, i) => {
      var x = values.length === 1 ? 120 : 6 + i * 228 / (values.length - 1);
      var y = high === low ? 54 : 88 - 68 * (value - low) / (high - low);
      return [x, y];
    });
    // Use monotone tangents so the curve stays between measured weights.
    var slopes = points.slice(1).map((p,i) => p[1] - points[i][1]);
    var tangents = points.map((p,i) => {
      if (i === 0) return slopes[0];
      if (i === points.length-1) return slopes[i-1];
      var a = slopes[i-1], b = slopes[i];
      return a*b <= 0 ? 0 : 2*a*b/(a+b);
    });
    var line = points.map(([x,y],i) => {
      if (!i) return `M${x} ${y}`;
      var [px,py] = points[i-1];
      var dx = (x-px)/3;
      return `C${px+dx} ${py+tangents[i-1]/3} ${x-dx} ${y-tangents[i]/3} ${x} ${y}`;
    }).join(' ');
    var chart = points.length ? `
      <div class="weight-plot">
        <svg viewBox="0 0 240 110" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="trace"><stop stop-color="#81ffbd" stop-opacity=".15"/><stop offset=".22" stop-color="#81ffbd"/><stop offset="1" stop-color="#81ffbd"/></linearGradient></defs>
          ${goal>0?`<path d="M5 ${gy} H235" stroke="#55746e" stroke-dasharray="4 3"/><text x="6" y="${gy>55?gy-4:gy+11}" fill="#345650" font-size="9">目标 ${goal} kg</text>`:''}
          <path d="${line}" fill="none" stroke="url(#trace)" stroke-width="3" vector-effect="non-scaling-stroke"/>
        </svg>
        ${points.map(([x,y],i) => `<button class="reading" data-event="${esc(noteAt[i])}" title="${esc(noteAt[i])}" style="left:${x/2.4}%;top:${y/1.1}%"
          aria-label="${esc(weights[i].date)}，${values[i]} 千克" aria-pressed="${i===points.length-1}"
          data-day="${esc(weights[i].date)}" data-kg="${values[i].toFixed(2)}"></button>`).join('')}
      </div>
      <div class="plot-dates"><span>${esc(weights[0].date.slice(5))}</span><span>${weights.length>1?esc(weights.at(-1).date.slice(5)):''}</span></div>`
      : '<div class="no-weigh"><span>— <small>kg</small></span><p>还没有体重记录</p><a href="#/weight">＋ 记录体重</a></div>';
    var cat = pet.species !== 'dog';
    return `<section class="vitals">
      <div class="vitals-title">
        <div>
          <h1>健康概览</h1>
          <p>${esc(pet.name)} · ${esc(Store.ageLabel(pet))}</p>
        </div>
        ${healthReminder(pet)}
      </div>
      <figure class="${cat?'feline':'canine'}">
        <img src="assets/crystal-${cat?'cat':'dog'}.png" alt="${cat?'猫':'犬'}心脏示意图" fetchpriority="high">
      </figure>
      <div class="vitals-chart">
        <a href="#/weight">体重趋势 <span aria-hidden="true">↗</span></a>
        ${weights.length ? `<div class="plot-value"><output>${values.at(-1).toFixed(2)}</output> kg
          <time>${esc(weights.at(-1).date)}</time></div>` : ''}
        ${chart}
      </div>
    </section>
    <div class="health-tools">
      <section id="ledger" aria-label="健康台账">${ledgerHeader(pet)}</section>
    </div>`;
  };

  function ledgerHeader(pet) {
    var records = Store.recordsOf(pet.id);
    var latest = records[0];
    return `<header class="ledger-header">
      <button data-action="show-ledger" aria-expanded="false" aria-controls="ledger-content">
        <span>健康台账</span>
        <span class="ledger-preview">${latest ? esc(latest.date.slice(5)) + ' · ' + esc(latest.title) : '暂无记录'}</span>
        <span class="disclosure-arrow" aria-hidden="true"></span>
      </button>
      <button data-action="open-record-modal">＋ 新增记录</button>
    </header>
    <div id="ledger-content" hidden></div>`;
  }

  function ledgerContents(pet, tab) {
    var all = Store.recordsOf(pet.id);
    var list = tab === 'all' ? all : all.filter(r => r.type === tab);
    var h = careSummary(pet);
    if (!all.length) return h;
    h += '<div class="seg-tabs" aria-label="记录类型">';
    Object.entries({ all:'全部', ...Seed.RECORD_TYPES }).forEach(function ([type, name]) {
      h += `<button class="seg" aria-pressed="${type === tab}" data-action="health-tab" data-tab="${type}">${esc(name)}</button>`;
    });
    h += '</div>';
    if (!list.length) return h + '<p class="empty-line">暂无这类记录</p>';
    h += '<div class="record-list">';
    list.forEach(function (r) {
      h += '<article class="card record-card">';
      h += '<div class="record-head"><span class="chip chip-neutral">' + esc(Seed.RECORD_TYPES[r.type] || r.type) + '</span><strong>' + esc(r.title) + '</strong><span class="muted">' + esc(r.date) + '</span>' +
        '<button class="icon-btn danger" aria-label="删除记录" data-action="delete-record" data-id="' + r.id + '">' + icon('trash') + '</button></div>';
      if (r.content) h += '<p class="record-body">' + esc(r.content) + '</p>';
      if (r.images && r.images.length) {
        h += '<div class="record-imgs">';
        r.images.forEach(function (src) { h += '<img src="' + src + '" alt="报告图片" data-action="view-img" data-src="' + src + '">'; });
        h += '</div>';
      }
      h += '</article>';
    });
    h += '</div>';
    return h;
  };

  function showRecords(tab) {
    var content = document.getElementById('ledger-content');
    content.innerHTML = ledgerContents(Store.activePet(), tab);
    content.hidden = false;
    document.querySelector('[data-action="show-ledger"]').setAttribute('aria-expanded', 'true');
  }

  A['show-ledger'] = function (button) {
    var content = document.getElementById('ledger-content');
    if (!content.hidden) {
      content.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      return;
    }
    showRecords('all');
    button.focus({preventScroll:true});
    document.getElementById('ledger').scrollIntoView({block:'start'});
  };

  A['health-tab'] = function (button) {
    showRecords(button.dataset.tab);
    document.querySelector('#ledger [aria-pressed="true"]').focus({preventScroll:true});
  };

  function refreshLedger(tab) {
    var ledger = document.getElementById('ledger');
    if (!ledger) return;
    ledger.innerHTML = ledgerHeader(Store.activePet());
    showRecords(tab);
  }

  function selectReading(event) {
    var button = event.target.closest('.reading');
    if (!button) return;
    var chart = button.closest('.vitals-chart');
    chart.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    chart.querySelector('output').textContent = button.dataset.kg;
    chart.querySelector('time').textContent = button.dataset.day+(button.dataset.event?' · '+button.dataset.event:'');
  }
  document.addEventListener('pointerover', selectReading);
  document.addEventListener('focusin', selectReading);
  document.addEventListener('click', selectReading);


  A['view-img'] = function (el) {
    UI.openModal('<div class="modal-body"><img class="view-img" src="' + el.dataset.src + '" alt="图片"></div>', { wide: true });
  };

  A['open-record-modal'] = function () {
    var pet = Store.activePet();
    window.__pendingImages = [];
    var h = '<form data-form="record" class="modal-body">';
    h += '<h3 class="modal-title">新增记录 · ' + esc(pet.name) + '</h3>';
    h += '<div class="form-grid">';
    h += '<div class="field"><label>日期</label><input type="date" name="date" value="' + Store.today() + '"></div>';
    h += '<div class="field"><label>类型</label><select name="type">' + Object.keys(Seed.RECORD_TYPES).map(function (k) { return '<option value="' + k + '">' + Seed.RECORD_TYPES[k] + '</option>'; }).join('') + '</select></div>';
    h += '</div>';
    h += '<div class="field"><label>标题</label><input type="text" name="title" required maxlength="40" placeholder="例如 年度体检 / 皮肤病复诊"></div>';
    h += '<div class="field"><label>内容</label><textarea name="content" rows="3" maxlength="500" placeholder="检查结果、医生建议、用药情况…"></textarea></div>';
    h += '<div class="field"><label>报告图片（可选）</label><input type="file" accept="image/*" multiple data-role="rec-img"><div class="img-pending" id="recImgPreview"></div></div>';
    h += '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button><button class="btn btn-primary">保存</button></div>';
    h += '</form>';
    UI.openModal(h, { wide: true });
  };

  function updatePendingPreview() {
    var box = document.getElementById('recImgPreview');
    if (!box) return;
    box.innerHTML = (window.__pendingImages || []).map(function (src, i) {
      return '<span class="img-pend"><img src="' + src + '" alt="预览"><button type="button" class="img-pend-x" data-action="remove-pending-img" data-idx="' + i + '">' + icon('x') + '</button></span>';
    }).join('');
  }

  A['remove-pending-img'] = function (el) {
    window.__pendingImages.splice(Number(el.dataset.idx), 1);
    updatePendingPreview();
  };


  document.addEventListener('change', function (e) {
    var input = e.target.closest && e.target.closest('input[type="file"][data-role="rec-img"]');
    if (!input) return;
    var files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    Promise.all(files.map(readImageFile)).then(function (res) {
      res.filter(Boolean).forEach(function (dataUrl) {
        if (window.__pendingImages.length < 4) window.__pendingImages.push(dataUrl);
      });
      updatePendingPreview();
      input.value = '';
    });
  });

  F.record = function (fd) {
    var pet = Store.activePet();
    var title = (fd.get('title') || '').trim();
    if (!title) { UI.toast('请填写标题', 'warn'); return; }
    Store.addRecord(pet.id, {
      date: fd.get('date') || Store.today(), type: fd.get('type'), title: title,
      content: (fd.get('content') || '').trim(), images: (window.__pendingImages || []).slice()
    });
    window.__pendingImages = [];
    UI.closeModal();
    UI.toast('已保存到健康台账');
    refreshLedger('all');
  };

  A['delete-record'] = function (el) {
    UI.confirmBox('删除记录', '删除后无法恢复，确定删除这条台账记录吗？', '删除', function () {
      var tab = document.querySelector('#ledger [aria-pressed="true"]').dataset.tab;
      Store.deleteRecord(el.dataset.id);
      UI.closeModal();
      UI.toast('已删除');
      refreshLedger(tab);
    });
  };

  /* ---------- 提醒中心 ---------- */
  V.reminders = function (pet) {
    var active = Store.remindersOf(pet.id,true);
    var done = Store.getState().reminders.filter(function (r) { return r.petId === pet.id && r.done; })
      .slice().sort(function (a, b) { return a.dueDate < b.dueDate ? 1 : -1; });
    var h = '';
    h += '<header class="page-head"><div><h2>提醒中心</h2><p>' + (pet.memorial?'纪念模式已暂停提醒。':'仅在应用内提示，可选择提前天数或静默。') + '</p></div>' +
      '<div class="page-actions"><button class="btn btn-primary" data-action="open-reminder-modal">' + icon('plus') + '新增提醒</button></div></header>';

    h += '<section class="card"><div class="card-head"><h3>' + icon('bell') + '待办提醒</h3><span class="muted">' + active.length + ' 项</span></div>';
    if (!active.length) h += '<p class="empty-line">没有待办提醒，真省心。</p>';
    else {
      h += '<ul class="rem-list">';
      active.forEach(function (r) {
        var st = r.priority==='quiet'||pet.memorial?{key:'ok',label:'静默'}:Store.reminderStatus(r);
        h += '<li class="rem-item st-' + st.key + '">';
        h += '<div class="rem-icon">' + icon(r.type === 'vaccine' ? 'medal' : r.type === 'deworm' ? 'drop' : 'calendar') + '</div>';
        h += '<div class="rem-main"><strong>' + esc(r.title) + '</strong><span class="muted">' + esc(Seed.REMINDER_TYPES[r.type] || '提醒') + ' · ' + esc(r.dueDate) + '</span></div>';
        h += '<span class="chip ' + (st.key === 'overdue' ? 'chip-neutral' : st.key === 'ok' ? 'chip-neutral' : 'chip-warn') + '">' + esc(st.label) + '</span>';
        h += '<button class="btn btn-sm" data-action="toggle-reminder" data-id="' + r.id + '">' + icon('check') + '完成</button>';
        h += '<button class="icon-btn danger" data-action="delete-reminder" data-id="' + r.id + '">' + icon('trash') + '</button>';
        h += '</li>';
      });
      h += '</ul>';
    }
    h += '</section>';

    if (done.length) {
      h += '<section class="card"><div class="card-head"><h3>' + icon('check') + '已完成</h3><span class="muted">' + done.length + ' 项</span></div><ul class="rem-list done">';
      done.slice(0, 10).forEach(function (r) {
        h += '<li class="rem-item done"><div class="rem-icon">' + icon('check') + '</div><div class="rem-main"><strong>' + esc(r.title) + '</strong><span class="muted">' + esc(Seed.REMINDER_TYPES[r.type] || '提醒') + ' · ' + esc(r.dueDate) + '</span></div>' +
          '<button class="btn btn-sm btn-ghost" data-action="toggle-reminder" data-id="' + r.id + '">撤销</button></li>';
      });
      h += '</ul></section>';
    }
    return h;
  };

  A['open-reminder-modal'] = function () {
    var pet = Store.activePet();
    var h = '<form data-form="reminder" class="modal-body">';
    h += '<h3 class="modal-title">新增提醒 · ' + esc(pet.name) + '</h3>';
    h += '<div class="form-grid">';
    h += '<div class="field"><label>类型</label><select name="type">' + Object.keys(Seed.REMINDER_TYPES).map(function (k) { return '<option value="' + k + '">' + Seed.REMINDER_TYPES[k] + '</option>'; }).join('') + '</select></div>';
    h += '<div class="field"><label>提示方式</label><select name="priority"><option value="normal">提前 7 天</option><option value="early">提前 14 天</option><option value="quiet">静默，仅保存在列表</option></select></div>';
    h += '<div class="field"><label>日期</label><input type="date" name="dueDate" value="' + Seed.daysLater(7) + '" required></div>';
    h += '</div>';
    h += '<div class="field"><label>标题</label><input type="text" name="title" required maxlength="30" placeholder="例如 猫三联加强针"></div>';
    h += '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button><button class="btn btn-primary">保存</button></div>';
    h += '</form>';
    UI.openModal(h);
  };

  F.reminder = function (fd) {
    var pet = Store.activePet();
    var title = (fd.get('title') || '').trim();
    if (!title) { UI.toast('请填写标题', 'warn'); return; }
    Store.addReminder(pet.id, { type: fd.get('type'), title: title, dueDate: fd.get('dueDate'),priority:fd.get('priority') });
    UI.closeModal();
    UI.toast('提醒已添加');
    window.render();
  };

  A['toggle-reminder'] = function (el) { Store.toggleReminder(el.dataset.id); window.render(); };

  A['delete-reminder'] = function (el) {
    UI.confirmBox('删除提醒', '确定删除这条提醒吗？', '删除', function () {
      Store.deleteReminder(el.dataset.id);
      UI.closeModal();
      UI.toast('已删除');
      window.render();
    });
  };
})();






