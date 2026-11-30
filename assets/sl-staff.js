/* Smart Learning tab for staff portals (instructor + counsellor), 2026-11-30, per Sunil.
   Same course view, player and quizzes as the student portal (student.html), keyed by the
   staff member's sl_access row (student_id 'STAFF:<NAME>', granted by the HOD in Admin →
   Smart Learning). Usage: IGISLStaff.open(name) when the tab is shown; needs a #sl-wrap
   element, shared.js (gasGet) and films.js (IGIFilms). */
(function () {
if (!document.getElementById('sl-staff-css')) {
  var st = document.createElement('style'); st.id = 'sl-staff-css';
  st.textContent = '.slbtn{background:#0d1b2e;color:#fff;border:0;border-radius:8px;padding:9px 16px;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit}.slbtn[disabled]{cursor:not-allowed}';
  document.head.appendChild(st);
}
var _slData = null;
function slFmt(iso) {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso; }
}
function slStateRow(icon, title, sub, right, tone, act) {
  var col = { done: '#065F46', open: '#1D4ED8', soon: '#6B7280', locked: '#9CA3AF' }[tone] || '#374151';
  return '<div' + (act ? ' onclick="' + act + '" role="button" tabindex="0"' : '') + ' style="display:flex;gap:10px;align-items:center;padding:10px 12px;border-top:1px solid #F1F1EE;' + (act ? 'cursor:pointer;' : '') + 'opacity:' + (tone === 'locked' ? '0.6' : '1') + '">' +
    '<div style="font-size:18px;width:24px;text-align:center">' + icon + '</div>' +
    '<div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700;color:#0d1b2e">' + escapeHtmlSL(title) + '</div>' +
    (sub ? '<div style="font-size:11.5px;color:#6B7280;margin-top:2px">' + sub + '</div>' : '') + '</div>' +
    '<div style="font-size:11.5px;font-weight:700;color:' + col + ';white-space:nowrap">' + right + '</div></div>';
}
function escapeHtmlSL(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* ---- Smart Learning player + quizzes ------------------------------------------------ */
var _slQuiz = null;
function slSid() { return window.__slStaffSid || ''; }
function slModal(html) {
  var m = document.getElementById('sl-modal');
  if (!m) {
    m = document.createElement('div'); m.id = 'sl-modal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(13,27,46,.78);z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px';
    document.body.appendChild(m);
  }
  m.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:760px;width:100%;margin:auto;padding:16px 16px 18px;position:relative">' +
    '<button onclick="slCloseModal()" aria-label="Close" style="position:absolute;right:10px;top:8px;border:0;background:none;font-size:22px;cursor:pointer;color:#6B7280">×</button>' + html + '</div>';
  m.style.display = 'flex'; document.body.style.overflow = 'hidden';
}
function slCloseModal() {
  var m = document.getElementById('sl-modal'); if (m) { var v = m.querySelector('video'); if (v) v.pause(); m.style.display = 'none'; m.innerHTML = ''; }
  document.body.style.overflow = ''; _slQuiz = null;
}
function slFindModule(prog, id) {
  var found = null;
  (_slData || []).forEach(function(p) { if (p.programme !== prog) return; (p.weeks || []).forEach(function(w) { w.modules.forEach(function(m) { if (m.id === id) found = m; }); }); });
  return found;
}
var SL_NOQUIZ = { 'dg-welcome': 1, 'dg-parts-polished': 1 }; // modules with no quiz: "Mark as watched"
function slPlay(id) {
  var m = null; (_slData || []).forEach(function(p) { (p.weeks || []).forEach(function(w) { w.modules.forEach(function(x) { if (x.id === id) m = x; }); }); });
  if (!window.IGIFilms) { alert('The video player is still loading. Please try again in a moment.'); return; }
  IGIFilms.playSl(id, m ? m.title : '', slSid(), m ? m.programme : '');
}
function slMarkWatched(prog, id) {
  gasGet({ action: 'slMarkWatched', studentId: slSid(), programme: prog, moduleId: id }, function(e, r) {
    if (e || !r || r.status !== 'ok') { slModal('<div style="padding:22px 6px;font-size:14px">Could not save. Please try again.</div>'); return; }
    slCloseModal(); IGISLStaff.reload();
  });
}
function slOpenModule(prog, id) {
  var m = slFindModule(prog, id); if (!m) return;
  var passed = m.state === 'done';
  slModal('<div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#B87A10;font-weight:700">' + (m.film ? '🎬 ' + escapeHtmlSL(m.film) : 'Lesson') + '</div>' +
    '<div style="font-size:18px;font-weight:800;color:#0d1b2e;margin:4px 30px 10px 0">' + escapeHtmlSL(m.title) + '</div>' +
    (m.videoUrl ? '<div onclick="slPlay(\'' + id + '\')" role="button" tabindex="0" style="cursor:pointer;aspect-ratio:16/9;border-radius:10px;background:linear-gradient(135deg,#0d1b2e,#1b3355);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff"><div style="width:64px;height:64px;border-radius:50%;background:#B87A10;display:flex;align-items:center;justify-content:center;font-size:28px">▶</div><div style="margin-top:10px;font-size:13px;opacity:.85">Tap to play</div></div>' : '<div style="padding:24px;text-align:center;color:#6B7280;background:#F7F7F4;border-radius:10px">Video coming soon.</div>') +
    '<div style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
    (passed ? '<span style="font-size:13px;color:#065F46;font-weight:700">' + (SL_NOQUIZ[id] ? '✅ Watched' : '✅ Quiz passed · ' + (m.quizBest != null ? m.quizBest + '/5' : '')) + '</span>' : SL_NOQUIZ[id] ? '<button class="slbtn" onclick="slMarkWatched(\'' + prog + '\',\'' + id + '\')">Mark as watched</button><span style="font-size:12px;color:#6B7280">Opens the next module.</span>' :
      '<button class="slbtn" onclick="slStartQuiz(\'' + prog + '\',\'' + id + '\')">Take the 5-question quiz</button><span style="font-size:12px;color:#6B7280">Get 4 right to unlock the next module.</span>') + '</div>');
}
function slStartQuiz(prog, id) {
  slModal('<div style="padding:30px;text-align:center;color:#6B7280">Preparing your questions…</div>');
  gasGet({ action: 'slStartQuiz', studentId: slSid(), programme: prog, moduleId: id }, function(e, r) {
    if (e || !r || r.status !== 'ok') {
      var why = (r && r.reason) || 'error', msg = 'Could not start the quiz. Please try again.';
      if (why === 'wait') msg = 'You can retake this test after ' + new Date(r.next_at).toLocaleString('en-IN') + ' (24 hours between attempts).';
      else if (why === 'attempts_used') msg = 'You have used all 3 attempts. Please speak to the HOD.';
      else if (why === 'questions_not_ready') msg = 'The questions for this quiz are not loaded yet. Please check back soon.';
      else if (why === 'no_access') msg = 'Your Smart Learning access is not active.';
      slModal('<div style="padding:22px 6px;font-size:14px;color:#0d1b2e">' + escapeHtmlSL(msg) + '</div>'); return;
    }
    _slQuiz = { prog: prog, id: id, attempt: r.attempt_id, qs: r.questions, ans: {}, weekly: !!r.weekly };
    slRenderQuiz();
  });
}
function slRenderQuiz() {
  var q = _slQuiz; if (!q) return;
  var done = Object.keys(q.ans).length;
  slModal('<div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#B87A10;font-weight:700">' + (q.weekly ? 'Weekly test · ' + q.qs.length + ' questions' : 'Quiz · ' + q.qs.length + ' questions') + '</div>' +
    '<div style="font-size:12px;color:#6B7280;margin:4px 0 12px">' + (q.weekly ? '60% to pass.' : '4 right to pass.') + ' Answered ' + done + ' of ' + q.qs.length + '.</div>' +
    q.qs.map(function(x, i) {
      return '<div style="margin:0 0 14px"><div style="font-size:14px;font-weight:700;color:#0d1b2e;margin-bottom:6px">' + (i + 1) + '. ' + escapeHtmlSL(x.question) + '</div>' +
        x.options.map(function(o, j) {
          var on = q.ans[x.id] === j;
          return '<label style="display:flex;gap:8px;align-items:flex-start;padding:8px 10px;margin-bottom:4px;border:1.5px solid ' + (on ? '#1D4ED8' : '#E5E7EB') + ';border-radius:8px;cursor:pointer;background:' + (on ? '#EFF6FF' : '#fff') + ';font-size:13.5px">' +
            '<input type="radio" name="slq' + i + '" ' + (on ? 'checked' : '') + ' onchange="slPick(\'' + x.id + '\',' + j + ')" style="margin-top:3px"><span>' + escapeHtmlSL(o) + '</span></label>';
        }).join('') + '</div>';
    }).join('') +
    '<button class="slbtn" ' + (done < q.qs.length ? 'disabled style="opacity:.5"' : '') + ' onclick="slSubmit()">Submit answers</button>');
}
function slPick(id, j) { if (!_slQuiz) return; _slQuiz.ans[id] = j; var y = document.getElementById('sl-modal').scrollTop; slRenderQuiz(); document.getElementById('sl-modal').scrollTop = y; }
function slSubmit() {
  var q = _slQuiz; if (!q) return;
  slModal('<div style="padding:30px;text-align:center;color:#6B7280">Marking…</div>');
  gasGet({ action: 'slSubmitQuiz', attemptId: q.attempt, answers: JSON.stringify(q.ans) }, function(e, r) {
    if (e || !r || r.status !== 'ok') { slModal('<div style="padding:22px 6px;font-size:14px">Could not submit. Please try again.</div>'); return; }
    var pass = r.passed;
    var body = '<div style="text-align:center;padding:14px 0 6px"><div style="font-size:40px">' + (pass ? '🎉' : '📘') + '</div>' +
      '<div style="font-size:20px;font-weight:800;color:#0d1b2e;margin-top:4px">' + (pass ? 'Passed' : 'Not yet') + ' · ' + r.score + '/' + r.total + (q.weekly ? ' (' + r.percent + '%)' : '') + '</div>' +
      '<div style="font-size:13px;color:#6B7280;margin-top:6px">' + (pass ? 'The next step is now open.' : (q.weekly ? 'You need 60%. You can retake after 24 hours (3 attempts in all).' : 'You need 4 right. Watch the lesson again and retry.')) + '</div></div>';
    if (!q.weekly && r.detail) {
      body += '<div style="margin-top:12px">' + r.detail.map(function(d, i) {
        var qq = q.qs[i]; var ci = d.correct;
        return '<div style="padding:8px 10px;border-top:1px solid #F1F1EE;font-size:13px"><div style="font-weight:700;color:' + (d.ok ? '#065F46' : '#991B1B') + '">' + (d.ok ? '✓ ' : '✗ ') + escapeHtmlSL(qq.question) + '</div>' +
          (d.ok ? '' : '<div style="color:#374151;margin-top:3px">Answer: ' + escapeHtmlSL(qq.options[ci]) + '</div>') +
          (d.explain ? '<div style="color:#6B7280;margin-top:3px">' + escapeHtmlSL(d.explain) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    }
    body += '<div style="margin-top:14px;text-align:center"><button class="slbtn" onclick="slCloseModal();IGISLStaff.reload()">' + (pass ? 'Continue' : 'Close') + '</button></div>';
    slModal(body);
  });
}

/* Practice tool: the Rough Diamond Evaluation Sheet (assets/rough-eval.js), shown under the DG programme. */
function slPracticeCard(p) {
  if (!p || p.programme !== 'DG' || !window.IGIRoughEval) return '';
  return '<div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="font-size:26px">💎</div>' +
    '<div style="flex:1;min-width:200px"><div style="font-weight:800;color:#0d1b2e">Practice: Rough Diamond Evaluation Sheet</div>' +
    '<div style="font-size:12.5px;color:#6B7280;margin-top:2px">Plan the stones, work out the yield and the price of the rough. You can print the sheet too.</div></div>' +
    '<button class="slbtn" onclick="slOpenRoughSheet()">Open the sheet</button></div>';
}
function slOpenRoughSheet() {
  slModal('<div id="sl-rough-mount" style="padding-top:8px"></div>');
  var m = document.getElementById('sl-modal'); if (m) m.firstChild.style.maxWidth = '980px';
  IGIRoughEval.mount('sl-rough-mount');
}
function renderSmartLearning(list) {
  var wrap = document.getElementById('sl-wrap'); if (!wrap) return;
  wrap.innerHTML = list.map(function(p) {
    var pct = p.modulesTotal ? Math.round(100 * p.modulesDone / p.modulesTotal) : 0;
    var when = p.state === 'upcoming'
      ? 'Opens on <b>' + slFmt(p.startsOn) + '</b>'
      : 'Access until <b>' + slFmt(p.endsOn) + '</b> · ' + p.daysLeft + ' day' + (p.daysLeft === 1 ? '' : 's') + ' left';
    var warn = '';
    if (p.state === 'active' && p.daysLeft <= 30) {
      var red = p.daysLeft <= 7;
      warn = '<div style="margin-top:10px;padding:9px 12px;border-radius:8px;font-size:12.5px;background:' + (red ? '#FEF2F2' : '#FFFBEB') + ';color:' + (red ? '#991B1B' : '#92400E') + ';border:1px solid ' + (red ? '#FCA5A5' : '#FDE68A') + '">' +
        (red ? '⚠ ' : '⏳ ') + 'Your access ends in ' + p.daysLeft + ' day' + (p.daysLeft === 1 ? '' : 's') + '. Finish your modules and tests before then. Need more time? Ask the HOD to extend it from Admin → Smart Learning.</div>';
    }
    var head = '<div class="card" style="background:linear-gradient(135deg,#0d1b2e 0%,#1a3a5c 100%);color:#fff;border:1.5px solid #C8A951">' +
      '<div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#C8A951;font-weight:700">' + escapeHtmlSL(p.batchCode) + '</div>' +
      '<div style="font-size:19px;font-weight:800;margin-top:4px">' + escapeHtmlSL(p.title) + '</div>' +
      '<div style="font-size:12.5px;color:rgba(255,255,255,.85);margin-top:6px">' + when + '</div>' +
      '<div style="margin-top:12px;height:7px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:#C8A951"></div></div>' +
      '<div style="font-size:11.5px;color:rgba(255,255,255,.75);margin-top:6px">' + p.modulesDone + ' of ' + p.modulesTotal + ' modules complete</div>' +
      warn + '</div>';
    var rules = '<div style="font-size:12px;color:#6B7280;margin:10px 2px 14px;line-height:1.5">Each module: watch the film (if there is one) and the lesson, then take a 5-question quiz. Get ' + p.passMicro + ' right to open the next module. Each week ends with a test (' + p.passTestPct + '% to pass), and the course ends with a final exam (' + p.passTestPct + '%) and your practical at the centre.</div>';
    var allPassed = true;
    var weeks = (p.weeks || []).map(function(w) {
      var rows = w.modules.map(function(m) {
        var sub = m.film ? '🎬 Film: ' + escapeHtmlSL(m.film) : '';
        var mAct = "slOpenModule('" + p.programme + "','" + m.id + "')";
        if (m.state === 'done') return slStateRow('✅', m.title, sub, 'Passed' + (m.quizBest != null ? ' · ' + m.quizBest + '/5' : '') + (m.videoUrl ? ' · Watch again' : ''), 'done', m.videoUrl ? mAct : '');
        if (m.state === 'open') return slStateRow('▶️', m.title, sub, 'Start', 'open', mAct);
        if (m.state === 'soon') return slStateRow('🎬', m.title, sub, 'Video coming soon', 'soon');
        return slStateRow('🔒', m.title, sub, 'Locked', 'locked');
      }).join('');
      var t = w.test;
      if (t.state !== 'done') allPassed = false;
      rows += t.state === 'done' ? slStateRow('🏅', 'Week ' + w.n + ' test', '', 'Passed' + (t.best != null ? ' · ' + t.best + '%' : ''), 'done')
            : t.state === 'open' ? slStateRow('📝', 'Week ' + w.n + ' test', '20 questions · ' + p.passTestPct + '% to pass · 3 attempts, 24 hours apart', 'Take the test', 'open', "slStartQuiz('" + p.programme + "','week-" + w.n + "')")
            : slStateRow('🔒', 'Week ' + w.n + ' test', 'Opens when this week’s modules are passed', 'Locked', 'locked');
      return '<div class="card" style="padding:0;overflow:hidden;margin-bottom:12px">' +
        '<div style="padding:12px 12px 10px;font-size:12px;font-weight:800;color:#B87A10;letter-spacing:0.06em;text-transform:uppercase">Week ' + w.n + ' · ' + escapeHtmlSL(w.title) + '</div>' + rows + '</div>';
    }).join('');
    if (!(p.weeks || []).length) weeks = '<div class="card" style="font-size:13px;color:#6B7280">Your course outline is being prepared. The HOD will let you know when the first module opens.</div>';
    var fin = (p.weeks || []).length ? '<div class="card" style="padding:0;overflow:hidden">' +
      slStateRow(allPassed ? '🎓' : '🔒', 'Final exam', p.passTestPct + '% to pass · then your practical at the centre', allPassed ? 'Ask the HOD for the date' : 'Opens after all weekly tests', allPassed ? 'open' : 'locked') + '</div>' : '';
    return head + rules + weeks + fin + slPracticeCard(p);
  }).join('<div style="height:20px"></div>');
}

function slKey(name) { return 'STAFF:' + String(name || '').trim().toUpperCase(); }
window.IGISLStaff = {
  open: function (name) { window.__slStaffName = name || window.__slStaffName || ''; window.__slStaffSid = slKey(window.__slStaffName); this.reload(); },
  reload: function () {
    var wrap = document.getElementById('sl-wrap'); if (!wrap) return;
    if (!window.__slStaffName) { wrap.innerHTML = '<div class="card" style="font-size:13px;color:#6B7280">Please sign in to see Smart Learning.</div>'; return; }
    if (!_slData) wrap.innerHTML = '<div style="color:#9ca3af;font-size:13px;padding:20px 0">Loading your course…</div>';
    gasGet({ action: 'getMySmartLearning', studentId: window.__slStaffSid }, function (e, r) {
      if (e || !r || r.status !== 'ok') { wrap.innerHTML = '<div class="card" style="font-size:13px;color:#991B1B">Could not load Smart Learning. Please try again.</div>'; return; }
      _slData = r.programmes || [];
      var live = _slData.filter(function (p) { return p.state === 'active' || p.state === 'upcoming'; });
      if (!live.length) { wrap.innerHTML = '<div class="card" style="font-size:13.5px;color:#374151;line-height:1.6"><b>No Smart Learning programme is assigned to you yet.</b><br>Ask the HOD to assign Diamond Graduate or Coloured Stone Graduate to you from Admin → Smart Learning.</div>'; return; }
      renderSmartLearning(live);
    });
  }
};
['slPracticeCard','slOpenRoughSheet','slFmt','slStateRow','escapeHtmlSL','slModal','slCloseModal','slFindModule','slPlay','slMarkWatched','slOpenModule','slStartQuiz','slRenderQuiz','slPick','slSubmit','renderSmartLearning'].forEach(function (n) { try { window[n] = eval(n); } catch (x) {} });
})();
