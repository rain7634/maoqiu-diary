// Fictional household, stored separately from personal archives.
window.populateHousehold=function(s){
 const ago=Seed.daysAgo,later=Seed.daysLater
 s.notes=[]
 s.settings.caregiver='小满'
 s.pets.forEach((p,i)=>{
  const dog=i===1,petId=p.id,food=Seed.PRODUCTS.find(x=>x.id===(dog?'salmon_dog':'duck_cat'))
  const stamp=(date,h=8)=>new Date(date+'T'+String(h).padStart(2,'0')+':15:00').getTime()
  Object.assign(p,{
   allergies:dog?['牛肉']:['鸡肉'],longMeds:[],arrivedAt:dog?'2023-12-03':'2024-06-08',coat:dog?'中长毛':'短毛',size:dog?'中型':'小型',
   ageYears:Math.floor((Date.parse(ago(0))-Date.parse(p.birthday))/3155760000)/10,
   bcs:{score:dog?5:6,at:ago(i+2)},foodEnergy:food.kcal*10,currentFood:food.name,feedingMode:'定时定量',
   conditions:dog?['skin']:['gut'],pantry:{name:food.name,grams:dog?3240:1050},
   indoor:'是',multiPet:'是',vet:{name:'小森动物医院 · 示例',phone:'010-0000-0000'},emergencyContact:'阿川 · 家庭照护人',
   chip:'DEMO-CHIP-00'+(i+1),regNo:'示例登记 00'+(i+1),insuranceNo:'DEMO-PET-80'+i,insuranceExpiry:later(162+i*56),
   garden:{counts:{},log:[],items:[],keepsakes:['旅行','学习','打工'].map((name,j)=>({name,end:stamp(ago(3+j*4+i)),place:j+i}))}
  })
  const rows=k=>s[k].filter(r=>r.petId===petId)
  const add=(k,d,obj,h=8)=>s[k].push({id:'ex_'+petId+'_'+k+'_'+s[k].length,petId,date:ago(d),...obj,created:stamp(ago(d),h),author:d%3?'阿川':'小满',source:'preview'})
  for(const w of rows('weights'))if(w.date===ago(4))w.note='体况复核'
  for(const r of rows('cares'))if(r.type==='feed'){r.productId=food.id;r.detail=dog?'早餐 · 110 g':'早餐 · 18 g'}
  const stories=dog?[
   '今天出门前，豆包自己叼来了牵引绳，还把另一头放在我脚边。','傍晚沿河走了两圈。小家伙在桥边停下来，认真看鸭子游过。','公园的长椅旁，豆包终于把球交回了我手里。','下雨没出门，把零食藏进嗅闻垫，三分钟就找齐了。','吹完毛满屋子跑，最后把头靠在我膝盖上睡着了。','第一次走过林间的小木桥，回头等了我好几次。','今天和年糕一起趴在窗边听雨。','第一次见到海，追着浪花跑了好远。'
  ]:['年糕把前爪搭在我的手背上，陪我把最后一封邮件写完。','换了新的纸箱，旧的那个却怎么都不肯让我收走。','阳台的花开了。年糕在玻璃门后追着花影跑。','梳下来一团橘色的毛，刚好能搓成一颗小球。','豆包睡得正香，年糕悄悄把尾巴搭在了它脚上。','第一次在窗边的小吊床上睡了整个下午。','猫抓板旁捡到一根白胡须，夹在书里留个纪念。','搬来新家的第一晚，年糕钻进被窝，在我手边打起了呼噜。']
  for(let d=0;d<35;d++){
   const has=k=>rows(k).some(r=>r.date===ago(d))
   if(!has('moods'))add('moods',d,{mood:['happy','playful','calm','sleepy','happy','calm','playful','anxious','happy','grumpy','calm'][(d+i*3)%11],note:dog?'散步后观察':'午休时观察'})
   if(!has('meals'))add('meals',d,{appetite:(d+i)%9===4?'half':'good',stool:!dog&&[0,11].includes(d)?'soft':'normal',vomit:false,note:dog?'散步后分餐':'定时喂食观察'})
   if(!rows('cares').some(r=>r.date===ago(d)&&r.type==='feed'))add('cares',d,{type:'feed',item:food.name,detail:dog?'早饭 · 110 g':'早饭 · 18 g',productId:food.id},7)
   add('cares',d,{type:'care',item:'饮水',detail:'清洗水碗并换水'},8)
   if(d%2===0)add('cares',d,{type:'care',item:dog?'散步':'梳毛护理',detail:dog?'小区花园 · 35 分钟':'背部和尾巴 · 8 分钟'},9)
   if(!has('weights')&&(d<7||d%4===0))add('weights',d,{weight:+((dog?11.41:5.17)+(dog?-0.003:0.007)*d).toFixed(2),note:d===4?'体况复核':'晨起称重'},7)
   const key=['love','chase','toss','friend','plant'][(d+i)%5]
   p.garden.log.push({day:ago(d),key,n:1})
   p.garden.counts[key]=(p.garden.counts[key]||0)+1
  }
  stories.forEach((text,j)=>add('notes',[0,1,3,6,10,15,24,46][j],{text,type:[5,7].includes(j)?'moment':'diary',media:j===2?'sample_'+(dog?'park':'garden'):''},10))
  add('records',4,{type:'visit',title:dog?'皮肤随访':'体况复核',content:dog?'整理了换毛期间的皮肤观察笔记。':'带上近期体重记录与喂食表，更新体况评分。',images:[]})
  add('records',26,{type:'report',title:'秋冬体检记录',content:dog?'记录了体重、皮肤和口腔检查情况。':'记录了体重、牙齿和饮食变化。',images:[]})
  for(const [day,title] of [[0,dog?'晚间散步':'清洗饮水机'],[2,'晨起复称'],[8,dog?'梳理底毛':'修剪指甲'],[-4,'体况复核']]){
   add('reminders',-day,{type:'checkup',title,dueDate:later(day),done:day<0,...(day<0?{doneAt:later(day)}:{})})
  }
  add('reminders',-15,{type:'checkup',title:dog?'爪垫检查':'口腔护理',dueDate:later(15),done:false})
  const items=[food,Seed.PRODUCTS.find(x=>x.id==='freeze_salmon')].map(({id,name,image,price},j)=>({productId:id,name,image,price,qty:j?1:2}))
  s.orders.push({id:'DEMO-'+petId,petId,date:ago(6+i),items,total:items.reduce((n,x)=>n+x.price*x.qty,0),status:'示例订单 · 已收货'})
  s.chats[petId]=[{role:'user',content:p.name+'最近有什么有趣的事？',ts:stamp(ago(1),19)},{role:'assistant',content:'昨天的手帐里写着「'+stories[1]+'」',ts:stamp(ago(1),20)}]
  for(const k of ['weights','moods','cares','meals','reminders','records','notes'])for(const r of rows(k)){
   r.source='preview';r.author??='小满';r.created??=stamp(r.date||r.dueDate)
  }
 })
 return s
}
