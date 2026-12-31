/* 路由、导航、全局事件 */
(function () {
  var NAV_GROUPS = [{label:'日常',items:[['today','今日概况','home'],['checkin','打卡记录','calendar'],['home','生活手账','archive'],['ai','宠物健康','pulse'],['assistant','AI 助手','stars'],['recipe','专属食谱','book'],['shop','宠物商城','bag'],['reminders','提醒中心','bell']]},{label:'我的',items:[['profile','宠物档案','id'],['family','家庭与数据','pair'],['avatar','陪伴空间','landscape']]}];

  function getRoute() {
    var h = (location.hash || '#/home').replace(/^#\/?/, '').split('?')[0];
    if (h === 'health') return 'ai';
    if (!window.Views[h] || !window.Views[h].call) h = 'home';
    return h;
  }

  function renderNav() {
    var el = document.getElementById('nav');
    var route = getRoute();
    var html = '';
    NAV_GROUPS.forEach(function (g) {
      html += '<div class="nav-group"><div class="nav-label">' + g.label + '</div>';
      g.items.forEach(function (it) {
        html += '<a class="nav-item' + (route === it[0] ? ' is-active' : '') + '" href="#/' + it[0] + '" data-route="' + it[0] + '">' +
          UI.icon(it[2]) + '<span>' + it[1] + '</span></a>';
      });
      html += '</div>';
    });
    el.innerHTML = html;
  }

  function renderPetSwitch(pet) {
    var el = document.getElementById('petSwitch');
    var html = '';
    Store.getState().pets.forEach(function (p) {
      var active = p.id === pet.id;
      html += '<button class="pet-pill' + (active ? ' is-active' : '') + '" data-action="switch-pet" data-id="' + p.id + '" title="切换到 ' + UI.esc(p.name) + '">' +
        '<span class="pet-pill-emoji">' + UI.icon(p.species === 'cat' ? 'catface' : 'dogface') + '</span><span>' + UI.esc(p.name) + '</span></button>';
    });
    html += '<button class="pet-pill pet-pill-add" data-action="open-pet-modal" title="新增宠物">' + UI.icon('plus') + '</button>';
    el.innerHTML = html;
    if(Store.tables.some(k=>Store.getState()[k].some(r=>r.petId===pet.id&&r.source==="demo")))el.insertAdjacentHTML('beforeend','<small class="sample">含示例</small>');
  }

  function scrollChat() {
    var log = document.getElementById('chatLog');
    if (log) log.scrollTop = log.scrollHeight;
  }

  window.render = function () {
    var route = getRoute();

    var pet = Store.activePet();
    if (!pet) return;
    var view = window.Views[route] || window.Views.home;
    var viewEl = document.getElementById('view');


    document.body.dataset.view=route;
    document.body.classList.toggle('route-album',route==='home')
    if(route!=='home')document.body.classList.remove('album-reading')

    document.body.classList.toggle('route-life',route==='timeline'||route==='family');
    document.body.classList.toggle('route-health', route === 'ai');
    document.body.classList.toggle('route-entry',route==='entry');
    document.body.classList.toggle('route-assistant',route==='assistant');
    document.body.classList.toggle('route-avatar', route === 'avatar');
    document.querySelectorAll('.nav-item').forEach(function (a) {
      const active=a.dataset.route===({timeline:'home',weight:'checkin',care:'checkin',mood:'checkin',companion:'avatar'}[route]||route);
      a.classList.toggle('is-active',active);
      if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    try {
    viewEl.innerHTML = view(pet);
    const sample=window.householdPreview
    if((sample&&!['entry','avatar','assistant'].includes(route))||['ai','recipe','today','timeline'].includes(route)){
      const link=document.createElement('a')
      link.className='sample-link'
      link.href=location.href.split(/[?#]/)[0]+(sample?'?preview=0':'?preview=1')+location.hash
      link.textContent=sample?'示例家庭 · 切回个人档案':'查看完整示例 ↗'
      const host=viewEl.querySelector('.page-head,.shelf,.life-cover h1,.life-cover h2')||viewEl
      if(route==='today'){link.textContent=sample?'示例家庭':'查看示例';link.title=sample?'切回个人档案':'查看完整示例';viewEl.querySelector('.calm-day header span').append(link)}else host===viewEl?host.prepend(link):host.append(link)
    }
    if(route==='entry')mountEntry(pet);
    Garden.cards(); Studio.mount(pet,route);
    PetLink.mount(route);
    renderPetSwitch(pet);
    var cc = document.getElementById('cartCount');
    var count = Store.cartCount();
    if (cc) { cc.textContent = count ? String(count) : ''; cc.style.display = count ? 'inline-flex' : 'none'; }
    var rc = document.getElementById('reminderCount');
    var pending = Store.pendingReminderCount(pet.id);
    if (rc) { rc.textContent = pending ? String(pending) : ''; rc.style.display = pending ? 'inline-flex' : 'none'; }
    document.title = pet.name + ' · 毛球日记';
    if (route === 'assistant') scrollChat();
    if (route === 'avatar' && window.AvatarRoom) window.AvatarRoom.mount();
    } catch(error) {
      console.error('页面加载失败',route,error);
      document.body.classList.remove('route-entry','route-avatar','route-assistant','route-album','album-reading','route-health','route-life');
      viewEl.innerHTML='<section class="ice" role="alert"><h2>当前页面未能打开</h2><p>可以重试或前往家庭与数据备份档案。</p><button class="btn" data-action="retry-view">重试</button>　<a href="#/family">家庭与数据</a></section>';
    }
  };

  Actions['retry-view']=()=>window.render();
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var action = el.dataset.action;
    if (action === 'modal-close-bg') { if (e.target === el) UI.closeModal(); return; }
    if (action === 'modal-close') { UI.closeModal(); return; }
    if (action === 'confirm-ok') {
      var cb = window.__confirmCb;
      window.__confirmCb = null;
      if (cb) cb();
      return;
    }
    if (action === 'go') { location.hash = el.dataset.route; return; }
    if (action === 'ai-config') {
      var st = Store.getState().settings || {};
      var h = '<form data-form="ai-config" class="modal-body">' +
        '<h3 class="modal-title">AI 接口设置</h3>' +
        '<p class="modal-text">后端代理就绪后，把 <code>/api/ai/chat</code> 的地址填在这里；留空则使用本地示范回答。仅填写可信服务地址。咨询时将发送输入的文字。</p>' +
        '<label><input type="checkbox" name="share" '+(st.shareContext?'checked':'')+'> 同时发送当前宠物的档案及健康摘要</label>'+
        '<div class="field"><label>接口地址（POST）</label><input type="text" name="endpoint" value="' + UI.esc(st.aiEndpoint || '') + '" placeholder="例如 http://localhost:8000/api/ai/chat"></div>' +
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button><button class="btn btn-primary">保存</button></div></form>';
      UI.openModal(h);
      return;
    }
    var fn = window.Actions[action];
    if (fn) fn(el, e);
  });

  document.addEventListener('submit', function (e) {
    var form = e.target.closest ? e.target.closest('form[data-form]') : null;
    if (!form) return;
    e.preventDefault();
    var fn = window.Forms[form.dataset.form];
    if (fn) fn(new FormData(form), form);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') UI.closeModal();
  });

  window.addEventListener('hashchange', function () {
    UI.closeModal();
    window.render();
    window.scrollTo(0, 0);
  });

  window.Forms['ai-config'] = function (fd) {
    const address=fd.get('endpoint').trim()
    if(address){
      try{
        const url=new URL(address,location.href)
        if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error()
      }catch{return UI.toast('请输入有效的 HTTP 或 HTTPS 服务地址')}
    }
    Store.getState().settings.shareContext = fd.has('share');
    Store.getState().settings.aiEndpoint = (fd.get('endpoint') || '').trim();
    Store.save();
    UI.closeModal();
    var mode = document.querySelector('.assistant-mode');
    if (mode) mode.textContent = Store.getState().settings.aiEndpoint ? 'AI 咨询' : '示例模式';
    UI.toast(Store.getState().settings.aiEndpoint ? '已保存接口地址' : '已切换回本地示范回答');
  };

  /* ---------- 启动 ---------- */
  function hydrateStaticIcons() {
    if (!window.RoomIcons) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-ico]'), function (el) {
      var name = el.getAttribute('data-ico');
      el.innerHTML = UI.icon(name);
    });
  }
  Store.load();
  hydrateStaticIcons();
  if (!location.hash) history.replaceState(null,'','#/entry');
  renderNav();
  window.render();
})();





