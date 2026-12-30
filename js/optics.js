/* The highlights follow the glass under the pointer, never the paper surface. */
(()=>{
 const surfaces='.ice,.vitals,.health-tools,.j-form,.jungle .chat-log,.sidebar,.vault,.card,.modal,.arrival nav,.shelf,.pager,.pet-switch,.life-cover,.top-btn'
 const motion=matchMedia('(prefers-reduced-motion:reduce)')
 let target,frame=0,x,y
 function clear(){
   if(!target)return
   target.style.removeProperty('--glint-x')
   target.style.removeProperty('--glint-y')
   target=null
 }
 function shine(){
   frame=0
   if(!target?.isConnected)return clear()
   const rect=target.getBoundingClientRect()
   target.style.setProperty('--glint-x',Math.round(x-rect.left)+'px')
   target.style.setProperty('--glint-y',Math.round(y-rect.top)+'px')
 }
 document.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||motion.matches)return
   const next=e.target.closest(surfaces)
   if(next!==target){clear();target=next}
   if(!target)return
   x=e.clientX;y=e.clientY
   if(!frame)frame=requestAnimationFrame(shine)
 },{passive:true})
 document.addEventListener('pointerleave',clear)
 window.addEventListener('hashchange',clear)
})()
