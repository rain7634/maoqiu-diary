(function(){
const S=Store,E=S.esc,A=Actions,P=S.activePet,st=S.getState
function pack(p){
 const data={format:'maoqiu/2',pet:p}
 for(const k of S.tables)data[k]=st()[k].filter(r=>r.petId===p.id)
 return data
}
function check(ok){if(!ok)throw Error('invalid')}
function day(x){return typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&new Date(x).toISOString().slice(0,10)===x}
function inspect(data){
 const p=data.pet
 check(data.format==='maoqiu/2'&&['cat','dog'].includes(p.species)&&typeof p.name==='string'&&p.name.trim()&&Array.isArray(p.allergies)&&p.allergies.every(a=>typeof a==='string'))
 check(!p.birthday||day(p.birthday))
 check(Number.isFinite(p.targetWeight)&&Object.hasOwn(Seed.AVATAR_TYPES,p.avatarType))
 for(const key of ['breed','color','gender','weightGoal','activity','createdAt'])check(typeof p[key]==='string')
 for(const key of ['gender','weightGoal','activity'])check(/^[a-zA-Z_]+$/.test(p[key]))
 for(const key of ['neutered','skinIssue','gutSensitive','memorial'])check(p[key]==null||typeof p[key]==='boolean')
 if(p.garden){
 const g=p.garden
 check(Array.isArray(g.log)&&g.log.every(r=>day(r.day)&&typeof r.key==='string'&&Number.isFinite(r.n)))
 p.garden={look:Garden.normalize(g.look,p),log:g.log,counts:{...g.counts},items:[]}
 }
 for(const k of S.tables){
 check(Array.isArray(data[k]))
 for(const r of data[k]){
 check(['demo','legacy','user','preview'].includes(r.source))
 if(r.created!=null)check(Number.isFinite(r.created))
 check(r.petId===p.id&&day(k==='reminders'?r.dueDate:r.date)&&(!r.doneAt||day(r.doneAt)))
 check(Object.values(r).every(v=>v===null||typeof v!=='object'||v===r.images))
 for(const key of ['type','appetite','stool','mood','source'])if(r[key]!=null)check(/^[a-zA-Z_-]+$/.test(r[key]))
 if(k==='records')check(Array.isArray(r.images)&&r.images.every(x=>typeof x==='string'&&/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(x)))
 if(k==='weights')check(Number.isFinite(r.weight)&&r.weight>0)
 for(const key of ['text','title','detail','item','content','note','author'])if(r[key]!=null)check(typeof r[key]==='string')
 }
 }
 return data
}
function copy(data){
 const next=structuredClone(st()),id=S.uid('pet')
 next.pets.push({...data.pet,id,name:data.pet.name.slice(0,9)+'·副本'})
 next.activePetId=id
 for(const k of S.tables)for(const r of data[k])next[k].push({...r,id:S.uid('i'),petId:id})
 S.restore(next)
}
function download(content,ext){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:ext==='json'?'application/json':'text/plain;charset=utf-8'}))
 a.download=P().name+'-'+S.today()+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
A.backup=async()=>{try{download(JSON.stringify(await Album.pack(structuredClone(pack(P())))),'json')}catch{UI.toast('备份失败，请检查原图及可用空间')}}
A.memoir=()=>download(P().name+' · 生活手账\n\n'+Life.events(P()).reverse().map(r=>[r.date,r.label,r.title,r.detail,r.author,({preview:'示例家庭',demo:'示例',virtual:'虚拟互动',legacy:'历史记录'})[r.source]].filter(Boolean).join('　')).join('\n'),'txt')
document.addEventListener('change',async e=>{
 if(e.target.id!=='restoreFile')return
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
 check(file.size<512*1024*1024)
 const data=inspect(JSON.parse(await file.text(),(k,v)=>{check(!['__proto__','constructor','prototype'].includes(k));return v}))
 UI.confirmBox('恢复为独立档案',`${data.pet.name} · ${S.tables.reduce((n,k)=>n+data[k].length,0)} 条记录。将保留本机所有原档案。`,'建立副本',async()=>{try{await Album.unpack(data);copy(data);UI.closeModal();location.hash='#/home'}catch{UI.toast('恢复失败，请检查备份和存储空间')}})
 }catch{UI.toast('文件无效或版本不兼容，原档案未更改')}
})
Views.family=p=>{
 const author=st().settings.caregiver||''
 const hand=Life.events(p).filter(e=>(e.source==='user'||e.source==='preview')&&e.date===S.today()&&!['日记','纪念日'].includes(e.label)).slice(0,4)
 return `<div class="life family-page"><h1>家庭与数据</h1><section class="vault"><h2>今天谁在照顾${E(p.name)}？</h2>
 <p>共用这台设备时，切换署名即可交接。署名适用于所有宠物的新记录，所有使用者都能查看及修改本机资料。</p>
 <form data-form="author" class="life-row"><input name="name" maxlength="16" placeholder="照护人昵称（可留空）" value="${E(author)}" list="members"><datalist id="members">${[...new Set(S.tables.flatMap(k=>st()[k].map(r=>r.author)).filter(Boolean))].map(n=>`<option value="${E(n)}">`).join('')}</datalist><button class="btn btn-primary">保存署名</button></form>
 ${hand.map(e=>`<p>${E(e.author||'未署名')}　${E(e.label)} · ${E(e.title)}</p>`).join('')||'<p>今天还没有新的照护记录。</p>'}</section>
 <section class="vault"><h2>${E(p.name)}的资料</h2><p>备份含手帐原图、档案、照护记录、报告图片、提醒和分身回忆。咨询、订单和接口设置不包含在内。文件未加密，请妥善保管。</p>
 <div class="quiet-links"><button data-action="backup">保存完整备份</button><button data-action="memoir">导出文字手账</button></div>
 <details><summary>纪念模式</summary><p>暂停这只宠物的提醒，打开应用时先显示回忆。所有记录都会保留，可随时恢复。</p><button class="btn" data-action="memorial">${p.memorial?'恢复日常模式':'开启纪念模式'}</button></details>
 <details><summary>从备份恢复为副本</summary><p>请选择自己保存的 JSON 文件（最大 512 MB），导入将创建独立副本。</p><input id="restoreFile" type="file" accept=".json"></details></section>
 <section class="vault"><h2>隐私与连接</h2><p>资料仅保存在当前浏览器。清理浏览器数据或换设备前，请先备份。${st().settings.aiEndpoint?'咨询接口已设置。':'当前使用本地示例回答。'}</p>
 <div class="quiet-links"><button data-action="ai-config">咨询权限</button><a href="#/companion">分身配对</a><a href="#/merchant">门店设置</a></div></section></div>`
}
A.memorial=()=>{const p=P();p.memorial=!p.memorial;S.save();render();UI.toast(p.memorial?'已暂停提醒':'已恢复提醒')}
Forms.author=fd=>{st().settings.caregiver=fd.get('name').trim();S.save();render();UI.toast('已更新照护人')}
window.Archive={pack,inspect,copy}
})();
