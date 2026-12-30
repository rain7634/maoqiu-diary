// Camera controls and opt-in shop visits.
window.Yard=function({stage,T,scene,camera,walk,pet,say,toast,changeMode,allowed}){
  const owner=Store.activePet(),data=Garden.read(owner);
  const menu=document.createElement('div'),cam=new T.Vector3();
  let view='follow',online=false,closed=false,epoch=0,signal=false,next=0,waiting=false;
  const guests=new Map();
  menu.className='yard';
  menu.innerHTML=`<button class="yard-open" aria-expanded="false">我的草地 ⌄</button>
    <div class="yard-panel" hidden>
    <header><b>${Store.esc(owner.name)}的草地</b><a href="#/companion">陪伴手册 ›</a></header>
    <small>镜头</small><div><button data-view="follow">跟随</button><button data-view="fixed">固定</button><button data-view="free">漫游</button></div>
    <div><button data-call>叫过来</button></div>
    <small class="yard-info"></small><div><button data-live>加入同店草地</button><button data-wave hidden>打招呼</button></div>
    <p class="yard-privacy">加入后，同店在线用户可看到宠物昵称、外观和位置。离开即停止共享。</p>
    </div>`;
  stage.appendChild(menu);
  const panel=menu.querySelector('.yard-panel'),open=menu.querySelector('.yard-open'),info=menu.querySelector('.yard-info');
  const setPanel=show=>{panel.hidden=!show;open.setAttribute('aria-expanded',String(show))};
  function state(){
    for(const b of menu.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(view===b.dataset.view));
    menu.querySelector('[data-live]').textContent=online?'离开同店草地':'加入同店草地';
    menu.querySelector('[data-wave]').hidden=!online;
    info.textContent=online?'同店草地 · '+(guests.size+1)+' 只宠物在线':PetLink.status?.shop?.name||'尚未加入同店草地';
  }
  PetLink.ready.then(state);state();
  open.onclick=()=>setPanel(panel.hidden);
  function call(){
    const v=new T.Vector3();camera.getWorldDirection(v);v.y=0;v.normalize().multiplyScalar(5).add(camera.position);
    const dest=walk.room(walk.limit(v));walk.go(dest.x,dest.y);say('来啦！',1200);
  }
  function clearGuests(){
    for(const a of guests.values()){scene.remove(a.sprite);a.texture.dispose();a.sprite.material.dispose();a.tag.remove()}
    guests.clear();
  }
  function leave(){
    if(online)PetLink.api('off').catch(()=>{});
    epoch++;online=false;clearGuests();state();
  }
  panel.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const opt=b.dataset;
    if('view'in opt){
      view=opt.view;cam.set(walk.position.x,0,walk.position.z);
      setPanel(false);toast(view==='free'?'拖动画面平移，滚轮或双指缩放':view==='fixed'?'镜头已固定，切回跟随可找到宠物':'镜头跟随宠物');
    }
    if('call'in opt&&allowed()){changeMode('walk');call();setPanel(false)}
    if('live'in opt){
      if(online)return leave();
      if(!PetLink.status?.shop){location.hash='#/merchant';return}
      online=true;next=0;epoch++;toast('已加入 '+PetLink.status.shop.name);
    }
    if('wave'in opt){
      if(!guests.size)return toast('还没有其他宠物在线');
      signal=true;pet.happy();say('嗨，一起玩吗？');Garden.remember('friend',owner);
    }
    state();
  };
  function guest(info){
    const c=document.createElement('canvas');c.width=384;c.height=330;
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,alphaTest:.08}));
    sprite.center.set(.5,.22);sprite.scale.set(4.61,3.96,1);sprite.position.set(info.x,.1,info.z);scene.add(sprite);
    const tag=document.createElement('span');tag.className='visitor';stage.appendChild(tag);
    return {texture,sprite,tag,ctx:c.getContext('2d'),last:0};
  }
  async function pulse(p){
    const token=epoch;
    waiting=true;
    try{
      const response=await PetLink.api('pulse',{...data.look,name:owner.name,x:p.wx,z:p.wz,wave:signal});
      if(token!==epoch||closed)return;
      signal=false;
      for(const [key,a] of guests)if(!response.peers.some(q=>q.peer===key)){
        scene.remove(a.sprite);a.texture.dispose();a.sprite.material.dispose();a.tag.remove();guests.delete(key);
      }
      for(const q of response.peers){
        const a=guests.get(q.peer)||guest(q);
        a.info=q;guests.set(q.peer,a);a.tag.textContent=q.name+(q.wave?' · 你好呀！':'');
      }
      state();
    }catch{if(token===epoch){leave();toast('连接中断，已返回个人草地')}}
    finally{waiting=false}
  }
  function update(p,dt,away){
    if(away&&online)leave();
    const now=performance.now();
    if(online&&!waiting&&now>next){next=now+420;pulse(p)}
    if(!guests.size)return;
    const saved=CatRig.coat;
    try{
      let idx=0;
      for(const a of guests.values()){
        const q=a.info,pos=a.sprite.position;
        const offset=Math.hypot(q.x-p.wx,q.z-p.wz)<1.6?(idx%2?1:-1)*(1.9+Math.floor(idx/2)):0;
        pos.lerp(new T.Vector3(q.x+offset,.1,q.z),1-Math.exp(-dt*6));
        const top=pos.clone();top.y=2.15;top.project(camera);
        a.tag.hidden=top.z>=1||top.z<0;
        a.tag.style.left=(top.x+1)*50+'%';a.tag.style.top=(1-top.y)*50+'%';
        idx++;
        if(now-a.last<80)continue;
        const look=Garden.normalize(q,{species:['orange','black'].includes(q.coat)?'cat':'dog'});
        CatRig.coat=Garden.palette('guest'+idx,look);
        if(!a.ctrl)a.ctrl=CatController.create({x:2500+pos.x*75,y:1200+pos.z*27,scale:1.7});
        a.ctrl.pointerMove(2500+pos.x*75,1200+pos.z*27,now);
        if(q.wave&&!a.waving)a.ctrl.trigger('pawLeft');a.waving=q.wave;
        const pose=a.ctrl.update(.05,now).pose;
        a.ctx.clearRect(0,0,384,330);CatRig.draw(a.ctx,pose,{x:192,y:255,scale:1.72*look.size});
        a.texture.needsUpdate=true;a.last=now;
      }
    }finally{CatRig.coat=saved}
  }
  return {get view(){return view},cam,update,call,
    cancel(){state();setPanel(false)},
    pan(dx,dy,angle,ratio){
      cam.x+=(-dx*Math.cos(angle)-dy*Math.sin(angle))*ratio;
      cam.z+=(dx*Math.sin(angle)-dy*Math.cos(angle))*ratio;
      cam.clampLength(0,23);
    },
    dispose(){closed=true;leave();menu.remove()}};
};

