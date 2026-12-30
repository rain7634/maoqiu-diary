window.Market=(()=>{
const E=Store.esc
function tile(p,choose=false){return `<article class="goods-tile"><img loading="lazy" referrerpolicy="no-referrer" src="${E(p.image)}" alt="" onerror="this.hidden=true"><b>${E(p.name)}</b><small>${E(p.spec)} · ${E(p.stock)}</small>${choose?`<button class="btn" data-action="choose-food" data-food="${E(p.name)}">设为当前主粮</button>`:""}<strong>¥${E(p.price)} ${p.owned!=null?' · 已购 '+p.owned:''}</strong></article>`}
Actions['choose-food']=b=>{
 const p=Store.activePet()
 Actions['open-pet-modal']({dataset:{id:p.id}})
 const f=document.querySelector('[data-form=pet]')
 f.elements.currentFood.value=b.dataset.food
 if(p.currentFood!==b.dataset.food)f.elements.foodEnergy.value=''
 f.elements.currentFood.closest('details').open=true
 f.elements.foodEnergy.focus()
}
function render(root,room,data=Listed){
 root.innerHTML=`<section class="market"><h2>${room?'门店商品':'宠物商城'}</h2><p>领猫 · ${data.products.length} 件上架商品 · ${data.at?'同步于 '+new Date(data.at).toLocaleString():'实时查询'}${room?' · 仅浏览':''}</p>
 <div class="market-bar"><input type="search" placeholder="搜索品牌、商品、规格" aria-label="搜索商品"><label><input type="checkbox"> 仅有货</label>${room?'':data.checkout?'<a class="btn" href="'+E(data.checkout)+'" target="_blank" rel="noopener noreferrer">前往门店购买 ↗</a>':'<button class="btn" type="button" data-action="sandbox-shop">模拟购物车</button>'}</div>
 <div class="goods-grid"></div><div class="market-pages"><button class="btn">上一页</button><span></span><button class="btn">下一页</button></div></section>`
 const [q,stock]=root.querySelectorAll('input'),[prev,next]=root.querySelectorAll('.market-pages button')
 let page=0
 function show(n){
 const items=data.products.filter(p=>(!stock.checked||p.stock==='充足')&&(p.name+' '+p.spec).toLowerCase().includes(q.value.trim().toLowerCase()))
 const size=room?6:16,total=Math.ceil(items.length/size)
 page=Math.max(0,Math.min(total-1,n))
 root.querySelector('.goods-grid').innerHTML=items.slice(page*size,page*size+size).map(p=>tile(p)).join('')||'暂无匹配商品'
 root.querySelector('.market-pages span').textContent=items.length?'第 '+(page+1)+' / '+total+' 页 · '+items.length+' 件':'0 件'
 prev.disabled=!page;next.disabled=page+1>=total
 }
 q.oninput=stock.onchange=()=>show(0)
 function turn(delta){show(page+delta);root.scrollIntoView({block:'start'})}
 prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);show(0)
}
function matches(p){
 const months=Store.petAgeMonths(p),cat=p.species==='cat'
 if(months==null||p.longMeds?.length||p.conditions?.some(c=>!['gut','skin'].includes(c)))return '<section class="ice">年龄未明、存在忌口、长期用药或疾病时暂停自动选粮，请与兽医核对完整配方。</section>'
 const items=Listed.products.filter(x=>x.stock==='充足'&&!(p.allergies||[]).some(a=>(x.name+x.spec).includes(a.replace(/肉$/,'')))&&(cat?/猫粮|猫主食/:/犬粮|狗粮/).test(x.name)&&!/处方|病|肾|试用|赠品|孕|哺乳/.test(x.name)&&(months<12?/幼|全期|全阶段/:!/幼|奶糕/.test(x.name))&&(!/老年/.test(x.name)||months>=84))
 .sort((a,b)=>Number(b.name.includes(p.currentFood||' '))-Number(a.name.includes(p.currentFood||' '))).slice(0,3)
 return '<section class="ice"><h3>商城主粮 · '+(p.allergies?.length?'仅供核对，含未确认配料':'优先推荐')+'　<a href="#/shop">浏览商城 ↗</a></h3><p>按物种、年龄关键词与库存初筛，成分与热量需核对包装。</p><div class="goods-grid">'+(items.map(x=>tile(x,!p.allergies?.length)).join('')||'暂无匹配主粮')+'</div></section>'
}
return {render,matches}
})()
