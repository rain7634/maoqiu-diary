/* 营养推算、商城商品匹配、像素分身状态 */
window.Nutrition = (function () {
  var S = window.Store;

  function analyze(pet) {
    var latest = S.weightSeries(pet.id).filter(r=>r.source!=='demo'&&r.date<=S.today()).at(-1);
    var weight = latest ? latest.weight : (Number(pet.targetWeight) || 4);
    var months = S.petAgeMonths(pet);
    var lifeStage = months==null ? "unknown" : months < 12 ? 'junior' : (months >= 84 ? 'senior' : 'adult');

    var rer = 70 * Math.pow(weight, 0.75);
    var factor;
    if (pet.species === 'cat') {
      if (lifeStage === 'junior') factor = 2.4;
      else {
        factor = pet.neutered ? 1.2 : 1.4;
        if (lifeStage === 'senior') factor *= 0.95;
        if (pet.weightGoal === 'lose') factor = 0.8;
        else if (pet.weightGoal === 'gain') factor = 1.2;
      }
      if (pet.activity === 'high') factor *= 1.1;
      if (pet.activity === 'low') factor *= 0.95;
    } else {
      if (lifeStage === 'junior') factor = 2.8;
      else {
        factor = pet.neutered ? 1.6 : 1.8;
        if (lifeStage === 'senior') factor *= 0.95;
        if (pet.weightGoal === 'lose') factor = 1.0;
        else if (pet.weightGoal === 'gain') factor = 1.6;
      }
      if (pet.activity === 'high') factor *= 1.15;
      if (pet.activity === 'low') factor *= 0.9;
    }
    var mer = Math.max(60, Math.round(rer * factor));

    var issues = S.recentMealIssues(pet.id);
    var needs = [];
    function addNeed(key, weightScore, reason) {
      var found = needs.find(function (n) { return n.key === key; });
      if (found) { found.weight = Math.max(found.weight, weightScore); if (found.reason.indexOf(reason) === -1) found.reason += '；' + reason; }
      else needs.push({ key: key, label: Seed.GOAL_LABELS[key] || key, weight: weightScore, reason: reason });
    }
    if (pet.skinIssue) addNeed('skin_coat', 3, '档案标记皮肤/掉毛问题');
    if (pet.gutSensitive) addNeed('gut', 3, '档案标记肠胃敏感');
    if (issues.soft > 0) addNeed('gut', 2, '近 7 天有软便记录');
    if (issues.vomit > 0) addNeed('gut', 2, '近 7 天有呕吐记录');
    if (pet.weightGoal === 'lose') addNeed('weight_loss', 3, '当前目标为减重');
    if (pet.weightGoal === 'gain') addNeed('weight_gain', 3, '当前目标为增重');
    if (lifeStage === 'senior') addNeed('joint', pet.species === 'dog' ? 2 : 1, '步入老年阶段，关注关节');
    if (lifeStage === 'junior') addNeed('daily', 2, '幼年阶段，需要充足营养');
    if (pet.species === 'cat' && lifeStage === 'adult') addNeed('hairball', 1, '成年猫换毛季可关注毛球');
    if (pet.species === 'dog' && pet.activity === 'high') addNeed('joint', 1, '活动量大，注意关节养护');
    if (issues.lowAppetite >= 1) addNeed('appetite', 2, '近期食欲一般');
    if (!needs.length) addNeed('daily', 1, '维持日常营养均衡');

    needs.sort(function (a, b) { return b.weight - a.weight; });
    var waterMin = Math.round(weight * 45), waterMax = Math.round(weight * 60);
    var snackMax = Math.round(mer * 0.1);

    return {
      weight: weight, months: months, lifeStage: lifeStage, rer: Math.round(rer),
      factor: +factor.toFixed(2), mer: mer, needs: needs, issues: issues,
      waterMin: waterMin, waterMax: waterMax, snackMax: snackMax
    };
  }

  function allergenHit(product, allergies) {
    if (!allergies || !allergies.length) return null;
    var text = (product.name + ' ' + product.ingredients.join(' ')).toLowerCase();
    return allergies.find(function (a) { return a && text.indexOf(String(a).toLowerCase()) !== -1; }) || null;
  }

  function scoreProduct(product, pet, needs) {
    if (product.species.indexOf(pet.species) === -1) return null;
    if (allergenHit(product, pet.allergies)) return null;
    var score = 0, reasons = [], hits = [];
    needs.forEach(function (n) {
      if (product.goals.indexOf(n.key) !== -1 && n.key !== 'daily') {
        score += n.weight * 10;
        hits.push(n.key);
        reasons.push('命中「' + n.label + '」：' + n.reason);
      }
    });
    if (product.goals.indexOf('daily') !== -1) score += 1;
    return { product: product, score: score, reasons: reasons, hits: hits };
  }

  function recommend(pet) {
    var a = analyze(pet);
    var filteredOut = [];
    var buckets = { staple: [], supplement: [], snack: [] };
    Seed.PRODUCTS.forEach(function (product) {
      var res = scoreProduct(product, pet, a.needs);
      if (!res) {
        if (allergenHit(product, pet.allergies) && product.species.indexOf(pet.species) !== -1) {
          filteredOut.push({ name: product.name, allergen: allergenHit(product, pet.allergies) });
        }
        return;
      }
      if (res.score <= 0) return;
      var b = buckets[product.category];
      if (b) b.push(res);
    });
    Object.keys(buckets).forEach(function (k) {
      buckets[k].sort(function (x, y) { return y.score - x.score || x.product.price - y.product.price; });
    });

    var staples = buckets.staple.slice(0, 2);
    var supplements = buckets.supplement.slice(0, 3);
    var snacks = buckets.snack.slice(0, 2);

    var primary = staples[0] || null;
    var grams = Number(pet.foodEnergy)>0 ? Math.round(a.mer*1000/Number(pet.foodEnergy)) : (primary && primary.product.kcal) ? Math.round(a.mer / primary.product.kcal * 100) : null;
    var mealCount = pet.species === 'cat' ? 3 : 2;
    var perMeal = grams ? Math.round(grams / mealCount) : null;

    var warnings = [];
    if (filteredOut.length) {
      var names = filteredOut.map(function (f) { return f.name + '（含' + f.allergen + '）'; });
      warnings.push('已按过敏原「' + pet.allergies.join('、') + '」过滤 ' + filteredOut.length + ' 件商品：' + names.join('、'));
    }
    if (a.issues.soft > 0) warnings.push('近 7 天有 ' + a.issues.soft + ' 次软便，优先选择肠道友好配方，先不要尝试新零食');
    if (a.issues.vomit > 0) warnings.push('近 7 天有呕吐记录，如持续超过 24 小时或伴随精神差，请尽快就医');
    if (a.issues.lowAppetite >= 1) warnings.push('近期食欲一般，可少量多餐，必要时在食谱里加入适口性更好的湿粮');

    var altKeys = [];
    a.needs.forEach(function (n) { if (n.key !== 'daily' && altKeys.indexOf(n.key) === -1) altKeys.push(n.key); });
    if (!altKeys.length) altKeys.push('daily');
    var alternatives = altKeys.map(function (k) {
      return { key: k, label: Seed.GOAL_LABELS[k] || k, foods: Seed.ALT_FOODS[k] || Seed.ALT_FOODS.daily };
    });

    return {
      analysis: a,
      staples: staples, supplements: supplements, snacks: snacks,
      primary: primary, grams: grams, perMeal: perMeal, mealCount: mealCount,
      filteredOut: filteredOut, warnings: warnings, alternatives: alternatives
    };
  }

  return { analyze: analyze, recommend: recommend, allergenHit: allergenHit };
})();

window.AvatarLogic = (function () {
  var S = window.Store;
  var LEVEL_NAMES = ['初相识', '有点熟了', '好伙伴', '形影不离', '灵魂搭档'];

  function state(petId) {
    var pet = S.petById(petId);
    var latest = S.latestWeight(petId);
    var moodRec = S.todayMood(petId);
    var moodKey = moodRec ? moodRec.mood : null;
    var feeds = S.todayFeeds(petId);
    var issues = S.recentMealIssues(petId);
    var st = S.streak(petId);
    var hour = new Date().getHours();

    var diff = (latest && pet.targetWeight) ? +(latest.weight - pet.targetWeight).toFixed(2) : null;
    var reached = false;
    if (diff != null) {
      if (pet.weightGoal === 'lose' && diff <= 0.15) reached = true;
      if (pet.weightGoal === 'gain' && diff >= -0.15) reached = true;
      if (pet.weightGoal === 'maintain' && Math.abs(diff) <= 0.15) reached = true;
    }

    var key, title, reason;
    if (issues.issues >= 2 || moodKey === 'anxious' || moodKey === 'grumpy') {
      key = 'unwell'; title = '不太舒服';
      if (issues.issues >= 2) reason = '近 7 天有 ' + issues.issues + ' 次肠胃异常记录，分身在提醒你多留意它的状态';
      else reason = '今天的心情打卡是「' + S.moodByKey(moodKey).label + '」，多陪陪它';
    } else if (feeds.length === 0 && hour >= 9) {
      key = 'hungry'; title = '有点饿了';
      reason = '今天还没有喂食打卡，先给它安排一顿吧';
    } else if (moodKey === 'sleepy') {
      key = 'sleepy'; title = '犯困中';
      reason = '今天的心情打卡是「犯困」，让它在阳光下打个盹吧';
    } else if (reached && st.hasToday && (moodKey === 'happy' || moodKey === 'playful' || moodKey === 'calm')) {
      key = 'celebrate'; title = '开心庆祝';
      reason = '体重已达到目标，今天也完成了打卡';
    } else if (moodKey === 'happy' || moodKey === 'playful') {
      key = 'happy'; title = '心情不错';
      reason = '今天的心情打卡是「' + S.moodByKey(moodKey).label + '」，分身的尾巴翘起来了';
    } else if (st.days === 0) {
      key = 'sleepy'; title = '有点想你';
      reason = '好几天没有打卡了，分身有点安静，记录一下体重或心情它就会回来';
    } else {
      key = 'normal'; title = '状态平稳';
      reason = '今天的记录很规律，继续保持';
    }

    var level = Math.min(5, 1 + Math.floor(st.days / 7));
    var img = 'assets/pixel/' + (pet.avatarType || 'cat_orange') + '_' + key + '.png';

    return {
      key: key, title: title, reason: reason, image: img,
      streak: st.days, hasToday: st.hasToday, level: level, levelName: LEVEL_NAMES[level - 1],
      moodKey: moodKey, issues: issues, reached: reached, diff: diff,
      weight: latest ? latest.weight : null, target: pet.targetWeight
    };
  }

  return { state: state, LEVEL_NAMES: LEVEL_NAMES };
})();
