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
var S = { freeze: true, months: 4, month: null, weekends: false, only: null, data: null, cells: null, me: '', view: 'sheet', cvFrom: '2027-01', cvTo: '2028-03' };
var KINDS = ['Class', 'Leave', 'Event', 'Training', 'Travel', 'Other'];
var KC = { Live: ['#eef2ff', '#1e1b4b'], Co: ['#fff', '#3730a3'], Plan: ['#fff7ed', '#9a3412'], Sheet: ['#eff6ff', '#1e40af'], Class: ['#dbeafe', '#1e3a8a'], Leave: ['#fee2e2', '#991b1b'], Event: ['#fef3c7', '#92400e'], Training: ['#dcfce7', '#166534'], Travel: ['#ede9fe', '#5b21b6'], Other: ['#f1f5f9', '#334155'] };
var SLOT = { 'First Half': 'AM', 'Second Half': 'PM', 'Full Day': 'FULL' };
var BTN = 'background:#0d1b2e;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-weight:700;font-size:12px;cursor:pointer;font-family:inherit';
var BTN2 = 'background:#fff;color:#0d1b2e;border:1px solid #cbd5e1;border-radius:8px;padding:5px 10px;font-weight:600;font-size:12px;cursor:pointer;font-family:inherit';
var INP = 'padding:5px 7px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;font-family:inherit;width:100%;box-sizing:border-box';
var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function toast(m, t) { if (window.showToast) showToast(m, t); else alert(m); }
function call(action, args, cb) { var p = { action: action }; for (var k in args) p[k] = args[k]; gasGet(p, function (e, d) { cb(e || (d && d.status !== 'ok' ? new Error((d && d.reason) || 'failed') : null), d); }); }
function iso(d) { return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
function D(s) { return new Date(s + 'T00:00:00Z'); }
function addDays(s, n) { var d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
function dow(s) { return D(s).getUTCDay(); }
function todayIST() { return iso(new Date(Date.now() + 330 * 60000)); }
function addMonths(s, n) { var d = D(monthStart(s)); d.setUTCMonth(d.getUTCMonth() + n); return iso(d); }
function rangeLabel() { var a = D(S.month), b = D(addMonths(S.month, S.months - 1)), f = function (d, y) { return d.toLocaleDateString('en-IN', { month: 'short', year: y ? 'numeric' : undefined, timeZone: 'UTC' }); }; return S.months === 1 ? monthLabel(S.month) : f(a, a.getUTCFullYear() !== b.getUTCFullYear()) + ' – ' + f(b, true); }
function monthStart(s) { return s.slice(0, 8) + '01'; }
function monthEnd(s) { var d = D(monthStart(s)); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return iso(d); }
function monthLabel(s) { return D(s).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }
function fmt(s) { return D(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }); }
function canEdit() { return !!S.editable; }

function mount(id, opts) {
  S.root = document.getElementById(id); if (!S.root) return;
  opts = opts || {}; S.me = opts.me || ''; S.editable = opts.canEdit !== false;
  if (!S.month) S.month = monthStart(todayIST());
  try { S.weekends = localStorage.getItem('igi_sched_we') === '1'; var m = +localStorage.getItem('igi_sched_months'); if ([4, 8, 12].indexOf(m) >= 0) S.months = m; if (localStorage.getItem('igi_sched_freeze') === '0') S.freeze = false; S.legend = localStorage.getItem('igi_sched_legend') === '1'; } catch (e) {}
  S.root.innerHTML = '<div id="sc-bar"></div><div id="sc-sum" style="margin:6px 0"></div><div id="sc-hol"></div><div id="sc-grid" style="overflow:auto;max-height:82vh;border:1px solid #e2e8f0;border-radius:12px;background:#fff"></div><div id="sc-modal"></div>';
  if (S.view === 'centre') loadCentre(); else load();
}

function load() {
  var from = monthStart(S.month), to = monthEnd(addMonths(S.month, S.months - 1));
  document.getElementById('sc-grid').innerHTML = '<div class="sub" style="padding:16px">Loading schedule…</div>';
  call('schedGet', { from: from, to: to }, function (e, d) {
    if (e) { document.getElementById('sc-grid').innerHTML = '<div class="sub" style="padding:16px">Could not load the schedule: ' + esc(e.message) + '</div>'; return; }
    S.data = d; S.from = from; S.to = to; build(); draw();
  });
}

/* Who teaches which dates. A dated cover (portal co-instructor in 'cover' mode, or a plan's cover teacher)
   takes the class for those dates: the main instructor is free then and the cover teacher is busy. Joint
   co-teaching keeps both names (the co-instructor is shown only when asked). */
function teachSegs(main, start, end, cover, mode, cf, cu) {
  var out = [];
  if (cover && cover !== main && mode === 'cover' && (cf || cu)) {
    cf = cf && cf > start ? cf : start; cu = cu && cu < end ? cu : end;
    if (main && cf > start) out.push({ who: main, a: start, z: addDays(cf, -1), role: 'Instructor' });
    if (main && cu < end) out.push({ who: main, a: addDays(cu, 1), z: end, role: 'Instructor' });
    if (cf <= cu) out.push({ who: cover, a: cf, z: cu, role: 'Cover' });
  } else {
    if (main) out.push({ who: main, a: start, z: end, role: 'Instructor' });
    if (cover && cover !== main) out.push({ who: cover, a: cf || start, z: cu || end, role: 'Co-instructor (' + (mode || 'cover') + ')', co: true });
  }
  return out;
}
function batchSegs(b, byFull) {
  var key = function (n) { return n && byFull[String(n).trim().toLowerCase()]; };
  return teachSegs(key(b.instructor), b.start_date, b.end_date || addDays(b.start_date, 41), key(b.co_instructor), b.co_instructor_mode || 'cover', b.co_instructor_from, b.co_instructor_until);
}
function planSegs(p) {
  var segs = teachSegs(p.instructor, p.start_date, p.end_date, p.cover_instructor, 'cover', p.cover_from, p.cover_until);
  if (p.co_instructor && p.co_instructor !== p.instructor) segs.push({ who: p.co_instructor, a: p.start_date, z: p.end_date, role: 'Co-instructor (joint)', co: true });
  return segs;
}

/* Merge both sources into cells[instructor][day] = { AM:[], PM:[], FULL:[] } */
function build() { S.cells = buildFor(S.data, S.from, S.to); }
function buildFor(d, FROM, TO) {
  var cells = {}, byFull = {};
  d.instructors.forEach(function (i) { cells[i.name] = {}; if (i.full_name) byFull[i.full_name.trim().toLowerCase()] = i.name; });
  function cell(n, day) { var c = cells[n][day]; if (!c) c = cells[n][day] = { AM: [], PM: [], FULL: [] }; return c; }
  d.batches.forEach(function (b) {
    var slot = SLOT[b.batch_slot] || 'FULL';
    batchSegs(b, byFull).forEach(function (sg) {
      var n = sg.who; if (!n || !cells[n]) return;
      var a = sg.a > FROM ? sg.a : FROM, z = sg.z < TO ? sg.z : TO;
      for (var day = a; day <= z; day = addDays(day, 1)) {
        var w = dow(day); if (w === 0 || w === 6) continue;   // batches run Mon–Fri
        cell(n, day)[slot].push({ live: true, co: !!sg.co, kind: 'Live', label: b.batch_code, slot: slot, role: sg.role, course: b.course, centre: b.centre, start: b.start_date, end: b.end_date, batch: b });
      }
    });
  });
  /* Planned batches: skipped once the real batch exists (matched by code, or same centre + course within 2 weeks). */
  (d.plans || []).forEach(function (pl) {
    if (planMatched(pl, d.batches)) { pl.matched = true; return; }
    pl.matched = false;
    planSegs(pl).forEach(function (sg) {
      var n = sg.who; if (!n || !cells[n]) return;
      var a = sg.a > FROM ? sg.a : FROM, z = sg.z < TO ? sg.z : TO;
      for (var day = a; day <= z; day = addDays(day, 1)) {
        var w = dow(day); if (w === 0 || w === 6) continue;
        var c = cell(n, day), pp = [n, sg.role];
        c[pl.slot].push({ plan: true, planId: pl.id, co: !!sg.co, kind: 'Plan', label: shortOf(pl.course) + ' ' + centreTag(pl.centre, pl.note), slot: pl.slot, role: pp[1], course: pl.course, centre: pl.centre, start: pl.start_date, end: pl.end_date, status: pl.status, note: pl.note });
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
/* Short courses taught INSIDE a running DG/CSG class (2026-12-04, per Sunil): Polished Diamond
   students join DG in weeks 2–4, Rough Diamond in week 1, Small Diamond Assortment in week 5; iRES
   students join CSG in weeks 1–2. Same instructor, same half, same centre = one class, not a clash. */
var INSIDE = { PDG: 'DG', RDG: 'DG', SDA: 'DG', iRES: 'CSG' };
function kidOf(text) {
  var u = String(text || '').toUpperCase();
  if (/POLISHED|\bPDC\b|\bPDG\b|-POL-/.test(u)) return 'PDG';
  if (/ROUGH|\bRDG\b|-RDG-/.test(u)) return 'RDG';
  if (/SMALL DIAMOND|\bSDA\b|-SDA-/.test(u)) return 'SDA';
  if (/IDENTIFICATION OF RES|\bIRES\b|-IDE-/.test(u) && !/\bCS[GP]\b|COLOU?RED/.test(u)) return 'iRES';
  return null;
}
function parentFam(text) { var u = String(text || '').toUpperCase(); return /\bCS[GP]\b|COLOU?RED STONE GRADUATE|-COL-/.test(u) ? 'CSG' : /\bDG\b|DIAMOND GRADUATE|-DG-/.test(u) && !/INTEGRATED/.test(u) ? 'DG' : null; }
function sameCentre(a, b) { return !a || !b || a === b; }
/* does `a` sit inside `b` (or b inside a)? works for cell items and timeline items */
function nests(a, b) {
  var ta = a.ctext || a.course || a.label, tb = b.ctext || b.course || b.label, ca = a.centre || guessCentre(a.label), cb = b.centre || guessCentre(b.label);
  if (!sameCentre(ca, cb)) return false;
  var ka = kidOf(ta), kb = kidOf(tb);
  return (ka && !kb && INSIDE[ka] === parentFam(tb)) || (kb && !ka && INSIDE[kb] === parentFam(ta));
}
function clashOf(items) {   // co-instructor support, and a short course inside its parent class, are not clashes
  var p = items.filter(function (x) { return !x.co; });
  for (var i = 0; i < p.length; i++) for (var j = i + 1; j < p.length; j++) if (!nests(p[i], p[j])) return true;
  return false;
}

function drawBar() {
  var ins = S.data.instructors;
  var h = viewToggle() + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<button style="' + BTN2 + '" onclick="IGISched.shift(-1)">◀</button><b style="min-width:170px;text-align:center;font-size:15px">' + esc(rangeLabel()) + '</b><button style="' + BTN2 + '" onclick="IGISched.shift(1)">▶</button>' +
    '<button style="' + BTN2 + '" onclick="IGISched.today()">This month</button>' +
    '<select style="' + INP + ';width:auto" onchange="IGISched.months(this.value)">' + [4, 8, 12].map(function (n) { return '<option value="' + n + '"' + (n === S.months ? ' selected' : '') + '>Show ' + n + ' months</option>'; }).join('') + '</select>' +
    '<select style="' + INP + ';width:auto" onchange="IGISched.only(this.value)"><option value="">All instructors</option>' + ins.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (S.only === i.name ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('') + '</select>' +
    '<label style="font-size:13px;display:flex;align-items:center;gap:5px"><input type="checkbox"' + (S.weekends ? ' checked' : '') + ' onchange="IGISched.we(this.checked)"> Show Sat/Sun</label>' +
    '<label style="font-size:13px;display:flex;align-items:center;gap:5px"><input type="checkbox"' + (S.showCo ? ' checked' : '') + ' onchange="IGISched.co(this.checked)"> Show co-instructors</label>' +
    '<label style="font-size:13px;display:flex;align-items:center;gap:5px;font-weight:700"><input type="checkbox"' + (S.freeze ? ' checked' : '') + ' onchange="IGISched.freeze(this.checked)"> 📌 Freeze teacher names</label>' +
    '<span style="flex:1"></span>' +
    (canEdit() ? '<button style="' + BTN + '" onclick="IGISched.planForm()">+ Plan a batch</button><button style="' + BTN2 + '" onclick="IGISched.assign()">+ Add booking</button>' : '') +
    '<button style="' + BTN2 + '" onclick="IGISched.free()">🔍 Find a free instructor</button>' +
    '<button style="' + BTN2 + '" onclick="IGISched.exportX()">⬇ Excel</button>' +
    (canEdit() ? '<button style="' + BTN2 + '" onclick="IGISched.people()">👥 Instructors</button>' : '') + '</div>' +
    '';
  document.getElementById('sc-bar').innerHTML = h;
}

function draw() { drawBar(); drawSummary(); if (S.view === 'sheet') drawSheet(); else drawGrid(); applyFreeze(); }
/* Freeze panes (2026-12-04, per Sunil): the grid becomes a full-screen-height scroll box, so the
   teacher names (sheet header row / timeline name column) and the dates stay on screen while you
   scroll through the months. Off = the grid grows with the page as a normal long table. */
function applyFreeze(jump) {
  var g = document.getElementById('sc-grid'); if (!g) return;
  var r = S.root;
  if (S.full) { r.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#fff;padding:8px 12px;overflow:hidden;box-sizing:border-box'; }
  else r.style.cssText = '';
  g.style.overflow = 'auto';
  if (S.freeze) {
    /* fill exactly the rest of the window below the controls, so the whole grid is on screen and
       only the grid scrolls (names and dates stay put) */
    var fit = function () { var top = g.getBoundingClientRect().top; g.style.maxHeight = 'none'; g.style.height = Math.max(420, window.innerHeight - Math.max(top, 0) - 14) + 'px'; };
    fit();
    if (!S.fitBound) { S.fitBound = true; window.addEventListener('resize', function () { if (S.freeze) applyFreeze(); }); }
  } else { g.style.height = ''; g.style.maxHeight = 'none'; }
  if (jump && S.freeze) { g.scrollTop = 0; }
}

/* ── modal ── */
function modal(title, body) {
  document.getElementById('sc-modal').innerHTML = '<div onclick="if(event.target===this)IGISched.close()" style="position:fixed;inset:0;background:rgba(13,27,46,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px"><div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:18px 18px 14px;box-shadow:0 20px 60px rgba(0,0,0,.25)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:16px">' + title + '</b><button style="' + BTN2 + ';padding:4px 10px" onclick="IGISched.close()">✕</button></div>' + body + '</div></div>';
}
function close() { document.getElementById('sc-modal').innerHTML = ''; }

function insOptions(sel) { return S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === sel ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join(''); }
/* Centre picker for every booking pop-up: the 12 centres plus Other for RTT / client sites (2026-12-04, per Sunil). */
var OTHER = 'Other';
function centreOptions(sel) { return CENTRES.map(function (c) { return '<option' + (c === sel ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '<option value="Other"' + (sel === OTHER ? ' selected' : '') + '>Other (RTT / client site)</option>'; }
function centreField(id, sel, place, inp) {
  return '<label>Centre<select id="' + id + '" style="' + INP + '" onchange="var p=document.getElementById(\'' + id + '-pw\');if(p)p.style.display=this.value===\'Other\'?\'\':\'none\';IGISched.nick(this.id.split(\'-\')[0])">' + centreOptions(sel) + '</select></label>' +
    '<label id="' + id + '-pw" style="' + (sel === OTHER ? '' : 'display:none') + '">Client / place (RTT)<input id="' + id + '-place" style="' + INP + '" value="' + esc(place || '') + '" placeholder="e.g. Tanishq, Bandra store" oninput="IGISched.nick(this.id.split(\'-\')[0])"></label>';
}
/* Course dropdown that writes the short name, e.g. DG + Hyderabad → "DG HYD" (2026-12-04, per Sunil). */
function courseOptions(sel) { return '<option value="">— no course (leave / event / other) —</option>' + COURSES.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === sel ? ' selected' : '') + '>' + c[0] + ' · ' + esc(c[1]) + '</option>'; }).join(''); }
/* Duration dropdown (2026-12-04, per Sunil): pick weeks and the end date fills itself (Mon–Fri). */
var DURS = [[0, 'Single day / custom dates'], [1, '1 week'], [2, '2 weeks'], [3, '3 weeks'], [6, '6 weeks'], [7, '7 weeks']];
function durOptions(sel, noDay) { var has = DURS.some(function (d) { return d[0] === +sel; }); return DURS.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === +sel ? ' selected' : '') + '>' + (noDay && !d[0] ? 'Choose…' : d[1]) + '</option>'; }).join('') + (sel && !has ? '<option value="' + sel + '" selected>' + sel + ' weeks</option>' : '') + '<option value="custom">Other number of weeks…</option>'; }
function durPick(el, startId, endId, weeksId) {
  var v = el.value;
  if (v === 'custom') { var n = parseInt(prompt('How many weeks?', '4'), 10); if (!(n > 0 && n < 61)) { el.value = '0'; return; } var o = document.createElement('option'); o.value = n; o.textContent = n + ' weeks'; el.insertBefore(o, el.lastChild); el.value = n; v = n; }
  v = +v; if (weeksId) document.getElementById(weeksId).value = v || '';
  var st = document.getElementById(startId).value; if (v && st) document.getElementById(endId).value = endFor(st, v);
}
function nickFor(short, centre, place) { return short ? short.replace(/-FT$/, ' FT') + ' ' + centreTag(centre, place) : ''; }
function nick(pre) {
  var g = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
  var co = g(pre + '-co'); if (!co) return;
  var ce = g(pre + '-c'), place = g(pre + '-c-place');
  if (!ce && pre === 'ssh') { var sc = selCells()[0]; ce = sc ? homeCentre(sc.name) : 'Mumbai'; }
  var t = document.getElementById(pre === 'ssh' ? 'ssh-text' : 'scf-l'); if (t) t.value = nickFor(co, ce, place);
  var k = document.getElementById(pre === 'ssh' ? 'ssh-kind' : 'scf-k'); if (k) k.value = co === 'CORP' ? 'Training' : 'Class';
  if (pre === 'scf') {
    var sl = document.getElementById('scf-s'), row = courseRow(co); if (sl && row && sl.value === 'FULL' && row[2] !== 'FULL') sl.value = row[2];
    var dd = document.getElementById('scf-d'), wk = weeksFor(row, document.getElementById('scf-f').value);
    if (dd && wk && dd.value === '0') { if (![].some.call(dd.options, function (o) { return +o.value === wk; })) { var o = document.createElement('option'); o.value = wk; o.textContent = wk + ' weeks'; dd.insertBefore(o, dd.lastChild); } dd.value = wk; durPick(dd, 'scf-f', 'scf-t'); }
  }
}
/* Holidays (portal `holidays` table: national for all centres, or one centre). 2026-12-04, per Sunil. */
function holsOn(day, centre, data) {
  return ((data || S.data || {}).holidays || []).filter(function (h) { return h.holiday_date === day && (!centre || h.centre === 'All' || h.centre === centre); });
}
function holName(list) { return list.map(function (h) { return h.name + (h.centre && h.centre !== 'All' ? ' (' + h.centre + ')' : ''); }).join(', '); }
function countHolidayClasses() {
  var n = 0; if (!S.cells) return 0;
  shown().forEach(function (i) {
    ((S.data && S.data.holidays) || []).forEach(function (h) {
      if (h.centre !== 'All' && h.centre !== (i.home_centre || '')) return;
      var c = (S.cells[i.name] || {})[h.holiday_date]; if (!c) return;
      ['AM', 'PM'].forEach(function (sl) { if (c[sl].concat(c.FULL).some(function (x) { return !x.co && isTeaching(x); })) n++; });
    });
  });
  return n;
}
function isTeaching(x) { return x.live || x.plan || (x.kind === 'Class' || x.kind === 'Training'); }
function drawHolidays(data, from, to, classesHit) {
  var el = document.getElementById('sc-hol'); if (!el) return;
  var hs = ((data || {}).holidays || []).filter(function (h) { return h.holiday_date >= from && h.holiday_date <= to; });
  if (!hs.length) { el.innerHTML = ''; return; }
  el.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;padding:3px 8px;margin-bottom:6px;font-size:11.5px;color:#881337;max-height:52px;overflow:auto"><b>🎉 Holidays in view:</b>' +
    hs.map(function (h) { var w = dow(h.holiday_date); return '<span style="background:#fff;border:1px solid #fecdd3;border-radius:999px;padding:2px 9px">' + DOW[w] + ' ' + fmt(h.holiday_date) + ' · ' + esc(h.name) + (h.centre !== 'All' ? ' (' + esc(h.centre) + ')' : '') + (w === 0 || w === 6 ? ' <span style="color:#9f1239;opacity:.7">weekend</span>' : '') + '</span>'; }).join('') +
    (classesHit ? '<span style="margin-left:6px;font-weight:700;color:#be123c">⚠ ' + classesHit + ' class half-day' + (classesHit > 1 ? 's' : '') + ' fall on a holiday (marked 🎉)</span>' : '') + '</div>';
}
function homeCentre(name) { var i = (S.data.instructors || []).filter(function (x) { return x.name === name; })[0]; return (i && i.home_centre) || 'Mumbai'; }
function entryText(x) {
  var c = x.centre, tag = c ? centreTag(c, x.place) : '';
  return tag && String(x.label).toUpperCase().indexOf(String(tag).toUpperCase()) < 0 ? x.label + ' · ' + tag : x.label;
}
function centreTag(c, place) { return c === OTHER ? (place ? place : 'RTT') : (CC[c] || c || ''); }
function slotOptions(sel) { return [['AM', 'First half'], ['PM', 'Second half'], ['FULL', 'Full day']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === sel ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
function kindOptions(sel) { return KINDS.map(function (k) { return '<option' + (k === sel ? ' selected' : '') + '>' + k + '</option>'; }).join(''); }

function cellOpen(name, day, slot) {
  var c = S.cells[name][day] || { AM: [], PM: [], FULL: [] };
  var items = slot === 'FULL' ? c.AM.concat(c.PM, c.FULL) : c[slot].concat(c.FULL);
  var hh = holsOn(day, homeCentre(name));
  var h = (hh.length ? '<div style="background:#fff1f2;border:1px solid #fecdd3;color:#881337;border-radius:8px;padding:6px 10px;margin-bottom:8px;font-size:12.5px">🎉 Holiday: <b>' + esc(holName(hh)) + '</b></div>' : '') + '<div class="sub" style="margin:0 0 8px">' + esc(name) + ' · ' + DOW[dow(day)] + ' ' + fmt(day) + ' · ' + (slot === 'AM' ? 'First half' : slot === 'PM' ? 'Second half' : 'Full day') + '</div>';
  if (items.length) {
    h += items.map(function (x) {
      if (x.plan) return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px">' + chip(x) + '<div style="margin-top:4px;color:#475569">' + esc(x.course) + ' · ' + esc(x.centre) + ' · ' + esc(x.role) + ' · ' + fmt(x.start) + ' to ' + fmt(x.end) + ' · ' + esc(x.status) + '</div>' + (canEdit() ? '<button style="' + BTN2 + ';margin-top:6px" onclick="IGISched.planForm({id:' + x.planId + '})">Edit plan</button>' : '') + '</div>';
      if (x.live) return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px">' + chip(x) + '<div style="margin-top:4px;color:#475569">' + esc(x.course) + ' · ' + esc(x.centre) + ' · ' + esc(x.role) + ' · ' + fmt(x.start) + (x.end ? ' to ' + fmt(x.end) : '') + '<br><i>Portal batch.</i></div>' + (x.batch ? '<button style="' + BTN2 + ';margin-top:6px;margin-right:6px" onclick="IGISched.batchInfo(\'' + esc(x.batch.batch_code) + '\')">Who can see it / delete</button>' : '') + (canEdit() && x.batch ? '<button style="' + BTN2 + ';margin-top:6px" onclick="IGISched.replaceForm(\'' + esc(x.batch.batch_code) + '\',\'' + day + '\')">⇄ Replace teacher for a period</button>' : '') + '</div>';
      return '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px">' + chip(x) +
        (canEdit() ? '<div style="display:grid;grid-template-columns:1fr 110px 110px;gap:6px;margin-top:6px"><input id="sce-l-' + x.id + '" style="' + INP + '" value="' + esc(x.label) + '"><select id="sce-k-' + x.id + '" style="' + INP + '">' + kindOptions(x.kind) + '</select><select id="sce-s-' + x.id + '" style="' + INP + '">' + slotOptions(x.slot) + '</select></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px">' + centreField('sce-c-' + x.id, x.centre || guessCentre(x.label) || homeCentre(name), x.place) + '</div>' +
        '<input id="sce-n-' + x.id + '" style="' + INP + ';margin-top:6px" placeholder="Note (optional)" value="' + esc(x.note || '') + '">' +
        '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><button style="' + BTN + '" onclick="IGISched.upd(' + x.id + ',\'' + esc(name) + '\',\'' + day + '\')">Save</button><button style="' + BTN2 + '" onclick="IGISched.del([' + x.id + '])">Remove this day</button><button style="' + BTN2 + '" onclick="IGISched.delRun(' + x.id + ')">Remove the whole run</button></div>' : '') + '</div>';
    }).join('');
  } else h += '<div class="sub" style="margin-bottom:8px">Free.</div>';
  if (canEdit()) h += '<div style="border-top:1px solid #e2e8f0;margin-top:10px;padding-top:10px"><b style="font-size:13px">Add here</b>' + form({ name: name, from: day, to: day, slot: slot === 'FULL' ? 'FULL' : slot, centre: homeCentre(name) }) + '</div>';
  modal('Schedule', h);
}

function form(v) {
  return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px;font-size:12.5px">' +
    '<label>Instructor<select id="scf-i" style="' + INP + '" onchange="var c=document.getElementById(\'scf-c\');if(c&&!c.dataset.touched)c.value=IGISched.home(this.value);IGISched.nick(\'scf\')">' + insOptions(v.name) + '</select></label>' +
    centreField('scf-c', v.centre || homeCentre(v.name), v.place).replace('<select id="scf-c"', '<select id="scf-c" oninput="this.dataset.touched=1"') +
    '<label style="grid-column:span 2">Course<select id="scf-co" style="' + INP + '" onchange="IGISched.nick(\'scf\')">' + courseOptions(v.course || '') + '</select></label>' +
    '<label>Half<select id="scf-s" style="' + INP + '">' + slotOptions(v.slot || 'AM') + '</select></label>' +
    '<label>Type<select id="scf-k" style="' + INP + '">' + kindOptions(v.kind || 'Class') + '</select></label>' +
    '<label>From<input id="scf-f" type="date" style="' + INP + '" value="' + v.from + '" onchange="var d=document.getElementById(\'scf-d\');if(+d.value)IGISched.dur(d,\'scf-f\',\'scf-t\');else if(document.getElementById(\'scf-t\').value<this.value)document.getElementById(\'scf-t\').value=this.value"></label>' +
    '<label>Duration<select id="scf-d" style="' + INP + '" onchange="IGISched.dur(this,\'scf-f\',\'scf-t\')">' + durOptions(0) + '</select></label>' +
    '<label>To (end date)<input id="scf-t" type="date" style="' + INP + '" value="' + v.to + '" oninput="document.getElementById(\'scf-d\').value=\'0\'"></label>' +
    '<label style="grid-column:1/-1">What (filled in from course + centre, or type leave / event)<input id="scf-l" style="' + INP + '" value="' + esc(v.course ? nickFor(v.course, v.centre || homeCentre(v.name)) : '') + '" placeholder="e.g. DG HYD, Leave, IIJS, Tanishq RTT"></label>' +
    '<label style="grid-column:1/-1">Note<input id="scf-n" style="' + INP + '" placeholder="Optional"></label>' +
    '<label style="grid-column:1/-1;display:flex;gap:6px;align-items:center"><input type="checkbox" id="scf-we"> Include Saturdays (Sundays are never included)</label></div>' +
    '<div style="margin-top:10px"><button style="' + BTN + '" onclick="IGISched.add()">Add to schedule</button></div>';
}
function assign() { var t = todayIST(); modal('Add to schedule', '<div class="sub" style="margin:0">Mon–Fri between the dates. Pick a course and centre and the name fills in (e.g. DG HYD), or type Leave / an event. For a batch the portal should create too, use <b>+ Plan a batch</b>.</div>' + form({ name: S.only || (S.data.instructors[0] || {}).name, from: t, to: t, slot: 'FULL', kind: 'Leave' })); }

function add() {
  var g = function (id) { var e = document.getElementById(id); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
  var n = g('scf-i'), s = g('scf-s'), k = g('scf-k'), f = g('scf-f'), t = g('scf-t'), l = g('scf-l'), note = g('scf-n'), sat = g('scf-we'), ce = g('scf-c'), pl = ce === OTHER ? g('scf-c-place') : '';
  if (ce === OTHER && !pl) return toast('Type the client or place for this RTT / outside booking', 'error');
  if (!l && k === 'Leave') l = 'Leave';
  if (!n || !f || !t || !l) return toast('Instructor, dates and "What" are needed', 'error');
  if (t < f) return toast('"To" is before "From"', 'error');
  var rows = [], clash = [];
  for (var d = f; d <= t; d = addDays(d, 1)) {
    var w = dow(d); if (w === 0 || (w === 6 && !sat && f !== t)) continue;
    rows.push({ instructor: n, day: d, slot: s, label: l, kind: k, note: note || null, centre: ce || null, place: pl || null, created_by: S.me });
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
  var ce = g('sce-c-'), pl = ce === OTHER ? document.getElementById('sce-c-' + id + '-place').value.trim() : '';
  call('schedSave', { id: id, rows: [{ instructor: name, day: day, slot: g('sce-s-'), label: g('sce-l-'), kind: g('sce-k-'), note: g('sce-n-') || null, centre: ce || null, place: pl || null }] }, function (e) {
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
  return '<div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap;align-items:center">' + '<button style="' + (S.full ? BTN : BTN2) + '" onclick="IGISched.full()" title="Use the whole screen (Esc to exit)">' + (S.full ? '✕ Exit full screen' : '⛶ Full screen') + '</button>' + b('sheet', '📋 Sheet (Excel style)') + b('inst', '👤 By instructor (timeline)') + b('centre', '🏫 By centre (timetable)') + '</div>';
}
function setView(v) { S.view = v; if (v === 'centre') loadCentre(); else load(); }

/* ── plan form ── */
function planForm(o) {
  o = o || {};
  var pl = o.id ? findPlan(o.id) : null;
  if (o.id && !pl) return toast('That plan is not loaded. Refresh and try again.', 'error');
  var v = pl ? { centre: pl.centre, course: pl.course, slot: pl.slot, start: pl.start_date, end: pl.end_date, instructor: pl.instructor || '', co: pl.co_instructor || '', cover: pl.cover_instructor || '', cf: pl.cover_from || '', cu: pl.cover_until || '', status: pl.status, code: pl.batch_code || '', note: pl.note || '' }
    : { centre: o.centre || 'Mumbai', course: o.course || 'Diamond Graduate', start: o.start || mondayOf(addDays(todayIST(), 7)), instructor: o.instructor || '', status: 'Planned', note: o.note || '' };
  var row = courseRow(v.course) || COURSES[0];
  if (!pl) { v.slot = o.slot || row[2]; v.weeks = o.weeks || weeksFor(row, v.start); v.end = endFor(v.start, v.weeks); }
  else v.weeks = Math.round(((D(v.end) - D(v.start)) / 86400000 + 3) / 7);
  S.convertIds = o.convertIds || null;
  var ins = '<option value="">— not decided yet —</option>' + S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === v.instructor ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('');
  var co = '<option value="">— none —</option>' + S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === v.co ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('');
  var h = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;font-size:12.5px">' +
    '<label>Centre<select id="spf-centre" style="' + INP + '" onchange="IGISched.pfCentre()">' + centreOptions(v.centre) + '</select></label>' +
    '<label style="grid-column:span 2">Course<select id="spf-course" style="' + INP + '" onchange="IGISched.pfCourse()">' + COURSES.map(function (c) { return '<option value="' + esc(c[1]) + '"' + (c[1] === v.course ? ' selected' : '') + '>' + esc(c[1]) + ' (' + c[0] + ')</option>'; }).join('') + (courseRow(v.course) ? '' : '<option selected>' + esc(v.course) + '</option>') + '</select></label>' +
    '<label>Half<select id="spf-slot" style="' + INP + '">' + slotOptions(v.slot) + '</select></label>' +
    '<label>Starts (Monday)<input id="spf-start" type="date" style="' + INP + '" value="' + v.start + '" onchange="IGISched.pfCourse(true)"></label>' +
    '<label>Duration<select id="spf-wsel" style="' + INP + '" onchange="IGISched.dur(this,\'spf-start\',\'spf-end\',\'spf-weeks\')">' + durOptions(v.weeks || 0, true) + '</select><input id="spf-weeks" type="hidden" value="' + (v.weeks || '') + '"></label>' +
    '<label>Ends<input id="spf-end" type="date" style="' + INP + '" value="' + (v.end || '') + '"></label>' +
    '<label>Instructor<select id="spf-ins" style="' + INP + '">' + ins + '</select></label>' +
    '<label>Co-instructor (joint)<select id="spf-co" style="' + INP + '">' + co + '</select></label>' +
    '<label>Cover teacher (optional)<select id="spf-cov" style="' + INP + '"><option value="">— none —</option>' + S.data.instructors.filter(function (i) { return i.is_active; }).map(function (i) { return '<option' + (i.name === v.cover ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('') + '</select></label>' +
    '<label>Cover from<input id="spf-cf" type="date" style="' + INP + '" value="' + esc(v.cf || '') + '"></label>' +
    '<label>Cover until<input id="spf-cu" type="date" style="' + INP + '" value="' + esc(v.cu || '') + '"></label>' +
    '<label>Status<select id="spf-status" style="' + INP + '">' + ['Planned', 'Confirmed', 'Created'].map(function (x) { return '<option' + (x === v.status ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
    '<label>Batch code (once created)<input id="spf-code" style="' + INP + '" value="' + esc(v.code || '') + '" placeholder="Optional"></label>' +
    '<label style="grid-column:1/-1">Note<input id="spf-note" style="' + INP + '" value="' + esc(v.note || '') + '" placeholder="Optional, e.g. Diwali week off, weekend batch"></label></div>';
  if (!pl) {
    h += '<div id="spf-pairwrap" style="margin-top:10px;font-size:12.5px"></div>' +
      '<div style="margin-top:8px;font-size:12.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="spf-rep"> Repeat back to back, with a gap of</label><input id="spf-gap" type="number" min="0" max="12" style="' + INP + ';width:64px" value="0"> week(s) between batches. Last batch starts by <input id="spf-until" type="date" style="' + INP + ';width:auto" value="2028-03-31"></div>';
    h += '<div style="margin-top:10px;padding:10px 12px;border:1.5px solid #4f46e5;background:#eef2ff;border-radius:10px;font-size:12.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" id="spf-real" checked> Also create the real batch now, so it shows in the counsellor portal</label><span>Counsellor</span><select id="spf-cn" style="' + INP + ';width:auto">' + cnOptions(v.centre) + '</select><span style="color:#475569;width:100%">Untick to keep it as a plan only (no batch code yet). Needs an instructor.</span></div>';
    if (S.convertIds) h += '<label style="display:flex;gap:6px;align-items:center;margin-top:8px;font-size:12.5px"><input type="checkbox" id="spf-conv" checked> Remove the matching ' + S.convertIds.length + ' day(s) from the old Excel sheet so they are not counted twice</label>';
  }
  h += '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button style="' + BTN + '" onclick="IGISched.planSave(' + (pl ? pl.id : 'null') + ')">' + (pl ? 'Save plan' : 'Add plan') + '</button>' +
    (pl && !pl.matched && pl.status !== 'Created' && pl.centre !== OTHER ? '<button style="' + BTN + ';background:#4f46e5" onclick="IGISched.createFromPlan(' + pl.id + ')">🏗 Create batch in portal</button>' : '') +
    (pl ? '<button style="' + BTN2 + '" onclick="IGISched.planDel([' + pl.id + '])">Delete this plan</button>' + (pl.series_id ? '<button style="' + BTN2 + '" onclick="IGISched.planDelSeries(\'' + esc(pl.series_id) + '\',\'' + pl.start_date + '\')">Delete this and later repeats</button>' : '') : '') + '</div>' +
    '<div id="spf-create"></div><div class="sub" style="margin-top:8px">No batch code is needed. When the counsellor creates the real batch (same centre and course, starting within two weeks), this plan steps aside automatically.</div>';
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
  var ws = document.getElementById('spf-wsel'); if (ws) { if (wk && ![].some.call(ws.options, function (o) { return +o.value === wk; })) { var o = document.createElement('option'); o.value = wk; o.textContent = wk + ' weeks'; ws.insertBefore(o, ws.lastChild); } ws.value = wk ? String(wk) : '0'; }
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
  var base = { centre: g('centre'), course: g('course'), slot: g('slot'), start_date: g('start'), end_date: g('end'), instructor: g('ins') || null, co_instructor: g('co') || null, cover_instructor: g('cov') || null, cover_from: g('cf') || null, cover_until: g('cu') || null, status: g('status'), batch_code: g('code') || null, note: g('note') || null, created_by: S.me };
  if (base.cover_instructor && (!base.cover_from || !base.cover_until)) return toast('Give the cover teacher a from and until date', 'error');
  if (base.cover_instructor && (base.cover_from > base.cover_until || base.cover_from < base.start_date || base.cover_until > base.end_date)) return toast('The cover dates must fall inside the batch dates', 'error');
  if (base.cover_instructor && base.cover_instructor === base.instructor) return toast('The cover teacher is the same as the instructor', 'error');
  if (!base.cover_instructor) { base.cover_from = null; base.cover_until = null; }
  if (base.centre === OTHER && !base.note) return toast('For Other / RTT, type the client or place in Note', 'error');
  var real = !id && g('real') && base.centre !== OTHER, cn = g('cn');
  if (real && !base.instructor) return toast('Pick an instructor to create the real batch (or untick "Also create the real batch")', 'error');
  if (real && !cn) return toast('Pick the counsellor for the batch', 'error');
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
            if (it.some(function (x) { return !nests(x, { course: r.course, centre: r.centre }); })) hit++;
          }
          if (hit) msgs.push(n + (ix ? ' (co)' : '') + ': ' + hit + ' day(s) already booked during ' + shortOf(r.course) + ' ' + (CC[r.centre] || r.centre) + ' from ' + fmt(r.start_date));
        });
      });
    }
    if (!e) rows.forEach(function (r) {
      var hh = (d.holidays || []).filter(function (h) { var w = dow(h.holiday_date); return w !== 0 && w !== 6 && h.holiday_date >= r.start_date && h.holiday_date <= r.end_date && (h.centre === 'All' || h.centre === r.centre); });
      if (hh.length) msgs.push('🎉 ' + shortOf(r.course) + ' ' + (CC[r.centre] || r.centre) + ' from ' + fmt(r.start_date) + ' has ' + hh.length + ' holiday' + (hh.length > 1 ? 's' : '') + ' inside: ' + hh.map(function (h) { return fmt(h.holiday_date) + ' ' + h.name; }).join(', ') + ' — you may want to extend the end date');
    });
    if (msgs.length && !confirm('Heads up:\n\n' + msgs.slice(0, 8).join('\n') + (msgs.length > 8 ? '\n…and ' + (msgs.length - 8) + ' more' : '') + '\n\nSave anyway?')) return;
    call('schedPlanSave', id ? { id: id, rows: rows } : { rows: rows }, function (e2, sv) {
      if (e2) return toast('Could not save: ' + e2.message, 'error');
      var after = function () {
        if (!real) { toast(id ? 'Plan saved' : 'Added ' + rows.length + ' planned batch' + (rows.length > 1 ? 'es' : '')); close(); refresh(); return; }
        var list = (sv && sv.rows) || [], done = [], fail = [];
        modal('Creating batches', '<div id="spf-prog" class="sub">Creating 0 of ' + list.length + '…</div>');
        (function next(i) {
          if (i >= list.length) {
            document.getElementById('spf-prog').innerHTML = '<b>' + done.length + ' batch' + (done.length === 1 ? '' : 'es') + ' created</b> and visible in the ' + esc(base.centre) + ' counsellor portal: ' + esc(done.join(', ')) +
              (fail.length ? '<div style="color:#b91c1c;margin-top:8px">Not created (kept as plans): ' + esc(fail.join('; ')) + '</div>' : '') + '<div id="spf-vis" class="sub" style="margin-top:8px">Checking where they are visible…</div><div style="margin-top:12px"><button style="' + BTN + '" onclick="IGISched.close()">Done</button></div>';
            verifyCreated(done, document.getElementById('spf-vis')); refresh(); return;
          }
          document.getElementById('spf-prog').textContent = 'Creating ' + (i + 1) + ' of ' + list.length + '…';
          createReal(list[i], null, cn, function (err, code) { if (err) fail.push(shortOf(list[i].course) + ' ' + fmt(list[i].start_date) + ': ' + err); else done.push(code); next(i + 1); });
        })(0);
      };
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
    '';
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
    if (clashOf(it)) return true;
  }
  return false;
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


/* ── Create the real batch from a plan (2026-12-04, per Sunil) ───────────────────────────────────────
   Same calls the counsellor's Create Batch form makes (getBatchCode → createBatch → assignInstructor,
   then saveCoInstructor as joint teaching), so the batch is indistinguishable from one a counsellor made.
   Created as same-centre, so it is confirmed at once. The plan is then marked Created with the code. */
var PORTAL = { 'DG': 'Diamond Graduate', 'CSG': 'Colored Stone Graduate', 'DG-FT': 'Diamond Graduate', 'CSG-FT': 'Colored Stone Graduate',
  'PDG': 'Polished Diamond Grading', 'SDA': 'Small Diamond Assortment', 'RDG': 'Rough Diamond Graduate', 'iRES': 'Identification of RES',
  'PRL': 'Pearl Grading', 'JP': 'JewelPad Design', 'JPO': 'JewelPad Online', 'JDM': 'Jewelry Design Manual', 'JDC': 'CAD Design',
  'JBE': 'Jewelry Business Essentials', 'GEM-F': 'Gem-A Foundation', 'GEM-D': 'Gem-A Diploma', 'CORP': 'Corporate Programs' };
function portalCourse(pl) {
  var sh = shortOf(pl.course);
  if (sh === 'NAV') return pl.slot === 'FULL' ? 'Navratna Masterclass (5 Full Days)' : 'Navratna Masterclass (10 Half Days)';
  return PORTAL[sh] || null;
}
function fullName(short) { var i = (S.data.instructors || []).filter(function (x) { return x.name === short; })[0]; return i && i.full_name; }
function createFromPlan(id) {
  var pl = findPlan(id); if (!pl) return toast('Plan not found. Refresh and try again.', 'error');
  var box = document.getElementById('spf-create'); if (!box) return;
  var course = portalCourse(pl);
  if (!course) { box.innerHTML = '<div style="color:#b91c1c;font-size:13px;margin-top:8px">' + esc(pl.course) + ' is not a single portal course. For GG, plan and create the DG and CSG batches separately.</div>'; return; }
  if (!pl.instructor || !fullName(pl.instructor)) { box.innerHTML = '<div style="color:#b91c1c;font-size:13px;margin-top:8px">Pick an instructor (with a portal name under 👥 Instructors) and save the plan first. The portal needs an instructor on every batch.</div>'; return; }
  var d = D(pl.start_date), month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase() + String(d.getUTCFullYear()).slice(2);
  box.innerHTML = '<div class="sub" style="margin-top:8px">Getting the next batch code…</div>';
  gasGet({ action: 'getBatchCode', centre: pl.centre, course: course, month: month }, function (e, r) {
    var code = (!e && r && r.batchCode) || '';
    var opts = cnOptions(pl.centre);
    var type = pl.slot === 'FULL' ? 'Full Day' : 'Half Day', slot = pl.slot === 'AM' ? 'First Half' : pl.slot === 'PM' ? 'Second Half' : 'Full Day';
    box.innerHTML = '<div style="border:1.5px solid #4f46e5;background:#eef2ff;border-radius:12px;padding:12px;margin-top:10px;font-size:13px">' +
      '<b>Create this batch in the portal</b><div style="margin:6px 0 8px;color:#334155">' + esc(course) + ' · ' + type + ' · ' + slot + ' · ' + esc(pl.centre) + '<br>' + fmt(pl.start_date) + ' to ' + fmt(pl.end_date) + ' · ' + esc(fullName(pl.instructor)) + (pl.co_instructor && fullName(pl.co_instructor) ? ' with ' + esc(fullName(pl.co_instructor)) + ' (joint)' : '') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label>Batch code<input id="spc-code" style="' + INP + '" value="' + esc(code) + '"></label><label>Counsellor<select id="spc-cn" style="' + INP + '">' + opts + '</select></label></div>' +
      '<div style="margin-top:8px;color:#475569;font-size:12px">It appears in the counsellor\'s batches straight away and students can be enrolled. Sessions start on the start date.</div>' +
      '<div style="margin-top:10px"><button id="spc-go" style="' + BTN + '" onclick="IGISched.createGo(' + pl.id + ')">Create batch</button></div></div>';
  });
}
function cnOptions(centre) {
  var cs = (S.data && S.data.counsellors) || [], def = defaultCounsellor(centre);
  var mine = cs.filter(function (c) { return String(c.centres || '').split(',').map(function (x) { return x.trim(); }).indexOf(centre) >= 0; });
  var rest = cs.filter(function (c) { return mine.indexOf(c) < 0; });
  return mine.map(function (c) { return '<option' + (c.name === def ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + (rest.length ? '<option disabled>── other centres ──</option>' + rest.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('') : '');
}
/* the centre's own counsellor first (the one whose home centre it is), else anyone who covers it */
function defaultCounsellor(centre) {
  var cs = (S.data && S.data.counsellors) || [], list = function (c) { return String(c.centres || '').split(',').map(function (x) { return x.trim(); }); };
  var home = cs.filter(function (c) { return list(c)[0] === centre; })[0] || cs.filter(function (c) { return list(c).indexOf(centre) >= 0; })[0];
  return home ? home.name : '';
}
function pfCentre() {
  var c = document.getElementById('spf-centre').value, el = document.getElementById('spf-cn'), real = document.getElementById('spf-real');
  if (el) el.innerHTML = cnOptions(c);
  if (real) { real.disabled = c === OTHER; if (c === OTHER) real.checked = false; }
  var n = document.getElementById('spf-note'); if (n && c === OTHER && !n.value) n.placeholder = 'Client / place, e.g. Tanishq RTT, Bandra store';
}
function createGo(id) {
  var pl = findPlan(id), code = document.getElementById('spc-code').value.trim().toUpperCase(), cn = document.getElementById('spc-cn').value, btn = document.getElementById('spc-go');
  if (!pl || !code) return toast('A batch code is needed', 'error');
  btn.disabled = true; btn.textContent = 'Creating…';
  createReal(pl, code, cn, function (err, c2) {
    if (err) { btn.disabled = false; btn.textContent = 'Create batch'; return toast(err, 'error'); }
    modal('Batch ' + esc(c2) + ' created', '<div id="spf-vis" class="sub">Checking where it is visible…</div><div style="margin-top:12px"><button style="' + BTN + '" onclick="IGISched.close()">Done</button></div>');
    verifyCreated([c2], document.getElementById('spf-vis')); refresh();
  });
}
/* Create the real portal batch for a plan, using the same calls the counsellor's Create Batch form makes.
   Cover teacher → co-instructor in cover mode for those dates; otherwise a joint co-instructor if set. */
function createReal(pl, code, cn, cb) {
  if (pl.centre === OTHER) return cb('RTT / outside bookings stay in the scheduler (no portal centre)');
  var course = portalCourse(pl);
  if (!course) return cb(pl.course + ' has no single portal course (create DG and CSG separately)');
  var ins = fullName(pl.instructor); if (!ins) return cb('no instructor with a portal name');
  var go = function (code) {
    if (!/^[A-Z0-9-]{6,30}$/.test(code)) return cb('the batch code can only have letters, numbers and dashes');
    var p = { action: 'createBatch', batchCode: code, centre: pl.centre, course: course, type: pl.slot === 'FULL' ? 'Full Day' : 'Half Day',
      batchSlot: pl.slot === 'AM' ? 'First Half' : pl.slot === 'PM' ? 'Second Half' : 'Full Day', startDate: pl.start_date, endDate: pl.end_date,
      counselorName: cn || defaultCounsellor(pl.centre), instructor: ins, coInstructor: '', createdByCentre: pl.centre, createdByCounselor: S.me || 'Admin' };
    if (shortOf(pl.course) === 'JBE') p.visitDay = 3;
    gasGet(p, function (e, d) {
      if (e || !d || d.status !== 'ok') return cb(d && d.reason === 'batch_exists' ? 'batch code ' + code + ' already exists' : 'could not create (' + ((d && d.reason) || e) + ')');
      gasGet({ action: 'assignInstructor', batchCode: code, instructor: ins }, function () {
        var finish = function () {
          call('schedPlanSave', { id: pl.id, rows: [{ centre: pl.centre, course: pl.course, slot: pl.slot, start_date: pl.start_date, end_date: pl.end_date, instructor: pl.instructor, co_instructor: pl.co_instructor, cover_instructor: pl.cover_instructor, cover_from: pl.cover_from, cover_until: pl.cover_until, status: 'Created', batch_code: code, note: pl.note }] }, function () { cb(null, code); });
        };
        var cov = pl.cover_instructor && fullName(pl.cover_instructor), co = pl.co_instructor && fullName(pl.co_instructor);
        if (cov) gasGet({ action: 'saveCoInstructor', batchCode: code, coInstructor: cov, coInstructorMode: 'cover', coInstructorFrom: pl.cover_from, coInstructorUntil: pl.cover_until }, finish);
        else if (co) gasGet({ action: 'saveCoInstructor', batchCode: code, coInstructor: co, coInstructorMode: 'joint' }, finish);
        else finish();
      });
    });
  };
  if (code) return go(code);
  var d = D(pl.start_date), month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase() + String(d.getUTCFullYear()).slice(2);
  gasGet({ action: 'getBatchCode', centre: pl.centre, course: course, month: month }, function (e, r) {
    if (e || !r || !r.batchCode) return cb('could not get a batch code');
    go(r.batchCode);
  });
}

/* Who can see a real batch, using the same rules the portals use (2026-12-04, per Sunil):
   counsellor portal = every counsellor whose centres include the batch's centre (My Batches);
   instructor portal = the main instructor always (future batches too), a cover only inside its dates. */
function visibilityHTML(b) {
  var cs = ((S.data && S.data.counsellors) || []).filter(function (c) { return String(c.centres || '').split(',').map(function (x) { return x.trim(); }).indexOf(b.centre) >= 0; }).map(function (c) { return c.name; });
  var ok = '<span style="color:#15803d;font-weight:800">✓</span> ', bad = '<span style="color:#b91c1c;font-weight:800">✗</span> ';
  var lines = [];
  lines.push((cs.length ? ok : bad) + '<b>Counsellor portal</b> (' + esc(b.centre) + ' → My Batches): ' + (cs.length ? esc(cs.join(', ')) : 'no counsellor is set up for ' + esc(b.centre)) + ' · created by ' + esc(b.counselor || b.created_by_counselor || '—'));
  lines.push((b.instructor ? ok : bad) + '<b>Instructor portal</b> (My Batches): ' + (b.instructor ? esc(b.instructor) : 'no instructor — it will not show in any instructor portal'));
  if (b.co_instructor) lines.push(ok + '<b>Co-instructor</b> ' + esc(b.co_instructor) + (b.co_instructor_mode === 'joint' ? ' (joint, sees it throughout)' : ' (cover' + (b.co_instructor_from ? ' — sees it from ' + fmt(b.co_instructor_from) : '') + (b.co_instructor_until ? ' until ' + fmt(b.co_instructor_until) : '') + ')'));
  lines.push('<span style="color:#475569">Students can be enrolled from ' + (b.start_date > todayIST() ? 'now (it starts ' + fmt(b.start_date) + ')' : 'now') + '. Classes appear for the instructor on each class day from ' + fmt(b.start_date) + '.</span>');
  return '<div style="margin-top:10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:8px 10px;font-size:12.5px;line-height:1.7">' + lines.join('<br>') + '</div>';
}
/* After creating, read the batches back from the database and show where each one is visible. */
function verifyCreated(codes, box) {
  if (!codes.length) return;
  var plans = (S.data.plans || []), lo = '2100-01-01', hi = '1900-01-01';
  codes.forEach(function (c) { var p = plans.filter(function (x) { return x.batch_code === c; })[0]; if (p) { lo = p.start_date < lo ? p.start_date : lo; hi = p.end_date > hi ? p.end_date : hi; } });
  if (lo > hi) { lo = todayIST(); hi = addDays(lo, 900); }
  call('schedGet', { from: lo, to: hi }, function (e, d) {
    if (e || !d) return;
    if (d.counsellors) S.data.counsellors = d.counsellors;
    box.innerHTML = codes.map(function (c) {
      var b = (d.batches || []).filter(function (x) { return x.batch_code === c; })[0];
      return '<div style="margin-top:8px"><b>' + esc(c) + '</b>' + (b ? visibilityHTML(b) : '<div style="color:#b91c1c">⚠ Not found in the portal yet — refresh in a minute; if it is still missing, create it again.</div>') + '</div>';
    }).join('');
  });
}

/* ── Delete a real batch from the scheduler, with a warning when students are already in it ──
   Uses the portal's own admin deleteBatch (same cascade as the admin batch screen). */
function deleteBatchForm(code) {
  var b = findBatch(code); if (!b) return toast('Batch not loaded. Refresh and try again.', 'error');
  modal('Delete batch ' + esc(code), '<div id="sdb" class="sub">Checking who is enrolled…</div>');
  gasGet({ action: 'schedBatchCheck', batchCode: code }, function (e, d) {
    var box = document.getElementById('sdb'); if (!box) return;
    if (e || !d || d.status !== 'ok') { box.innerHTML = 'Could not check the batch. Try again.'; return; }
    var n = d.students.length, h = '<div style="font-size:13px;line-height:1.6"><b>' + esc(code) + '</b> · ' + esc(b.course) + ' · ' + esc(b.centre) + ' · ' + fmt(b.start_date) + (b.end_date ? '–' + fmt(b.end_date) : '') + '</div>';
    if (n || d.fees) {
      h += '<div style="background:#fef2f2;border:1.5px solid #ef4444;border-radius:10px;padding:10px 12px;margin-top:10px;font-size:13px;color:#7f1d1d">' +
        '<b>⚠ ' + n + ' student' + (n === 1 ? ' is' : 's are') + ' enrolled in this batch</b>' + (n ? ': ' + esc(d.students.slice(0, 12).map(function (s) { return s.name; }).join(', ')) + (n > 12 ? ' and ' + (n - 12) + ' more' : '') : '') +
        (d.fees ? '<br>' + d.fees + ' fee record' + (d.fees > 1 ? 's' : '') + ' are linked to it.' : '') + (d.sessions ? '<br>' + d.sessions + ' class session' + (d.sessions > 1 ? 's' : '') + ' (with attendance) will be deleted.' : '') +
        '<br><br>Better: move the students to another batch first (counsellor portal → Move student), then delete.</div>' +
        '<label style="display:flex;gap:6px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" id="sdb-keep" checked> Keep the student profiles (only remove them from this batch)</label>' +
        '<label style="display:block;margin-top:10px;font-size:12.5px">Type the batch code <b>' + esc(code) + '</b> to confirm<input id="sdb-type" style="' + INP + '" autocomplete="off"></label>';
    } else {
      h += '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:8px 10px;margin-top:10px;font-size:13px">No students enrolled' + (d.sessions ? ' · ' + d.sessions + ' class session' + (d.sessions > 1 ? 's' : '') + ' will also be removed' : '') + '. Safe to delete.</div>';
    }
    var linked = ((S.data && S.data.plans) || []).filter(function (p) { return p.batch_code === code; });
    if (linked.length) h += '<label style="display:flex;gap:6px;align-items:center;margin-top:8px;font-size:13px"><input type="checkbox" id="sdb-plan" checked> Also remove its plan from the scheduler (untick to keep it as a plan without a code)</label>';
    h += '<div style="margin-top:12px;display:flex;gap:8px"><button style="' + BTN + ';background:#b91c1c" onclick="IGISched.deleteBatchGo(\'' + esc(code) + '\',' + (n || d.fees ? 1 : 0) + ')">Delete batch</button><button style="' + BTN2 + '" onclick="IGISched.close()">Cancel</button></div>';
    box.outerHTML = h;
  });
}
function deleteBatchGo(code, hasStudents) {
  if (hasStudents) {
    var t = (document.getElementById('sdb-type').value || '').trim().toUpperCase();
    if (t !== code.toUpperCase()) return toast('Type the batch code exactly to confirm', 'error');
  }
  var keep = !document.getElementById('sdb-keep') || document.getElementById('sdb-keep').checked;
  var dropPlan = document.getElementById('sdb-plan') && document.getElementById('sdb-plan').checked;
  var linked = ((S.data && S.data.plans) || []).filter(function (p) { return p.batch_code === code; });
  gasGet({ action: 'deleteBatch', batchCode: code, isAdmin: 'true', keepStudents: keep ? 'true' : 'false' }, function (e, d) {
    if (e || !d || d.status !== 'ok') return toast('Could not delete: ' + ((d && (d.message || d.reason)) || e), 'error');
    var done = function () { toast('Batch ' + code + ' deleted'); close(); refresh(); };
    if (!linked.length) return done();
    if (dropPlan) call('schedPlanDelete', { ids: linked.map(function (p) { return p.id; }) }, done);
    else { var p = linked[0]; call('schedPlanSave', { id: p.id, rows: [{ centre: p.centre, course: p.course, slot: p.slot, start_date: p.start_date, end_date: p.end_date, instructor: p.instructor, status: 'Planned', batch_code: null, note: p.note }] }, done); }
  });
}

/* ── Replace the teacher of a real batch for a period (portal co-instructor, cover mode, with dates) ── */
function replaceForm(code, from, to) {
  var b = findBatch(code); if (!b) return toast('Batch not loaded. Refresh and try again.', 'error');
  from = from && from > b.start_date ? from : (todayIST() > b.start_date ? mondayOf(todayIST()) : b.start_date);
  to = to || addDays(from, 4); if (b.end_date && to > b.end_date) to = b.end_date;
  var opts = S.data.instructors.filter(function (i) { return i.is_active && i.full_name && i.full_name !== b.instructor; }).map(function (i) { return '<option value="' + esc(i.full_name) + '">' + esc(i.name) + '</option>'; }).join('');
  modal('Replace the teacher for a period', '<div style="font-size:13px;margin-bottom:8px"><b>' + esc(b.batch_code) + '</b> · ' + esc(b.course) + ' · ' + esc(b.centre) + '<br>Current teacher: <b>' + esc(b.instructor || '—') + '</b></div>' +
    (b.co_instructor ? '<div style="background:#fef3c7;border-radius:8px;padding:8px 10px;font-size:12.5px;margin-bottom:8px">This batch already has ' + esc(b.co_instructor) + ' as co-instructor (' + esc(b.co_instructor_mode || 'cover') + '). A batch holds one co-instructor, so this replaces that.</div>' : '') +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;font-size:12.5px"><label>Replacement teacher<select id="srp-who" style="' + INP + '">' + opts + '</select></label><label>From<input id="srp-f" type="date" style="' + INP + '" value="' + from + '"></label><label>Until<input id="srp-t" type="date" style="' + INP + '" value="' + to + '"></label></div>' +
    '<div class="sub" style="margin-top:8px">The replacement takes attendance and teaches those days; ' + esc(b.instructor || 'the main teacher') + ' is back the day after. Sessions not yet taught in that window switch to the replacement.</div>' +
    '<div style="margin-top:12px"><button style="' + BTN + '" onclick="IGISched.replaceGo(\'' + esc(b.batch_code) + '\')">Replace for these dates</button>' + (b.co_instructor ? ' <button style="' + BTN2 + '" onclick="IGISched.replaceClear(\'' + esc(b.batch_code) + '\')">Remove the current cover</button>' : '') + '</div>');
}
function findBatch(code) {
  var pools = [S.data && S.data.batches, S.cv && S.cv.data && S.cv.data.batches];
  for (var i = 0; i < pools.length; i++) { var f = (pools[i] || []).filter(function (b) { return b.batch_code === code; })[0]; if (f) return f; }
  return null;
}
function replaceGo(code) {
  var b = findBatch(code), who = document.getElementById('srp-who').value, f = document.getElementById('srp-f').value, t = document.getElementById('srp-t').value;
  if (!who || !f || !t || t < f) return toast('Pick the teacher and a valid date range', 'error');
  if (f < b.start_date || (b.end_date && t > b.end_date)) return toast('The dates must fall inside the batch (' + fmt(b.start_date) + '–' + (b.end_date ? fmt(b.end_date) : 'open') + ')', 'error');
  gasGet({ action: 'saveCoInstructor', batchCode: code, coInstructor: who, coInstructorMode: 'cover', coInstructorFrom: f, coInstructorUntil: t }, function (e, d) {
    if (e || !d || d.status !== 'ok') return toast('Could not save the replacement', 'error');
    toast(who + ' covers ' + code + ' from ' + fmt(f) + ' to ' + fmt(t)); close(); refresh();
  });
}
function replaceClear(code) {
  if (!confirm('Remove the current co-instructor / cover from ' + code + '?')) return;
  gasGet({ action: 'saveCoInstructor', batchCode: code, coInstructor: '' }, function (e, d) {
    if (e || !d || d.status !== 'ok') return toast('Could not remove it', 'error');
    toast('Cover removed'); close(); refresh();
  });
}

/* ── Timeline rendering (2026-12-04 rev 3, per Sunil: the per-day chips were confusing) ─────────────
   Each batch, plan, leave or event is ONE bar across its dates. Colour = course (DG blue, CSG green,
   other courses purple, leave red, events amber). Style = source: solid = real portal batch,
   dashed white = planned batch, dotted pale = from the old Excel sheet. Each row has a First-half
   lane on top and a Second-half lane below; a full-day item spans both. Overlaps stack and turn red. */
var FAM = {
  DG: ['#dbeafe', '#2563eb', '#1e3a8a'], CSG: ['#dcfce7', '#16a34a', '#14532d'], OTHER: ['#f3e8ff', '#9333ea', '#581c87'],
  Leave: ['#fee2e2', '#ef4444', '#7f1d1d'], Event: ['#fef9c3', '#ca8a04', '#713f12'], Training: ['#fef9c3', '#ca8a04', '#713f12'], Travel: ['#fef9c3', '#ca8a04', '#713f12'], Other: ['#f1f5f9', '#64748b', '#334155']
};
var LANE = 24, GAP = 3;
function famOf(text, kind) {
  if (kind && kind !== 'Class' && FAM[kind]) return kind;
  var u = String(text || '').toUpperCase();
  if (/\bCS[GP]\b|COLOU?RED STONE|\bCOL\b|-COL-/.test(u)) return 'CSG';
  if (/\bDG\b|DIAMOND GRADUATE|-DG-|-DIA-/.test(u)) return 'DG';
  return 'OTHER';
}
function barStyle(it) {
  var f = FAM[it.fam] || FAM.OTHER, s;
  if (it.src === 'plan') s = 'background:#fff;border:1.5px dashed ' + f[1] + ';color:' + f[2] + ';';
  else if (it.src === 'sheet') s = 'background:' + f[0] + ';border:1.5px dotted ' + f[1] + ';color:' + f[2] + ';opacity:.8;';
  else s = 'background:' + f[0] + ';border:1px solid ' + f[1] + ';border-left:4px solid ' + f[1] + ';color:' + f[2] + ';';
  if (it.co) s += 'opacity:.55;';
  if (it.clash) s += 'box-shadow:0 0 0 2px #dc2626;';
  return s;
}
/* place items into tracks; each track = AM line + PM line; FULL needs both */
function stack(items, noClash) {
  var tracks = [];
  items.forEach(function (it) {   // a short course inside a running DG/CSG class rides inside the parent bar
    it.inside = null; var k = kidOf(it.ctext); if (!k || it.co) return;
    it.inside = items.filter(function (p) { return p !== it && !p.co && !kidOf(p.ctext) && parentFam(p.ctext) === INSIDE[k] && sameCentre(p.centre, it.centre) && (!it.inst || !p.inst || it.inst === p.inst) && p.a <= it.z && p.z >= it.a && (p.slot === it.slot || p.slot === 'FULL' || it.slot === 'FULL'); })[0] || null;
    if (it.inside) it.inside.hasKid = true;
  });
  var main = items.filter(function (it) { return !it.inside; });
  main.sort(function (a, b) { return a.a - b.a || (b.z - b.a) - (a.z - a.a); });
  main.forEach(function (it) {
    var need = it.slot === 'FULL' ? ['AM', 'PM'] : [it.slot];
    for (var t = 0; ; t++) {
      var tr = tracks[t] || (tracks[t] = { AM: [], PM: [] });
      var ok = need.every(function (l) { return tr[l].every(function (o) { return o.z < it.a || o.a > it.z; }); });
      if (ok) { need.forEach(function (l) { tr[l].push(it); }); it.track = t; return; }
    }
  });
  items.forEach(function (it) { if (it.inside) it.track = it.inside.track; });
  /* clash = overlaps another primary (non co-instructor) item in the same half, unless one sits inside the other */
  items.forEach(function (it) {
    it.clash = false;
    if (noClash || it.co || it.inside) return;
    it.clash = main.some(function (o) {
      if (o === it || o.co || o.z < it.a || o.a > it.z || nests(o, it)) return false;
      return o.slot === 'FULL' || it.slot === 'FULL' || o.slot === it.slot;
    });
  });
  return Math.max(1, tracks.length);
}
function renderTimeline(opts) {
  /* opts: cols [{key,label,sub,shade,today,first}], colW, rows [{key,label,sub,items:[{a,z,slot,text,title,src,fam,co,click}]}], onEmpty(rowKey,colIdx,slot) name */
  var W = opts.colW, n = opts.cols.length, LW = 132;
  var h = '<div style="position:relative;min-width:' + (LW + n * W) + 'px">';
  /* header */
  /* month band: one block per run of columns sharing a month */
  var groups = []; opts.cols.forEach(function (c) { var g = c.group || ''; if (groups.length && groups[groups.length - 1].g === g) groups[groups.length - 1].n++; else groups.push({ g: g, n: 1 }); });
  h += '<div style="position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid #e2e8f0"><div style="display:flex"><div style="width:' + LW + 'px;flex:none;position:sticky;left:0;background:#fff;z-index:6"></div>' +
    groups.map(function (g, gi) { return '<div style="width:' + g.n * W + 'px;flex:none;box-sizing:border-box;padding:5px 6px 0;font-size:11.5px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;' + (gi ? 'border-left:1.5px solid #94a3b8' : '') + '">' + esc(g.g) + '</div>'; }).join('') + '</div>';
  h += '<div style="display:flex"><div style="width:' + LW + 'px;flex:none;position:sticky;left:0;background:#fff;z-index:6;padding:2px 8px 6px;font-size:11px;color:#64748b;display:flex;align-items:flex-end">' + esc(opts.corner || '') + '</div>';
  opts.cols.forEach(function (c) {
    h += '<div' + (c.hol ? ' title="🎉 ' + esc(c.hol) + '"' : '') + ' style="width:' + W + 'px;flex:none;text-align:center;font-size:10.5px;line-height:1.25;padding:4px 0;color:' + (c.hol ? '#be123c' : c.today ? '#b45309' : '#475569') + ';font-weight:' + (c.today || c.hol ? 800 : 500) + ';background:' + (c.hol ? '#ffe4e6' : c.today ? '#fffbeb' : c.shade ? '#f8fafc' : '#fff') + (c.first ? ';border-left:1.5px solid #94a3b8' : '') + ';overflow:visible;white-space:nowrap">' + (W >= 20 || c.first || c.hol ? esc(c.label) : '&nbsp;') + '<div style="color:' + (c.hol ? '#be123c' : '#94a3b8') + '">' + (c.hol ? '🎉' : W >= 20 ? esc(c.sub || '') : '&nbsp;') + '</div></div>';
  });
  h += '</div></div>';
  /* rows */
  opts.rows.forEach(function (r, ri) {
    var tracks = stack(r.items, opts.noClash), H = tracks * (2 * LANE + GAP) + 6;
    h += '<div style="display:flex;border-bottom:1px solid #eef2f7;background:' + (ri % 2 ? '#fcfdff' : '#fff') + '">' +
      '<div style="width:' + LW + 'px;flex:none;position:sticky;left:0;z-index:3;background:inherit;padding:6px 8px;border-right:1px solid #e2e8f0"><div style="font-weight:700;font-size:13px;color:#0f172a">' + esc(r.label) + '</div><div style="font-size:11px;color:#64748b">' + esc(r.sub || '') + '</div>' +
      '<div style="font-size:9.5px;color:#94a3b8;margin-top:2px">1st half ▸<br>2nd half ▸</div></div>' +
      '<div style="position:relative;height:' + H + 'px;width:' + (n * W) + 'px;flex:none;cursor:' + (canEdit() ? 'copy' : 'default') + '" onclick="IGISched.tlEmpty(event,' + ri + ')">';
    opts.cols.forEach(function (c, ci) { if (c.shade || c.today || c.first || c.hol) h += '<div style="position:absolute;top:0;bottom:0;left:' + ci * W + 'px;width:' + W + 'px;background:' + (c.hol ? 'repeating-linear-gradient(45deg,#ffe4e6 0 4px,#fff1f2 4px 8px)' : c.today ? '#fffbeb' : c.shade ? '#f8fafc' : 'transparent') + (c.first ? ';border-left:1.5px solid #cbd5e1' : '') + ';pointer-events:none"></div>'; });
    for (var t = 0; t < tracks; t++) h += '<div style="position:absolute;left:0;right:0;top:' + (3 + t * (2 * LANE + GAP) + LANE) + 'px;border-top:1px dashed #eef2f7;pointer-events:none"></div>';
    r.items.forEach(function (it, ii) {
      var top = 3 + it.track * (2 * LANE + GAP) + (it.slot === 'PM' ? LANE : 0), hh = (it.slot === 'FULL' ? 2 * LANE : LANE) - 3;
      if (it.inside) {
        var pt = 3 + it.inside.track * (2 * LANE + GAP) + ((it.inside.slot === 'PM' || (it.inside.slot === 'FULL' && it.slot === 'PM')) ? LANE : 0), ph = it.inside.slot === 'FULL' && it.slot === 'FULL' ? 2 * LANE - 3 : LANE - 3;
        var f = FAM[it.fam] || FAM.OTHER;
        h += '<div title="' + esc('Inside the class: ' + it.title) + '" onclick="event.stopPropagation();IGISched.tlClick(' + ri + ',' + ii + ')" style="position:absolute;z-index:2;left:' + (it.a * W + 4) + 'px;width:' + Math.max(18, (it.z - it.a + 1) * W - 9) + 'px;top:' + (pt + ph - 10) + 'px;height:9px;border-radius:4px;background:' + (it.src === 'plan' ? '#fff' : f[1]) + ';border:1px ' + (it.src === 'plan' ? 'dashed ' : 'solid ') + f[1] + ';color:' + (it.src === 'plan' ? f[2] : '#fff') + ';font-size:8px;line-height:8px;font-weight:700;padding:0 4px;white-space:nowrap;overflow:hidden;cursor:pointer;box-sizing:border-box">+ ' + esc(kidOf(it.ctext)) + '</div>';
        return;
      }
      h += '<div title=""' + esc(it.title) + '" onclick="event.stopPropagation();IGISched.tlClick(' + ri + ',' + ii + ')" style="position:absolute;left:' + (it.a * W + 1) + 'px;width:' + ((it.z - it.a + 1) * W - 3) + 'px;top:' + top + 'px;height:' + hh + 'px;border-radius:6px;box-sizing:border-box;padding:0 6px;font-size:11.5px;font-weight:600;display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;cursor:pointer;' + (it.hasKid ? 'padding-bottom:9px;' : '') + barStyle(it) + '">' + it.text + '</div>';
    });
    h += '</div></div>';
  });
  return h + '</div>';
}

/* ── instructor month view ── */
function legendHTML(centreView) {
  if (!S.legend) return '<div style="margin-top:4px;font-size:11.5px"><a href="javascript:void 0" onclick="IGISched.legend(1)" style="color:#475569">ⓘ Show colour key</a></div>';
  return legendFull(centreView) + '<div style="font-size:11.5px"><a href="javascript:void 0" onclick="IGISched.legend(0)" style="color:#475569">Hide colour key</a></div>';
}
function legendFull(centreView) {
  var sw = function (f, src, label) { return '<span style="display:inline-flex;align-items:center;gap:5px"><span style="display:inline-block;width:26px;height:12px;border-radius:3px;' + barStyle({ fam: f, src: src }) + '"></span>' + label + '</span>'; };
  return '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-top:10px;font-size:12px;color:#334155">' +
    sw('DG', 'live', 'Diamond Graduate') + sw('CSG', 'live', 'Colored Stone') + sw('OTHER', 'live', 'Other course') + (centreView ? '' : sw('Leave', 'live', 'Leave') + sw('Event', 'live', 'Event / training / travel')) +
    '<span style="color:#94a3b8">|</span>' + sw('DG', 'live', 'Real batch') + sw('DG', 'plan', 'Planned (no code yet)') + sw('DG', 'sheet', 'From old Excel sheet') +
    '<span style="display:inline-flex;align-items:center;gap:5px"><span style="display:inline-block;width:26px;height:12px;border-radius:3px;background:#fff;box-shadow:0 0 0 2px #dc2626"></span>Double-booked</span></div>';
}
function runsOf(entries) {
  var runs = [], by = {};
  entries.slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; }).forEach(function (e) {
    if (e.hidden) return;
    var k = e.instructor + '|' + e.label + '|' + e.slot + '|' + e.kind + '|' + (e.centre || '') + '|' + (e.place || ''), r = by[k];
    if (r && addDays(r.end, 4) >= e.day && nextWork(r.end) >= e.day) { r.end = e.day; r.ids.push(e.id); return; }
    r = by[k] = { instructor: e.instructor, label: e.label, slot: e.slot, kind: e.kind, start: e.day, end: e.day, ids: [e.id], note: e.note, source: e.source, centre: e.centre || guessCentre(e.label), place: e.place };
    runs.push(r);
  });
  return runs;
}
function nextWork(d) { var n = addDays(d, 1); while (dow(n) === 0 || dow(n) === 6) n = addDays(n, 1); return n; }
function colIndex(cols) {
  var map = {}; cols.forEach(function (c, i) { map[c.key] = i; });
  return function (a, z) {
    var s = a < cols[0].key ? cols[0].key : a, e = z > cols[cols.length - 1].key ? cols[cols.length - 1].key : z;
    while (map[s] === undefined && s <= e) s = addDays(s, 1);
    while (map[e] === undefined && e >= s) e = addDays(e, -1);
    return s > e ? null : [map[s], map[e]];
  };
}
function drawGrid() {
  var d = S.data, ds = days(), today = todayIST();
  var cols = ds.map(function (x, i) { var w = dow(x), hl = holsOn(x, null).filter(function (h) { return h.centre === 'All'; }); return { hol: hl.length ? holName(hl) : '', key: x, label: String(+x.slice(8)), sub: DOW[w].charAt(0), shade: w === 0 || w === 6, today: x === today, first: w === 1 && i > 0, group: monthLabel(x) }; });
  var ix = colIndex(cols), byFull = {};
  d.instructors.forEach(function (i) { if (i.full_name) byFull[i.full_name.trim().toLowerCase()] = i.name; });
  var rows = shown().map(function (ins) { return { key: ins.name, label: ins.name, sub: ins.home_centre || '', items: [] }; }), rowBy = {};
  rows.forEach(function (r) { rowBy[r.key] = r; });
  function push(name, a, z, it) { var r = rowBy[name], p = r && ix(a, z); if (!p) return; it.a = p[0]; it.z = p[1]; r.items.push(it); }
  d.batches.forEach(function (b) {
    var slot = SLOT[b.batch_slot] || 'FULL', sh = shortOf(b.course), end = b.end_date || addDays(b.start_date, 41);
    var tt = b.batch_code + ' · ' + b.course + ' · ' + b.centre + ' · ' + fmt(b.start_date) + '–' + fmt(end);
    batchSegs(b, byFull).forEach(function (sg) {
      if (sg.co && !S.showCo) return;
      var pre = sg.role === 'Cover' ? '⇄ cover · ' : sg.co ? 'co · ' : '';
      push(sg.who, sg.a, sg.z, { ctext: b.course, centre: b.centre, co: !!sg.co, slot: slot, src: 'live', fam: famOf(b.course), text: pre + '<b>' + esc(sh) + '</b> ' + esc(b.centre), title: (sg.role !== 'Instructor' ? sg.role + ' ' + fmt(sg.a) + '–' + fmt(sg.z) + ' · ' : '') + tt, info: { live: b } });
    });
  });
  (d.plans || []).forEach(function (p) {
    if (p.matched) return;
    var t = (p.status === 'Confirmed' ? '✓ ' : '') + '<b>' + esc(shortOf(p.course)) + '</b> ' + esc(p.centre === OTHER ? (p.note || 'RTT') : p.centre) + ' <i style="font-weight:400">plan</i>';
    var tt = 'Planned · ' + p.status + ' · ' + p.course + ' · ' + p.centre + ' · ' + fmt(p.start_date) + '–' + fmt(p.end_date) + (p.note ? ' · ' + p.note : '');
    planSegs(p).forEach(function (sg) {
      if (sg.co && !S.showCo) return;
      var pre = sg.role === 'Cover' ? '⇄ cover · ' : sg.co ? 'co · ' : '';
      push(sg.who, sg.a, sg.z, { ctext: p.course, centre: p.centre, co: !!sg.co, slot: p.slot, src: 'plan', fam: famOf(p.course), text: pre + t, title: (sg.role !== 'Instructor' ? sg.role + ' ' + fmt(sg.a) + '–' + fmt(sg.z) + ' · ' : '') + tt, info: { plan: p.id } });
    });
  });
  runsOf(d.entries).forEach(function (r) {
    var live = r.source !== 'excel';
    push(r.instructor, r.start, r.end, { ctext: r.kind === 'Class' ? r.label : '', centre: r.centre, slot: r.slot, src: live ? 'live' : 'sheet', fam: famOf(r.label, r.kind), text: esc(entryText(r)), title: (r.kind === 'Class' && !live ? 'Old Excel sheet' : r.kind) + ': ' + entryText(r) + ' · ' + fmt(r.start) + '–' + fmt(r.end) + (r.note ? ' · ' + r.note : ''), info: { entry: r } });
  });
  S.tl = { rows: rows, cols: cols, mode: 'inst' };
  var g = document.getElementById('sc-grid'); g.innerHTML = renderTimeline({ cols: cols, colW: S.only ? ({ 4: 18, 8: 12, 12: 9 }[S.months] || 18) : ({ 4: 14, 8: 10, 12: 8 }[S.months] || 14), rows: rows, corner: 'Instructor' });
  var clashes = rows.reduce(function (n, r) { return n + r.items.filter(function (i) { return i.clash; }).length; }, 0);
  drawHolidays(d, S.from, S.to, countHolidayClasses());
  document.getElementById('sc-sum').innerHTML = legendHTML(false) + (clashes ? '<div style="margin-top:8px;color:#b91c1c;font-size:13px;font-weight:600">⚠ ' + clashes + ' bookings overlap in this view (red outline).</div>' : '');
}
function drawSummary() { }
function tlEmpty(ev, ri) {
  if (!canEdit() || !S.tl) return;
  var r = S.tl.rows[ri], box = ev.currentTarget.getBoundingClientRect(), x = ev.clientX - box.left, y = ev.clientY - box.top;
  var W = box.width / S.tl.cols.length, ci = Math.max(0, Math.min(S.tl.cols.length - 1, Math.floor(x / W))), c = S.tl.cols[ci];
  var slot = (y % (2 * LANE + GAP)) < LANE + 3 ? 'AM' : 'PM';
  if (S.tl.mode === 'centre') planForm({ centre: r.key, start: c.key, slot: slot });
  else cellOpen(r.key, c.key, slot);
}
function tlClick(ri, ii) {
  var it = S.tl.rows[ri].items[ii], inf = it.info || {};
  if (inf.plan) return planForm({ id: inf.plan });
  if (inf.live) {
    var b = inf.live;
    return modal('Portal batch ' + esc(b.batch_code), '<div style="font-size:13.5px;line-height:1.7">' + esc(b.course) + ' · ' + esc(b.batch_slot) + '<br>' + esc(b.centre) + ' · ' + fmt(b.start_date) + ' to ' + (b.end_date ? fmt(b.end_date) : 'open') + '<br>Instructor: <b>' + esc(b.instructor || '—') + '</b>' + (b.co_instructor ? '<br>Co-instructor: ' + esc(b.co_instructor) + ' (' + esc(b.co_instructor_mode || 'cover') + ')' : '') + '</div>' + visibilityHTML(b) + (canEdit() ? '<div style="margin-top:12px"><button style="' + BTN + '" onclick="IGISched.replaceForm(\'' + esc(b.batch_code) + '\')">⇄ Replace teacher for a period</button></div>' : '') + (canEdit() ? '<div style="margin-top:8px"><button style="' + BTN2 + ';color:#b91c1c;border-color:#fca5a5" onclick="IGISched.deleteBatchForm(\'' + esc(b.batch_code) + '\')">🗑 Delete batch</button></div>' : '') + '<div class="sub" style="margin-top:10px">Dates and the main instructor are changed on the batch itself (counsellor portal → My Batches).</div>');
  }
  if (inf.entry) {
    var e = inf.entry;
    if (S.tl.mode === 'centre') return cvSheet(e);
    return cellOpen(e.instructor, e.start, e.slot);
  }
}

/* ── centre timetable: centres down, weeks across ── */
function drawCentre() {
  var d = S.cv.data, today = todayIST(), cols = [], lastM = '';
  for (var w = S.cv.from; w <= S.cv.to; w = addDays(w, 7)) {
    var m = w.slice(0, 7), first = m !== lastM; lastM = m;
    var wh = (d.holidays || []).filter(function (h) { return h.holiday_date >= w && h.holiday_date <= addDays(w, 4); });
    cols.push({ hol: wh.length ? wh.map(function (h) { return fmt(h.holiday_date) + ' ' + h.name + (h.centre !== 'All' ? ' (' + h.centre + ')' : ''); }).join(', ') : '', key: w, label: String(+w.slice(8)), sub: '', first: first && cols.length > 0, today: today >= w && today <= addDays(w, 6), group: D(w).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }) });
  }
  var map = {}; cols.forEach(function (c, i) { map[c.key] = i; });
  var ix = function (a, z) { var s = Math.max(0, map[mondayOf(a)] === undefined ? (a < cols[0].key ? 0 : -1) : map[mondayOf(a)]); var e = map[mondayOf(z)] === undefined ? (z > cols[cols.length - 1].key ? cols.length - 1 : -1) : map[mondayOf(z)]; return s < 0 || e < 0 || s > e ? null : [s, e]; };
  var byFull = {}; d.instructors.forEach(function (i) { if (i.full_name) byFull[i.full_name.trim().toLowerCase()] = i.name; });
  var rows = CENTRES.concat([OTHER]).map(function (c) { return { key: c, label: c === OTHER ? 'Other / RTT' : c, sub: c === OTHER ? 'client sites' : '', items: [] }; }), rowBy = {};
  rows.forEach(function (r) { rowBy[r.key] = r; });
  var plans = 0, none = 0;
  function push(c, a, z, it) { var r = rowBy[c], p = r && ix(a, z); if (!p) return; it.a = p[0]; it.z = p[1]; r.items.push(it); }
  d.batches.forEach(function (b) {
    var who = byFull[String(b.instructor || '').trim().toLowerCase()] || b.instructor || '', end = b.end_date || addDays(b.start_date, 41);
    push(b.centre, b.start_date, end, { ctext: b.course, centre: b.centre, inst: who, slot: SLOT[b.batch_slot] || 'FULL', src: 'live', fam: famOf(b.course), text: '<b>' + esc(shortOf(b.course)) + '</b> ' + esc(who), title: b.batch_code + ' · ' + b.course + ' · ' + fmt(b.start_date) + '–' + fmt(end) + ' · ' + (who || 'no instructor'), info: { live: b } });
  });
  d.plans.forEach(function (p) {
    if (p.matched || planMatched(p, d.batches)) return;
    if (p.start_date >= S.cv.from) { plans++; if (!p.instructor) none++; }
    push(p.centre, p.start_date, p.end_date, { ctext: p.course, centre: p.centre, inst: p.instructor, slot: p.slot, src: 'plan', fam: famOf(p.course), text: (p.status === 'Confirmed' ? '✓ ' : '') + '<b>' + esc(shortOf(p.course)) + '</b> ' + (p.instructor ? esc(p.instructor) : '<span style="color:#b45309">⚠ no instructor</span>'), title: 'Planned · ' + p.status + ' · ' + p.course + ' · ' + fmt(p.start_date) + '–' + fmt(p.end_date) + ' · ' + (p.instructor || 'no instructor yet'), info: { plan: p.id } });
  });
  runsOf(d.entries).forEach(function (r) {
    var c = r.centre; if (!c || (r.kind !== 'Class' && r.kind !== 'Training')) return;
    var excel = r.source === 'excel';
    push(c, r.start, r.end, { ctext: r.label, centre: c, inst: r.instructor, slot: r.slot, src: excel ? 'sheet' : 'live', fam: famOf(r.label, r.kind), text: esc(c === OTHER ? entryText(r) : r.label) + ' · ' + esc(r.instructor), title: (excel ? 'Old Excel sheet: ' : r.kind + ': ') + entryText(r) + ' · ' + r.instructor + ' · ' + fmt(r.start) + '–' + fmt(r.end) + (excel ? ' — click to turn into a plan' : ''), info: { entry: r } });
  });
  /* instructor double-booking across centres */
  var cells = S.cv.cells, dbl = 0;
  rows.forEach(function (r) { r.items.forEach(function (it) {
    var name = it.info.plan ? (findPlan(it.info.plan) || {}).instructor : null;
    if (name && cells[name]) { var p = findPlan(it.info.plan); if (busyClash(name, p.slot, p.start_date, p.end_date)) { it.xclash = true; dbl++; } }
  }); });
  S.tl = { rows: rows, cols: cols, mode: 'centre' };
  document.getElementById('sc-grid').innerHTML = renderTimeline({ cols: cols, colW: 30, rows: rows, corner: 'Week of (Mon)', noClash: true });
  rows.forEach(function (r, ri) { r.items.forEach(function (it, ii) { if (it.xclash) { var el = document.querySelectorAll('#sc-grid [onclick="event.stopPropagation();IGISched.tlClick(' + ri + ',' + ii + ')"]')[0]; if (el) el.style.boxShadow = '0 0 0 2px #dc2626'; } }); });
  drawHolidays(d, S.cv.from, S.cv.to, 0);
  setTimeout(applyFreeze, 0);
  document.getElementById('sc-sum').innerHTML = legendHTML(true) +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12.5px;margin-top:10px">' +
    '<span style="background:#f1f5f9;border-radius:8px;padding:5px 10px"><b>' + plans + '</b> planned batches</span>' +
    '<span style="background:' + (none ? '#fef3c7' : '#f0fdf4') + ';border-radius:8px;padding:5px 10px"><b>' + none + '</b> still need an instructor</span>' +
    '<span style="background:' + (dbl ? '#fee2e2' : '#f0fdf4') + ';border-radius:8px;padding:5px 10px"><b>' + dbl + '</b> where the instructor is double-booked</span>' +
    '<span style="color:#64748b;align-self:center">Click an empty spot in a centre\'s row to plan a batch there; click a bar to open it.</span></div>';
}
function cvSheet(r) {
  if (!canEdit()) return;
  planForm({ centre: guessCentre(r.label), course: guessCourse(r.label), start: r.start, slot: r.slot, instructor: r.instructor, weeks: Math.max(1, Math.round(((D(r.end) - D(r.start)) / 86400000 + 3) / 7)), note: 'From the old sheet: ' + r.label, convertIds: r.ids });
}


/* ── Sheet view: the Excel layout, editable like a spreadsheet (2026-12-04, per Sunil) ──────────────
   Dates down, two columns per instructor (1st half | 2nd half). Click a cell, drag or Shift-click to
   select a block, then just type and press Enter to fill it (e.g. "Leave", "DG MUM 10", "IIJS").
   Delete clears what was typed here or came from the old sheet; real batches and plans are changed
   through their own buttons. "Replace teacher" works on a real batch or plan inside the selection. */
function sheetCellItems(name, day, slot) {
  var c = (S.cells[name] || {})[day]; if (!c) return [];
  return c[slot].concat(c.FULL).filter(function (x) { return S.showCo || !x.co; });
}
function sheetLabel(x) {
  if (x.live) return (x.role === 'Cover' ? '⇄ ' : x.co ? 'co ' : '') + shortOf(x.course) + ' ' + (CC[x.centre] || x.centre);
  if (x.plan) return (x.role === 'Cover' ? '⇄ ' : x.co ? 'co ' : '') + x.label + ' (plan)';
  return entryText(x);
}
/* Does this item START on this day? Batches and plans by their start date (a weekend start counts from
   Monday); typed/sheet entries when the previous working day had nothing with the same label. */
function firstWorkday(d) { while (dow(d) === 0 || dow(d) === 6) d = addDays(d, 1); return d; }
function prevWorkday(d) { var p = addDays(d, -1); while (dow(p) === 0 || dow(p) === 6) p = addDays(p, -1); return p; }
function startsOn(x, name, d, slot) {
  if ((x.live || x.plan) && x.role !== 'Cover') return firstWorkday(x.start) === d;
  var p = (S.cells[name] || {})[prevWorkday(d)]; if (!p) return true;
  var arr = x.slot === 'FULL' ? p.AM.concat(p.PM, p.FULL) : p[slot].concat(p.FULL);
  return !arr.some(function (y) { return (y.label === x.label) && (!!y.live === !!x.live) && (!!y.plan === !!x.plan) && (y.role === x.role); });
}
function drawSheet() {
  var ins = shown(), ds = days(), today = todayIST();
  S.sheet = { ins: ins, days: ds, cols: [] };
  ins.forEach(function (i) { S.sheet.cols.push({ name: i.name, slot: 'AM' }, { name: i.name, slot: 'PM' }); });
  var TH = 'position:sticky;top:0;background:#f1f5f9;color:#0f172a;font-size:11.5px;padding:2px 4px;z-index:2;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;height:20px;box-sizing:border-box';
  var h = '<table id="ssh" style="border-collapse:separate;border-spacing:0;table-layout:fixed;user-select:none;font-size:12px;width:' + (128 + S.sheet.cols.length * 104) + 'px"><colgroup><col style="width:128px">' + S.sheet.cols.map(function () { return '<col style="width:104px">'; }).join('') + '</colgroup><thead><tr><th style="' + TH + ';left:0;z-index:3;width:128px" rowspan="2">Date</th>' +
    ins.map(function (i) { return '<th colspan="2" style="' + TH + '">' + esc(i.name) + '</th>'; }).join('') + '</tr><tr>' +
    ins.map(function () { return '<th style="' + TH + ';top:20px;width:104px;font-weight:500;color:#64748b">1st half</th><th style="' + TH + ';top:20px;width:104px;font-weight:500;color:#64748b">2nd half</th>'; }).join('') + '</tr></thead><tbody>';
  var lastM = '';
  ds.forEach(function (d, r) {
    var w = dow(d), we = w === 0 || w === 6;
    if (d.slice(0, 7) !== lastM) { if (lastM) h += '<tr><td colspan="' + (S.sheet.cols.length + 1) + '" style="position:sticky;left:0;background:#0f172a0d;padding:2px 8px;font-weight:800;font-size:12px;color:#0f172a;border-top:2px solid #94a3b8">' + esc(monthLabel(d)) + '</td></tr>'; lastM = d.slice(0, 7); }
    var hAll = holsOn(d, null), hNat = hAll.filter(function (x) { return x.centre === 'All'; });
    h += '<tr><td' + (hAll.length ? ' title="🎉 ' + esc(holName(hAll)) + '"' : '') + ' style="position:sticky;left:0;z-index:1;background:' + (hNat.length ? '#ffe4e6' : d === today ? '#fffbeb' : we ? '#f1f5f9' : '#fff') + ';color:' + (hAll.length ? '#be123c' : '#0f172a') + ';border-bottom:1px solid #eef2f7;border-right:1px solid #e2e8f0;padding:0 6px;height:16px;line-height:16px;font-size:11.5px;font-weight:' + (d === today ? 800 : 600) + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis' + (w === 1 ? ';border-top:2px solid #cbd5e1' : '') + '">' + DOW[w] + ' ' + fmt(d) + (hAll.length ? ' <span style="font-size:10.5px;font-weight:700">🎉 ' + esc(hAll[0].name) + '</span>' : '') + '</td>';
    S.sheet.cols.forEach(function (col, c) {
      var it = sheetCellItems(col.name, d, col.slot), cl = clashOf(it), first = it.filter(function (x) { return !x.co; })[0] || it[0];
      var cHol = holsOn(d, homeCentre(col.name)), hc = cHol.length && it.some(isTeaching);
      var f = first ? FAM[famOf(first.course || first.label, first.live || first.plan ? null : first.kind)] || FAM.OTHER : null;
      var bg = we ? '#f8fafc' : '#fff', fg = '#0f172a', extra = '';
      var st = it.map(function (x) { return startsOn(x, col.name, d, col.slot); }), anyStart = st.some(Boolean);
      if (first) { bg = first.plan ? '#fff' : f[0]; fg = f[2]; extra = (first.plan ? 'box-shadow:inset 3px 0 0 ' + f[1] + ';font-style:italic;' : first.live ? 'box-shadow:inset 3px 0 0 ' + f[1] + ';' : '') + 'font-weight:' + (anyStart ? 800 : 400) + ';'; }
      if (anyStart && first) extra += 'border-top:2px solid ' + f[1] + ';';
      if (cl) { fg = '#b91c1c'; extra += 'font-weight:700;'; }
      if (cHol.length && !first) bg = 'repeating-linear-gradient(45deg,#ffe4e6 0 4px,#fff1f2 4px 8px)';
      if (hc) { extra += 'outline:2px dashed #e11d48;outline-offset:-2px;'; }
      var txt = it.map(function (x, k) { return (st[k] ? 'Starts today: ' : '') + sheetLabel(x); }).join(' / ') + (hc ? ' — on holiday: ' + holName(cHol) : '');
      h += '<td data-r="' + r + '" data-c="' + c + '" title="' + esc(txt) + '" style="background:' + bg + ';color:' + fg + ';' + extra + 'border-bottom:1px solid #eef2f7;border-right:1px solid ' + (c % 2 ? '#cbd5e1' : '#eef2f7') + ';padding:0 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:16px;line-height:16px;font-size:11.5px;cursor:cell' + (w === 1 ? ';border-top:2px solid #cbd5e1' : '') + '">' + (hc ? '🎉 ' : '') + (cl ? '⚠ ' : '') + it.map(function (x, k) { return st[k] ? '<b style="font-weight:800">▶ ' + esc(sheetLabel(x)) + '</b>' : '<span style="font-weight:400">' + esc(sheetLabel(x)) + '</span>'; }).join(' / ') + '</td>';
    });
    h += '</tr>';
  });
  h += '</tbody></table>';
  var g = document.getElementById('sc-grid'); g.innerHTML = h;
  var t = document.getElementById('ssh');
  t.addEventListener('mousedown', function (e) {
    var td = e.target.closest('td[data-r]'); if (!td) return;
    var rc = [+td.dataset.r, +td.dataset.c];
    if (e.shiftKey && S.sel) S.sel.end = rc; else S.sel = { a: rc, end: rc };
    S.dragging = true; paintSel(); e.preventDefault();
  });
  t.addEventListener('mouseover', function (e) { if (!S.dragging) return; var td = e.target.closest('td[data-r]'); if (!td) return; S.sel.end = [+td.dataset.r, +td.dataset.c]; paintSel(); });
  t.addEventListener('dblclick', function (e) { var td = e.target.closest('td[data-r]'); if (!td) return; var col = S.sheet.cols[+td.dataset.c]; cellOpen(col.name, S.sheet.days[+td.dataset.r], col.slot); });
  if (!S.sheetKeys) {
    S.sheetKeys = true;
    document.addEventListener('mouseup', function () { S.dragging = false; });
    document.addEventListener('keydown', function (e) {
      if (S.view !== 'sheet' || !S.sel || document.getElementById('sc-modal').innerHTML) return;
      var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sheetClear(); return; }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && canEdit()) { var inp = document.getElementById('ssh-text'); if (inp) { inp.value = e.key; inp.focus(); e.preventDefault(); } }
    });
  }
  S.sel = null; paintSel();
  drawHolidays(S.data, S.from, S.to, countHolidayClasses());
  setTimeout(applyFreeze, 0);
}
function selCells() {
  if (!S.sel || !S.sheet) return [];
  var r0 = Math.min(S.sel.a[0], S.sel.end[0]), r1 = Math.max(S.sel.a[0], S.sel.end[0]), c0 = Math.min(S.sel.a[1], S.sel.end[1]), c1 = Math.max(S.sel.a[1], S.sel.end[1]), out = [];
  for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) out.push({ r: r, c: c, day: S.sheet.days[r], name: S.sheet.cols[c].name, slot: S.sheet.cols[c].slot });
  return out;
}
function paintSel() {
  var cells = selCells(), on = {};
  cells.forEach(function (x) { on[x.r + ',' + x.c] = 1; });
  [].forEach.call(document.querySelectorAll('#ssh td[data-r]'), function (td) { td.style.outline = on[td.dataset.r + ',' + td.dataset.c] ? '2px solid #2563eb' : ''; td.style.outlineOffset = '-2px'; });
  var bar = document.getElementById('sc-sum');
  var help = '<div style="font-size:11.5px;color:#64748b;margin-bottom:4px">Click a cell (drag or Shift-click for a block), then type and press Enter. <b>Delete</b> clears it. Double-click a cell to open it.</div>';
  var first = cells[0], last = cells[cells.length - 1], who = {}; cells.forEach(function (x) { who[x.name] = 1; });
  /* the bar is always drawn at the same height, so the grid never jumps while you drag */
  var info = document.getElementById('ssh-info');
  if (info && document.getElementById('ssh-text')) {
    info.innerHTML = cells.length ? '<b>' + cells.length + ' cell' + (cells.length > 1 ? 's' : '') + '</b> <span style="color:#475569">' + esc(Object.keys(who).join(', ')) + ' · ' + fmt(first.day) + (last.day !== first.day ? '–' + fmt(last.day) : '') + '</span>' : '<span style="color:#64748b">No cells selected</span>';
    return;
  }
  bar.innerHTML = help + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:4px 8px;font-size:12.5px;min-height:34px">' +
    '<span id="ssh-info" style="min-width:220px">' + (cells.length ? '<b>' + cells.length + ' cell' + (cells.length > 1 ? 's' : '') + '</b> <span style="color:#475569">' + esc(Object.keys(who).join(', ')) + ' · ' + fmt(first.day) + (last.day !== first.day ? '–' + fmt(last.day) : '') + '</span>' : '<span style="color:#64748b">No cells selected</span>') + '</span>' +
    (canEdit() ? '<input id="ssh-text" placeholder="Type e.g. Leave, DG MUM 10, IIJS" style="' + INP + ';width:230px" onkeydown="if(event.key===\'Enter\')IGISched.sheetFill();if(event.key===\'Escape\')this.blur()">' +
      '<select id="ssh-co" style="' + INP + ';width:150px" onchange="IGISched.nick(\'ssh\')">' + courseOptions('').replace('— no course (leave / event / other) —', 'Course…') + '</select>' +
      '<select id="ssh-c" style="' + INP + ';width:auto" onchange="IGISched.nick(\'ssh\')"><option value="">Instructor\'s own centre</option>' + centreOptions('') + '</select>' +
      '<select id="ssh-kind" style="' + INP + ';width:auto"><option value="">Auto type</option>' + KINDS.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select>' +
      '<button style="' + BTN + '" onclick="IGISched.sheetFill()">Fill</button><button style="' + BTN2 + '" onclick="IGISched.sheetClear()">Clear</button>' +
      '<button style="' + BTN2 + '" onclick="IGISched.sheetReplace()">⇄ Replace teacher</button>' : '') + '</div>' + legendHTML(false);
}
function autoKind(t) { var u = t.toUpperCase(); return /LEAVE|\bOFF\b|HOLIDAY/.test(u) ? 'Leave' : /IIJS|EXPO|WEBINAR|EVENT|MEET/.test(u) ? 'Event' : /TRAINING|RTT|TRAINEE|CORPORATE/.test(u) ? 'Training' : /VISIT|TRAVEL/.test(u) ? 'Travel' : 'Class'; }
function sheetFill() {
  var cells = selCells(), inp = document.getElementById('ssh-text'), t = inp ? inp.value.trim() : '';
  if (!cells.length || !t) return toast('Select cells and type what goes there', 'error');
  var kind = document.getElementById('ssh-kind').value || autoKind(t), busy = cells.filter(function (x) { return sheetCellItems(x.name, x.day, x.slot).length; });
  /* both halves of the same day selected → one full-day entry */
  var key = {}, rows = [];
  cells.forEach(function (x) { (key[x.name + '|' + x.day] = key[x.name + '|' + x.day] || []).push(x.slot); });
  var ce = document.getElementById('ssh-c').value, place = '';
  if (ce === OTHER) { place = (prompt('Client or place for this RTT / outside booking (e.g. Tanishq, Bandra store):') || '').trim(); if (!place) return; }
  Object.keys(key).forEach(function (k) { var p = k.split('|'), sl = key[k]; rows.push({ instructor: p[0], day: p[1], slot: sl.length === 2 ? 'FULL' : sl[0], label: t, kind: kind, centre: ce || guessCentre(t) || homeCentre(p[0]), place: place || null, created_by: S.me }); });
  if (busy.length && !confirm(busy.length + ' of the selected cells already have something. Add "' + t + '" on top (it will show as a clash where it overlaps)?')) return;
  call('schedSave', { rows: rows }, function (e) { if (e) return toast('Could not save: ' + e.message, 'error'); toast('Filled ' + cells.length + ' cell' + (cells.length > 1 ? 's' : '')); load(); });
}
function sheetClear() {
  if (!canEdit()) return;
  var ids = {}, locked = 0;
  selCells().forEach(function (x) { sheetCellItems(x.name, x.day, x.slot).forEach(function (it) { if (it.live || it.plan) locked++; else if (it.id) ids[it.id] = 1; }); });
  var list = Object.keys(ids).map(Number);
  if (!list.length) return toast(locked ? 'Real batches and plans are not cleared here. Open them (double-click) to change them.' : 'Nothing to clear', locked ? 'error' : undefined);
  if (!confirm('Clear ' + list.length + ' entr' + (list.length > 1 ? 'ies' : 'y') + '?' + (locked ? ' (Real batches and plans in the selection stay.)' : ''))) return;
  call('schedDelete', { ids: list }, function (e) { if (e) return toast('Could not clear: ' + e.message, 'error'); toast('Cleared'); load(); });
}
function sheetReplace() {
  var cells = selCells(), batches = {}, plans = {}, lo = null, hi = null;
  cells.forEach(function (x) {
    lo = !lo || x.day < lo ? x.day : lo; hi = !hi || x.day > hi ? x.day : hi;
    sheetCellItems(x.name, x.day, x.slot).forEach(function (it) { if (it.co) return; if (it.live && it.batch) batches[it.batch.batch_code] = 1; if (it.plan) plans[it.planId] = 1; });
  });
  var bk = Object.keys(batches), pk = Object.keys(plans);
  if (bk.length + pk.length === 0) return toast('Select cells that have a real batch or a planned batch in them', 'error');
  if (bk.length + pk.length > 1) return toast('The selection covers more than one batch. Select cells of one batch only.', 'error');
  if (bk.length) return replaceForm(bk[0], lo, hi);
  var pl = findPlan(+pk[0]); planForm({ id: +pk[0] });
  setTimeout(function () { var a = document.getElementById('spf-cf'), b = document.getElementById('spf-cu'); if (a && !a.value) a.value = lo; if (b && !b.value) b.value = hi; var c = document.getElementById('spf-cov'); if (c) c.focus(); }, 30);
}

window.IGISched = {
  tlEmpty: tlEmpty, tlClick: tlClick, co: function (on) { S.showCo = !!on; draw(); },
  home: homeCentre, nick: nick, dur: durPick, sheetFill: sheetFill, sheetClear: sheetClear, sheetReplace: sheetReplace,
  batchInfo: function (code) { var b = findBatch(code); if (!b) return; var keep = S.tl; S.tl = { rows: [{ items: [{ info: { live: b } }] }], mode: 'inst' }; tlClick(0, 0); S.tl = keep; },
  deleteBatchForm: deleteBatchForm, deleteBatchGo: deleteBatchGo, pfCentre: pfCentre, replaceForm: replaceForm, replaceGo: replaceGo, replaceClear: replaceClear,
  createFromPlan: createFromPlan, createGo: createGo, planForm: planForm, pfCourse: pfCourse, pfEnd: pfEnd, planSave: planSave, planDel: planDel, planDelSeries: planDelSeries, view: setView, cvClick: cvClick, cvExport: cvExport,
  cvRange: function (a, b) { if (a) S.cvFrom = a; if (b) S.cvTo = b; loadCentre(); },
  mount: mount, cell: cellOpen, close: close, add: add, upd: upd, del: del, delRun: delRun, assign: assign, free: free, freeRun: freeRun, people: people, pSave: pSave, exportX: exportX,
  shift: function (n) { var d = D(S.month); d.setUTCMonth(d.getUTCMonth() + n); S.month = iso(d); load(); },
  today: function () { S.month = monthStart(todayIST()); S.scrollToday = true; load(); },
  only: function (n) { S.only = n || null; draw(); },
  legend: function (on) { S.legend = !!on; try { localStorage.setItem('igi_sched_legend', on ? '1' : '0'); } catch (e) {} if (S.view === 'centre') drawCentre(); else draw(); },
  full: function () {
    S.full = !S.full;
    if (!S.escBound) { S.escBound = true; document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.full && !document.getElementById('sc-modal').innerHTML) IGISched.full(); }); }
    if (S.view === 'centre') { drawCentreBar(); drawCentre(); } else draw();
    applyFreeze();
  },
  months: function (n) { S.months = +n || 4; try { localStorage.setItem('igi_sched_months', S.months); } catch (e) {} load(); },
  freeze: function (on) { S.freeze = !!on; try { localStorage.setItem('igi_sched_freeze', on ? '1' : '0'); } catch (e) {} applyFreeze(true); },
  we: function (on) { S.weekends = !!on; try { localStorage.setItem('igi_sched_we', on ? '1' : '0'); } catch (e) {} draw(); }
};
})();
