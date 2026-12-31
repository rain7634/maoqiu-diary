(()=>{
 const view=document.querySelector('#view'),modal=document.querySelector('#modalRoot');
 const toast=document.querySelector('#toast');
 toast.setAttribute('role','status');
 toast.setAttribute('aria-live','polite');
 function refresh(){
   document.querySelectorAll('#nav a').forEach(a=>{
     if(a.classList.contains('is-active'))a.setAttribute('aria-current','page');
     else a.removeAttribute('aria-current');
   });
   const restore=view.querySelector('#restoreFile');
   if(restore)restore.setAttribute('aria-label','选择 JSON 备份文件');
   const author=view.querySelector('[data-form=author] input');
   if(author)author.setAttribute('aria-label','照护人昵称');
   const picker=view.querySelector('.journal-edit textarea');
   if(picker)picker.setAttribute('aria-label','手账正文');
 }
 new MutationObserver(refresh).observe(view,{childList:true});
 refresh();
 let last;
 new MutationObserver(()=>{
   const dialog=modal.querySelector('[role=dialog]');
   if(!dialog){
     if(last?.isConnected)last.focus({preventScroll:true});
     last=null;return;
   }
   if(!last)last=document.activeElement;
   const title=dialog.querySelector('h2,h3,.modal-title');
   if(title){title.id='calm-dialog-title';dialog.setAttribute('aria-labelledby',title.id)}
   for(const label of dialog.querySelectorAll('.field>label')){
     const control=label.parentElement.querySelector('input,textarea,select');
     if(control&&!control.labels?.length&&!control.hasAttribute('aria-label'))control.setAttribute('aria-label',label.textContent.trim());
   }
   if(!dialog.contains(document.activeElement)){
     dialog.tabIndex=-1;dialog.focus({preventScroll:true});
   }
 }).observe(modal,{childList:true});
 document.addEventListener('keydown',e=>{
   if(e.key!=='Tab')return;
   const box=modal.querySelector('[role=dialog]')||document.querySelector('#page-picker:not([hidden]) section');
   if(!box)return;
   const items=[...box.querySelectorAll('a[href],button,input,textarea,select,summary,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
   const a=items[0],b=items[items.length-1];
   if(!a)return;
   if(!items.includes(document.activeElement)||document.activeElement===(e.shiftKey?a:b)){
     e.preventDefault();(e.shiftKey?b:a).focus();
   }
 });
})();
addEventListener('DOMContentLoaded',()=>{if(document.querySelector('.all-pages'))return;let menu;
    const nav=document.querySelector('#nav');
    const more=document.createElement('button');
    more.className='all-pages';more.textContent='全部';
    more.setAttribute('aria-label','全部页面');
    nav.append(more);
    menu=document.createElement('div');
    menu.hidden=true;menu.id='page-picker';
    menu.innerHTML='<section role="dialog" aria-label="全部页面"><button>关闭</button><strong>全部页面</strong><div></div></section>';
    document.body.append(menu);
    more.onclick=()=>{
      menu.querySelector('div').replaceChildren(...Array.from(nav.querySelectorAll('a'),a=>a.cloneNode(true)));
      menu.hidden=false;
      menu.querySelector('button').focus({preventScroll:true});
    };
    menu.onclick=e=>{if(e.target===menu||e.target.closest('button,a'))menu.hidden=true};
    addEventListener('hashchange',()=>menu.hidden=true);
    addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true});

});
addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('#page-picker'),more=document.querySelector('.all-pages');
 if(!menu||!more)return;
 more.setAttribute('aria-controls',menu.id);
 const sync=()=>{
   more.setAttribute('aria-expanded',String(!menu.hidden));
   if(menu.hidden&&menu.contains(document.activeElement))more.focus({preventScroll:true});
 };
 new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['hidden']});
 sync();
});
/* Single-page reading keeps the original spread and its drag gestures. */
(()=>{
 const view=document.getElementById('view');
 function journal(){
   const paper=view.querySelector('#binder .paper');
   if(!paper||paper.dataset.bound)return;
   const journalRoot=paper.closest('.journal');
   if(journalRoot)new MutationObserver(()=>{
     const text=journalRoot.querySelector('.journal-edit textarea');
     if(text&&!text.hasAttribute('aria-label'))text.setAttribute('aria-label','手账正文');
   }).observe(journalRoot,{childList:true,subtree:true});
   paper.dataset.bound='yes';
   const focus=view.querySelector('[data-book=focus]');
   const flip=document.createElement('button');
   flip.type='button';flip.className='side-flip';
   const sync=()=>{
     const on=document.body.classList.contains('album-reading');
     focus.setAttribute('aria-pressed',String(on));
     focus.setAttribute('aria-label',on?'退出沉浸阅读':'沉浸阅读');
     const right=paper.scrollLeft>paper.clientWidth/2;
     flip.textContent=right?'‹ 看左页':'看右页 ›';
     flip.hidden=!on||paper.scrollWidth<=paper.clientWidth+1;
   };
   flip.onclick=()=>paper.scrollTo({left:paper.scrollLeft>paper.clientWidth/2?0:paper.scrollWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
   view.querySelector('.journal').append(flip);
   paper.addEventListener('scroll',sync,{passive:true});
   if(window.ResizeObserver){
     const size=new ResizeObserver(sync);size.observe(paper);
     const gone=new MutationObserver(()=>{if(!paper.isConnected){size.disconnect();gone.disconnect()}});
     gone.observe(view,{childList:true});
   }
   sync();
 }
 new MutationObserver(journal).observe(view,{childList:true});journal();
 new MutationObserver(()=>{
   const focus=view.querySelector('[data-book=focus]');
   if(focus){
     const reading=document.body.classList.contains('album-reading');
     focus.setAttribute('aria-pressed',String(reading));
     focus.setAttribute('aria-label',reading?'退出沉浸阅读':'沉浸阅读');
   }
 }).observe(document.body,{attributes:true,attributeFilter:['class']});
 const backup=Actions.backup;
 Actions.backup=async function(button){
   if(!button||button.tagName!=='BUTTON')return backup();
   if(button.disabled)return;
   const label=button.textContent;
   button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='正在整理照片…';
   try{await backup()}finally{
     button.disabled=false;button.removeAttribute('aria-busy');button.textContent=label;
   }
 };
})();
/* A temporary quiet view. Pet state and scene selection stay untouched. */
(()=>{
 const view=document.querySelector('#view');
 function setup(){
  const stage=view.querySelector('#petRoom');
  if(!stage||stage.querySelector('.quiet-view'))return;
  const toggle=document.createElement('button');
  toggle.className='quiet-view';toggle.type='button';
  toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V5h5m6 0h5v4M4 15v4h5m6 0h5v-4"/><circle cx="12" cy="12" r="3"/></svg>';
  function quiet(on){
   stage.classList.toggle('quiet-room',on);
   toggle.setAttribute('aria-pressed',String(on));
   toggle.title=on?'显示互动工具':'沉浸观看';
   toggle.setAttribute('aria-label',toggle.title);
  }
  quiet(false);
  toggle.addEventListener('pointerdown',e=>e.stopPropagation());
  toggle.onclick=e=>{e.stopPropagation();quiet(!stage.classList.contains('quiet-room'))};
  stage.append(toggle);
 }
 new MutationObserver(setup).observe(view,{childList:true});
 setup();
 const leave=()=>{
  const t=view.querySelector('.quiet-room .quiet-view');
  if(t)t.click();
  return !!t;
 };
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('#modalRoot>*'))leave()});
 const back=window.mobileBack;
 if(back)window.mobileBack=()=>back()||leave();
})();
/* The chart stays compact. Its existing points are also reachable by date. */
(()=>{
 const view=document.getElementById('view');
 const labels={weight:'体重记录',mood:'心情记录',care:'护理记录',meal:'喂食记录',record:'健康记录',reminder:'提醒',pet:'宠物档案'};
 function enhance(records){
   if(records&&!records.some(r=>r.target===view||r.target.closest?.('.quick,.health-tools,.rem-list,.modal,.folio')))return;
   for(const button of view.querySelectorAll('button[data-action^="delete-"]:not([aria-label])')){
     const type=labels[button.dataset.action.slice(7)];
     if(type&&!button.textContent.trim())button.setAttribute('aria-label','删除'+type);
   }
   const chart=view.querySelector('.vitals-chart');
   if(!chart||view.querySelector('.trend-picker'))return;
   const dots=[...chart.querySelectorAll('.reading')];
   if(dots.length<2)return;
   const picker=document.createElement('label');
   picker.className='trend-picker';
   picker.textContent='按日期查看体重';
   const list=document.createElement('select');
   for(let i=dots.length-1;i>=0;i--){
     const point=dots[i];
     list.add(new Option(point.dataset.day+'   ·   '+point.dataset.kg+' kg',String(i)));
     const update=()=>{list.value=String(i)};
     for(const ev of ['pointerover','focus','click'])point.addEventListener(ev,update);
     point.addEventListener('keydown',e=>{
       const offset={ArrowLeft:-1,ArrowRight:1}[e.key];
       if(offset){e.preventDefault();dots[i+offset]?.focus()}
     });
   }
   list.onchange=()=>dots[Number(list.value)].click();
   picker.append(list);
   chart.closest('.vitals').after(picker);
 }
 new MutationObserver(enhance).observe(view,{childList:true,subtree:true});
 enhance();
})();
/* Keep full names for screen readers and the expanded page picker. */
for(const [key,short] of Object.entries({today:'今日',checkin:'打卡',home:'手账',avatar:'陪伴'})){
 const item=document.querySelector('#nav [data-route="'+key+'"]');
 if(!item)continue;
 item.setAttribute('aria-label',item.textContent.trim());
 item.dataset.short=short;
 const label=document.createElement("span");
 label.className="compact-label";label.textContent=short;
 item.append(label);
}

/* The overview is read-only. Leave forms, the editor and the pet scene intact. */
(()=>{
 const view=document.querySelector('#view'),modal=document.querySelector('#modalRoot');
 let timer;
 function plan(){
   clearTimeout(timer);
   if(!view.querySelector('.calm-day'))return;
   const next=new Date();
   next.setHours(24,0,0,250);
   timer=setTimeout(check,Math.max(250,next.getTime()-Date.now()));
 }
 function check(){
   const day=view.querySelector('.calm-day');
   if(!day||document.hidden||modal.firstElementChild||document.querySelector('#page-picker:not([hidden])'))return;
   if(day.dataset.day!==Store.today()){
     const expanded=day.querySelector('details[open]');
     window.render();
     const details=view.querySelector('.calm-day details');
     if(details&&expanded)details.open=true;
   }
   plan();
 }
 new MutationObserver(plan).observe(view,{childList:true});
 new MutationObserver(check).observe(modal,{childList:true});
 document.addEventListener('visibilitychange',check);
 addEventListener('pageshow',check);
 addEventListener('focus',check);
 addEventListener('DOMContentLoaded',()=>{
   const picker=document.getElementById('page-picker');
   if(picker)new MutationObserver(check).observe(picker,{attributes:true,attributeFilter:['hidden']});
 });
 plan();
})();

addEventListener('DOMContentLoaded',()=>{
 const rail=document.querySelector('#appMenu'),nav=document.querySelector('#nav');
 const trigger=nav.querySelector('.all-pages');
 const menu=document.getElementById('page-picker');
 if(!trigger||!menu)return;
 const picker=document.createElement('button');
 picker.type='button';picker.className='rail-picker';picker.textContent='全部 ▾';
 picker.setAttribute('aria-label','展开全部页面');picker.setAttribute('aria-controls','page-picker');
 picker.onclick=()=>trigger.click();
 rail.append(picker);
 function reveal(){
   if(!picker.offsetHeight)return;
   const active=nav.querySelector('.is-active');
   if(active){
     const box=nav.getBoundingClientRect(),item=active.getBoundingClientRect();
     if(item.bottom>box.bottom||item.top<box.top)nav.scrollTop+=item.top-box.top-(box.height-item.height)/2;
   }
 }
 new MutationObserver(()=>picker.setAttribute('aria-expanded',String(!menu.hidden))).observe(menu,{attributes:true,attributeFilter:['hidden']});
 addEventListener('hashchange',()=>requestAnimationFrame(reveal));
 addEventListener('resize',reveal);reveal();
});
addEventListener('DOMContentLoaded',()=>{
 const view=document.getElementById('view');
 function adapt(){
   const grid=view.querySelector('.market .goods-grid');
   if(grid)grid.classList.toggle('empty-results',!grid.childElementCount);
   const count=view.querySelector('.market-pages span');
   if(count)count.setAttribute('role','status');
   const log=view.querySelector('.chat-log');
   if(log)log.setAttribute('role','log');
 }
 new MutationObserver(changes=>{
   if(changes.some(change=>change.target===view||change.target.matches?.('#catalog,.goods-grid')))adapt();
 }).observe(view,{childList:true,subtree:true});
 adapt();
});
(()=>{
 function adjust(){
  const input=document.activeElement;
  const typing=!!input?.matches('textarea,input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=file]),[contenteditable=true]');
  document.body.classList.toggle('typing',typing);
  if(typing&&innerHeight<=540)requestAnimationFrame(()=>{
    if(input===document.activeElement)input.scrollIntoView({block:'nearest'});
  });
 }
 let settle;
 function settleFocus(){clearTimeout(settle);settle=setTimeout(adjust,240)}
 document.addEventListener('focusin',e=>{
   if(e.target.matches('input,textarea,[contenteditable=true]')){clearTimeout(settle);adjust()}
   else settleFocus();
 });
 document.addEventListener('focusout',settleFocus);
 addEventListener('resize',adjust);
 addEventListener('hashchange',adjust);
})();
