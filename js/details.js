window.PetDetails=(()=>{
const S=Store,E=S.esc,conditions={skin:'皮肤',gut:'肠胃敏感',ckd:'慢性肾病',pancreatitis:'胰腺炎',diabetes:'糖尿病',heart:'心脏病',arthritis:'关节炎',urinary:'泌尿问题',epilepsy:'癫痫'}
const groups=[
 ['身体基线',[['ageYears','约几岁（生日优先）','number'],['score','体况评分 BCS · 1–9','number'],['at','评分日期','date'],['coat','毛长',['短毛','中长毛','长毛','无毛']],['size','体型',['小型','中型','大型']]]],
 ['生活照护',[['currentFood','当前主粮或自制食物'],['foodEnergy','包装代谢能（kcal/kg）','number'],['feedingMode','喂食方式',['定时定量','自助','混合']],['indoor','室内饲养',['是','否']],['multiPet','多宠家庭',['是','否']],['arrivedAt','到家日期','date']]],
 ['联系与凭证',[['clinic','常去医院'],['phone','医院电话','tel'],['emergencyContact','紧急联系人'],['chip','芯片号'],['regNo','登记号'],['insuranceNo','保单号'],['insuranceExpiry','保险到期','date']]]
]
const meds=p=>(p.longMeds||[]).map(m=>[m.name,m.dose,m.freq].join(' / ')).join('\n')
function group(title,body){return '<details class="data-group"><summary>'+title+'</summary>'+body+'</details>'}
function fields(p,edit){
 const v={...p,...p.bcs,clinic:p.vet?.name,phone:p.vet?.phone}
 const rows=groups.map(([title,items])=>group(title,'<div class="form-grid">'+items.map(([key,label,type])=>{
 const val=E(v[key]??'')
 const control=Array.isArray(type)?'<select name="'+key+'"><option value="">未记录</option>'+type.map(x=>'<option '+(x===val?'selected':'')+'>'+x+'</option>').join('')+'</select>':
 '<input maxlength="90" name="'+key+'" value="'+val+'" type="'+(type||'text')+'" '+(key==='foodEnergy'?'min="1" max="10000" step="any"':key==='score'?'min="1" max="9"':key==='ageYears'?'min="0" step=".1" max="60"':type==='date'&&key!=='insuranceExpiry'?'max="'+S.today()+'"':'')+'>'
 return '<label class="field">'+label+(edit?control:'<b>'+(val||'—')+'</b>')+'</label>'
 }).join('')+'</div>'))
 rows.splice(1,0,group('长期健康与用药',edit?Object.entries(conditions).slice(2).map(([k,t])=>'<label class="check"><input type="checkbox" name="condition" value="'+k+'" '+(p.conditions?.includes(k)?'checked':'')+'>'+t+'</label>').join('')+'<label class="field">每行一项，药名 / 剂量 / 频次<textarea name="meds">'+E(meds(p))+'</textarea></label>':'<p>'+E(focus(p)||'暂无记录')+'</p><p style="white-space:pre-line">'+E(meds(p)||(Array.isArray(p.longMeds)?'无长期用药':'未填写长期用药'))+'</p>'))
 return rows.join('')
}
function read(fd,d){
 for(const [,items] of groups)for(const [k] of items)d[k]=fd.get(k)
 d.ageYears=d.birthday||!d.ageYears?null:Number(d.ageYears)
 d.ageMode=d.birthday?'exact':d.ageYears!=null?'approx':'unknown'
 d.bcs=d.score?{score:+d.score,at:d.at}:null
 d.vet={name:d.clinic,phone:d.phone}
 for(const k of ['score','at','clinic','phone'])delete d[k]
 d.conditions=[...fd.getAll('condition'),d.skinIssue?'skin':'',d.gutSensitive?'gut':''].filter(Boolean)
 d.longMeds=fd.get('meds').split('\n').filter(x=>x.trim()).map(line=>{const [name,dose,...freq]=line.split(/\s+\/\s+/);return {name,dose,freq:freq.join(' / ')}})
}
const focus=p=>(p.conditions||[]).map(k=>conditions[k]).filter(Boolean).join(' · ')
const real=p=>S.weightSeries(p.id).filter(w=>w.source!=='demo'&&w.date<=S.today())
Actions.scoreBody=b=>{
 const p=S.activePet()
 p.bcs={score:+b.dataset.score,at:S.today()}
 S.save();render()
}
Actions.updatePantry=b=>{
 const input=b.previousElementSibling,p=S.activePet()
 if(!input.reportValidity())return
 p.pantry={name:p.currentFood,grams:+input.value}
 S.save();render()
}
function analytics(p){
 const weights=real(p),last=weights.at(-1),base=weights.find(w=>w.date>=Seed.daysAgo(30))
 const diff=last&&base&&last!==base?Number((last.weight-base.weight).toFixed(2)):null
 const meals=S.mealsOf(p.id).filter(r=>r.source!=='demo'&&r.date>=Seed.daysAgo(13)&&r.date<=S.today())
 const count=(k,v)=>meals.filter(m=>m[k]===v).length
 const bar=(k,labels)=>Object.entries(labels).map(([v,t])=>'<div class="meter">'+t+'<progress max="'+meals.length+'" value="'+count(k,v)+'"></progress>'+count(k,v)+'</div>').join('')
 const overdue=S.getState().reminders.filter(r=>r.petId===p.id&&r.source!=='demo'&&!r.done&&r.dueDate<S.today())
 const recent=(key,n)=>S.getState()[key].filter(r=>r.petId===p.id&&r.source!=='demo'&&r.date>=Seed.daysAgo(n-1)&&r.date<=S.today())
 const moods=recent('moods',28),water=new Set(recent('cares',7).filter(r=>/饮水|喝水|换水/.test(r.item)).map(r=>r.date))
 const events=recent('records',36500).sort((a,b)=>b.date.localeCompare(a.date))
 const pending=S.getState().reminders.filter(r=>r.petId===p.id&&r.source!=='demo'&&!r.done).sort((a,b)=>a.dueDate.localeCompare(b.dueDate))
 const first=weights[0]?.weight,target=+p.targetWeight,delta=last&&target?+(last.weight-target).toFixed(2):null
 const issues=meals.filter(m=>m.vomit||['soft','loose','hard'].includes(m.stool)||m.appetite==='little').length
 let streak=0
 while(meals.some(m=>m.date===Seed.daysAgo(streak)&&m.stool==='soft'))streak++
 const row=(a,b)=>'<div class="readline"><span>'+a+'</span><b>'+b+'</b></div>'
 const due=r=>{const d=(Date.parse(r.dueDate)-Date.parse(S.today()))/86400000;return row(E(r.title),d<0?'逾期 '+(-d)+' 天':d?d+' 天后':'今天')}
 return `<div class="insights">
 <section class="ice"><h3>最近称重 · ${E(last?.date||'待称重')}</h3><strong>${last?.weight??'—'} kg</strong>${delta==null?'待补充目标或体重':delta===0?'已达目标':(delta>0?'高于':'低于')+'目标 '+Math.abs(delta)+' kg'}
 ${delta!=null&&first!==target?'<progress style="width:100%" max="1" value="'+Math.max(0,Math.min(1,(first-last.weight)/(first-target)))+'"></progress>'+row('起点 '+first,'目标 '+target+' kg'):''}
 ${weights.filter(w=>w.note).slice(-2).map(w=>row(E(w.date.slice(5)),E(w.note))).join('')}<a href="#/weight">查看 ${weights.length} 个称重点 ↗</a></section>
 <section class="ice"><h3>体况评分 · BCS</h3><strong>${E(p.bcs?.score||'—')} / 9</strong>主人记录 · ${E(p.bcs?.at||'点选保存今日评分')}<div class="scores">${Array.from({length:9},(_,i)=>'<button data-action="scoreBody" data-score="'+(i+1)+'" aria-pressed="'+(+p.bcs?.score===i+1)+'">'+(i+1)+'</button>').join('')}</div></section>
 <section class="ice"><h3>预防与护理 · ${pending.length} 项</h3>${pending.slice(0,4).map(due).join('')}<a href="#/reminders">管理提醒 ↗</a></section>
 </div><div class="insights"><section class="ice"><h3>体重与体况</h3><strong>${diff==null?'—':(diff>0?'+':'')+diff+' kg'}</strong>${diff!=null&&base.weight?((diff/base.weight)*100).toFixed(1)+'% · ':''}近 30 天 · ${diff==null?'不足两次称重':base.date+' 至 '+last.date}<p>目标 ${p.targetWeight?E(p.targetWeight)+' kg':'未设定'}　BCS ${E(p.bcs?.score||'—')} / 9　${E(p.bcs?.at)}</p><button class="btn" data-action="open-pet-modal" data-id="${E(p.id)}">更新档案</button></section>
 <section class="ice"><h3>近 14 天 · 异常反馈 ${issues} 条</h3>${meals.length?bar('appetite',{good:'基本吃完',half:'吃一半',little:'吃得少'})+bar('stool',{normal:'正常',soft:'软便',loose:'稀便',hard:'干硬'})+'呕吐记录 '+count('vomit',true)+' 次 · 共 '+meals.length+' 条反馈':'<p>尚无饮食反馈</p>'}<p>近 7 天饮水打卡 ${water.size} 天 · 未统计水量 ${streak?' · 截至今天连续软便 '+streak+' 天':''}</p><a href="#/recipe">记录反馈 ↗</a></section>
 <section class="ice"><h3>病史与忌口</h3><p>忌口 · ${E(p.allergies?.join('、')||'未填写')}</p>${events.slice(0,3).map(r=>row(E(r.date),E(r.title))).join('')}<p>报告 ${events.filter(r=>r.type==='report').length} 份</p><p>${E(focus(p)||'未填写长期健康状态')}</p><p>长期用药 · ${p.longMeds?.length||0} 项</p><a href="#/reminders">已逾期 ${overdue.length} 项 ↗</a><p>${E(overdue.map(r=>r.title).join(' · '))}</p></section></div>
 <div class="insights"><section class="ice"><h3>情绪与行为 · 28 天</h3>${Seed.MOODS.map(m=>row(E(m.label),moods.filter(r=>r.mood===m.key).length+' 次')).join('')}<a href="#/mood">主人观察 · 共 ${moods.length} 条 ↗</a></section>
 <section class="ice"><h3>今天可以做的事</h3>${overdue.length?'<a href="#/reminders">处理逾期提醒 · '+E(overdue[0].title)+' ↗</a>':''}<a href="#/recipe">${issues?'回看消化与进食反馈':'记录今天的食量'} ↗</a><a href="#/weight">更新体重趋势 ↗</a><p>数据来源 · 称重 ${weights.length} · 近两周进食反馈 ${meals.length} · 健康台账 ${events.length}</p></section></div>`
}
function plan(p,rec){
 const w=real(p),last=w.at(-1),base=w.find(x=>x.date>=Seed.daysAgo(13))
 const n=rec.mealCount,g=rec.grams
 const stock=p.currentFood&&p.pantry?.name===p.currentFood?p.pantry.grams:null
 const times=n===3?['07:30　早餐','12:30　午餐','18:30　晚餐']:['07:30　早餐','18:30　晚餐']
 return `<div class="insights">
 <section class="ice"><h3>一日喂食表</h3><p>${p.foodEnergy?E(p.currentFood||'当前主粮')+' · '+E(p.foodEnergy)+' kcal/kg':'按示例粮估算，需核对包装'}</p>
 ${g?times.map((t,i)=>'<div class="readline">'+t+'<b>'+ (Math.floor(g/n)+(i<g%n?1:0))+' g</b></div>').join(''):'待补主粮热量'}
 <p>奖励零食 ≤ ${rec.analysis.snackMax} kcal，计入每日总量。表中按仅吃主粮估算。</p></section>
 <section class="ice"><h3>配餐依据</h3><p>${E(S.ageLabel(p))} · ${p.neutered==null?'绝育状态待补':p.neutered?'已绝育':'未绝育'} · ${E(last.date)} 称重 ${last.weight} kg</p><p>${p.targetWeight?'目标 '+E(p.targetWeight)+' kg':'未设体重目标'} · ${E(focus(p)||'常规档案')}</p><p>忌口 · ${E(p.allergies?.join('、')||'未登记')}<br>体况评分与实际饮水量未纳入估算。</p><a href="#/profile">核对档案 ↗</a></section>
 <section class="ice"><h3>采购清单 · 家中余粮</h3>${p.currentFood&&p.foodEnergy&&g?`<p>${E(p.currentFood)} · 每天 ${g} g</p><input type="number" aria-label="余粮克数" style="width:45%" min="0" required placeholder="余量 g" value="${stock??''}"><button class="btn" data-action="updatePantry">更新克数</button><p>${stock==null?'按家中实际余量填写':'约够 '+Math.floor(stock/g)+' 天 · 未来 30 天还需 '+Math.max(0,g*30-stock)+' g'}</p>`:'<a href="#/profile">填写主粮名称与包装热量 ↗</a>'}<a href="#/shop">前往商城 ↗</a></section>
 </div><section class="ice"><h3>换粮过渡 · 新粮占比示例</h3><div class="steps">${[25,50,75,100].map((v,i)=>'<span style="--amount:'+v+'%">'+['第 1–2 天','第 3–4 天','第 5–6 天','第 7 天'][i]+' · '+v+'%</span>').join('')}</div><p>按包装或兽医方案调整。近 14 天体重变化 · ${base&&last!==base?(last.weight-base.weight).toFixed(2)+' kg':'不足两次称重'}，结合下方食量和排便反馈复核，不自动增减份量。</p></section>`
}
return {fields,read,analytics,plan,real,focus}
})()
