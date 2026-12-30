/* 种子数据与静态配置 —— 毛球日记 */
window.Seed = (function () {
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function daysAgo(n) {
    var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n);
    return fmtDate(d);
  }
  function daysLater(n) {
    var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n);
    return fmtDate(d);
  }

  var SPECIES = { cat: '猫', dog: '狗' };
  var GENDERS = { unknown:'未记录', male: '公', female: '母' };
  var WEIGHT_GOALS = { lose: '减重', maintain: '维持', gain: '增重' };
  var ACTIVITY = { low: '不爱动', normal: '正常', high: '活泼好动' };
  var AVATAR_TYPES = {
    cat_orange: { label: '橘猫', species: 'cat' },
    dog_shiba: { label: '棕色小狗', species: 'dog' }
  };

  var MOODS = [
    { key: 'happy', label: '开心', emoji: '😊', tone: 'good' },
    { key: 'calm', label: '平静', emoji: '😌', tone: 'good' },
    { key: 'playful', label: '活泼', emoji: '🐾', tone: 'good' },
    { key: 'sleepy', label: '犯困', emoji: '😴', tone: 'neutral' },
    { key: 'anxious', label: '焦虑', emoji: '😟', tone: 'warn' },
    { key: 'grumpy', label: '闹脾气', emoji: '😾', tone: 'warn' }
  ];

  var GOAL_LABELS = {
    skin_coat: '皮肤/被毛', gut: '肠胃', weight_loss: '体重管理', weight_gain: '增重/体弱',
    urinary: '泌尿', joint: '关节', hairball: '化毛', daily: '日常营养', immunity: '免疫',
    training: '训练奖励', appetite: '食欲', recovery: '体弱恢复'
  };

  var PRODUCTS = [
    {
      id: 'fishoil', name: '深海鱼油 Omega-3 软胶囊', brand: '毛球优选', category: 'supplement',
      species: ['cat', 'dog'], goals: ['skin_coat', 'joint', 'immunity'],
      ingredients: ['鱼油', 'Omega-3', 'EPA', 'DHA'], spec: '60 粒', price: 89,
      kcal: null, protein: null, fat: null, image: 'assets/pixel/item_fishoil.png',
      desc: '高纯度 EPA/DHA，帮助改善掉毛、皮屑，兼顾关节与免疫。'
    },
    {
      id: 'duck_cat', name: '鸭肉低敏无谷猫粮', brand: '毛球优选', category: 'staple',
      species: ['cat'], goals: ['weight_loss', 'skin_coat', 'gut', 'daily'],
      ingredients: ['鸭肉', '豌豆', '红薯'], spec: '1.5 kg', price: 126,
      kcal: 385, protein: 36, fat: 13, image: 'assets/pixel/item_catfood.png',
      desc: '单一鸭肉蛋白源，低脂配方，适合减重期和肠胃敏感、对鸡肉过敏的猫。'
    },
    {
      id: 'salmon_cat', name: '三文鱼美毛猫粮', brand: '毛球优选', category: 'staple',
      species: ['cat'], goals: ['skin_coat', 'hairball', 'daily'],
      ingredients: ['三文鱼', '鸡肉', '糙米'], spec: '1.5 kg', price: 139,
      kcal: 395, protein: 38, fat: 16, image: 'assets/pixel/item_catfood.png',
      desc: '富含不饱和脂肪酸，支持皮肤与被毛健康，帮助毛球排出。'
    },
    {
      id: 'chicken_cat', name: '鸡肉蔓越莓成猫粮', brand: '毛球优选', category: 'staple',
      species: ['cat'], goals: ['daily', 'urinary'],
      ingredients: ['鸡肉', '蔓越莓', '糙米'], spec: '1.5 kg', price: 99,
      kcal: 400, protein: 35, fat: 15, image: 'assets/pixel/item_catfood.png',
      desc: '全价成猫粮，添加蔓越莓支持泌尿道健康。'
    },
    {
      id: 'probiotic', name: '肠胃益生菌粉', brand: '毛球优选', category: 'supplement',
      species: ['cat', 'dog'], goals: ['gut'],
      ingredients: ['益生菌', '布拉氏酵母', '低聚果糖'], spec: '30 条', price: 79,
      kcal: null, protein: null, fat: null, image: 'assets/pixel/item_probiotic.png',
      desc: '帮助稳定肠道菌群，换粮期、软便时使用。'
    },
    {
      id: 'loss_dog', name: '低脂高纤减重犬粮', brand: '毛球优选', category: 'staple',
      species: ['dog'], goals: ['weight_loss', 'daily'],
      ingredients: ['鸡肉', '燕麦', '甜菜粕'], spec: '2 kg', price: 159,
      kcal: 318, protein: 30, fat: 9, image: 'assets/pixel/item_dogfood.png',
      desc: '降低脂肪、提升纤维与饱腹感，帮狗狗稳步减重。'
    },
    {
      id: 'salmon_dog', name: '三文鱼美毛犬粮', brand: '毛球优选', category: 'staple',
      species: ['dog'], goals: ['skin_coat', 'daily'],
      ingredients: ['三文鱼', '鸡肉', '糙米'], spec: '2 kg', price: 149,
      kcal: 378, protein: 32, fat: 15, image: 'assets/pixel/item_dogfood.png',
      desc: '三文鱼提供 Omega-3，改善被毛光泽与皮肤屏障。'
    },
    {
      id: 'joint', name: '关节养护软骨素片', brand: '毛球优选', category: 'supplement',
      species: ['dog'], goals: ['joint'],
      ingredients: ['葡萄糖胺', '软骨素', 'MSM'], spec: '90 片', price: 119,
      kcal: null, protein: null, fat: null, image: 'assets/pixel/item_probiotic.png',
      desc: '适合高龄、大型犬或运动量大的狗狗，支持关节软骨。'
    },
    {
      id: 'freeze_chicken', name: '冻干鸡肉粒', brand: '毛球优选', category: 'snack',
      species: ['cat', 'dog'], goals: ['training', 'weight_gain'],
      ingredients: ['鸡肉'], spec: '100 g', price: 59,
      kcal: 450, protein: 72, fat: 18, image: 'assets/pixel/item_treats.png',
      desc: '高蛋白冻干，训练奖励或拌粮提味，不宜超过每日热量的 10%。'
    },
    {
      id: 'freeze_salmon', name: '冻干三文鱼粒', brand: '毛球优选', category: 'snack',
      species: ['cat', 'dog'], goals: ['skin_coat', 'training'],
      ingredients: ['三文鱼'], spec: '80 g', price: 69,
      kcal: 440, protein: 65, fat: 22, image: 'assets/pixel/item_treats.png',
      desc: '富含 Omega-3 的冻干零食，美毛同时可作训练奖励。'
    },
    {
      id: 'gel', name: '营养膏（体弱/术后）', brand: '毛球优选', category: 'supplement',
      species: ['cat', 'dog'], goals: ['weight_gain', 'appetite', 'immunity'],
      ingredients: ['牛磺酸', '维生素B族', '鱼油'], spec: '120 g', price: 88,
      kcal: null, protein: null, fat: null, image: 'assets/pixel/item_gel.png',
      desc: '高能量易吸收，适合食欲差、体弱或恢复期补充。'
    },
    {
      id: 'urinary', name: '泌尿健康蔓越莓片', brand: '毛球优选', category: 'supplement',
      species: ['cat'], goals: ['urinary'],
      ingredients: ['蔓越莓', 'D-甘露糖'], spec: '60 片', price: 85,
      kcal: null, protein: null, fat: null, image: 'assets/pixel/item_probiotic.png',
      desc: '帮助维持泌尿道环境，适合成年猫日常养护。'
    },
    {
      id: 'hairball', name: '化毛膏', brand: '毛球优选', category: 'supplement',
      species: ['cat'], goals: ['hairball'],
      ingredients: ['麦芽', '卵磷脂'], spec: '120 g', price: 55,
      kcal: null, protein: null, fat: null, image: 'assets/pixel/item_gel.png',
      desc: '帮助毛球随粪便排出，换毛季必备。'
    }
  ];

  var ALT_FOODS = {
    skin_coat: ['熟三文鱼（去刺）约 30g/天', '熟蛋黄 1/2 个，每周 2 次', '少量亚麻籽油（约 1/4 茶匙）'],
    gut: ['蒸南瓜泥 2 勺', '白水煮鸡胸肉（撕碎、少油）', '米汤或白粥少量'],
    weight_loss: ['蒸南瓜 2 勺替代部分零食', '水煮青豆少量', '低脂鸡胸肉约 20g'],
    weight_gain: ['鸡胸肉泥约 30g', '宠物羊奶粉少量', '熟蛋黄 1 个'],
    urinary: ['增加湿粮和饮水', '流动饮水机', '水碗分散放置'],
    hairball: ['猫草', '增加梳毛频率', '多饮水'],
    joint: ['控制体重减轻关节负担', '温和散步', '家里铺防滑垫'],
    daily: ['保持定时定量', '备足清洁饮水', '换粮 7 天过渡']
  };

  var REMINDER_TYPES = { vaccine: '疫苗', deworm: '驱虫', checkup: '体检', other: '其他' };
  var CARE_TYPES = { feed: '喂食', med: '用药', care: '护理' };
  var RECORD_TYPES = { visit: '就诊记录', report: '体检报告', med: '用药记录', allergy: '过敏史' };

  function defaultState() {
    return {
      version: 1,
      activePetId: 'p1',
      pets: [
        {
          id: 'p1', name: '年糕', species: 'cat', breed: '橘猫', birthday: '2024-03-18',
          gender: 'male', neutered: true, color: '橘白', weightGoal: 'lose', targetWeight: 4.8,
          activity: 'normal', skinIssue: false, gutSensitive: true, allergies: ['鸡肉'],
          avatarType: 'cat_orange', createdAt: '2026-01-10'
        },
        {
          id: 'p2', name: '豆包', species: 'dog', breed: '柴犬', birthday: '2023-09-02',
          gender: 'male', neutered: true, color: '赤柴', weightGoal: 'maintain', targetWeight: 11,
          activity: 'high', skinIssue: true, gutSensitive: false, allergies: [],
          avatarType: 'dog_shiba', createdAt: '2026-02-01'
        }
      ],
      weights: [
        { id: 'w1', petId: 'p1', date: daysAgo(58), weight: 5.55, note: '' },
        { id: 'w2', petId: 'p1', date: daysAgo(50), weight: 5.50, note: '' },
        { id: 'w3', petId: 'p1', date: daysAgo(44), weight: 5.47, note: '' },
        { id: 'w4', petId: 'p1', date: daysAgo(37), weight: 5.42, note: '' },
        { id: 'w5', petId: 'p1', date: daysAgo(30), weight: 5.38, note: '' },
        { id: 'w6', petId: 'p1', date: daysAgo(23), weight: 5.34, note: '' },
        { id: 'w7', petId: 'p1', date: daysAgo(16), weight: 5.30, note: '' },
        { id: 'w8', petId: 'p1', date: daysAgo(10), weight: 5.26, note: '换粮第 1 天' },
        { id: 'w9', petId: 'p1', date: daysAgo(5), weight: 5.22, note: '' },
        { id: 'w10', petId: 'p1', date: daysAgo(1), weight: 5.18, note: '' },
        { id: 'w11', petId: 'p2', date: daysAgo(56), weight: 11.20, note: '' },
        { id: 'w12', petId: 'p2', date: daysAgo(44), weight: 11.26, note: '' },
        { id: 'w13', petId: 'p2', date: daysAgo(31), weight: 11.32, note: '' },
        { id: 'w14', petId: 'p2', date: daysAgo(18), weight: 11.30, note: '' },
        { id: 'w15', petId: 'p2', date: daysAgo(6), weight: 11.38, note: '' },
        { id: 'w16', petId: 'p2', date: daysAgo(1), weight: 11.42, note: '' }
      ],
      moods: [
        { id: 'm1', petId: 'p1', date: daysAgo(0), mood: 'happy', note: '今天主动蹭腿' },
        { id: 'm2', petId: 'p1', date: daysAgo(1), mood: 'playful', note: '' },
        { id: 'm3', petId: 'p1', date: daysAgo(2), mood: 'calm', note: '' },
        { id: 'm4', petId: 'p1', date: daysAgo(3), mood: 'sleepy', note: '下午一直在睡' },
        { id: 'm5', petId: 'p1', date: daysAgo(5), mood: 'happy', note: '' },
        { id: 'm6', petId: 'p1', date: daysAgo(6), mood: 'calm', note: '' },
        { id: 'm7', petId: 'p1', date: daysAgo(8), mood: 'playful', note: '' },
        { id: 'm8', petId: 'p1', date: daysAgo(9), mood: 'anxious', note: '换粮后有点不安' },
        { id: 'm9', petId: 'p2', date: daysAgo(0), mood: 'playful', note: '出门遛弯很兴奋' },
        { id: 'm10', petId: 'p2', date: daysAgo(1), mood: 'happy', note: '' },
        { id: 'm11', petId: 'p2', date: daysAgo(2), mood: 'calm', note: '' },
        { id: 'm12', petId: 'p2', date: daysAgo(4), mood: 'sleepy', note: '' },
        { id: 'm13', petId: 'p2', date: daysAgo(6), mood: 'happy', note: '' },
        { id: 'm14', petId: 'p2', date: daysAgo(7), mood: 'playful', note: '' }
      ],
      cares: [
        { id: 'c1', petId: 'p1', date: daysAgo(0), type: 'feed', item: '鸭肉低敏无谷猫粮', detail: '40 g' },
        { id: 'c2', petId: 'p1', date: daysAgo(0), type: 'care', item: '梳毛', detail: '5 分钟' },
        { id: 'c3', petId: 'p1', date: daysAgo(1), type: 'feed', item: '鸭肉低敏无谷猫粮', detail: '80 g（分两餐）' },
        { id: 'c4', petId: 'p1', date: daysAgo(1), type: 'med', item: '肠胃益生菌粉', detail: '半条，拌粮' },
        { id: 'c5', petId: 'p1', date: daysAgo(2), type: 'feed', item: '鸭肉低敏无谷猫粮', detail: '80 g' },
        { id: 'c6', petId: 'p2', date: daysAgo(0), type: 'feed', item: '三文鱼美毛犬粮', detail: '120 g' },
        { id: 'c7', petId: 'p2', date: daysAgo(0), type: 'care', item: '梳毛', detail: '10 分钟' },
        { id: 'c8', petId: 'p2', date: daysAgo(1), type: 'feed', item: '三文鱼美毛犬粮', detail: '240 g（分两餐）' },
        { id: 'c9', petId: 'p2', date: daysAgo(2), type: 'care', item: '刷牙', detail: '2 分钟' }
      ],
      meals: [
        { id: 'f1', petId: 'p1', date: daysAgo(1), appetite: 'half', stool: 'soft', vomit: false, note: '换粮第二天，便便偏软' },
        { id: 'f2', petId: 'p1', date: daysAgo(3), appetite: 'good', stool: 'normal', vomit: false, note: '' },
        { id: 'f3', petId: 'p2', date: daysAgo(1), appetite: 'good', stool: 'normal', vomit: false, note: '' },
        { id: 'f4', petId: 'p2', date: daysAgo(4), appetite: 'good', stool: 'normal', vomit: false, note: '' }
      ],
      reminders: [
        { id: 'r1', petId: 'p1', type: 'vaccine', title: '猫三联加强针', dueDate: daysLater(30), done: false },
        { id: 'r2', petId: 'p1', type: 'deworm', title: '体内驱虫', dueDate: daysAgo(2), done: false },
        { id: 'r3', petId: 'p1', type: 'deworm', title: '体外驱虫', dueDate: daysLater(18), done: false },
        { id: 'r4', petId: 'p2', type: 'vaccine', title: '狂犬疫苗', dueDate: daysLater(45), done: false },
        { id: 'r5', petId: 'p2', type: 'checkup', title: '年度体检', dueDate: daysLater(5), done: false },
        { id: 'r6', petId: 'p2', type: 'deworm', title: '体内驱虫', dueDate: daysLater(12), done: false },
        { id: 'r7', petId: 'p2', type: 'deworm', title: '体外驱虫', dueDate: daysAgo(12), done: true, doneAt: daysAgo(12) }
      ],
      records: [
        { id: 'hr1', petId: 'p1', date: daysAgo(40), type: 'visit', title: '肠胃炎复诊', content: '便检未见寄生虫，医生建议观察饮食，换低敏粮过渡。', images: [] },
        { id: 'hr2', petId: 'p1', date: daysAgo(60), type: 'allergy', title: '鸡肉过敏', content: '食用含鸡肉零食后出现软便、瘙痒。', images: [] },
        { id: 'hr3', petId: 'p2', date: daysAgo(72), type: 'report', title: '年度体检报告', content: '血常规、生化未见明显异常；体重略高于理想范围，建议控制零食。', images: [] },
        { id: 'hr4', petId: 'p2', date: daysAgo(20), type: 'visit', title: '皮肤复诊', content: '换毛季皮屑增多，医生建议补充 Omega-3 并增加梳毛。', images: [] }
      ],
      carts: [],        // {petId?no: {productId, qty}}
      orders: [],
      chats: {},
      settings: { aiEndpoint: '' }
    };
  }

  return {
    SPECIES: SPECIES, GENDERS: GENDERS, WEIGHT_GOALS: WEIGHT_GOALS, ACTIVITY: ACTIVITY,
    AVATAR_TYPES: AVATAR_TYPES, MOODS: MOODS, GOAL_LABELS: GOAL_LABELS, PRODUCTS: PRODUCTS,
    ALT_FOODS: ALT_FOODS, REMINDER_TYPES: REMINDER_TYPES, CARE_TYPES: CARE_TYPES,
    RECORD_TYPES: RECORD_TYPES, defaultState: defaultState,
    fmtDate: fmtDate, daysAgo: daysAgo, daysLater: daysLater
  };
})();
