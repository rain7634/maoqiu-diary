// Each companion keeps a small local diary. Photos never leave this page.
window.Garden=(()=>{
  const esc=Store.esc,V=window.Views,F=window.Forms,A=window.Actions;
  const base={orange:'橘猫',black:'黑猫',dog:'棕色小狗',golden:'金毛',pug:'巴哥',dachshund:'腊肠犬'};
  const names={toss:'接球',chase:'追蝶',love:'摸摸',plant:'种花',friend:'打招呼'};
  const defaults=p=>p.species==='dog'?'dog':'orange';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0));
  function normalize(v={},pet){
    const coat=Object.hasOwn(base,v.coat)&&(['black','orange'].includes(v.coat)===(pet.species==='cat'))?v.coat:defaults(pet);
    return {coat,fur:/^#[\da-f]{6}$/i.test(v.fur)?v.fur:CatRig.COATS[coat].fur,
      pattern:v.pattern??(coat==='orange'),size:clamp(v.size||1,.8,1.2),nature:['curious','gentle','clingy'].includes(v.nature)?v.nature:'gentle'};
  }
  function read(p=Store.activePet()){
    if(!p.garden)p.garden={};
    const d=p.garden;
    d.look=normalize(d.look||{},p);
    d.items??=[];d.log??=[];d.counts??={};
    for(const key of Object.keys(names))d.counts[key]=Math.max(0,Math.floor(Number(d.counts[key])||0));
    return d;
  }
  function remember(key,p=Store.activePet()){
    const d=read(p);
    d.counts[key]=(d.counts[key]||0)+1;
    const today=Store.today();
    const entry=d.log.find(e=>e.day===today&&e.key===key);
    if(entry)entry.n++;
    else d.log.unshift({key,day:today,n:1});
    Store.save();
  }
  function greet(){
    const p=Store.activePet(),d=read(p),now=Date.now(),last=d.last||0;
    d.last=now;Store.save();
    if(p.memorial)return '这里有我们一起走过的路。';
    if(p.birthday?.slice(5)===Store.today().slice(5))return '今天我过生日，陪我多待一会儿吧～';
    if(Life.pause(p))return '一起坐一会儿，听听风吧。';
    if(last&&now-last>8*3600000)return '你回来啦，今天的风很轻。';
    if(d.counts.chase||d.counts.toss)return d.counts.chase>(d.counts.toss||0)?'上回的蝴蝶又飞来啦！':'还记得我接到的球吗？再来一次吧！';
    return {curious:'那边的草在动，去看看吧！',gentle:'陪我晒一会儿太阳吧～',clingy:'你来啦，摸摸我的头吧！'}[d.look.nature];
  }
  function palette(key,look){
    const c=CatRig.COATS[look.coat];
    const shade='#'+look.fur.slice(1).match(/../g).map(x=>Math.floor(parseInt(x,16)*.63).toString(16).padStart(2,'0')).join('');
    if(look.fur.toLowerCase()===c.fur.toLowerCase()&&!!c.stripe===!!look.pattern)return look.coat;
    CatRig.COATS[key]={...c,fur:look.fur,rim:shade,stripe:look.pattern&&!c.animal?shade:null};
    return key;
  }
  function option(v,t,selected){return '<option value="'+v+'" '+(v===selected?'selected':'')+'>'+t+'</option>'}
  V.companion=p=>{
    const d=read(p),a=d.look,cat=p.species==='cat';
    return `<header class="page-head"><div><h2>陪伴手册</h2><p>给${esc(p.name)}挑一身毛色，记下你们一起度过的日子。</p></div></header>
    <div class="garden-grid">
    <article class="card companion-preview"><canvas width="700" height="510" id="portraitPreview"></canvas>
    <h2>${esc(p.name)}</h2><p>摸摸 ${d.counts.love||0} 次　接球 ${d.counts.toss||0} 次　追蝶 ${d.counts.chase||0} 次</p>
    <div class="garden-line"><a href="#/avatar" class="btn btn-ghost">去陪它</a><button id="floatingPet" class="btn btn-ghost">桌面小窗</button></div></article>
    <form class="card garden-form" data-form="companion">
    <h3>分身外观</h3><label>原版造型<select name="coat">${Object.entries(base).filter(([k])=>['black','orange'].includes(k)===cat).map(([k,v])=>option(k,v,a.coat)).join('')}</select></label>
    <div class="garden-line"><label>毛色 <input type="color" name="fur" value="${a.fur}"></label>
    ${cat?'<label><input type="checkbox" name="pattern" '+(a.pattern?'checked':'')+'> 虎斑纹</label>':''}</div>
    <label>用照片取色<input type="file" id="furPhoto" accept="image/jpeg,image/png,image/webp"></label>
    <small id="sampleTip">照片只在本机读取。选图后会提取中心毛色，也可以直接点照片取色。</small>
    <canvas id="sample" hidden></canvas>
    <label>体型 <output>${Math.round(a.size*100)}%</output><input name="size" type="range" min=".8" max="1.2" value="${a.size}" step=".05"></label>
    <label>性格<select name="nature">${[['gentle','悠闲 · 喜欢停留'],['curious','好奇 · 经常探索'],['clingy','黏人 · 爱凑过来']].map(([k,v])=>option(k,v,a.nature)).join('')}</select></label>
    <div class="garden-line"><button type="button" class="btn btn-ghost" id="originalPet">恢复原貌</button><button class="btn btn-primary">保存并去草地</button></div></form>
    <section class="card garden-form"><h3>我们的回忆</h3>${d.log.slice(0,8).map(e=>'<div class="garden-line"><span>'+esc(e.day)+'</span><b>'+esc(names[e.key])+' · '+Number(e.n)+' 次</b></div>').join('')||'<p>试着在草地上轻轻摸摸它，写下第一条回忆。</p>'}</section>
    <section class="card garden-form" id="syncPanel"></section></div>`;
  };
  function portrait(){
    const form=document.querySelector('[data-form=companion]'),cv=document.getElementById('portraitPreview');
    if(!form||!cv)return;
    const f=form.elements,ctx=cv.getContext('2d');
    const config=()=>normalize(Object.fromEntries([...new FormData(form),['pattern',!!f.pattern?.checked]]),Store.activePet());
    function preview(){
      const look=config();
      f.size.parentNode.querySelector('output').value=Math.round(look.size*100)+'%';
      const key=palette('preview',look);
      CatRig.coat=key;
      const c=CatController.create({heading:-.42,scale:1.9,x:310,y:350});
      ctx.clearRect(0,0,700,510);
      CatRig.draw(ctx,c.update(.016,1).pose,{coat:key,x:350,y:414,scale:4.2*look.size});
    }
    function original(){
      const coat=CatRig.COATS[f.coat.value];f.fur.value=coat.fur;
      if(f.pattern)f.pattern.checked=!!coat.stripe;
      preview();
    }
    document.getElementById('floatingPet').onclick=()=>{
      window.open('little.html','maoqiu','popup,width=390,height=385');
    };
    form.oninput=preview;f.coat.onchange=original;
    form.querySelector('#originalPet').onclick=()=>{f.coat.value=defaults(Store.activePet());f.size.value=1;original()};
    const photo=form.querySelector('#sample'),tip=form.querySelector('#sampleTip');
    const pc=photo.getContext('2d',{willReadFrequently:true});
    function sample(x,y,r){
      const pixels=pc.getImageData(Math.max(0,x-r),Math.max(0,y-r),r*2,r*2).data,channels=[[],[],[]];
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>160)for(let j=0;j<3;j++)channels[j].push(pixels[i+j]);
      if(!channels[0].length)return;
      f.fur.value='#'+channels.map(c=>c.sort((a,b)=>a-b)[Math.floor(c.length/2)].toString(16).padStart(2,'0')).join('');
      preview();
    }
    photo.onclick=e=>sample(e.offsetX*photo.width/photo.clientWidth,e.offsetY*photo.height/photo.clientHeight,4);
    form.querySelector('#furPhoto').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{
        if(file.size>15000000)throw Error();
        const img=await createImageBitmap(file);
        const ratio=Math.min(320/img.width,200/img.height);
        photo.width=Math.max(1,img.width*ratio);photo.height=Math.max(1,img.height*ratio);
        pc.drawImage(img,0,0,photo.width,photo.height);img.close();
        photo.hidden=false;sample(photo.width/2,photo.height/2,Math.max(2,Math.floor(Math.min(photo.width,photo.height)/8)));
        tip.textContent='已提取中心颜色。点照片上的毛发可重新取色。';
      }catch{tip.textContent='请换用 15 MB 以内的 JPG、PNG 或 WebP 照片。'}
    };
    preview();
  }
  F.companion=fd=>{
    const p=Store.activePet();read(p).look=normalize({...Object.fromEntries(fd),pattern:fd.has('pattern')},p);
    Store.save();localStorage.setItem('pet.scene','field');location.hash='#/avatar';
  };
  function cards(){
    const saved=CatRig.coat;
    for(const cv of document.querySelectorAll('[data-companion]')){
      const p=Store.petById(cv.dataset.companion),look=read(p).look;
      const coat=palette('card',look);
      CatRig.coat=coat;
      const ctrl=CatController.create({x:210,y:300,heading:-.55,scale:1.8});
      CatRig.draw(cv.getContext('2d'),ctrl.update(.016,1).pose,{coat,x:210,y:328,scale:2.66*look.size});
    }
    CatRig.coat=saved;
  }
  function label(p){return base[read(p).look.coat]}
  return {read,remember,greet,palette,portrait,normalize,cards,label};
})();

