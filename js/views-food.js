/* 页面：专属食谱 / 宠物商城 / 购物车 / 订单 */
(function () {
  var V = window.Views, A = window.Actions, F = window.Forms;
  var esc = Store.esc, icon = UI.icon;

  function needChip(n) {
    return '<span class="chip chip-accent" title="' + esc(n.reason) + '">' + esc(n.label) + '</span>';
  }

  /* ---------- 专属食谱 ---------- */
  V.recipe = function (pet) {
    var rec = Nutrition.recommend(pet);
    var a = rec.analysis;
    var h = '';
    h += '<header class="page-head"><div><h2>专属食谱 · ' + esc(pet.name) + '</h2><p>按体重、生命阶段、目标、过敏原与近期肠胃反馈推算；营养建议仅供参考，不替代兽医或宠物营养师。</p></div></header>';


    if(pet.conditions?.some(k=>!['skin','gut'].includes(k))||pet.longMeds?.length){
      h+='<section class="ice">已有长期健康关注或用药记录，暂停通用配餐与补充剂推荐。'+esc(PetDetails.focus(pet))+'</section>';
    }else if (!PetDetails.real(pet).length||Store.petAgeMonths(pet)==null||pet.allergies?.length&&!pet.foodEnergy){
      h+='<section class="card"><p>需要年龄和实测体重。有忌口时，请在档案中补充已核对主粮的包装代谢能。</p><a class="btn" href="#/profile">档案</a> <a class="btn" href="#/weight">体重</a></section>';
    }else{

    // 概览
    h += '<section class="card recipe-hero">';
    h += '<div class="recipe-stats">';
    h += '<div class="recipe-stat"><span>每日参考热量</span><strong>' + a.mer + '<small> kcal</small></strong><em>RER ' + a.rer + ' × 系数 ' + a.factor + '</em></div>';
    h += '<div class="recipe-stat"><span>主粮建议</span><strong>' + (rec.grams != null ? rec.grams : '—') + '<small> g/天</small></strong><em>' + (rec.grams != null ? '分 ' + rec.mealCount + ' 餐 · 每餐约 ' + rec.perMeal + ' g' : '暂无匹配主粮') + '</em></div>';
    h += '<div class="recipe-stat"><span>饮水建议</span><strong>' + a.waterMin + '–' + a.waterMax + '<small> ml</small></strong><em>约 ' + Math.round(a.waterMin / 100) / 10 + '–' + Math.round(a.waterMax / 100) / 10 + ' 杯水</em></div>';
    h += '<div class="recipe-stat"><span>零食热量上限</span><strong>' + a.snackMax + '<small> kcal</small></strong><em>不超过每日 10%</em></div>';
    h += '</div>';
    h += '<div class="needs-row"><span class="muted">当前主要需求：</span>';
    a.needs.forEach(function (n) { h += needChip(n); });
    h += '<span class="chip chip-neutral">' + (a.lifeStage === 'junior' ? '幼年' : a.lifeStage === 'senior' ? '老年' : '成年') + ' · ' + a.weight + ' kg</span></div>';
    if (rec.warnings.length) {
      h += '<ul class="warn-list">';
      rec.warnings.forEach(function (w) { h += '<li>' + icon('alert') + '<span>' + esc(w) + '</span></li>'; });
      h += '</ul>';
    }
    h += '</section>';

    h+=PetDetails.plan(pet,rec);
    if(!pet.foodEnergy)h+='<details class="data-group"><summary>查看配餐依据与使用限制</summary><p>体重记录 '+esc(PetDetails.real(pet).at(-1).date)+' · '+esc(Store.ageLabel(pet))+' · '+esc(Seed.ACTIVITY[pet.activity])+'</p><p>计算采用示例粮的热量密度，不能直接换算为下方门店商品的份量。换粮前请核对包装配料和能量信息。</p></details>';
    }
    h+=Market.matches(pet);
    // 执行反馈
    h += '<section class="card"><div class="card-head"><h3>' + icon('edit') + '食谱执行反馈</h3><span class="muted">会参与下一次食谱推算</span></div>';
    h += '<form data-form="meal" class="meal-form">';
    h += '<div class="form-grid">';
    h += '<div class="field"><label>日期</label><input type="date" name="date" value="' + Store.today() + '"></div>';
    h += '<div class="field"><label>食量</label><select name="appetite"><option value="">未记录</option><option value="good">基本吃完</option><option value="half">吃了约一半</option><option value="little">只吃了一点</option></select></div>';
    h += '<div class="field"><label>便便</label><select name="stool"><option value="">未记录</option><option value="normal">成形正常</option><option value="soft">偏软</option><option value="loose">稀便</option><option value="hard">干硬</option></select></div>';
    h += '<div class="field"><label>呕吐</label><select name="vomit"><option value="">未记录</option><option value="0">没有</option><option value="1">有</option></select></div>';
    h += '</div>';
    h += '<div class="field"><input type="text" name="note" maxlength="60" placeholder="备注（可选）"></div>';
    h += '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('plus') + '记录反馈</button></div>';
    h += '</form>';
    var meals = Store.mealsOf(pet.id).slice(0, 6);
    if (meals.length) {
      h += '<ul class="list meal-list">';
      meals.forEach(function (m) {
        var ap = { good: '吃完', half: '吃一半', little: '吃得少' }[m.appetite] || '食量未记录';
        var stl = { normal: '便便正常', soft: '便便偏软', loose: '稀便', hard: '便便干硬' }[m.stool] || '排便未记录';
        h += '<li class="list-item"><span class="muted">' + esc(m.date) + '</span><span class="list-main">' + ap + ' · ' + stl + (m.vomit ? ' · 呕吐' : '') + (m.note ? ' · ' + esc(m.note) : '') + '</span>' +
          '<button class="icon-btn danger" data-action="delete-meal" data-id="' + m.id + '">' + icon('trash') + '</button></li>';
      });
      h += '</ul>';
    }
    h += '</section>';
    return h;
  };

  F.meal = function (fd,form) {
    var pet = Store.activePet();
    if(!['appetite','stool','vomit','note'].some(k=>fd.get(k).trim()))return UI.toast('写一项观察就好');
    const existing=window.householdPreview&&Store.getState().meals.find(m=>m.source==='preview'&&m.petId===pet.id&&m.id===form?.dataset.example&&m.date===fd.get('date'))
    const persist=existing?(_,values)=>{Object.assign(existing,values);Store.save()}:Store.addMeal
    persist(pet.id, {
      date: fd.get('date') || Store.today(), appetite: fd.get('appetite'), stool: fd.get('stool'),
      vomit: fd.get('vomit')===''?null:fd.get('vomit') === '1', note: (fd.get('note') || '').trim()
    });
    UI.toast('已记录反馈，推荐会随之更新');
    window.render();
  };
  A['delete-meal'] = function (el) {
    Store.deleteMeal(el.dataset.id);
    UI.toast('已删除');
    window.render();
  };

  /* ---------- 商城 ---------- */
  function productBadge(p, pet) {
    var rec = Store.recommendCache ? null : null;
    var res = Nutrition.recommend(pet);
    var hitMain = res.staples.concat(res.supplements, res.snacks).some(function (s) { return s.product.id === p.id; });
    return hitMain ? '<span class="chip chip-accent">适合' + esc(pet.name) + '</span>' : '';
  }


  function localStore() { return Store.getState().settings.merchant || {}; }
  V.merchant = function () {
    var m=localStore();
    return '<header class="page-head"><div><h2>门店设置</h2><p>输入邀请码加入常去的店，或建立自己的演示门店。尚未接入实体店认证。</p></div></header>'+
      '<section id="linkPanel" class="card garden-form" style="margin-bottom:16px;max-width:640px"></section><form class="card" data-form="merchant" style="max-width:640px;display:grid;gap:16px"><h3>商家资料</h3>'+
      [['name','门店名称'],['address','实体店地址'],['phone','联系电话'],['hours','营业时间']].map(function(pair){
        return '<label class="field">'+pair[1]+'<input maxlength="100" name="'+pair[0]+'" value="'+esc(m[pair[0]]||'')+'" '+(pair[0]==='hours'?'':'required')+'></label>';
      }).join('')+'<div><button class="btn btn-primary">仅在本机预览</button> '+(m.name?'<button class="btn btn-ghost" type="button" data-action="clear-merchant">清除门店资料</button>':'')+'</div></form>';
  };
  F.merchant=function(fd){
    var m={};
    ['name','address','phone','hours'].forEach(function(k){m[k]=fd.get(k).trim()});
    if(!m.name||!m.address||!m.phone)return UI.toast('请填写门店名称、地址和联系电话');
    Store.getState().settings.merchant=m;Store.save();location.hash='#/shop';
  };
  A['clear-merchant']=function(){
    if(!confirm('清除本机的门店资料？'))return;
    delete Store.getState().settings.merchant;Store.save();window.render();
  };
  V.shop = function (pet) {
    var tab = V._shopTab || 'goods';
    var h = '';
    h += '<header class="page-head"><div><h2>宠物商城</h2><p>当前为演示商城：商品、购物车、下单流程可用，未接真实支付。</p></div></header>';
    var m=localStore();
    h+='<section id="boundShop" class="card" style="margin-bottom:18px;overflow-wrap:anywhere" '+(m.name?'':'hidden')+'><strong>'+esc(m.name||'')+'</strong><p>'+esc(m.address||'')+'</p><span>'+esc(m.phone||'')+'　'+esc(m.hours||'')+'</span></section>';
    h += '<div class="seg-tabs big">';
    [['goods', '商品'], ['cart', '购物车' + (Store.cartCount() ? '（' + Store.cartCount() + '）' : '')], ['orders', '订单' + (Store.getState().orders.length ? '（' + Store.getState().orders.length + '）' : '')]].forEach(function (t) {
      h += '<button class="seg' + (tab === t[0] ? ' is-active' : '') + '" data-action="shop-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    });
    h += '</div>';

    if (tab === 'goods') {
      var cat = V._shopCat || 'all';
      var sp = V._shopSpecies || 'all';
      h += '<div class="filter-row">';
      [['all', '全部'], ['staple', '主粮'], ['supplement', '营养补充'], ['snack', '零食']].forEach(function (c) {
        h += '<button class="chip chip-btn' + (cat === c[0] ? ' is-active' : '') + '" data-action="shop-cat" data-cat="' + c[0] + '">' + c[1] + '</button>';
      });
      h += '<span class="filter-sep"></span>';
      [['all', '猫狗通用'], ['cat', '猫'], ['dog', '狗']].forEach(function (s) {
        h += '<button class="chip chip-btn' + (sp === s[0] ? ' is-active' : '') + '" data-action="shop-species" data-species="' + s[0] + '">' + s[1] + '</button>';
      });
      h += '</div>';

      var list = Seed.PRODUCTS.filter(function (p) {
        if (cat !== 'all' && p.category !== cat) return false;
        if (sp !== 'all' && p.species.indexOf(sp) === -1) return false;
        return true;
      });
      var petGood = Nutrition.recommend(pet);
      var goodIds = petGood.staples.concat(petGood.supplements, petGood.snacks).map(function (s) { return s.product.id; });

      h += '<div class="product-grid">';
      list.forEach(function (p) {
        var goalChips = p.goals.filter(function (g) { return g !== 'daily'; }).slice(0, 2).map(function (g) {
          return '<span class="chip chip-neutral">' + esc(Seed.GOAL_LABELS[g] || g) + '</span>';
        }).join('');
        var fit = goodIds.indexOf(p.id) !== -1;
        h += '<article class="product-card card">';
        h += '<div class="product-thumb">' + V.productImg(p, 96) + (fit ? '<span class="fit-badge">适合' + esc(pet.name) + '</span>' : '') + '</div>';
        h += '<div class="product-name">' + esc(p.name) + '</div>';
        h += '<div class="product-meta">' + esc(p.spec) + ' · ' + p.species.map(function (s) { return Seed.SPECIES[s]; }).join('/') + '</div>';
        h += '<div class="product-tags">' + goalChips + '</div>';
        h += '<div class="product-foot"><span class="price">¥' + p.price + '</span><div class="product-btns">' +
          '<button class="btn btn-sm btn-ghost" data-action="product-detail" data-id="' + p.id + '">详情</button>' +
          '<button class="btn btn-sm btn-primary" data-action="cart-add" data-id="' + p.id + '">' + icon('cart') + '加购</button></div></div>';
        h += '</article>';
      });
      h += '</div>';
      if (!list.length) h += '<p class="empty-line">没有符合条件的商品</p>';
      return h;
    }

    if (tab === 'cart') {
      var items = Store.cartItems();
      if (!items.length) return h + '<section class="card"><p class="empty-line">购物车还是空的，去商品页逛逛吧。</p><div class="card-foot"><button class="btn btn-primary" data-action="shop-tab" data-tab="goods">去逛逛</button></div></section>';
      h += '<section class="card"><div class="card-head"><h3>' + icon('cart') + '购物车</h3><span class="muted">共 ' + Store.cartCount() + ' 件</span></div>';
      h += '<ul class="cart-list">';
      items.forEach(function (it) {
        var p = it.product;
        h += '<li class="cart-item">' + V.productImg(p, 56) +
          '<div class="cart-main"><strong>' + esc(p.name) + '</strong><span class="muted">' + esc(p.spec) + ' · ¥' + p.price + '</span></div>' +
          '<div class="qty"><button class="qty-btn" data-action="cart-dec" data-id="' + p.id + '">−</button><span>' + it.qty + '</span><button class="qty-btn" data-action="cart-inc" data-id="' + p.id + '">+</button></div>' +
          '<div class="cart-sub">¥' + it.subtotal.toFixed(2) + '</div>' +
          '<button class="icon-btn danger" data-action="cart-remove" data-id="' + p.id + '">' + icon('trash') + '</button></li>';
      });
      h += '</ul>';
      h += '<div class="cart-summary"><span>合计</span><strong>¥' + Store.cartTotal().toFixed(2) + '</strong></div>';
      h += '<div class="form-actions"><button class="btn btn-primary" data-action="cart-checkout">' + icon('check') + '去结算（模拟下单）</button></div>';
      h += '<p class="fineprint">当前为演示流程：不会真实扣款，也不会生成物流。</p></section>';
      return h;
    }

    // orders
    var orders = Store.getState().orders;
    if (!orders.length) return h + '<section class="card"><p class="empty-line">还没有订单。</p></section>';
    h += '<section class="card"><div class="card-head"><h3>' + icon('box') + '我的订单</h3></div>';
    orders.forEach(function (o) {
      h += '<div class="order-block"><div class="order-head"><strong>' + esc(o.id) + '</strong><span class="muted">' + esc(o.date) + '</span><span class="chip chip-accent">' + esc(o.status) + '</span></div>';
      h += '<ul class="order-items">';
      o.items.forEach(function (it) { h += '<li>' + esc(it.name) + ' × ' + it.qty + ' <span class="muted">¥' + (it.price * it.qty).toFixed(2) + '</span></li>'; });
      h += '</ul><div class="order-total">合计 <strong>¥' + o.total.toFixed(2) + '</strong></div></div>';
    });
    h += '</section>';
    return h;
  };

  A['shop-tab'] = function (el) { V._shopTab = el.dataset.tab; window.render(); };
  A['shop-cat'] = function (el) { V._shopCat = el.dataset.cat; window.render(); };
  A['shop-species'] = function (el) { V._shopSpecies = el.dataset.species; window.render(); };

  A['cart-add'] = function (el) {
    var p = Store.productById(el.dataset.id);
    if (!p) return;
    Store.cartAdd(p.id, 1);
    UI.toast('已加入购物车：' + p.name);
    window.render();
  };
  A['cart-inc'] = function (el) { var c = Store.getState().carts.find(function (x) { return x.productId === el.dataset.id; }); Store.cartSetQty(el.dataset.id, (c ? c.qty : 0) + 1); window.render(); };
  A['cart-dec'] = function (el) { var c = Store.getState().carts.find(function (x) { return x.productId === el.dataset.id; }); Store.cartSetQty(el.dataset.id, (c ? c.qty : 1) - 1); window.render(); };
  A['cart-remove'] = function (el) { Store.cartRemove(el.dataset.id); UI.toast('已移出购物车'); window.render(); };

  A['cart-checkout'] = function () {
    var order = Store.checkout();
    if (!order) return;
    var h = '<div class="modal-body"><h3 class="modal-title">' + icon('check') + '模拟下单成功</h3>' +
      '<p class="modal-text">订单号 <strong>' + esc(order.id) + '</strong> · 合计 <strong>¥' + order.total.toFixed(2) + '</strong></p>' +
      '<ul class="order-items">';
    order.items.forEach(function (it) { h += '<li>' + esc(it.name) + ' × ' + it.qty + ' <span class="muted">¥' + (it.price * it.qty).toFixed(2) + '</span></li>'; });
    h += '</ul><p class="fineprint">这是演示下单：没有接支付与物流。订单已记入「我的订单」。</p>' +
      '<div class="modal-actions"><button class="btn btn-primary" data-action="modal-close">知道了</button></div></div>';
    UI.openModal(h);
    V._shopTab = 'orders';
    window.render();
  };

  A['product-detail'] = function (el) {
    var p = Store.productById(el.dataset.id);
    if (!p) return;
    var h = '<div class="modal-body">';
    h += '<div class="pd-head">' + V.productImg(p, 96) + '<div><h3 class="modal-title">' + esc(p.name) + '</h3><div class="muted">' + esc(p.brand || '') + ' · ' + esc(p.spec) + '</div><div class="price big">¥' + p.price + '</div></div></div>';
    h += '<p class="modal-text">' + esc(p.desc) + '</p>';
    h += '<dl class="field-grid">';
    h += '<div><dt>适用</dt><dd>' + p.species.map(function (s) { return Seed.SPECIES[s]; }).join(' / ') + '</dd></div>';
    h += '<div><dt>功效标签</dt><dd>' + p.goals.map(function (g) { return Seed.GOAL_LABELS[g] || g; }).join('、') + '</dd></div>';
    h += '<div><dt>主要成分</dt><dd>' + esc(p.ingredients.join('、')) + '</dd></div>';
    if (p.kcal) h += '<div><dt>热量</dt><dd>' + p.kcal + ' kcal / 100g</dd></div>';
    if (p.protein) h += '<div><dt>粗蛋白 / 粗脂肪</dt><dd>' + p.protein + '% / ' + (p.fat || '—') + '%</dd></div>';
    h += '</dl>';
    h += '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">关闭</button><button type="button" class="btn btn-primary" data-action="cart-add-modal" data-id="' + p.id + '">' + icon('cart') + '加入购物车</button></div>';
    h += '</div>';
    UI.openModal(h, { wide: true });
  };

  A['cart-add-modal'] = function (el) {
    var p = Store.productById(el.dataset.id);
    Store.cartAdd(p.id, 1);
    UI.closeModal();
    UI.toast('已加入购物车：' + p.name);
    window.render();
  };
})();
