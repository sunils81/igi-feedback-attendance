/* Instructor Scheduler — admin tab (2026-12-04, per Sunil). Replaces the Instructor_Schedule Excel.
   Layout follows the sheet: one row per date, two columns per instructor (First Half | Second Half).
   Two sources, merged per cell:
     • live batches from the portal (`batches`, instructor + co-instructor), Mon–Fri only — these win;
     • sched_entries: the imported sheet plus anything added here (classes, leave, events, training, travel).
   A planned class under a live batch in the same slot is hidden (the portal is the truth); leave/events
   under a live batch, or two live batches in one slot, show as clashes.
   Needs shared.js (gasGet schedGet/schedSave/schedDelete/schedInstructorSave) and SheetJS for export.
   Usage: IGISched.mount('sched-admin-mount', { me: 'Admin' }). */
(function () {
var S = { month: null, weekends: false, only: null, data: null, cells: null, me: '' };
var KINDS = ['Class', 'Leave', 'Event', 'Training', 'Travel', 'Other'];
var KC = { Live: ['#0d1b2e', '#fff'], Co: ['#fff', '#0d1b2e'], Class: ['#dbeafe', '#1e3a8a'], Leave: ['#fee2e2', '#991b1b'], Event: ['#fef3c7', '#92400e'], Training: ['#dcfce7', '#166534'], Travel: ['#ede9fe', '#5b21b6'], Other: ['#f1f5f9', '#334155'] };
var SLOT = { 'First Half': 'AM', 'Second Half': 'PM', 'Full Day': 'FULL' };
var BTN = 'background:#0d1b2e;color:#fff;border:0;border-radius:8px;padding:7px 12px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit';
var BTN2 = 'background:#fff;color:#0d1b2e;border:1px solid #cbd5e1;border-radius:8px;padding:7px 12px;font-weight:600;font-size:12.5px;cursor:pointer;font-family:inherit';
var INP = 'padding:7px 8px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;font-family:inherit;width:100%;box-sizing:border-box';
var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function toast(m, t) { if (window.showToast) showToast(m, t); else alert(m); }
function call(action, args, cb) { var p = { action: action }; for (var k in args) p[k] = args[k]; gasGet(p, function (e, d) { cb(e || (d && d.status !== 'ok' ? new Error((d && d.reason) || 'failed') : null), d); }); }
function iso(d) { return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
function D(s) { return new Date(s + 'T00:00:00Z'); }
function addDays(s, n) { var d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
function dow(s) { return D(s).getUTCDay(); }
function todayIST() { return iso(new Date(Date.now() + 330 * 60000)); }
function monthStart(s) { return s.slice(0, 8) + '01'; }
function monthEnd(s) { var d = D(monthStart(s)); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return iso(d); }
function monthLabel(s) { return D(s).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }
function fmt(s) { return D(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }); }
function canEdit() { return !!S.editable; }

function mount(id, opts) {
  S.root = document.getElementById(id); if (!S.root) return;
  opts = opts || {}; S.me = opts.me || ''; S.editable = opts.canEdit !== false;
  if (!S.month) S.month = monthStart(todayIST());
  try { S.weekends = localStorage.getItem('igi_sched_we') === '1'; } catch (e) {}
  S.root.innerHTML = '<div id="sc-bar"></div><div id="sc-sum" style="margin:10px 0"></div><div id="sc-grid" style="overflow:auto;max-height:72vh;border:1px solid #e2e8f0;border-radius:12px;background:#fff"></div><div id="sc-modal"></div>';
  load();
}

function load() {
  var from = monthStart(S.month), to = monthEnd(S.month);
  document.getElementById('sc-grid').innerHTML = '<div class="sub" style="padding:16px">Loading schedule…</div>';
  call('schedGet', { from: from, to: to }, function (e, d) {
    if (e) { document.getElementById('sc-grid').innerHTML = '<div class="sub" style="padding:16px">Could not load the schedule: ' + esc(e.message) + '</div>'; return; }
    S.data = d; S.from = from; S.to = to; build(); draw();
  });
}

/* Merge both sources into cells[instructor][day] = { AM:[], PM:[], FULL:[] } */
function build() {
  var d = S.data, cells = {}, byFull = {};
  d.instructors.forEach(function (i) { cells[i.name] = {}; if (i.full_name) byFull[i.full_name.trim().toLowerCase()] = i.name; });
  function cell(n, day) { var c = cells[n][day]; if (!c) c = cells[n][day] = { AM: [], PM: [], FULL: [] }; return c; }
  d.batches.forEach(function (b) {
    var slot = SLOT[b.batch_slot] || 'FULL';
    var people = [[b.instructor, b.start_date, b.end_date || addDays(b.start_date, 41), 'Instructor']];
    if (b.co_instructor && b.co_instructor !== b.instructor) people.push([b.co_instructor, b.co_instructor_from || b.start_date, b.co_instructor_until || b.end_date || addDays(b.start_date, 41), 'Co-instructor' + (b.co_instructor_mode ? ' (' + b.co_instructor_mode + ')' : '')]);
    people.forEach(function (p) {
      var n = p[0] && byFull[String(p[0]).trim().toLowerCase()]; if (!n) return;
      var a = p[1] > S.from ? p[1] : S.from, z = p[2] < S.to ? p[2] : S.to;
      for (var day = a; day <= z; day = addDays(day, 1)) {
        var w = dow(day); if (w === 0 || w === 6) continue;   // batches run Mon–Fri
        cell(n, day)[slot].push({ live: true, co: p[3] !== 'Instructor', kind: 'Live', label: b.batch_code, slot: slot, role: p[3], course: b.course, centre: b.centre, start: b.start_date, end: b.end_date });
      }
    });
  });
  d.entries.forEach(function (e) {
    if (!cells[e.instructor]) return;
    var c = cell(e.instructor, e.day);
    var liveOnly = function (arr) { return arr.some(function (x) { return x.live && !x.co; }); };
    var covered = e.slot === 'FULL' ? (liveOnly(c.AM) || liveOnly(c.PM) || liveOnly(c.FULL)) : (liveOnly(c[e.slot]) || liveOnly(c.FULL));
    if (e.kind === 'Class' && covered) { e.hidden = true; return; }   // portal batch wins over the planned class
    c[e.slot].push(e);
  });
  S.cells = cells;
}

function days() {
  var out = [];
  for (var day = S.from; day <= S.to; day = addDays(day, 1)) { var w = dow(day); if (S.weekends || (w !== 0 && w !== 6) || hasAny(day)) out.push(day); }
  return out;
}
function hasAny(day) { for (var n in S.cells) { var c = S.cells[n][day]; if (c && (c.AM.length || c.PM.length || c.FULL.length)) return true; } return false; }
function shown() { return S.data.instructors.filter(function (i) { return i.is_active && (!S.only || S.only === i.name); }); }

function chip(x, clash) {
  var k = KC[x.kind] || KC.Other;
  var t = x.live ? (x.label + ' · ' + x.course + ' · ' + x.centre + ' · ' + x.role + ' · ' + fmt(x.start) + (x.end ? '–' + fmt(x.end) : '')) : (x.kind + ': ' + x.label + (x.note ? ' — ' + x.note : '') + (x.source === 'excel' ? ' (from the Excel sheet)' : x.created_by ? ' · added by ' + x.created_by : ''));
  if (x.co) k = ['#fff', '#0d1b2e'];
  return '<div title="' + esc(t) + '" style="' + (x.co ? 'border:1.5px dashed #0d1b2e;' : '') + 'background:' + k[0] + ';color:' + k[1] + ';border-radius:6px;padding:2px 6px;margin:1px 0;font-size:11.5px;font-weight:' + (x.live ? 700 : 600) + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (clash ? 'outline:2px solid #dc2626;outline-offset:-1px;' : '') + '">' + (x.live ? (x.co ? '○ co · ' : '● ') : '') + esc(x.label) + '</div>';
}
function clashOf(items) { return items.filter(function (x) { return !x.co; }).length > 1; }   // co-instructor support alone is not a clash

function drawBar() {
  var ins = S.data.instructors;
  var h = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<button style="' + BTN2 + '" onclick="IGISched.shift(-1)">◀</button><b style="min-width:140px;text-align:center;font-size:15px">' + esc(monthLabel(S.month)) + '</b><button style="' + BTN2 + '" onclick="IGISched.shift(1)">▶</button>' +
    '<button style="' + BTN2 + '" onclick="IGISched.today()">This month</button>' +
    '<select style="' + INP + ';width:auto" onchange="IGISched.only(this.value)"><option value="">All instructors</option>' + ins.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (S.only === i.name ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('') + '</select>' +
    '<label style="font-size:13px;display:flex;align-items:center;gap:5px"><input type="checkbox"' + (S.weekends ? ' checked' : '') + ' onchange="IGISched.we(this.checked)"> Show Sat/Sun</label>' +
    '<span style="flex:1"></span>' +
    (canEdit() ? '<button style="' + BTN + '" onclick="IGISched.assign()">+ Assign</button>' : '') +
    '<button style="' + BTN2 + '" onclick="IGISched.free()">🔍 Find a free instructor</button>' +
    '<button style="' + BTN2 + '" onclick="IGISched.exportX()">⬇ Excel</button>' +
    (canEdit() ? '<button style="' + BTN2 + '" onclick="IGISched.people()">👥 Instructors</button>' : '') + '</div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:11.5px;color:#475569">' +
    [['Live', '● Portal batch'], ['Co', '○ Co-instructor'], ['Class', 'Planned class'], ['Leave', 'Leave'], ['Event', 'Event'], ['Training', 'Training'], ['Travel', 'Travel']].map(function (x) { return '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + KC[x[0]][0] + ';border:1px solid #cbd5e1;vertical-align:-1px"></span> ' + x[1] + '</span>'; }).join('') +
    '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;outline:2px solid #dc2626;vertical-align:-1px"></span> Clash</span><span>Click any cell to add or change.</span></div>';
  document.getElementById('sc-bar').innerHTML = h;
}

function drawSummary() {
  var ds = days().filter(function (d) { var w = dow(d); return w !== 0 && w !== 6; }), rows = [], clashes = 0, idle = [];
  shown().forEach(function (i) {
    var teach = 0, leave = 0, freeSlots = 0;
    ds.forEach(function (d) {
      var c = S.cells[i.name][d] || { AM: [], PM: [], FULL: [] };
      ['AM', 'PM'].forEach(function (s) {
        var it = c[s].concat(c.FULL);
        if (clashOf(c[s].concat(c.FULL))) clashes++;
        if (!it.length) freeSlots++;
        else if (it.some(function (x) { return x.kind === 'Leave'; })) leave++;
        else teach++;
      });
    });
    rows.push([i.name, teach / 2, leave / 2, freeSlots / 2]);
    if (freeSlots >= ds.length) idle.push(i.name);
  });
  var h = '<div style="display:flex;gap:8px;flex-wrap:wrap">' + rows.map(function (r) {
    return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:6px 10px;font-size:12px;background:#f8fafc;cursor:pointer" onclick="IGISched.only(\'' + esc(r[0]) + '\')"><b>' + esc(r[0]) + '</b><br><span style="color:#1e3a8a">' + r[1] + 'd busy</span> · <span style="color:#991b1b">' + r[2] + 'd leave</span> · <span style="color:#166534">' + r[3] + 'd free</span></div>';
  }).join('') + '</div>';
  if (clashes) h += '<div style="margin-top:8px;color:#b91c1c;font-size:13px;font-weight:600">⚠ ' + clashes + ' half-day clash' + (clashes > 1 ? 'es' : '') + ' this month — look for the red outlines.</div>';
  document.getElementById('sc-sum').innerHTML = h;
}

function drawGrid() {
  var ins = shown(), ds = days(), today = todayIST();
  var TH = 'position:sticky;top:0;height:42px;box-sizing:border-box;background:#0d1b2e;color:#fff;font-size:12px;padding:6px 4px;z-index:2;border-right:1px solid #1e293b';
  var h = '<table style="border-collapse:separate;border-spacing:0;min-width:100%;table-layout:fixed"><thead><tr><th style="' + TH + ';left:0;z-index:3;width:92px">Date</th>' +
    ins.map(function (i) { return '<th colspan="2" style="' + TH + ';width:' + (S.only ? 420 : 210) + 'px">' + esc(i.name) + (i.home_centre ? '<div style="font-weight:400;font-size:10.5px;opacity:.7">' + esc(i.home_centre) + '</div>' : '') + '</th>'; }).join('') + '</tr>' +
    '<tr><th style="' + TH + ';top:42px;left:0;z-index:3;font-weight:400;font-size:10.5px;background:#1e293b"></th>' + ins.map(function () { return '<th style="' + TH + ';top:42px;background:#1e293b;font-weight:400;font-size:10.5px">1st half</th><th style="' + TH + ';top:42px;background:#1e293b;font-weight:400;font-size:10.5px">2nd half</th>'; }).join('') + '</tr></thead><tbody>';
  ds.forEach(function (d) {
    var w = dow(d), we = w === 0 || w === 6, isT = d === today, wkStart = w === 1;
    var bg = isT ? '#fffbeb' : we ? '#f1f5f9' : '#fff';
    var TD = 'border-bottom:1px solid #eef2f7;border-right:1px solid #eef2f7;padding:2px 3px;vertical-align:top;height:26px;background:' + bg + (wkStart ? ';border-top:2px solid #cbd5e1' : '');
    h += '<tr><td style="' + TD + ';position:sticky;left:0;z-index:1;font-size:12px;font-weight:' + (isT ? 800 : 600) + ';white-space:nowrap">' + DOW[w] + ' ' + fmt(d) + (isT ? ' •' : '') + '</td>';
    ins.forEach(function (i) {
      var c = S.cells[i.name][d] || { AM: [], PM: [], FULL: [] };
      var a = "IGISched.cell('" + esc(i.name) + "','" + d + "',";
      if (c.FULL.length && !c.AM.length && !c.PM.length) {
        h += '<td colspan="2" style="' + TD + ';cursor:pointer" onclick="' + a + "'FULL')\">" + c.FULL.map(function (x) { return chip(x, clashOf(c.FULL)); }).join('') + '</td>';
      } else {
        ['AM', 'PM'].forEach(function (s) {
          var it = c[s].concat(c.FULL), cl = clashOf(it);
          h += '<td style="' + TD + ';cursor:pointer" onclick="' + a + "'" + s + "')\">" + it.map(function (x) { return chip(x, cl); }).join('') + '</td>';
        });
      }
    });
    h += '</tr>';
  });
  h += '</tbody></table>';
  var g = document.getElementById('sc-grid'); g.innerHTML = h;
  var tr = g.querySelector('td[style*="#fffbeb"]'); if (tr && S.scrollToday) { S.scrollToday = false; g.scrollTop = Math.max(0, tr.parentNode.offsetTop - 80); }
}
function draw() { drawBar(); drawSummary(); drawGrid(); }

/* ── modal ── */
function modal(title, body) {
  document.getElementById('sc-modal').innerHTML = '<div onclick="if(event.target===this)IGISched.close()" style="position:fixed;inset:0;background:rgba(13,27,46,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px"><div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:18px 18px 14px;box-shadow:0 20px 60px rgba(0,0,0,.25)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:16px">' + title + '</b><button style="' + BTN2 + ';padding:4px 10px" onclick="IGISched.close()">✕</button></div>' + body + '</div></div>';
}
function close() { document.getElementById('sc-modal').innerHTML = ''; }

function insOptions(sel) { return S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === sel ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join(''); }
function slotOptions(sel) { return [['AM', 'First half'], ['PM', 'Second half'], ['FULL', 'Full day']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === sel ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
function kindOptions(sel) { return KINDS.map(function (k) { return '<option' + (k === sel ? ' selected' : '') + '>' + k + '</option>'; }).join(''); }

function cellOpen(name, day, slot) {
  var c = S.cells[name][day] || { AM: [], PM: [], FULL: [] };
  var items = slot === 'FULL' ? c.AM.concat(c.PM, c.FULL) : c[slot].concat(c.FULL);
  var h = '<div class="sub" style="margin:0 0 8px">' + esc(name) + ' · ' + DOW[dow(day)] + ' ' + fmt(day) + ' · ' + (slot === 'AM' ? 'First half' : slot === 'PM' ? 'Second half' : 'Full day') + '</div>';
  if (items.length) {
    h += items.map(function (x) {
      if (x.live) return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px">' + chip(x) + '<div style="margin-top:4px;color:#475569">' + esc(x.course) + ' · ' + esc(x.centre) + ' · ' + esc(x.role) + ' · ' + fmt(x.start) + (x.end ? ' to ' + fmt(x.end) : '') + '<br><i>Portal batch. Change the instructor or dates on the batch itself.</i></div></div>';
      return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px">' + chip(x) +
        (canEdit() ? '<div style="display:grid;grid-template-columns:1fr 110px 110px;gap:6px;margin-top:6px"><input id="sce-l-' + x.id + '" style="' + INP + '" value="' + esc(x.label) + '"><select id="sce-k-' + x.id + '" style="' + INP + '">' + kindOptions(x.kind) + '</select><select id="sce-s-' + x.id + '" style="' + INP + '">' + slotOptions(x.slot) + '</select></div>' +
        '<input id="sce-n-' + x.id + '" style="' + INP + ';margin-top:6px" placeholder="Note (optional)" value="' + esc(x.note || '') + '">' +
        '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><button style="' + BTN + '" onclick="IGISched.upd(' + x.id + ',\'' + esc(name) + '\',\'' + day + '\')">Save</button><button style="' + BTN2 + '" onclick="IGISched.del([' + x.id + '])">Remove this day</button><button style="' + BTN2 + '" onclick="IGISched.delRun(' + x.id + ')">Remove the whole run</button></div>' : '') + '</div>';
    }).join('');
  } else h += '<div class="sub" style="margin-bottom:8px">Free.</div>';
  if (canEdit()) h += '<div style="border-top:1px solid #e2e8f0;margin-top:10px;padding-top:10px"><b style="font-size:13px">Add here</b>' + form({ name: name, from: day, to: day, slot: slot === 'FULL' ? 'FULL' : slot }) + '</div>';
  modal('Schedule', h);
}

function form(v) {
  return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px;font-size:12.5px">' +
    '<label>Instructor<select id="scf-i" style="' + INP + '">' + insOptions(v.name) + '</select></label>' +
    '<label>Half<select id="scf-s" style="' + INP + '">' + slotOptions(v.slot || 'AM') + '</select></label>' +
    '<label>Type<select id="scf-k" style="' + INP + '">' + kindOptions(v.kind || 'Class') + '</select></label>' +
    '<label>From<input id="scf-f" type="date" style="' + INP + '" value="' + v.from + '"></label>' +
    '<label>To<input id="scf-t" type="date" style="' + INP + '" value="' + v.to + '"></label>' +
    '<label style="grid-column:1/-1">What (batch, leave reason, event)<input id="scf-l" style="' + INP + '" placeholder="e.g. DG MUM 10, Leave, IIJS, Tanishq RTT"></label>' +
    '<label style="grid-column:1/-1">Note<input id="scf-n" style="' + INP + '" placeholder="Optional"></label>' +
    '<label style="grid-column:1/-1;display:flex;gap:6px;align-items:center"><input type="checkbox" id="scf-we"> Include Saturdays (Sundays are never included)</label></div>' +
    '<div style="margin-top:10px"><button style="' + BTN + '" onclick="IGISched.add()">Add to schedule</button></div>';
}
function assign() { var t = todayIST(); modal('Assign', '<div class="sub" style="margin:0">Mon–Fri between the dates. A planned class is hidden automatically once a matching portal batch exists in that slot.</div>' + form({ name: S.only || (S.data.instructors[0] || {}).name, from: t, to: t, slot: 'AM' })); }

function add() {
  var g = function (id) { var e = document.getElementById(id); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
  var n = g('scf-i'), s = g('scf-s'), k = g('scf-k'), f = g('scf-f'), t = g('scf-t'), l = g('scf-l'), note = g('scf-n'), sat = g('scf-we');
  if (!l && k === 'Leave') l = 'Leave';
  if (!n || !f || !t || !l) return toast('Instructor, dates and "What" are needed', 'error');
  if (t < f) return toast('"To" is before "From"', 'error');
  var rows = [], clash = [];
  for (var d = f; d <= t; d = addDays(d, 1)) {
    var w = dow(d); if (w === 0 || (w === 6 && !sat && f !== t)) continue;
    rows.push({ instructor: n, day: d, slot: s, label: l, kind: k, note: note || null, created_by: S.me });
    var c = S.cells[n] && S.cells[n][d];
    if (c && (s === 'FULL' ? c.AM.length + c.PM.length + c.FULL.length : c[s].length + c.FULL.length)) clash.push(fmt(d));
  }
  if (!rows.length) return toast('No working days in that range', 'error');
  if (rows.length > 260) return toast('That is more than a year of days. Please use a shorter range.', 'error');
  if (clash.length && !confirm(n + ' already has something on ' + clash.slice(0, 6).join(', ') + (clash.length > 6 ? ' and ' + (clash.length - 6) + ' more days' : '') + '. Add anyway?')) return;
  call('schedSave', { rows: rows }, function (e) {
    if (e) return toast('Could not save: ' + e.message, 'error');
    toast('Added ' + rows.length + ' day' + (rows.length > 1 ? 's' : '')); close(); load();
  });
}
function upd(id, name, day) {
  var g = function (p) { return document.getElementById(p + id).value.trim(); };
  call('schedSave', { id: id, rows: [{ instructor: name, day: day, slot: g('sce-s-'), label: g('sce-l-'), kind: g('sce-k-'), note: g('sce-n-') || null }] }, function (e) {
    if (e) return toast('Could not save: ' + e.message, 'error'); toast('Saved'); close(); load();
  });
}
function del(ids) {
  call('schedDelete', { ids: ids }, function (e, d) {
    if (e) return toast('Could not remove: ' + e.message, 'error'); toast('Removed ' + d.n + ' day' + (d.n > 1 ? 's' : '')); close(); load();
  });
}
/* A "run" = consecutive working days (in the loaded month) with the same instructor, half, label and type. */
function delRun(id) {
  var all = S.data.entries, x = all.filter(function (e) { return e.id === id; })[0]; if (!x) return;
  var same = all.filter(function (e) { return e.instructor === x.instructor && e.slot === x.slot && e.label === x.label && e.kind === x.kind; }).sort(function (a, b) { return a.day < b.day ? -1 : 1; });
  var idx = same.indexOf(x), lo = idx, hi = idx;
  function next(d) { var n = addDays(d, 1); while (dow(n) === 0 || dow(n) === 6) n = addDays(n, 1); return n; }
  while (lo > 0 && next(same[lo - 1].day) >= same[lo].day) lo--;
  while (hi < same.length - 1 && next(same[hi].day) >= same[hi + 1].day) hi++;
  var run = same.slice(lo, hi + 1);
  if (!confirm('Remove "' + x.label + '" for ' + x.instructor + ' from ' + fmt(run[0].day) + ' to ' + fmt(run[run.length - 1].day) + ' (' + run.length + ' days shown this month)?')) return;
  del(run.map(function (e) { return e.id; }));
}

/* ── free-instructor finder (fetches its own range) ── */
function free() {
  var t = todayIST();
  modal('Find a free instructor', '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;font-size:12.5px"><label>From<input id="scq-f" type="date" style="' + INP + '" value="' + t + '"></label><label>To<input id="scq-t" type="date" style="' + INP + '" value="' + addDays(t, 39) + '"></label><label>Half<select id="scq-s" style="' + INP + '">' + slotOptions('AM') + '</select></label></div><div style="margin-top:10px"><button style="' + BTN + '" onclick="IGISched.freeRun()">Check</button></div><div id="scq-out" style="margin-top:12px"></div>');
}
function freeRun() {
  var f = document.getElementById('scq-f').value, t = document.getElementById('scq-t').value, s = document.getElementById('scq-s').value, out = document.getElementById('scq-out');
  if (!f || !t || t < f) return toast('Pick a valid range', 'error');
  out.innerHTML = '<div class="sub">Checking…</div>';
  var keep = { data: S.data, from: S.from, to: S.to, cells: S.cells };
  call('schedGet', { from: f, to: t }, function (e, d) {
    if (e) { out.innerHTML = '<div class="sub">Could not check: ' + esc(e.message) + '</div>'; return; }
    S.data = d; S.from = f; S.to = t; build();
    var res = d.instructors.filter(function (i) { return i.is_active; }).map(function (i) {
      var busy = [], total = 0;
      for (var day = f; day <= t; day = addDays(day, 1)) {
        var w = dow(day); if (w === 0 || w === 6) continue; total++;
        var c = S.cells[i.name][day]; if (!c) continue;
        var it = s === 'FULL' ? c.AM.concat(c.PM, c.FULL) : c[s].concat(c.FULL);
        if (it.length) busy.push(fmt(day) + ' (' + it.map(function (x) { return x.label; }).join(', ') + ')');
      }
      return { n: i.name, c: i.home_centre, busy: busy, total: total };
    }).sort(function (a, b) { return a.busy.length - b.busy.length; });
    S.data = keep.data; S.from = keep.from; S.to = keep.to; S.cells = keep.cells;
    out.innerHTML = res.map(function (r) {
      var ok = !r.busy.length;
      return '<div style="border:1px solid ' + (ok ? '#86efac' : '#e2e8f0') + ';background:' + (ok ? '#f0fdf4' : '#fff') + ';border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px"><b>' + esc(r.n) + '</b>' + (r.c ? ' <span style="color:#64748b">· ' + esc(r.c) + '</span>' : '') + ' — ' + (ok ? '<span style="color:#166534;font-weight:700">free all ' + r.total + ' days</span>' : '<span style="color:#991b1b">busy ' + r.busy.length + ' of ' + r.total + ' days</span><div style="color:#64748b;font-size:12px;margin-top:3px">' + esc(r.busy.slice(0, 5).join(' · ')) + (r.busy.length > 5 ? ' …' : '') + '</div>') + '</div>';
    }).join('');
  });
}

/* ── instructors ── */
function people() {
  var rows = S.data.instructors.map(function (i, k) {
    return '<tr><td><input id="scp-n-' + k + '" style="' + INP + '" value="' + esc(i.name) + '"></td><td><input id="scp-f-' + k + '" style="' + INP + '" value="' + esc(i.full_name || '') + '" placeholder="Portal name"></td><td><input id="scp-c-' + k + '" style="' + INP + '" value="' + esc(i.home_centre || '') + '"></td><td><input id="scp-o-' + k + '" type="number" style="' + INP + ';width:60px" value="' + i.sort_order + '"></td><td style="text-align:center"><input id="scp-a-' + k + '" type="checkbox"' + (i.is_active ? ' checked' : '') + '></td><td><button style="' + BTN2 + ';padding:5px 9px" onclick="IGISched.pSave(' + k + ')">Save</button></td></tr>';
  }).join('');
  modal('Instructors', '<div class="sub" style="margin:0 0 8px">"Portal name" must match the instructor name on batches, so live batches appear in the grid. Untick Active to hide someone without losing their history.</div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr><th align="left">Short name</th><th align="left">Portal name</th><th align="left">Centre</th><th align="left">Order</th><th>Active</th><th></th></tr>' + rows +
    '<tr><td><input id="scp-n-new" style="' + INP + '" placeholder="New"></td><td><input id="scp-f-new" style="' + INP + '"></td><td><input id="scp-c-new" style="' + INP + '"></td><td><input id="scp-o-new" type="number" style="' + INP + ';width:60px" value="' + (S.data.instructors.length + 1) + '"></td><td style="text-align:center"><input id="scp-a-new" type="checkbox" checked></td><td><button style="' + BTN + ';padding:5px 9px" onclick="IGISched.pSave(\'new\')">Add</button></td></tr></table></div>');
}
function pSave(k) {
  var g = function (p) { var e = document.getElementById(p + k); return e.type === 'checkbox' ? e.checked : e.value.trim(); };
  var row = { name: g('scp-n-'), full_name: g('scp-f-') || null, home_centre: g('scp-c-') || null, sort_order: +g('scp-o-') || 100, is_active: g('scp-a-') };
  call('schedInstructorSave', { row: row, oldName: k === 'new' ? null : S.data.instructors[k].name }, function (e) {
    if (e) return toast('Could not save: ' + e.message, 'error'); toast('Saved'); close(); load();
  });
}

/* ── Excel export of the visible month, same shape as the old sheet ── */
function exportX() {
  if (!window.XLSX) return toast('Excel library not loaded yet. Try again in a moment.', 'error');
  var ins = shown(), ds = days(), aoa = [], merges = [];
  var h1 = ['Date', 'Day'], h2 = ['', ''];
  ins.forEach(function (i, k) { h1.push(i.name, ''); h2.push('1st half', '2nd half'); merges.push({ s: { r: 0, c: 2 + k * 2 }, e: { r: 0, c: 3 + k * 2 } }); });
  aoa.push(h1, h2);
  ds.forEach(function (d) {
    var r = [d, DOW[dow(d)]];
    ins.forEach(function (i) {
      var c = S.cells[i.name][d] || { AM: [], PM: [], FULL: [] };
      var lab = function (arr) { return arr.map(function (x) { return x.label; }).join(' / '); };
      r.push(lab(c.AM.concat(c.FULL)), lab(c.PM.concat(c.FULL)));
    });
    aoa.push(r);
  });
  var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!merges'] = merges; ws['!cols'] = [{ wch: 11 }, { wch: 5 }].concat(ins.map(function () { return { wch: 16 }; })).concat(ins.map(function () { return { wch: 16 }; }));
  var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, S.month.slice(0, 7));
  XLSX.writeFile(wb, 'Instructor_Schedule_' + S.month.slice(0, 7) + '.xlsx');
}

window.IGISched = {
  mount: mount, cell: cellOpen, close: close, add: add, upd: upd, del: del, delRun: delRun, assign: assign, free: free, freeRun: freeRun, people: people, pSave: pSave, exportX: exportX,
  shift: function (n) { var d = D(S.month); d.setUTCMonth(d.getUTCMonth() + n); S.month = iso(d); load(); },
  today: function () { S.month = monthStart(todayIST()); S.scrollToday = true; load(); },
  only: function (n) { S.only = n || null; draw(); },
  we: function (on) { S.weekends = !!on; try { localStorage.setItem('igi_sched_we', on ? '1' : '0'); } catch (e) {} draw(); }
};
})();
