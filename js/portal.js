(function(){
Views.entry=p=>`<section class="arrival" aria-label="毛球日记欢迎页">
<svg width="0" height="0" style="position:absolute"><filter id="clarity" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.3" result="soft"/><feComposite in="SourceGraphic" in2="soft" operator="arithmetic" k2="1.45" k3="-.45"/></filter></svg>
<img class="hills" src="assets/hero-landscape.webp" alt="">
<img class="beyond" src="assets/portal-world.webp" alt="">
<header><strong>毛球日记</strong>
<nav><a href="#/home">生活手账</a><a href="#/ai">宠物健康</a><a href="#/avatar">陪伴空间</a></nav>
</header>
<button class="door" aria-label="与${Store.esc(p.name)}一起进入今日概况"><span class="pane"><img src="assets/portal-world.webp" alt=""><i></i><canvas width="640" height="560" aria-hidden="true"></canvas></span><span class="rim" aria-hidden="true"></span></button>
</section>`
window.mountEntry=p=>{
 const root=document.querySelector('.arrival'),door=root.querySelector('.door'),canvas=door.querySelector('canvas'),ctx=canvas.getContext('2d')
 const look=Garden.read(p).look,coat=Garden.palette('arrival',look),ctrl=CatController.create({x:1500,y:900,scale:2.7,heading:-.4})
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=0,leaving=false
 function enter(){
 if(leaving||!root.isConnected)return
 leaving=true;root.classList.add('crossing')
 setTimeout(()=>{if(root.isConnected&&location.hash==='#/entry')location.replace('#/today')},quiet?320:920)
 }
 door.onclick=enter
 let angle=-.8,target=angle
 root.onpointermove=root.onpointerdown=e=>{
   const box=door.getBoundingClientRect()
   const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2
   if(Math.hypot(dx,dy)>8)target=Math.atan2(dx,-dy)
 }
 door.onpointerenter=()=>{if(!quiet)ctrl.trigger('pawLeft')}
 function frame(now){
 if(!root.isConnected)return
 const dt=Math.min(.04,(now-last)/1000);last=now
 const diff=target-angle,arc=Math.atan2(Math.sin(diff),Math.cos(diff))
 if(Math.abs(arc)>.001){
   angle+=arc*(quiet?1:1-Math.exp(-dt*18))
   door.style.setProperty('--beam',angle+'rad')
 }
 if(!quiet||!canvas.dataset.drawn){
 const saved=CatRig.coat;CatRig.coat=coat
 try{const pose=ctrl.update(dt,now).pose
 ctx.clearRect(0,0,640,560);CatRig.draw(ctx,pose,{coat,x:320,y:410,scale:3.12*look.size})
 canvas.dataset.drawn='yes'}finally{CatRig.coat=saved}
 }
 requestAnimationFrame(frame)
 }
 Promise.allSettled([...root.querySelectorAll('img')].map(i=>i.decode())).then(()=>requestAnimationFrame(frame))
}
})();
