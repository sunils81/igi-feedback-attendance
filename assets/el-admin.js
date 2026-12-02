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

function mount(id) {
  S.root = document.getElementById(id); if (!S.root) return;
  S.root.innerHTML = '<div id="el-nav" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"></div><div id="el-body"></div>';
  showTab(S.tab || 'dash');
}
function showTab(t) {
  S.tab = t;
  document.getElementById('el-nav').innerHTML = [['dash', 'Dashboard'], ['cohorts', 'Cohorts & people'], ['review', 'Review content'], ['staff', 'Co-admins'], ['guide', '📖 Guide']].map(function (x) {
    return '<button style="' + (x[0] === t ? BTN : BTN2) + '" onclick="IGIEL.tab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('');
  S.mount = document.getElementById('el-body'); S.mount.innerHTML = '<div class="sub">Loading…</div>';
  if (t === 'dash') dash(); else if (t === 'cohorts') list(); else if (t === 'review') review(); else if (t === 'guide') guide(); else staff();
}
function list() {
  call('el_cohorts_list', {}, function (e, d) {
    if (e || !d || d.status !== 'ok') { S.mount.innerHTML = '<div class="sub">You do not have access to International eLearning.</div>'; return; }
    S.cohorts = d.rows; S.cur = null; drawList();
    if (S.openAfter) { var oi = S.cohorts.findIndex(function (c) { return c.id === S.openAfter; }); S.openAfter = null; if (oi >= 0) open(oi); }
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
    '<label>Common password (first sign-in)<input id="elf-pw" style="' + inp + '" placeholder="' + (c.has_pw ? 'Set. Type a new one to change' : 'At least 6 characters') + '" autocomplete="off"></label>' +
    '<label style="align-self:end"><input type="checkbox" id="elf-listed"' + (c.listed === false ? '' : ' checked') + '> Show in the sign-in list</label>' +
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
  var pw = v('elf-pw'), listed = document.getElementById('elf-listed').checked;
  if (pw && pw.length < 6) return toast('The common password needs at least 6 characters', 'error');
  if (!pw && (i == null || !S.cohorts[i].has_pw)) return toast('Please set a common password for this cohort', 'error');
  call('el_cohort_save', { p: p }, function (e, d) {
    if (e || !d || d.status !== 'ok') return toast('Could not save: ' + ((d && d.reason) || e), 'error');
    call('el_cohort_access', { p_id: d.id, p_listed: listed, p_password: pw || null }, function (e2, d2) {
      if (e2 || !d2 || d2.status !== 'ok') return toast('Cohort saved, but the password could not be set: ' + ((d2 && d2.reason) || e2), 'error');
      toast('Cohort saved'); if (i != null) { S.cur = null; } list();
    });
  });
}
function open(i) { S.cur = S.cohorts[i]; S.page = 0; S.q = ''; drawCohort(); }
function drawCohort() {
  var c = S.cur;
  S.mount.innerHTML = '<button style="' + BTN2 + '" onclick="IGIEL.back()">← All cohorts</button> <button style="' + BTN2 + '" onclick="IGIEL.form(' + S.cohorts.indexOf(c) + ')">Edit</button><div id="el-form"></div>' +
    '<h3 style="margin:14px 0 2px">' + esc(c.client) + ' · ' + esc(c.name) + '</h3><div class="sub">' + esc(c.market) + ' · pass mark ' + c.pass_pct + '% · lessons ' + esc((c.courses || []).join(', ')) + (c.starts_on ? ' · ' + esc(c.starts_on) + ' to ' + esc(c.ends_on || 'open') : '') + '</div>' +
    '<div class="sub" style="margin-top:6px">Sign-in page: <b>' + esc(location.origin + '/el.html') + '</b> · learners choose this cohort, then use their email and the common password ' + (c.listed === false ? '(this cohort is hidden from the list, so send them <b>' + esc(location.origin + '/el.html?c=' + c.id) + '</b>)' : '') + '</div>' +
    '<div id="el-sum" class="sub">Loading summary…</div>' +
    '<div style="border:1px dashed #94a3b8;border-radius:12px;padding:12px;margin:12px 0"><b>Add people</b> — upload an Excel/CSV with columns <i>Name, Email, Employee ID</i>, or paste rows from Excel. Any number of rows; duplicates (same email or employee ID) are skipped. <a href="#" onclick="IGIEL.template();return false" style="font-weight:600">⬇ Download the blank CSV template</a><br>' +
    '<input type="file" id="el-file" accept=".xlsx,.xls,.csv" style="margin:8px 0"> <textarea id="el-paste" rows="3" placeholder="…or paste here: Name [tab] Email [tab] Employee ID, one person per line" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;font-size:13px"></textarea>' +
    '<button style="' + BTN + '" onclick="IGIEL.addRoster()">Add to cohort</button> <span id="el-addmsg" class="sub"></span></div>' 
    '<div style="border:1px dashed #94a3b8;border-radius:12px;padding:12px;margin:12px 0"><b>Add one person</b> — for a single student or associate<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
    '<input id="el-one-n" placeholder="Full name" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;flex:1;min-width:150px"><input id="el-one-e" type="email" placeholder="Email (used to sign in)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;flex:1;min-width:190px"><input id="el-one-i" placeholder="Employee ID (optional)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;flex:1;min-width:140px">' +
    '<button style="' + BTN + '" onclick="IGIEL.addOne()">Add person</button></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input id="el-q" placeholder="Search name, email, employee ID" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;min-width:240px" value="' + esc(S.q) + '" onkeydown="if(event.key===\'Enter\')IGIEL.search()"><button style="' + BTN2 + '" onclick="IGIEL.search()">Search</button><button style="' + BTN2 + ';margin-left:auto" onclick="IGIEL.creport(null,false)">📄 Client report</button> <button style="' + BTN2 + '" onclick="IGIEL.creport(null,true)">📄 Internal report</button> <button style="' + BTN2 + '" onclick="IGIEL.exportResults()">⬇ Download results (CSV)</button> <button style="' + BTN + '" onclick="IGIEL.exportLinks()">⬇ Download all links (CSV)</button></div>' +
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
        '<td style="' + TD + ';white-space:nowrap"><button style="' + BTN2 + '" data-t="' + esc(r.token) + '" onclick="IGIEL.copy(this)">Copy link</button> <button style="' + BTN2 + '" onclick="IGIEL.lreport(\'' + r.id + '\')">Report</button> <select onchange="IGIEL.act(this,\'' + r.id + '\')" style="padding:6px;border-radius:8px"><option value="">More…</option><option value="' + (r.status === 'Active' ? 'pause' : 'activate') + '">' + (r.status === 'Active' ? 'Pause access' : 'Restore access') + '</option><option value="resetpw">Reset their password</option><option value="unlock">Unlock sign-in</option><option value="newtoken">New link</option><option value="reset">Reset progress</option><option value="delete">Remove</option></select></td></tr>';
    });
    if (!d.rows.length) h += '<tr><td colspan="5" style="' + TD + ';color:#64748b">No people yet.</td></tr>';
    var pages = Math.max(1, Math.ceil(d.total / PAGE));
    h += '</table><div style="margin-top:8px;font-size:13px">' + d.total + ' people · page ' + (S.page + 1) + ' of ' + pages + ' <button style="' + BTN2 + '" ' + (S.page ? '' : 'disabled') + ' onclick="IGIEL.go(-1)">‹</button> <button style="' + BTN2 + '" ' + (S.page + 1 < pages ? '' : 'disabled') + ' onclick="IGIEL.go(1)">›</button></div>';
    el.innerHTML = h;
  });
}

/* ---------------- Dashboard ---------------- */
var PCT = function (a, b) { return b ? Math.round(100 * a / b) : 0; };
var DT = function (x) { return x ? new Date(x).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; };
function dash() {
  call('el_cohorts_list', {}, function (e, cl) {
    if (e || !cl || cl.status !== 'ok') { S.mount.innerHTML = '<div class="sub">You do not have access to International eLearning.</div>'; return; }
    S.cohorts = cl.rows; drawDash(S.dashCohort || '');
  });
}
function drawDash(cid) {
  S.dashCohort = cid;
  call('el_dashboard', { p_cohort: cid || null }, function (e, d) {
    if (e || !d || d.status !== 'ok') { S.mount.innerHTML = '<div class="sub">Could not load the dashboard.</div>'; return; }
    var T = d.tiles, tile = function (n, l, c) { return '<div style="flex:1;min-width:120px;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;background:#fff"><div style="font-size:26px;font-weight:800;color:' + (c || '#0d1b2e') + '">' + (n == null ? '—' : n) + '</div><div style="font-size:11.5px;color:#64748b;text-transform:uppercase;letter-spacing:.05em">' + l + '</div></div>'; };
    var h = '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><select onchange="IGIEL.dashFor(this.value)" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px"><option value="">All cohorts</option>' +
      S.cohorts.map(function (c) { return '<option value="' + c.id + '"' + (c.id === cid ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
      '<input id="el-find" placeholder="Find a person: name, email or ID" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;min-width:260px;flex:1" onkeydown="if(event.key===\'Enter\')IGIEL.find()"><button style="' + BTN + '" onclick="IGIEL.find()">Find</button></div><div id="el-found"></div>';
    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">' + tile(T.cohorts, 'Active cohorts') + tile(T.learners, 'Learners') + tile(T.started, 'Started') + tile(T.completed, 'Completed', '#1a8f5a') + tile(T.avg_pct == null ? null : T.avg_pct + '%', 'Average best score') + tile(T.active_7d, 'Active last 7 days') + tile(T.never_opened, 'Never signed in', T.never_opened ? '#b45309' : '#0d1b2e') + '</div>';
    h += '<h4 style="margin:6px 0">Progress by cohort</h4><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><tr>' + ['Cohort', 'People', 'Progress', 'Completed', 'Avg score', 'Last activity', ''].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr>';
    d.cohorts.forEach(function (c) {
      var n = Math.max(c.learners, 1), seg = function (v, col) { return v ? '<i style="display:block;width:' + (100 * v / n) + '%;background:' + col + '"></i>' : ''; };
      h += '<tr><td style="' + TD + '"><b>' + esc(c.name) + '</b><br><span style="color:#64748b">' + esc(c.client) + ' · ' + esc(c.market) + (c.status !== 'Active' ? ' · ' + esc(c.status) : '') + '</span></td><td style="' + TD + '">' + c.learners + '</td>' +
        '<td style="' + TD + ';min-width:200px"><div style="display:flex;height:12px;border-radius:6px;overflow:hidden;background:#e5e7eb">' + seg(c.completed, '#1a8f5a') + seg(c.in_progress, '#c9a24a') + '</div><div style="font-size:11.5px;color:#64748b;margin-top:3px">' + c.completed + ' done · ' + c.in_progress + ' in progress · ' + c.not_started + ' not started</div></td>' +
        '<td style="' + TD + '">' + PCT(c.completed, c.learners) + '%</td><td style="' + TD + '">' + (c.avg_pct == null ? '—' : c.avg_pct + '%') + '</td><td style="' + TD + '">' + DT(c.last_seen) + '</td>' +
        '<td style="' + TD + ';white-space:nowrap"><button style="' + BTN2 + '" onclick="IGIEL.openId(\'' + c.id + '\')">Open</button> <button style="' + BTN2 + '" onclick="IGIEL.creport(\'' + c.id + '\',false)">Report</button></td></tr>';
    });
    if (!d.cohorts.length) h += '<tr><td colspan="7" style="' + TD + '">No cohorts yet. Create one in Cohorts &amp; people.</td></tr>';
    h += '</table></div>';
    h += '<h4 style="margin:18px 0 6px">Where learners are in each lesson</h4><div class="sub" style="margin:0 0 6px">People who have cleared the question after each video, then the quiz. A big drop between two columns points to a hard video or question.</div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><tr>' +
      ['Lesson', 'Enrolled', 'Started', 'After video 1', '2', '3', '4', '5', 'Quiz tried', 'Passed', '100%'].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr>';
    d.funnel.forEach(function (f) {
      if (!f.enrolled) return;
      var cell = function (v) { var p = f.enrolled ? v / f.enrolled : 0; return '<td style="' + TD + ';background:rgba(201,162,74,' + (0.08 + 0.5 * p).toFixed(2) + ');text-align:center">' + v + '</td>'; };
      h += '<tr><td style="' + TD + '"><b>' + esc(f.course) + '</b> ' + esc(f.title.replace('Diamond 4Cs: ', '')) + '</td><td style="' + TD + '">' + f.enrolled + '</td>' + cell(f.started) + f.cleared.map(cell).join('') + cell(f.quiz_tried) + cell(f.passed) + cell(f.pass100) + '</tr>';
    });
    h += '</table></div>';
    h += '<h4 style="margin:18px 0 6px">Questions answered wrongly most often</h4>';
    h += d.hard.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><tr>' + ['Lesson', 'Where', 'Question', 'Wrong', 'Answers'].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr>' +
      d.hard.map(function (q) { return '<tr><td style="' + TD + '">' + esc(q.course) + '</td><td style="' + TD + '">' + (q.kind === 'cfu' ? 'CFU after video ' + q.sec : 'Quiz') + '</td><td style="' + TD + '">' + esc(q.question) + '</td><td style="' + TD + ';color:#c0392b;font-weight:700">' + q.wrong_pct + '%</td><td style="' + TD + '">' + q.answers + '</td></tr>'; }).join('') + '</table></div>' :
      '<div class="sub">Not enough answers yet. This list fills in as people answer (at least 3 answers per question).</div>';
    h += '<h4 style="margin:18px 0 6px">Started but quiet for a week or more</h4>';
    h += d.stale.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">' + d.stale.map(function (p) { return '<tr><td style="' + TD + '"><b>' + esc(p.name) + '</b></td><td style="' + TD + '">' + esc(p.cohort) + '</td><td style="' + TD + '">' + (p.last_seen ? 'Last seen ' + DT(p.last_seen) : 'Never signed in') + '</td><td style="' + TD + '"><button style="' + BTN2 + '" onclick="IGIEL.lreport(\'' + p.id + '\')">Report</button></td></tr>'; }).join('') + '</table></div>' : '<div class="sub">Nobody. Everyone who started has been active recently.</div>';
    S.mount.innerHTML = h;
  });
}
function find() {
  var q = (document.getElementById('el-find').value || '').trim(), el = document.getElementById('el-found');
  if (q.length < 2) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="sub">Searching…</div>';
  call('el_find_person', { p_q: q }, function (e, d) {
    if (!d || d.status !== 'ok') { el.innerHTML = '<div class="sub">Could not search.</div>'; return; }
    el.innerHTML = d.rows.length ? '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:6px 12px;margin-bottom:14px;background:#f8fafc"><table style="width:100%;border-collapse:collapse">' + d.rows.map(function (r) {
      return '<tr><td style="' + TD + '"><b>' + esc(r.name) + '</b><br><span style="color:#64748b">' + esc(r.email) + (r.emp_id ? ' · ' + esc(r.emp_id) : '') + '</span></td><td style="' + TD + '">' + esc(r.cohort) + '<br><span style="color:#64748b">' + esc(r.client) + '</span></td><td style="' + TD + '">' + r.passed + ' of ' + r.lessons + ' lessons passed' + (r.status !== 'Active' ? '<br><span style="color:#b45309">paused</span>' : '') + '</td><td style="' + TD + ';white-space:nowrap"><button style="' + BTN2 + '" onclick="IGIEL.lreport(\'' + r.id + '\')">Report</button> <button style="' + BTN2 + '" onclick="IGIEL.openId(\'' + r.cohort_id + '\')">Open cohort</button></td></tr>'; }).join('') + '</table></div>' : '<div class="sub" style="margin-bottom:12px">Nobody matches “' + esc(q) + '”.</div>';
  });
}
function openId(id) { S.openAfter = id; S.tab = 'cohorts'; showTab('cohorts'); }

/* ---------------- Printable reports (open in a new tab; Print or Save as PDF) ---------------- */
var RCSS = '*{box-sizing:border-box}body{margin:0;font:14px/1.5 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1b2433;background:#fff}.pg{max-width:900px;margin:0 auto;padding:0 28px 40px}' +
  '.hd{background:#0f2a52;color:#fff;padding:22px 28px;display:flex;align-items:center;gap:18px}.hd img{height:44px}.hd .t{font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.85}.hd h1{margin:2px 0 0;font-size:24px}' +
  '.meta{margin:16px 0;color:#475569;font-size:13px}h2{font-size:16px;margin:26px 0 8px;color:#0f2a52;border-bottom:2px solid #c9a24a;padding-bottom:4px}.k{display:flex;gap:10px;flex-wrap:wrap}.k div{flex:1;min-width:120px;border:1px solid #e4dfd2;border-radius:10px;padding:10px 12px;background:#faf7f0}.k b{display:block;font-size:24px;color:#0f2a52}.k span{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#6b7686}' +
  'table{width:100%;border-collapse:collapse;font-size:12.5px}th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#6b7686;border-bottom:1.5px solid #cbd5e1;padding:6px 8px}td{padding:6px 8px;border-bottom:1px solid #eef2f7;vertical-align:top}tr{page-break-inside:avoid}' +
  '.bar{height:12px;background:#ece8dc;border-radius:6px;overflow:hidden;display:flex}.bar i{display:block;height:100%}.g{background:#1a8f5a}.y{background:#c9a24a}.ok{color:#1a8f5a;font-weight:700}.bad{color:#c0392b;font-weight:700}.mut{color:#6b7686}.pill{display:inline-block;border-radius:20px;padding:1px 9px;font-size:11.5px;font-weight:700;background:#eef2f8;color:#0f2a52}.pill.ok{background:#e3f5ec;color:#1a8f5a}.pill.gold{background:#fbf1d6;color:#8a6b14}' +
  '.dist{display:flex;align-items:flex-end;gap:6px;height:70px;margin:6px 0 2px}.dist div{flex:1;text-align:center;font-size:11px}.dist i{display:block;background:#0f2a52;border-radius:3px 3px 0 0;margin-bottom:3px}.ft{margin-top:30px;font-size:11px;color:#6b7686;border-top:1px solid #e4dfd2;padding-top:8px}.np{position:fixed;right:16px;top:12px}.np button{background:#c9a24a;color:#1b1500;border:0;border-radius:8px;padding:9px 16px;font-weight:700;cursor:pointer}@media print{.np{display:none}.hd{-webkit-print-color-adjust:exact;print-color-adjust:exact}.k div,.bar i,.dist i,.pill,.g,.y{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2{page-break-after:avoid}}';
function repDoc(title, inner) {
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + RCSS + '</style></head><body><div class="np"><button onclick="window.print()">Print / Save as PDF</button></div>' +
    '<div class="hd"><img src="' + location.origin + '/assets/igi-school-of-gemology-white-logo.svg" alt="IGI" onerror="this.style.display=\'none\'"><div><div class="t">IGI eLearning · Report</div><h1>' + esc(title) + '</h1></div></div><div class="pg">' + inner +
    '<div class="ft">International Gemological Institute · Generated ' + new Date().toLocaleString('en-GB') + '. Scores are each learner’s best result per lesson.</div></div></body></html>';
}
function writeWin(w, html) { w.document.open(); w.document.write(html); w.document.close(); }
function kpi(n, l) { return '<div><b>' + n + '</b><span>' + l + '</span></div>'; }
function lessonCell(p, sections) {
  if (!p) return '<span class="mut">—</span>';
  var best = p.best_total ? PCT(p.best_score, p.best_total) : null;
  if (p.grade === 'pass100') return '<span class="pill gold">100% · Passed</span>';
  if (p.grade === 'pass') return '<span class="pill ok">' + best + '% · Passed</span>';
  if (p.attempts > 0) return '<span class="bad">Best ' + best + '%</span> <span class="mut">(' + p.attempts + ' ' + (p.attempts === 1 ? 'try' : 'tries') + ')</span>';
  if (p.unlocked > sections) return '<span class="mut">Ready for quiz</span>';
  return '<span class="mut">Video ' + p.unlocked + ' of ' + sections + '</span>';
}
function learnerStatus(l, courses) {
  var by = {}; (l.progress || []).forEach(function (p) { by[p.course] = p; });
  if (!(l.progress || []).length) return 'Not started';
  return courses.every(function (k) { return by[k.course] && by[k.course].grade; }) ? 'Completed' : 'In progress';
}
function cohortReportHTML(d, internal) {
  var c = d.cohort, co = d.courses, L = d.learners, st = L.map(function (l) { return learnerStatus(l, co); });
  var n = L.length, done = st.filter(function (x) { return x === 'Completed'; }).length, prog = st.filter(function (x) { return x === 'In progress'; }).length, none = n - done - prog;
  var allBest = []; L.forEach(function (l) { (l.progress || []).forEach(function (p) { if (p.best_total) allBest.push(PCT(p.best_score, p.best_total)); }); });
  var avg = allBest.length ? Math.round(allBest.reduce(function (a, b) { return a + b; }, 0) / allBest.length) : null;
  var h = '<div class="meta"><b>' + esc(c.client) + '</b> · ' + esc(c.name) + ' · ' + esc(c.market) + (c.starts_on ? ' · ' + DT(c.starts_on) + ' to ' + (c.ends_on ? DT(c.ends_on) : 'open') : '') + ' · pass mark ' + c.pass_pct + '%</div>';
  h += '<div class="k">' + kpi(n, 'Enrolled') + kpi(n - none, 'Started') + kpi(done, 'Completed all lessons') + kpi(PCT(done, n) + '%', 'Completion rate') + kpi(avg == null ? '—' : avg + '%', 'Average best score') + '</div>';
  h += '<div class="bar" style="margin-top:12px"><i class="g" style="width:' + PCT(done, n) + '%"></i><i class="y" style="width:' + PCT(prog, n) + '%"></i></div><div class="mut" style="font-size:12px;margin-top:3px">' + done + ' completed · ' + prog + ' in progress · ' + none + ' not started</div>';
  h += '<h2>Results by lesson</h2><table><tr><th>Lesson</th><th>Started</th><th>Passed</th><th>With 100%</th><th>Average best score</th><th>Average quiz tries</th></tr>' +
    co.map(function (k) { return '<tr><td><b>' + esc(k.title) + '</b></td><td>' + k.started + ' of ' + k.enrolled + '</td><td>' + k.passed + ' (' + PCT(k.passed, k.enrolled) + '%)</td><td>' + k.pass100 + '</td><td>' + (k.avg_pct == null ? '—' : k.avg_pct + '%') + '</td><td>' + (k.avg_attempts == null ? '—' : k.avg_attempts) + '</td></tr>'; }).join('') + '</table>';
  var labels = ['<50', '50–69', '70–79', '80–89', '90–99', '100'];
  co.forEach(function (k) {
    if (!k.dist || !k.dist.reduce(function (a, b) { return a + b; }, 0)) return;
    var mx = Math.max.apply(null, k.dist);
    h += '<div style="margin-top:14px;page-break-inside:avoid"><b style="font-size:13px">' + esc(k.title) + ': spread of best quiz scores (%)</b><div class="dist">' + k.dist.map(function (v) { return '<div><i style="height:' + Math.round(54 * v / mx) + 'px"></i>' + v + '</div>'; }).join('') + '</div><div class="dist" style="height:auto;margin:0">' + labels.map(function (x) { return '<div class="mut">' + x + '</div>'; }).join('') + '</div></div>';
  });
  h += '<h2>Learners</h2><table><tr><th>Name</th><th>Email / ID</th><th>Status</th>' + co.map(function (k) { return '<th>' + esc(k.course) + '</th>'; }).join('') + '</tr>' +
    L.map(function (l, i) {
      var by = {}; (l.progress || []).forEach(function (p) { by[p.course] = p; });
      return '<tr><td><b>' + esc(l.name) + '</b></td><td>' + esc(l.email) + (l.emp_id ? '<br><span class="mut">' + esc(l.emp_id) + '</span>' : '') + '</td><td>' + st[i] + '</td>' + co.map(function (k) { return '<td>' + lessonCell(by[k.course], k.sections) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</table>';
  if (internal) {
    var fu = L.filter(function (l, i) { return st[i] !== 'Completed'; });
    h += '<h2>Needs follow-up (internal)</h2>' + (fu.length ? '<table><tr><th>Name</th><th>Status</th><th>Last seen</th></tr>' + fu.map(function (l) { return '<tr><td>' + esc(l.name) + '</td><td>' + learnerStatus(l, co) + '</td><td>' + (l.last_seen ? DT(l.last_seen) : 'Never signed in') + '</td></tr>'; }).join('') + '</table>' : '<div class="mut">Everyone has completed.</div>');
    h += '<h2>Questions answered wrongly most often (internal)</h2>' + (d.hard.length ? '<table><tr><th>Lesson</th><th>Where</th><th>Question</th><th>Wrong</th></tr>' + d.hard.map(function (q) { return '<tr><td>' + esc(q.course) + '</td><td>' + (q.kind === 'cfu' ? 'CFU after video ' + q.sec : 'Quiz') + '</td><td>' + esc(q.question) + '</td><td class="bad">' + q.wrong_pct + '% of ' + q.answers + '</td></tr>'; }).join('') + '</table>' : '<div class="mut">Not enough answers yet.</div>');
  }
  return repDoc((internal ? 'Cohort report (internal): ' : 'Cohort report: ') + c.name, h);
}
function creport(id, internal) {
  var w = window.open('', '_blank'); if (!w) return toast('Please allow pop-ups for this site to open the report', 'error');
  w.document.write('<p style="font-family:sans-serif;padding:20px">Preparing report…</p>');
  call('el_cohort_report', { p_cohort: id || (S.cur && S.cur.id) }, function (e, d) {
    if (!d || d.status !== 'ok') { w.close(); return toast('Could not build the report', 'error'); }
    writeWin(w, cohortReportHTML(d, !!internal));
  });
}
function learnerReportHTML(d) {
  var p = d.person, c = d.cohort, cs = d.courses, passed = cs.filter(function (k) { return k.grade; }).length;
  var h = '<div class="meta"><b>' + esc(p.name) + '</b> · ' + esc(p.email) + (p.emp_id ? ' · ID ' + esc(p.emp_id) : '') + '<br>' + esc(c.client) + ' · ' + esc(c.name) + ' · ' + esc(c.market) + '<br>Added ' + DT(p.added) + ' · Last seen ' + (p.last_seen ? DT(p.last_seen) : 'never') + (p.status !== 'Active' ? ' · <b>access paused</b>' : '') + '</div>';
  h += '<div class="k">' + kpi(passed + ' of ' + cs.length, 'Lessons passed') + kpi(cs.filter(function (k) { return k.grade === 'pass100'; }).length, 'Passed with 100%') + kpi(cs.reduce(function (a, k) { return a + k.attempts; }, 0), 'Quiz attempts') + '</div>';
  cs.forEach(function (k) {
    var pr = { unlocked: k.unlocked, attempts: k.attempts, best_score: k.best_score, best_total: k.best_total, grade: k.grade };
    h += '<h2>' + esc(k.title) + ' &nbsp; ' + (k.started || k.attempts ? lessonCell(pr, k.sections) : '<span class="mut">Not started</span>') + '</h2>';
    h += '<table><tr><th>Video</th>' + k.cfu.map(function (c2) { return '<th style="text-align:center">' + c2.sec + '</th>'; }).join('') + '</tr><tr><td>Check for Understanding</td>' +
      k.cfu.map(function (c2) { return '<td style="text-align:center">' + (c2.cleared ? (c2.wrong ? '<span class="ok">✓</span><br><span class="mut">' + (c2.wrong + 1) + ' tries</span>' : '<span class="ok">✓</span><br><span class="mut">1st try</span>') : (c2.tries ? '<span class="bad">' + c2.tries + ' tries</span>' : '<span class="mut">—</span>')) + '</td>'; }).join('') + '</tr></table>';
    if (k.quiz.length) h += '<table style="margin-top:8px"><tr><th>Quiz attempt</th><th>Date</th><th>Score</th><th>Result</th></tr>' + k.quiz.map(function (q, i) { var pc = PCT(q.score, q.total); return '<tr><td>' + (i + 1) + '</td><td>' + DT(q.at) + '</td><td>' + q.score + ' / ' + q.total + ' (' + pc + '%)</td><td>' + (q.passed ? '<span class="ok">' + (pc >= 100 ? 'Passed with 100%' : 'Passed') + '</span>' : '<span class="bad">Below pass mark</span>') + '</td></tr>'; }).join('') + '</table>';
    if (k.passed_at) h += '<div class="mut" style="margin-top:6px">Passed on ' + DT(k.passed_at) + '</div>';
  });
  return repDoc('Learner report: ' + p.name, h);
}
function lreport(id) {
  var w = window.open('', '_blank'); if (!w) return toast('Please allow pop-ups for this site to open the report', 'error');
  w.document.write('<p style="font-family:sans-serif;padding:20px">Preparing report…</p>');
  call('el_learner_report', { p_id: id }, function (e, d) {
    if (!d || d.status !== 'ok') { w.close(); return toast('Could not build the report', 'error'); }
    writeWin(w, learnerReportHTML(d));
  });
}
function dashFor(v) { drawDash(v); }

function guide() {
  var url = location.origin + '/el.html';
  var H = 'font-size:15px;margin:18px 0 6px;color:#0d1b2e', P = 'font-size:13.5px;line-height:1.6;margin:4px 0;color:#1e293b', L = 'font-size:13.5px;line-height:1.7;margin:4px 0 4px 18px;padding:0;color:#1e293b';
  var msg = 'Hello,\n\nYou have been enrolled in the IGI eLearning programme.\n\n1. Open ' + url + '\n2. Choose your cohort: <COHORT NAME>\n3. Enter your work email and this password: <COMMON PASSWORD>\n4. Create your own password when asked. Use it from then on.\n\nWatch each short video, answer the one question after it, then take the lesson quiz. You can stop and come back any time; your progress is saved.\n\nThank you.';
  window.IGIEL_msg = msg;
  S.mount.innerHTML = '<div style="max-width:820px">' +
    '<h3 style="margin:0 0 4px">International eLearning: guide for co-admins</h3><div class="sub" style="margin:0 0 6px">Everything you need to run a corporate or overseas batch. This area is separate from India batches, students and revenue.</div>' +
    '<h4 style="' + H + '">1. What learners go through</h4><ul style="' + L + '"><li>They sign in, then watch <b>5 short videos</b> per lesson.</li><li>After each video they answer <b>one Check for Understanding (CFU)</b> question. A wrong answer sends them back to the same video, as many times as it takes. A right answer moves them on.</li><li>After video 5 they take the <b>lesson quiz</b>: 12 questions. Below the pass mark (default 80%) they try again, with no waiting. At or above it they pass; 100% is recorded as a pass with 100%.</li></ul>' +
    '<h4 style="' + H + '">2. Create a cohort</h4><ol style="' + L + '"><li>Open <b>Cohorts &amp; people</b> and press <b>+ New cohort</b>.</li><li><b>Cohort name</b>: use a neutral name such as <i>Batch A – Jan 2027</i>. It appears in the sign-in dropdown that anyone can see, so do not put the client name in it.</li><li>Fill in the client, market (never India), language, opening and closing dates (optional), pass mark and the lessons.</li><li>Set the <b>Common password</b> (at least 6 characters). Learners use it once, for their first sign-in.</li><li>Leave <b>Show in the sign-in list</b> ticked, or untick it to hide the cohort. A hidden cohort uses its own direct link, shown on the cohort screen.</li><li>Press <b>Save cohort</b>.</li></ol>' +
    '<h4 style="' + H + '">3. Add people</h4><ul style="' + L + '"><li><b>Many people:</b> open the cohort, press <b>Download the blank CSV template</b>, fill in Name, Email and Employee ID (email is required, as it is the sign-in), then upload it or paste the rows. Any number of people; duplicates are skipped.</li><li><b>One person:</b> use <b>Add one person</b> on the same screen.</li></ul>' +
    '<h4 style="' + H + '">Giving access to one individual student</h4><div style="' + P + '">A single student, not part of a company batch, still needs a cohort to sit in. The simplest way:</div><ol style="' + L + '"><li>Create one standing cohort for individuals, once. Name it something neutral such as <i>Individual learners</i>, set the client to <i>Individual</i>, choose their market, tick the lessons they should get, and set a common password.</li><li>For each new student, open that cohort and use <b>Add one person</b>: full name, the email they will sign in with, and an employee or student ID if there is one.</li><li>Send them the message in step 4 (cohort name and common password). They create their own password on first sign-in.</li></ol><div style="' + P + '">If different students need different lessons, or different pass marks, make a separate cohort for each group. To stop a student’s access later, use <b>Pause access</b> on their row.</div>' +
    '<h4 style="' + H + '">4. Tell people how to sign in</h4><div style="' + P + '">Everyone uses the same page: <b>' + esc(url) + '</b>. Copy this message, fill in the cohort name and common password, and send it.</div>' +
    '<textarea readonly rows="11" style="width:100%;margin:8px 0;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:13px/1.5 inherit;font-family:inherit">' + esc(msg) + '</textarea><button style="' + BTN2 + '" onclick="navigator.clipboard.writeText(window.IGIEL_msg);IGIEL.flash(\'Message copied\')">Copy message</button>' +
    '<h4 style="' + H + '">5. Follow progress, dashboard and reports</h4><ul style="' + L + '"><li><b>Dashboard</b> (the first button) shows every cohort at a glance: who has started and finished, average scores, where learners drop off in each lesson, the questions answered wrongly most often, and people who have gone quiet. Use the drop-down to look at one cohort.</li><li><b>Find a person</b> (top of the Dashboard) searches all cohorts by name, email or ID.</li><li><b>Cohort report:</b> press <b>Report</b> beside a cohort on the Dashboard, or <b>Client report</b> / <b>Internal report</b> inside a cohort. It opens a clean page; press <b>Print / Save as PDF</b>. The <i>Client report</i> has results only, so it is safe to send to the client. The <i>Internal report</i> adds follow-up names and the hard questions.</li><li><b>Individual report:</b> press <b>Report</b> on a person’s row. It shows each lesson, how many tries every CFU took, and every quiz attempt with date and score.</li><li><b>Download results (CSV)</b> gives one row per person for the whole cohort.</li></ul>' +
    '<h4 style="' + H + '">6. Looking after one person (the “More…” menu)</h4><ul style="' + L + '"><li><b>Reset their password:</b> they forgot it. They sign in again with the cohort’s common password and create a new one.</li><li><b>Unlock sign-in:</b> they were locked out (5 wrong tries lock the account for 15 minutes).</li><li><b>Pause access / Restore access:</b> switch a person off or on without losing progress.</li><li><b>New link:</b> creates a personal link as a backup way in, and copies it.</li><li><b>Reset progress</b> starts them again from the beginning. <b>Remove</b> deletes them and their progress.</li></ul>' +
    '<h4 style="' + H + '">7. Change the common password or close a cohort</h4><div style="' + P + '">Open the cohort, press <b>Edit</b>, type a new common password (leave it blank to keep the old one) or change the status to Closed. People who already created their own password are not affected by a new common password.</div>' +
    '<h4 style="' + H + '">8. Check the content</h4><div style="' + P + '"><b>Review content</b> lets you watch every video, read every CFU and quiz question with its correct answer, walk through the course as a learner, and confirm each lesson. Nothing there is recorded against any learner.</div>' +
    '<h4 style="' + H + '">9. Co-admins</h4><div style="' + P + '"><b>Co-admins</b> lets you add other people who can run cohorts, and remove them.</div>' +
    '<h4 style="' + H + '">10. If something goes wrong</h4><ul style="' + L + '"><li><b>“These details did not match”:</b> check the cohort, the email (it must be on the roster) and the password. After a reset, they use the common password again.</li><li><b>Cohort missing from the dropdown:</b> it needs a common password, must be Active and shown in the sign-in list, and today must be inside its opening and closing dates.</li><li><b>A video is “not available yet”:</b> that lesson’s videos are still being added.</li><li><b>Wrong answer in the content:</b> tell Sunil which lesson and which question.</li></ul>' +
    '</div>';
}
function flash(m) { toast(m); }
function template() {
  var csv = 'Name,Email,Employee ID\n';
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'elearning-cohort-roster-template.csv'; a.click();
}
function addOne() {
  var v = function (id) { return (document.getElementById(id).value || '').trim(); };
  if (!v('el-one-n')) return toast('Please enter the name', 'error');
  if (!v('el-one-e')) return toast('Please enter the email, as they sign in with it', 'error');
  call('el_roster_add', { p_cohort: S.cur.id, p_rows: [{ name: v('el-one-n'), email: v('el-one-e'), emp_id: v('el-one-i') }] }, function (e, d) {
    if (e || !d || d.status !== 'ok') return toast('Could not add: ' + ((d && d.reason) || e), 'error');
    S.flash = d.added ? v('el-one-n') + ' added.' : 'Not added: this email or employee ID is already in the cohort.'; S.page = 0; drawCohort();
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
function exportResults() {
  var all = [], off = 0, cs = S.cur.courses || [];
  (function next() {
    call('el_learners_page', { p_cohort: S.cur.id, p_limit: 500, p_offset: off, p_q: '' }, function (e, d) {
      if (!d || d.status !== 'ok') return toast('Could not build the file', 'error');
      all = all.concat(d.rows); off += 500;
      if (off < d.total) return next();
      var q = function (x) { return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; };
      var head = ['Name', 'Email', 'Employee ID', 'Access', 'Last seen'];
      cs.forEach(function (k) { head.push(k + ' status', k + ' quiz attempts', k + ' best score', k + ' best out of'); });
      var lines = all.map(function (r) {
        var row = [r.name, r.email, r.emp_id, r.status, r.last_seen ? new Date(r.last_seen).toISOString().slice(0, 16).replace('T', ' ') : ''];
        cs.forEach(function (k) {
          var p = (r.progress || []).filter(function (x) { return x.course === k; })[0];
          var st = !p ? 'Not started' : p.grade === 'pass100' ? 'Passed 100%' : p.grade === 'pass' ? 'Passed' : p.unlocked > 5 ? 'Ready for quiz' : 'In progress (section ' + p.unlocked + ')';
          row.push(st, p ? p.attempts : 0, p && p.best_score != null ? p.best_score : '', p && p.best_total != null ? p.best_total : '');
        });
        return row.map(q).join(',');
      });
      var csv = head.map(q).join(',') + '\n' + lines.join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'elearning-results-' + S.cur.client.replace(/\W+/g, '-') + '-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
    });
  })();
}
function act(sel, id) {
  var a = sel.value; sel.value = ''; if (!a) return;
  if (a === 'delete' && !confirm('Remove this person and their progress?')) return;
  if (a === 'reset' && !confirm('Reset all progress for this person?')) return;
  call('el_learner_set', { p_id: id, p_action: a, p_course: null }, function (e, d) {
    if (!d || d.status !== 'ok') return toast('Could not do that', 'error');
    if (a === 'newtoken') { try { navigator.clipboard.writeText(link(d.token)); } catch (x) {} toast('New link created and copied. The old link no longer works.'); } else toast(a === 'resetpw' ? 'Password reset. They sign in with the cohort password and create a new one.' : 'Done');
    rows();
  });
}

/* ---- Review content: every video and every question with its correct answer; sign-off per lesson ---- */
function review() {
  call('el_review_outline', {}, function (e, d) {
    if (!d || d.status !== 'ok') { S.mount.innerHTML = '<div class="sub">Could not load.</div>'; return; }
    S.rev = d.courses;
    var h = '<div class="sub" style="margin:0 0 10px">Watch every section video, read every question with its correct answer, then sign off each lesson. Nothing here is recorded against any learner.</div>' +
      '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin-bottom:14px;background:#f8fafc"><b>Walk through as a learner</b><div class="sub" style="margin:4px 0 8px">Opens the real learner page in a new tab, in a hidden staff cohort that never mixes with a client.</div>' +
      '<button style="' + BTN + '" onclick="IGIEL.preview(true)">Open every section and quiz</button> <button style="' + BTN2 + '" onclick="IGIEL.preview(false)">Start fresh, CFU by CFU</button></div>';
    d.courses.forEach(function (c, ci) {
      var rv = c.review, filmBy = {}; c.films.forEach(function (f) { filmBy[f.sec] = f; });
      var badge = rv ? (rv.status === 'confirmed' ? '<span style="background:#e3f5ec;color:#1a8f5a;border-radius:20px;padding:2px 10px;font-size:12px;font-weight:700">Confirmed by ' + esc(rv.by) + ' · ' + new Date(rv.at).toLocaleDateString('en-GB') + '</span>' : '<span style="background:#fdeeec;color:#c0392b;border-radius:20px;padding:2px 10px;font-size:12px;font-weight:700">Needs changes · ' + esc(rv.by) + '</span>') : '<span style="color:#94a3b8;font-size:12px">Not reviewed yet</span>';
      h += '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:15px">' + esc(c.code) + ' · ' + esc(c.title) + '</b>' + badge + '</div>';
      h += '<div style="margin:10px 0;display:flex;gap:8px;flex-wrap:wrap">';
      for (var n = 1; n <= c.sections; n++) {
        var f = filmBy[n];
        h += f ? '<button style="' + BTN2 + '" onclick="IGIEL.watch(\'' + c.code + '\',' + n + ')">▶ Section ' + n + ' · ' + esc(f.title) + ' (' + Math.floor(f.duration_s / 60) + ':' + ('0' + (f.duration_s % 60)).slice(-2) + ')</button>' : '<span style="color:#94a3b8;font-size:12.5px;padding:8px 4px">Section ' + n + ': no video yet</span>';
      }
      h += '</div>';
      var qb = function (q, tag) {
        return '<div style="margin:10px 0 0;font-size:13px"><span style="color:#64748b">' + tag + (q.active ? '' : ' · INACTIVE (not shown to learners)') + '</span><br><b>' + esc(q.question) + '</b>' +
          q.options.map(function (o, i) { return '<div style="padding:2px 0 2px 14px;' + (i === q.correct ? 'color:#1a8f5a;font-weight:700' : '') + '">' + (i === q.correct ? '✓ ' : '○ ') + esc(o) + '</div>'; }).join('') + '</div>';
      };
      var cf = c.questions.filter(function (q) { return q.kind === 'cfu'; }), qz = c.questions.filter(function (q) { return q.kind !== 'cfu'; });
      h += '<details><summary style="cursor:pointer;font-weight:600;font-size:13px">Check for Understanding, one after each video (' + cf.length + ')</summary>' + cf.map(function (q) { return qb(q, 'After video ' + q.sec); }).join('') + '</details>';
      h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:600;font-size:13px">Lesson quiz, end of lesson (' + qz.length + ')</summary>' + qz.map(function (q) { return qb(q, 'Quiz Q' + q.qno); }).join('') + '</details>';
      h += '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="elr-note-' + ci + '" placeholder="Note (optional)" value="' + esc(rv ? rv.note : '') + '" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;min-width:240px;flex:1">' +
        '<button style="' + BTN + '" onclick="IGIEL.signoff(\'' + c.code + '\',\'confirmed\',' + ci + ')">✓ Confirm lesson</button><button style="' + BTN2 + '" onclick="IGIEL.signoff(\'' + c.code + '\',\'changes\',' + ci + ')">Needs changes</button></div></div>';
    });
    S.mount.innerHTML = h;
  });
}
function signoff(code, status, ci) {
  var note = (document.getElementById('elr-note-' + ci) || {}).value || '';
  if (status === 'changes' && !note.trim()) return toast('Please add a note saying what needs changing', 'error');
  call('el_review_set', { p_course: code, p_status: status, p_note: note }, function (e, d) { if (d && d.status === 'ok') { toast('Saved'); review(); } else toast('Could not save', 'error'); });
}
function preview(unlock) {
  var w = window.open('', '_blank');
  call('el_preview_link', { p_unlock: !!unlock }, function (e, d) {
    if (!d || d.status !== 'ok') { if (w) w.close(); return toast('Could not open the preview', 'error'); }
    var u = link(d.token); if (w) w.location = u; else prompt('Open this link', u);
  });
}
function watch(course, sec) {
  var tok = window.IGIGetAuthToken ? IGIGetAuthToken() : null;
  var ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;background:rgba(8,16,32,.88);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:900px;width:100%;padding:14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b id="elw-t">Loading…</b><button style="' + BTN + '" id="elw-x">Close</button></div><video id="elw-v" controls playsinline style="width:100%;max-height:70vh;background:#000;border-radius:10px"></video></div>';
  document.body.appendChild(ov); var h = null;
  function close() { try { if (h) h.destroy(); } catch (x) {} ov.remove(); }
  ov.querySelector('#elw-x').onclick = close;
  fetch('/api/push/el-film-review', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Portal-Session': tok || '' }, body: JSON.stringify({ course: course, sec: sec }) })
    .then(function (r) { return r.json(); }).then(function (g) {
      if (g.status !== 'ok') { ov.querySelector('#elw-t').textContent = g.reason || 'Not available'; return; }
      ov.querySelector('#elw-t').textContent = course + ' · Section ' + sec + ' · ' + (g.film.title || '');
      var b64 = function (x) { var s2 = atob(x), a = new Uint8Array(s2.length); for (var i = 0; i < s2.length; i++) a[i] = s2.charCodeAt(i); return a; };
      var blob = function (t) { return URL.createObjectURL(new Blob([t], { type: 'application/vnd.apple.mpegurl' })); };
      var keyUrl = URL.createObjectURL(new Blob([b64(g.key)])), m = '#EXTM3U\n#EXT-X-VERSION:6\n';
      g.variants.forEach(function (x) {
        var n = 0, pl = x.playlist.split('\n').map(function (ln) {
          if (/^key:\/\//.test(ln)) return ln;
          if (ln.indexOf('URI="key://') >= 0) return ln.replace(/URI="key:\/\/[^"]*"/, 'URI="' + keyUrl + '"');
          if (ln && ln.charAt(0) !== '#') return x.segs[n++] || ln; return ln; }).join('\n');
        m += '#EXT-X-STREAM-INF:BANDWIDTH=' + x.bw + ',RESOLUTION=' + x.res + (x.codecs ? ',CODECS="' + x.codecs + '"' : '') + '\n' + blob(pl) + '\n';
      });
      var v = ov.querySelector('#elw-v'), master = blob(m);
      if (window.Hls && Hls.isSupported()) { h = new Hls(); h.loadSource(master); h.attachMedia(v); } else v.src = master;
    }).catch(function () { ov.querySelector('#elw-t').textContent = 'Could not load the video'; });
}

/* ---- Co-admins ---- */
function staff() {
  call('el_staff_list', {}, function (e, d) {
    if (!d || d.status !== 'ok') { S.mount.innerHTML = '<div class="sub">Could not load.</div>'; return; }
    var h = '<div class="sub" style="margin:0 0 10px">Co-admins can do everything in this tab: cohorts, people, review and add or remove other co-admins. Admins always have access.</div><table style="width:100%;border-collapse:collapse"><tr><th style="' + TH + '">Name</th><th style="' + TH + '">Added by</th><th style="' + TH + '"></th></tr>';
    d.rows.forEach(function (r) { h += '<tr><td style="' + TD + '"><b>' + esc(r.name) + '</b></td><td style="' + TD + '">' + esc(r.added_by || '') + '</td><td style="' + TD + '"><button style="' + BTN2 + '" onclick="IGIEL.rmStaff(\'' + esc(r.name).replace(/'/g, "\\'") + '\')">Remove</button></td></tr>'; });
    if (!d.rows.length) h += '<tr><td colspan="3" style="' + TD + ';color:#64748b">No co-admins yet.</td></tr>';
    h += '</table><div style="margin-top:14px"><b>Add a co-admin</b><br><select id="el-cand" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;min-width:260px"><option value="">Choose a team member…</option>' +
      d.candidates.map(function (c) { return '<option value="' + esc(c.name) + '">' + esc(c.name) + ' (' + esc(c.role) + ')</option>'; }).join('') + '</select> <button style="' + BTN + '" onclick="IGIEL.addStaff()">Add</button></div>';
    S.mount.innerHTML = h;
  });
}
function addStaff() { var v = document.getElementById('el-cand').value; if (!v) return; call('el_staff_add', { p_name: v }, function (e, d) { if (d && d.status === 'ok') { toast(v + ' is now a co-admin'); staff(); } else toast('Could not add', 'error'); }); }
function rmStaff(n) { if (!confirm('Remove ' + n + ' as co-admin?')) return; call('el_staff_remove', { p_name: n }, function (e, d) { if (d && d.status === 'ok') { toast('Removed'); staff(); } else toast('Could not remove', 'error'); }); }

window.IGIEL = {
  tab: showTab, review: review, signoff: signoff, preview: preview, watch: watch, addStaff: addStaff, rmStaff: rmStaff,
  mount: mount, form: form, save: save, open: open, back: function () { list(); },
  addRoster: addRoster, template: template, creport: creport, lreport: lreport, find: find, openId: openId, dashFor: dashFor, flash: flash, addOne: addOne, exportLinks: exportLinks, exportResults: exportResults, act: act,
  search: function () { S.q = document.getElementById('el-q').value.trim(); S.page = 0; rows(); },
  go: function (n) { S.page = Math.max(0, S.page + n); rows(); },
  copy: function (b) { var u = link(b.getAttribute('data-t')); try { navigator.clipboard.writeText(u); toast('Link copied'); } catch (x) { prompt('Copy this link', u); } }
};
})();
