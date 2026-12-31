/* 图标、弹窗、轻提示 */
window.UI = (function () {
  var PATHS = {
    full:'<path d="M8 4H4v4M16 4h4v4M8 20H4v-4m12 4h4v-4"/>',
    more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4"/><path d="M20 20v-4h-4"/>',
    filter: '<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
    box: '<path d="M3 8l9-4 9 4v8l-9 4-9-4z"/><path d="M3 8l9 4 9-4"/><path d="M12 12v8"/>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Frosted faces and saturated rear pieces share a 24-unit grid.
  const glassIcon = (() => {
    const path = d => '<path d="'+d+'"/>'
    const dot = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
    const box = (x,y,w,h,r) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>'
    const line = (d,w=2) => '<path d="'+d+'" stroke="currentColor" stroke-width="'+w+'" fill="none"/>'
    const colors = ['#2979ff','#ff5535','#9344ff','#22b975','#ff9100','#e33078','#00a8bc']
    const heart = path('M10.4 21C-6 10 4 0 10.7 6Q12 7.3 13.3 6C20 0 30 10 13.6 21Q12 22.1 10.4 21Z')
    const star = path('M8.9 5Q10 2 11.1 5Q12.6 10.4 18 11.9Q21 13 18 14.1Q12.6 15.6 11.1 21Q10 24 8.9 21Q7.4 15.6 2 14.1Q-1 13 2 11.9Q7.4 10.4 8.9 5Z')
    const person = dot(9,7,5)+path('M1 21Q1 13 9 13T17 21Q9 23 1 21')
    const book = box(5,4,16,18,3)
    const card = box(1,5,22,16,4)
    const icons = {
      home:[0,path('M2 12Q0 10 3 8L10 2Q12 0 14 2L22 9Q24 12 20 13H4Z'),path('M3 11Q3 10 4 9L10.5 4Q12 2.8 13.5 4L20 9Q21 10 21 11V18Q21 22 17 22H7Q3 22 3 18Z'),box(10,14,4,8,2)],
      calendar:[1,box(5.5,.5,3,8.5,1.5)+box(15.5,.5,3,8.5,1.5),box(2,5,20,17,4),line('M8 14L11 17L16 11')],
      archive:[2,box(5,2,14,16,2),box(2,5,20,17,4),line('M4 12H20M10 16H14M10 8H14',1.6)],
      pulse:[5,dot(17,7,5),heart,line('M5 12H9L11 9L13 15L15 12H19',1.7)],
      heart:[5,dot(17,7,5),heart,line('M6 9Q6 7 8 7')],
      stars:[2,path('M17 1.6Q18 -.6 19 1.6Q20 4 22.4 5Q24.6 6 22.4 7Q20 8 19 10.4Q18 12.6 17 10.4Q16 8 13.6 7Q11.4 6 13.6 5Q16 4 17 1.6Z'),star,dot(10,13,1.6)],
      book:[3,box(2,1,16,19,3),book,line('M9 16H17M9 12H13')],
      bag:[5,line('M7 11V8A5 5 0 1 1 17 8V11',3.5),box(2,8,20,14,4),line('M9 14H15')],
      bell:[4,dot(12,19,4)+dot(12,4,2.5),path('M2 17Q5 14 5 10A7 7 0 0 1 19 10Q19 14 22 17Q23 19 20 19H4Q1 19 2 17'),line('M9 10Q9 8 11 7')],
      id:[6,box(8,1,8,8,2),card,dot(8,11,2.4)+box(4,14,8,3,1.5)+line('M15 11H19M15 15H18',1.5)],
      pair:[2,dot(17,10,3.5)+path('M11 20C11 12 23 12 23 20Q23 21 22 21H12Q11 21 11 20Z'),person,line('M5 18L7 16',1.5)],
      landscape:[3,dot(17,7,5),path('M1 18L7 7Q9 4 11 7L15 13Q18 9 20 13L23 19Q23 21 20 21H4Q0 21 1 18'),line('M7 13L9 10L11 13',1.6)],
      chat:[2,box(9,8,14,14,4),path('M1 7Q1 2 6 2H15Q20 2 20 7V13Q20 18 15 18H10Q9 18 8 19L5 21Q3 22 3 20V18Q3 17 2 16Q1 15 1 13Z'),[6,10.5,15].map(x=>dot(x,10,1.3)).join('')],
      folder:[4,path('M2 18V5Q2 2 5 2H9Q10 2 11 3L13 5Q14 6 15 6H18Q20 6 20 8V18Z'),box(1,7,22,15,3),line('M14 16H18')],
      scale:[0,box(6,2,12,9,3),box(2,4,20,18,5),line('M7 10Q12 6 17 10M12 13L14 10')],
      smile:[4,'',dot(12,12,11),dot(8,10,1.3)+dot(16,10,1.3)+line('M8 15Q12 19 16 15')],
      bowl:[4,dot(7,10,4)+dot(13,8,5)+dot(18,11,4),path('M3 10H21Q23 10 22.6 12C20.5 25 3.5 25 1.4 12Q1 10 3 10Z'),line('M7 14H12')],
      paw:[5,[4,9,15,20].map((x,i)=>dot(x,i===0||i===3?9:5,2.7)).join(''),path('M5 16Q12 3 19 16Q23 24 12 21Q1 24 5 16'),dot(10,16,1.4)],
      camera:[1,box(7,2,10,6,2),card,line('M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13')],
      drop:[0,dot(12,17,5),path('M10.5 3Q12 1 13.5 3C18 9 21 13 19 18C16.5 24.5 7.5 24.5 5 18C3 13 6 9 10.5 3Z'),line('M8 15L9 17')],
      alert:[4,'',path('M10 3Q12 0 14 3L23 19Q24 22 20 22H4Q0 22 1 19Z'),line('M12 9V14')+dot(12,18,1.2)],
      medal:[5,path('M5 3Q4 1 6 1H9Q10 1 11 3L12 5L13 3Q14 1 15 1H18Q20 1 19 3L14 12H10Z'),dot(12,14,9),line('M9 14L11 16L15 12')],
      send:[3,path('M8 12L19 3Q22 1 21.5 5L18.5 19Q18 22 16 20L13 16Z'),path('M3 8L19 2.5Q23 1.5 21 5L13.5 20Q12 23 11 20L9 15Q8.7 14 7.5 13.4L3 11Q0 9.5 3 8Z'),line('M10 13L15 9')],
      cart:[1,dot(8,20,2)+dot(18,20,2)+line('M2 4H5L8 15',3),path('M6 7H21Q23 7 22.5 9L20.6 15Q20 17 18 17H9Q7 17 6.5 15L4.5 9Q4 7 6 7Z'),line('M10 11V13M15 11V13')],
      index:[0,box(13,2,9,9,3),box(2,2,9,9,3)+box(2,13,9,9,3)+box(13,13,9,9,3),''],
      catface:[0,path('M2 12L1 4Q1 1 4 2L10 6H14L20 2Q23 1 23 4L22 12Z'),
        path('M2 11V6Q2 3.5 4 5L7 6.5Q8 7 9 6.6Q12 5.6 15 6.6Q16 7 17 6.5L20 5Q22 3.5 22 6V11C26 21 16 22 12 22S-2 21 2 11Z'),
        '<g fill="#194780">'+dot(7.6,13,1.35)+dot(16.4,13,1.35)+'</g>'+path('M10.5 16Q10 15 11 15H13Q14 15 13.5 16Q12 18 10.5 16')+line('M1 15L4 16M23 15L20 16',1.3)],
      dogface:[4,path('M9 5C4 -1 0 8 0 14Q0 20 6 17L12 9L18 17Q24 20 24 14C24 8 20 -1 15 5Z'),
        path('M4 11Q4 3 12 3T20 11C24 20 17 22 12 22S0 20 4 11Z'),
        '<g fill="#aa4b0a" opacity=".47">'+dot(16,11,3.7)+'</g><g fill="#5d321e">'+dot(8,11.5,1.35)+dot(16,11.5,1.35)+'</g><ellipse cx="12" cy="16.5" rx="4.7" ry="3.6" opacity=".88"/><path fill="#603421" d="M9.6 15Q12 13.5 14.4 15Q12 20 9.6 15"/>']
    }
    icons.spark = icons.stars
    let serial = 0
    return (name,cls) => {
      if (!Object.hasOwn(icons,name)) return ''
      const [tone,rear,face,mark] = icons[name], color=colors[tone], id='frost'+(++serial)
      const tint = 'url(#'+id+'tint)'
      const exposed = rear.replaceAll('stroke="currentColor"', 'stroke="'+tint+'"')
      return '<svg aria-hidden="true" class="ico frost '+(cls||'')+'" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><defs>'+
        '<radialGradient id="'+id+'" cx="48%" cy="80%" r="71%"><stop stop-color="'+color+'" stop-opacity=".95"/><stop offset=".32" stop-color="'+color+'" stop-opacity=".62"/><stop offset=".82" stop-color="'+color+'" stop-opacity=".15"/><stop offset="1" stop-color="'+color+'" stop-opacity=".13"/></radialGradient>'+
        '<linearGradient id="'+id+'rim" x2=".24" y2="1"><stop stop-color="white" stop-opacity=".92"/><stop offset=".46" stop-color="white" stop-opacity=".12"/><stop offset="1" stop-color="white" stop-opacity=".74"/></linearGradient>'+
        '<linearGradient id="'+id+'tint" x1=".12" y1="0" x2=".55" y2="1">'+
        '<stop stop-color="'+color+'" stop-opacity=".45"/><stop offset=".18" stop-color="'+color+'" stop-opacity=".84"/>'+
        '<stop offset=".57" stop-color="'+color+'" stop-opacity=".55"/><stop offset=".88" stop-color="'+color+'" stop-opacity=".93"/>'+
        '<stop offset="1" stop-color="'+color+'" stop-opacity=".62"/></linearGradient>'+
        '<clipPath id="'+id+'pane">'+face+'</clipPath>'+
        (rear ? '<mask id="'+id+'outside" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white"/><g fill="black">'+face+'</g></mask>'+
        '<filter id="'+id+'blur" filterUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><feGaussianBlur stdDeviation="2.5"/></filter>' : '')+'</defs>'+
        (rear ? '<g fill="'+color+'" color="'+color+'"><g fill="'+tint+'" stroke="url(#'+id+'rim)" stroke-width=".55" mask="url(#'+id+'outside)">'+exposed+'</g><g clip-path="url(#'+id+'pane)"><g filter="url(#'+id+'blur)" opacity=".64">'+rear+'</g></g></g>' : '')+
        '<g fill="white" opacity=".24">'+face+'</g><g fill="url(#'+id+')" stroke="url(#'+id+'rim)" stroke-width=".72">'+face+'</g>'+
        '<g clip-path="url(#'+id+'pane)" fill="none" stroke="url(#'+id+'rim)" stroke-width="2.6" opacity=".32">'+face+'</g>'+
        '<g color="white" fill="white">'+mark+'</g></svg>'
    }
  })()

  function icon(name, cls) {
    const glass = glassIcon(name, cls);
    if (glass) return glass;
    if (!PATHS[name] && window.RoomIcons && window.RoomIcons.has(name)) {
      return window.RoomIcons.svg(name, 'ico' + (cls ? ' ' + cls : ''));
    }
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[name] || '') + '</svg>';
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 2400);
  }

  function openModal(html, opts) {
    opts = opts || {};
    var root = document.getElementById('modalRoot');
    root.innerHTML = '<div class="modal-overlay" data-action="modal-close-bg"><div class="modal' + (opts.wide ? ' modal-wide' : '') + '" role="dialog" aria-modal="true">' +
      '<button class="modal-x" type="button" aria-label="关闭" data-action="modal-close">' + icon('x') + '</button>' + html + '</div></div>';
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    var root = document.getElementById('modalRoot');
    if (root) root.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function confirmBox(title, text, okLabel, onOk) {
    openModal('<div class="modal-body"><h3 class="modal-title">' + esc(title) + '</h3><p class="modal-text">' + esc(text) + '</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-danger" data-action="confirm-ok">' + esc(okLabel || '确认') + '</button></div></div>');
    window.__confirmCb = onOk;
  }

  return { esc: esc, icon: icon, toast: toast, openModal: openModal, closeModal: closeModal, confirmBox: confirmBox };
})();
