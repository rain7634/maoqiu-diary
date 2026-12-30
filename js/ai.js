/* AI 健康咨询：当前本地 mock，已预留 POST /api/ai/chat 代理接口 */
window.AI = (function () {
  function buildContext(pet) {
    var lw = Store.weightSeries(pet.id).filter(r=>r.source!=='demo'&&r.date<=Store.today()).at(-1);
    var mood = Store.todayMood(pet.id);
    var issues = Store.recentMealIssues(pet.id);
    return {
      pet: {
        name: pet.name, species: pet.species, breed: pet.breed,
        ageMonths: Store.petAgeMonths(pet), neutered: pet.neutered,
        weightGoal: pet.weightGoal, targetWeight: pet.targetWeight,
        allergies: pet.allergies, skinIssue: pet.skinIssue, gutSensitive: pet.gutSensitive
      },
      latestWeight: lw ? lw.weight : null,
      todayMood: mood && mood.source!=="demo" ? mood.mood : null,
      recentIssues: issues.total ? { feedbackCount:issues.total, soft: issues.soft, vomit: issues.vomit, lowAppetite: issues.lowAppetite } : null
    };
  }

  function head(pet) {
    var lw = Store.latestWeight(pet.id);
    return '关于「' + pet.name + '」（' + (pet.breed || Seed.SPECIES[pet.species]) + '，' + Store.ageLabel(pet) +
      (lw ? '，' + lw.weight.toFixed(2) + ' kg' : '') + '）：\n';
  }

  var DISCLAIMER = '\n\n以上为一般性护理参考，不能替代兽医诊断；如出现持续呕吐、精神沉郁、便血或超过 24 小时不吃东西，请尽快就医。';

  function mockReply(pet, q) {
    var lw = Store.latestWeight(pet.id);
    var issues = Store.recentMealIssues(pet.id);
    if(!lw&&/喝水|饮水|水碗|尿/.test(q))return '尚无体重记录，无法估算个体饮水量。';
    var waterMin = Math.round((lw ? lw.weight : 4) * 45), waterMax = Math.round((lw ? lw.weight : 4) * 60);
    var tests = [
      { re: /你好|您好|hi|hello/i, body: function () {
        return '你好，我是 ' + pet.name + ' 的 AI 助手。可以直接问我掉毛、体重、软便、疫苗、驱虫、换粮、饮水等问题，我会结合它的档案和最近记录回答。';
      } },
      { re: /掉毛|皮屑|皮肤|毛发|美毛|毛球/, body: function () {
        return '掉毛增多常见于换毛季、饮食中 Omega-3 不足、压力或皮肤问题。\n1) 先看皮肤有没有红点、皮屑或结痂，有的话优先就医；\n2) 每周梳毛 3–5 次，帮助去除浮毛；\n3) 可以在食谱里选择「皮肤/被毛」方向的营养补充（如鱼油类），连续 4–6 周观察变化。\n如果出现局部秃斑、频繁抓挠或皮肤发红，建议尽快去宠物医院检查。';
      } },
      { re: /体重|胖|瘦|减肥|增重/, body: function () {
        var target = pet.targetWeight ? ('，目标 ' + pet.targetWeight + ' kg') : '';
        return '目前体重 ' + (lw ? lw.weight.toFixed(2) + ' kg' : '还没有记录') + target + '。看体重趋势比看单次数值更可靠：每周变化控制在体重的 1% 左右比较理想。可以到「宠物健康」查看称重记录。';
      } },
      { re: /软便|拉稀|便便|大便|肠胃|拉肚子|腹泻/, body: function () {
        var extra = issues.soft > 0 ? ('最近 7 天已经记录了 ' + issues.soft + ' 次软便，') : '';
        return extra + '换粮期软便很常见，建议用 7 天过渡法（新粮 25% → 50% → 75% → 100%），暂停新零食，益生菌可以帮助稳定菌群。如果软便超过 2 天、变成水样便，或伴随呕吐、精神差，请尽快就医。';
      } },
      { re: /呕吐|吐了|吐黄水/, body: function () {
        return '偶尔吐毛球或吃太快后吐一点未消化食物，先观察即可；如果频繁呕吐（一天多次）、吐黄绿色液体、伴随精神差或拒食，需要尽快就医。记录呕吐时间与内容物，对医生判断很有帮助。';
      } },
      { re: /疫苗/, body: function () {
        return '疫苗间隔与年龄、疫苗种类有关：幼猫/幼犬首年通常需要 2–3 针基础免疫，之后每年加强；狂犬疫苗按当地规定每年接种。具体以免疫本为准，可以在「提醒中心」设置疫苗到期提醒。';
      } },
      { re: /驱虫/, body: function () {
        return '体内驱虫一般每 1–3 个月一次（看是否外出、是否吃生食），体外驱虫建议每月一次；经常出门、接触其他动物，频率要更高。可以在「提醒中心」记录最近一次驱虫并设置下次提醒。';
      } },
      { re: /绝育/, body: function () {
        if (pet.neutered) return '绝育后基础代谢会下降，更容易发胖。建议绝育后把每日热量下调约 10–20%，并增加互动运动。' + pet.name + ' 已绝育，食谱会按绝育系数计算每日热量。';
        return '如果还没绝育，发情期出现情绪波动、食欲下降、频繁叫都属于常见情况；是否绝育建议和兽医沟通，结合年龄与健康状况决定。';
      } },
      { re: /换粮|换食谱|换猫粮|换狗粮/, body: function () {
        return '换粮用 7 天过渡法：第 1–2 天新粮 25%，第 3–4 天 50%，第 5–6 天 75%，第 7 天完全替换。期间观察便便和食欲，出现软便就放慢节奏；' + (issues.soft > 0 ? '最近已经有点软便，建议先把过渡期拉长到 10 天。' : '同时先不要尝试新零食。');
      } },
      { re: /鱼油|营养|补充|维生素|Omega/i, body: function () {
        return '鱼油里的 Omega-3 对皮肤、被毛和关节都有帮助，随餐喂吸收更好。补充剂从少量开始，连续 4–6 周观察被毛变化；如果正在服用其他药物，先咨询兽医。';
      } },
      { re: /喝水|饮水|水碗|尿/, body: function () {
        return '饮水量大致按每公斤体重 45–60 ml 估算，' + pet.name + ' 每天约 ' + waterMin + '–' + waterMax + ' ml。可以通过湿粮、流动饮水机、多放几个水碗来提高饮水量。尿量明显增多或减少都值得留意。';
      } },
      { re: /食欲|不吃|没胃口|挑食/, body: function () {
        return '食欲差先排查原因：换粮太快、零食过多、天气闷热，或口腔疼痛。可以少量多餐、把主粮用温水泡软提高适口性。连续 24 小时不吃东西，或伴随呕吐、腹泻，请尽快就医。';
      } }
    ];
    for (var i = 0; i < tests.length; i++) {
      if (tests[i].re.test(q)) return head(pet) + tests[i].body() + DISCLAIMER;
    }
    return head(pet) + '可以再具体描述一下它的情况吗？比如症状出现多久了、有没有呕吐或软便、精神和食欲如何。也可以问我：掉毛、体重、软便、疫苗、驱虫、换粮、绝育、鱼油、饮水。' + DISCLAIMER;
  }

  async function request(body){
    const endpoint=Store.getState().settings.aiEndpoint
    if(!endpoint)throw Error('未设置接口')
    const r=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)})
    if(!r.ok)throw Error('服务不可用')
    const data=await r.json(),result=data.reply||data.content||data.message
    if(typeof result!=='string'||!result.trim())throw Error('无可用回答')
    return result.trim()
  }
  function lookup(p,q){
    const today=Store.today()
    const date=/今天/.test(q)?today:/明天/.test(q)?Seed.daysLater(1):/后天/.test(q)?Seed.daysLater(2):/昨天/.test(q)?Seed.daysAgo(1):null
    const list=(label,rows)=>label+' · '+(rows.length?rows.length+' 条'+(rows.length>6?'，显示前 6 条':'')+'\n'+rows.slice(0,6).join('\n'):'没有符合条件的记录。')
    if(/提醒|待办|到期|要做什么|有什么安排|下次.*(驱虫|疫苗|体检)/.test(q)){
      const topic=q.match(/驱虫|疫苗|体检/)?.[0]
      return list((date||'全部日期')+'未完成提醒',Store.remindersOf(p.id,true)
        .filter(r=>r.source!=='demo'&&(!date||r.dueDate===date)&&(!topic||(r.title+Seed.REMINDER_TYPES[r.type]).includes(topic)))
        .map(r=>r.dueDate+'  '+r.title+(r.priority==='quiet'?'（静默）':'')))
    }
    if(/备份|导出|恢复数据|家庭|共同照护/.test(q))return '打开「家庭与数据」，可以切换照护人、备份或恢复档案。照护人目前仅在本机共享。'
    if(/陪伴空间|数字分身|陪它玩/.test(q))return '点击下方「去陪它」去看看'+p.name+'。虚拟互动和真实照护记录分开保存。'
    if(/宠物档案|什么品种|几岁|生日/.test(q))return [p.name,p.breed||Seed.SPECIES[p.species],p.birthday?'生日 '+p.birthday:'未填写生日'].join(' · ')
    if(/怎么办|正常吗|为什么|应该|建议|如何|能不能|需要|怎么治/.test(q))return
    const rows=Life.events(p).filter(r=>r.source!=='demo'&&r.source!=='virtual'&&r.date<=today&&(!date||r.date===date))
    const topic=/体重|多重/.test(q)?/体重/:/喂食|饮食|吃了什么/.test(q)?/饮食|喂食/:/护理/.test(q)?/护理/:/日记/.test(q)?/日记/:/心情/.test(q)?/心情/:/用药/.test(q)?/用药/:/就诊/.test(q)?/就诊/:/健康情况|健康状态|健康概览|健康怎么样|身体怎么样/.test(q)?/体重|就诊|报告|用药|饮食|心情|过敏/:null
    if(topic||/记了什么|近况|时间轴|最近.*记录|手账/.test(q)){
      const lines=rows.filter(r=>!topic||topic.test(r.label)).map(r=>r.date+'  '+r.label+' · '+String(r.title).slice(0,100))
      return list((date||'最近')+'记录',lines)+(!date&&/体重|健康/.test(q)&&lines.length?'\n'+Life.insight(p):'')
    }
  }
  function ask(pet,question){
    if(/回忆|翻到|日记|照片|手[帐账]/.test(question)){
      const rows=Album.search(pet,question)
      return Promise.resolve(rows.length?'本机手帐 · 找到 '+rows.length+' 条\n'+rows.slice(0,3).map(r=>r.date+'  '+(r.text.slice(0,60)||'照片')).join('\n'):'手帐里没有匹配的记录，试试日期或原文关键词。')
    }
    const result=lookup(pet,question)
    if(result)return Promise.resolve('本机查询 · '+pet.name+'\n'+result)
    const settings=Store.getState().settings
    if(settings.aiEndpoint)return request({message:question,context:settings.shareContext?buildContext(pet):undefined}).catch(()=>'连接失败，未获得 AI 回复。')
    return new Promise(function (resolve) {
      setTimeout(function () { resolve('本地示例 · '+mockReply(pet, question)); }, 380);
    });
  }

  return { request, ask: ask, buildContext: buildContext, mockReply: mockReply };
})();
