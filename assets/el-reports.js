/* International eLearning reports (2026-12-02, per Sunil): printable cohort and individual reports with analysis.
   Opens a clean page in a new tab; "Print / Save as PDF" keeps every colour (print-color-adjust: exact).
   Adds IGIEL.creport(cohortId, internal) and IGIEL.lreport(learnerId). Needs el-admin.js (IGIEL) and shared.js (gasGet). */
(function () {
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function call(fn, args, cb) { gasGet({ action: 'elRpc', fn: fn, args: args }, function (e, d) { cb(e, d); }); }
function toast(m, t) { if (window.showToast) showToast(m, t); else alert(m); }
var PCT = function (a, b) { return b ? Math.round(100 * a / b) : 0; };
var DT = function (x) { return x ? new Date(x).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '\u2014'; };
var NAVY = '#0f2a52', GOLD = '#c9a24a', GREEN = '#1a8f5a', AMBER = '#d98e04', RED = '#c0392b', GREY = '#cfd6df';
var FOURC = { '101': 1, '102': 1, '103': 1, '104': 1 };
function band(p) { return p == null ? GREY : p >= 85 ? GREEN : p >= 70 ? AMBER : RED; }
function bandBg(p) { return p == null ? '#eef1f5' : p >= 85 ? '#e3f5ec' : p >= 70 ? '#fdf1d6' : '#fbe3e0'; }
function lname(t) { return String(t || '').replace('Diamond 4Cs: ', '').replace(/^The /, ''); }
function avg(a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; }
function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

var CSS = '@page{size:A4;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
  'body{margin:0;font:13px/1.5 -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1b2433;background:#fff}.pg{max-width:900px;margin:0 auto;padding:18px}' +
  '.hero{background:linear-gradient(135deg,#0f2a52 0%,#16386b 58%,#1f4a86 100%);color:#fff;border-radius:16px;padding:24px 28px;display:flex;gap:22px;align-items:center;position:relative;overflow:hidden}' +
  '.hero:after{content:"";position:absolute;right:-50px;top:-60px;width:230px;height:230px;border-radius:50%;background:rgba(201,162,74,.20)}.hero:before{content:"";position:absolute;right:70px;bottom:-90px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.06)}' +
  '.hero img{height:48px;position:relative;z-index:1}.hero .tx{position:relative;z-index:1}.hero .t{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#e8cf8a;font-weight:700}.hero h1{margin:4px 0 2px;font-size:27px;line-height:1.2}.hero .s{opacity:.88;font-size:13px}' +
  '.tag{display:inline-block;margin-top:8px;padding:2px 12px;border-radius:20px;font-size:11px;font-weight:800;letter-spacing:.06em;background:#c9a24a;color:#1b1500}' +
  '.gold{height:4px;background:linear-gradient(90deg,#c9a24a,#ecd790,#c9a24a);border-radius:2px;margin:10px 0 0}' +
  'h2{font-size:15px;color:#0f2a52;margin:26px 0 10px;display:flex;align-items:center;gap:9px;break-after:avoid}h2:before{content:"";width:5px;height:18px;background:#c9a24a;border-radius:3px}' +
  '.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:9px}.kpi{border-radius:12px;padding:12px 13px;background:linear-gradient(180deg,#fffdf7,#faf5e6);border:1px solid #e9e1cc}.kpi b{display:block;font-size:23px;color:#0f2a52;line-height:1.15}.kpi span{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#6b7686}' +
  '.card{border:1px solid #e4dfd2;border-radius:12px;padding:14px 16px;background:#fff;break-inside:avoid}.two{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start}' +
  '.ins{border-left:4px solid #0f2a52;background:#f2f6fc;border-radius:8px;padding:9px 14px;margin:7px 0;break-inside:avoid}.ins.good{border-color:#1a8f5a;background:#eaf8f1}.ins.warn{border-color:#d98e04;background:#fff7e3}.ins.bad{border-color:#c0392b;background:#fdeeec}.ins b{color:#0f2a52}' +
  'table{width:100%;border-collapse:collapse;font-size:12.5px}thead{display:table-header-group}th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#fff;background:#0f2a52;padding:7px 9px}th:first-child{border-radius:8px 0 0 0}th:last-child{border-radius:0 8px 0 0}td{padding:7px 9px;border-bottom:1px solid #eef1f5;vertical-align:top}tbody tr:nth-child(even) td{background:#f8f9fc}tr{break-inside:avoid}' +
  '.pill{display:inline-block;white-space:nowrap;border-radius:20px;padding:1px 10px;font-size:11.5px;font-weight:700;background:#eef2f8;color:#0f2a52}.pill.ok{background:#e3f5ec;color:#1a8f5a}.pill.gold{background:#fbf1d6;color:#8a6b14}.pill.bad{background:#fbe3e0;color:#c0392b}.pill.mut{background:#eef1f5;color:#6b7686}' +
  '.mut{color:#6b7686}.ok{color:#1a8f5a;font-weight:700}.bad{color:#c0392b;font-weight:700}.sm{font-size:11.5px}' +
  '.lb{display:grid;grid-template-columns:150px 1fr 44px;gap:10px;align-items:center;margin:9px 0}.lb .tr{position:relative;height:16px;background:#e9edf3;border-radius:8px;overflow:visible}.lb .fl{height:100%;border-radius:8px}.lb .pm{position:absolute;top:-4px;bottom:-4px;width:2px;background:#0f2a52}.lb em{font-style:normal;font-weight:800;text-align:right}' +
  '.hm td{padding:3px}.hm td.c{border-radius:9px;text-align:center;padding:7px 4px;border-bottom:0;background-clip:padding-box;border:3px solid #fff}.hm td.c b{display:block;font-size:15px}.hm td.c span{display:block;font-size:9.5px;line-height:1.25;opacity:.85}.hm th{border-radius:0}' +
  '.lg{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#6b7686;margin-top:6px}.lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}' +
  '.dist{display:flex;align-items:flex-end;gap:7px;height:78px}.dist div{flex:1;text-align:center;font-size:11px;font-weight:700}.dist i{display:block;border-radius:4px 4px 0 0;margin-bottom:3px}' +
  '.ft{margin-top:28px;font-size:11px;color:#6b7686;border-top:2px solid #c9a24a;padding-top:8px;display:flex;justify-content:space-between;gap:12px}.np{position:fixed;right:16px;top:12px;z-index:9;text-align:right;background:#fff;padding:8px 10px;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,.28)}.np button{background:#c9a24a;color:#1b1500;border:0;border-radius:9px;padding:10px 18px;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)}.np small{display:block;margin-top:4px;color:#475569;font-size:11px;max-width:230px}' +
  '@media print{.np{display:none}.pg{max-width:none;padding:0}h2{margin-top:20px}}';

function doc(fileTitle, hero, inner, footLeft) {
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(fileTitle) + '</title><style>' + CSS + '</style></head><body><div class="np"><button onclick="window.print()">Print / Save as PDF</button><small>Choose \u201cSave as PDF\u201d. All colours and charts are kept.</small></div><div class="pg">' + hero + inner +
    '<div class="ft"><span>' + footLeft + '</span><span>International Gemological Institute \u00b7 Generated ' + new Date().toLocaleString('en-GB') + '</span></div></div></body></html>';
}
var LOGO = '';
function logoData(cb) {   // embed the logo in the report itself so it always shows and prints
  if (LOGO) return cb();
  try {
    fetch('/assets/igi-school-of-gemology-white-logo.svg').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      if (t) { try { LOGO = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t))); } catch (x) {} }
      cb();
    }).catch(function () { cb(); });
  } catch (x) { cb(); }
}
function hero(kind, title, sub, tag) {
  return '<div class="hero"><img src="' + (LOGO || location.origin + '/assets/igi-school-of-gemology-white-logo.svg') + '" alt="IGI" style="height:48px;width:auto" onerror="this.outerHTML=\'<b style=&quot;font-size:30px;letter-spacing:.1em;position:relative;z-index:1&quot;>IGI</b>\'"><div class="tx"><div class="t">IGI eLearning \u00b7 ' + esc(kind) + '</div><h1>' + esc(title) + '</h1><div class="s">' + sub + '</div>' + (tag ? '<span class="tag">' + esc(tag) + '</span>' : '') + '</div></div><div class="gold"></div>';
}
function kpi(n, l) { return '<div class="kpi"><b>' + n + '</b><span>' + l + '</span></div>'; }
function ins(kind, html) { return '<div class="ins ' + kind + '">' + html + '</div>'; }

/* ---- charts (inline SVG / CSS, so they print exactly as shown) ---- */
function donut(a, b, c) {
  var n = a + b + c || 1, R = 42, C = 2 * Math.PI * R, off = 0, segs = [[a, GREEN], [b, GOLD], [c, GREY]], s = '';
  segs.forEach(function (x) { var len = C * x[0] / n; if (x[0]) s += '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + x[1] + '" stroke-width="16" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 60 60)"/>'; off += len; });
  return '<svg viewBox="0 0 120 120" width="150" height="150"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="#eef1f5" stroke-width="16"/>' + s + '<text x="60" y="58" text-anchor="middle" font-size="22" font-weight="800" fill="' + NAVY + '">' + PCT(a, n) + '%</text><text x="60" y="74" text-anchor="middle" font-size="9" fill="#6b7686">COMPLETED</text></svg>';
}
function radar(items) {   // [{label, v}] v = 0..100 or null
  var n = items.length, cx = 150, cy = 140, R = 96, pt = function (i, r) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  var s = '<svg viewBox="0 0 300 280" width="100%" style="max-width:320px">';
  [25, 50, 75, 100].forEach(function (g) { s += '<polygon points="' + items.map(function (x, i) { return pt(i, R * g / 100).join(','); }).join(' ') + '" fill="' + (g === 100 ? '#faf7f0' : 'none') + '" stroke="#d9dde5" stroke-width="1"/>'; });
  items.forEach(function (x, i) { var p = pt(i, R); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#d9dde5"/>'; });
  s += '<polygon points="' + items.map(function (x, i) { return pt(i, R * (x.v || 0) / 100).join(','); }).join(' ') + '" fill="rgba(201,162,74,.38)" stroke="' + GOLD + '" stroke-width="2.5"/>';
  items.forEach(function (x, i) {
    var p = pt(i, R * (x.v || 0) / 100), l = pt(i, R + 20);
    s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="' + band(x.v) + '" stroke="#fff" stroke-width="1.5"/><text x="' + l[0] + '" y="' + (l[1] - 2) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + NAVY + '">' + esc(x.label) + '</text><text x="' + l[0] + '" y="' + (l[1] + 11) + '" text-anchor="middle" font-size="11" fill="' + band(x.v) + '" font-weight="800">' + (x.v == null ? '\u2014' : x.v + '%') + '</text>';
  });
  return s + '</svg>';
}
function lessonBars(rows, passPct) {   // [{label, v, note}]
  return rows.map(function (r) {
    return '<div class="lb"><div><b>' + esc(r.label) + '</b>' + (r.note ? '<div class="mut sm">' + r.note + '</div>' : '') + '</div><div class="tr"><div class="fl" style="width:' + (r.v == null ? 0 : r.v) + '%;background:' + band(r.v) + '"></div>' + (passPct ? '<div class="pm" style="left:' + passPct + '%"></div>' : '') + '</div><em style="color:' + band(r.v) + '">' + (r.v == null ? '\u2014' : r.v + '%') + '</em></div>';
  }).join('') + (passPct ? '<div class="mut sm">The dark line marks the pass mark (' + passPct + '%).</div>' : '');
}
function heat(courses, topics, tmap, minN) {
  var by = {}; topics.forEach(function (t) { by[t.course + '|' + t.sec] = t; });
  var h = '<table class="hm"><thead><tr><th>Lesson</th>' + [1, 2, 3, 4, 5].map(function (i) { return '<th style="text-align:center">Section ' + i + '</th>'; }).join('') + '</tr></thead><tbody>';
  courses.forEach(function (k) {
    h += '<tr><td style="vertical-align:middle"><b>' + esc(lname(k.title)) + '</b></td>';
    for (var s = 1; s <= 5; s++) {
      var t = by[k.course + '|' + s], ok = t && t.answers >= minN, name = tmap[k.course + '|' + s] || '';
      h += ok ? '<td class="c" style="background:' + bandBg(t.pct) + ';color:' + band(t.pct) + '"><b>' + t.pct + '%</b><span style="color:#1b2433">' + esc(name) + '</span></td>' : '<td class="c" style="background:#f1f3f7;color:#9aa5b4"><b>\u2013</b><span>' + esc(name) + '</span></td>';
    }
    h += '</tr>';
  });
  return h + '</tbody></table><div class="lg"><span><i style="background:' + GREEN + '"></i>85% and above: strong</span><span><i style="background:' + AMBER + '"></i>70 to 84%: developing</span><span><i style="background:' + RED + '"></i>below 70%: needs attention</span><span><i style="background:#cfd6df"></i>not enough answers yet</span></div>';
}
function topicRank(courses, topics, tmap, minN) {
  var cm = {}; courses.forEach(function (k) { cm[k.course] = k.title; });
  var arr = topics.filter(function (t) { return t.answers >= minN && cm[t.course]; }).map(function (t) { return { label: lname(cm[t.course]) + ' \u00b7 ' + (tmap[t.course + '|' + t.sec] || 'Section ' + t.sec), pct: t.pct, n: t.answers, course: t.course, sec: t.sec }; });
  return { weak: arr.filter(function (x) { return x.pct < 80; }).sort(function (a, b) { return a.pct - b.pct; }).slice(0, 5), strong: arr.filter(function (x) { return x.pct >= 85; }).sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3), all: arr };
}
function chip(p, sections) {
  if (!p) return '<span class="pill mut">\u2014</span>';
  var best = p.best_total ? PCT(p.best_score, p.best_total) : null;
  if (p.grade === 'pass100') return '<span class="pill gold">100% \u00b7 Passed</span>';
  if (p.grade === 'pass') return '<span class="pill ok">' + best + '% \u00b7 Passed</span>';
  if (p.attempts > 0) return '<span class="pill bad">Best ' + best + '%</span> <span class="mut sm">' + p.attempts + (p.attempts === 1 ? ' try' : ' tries') + '</span>';
  if (p.unlocked > sections) return '<span class="pill mut">Ready for quiz</span>';
  return '<span class="pill mut">Video ' + p.unlocked + ' of ' + sections + '</span>';
}
function lstatus(l, courses) {
  var by = {}; (l.progress || []).forEach(function (p) { by[p.course] = p; });
  if (!(l.progress || []).length) return 'Not started';
  return courses.every(function (k) { return by[k.course] && by[k.course].grade; }) ? 'Completed' : 'In progress';
}
function sPill(s) { return '<span class="pill ' + (s === 'Completed' ? 'ok' : s === 'In progress' ? 'gold' : 'mut') + '">' + s + '</span>'; }
function tmapOf(t) { var m = {}; (t.titles || []).forEach(function (x) { m[x.course + '|' + x.sec] = x.title; }); return m; }
function fourCRadar(rows) {   // rows [{course,title,v}]
  var r = rows.filter(function (x) { return FOURC[x.course]; });
  return r.length >= 3 ? radar(r.map(function (x) { return { label: lname(x.title).replace(' Weight', ''), v: x.v }; })) : '';
}
var DISTCOL = [RED, '#d9663a', AMBER, '#6fae5a', GREEN, GOLD], DISTLAB = ['under 50', '50\u201369', '70\u201379', '80\u201389', '90\u201399', '100'];

/* ---------------- Cohort report ---------------- */
function cohortParts(d, t, internal) {
  var c = d.cohort, co = d.courses, L = d.learners, tmap = tmapOf(t), n = L.length;
  var st = L.map(function (l) { return lstatus(l, co); });
  var done = st.filter(function (x) { return x === 'Completed'; }).length, prog = st.filter(function (x) { return x === 'In progress'; }).length, none = n - done - prog;
  var allBest = []; L.forEach(function (l) { (l.progress || []).forEach(function (p) { if (p.best_total) allBest.push(PCT(p.best_score, p.best_total)); }); });
  var first = t.first || [], took = sum(first.map(function (x) { return x.took; })), fp = sum(first.map(function (x) { return x.first_pass; }));
  var lv = co.map(function (k) { return { course: k.course, title: k.title, v: k.avg_pct }; });
  var rk = topicRank(co, t.topics || [], tmap, 3);
  var AS = {}; (t.assoc || []).forEach(function (x) { AS[x.id] = x; });
  var cmap = {}; co.forEach(function (k) { cmap[k.course] = k.title; });
  var tname = function (x) { return x ? lname(cmap[x.course] || x.course) + ' \u00b7 ' + (tmap[x.course + '|' + x.sec] || 'Section ' + x.sec) : ''; };
  var SC = L.map(function (l, i) {
    var bs = [], pass = 0, p100 = 0, att = 0;
    (l.progress || []).forEach(function (p) { if (p.best_total) bs.push(PCT(p.best_score, p.best_total)); if (p.grade) pass++; if (p.grade === 'pass100') p100++; att += p.attempts || 0; });
    var a = AS[l.id] || {};
    return { l: l, st: st[i], avg: avg(bs), pass: pass, p100: p100, att: att, weak: a.weak && a.weak.pct < 85 ? a.weak : null, strong: a.strong && a.strong.pct >= 70 ? a.strong : null };
  });
  var slabOf = function (v) { return v == null ? 4 : v >= 90 ? 0 : v >= 80 ? 1 : v >= 70 ? 2 : 3; };
  var SLAB = [['Excellent', '90% and above', GOLD], ['Strong', '80\u201389%', GREEN], ['Developing', '70\u201379%', AMBER], ['Needs support', 'below 70%', RED], ['Not yet assessed', 'no quiz taken yet', GREY]];
  var cnt = [0, 0, 0, 0, 0]; SC.forEach(function (x) { x.slab = slabOf(x.avg); cnt[x.slab]++; });
  var above80 = cnt[0] + cnt[1], assessed = n - cnt[4];
  var slabChip = function (i) { return '<span class="pill" style="background:' + SLAB[i][2] + ';color:' + (i === 0 || i === 4 ? '#1b1500' : '#fff') + '">' + SLAB[i][0] + '</span>'; };
  var areaCell = function (x, good) { return x ? '<span style="color:' + (good ? GREEN : RED) + ';font-weight:700">' + esc(tname(x)) + '</span> <span class="mut sm">' + x.pct + '%</span>' : '<span class="mut">\u2014</span>'; };
  var h = hero('Cohort report', c.client + ' \u00b7 ' + c.name, esc(c.market) + (c.starts_on ? ' \u00b7 ' + DT(c.starts_on) + ' to ' + (c.ends_on ? DT(c.ends_on) : 'open') : '') + ' \u00b7 pass mark ' + c.pass_pct + '% \u00b7 ' + co.length + (co.length === 1 ? ' lesson' : ' lessons') + perSub(), internal ? 'INTERNAL \u00b7 NOT FOR CLIENT' : 'CLIENT REPORT');

  h += '<h2>Summary</h2><div class="two" style="grid-template-columns:170px 1fr;gap:18px;align-items:center"><div style="text-align:center">' + donut(done, prog, none) + '<div class="lg" style="justify-content:center"><span><i style="background:' + GREEN + '"></i>' + done + ' done</span><span><i style="background:' + GOLD + '"></i>' + prog + ' in progress</span><span><i style="background:' + GREY + '"></i>' + none + ' not started</span></div></div>' +
    '<div class="kpis">' + kpi(n, 'Enrolled') + kpi(n - none, 'Started') + kpi(done, 'Completed all lessons') + kpi(avg(allBest) == null ? '\u2014' : avg(allBest) + '%', 'Average best score') + kpi(took ? PCT(fp, took) + '%' : '\u2014', 'Passed quiz first time') + '</div></div>';

  // insights
  var scored = lv.filter(function (x) { return x.v != null; }).sort(function (a, b) { return b.v - a.v; }), I = '';
  I += ins('', '<b>' + done + ' of ' + n + '</b> learners (' + PCT(done, n) + '%) have completed every lesson; ' + prog + ' are part-way and ' + none + ' have not started.');
  if (scored.length >= 2) I += ins('good', 'Strongest lesson: <b>' + esc(lname(scored[0].title)) + '</b> (' + scored[0].v + '% average best score). Weakest: <b>' + esc(lname(scored[scored.length - 1].title)) + '</b> (' + scored[scored.length - 1].v + '%).');
  else if (scored.length === 1) I += ins('good', 'Average best score in <b>' + esc(lname(scored[0].title)) + '</b> is ' + scored[0].v + '%.');
  var f4 = scored.filter(function (x) { return FOURC[x.course]; });
  if (f4.length >= 2) I += ins(f4[f4.length - 1].v < 80 ? 'warn' : '', 'Across the 4Cs, <b>' + esc(lname(f4[f4.length - 1].title)) + '</b> is the area to reinforce (' + f4[f4.length - 1].v + '%), and <b>' + esc(lname(f4[0].title)) + '</b> the strongest (' + f4[0].v + '%).');
  if (rk.weak.length) I += ins(rk.weak[0].pct < 70 ? 'bad' : 'warn', 'Learners found <b>' + esc(rk.weak[0].label) + '</b> hardest: ' + rk.weak[0].pct + '% of answers correct (' + rk.weak[0].n + ' answers).');
  if (took) I += ins('', '<b>' + PCT(fp, took) + '%</b> of quiz takers passed at the first attempt (' + fp + ' of ' + took + ').');
  h += I;

  h += '<h2>Associate performance</h2><div class="kpis">' + kpi(assessed ? above80 + ' of ' + assessed : '\u2014', 'Scoring 80% or above') + kpi(assessed ? PCT(above80, assessed) + '%' : '\u2014', 'Share at 80%+') + kpi(cnt[0], 'Excellent (90%+)') + kpi(cnt[3], 'Need support (below 70%)') + '</div>' +
    '<div class="card" style="margin-top:10px"><div style="display:flex;height:22px;border-radius:11px;overflow:hidden;background:#eef1f5">' + SLAB.map(function (z, i) { return cnt[i] ? '<div style="width:' + (100 * cnt[i] / Math.max(n, 1)) + '%;background:' + z[2] + '"></div>' : ''; }).join('') + '</div>' +
    '<table style="margin-top:10px"><thead><tr><th>Performance band</th><th>Score range</th><th>Associates</th><th>Share</th></tr></thead><tbody>' + SLAB.map(function (z, i) { return '<tr><td>' + slabChip(i) + '</td><td>' + z[1] + '</td><td><b>' + cnt[i] + '</b></td><td>' + PCT(cnt[i], n) + '%</td></tr>'; }).join('') + '</tbody></table><div class="mut sm" style="margin-top:6px">Each associate is placed by the average of their best quiz scores across the lessons they have taken.</div></div>';

  var top = SC.filter(function (x) { return x.avg != null; }).sort(function (a, b) { return b.avg - a.avg || b.pass - a.pass || a.att - b.att; }).slice(0, 10);
  h += '<h2>Top performers</h2>' + (top.length ? '<table><thead><tr><th>#</th><th>Associate</th><th>Average score</th><th>Lessons passed</th><th>With 100%</th><th>Strongest area</th></tr></thead><tbody>' + top.map(function (x, i) {
    return '<tr><td><span style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:50%;text-align:center;font-weight:800;font-size:12px;background:' + (i < 3 ? GOLD : '#e9edf3') + ';color:#1b1500">' + (i + 1) + '</span></td><td><b>' + esc(x.l.name) + '</b></td><td><b style="color:' + band(x.avg) + '">' + x.avg + '%</b></td><td>' + x.pass + ' of ' + co.length + '</td><td>' + x.p100 + '</td><td>' + areaCell(x.strong, true) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="mut">Appears once associates have taken a quiz.</div>');

  h += '<h2>Performance by lesson</h2><div class="two"><div class="card">' + lessonBars(co.map(function (k) { return { label: lname(k.title), v: k.avg_pct, note: k.passed + ' of ' + k.enrolled + ' passed' }; }), c.pass_pct) + '<div class="mut sm" style="margin-top:6px">Average of each learner\u2019s best quiz score.</div></div>' +
    '<div class="card" style="text-align:center">' + (fourCRadar(lv) ? '<b style="font-size:12.5px;color:' + NAVY + '">The 4Cs at a glance</b>' + fourCRadar(lv) : '<div class="mut" style="padding:30px 0">The 4Cs chart appears once at least three of Carat, Color, Clarity and Cut have scores.</div>') + '</div></div>';

  h += '<h2>Strengths and areas to reinforce</h2><div class="card">' + heat(co, t.topics || [], tmap, 3) + '</div>';
  if (rk.weak.length || rk.strong.length) {
    h += '<div class="two" style="margin-top:12px"><div class="card"><b style="color:' + RED + '">Areas to reinforce</b>' + (rk.weak.length ? rk.weak.map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px"><span>' + esc(x.label) + '</span><b style="color:' + band(x.pct) + '">' + x.pct + '%</b></div>'; }).join('') : '<div class="mut">None, every topic is at 80% or above.</div>') + '</div>' +
      '<div class="card"><b style="color:' + GREEN + '">Strongest topics</b>' + (rk.strong.length ? rk.strong.map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px"><span>' + esc(x.label) + '</span><b style="color:' + band(x.pct) + '">' + x.pct + '%</b></div>'; }).join('') : '<div class="mut">No topic at 85% or above yet.</div>') + '</div></div>';
  } else h += '<div class="mut sm" style="margin-top:8px">Topic results appear as learners answer the questions (at least 3 answers per topic).</div>';

  var sup = SC.filter(function (x) { return x.avg != null && x.avg < 70; }).sort(function (a, b) { return a.avg - b.avg; }).slice(0, 10);
  h += '<h2>Associates who need support</h2>' + (sup.length ? '<table><thead><tr><th>Associate</th><th>Average score</th><th>Lessons passed</th><th>Needs work on</th></tr></thead><tbody>' + sup.map(function (x) { return '<tr><td><b>' + esc(x.l.name) + '</b></td><td><b style="color:' + band(x.avg) + '">' + x.avg + '%</b></td><td>' + x.pass + ' of ' + co.length + '</td><td>' + areaCell(x.weak, false) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="mut">No associate is below 70%.</div>');

  var R = [], nm = function (arr) { return arr.slice(0, 6).map(function (x) { return esc(x.l.name); }).join(', ') + (arr.length > 6 ? ' and ' + (arr.length - 6) + ' more' : ''); };
  rk.weak.slice(0, 3).forEach(function (x) { R.push([x.pct < 70 ? 'bad' : 'warn', 'Run a short refresher on <b>' + esc(x.label) + '</b>: only ' + x.pct + '% of answers were correct (' + x.n + ' answers).']); });
  var f4w = scored.filter(function (x) { return FOURC[x.course]; }); if (f4w.length && f4w[f4w.length - 1].v < 80) R.push(['warn', 'Reinforce <b>' + esc(lname(f4w[f4w.length - 1].title)) + '</b> in live sessions: the average best score is ' + f4w[f4w.length - 1].v + '%.']);
  if (cnt[3]) R.push(['warn', 'Offer coaching to the <b>' + cnt[3] + '</b> associate' + (cnt[3] > 1 ? 's' : '') + ' below 70%' + (internal ? ' (' + nm(SC.filter(function (x) { return x.slab === 3; })) + ')' : '') + ', starting with the topics shown in the scorecard.']);
  if (none) R.push(['', 'Encourage the <b>' + none + '</b> associate' + (none > 1 ? 's' : '') + ' who have not started yet' + (internal ? ' (' + nm(SC.filter(function (x) { return x.st === 'Not started'; })) + ')' : '') + '.']);
  if (took && PCT(fp, took) < 60) R.push(['warn', 'Only <b>' + PCT(fp, took) + '%</b> pass the quiz at the first attempt. A short revision step before the quiz could help.']);
  if (above80 >= 3) R.push(['good', 'Recognise the top performers, and consider inviting them to support colleagues as peer mentors.']);
  if (!R.length) R.push(['good', 'Results are strong across the board. Keep up the current approach.']);
  h += '<h2>Suggestions</h2>' + R.map(function (r) { return ins(r[0], r[1]); }).join('');

  h += '<h2>Results by lesson</h2><table><thead><tr><th>Lesson</th><th>Started</th><th>Passed</th><th>With 100%</th><th>Avg score</th><th>Avg quiz tries</th><th>Passed 1st time</th><th>Avg days to pass</th></tr></thead><tbody>' +
    co.map(function (k) {
      var f = first.filter(function (x) { return x.course === k.course; })[0], dy = (t.days || []).filter(function (x) { return x.course === k.course; })[0];
      return '<tr><td><b>' + esc(lname(k.title)) + '</b></td><td>' + k.started + ' of ' + k.enrolled + '</td><td>' + k.passed + ' <span class="mut">(' + PCT(k.passed, k.enrolled) + '%)</span></td><td>' + k.pass100 + '</td><td><b style="color:' + band(k.avg_pct) + '">' + (k.avg_pct == null ? '\u2014' : k.avg_pct + '%') + '</b></td><td>' + (k.avg_attempts == null ? '\u2014' : k.avg_attempts) + '</td><td>' + (f ? PCT(f.first_pass, f.took) + '%' : '\u2014') + '</td><td>' + (dy ? dy.days : '\u2014') + '</td></tr>';
    }).join('') + '</tbody></table>';

  var dh = co.filter(function (k) { return k.dist && sum(k.dist) > 0; });
  if (dh.length) h += '<h2>How scores are spread</h2><div class="two">' + dh.map(function (k) {
    var mx = Math.max.apply(null, k.dist);
    return '<div class="card"><b style="color:' + NAVY + '">' + esc(lname(k.title)) + '</b><div class="mut sm">Learners by best quiz score (%)</div><div class="dist" style="margin-top:8px">' + k.dist.map(function (v, i) { return '<div><i style="height:' + Math.max(v ? 6 : 0, Math.round(58 * v / mx)) + 'px;background:' + DISTCOL[i] + '"></i>' + v + '</div>'; }).join('') + '</div><div class="dist" style="height:auto;margin-top:2px">' + DISTLAB.map(function (x) { return '<div class="mut" style="font-weight:400;font-size:9.5px">' + x + '</div>'; }).join('') + '</div></div>';
  }).join('') + '</div>';

  var card = SC.slice().sort(function (a, b) { return (b.avg == null ? -1 : b.avg) - (a.avg == null ? -1 : a.avg) || a.l.name.localeCompare(b.l.name); });
  h += '<h2>Associate scorecard</h2><table><thead><tr><th>Associate</th><th>Average</th><th>Band</th><th>Passed</th><th>Strongest area</th><th>Needs work on</th></tr></thead><tbody>' + card.map(function (x) {
    return '<tr><td><b>' + esc(x.l.name) + '</b></td><td><b style="color:' + band(x.avg) + '">' + (x.avg == null ? '\u2014' : x.avg + '%') + '</b></td><td>' + slabChip(x.slab) + '</td><td>' + x.pass + ' of ' + co.length + '</td><td>' + areaCell(x.strong, true) + '</td><td>' + areaCell(x.weak, false) + '</td></tr>'; }).join('') + '</tbody></table>';
  h += '<h2>Results by associate and lesson</h2><table><thead><tr><th>Name</th><th>Email / ID</th><th>Status</th>' + co.map(function (k) { return '<th>' + esc(lname(k.title)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    L.map(function (l, i) {
      var by = {}; (l.progress || []).forEach(function (p) { by[p.course] = p; });
      return '<tr><td><b>' + esc(l.name) + '</b></td><td>' + esc(l.email) + (l.emp_id ? '<br><span class="mut sm">' + esc(l.emp_id) + '</span>' : '') + '</td><td>' + sPill(st[i]) + '</td>' + co.map(function (k) { return '<td>' + chip(by[k.course], k.sections) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';

  if (internal) {
    var fu = L.filter(function (l, i) { return st[i] !== 'Completed'; });
    h += '<h2>Needs a follow-up (internal)</h2>' + (fu.length ? '<table><thead><tr><th>Name</th><th>Status</th><th>Last seen</th></tr></thead><tbody>' + fu.map(function (l) { return '<tr><td><b>' + esc(l.name) + '</b></td><td>' + sPill(lstatus(l, co)) + '</td><td>' + (l.last_seen ? DT(l.last_seen) : 'Never signed in') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="mut">Everyone has completed.</div>');
    h += '<h2>Questions answered wrongly most often (internal)</h2>' + ((d.hard || []).length ? '<table><thead><tr><th>Lesson</th><th>Where</th><th>Question</th><th>Wrong</th></tr></thead><tbody>' + d.hard.map(function (q) { return '<tr><td>' + esc(q.course) + '</td><td>' + (q.kind === 'cfu' ? 'CFU after video ' + q.sec : 'Quiz') + '</td><td>' + esc(q.question) + '</td><td class="bad">' + q.wrong_pct + '% of ' + q.answers + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="mut">Not enough answers yet.</div>');
  }
  var fileTitle = 'IGI eLearning - ' + c.client + ' - ' + c.name + ' - ' + (internal ? 'Internal Cohort Report' : 'Cohort Report') + ' - ' + new Date().toISOString().slice(0, 10);
  return { file: fileTitle, body: h, foot: internal ? 'Internal. Not for client distribution.' : 'Prepared for ' + esc(c.client) + '.', stats: { cohort: c, n: n, started: n - none, done: done, avg: avg(allBest), first: [took, fp] } };
}

/* ---------------- Individual report ---------------- */
function learnerParts(d, t) {
  var p = d.person, c = d.cohort, cs = d.courses, tmap = tmapOf(t);
  var best = cs.map(function (k) { return { course: k.course, title: k.title, v: k.best_total ? PCT(k.best_score, k.best_total) : null }; });
  var passed = cs.filter(function (k) { return k.grade; }).length, scored = best.filter(function (x) { return x.v != null; }).sort(function (a, b) { return b.v - a.v; });
  var overall = avg(scored.map(function (x) { return x.v; })), tries = sum(cs.map(function (k) { return k.attempts; }));
  var multi = []; cs.forEach(function (k) { k.cfu.forEach(function (x) { if (x.wrong >= 1) multi.push({ label: lname(k.title) + ' \u00b7 video ' + x.sec, tries: x.tries }); }); });
  var rk = topicRank(cs, t.topics || [], tmap, 2), review = rk.all.filter(function (x) { return x.pct < 70; }).sort(function (a, b) { return a.pct - b.pct; });
  var h = hero('Learner report', p.name, esc(c.client) + ' \u00b7 ' + esc(c.name) + ' \u00b7 ' + esc(c.market), passed === cs.length && cs.length ? 'ALL LESSONS PASSED' : '');
  h += '<div class="card" style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 18px"><div><span class="mut sm">Email</span><br><b>' + esc(p.email || '\u2014') + '</b></div><div><span class="mut sm">Employee / student ID</span><br><b>' + esc(p.emp_id || '\u2014') + '</b></div><div><span class="mut sm">Enrolled</span><br><b>' + DT(p.added) + '</b></div><div><span class="mut sm">Last active</span><br><b>' + (p.last_seen ? DT(p.last_seen) : 'Never signed in') + '</b></div></div>';
  h += '<h2>Summary</h2><div class="kpis">' + kpi(passed + ' of ' + cs.length, 'Lessons passed') + kpi(cs.filter(function (k) { return k.grade === 'pass100'; }).length, 'Passed with 100%') + kpi(overall == null ? '\u2014' : overall + '%', 'Average best score') + kpi(tries, 'Quiz attempts') + kpi(multi.length, 'CFUs needing a retry') + '</div>';
  var I = '';
  if (scored.length) I += ins('good', (scored.length > 1 ? 'Strongest lesson: <b>' + esc(lname(scored[0].title)) + '</b> (' + scored[0].v + '%). ' : 'Best score in <b>' + esc(lname(scored[0].title)) + '</b>: ' + scored[0].v + '%. ') + (scored.length > 1 ? 'Weakest: <b>' + esc(lname(scored[scored.length - 1].title)) + '</b> (' + scored[scored.length - 1].v + '%).' : ''));
  if (rk.strong.length) I += ins('good', 'Strong in <b>' + esc(rk.strong.map(function (x) { return x.label; }).join('</b>, <b>')) + '</b>.');
  if (review.length) I += ins(review[0].pct < 50 ? 'bad' : 'warn', 'Topics to revisit: <b>' + esc(review.slice(0, 4).map(function (x) { return x.label + ' (' + x.pct + '%)'; }).join('</b>, <b>')) + '</b>.');
  if (multi.length) I += ins('', 'Needed more than one try on: ' + esc(multi.slice(0, 5).map(function (x) { return x.label + ' (' + x.tries + ' tries)'; }).join(', ')) + '.');
  if (review.length) I += ins('warn', '<b>Suggested next step:</b> revisit ' + esc(review.slice(0, 3).map(function (x) { return x.label; }).join(', ')) + ' before the next attempt.');
  else if (scored.length && scored[0].v >= 80) I += ins('good', '<b>Suggested next step:</b> continue to the remaining lessons; no topic needs extra revision.');
  if (!I) I = ins('', 'Analysis appears once this learner has answered some questions.');
  h += I;

  h += '<h2>Performance by lesson</h2><div class="two"><div class="card">' + lessonBars(best.map(function (x, i) { var k = cs[i]; return { label: lname(x.title), v: x.v, note: k.grade === 'pass100' ? 'Passed with 100%' : k.grade ? 'Passed' : k.attempts ? 'Not yet passed' : k.unlocked > 1 ? 'In progress' : 'Not started' }; }), c.pass_pct) + '</div>' +
    '<div class="card" style="text-align:center">' + (fourCRadar(best) ? '<b style="font-size:12.5px;color:' + NAVY + '">The 4Cs at a glance</b>' + fourCRadar(best) : '<div class="mut" style="padding:30px 0">The 4Cs chart appears once at least three of Carat, Color, Clarity and Cut have scores.</div>') + '</div></div>';

  h += '<h2>Strengths and areas to reinforce</h2><div class="card">' + heat(cs, t.topics || [], tmap, 1) + '</div>';

  h += '<h2>Lesson by lesson</h2>';
  cs.forEach(function (k) {
    var pr = { unlocked: k.unlocked, attempts: k.attempts, best_score: k.best_score, best_total: k.best_total, grade: k.grade };
    h += '<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="font-size:14px;color:' + NAVY + '">' + esc(k.title) + '</b>' + (k.started || k.attempts ? chip(pr, k.sections) : '<span class="pill mut">Not started</span>') + '</div>' +
      '<table style="margin-top:8px"><thead><tr><th>Video</th>' + k.cfu.map(function (x) { return '<th style="text-align:center">' + x.sec + '</th>'; }).join('') + '</tr></thead><tbody><tr><td>Check for Understanding</td>' +
      k.cfu.map(function (x) { return '<td style="text-align:center">' + (x.cleared ? '<span class="ok">\u2713</span><br><span class="mut sm">' + (x.wrong ? (x.wrong + 1) + ' tries' : '1st try') + '</span>' : (x.tries ? '<span class="bad">' + x.tries + ' tries</span>' : '<span class="mut">\u2014</span>')) + '</td>'; }).join('') + '</tr></tbody></table>';
    if (k.quiz.length) h += '<table style="margin-top:8px"><thead><tr><th>Quiz attempt</th><th>Date</th><th>Score</th><th>Result</th></tr></thead><tbody>' + k.quiz.map(function (q, i) { var pc = PCT(q.score, q.total); return '<tr><td>' + (i + 1) + '</td><td>' + DT(q.at) + '</td><td>' + q.score + ' / ' + q.total + ' <span class="mut">(' + pc + '%)</span></td><td>' + (q.passed ? '<span class="pill ' + (pc >= 100 ? 'gold' : 'ok') + '">' + (pc >= 100 ? 'Passed with 100%' : 'Passed') + '</span>' : '<span class="pill bad">Below pass mark</span>') + '</td></tr>'; }).join('') + '</tbody></table>';
    if (k.passed_at) h += '<div class="mut sm" style="margin-top:6px">Passed on ' + DT(k.passed_at) + '</div>';
    h += '</div>';
  });
  var fileTitle = 'IGI eLearning - ' + p.name + ' - Learner Report - ' + new Date().toISOString().slice(0, 10);
  return { file: fileTitle, body: h, foot: 'Learner report \u00b7 ' + esc(p.name) + ' \u00b7 ' + esc(c.client) };
}

var BREAK = '<div style="break-before:page;page-break-before:always"></div>';
function single(p) { return doc(p.file, '', p.body, p.foot); }
function overview(parts, people, internal) {
  var cs = parts.map(function (p) { return p.stats; }), clients = [];
  cs.forEach(function (x) { if (clients.indexOf(x.cohort.client) < 0) clients.push(x.cohort.client); });
  var N = sum(cs.map(function (x) { return x.n; })), S = sum(cs.map(function (x) { return x.started; })), D = sum(cs.map(function (x) { return x.done; }));
  var av = avg(cs.filter(function (x) { return x.avg != null; }).map(function (x) { return x.avg; }));
  var h = hero('Combined report', clients.join(' \u00b7 '), cs.length + ' cohorts' + (people ? ' \u00b7 ' + people + ' individual' + (people > 1 ? 's' : '') : '') + ' \u00b7 ' + N + ' learners', internal ? 'INTERNAL \u00b7 NOT FOR CLIENT' : 'REPORT');
  h += '<h2>Overview</h2><div class="kpis">' + kpi(cs.length, 'Cohorts') + kpi(N, 'Learners') + kpi(S, 'Started') + kpi(D, 'Completed all lessons') + kpi(PCT(D, N) + '%', 'Completion rate') + kpi(av == null ? '\u2014' : av + '%', 'Average best score') + '</div>';
  h += '<h2>Cohort comparison</h2><div class="card">' + lessonBars(cs.map(function (x) { return { label: x.cohort.name, v: x.n ? PCT(x.done, x.n) : null, note: esc(x.cohort.client) + ' \u00b7 ' + x.done + ' of ' + x.n + ' completed' }; }), 0) + '<div class="mut sm">Bars show the completion rate of each cohort.</div></div>';
  h += '<table style="margin-top:12px"><thead><tr><th>Client</th><th>Cohort</th><th>Learners</th><th>Started</th><th>Completed</th><th>Avg score</th><th>Passed quiz 1st time</th></tr></thead><tbody>' +
    cs.slice().sort(function (a, b) { return a.cohort.client.localeCompare(b.cohort.client) || a.cohort.name.localeCompare(b.cohort.name); }).map(function (x) {
      return '<tr><td><b>' + esc(x.cohort.client) + '</b></td><td>' + esc(x.cohort.name) + '</td><td>' + x.n + '</td><td>' + x.started + '</td><td>' + x.done + ' <span class="mut">(' + PCT(x.done, x.n) + '%)</span></td><td><b style="color:' + band(x.avg) + '">' + (x.avg == null ? '\u2014' : x.avg + '%') + '</b></td><td>' + (x.first[0] ? PCT(x.first[1], x.first[0]) + '%' : '\u2014') + '</td></tr>'; }).join('') + '</tbody></table>';
  return h;
}
function multi(parts, people, internal) {
  var cohorts = parts.filter(function (p) { return p.stats; }), inds = parts.filter(function (p) { return !p.stats; }), body = '';
  if (cohorts.length > 1) body += overview(cohorts, inds.length, internal) + BREAK;
  body += parts.map(function (p) { return p.body; }).join(BREAK);
  var names = []; cohorts.forEach(function (p) { if (names.indexOf(p.stats.cohort.client) < 0) names.push(p.stats.cohort.client); });
  var label = names.length && names.length <= 3 ? names.join(' - ') : (cohorts.length + ' cohorts');
  var file = 'IGI eLearning - ' + (cohorts.length ? label + ' - Combined Report' : inds.length + ' Learner Reports') + ' - ' + new Date().toISOString().slice(0, 10);
  return doc(file, '', body, internal ? 'Internal. Not for client distribution.' : 'Prepared for ' + esc(names.join(', ') || 'the selected learners') + '.');
}

function PER() { var p = window.IGIPeriod || {}; return { p_from: p.from || null, p_to: p.to || null, p_mode: p.mode || 'enrolled' }; }
function perSub() { var p = window.IGIPeriod || {}; if (!p.from && !p.to) return ''; return ' \u00b7 Period: ' + (p.from ? DT(p.from) : 'start') + ' to ' + (p.to ? DT(p.to) : 'today') + (p.mode === 'active' ? ' (associates active in this period)' : ' (associates enrolled in this period)'); }
function topics(cohort, learner, cb) { call('el_topics', Object.assign({ p_cohort: cohort || null, p_learner: learner || null }, cohort ? PER() : {}), function (e, d) { cb(d && d.status === 'ok' ? d : { topics: [], first: [], days: [], titles: [] }); }); }
function fetchCohort(id, internal, cb) {
  call('el_cohort_report', Object.assign({ p_cohort: id }, PER()), function (e, d) { if (!d || d.status !== 'ok') return cb(null); topics(id, null, function (t) {
    call('el_assoc_topics', Object.assign({ p_cohort: id }, PER()), function (e2, ad) { t.assoc = ad && ad.status === 'ok' ? ad.rows : []; var r = null; try { r = cohortParts(d, t, internal); } catch (x) { if (window.console) console.error(x); } cb(r); }); }); });
}
function fetchPerson(id, cb) {
  call('el_learner_report', { p_id: id }, function (e, d) { if (!d || d.status !== 'ok') return cb(null); topics(null, id, function (t) { var r = null; try { r = learnerParts(d, t); } catch (x) { if (window.console) console.error(x); } cb(r); }); });
}
/* Generate one document from any mix of cohorts and individuals. */
function overlay() {
  var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;display:flex;flex-direction:column';
  d.innerHTML = '<div style="padding:8px 14px;background:#0d1b2e;color:#fff;display:flex;gap:10px;align-items:center;font:14px sans-serif"><b style="flex:1">Report</b><button id="ov-x" style="padding:7px 14px;border:0;border-radius:8px;cursor:pointer">Close</button></div><iframe id="ov-f" style="flex:1;border:0;width:100%"></iframe>';
  document.body.appendChild(d);
  var f = d.querySelector('#ov-f');
  d.querySelector('#ov-x').onclick = function () { d.parentNode.removeChild(d); };
  return { document: { open: function () { f.contentDocument.open(); }, write: function (h) { f.contentDocument.write(h); }, close: function () { f.contentDocument.close(); } }, close: function () { d.parentNode && d.parentNode.removeChild(d); } };
}
function generate(cohortIds, personIds, internal) {
  var w = window.open('', '_blank'); if (!w) { w = overlay(); }
  var total = cohortIds.length + personIds.length, done = 0, parts = [], jobs = cohortIds.map(function (id) { return function (cb) { fetchCohort(id, internal, cb); }; }).concat(personIds.map(function (id) { return function (cb) { fetchPerson(id, cb); }; }));
  var say = function () { try { w.document.open(); w.document.write('<p style="font-family:sans-serif;padding:24px">Preparing your report\u2026 ' + done + ' of ' + total + '</p>'); w.document.close(); } catch (x) {} };
  var bad = function (m) { try { w.document.open(); w.document.write('<p style="font-family:sans-serif;padding:24px;color:#b91c1c">' + m + '</p>'); w.document.close(); } catch (x) {} toast(m, 'error'); };
  say();
  logoData(function () { (function next(i) {
    if (i >= jobs.length) {
      parts = parts.filter(Boolean); if (!parts.length) return bad('Could not build the report. Please refresh the page (Cmd+Shift+R) and try again.');
      try { w.document.open(); w.document.write(parts.length === 1 ? single(parts[0]) : multi(parts, personIds.length, internal)); w.document.close(); } catch (x) { bad('Could not draw the report: ' + (x && x.message)); }
      return;
    }
    var finished = false, fin = function (p) { if (finished) return; finished = true; parts.push(p); done++; say(); next(i + 1); };
    try { jobs[i](fin); } catch (x) { fin(null); }
  })(0); });
}
function creport(id, internal) { var I = window.IGIEL; generate([id || (I && I.currentCohort && I.currentCohort())], [], !!internal); }
function lreport(id) { generate([], [id], false); }

/* ---------------- Report builder: tick cohorts (grouped by client) and add individuals ---------------- */
var B = { cohorts: [], selC: {}, selP: {}, open: false, q: '', mk: '' };
var MK = { US: 'United States', BE: 'Belgium', CN: 'China', HK: 'Hong Kong', AE: 'UAE', ME: 'Middle East', OTHER: 'Other' };
function vis() { var q = B.q.toLowerCase(); return B.cohorts.filter(function (c) { return (!B.mk || c.market === B.mk) && (!q || (c.name + ' ' + c.client).toLowerCase().indexOf(q) >= 0); }); }
function builder(cohorts, mountId) {
  B.cohorts = cohorts || []; B.mount = document.getElementById(mountId || 'el-builder'); if (!B.mount) return;
  B.selC = {}; B.selP = {}; B.open = false; B.q = ''; B.mk = ''; drawB();
  if (!B.bound) { B.bound = true; document.addEventListener('click', function (e) { if (B.open && !e.target.closest('#rb-wrap')) { B.open = false; var p = document.getElementById('rb-panel'); if (p) p.style.display = 'none'; } }); }
}
function nSel() { return Object.keys(B.selC).filter(function (k) { return B.selC[k]; }); }
function drawB() {
  var BT = 'background:#0d1b2e;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit', BT2 = 'background:#fff;color:#0d1b2e;border:1px solid #0d1b2e;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit';
  var cs = nSel(), ps = Object.keys(B.selP);
  B.mount.innerHTML = '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;margin-bottom:16px;background:#f8fafc"><b>\u1f4c4 Build a report</b> <span style="color:#64748b;font-size:12.5px">Tick one or more cohorts and/or add individuals, then create one PDF-ready report. The period chosen above is applied to cohort reports.</span>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start;margin-top:10px"><div id="rb-wrap" style="position:relative"><button style="' + BT2 + '" onclick="IGIReports.toggle()">Cohorts \u25be <span style="font-weight:400">' + (cs.length ? cs.length + ' selected' : 'none selected') + '</span></button><div id="rb-panel" style="display:' + (B.open ? 'block' : 'none') + ';position:absolute;z-index:30;top:38px;left:0;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.18);width:340px;max-height:360px;overflow:auto;padding:10px"></div></div>' +
    '<div style="flex:1;min-width:240px"><input id="rb-find" placeholder="Add an individual: name, email or ID" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;width:100%" oninput="IGIReports.findP(this.value)"><div id="rb-res"></div></div></div>' +
    '<div id="rb-chips" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + cs.map(function (id) { var c = B.cohorts.filter(function (x) { return x.id === id; })[0]; return c ? '<span style="background:#e8eef9;border-radius:20px;padding:3px 10px;font-size:12px">' + esc(c.client) + ' \u00b7 ' + esc(c.name) + ' <a href="#" onclick="IGIReports.tick(\'' + id + '\',false);return false" style="text-decoration:none;color:#c0392b">\u2715</a></span>' : ''; }).join('') +
    ps.map(function (id) { return '<span style="background:#fbf1d6;border-radius:20px;padding:3px 10px;font-size:12px">' + esc(B.selP[id]) + ' <a href="#" onclick="IGIReports.untickP(\'' + id + '\');return false" style="text-decoration:none;color:#c0392b">\u2715</a></span>'; }).join('') + '</div>' +
    '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button style="' + BT + '" onclick="IGIReports.go(false)">Create client report</button><button style="' + BT2 + '" onclick="IGIReports.go(true)">Create internal report</button><span style="font-size:12px;color:#64748b;align-self:center">Tick a cohort first, then press a button. The client report holds results only. The internal report adds follow-up names and hard questions.</span></div><div id="rb-msg" style="display:none;margin-top:8px;padding:9px 12px;border-radius:8px;background:#fdecea;color:#b42318;font-weight:700;font-size:13px">&#9888; Please select a cohort first. Open the Cohorts list above and tick one or more cohorts (or add a person), then press Create report.</div></div>';
  drawPanel();
}
function drawPanel() {
  var p = document.getElementById('rb-panel'); if (!p) return;
  var q = B.q.toLowerCase(), by = {}; vis().forEach(function (c) { (by[c.client] = by[c.client] || []).push(c); });
  var h = '<input placeholder="Filter cohorts" value="' + esc(B.q) + '" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;margin-bottom:6px" oninput="IGIReports.filt(this.value)"><select onchange="IGIReports.mk(this.value)" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;margin-bottom:6px"><option value="">All countries</option>' + (function () { var u = {}; B.cohorts.forEach(function (c) { u[c.market] = 1; }); return Object.keys(u).sort().map(function (x) { return '<option value="' + x + '"' + (x === B.mk ? ' selected' : '') + '>' + (MK[x] || x) + '</option>'; }).join(''); })() + '</select><div style="font-size:12px;margin-bottom:6px"><a href="#" onclick="IGIReports.all(true);return false">Select all shown</a> \u00b7 <a href="#" onclick="IGIReports.all(false);return false">Clear</a></div>';
  Object.keys(by).sort().forEach(function (cl) {
    var ids = by[cl].map(function (c) { return c.id; }), allOn = ids.every(function (i) { return B.selC[i]; });
    h += '<label style="display:block;margin-top:6px;font-weight:700;font-size:13px"><input type="checkbox" ' + (allOn ? 'checked' : '') + ' onchange="IGIReports.client(\'' + esc(cl).replace(/'/g, '\\\'') + '\',this.checked)"> ' + esc(cl) + '</label>' +
      by[cl].map(function (c) { return '<label style="display:block;margin:3px 0 0 22px;font-size:13px"><input type="checkbox" ' + (B.selC[c.id] ? 'checked' : '') + ' onchange="IGIReports.tick(\'' + c.id + '\',this.checked)"> ' + esc(c.name) + ' <span style="color:#94a3b8">(' + c.learners + ')</span></label>'; }).join('');
  });
  if (!Object.keys(by).length) h += '<div style="color:#64748b;font-size:13px">No cohorts match.</div>';
  p.innerHTML = h;
}
window.IGIReports = {
  toggle: function () { B.open = !B.open; document.getElementById('rb-panel').style.display = B.open ? 'block' : 'none'; if (B.open) drawPanel(); },
  tick: function (id, on) { B.selC[id] = !!on; var mm = document.getElementById('rb-msg'); if (mm) mm.style.display = 'none'; var keep = B.open; drawB(); B.open = keep; document.getElementById('rb-panel').style.display = keep ? 'block' : 'none'; },
  client: function (cl, on) { vis().forEach(function (c) { if (c.client === cl) B.selC[c.id] = !!on; }); var keep = B.open; drawB(); B.open = keep; document.getElementById('rb-panel').style.display = keep ? 'block' : 'none'; },
  all: function (on) { vis().forEach(function (c) { B.selC[c.id] = !!on; }); var keep = B.open; drawB(); B.open = keep; document.getElementById('rb-panel').style.display = keep ? 'block' : 'none'; },
  filt: function (v) { B.q = v; drawPanel(); },
  mk: function (v) { B.mk = v; drawPanel(); },
  findP: function (v) {
    var el = document.getElementById('rb-res'); if (String(v).trim().length < 2) { el.innerHTML = ''; return; }
    clearTimeout(B.t); B.t = setTimeout(function () { call('el_find_person', { p_q: v }, function (e, d) {
      if (!d || d.status !== 'ok') return;
      B.found = {}; d.rows.forEach(function (r) { B.found[r.id] = r; });
      el.innerHTML = '<div style="border:1px solid #e2e8f0;border-radius:8px;background:#fff;margin-top:4px;max-height:180px;overflow:auto">' + (d.rows.length ? d.rows.map(function (r) { return '<label style="display:block;padding:5px 10px;font-size:13px;border-bottom:1px solid #eef2f7"><input type="checkbox" ' + (B.selP[r.id] ? 'checked' : '') + ' onchange="IGIReports.tickP(\'' + r.id + '\',this.checked)"> <b>' + esc(r.name) + '</b> <span style="color:#64748b">' + esc(r.email) + ' \u00b7 ' + esc(r.cohort) + '</span></label>'; }).join('') : '<div style="padding:6px 10px;color:#64748b;font-size:13px">Nobody matches.</div>') + '</div>';
    }); }, 250);
  },
  tickP: function (id, on) { if (on) B.selP[id] = (B.found && B.found[id] ? B.found[id].name : 'Person'); else delete B.selP[id]; var q = (document.getElementById('rb-find') || {}).value, keep = B.open; drawB(); B.open = keep; if (q) { document.getElementById('rb-find').value = q; IGIReports.findP(q); } },
  untickP: function (id) { delete B.selP[id]; var keep = B.open; drawB(); B.open = keep; },
  go: function (internal) {
    if (!nSel().length && !Object.keys(B.selP).length) { B.open = true; var pn = document.getElementById('rb-panel'); if (pn) { pn.style.display = 'block'; drawPanel(); } var m = document.getElementById('rb-msg'); if (m) { m.style.display = 'block'; } toast('Please select a cohort first.', 'error'); return; }
    var cl = []; nSel().forEach(function (id) { var c = B.cohorts.filter(function (x) { return x.id === id; })[0]; if (c && cl.indexOf(c.client) < 0) cl.push(c.client); });
    if (!internal && cl.length > 1 && !confirm('This client report mixes ' + cl.length + ' clients (' + cl.join(', ') + '). Send a client report to ONE client only. Create it anyway?')) return;
    generate(nSel(), Object.keys(B.selP), !!internal);
  }
};
window.IGIEL = window.IGIEL || {};
window.IGIEL.creport = creport; window.IGIEL.lreport = lreport; window.IGIEL.builder = builder;
})();
