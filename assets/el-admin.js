/* International eLearning — staff tab (2026-12-02, per Sunil). Separate from Smart Learning and from all India
   data: cohorts, roster upload, personal links, progress. Needs shared.js (gasGet 'elRpc') and, for .xlsx
   rosters, SheetJS (loaded by admin.html). Usage: IGIEL.mount('el-admin-mount'). */
(function () {
var COURSES = [['101', 'Carat Weight'], ['102', 'Color'], ['103', 'Clarity'], ['104', 'Cut'], ['106', 'Lab Grown Diamonds'], ['107', 'Natural Diamond Story']];
var MARKETS = [['US', 'United States'], ['BE', 'Belgium'], ['CN', 'China'], ['HK', 'Hong Kong'], ['AE', 'UAE'], ['ME', 'Middle East'], ['OTHER', 'Other (not India)']];
var S = { cohorts: [], cur: null, page: 0, q: '', mount: null }, PAGE = 50;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function call(fn, args, cb) { gasGet({ action: 'elRpc', fn: fn, args: args }, function (e, d) { cb(e, d); }); }
function toast(m, t) { if (window.showToast) showToast(m, t); else alert(m); }
function link(tok) { return location.origin + '/el.html?t=' + tok; }
var TH = 'text-align:left;padding:8px 10px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0', TD = 'padding:9px 10px;border-bottom:1px solid #eef2f7;font-size:13px;vertical-align:top';
var BTN = 'background:#0d1b2e;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit', BTN2 = BTN.replace('background:#0d1b2e;color:#fff;border:0', 'background:#fff;color:#0d1b2e;border:1px solid #0d1b2e');

function mount(id) { S.mount = document.getElementById(id); if (!S.mount) return; S.mount.innerHTML = '<div class="sub">Loading…</div>'; list(); }
function list() {
  call('el_cohorts_list', {}, function (e, d) {
    if (e || !d || d.status !== 'ok') { S.mount.innerHTML = '<div class="sub">You do not have access to International eLearning.</div>'; return; }
    S.cohorts = d.rows; S.cur = null; drawList();
  });
}
function drawList() {
  var h = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div class="sub" style="margin:0">Corporate and overseas groups. Nothing here touches India batches or revenue.</div><button style="' + BTN + '" onclick="IGIEL.form()">+ New cohort</button></div>';
  h += '<div id="el-form"></div><div style="overflow-x:auto;margin-top:12px"><table style="width:100%;border-collapse:collapse"><tr>' + ['Cohort', 'Client', 'Market', 'Lessons', 'People', 'Passed ≥1', 'Status', ''].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr>';
  S.cohorts.forEach(function (c, i) {
    h += '<tr><td style="' + TD + '"><b>' + esc(c.name) + '</b></td><td style="' + TD + '">' + esc(c.client) + '</td><td style="' + TD + '">' + esc(c.market) + '</td><td style="' + TD + '">' + esc((c.courses || []).join(', ')) + '</td><td style="' + TD + '">' + c.learners + '</td><td style="' + TD + '">' + c.passed_any + '</td><td style="' + TD + '">' + esc(c.status) + '</td><td style="' + TD + '"><button style="' + BTN2 + '" onclick="IGIEL.open(' + i + ')">Open</button></td></tr>';
  });
  if (!S.cohorts.length) h += '<tr><td colspan="8" style="' + TD + ';color:#64748b">No cohorts yet. Create the first one.</td></tr>';
  S.mount.innerHTML = h + '</table></div>';
}
function form(i) {
  var c = i == null ? { courses: ['101'], pass_pct: 80, lang: 'en', market: 'US', status: 'Active' } : S.cohorts[i], f = document.getElementById('el-form');
  var inp = 'padding:8px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;font-family:inherit;width:100%';
  f.innerHTML = '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-top:12px;background:#f8fafc"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">' +
    '<label>Cohort name<input id="elf-name" style="' + inp + '" value="' + esc(c.name || '') + '"></label><label>Client<input id="elf-client" style="' + inp + '" value="' + esc(c.client || '') + '"></label>' +
    '<label>Market<select id="elf-market" style="' + inp + '">' + MARKETS.map(function (m) { return '<option value="' + m[0] + '"' + (c.market === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></label>' +
    '<label>Language<select id="elf-lang" style="' + inp + '"><option value="en">English</option></select></label>' +
    '<label>Opens<input id="elf-start" type="date" style="' + inp + '" value="' + esc(c.starts_on || '') + '"></label><label>Closes<input id="elf-end" type="date" style="' + inp + '" value="' + esc(c.ends_on || '') + '"></label>' +
    '<label>Pass mark %<input id="elf-pass" type="number" min="50" max="100" style="' + inp + '" value="' + (c.pass_pct || 80) + '"></label>' +
    (i != null ? '<label>Status<select id="elf-status" style="' + inp + '"><option' + (c.status === 'Active' ? ' selected' : '') + '>Active</option><option' + (c.status === 'Closed' ? ' selected' : '') + '>Closed</option></select></label>' : '') + '</div>' +
    '<div style="margin-top:10px;font-size:13px"><b>Lessons in this cohort</b><br>' + COURSES.map(function (k) { return '<label style="margin-right:14px"><input type="checkbox" class="elf-c" value="' + k[0] + '"' + ((c.courses || []).indexOf(k[0]) >= 0 ? ' checked' : '') + '> ' + k[0] + ' ' + k[1] + '</label>'; }).join('') + '</div>' +
    '<div style="margin-top:12px"><button style="' + BTN + '" onclick="IGIEL.save(' + (i == null ? 'null' : i) + ')">Save cohort</button> <button style="' + BTN2 + '" onclick="document.getElementById(\'el-form\').innerHTML=\'\'">Cancel</button></div></div>';
}
function save(i) {
  var v = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };
  var cs = [].map.call(document.querySelectorAll('.elf-c:checked'), function (x) { return x.value; });
  if (!v('elf-name') || !v('elf-client') || !cs.length) return toast('Name, client and at least one lesson are needed', 'error');
  var p = { name: v('elf-name'), client: v('elf-client'), market: v('elf-market'), lang: v('elf-lang'), courses: cs, starts_on: v('elf-start'), ends_on: v('elf-end'), pass_pct: +v('elf-pass') || 80 };
  if (i != null) { p.id = S.cohorts[i].id; p.status = v('elf-status'); }
  call('el_cohort_save', { p: p }, function (e, d) {
    if (e || !d || d.status !== 'ok') return toast('Could not save: ' + ((d && d.reason) || e), 'error');
    toast('Cohort saved'); if (i != null) { S.cur = null; } list();
  });
}
function open(i) { S.cur = S.cohorts[i]; S.page = 0; S.q = ''; drawCohort(); }
function drawCohort() {
  var c = S.cur;
  S.mount.innerHTML = '<button style="' + BTN2 + '" onclick="IGIEL.back()">← All cohorts</button> <button style="' + BTN2 + '" onclick="IGIEL.form(' + S.cohorts.indexOf(c) + ')">Edit</button><div id="el-form"></div>' +
    '<h3 style="margin:14px 0 2px">' + esc(c.client) + ' · ' + esc(c.name) + '</h3><div class="sub">' + esc(c.market) + ' · pass mark ' + c.pass_pct + '% · lessons ' + esc((c.courses || []).join(', ')) + (c.starts_on ? ' · ' + esc(c.starts_on) + ' to ' + esc(c.ends_on || 'open') : '') + '</div>' +
    '<div id="el-sum" class="sub">Loading summary…</div>' +
    '<div style="border:1px dashed #94a3b8;border-radius:12px;padding:12px;margin:12px 0"><b>Add people</b> — upload an Excel/CSV with columns <i>Name, Email, Employee ID</i>, or paste rows from Excel. Any number of rows; duplicates (same email or employee ID) are skipped.<br>' +
    '<input type="file" id="el-file" accept=".xlsx,.xls,.csv" style="margin:8px 0"> <textarea id="el-paste" rows="3" placeholder="…or paste here: Name [tab] Email [tab] Employee ID, one person per line" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;font-size:13px"></textarea>' +
    '<button style="' + BTN + '" onclick="IGIEL.addRoster()">Add to cohort</button> <span id="el-addmsg" class="sub"></span></div>' +
    '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input id="el-q" placeholder="Search name, email, employee ID" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;min-width:240px" value="' + esc(S.q) + '" onkeydown="if(event.key===\'Enter\')IGIEL.search()"><button style="' + BTN2 + '" onclick="IGIEL.search()">Search</button><button style="' + BTN + ';margin-left:auto" onclick="IGIEL.exportLinks()">⬇ Download all links (CSV)</button></div>' +
    '<div id="el-rows" style="overflow-x:auto;margin-top:10px"></div>';
  call('el_cohort_summary', { p_cohort: c.id }, function (e, d) {
    var el = document.getElementById('el-sum'); if (!el) return;
    if (!d || d.status !== 'ok') { el.textContent = 'Summary unavailable'; return; }
    el.innerHTML = '<b>' + d.learners + '</b> people · <b>' + d.opened + '</b> have opened their link<br>' + d.courses.map(function (k) { return esc(k.course + ' ' + k.title) + ': started ' + k.started + ' · at quiz ' + k.at_quiz + ' · passed ' + k.passed + ' (100%: ' + k.pass100 + ')'; }).join('<br>');
  });
  if (S.flash) { document.getElementById('el-addmsg').textContent = S.flash; S.flash = ''; }
  rows();
}
function rows() {
  call('el_learners_page', { p_cohort: S.cur.id, p_limit: PAGE, p_offset: S.page * PAGE, p_q: S.q }, function (e, d) {
    var el = document.getElementById('el-rows'); if (!el) return;
    if (!d || d.status !== 'ok') { el.textContent = 'Could not load people'; return; }
    var h = '<table style="width:100%;border-collapse:collapse"><tr>' + ['Name', 'Email / ID', 'Progress', 'Last opened', ''].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr>';
    d.rows.forEach(function (r) {
      var pr = (r.progress || []).map(function (p) { return esc(p.course) + ': ' + (p.grade ? (p.grade === 'pass100' ? 'passed 100%' : 'passed') + ' (' + p.best_score + '/' + p.best_total + ')' : (p.unlocked > 5 ? 'at quiz' : 'section ' + p.unlocked)); }).join('<br>') || '<span style="color:#94a3b8">not started</span>';
      h += '<tr><td style="' + TD + '"><b>' + esc(r.name) + '</b>' + (r.status !== 'Active' ? ' <span style="color:#b45309">(paused)</span>' : '') + '</td><td style="' + TD + '">' + esc(r.email) + '<br><span style="color:#64748b">' + esc(r.emp_id) + '</span></td><td style="' + TD + '">' + pr + '</td><td style="' + TD + '">' + (r.last_seen ? new Date(r.last_seen).toLocaleString('en-GB') : '—') + '</td>' +
        '<td style="' + TD + ';white-space:nowrap"><button style="' + BTN2 + '" data-t="' + esc(r.token) + '" onclick="IGIEL.copy(this)">Copy link</button> <select onchange="IGIEL.act(this,\'' + r.id + '\')" style="padding:6px;border-radius:8px"><option value="">More…</option><option value="' + (r.status === 'Active' ? 'pause' : 'activate') + '">' + (r.status === 'Active' ? 'Pause access' : 'Restore access') + '</option><option value="newtoken">New link</option><option value="reset">Reset progress</option><option value="delete">Remove</option></select></td></tr>';
    });
    if (!d.rows.length) h += '<tr><td colspan="5" style="' + TD + ';color:#64748b">No people yet.</td></tr>';
    var pages = Math.max(1, Math.ceil(d.total / PAGE));
    h += '</table><div style="margin-top:8px;font-size:13px">' + d.total + ' people · page ' + (S.page + 1) + ' of ' + pages + ' <button style="' + BTN2 + '" ' + (S.page ? '' : 'disabled') + ' onclick="IGIEL.go(-1)">‹</button> <button style="' + BTN2 + '" ' + (S.page + 1 < pages ? '' : 'disabled') + ' onclick="IGIEL.go(1)">›</button></div>';
    el.innerHTML = h;
  });
}
function parseRows(aoa) {
  var out = []; aoa.forEach(function (r, i) {
    r = (r || []).map(function (x) { return String(x == null ? '' : x).trim(); });
    if (!r[0] && !r[1]) return;
    if (i === 0 && /^name$/i.test(r[0])) return;
    out.push({ name: r[0], email: r[1] || '', emp_id: r[2] || '' });
  }); return out;
}
function addRoster() {
  var f = document.getElementById('el-file').files[0], t = document.getElementById('el-paste').value;
  function send(rows) {
    var msg = document.getElementById('el-addmsg'), i = 0, added = 0, skipped = 0;
    if (!rows.length) { msg.textContent = 'Nothing to add.'; return; }
    (function next() {
      if (i >= rows.length) { S.flash = 'Done: ' + added + ' added, ' + skipped + ' skipped as duplicates.'; S.page = 0; drawCohort(); return; }
      var chunk = rows.slice(i, i + 300); msg.textContent = 'Adding… ' + i + ' of ' + rows.length;
      call('el_roster_add', { p_cohort: S.cur.id, p_rows: chunk }, function (e, d) {
        if (e || !d || d.status !== 'ok') { msg.textContent = 'Stopped after ' + added + ' added: ' + ((d && d.reason) || e); return; }
        added += d.added; skipped += d.skipped; i += 300; next();
      });
    })();
  }
  if (f) {
    var rd = new FileReader();
    rd.onload = function () {
      try { var wb = XLSX.read(rd.result, { type: 'array' }); send(parseRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }))); }
      catch (x) { toast('Could not read that file', 'error'); }
    };
    rd.readAsArrayBuffer(f);
  } else send(parseRows(t.split(/\r?\n/).map(function (l) { return l.indexOf('\t') >= 0 ? l.split('\t') : l.split(','); })));
}
function exportLinks() {
  var all = [], off = 0;
  (function next() {
    call('el_learners_page', { p_cohort: S.cur.id, p_limit: 500, p_offset: off, p_q: '' }, function (e, d) {
      if (!d || d.status !== 'ok') return toast('Could not build the file', 'error');
      all = all.concat(d.rows); off += 500;
      if (off < d.total) return next();
      var q = function (x) { return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; };
      var csv = 'Name,Email,Employee ID,Link\n' + all.map(function (r) { return [r.name, r.email, r.emp_id, link(r.token)].map(q).join(','); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'elearning-links-' + S.cur.client.replace(/\W+/g, '-') + '.csv'; a.click();
    });
  })();
}
function act(sel, id) {
  var a = sel.value; sel.value = ''; if (!a) return;
  if (a === 'delete' && !confirm('Remove this person and their progress?')) return;
  if (a === 'reset' && !confirm('Reset all progress for this person?')) return;
  call('el_learner_set', { p_id: id, p_action: a, p_course: null }, function (e, d) {
    if (!d || d.status !== 'ok') return toast('Could not do that', 'error');
    if (a === 'newtoken') { try { navigator.clipboard.writeText(link(d.token)); } catch (x) {} toast('New link created and copied. The old link no longer works.'); } else toast('Done');
    rows();
  });
}
window.IGIEL = {
  mount: mount, form: form, save: save, open: open, back: function () { list(); },
  addRoster: addRoster, exportLinks: exportLinks, act: act,
  search: function () { S.q = document.getElementById('el-q').value.trim(); S.page = 0; rows(); },
  go: function (n) { S.page = Math.max(0, S.page + n); rows(); },
  copy: function (b) { var u = link(b.getAttribute('data-t')); try { navigator.clipboard.writeText(u); toast('Link copied'); } catch (x) { prompt('Copy this link', u); } }
};
})();
