window.Studio=(()=>{
const S=Store,E=S.esc,V=Views,A=Actions,P=S.activePet,db=S.getState
const logs=p=>Life.events(p).filter(e=>e.source!=='demo'&&['weight','care','mood'].includes(e.route))
const today=p=>logs(p).filter(e=>e.date===S.today())
const status=p=>E(today(p).map(e=>e.label===e.title?e.label:e.label+' '+e.title).join(' · ')||'今天还没有打卡')
const link=(r,t)=>'<a href="#/'+r+'">'+t+' ↗</a>'
const pending=p=>db().reminders.filter(r=>r.petId===p.id&&!r.done&&r.source!=='demo').sort((a,b)=>a.dueDate.localeCompare(b.dueDate))
function bars(p){
 const log=logs(p),days=Array.from({length:7},(_,i)=>Seed.daysAgo(6-i))
 const counts=days.map(d=>log.filter(e=>e.date===d).length)
 return '<div class="pulse-bars">'+counts.map((v,i)=>'<div title="'+days[i]+'"><small>'+v+'</small><i style="height:'+Math.max(2,42*v/Math.max(1,...counts))+'px"></i>'+days[i].slice(-2)+'</div>').join('')+'</div>'
}
function careWeek(p){
 const days=Array.from({length:7},(_,i)=>Seed.daysAgo(6-i))
 const events=logs(p)
 return '<section class="ice week"><h3>近七天照护</h3><p>'+E(Life.insight(p))+'</p><div><span>日期</span>'+days.map(d=>'<small>'+d.slice(5).replace('-','/')+'</small>').join('')+
 ['weight','mood','care'].map((k,i)=>link(k,['体重','心情','日常'][i])+days.map(d=>{
 const entries=events.filter(e=>e.date===d&&e.route===k)
 return '<span class="'+(entries.length?'marked':'')+'" title="'+E(entries.map(e=>e.title).join('、'))+'">'+(entries.length||'—')+'</span>'
 }).join('')).join('')+'</div><small>数字为记录次数，横线表示当天没有记录</small></section>'
}
function panels(p){
 const w=S.weightSeries(p.id).filter(r=>r.source!=='demo'&&r.date<=S.today()),last=w.at(-1),diff=w.length>1?last.weight-w.at(-2).weight:null
 const list=pending(p),m=S.todayMood(p.id)
 return `<div class="readings"><a class="ice" href="#/weight">最近体重　↗<strong>${last?.weight??'—'} <small>kg</small></strong>${last?.date||'暂无测量'}　${diff===null?'':(diff>0?'+':'')+Number(diff.toFixed(2))+' kg'}</a>
 <a class="ice" href="#/mood">今日心情　↗<strong>${m&&m.source!=='demo'?S.moodByKey(m.mood).label:'未记录'}</strong>今日喂食 · ${S.todayFeeds(p.id).filter(r=>r.source!=='demo').length} 次</a>
 <a class="ice" href="#/reminders">待办提醒　↗<strong>${list.length} <small>项</small></strong>${list.length?E(list[0].dueDate+' · '+list[0].title):'暂无待办'}</a></div>`
}
const health=V.ai
V.ai=p=>health(p)+PetDetails.analytics(p)+panels(p)+careWeek(p)
V.today=p=>{
 const rows=today(p)
 const entries=rows.map(e=>'<li><span>'+E(e.label)+'</span><b>'+E(e.label===e.title?'已记录':e.title)+'</b></li>')
 return `<section class="overview calm-day" data-day="${S.today()}">
 <header><span>${S.today().replaceAll('-',' / ')}　·　${E(p.name)}</span><h1>今日概况</h1></header>
 <div class="outlook">
 <a class="ice visits" href="#/checkin"><span>${UI.icon('calendar')} 今日打卡</span><strong>${rows.length} <small>次</small></strong><div class="trend">近七天</div>${bars(p)}</a>
 <section class="ice trail"><h3>今日足迹</h3>
 ${entries.length?'<ul>'+entries.slice(0,3).join('')+'</ul>'+(entries.length>3?'<details><summary>其余 '+(entries.length-3)+' 条</summary><ul>'+entries.slice(3).join('')+'</ul></details>':''):'<p>今天还没有记录。可以从一次喂食或一张照片开始。</p>'}
 <div><a href="#/checkin">${'去打卡'}</a><a href="#/home">翻手账</a></div></section>
 </div>${panels(p)}</section>`
}

function expand(p,k,title){
 const open=document.querySelector('#view details[data-inline="'+k+'"][open]')
 return '<details class="inline-log" data-inline="'+k+'" '+(open?'open':'')+'><summary>'+title+' · '+logs(p).filter(e=>e.route===k).length+' 条</summary>'+V[k](p).replace(/<header[\s\S]*?<\/header>/,'')+'</details>'
}
V.checkin=p=>`<section class="quick"><h1>打卡记录</h1><p>${E(p.name)}　·　${S.today()}</p>
<section class="ice"><h3>体重</h3><form data-form="weight"><input name="weight" aria-label="体重 kg" required type="number" min=".1" max="120" step=".01" placeholder="kg"><button class="btn btn-primary">记录</button><details><summary>日期与备注</summary><input type="date" name="date" value="${S.today()}" max="${S.today()}"><input name="note" placeholder="备注"></details></form>${expand(p,"weight","体重趋势与历史")}</section>
<section class="ice"><h3>心情</h3>${Seed.MOODS.map(m=>`<button class="btn" data-action="express" data-key="${m.key}" aria-pressed="${S.todayMood(p.id)?.mood===m.key}">${m.emoji} ${m.label}</button>`).join('')}${expand(p,'mood','心情日历与备注')}</section>
<section class="ice"><h3>日常护理</h3>${['喂食','梳毛','刷牙','洗澡','剪指甲'].map(t=>`<button class="btn" data-action="tend">${t}</button>`).join('')} ${expand(p,'care','更多护理、补录与历史')}</section></section>`
A.express=b=>{S.saveMood(P().id,S.today(),b.dataset.key,S.todayMood(P().id)?.note);render();UI.toast('今日心情已更新')}
A.tend=b=>{S.addCare(P().id,{date:S.today(),type:b.textContent==='喂食'?'feed':'care',item:b.textContent});render();UI.toast('已记录'+b.textContent)}
V.profile=p=>`<section class="folio"><div><div class="tabs-pet">${db().pets.map(r=>`<button data-action="switch-pet" class="ice" data-id="${E(r.id)}" aria-pressed="${p===r}"><canvas width="420" height="380" data-companion="${E(r.id)}"></canvas>${E(r.name)}</button>`).join('')}<button class="ice" data-action="open-pet-modal">＋ 新增</button></div>
<canvas tabindex="0" aria-label="拖动或方向键旋转宠物" id="turntable" width="1040" height="800"></canvas><div class="pose-tools"><span>拖动旋转</span><button aria-label="缩小宠物" data-scale="-1">−</button><button id="resetPose">复位</button><button aria-label="放大宠物" data-scale="1">＋</button></div></div>
${V.profileInfo(p)}</section>`
function mount(p,route){
 if(route==='recipe'&&window.householdPreview){
  const form=document.querySelector('.meal-form')
  const saved=S.mealsOf(p.id).find(m=>m.date===S.today()&&m.source==='preview')
  if(form&&saved){
   for(const k of ['appetite','stool','note','vomit'])form.elements[k].value=k==='vomit'?Number(saved[k]):saved[k]
   form.dataset.example=saved.id
   form.querySelector('button[type=submit]').textContent='更新今日示例反馈'
   form.elements.date.onchange=()=>{delete form.dataset.example;form.querySelector('button[type=submit]').textContent='记录反馈'}
  }
 }
 const cv=document.querySelector('#turntable')
 if(route==='shop')loadCatalog(document.querySelector('#catalog'),false)
 const active=document.querySelector('.nav-item[data-route="'+route+'"]')
 if(active)requestAnimationFrame(()=>{const nav=active.closest('.nav');if(nav&&active.isConnected)nav.scrollLeft=active.offsetLeft-(nav.clientWidth-active.offsetWidth)/2})
 if(!cv)return
 const ctx=cv.getContext('2d'),coat=Garden.palette('studio',Garden.read(p).look),ctrl=CatController.create({heading:0,scale:2,x:500,y:500})
 let yaw=-.45,pitch=0,z=1,drag
 function draw(){
 const old=CatRig.coat;CatRig.coat=coat
 try{const pose=ctrl.update(.016,1).pose
 pose.root.yaw=yaw;pose.root.pitch=pitch
 ctx.clearRect(0,0,1040,800);CatRig.draw(ctx,pose,{coat,x:520,y:585,scale:5*z})}finally{CatRig.coat=old}
 }
 cv.onpointerdown=e=>{drag=e;cv.setPointerCapture(e.pointerId)}
 cv.onlostpointercapture=()=>drag=null
 cv.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag.clientX)*.014;pitch-=(e.clientY-drag.clientY)*.012;drag=e;draw()}
 const zoom=delta=>{z=Math.min(1.35,Math.max(.6,z+delta));draw()}
 cv.onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();zoom(-e.deltaY*.001)}
 document.querySelectorAll(".pose-tools [data-scale]").forEach(b=>b.onclick=()=>zoom(.12*Number(b.dataset.scale)))
 cv.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=.2*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));pitch+=.2*((e.key==='ArrowDown')-(e.key==='ArrowUp'));draw()}}
 document.querySelector('#resetPose').onclick=()=>{yaw=-.45;pitch=0;z=1;draw()};draw()
}
function popup(title,html){UI.openModal('<div class="modal-body"><h2>'+title+'</h2>'+html+'</div>')}
const places=['beach','forest','garden','oldtown','park']
A.outings=()=>{
 const g=Garden.read(),j=g.trip
 if(j&&Date.now()>=j.end){(g.keepsakes??=[]).unshift(j);delete g.trip;S.save()}
 popup('陪伴时光',g.trip?`<p>${E(j.name)}中 · ${new Date(j.end).toLocaleTimeString()} 后可领取纪念卡</p><button class="btn" data-action="backNow">提前回来</button><button class="btn" data-action="outings">查看进度</button>`:
 ['学习','打工','旅行'].map((n,i)=>`<button class="btn" data-action="setout" data-i="${i}">${n} · ${i+1} 分钟</button>`).join('')+
 (g.keepsakes||[]).map(k=>`<p>${E(k.name)} · ${new Date(k.end).toLocaleDateString()}</p><img width="100%" src="assets/postcards/${places[k.place]}.png">`).join(''))
}
A.backNow=()=>{delete Garden.read().trip;S.save();UI.closeModal()}
A.setout=b=>{const i=+b.dataset.i;Garden.read().trip={name:['学习','打工','旅行'][i],end:Date.now()+60000*(i+1),place:Math.floor(Math.random()*places.length)};S.save();UI.closeModal()}
const localShop=V.shop
let sandbox=false
A['sandbox-shop']=()=>{sandbox=!sandbox;render()}
V.shop=p=>sandbox?'<button class="btn" data-action="sandbox-shop">‹ 返回门店商品</button>'+localShop(p):'<div id="catalog"></div>'
async function loadCatalog(root,room){
 if(!root)return;Market.render(root,room);if(location.protocol==='file:')return
 if(!PetLink.status&&location.protocol.startsWith('http'))await PetLink.ready
 const call=route=>fetch('./api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pet:P().id})}).then(r=>r.json())
 try{
 if(!PetLink.status){return}
 const data=await call('catalog')
 if(!root.isConnected)return
 if(data.demo){return}
 if(!data.products)throw Error();root.dataset.live='true'
 Market.render(root,room,data)
 }catch{root.insertAdjacentHTML('afterbegin','<p>在线查询失败，显示最近同步的目录。</p>')}
}
window.addEventListener('focus',()=>{const root=document.querySelector('#catalog,#roomCatalog');if(root&&root.dataset.live)loadCatalog(root,root.id==='roomCatalog')})
function localStock(){
 const items=db().orders.filter(o=>o.petId===P().id).flatMap(o=>o.items)
 return '<p>仅供浏览 · 本地模拟订单数量</p>'+Seed.PRODUCTS.map(p=>`<div class="stockline">${V.productImg(p,54)}<span>${E(p.name)}<br>¥${p.price}</span>× ${items.filter(r=>r.productId===p.id).reduce((n,r)=>n+r.qty,0)}</div>`).join('')
}
A.supply=()=>{
 popup('商城与库存','<details class="data-group" '+(window.householdPreview?'open':'')+'><summary>本机模拟库存</summary>'+localStock()+'</details><div id="roomCatalog"></div>')
 loadCatalog(document.querySelector('#roomCatalog'),true)
}
return {mount,logs,status}
})()
