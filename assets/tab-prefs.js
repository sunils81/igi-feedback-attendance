/* Tab layout per person (2026-12-02, per Sunil): re-arrange and hide tabs in the counsellor and instructor portals.
   Saved in the database against the signed-in person (portal_tab_prefs), so it follows them to any device.
   Usage after login: IGITabs.init('instructor' | 'counselor'). Needs shared.js (gasGet 'elRpc' passthrough).
   A hidden tab is also hidden from the mobile bottom bar and the "More" sheet. Nothing is deleted: Reset restores everything. */
(function () {
var S = { portal: '', bar: null, order: [], hidden: [], loaded: false };
var BTN = 'border-radius:8px;padding:9px 16px;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit';
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function call(fn, args, cb) { gasGet({ action: 'elRpc', fn: fn, args: args }, function (e, d) { cb(e, d); }); }
function tabId(el) { var m = /['"](t-[a-z0-9-]+)['"]/i.exec(el.getAttribute('onclick') || ''); return m ? m[1] : null; }
function label(b) { var c = b.cloneNode(true); [].forEach.call(c.querySelectorAll('span'), function (x) { x.remove(); }); return c.textContent.replace(/\s+/g, ' ').trim(); }
function buttons() { return S.bar ? [].filter.call(S.bar.querySelectorAll('button.tab'), function (b) { return tabId(b); }) : []; }
function css() {
  if (document.getElementById('igitabs-css')) return;
  var s = document.createElement('style'); s.id = 'igitabs-css';
  s.textContent = '.tab-user-hidden{display:none !important}';
  document.head.appendChild(s);
}
function applyOrder() {
  if (!S.order.length) return;
  var btns = buttons(), by = {}; btns.forEach(function (b) { by[tabId(b)] = b; });
  var anchor = S.bar.querySelector('.igitabs-customize') || S.bar.querySelector('#tab-customize-order');
  S.order.forEach(function (id) { if (by[id]) { if (anchor) S.bar.insertBefore(by[id], anchor); else S.bar.appendChild(by[id]); delete by[id]; } });
  btns.forEach(function (b) { if (by[tabId(b)]) { if (anchor) S.bar.insertBefore(b, anchor); else S.bar.appendChild(b); } });   // tabs added later keep their place at the end
}
function applyHidden() {
  buttons().forEach(function (b) { b.classList.toggle('tab-user-hidden', S.hidden.indexOf(tabId(b)) >= 0); });
  [].forEach.call(document.querySelectorAll('.mnav-btn, .i-more-sheet-item, .c-more-sheet-item'), function (b) {
    var id = tabId(b); if (id) b.classList.toggle('tab-user-hidden', S.hidden.indexOf(id) >= 0);
  });
  var act = S.bar && S.bar.querySelector('button.tab.active');
  if (act && act.classList.contains('tab-user-hidden')) {   // the page opened on a tab that is now hidden: go to the first visible one
    var first = buttons().filter(function (b) { return !b.classList.contains('tab-user-hidden') && b.style.display !== 'none'; })[0];
    if (first) first.click();
  }
}
function apply() { applyOrder(); applyHidden(); }
function watch() {   // the More sheet and bottom bar are drawn after login and on every open
  var obs = new MutationObserver(function () { applyHidden(); });
  ['i-more-sheet-items', 'c-more-sheet-items', 'i-more-sheet', 'c-more-sheet'].forEach(function (id) { var e = document.getElementById(id); if (e) obs.observe(e, { childList: true, subtree: true }); });
}
function init(portal) {
  if (S.done) return;
  css(); S.portal = portal; S.bar = document.getElementById('main-tab-bar') || document.querySelector('.tab-bar');
  if (!S.bar) return;
  if (!S.bar.querySelector('.igitabs-customize') && !S.bar.querySelector('#tab-customize-order')) {
    var cb = document.createElement('button'); cb.className = 'tab igitabs-customize'; cb.textContent = '⚙ Customize tabs'; cb.style.cssText = 'margin-left:auto;background:transparent;color:#6b7280;border:1px dashed #9ca3af';
    cb.onclick = open; S.bar.appendChild(cb);
  }
  var old = S.bar.querySelector('#tab-customize-order'); if (old) { old.setAttribute('onclick', 'IGITabs.open()'); old.classList.add('igitabs-customize'); }
  call('tp_get', { p_portal: portal }, function (e, d) {
    if (d && d.status === 'ok') S.done = true;
    S.loaded = true;
    if (d && d.status === 'ok' && d.prefs) { S.order = d.prefs.order || []; S.hidden = d.prefs.hidden || []; }
    apply(); watch();
  });
}
function open() {
  var rows = buttons().map(function (b) { return { id: tabId(b), label: label(b), show: S.hidden.indexOf(tabId(b)) < 0 }; });
  var ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;background:rgba(8,16,32,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:460px;width:100%;max-height:88vh;display:flex;flex-direction:column"><div style="padding:16px 18px 6px"><b style="font-size:16px">Customize your tabs</b><div style="color:#6b7280;font-size:12.5px;margin-top:4px">Move tabs up or down and untick the ones you do not use. This only changes your own view and follows you to any device.</div></div><div id="igitabs-list" style="overflow:auto;padding:6px 18px"></div><div style="padding:12px 18px;display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid #e5e7eb"><button id="igitabs-save" style="' + BTN + ';background:#0d1b2e;color:#fff;border:0">Save</button><button id="igitabs-reset" style="' + BTN + ';background:#fff;color:#0d1b2e;border:1px solid #0d1b2e">Reset to default</button><button id="igitabs-x" style="' + BTN + ';background:#fff;color:#6b7280;border:1px solid #d1d5db;margin-left:auto">Cancel</button></div></div>';
  document.body.appendChild(ov);
  function draw() {
    ov.querySelector('#igitabs-list').innerHTML = rows.map(function (r, i) {
      return '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #f1f5f9"><label style="flex:1;display:flex;align-items:center;gap:8px;font-size:14px"><input type="checkbox" data-i="' + i + '" ' + (r.show ? 'checked' : '') + '> ' + esc(r.label) + '</label>' +
        '<button data-up="' + i + '" ' + (i ? '' : 'disabled') + ' style="width:30px;height:30px;border:1px solid #d1d5db;background:#fff;border-radius:6px;cursor:pointer">↑</button><button data-dn="' + i + '" ' + (i < rows.length - 1 ? '' : 'disabled') + ' style="width:30px;height:30px;border:1px solid #d1d5db;background:#fff;border-radius:6px;cursor:pointer">↓</button></div>';
    }).join('');
    [].forEach.call(ov.querySelectorAll('input[data-i]'), function (c) { c.onchange = function () { rows[+c.getAttribute('data-i')].show = c.checked; }; });
    [].forEach.call(ov.querySelectorAll('button[data-up]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-up'), t = rows[i]; rows[i] = rows[i - 1]; rows[i - 1] = t; draw(); }; });
    [].forEach.call(ov.querySelectorAll('button[data-dn]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-dn'), t = rows[i]; rows[i] = rows[i + 1]; rows[i + 1] = t; draw(); }; });
  }
  draw();
  ov.querySelector('#igitabs-x').onclick = function () { ov.remove(); };
  ov.querySelector('#igitabs-save').onclick = function () {
    var order = rows.map(function (r) { return r.id; }), hidden = rows.filter(function (r) { return !r.show; }).map(function (r) { return r.id; });
    if (hidden.length >= rows.length) return alert('Keep at least one tab visible.');
    call('tp_set', { p_portal: S.portal, p_order: order, p_hidden: hidden }, function (e, d) {
      if (!d || d.status !== 'ok') return alert('Could not save your layout. Please try again.');
      S.order = order; S.hidden = hidden; apply(); ov.remove();
      if (window.showToast) showToast('Tabs saved');
    });
  };
  ov.querySelector('#igitabs-reset').onclick = function () {
    call('tp_set', { p_portal: S.portal, p_order: [], p_hidden: [] }, function (e, d) { if (d && d.status === 'ok') { location.reload(); } });
  };
}
window.IGITabs = { init: init, open: open };
})();
