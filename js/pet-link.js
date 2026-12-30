window.PetLink=(()=>{
  let status=null;
  const esc=Store.esc;
  async function api(action,data={}){
    const response=await fetch('./api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)});
    const reply=await response.json();
    if(!response.ok)throw Error(reply.error||'连接失败');
    return reply;
  }
  const ready=location.protocol.startsWith('http')?api('me').then(r=>status=r).catch(()=>null):Promise.resolve(null);
  function note(msg){UI.toast(msg)}
  const placeholder='<h3>连接门店和其他设备</h3><p>当前为单机模式。运行「启动联机版.cmd」并打开联机页面后，可使用门店邀请码与设备配对。</p>';
  const card=m=>'<strong>'+esc(m.name)+'</strong><p>'+esc(m.address)+'</p><p>'+esc(m.phone)+'　'+esc(m.hours)+'</p>';
  function bind(box,id,handler){
    const b=box.querySelector('#'+id);if(!b)return;
    b.onclick=async()=>{
      b.disabled=true;
      try{await handler()}catch(e){note(e.message)}finally{b.disabled=false}
    };
  }
  function merchant(box){
    if(!status){box.innerHTML=placeholder;return}
    const shop=status.shop;
    box.innerHTML=shop?'<h3>已绑定门店</h3>'+card(shop)+'<div class="garden-line"><a class="btn btn-primary" href="#/avatar">前往草地</a><button id="unbind" class="btn btn-ghost">解除绑定</button></div>':
    '<h3>加入门店</h3><p>输入商家提供的邀请码。确认后长期绑定，直到你主动解除。</p><input id="invite" maxlength="10" placeholder="10 位门店邀请码"><button id="findShop" class="btn btn-primary">查询门店</button><div id="found"></div>';
    if(status.invite)box.innerHTML+='<p>本店邀请码</p><strong class="garden-code">'+esc(status.invite)+'</strong>';
    bind(box,'findShop',async()=>{
      const code=box.querySelector('#invite').value.trim(),info=await api('find',{code});
      box.querySelector('#found').innerHTML=card(info)+'<button id="joinShop" class="btn btn-primary">确认绑定这家店</button>';
      bind(box,'joinShop',async()=>{status=await api('join',{code});merchant(box);note('门店已绑定')});
    });
    bind(box,'unbind',async()=>{
      if(!confirm('解除绑定并离开同店草地？已配对设备也会同步解除。'))return;
      status=await api('leave');merchant(box);
    });
  }
  function sync(box){
    if(!status){box.innerHTML=placeholder;return}
    if(status.invite){box.innerHTML='<h3>门店管理端</h3><p>请使用用户端配对个人设备。商家管理权限不随设备配对转移。</p>';return}
    box.innerHTML='<h3>我的设备</h3><p>在原设备生成配对码，在另一台未绑定设备的陪伴手册中输入。配对后共享门店，可手动同步同名、同物种宠物的外观和回忆。照片与健康记录留在本机。</p><button id="makePair" class="btn btn-ghost">生成一次性配对码</button><div id="pairCode"></div>'+
    (!status.shop&&!status.linked?'<input id="pairInput" placeholder="原设备的 12 位配对码" maxlength="12"><button id="pair" class="btn btn-ghost">配对我的设备</button>':'')+
    '<div class="garden-line"><button class="btn btn-primary" id="pushGarden">上传当前分身</button><button class="btn btn-ghost" id="pullGarden">取回分身</button></div><small>仅在自己信任的设备之间使用配对码，配对设备可以读取和改写上述资料。上传或取回时以选定版本为准。</small>';
    bind(box,'makePair',async()=>{
      const r=await api('link');box.querySelector('#pairCode').innerHTML='<b class="garden-code">'+esc(r.key)+'</b><p>5 分钟内有效，仅供自己的设备使用。</p>';
    });
    bind(box,'pair',async()=>{
      status=await api('pair',{code:box.querySelector('#pairInput').value});sync(box);note('已配对，可取回分身');
    });
    const pet=Store.activePet(),slot=pet.species+'/'+pet.name;
    bind(box,'pushGarden',async()=>{
      const {version,data:previous}=await api('profile',{slot});
      if(version&&!confirm('覆盖其他设备上传的同名分身版本？'))return;
      const r=await api('profile',{slot,version,data:{...Garden.read(pet),items:previous?.items||[]}});
      note(r.conflict?'另一设备刚更新过，请重新确认':'已上传 '+pet.name+' 的分身');
    });
    bind(box,'pullGarden',async()=>{
      const {data}=await api('profile',{slot});
      if(!data)return note('未找到同名分身，请先从原设备上传');
      if(!Array.isArray(data.items)||data.items.length>18||data.items.some(i=>!i||!Number.isFinite(i.x)||!Number.isFinite(i.z)||!Number.isFinite(i.turn)||!['seat','lamp','flower','bed'].includes(i.kind))||!Array.isArray(data.log)||data.log.some(e=>!e||typeof e.day!=='string')||!data.counts||typeof data.counts!=='object')return note('资料格式不兼容');
      if(!confirm('用已上传的外观和回忆替换本机「'+pet.name+'」的分身资料？'))return;
      pet.garden={...data,items:Garden.read(pet).items};Store.save();window.render();note('已取回分身');
    });
  }
  async function mount(route){
    if(route==='companion')Garden.portrait();
    await ready;
    if(!location.hash.startsWith('#/'+route))return;
    const box=document.querySelector('#linkPanel');
    if(box){
      merchant(box);
      if(status){
        const form=document.querySelector('form[data-form="merchant"]');
        const pub=document.createElement('button');
        pub.type='button';pub.id='publish';pub.className='btn btn-primary';pub.textContent=status.invite?'更新联机门店资料':'创建联机门店并生成邀请码';
        form.appendChild(pub);
        bind(form,'publish',async()=>{
          if(!form.reportValidity())return;
          if(!confirm('将门店资料保存到当前联机服务，允许持有邀请码的用户查看并绑定？'))return;
          const info=Object.fromEntries(new FormData(form));
          status=await api('publish',info);Store.getState().settings.merchant=status.shop;Store.save();merchant(box);pub.textContent='更新联机门店资料';
        });
      }
    }
    const panel=document.querySelector('#syncPanel');if(panel)sync(panel);
    const store=document.querySelector('#boundShop');if(store&&status?.shop){store.hidden=false;store.innerHTML=card(status.shop)}
  }
  return {mount,api,ready,get status(){return status}};
})();

