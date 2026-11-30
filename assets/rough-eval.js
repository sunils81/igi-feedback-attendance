/* Rough Diamond Evaluation Sheet as a calculator (2026-11-30, per Sunil and the DG instructor).
   Mirrors the IGI "Rough Diamond Evaluation Sheet": plan up to three polished stones, work out the
   yield, price each stone (per-ct price typed in by the instructor from the polished price list; no price
   list is stored here), subtract the expenses, and get the price of the rough.
   Mount: IGIRoughEval.mount('element-id'). The percentages are TEACHING ASSUMPTIONS, not market rates. */
(function () {
  var CATS = ['Sawable 1', 'Sawable 2', 'Makeable 1', 'Makeable 2', 'Spotted 1', 'Spotted 2', 'Macle 1', 'Macle 2', 'Cleavable 1', 'Cleavable 2'];
  var SHAPES = ['Round', 'Oval', 'Pear', 'Cushion', 'Emerald', 'Princess', 'Marquise', 'Heart', 'Radiant', 'Other'];
  var CLAR = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1', 'I2', 'I3'];
  var DEF = { mfg: 100, cif: 10, profit: 10, fl: 5, tn: 5 };
  var S = null, root = null;
  function fresh() {
    return { name: '', stone: '', wt: '', date: new Date().toISOString().slice(0, 10), cat: '', shape: '', color: '', fl: false, tn: false,
      st: [0, 1, 2].map(function () { return { shape: '', clar: '', dia: '', l: '', w: '', h: '', pwt: '', ppc: '' }; }),
      a: { mfg: DEF.mfg, cif: DEF.cif, profit: DEF.profit, fl: DEF.fl, tn: DEF.tn } };
  }
  function n(x) { var v = parseFloat(x); return isFinite(v) ? v : 0; }
  function money(x) { return 'US$ ' + (Math.round(x * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function calc() {
    var rw = n(S.wt), tp = 0, pv = 0;
    var vals = S.st.map(function (s) { var v = n(s.pwt) * n(s.ppc); tp += n(s.pwt); pv += v; return v; });
    var yld = rw > 0 ? 100 * tp / rw : 0;
    var mfg = n(S.a.mfg) * rw, cif = pv * n(S.a.cif) / 100, pr = pv * n(S.a.profit) / 100, fl = S.fl ? pv * n(S.a.fl) / 100 : 0, tn = S.tn ? pv * n(S.a.tn) / 100 : 0;
    var exp = mfg + cif + pr + fl + tn, fin = pv - exp;
    return { rw: rw, tp: tp, pv: pv, vals: vals, yld: yld, mfg: mfg, cif: cif, pr: pr, fl: fl, tn: tn, exp: exp, fin: fin, ppc: rw > 0 ? fin / rw : 0 };
  }
  function opt(list, cur, ph) { return '<option value="">' + ph + '</option>' + list.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + x + '</option>'; }).join(''); }
  var IN = 'width:100%;box-sizing:border-box;padding:7px 8px;border:1px solid #cbd5e1;border-radius:7px;font-size:13px;font-family:inherit;background:#fff';
  function f(label, html, w) { return '<label style="display:block;flex:' + (w || 1) + ';min-width:110px"><span style="display:block;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin-bottom:3px">' + label + '</span>' + html + '</label>'; }
  function inp(k, v, type, extra) { return '<input ' + (type === 'number' ? 'type="number" step="any" inputmode="decimal"' : 'type="text"') + ' value="' + esc(v) + '" oninput="IGIRoughEval.set(\'' + k + '\',this.value)" style="' + IN + '" ' + (extra || '') + '>'; }
  function sel(k, list, cur, ph) { return '<select onchange="IGIRoughEval.set(\'' + k + '\',this.value)" style="' + IN + '">' + opt(list, cur, ph) + '</select>'; }
  function row(label, val, bold, sub) { return '<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #eef2f7;font-size:13.5px' + (bold ? ';font-weight:800' : '') + '"><span>' + label + (sub ? '<span style="display:block;font-size:11px;font-weight:500;color:#64748b">' + sub + '</span>' : '') + '</span><span style="white-space:nowrap">' + val + '</span></div>'; }
  function render() {
    var c = calc(), sec = 'font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#B87A10;margin:18px 0 8px';
    var h = '<style>@media print{body *{visibility:hidden}#igre-sheet,#igre-sheet *{visibility:visible}#igre-sheet{position:absolute;left:0;top:0;width:100%}.igre-np{display:none!important}}</style>' +
      '<div id="igre-sheet"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap"><div><div style="font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#B87A10">IGI · School of Gemology</div><div style="font-size:20px;font-weight:800;color:#0d1b2e">Rough Diamond Evaluation Sheet</div></div>' +
      '<div class="igre-np" style="display:flex;gap:8px"><button type="button" onclick="IGIRoughEval.print()" style="border:0;background:#0d1b2e;color:#fff;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12px;cursor:pointer">🖨 Print</button><button type="button" onclick="IGIRoughEval.reset()" style="border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12px;cursor:pointer">Clear</button></div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' + f('Name', inp('name', S.name), 2) + f('Stone no.', inp('stone', S.stone)) + f('Rough wt. (ct)', inp('wt', S.wt, 'number')) + f('Date', '<input type="date" value="' + esc(S.date) + '" oninput="IGIRoughEval.set(\'date\',this.value)" style="' + IN + '">') + '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">' + f('Category', sel('cat', CATS, S.cat, 'Choose…')) + f('Shape of rough', inp('shape', S.shape)) + f('Colour', inp('color', S.color)) +
      f('Fluorescence', '<select onchange="IGIRoughEval.set(\'fl\',this.value===\'yes\')" style="' + IN + '"><option value="no">No</option><option value="yes"' + (S.fl ? ' selected' : '') + '>Yes</option></select>') +
      f('Tension', '<select onchange="IGIRoughEval.set(\'tn\',this.value===\'yes\')" style="' + IN + '"><option value="no">No</option><option value="yes"' + (S.tn ? ' selected' : '') + '>Yes</option></select>') + '</div>' +
      '<div style="' + sec + '">Yield estimation</div><div style="display:flex;gap:12px;flex-wrap:wrap">';
    S.st.forEach(function (s, i) {
      var k = 'st.' + i + '.';
      h += '<div style="flex:1;min-width:230px;border:1px solid #e2e8f0;border-radius:10px;padding:10px"><div style="font-weight:800;color:#0d1b2e;margin-bottom:6px">Stone ' + (i + 1) + '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:8px">' + f('Shape', sel(k + 'shape', SHAPES, s.shape, '–')) + f('Clarity', sel(k + 'clar', CLAR, s.clar, '–')) + '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:8px">' + f('Diameter', inp(k + 'dia', s.dia, 'number')) + f('L', inp(k + 'l', s.l, 'number')) + f('W', inp(k + 'w', s.w, 'number')) + f('H', inp(k + 'h', s.h, 'number')) + '</div>' +
        '<div style="display:flex;gap:8px">' + f('Polished wt. (ct)', inp(k + 'pwt', s.pwt, 'number')) + f('Price / ct (US$)', inp(k + 'ppc', s.ppc, 'number')) + '</div>' +
        '<div style="margin-top:8px;font-size:13px;color:#334155">Polished value <b style="float:right">' + money(c.vals[i]) + '</b></div></div>';
    });
    h += '</div><div style="margin-top:10px;padding:10px 12px;background:#f8fafc;border-radius:10px;font-size:13.5px"><b>Total polished wt.</b> ' + (Math.round(c.tp * 1000) / 1000) + ' ct &nbsp;·&nbsp; <b>Yield</b> = (' + (Math.round(c.tp * 1000) / 1000) + ' ÷ ' + (c.rw || 0) + ') × 100 = <b style="color:#15803d">' + (Math.round(c.yld * 10) / 10) + ' %</b></div>' +
      '<div style="font-size:11.5px;color:#64748b;margin-top:6px">Price per ct: type the value from the polished price list for each planned stone (shape, size, colour, clarity). No price list is stored in this tool.</div>' +
      '<div style="' + sec + '">Pricing and expenses</div><div style="max-width:620px">' +
      row('Polish value (total)', money(c.pv), true) +
      row('Manufacturing cost', money(c.mfg), false, 'approx ' + inpA('mfg') + ' US$ per ct of rough wt.') +
      row('Customs / insurance / freight', money(c.cif), false, 'approx ' + inpA('cif') + ' % of polish value') +
      row('Profit', money(c.pr), false, 'approx ' + inpA('profit') + ' % of polish value') +
      row('Fluorescence' + (S.fl ? '' : ' (not applied)'), money(c.fl), false, 'if yes, approx ' + inpA('fl') + ' % of polish value') +
      row('Tension' + (S.tn ? '' : ' (not applied)'), money(c.tn), false, 'if yes, approx ' + inpA('tn') + ' % of polish value') +
      row('Total expenses', money(c.exp), true) +
      row('Final price of rough diamond', money(c.fin), true, 'Polish value − expenses') +
      row('Price per ct of rough', money(c.ppc), true, 'Final price ÷ rough wt.') + '</div>' +
      '<div style="font-size:11.5px;color:#64748b;margin-top:10px">The percentages and the manufacturing rate are teaching assumptions, not market rates. The instructor can change them in the boxes above.</div></div>';
    root.innerHTML = h;
  }
  function inpA(k) { return '<input type="number" step="any" value="' + esc(S.a[k]) + '" oninput="IGIRoughEval.set(\'a.' + k + '\',this.value)" style="width:58px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px" class="igre-a">'; }
  window.IGIRoughEval = {
    mount: function (id) { root = document.getElementById(id); if (!root) return; if (!S) S = fresh(); render(); },
    set: function (path, val) {
      var p = path.split('.'), o = S; for (var i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = val;
      // re-render the numbers without losing focus: only the results change while typing
      var a = document.activeElement, id = a && a.getAttribute && a.getAttribute('oninput'), tag = a && a.tagName;
      if (tag === 'SELECT') { render(); return; }
      var keep = a && a.getAttribute ? a.getAttribute('oninput') : null, pos = a && a.selectionStart;
      render();
      if (keep) { var els = root.querySelectorAll('input'); for (var j = 0; j < els.length; j++) if (els[j].getAttribute('oninput') === keep) { els[j].focus(); try { els[j].setSelectionRange(pos, pos); } catch (e) {} break; } }
    },
    reset: function () { S = fresh(); render(); },
    print: function () { window.print(); }
  };
})();
