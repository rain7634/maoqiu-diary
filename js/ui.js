/* 图标、弹窗、轻提示 */
window.UI = (function () {
  var PATHS = {
    index:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    full:'<path d="M8 4H4v4M16 4h4v4M8 20H4v-4m12 4h4v-4"/>',
    more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
    pulse:'<path d="M3.1 12.2C-.9 4.7 7.9 1 12 6.4c4.2-5.4 12.9-1.7 8.9 5.8-1.6 3-5.9 6.9-8.9 8.8-2.2-1.3-4.7-3.6-6.3-5.3"/><path d="M2 12h5l2-3 3 7 2-4h4"/>',
    archive:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 3v18m5-14v5l2-1 2 1V7"/>',
    stars:'<path d="M10 4c1 6 3 8 8 9-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-9Zm9-2v6m-3-3h6"/>',
    pair:'<circle cx="9" cy="8" r="4"/><path d="M2 20a7 6 0 0 1 14 0M16 4a4 4 0 0 1 0 8m1 2a6 6 0 0 1 5 6"/>',
    landscape:'<path d="M2 18c4 0 7-6 11-6s6 3 9 3m-20 6h20M4 14l3-5 3 3"/><circle cx="17" cy="6" r="3"/>',
    catface:'<path d="M3.5 11V4L9 7a12 12 0 0 1 6 0l5.5-3v7C23 24 1 24 3.5 11Z"/><path d="M9 12v1m6-1v1m-4 3h2"/>',
    dogface:'<path d="M6 9v5c0 8 12 8 12 0V9M6 13C2 17 0 13 4 6q1-2 4-1h8q3-1 4 1c4 7 2 11-2 7M9 11v1m6-1v1m-4 3h2"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    scale: '<rect x="3" y="4" width="18" height="17" rx="4"/><path d="M8 4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2"/><path d="M7.5 12a4.5 4.5 0 0 1 9 0"/><path d="M12 12l2.2-2.8"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="10" r="0.8" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="0.8" fill="currentColor" stroke="none"/>',
    bowl: '<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M9 12c0-2 1-3 1-5"/><path d="M14 12c0-1.5.8-2.5.8-4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2z"/><path d="M4 17a2 2 0 0 1 2-2h13"/><path d="M9 7.5h6"/>',
    bag: '<path d="M5 8h14l1 13H4z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/>',
    paw: '<circle cx="6" cy="10.5" r="1.7"/><circle cx="10" cy="6.6" r="1.7"/><circle cx="14" cy="6.6" r="1.7"/><circle cx="18" cy="10.5" r="1.7"/><path d="M7.8 15.8c0-2.2 1.9-3.9 4.2-3.9s4.2 1.7 4.2 3.9c0 2.4-2.1 4.3-4.2 4.3s-4.2-1.9-4.2-4.3z"/>',
    chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4z"/><path d="M8 9.5h8"/><path d="M8 13h5"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13h8"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M13 10h5"/><path d="M13 14h5"/><path d="M6 16.5c.8-1.3 4.2-1.3 5 0"/>',
    cart: '<path d="M3 4h2l2.2 11h11L20 8H6"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r="0.6" fill="currentColor" stroke="none"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4"/><path d="M20 20v-4h-4"/>',
    camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>',
    filter: '<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
    drop: '<path d="M12 3c3.5 4.2 6 7.4 6 10.5a6 6 0 0 1-12 0C6 10.4 8.5 7.2 12 3z"/>',
    medal: '<circle cx="12" cy="14" r="5"/><path d="M9 3l2 5"/><path d="M15 3l-2 5"/>',
    box: '<path d="M3 8l9-4 9 4v8l-9 4-9-4z"/><path d="M3 8l9 4 9-4"/><path d="M12 12v8"/>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function icon(name, cls) {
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
