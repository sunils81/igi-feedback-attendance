/* Instructor Scheduler — admin tab (2026-12-04, per Sunil). Replaces the Instructor_Schedule Excel.
   Layout follows the sheet: one row per date, two columns per instructor (First Half | Second Half).
   Two sources, merged per cell:
     • live batches from the portal (`batches`, instructor + co-instructor), Mon–Fri only — these win;
     • sched_entries: the imported sheet plus anything added here (classes, leave, events, training, travel).
   A planned class under a live batch in the same slot is hidden (the portal is the truth); leave/events
   under a live batch, or two live batches in one slot, show as clashes.
   Plus planned batches (sched_plans) for future batches that have no code yet, and a 12-centre timetable view.
   Needs shared.js (gasGet schedGet/schedSave/schedDelete/schedInstructorSave/schedPlanSave/schedPlanDelete) and SheetJS.
   Usage: IGISched.mount('sched-admin-mount', { me: 'Admin' }). */
(function () {
var S = { month: null, weekends: false, only: null, data: null, cells: null, me: '', view: 'inst', cvFrom: '2027-01', cvTo: '2028-03' };
var KINDS = ['Class', 'Leave', 'Event', 'Training', 'Travel', 'Other'];
var KC = { Live: ['#eef2ff', '#1e1b4b'], Co: ['#fff', '#3730a3'], Plan: ['#fff7ed', '#9a3412'], Sheet: ['#eff6ff', '#1e40af'], Class: ['#dbeafe', '#1e3a8a'], Leave: ['#fee2e2', '#991b1b'], Event: ['#fef3c7', '#92400e'], Training: ['#dcfce7', '#166534'], Travel: ['#ede9fe', '#5b21b6'], Other: ['#f1f5f9', '#334155'] };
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
  if (S.view === 'centre') loadCentre(); else load();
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
function build() { S.cells = buildFor(S.data, S.from, S.to); }
function buildFor(d, FROM, TO) {
  var cells = {}, byFull = {};
  d.instructors.forEach(function (i) { cells[i.name] = {}; if (i.full_name) byFull[i.full_name.trim().toLowerCase()] = i.name; });
  function cell(n, day) { var c = cells[n][day]; if (!c) c = cells[n][day] = { AM: [], PM: [], FULL: [] }; return c; }
  d.batches.forEach(function (b) {
    var slot = SLOT[b.batch_slot] || 'FULL';
    var people = [[b.instructor, b.start_date, b.end_date || addDays(b.start_date, 41), 'Instructor']];
    if (b.co_instructor && b.co_instructor !== b.instructor) people.push([b.co_instructor, b.co_instructor_from || b.start_date, b.co_instructor_until || b.end_date || addDays(b.start_date, 41), 'Co-instructor' + (b.co_instructor_mode ? ' (' + b.co_instructor_mode + ')' : '')]);
    people.forEach(function (p) {
      var n = p[0] && byFull[String(p[0]).trim().toLowerCase()]; if (!n) return;
      var a = p[1] > FROM ? p[1] : FROM, z = p[2] < TO ? p[2] : TO;
      for (var day = a; day <= z; day = addDays(day, 1)) {
        var w = dow(day); if (w === 0 || w === 6) continue;   // batches run Mon–Fri
        cell(n, day)[slot].push({ live: true, co: p[3] !== 'Instructor', kind: 'Live', label: b.batch_code, slot: slot, role: p[3], course: b.course, centre: b.centre, start: b.start_date, end: b.end_date });
      }
    });
  });
  /* Planned batches: skipped once the real batch exists (matched by code, or same centre + course within 2 weeks). */
  (d.plans || []).forEach(function (pl) {
    if (planMatched(pl, d.batches)) { pl.matched = true; return; }
    pl.matched = false;
    var people = [[pl.instructor, 'Instructor'], [pl.co_instructor, 'Co-instructor']];
    people.forEach(function (pp) {
      var n = pp[0]; if (!n || !cells[n]) return;
      var a = pl.start_date > FROM ? pl.start_date : FROM, z = pl.end_date < TO ? pl.end_date : TO;
      for (var day = a; day <= z; day = addDays(day, 1)) {
        var w = dow(day); if (w === 0 || w === 6) continue;
        var c = cell(n, day);
        c[pl.slot].push({ plan: true, planId: pl.id, co: pp[1] !== 'Instructor', kind: 'Plan', label: shortOf(pl.course) + ' ' + (CC[pl.centre] || pl.centre), slot: pl.slot, role: pp[1], course: pl.course, centre: pl.centre, start: pl.start_date, end: pl.end_date, status: pl.status, note: pl.note });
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
  return cells;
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
  if (x.co) k = KC.Co;
  if (x.plan) t = 'Planned batch (no code yet): ' + x.course + ' · ' + x.centre + ' · ' + x.role + ' · ' + fmt(x.start) + '–' + fmt(x.end) + ' · ' + x.status + (x.note ? ' — ' + x.note : '');
  var edge = x.plan ? 'border-left:3px dashed #f97316;' : x.co ? 'border:1.5px dashed #6366f1;' : x.live ? 'border-left:3px solid #4f46e5;' : '';
  return '<div title="' + esc(t) + '" style="' + edge + 'background:' + k[0] + ';color:' + k[1] + ';border-radius:6px;padding:2px 6px;margin:1px 0;font-size:11.5px;font-weight:' + (x.live ? 700 : 600) + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (clash ? 'outline:2px solid #dc2626;outline-offset:-1px;' : '') + '">' + (x.plan ? (x.co ? '◌ co · ' : '◌ ') : x.live ? (x.co ? '○ co · ' : '● ') : '') + esc(x.label) + '</div>';
}
function clashOf(items) { return items.filter(function (x) { return !x.co; }).length > 1; }   // co-instructor support alone is not a clash

function drawBar() {
  var ins = S.data.instructors;
  var h = viewToggle() + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<button style="' + BTN2 + '" onclick="IGISched.shift(-1)">◀</button><b style="min-width:140px;text-align:center;font-size:15px">' + esc(monthLabel(S.month)) + '</b><button style="' + BTN2 + '" onclick="IGISched.shift(1)">▶</button>' +
    '<button style="' + BTN2 + '" onclick="IGISched.today()">This month</button>' +
    '<select style="' + INP + ';width:auto" onchange="IGISched.only(this.value)"><option value="">All instructors</option>' + ins.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (S.only === i.name ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('') + '</select>' +
    '<label style="font-size:13px;display:flex;align-items:center;gap:5px"><input type="checkbox"' + (S.weekends ? ' checked' : '') + ' onchange="IGISched.we(this.checked)"> Show Sat/Sun</label>' +
    '<span style="flex:1"></span>' +
    (canEdit() ? '<button style="' + BTN + '" onclick="IGISched.planForm()">+ Plan a batch</button><button style="' + BTN2 + '" onclick="IGISched.assign()">+ Leave / event</button>' : '') +
    '<button style="' + BTN2 + '" onclick="IGISched.free()">🔍 Find a free instructor</button>' +
    '<button style="' + BTN2 + '" onclick="IGISched.exportX()">⬇ Excel</button>' +
    (canEdit() ? '<button style="' + BTN2 + '" onclick="IGISched.people()">👥 Instructors</button>' : '') + '</div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:11.5px;color:#475569">' +
    [['Live', '● Portal batch'], ['Co', '○ Co-instructor'], ['Plan', '◌ Planned batch (no code yet)'], ['Class', 'Planned class'], ['Leave', 'Leave'], ['Event', 'Event'], ['Training', 'Training'], ['Travel', 'Travel']].map(function (x) { return '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + KC[x[0]][0] + ';border:1px solid #cbd5e1;vertical-align:-1px"></span> ' + x[1] + '</span>'; }).join('') +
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
  var TH = 'position:sticky;top:0;height:42px;box-sizing:border-box;background:#f1f5f9;color:#0f172a;font-size:12px;padding:6px 4px;z-index:2;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0';
  var h = '<table style="border-collapse:separate;border-spacing:0;min-width:100%;table-layout:fixed"><thead><tr><th style="' + TH + ';left:0;z-index:3;width:92px">Date</th>' +
    ins.map(function (i) { return '<th colspan="2" style="' + TH + ';width:' + (S.only ? 420 : 210) + 'px">' + esc(i.name) + (i.home_centre ? '<div style="font-weight:400;font-size:10.5px;opacity:.7">' + esc(i.home_centre) + '</div>' : '') + '</th>'; }).join('') + '</tr>' +
    '<tr><th style="' + TH + ';top:42px;left:0;z-index:3;font-weight:400;font-size:10.5px;background:#f8fafc"></th>' + ins.map(function () { return '<th style="' + TH + ';top:42px;background:#f8fafc;font-weight:400;font-size:10.5px">1st half</th><th style="' + TH + ';top:42px;background:#f8fafc;font-weight:400;font-size:10.5px">2nd half</th>'; }).join('') + '</tr></thead><tbody>';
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
      if (x.plan) return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px">' + chip(x) + '<div style="margin-top:4px;color:#475569">' + esc(x.course) + ' · ' + esc(x.centre) + ' · ' + esc(x.role) + ' · ' + fmt(x.start) + ' to ' + fmt(x.end) + ' · ' + esc(x.status) + '</div>' + (canEdit() ? '<button style="' + BTN2 + ';margin-top:6px" onclick="IGISched.planForm({id:' + x.planId + '})">Edit plan</button>' : '') + '</div>';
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
function assign() { var t = todayIST(); modal('Leave, event or other booking', '<div class="sub" style="margin:0">Mon–Fri between the dates. To plan a future batch, use <b>+ Plan a batch</b> instead.</div>' + form({ name: S.only || (S.data.instructors[0] || {}).name, from: t, to: t, slot: 'FULL', kind: 'Leave' })); }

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

/* ── Planned batches & the 12-centre timetable (2026-12-04, per Sunil) ───────────────────────────────
   A plan is a future batch before a counsellor creates it (no batch code yet). Once the real batch is
   created — same centre and course starting within two weeks, or the code typed into the plan — the
   plan steps aside and the live batch shows instead. DG and CSG run 6 weeks until March 2027 and
   7 weeks for batches starting 1 April 2027 or later (Mon–Fri, half day). */
var CENTRES = ['Mumbai', 'Kolkata', 'Surat', 'Bangalore', 'Delhi', 'Hyderabad', 'Jaipur', 'Chennai', 'Pune', 'Ahmedabad', 'Lucknow', 'Thrissur'];
var CC = { Mumbai: 'MUM', Kolkata: 'KOL', Surat: 'SUR', Bangalore: 'BLR', Delhi: 'DEL', Hyderabad: 'HYD', Jaipur: 'JAI', Chennai: 'CHE', Pune: 'PUN', Ahmedabad: 'AMD', Lucknow: 'LKO', Thrissur: 'TSR' };
var SEVEN_WEEKS_FROM = '2027-04-01';
function dgWeeks(start) { return start && start >= SEVEN_WEEKS_FROM ? 7 : 6; }
// [short, course name stored on the plan, default half, weeks (number, function of start, or 0 = type it)]
var COURSES = [
  ['DG', 'Diamond Graduate', 'AM', dgWeeks], ['CSG', 'Colored Stone Graduate', 'PM', dgWeeks], ['GG', 'Graduate Gemologist', 'FULL', 7],
  ['DG-FT', 'Diamond Graduate (3-week full day)', 'FULL', 3], ['CSG-FT', 'Colored Stone Graduate (3-week full day)', 'FULL', 3],
  ['PDG', 'Polished Diamond Grading', 'AM', 3], ['SDA', 'Small Diamond Assortment', 'AM', 1], ['RDG', 'Rough Diamond Graduate', 'AM', 2],
  ['iRES', 'Identification of RES', 'PM', 3], ['NAV', 'Navratna', 'PM', 2], ['PRL', 'Pearl Grading', 'AM', 1],
  ['JP', 'JewelPad Design', 'AM', 3], ['JPO', 'JewelPad Online', 'PM', 3], ['JDM', 'JD Manual', 'AM', 0], ['JDC', 'JD CAD', 'PM', 0],
  ['JBE', 'Jewelry Business Essentials', 'AM', 1], ['GEM-F', 'Gem-A Foundation', 'FULL', 0], ['GEM-D', 'Gem-A Diploma', 'FULL', 0], ['CORP', 'Corporate / RTT', 'FULL', 1]
];
var EXTRA_SHORT = { 'colored stone graduate': 'CSG', 'coloured stone graduate': 'CSG', 'coloured stone integrated': 'SL-CSG', 'diamond graduate integrated': 'SL-DG', 'jewelry business essentials online': 'JBE', 'diploma in pearls': 'PRL' };
function courseRow(name) { for (var i = 0; i < COURSES.length; i++) if (COURSES[i][1] === name || COURSES[i][0] === name) return COURSES[i]; return null; }
function shortOf(course) {
  var r = courseRow(course); if (r) return r[0];
  var k = String(course || '').toLowerCase(); if (EXTRA_SHORT[k]) return EXTRA_SHORT[k];
  for (var i = 0; i < COURSES.length; i++) if (COURSES[i][1].toLowerCase() === k) return COURSES[i][0];
  return String(course || '?').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
}
function family(short) { return String(short).replace(/-FT$/, ''); }
function weeksFor(row, start) { var w = row && row[3]; return typeof w === 'function' ? w(start) : (w || 0); }
function endFor(start, weeks) { if (!start || !weeks) return ''; var e = addDays(start, weeks * 7 - 1); while (dow(e) === 0 || dow(e) === 6) e = addDays(e, -1); return e; }
function mondayOf(s) { var w = dow(s); return addDays(s, w === 0 ? -6 : 1 - w); }
function planMatched(pl, batches) {
  return (batches || []).some(function (b) {
    if (pl.batch_code && b.batch_code === pl.batch_code) return true;
    if (b.centre !== pl.centre || family(shortOf(b.course)) !== family(shortOf(pl.course))) return false;
    return Math.abs((D(b.start_date) - D(pl.start_date)) / 86400000) <= 14;
  });
}
function guessCentre(label) {
  var u = ' ' + String(label || '').toUpperCase().replace(/[^A-Z]+/g, ' ') + ' ';
  var T = [['MUM', 'Mumbai'], ['KOL', 'Kolkata'], ['SURAT', 'Surat'], ['SUR', 'Surat'], ['BLR', 'Bangalore'], ['BANG', 'Bangalore'], ['BANGALORE', 'Bangalore'], ['DELHI', 'Delhi'], ['DEL', 'Delhi'], ['HYD', 'Hyderabad'], ['JAI', 'Jaipur'], ['JAIPUR', 'Jaipur'], ['CHENNAI', 'Chennai'], ['CHEN', 'Chennai'], ['CHE', 'Chennai'], ['PUNE', 'Pune'], ['AHM', 'Ahmedabad'], ['AMD', 'Ahmedabad'], ['LUCKNOW', 'Lucknow'], ['TRISSUR', 'Thrissur'], ['THRISSUR', 'Thrissur']];
  for (var i = 0; i < T.length; i++) if (u.indexOf(' ' + T[i][0] + ' ') >= 0) return T[i][1];
  return null;
}
function guessCourse(label) { var u = String(label || '').toUpperCase(); return /\bCS[GP]\b|CSG/.test(u) ? 'Colored Stone Graduate' : /\bDG\b/.test(u) ? 'Diamond Graduate' : /NAVRATNA/.test(u) ? 'Navratna' : /IRES/.test(u) ? 'Identification of RES' : /PDC/.test(u) ? 'Polished Diamond Grading' : /JD MANUAL/.test(u) ? 'JD Manual' : /JEWEL ?PAD|JPAD/.test(u) ? 'JewelPad Design' : 'Diamond Graduate'; }

function viewToggle() {
  var b = function (v, t) { return '<button style="' + (S.view === v ? BTN : BTN2) + '" onclick="IGISched.view(\'' + v + '\')">' + t + '</button>'; };
  return '<div style="display:flex;gap:6px;margin-bottom:10px">' + b('inst', '👤 By instructor (day by day)') + b('centre', '🏫 By centre (timetable)') + '</div>';
}
function setView(v) { S.view = v; if (v === 'centre') loadCentre(); else load(); }

/* ── plan form ── */
function planForm(o) {
  o = o || {};
  var pl = o.id ? findPlan(o.id) : null;
  if (o.id && !pl) return toast('That plan is not loaded. Refresh and try again.', 'error');
  var v = pl ? { centre: pl.centre, course: pl.course, slot: pl.slot, start: pl.start_date, end: pl.end_date, instructor: pl.instructor || '', co: pl.co_instructor || '', status: pl.status, code: pl.batch_code || '', note: pl.note || '' }
    : { centre: o.centre || 'Mumbai', course: o.course || 'Diamond Graduate', start: o.start || mondayOf(addDays(todayIST(), 7)), instructor: o.instructor || '', status: 'Planned', note: o.note || '' };
  var row = courseRow(v.course) || COURSES[0];
  if (!pl) { v.slot = o.slot || row[2]; v.weeks = o.weeks || weeksFor(row, v.start); v.end = endFor(v.start, v.weeks); }
  else v.weeks = Math.round(((D(v.end) - D(v.start)) / 86400000 + 3) / 7);
  S.convertIds = o.convertIds || null;
  var ins = '<option value="">— not decided yet —</option>' + S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === v.instructor ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('');
  var co = '<option value="">— none —</option>' + S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === v.co ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('');
  var h = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;font-size:12.5px">' +
    '<label>Centre<select id="spf-centre" style="' + INP + '">' + CENTRES.map(function (c) { return '<option' + (c === v.centre ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label>' +
    '<label style="grid-column:span 2">Course<select id="spf-course" style="' + INP + '" onchange="IGISched.pfCourse()">' + COURSES.map(function (c) { return '<option value="' + esc(c[1]) + '"' + (c[1] === v.course ? ' selected' : '') + '>' + esc(c[1]) + ' (' + c[0] + ')</option>'; }).join('') + (courseRow(v.course) ? '' : '<option selected>' + esc(v.course) + '</option>') + '</select></label>' +
    '<label>Half<select id="spf-slot" style="' + INP + '">' + slotOptions(v.slot) + '</select></label>' +
    '<label>Starts (Monday)<input id="spf-start" type="date" style="' + INP + '" value="' + v.start + '" onchange="IGISched.pfCourse(true)"></label>' +
    '<label>Weeks<input id="spf-weeks" type="number" min="1" max="60" style="' + INP + '" value="' + (v.weeks || '') + '" oninput="IGISched.pfEnd()" placeholder="Type weeks"></label>' +
    '<label>Ends<input id="spf-end" type="date" style="' + INP + '" value="' + (v.end || '') + '"></label>' +
    '<label>Instructor<select id="spf-ins" style="' + INP + '">' + ins + '</select></label>' +
    '<label>Co-instructor<select id="spf-co" style="' + INP + '">' + co + '</select></label>' +
    '<label>Status<select id="spf-status" style="' + INP + '">' + ['Planned', 'Confirmed', 'Created'].map(function (x) { return '<option' + (x === v.status ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
    '<label>Batch code (once created)<input id="spf-code" style="' + INP + '" value="' + esc(v.code || '') + '" placeholder="Optional"></label>' +
    '<label style="grid-column:1/-1">Note<input id="spf-note" style="' + INP + '" value="' + esc(v.note || '') + '" placeholder="Optional, e.g. Diwali week off, weekend batch"></label></div>';
  if (!pl) {
    h += '<div id="spf-pairwrap" style="margin-top:10px;font-size:12.5px"></div>' +
      '<div style="margin-top:8px;font-size:12.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="spf-rep"> Repeat back to back, with a gap of</label><input id="spf-gap" type="number" min="0" max="12" style="' + INP + ';width:64px" value="0"> week(s) between batches. Last batch starts by <input id="spf-until" type="date" style="' + INP + ';width:auto" value="2028-03-31"></div>';
    if (S.convertIds) h += '<label style="display:flex;gap:6px;align-items:center;margin-top:8px;font-size:12.5px"><input type="checkbox" id="spf-conv" checked> Remove the matching ' + S.convertIds.length + ' day(s) from the old Excel sheet so they are not counted twice</label>';
  }
  h += '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button style="' + BTN + '" onclick="IGISched.planSave(' + (pl ? pl.id : 'null') + ')">' + (pl ? 'Save plan' : 'Add plan') + '</button>' +
    (pl ? '<button style="' + BTN2 + '" onclick="IGISched.planDel([' + pl.id + '])">Delete this plan</button>' + (pl.series_id ? '<button style="' + BTN2 + '" onclick="IGISched.planDelSeries(\'' + esc(pl.series_id) + '\',\'' + pl.start_date + '\')">Delete this and later repeats</button>' : '') : '') + '</div>' +
    '<div class="sub" style="margin-top:8px">No batch code is needed. When the counsellor creates the real batch (same centre and course, starting within two weeks), this plan steps aside automatically.</div>';
  modal(pl ? 'Edit planned batch' : 'Plan a future batch', h);
  if (!pl) pfPair();
}
function pfPair() {
  var w = document.getElementById('spf-pairwrap'); if (!w) return;
  var c = document.getElementById('spf-course').value, other = c === 'Diamond Graduate' ? 'Colored Stone Graduate' : c === 'Colored Stone Graduate' ? 'Diamond Graduate' : null;
  w.innerHTML = other ? '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="spf-pair" checked> Also plan <b>' + other + '</b> in the other half, same instructor and dates</label>' : '';
}
function pfCourse(keepSlot) {
  var row = courseRow(document.getElementById('spf-course').value), st = document.getElementById('spf-start').value;
  if (!row) return;
  if (!keepSlot) document.getElementById('spf-slot').value = row[2];
  var wk = weeksFor(row, st); document.getElementById('spf-weeks').value = wk || '';
  pfEnd(); pfPair();
}
function pfEnd() { var st = document.getElementById('spf-start').value, wk = +document.getElementById('spf-weeks').value; document.getElementById('spf-end').value = endFor(st, wk); }

function findPlan(id) {
  var pools = [S.data && S.data.plans, S.cv && S.cv.data && S.cv.data.plans];
  for (var i = 0; i < pools.length; i++) { var f = (pools[i] || []).filter(function (p) { return p.id === id; })[0]; if (f) return f; }
  return null;
}

function planSave(id) {
  var g = function (k) { var e = document.getElementById('spf-' + k); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
  var base = { centre: g('centre'), course: g('course'), slot: g('slot'), start_date: g('start'), end_date: g('end'), instructor: g('ins') || null, co_instructor: g('co') || null, status: g('status'), batch_code: g('code') || null, note: g('note') || null, created_by: S.me };
  if (!base.start_date || !base.end_date) return toast('Start date and weeks (or end date) are needed', 'error');
  if (base.end_date < base.start_date) return toast('The end date is before the start date', 'error');
  if (base.instructor && base.instructor === base.co_instructor) return toast('Instructor and co-instructor are the same person', 'error');
  if (base.batch_code && base.status === 'Planned') base.status = 'Created';
  var rows = [];
  if (id) rows = [base];
  else {
    var len = (D(base.end_date) - D(base.start_date)) / 86400000, gap = Math.max(0, +g('gap') || 0), until = g('until') || base.end_date, rep = g('rep');
    var series = rep ? 'S' + Date.now().toString(36) : null, st = base.start_date, guard = 0;
    while (st <= until && guard++ < 60) {
      var row = courseRow(base.course), wk = weeksFor(row, st);
      var en = rep && wk ? endFor(st, wk) : addDays(st, len);   // a repeat re-checks length (DG/CSG 6 → 7 weeks from April 2027)
      var r = {}; for (var k in base) r[k] = base[k]; r.start_date = st; r.end_date = en; r.series_id = series; rows.push(r);
      if (g('pair')) {
        var other = base.course === 'Diamond Graduate' ? 'Colored Stone Graduate' : 'Diamond Graduate';
        var r2 = {}; for (var k2 in r) r2[k2] = r[k2]; r2.course = other; r2.slot = base.slot === 'AM' ? 'PM' : base.slot === 'PM' ? 'AM' : 'FULL'; rows.push(r2);
      }
      if (!rep) break;
      st = addDays(mondayOf(addDays(en, 3)), gap * 7);   // next Monday after this batch ends, plus any gap
    }
  }
  /* clash check against everything already booked for these instructors */
  var lo = rows.reduce(function (m, r) { return r.start_date < m ? r.start_date : m; }, rows[0].start_date), hi = rows.reduce(function (m, r) { return r.end_date > m ? r.end_date : m; }, rows[0].end_date);
  call('schedGet', { from: lo, to: hi }, function (e, d) {
    var msgs = [];
    if (!e) {
      if (id) d.plans = d.plans.filter(function (p) { return p.id !== id; });
      var cells = buildFor(d, lo, hi);
      rows.forEach(function (r) {
        [r.instructor, r.co_instructor].forEach(function (n, ix) {
          if (!n || !cells[n]) return; var hit = 0;
          for (var day = r.start_date; day <= r.end_date; day = addDays(day, 1)) {
            var w = dow(day); if (w === 0 || w === 6) continue; var c = cells[n][day]; if (!c) continue;
            var it = (r.slot === 'FULL' ? c.AM.concat(c.PM, c.FULL) : c[r.slot].concat(c.FULL)).filter(function (x) { return !x.co; });
            if (it.length) hit++;
          }
          if (hit) msgs.push(n + (ix ? ' (co)' : '') + ': ' + hit + ' day(s) already booked during ' + shortOf(r.course) + ' ' + (CC[r.centre] || r.centre) + ' from ' + fmt(r.start_date));
        });
      });
    }
    if (msgs.length && !confirm('Heads up:\n\n' + msgs.slice(0, 8).join('\n') + (msgs.length > 8 ? '\n…and ' + (msgs.length - 8) + ' more' : '') + '\n\nSave anyway?')) return;
    call('schedPlanSave', id ? { id: id, rows: rows } : { rows: rows }, function (e2) {
      if (e2) return toast('Could not save: ' + e2.message, 'error');
      var after = function () { toast(id ? 'Plan saved' : 'Added ' + rows.length + ' planned batch' + (rows.length > 1 ? 'es' : '')); close(); refresh(); };
      if (!id && S.convertIds && g('conv')) call('schedDelete', { ids: S.convertIds }, after); else after();
    });
  });
}
function planDel(ids) {
  if (!confirm('Delete ' + (ids.length > 1 ? ids.length + ' planned batches' : 'this planned batch') + '?')) return;
  call('schedPlanDelete', { ids: ids }, function (e) { if (e) return toast('Could not delete: ' + e.message, 'error'); toast('Deleted'); close(); refresh(); });
}
function planDelSeries(series, from) {
  call('schedGet', { from: from, to: '2030-12-31' }, function (e, d) {
    if (e) return toast('Could not load the series', 'error');
    planDel(d.plans.filter(function (p) { return p.series_id === series && p.start_date >= from; }).map(function (p) { return p.id; }));
  });
}
function refresh() { if (S.view === 'centre') loadCentre(); else load(); }

/* ── centre timetable: weeks down, 12 centres across ── */
function loadCentre() {
  var from = S.cvFrom + '-01', to = monthEnd(S.cvTo + '-01');
  S.root.querySelector('#sc-sum').innerHTML = '';
  document.getElementById('sc-grid').innerHTML = '<div class="sub" style="padding:16px">Loading the timetable…</div>';
  drawCentreBar();
  call('schedGet', { from: mondayOf(from), to: to }, function (e, d) {
    if (e) { document.getElementById('sc-grid').innerHTML = '<div class="sub" style="padding:16px">Could not load: ' + esc(e.message) + '</div>'; return; }
    if (!S.data) S.data = d;
    S.data.instructors = d.instructors;
    S.cv = { from: mondayOf(from), to: to, data: d, cells: buildFor(d, mondayOf(from), to) };
    drawCentre();
  });
}
function drawCentreBar() {
  document.getElementById('sc-bar').innerHTML = viewToggle() + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:13px">From <input type="month" style="' + INP + ';width:auto" value="' + S.cvFrom + '" onchange="IGISched.cvRange(this.value,null)"> to <input type="month" style="' + INP + ';width:auto" value="' + S.cvTo + '" onchange="IGISched.cvRange(null,this.value)"><span style="flex:1"></span>' +
    (canEdit() ? '<button style="' + BTN + '" onclick="IGISched.planForm()">+ Plan a batch</button>' : '') + '<button style="' + BTN2 + '" onclick="IGISched.cvExport()">⬇ Excel</button></div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:11.5px;color:#475569">' + [['Live', '● Portal batch'], ['Plan', '◌ Planned batch'], ['Sheet', 'From the old Excel sheet (click to turn into a plan)']].map(function (x) { return '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + KC[x[0]][0] + ';border:1px solid #cbd5e1;vertical-align:-1px"></span> ' + x[1] + '</span>'; }).join('') + '<span>▶ = first week · ⚠ = no instructor yet · red outline = instructor double-booked. Click an empty cell to plan a batch there.</span></div>';
}
function cvItems() {
  var d = S.cv.data, items = [], byFull = {};
  d.instructors.forEach(function (i) { if (i.full_name) byFull[i.full_name.trim().toLowerCase()] = i.name; });
  d.batches.forEach(function (b) {
    items.push({ type: 'Live', centre: b.centre, short: shortOf(b.course), course: b.course, slot: SLOT[b.batch_slot] || 'FULL', start: b.start_date, end: b.end_date || addDays(b.start_date, 41), ins: byFull[String(b.instructor || '').trim().toLowerCase()] || b.instructor || '', code: b.batch_code });
  });
  d.plans.forEach(function (p) { if (!p.matched && !planMatched(p, d.batches)) items.push({ type: 'Plan', id: p.id, centre: p.centre, short: shortOf(p.course), course: p.course, slot: p.slot, start: p.start_date, end: p.end_date, ins: p.instructor || '', status: p.status }); });
  /* old sheet: group consecutive days of the same instructor + label into one run */
  var runs = {};
  d.entries.forEach(function (e) {
    if (e.kind !== 'Class' || e.hidden) return; var c = guessCentre(e.label); if (!c) return;
    var k = e.instructor + '|' + e.label + '|' + e.slot, r = runs[k];
    if (r && r.end >= addDays(e.day, -4)) { r.end = e.day; r.ids.push(e.id); return; }
    var nr = { type: 'Sheet', centre: c, short: e.label, course: guessCourse(e.label), slot: e.slot, start: e.day, end: e.day, ins: e.instructor, ids: [e.id] };
    items.push(nr); runs[k] = nr;
  });
  return items;
}
function busyClash(name, slot, start, end, selfId) {
  var cells = S.cv.cells[name]; if (!cells) return false;
  for (var day = start; day <= end; day = addDays(day, 1)) {
    var c = cells[day]; if (!c) continue;
    var it = (slot === 'FULL' ? c.AM.concat(c.PM, c.FULL) : c[slot].concat(c.FULL)).filter(function (x) { return !x.co; });
    if (it.length > 1) return true;
  }
  return false;
}
function drawCentre() {
  var items = cvItems(); S.cv.items = items;
  var weeks = []; for (var w = S.cv.from; w <= S.cv.to; w = addDays(w, 7)) weeks.push(w);
  var TH = 'position:sticky;top:0;background:#f1f5f9;color:#0f172a;font-size:12px;padding:8px 4px;z-index:2;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0';
  var plans = 0, unassigned = 0, clashes = 0;
  var h = '<table style="border-collapse:separate;border-spacing:0;table-layout:fixed;min-width:' + (100 + CENTRES.length * 150) + 'px"><thead><tr><th style="' + TH + ';left:0;z-index:3;width:100px">Week of</th>' + CENTRES.map(function (c) { return '<th style="' + TH + ';width:150px">' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
  var today = todayIST();
  weeks.forEach(function (wk) {
    var fri = addDays(wk, 4), isNow = today >= wk && today <= addDays(wk, 6), first = wk.slice(8) <= '07';
    var TD = 'border-bottom:1px solid #eef2f7;border-right:1px solid #eef2f7;padding:3px;vertical-align:top;background:' + (isNow ? '#fffbeb' : '#fff') + (first ? ';border-top:2px solid #cbd5e1' : '');
    h += '<tr><td style="' + TD + ';position:sticky;left:0;z-index:1;font-size:12px;font-weight:600;white-space:nowrap">' + fmt(wk) + (first ? '<div style="font-size:10.5px;color:#64748b;font-weight:400">' + D(wk).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }) + '</div>' : '') + '</td>';
    CENTRES.forEach(function (c) {
      var here = items.map(function (x, i) { x.ix = i; return x; }).filter(function (x) { return x.centre === c && x.start <= fri && x.end >= wk; });
      here.sort(function (a, b) { return a.slot < b.slot ? -1 : 1; });
      h += '<td style="' + TD + ';cursor:' + (canEdit() ? 'pointer' : 'default') + '" onclick="if(event.target===this)IGISched.planForm({centre:\'' + c + '\',start:\'' + wk + '\'})">' + here.map(function (x) {
        var k = KC[x.type], starts = x.start >= wk && x.start <= addDays(wk, 6);
        var cl = x.ins && x.type !== 'Sheet' && busyClash(x.ins, x.slot, x.start > wk ? x.start : wk, x.end < fri ? x.end : fri);
        if (starts && x.type === 'Plan') { plans++; if (!x.ins) unassigned++; }
        if (cl && starts) clashes++;
        var edge = x.type === 'Plan' ? 'border-left:3px dashed #f97316;' : x.type === 'Live' ? 'border-left:3px solid #4f46e5;' : 'border-left:3px dotted #93c5fd;';
        var title = (x.type === 'Live' ? x.code + ' · ' : x.type === 'Plan' ? 'Planned · ' + x.status + ' · ' : 'Old Excel sheet · ') + x.course + ' · ' + (x.slot === 'AM' ? 'First half' : x.slot === 'PM' ? 'Second half' : 'Full day') + ' · ' + fmt(x.start) + '–' + fmt(x.end) + ' · ' + (x.ins || 'no instructor');
        return '<div title="' + esc(title) + '" onclick="IGISched.cvClick(' + x.ix + ')" style="' + edge + 'background:' + k[0] + ';color:' + k[1] + ';border-radius:6px;padding:2px 5px;margin:1px 0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;opacity:' + (starts ? 1 : .75) + ';font-weight:' + (starts ? 700 : 500) + (cl ? ';outline:2px solid #dc2626;outline-offset:-1px' : '') + '">' + (starts ? '▶ ' : '') + esc(x.type === 'Sheet' ? x.short : x.short) + ' · ' + (x.slot === 'FULL' ? 'Full' : x.slot) + ' · ' + (x.ins ? esc(x.ins) : '<span style="color:#b45309">⚠ none</span>') + '</div>';
      }).join('') + '</td>';
    });
    h += '</tr>';
  });
  h += '</tbody></table>';
  document.getElementById('sc-grid').innerHTML = h;
  document.getElementById('sc-sum').innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12.5px">' +
    '<span style="background:#fff7ed;color:#9a3412;border-radius:8px;padding:5px 10px"><b>' + plans + '</b> planned batches in this period</span>' +
    '<span style="background:' + (unassigned ? '#fef3c7' : '#f0fdf4') + ';border-radius:8px;padding:5px 10px"><b>' + unassigned + '</b> without an instructor</span>' +
    '<span style="background:' + (clashes ? '#fee2e2' : '#f0fdf4') + ';border-radius:8px;padding:5px 10px"><b>' + clashes + '</b> with an instructor clash</span></div>';
}
function cvClick(ix) {
  var x = S.cv.items[ix]; if (!x) return;
  if (x.type === 'Plan') return planForm({ id: x.id });
  if (x.type === 'Live') return toast(x.code + ' is a real portal batch. Change it on the batch itself.');
  if (!canEdit()) return;
  var row = courseRow(x.course);
  planForm({ centre: x.centre, course: x.course, start: x.start, slot: x.slot, instructor: x.ins, weeks: Math.max(1, Math.round(((D(x.end) - D(x.start)) / 86400000 + 3) / 7)) || weeksFor(row, x.start), note: 'From the old sheet: ' + x.short, convertIds: x.ids });
}
function cvExport() {
  if (!window.XLSX || !S.cv) return toast('Not ready yet. Try again in a moment.', 'error');
  var aoa = [['Week of'].concat(CENTRES)], items = S.cv.items || cvItems();
  for (var wk = S.cv.from; wk <= S.cv.to; wk = addDays(wk, 7)) {
    var fri = addDays(wk, 4);
    aoa.push([wk].concat(CENTRES.map(function (c) {
      return items.filter(function (x) { return x.centre === c && x.start <= fri && x.end >= wk; }).map(function (x) {
        return (x.start >= wk && x.start <= addDays(wk, 6) ? '▶ ' : '') + (x.type === 'Live' ? x.code : x.short) + ' ' + x.slot + ' ' + (x.ins || '(no instructor)') + (x.type === 'Plan' ? ' [plan]' : x.type === 'Sheet' ? ' [sheet]' : '');
      }).join('\n');
    })));
  }
  var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 11 }].concat(CENTRES.map(function () { return { wch: 28 }; }));
  var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Timetable');
  XLSX.writeFile(wb, 'IGI_Timetable_' + S.cvFrom + '_to_' + S.cvTo + '.xlsx');
}

window.IGISched = {
  planForm: planForm, pfCourse: pfCourse, pfEnd: pfEnd, planSave: planSave, planDel: planDel, planDelSeries: planDelSeries, view: setView, cvClick: cvClick, cvExport: cvExport,
  cvRange: function (a, b) { if (a) S.cvFrom = a; if (b) S.cvTo = b; loadCentre(); },
  mount: mount, cell: cellOpen, close: close, add: add, upd: upd, del: del, delRun: delRun, assign: assign, free: free, freeRun: freeRun, people: people, pSave: pSave, exportX: exportX,
  shift: function (n) { var d = D(S.month); d.setUTCMonth(d.getUTCMonth() + n); S.month = iso(d); load(); },
  today: function () { S.month = monthStart(todayIST()); S.scrollToday = true; load(); },
  only: function (n) { S.only = n || null; draw(); },
  we: function (on) { S.weekends = !!on; try { localStorage.setItem('igi_sched_we', on ? '1' : '0'); } catch (e) {} draw(); }
};
})();
