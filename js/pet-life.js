/* PetLife —— 数字分身的养成引擎。
   机制与数值全部对齐 yibinliao/qqpet（GPL-3.0）的 QQ 宠物（独立实现，不包含其代码/美术）：
   - 属性：饱食/清洁上限 1000+min(等级,70)×100，心情上限 1000；初始 1100/1100/1000，健康 5，成长 0，元宝 5000
   - 每分钟结算：心情 -rand(1,2)、饱食/清洁 -rand(2,3)（打工/上课/旅行中再各 +1）；
     成长/分钟 = 80×心情系数/60（心情≤0 时 10/60）；升级门槛 need(n)=100n+25n(n+1)(2n+1)/6
   - 疲劳/生病：QQPet 的 fatigue + healthRoll 概率
   - 商品：完整搬运 QQPet 商城在售的 119 件（js/shop-data.js：食品 47 / 日用品 27 / 药品 22 / 玩具 8 / 功能 5 / 装扮 10），
     售价、效果、解锁等级、限时增益（useTime/group）全部照原值；吃/清洁额外 +20 心情；药品回健康；功能类改元宝/成长/健康
   - 上学：9 科目 × 小学(9节/45分)→中学(20/45)→大学(40/55)→研究生(95/55)→深造；毕业考试 3 题全对
   - 打工：QQPet 18 个岗位（等级/学历/属性门槛、时长、元宝、属性奖励）
   - 旅行：35 个省份随机、60 分钟、心情 +20、带回礼物与明信片
   - 今日任务 4 个（按需求加权、QQPet 计数区间）、签到抽成长值数字、看医生 (5-健康)×10 + 药费 */
window.PetLife = (function () {
  var S = Store;
  var SCHEMA = 4;
  function randInt(min, max) { return Math.round(Math.random() * (max - min) + min); }

  /* ---------- 商品：QQPet 商城在售全量目录（js/shop-data.js 由 scripts/build_shop.py 生成） ---------- */
  var KIND_LABEL = { food: '食品', clean: '日用品', medicine: '药品', toy: '玩具', nums: '功能', background: '装扮' };
  var KIND_ORDER = ['food', 'clean', 'medicine', 'toy', 'nums', 'background'];
  var KIND_ICON = { food: 'feed', clean: 'drop', medicine: 'pill', toy: 'play', nums: 'coin', background: 'frame' };
  var GOODS = (window.QQ_SHOP || []).map(function (g) {
    var x = Object.assign({}, g);
    x.kind = g.kind;
    x.desc = g.desc || '';
    return x;
  });
  var GOOD_BY_ID = {};
  var GOOD_BY_NAME = {};
  GOODS.forEach(function (g) { GOOD_BY_ID[g.id] = g; GOOD_BY_NAME[g.name] = g; });
  /* 任务/签到/旅行随机掉落的池子：只从可消耗的食品/日用品/药品/玩具里抽 */
  var LOOT_POOL = GOODS.filter(function (g) { return g.kind === 'food' || g.kind === 'clean' || g.kind === 'medicine' || g.kind === 'toy'; });
  function randomLoot() { return LOOT_POOL.length ? LOOT_POOL[randInt(0, LOOT_POOL.length - 1)] : GOODS[0]; }
  function idOfName(name) { var g = GOOD_BY_NAME[name]; return g ? g.id : null; }
  var SOUVENIRS = ['小贝壳', '幸运四叶草', '褪色的邮票', '圆润的鹅卵石', '松果', '旧车票', '小野花', '银杏叶', '玻璃弹珠', '干枯的小树枝'];

  /* ---------- 上学（QQPet 科目/学段/课时） ---------- */
  var SUBJECTS = [
    { key: 'chinese', name: '语文', attr: 'intel' },
    { key: 'mathematics', name: '数学', attr: 'intel' },
    { key: 'politics', name: '政治', attr: 'intel' },
    { key: 'music', name: '音乐', attr: 'charm' },
    { key: 'art', name: '艺术', attr: 'charm' },
    { key: 'manner', name: '礼仪', attr: 'charm' },
    { key: 'pe', name: '体育', attr: 'strong' },
    { key: 'labouring', name: '劳技', attr: 'strong' },
    { key: 'wushu', name: '武术', attr: 'strong' }
  ];
  var SUBJECT_MAP = {};
  SUBJECTS.forEach(function (s) { SUBJECT_MAP[s.key] = s; });
  var ATTR_LABEL = { intel: '智力', charm: '魅力', strong: '体力' };
  /* max = 该学段对应的进度上限；课时 classNum、单节时长 useTime、每节属性奖励 gain（来自 QQPet goods.json） */
  var SCHOOLS = [
    { key: 'xx', name: '小学', max: 9, prev: 0, classNum: 9, useTime: 45, gain: 10 },
    { key: 'zx', name: '中学', max: 30, prev: 9, classNum: 20, useTime: 45, gain: 15 },
    { key: 'dx', name: '大学', max: 71, prev: 30, classNum: 40, useTime: 55, gain: 20 },
    { key: 'yjs', name: '研究生', max: 167, prev: 71, classNum: 95, useTime: 55, gain: 25 },
    { key: 'xwzj', name: '研究生院', max: 9999999, prev: 167, classNum: 9999998, useTime: 55, gain: 50 }
  ];
  function schoolOf(v) {
    for (var i = 0; i < SCHOOLS.length; i++) if (v <= SCHOOLS[i].max) return SCHOOLS[i];
    return SCHOOLS[SCHOOLS.length - 1];
  }
  function diplomaLabel(v) { return v <= 9 ? '' : v <= 30 ? '小学' : v <= 71 ? '中学' : v <= 167 ? '大学' : '研究生'; }

  /* ---------- 打工：QQPet 18 个岗位原值 ---------- */
  var WORKS = [
    { id: '_bz', name: '搬砖', yb: 10, minutes: 30, needLevel: 2, education: {}, attrs: { strong: 1 } },
    { id: '_nwg', name: '泥瓦工', yb: 30, minutes: 30, needLevel: 4, education: { labouring: 10 }, attrs: { intel: 1, strong: 1 } },
    { id: '_hj', name: '花匠', yb: 40, minutes: 30, needLevel: 6, education: { manner: 10 }, attrs: { charm: 10 } },
    { id: '_yd', name: '园丁', yb: 60, minutes: 30, needLevel: 6, education: { chinese: 10, art: 10 }, attrs: { intel: 10 } },
    { id: '_mj', name: '木匠', yb: 80, minutes: 30, needLevel: 6, education: { labouring: 10 }, attrs: { intel: 10 } },
    { id: '_ba', name: '保安', yb: 100, minutes: 30, needLevel: 12, education: { politics: 10, wushu: 10 }, attrs: { strong: 10 } },
    { id: '_yy', name: '演员', yb: 150, minutes: 30, needLevel: 12, education: { manner: 31, labouring: 31 }, attrs: { intel: 5, charm: 5, strong: 8 }, useArtt: { intel: 800, strong: 1000, charm: 800 } },
    { id: '_ls', name: '律师', yb: 170, minutes: 30, needLevel: 12, education: { politics: 72 }, attrs: { intel: 8, charm: 5, strong: 5 }, useArtt: { intel: 1500, strong: 900, charm: 900 } },
    { id: '_gs', name: '歌手', yb: 190, minutes: 30, needLevel: 12, education: { music: 31 }, attrs: { intel: 5, charm: 8, strong: 5 }, useArtt: { intel: 1000, strong: 1000, charm: 1500 } },
    { id: '_mhj', name: '漫画家', yb: 210, minutes: 30, needLevel: 12, education: { art: 31, labouring: 31 }, attrs: { intel: 9, charm: 6, strong: 6 }, useArtt: { intel: 1800, strong: 1200, charm: 1200 } },
    { id: '_jc', name: '警察', yb: 230, minutes: 30, needLevel: 12, education: { politics: 31, wushu: 72 }, attrs: { intel: 9, charm: 6, strong: 6 }, useArtt: { intel: 1300, strong: 2000, charm: 1300 } },
    { id: '_cqz', name: '词曲者', yb: 250, minutes: 30, needLevel: 12, education: { chinese: 31, music: 31 }, attrs: { intel: 6, charm: 9, strong: 6 }, useArtt: { intel: 1300, strong: 1300, charm: 2000 } },
    { id: '_bj', name: '编辑', yb: 270, minutes: 30, needLevel: 12, education: { chinese: 72 }, attrs: { intel: 10, charm: 7, strong: 7 }, useArtt: { intel: 2400, strong: 1400, charm: 1400 } },
    { id: '_jl', name: '教练', yb: 290, minutes: 30, needLevel: 14, education: { pe: 72 }, attrs: { intel: 7, charm: 7, strong: 10 }, useArtt: { charm: 1500, intel: 1500, strong: 2500 } },
    { id: '_sys', name: '摄影师', yb: 310, minutes: 30, needLevel: 14, education: { art: 72 }, attrs: { intel: 7, charm: 10, strong: 7 }, useArtt: { charm: 2600, intel: 1600, strong: 1600 } },
    { id: '_jzs', name: '建筑师', yb: 780, minutes: 60, needLevel: 14, education: { art: 72, mathematics: 72 }, attrs: { intel: 8, charm: 8, strong: 8 }, useArtt: { charm: 3000, intel: 3000, strong: 3000 } },
    { id: '_zdx', name: '科研人员', yb: 1024, minutes: 80, needLevel: 14, education: { chinese: 72, mathematics: 72, art: 72, pe: 72 }, attrs: { intel: 9, charm: 9, strong: 9 }, useArtt: { charm: 4000, intel: 4000, strong: 4000 } },
    { id: '_spg', name: '公务员', yb: 2048, minutes: 120, needLevel: 16, education: { chinese: 168, mathematics: 168, politics: 168, music: 168, art: 168, manner: 168, pe: 168, labouring: 168, wushu: 168 }, attrs: { intel: 10, charm: 10, strong: 10 }, useArtt: { charm: 15000, intel: 15000, strong: 15000 } }
  ];
  var WORK_MAP = {};
  WORKS.forEach(function (w) { WORK_MAP[w.id] = w; });

  /* ---------- 旅行：QQPet 35 个省级行政区，每次随机，60 分钟，心情 +20 ---------- */
  var PROVINCES = ['北京市', '天津市', '河北省', '山西省', '内蒙古自治区', '辽宁省', '吉林省', '黑龙江省', '上海市', '江苏省', '浙江省', '安徽省', '福建省', '江西省', '山东省', '河南省', '湖北省', '湖南省', '广东省', '广西壮族自治区', '海南省', '重庆市', '四川省', '贵州省', '云南省', '西藏自治区', '陕西省', '甘肃省', '青海省', '宁夏回族自治区', '新疆维吾尔自治区', '台湾省', '香港特别行政区', '澳门特别行政区', '南海诸岛'];
  var POSTCARD_THEMES = {
    beach: { img: 'assets/postcards/beach.png', label: '海滩' },
    forest: { img: 'assets/postcards/forest.png', label: '森林' },
    oldtown: { img: 'assets/postcards/oldtown.png', label: '古镇' },
    snow: { img: 'assets/postcards/snow.png', label: '雪山' },
    park: { img: 'assets/postcards/park.png', label: '游乐园' },
    garden: { img: 'assets/postcards/garden.png', label: '花园' }
  };
  var PROVINCE_THEME = {
    '北京市': 'park', '上海市': 'park', '广东省': 'park', '香港特别行政区': 'park', '澳门特别行政区': 'park', '台湾省': 'park', '重庆市': 'park', '天津市': 'park',
    '海南省': 'beach', '福建省': 'beach', '浙江省': 'beach', '山东省': 'beach', '辽宁省': 'beach', '广西壮族自治区': 'beach', '江苏省': 'beach', '南海诸岛': 'beach',
    '黑龙江省': 'snow', '吉林省': 'snow', '西藏自治区': 'snow', '青海省': 'snow', '新疆维吾尔自治区': 'snow', '内蒙古自治区': 'snow', '甘肃省': 'snow', '宁夏回族自治区': 'snow', '河北省': 'snow', '山西省': 'snow',
    '云南省': 'garden', '贵州省': 'forest', '四川省': 'forest', '湖北省': 'forest', '湖南省': 'forest', '江西省': 'forest', '安徽省': 'forest', '陕西省': 'oldtown', '河南省': 'oldtown'
  };
  function themeOf(prov) { return POSTCARD_THEMES[PROVINCE_THEME[prov] || 'garden']; }

  var TRAVEL_MINUTES = 60;
  var TRAVEL_MOOD = 20;

  var STAGE_LABEL = { baby: '幼年期', kid: '少年期', adult: '成年期' };
  function qqToday() {
    var d = new Date(Date.now() - 6 * 3600000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function starterInventory() {
    var inv = {};
    [['圈圈冰激凌', 2], ['月光饼饼', 2], ['桃桃布丁', 2], ['舒爽喷湿器', 2], ['宝宝金水', 1], ['棒球', 1], ['板蓝根', 1]].forEach(function (p) {
      var id = idOfName(p[0]);
      if (id) inv[id] = p[1];
    });
    return inv;
  }

  function fresh() {
    return {
      schema: SCHEMA,
      hunger: 1100, clean: 1100, mood: 1000, health: 5, growth: 0, coins: 5000,
      intel: randInt(5, 50), charm: randInt(5, 50), strong: randInt(5, 50),
      lastTick: Date.now(), accMin: 0,
      inventory: starterInventory(), buffs: {}, bgTheme: 0,
      counters: { feed: 0, play: 0, clean: 0, pet: 0, work: 0, study: 0, trip: 0 },
      tasks: null, tasksDate: null,
      signinDate: null,
      job: null, collection: [], pendingNews: [],
      lastPetAt: 0,
      study: { chinese: 0, mathematics: 0, politics: 0, music: 0, art: 0, manner: 0, pe: 0, labouring: 0, wushu: 0 },
      visited: {}, album: []
    };
  }

  function store() {
    var st = S.getState();
    if (!st.petRoom) st.petRoom = {};
    return st.petRoom;
  }

  /* ---------- 上限 / 等级 / 疲劳 ---------- */
  function statsMax(st) {
    var lv = levelOf(st.growth).level;
    var m = 1000 + Math.min(lv, 70) * 100;
    return { hunger: m, clean: m, mood: 1000 };
  }
  function need(n) { return 100 * n + (25 * n * (n + 1) * (2 * n + 1)) / 6; }
  function levelOf(growth) {
    var level = 1;
    while (growth >= need(level) && level < 99) level++;
    return { level: level, up: need(level - 1), next: need(level) };
  }
  function stageOf(level) { return level >= 16 ? 'adult' : level >= 5 ? 'kid' : 'baby'; }

  function fatigue(st) {
    var c = statsMax(st);
    var m = st.mood / c.mood, cl = st.clean / c.clean, h = st.hunger / c.hunger;
    var f = (st.health !== 5 ? 2 : 0) + (m < 0.2 ? 3 : m < 0.5 ? 2 : 0) + (cl < 0.2 ? 2 : cl < 0.5 ? 1 : 0) + (h < 0.2 ? 2 : h < 0.5 ? 1 : 0);
    if (!f) return 0;
    if (st.job) f += 2;
    var lv = levelOf(st.growth).level;
    var relief = lv < 10 ? (st.strong > 500 ? 2 : 0) : st.strong > 50000 ? 4 : st.strong > 5000 ? 2 : 0;
    return Math.max(0, f - relief);
  }
  /* QQPet growthPerMinute：心情≥800 系数 1、≥500 0.9、≥200 0.7、否则 0.5；每天 80×系数，心情≤0 时 10/60 */
  function growthPerMinute(st) {
    if (st.mood <= 0) return 10 / 60;
    var rate = st.mood >= 800 ? 1 : st.mood >= 500 ? 0.9 : st.mood >= 200 ? 0.7 : 0.5;
    return 80 * rate / 60;
  }

  function bumpCounter(st, key) { st.counters[key] = (st.counters[key] || 0) + 1; }

  /* ---------- 今日任务（QQPet：4 个、按需求加权 3 倍、计数区间、元宝 rand(2,5)×10 + 随机商品） ---------- */
  var TASK_KINDS = [
    { counter: 'feed', label: '喂我吃东西{n}次', num: [2, 4], needs: function (st) { return st.hunger < statsMax(st).hunger / 2; } },
    { counter: 'clean', label: '帮我洗香香{n}次', num: [1, 3], needs: function (st) { return st.clean < statsMax(st).clean / 2; } },
    { counter: 'play', label: '陪我玩玩具{n}次', num: [2, 4], needs: function (st) { return st.mood < 500; } },
    { counter: 'pet', label: '逗逗我{n}次', num: [10, 20], needs: function (st) { return st.mood < 500; } },
    { counter: 'work', label: '去打工{n}次', num: [1, 3], needs: function (st) { return st.coins < 500; }, can: function (st) { return levelOf(st.growth).level >= 2; } },
    { counter: 'study', label: '去上学{n}次', num: [1, 2], needs: function (st, off) { return !off; } },
    { counter: 'trip', label: '带我去旅游{n}次', num: [1, 2], needs: function (st, off) { return off; } }
  ];
  function rollTasks(st) {
    var off = [0, 6].indexOf(new Date().getDay()) >= 0;
    var pool = [];
    TASK_KINDS.forEach(function (k) {
      if (k.can && !k.can(st)) return;
      var w = k.needs(st, off) ? 3 : 1;
      for (var i = 0; i < w; i++) pool.push(k);
    });
    var out = [], guard = 0;
    while (out.length < 4 && pool.length && guard < 300) {
      guard++;
      var k = pool[randInt(0, pool.length - 1)];
      if (out.some(function (t) { return t.counter === k.counter; })) continue;
      var n = randInt(k.num[0], k.num[1]);
      var g = randomLoot();
      out.push({ id: k.counter, label: k.label.replace('{n}', String(n)), counter: k.counter, target: n, coins: randInt(2, 5) * 10, lootId: g.id, claimed: false });
    }
    return out;
  }
  function newDay(st) {
    st.tasksDate = qqToday();
    st.tasks = rollTasks(st);
    st.counters = { feed: 0, play: 0, clean: 0, pet: 0, work: 0, study: 0, trip: 0 };
  }

  function normalize(st) {
    if (!st || st.schema !== SCHEMA) return null;
    if (!st.inventory) st.inventory = {};
    if (!st.collection) st.collection = [];
    if (!st.counters) st.counters = {};
    if (!st.pendingNews) st.pendingNews = [];
    if (!st.study) st.study = {};
    SUBJECTS.forEach(function (s) { if (typeof st.study[s.key] !== 'number') st.study[s.key] = 0; });
    if (typeof st.intel !== 'number') st.intel = 20;
    if (typeof st.charm !== 'number') st.charm = 20;
    if (typeof st.strong !== 'number') st.strong = 20;
    if (typeof st.accMin !== 'number') st.accMin = 0;
    if (!st.visited) st.visited = {};
    if (!st.album) st.album = [];
    if (!st.buffs) st.buffs = {};
    if (typeof st.bgTheme !== 'number') st.bgTheme = 0;
    return st;
  }

  function state(petId) {
    var all = store();
    var st = normalize(all[petId]);
    if (!st) { st = fresh(); all[petId] = st; S.save(); }
    if (!st.tasks || st.tasksDate !== qqToday()) { newDay(st); S.save(); }
    return st;
  }

  /* ---------- 每分钟结算（QQPet pet.ts tick / healthRoll） ---------- */
  function jobLabel(job) {
    if (!job) return '';
    if (job.cat === 'study') return (SUBJECT_MAP[job.id] ? SUBJECT_MAP[job.id].name : '') + '课';
    if (job.cat === 'work') return (WORK_MAP[job.id] ? WORK_MAP[job.id].name : '打工');
    return '去' + job.id + '旅行';
  }

  function healthRoll(st) {
    var f = fatigue(st);
    if (!f) return;
    if (st.health !== 5) {
      if (randInt(0, 700 - f * 50) < 5 && st.health > 1) {
        st.health -= 1;
        st.pendingNews.push('病情加重了……健康 -1（' + st.health + '/5）');
      }
      return;
    }
    if (randInt(0, 1300 - f * 100) < 10) {
      st.health = 4;
      st.pendingNews.push('身体不舒服，生病了……（健康 4/5）快去看医生');
    }
  }

  function minuteTick(st) {
    var busy = !!st.job;
    var extra = busy ? 1 : 0;
    var c = statsMax(st);
    var moodRate = randInt(1, 2) + extra;
    var grown = Math.min(1, st.mood / moodRate);
    if (grown < 1 && st.job) {
      var stopped = st.job;
      st.job = null;
      st.pendingNews.push('心情耗尽了，' + jobLabel(stopped) + '中途停下……');
    }
    st.mood = Math.max(st.mood - moodRate, 0);
    st.hunger = Math.max(st.hunger - (randInt(2, 3) + extra), 0);
    st.clean = Math.max(st.clean - (randInt(2, 3) + extra), 0);
    if (st.hunger > c.hunger) st.hunger = c.hunger;
    if (st.clean > c.clean) st.clean = c.clean;
    st.growth += growthPerMinute(st) * grown;
    if (st.buffs) {
      Object.keys(st.buffs).forEach(function (k) {
        var b = st.buffs[k];
        if (!b) return;
        st.growth += (b.group || 0) / 60;      // QQPet group：限时物品生效期间每小时额外成长
        b.leftMin -= 1;
        if (b.leftMin <= 0) {
          delete st.buffs[k];
          if (k === 'background') { st.bgTheme = 0; st.pendingNews.push('房间装扮「' + b.name + '」到期了，恢复了原来的样子'); }
          else st.pendingNews.push('「' + b.name + '」的效果结束了');
        }
      });
    }
    healthRoll(st);
  }

  function settle(petId) {
    var st = state(petId);
    var now = Date.now();
    var changed = false;
    if (st.job && now >= st.job.endAt) { finishJob(st); changed = true; }
    var last = st.lastTick || now;
    var mins = (now - last) / 60000;
    if (mins > 0.0005) {
      if (mins > 24 * 60) mins = 24 * 60;
      var total = mins + (st.accMin || 0);
      var steps = Math.floor(total);
      for (var i = 0; i < steps; i++) minuteTick(st);
      st.accMin = total - steps;
      st.lastTick = now;
      if (steps > 0) changed = true;
      else if (now - last > 1000) st.lastTick = now;
    }
    S.save();
    return changed;
  }

  /* ---------- 商品使用 ---------- */
  function goodById(id) { return GOOD_BY_ID[id] || null; }
  function goodByName(name) { return GOOD_BY_NAME[name] || null; }

  function applyGood(st, g) {
    var c = statsMax(st);
    if (g.hunger) st.hunger = Math.min(st.hunger + g.hunger, c.hunger);
    if (g.clean) st.clean = Math.min(st.clean + g.clean, c.clean);
    var mood = (g.mood || 0) + ((g.kind === 'food' || g.kind === 'clean') ? 20 : 0);
    if (mood) st.mood = Math.min(st.mood + mood, c.mood);
    if (g.intel) st.intel += g.intel;
    if (g.charm) st.charm += g.charm;
    if (g.strong) st.strong += g.strong;
    if (!st.buffs) st.buffs = {};
    if (g.kind === 'background') {
      if (g.theme === 0) { delete st.buffs.background; st.bgTheme = 0; }
      else {
        st.buffs.background = { id: g.id, name: g.name, group: g.group || 0, leftMin: g.useTime || 0 };
        st.bgTheme = g.theme || 0;
      }
    } else if (g.useTime && g.group) {
      st.buffs[g.kind] = { id: g.id, name: g.name, group: g.group, leftMin: g.useTime };
    }
  }

  function useGood(petId, goodId) {
    var st = state(petId);
    var g = goodById(goodId);
    if (!g) return { ok: false, reason: 'no_good' };
    if (!(st.inventory[goodId] > 0)) return { ok: false, reason: 'no_item', good: g };
    if (g.kind === 'medicine' && st.health >= 5) return { ok: false, reason: 'healthy', good: g };
    st.inventory[goodId] -= 1;
    if (st.inventory[goodId] <= 0) delete st.inventory[goodId];
    var deltas = {};
    if (g.kind === 'medicine') {
      var h0 = st.health;
      applyGood(st, g);
      st.health = Math.min(5, st.health + (g.heal || 1));
      deltas.health = st.health - h0;
    } else if (g.kind === 'nums') {
      var target = g.target || 'yb';
      if (target === 'health') {
        var h1 = st.health;
        st.health = Math.max(1, Math.min(5, st.health + (g.value || 0)));
        deltas.health = st.health - h1;
      } else if (target === 'growth') {
        var g0 = st.growth;
        st.growth = Math.max(0, st.growth + (g.value || 0));
        deltas.growth = Math.round(st.growth - g0);
      } else {
        var y0 = st.coins;
        st.coins = Math.max(0, st.coins + (g.value || 0));
        deltas.yb = Math.round(st.coins - y0);
      }
    } else {
      applyGood(st, g);
    }
    var counter = { food: 'feed', clean: 'clean', toy: 'play' }[g.kind];
    if (counter) bumpCounter(st, counter);
    S.save();
    return { ok: true, good: g, deltas: deltas };
  }

  function autoUse(petId, kind) {
    var st = state(petId);
    var key = kind === 'food' ? 'hunger' : kind === 'clean' ? 'clean' : 'mood';
    var cand = GOODS.filter(function (g) { return g.kind === kind && st.inventory[g.id] > 0; });
    if (!cand.length) return { ok: false, reason: 'empty', kind: kind };
    cand.sort(function (a, b) {
      var ea = (a[key] || 0) + ((a.kind === 'food' || a.kind === 'clean') ? 20 : 0);
      var eb = (b[key] || 0) + ((b.kind === 'food' || b.kind === 'clean') ? 20 : 0);
      return eb - ea;
    });
    return useGood(petId, cand[0].id);
  }

  function petLove(petId) {
    var st = state(petId);
    var now = Date.now();
    if (now - (st.lastPetAt || 0) < 1200) return { ok: false, reason: 'cooldown' };
    st.lastPetAt = now;
    var v = randInt(5, 15);   // QQPet：回应小小心意心情 rand(5,15)
    st.mood = Math.min(st.mood + v, statsMax(st).mood);
    bumpCounter(st, 'pet');
    S.save();
    return { ok: true, mood: v };
  }

  function buy(petId, goodId) {
    var st = state(petId);
    var g = goodById(goodId);
    if (!g) return { ok: false, reason: 'no_good' };
    var lv = levelOf(st.growth).level;
    if (g.needLevel && lv < g.needLevel) return { ok: false, reason: 'level', good: g, needLevel: g.needLevel };
    if (st.coins < g.price) return { ok: false, reason: 'poor', good: g };
    st.coins -= g.price;
    st.inventory[goodId] = (st.inventory[goodId] || 0) + 1;
    S.save();
    return { ok: true, good: g };
  }

  /* ---------- 签到（QQPet：每日抽成长值数字 + 随机商品 1 件） ---------- */
  function signin(petId) {
    var st = state(petId);
    var t = qqToday();
    if (st.signinDate === t) return { ok: false, reason: 'done' };
    var e0 = randInt(0, 5); e0 = randInt(0, e0); e0 = randInt(0, e0);
    var tens = randInt(0, randInt(0, 9));
    var ones = randInt(0, 9);
    var value = Number(String(e0) + String(tens) + String(ones));
    st.growth += value;
    var g = randomLoot();
    st.inventory[g.id] = (st.inventory[g.id] || 0) + 1;
    st.signinDate = t;
    S.save();
    return { ok: true, growth: value, digits: [e0, tens, ones], good: g };
  }

  /* ---------- 任务 ---------- */
  function taskList(petId) {
    var st = state(petId);
    return (st.tasks || []).map(function (t) {
      return Object.assign({}, t, { progress: Math.min(st.counters[t.counter] || 0, t.target), lootName: (goodById(t.lootId) || {}).name || '' });
    });
  }
  function claim(petId, taskId) {
    var st = state(petId);
    var t = (st.tasks || []).find(function (x) { return x.id === taskId; });
    if (!t || t.claimed) return { ok: false, reason: 'claimed' };
    if ((st.counters[t.counter] || 0) < t.target) return { ok: false, reason: 'not_done' };
    t.claimed = true;
    st.coins += t.coins;
    var g = goodById(t.lootId);
    if (g) st.inventory[g.id] = (st.inventory[g.id] || 0) + 1;
    S.save();
    return { ok: true, task: t, lootName: g ? g.name : '' };
  }
  function claimableCount(petId) {
    var st = state(petId);
    return (st.tasks || []).filter(function (t) { return !t.claimed && (st.counters[t.counter] || 0) >= t.target; }).length;
  }

  /* ---------- 上学 ---------- */
  function subjectState(petId, subjectKey) {
    var st = state(petId);
    var s = SUBJECT_MAP[subjectKey];
    var v = st.study[subjectKey] || 0;
    var sc = schoolOf(v);
    var done = v - sc.prev;
    return {
      key: subjectKey, name: s.name, attr: s.attr, attrLabel: ATTR_LABEL[s.attr],
      progress: v, schoolKey: sc.key, schoolName: sc.name, schoolLabel: sc.key === 'xwzj' ? '研究生院 · 深造' : sc.name,
      lessons: done, classNum: sc.classNum, useTime: sc.useTime, gain: sc.gain,
      canExam: done >= sc.classNum, pct: Math.min(100, done / sc.classNum * 100),
      diploma: diplomaLabel(v), examKey: sc.key + '-' + subjectKey
    };
  }
  function subjectList(petId) {
    return SUBJECTS.map(function (s) { return subjectState(petId, s.key); });
  }
  function examKeyFor(petId, subjectKey) {
    var info = subjectState(petId, subjectKey);
    return info.canExam ? info.examKey : null;
  }
  function startStudy(petId, subjectKey) {
    var st = state(petId);
    var s = SUBJECT_MAP[subjectKey];
    if (!s) return { ok: false, reason: 'no_subject' };
    if (st.job) return { ok: false, reason: 'busy' };
    if (st.health !== 5) return { ok: false, reason: 'sick' };
    if (st.mood <= 0) return { ok: false, reason: 'sad' };
    var info = subjectState(petId, subjectKey);
    if (info.canExam) return { ok: false, reason: 'need_exam', examKey: info.examKey, subjectKey: subjectKey };
    var sc = schoolOf(info.progress);
    var now = Date.now();
    st.job = { cat: 'study', id: subjectKey, schoolKey: sc.key, startAt: now, endAt: now + sc.useTime * 60000 };
    S.save();
    return { ok: true, def: { name: s.name + '课', minutes: sc.useTime } };
  }
  function passExam(petId, subjectKey) {
    var st = state(petId);
    var s = SUBJECT_MAP[subjectKey];
    if (!s) return { ok: false, reason: 'no_subject' };
    var info = subjectState(petId, subjectKey);
    if (!info.canExam) return { ok: false, reason: 'not_ready' };
    st.study[subjectKey] = info.progress + 1;
    var next = subjectState(petId, subjectKey);
    st.pendingNews.push('升学啦！' + s.name + ' 拿到' + info.schoolName + '毕业，进入' + next.schoolLabel + '。');
    S.save();
    return { ok: true, subject: s.name, graduated: info.schoolName, next: next.schoolLabel, progress: next.progress };
  }

  /* ---------- 打工 ---------- */
  function workReq(def, st) {
    var reasons = [];
    var lv = levelOf(st.growth).level;
    if (def.needLevel && lv < def.needLevel) reasons.push('需要 Lv.' + def.needLevel + '（当前 Lv.' + lv + '）');
    if (def.education) Object.keys(def.education).forEach(function (k) {
      if ((st.study[k] || 0) < def.education[k]) {
        var needN = def.education[k];
        var stage = needN <= 10 ? '小学' : needN <= 31 ? '中学' : needN <= 72 ? '大学' : '研究生';
        reasons.push('需要' + (SUBJECT_MAP[k] ? SUBJECT_MAP[k].name : k) + '「' + stage + '毕业」（进度 ' + needN + '）');
      }
    });
    if (def.useArtt) Object.keys(def.useArtt).forEach(function (k) {
      if ((st[k] || 0) < def.useArtt[k]) reasons.push(ATTR_LABEL[k] + ' ≥ ' + def.useArtt[k]);
    });
    return reasons;
  }
  function workList(petId) {
    var st = state(petId);
    return WORKS.map(function (w) {
      var reasons = workReq(w, st);
      return { def: w, unlocked: !reasons.length, reasons: reasons };
    });
  }
  function startWork(petId, jobId) {
    var st = state(petId);
    var w = WORK_MAP[jobId];
    if (!w) return { ok: false, reason: 'no_job' };
    if (st.job) return { ok: false, reason: 'busy' };
    if (st.health !== 5) return { ok: false, reason: 'sick' };
    if (st.mood <= 0) return { ok: false, reason: 'sad' };
    var reasons = workReq(w, st);
    if (reasons.length) return { ok: false, reason: 'locked', why: reasons[0] };
    var now = Date.now();
    st.job = { cat: 'work', id: jobId, startAt: now, endAt: now + w.minutes * 60000 };
    S.save();
    return { ok: true, def: w };
  }

  /* ---------- 旅行 ---------- */
  function startTravel(petId) {
    var st = state(petId);
    if (st.job) return { ok: false, reason: 'busy' };
    if (st.health !== 5) return { ok: false, reason: 'sick' };
    if (st.mood <= 0) return { ok: false, reason: 'sad' };
    var prov = PROVINCES[randInt(0, PROVINCES.length - 1)];
    var now = Date.now();
    st.job = { cat: 'travel', id: prov, startAt: now, endAt: now + TRAVEL_MINUTES * 60000 };
    S.save();
    return { ok: true, def: { name: prov, minutes: TRAVEL_MINUTES } };
  }
  function album(petId) { return state(petId).album.slice().reverse(); }
  function visitedCount(petId) { return Object.keys(state(petId).visited || {}).length; }

  /* ---------- 统一的外出任务 ---------- */
  function finishJob(st) {
    var j = st.job;
    if (!j) return;
    if (j.cat === 'study') {
      var s = SUBJECT_MAP[j.id];
      var sc = schoolOf(st.study[j.id] || 0);
      var gainAttr = s ? s.attr : 'intel';
      st.study[j.id] = (st.study[j.id] || 0) + 1;
      st[gainAttr] += sc.gain;     // 每节课按学科加对应属性 +10/15/20/25/50（QQPet study good）
      bumpCounter(st, 'study');
      st.pendingNews.push('下课啦！' + (s ? s.name : '') + '进度 +1，' + ATTR_LABEL[gainAttr] + ' +' + sc.gain);
    } else if (j.cat === 'work') {
      var w = WORK_MAP[j.id];
      if (w) {
        st.coins += w.yb;
        if (w.attrs) Object.keys(w.attrs).forEach(function (k) { st[k] += w.attrs[k]; });
        bumpCounter(st, 'work');
        var gains = w.attrs ? Object.keys(w.attrs).map(function (k) { return ATTR_LABEL[k] + ' +' + w.attrs[k]; }).join('、') : '';
        st.pendingNews.push(w.name + '下班啦！赚到 ' + w.yb + ' 元宝' + (gains ? '，' + gains : ''));
      }
    } else if (j.cat === 'travel') {
      var prov = j.id;
      var isNew = !st.visited[prov];
      st.visited[prov] = (st.visited[prov] || 0) + 1;
      st.mood = Math.min(st.mood + TRAVEL_MOOD, statsMax(st).mood);
      var g = randomLoot();
      st.inventory[g.id] = (st.inventory[g.id] || 0) + 1;
      var theme = themeOf(prov);
      var souv = SOUVENIRS[randInt(0, SOUVENIRS.length - 1)];
      st.collection.push(souv);
      st.album.push({ id: PROVINCE_THEME[prov] || 'garden', name: prov, theme: theme.label, img: theme.img, date: qqToday(), souvenir: g.name, newProvince: isNew });
      bumpCounter(st, 'trip');
      st.pendingNews.push('从' + prov + '回来啦！' + (isNew ? '第一次去，' : '') + '带回「' + g.name + '」和一张' + theme.label + '明信片（心情 +' + TRAVEL_MOOD + '）');
    }
    st.job = null;
  }

  function jobState(petId) {
    var st = state(petId);
    if (!st.job) return null;
    var cat = st.job.cat;
    var label = jobLabel(st.job);
    var desc = '';
    if (cat === 'study') { var sc = schoolOf(st.study[st.job.id] || 0); desc = '课时 ' + sc.useTime + ' 分钟'; }
    else if (cat === 'work') { var w = WORK_MAP[st.job.id]; desc = w ? ('元宝 +' + w.yb + ' · ' + w.minutes + ' 分钟') : ''; }
    else { desc = '旅行 60 分钟 · 心情 +20'; }
    return {
      cat: cat, id: st.job.id, label: label, desc: desc,
      endAt: st.job.endAt, startAt: st.job.startAt, total: st.job.endAt - st.job.startAt,
      remain: Math.max(0, st.job.endAt - Date.now())
    };
  }
  function cancelJob(petId) {
    var st = state(petId);
    if (!st.job) return null;
    var cat = st.job.cat;
    st.job = null;
    S.save();
    return { cat: cat };
  }

  /* ---------- 看病（QQPet：诊金 (5-健康)×10，药费 50×1.2=60，背包里有药品则用药品抵药费） ---------- */
  function firstMedicine(st) {
    for (var i = 0; i < GOODS.length; i++) {
      var g = GOODS[i];
      if (g.kind === 'medicine' && st.inventory[g.id] > 0) return g;
    }
    return null;
  }
  function doctorPreview(petId) {
    var st = state(petId);
    var fee = (5 - st.health) * 10;
    var med = firstMedicine(st);
    var medCost = med ? 0 : Math.round(50 * 1.2);
    return { fee: fee, medCost: medCost, total: fee + medCost, hasPill: !!med, hasMed: !!med, medName: med ? med.name : '', medId: med ? med.id : '' };
  }
  function doctor(petId) {
    var st = state(petId);
    if (st.health >= 5) return { ok: false, reason: 'healthy' };
    var p = doctorPreview(petId);
    if (st.coins < p.total) return { ok: false, reason: 'poor', cost: p.total };
    st.coins -= p.total;
    if (p.hasPill) { st.inventory[p.medId] -= 1; if (st.inventory[p.medId] <= 0) delete st.inventory[p.medId]; }
    st.health = 5;
    S.save();
    return { ok: true, cost: p.total, fee: p.fee, medCost: p.medCost, usedPill: p.hasPill, medName: p.medName };
  }

  function activeBg(petId) {
    var st = state(petId);
    var b = st.buffs && st.buffs.background;
    return b ? { theme: st.bgTheme || 0, name: b.name, leftMin: b.leftMin, group: b.group || 0 } : null;
  }
  function activeBuffs(petId) {
    var st = state(petId);
    return Object.keys(st.buffs || {}).map(function (k) { return Object.assign({ kind: k }, st.buffs[k]); });
  }

  function popNews(petId) {
    var st = state(petId);
    if (!st.pendingNews || !st.pendingNews.length) return null;
    var n = st.pendingNews.shift();
    S.save();
    return n;
  }

  return {
    GOODS: GOODS, KIND_LABEL: KIND_LABEL, KIND_ORDER: KIND_ORDER, KIND_ICON: KIND_ICON, STAGE_LABEL: STAGE_LABEL,
    goodById: goodById, goodByName: goodByName, activeBg: activeBg, activeBuffs: activeBuffs,
    SUBJECTS: SUBJECTS, ATTR_LABEL: ATTR_LABEL, SCHOOLS: SCHOOLS, WORKS: WORKS,
    PROVINCES: PROVINCES, TRAVEL_MINUTES: TRAVEL_MINUTES, TRAVEL_MOOD: TRAVEL_MOOD,
    need: need, levelOf: levelOf, stageOf: stageOf, statsMax: statsMax,
    growthPerMinute: growthPerMinute, fatigue: fatigue, rand: randInt,
    state: state, settle: settle,
    useGood: useGood, autoUse: autoUse, petLove: petLove, buy: buy, signin: signin,
    taskList: taskList, claim: claim, claimableCount: claimableCount,
    subjectList: subjectList, subjectState: subjectState, examKeyFor: examKeyFor, startStudy: startStudy, passExam: passExam,
    workList: workList, startWork: startWork,
    startTravel: startTravel, album: album, visitedCount: visitedCount,
    jobState: jobState, cancelJob: cancelJob,
    doctorPreview: doctorPreview, doctor: doctor, popNews: popNews
  };
})();
