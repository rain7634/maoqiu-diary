(function(){
const S=Store,st=S.getState,E=S.esc,A=Actions,P=S.activePet
const types={diary:'日记',feed:'喂食',care:'护理',med:'用药',weight:'体重',visit:'就诊',report:'报告',moment:'纪念日'}
const join=a=>a.filter(Boolean).join(' · ')
function events(p){
 const rows=[]
 const map={
 weights:r=>['体重',r.weight+' kg',r.note,'weight'],
 cares:r=>[Seed.CARE_TYPES[r.type],r.item,r.detail,'care'],
 moods:r=>['心情',S.moodByKey(r.mood).label,r.note,'mood'],
 meals:r=>['饮食反馈',join([{good:'基本吃完',half:'吃了一半',little:'吃得少'}[r.appetite],{normal:'排便正常',soft:'软便',loose:'稀便',hard:'干硬'}[r.stool],r.vomit==null?'':r.vomit?'呕吐':'未呕吐'])||'饮食记录',r.note,'recipe'],
 records:r=>[Seed.RECORD_TYPES[r.type]||'医疗',r.title,r.content,'ai'],
 notes:r=>[types[r.type],r.text||'照片','',''],
 reminders:r=>['已完成提醒',r.title,'','reminders']
 }
 for(const k of S.tables)for(const r of st()[k]){
 if(r.petId!==p.id||k==='reminders'&&!r.done)continue
 const [label,title,detail,route]=map[k](r)
 rows.push({id:r.id,date:r.doneAt||r.date||'',label,title,detail,route,author:r.author,source:r.source,ts:r.created||0})
 }
 for(const r of p.garden?.log||[])rows.push({date:r.day,label:'陪伴',source:'virtual',title:({love:'摸摸头',toss:'接球',chase:'追蝴蝶',friend:'打招呼',plant:'种花'})[r.key]||'一起玩',ts:0,route:'companion'})
 if(p.birthday&&p.birthday<=S.today())rows.push({date:p.birthday,label:'纪念日',title:p.name+'出生了',source:/^p[12]$/.test(p.id)?'demo':'profile',ts:0})
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts)
}
function pause(p){
 const m=S.todayMood(p.id)
 return (m?.source!=='demo'&&m?.mood==='sleepy'||S.todayFeeds(p.id).some(r=>r.source!=='demo'))?6000:0
}
function insight(p){
 const w=S.weightSeries(p.id).filter(r=>r.source!=='demo'&&r.date<=S.today()).slice(-2)
 const issues=S.mealsOf(p.id).filter(r=>r.source!=='demo'&&r.date>=Seed.daysAgo(6)&&r.date<=S.today()&&(r.vomit||['soft','loose'].includes(r.stool)||['half','little'].includes(r.appetite)))
 if(issues.length)return `近 7 天有 ${issues.length} 条饮食反馈提到不适或进食减少，可对照当日记录。`
 if(w.length<2)return ''
 const [a,b]=w,d=+(b.weight-a.weight).toFixed(2)
 return `${a.date} 至 ${b.date} 体重${d?'变化 '+(d>0?'+':'')+d+' kg':'没有变化'}。`+(Math.abs(d/a.weight)>.06?'两次读数差异较大，可核对单位和称重条件。':'')
}
Views.home=p=>{
 const r=S.upcoming(p.id),tip=insight(p)
 return `<div class="life"><section class="life-cover"><div><small>生活手账　/　${S.today().replaceAll('-','.')}</small><h1>${E(p.name)}的日常</h1>
 ${p.memorial?'珍藏在一起的日子':p.placeholder?`<button data-action="open-pet-modal" data-id="${p.id}">给它取名，选择猫或狗 ›</button>`:r?`<a href="#/reminders">${E(S.reminderStatus(r).label)}　${E(r.title)} ›</a>`:'<span>今天，慢慢过。</span>'}</div><a href="#/avatar" aria-label="去陪它">${Views.sprite(p,null,126)}</a></section>
 ${tip?`<a class="life-tip" href="#/ai">记录摘要 · 本机分析　${E(tip)}</a>`:''}
 <div class="life-row"><h2>生活时间轴</h2><details class="life-tools"><summary>照护工具</summary><nav>${[['weight','体重'],['mood','心情'],['care','日常护理'],['recipe','食谱与反馈'],['ai','医疗档案'],['reminders','提醒']].map(([id,n])=>`<a href="#/${id}">${n}</a>`).join('')}</nav></details></div>
 <div class="life-filter">${['全部','照护','回忆'].map((n,i)=>`<button data-action="slice" aria-pressed="${p.memorial?i===2:!i}">${n}</button>`).join('')}<input type="search" placeholder="搜索往事" aria-label="搜索往事"></div>${st().settings.shareContext&&st().settings.aiEndpoint?'<details class="life-review"><summary>AI 照护回顾</summary><p>发送当前档案、近期体重与饮食反馈摘要，不发送日记及图片。</p><button class="btn" data-action="review">生成建议</button><p role="status"></p></details>':''}<div id="days">${days(p,p.memorial?"回忆":"全部")}</div></div>`
}
function days(p,tab='全部',q='',limit=30){
 const list=events(p).filter(e=>{
 const mem=['陪伴','日记','纪念日'].includes(e.label)
 return (tab==='全部'||mem===(tab==='回忆'))&&join([e.date,e.title,e.detail,e.author,e.label]).includes(q)
 })
 let last=null
 return list.slice(0,limit).map(e=>{
 const heading=last===e.date?'':`<h3>${E(e.date||'日期未记录')}</h3>`
 last=e.date
 const src=({virtual:'虚拟互动',legacy:'历史记录',demo:'示例',profile:'档案',user:'已记录'})[e.source]
 return `${heading}<article><span>${E(e.label)}</span><div><b>${E(e.title)}</b>${e.detail?`<p>${E(e.detail)}</p>`:''}<small>${E(join([src,e.author]))}</small></div>${e.route?`<a aria-label="查看${E(e.label)}" href="#/${e.route}">›</a>`:`<button data-action="forget" data-id="${E(e.id)}" aria-label="删除日记">×</button>`}</article>`
 }).join('')+(list.length>limit?`<button class="btn" data-action="older" data-limit="${limit+30}">更早的记录</button>`:'')||'<p>这里还没有记录。</p>'
}
function filter(n){document.querySelector('#days').innerHTML=days(P(),document.querySelector('.life-filter [aria-pressed=true]').textContent,document.querySelector('.life-filter input').value.trim(),n)}
A.slice=b=>{for(const el of b.parentElement.querySelectorAll('button'))el.setAttribute('aria-pressed',el===b);filter()}
A.older=b=>filter(+b.dataset.limit)
document.addEventListener('input',e=>{if(e.target.matches('.life-filter input'))filter()})
A.forget=b=>UI.confirmBox('删除这条回忆？','删除后可从之前保存的备份找回。','删除',()=>{st().notes=st().notes.filter(x=>x.id!==b.dataset.id||x.petId!==P().id);S.save();UI.closeModal();filter()})
function parse(text){
 const kg=text.match(/(?:^|[^\d.])(\d+(?:\.\d+)?)\s*(kg|公斤|千克|斤)/i)
 const weight=kg?+kg[1]*(kg[2]==='斤'?.5:1):null
 let kind='diary'
 if(!/没|未|不|[?？]|明天|计划|准备|打算|提醒|需要/.test(text)){
 if(/喂|吃了|粮|罐头/.test(text))kind='feed'
 else if(weight)kind='weight'
 else if(/服药|用药|吃药/.test(text))kind='med'
 else if(/洗澡|刷牙|剪指甲|梳毛/.test(text))kind='care'
 else if(/就诊|复诊|看医生/.test(text))kind='visit'
 else if(/到家|领养|第一次/.test(text))kind='moment'
 }
 return {kind,weight,date:Seed.daysAgo(/前天/.test(text)?2:/昨天|昨晚/.test(text)?1:0)}
}
A.capture=()=>{
 const p=P()
 UI.openModal(`<form class="modal-body" data-form="capture" data-pet="${E(p.id)}"><h3 class="modal-title">给${E(p.name)}记一笔</h3>
 <div class="field"><textarea name="text" maxlength="2000" rows="3" required placeholder="昨天称了 4.2 公斤，或写下今天的小事"></textarea></div>
 <div class="life-row"><select name="kind" aria-label="分类">${Object.entries(types).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><input type="date" aria-label="日期" required name="date" max="${S.today()}" value="${S.today()}"></div>
 <label hidden>体重 kg <input type="number" step="0.001" name="weight" min=".001" max="200"></label>
 <p class="modal-text" aria-live="polite"></p>
 ${st().settings.aiEndpoint?'<button type="button" class="btn" data-action="extract">发送这段文字给 AI 识别</button>':''}<div class="modal-actions"><button class="btn btn-primary">确认保存</button></div></form>`)
 const form=document.querySelector('[data-form=capture]'),{text,kind,date,weight}=form.elements
 const locked=new Set()
 function sync(){
 const a=parse(text.value)
 for(const el of [kind,date,weight])if(!locked.has(el.name))el.value=a[el.name]??''
 weight.required=kind.value==='weight';weight.disabled=!weight.required;weight.parentElement.hidden=!weight.required
 form.querySelector('p').textContent=weight.required&&S.weightSeries(p.id).some(r=>r.date===date.value)?'已有当天体重，保存时会再次确认替换。':'本机规则初选，可修改分类和日期。'
 }
 form.oninput=e=>{locked.add(e.target.name);sync()};sync();text.focus()
}
A.extract=async b=>{
 const form=b.form,{text,kind,date,weight}=form.elements,original=text.value
 if(!original.trim())return UI.toast('先写下要识别的内容')
 const hint=form.querySelector('p'),snapshot=JSON.stringify([...new FormData(form)])
 b.disabled=true;hint.textContent='正在识别…'
 try{
 const message='请将以下宠物记录归类，仅返回 JSON，kind 从 '+JSON.stringify(types)+' 的键中选一个。仅明确称重时返回 weight 数字（kg），仅有明确日期时返回 date（YYYY-MM-DD）。今天是 '+S.today()+'。原文：'+original
 const data=await AI.request({message})
 if(!form.isConnected||snapshot!==JSON.stringify([...new FormData(form)])){hint.textContent='内容已修改，保留你的输入。';return}
 const a=JSON.parse(data.replace(/^```(?:json)?\s*|\s*```$/g,''))
 if(!Object.hasOwn(types,a.kind)||a.kind==='weight'&&!(Number.isFinite(a.weight)&&a.weight>0&&a.weight<=200))throw Error()
 kind.value=a.kind
 if(a.kind==='weight')weight.value=a.weight
 if(/^\d{4}-\d\d-\d\d$/.test(a.date)&&a.date<=S.today()&&new Date(a.date).toISOString().slice(0,10)===a.date)date.value=a.date
 weight.required=kind.value==='weight';weight.disabled=!weight.required;weight.parentElement.hidden=!weight.required
 hint.textContent='AI 推测，尚未保存。请核对分类、日期和数值。'
 }catch{hint.textContent='未获得有效结果，请手动确认。'}finally{b.disabled=false}
}
Forms.capture=(fd,form)=>{
 const p=P(),{kind,date,weight}=Object.fromEntries(fd),t=fd.get('text').trim()
 if(!t||p.id!==form.dataset.pet)return UI.toast('请确认宠物和内容')
 const old=events(p).find(r=>r.date===date&&(kind==='weight'?r.label==='体重':r.title===t))
 if(old&&!confirm(kind==='weight'?`当天已记录 ${old.title}，替换吗？`:'当天已有相同内容，仍要再记一次吗？'))return
 if(kind==='weight')S.addWeight(p.id,{date,weight,note:/^(?:今天|昨天|前天)?(?:称了|体重)?\s*[\d.]+\s*(kg|公斤|千克|斤)$/i.test(t)?'':t})
 else if(Seed.CARE_TYPES[kind])S.addCare(p.id,{date,type:kind,item:t})
 else if(['visit','report'].includes(kind))S.addRecord(p.id,{date,type:kind,title:t})
 else {st().notes.push({id:S.uid('n'),petId:p.id,date,type:kind,text:t});S.save()}
 UI.closeModal()
 if(!document.body.classList.contains('route-avatar'))render()
 UI.toast('已记入'+p.name+'的手账')
}
A.review=async b=>{
 const output=b.nextElementSibling,p=P()
 if(!st().settings.shareContext)return UI.toast('请先允许发送健康摘要')
 const weights=S.weightSeries(p.id).filter(r=>r.source!=='demo'&&r.date<=S.today()).slice(-8).map(({date,weight})=>({date,weight}))
 const context=AI.buildContext(p)
 if(!weights.length&&!context.recentIssues&&!context.todayMood)return UI.toast('暂时没有可回顾的记录')
 b.disabled=true;output.textContent='正在整理…'
 try{
 const response=await AI.request({message:'仅依据已记录数据，简短说明趋势、缺失信息、一个照护建议和需要核对的变化，区分事实与推测，不做诊断或用药指导。',context:{...context,weights}})
 output.textContent='AI 推测 · 仅供参考　'+response
 }catch{output.textContent='暂时无法生成建议。'}finally{b.disabled=false}
}
window.Life={events,parse,pause,insight}
})();
