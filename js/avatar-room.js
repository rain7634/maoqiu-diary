/* 数字分身 · 全屏互动房间 v3：
   - 世界坐标 1280×720（与 2560×1440 背景图 16:9 对应），cover 映射到视口；宠物只能走在地板区域
   - 场景层全部由代码实时渲染：窗外天色 / 日月 / 云 / 雨雪雷风、光束与地板光斑、浮尘、夜色与灯光、风铃摆动
   - 宠物：CatCursor 动画（Canvas）；互动动画：喂食 / 洗澡 / 玩耍（毛线球物理）/ 摸摸；自主行为 AI
   - 环境：RoomEnv（真实时间天气 + 手动演示） */
window.AvatarRoom = (function () {
  var meadow=null, loading=null, generation=0;
  var mode='walk', game=null, wins=0;
  var tips={walk:'点击散步 · 拖动环视 · 点宠物互动',toss:'点击瞄准 · 按住向前划，松手抛球',chase:'点草地放飞蝴蝶，让它追一追'};
  var exploreAt=0,restUntil=0,restAction='',fieldScale=1.88;
  function changeMode(next){
    if(meadow){meadow.yard.cancel();meadow.walk.stop();exploreAt=performance.now()+7000;restUntil=0}
    stageEl.classList.toggle('aiming',next==='toss');
    if(game){game=null;routeTarget=null;finishAction()}
    mode=next;
    stageEl.querySelectorAll('[data-outing]').forEach(function(b){
      b.setAttribute('aria-pressed',String(b.dataset.outing===mode));
    });
    stageEl.querySelector('.room-tip').textContent=tips[mode];
  }
  function fieldControls(){
    var bar=document.createElement('div');
    bar.className='field-games';
    bar.setAttribute('role','group');bar.setAttribute('aria-label','草地玩法');
    bar.innerHTML='<button data-outing="walk">散步</button><button data-outing="toss">抛球</button><button data-outing="chase">追蝶</button><span hidden aria-live="polite"></span>';
    bar.onclick=function(e){
      var next=e.target.dataset.outing;
      if(!next)return;
      if(away){toast('等它回来再玩吧');return}
      cancelAuto();
      if(busy&&!game){toast('等它忙完再玩吧');return}
      closePetPop();changeMode(next);
      brain.nextAt=performance.now()+8000;
    };
    stageEl.appendChild(bar);wins=0;
  }
  function playOutside(ground){
    if(!ground){toast('点一下前面的草地吧');return}
    if(mode==='walk'){movePetTo(ground.x,ground.y,true);return}
    var goal=ground;
    game={kind:mode,start:{x:lastPet.x,y:lastPet.y},time:0,done:0,goal:goal};
    busy=true;actKind='field:'+mode;
    routeTarget=null;
  }
  function updateGame(p,dt){
    if(!game)return;
    game.time+=dt;
    if(!game.started && game.time>=(game.kind==='toss' ? .32 : .04)){
      game.started=true;movePetTo(game.goal.x,game.goal.y,false);
    }
    if(game.done){
      game.done+=dt;
      if(game.done>=1){game=null;finishAction()}
      return;
    }
    var end=meadow.walk.world(game.goal.x,game.goal.y);
    if(game.time>(game.goal.duration||.82) && Math.hypot(p.wx-end.x,p.wz-end.z)<.83){
      meadow.walk.stop();
      game.done=.01;
      wins++;Garden.remember(game.kind);
      var score=stageEl.querySelector('.field-games span');
      score.hidden=true;score.textContent='成功 '+wins+' 次';
      say(game.kind==='toss'?'接到啦！':'追上啦！',1250);
      trigger('meow');
      for(var n=0;n<7;n++)spawn('sparkle',p.x+Math.random()*150-75,p.y-100-Math.random()*80);
    }else if(game.time>14){
      game=null;finishAction();toast('差一点，换个位置再试试');
    }
  }
  function releaseField(){
    if(game){game=null;routeTarget=null;finishAction()}
    generation++;
    if(meadow){
      meadow.dispose();routeTarget=null;lastPet=null;
      if(stageEl)stageEl.classList.remove('aiming');
    }
    meadow=null;
  }
  function loadField(){
    if(!loading) loading=['three/build/three.min','anime-meadow/field','anime-meadow/maps'].reduce(function(chain,file){
      return chain.then(function(){return new Promise(function(resolve,reject){
        var script=document.createElement('script');
        script.src='vendor/'+file+'.js';script.onload=resolve;script.onerror=reject;
        document.head.appendChild(script);
      })});
    },Promise.resolve()).catch(function(err){loading=null;throw err});
    return loading;
  }
  async function chooseScene(outdoor,remember){
    releaseField();
    var id=generation;
    var pick=stageEl.querySelector('.scene-pick');
    var tip=stageEl.querySelector('.room-tip');
    stageEl.classList.remove('outdoor');worldEl.style.visibility='';
    fxCv.style.transform='';fx=[];fxDirty=true;
    renderProps();
    if(ball.active)hideHomeBall(true);
    if(actKind==='feed')setBowlFood(true);
    stageEl.querySelector('.camera-tools').hidden=true;
    pick.textContent='去 3D 草地';
    tip.textContent='点地板走动 · 点宠物互动';
    resize();
    if(remember)try{localStorage.setItem('pet.scene',outdoor?'field':'house')}catch(e){}
    if(!outdoor)return;
    function failed(){
      if(id!==generation||!alive())return;
      chooseScene(false,false);toast('3D 场景未能加载，已返回小屋。请检查浏览器硬件加速。');
    }
    pick.textContent='加载草地…';
    try{
      await loadField();
      if(id!==generation||!alive())return;
      meadow=Meadow(stageEl,onWorldPointerDown,failed,lastPet||mem,function(){return mode},{
        toast:toast,say:say,changeMode:changeMode,allowed:function(){return !away&&(!busy||!!game)},
        love:function(where){
          if(busy||away||!lastPet)return;
          exploreAt=performance.now()+6500;restUntil=0;meadow.walk.stop();
          doLove();trigger(where==='head'?'pawLeft':'purr360');
        }
      });
      fieldScale=petScale();routeTarget=null;
      pctx.clearRect(0,0,canvas.width,canvas.height);
      stageEl.classList.add('outdoor');
      stageEl.querySelectorAll('.prop-wrap').forEach(function(el){el.style.visibility='hidden'});
      stageEl.querySelector('.camera-tools').hidden=false;
      pick.textContent='回到小屋';
      changeMode('walk');
    }catch(err){console.error(err);failed()}
  }
  function sceneControls(){
    var box=document.createElement('div');
    box.className='scene-tools';
    box.innerHTML='<button class="scene-pick"></button><button data-action="room-env-toggle">天气</button><button class="pet-info">互动</button><div class="camera-tools" hidden><button aria-label="放大">＋</button><button>复位</button><button aria-label="缩小">－</button></div>';
    stageEl.appendChild(box);fieldControls();
    box.firstChild.onclick=function(){chooseScene(!meadow,true)};
    box.querySelector('.pet-info').onclick=togglePetPop;
    box.querySelector('.camera-tools').onclick=function(e){
      if(!meadow)return;
      if(e.target.tagName!=='BUTTON')return;
      if(e.target.textContent==='复位')meadow.reset();
      else meadow.zoom(e.target.textContent==='＋' ? .82 : 1.22);
    };
    var outdoor=true;
    try{outdoor=localStorage.getItem('pet.scene')!=='house'}catch(e){}
    chooseScene(outdoor,false);
  }
  var propsVisible=false;
  function followField(p,dt){
    updateGame(p,dt);
    var a=meadow.frame(p,dt,envFrame,away,game);
    if(!a.k){worldEl.style.visibility="hidden";return}worldEl.style.visibility="";
    s=a.k;ox=a.x-p.x*s;oy=a.y-p.y*s;
    applyWorldTransform();
    stageEl.querySelectorAll('.room-marker[data-x]').forEach(function(el){
      var b=meadow.project(+el.dataset.x,+el.dataset.y);
      el.style.left=(b.x-ox)/s+'px';el.style.top=(b.y-oy)/s+'px';
    });
    if(!actKind && !propsVisible)return;
    propsVisible=!!actKind;
    stageEl.querySelectorAll('.prop-wrap').forEach(function(el){
      var key=el.dataset.prop;
      var shown=(key===actKind && !ball.active) || (key==='clean'&&actKind==='bath');
      el.style.visibility=shown?'visible':'hidden';
      if(shown){
        var pt=propPos(key),b=meadow.project(pt.x,pt.y);
        el.style.left=(b.x-ox)/s+'px';el.style.top=(b.y-oy)/s+'px';
      }
    });
  }
  var WW = 1280, WH = 720;
  var FLOOR = { xMin: 84, xMax: 1196, yTop: 456, yBottom: 704 };
  // 窗户可见玻璃区域（按 2560×1440 底图实测：两侧窗帘束起，玻璃呈沙漏形），世界坐标
  var WIN = { x: 40, y: 26, w: 171, h: 346 };
  var WIN_POLY = [[106, 28], [150, 28], [156, 60], [162, 100], [172, 140], [182, 180], [196, 220], [209, 250], [210, 280], [203, 310], [198, 340], [196, 372], [60, 372], [52, 340], [47, 310], [40, 280], [43, 250], [58, 220], [72, 180], [84, 140], [92, 100], [98, 60]];
  var PET_SCALE_BASE = 1.85;
  var STAGE_SCALE = { baby: 0.86, kid: 0.96, adult: 1.06 };
  var R = window.RoomIcons;

  var PROPS = [
    { key: 'feed', hint: '食盆 · 点它喂食', x: 372, y: 600, icon: 'propBowl', layer: 'back' },
    { key: 'bed', hint: '小窝 · 点它回窝休息', x: 1150, y: 590, icon: 'propBed', layer: 'back' },
    { key: 'play', hint: '毛线球 · 点它玩耍', x: 1052, y: 682, icon: 'propYarn', layer: 'back' },
    { key: 'clean', hint: '浴盆 · 点它洗澡', x: 940, y: 604, icon: 'propTub', layer: 'front' }
  ];
  var GROW_TABS = [['school', '上学', 'book'], ['work', '打工', 'briefcase'], ['travel', '旅行', 'map']];
  var TAB_TITLES = { tasks: '今日任务', shop: '小卖部', bag: '背包', grow: '成长' };

  var LINES_LOVE_CAT = ['喵～', '呼噜呼噜…', '蹭蹭你', '喵？', '摸摸头～', '最喜欢你了'];
  var LINES_LOVE_DOG = ['汪！', '摇尾巴～', '嘿嘿嘿', '再摸摸我嘛', '蹭蹭你', '汪汪！'];
  var LINES_FEED = ['好吃！真香～', '吧唧吧唧…', '谢谢投喂！', '还想再来一口'];
  var LINES_CLEAN = ['洗香香啦～', '舒服多了！', '清清爽爽的～'];
  var LINES_PLAY = ['好开心！', '再来一次嘛～', '玩不够！'];

  var esc = function (s) { return Store.esc(s); };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  /* ---------- 模块级状态 ---------- */
  var mem = { petId: null, x: 640, y: 606 };
  var stageEl = null, worldEl = null, propsBack = null, propsFront = null;
  var canvas = null, ctx = null, pctx = null, kPet = 1;
  var sceneCv = null, sctx = null, kScene = 1;
  var fxCv = null, fctx = null, kFx = 1;
  var tintEl = null, lampEl = null, flashEl = null, mobileEl = null;
  var bubbleEl = null, toastEl = null, drawerEl = null, awayEl = null, awayTagEl = null;
  var cat = null, W = 0, H = 0, s = 1, ox = 0, oy = 0;
  var raf = 0, lastTs = 0, lastPet = null, lastScale = 0;
  var currentPetId = null, currentCoat = '', petName = '', species = 'cat';
  var bubbleTimer = 0, toastTimer = 0, tickTimer = 0, sayTimer = 0, sayBusy = false, sayQueue = [];
  var drawerTab = null, growTab = 'school', shopTab = 'food';
  var petPopEl = null, petPopOpen = false, awayMenuEl = null;
  var resizeBound = false, envBound = false;
  var portrait = false, camX = 640;
  var envFrame = null;

  /* 动作 / 自主行为状态 */
  var busy = false, actKind = '', actToken = 0, away = false;
  var brain = { nextAt: 0, cd: {} };
  var mods = { eat: false, shake: false, groom: false };
  var fx = [];
  var ball = { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0 };
  var lightning = { flash: 0, nextAt: 0 };

  var A = window.Actions || (window.Actions = {});
  function alive() { return !!(stageEl && stageEl.isConnected && currentPetId); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function propPos(key) { for (var i = 0; i < PROPS.length; i++) if (PROPS[i].key === key) return PROPS[i]; return null; }

  /* ---------- 画布 / 布局 ---------- */
  // Keep a local drawing surface around the feet. The rig can cross any world edge.
  var spriteW=576, spriteH=512, anchorX=288, anchorY=354;
  var routeTarget=null, sceneDirty=true, fxDirty=true;
  function sizeCanvas(cv) {
    if(cv===canvas){
      var ratio=clamp(Math.max(H/620,devicePixelRatio),1.25,2);
      cv.width=Math.round(spriteW*ratio);cv.height=Math.round(spriteH*ratio);
      cv.style.width=spriteW+'px';cv.style.height=spriteH+'px';
      return cv.width/spriteW;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.round(WW * s * dpr), ch = Math.round(WH * s * dpr);
    var capW = 2400;
    if (cw > capW) { var f = capW / cw; cw = Math.round(cw * f); ch = Math.round(ch * f); }
    cv.width = Math.max(1, cw); cv.height = Math.max(1, ch);
    return cv.width / WW;
  }
  function applyWorldTransform() {
    if (worldEl) worldEl.style.transform = 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
  }
  function resize() {
    if (!stageEl) return;
    W = stageEl.clientWidth || window.innerWidth;
    H = stageEl.clientHeight || window.innerHeight;
    portrait = (W / H) < 0.95;
    if (portrait) {
      // 竖屏：镜头放大到 520 世界像素宽并跟随宠物，房间贴底，上方留给 HUD
      s = Math.min(1.02, Math.max(0.72, W / 520));
      var padB = Math.min(96, Math.max(70, H * 0.11));
      oy = H - WH * s - padB;
      var half = W / (2 * s);
      if (half * 2 >= WW) { ox = (W - WW * s) / 2; }
      else { camX = clamp(camX || 640, half, WW - half); ox = W / 2 - camX * s; }
    } else {
      s = Math.max(W / WW, H / WH);
      ox = (W - WW * s) / 2; oy = (H - WH * s) / 2;
    }
    applyWorldTransform();
    if (canvas) kPet = sizeCanvas(canvas);
    if (sceneCv) kScene = sizeCanvas(sceneCv);
    if (fxCv) kFx = sizeCanvas(fxCv);
    if (cat) { try { cat.setBounds(WW, WH); cat.setScale(petScale()); } catch (e) {} }
  }
  function walkBounds() {
    if (meadow) return {xMin:-914,xMax:2778,yMin:123,yMax:1494};
    if (portrait) return { xMin: FLOOR.xMin + 40, xMax: FLOOR.xMax - 40, yMin: FLOOR.yTop, yMax: FLOOR.yBottom };
    var vx0 = (0 - ox) / s, vx1 = (W - ox) / s, vy0 = (0 - oy) / s, vy1 = (H - oy) / s;
    return {
      xMin: Math.max(FLOOR.xMin, vx0 + 70), xMax: Math.min(FLOOR.xMax, vx1 - 70),
      yMin: Math.max(FLOOR.yTop, vy0 + 6), yMax: Math.min(FLOOR.yBottom, vy1 - 6)
    };
  }
  function toWorld(clientX, clientY) {
    var r = stageEl.getBoundingClientRect();
    return { x: (clientX - r.left - ox) / s, y: (clientY - r.top - oy) / s };
  }
  function petScale() {
    if (!currentPetId) return PET_SCALE_BASE;
    return Math.round(PET_SCALE_BASE * Garden.read().look.size * 1000) / 1000;
  }

  /* ---------- 气泡 / 提示 / 标记 ---------- */
  function positionBubble() {
    if (!bubbleEl || !lastPet) return;
    var sx = ox + lastPet.x * s;
    var sy = oy + (lastPet.y - 100 * lastPet.scale) * s - 10;
    bubbleEl.style.left = clamp(sx, 90, W - 90) + 'px';
    bubbleEl.style.top = clamp(sy, 56, H - 20) + 'px';
  }
  function say(text, ms) {
    if (!text) return;
    sayQueue.push({ text: text, ms: ms || 2200 });
    if (!sayBusy) nextSay();
  }
  function nextSay() {
    if (!sayQueue.length) { sayBusy = false; return; }
    sayBusy = true;
    var item = sayQueue.shift();
    if (bubbleEl) {
      bubbleEl.textContent = item.text;
      positionBubble();
      bubbleEl.classList.add('show');
    }
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      if (bubbleEl) bubbleEl.classList.remove('show');
      setTimeout(nextSay, 180);
    }, item.ms);
  }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toastEl) toastEl.classList.remove('show'); }, 2400);
  }
  function showMarker(x, y) {
    var mx=x,my=y;
    if(meadow){
      var a=meadow.project(x,y);
      x=(a.x-ox)/s;y=(a.y-oy)/s;
    }
    if (!worldEl) return;
    var m = document.createElement('div');
    m.className = 'room-marker';if(meadow){m.dataset.x=mx;m.dataset.y=my}
    m.style.left = x + 'px';
    m.style.top = y + 'px';
    worldEl.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 650);
  }

  /* ================================================================
     粒子特效（fxCanvas）
     ================================================================ */
  function spawn(type, x, y, o) {
    o = o || {};
    var p = { type: type, x: x, y: y, vx: 0, vy: 0, g: 0, life: 0, max: 1.4, size: 14, rot: 0 };
    if (type === 'heart') { p.vx = (Math.random() - 0.5) * 26; p.vy = -34 - Math.random() * 26; p.max = 1.4; p.size = o.size || (12 + Math.random() * 7); }
    else if (type === 'crumb') { p.vx = (Math.random() - 0.5) * 80; p.vy = -30 - Math.random() * 40; p.g = 340; p.max = 0.75; p.size = 3 + Math.random() * 2; }
    else if (type === 'bubble') { p.vx = (Math.random() - 0.5) * 22; p.vy = -36 - Math.random() * 32; p.max = 1.8; p.size = 5 + Math.random() * 9; }
    else if (type === 'splash') { p.vx = (Math.random() - 0.5) * 120; p.vy = -80 - Math.random() * 70; p.g = 440; p.max = 0.8; p.size = 3 + Math.random() * 2.5; }
    else if (type === 'sparkle') { p.vx = (Math.random() - 0.5) * 34; p.vy = -16 - Math.random() * 22; p.max = 0.95; p.size = o.size || 12; }
    else if (type === 'zzz') { p.vx = 14 + Math.random() * 8; p.vy = -26; p.max = 2.2; p.size = 15; }
    fx.push(p);
    if (fx.length > 170) fx.shift();
  }
  function updateFx(dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var p = fx[i];
      p.life += dt;
      if (p.life >= p.max) { fx.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  function heartPath(c, x, y, sz) {
    c.beginPath();
    c.moveTo(x, y + sz * 0.32);
    c.bezierCurveTo(x - sz * 0.95, y - sz * 0.28, x - sz * 0.42, y - sz * 0.95, x, y - sz * 0.42);
    c.bezierCurveTo(x + sz * 0.42, y - sz * 0.95, x + sz * 0.95, y - sz * 0.28, x, y + sz * 0.32);
    c.closePath();
  }
  function drawFx(now) {
    if (!fctx || (!fx.length && !fxDirty)) return;
    fxDirty=fx.length>0;
    fctx.setTransform(kFx, 0, 0, kFx, 0, 0);
    fctx.clearRect(0, 0, WW, WH);
    if(meadow && lastPet){
      var left=lastPet.x-WW/2,top=lastPet.y-WH*.68;
      fxCv.style.transform='translate('+left+'px,'+top+'px)';
      fctx.translate(-left,-top);
    }else fxCv.style.transform='';
    for (var i = 0; i < fx.length; i++) {
      var p = fx[i];
      var q = p.life / p.max;
      var a = q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 0.85;
      if (a <= 0) continue;
      if (p.type === 'heart') {
        fctx.fillStyle = 'rgba(232,92,104,' + (a * 0.95).toFixed(3) + ')';
        heartPath(fctx, p.x, p.y, p.size);
        fctx.fill();
      } else if (p.type === 'crumb') {
        fctx.fillStyle = 'rgba(150,96,46,' + a.toFixed(3) + ')';
        fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 6.283); fctx.fill();
      } else if (p.type === 'bubble') {
        fctx.fillStyle = 'rgba(200,235,246,' + (a * 0.42).toFixed(3) + ')';
        fctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.95).toFixed(3) + ')';
        fctx.lineWidth = 2;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 6.283); fctx.fill(); fctx.stroke();
        fctx.fillStyle = 'rgba(255,255,255,' + (a * 0.9).toFixed(3) + ')';
        fctx.beginPath(); fctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.32, p.size * 0.22, 0, 6.283); fctx.fill();
      } else if (p.type === 'splash') {
        fctx.fillStyle = 'rgba(150,214,240,' + a.toFixed(3) + ')';
        fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 6.283); fctx.fill();
      } else if (p.type === 'sparkle') {
        fctx.fillStyle = 'rgba(255,224,130,' + a.toFixed(3) + ')';
        var sz = p.size * (0.6 + 0.4 * Math.sin(q * Math.PI));
        fctx.beginPath();
        fctx.moveTo(p.x, p.y - sz);
        fctx.quadraticCurveTo(p.x + sz * 0.2, p.y - sz * 0.2, p.x + sz, p.y);
        fctx.quadraticCurveTo(p.x + sz * 0.2, p.y + sz * 0.2, p.x, p.y + sz);
        fctx.quadraticCurveTo(p.x - sz * 0.2, p.y + sz * 0.2, p.x - sz, p.y);
        fctx.quadraticCurveTo(p.x - sz * 0.2, p.y - sz * 0.2, p.x, p.y - sz);
        fctx.fill();
      } else if (p.type === 'zzz') {
        fctx.font = 'bold ' + Math.round(p.size * (1 + q * 0.4)) + 'px "Microsoft YaHei", sans-serif';
        fctx.fillStyle = 'rgba(110,116,140,' + (a * 0.92).toFixed(3) + ')';
        fctx.fillText('Z', p.x, p.y);
      }
    }
  }

  /* ================================================================
     场景渲染（sceneCanvas）：窗外天色、天气、光束、浮尘、毛线球
     ================================================================ */
  var PAL = {
    night: { skyTop: [16, 27, 64], skyBot: [45, 62, 110], sun: [245, 239, 200], light: [160, 186, 255], cloud: [96, 110, 150], beam: 0.10, tint: [18, 28, 66], tintA: 0.30, lamp: 1 },
    dawn: { skyTop: [150, 185, 225], skyBot: [255, 214, 160], sun: [255, 216, 155], light: [255, 204, 150], cloud: [255, 228, 210], beam: 0.26, tint: [255, 170, 110], tintA: 0.06, lamp: 0.25 },
    day: { skyTop: [116, 196, 236], skyBot: [214, 240, 250], sun: [255, 246, 190], light: [255, 242, 196], cloud: [255, 255, 255], beam: 0.20, tint: [255, 245, 215], tintA: 0.03, lamp: 0 },
    dusk: { skyTop: [110, 95, 170], skyBot: [255, 170, 120], sun: [255, 152, 92], light: [255, 172, 105], cloud: [222, 156, 156], beam: 0.24, tint: [255, 120, 60], tintA: 0.11, lamp: 0.5 }
  };
  var STOPS = [[0, 'night'], [4.8, 'night'], [6.3, 'dawn'], [8.2, 'day'], [16.4, 'day'], [18.2, 'dusk'], [19.9, 'night'], [24, 'night']];

  function mixRgb(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function paletteAt(hour, weather) {
    var i = 0;
    while (i < STOPS.length - 2 && hour >= STOPS[i + 1][0]) i++;
    var s0 = STOPS[i], s1 = STOPS[i + 1];
    var a = PAL[s0[1]], b = PAL[s1[1]];
    var t = s1[0] === s0[0] ? 0 : clamp((hour - s0[0]) / (s1[0] - s0[0]), 0, 1);
    var out = {
      skyTop: mixRgb(a.skyTop, b.skyTop, t), skyBot: mixRgb(a.skyBot, b.skyBot, t),
      sun: mixRgb(a.sun, b.sun, t), light: mixRgb(a.light, b.light, t), cloud: mixRgb(a.cloud, b.cloud, t),
      beam: lerp(a.beam, b.beam, t), tint: mixRgb(a.tint, b.tint, t), tintA: lerp(a.tintA, b.tintA, t), lamp: lerp(a.lamp, b.lamp, t)
    };
    var grey = null, skyMix = 0, beamK = 1, addTint = null, addA = 0;
    if (weather === 'cloudy') { grey = [186, 192, 200]; skyMix = 0.5; beamK = 0.5; }
    else if (weather === 'rain') { grey = [112, 126, 144]; skyMix = 0.62; beamK = 0.25; addTint = [30, 45, 70]; addA = 0.10; }
    else if (weather === 'snow') { grey = [206, 216, 228]; skyMix = 0.55; beamK = 0.42; addTint = [230, 240, 255]; addA = 0.05; }
    else if (weather === 'thunder') { grey = [72, 82, 104]; skyMix = 0.72; beamK = 0.14; addTint = [20, 26, 44]; addA = 0.16; }
    else if (weather === 'wind') { beamK = 0.85; }
    if (grey) { out.skyTop = mixRgb(out.skyTop, grey, skyMix); out.skyBot = mixRgb(out.skyBot, grey, skyMix); out.light = mixRgb(out.light, [235, 238, 240], 0.4); }
    out.beam *= beamK;
    if (addTint) { out.tint = mixRgb(out.tint, addTint, 0.6); out.tintA = Math.max(out.tintA, addA); }
    return out;
  }

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  var STARS = [], DROPS = [], FLAKES = [], DUST = [];
  (function seedArrays() {
    var seed = 7;
    function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 16; i++) STARS.push({ x: r(), y: r() * 0.62, r: 0.6 + r() * 1.3, ph: r() * 6.28 });
    for (var j = 0; j < 26; j++) DROPS.push({ x: r(), sp: 400 + r() * 220, off: r() });
    for (var k = 0; k < 22; k++) FLAKES.push({ x: r(), sp: 38 + r() * 50, off: r(), sw: 8 + r() * 14, r: 1.2 + r() * 1.5 });
    for (var m = 0; m < 24; m++) DUST.push({ x: 110 + r() * 560, y: 150 + r() * 470, sp: 3 + r() * 8, ph: r() * 6.28, r: 1 + r() * 1.4 });
  })();

  function drawCloud(g, cx, cy, sc, color, alpha) {
    g.fillStyle = rgba(color, alpha);
    g.beginPath();
    g.arc(cx, cy, 13 * sc, 0, 6.283);
    g.arc(cx + 16 * sc, cy - 6 * sc, 16 * sc, 0, 6.283);
    g.arc(cx + 35 * sc, cy, 12 * sc, 0, 6.283);
    g.rect(cx, cy, 35 * sc, 13 * sc);
    g.fill();
  }

  function drawWindow(g, pal, env, now, hour) {
    var nightF = env.period === 'night' ? 1 : (env.period === 'dusk' || env.period === 'dawn' ? 0.3 : 0);
    g.save();
    rr(g, WIN.x, WIN.y, WIN.w, WIN.h, 12);
    g.clip();
    var grad = g.createLinearGradient(0, WIN.y, 0, WIN.y + WIN.h);
    grad.addColorStop(0, rgba(pal.skyTop, 0.62));
    grad.addColorStop(1, rgba(pal.skyBot, 0.62));
    g.fillStyle = grad;
    g.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);

    /* 星星（夜） */
    if (nightF > 0.05) {
      for (var i = 0; i < STARS.length; i++) {
        var st = STARS[i];
        var tw = 0.55 + 0.45 * Math.sin(now / 700 + st.ph);
        g.fillStyle = 'rgba(255,250,225,' + (nightF * tw * 0.9).toFixed(3) + ')';
        g.beginPath(); g.arc(WIN.x + st.x * WIN.w, WIN.y + st.y * WIN.h, st.r, 0, 6.283); g.fill();
      }
    }

    /* 太阳 / 月亮 */
    var sunVis = ({ clear: 1, cloudy: 0.4, rain: 0, snow: 0.25, thunder: 0, wind: 0.7 })[env.weather] || 1;
    var discCol = null, dx = 0, dy = 0;
    if (hour >= 5.5 && hour <= 19.5) {
      var tt = clamp((hour - 6) / 13, 0, 1);
      dx = WIN.x + 24 + tt * (WIN.w - 48);
      dy = WIN.y + WIN.h - 26 - Math.sin(Math.PI * tt) * (WIN.h * 0.66);
      discCol = pal.sun;
    } else if (hour > 19.5 || hour < 5.5) {
      var hh = hour < 12 ? hour + 24 : hour;
      var tm = clamp((hh - 19) / 11.5, 0, 1);
      dx = WIN.x + 24 + tm * (WIN.w - 48);
      dy = WIN.y + WIN.h - 26 - Math.sin(Math.PI * tm) * (WIN.h * 0.58);
      discCol = pal.sun;
    }
    if (discCol) {
      var vis = nightF > 0.5 ? (env.weather === 'clear' || env.weather === 'wind' ? 0.95 : 0.35) : sunVis;
      if (vis > 0.02) {
        var glow = g.createRadialGradient(dx, dy, 2, dx, dy, 46);
        glow.addColorStop(0, rgba(discCol, 0.5 * vis));
        glow.addColorStop(1, rgba(discCol, 0));
        g.fillStyle = glow;
        g.fillRect(dx - 50, dy - 50, 100, 100);
        g.fillStyle = rgba(discCol, vis);
        g.beginPath(); g.arc(dx, dy, nightF > 0.5 ? 11 : 14, 0, 6.283); g.fill();
        if (nightF > 0.5) {
          g.fillStyle = rgba(pal.skyTop, 0.92);
          g.beginPath(); g.arc(dx + 5, dy - 3, 10, 0, 6.283); g.fill();
        }
      }
    }

    /* 云 */
    var cloudiness = ({ clear: 0.4, cloudy: 1, rain: 1.1, snow: 0.9, thunder: 1.15, wind: 0.85 })[env.weather] || 0.4;
    var cloudCount = env.weather === 'clear' ? 2 : 3;
    var cloudSpeed = 5 + env.wind * 26;
    for (var c = 0; c < cloudCount; c++) {
      var span = WIN.w + 120;
      var cxp = WIN.x - 70 + ((c * 96 + (now / 1000) * cloudSpeed * (0.7 + c * 0.22)) % span);
      var cyp = WIN.y + 34 + c * 38;
      drawCloud(g, cxp, cyp, 0.8 + c * 0.14, pal.cloud, 0.82 * Math.min(1, cloudiness + 0.1));
    }

    /* 雨 */
    if (env.weather === 'rain' || env.weather === 'thunder') {
      g.strokeStyle = 'rgba(205,228,246,0.72)';
      g.lineWidth = 1.7;
      g.lineCap = 'round';
      for (var d = 0; d < DROPS.length; d++) {
        var dr = DROPS[d];
        var yLoop = WIN.h + 30;
        var py = WIN.y - 20 + ((dr.off * yLoop + (now / 1000) * dr.sp) % yLoop);
        var px = WIN.x + dr.x * WIN.w;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - 3, py + 12); g.stroke();
      }
    }

    /* 雪 */
    if (env.weather === 'snow') {
      g.fillStyle = 'rgba(255,255,255,0.92)';
      for (var f2 = 0; f2 < FLAKES.length; f2++) {
        var fl = FLAKES[f2];
        var yl = WIN.h + 20;
        var fy = WIN.y - 10 + ((fl.off * yl + (now / 1000) * fl.sp) % yl);
        var fx2 = WIN.x + fl.x * WIN.w + Math.sin(now / 900 + fl.off * 20) * fl.sw;
        g.beginPath(); g.arc(fx2, fy, fl.r, 0, 6.283); g.fill();
      }
    }

    /* 风：掠过的淡色风痕 */
    if (env.weather === 'wind' || env.wind > 0.7) {
      g.strokeStyle = 'rgba(255,255,255,0.38)';
      g.lineWidth = 2;
      for (var w2 = 0; w2 < 3; w2++) {
        var wy = WIN.y + 60 + w2 * 62 + Math.sin(now / 700 + w2) * 8;
        var wx = WIN.x - 40 + ((now / 1000) * (120 + w2 * 30) + w2 * 90) % (WIN.w + 80);
        g.beginPath();
        g.moveTo(wx, wy);
        g.quadraticCurveTo(wx + 24, wy - 8, wx + 52, wy);
        g.stroke();
      }
    }

    /* 雷暴：窗内闪光 */
    if (lightning.flash > 0.02) {
      g.fillStyle = 'rgba(255,255,255,' + (lightning.flash * 0.55).toFixed(3) + ')';
      g.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    }

    /* 玻璃反光 */
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.beginPath();
    g.moveTo(WIN.x + 20, WIN.y + WIN.h); g.lineTo(WIN.x + 90, WIN.y); g.lineTo(WIN.x + 130, WIN.y); g.lineTo(WIN.x + 60, WIN.y + WIN.h);
    g.closePath(); g.fill();
    g.restore();
  }

  function drawBeams(g, pal, env, now, hour) {
    var beam = pal.beam;
    if (beam < 0.02) return;
    var dayT = clamp((hour - 5.5) / 14, 0, 1);
    var arc = Math.sin(Math.PI * dayT);
    var far = lerp(470, 210, arc);
    var patchL = WIN.x + WIN.w - 40 + far * 0.32;
    var patchR = patchL + 190 + far * 0.34;
    var py1 = FLOOR.yTop + 26;
    var py2 = FLOOR.yTop + 140;
    var topY = WIN.y + 24;

    g.save();
    var lg = g.createLinearGradient(0, topY, 0, py2 + 40);
    lg.addColorStop(0, rgba(pal.light, Math.min(0.42, beam * 1.15)));
    lg.addColorStop(0.55, rgba(pal.light, beam * 0.5));
    lg.addColorStop(1, rgba(pal.light, 0.02));
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(WIN.x + 16, topY);
    g.lineTo(WIN.x + WIN.w - 14, topY);
    g.lineTo(patchR, py2);
    g.lineTo(patchL, py1);
    g.closePath();
    g.fill();

    /* 地板光斑 */
    g.fillStyle = rgba(pal.light, Math.min(0.24, beam * 0.85));
    g.beginPath();
    g.moveTo(patchL, py1);
    g.lineTo(patchR, py2);
    g.lineTo(patchR + 86, py2 + 38);
    g.lineTo(patchL + 86, py1 + 38);
    g.closePath();
    g.fill();

    /* 浮尘 */
    var t = now / 1000;
    for (var i = 0; i < DUST.length; i++) {
      var m = DUST[i];
      var x = m.x + ((t * m.sp * (0.6 + env.wind)) % 240);
      if (x > 720) x -= 240;
      var y = m.y + Math.sin(t * 0.7 + m.ph) * 14;
      var tw = 0.5 + 0.5 * Math.sin(t * 1.6 + m.ph);
      g.fillStyle = rgba(pal.light, Math.min(0.6, beam * 1.9) * tw);
      g.beginPath(); g.arc(x, y, m.r, 0, 6.283); g.fill();
    }
    g.restore();
  }

  function drawBall(g) {
    if (!ball.active) return;
    var bx = ball.x, by = ball.y, bz = ball.z;
    if(meadow){var a=meadow.project(bx,by);bx=(a.x-ox)/s;by=(a.y-oy)/s;}
    g.save();
    g.fillStyle = 'rgba(60,40,20,0.16)';
    g.beginPath(); g.ellipse(bx, by, 16, 5.5, 0, 0, 6.283); g.fill();
    g.translate(bx, by - 16 - bz);
    g.rotate(ball.rot);
    g.fillStyle = '#e0644c'; g.strokeStyle = '#ffffff'; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 15, 0, 6.283); g.fill(); g.stroke();
    g.strokeStyle = '#ffe2c4'; g.lineWidth = 2.2;
    g.beginPath(); g.arc(-6, 0, 15, -0.9, 0.9); g.stroke();
    g.beginPath(); g.arc(6, 0, 15, 2.2, 4.0); g.stroke();
    g.restore();
  }

  function drawScene(now, dt, env) {
    if (!sctx || (meadow && !ball.active && !sceneDirty)) return;
    sceneDirty=!meadow || ball.active;
    sctx.setTransform(kScene, 0, 0, kScene, 0, 0);
    sctx.clearRect(0, 0, WW, WH);
    var pal = paletteAt(env.hour, env.weather);
    if(meadow){drawBall(sctx);return;}
    drawWindow(sctx, pal, env, now, env.hour);
    drawBeams(sctx, pal, env, now, env.hour);
    drawBall(sctx);
  }

  function updateLightning(now, env, dt) {
    lightning.flash = Math.max(0, lightning.flash - dt * 3.2);
    if (env.weather === 'thunder' && now > lightning.nextAt) {
      lightning.nextAt = now + 3200 + Math.random() * 5200;
      lightning.flash = 1;
    }
    if (flashEl) flashEl.style.opacity = String(Math.min(0.4, lightning.flash * 0.4));
  }

  function applyTint(env) {
    if (!tintEl || !env) return;
    var pal = paletteAt(env.hour, env.weather);
    tintEl.style.background = rgba(pal.tint, pal.tintA.toFixed(3));
    if (lampEl) lampEl.style.opacity = pal.lamp.toFixed(3);
  }

  function updateMobile(now, env) {
    if (!mobileEl) return;
    var ang = Math.sin(now / 1000 * (1.1 + env.wind * 1.5)) * (4 + env.wind * 20);
    ang += Math.sin(now / 430) * env.wind * 3;
    mobileEl.style.transform = 'rotate(' + ang.toFixed(2) + 'deg)';
  }

  /* ================================================================
     宠物绘制（CatCursor Canvas + 动作形变）
     ================================================================ */
  function drawPet(p, now) {
    if (!pctx) return;
    pctx.setTransform(kPet, 0, 0, kPet, 0, 0);
    pctx.clearRect(0, 0, spriteW, spriteH);
    if (away || !p) return;
    pctx.save();

    if(!meadow)canvas.style.transform='translate3d('+(p.x-anchorX)+'px,'+(p.y-anchorY)+'px,0)';
    var px = anchorX, py = anchorY;
    var rot = 0, ty = 0, sx = 1, sy = 1;
    if (mods.eat) {
      var ph = Math.sin(now / 105);
      ty = Math.abs(ph) * 3.2;
      rot = ph * 0.02;
      sy = 1 - Math.abs(ph) * 0.022;
    }
    if (mods.shake) rot = Math.sin(now / 36) * 0.055;
    if (mods.groom) { rot = Math.sin(now / 90) * 0.028; ty = Math.abs(Math.sin(now / 170)) * 1.4; }
    pctx.translate(px, py);
    pctx.rotate(rot);
    pctx.scale(sx, sy);
    pctx.translate(-px, -py - ty);
    // Pose yaw is relative to world +Z. Keep the controller's pose intact.
    var pose=p.pose;
    if(meadow && meadow.orbit){
      pose=Object.assign({},pose,{root:Object.assign({},pose.root,{yaw:pose.root.yaw-meadow.orbit})});
    }
    CatRig.draw(pctx, pose, { x: px, y: py, scale: p.scale, shadow: !meadow, view: [0, 0, spriteW, spriteH] });
    pctx.restore();
  }

  /* ================================================================
     毛线球物理
     ================================================================ */
  function updateBall(dt) {
    if (!ball.active) return;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.3, dt); ball.vy *= Math.pow(0.3, dt);
    var xmin = FLOOR.xMin + 26, xmax = FLOOR.xMax - 26, ymin = FLOOR.yTop + 24, ymax = FLOOR.yBottom - 4;
    if (ball.x < xmin) { ball.x = xmin; ball.vx = Math.abs(ball.vx) * 0.62; }
    if (ball.x > xmax) { ball.x = xmax; ball.vx = -Math.abs(ball.vx) * 0.62; }
    if (ball.y < ymin) { ball.y = ymin; ball.vy = Math.abs(ball.vy) * 0.62; }
    if (ball.y > ymax) { ball.y = ymax; ball.vy = -Math.abs(ball.vy) * 0.62; }
    ball.z += ball.vz * dt; ball.vz -= 920 * dt;
    if (ball.z < 0) { ball.z = 0; ball.vz = -ball.vz * 0.42; if (Math.abs(ball.vz) < 46) ball.vz = 0; }
    ball.rot += (ball.vx * dt) / 22;
  }
  function kickBall(dir, sp) {
    var p = lastPet; if (!p) return;
    var ang = dir != null ? dir : Math.atan2(ball.y - p.y, ball.x - p.x) + (Math.random() - 0.5) * 0.9;
    var speed = (sp || 225) + Math.random() * 80;
    ball.vx = Math.cos(ang) * speed;
    ball.vy = Math.sin(ang) * speed * 0.55 + 36;
    ball.vz = 150 + Math.random() * 110;
    spawn('sparkle', ball.x, ball.y - 30, { size: 15 });
    if (Math.random() < 0.4) spawn('heart', p.x, p.y - 86 * p.scale, {});
  }
  function hideHomeBall(hide) {
    if (!propsBack) return;
    var el = propsBack.querySelector('.prop-wrap[data-prop="play"]');
    if (el) el.style.visibility = hide ? 'hidden' : '';
  }

  /* ================================================================
     宠物移动 / 到达 / 动作序列
     ================================================================ */
  function movePetTo(x, y, marker) {
    if (!cat) return null;
    if(meadow){
      restUntil=0;
      var target=meadow.walk.go(x,y);
      if(marker){showMarker(target.x,target.y);exploreAt=performance.now()+6500}
      return target;
    }
    var wb = walkBounds();
    var tx = clamp(x, wb.xMin, wb.xMax), ty = clamp(y, wb.yMin, wb.yMax);
    if (marker) showMarker(tx, ty);
    // Large mouse jumps trigger CatCursor's cursor-teleport behaviour.
    if(lastPet && !ball.active){
      var from=routeTarget || lastPet.hotspot || lastPet;
      routeTarget={x:from.x,y:from.y,tx:tx,ty:ty,speed:routeTarget?routeTarget.speed:60};
    }else{routeTarget=null;cat.pointerMove(tx,ty,performance.now())}
    if(marker)brain.nextAt=performance.now()+5000;
    return { x: tx, y: ty };
  }
  function advanceTarget(dt,now){
    var r=routeTarget;
    if(!r)return;
    var dx=r.tx-r.x,dy=r.ty-r.y,d=Math.hypot(dx,dy);
    r.speed=Math.min(530,r.speed+dt*2050,Math.sqrt(3600+3900*d));
    var k=d<1?1:Math.min(1,r.speed*dt/d);
    r.x+=dx*k;r.y+=dy*k;
    cat.pointerMove(r.x,r.y,now);
    if(k===1)routeTarget=null;
  }
  function goTo(x, y, timeout) {
    var t = movePetTo(x, y, false);
    if(meadow)timeout=12000;
    var tx = t ? t.x : x, ty2 = t ? t.y : y;
    return new Promise(function (resolve) {
      var t0 = performance.now();
      var iv = setInterval(function () {
        if (!alive() || !lastPet) { clearInterval(iv); resolve(false); return; }
        var d = Math.hypot(lastPet.x - tx, lastPet.y - ty2);
        if ((!routeTarget && d < Math.max(26,34*lastPet.scale)) || performance.now() - t0 > (timeout || 3500)) { clearInterval(iv); resolve(true); }
      }, 70);
    });
  }
  function trigger(name) { try { if (cat) (meadow?meadow.pet.ctrl:cat).trigger(name); } catch (e) {} }

  function finishAction() {
    busy = false; actKind = '';
    mods.eat = false; mods.shake = false; mods.groom = false;
    brain.nextAt = performance.now() + 2600 + Math.random() * 4000;
  }
  function cancelAuto() {
    if(game){game=null;routeTarget=null;finishAction()}
    if (actKind.indexOf('auto:') === 0 || actKind === 'bed') {
      actToken++;
      if (ball.active) { ball.active = false; hideHomeBall(false); }
      finishAction();
    }
  }


  function seqFeed(prop, beforeLevel, good) {
    var token = ++actToken;
    busy = true; actKind = 'feed';
    setBowlFood(true);
    return goTo(prop.x + 80, prop.y + 2, 3200).then(function () {
      if (token !== actToken || !alive()) return;
      say(rnd(LINES_FEED) + (good ? '（' + good.name + '）' : ''), 1800);
      mods.eat = true;
      var t0 = performance.now();
      function step() {
        if (token !== actToken || performance.now() - t0 > 1700) {
          mods.eat = false;
          setBowlFood(false);
          if (token === actToken && lastPet) {
            for (var i = 0; i < 3; i++) spawn('heart', lastPet.x + (Math.random() * 50 - 25), lastPet.y - 88 * lastPet.scale, {});
            trigger('roll');
          }
          if (token === actToken) { finishAction();  }
          return;
        }
        if (lastPet) {
          spawn('crumb', lastPet.x + 9 * lastPet.scale, lastPet.y - 61 * lastPet.scale, {});
          if (Math.random() < 0.35) spawn('heart', lastPet.x + (Math.random() * 44 - 22), lastPet.y - 92 * lastPet.scale, {});
        }
        setTimeout(step, 140);
      }
      step();
    });
  }

  function seqBath(prop, beforeLevel) {
    var token = ++actToken;
    busy = true; actKind = 'bath';
    return goTo(prop.x, prop.y - 8, 3400).then(function () {
      if (token !== actToken || !alive()) return;
      say(rnd(LINES_CLEAN), 1900);
      mods.shake = true;
      var t0 = performance.now();
      function step() {
        if (token !== actToken || performance.now() - t0 > 2700) {
          mods.shake = false;
          if (token !== actToken || !alive()) return;
          goTo(prop.x + 74, prop.y + 12, 1400).then(function () {
            if (token !== actToken || !alive()) return;
            if (lastPet) for (var i = 0; i < 4; i++) spawn('sparkle', lastPet.x + (Math.random() * 60 - 30), lastPet.y - (20 + Math.random() * 70), { size: 14 });
            trigger('roll');
            finishAction(); 
          });
          return;
        }
        spawn('bubble', prop.x + (Math.random() - 0.5) * 74, prop.y - 42 - Math.random() * 16, {});
        if (Math.random() < 0.5) spawn('splash', prop.x + (Math.random() - 0.5) * 60, prop.y - 46, {});
        setTimeout(step, 95);
      }
      step();
    });
  }

  function seqPlay(prop, beforeLevel) {
    var token = ++actToken;
    busy = true; actKind = 'play';
    ball.active = true; ball.x = prop.x; ball.y = prop.y; ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
    hideHomeBall(true);
    return goTo(prop.x - 58, prop.y + 2, 3200).then(function () {
      if (token !== actToken || !alive()) {
        if (token === actToken) { ball.active = false; hideHomeBall(false); finishAction(); }
        return;
      }
      say(rnd(LINES_PLAY), 1800);
      kickBall();
      var t0 = performance.now();
      function step() {
        if (token !== actToken || performance.now() - t0 > 4200) {
          ball.active = false; hideHomeBall(false);
          if (token === actToken && lastPet) {
            for (var i = 0; i < 4; i++) spawn('heart', lastPet.x + (Math.random() * 56 - 28), lastPet.y - 88 * lastPet.scale, {});
            trigger('roll');
          }
          if (token === actToken) { finishAction();  }
          return;
        }
        if (lastPet) {
          movePetTo(ball.x + (Math.random() * 26 - 13), clamp(ball.y + 6, FLOOR.yTop, FLOOR.yBottom), false);
          if (dist(lastPet, ball) < 62) kickBall();
        }
        setTimeout(step, 110);
      }
      step();
    });
  }

  function doLove() {
    Garden.remember('love');
    if(meadow){meadow.pet.happy();exploreAt=performance.now()+5500}
    say(rnd(species === 'dog' ? LINES_LOVE_DOG : LINES_LOVE_CAT));
    try { if (!meadow && lastPet) cat.press('left', lastPet.x, lastPet.y - 40 * lastPet.scale, performance.now()); } catch (e) {}
    if (lastPet) {
      spawn('heart', lastPet.x - 22, lastPet.y - 88 * lastPet.scale, {});
      spawn('heart', lastPet.x + 24, lastPet.y - 82 * lastPet.scale, {});
    }
  }

  function doAct(act) {
    if (!alive()) return;
    if (away) { toast('它出门了，还没回来'); return; }
    cancelAuto();
    if (busy) { toast('它正在忙呢，等一下～'); return; }
    if (act === 'love') { doLove(); return; }
    if(meadow && act==='play'){changeMode('toss');return}
    if(meadow && (act==='feed'||act==='clean'))chooseScene(false,false);
    if (act === 'feed' || act === 'clean' || act === 'play') {
      var kind = act === 'feed' ? 'food' : act === 'clean' ? 'clean' : 'toy';
      runKindAction(kind);
    }
  }
  function runKindAction(kind, good, before) {
    var prop = propPos(kind === 'food' ? 'feed' : kind === 'clean' ? 'clean' : 'play');
    if (!prop) return;
    if (kind === 'food') seqFeed(prop, before, good);
    else if (kind === 'clean') seqBath(prop, before);
    else seqPlay(prop, before);
  }
  function applyRoomTheme() {
    var theme=0;
    var el = document.getElementById('roomTheme');
    if (!el) return;
    el.className = 'room-theme-layer' + (theme ? ' theme-' + theme : '');
    el.setAttribute('data-theme', String(theme));
  }

  function doBed() {
    if (away) { toast('它出门了，还没回来'); return; }
    cancelAuto();
    if (busy) { toast('它正在忙呢，等一下～'); return; }
    var bed = propPos('bed');
    var token = ++actToken;
    busy = true; actKind = 'bed';
    goTo(bed.x, bed.y - 9, 4200).then(function () {
      if (token !== actToken || !alive()) { if (token === actToken) finishAction(); return; }
      trigger('lieDown');
      setTimeout(function () {
        if (token !== actToken || !alive()) return;
        trigger('sleep');
        if (token === actToken) finishAction();
      }, 800);
    });
  }

  function setBowlFood(on) {
    if (!propsBack) return;
    var el = propsBack.querySelector('.prop-wrap-feed .prop');
    if (el) el.classList.toggle('is-full', !!on);
  }

  /* ---------- 放置 / 收回（上学、打工、旅游） ---------- */
  function weatherLine(env) {
    if(meadow)return env.weather==='rain'?'草叶上都是小水珠～':'风吹过草地啦～';
    if (env.weather === 'rain') return rnd(['下雨了…出不去呢', '雨滴打在窗户上，哒哒哒']);
    if (env.weather === 'snow') return rnd(['下雪啦！好想出去玩雪', '外面白茫茫的～']);
    if (env.weather === 'thunder') return rnd(['打雷了…有点怕', '雷声好响，躲一下']);
    if (env.weather === 'wind') return rnd(['风好大，窗帘都要飞起来了', '外面呼啦呼啦的']);
    if (env.period === 'night') return rnd(['夜晚的窗外好安静', '月亮出来了…']);
    return rnd(['窗外天气真好～', '想出去晒太阳', '外面亮亮的，好想散步']);
  }

  function think(now) {
    if (busy || away || !cat || !lastPet) return;
    var env = envFrame || RoomEnv.getNow();
    var cd = brain.cd;
    var wts = [];
    function add(name, w) { if (w > 0) wts.push([name, w]); }
    function ready(name, ms) { return now - (cd[name] || 0) > ms; }
    var night = env.period === 'night'||Store.todayMood(Store.activePet().id)?.mood==='sleepy';
    if (night) {
      add('nap', 66); add('window', ready('window', 70000) ? 12 : 0); add('wander', 14);
    } else if (env.weather === 'rain' || env.weather === 'snow' || env.weather === 'thunder') {
      if (ready('window', 65000)) add('window', 36);
      add('groom', 16); add('wander', 18); add('nap', 14); add('selfplay', 10);
    } else {
      if (env.period === 'dawn' || env.period === 'day') { add('sunbathe', 30); add('dust', 18); }
      else { add('sunbathe', 12); add('dust', 12); }
      add('groom', 14); add('stretch', 8); add('wander', 22); add('selfplay', 14); add('nap', 5);
    }
    var total = 0;
    for (var i = 0; i < wts.length; i++) total += wts[i][1];
    if (total <= 0) { brain.nextAt = now + 3000; return; }
    var r = Math.random() * total, pick = wts[0][0];
    for (var j = 0; j < wts.length; j++) { r -= wts[j][1]; if (r <= 0) { pick = wts[j][0]; break; } }
    runBehavior(pick, env, now);
  }

  function runBehavior(name, env, now) {
    var token = ++actToken;
    busy = true; actKind = 'auto:' + name;
    var cd = brain.cd;
    function end() {
      if (token === actToken) { mods.groom = false; finishAction(); brain.nextAt = performance.now() + 2400 + Math.random() * 3600; }
    }
    if (name === 'nap' || name === 'sleepy') {
      var bed = propPos('bed');
      return goTo(bed.x, bed.y - 9, 4200).then(function () {
        if (token !== actToken || !alive()) return end();
        trigger('lieDown');
        return wait(850).then(function () {
          if (token !== actToken) return end();
          trigger('sleep');
          var dur = name === 'sleepy' ? 7000 : (env.period === 'night' ? 11000 : 7500);
          var t0 = performance.now();
          function step() {
            if (token !== actToken || performance.now() - t0 > dur) {
              if (token === actToken) trigger('wake');
              return end();
            }
            if (lastPet && Math.random() < 0.3) spawn('zzz', lastPet.x + 22, lastPet.y - 80, {});
            setTimeout(step, 650);
          }
          step();
        });
      });
    }
    if (name === 'sunbathe') {
      return goTo(320 + Math.random() * 96, 512 + Math.random() * 26, 4200).then(function () {
        if (token !== actToken || !alive()) return end();
        trigger('lieDown');
        return wait(6800).then(function () { if (token === actToken) trigger('wake'); end(); });
      });
    }
    if (name === 'window') {
      return goTo(272, 506, 4200).then(function () {
        if (token !== actToken || !alive()) return end();
        trigger('sit');
        say(weatherLine(env), 2600);
        cd.window = performance.now();
        return wait(4000).then(end);
      });
    }
    if (name === 'beg') {
      var bowl = propPos('feed');
      return goTo(bowl.x - 58, bowl.y + 2, 3800).then(function () {
        if (token !== actToken || !alive()) return end();
        trigger('sit');
        say(rnd(['肚子咕咕叫了…想吃东西', '有点饿了，饭碗空空的']), 2400);
        cd.beg = performance.now();
        return wait(2400).then(end);
      });
    }
    if (name === 'dirty') {
      var tub = propPos('clean');
      return goTo(tub.x - 70, tub.y + 12, 3800).then(function () {
        if (token !== actToken || !alive()) return end();
        trigger('sit');
        say(rnd(['身上脏兮兮的…想洗澡', '想泡个泡泡澡～']), 2400);
        cd.dirty = performance.now();
        return wait(2400).then(end);
      });
    }
    if (name === 'groom') {
      mods.groom = true; trigger('sit');
      return wait(2500).then(end);
    }
    if (name === 'stretch') {
      trigger('stretch');
      return wait(2500).then(end);
    }
    if (name === 'selfplay') {
      var bp = propPos('play');
      ball.active = true; ball.x = bp.x; ball.y = bp.y; ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
      hideHomeBall(true);
      return goTo(bp.x - 56, bp.y + 2, 3400).then(function () {
        if (token !== actToken || !alive()) { ball.active = false; hideHomeBall(false); return end(); }
        kickBall(Math.random() * Math.PI * 2, 170);
        var te = performance.now() + 2400;
        function step() {
          if (token !== actToken || performance.now() > te) { ball.active = false; hideHomeBall(false); return end(); }
          if (lastPet) {
            movePetTo(ball.x, clamp(ball.y, FLOOR.yTop, FLOOR.yBottom), false);
            if (dist(lastPet, ball) < 58) kickBall();
          }
          setTimeout(step, 110);
        }
        step();
      });
    }
    if (name === 'dust') {
      var tEnd = performance.now() + 4300;
      function step2() {
        if (token !== actToken || performance.now() > tEnd) return end();
        var tt = performance.now() / 1000;
        var tx = 520 + Math.sin(tt * 1.7) * 190;
        var ty = 478 + Math.sin(tt * 2.3) * 52;
        movePetTo(tx, clamp(ty, FLOOR.yTop, FLOOR.yBottom), false);
        if (Math.random() < 0.45) spawn('sparkle', tx, ty - 34, { size: 9 });
        setTimeout(step2, 140);
      }
      step2();
      return;
    }
    var x = FLOOR.xMin + 70 + Math.random() * (FLOOR.xMax - FLOOR.xMin - 140);
    var y = FLOOR.yTop + 20 + Math.random() * (FLOOR.yBottom - FLOOR.yTop - 30);
    return goTo(x, y, 5200).then(end);
  }

  A['room-act'] = function (el) { closePetPop(); doAct(el.dataset.act); };
  var _envToggle = A['room-env-toggle'];
  A['room-env-toggle'] = function (el, e) { closePetPop(); if (_envToggle) _envToggle(el, e); };

  /* ================================================================
     指针 / 定时器 / 挂载
     ================================================================ */
  function closePetPop() {
    petPopOpen = false;
    if (petPopEl) petPopEl.hidden = true;
    brain.nextAt = Math.max(brain.nextAt || 0, performance.now() + 900 + Math.random() * 1800);
  }
  function positionPetPop() {
    if (!petPopOpen || !petPopEl) return;
    var pw = petPopEl.offsetWidth || 336, ph = petPopEl.offsetHeight || 420;
    if (away || !lastPet) {
      petPopEl.style.left = Math.max(10, (W - pw) / 2).toFixed(0) + 'px';
      petPopEl.style.top = Math.max(56, Math.min(H - ph - 12, H * 0.16)).toFixed(0) + 'px';
      return;
    }
    var sx = lastPet.x * s + ox, sy = lastPet.y * s + oy;
    var left = clamp(sx - pw / 2, 10, Math.max(10, W - pw - 10));
    var top = sy - 104 * Math.min(1.5, lastPet.scale || 1) * s - ph - 8;
    if (top < 10) top = Math.min(Math.max(10, H - ph - 10), sy + 30 * s);
    petPopEl.style.left = left.toFixed(0) + 'px';
    petPopEl.style.top = Math.max(10, top).toFixed(0) + 'px';
  }
  function openPetPop() {
    if (!petPopEl) return;
    cancelAuto();
    petPopOpen = true;
    petPopEl.hidden = false;
    positionPetPop();
  }
  function togglePetPop() {
    if (petPopOpen) closePetPop(); else openPetPop();
  }

  function onWorldPointerDown(e, ground) {
    if (e.button !== undefined && e.button !== 0) return;
    if (!alive() || !cat) return;
    var propEl = e.target && e.target.closest ? e.target.closest('.prop-wrap') : null;
    if (propEl) {
      closePetPop();
      var pk = propEl.dataset.prop;
      if (pk === 'bed') doBed(); else doAct(pk);
      return;
    }
    if (away) { toast('它出门了，还没回来'); return; }
    var w = toWorld(e.clientX, e.clientY);
    var p = lastPet;
    if (p && (!meadow || mode==='walk')) {
      var petH = 100 * p.scale;
      var hit = Math.abs(w.x - p.x) < 62 * p.scale && w.y > p.y - petH && w.y < p.y + 16 * p.scale;
      if (meadow ? ground && ground.petHit : hit) {
        if(meadow){meadow.walk.stop();exploreAt=performance.now()+6000}
        doLove();
        togglePetPop();
        return;
      }
    }
    closePetPop();
    cancelAuto();
    if (busy) { toast('它正在忙呢，等一下～'); return; }
    if(meadow){if(p)playOutside(ground);return;}
    movePetTo(w.x, w.y, true);
  }

  function onTick() {
    if (!alive()) return;
    if(meadow)fieldScale=petScale();
    const trip=Garden.read().trip, badge=document.getElementById('roomJobPill');
    const seconds=trip?Math.ceil((trip.end-Date.now())/1000):0;
    away=seconds>0;
    if(away)closePetPop();
    if(badge){badge.hidden=!trip;badge.textContent=away?trip.name+'中 · '+seconds+' 秒':trip?'回来啦 · 查看纪念卡':''}
    if(awayEl)awayEl.hidden=!away;
    if (window.RoomEnv) RoomEnv.renderUI();
  }

  function onResize() {
    if (!alive()) return;
    resize();
    if (lastPet && !busy) {
      var wb = walkBounds();
      mem.x = clamp(lastPet.x, wb.xMin, wb.xMax);
      mem.y = clamp(lastPet.y, wb.yMin, wb.yMax);
    }
    if (lastPet) positionBubble();
    if (petPopOpen) positionPetPop();
  }

  function renderProps() {
    if (!propsBack || !propsFront) return;
    propsBack.innerHTML = '';
    propsFront.innerHTML = '';
    PROPS.forEach(function (p) {
      var el = document.createElement('div');
      el.className = 'prop-wrap prop-wrap-' + p.key + (p.layer === 'front' ? ' is-front' : '');
      el.dataset.prop = p.key;
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
      el.innerHTML = '<div class="prop">' + R.svg(p.icon) + (p.key === 'feed' ? '<i class="bowl-food"></i>' : '') + '</div><span class="prop-label">' + p.hint + '</span>';
      (p.layer === 'front' ? propsFront : propsBack).appendChild(el);
    });
    awayEl = document.createElement('div');
    awayEl.className = 'prop-away';
    awayEl.hidden = true;
    awayEl.innerHTML = R.svg('suitcase') + '<span class="away-tag" id="awayTag">出门中…</span>';
    propsBack.appendChild(awayEl);
    awayTagEl = document.getElementById('awayTag');
  }

  function mount() {
    var stage = document.getElementById('petRoom');
    var world = document.getElementById('roomWorld');
    var cv = document.getElementById('petCanvas');
    var scv = document.getElementById('sceneCanvas');
    var fcv = document.getElementById('fxCanvas');
    if (!stage || !world || !cv || !scv || !fcv || !window.CatController || !window.CatRig || !R) return;
    releaseField();stageEl = stage; worldEl = world; canvas = cv; pctx = cv.getContext('2d');
    sceneCv = scv; sctx = scv.getContext('2d');
    fxCv = fcv; fctx = fcv.getContext('2d');
    propsBack = document.getElementById('roomPropsBack');
    propsFront = document.getElementById('roomPropsFront');
    tintEl = document.getElementById('roomTint');
    lampEl = document.getElementById('roomLampGlow');
    flashEl = document.getElementById('roomFlash');
    mobileEl = document.getElementById('roomMobile');
    bubbleEl = document.getElementById('petBubble');
    toastEl = document.getElementById('roomToast');
    drawerEl = document.getElementById('roomDrawer');
    petPopEl = document.getElementById('petPop');
    awayMenuEl = document.getElementById('roomAwayMenu');
    petPopOpen = false;
    if (petPopEl) petPopEl.hidden = true;
    currentPetId = stage.dataset.petId;
    currentCoat = Garden.palette('mine',Garden.read().look);
    species = stage.dataset.species || 'cat';
    petName = stage.dataset.petName || '';
    drawerTab = null; growTab = 'school';
    sayQueue = []; sayBusy = false;
    actToken++;
    busy = false; actKind = ''; away = false;
    brain = { nextAt: performance.now()+5500, cd: {} };
    mods = { eat: false, shake: false, groom: false };
    fx = [];
    ball.active = false;
    lightning.flash = 0; lightning.nextAt = 0;
    if (bubbleEl) { bubbleEl.classList.remove('show'); bubbleEl.textContent = ''; }
    if (drawerEl) { drawerEl.hidden = true; drawerEl.innerHTML = ''; }
    var envPanel = document.getElementById('roomEnvPanel');
    if (envPanel) envPanel.hidden = true;
    

    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (tickTimer) clearInterval(tickTimer);
    if (sayTimer) clearTimeout(sayTimer);

    applyRoomTheme();

    if (mem.petId !== currentPetId) { mem.petId = currentPetId; mem.x = 640; mem.y = 606; }

    envFrame = RoomEnv.getNow();
    camX = mem.x;
    renderProps();
    resize();
    var wb0 = walkBounds();
    mem.x = clamp(mem.x, wb0.xMin, wb0.xMax); mem.y = clamp(mem.y, wb0.yMin, wb0.yMax);
    CatRig.coat = currentCoat;
    lastScale = petScale();
    routeTarget=null;
    cat = CatController.create({ x: mem.x, y: mem.y, scale: lastScale });
    cat.setBounds(WW, WH);
    cat.pointerMove(mem.x, mem.y, performance.now());
    lastPet = null;

    if (!stage._bound) {
      stage._bound = true;
      worldEl.addEventListener('pointerdown', onWorldPointerDown);
    }
    if (!resizeBound) { resizeBound = true; window.addEventListener('resize', onResize); }
    if (!envBound && window.RoomEnv) {
      envBound = true;
      RoomEnv.onChange(function (n) { envFrame = n; if (alive()) applyTint(envFrame); });
      // Location is requested only via the weather panel.
    }
    applyTint(envFrame);
    RoomEnv.renderUI();

    sceneControls();
    start();
    onTick();tickTimer = setInterval(onTick, 1000);

    sayTimer = setTimeout(function () {
      if (alive()) say(Garden.greet(),2600);
    }, 700);
  }

  function start() {
    if (raf) cancelAnimationFrame(raf);
    lastTs = 0;
    raf = requestAnimationFrame(tick);
  }

  function outdoorStep(dt,now){
    var walk=meadow.walk;
    if(!away && !busy && !petPopOpen && !drawerTab && mode==='walk' && !walk.moving && now>exploreAt){
      if(restUntil===0){
        restAction=Math.random()<.6?'sniff':'look';
        restUntil=now+1500+Math.random()*1800;
      }else if(now>=restUntil){
        var nature=Store.todayMood(Store.activePet().id)?.mood==='playful'?'curious':Garden.read().look.nature;
        if(nature==='clingy'&&Math.random()<.65)meadow.yard.call();else walk.explore();
        restUntil=0;exploreAt=now+Life.pause(Store.activePet())+(nature==='curious'?3100:nature==='gentle'?9300:6100)+Math.random()*3200;
      }
    }
    var p=walk.advance(dt,fieldScale);
    p.action=restUntil>now&&!busy?restAction:actKind;
    meadow.pet.pose(p,dt,now);
    return p;
  }
  function tick(now) {
    if (!alive() || !cat) { releaseField();clearInterval(tickTimer);raf = 0; return; }
    if (!lastTs) lastTs = now;
    var dt = Math.min(0.10, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    envFrame = RoomEnv.getNow();
    try {
      // Bounded steps keep gait, pointer tracking and physics in sync after a slow frame.
      var steps=Math.max(1,Math.ceil(dt*60-0.04)),step=dt/steps,p;
      for(var i=0;i<steps;i++){
        var t=now-(steps-1-i)*step*1000;
        if(meadow)p=outdoorStep(step,t);
        else{advanceTarget(step,t);p=cat.update(step,t)}
      }
      lastPet = p;
      drawPet(p, now);
      mem.x = clamp(p.x, FLOOR.xMin, FLOOR.xMax);
      mem.y = clamp(p.y, FLOOR.yTop, FLOOR.yBottom);
      if(meadow){
        try{followField(p,dt)}catch(err){console.error(err);chooseScene(false,false);toast("3D 渲染中断，已返回小屋")}
      }else if (portrait) {
        var halfW = W / (2 * s);
        if (halfW * 2 < WW) {
          var tc = clamp(p.x, halfW, WW - halfW);
          camX += (tc - camX) * Math.min(1, dt * 4.5);
          ox = W / 2 - camX * s;
          applyWorldTransform();
        }
      }
    } catch (e) {
      console.error(e);raf = 0;
      return;
    }
    for(var j=0;j<steps;j++)updateBall(step);
    drawScene(now, dt, envFrame);
    updateFx(dt);
    drawFx(now);
    if(!meadow)applyTint(envFrame);
    updateLightning(now, envFrame, dt);
    if(!meadow)updateMobile(now, envFrame);
    positionBubble();
    if (petPopOpen) positionPetPop();
    if (!meadow && now > brain.nextAt && !routeTarget && !busy && !away && !petPopOpen) think(now);
    raf = requestAnimationFrame(tick);
  }

  function debug() {
    return lastPet ? {
      x: lastPet.x, y: lastPet.y, scale: lastPet.scale, s: s, ox: ox, oy: oy, w: W, h: H,
      field:meadow?{x:lastPet.wx,z:lastPet.wz,speed:lastPet.speed,yaw:lastPet.heading,action:lastPet.action,goal:game&&game.goal}:null,mode:meadow?mode:null,wins:wins,busy: busy, actKind: actKind, away: away, fx: fx.length, ball: ball.active,
      mods: { eat: mods.eat, shake: mods.shake, groom: mods.groom },
      env: envFrame ? { hour: envFrame.hour, period: envFrame.period, weather: envFrame.weather, wind: envFrame.wind, temp: envFrame.temp, place: envFrame.place, fetchState: envFrame.fetchState } : null
    } : null;
  }

  return { mount: mount, debug: debug, doAct: doAct, _bounds: { FLOOR: FLOOR, WIN: WIN }, _props: PROPS };
})();



