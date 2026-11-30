/**
 * IGI Feedback Attendance — shared constants
 * Included inline in each HTML page
 */
(function() {
  if (typeof document !== 'undefined' && !document.getElementById('google-fonts-loader')) {
    const link = document.createElement('link');
    link.id = 'google-fonts-loader';
    link.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@300;400;500;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
})();

const GAS_URL = 'https://script.google.com/macros/s/AKfycbxWiL5q9A3Z1odYYK0ZRR8ngqwPhzPnkX4maKJRlgM6QspoiV1abAzFjRwEJIZEDpC65Q/exec';
window.GAS_URL = GAS_URL;

// Shared 18% GST conversion — one place for this math so display figures can't
// drift out of sync the way hr.html's historical revenue chart did (it simply
// forgot to apply this conversion, so it read ~18% higher than the identical
// numbers on admin.html — see the Data Integrity & Cross-Portal Audit,
// Finding 2). Revenue is stored GST-inclusive at source; use exclGst() to get
// the excl.-GST figure that should be shown on any revenue chart/report.
const IGI_GST_RATE = 1.18;
function exclGst(v) { return (Number(v) || 0) / IGI_GST_RATE; }
function inclGst(v) { return Math.round((Number(v) || 0) * IGI_GST_RATE); }
window.exclGst = exclGst;
window.inclGst = inclGst;
window.IGI_GST_RATE = IGI_GST_RATE;
// (Removed: an unused COUNSELOR_PASS_LOCAL = 'IGI2026' constant used to sit here.
// It was dead code — nothing in this file ever read it — but it was one more
// plaintext copy of the Admin password sitting in a file every browser
// downloads, so it's gone rather than left as a landmine. See the Data
// Integrity & Cross-Portal Audit, Finding 1.)

const CENTRES  = ['Mumbai','Delhi','Surat','Kolkata','Lucknow','Jaipur','Hyderabad','Chennai','Bangalore','Thrissur','Ahmedabad','Pune','Coimbatore'];
const COURSES  = [
  'Diamond Graduate','Colored Stone Graduate','Jewelry Design','Jewelry Design Manual','CAD Design',
  'JewelPad Design','JewelPad Online','Diploma in Pearls','Polished Diamond Grading',
  'Rough Diamond Graduate','Identification of RES','Small Diamond Assortment',
  'Diamond Graduate Integrated','Coloured Stone Integrated',
  'Corporate Programs','Seminars','Gem-A Foundation','Gem-A Diploma',
  'Emerald','Pearl','Diamond Essential: The 5C\'s',
  'Pearl Grading','Pearl Grading Advance',
  'Navratna Masterclass (10 Half Days)','Navratna Masterclass (5 Full Days)',
  'Jewelry Business Essentials','Jewelry Business Essentials Online'
];
const INSTRUCTORS = [
  'Amit Sidpura','Asmita Saroday','Arjun Mistry','Bhavin Patel',
  'Sneha Garodia','Khorehmand Kasad','Nishchay Kapoor','Piyush Ahuja',
  'Preeti Agarwala','Sayan Banerjee','Deepak Nachankar','Sharoon Joy','Seema Athavale'
];

// Explicitly expose on window — these are declared with `const` above, which creates a
// lexical binding but does NOT attach to `window` the way `var` does. Every dropdown across
// the portal (Batch Setup, CRM Add Lead, etc.) reads window.COURSES / window.CENTRES /
// window.INSTRUCTORS directly, so without this line those dropdowns render empty even though
// COURSES/CENTRES/INSTRUCTORS are technically "defined" (which also means the
// `if (typeof COURSES === 'undefined')` fallback elsewhere never fires to catch this).
window.CENTRES = CENTRES;
window.COURSES = COURSES;
window.INSTRUCTORS = INSTRUCTORS;

/* ── Live staff names for login dropdowns (2026-11-03, per Sunil) ─────────────────────
   A user created in Admin → Settings must show up in the Instructor / Counsellor login list
   without a code change. portal_staff_names(role) returns the names of active users holding
   that role. The list is cached so the dropdown fills instantly next time and still works if
   the network is slow; the hard-coded list above is only the last-resort fallback.
   IGIFillNameSelect(selectEl, 'Instructor' | 'Counselor', fallbackArray) */
window.IGIStaffNames = function (role, cb) {
  var key = 'igi_staff_names_' + role;
  try { var c = JSON.parse(localStorage.getItem(key) || 'null'); if (c && c.length) cb(c, true); } catch (e) {}
  try {
    var x = new XMLHttpRequest();
    x.open('POST', 'https://atbexvtrcopaagcdbpqi.supabase.co/rest/v1/rpc/portal_staff_names', true);
    x.setRequestHeader('apikey', 'sb_publishable_TpzxX5a3M7lnFeND8xLfhQ_YJOxOkhb');
    x.setRequestHeader('Authorization', 'Bearer sb_publishable_TpzxX5a3M7lnFeND8xLfhQ_YJOxOkhb');
    x.setRequestHeader('Content-Type', 'application/json');
    x.timeout = 15000;
    x.onload = function () {
      if (x.status < 200 || x.status >= 300) return;
      var list; try { list = JSON.parse(x.responseText || '[]'); } catch (e) { return; }
      if (Array.isArray(list) && list.length && typeof list[0] === 'string') {
        try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
        cb(list, false);
      }
    };
    x.send(JSON.stringify({ p_role: role }));
  } catch (e) {}
};
window.IGIFillNameSelect = function (sel, role, fallback) {
  if (!sel) return;
  var draw = function (names) {
    var keep = sel.value;
    sel.innerHTML = '<option value="">Select your name</option>';
    names.forEach(function (n) { var o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o); });
    if (keep && names.indexOf(keep) !== -1) sel.value = keep;
  };
  if (fallback && fallback.length && sel.options.length <= 1) draw(fallback);
  window.IGIStaffNames(role, function (names) {
    draw(names);
    // keep the shared instructor list (batch setup and other dropdowns) in step
    if (role === 'Instructor') {
      names.forEach(function (n) { if (INSTRUCTORS.indexOf(n) === -1) INSTRUCTORS.push(n); });
    }
  });
};
// Refresh the shared instructor list once per page so new instructors appear in dropdowns.
try { window.IGIStaffNames('Instructor', function (names) { names.forEach(function (n) { if (INSTRUCTORS.indexOf(n) === -1) INSTRUCTORS.push(n); }); }); } catch (e) {}

// ── CRM-only pseudo-centres ────────────────────────────────────────────────
// A web lead does not always map to a real centre. A quiz taken from Dubai has
// no Indian centre to route to, and a lead from an Indian city we don't teach in
// has no obvious owner either. Rather than guessing — which puts a lead in a
// counsellor's queue that they can never service — those land on one of these
// two holding values and an admin triages them.
//
// These are deliberately NOT in CENTRES. CENTRES drives batch setup, revenue
// targets, holiday calendars and enrolment; a pseudo-centre appearing in any of
// those would create batches and targets for a place that does not exist.
// They exist only inside the CRM, and only for admins.
const ADMIN_ONLY_CENTRES = ['International', 'Unassigned'];
window.ADMIN_ONLY_CENTRES = ADMIN_ONLY_CENTRES;

// The centre list the CRM should offer. Admins get the real centres plus the two
// holding values; everyone else gets the real centres only.
window.crmCentreList = function(isAdminFlag) {
  return isAdminFlag ? CENTRES.concat(ADMIN_ONLY_CENTRES) : CENTRES.slice();
};
window.isAdminOnlyCentre = function(c) {
  return ADMIN_ONLY_CENTRES.indexOf(c) !== -1;
};

// Countries a student can be enrolled from. India is first/default since that's the
// overwhelming majority of enrollments; "Other" is a deliberate catch-all for any country
// not explicitly listed (rather than trying to maintain a full 195-country list) — picking
// it reveals a free-text Country/dial-code entry instead of failing silently.
const COUNTRIES = [
  'India','United Arab Emirates','United States','United Kingdom','Canada','Australia',
  'Singapore','Hong Kong','China','Taiwan','Sri Lanka','Nepal','Bangladesh','Pakistan',
  'Afghanistan','Myanmar','Thailand','Malaysia','Indonesia','Philippines','Vietnam','Cambodia',
  'Japan','South Korea','Saudi Arabia','Qatar','Kuwait','Oman','Bahrain','Jordan','Lebanon',
  'Iran','Israel','Turkey','Egypt','South Africa','Nigeria','Kenya','Ghana','Tanzania',
  'Botswana','Namibia','Zimbabwe','Zambia','Angola','Democratic Republic of Congo',
  'Belgium','Netherlands','Germany','France','Italy','Spain','Portugal','Switzerland',
  'Austria','Ireland','Sweden','Norway','Denmark','Poland','Greece','Ukraine','Russia',
  'New Zealand','Mauritius','Brazil','Mexico','Argentina','Other'
];

// Dial code (no "+", no leading zeros) per country above. "Other" is intentionally absent —
// the UI falls back to a free-text code field when a country has no entry here.
const COUNTRY_DIAL_CODES = {
  'India':'91','United Arab Emirates':'971','United States':'1','United Kingdom':'44',
  'Canada':'1','Australia':'61','Singapore':'65','Hong Kong':'852','China':'86','Taiwan':'886',
  'Sri Lanka':'94','Nepal':'977','Bangladesh':'880','Pakistan':'92','Afghanistan':'93',
  'Myanmar':'95','Thailand':'66','Malaysia':'60','Indonesia':'62','Philippines':'63',
  'Vietnam':'84','Cambodia':'855','Japan':'81','South Korea':'82','Saudi Arabia':'966',
  'Qatar':'974','Kuwait':'965','Oman':'968','Bahrain':'973','Jordan':'962','Lebanon':'961',
  'Iran':'98','Israel':'972','Turkey':'90','Egypt':'20','South Africa':'27','Nigeria':'234',
  'Kenya':'254','Ghana':'233','Tanzania':'255','Botswana':'267','Namibia':'264',
  'Zimbabwe':'263','Zambia':'260','Angola':'244','Democratic Republic of Congo':'243',
  'Belgium':'32','Netherlands':'31','Germany':'49','France':'33','Italy':'39','Spain':'34',
  'Portugal':'351','Switzerland':'41','Austria':'43','Ireland':'353','Sweden':'46',
  'Norway':'47','Denmark':'45','Poland':'48','Greece':'30','Ukraine':'380','Russia':'7',
  'New Zealand':'64','Mauritius':'230','Brazil':'55','Mexico':'52','Argentina':'54'
};

const INDIA_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan',
  'Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Delhi','Chandigarh','Puducherry'
];

/* ── Reusable Country / State / Mobile-code widget wiring ──────────────────────────
   Shared across every "new student" entry point (Enroll New Student modal, Add Student
   tab, Add Past Alumni modal) so behavior — and the on-disk mobile format — stays
   identical everywhere: India numbers are stored bare (matching every existing record,
   which has never carried a "91" prefix); non-India numbers are stored with their dial
   code prepended (digits only), which is also exactly the format the WhatsApp wa.me
   deep-link code elsewhere already expects for non-10-digit numbers. Each entry point
   just needs elements named "<prefix>-country", "<prefix>-state" (India dropdown),
   "<prefix>-state-other" (free-text), "<prefix>-state-india-wrap" / "-state-other-wrap"
   (the two toggled containers), "<prefix>-mobile-code" (dial code select),
   "<prefix>-mobile-code-other" (free-text fallback for "Other"), and "<prefix>-mobile". */
function populateCountryMobileFields(prefix) {
  var countryEl = document.getElementById(prefix + '-country');
  var codeEl    = document.getElementById(prefix + '-mobile-code');
  var stateEl   = document.getElementById(prefix + '-state');
  if (countryEl && !countryEl.options.length) {
    countryEl.innerHTML = COUNTRIES.map(function (c) {
      return '<option value="' + c + '"' + (c === 'India' ? ' selected' : '') + '>' + c + '</option>';
    }).join('');
  }
  if (codeEl && !codeEl.options.length) {
    // Label is just "+<dial>" (country name is already shown by the Country field right next
    // to it, and this select sits in a narrow flex row alongside the mobile number input) —
    // the full country name lives in the title attribute for a hover tooltip instead.
    codeEl.innerHTML = COUNTRIES.filter(function (c) { return c !== 'Other'; }).map(function (c) {
      var dial = COUNTRY_DIAL_CODES[c] || '';
      return '<option value="' + dial + '" title="' + c + '"' + (c === 'India' ? ' selected' : '') + '>+' + dial + '</option>';
    }).join('') + '<option value="" title="Other">Other</option>';
  }
  if (stateEl && !stateEl.options.length) {
    stateEl.innerHTML = '<option value="">Select State</option>' + INDIA_STATES.map(function (s) {
      return '<option>' + s + '</option>';
    }).join('');
  }
  onCountryFieldChange(prefix);
}

function onCountryFieldChange(prefix) {
  var countryEl  = document.getElementById(prefix + '-country');
  var codeEl     = document.getElementById(prefix + '-mobile-code');
  var codeFreeEl = document.getElementById(prefix + '-mobile-code-other');
  var indiaWrap  = document.getElementById(prefix + '-state-india-wrap');
  var otherWrap  = document.getElementById(prefix + '-state-other-wrap');
  var country = (countryEl && countryEl.value) || 'India';
  var isIndia = country === 'India';
  if (indiaWrap) indiaWrap.style.display = isIndia ? '' : 'none';
  if (otherWrap) otherWrap.style.display = isIndia ? 'none' : '';
  var dial = COUNTRY_DIAL_CODES[country];
  if (codeEl && dial) codeEl.value = dial;
  if (codeFreeEl) codeFreeEl.style.display = dial ? 'none' : '';
}

// Bare digits for India (matches every existing record); dial-code-prefixed digits for
// everywhere else, so this never needs a separate "country code" column in the database.
function buildMobileForSave(prefix) {
  var countryEl  = document.getElementById(prefix + '-country');
  var codeEl     = document.getElementById(prefix + '-mobile-code');
  var codeFreeEl = document.getElementById(prefix + '-mobile-code-other');
  var mobileEl   = document.getElementById(prefix + '-mobile');
  var country = (countryEl && countryEl.value) || 'India';
  var raw = ((mobileEl && mobileEl.value) || '').replace(/\D/g, '');
  if (country === 'India') return raw;
  var code = ((codeEl && codeEl.value) || (codeFreeEl && codeFreeEl.value) || COUNTRY_DIAL_CODES[country] || '').replace(/\D/g, '');
  return raw ? (code + raw) : '';
}

function getStateForSave(prefix) {
  var countryEl = document.getElementById(prefix + '-country');
  var country = (countryEl && countryEl.value) || 'India';
  if (country === 'India') {
    var stateEl = document.getElementById(prefix + '-state');
    return (stateEl && stateEl.value) || '';
  }
  var otherEl = document.getElementById(prefix + '-state-other');
  return ((otherEl && otherEl.value) || '').trim();
}


/* ── igiName — one place that turns a stored login name into a display name ──────────
   The Super Admin account is stored as users.name = 'Admin' (and is the value written to
   reviewed_by / recorded_by / requested_by, and used as the push user_key). Showing that
   raw reads as a faceless system account, so every screen renders it as the HOD instead.
   Keys are never rewritten — display only. assets/work.js has the same map inline for the
   Work tab; api/push/handler.js has WORK_DISPLAY for push titles. 2026-09-11. */
var IGI_DISPLAY_NAMES = { 'Admin': 'HOD – Sunil Sharma' };
function igiName(n) { return IGI_DISPLAY_NAMES[String(n == null ? '' : n).trim()] || n; }
window.IGI_DISPLAY_NAMES = IGI_DISPLAY_NAMES;
window.igiName = igiName;

/* ── IGIIdle — sign the user out after a period of genuine inactivity ─────────────────
   2026-09-15, per instruction: Admin 10 min, Counsellor 15 min, hard sign-out (no PIN
   lock). Before this there was NO timeout anywhere and the stored session carried no
   expiry, so a login on a shared centre desk lasted indefinitely.

   Design notes that matter if you change this:
   - Activity means REAL USER INPUT only (pointer/key/scroll/touch). Background polling
     must never count: the Work, discount and attendance-health banners poll on 1-5 min
     timers, so counting API traffic as activity would stop the clock from ever expiring.
   - Elapsed time is measured against a stored timestamp, not a chain of setTimeouts, so
     a laptop that sleeps past the limit is signed out on wake instead of resuming.
   - The timestamp lives in localStorage, so several tabs share one clock and a sign-out
     in any tab takes the others with it.
   - A 60s warning with "Stay signed in" comes first — with a hard sign-out and no lock
     screen, that countdown is the only thing standing between a slow typist and lost
     form data.
   - If a write is still in flight the sign-out waits for it (capped), so nobody loses a
     half-written fee record.                                                            */
window.IGIIdle = (function () {
  var cfg = null, tick = null, warnEl = null, lastWrite = 0, deferredSince = 0;
  var KEY = 'igi_idle_last_activity', OUT = 'igi_idle_signed_out';

  function now() { return Date.now(); }
  function readLast() {
    // Take the LATER of this tab's own last input and the shared timestamp. The shared
    // write is throttled to once every 4s, so trusting localStorage alone meant a mouse
    // move during the warning did not actually reset the clock — the dialog flickered
    // back a second later and its button could not be clicked. Caught in testing,
    // 2026-09-15.
    var shared = 0;
    try { shared = parseInt(localStorage.getItem(KEY) || '0', 10) || 0; } catch (e) {}
    return Math.max(shared, lastWrite || 0) || now();
  }
  // Passive events keep a working session alive, but once the warning is up they are
  // ignored: only a deliberate act (click, key, tap) counts. Two reasons — a dialog that
  // vanished the moment you moved the mouse toward its button was unusable, and a nudged
  // mouse on an unattended desk should not silently extend the session. 2026-09-15.
  var PASSIVE = { mousemove: 1, wheel: 1, scroll: 1 };
  function bump(e) {
    if (e && PASSIVE[e.type] && warnEl && warnEl.style.display === 'flex') return;
    lastWrite = now();
    // Throttle the shared write; mousemove fires constantly.
    if (now() - (bump._w || 0) > 4000) {
      bump._w = now();
      try { localStorage.setItem(KEY, String(lastWrite)); } catch (e2) {}
    }
    hideWarning();
  }

  function ensureWarning() {
    if (warnEl) return warnEl;
    warnEl = document.createElement('div');
    warnEl.id = 'igi-idle-warning';
    warnEl.setAttribute('role', 'alertdialog');
    warnEl.style.cssText = 'position:fixed;inset:0;background:rgba(13,27,46,.55);z-index:2147483600;display:none;align-items:center;justify-content:center;padding:16px;';
    warnEl.innerHTML =
      '<div style="background:#fff;border-radius:14px;max-width:380px;width:100%;padding:22px;box-shadow:0 12px 40px rgba(0,0,0,.3);font-family:inherit;text-align:center">' +
        '<div style="font-size:30px;line-height:1">⏱️</div>' +
        '<div style="font-size:17px;font-weight:800;color:#0D1B2E;margin:8px 0 4px">Still there?</div>' +
        '<div style="font-size:13px;color:#5b6472;line-height:1.5">You will be signed out in <b id="igi-idle-count">60</b> seconds. ' +
          'Anything you have typed but not saved will be lost.</div>' +
        '<button id="igi-idle-stay" style="margin-top:16px;background:#C9A84C;color:#0D1B2E;border:none;border-radius:8px;padding:10px 20px;font-size:14px;font-weight:800;cursor:pointer;width:100%">Stay signed in</button>' +
      '</div>';
    document.body.appendChild(warnEl);
    warnEl.querySelector('#igi-idle-stay').addEventListener('click', function (e) {
      e.stopPropagation();
      hideWarning();                 // hide first so bump() is not treated as "warning up"
      lastWrite = now(); bump._w = 0; bump();
    });
    return warnEl;
  }
  function showWarning(secsLeft) {
    var el = ensureWarning();
    el.style.display = 'flex';
    var c = el.querySelector('#igi-idle-count');
    if (c) c.textContent = String(Math.max(0, secsLeft));
  }
  function hideWarning() { if (warnEl) warnEl.style.display = 'none'; }

  function signOut(reason) {
    // Hold off while a write is still in flight, so a half-saved record is never cut off.
    if ((window.__igiWritesInFlight || 0) > 0) {
      if (!deferredSince) deferredSince = now();
      if (now() - deferredSince < 15000) return;   // cap the wait at 15s
    }
    deferredSince = 0;
    // Capture what we need BEFORE stop() clears cfg, otherwise the message read
    // "Signed out after 0 minutes". Caught in testing, 2026-09-15.
    var mins = (cfg && cfg.minutes) || 0;
    var onLogout = cfg && cfg.onLogout;
    stop();
    try { localStorage.setItem(OUT, String(now())); } catch (e) {}
    try { if (typeof onLogout === 'function') onLogout(); } catch (e) {}
    banner(mins);
  }

  function banner(mins) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);background:#0D1B2E;color:#fff;padding:11px 18px;border-radius:10px;font-size:13px;z-index:2147483601;box-shadow:0 6px 24px rgba(0,0,0,.28);max-width:92vw;text-align:center';
    d.textContent = 'Signed out after ' + mins + ' minutes of inactivity. Please sign in again.';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 9000);
  }

  function check() {
    if (!cfg) return;
    // Another tab signed out — follow it.
    try {
      var out = parseInt(localStorage.getItem(OUT) || '0', 10);
      if (out && out > (cfg.startedAt || 0)) { signOut('other-tab'); return; }
    } catch (e) {}
    var idleMs = now() - readLast();
    var limit = cfg.minutes * 60000, warnMs = (cfg.warnSeconds || 60) * 1000;
    if (idleMs >= limit) { signOut('idle'); return; }
    if (idleMs >= limit - warnMs) showWarning(Math.ceil((limit - idleMs) / 1000));
    else hideWarning();
  }

  var EVENTS = ['mousedown', 'mousemove', 'keydown', 'wheel', 'touchstart', 'scroll', 'click'];
  function start(opts) {
    stop();
    cfg = opts || {};
    cfg.startedAt = now();
    try { localStorage.removeItem(OUT); } catch (e) {}
    lastWrite = now(); bump._w = 0;
    try { localStorage.setItem(KEY, String(lastWrite)); } catch (e) {}
    EVENTS.forEach(function (ev) { window.addEventListener(ev, bump, { passive: true, capture: true }); });
    tick = setInterval(check, 1000);
  }
  function stop() {
    if (tick) { clearInterval(tick); tick = null; }
    EVENTS.forEach(function (ev) { window.removeEventListener(ev, bump, { capture: true }); });
    hideWarning();
    cfg = null;
  }
  return { start: start, stop: stop, bump: bump };
})();

window.gasGet = (function () {
  var SB  = 'https://atbexvtrcopaagcdbpqi.supabase.co';
  var AK  = 'sb_publishable_TpzxX5a3M7lnFeND8xLfhQ_YJOxOkhb';
  var HDR = { apikey: AK, Authorization: 'Bearer ' + AK, 'Content-Type': 'application/json' };

  /* ── low-level XHR helper ── */
  function xhr(method, table, qs, body, prefer, cb) {
    var url = SB + '/rest/v1/' + table + (qs ? '?' + qs : '');
    var x = new XMLHttpRequest();
    x.open(method, url, true);
    Object.keys(HDR).forEach(function (k) { x.setRequestHeader(k, HDR[k]); });
    x.setRequestHeader('Prefer', prefer || 'return=representation');
    /* The portal session token, on every request. Supabase passes request headers
       through to RLS, so app_session() resolves this in the database and the policies
       on the revenue tables can require a real signed-in person. Every database call in
       the portal funnels through this one function, so this single line covers all of
       them — which is why the revenue tables did not need 122 queries rewritten as RPCs.
       It only ever goes to SB (Supabase); nothing else is reached from here. 2026-10-06. */
    if (_authToken) x.setRequestHeader('X-Portal-Session', _authToken);
    x.timeout = 30000;
    // Count writes still in flight so the idle-timeout logout can hold off rather than
    // cutting a half-saved fee/batch record (see IGIIdle below). Reads are not counted —
    // they are mostly background polls and would never settle. 2026-09-15.
    var isWrite = method !== 'GET';
    if (isWrite) window.__igiWritesInFlight = (window.__igiWritesInFlight || 0) + 1;
    var done = function () { if (isWrite) window.__igiWritesInFlight = Math.max(0, (window.__igiWritesInFlight || 1) - 1); };
    x.onload = function () {
      done();
      if (x.status >= 200 && x.status < 300) {
        var data; try { data = JSON.parse(x.responseText || '[]'); } catch (e) { data = []; }
        cb(null, data); // parse errors no longer re-invoke cb
      } else { cb(new Error('HTTP ' + x.status + ': ' + x.responseText), null); }
    };
    x.onerror = x.ontimeout = function () { done(); cb(new Error('network'), null); };
    x.send(body ? JSON.stringify(body) : null);
  }
  function GET(table, qs, cb)           { xhr('GET',    table, qs,   null, 'return=representation', cb); }
  /* GETALL — Supabase caps a response at 1000 rows, so a whole-table read silently loses
     everything past the first 1000 (attendance_feedback is at ~4,800 rows, sessions ~2,100).
     The dashboards read whole tables, so older batches were quietly showing 0% attendance.
     Pages with limit/offset until a short page comes back; callers must pass a stable order.
     2026-11-30. */
  function GETALL(table, qs, cb) {
    var out = [], PAGE = 1000;
    (function next(offset) {
      xhr('GET', table, (qs ? qs + '&' : '') + 'limit=' + PAGE + '&offset=' + offset, null, 'return=representation', function (e, rows) {
        if (e) { cb(e, out.length ? out : null); return; }
        rows = rows || [];
        out = out.concat(rows);
        if (rows.length < PAGE || offset > 200000) { cb(null, out); return; }
        next(offset + PAGE);
      });
    })(0);
  }
  function POST(table, qs, body, cb)    { xhr('POST',   table, qs,   body, 'return=representation,resolution=merge-duplicates', cb); }
  function PATCH(table, qs, body, cb)   { xhr('PATCH',  table, qs,   body, 'return=representation', cb); }
  function DEL(table, qs, cb)           { xhr('DELETE', table, qs,   null, 'return=minimal', cb); }

  /* Call a Postgres function. Every auth operation goes through one of these rather than
     reading or writing public.users directly: the password hash and salt stay in the
     database, and the function decides for itself whether the caller may do the thing.
     PostgREST returns a scalar jsonb result as the body, so unwrap a single-element
     array the same way for every caller. */
  function RPC(fn, args, cb) {
    POST('rpc/' + fn, '', args || {}, function (e, out) {
      if (e) { cb(e, null); return; }
      var d = Array.isArray(out) ? out[0] : out;
      cb(null, d || null);
    });
  }

  /* As RPC, but for a function that returns a set of rows rather than a single jsonb
     value — the result is the row array itself, not a one-element wrapper. */
  function RPCRows(fn, args, cb) {
    POST('rpc/' + fn, '', args || {}, function (e, out) {
      if (e) { cb(e, null); return; }
      cb(null, Array.isArray(out) ? out : (out ? [out] : []));
    });
  }

  /* The portal session token, held for the life of the page and mirrored into the
     per-portal localStorage session so a refresh keeps it. It is opaque: the server
     resolves it to a person and a role on every privileged call. */
  var _authToken = null;
  function setAuthToken(t) { _authToken = t || null; }
  function authToken()     { return _authToken; }

  /* Checks that a restored session can still actually do anything, and calls onStale()
     if it cannot.

     2026-10-07, after a live bug. Closing the revenue tables assumed every signed-in
     browser carries a session token. Sessions saved in localStorage BEFORE the token
     existed restore perfectly happily — the name, the role and the tabs all come back —
     but send no header, so every protected read returns zero rows. Anuradha saw her
     revenue dashboard with a target of "Not set" and ₹0 achieved, against 35 months of
     real data. Nothing errored: an empty result from a closed table is indistinguishable
     from an empty table, which is exactly what made it dangerous.

     So a portal must never assume a restored session is usable. This asks the server,
     and a stale one goes back to the login screen rather than quietly showing zeros.

     Call hasSession() FIRST, synchronously, and skip the restore entirely when it is
     false — otherwise the rest of the restore runs on and puts the dashboard back up
     over the login screen. (It did exactly that on the first attempt at this fix.) */
  function hasSession() { return !!authToken(); }

  function requireSession(onStale) {
    var tok = authToken();
    // Deferred, never synchronous: a caller that runs more code after this must not have
    // its screen changed out from under it mid-function.
    if (!tok) { setTimeout(function () { onStale('no_token'); }, 0); return; }
    RPC('auth_session', { p_token: tok }, function (e, d) {
      // A network failure is not a stale session — leave the portal alone and let the
      // ordinary retry paths deal with it.
      if (e) return;
      if (!d || d.status !== 'ok') onStale(d && d.reason === 'no_session' ? 'expired' : 'invalid');
    });
  }

  /* An admin-only RPC: the token goes along automatically, and the database decides
     whether this caller may do the thing. The browser asserting "I am an admin" counts
     for nothing now, which is the point. */
  function adminRPC(fn, args, cb) {
    var tok = authToken();
    if (!tok) { cb(null, { status: 'error', reason: 'no_session' }); return; }
    var a = {};
    for (var k in args) if (Object.prototype.hasOwnProperty.call(args, k)) a[k] = args[k];
    a.p_token = tok;
    RPC(fn, a, cb);
  }

  /* Turns an RPC refusal into something a person can act on. */
  function adminErr(d, e) {
    var r = (d && d.reason) || (e && String(e.message || e)) || 'failed';
    if (r === 'no_session')     r = 'Your session has expired — please sign in again.';
    if (r === 'not_authorised') r = 'Only an administrator can do that. Try signing out and back in.';
    return { status: 'error', reason: r };
  }

  /* Helper functions to resolve direct + enrolled students for a batch or multiple batches */
  function getStudentsForBatchPromise(bc) {
    return new Promise(function(resolve) {
      var done = 0, directList = [], enrollList = [];
      function finish() {
        if (++done < 2) return;
        var map = {};
        directList.forEach(function(s) { map[s.student_id] = s; });
        enrollList.forEach(function(s) { if (!map[s.student_id]) map[s.student_id] = s; });
        resolve(Object.values(map));
      }
      GET('students', 'batch_code=eq.' + encodeURIComponent(bc) + '&order=created_at.asc', function(e, rows) {
        directList = rows || [];
        finish();
      });
      GET('enrollments', 'batch_code=eq.' + encodeURIComponent(bc) + '&status=eq.Active&select=student_id', function(e, enrolls) {
        var ids = (enrolls || []).map(function(en) { return en.student_id; });
        if (!ids.length) { enrollList = []; finish(); return; }
        GET('students', 'student_id=in.(' + ids.map(encodeURIComponent).join(',') + ')', function(e2, rows) {
          enrollList = rows || [];
          finish();
        });
      });
    });
  }

  function resolveStudentsForBatch(bc, cb) {
    getStudentsForBatchPromise(bc).then(function(res) {
      cb(null, res);
    }).catch(function(err) {
      cb(err, null);
    });
  }

  function resolveStudentsForBatchesPromise(bcs) {
    return new Promise(function(resolve) {
      if (!bcs || !bcs.length) { resolve([]); return; }
      var done = 0, directList = [], enrollList = [];
      function finish() {
        if (++done < 2) return;
        var map = {};
        directList.forEach(function(s) { map[s.student_id] = s; });
        enrollList.forEach(function(s) { if (!map[s.student_id]) map[s.student_id] = s; });
        resolve(Object.values(map));
      }
      GET('students', 'batch_code=in.(' + bcs.map(encodeURIComponent).join(',') + ')', function(e, rows) {
        directList = rows || [];
        finish();
      });
      GET('enrollments', 'batch_code=in.(' + bcs.map(encodeURIComponent).join(',') + ')&status=eq.Active&select=student_id', function(e, enrolls) {
        var ids = (enrolls || []).map(function(en) { return en.student_id; });
        if (!ids.length) { enrollList = []; finish(); return; }
        GET('students', 'student_id=in.(' + ids.map(encodeURIComponent).join(',') + ')', function(e2, rows) {
          enrollList = rows || [];
          finish();
        });
      });
    });
  }


  /* ── date utils ── */
  function toYMD(s) {
    if (!s) return null;
    var p = String(s).split('/');
    if (p.length === 3) return p[2] + '-' + p[1].padStart(2, '0') + '-' + p[0].padStart(2, '0');
    return s.slice(0, 10);
  }
  function toDMY(s) {
    if (!s) return '';
    var d = String(s).slice(0, 10).split('-');
    if (d.length === 3) return d[2] + '/' + d[1] + '/' + d[0];
    return String(s);
  }
  function nowISO() { return new Date().toISOString(); }
  function uniqueId(prefix) { return prefix + Date.now() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase(); }
  function todayYMD() { var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  /* ── batchHasEnded / batchNotStarted — inclusive, timezone-safe date-range checks ──────
     2026-09-11 BUG FIX. These used to be written as `new Date() > new Date(b.end_date)`.
     `new Date('2026-09-11')` parses as UTC midnight, which in IST is 05:30 that SAME
     morning — so a batch counted as "ended" from 5.30am on its own final day. On
     SUR-PDG-AUG26 (end 2026-09-11, Final Test day) that hid the student portal's Today
     tab via applyAlumniTabVisibility and stopped _ensureTodaysSessions creating the
     session, so both students could not submit attendance on their last day.
     The end date is INCLUSIVE — the final day is a teaching day — so compare local
     'YYYY-MM-DD' strings, which are lexicographically ordered and carry no timezone. */
  function batchHasEnded(endDate)   { var e = String(endDate   || '').slice(0, 10); return !!e && todayYMD() > e; }
  function batchNotStarted(startDate) { var s = String(startDate || '').slice(0, 10); return !!s && todayYMD() < s; }
  window.batchHasEnded = batchHasEnded;
  window.batchNotStarted = batchNotStarted;
  function sameName(n1, n2) {
    var clean = function(s) {
      return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    };
    return clean(n1) === clean(n2);
  }

  /* isRevenueLocked — canonical parser for revenue_monthly_achieved.locked.
     That column is TEXT (not boolean) in Supabase, and has accumulated four different
     encodings over time: 'Y'/'N' (legacy Google-Sheets-era writes), and the real JS
     booleans true/false written by the current save path — which Postgres stores as the
     literal TEXT strings "true"/"false" since the column isn't boolean-typed. The old check
     `r.locked === 'Y' || r.locked === true` never matched that third encoding, so any row
     saved via the current code always read back as unlocked/Draft even right after a
     successful "Save & Lock". This is the single source of truth going forward — every
     place that reads a locked value (shared.js, counselor.html, admin.html) should route
     through this instead of ad hoc comparisons. */
  function isRevenueLocked(v) {
    if (v === true || v === false) return v;
    var s = String(v == null ? '' : v).trim().toLowerCase();
    if (s === 'y' || s === 'true' || s === '1') return true;
    if (s === 'n' || s === 'false' || s === '0' || s === '') return false;
    return false; // unrecognized value — default to Draft rather than silently claiming "locked"
  }
  if (typeof window !== 'undefined') window.isRevenueLocked = isRevenueLocked;

  /* ══════════════════════════════════════════════════════════════
     SHARED DIPLOMA-ELIGIBILITY SCORING ENGINE
     Single source of truth for student / instructor / counselor views.
     All marks are normalised to a percentage (marks / max_marks * 100)
     before any pass/fail comparison — never compare raw marks to 60.

     Weekly bucket   : test_type Weekly | MCQ | Theory
     Practical bucket: test_type Practical | MCQ + Practical
     Final bucket    : test_type Final
     Re-Test         : NOT a slot of its own — replaces this student's worst missed/
                        failed mandatory weekly slot if it scores higher (see "Apply
                        Re-Test overrides" below). Added 2026-08-25.

     opts = {
       studentId, studentName, batchCode, course, centre,
       batchAssessments: [assessment rows for this batch],
       marksMap: { assessment_id -> assessment_marks row } (THIS student only),
       attInfo: { total, present },
       hodStatus: 'Approved' | 'Pending' | '',
       dipRec: diplomas row or null
     }
  ══════════════════════════════════════════════════════════════ */
  /* ── HOW MANY WEEKLY TESTS A COURSE REQUIRES ──────────────────────────────────
     Full diploma courses average THREE weekly tests. Short courses run too few weeks
     for three to be meaningful, so they average TWO. 2026-09-22, per instruction
     ("for PDC or PDG course or any other short course make 2 weekly test average").

     This is an explicit list on purpose. The obvious alternative — count how many
     weekly tests the batch actually has scheduled — would be wrong and quietly
     dangerous: weekly assessments are sparsely entered today (most batches have none
     recorded yet), so a Diamond Graduate batch with two tests entered would lower its
     own diploma bar to two. The requirement has to come from what the course IS, not
     from how much data happens to have been keyed in.

     Anything not listed gets three — the stricter bar — so a course added later keeps
     the full standard until somebody deliberately classifies it as short. Failing
     towards the stricter side is the only safe default for an eligibility rule.

     There are two short tiers, because "short" is not one length:

       ONE weekly test  — courses that run about two to three weeks. A three-week
                          course cannot sit three weekly tests, and even two leaves no
                          teaching room, so these carry one weekly plus the final.
                          PDC (3 weeks) and Identification of RES (2 weeks), set by
                          Sunil on 2026-09-28.

       TWO weekly tests — the longer short courses: JewelPad and Polished Diamond
                          Grading, unchanged from the 2026-09 decision.

     TO ADD A SHORT COURSE: put its name fragment or batch-code segment in the tier it
     belongs to. Nothing else needs to change.

     Course name is matched first and is authoritative. Batch codes are only consulted
     for segments that unambiguously mean one course — DIA deliberately is NOT in any
     code list, because it is used by both "Diamond Essential: The 5C's" (short) and
     "Diamond Graduate Integrated" (a full diploma). */
  /* ── Participation-only courses ────────────────────────────────────────
     Small Diamond Assortment and Diamond Essential: The 5C's are short
     exposure courses. They award a participation certificate, not a diploma,
     so no weekly test, final or practical is mandatory on them and marks
     never gate the award. Set by Sunil on 2026-09-28.

     The gate that remains is the fee. Attendance stays advisory here for the
     same reason it is advisory everywhere else in this file: it is sparsely
     recorded (at the time this was written six of the seven students on these
     courses had no attendance marked at all), so gating on it would refuse
     certificates over missing data rather than over absence. */
  var PARTICIPATION_COURSE_NAMES = [
    'small diamond assortment',
    'diamond essential'          // "Diamond Essential: The 5C's", and the 'Diamond Essentials' spelling
  ];
  var PARTICIPATION_COURSE_CODES = ['SMA'];   // NOT 'DIA' — see the note below

  function awardTypeFor(course, batchCode) {
    var c = String(course || '').toLowerCase();
    for (var i = 0; i < PARTICIPATION_COURSE_NAMES.length; i++) {
      if (c.indexOf(PARTICIPATION_COURSE_NAMES[i]) !== -1) return 'participation';
    }
    // DIA is deliberately absent from the code list: it is carried by both
    // "Diamond Essential: The 5C's" (participation) and "Diamond Graduate
    // Integrated" (a full diploma), so only the course name can tell them apart.
    // A DIA batch with no course name recorded therefore stays a diploma — the
    // stricter reading, and the safe one to be wrong about.
    var seg = String(batchCode || '').toUpperCase().split('-')[1] || '';
    if (PARTICIPATION_COURSE_CODES.indexOf(seg) !== -1) return 'participation';
    return 'diploma';
  }

  var ONE_TEST_COURSE_NAMES = [
    'identification of res'      // iRES — 2 weeks
  ];
  var ONE_TEST_COURSE_CODES = ['PDC', 'IDE', 'RES', 'IRES'];

  var SHORT_COURSE_NAMES = [
    'jewelpad',                  // JewelPad Design / JewelPad Online
    'polished diamond grading'   // PDG
  ];
  var SHORT_COURSE_CODES = ['PDG', 'POL'];

  function weeklyTestsRequired(course, batchCode) {
    var c = String(course || '').toLowerCase();
    var i;
    // A participation course has no mandatory tests at all. Returning 0 here is
    // what stops the Work dashboard reporting "3 weekly tests not yet entered"
    // against a course that was never going to sit any.
    if (awardTypeFor(course, batchCode) === 'participation') return 0;
    for (i = 0; i < ONE_TEST_COURSE_NAMES.length; i++) {
      if (c.indexOf(ONE_TEST_COURSE_NAMES[i]) !== -1) return 1;
    }
    for (i = 0; i < SHORT_COURSE_NAMES.length; i++) {
      if (c.indexOf(SHORT_COURSE_NAMES[i]) !== -1) return 2;
    }
    // Second segment of e.g. "MUM-PDG-SEP26". Only consulted when the course name did
    // not already decide it.
    var seg = String(batchCode || '').toUpperCase().split('-')[1] || '';
    if (ONE_TEST_COURSE_CODES.indexOf(seg) !== -1) return 1;
    if (SHORT_COURSE_CODES.indexOf(seg) !== -1) return 2;
    return 3;
  }

  function buildDiplomaRow(opts) {
    var studentId   = opts.studentId;
    var studentName = opts.studentName || '';
    var batchCode   = opts.batchCode || '';
    var course      = opts.course || '';
    var centre      = opts.centre || '';
    var batchAssessments = opts.batchAssessments || [];
    var marksMap    = opts.marksMap || {};
    var attInfo     = opts.attInfo || { total: 0, present: 0 };
    var hodStatus   = opts.hodStatus || '';
    var dipRec      = opts.dipRec || null;
    // feeInfo comes from parseFeeRow() for this exact (student, batch) pair. Absence of a
    // fee record is treated as NOT paid (fail-safe) rather than silently passing — a
    // student with no fee record at all shouldn't be able to slip through un-gated.
    var feeInfo        = opts.feeInfo || null;
    var feeOutstanding = feeInfo ? Number(feeInfo.outstanding || 0) : null;
    // <= 1 (not <= 0) to match parseFeeRow's own "trulyPaid" tolerance. Installments are
    // often entered with paise (e.g. 98712.90 x2) while net_payable gets stored rounded to
    // the nearest rupee, leaving a phantom 10-20 paise "outstanding" that isn't real unpaid
    // money. A strict <=0 check was flagging fully-paid students as "Fee Outstanding" (with
    // a contradictory "₹0 Due" badge, since the amount rounds to 0 for display) and
    // blocking their diploma eligibility over rounding noise.
    var feePaid         = !!feeInfo && feeOutstanding <= 1;

    function markObtained(markRow) {
      if (!markRow || markRow.marks === null || markRow.marks === undefined || markRow.marks === '') return null;
      var v = parseFloat(markRow.marks);
      return isNaN(v) ? null : v;
    }
    function pctOf(markRow, maxMarks) {
      var obt = markObtained(markRow);
      var max = parseFloat(maxMarks || 100);
      if (obt === null || !max) return null;
      return Math.round(100 * obt / max);
    }
    function typeOf(a) { return String(a.test_type || '').toLowerCase(); }

    var mandatoryCount = weeklyTestsRequired(course, batchCode);

    var weeklyAssessments = batchAssessments
      .filter(function(a) {
        var t = typeOf(a);
        return t === 'weekly' || t === 'mcq' || t === 'theory' || t.indexOf('weekly') !== -1;
      })
      .sort(function(a, b) { return new Date(a.held_on || 0) - new Date(b.held_on || 0); });

    // Re-Test is scored separately from the ordinary weekly slots (added 2026-08-25, part
    // of the re-test/reschedule workflow). It used to explicitly replace this student's
    // worst mandatory weekly slot via a dedicated override pass. Retired 2026-09-03: weekly
    // scoring is now "best of N across everything taken" (see weeklyPool below), which
    // already lets a strong Re-Test attempt compete for a place in the average on its own
    // merit — a separate slot-replacement mechanic is redundant on top of that, so a
    // Re-Test's score now simply joins the same pool as every other weekly attempt.
    var retestAssessments = batchAssessments
      .filter(function(a) { return typeOf(a) === 're-test'; })
      .sort(function(a, b) { return new Date(a.held_on || 0) - new Date(b.held_on || 0); });

    var practicalAssessments = batchAssessments.filter(function(a) { return typeOf(a).indexOf('practical') !== -1; });
    // Portfolio counts as the Final Exam for design courses (JewelPad/Jewelry Design/CAD) — auto-detected by
    // whether the batch actually has a Portfolio-type test, not hardcoded by course name.
    var finalAssessments     = batchAssessments.filter(function(a) { return typeOf(a).indexOf('final') !== -1 || typeOf(a).indexOf('portfolio') !== -1; });

    // ── Weekly per-slot breakdown ──
    var weeklyTests = weeklyAssessments.map(function(a, idx) {
      var slotNo = idx + 1;
      var mandatory = slotNo <= mandatoryCount;
      var markRow = marksMap[a.assessment_id];
      var maxMarks = parseFloat(a.max_marks || 100);
      var marksObt = markObtained(markRow);
      var pct = pctOf(markRow, maxMarks);
      return {
        slot: slotNo, testName: a.test_name || ('Weekly Test ' + slotNo), heldOn: a.held_on || null,
        conducted: true, mandatory: mandatory, marksObt: marksObt, maxMarks: maxMarks,
        pct: pct, pass: pct !== null && pct >= 60, notTaken: marksObt === null
      };
    });
    for (var slot = weeklyTests.length + 1; slot <= mandatoryCount; slot++) {
      weeklyTests.push({ slot: slot, testName: 'Weekly Test ' + slot, heldOn: null, conducted: false,
        mandatory: true, marksObt: null, maxMarks: 100, pct: null, pass: false, notTaken: true });
    }

    // ── Weekly score: best of N across every weekly test actually taken ──────
    // N = mandatoryCount (1 or 2 for short courses, 3 otherwise — see weeklyTestsRequired) — the number of weekly tests a batch
    // is expected to run. Pool together every attempt with a recorded score: mandatory
    // slots, optional/bonus slots (WT4-6 etc.), and any Re-Test — then average this
    // student's best N of them. Retired 2026-09-03 (previously averaged only the fixed
    // mandatory slots, so a missed mandatory test was simply excluded rather than counted,
    // and a strong optional test or Re-Test never helped unless it explicitly overrode a
    // mandatory slot). A student who takes more than N weekly tests is now rewarded for
    // their strongest attempts rather than being tied to whichever slots happened to be
    // flagged mandatory.
    var retestPool = retestAssessments.map(function(rt) {
      var markRow = marksMap[rt.assessment_id];
      return { pct: pctOf(markRow, rt.max_marks || 100) };
    }).filter(function(t) { return t.pct !== null; });
    var weeklyPool = weeklyTests
      .filter(function(t) { return t.conducted && t.pct !== null; })
      .map(function(t) { return { pct: t.pct }; })
      .concat(retestPool)
      .sort(function(a, b) { return b.pct - a.pct; })
      .slice(0, mandatoryCount);
    var weeklyAvgVal = weeklyPool.length
      ? Math.round(weeklyPool.reduce(function(s, t) { return s + t.pct; }, 0) / weeklyPool.length)
      : null;
    var weeklyPass = weeklyAvgVal !== null && weeklyAvgVal >= 60;

    // ── Final exam (mandatory) ──
    var finalObt = 0, finalMax = 0, finalHasMark = false;
    finalAssessments.forEach(function(a) {
      var markRow = marksMap[a.assessment_id];
      var obt = markObtained(markRow);
      if (obt !== null) { finalObt += obt; finalMax += parseFloat(a.max_marks || 100); finalHasMark = true; }
    });
    var finalPct = finalHasMark && finalMax > 0 ? Math.round(100 * finalObt / finalMax) : null;
    var finalPass = finalPct !== null && finalPct >= 60;

    // ── Practical ── a required, always-weighted component of the Combined Score below
    // (no longer just a grace/rescue mechanism for borderline cases — see 2026-09-03 note).
    var practicalObt = 0, practicalMax = 0, practicalHasMark = false;
    practicalAssessments.forEach(function(a) {
      var markRow = marksMap[a.assessment_id];
      var obt = markObtained(markRow);
      if (obt !== null) { practicalObt += obt; practicalMax += parseFloat(a.max_marks || 100); practicalHasMark = true; }
    });
    var practicalPct = practicalHasMark && practicalMax > 0 ? Math.round(100 * practicalObt / practicalMax) : null;
    var practicalRequired = practicalAssessments.length > 0;
    var practicalPass = practicalPct !== null && practicalPct >= 60;

    // ── Attendance (advisory only, never blocks eligibility) ──
    var attPct = attInfo.total > 0 ? Math.round(100 * attInfo.present / attInfo.total) : null;
    var attPass = attPct !== null && attPct >= 75;

    // ── Combined Score: 50% academic average (mean of Weekly + Final) + 50% Practical ──
    // Retired 2026-09-03: replaced the old 40/60 weekly/final blend plus a bolt-on
    // "Practical grace" window (55-59% got rescued to eligible if Practical was strong,
    // but the displayed score itself never actually reached 60%, which read as a bug to
    // anyone looking at the table). Practical is now a full, always-applied 50% of the
    // score instead of a special case — no more grace, no more "eligible" with a
    // below-60% number showing.
    //   - If the batch has no Practical assessments at all, the score is just the academic
    //     average alone (nothing to weight 50% against).
    //   - If the batch DOES have Practical assessments but this student hasn't been marked
    //     yet, the score stays null ("pending") rather than either passing or failing them
    //     on an incomplete picture — same treatment as a missing Weekly or Final mark.
    var HALF = 0.5;
    var academicAvg = (weeklyAvgVal !== null && finalPct !== null)
      ? Math.round((weeklyAvgVal + finalPct) / 2)
      : null;
    var combinedScoreVal = academicAvg === null ? null :
      (!practicalRequired ? academicAvg :
        (practicalPct === null ? null : Math.round(academicAvg * HALF + practicalPct * HALF)));

    var marksEligible = combinedScoreVal !== null && combinedScoreVal >= 60;

    // Fee-paid is a hard gate: neither the combined marks score nor an HOD academic
    // override can substitute for it. An HOD approving weak test scores does not, and
    // should not, also forgive an outstanding fee balance — that requires the fee record
    // itself to be cleared.
    var eligible = (marksEligible || hodStatus === 'Approved') && feePaid;

    /* A participation course awards a certificate of attendance, not a diploma.
       Nothing academic is mandatory on it, so the marks gate is dropped entirely
       and the fee gate is all that remains — the same hard gate as everywhere
       else, and the one that actually has data behind it. Any marks that HAVE
       been entered still show in the row; they simply do not decide anything. */
    var awardType = awardTypeFor(course, batchCode);
    if (awardType === 'participation') eligible = feePaid;

    return {
      studentId: studentId, studentName: studentName, batchCode: batchCode, centre: centre, course: course,
      awardType: awardType,
      attendance: { attended: attInfo.present, total: attInfo.total, pct: attPct, pass: attPass },
      weeklyTests: weeklyTests,
      weeklyAvg: { value: weeklyAvgVal, pass: weeklyPass },
      practicalMarks: { value: practicalPct, pass: practicalPass, required: practicalRequired },
      finalExam: { value: finalPct, pass: finalPass },
      combinedScore: { value: combinedScoreVal, pass: marksEligible },
      feeStatus: { paid: feePaid, outstanding: feeOutstanding, hasRecord: !!feeInfo },
      eligible: eligible,
      hodStatus: hodStatus,
      awardLabel: awardType === 'participation' ? 'Participation Certificate' : 'Diploma',
      diplomaStatus: dipRec ? 'Released' : 'Not Released',
      releasedAwardType: dipRec ? (dipRec.award_type || 'diploma') : null,
      diplomaReleasedAt: dipRec ? dipRec.released_at : null,
      diplomaReleasedBy: dipRec ? dipRec.released_by : null
    };
  }

  /* ══════════════════════════════════════════════════════════════
     ONLINE-TEST SCORING BRIDGE
     Weekly/Final/Practical scores mostly come from the auto-graded
     Online Tests system (online_tests/test_responses/test_questions/
     question_bank), not just the manual Marks tab (assessments/
     assessment_marks). buildDiplomaRow() only understands "assessment"
     rows + a marksMap, so this turns released online tests into the
     same shape: synthetic assessment rows (max_marks fixed at 100,
     since the score is already normalised to a percentage) plus a
     per-student marksMap keyed by test_id.

     batchCodesArr: array of batch codes (any case) to fetch for.
     Returns: { assessmentsByBatch: {BC -> [assessment...]}, marksByStudent: {studentId -> {test_id -> {marks}}} }
  ══════════════════════════════════════════════════════════════ */
  async function fetchOnlineTestPseudoData(batchCodesArr) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    // Fetch an `column=in.(...)` query in chunks instead of one giant IN() list. Diploma
    // eligibility (getDiplomaEligibilityAll) calls this with EVERY batch code in the whole
    // school, which can pull in dozens of released online tests and hundreds/thousands of
    // question_bank ids. A single id=in.(...) built from all of them can exceed the URL/query
    // length the REST layer (or an intermediate proxy) will accept; that request then fails
    // silently (getP swallows the error and resolves to []), leaving qMap empty. When that
    // happens the MCQ auto-grading below can't score anything (hasMCQ stays false) and the
    // code was falling through to the raw, un-normalised `score` field instead of a real
    // percentage — which is why the counsellor Diploma Release view could show wildly lower
    // "weekly test" numbers than the instructor Eligibility view for the exact same student on
    // the exact same test. Chunking keeps every request small regardless of school size.
    function getInChunks(table, column, ids, selectQs, chunkSize) {
      chunkSize = chunkSize || 150;
      var uniq = ids.filter(function(v, i, a) { return a.indexOf(v) === i; });
      if (!uniq.length) return Promise.resolve([]);
      var chunks = [];
      for (var i = 0; i < uniq.length; i += chunkSize) chunks.push(uniq.slice(i, i + chunkSize));
      return Promise.all(chunks.map(function(chunk) {
        return getP(table, column + '=in.(' + chunk.map(encodeURIComponent).join(',') + ')' + (selectQs ? '&' + selectQs : ''));
      })).then(function(results) {
        return results.reduce(function(acc, r) { return acc.concat(r); }, []);
      });
    }
    var wanted = (batchCodesArr || []).map(function(b) { return String(b).toUpperCase(); }).filter(Boolean);
    var empty = { assessmentsByBatch: {}, marksByStudent: {} };
    if (!wanted.length) return empty;

    var otRows = await getP('online_tests', 'results_released=eq.Yes&select=test_id,title,test_type,batch_codes,batch_code,passing_score');
    var relevant = otRows.filter(function(ot) {
      var raw = ot.batch_codes || ot.batch_code || '';
      var codes = String(raw).split(',').map(function(s) { return s.trim().toUpperCase(); }).filter(Boolean);
      return codes.some(function(c) { return wanted.indexOf(c) !== -1; });
    });
    if (!relevant.length) return empty;

    // Passing threshold per test (defaults to 60%, same convention used everywhere else)
    var psMap = {};
    relevant.forEach(function(ot) { psMap[ot.test_id] = parseFloat(ot.passing_score) || 60; });

    var testIds = relevant.map(function(t) { return t.test_id; });
    // percentage is included (in addition to score) so that if MCQ auto-grading can't run for
    // some reason, the fallback below uses the already-normalised percentage rather than the
    // raw, differently-scaled `score` value.
    var [responses, questions] = await Promise.all([
      getInChunks('test_responses', 'test_id', testIds, 'select=test_id,student_id,score,percentage,answers'),
      getInChunks('test_questions', 'test_id', testIds, 'select=test_id,question_id')
    ]);

    var qids = questions.map(function(q) { return q.question_id; });
    var uniqueQids = qids.filter(function(v, i, a) { return a.indexOf(v) === i; });
    var qMap = {};
    if (uniqueQids.length) {
      var qbRows = await getInChunks('question_bank', 'id', uniqueQids, 'select=id,correct_ans,max_marks,q_type');
      qbRows.forEach(function(q) { qMap[String(q.id)] = q; });
    }
    var testQMap = {};
    questions.forEach(function(tq) { if (!testQMap[tq.test_id]) testQMap[tq.test_id] = []; testQMap[tq.test_id].push(tq.question_id); });

    var optLetters = ['A', 'B', 'C', 'D'];
    var pctByKey = {}; // test_id|student_id -> pct
    responses.forEach(function(tr) {
      var qidsForTest = testQMap[tr.test_id] || [];
      var answers = tr.answers || {};
      var totalMarks = 0, obtainedMarks = 0, hasMCQ = false;
      qidsForTest.forEach(function(qid) {
        var q = qMap[String(qid)];
        if (!q) return;
        if (q.q_type && q.q_type !== 'MCQ') return; // non-MCQ (descriptive/portfolio/file-upload) questions never auto-score
        hasMCQ = true;
        var maxMark = parseFloat(q.max_marks || 1);
        totalMarks += maxMark;
        var ca = String(q.correct_ans || '').trim();
        var studentAns = String(answers[String(qid)] || '').trim();
        if (!studentAns || !ca) return;
        var isCorrect = mcqIsCorrect(q, studentAns);
        if (isCorrect) obtainedMarks += maxMark;
      });
      // Manually-graded tests (Portfolio, FileUpload Assignment): no MCQ questions to auto-score from, so use the
      // instructor's manual grade instead. IMPORTANT: don't gate this on totalMarks===0 — a non-MCQ question still
      // has its own max_marks, which would make totalMarks nonzero and wrongly skip this fallback, silently
      // zeroing out every manually-graded score. Gate on whether any MCQ question actually contributed instead.
      if (hasMCQ && totalMarks > 0) {
        pctByKey[tr.test_id + '|' + tr.student_id] = Math.round(100 * obtainedMarks / totalMarks);
      } else if (tr.percentage != null) {
        pctByKey[tr.test_id + '|' + tr.student_id] = Math.round(parseFloat(tr.percentage));
      } else if (tr.score != null) {
        pctByKey[tr.test_id + '|' + tr.student_id] = Math.round(parseFloat(tr.score));
      }
      // else: ungraded submission — leave unset so it shows as "not yet scored" rather than 0%.
    });

    var assessmentsByBatch = {};
    relevant.forEach(function(ot) {
      var raw = ot.batch_codes || ot.batch_code || '';
      var codes = String(raw).split(',').map(function(s) { return s.trim().toUpperCase(); }).filter(Boolean);
      codes.forEach(function(bc) {
        if (wanted.indexOf(bc) === -1) return;
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc].push({
          assessment_id: ot.test_id, batch_code: bc, test_name: ot.title,
          test_type: ot.test_type, max_marks: 100, held_on: null
        });
      });
    });

    var marksByStudent = {};
    responses.forEach(function(tr) {
      var key = tr.test_id + '|' + tr.student_id;
      if (!(key in pctByKey)) return;
      if (!marksByStudent[tr.student_id]) marksByStudent[tr.student_id] = {};
      /* Pass/Fail against this test's own passing score, which can differ from the 60%
         used for manually marked work. It goes in `result`, not `remarks`: writing it
         into remarks is what made a student's report card show a comment bubble quoting
         the word "Pass" back at her. Remarks are for what a human wrote. 2026-10-07. */
      var passThreshold = psMap[tr.test_id] || MARKS_PASS_PCT;
      marksByStudent[tr.student_id][tr.test_id] = {
        marks: pctByKey[key],
        result: pctByKey[key] >= passThreshold ? 'Pass' : 'Fail',
        remarks: ''
      };
    });

    return { assessmentsByBatch: assessmentsByBatch, marksByStudent: marksByStudent };
  }

  /* The pass mark. 60% everywhere in the instructor portal; one constant now, so the
     student and the instructor cannot disagree about whether somebody passed. */
  var MARKS_PASS_PCT = 60;

  /* Pass / Fail / DNA for one marks row, worked out from the mark itself.
     ─────────────────────────────────────────────────────────────────────────────
     2026-10-07. This used to be `result: mRow.remarks` — the result shown to a student
     was literally whatever an instructor had typed into the optional Remarks box. So:

       · Aahna Kapoor scored 90/100 on Practical 1 and her report card said PENDING,
         because the instructor left Remarks blank, as the field invites you to.
       · Her Weekly Tests said PASS only because the online-test merge had been patched
         to write the word "Pass" into remarks — which is also why her report card showed
         a comment bubble quoting "Pass" back at her.
       · Her summary read "Tests Passed 3/4" when she had in fact passed all four.
       · A remark of "Good work" would have rendered as Pending, and one saying
         "no fail this time" as Fail.

     The instructor's own screen computed Pass correctly and showed it — it just never
     stored it, and nothing downstream recomputed it. Marks are the source of truth. */
  function markResult(mRow, maxMarks) {
    if (!mRow) return '';
    // DNA is recorded as the literal string, in either column, by the instructor portal.
    if (String(mRow.marks) === 'DNA' || String(mRow.remarks) === 'DNA') return 'DNA';
    // Online-test rows carry a result worked out against that test's own passing score.
    if (mRow.result === 'Pass' || mRow.result === 'Fail') return mRow.result;
    var m = parseFloat(mRow.marks), mx = parseFloat(maxMarks);
    // No mark yet, or no total to measure it against: genuinely pending, say so.
    if (!isFinite(m) || !isFinite(mx) || mx <= 0) return '';
    return Math.round((m / mx) * 100) >= MARKS_PASS_PCT ? 'Pass' : 'Fail';
  }

  /* Merge synthetic online-test assessments/marks into the manual (assessments/assessment_marks) ones. */
  function mergeOnlineTestData(assessmentsByBatch, marksByStudent, otData) {
    Object.keys(otData.assessmentsByBatch).forEach(function(bc) {
      if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
      assessmentsByBatch[bc] = assessmentsByBatch[bc].concat(otData.assessmentsByBatch[bc]);
    });
    Object.keys(otData.marksByStudent).forEach(function(sid) {
      if (!marksByStudent[sid]) marksByStudent[sid] = {};
      Object.keys(otData.marksByStudent[sid]).forEach(function(tid) {
        marksByStudent[sid][tid] = otData.marksByStudent[sid][tid];
      });
    });
  }

  function getActiveStudentCountsByBatch(cb) {
    POST('rpc/get_active_student_counts', '', {}, function(e, rows) {
      var counts = {};
      if (!e && rows && rows.length) {
        rows.forEach(function(r) {
          if (r.batch_code) counts[r.batch_code.toUpperCase()] = Number(r.student_count || 0);
        });
        cb(counts);
        return;
      }

      var seen = {};
      var pending = 2;
      function addStudent(batchCode, studentId) {
        var bc = String(batchCode || '').trim().toUpperCase();
        var sid = String(studentId || '').trim();
        if (!bc || !sid) return;
        var key = bc + '|' + sid;
        if (seen[key]) return;
        seen[key] = true;
        counts[bc] = (counts[bc] || 0) + 1;
      }
      function finish() {
        pending--;
        if (pending <= 0) cb(counts);
      }

      GET('students', 'select=student_id,batch_code,status&batch_code=not.is.null', function(e1, students) {
        (students || []).forEach(function(s) {
          if (!s.status || String(s.status).toLowerCase() === 'active') addStudent(s.batch_code, s.student_id);
        });
        finish();
      });

      GET('enrollments', 'select=student_id,batch_code,status&status=eq.Active', function(e2, enrollments) {
        (enrollments || []).forEach(function(en) {
          addStudent(en.batch_code, en.student_id);
        });
        finish();
      });
    });
  }

  // Names alongside the counts above (added 2026-09-04, per instruction: counsellor/
  // instructor/admin batch overview cards showed a student COUNT but not who they
  // actually were). Mirrors getActiveStudentCountsByBatch's fallback logic — students
  // directly assigned to a batch, plus anyone Active in `enrollments` for it — but
  // collects names instead of just incrementing a counter. Runs students-then-enrollments
  // in sequence (not in parallel like the counter above) because enrollments rows don't
  // carry a name column; the name lookup built from the students pass has to exist before
  // enrollment rows can be labelled.
  function getActiveStudentNamesByBatch(cb) {
    var namesByBatch = {};
    var seen = {};
    function addStudent(batchCode, studentId, name) {
      var bc = String(batchCode || '').trim().toUpperCase();
      var sid = String(studentId || '').trim();
      if (!bc || !sid) return;
      var key = bc + '|' + sid;
      if (seen[key]) return;
      seen[key] = true;
      (namesByBatch[bc] = namesByBatch[bc] || []).push(name || sid);
    }

    GET('students', 'select=student_id,name,batch_code,status&batch_code=not.is.null', function(e1, students) {
      var byId = {};
      (students || []).forEach(function(s) {
        byId[String(s.student_id).trim()] = s.name;
        if (!s.status || String(s.status).toLowerCase() === 'active') addStudent(s.batch_code, s.student_id, s.name);
      });
      GET('enrollments', 'select=student_id,batch_code,status&status=eq.Active', function(e2, enrollments) {
        (enrollments || []).forEach(function(en) {
          addStudent(en.batch_code, en.student_id, byId[String(en.student_id).trim()]);
        });
        cb(namesByBatch);
      });
    });
  }

  function parseFeeRow(r, studentsList, batchesList) {
    var studentId = r.student_id;
    var batchCode = r.batch_code;
    
    var studentName = '';
    if (studentsList && studentsList.length) {
      var sObj = studentsList.find(function(s) { return String(s.student_id).toUpperCase() === String(studentId).toUpperCase(); });
      if (sObj) studentName = sObj.name;
    }
    // Fallback: student_fees table stores name directly (covers multi-batch students not in this batch's enrollment)
    if (!studentName && r.name) studentName = r.name;
    
    var courseName = '';
    if (batchesList && batchesList.length) {
      var bObj = batchesList.find(function(b) { return String(b.batch_code).toUpperCase() === String(batchCode).toUpperCase(); });
      if (bObj) courseName = bObj.course;
    }
    
    var courseFee = Number(r.course_fee || 0);
    var gstAmount = Number(r.gst_amount || 0);
    var regFee = 0;
    var regGst = 0;
    var discountPct = 0;
    var discountAmount = 0;
    var discountReason = '';
    var tdsPct = 0;
    var tdsAmount = 0;
    var netPayable = courseFee + gstAmount;
    var nInst = 1;
    var invoiceNumber = '';
    var invoiceAmount = 0;
    var invoiceDate = '';
    var invoiceSharedComment = '';
    var invoiceFileUrl = '';

    var insts = [
      { amt: r.amount || 0, due: r.payment_date || '', paid: (r.amount > 0) ? 'Y' : 'N', paidDate: r.payment_date || '', mode: r.payment_mode || '', ref: r.receipt_no || '' },
      { amt: 0, due: '', paid: 'N', paidDate: '', mode: '', ref: '' },
      { amt: 0, due: '', paid: 'N', paidDate: '', mode: '', ref: '' }
    ];
    
    var isJson = false;
    var jsonMeta = null;
    var receiptNo = r.receipt_no || '';
    
    if (receiptNo && receiptNo.trim().indexOf('{') === 0) {
      try {
        jsonMeta = JSON.parse(receiptNo);
        isJson = true;
      } catch(e) {}
    }
    
    if (isJson && jsonMeta) {
      regFee = Number(jsonMeta.registration_fee || 0);
      regGst = Number(jsonMeta.registration_gst || 0);
      discountPct = Number(jsonMeta.discount_pct || 0);
      discountAmount = Number(jsonMeta.discount_amount || 0);
      discountReason = jsonMeta.discount_reason || '';
      tdsPct = Number(jsonMeta.tds_pct || 0);
      tdsAmount = Number(jsonMeta.tds_amount || 0);
      netPayable = Number(jsonMeta.net_payable || (courseFee + gstAmount));
      nInst = Number(jsonMeta.n_installments || 1);
      invoiceNumber = jsonMeta.invoice_number || '';
      invoiceAmount = Number(jsonMeta.invoice_amount || 0);
      invoiceDate = jsonMeta.invoice_date || '';
      invoiceSharedComment = jsonMeta.invoice_shared_comment || '';
      invoiceFileUrl = jsonMeta.invoice_file_url || '';
      receiptNo = jsonMeta.actual_receipt_no || '';
      
      for (var i = 1; i <= 3; i++) {
        insts[i-1] = {
          amt: Number(jsonMeta['inst' + i + '_amount'] || 0),
          due: jsonMeta['inst' + i + '_due'] || '',
          paid: jsonMeta['inst' + i + '_paid'] || 'N',
          paidDate: jsonMeta['inst' + i + '_paid_date'] || '',
          mode: jsonMeta['inst' + i + '_mode'] || '',
          ref: jsonMeta['inst' + i + '_reference'] || ''
        };
      }
    }
    
    var collected = Number(r.amount || 0);
    var outstanding = netPayable - collected;
    
    var todayStr = todayYMD();
    var allPaid = true;
    var hasOverdue = false;
    
    for (var j = 0; j < nInst; j++) {
      var isPaid = insts[j].paid === 'Y';
      if (!isPaid) {
        allPaid = false;
        if (insts[j].due && insts[j].due < todayStr) {
          hasOverdue = true;
        }
      }
    }
    
    // allPaid only means "every counted installment is individually flagged Paid=Y" — it
    // says nothing about whether those installments' amounts actually add up to what's
    // owed. A stale/uncorrected course fee (e.g. before the JewelPad Design→Online fix
    // was re-saved) could have every installment marked paid while still leaving real
    // money outstanding, and used to show as "Paid" regardless — exactly backwards.
    // "Paid" now also requires outstanding to actually be ~0.
    var trulyPaid = allPaid && outstanding <= 1;
    var feeStatus = trulyPaid ? 'Paid' : (hasOverdue ? 'Overdue' : (collected > 0 ? 'Partial' : 'Pending'));

    if (!isJson && outstanding > 0 && r.payment_date && r.payment_date < todayStr) {
      feeStatus = 'Overdue';
    }
    // Overrides everything above — a corrected course fee (e.g. the JewelPad
    // Design→Online fee fix) can leave a student having already collected MORE than the
    // now-correct net payable. That's a real state (a refund/credit is owed), not "Paid",
    // and must never be silently hidden under a normal-looking status.
    if (collected > netPayable + 1) {
      feeStatus = 'Overpaid';
    }

    return {
      id: r.id,
      student_id: studentId,
      student_name: studentName,
      batch_code: batchCode,
      centre: r.centre || '',
      course: courseName,
      course_fee: courseFee,
      gst_amount: gstAmount,
      registration_fee: regFee,
      registration_gst: regGst,
      discount_pct: discountPct,
      discount_amount: discountAmount,
      discount_reason: discountReason,
      tds_pct: tdsPct,
      tds_amount: tdsAmount,
      net_payable: netPayable,
      n_installments: nInst,
      inst1_amount: insts[0].amt,
      inst1_due: insts[0].due,
      inst1_paid: insts[0].paid,
      inst1_paid_date: insts[0].paidDate,
      inst1_mode: insts[0].mode,
      inst1_reference: insts[0].ref,
      inst2_amount: insts[1].amt,
      inst2_due: insts[1].due,
      inst2_paid: insts[1].paid,
      inst2_paid_date: insts[1].paidDate,
      inst2_mode: insts[1].mode,
      inst2_reference: insts[1].ref,
      inst3_amount: insts[2].amt,
      inst3_due: insts[2].due,
      inst3_paid: insts[2].paid,
      inst3_paid_date: insts[2].paidDate,
      inst3_mode: insts[2].mode,
      inst3_reference: insts[2].ref,
      collected: collected,
      outstanding: outstanding,
      // 'pi' | 'invoice'. Absent on records saved before 2026-09-17 — see h_getDocTypeSplit
      // for how those are read against the same rule accounts now apply.
      doc_type: (jsonMeta && jsonMeta.doc_type) || '',
      invoice_number: invoiceNumber,
      invoice_amount: invoiceAmount,
      invoice_date: invoiceDate,
      invoice_shared_comment: invoiceSharedComment,
      invoice_file_url: invoiceFileUrl,
      revenue_month: r.revenue_month || '',
      fee_status: feeStatus,
      entered_by: r.recorded_by || '',
      updated_at: r.created_at || '',
      // "Business month" — same convention as h_getStudentRevenueDerived / revenue_monthly_achieved:
      // the month the fee record was entered/recorded (created_at), in YYYY-MM. Used for the
      // month-wise filter on the admin Fee Reconciliation report.
      month: r.created_at ? (function() {
        var dt = new Date(r.created_at);
        return isNaN(dt.getTime()) ? '' : (dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'));
      })() : ''
    };
  }

  /* ══════════════════════════════════════════════════════════════
     ACTION HANDLERS
  ══════════════════════════════════════════════════════════════ */

  function sha256Hex(str, callback) {
    if (typeof window === 'undefined' || typeof window.crypto === 'undefined') {
      try {
        var cryptoNode = require('crypto');
        var hash = cryptoNode.createHash('sha256').update(str, 'utf8').digest('hex');
        callback(hash);
        return;
      } catch(ex) {}
    }
    
    var cryptoObj = (typeof window !== 'undefined' && window.crypto) ? window.crypto : null;
    if (!cryptoObj || !cryptoObj.subtle) {
      callback("");
      return;
    }

    var buffer = new TextEncoder("utf-8").encode(str);
    cryptoObj.subtle.digest("SHA-256", buffer).then(function(hash) {
      var hex = "";
      var bytes = new Uint8Array(hash);
      for (var i = 0; i < bytes.byteLength; i++) {
        var h = bytes[i].toString(16);
        if (h.length === 1) h = '0' + h;
        hex += h;
      }
      callback(hex);
    }).catch(function(err) {
      callback("");
    });
  }

  function generateSalt() {
    var chars = '0123456789abcdef';
    var salt = '';
    for (var i = 0; i < 36; i++) {
      if (i === 8 || i === 13 || i === 18 || i === 23) {
        salt += '-';
      } else {
        salt += chars[Math.floor(Math.random() * 16)];
      }
    }
    return salt;
  }

  /* Server-side check for the Admin / HR / break-glass "master" pins.
     These used to be literal strings ('IGI2026', 'IGIHR2026', 'IGIMaster2026')
     right here in this file — but this file ships as plain text to every
     browser that opens any portal, so anyone who opened dev tools could read
     them and log in as anyone. They now live only as environment variables on
     the server (see api/auth/verify-pin.js) and are compared there; this
     function just asks the server "did this pin match one of the special
     roles?" and never sees the real secret values itself.
     Fails closed on any network/server error — matchedType comes back null,
     which simply falls through to the normal per-user password-hash check
     below, so a slow or misconfigured endpoint can never grant access, only
     ever refuse the shortcut and require a real password.

     The second callback argument is a portal session token, issued by the server once
     the pin matched (api/auth/verify-pin -> auth_issue_pin_session). It is opaque and
     expiring, carries no secret, and is the same kind of credential a password login
     gets back — so pin logins and password logins are indistinguishable from here on. */
  function h_verifyServerPin(pin, name, cb) {
    if (!pin) { cb(null, null); return; }
    fetch('/api/auth/verify-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: pin, name: name || '' })
    }).then(function (res) { return res.json(); })
      .then(function (d) { cb(d && d.matchedType ? d.matchedType : null, (d && d.ticket) || null); })
      .catch(function () { cb(null, null); });
  }

  /* counselorLogin / instructorLogin */
  function h_login(p, cb) {
    var name = p.name, pin = String(p.pin || p.pass || '');
    var tbl  = 'users';

    h_verifyServerPin(pin, name, function (matchedType, authTicket) {
      var isMasterPin = (matchedType === 'master');

      if (!name || name === '__admin__') {
        if (matchedType === 'admin' || isMasterPin) {
          // isManager MUST be false here — this is the true Super Admin/HOD login, and
          // isManager is read elsewhere (renderTargetsTab, the Target Settings tab button,
          // the header/footer role label) as "restricted Manager, not full Admin". Setting
          // it true here made every one of those silently treat the Super Admin as a
          // Manager: the footer showed 'Operations Manager' instead of 'Head of Education —
          // National', the Target Settings tab button hid itself, and renderTargetsTab()'s
          // `if (adminUser.isManager) return;` guard no-op'd immediately — which is exactly
          // why 'Annual Target Configurations' got stuck forever on 'Loading target
          // configurator...': the function returned before ever touching that div's HTML.
          setAuthToken(authTicket);
          cb(null, { status: 'ok', counselorName: 'Admin', instructorName: 'Admin', authRole: 'Admin',
            isAdmin: true, isManager: false, centres: [], batches: [], mustChangePassword: false,
            authToken: authTicket });
          return;
        }
        cb(null, { status: 'error', reason: 'Invalid password' });
        return;
      }

      // ── HR role account (no Supabase lookup needed) ─────────────────────
      if (name === 'HR') {
        if (matchedType === 'hr' || isMasterPin) {
          setAuthToken(authTicket);
          cb(null, { status: 'ok', counselorName: 'HR', instructorName: 'HR', authRole: 'HR',
            isHR: true, isAdmin: false, isManager: false, centres: [], batches: [], mustChangePassword: false,
            authToken: authTicket });
          return;
        }
        cb(null, { status: 'error', reason: 'Invalid name or PIN' });
        return;
      }

      /* ── Named user ─────────────────────────────────────────────────────────
         The password is checked by auth_login() inside the database. This used to
         happen right here in the browser: fetch the row with the anon key, hash
         salt|password locally, compare. That meant every staff hash and salt was
         readable by anyone who opened view-source — the anon key ships in this very
         file. Now the hash never leaves Postgres and we get back a session token
         instead, which the server resolves to a person on every privileged call.

         The break-glass pin skips the password (that is what it is for), but the
         session still comes from the server: /api/auth/verify-pin checked the pin
         against a Vercel env var and issued the token, bound to this person's row. */
      var finishWithProfile = function (prof, token) {
        var centres = prof.centres
          ? String(prof.centres).split(',').map(function (c) { return c.trim(); }).filter(Boolean)
          : [];
        var role  = prof.role || 'Counselor';
        var rname = prof.name || name;
        // isManager must NOT also be true for an Admin-role account — see the identical
        // fix and full explanation above for the master __admin__ login path. A named
        // user with role='Admin' hit the exact same bug via this branch.
        var isAdm = role === 'Admin', isMgr = (role === 'Manager');
        var lower = String(rname || '').toLowerCase();

        setAuthToken(token);
        h_getBatches({ centres: isAdm ? '' : centres.join(',') }, function (e2, bd) {
          var isAH = (role === 'AcademicHead' || role === 'Admin' || lower.indexOf('bhavin') >= 0);
          var isRM = (role === 'RevenueManager' || role === 'Manager' || role === 'Admin' || lower.indexOf('amit') >= 0)
                     && lower.indexOf('bhavin') < 0;
          var isDual = (role.indexOf('Dual') >= 0) || role === 'Manager' || role === 'Admin'
                     || centres.length > 1 || rname === 'Anuradha';
          var mgrCentres = (role === 'Manager' || role === 'Admin' || lower.indexOf('amit') >= 0)
            ? ['Mumbai','Lucknow','Ahmedabad','Chennai','Delhi','Surat','Kolkata','Bangalore','Hyderabad','Jaipur']
            : centres;

          cb(null, { status: 'ok', counselorName: rname, instructorName: rname, authRole: role,
            isAdmin: isAdm, isManager: isMgr, centres: centres,
            mustChangePassword: !!prof.mustChange,
            batches: (bd && bd.batches) || [],
            isAcademicHead: isAH, isRevenueManager: isRM, isDualRole: isDual,
            managerCentres: mgrCentres,
            permissions: prof.permissions || {},
            authToken: token });
        });
      };

      if (isMasterPin) {
        if (!authTicket) { cb(null, { status: 'error', reason: 'Invalid name or PIN' }); return; }
        RPC('auth_session', { p_token: authTicket }, function (e, prof) {
          if (e || !prof || prof.status !== 'ok') {
            cb(null, { status: 'error', reason: 'Invalid name or PIN' }); return;
          }
          finishWithProfile(prof, authTicket);
        });
        return;
      }

      RPC('auth_login', { p_name: name, p_password: pin }, function (e, prof) {
        if (e) { cb(null, { status: 'error', reason: 'Could not reach the server. Try again.' }); return; }
        if (!prof || prof.status !== 'ok') {
          // auth_login answers the same way for a wrong password, an unknown name and a
          // disabled account, so this cannot be used to find out who works here.
          cb(null, { status: 'error', reason: 'Invalid name or PIN' });
          return;
        }
        finishWithProfile(prof, prof.token);
      });
    });
  }

  /* ── Forgot Password: Request OTP ──────────────────────────── */
  function h_requestOTP(p, cb) {
    var email = (p.email || '').trim().toLowerCase();
    if (!email) { cb(null, { status: 'error', reason: 'Email is required' }); return; }

    /* The lookup, the rate limit and the code now all happen in auth_request_otp().
       The code still comes back here, because EmailJS sends it from the browser — that
       much is unchanged. What is gone is this function reading the user's whole row,
       hash and salt included, to find out whether the address belongs to anyone. */
    RPC('auth_request_otp', { p_email: email }, function (e, d) {
      if (e || !d) { cb(null, { status: 'error', reason: 'Could not create OTP. Try again.' }); return; }
      if (d.status !== 'ok') { cb(null, { status: 'error', reason: d.reason }); return; }
      cb(null, {
        status: 'ok',
        otp: d.otp || null,            // absent when the address is not one of ours
        userName: d.userName || null,
        message: d.message || 'If that email is registered, an OTP has been sent.'
      });
    });
  }

  /* ── Forgot Password: Verify OTP ───────────────────────────── */
  function h_verifyOTP(p, cb) {
    var email = (p.email || '').trim().toLowerCase();
    var code  = String(p.otp || '').trim();
    if (!email || !code) { cb(null, { status: 'error', reason: 'Missing email or OTP' }); return; }

    /* Returns a real, server-issued, single-use reset token bound to this OTP row.
       It used to return nothing and the page set resetToken = 'VERIFIED:' + email,
       which h_resetPassword then accepted — so the OTP was decoration and anyone could
       reset anyone's password by posting that string. The token below cannot be
       guessed or constructed. */
    RPC('auth_verify_otp', { p_email: email, p_code: code }, function (e, d) {
      if (e || !d || d.status !== 'ok') {
        cb(null, { status: 'error', reason: (d && d.reason) || 'Invalid or expired OTP' });
        return;
      }
      cb(null, { status: 'ok', resetToken: d.resetToken, message: 'OTP verified' });
    });
  }

  /* ── Forgot Password: Reset Password ───────────────────────── */
  function h_resetPassword(p, cb) {
    var newPass = String(p.newPassword || '').trim();
    var token   = p.resetToken || '';

    if (!newPass) { cb(null, { status: 'error', reason: 'Missing required fields' }); return; }
    if (!token)   { cb(null, { status: 'error', reason: 'Not authorized' }); return; }

    /* The email is no longer sent: auth_reset_password takes it from the token's own
       row. A token issued for one address therefore cannot reset another, which the
       old 'VERIFIED:' + email scheme could not promise. */
    RPC('auth_reset_password', { p_reset_token: token, p_new: newPass }, function (e, d) {
      if (e || !d) { cb(null, { status: 'error', reason: 'Failed to update password' }); return; }
      cb(null, d.status === 'ok' ? { status: 'ok' } : { status: 'error', reason: d.reason });
    });
  }

  /* changeUserPassword */
  function h_changePwd(p, cb) {
    var oldPass = p.oldPassword || p.oldPin || '';
    var newPass = p.newPassword || p.newPin || '';

    /* Identified by the session token, not by a name the browser supplies: you can only
       change the password of the account you are actually signed in as. Previously this
       took whatever name it was handed and changed that person's password.
       Changing it also ends that account's other sessions, which is handled server-side. */
    var tok = authToken();
    if (!tok) {
      cb(null, { status: 'error', reason: 'Your session has expired — please sign in again.' });
      return;
    }
    RPC('auth_change_password', { p_token: tok, p_old: oldPass, p_new: newPass }, function (e, d) {
      if (e || !d) { cb(null, { status: 'error', reason: 'Could not change the password.' }); return; }
      if (d.status === 'ok') { cb(null, { status: 'ok' }); return; }
      cb(null, { status: 'error', reason:
        d.reason === 'wrong_current_password'  ? 'Wrong current password'
      : d.reason === 'new_password_too_short'  ? 'New password must be at least 4 characters'
      : d.reason === 'no_session'              ? 'Your session has expired — please sign in again.'
      : d.reason });
    });
  }

  /* getBatches */
  function h_getBatches(p, cb) {
    var qs = 'order=created_at.desc';
    if (p.centres && p.centres.trim()) {
      var cs = p.centres.split(',').map(function (c) { return c.trim(); }).filter(Boolean);
      qs += '&centre=in.(' + cs.join(',') + ')';
    }
    // Cross-centre visibility: a counsellor who cross-sold a student into (or created a
    // batch at) a centre outside their own allowedCentres used to have that batch vanish
    // from their own "My Batches" the moment it was saved — it only ever showed up for the
    // destination centre's team. Union in anything this counsellor created remotely
    // (created_by_counselor) or has a fee record against (student_fees.recorded_by), the
    // same pattern getAllFeeRecords already uses for the Invoices tab, so "My Batches"
    // never silently drops a batch just because its centre isn't in the caller's list.
    var counsellor = (p.counsellor && String(p.counsellor).trim()) || null;

    function finish(rows) {
      getActiveStudentCountsByBatch(function(studentCounts) {
        // Names run alongside the counts (not instead of) so every portal's batch card can
        // show who's actually in the batch, not just how many — added 2026-09-04, per
        // instruction, for the counsellor/instructor/admin Batch Overview cards.
        getActiveStudentNamesByBatch(function(studentNames) {
          cb(null, { batches: (rows || []).map(function (r) {
            var bc = (r.batch_code || '').trim().toUpperCase();
            var sCount = studentCounts[bc] || 0;
            return { batchCode: r.batch_code, centre: r.centre, course: r.course, type: r.type,
              batchSlot: r.batch_slot, startDate: r.start_date, endDate: r.end_date,
              counselor: r.counselor, counselorName: r.counselor, instructor: r.instructor,
              coInstructor: r.co_instructor || '', coInstructorUntil: r.co_instructor_until || '',
              coInstructorMode: r.co_instructor_mode || 'cover',
              coInstructorFrom: r.co_instructor_from || '',
              visitDay: r.visit_day || null,
              createdAt: r.created_at,
              status: r.is_active !== false ? 'Active' : 'Completed',
              studentCount: sCount,
              studentNames: studentNames[bc] || [],
              createdByCentre: r.created_by_centre || '',
              createdByCounselor: r.created_by_counselor || '',
              confirmedBy: r.confirmed_by || '',
              confirmedAt: r.confirmed_at || null,
              remoteCreated: !!(r.created_by_centre && r.created_by_centre !== r.centre) };
          }) });
        });
      });
    }

    GET('batches', qs, function (e, rows) {
      if (e) { cb(null, { batches: [] }); return; }
      if (!counsellor) { finish(rows); return; }
      GET('batches', 'created_by_counselor=eq.' + encodeURIComponent(counsellor), function (e2, createdRows) {
        GET('student_fees', 'recorded_by=eq.' + encodeURIComponent(counsellor) + '&select=batch_code', function (e3, feeRows) {
          var have = {};
          (rows || []).forEach(function (r) { have[r.batch_code] = true; });
          var extra = {};
          (createdRows || []).forEach(function (r) { if (!have[r.batch_code]) extra[r.batch_code] = true; });
          (feeRows || []).forEach(function (r) { if (r.batch_code && !have[r.batch_code]) extra[r.batch_code] = true; });
          var missingCodes = Object.keys(extra);
          if (!missingCodes.length) { finish(rows); return; }
          GET('batches', 'batch_code=in.(' + missingCodes.map(encodeURIComponent).join(',') + ')', function (e4, moreRows) {
            finish((rows || []).concat(moreRows || []));
          });
        });
      });
    });
  }

  /* ── MCQ answer matching, ONE implementation ────────────────────────────────
     The student portal always submits the option INDEX ("1".."4"), and the question
     bank stores correct_ans the same way. That convention is not enforced anywhere,
     so an import in a different shape silently breaks things: the 2026-09 bank import
     landed 355 rows holding "A".."D", and because the graders below happened to map an
     index to a letter while the student's answer-review screen compared the two raw
     strings, every answer scored correctly but rendered as "Wrong" to the student.
     Scores were right and the screen lied, which is the worst way for this to fail.
     Everything that decides right-from-wrong now goes through here and accepts an
     index, a letter or the option's own text. Bank rows were normalised back to the
     index convention at the same time (2026-09-30). */
  var MCQ_OPT_LETTERS = ['A', 'B', 'C', 'D'];

  /* Resolve whatever correct_ans / a student answer holds into the option's text.
     Falls back to the value itself for TrueFalse, FillBlank and anything unresolvable. */
  function mcqOptionText(q, val) {
    var v = String(val == null ? '' : val).trim();
    if (!v || !q) return v;
    var opts = [q.option_a, q.option_b, q.option_c, q.option_d];
    var idx = -1;
    if (/^[1-4]$/.test(v)) idx = parseInt(v, 10) - 1;
    else if (/^[A-Da-d]$/.test(v)) idx = MCQ_OPT_LETTERS.indexOf(v.toUpperCase());
    return (idx >= 0 && opts[idx]) ? String(opts[idx]) : v;
  }

  /* True when the student's raw answer picks the same option as correct_ans, whichever
     form either of them is stored in. Comparing resolved option text last is what makes
     a mixed bank safe; an empty answer or an unanswerable question is never "correct". */
  function mcqIsCorrect(q, rawAnswer) {
    if (!q) return false;
    var ans = String(rawAnswer == null ? '' : rawAnswer).trim();
    var ca  = String((q.correct_ans == null ? '' : q.correct_ans)).trim();
    if (!ans || !ca) return false;
    if (ans === ca) return true;                                   // same form, same value
    if (ans.toUpperCase() === ca.toUpperCase()) return true;       // letter / text case only
    var idx = -1;
    if (/^[1-4]$/.test(ans)) idx = parseInt(ans, 10) - 1;
    else if (/^[A-Da-d]$/.test(ans)) idx = MCQ_OPT_LETTERS.indexOf(ans.toUpperCase());
    if (idx >= 0) {
      if (ca.toUpperCase() === MCQ_OPT_LETTERS[idx]) return true;  // index answer, letter bank
      if (ca === String(idx + 1)) return true;                     // index answer, index bank
    }
    // Last resort: both sides resolved to the option's own text.
    var at = mcqOptionText(q, ans), ct = mcqOptionText(q, ca);
    return !!at && at.toLowerCase() === ct.toLowerCase();
  }

  /* ── Who is teaching this batch ─────────────────────────────────────────────
     Two different arrangements share the co_instructor column:
       cover  a temporary replacement. Active only inside its from/until window, and
              while active it REPLACES the main instructor - that is the whole point.
       joint  two instructors running the batch together for its whole life. No dates,
              and neither name replaces the other: the student is shown both.
     Access to the batch is the same either way and is granted elsewhere (every "my
     batches" filter already matches the primary OR an active co-instructor), so this
     function answers only the display question: whose name goes on the batch. */
  function batchTeachingInfo(b, todayStr) {
    var today = todayStr || todayYMD();
    var main = (b && b.instructor) || '';
    var co   = (b && b.co_instructor) || '';
    var joint = String((b && b.co_instructor_mode) || 'cover') === 'joint';
    if (!co) {
      return { instructor: main, mainInstructor: main, coInstructor: '',
               coInstructorActive: false, joint: false, instructors: main ? [main] : [] };
    }
    if (joint) {
      var both = [main, co].filter(Boolean);
      return {
        instructor: both.join(' & '),          // display label, never a lookup key
        mainInstructor: main, coInstructor: co,
        coInstructorActive: true, joint: true, instructors: both
      };
    }
    var active = !!(co
      && (!b.co_instructor_from  || b.co_instructor_from  <= today)
      && (!b.co_instructor_until || b.co_instructor_until >= today));
    return {
      instructor: active ? co : main, mainInstructor: main, coInstructor: co,
      coInstructorActive: active, joint: false,
      instructors: [active ? co : main].filter(Boolean)
    };
  }

  /* getBatchCode */
  function h_getBatchCode(p, cb) {
    var CC = { Mumbai:'MUM', Chennai:'CHE', Bangalore:'BLR', Delhi:'DEL', Kolkata:'KOL',
               Hyderabad:'HYD', Pune:'PUN', Ahmedabad:'AMD', Jaipur:'JAI', Surat:'SUR' };
    var RC = { 'Diamond Graduate':'DG', 'JewelPad Design':'JP', 'JewelPad Online':'JPO', 'Diamond Grading':'DGR',
               'Colored Stones':'CS', 'Jewelry Design':'JD', 'Pearls':'PRL',
               'Pearl Grading':'PGR', 'Pearl Grading Advance':'PGA',
               'Jewelry Business Essentials':'JBE',
               'Jewelry Business Essentials Online':'JBEO' };
    var c = CC[p.centre]  || String(p.centre  || '').slice(0, 3).toUpperCase();
    var r = RC[p.course]  || String(p.course  || '').replace(/\s+/g, '').slice(0, 3).toUpperCase();
    var m = p.month ? String(p.month).slice(0, 3).toUpperCase() + String(p.month).slice(-2) : '';
    var base = c + '-' + r + '-' + m;
    // Check for existing batches with this base code and append -A/-B/... so two
    // batches for the same centre+course+month never collide (a collision used to
    // silently overwrite the older batch on create — see h_createBatch).
    GET('batches', 'select=batch_code&batch_code=ilike.' + encodeURIComponent(base + '%'), function (e, rows) {
      var existing = {};
      (e ? [] : (rows || [])).forEach(function (row) {
        if (row && row.batch_code) existing[String(row.batch_code).toUpperCase()] = true;
      });
      var suffixes = ['', '-A', '-B', '-C', '-D', '-E', '-F', '-G', '-H', '-I', '-J'];
      var code = base;
      for (var i = 0; i < suffixes.length; i++) {
        code = base + suffixes[i];
        if (!existing[code.toUpperCase()]) break;
      }
      cb(null, { batchCode: code });
    });
  }

  /* getEndDate */
  function h_getEndDate(p, cb) {
    // JewelPad Online defaults to the same session count as JewelPad Design (on-campus) —
    // adjust here if the online program actually runs for a different number of sessions.
    var SC = { 'Diamond Graduate': 39, 'JewelPad Design': 20, 'JewelPad Online': 20, 'Diamond Grading': 15,
               'Colored Stones': 15, 'Jewelry Design': 18, 'Pearls': 10 };
    // Short courses run on consecutive days, so the end date is start + (days - 1).
    // Pearl Grading and Pearl Grading Advance: 3 full days or 5 half days.
    // Added 2026-10-16 per Sunil.
    // Jewelry Business Essentials runs 5 half days only (added 2026-10-21 per Sunil).
    // 'Full Day' carries the same 5 so a batch mis-typed as full day still gets a
    // sane end date rather than an invalid one.
    var SHORT = { 'Pearl Grading': { 'Full Day': 3, 'Half Day': 5 },
                  'Pearl Grading Advance': { 'Full Day': 3, 'Half Day': 5 },
                  'Jewelry Business Essentials': { 'Full Day': 5, 'Half Day': 5 },
                  // Online: four half days, no factory visit (2026-10-28 per Sunil).
                  'Jewelry Business Essentials Online': { 'Full Day': 4, 'Half Day': 4 } };
    var end  = new Date(p.startDate || new Date());
    var n;
    // From 2027: DG and CSG run 7 weeks of half days (35 days, Mon-Fri) or 3 weeks of
    // full days (18 days, Mon-Sat). Count working days so the end date lands on the last one.
    var newKey = syllabusKeyFor({ course: p.course, type: p.type, start_date: p.startDate });
    if (newKey !== String(p.course || '').trim()) {
      var full = / \(3 Weeks\)$/.test(newKey);
      n = full ? 18 : 35;
      var d = new Date(String(p.startDate).slice(0, 10) + 'T00:00:00Z'), left = n;
      while (true) {
        var wd = d.getUTCDay();
        if (wd !== 0 && (full || wd !== 6)) { left--; if (!left) break; }
        d.setUTCDate(d.getUTCDate() + 1);
      }
      var iso2 = d.toISOString().slice(0, 10);
      cb(null, { endDate: iso2, endDateDisplay: toDMY(iso2), totalDays: n });
      return;
    }
    if (SHORT[p.course]) {
      n = SHORT[p.course][p.type] || SHORT[p.course]['Full Day'];
      end.setDate(end.getDate() + n - 1);
    } else {
      n = SC[p.course] || 20;
      end.setDate(end.getDate() + Math.ceil(n / 3 * 7) + 4);
    }
    var iso  = end.toISOString().slice(0, 10);
    cb(null, { endDate: iso, endDateDisplay: toDMY(iso), totalDays: n });
  }

  /* getSchedulePreview */
  function h_schedulePreview(p, cb) { cb(null, { status: 'ok', dates: [] }); }

  /* createBatch */
  function h_createBatch(p, cb) {
    // Accountability: createdByCentre is the ACTOR's home centre; centre (p.centre) is the
    // batch's own centre. When these differ, the batch was created remotely (e.g. a counselor
    // at one centre setting up a batch for another) and is left unconfirmed until that centre's
    // team acknowledges it. Same-centre creation (the normal case) is auto-confirmed.
    var createdByCentre = p.createdByCentre || p.centre;
    var isRemote = createdByCentre && p.centre && createdByCentre !== p.centre;
    // Plain insert (no on_conflict / merge-duplicates) — a colliding batch_code must fail
    // with a unique-constraint error, not silently overwrite the existing batch's row.
    xhr('POST', 'batches', '', {
      batch_code: p.batchCode, centre: p.centre, course: p.course, type: p.type,
      batch_slot: p.batchSlot, start_date: p.startDate || null, end_date: p.endDate || null,
      counselor: p.counselorName || p.counselor, instructor: p.instructor || null,
      co_instructor: p.coInstructor || null,
      co_instructor_until: p.coInstructorUntil || null,
      // Jewelry Business Essentials only — which half day is the factory visit.
      visit_day: p.visitDay ? Number(p.visitDay) : null,
      created_by_centre: createdByCentre,
      created_by_counselor: p.createdByCounselor || p.counselorName || p.counselor || '',
      confirmed_by: isRemote ? null : (p.counselorName || p.counselor || ''),
      confirmed_at: isRemote ? null : nowISO()
    }, 'return=representation', function (e) {
      if (e) {
        var isDup = /duplicate key|already exists|unique constraint|batch_code/i.test(String(e.message || e));
        cb(null, { status: 'error', reason: isDup ? 'batch_exists' : String(e.message || e) });
        return;
      }
      cb(null, { status: 'ok', remoteCreated: isRemote });
    });
  }

  /* confirmBatchCreation — destination centre acknowledges a batch someone else created for them */
  function h_confirmBatchCreation(p, cb) {
    if (!p.batchCode) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    PATCH('batches', 'batch_code=eq.' + encodeURIComponent(p.batchCode), {
      confirmed_by: p.confirmedBy || '',
      confirmed_at: nowISO()
    }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
  }

  /* assignInstructor */
  function h_assignInstructor(p, cb) {
    PATCH('batches', 'batch_code=eq.' + encodeURIComponent(p.batchCode), { instructor: p.instructor }, function (e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  /* saveCoInstructor — assign or clear the co-instructor, with an optional cover START date
     (co_instructor_from) in addition to the existing cover-until date. Also keeps
     sessions.instructor in sync for anything not yet taught, so attendance/feedback always
     reflect whoever is ACTUALLY covering as of each session's own date.

     FIXED 2026-08-26: this used to have no start-date concept at all — a cover with an
     "until" date (or none) was stamped onto every not-yet-Completed session in the batch,
     with no lower bound. That meant covering just the LAST week of a batch (e.g. Bhavin
     Patel filling in 17–21 Aug for MUM-COL-JUL26-A, while Asmita Saroday taught everything
     before that) retroactively overwrote every earlier not-yet-Completed session's
     instructor too — sessions from early August that Asmita actually taught got stamped
     with Bhavin's name the moment the cover was saved, because the old logic only ever
     checked "is this session's date <= until", never "is it >= from". Now a cover's start
     date is stored and used as a real lower bound, so it can also be entered
     RETROACTIVELY for a period that already happened (like Bhavin's) without touching
     sessions before it. */
  function h_saveCoInstructor(p, cb) {
    var batchCode = p.batchCode;
    var newCo = p.coInstructor || null;
    var mode = String(p.coInstructorMode || 'cover') === 'joint' ? 'joint' : 'cover';
    /* Joint teaching is open-ended by definition and both names stand, so it carries no
       dates and must not restamp sessions.instructor - doing that would overwrite the
       main instructor's name on every session the two of them teach together. */
    var newFrom = mode === 'joint' ? null : (p.coInstructorFrom || null);
    var newUntil = mode === 'joint' ? null : (p.coInstructorUntil || null);
    PATCH('batches', 'batch_code=eq.' + encodeURIComponent(batchCode),
      { co_instructor: newCo, co_instructor_mode: newCo ? mode : 'cover',
        co_instructor_from: newCo ? newFrom : null, co_instructor_until: newUntil },
      function (e) {
        if (e) { cb(null, { status: 'error' }); return; }
        if (newCo && mode === 'joint') { cb(null, { status: 'ok', joint: true }); return; }
        GET('batches', 'batch_code=eq.' + encodeURIComponent(batchCode) + '&select=instructor', function (e2, rows) {
          var mainInstructor = (rows && rows[0] && rows[0].instructor) || '';
          // Only touch sessions that haven't been taught/finalized yet — history stays as-is.
          var filterBase = 'batch_code=eq.' + encodeURIComponent(batchCode) + '&session_type=neq.Completed';
          function done() { cb(null, { status: 'ok' }); }
          if (!newCo) {
            // Cover cleared entirely — every unresolved session reverts to the main instructor.
            PATCH('sessions', filterBase, { instructor: mainInstructor }, function () { done(); });
            return;
          }
          // Build the "this session falls inside the cover window" filter and its inverse.
          // Both bounds are optional: no `from` means the window is open-ended in the past
          // (matches old behaviour), no `until` means open-ended into the future (permanent).
          var insideExtra = '';
          if (newFrom) insideExtra += '&session_date=gte.' + encodeURIComponent(newFrom);
          if (newUntil) insideExtra += '&session_date=lte.' + encodeURIComponent(newUntil);
          function revertOutside(nextCb) {
            var outsideParts = [];
            if (newFrom) outsideParts.push(filterBase + '&session_date=lt.' + encodeURIComponent(newFrom));
            if (newUntil) outsideParts.push(filterBase + '&session_date=gt.' + encodeURIComponent(newUntil));
            if (!outsideParts.length) { nextCb(); return; }
            var i = 0;
            (function next() {
              if (i >= outsideParts.length) { nextCb(); return; }
              var f = outsideParts[i++];
              PATCH('sessions', f, { instructor: mainInstructor }, function () { next(); });
            })();
          }
          PATCH('sessions', filterBase + insideExtra, { instructor: newCo }, function () {
            revertOutside(done);
          });
        });
      }
    );
  }

  /* getBatchCoverStatus — live, single-batch instructor/cover lookup.
     The student portal caches the full getStudentPortalData response in memory for the
     whole session (from login until logout/reload), so if a counselor assigns or changes
     a cover instructor after a student has already loaded the portal, the feedback screen
     was showing the stale main instructor instead of whoever is actually covering. This
     endpoint is called fresh every time the feedback screen opens so it always reflects
     the current cover state, independent of how long ago the portal was first loaded.
     Mirrors the same effective-instructor / coInstructorActive computation used in
     h_getStudentPortalData so the two never drift apart. */
  function h_getBatchCoverStatus(p, cb) {
    var batchCode = String(p.batchCode || '').trim();
    if (!batchCode) { cb(null, { status: 'error', reason: 'missing_batch_code' }); return; }
    GET('batches', 'batch_code=eq.' + encodeURIComponent(batchCode) + '&select=instructor,co_instructor,co_instructor_mode,co_instructor_from,co_instructor_until', function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'batch_not_found' }); return; }
      var info = batchTeachingInfo(rows[0]);
      cb(null, {
        status: 'ok',
        instructor: info.instructor,
        mainInstructor: info.mainInstructor,
        coInstructor: info.coInstructor,
        coInstructorActive: info.coInstructorActive,
        joint: info.joint,
        instructors: info.instructors
      });
    });
  }

  /* deleteBatch — cascade-deletes child records before removing the batch */
  // Two bugs fixed here:
  // 1. keepStudents was accepted from the client but silently ignored — "Delete Batch (Keep
  //    Students)" deleted student profiles exactly the same as "Delete Batch & Students".
  // 2. The old table list named tables that don't exist ('attendance'/'feedback' — the real
  //    table is attendance_feedback; 'marks' — the real table is assessment_marks, keyed by
  //    assessment_id, not batch_code, so it needs its own sub-cascade through assessments
  //    first) and never handled three tables that DO reference batch_code (enrollments,
  //    class_resources, diplomas). Every DELETE error was swallowed unconditionally ("ignore
  //    404, continue regardless"), so none of this ever surfaced — until the leftover
  //    students/enrollments rows finally blocked the batches DELETE itself with the FK
  //    violation this rewrite fixes ("Key is still referenced from table students").
  /* deleteBatch front door — admins delete directly; everyone else needs a valid, unused
     BatchDelete approval for this batch and this delete type (see h_submitBatchDeleteRequest). */
  function h_deleteBatch(p, cb) {
    var bc = String(p.batchCode || '').trim();
    if (!bc) { cb(null, { status: 'error', reason: 'missing_batch_code' }); return; }
    if (p.isAdmin === 'true' || p.isAdmin === true) { h_deleteBatchCore(p, cb); return; }
    var keep = p.keepStudents === true || p.keepStudents === 'true';
    GET('hod_approvals', 'ref_code=eq.' + encodeURIComponent(batchDeleteRef(bc)) + '&status=eq.Approved&order=actioned_at.desc', function(e, rows) {
      var row = (rows || []).filter(batchDeleteApprovalValid).filter(function(r) {
        var n = {}; try { n = JSON.parse(r.notes || '{}'); } catch (x) {}
        return !!n.keep_students === keep;
      })[0];
      if (e || !row) {
        cb(null, { status: 'error', message: 'This deletion needs an admin approval first (or the approval has expired / was for the other delete type). Use "Request deletion" on the batch card.' });
        return;
      }
      h_deleteBatchCore(p, function(err, d) {
        if (d && d.status === 'ok') {
          var n = {}; try { n = JSON.parse(row.notes || '{}'); } catch (x) {}
          n.deleted_by = p.counselorName || '';
          n.deleted_at = nowISO();
          PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(row.id), { status: 'Completed', notes: JSON.stringify(n) }, function() { cb(err, d); });
        } else cb(err, d);
      });
    });
  }

  async function h_deleteBatchCore(p, cb) {
    var bc = String(p.batchCode || '').trim();
    if (!bc) { cb(null, { status: 'error', reason: 'missing_batch_code' }); return; }
    var qbc = 'batch_code=eq.' + encodeURIComponent(bc);
    var keepStudents = p.keepStudents === true || p.keepStudents === 'true';

    function delP(table, qs) {
      return new Promise(function (resolve) {
        DEL(table, qs, function (err) { resolve(err || null); });
      });
    }
    function getP(table, qs) {
      return new Promise(function (resolve) {
        GET(table, qs, function (err, data) { resolve(err ? [] : (data || [])); });
      });
    }

    try {
      // assessment_marks references assessment_id, not batch_code — resolve this batch's
      // assessment IDs first (same order h_deleteAssessment already uses for one assessment).
      var batchAssessments = await getP('assessments', qbc + '&select=assessment_id');
      var assessmentIds = batchAssessments.map(function (a) { return a.assessment_id; }).filter(Boolean);
      if (assessmentIds.length) {
        await delP('assessment_marks', 'assessment_id=in.(' + assessmentIds.map(encodeURIComponent).join(',') + ')');
      }
      await delP('assessments', qbc);

      // Everything else keyed directly by batch_code.
      await Promise.all([
        delP('attendance_feedback', qbc),
        delP('sessions', qbc),
        delP('class_resources', qbc),
        delP('diplomas', qbc)
      ]);

      // student_fees: capture (recorded_by, centre, created_at) per row before deleting so
      // the Revenue tab's auto-derived monthly snapshot can be recalculated afterward — same
      // reasoning h_removeStudent already applies when deleting a single student's fee row.
      var feeRows = await getP('student_fees', qbc);
      if (feeRows.length) {
        await delP('student_fees', qbc);
        feeRows.forEach(function (r) {
          syncStudentRevenue(r.recorded_by || 'Counselor', r.centre,
            fmtMonthKey(new Date(r.created_at || Date.now())), '2026-27');
        });
      }

      // Students: detach (keep profile) or fully remove — but never remove a student who is
      // still actively enrolled in some OTHER batch, mirroring the check h_removeStudent uses.
      var enrolledHere = await getP('enrollments', qbc + '&select=student_id');
      var directStudents = await getP('students', qbc + '&select=student_id');
      var studentIds = Array.from(new Set(
        enrolledHere.map(function (r) { return r.student_id; })
          .concat(directStudents.map(function (r) { return r.student_id; }))
          .filter(Boolean)
      ));

      await delP('enrollments', qbc);

      for (var i = 0; i < studentIds.length; i++) {
        var sid = studentIds[i];
        var sidQs = 'student_id=eq.' + encodeURIComponent(sid);
        var remaining = await getP('enrollments', sidQs + '&status=eq.Active');
        var fallbackBatch = remaining.length ? remaining[0].batch_code : null;

        if (keepStudents) {
          // Reassign to a batch they're still actively enrolled in, if any; otherwise just
          // clear the link. The student row itself is never touched in this branch.
          await new Promise(function (resolve) {
            PATCH('students', sidQs, { batch_code: fallbackBatch }, function (err) {
              if (err) {
                // batch_code may be NOT NULL on some setups — fall back to '' rather than
                // failing the whole delete over this one field.
                PATCH('students', sidQs, { batch_code: fallbackBatch || '' }, function () { resolve(); });
              } else resolve();
            });
          });
        } else if (!fallbackBatch) {
          // Not keeping students, and this was their only batch — remove the profile, same
          // as h_removeStudent does for a single student.
          await Promise.all([
            delP('attendance_feedback', sidQs),
            delP('diplomas', sidQs)
          ]);
          await delP('students', sidQs);
        }
        // else: not keeping students, but they're still actively enrolled elsewhere — only
        // this batch's link to them is removed above; their profile stays untouched.
      }

      var batchErr = await delP('batches', 'batch_code=eq.' + encodeURIComponent(bc));
      if (batchErr) {
        cb(null, { status: 'error', message: 'Delete batch failed: ' + (batchErr.message || String(batchErr)) });
        return;
      }
      cb(null, { status: 'ok' });
    } catch (e) {
      cb(null, { status: 'error', message: 'Delete batch failed: ' + (e && e.message ? e.message : String(e)) });
    }
  }

  /* updateBatchDates — change start/end dates and/or batch slot */
  function h_updateBatchDates(p, cb) {
    var bc = encodeURIComponent(p.batchCode);
    var payload = {};
    if (p.startDate)  payload.start_date  = p.startDate;
    if (p.endDate)    payload.end_date    = p.endDate;
    if (p.batchSlot)  payload.batch_slot  = p.batchSlot;
    // Jewelry Business Essentials: the host factory reschedules, so the visit day moves.
    if (p.visitDay)   payload.visit_day   = Number(p.visitDay);
    if (!Object.keys(payload).length) { cb(null, { status: 'error', reason: 'no_fields_provided' }); return; }
    PATCH('batches', 'batch_code=eq.' + bc, payload, function(e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* ── User & permissions management (Admin Settings → Users tab) ──────────
     getUsers / updateUserPermissions back the "what access can a counsellor
     have" settings page. Previously counselor.html gated a handful of special
     capabilities (all-India MIS, operational invoices, diploma release,
     alumni cross-centre view) purely via hardcoded name checks — granting a
     new person the same access meant editing and redeploying code. These two
     actions plus the `permissions` JSONB column on `users` (added 2026-08-21)
     let an admin toggle those same flags from the UI instead. */
  function h_getUsers(p, cb) {
    GET('users_public', 'select=id,name,role,roles,centres,is_active,permissions,updated_at,last_login_at,reports_to&order=name.asc', function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      cb(null, { status: 'ok', users: (rows || []).map(function (r) {
        return { id: r.id, name: r.name, role: r.role,
          roles: (r.roles && r.roles.length) ? r.roles : (r.role ? [r.role] : []),
          centre: r.centres, centres: r.centres,
          is_active: r.is_active, permissions: r.permissions || {}, updatedAt: r.updated_at,
          lastLoginAt: r.last_login_at, reportsTo: r.reports_to || '' };
      }) });
    });
  }

  /* Multi-role support — a person can hold more than one role (e.g. both
     Counselor and Instructor). `role` stays the single "primary" role driving
     every existing isAdmin/isManager/isAcademicHead check unchanged (picked
     by priority so Admin/AcademicHead access never regresses); `roles` is the
     full list shown in the UI. ROLE_PRIORITY intentionally does not include
     Coordinator — by explicit instruction it behaves identically to Counselor
     (nothing in this codebase positively gates on role==='Counselor', so no
     special-casing is needed for parity). 2026-08-24. */
  var ROLE_PRIORITY = ['Admin', 'AcademicHead', 'Instructor', 'Counselor', 'Coordinator'];
  function pickPrimaryRole(rolesArr) {
    for (var i = 0; i < ROLE_PRIORITY.length; i++) {
      if (rolesArr.indexOf(ROLE_PRIORITY[i]) !== -1) return ROLE_PRIORITY[i];
    }
    return rolesArr[0] || 'Counselor';
  }
  function h_updateUserRoles(p, cb) {
    var id = p.id, name = p.name;
    if (!id && !name) { cb(null, { status: 'error', reason: 'id_or_name_required' }); return; }
    var rolesArr = Array.isArray(p.roles) ? p.roles.filter(Boolean) : [];
    if (!rolesArr.length) { cb(null, { status: 'error', reason: 'at_least_one_role_required' }); return; }
    var primary = pickPrimaryRole(rolesArr);
    // The one call that can hand out Admin, so the database checks the caller is one
    // first. It also refuses to let an admin change their own role, which is how you
    // would otherwise lock the last administrator out of this panel.
    adminRPC('auth_admin_set_roles',
      { p_id: id || null, p_name: name || null, p_primary: primary, p_roles: rolesArr },
      function (e, d) {
        if (e || !d || d.status !== 'ok') {
          var r = adminErr(d, e);
          if ((d && d.reason) === 'cannot_change_own_role') {
            r.reason = 'You cannot change your own role — ask another administrator.';
          }
          cb(null, r);
          return;
        }
        writeAuditLog('roles_updated', p.actorName, name || id, { roles: rolesArr, primary: primary });
        cb(null, { status: 'ok', role: primary, roles: rolesArr });
      });
  }

  /* writeAuditLog — fire-and-forget. Never blocks or fails the action it is logging:
     losing one audit line is much better than blocking a real Add/Disable/Delete/
     permission change on a logging bug. 2026-08-24.

     2026-10-06: this was writing nothing, and had been for some time. admin_audit_log
     has no anon INSERT grant, and because the write is deliberately fire-and-forget —
     a logging failure must never block a real admin action — the error was swallowed
     every time. So every "user added / disabled / password reset / permissions changed"
     line was silently dropped, and nobody would have found out until they needed the
     trail. It now goes through auth_write_audit, which takes the actor from the session
     rather than from the actorName the page passes in: the trail records who actually
     did it, not who the browser said did it. Still fire-and-forget. */
  function writeAuditLog(action, actorName, targetName, detail) {
    try {
      adminRPC('auth_write_audit', {
        p_action: action, p_target: targetName || '', p_detail: detail || {}
      }, function (e, d) {
        if ((e || !d || d.status !== 'ok') && typeof console !== 'undefined') {
          console.warn('audit log failed:', (d && d.reason) || e);
        }
      });
    } catch (ex) {}
  }

  function h_getAuditLog(p, cb) {
    var limit = Math.min(Number(p.limit) || 100, 500);
    adminRPC('auth_read_audit', { p_limit: limit }, function (e, d) {
      if (e || !d || d.status !== 'ok') { cb(null, adminErr(d, e)); return; }
      cb(null, { status: 'ok', entries: d.entries || [] });
    });
  }

  /* resetUserPassword — admin-triggered reset. Same salt+hash pattern as
     addUser/h_login, and sets must_change so the temp password the admin
     sees on screen doesn't linger as their real password. 2026-08-24. */
  function h_resetUserPassword(p, cb) {
    var id = p.id, name = p.name;
    var tempPass = String(p.tempPassword || '');
    if (!id && !name) { cb(null, { status: 'error', reason: 'id_or_name_required' }); return; }
    if (!tempPass || tempPass.length < 4) { cb(null, { status: 'error', reason: 'temp_password_too_short' }); return; }
    // The database checks that the caller really is an Admin before touching anything;
    // actorName is for the audit line only and is no longer what authorises this.
    adminRPC('auth_admin_reset_password',
      { p_id: id || null, p_name: name || null, p_temp_password: tempPass },
      function (e, d) {
        if (e || !d || d.status !== 'ok') { cb(null, adminErr(d, e)); return; }
        writeAuditLog('password_reset', p.actorName, name || id, {});
        cb(null, { status: 'ok' });
      });
  }

  /* Centre Responsibility — one designated "head" per centre, backed by its
     own small table (not the users row) since a centre can go unassigned or
     be reassigned independently of any one person's account. 2026-08-24. */
  function h_getCentreResponsibilities(p, cb) {
    GET('centre_responsibilities', 'select=centre,user_id,user_name,updated_at&order=centre.asc', function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      cb(null, { status: 'ok', centreHeads: (rows || []).map(function (r) {
        return { centre: r.centre, userId: r.user_id, userName: r.user_name, updatedAt: r.updated_at };
      }) });
    });
  }
  function h_setCentreResponsibility(p, cb) {
    var centre = (p.centre || '').trim();
    if (!centre) { cb(null, { status: 'error', reason: 'centre_required' }); return; }
    var userName = (p.userName || '').trim();
    if (!userName) {
      DEL('centre_responsibilities', 'centre=eq.' + encodeURIComponent(centre), function (e) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        writeAuditLog('centre_responsibility_set', p.actorName, centre, { userName: '' });
        cb(null, { status: 'ok' });
      });
      return;
    }
    POST('centre_responsibilities', 'on_conflict=centre', {
      centre: centre, user_id: p.userId || null, user_name: userName, updated_by: p.actorName || 'Admin'
    }, function (e) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      writeAuditLog('centre_responsibility_set', p.actorName, centre, { userName: userName });
      cb(null, { status: 'ok' });
    });
  }

  function h_updateUserPermissions(p, cb) {
    var name = p.name;
    if (!name) { cb(null, { status: 'error', reason: 'name_required' }); return; }
    var perms = {
      all_india_mis:            !!p.all_india_mis,
      operational_invoices:     !!p.operational_invoices,
      diploma_release:          !!p.diploma_release,
      alumni_all_centres:       !!p.alumni_all_centres,
      discount_approval_authority: !!p.discount_approval_authority,
      batch_admin:              !!p.batch_admin
    };
    adminRPC('auth_admin_set_permissions', { p_name: name, p_permissions: perms }, function (e, d) {
      if (e || !d || d.status !== 'ok') { cb(null, adminErr(d, e)); return; }
      writeAuditLog('permissions_updated', p.actorName, name, d.permissions || perms);
      cb(null, { status: 'ok', permissions: d.permissions || perms });
    });
  }

  /* addUser — create a new staff login. Generates a fresh salt and hashes the
     temp password the same way h_login checks it (sha256Hex(salt+'|'+pin)),
     and sets must_change so the person is forced to pick their own password
     on first login instead of the admin-set temp one lingering. 2026-08-24. */
  function h_addUser(p, cb) {
    var name = (p.name || '').trim();
    var rolesArr = Array.isArray(p.roles) ? p.roles.filter(Boolean) : (p.role ? [String(p.role).trim()] : []);
    var role = rolesArr.length ? pickPrimaryRole(rolesArr) : (p.role || '').trim();
    var centres = (p.centres || '').trim();
    var email = (p.email || '').trim();
    var reportsTo = (p.reportsTo || '').trim();
    var tempPass = String(p.tempPassword || p.pin || '');
    if (!name || !role) { cb(null, { status: 'error', reason: 'name_and_role_required' }); return; }
    if (!tempPass || tempPass.length < 4) { cb(null, { status: 'error', reason: 'temp_password_too_short' }); return; }
    // The duplicate-name check, the salt and the hash all happen inside
    // auth_admin_add_user, so the temp password is never hashed in the browser and the
    // name check cannot be raced between the lookup and the insert.
    adminRPC('auth_admin_add_user', {
      p_name: name, p_role: role,
      p_roles: rolesArr.length ? rolesArr : null,
      p_centres: centres, p_email: email, p_reports_to: reportsTo,
      p_temp_password: tempPass
    }, function (e, d) {
      if (e || !d || d.status !== 'ok') { cb(null, adminErr(d, e)); return; }
      writeAuditLog('user_added', p.actorName, name, { role: role, roles: rolesArr, centres: centres });
      cb(null, { status: 'ok', id: d.id, name: name });
    });
  }

  /* setUserCentres — bulk/inline centre reassignment from the Users panel.
     2026-08-24. */
  function h_setUserCentres(p, cb) {
    var id = p.id, name = p.name;
    if (!id && !name) { cb(null, { status: 'error', reason: 'id_or_name_required' }); return; }
    adminRPC('auth_admin_set_centres',
      { p_id: id || null, p_name: name || null, p_centres: p.centres || '' }, function (e, d) {
        if (e || !d || d.status !== 'ok') { cb(null, adminErr(d, e)); return; }
        writeAuditLog('centres_reassigned', p.actorName, name || id, { centres: p.centres || '' });
        cb(null, { status: 'ok' });
      });
  }

  /* setUserActive — enable/disable a login without touching any of their
     historical data (leads, batches, feedback, attendance all stay put;
     only whether they can log in changes). 2026-08-24. */
  function h_setUserActive(p, cb) {
    var id = p.id, name = p.name;
    if (!id && !name) { cb(null, { status: 'error', reason: 'id_or_name_required' }); return; }
    var makeActive = !!p.isActive;
    // Disabling now also ends that person's open sessions, server-side — previously they
    // kept working until they happened to sign out.
    adminRPC('auth_admin_set_active',
      { p_id: id || null, p_name: name || null, p_active: makeActive }, function (e, d) {
        if (e || !d || d.status !== 'ok') { cb(null, adminErr(d, e)); return; }
        writeAuditLog(makeActive ? 'user_enabled' : 'user_disabled', p.actorName, name || id, {});
        cb(null, { status: 'ok', is_active: makeActive });
      });
  }

  /* deleteUser — removes the login row only (id/name/password_hash/salt).
     Every other table (leads, batches, feedback, attendance, discount
     approvals, etc.) references people by name/string, not a foreign key to
     this row, so their historical data is preserved exactly as the old
     dead-code comment promised — this just makes it real. 2026-08-24. */
  function h_deleteUser(p, cb) {
    var id = p.id, name = p.name;
    if (!id && !name) { cb(null, { status: 'error', reason: 'id_or_name_required' }); return; }
    adminRPC('auth_admin_remove_user', { p_id: id || null, p_name: name || null }, function (e, d) {
      if (e || !d || d.status !== 'ok') {
        var r = adminErr(d, e);
        if ((d && d.reason) === 'cannot_remove_self') r.reason = 'You cannot remove your own login.';
        cb(null, r);
        return;
      }
      writeAuditLog('user_deleted', p.actorName, name || id, {});
      cb(null, { status: 'ok' });
    });
  }

  /* getStudents */
  function h_getStudents(p, cb) {
    var bc = encodeURIComponent(p.batchCode);
    var done = 0, directList = [], enrollList = [];
    function mapStu(r) {
      return { enrollmentNo: r.student_id || r.enrollment_no, name: r.name,
        mobileLast4: r.mobile_last4 || r.dob, mobile: r.mobile, email: r.email,
        orderId: r.order_id || '',
        status: r.status, welcomeEmailStatus: r.welcome_email_status,
        welcomeEmailSentAt: r.welcome_email_sent_at };
    }
    function finish() {
      if (++done < 2) return;
      // Merge: direct students.batch_code rows + enrollment-based rows (dedup by enrollmentNo)
      var map = {};
      directList.forEach(function(s) { map[s.enrollmentNo] = s; });
      enrollList.forEach(function(s) { if (!map[s.enrollmentNo]) map[s.enrollmentNo] = s; });
      cb(null, { students: Object.values(map) });
    }
    // Path 1 — legacy: students where batch_code matches directly
    GET('students', 'batch_code=eq.' + bc + '&order=created_at.asc', function(e, rows) {
      directList = (rows || []).map(mapStu);
      finish();
    });
    // Path 2 — multi-batch: students linked via enrollments table
    GET('enrollments', 'batch_code=eq.' + bc + '&status=eq.Active&select=student_id', function(e, enrolls) {
      var ids = (enrolls || []).map(function(en) { return en.student_id; });
      if (!ids.length) { enrollList = []; finish(); return; }
      GET('students', 'student_id=in.(' + ids.map(encodeURIComponent).join(',') + ')', function(e2, rows) {
        enrollList = (rows || []).map(mapStu);
        finish();
      });
    });
  }

  /* searchStudents — live search by name (ilike) for the enrollment modal.
     Also accepts an optional mobile param (used by the "duplicate student" check on
     the New Student form — see enrollCheckDuplicateStudent in counselor.html): mobile
     numbers don't have typo variants the way names do (e.g. "Shantanu" vs "Shantanu
     Vaidya" vs a nickname), so matching on mobile catches the same-person-different-ID
     case a name-only search can miss. */
  /* h_globalSearch — powers the header's global quick-search box (counselor.html). Matches
     students (by name, student ID, or mobile) and batches (by batch code or course) in
     parallel, capped small since this is a type-ahead dropdown, not a report. Deliberately
     does NOT search prospects here — those live in a separate Next.js-backed store
     (/api/companion/prospects) already loaded client-side into cmpProspects for the logged-
     in counsellor at login, so the frontend searches that array directly instead of a round
     trip here; keeps this endpoint fast and free of a second data source's auth/scoping
     rules to reason about. */
  function h_globalSearch(p, cb) {
    var q = String(p.query || '').trim();
    if (q.length < 2) { cb(null, { status: 'ok', students: [], batches: [] }); return; }
    var qEnc = encodeURIComponent(q);
    var n = 0, students = [], batches = [];
    function finish() { if (++n < 2) return; cb(null, { status: 'ok', students: students, batches: batches }); }
    GET('students',
      'or=(name.ilike.*' + qEnc + '*,student_id.ilike.*' + qEnc + '*,mobile.ilike.*' + qEnc + '*)' +
      '&select=student_id,name,mobile,batch_code&limit=8&order=name.asc',
      function (e, rows) {
        students = (rows || []).map(function (r) {
          return { studentId: r.student_id, name: r.name, mobile: r.mobile || '', batchCode: r.batch_code || '' };
        });
        finish();
      });
    GET('batches',
      'or=(batch_code.ilike.*' + qEnc + '*,course.ilike.*' + qEnc + '*)' +
      '&select=batch_code,centre,course&limit=6&order=batch_code.asc',
      function (e, rows) {
        batches = rows || [];
        finish();
      });
  }

  function h_searchStudents(p, cb) {
    var q      = String(p.query  || '').trim();
    var mobile = String(p.mobile || '').trim();
    if (!q && !mobile) { cb(null, { students: [] }); return; }
    var filters = [];
    if (q)      filters.push('name.ilike.*'   + encodeURIComponent(q)      + '*');
    if (mobile) filters.push('mobile.ilike.*' + encodeURIComponent(mobile) + '*');
    // With 2+ filters these get OR'd together as "or=(col.op.val,col.op.val)" — PostgREST's
    // dot-joined syntax is only valid *inside* that or(...) wrapper. With exactly 1 filter,
    // the old code sent that same dot-joined token ("name.ilike.*disha*") bare, with no "=",
    // which isn't a real query param — PostgREST silently ignored it, leaving only
    // limit=20&order=name.asc in effect. That's why searching "disha" (or anything) returned
    // the first 20 students alphabetically (all "A" names) instead of a filtered match.
    // A single filter must be a real "column=operator.value" param instead.
    var qs = (filters.length > 1 ? 'or=(' + filters.join(',') + ')' : filters[0].replace(/^(\w+)\./, '$1=')) +
             '&limit=20&order=name.asc';
    GET('students', qs, function(e, rows) {
      if (e) { cb(null, { students: [] }); return; }
      cb(null, {
        students: (rows || []).map(function(r) {
          return { studentId: r.student_id, name: r.name, mobile: r.mobile || '', email: r.email || '', batchCode: r.batch_code || '' };
        })
      });
    });
  }

  /* getNextEnrollment */
  function h_getNextEnroll(p, cb) {
    GET('students', 'select=student_id&order=student_id.desc&limit=1', function (e, rows) {
      var last = rows && rows.length ? (Number(rows[0].student_id) || 26000) : 26000;
      cb(null, { enrollmentNo: String(last + 1) });
    });
  }

  /* addStudent — multi-batch aware */
  function h_addStudent(p, cb) {
    var studentId = String(p.enrollmentNo || p.enrollment_no || '').trim();
    if (!studentId) { cb(null, { status: 'error', reason: 'Missing enrollment number' }); return; }
    var codes = p.batchCodes
      ? p.batchCodes.split(',').map(function(c) { return c.trim(); }).filter(Boolean)
      : [p.batchCode];
    // Step 1: upsert student record (one row per student; batch_code = primary/first batch)
    var studentRow = { student_id: studentId, name: p.name,
      mobile_last4: p.mobileLast4 || p.dob, mobile: p.mobile, email: p.email,
      order_id: p.orderId || '',
      country: p.country || 'India', state_region: p.stateRegion || '',
      status: 'Active', batch_code: codes[0] };
    POST('students', 'on_conflict=student_id', studentRow, function(e) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      // Step 2: insert/upsert enrollment records for all batches
      var enrollRows = codes.map(function(bc) {
        return { student_id: studentId, batch_code: bc, status: 'Active' };
      });
      POST('enrollments', 'on_conflict=student_id,batch_code', enrollRows, function(e2) {
        cb(null, e2 ? { status: 'error', reason: String(e2) } : { status: 'ok', enrollmentNo: studentId });
      });
    });
  }

  /* checkStudentMobile — non-blocking duplicate nudge for the Add Student form. Looks up
     whether this mobile number's last 4 digits already belong to a DIFFERENT student_id, so
     a counsellor adding an existing student to a second/combined-course batch (e.g. GG =
     DG + CSG) gets warned before typing a fresh ID and accidentally creating a second student
     profile for the same real person — exactly what happened with Akshay Saraf (7128 vs
     7129), which fragmented his fees/enrollments across two IDs. Warn-only, never blocks —
     shared family numbers are a real (if rare) case, so this must stay advisory. */
  function h_checkStudentMobile(p, cb) {
    var last4 = String(p.mobileLast4 || '').trim();
    if (!/^\d{4}$/.test(last4)) { cb(null, { match: null }); return; }
    var excludeId = String(p.excludeStudentId || '').trim();
    var qs = 'mobile_last4=eq.' + encodeURIComponent(last4) + '&select=student_id,name,mobile,batch_code,status&limit=1';
    if (excludeId) qs += '&student_id=neq.' + encodeURIComponent(excludeId);
    GET('students', qs, function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { match: null }); return; }
      var m = rows[0];
      cb(null, { match: { studentId: m.student_id, name: m.name, mobile: m.mobile, batchCode: m.batch_code, status: m.status } });
    });
  }

  /* removeStudent — cleans both students (if sole batch) and enrollments */
  function h_removeStudent(p, cb) {
    var sid = String(p.enrollmentNo || '').trim();
    var removedBatch = String(p.batchCode || '').trim();
    if (!sid) { cb(null, { status: 'error', reason: 'Missing enrollment number' }); return; }

    var sidFilter = 'student_id=eq.' + encodeURIComponent(sid);
    var fullFilter = sidFilter + (removedBatch ? '&batch_code=eq.' + encodeURIComponent(removedBatch) : '');

    // Fee records are keyed by the same (student_id, batch_code) pair as enrollments, but were
    // never cleaned up here — removing a student (or just their enrollment in one batch) left
    // its student_fees row behind forever, showing up as an orphaned "Student #<id>" entry in
    // the Fees tab with no name/batch context once the student record itself went Inactive.
    // Scoped to the same fullFilter as the enrollment removal so a student's OTHER batches
    // (and their fee records) are left untouched.
    //
    // Before deleting, capture each row's (recorded_by, centre, created_at) so the Revenue
    // tab's auto-derived monthly snapshot (revenue_monthly_achieved, built by
    // syncStudentRevenue from a live re-query of student_fees) can be recalculated afterwards.
    // syncStudentRevenue only ever ran after a SAVE, never after a delete — so removing a fee
    // record left that month's "Achieved" total permanently overstated by the deleted amount,
    // exactly what happened with student 7094's fee showing up in Jul 2026 Hyderabad revenue
    // long after both the student and the fee row were gone.
    GET('student_fees', fullFilter, function(e0, feeRowsToRemove) {
      (feeRowsToRemove || []).forEach(function(r) {
        // Same audit trail as the Fees tab's own delete — this path removes fee
        // records too, and silently, so it needs the log at least as much.
        logFeeRecordDeletion(r, p.requestedBy || p.removedBy, 'student_removal');
        DEL('student_fees', 'id=eq.' + encodeURIComponent(r.id), function() {
          syncStudentRevenue(r.recorded_by || 'Counselor', r.centre,
            fmtMonthKey(new Date(r.created_at || Date.now())), '2026-27');
        });
      });
    });

    DEL('enrollments', fullFilter, function() {
      GET('enrollments', sidFilter + '&status=eq.Active', function(e2, remaining) {
        remaining = remaining || [];
        if (!remaining || !remaining.length) {
          DEL('students', sidFilter, function(e3) {
            if (!e3) { cb(null, { status: 'ok' }); return; }
            PATCH('students', sidFilter, { batch_code: null, status: 'Inactive' }, function(e4) {
              cb(null, { status: e4 ? 'error' : 'ok' });
            });
          });
        } else {
          GET('students', sidFilter + '&limit=1', function(e3, rows) {
            var student = rows && rows[0];
            var primaryBatch = String(student && student.batch_code || '').trim().toUpperCase();
            var removedKey = removedBatch.toUpperCase();
            var nextBatch = remaining.map(function(r) { return r.batch_code; }).filter(function(bc) {
              return String(bc || '').trim().toUpperCase() !== removedKey;
            })[0] || remaining[0].batch_code;

            if (removedBatch && primaryBatch === removedKey && nextBatch) {
              PATCH('students', sidFilter, { batch_code: nextBatch }, function(e4) {
                cb(null, { status: e4 ? 'error' : 'ok' });
              });
            } else {
              cb(null, { status: 'ok' });
            }
          });
        }
      });
    });
  }

  /* moveStudentToBatch — re-point a student's enrollment from one batch to another (e.g. he
     missed the batch he was in entirely and needs to join the next intake of the same
     course instead). Added 2026-09-04, per instruction (the "Abhinn Juneja didn't attend
     his batch" case, but written generically for any student).

     Deliberately narrow in scope: it updates the actual class-membership records
     (enrollments + the student's primary batch_code) IN PLACE — no delete-then-recreate,
     so a student's history/relationships aren't disturbed — but it does NOT touch
     student_fees. Re-pointing a paid invoice's batch is a financially-sensitive save
     that already goes through h_saveFee (revenue-month recalculation, installment
     handling, existingRecordId update-in-place) — duplicating that logic here risks the
     exact double-counting bug already found and fixed once for Koulika Mandal (see the
     "Change batch" comment on the fee form in counselor.html). Instead this just reports
     back whether a fee record under the old batch exists, so the counsellor can use the
     fee form's own "Change batch" picker to move it — same underlying fix, right tool. */
  // The actual data mutation, factored out so it can run from two different triggers:
  // h_moveStudentToBatch (a direct call, kept for internal/admin use) and
  // h_reviewHODApproval (the real front door — see 2026-09-04 note on
  // h_submitBatchMoveRequest below: moves now require a reason + HOD approval, so this
  // only actually runs once an HOD approves the request, never on the counsellor's
  // original submission).
  function doMoveStudentToBatch(sid, fromBatch, toBatch, cb) {
    sid = String(sid || '').trim();
    fromBatch = String(fromBatch || '').trim();
    toBatch = String(toBatch || '').trim();
    if (!sid || !fromBatch || !toBatch) { cb({ status: 'error', reason: 'Missing student, source batch, or target batch.' }); return; }
    if (fromBatch.toUpperCase() === toBatch.toUpperCase()) { cb({ status: 'error', reason: 'Source and target batch are the same.' }); return; }
    var sidFilter = 'student_id=eq.' + encodeURIComponent(sid);

    GET('batches', 'batch_code=eq.' + encodeURIComponent(toBatch) + '&limit=1', function(eB, toBatchRows) {
      if (eB || !toBatchRows || !toBatchRows.length) { cb({ status: 'error', reason: 'Target batch ' + toBatch + ' was not found.' }); return; }
      var toBatchInfo = toBatchRows[0];

      // Move (or create) the enrollment row for this batch pair.
      GET('enrollments', sidFilter + '&batch_code=eq.' + encodeURIComponent(fromBatch), function(eE, fromRows) {
        function afterEnrollment(eEnroll) {
          if (eEnroll) { cb({ status: 'error', reason: 'Could not update enrollment: ' + String(eEnroll) }); return; }

          // Keep students.batch_code (the "primary" batch shown across the app) in sync —
          // only when it currently points at the batch being moved, so a student enrolled
          // in more than one batch at once doesn't have an unrelated primary batch clobbered.
          GET('students', sidFilter + '&limit=1', function(eS, sRows) {
            var student = sRows && sRows[0];
            var primaryBatch = String((student && student.batch_code) || '').trim().toUpperCase();
            function afterPrimary() {
              // Informational checks — never block the move, just tell the counsellor what
              // else may need attention.
              GET('attendance_feedback', sidFilter + '&batch_code=eq.' + encodeURIComponent(fromBatch) + '&select=id&limit=1', function(eA, attRows) {
                var hadAttendance = !!(attRows && attRows.length);
                GET('student_fees', sidFilter + '&batch_code=eq.' + encodeURIComponent(fromBatch) + '&select=id&limit=1', function(eF, feeRows) {
                  var hasFeeRecord = !!(feeRows && feeRows.length);
                  cb({
                    status: 'ok',
                    hadAttendance: hadAttendance,
                    hasFeeRecord: hasFeeRecord,
                    toBatchCentre: toBatchInfo.centre || '',
                    toBatchCourse: toBatchInfo.course || ''
                  });
                });
              });
            }
            if (student && primaryBatch === fromBatch.toUpperCase()) {
              PATCH('students', sidFilter, { batch_code: toBatch }, function(eP) {
                if (eP) { cb({ status: 'error', reason: 'Enrollment moved, but could not update the student\'s primary batch: ' + String(eP) }); return; }
                afterPrimary();
              });
            } else {
              afterPrimary();
            }
          });
        }

        if (fromRows && fromRows.length) {
          PATCH('enrollments', sidFilter + '&batch_code=eq.' + encodeURIComponent(fromBatch), { batch_code: toBatch, status: 'Active' }, afterEnrollment);
        } else {
          // No enrollment row existed for the "from" batch (e.g. an older student only ever
          // linked via students.batch_code directly) — create the new one instead.
          POST('enrollments', 'on_conflict=student_id,batch_code', { student_id: sid, batch_code: toBatch, status: 'Active' }, afterEnrollment);
        }
      });
    });
  }

  function h_moveStudentToBatch(p, cb) {
    doMoveStudentToBatch(p.studentId || p.enrollmentNo, p.fromBatch, p.toBatch, function(result) {
      cb(null, result);
    });
  }

  /* One place to ask "is this enrolment a live class membership?". A blank status is
     legacy data and means Active; 'Dropped' left for good; 'Deferred' is sitting out
     until the next intake (see h_deferStudent). Neither counts towards a register, an
     eligibility denominator or a risk alert. */
  function _enrolmentIsLive(status) {
    var s = String(status || 'Active');
    return s !== 'Dropped' && s !== 'Deferred';
  }
  window._enrolmentIsLive = _enrolmentIsLive;

  /* ── Deferral: discontinued now, rejoining a later batch ───────────────────────────
     Added 2026-10-21, per instruction (the "Neesha Jagtaini has discontinued and will
     join the next batch" case, written generically).

     A Move needs a target batch that already exists. A deferral is the case where it
     does not: the student stops attending now and the batch she will join has not been
     created yet. Until this existed the only options were to leave her Active — where
     she quietly drags down her batch's attendance and sits in Diploma Eligibility as
     permanently ineligible — or to Remove her, which loses the fact that she is coming
     back and that her fee is already booked.

     What a deferral does:
       - flips the enrolment to status 'Deferred' and records who, when, why and the
         month she is expected back. Almost every query in this file already scopes to
         status=eq.Active, so she drops out of registers, eligibility, risk alerts and
         the batch roster the moment this runs — no other call sites to chase.
       - clears students.batch_code when it points at the batch she has left, because
         the student portal unions that column with enrolments and she should not be
         looking at a class she is no longer in.
     What it deliberately does NOT do: touch student_fees. Same reasoning as
     doMoveStudentToBatch — re-pointing a paid invoice is h_saveFee's job, so this
     reports whether a fee record exists and leaves the money where it is. The revenue
     stays booked in the month it was collected, which is correct: she has paid, she
     has not refunded, she is simply sitting out until the next intake. */
  function h_deferStudent(p, cb) {
    var sid = String(p.studentId || p.enrollmentNo || '').trim();
    var batch = String(p.batchCode || p.fromBatch || '').trim();
    var reason = String(p.reason || '').trim();
    if (!sid || !batch) { cb(null, { status: 'error', reason: 'Missing student or batch.' }); return; }
    if (!reason) { cb(null, { status: 'error', reason: 'Please give a reason for the deferral.' }); return; }

    var sidFilter = 'student_id=eq.' + encodeURIComponent(sid);
    var pairFilter = sidFilter + '&batch_code=eq.' + encodeURIComponent(batch);
    var patch = {
      status: 'Deferred',
      deferred_at: nowISO(),
      deferred_reason: reason,
      deferred_by: String(p.requestedBy || p.counselorName || '').trim(),
      expected_rejoin: String(p.expectedRejoin || '').trim()
    };

    GET('enrollments', pairFilter + '&select=id,status', function (eE, rows) {
      function afterEnrolment(err) {
        if (err) { cb(null, { status: 'error', reason: 'Could not defer the enrolment: ' + String(err) }); return; }
        GET('students', sidFilter + '&limit=1&select=student_id,batch_code', function (eS, sRows) {
          var student = sRows && sRows[0];
          var primary = String((student && student.batch_code) || '').trim().toUpperCase();
          function done() {
            GET('student_fees', pairFilter + '&select=id&limit=1', function (eF, feeRows) {
              cb(null, {
                status: 'ok',
                hasFeeRecord: !!(feeRows && feeRows.length),
                studentId: sid,
                batchCode: batch
              });
            });
          }
          if (student && primary === batch.toUpperCase()) {
            PATCH('students', sidFilter, { batch_code: null }, function () { done(); });
          } else { done(); }
        });
      }
      if (rows && rows.length) {
        PATCH('enrollments', pairFilter, patch, afterEnrolment);
      } else {
        // Legacy student linked only through students.batch_code — create the row so the
        // deferral is recorded somewhere rather than silently doing nothing.
        var ins = { student_id: sid, batch_code: batch };
        Object.keys(patch).forEach(function (k) { ins[k] = patch[k]; });
        POST('enrollments', 'on_conflict=student_id,batch_code', ins, afterEnrolment);
      }
    });
  }

  /* The deferred list — the whole point of recording a deferral rather than removing
     the student. Scoped to a counsellor's own centres when centres are passed, since a
     Mumbai counsellor placing a Delhi student would be a mistake, not a convenience. */
  function h_getDeferredStudents(p, cb) {
    GET('enrollments', 'status=eq.Deferred&select=student_id,batch_code,deferred_at,deferred_reason,deferred_by,expected_rejoin&order=deferred_at.desc', function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      rows = rows || [];
      if (!rows.length) { cb(null, { status: 'ok', list: [] }); return; }
      var sids = rows.map(function (r) { return r.student_id; });
      var codes = rows.map(function (r) { return r.batch_code; });
      GET('students', 'student_id=in.(' + sids.map(encodeURIComponent).join(',') + ')&select=student_id,name,mobile,email', function (eS, sRows) {
        var byId = {};
        (sRows || []).forEach(function (s) { byId[s.student_id] = s; });
        GET('batches', 'batch_code=in.(' + codes.map(function (c) { return '"' + c + '"'; }).join(',') + ')&select=batch_code,centre,course', function (eB, bRows) {
          var byCode = {};
          (bRows || []).forEach(function (b) { byCode[b.batch_code] = b; });
          var centres = (p.centres && p.centres.length)
            ? String(p.centres).split(',').map(function (c) { return c.trim(); }).filter(Boolean)
            : null;
          var list = rows.map(function (r) {
            var s = byId[r.student_id] || {}, b = byCode[r.batch_code] || {};
            return {
              studentId: r.student_id,
              studentName: s.name || r.student_id,
              mobile: s.mobile || '',
              email: s.email || '',
              fromBatch: r.batch_code,
              centre: b.centre || '',
              course: b.course || '',
              deferredAt: r.deferred_at || '',
              deferredBy: r.deferred_by || '',
              reason: r.deferred_reason || '',
              expectedRejoin: r.expected_rejoin || ''
            };
          }).filter(function (x) { return !centres || centres.indexOf(x.centre) !== -1; });
          cb(null, { status: 'ok', list: list });
        });
      });
    });
  }

  /* Placing a deferred student into the batch she is rejoining. Re-points the same
     enrolment row rather than creating a second one, so the deferral and the rejoin are
     one continuous record and her original batch stays visible in history via the
     reason text. Goes straight through — no HOD approval — because unlike a Move this
     only ever touches a student who is already out of class, so there is no risk of
     quietly pulling a substantially-completed student out of a live batch. */
  function h_placeDeferredStudent(p, cb) {
    var sid = String(p.studentId || '').trim();
    var fromBatch = String(p.fromBatch || '').trim();
    var toBatch = String(p.toBatch || '').trim();
    if (!sid || !fromBatch || !toBatch) { cb(null, { status: 'error', reason: 'Missing student, original batch, or target batch.' }); return; }

    GET('batches', 'batch_code=eq.' + encodeURIComponent(toBatch) + '&limit=1&select=batch_code,centre,course', function (eB, bRows) {
      if (eB || !bRows || !bRows.length) { cb(null, { status: 'error', reason: 'Target batch ' + toBatch + ' was not found.' }); return; }
      var target = bRows[0];
      var sidFilter = 'student_id=eq.' + encodeURIComponent(sid);
      var pairFilter = sidFilter + '&batch_code=eq.' + encodeURIComponent(fromBatch);
      // Guard against a second enrolment for the target batch already existing.
      GET('enrollments', sidFilter + '&batch_code=eq.' + encodeURIComponent(toBatch) + '&select=id', function (eX, dupes) {
        if (dupes && dupes.length) { cb(null, { status: 'error', reason: 'This student already has an enrolment in ' + toBatch + '.' }); return; }
        PATCH('enrollments', pairFilter, {
          batch_code: toBatch,
          status: 'Active',
          deferred_at: null,
          deferred_by: null,
          expected_rejoin: null,
          deferred_reason: 'Rejoined ' + toBatch + ' on ' + todayYMD() + ' (deferred from ' + fromBatch + ')'
        }, function (eP) {
          if (eP) { cb(null, { status: 'error', reason: 'Could not place the student: ' + String(eP) }); return; }
          GET('students', sidFilter + '&limit=1&select=student_id,batch_code', function (eS, sRows) {
            var student = sRows && sRows[0];
            function done() {
              GET('student_fees', pairFilter + '&select=id&limit=1', function (eF, feeRows) {
                cb(null, {
                  status: 'ok',
                  hasFeeRecord: !!(feeRows && feeRows.length),
                  toBatchCentre: target.centre || '',
                  toBatchCourse: target.course || ''
                });
              });
            }
            // She was parked with no primary batch when deferred — give her the new one.
            if (student && !String(student.batch_code || '').trim()) {
              PATCH('students', sidFilter, { batch_code: toBatch }, function () { done(); });
            } else { done(); }
          });
        });
      });
    });
  }

  /* submitBatchMoveRequest — the counsellor-facing front door for moving a student
     between batches. Added 2026-09-04, per instruction: an earlier version of this
     feature let a counsellor move a student immediately, no questions asked — the
     Abhinn Juneja case showed why that's too loose (he actually attended 13 sessions
     and had a fully-paid invoice, not a no-show, so an instant self-service move would
     have silently pulled a substantially-completed student out of his batch). This
     version requires a reason and routes through the same hod_approvals queue/review UI
     Diploma overrides already use — the move itself only actually happens in
     h_reviewHODApproval, once an HOD approves it. */
  function h_submitBatchMoveRequest(p, cb) {
    var sid = String(p.studentId || '').trim();
    var fromBatch = String(p.fromBatch || '').trim();
    var toBatch = String(p.toBatch || '').trim();
    var reason = String(p.reason || '').trim();
    if (!sid || !fromBatch || !toBatch) { cb(null, { status: 'error', reason: 'Missing student, source batch, or target batch.' }); return; }
    if (fromBatch.toUpperCase() === toBatch.toUpperCase()) { cb(null, { status: 'error', reason: 'Source and target batch are the same.' }); return; }
    if (!reason) { cb(null, { status: 'error', reason: 'Please give a reason for the move.' }); return; }

    var refCode = fromBatch + '-MOVE-' + sid;
    var notesVal = JSON.stringify({
      student_id: sid,
      student_name: p.studentName || '',
      from_batch: fromBatch,
      to_batch: toBatch,
      reason: reason
    });
    GET('hod_approvals', 'ref_code=eq.' + encodeURIComponent(refCode) + '&status=eq.Pending', function(err, rows) {
      if (!err && rows && rows.length) {
        PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(rows[0].id), {
          centre: p.centre || '',
          requested_by: p.counselorName || '',
          created_at: nowISO(),
          notes: notesVal
        }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
      } else {
        POST('hod_approvals', null, {
          type: 'BatchMove',
          ref_code: refCode,
          centre: p.centre || '',
          requested_by: p.counselorName || '',
          status: 'Pending',
          notes: notesVal
        }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
      }
    });
  }

  /* Batch deletion through admin approval — added 2026-10-23, per instruction: counsellors
     may delete a batch only after an admin approves a request for it. The counsellor files a
     request (keep-students or remove-students, plus a reason) into the same hod_approvals
     queue Batch Moves and Diploma overrides use; type 'BatchDelete', ref_code
     '<BATCH>-DELETE'. Approving it has NO side effect — the counsellor then deletes it
     themselves from My Batches, and h_deleteBatch refuses a non-admin delete unless it finds
     an unused approval for that batch and that delete type, actioned within the last
     BATCH_DELETE_APPROVAL_DAYS days. On a successful delete the approval is marked
     'Completed' so it can't be reused. Admins still delete directly. */
  var BATCH_DELETE_APPROVAL_DAYS = 7;
  function batchDeleteRef(bc) { return String(bc || '').trim().toUpperCase() + '-DELETE'; }
  function batchDeleteApprovalValid(row) {
    if (!row || row.status !== 'Approved' || !row.actioned_at) return false;
    var age = Date.now() - new Date(row.actioned_at).getTime();
    return age >= 0 && age <= BATCH_DELETE_APPROVAL_DAYS * 86400000;
  }

  function h_submitBatchDeleteRequest(p, cb) {
    var bc = String(p.batchCode || '').trim();
    var reason = String(p.reason || '').trim();
    var keep = p.keepStudents === true || p.keepStudents === 'true';
    if (!bc) { cb(null, { status: 'error', reason: 'Missing batch code.' }); return; }
    if (!reason) { cb(null, { status: 'error', reason: 'Please give a reason for deleting this batch.' }); return; }
    var refCode = batchDeleteRef(bc);
    GET('batches', 'batch_code=eq.' + encodeURIComponent(bc) + '&select=batch_code,centre,course,start_date,end_date', function(eb, brows) {
      var b = (brows && brows[0]) || {};
      GET('student_fees', 'batch_code=eq.' + encodeURIComponent(bc) + '&select=id', function(ef, frows) {
        var notesVal = JSON.stringify({
          batch_code: bc,
          course: b.course || '',
          start_date: b.start_date || '',
          end_date: b.end_date || '',
          keep_students: keep,
          student_count: Number(p.studentCount) || 0,
          fee_records: (frows || []).length,
          reason: reason
        });
        GET('hod_approvals', 'ref_code=eq.' + encodeURIComponent(refCode) + '&status=eq.Pending', function(err, rows) {
          if (!err && rows && rows.length) {
            PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(rows[0].id), {
              centre: p.centre || b.centre || '',
              requested_by: p.counselorName || '',
              created_at: nowISO(),
              notes: notesVal
            }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
          } else {
            POST('hod_approvals', null, {
              type: 'BatchDelete',
              ref_code: refCode,
              centre: p.centre || b.centre || '',
              requested_by: p.counselorName || '',
              status: 'Pending',
              notes: notesVal
            }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
          }
        });
      });
    });
  }

  /* getBatchDeleteRequests — latest deletion request per batch, for the counsellor's
     My Batches cards. state: Pending | Approved (still usable) | Expired | Rejected | Completed */
  function h_getBatchDeleteRequests(p, cb) {
    GET('hod_approvals', 'type=eq.BatchDelete&order=created_at.desc', function(e, rows) {
      if (e) { cb(null, { status: 'error', requests: {} }); return; }
      var out = {};
      (rows || []).forEach(function(r) {
        var n = {}; try { n = JSON.parse(r.notes || '{}'); } catch (x) {}
        var bc = String(n.batch_code || String(r.ref_code || '').replace(/-DELETE$/, '')).toUpperCase();
        if (!bc || out[bc]) return; // newest first — keep the latest only
        var state = r.status;
        if (r.status === 'Approved' && !batchDeleteApprovalValid(r)) state = 'Expired';
        var expires = r.actioned_at ? new Date(new Date(r.actioned_at).getTime() + BATCH_DELETE_APPROVAL_DAYS * 86400000).toISOString() : '';
        out[bc] = {
          approvalId: r.id, state: state, keepStudents: !!n.keep_students, reason: n.reason || '',
          reviewNote: n.review_note || '', requestedBy: r.requested_by || '', requestedAt: r.created_at,
          actionedBy: r.actioned_by || '', actionedAt: r.actioned_at || '', expiresAt: expires
        };
      });
      cb(null, { status: 'ok', requests: out });
    });
  }

  /* updateStudentInfo — edit name, student_id (old→new), mobile, mobile_last4, email */
  function h_updateStudentInfo(p, cb) {
    var oldId = String(p.oldEnrollmentNo || p.enrollmentNo || '').trim().toUpperCase();
    if (!oldId) { cb(null, { status: 'error', reason: 'Missing enrollment number' }); return; }
    var patch = {};
    if (p.newEnrollmentNo && p.newEnrollmentNo.trim().toUpperCase() !== oldId) {
      patch.student_id = p.newEnrollmentNo.trim().toUpperCase();
    }
    if (p.name && p.name.trim()) patch.name = p.name.trim();
    if (p.mobile && p.mobile.trim()) {
      var cleanMob = p.mobile.trim().replace(/\D/g, '');
      patch.mobile = cleanMob;
      if (cleanMob.length >= 4) {
        patch.mobile_last4 = cleanMob.slice(-4);
      }
    } else if (p.mobileLast4 && /^\d{4}$/.test(p.mobileLast4.trim())) {
      patch.mobile_last4 = p.mobileLast4.trim();
    }
    if (p.email !== undefined) patch.email = (p.email || '').trim();
    if (p.orderId !== undefined) patch.order_id = (p.orderId || '').trim();
    if (!Object.keys(patch).length) { cb(null, { status: 'ok', message: 'No changes' }); return; }
    PATCH('students', 'student_id=eq.' + encodeURIComponent(oldId), patch,
      function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
  }

  /* mergeStudentRecords — for the case updateStudentInfo's rename can't handle: the target
     Student ID already belongs to a DIFFERENT, real student row (e.g. the same person was
     accidentally enrolled twice under two IDs — once per course — instead of being added to
     their existing ID for the second course). Renaming can't fix that (Postgres correctly
     rejects it as a primary-key collision, which is what surfaced as the raw 23505 error);
     this does a real merge instead: re-point every one of the 11 tables that reference
     students.student_id from the duplicate ID onto the real one, then remove the now-empty
     duplicate row. See migration_student_id_cascade.sql for the full list of referencing
     tables and why plain ON UPDATE CASCADE alone doesn't cover this case (that migration only
     handles renaming to a fresh, non-colliding ID — a genuine typo fix, not a merge). */
  function h_mergeStudentRecords(p, cb) {
    var fromId = String(p.fromId || '').trim().toUpperCase(); // the duplicate/erroneous ID being retired
    var toId   = String(p.toId   || '').trim().toUpperCase(); // the real, existing ID being kept
    if (!fromId || !toId || fromId === toId) {
      cb(null, { status: 'error', reason: 'Need two different Student IDs to merge.' });
      return;
    }
    GET('students', 'student_id=eq.' + encodeURIComponent(toId), function(eTo, toRows) {
      if (eTo || !toRows || !toRows.length) { cb(null, { status: 'error', reason: 'Target Student ID ' + toId + ' does not exist.' }); return; }
      GET('students', 'student_id=eq.' + encodeURIComponent(fromId), function(eFrom, fromRows) {
        if (eFrom || !fromRows || !fromRows.length) { cb(null, { status: 'error', reason: 'Student ID ' + fromId + ' does not exist.' }); return; }

        var tables = ['enrollments', 'attendance_feedback', 'att_records', 'assessment_marks',
          'student_fees', 'diplomas', 'test_responses', 'manual_grades', 'test_warnings',
          'test_starts', 'crm_leads'];
        // Several of these tables (enrollments, student_fees, diplomas, attendance_feedback,
        // and likely others) are uniquely keyed on (student_id, batch_code). A PATCH failure
        // there almost always means fromId and toId were BOTH separately given a row for the
        // exact same batch — e.g. Koulika Mandal's 7126/7079 both invoiced for KOL-COL-AUG26,
        // or Dhir Gandhi's 26001/6493 both somehow issued a diploma row — a true duplicate,
        // not two distinct things worth keeping. toId's row is already the authoritative one,
        // so fromId's colliding row is redundant and safe to drop instead of leaving the whole
        // merge stuck. This is attempted for EVERY table (not a hardcoded allowlist) — it only
        // ever succeeds when every one of fromId's rows in that table has a batch_code that
        // toId already has a row for too, so a table with no batch_code column (or a genuine
        // batch fromId has that toId doesn't) safely falls through to a reported failure.
        var results = {};
        var i = 0;
        function mergeTable(t, doneT) {
          PATCH(t, 'student_id=eq.' + encodeURIComponent(fromId), { student_id: toId }, function(e) {
            if (!e) { doneT('ok'); return; }
            GET(t, 'student_id=eq.' + encodeURIComponent(fromId), function(e2, fromRows) {
              if (e2 || !fromRows || !fromRows.length) { doneT('failed: ' + String(e)); return; }
              GET(t, 'student_id=eq.' + encodeURIComponent(toId), function(e3, toRowsForTable) {
                if (e3) { doneT('failed: ' + String(e)); return; }
                var toBatchSet = {};
                (toRowsForTable || []).forEach(function(r) { if (r.batch_code) toBatchSet[r.batch_code] = true; });
                var resolvable = fromRows.every(function(r) { return r.batch_code && toBatchSet[r.batch_code]; });
                if (!resolvable) { doneT('failed: ' + String(e)); return; }
                DEL(t, 'student_id=eq.' + encodeURIComponent(fromId), function(eDel) {
                  doneT(eDel
                    ? ('failed: ' + String(e) + ' (cleanup delete also failed: ' + String(eDel) + ')')
                    : ('ok (' + fromId + ' already had a duplicate row for the same batch(es) as ' + toId + ' — removed rather than moved)'));
                });
              });
            });
          });
        }
        function next() {
          if (i >= tables.length) { finish(); return; }
          var t = tables[i]; i++;
          mergeTable(t, function(resultStr) {
            results[t] = resultStr;
            next();
          });
        }
        function finish() {
          // Only a string starting with "failed" is a real failure — the dedup path above
          // reports success as "ok (...)" (extra detail attached), which must NOT trip this.
          var failedTables = Object.keys(results).filter(function(t) { return results[t].indexOf('failed') === 0; });
          if (failedTables.length) {
            cb(null, {
              status: 'partial', results: results,
              message: 'Some records under ' + fromId + ' could not be moved to ' + toId + ' (' + failedTables.join(', ') +
                ') — nothing was deleted, so no data was lost. Check the failed table(s) and resolve manually.'
            });
            return;
          }
          // Only delete the now-empty duplicate row once every referencing table above has
          // been confirmed re-pointed — deleting first and finding a failure after would
          // orphan that row's data with no student profile to view it under.
          DEL('students', 'student_id=eq.' + encodeURIComponent(fromId), function(eDel) {
            cb(null, eDel
              ? { status: 'partial', results: results, message: 'All records moved to ' + toId + ', but the old ' + fromId + ' student row itself could not be removed: ' + String(eDel) }
              : { status: 'ok', results: results, message: 'Merged ' + fromId + ' into ' + toId + ' — all linked records moved, duplicate record removed.' });
          });
        }
        next();
      });
    });
  }

  /* getDuplicateStudentIds — proactive detection for the counselor portal's persistent
     "possible duplicate students" banner. Every one of the merge bugs this session
     (Tejas Kothari 4184/7209, Lakhi Menghani 7206/6316, Koulika Mandal 7126/7079, the
     Gajender/Elavazhagan ghost rows) was only ever found because someone happened to
     scroll past it or a screenshot caught it — nothing proactively told a counsellor
     "hey, these two IDs are probably the same person." This scans every student and
     groups by normalized mobile (last 10 digits, so a stray country-code prefix like
     the Elavazhagan 91-9159006174 case still matches) and by lowercased email; any
     group with 2+ distinct student_ids is a likely duplicate worth a look. */
  function h_getDuplicateStudentIds(p, cb) {
    // Admin and Bianca see every duplicate across every centre; every other counsellor
    // only sees groups touching a centre they're allowed to work in. Centre isn't a
    // column on `students` itself (only batch_code is) — a stale/ghost duplicate with
    // no batch_code has no centre of its own, so a GROUP is shown to a counsellor if
    // ANY member of that group belongs to one of their centres (the ghost side of the
    // pair is still worth surfacing to whoever owns the real, batched side).
    var centresFilter = String(p.centres || '').split(',')
      .map(function (c) { return c.trim().toLowerCase(); }).filter(Boolean);
    GET('batches', 'select=batch_code,centre', function (eB, batches) {
      var centreByBatch = {};
      (batches || []).forEach(function (b) { centreByBatch[b.batch_code] = b.centre; });
      GET('students', 'select=student_id,name,mobile,email,batch_code,status,created_at&order=created_at.asc', function (e, rows) {
        if (e || !rows || !rows.length) { cb(null, { status: 'ok', count: 0, groups: [] }); return; }
        var byMobile = {}, byEmail = {};
        rows.forEach(function (r) {
          var m = String(r.mobile || '').replace(/\D/g, '').slice(-10);
          if (m.length === 10) { (byMobile[m] = byMobile[m] || []).push(r); }
          var em = String(r.email || '').trim().toLowerCase();
          if (em) { (byEmail[em] = byEmail[em] || []).push(r); }
        });
        var seen = {};
        var groups = [];
        function addGroup(list, matchedBy) {
          var uniqueIds = [];
          list.forEach(function (r) { if (uniqueIds.indexOf(r.student_id) === -1) uniqueIds.push(r.student_id); });
          if (uniqueIds.length < 2) return;
          var key = uniqueIds.slice().sort().join('|');
          if (seen[key]) return;
          seen[key] = true;
          // One row per unique student_id (a student_id could theoretically repeat here
          // if it somehow matched via both mobile and email in the same list — de-dupe).
          var byId = {};
          list.forEach(function (r) { byId[r.student_id] = r; });
          groups.push({
            matchedBy: matchedBy,
            students: uniqueIds.map(function (sid) {
              var r = byId[sid];
              return { studentId: r.student_id, name: r.name, mobile: r.mobile, email: r.email,
                batchCode: r.batch_code, centre: centreByBatch[r.batch_code] || '', status: r.status };
            })
          });
        }
        Object.keys(byMobile).forEach(function (m) { if (byMobile[m].length > 1) addGroup(byMobile[m], 'mobile'); });
        Object.keys(byEmail).forEach(function (em) { if (byEmail[em].length > 1) addGroup(byEmail[em], 'email'); });
        var visible = centresFilter.length
          ? groups.filter(function (g) {
              return g.students.some(function (s) { return s.centre && centresFilter.indexOf(String(s.centre).toLowerCase()) !== -1; });
            })
          : groups;
        cb(null, { status: 'ok', count: visible.length, groups: visible.slice(0, 40) });
      });
    });
  }

  /* resendStudentWelcomeEmail */
  function h_resendEmail(p, cb) {
    PATCH('students', 'student_id=eq.' + encodeURIComponent(p.enrollmentNo),
      { welcome_email_status: 'Queued' }, function () { cb(null, { status: 'ok' }); });
  }

  /* getStudentProfile */
  function h_studentProfile(p, cb) {
    GET('students', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&limit=1', function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error' }); return; }
      var r = rows[0];
      cb(null, { status: 'ok', student: { enrollmentNo: r.student_id, name: r.name,
        mobile: r.mobile, email: r.email, mobileLast4: r.mobile_last4 } });
    });
  }

  /* getStudentAlumni */
  // A student can be enrolled in more than one batch under the same
  // student_id via the `enrollments` table (that's what makes multi-course
  // students possible in the first place — see h_addStudent's "multi-batch
  // aware" upsert). Previously this endpoint only ever looked at the single
  // batch_code sitting on the `students` row, so a student who'd genuinely
  // done both a Diamond Graduate and a Colored Stone Graduate course under
  // one ID still only ever showed up under whichever course happened to be
  // on that row — never as the combined "Graduate Gemologist" designation.
  // Now every enrollment for each student is pulled and checked: if the set
  // of courses covers both a DG-type and a CSG-type course, the row is
  // relabelled "Graduate Gemologist" (both underlying course names are kept
  // in combinedCourses for a tooltip). Students with only one of the two —
  // or neither — are shown exactly as before.
  var GG_DG_COURSES = ['Diamond Graduate', 'Diamond Graduate Integrated'];
  var GG_CSG_COURSES = ['Colored Stone Graduate', 'Coloured Stone Integrated'];
  function h_alumni(p, cb) {
    GET('batches', 'select=batch_code,centre,course,end_date,counselor', function (e, batches) {
      var bm = {}; (batches || []).forEach(function (b) { bm[b.batch_code] = b; });
      GET('students', 'select=student_id,batch_code,name,mobile,email,order_id,status,created_at&order=created_at.desc', function (e2, rows) {
        var todayStr = todayYMD();
        GET('enrollments', 'select=student_id,batch_code', function (e3, enrolls) {
          var coursesBySid = {};
          (enrolls || []).forEach(function (en) {
            var b = bm[en.batch_code];
            if (!b || !b.course) return;
            var list = coursesBySid[en.student_id] || (coursesBySid[en.student_id] = []);
            if (list.indexOf(b.course) === -1) list.push(b.course);
          });
          cb(null, { status: 'ok', alumni: (rows || [])
            // h_removeStudent (see that function) soft-deletes a student_id whose only
            // batch was just removed and the row couldn't be hard-DELETEd (blocked by
            // other tables still referencing it) by setting batch_code=null and
            // status='Inactive', leaving the row behind instead of a real delete. Those
            // are dead cleanup artifacts, not alumni — e.g. student 7010 and 7080 are
            // exactly this: a blank, batch-less "Inactive" duplicate sitting next to the
            // same person's real record (6875 / 7079). A student here with no batch_code
            // AND no enrollment history at all was never actually enrolled in anything
            // that could show up as an alumnus, so skip those rather than showing blank
            // rows with no centre/course/month.
            .filter(function (r) { return r.batch_code || (coursesBySid[r.student_id] && coursesBySid[r.student_id].length); })
            .map(function (r) {
            var b = bm[r.batch_code] || {};
            var calculatedStatus = r.status || 'Active';
            if (calculatedStatus === 'Active' && b.end_date && b.end_date < todayStr) {
              calculatedStatus = 'Completed';
            }
            var allCourses = coursesBySid[r.student_id] || (b.course ? [b.course] : []);
            var hasDG = allCourses.some(function (c) { return GG_DG_COURSES.indexOf(c) !== -1; });
            var hasCSG = allCourses.some(function (c) { return GG_CSG_COURSES.indexOf(c) !== -1; });
            var isGG = hasDG && hasCSG;
            return { enrollmentNo: r.student_id, studentId: r.student_id, name: r.name, batchCode: r.batch_code,
              centre: b.centre, course: isGG ? 'Graduate Gemologist' : b.course, counselor: b.counselor,
              status: calculatedStatus, email: r.email, mobile: r.mobile, orderId: r.order_id || '',
              combinedCourses: isGG ? allCourses.join(' + ') : '',
              // endDate — the batch's completion date. Added purely so
              // h_getReferralNudges (below) can compute "days since completion" without a
              // second GET batches call; every other existing caller of getStudentAlumni
              // just ignores this extra field.
              endDate: b.end_date || '',
              // allCourses — every course this student has ever enrolled in (not just the
              // GG-combined label). Added for h_getGemAFoundationCandidates (below), which
              // needs to check whether Gem-A Foundation is already one of them, without a
              // third GET call; other callers ignore this extra field same as endDate above.
              allCourses: allCourses };
          }) });
        });
      });
    });
  }

  /* h_getReferralNudges — proactive alumni referral nudges. Alumni are a warm source of
     new business (they've already done the course and trust the centre), but nothing here
     ever prompted a counsellor to actually ask for a referral. Flags alumni whose course
     ended 15, 45, or 60 days ago — three deliberately spaced touchpoints (right after
     graduation, a month or so later, two months later) rather than a single one-off nudge,
     each within a small trailing window (REFERRAL_WINDOW_DAYS) so missing the exact day
     still catches it a day or two later. Reuses h_alumni's own completion-status logic
     rather than re-deriving it, so "alumnus" here always means what the Alumni tab already
     shows. Centre-scoped for non-admins (mirrors the Alumni tab's own client-side centre
     filter), not counsellor-scoped — any counsellor at that centre can reasonably reach out
     for a referral, the same reasoning as the Fee Record centre-scoping fix.

     Already-actioned (student, milestone) pairs are excluded server-side via the
     referral_nudge_actions table (see referral_nudge_actions_migration.sql and
     h_dismissReferralNudge below) — NOT via localStorage. A dismissal/"asked" now sticks
     regardless of which device or browser a counsellor next opens this on, instead of only
     being remembered in the one browser that clicked it. */
  var REFERRAL_MILESTONES = [15, 45, 60];
  var REFERRAL_WINDOW_DAYS = 3;
  function h_getReferralNudges(p, cb) {
    h_alumni({}, function (e, d) {
      if (e || !d || d.status !== 'ok') { cb(null, { status: 'error', reason: 'alumni_lookup_failed' }); return; }
      var centresFilter = (p && p.centres && String(p.centres).trim())
        ? String(p.centres).split(',').map(function (c) { return c.trim().toLowerCase(); }).filter(Boolean)
        : null;
      var todayMs = new Date(todayYMD()).getTime();
      var candidates = [];
      (d.alumni || []).forEach(function (a) {
        if (a.status !== 'Completed' || !a.endDate) return;
        if (centresFilter && (!a.centre || centresFilter.indexOf(a.centre.toLowerCase()) === -1)) return;
        var days = Math.round((todayMs - new Date(a.endDate).getTime()) / 86400000);
        var milestone = null;
        for (var i = 0; i < REFERRAL_MILESTONES.length; i++) {
          var m = REFERRAL_MILESTONES[i];
          if (days >= m && days < m + REFERRAL_WINDOW_DAYS) { milestone = m; break; }
        }
        if (milestone === null) return;
        candidates.push({
          studentId: a.studentId, name: a.name, centre: a.centre, course: a.course,
          batchCode: a.batchCode, mobile: a.mobile, email: a.email,
          completedOn: a.endDate, daysSinceCompletion: days, milestone: milestone
        });
      });
      if (!candidates.length) { cb(null, { status: 'ok', count: 0, nudges: [] }); return; }
      // referral_nudge_actions may not exist yet on a deploy that hasn't run the migration —
      // treat that as "nothing actioned yet" rather than failing the whole banner, so this
      // degrades gracefully instead of hard-erroring for anyone who hasn't run the SQL yet.
      GET('referral_nudge_actions', 'select=student_id,milestone', function (e2, actionRows) {
        var actioned = {};
        (actionRows || []).forEach(function (r) { actioned[r.student_id + '_' + r.milestone] = true; });
        var nudges = candidates.filter(function (n) { return !actioned[n.studentId + '_' + n.milestone]; });
        // Soonest-completed milestone first (15-day nudges are the most time-sensitive —
        // right after graduation is when the experience is freshest in an alumnus's mind).
        nudges.sort(function (x, y) { return x.milestone - y.milestone || x.daysSinceCompletion - y.daysSinceCompletion; });
        cb(null, { status: 'ok', count: nudges.length, nudges: nudges });
      });
    });
  }

  /* h_dismissReferralNudge — records that a counsellor has acted on (or explicitly
     dismissed) one alumnus's referral nudge at one milestone, so h_getReferralNudges stops
     surfacing that exact (student, milestone) pair for everyone going forward — not just in
     the browser that clicked it. action is 'whatsapp_sent' or 'dismissed', informational
     only (both have the same filtering effect). Upserts on (student_id, milestone) so a
     double-click or a second counsellor hitting the same nudge is a no-op, not an error. */
  function h_dismissReferralNudge(p, cb) {
    var studentId = String(p && p.studentId || '').trim();
    var milestone = Number(p && p.milestone);
    if (!studentId || !milestone) { cb(null, { status: 'error', reason: 'missing_student_or_milestone' }); return; }
    POST('referral_nudge_actions', 'on_conflict=student_id,milestone', {
      student_id: studentId,
      milestone: milestone,
      counsellor: (p && p.counsellor) || '',
      action: (p && p.actionType) || 'dismissed'
    }, function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* h_getGemAFoundationCandidates — surfaces GG (Graduate Gemologist) students as warm leads
     for the upcoming Gem-A Foundation cohort. "GG" here means exactly what the Alumni tab
     already means by it — completed BOTH a DG-type and a CSG-type course — reusing h_alumni's
     own isGG derivation (the `course === 'Graduate Gemologist'` label it already computes)
     rather than re-deriving GG status a second time.

     A student qualifies if: they're GG (h_alumni's isGG only requires having enrolled in
     both a DG-type and a CSG-type course, not that either is finished, so a student still
     actively studying one of the two already counts — see status handling below); their
     status is Active (ongoing batch) or Completed — NOT Inactive/withdrawn; they have at
     least one recorded test score at/above GEMA_MIN_TEST_PCT (a floor, not a ranking — Sunil
     asked for this list unranked, so results are returned in whatever order the underlying
     alumni query gives them); and they don't already have a Gem-A Foundation lead or
     enrollment (checked via crm_leads + their own course history), so this doesn't nag a
     counsellor about someone already being worked.

     Ongoing-batch students are deliberately included (not just Completed) — Sunil flagged
     that with only a short lead window before the program starts, waiting for a student to
     finish their current batch before reaching out leaves too little runway to convert them.
     Better to start the conversation while they're still mid-course.

     Centre-scoped for non-admins, same convention as h_getReferralNudges. The course name,
     start date, lead window, and score floor are constants on purpose — this is a seasonal,
     cohort-specific nudge; running it again for the next intake should only mean updating
     these four values, not touching the logic. */
  var GEMA_FOUNDATION_COURSE = 'Gem-A Foundation';
  var GEMA_FOUNDATION_START_DATE = '2026-10-16';
  var GEMA_LEAD_WINDOW_DAYS = 90; // start surfacing candidates this many days before start —
  // widened from 15 on 2026-07-27: 15 days left too little runway for an actual invite →
  // conversation → enroll cycle, especially now that "Add to Prospects" is meant for
  // longer-term nurture follow-up rather than a same-day ping. Bumped again same day, 30 -> 90,
  // so the banner is live immediately (today, 2026-07-27, is within 90 days of the 2026-10-16
  // cohort start) for previewing the new Add-to-Prospects button — dial back down (e.g. to 30
  // or 45) once that's confirmed working if 90 feels too far out for real production use.
  var GEMA_MIN_TEST_PCT = 60;     // simple "did reasonably well" floor, not a ranking cutoff
  function h_getGemAFoundationCandidates(p, cb) {
    var todayStr = todayYMD();
    if (todayStr > GEMA_FOUNDATION_START_DATE) { cb(null, { status: 'ok', count: 0, candidates: [] }); return; }
    var windowStartMs = new Date(GEMA_FOUNDATION_START_DATE).getTime() - GEMA_LEAD_WINDOW_DAYS * 86400000;
    if (new Date(todayStr).getTime() < windowStartMs) { cb(null, { status: 'ok', count: 0, candidates: [] }); return; }

    h_alumni({}, function (e, d) {
      if (e || !d || d.status !== 'ok') { cb(null, { status: 'error', reason: 'alumni_lookup_failed' }); return; }
      var centresFilter = (p && p.centres && String(p.centres).trim())
        ? String(p.centres).split(',').map(function (c) { return c.trim().toLowerCase(); }).filter(Boolean)
        : null;
      // Optional single-student filter — lets h_getGemAFoundationStatus (student portal
      // side, below) reuse this exact same qualification logic for "am I a candidate?"
      // instead of re-deriving it a second time.
      var studentIdFilter = (p && p.studentId) ? String(p.studentId).trim() : '';
      var pool = (d.alumni || []).filter(function (a) {
        if (a.course !== 'Graduate Gemologist') return false; // must be GG (both DG + CSG)
        if (studentIdFilter && String(a.studentId) !== studentIdFilter) return false;
        if (centresFilter && (!a.centre || centresFilter.indexOf(a.centre.toLowerCase()) === -1)) return false;
        if ((a.allCourses || []).indexOf(GEMA_FOUNDATION_COURSE) !== -1) return false; // already enrolled
        // Active (ongoing batch) or Completed both qualify — Inactive/withdrawn does not.
        return a.status === 'Active' || a.status === 'Completed';
      });
      if (!pool.length) { cb(null, { status: 'ok', count: 0, candidates: [] }); return; }

      var studentIds = pool.map(function (a) { return a.studentId; });
      GET('test_responses', 'student_id=in.(' + studentIds.map(encodeURIComponent).join(',') + ')&select=student_id,percentage,total_score,total_marks', function (e2, responses) {
        var bestPct = {};
        (responses || []).forEach(function (r) {
          var pct = r.percentage != null ? r.percentage : (r.total_marks ? (r.total_score / r.total_marks * 100) : null);
          if (pct == null) return;
          if (bestPct[r.student_id] == null || pct > bestPct[r.student_id]) bestPct[r.student_id] = pct;
        });
        GET('crm_leads', 'course=eq.' + encodeURIComponent(GEMA_FOUNDATION_COURSE) + '&select=student_id', function (e3, leadRows) {
          var alreadyLeads = {};
          (leadRows || []).forEach(function (l) { if (l.student_id) alreadyLeads[l.student_id] = true; });
          var candidates = pool.filter(function (a) {
            if (alreadyLeads[a.studentId]) return false;
            var pct = bestPct[a.studentId];
            return pct != null && pct >= GEMA_MIN_TEST_PCT;
          }).map(function (a) {
            // ownerCounsellor — the counsellor on the student's batch record (b.counselor via
            // h_alumni), i.e. whoever actually did their admission. Lets the frontend show this
            // candidate primarily to the counsellor who owns the relationship instead of to
            // every counsellor at the centre — a stranger cold-inviting someone else's student
            // to Gem-A Foundation was the actual complaint this fixes. Left blank when
            // unresolvable (e.g. the batch's counselor field was never set) so the frontend can
            // fall back to showing it centre-wide rather than the candidate silently vanishing.
            return { studentId: a.studentId, name: a.name, centre: a.centre, mobile: a.mobile, email: a.email,
              batchCode: a.batchCode, bestTestPct: Math.round(bestPct[a.studentId]), status: a.status, endDate: a.endDate,
              ownerCounsellor: a.counselor || '' };
          });
          cb(null, { status: 'ok', count: candidates.length, candidates: candidates });
        });
      });
    });
  }

  // Source values on the crm_leads row distinguish how a Gem-A Foundation lead came to
  // exist — used purely to pick the right copy on the student portal side (a self-serve
  // "thanks, your counsellor will reach out" vs. an invite acknowledgement), not for any
  // different backend handling.
  var GEMA_SELF_SERVE_SOURCE = 'Student Self-Serve';
  var GEMA_INVITE_SOURCE = 'Counsellor Invite - Gem-A Foundation';

  /* h_getGemAFoundationStatus — the student-portal counterpart to h_getGemAFoundationCandidates
     above. For one specific logged-in student, answers "where do they stand on Gem-A
     Foundation right now?" so the Career Path tab and the Today-tab nudge banner know which
     of four states to render:
       - 'invited'    — a counsellor has already invited them (crm_leads row exists, sourced
                         from h_inviteToGemAFoundation) — show the achievement-based nudge.
       - 'self_serve' — they already expressed interest themselves (crm_leads row exists,
                         sourced from h_expressGemAInterest) — show a thank-you, not the button.
       - 'candidate'  — no lead yet, but h_getGemAFoundationCandidates' own qualification
                         logic (reused here via its studentId filter, not re-derived) says
                         they'd qualify — show the nudge banner same as 'invited'.
       - 'none'       — nothing to show; the Career Path tab still renders for everyone
                         (it's evergreen career content), just without a personalized banner
                         or with the plain "I'm interested" self-serve button available. */
  function h_getGemAFoundationStatus(p, cb) {
    var sid = String(p && p.studentId || '').trim();
    if (!sid) { cb(null, { status: 'error', reason: 'missing_student_id' }); return; }
    GET('crm_leads', 'student_id=eq.' + encodeURIComponent(sid) + '&course=eq.' + encodeURIComponent(GEMA_FOUNDATION_COURSE) + '&select=source&order=created_at.desc&limit=1', function (e, leadRows) {
      if (leadRows && leadRows.length) {
        cb(null, { status: 'ok', state: leadRows[0].source === GEMA_SELF_SERVE_SOURCE ? 'self_serve' : 'invited' });
        return;
      }
      h_getGemAFoundationCandidates({ studentId: sid }, function (e2, d2) {
        var isCandidate = !!(d2 && d2.candidates && d2.candidates.length);
        cb(null, { status: 'ok', state: isCandidate ? 'candidate' : 'none' });
      });
    });
  }

  /* h_expressGemAInterest — the student's own "I'm interested" click on the Career Path tab.
     Creates a normal crm_leads row (source GEMA_SELF_SERVE_SOURCE) so it shows up in the
     counsellor's existing CRM tab exactly like any other lead — no separate notification
     plumbing needed, the CRM pipeline already does that job. Looks up the student's own
     mobile/email/centre server-side (from `students`/`batches`) rather than trusting the
     client to supply them, since the portal session never exposes a student's own full
     mobile number to the browser (only the last 4 digits, used for login). */
  function h_expressGemAInterest(p, cb) {
    var sid = String(p && p.studentId || '').trim();
    if (!sid) { cb(null, { status: 'error', reason: 'missing_student_id' }); return; }
    GET('crm_leads', 'student_id=eq.' + encodeURIComponent(sid) + '&course=eq.' + encodeURIComponent(GEMA_FOUNDATION_COURSE) + '&select=id&limit=1', function (eCheck, existing) {
      if (existing && existing.length) { cb(null, { status: 'ok', alreadyExists: true }); return; }
      GET('students', 'student_id=eq.' + encodeURIComponent(sid) + '&select=name,mobile,email,batch_code', function (eS, sRows) {
        if (eS || !sRows || !sRows.length) { cb(null, { status: 'error', reason: 'student_not_found' }); return; }
        var s = sRows[0];
        GET('batches', 'batch_code=eq.' + encodeURIComponent(s.batch_code || '') + '&select=centre', function (eB, bRows) {
          var centre = (bRows && bRows[0] && bRows[0].centre) || '';
          var nameParts = String(s.name || '').trim().split(/\s+/);
          var row = {
            first_name: nameParts[0] || s.name || '', last_name: nameParts.slice(1).join(' '),
            mobile: s.mobile || '', email: s.email || '',
            course: GEMA_FOUNDATION_COURSE, centre: centre,
            lead_stage: 'New', source: GEMA_SELF_SERVE_SOURCE, student_id: sid,
            notes: 'Self-serve interest via student portal Career Path tab'
          };
          h_assignLeadRoundRobin({ centre: centre }, function (eAssign, aRes) {
            row.lead_owner = (aRes && aRes.assignedTo) || '';
            POST('crm_leads', '', row, function (eCreate) {
              cb(null, eCreate ? { status: 'error', reason: String(eCreate) } : { status: 'ok' });
            });
          });
        });
      });
    });
  }

  /* h_inviteToGemAFoundation — the counsellor-side "Invite" action on the Gem-A Foundation
     candidates banner in counselor.html. Creates the same kind of crm_leads row as
     h_expressGemAInterest, just sourced differently (GEMA_INVITE_SOURCE, lead_owner is the
     inviting counsellor rather than a round-robin assignment) — this single row is also
     exactly what makes the student stop appearing in h_getGemAFoundationCandidates (which
     already excludes anyone with a Gem-A Foundation lead) and start seeing the personalized
     nudge on their own portal (h_getGemAFoundationStatus), so no separate "invited" flag or
     table is needed — the lead row itself is the signal. */
  function h_inviteToGemAFoundation(p, cb) {
    var sid = String(p && p.studentId || '').trim();
    if (!sid) { cb(null, { status: 'error', reason: 'missing_student_id' }); return; }
    GET('crm_leads', 'student_id=eq.' + encodeURIComponent(sid) + '&course=eq.' + encodeURIComponent(GEMA_FOUNDATION_COURSE) + '&select=id&limit=1', function (eCheck, existing) {
      if (existing && existing.length) { cb(null, { status: 'ok', alreadyExists: true }); return; }
      var nameParts = String(p.studentName || '').trim().split(/\s+/);
      var row = {
        first_name: nameParts[0] || p.studentName || '', last_name: nameParts.slice(1).join(' '),
        mobile: p.mobile || '', email: p.email || '',
        course: GEMA_FOUNDATION_COURSE, centre: p.centre || '',
        lead_stage: 'Alumni / Upsell', lead_owner: p.counsellor || '',
        source: GEMA_INVITE_SOURCE, student_id: sid,
        notes: 'Invited to Gem-A Foundation from candidates banner by ' + (p.counsellor || '')
      };
      POST('crm_leads', '', row, function (eCreate) {
        cb(null, eCreate ? { status: 'error', reason: String(eCreate) } : { status: 'ok' });
      });
    });
  }

  /* getOverdueFeesCount — powers the counsellor portal's persistent "Fees" alert (badge +
     red banner). Originally only flagged installments already past their due date
     (fee_status === 'Overdue'), which missed the two other cases counsellors are asked to
     act on: a student with NO fee entered at all yet (Pending), and one who's paid part
     but not the rest (Partial, not yet overdue). Now returns counts for all three plus a
     capped student list so the banner can name names, not just show a number. */
  function h_getOverdueFeesCount(p, cb) {
    var centres = p.centres || '';
    var qs = '';
    if (centres) {
      var parts = centres.split(',').map(function(c) { return encodeURIComponent(c.trim()); }).join(',');
      qs = 'centre=in.(' + parts + ')';
    }
    var empty = { status: 'ok', overdueCount: 0, pendingCount: 0, partialCount: 0, attentionCount: 0, students: [] };
    GET('batches', qs ? qs + '&select=batch_code,centre,course' : 'select=batch_code,centre,course', function (e, batches) {
      if (e || !batches || !batches.length) { cb(null, empty); return; }

      GET('student_fees', qs, function (e2, rows) {
        if (e2 || !rows || !rows.length) { cb(null, empty); return; }

        var overdueCount = 0, pendingCount = 0, partialCount = 0;
        var students = [];
        rows.forEach(function (r) {
          var mapped = parseFeeRow(r, null, batches);
          var st = mapped.fee_status;
          if (st === 'Overdue') overdueCount++;
          else if (st === 'Pending') pendingCount++;
          else if (st === 'Partial') partialCount++;
          if (st === 'Overdue' || st === 'Pending' || st === 'Partial') {
            students.push({
              studentId: mapped.student_id, studentName: mapped.student_name,
              batchCode: mapped.batch_code, centre: mapped.centre,
              feeStatus: st, outstanding: mapped.outstanding
            });
          }
        });
        // Worst-first, then largest outstanding balance
        students.sort(function(a, b) {
          function rank(s) { return s === 'Overdue' ? 0 : (s === 'Partial' ? 1 : 2); }
          var rd = rank(a.feeStatus) - rank(b.feeStatus);
          return rd !== 0 ? rd : (Number(b.outstanding || 0) - Number(a.outstanding || 0));
        });
        cb(null, {
          status: 'ok',
          overdueCount: overdueCount,
          pendingCount: pendingCount,
          partialCount: partialCount,
          attentionCount: overdueCount + pendingCount + partialCount,
          students: students.slice(0, 25)
        });
      });
    });
  }

  /* getBatchEndingFeeAlerts — proactive "collect before the course ends" alert. Distinct from
     h_getOverdueFeesCount (which just lists every fee issue with no time pressure): this only
     surfaces students with a real outstanding balance whose BATCH end_date is close — within
     BATCH_END_ALERT_LOOKAHEAD_DAYS from now, or already ended within the trailing
     BATCH_END_ALERT_GRACE_DAYS — so a counsellor sees it while there's still a real chance to
     collect, and it doesn't just vanish the instant the course finishes if the balance is
     still unresolved. Deliberately does NOT depend on fee_status/installment due dates (the
     mechanism behind the "Total Overdue" undercount flagged 2026-07-27) — it only needs
     outstanding > 0 and the batch's own end_date, both always populated. Centre-scoped for
     non-admins, same convention as getOverdueFeesCount/getReferralNudges; Admin (centres='')
     sees every centre. */
  var BATCH_END_ALERT_LOOKAHEAD_DAYS = 30; // start warning this many days before end_date
  var BATCH_END_ALERT_GRACE_DAYS = 14;     // keep warning this many days after end_date too
  function h_getBatchEndingFeeAlerts(p, cb) {
    var centres = p.centres || '';
    var qs = '';
    if (centres) {
      var parts = centres.split(',').map(function(c) { return encodeURIComponent(c.trim()); }).join(',');
      qs = 'centre=in.(' + parts + ')';
    }
    var empty = { status: 'ok', count: 0, alerts: [] };
    GET('batches', (qs ? qs + '&' : '') + 'select=batch_code,centre,course,end_date', function (e, batches) {
      if (e || !batches || !batches.length) { cb(null, empty); return; }
      var todayMs = new Date(todayYMD()).getTime();
      var windowByBatch = {}; // batch_code -> days until end_date (negative if already ended)
      batches.forEach(function (b) {
        if (!b.end_date) return;
        var endMs = new Date(b.end_date).getTime();
        if (isNaN(endMs)) return;
        var daysUntilEnd = Math.round((endMs - todayMs) / 86400000);
        if (daysUntilEnd <= BATCH_END_ALERT_LOOKAHEAD_DAYS && daysUntilEnd >= -BATCH_END_ALERT_GRACE_DAYS) {
          windowByBatch[b.batch_code] = { daysUntilEnd: daysUntilEnd, centre: b.centre, course: b.course, endDate: b.end_date };
        }
      });
      if (!Object.keys(windowByBatch).length) { cb(null, empty); return; }

      GET('student_fees', qs, function (e2, rows) {
        if (e2 || !rows || !rows.length) { cb(null, empty); return; }
        var alerts = [];
        rows.forEach(function (r) {
          var w = windowByBatch[r.batch_code];
          if (!w) return; // this fee record's batch isn't in the ending-soon window
          var mapped = parseFeeRow(r, null, batches);
          if (Number(mapped.outstanding || 0) <= 0) return; // paid up (or overpaid) — nothing to chase
          alerts.push({
            studentId: mapped.student_id, studentName: mapped.student_name,
            batchCode: mapped.batch_code, centre: w.centre, course: w.course,
            endDate: w.endDate, daysUntilEnd: w.daysUntilEnd,
            outstanding: mapped.outstanding, feeStatus: mapped.fee_status,
            counsellor: mapped.entered_by || ''
          });
        });
        // Soonest/most-overdue end date first, then largest balance
        alerts.sort(function(a, b) {
          var dd = a.daysUntilEnd - b.daysUntilEnd;
          return dd !== 0 ? dd : (Number(b.outstanding || 0) - Number(a.outstanding || 0));
        });
        cb(null, { status: 'ok', count: alerts.length, alerts: alerts.slice(0, 100) });
      });
    });
  }

  /* getFeeRecords */
  // Shared client-facing shape for a fee record — used by both h_getFeeRecords (one batch)
  // and h_getAllFeeRecords (every batch, for the cross-batch Invoices tab). Kept in one place
  // so a field added/fixed here never has to be duplicated across two near-identical mappers.
  function feeRecordDTO(mapped) {
    return { id: mapped.id, studentId: mapped.student_id, studentName: mapped.student_name,
      batchCode: mapped.batch_code, centre: mapped.centre, course: mapped.course,
      courseFee: mapped.course_fee, gstAmount: mapped.gst_amount, netPayable: mapped.net_payable,
      discountPct: mapped.discount_pct, discountAmt: mapped.discount_amount, discountReason: mapped.discount_reason,
      tdsPct: mapped.tds_pct, tdsAmt: mapped.tds_amount, nInst: mapped.n_installments,
      inst1Amt: mapped.inst1_amount, inst1Due: toDMY(mapped.inst1_due), inst1Paid: mapped.inst1_paid,
      inst1PaidDate: toDMY(mapped.inst1_paid_date), inst1Mode: mapped.inst1_mode, inst1Ref: mapped.inst1_reference,
      inst2Amt: mapped.inst2_amount, inst2Due: toDMY(mapped.inst2_due), inst2Paid: mapped.inst2_paid,
      inst2PaidDate: toDMY(mapped.inst2_paid_date), inst2Mode: mapped.inst2_mode, inst2Ref: mapped.inst2_reference,
      inst3Amt: mapped.inst3_amount, inst3Due: toDMY(mapped.inst3_due), inst3Paid: mapped.inst3_paid,
      inst3PaidDate: toDMY(mapped.inst3_paid_date), inst3Mode: mapped.inst3_mode, inst3Ref: mapped.inst3_reference,
      collected: mapped.collected, outstanding: mapped.outstanding,
      // docType: 'pi' | 'invoice'. Absent on anything saved before 2026-09-17, which reads
      // as a tax invoice so existing records are untouched.
      docType: mapped.doc_type || 'invoice', docTypeManual: !!mapped.doc_type_manual,
      docTypeNote: mapped.doc_type_note || '',
      invoiceNumber: mapped.invoice_number, invoiceAmount: mapped.invoice_amount,
      invoiceDate: mapped.invoice_date, invoiceSharedComment: mapped.invoice_shared_comment,
      invoiceFileUrl: mapped.invoice_file_url,
      docComplete: !!(mapped.invoice_number && mapped.invoice_amount && mapped.invoice_date),
      feeStatus: mapped.fee_status, enteredBy: mapped.entered_by, month: mapped.month,
      // revenueMonth — the authoritative bucket used by syncStudentRevenue/revenue_monthly_achieved
      // (see fmtMonthKey / revenue_month comments elsewhere in this file). Exposed separately from
      // `month` (created_at-derived, used by the Invoices tab filter) so the counsellor-facing Fee
      // Record ledger can group by the SAME month the Revenue tab attributes the sale to — the
      // whole point of that ledger is letting a counsellor reconcile against Revenue, so grouping
      // by a different month field would just recreate the Bianca July mismatch inside this tab.
      revenueMonth: mapped.revenue_month };
  }

  function h_getFeeRecords(p, cb) {
    var students, batches;
    var n = 0;
    function finish() {
      if (++n < 2) return;
      // order=created_at.asc so that if a duplicate (student_id, batch_code) row ever exists
      // (see the atomic-upsert fix in h_saveFee below), the newest row — the one most likely
      // to hold the real payment data rather than a stale placeholder — is LAST in the array
      // and therefore wins the studentId-keyed merges the counselor.html callers do
      // (feeRecordsByStudent / recordMap: `records.forEach(r => map[studentId] = r)`).
      GET('student_fees', 'batch_code=eq.' + encodeURIComponent(p.batchCode) + '&order=created_at.asc', function (e, rows) {
        if (e) { cb(null, { records: [] }); return; }
        cb(null, { records: (rows || []).map(function (r) {
          return feeRecordDTO(parseFeeRow(r, students, batches));
        }) });
      });
    }
    resolveStudentsForBatch(p.batchCode, function (e, r) { students = r || []; finish(); });
    GET('batches', 'batch_code=eq.' + encodeURIComponent(p.batchCode), function (e, r) { batches = r || []; finish(); });
  }

  /* getAllFeeRecords — powers the cross-batch "Invoices" tab: every fee record across every
     batch and month in one flat list, instead of having to click through batches one at a
     time on the Fees tab. Scoped to the caller's allowed centres unless isAdmin (matches the
     same centres param convention used by getBatches/getStudents elsewhere in this file);
     an empty/omitted centres param means "no restriction" (Admin only — the frontend always
     sends its own allowedCentres for non-admins). */
  function h_getAllFeeRecords(p, cb) {
    var centresFilter = (p.centres && String(p.centres).trim())
      ? String(p.centres).split(',').map(function (c) { return c.trim(); }).filter(Boolean)
      : null;
    // A record also passes if the counsellor personally recorded it (student_fees.recorded_by),
    // even when its batch belongs to a different centre — e.g. Rohit's Mumbai student, or
    // Anuradha's "other centre contribution" sales. Without this, a counsellor's own
    // cross-centre business silently never appeared on their Invoices tab, since it was
    // filtered purely by whether the BATCH's centre was in their home centre list.
    var counsellorName = (p.counsellor && String(p.counsellor).trim()) || null;
    var students, batches;
    var n = 0;
    function finish() {
      if (++n < 2) return;
      var allowedBatchCodes = null;
      if (centresFilter) {
        allowedBatchCodes = {};
        batches.forEach(function (b) {
          if (centresFilter.indexOf(b.centre) !== -1) allowedBatchCodes[b.batch_code] = true;
        });
      }
      GET('student_fees', 'order=created_at.asc', function (e, rows) {
        if (e) { cb(null, { records: [] }); return; }
        var filtered = (!allowedBatchCodes && !counsellorName)
          ? (rows || [])
          : (rows || []).filter(function (r) {
              return (allowedBatchCodes && allowedBatchCodes[r.batch_code]) ||
                     (counsellorName && r.recorded_by === counsellorName);
            });
        cb(null, { records: filtered.map(function (r) {
          return feeRecordDTO(parseFeeRow(r, students, batches));
        }) });
      });
    }
    GET('students', 'select=student_id,name', function (e, r) { students = r || []; finish(); });
    GET('batches', 'select=batch_code,course,centre', function (e, r) { batches = r || []; finish(); });
  }

  /* updateInvoiceDetails — lightweight edit for JUST the invoice number/date/amount on an
     existing fee record. Built for the cross-batch Invoices tab, where a counsellor fills
     in a missing invoice without reopening the full Update Fee form (which recomputes
     course fee, installments, discount, etc. — none of which should be touched here).
     Only ever rewrites the invoice_* keys inside the receipt_no JSON blob; every other
     key already in that blob (installment amounts/paid status, discount, etc.) is read
     back untouched, and no other student_fees column is written at all. */
  function h_updateInvoiceDetails(p, cb) {
    var recordId = p.recordId;
    if (!recordId) { cb(null, { status: 'error', reason: 'missing_record_id' }); return; }
    GET('student_fees', 'id=eq.' + encodeURIComponent(recordId), function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'not_found' }); return; }
      var row = rows[0];
      var receiptNo = row.receipt_no || '';
      var meta = {};
      if (receiptNo && receiptNo.trim().indexOf('{') === 0) {
        try { meta = JSON.parse(receiptNo); } catch (ex) { meta = {}; }
      } else if (receiptNo) {
        // Legacy plain-text receipt reference (predates the JSON-meta format) —
        // preserve it as the payment reference instead of silently discarding it.
        meta.actual_receipt_no = receiptNo;
      }
      meta.invoice_number = p.invoiceNumber || '';
      meta.invoice_date = p.invoiceDate || '';
      /* Keep doc_type in step with the number. This modal has no PI/Invoice
         dropdown, so without this a record raised as a PI keeps doc_type:'pi'
         after the real tax-invoice number is typed in here, and goes on
         reporting as "awaiting full payment" in Revenue Billing for ever.
         Only an unambiguous number changes it — see BILLING.docTypeFromNumber. */
      var _byNum = BILLING.docTypeFromNumber(meta.invoice_number);
      if (_byNum && !meta.doc_type_manual && _byNum !== meta.doc_type) meta.doc_type = _byNum;
      if (p.invoiceAmount !== undefined && p.invoiceAmount !== null && p.invoiceAmount !== '') {
        meta.invoice_amount = Number(p.invoiceAmount);
      }

      // revenue_month must stay in lockstep with h_saveFee's rule — invoice date always
      // wins over payment date when one is set (per Sunil, confirmed 2026-07-23: business
      // must be counted against the invoice date, payment date is irrelevant to WHICH month
      // it lands in). This endpoint used to only touch the receipt_no JSON blob, so filling
      // in a missing/wrong invoice date from the Invoices tab's quick modal — the exact
      // workflow this endpoint exists for — visibly updated the invoice date everywhere it's
      // displayed while silently leaving revenue_month (and therefore every revenue total
      // and the Fee Record tab's month grouping) stuck on whatever it was computed from at
      // the original save, almost always the payment date since no invoice date existed
      // yet. A student paid in July, invoiced back-dated to June via this modal, kept
      // counting as July revenue with no visible sign anything was wrong. Recomputing
      // revenue_month here the same way h_saveFee does, and re-syncing both the old and new
      // (counsellor, centre, month) buckets, closes that gap.
      var previousRevenueMonth = row.revenue_month || '';
      var latestPaidDate = '';
      for (var i = 1; i <= 3; i++) {
        if (meta['inst' + i + '_paid'] === 'Y' && meta['inst' + i + '_paid_date']) {
          latestPaidDate = meta['inst' + i + '_paid_date'];
        }
      }
      var revenueMonth = (meta.invoice_date ? toYMD(meta.invoice_date) : (latestPaidDate || todayYMD())).slice(0, 7);

      var patchBody = { receipt_no: JSON.stringify(meta) };
      if (revenueMonth !== previousRevenueMonth) patchBody.revenue_month = revenueMonth;

      PATCH('student_fees', 'id=eq.' + encodeURIComponent(recordId), patchBody, function (e2) {
        if (e2) { cb(null, { status: 'error', reason: String(e2) }); return; }
        if (revenueMonth !== previousRevenueMonth) {
          syncStudentRevenue(row.recorded_by, row.centre, revenueMonth, '2026-27');
          if (previousRevenueMonth) syncStudentRevenue(row.recorded_by, row.centre, previousRevenueMonth, '2026-27');
        }
        cb(null, { status: 'ok' });
      });
    });
  }

  /* h_getRevenueMonthMismatches — diagnostic for the revenue-month-stuck-on-payment-date
     bug fixed in h_updateInvoiceDetails above. Finds every EXISTING fee record whose
     invoice date's month doesn't match its stored revenue_month — i.e. records from before
     that fix, where an invoice date was filled in or corrected through the Invoices tab's
     quick "fill in a missing invoice" modal, but revenue_month never got recomputed to
     match it (so it's still silently bucketed by whatever the payment date was at the
     time). Read-only: flags candidates for a human to review, never changes anything
     itself — see h_fixRevenueMonthMismatch for the one-row-at-a-time fix action.

     Two callers: Admin sees every mismatch across every counsellor (isAdmin=true, no
     counsellor filter). A counsellor's own dashboard notification passes their own name
     instead — self-service scope, same as every other counsellor-facing endpoint in this
     file, never someone else's records. */
  function h_getRevenueMonthMismatches(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var counsellor = (p && p.counsellor && String(p.counsellor).trim()) || '';
    if (!isAdm && !counsellor) { cb(null, { status: 'error', message: 'Admin only, or pass counsellor.' }); return; }
    var students, batches;
    var n = 0;
    function finish() {
      if (++n < 2) return;
      var qs = 'order=created_at.asc' + (isAdm ? '' : '&recorded_by=eq.' + encodeURIComponent(counsellor));
      GET('student_fees', qs, function (e, rows) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        var mismatches = [];
        (rows || []).forEach(function (r) {
          var mapped = parseFeeRow(r, students, batches);
          if (!mapped.invoice_date) return; // nothing to compare a revenue_month against
          var expectedMonth = String(mapped.invoice_date).slice(0, 7);
          var actualMonth = mapped.revenue_month || '';
          if (expectedMonth && actualMonth && expectedMonth !== actualMonth) {
            mismatches.push({
              id: mapped.id, studentId: mapped.student_id, studentName: mapped.student_name,
              batchCode: mapped.batch_code, centre: mapped.centre, counsellor: mapped.entered_by,
              invoiceNumber: mapped.invoice_number, invoiceDate: mapped.invoice_date,
              courseFee: mapped.course_fee,
              currentRevenueMonth: actualMonth, expectedRevenueMonth: expectedMonth
            });
          }
        });
        cb(null, { status: 'ok', count: mismatches.length, mismatches: mismatches });
      });
    }
    GET('students', 'select=student_id,name', function (e, r) { students = r || []; finish(); });
    GET('batches', 'select=batch_code,course,centre', function (e, r) { batches = r || []; finish(); });
  }

  /* h_getMissingInvoiceDates — counsellor-facing nudge (see loadMissingInvoiceDateNotification
     in counselor.html): lists this counsellor's own fee records that have no invoice date at
     all, by student name, so they can add one. Not the same check as
     h_getRevenueMonthMismatches above (that one needs an invoice date to already exist, to
     compare it against revenue_month) — this one is for records missing an invoice date
     entirely, which currently fall back to payment date for revenue_month. Same
     self-service scope as every other counsellor-facing endpoint: a counsellor only ever
     sees their own records; only Admin can see everyone's. */
  function h_getMissingInvoiceDates(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var counsellor = (p && p.counsellor && String(p.counsellor).trim()) || '';
    if (!isAdm && !counsellor) { cb(null, { status: 'error', message: 'Admin only, or pass counsellor.' }); return; }
    var students, batches;
    var n = 0;
    function finish() {
      if (++n < 2) return;
      var qs = 'order=created_at.desc' + (isAdm ? '' : '&recorded_by=eq.' + encodeURIComponent(counsellor));
      GET('student_fees', qs, function (e, rows) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        var missing = [];
        (rows || []).forEach(function (r) {
          var mapped = parseFeeRow(r, students, batches);
          if (mapped.invoice_date) return; // has one — not this list's concern
          missing.push({
            id: mapped.id, studentId: mapped.student_id, studentName: mapped.student_name,
            batchCode: mapped.batch_code, centre: mapped.centre, counsellor: mapped.entered_by,
            courseFee: mapped.course_fee, paymentDate: r.payment_date, revenueMonth: mapped.revenue_month
          });
        });
        cb(null, { status: 'ok', count: missing.length, missing: missing });
      });
    }
    GET('students', 'select=student_id,name', function (e, r) { students = r || []; finish(); });
    GET('batches', 'select=batch_code,course,centre', function (e, r) { batches = r || []; finish(); });
  }

  /* h_fixRevenueMonthMismatch — admin action: applies exactly ONE flagged mismatch from
     h_getRevenueMonthMismatches, moving revenue_month to match the record's invoice date
     and re-syncing both the old and new (counsellor, centre, month) revenue_monthly_achieved
     buckets — same pattern h_saveFee/h_updateInvoiceDetails already use. Deliberately one
     row at a time: this is a human reviewing and applying a flagged correction, not a bulk
     auto-fix (the record's course fee/discount could also be wrong for reasons unrelated to
     this bug, worth a look before blindly moving the month). */
  function h_fixRevenueMonthMismatch(p, cb) {
    if (!p || !(p.isAdmin === true || p.isAdmin === 'true')) { cb(null, { status: 'error', message: 'Admin only.' }); return; }
    var recordId = p.recordId;
    if (!recordId) { cb(null, { status: 'error', reason: 'missing_record_id' }); return; }
    GET('student_fees', 'id=eq.' + encodeURIComponent(recordId), function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'not_found' }); return; }
      var row = rows[0];
      var receiptNo = row.receipt_no || '';
      var meta = {};
      if (receiptNo && receiptNo.trim().indexOf('{') === 0) {
        try { meta = JSON.parse(receiptNo); } catch (ex) { meta = {}; }
      }
      if (!meta.invoice_date) { cb(null, { status: 'error', reason: 'no_invoice_date' }); return; }
      var previousRevenueMonth = row.revenue_month || '';
      var revenueMonth = toYMD(meta.invoice_date).slice(0, 7);
      if (revenueMonth === previousRevenueMonth) { cb(null, { status: 'ok', unchanged: true }); return; }
      PATCH('student_fees', 'id=eq.' + encodeURIComponent(recordId), { revenue_month: revenueMonth }, function (e2) {
        if (e2) { cb(null, { status: 'error', reason: String(e2) }); return; }
        syncStudentRevenue(row.recorded_by, row.centre, revenueMonth, '2026-27');
        if (previousRevenueMonth) syncStudentRevenue(row.recorded_by, row.centre, previousRevenueMonth, '2026-27');
        cb(null, { status: 'ok', newRevenueMonth: revenueMonth });
      });
    });
  }

  /* ══════════════════════════════════════════════════════════════
     OPERATIONAL INVOICES & RECEIPTS — day-to-day spend log (inventory, manuals, other),
     with the receipt/invoice file attached. Standalone from inv_requests (which tracks
     item quantities, not money/documents) and from student fee records entirely.
     Currently gated to Anuradha & Bianca on the frontend (canLogOperationalInvoices()) —
     the backend itself doesn't restrict who can call this, same trust model as the rest
     of this app's counsellor-facing actions.
     ══════════════════════════════════════════════════════════════ */
  function h_saveOperationalInvoice(p, cb) {
    if (!p.entryDate || !p.centre || !p.enteredBy) {
      cb(null, { status: 'error', reason: 'Date, centre, and entered-by are required.' });
      return;
    }
    var row = {
      entry_date: p.entryDate,
      category: p.category || 'Other',
      vendor: p.vendor || '',
      description: p.description || '',
      amount: Number(p.amount) || 0,
      invoice_number: p.invoiceNumber || '',
      centre: p.centre,
      entered_by: p.enteredBy,
      file_url: p.fileUrl || '',
      item_name: p.itemName || '',
      quantity: (p.quantity !== undefined && p.quantity !== '') ? Number(p.quantity) : null,
      updated_at: nowISO()
    };
    if (p.id) {
      PATCH('operational_invoices', 'id=eq.' + encodeURIComponent(p.id), row, function (e, r) {
        if (e) { cb(null, { status: 'error', reason: 'Could not update.' }); return; }
        cb(null, { status: 'ok', record: (r || [])[0] });
      });
    } else {
      POST('operational_invoices', '', row, function (e, r) {
        if (e) { cb(null, { status: 'error', reason: 'Could not save.' }); return; }
        cb(null, { status: 'ok', record: (r || [])[0] });
      });
    }
  }

  function h_getOperationalInvoices(p, cb) {
    // enteredBy filter: pass a name to see just that person's entries (the counsellor tab
    // does this); omit it (admin view) to see everyone's.
    var qs = 'order=entry_date.desc,created_at.desc&limit=1000';
    if (p.enteredBy) qs += '&entered_by=eq.' + encodeURIComponent(p.enteredBy);
    GET('operational_invoices', qs, function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: 'Could not load.' }); return; }
      var records = (rows || []).map(function (r) {
        return {
          id: r.id, entryDate: r.entry_date, category: r.category, vendor: r.vendor,
          description: r.description, amount: Number(r.amount) || 0,
          invoiceNumber: r.invoice_number, centre: r.centre, enteredBy: r.entered_by,
          fileUrl: r.file_url, itemName: r.item_name, quantity: r.quantity != null ? Number(r.quantity) : null,
          createdAt: r.created_at
        };
      });
      cb(null, { status: 'ok', records: records });
    });
  }

  function h_deleteOperationalInvoice(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id.' }); return; }
    // Only the person who entered it (or an admin) can delete it — checked by requiring
    // enteredBy to match before the delete fires, same spirit as other self-service
    // corrections in this app.
    GET('operational_invoices', 'id=eq.' + encodeURIComponent(p.id) + '&select=entered_by', function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Not found.' }); return; }
      if (p.isAdmin !== 'true' && rows[0].entered_by !== p.enteredBy) {
        cb(null, { status: 'error', reason: 'You can only delete your own entries.' });
        return;
      }
      DEL('operational_invoices', 'id=eq.' + encodeURIComponent(p.id), function (e2) {
        if (e2) { cb(null, { status: 'error', reason: 'Could not delete.' }); return; }
        cb(null, { status: 'ok' });
      });
    });
  }

  /* Is this invoice number a half-built stub rather than a real one?

     The fee form pre-fills the centre's prefix ("MUM-PI-", "BO2/26/INV/") the moment the
     form opens, so a payload captured before Accounts had actually raised the invoice
     carries the prefix and nothing else. A real number always ends in digits after the
     last separator. Treating a stub as real is what let a stale payload overwrite a
     genuine invoice number. */
  function feeInvoiceIsStub(num) {
    var s = String(num == null ? '' : num).trim();
    if (!s) return true;
    var tail = s.split(/[^A-Za-z0-9]+/).pop() || '';
    return !/\d/.test(tail);
  }

  /* Fields on a fee record that belong to the record, not to whoever is saving it right
     now. A save path that does not manage a field must never blank it.

     Added for admission_source (the Enroll flow doesn't resend it) and doc_type (so a
     replay doesn't reset a PI to a tax invoice). Extended 2026-10-29 per Sunil, after
     Manya Kumari's MUM-JEW-SEP26 record came back with invoice_number "MUM-PI-" and an
     empty invoice_date: the approved-discount banner's "Save as entered" replays the
     payload stashed when the discount was first requested, and at that moment the invoice
     had not been raised yet. The counsellor later saved the real number and date; clicking
     the banner then replayed the old payload straight over them.

     Invoice fields carry forward when the incoming save either does not mention them at
     all, or offers only a prefix stub. An explicitly typed, real invoice number always
     wins, so a genuine correction still goes through.

     Returns true when meta was changed and the caller should re-stringify it. */
  function carryForwardFeeMeta(meta, prevRaw, p) {
    if (!prevRaw) return false;
    var prev;
    try { prev = JSON.parse(prevRaw); } catch (ex) { return false; }
    if (!prev) return false;
    var changed = false;

    if (!p.admissionSource && prev.admission_source) {
      meta.admission_source = prev.admission_source;
      meta.admission_source_detail = prev.admission_source_detail || '';
      changed = true;
    }

    /* The invoice set moves together: if we keep the previous number, we keep the date,
       amount, shared-invoice note and file raised against it. Splitting them would pair a
       real number with a blank date, which is how this surfaced.

       invoiceFromStash marks a replay of a payload captured earlier (the approved-discount
       banner's "Save as entered"). Its invoice number is a snapshot from before the
       approval, so it fills a gap but never outranks what is on the record now — otherwise
       replaying an old payload silently undoes a later invoice correction. A number typed
       in the fee form carries no such flag and always wins. */
    var fromStash = (p.invoiceFromStash === true || p.invoiceFromStash === 'true');
    var incomingReal = (p.invoiceNumber !== undefined) && !feeInvoiceIsStub(p.invoiceNumber) && !fromStash;
    if (!incomingReal && !feeInvoiceIsStub(prev.invoice_number)) {
      meta.invoice_number = prev.invoice_number;
      if (!p.invoiceDate && prev.invoice_date) meta.invoice_date = prev.invoice_date;
      if ((p.invoiceAmount === undefined || p.invoiceAmount === null || p.invoiceAmount === '') &&
          Number(prev.invoice_amount)) meta.invoice_amount = Number(prev.invoice_amount);
      if (!p.invoiceSharedComment && prev.invoice_shared_comment) meta.invoice_shared_comment = prev.invoice_shared_comment;
      if (!p.invoiceFileUrl && prev.invoice_file_url) meta.invoice_file_url = prev.invoice_file_url;
      changed = true;
    }

    if (p.docType === undefined && prev.doc_type) {
      meta.doc_type = prev.doc_type;
      meta.doc_type_manual = !!prev.doc_type_manual;
      meta.doc_type_note = prev.doc_type_note || '';
      // ...unless the number now unambiguously says otherwise. Carrying a stale 'pi'
      // forward over a freshly typed tax-invoice number is what left records stuck on PI
      // after Accounts had invoiced them.
      var bn = BILLING.docTypeFromNumber(meta.invoice_number);
      if (bn && !meta.doc_type_manual && bn !== meta.doc_type) meta.doc_type = bn;
      changed = true;
    }
    return changed;
  }

  /* saveFeeRecord */
  // Renamed from h_saveFee 2026-08-07 — this is now the inner implementation, called by
  // the new h_saveFee wrapper below AFTER discount-approval validation passes.
  function h_saveFeeInner(p, cb) {
    var n   = Number(p.nInst || 1);
    var cf  = Number(p.courseFee || 0);
    var dp  = Number(p.discountPct || 0);
    // Always derive the rupee discount from courseFee x discountPct here, ignoring any
    // client-supplied discountAmt whenever a discountPct was sent. The Fee tab's own preview
    // (feeCalc()) used to compute discountAmt off the GST-inclusive gross (cf*1.18) while the
    // Enroll New Student flow only ever sent a percentage, which this backend turned into a
    // pre-tax rupee amount — the two flows silently disagreed on what "5% off" meant in
    // rupees for the exact same course fee. Deriving da server-side from dp+cf every time
    // makes both flows agree, and is also now the basis feeCalc() itself uses (see there).
    var da  = (p.discountPct !== undefined && p.discountPct !== null && p.discountPct !== '')
      ? Math.round(cf * dp / 100)
      : Number(p.discountAmt || 0);
    // Discount is applied to the course fee BEFORE GST. Computing GST on the full
    // pre-discount fee and only then subtracting a GST-free discount effectively charged
    // 18% GST on the discount itself (cf*1.18 - da  !=  (cf-da)*1.18) — a real bug, confirmed
    // live: a 5% discount on Rs.1,65,900 was inflating net payable by ~Rs.1,493.
    var netCf = cf - da;
    var gst = Math.round(netCf * 0.18);   // GST on the discounted course fee, course fee ONLY
    // Registration fee is a component ALREADY INCLUDED within the quoted course fee for
    // every course — never an amount charged on top of it (confirmed policy). It is still
    // tracked below (registration_effective_amount) so receipts/installment planning can
    // show how much of net_payable is the registration portion, but it must NOT be added
    // into net_payable — doing so was silently inflating every fee record that carried a
    // nonzero registration fee, most visibly on the Enroll New Student flow.
    var rf  = Number(p.regFee || 0);   // registration fee, base amount — informational only
    var regGstApplied = p.regGstApplied === 'Yes';
    var rg  = regGstApplied ? Math.round(rf * 0.18) : 0;
    var regComputed = rf + rg;         // registration fee, +GST if applicable (display only)
    var regCustom = (p.regCustomAmount !== undefined && p.regCustomAmount !== null && p.regCustomAmount !== '')
      ? Number(p.regCustomAmount) : null;
    var regEffective = (regCustom !== null && !isNaN(regCustom)) ? regCustom : regComputed;
    // TDS removed (matches Fees tab, commit 1133ffe, and the Enroll New Student flow which was
    // the last caller still sending tdsPct). Invoices are raised on the full amount; any TDS a
    // corporate payer withholds is reconciled separately outside this system and must never
    // silently shrink net_payable/collected/outstanding here. tds_pct/tds_amount are kept at 0
    // in the stored record so older code reading those fields still gets a defined value.
    var tp  = 0;
    var ta  = 0;
    var net = Math.round(netCf + gst - ta);   // registration fee intentionally excluded — see above
    var today = todayYMD();
    var inst = [1, 2, 3].map(function (i) {
      return { amt: Number(p['inst' + i + 'Amt'] || 0), due: toYMD(p['inst' + i + 'Due']),
        paid: p['inst' + i + 'Paid'] === 'Y', paidDate: toYMD(p['inst' + i + 'PaidDate']),
        mode: p['inst' + i + 'Mode'] || '', ref: p['inst' + i + 'Ref'] || '' };
    });
    // Down Payment (rf) is collected upfront, separate from the numbered installments, and
    // counts toward "collected" immediately — matching what the Fees tab now shows the
    // counsellor the moment they type it in. Leaving it out here (as the old
    // registration-fee-is-informational-only behavior did) would make the stored record
    // silently disagree with what's on screen — the same class of mismatch this whole
    // portal's revenue reconciliation work has been about closing.
    var collected   = rf + inst.slice(0, n).reduce(function (s, x) { return s + (x.paid ? x.amt : 0); }, 0);
    var outstanding = net - collected;
    
    var meta = {
      registration_fee: rf,
      registration_gst_applied: regGstApplied,
      registration_gst: rg,
      registration_custom_amount: regCustom,
      registration_effective_amount: regEffective,
      comment: p.comment || '',
      discount_pct: dp,
      discount_amount: da,
      discount_reason: p.discountReason || '',
      tds_pct: tp,
      tds_amount: ta,
      net_payable: net,
      n_installments: n,
      invoice_number: p.invoiceNumber || '',
      /* PI vs TAX INVOICE — 2026-09-17, per instruction: accounts now raise a Proforma
         Invoice unless the full payment has been received, and only then a tax invoice.
         doc_type is 'pi' or 'invoice'; anything saved before today has no doc_type at all
         and is read as 'invoice', so existing records are untouched.
         doc_type_manual records that the counsellor overrode what the payment state implied
         (e.g. a corporate PO, or a cheque banked but not cleared) together with their
         reason, so accounts see a decision rather than a mistake. */
      doc_type: (String(p.docType || '').toLowerCase() === 'pi') ? 'pi' : 'invoice',
      doc_type_manual: p.docTypeManual === true || p.docTypeManual === 'true',
      doc_type_note: p.docTypeNote || '',
      invoice_amount: (p.invoiceAmount !== undefined && p.invoiceAmount !== null && p.invoiceAmount !== '')
        ? Number(p.invoiceAmount) : net,
      // invoice_date — stored here, and now ALSO the primary input to revenue_month below
      // when present (see revenue_month on dbRow for the current rule and why it changed).
      invoice_date: p.invoiceDate || '',
      // Free-text explanation for when one invoice legitimately covers multiple students
      // (e.g. a parent or company paying for 2-3 students on one invoice) — surfaced by the
      // duplicate-invoice-number flag below rather than required up front.
      invoice_shared_comment: p.invoiceSharedComment || '',
      invoice_file_url: p.invoiceFileUrl || '',
      // Source of Admission — captured once at enrollment time (Enroll New Student flow).
      // Later fee-record saves (installments, invoice corrections, etc.) don't resend it;
      // see the "carry forward" merge below both save paths, which preserves whatever was
      // already on the record instead of blanking it out.
      admission_source: p.admissionSource || '',
      admission_source_detail: p.admissionSourceDetail || ''
    };
    
    for (var i = 1; i <= 3; i++) {
      meta['inst' + i + '_amount'] = inst[i-1].amt;
      meta['inst' + i + '_due'] = inst[i-1].due;
      meta['inst' + i + '_paid'] = inst[i-1].paid ? 'Y' : 'N';
      meta['inst' + i + '_paid_date'] = inst[i-1].paidDate;
      meta['inst' + i + '_mode'] = inst[i-1].mode;
      meta['inst' + i + '_reference'] = inst[i-1].ref;
    }
    
    var latestRef = '';
    var latestMode = '';
    var latestDate = '';
    for (var j = 0; j < n; j++) {
      if (inst[j].paid) {
        if (inst[j].ref) latestRef = inst[j].ref;
        if (inst[j].mode) latestMode = inst[j].mode;
        if (inst[j].paidDate) latestDate = inst[j].paidDate;
      }
    }
    meta.actual_receipt_no = latestRef;

    // revenue_month — the authoritative bucket for AUTO revenue, replacing created_at.
    // Invoice date now takes priority when one is entered: it's a deliberate, counsellor-
    // entered statement of which month a sale belongs to, and was previously EXCLUDED from
    // this decision on purpose (see invoice_date comment above) on the theory that invoices
    // are often raised after the money is collected, so using it could push revenue later
    // than when it actually landed. [Reversed 2026-07-14 per Sunil: in practice the more
    // common failure was the opposite — a correctly-set invoice date getting silently
    // overridden by a mistyped/wrong-month installment paid-date, moving real revenue into
    // the wrong month with no way for the counsellor to see it happened.] Falls back to the
    // prior rule — first installment/full payment date, else latest paid date, else today —
    // whenever no invoice date is on the record, so months without one behave exactly as before.
    var revenueMonth = (p.invoiceDate ? toYMD(p.invoiceDate)
      : ((inst[0].paid && inst[0].paidDate) ? inst[0].paidDate : (latestDate || today))).slice(0, 7);

    var dbRow = {
      student_id: String(p.studentId),
      batch_code: p.batchCode,
      centre: p.centre,
      amount: collected,
      payment_date: latestDate || today,
      payment_mode: latestMode || 'Installment',
      receipt_no: JSON.stringify(meta),
      course_fee: cf,
      gst_amount: gst,
      recorded_by: p.enteredBy || 'Counselor',
      revenue_month: revenueMonth
    };

    // Duplicate invoice number check — informational, never blocks the save. Legitimate
    // when one invoice covers 2-3 students on a single parent/company payment; the UI
    // surfaces this via invoice_shared_comment rather than treating it as an error.
    function checkDuplicateInvoice(next) {
      var invNum = (p.invoiceNumber || '').trim();
      if (!invNum) { next(null); return; }
      GET('student_fees', 'receipt_no=ilike.*' + encodeURIComponent('"invoice_number":"' + invNum + '"') + '*&student_id=neq.' + encodeURIComponent(p.studentId), function (e3, dupRows) {
        next((dupRows || []).length > 0 ? dupRows.map(function (d) { return d.student_id; }) : null);
      });
    }

    // Batch move (existingRecordId set — see showFeeBatchMovePicker in counselor.html): the
    // normal lookup just below is keyed on (student_id, batch_code), so if batch_code has
    // actually changed it would find nothing under the NEW batch and upsert a brand new row
    // — leaving the OLD row (and its real invoice number, payment history) behind untouched.
    // Exactly how Koulika Mandal ended up counted twice, 2026-07-31: KOL/26/INV/08638
    // existed as two separate rows, one per batch, doubling her contribution to that
    // month's achieved revenue. Handled here as an explicit UPDATE-by-id instead, before
    // the normal lookup ever runs, so the same real record just gets a new batch_code —
    // invoice number and payment history carry over unchanged.
    if (p.existingRecordId) {
      GET('student_fees', 'id=eq.' + encodeURIComponent(p.existingRecordId) + '&select=id,batch_code,centre,recorded_by,revenue_month,receipt_no', function (errLookup, existingRows) {
        var existingRow = (existingRows && existingRows[0]) || null;
        if (errLookup || !existingRow || existingRow.batch_code === dbRow.batch_code) {
          // No real move (existingRecordId missing/stale, or target batch is unchanged) —
          // fall through to the normal upsert-by-(student_id,batch_code) flow below.
          proceedNormalSave();
          return;
        }
        if (carryForwardFeeMeta(meta, existingRow.receipt_no, p)) {
          dbRow.receipt_no = JSON.stringify(meta);
        }
        PATCH('student_fees', 'id=eq.' + encodeURIComponent(p.existingRecordId), dbRow, function (errPatch) {
          if (errPatch) { cb(null, { status: 'error', reason: String(errPatch) }); return; }
          syncStudentRevenue(dbRow.recorded_by, dbRow.centre, revenueMonth, '2026-27');
          // Old bucket only needs a separate resync if the move actually changed which
          // (counsellor, centre, month) it counts toward — same batch's centre and an
          // invoice-date-derived revenue_month usually means this is a no-op, correctly.
          if (existingRow.centre !== dbRow.centre || existingRow.revenue_month !== revenueMonth || existingRow.recorded_by !== dbRow.recorded_by) {
            syncStudentRevenue(existingRow.recorded_by || dbRow.recorded_by, existingRow.centre || dbRow.centre, existingRow.revenue_month || revenueMonth, '2026-27');
          }
          checkDuplicateInvoice(function (dupWith) {
            cb(null, dupWith ? { status: 'ok', duplicateInvoice: true, duplicateWith: dupWith, batchMoved: true } : { status: 'ok', batchMoved: true });
          });
        });
      });
      return;
    }
    proceedNormalSave();

    function proceedNormalSave() {
    // order=created_at.desc — when duplicate rows exist for this (student_id, batch_code)
    // (the exact condition the unique constraint + upsert below is meant to prevent going
    // forward), always treat the newest one as canonical for the ownership/reassignment logic.
    GET('student_fees', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&batch_code=eq.' + encodeURIComponent(p.batchCode) + '&order=created_at.desc,id.desc', function(err, rows) {
      if (err) { cb(null, { status: 'error', reason: String(err) }); return; }
      var existing = (rows && rows.length) ? rows[0] : null;
      var previousRevenueMonth = existing ? (existing.revenue_month || '') : '';
      var previousCentre = existing ? existing.centre : null;
      var previousRecordedBy = existing ? existing.recorded_by : null;
      if (existing && carryForwardFeeMeta(meta, existing.receipt_no, p)) {
        dbRow.receipt_no = JSON.stringify(meta);
      }
      // Revenue-credit ownership must never move just because someone other than the
      // current owner saved a correction (invoice number, discount, etc.) — that's the
      // whole bug this exists to close. It's ALLOWED to move, by any counsellor (not just
      // Admin — a wrong credit shouldn't need to wait on Admin to fix), but only via the
      // explicit "Wrong credit? Change counsellor" action (ownerReassigned=true), never as
      // a side effect of an unrelated save. Every reassignment is written to
      // revenue_audit_log below so it's always visible who moved what, from whom, to whom.
      var reassignRequested = (p.ownerReassigned === true || p.ownerReassigned === 'true');
      var isReassignment = !!(previousRecordedBy && dbRow.recorded_by !== previousRecordedBy);
      if (isReassignment && !reassignRequested) {
        dbRow.recorded_by = previousRecordedBy;
        isReassignment = false;
      }
      // Atomic upsert keyed on the (student_id, batch_code) unique constraint (see
      // migration_student_fees_unique.sql), replacing the old GET-then-PATCH-or-POST branch.
      // That branch was NOT atomic: two near-simultaneous saves (e.g. a double-click, or a
      // retry after a slow response) could both run this GET, both see "no existing row", and
      // both POST — leaving two rows for the same student+batch with no defined order between
      // them. Whichever row a later read happened to return first would decide what the
      // counsellor saw, which is exactly how a saved partial payment could appear to "revert"
      // to a blank/zero record. POST already sends resolution=merge-duplicates (see the POST
      // helper above); with the unique constraint in place this makes the write a true upsert.
      POST('student_fees', 'on_conflict=student_id,batch_code', dbRow, function (e) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        syncStudentRevenue(dbRow.recorded_by, dbRow.centre, revenueMonth, '2026-27');
        // Re-sync the OLD (counsellor, centre, month) bucket whenever this save moved the
        // record off of it — either because the revenue month changed (e.g. correcting a
        // wrong payment date) or because a reassignment changed the owner. Skipping this
        // for an owner change (as the code used to) left the previous counsellor's cached
        // total stale — still counting a record that had just been reassigned away from
        // them — which is exactly how the same sale ends up looking double-counted until
        // something unrelated happens to re-touch their bucket.
        if (previousRevenueMonth && (previousRevenueMonth !== revenueMonth || isReassignment)) {
          syncStudentRevenue(previousRecordedBy || dbRow.recorded_by, previousCentre || dbRow.centre, previousRevenueMonth, '2026-27');
        }
        if (isReassignment) {
          POST('revenue_audit_log', '', [{
            changed_at: new Date().toISOString(),
            changed_by: p.requestedBy || 'Counselor',
            action: 'reassign_fee_credit',
            month: revenueMonth,
            period: '2026-27',
            counsellor: dbRow.recorded_by,
            business_centre: dbRow.centre,
            business_type: 'Centre Revenue',
            new_fee: dbRow.course_fee,
            new_fee_gst: dbRow.gst_amount,
            new_student_count: 1,
            new_notes: 'Reassigned student ' + p.studentId + ' (' + (p.studentName || '') + ') from ' + previousRecordedBy + ' to ' + dbRow.recorded_by
          }], function() {}); // fire-and-forget — never block the save on the audit write
        }
        checkDuplicateInvoice(function (dupWith) {
          cb(null, dupWith ? { status: 'ok', duplicateInvoice: true, duplicateWith: dupWith } : { status: 'ok' });
        });
      });
    });
    } // end proceedNormalSave
  }

  /* h_saveFee — DISCOUNT APPROVAL hard gate (2026-08-07, per instruction: "counselor
     request for discount approval... comes in admin portal for approval... post that the
     counselor can give the discount" — confirmed with Sunil: ALL nonzero discounts need
     approval, hard-blocked at save time, not just guided).

     Sits in front of h_saveFeeInner (the actual save, completely unchanged — see the
     rename comment there) rather than being woven into it, specifically to keep this
     high-stakes validation isolated and easy to verify on its own, without touching the
     246-line save implementation it's guarding.

     The core question this answers before allowing a save through: is a NEW discount
     decision being made here, or is this record simply being re-saved (a different field
     edited — invoice number, installment, etc.) with a discount that was ALREADY there
     before this approval system existed? Only the former needs a fresh approval — fetches
     whatever's currently saved for this exact record (by existingRecordId if given, else
     by student_id+batch_code, matching h_saveFeeInner's own lookup key) and compares its
     discount_pct to the incoming one. Unchanged → proceeds untouched. New or changed (and
     nonzero) → requires a matching approved+unused discount_requests row for this exact
     (student, batch, discount_pct), which gets marked used=true only after the save
     itself actually succeeds — never before, so a failed save doesn't burn a real
     approval for nothing. */
  function h_saveFee(p, cb) {
    var dp = Number(p.discountPct || 0);
    if (!dp) { h_saveFeeInner(p, cb); return; } // 0% needs no approval — nothing being discounted

    var lookupQs = p.existingRecordId
      ? 'id=eq.' + encodeURIComponent(p.existingRecordId) + '&select=receipt_no'
      : 'student_id=eq.' + encodeURIComponent(p.studentId) + '&batch_code=eq.' + encodeURIComponent(p.batchCode) + '&select=receipt_no&order=created_at.desc,id.desc&limit=1';
    GET('student_fees', lookupQs, function (eLookup, existingRows) {
      var existingDiscPct = null;
      if (!eLookup && existingRows && existingRows[0] && existingRows[0].receipt_no) {
        try { existingDiscPct = Number(JSON.parse(existingRows[0].receipt_no).discount_pct); } catch (ex) {}
      }
      /* Same discount that's already on this record — not a new decision, so no fresh
         approval is REQUIRED. Lets a counsellor fix an invoice number or mark an
         installment paid without being blocked by a discount someone already approved
         before this system existed, or that was already spent on this exact save earlier.

         2026-10-15: this used to return immediately, which also skipped the redemption
         block below — so if the discount was on the record but its approval had never
         been marked used, no amount of re-saving would ever retire it and the
         counsellor's green "please enter the revenue" banner was stuck for good. Now it
         falls through: a matching approval still gets spent, and only the hard block is
         waived (see withApproval). */
      var alreadyOnRecord = (existingDiscPct !== null && Math.abs(existingDiscPct - dp) < 0.01);
      /* Redemption matching — WIDENED 2026-09-17.

         It used to require an exact student_id + batch_code + pct hit. But the standalone
         Discount Approval Request form has the counsellor TYPE the student ID and the batch
         code by hand, so a real, admin-approved discount became unredeemable whenever either
         was off by anything at all. Live, 3 of the 4 open approvals were stuck this way:
           - "MUM- DG & CG-SEP26" — a describing label, not a batch code that exists
           - a sibling batch (request on JAI-DG-SEP26, student sits in JAI-COL-SEP26)
           - a mistyped student ID (7123 typed for Sneha Mehta, who is 7517)
         The counsellor saw "needs admin approval" on a discount the HOD had already approved,
         with no way to tell why.

         Now: gather every approved + unused request for this student — by student_id, and by
         student_name as a fallback for a mistyped ID — keep the ones whose discount_pct
         matches what is being saved, and PREFER the one whose batch code matches once
         punctuation and spacing are normalised away. The pct must still match exactly and the
         row is still marked used=true only after a successful save, so a widened match can
         never be redeemed twice or for a different discount than the one approved. */
      var normBatch = function (s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
      /* ONE APPROVAL COVERS ALL OF THAT STUDENT'S BATCHES — 2026-09-17, per instruction
         ("if the student is a GG student with same student id then why does the same student
         require twice approval?"). A Graduate Gemologist is not one enrolment in this system:
         it is sold as Diamond Graduate + Colored Stone Graduate, two batches, so two fee
         records — and the gate fired once per fee record. Live, Omkar had to get Adeeb's 10%
         approved twice; Kripa had learned to raise two requests up front for Kartik.
         The HOD approves a STUDENT for a discount, not a fee row, so one approval is now
         redeemable against every batch that student is enrolled in, at that same %, and each
         batch can spend it only once (used_batches). It retires (used=true) once every active
         enrolment has spent it — until then the counsellor's banner keeps asking for the
         revenue on the course still outstanding. */
      var inList = function (list, code) {
        var want = normBatch(code);
        for (var i = 0; i < (list || []).length; i++) { if (normBatch(list[i]) === want) return true; }
        return false;
      };
      var pickApproval = function (rows) {
        var want = normBatch(p.batchCode);
        var cands = (rows || []).filter(function (r) {
          if (Math.abs(Number(r.discount_pct) - dp) >= 0.01) return false;
          // Already spent on THIS batch — cannot be redeemed twice for the same fee record.
          if (inList(r.used_batches, p.batchCode)) return false;
          /* covers_batches is the counsellor's tick box (2026-09-17, per instruction: "add
             tick box is a better solution as a safe guard"). It names the courses the HOD
             actually approved the discount for, so a two-course student discounted on only
             one course cannot have it applied to the other. Empty means "all of this
             student's courses" — rows raised before the tick box existed, and the default
             when every course is ticked. */
          if ((r.covers_batches || []).length && !inList(r.covers_batches, p.batchCode)) return false;
          return true;
        });
        var exact = cands.filter(function (r) { return normBatch(r.batch_code) === want; })[0];
        return exact || cands[0] || null;
      };
      var withApproval = function (matching) {
          if (!matching) {
            // Nothing left to redeem. If this same discount is already on the record it is
            // not a new decision, so the save proceeds — only a genuinely NEW or CHANGED
            // discount is blocked.
            if (alreadyOnRecord) { h_saveFeeInner(p, cb); return; }
            cb(null, {
              status: 'error', reason: 'DISCOUNT_NEEDS_APPROVAL',
              message: 'A ' + dp + '% discount needs admin approval before it can be saved. Submit a Discount Approval Request first.'
            });
            return;
          }
          h_saveFeeInner(p, function (errInner, resultInner) {
            if (!errInner && resultInner && resultInner.status === 'ok') {
              // Only consumed on an actual successful save — a rejected/failed save
              // (e.g. a duplicate-invoice error path, or a network failure) leaves the
              // approval intact to try again with.
              var spent = (matching.used_batches || []).slice();
              if (!inList(spent, p.batchCode)) spent.push(p.batchCode);
              var retire = function (mustCover) {
                var done = mustCover.length > 0 && mustCover.every(function (c) { return inList(spent, c); });
                var patch = { used_batches: spent, updated_at: nowISO() };
                // Nothing to measure against → fall back to the old one-shot behaviour
                // rather than leaving an approval open forever.
                if (done || mustCover.length === 0) { patch.used = true; patch.used_at = nowISO(); }
                PATCH('discount_requests', 'id=eq.' + encodeURIComponent(matching.id), patch, function () {});
              };
              // Retire the approval only once every course it COVERS has spent it — so a GG
              // student's second course keeps showing on the counsellor's "please enter the
              // revenue" banner until that fee record is in too. Where the counsellor ticked
              // specific courses, those are the ones that count; otherwise it is every batch
              // the student is enrolled in.
              if ((matching.covers_batches || []).length) { retire(matching.covers_batches); }
              else {
                GET('enrollments', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&select=batch_code,status', function (eEnr, enrRows) {
                  retire((eEnr ? [] : (enrRows || [])).filter(function (r) { return _enrolmentIsLive(r.status); })
                    .map(function (r) { return r.batch_code; }));
                });
              }
            }
            cb(errInner, resultInner);
          });
      };

      /* Student ID is THE key for tracking an approval (per instruction, 2026-09-17) — never
         the name. A name match was briefly used as a fallback for mistyped IDs; it is gone,
         because two students can share a name and an approval must be traceable to exactly
         one person. The ID is instead made trustworthy at the point the request is raised:
         h_saveDiscountRequest now rejects an ID that is not a real student and stamps the
         name and batch from that student's own record. */
      GET('discount_requests',
        'student_id=eq.' + encodeURIComponent(p.studentId) + '&status=eq.approved&used=eq.false&order=reviewed_at.desc',
        function (eReq, reqRows) { withApproval(pickApproval(eReq ? [] : reqRows)); });
    });
  }

  /* deleteFeeRecord — lets a counsellor remove a fee record they entered (e.g. a duplicate
     left behind by a mis-entry, same class of issue h_removeStudent's cascade delete now
     prevents going forward, for records that predate that fix or were never linked to a
     removed student at all). Gated to the counsellor who entered it, unless requester is
     Admin. Re-syncs revenue_monthly_achieved afterward, same as h_removeStudent, so deleting
     a duplicate doesn't leave stale totals behind. */
  function h_deleteFeeRecord(p, cb) {
    var id = p.id;
    if (!id) { cb(null, { status: 'error', reason: 'missing_id' }); return; }
    GET('student_fees', 'id=eq.' + encodeURIComponent(id), function (e, rows) {
      var row = rows && rows[0];
      if (e || !row) { cb(null, { status: 'error', reason: 'not_found' }); return; }
      var isAdmin = p.isAdmin === true || p.isAdmin === 'true';
      if (!isAdmin && row.recorded_by && row.recorded_by !== p.requestedBy) {
        cb(null, { status: 'error', reason: 'not_owner' });
        return;
      }
      // Log BEFORE the delete — a log written afterwards is lost exactly when
      // the delete half-succeeds, which is the case worth having a log for.
      logFeeRecordDeletion(row, p.requestedBy, 'fee_record');
      DEL('student_fees', 'id=eq.' + encodeURIComponent(id), function (e2) {
        if (e2) { cb(null, { status: 'error', reason: String(e2) }); return; }
        syncStudentRevenue(row.recorded_by || 'Counselor', row.centre,
          row.revenue_month || fmtMonthKey(new Date(row.created_at || Date.now())), '2026-27');
        cb(null, { status: 'ok' });
      });
    });
  }

  /* logFeeRecordDeletion — 2026-10-21.

     Kartik Soni (7543) lost his Colored Stone fee record on 12 Oct 2026 and
     nothing anywhere recorded it: not who removed it, not when, not what it
     held. It surfaced over a month later only because its discount approval
     had been left stranded — and by then the September figure already sent to
     the COO no longer matched the system, short by ₹1,76,605.

     Every delete path now writes the whole row to fee_record_deletions first,
     so the next one is visible the same day and can be restored from the
     snapshot rather than rebuilt from memory. Fire-and-forget: a failure to
     log must never block a delete the user legitimately asked for, and the
     browser is granted INSERT and SELECT on that table but not UPDATE or
     DELETE, so an entry cannot be quietly removed afterwards. */
  function logFeeRecordDeletion(row, actor, via) {
    if (!row) return;
    try {
      POST('fee_record_deletions', '', {
        fee_record_id: row.id,
        student_id:    row.student_id || '',
        batch_code:    row.batch_code || '',
        centre:        row.centre || '',
        course_fee:    row.course_fee == null ? null : Number(row.course_fee),
        amount:        row.amount == null ? null : Number(row.amount),
        recorded_by:   row.recorded_by || '',
        revenue_month: row.revenue_month ||
                       fmtMonthKey(new Date(row.created_at || Date.now())),
        deleted_by:    actor || 'Unknown',
        deleted_via:   via || 'fee_record',
        deleted_at:    nowISO(),
        row_snapshot:  row
      }, function () {});
    } catch (err) { /* never block the delete */ }
  }

  /* DISCOUNT APPROVAL REQUESTS — 2026-08-07, per instruction: "counselor request for
     the discount approval, and it comes in admin portal for the approval. And post that
     the counselor can give the discount." Every nonzero discount is hard-blocked at save
     time (see h_saveFee above) until a matching approved+unused row exists here. */
  function h_saveDiscountRequest(p, cb) {
    if (!p.studentId || !p.batchCode || !p.centre || !p.discountPct || !p.discountReason || !p.requestedBy) {
      cb(null, { status: 'error', reason: 'Student, batch, centre, discount %, reason, and requested-by are required.' });
      return;
    }
    /* Student ID is the key an approval is tracked by (2026-09-17, per instruction), so it has
       to be a real one BEFORE the request is filed — a typed ID that belongs to nobody produced
       an approval the counsellor could never redeem, and the block message gave no hint why
       (live: a 5% for Sneha Mehta filed under 7123; she is 7517, and 7123 is not a student at
       all). The ID is verified here, and the name and batch are stamped from that student's own
       record rather than from whatever was typed, so the whole row is consistent with the ID. */
    h_lookupStudentBasic({ studentId: p.studentId }, function (eStu, stu) {
      if (eStu || !stu || stu.status !== 'ok') {
        cb(null, { status: 'error', reason: 'Student ID ' + p.studentId + ' does not exist. Check the ID — the approval is tracked by it.' });
        return;
      }
      p.studentName = stu.name;
      // Keep the batch the counsellor sent when it's a real batch code — it may legitimately
      // be a batch the student is moving INTO, which won't match students.batch_code yet. Only
      // replace it when it isn't a batch at all (live: "MUM- DG & CG-SEP26", a description).
      /* Which courses this approval covers — the counsellor's tick boxes. Anything they sent
         is intersected with what the student is actually enrolled in, so a stale or made-up
         code can't widen the approval. Nothing sent (or nothing valid) = all their courses. */
      var enrolled = stu.batches || [];
      var wanted = p.coversBatches;
      if (typeof wanted === 'string') { try { wanted = JSON.parse(wanted); } catch (ex) { wanted = String(wanted).split(','); } }
      var nb = function (s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
      var covers = (wanted && wanted.length)
        ? enrolled.filter(function (b) { return wanted.some(function (w) { return nb(w) === nb(b); }); })
        : [];
      p.coversBatches = covers;
      GET('batches', 'batch_code=eq.' + encodeURIComponent(p.batchCode) + '&select=batch_code&limit=1', function (eB, bRows) {
        if ((eB || !bRows || !bRows.length) && stu.batchCode) p.batchCode = stu.batchCode;
        // If exactly one course is ticked, that IS the batch this request is about.
        if (covers.length === 1) p.batchCode = covers[0];
        h_saveDiscountRequestInner(p, cb);
      });
    });
  }
  function h_saveDiscountRequestInner(p, cb) {
    var cf = Number(p.courseFee || 0);
    var dp = Number(p.discountPct);
    // Duplicate-request guard — 2026-08-21, per bug report: the same student/batch could
    // be submitted for approval twice (e.g. an accidental double-click, or a counsellor
    // re-submitting because they forgot they already had one in flight), producing two
    // rows in the admin's queue for what's really one ask. Block a new request whenever
    // this student+batch already has one that's still "live" — pending review, or already
    // approved but not yet spent on a fee save (h_saveFee's used=true is what retires it).
    // A rejected request, or an approved-and-used one, no longer blocks — those are settled
    // and a fresh ask for the same student/batch later is legitimate.
    // 2026-09-17: the batch is no longer part of this check. An approval now covers every
    // batch the student is enrolled in (see h_saveFee), so a counsellor raising a SECOND
    // request for the same student's other course — which is what a GG enrolment used to
    // force — is the duplicate this is meant to stop, not a legitimate separate ask.
    GET('discount_requests',
      'student_id=eq.' + encodeURIComponent(p.studentId) +
      '&or=(status.eq.pending,and(status.eq.approved,used.eq.false))&order=requested_at.desc',
      function (eDup, dupRows) {
        /* Only a request covering one of the SAME courses is a duplicate (2026-09-17). With
           the tick boxes, a second request for the student's other course is a legitimate,
           separate ask — e.g. 10% on Diamond Graduate and nothing on Colored Stone, then
           later 5% on the Colored Stone. An approval with no courses ticked covers them all,
           so it clashes with anything. */
        var nb2 = function (s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
        var mine = (p.coversBatches || []).map(nb2);
        var existing = (dupRows || []).filter(function (r) {
          var theirs = (r.covers_batches || []).map(nb2);
          if (!theirs.length || !mine.length) return true;              // either covers everything
          return theirs.some(function (t) { return mine.indexOf(t) >= 0; });
        })[0];
        if (existing) {
          cb(null, {
            status: 'error',
            reason: existing.status === 'pending'
              ? 'A discount request for this student is already pending approval (requested by ' + (existing.requested_by || '') + ' on ' + (existing.requested_at || '') + '). Wait for it to be reviewed instead of submitting another.'
              : 'This student already has an approved ' + Number(existing.discount_pct) + '% discount waiting to be used'
                + ((existing.covers_batches || []).length ? ' for ' + existing.covers_batches.join(', ') : ', covering every course they are enrolled in')
                + '. Apply it on the fee record instead of requesting another.'
          });
          return;
        }
        var dbRow = {
          student_id: p.studentId, student_name: p.studentName || '', batch_code: p.batchCode,
          centre: p.centre, course: p.course || '', course_fee: cf, discount_pct: dp,
          discount_amount: Math.round(cf * dp / 100), discount_reason: p.discountReason,
          covers_batches: p.coversBatches || [],
          status: 'pending', requested_by: p.requestedBy, updated_at: nowISO(),
          // Full intended saveFeeRecord payload (installments, invoice, mode, everything) --
          // 2026-08-08, confirmed live that the hard block rejects the WHOLE save before
          // persisting anything, so all of this was being lost, not just the discount.
          // Lets the counsellor resume with one click once approved, instead of re-entering
          // everything (and risking a duplicate-student-ID error since the student record
          // was already created in Step B, before this discount block even fires).
          payload: p.payload || null
        };
        POST('discount_requests', '', dbRow, function (e) {
          cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
        });
      });
  }

  function h_getDiscountRequests(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var qs = 'order=requested_at.desc&limit=1000';
    if (p.status) qs += '&status=eq.' + encodeURIComponent(p.status);
    if (!isAdm && p.requestedBy) qs += '&requested_by=eq.' + encodeURIComponent(p.requestedBy);
    GET('discount_requests', qs, function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var records = (rows || []).map(function (r) {
        return {
          id: r.id, studentId: r.student_id, studentName: r.student_name, batchCode: r.batch_code,
          centre: r.centre, course: r.course, courseFee: Number(r.course_fee) || 0,
          discountPct: Number(r.discount_pct) || 0, discountAmount: Number(r.discount_amount) || 0,
          discountReason: r.discount_reason, status: r.status, requestedBy: r.requested_by,
          requestedAt: r.requested_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at,
          reviewNote: r.review_note, used: !!r.used, usedAt: r.used_at, payload: r.payload || null,
          coversBatches: r.covers_batches || [], usedBatches: r.used_batches || []
        };
      });

      /* outstandingBatches — 2026-10-15. An approval covers every course the student is
         enrolled in (see h_saveFee), so a two-course student's approval stays open until
         BOTH fee records are saved. The counsellor's banner was showing only the batch
         written on the request, with no hint that a second course was the thing still
         holding it open: they entered the revenue for the named batch, nothing visibly
         changed, and it read as the banner being broken. Resolve here, where GET lives,
         so the banner can name the course it is actually waiting for. */
      var open = records.filter(function (r) { return r.status === 'approved' && !r.used; });
      if (!open.length) {
        cb(null, { status: 'ok', count: records.filter(function (r) { return r.status === 'pending'; }).length, records: records });
        return;
      }
      var nb = function (s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
      var minus = function (all, spent) {
        var gone = (spent || []).map(nb);
        return (all || []).filter(function (b) { return b && gone.indexOf(nb(b)) < 0; });
      };
      var pending = open.length;
      var settle = function () {
        if (--pending > 0) return;
        cb(null, { status: 'ok', count: records.filter(function (r) { return r.status === 'pending'; }).length, records: records });
      };
      open.forEach(function (r) {
        if (r.coversBatches.length) {           // counsellor ticked the courses it covers
          r.outstandingBatches = minus(r.coversBatches, r.usedBatches);
          settle();
          return;
        }
        // No tick boxes = every course this student is enrolled in.
        GET('enrollments', 'student_id=eq.' + encodeURIComponent(r.studentId) + '&select=batch_code,status',
          function (eEnr, enrRows) {
            var live = (eEnr ? [] : (enrRows || []))
              .filter(function (x) { return _enrolmentIsLive(x.status); })
              .map(function (x) { return x.batch_code; });
            // Fall back to the batch on the request if the student has no enrolment rows,
            // so the banner never ends up with nothing to point at.
            r.outstandingBatches = minus(live.length ? live : [r.batchCode], r.usedBatches);
            settle();
          });
      });
    });
  }

  function h_reviewDiscountRequest(p, cb) {
    if (!p.id || !p.decision || (p.decision !== 'approved' && p.decision !== 'rejected')) {
      cb(null, { status: 'error', reason: 'Missing id or invalid decision.' });
      return;
    }
    // Backend parity with h_deleteDiscountRequest below — the per-person
    // "Discount Approval Authority" toggle (users.permissions.discount_approval_authority)
    // is still enforced at the UI level only, same as this project's other permission
    // flags, but any admin.html login at all is required at minimum. 2026-08-24.
    if (p.isAdmin !== 'true' && p.isAdmin !== true) {
      cb(null, { status: 'error', reason: 'Only an admin can review a discount request.' });
      return;
    }
    PATCH('discount_requests', 'id=eq.' + encodeURIComponent(p.id), {
      status: p.decision, reviewed_by: p.reviewedBy || '', reviewed_at: nowISO(),
      review_note: p.reviewNote || '', updated_at: nowISO()
    }, function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* h_deleteDiscountRequest — admin-only, 2026-08-08. Same security model as every other
     table built this session (misc_charges/credit_notes/corporate_batches all grant
     DELETE at the DB level, gated by isAdmin at the application level here) — added
     after a leftover test request had no cleanup path except manual SQL, which was an
     inconsistency with the rest of this project, not a meaningfully stronger protection. */
  function h_deleteDiscountRequest(p, cb) {
    if (p.isAdmin !== 'true' && p.isAdmin !== true) {
      cb(null, { status: 'error', reason: 'Only an admin can remove a discount request.' });
      return;
    }
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id.' }); return; }
    DEL('discount_requests', 'id=eq.' + encodeURIComponent(p.id), function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* getRevenueDetail — the "cross-check and verify" drill-down. Given a counsellor +
     centre + month, returns the exact list of student_fees rows whose revenue_month
     matches, so a counsellor can see the student-level detail behind a total instead of
     just trusting the number. Filters by revenue_month (see migration_revenue_month_column.sql)
     rather than created_at, so this list always matches whatever syncStudentRevenue summed
     into the card, row for row — including for pre-July months, which makes this the same
     function the Apr/May/Jun reconciliation view uses to show the invoice-derived total.
     Rows are flagged when revenue_month differs from created_at's month — i.e. entered or
     corrected in a different month than the one it actually counts toward, worth a second
     look but not necessarily wrong (that's exactly what late/backfilled entry looks like). */
  function h_getRevenueDetail(p, cb) {
    var counsellor = p.counsellor || '';
    var centre = p.centre || '';
    var monthKey = p.month || '';
    if (!/^\d{4}-\d{2}$/.test(monthKey)) { cb(null, { records: [] }); return; }

    var qs = 'recorded_by=eq.' + encodeURIComponent(counsellor) +
             '&centre=eq.'     + encodeURIComponent(centre) +
             '&revenue_month=eq.' + encodeURIComponent(monthKey) +
             '&order=payment_date.desc&limit=500';

    GET('student_fees', qs, function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { records: [] }); return; }
      var batchCodes = [];
      rows.forEach(function (r) { if (r.batch_code && batchCodes.indexOf(r.batch_code) < 0) batchCodes.push(r.batch_code); });
      var students, batches, n = 0;
      function finish() {
        if (++n < 2) return;
        var records = rows.map(function (r) {
          var mapped = parseFeeRow(r, students, batches);
          var createdMonth = (r.created_at || '').slice(0, 7);
          return {
            id: mapped.id, studentId: mapped.student_id, studentName: mapped.student_name,
            batchCode: mapped.batch_code, course: mapped.course,
            // courseFee is the full sticker price before any discount — netPayable (course
            // fee minus discount, plus GST) is what the student actually owes/paid and what
            // this view should lead with. Missing this here (courseFee-only) was the "still
            // shows the course fee, not the discounted amount" bug: the discount was saved
            // correctly all along, this view just never surfaced it.
            courseFee: mapped.course_fee, gstAmount: mapped.gst_amount,
            discountPct: mapped.discount_pct, discountAmount: mapped.discount_amount,
            netPayable: mapped.net_payable, collected: mapped.collected,
            paymentDate: r.payment_date || '', createdAt: r.created_at || '',
            // docType: 'pi' | 'invoice'. Absent on anything saved before 2026-09-17, which reads
      // as a tax invoice so existing records are untouched.
      docType: mapped.doc_type || 'invoice', docTypeManual: !!mapped.doc_type_manual,
      docTypeNote: mapped.doc_type_note || '',
      invoiceNumber: mapped.invoice_number, invoiceAmount: mapped.invoice_amount,
            invoiceDate: mapped.invoice_date, invoiceFileUrl: mapped.invoice_file_url,
            docComplete: !!(mapped.invoice_number && mapped.invoice_amount && mapped.invoice_date),
            enteredBy: mapped.entered_by,
            monthMismatch: !!(monthKey && createdMonth && monthKey !== createdMonth)
          };
        });
        cb(null, { records: records });
      }
      // Use resolveStudentsForBatchesPromise (not a plain students.batch_code=in.(...) GET)
      // so multi-batch students resolve correctly. A student's PRIMARY row in `students` only
      // has one batch_code; being enrolled in a second batch (e.g. a combined course like
      // GG = DG + CSG) shows up only in the `enrollments` table. A fee record tagged to that
      // second batch_code would never match the plain students query — the student's row
      // lives under their primary batch_code, which may not even be one of the batchCodes
      // seen in this month's rows — so the name silently fell back to "Student #<id>" even
      // though the exact same student resolves fine on the Fees tab (which already merges
      // direct + enrollments via this same helper). This is what caused Abhishek Malgi
      // (student_id 7318, enrolled in both a Diamond Graduate and a Colored Stone Graduate
      // batch) to show correctly under Fees but as "Student #7318" under Revenue.
      var bcFilter = '&batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')';
      resolveStudentsForBatchesPromise(batchCodes).then(function (r1) { students = r1 || []; finish(); });
      GET('batches', 'select=batch_code,course' + bcFilter, function (e2, r2) { batches = r2 || []; finish(); });
    });
  }

  /* checkInvoiceNumber — early, non-blocking check used while typing in the Fee form (before
     save) to reveal the shared-invoice comment field as soon as possible. The authoritative
     check still happens in h_saveFee at save time (duplicateInvoice in its response) —
     this is purely to avoid the counsellor needing to save first to find out. */
  function h_checkInvoiceNumber(p, cb) {
    var invNum = (p.invoiceNumber || '').trim();
    if (!invNum) { cb(null, { duplicate: false }); return; }
    GET('student_fees', 'receipt_no=ilike.*' + encodeURIComponent('"invoice_number":"' + invNum + '"') + '*&student_id=neq.' + encodeURIComponent(p.studentId || ''), function (e, rows) {
      cb(null, { duplicate: !e && rows && rows.length > 0 });
    });
  }

  /* fmtMonthKey — formats a Date as 'YYYY-MM' (e.g. '2026-07') matching revenue_monthly_achieved.month */
  function fmtMonthKey(dt) {
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
  }

  /* getMonthAchieved — the "what's already on record" half of the historical fee backfill
     tool's tally check (counselor.html's Backfill Historical Fee Records modal). Returns the
     already-recorded achieved_course_fee (excl. GST — same figure the Fee Record tab's
     Revenue column now uses) for one counsellor/month/period, summed across every
     business_type row (Own Centre + Other Centres + Corporate), so a counsellor backfilling
     April/May/June 2026 can immediately see whether what they just entered matches, falls
     short of, or exceeds whatever manual total is already sitting on the Revenue tab for
     that month — without needing to open the Revenue tab separately. Read-only; never
     writes anything, so it's safe to call as often as needed while backfilling. */
  function h_getMonthAchieved(p, cb) {
    var counsellor = String(p.counsellor || '').trim();
    var month = String(p.month || '').trim();
    var period = String(p.period || '2026-27').trim();
    if (!counsellor || !month) { cb(null, { achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0, rows: [] }); return; }
    GET('revenue_monthly_achieved',
      'counsellor=eq.' + encodeURIComponent(counsellor) +
      '&month=eq.' + encodeURIComponent(month) +
      '&period=eq.' + encodeURIComponent(period),
      function (e, rows) {
        rows = (e ? [] : (rows || []));
        var achievedCourseFee = 0, achievedCourseFeeGst = 0, studentCount = 0;
        rows.forEach(function (r) {
          achievedCourseFee += Number(r.achieved_course_fee) || 0;
          achievedCourseFeeGst += Number(r.achieved_course_fee_gst) || 0;
          studentCount += Number(r.student_count) || 0;
        });
        cb(null, { achievedCourseFee: achievedCourseFee, achievedCourseFeeGst: achievedCourseFeeGst,
          studentCount: studentCount, rows: rows });
      });
  }

  /* h_getCentreMonthTotal — the WHOLE centre's achieved revenue for one month, every
     counsellor who sold into it combined (not just the logged-in counsellor's own
     figure). Per instruction 2026-07-31: "the counsellors own revenue is reflected but
     monthly revenue of the centre is not reflecting" — the Revenue tab's monthly card only
     ever showed the individual's own Achieved figure, with no visible centre-wide number
     alongside it, even though Fee Record (a different tab) already computes one. Same
     centre-scoping as Fee Record's total: matches on business_centre alone, no counsellor
     or business_type filter, so a cross-centre sale (e.g. Anuradha selling into Delhi)
     counts toward Delhi's total here exactly like it does there. */
  function h_getCentreMonthTotal(p, cb) {
    var centre = String(p.centre || '').trim();
    var month = String(p.month || '').trim();
    var period = String(p.period || '2026-27').trim();
    if (!centre || !month) { cb(null, { achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0 }); return; }
    GET('revenue_monthly_achieved',
      'business_centre=eq.' + encodeURIComponent(centre) +
      '&month=eq.' + encodeURIComponent(month) +
      '&period=eq.' + encodeURIComponent(period),
      function (e, rows) {
        rows = (e ? [] : (rows || []));
        var achievedCourseFee = 0, achievedCourseFeeGst = 0, studentCount = 0;
        rows.forEach(function (r) {
          achievedCourseFee += Number(r.achieved_course_fee) || 0;
          achievedCourseFeeGst += Number(r.achieved_course_fee_gst) || 0;
          studentCount += Number(r.student_count) || 0;
        });
        cb(null, { achievedCourseFee: achievedCourseFee, achievedCourseFeeGst: achievedCourseFeeGst, studentCount: studentCount });
      });
  }

  /* h_getNationalMonthTotal — like h_getCentreMonthTotal just above, but with no centre
     filter at all: the WHOLE company's achieved revenue for one month. Built for the
     Monthly Business Summary's year-over-year comparison (2026-08-02) — everything else
     that summary needs (this month's centre/counsellor/corporate breakdown) is already
     sitting in dashboardData.revenue.monthlyRows client-side, but that's scoped to the
     current FY only (period=eq.[current]), so comparing against the SAME month a year
     earlier needs its own small fetch. */
  function h_getNationalMonthTotal(p, cb) {
    var month = String(p.month || '').trim();
    var period = String(p.period || '2026-27').trim();
    if (!month) { cb(null, { achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0 }); return; }
    GET('revenue_monthly_achieved',
      'month=eq.' + encodeURIComponent(month) + '&period=eq.' + encodeURIComponent(period),
      function (e, rows) {
        rows = (e ? [] : (rows || []));
        var achievedCourseFee = 0, achievedCourseFeeGst = 0, studentCount = 0;
        rows.forEach(function (r) {
          achievedCourseFee += Number(r.achieved_course_fee) || 0;
          achievedCourseFeeGst += Number(r.achieved_course_fee_gst) || 0;
          studentCount += Number(r.student_count) || 0;
        });
        cb(null, { achievedCourseFee: achievedCourseFee, achievedCourseFeeGst: achievedCourseFeeGst, studentCount: studentCount });
      });
  }

  /* h_getCentrePerformance — the full-year, month-by-month view for ONE centre, every
     counsellor who sold into it combined, broken into Own/Other/Corporate the same way an
     individual counsellor's own monthly card does. Per instruction 2026-07-31: "Centre
     Performance which shows month wise... includes revenue of all the counsellors for
     that center... like an Excel." Distinct from getCentreMonthTotal (one month, a single
     total) — this returns all 12 months in one call, each with a per-counsellor
     breakdown, for a table-style view rather than a single card.

     Own/Other/Corporate classification: a revenue_monthly_achieved row's business_centre
     is fixed to the centre being viewed (that's the query filter) — what varies is
     assigned_centre (the counsellor's OWN home centre) and business_type:
       - business_type='Corporate Programs'                        -> 'corporate'
       - business_type anything else AND assigned_centre===centre  -> 'own'   (home counsellor)
       - business_type anything else AND assigned_centre!==centre  -> 'other' (cross-sell in)
     Same convention revTotalsFromRows already uses for a single counsellor's own card,
     just applied across everyone selling into this one centre instead. */
  /* ── Centre contribution · "gear two" ───────────────────────────────────────
     A counsellor's annual target and a centre's annual target are two different
     ledgers. A counsellor's achievement follows them wherever they book; a
     centre's follows business_centre. Mumbai is where they diverge most —
     Anuradha's own 1.75 Cr spans Mumbai, Lucknow, Pune and Thrissur — so
     "everyone hit their number" and "the centre hit its number" can both be true
     and still not meet.

     Once a counsellor passes their personal annual target the old display had
     nothing left to show them: the +10% stretch collapsed toward zero, the
     percentage exploded (a real Sept card read 3334%), and every remaining month
     flipped to 0% · Future. This replaces that with a share of the centre's
     remaining gap — a number that only ever goes up.

     The split is 60% demonstrated run rate AT THAT CENTRE and 40% share of the
     assigned counsellors' annual targets. Run rate alone lets someone new coast;
     target share alone over-asks whoever is actually carrying the centre today.
     An HOD can override any share (centre_contribution.amount_override), because
     the formula cannot know that one person is ramping up and another is covering
     four other centres. Added 2026-10-28 per Sunil. */
  var CENTRE_PUSH_RR_WEIGHT = 0.6;   // run rate at the centre
  var CENTRE_PUSH_TGT_WEIGHT = 0.4;  // share of assigned annual targets

  // The period's months, Apr→Mar, and how many are gone. The current month counts
  // as remaining — it is still being sold into.
  function periodMonths(period) {
    var y = parseInt(String(period || '').slice(0, 4), 10);
    if (!y) y = new Date().getFullYear();
    var out = [];
    for (var i = 0; i < 12; i++) {
      var mo = 4 + i, yy = y;
      if (mo > 12) { mo -= 12; yy = y + 1; }
      out.push(yy + '-' + (mo < 10 ? '0' : '') + mo);
    }
    return out;
  }

  async function h_getCentrePushPlan(p, cb) {
    try {
      var period = String(p.period || '2026-27').trim();
      var months = periodMonths(period);
      var nowKey = todayYMD().slice(0, 7);
      var idx = months.indexOf(nowKey);
      // Before the period starts, nothing is elapsed; after it ends, nothing is left.
      var elapsed = idx < 0 ? (nowKey < months[0] ? 0 : 12) : idx;
      var monthsLeft = Math.max(0, 12 - elapsed);

      function getP(table, qs) {
        return new Promise(function (res) { GET(table, qs, function (e, rows) { res(e ? [] : (rows || [])); }); });
      }
      var pq = 'period=eq.' + encodeURIComponent(period);
      var all = await Promise.all([
        getP('revenue_centre_targets', pq + '&select=centre,annual_course_fee_target'),
        getP('revenue_annual_targets', pq + '&select=centre,counsellor,annual_course_fee_target'),
        getP('revenue_monthly_achieved', pq + '&select=counsellor,business_centre,month,achieved_course_fee'),
        getP('centre_contribution', pq + '&select=centre,counsellor,amount_override,override_reason,updated_by')
      ]);
      var centreTargets = all[0], counsTargets = all[1], achieved = all[2], assigns = all[3];

      // Centre ledger: everything booked at the centre, whoever sold it.
      var centreYtd = {}, centreByCounsellor = {};
      // Counsellor ledger: everything they sold, wherever it landed.
      var counsYtd = {};
      achieved.forEach(function (r) {
        var fee = Number(r.achieved_course_fee) || 0;
        var bc = r.business_centre || '', cn = r.counsellor || '';
        centreYtd[bc] = (centreYtd[bc] || 0) + fee;
        counsYtd[cn] = (counsYtd[cn] || 0) + fee;
        var k = bc + '||' + cn;
        centreByCounsellor[k] = (centreByCounsellor[k] || 0) + fee;
      });

      var counsTargetMap = {};
      counsTargets.forEach(function (t) {
        counsTargetMap[t.counsellor] = Number(t.annual_course_fee_target) || 0;
      });

      var byCentre = {};
      assigns.forEach(function (a) { (byCentre[a.centre] = byCentre[a.centre] || []).push(a); });

      var centres = [];
      centreTargets.forEach(function (ct) {
        var centre = ct.centre;
        var target = Number(ct.annual_course_fee_target) || 0;
        var ytd = centreYtd[centre] || 0;
        var gap = Math.max(0, target - ytd);
        var people = byCentre[centre] || [];

        // Weights. With one assigned counsellor both shares are 1, so the blend is
        // a no-op and the whole gap is theirs.
        var sumRr = 0, sumTgt = 0;
        people.forEach(function (a) {
          sumRr += elapsed ? ((centreByCounsellor[centre + '||' + a.counsellor] || 0) / elapsed) : 0;
          sumTgt += counsTargetMap[a.counsellor] || 0;
        });

        var shares = people.map(function (a) {
          var atCentre = centreByCounsellor[centre + '||' + a.counsellor] || 0;
          var rr = elapsed ? atCentre / elapsed : 0;
          // No history anywhere at this centre (a brand-new centre, or nobody has
          // sold there yet) — fall back to an even split rather than dividing by 0.
          var rrShare = sumRr > 0 ? rr / sumRr : (1 / Math.max(1, people.length));
          var tgtShare = sumTgt > 0 ? (counsTargetMap[a.counsellor] || 0) / sumTgt
                                    : (1 / Math.max(1, people.length));
          var blend = CENTRE_PUSH_RR_WEIGHT * rrShare + CENTRE_PUSH_TGT_WEIGHT * tgtShare;
          var computed = Math.round(gap * blend);
          var override = (a.amount_override === null || a.amount_override === undefined)
            ? null : Number(a.amount_override);
          var amount = override === null ? computed : override;
          return {
            counsellor: a.counsellor,
            centreYtd: atCentre,
            runRate: Math.round(rr),
            rrSharePct: Math.round(rrShare * 1000) / 10,
            tgtSharePct: Math.round(tgtShare * 1000) / 10,
            blendPct: Math.round(blend * 1000) / 10,
            computed: computed,
            amount: amount,
            perMonth: monthsLeft ? Math.round(amount / monthsLeft) : 0,
            isOverride: override !== null,
            overrideReason: a.override_reason || '',
            setBy: a.updated_by || ''
          };
        });

        centres.push({
          centre: centre, target: target, ytd: ytd, gap: gap,
          perMonth: monthsLeft ? Math.round(gap / monthsLeft) : 0,
          runRate: elapsed ? Math.round(ytd / elapsed) : 0,
          pct: target ? Math.round(ytd / target * 100) : 0,
          unassigned: people.length === 0,
          shares: shares
        });
      });

      // Flip it round for the counsellor's own screen: one person, every centre
      // they carry. Anuradha gets four rows, Preethy two.
      var byCounsellor = {};
      centres.forEach(function (c) {
        c.shares.forEach(function (s) {
          var row = (byCounsellor[s.counsellor] = byCounsellor[s.counsellor] || {
            counsellor: s.counsellor, totalAmount: 0, totalPerMonth: 0, centres: []
          });
          row.totalAmount += s.amount;
          row.totalPerMonth += s.perMonth;
          row.centres.push({
            centre: c.centre, centreTarget: c.target, centreYtd: c.ytd, centreGap: c.gap,
            centrePct: c.pct, myCentreYtd: s.centreYtd, amount: s.amount,
            perMonth: s.perMonth, blendPct: s.blendPct, isOverride: s.isOverride,
            overrideReason: s.overrideReason
          });
        });
      });

      // Personal ledger + surplus. Surplus is shown as a percentage over target —
      // the incentive scheme is not settled yet, so nothing here feeds a payout.
      var counsellors = [];
      Object.keys(counsTargetMap).forEach(function (name) {
        var target = counsTargetMap[name] || 0;
        var ytd = counsYtd[name] || 0;
        var push = byCounsellor[name] || { totalAmount: 0, totalPerMonth: 0, centres: [] };
        counsellors.push({
          counsellor: name, annualTarget: target, annualYtd: ytd,
          annualPct: target ? Math.round(ytd / target * 100) : 0,
          targetHit: target > 0 && ytd >= target,
          surplus: Math.max(0, ytd - target),
          surplusPct: target ? Math.round(Math.max(0, ytd - target) / target * 1000) / 10 : 0,
          personalRemaining: Math.max(0, target - ytd),
          centrePushTotal: push.totalAmount,
          centrePushPerMonth: push.totalPerMonth,
          centres: push.centres
        });
      });

      cb(null, {
        status: 'ok', period: period, elapsedMonths: elapsed, monthsLeft: monthsLeft,
        rrWeight: CENTRE_PUSH_RR_WEIGHT, tgtWeight: CENTRE_PUSH_TGT_WEIGHT,
        centres: centres.sort(function (a, b) { return b.gap - a.gap; }),
        counsellors: counsellors.sort(function (a, b) { return b.annualPct - a.annualPct; })
      });
    } catch (err) {
      cb(null, { status: 'error', reason: String(err && err.message || err) });
    }
  }

  /* HOD overrides one counsellor's share of one centre. Passing a blank amount
     clears the override and the computed blend takes over again. */
  function h_setCentreShare(p, cb) {
    var period = String(p.period || '2026-27').trim();
    var centre = String(p.centre || '').trim();
    var counsellor = String(p.counsellor || '').trim();
    if (!centre || !counsellor) { cb(null, { status: 'error', reason: 'Missing centre or counsellor.' }); return; }
    var amt = (p.amount === '' || p.amount === null || p.amount === undefined) ? null : Number(p.amount);
    if (amt !== null && (!isFinite(amt) || amt < 0)) { cb(null, { status: 'error', reason: 'Amount must be a positive number.' }); return; }
    POST('centre_contribution', 'on_conflict=period,centre,counsellor', {
      period: period, centre: centre, counsellor: counsellor,
      amount_override: amt, override_reason: String(p.reason || '').trim(),
      updated_by: String(p.requestedBy || '').trim(), updated_at: nowISO()
    }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
  }

  /* Add or remove a counsellor from a centre's plan. Coimbatore is carried by
     Preethy and Nadiya together; Lucknow, Pune and Thrissur sit with Anuradha. */
  function h_setCentreCounsellor(p, cb) {
    var period = String(p.period || '2026-27').trim();
    var centre = String(p.centre || '').trim();
    var counsellor = String(p.counsellor || '').trim();
    if (!centre || !counsellor) { cb(null, { status: 'error', reason: 'Missing centre or counsellor.' }); return; }
    var filter = 'period=eq.' + encodeURIComponent(period) +
                 '&centre=eq.' + encodeURIComponent(centre) +
                 '&counsellor=eq.' + encodeURIComponent(counsellor);
    if (p.remove) {
      DEL('centre_contribution', filter, function (e) {
        cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
      });
      return;
    }
    POST('centre_contribution', 'on_conflict=period,centre,counsellor', {
      period: period, centre: centre, counsellor: counsellor,
      updated_by: String(p.requestedBy || '').trim(), updated_at: nowISO()
    }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
  }

  function h_getCentrePerformance(p, cb) {
    var centre = String(p.centre || '').trim();
    var period = String(p.period || '2026-27').trim();
    if (!centre) { cb(null, { status: 'error', reason: 'Missing centre.' }); return; }

    GET('revenue_centre_targets', 'centre=eq.' + encodeURIComponent(centre) + '&period=eq.' + encodeURIComponent(period), function (eT, targetRows) {
      var annualTarget = (targetRows && targetRows[0]) ? Number(targetRows[0].annual_course_fee_target || 0) : 0;

      GET('revenue_monthly_achieved', 'business_centre=eq.' + encodeURIComponent(centre) + '&period=eq.' + encodeURIComponent(period), function (e, rows) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        rows = rows || [];

        var byMonth = {};
        rows.forEach(function (r) {
          var month = r.month;
          if (!month) return;
          var bucket = (byMonth[month] = byMonth[month] || {
            month: month, achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0,
            own: 0, other: 0, corporate: 0, byCounsellor: {}
          });
          var isCorp = String(r.business_type || '').toLowerCase().indexOf('corporate') >= 0;
          var category = isCorp ? 'corporate' : ((r.assigned_centre === centre) ? 'own' : 'other');
          var fee = Number(r.achieved_course_fee) || 0;
          var feeGst = Number(r.achieved_course_fee_gst) || 0;
          var students = Number(r.student_count) || 0;

          bucket.achievedCourseFee += fee;
          bucket.achievedCourseFeeGst += feeGst;
          bucket.studentCount += students;
          bucket[category] += fee;

          var cKey = r.counsellor || 'Unknown';
          var cRow = (bucket.byCounsellor[cKey] = bucket.byCounsellor[cKey] || {
            counsellor: cKey, category: category, achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0
          });
          // A counsellor could in principle have BOTH a Centre Revenue row and a Corporate
          // Programs row in the same month here — category on first-seen wins for display
          // purposes (rare in practice; corporate is almost always its own separate line).
          cRow.achievedCourseFee += fee;
          cRow.achievedCourseFeeGst += feeGst;
          cRow.studentCount += students;
        });

        var months = Object.keys(byMonth).sort().map(function (m) {
          var b = byMonth[m];
          b.byCounsellor = Object.values(b.byCounsellor).sort(function (a, c) { return c.achievedCourseFee - a.achievedCourseFee; });
          return b;
        });

        cb(null, { status: 'ok', centre: centre, period: period, annualTarget: annualTarget, months: months });
      });
    });
  }

  /* h_getCorporateRevenueReport — national Corporate Programs revenue for a date range
     (2026-08-04, per instruction: "how much corporate revenue was done till date from
     April till YTD or for any month"). Defaults the caller doesn't have to supply
     (YTD) are applied on the frontend by picking fromMonth='2026-04'; this handler just
     takes whatever [fromMonth, toMonth] it's given, so a custom range works identically.
     Reads revenue_monthly_achieved (business_type='Corporate Programs') for the
     month/centre totals — that's the one place ALL corporate revenue lives, whether it
     came from the old flat manual entry or the new corporate_batches detail table (only
     one entry exists there so far, Riyaana Creations — most historical corporate revenue
     has no company-level detail behind it yet, only a monthly total). corporate_batches
     is queried separately for whatever company-level detail DOES exist, keyed by
     revenue_month, so the report can show it where available without depending on it. */
  function h_getCorporateRevenueReport(p, cb) {
    var fromMonth = String(p.fromMonth || '2026-04').trim();
    var toMonth = String(p.toMonth || '2026-03').trim();
    GET('revenue_monthly_achieved',
      'business_type=eq.Corporate Programs&month=gte.' + encodeURIComponent(fromMonth) + '&month=lte.' + encodeURIComponent(toMonth),
      function (e, rows) {
        rows = (e ? [] : (rows || []));
        var byMonth = {}, byCentre = {};
        var totalFee = 0, totalGst = 0, totalStudents = 0;
        rows.forEach(function (r) {
          // achieved_course_fee_gst is already the GST-INCLUSIVE total (fee+tax), not
          // just the tax portion — used directly below, not added to achievedCourseFee
          // again (that would double the fee component).
          var fee = Number(r.achieved_course_fee) || 0, feeGst = Number(r.achieved_course_fee_gst) || 0, stu = Number(r.student_count) || 0;
          totalFee += fee; totalGst += feeGst; totalStudents += stu;
          var m = (byMonth[r.month] = byMonth[r.month] || { month: r.month, achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0 });
          m.achievedCourseFee += fee; m.achievedCourseFeeGst += feeGst; m.studentCount += stu;
          var c = (byCentre[r.business_centre] = byCentre[r.business_centre] || { centre: r.business_centre, achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0 });
          c.achievedCourseFee += fee; c.achievedCourseFeeGst += feeGst; c.studentCount += stu;
        });
        GET('corporate_batches', 'revenue_month=gte.' + encodeURIComponent(fromMonth) + '&revenue_month=lte.' + encodeURIComponent(toMonth), function (e2, cbRows) {
          var detail = (e2 ? [] : (cbRows || [])).map(function (r) {
            return {
              companyName: r.company_name, centre: r.centre, invoiceNumber: r.invoice_number,
              invoiceDate: r.invoice_date, courseFee: Number(r.course_fee) || 0,
              discountAmount: Number(r.discount_amount) || 0, associatesTrained: Number(r.associates_trained) || 0,
              revenueMonth: r.revenue_month, recordedBy: r.recorded_by
            };
          });
          cb(null, {
            status: 'ok', fromMonth: fromMonth, toMonth: toMonth,
            totalAchievedCourseFee: totalFee, totalAchievedCourseFeeGst: totalGst, totalStudents: totalStudents,
            byMonth: Object.values(byMonth).sort(function (a, b) { return a.month.localeCompare(b.month); }),
            byCentre: Object.values(byCentre).sort(function (a, b) { return b.achievedCourseFee - a.achievedCourseFee; }),
            detailBatches: detail
          });
        });
      });
  }

  /* h_getCourseWiseRevenueReport — revenue broken down by COURSE (Diamond Graduate,
     Colored Stone Graduate, GG, etc.) for a date range, nationally or per centre
     (2026-08-04, per instruction: "how much is the course wise fees, national or centre
     wise"). Nothing else in the app tracks revenue at this granularity —
     revenue_monthly_achieved only knows business_type (Centre Revenue vs Corporate
     Programs), not the specific course — so this reads the raw student_fees ledger
     directly and joins each row to its batch's course, the same net-of-discount
     computation used everywhere else in this file (course_fee - discount_amount, GST
     from gst_amount). Corporate Programs revenue is deliberately excluded — it isn't
     tied to a course in the same sense (a flat fee for training some number of
     associates), and would double-count against the Corporate Revenue Report above. */
  function h_getCourseWiseRevenueReport(p, cb) {
    var fromMonth = String(p.fromMonth || '2026-04').trim();
    var toMonth = String(p.toMonth || '2026-03').trim();
    var centreFilter = p.centre ? String(p.centre).trim() : '';
    GET('batches', 'select=batch_code,course', function (eB, batchRows) {
      var courseByBatch = {};
      (batchRows || []).forEach(function (b) { courseByBatch[b.batch_code] = b.course || 'Unknown'; });
      var qs = 'revenue_month=gte.' + encodeURIComponent(fromMonth) + '&revenue_month=lte.' + encodeURIComponent(toMonth) + '&limit=5000';
      if (centreFilter) qs += '&centre=eq.' + encodeURIComponent(centreFilter);
      GET('student_fees', qs, function (e, rows) {
        rows = (e ? [] : (rows || []));
        var byCourse = {};
        var totalFee = 0, totalGst = 0, totalStudents = 0;
        rows.forEach(function (r) {
          var discAmt = 0;
          if (r.receipt_no && r.receipt_no.trim().indexOf('{') === 0) {
            try { discAmt = Number(JSON.parse(r.receipt_no).discount_amount || 0); } catch (ex) {}
          }
          var course = courseByBatch[r.batch_code] || 'Unknown';
          // Actually apply the exclusion the comment above promised — a batch whose own
          // course happens to be literally named "Corporate Programs" (a separate path
          // from the corporate_batches table) would otherwise double-count against the
          // Corporate Revenue Report, which already covers all corporate revenue.
          if (course === 'Corporate Programs') return;
          var fee = (Number(r.course_fee) || 0) - discAmt;
          var gst = Number(r.gst_amount) || 0;
          totalFee += fee; totalGst += gst; totalStudents += 1;
          var c = (byCourse[course] = byCourse[course] || { course: course, achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0, byCentre: {} });
          c.achievedCourseFee += fee; c.achievedCourseFeeGst += fee + gst; c.studentCount += 1;
          var cc = (c.byCentre[r.centre] = c.byCentre[r.centre] || { centre: r.centre, achievedCourseFee: 0, achievedCourseFeeGst: 0, studentCount: 0 });
          cc.achievedCourseFee += fee; cc.achievedCourseFeeGst += fee + gst; cc.studentCount += 1;
        });
        var byCourseList = Object.values(byCourse).map(function (c) {
          c.byCentre = Object.values(c.byCentre).sort(function (a, b) { return b.achievedCourseFee - a.achievedCourseFee; });
          return c;
        }).sort(function (a, b) { return b.achievedCourseFee - a.achievedCourseFee; });
        cb(null, {
          status: 'ok', fromMonth: fromMonth, toMonth: toMonth, centre: centreFilter || null,
          totalAchievedCourseFee: totalFee, totalAchievedCourseFeeGst: totalFee + totalGst, totalStudents: totalStudents,
          byCourse: byCourseList
        });
      });
    });
  }

  /* syncStudentRevenue — auto-upsert Centre Revenue from student_fees.course_fee.
     Called fire-and-forget after h_saveFee/h_deleteFeeRecord. Only acts on 2026-07
     onwards — pre-July months are never auto-overwritten; correcting them goes through
     the explicit reconciliation flow (h_getRevenueDetail + the existing Revision-with-
     reason save), never silently through this function.

     Filters by revenue_month (see migration_revenue_month_column.sql), not created_at —
     this is the actual fix for the root cause behind Kripa's July over-count: a fee
     record entered/edited in July for a student who paid in an earlier month used to get
     counted as July revenue because the old filter used created_at (row-touch time).
     revenue_month is computed once at save time from the first installment's paid date
     (or the full-payment date), so it reflects when the money actually moved. */
  function syncStudentRevenue(counsellor, centre, monthKey, period) {
    var autoMonths = ['2026-07','2026-08','2026-09','2026-10','2026-11','2026-12','2027-01','2027-02','2027-03'];
    if (autoMonths.indexOf(monthKey) < 0) return; // Preserve pre-July manual entries untouched

    var qs = 'recorded_by=eq.' + encodeURIComponent(counsellor) +
             '&centre=eq.'     + encodeURIComponent(centre) +
             '&revenue_month=eq.' + encodeURIComponent(monthKey) +
             '&limit=500';

    // Cross-centre attribution fix: assigned_centre must be the COUNSELLOR'S OWN home
    // centre, not the delivery centre — they're only the same thing for a normal in-territory
    // sale. This used to always write assigned_centre = centre (the delivery centre), which
    // meant assigned_centre and business_centre were identical by construction and the
    // isOtherCentre check downstream (assigned_centre !== business_centre) could never fire.
    // So when e.g. Bianca (home Mumbai) closed a Pune admission, it silently counted as her
    // own designated-centre revenue instead of landing in the "Other Centres" bucket the
    // Revenue tab already has UI for. Look up her real home centre(s) from `users` and only
    // treat this as in-territory if the delivery centre is actually one of them.
    GET('users_public', 'name=eq.' + encodeURIComponent(counsellor) + '&select=centres', function(eUser, userRows) {
      var homeCentres = (!eUser && userRows && userRows.length && userRows[0].centres)
        ? userRows[0].centres.split(',').map(function(c) { return c.trim(); }).filter(Boolean)
        : [];
      // homeCentres[0] (NOT "anywhere in homeCentres") is the counsellor's designated centre
      // for revenue purposes — the exact same value the Revenue tab uses to build their card
      // (designatedCentre = allowedCentres[0] in counselor.html). `centres` is an ACCESS list,
      // not a "home turf" list: it also includes centres granted purely so a counsellor CAN
      // cross-sell there (e.g. Anuradha's Pune access — see grant_pune_access_2026-07-14.sql).
      // Checking "homeCentres.indexOf(centre) >= 0" treated any access-granted centre as home
      // turf, so a real cross-sell (e.g. Anuradha closing a Pune admission) got written with
      // assigned_centre='Pune' instead of 'Mumbai' — and since the portal only ever renders
      // ONE own-centre card per counsellor, keyed to their single designated centre, that row
      // matched neither the Own nor the Other Centre section of her Mumbai card and simply
      // never appeared anywhere. Comparing against homeCentres[0] alone fixes that: any sale
      // outside the designated centre is always an Other-Centre row, regardless of what else
      // is in the access list. If we can't resolve a home centre at all (e.g. Admin entering
      // on someone's behalf, or a name not found in `users`), fall back to the old, safe
      // behaviour of treating the delivery centre as home rather than guessing.
      var designatedCentre = homeCentres.length ? homeCentres[0] : centre;
      var assignedCentre = designatedCentre;

      GET('student_fees', qs, function(e, rows) {
        // Note: previously bailed out entirely when rows.length === 0, which meant that
        // deleting the LAST remaining fee record for a (counsellor, centre, month) left the
        // last-written totals sitting in revenue_monthly_achieved forever, permanently
        // overstating that month's "Achieved" revenue with no way to self-correct. Now we
        // still write through with zeroed totals so a fully-emptied month reads as ₹0, not stale.
        if (e) return;
        rows = rows || [];
        var totalFee = 0, totalGst = 0;
        rows.forEach(function(r) {
          // Reuse parseFeeRow's existing discount-parsing (it already reads discount_amount
          // out of the receipt_no JSON blob correctly — see feeRecordDTO/getRevenueDetail) so
          // this can't drift out of sync with it again. Root cause of the "achieved revenue
          // doesn't reflect the discount" bug found 2026-07-29: this loop summed the RAW,
          // pre-discount course_fee — confirmed live on Vedant Gupta/Lucknow, where a 5%
          // discount (course_fee 165900, discount_amount 8295, real net 157605) was fully
          // saved and correctly shown on the student-level row, but this monthly rollup
          // still counted the undiscounted 165900 toward "Achieved" — overstating every
          // auto-derived Own/Other Centre total (and everything downstream: Revenue
          // Overview, Revenue Breakdown, Centre/Counsellor Standings, targets) by the full
          // discount amount whenever one was ever given, not just for this one record.
          // gst_amount is untouched — it's already computed on the discounted base at save
          // time (verified: 157605 * 18% ≈ 28369, matching the stored value exactly).
          var mapped = parseFeeRow(r);
          var netCourseFee = Number(mapped.course_fee || 0) - Number(mapped.discount_amount || 0);
          totalFee += netCourseFee;
          totalGst += Number(mapped.gst_amount || 0);
        });
        // Misc Charges (manual/diploma replacement costs) and Credit Notes (refunds/
        // overpayment corrections) both blend into this SAME Centre Revenue total rather
        // than being tracked as a separate business_type (2026-08-05, confirmed with
        // Sunil). Folded in here, at the single point every auto-sync AND any future
        // manual resync of this (counsellor, centre, month) combo goes through — not as
        // a separate incremental add/subtract elsewhere — specifically so a future full
        // resync (recomputing from student_fees alone, the same kind of script used
        // repeatedly to fix stale totals throughout this project) can never silently
        // drop these contributions by only reading student_fees.
        GET('misc_charges', qs, function(e2, mcRows) {
          mcRows = mcRows || [];
          var mcFee = 0, mcGst = 0;
          if (!e2) { mcRows.forEach(function(r) { mcFee += Number(r.amount) || 0; mcGst += Number(r.gst_amount) || 0; }); }
          GET('credit_notes', qs, function(e3, cnRows) {
            cnRows = cnRows || [];
            var cnAmt = 0;
            if (!e3) { cnRows.forEach(function(r) { cnAmt += Number(r.amount) || 0; }); }
            var finalFee = totalFee + mcFee - cnAmt;
            var finalGst = totalFee + totalGst + mcFee + mcGst - cnAmt;
            var revRow = {
              month: monthKey, period: period || '2026-27',
              counsellor: counsellor,
              assigned_centre: assignedCentre,
              business_centre: centre,
              business_type: 'Centre Revenue',
              achieved_course_fee: finalFee,
              // achieved_course_fee_gst is treated system-wide (leaderboards, HR/admin dashboards,
              // manual entry via revenueGst()) as the GST-INCLUSIVE total (fee + tax), not the tax
              // amount alone. student_fees.gst_amount is just the tax portion, so it must be added
              // to the fee here — writing totalGst alone silently understated "achieved" revenue
              // for every auto-derived own-centre row (confirmed live: ~74% understated for Jul-26).
              achieved_course_fee_gst: finalGst,
              student_count: rows.length,
              notes: rows.length || mcRows.length || cnRows.length ? 'auto-derived' : 'auto-derived (zeroed — no remaining fee records this month)',
              updated_at: new Date().toISOString()
            };
            POST('revenue_monthly_achieved',
              'on_conflict=month,period,counsellor,business_centre,business_type',
              [revRow], revSyncReport('syncStudentRevenue', revRow));
          });
        });
      });
    });
  }

  /* ──────────────────────────────────────────────────────────────────────────
     Both revenue re-syncs below used to pass `function(){}` — fire-and-forget.
     That is how a counsellor's revenue came to revert to zero twice without a
     single error anywhere: when RLS refused the write (the monthly rollup was
     behind an Admin-only predicate, so every counsellor write was rejected) the
     callback threw the error away, the UI kept showing the typed number until
     the next render, and then the stored value — zero — came back.

     These stay non-blocking: a failed rollup must never fail the save that
     triggered it, because the underlying fee record is already written and
     correct. But it is no longer silent. A refused write now says so in the
     console with the exact key that failed, which is the difference between
     "counsellors say revenue won't save" and a one-line diagnosis.
     ────────────────────────────────────────────────────────────────────────── */
  function revSyncReport(where, revRow) {
    return function (err) {
      if (!err) return;
      try {
        console.error('[revenue] ' + where + ' could not write the monthly rollup for ' +
          [revRow.counsellor, revRow.business_centre, revRow.business_type, revRow.month].join(' / ') +
          ' — the figure on screen will not match what is stored. ' +
          'Most likely cause: the row-level security policy on revenue_monthly_achieved ' +
          'is refusing this session. Underlying record saved; only the rollup failed.', err);
      } catch (x) {}
    };
  }

  /* syncCorporateRevenue — same purpose as syncStudentRevenue just above, but for the new
     corporate_batches table (2026-07-31, per Sunil: corporate training revenue needs a full
     record per batch — company, invoice #, date, associates trained — instead of a single
     flat monthly number with nothing behind it). Recomputes the 'Corporate Programs'
     revenue_monthly_achieved row for a (counsellor, centre, month) from the ACTUAL detailed
     records, the same way student fees drive 'Centre Revenue'. No month restriction (unlike
     syncStudentRevenue's autoMonths guard) — this table has no pre-existing manual entries
     from before auto-sync existed to worry about overwriting; every corporate_batches row
     is new data entered under this feature from the start. */
  function syncCorporateRevenue(counsellor, centre, monthKey, period) {
    var qs = 'recorded_by=eq.' + encodeURIComponent(counsellor) +
             '&centre=eq.'     + encodeURIComponent(centre) +
             '&revenue_month=eq.' + encodeURIComponent(monthKey) +
             '&limit=500';
    GET('corporate_batches', qs, function(e, rows) {
      if (e) return;
      rows = rows || [];
      var totalFee = 0, totalGst = 0, totalAssociates = 0;
      rows.forEach(function(r) {
        totalFee += Number(r.course_fee || 0) - Number(r.discount_amount || 0);
        totalGst += Number(r.gst_amount || 0);
        totalAssociates += Number(r.associates_trained || 0);
      });
      var revRow = {
        month: monthKey, period: period || '2026-27',
        counsellor: counsellor,
        assigned_centre: centre,
        business_centre: centre,
        business_type: 'Corporate Programs',
        achieved_course_fee: totalFee,
        achieved_course_fee_gst: totalFee + totalGst,
        student_count: totalAssociates, // headcount trained, not a "student" in the enrollment sense
        notes: rows.length ? 'auto-derived from corporate_batches' : 'auto-derived (zeroed — no remaining corporate batches this month)',
        updated_at: new Date().toISOString()
      };
      POST('revenue_monthly_achieved',
        'on_conflict=month,period,counsellor,business_centre,business_type',
        [revRow], revSyncReport('syncCorporateRevenue', revRow));
    });
  }

  /* h_getDocTypeSplit — how much of the booked revenue is tax-invoiced and how much is
     still on a Proforma Invoice. 2026-09-18, per instruction.

     WHY THIS EXISTS. The dashboards report BOOKED business — a seat sold is a sale, and a
     counsellor is measured on closing it, not on the customer's instalment schedule. The
     accounts team reports statutory revenue, which follows the tax invoice, and under the
     new rule a tax invoice is only raised once the full payment is in. Both are right; they
     just answer different questions. The two figures will therefore differ by however much
     is part-paid at any moment, and that difference has to be visible and reconcilable on
     demand rather than discovered in a review.

     HOW A RECORD IS CLASSIFIED. doc_type when the record carries one. Records saved before
     the PI change carry none, so they are read against the same rule accounts now apply —
     nothing outstanding means it would be tax-invoiced, an open balance means it would sit
     on a PI. That makes the split meaningful for the whole year today, and it converges on
     the recorded doc_type as new records come through.

     Returns rupee figures EXCLUDING GST, on the same basis as the revenue dashboards
     (course_fee net of discount), so it reconciles against YTD Revenue exactly. */
  /* BILLING — the single place that decides what document a fee record carries.
     Used by h_getDocTypeSplit (the revenue dashboards) and h_getBillingStatus (the
     Revenue Billing tab). Kept in one object deliberately: if the tab and the dashboard
     ever classified a record differently, the tab would be arguing with the number it
     exists to explain. 2026-09-22. */
  var BILLING = {
    // The month Accounts switched to raising a PI until the fee is fully in. Records
    // before this were tax-invoiced at enrolment regardless of balance.
    POLICY_FROM: '2026-09',
    // "PI-72083" and "PI No : PI-72103" are proformas; "BOM/26/INV/87705" and
    // "KOL/26/INV/07408" are tax invoices.
    looksLikePI: function (s) {
      var v = String(s == null ? '' : s).trim().toUpperCase();
      return /^PI([^A-Z0-9]|$)/.test(v) || /\bPI[-\/ ]?\d/.test(v);
    },
    /* Returns 'invoice', 'pi' or 'none' — see the ordering note in h_getDocTypeSplit.
       'none' means no document of any kind has been raised, which is the bucket worth
       chasing; it is NOT the same as "not on PI". */
    /* What the document NUMBER alone says, when it says anything at all.
       Returns 'pi', 'invoice', or null when the number is too vague to call —
       a bare serial, or a stub like "MUM-PI-" with no number after it.

       This exists because doc_type and invoice_number are stored separately and
       can drift apart. A record raised as a PI carries doc_type:'pi'; if somebody
       later types the real tax-invoice number into the fee form or the Invoices
       modal without touching a PI/Invoice dropdown, the stored doc_type stays
       'pi' and the record reads as "awaiting full payment" for ever, even though
       Accounts have invoiced it. Only an UNAMBIGUOUS number may overrule a stored
       doc_type, so a vague edit can never silently reclassify a record. */
    docTypeFromNumber: function (n) {
      var v = String(n == null ? '' : n).trim().toUpperCase();
      if (!v) return null;
      if (BILLING.looksLikePI(v)) return 'pi';
      if (/(^|[^A-Z])INV([^A-Z]|$)|INVOICE/.test(v)) return 'invoice';
      return null;
    },

    statusOf: function (meta, revenueMonth) {
      var docNo = String((meta && meta.invoice_number) || '').trim();
      if (meta && meta.doc_type) {
        /* An unambiguous number overrules a doc_type that was set automatically:
           it is the later, more concrete evidence, and the drift above is
           otherwise invisible and permanent.

           It does NOT overrule doc_type_manual — a human who deliberately chose
           PI or Tax Invoice may be sitting on a number field that simply has not
           caught up (a tax invoice raised while the old PI number is still in the
           box). Guessing against them would move real money between the headline
           figures on nothing better than a stale string. Those records are
           corrected by re-picking the type, not inferred around. */
        if (!meta.doc_type_manual) {
          var byNumber = BILLING.docTypeFromNumber(docNo);
          if (byNumber && byNumber !== meta.doc_type) return byNumber;
        }
        return meta.doc_type === 'pi' ? 'pi' : 'invoice';
      }
      if (docNo) return BILLING.looksLikePI(docNo) ? 'pi' : 'invoice';
      if (String(revenueMonth || '') < BILLING.POLICY_FROM) return 'invoice';
      return (Number(meta && meta.outstanding) || 0) >= 1 ? 'none' : 'invoice';
    }
  };

  /* h_getBillingStatus — the Revenue Billing tab.
     Every fee record in the window, labelled with the document actually raised against it,
     so the gap between booked revenue and what Accounts have invoiced is a list of names
     rather than an argument about totals.

     Scoping mirrors h_cashfreeList exactly: identity is re-read from the users table by
     name rather than trusted from the client, so no browser can widen its own scope.
     Admins, managers and holders of billing_all_centres (Bianca, Anuradha, Omkar Kadam)
     see every centre; everyone else sees their own centres plus their cross-sells. */
  function h_getBillingStatus(p, cb) {
    var fromMonth = p.fromMonth || '2026-04';
    var toMonth = p.toMonth || '2027-03';
    var qs = 'select=*&revenue_month=gte.' + encodeURIComponent(fromMonth) +
             '&revenue_month=lte.' + encodeURIComponent(toMonth) + '&limit=5000';
    if (p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);

    GET('student_fees', qs, function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }

      var build = function (feeRows, corpRows) {
        var out = [], totals = { invoice: { amount: 0, count: 0 }, pi: { amount: 0, count: 0 },
                                 none: { amount: 0, count: 0 } };
        (feeRows || []).forEach(function (r) {
          var m = parseFeeRow(r, [], []);
          var booked = (Number(m.course_fee) || 0) - (Number(m.discount_amount) || 0);
          if (!booked) return;
          var st = BILLING.statusOf(m, r.revenue_month);
          totals[st].amount += booked; totals[st].count++;
          out.push({
            studentId: r.student_id, batchCode: r.batch_code, centre: r.centre,
            counsellor: r.recorded_by || '', booked: booked,
            netPayable: Number(m.net_payable) || 0,
            collected: Number(m.collected) || 0,
            outstanding: Number(m.outstanding) || 0,
            status: st, docNumber: String(m.invoice_number || '').trim(),
            // The uploaded invoice/PI itself, when one was attached on the fee form, so the
            // tab can open the actual document rather than just quote its number.
            docFileUrl: String(m.invoice_file_url || '').trim(),
            docDate: m.invoice_date || '',
            docTypeRecorded: m.doc_type || '', since: r.revenue_month || ''
          });
        });
        // Oldest first — age is what makes a row urgent.
        out.sort(function (a, b) { return String(a.since).localeCompare(String(b.since)); });

        var corporate = (corpRows || []).map(function (r) {
          var booked = (Number(r.course_fee) || 0) - (Number(r.discount_amount) || 0);
          var docNo = String(r.invoice_number || '').trim();
          return { company: r.company_name || '', centre: r.centre || '',
                   counsellor: r.recorded_by || '', booked: booked,
                   associates: Number(r.associates_trained) || 0,
                   status: docNo ? (BILLING.looksLikePI(docNo) ? 'pi' : 'invoice') : 'none',
                   docNumber: docNo, since: r.revenue_month || '' };
        }).sort(function (a, b) { return String(a.since).localeCompare(String(b.since)); });

        /* The id goes into the query exactly as stored — uppercasing it here would miss any
           student_id carrying letters, since PostgREST's in.() is case-sensitive. Only the
           lookup KEY is uppercased, to survive case drift between the two tables. */
        var seen = {}, list = [];
        out.forEach(function (x) {
          var raw = String(x.studentId || '').trim();
          var k = raw.toUpperCase();
          if (raw && !seen[k]) { seen[k] = 1; list.push('"' + raw.replace(/"/g, '') + '"'); }
        });
        var reply = function (byId) {
          out.forEach(function (x) { x.studentName = byId[String(x.studentId).trim().toUpperCase()] || x.studentId; });
          cb(null, { status: 'ok', fromMonth: fromMonth, toMonth: toMonth,
                     rows: out, totals: totals, corporate: corporate });
        };
        if (!list.length) { reply({}); return; }
        // students carries student_id and name only — asking for a column it does not have
        // fails the whole request and silently drops every name back to the bare id.
        GET('students', 'student_id=in.(' + list.join(',') + ')&select=student_id,name', function (eS, sRows) {
          var byId = {};
          (eS ? [] : (sRows || [])).forEach(function (s) {
            if (s && s.name) byId[String(s.student_id).trim().toUpperCase()] = s.name;
          });
          reply(byId);
        });
      };

      var withCorporate = function (feeRows) {
        var cq = 'select=*&revenue_month=gte.' + encodeURIComponent(fromMonth) +
                 '&revenue_month=lte.' + encodeURIComponent(toMonth) + '&limit=2000';
        if (p.centre) cq += '&centre=eq.' + encodeURIComponent(p.centre);
        GET('corporate_batches', cq, function (eC, cRows) {
          var corp = eC ? [] : (cRows || []);
          if (p.scopeCounsellors) {
            corp = corp.filter(function (r) { return p.scopeCounsellors[String(r.recorded_by || '').toLowerCase()]; });
          }
          build(feeRows, corp);
        });
      };

      var all = rows || [];
      var actor = String(p.actorName || p.counsellorName || '').trim();
      if (!actor || p.isAdmin === true || p.isAdmin === 'true') { withCorporate(all); return; }
      GET('users_public', 'name=eq.' + encodeURIComponent(actor) + '&select=name,role,centres,permissions', function (eU, uRows) {
        var u = (uRows || [])[0];
        var perms = (u && u.permissions) || {};
        var isPrivileged = !!(u && (u.role === 'Admin' || u.role === 'Manager')) ||
                           perms.billing_all_centres === true;
        if (!u || isPrivileged) { withCorporate(all); return; }
        var norm = function (s) { return String(s == null ? '' : s).trim().toLowerCase(); };
        var mine = String(u.centres || '').split(',').map(norm).filter(Boolean);
        // Own centres, plus any record this counsellor entered themselves (their
        // cross-sell at someone else's centre).
        var out = all.filter(function (r) {
          return mine.indexOf(norm(r.centre)) >= 0 || norm(r.recorded_by) === norm(actor);
        });
        p.scopeCounsellors = {}; p.scopeCounsellors[norm(actor)] = 1;
        withCorporate(out);
      });
    });
  }

  /* h_saveBillingDocNumber — record the document number against one fee record, from the
     Revenue Billing tab, without pushing the whole fee form through h_saveFee. Touches
     two fields inside the receipt_no JSON and nothing else, so it cannot disturb
     instalments, discounts or revenue month. 2026-09-22. */
  function h_saveBillingDocNumber(p, cb) {
    if (!p.studentId || !p.batchCode) { cb(null, { status: 'error', reason: 'Missing student or batch.' }); return; }
    var docNo = String(p.docNumber || '').trim();
    if (!docNo) { cb(null, { status: 'error', reason: 'Enter the document number.' }); return; }
    var docType = String(p.docType || '').toLowerCase() === 'pi' ? 'pi' : 'invoice';
    // Guard against the commonest slip: a PI number filed as an invoice, or the reverse.
    if (BILLING.looksLikePI(docNo) !== (docType === 'pi')) {
      cb(null, { status: 'error', reason: docType === 'pi'
        ? 'That does not look like a PI number. Choose Tax Invoice, or correct the number.'
        : 'That looks like a PI number. Choose Proforma (PI), or correct the number.' });
      return;
    }
    var q = 'student_id=eq.' + encodeURIComponent(p.studentId) +
            '&batch_code=eq.' + encodeURIComponent(p.batchCode);
    GET('student_fees', q + '&select=*', function (e, rows) {
      var row = (rows || [])[0];
      if (e || !row) { cb(null, { status: 'error', reason: 'Fee record not found.' }); return; }
      var meta = {};
      try { meta = JSON.parse(row.receipt_no || '{}') || {}; } catch (x) { meta = {}; }
      meta.invoice_number = docNo;
      meta.doc_type = docType;
      meta.doc_type_manual = true;
      PATCH('student_fees', 'id=eq.' + encodeURIComponent(row.id), {
        receipt_no: JSON.stringify(meta)
      }, function (e2) {
        cb(null, e2 ? { status: 'error', reason: String(e2) } : { status: 'ok', docNumber: docNo, docType: docType });
      });
    });
  }

  /* ═════════════════════════════════════════════════════════════════════════
     BOOKED / INVOICED / COLLECTED, BY MONTH

     Why this exists. September 2026 was reported upward as ₹62.49L and later
     read ₹55.95L on the same screen. Reconciling the two by hand took a
     database session, and the answer was not an arithmetic bug: one number was
     being asked to answer three different questions.

       Booked     — the month the sale is filed under (revenue_month). A seat
                    sold is a sale and the counsellor is measured on closing it,
                    not on the customer's instalment schedule. This is the
                    figure every other screen totals and the one reported upward.
       Invoiced   — the month the tax invoice was raised (invoice_date). What
                    accounts recognises. Under the current invoicing rule this
                    routinely trails the booking by weeks.
       Collected  — the month the money actually arrived (payment_date). Cash,
                    including instalments against admissions closed earlier.

     All three are real and they are SUPPOSED to differ. The danger is only ever
     quoting one of them without saying which.

     The second half of this is the misfiling check. Booked is the one field a
     human sets by hand, so it is the one that can be wrong. Nisha Malik and
     Vinothas Marx both closed and paid in September but were filed to October
     because their invoice was raised in October — ₹3,71,800 that silently left
     the September figure after it had already been reported. `misfiled` lists
     exactly those rows: money in one month, filed to another.
     ═════════════════════════════════════════════════════════════════════════ */
  async function h_getRevenueBasisByMonth(p, cb) {
    function getP(table, qs) {
      return new Promise(function (resolve) {
        GET(table, qs, function (err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    function monthOf(d) {
      if (!d) return '';
      var s = String(d);
      return /^\d{4}-\d{2}/.test(s) ? s.slice(0, 7) : '';
    }
    /* Only the fields this needs are read out of the receipt_no blob; a
       malformed one must not take the whole report down with it. */
    function meta(r) {
      var raw = r.receipt_no || '';
      if (!raw || String(raw).trim().indexOf('{') !== 0) return {};
      try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
    }

    try {
      var from = String(p.fromMonth || '2026-04');
      var to   = String(p.toMonth   || '2027-03');

      var res = await Promise.all([
        getP('student_fees', 'select=student_id,batch_code,centre,recorded_by,course_fee,' +
             'payment_date,revenue_month,receipt_no,created_at&limit=20000'),
        getP('corporate_batches', 'select=company_name,centre,recorded_by,course_fee,' +
             'discount_amount,invoice_date,revenue_month,created_at&limit=2000'),
        getP('students', 'select=student_id,name&limit=20000')
      ]);
      var fees = res[0], corp = res[1], studs = res[2];
      var nameOf = {};
      studs.forEach(function (s2) { nameOf[s2.student_id] = s2.name; });

      var months = {};
      function slot(m) {
        if (!m || m < from || m > to) return null;
        if (!months[m]) months[m] = {
          month: m,
          booked: 0, invoiced: 0, collected: 0,
          bookedCount: 0, invoicedCount: 0, collectedCount: 0,
          corporateBooked: 0,
          misfiled: [],
          pending: []
        };
        return months[m];
      }

      fees.forEach(function (r) {
        var m = meta(r);
        var net = Number(r.course_fee || 0) - Number(m.discount_amount || 0);
        if (!isFinite(net)) net = 0;

        var payM = monthOf(r.payment_date);
        var invM = monthOf(m.invoice_date);
        var bkM  = monthOf(r.revenue_month) || String(r.revenue_month || '').slice(0, 7);

        var b = slot(bkM);  if (b) { b.booked    += net; b.bookedCount++; }
        /* Booked with no invoice date: the records behind "Awaiting invoice". Named,
           so the figure can be chased (2026-10-23). An invoice number with no date is
           flagged separately - the invoice may exist but the date was never entered. */
        if (b && !invM) {
          b.pending.push({
            kind: 'student', studentId: r.student_id, name: nameOf[r.student_id] || r.student_id,
            batchCode: r.batch_code || '', centre: r.centre || '', recordedBy: r.recorded_by || '',
            net: Math.round(net), paymentDate: r.payment_date || '',
            createdAt: String(r.created_at || '').slice(0, 10),
            invoiceNumber: String(m.invoice_number || '').trim()
          });
        }
        var i = slot(invM); if (i) { i.invoiced  += net; i.invoicedCount++; }
        var c = slot(payM); if (c) { c.collected += net; c.collectedCount++; }

        /* The money landed in one month and the sale is filed in another. Listed
           against the month the MONEY arrived, because that is the month whose
           reported figure is short by this amount. */
        if (payM && bkM && payM !== bkM && c) {
          c.misfiled.push({
            studentId: r.student_id, name: nameOf[r.student_id] || r.student_id,
            centre: r.centre || '', recordedBy: r.recorded_by || '',
            net: Math.round(net),
            paidMonth: payM, bookedMonth: bkM, invoiceMonth: invM,
            paymentDate: r.payment_date || '', invoiceDate: m.invoice_date || ''
          });
        }
      });

      /* Corporate carries an invoice date and a filed month but no payment date,
         so it contributes to collected on its invoice date rather than being
         silently absent from that column. */
      corp.forEach(function (r) {
        var net = Number(r.course_fee || 0) - Number(r.discount_amount || 0);
        if (!isFinite(net)) net = 0;
        var invM = monthOf(r.invoice_date);
        var bkM  = monthOf(r.revenue_month) || String(r.revenue_month || '').slice(0, 7);
        var i = slot(invM);
        if (i) { i.invoiced += net; i.invoicedCount++; i.collected += net; i.collectedCount++; }
        var b = slot(bkM);
        if (b) { b.booked += net; b.bookedCount++; b.corporateBooked += net; }
        if (b && !invM) {
          b.pending.push({
            kind: 'corporate', studentId: '', name: r.company_name || 'Corporate batch', batchCode: '',
            centre: r.centre || '', recordedBy: r.recorded_by || '', net: Math.round(net),
            paymentDate: '', createdAt: String(r.created_at || '').slice(0, 10), invoiceNumber: ''
          });
        }
      });

      var rows = Object.keys(months).sort().map(function (k) {
        var x = months[k];
        x.booked    = Math.round(x.booked);
        x.invoiced  = Math.round(x.invoiced);
        x.collected = Math.round(x.collected);
        /* How much of this month's money is filed to a different month — the
           number that explains a figure moving after it was reported. */
        x.misfiledTotal = x.misfiled.reduce(function (t, r) { return t + r.net; }, 0);
        /* Was booked - invoiced, which nets out invoices raised this month for sales
           booked in another month, so it could understate what is actually pending.
           Now the sum of the records that have no invoice date (2026-10-23). */
        x.awaitingInvoice = x.pending.reduce(function (t, r) { return t + r.net; }, 0);
        x.pending.sort(function (a, b2) { return String(a.createdAt).localeCompare(String(b2.createdAt)); });
        x.misfiled.sort(function (a, b2) { return b2.net - a.net; });
        return x;
      });

      cb(null, { status: 'ok', fromMonth: from, toMonth: to, months: rows });
    } catch (err) {
      cb(null, { status: 'error', reason: String(err && err.message || err) });
    }
  }

  function h_getDocTypeSplit(p, cb) {
    var fromMonth = p.fromMonth || '2026-04';
    var toMonth = p.toMonth || '2027-03';
    var qs = 'select=*&revenue_month=gte.' + encodeURIComponent(fromMonth) +
             '&revenue_month=lte.' + encodeURIComponent(toMonth) + '&limit=5000';
    if (p.counsellor) qs += '&recorded_by=eq.' + encodeURIComponent(p.counsellor);
    if (p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    GET('student_fees', qs, function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var PI_POLICY_FROM = BILLING.POLICY_FROM;
      var looksLikePI = BILLING.looksLikePI;
      var out = { booked: 0, taxInvoiced: 0, pi: 0, piCount: 0, invoiceCount: 0, recorded: 0,
                  fromDocNumber: 0, preChange: 0, inferred: 0, noDoc: 0 };
      var piList = [];
      (rows || []).forEach(function (r) {
        var m = parseFeeRow(r, [], []);
        var rev = (Number(m.course_fee) || 0) - (Number(m.discount_amount) || 0);
        if (!rev) return;
        /* HOW A RECORD IS CLASSIFIED — in order of how much the evidence is worth.

           1. An explicit doc_type, captured by the dropdown since Sept 2026. Settled.
           2. Failing that, the document number itself, which says what it is: "PI-72083"
              is a proforma, "BOM/26/INV/87705" is a tax invoice. This beats any inference
              from the balance and is the reason the PI figure was overstated before — ten
              May-to-Aug records carrying real INV numbers were being read as PIs purely
              because a balance was open.
           3. Failing that, the month. Before Sept 2026 Accounts raised the tax invoice at
              enrolment whether or not the fee was in, so a part-paid record from that era
              is still tax-invoiced. Reading an open balance as a PI was only ever valid
              under the policy that ran from 2026-09-17, and accounts dropped it again on
              2026-09-28 — they now invoice on partial payment as well. The balance is
              therefore weak evidence at both ends of a narrow window.
           4. Only then, for a Sept-onwards record with nothing else to go on, the balance.
              What this branch really identifies is a record with NO document of any kind,
              which is why the amount is carried separately as noDoc and shown as its own
              bucket in Revenue Billing — that reading survives the SOP change intact.

           The threshold is a rupee, not zero: a few records carry sub-rupee rounding
           residue that is not an outstanding balance in any meaningful sense. 2026-09-18. */
        var isPI;
        var docNo = String(m.invoice_number || '').trim();
        if (m.doc_type) { isPI = (m.doc_type === 'pi'); out.recorded++; }
        else if (docNo) { isPI = looksLikePI(docNo); out.fromDocNumber++; }
        else if (String(r.revenue_month || '') < PI_POLICY_FROM) { isPI = false; out.preChange++; }
        else {
          isPI = (Number(m.outstanding) || 0) >= 1; out.inferred++;
          // No document of any kind has been raised. The dashboard counts these with the
          // PIs — both are "not yet in Accounts' books" — but the amount is carried
          // separately so the split can say so, and so it reconciles against the Revenue
          // Billing tab, which shows them as their own third bucket.
          if (isPI) out.noDoc += rev;
        }
        out.booked += rev;
        if (isPI) {
          out.pi += rev; out.piCount++;
          // The students behind the PI figure — this is what makes it a follow-up list for
          // a counsellor rather than an accounting note they can do nothing about.
          piList.push({ studentId: r.student_id, batchCode: r.batch_code, centre: r.centre,
                        revenue: rev, outstanding: Number(m.outstanding) || 0,
                        netPayable: Number(m.net_payable) || 0, collected: Number(m.collected) || 0,
                        docNumber: m.invoice_number || '', since: r.revenue_month || '' });
        }
        else { out.taxInvoiced += rev; out.invoiceCount++; }
      });
      var reply = function (list) {
        cb(null, { status: 'ok', fromMonth: fromMonth, toMonth: toMonth,
                   booked: out.booked, taxInvoiced: out.taxInvoiced, pi: out.pi,
                   piCount: out.piCount, invoiceCount: out.invoiceCount,
                   recordedDocType: out.recorded, fromDocNumber: out.fromDocNumber,
                   preChangeAssumed: out.preChange, inferredFromBalance: out.inferred, noDoc: out.noDoc,
                   corporate: out.corp, headline: out.headline, variance: out.variance,
                   piStudents: list });
      };

      /* CORPORATE PROGRAMMES
         Corporate business is revenue like any other, so it belongs in this split — but it
         is booked differently. There is no student fee record behind it, and the Apr/May
         rows pre-date the corporate-batch feature entirely, so they exist only as typed
         monthly figures with no document behind them at all.

         So corporate is measured from both ends. The TOTAL comes from the typed monthly
         rows, which are what the headline is built from, so the split can never drift away
         from the number above it. The PI portion is measured from the corporate batch
         records, where the invoice number tells us plainly which are proforma (PI-72484)
         and which are real tax invoices (KOL/26/INV/07408). Tax-invoiced is then the
         remainder, which is the right default: a corporate row with no PI marker against
         it has been invoiced. 2026-09-18. */
      var finishCorporate = function () {
        // Oldest first — the ones worth chasing are the ones that have been open longest.
        piList.sort(function (a, b) { return String(a.since).localeCompare(String(b.since)); });
        var ids = piList.filter(function (x) { return x.kind !== 'corporate' && x.studentId; })
                        .map(function (x) { return '"' + String(x.studentId).replace(/"/g, '') + '"'; });
        if (!ids.length) { reply(piList); return; }
        GET('students', 'student_id=in.(' + ids.join(',') + ')&select=student_id,name', function (eS, sRows) {
          var byId = {};
          (eS ? [] : (sRows || [])).forEach(function (s) { byId[String(s.student_id).toUpperCase()] = s.name; });
          piList.forEach(function (x) {
            if (x.kind === 'corporate') return;
            x.studentName = byId[String(x.studentId).toUpperCase()] || x.studentId;
          });
          reply(piList);
        });
      };

      var mq = 'select=business_type,achieved_course_fee&month=gte.' + encodeURIComponent(fromMonth) +
               '&month=lte.' + encodeURIComponent(toMonth) + '&limit=5000';
      if (p.counsellor) mq += '&counsellor=eq.' + encodeURIComponent(p.counsellor);
      if (p.centre) mq += '&business_centre=eq.' + encodeURIComponent(p.centre);
      GET('revenue_monthly_achieved', mq, function (eM, mRows) {
        var corpTotal = 0, centreTyped = 0;
        (eM ? [] : (mRows || [])).forEach(function (r) {
          var v = Number(r.achieved_course_fee) || 0;
          if (String(r.business_type || '').toLowerCase().indexOf('corporate') >= 0) corpTotal += v;
          else centreTyped += v;
        });

        var cq = 'select=*&revenue_month=gte.' + encodeURIComponent(fromMonth) +
                 '&revenue_month=lte.' + encodeURIComponent(toMonth) + '&limit=2000';
        if (p.counsellor) cq += '&recorded_by=eq.' + encodeURIComponent(p.counsellor);
        if (p.centre) cq += '&centre=eq.' + encodeURIComponent(p.centre);
        GET('corporate_batches', cq, function (eC, cRows) {
          var corpPI = 0, corpPICount = 0, corpTracked = 0;
          (eC ? [] : (cRows || [])).forEach(function (r) {
            var rev = (Number(r.course_fee) || 0) - (Number(r.discount_amount) || 0);
            if (!rev) return;
            corpTracked += rev;
            if (!looksLikePI(r.invoice_number)) return;
            corpPI += rev; corpPICount++;
            piList.push({ kind: 'corporate', studentId: '', batchCode: '',
                          studentName: r.company_name || 'Corporate programme',
                          centre: r.centre || '', revenue: rev,
                          // Corporate has no payment tracking, so the whole amount is
                          // treated as open. The UI labels it so nobody reads it as a
                          // measured balance.
                          outstanding: rev, netPayable: rev, collected: 0,
                          docNumber: r.invoice_number || '', since: r.revenue_month || '' });
          });
          // Never let the PI portion exceed the typed total for corporate; if the batch
          // records have run ahead of the monthly rows, trust the batch records.
          var corpBase = Math.max(corpTotal, corpPI);
          var corpInvoiced = Math.max(0, corpBase - corpPI);

          out.booked += corpBase;
          out.pi += corpPI; out.piCount += corpPICount;
          out.taxInvoiced += corpInvoiced;
          out.corp = { total: corpBase, pi: corpPI, taxInvoiced: corpInvoiced,
                       piCount: corpPICount, untracked: Math.max(0, corpBase - corpTracked) };
          // The headline the dashboard shows, so the UI can state any drift rather than
          // leave it to be found with a calculator.
          out.headline = centreTyped + corpTotal;
          out.variance = out.booked - out.headline;
          finishCorporate();
        });
      });
    });
  }


  /* ══════════════════════════════════════════════════════════════════════
     CORPORATE / RTT PARTICIPANTS
     ──────────────────────────────────────────────────────────────────────
     corporate_batches carried only a headcount, so there was no way to
     issue a certificate to anybody. This is the roster behind that number.

     Two kinds of programme, set per batch:
       participation  RTT, seminars — the certificate follows attendance,
                      nothing academic is recorded or required.
       tested         MBMG — a four-day programme with one weekly test and
                      one final practical, both compulsory, 60% to qualify.

     No fee, attendance or diploma machinery touches these people: they are
     the client's associates, not IGI students, and were never counted as
     enrolments (see the corporate/student split in the monthly summary).
     ══════════════════════════════════════════════════════════════════════ */

  /* City -> State. Typing a city fills the state in; it stays editable, and an
     unknown city simply leaves it for the counsellor. Covers the cities IGI
     actually trains in plus the larger metros their clients staff from. */
  var CITY_STATE = {
    'mumbai':'Maharashtra','navi mumbai':'Maharashtra','thane':'Maharashtra','pune':'Maharashtra',
    'nagpur':'Maharashtra','nashik':'Maharashtra','aurangabad':'Maharashtra','kolhapur':'Maharashtra',
    'solapur':'Maharashtra','dombivali':'Maharashtra','kalyan':'Maharashtra',
    'delhi':'Delhi','new delhi':'Delhi',
    'gurgaon':'Haryana','gurugram':'Haryana','faridabad':'Haryana','karnal':'Haryana','panipat':'Haryana',
    'noida':'Uttar Pradesh','ghaziabad':'Uttar Pradesh','lucknow':'Uttar Pradesh','kanpur':'Uttar Pradesh',
    'varanasi':'Uttar Pradesh','agra':'Uttar Pradesh','meerut':'Uttar Pradesh','prayagraj':'Uttar Pradesh',
    'allahabad':'Uttar Pradesh','bareilly':'Uttar Pradesh','gorakhpur':'Uttar Pradesh',
    'kolkata':'West Bengal','howrah':'West Bengal','siliguri':'West Bengal','durgapur':'West Bengal',
    'asansol':'West Bengal','darjeeling':'West Bengal',
    'chennai':'Tamil Nadu','coimbatore':'Tamil Nadu','madurai':'Tamil Nadu','salem':'Tamil Nadu',
    'tiruchirappalli':'Tamil Nadu','trichy':'Tamil Nadu','tirupur':'Tamil Nadu','erode':'Tamil Nadu',
    'bangalore':'Karnataka','bengaluru':'Karnataka','mysore':'Karnataka','mysuru':'Karnataka',
    'mangalore':'Karnataka','mangaluru':'Karnataka','hubli':'Karnataka','belgaum':'Karnataka',
    'hyderabad':'Telangana','secunderabad':'Telangana','warangal':'Telangana','karimnagar':'Telangana',
    'visakhapatnam':'Andhra Pradesh','vizag':'Andhra Pradesh','vijayawada':'Andhra Pradesh',
    'guntur':'Andhra Pradesh','tirupati':'Andhra Pradesh','nellore':'Andhra Pradesh',
    'ahmedabad':'Gujarat','surat':'Gujarat','vadodara':'Gujarat','baroda':'Gujarat','rajkot':'Gujarat',
    'bhavnagar':'Gujarat','jamnagar':'Gujarat','gandhinagar':'Gujarat','bhuj':'Gujarat',
    'jaipur':'Rajasthan','jodhpur':'Rajasthan','udaipur':'Rajasthan','kota':'Rajasthan',
    'ajmer':'Rajasthan','bikaner':'Rajasthan',
    'bhopal':'Madhya Pradesh','indore':'Madhya Pradesh','gwalior':'Madhya Pradesh','jabalpur':'Madhya Pradesh',
    'ujjain':'Madhya Pradesh',
    'patna':'Bihar','gaya':'Bihar','muzaffarpur':'Bihar','bhagalpur':'Bihar',
    'ranchi':'Jharkhand','jamshedpur':'Jharkhand','dhanbad':'Jharkhand','bokaro':'Jharkhand',
    'bhubaneswar':'Odisha','cuttack':'Odisha','rourkela':'Odisha','puri':'Odisha',
    'raipur':'Chhattisgarh','bhilai':'Chhattisgarh','bilaspur':'Chhattisgarh',
    'chandigarh':'Chandigarh',
    'ludhiana':'Punjab','amritsar':'Punjab','jalandhar':'Punjab','patiala':'Punjab','mohali':'Punjab',
    'kochi':'Kerala','cochin':'Kerala','thiruvananthapuram':'Kerala','trivandrum':'Kerala',
    'kozhikode':'Kerala','calicut':'Kerala','thrissur':'Kerala','kollam':'Kerala','kannur':'Kerala',
    'guwahati':'Assam','dibrugarh':'Assam','silchar':'Assam',
    'dehradun':'Uttarakhand','haridwar':'Uttarakhand','rishikesh':'Uttarakhand',
    'shimla':'Himachal Pradesh','dharamshala':'Himachal Pradesh',
    'srinagar':'Jammu and Kashmir','jammu':'Jammu and Kashmir',
    'panaji':'Goa','panjim':'Goa','margao':'Goa','vasco da gama':'Goa',
    'agartala':'Tripura','imphal':'Manipur','shillong':'Meghalaya','aizawl':'Mizoram',
    'kohima':'Nagaland','itanagar':'Arunachal Pradesh','gangtok':'Sikkim','puducherry':'Puducherry',
    'pondicherry':'Puducherry'
  };

  function stateForCity(city) {
    var k = String(city == null ? '' : city).trim().toLowerCase().replace(/\s+/g, ' ');
    return CITY_STATE[k] || '';
  }

  /* Whether a tested participant has qualified. Both marks are compulsory, so a
     missing one is "not yet decided" rather than a fail — the same treatment a
     missing weekly gets in buildDiplomaRow. */
  function corpParticipantResult(batch, p) {
    /* RTT conducts no tests, so there are no marks to judge a certificate on and
       everyone on the roster qualifies. Corporate takes one weekly and one final,
       both compulsory, averaged against pass_pct.
       Fees are not consulted in either branch and must never be: the client company
       pays for the programme, so an unpaid invoice is a matter between IGI and the
       company, never a reason to withhold an associate's certificate. */
    if (String(batch && batch.programme_type || '') === 'RTT'
        || (!batch.programme_type && String(batch && batch.assessment_mode) !== 'tested')) {
      return { tested: false, avg: null, passed: true, pending: false };
    }
    var w = p.weekly_pct, f = p.final_pct;
    if (w === null || w === undefined || w === '' || f === null || f === undefined || f === '') {
      return { tested: true, avg: null, passed: false, pending: true };
    }
    var avg = (Number(w) + Number(f)) / 2;
    var bar = Number(batch.pass_pct) || 60;
    return { tested: true, avg: Math.round(avg * 10) / 10, passed: avg >= bar, pending: false };
  }

  function h_corpGetParticipants(p, cb) {
    if (!p.batchId) { cb(null, { status: 'error', reason: 'missing_batch' }); return; }
    GET('corporate_batches', 'id=eq.' + encodeURIComponent(p.batchId), function (e1, bRows) {
      var batch = bRows && bRows[0];
      if (e1 || !batch) { cb(null, { status: 'error', reason: 'batch_not_found' }); return; }
      GET('corporate_participants', 'corporate_batch_id=eq.' + encodeURIComponent(p.batchId) +
          '&order=participant_name.asc', function (e2, rows) {
        var list = (rows || []).map(function (r) {
          var res = corpParticipantResult(batch, r);
          return {
            id: r.id, participantId: r.participant_id || '',
            name: r.participant_name, designation: r.designation || '',
            branch: r.branch || '', city: r.city || '', state: r.state || '',
            mobile: r.mobile || '', email: r.email || '',
            weeklyPct: r.weekly_pct, finalPct: r.final_pct,
            daysAttended: r.days_attended,
            tested: res.tested, avg: res.avg, passed: res.passed, pending: res.pending,
            certificateNo: r.certificate_no || '', certificateUrl: r.certificate_url || '',
            releasedAt: r.released_at, releasedBy: r.released_by || ''
          };
        });
        cb(null, {
          status: 'ok',
          batch: {
            id: batch.id, companyName: batch.company_name, centre: batch.centre,
            /* Corporate/RTT participants carry their own ID, not a student ID:
               student IDs belong to individually enrolled IGI students. The code is
               assigned by the corporate_batches_code trigger (RTT for participation
               programmes, COR for tested ones) and participant IDs hang off it. */
            batchCode: batch.batch_code || '',
            programmeType: batch.programme_type || (String(batch.assessment_mode) === 'tested' ? 'Corporate' : 'RTT'),
            assessmentMode: batch.assessment_mode || 'participation',
            passPct: Number(batch.pass_pct) || 60,
            trainingDays: Number(batch.training_days) || 1,
            /* Training dates are typed in when the batch is created. They are NOT derived from
               revenue_month or invoice_date: revenue_month is the month the fee was booked, which
               on a multi-day programme straddling a month boundary is the wrong answer. Anything
               shown to the client dates the programme from these two fields and nothing else. */
            trainingStart: batch.training_start || '',
            trainingEnd: batch.training_end || '',
            associatesTrained: batch.associates_trained || 0,
            locationClient: batch.location_client || '', revenueMonth: batch.revenue_month || ''
          },
          participants: list,
          counts: {
            onRoster: list.length,
            headcount: batch.associates_trained || 0,
            released: list.filter(function (x) { return !!x.releasedAt; }).length,
            eligible: list.filter(function (x) { return x.passed && !x.pending; }).length
          }
        });
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     CORPORATE REPORTING OFF A *TEACHING* BATCH

     Corporate work runs on two tracks that nothing joins:

       corporate_batches  — the revenue record. Carries the fee, the invoice and a
                            hand-typed headcount. Its corporate_participants roster
                            is, as of Oct 2026, empty for all seven rows.
       batches/students   — the ordinary teaching pipeline. This is where corporate
                            cohorts are actually enrolled, attended and marked.

     MUM-COR-OCT26 is the case in point: 20 enrolled students, attendance taken,
     instructor assigned — and no corporate_batches row at all. Asking counsellors
     to retype those 20 (or GIVA's 287) into a second roster is duplicate data
     entry of people the system already knows about, so the client report reads
     the teaching track directly.

     These two handlers return the SAME shape h_corpGetParticipants returns, so
     assets/corp-report.js renders either source without knowing the difference.
     ════════════════════════════════════════════════════════════════════════ */

  /* Which teaching batches are corporate work. Course name first (that is what the
     counsellor actually picks), with a batch-code fallback so a corporate cohort
     filed under some other course name still appears rather than silently going
     missing — the failure mode that started this. */
  var CORP_COURSES = ['corporate programs', 'corporate program', 'seminars', 'seminar',
                      'retail technical training', 'rtt'];
  function isCorporateTeachingBatch(row) {
    var course = String(row.course || '').trim().toLowerCase();
    if (CORP_COURSES.indexOf(course) !== -1) return true;
    var code = String(row.batch_code || '').toUpperCase();
    return /-COR-|-RTT-|-SEM-/.test(code);
  }

  /* What KIND of programme this is, for the client's copy.

     Read from the batch code and course, NOT from whether any tests happen to be
     set up. Those are two different questions: MUM-COR-OCT26 is a Corporate
     programme that has no assessments entered yet, and deriving the label from
     the marks made its report announce itself as "Retail Technical Training" to
     a corporate client. assessmentMode still answers the marks question. */
  function corpProgrammeType(row) {
    var code = String(row.batch_code || '').toUpperCase();
    var course = String(row.course || '').toLowerCase();
    if (/-SEM-/.test(code) || course.indexOf('seminar') !== -1) return 'Seminar';
    if (/-RTT-/.test(code) || course.indexOf('retail technical') !== -1 || course === 'rtt') return 'RTT';
    return 'Corporate';
  }

  /* ── Who the client is ────────────────────────────────────────────────────
     A teaching batch records the course, the people and the dates, but not the
     company that sent them: that lives only on the revenue record, and the two
     tracks are not linked.

     It is, however, usually sitting in plain sight in IGI's own student IDs.
     Every participant on MUM-COR-OCT26 is enrolled as "MBMG 4 44468" — the
     client's name, their batch number, then the roll. So read the client off the
     leading tokens the whole cohort shares, drop any trailing number (the batch
     counter, not part of the name), and require every single student to agree.

     This is derived from IGI's own records, never invented, and it is offered as
     a PREFILL the counsellor can see and overwrite before the report is issued —
     not stamped silently onto a document addressed to that company. A batch whose
     IDs are bare numbers (MUM-COR-MAY26: "7223", "7236") yields nothing, which is
     the correct answer rather than a guess. */
  function corpClientFromStudentIds(ids) {
    var list = (ids || []).map(function (v) { return String(v == null ? '' : v).trim(); })
                          .filter(Boolean);
    if (list.length < 2) return '';
    var toks = list.map(function (v) { return v.split(/\s+/); });
    /* Every student must carry a multi-part ID. One bare numeric ID in the batch
       means the convention is not in use here and nothing should be inferred. */
    if (!toks.every(function (t) { return t.length > 1; })) return '';

    var common = toks[0].slice();
    toks.forEach(function (t) {
      var i = 0;
      while (i < common.length && i < t.length &&
             common[i].toUpperCase() === t[i].toUpperCase()) i++;
      common = common.slice(0, i);
    });
    while (common.length && /^\d+$/.test(common[common.length - 1])) common.pop();

    var name = common.join(' ').trim();
    if (name.length < 2 || !/[A-Za-z]/.test(name)) return '';
    return name;
  }

  /* Prefer the exact company name as finance spells it. If the derived client
     matches a company IGI has actually billed at this centre, use the billed
     spelling ("MBMG" over "mbmg"); the derived token stands on its own otherwise.
     Reads corporate_batches; never writes to it. */
  function corpResolveClientName(derived, centre, cb) {
    if (!derived) { cb(''); return; }
    GET('corporate_batches', 'centre=eq.' + encodeURIComponent(centre || '') +
        '&select=company_name&limit=200', function (e, rows) {
      if (e || !rows || !rows.length) { cb(derived); return; }
      var d = derived.toLowerCase();
      var hit = rows.filter(function (r) {
        var c = String(r.company_name || '').trim().toLowerCase();
        return c === d || c.indexOf(d) === 0;
      }).sort(function (x, y) {
        return String(x.company_name).length - String(y.company_name).length;
      })[0];
      cb(hit ? String(hit.company_name).trim() : derived);
    });
  }

  /* The tab is a live dashboard, not a menu of buttons, so this returns the real
     numbers for every corporate batch in one pass rather than making someone
     generate a report to find out how a programme is going. One query per table
     across all batches, not per batch. */
  async function h_corpListTeachingBatches(p, cb) {
    function getP(table, qs) {
      return new Promise(function (resolve) {
        GET(table, qs, function (err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    try {
      var rows = await getP('batches', 'order=start_date.desc');
      var corp = (rows || []).filter(isCorporateTeachingBatch);
      if (!corp.length) { cb(null, { status: 'ok', records: [] }); return; }

      var codes = corp.map(function (r) { return r.batch_code; }).filter(Boolean);
      var inList = codes.map(encodeURIComponent).join(',');
      var res = await Promise.all([
        getP('students', 'batch_code=in.(' + inList + ')&select=student_id,batch_code,status'),
        getP('sessions', 'batch_code=in.(' + inList + ')&select=session_code,batch_code,is_cancelled'),
        getP('attendance_feedback', 'batch_code=in.(' + inList + ')&select=student_id,batch_code,session_code,attendance'),
        getP('assessments', 'batch_code=in.(' + inList + ')&select=batch_code,assessment_id')
      ]);
      var students = res[0], sessions = res[1], att = res[2], assess = res[3];

      var byBatch = {};
      function slot(bc) {
        var k = String(bc || '').trim().toUpperCase();
        if (!byBatch[k]) byBatch[k] = { ids: [], live: {}, taken: {}, present: {}, tests: 0 };
        return byBatch[k];
      }
      students.forEach(function (s) {
        var st = String(s.status || '').trim().toLowerCase();
        if (st === 'dropped' || st === 'cancelled' || st === 'inactive') return;
        slot(s.batch_code).ids.push(s.student_id);
      });
      sessions.forEach(function (s) { if (!s.is_cancelled) slot(s.batch_code).live[s.session_code] = 1; });
      att.forEach(function (a) { slot(a.batch_code).taken[a.session_code] = 1; });
      att.forEach(function (a) {
        var b = slot(a.batch_code);
        if (!b.taken[a.session_code]) return;
        if (a.attendance === 'Present' || a.attendance === 'Late') {
          b.present[a.student_id] = (b.present[a.student_id] || 0) + 1;
        }
      });
      assess.forEach(function (a) { slot(a.batch_code).tests++; });

      var out = [];
      for (var i = 0; i < corp.length; i++) {
        var r = corp[i];
        var bc = String(r.batch_code || '').trim().toUpperCase();
        var b = byBatch[bc] || { ids: [], live: {}, taken: {}, present: {}, tests: 0 };

        var planned = Object.keys(b.live).length;
        /* Only count a session as registered if it is both scheduled and marked —
           attendance rows can outlive a cancelled session. */
        var taken = Object.keys(b.live).filter(function (sc) { return b.taken[sc]; }).length;
        var n = b.ids.length;
        var attended = b.ids.reduce(function (t, id) { return t + (b.present[id] || 0); }, 0);
        var avgAtt = (n && taken) ? Math.round((attended / (n * taken)) * 100) : null;
        var full = taken ? b.ids.filter(function (id) { return (b.present[id] || 0) >= taken; }).length : 0;

        var derived = corpClientFromStudentIds(b.ids);
        var resolved = await new Promise(function (ok) { corpResolveClientName(derived, r.centre, ok); });

        out.push({
          id: r.batch_code, batchCode: r.batch_code, source: 'teaching',
          /* The card leads with the client when we can tell who it is. */
          companyName: resolved || r.course || r.batch_code,
          suggestedClient: resolved || '',
          programmeType: corpProgrammeType(r),
          course: r.course || '', centre: r.centre || '',
          description: r.course || '', instructor: r.instructor || '',
          counselor: r.counselor || '',
          trainingStart: r.start_date || '', trainingEnd: r.end_date || '',
          invoiceDate: r.start_date || '',
          associatesTrained: n,
          isActive: r.is_active !== false,
          /* Live figures, so the tab answers "how is it going" without a report. */
          stats: {
            participants: n,
            sessionsPlanned: planned,
            sessionsTaken: taken,
            avgAttendance: avgAtt,
            attendedInFull: full,
            hasTests: b.tests > 0,
            inProgress: planned > 0 && taken < planned,
            notStarted: taken === 0
          }
        });
      }
      cb(null, { status: 'ok', records: out });
    } catch (err) {
      cb(null, { status: 'error', reason: String(err && err.message || err) });
    }
  }

  /* Build the client report's data for one teaching batch. */
  async function h_corpTeachingBatchReport(p, cb) {
    function getP(table, qs) {
      return new Promise(function (resolve) {
        GET(table, qs, function (err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    var code = String(p.batchCode || '').trim();
    if (!code) { cb(null, { status: 'error', reason: 'missing_batch' }); return; }
    var CODE = code.toUpperCase();
    var passPct = Number(p.passPct) || 60;

    try {
      var batchRows = await getP('batches', 'batch_code=eq.' + encodeURIComponent(code));
      var batch = batchRows[0];
      if (!batch) { cb(null, { status: 'error', reason: 'batch_not_found' }); return; }

      var res = await Promise.all([
        getP('students', 'batch_code=eq.' + encodeURIComponent(code) + '&order=name.asc'),
        getP('sessions', 'batch_code=eq.' + encodeURIComponent(code) + '&order=session_date.asc'),
        getP('attendance_feedback', 'batch_code=eq.' + encodeURIComponent(code) +
             '&select=student_id,session_code,attendance'),
        getP('assessments', 'batch_code=eq.' + encodeURIComponent(code))
      ]);
      var students = res[0], sessions = res[1], attRows = res[2], assessments = res[3];

      /* Dropped students are not shown to a client as having failed to attend —
         they are simply not on the programme any more. */
      students = students.filter(function (s) {
        var st = String(s.status || '').trim().toLowerCase();
        return st !== 'dropped' && st !== 'cancelled' && st !== 'inactive';
      });
      if (!students.length) { cb(null, { status: 'error', reason: 'no_students' }); return; }

      var sids = students.map(function (s) { return s.student_id; });
      var marks = await getP('assessment_marks',
        'student_id=in.(' + sids.map(encodeURIComponent).join(',') + ')');

      /* Most weekly/final scores live in the auto-graded online tests, not in
         assessment_marks — the same merge h_getStudentDiplomaStatus does. */
      var ot = await fetchOnlineTestPseudoData([CODE]);
      var batchAssessments = assessments.concat((ot.assessmentsByBatch[CODE] || []));
      var marksByStudent = {};
      marks.forEach(function (m) {
        if (!marksByStudent[m.student_id]) marksByStudent[m.student_id] = {};
        marksByStudent[m.student_id][m.assessment_id] = m;
      });
      Object.keys(ot.marksByStudent || {}).forEach(function (sid) {
        if (!marksByStudent[sid]) marksByStudent[sid] = {};
        Object.keys(ot.marksByStudent[sid]).forEach(function (aid) {
          marksByStudent[sid][aid] = ot.marksByStudent[sid][aid];
        });
      });

      /* ── Attendance denominator ──────────────────────────────────────────────
         Sessions that have actually had attendance TAKEN, not sessions scheduled.
         MUM-COR-OCT26 is mid-programme: three sessions exist, two have been
         marked, the third is still pending. Counting the unmarked one against
         every participant would tell the client their people missed a day that
         has not been registered yet. Present and Late both count as attended,
         matching every other attendance figure in the portal. */
      var liveSessions = sessions.filter(function (s) { return !s.is_cancelled; });
      var sessionTaken = {};
      attRows.forEach(function (a) { if (a.session_code) sessionTaken[a.session_code] = true; });
      var takenCount = liveSessions.filter(function (s) { return sessionTaken[s.session_code]; }).length;
      var days = takenCount || liveSessions.length || 1;

      var attByStudent = {};
      attRows.forEach(function (a) {
        if (!sessionTaken[a.session_code]) return;
        if (!attByStudent[a.student_id]) attByStudent[a.student_id] = 0;
        if (a.attendance === 'Present' || a.attendance === 'Late') attByStudent[a.student_id]++;
      });

      /* A programme counts as tested only if it actually has tests set up. A
         corporate cohort with no assessments at all is a participation
         programme and its report carries attendance only — rather than a column
         of "Pending" implying marks that were never going to exist. */
      var tested = batchAssessments.length > 0;

      function typeOf(a) { return String(a.test_type || '').toLowerCase(); }
      function pctFor(markRow, maxMarks) {
        if (!markRow) return null;
        if (String(markRow.marks) === 'DNA' || String(markRow.remarks) === 'DNA') return null;
        var obt = parseFloat(markRow.marks), max = parseFloat(maxMarks || 100);
        if (!isFinite(obt) || !isFinite(max) || max <= 0) return null;
        return Math.round(100 * obt / max);
      }
      var weeklyAss = batchAssessments.filter(function (a) {
        var t = typeOf(a);
        return t.indexOf('weekly') !== -1 || t === 'mcq' || t === 'theory' || t === 're-test';
      });
      var finalAss = batchAssessments.filter(function (a) {
        var t = typeOf(a);
        return t.indexOf('final') !== -1 || t.indexOf('practical') !== -1 || t.indexOf('portfolio') !== -1;
      });

      function avgOf(list) {
        var vals = list.filter(function (v) { return v != null; });
        if (!vals.length) return null;
        return Math.round(vals.reduce(function (t, v) { return t + v; }, 0) / vals.length);
      }

      var participants = students.map(function (s) {
        var mm = marksByStudent[s.student_id] || {};
        var weekly = avgOf(weeklyAss.map(function (a) { return pctFor(mm[a.assessment_id], a.max_marks); }));
        var fin = avgOf(finalAss.map(function (a) { return pctFor(mm[a.assessment_id], a.max_marks); }));
        /* Anything that is neither weekly nor final still counts toward the
           average rather than being silently dropped from the client's view. */
        var other = avgOf(batchAssessments
          .filter(function (a) { return weeklyAss.indexOf(a) === -1 && finalAss.indexOf(a) === -1; })
          .map(function (a) { return pctFor(mm[a.assessment_id], a.max_marks); }));
        var avg = avgOf([weekly, fin, other]);
        var attended = attByStudent[s.student_id] || 0;
        var everMarked = attRows.some(function (a) {
          return a.student_id === s.student_id && sessionTaken[a.session_code];
        });
        return {
          id: s.student_id, participantId: s.student_id, name: s.name || s.student_id,
          designation: '', branch: '', city: '', state: s.state_region || '',
          mobile: '', email: '',
          weeklyPct: weekly, finalPct: fin,
          daysAttended: everMarked || takenCount ? attended : null,
          tested: tested, avg: avg,
          passed: tested ? (avg != null && avg >= passPct) : true,
          pending: tested && avg == null,
          certificateNo: '', certificateUrl: '', releasedAt: null, releasedBy: ''
        };
      });

      /* Client name: whatever the counsellor typed wins; otherwise read it off the
         cohort's own student IDs ("MBMG 4 44468" -> MBMG) and prefer the spelling
         finance already bills under. The course name is the last resort, and the
         batch code after that — a document addressed to a company should say the
         company, not "Corporate Programs". */
      var typedClient = String(p.companyName || '').trim();
      var client = typedClient;
      if (!client) {
        var derived = corpClientFromStudentIds(students.map(function (s) { return s.student_id; }));
        client = await new Promise(function (ok) { corpResolveClientName(derived, batch.centre, ok); });
      }

      cb(null, {
        status: 'ok',
        batch: {
          id: batch.batch_code,
          companyName: client || batch.course || batch.batch_code,
          clientResolved: !!client,
          centre: batch.centre || '', batchCode: batch.batch_code || '',
          programmeType: corpProgrammeType(batch),
          assessmentMode: tested ? 'tested' : 'participation',
          passPct: passPct,
          trainingDays: days,
          trainingStart: batch.start_date || '', trainingEnd: batch.end_date || '',
          associatesTrained: participants.length,
          locationClient: '', revenueMonth: '',
          /* Context the report prints as a note so a client reading a mid-programme
             copy knows it is one. */
          sessionsPlanned: liveSessions.length,
          sessionsTaken: takenCount,
          instructor: batch.instructor || ''
        },
        participants: participants,
        counts: {
          onRoster: participants.length,
          headcount: participants.length,
          released: 0,
          eligible: participants.filter(function (x) { return x.passed && !x.pending; }).length
        }
      });
    } catch (err) {
      cb(null, { status: 'error', reason: String(err && err.message || err) });
    }
  }

  /* Add or update one participant. */
  function h_corpSaveParticipant(p, cb) {
    var name = String(p.name || '').trim();
    if (!p.batchId || !name) { cb(null, { status: 'error', reason: 'Name is required.' }); return; }
    var row = {
      corporate_batch_id: p.batchId,
      participant_name: name,
      designation: String(p.designation || '').trim(),
      branch: String(p.branch || '').trim(),
      city: String(p.city || '').trim(),
      /* Fall back to the lookup when the state was left blank — the counsellor can still
         overwrite it, this only saves typing for the cities we already know. */
      state: String(p.state || '').trim() || stateForCity(p.city),
      mobile: String(p.mobile || '').trim(),
      email: String(p.email || '').trim(),
      updated_at: nowISO()
    };
    if (p.weeklyPct !== undefined && p.weeklyPct !== '') row.weekly_pct = Number(p.weeklyPct);
    /* Blank clears it back to "not marked", which is not the same as zero days. */
    if (p.daysAttended !== undefined) {
      row.days_attended = (p.daysAttended === '' || p.daysAttended === null)
        ? null : Math.max(0, Number(p.daysAttended) || 0);
    }
    if (p.finalPct !== undefined && p.finalPct !== '') row.final_pct = Number(p.finalPct);

    if (p.id) {
      PATCH('corporate_participants', 'id=eq.' + encodeURIComponent(p.id), row, function (e) {
        cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', id: p.id });
      });
    } else {
      row.created_at = nowISO();
      POST('corporate_participants', null, row, function (e, res) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        /* Import already rewrote the headcount from the roster; a one-off add has to do
           the same or the two drift apart, and corporate rosters change by ones and twos
           right up to the day of the programme. */
        corpSyncHeadcount(p.batchId, function (n) {
          cb(null, { status: 'ok', id: (res && res[0] && res[0].id) || null, onRoster: n });
        });
      });
    }
  }

  /* Rewrite associates_trained from what is actually on the roster. */
  function corpSyncHeadcount(batchId, done) {
    if (!batchId) { done(null); return; }
    GET('corporate_participants', 'corporate_batch_id=eq.' + encodeURIComponent(batchId) +
        '&select=id', function (e, all) {
      var n = (all || []).length;
      PATCH('corporate_batches', 'id=eq.' + encodeURIComponent(batchId),
            { associates_trained: n, updated_at: nowISO() }, function () { done(n); });
    });
  }

  /* Bulk import. A 287-name seminar is not going to be typed in one at a time, so the
     roster is pasted from the client's own sheet: one participant per line, fields
     separated by tab or comma, in the order the UI states. Blank lines are skipped;
     a line with no name is reported back rather than silently dropped. */
  function h_corpImportParticipants(p, cb) {
    if (!p.batchId) { cb(null, { status: 'error', reason: 'missing_batch' }); return; }
    var rows;
    try { rows = typeof p.rows === 'string' ? JSON.parse(p.rows || '[]') : (p.rows || []); }
    catch (err) { cb(null, { status: 'error', reason: 'bad_rows' }); return; }
    if (!rows.length) { cb(null, { status: 'error', reason: 'Nothing to import.' }); return; }

    var skipped = [], payload = [];
    rows.forEach(function (r, i) {
      var name = String((r && r.name) || '').trim();
      if (!name) { skipped.push(i + 1); return; }
      payload.push({
        corporate_batch_id: p.batchId,
        participant_name: name,
        designation: String((r.designation) || '').trim(),
        branch: String((r.branch) || '').trim(),
        city: String((r.city) || '').trim(),
        state: String((r.state) || '').trim() || stateForCity(r.city),
        mobile: String((r.mobile) || '').trim(),
        email: String((r.email) || '').trim(),
        created_at: nowISO(), updated_at: nowISO()
      });
    });
    if (!payload.length) { cb(null, { status: 'error', reason: 'No usable rows — every line was missing a name.' }); return; }

    POST('corporate_participants', null, payload, function (e) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      /* Keep the headcount honest: it was a hand-typed estimate before the roster existed. */
      GET('corporate_participants', 'corporate_batch_id=eq.' + encodeURIComponent(p.batchId) +
          '&select=id', function (e2, all) {
        var n = (all || []).length;
        PATCH('corporate_batches', 'id=eq.' + encodeURIComponent(p.batchId),
              { associates_trained: n, updated_at: nowISO() }, function () {
          cb(null, { status: 'ok', imported: payload.length, skipped: skipped, onRoster: n });
        });
      });
    });
  }

  function h_corpDeleteParticipant(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'missing_id' }); return; }
    /* Read the row first: the batch is needed to resync the headcount after the delete,
       and a participant who already holds a certificate should not vanish silently. */
    GET('corporate_participants', 'id=eq.' + encodeURIComponent(p.id) +
        '&select=corporate_batch_id,released_at', function (eGet, rows) {
      var row = (rows && rows[0]) || null;
      if (row && row.released_at && p.force !== true && p.force !== 'true') {
        cb(null, { status: 'error', reason: 'certificate_issued' });
        return;
      }
      DEL('corporate_participants', 'id=eq.' + encodeURIComponent(p.id), function (e) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        corpSyncHeadcount(row && row.corporate_batch_id, function (n) {
          cb(null, { status: 'ok', onRoster: n });
        });
      });
    });
  }

  /* Programme type and pass bar. Switching a batch to 'tested' does not invent marks;
     everyone simply reads as pending until the two scores are entered. */
  function h_corpSetAssessmentMode(p, cb) {
    if (!p.batchId) { cb(null, { status: 'error', reason: 'missing_batch' }); return; }
    /* Takes either the programme type or the old mode string. assessment_mode and the
       batch code are derived in the database, so only programme_type is written here. */
    var prog = String(p.programmeType || '').trim();
    if (!prog) prog = String(p.mode || '').toLowerCase() === 'tested' ? 'Corporate' : 'RTT';
    if (prog !== 'RTT' && prog !== 'Corporate') {
      cb(null, { status: 'error', reason: 'Programme type must be RTT or Corporate.' });
      return;
    }
    var patch = { programme_type: prog, updated_at: nowISO() };
    if (prog === 'Corporate' && p.passPct !== undefined && p.passPct !== '') {
      patch.pass_pct = Number(p.passPct) || 60;
    }
    /* Programme length is editable on BOTH types. RTT is usually one day and Corporate
       usually four, but those are starting values the database fills in on create, not
       rules: a two-day RTT happens, and refusing to save it here is how the figure ends
       up wrong on the client's report. */
    if (p.trainingDays !== undefined && p.trainingDays !== '') {
      patch.training_days = Math.min(60, Math.max(1,
        Number(p.trainingDays) || (prog === 'Corporate' ? 4 : 1)));
    }
    PATCH('corporate_batches', 'id=eq.' + encodeURIComponent(p.batchId), patch, function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', programmeType: prog });
    });
  }

  /* Record the certificate against a participant. The PDF itself is generated client-side
     from the participation template, exactly as the student certificates are. */
  function h_corpReleaseCertificate(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'missing_id' }); return; }
    PATCH('corporate_participants', 'id=eq.' + encodeURIComponent(p.id), {
      certificate_no: String(p.certificateNo || '').trim(),
      certificate_url: String(p.certificateUrl || '').trim(),
      released_by: String(p.releasedBy || '').trim(),
      released_at: nowISO(), updated_at: nowISO()
    }, function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  function h_saveCorporateBatch(p, cb) {
    if (!p.companyName || !p.centre || !p.recordedBy) {
      cb(null, { status: 'error', reason: 'Company name, centre, and recorded-by are required.' });
      return;
    }
    var cf = Number(p.courseFee || 0);
    var dp = Number(p.discountPct || 0);
    var da = dp ? Math.round(cf * dp / 100) : Number(p.discountAmt || 0);
    var gst = Math.round((cf - da) * 0.18);
    // Same invoice-date-priority rule as student_fees (see h_saveFee) — falls back to
    // today only when no invoice date is given at all.
    var revenueMonth = (p.invoiceDate ? toYMD(p.invoiceDate) : todayYMD()).slice(0, 7);
    /* Programme type decides the certificate rules and the batch-code segment, so it is
       required on create. An existing batch keeps what it has when the field is absent. */
    var prog = String(p.programmeType || '').trim();
    if (prog && prog !== 'RTT' && prog !== 'Corporate') {
      cb(null, { status: 'error', reason: 'Programme type must be RTT or Corporate.' });
      return;
    }
    if (!p.id && !prog) {
      cb(null, { status: 'error', reason: 'Choose whether this is an RTT or a Corporate programme.' });
      return;
    }
    /* Training dates: typed in by hand here, when the batch is created, and never derived.
       revenue_month above is the month the FEE was booked — on a 4-day programme that runs
       29 Sep to 2 Oct it names the wrong month, so nothing the client sees may be dated from
       it. A one-day RTT programme leaves the end date blank and it mirrors the start. */
    var tStart = p.trainingStart ? toYMD(p.trainingStart) : '';
    var tEnd   = p.trainingEnd   ? toYMD(p.trainingEnd)   : '';
    if (!p.id && !tStart) {
      cb(null, { status: 'error', reason: 'Enter the training start date.' });
      return;
    }
    if (tStart && !tEnd) tEnd = tStart;
    if (tStart && tEnd && tEnd < tStart) {
      cb(null, { status: 'error', reason: 'Training end date cannot be before the start date.' });
      return;
    }
    var dbRow = {
      company_name: p.companyName,
      invoice_number: p.invoiceNumber || '',
      invoice_date: p.invoiceDate ? toYMD(p.invoiceDate) : null,
      centre: p.centre,
      recorded_by: p.recordedBy,
      course_fee: cf,
      gst_amount: gst,
      discount_pct: dp,
      discount_amount: da,
      associates_trained: Number(p.associatesTrained || 0),
      location_client: p.locationClient || '',
      description: p.description || '',
      revenue_month: revenueMonth,
      updated_at: nowISO()
    };
    if (prog) dbRow.programme_type = prog;
    if (tStart) { dbRow.training_start = tStart; dbRow.training_end = tEnd; }
    function afterSave(err, oldRow) {
      if (err) { cb(null, { status: 'error', reason: String(err) }); return; }
      syncCorporateRevenue(dbRow.recorded_by, dbRow.centre, revenueMonth, '2026-27');
      if (oldRow && (oldRow.centre !== dbRow.centre || oldRow.revenue_month !== revenueMonth || oldRow.recorded_by !== dbRow.recorded_by)) {
        syncCorporateRevenue(oldRow.recorded_by || dbRow.recorded_by, oldRow.centre || dbRow.centre, oldRow.revenue_month || revenueMonth, '2026-27');
      }
      cb(null, { status: 'ok' });
    }
    if (p.id) {
      GET('corporate_batches', 'id=eq.' + encodeURIComponent(p.id) + '&select=centre,revenue_month,recorded_by', function(eGet, rows) {
        var oldRow = (rows && rows[0]) || null;
        PATCH('corporate_batches', 'id=eq.' + encodeURIComponent(p.id), dbRow, function(ePatch) { afterSave(ePatch, oldRow); });
      });
    } else {
      POST('corporate_batches', '', dbRow, function(ePost) { afterSave(ePost, null); });
    }
  }

  function h_getCorporateBatches(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var qs = 'order=invoice_date.desc.nullslast,created_at.desc&limit=1000';
    if (!isAdm && p.recordedBy) qs += '&recorded_by=eq.' + encodeURIComponent(p.recordedBy);
    else if (!isAdm && p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    GET('corporate_batches', qs, function(e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var records = (rows || []).map(function(r) {
        return {
          id: r.id, companyName: r.company_name, invoiceNumber: r.invoice_number,
          invoiceDate: r.invoice_date, centre: r.centre, recordedBy: r.recorded_by,
          courseFee: Number(r.course_fee) || 0, gstAmount: Number(r.gst_amount) || 0,
          discountPct: Number(r.discount_pct) || 0, discountAmount: Number(r.discount_amount) || 0,
          associatesTrained: Number(r.associates_trained) || 0, locationClient: r.location_client,
          description: r.description, revenueMonth: r.revenue_month, createdAt: r.created_at,
          programmeType: r.programme_type || '', batchCode: r.batch_code || '',
          trainingStart: r.training_start || '', trainingEnd: r.training_end || '',
          trainingDays: Number(r.training_days) || 1
        };
      });
      cb(null, { status: 'ok', records: records });
    });
  }

  function h_deleteCorporateBatch(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id.' }); return; }
    GET('corporate_batches', 'id=eq.' + encodeURIComponent(p.id) + '&select=centre,revenue_month,recorded_by', function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Not found.' }); return; }
      var row = rows[0];
      if (p.isAdmin !== 'true' && row.recorded_by !== p.recordedBy) {
        cb(null, { status: 'error', reason: 'You can only delete your own entries.' });
        return;
      }
      DEL('corporate_batches', 'id=eq.' + encodeURIComponent(p.id), function(e2) {
        if (e2) { cb(null, { status: 'error', reason: 'Could not delete.' }); return; }
        syncCorporateRevenue(row.recorded_by, row.centre, row.revenue_month, '2026-27');
        cb(null, { status: 'ok' });
      });
    });
  }

  /* MISC CHARGES — manual/diploma replacement costs charged to students (2026-08-05, per
     instruction: "counsellor charge manual cost to students or diploma cost in case they
     lose their manuals or diploma... these need to exist as their invoice is raised and
     counted as revenue"). Blends into the SAME 'Centre Revenue' total as normal course
     fees (confirmed with Sunil) via syncStudentRevenue, which now also reads this table —
     see the comment there for why it's folded in centrally rather than incrementally
     adjusted here. */
  /* h_lookupStudentBasic — tiny helper for the Misc Charge / Credit Note forms, which
     need to resolve a typed Student ID to a real name before submitting (2026-08-05). No
     existing client-side student cache or backend lookup covered this, so this is
     intentionally minimal — just id -> name, not the full student record. */
  function h_lookupStudentBasic(p, cb) {
    if (!p.studentId) { cb(null, { status: 'error', reason: 'Missing student id.' }); return; }
    // Also returns batch_code (2026-09-17) so the Discount Approval Request form can fill the
    // batch in from the student record instead of having it typed. A hand-typed batch on that
    // form was the main way approvals ended up unredeemable — see h_saveFee's matching notes.
    GET('students', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&select=student_id,name,batch_code', function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Student not found.' }); return; }
      var out = { status: 'ok', studentId: rows[0].student_id, name: rows[0].name, batchCode: rows[0].batch_code || '' };
      /* Every course this student is enrolled in, so the Discount Approval Request form can
         list them as tick boxes (2026-09-17). A GG student has two — Diamond Graduate and
         Colored Stone Graduate — and the counsellor says which the discount is for. */
      GET('enrollments', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&select=batch_code,status', function (eE, eRows) {
        var active = (eE ? [] : (eRows || [])).filter(function (r) { return _enrolmentIsLive(r.status); });
        out.batches = active.map(function (r) { return r.batch_code; });
        if (!out.batches.length && out.batchCode) out.batches = [out.batchCode];
        if (!out.batches.length) { cb(null, out); return; }
        // Attach the course name so the tick boxes read "Diamond Graduate", not just a code.
        GET('batches', 'batch_code=in.(' + out.batches.map(function (b) { return '"' + b + '"'; }).join(',') + ')&select=batch_code,course', function (eB, bRows) {
          var byCode = {};
          (eB ? [] : (bRows || [])).forEach(function (b) { byCode[b.batch_code] = b.course; });
          out.batchList = out.batches.map(function (b) { return { batchCode: b, course: byCode[b] || '' }; });
          cb(null, out);
        });
      });
    });
  }

  function h_saveMiscCharge(p, cb) {
    if (!p.studentId || !p.chargeType || !p.centre || !p.recordedBy || !p.amount) {
      cb(null, { status: 'error', reason: 'Student, charge type, centre, amount, and recorded-by are required.' });
      return;
    }
    var amt = Number(p.amount || 0);
    var gst = Math.round(amt * 0.18);
    var revenueMonth = (p.invoiceDate ? toYMD(p.invoiceDate) : todayYMD()).slice(0, 7);
    var dbRow = {
      student_id: p.studentId, student_name: p.studentName || '', charge_type: p.chargeType,
      description: p.description || '', amount: amt, gst_amount: gst,
      invoice_number: p.invoiceNumber || '', invoice_date: p.invoiceDate ? toYMD(p.invoiceDate) : null,
      centre: p.centre, recorded_by: p.recordedBy, revenue_month: revenueMonth, updated_at: nowISO()
    };
    function afterSave(err, oldRow) {
      if (err) { cb(null, { status: 'error', reason: String(err) }); return; }
      syncStudentRevenue(dbRow.recorded_by, dbRow.centre, revenueMonth, '2026-27');
      if (oldRow && (oldRow.centre !== dbRow.centre || oldRow.revenue_month !== revenueMonth || oldRow.recorded_by !== dbRow.recorded_by)) {
        syncStudentRevenue(oldRow.recorded_by || dbRow.recorded_by, oldRow.centre || dbRow.centre, oldRow.revenue_month || revenueMonth, '2026-27');
      }
      cb(null, { status: 'ok' });
    }
    if (p.id) {
      GET('misc_charges', 'id=eq.' + encodeURIComponent(p.id) + '&select=centre,revenue_month,recorded_by', function(eGet, rows) {
        var oldRow = (rows && rows[0]) || null;
        PATCH('misc_charges', 'id=eq.' + encodeURIComponent(p.id), dbRow, function(ePatch) { afterSave(ePatch, oldRow); });
      });
    } else {
      POST('misc_charges', '', dbRow, function(ePost) { afterSave(ePost, null); });
    }
  }

  function h_getMiscCharges(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var qs = 'order=invoice_date.desc.nullslast,created_at.desc&limit=1000';
    if (!isAdm && p.recordedBy) qs += '&recorded_by=eq.' + encodeURIComponent(p.recordedBy);
    else if (!isAdm && p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    GET('misc_charges', qs, function(e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var records = (rows || []).map(function(r) {
        return {
          id: r.id, studentId: r.student_id, studentName: r.student_name, chargeType: r.charge_type,
          description: r.description, amount: Number(r.amount) || 0, gstAmount: Number(r.gst_amount) || 0,
          invoiceNumber: r.invoice_number, invoiceDate: r.invoice_date, centre: r.centre,
          recordedBy: r.recorded_by, revenueMonth: r.revenue_month, createdAt: r.created_at
        };
      });
      cb(null, { status: 'ok', records: records });
    });
  }

  function h_deleteMiscCharge(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id.' }); return; }
    GET('misc_charges', 'id=eq.' + encodeURIComponent(p.id) + '&select=centre,revenue_month,recorded_by', function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Not found.' }); return; }
      var row = rows[0];
      if (p.isAdmin !== 'true' && row.recorded_by !== p.recordedBy) {
        cb(null, { status: 'error', reason: 'You can only delete your own entries.' });
        return;
      }
      DEL('misc_charges', 'id=eq.' + encodeURIComponent(p.id), function(e2) {
        if (e2) { cb(null, { status: 'error', reason: 'Could not delete.' }); return; }
        syncStudentRevenue(row.recorded_by, row.centre, row.revenue_month, '2026-27');
        cb(null, { status: 'ok' });
      });
    });
  }

  /* h_getMiscRevenueReport — Miscellaneous revenue (diploma issue/replacement, manual
     replacement and other non-course charges) for a date range, nationally or for one
     centre (2026-11-02, per Sunil: "the portal should add miscellaneous and should
     reflect that in a separate tab"). These charges are still counted inside each
     counsellor's Centre Revenue total by syncStudentRevenue (that stays as is, so every
     dashboard total keeps including them); this report is the separate view that shows
     how much of the total is miscellaneous rather than course fees. Reads misc_charges
     directly — the line items are the source of truth, not the blended monthly rollup. */
  function h_getMiscRevenueReport(p, cb) {
    var fromMonth = String(p.fromMonth || '2026-04').trim();
    var toMonth = String(p.toMonth || '2027-03').trim();
    var centre = String(p.centre || '').trim();
    var qs = 'revenue_month=gte.' + encodeURIComponent(fromMonth) + '&revenue_month=lte.' + encodeURIComponent(toMonth) +
      '&order=revenue_month.desc,invoice_date.desc.nullslast,created_at.desc&limit=2000';
    if (centre) qs += '&centre=eq.' + encodeURIComponent(centre);
    GET('misc_charges', qs, function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      rows = rows || [];
      var byMonth = {}, byCentre = {}, byType = {};
      var total = 0, totalGst = 0;
      var records = rows.map(function (r) {
        var amt = Number(r.amount) || 0, gst = Number(r.gst_amount) || 0;
        total += amt; totalGst += gst;
        var type = r.charge_type || 'Other';
        var m = (byMonth[r.revenue_month] = byMonth[r.revenue_month] || { month: r.revenue_month, amount: 0, amountGst: 0, count: 0 });
        m.amount += amt; m.amountGst += amt + gst; m.count++;
        var c = (byCentre[r.centre] = byCentre[r.centre] || { centre: r.centre, amount: 0, amountGst: 0, count: 0 });
        c.amount += amt; c.amountGst += amt + gst; c.count++;
        var t = (byType[type] = byType[type] || { chargeType: type, amount: 0, count: 0 });
        t.amount += amt; t.count++;
        return {
          id: r.id, studentId: r.student_id, studentName: r.student_name, chargeType: type,
          description: r.description || '', amount: amt, gstAmount: gst,
          invoiceNumber: r.invoice_number || '', invoiceDate: r.invoice_date, centre: r.centre,
          recordedBy: r.recorded_by, revenueMonth: r.revenue_month
        };
      });
      var sortDesc = function (a, b) { return b.amount - a.amount; };
      cb(null, {
        status: 'ok', fromMonth: fromMonth, toMonth: toMonth, centre: centre,
        totalAmount: total, totalAmountGst: total + totalGst, count: records.length,
        byMonth: Object.keys(byMonth).sort().map(function (k) { return byMonth[k]; }),
        byCentre: Object.keys(byCentre).map(function (k) { return byCentre[k]; }).sort(sortDesc),
        byType: Object.keys(byType).map(function (k) { return byType[k]; }).sort(sortDesc),
        records: records
      });
    });
  }

  /* CREDIT NOTES — refunds or overpayment corrections that reduce revenue (2026-08-05,
     per instruction: "credit note is issued in case there is a refund or extra amount
     paid by student"). Counsellor logs directly, no approval step (confirmed with Sunil,
     matching Misc Charges/Corporate Batches) — SUBTRACTED from the same 'Centre Revenue'
     total via syncStudentRevenue, the same centralised-fold-in reasoning as Misc Charges
     above. amount is always stored positive; the subtraction happens at sync time, not
     by storing a negative number here. */
  function h_saveCreditNote(p, cb) {
    if (!p.studentId || !p.reason || !p.centre || !p.recordedBy || !p.amount) {
      cb(null, { status: 'error', reason: 'Student, reason, centre, amount, and recorded-by are required.' });
      return;
    }
    var revenueMonth = (p.issuedDate ? toYMD(p.issuedDate) : todayYMD()).slice(0, 7);
    var dbRow = {
      student_id: p.studentId, student_name: p.studentName || '',
      original_invoice_number: p.originalInvoiceNumber || '',
      credit_note_number: p.creditNoteNumber || '', amount: Number(p.amount || 0),
      reason: p.reason, reason_detail: p.reasonDetail || '', centre: p.centre,
      recorded_by: p.recordedBy, revenue_month: revenueMonth,
      issued_date: p.issuedDate ? toYMD(p.issuedDate) : null, updated_at: nowISO()
    };
    function afterSave(err, oldRow) {
      if (err) { cb(null, { status: 'error', reason: String(err) }); return; }
      syncStudentRevenue(dbRow.recorded_by, dbRow.centre, revenueMonth, '2026-27');
      if (oldRow && (oldRow.centre !== dbRow.centre || oldRow.revenue_month !== revenueMonth || oldRow.recorded_by !== dbRow.recorded_by)) {
        syncStudentRevenue(oldRow.recorded_by || dbRow.recorded_by, oldRow.centre || dbRow.centre, oldRow.revenue_month || revenueMonth, '2026-27');
      }
      cb(null, { status: 'ok' });
    }
    if (p.id) {
      GET('credit_notes', 'id=eq.' + encodeURIComponent(p.id) + '&select=centre,revenue_month,recorded_by', function(eGet, rows) {
        var oldRow = (rows && rows[0]) || null;
        PATCH('credit_notes', 'id=eq.' + encodeURIComponent(p.id), dbRow, function(ePatch) { afterSave(ePatch, oldRow); });
      });
    } else {
      POST('credit_notes', '', dbRow, function(ePost) { afterSave(ePost, null); });
    }
  }

  function h_getCreditNotes(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var qs = 'order=issued_date.desc.nullslast,created_at.desc&limit=1000';
    if (!isAdm && p.recordedBy) qs += '&recorded_by=eq.' + encodeURIComponent(p.recordedBy);
    else if (!isAdm && p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    GET('credit_notes', qs, function(e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var records = (rows || []).map(function(r) {
        return {
          id: r.id, studentId: r.student_id, studentName: r.student_name,
          originalInvoiceNumber: r.original_invoice_number, creditNoteNumber: r.credit_note_number,
          amount: Number(r.amount) || 0,
          reason: r.reason, reasonDetail: r.reason_detail, centre: r.centre,
          recordedBy: r.recorded_by, revenueMonth: r.revenue_month, issuedDate: r.issued_date,
          createdAt: r.created_at
        };
      });
      cb(null, { status: 'ok', records: records });
    });
  }

  function h_deleteCreditNote(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id.' }); return; }
    GET('credit_notes', 'id=eq.' + encodeURIComponent(p.id) + '&select=centre,revenue_month,recorded_by', function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Not found.' }); return; }
      var row = rows[0];
      if (p.isAdmin !== 'true' && row.recorded_by !== p.recordedBy) {
        cb(null, { status: 'error', reason: 'You can only delete your own entries.' });
        return;
      }
      DEL('credit_notes', 'id=eq.' + encodeURIComponent(p.id), function(e2) {
        if (e2) { cb(null, { status: 'error', reason: 'Could not delete.' }); return; }
        syncStudentRevenue(row.recorded_by, row.centre, row.revenue_month, '2026-27');
        cb(null, { status: 'ok' });
      });
    });
  }

  /* SUSPENSE ENTRIES — a holding area for real money that can't yet be classified as
     normal course-fee revenue (2026-08-02, per instruction: "for issue 2, as of now
     enter in Suspense entry and give a red flag notification to check and confirm" —
     Kavya Mehta's Rs 16,590 invoice, unclear whether it's a separate registration fee or
     a course-fee installment). Deliberately NOT counted in revenue_monthly_achieved at
     all — the whole point of a suspense entry is that it shouldn't silently inflate
     revenue while its classification is still in question. Stays flagged red until
     someone resolves it with a note explaining what was decided. */
  function h_saveSuspenseEntry(p, cb) {
    if (!p.description || !p.centre || !p.flaggedReason || !p.recordedBy) {
      cb(null, { status: 'error', reason: 'Description, centre, reason, and recorded-by are required.' });
      return;
    }
    var dbRow = {
      description: p.description,
      amount: Number(p.amount || 0),
      gst_amount: Number(p.gstAmount || 0),
      related_student_id: p.relatedStudentId || '',
      related_student_name: p.relatedStudentName || '',
      centre: p.centre,
      invoice_number: p.invoiceNumber || '',
      invoice_date: p.invoiceDate || null,
      flagged_reason: p.flaggedReason,
      recorded_by: p.recordedBy,
      status: 'pending',
      updated_at: nowISO()
    };
    if (p.id) {
      PATCH('suspense_entries', 'id=eq.' + encodeURIComponent(p.id), dbRow, function(e) {
        cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
      });
    } else {
      POST('suspense_entries', '', dbRow, function(e) {
        cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
      });
    }
  }


  /* ── Monthly Business Summary drill-down: which students make up a month's revenue ──
     2026-09-11, per instruction "student name and course should be visible" (admin portal).
     Attribution mirrors migration_resync_revenue_monthly_achieved.sql exactly:
     student_fees.recorded_by = counsellor, student_fees.centre = business centre,
     student_fees.revenue_month = month — so the names listed always add up to the
     counsellor row they sit under. */
  function h_getMonthFeeDetail(p, cb) {
    var month = String(p.month || '').trim();
    if (!month) { cb(null, { status: 'error', reason: 'month required' }); return; }
    GET('student_fees', 'revenue_month=eq.' + encodeURIComponent(month) + '&select=student_id,batch_code,centre,recorded_by,course_fee,gst_amount,payment_date&order=course_fee.desc&limit=2000', function(e, fees) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      fees = fees || [];
      if (!fees.length) { cb(null, { status: 'ok', month: month, rows: [] }); return; }
      var ids = {}, bcs = {};
      fees.forEach(function(f) { if (f.student_id) ids[f.student_id] = 1; if (f.batch_code) bcs[f.batch_code] = 1; });
      var idList = Object.keys(ids).map(function(x) { return '"' + encodeURIComponent(x) + '"'; }).join(',');
      var bcList = Object.keys(bcs).map(function(x) { return '"' + encodeURIComponent(x) + '"'; }).join(',');
      GET('students', 'student_id=in.(' + idList + ')&select=student_id,name', function(e2, students) {
        GET('batches', 'batch_code=in.(' + bcList + ')&select=batch_code,course', function(e3, batches) {
          var nameById = {}; (students || []).forEach(function(st) { nameById[String(st.student_id).toUpperCase()] = st.name; });
          var courseByBc = {}; (batches || []).forEach(function(b) { courseByBc[String(b.batch_code).toUpperCase()] = b.course; });
          cb(null, { status: 'ok', month: month, rows: fees.map(function(f) {
            return {
              studentId: f.student_id,
              name: nameById[String(f.student_id || '').toUpperCase()] || f.student_id || '',
              batchCode: f.batch_code || '',
              course: courseByBc[String(f.batch_code || '').toUpperCase()] || '',
              centre: f.centre || '',
              counsellor: f.recorded_by || 'Unknown',
              courseFee: Number(f.course_fee) || 0,
              gstAmount: Number(f.gst_amount) || 0,
              paymentDate: f.payment_date || ''
            };
          }) });
        });
      });
    });
  }

  function h_getSuspenseEntries(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var qs = 'order=created_at.desc&limit=500';
    if (p.status) qs += '&status=eq.' + encodeURIComponent(p.status);
    // Non-admins only ever see their own centre(s). `centres` (array, all of the login's
    // centres) is preferred; `centre` (single) kept for older callers. 2026-09-08 fix:
    // a Mumbai counsellor was seeing a Delhi suspense entry.
    var cl = Array.isArray(p.centres) ? p.centres.filter(Boolean) : (p.centre ? [p.centre] : []);
    if (!isAdm) {
      if (!cl.length) { cb(null, { status: 'ok', count: 0, records: [] }); return; }
      qs += '&centre=in.(' + cl.map(function(c){ return '"' + encodeURIComponent(c) + '"'; }).join(',') + ')';
    }
    GET('suspense_entries', qs, function(e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var records = (rows || []).map(function(r) {
        return {
          id: r.id, description: r.description, amount: Number(r.amount) || 0, gstAmount: Number(r.gst_amount) || 0,
          relatedStudentId: r.related_student_id, relatedStudentName: r.related_student_name,
          centre: r.centre, invoiceNumber: r.invoice_number, invoiceDate: r.invoice_date,
          flaggedReason: r.flagged_reason, recordedBy: r.recorded_by, status: r.status,
          resolutionNote: r.resolution_note, resolvedBy: r.resolved_by, resolvedAt: r.resolved_at,
          createdAt: r.created_at
        };
      });
      cb(null, { status: 'ok', count: records.filter(function(r){return r.status==='pending';}).length, records: records });
    });
  }

  function h_resolveSuspenseEntry(p, cb) {
    if (!p.id || !p.resolutionNote) { cb(null, { status: 'error', reason: 'Missing id or resolution note.' }); return; }
    PATCH('suspense_entries', 'id=eq.' + encodeURIComponent(p.id), {
      status: 'resolved', resolution_note: p.resolutionNote, resolved_by: p.resolvedBy || '',
      resolved_at: nowISO(), updated_at: nowISO()
    }, function(e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* REGULARISATION REQUESTS — a student explains why they missed a session and asks for
     it to count as attended; counsellor reviews (2026-08-04, matching the
     igi-student.zeroes.in mockup, per instruction). On approval, updates the underlying
     attendance_feedback row from Absent to Present directly (see
     h_reviewRegularisationRequest below) rather than tracking a separate "regularised"
     status only here — every existing attendance-% calculation across student portal,
     counsellor portal, and admin dashboard is then automatically correct with zero
     changes needed elsewhere, and this table is the audit trail of why/who approved it. */
  function h_saveRegularisationRequest(p, cb) {
    if (!p.studentId || !p.batchCode || !p.sessionCode || !p.reason || !p.centre) {
      cb(null, { status: 'error', reason: 'Missing required fields.' });
      return;
    }
    // Block a second PENDING request for the same session — resubmitting after a
    // rejection is fine (that's a different status value), but not while one's already
    // awaiting review.
    GET('regularisation_requests', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&session_code=eq.' + encodeURIComponent(p.sessionCode) + '&status=eq.pending', function(e, existing) {
      if (existing && existing.length) {
        cb(null, { status: 'error', reason: 'You already have a pending request for this session.' });
        return;
      }
      POST('regularisation_requests', '', {
        student_id: p.studentId, student_name: p.studentName || '', batch_code: p.batchCode,
        centre: p.centre, session_code: p.sessionCode, session_date: p.sessionDate || null,
        session_topic: p.sessionTopic || '', reason: p.reason, status: 'pending', updated_at: nowISO()
      }, function(e2) {
        cb(null, e2 ? { status: 'error', reason: String(e2) } : { status: 'ok' });
      });
    });
  }

  function h_getRegularisationRequests(p, cb) {
    var isAdm = !!(p && (p.isAdmin === true || p.isAdmin === 'true'));
    var qs = 'order=submitted_at.desc&limit=500';
    if (p.studentId) qs += '&student_id=eq.' + encodeURIComponent(p.studentId);
    if (p.status) qs += '&status=eq.' + encodeURIComponent(p.status);
    if (!isAdm && !p.studentId && p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    GET('regularisation_requests', qs, function(e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      var records = (rows || []).map(function(r) {
        return {
          id: r.id, studentId: r.student_id, studentName: r.student_name, batchCode: r.batch_code,
          centre: r.centre, sessionCode: r.session_code, sessionDate: r.session_date,
          sessionTopic: r.session_topic, reason: r.reason, status: r.status,
          submittedAt: r.submitted_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at,
          reviewNote: r.review_note
        };
      });
      cb(null, { status: 'ok', count: records.filter(function(r){return r.status==='pending';}).length, records: records });
    });
  }

  function h_reviewRegularisationRequest(p, cb) {
    if (!p.id || !p.decision || (p.decision !== 'approved' && p.decision !== 'rejected')) {
      cb(null, { status: 'error', reason: 'Missing id or invalid decision.' });
      return;
    }
    GET('regularisation_requests', 'id=eq.' + encodeURIComponent(p.id), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Not found.' }); return; }
      var req = rows[0];
      PATCH('regularisation_requests', 'id=eq.' + encodeURIComponent(p.id), {
        status: p.decision, reviewed_by: p.reviewedBy || '', reviewed_at: nowISO(),
        review_note: p.reviewNote || '', updated_at: nowISO()
      }, function(e2) {
        if (e2) { cb(null, { status: 'error', reason: String(e2) }); return; }
        if (p.decision !== 'approved') { cb(null, { status: 'ok' }); return; }
        // The actual effect: flip the real attendance record, not just this table's status.
        GET('attendance_feedback', 'student_id=eq.' + encodeURIComponent(req.student_id) + '&session_code=eq.' + encodeURIComponent(req.session_code), function(e3, attRows) {
          if (e3 || !attRows || !attRows.length) {
            cb(null, { status: 'ok', warning: 'Approved, but no matching attendance record was found to update.' });
            return;
          }
          PATCH('attendance_feedback', 'id=eq.' + encodeURIComponent(attRows[0].id), { attendance: 'Present' }, function(e4) {
            cb(null, e4 ? { status: 'error', reason: 'Approved, but failed to update the attendance record: ' + String(e4) } : { status: 'ok' });
          });
        });
      });
    });
  }

  /* getHolidays */
  function h_getHolidays(p, cb) {
    GET('holidays', 'order=holiday_date.asc', function (e, rows) {
      cb(null, { holidays: (rows || []).map(function (r) {
        return { date: r.holiday_date, name: r.name, centre: r.centre, type: r.type || 'custom' };
      }) });
    });
  }

  /* addHoliday */
  function h_addHoliday(p, cb) {
    POST('holidays', 'on_conflict=holiday_date,centre',
      { holiday_date: p.date, name: p.name, centre: p.centre || 'All' },
      function (e) { cb(null, e ? { status: 'error' } : { status: 'ok' }); });
  }

  /* getSessions */
  function h_getSessions(p, cb) {
    GET('sessions', 'batch_code=eq.' + encodeURIComponent(p.batchCode) + '&order=sess_no.asc', function (e, rows) {
      rows = rows || [];
      // displaySessNo: cosmetic rank among non-cancelled sessions only, so the
      // number shown doesn't drift ahead of the actual count of classes held.
      var displayNoByCode = {};
      rows.filter(function (r) { return r.session_type !== 'Cancelled'; })
        .sort(function (a, b) { return new Date(a.session_date) - new Date(b.session_date); })
        .forEach(function (r, idx) { displayNoByCode[r.session_code] = idx + 1; });
      cb(null, { sessions: rows.map(function (r) {
        return { sessionCode: r.session_code, batchCode: r.batch_code,
          sessionDate: toDMY(r.session_date), sessNo: r.sess_no,
          displaySessNo: displayNoByCode[r.session_code] || r.sess_no,
          instructor: r.instructor, sessionType: r.session_type, topic: r.topic };
      }) });
    });
  }

  /* createSession */
  function h_createSession(p, cb) {
    GET('sessions', 'batch_code=eq.' + encodeURIComponent(p.batchCode) +
      '&select=sess_no,session_type,session_date&order=sess_no.desc', function (e, rows) {
      rows = rows || [];
      // FIXED 2026-08-27: the front end (createExtraSession in instructor-portal.html)
      // has always had error handling for a 'session_exists_today' reason, but this
      // function never actually checked for or returned it — so instructors could
      // (and routinely did, across multiple centres) create two or more real sessions
      // for the same batch on the same date with zero warning. That's exactly what
      // happens after a cancel-then-recreate: cancel the regular slot, then create an
      // "Extra" session for what was meant to be a replacement, but land on the same
      // date by mistake — the app silently allows it, and the extra session becomes
      // invisible to anyone relying on a single "today's session" lookup (see the
      // h_getStudentPortalData / h_getInstructorTodaySessions fixes from the same date).
      // A cancelled row on that date doesn't block a new one — cancelling and then
      // deliberately adding a real replacement for the same day is a legitimate flow.
      var targetDate = p.sessionDate || todayYMD();
      var dupeExists = rows.some(function (r) { return r.session_date === targetDate && r.session_type !== 'Cancelled'; });
      if (dupeExists) { cb(null, { status: 'error', reason: 'session_exists_today' }); return; }
      var nextNo   = rows.length ? (Number(rows[0].sess_no || 0) + 1) : 1;
      // displaySessNo is a cosmetic count of non-cancelled sessions only, so the
      // "Session N" label students/instructors see doesn't drift ahead of the
      // actual number of classes held whenever an earlier session was cancelled.
      var nonCancelledCount = rows.filter(function (r) { return r.session_type !== 'Cancelled'; }).length;
      var displayNo = nonCancelledCount + 1;
      var sessCode = p.batchCode + '-S' + String(nextNo).padStart(2, '0');
      // Work out which syllabus day (if any) this session's topic corresponds to
      // — null for a custom/off-syllabus topic (factory visit, makeup session
      // with its own description, etc.) so it doesn't consume a syllabus day.
      // See computeSyllabusProgress for why this matters.
      GET('batches', 'batch_code=eq.' + encodeURIComponent(p.batchCode) + '&select=course,type,start_date,visit_day&limit=1', function (eb, bRows) {
        var syllabus = resolveSyllabusForBatch(bRows && bRows[0]);
        var range = p.topic ? findSyllabusRange(syllabus, p.topic, p.perSession)
                            : { from: null, to: null };
        POST('sessions', 'on_conflict=session_code', {
          session_code: sessCode, batch_code: p.batchCode,
          session_date: p.sessionDate || todayYMD(), sess_no: nextNo,
          instructor: p.instructor || '', session_type: p.sessionType || 'Scheduled', topic: p.topic || '',
          syllabus_day: range.from, syllabus_day_to: range.to
        }, function (e2) { cb(null, e2 ? { status: 'error' } : { status: 'ok', sessionCode: sessCode, sessNo: nextNo, displaySessNo: displayNo }); });
      });
    });
  }

  /* getSessionReport */
  function h_sessionReport(p, cb) {
    var batch = p.batchCode;
    var sess, stus, atts; var n = 0;
    function done() {
      if (++n < 3) return;
      // displaySessNo: cosmetic rank among non-cancelled sessions only (date order), so
      // the "Session N" number shown in reports doesn't drift ahead of the actual count
      // of classes held whenever an earlier session was cancelled.
      var displayNoByCode = {};
      (sess || []).filter(function (s) { return s.session_type !== 'Cancelled'; })
        .slice().sort(function (a, b) { return new Date(a.session_date) - new Date(b.session_date); })
        .forEach(function (s, idx) { displayNoByCode[s.session_code] = idx + 1; });
      var sessions = (sess || []).map(function (s) {
        var cancelled = s.session_type === 'Cancelled';
        var af  = (atts || []).filter(function (a) { return a.session_code === s.session_code; });
        var rtg = af.map(function (a) { return Number(a.feedback_score || 0); }).filter(Boolean);
        var avg = rtg.length ? (rtg.reduce(function (t, v) { return t + v; }, 0) / rtg.length).toFixed(1) : 0;
        var isConfirmed = af.some(function(a) { return a.instructor_verified; });
        // Cancelled sessions never happened — there's nothing to confirm, so they get their
        // own status rather than showing up as "pending" and nagging for finalisation.
        var attStatus = cancelled ? 'cancelled' : (isConfirmed ? 'confirmed' : 'pending');
        return { sessionCode: s.session_code, sessNo: s.sess_no,
          displaySessNo: displayNoByCode[s.session_code] || s.sess_no,
          sessionDate: toDMY(s.session_date), date: toDMY(s.session_date), topic: s.topic || '',
          sessionType: s.session_type || 'Scheduled', instructor: s.instructor || '',
          avgScore: Number(avg), presentCount: af.filter(function (a) { return a.attendance !== 'Absent'; }).length,
          attStatus: attStatus, cancelled: cancelled };
      });
      // Cancelled sessions are excluded from the attendance percentage denominator
      // entirely — a class that never happened shouldn't count against or for anyone.
      var countedSessions = sessions.filter(function (se) { return !se.cancelled; });
      var students = (stus || []).map(function (s) {
        var sid = String(s.student_id);
        var att = sessions.map(function (se) {
          var hit = (atts || []).find(function (a) {
            return a.session_code === se.sessionCode && String(a.student_id) === sid;
          });
          return { sessionCode: se.sessionCode, attended: !!(hit && hit.attendance !== 'Absent') };
        });
        var countedAtt = att.filter(function (a) {
          return countedSessions.some(function (se) { return se.sessionCode === a.sessionCode; });
        });
        var pct = countedSessions.length ? Math.round(countedAtt.filter(function (a) { return a.attended; }).length / countedSessions.length * 100) : 0;
        return { enrollmentNo: sid, name: s.name, mobileLast4: s.mobile_last4 || s.dob,
          streakPct: pct, attendedSessions: att };
      });
      cb(null, { status: 'ok', totalStudents: students.length, totalSessions: sessions.length,
        sessions: sessions, students: students });
    }
    GET('sessions',             'batch_code=eq.' + encodeURIComponent(batch) + '&order=sess_no.asc', function (e, r) { sess = r || []; done(); });
    resolveStudentsForBatch(batch, function (e, r) { stus = r || []; done(); });
    GET('attendance_feedback',  'batch_code=eq.' + encodeURIComponent(batch),                           function (e, r) { atts = r || []; done(); });
  }

  /* getSessionAttendance */
  function h_sessionAttendance(p, cb) {
    var sc = p.sessionCode;
    var bc = p.batchCode;
    if (!sc) { cb(null, { status: 'error', message: 'missing sessionCode' }); return; }
    GET('sessions', 'session_code=eq.' + encodeURIComponent(sc), function(e, sRows) {
      if (e) { cb(e, null); return; }
      var sess = sRows && sRows[0];
      if (!sess) {
        cb(null, { status: 'error', message: 'Session not found' });
        return;
      }
      var batch = bc || sess.batch_code;
      resolveStudentsForBatch(batch, function(e2, students) {
        if (e2) { cb(e2, null); return; }
        GET('attendance_feedback', 'session_code=eq.' + encodeURIComponent(sc), function(e3, atts) {
          if (e3) { cb(e3, null); return; }
          var attMap = {};
          (atts || []).forEach(function(a) {
            attMap[String(a.student_id).toUpperCase()] = a;
          });
          var mappedStudents = (students || []).map(function(s) {
            var sid = String(s.student_id).toUpperCase();
            var att = attMap[sid];
            var isAbsent = false;
            var marked = false;
            var markedBy = '';
            var resolvedAddress = '';
            if (att) {
              marked = true;
              markedBy = att.marked_by || (att.instructor_verified ? 'instructor' : 'self');
              resolvedAddress = att.resolved_address || '';
              if (att.instructor_override === 'absent') {
                isAbsent = true;
              } else if (att.instructor_override === 'present') {
                isAbsent = false;
              } else {
                isAbsent = (att.attendance === 'Absent');
              }
            }
            return {
              enrollmentNo: s.student_id,
              name: s.name,
              marked: marked,
              markedAt: att ? att.marked_at : '',
              markedBy: markedBy,
              status: marked ? (isAbsent ? 'absent' : 'present') : 'pending',
              resolvedAddress: resolvedAddress,
              locationStatus: att ? att.location_status : '',
              geoStatus:    att ? (att.geo_status || null) : null,
              geoDistanceM: att && att.geo_distance_m != null ? Number(att.geo_distance_m) : null
            };
          });
          var presentCount = mappedStudents.filter(function(s) { return s.status === 'present'; }).length;
          var isConfirmed = (atts || []).some(function(a) { return a.instructor_verified; });
          var sessionObj = {
            sessionCode: sess.session_code,
            batchCode: sess.batch_code,
            sessionDate: sess.session_date,
            sessionNo: sess.sess_no,
            instructor: sess.instructor,
            topic: sess.topic,
            attStatus: isConfirmed ? 'confirmed' : 'pending',
            presentCount: presentCount,
            absentCount: mappedStudents.length - presentCount,
            confirmedBy: '',
            confirmedAt: ''
          };
          cb(null, {
            status: 'ok',
            session: sessionObj,
            students: mappedStudents,
            presentCount: presentCount,
            totalCount: mappedStudents.length
          });
        });
      });
    });
  }

  /* getPendingAttendanceSessions */

  /* ── h_closeOutAttendance — record absence, don't infer it ──────────────────────────
     2026-10-21, per Sunil: "also record absenteism".

     The portal only ever wrote 'Present'. An absence was the ABSENCE of a row,
     which made a student who skipped class indistinguishable from a class the
     instructor never marked — and meant the counsellor risk alerts, which work
     off marked rows, showed a chronic absentee as 100% attendance.

     This closes out past sessions: any enrolled student with no row on a session
     that has already finished gets an explicit 'Absent'.

     The one rule that matters: only sessions with at least one 'Present' are
     touched. That is the proof the class actually ran and someone was marking.
     A session nobody marked stays blank — turning an unmarked class into
     everyone-absent would be far worse than leaving the gap visible, and the
     instructor health banner already chases those separately.

     Students are never marked absent for sessions before they enrolled.
     Fire-and-forget from the instructor portal; safe to run repeatedly. */
  async function h_closeOutAttendance(p, cb) {
    function getP(table, qs) {
      return new Promise(function (resolve) { GET(table, qs, function (e, d) { resolve(e ? [] : (d || [])); }); });
    }
    try {
      var who = p.instructorName || '';
      var today = todayYMD();
      var since = new Date(); since.setDate(since.getDate() - 14);
      var sinceYMD = since.toISOString().slice(0, 10);

      var batches = await getP('batches', '');
      if (who) {
        batches = batches.filter(function (b) {
          return sameName(b.instructor, who) || sameName(b.co_instructor, who);
        });
      }
      var codes = batches.map(function (b) { return b.batch_code; }).filter(Boolean);
      if (!codes.length) { cb(null, { status: 'ok', created: 0 }); return; }
      var inList = codes.map(encodeURIComponent).join(',');

      // Finished sessions only — today's is still open for marking.
      var sessions = (await getP('sessions',
        'batch_code=in.(' + inList + ')&session_date=lt.' + today + '&session_date=gte.' + sinceYMD))
        .filter(function (s) { return !(s.is_cancelled || s.session_type === 'Cancelled'); });
      if (!sessions.length) { cb(null, { status: 'ok', created: 0 }); return; }

      var sList = sessions.map(function (s) { return encodeURIComponent(s.session_code); }).join(',');
      var att = await getP('attendance_feedback',
        'session_code=in.(' + sList + ')&select=session_code,student_id,attendance');
      var enrol = (await getP('enrollments',
        'batch_code=in.(' + inList + ')&select=student_id,batch_code,status,enrolled_at'))
        .filter(function (e) { return _enrolmentIsLive(e.status); });

      var marked = {}, ranSession = {};
      att.forEach(function (a) {
        marked[a.session_code + '|' + a.student_id] = true;
        if (a.attendance === 'Present' || a.attendance === 'Late') ranSession[a.session_code] = true;
      });

      var rows = [];
      sessions.forEach(function (s) {
        if (!ranSession[s.session_code]) return;           // class never ran / never marked
        enrol.forEach(function (e) {
          if (e.batch_code !== s.batch_code) return;
          if (e.enrolled_at && String(e.enrolled_at).slice(0, 10) > s.session_date) return;
          if (marked[s.session_code + '|' + e.student_id]) return;
          rows.push({
            session_code: s.session_code, student_id: e.student_id, batch_code: s.batch_code,
            attendance: 'Absent', marked_at: nowISO(),
            marked_by: 'system (auto-absent)', instructor_verified: false
          });
        });
      });
      if (!rows.length) { cb(null, { status: 'ok', created: 0 }); return; }
      POST('attendance_feedback', '', rows, function (e) {
        cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', created: rows.length });
      });
    } catch (err) {
      cb(null, { status: 'error', reason: String(err) });
    }
  }

  /* ── h_getAttendanceHealth — why can't my students mark attendance right now? ─────────
     2026-09-11/12, per instruction: "i dont want any attendance issue going forward...
     instructor should get a notification as to if batch date is over or something else".
     Returns one plain-English issue per batch the instructor owns, so a blocked student
     surfaces on the instructor's own screen instead of arriving as an email hours later.
     Severities: 'block' (nobody can mark), 'warn' (marking possible but something's off). */
  async function h_getAttendanceHealth(p, cb) {
    function getP(table, qs) {
      return new Promise(function (resolve) { GET(table, qs, function (e, d) { resolve(e ? [] : (d || [])); }); });
    }
    try {
      var who = p.instructorName || '';
      var today = todayYMD();
      var batches = await getP('batches', '');
      if (who) {
        batches = batches.filter(function (b) {
          if (sameName(b.instructor, who)) return true;
          if (!sameName(b.co_instructor, who)) return false;
          if (b.co_instructor_from && b.co_instructor_from > today) return false;
          if (b.co_instructor_until && b.co_instructor_until < today) return false;
          return true;
        });
      }
      // Only batches that are running today, or ended within the last 14 days (where a
      // pending test or a missed mark is still worth chasing).
      var recent = new Date(); recent.setDate(recent.getDate() - 14);
      var recentYMD = recent.toISOString().slice(0, 10);
      batches = batches.filter(function (b) {
        if (!b.end_date) return false;
        if (batchNotStarted(b.start_date)) return false;
        return String(b.end_date).slice(0, 10) >= recentYMD;
      });
      if (!batches.length) { cb(null, { status: 'ok', issues: [], count: 0 }); return; }

      var codes = batches.map(function (b) { return b.batch_code; });
      var inList = codes.map(encodeURIComponent).join(',');
      var results = await Promise.all([
        getP('sessions', 'batch_code=in.(' + inList + ')&session_date=eq.' + today),
        getP('students', 'batch_code=in.(' + inList + ')&select=student_id,name,batch_code'),
        getP('online_tests', 'status=in.(Live,Active,Scheduled)'),
      ]);
      var todaySessions = results[0], students = results[1], liveTests = results[2];

      var studentsByBatch = {};
      students.forEach(function (st) {
        var bc = String(st.batch_code || '').toUpperCase();
        (studentsByBatch[bc] = studentsByBatch[bc] || []).push(st);
      });

      // Attendance rows for today's sessions (one query, only if there are sessions)
      var attBySession = {};
      var todayCodes = todaySessions.map(function (s) { return s.session_code; }).filter(Boolean);
      if (todayCodes.length) {
        var atts = await getP('attendance_feedback', 'session_code=in.(' + todayCodes.map(encodeURIComponent).join(',') + ')&select=session_code,student_id');
        atts.forEach(function (a) { (attBySession[a.session_code] = attBySession[a.session_code] || []).push(a.student_id); });
      }

      // Unsubmitted live tests, so an ended batch with an open test still gets chased
      var testsByBatch = {};
      liveTests.forEach(function (t) {
        if (t.test_type === 'Assignment' || t.test_type === 'Portfolio Upload') return;
        String(t.batch_codes || t.batch_code || '').toUpperCase().split(',').forEach(function (c) {
          c = c.trim(); if (c) (testsByBatch[c] = testsByBatch[c] || []).push(t);
        });
      });
      var testIds = liveTests.map(function (t) { return t.test_id; });
      var submittedBy = {};
      if (testIds.length) {
        var resp = await getP('test_responses', 'test_id=in.(' + testIds.map(encodeURIComponent).join(',') + ')&select=test_id,student_id');
        resp.forEach(function (r) { submittedBy[r.test_id + '|' + r.student_id] = true; });
      }

      var nowHr = new Date().getHours();
      var issues = [];
      batches.forEach(function (b) {
        var bc = String(b.batch_code).toUpperCase();
        var roster = studentsByBatch[bc] || [];
        var ended = batchHasEnded(b.end_date);
        var slot = b.batch_slot || 'Full Day';
        var win = { open: 8, close: 24 };
        if (slot === 'First Half') win = { open: 8, close: 14 };
        else if (slot === 'Second Half') win = { open: 12, close: 20 };

        var sess = todaySessions.filter(function (s) {
          return String(s.batch_code).toUpperCase() === bc && s.session_type !== 'Cancelled' && s.is_cancelled !== true;
        });
        var cancelledToday = todaySessions.some(function (s) {
          return String(s.batch_code).toUpperCase() === bc && (s.session_type === 'Cancelled' || s.is_cancelled === true);
        });

        // Any live test nobody has submitted yet — the reason this matters on an ENDED
        // batch is that the student portal's Begin Test card lives on the Today tab.
        var pendingTest = [];
        (testsByBatch[bc] || []).forEach(function (t) {
          var missing = roster.filter(function (st) { return !submittedBy[t.test_id + '|' + st.student_id]; });
          if (missing.length) pendingTest.push({ title: t.title || 'Online test', missing: missing.length, names: missing.slice(0, 5).map(function (m) { return m.name; }) });
        });

        function add(sev, code, msg, action) {
          issues.push({ batchCode: b.batch_code, course: b.course || '', centre: b.centre || '',
            endDate: b.end_date, slot: slot, severity: sev, code: code, message: msg, action: action || '',
            students: roster.length });
        }

        if (ended) {
          if (pendingTest.length) {
            pendingTest.forEach(function (t) {
              add('block', 'ended_with_open_test',
                'Batch ended ' + toDMY(b.end_date) + ' but "' + t.title + '" is still open — ' + t.missing + ' student' + (t.missing > 1 ? 's have' : ' has') + " not submitted (" + t.names.join(', ') + ').',
                'Students can still take it from My Tests. Close the test once everyone is done.');
            });
          }
          return; // an ended batch has no attendance left to take
        }

        if (cancelledToday && !sess.length) {
          add('warn', 'cancelled_today', "Today's session is cancelled — no attendance will be recorded.", 'Reschedule it from Attendance if the class actually ran.');
          return;
        }
        if (!sess.length) {
          add('block', 'no_session_today',
            'No session exists for today, so students have nothing to mark.',
            nowHr < win.open ? 'It is created automatically from ' + win.open + ':00. Create it manually if class is earlier.'
                             : 'Open the Session tab to create it now.');
          return;
        }
        if (nowHr < win.open) {
          add('warn', 'window_not_open', 'Attendance opens at ' + win.open + ':00 for a ' + slot + ' batch.', '');
          return;
        }
        if (nowHr >= win.close) {
          var unmarkedLate = [];
          sess.forEach(function (sn) {
            var marked = attBySession[sn.session_code] || [];
            roster.forEach(function (st) { if (marked.indexOf(st.student_id) === -1) unmarkedLate.push(st.name); });
          });
          if (unmarkedLate.length) {
            add('block', 'window_closed',
              'Attendance closed at ' + win.close + ':00 for a ' + slot + ' batch — ' + unmarkedLate.length + ' student' + (unmarkedLate.length > 1 ? 's' : '') + ' never marked (' + unmarkedLate.slice(0, 5).join(', ') + ').',
              'Mark them yourself from Attendance → Open Attendance.');
          }
          return;
        }
        // Window is open — flag anyone still unmarked so it is chased before it closes
        sess.forEach(function (sn) {
          var marked = attBySession[sn.session_code] || [];
          var unmarked = roster.filter(function (st) { return marked.indexOf(st.student_id) === -1; });
          if (unmarked.length) {
            add('warn', 'unmarked_now',
              unmarked.length + ' of ' + roster.length + ' not marked yet (' + unmarked.slice(0, 5).map(function (u) { return u.name; }).join(', ') + ').',
              'Closes at ' + win.close + ':00.');
          }
        });
      });

      var order = { block: 0, warn: 1 };
      issues.sort(function (a, b2) { return (order[a.severity] - order[b2.severity]) || a.batchCode.localeCompare(b2.batchCode); });
      cb(null, { status: 'ok', issues: issues, count: issues.length,
        blockers: issues.filter(function (i) { return i.severity === 'block'; }).length });
    } catch (err) {
      cb(null, { status: 'error', reason: String(err), issues: [], count: 0 });
    }
  }

  async function h_getPendingAttendanceSessions(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }
    try {
      var instructorName = p.instructorName || '';
      var centre = p.centre || '';
      var bFilter = '';
      if (centre) {
        bFilter = 'centre=eq.' + encodeURIComponent(centre);
      }
      var batches = await getP('batches', bFilter);
      if (instructorName) {
        var _todayYMD_pend = todayYMD();
        batches = batches.filter(function(b) {
          if (sameName(b.instructor, instructorName)) return true;
          if (!sameName(b.co_instructor, instructorName)) return false;
          if (b.co_instructor_from && b.co_instructor_from > _todayYMD_pend) return false;
          if (b.co_instructor_until && b.co_instructor_until < _todayYMD_pend) return false;
          return true;
        });
      }
      var allowedBatchCodes = new Set(batches.map(function(b) { return String(b.batch_code).toUpperCase(); }));
      if (!allowedBatchCodes.size) {
        cb(null, { status: 'ok', pending: [], count: 0 });
        return;
      }
      var today = todayYMD();
      var cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 7);
      var cutoff = cutoffDate.toISOString().slice(0, 10);
      var sFilter = 'session_date=gte.' + cutoff + '&session_date=lte.' + today;
      var sessions = await getP('sessions', sFilter);
      sessions = sessions.filter(function(s) {
        // Cancelled sessions never happened — nothing to finalize, so don't nag about them.
        return allowedBatchCodes.has(String(s.batch_code).toUpperCase()) && s.session_type !== 'Cancelled';
      });
      if (!sessions.length) {
        cb(null, { status: 'ok', pending: [], count: 0 });
        return;
      }
      var sessionCodes = sessions.map(function(s) { return s.session_code; });
      var atts = await getP('attendance_feedback', 'session_code=in.(' + sessionCodes.map(encodeURIComponent).join(',') + ')');
      var attMap = {};
      (atts || []).forEach(function(a) {
        if (!attMap[a.session_code]) attMap[a.session_code] = [];
        attMap[a.session_code].push(a);
      });
      var pending = [];
      sessions.forEach(function(s) {
        var af = attMap[s.session_code] || [];
        var isConfirmed = af.some(function(a) { return a.instructor_verified; });
        if (!isConfirmed) {
          var presCount = af.filter(function(a) { return a.attendance !== 'Absent'; }).length;
          pending.push({
            sessionCode: s.session_code,
            batchCode: s.batch_code,
            sessionDate: toDMY(s.session_date),
            sessionNo: s.sess_no,
            instructor: s.instructor || '',
            topic: s.topic || '',
            attStatus: 'pending',
            presentCount: presCount,
            absentCount: af.length - presCount
          });
        }
      });
      cb(null, { status: 'ok', pending: pending, count: pending.length });
    } catch(err) {
      cb(err, null);
    }
  }

  /* instructorMarkAttendance */
  function h_instructorMarkAttendance(p, cb) {
    var sessionCode = p.sessionCode;
    var batchCode = p.batchCode;
    var marks = [];
    try { marks = JSON.parse(p.marks || '[]'); } catch(x) {}
    if (!sessionCode || !marks.length) { cb(null, { status: 'error', message: 'missing params' }); return; }
    var rows = marks.map(function(m) {
      var isAbsent = (m.status === 'absent' || m.status === 'Absent');
      return {
        session_code: sessionCode,
        student_id: String(m.enrollmentNo),
        batch_code: batchCode,
        attendance: isAbsent ? 'Absent' : 'Present',
        marked_at: nowISO(),
        marked_by: 'instructor',
        // Present rows added here (e.g. a student who forgot to self check-in but was
        // actually in class) are instructor-vouched, so mark them verified immediately
        // instead of sitting in the "Pending Verification" queue meant for self check-ins.
        instructor_verified: isAbsent ? false : true
      };
    });
    POST('attendance_feedback', 'on_conflict=session_code,student_id', rows, function(e) {
      if (e) { cb(null, { status: 'error', message: String(e) }); return; }
      cb(null, { status: 'ok', written: rows.length, updated: 0 });
    });
  }

  /* finaliseAttendance */
  function h_finaliseAttendance(p, cb) {
    var sc = p.sessionCode;
    if (!sc) { cb(null, { status: 'error', message: 'missing sessionCode' }); return; }
    PATCH('attendance_feedback', 'session_code=eq.' + encodeURIComponent(sc), { instructor_verified: true }, function(e) {
      if (e) { cb(null, { status: 'error', message: String(e) }); return; }
      GET('attendance_feedback', 'session_code=eq.' + encodeURIComponent(sc), function(e2, rows) {
        var present = 0; var absent = 0;
        (rows || []).forEach(function(r) {
          if (r.attendance === 'Absent') absent++; else present++;
        });
        cb(null, { status: 'ok', sessionCode: sc, presentCount: present, absentCount: absent });
      });
    });
  }

  /* getAttendanceCalendar */
  function h_attCalendar(p, cb) {
    var qs = 'order=session_date.asc,sess_no.asc';
    // Support both array (batchCodes) and scalar (batchCode) from callers
    if (p.batchCodes && p.batchCodes.length) {
      qs += '&batch_code=in.(' + p.batchCodes.map(encodeURIComponent).join(',') + ')';
    } else if (p.batchCode) {
      qs += '&batch_code=eq.' + encodeURIComponent(p.batchCode);
    }
    if (p.fromDate)  qs += '&session_date=gte.' + p.fromDate;
    if (p.toDate)    qs += '&session_date=lte.' + p.toDate;
    GET('sessions', qs, function (e, srows) {
      if (!srows || !srows.length) { cb(null, { status: 'ok', fromDate: p.fromDate, events: [] }); return; }
      var codes = srows.map(function (s) { return s.session_code; });
      // When called from the student portal, filter attendance by that student's ID
      // so their personal status (submitted/not) is shown, not the class aggregate
      var afQs = 'session_code=in.(' + codes.join(',') + ')';
      if (p.studentId) afQs += '&student_id=eq.' + encodeURIComponent(p.studentId);
      GET('attendance_feedback', afQs, function (e2, arows) {
        var today = todayYMD();
        var MO = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        var events = srows.map(function (s) {
          var iso  = s.session_date ? String(s.session_date).slice(0, 10) : '';
          var af   = (arows || []).filter(function (a) { return a.session_code === s.session_code; });
          var pres = af.filter(function (a) { return a.attendance !== 'Absent'; }).length;
          // For student view: today counts as completed if they already submitted (af.length > 0)
          // For instructor view (no studentId): today stays pending until session ends
          var stat = String(s.session_type || '').toLowerCase() === 'cancelled' ? 'cancelled'
            : (iso <= today)
              ? (af.length > 0 ? 'completed' : 'pending')
              : 'upcoming';
          var d = new Date(iso + 'T00:00:00');
          return { dateISO: iso, sessNo: s.sess_no, batchCode: s.batch_code,
            course: p.course || '', instructor: s.instructor, topic: s.topic || '',
            status: stat, totalStudents: af.length, presentCount: pres,
            day: String(d.getDate()), month: MO[d.getMonth()] || '' };
        });
        cb(null, { status: 'ok', fromDate: p.fromDate, events: events });
      });
    });
  }

  /* getBatchAssessmentSummary */
  function h_assessSummary(p, cb) {
    GET('assessments', 'batch_code=eq.' + encodeURIComponent(p.batchCode) + '&order=created_at.asc', function (e, tests) {
      if (!tests || !tests.length) { cb(null, { status: 'ok', tests: [], students: [] }); return; }
      var ids = tests.map(function (t) { return t.assessment_id; });
      GET('assessment_marks', 'assessment_id=in.(' + ids.join(',') + ')', function (e2, marks) {
        var byT = {};
        (marks || []).forEach(function (m) { if (!byT[m.assessment_id]) byT[m.assessment_id] = []; byT[m.assessment_id].push(m); });
        cb(null, { status: 'ok', tests: tests.map(function (t) {
          var ms = byT[t.assessment_id] || [];
          var maxMarks = Number(t.max_marks || 100) || 100;
          // Normalise to a percentage (marks / max_marks * 100) — never average raw marks,
          // since max_marks varies per test. Skip DNA / ungraded rows (marks === null).
          var pcts = ms
            .filter(function (m) { return m.marks !== null && m.marks !== undefined && m.marks !== ''; })
            .map(function (m) { return Math.round(100 * Number(m.marks) / maxMarks); });
          var avg = pcts.length ? Math.round(pcts.reduce(function (s, v) { return s + v; }, 0) / pcts.length) : 0;
          return { assessmentId: t.assessment_id, testName: t.test_name, testType: t.test_type,
            testDate: toDMY(t.held_on), totalMarks: t.max_marks, avgPct: avg, marks: ms };
        }) });
      });
    });
  }

  /* submitHODApprovalRequest */
  function h_hodApproval(p, cb) {
    var refCode = p.batchCode + '-HOD-' + (p.studentId || '');
    var notesVal = JSON.stringify({
      student_id: p.studentId,
      student_name: p.studentName,
      batch_code: p.batchCode,
      weekly_avg: p.weeklyAvg || 0,
      final_exam: p.finalExam || 0
    });
    GET('hod_approvals', 'ref_code=eq.' + encodeURIComponent(refCode) + '&status=eq.Pending', function(err, rows) {
      if (!err && rows && rows.length) {
        PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(rows[0].id), {
          centre: p.centre || '',
          requested_by: p.counselorName,
          created_at: nowISO(),
          notes: notesVal
        }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
      } else {
        POST('hod_approvals', null, {
          type: 'Diploma',
          ref_code: refCode,
          centre: p.centre || '',
          requested_by: p.counselorName,
          status: 'Pending',
          notes: notesVal
        }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
      }
    });
  }

  function h_getPendingHODApprovals(p, cb) {
    GET('hod_approvals', 'order=created_at.desc', function(e, rows) {
      if (e) { cb(null, { status: 'error', list: [] }); return; }
      var list = (rows || []).map(function(r) {
        var type = r.type || 'Diploma';
        var studentId = '';
        var batchCode = '';
        var studentName = '';
        var weeklyAvg = '';
        var finalExam = '';
        var fromBatch = '';
        var toBatch = '';
        var reason = '';
        var keepStudents = null, studentCount = null, feeRecords = null;

        if (r.notes) {
          try {
            var n = JSON.parse(r.notes);
            studentId = n.student_id || '';
            studentName = n.student_name || '';
            if (type === 'BatchDelete') {
              batchCode = n.batch_code || '';
              reason = n.reason || '';
              keepStudents = !!n.keep_students;
              studentCount = n.student_count;
              feeRecords = n.fee_records;
            } else if (type === 'SmartLearning') {
              batchCode = n.batch_code || '';
              studentCount = n.student_count;
              reason = (n.programme ? 'Smart Learning ' + n.programme : 'Smart Learning') + (n.note ? ' · ' + n.note : '');
              studentName = (n.students || []).map(function(x) { return x.name || x.id; }).slice(0, 6).join(', ');
            } else if (type === 'SLExtend') {
              batchCode = n.batch_code || '';
              reason = '+' + (n.days || 30) + ' days · ' + (n.reason || '') + (n.current_end ? ' (ends ' + n.current_end + ')' : '');
            } else if (type === 'BatchMove') {
              fromBatch = n.from_batch || '';
              toBatch = n.to_batch || '';
              reason = n.reason || '';
              batchCode = fromBatch; // so anything still reading the generic batchCode field gets something sensible
            } else {
              batchCode = n.batch_code || '';
              weeklyAvg = n.weekly_avg || '';
              finalExam = n.final_exam || '';
            }
          } catch(err) {}
        }

        if (!studentId && type !== 'BatchMove' && type !== 'BatchDelete' && type !== 'SmartLearning' && type !== 'SLExtend' && r.ref_code) {
          var parts = r.ref_code.split('-HOD-');
          if (parts.length === 2) {
            batchCode = parts[0];
            studentId = parts[1];
          }
        }

        return {
          approvalId: r.id,
          type: type,
          studentId: studentId,
          batchCode: batchCode,
          studentName: type === 'BatchDelete' ? ('Batch ' + batchCode) : (type === 'SmartLearning' ? (studentName || ('Batch ' + batchCode)) : (studentName || ('Student ' + studentId))),
          keepStudents: keepStudents,
          studentCount: studentCount,
          feeRecords: feeRecords,
          weeklyAvg: weeklyAvg,
          finalExam: finalExam,
          fromBatch: fromBatch,
          toBatch: toBatch,
          reason: reason,
          requestedBy: r.requested_by,
          requestedAt: r.created_at,
          status: r.status,
          reviewedBy: r.actioned_by,
          reviewedAt: r.actioned_at,
          note: r.notes
        };
      });
      cb(null, { status: 'ok', list: list });
    });
  }

  function h_reviewHODApproval(p, cb) {
    var appId = String(p.approvalId || '').trim();
    var status = String(p.status || '').trim();
    if (!appId || !status) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    
    GET('hod_approvals', 'id=eq.' + encodeURIComponent(appId), function(err, rows) {
      if (err || !rows || !rows.length) { cb(null, { status: 'error', reason: 'request_not_found' }); return; }
      var row = rows[0];
      var parsedNotes = {};
      try { parsedNotes = JSON.parse(row.notes || '{}'); } catch(e) { parsedNotes = {}; }

      function finalizeApproval(moveResult) {
        parsedNotes.review_note = p.note || '';
        parsedNotes.actioned_by = p.adminName || 'Admin';
        if (moveResult && (row.type === 'SmartLearning' || row.type === 'SLExtend')) parsedNotes.grant_result = moveResult;
        else if (moveResult) parsedNotes.move_result = moveResult;
        var notesVal;
        try { notesVal = JSON.stringify(parsedNotes); } catch(e2) { notesVal = row.notes || ''; }

        PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(appId), {
          status: status,
          actioned_by: p.adminName || 'Admin',
          actioned_at: nowISO(),
          notes: notesVal
        }, function(e) {
          if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
          var out = { status: 'ok' };
          if (moveResult && (row.type === 'SmartLearning' || row.type === 'SLExtend')) {
            out.granted = moveResult.granted; out.endsOn = moveResult.endsOn || moveResult.newEnd;
          } else if (moveResult) {
            out.hadAttendance = moveResult.hadAttendance;
            out.hasFeeRecord = moveResult.hasFeeRecord;
          }
          cb(null, out);
        });
      }

      // A "BatchMove" request is the one type where approving it has a real side effect
      // beyond the approval record itself — the student's enrollment only actually moves
      // HERE, on approval, never when the counsellor first submitted the request (see
      // h_submitBatchMoveRequest). Run the move first and only mark the request Approved
      // if it actually succeeds, so a failed move never leaves a false "approved" trail —
      // the request stays Pending and the HOD can retry.
      if (status === 'Approved' && row.type === 'BatchMove') {
        var sid = parsedNotes.student_id, fromBatch = parsedNotes.from_batch, toBatch = parsedNotes.to_batch;
        if (!sid || !fromBatch || !toBatch) { cb(null, { status: 'error', reason: 'This request is missing student/batch details and can\'t be applied.' }); return; }
        doMoveStudentToBatch(sid, fromBatch, toBatch, function(moveResult) {
          if (!moveResult || moveResult.status !== 'ok') {
            cb(null, { status: 'error', reason: (moveResult && moveResult.reason) || 'Could not move the student.' });
            return;
          }
          finalizeApproval(moveResult);
        });
        return;
      }

      // Smart Learning grant / extension (2026-11-27): same rule — apply first, then approve.
      if (status === 'Approved' && (row.type === 'SmartLearning' || row.type === 'SLExtend')) {
        slApplyApproval(row, parsedNotes, p.adminName, function(res) {
          if (!res || res.status !== 'ok') { cb(null, { status: 'error', reason: (res && res.reason) || 'Could not grant access.' }); return; }
          finalizeApproval(res);
        });
        return;
      }

      finalizeApproval(null);
    });
  }


  /* ── Smart Learning access (2026-11-27) ─────────────────────────────────────────────
     Per Sunil: a counsellor creates a Smart Learning DG/CSG batch, adds the students and
     sends it to the HOD for approval. Approving (h_reviewHODApproval, type 'SmartLearning')
     writes one sl_access row per student who has none yet: starts on the approval day, or
     the batch start date if that is later, and runs 3 calendar months. Students added after
     an approval are sent again the same way and get their own 3 months. When access ends
     the Smart Learning tab locks and the student portal falls back to the alumni view, so
     only the Diploma (and Alumni / Career Path) stays visible. Extensions are a separate
     request type, 'SLExtend', per student, approved by the HOD.
     Tables: sl_access, sl_progress (supabase/migration_smart_learning_access.sql). */
  var SL_ACCESS_MONTHS = 3;
  var SL_PASS_MICRO = 4;      // micro-quiz: 4 of 5
  var SL_PASS_TEST_PCT = 60;  // weekly tests and final
  var SL_COURSE_PROGRAMME = {
    'smart learning dg': 'DG', 'diamond graduate integrated': 'DG',
    'smart learning csg': 'CSG', 'coloured stone integrated': 'CSG', 'colored stone integrated': 'CSG'
  };
  function slProgrammeFor(course) { return SL_COURSE_PROGRAMME[String(course || '').trim().toLowerCase()] || ''; }

  /* The programme in order. A module with no `video` yet shows as "coming soon"; gating
     still applies, so nothing after an unfinished module opens. Film ids match films.js. */
  var SL_PROGRAMMES = {
    DG: { title: 'Smart Learning · Diamond Graduate', weeks: [
      { n: 1, title: 'Foundations of diamond', modules: [
        { id: 'dg-welcome', title: 'Welcome to the programme (Module 0)' },
        { id: 'dg-parts-polished', title: 'Parts of a Polished Diamond', film: 'Diamond Disassembled' },
        { id: 'dg-evolution-1a', title: 'Evolution of Diamonds · 1A · Why diamonds are valued' },
        { id: 'dg-evolution-1b', title: 'Evolution of Diamonds · 1B · Born in the Earth' },
        { id: 'dg-evolution-2a', title: 'Evolution of Diamonds · 2A · Mining' },
        { id: 'dg-evolution-2b', title: 'Evolution of Diamonds · 2B · From ore to brilliant' },
        { id: 'dg-morphology-1', title: 'Morphology of Rough · Part 1' },
        { id: 'dg-morphology-2', title: 'Morphology of Rough · Part 2' },
        { id: 'dg-rough-sorting', title: 'Rough Diamond Sorting' },
        { id: 'dg-planning-1', title: 'Rough Planning · Part 1' },
        { id: 'dg-planning-2', title: 'Rough Planning · Part 2' },
        { id: 'dg-origin-film', title: 'Origin of Rough · Film', film: 'From Earth’s Depths' },
        { id: 'dg-origin-1', title: 'Origin of Rough · Part 1' },
        { id: 'dg-origin-2', title: 'Origin of Rough · Part 2' },
        { id: 'dg-rough-trading', title: 'The Rough Diamond Trade' } ] },
      { n: 2, title: 'Clarity', modules: [
        { id: 'dg-clarity-1a', title: 'Clarity I · A · Tools, light and views', film: 'The Journey Inside a Diamond' },
        { id: 'dg-clarity-1b', title: 'Clarity I · B · The inclusions' },
        { id: 'dg-clarity-1c', title: 'Clarity I · C · Blemishes and structure' },
        { id: 'dg-clarity-2a', title: 'Clarity II · A · Weighing and the scale' },
        { id: 'dg-clarity-2b', title: 'Clarity II · B · Plotting and tools' } ] },
      { n: 3, title: 'Colour and carat', modules: [
        { id: 'dg-colour-grading', title: 'Colour Grading', film: 'Mystery of Diamond Color' },
        { id: 'dg-measurements', title: 'Measurements & Carat Weight' } ] },
      { n: 4, title: 'Cut', modules: [
        { id: 'dg-proportions', title: 'Estimating Proportions', film: 'Inside the Diamond' },
        { id: 'dg-cut-finish', title: 'Cut & Finish Grades', film: 'From Rough to Radiant' },
        { id: 'dg-fancy-shapes', title: 'Fancy Shapes' } ] },
      { n: 5, title: 'Identification', modules: [
        { id: 'dg-treatments', title: 'Colour & Clarity Treatments' },
        { id: 'dg-synthetics-imitations', title: 'Lab-Grown Diamonds & Imitations', film: 'CVD: Earth vs Lab' } ] },
      { n: 6, title: 'Trade and jewellery', modules: [
        { id: 'dg-pricing', title: 'Diamond Pricing' },
        { id: 'dg-jewellery-business', title: 'Jewelry Business Essentials' },
        { id: 'dg-assortment', title: 'Small Diamond Assortment' },
        { id: 'dg-settings', title: 'Settings in Jewellery' },
        { id: 'dg-mounted-jewellery', title: 'Grading Mounted Jewellery' },
        { id: 'dg-metal-qa', title: 'IGI Metal Quality Assurance' } ] }
    ] },
    CSG: { title: 'Smart Learning · Coloured Stone Graduate', weeks: [] }
  };

  function slTodayISO() { return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); }
  function slAddDaysISO(iso, n) {
    var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
  }
  function slAddMonthsISO(iso, n) {
    var p = iso.split('-').map(Number), y = p[0], m = p[1] - 1 + n, day = p[2];
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, last))).toISOString().slice(0, 10);
  }
  function slStartFor(batchStart) {
    var today = slTodayISO(), bs = String(batchStart || '').slice(0, 10);
    return (/^\d{4}-\d{2}-\d{2}$/.test(bs) && bs > today) ? bs : today;
  }
  function slEffectiveEnd(row) { return String(row.ends_on || '').slice(0, 10); }
  function slIsActive(row) {
    var t = slTodayISO();
    return row.status === 'Active' && String(row.starts_on).slice(0, 10) <= t && slEffectiveEnd(row) >= t;
  }

  function slStudentIdsForBatch(batchCode, cb) {
    h_getStudents({ batchCode: batchCode }, function (e, d) {
      cb(((d && d.students) || []).map(function (s) {
        return { id: String(s.enrollmentNo || '').trim().toUpperCase(), name: s.name || '' };
      }).filter(function (s) { return s.id; }));
    });
  }

  /* Counsellor → HOD. One request per batch (ref '<BATCH>-SL'); re-sending while one is
     pending refreshes it. Approving covers every student in the batch without access. */
  function h_submitSmartLearningRequest(p, cb) {
    var bc = String(p.batchCode || '').trim().toUpperCase();
    if (!bc) { cb(null, { status: 'error', reason: 'Missing batch.' }); return; }
    GET('batches', 'batch_code=eq.' + encodeURIComponent(bc) + '&select=batch_code,course,centre,start_date&limit=1', function (eB, bRows) {
      var b = bRows && bRows[0];
      if (eB || !b) { cb(null, { status: 'error', reason: 'Batch ' + bc + ' was not found.' }); return; }
      var prog = slProgrammeFor(b.course);
      if (!prog) { cb(null, { status: 'error', reason: b.course + ' is not a Smart Learning course.' }); return; }
      slStudentIdsForBatch(bc, function (studs) {
        GET('sl_access', 'batch_code=eq.' + encodeURIComponent(bc) + '&select=student_id', function (eA, aRows) {
          var have = {}; (aRows || []).forEach(function (r) { have[String(r.student_id).toUpperCase()] = 1; });
          var waiting = studs.filter(function (s) { return !have[s.id]; });
          if (!waiting.length) {
            cb(null, { status: 'error', reason: studs.length ? 'Every student in this batch already has access.' : 'Add students to the batch first.' });
            return;
          }
          var refCode = bc + '-SL';
          var notesVal = JSON.stringify({ batch_code: bc, course: b.course, programme: prog,
            student_count: waiting.length, students: waiting.slice(0, 60), note: String(p.note || '').trim() });
          GET('hod_approvals', 'ref_code=eq.' + encodeURIComponent(refCode) + '&status=eq.Pending', function (err, rows) {
            if (!err && rows && rows.length) {
              PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(rows[0].id), {
                centre: b.centre || p.centre || '', requested_by: p.counselorName || '', created_at: nowISO(), notes: notesVal
              }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', count: waiting.length }); });
            } else {
              POST('hod_approvals', null, {
                type: 'SmartLearning', ref_code: refCode, centre: b.centre || p.centre || '',
                requested_by: p.counselorName || '', status: 'Pending', notes: notesVal
              }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', count: waiting.length }); });
            }
          });
        });
      });
    });
  }

  /* Counsellor → HOD: extend one student's access by `days` (default 30). */
  function h_submitSmartLearningExtension(p, cb) {
    var sid = String(p.studentId || '').trim().toUpperCase();
    var bc = String(p.batchCode || '').trim().toUpperCase();
    var days = Math.max(1, Math.min(180, parseInt(p.days, 10) || 30));
    var reason = String(p.reason || '').trim();
    if (!sid || !bc) { cb(null, { status: 'error', reason: 'Missing student or batch.' }); return; }
    if (!reason) { cb(null, { status: 'error', reason: 'Please give a reason for the extension.' }); return; }
    GET('sl_access', 'student_id=eq.' + encodeURIComponent(sid) + '&batch_code=eq.' + encodeURIComponent(bc) + '&limit=1', function (eA, aRows) {
      var a = aRows && aRows[0];
      if (eA || !a) { cb(null, { status: 'error', reason: 'This student has no Smart Learning access to extend yet.' }); return; }
      var refCode = bc + '-SLX-' + sid;
      var notesVal = JSON.stringify({ student_id: sid, student_name: p.studentName || '', batch_code: bc,
        days: days, reason: reason, current_end: slEffectiveEnd(a) });
      GET('hod_approvals', 'ref_code=eq.' + encodeURIComponent(refCode) + '&status=eq.Pending', function (err, rows) {
        if (!err && rows && rows.length) {
          PATCH('hod_approvals', 'id=eq.' + encodeURIComponent(rows[0].id), {
            centre: p.centre || '', requested_by: p.counselorName || '', created_at: nowISO(), notes: notesVal
          }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
        } else {
          POST('hod_approvals', null, { type: 'SLExtend', ref_code: refCode, centre: p.centre || '',
            requested_by: p.counselorName || '', status: 'Pending', notes: notesVal
          }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
        }
      });
    });
  }

  /* Runs inside h_reviewHODApproval before the request is marked Approved, so a failed
     grant leaves it Pending for the HOD to retry (same rule as BatchMove). */
  function slApplyApproval(row, notes, adminName, cb) {
    if (row.type === 'SLExtend') {
      var sid = String(notes.student_id || '').toUpperCase(), bc = String(notes.batch_code || '').toUpperCase();
      var days = Math.max(1, Math.min(180, parseInt(notes.days, 10) || 30));
      GET('sl_access', 'student_id=eq.' + encodeURIComponent(sid) + '&batch_code=eq.' + encodeURIComponent(bc) + '&limit=1', function (e, rows) {
        var a = rows && rows[0];
        if (e || !a) { cb({ status: 'error', reason: 'No Smart Learning access found for ' + sid + ' in ' + bc + '.' }); return; }
        var base = slEffectiveEnd(a) > slTodayISO() ? slEffectiveEnd(a) : slTodayISO();
        var newEnd = slAddDaysISO(base, days);
        PATCH('sl_access', 'id=eq.' + encodeURIComponent(a.id), {
          ends_on: newEnd, status: 'Active', extended_by: adminName || 'Admin', extended_at: nowISO(),
          extension_note: (a.extension_note ? a.extension_note + ' | ' : '') + days + ' days: ' + (notes.reason || '')
        }, function (e2) {
          cb(e2 ? { status: 'error', reason: 'Could not extend access: ' + String(e2) } : { status: 'ok', newEnd: newEnd });
        });
      });
      return;
    }
    var bc2 = String(notes.batch_code || '').toUpperCase();
    GET('batches', 'batch_code=eq.' + encodeURIComponent(bc2) + '&select=batch_code,course,start_date&limit=1', function (eB, bRows) {
      var b = bRows && bRows[0];
      if (eB || !b) { cb({ status: 'error', reason: 'Batch ' + bc2 + ' was not found.' }); return; }
      var prog = slProgrammeFor(b.course);
      if (!prog) { cb({ status: 'error', reason: b.course + ' is not a Smart Learning course.' }); return; }
      slStudentIdsForBatch(bc2, function (studs) {
        GET('sl_access', 'batch_code=eq.' + encodeURIComponent(bc2) + '&select=student_id', function (eA, aRows) {
          var have = {}; (aRows || []).forEach(function (r) { have[String(r.student_id).toUpperCase()] = 1; });
          var start = slStartFor(b.start_date), end = slAddMonthsISO(start, SL_ACCESS_MONTHS);
          var add = studs.filter(function (s) { return !have[s.id]; }).map(function (s) {
            return { student_id: s.id, batch_code: bc2, programme: prog, starts_on: start, ends_on: end,
              approval_id: String(row.id), approved_by: adminName || 'Admin', approved_at: nowISO(), status: 'Active' };
          });
          if (!add.length) { cb({ status: 'error', reason: studs.length ? 'Every student in this batch already has access.' : 'This batch has no students yet.' }); return; }
          xhr('POST', 'sl_access', '', add, 'return=minimal', function (eI) {
            if (eI) { cb({ status: 'error', reason: 'Could not grant access: ' + String(eI.message || eI) }); return; }
            cb({ status: 'ok', granted: add.length, startsOn: start, endsOn: end });
          });
        });
      });
    });
  }

  /* Counsellor batch cards: latest request state and how many students have access. */
  function h_getSmartLearningStates(p, cb) {
    GET('hod_approvals', 'type=eq.SmartLearning&order=created_at.desc&select=ref_code,status,actioned_by,actioned_at,notes', function (e, rows) {
      GET('sl_access', 'select=batch_code,student_id,ends_on,status', function (e2, aRows) {
        var req = {}, granted = {};
        (rows || []).forEach(function (r) {
          var bc = String(r.ref_code || '').replace(/-SL$/, '').toUpperCase();
          if (req[bc]) return; // newest first
          var n = {}; try { n = JSON.parse(r.notes || '{}'); } catch (x) {}
          req[bc] = { state: r.status, actionedBy: r.actioned_by || '', actionedAt: r.actioned_at || '',
            count: n.student_count || 0, reviewNote: n.review_note || '' };
        });
        (aRows || []).forEach(function (a) {
          var bc = String(a.batch_code).toUpperCase();
          var g = granted[bc] || (granted[bc] = { count: 0, students: {} });
          g.count++; g.students[String(a.student_id).toUpperCase()] = slEffectiveEnd(a);
        });
        cb(null, { status: 'ok', requests: req, granted: granted });
      });
    });
  }

  /* ── Admin · Smart Learning tab (2026-11-27, per Sunil) ───────────────────────────────
     Week-wise schedule, quizzes and tests for DG and CSG, learner counts, and manual
     assignment of a programme to an internal team member for training. An internal grant
     is an sl_access row with student_id 'STAFF:<NAME>' and batch_code 'INTERNAL-<DG|CSG>'. */
  function slStaffKey(name) { return 'STAFF:' + String(name || '').trim().toUpperCase(); }
  function h_getSmartLearningAdmin(p, cb) {
    GET('sl_videos', 'select=programme,module_id', function (e0, vRows) {
    var vset = {}; (vRows || []).forEach(function (r) { vset[r.programme + '|' + r.module_id] = 1; });
    GET('sl_access', 'select=id,student_id,batch_code,programme,starts_on,ends_on,status,approved_by,approved_at,extension_note&order=created_at.desc', function (e1, aRows) {
      GET('sl_progress', 'select=student_id,programme,module_id,quiz_best,passed_at', function (e2, pRows) {
        GET('users_public', 'is_active=eq.true&select=name,role&order=name.asc', function (e3, uRows) {
          var passed = {}, learners = {};
          (pRows || []).forEach(function (r) { if (r.passed_at) { var k = r.programme + '|' + r.module_id; passed[k] = (passed[k] || 0) + 1; } });
          var today = slTodayISO(), internal = [], batches = {};
          (aRows || []).forEach(function (a) {
            var active = slIsActive(a), bc = String(a.batch_code || '').toUpperCase();
            if (/^INTERNAL-/.test(bc)) {
              internal.push({ id: a.id, person: String(a.student_id).replace(/^STAFF:/, ''), programme: a.programme, startsOn: String(a.starts_on).slice(0, 10),
                endsOn: slEffectiveEnd(a), status: a.status, active: active, by: a.approved_by || '', note: a.extension_note || '' });
            } else if (active) {
              var b = batches[a.programme + '|' + bc] || (batches[a.programme + '|' + bc] = { programme: a.programme, batch: bc, learners: 0, startsOn: String(a.starts_on).slice(0, 10), endsOn: slEffectiveEnd(a) });
              b.learners++;
            }
          });
          var progs = {};
          Object.keys(SL_PROGRAMMES).forEach(function (k) {
            var d = SL_PROGRAMMES[k];
            progs[k] = { title: d.title, weeks: d.weeks.map(function (w) {
              return { n: w.n, title: w.title, test: { passed: passed[k + '|week-' + w.n] || 0 }, modules: w.modules.map(function (m) {
                return { id: m.id, title: m.title, film: m.film || '', video: !!(m.video || vset[k + '|' + m.id]), passed: passed[k + '|' + m.id] || 0 };
              }) };
            }), finalPassed: passed[k + '|final'] || 0 };
          });
          cb(null, { status: 'ok', programmes: progs, rules: { passMicro: SL_PASS_MICRO, passTestPct: SL_PASS_TEST_PCT, accessMonths: SL_ACCESS_MONTHS, microQuestions: 5 },
            people: (uRows || []).map(function (u) { return { name: u.name, role: u.role }; }), internal: internal,
            batches: Object.keys(batches).map(function (k) { return batches[k]; }), today: today });
        });
      });
    });
    });
  }
  function h_assignSmartLearningInternal(p, cb) {
    var prog = String(p.programme || '').toUpperCase(), person = String(p.person || '').trim();
    if (!SL_PROGRAMMES[prog] || !person) { cb(null, { status: 'error', reason: 'Choose a person and a programme.' }); return; }
    var days = Math.max(0, Math.min(730, parseInt(p.days, 10) || 0));
    var start = slTodayISO(), end = days ? slAddDaysISO(start, days) : '2099-12-31';
    var sid = slStaffKey(person), bc = 'INTERNAL-' + prog;
    GET('sl_access', 'student_id=eq.' + encodeURIComponent(sid) + '&batch_code=eq.' + encodeURIComponent(bc) + '&limit=1', function (e, rows) {
      var ex = rows && rows[0];
      if (ex) {
        PATCH('sl_access', 'id=eq.' + encodeURIComponent(ex.id), { starts_on: start, ends_on: end, status: 'Active', approved_by: p.adminName || 'Admin', approved_at: nowISO(), extension_note: String(p.note || '') }, function (e2) {
          cb(null, e2 ? { status: 'error', reason: 'Could not update access: ' + String(e2) } : { status: 'ok', endsOn: end, updated: true });
        });
        return;
      }
      xhr('POST', 'sl_access', '', [{ student_id: sid, batch_code: bc, programme: prog, starts_on: start, ends_on: end, status: 'Active',
        approved_by: p.adminName || 'Admin', approved_at: nowISO(), extension_note: String(p.note || '') }], 'return=minimal', function (eI) {
        cb(null, eI ? { status: 'error', reason: 'Could not give access: ' + String(eI.message || eI) } : { status: 'ok', endsOn: end });
      });
    });
  }
  function h_revokeSmartLearningInternal(p, cb) {
    var id = String(p.id || '');
    if (!id) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    PATCH('sl_access', 'id=eq.' + encodeURIComponent(id) + '&batch_code=like.INTERNAL-*', { status: 'Revoked' }, function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* Student portal: the programme with each module's state. */
  function h_getMySmartLearning(p, cb) {
    var sid = String(p.studentId || '').trim().toUpperCase();
    if (!sid) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    GET('sl_access', 'student_id=eq.' + encodeURIComponent(sid) + '&order=starts_on.desc', function (e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      if (!rows || !rows.length) { cb(null, { status: 'ok', programmes: [] }); return; }
      GET('sl_progress', 'student_id=eq.' + encodeURIComponent(sid), function (e2, pRows) {
       GET('sl_videos', 'select=programme,module_id,url,poster', function (e3, vRows) {
        var vids = {}; (vRows || []).forEach(function (r) { vids[r.programme + '|' + r.module_id] = r; });
        var prog = {}; (pRows || []).forEach(function (r) { prog[r.programme + '|' + r.module_id] = r; });
        var today = slTodayISO();
        var out = rows.map(function (a) {
          var def = SL_PROGRAMMES[a.programme] || { title: a.programme, weeks: [] };
          var open = true, total = 0, done = 0;
          var weeks = def.weeks.map(function (w) {
            var mods = w.modules.map(function (m) {
              var pr = prog[a.programme + '|' + m.id] || {};
              var passed = !!pr.passed_at; total++; if (passed) done++;
              var hasVideo = !!(m.video || vids[a.programme + '|' + m.id]); var state = passed ? 'done' : (open ? (hasVideo ? 'open' : 'soon') : 'locked');
              if (!passed) open = false;
              var vr = vids[a.programme + '|' + m.id] || {}; return { id: m.id, title: m.title, film: m.film || '', state: state, quizBest: pr.quiz_best == null ? null : pr.quiz_best, programme: a.programme, videoUrl: state === 'locked' ? '' : (vr.url || ''), poster: vr.poster || '', attempts: pr.quiz_attempts || 0 };
            });
            var tp = prog[a.programme + '|week-' + w.n] || {};
            var testPassed = !!tp.passed_at;
            var testState = testPassed ? 'done' : (open ? 'open' : 'locked');
            if (!testPassed) open = false;
            return { n: w.n, title: w.title, modules: mods, test: { state: testState, best: tp.quiz_best == null ? null : tp.quiz_best } };
          });
          var end = slEffectiveEnd(a), start = String(a.starts_on).slice(0, 10);
          var state = a.status !== 'Active' ? 'revoked' : (start > today ? 'upcoming' : (end >= today ? 'active' : 'ended'));
          var daysLeft = Math.round((new Date(end + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 86400000);
          return { programme: a.programme, title: def.title, batchCode: a.batch_code, startsOn: start, endsOn: end,
            state: state, daysLeft: daysLeft, extended: !!a.extended_at, weeks: weeks,
            modulesDone: done, modulesTotal: total, passMicro: SL_PASS_MICRO, passTestPct: SL_PASS_TEST_PCT };
        });
        cb(null, { status: 'ok', programmes: out });
       });
      });
    });
  }

  /* Quiz: questions come without answers; grading happens in Postgres (sl_submit_quiz). */
  function h_slStartQuiz(p, cb) {
    RPC('sl_start_quiz', { p_student: String(p.studentId || ''), p_programme: String(p.programme || ''), p_module: String(p.moduleId || '') }, function (e, r) {
      cb(null, e ? { status: 'error', reason: String(e) } : (r || { status: 'error', reason: 'empty' }));
    });
  }
  function h_slMarkWatched(p, cb) {
    RPC('sl_mark_watched', { p_student: String(p.studentId || ''), p_programme: String(p.programme || ''), p_module: String(p.moduleId || '') }, function (e, r) {
      cb(null, e ? { status: 'error', reason: String(e) } : (r || { status: 'error', reason: 'empty' }));
    });
  }
  function h_slSubmitQuiz(p, cb) {
    var ans = {}; try { ans = typeof p.answers === 'string' ? JSON.parse(p.answers) : (p.answers || {}); } catch (x) {}
    RPC('sl_submit_quiz', { p_attempt: String(p.attemptId || ''), p_answers: ans }, function (e, r) {
      cb(null, e ? { status: 'error', reason: String(e) } : (r || { status: 'error', reason: 'empty' }));
    });
  }

  function buildRevenueDashboardJSON(monthly, annual, ctargets, period, p) {
    var me = p.counsellor || '';
    var isAdm = p.isAdmin === 'true';

    // Full data – used for leaderboard standings (all counsellors visible to everyone)
    var allMonthly = monthly || [];
    var allAnnual = annual || [];

    // Personal-only data – used for the counsellor's own monthly grid / target rows
    var myMonthly = (me && !isAdm) ? allMonthly.filter(function(r) { return r.counsellor === me; }) : allMonthly;
    var myAnnual  = (me && !isAdm) ? allAnnual.filter(function(r)  { return r.counsellor === me; }) : allAnnual;

    var today = new Date();
    var currentMonthKey = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');
    
    var monthNum = parseInt(currentMonthKey.split('-')[1], 10);
    var yearNum = parseInt(currentMonthKey.split('-')[0], 10);
    var quarterMonths = [yearNum + '-04', yearNum + '-05', yearNum + '-06'];
    if (monthNum >= 7 && monthNum <= 9) {
      quarterMonths = [yearNum + '-07', yearNum + '-08', yearNum + '-09'];
    } else if (monthNum >= 10 && monthNum <= 12) {
      quarterMonths = [yearNum + '-10', yearNum + '-11', yearNum + '-12'];
    } else if (monthNum >= 1 && monthNum <= 3) {
      quarterMonths = [yearNum + '-01', yearNum + '-02', yearNum + '-03'];
    }

    var globalCentreMap = {};
    (ctargets || []).forEach(function(r) {
      if (r.period === period) {
        var c = r.centre;
        if (!globalCentreMap[c]) {
          globalCentreMap[c] = { centre: c, annualTarget: 0, annualAchieved: 0, qtdAchieved: 0 };
        }
        globalCentreMap[c].annualTarget += Number(r.annual_course_fee_target || 0);
      }
    });

    allMonthly.forEach(function(r) {
      if (r.period === period) {
        // "Other Centre Revenue" rows (a counsellor claiming personal credit for a sale
        // fulfilled at a centre other than their own) count in full here. This used to be
        // excluded on the theory that the destination centre's own auto-derived row already
        // covered the same sale — verified 2026-07-28 against the actual student_fees
        // ledger that this was false (e.g. Bangalore: Anuradha's 11 cross-sold students and
        // Nadiya's 3 native students are 14 entirely distinct people, zero overlap).
        // Excluding these was silently deleting real revenue, not preventing double-counting.
        var c = r.business_centre || r.centre || r.assigned_centre;
        if (c) {
          if (!globalCentreMap[c]) {
            globalCentreMap[c] = { centre: c, annualTarget: 0, annualAchieved: 0, qtdAchieved: 0 };
          }
          if (r.month >= '2026-04' && r.month <= '2027-03') {
            var fee = Number(r.achieved_course_fee || 0);
            globalCentreMap[c].annualAchieved += fee;
            if (quarterMonths.indexOf(r.month) >= 0) {
              globalCentreMap[c].qtdAchieved += fee;
            }
          }
        }
      }
    });

    var centreStandings = Object.keys(globalCentreMap).map(function(k) {
      var item = globalCentreMap[k];
      item.qtdTarget = item.annualTarget / 4;
      return item;
    });

    var globalCounsellorMap = {};
    var activeNames = ['Anuradha', 'Bianca', 'Omkar Kadam', 'Preethy', 'Sunita', 'Rohit', 'Arpita', 'Nadiya', 'Rajini', 'Kripa'];
    activeNames.forEach(function(name) {
      globalCounsellorMap[name] = { counsellor: name, centre: '', annualTarget: 0, annualAchieved: 0, qtdAchieved: 0 };
    });

    allAnnual.forEach(function(r) {
      if (r.period === period && r.counsellor) {
        var name = r.counsellor.trim();
        if (!globalCounsellorMap[name]) {
          globalCounsellorMap[name] = { counsellor: name, centre: r.centre || '', annualTarget: 0, annualAchieved: 0, qtdAchieved: 0 };
        }
        // Update centre from real data if not yet set
        if (!globalCounsellorMap[name].centre && r.centre) globalCounsellorMap[name].centre = r.centre;
        globalCounsellorMap[name].annualTarget += Number(r.annual_course_fee_target || 0);
      }
    });

    allMonthly.forEach(function(r) {
      if (r.period === period && r.counsellor) {
        var name = r.counsellor.trim();
        if (!globalCounsellorMap[name]) {
          globalCounsellorMap[name] = { counsellor: name, centre: r.assigned_centre || r.centre || 'Unmapped', annualTarget: 0, annualAchieved: 0, qtdAchieved: 0 };
        }
        // Update centre from real data if not yet set
        if (!globalCounsellorMap[name].centre && (r.assigned_centre || r.centre)) globalCounsellorMap[name].centre = r.assigned_centre || r.centre;
        if (r.month >= '2026-04' && r.month <= '2027-03') {
          var fee = Number(r.achieved_course_fee || 0);
          globalCounsellorMap[name].annualAchieved += fee;
          if (quarterMonths.indexOf(r.month) >= 0) {
            globalCounsellorMap[name].qtdAchieved += fee;
          }
        }
      }
    });

    // Excludes Arjun Mistry (2026-07-30) — not an active counsellor with real standings-
    // worthy activity, same treatment as the existing Mrinal exclusion used elsewhere
    // (mappedCounsellors). Feeds both admin.html's Championship Standings and
    // counselor.html's Counsellor Leaderboard, since both read this same field.
    var counsellorStandings = Object.keys(globalCounsellorMap).filter(function(k) {
      return k !== 'Arjun Mistry';
    }).map(function(k) {
      var item = globalCounsellorMap[k];
      item.qtdTarget = item.annualTarget / 4;
      return item;
    });

    // Blank bucket replication from GAS.js for counsellors/centres summary arrays
    function revenueBlankBucket() {
      return {
        targetCourse: 0,
        targetGst: 0,
        achievedCourse: 0,
        achievedGst: 0,
        studentCount: 0,
        designatedCourse: 0,
        designatedGst: 0,
        otherCentreCourse: 0,
        otherCentreGst: 0,
        corporateCourse: 0,
        corporateGst: 0
      };
    }
    
    function revenueAddBucket(map, key) {
      if (!map[key]) map[key] = revenueBlankBucket();
      return map[key];
    }

    var byCounsellor = {};
    activeNames.forEach(function(name) {
      byCounsellor[name] = revenueBlankBucket();
    });

    var byCentre = {};
    var byBusinessCentre = {};

    myAnnual.forEach(function(r) {
      var name = r.counsellor ? r.counsellor.trim() : '';
      if (!name) return;
      var c = revenueAddBucket(byCounsellor, name);
      c.targetCourse += Number(r.annual_course_fee_target || 0);
      c.targetGst += Number(r.annual_course_fee_gst_target || 0);
    });

    (ctargets || []).forEach(function(r) {
      var centre = r.centre ? r.centre.trim() : '';
      if (!centre) return;
      var ce = revenueAddBucket(byCentre, centre);
      ce.targetCourse += Number(r.annual_course_fee_target || 0);
      ce.targetGst += Number(r.annual_course_fee_gst_target || 0);
    });

    // Personal counsellor buckets – filtered to logged-in user only
    myMonthly.forEach(function(r) {
      var bc = revenueAddBucket(byCounsellor, r.counsellor);
      var isCorporate = String(r.business_type || '').toLowerCase().indexOf('corporate') >= 0 || String(r.business_centre || '').toLowerCase().indexOf('corporate') >= 0;
      var isOtherCentre = !isCorporate && r.assigned_centre !== r.business_centre;
      var course = Number(r.achieved_course_fee || 0);
      var gst = Number(r.achieved_course_fee_gst || 0);
      var students = Number(r.student_count || 0);
      bc.achievedCourse += course;
      bc.achievedGst += gst;
      bc.studentCount += students;
      if (isCorporate) { bc.corporateCourse += course; bc.corporateGst += gst; }
      else if (isOtherCentre) { bc.otherCentreCourse += course; bc.otherCentreGst += gst; }
      else { bc.designatedCourse += course; bc.designatedGst += gst; }
    });

    // Centre buckets – always use ALL monthly data so centre totals include everyone
    allMonthly.forEach(function(r) {
      var viewCentre = p.viewMode === 'business' ? r.business_centre : r.assigned_centre;
      var bViewCentre = revenueAddBucket(byCentre, viewCentre);
      var bBusiness = revenueAddBucket(byBusinessCentre, r.business_centre);
      var isCorporate = String(r.business_type || '').toLowerCase().indexOf('corporate') >= 0 || String(r.business_centre || '').toLowerCase().indexOf('corporate') >= 0;
      var isOtherCentre = !isCorporate && r.assigned_centre !== r.business_centre;
      var course = Number(r.achieved_course_fee || 0);
      var gst = Number(r.achieved_course_fee_gst || 0);
      var students = Number(r.student_count || 0);
      [bViewCentre, bBusiness].forEach(function(b) {
        // achievedCourse/achievedGst counts every rupee, including Other Centre claims.
        // This used to exclude them, on the theory that the destination centre's own
        // counsellor already had an equivalent record — verified 2026-07-28 against the
        // actual student_fees ledger that this was false (checked company-wide: only 2
        // students have fee records under different counsellors at all, and both are the
        // same person enrolling in two separate courses, not one sale double-recorded).
        // otherCentreCourse/otherCentreGst below still track the cross-sell portion
        // separately for transparency/reporting, they just aren't excluded from the total.
        b.achievedCourse += course;
        b.achievedGst += gst;
        b.studentCount += students;
        if (isCorporate) { b.corporateCourse += course; b.corporateGst += gst; }
        else if (isOtherCentre) { b.otherCentreCourse += course; b.otherCentreGst += gst; }
        else { b.designatedCourse += course; b.designatedGst += gst; }
      });
    });

    var mappedCounsellors = Object.keys(byCounsellor).sort().map(function(k) {
      return Object.assign({ counsellor: k }, byCounsellor[k]);
    }).filter(function(c) { return c.counsellor !== 'Mrinal'; });

    var mappedCentres = Object.keys(byCentre).sort().map(function(k) {
      return Object.assign({ centre: k }, byCentre[k]);
    });

    var mappedBusinessCentres = Object.keys(byBusinessCentre).sort().map(function(k) {
      return Object.assign({ centre: k }, byBusinessCentre[k]);
    });

    var mappedMonthlyRows = myMonthly.map(function(r) {
      return {
        month: r.month,
        period: r.period,
        counsellor: r.counsellor,
        assignedCentre: r.assigned_centre,
        businessCentre: r.business_centre,
        businessType: r.business_type,
        studentCount: r.student_count,
        achievedCourse: r.achieved_course_fee,
        achievedGst: r.achieved_course_fee_gst,
        notes: r.notes,
        locked: isRevenueLocked(r.locked),
        updatedBy: r.updated_by
      };
    });

    var mappedTargetRows = myAnnual.map(function(r) {
      return {
        period: r.period,
        counsellor: r.counsellor,
        centre: r.centre,
        targetCourse: Number(r.annual_course_fee_target || 0),
        targetGst: Number(r.annual_course_fee_gst_target || 0),
        annualCourseFeeTarget: Number(r.annual_course_fee_target || 0),
        annualCourseFeeGstTarget: Number(r.annual_course_fee_gst_target || 0),
        notes: r.notes || '',
        updatedBy: r.updated_by || '',
        updatedAt: r.updated_at || ''
      };
    });

    var mappedCentreTargetRows = (ctargets || []).map(function(r) {
      return {
        period: r.period,
        centre: r.centre,
        targetCourse: Number(r.annual_course_fee_target || 0),
        targetGst: Number(r.annual_course_fee_gst_target || 0),
        annualCourseFeeTarget: Number(r.annual_course_fee_target || 0),
        annualCourseFeeGstTarget: Number(r.annual_course_fee_gst_target || 0),
        notes: r.notes || '',
        updatedBy: r.updated_by || '',
        updatedAt: r.updated_at || ''
      };
    });

    // All monthly rows (unfiltered) — for centre card contributors
    var mappedAllMonthlyRows = allMonthly.map(function(r) {
      return {
        month: r.month, period: r.period, counsellor: r.counsellor,
        assignedCentre: r.assigned_centre, businessCentre: r.business_centre,
        businessType: r.business_type, studentCount: r.student_count,
        achievedCourse: r.achieved_course_fee, achievedGst: r.achieved_course_fee_gst,
        notes: r.notes, locked: isRevenueLocked(r.locked), updatedBy: r.updated_by
      };
    });

    return {
      status: 'ok',
      period: period,
      monthlyRows: mappedMonthlyRows,
      monthlyPreviewRows: mappedMonthlyRows,
      allMonthlyRows: mappedAllMonthlyRows,
      targetRows: mappedTargetRows,
      centreTargetRows: mappedCentreTargetRows,
      counsellors: mappedCounsellors,
      centres: mappedCentres,
      businessCentres: mappedBusinessCentres,
      centreStandings: centreStandings,
      counsellorStandings: counsellorStandings
    };
  }

  function buildAdminAttendanceSummaryJSON(batches, sessions, atts, students) {
    var fbByBatchStudent = {};
    (atts || []).forEach(function(f) {
      if (!f.batch_code || !f.student_id || !f.session_code) return;
      var key = f.batch_code.toUpperCase() + '|' + f.student_id.toUpperCase();
      if (!fbByBatchStudent[key]) fbByBatchStudent[key] = {};
      if (f.attendance !== 'Absent') {
        fbByBatchStudent[key][f.session_code.toUpperCase()] = 1;
      }
    });

    var centres = {}, batchesList = [], totalPct = 0, pctCount = 0, atRisk = [];
    
    var studentsByBatch = {};
    (students || []).forEach(function(s) {
      var bc = String(s.batch_code || '').toUpperCase();
      if (bc) {
        if (!studentsByBatch[bc]) studentsByBatch[bc] = [];
        studentsByBatch[bc].push(s);
      }
    });

    (batches || []).forEach(function(b) {
      var code = String(b.batch_code || '').toUpperCase();
      var centre = b.centre || '';
      var bSess = (sessions || []).filter(function(s) { return String(s.batch_code || '').toUpperCase() === code && s.session_type !== 'Cancelled'; });
      var bStudents = studentsByBatch[code] || [];
      var sumPct = 0, localCount = 0, localRisk = 0;
      
      bStudents.forEach(function(s) {
        var sid = String(s.student_id || '').toUpperCase();
        var key = code + '|' + sid;
        var attended = fbByBatchStudent[key] ? Object.keys(fbByBatchStudent[key]).length : 0;
        var pct = bSess.length ? Math.round(attended / bSess.length * 100) : 0;
        if (bSess.length) {
          sumPct += pct;
          localCount++;
          totalPct += pct;
          pctCount++;
        }
        if (bSess.length >= 4 && pct < 75) {
          localRisk++;
          atRisk.push({
            centre: centre,
            batchCode: code,
            studentId: s.student_id,
            name: s.name,
            pct: pct,
            attended: attended,
            total: bSess.length
          });
        }
      });

      var avg = localCount ? Math.round(sumPct / localCount) : 0;
      batchesList.push({
        batchCode: code,
        centre: centre,
        course: b.course || '',
        students: bStudents.length,
        sessions: bSess.length,
        avgPct: avg,
        atRisk: localRisk
      });

      if (!centres[centre]) {
        centres[centre] = {
          centre: centre, batches: 0, students: 0, sessions: 0, avgTotal: 0, avgCount: 0, atRisk: 0, avgPct: 0
        };
      }
      centres[centre].batches++;
      centres[centre].students += bStudents.length;
      centres[centre].sessions += bSess.length;
      centres[centre].atRisk += localRisk;
      if (localCount) {
        centres[centre].avgTotal += avg;
        centres[centre].avgCount++;
      }
    });

    Object.keys(centres).forEach(function(c) {
      centres[c].avgPct = centres[c].avgCount ? Math.round(centres[c].avgTotal / centres[c].avgCount) : 0;
    });

    return {
      national: { avgPct: pctCount ? Math.round(totalPct / pctCount) : 0, atRisk: atRisk.length },
      centres: centres,
      batches: batchesList,
      atRisk: atRisk.slice(0, 80)
    };
  }

  function buildAdminTestSummaryJSON(assessments, marks, batches) {
    var PASS_THRESHOLD = 60;
    var batchMap = {};
    (batches || []).forEach(function(b) {
      batchMap[String(b.batch_code || '').toUpperCase()] = b;
    });

    var marksByAssessment = {};
    (marks || []).forEach(function(m) {
      var id = String(m.assessment_id || '').toUpperCase();
      if (!marksByAssessment[id]) marksByAssessment[id] = [];
      marksByAssessment[id].push(m);
    });

    var centres = {}, batchesMap = {}, totalPct = 0, pctCount = 0, low = [];
    var assessmentsList = (assessments || []).map(function(a) {
      var id = String(a.assessment_id || '').toUpperCase();
      var batchCode = String(a.batch_code || '').toUpperCase();
      var batch = batchMap[batchCode] || {};
      var centre = batch.centre || '';
      
      var aMarks = marksByAssessment[id] || [];
      var appeared = aMarks.filter(function(m) { return m.remarks !== 'DNA'; });
      var passed = appeared.filter(function(m) { return m.remarks === 'Pass' || Number(m.marks || 0) >= (Number(a.total_marks || a.max_marks || 100) * 0.6); });
      
      var maxMarks = Number(a.total_marks || a.max_marks || 100);
      var avg = appeared.length ? Math.round(appeared.reduce(function(s, m) {
        var pct = maxMarks ? Math.round((Number(m.marks || 0) / maxMarks) * 100) : 0;
        return s + pct;
      }, 0) / appeared.length) : 0;

      if (appeared.length) {
        totalPct += avg;
        pctCount++;
      }

      appeared.forEach(function(m) {
        var scorePct = maxMarks ? Math.round((Number(m.marks || 0) / maxMarks) * 100) : 0;
        if (scorePct < PASS_THRESHOLD) {
          low.push({
            centre: centre,
            batchCode: batchCode,
            assessmentId: a.assessment_id,
            studentId: m.enrollment_no || m.student_id,
            name: m.student_name || ('Student ' + (m.enrollment_no || m.student_id)),
            pct: scorePct,
            // Was `m.remarks || …`, so a remark of "Needs practice" became the result.
            result: markResult(m, maxMarks)
          });
        }
      });

      if (!centres[centre]) {
        centres[centre] = { centre: centre, tests: 0, appeared: 0, passed: 0, avgTotal: 0, avgCount: 0, avgPct: 0 };
      }
      centres[centre].tests++;
      centres[centre].appeared += appeared.length;
      centres[centre].passed += passed.length;
      if (appeared.length) {
        centres[centre].avgTotal += avg;
        centres[centre].avgCount++;
      }

      if (!batchesMap[batchCode]) {
        batchesMap[batchCode] = { batchCode: batchCode, centre: centre, course: batch.course || '', tests: 0, appeared: 0, passed: 0, avgTotal: 0, avgCount: 0, avgPct: 0 };
      }
      var bEntry = batchesMap[batchCode];
      bEntry.tests++;
      bEntry.appeared += appeared.length;
      bEntry.passed += passed.length;
      if (appeared.length) {
        bEntry.avgTotal += avg;
        bEntry.avgCount++;
      }

      return {
        assessmentId: a.assessment_id,
        batchCode: batchCode,
        centre: centre,
        course: batch.course || '',
        testName: a.test_name,
        testType: a.test_type || 'MCQ',
        testDate: a.test_date ? toDMY(a.test_date) : '',
        instructor: a.instructor || '',
        appeared: appeared.length,
        passed: passed.length,
        avgPct: avg,
        passRate: appeared.length ? Math.round(passed.length / appeared.length * 100) : 0
      };
    });

    [centres, batchesMap].forEach(function(map) {
      Object.keys(map).forEach(function(k) {
        map[k].avgPct = map[k].avgCount ? Math.round(map[k].avgTotal / map[k].avgCount) : 0;
      });
    });

    return {
      national: { tests: assessmentsList.length, avgPct: pctCount ? Math.round(totalPct / pctCount) : 0, lowScore: low.length },
      centres: centres,
      batches: Object.keys(batchesMap).map(function(k) { return batchesMap[k]; }),
      assessments: assessmentsList,
      lowScore: low.slice(0, 80)
    };
  }

  /* getRevenueDashboard */
  function h_revDash(p, cb) {
    var period = p.period || '2026-27';
    var monthly, annual, centre; var n = 0;
    function done() {
      if (++n < 3) return;
      var dash = buildRevenueDashboardJSON(monthly, annual, centre, period, p);
      var months = [];
      for (var i = 4; i <= 12; i++) months.push('2026-' + String(i).padStart(2, '0'));
      for (var i = 1; i <= 3; i++)  months.push('2027-' + String(i).padStart(2, '0'));
      var tGst = 0, tCourse = 0, aGst = 0, aCourse = 0, stu = 0;
      var me = p.counsellor || '', isAdm = p.isAdmin === 'true';
      // Company-wide target (isAdm — a real Admin, or a named MIS viewer like Anuradha via
      // canViewAllIndiaMIS on the frontend) is the fixed Annual Business Plan figure Sunil
      // reports to management (5.5 Cr excl. GST / 6.49 Cr incl.), NOT the sum of individual
      // counsellor annual targets — those are internal quota-setting numbers (6.35 Cr as of
      // 2026-07-28) that don't match the official company target and shouldn't be presented
      // to management as if they did. A personal (non-admin) view still sums just that one
      // counsellor's own target row(s), which is correct for their personal KPI tile.
      // Bug fix 2026-08-22: this used to trigger on isAdm alone, so a counsellor with
      // all-India MIS viewing rights (e.g. Anuradha/Bianca/Omkar Kadam — isAdmin gets sent
      // as 'true' for them too, to widen the ACHIEVED-figures fetch across every centre)
      // also got the fixed company-wide annual target substituted in place of their own
      // personal one. That silently overwrote their personal "Monthly Submissions" Run
      // Rate with a company-wide constant (₹64,900,000 / 12 = ₹54,08,333 every month,
      // identical regardless of their real target) — reported live for Bianca, whose own
      // annual target is ₹65,00,000, not the ~6.5 Cr company figure. A true blank-counsellor
      // Admin call (me === '') still gets the real company figure; anyone with a real name
      // attached gets their own target summed below, same as a non-MIS counsellor always did.
      if (isAdm && !me) {
        tCourse = 55000000;
        tGst = 64900000;
      } else {
        (annual || []).forEach(function (r) {
          if (!me || r.counsellor === me) { tGst += Number(r.annual_course_fee_gst_target || 0); tCourse += Number(r.annual_course_fee_target || 0); }
        });
      }
      // Month filter aligns with h_hrDash: FY 2026-27 = Apr-26 to Mar-27 only.
      // Excludes pre-cycle Jan–Mar 2026 rows (period=2026-27 but month < 2026-04).
      //
      // Bug fix 2026-10-28: this condition used to read (!me || isAdm || r.counsellor
      // === me). The `isAdm ||` short-circuited the name check, so a counsellor with
      // all-India MIS rights — who is sent isAdmin='true' purely to widen the data
      // fetch — had every counsellor's revenue summed into their PERSONAL summary.
      // The KPI ribbon then showed Anuradha a ₹1.75 Cr target (correctly her own,
      // after the 2026-08-22 fix below) beside ₹4.37 Cr achieved (the national
      // total), and a "Remaining: ✓ Hit" conclusion drawn from comparing the two.
      // The target side was fixed in August; the achieved side was missed, which is
      // what made the mismatch look like a labelling problem rather than a bug.
      // The All-India MIS tab is unaffected: it reads dash.monthlyRows / dash.centres,
      // which are built from the full unfiltered set by buildRevenueDashboardJSON.
      (monthly || []).forEach(function (r) {
        if ((!me || r.counsellor === me) && r.month >= '2026-04' && r.month <= '2027-03') {
          aGst += Number(r.achieved_course_fee_gst || 0);
          aCourse += Number(r.achieved_course_fee || 0);
          stu  += Number(r.student_count || 0);
        }
      });
      
      dash.months = months;
      dash.summary = {
        targetGst: tGst,
        targetCourse: tCourse,
        achievedGst: aGst,
        achievedCourse: aCourse,
        studentCount: stu,
        monthlyTargetGst: months.length ? Math.round(tGst / months.length) : 0
      };
      cb(null, dash);
    }
    GET('revenue_monthly_achieved', 'period=eq.' + encodeURIComponent(period), function (e, r) { monthly = r || []; done(); });
    GET('revenue_annual_targets',   'period=eq.' + encodeURIComponent(period), function (e, r) { annual  = r || []; done(); });
    GET('revenue_centre_targets',   'period=eq.' + encodeURIComponent(period), function (e, r) { centre  = r || []; done(); });
  }

  /* saveRevenueTargets */
  function h_saveRevenue(p, cb) {
    var mRows = [], tRows = [], ctRows = [];
    try { mRows  = JSON.parse(p.monthlyRows   || '[]'); } catch (x) {}
    try { tRows  = JSON.parse(p.targets       || '[]'); } catch (x) {}
    try { ctRows = JSON.parse(p.centreTargets || '[]'); } catch (x) {}
    var mDB  = mRows.map(function (r) {
      // locked column in Supabase is TEXT, not boolean (confirmed live — it holds a mix of
      // 'Y'/'N' legacy values and 'true'/'false' text from earlier boolean writes). Always
      // write the canonical 'Y'/'N' string from here on so new rows never add a THIRD
      // encoding; isRevenueLocked() is the single place that reads back any of the
      // historical encodings consistently.
      var isLocked = isRevenueLocked(r.locked);
      return { month: r.month, period: r.period || '2026-27',
        counsellor: r.counsellor, assigned_centre: r.assignedCentre || r.assigned_centre,
        business_centre: r.businessCentre || r.business_centre, business_type: r.businessType || r.business_type,
        student_count: Number(r.studentCount || r.student_count || 0),
        achieved_course_fee: Number(r.achievedCourse || r.achieved_course_fee || 0),
        achieved_course_fee_gst: Number(r.achievedGst || r.achieved_course_fee_gst || 0),
        notes: r.notes || '', locked: isLocked ? 'Y' : 'N', updated_by: p.updatedBy || 'Counselor', updated_at: nowISO() };
    });
    var tDB  = tRows.map(function (r) { return { period: r.period || '2026-27', counsellor: r.counsellor,
      centre: r.centre, annual_course_fee_target: Number(r.targetCourse || r.annualCourseFeeTarget || 0),
      annual_course_fee_gst_target: Number(r.targetGst || r.annualCourseFeeGstTarget || 0),
      notes: r.notes || '', updated_by: p.updatedBy || 'Counselor', updated_at: nowISO() }; });
    var ctDB = ctRows.map(function (r) { return { period: r.period || '2026-27', centre: r.centre,
      annual_course_fee_target: Number(r.targetCourse || r.annualCourseFeeTarget || 0),
      annual_course_fee_gst_target: Number(r.targetGst || r.annualCourseFeeGstTarget || 0),
      notes: r.notes || '', updated_by: p.updatedBy || 'Counselor', updated_at: nowISO() }; });
    var total = (mDB.length ? 1 : 0) + (tDB.length ? 1 : 0) + (ctDB.length ? 1 : 0) || 1;
    var done = 0, saveErr = null;
    function fin(e) {
      if (e) saveErr = e;          // capture first error
      if (++done < total) return;
      if (saveErr) {
        // Surface the real error so the counsellor portal can show it
        return cb(null, { status: 'error', message: 'Save failed: ' + (saveErr.message || saveErr), savedMonthly: 0 });
      }
      h_revDash(p, function (e2, d) { cb(null, { status: 'ok', savedMonthly: mDB.length, dashboard: d || {} }); });
    }
    // Option C: write audit log after successful monthly upsert (fire-and-forget)
    function writeAuditLog(rows, updatedBy) {
      if (!rows.length) return;
      var auditRows = rows.map(function(r) {
        return {
          changed_at:       r.updated_at,
          changed_by:       updatedBy,
          action:           'upsert',
          month:            r.month,
          period:           r.period,
          counsellor:       r.counsellor,
          business_centre:  r.business_centre,
          business_type:    r.business_type,
          new_fee:          r.achieved_course_fee,
          new_fee_gst:      r.achieved_course_fee_gst,
          new_student_count:r.student_count,
          new_notes:        r.notes,
          new_locked:       r.locked
        };
      });
      POST('revenue_audit_log', '', auditRows, function() {}); // ignore result — never fail the save
    }
    /* CORPORATE ROWS ARE OWNED BY corporate_batches — 2026-09-18.

       Reported as "anuradha corporate batch ... its not able to add extra corporate batch".
       She added three corporate batches for Sept and the corporate figure never moved off
       the first one, so it looked like adding had failed, and she kept retrying (three
       duplicate MBMG rows in corporate_batches).

       Cause: two writers on the same key. syncCorporateRevenue() sums every corporate batch
       for (counsellor, centre, month) and upserts the 'Corporate Programs' row; this monthly
       save then upserts the SAME key with whatever number is typed in the Revenue tab's
       corporate box. Whichever ran last won, and the monthly save usually ran last — putting
       the stale single-batch figure back over the correct total.

       Fix: once a counsellor has ANY corporate batch for that centre and month, the batches
       are the source of truth. The typed corporate row is dropped from this upsert and
       syncCorporateRevenue is called instead to rewrite the authoritative sum. A counsellor
       with no batches at all still types a flat number exactly as before. */
    var isCorpRow = function (r) { return String(r.business_type || '').toLowerCase().indexOf('corporate') >= 0; };
    var corpRows = mDB.filter(isCorpRow);
    var postMonthly = function (rows, resyncKeys) {
      if (!rows.length) {
        (resyncKeys || []).forEach(function (k) { syncCorporateRevenue(k.counsellor, k.centre, k.month, k.period); });
        fin(null); return;
      }
      POST('revenue_monthly_achieved', 'on_conflict=month,period,counsellor,business_centre,business_type', rows, function(e) {
        if (!e) writeAuditLog(rows, p.updatedBy || 'Counselor');
        (resyncKeys || []).forEach(function (k) { syncCorporateRevenue(k.counsellor, k.centre, k.month, k.period); });
        fin(e);
      });
    };
    if (mDB.length && corpRows.length) {
      var checked = 0, drop = {}, resync = [];
      corpRows.forEach(function (r) {
        GET('corporate_batches',
          'recorded_by=eq.' + encodeURIComponent(r.counsellor) +
          '&centre=eq.' + encodeURIComponent(r.business_centre) +
          '&revenue_month=eq.' + encodeURIComponent(r.month) + '&select=id&limit=1',
          function (eB, bRows) {
            if (!eB && bRows && bRows.length) {
              drop[r.counsellor + '|' + r.business_centre + '|' + r.month] = 1;
              resync.push({ counsellor: r.counsellor, centre: r.business_centre, month: r.month, period: r.period });
            }
            if (++checked < corpRows.length) return;
            postMonthly(mDB.filter(function (m) {
              return !(isCorpRow(m) && drop[m.counsellor + '|' + m.business_centre + '|' + m.month]);
            }), resync);
          });
      });
    } else if (mDB.length) {
      postMonthly(mDB, []);
    }
    if (tDB.length)  POST('revenue_annual_targets',   'on_conflict=period,counsellor',       tDB,  fin);
    if (ctDB.length) POST('revenue_centre_targets',   'on_conflict=period,centre',           ctDB, fin);
    if (!mDB.length && !tDB.length && !ctDB.length) fin(null);
  }

  /* getRecentActivity — revenue saves + new students in the last N days */
  function h_getRecentActivity(p, cb) {
    var days = parseInt(p.days || 7, 10);
    var cutoff = new Date(Date.now() - days * 86400000).toISOString();
    var done = 0, revenueRows = [], studentRows = [], auditRows = [], discountReqRows = [];

    function finish() {
      if (++done < 4) return;
      var feed = [];

      // Revenue activity from revenue_monthly_achieved
      (revenueRows || []).forEach(function(r) {
        feed.push({
          type: 'revenue',
          counsellor: r.counsellor || '',
          month: r.month || '',
          period: r.period || '',
          businessCentre: r.business_centre || '',
          businessType: r.business_type || '',
          studentCount: r.student_count || 0,
          fee: r.achieved_course_fee || 0,
          updatedBy: r.updated_by || r.counsellor || '',
          timestamp: r.updated_at || '',
          notes: r.notes || ''
        });
      });

      // New students added recently
      (studentRows || []).forEach(function(r) {
        feed.push({
          type: 'student',
          studentId: r.student_id || '',
          studentName: r.name || '',
          batchCode: r.batch_code || '',
          centre: r.centre || '',
          timestamp: r.created_at || ''
        });
      });

      // Audit log entries (Option C — if table exists)
      (auditRows || []).forEach(function(r) {
        feed.push({
          type: 'audit',
          counsellor: r.counsellor || '',
          month: r.month || '',
          period: r.period || '',
          businessCentre: r.business_centre || '',
          businessType: r.business_type || '',
          action: r.action || 'update',
          oldFee: r.old_fee,
          newFee: r.new_fee,
          oldStudentCount: r.old_student_count,
          newStudentCount: r.new_student_count,
          changedBy: r.changed_by || '',
          timestamp: r.changed_at || ''
        });
      });

      // Discount approval requests — 2026-08-08, per instruction: "admin/HOD should get
      // a notification of discount approval." Reuses this existing feed/badge mechanism
      // rather than a separate notification system, same as it already does for new
      // students — timestamp is requested_at for pending ones (something needs review)
      // and reviewed_at for already-decided ones (so a just-approved/rejected request
      // still shows up as recent activity, not just pending ones).
      (discountReqRows || []).forEach(function(r) {
        feed.push({
          type: 'discount_request',
          id: r.id,
          studentName: r.student_name || '',
          studentId: r.student_id || '',
          batchCode: r.batch_code || '',
          centre: r.centre || '',
          discountPct: r.discount_pct || 0,
          requestedBy: r.requested_by || '',
          status: r.status || 'pending',
          timestamp: r.status === 'pending' ? (r.requested_at || '') : (r.reviewed_at || r.requested_at || '')
        });
      });

      // Sort newest first
      feed.sort(function(a, b) { return new Date(b.timestamp) - new Date(a.timestamp); });

      // Badge counts
      var now = new Date();
      var h24ago = new Date(now - 86400000).toISOString();
      var last48 = feed.filter(function(f) { return f.timestamp > h24ago; });
      var revLast24 = last48.filter(function(f) { return f.type === 'revenue'; });
      var stuLast24 = last48.filter(function(f) { return f.type === 'student'; });

      // Unique counsellors who saved today
      var counsellorsToday = Array.from(new Set(revLast24.map(function(f) { return f.counsellor; }).filter(Boolean)));

      cb(null, {
        status: 'ok',
        feed: feed,
        badge: last48.length,
        revenueLast24h: revLast24.length,
        studentsLast24h: stuLast24.length,
        counsellorsActiveToday: counsellorsToday
      });
    }

    GET('revenue_monthly_achieved',
      'updated_at=gt.' + encodeURIComponent(cutoff) + '&order=updated_at.desc&limit=200',
      function(e, rows) { revenueRows = rows || []; finish(); });

    GET('students',
      'created_at=gt.' + encodeURIComponent(cutoff) + '&order=created_at.desc&limit=100',
      function(e, rows) { studentRows = rows || []; finish(); });

    // Try audit log (graceful: table may not exist yet)
    GET('revenue_audit_log',
      'changed_at=gt.' + encodeURIComponent(cutoff) + '&order=changed_at.desc&limit=200',
      function(e, rows) { auditRows = e ? [] : (rows || []); finish(); });

    // Pending requests always included regardless of cutoff (something needing review
    // doesn't stop needing it just because it's older than the activity window), plus
    // anything requested OR reviewed within the window for the informational feed.
    GET('discount_requests',
      'or=(status.eq.pending,requested_at.gt.' + encodeURIComponent(cutoff) + ',reviewed_at.gt.' + encodeURIComponent(cutoff) + ')&order=requested_at.desc&limit=200',
      function(e, rows) { discountReqRows = e ? [] : (rows || []); finish(); });
  }

  /* getRevenueAuditFlags — client-side scan of revenue_monthly_achieved for anomalies */
  function h_revAuditFlags(p, cb) {
    var period = p.period || '2026-27';
    GET('revenue_monthly_achieved',
      'period=eq.' + encodeURIComponent(period) + '&order=counsellor.asc,month.asc&limit=2000',
      function(e, rows) {
        if (e || !rows) return cb(null, { status: 'error', reason: String(e || 'no_data') });
        rows = rows || [];

        var flags = [];

        // ── Build per-(counsellor, business centre) averages for spike detection ──
        // Keyed by centre, not just counsellor — see the spike check below for why.
        var counsellorTotals = {}; // "counsellor|businessCentre" → {sum, count}
        rows.forEach(function(r) {
          var key = r.counsellor + '|' + (r.business_centre || '').trim();
          if (!counsellorTotals[key]) counsellorTotals[key] = { sum: 0, count: 0 };
          if (r.achieved_course_fee > 0) {
            counsellorTotals[key].sum += Number(r.achieved_course_fee);
            counsellorTotals[key].count++;
          }
        });

        rows.forEach(function(r, idx) {
          var fee = Number(r.achieved_course_fee || 0);
          var students = Number(r.student_count || 0);
          var assignedCentre = (r.assigned_centre || '').trim();
          var bizCentre = (r.business_centre || '').trim();

          // 1. Centre mismatch — REMOVED 2026-07-30. This used to flag every row where
          // assigned_centre != business_centre as a red/critical error. That's exactly
          // the "Other Centre" cross-sell pattern this whole project spent a long session
          // verifying is real, legitimate, correctly-attributed revenue (e.g. Anuradha,
          // Bianca, Arpita, Kripa, Nadiya, Omkar Kadam all routinely and correctly sell
          // into centres other than their own — checked against actual distinct student
          // records, zero overlap, not duplicates). It's normal business, not a mismatch.
          // This single rule alone was producing most of a 66-flag, 25-critical audit
          // result out of routine, correct activity. Not replaced with a softer version —
          // there's nothing here worth flagging at all once you know this is expected.

          // 2. Fee spike — this entry is > 3× counsellor's own average FOR THAT SAME
          // BUSINESS CENTRE (not counsellor overall — a counsellor's real per-centre
          // average was being diluted by mixing their large home-centre totals with many
          // small 1-3-student cross-sell entries into other centres, making the home-
          // centre total look like a false "spike" against its own skewed average).
          var ctKey = r.counsellor + '|' + bizCentre;
          var ct = counsellorTotals[ctKey];
          if (ct && ct.count >= 2 && fee > 0) {
            var avg = ct.sum / ct.count;
            if (fee > avg * 3) {
              flags.push({
                type: 'spike',
                severity: 'amber',
                message: r.counsellor + ' — unusually high revenue',
                detail: '₹' + Math.round(fee).toLocaleString('en-IN') + ' in ' + r.month + ' (' + bizCentre + ' · ' + (r.business_type || '') + ') vs. avg ₹' + Math.round(avg).toLocaleString('en-IN'),
                rows: [{ rowIndex: idx + 1, month: r.month }]
              });
            }
          }

          // 3. Students entered but ₹0 fee (or fee without students)
          if (students > 0 && fee === 0) {
            flags.push({
              type: 'zero_fee',
              severity: 'amber',
              message: r.counsellor + ' — students with ₹0 fee',
              detail: students + ' student' + (students !== 1 ? 's' : '') + ' enrolled but course fee is ₹0 · ' + r.month + ' · ' + bizCentre,
              rows: [{ rowIndex: idx + 1, month: r.month }]
            });
          }
          if (fee > 0 && students === 0) {
            flags.push({
              type: 'fee_no_students',
              severity: 'amber',
              message: r.counsellor + ' — fee with 0 students',
              detail: '₹' + Math.round(fee).toLocaleString('en-IN') + ' recorded but 0 students · ' + r.month + ' · ' + bizCentre,
              rows: [{ rowIndex: idx + 1, month: r.month }]
            });
          }

          // 4. Suspiciously high per-student fee. Threshold raised 2026-07-30 from
          // ₹1,50,000 to ₹3,00,000: checked the actual live distribution first — median
          // per-student fee across all rows is ₹1,59,753 (normal course pricing routinely
          // runs ₹1.5-2.2L/student), so the old threshold was firing on 39 of 55 rows,
          // i.e. flagging the typical case as suspicious.
          //
          // Refined same day, per Sunil: "Graduate Gemologist" isn't a separate batch —
          // it's one student enrolled in BOTH a DG and a CSG batch under the same student
          // ID, and DG (₹1,65,900) + CSG (₹1,85,900) = exactly ₹3,51,800, matching
          // COURSE_FEES_JS's GG catalog price exactly. Verified company-wide: 23 real
          // students currently have this same-ID DG+CSG pattern — a common, legitimate
          // case, not an anomaly. A genuine duplicate-ID problem (the same real person
          // enrolled in DG and CSG under two DIFFERENT student IDs) was checked for
          // separately by name+mobile matching and found zero live cases — but that check
          // isn't run here per-row, so anything in the GG combo's own range is treated as
          // benign rather than flagged, and only a per-student fee ABOVE what a full-price
          // GG combo could ever be still counts as worth a look.
          var GG_COMBO_FEE = 351800; // Diamond Graduate + Colored Stone Graduate, full price
          var perStudentFee = students > 0 ? fee / students : 0;
          var looksLikeGGCombo = perStudentFee >= 300000 && perStudentFee <= (GG_COMBO_FEE + 20000);
          if (students > 0 && fee > 0 && perStudentFee > 300000 && !looksLikeGGCombo) {
            flags.push({
              type: 'high_per_student',
              severity: 'amber',
              message: r.counsellor + ' — high per-student fee',
              detail: '₹' + Math.round(fee / students).toLocaleString('en-IN') + '/student · ' + r.month + ' · ' + bizCentre + ' (' + students + ' students, ₹' + Math.round(fee).toLocaleString('en-IN') + ' total)',
              rows: [{ rowIndex: idx + 1, month: r.month }]
            });
          }
        });

        var redCount   = flags.filter(function(f) { return f.severity === 'red';   }).length;
        var amberCount = flags.filter(function(f) { return f.severity === 'amber'; }).length;
        cb(null, { status: 'ok', flags: flags, flagCount: flags.length, redCount: redCount, amberCount: amberCount, rowsScanned: rows.length });
      }
    );
  }

  /* getStudentRevenueDerived — compute revenue from student_fees.course_fee grouped
     by counsellor + centre + month(created_at).  Used by admin reconciliation view. */
  function h_getStudentRevenueDerived(p, cb) {
    var qs = 'order=created_at.asc&limit=5000';
    if (p.fromDate) qs = 'created_at=gte.' + encodeURIComponent(p.fromDate) + '&' + qs;
    if (p.toDate)   qs += '&created_at=lt.' + encodeURIComponent(p.toDate);
    if (p.counsellor) qs = 'recorded_by=eq.' + encodeURIComponent(p.counsellor) + '&' + qs;
    if (p.centre)     qs = 'centre=eq.'      + encodeURIComponent(p.centre)     + '&' + qs;

    GET('student_fees', qs, function(e, rows) {
      if (e || !rows) return cb(null, { status: 'error', reason: String(e || 'no_data') });
      var groups = {};
      rows.forEach(function(r) {
        if (!r.created_at) return;
        var dt  = new Date(r.created_at);
        // YYYY-MM format, matching revenue_monthly_achieved.month
        var mon = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
        var key = (r.recorded_by || 'Unknown') + '|' + (r.centre || 'Unknown') + '|' + mon;
        if (!groups[key]) groups[key] = { counsellor: r.recorded_by || 'Unknown', centre: r.centre || 'Unknown', month: mon, fee: 0, gst: 0, count: 0 };
        groups[key].fee   += Number(r.course_fee  || 0);
        groups[key].gst   += Number(r.gst_amount  || 0);
        groups[key].count += 1;
      });
      var derived = Object.keys(groups).map(function(k){ return groups[k]; });
      derived.sort(function(a, b) { return (a.counsellor + a.month).localeCompare(b.counsellor + b.month); });
      cb(null, { status: 'ok', derived: derived, feeRowsScanned: rows.length });
    });
  }

  /* getRevenueReconciliation — compare manual revenue_monthly_achieved (Centre Revenue only)
     vs auto-derived from student_fees for historical months. Admin-only view. */
  function h_getRevenueReconciliation(p, cb) {
    var months = p.months || ['2026-04', '2026-05', '2026-06'];
    var period  = p.period  || '2026-27';
    var done = 0, manualRows = [], feeRows = [];

    function finish() {
      if (++done < 2) return;

      // Manual: sum Centre Revenue (non-corporate) per counsellor+centre+month
      var manualMap = {};
      manualRows.forEach(function(r) {
        if (months.indexOf(r.month) < 0) return;
        var isCorp = String(r.business_type || '').toLowerCase().indexOf('corporate') >= 0;
        if (isCorp) return;
        var key = (r.counsellor || '') + '|' + (r.business_centre || '') + '|' + (r.month || '');
        if (!manualMap[key]) manualMap[key] = { manualFee: 0, manualStudents: 0 };
        manualMap[key].manualFee      += Number(r.achieved_course_fee || 0);
        manualMap[key].manualStudents += Number(r.student_count       || 0);
      });

      // Derived: sum course_fee per counsellor+centre+month from student_fees, bucketed by
      // revenue_month (first-installment/full-payment date) — NOT created_at. Using
      // created_at here was the same root cause behind Kripa's July over-count: a record
      // entered/edited in one month for a payment that happened in another used to get
      // attributed to whichever month the row was last touched. Falls back to created_at's
      // month only for rows that predate the revenue_month migration/backfill.
      var derivedMap = {};
      feeRows.forEach(function(r) {
        var mon = r.revenue_month || (r.created_at ? (function(){
          var dt = new Date(r.created_at);
          return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
        })() : '');
        if (!mon || months.indexOf(mon) < 0) return;
        var key = (r.recorded_by || '') + '|' + (r.centre || '') + '|' + mon;
        if (!derivedMap[key]) derivedMap[key] = { derivedFee: 0, derivedStudents: 0 };
        derivedMap[key].derivedFee      += Number(r.course_fee  || 0);
        derivedMap[key].derivedStudents += 1;
      });

      // Merge into comparison rows
      var allKeys = {};
      Object.keys(manualMap).forEach(function(k)  { allKeys[k] = true; });
      Object.keys(derivedMap).forEach(function(k) { allKeys[k] = true; });

      var comparisons = Object.keys(allKeys).map(function(key) {
        var parts  = key.split('|');
        var man    = manualMap[key]  || { manualFee: 0,  manualStudents: 0  };
        var der    = derivedMap[key] || { derivedFee: 0, derivedStudents: 0 };
        var gap    = man.manualFee - der.derivedFee;
        var gapPct = der.derivedFee > 0 ? Math.round(Math.abs(gap) / der.derivedFee * 100) : (man.manualFee > 0 ? 100 : 0);
        return {
          counsellor: parts[0], centre: parts[1], month: parts[2],
          manualFee:      man.manualFee,
          manualStudents: man.manualStudents,
          derivedFee:     der.derivedFee,
          derivedStudents: der.derivedStudents,
          gap: gap, gapPct: gapPct,
          status: Math.abs(gap) < 1000 ? 'match' : (gap > 0 ? 'manual_higher' : 'fee_higher')
        };
      });

      comparisons.sort(function(a, b) { return Math.abs(b.gap) - Math.abs(a.gap); });
      var totalAbsGap = comparisons.reduce(function(s, r) { return s + Math.abs(r.gap); }, 0);
      var matched     = comparisons.filter(function(r) { return r.status === 'match'; }).length;
      cb(null, { status: 'ok', comparisons: comparisons, totalAbsGap: totalAbsGap, matched: matched, rowCount: comparisons.length });
    }

    GET('revenue_monthly_achieved', 'period=eq.' + encodeURIComponent(period) + '&limit=5000', function(e, rows) {
      manualRows = rows || []; finish();
    });
    GET('student_fees', 'limit=5000', function(e, rows) {
      feeRows = rows || []; finish();
    });
  }

  /* getHRDashboard — pulls from Supabase; returns ₹L per counsellor, ₹Cr national */
  function h_hrDash(p, cb) {
    var periodFilter = p.periodFilter || 'ytd'; // mtd|q1|q2|q3|q4|h1|h2|ytd|fy
    var HR_NATIONAL_TARGET = 55000000; // ₹5.5 Cr annual BP excl. GST
    var ACTIVE_COUNSELLORS = ['Anuradha','Bianca','Omkar Kadam','Preethy','Sunita','Rohit','Arpita','Nadiya','Rajini','Kripa'];

    // FY 2026-27 month list (Apr-Mar)
    var FY_MONTHS = ['2026-04','2026-05','2026-06','2026-07','2026-08','2026-09',
                     '2026-10','2026-11','2026-12','2027-01','2027-02','2027-03'];
    // Compute current month dynamically, capped to FY range
    var _now = new Date(), _y = _now.getFullYear(), _m = _now.getMonth()+1;
    var NOW_MONTH = _y+'-'+(_m<10?'0':'')+_m;
    if (FY_MONTHS.indexOf(NOW_MONTH) < 0) NOW_MONTH = '2026-06';
    var YTD_MONTHS = FY_MONTHS.slice(0, FY_MONTHS.indexOf(NOW_MONTH)+1);

    // PY helper: shift month back 1 year
    function toPY(m) { var p=m.split('-'); return (parseInt(p[0])-1)+'-'+p[1]; }

    // Period definitions: current months + PY equivalent months + label
    var PY_FY = FY_MONTHS.map(toPY); // 2025-04 … 2026-03
    var PERIOD_DEFS = {
      mtd: { m: [NOW_MONTH],                                                             py: [toPY(NOW_MONTH)],          label:'MTD',          frac:1/12 },
      q1:  { m: ['2026-04','2026-05','2026-06'],                                         py: ['2025-04','2025-05','2025-06'], label:'Q1 Apr–Jun',   frac:3/12 },
      q2:  { m: ['2026-07','2026-08','2026-09'],                                         py: ['2025-07','2025-08','2025-09'], label:'Q2 Jul–Sep',   frac:3/12 },
      q3:  { m: ['2026-10','2026-11','2026-12'],                                         py: ['2025-10','2025-11','2025-12'], label:'Q3 Oct–Dec',   frac:3/12 },
      q4:  { m: ['2027-01','2027-02','2027-03'],                                         py: ['2026-01','2026-02','2026-03'], label:'Q4 Jan–Mar',   frac:3/12 },
      h1:  { m: ['2026-04','2026-05','2026-06','2026-07','2026-08','2026-09'],           py: ['2025-04','2025-05','2025-06','2025-07','2025-08','2025-09'], label:'H1 Apr–Sep', frac:6/12 },
      h2:  { m: ['2026-10','2026-11','2026-12','2027-01','2027-02','2027-03'],           py: ['2025-10','2025-11','2025-12','2026-01','2026-02','2026-03'], label:'H2 Oct–Mar', frac:6/12 },
      ytd: { m: YTD_MONTHS,                                                              py: YTD_MONTHS.map(toPY),       label:'YTD',          frac: YTD_MONTHS.length/12 },
      fy:  { m: FY_MONTHS,                                                               py: PY_FY,                       label:'Full FY 2026–27', frac:1 }
    };
    var pDef         = PERIOD_DEFS[periodFilter] || PERIOD_DEFS.ytd;
    var activeMonths = pDef.m;
    var pyMonths     = pDef.py;
    var periodLabel  = pDef.label;
    var periodFrac   = pDef.frac;   // fraction of annual target that this period represents

    // Q1 months always needed for sparkline QTD column
    var Q1_MONTHS = ['2026-04','2026-05','2026-06'];

    var monthly = [], monthlyPY = [], annualFY = [], centreTgtFY = [];
    var n = 0, needed = 4;
    function done() { if (++n >= needed) { try { build(); } catch(ex) { cb(new Error('build-err: '+ex.message), null); } } }

    function sumRows(rows, filterMonths) {
      // Build achMap keyed by counsellor, filtered to filterMonths
      var m = {};
      rows.forEach(function(r) {
        if (!r.counsellor) return;
        if (filterMonths.indexOf(r.month) < 0) return;
        if (!m[r.counsellor]) m[r.counsellor] = { total:0, byMonth:{} };
        var fee = Number(r.achieved_course_fee)||0;
        m[r.counsellor].total += fee;
        m[r.counsellor].byMonth[r.month] = (m[r.counsellor].byMonth[r.month]||0)+fee;
      });
      return m;
    }
    function sumCentreRows(rows, filterMonths) {
      var m = {};
      rows.forEach(function(r) {
        if (filterMonths.indexOf(r.month) < 0) return;
        var isCorp = String(r.business_type||'').toLowerCase().indexOf('corporate')>=0;
        // Other Centre Revenue rows count in full here. Used to be excluded on the theory
        // that the destination centre's own counsellor already had an equivalent record —
        // verified 2026-07-28 against the actual student_fees ledger that this was false
        // (company-wide, only 2 students have fee records under different counsellors at
        // all, and both are the same person enrolling in two separate courses/batches, not
        // one sale double-recorded). Excluding these was deleting real revenue from this
        // centre's (and, via natAch below, the national) total.
        var c = isCorp ? r.assigned_centre : (r.business_centre||r.assigned_centre);
        if (!c) return;
        m[c] = (m[c]||0)+(Number(r.achieved_course_fee)||0);
      });
      return m;
    }

    function build() {
      // Pace fraction: fraction of FY elapsed (used for pace-adjusted colours)
      var ytdFrac = YTD_MONTHS.length / 12;
      // Targets
      var tgtMap = {}, centreMap = {};
      annualFY.forEach(function(r) {
        if (!r.counsellor) return;
        tgtMap[r.counsellor] = (tgtMap[r.counsellor]||0)+(Number(r.annual_course_fee_target)||0);
        if (r.centre && !centreMap[r.counsellor]) centreMap[r.counsellor] = r.centre;
      });
      var centreTgtMap = {};
      centreTgtFY.forEach(function(r) {
        if (!r.centre) return;
        centreTgtMap[r.centre] = (centreTgtMap[r.centre]||0)+(Number(r.annual_course_fee_target)||0);
      });

      // Achievement maps for current period, PY period, Q1 (for QTD col), full FY spark
      var achCur  = sumRows(monthly,   activeMonths);
      var achPY   = sumRows(monthlyPY, pyMonths);
      var achQ1   = sumRows(monthly,   Q1_MONTHS);    // Q1 always
      var achFY   = sumRows(monthly,   FY_MONTHS);    // full FY for sparkline

      // Centre achievement
      var centreAchCur = sumCentreRows(monthly,   activeMonths);
      var centreAchPY  = sumCentreRows(monthlyPY, pyMonths);

      // Status helper
      function statusColor(pct) {
        return pct>=100?'gold':pct>=90?'green':pct>=75?'lime':pct>=50?'amber':'red';
      }

      // All counsellor names
      var allNames = ACTIVE_COUNSELLORS.slice();
      Object.keys(achCur).forEach(function(n){ if(allNames.indexOf(n)<0) allNames.push(n); });

      // Sparkline: last 6 FY months with data
      var sparkBase = FY_MONTHS.slice(0, Math.min(FY_MONTHS.indexOf(NOW_MONTH)+1, 6));
      if (sparkBase.length < 3) sparkBase = FY_MONTHS.slice(0,3);

      var cards = allNames.map(function(name) {
        var cur  = achCur[name]  || { total:0, byMonth:{} };
        var py   = achPY[name]   || { total:0, byMonth:{} };
        var q1a  = achQ1[name]   || { total:0, byMonth:{} };
        var fyA  = achFY[name]   || { total:0, byMonth:{} };
        var annBP = tgtMap[name] || 0;
        var perBP = Math.round(annBP * periodFrac);   // BP for this period
        var q1BP  = Math.round(annBP * 3/12);          // Q1 BP always

        // vs BP
        var vsBP = perBP ? Math.round(cur.total/perBP*100) : 0;
        // Pace-adjusted: for Full FY, normalise by fraction of year elapsed so colours reflect "on track?" not raw %
        var paceVsBP = (periodFilter==='fy' && ytdFrac>0) ? Math.round(vsBP/ytdFrac) : vsBP;
        // Q1 vs BP (always shown as QTD column)
        var q1VsBP = q1BP ? Math.round(q1a.total/q1BP*100) : 0;
        // vs PY
        var vsPY     = py.total ? Math.round(cur.total/py.total*100) : null;
        var growthPct = py.total ? Math.round((cur.total-py.total)/py.total*100) : null;

        // Sparkline (monthly vs monthly BP)
        var mBP = annBP/12;
        var last6 = sparkBase.map(function(m) {
          var v = fyA.byMonth[m]||0;
          return { month:m, val:v, pct: mBP?Math.round(v/mBP*100):0, hasData:v>0 };
        });

        // Trend: compare first half vs second half of available spark
        var half = Math.floor(last6.length/2);
        var p1 = last6.slice(0,half).reduce(function(s,x){return s+x.val;},0);
        var p2 = last6.slice(half).reduce(function(s,x){return s+x.val;},0);
        var trend = (half>0&&p1>0) ? (p2>p1*1.05?'up':p2<p1*0.95?'down':'flat') : 'flat';

        return {
          name:      name,
          centre:    centreMap[name]||'—',
          achRaw:    cur.total,
          pyRaw:     py.total,
          achLakh:   Math.round(cur.total/10000)/10,
          bpLakh:    Math.round(perBP/10000)/10,
          pyLakh:    Math.round(py.total/10000)/10,
          annBPLakh: Math.round(annBP/10000)/10,
          vsBP:      vsBP,
          paceVsBP:  paceVsBP,
          q1VsBP:    q1VsBP,
          vsPY:      vsPY,
          growthPct: growthPct,
          status:    statusColor(paceVsBP),
          trend:     trend,
          last6:     last6,
          hasData:   cur.total>0,
          hasTarget: annBP>0
        };
      }).filter(function(c){ return c.hasData||c.hasTarget; });

      cards.sort(function(a,b){ return b.achRaw-a.achRaw; });
      cards.forEach(function(c,i){ c.rank=i+1; });
      // Bar indices (relative to max achieved)
      var maxAch = Math.max.apply(null, cards.map(function(c){return c.achRaw;}).concat([1]));
      cards.forEach(function(c) {
        c.achIdx = Math.round(c.achRaw/maxAch*100);
        c.bpIdx  = Math.round((c.bpLakh*100000)/maxAch*100);
        delete c.achRaw; delete c.pyRaw;
      });

      // Most improved vs PY
      var mostImproved=null, bestGrowth=-Infinity;
      cards.forEach(function(c){
        if(c.growthPct!==null && c.growthPct>bestGrowth && c.pyLakh>0){
          bestGrowth=c.growthPct; mostImproved=c.name;
        }
      });

      // Centre cards
      var allCentres = Object.keys(centreTgtMap);
      Object.keys(centreAchCur).forEach(function(c){ if(allCentres.indexOf(c)<0) allCentres.push(c); });
      var centreCards = allCentres.map(function(c) {
        var ach  = centreAchCur[c]||0;
        var pyA  = centreAchPY[c]||0;
        var annT = centreTgtMap[c]||0;
        var perT = Math.round(annT * periodFrac);
        var vsBP = perT ? Math.round(ach/perT*100) : 0;
        var cPaceVsBP = (periodFilter==='fy' && ytdFrac>0) ? Math.round(vsBP/ytdFrac) : vsBP;
        var growthPct = pyA ? Math.round((ach-pyA)/pyA*100) : null;
        var vsPY = pyA ? Math.round(ach/pyA*100) : null;
        return {
          centre:c, achRaw:ach, pyRaw:pyA,
          achLakh:Math.round(ach/10000)/10, bpLakh:Math.round(perT/10000)/10,
          pyLakh:Math.round(pyA/10000)/10,
          vsBP:vsBP, paceVsBP:cPaceVsBP, vsPY:vsPY, growthPct:growthPct,
          status:statusColor(cPaceVsBP), hasTarget:annT>0
        };
      }).filter(function(c){ return c.hasTarget||c.achRaw>0; });
      centreCards.sort(function(a,b){ return b.achRaw-a.achRaw; });
      var ctrMaxAch = centreCards[0] ? centreCards[0].achRaw : 1; // capture BEFORE forEach deletes achRaw
      centreCards.forEach(function(c,i){
        c.rank=i+1;
        c.achIdx = Math.round(c.achRaw/ctrMaxAch*100);
        delete c.achRaw; delete c.pyRaw;
      });

      // National
      var natAch  = cards.reduce(function(s,c){ return s+(c.achLakh*100000); },0);
      // Recompute more accurately — from centreAchCur/centreAchPY (sumCentreRows), NOT from
      // summing each counsellor's own total (achCur/achPY). A counsellor's own total
      // legitimately includes their Other Centre Revenue claims (personal recognition for a
      // sale fulfilled elsewhere), but that same sale is already counted once as real Centre
      // Revenue under the destination centre. Summing per-counsellor totals for the national
      // figure double-counts every Other Centre claim company-wide; summing the (deduplicated)
      // per-centre totals does not.
      var _na=0; Object.keys(centreAchCur).forEach(function(c){_na+=centreAchCur[c];}); natAch=_na;
      var natPY   = 0; Object.keys(centreAchPY).forEach(function(c){natPY+=centreAchPY[c];});
      var natBP   = HR_NATIONAL_TARGET * periodFrac; // always use fixed ₹5.5 Cr annual BP, not sum of individual targets
      var natVsBP = natBP  ? Math.round(natAch/natBP*100)  : 0;
      var natVsPY = natPY  ? Math.round(natAch/natPY*100)  : null;
      var natGrowth = natPY ? Math.round((natAch-natPY)/natPY*100) : null;
      var annVsBP = Math.round(natAch/HR_NATIONAL_TARGET*100); // vs full FY BP
      var natPaceVsBP = (periodFilter==='fy' && ytdFrac>0) ? Math.round(natVsBP/ytdFrac) : natVsBP;
      // Run-rate projection
      var mwd = activeMonths.filter(function(m){
        return Object.keys(achCur).some(function(n){return (achCur[n].byMonth[m]||0)>0;});
      }).length;
      var projFy = (mwd>0&&periodFilter==='ytd'||periodFilter==='fy') ? Math.round(natAch/mwd*12) : null;

      function toCr(v) { return Math.round(v/100000)/100; }

      cb(null, {
        status:'ok', periodFilter:periodFilter, periodLabel:periodLabel,
        national:{
          achCr:toCr(natAch), bpCr:toCr(natBP), pyAchCr:toCr(natPY),
          projCr: projFy?toCr(projFy):null,
          gapCr:  toCr(Math.max(HR_NATIONAL_TARGET - natAch, 0)),
          annBPCr:5.5,
          vsBP:natVsBP, paceVsBP:natPaceVsBP, vsPY:natVsPY, growthPct:natGrowth, annVsBP:annVsBP,
          monthsWithData:mwd,
          topPerformer:cards[0]||null, mostImproved:mostImproved,
          bestCentre:centreCards[0]||null
        },
        counsellors:cards, centres:centreCards
      });
    }

    // Always fetch full FY current + full FY PY + targets
    GET('revenue_monthly_achieved', 'period=eq.2026-27', function(e,r){ monthly=r||[];   done(); });
    GET('revenue_monthly_achieved', 'period=eq.2025-26', function(e,r){ monthlyPY=r||[]; done(); });
    GET('revenue_annual_targets',   'period=eq.2026-27', function(e,r){ annualFY=r||[];  done(); });
    GET('revenue_centre_targets',   'period=eq.2026-27', function(e,r){ centreTgtFY=r||[];done(); });
  }

  /* getAdminDashboard */
  function h_adminDash(p, cb) {
    var batches, students, fees, monthly, annual, ctargets, assessments, marks, sessions, feedback;
    var n = 0;
    var period = '2026-27';
    function done() {
      if (++n < 10) return;

      var bm = {};
      (batches || []).forEach(function (b) {
        bm[String(b.batch_code).toUpperCase()] = b;
      });

      // 1. Compute feeNational, feeByCentre, feeByBatch
      var feeNational = { expected: 0, collected: 0, outstanding: 0, overdue: 0, paid: 0, partial: 0, pending: 0, overdueStudents: 0, students: 0 };
      var feeByCentre = {}, feeByBatch = {};
      
      var mappedFees = (fees || []).map(function(fr) {
        return parseFeeRow(fr, students, batches);
      });

      mappedFees.forEach(function (fr) {
        var st = fr.fee_status || 'Pending';
        var netPayable = Number(fr.net_payable || 0);
        var collected = Number(fr.collected || 0);
        var outstanding = Number(fr.outstanding || 0);
        var centre = fr.centre || 'Mumbai';
        var batchCode = String(fr.batch_code || 'Unknown').toUpperCase();
        var course = fr.course || '';

        feeNational.expected += netPayable;
        feeNational.collected += collected;
        feeNational.outstanding += outstanding;
        feeNational.students++;

        if (st === 'Paid') feeNational.paid++;
        else if (st === 'Partial') feeNational.partial++;
        else if (st === 'Pending') feeNational.pending++;
        else if (st === 'Overdue') {
          feeNational.overdue += outstanding;
          feeNational.overdueStudents++;
        }

        if (!feeByCentre[centre]) {
          feeByCentre[centre] = {
            centre: centre, expected: 0, collected: 0, outstanding: 0, overdue: 0, students: 0,
            paid: 0, partial: 0, pending: 0, overdueStudents: 0, batches: {}
          };
        }
        var fc = feeByCentre[centre];
        fc.expected += netPayable;
        fc.collected += collected;
        fc.outstanding += outstanding;
        fc.students++;
        fc.batches[batchCode] = 1;
        if (st === 'Paid') fc.paid++;
        else if (st === 'Partial') fc.partial++;
        else if (st === 'Pending') fc.pending++;
        else if (st === 'Overdue') {
          fc.overdue += outstanding;
          fc.overdueStudents++;
        }

        if (!feeByBatch[batchCode]) {
          feeByBatch[batchCode] = {
            batchCode: batchCode, centre: centre, course: course, expected: 0, collected: 0, outstanding: 0, overdue: 0, students: 0,
            paid: 0, partial: 0, pending: 0, overdueStudents: 0
          };
        }
        var fb = feeByBatch[batchCode];
        fb.expected += netPayable;
        fb.collected += collected;
        fb.outstanding += outstanding;
        fb.students++;
        if (st === 'Paid') fb.paid++;
        else if (st === 'Partial') fb.partial++;
        else if (st === 'Pending') fb.pending++;
        else if (st === 'Overdue') {
          fb.overdue += outstanding;
          fb.overdueStudents++;
        }
      });

      // 2. Build attendance and test summaries
      var attendance = buildAdminAttendanceSummaryJSON(batches, sessions, feedback, students);
      var testSummary = buildAdminTestSummaryJSON(assessments, marks, batches);

      // 3. Build revenue dashboard JSON
      var revenue = buildRevenueDashboardJSON(monthly, annual, ctargets, period, p);

      // 4. Build centreRows
      var centreNames = {};
      var activeCentres = ['Mumbai', 'Delhi', 'Surat', 'Kolkata', 'Lucknow', 'Jaipur', 'Hyderabad', 'Chennai', 'Bangalore', 'Thrissur', 'Ahmedabad', 'Coimbatore'];
      activeCentres.forEach(function(c) { centreNames[c] = 1; });
      (batches || []).forEach(function(b) { if (b.centre) centreNames[b.centre] = 1; });
      Object.keys(feeByCentre).forEach(function(c) { centreNames[c] = 1; });

      var centreTargetMap = {};
      (revenue.centreTargetRows || []).forEach(function(r) { centreTargetMap[r.centre] = r; });
      var revCentreMap = {};
      (revenue.centreStandings || []).forEach(function(r) { revCentreMap[r.centre] = r; });

      var centreRows = Object.keys(centreNames).sort().map(function(c) {
        var rt = centreTargetMap[c] || {};
        var rv = revCentreMap[c] || {};
        var ff = feeByCentre[c] || {};
        return {
          centre: c,
          targetCourse: Number(rt.annualCourseFeeTarget) || 0,
          targetGst: Number(rt.annualCourseFeeGstTarget) || 0,
          achievedCourse: Number(rv.annualAchieved) || 0,
          achievedGst: Number(rv.annualAchieved ? Math.round(rv.annualAchieved * 1.18) : 0) || 0,
          counsellorTargetGst: Number(rv.annualTarget ? Math.round(rv.annualTarget * 1.18) : 0) || 0,
          feeExpected: Number(ff.expected) || 0,
          feeCollected: Number(ff.collected) || 0,
          feeOutstanding: Number(ff.outstanding) || 0,
          overdue: Number(ff.overdue) || 0,
          students: Number(ff.students) || 0,
          batches: ff.batches ? Object.keys(ff.batches).length : 0,
          attendancePct: (attendance.centres[c] && attendance.centres[c].avgPct) || 0,
          tests: (testSummary.centres[c] && testSummary.centres[c].tests) || 0
        };
      });

      // 5. Pre-cycle calculation (Jan-Mar 2026)
      var preCycleCourse = 0, preCycleGst = 0, preCycleStudents = 0;
      var preCycleMonths = ['2026-01', '2026-02', '2026-03'];
      (monthly || []).forEach(function(r) {
        if (preCycleMonths.indexOf(String(r.month || '').slice(0, 7)) !== -1) {
          preCycleCourse += Number(r.achieved_course_fee || 0);
          preCycleGst += Number(r.achieved_course_fee_gst || 0);
          preCycleStudents += Number(r.student_count || 0);
        }
      });

      cb(null, {
        status: 'ok',
        period: period,
        preCycle: {
          course: preCycleCourse,
          gst: preCycleGst,
          students: preCycleStudents,
          months: 'Jan–Mar 2026',
          note: 'Pre-cycle: collected but outside Apr 2026–Mar 2027 appraisal window'
        },
        summary: {
          centres: centreRows.length,
          batches: (batches || []).length,
          students: (students || []).filter(function(s) { return s.status === 'Active'; }).length,
          feeExpected: feeNational.expected,
          feeCollected: feeNational.collected,
          feeOutstanding: feeNational.outstanding,
          feeOverdue: feeNational.overdue,
          attendancePct: attendance.national.avgPct,
          tests: testSummary.national.tests,
          avgTestPct: testSummary.national.avgPct
        },
        centreRows: centreRows,
        batchRows: (batches || []).map(function (b) {
          return {
            batchCode: b.batch_code,
            centre: b.centre,
            course: b.course,
            counselor: b.counselor || b.counsellor || '',
            instructor: b.instructor || '',
            startDate: toDMY(b.start_date),
            endDate: toDMY(b.end_date)
          };
        }),
        fee: {
          national: feeNational,
          centres: Object.keys(feeByCentre).map(function(k) { return feeByCentre[k]; }),
          batches: Object.keys(feeByBatch).map(function(k) { return feeByBatch[k]; }),
          // Full per-student, per-installment records — powers the Month/Course/Centre/Status
          // filters, the Pending/Overdue Students list, and the auditor CSV export on the
          // admin Fee Reconciliation tab. (Rollups above stay as-is for backward compatibility.)
          students: mappedFees
        },
        attendance: attendance,
        tests: testSummary,
        revenue: revenue
      });
    }

    GET('batches',                  'order=created_at.desc',                             function (e, r) { batches     = r || []; done(); });
    GET('students',                 'select=student_id,batch_code,name,status',          function (e, r) { students    = r || []; done(); });
    GETALL('student_fees',          'order=id.asc',                                      function (e, r) { fees = r || []; done(); });
    GET('revenue_monthly_achieved', 'period=eq.' + period,                               function (e, r) { monthly     = r || []; done(); });
    GET('revenue_annual_targets',   'period=eq.' + period,                               function (e, r) { annual      = r || []; done(); });
    GET('revenue_centre_targets',   'period=eq.' + period,                               function (e, r) { ctargets    = r || []; done(); });
    GET('assessments',              'order=created_at.desc',                             function (e, r) { assessments = r || []; done(); });
    GETALL('assessment_marks',      'order=assessment_id.asc,student_id.asc',            function (e, r) { marks       = r || []; done(); });
    GETALL('sessions',              'order=created_at.desc,session_code.asc',            function (e, r) { sessions    = r || []; done(); });
    GETALL('attendance_feedback',   'order=marked_at.desc,id.asc',                       function (e, r) { feedback    = r || []; done(); });
  }

  async function h_getAcademicHeadDashboard(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GETALL(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }

    try {
      var pFb = getP('attendance_feedback', 'order=marked_at.desc,id.asc');
      var pBatches = getP('batches', 'order=created_at.desc');
      var pAssess = getP('assessments', 'order=created_at.desc');
      var pMarks = getP('assessment_marks', 'order=assessment_id.asc,student_id.asc');
      var pStudents = getP('students', 'select=student_id,batch_code,name,status');
      var pSessions = getP('sessions', 'order=created_at.desc,session_code.asc');

      var [feedback, batches, assessments, marks, students, sessions] = await Promise.all([
        pFb, pBatches, pAssess, pMarks, pStudents, pSessions
      ]);

      var batchInstructorMap = {};
      var batchMap = {};
      (batches || []).forEach(function(b) {
        var code = String(b.batch_code || '').toUpperCase();
        batchInstructorMap[code] = b.instructor || '';
        batchMap[code] = b;
      });

      var sessionMap = {};
      (sessions || []).forEach(function(s) {
        sessionMap[String(s.session_code || '').toUpperCase()] = s;
      });

      var instructorStats = {};
      var comments = [];
      // Every feedback submission (not just ones with free-text q5/q6), for the auditor
      // export — instructor/centre/course filterable. `comments` stays scoped to
      // free-text-only for the on-screen Student Voice timeline, unchanged.
      var allFeedback = [];

      (feedback || []).forEach(function(r) {
        var sObj = sessionMap[String(r.session_code || '').toUpperCase()];
        var rating = Number(r.feedback_score) || 0;

        var studentId = r.student_id || '';

        var text = String(r.feedback_text || '').trim();
        var q2 = 0, q3 = '', q4 = '', q5 = '', q6 = '';
        // Phase 3 additions — Presentation & delivery, Punctuality, Regular testing.
        // Stored the same way as q2 (numeric 1-5), absent/0 on any submission made
        // before these questions existed so older rows keep displaying fine.
        var q7Presentation = 0, q8Punctuality = 0, q9RegularTests = 0;
        var isAnon = false;
        var studentName = '';
        var parsedInstructor = '', parsedMain = '', parsedCoRating = 0, parsedCoComment = '';

        if (text.indexOf('{') === 0) {
          try {
            var parsed = JSON.parse(text);
            studentName = parsed.studentName || '';
            // Captured live at submission time — "whoever effectively taught this
            // session (main, or cover if active)". See h_submitFeedback.
            parsedInstructor = String(parsed.instructor || '').trim();
            parsedMain = String(parsed.mainInstructor || '').trim();
            parsedCoRating = Number(parsed.coInstructorRating || 0);
            parsedCoComment = String(parsed.coInstructorComment || '').trim();
            q2 = Number(parsed.q2_clarity || 0);
            q3 = String(parsed.q3 || '').trim();
            q4 = String(parsed.q4 || '').trim();
            q5 = String(parsed.q5 || '').trim();
            q6 = String(parsed.q6 || '').trim();
            q7Presentation = Number(parsed.q7_presentation || 0);
            q8Punctuality = Number(parsed.q8_punctuality || 0);
            q9RegularTests = Number(parsed.q9_regular_tests || 0);
            isAnon = parsed.anonymous === 'Y';
          } catch (e) {
            q6 = text;
          }
        } else {
          q6 = text;
        }

        if (text.indexOf('{') !== 0) {
          isAnon = r.is_anonymous === true || String(r.is_anonymous).toUpperCase() === 'Y' || String(r.anonymous).toUpperCase() === 'Y';
        }

        // Attribute feedback to whoever actually taught THIS session, not the batch's
        // permanent instructor. Priority: the instructor captured live in the feedback
        // submission itself (parsedInstructor) > the session's own instructor field,
        // which h_saveCoInstructor keeps in sync with active cover assignments (sObj) >
        // a legacy top-level column (r.instructor, unused by current writers) > the
        // batch's permanent instructor as a last resort. Falling straight to the batch's
        // permanent instructor (the old behaviour) silently misattributed every
        // cover-instructor session's feedback to whoever normally teaches that batch —
        // making the cover instructor's own ratings/comments invisible everywhere
        // (admin Academic Insights and every instructor portal's Academic Overview both
        // read this same function).
        var instRaw = parsedInstructor || (sObj && sObj.instructor) || r.instructor ||
          batchInstructorMap[String(r.batch_code || '').toUpperCase()] || '';
        var inst = String(instRaw).trim();
        if (inst.endsWith('\r')) inst = inst.slice(0, -1);

        var stRow = (students || []).find(function(s) { return s.student_id === studentId; });
        if (!studentName) {
          studentName = isAnon ? '[Anonymous]' : (stRow ? stRow.name : (r.student_name || 'Student ' + studentId));
        }

        // A joint-taught batch stores "Main & Co" as the label. Credit the feedback to EACH
        // teacher (the co-instructor's own rating when the student gave one), otherwise it
        // sits under a combined name that no instructor filter or stats row matches and the
        // ratings look missing. 2026-11-30.
        var instList = inst ? [inst] : [];
        if (inst && inst.indexOf(' & ') !== -1) {
          instList = inst.split(' & ').map(function(x) { return x.trim(); }).filter(Boolean);
          if (parsedMain) instList.sort(function(x, y) { return (y === parsedMain) - (x === parsedMain); });
        }
        instList.forEach(function(nm, idx) {
          var rt = (idx > 0 && parsedCoRating > 0) ? parsedCoRating : rating;
          if (!instructorStats[nm]) {
            instructorStats[nm] = { name: nm, totalRating: 0, ratingCount: 0, sessions: {} };
          }
          if (rt > 0) {
            instructorStats[nm].totalRating += rt;
            instructorStats[nm].ratingCount += 1;
          }
          if (r.session_code) {
            instructorStats[nm].sessions[String(r.session_code).toUpperCase()] = 1;
          }
        });

        var bObj = batchMap[String(r.batch_code || '').toUpperCase()];
        var course = r.course || (bObj ? bObj.course : '');
        var topic = r.topic || (sObj ? sObj.topic_covered : '');

        var centre = r.centre || (stRow ? stRow.centre : '') || (bObj ? bObj.centre : '');
        var feedbackRow = {
          id: r.id,
          sessionCode: r.session_code,
          // Anonymous submissions never leave the student_id in the payload sent to the
          // browser — identity now only surfaces through the governed reveal action
          // (h_revealFeedbackIdentity), which looks it up server-side and writes an
          // audit row. Previously this was included unmasked for every row regardless
          // of the anonymous flag, so "[Anonymous]" was cosmetic only.
          studentId: isAnon ? '' : studentId,
          studentName: studentName,
          batchCode: r.batch_code,
          centre: centre,
          course: course,
          instructor: inst,
          topic: topic,
          rating: rating,
          q2: q2,
          q3: q3,
          q4: q4,
          q5: q5,
          q6: q6,
          q7Presentation: q7Presentation,
          q8Punctuality: q8Punctuality,
          q9RegularTests: q9RegularTests,
          isAnonymous: isAnon,
          timestamp: r.marked_at || ''
        };

        if (instList.length > 1) {
          // One row per teacher so each instructor's filter/drill-down finds it.
          instList.forEach(function(nm, idx) {
            var cr = Object.assign({}, feedbackRow);
            cr.instructor = nm;
            if (idx > 0 && parsedCoRating > 0) cr.rating = parsedCoRating;
            if (idx > 0 && parsedCoComment) cr.q5 = parsedCoComment;
            allFeedback.push(cr);
            if (cr.q5 || cr.q6) comments.push(cr);
          });
          return;
        }
        allFeedback.push(feedbackRow);

        // Only include entries that have meaningful free-text (q5 or q6) in the on-screen
        // timeline; q3/q4 are button selections, not comments.
        if (q5 || q6) {
          comments.push(feedbackRow);
        }
      });

      var statsList = Object.keys(instructorStats).map(function(k) {
        var s = instructorStats[k];
        return {
          instructor: s.name,
          avgRating: s.ratingCount ? Math.round((s.totalRating / s.ratingCount) * 10) / 10 : 0,
          ratingsCount: s.ratingCount,
          sessionsCount: Object.keys(s.sessions).length
        };
      });

      comments.sort(function(a,b) { return String(b.timestamp).localeCompare(String(a.timestamp)); });
      allFeedback.sort(function(a,b) { return String(b.timestamp).localeCompare(String(a.timestamp)); });

      var attendance = buildAdminAttendanceSummaryJSON(batches, sessions, feedback, students);
      var testSummary = buildAdminTestSummaryJSON(assessments, marks, batches);

      cb(null, {
        status: 'ok',
        instructorStats: statsList,
        comments: comments.slice(0, 150),
        allFeedback: allFeedback.slice(0, 5000),
        attendance: attendance,
        tests: testSummary
      });
    } catch(err) {
      cb(err, null);
    }
  }

  // Governed reveal of the student behind an anonymous feedback submission. Takes the
  // feedback row's own uuid (never the student_id, which anonymous rows no longer send
  // to the browser at all — see h_getAcademicHeadDashboard) plus a mandatory reason and
  // the admin's own name, looks the student up server-side, and writes a permanent audit
  // row before returning the identity. Only a successful lookup gets logged — a failed
  // one reveals nothing, so there is nothing to audit.
  function h_revealFeedbackIdentity(p, cb) {
    var feedbackId = String(p.feedbackId || '').trim();
    var reason = String(p.reason || '').trim();
    var revealedBy = String(p.revealedBy || '').trim();
    if (!feedbackId || !reason || !revealedBy) {
      cb(null, { status: 'error', reason: 'Missing feedbackId, reason, or revealedBy.' });
      return;
    }
    GET('attendance_feedback', 'id=eq.' + encodeURIComponent(feedbackId), function(e, rows) {
      var row = (rows || [])[0];
      if (e || !row) { cb(null, { status: 'error', reason: 'Feedback record not found.' }); return; }
      var studentId = row.student_id || '';
      GET('students', 'student_id=eq.' + encodeURIComponent(studentId) + '&select=student_id,name', function(e2, sRows) {
        var sRow = (sRows || [])[0];
        var studentName = sRow ? sRow.name : ('Student ' + studentId);
        POST('feedback_reveal_audit', '', {
          feedback_id: feedbackId,
          revealed_student_id: studentId,
          revealed_student_name: studentName,
          revealed_by: revealedBy,
          reason: reason
        }, function() {
          // Audit write failures shouldn't block the reveal itself from being reported —
          // the important guarantee is that reveals are USUALLY logged, and a failed
          // insert here would already show up in Supabase logs for investigation.
          cb(null, { status: 'ok', studentId: studentId, studentName: studentName });
        });
      });
    });
  }

  async function h_getBatchSnapshot(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }

    try {
      var pBatches = getP('batches', 'order=created_at.desc');
      var pCounts = new Promise(function(resolve) {
        getActiveStudentCountsByBatch(resolve);
      });
      // Names alongside counts (2026-09-04, per instruction: the admin Batch Snapshot
      // should show who's in a batch, not just a count, matching counsellor/instructor).
      var pNames = new Promise(function(resolve) {
        getActiveStudentNamesByBatch(resolve);
      });

      var [batches, countByBatch, namesByBatch] = await Promise.all([pBatches, pCounts, pNames]);

      var today = new Date();
      today.setHours(12, 0, 0, 0);
      var in30 = new Date(today);
      in30.setDate(in30.getDate() + 30);

      var parsedBatches = (batches || []).map(function(b) {
        var sD = b.start_date ? new Date(b.start_date) : null;
        if (sD) sD.setHours(12, 0, 0, 0);
        var eD = b.end_date ? new Date(b.end_date) : null;
        if (eD) eD.setHours(12, 0, 0, 0);

        // Treat missing/null is_active as active (column may not exist on all rows)
        var isActive = b.is_active == null || b.is_active === true || String(b.is_active).toUpperCase() === 'Y' || b.is_active === 1;

        var batchStatus = 'Upcoming';
        if (!isActive) batchStatus = 'Inactive';
        else if (eD && eD < today) batchStatus = 'Completed';
        else if (sD && sD <= today) batchStatus = 'Ongoing';
        else if (sD && sD <= in30) batchStatus = 'Starting Soon';

        var weeksRunning = (batchStatus === 'Ongoing' && sD) ?
          Math.floor((today.getTime() - sD.getTime()) / (7 * 86400000)) : 0;

        return {
          batchCode: b.batch_code,
          centre: b.centre,
          course: b.course,
          type: b.type || '',
          startDate: sD ? toDMY(b.start_date) : '',
          endDate: eD ? toDMY(b.end_date) : '',
          instructor: b.instructor || '',
          active: isActive,
          status: batchStatus,
          weeksRunning: weeksRunning,
          studentCount: countByBatch[String(b.batch_code).trim().toUpperCase()] || 0,
          studentNames: namesByBatch[String(b.batch_code).trim().toUpperCase()] || []
        };
      });

      var centreMap = {};
      parsedBatches.forEach(function(b) {
        if (b.centre) {
          if (!centreMap[b.centre]) centreMap[b.centre] = [];
          centreMap[b.centre].push(b);
        }
      });

      var ORDER = ['Ongoing', 'Starting Soon', 'Upcoming', 'Completed', 'Inactive'];
      var centreRows = Object.keys(centreMap).sort().map(function(c) {
        var cb = centreMap[c];
        var statuses = cb.map(function(b) { return b.status; });
        var cStatus = 'Upcoming';
        for (var i = 0; i < ORDER.length; i++) {
          if (statuses.indexOf(ORDER[i]) !== -1) {
            cStatus = ORDER[i];
            break;
          }
        }
        return { centre: c, status: cStatus, batches: cb };
      });

      cb(null, { status: 'ok', centres: centreRows, generatedAt: new Date().toISOString() });
    } catch (err) {
      cb(err, null);
    }
  }

  /* ── Inventory ── */
  function h_invItems(p, cb) {
    GET('inv_items', 'is_active=neq.false&order=category.asc,item_name.asc', function (e, rows) {
      if (e) { cb(null, { status: 'error' }); return; }
      var items = (rows || []);
      // Fetch all item-vendor links in one query
      GET('inv_item_vendors', 'select=item_id,vendor_id,unit_cost,is_preferred', function (e2, vlinks) {
        GET('inv_vendors', 'order=vendor_name.asc', function (e3, vendors) {
          var vendorMap = {};
          (vendors || []).forEach(function(v) { vendorMap[v.id] = v; });
          // Group vendor links by item_id
          var itemVendors = {};
          (vlinks || []).forEach(function(vl) {
            if (!itemVendors[vl.item_id]) itemVendors[vl.item_id] = [];
            var vd = vendorMap[vl.vendor_id] || {};
            itemVendors[vl.item_id].push({
              vendorId: vl.vendor_id,
              vendorName: vd.vendor_name || '',
              contactPerson: vd.contact || '',
              phone: vd.phone || '',
              email: vd.email || '',
              unitCost: vl.unit_cost != null ? vl.unit_cost : null,
              isPreferred: vl.is_preferred || false
            });
          });
          cb(null, { status: 'ok', list: items.map(function (r) {
            var vendors = itemVendors[r.id] || [];
            var preferred = vendors.find(function(v){ return v.isPreferred; }) || vendors[0] || null;
            return {
              itemId: r.item_code, itemName: r.item_name, category: r.category,
              unit: r.unit, reorderLevel: r.reorder_level,
              unitCost: r.unit_cost != null ? r.unit_cost : null,
              costLocked: r.cost_locked || false,
              notes: r.notes || '',
              _uuid: r.id,
              // Primary vendor (preferred or first)
              vendorId: preferred ? preferred.vendorId : '',
              vendorName: preferred ? preferred.vendorName : '',
              vendorContact: preferred ? preferred.contactPerson : '',
              vendorPhone: preferred ? preferred.phone : '',
              vendorEmail: preferred ? preferred.email : '',
              // All vendors list
              vendors: vendors
            };
          }) });
        });
      });
    });
  }

  function h_getVendors(p, cb) {
    GET('inv_vendors', 'order=vendor_name.asc', function(e, rows) {
      if (e) { cb(null, { status: 'error' }); return; }
      cb(null, { status: 'ok', list: (rows || []).map(function(r) {
        return { vendorId: r.id, vendorName: r.vendor_name, contactPerson: r.contact || '',
          phone: r.phone || '', email: r.email || '', address: r.address || '',
          gstNumber: r.gst_number || '', suppliedItems: r.supplied_items || r.notes || '' };
      }) });
    });
  }

  function h_registerVendor(p, cb) {
    POST('inv_vendors', null, {
      vendor_name: p.vendorName, contact: p.contactPerson || '', phone: p.phone || '',
      email: p.email || '', address: p.address || '',
      gst_number: p.gstNumber || '',
      supplied_items: p.suppliedItems || ''
    }, function(e) { cb(null, e ? { status: 'error', message: String(e) } : { status: 'ok' }); });
  }

  function h_deleteVendor(p, cb) {
    if (!p.vendorId) { cb(null, { status: 'error', reason: 'missing_id' }); return; }
    DEL('inv_vendors', 'id=eq.' + encodeURIComponent(p.vendorId), function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  function h_updateVendor(p, cb) {
    if (!p.vendorId) { cb(null, { status: 'error', reason: 'missing_id' }); return; }
    PATCH('inv_vendors', 'id=eq.' + encodeURIComponent(p.vendorId), {
      vendor_name: p.vendorName, contact: p.contactPerson || '',
      phone: p.phone || '', email: p.email || '', address: p.address || '',
      gst_number: p.gstNumber || '', supplied_items: p.suppliedItems || ''
    }, function(e) { cb(null, e ? { status: 'error' } : { status: 'ok' }); });
  }

  function h_addInvItem(p, cb) {
    POST('inv_items', null, {
      item_code: p.itemId || p.itemCode, item_name: p.itemName, category: p.category || '',
      unit: p.unit || '', reorder_level: Number(p.reorderLevel || 0),
      unit_cost: p.unitCost != null ? Number(p.unitCost) : null,
      cost_locked: p.costLocked || false, notes: p.notes || '', is_active: true
    }, function(e, newRows) {
      if (e) { cb(null, { status: 'error', message: String(e) }); return; }
      // Save vendor links if provided
      var newId = newRows && newRows.length ? newRows[0].id : null;
      if (newId && p.vendors && p.vendors.length) {
        _saveItemVendorLinks(newId, p.vendors, function() { cb(null, { status: 'ok' }); });
      } else { cb(null, { status: 'ok' }); }
    });
  }

  function h_updateInvItem(p, cb) {
    // Resolve item UUID from item_code
    GET('inv_items', 'select=id&item_code=eq.' + encodeURIComponent(p.itemId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', message: 'Item not found' }); return; }
      var uuid = rows[0].id;
      var patch = { item_name: p.itemName, category: p.category || '',
        unit: p.unit || '', reorder_level: Number(p.reorderLevel || 0),
        unit_cost: p.unitCost != null ? Number(p.unitCost) : null,
        notes: p.notes || '' };
      if (p.forceUnlock) patch.cost_locked = false;
      else if (p.lockCost) patch.cost_locked = true;
      PATCH('inv_items', 'id=eq.' + encodeURIComponent(uuid), patch, function(e2) {
        if (e2) { cb(null, { status: 'error', message: String(e2) }); return; }
        if (p.vendors !== undefined) {
          _saveItemVendorLinks(uuid, p.vendors || [], function() { cb(null, { status: 'ok' }); });
        } else { cb(null, { status: 'ok' }); }
      });
    });
  }

  function h_deleteInvItem(p, cb) {
    PATCH('inv_items', 'item_code=eq.' + encodeURIComponent(p.itemId), { is_active: false },
      function(e) { cb(null, e ? { status: 'error' } : { status: 'ok' }); });
  }

  // Helper: replace all vendor links for an item
  function _saveItemVendorLinks(itemUuid, vendors, done) {
    // Delete existing links then re-insert
    function _insert() {
      if (!vendors.length) { done(); return; }
      var rows = vendors.map(function(v) {
        return { item_id: itemUuid, vendor_id: v.vendorId,
          unit_cost: v.unitCost != null ? Number(v.unitCost) : null,
          is_preferred: v.isPreferred || false };
      });
      POST('inv_item_vendors', 'on_conflict=item_id,vendor_id', rows, function() { done(); });
    }
    // Delete all existing links for this item first
    var xhr = new XMLHttpRequest();
    var url = SUPA_URL + '/rest/v1/inv_item_vendors?item_id=eq.' + encodeURIComponent(itemUuid);
    xhr.open('DELETE', url);
    xhr.setRequestHeader('apikey', SUPA_KEY);
    xhr.setRequestHeader('Authorization', 'Bearer ' + SUPA_KEY);
    xhr.setRequestHeader('Prefer', 'return=minimal');
    xhr.onload = _insert;
    xhr.onerror = _insert;
    xhr.send();
  }

  function h_invStock(p, cb) {
    var sqs = p.centre ? 'centre=eq.' + encodeURIComponent(p.centre) : '';
    // Fetch all active items first, then stock (filtered by centre if given)
    GET('inv_items', 'select=id,item_code,item_name,category,unit,reorder_level&is_active=neq.false&order=category.asc,item_name.asc', function (e2, items) {
      GET('inv_stock', sqs, function (e, stock) {
        // Key stock by item UUID (centre already filtered in query, no composite key needed)
        var stockById = {};
        (stock || []).forEach(function (r) {
          if (!stockById[r.item_id]) stockById[r.item_id] = [];
          stockById[r.item_id].push(r);
        });
        var flat = [];
        (items || []).forEach(function (it) {
          var rows = stockById[it.id];
          if (!rows || rows.length === 0) {
            flat.push({ itemId: it.item_code || it.id, itemName: it.item_name, category: it.category,
              centre: p.centre || '', quantity: 0, unit: it.unit, reorderLevel: it.reorder_level });
          } else {
            rows.forEach(function (r) {
              flat.push({ itemId: it.item_code || it.id, itemName: it.item_name, category: it.category,
                centre: r.centre || p.centre || '', quantity: r.qty != null ? Number(r.qty) : 0,
                unit: it.unit, reorderLevel: it.reorder_level });
            });
          }
        });
        cb(null, { status: 'ok', list: flat });
      });
    });
  }

  function h_invRequests(p, cb) {
    var rqs = 'order=created_at.desc' + (p.centre ? '&centre=eq.' + encodeURIComponent(p.centre) : '');
    GET('inv_requests', rqs, function (e, reqs) {
      GET('inv_items', 'select=id,item_code,item_name,category,unit', function (e2, items) {
        var im = {}; (items || []).forEach(function (it) { im[it.id] = it; });
        cb(null, { status: 'ok', list: (reqs || []).map(function (r) {
          var it = im[r.item_id] || {};
          return { requestId: r.id, itemId: it.item_code || r.item_id, itemName: it.item_name,
            category: it.category, unit: it.unit, centre: r.centre,
            quantityRequested: r.recorded_qty || r.requested_qty, requestedBy: r.requested_by,
            status: r.status || 'Pending', notes: r.notes, requestedAt: r.created_at };
        }) });
      });
    });
  }

  function h_submitInvReq(p, cb) {
    GET('inv_items', 'select=id&item_code=eq.' + encodeURIComponent(p.itemId || p.itemCode || ''), function (e, rows) {
      var uuid = rows && rows.length ? rows[0].id : null;
      if (!uuid) { cb(null, { status: 'error', reason: 'Item not found' }); return; }
      POST('inv_requests', null, { item_id: uuid, centre: p.centre,
        requested_qty: Number(p.quantity || p.qty || 1),
        requested_by: p.counselorName || 'Counselor', status: 'Pending', notes: p.notes || '' },
        function (e2) { cb(null, e2 ? { status: 'error', reason: String(e2) } : { status: 'ok' }); });
    });
  }

  function h_confirmReceived(p, cb) {
    PATCH('inv_requests', 'id=eq.' + encodeURIComponent(p.requestId), { status: 'Received' },
      function (e) { cb(null, e ? { status: 'error' } : { status: 'ok' }); });
  }

  function h_dispatch(p, cb) {
    var reqId = p.requestId;
    if (!reqId) { cb(null, { status: 'error', reason: 'Missing requestId' }); return; }
    
    // 1. Fetch the request to get item_id and centre
    GET('inv_requests', 'id=eq.' + encodeURIComponent(reqId), function(eReq, reqRows) {
      if (eReq || !reqRows || !reqRows.length) { cb(null, { status: 'error', reason: 'Request not found' }); return; }
      
      var req = reqRows[0];
      var qtyToDispatch = Number(p.qtyDispatched || p.qty || p.quantity || req.requested_qty || 0);
      
      // 2. Insert into inv_dispatch
      POST('inv_dispatch', null, {
        request_id: reqId,
        item_id: req.item_id,
        from_centre: p.fromCentre || 'Central', 
        to_centre: req.centre,
        dispatched_qty: qtyToDispatch,
        courier_info: p.courierInfo || p.courier_info || '',
        dispatched_by: p.counselorName || p.adminName || 'Admin', 
        dispatched_at: nowISO()
      }, function (e) {
        if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
        
        // 3. Mark request as Dispatched
        PATCH('inv_requests', 'id=eq.' + encodeURIComponent(reqId), { status: 'Dispatched' },
          function () { cb(null, { status: 'ok' }); });
      });
    });
  }

  /* updateBranchStock — upsert qty for a single item+centre */
  function h_updateBranchStock(p, cb) {
    var itemRef  = String(p.itemId || '').trim();
    var centre   = String(p.centre || '').trim();
    var qty      = parseInt(p.quantity);
    if (!itemRef || !centre || isNaN(qty) || qty < 0) {
      cb(null, { status: 'error', reason: 'Invalid params: itemRef=' + itemRef + ' centre=' + centre + ' qty=' + qty }); return;
    }
    // itemRef may be item_code or UUID — try item_code first, then id
    var qs = /^[0-9a-f-]{36}$/i.test(itemRef)
      ? 'select=id&id=eq.' + encodeURIComponent(itemRef)
      : 'select=id&item_code=eq.' + encodeURIComponent(itemRef);
    GET('inv_items', qs, function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'Item not found: ' + itemRef }); return; }
      var uuid = rows[0].id;
      // PATCH existing row (lean payload — only qty)
      PATCH('inv_stock', 'item_id=eq.' + encodeURIComponent(uuid) + '&centre=eq.' + encodeURIComponent(centre),
        { qty: qty },
        function(e2, updated) {
          if (e2) { cb(null, { status: 'error', reason: 'PATCH failed: ' + String(e2) }); return; }
          if (updated && updated.length > 0) { cb(null, { status: 'ok' }); return; }
          // No existing row — insert
          POST('inv_stock', 'on_conflict=item_id,centre',
            { item_id: uuid, centre: centre, qty: qty },
            function(e3) { cb(null, e3 ? { status: 'error', reason: 'INSERT failed: ' + String(e3) } : { status: 'ok' }); });
        });
    });
  }

  /* getFixedAssets — fetch all rows for a centre (or all if centre empty) */
  function h_getFixedAssets(p, cb) {
    var qs = p.centre ? 'centre=eq.' + encodeURIComponent(p.centre) + '&order=asset_name.asc'
                      : 'order=asset_name.asc';
    GET('fixed_assets', qs, function(e, rows) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      cb(null, { status: 'ok', list: rows || [] });
    });
  }

  /* upsertFixedAsset — insert or update a single asset record */
  function h_upsertFixedAsset(p, cb) {
    var centre    = String(p.centre    || '').trim();
    var assetName = String(p.assetName || '').trim();
    var condition = String(p.condition || 'Good').trim();
    var notes     = String(p.notes     || '').trim();
    var updatedBy = String(p.updatedBy || '').trim();
    if (!centre || !assetName) {
      cb(null, { status: 'error', reason: 'Missing centre or assetName' }); return;
    }
    var today = new Date().toISOString().slice(0, 10);
    var payload = { condition: condition, notes: notes, updated_at: today, updated_by: updatedBy };
    PATCH('fixed_assets',
      'centre=eq.' + encodeURIComponent(centre) + '&asset_name=eq.' + encodeURIComponent(assetName),
      payload,
      function(e, updated) {
        if (e) { cb(null, { status: 'error', reason: 'PATCH failed: ' + String(e) }); return; }
        if (updated && updated.length > 0) { cb(null, { status: 'ok' }); return; }
        // No row yet — insert
        POST('fixed_assets', 'on_conflict=centre,asset_name',
          Object.assign({ centre: centre, asset_name: assetName }, payload),
          function(e2) { cb(null, e2 ? { status: 'error', reason: 'INSERT failed: ' + String(e2) } : { status: 'ok' }); });
      });
  }

  function h_courseBundles(p, cb) {
    cb(null, { status: 'ok', bundles: [
      { bundleId: 'DG-STD', courseName: 'Diamond Graduate',
        items: [{ itemId: 'LOUPE-10X', qty: 1 }, { itemId: 'TWZR-STD', qty: 1 }] },
      { bundleId: 'JP-STD', courseName: 'JewelPad Design',
        items: [{ itemId: 'STYLUS-STD', qty: 1 }] }
    ] });
  }

  /* Auto-create today's session for any currently-running batch that doesn't
     have one yet. Fixes the common failure mode where an instructor forgets
     to click "Create Today's Session" and students are stuck seeing "not yet
     started" all day with no way to mark attendance — this is triggered
     lazily the next time any student's portal data is fetched, which in
     practice happens well before the instructor would ever notice, since
     there are usually many students checking before class starts. Only
     fires once a batch's scheduled window has actually opened, so it won't
     create a phantom session hours early just because someone opened the
     app before class. Existing sessions (including manually-created "Extra"
     sessions) are left untouched either way. */
  function _ensureTodaysSessions(batches, existingSessions, cb) {
    var todayYMDStr = todayYMD();

    /* Teaching days only — 2026-10-21, per Sunil: "its Monday to Friday and
       saturday only if instructor creates session, plus skip anything in the
       holidays table".

       This used to create a session for EVERY calendar day a batch was running.
       Nobody attends on a Sunday, so each phantom session counted as a day the
       whole class missed, and attendance was being under-reported estate-wide:
       250 weekend sessions across 74 of 98 batches, 182 of them with nobody
       marked, plus 62 sessions on public holidays. MUM-DG-SEP26 read 52-59%
       when the real figure was 75-85%. Nothing was ever lost — the marks are
       all there — it was purely an inflated denominator.

       Saturday is deliberately NOT auto-created: a Saturday class happens only
       when an instructor decides to hold one, and creating it by hand is that
       decision. Sunday never. */
    var dow = new Date().getDay();            // 0 = Sun, 6 = Sat
    if (dow === 0 || dow === 6) { cb(existingSessions || []); return; }

    _todayIsHoliday(function (isHoliday) {
      if (isHoliday) { cb(existingSessions || []); return; }
      _ensureTodaysSessionsInner(batches, existingSessions, todayYMDStr, cb);
    });
  }

  /* Is today in the holidays table, for all centres or this one? Falls through
     as "not a holiday" if the lookup fails — a missed holiday costs one stray
     session, while refusing to create any session would block attendance for a
     whole day, which is the worse failure. */
  function _todayIsHoliday(cb) {
    try {
      GET('holidays', 'holiday_date=eq.' + encodeURIComponent(todayYMD()) + '&select=id,centre',
        function (e, rows) { cb(!e && rows && rows.length > 0); });
    } catch (err) { cb(false); }
  }

  function _ensureTodaysSessionsInner(batches, existingSessions, todayYMDStr, cb) {
    var toCreate = [];
    (batches || []).forEach(function (b) {
      var batchCode = b.batch_code;
      var now = new Date();
      // Inclusive of both the first and last day — see batchHasEnded above. Using
      // `new Date(end_date)` here skipped session creation on the batch's final day.
      if (batchNotStarted(b.start_date) || batchHasEnded(b.end_date)) return;
      var already = (existingSessions || []).some(function (s) {
        return s.batch_code === batchCode && s.session_date === todayYMDStr;
      });
      if (already) return;
      var slot = b.batch_slot || 'Full Day';
      var win = { open: 8, close: 24 };
      if (slot === 'First Half') win = { open: 8, close: 14 };
      else if (slot === 'Second Half') win = { open: 12, close: 20 };
      if (now.getHours() < win.open) return; // too early — window hasn't opened yet
      toCreate.push(b);
    });
    if (!toCreate.length) { cb(existingSessions || []); return; }
    var merged = (existingSessions || []).slice();
    var remaining = toCreate.length;
    toCreate.forEach(function (b) {
      var batchCode = b.batch_code;
      // Fresh read of this batch's sessions right before writing (another student or the 06:00
      // cron may have created today's session since the page loaded). Any read error: create
      // nothing. sess_no comes from the same read, so a failed read can never restart at S01
      // and overwrite an old session.
      GET('sessions', 'batch_code=eq.' + encodeURIComponent(batchCode) + '&select=sess_no,session_date&order=sess_no.desc', function (e, rows) {
        var alreadyNow = merged.some(function (s) { return s.batch_code === batchCode && s.session_date === todayYMDStr; })
          || (rows || []).some(function (r) { return r.session_date === todayYMDStr; });
        if (e || !rows || alreadyNow) { if (--remaining === 0) cb(merged); return; }
        var nextNo = rows.length ? (Number(rows[0].sess_no || 0) + 1) : 1;
        var sessCode = batchCode + '-S' + String(nextNo).padStart(2, '0');
        var newRow = {
          session_code: sessCode, batch_code: batchCode, session_date: todayYMDStr,
          sess_no: nextNo, instructor: b.instructor || '', session_type: 'Scheduled', topic: ''
        };
        xhr('POST', 'sessions', 'on_conflict=session_code', newRow, 'resolution=ignore-duplicates,return=minimal', function (e2) {
          if (!e2) merged.push(newRow);
          if (--remaining === 0) cb(merged);
        });
      });
    });
  }

  /* ── Student Portal Actions ── */
  function h_getStudentPortalData(p, cb) {
    var enrollNo = String(p.studentId || p.enrollmentNo || '').trim().toUpperCase();
    var mobLast4 = String(p.mobileLast4 || '').replace(/\D/g, '').slice(-4);
    if (!enrollNo || mobLast4.length !== 4) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    GET('students', 'student_id=eq.' + encodeURIComponent(enrollNo), function (e, rows) {
      if (e || !rows || !rows.length) { cb(null, { status: 'error', reason: 'student_not_found' }); return; }
      var student = rows[0];
      if (student.status !== 'Active' && student.status !== 'Completed' && student.status !== 'Inactive') { cb(null, { status: 'error', reason: 'student_not_found' }); return; }
      var stLast4 = String(student.mobile_last4 || '').replace(/\D/g, '').slice(-4);
      var mobColLast4 = String(student.mobile || '').replace(/\D/g, '').slice(-4);
      if (stLast4 !== mobLast4 && mobColLast4 !== mobLast4) { cb(null, { status: 'error', reason: 'mobile_mismatch' }); return; }
      var studentName = student.name;
      GET('enrollments', 'student_id=eq.' + encodeURIComponent(enrollNo) + '&status=eq.Active', function (e2, enrollments) {
        var bCodes = (enrollments || []).map(function (en) { return en.batch_code; });
        // Always include the primary batch from students table (not just as fallback)
        // This fixes multi-batch students who have enrollments for one batch but
        // their primary batch is stored in students.batch_code
        if (student.batch_code && bCodes.indexOf(student.batch_code) === -1) {
          bCodes.push(student.batch_code);
        }
        if (!bCodes.length) {
          bCodes = student.batch_code ? [student.batch_code] : [];
        }
        if (!bCodes.length) {
          cb(null, { status: 'ok', studentName: studentName, enrollmentNo: enrollNo, mobileLast4: mobLast4, photoUrl: student.photo_url || '', batches: [], allBatches: [], assessments: [] });
          return;
        }
        GET('batches', 'batch_code=in.(' + bCodes.join(',') + ')', function (e3, batches) {
          var todayYMDStr = todayYMD();
          GET('sessions', 'batch_code=in.(' + bCodes.join(',') + ')', function (e4, sessionsRaw) {
           /* 2026-11-30: a failed read used to look like "no sessions today", so every student
              portal load created another blank session (KOL-COL/DG-NOV26 got 30+ in one morning,
              and S01 was re-dated). If we could not read the sessions, create nothing. */
           var ensure = e4 ? function (b, s, cb2) { cb2(s || []); } : _ensureTodaysSessions;
           ensure(batches, sessionsRaw, function (sessions) {
            GET('attendance_feedback', 'student_id=eq.' + encodeURIComponent(enrollNo), function (e5, atts) {
              var batchCards = [];
              var allEnrolledBatches = [];
              (batches || []).forEach(function (b) {
                var batchCode = b.batch_code;
                var startD = new Date(b.start_date);
                var endD = new Date(b.end_date);
                // Expired only AFTER the end date has fully passed; the last day is a
                // teaching day (see batchHasEnded). This drives applyAlumniTabVisibility()
                // in student.html, which hides the Today/attendance tab for alumni.
                var isExpired = batchHasEnded(b.end_date);
                // FIXED 2026-08-27: a batch can have MORE than one real session on the same
                // date — e.g. the regular scheduled class plus a same-day "Extra" workshop
                // or makeup session (a routine instructor workflow, not an edge case — this
                // shows up across dozens of batch/date combinations in production). Grabbing
                // just one via .find() silently dropped whichever session the query happened
                // to return second, making it invisible to the student (and the instructor's
                // own dashboard) with no error or explanation. Collect ALL of them so every
                // real session for today gets its own card below.
                var todaySessArr = (sessions || []).filter(function (s) {
                  return s.batch_code === batchCode && s.session_date === todayYMDStr && s.session_type !== 'Cancelled';
                }).sort(function (a, c) { return (Number(a.sess_no) || 0) - (Number(c.sess_no) || 0); });
                // Separately surface a cancelled-today session so the portal can tell the
                // student their class was called off, instead of just silently reverting
                // to the generic "session not yet started" waiting message.
                var cancelledTodaySess = (sessions || []).find(function (s) {
                  return s.batch_code === batchCode && s.session_date === todayYMDStr && s.session_type === 'Cancelled';
                });
                // A batch can have BOTH a cancelled session and a real one for the same
                // date — e.g. the regular slot was cancelled and the instructor then
                // created a custom extra/workshop session for that same day. That real
                // session is what actually happened, so it must win — otherwise the
                // student only ever sees "class cancelled" and the instructor's custom
                // topic never shows up anywhere, even though a genuine session exists.
                if (todaySessArr.length) cancelledTodaySess = null;
                var slot = b.batch_slot || 'Full Day';
                var win = { open: 8, close: 24 };
                if (slot === 'First Half') win = { open: 8, close: 14 };
                else if (slot === 'Second Half') win = { open: 12, close: 20 };
                var nowHr = new Date().getHours();
                var windowOpen = nowHr >= win.open;
                var windowClosed = nowHr >= win.close;
                var isActive = windowOpen && !windowClosed;
                // Cancelled sessions never happened, so they're excluded entirely — not
                // counted as attended, and not counted against the student as a miss either.
                var bSess = (sessions || []).filter(function (s) { return s.batch_code === batchCode && s.session_type !== 'Cancelled'; })
                  .sort(function (a, b) { return new Date(b.session_date) - new Date(a.session_date); });
                // The raw sess_no on the sessions table keeps incrementing forever, including
                // past any cancelled day (its session_code already used that number, so it can't
                // be reused without colliding) — so it can drift ahead of the actual number of
                // real classes held. displaySessNo is a separate, purely cosmetic count of real
                // (non-cancelled) sessions in date order, so "Session N" shown to the student
                // always matches how many real classes have actually happened.
                var displaySessNoByCode = {};
                bSess.slice().sort(function (a, b) { return new Date(a.session_date) - new Date(b.session_date); })
                  .forEach(function (s, idx) { displaySessNoByCode[s.session_code] = idx + 1; });
                var history = bSess.slice(0, 7).map(function (s) {
                  var attended = (atts || []).some(function (af) {
                    return af.session_code === s.session_code && af.attendance !== 'Absent';
                  });
                  return { sessionCode: s.session_code, sessNo: s.sess_no, displaySessNo: displaySessNoByCode[s.session_code] || s.sess_no,
                    sessionDate: toDMY(s.session_date), topic: s.topic || '', attended: attended };
                });
                var attendedCount = bSess.filter(function (s) {
                  return (atts || []).some(function (af) {
                    return af.session_code === s.session_code && af.attendance !== 'Absent';
                  });
                }).length;
                // Who the student is told is teaching. A cover replaces the main
                // instructor for its window; a joint pairing shows both names.
                var todayStr = todayYMD();
                var _teach = batchTeachingInfo(b, todayStr);
                var effectiveInstructor = _teach.instructor;
                var coInstructorActive = _teach.coInstructorActive;
                // FIXED 2026-08-27: build one card per real today-session instead of a single
                // card for the whole batch, so a batch with two sessions today (e.g. a
                // regular class plus a same-day Extra workshop) surfaces both — see the
                // todaySessArr comment above for why this can't just take the first one.
                function buildCard(todaySess) {
                  var attendanceOnlyRow = null; // instructor marked present but no real feedback captured yet
                  var alreadySubmitted = false;
                  if (todaySess) {
                    attendanceOnlyRow = (atts || []).find(function (af) {
                      return af.session_code === todaySess.session_code && af.attendance !== 'Absent';
                    });
                    // Only count as "done" once real feedback content exists.
                    // h_instructorMarkAttendance's bulk mark-present writes an attendance_feedback
                    // row with no feedback_text/feedback_score — that used to be mistaken for a
                    // completed submission and silently hid the feedback form from the student.
                    alreadySubmitted = !!(attendanceOnlyRow && attendanceOnlyRow.feedback_text);
                  }
                  // Attendance already recorded (by instructor or self) but feedback still
                  // missing — let the student catch up even after today's normal feedback
                  // window has closed. The window exists to stop a bogus self-check-in claim;
                  // that concern doesn't apply once attendance is already verified, so only the
                  // feedback content should still be collectible.
                  var pendingFeedbackOnly = !!(attendanceOnlyRow && !alreadySubmitted);
                  return {
                    batchCode: batchCode, course: b.course, centre: b.centre, type: b.type, batchSlot: slot,
                    instructor: effectiveInstructor,
                    mainInstructor: b.instructor || '', coInstructor: b.co_instructor || '', coInstructorActive: coInstructorActive,
                    startDateISO: startD.toISOString(), endDateISO: endD.toISOString(),
                    startDateDisplay: toDMY(b.start_date), endDateDisplay: toDMY(b.end_date),
                    sessionCode: todaySess ? todaySess.session_code : null, sessNo: todaySess ? todaySess.sess_no : null,
                    displaySessNo: todaySess ? (displaySessNoByCode[todaySess.session_code] || todaySess.sess_no) : null,
                    topic: todaySess ? (todaySess.topic || '') : null, sessionExists: !!todaySess,
                    alreadySubmitted: alreadySubmitted, pendingFeedbackOnly: pendingFeedbackOnly, windowActive: isActive, windowOpen: windowOpen, windowClosed: windowClosed,
                    windowOpenHr: win.open, windowCloseHr: win.close, history: history,
                    sessionCancelledToday: !!cancelledTodaySess,
                    cancelledReason: cancelledTodaySess ? String(cancelledTodaySess.topic || '').replace(/^CANCELLED:\s*/, '') : '',
                    historySummary: { attended: attendedCount, total: bSess.length, pct: bSess.length ? Math.round((attendedCount / bSess.length) * 100) : 0 }
                  };
                }
                if (todaySessArr.length > 1) {
                  todaySessArr.forEach(function (ts) { batchCards.push(buildCard(ts)); });
                } else {
                  batchCards.push(buildCard(todaySessArr[0] || null));
                }
                // allEnrolledBatches keeps exactly ONE entry per batch regardless of how many
                // today-sessions it has — it's used for course-level rollups (Alumni tab
                // visibility, Fact-of-the-day categories, etc.) that only care about the
                // batch itself, not which specific session is happening today.
                allEnrolledBatches.push(Object.assign({}, buildCard(todaySessArr[0] || null), { expired: isExpired }));
              });
              GET('assessments', 'batch_code=in.(' + bCodes.join(',') + ')', function (e6, assessments) {
                GET('assessment_marks', 'student_id=eq.' + encodeURIComponent(enrollNo), function (e7, marks) {
                  // Merge in auto-graded Online Tests (released results) — most Weekly/Final
                  // scores live in online_tests/test_responses, not the manual assessments
                  // table, so the Report Card was silently only ever showing manual marks.
                  var assessmentsByBatch = {};
                  (assessments || []).forEach(function (a) {
                    var bc = (a.batch_code || '').toUpperCase();
                    if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
                    assessmentsByBatch[bc].push(a);
                  });
                  var marksByStudent = {};
                  marksByStudent[enrollNo] = {};
                  (marks || []).forEach(function (m) { marksByStudent[enrollNo][m.assessment_id] = m; });

                  fetchOnlineTestPseudoData(bCodes).then(function (otData) {
                    mergeOnlineTestData(assessmentsByBatch, marksByStudent, otData);
                    var allAssessments = [];
                    Object.keys(assessmentsByBatch).forEach(function (bc) {
                      allAssessments = allAssessments.concat(assessmentsByBatch[bc]);
                    });
                    var studentMarks = marksByStudent[enrollNo] || {};
                    var studentAssessments = allAssessments.map(function (ass) {
                      var mRow = studentMarks[ass.assessment_id];
                      return {
                        assessmentId: ass.assessment_id, batchCode: ass.batch_code, testName: ass.test_name, testType: ass.test_type,
                        testDate: toDMY(ass.held_on), totalMarks: ass.max_marks, marksObtained: mRow ? mRow.marks : '',
                        percentage: mRow && ass.max_marks ? Math.round((mRow.marks / ass.max_marks) * 100) : '',
                        // Worked out from the mark, not read off the remarks box — see markResult().
                        result: markResult(mRow, ass.max_marks),
                        remarks: (mRow && mRow.remarks && mRow.remarks !== 'DNA') ? mRow.remarks : ''
                      };
                    });
                    cb(null, { status: 'ok', studentName: studentName, enrollmentNo: enrollNo, mobileLast4: student.mobile_last4 || mobColLast4,
                      photoUrl: student.photo_url || '', batches: batchCards, allBatches: allEnrolledBatches, assessments: studentAssessments });
                  }).catch(function () {
                    // Fall back to manual-only data if the online-test merge fails for any reason
                    var studentAssessments = (assessments || []).map(function (ass) {
                      var mRow = (marks || []).find(function (m) { return m.assessment_id === ass.assessment_id; });
                      return {
                        assessmentId: ass.assessment_id, batchCode: ass.batch_code, testName: ass.test_name, testType: ass.test_type,
                        testDate: toDMY(ass.held_on), totalMarks: ass.max_marks, marksObtained: mRow ? mRow.marks : '',
                        percentage: mRow && ass.max_marks ? Math.round((mRow.marks / ass.max_marks) * 100) : '',
                        // Worked out from the mark, not read off the remarks box — see markResult().
                        result: markResult(mRow, ass.max_marks),
                        remarks: (mRow && mRow.remarks && mRow.remarks !== 'DNA') ? mRow.remarks : ''
                      };
                    });
                    cb(null, { status: 'ok', studentName: studentName, enrollmentNo: enrollNo, mobileLast4: student.mobile_last4 || mobColLast4,
                      photoUrl: student.photo_url || '', batches: batchCards, allBatches: allEnrolledBatches, assessments: studentAssessments });
                  });
                });
              });
            });
           });
          });
        });
      });
    });
  }

  function h_getStudentDiplomas(p, cb) {
    GET('diplomas', 'student_id=eq.' + encodeURIComponent(p.studentId), function(e, rows) {
      if (e) { cb(null, { status: 'error', diplomas: [] }); return; }
      cb(null, { status: 'ok', diplomas: (rows || []).map(function(r) {
        return {
          id: r.id,
          studentId: r.student_id,
          batchCode: r.batch_code,
          studentName: r.student_name,
          course: r.course,
          completionDate: r.completion_date,
          driveLink: r.drive_link,
          releasedBy: r.released_by,
          releasedAt: r.released_at
        };
      }) });
    });
  }


  /* ── Attendance % = sessions attended ÷ sessions HELD ───────────────────────────
     2026-09-10 fix: h_getStudentDiplomaStatus and h_getDiplomaEligibilityAll used to
     divide by the number of attendance_feedback ROWS. A student only gets a row when
     they (or the instructor) mark them present, so present ÷ rows was always 100% —
     every Aug-26 student showed full attendance on the student and counsellor portals.
     h_getStudentPortalData (student home) and h_getInstructorEligibility already used
     the sessions table; this brings the other two in line with them.
     - denominator: non-cancelled sessions with session_date <= today
     - numerator:   distinct held sessions with a Present/Late row whose
                    instructor_override is not 'absent'
     Returns { 'STUDENT|BATCH': { total, present } } (batch codes upper-cased).  */
  /* Integrated (Smart Learning) courses are self-paced: the lectures are recorded
     and the student only comes in for the practical — 5 full days, or 10 half days.
     The nightly cron, however, creates a session every weekday for every active
     batch regardless of course, so a batch running 17 Aug to 7 Oct accumulated 30
     sessions against 5 real practical days. A student who attended every practical
     read as 5/30 = 17% attendance.

     For these courses the denominator is therefore the sessions where attendance was
     actually taken, not every session the cron manufactured. That is self-correcting:
     it fixes the batches already carrying phantom sessions without migrating
     anything, and once the cron stops creating them (see api/cron/create-sessions.js)
     the two definitions converge.

     Deliberately NOT applied to ordinary courses: there a session nobody marked is
     still a day that was held, and dropping it would let an unmarked register quietly
     improve everyone's percentage. Set by Sunil 2026-09-28. */
  var PRACTICAL_ONLY_COURSES = [
    'diamond graduate integrated', 'coloured stone integrated', 'colored stone integrated'
  ];

  function isPracticalOnlyCourse(course) {
    return PRACTICAL_ONLY_COURSES.indexOf(String(course || '').trim().toLowerCase()) !== -1;
  }

  /* batch_code (upper) -> course, for attendanceFromSessions' practical-only rule. */
  function courseByBatchMap(batchMap) {
    var out = {};
    Object.keys(batchMap || {}).forEach(function (k) {
      var b = batchMap[k];
      if (b && b.batch_code) out[String(b.batch_code).toUpperCase()] = b.course || '';
    });
    return out;
  }

  function attendanceFromSessions(sessions, attRows, courseByBatch) {
    var today = new Date(); today.setHours(23, 59, 59, 999);
    var courseMap = courseByBatch || {};

    // Which sessions had a register taken at all — any status, present or absent.
    // A practical is a day students were there to be marked.
    var markedSessions = {};
    (attRows || []).forEach(function(a) {
      if (a && a.session_code) markedSessions[a.session_code] = true;
    });

    var heldByBatch = {}, heldCodes = {};
    (sessions || []).forEach(function(sn) {
      if (!sn || !sn.batch_code || !sn.session_code) return;
      if (sn.is_cancelled === true) return;
      if (String(sn.session_type || '').toLowerCase() === 'cancelled') return;
      if (String(sn.topic || '').indexOf('CANCELLED:') === 0) return;
      if (sn.session_date && new Date(sn.session_date) > today) return;
      var bc = String(sn.batch_code).toUpperCase();
      // On an Integrated batch, a session nobody was ever marked against is one the
      // cron invented on a day the students were at home with the recordings.
      if (isPracticalOnlyCourse(courseMap[bc]) && !markedSessions[sn.session_code]) return;
      if (!heldByBatch[bc]) heldByBatch[bc] = 0;
      if (!heldCodes[sn.session_code]) { heldCodes[sn.session_code] = bc; heldByBatch[bc]++; }
    });
    var presentSess = {};   // 'STUDENT|BATCH' -> { session_code: true }
    (attRows || []).forEach(function(a) {
      if (!a || !a.student_id || !a.batch_code) return;
      if (!(a.attendance === 'Present' || a.attendance === 'Late')) return;
      if (String(a.instructor_override || '').toLowerCase() === 'absent') return;
      if (a.session_code && !heldCodes[a.session_code]) return;   // row for a cancelled / future / deleted session
      var key = a.student_id + '|' + String(a.batch_code).toUpperCase();
      if (!presentSess[key]) presentSess[key] = {};
      presentSess[key][a.session_code || ('row-' + a.id)] = true;
    });
    var out = {};
    Object.keys(presentSess).forEach(function(key) {
      var bc = key.split('|')[1];
      out[key] = { total: heldByBatch[bc] || 0, present: Object.keys(presentSess[key]).length };
    });
    out.__heldByBatch = heldByBatch;
    return out;
  }
  window.attendanceFromSessions = attendanceFromSessions;

  async function h_getStudentDiplomaStatus(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }

    try {
      var studentId = String(p.studentId || p.enrollmentNo || '').trim().toUpperCase();
      if (!studentId) { cb(null, { status: 'ok', rows: [] }); return; }

      // 1. Fetch active enrollments
      var enrollments = await getP('enrollments', 'student_id=eq.' + encodeURIComponent(studentId) + '&status=eq.Active');
      
      // If enrollments is empty, check student table
      if (!enrollments || !enrollments.length) {
        var studentRows = await getP('students', 'student_id=eq.' + encodeURIComponent(studentId));
        if (studentRows && studentRows.length && studentRows[0].batch_code) {
          enrollments = [{
            student_id: studentId,
            batch_code: studentRows[0].batch_code,
            status: 'Active'
          }];
        }
      }

      if (!enrollments || !enrollments.length) { cb(null, { status: 'ok', rows: [] }); return; }

      var batchCodes = enrollments.map(function(e) { return e.batch_code; });

      // 2. Fetch in parallel
      var pBatches = getP('batches', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var pAtt = getP('attendance_feedback', 'student_id=eq.' + encodeURIComponent(studentId) + '&select=id,student_id,batch_code,session_code,attendance,instructor_override');
      var pSess = getP('sessions', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&select=session_code,batch_code,session_date,is_cancelled,topic');
      var pAssess = getP('assessments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var pMarks = getP('assessment_marks', 'student_id=eq.' + encodeURIComponent(studentId));
      var pHod = getP('hod_approvals', 'ref_code=in.(' + batchCodes.map(function(bc) { return encodeURIComponent(bc + '-HOD-' + studentId); }).join(',') + ')');
      var pDips = getP('diplomas', 'student_id=eq.' + encodeURIComponent(studentId));
      var pFees = getP('student_fees', 'student_id=eq.' + encodeURIComponent(studentId) + '&batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');

      var [batches, attRows, sessionRows, assessments, marks, hods, diplomas, fees] = await Promise.all([
        pBatches, pAtt, pSess, pAssess, pMarks, pHod, pDips, pFees
      ]);

      var batchMap = {};
      batches.forEach(function(b) { batchMap[b.batch_code] = b; });

      // Fee-paid gate — same canonical outstanding-balance computation used everywhere else.
      var feeByBatch = {};
      fees.forEach(function(fr) {
        var parsed = parseFeeRow(fr, null, batches);
        var fbc = String(parsed.batch_code || '').toUpperCase();
        feeByBatch[fbc] = parsed;
      });

      var diplomaMap = {};
      diplomas.forEach(function(d) { diplomaMap[d.batch_code] = d; });

      var hodMap = {};
      hods.forEach(function(h) {
        if (!h.ref_code) return;
        var bc = h.ref_code.split('-HOD-')[0];
        hodMap[bc] = h.status;
      });

      // Attendance = attended ÷ sessions HELD (see attendanceFromSessions; 2026-09-10 fix)
      var attFromSess = attendanceFromSessions(sessionRows, attRows, courseByBatchMap(batchMap));
      var attByBatch = {};
      batchCodes.forEach(function(code) {
        var bc = String(code).toUpperCase();
        attByBatch[bc] = attFromSess[studentId + '|' + bc] || { total: (attFromSess.__heldByBatch[bc] || 0), present: 0 };
      });

      // Build a marks lookup: assessment_id → mark row (manual "Marks" tab entries)
      var marksMap = {};
      marks.forEach(function(m) { marksMap[m.assessment_id] = m; });

      var assessmentsByBatch = {};
      assessments.forEach(function(a) {
        var bc = (a.batch_code || '').toUpperCase();
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc].push(a);
      });

      // Merge in auto-graded Online Tests (most Weekly/Final scores live here, not in the manual table)
      var otData = await fetchOnlineTestPseudoData(batchCodes);
      var otMarksForThisStudent = otData.marksByStudent[studentId] || {};
      Object.keys(otData.assessmentsByBatch).forEach(function(bc) {
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc] = assessmentsByBatch[bc].concat(otData.assessmentsByBatch[bc]);
      });
      Object.keys(otMarksForThisStudent).forEach(function(tid) { marksMap[tid] = otMarksForThisStudent[tid]; });

      var rows = enrollments.map(function(e) {
        var bc = e.batch_code.toUpperCase();
        var b = batchMap[e.batch_code] || {};
        var att = attByBatch[bc] || { total: 0, present: 0 };
        var batchAssessments = assessmentsByBatch[bc] || [];

        return buildDiplomaRow({
          studentId: studentId,
          batchCode: e.batch_code,
          course: b.course || '',
          centre: b.centre || '',
          batchAssessments: batchAssessments,
          marksMap: marksMap,
          attInfo: att,
          hodStatus: hodMap[bc] || '',
          dipRec: diplomaMap[e.batch_code],
          feeInfo: feeByBatch[bc] || null
        });
      });

      cb(null, { status: 'ok', rows: rows });
    } catch(err) {
      cb(err, null);
    }
  }

  /* h_getCounsellorRiskAlerts — "the counsellor should know before it's too late" (added
     2026-08-25, per instruction: instructors were forgetting to conduct tests, and even
     when tests happened a failing/low-attendance student could go unnoticed until the
     final exam). Scoped to ONE counsellor's own world: batches where they are the
     assigned batch counsellor (batches.counselor) PLUS any centre they've been made
     responsible for via Settings → Centre Responsibility (centre_responsibilities table,
     added earlier this project for exactly this "who owns this centre" question) — so
     both a batch's own counsellor and a centre's overseeing counsellor get the same
     visibility. For each student in those batches, reuses buildDiplomaRow() (the SAME
     combined-score/attendance math the Diploma Eligibility screen already uses, so a
     student flagged "at risk" here and a student blocked from diploma release later are
     using one consistent definition of "failing" — no second, drifting threshold).
     Two independent triggers, either one is enough to flag a student:
       - attendance.pct < 75 (once at least one attendance record exists)
       - weeklyAvg.value < 60 — deliberately the WEEKLY average, not the blended
         combinedScore (which needs a Final Exam mark to exist at all). Waiting for
         combinedScore would mean nobody hears about a struggling student until after
         their final — by then it's too late to help. weeklyAvg is available the moment
         a couple of weekly/practical tests are marked, which is the actual "catch it
         early" point.
     Fee status and HOD-approval are intentionally NOT fetched here — this endpoint only
     answers "is this student on track," not "are they diploma-eligible," so the heavier
     fee/HOD lookups h_getStudentDiplomaStatus needs are skipped to keep this fast. */
  async function h_getCounsellorRiskAlerts(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    try {
      var name = String((p && p.counsellorName) || '').trim();
      if (!name) { cb(null, { status: 'ok', alerts: [] }); return; }

      // 1. Which centres has this person been made responsible for (Settings → Centre
      //    Responsibility)? A centre can be unassigned at any time, so this may be empty —
      //    that's fine, their own batches (step 2) still work independently.
      var respRows = await getP('centre_responsibilities', 'user_name=eq.' + encodeURIComponent(name) + '&select=centre');
      var myCentres = respRows.map(function(r) { return r.centre; }).filter(Boolean);

      // 2. Batches they personally own, plus batches in any centre they're responsible
      //    for. is_active=eq.true keeps this to live batches only — a finished batch's
      //    students aren't "at risk" of anything anymore.
      var pOwn = getP('batches', 'counselor=eq.' + encodeURIComponent(name) + '&is_active=eq.true&select=batch_code,centre,course,instructor,counselor');
      var pCentre = myCentres.length
        ? getP('batches', 'centre=in.(' + myCentres.map(encodeURIComponent).join(',') + ')&is_active=eq.true&select=batch_code,centre,course,instructor,counselor')
        : Promise.resolve([]);
      var [ownBatches, centreBatches] = await Promise.all([pOwn, pCentre]);

      var batchMap = {};
      ownBatches.concat(centreBatches).forEach(function(b) { batchMap[b.batch_code] = b; });
      var batchCodes = Object.keys(batchMap);
      if (!batchCodes.length) { cb(null, { status: 'ok', alerts: [] }); return; }

      // 3. Resolve (student, batch) pairs the same way the rest of the app does: a
      //    student can be tied to a batch either directly (students.batch_code) or via an
      //    Active enrollment row — check both so nobody is missed.
      var pDirect = getP('students', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&select=student_id,name,batch_code');
      var pEnroll = getP('enrollments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&status=eq.Active&select=student_id,batch_code');
      var [directStudents, enrollRows] = await Promise.all([pDirect, pEnroll]);

      var pairs = [];
      var seenPair = {};
      directStudents.forEach(function(s) {
        var key = s.student_id + '|' + s.batch_code;
        if (seenPair[key]) return;
        seenPair[key] = true;
        pairs.push({ studentId: s.student_id, studentName: s.name, batchCode: s.batch_code });
      });
      var enrollIds = enrollRows.map(function(e) { return e.student_id; })
        .filter(function(v, i, a) { return a.indexOf(v) === i; });
      var enrollNameMap = {};
      if (enrollIds.length) {
        var enrollStudentRows = await getP('students', 'student_id=in.(' + enrollIds.map(encodeURIComponent).join(',') + ')&select=student_id,name');
        enrollStudentRows.forEach(function(s) { enrollNameMap[s.student_id] = s.name; });
      }
      enrollRows.forEach(function(e) {
        var key = e.student_id + '|' + e.batch_code;
        if (seenPair[key]) return;
        seenPair[key] = true;
        pairs.push({ studentId: e.student_id, studentName: enrollNameMap[e.student_id] || e.student_id, batchCode: e.batch_code });
      });
      if (!pairs.length) { cb(null, { status: 'ok', alerts: [] }); return; }

      var allStudentIds = pairs.map(function(pr) { return pr.studentId; })
        .filter(function(v, i, a) { return a.indexOf(v) === i; });

      // 4. Attendance, manually-entered assessments/marks, and auto-graded online tests —
      //    the same three sources buildDiplomaRow() is fed elsewhere.
      var pAtt = getP('attendance_feedback', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&select=student_id,batch_code,attendance');
      var pAssess = getP('assessments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var pMarks = getP('assessment_marks', 'student_id=in.(' + allStudentIds.map(encodeURIComponent).join(',') + ')');
      var [attRows, assessments, marks] = await Promise.all([pAtt, pAssess, pMarks]);

      var attByPair = {};
      attRows.forEach(function(a) {
        if (!a.batch_code) return;
        var key = a.student_id + '|' + a.batch_code.toUpperCase();
        if (!attByPair[key]) attByPair[key] = { total: 0, present: 0 };
        attByPair[key].total++;
        if (a.attendance === 'Present' || a.attendance === 'Late') attByPair[key].present++;
      });

      var assessmentsByBatch = {};
      assessments.forEach(function(a) {
        var bc = (a.batch_code || '').toUpperCase();
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc].push(a);
      });

      // marksMap needs to be PER STUDENT (assessment_id -> mark row), since the same
      // assessment_id can carry a different mark row per student.
      var marksByStudent = {};
      marks.forEach(function(m) {
        if (!marksByStudent[m.student_id]) marksByStudent[m.student_id] = {};
        marksByStudent[m.student_id][m.assessment_id] = m;
      });

      // Merge in auto-graded Online Tests — most Weekly/Final scores actually live here,
      // not in the manual assessment_marks table (see fetchOnlineTestPseudoData's own
      // comment, and h_getStudentDiplomaStatus above which does the same merge).
      var otData = await fetchOnlineTestPseudoData(batchCodes);
      Object.keys(otData.assessmentsByBatch).forEach(function(bc) {
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc] = assessmentsByBatch[bc].concat(otData.assessmentsByBatch[bc]);
      });
      Object.keys(otData.marksByStudent).forEach(function(sid) {
        if (!marksByStudent[sid]) marksByStudent[sid] = {};
        var otMarks = otData.marksByStudent[sid];
        Object.keys(otMarks).forEach(function(tid) { marksByStudent[sid][tid] = otMarks[tid]; });
      });

      // 5. Score every pair and keep only the ones actually at risk.
      var alerts = [];
      pairs.forEach(function(pr) {
        var b = batchMap[pr.batchCode] || {};
        var bc = pr.batchCode.toUpperCase();
        var att = attByPair[pr.studentId + '|' + bc] || { total: 0, present: 0 };
        var row = buildDiplomaRow({
          studentId: pr.studentId, studentName: pr.studentName, batchCode: pr.batchCode,
          course: b.course || '', centre: b.centre || '',
          batchAssessments: assessmentsByBatch[bc] || [],
          marksMap: marksByStudent[pr.studentId] || {},
          attInfo: att
        });
        var reasons = [];
        if (row.attendance.total > 0 && row.attendance.pct !== null && row.attendance.pct < 75) reasons.push('attendance');
        if (row.weeklyAvg.value !== null && row.weeklyAvg.value < 60) reasons.push('academic');
        if (!reasons.length) return;
        alerts.push({
          studentId: pr.studentId, studentName: pr.studentName, batchCode: pr.batchCode,
          centre: b.centre || '', course: b.course || '', instructor: b.instructor || '',
          reasons: reasons,
          attendancePct: row.attendance.pct, attendanceTotal: row.attendance.total,
          weeklyAvgPct: row.weeklyAvg.value, finalPct: row.finalExam.value
        });
      });

      alerts.sort(function(a, b) { return (a.centre + a.batchCode).localeCompare(b.centre + b.batchCode); });
      cb(null, { status: 'ok', alerts: alerts });
    } catch (err) {
      cb(err, null);
    }
  }

  /* h_getOverdueTests — "instructors were forgetting to conduct tests" (added 2026-08-25).
     There is no explicit test-schedule/syllabus table anywhere in this schema (confirmed
     before writing this — assessments are just created ad hoc, whenever an instructor
     gets around to it), so "overdue" can't be a lookup against a plan; it's a heuristic
     built from what IS on record: a batch's start_date/end_date, and how many of each
     test type have actually been entered so far, versus how many SHOULD exist by now if
     the mandatory weekly tests were paced evenly across the batch's duration. This is
     deliberately conservative (elapsed time is clamped to the batch's own total duration,
     so a batch that runs long doesn't rack up an ever-growing "missing" count) — the goal
     is to catch the "it's been weeks and nothing's been entered" case, not to nag over
     exact scheduling.
     Three independent checks per active batch:
       - Weekly: mandatoryCount (1 or 2 for short courses, else 3 — weeklyTestsRequired, same rule buildDiplomaRow uses)
         paced proportionally across the batch's duration; flagged if fewer weekly-type
         tests exist than that pacing implies by today.
       - Practical: flagged once the batch is at/past its halfway point and zero
         Practical-type tests have been recorded (practical has no fixed count elsewhere
         in this app, so "at least one, by the halfway mark" is the bar).
       - Final: flagged once the batch is within 7 days of its end_date (or already past
         it) and zero Final/Portfolio-type test has been recorded — this is the most
         important one to catch, since a missed Final blocks diploma eligibility outright.
     Test counts merge two sources: the manual 'assessments' table AND the 'online_tests'
     table (any non-Draft status) — most Weekly/Final tests are actually created via the
     Online Tests tab, not the Marks tab, so counting 'assessments' alone was flagging
     batches as "not conducted" even when a test had genuinely been run online (fixed
     2026-08-26).
     Only ever considers ONGOING batches — start_date <= today <= end_date. A batch that
     hasn't started has nothing to be overdue on yet, and one that already ended is done;
     the old version kept nagging about finished batches indefinitely (fixed 2026-08-26).
     Only returns batches where this instructor is the assigned instructor (batches.
     instructor) — co-instructor coverage isn't included yet, a known scope limit. */
  async function h_getOverdueTests(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    try {
      var name = String((p && p.instructor) || '').trim();
      if (!name) { cb(null, { status: 'ok', overdue: [] }); return; }

      var batches = await getP('batches', 'instructor=eq.' + encodeURIComponent(name) + '&is_active=eq.true&select=batch_code,centre,course,start_date,end_date');
      if (!batches.length) { cb(null, { status: 'ok', overdue: [] }); return; }

      var batchCodes = batches.map(function(b) { return b.batch_code; });
      var assessments = await getP('assessments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&select=batch_code,test_type');

      var countsByBatch = {};
      assessments.forEach(function(a) {
        var bc = (a.batch_code || '').toUpperCase();
        if (!countsByBatch[bc]) countsByBatch[bc] = { weekly: 0, practical: 0, final: 0 };
        var t = String(a.test_type || '').toLowerCase();
        if (t.indexOf('practical') !== -1) countsByBatch[bc].practical++;
        else if (t.indexOf('final') !== -1 || t.indexOf('portfolio') !== -1) countsByBatch[bc].final++;
        else if (t === 'weekly' || t === 'mcq' || t === 'theory' || t === 're-test' || t.indexOf('weekly') !== -1) countsByBatch[bc].weekly++;
      });

      // Merge in Online Tests (online_tests table) — most weekly/final tests are actually
      // created here via the Online Tests tab, not in the manual 'assessments' table (see
      // fetchOnlineTestPseudoData's own comment elsewhere in this file). Missing this merge
      // was making the heuristic below flag a batch as "not conducted" even when the
      // instructor had already created and run an online test for that slot — e.g.
      // MUM-COL-JUL26-A had a Live "Weekly" online test with zero rows in 'assessments'.
      // Draft tests (never published to students) don't count as conducted; Active/Live/
      // Closed all do. Mock/Practice test types are deliberately excluded, same as
      // buildDiplomaRow's online-test bridge treats them as non-mandatory extras rather
      // than a real Weekly/Final slot.
      var wantedUpper = batchCodes.map(function(b) { return String(b).toUpperCase(); });
      var onlineTests = await getP('online_tests', 'status=neq.Draft&select=batch_codes,batch_code,test_type');
      onlineTests.forEach(function(ot) {
        var raw = ot.batch_codes || ot.batch_code || '';
        var codes = String(raw).split(',').map(function(s) { return s.trim().toUpperCase(); }).filter(Boolean);
        var t = String(ot.test_type || '').toLowerCase();
        codes.forEach(function(bc) {
          if (wantedUpper.indexOf(bc) === -1) return;
          if (!countsByBatch[bc]) countsByBatch[bc] = { weekly: 0, practical: 0, final: 0 };
          if (t.indexOf('final') !== -1 || t.indexOf('portfolio') !== -1) countsByBatch[bc].final++;
          else if (t === 'weekly') countsByBatch[bc].weekly++;
          // 'mock' / 'practice' intentionally not counted toward any mandatory slot.
        });
      });

      var today = new Date();
      var MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;
      var MS_PER_DAY = 24 * 60 * 60 * 1000;
      var overdue = [];

      batches.forEach(function(b) {
        if (!b.start_date || !b.end_date) return; // can't pace without both dates
        var bc = b.batch_code.toUpperCase();
        var counts = countsByBatch[bc] || { weekly: 0, practical: 0, final: 0 };
        var start = new Date(b.start_date);
        var end = new Date(b.end_date);
        var totalWeeks = (end - start) / MS_PER_WEEK;
        if (!(totalWeeks > 0)) return; // malformed date range, skip rather than guess

        // Only ongoing batches — a batch that hasn't started yet has nothing to be "overdue"
        // on, and a batch that already ended is done; nagging about it forever (which is what
        // happened before this check existed — see e.g. a batch that ended 47 days ago still
        // showing "3 weekly tests not yet entered") isn't actionable for the instructor.
        if (batchNotStarted(b.start_date) || batchHasEnded(b.end_date)) return;

        var elapsedWeeks = Math.max(0, Math.min(totalWeeks, (today - start) / MS_PER_WEEK));
        // Same rule as buildDiplomaRow — shared so the nudge can never ask for a
        // different number of tests than eligibility actually requires.
        var mandatoryCount = weeklyTestsRequired(b.course, b.batch_code);

        var expectedWeeklyByNow = Math.floor(mandatoryCount * elapsedWeeks / totalWeeks);
        var missingWeekly = Math.max(0, expectedWeeklyByNow - counts.weekly);

        var practicalDue = elapsedWeeks >= totalWeeks / 2 && counts.practical === 0;

        var daysToEnd = Math.round((end - today) / MS_PER_DAY);
        var finalDue = daysToEnd <= 7 && counts.final === 0;

        if (!missingWeekly && !practicalDue && !finalDue) return;
        overdue.push({
          batchCode: b.batch_code, centre: b.centre || '', course: b.course || '',
          missingWeekly: missingWeekly, practicalDue: practicalDue, finalDue: finalDue,
          daysToEnd: daysToEnd
        });
      });

      overdue.sort(function(a, b) { return a.daysToEnd - b.daysToEnd; });
      cb(null, { status: 'ok', overdue: overdue });
    } catch (err) {
      cb(err, null);
    }
  }

  function h_updateStudentPhoto(p, cb) {
    var studentId = String(p.studentId || p.enrollmentNo || '').trim().toUpperCase();
    var url = String(p.photoUrl || '').trim();
    PATCH('students', 'student_id=eq.' + encodeURIComponent(studentId), { photo_url: url }, function(e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', photoUrl: url });
    });
  }

  /* ══ DPDP Act consent (student_consents table) ══
     h_getConsentStatus / h_recordConsent back the student portal's consent gate
     (student.html). Append-only log, not a single overwritable flag — see
     student_consents_migration.sql for the full reasoning. "Current status" for a student
     is simply their single most-recent row: if it's a 'granted' row whose consent_version
     matches what the client is currently asking about, they're consented; anything else
     (no rows at all, most recent row is 'withdrawn', or the version doesn't match because
     the notice text changed since they last consented) means the gate should show again.
     The client owns what "the current version" is (a constant in student.html) — this
     backend doesn't hardcode or validate version strings, it just stores/compares whatever
     it's given, so updating the notice text is a client-only change. */
  function h_getConsentStatus(p, cb) {
    var studentId = String(p && p.studentId || '').trim();
    var version = String(p && p.version || '').trim();
    if (!studentId || !version) { cb(null, { status: 'error', reason: 'missing_student_id_or_version' }); return; }
    GET('student_consents', 'student_id=eq.' + encodeURIComponent(studentId) + '&select=consent_version,action,created_at&order=created_at.desc&limit=1', function (e, rows) {
      // If the migration hasn't been run yet, treat that as "not consented" rather than
      // erroring the whole portal shut — the gate will just keep showing until the table
      // exists, same graceful-degradation convention as referral_nudge_actions.
      if (e || !rows || !rows.length) { cb(null, { status: 'ok', consented: false }); return; }
      var latest = rows[0];
      var consented = latest.action === 'granted' && latest.consent_version === version;
      cb(null, { status: 'ok', consented: consented, latestVersion: latest.consent_version, latestAction: latest.action, latestAt: latest.created_at });
    });
  }

  function h_recordConsent(p, cb) {
    var studentId = String(p && p.studentId || '').trim();
    var version = String(p && p.version || '').trim();
    var action = (p && p.consentAction === 'withdrawn') ? 'withdrawn' : 'granted';
    if (!studentId || !version) { cb(null, { status: 'error', reason: 'missing_student_id_or_version' }); return; }
    // Plain insert, NOT the shared POST() helper — POST() always sends
    // Prefer: resolution=merge-duplicates, which turns this into an upsert
    // (INSERT ... ON CONFLICT DO UPDATE). student_consents is deliberately
    // append-only with no UPDATE policy (see migration comments), so Postgres
    // rejects the UPDATE half of that upsert and the whole request 401s —
    // even though every consent row here is a brand-new row, never a conflict.
    xhr('POST', 'student_consents', '', { student_id: studentId, consent_version: version, action: action }, 'return=representation', function (e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  function h_submitFeedback(p, cb) {
    var fbText = JSON.stringify({
      studentName: p.studentName || '',
      instructor: p.instructor || '',           // whoever effectively taught this session (main, or cover if active)
      q2_clarity: Number(p.q2 || p.q2_clarity || 0),
      q3: p.q3 || '',
      q4: p.q4 || '',
      q5: p.q5 || '',
      q6: p.q6 || p.q6_suggestion || '',
      // Phase 3 questions — Presentation & delivery, Punctuality, Regular testing.
      // Optional at the payload level so old form versions / other callers keep working.
      q7_presentation: p.q7 ? Number(p.q7) : 0,
      q8_punctuality: p.q8 ? Number(p.q8) : 0,
      q9_regular_tests: p.q9 ? Number(p.q9) : 0,
      anonymous: (p.anonymous === 'true' || p.anonymous === 'Y') ? 'Y' : 'N',
      // Present only when this batch has an active cover instructor — separate feedback
      // about the regular instructor, distinct from the primary rating (which is about
      // whoever is effectively teaching, i.e. the cover instructor in that case).
      mainInstructor: p.mainInstructor || '',
      coInstructorRating: p.coInstructorRating ? Number(p.coInstructorRating) : null,
      coInstructorComment: p.coInstructorComment || ''
    });
    POST('attendance_feedback', 'on_conflict=session_code,student_id', {
      session_code: p.sessionCode,
      student_id: String(p.enrollmentNo || p.studentId || '').trim().toUpperCase(),
      batch_code: p.batchCode,
      attendance: p.status || 'Present',
      feedback_score: Number(p.q1 || p.q1_rating || 5),
      feedback_text: fbText,
      marked_at: nowISO()
    }, function(e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* 2026-10-06: this used to ask for student_fees?student_id=eq.<id> with the anon key
     and nothing else, so changing the id returned any other student's fee record. It now
     goes through student_fee_rows(), which requires the last four digits of the mobile
     on file as well — the same pair the student portal already signs in with — and
     returns rows for that one student. parseFeeRow below is untouched, so nobody's
     displayed balance changes. Staff callers pass the student's mobile from the record
     they are already looking at. */
  function h_getStudentFeeStatus(p, cb) {
    GET('batches', 'select=batch_code,course', function(eBatches, batches) {
      RPCRows('student_fee_rows',
        { p_student_id: p.studentId, p_mobile_last4: p.mobileLast4 || '' }, function(e, rows) {
        if (e || !rows || !rows.length) { cb(null, { status: 'ok', found: false, summaries: [] }); return; }
        var summaries = (rows || []).map(function(r) {
          var mapped = parseFeeRow(r, null, batches || []);
          var insts = [
            { amt: mapped.inst1_amount, due: mapped.inst1_due, paid: mapped.inst1_paid },
            { amt: mapped.inst2_amount, due: mapped.inst2_due, paid: mapped.inst2_paid },
            { amt: mapped.inst3_amount, due: mapped.inst3_due, paid: mapped.inst3_paid }
          ];
          var nd = null, na = 0;
          for (var xi = 0; xi < mapped.n_installments; xi++) {
            if (insts[xi].paid !== 'Y' && insts[xi].due) {
              nd = toDMY(insts[xi].due);
              na = insts[xi].amt;
              break;
            }
          }
          return {
            course: mapped.course,
            batchCode: mapped.batch_code,
            netPayable: mapped.net_payable,
            collected: mapped.collected,
            outstanding: mapped.outstanding,
            feeStatus: mapped.fee_status,
            nextDueDate: nd,
            nextDueAmt: na
          };
        });
        cb(null, { status: 'ok', found: summaries.length > 0, summaries: summaries });
      });
    });
  }

  function h_getStudentActiveTest(p, cb) {
    var sid = p.studentId;
    var batch = (p.batchCode || '').trim().toUpperCase();
    // Fetch ALL Live/Active/Scheduled tests, then filter by whether student's batch appears in batch_codes
    // (batch_codes is a comma-separated text field that may contain multiple batches)
    GET('online_tests', 'status=in.(Live,Active,Scheduled)', function(e, allTests) {
      if (e) { cb(null, { status: 'ok', activeTest: null, activeTests: [] }); return; }
      // Filter: test must list this student's batch in batch_codes OR batch_code AND student must be in target list if specified
      var tests = (allTests || []).filter(function(t) {
        var codes = (t.batch_codes || t.batch_code || '').toUpperCase().split(',').map(function(s){ return s.trim(); });
        if (codes.indexOf(batch) === -1) return false;

        // Check target students
        var target = String(t.target_students || 'ALL').trim();
        if (target !== 'ALL' && target !== '') {
          var allowed = target.replace(/[\[\]"']/g,'').split(',').map(function(x){ return x.trim().toUpperCase(); });
          if (allowed.indexOf(sid.toUpperCase()) === -1) return false;
        }
        return true;
      });
      if (!tests.length) { cb(null, { status: 'ok', activeTest: null, activeTests: [] }); return; }
      GET('test_responses', 'student_id=eq.' + encodeURIComponent(sid), function(e2, responses) {
        var activeTestsList = tests.map(function(t) {
          var sub = (responses || []).find(function(r) { return r.test_id === t.test_id; });
          return { testId: t.test_id, batchCode: t.batch_code, title: t.title, durationMins: t.duration_mins,
            status: t.status, startsAt: t.starts_at, endsAt: t.ends_at, alreadySubmitted: !!sub, score: sub ? sub.score : null,
            testType: t.test_type, instructions: t.instructions, expiryAt: t.expiry_at };
        });
        // Assignments and Portfolio Uploads have their own dedicated tabs/UI (see renderStudentAssignments/
        // renderStudentPortfolio in student.html, which consume activeTests) and must not trigger the
        // generic MCQ-test countdown/banner driven by the singular activeTest below (see student.html's
        // own testType exclusion at ~line 6923, mirrored here for consistency).
        var activeTest = activeTestsList.find(function(t) {
          return !t.alreadySubmitted && t.testType !== 'Assignment' && t.testType !== 'Portfolio Upload';
        }) || null;
        cb(null, { status: 'ok', activeTest: activeTest, activeTests: activeTestsList });
      });
    });
  }

  function h_getTestQuestions(p, cb) {
    var tid = p.testId;
    var sid = p.studentId;
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function(e, tests) {
      if (e || !tests || !tests.length) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      var test = tests[0];
      if (test.status !== 'Live' && test.status !== 'Active') { cb(null, { status: 'error', reason: 'test_not_active' }); return; }
      GET('test_questions', 'test_id=eq.' + encodeURIComponent(tid), function(e2, tqs) {
        var qids = (tqs || []).map(function(tq) { return tq.question_id; });
        if (!qids.length) { cb(null, { status: 'ok', questions: [] }); return; }
        GET('question_bank', 'id=in.(' + qids.join(',') + ')', function(e3, qb) {
          var questions = (qb || []).map(function(q) {
            return { qId: q.id, question: q.question, type: q.q_type || 'MCQ', marks: q.max_marks || 1,
              opt1: q.option_a, opt2: q.option_b, opt3: q.option_c, opt4: q.option_d };
          });
          GET('test_starts', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid), function(e4, starts) {
            // 2026-10-30: reloading after the time ran out used to hand out a fresh full timer.
            // Now: a start with no submission whose time is used up is reported as expired, so
            // the student page submits what it has instead of restarting the clock. A start that
            // already has a submission is a retake (allow_retake / instructor reset): new clock.
            GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid) + '&select=student_id', function(e5, prior) {
              var durationSec = (test.duration_mins || 30) * 60;
              var remainingSec = durationSec, expired = false;
              var hasPrior = !!(prior && prior.length);
              if (starts && starts.length && !hasPrior) {
                var elapsed = Math.floor((Date.now() - new Date(starts[0].started_at).getTime()) / 1000);
                remainingSec = Math.max(0, durationSec - elapsed);
                expired = remainingSec <= 0;
              } else {
                POST('test_starts', 'on_conflict=test_id,student_id', { test_id: tid, student_id: sid, started_at: nowISO() }, function() {});
              }
              cb(null, { status: 'ok', questions: questions, remainingSec: remainingSec, expired: expired, durationSec: durationSec });
            });
          });
        });
      });
    });
  }

  function h_logTestWarning(p, cb) {
    POST('test_warnings', null, { test_id: p.testId, student_id: p.studentId, warning_type: p.warningType || 'tab-switch', count: 1, logged_at: nowISO() }, function(e) {
      cb(null, { status: e ? 'error' : 'ok' });
    });
  }

  function h_submitTestResponse(p, cb) {
    var answers = typeof p.answers === 'string' ? JSON.parse(p.answers || '{}') : (p.answers || {});
    var tid = p.testId;

    // Auto-score by fetching test questions + correct answers from question_bank
    GET('test_questions', 'test_id=eq.' + encodeURIComponent(tid), function(e1, tqs) {
      if (e1 || !tqs || !tqs.length) {
        // No questions found — save with score 0
        POST('test_responses', 'on_conflict=test_id,student_id', {
          test_id: tid, student_id: p.studentId, batch_code: p.batchCode || '',
          answers: answers, score: 0, submit_type: p.submitType || 'manual', submitted_at: nowISO()
        }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
        return;
      }
      var qids = tqs.map(function(tq) { return tq.question_id; });
      GET('question_bank', 'id=in.(' + qids.map(encodeURIComponent).join(',') + ')', function(e2, qrows) {
        var qMap = {};
        (qrows || []).forEach(function(q) { qMap[String(q.id)] = q; });

        var autoScore = 0;
        var totalMarks = 0;
        var optLetters = ['A','B','C','D'];
        tqs.forEach(function(tq) {
          var q = qMap[String(tq.question_id)];
          if (!q) return;
          var maxMark = parseFloat(q.max_marks || 1);
          totalMarks += maxMark;
          if (q.q_type && q.q_type !== 'MCQ') return; // skip non-MCQ auto-scoring
          var ca = String(q.correct_ans || '').trim();
          var studentAns = String(answers[String(tq.question_id)] || '').trim();
          if (!studentAns || !ca) return;
          // correct_ans may be "A"/"B"/"C"/"D", "1"/"2"/"3"/"4", or option text
          var isCorrect = mcqIsCorrect(q, studentAns);
          if (isCorrect) autoScore += maxMark;
        });

        var percentage = totalMarks > 0 ? Math.round((autoScore / totalMarks) * 100) : 0;

        // Also fetch test to get passing_score
        GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function(e3, tests) {
          var passingScore = (tests && tests[0] && tests[0].passing_score) || 60;
          var result = percentage >= passingScore ? 'Pass' : 'Fail';

          POST('test_responses', 'on_conflict=test_id,student_id', {
            test_id: tid, student_id: p.studentId, batch_code: p.batchCode || '',
            answers: answers,
            score: autoScore,
            total_marks: totalMarks,
            percentage: percentage,
            result: result,
            submit_type: p.submitType || 'manual',
            submitted_at: nowISO()
          }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', score: autoScore, totalMarks: totalMarks, percentage: percentage, result: result }); });
        });
      });
    });
  }

  /* ── Portfolio submission + grading ──────────────────────────────
     Previously these three actions (otSubmitPortfolio, otGetPortfolioSubmissions,
     gradeManualQuestion) were absent from this dispatcher and silently fell through
     to the old Google Apps Script backend, which the rest of the app no longer uses —
     meaning portfolio submission/grading was effectively broken. These write into the
     same test_responses table as regular online tests, so a graded portfolio's score
     is automatically picked up by fetchOnlineTestPseudoData() / buildDiplomaRow()
     with no further wiring needed. */
  function h_otSubmitPortfolio(p, cb) {
    var tid = p.testId, sid = p.studentId;
    if (!tid || !sid) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function(e1, tests) {
      var test = tests && tests[0];
      if (!test || test.status !== 'Live') { cb(null, { status: 'error', reason: 'test_not_active' }); return; }
      if (test.expiry_at && new Date(test.expiry_at) < new Date()) { cb(null, { status: 'error', reason: 'test_not_active' }); return; }
      GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid), function(e2, existing) {
        if (existing && existing.length) { cb(null, { status: 'error', reason: 'already_submitted' }); return; }
        POST('test_responses', 'on_conflict=test_id,student_id', {
          test_id: tid, student_id: sid, batch_code: p.batchCode || '',
          answers: { fileUrl: p.fileUrl || '', notes: p.notes || '', studentName: p.studentName || '' },
          score: null, result: 'Pending', submit_type: 'portfolio', submitted_at: nowISO()
        }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
      });
    });
  }

  function h_otGetPortfolioSubmissions(p, cb) {
    var tid = p.testId;
    if (!tid) { cb(null, { status: 'ok', submissions: [] }); return; }
    GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&order=submitted_at.desc', function(e, rows) {
      if (e) { cb(null, { status: 'error', submissions: [] }); return; }
      var responses = rows || [];
      var ids = responses.map(function(r) { return r.student_id; }).filter(Boolean);
      if (!ids.length) { cb(null, { status: 'ok', submissions: [] }); return; }
      GET('students', 'student_id=in.(' + ids.map(encodeURIComponent).join(',') + ')&select=student_id,name', function(e2, srows) {
        var nameMap = {};
        (srows || []).forEach(function(s) { nameMap[s.student_id] = s.name; });
        var submissions = responses.map(function(r) {
          var ans = r.answers || {};
          return {
            responseId: r.id, studentId: r.student_id,
            studentName: nameMap[r.student_id] || ans.studentName || r.student_id,
            submittedAt: r.submitted_at, fileUrl: ans.fileUrl || '', notes: ans.notes || '',
            score: r.score, result: r.result || 'Pending'
          };
        });
        cb(null, { status: 'ok', submissions: submissions });
      });
    });
  }

  function h_gradeManualQuestion(p, cb) {
    var tid = p.testId, sid = p.studentId;
    var score = parseFloat(p.instructorScore);
    var maxMarks = parseFloat(p.maxMarks || 100) || 100;
    if (!tid || !sid || isNaN(score)) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    var pct = Math.round(100 * score / maxMarks);
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function(e1, tests) {
      var passingScore = (tests && tests[0] && tests[0].passing_score) || 60;
      var result = pct >= passingScore ? 'Pass' : 'Fail';
      PATCH('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid), {
        score: score, total_marks: maxMarks, percentage: pct, result: result
      }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
    });
  }

  function h_getStudentResults(p, cb) {
    var sid = String(p.studentId || '').trim();
    var bc  = String(p.batchCode  || '').trim();
    if (!sid) { cb(null, { status: 'error', reason: 'missing_studentId' }); return; }

    // 1. Fetch all released tests that include this batch
    GET('online_tests', 'results_released=eq.Yes', function(e1, tests) {
      if (e1) { cb(null, { status: 'error', reason: 'fetch_tests_failed' }); return; }
      tests = (tests || []).filter(function(t) {
        if (!bc) return true;
        var codes = String(t.batch_codes || t.batch_code || '').split(',').map(function(s){ return s.trim().toUpperCase(); });
        return codes.indexOf(bc.toUpperCase()) !== -1;
      });
      var testMap = {};
      tests.forEach(function(t) { testMap[t.test_id] = t; });
      var releasedIds = Object.keys(testMap);
      if (!releasedIds.length) {
        cb(null, { status: 'ok', weeklyResults: [], finalResults: [], weeklyAverage: null, specialBadges: [], cumulativeHonour: null });
        return;
      }

      // 2. Fetch student's responses for those tests
      GET('test_responses',
        'student_id=eq.' + encodeURIComponent(sid) +
        '&test_id=in.(' + releasedIds.map(encodeURIComponent).join(',') + ')',
        function(e2, responses) {
          if (e2) { cb(null, { status: 'error', reason: 'fetch_responses_failed' }); return; }
          responses = responses || [];

          var OT_PASS_PERCENT = 60;

          // Check if any tests need full breakdown (results_mode === 'full')
          var fullModeIds = releasedIds.filter(function(tid) {
            return (testMap[tid].results_mode || 'summary') === 'full';
          });

          function buildResults(qMap, tqMap) {
            var results = responses.map(function(r) {
              var t = testMap[r.test_id];
              if (!t) return null;
              // Derive percentage from stored score/total_marks when percentage column is null (legacy rows)
              var pct = r.percentage != null ? parseFloat(r.percentage)
                      : (r.score != null && r.total_marks != null && parseFloat(r.total_marks) > 0)
                        ? Math.round((parseFloat(r.score) / parseFloat(r.total_marks)) * 100)
                        : null;
              var ps  = parseFloat(t.passing_score) || OT_PASS_PERCENT;
              var mode = t.results_mode || 'summary';

              // Build question breakdown for 'full' mode tests
              var breakdown = [];
              if (mode === 'full' && tqMap[r.test_id] && r.answers) {
                var answers = typeof r.answers === 'string' ? JSON.parse(r.answers) : (r.answers || {});
                var tqs = tqMap[r.test_id] || [];
                tqs.forEach(function(tq, i) {
                  var q = qMap[String(tq.question_id)] || {};
                  var qType = q.q_type || 'MCQ';
                  var maxMarks = parseFloat(q.max_marks || 1);
                  var correctAns = String(q.correct_ans || '').trim();
                  var raw = String(answers[String(tq.question_id)] !== undefined ? answers[String(tq.question_id)] : '');
                  // Map option index to letter text
                  function optText(val) {
                    if (!val) return '';
                    var idx = parseInt(val, 10) - 1;
                    var opts = [q.option_a, q.option_b, q.option_c, q.option_d];
                    return (idx >= 0 && opts[idx]) ? String(opts[idx]) : val;
                  }
                  var item = {
                    qNo: i + 1, qId: String(tq.question_id), type: qType,
                    question: q.question || '', marks: maxMarks,
                    studentAnswer: optText(raw), rawStudentAnswer: raw,
                    correctAnswer: mcqOptionText(q, correctAns), isCorrect: null,
                    score: '', maxMarks: maxMarks
                  };
                  if (qType === 'Theory' || qType === 'FileUpload') {
                    item.graded = false; item.feedback = '';
                  } else if (!raw) {
                    item.isCorrect = false; item.score = 0;
                  } else {
                    item.isCorrect = mcqIsCorrect(q, raw);
                    item.score = item.isCorrect ? maxMarks : 0;
                  }
                  breakdown.push(item);
                });
              }

              return {
                testId:            r.test_id,
                testLabel:         t.title || r.test_id,
                testType:          t.test_type || 'Weekly',
                submittedAt:       r.submitted_at,
                submitType:        r.submit_type || 'manual',
                totalScore:        r.score,
                totalMarks:        r.total_marks,
                percentage:        pct,
                result:            r.result || (pct != null ? (pct >= ps ? 'Pass' : 'Fail') : 'Pending'),
                resultsMode:       mode,
                attemptNo:         r.attempt_no || 1,
                allowRetake:       t.allow_retake || 'No',
                passingScore:      ps,
                badge:             null,
                classRank:         null,
                feedback:          '',
                questionBreakdown: breakdown
              };
            }).filter(Boolean);

            var weekly  = results.filter(function(r){ return r.testType === 'Weekly'; });
            var final_  = results.filter(function(r){ return r.testType === 'Final'; });
            var weeklyAvg = null;
            if (weekly.length > 0) {
              var wScores = weekly.map(function(r){ return r.percentage || 0; }).sort(function(a,b){ return b-a; });
              var top3 = wScores.slice(0, 3);
              weeklyAvg = Math.round(top3.reduce(function(s,v){ return s+v; }, 0) / top3.length);
            }
            cb(null, { status: 'ok', weeklyResults: weekly, finalResults: final_,
              weeklyAverage: weeklyAvg, specialBadges: [], cumulativeHonour: null });
          }

          // If no full-mode tests, skip fetching question data
          if (!fullModeIds.length) {
            return buildResults({}, {});
          }

          // Fetch test_questions for full-mode tests
          GET('test_questions',
            'test_id=in.(' + fullModeIds.map(encodeURIComponent).join(',') + ')&order=order_no.asc',
            function(e3, tqs) {
              tqs = tqs || [];
              var tqMap = {}; // testId -> [{question_id, order_no}]
              tqs.forEach(function(tq) {
                if (!tqMap[tq.test_id]) tqMap[tq.test_id] = [];
                tqMap[tq.test_id].push(tq);
              });
              var qids = tqs.map(function(tq){ return tq.question_id; });
              if (!qids.length) return buildResults({}, tqMap);

              GET('question_bank',
                'id=in.(' + qids.map(encodeURIComponent).join(',') + ')',
                function(e4, qrows) {
                  var qMap = {};
                  (qrows || []).forEach(function(q){ qMap[String(q.id)] = q; });
                  buildResults(qMap, tqMap);
                }
              );
            }
          );
        }
      );
    });
  }

  /* ── Instructor Portal Actions ── */
  function h_getInstructorBatches(p, cb) {
    var instr = String(p.instructor || '').trim();
    if (!instr) { cb(null, { status: 'ok', batches: [] }); return; }
    GET('batches', 'order=created_at.desc', function (e, rows) {
      if (e) { cb(null, { status: 'ok', batches: [] }); return; }
      // Match primary instructor OR active co_instructor (respects both the cover's start
      // AND end date — a cover that hasn't started yet, or has already ended, shouldn't
      // surface the batch under the cover instructor's own "My Batches" list).
      var today0 = todayYMD();
      var matched = (rows || []).filter(function (r) {
        if (sameName(r.instructor, instr)) return true;
        if (!r.co_instructor || !sameName(r.co_instructor, instr)) return false;
        if (r.co_instructor_from && r.co_instructor_from > today0) return false;
        // co_instructor_until null = permanent; otherwise must be >= today
        return !r.co_instructor_until || r.co_instructor_until >= today0;
      });
      cb(null, { status: 'ok', batches: matched.map(function (r) {
        return { batchCode: r.batch_code, centre: r.centre, course: r.course, type: r.type,
          batchSlot: r.batch_slot || 'Full Day', startDate: toDMY(r.start_date), startDateISO: r.start_date ? new Date(r.start_date).toISOString() : '',
          endDate: toDMY(r.end_date), endDateISO: r.end_date ? new Date(r.end_date).toISOString() : '',
          active: r.is_active !== false, instructor: r.instructor || '', coInstructor: r.co_instructor || '',
          coInstructorMode: r.co_instructor_mode || 'cover',
          coInstructorFrom: r.co_instructor_from || '', coInstructorUntil: r.co_instructor_until || '',
          syllabusKey: syllabusKeyFor(r), syllabus: resolveSyllabusForBatch(r) };
      }) });
    });
  }

  // Normalizes a topic string for loose matching against syllabus entries
  // (case/whitespace/dash-insensitive). Mirrors normalizeTopic() in instructor-portal.html.
  function normTopicKey(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\s\-–—]+/g, ' ')
      .trim();
  }

  // Course-name aliases (kept in sync with getSyllabusForCourse in instructor-portal.html
  // and ALIASES in api/_lib/syllabi.cjs).
  var SYLLABUS_ALIASES = {
    'JewelPad On-campus': 'JewelPad Design',
    'JewelPad Online':    'JewelPad Design',
    'Jewelpad Design':    'JewelPad Design',
    'jewelpad design':    'JewelPad Design',
  };
  /* From 2027-01-01 DG and CSG run new plans (Sunil, "7 Weeks & 3 Weeks GG Schedule.xlsx"):
     Full Day batches follow the 3-week syllabus (18 days, Mon-Sat), every other type the
     7-week syllabus (35 days, Mon-Fri), one syllabus day per session. Batches that started
     earlier keep their course's original syllabus. Mirrors syllabusKeyFor in
     api/_lib/syllabi.cjs and lesson_syllabus_key() in the database. */
  var NEW_SCHEME_FROM = '2027-01-01';
  function syllabusKeyFor(b) {
    if (!b) return '';
    var course = String(b.course || '').trim(), lc = course.toLowerCase();
  // Jewelry Business Essentials: the factory visit floats, so the batch's visit_day
  // (1-5, default 3) picks which of the five generated variants applies.
  if (lc === 'jewelry business essentials') {
    var vd = Number(b.visit_day || b.visitDay || 3);
    if (!(vd >= 1 && vd <= 5)) vd = 3;
    return 'Jewelry Business Essentials' + (vd === 3 ? '' : ' (Visit Day ' + vd + ')');
  }
    var base = lc === 'diamond graduate' ? 'Diamond Graduate'
      : (lc === 'colored stone graduate' || lc === 'coloured stone graduate') ? 'Colored Stone Graduate' : '';
    var start = String(b.start_date || b.startDateISO || '').slice(0, 10);
    if (!base || !start || start < NEW_SCHEME_FROM) return course;
    return base + (String(b.type || '').trim().toLowerCase() === 'full day' ? ' (3 Weeks)' : ' (7 Weeks)');
  }
  function isNewScheme(b) { return syllabusKeyFor(b) !== String((b && b.course) || '').trim(); }
  function resolveSyllabusForBatch(b) { return resolveSyllabus(syllabusKeyFor(b)); }
  window.IGISyllabusKey = syllabusKeyFor;

  function resolveSyllabus(courseName) {
    var all = window.SYLLABI || {};
    if (all[courseName]) return all[courseName];
    var canon = SYLLABUS_ALIASES[courseName];
    if (canon && all[canon]) return all[canon];
    return [];
  }

  // Given a syllabus and a topic string, returns the syllabus day number if the
  // topic is an exact (normalized) match for one of the syllabus's predefined
  // topics, or null if it's a custom/off-syllabus topic (factory visit, makeup
  // review, an instructor-typed description, etc.). Used at write time — when a
  // session is created or its topic is set/confirmed — to record which specific
  // day (if any) that session actually covered. See computeSyllabusProgress.
  /* Matches a topic against the syllabus at a given pace and returns {from, to}.
     A double-pace session's topic is the two days joined, so it has to be matched
     against the PACED list — against the raw list it would look custom and record
     no day at all, which is how one full-day batch ran 15 sessions with nothing
     tracked. Returns nulls for a genuinely custom topic (a factory visit, a makeup
     session), which correctly consumes no syllabus day. */
  function findSyllabusRange(syllabus, topic, perSession) {
    var key = normTopicKey(topic);
    if (!key) return { from: null, to: null };
    var paced = pacedSyllabus(syllabus, perSession);
    for (var i = 0; i < paced.length; i++) {
      if (normTopicKey(paced[i].topic) === key) return { from: paced[i].day, to: paced[i].dayTo };
    }
    // An instructor may still pick a single day's topic on a double-pace batch —
    // a short day, or catching up one outstanding half of a pair.
    var one = findSyllabusDay(syllabus, topic);
    return one ? { from: one, to: one } : { from: null, to: null };
  }

  function findSyllabusDay(syllabus, topic) {
    var key = normTopicKey(topic);
    if (!key) return null;
    for (var i = 0; i < syllabus.length; i++) {
      if (normTopicKey(syllabus[i].topic) === key) return syllabus[i].day || (i + 1);
    }
    return null;
  }

  // Given a course's syllabus and that batch's past (non-cancelled) sessions
  // (each including syllabus_day), works out which syllabus days are already
  // covered and what the next one is.
  //
  // Progression is based on the explicit syllabus_day recorded on each session
  // row (set by findSyllabusDay at write time), not on the count of sessions
  // held and not on re-matching topic text after the fact. Two earlier
  // approaches were tried and both had a failure mode:
  //   - Exact-text-matching each past session's topic against the syllabus,
  //     resuming right after the furthest matched day. Instructors rarely type
  //     the exact syllabus wording, so matches would rarely fire — and when a
  //     later session's topic stopped matching, the "furthest matched day"
  //     would stop advancing, permanently freezing progression on the same day
  //     (a batch got stuck re-suggesting "Day 4" every day).
  //   - Plain session-count progression ("session N covers day N" for every
  //     non-cancelled session, regardless of its actual topic). This avoided
  //     the freeze, but any session with a non-syllabus topic (factory visit,
  //     holiday makeup, custom description) still consumed a slot in the
  //     count, silently skipping the real topic for that day ahead and marking
  //     it "already covered" even though nobody covered it.
  // Recording the day explicitly on the row avoids both: a custom-topic
  // session simply doesn't set syllabus_day, so it doesn't consume a slot, and
  // there's no drift from re-matching text after the fact. "Next" is just the
  // lowest-numbered day nobody has recorded yet, so it's correct regardless of
  // order, holidays, or how many custom sessions happen along the way.
  /* ══ SESSION PACE ═══════════════════════════════════════════════════════
     A full-day DG or CSG batch covers two syllabus days in one sitting — 105
     hours either way, taken as 30 half-days or 15 full days. Progression used
     to assume one session = one day, so those batches could never reach the end
     of the syllabus and instructors worked around it by hand, inconsistently.

     The pace lives on the batch (syllabus_days_per_session). When it is not set
     the rule below derives it, so a full-day DG or CSG batch created tomorrow
     paces correctly without anybody remembering to set a field; the column stays
     as the override for a batch that runs differently. Set by Sunil 2026-09-28.

     Deliberately keyed on type = 'Full Day' and the course, NOT on batch_slot:
     four DG batches carry slot 'Full Day' with type 'Weekday' and span about 95
     days, so they are not double-pace and must not be treated as such. */
  var DOUBLE_PACE_COURSES = ['diamond graduate', 'colored stone graduate', 'coloured stone graduate'];

  function syllabusDaysPerSession(batch) {
    if (!batch) return 1;
    // The 2027 plans already set out each day of the batch, so one session is one day.
    if (isNewScheme(batch)) return 1;
    var explicit = Number(batch.syllabus_days_per_session || 0);
    if (explicit >= 1) return explicit;
    var type = String(batch.type || '').trim().toLowerCase();
    var course = String(batch.course || '').trim().toLowerCase();
    if (type === 'full day' && DOUBLE_PACE_COURSES.indexOf(course) !== -1) return 2;
    return 1;
  }

  /* Courses taught without a fixed day plan. Smart Learning runs on recorded
     lectures with students coming in for practicals, so what happens on any given
     day is the instructor's call; SDA and iRES are short and run the same way.
     These have no syllabus in SYLLABI, and the session UI gives the instructor a
     free topic box instead of a dropdown. Named here so the intent is findable
     rather than being an accident of an absent entry. */
  var FREE_TOPIC_COURSES = [
    'diamond graduate integrated', 'coloured stone integrated', 'colored stone integrated',
    'small diamond assortment', 'identification of res'
  ];

  function isFreeTopicCourse(course) {
    return FREE_TOPIC_COURSES.indexOf(String(course || '').trim().toLowerCase()) !== -1;
  }

  /* The syllabus as the instructor should see it for this batch's pace: at pace 1
     the real days, at pace 2 the days in pairs. An odd tail (a 15-day course at
     pace 2) leaves the last entry carrying a single day rather than overshooting. */
  function pacedSyllabus(syllabus, perSession) {
    var n = Math.max(1, Number(perSession) || 1);
    if (n === 1) {
      return (syllabus || []).map(function (x, i) {
        return { day: x.day || (i + 1), dayTo: x.day || (i + 1), topic: x.topic, week: x.week || '' };
      });
    }
    var out = [];
    for (var i = 0; i < (syllabus || []).length; i += n) {
      var grp = syllabus.slice(i, i + n);
      out.push({
        day: grp[0].day || (i + 1),
        dayTo: grp[grp.length - 1].day || (i + grp.length),
        topic: grp.map(function (g) { return g.topic; }).join('  +  '),
        week: grp[0].week || ''
      });
    }
    return out;
  }

  function computeSyllabusProgress(syllabus, pastRows, perSession) {
    var usedDaySet = {};
    var usedDays = [];
    var mark = function (d) {
      d = Number(d);
      if (!isNaN(d) && !usedDaySet[d]) { usedDaySet[d] = true; usedDays.push(d); }
    };
    (pastRows || []).forEach(function (r) {
      var from = r.syllabus_day;
      if (from === null || from === undefined || from === '') return;
      // A session on a double-pace batch covers a RANGE; both ends and everything
      // between count as taught, or the second day of every pair would be offered
      // again for ever.
      var to = (r.syllabus_day_to === null || r.syllabus_day_to === undefined || r.syllabus_day_to === '')
        ? from : r.syllabus_day_to;
      for (var d = Number(from); d <= Number(to); d++) mark(d);
    });
    usedDays.sort(function (a, b) { return a - b; });

    var paced = pacedSyllabus(syllabus, perSession);
    var out = { dayNo: '', dayTo: '', scheduledTopic: '', week: '',
                usedDays: usedDays, perSession: Math.max(1, Number(perSession) || 1),
                pacedSyllabus: paced };
    for (var i = 0; i < paced.length; i++) {
      // The group is outstanding while ANY day in it is still untaught — a part-covered
      // pair should be offered again rather than skipped.
      var covered = true;
      for (var d2 = paced[i].day; d2 <= paced[i].dayTo; d2++) {
        if (!usedDaySet[d2]) { covered = false; break; }
      }
      if (!covered) {
        out.dayNo = paced[i].day;
        out.dayTo = paced[i].dayTo;
        out.scheduledTopic = paced[i].topic;
        out.week = paced[i].week || '';
        break;
      }
    }
    return out;
  }

  function h_getInstructorTodaySessions(p, cb) {
    var instr = String(p.instructor || '').trim();
    if (!instr) { cb(null, { status: 'ok', date: toDMY(todayYMD()), batches: [], upcoming: [] }); return; }
    GET('batches', 'order=created_at.desc', function (e, bRows) {
      if (e || !bRows || !bRows.length) { cb(null, { status: 'ok', date: toDMY(todayYMD()), batches: [], upcoming: [] }); return; }
      var today = todayYMD(); // must be defined before the filter uses it
      var matched = bRows.filter(function (b) {
        if (sameName(b.instructor, instr)) return true;
        if (!b.co_instructor || !sameName(b.co_instructor, instr)) return false;
        if (b.co_instructor_from && b.co_instructor_from > today) return false;
        return !b.co_instructor_until || b.co_instructor_until >= today;
      });
      // Batches that ended a while ago clutter the daily view with no benefit — keep
      // them visible for a short grace period (in case a stray makeup session is still
      // needed) and then drop them from this list entirely. Historical data is still
      // reachable via My Batches / reports.
      var GRACE_DAYS = 3;
      var graceCutoffDate = new Date(today); graceCutoffDate.setDate(graceCutoffDate.getDate() - GRACE_DAYS);
      var graceCutoff = graceCutoffDate.toISOString().slice(0, 10);
      var alive = matched.filter(function (b) { return !b.end_date || b.end_date >= graceCutoff; });
      // Batches that haven't started yet are split out into a separate "upcoming" list
      // (rendered as a compact collapsed section) instead of a full card each, so the
      // Today view doesn't fill up with sessions that are weeks or months away.
      var current  = alive.filter(function (b) { return !b.start_date || b.start_date <= today; });
      var upcoming = alive.filter(function (b) { return b.start_date && b.start_date > today; })
        .sort(function (a, c) { return new Date(a.start_date) - new Date(c.start_date); })
        .map(function (b) {
          return { batchCode: b.batch_code, centre: b.centre, course: b.course,
            batchSlot: b.batch_slot || 'Full Day', startDate: toDMY(b.start_date) };
        });
      if (!current.length) { cb(null, { status: 'ok', date: toDMY(today), batches: [], upcoming: upcoming }); return; }
      // Today's actual day-of-week in IST, used below to gate the "Create Today's
      // Session" button to real class days. Regular batches run Mon–Fri; batches
      // explicitly marked type='Weekend' run Sat/Sun instead. Saturday makeups for
      // Regular batches go through the separate "Create Extra Session" flow, which
      // requires picking the date deliberately — this button should never be
      // clickable for a non-class day, or an instructor can auto-create a session
      // (and a phantom attendance record) on a day class was never scheduled.
      var todayDow = new Date(today + 'T00:00:00+05:30').getDay(); // 0=Sun..6=Sat
      var todayIsWeekendDay = (todayDow === 0 || todayDow === 6);
      var codesQs = current.map(function (b) { return encodeURIComponent(b.batch_code); }).join(',');
      // Pull the full session history (not just today) for these batches in one call,
      // so we can both find today's session and work out each batch's syllabus progress.
      GET('sessions', 'batch_code=in.(' + codesQs + ')&order=session_date.asc,sess_no.asc&select=session_code,batch_code,session_date,sess_no,topic,session_type,syllabus_day', function (e2, allSess) {
        allSess = allSess || [];
        // displaySessNo is a cosmetic per-batch rank among non-cancelled sessions only,
        // so the "Session N" label shown to instructors doesn't drift ahead of the
        // actual number of classes held whenever an earlier session was cancelled.
        var displayNoByCode = {};
        current.forEach(function (b) {
          allSess.filter(function (s) { return s.batch_code === b.batch_code && s.session_type !== 'Cancelled'; })
            .sort(function (a, c) { return new Date(a.session_date) - new Date(c.session_date); })
            .forEach(function (s, idx) { displayNoByCode[s.session_code] = idx + 1; });
        });
        // FIXED 2026-08-27: a batch can have more than one real session on the same
        // date — e.g. a regular scheduled class plus a same-day "Extra" workshop or
        // makeup session (a routine instructor workflow, confirmed across dozens of
        // batch/date combinations in production, not a rare edge case). The old
        // single .find() silently returned only one of them, so the other never
        // appeared anywhere on the instructor's own dashboard — no error, it just
        // didn't exist as far as this screen was concerned. Build one entry per real
        // session instead of one per batch.
        var batches = [];
        current.forEach(function (b) {
          var todaySessArr = allSess.filter(function (s) { return s.batch_code === b.batch_code && s.session_date === today && s.session_type !== 'Cancelled'; })
            .sort(function (a, c) { return (Number(a.sess_no) || 0) - (Number(c.sess_no) || 0); });
          var cancelledTodaySess = allSess.find(function (s) { return s.batch_code === b.batch_code && s.session_date === today && s.session_type === 'Cancelled'; });
          // A real session for today always wins over a stale cancellation on the same
          // date — e.g. the regular slot was cancelled and the instructor then created a
          // custom extra/workshop session for that same day.
          if (todaySessArr.length) cancelledTodaySess = null;
          var startD = b.start_date || '';
          var endD = b.end_date || '';
          var activeToday = startD && endD && today >= startD && today <= endD;
          var syllabus = resolveSyllabusForBatch(b);
          var pastRows = allSess.filter(function (s) {
            return s.batch_code === b.batch_code && s.session_date < today && s.session_type !== 'Cancelled'
              // Sessions dated before the batch's current start date belong to an earlier
              // schedule (counsellor moved the start); they must not mark days as covered.
              && (!startD || s.session_date >= startD);
          });
          var prog = computeSyllabusProgress(syllabus, pastRows, syllabusDaysPerSession(b));
          // Weekend-type batches meet on Sat/Sun; every other batch (Regular, or
          // type left blank) meets Mon–Fri — mirrors the same Mon–Fri assumption
          // the nightly auto-create cron uses (api/cron/create-sessions.js).
          var isWeekendBatch = String(b.type || '').toLowerCase() === 'weekend';
          var workingDay = isWeekendBatch ? todayIsWeekendDay : !todayIsWeekendDay;
          // the 2027 3-week plan runs Mon-Sat
          if (!workingDay && todayDow === 6 && / \(3 Weeks\)$/.test(syllabusKeyFor(b))) workingDay = true;
          function buildEntry(todaySess) {
            return {
              batchCode: b.batch_code, centre: b.centre, course: b.course, type: b.type, batchSlot: b.batch_slot || 'Full Day',
              perSession: prog.perSession, dayTo: prog.dayTo, freeTopic: isFreeTopicCourse(b.course),
              startDate: toDMY(startD), endDate: toDMY(endD), activeToday: !!activeToday, workingDay: workingDay,
              sessionCode: todaySess ? todaySess.session_code : '', sessNo: todaySess ? todaySess.sess_no : '',
              displaySessNo: todaySess ? (displayNoByCode[todaySess.session_code] || todaySess.sess_no) : '',
              sessionType: todaySess ? (todaySess.session_type || 'Scheduled') : '', topic: todaySess ? (todaySess.topic || '') : '',
              autoCreated: !!todaySess,
              cancelled: !!cancelledTodaySess,
              cancelledReason: cancelledTodaySess ? String(cancelledTodaySess.topic || '').replace(/^CANCELLED:\s*/, '') : '',
              syllabus: prog.pacedSyllabus || syllabus, rawSyllabus: syllabus,
              scheduledTopic: prog.scheduledTopic, dayNo: prog.dayNo, week: prog.week, usedDays: prog.usedDays
            };
          }
          if (todaySessArr.length > 1) {
            todaySessArr.forEach(function (ts) { batches.push(buildEntry(ts)); });
          } else {
            batches.push(buildEntry(todaySessArr[0] || null));
          }
        });
        cb(null, { status: 'ok', date: toDMY(today), todayISO: today, batches: batches, upcoming: upcoming });
      });
    });
  }

  // Used both by the live "Confirm Topic" flow (today's session) and by the
  // topic-correction control on past sessions in the Attendance tab timeline.
  // Any instructor who owns or is actively covering the batch may correct any
  // of that batch's sessions, past or present — but every change is logged to
  // session_topic_corrections (old/new topic, old/new syllabus_day, who, when)
  // since this now actively drives syllabus progression, not just display.
  function h_updateSessionTopic(p, cb) {
    GET('sessions', 'session_code=eq.' + encodeURIComponent(p.sessionCode) + '&select=batch_code,topic,syllabus_day&limit=1', function (e0, sRows) {
      var sRow = sRows && sRows[0];
      if (!sRow) { cb(null, { status: 'error', message: 'Session not found' }); return; }
      var batchCode = sRow.batch_code;
      GET('batches', 'batch_code=eq.' + encodeURIComponent(batchCode) + '&select=course,type,start_date,visit_day,instructor,co_instructor,co_instructor_from,co_instructor_until&limit=1', function (eb, bRows) {
        var bRow = bRows && bRows[0];
        if (!bRow) { cb(null, { status: 'error', message: 'Batch not found' }); return; }
        var instr = String(p.instructor || '').trim();
        var isOwner = sameName(bRow.instructor, instr);
        var _todayYMD = todayYMD();
        var isCover = bRow.co_instructor && sameName(bRow.co_instructor, instr) &&
          (!bRow.co_instructor_from || bRow.co_instructor_from <= _todayYMD) &&
          (!bRow.co_instructor_until || bRow.co_instructor_until >= _todayYMD);
        if (!isOwner && !isCover) {
          cb(null, { status: 'error', message: 'You are not assigned to this batch' });
          return;
        }
        var syllabus = resolveSyllabusForBatch(bRow);
        var syllabusDay = p.topic ? findSyllabusDay(syllabus, p.topic) : null;
        PATCH('sessions', 'session_code=eq.' + encodeURIComponent(p.sessionCode), { topic: p.topic, syllabus_day: syllabusDay }, function(e) {
          if (e) { cb(null, { status: 'error' }); return; }
          // Best-effort audit log — never blocks or fails the actual update.
          POST('session_topic_corrections', '', {
            session_code: p.sessionCode, batch_code: batchCode,
            old_topic: sRow.topic || '', new_topic: p.topic || '',
            old_syllabus_day: (sRow.syllabus_day === undefined ? null : sRow.syllabus_day),
            new_syllabus_day: syllabusDay, corrected_by: instr
          }, function () {});
          cb(null, { status: 'ok', syllabusDay: syllabusDay });
        });
      });
    });
  }

  function h_cancelSession(p, cb) {
    // A cancelled session means the class never actually happened, so any
    // attendance/feedback already recorded against it (e.g. a student who
    // self-marked before the cancellation) is meaningless and gets removed
    // along with it — no "phantom present" mark stays on anyone's record.
    DEL('attendance_feedback', 'session_code=eq.' + encodeURIComponent(p.sessionCode), function() {
      PATCH('sessions', 'session_code=eq.' + encodeURIComponent(p.sessionCode), { session_type: 'Cancelled', topic: 'CANCELLED: ' + (p.reason || '') }, function(e) {
        cb(null, e ? { status: 'error' } : { status: 'ok' });
      });
    });
  }

  function h_getSessionAttendanceLive(p, cb) {
    var sc = p.sessionCode;
    var bc = p.batchCode;
    resolveStudentsForBatch(bc, function(e, students) {
      if (e) { cb(null, { status: 'error' }); return; }
      GET('attendance_feedback', 'session_code=eq.' + encodeURIComponent(sc), function(e2, atts) {
        // Normalize student_id from attendance_feedback (trim + uppercase) to match any
        // formatting inconsistencies in existing records.
        var attMap = {};
        (atts || []).forEach(function(a) {
          var key = String(a.student_id || '').trim().toUpperCase();
          if (key) attMap[key] = a;
        });
        var presentSet = new Set(Object.keys(attMap).filter(function(id) { return attMap[id].attendance !== 'Absent'; }));
        // Also normalize student_id from students table for the lookup
        var present = (students || []).filter(function(s) {
          return presentSet.has(String(s.student_id || '').trim().toUpperCase());
        }).map(function(s) {
          var key = String(s.student_id || '').trim().toUpperCase();
          var a = attMap[key] || {};
          return { enrollmentNo: s.student_id, name: s.name,
            instructorVerified: a.instructor_verified || false,
            instructorOverride: a.instructor_override || null,
            geoStatus: a.geo_status || null,
            geoDistanceM: a.geo_distance_m != null ? Number(a.geo_distance_m) : null,
            resolvedAddress: a.resolved_address || null };
        });
        var absent = (students || []).filter(function(s) {
          return !presentSet.has(String(s.student_id || '').trim().toUpperCase());
        }).map(function(s) {
          return { enrollmentNo: s.student_id, name: s.name };
        });
        // Count truly present = not overridden to absent
        var confirmedCount = present.filter(function(s) { return s.instructorOverride !== 'absent'; }).length;
        cb(null, { status: 'ok', present: present, absent: absent, total: students.length, count: confirmedCount });
      });
    });
  }

  function h_verifyAttendance(p, cb) {
    var filter = 'session_code=eq.' + encodeURIComponent(p.sessionCode) + '&student_id=eq.' + encodeURIComponent(p.studentId);
    var patch = {};
    var va = p.verifyAction || p.action; // verifyAction is canonical; p.action is legacy fallback
    if (va === 'confirm') {
      patch = { instructor_verified: true, instructor_override: null };
    } else if (va === 'override_absent') {
      patch = { instructor_verified: false, instructor_override: 'absent' };
    } else if (va === 'reset') {
      patch = { instructor_verified: false, instructor_override: null };
    }
    PATCH('attendance_feedback', filter, patch, function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  function h_getAssessments(p, cb) {
    var bc = encodeURIComponent(p.batchCode);
    // Use embedded select to get marks count per assessment in one call.
    // IMPORTANT: the table argument must NOT contain its own '?' — xhr() builds the URL as
    // SB + '/rest/v1/' + table + '?' + qs, so a table string like 'assessments?select=...'
    // produced a URL with TWO '?' characters (.../assessments?select=...?batch_code=eq.X).
    // A URL only has one query-string delimiter: everything after the first '?' — including
    // the literal second '?' — is parsed as part of the value of a single 'select' param, so
    // 'batch_code=eq.X' was never actually sent to PostgREST. Every call to this endpoint was
    // silently returning EVERY assessment in the entire database (all centres, all
    // instructors) instead of just this batch's — this was the real root cause of instructors
    // seeing other centres' tests/students in the Marks tab. Fixed 2026-09-03 by moving
    // select into the qs string, joined with '&' like every other filter here.
    GET('assessments', 'select=*,assessment_marks(count)&batch_code=eq.' + bc, function(e, rows) {
      if (e) { cb(null, { status: 'error', assessments: [] }); return; }
      // Expected (active) student count for this batch — without this the client can't tell
      // "all marks entered" from "some pending" and used to show a bare, alarming "?" for
      // every test regardless of how many marks had actually been saved. Mirrors the same
      // two sources h_getStudents merges: direct students.batch_code rows + enrollments-table
      // rows, deduped by student_id.
      var idSet = {}, done = 0;
      function finishCount() {
        if (++done < 2) return;
        var expected = Object.keys(idSet).length;
        var stoneIds = (rows || []).filter(function(r) { return Number(r.stone_count) > 0; }).map(function(r) { return r.assessment_id; });
        function emit(pdfStats) {
          cb(null, { status: 'ok', assessments: (rows || []).map(function(r) {
            var cnt = r.assessment_marks && r.assessment_marks[0] ? (r.assessment_marks[0].count || 0) : 0;
            var out = { assessmentId: r.assessment_id, batchCode: r.batch_code, testName: r.test_name, testType: r.test_type,
              testDate: toDMY(r.held_on), totalMarks: r.max_marks, marksEntered: Number(cnt), expectedStudents: expected,
              stoneCount: Number(r.stone_count) || 0, marksPerStone: Number(r.marks_per_stone) || 0 };
            if (out.stoneCount > 0) {
              var ps = pdfStats[r.assessment_id] || { have: 0, dna: 0 };
              out.pdfUploaded = ps.have;
              out.pdfExpected = Math.max(0, expected - ps.dna);   // one graded sheet per student (2026-10-23)
            }
            return out;
          }) });
        }
        if (!stoneIds.length) { emit({}); return; }
        GET('assessment_marks', 'select=assessment_id,remarks,marks,stone_pdfs&assessment_id=in.(' + stoneIds.map(function(x) { return '"' + String(x).replace(/"/g, '') + '"'; }).join(',') + ')', function(e4, mrows) {
          var stats = {};
          (mrows || []).forEach(function(m) {
            var st = stats[m.assessment_id] || (stats[m.assessment_id] = { have: 0, dna: 0 });
            if (m.remarks === 'DNA' && m.marks == null) { st.dna++; return; }
            var sp = m.stone_pdfs || {};
            if (Object.keys(sp).some(function(k) { return !!sp[k]; })) st.have++;
          });
          emit(stats);
        });
      }
      GET('students', 'batch_code=eq.' + bc + '&select=student_id', function(e2, rows2) {
        (rows2 || []).forEach(function(s) { idSet[s.student_id] = true; });
        finishCount();
      });
      GET('enrollments', 'batch_code=eq.' + bc + '&status=eq.Active&select=student_id', function(e3, rows3) {
        (rows3 || []).forEach(function(s) { idSet[s.student_id] = true; });
        finishCount();
      });
    });
  }

  function h_createAssessment(p, cb) {
    var aid = p.batchCode + '-A-' + Date.now(); // generate ID here so we can return it
    var row = {
      assessment_id: aid, batch_code: p.batchCode, test_name: p.testName,
      test_type: p.testType || 'Weekly', held_on: toYMD(p.testDate), max_marks: Number(p.totalMarks || 100), instructor: p.instructor || ''
    };
    // Stone-wise practical (3/4 stones × 10). Only sent when set so non-practical tests
    // still save even before migration_practical_stone_marks.sql has been run.
    var stoneCount = parseInt(p.stoneCount, 10) || 0;
    var mps = parseFloat(p.marksPerStone) || 10;
    if (stoneCount > 0) { row.stone_count = stoneCount; row.marks_per_stone = mps; row.max_marks = stoneCount * mps; }
    POST('assessments', 'on_conflict=assessment_id', row, function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok', assessmentId: aid }); // return assessmentId!
    });
  }

  function h_getAssessmentMarks(p, cb) {
    GET('assessment_marks', 'assessment_id=eq.' + encodeURIComponent(p.assessmentId), function(e, rows) {
      cb(null, { status: e ? 'error' : 'ok', marks: (rows || []).map(function(r) {
        return { enrollmentNo: r.student_id, studentName: r.student_name, marks: r.marks, remarks: r.remarks,
          stoneScores: r.stone_scores || null, stonePdfs: r.stone_pdfs || null };
      }) });
    });
  }

  function h_saveAssessmentMarks(p, cb) {
    var marks = [];
    try { marks = JSON.parse(p.marks || '[]'); } catch(x) {}
    var isStone = (parseInt(p.stoneCount, 10) || 0) > 0;
    var rows = marks.map(function(m) {
      var isDNA = m.dna || m.marks === 'DNA';
      var row = { assessment_id: p.assessmentId, student_id: m.enrollmentNo || m.studentId, student_name: m.studentName || '',
        marks: isDNA ? null : (m.marks === '' || m.marks == null ? null : Number(m.marks)),
        remarks: isDNA ? 'DNA' : (m.remarks || '') };
      if (isStone) {
        row.stone_scores = isDNA ? {} : (m.stoneScores || {});
        row.stone_pdfs = m.stonePdfs || {};
      }
      return row;
    });
    POST('assessment_marks', 'on_conflict=assessment_id,student_id', rows, function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  /* ── selfMarkAttendance ──
     The only live caller (student.html, right after submitFeedback succeeds) uses this
     purely to attach geolocation metadata to the just-created attendance_feedback row —
     it never passes q1_rating/rating/q6_suggestion/suggestion. This upserts on the same
     (session_code, student_id) key that submitFeedback just wrote, via PostgREST
     resolution=merge-duplicates, which overwrites any column present in the payload.
     Previously feedback_score and feedback_text were ALWAYS included here, defaulting
     to a fake 5 and '' — silently clobbering the real rating, pace, doubts-addressed and
     comments that submitFeedback had just written, moments earlier, for every single
     submission. Only include those two columns when this call is actually supplying a
     real value (no current caller does), so the geo-only case leaves the real feedback
     data untouched instead of overwriting it with defaults. */
  function h_selfMarkAttendance(p, cb) {
    var row = {
      session_code: p.sessionCode, student_id: p.enrollmentNo || p.studentId, batch_code: p.batchCode,
      attendance: 'Present', marked_at: nowISO()
    };
    if (p.q1_rating != null && p.q1_rating !== '') row.feedback_score = Number(p.q1_rating);
    else if (p.rating != null && p.rating !== '') row.feedback_score = Number(p.rating);
    if (p.q6_suggestion) row.feedback_text = p.q6_suggestion;
    else if (p.suggestion) row.feedback_text = p.suggestion;
    // Geo fields (Mumbai pilot) — store if provided
    if (p.geoStatus)     row.geo_status     = p.geoStatus;
    if (p.geoDistanceM != null && p.geoDistanceM !== '') row.geo_distance_m = Number(p.geoDistanceM);
    if (p.geoAccuracyM != null && p.geoAccuracyM !== '') row.geo_accuracy_m = Number(p.geoAccuracyM);
    POST('attendance_feedback', 'on_conflict=session_code,student_id', row, function(e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
    });
  }

  /* getUpcomingBatches */
  function h_getUpcomingBatches(p, cb) {
    var today = todayYMD();
    var instr = String(p.instructor || '').trim();
    if (!instr) { cb(null, { status: 'ok', batches: [] }); return; }
    // Cap to 30 days to match the UI "starting in the next 30 days" message
    var d30 = new Date(); d30.setDate(d30.getDate() + 30);
    var cap = d30.toISOString().slice(0, 10);
    GET('batches', 'start_date=gte.' + today + '&start_date=lte.' + cap + '&order=start_date.asc', function(e, rows) {
      if (e) { cb(null, { status: 'ok', batches: [] }); return; }
      var matched = (rows || []).filter(function(b) {
        if (sameName(b.instructor, instr)) return true;
        if (!b.co_instructor || !sameName(b.co_instructor, instr)) return false;
        if (b.co_instructor_from && b.co_instructor_from > today) return false;
        return !b.co_instructor_until || b.co_instructor_until >= today;
      });
      cb(null, { status: 'ok', batches: matched.map(function(b) {
        var tTime = new Date(today).getTime();
        var bTime = new Date(b.start_date).getTime();
        var diffDays = Math.ceil((bTime - tTime) / (1000 * 60 * 60 * 24));
        var daysToStart = isNaN(diffDays) ? 0 : diffDays;
        var startingSoon = daysToStart <= 7;
        return { batchCode: b.batch_code, course: b.course, centre: b.centre, startDate: toDMY(b.start_date), daysToStart: daysToStart, startingSoon: startingSoon };
      }) });
    });
  }

  /* deleteAssessment */
  function h_deleteAssessment(p, cb) {
    var aId = p.assessmentId;
    if (!aId) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    DEL('assessment_marks', 'assessment_id=eq.' + encodeURIComponent(aId), function(e1) {
      DEL('assessments', 'assessment_id=eq.' + encodeURIComponent(aId), function(e2) {
        cb(null, (e1 || e2) ? { status: 'error' } : { status: 'ok' });
      });
    });
  }

  /* getStudentsForBatches */
  function h_getStudentsForBatches(p, cb) {
    var bcs = (p.batchCodes || '').split(',').map(function(b) { return b.trim(); }).filter(Boolean);
    if (!bcs.length) { cb(null, { status: 'ok', students: [] }); return; }

    function mapStudent(r, batchCode) {
      return { enrollmentNo: r.student_id, name: r.name, batchCode: batchCode || r.batch_code,
        mobileLast4: r.mobile_last4, status: r.status };
    }

    var done = 0, directRows = [], enrollmentPairs = [], enrolledRowsById = {};
    function finish() {
      if (++done < 2) return;

      var students = [];
      var seen = {};
      function addStudent(stu) {
        var key = String(stu.batchCode || '').toUpperCase() + '|' + String(stu.enrollmentNo || '').toUpperCase();
        if (!stu.enrollmentNo || seen[key]) return;
        seen[key] = true;
        students.push(stu);
      }

      directRows.forEach(function(r) {
        addStudent(mapStudent(r, r.batch_code));
      });
      enrollmentPairs.forEach(function(en) {
        var row = enrolledRowsById[String(en.student_id || '').toUpperCase()];
        if (row) addStudent(mapStudent(row, en.batch_code));
      });

      cb(null, { status: 'ok', students: students });
    }

    GET('students', 'batch_code=in.(' + bcs.map(encodeURIComponent).join(',') + ')', function(e, rows) {
      directRows = rows || [];
      finish();
    });

    GET('enrollments', 'batch_code=in.(' + bcs.map(encodeURIComponent).join(',') + ')&status=eq.Active&select=student_id,batch_code', function(e, enrolls) {
      enrollmentPairs = enrolls || [];
      var ids = [];
      var idSeen = {};
      enrollmentPairs.forEach(function(en) {
        var id = String(en.student_id || '').trim();
        var key = id.toUpperCase();
        if (id && !idSeen[key]) { idSeen[key] = true; ids.push(id); }
      });

      if (!ids.length) { finish(); return; }
      GET('students', 'student_id=in.(' + ids.map(encodeURIComponent).join(',') + ')', function(e2, rows) {
        (rows || []).forEach(function(r) {
          enrolledRowsById[String(r.student_id || '').toUpperCase()] = r;
        });
        finish();
      });
    });
  }

  /* getInstructorEligibility */
  async function h_getInstructorEligibility(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }

    try {
      var instr = String(p.instructor || '').trim();
      if (!instr) { cb(null, { status: 'ok', batches: [] }); return; }

      var allBatchesRaw = await getP('batches', 'order=created_at.desc');
      var today0e = todayYMD();
      var allBatches = (allBatchesRaw || []).filter(function(b) {
        if (sameName(b.instructor, instr)) return true;
        if (!b.co_instructor || !sameName(b.co_instructor, instr)) return false;
        if (b.co_instructor_from && b.co_instructor_from > today0e) return false;
        return !b.co_instructor_until || b.co_instructor_until >= today0e;
      });
      if (!allBatches || !allBatches.length) { cb(null, { status: 'ok', batches: [] }); return; }

      var batchCodes = allBatches.map(function(b) { return b.batch_code; });
      var batchMap = {};
      allBatches.forEach(function(b) { batchMap[b.batch_code.toUpperCase()] = b; });

      var assessments = await getP('assessments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var assessIds = assessments.map(function(a) { return a.assessment_id; });

      var pStudents = resolveStudentsForBatchesPromise(batchCodes);
      var pSessions = getP('sessions', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var pAtt = getP('attendance_feedback', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var pMarks = assessIds.length > 0 ? getP('assessment_marks', 'assessment_id=in.(' + assessIds.map(encodeURIComponent).join(',') + ')') : Promise.resolve([]);
      var pHod = getP('hod_approvals', 'status=eq.Approved');
      var pDips = getP('diplomas', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      var pFees = getP('student_fees', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')');
      // Multi-batch students (dual-enrolled) have ONE primary batch_code on the students row,
      // but can have additional Active rows in enrollments. Without this, a student whose real
      // test scores live under a batch other than their primary one (e.g. Yuvraj Saraf, primary
      // DEL-COL-JUN26 but actually tested under DEL-DG-JUN26) would never show up there.
      var pEnrollments = getP('enrollments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&status=eq.Active&select=student_id,batch_code');

      var [students, sessions, attFeedback, marks, hods, diplomas, enrollments, fees] = await Promise.all([
        pStudents, pSessions, pAtt, pMarks, pHod, pDips, pEnrollments, pFees
      ]);

      var studentMap = {};
      students.forEach(function(s) { studentMap[s.student_id] = s; });

      // Fee-paid gate — parseFeeRow gives the canonical outstanding balance (already net of
      // discount/TDS) for each (student, batch), matching what the admin Fee Reconciliation
      // tab shows. No fee record for a student+batch => treated as unpaid (fail-safe).
      var feeMap = {};
      fees.forEach(function(fr) {
        var parsed = parseFeeRow(fr, students, allBatches);
        var fkey = parsed.student_id + '|' + String(parsed.batch_code || '').toUpperCase();
        feeMap[fkey] = parsed;
      });

      var diplomaMap = {};
      diplomas.forEach(function(d) { diplomaMap[d.student_id + '|' + String(d.batch_code || '').toUpperCase()] = d; });

      var hodMap = {};
      hods.forEach(function(h) {
        if (h.ref_code) {
          var parts = h.ref_code.split('-HOD-');
          if (parts.length === 2) {
            hodMap[parts[1] + '|' + parts[0]] = h.status;
          }
        }
      });

      // Attendance = attended ÷ sessions HELD to date, honouring instructor 'absent'
      // overrides — same helper as the student / counsellor portals (2026-09-10).
      var attFromSess = attendanceFromSessions(sessions, attFeedback, courseByBatchMap(batchMap));
      var heldByBatchI = attFromSess.__heldByBatch || {};

      var assessMap = {};
      assessments.forEach(function(a) { assessMap[a.assessment_id] = a; });

      // marksByStudent[studentId][assessment_id] = mark row (feeds buildDiplomaRow's marksMap)
      var marksByStudent = {};
      marks.forEach(function(m) {
        if (!marksByStudent[m.student_id]) marksByStudent[m.student_id] = {};
        marksByStudent[m.student_id][m.assessment_id] = m;
      });

      var assessmentsByBatch = {};
      assessments.forEach(function(a) {
        var bc = (a.batch_code || '').toUpperCase();
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc].push(a);
      });

      // Merge in auto-graded Online Tests (most Weekly/Final scores live here, not in the manual table)
      var otData = await fetchOnlineTestPseudoData(batchCodes);
      mergeOnlineTestData(assessmentsByBatch, marksByStudent, otData);

      // Build the full set of batch codes per student (primary + all active enrollments,
      // deduped, restricted to this instructor's batches) instead of relying solely on
      // the student's primary batch_code.
      var batchCodesByStudent = {};
      students.forEach(function(s) {
        var bc = String(s.batch_code || '').toUpperCase();
        if (!bc || !batchMap[bc]) return;
        if (!batchCodesByStudent[s.student_id]) batchCodesByStudent[s.student_id] = [];
        if (batchCodesByStudent[s.student_id].indexOf(bc) === -1) batchCodesByStudent[s.student_id].push(bc);
      });
      enrollments.forEach(function(en) {
        var bc = String(en.batch_code || '').toUpperCase();
        if (!bc || !batchMap[bc]) return;
        if (!batchCodesByStudent[en.student_id]) batchCodesByStudent[en.student_id] = [];
        if (batchCodesByStudent[en.student_id].indexOf(bc) === -1) batchCodesByStudent[en.student_id].push(bc);
      });

      var byBatch = {};
      students.forEach(function(s) {
        var codes = batchCodesByStudent[s.student_id] || (s.batch_code ? [String(s.batch_code).toUpperCase()] : []);
        codes.forEach(function(bc) {
          var b = batchMap[bc];
          if (!b) return;

          if (!byBatch[bc]) {
            // endDate/isActive let the UI group batches into Ongoing vs Completed sections
            // instead of dumping every batch the instructor has ever taught into one long,
            // uncollapsed list.
            byBatch[bc] = {
              batchCode: b.batch_code,
              centre: b.centre,
              course: b.course,
              endDate: b.end_date || null,
              isActive: b.is_active !== false,
              students: [],
              eligibleCount: 0,
              totalCount: 0
            };
          }

          var attI = attFromSess[s.student_id + '|' + bc] || { total: heldByBatchI[bc] || 0, present: 0 };
          var totalSess = attI.total, attended = attI.present;

          var key = s.student_id + '|' + bc;
          var hodStatus = hodMap[key] || '';

          var row = buildDiplomaRow({
            studentId: s.student_id,
            studentName: s.name,
            batchCode: b.batch_code,
            course: b.course || '',
            centre: b.centre || '',
            batchAssessments: assessmentsByBatch[bc] || [],
            marksMap: marksByStudent[s.student_id] || {},
            attInfo: { total: totalSess, present: attended },
            hodStatus: hodStatus,
            dipRec: diplomaMap[key],
            feeInfo: feeMap[key] || null
          });

          byBatch[bc].totalCount++;
          if (row.eligible) byBatch[bc].eligibleCount++;
          byBatch[bc].students.push(row);
        });
      });

      cb(null, { status: 'ok', batches: Object.values(byBatch) });
    } catch (err) {
      cb(err, null);
    }
  }

  /* getDiplomaEligibilityAll — flat, all-centres list for counselor/HOD Diploma Release tab.
     Uses the same buildDiplomaRow() engine as instructor + student views so all three
     portals always show identical numbers. */
  async function h_getDiplomaEligibilityAll(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) { resolve(err ? [] : (data || [])); });
      });
    }
    // This handler intentionally reads school-wide (every centre, every batch) rather than
    // one batch at a time, so several of the tables below (attendance_feedback, students,
    // assessment_marks, student_fees...) can easily hold more rows than PostgREST's default
    // page size (1000). A plain unbounded getP() silently truncates at that limit — no error,
    // just a partial result — which was showing up as students with impossibly-high attendance
    // (total ends up equal to whatever partial slice of their Present rows survived the cutoff,
    // e.g. "6/6" instead of the real "10/13") and, in the same way, could silently drop
    // assessment_marks/fees rows. The instructor Eligibility tab never hit this because it
    // scopes every query to just the logged-in instructor's own batches and stays well under
    // the page size. Paginate every unscoped table read here instead of doing one unbounded
    // fetch, so this view can never silently disagree with the instructor/student ones again.
    function getAllP(table, qs, pageSize) {
      pageSize = pageSize || 1000;
      return new Promise(function(resolve) {
        var out = [];
        function fetchPage(offset) {
          var pageQs = (qs ? qs + '&' : '') + 'limit=' + pageSize + '&offset=' + offset;
          GET(table, pageQs, function(err, rows) {
            if (err || !rows || !rows.length) { resolve(out); return; }
            out = out.concat(rows);
            if (rows.length < pageSize) { resolve(out); return; }
            fetchPage(offset + pageSize);
          });
        }
        fetchPage(0);
      });
    }
    try {
      var [students, batches, attRows, assessments, marks, diplomas, hods, enrollments, fees, sessionRows] = await Promise.all([
        getAllP('students', 'select=student_id,name,batch_code'),
        getAllP('batches', 'select=batch_code,centre,course,counselor,start_date'),
        getAllP('attendance_feedback', 'select=id,student_id,batch_code,session_code,attendance,instructor_override'),
        getAllP('assessments', 'select=assessment_id,batch_code,test_name,test_type,max_marks,held_on'),
        getAllP('assessment_marks', 'select=assessment_id,student_id,marks,remarks'),
        getAllP('diplomas', 'select=student_id,batch_code,released_by,released_at'),
        getP('hod_approvals', 'status=eq.Approved&select=ref_code,status'),
        getAllP('enrollments', 'status=eq.Active&select=student_id,batch_code'),
        getAllP('student_fees', ''),
        getAllP('sessions', 'select=session_code,batch_code,session_date,is_cancelled,topic')
      ]);

      // Fee-paid gate — same canonical outstanding-balance computation as the admin Fee
      // Reconciliation tab. No fee record for a student+batch => treated as unpaid.
      var feeMap = {};
      fees.forEach(function(fr) {
        var parsed = parseFeeRow(fr, students, batches);
        var fkey = parsed.student_id + '|' + String(parsed.batch_code || '').toUpperCase();
        feeMap[fkey] = parsed;
      });

      var batchMap = {};
      batches.forEach(function(b) { batchMap[b.batch_code] = b; });

      // Multi-batch students (e.g. dual-enrolled in two courses) have ONE primary
      // batch_code on the students row, but can have additional Active rows in
      // enrollments. h_getStudentPortalData already accounts for this; this handler
      // previously didn't, so a student whose primary batch differed from the batch
      // their actual tests/assessments were recorded against would show up as
      // "Ineligible" with everything blank. Build the full set of batch codes per
      // student (primary + all active enrollments, deduped) instead.
      var batchCodesByStudent = {};
      students.forEach(function(st) {
        if (!batchCodesByStudent[st.student_id]) batchCodesByStudent[st.student_id] = [];
        if (st.batch_code && batchCodesByStudent[st.student_id].indexOf(st.batch_code) === -1) {
          batchCodesByStudent[st.student_id].push(st.batch_code);
        }
      });
      enrollments.forEach(function(en) {
        if (!en.student_id || !en.batch_code) return;
        if (!batchCodesByStudent[en.student_id]) batchCodesByStudent[en.student_id] = [];
        if (batchCodesByStudent[en.student_id].indexOf(en.batch_code) === -1) {
          batchCodesByStudent[en.student_id].push(en.batch_code);
        }
      });

      var diplomaMap = {};
      diplomas.forEach(function(d) { diplomaMap[d.student_id + '|' + String(d.batch_code || '').toUpperCase()] = d; });

      var hodMap = {};
      hods.forEach(function(h) {
        if (!h.ref_code) return;
        var parts = h.ref_code.split('-HOD-');
        if (parts.length === 2) hodMap[parts[1] + '|' + parts[0]] = h.status;
      });

      // Attendance = attended ÷ sessions HELD (see attendanceFromSessions; 2026-09-10 fix)
      var attByStudentBatch = attendanceFromSessions(sessionRows, attRows, courseByBatchMap(batchMap));
      var heldByBatch = attByStudentBatch.__heldByBatch || {};

      var assessmentsByBatch = {};
      assessments.forEach(function(a) {
        var bc = (a.batch_code || '').toUpperCase();
        if (!assessmentsByBatch[bc]) assessmentsByBatch[bc] = [];
        assessmentsByBatch[bc].push(a);
      });

      var marksByStudent = {};
      marks.forEach(function(m) {
        if (!marksByStudent[m.student_id]) marksByStudent[m.student_id] = {};
        marksByStudent[m.student_id][m.assessment_id] = m;
      });

      // Merge in auto-graded Online Tests (most Weekly/Final scores live here, not in the manual table)
      var otData = await fetchOnlineTestPseudoData(batches.map(function(b) { return b.batch_code; }));
      mergeOnlineTestData(assessmentsByBatch, marksByStudent, otData);

      var diplomaList = [];
      students.forEach(function(st) {
        var codes = batchCodesByStudent[st.student_id] || (st.batch_code ? [st.batch_code] : []);
        codes.forEach(function(batchCode) {
          var b = batchMap[batchCode];
          if (!b) return; // batch no longer exists / bad reference — skip rather than show a blank row
          var bc = batchCode.toUpperCase();
          var key = st.student_id + '|' + bc;
          var row = buildDiplomaRow({
            studentId: st.student_id,
            studentName: st.name,
            batchCode: batchCode,
            course: b.course || '',
            centre: b.centre || '',
            batchAssessments: assessmentsByBatch[bc] || [],
            marksMap: marksByStudent[st.student_id] || {},
            attInfo: attByStudentBatch[key] || { total: heldByBatch[bc] || 0, present: 0 },
            hodStatus: hodMap[key] || '',
            dipRec: diplomaMap[key],
            feeInfo: feeMap[key] || null
          });
          row.counselorName = b.counselor || '';
          row.batchStart = b.start_date || '';   // lets the admin filter by batch month
          diplomaList.push(row);
        });
      });

      cb(null, { status: 'ok', list: diplomaList });
    } catch (err) {
      cb(err, null);
    }
  }

  /* ══════════════════════════════════════════════════════════════
     CLASS RESOURCES — instructor-posted reference materials (PDF/JPEG,
     uploaded to the class-materials Storage bucket) and recorded-lecture
     links (Zoom/Teams/YouTube/Drive — link-paste only, no video upload).
     A row with session_code = NULL is a batch-wide material; a row with
     session_code set is tied to that specific lecture.
  ══════════════════════════════════════════════════════════════ */
  function h_getClassResources(p, cb) {
    var bc = String(p.batchCode || '').trim();
    if (!bc) { cb(null, { status: 'ok', items: [] }); return; }
    GET('class_resources', 'batch_code=eq.' + encodeURIComponent(bc) + '&order=created_at.desc', function(e, rows) {
      if (e) { cb(null, { status: 'error', items: [] }); return; }
      var items = (rows || []).map(function(r) {
        return {
          id: r.id, batchCode: r.batch_code, sessionCode: r.session_code || null,
          category: r.category, title: r.title, sourceType: r.source_type,
          url: r.source_type === 'upload' ? r.file_url : r.external_url,
          uploadedBy: r.uploaded_by, createdAt: r.created_at
        };
      });
      cb(null, { status: 'ok', items: items });
    });
  }

  function h_addClassResource(p, cb) {
    var bc = String(p.batchCode || '').trim();
    var title = String(p.title || '').trim();
    if (!bc || !title) { cb(null, { status: 'error', reason: 'missing_fields' }); return; }
    var sourceType = p.sourceType === 'upload' ? 'upload' : 'link';
    var row = {
      batch_code: bc,
      session_code: p.sessionCode || null,
      category: p.category === 'recording' ? 'recording' : 'material',
      title: title,
      source_type: sourceType,
      file_url: sourceType === 'upload' ? String(p.fileUrl || '') : '',
      external_url: sourceType === 'upload' ? '' : String(p.externalUrl || '').trim(),
      file_size_bytes: p.fileSizeBytes ? Number(p.fileSizeBytes) : null,
      uploaded_by: p.uploadedBy || ''
    };
    POST('class_resources', null, row, function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  function h_deleteClassResource(p, cb) {
    var id = p.resourceId;
    if (!id) { cb(null, { status: 'error', reason: 'missing_id' }); return; }
    GET('class_resources', 'id=eq.' + encodeURIComponent(id), function(e, rows) {
      var row = (rows && rows[0]) || null;
      function finishDelete() {
        DEL('class_resources', 'id=eq.' + encodeURIComponent(id), function(e2) {
          cb(null, e2 ? { status: 'error' } : { status: 'ok' });
        });
      }
      if (row && row.source_type === 'upload' && row.file_url) {
        var marker = '/storage/v1/object/public/class-materials/';
        var idx = row.file_url.indexOf(marker);
        if (idx !== -1) {
          var path = row.file_url.slice(idx + marker.length);
          fetch(SB + '/storage/v1/object/class-materials/' + path, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + AK, 'apikey': AK }
          }).then(finishDelete).catch(finishDelete);
          return;
        }
      }
      finishDelete();
    });
  }

  /* getInstructorTests */
  function h_getInstructorTests(p, cb) {
    var instr = String(p.instructor || '').trim();
    GET('online_tests', 'created_by=eq.' + encodeURIComponent(instr) + '&order=created_at.desc', function(e, rows) {
      if (e) { cb(null, { status: 'ok', tests: [] }); return; }
      var tests = (rows || []).filter(function(r) { return r.is_template !== true && r.is_template !== 'true'; });
      if (!tests.length) { cb(null, { status: 'ok', tests: [] }); return; }
      // Fetch question counts for all tests in one query
      var testIds = tests.map(function(r) { return r.test_id; });
      GET('test_questions', 'test_id=in.(' + testIds.map(encodeURIComponent).join(',') + ')&select=test_id', function(e2, tqs) {
        var qCount = {};
        (tqs || []).forEach(function(q) { qCount[q.test_id] = (qCount[q.test_id] || 0) + 1; });
        cb(null, { status: 'ok', tests: tests.map(function(r) {
          // DB status is 'Live'; frontend expects 'Active'
          var frontendStatus = r.status === 'Live' ? 'Active' : r.status;
          var batchCodes = r.batch_codes || r.batch_code || '';
          return {
            testId: r.test_id,
            batchCode: batchCodes.split(',')[0].trim(),
            batchCodes: batchCodes,
            title: r.title, testLabel: r.title,
            durationMins: r.duration_mins, duration: r.duration_mins,
            startsAt: r.starts_at, endsAt: r.ends_at,
            activatedAt: r.starts_at,
            status: frontendStatus,
            createdBy: r.created_by, createdAt: r.created_at,
            testType: r.test_type || 'Weekly',
            questionCount: qCount[r.test_id] || 0,
            negativeMarking: r.neg_marking || 'No',
            negMarkValue: r.neg_mark_value || 0,
            passingScore: r.passing_score || 60,
            instructions: r.instructions || '',
            shuffleQuestions: r.shuffle_questions || 'No',
            allowRetake: r.allow_retake || 'No',
            resultsReleased: r.results_released || 'No',
            resultsMode: r.results_mode || 'summary',
            targetStudentNames: r.target_students === 'ALL' ? 'Entire Batch' : (r.target_students || 'Entire Batch')
          };
        }) });
      });
    });
  }

  /* getQuestionBank */
  function h_getQuestionBank(p, cb) {
    /* Only the live bank is offered when building a test. The September 2026 import
       replaced DG, CSG and added PDG, RDG and SDA; the superseded rows are retired
       (active = false) rather than deleted, because 4,414 test_questions rows across
       179 tests still point at them — 1,209 of those on tests that are live. Retiring
       keeps every existing paper readable while taking the old questions out of
       circulation. Pass includeRetired=true to see them anyway. */
    var qs = 'order=course.asc,topic.asc,source.asc';
    if (p.includeRetired !== 'true') qs += '&active=is.true';
    if (p.course) qs += '&course=eq.' + encodeURIComponent(p.course);
    if (p.topic) qs += '&topic=eq.' + encodeURIComponent(p.topic);
    qs += '&limit=2000';
    GET('question_bank', qs, function(e, rows) {
      if (e) { cb(null, { status: 'ok', questions: [], topicMap: {} }); return; }
      var topicMap = {};
      (rows || []).forEach(function(r) {
        if (r.course && r.topic) {
          if (!topicMap[r.course]) topicMap[r.course] = [];
          if (topicMap[r.course].indexOf(r.topic) === -1) topicMap[r.course].push(r.topic);
        }
      });
      var questions = (rows || []).map(function(r) {
        var q = { id: r.id, course: r.course, topic: r.topic, question: r.question,
          opt1: r.option_a, opt2: r.option_b, opt3: r.option_c, opt4: r.option_d, type: r.q_type || 'MCQ',
          active: r.active !== false, source: r.source || '' };
        if (p.includeCorrect === 'true') q.correctOption = r.correct_ans;
        return q;
      });
      cb(null, { status: 'ok', questions: questions, topicMap: topicMap, total: questions.length, customQuestions: [] });
    });
  }

  /* addCustomQuestion — an instructor's own question, saved into question_bank.
     2026-10-16: until now this action had no Supabase handler, so gasGet fell through to
     the retired Google Apps Script backend. GAS still answered "ok" with an id, so the
     instructor saw "Saved!", but the question went into the old Google Sheet and never
     reached question_bank, the only place the paper builder reads from. Not one custom
     question had ever arrived (source='custom' count was 0).
     Options and answers are stored the same way as the imported bank (option_a..d,
     correct_ans "1".."4") so mcqIsCorrect grades them like any bank question. A True/False
     question is stored with True/False as options a/b. With testId set (the Assignment
     prompt flow) the question is also attached to that test. */
  function h_addCustomQuestion(p, cb) {
    var text = String(p.question || '').trim();
    if (!text) { cb(null, { status: 'error', reason: 'missing_question' }); return; }
    var type = String(p.type || 'MCQ');
    var allowed = { MCQ: 1, TrueFalse: 1, FillBlank: 1, Theory: 1, FileUpload: 1 };
    if (!allowed[type]) type = 'MCQ';
    var row = {
      course: String(p.course || 'DG').trim() || 'DG',
      topic: String(p.topic || '').trim() || 'General',
      question: text,
      option_a: String(p.opt1 || '').trim(), option_b: String(p.opt2 || '').trim(),
      option_c: String(p.opt3 || '').trim(), option_d: String(p.opt4 || '').trim(),
      correct_ans: String(p.correctAnswer != null ? p.correctAnswer : (p.correct || '')).trim(),
      q_type: type,
      max_marks: Number(p.maxMarks || p.marks || 1) || 1,
      instructor: String(p.instructor || '').trim(),
      source: 'custom', active: true
    };
    if (type === 'MCQ') {
      if (!row.option_a || !row.option_b) { cb(null, { status: 'error', reason: 'Add at least options 1 and 2.' }); return; }
      if (!/^[1-4]$/.test(row.correct_ans)) row.correct_ans = '1';
      var pick = [row.option_a, row.option_b, row.option_c, row.option_d][Number(row.correct_ans) - 1];
      if (!pick) { cb(null, { status: 'error', reason: 'The correct option is empty.' }); return; }
    } else if (type === 'TrueFalse') {
      row.option_a = 'True'; row.option_b = 'False'; row.option_c = ''; row.option_d = '';
      row.correct_ans = /^f/i.test(row.correct_ans) ? 'False' : 'True';
    }
    POST('question_bank', '', row, function (e, out) {
      var saved = Array.isArray(out) ? out[0] : out;
      if (e || !saved || !saved.id) { cb(null, { status: 'error', reason: 'save_failed' }); return; }
      if (!p.testId) { cb(null, { status: 'ok', cqId: saved.id, id: saved.id }); return; }
      GET('test_questions', 'test_id=eq.' + encodeURIComponent(p.testId) + '&select=order_no&order=order_no.desc&limit=1', function (e2, last) {
        var next = (last && last[0] && Number(last[0].order_no)) ? Number(last[0].order_no) + 1 : 1;
        POST('test_questions', '', { test_id: p.testId, question_id: saved.id, order_no: next }, function (e3) {
          cb(null, e3 ? { status: 'error', reason: 'attach_failed', cqId: saved.id } : { status: 'ok', cqId: saved.id, id: saved.id });
        });
      });
    });
  }

  /* setupQuestionBank */
  function h_setupQuestionBank(p, cb) {
    cb(null, { status: 'ok', questions: [] });
  }

  /* Sanitize a target_students payload so malformed/undefined ids never reach the DB.
     Accepts a JSON array string, a comma-separated string, or 'ALL'/empty. */
  function sanitizeTargetStudents(raw) {
    if (!raw || raw === 'ALL') return 'ALL';
    var ids;
    try {
      ids = JSON.parse(raw);
      if (!Array.isArray(ids)) ids = String(raw).split(',');
    } catch (e) {
      ids = String(raw).split(',');
    }
    ids = ids.map(function(x) { return String(x || '').trim(); })
              .filter(function(x) { return x && x.toLowerCase() !== 'undefined' && x.toLowerCase() !== 'null'; });
    return ids.length ? JSON.stringify(ids) : 'ALL';
  }

  /* createOnlineTest */

  /* ══════════════════════════════════════════════════════════════════════
     STONE CHALLENGE  (practical grading)
     ──────────────────────────────────────────────────────────────────────
     A stone challenge is an ordinary online_tests row (test_type = 'Stone
     Challenge') plus a stone_challenges row holding the station->stone map
     and the rubric. Responses land in test_responses like any other test,
     so results release, diploma eligibility and the Work dashboard all pick
     it up with no extra wiring.

     Marking is per stone, out of 10. DG = 4 stones (40), PDC = 3 (30).
     Half a mark comes off a grade answered one step away (VS1 given as VS2);
     two or more steps away scores nothing. Baguettes carry no measurements,
     so those 1.5 marks move to clarity and colour.
     ══════════════════════════════════════════════════════════════════════ */
  var STONE = {
    CLARITY: ['FL','IF','VVS1','VVS2','VS1','VS2','SI1','SI2','SI3','I1','I2','I3'],
    COLOR:   ['D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'],
    FLUOR:   ['NONE','FAINT','VERY SLIGHT','SLIGHT','MEDIUM','STRONG','VERY STRONG'],

    RUBRIC: {
      shape:        0.5,
      carat:        1.0,
      clarity:      2.0,
      color:        2.0,
      fluorescence: 0.5,
      inclusions:   1.0,
      blemishes:    0.5,
      measurements: 1.5,
      proportions:  1.0
    },

    norm: function (v) {
      return String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, ' ');
    },

    /* Strip the descriptive tail so 'I (Tinge)' sits on the D-Z scale as 'I'.
       A fancy-colour answer has no letter grade and is matched as plain text. */
    colorKey: function (v) {
      var s = STONE.norm(v);
      if (!s) return { fancy: false, letter: '', text: '' };
      if (/FANCY|NATURAL|BROWN|GREY|GRAY|YELLOW|PINK|BLUE|GREEN|WHITE/.test(s) && !/^[D-Z](\s|$|\()/.test(s)) {
        return { fancy: true, letter: '', text: s };
      }
      var m = s.match(/^([D-Z])(\s*-\s*([D-Z]))?/);
      if (!m) return { fancy: true, letter: '', text: s };
      return { fancy: false, letter: m[1], text: s };
    },

    /* Marks for an ordinal scale: full on an exact hit, half off one step away. */
    scaleMark: function (scale, truth, given, max) {
      var t = scale.indexOf(STONE.norm(truth));
      var g = scale.indexOf(STONE.norm(given));
      if (t === -1 || g === -1) return STONE.norm(truth) && STONE.norm(truth) === STONE.norm(given) ? max : 0;
      var d = Math.abs(t - g);
      if (d === 0) return max;
      if (d === 1) return Math.max(0, max - 0.5);
      return 0;
    },

    /* Symbol lists (inclusions / blemishes): credit for what was found,
       debited for what was invented. Never below zero. */
    listMark: function (truth, given, max) {
      var split = function (s) {
        return STONE.norm(s).split(/[,;/]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      };
      var T = split(truth), G = split(given);
      if (!T.length) return G.length ? 0 : max;   // sheet says none: answering none is right
      if (!G.length) return 0;
      var hit = 0, wrong = 0;
      G.forEach(function (g) { if (T.indexOf(g) !== -1) hit++; else wrong++; });
      var uniqueHits = 0, seen = {};
      G.forEach(function (g) { if (T.indexOf(g) !== -1 && !seen[g]) { seen[g] = 1; uniqueHits++; } });
      var raw = (uniqueHits / T.length) * max - (wrong * (max / Math.max(T.length, 1)) * 0.5);
      return Math.max(0, Math.round(raw * 4) / 4);   // quarter-mark steps
    },

    numMark: function (truth, given, tol, max) {
      var t = parseFloat(truth), g = parseFloat(given);
      if (isNaN(t)) return 0;
      if (isNaN(g)) return 0;
      var d = Math.abs(t - g);
      if (d <= tol) return max;
      if (d <= tol * 2) return max / 2;
      return 0;
    },

    /* Grade one stone. `stone` is a stone_master row, `ans` the student's form. */
    gradeStone: function (stone, ans) {
      ans = ans || {};
      var R = STONE.RUBRIC;
      var needsMeasure = stone.measurement_required !== false;
      /* A baguette is not measured and has no proportion set, so those
         2.5 marks move onto the two grades the student can actually judge. */
      var clarityMax = R.clarity, colorMax = R.color;
      if (!needsMeasure) { clarityMax += 1.25; colorMax += 1.25; }

      var d = {};
      d.shape = STONE.norm(stone.shape) === STONE.norm(ans.shape) ? R.shape : 0;
      d.carat = STONE.numMark(stone.carat, ans.carat, 0.005, R.carat);
      d.clarity = STONE.scaleMark(STONE.CLARITY, stone.clarity, ans.clarity, clarityMax);

      var tc = STONE.colorKey(stone.color), gc = STONE.colorKey(ans.color);
      if (tc.fancy || gc.fancy) {
        d.color = (tc.text && tc.text === gc.text) ? colorMax : 0;
      } else {
        d.color = STONE.scaleMark(STONE.COLOR, tc.letter, gc.letter, colorMax);
      }

      d.fluorescence = STONE.scaleMark(STONE.FLUOR,
        STONE.norm(stone.fluorescence).replace(/\s*\(.*\)\s*/, ''),
        STONE.norm(ans.fluorescence).replace(/\s*\(.*\)\s*/, ''),
        R.fluorescence);

      d.inclusions = STONE.listMark(stone.inclusions, ans.inclusions, R.inclusions);
      d.blemishes  = STONE.listMark(stone.blemishes,  ans.blemishes,  R.blemishes);

      if (needsMeasure) {
        d.measurements =
            STONE.numMark(stone.dim1, ans.dim1, 0.02, 0.5)
          + STONE.numMark(stone.dim2, ans.dim2, 0.02, 0.5)
          + STONE.numMark(stone.height_mm, ans.height_mm, 0.02, 0.5);
      } else {
        d.measurements = 0;   // marks already moved into clarity/colour above
      }

      d.proportions = !needsMeasure ? 0 : (
          STONE.numMark(stone.total_depth, ans.total_depth, 1.0, 0.25)
        + STONE.numMark(stone.table_pct,   ans.table_pct,   1.0, 0.25)
        + STONE.numMark(stone.crown_angle, ans.crown_angle, 1.0, 0.25)
        + STONE.numMark(stone.pav_depth,   ans.pav_depth,   1.0, 0.25));

      var total = 0;
      Object.keys(d).forEach(function (k) { d[k] = Math.round(d[k] * 100) / 100; total += d[k]; });
      return { breakdown: d, score: Math.round(total * 100) / 100, max: 10 };
    }
  };

  function h_scGetStoneMaster(p, cb) {
    var disc = p.discipline || 'Diamond';
    var qs = 'discipline=eq.' + encodeURIComponent(disc) + '&order=series.asc,stone_no.asc';
    if (p.activeOnly !== 'false') qs += '&active=is.true';
    GET('stone_master', qs, function (e, rows) {
      if (e) { cb(null, { status: 'error', stones: [] }); return; }
      cb(null, { status: 'ok', stones: (rows || []).map(function (s) {
        return {
          id: s.id, stoneNo: s.stone_no, series: s.series, shape: s.shape, carat: s.carat,
          clarity: s.clarity, color: s.color, fluorescence: s.fluorescence,
          inclusions: s.inclusions, blemishes: s.blemishes,
          measurementRequired: s.measurement_required !== false,
          dim1: s.dim1, dim2: s.dim2, heightMm: s.height_mm,
          totalDepth: s.total_depth, tablePct: s.table_pct, avgGirdle: s.avg_girdle,
          crownAngle: s.crown_angle, crownHeight: s.crown_height, pavDepth: s.pav_depth,
          culet: s.culet, pelog: s.pelog, active: s.active !== false
        };
      }) });
    });
  }

  /* Create the challenge: one online_tests row + its stone_challenges row. */
  function h_scCreateChallenge(p, cb) {
    var courseType = String(p.courseType || 'DG').toUpperCase();
    var stones;
    try { stones = typeof p.stones === 'string' ? JSON.parse(p.stones || '[]') : (p.stones || []); }
    catch (err) { cb(null, { status: 'error', reason: 'bad_stones' }); return; }
    if (!stones.length) { cb(null, { status: 'error', reason: 'no_stones' }); return; }

    var expected = courseType === 'PDC' ? 3 : (courseType === 'DG' ? 4 : stones.length);
    if (courseType !== 'CSG' && stones.length !== expected) {
      cb(null, { status: 'error', reason: 'stone_count_mismatch', expected: expected });
      return;
    }

    var batchCodes = p.batchCodes || p.batchCode || '';
    var tid = uniqueId('SC-');
    POST('online_tests', 'on_conflict=test_id', {
      test_id:       tid,
      title:         p.title || (courseType + ' Stone Challenge'),
      test_type:     'Stone Challenge',
      batch_code:    batchCodes.split(',')[0].trim(),
      batch_codes:   batchCodes,
      duration_mins: parseInt(p.durationMins || 0) || 0,   // 0 = open until the session closes
      passing_score: parseInt(p.passingScore || 60) || 60,
      instructions:  p.instructions || '',
      neg_marking:   'No',
      neg_mark_value: 0,
      allow_retake:  'No',
      expiry_mode:   'manual',
      expiry_at:     p.closesAt || null,
      target_students: sanitizeTargetStudents(p.targetStudents),
      status:        'Draft',
      created_by:    p.instructor || '',
      created_at:    nowISO()
    }, function (e1) {
      if (e1) { cb(null, { status: 'error', reason: 'test_create_failed' }); return; }
      var stations = stones.map(function (s, i) {
        return { station: i + 1, stoneId: s.stoneId || s.id, stoneNo: s.stoneNo || s.stone_no || '' };
      });
      POST('stone_challenges', 'on_conflict=test_id', {
        test_id:     tid,
        discipline:  p.discipline || 'Diamond',
        course_type: courseType,
        stone_count: stations.length,
        stations:    stations,
        rubric:      STONE.RUBRIC,
        closes_at:   p.closesAt || null,
        created_by:  p.instructor || '',
        created_at:  nowISO()
      }, function (e2) {
        if (e2) {
          DEL('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function () {});
          cb(null, { status: 'error', reason: 'challenge_create_failed' });
          return;
        }
        cb(null, { status: 'ok', testId: tid, stations: stations });
      });
    });
  }

  /* The student's form. Sends station numbers and stone numbers only —
     never the answer key. */
  function h_scGetChallengeForm(p, cb) {
    var tid = p.testId;
    if (!tid) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function (e1, tests) {
      var test = tests && tests[0];
      if (!test) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      if (test.status !== 'Live' && test.status !== 'Active') { cb(null, { status: 'error', reason: 'test_not_active' }); return; }
      if (test.expiry_at && new Date(test.expiry_at) < new Date()) { cb(null, { status: 'error', reason: 'session_closed' }); return; }
      GET('stone_challenges', 'test_id=eq.' + encodeURIComponent(tid), function (e2, chs) {
        var ch = chs && chs[0];
        if (!ch) { cb(null, { status: 'error', reason: 'challenge_not_found' }); return; }
        var stations = ch.stations || [];
        var ids = stations.map(function (s) { return s.stoneId; }).filter(Boolean);
        var finish = function (meta) {
          GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(p.studentId || ''), function (e4, rs) {
            cb(null, {
              status: 'ok',
              title: test.title,
              courseType: ch.course_type,
              discipline: ch.discipline,
              closesAt: ch.closes_at || test.expiry_at,
              rubric: ch.rubric || STONE.RUBRIC,
              alreadySubmitted: !!(rs && rs.length),
              stations: stations.map(function (s) {
                var m = meta[String(s.stoneId)] || {};
                return {
                  station: s.station,
                  stoneNo: s.stoneNo,
                  measurementRequired: m.measurement_required !== false,
                  shapeHint: m.shape ? undefined : undefined   // nothing revealed
                };
              })
            });
          });
        };
        if (!ids.length) { finish({}); return; }
        GET('stone_master', 'id=in.(' + ids.join(',') + ')&select=id,measurement_required', function (e3, rows) {
          var meta = {};
          (rows || []).forEach(function (r) { meta[String(r.id)] = r; });
          finish(meta);
        });
      });
    });
  }

  /* Grade and store. answers = { "1": {shape,carat,...}, "2": {...} } keyed by station. */
  function h_scSubmitChallenge(p, cb) {
    var tid = p.testId, sid = p.studentId;
    if (!tid || !sid) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    var answers;
    try { answers = typeof p.answers === 'string' ? JSON.parse(p.answers || '{}') : (p.answers || {}); }
    catch (err) { cb(null, { status: 'error', reason: 'bad_answers' }); return; }

    GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function (e1, tests) {
      var test = tests && tests[0];
      if (!test) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      if (test.status !== 'Live' && test.status !== 'Active') { cb(null, { status: 'error', reason: 'test_not_active' }); return; }
      if (test.expiry_at && new Date(test.expiry_at) < new Date() && p.submitType !== 'auto') {
        cb(null, { status: 'error', reason: 'session_closed' }); return;
      }
      GET('stone_challenges', 'test_id=eq.' + encodeURIComponent(tid), function (e2, chs) {
        var ch = chs && chs[0];
        if (!ch) { cb(null, { status: 'error', reason: 'challenge_not_found' }); return; }
        GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid), function (eX, existing) {
          if (existing && existing.length && test.allow_retake !== 'Yes') {
            cb(null, { status: 'error', reason: 'already_submitted' }); return;
          }
          var stations = ch.stations || [];
          var ids = stations.map(function (s) { return s.stoneId; }).filter(Boolean);
          if (!ids.length) { cb(null, { status: 'error', reason: 'no_stones' }); return; }
          GET('stone_master', 'id=in.(' + ids.join(',') + ')', function (e3, rows) {
            var byId = {};
            (rows || []).forEach(function (r) { byId[String(r.id)] = r; });
            var perStation = {}, score = 0, total = 0;
            stations.forEach(function (st) {
              var stone = byId[String(st.stoneId)];
              if (!stone) return;
              var g = STONE.gradeStone(stone, answers[String(st.station)] || {});
              perStation[String(st.station)] = {
                stoneNo: st.stoneNo, score: g.score, max: g.max, breakdown: g.breakdown
              };
              score += g.score; total += g.max;
            });
            score = Math.round(score * 100) / 100;
            var pct = total > 0 ? Math.round((score / total) * 100) : 0;
            var passing = test.passing_score || 60;
            POST('test_responses', 'on_conflict=test_id,student_id', {
              test_id: tid, student_id: sid, batch_code: p.batchCode || test.batch_code || '',
              answers: { stations: answers, marks: perStation },
              score: score, total_marks: total, percentage: pct,
              result: pct >= passing ? 'Pass' : 'Fail',
              submit_type: p.submitType || 'manual',
              submitted_at: nowISO()
            }, function (e4) {
              cb(null, e4 ? { status: 'error', reason: String(e4) }
                          : { status: 'ok', score: score, totalMarks: total, percentage: pct,
                              result: pct >= passing ? 'Pass' : 'Fail', marks: perStation });
            });
          });
        });
      });
    });
  }

  /* Instructor view: the answer key plus every student's per-criterion marks. */
  function h_scGetChallengeResults(p, cb) {
    var tid = p.testId;
    if (!tid) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    GET('stone_challenges', 'test_id=eq.' + encodeURIComponent(tid), function (e1, chs) {
      var ch = chs && chs[0];
      if (!ch) { cb(null, { status: 'error', reason: 'challenge_not_found' }); return; }
      var stations = ch.stations || [];
      var ids = stations.map(function (s) { return s.stoneId; }).filter(Boolean);
      GET('stone_master', ids.length ? 'id=in.(' + ids.join(',') + ')' : 'id=is.null', function (e2, srows) {
        var byId = {};
        (srows || []).forEach(function (r) { byId[String(r.id)] = r; });
        var key = stations.map(function (st) {
          var s = byId[String(st.stoneId)] || {};
          return {
            station: st.station, stoneNo: st.stoneNo, shape: s.shape, carat: s.carat,
            clarity: s.clarity, color: s.color, fluorescence: s.fluorescence,
            inclusions: s.inclusions, blemishes: s.blemishes,
            measurementRequired: s.measurement_required !== false,
            dim1: s.dim1, dim2: s.dim2, heightMm: s.height_mm,
            totalDepth: s.total_depth, tablePct: s.table_pct,
            crownAngle: s.crown_angle, pavDepth: s.pav_depth
          };
        });
        GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&order=score.desc', function (e3, rrows) {
          var responses = rrows || [];
          var sids = responses.map(function (r) { return r.student_id; }).filter(Boolean);
          var emit = function (nameMap) {
            cb(null, {
              status: 'ok', courseType: ch.course_type, discipline: ch.discipline,
              stoneCount: ch.stone_count, closesAt: ch.closes_at, key: key,
              results: responses.map(function (r) {
                var a = r.answers || {};
                return {
                  studentId: r.student_id, studentName: nameMap[r.student_id] || r.student_id,
                  score: r.score, totalMarks: r.total_marks, percentage: r.percentage,
                  result: r.result, submittedAt: r.submitted_at,
                  marks: a.marks || {}, given: a.stations || {}
                };
              })
            });
          };
          if (!sids.length) { emit({}); return; }
          GET('students', 'student_id=in.(' + sids.map(function (x) { return '"' + String(x).replace(/"/g, '') + '"'; }).join(',') + ')&select=student_id,name', function (e4, st) {
            var nm = {};
            (st || []).forEach(function (s) { nm[s.student_id] = s.name; });
            emit(nm);
          });
        });
      });
    });
  }

  /* Correct a stone in the master (typo in the sheet, re-measured stone, retire one). */
  function h_scUpdateStone(p, cb) {
    if (!p.stoneId) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    var map = {
      shape: 'shape', carat: 'carat', clarity: 'clarity', color: 'color',
      fluorescence: 'fluorescence', inclusions: 'inclusions', blemishes: 'blemishes',
      dim1: 'dim1', dim2: 'dim2', heightMm: 'height_mm', totalDepth: 'total_depth',
      tablePct: 'table_pct', avgGirdle: 'avg_girdle', crownAngle: 'crown_angle',
      crownHeight: 'crown_height', pavDepth: 'pav_depth', culet: 'culet',
      pelog: 'pelog', notes: 'notes'
    };
    var patch = {};
    Object.keys(map).forEach(function (k) {
      if (p[k] !== undefined && p[k] !== null && p[k] !== '') {
        var col = map[k];
        patch[col] = ['carat','dim1','dim2','height_mm','total_depth','table_pct','avg_girdle','crown_angle','crown_height','pav_depth'].indexOf(col) !== -1
          ? (parseFloat(p[k]) || null) : String(p[k]).trim();
      }
    });
    if (p.active !== undefined) patch.active = (p.active === true || p.active === 'true');
    if (p.measurementRequired !== undefined) patch.measurement_required = (p.measurementRequired === true || p.measurementRequired === 'true');
    if (!Object.keys(patch).length) { cb(null, { status: 'error', reason: 'nothing_to_update' }); return; }
    PATCH('stone_master', 'id=eq.' + encodeURIComponent(p.stoneId), patch, function (e) {
      cb(null, e ? { status: 'error', reason: 'patch_failed' } : { status: 'ok' });
    });
  }

  function h_createOnlineTest(p, cb) {
    var tid = uniqueId('OT-');
    var batchCodes = p.batchCodes || p.batchCode || '';
    var batchCode  = batchCodes.split(',')[0].trim();
    var isNeg = p.negativeMarking === 'true' || p.negativeMarking === 'Yes';
    POST('online_tests', 'on_conflict=test_id', {
      test_id:           tid,
      title:             p.testLabel || p.testName || p.title || '',
      test_type:         p.testType || 'Weekly',
      batch_code:        batchCode,
      batch_codes:       batchCodes,
      duration_mins:     parseInt(p.duration || p.durationMins || 30) || 30,
      neg_marking:       isNeg ? 'Yes' : 'No',
      neg_mark_value:    isNeg ? parseFloat(p.negMarkValue || 0.25) : 0,
      passing_score:     parseInt(p.passingScore || 60) || 60,
      instructions:      p.instructions || '',
      shuffle_questions: p.shuffleQuestions === 'true' ? 'Yes' : 'No',
      allow_retake:      p.allowReattempt === 'true' ? 'Yes' : 'No',
      expiry_mode:       p.expiryMode || 'manual',
      expiry_at:         p.expiryAt || null,
      scheduled_at:      p.activateAt || null,
      target_students:   sanitizeTargetStudents(p.targetStudents),
      status:            'Draft',
      created_by:        p.instructor || '',
      created_at:        nowISO()
    }, function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok', testId: tid });
    });
  }

  /* updateTestSettings */
  function h_updateTestSettings(p, cb) {
    if (!p.testId) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    var patch = {};
    if (p.testLabel)               { patch.title = String(p.testLabel).trim(); }
    if (p.batchCodes)              { patch.batch_codes = p.batchCodes; patch.batch_code = p.batchCodes.split(',')[0].trim(); }
    if (p.duration)                { patch.duration_mins = parseInt(p.duration) || 30; }
    if (p.passingScore !== undefined) { patch.passing_score = parseInt(p.passingScore) || 60; }
    if (p.negativeMarking !== undefined) {
      var isNeg = p.negativeMarking === 'Yes';
      patch.neg_marking = isNeg ? 'Yes' : 'No';
      patch.neg_mark_value = isNeg ? 0.25 : 0;
    }
    if (p.instructions !== undefined) { patch.instructions = p.instructions; }
    PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId) + '&status=eq.Draft', patch, function(e) {
      if (e) { cb(null, { status: 'error', reason: 'patch_failed' }); return; }
      cb(null, { status: 'ok' });
    });
  }

  /* updateAssignmentContent — edit the content of an Assignment/Portfolio Upload row
     (title, instructions, duration). Unlike updateTestSettings this is intentionally NOT
     restricted to Draft — Assignments go Live immediately on creation, so instructors need
     to be able to fix a typo or extend a deadline on one that's already active. Fields that
     only make sense for real MCQ tests (passing score, negative marking, batches) are left
     alone here; use updateTestTargeting to change which students it's assigned to. */
  function h_updateAssignmentContent(p, cb) {
    if (!p.testId) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    var patch = {};
    if (p.testLabel !== undefined)    { patch.title = String(p.testLabel).trim(); }
    if (p.instructions !== undefined) { patch.instructions = p.instructions; }
    if (p.duration !== undefined)     { patch.duration_mins = parseInt(p.duration) || 1; }
    if (!Object.keys(patch).length) { cb(null, { status: 'error', reason: 'nothing_to_update' }); return; }
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId), function(e0, rows) {
      if (e0 || !rows || !rows.length) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      var row = rows[0];
      // If duration changed on an already-Live assignment/portfolio, recompute its
      // expiry so extending/shortening the window actually takes effect for students.
      // (Activated Assignment/Portfolio rows carry status 'Live', not 'Active' — see
      // h_activateTest, which sets 'Live' for every test type including these.)
      if (patch.duration_mins && row.status === 'Live' && row.starts_at) {
        var newExpiry = new Date(new Date(row.starts_at).getTime() + patch.duration_mins * 24 * 60 * 60 * 1000);
        patch.expiry_at = newExpiry.toISOString();
      }
      PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId), patch, function(e) {
        if (e) { cb(null, { status: 'error', reason: 'patch_failed' }); return; }
        cb(null, { status: 'ok' });
      });
    });
  }

  /* updateTestTargeting — change which students a test (of any status) is assigned to.
     Unlike updateTestSettings this is intentionally NOT restricted to Draft tests, since
     its main purpose is letting an instructor correct/narrow the assignment on a test
     that's already Live (e.g. it was meant for one student but shows the whole batch). */
  function h_updateTestTargeting(p, cb) {
    if (!p.testId) { cb(null, { status: 'error', reason: 'missing_params' }); return; }
    PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId),
      { target_students: sanitizeTargetStudents(p.targetStudents) }, function(e) {
        if (e) { cb(null, { status: 'error', reason: 'patch_failed' }); return; }
        cb(null, { status: 'ok' });
      });
  }

  /* activateTest */
  function h_activateTest(p, cb) {
    var now = nowISO();
    var patch = { status: 'Live', starts_at: now };
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId), function(e0, rows) {
      var row = (rows || [])[0];
      // Assignments/Portfolio Uploads express their window as a duration in days rather than
      // an exam duration in minutes — compute the actual due date now, at activation time,
      // so the "Due in Xd Xh" countdown and Due Status badge have something real to show.
      if (row && (row.test_type === 'Assignment' || row.test_type === 'Portfolio Upload')) {
        var days = parseFloat(row.duration_mins) || 1;
        patch.expiry_at = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      }
      PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId), patch, function(e) {
        cb(null, e ? { status: 'error' } : { status: 'ok' });
      });
    });
  }

  /* closeTest */
  function h_closeTest(p, cb) {
    PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(p.testId), {
      status: 'Closed', ends_at: nowISO()
    }, function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  /* releaseResults — also backfills scores for any response missing percentage */
  function h_releaseResults(p, cb) {
    if (!p.testId) { cb(null, { status: 'error', reason: 'missing_testId' }); return; }
    var tid = p.testId;
    var optLetters = ['A','B','C','D'];

    // Step 1: fetch questions + question bank + existing responses + test meta in parallel
    GET('test_questions', 'test_id=eq.' + encodeURIComponent(tid), function(e1, tqs) {
      tqs = tqs || [];
      var qids = tqs.map(function(tq) { return tq.question_id; });
      var qbQuery = qids.length
        ? 'id=in.(' + qids.map(encodeURIComponent).join(',') + ')'
        : 'id=eq.-1'; // no questions edge case
      GET('question_bank', qbQuery, function(e2, qrows) {
        var qMap = {};
        (qrows || []).forEach(function(q) { qMap[String(q.id)] = q; });
        var computedTotalMarks = tqs.reduce(function(sum, tq) {
          var q = qMap[String(tq.question_id)];
          return sum + (q ? parseFloat(q.max_marks || 1) : 1);
        }, 0);

        GET('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function(e3, tests) {
          var passingScore = (tests && tests[0] && tests[0].passing_score) || 60;

          GET('test_responses', 'test_id=eq.' + encodeURIComponent(tid), function(e4, responses) {
            responses = (responses || []).filter(function(r) {
              // Backfill all MCQ-scorable rows on every release/re-release
              // so legacy rows with score>0 but null percentage get fixed too
              return true;
            });

            if (!responses.length) {
              // Nothing to backfill — just flip the flag
              PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(tid), {
                results_released: 'Yes', results_mode: p.resultsMode || 'summary'
              }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
              return;
            }

            // Backfill each response
            var pending = responses.length;
            responses.forEach(function(r) {
              var answers = r.answers || {};
              var autoScore = 0;
              tqs.forEach(function(tq) {
                var q = qMap[String(tq.question_id)];
                if (!q || (q.q_type && q.q_type !== 'MCQ')) return;
                var ca = String(q.correct_ans || '').trim();
                var studentAns = String((answers[String(tq.question_id)] || '')).trim();
                if (!studentAns || !ca) return;
                var isCorrect = mcqIsCorrect(q, studentAns);
                if (isCorrect) autoScore += parseFloat(q.max_marks || 1);
              });
              var totalMarks = computedTotalMarks || 1;
              var pct = Math.round((autoScore / totalMarks) * 100);
              var result = pct >= passingScore ? 'Pass' : 'Fail';

              PATCH('test_responses',
                'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(r.student_id),
                { score: autoScore, total_marks: totalMarks, percentage: pct, result: result },
                function() {
                  pending--;
                  if (pending === 0) {
                    PATCH('online_tests', 'test_id=eq.' + encodeURIComponent(tid), {
                      results_released: 'Yes', results_mode: p.resultsMode || 'summary'
                    }, function(e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
                  }
                }
              );
            });
          });
        });
      });
    });
  }

  /* deleteOnlineTest */
  function h_deleteOnlineTest(p, cb) {
    var tid = p.testId;
    DEL('test_questions', 'test_id=eq.' + encodeURIComponent(tid), function() {
      DEL('test_responses', 'test_id=eq.' + encodeURIComponent(tid), function() {
        DEL('online_tests', 'test_id=eq.' + encodeURIComponent(tid), function(e) {
          cb(null, e ? { status: 'error' } : { status: 'ok' });
        });
      });
    });
  }

  /* duplicateOnlineTest */
  function h_duplicateOnlineTest(p, cb) {
    var srcId = p.testId;
    var newId = 'OT-' + Date.now();
    GET('online_tests', 'test_id=eq.' + encodeURIComponent(srcId), function(e, tests) {
      if (e || !tests || !tests.length) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      var t = tests[0];
      POST('online_tests', 'on_conflict=test_id', {
        test_id: newId, batch_code: t.batch_code, title: t.title + ' (Copy)',
        duration_mins: t.duration_mins, status: 'Draft', created_by: p.instructor || t.created_by, created_at: nowISO()
      }, function(e2) {
        if (e2) { cb(null, { status: 'error' }); return; }
        GET('test_questions', 'test_id=eq.' + encodeURIComponent(srcId), function(e3, tqs) {
          if (e3 || !tqs || !tqs.length) { cb(null, { status: 'ok', testId: newId }); return; }
          var newTqs = tqs.map(function(tq) {
            return { test_id: newId, question_id: tq.question_id, order_no: tq.order_no };
          });
          POST('test_questions', null, newTqs, function() {
            cb(null, { status: 'ok', testId: newId });
          });
        });
      });
    });
  }

  /* ── TEST TEMPLATES ─────────────────────────────────────────────────── */

  /* getTestTemplates — returns templates for this instructor only */
  function h_getTestTemplates(p, cb) {
    var instrFilter = p.instructor ? '&created_by=eq.' + encodeURIComponent(p.instructor) : '';
    GET('online_tests', 'is_template=eq.true' + instrFilter + '&order=template_name.asc', function(e, templates) {
      if (e) { cb(null, { status: 'error', reason: String(e) }); return; }
      templates = templates || [];
      if (!templates.length) { cb(null, { status: 'ok', templates: [] }); return; }
      var tids = templates.map(function(t) { return t.test_id; });
      GET('test_questions', 'test_id=in.(' + tids.map(encodeURIComponent).join(',') + ')', function(e2, tqs) {
        var countMap = {};
        (tqs || []).forEach(function(tq) { countMap[tq.test_id] = (countMap[tq.test_id] || 0) + 1; });
        var out = templates.map(function(t) {
          return {
            testId:        t.test_id,
            templateName:  t.template_name || t.title,
            title:         t.title,
            testType:      t.test_type || 'Weekly',
            durationMins:  t.duration_mins || 60,
            passingScore:  t.passing_score || 60,
            questionCount: countMap[t.test_id] || 0,
            createdBy:     t.created_by,
            createdAt:     t.created_at
          };
        });
        cb(null, { status: 'ok', templates: out });
      });
    });
  }

  /* getBatchPerformanceSummary — read from Supabase (tests → batch codes → enrollments → responses) */
  function h_getBatchPerformanceSummary(p, cb) {
    var instr = String(p.instructor || '').trim();

    // Step 1: Get all non-template tests by this instructor
    GET('online_tests', 'created_by=eq.' + encodeURIComponent(instr) + '&order=created_at.asc', function(e1, allTests) {
      if (e1) { cb(null, { status: 'ok', batches: [] }); return; }
      var tests = (allTests || []).filter(function(t) {
        return t.is_template !== true && t.is_template !== 'true' && !t.is_template;
      });

      // Step 2: Extract unique batch codes from tests
      var batchSet = {};
      tests.forEach(function(t) {
        var codes = String(t.batch_codes || t.batch_code || '').split(',');
        codes.forEach(function(c) {
          c = c.trim();
          if (c) batchSet[c] = true;
        });
      });
      var batchCodes = Object.keys(batchSet).sort();

      if (!batchCodes.length) { cb(null, { status: 'ok', batches: [] }); return; }

      // Step 3: Get responses for all instructor's tests
      var testIds = tests.map(function(t) { return t.test_id; });
      function buildOutput(responses, enrolls, studentMap) {
        var result = batchCodes.map(function(bc) {
          // Tests for this batch, sorted by creation date
          var batchTests = tests.filter(function(t) {
            var codes = String(t.batch_codes || t.batch_code || '').split(',').map(function(c) { return c.trim(); });
            return codes.indexOf(bc) !== -1;
          });

          // Enrolled students for this batch
          var enrolledIds = (enrolls || []).filter(function(e) { return e.batch_code === bc; }).map(function(e) { return e.student_id; });

          // Build per-student weeks data
          var studentsData = enrolledIds.map(function(sid) {
            var s = studentMap[sid] || {};
            var studentName = s.name || s.student_name || sid;
            var weeks = batchTests.map(function(t) {
              var resp = (responses || []).find(function(r) { return r.test_id === t.test_id && r.student_id === sid; });
              if (!resp || resp.percentage === null || resp.percentage === undefined) return { attempted: false, pct: null };
              return { attempted: true, pct: Math.round(Number(resp.percentage)), score: resp.score, totalMarks: resp.total_marks };
            });
            var attempted = weeks.filter(function(w) { return w.attempted; });
            var avgPct = attempted.length ? Math.round(attempted.reduce(function(s, w) { return s + w.pct; }, 0) / attempted.length) : null;
            var trend = '→';
            if (attempted.length >= 2) {
              var lastPct = attempted[attempted.length - 1].pct;
              var prevPct = attempted[attempted.length - 2].pct;
              trend = lastPct > prevPct ? '↑' : lastPct < prevPct ? '↓' : '→';
            }
            return { studentId: sid, studentName: studentName, weeks: weeks, avgPct: avgPct, trend: trend };
          });

          var batchPassCount = studentsData.filter(function(s) { return s.avgPct !== null && s.avgPct >= 60; }).length;
          var attemptedStudents = studentsData.filter(function(s) { return s.avgPct !== null; });
          var batchAvg = attemptedStudents.length ? Math.round(attemptedStudents.reduce(function(s, st) { return s + st.avgPct; }, 0) / attemptedStudents.length) : null;

          return {
            batchCode: bc,
            totalStudents: enrolledIds.length,
            batchAvg: batchAvg,
            batchPassCount: batchPassCount,
            tests: batchTests.map(function(t) {
              return { testId: t.test_id, testLabel: t.title, activatedAt: t.starts_at || t.created_at,
                       createdBy: t.created_by, status: t.status === 'Live' ? 'Active' : (t.status || '') };
            }),
            students: studentsData
          };
        });
        cb(null, { status: 'ok', batches: result });
      }

      // Step 4: Get enrollments for all batch codes
      GET('enrollments', 'batch_code=in.(' + batchCodes.map(encodeURIComponent).join(',') + ')&status=eq.Active&select=student_id,batch_code', function(e2, enrolls) {
        enrolls = enrolls || [];
        var uniqSids = enrolls.map(function(e) { return e.student_id; }).filter(function(v, i, a) { return a.indexOf(v) === i; });

        // Step 5: Get student names
        function withStudents(studentMap) {
          if (!testIds.length) { buildOutput([], enrolls, studentMap); return; }
          GET('test_responses', 'test_id=in.(' + testIds.map(encodeURIComponent).join(',') + ')&select=test_id,student_id,percentage,score,total_marks,result', function(e3, responses) {
            buildOutput(responses || [], enrolls, studentMap);
          });
        }

        if (!uniqSids.length) { withStudents({}); return; }
        GET('students', 'student_id=in.(' + uniqSids.map(encodeURIComponent).join(',') + ')', function(e3, studentRows) {
          var studentMap = {};
          (studentRows || []).forEach(function(s) { studentMap[s.student_id] = s; });
          withStudents(studentMap);
        });
      });
    });
  }

  /* saveTestTemplate — create or update a template (no batch assigned) */
  function h_saveTestTemplate(p, cb) {
    var tid = p.testId || uniqueId('TMPL-');
    var payload = {
      test_id:       tid,
      title:         p.title || p.templateName || 'Untitled Template',
      template_name: p.templateName || p.title || 'Untitled Template',
      test_type:     p.testType || 'Weekly',
      duration_mins: parseInt(p.durationMins || 60, 10),
      passing_score: parseInt(p.passingScore || 60, 10),
      status:        'Draft',
      is_template:   true,
      batch_code:    null,
      batch_codes:   '',
      created_by:    p.instructor || '',
      created_at:    p.testId ? undefined : nowISO()  // only set on create
    };
    // Remove undefined fields
    Object.keys(payload).forEach(function(k) { if (payload[k] === undefined) delete payload[k]; });
    POST('online_tests', 'on_conflict=test_id', payload, function(e) {
      cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok', testId: tid });
    });
  }

  /* deployTemplate — clone a template to one or more batches */
  function h_deployTemplate(p, cb) {
    var srcId = p.testId;
    // batchCodes can be comma-separated string or array
    var batchCodes = Array.isArray(p.batchCodes)
      ? p.batchCodes
      : String(p.batchCodes || p.batchCode || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
    if (!srcId || !batchCodes.length) {
      cb(null, { status: 'error', reason: 'missing_testId_or_batchCodes' }); return;
    }

    GET('online_tests', 'test_id=eq.' + encodeURIComponent(srcId), function(e, tests) {
      if (e || !tests || !tests.length) { cb(null, { status: 'error', reason: 'template_not_found' }); return; }
      var t = tests[0];
      if (t.is_template !== true && t.is_template !== 'true') { cb(null, { status: 'error', reason: 'source_is_not_template' }); return; }
      var newId = uniqueId('OT-');
      var newTest = {
        test_id:          newId,
        title:            t.title,
        template_name:    t.template_name,
        test_type:        t.test_type || 'Weekly',
        duration_mins:    p.durationMins ? parseInt(p.durationMins, 10) : (t.duration_mins || 60),
        passing_score:    p.passingScore ? parseInt(p.passingScore, 10) : (t.passing_score || 60),
        status:           'Draft',
        is_template:      false,           // deployed copy is a real test
        batch_code:       batchCodes[0],
        batch_codes:      batchCodes.join(','),
        results_released: 'No',
        scheduled_at:     p.heldOn || null,
        created_by:       p.instructor || t.created_by,
        created_at:       nowISO()
      };
      POST('online_tests', 'on_conflict=test_id', newTest, function(e2) {
        if (e2) { cb(null, { status: 'error', reason: String(e2) }); return; }
        // Copy test_questions from template
        GET('test_questions', 'test_id=eq.' + encodeURIComponent(srcId), function(e3, tqs) {
          if (e3 || !tqs || !tqs.length) { cb(null, { status: 'ok', testId: newId }); return; }
          var newRows = tqs.map(function(tq) {
            return { test_id: newId, question_id: tq.question_id, order_no: tq.order_no || 1 };
          });
          POST('test_questions', null, newRows, function() {
            cb(null, { status: 'ok', testId: newId, batchCodes: batchCodes });
          });
        });
      });
    });
  }

  /* deleteTestTemplate — remove template and its questions */
  function h_deleteTestTemplate(p, cb) {
    var tid = p.testId;
    if (!tid) { cb(null, { status: 'error', reason: 'missing_testId' }); return; }
    DEL('test_questions', 'test_id=eq.' + encodeURIComponent(tid), function() {
      DEL('online_tests', 'test_id=eq.' + encodeURIComponent(tid) + '&is_template=eq.true', function(e) {
        cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' });
      });
    });
  }

  /* ── END TEST TEMPLATES ──────────────────────────────────────────────── */

  /* saveTestQuestions */
  function h_saveTestQuestions(p, cb) {
    var tid = p.testId;
    var qIds = [];
    try {
      var raw = p.questionIds || '[]';
      if (raw.charAt(0) === '[') {
        qIds = JSON.parse(raw);
      } else if (raw.trim()) {
        qIds = raw.split(',').map(function(s){ return s.trim(); }).filter(Boolean);
      }
    } catch(x) {}
    DEL('test_questions', 'test_id=eq.' + encodeURIComponent(tid), function(e) {
      if (e) { cb(null, { status: 'error' }); return; }
      if (!qIds.length) { cb(null, { status: 'ok' }); return; }
      var rows = qIds.map(function(qid, idx) {
        return { test_id: tid, question_id: qid, order_no: idx + 1 };
      });
      POST('test_questions', null, rows, function(e2) {
        cb(null, e2 ? { status: 'error' } : { status: 'ok' });
      });
    });
  }

  /* removeTestQuestion */
  function h_removeTestQuestion(p, cb) {
    DEL('test_questions', 'test_id=eq.' + encodeURIComponent(p.testId) + '&question_id=eq.' + encodeURIComponent(p.qId), function(e) {
      cb(null, e ? { status: 'error' } : { status: 'ok' });
    });
  }

  /* getTestQuestionsInstructor */
  function h_getTestQuestionsInstructor(p, cb) {
    GET('test_questions', 'test_id=eq.' + encodeURIComponent(p.testId), function(e, tqs) {
      if (e || !tqs || !tqs.length) { cb(null, { status: 'ok', questions: [] }); return; }
      var qids = tqs.map(function(tq) { return tq.question_id; });
      GET('question_bank', 'id=in.(' + qids.join(',') + ')', function(e2, qb) {
        if (e2) { cb(null, { status: 'ok', questions: [] }); return; }
        var questions = (qb || []).map(function(q) {
          return { id: q.id, question: q.question, type: q.q_type || 'MCQ',
            opt1: q.option_a, opt2: q.option_b, opt3: q.option_c, opt4: q.option_d, correctOption: q.correct_ans };
        });
        cb(null, { status: 'ok', questions: questions });
      });
    });
  }

  /* resetStudentAttempt — wipe submission + warnings + start so student can retake */
  async function h_resetStudentAttempt(p, cb) {
    if (!p.instructor) { cb(null, {status:'error', reason:'auth_required'}); return; }
    if (!p.testId || !p.studentId) { cb(null, {status:'error', reason:'missing_params'}); return; }
    var tid = String(p.testId).trim();
    var sid = String(p.studentId).trim();
    function delP(table, qs) {
      return new Promise(function(resolve) {
        DEL(table, qs, function(err) { resolve(!err); });
      });
    }
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) { resolve(err ? [] : (data||[])); });
      });
    }
    try {
      // Count existing resets before we add the new log entry
      var prevResets = await getP('test_warnings',
        'test_id=eq.' + encodeURIComponent(tid) +
        '&student_id=eq.' + encodeURIComponent(sid) +
        '&warning_type=eq.reset');
      var resetCount = prevResets.length + 1;

      // Delete submission, warnings, and start record
      await Promise.all([
        delP('test_responses', 'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid)),
        delP('test_warnings',  'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid)),
        delP('test_starts',    'test_id=eq.' + encodeURIComponent(tid) + '&student_id=eq.' + encodeURIComponent(sid))
      ]);

      // Log the reset event in test_warnings
      await new Promise(function(resolve) {
        POST('test_warnings', '', {
          test_id: tid, student_id: sid,
          warning_type: 'reset',
          count: 1, logged_at: nowISO()
        }, function() { resolve(); });
      });

      cb(null, {status:'ok', deletedRows:1, resetCount:resetCount,
                message:'Attempt reset #' + resetCount + '. Student can now retake the test.'});
    } catch(e) {
      cb(null, {status:'error', reason: e.message || 'unknown'});
    }
  }

  /* getProctorRoom */
  async function h_getProctorRoom(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }
    try {
      var tid = p.testId;
      var testRows = await getP('online_tests', 'test_id=eq.' + encodeURIComponent(tid));
      if (!testRows || !testRows.length) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      var test = testRows[0];

      // Support multi-batch: batch_codes is comma-separated, batch_code is just the first
      var allBatchCodes = (test.batch_codes || test.batch_code || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);

      // Fetch students from all batches, then flatten
      var studentArraysP = resolveStudentsForBatchesPromise(allBatchCodes);

      var [allBatchStudents, starts, responses, warnings] = await Promise.all([
        studentArraysP,
        getP('test_starts', 'test_id=eq.' + encodeURIComponent(tid)),
        getP('test_responses', 'test_id=eq.' + encodeURIComponent(tid)),
        getP('test_warnings', 'test_id=eq.' + encodeURIComponent(tid))
      ]);

      // Narrow down to only the students this test is actually targeted at (mirrors
      // h_getStudentActiveTest's access-control logic) so the Proctor Room can't show
      // the whole batch as "enrolled" when the test was assigned to specific students.
      var targetRaw = String(test.target_students || 'ALL').trim();
      var students = allBatchStudents;
      if (targetRaw && targetRaw !== 'ALL') {
        var allowedIds = targetRaw.replace(/[\[\]"']/g, '').split(',')
          .map(function(x) { return x.trim().toUpperCase(); })
          .filter(function(x) { return x && x !== 'UNDEFINED' && x !== 'NULL'; });
        students = allBatchStudents.filter(function(s) {
          return allowedIds.indexOf(String(s.student_id || '').toUpperCase()) !== -1;
        });
      }

      var startsMap = {};
      starts.forEach(function(s) { startsMap[s.student_id] = s.started_at; });

      var respMap = {};
      responses.forEach(function(r) { respMap[r.student_id] = r.submitted_at; });

      var warnMap = {};
      warnings.forEach(function(w) {
        if (!warnMap[w.student_id]) warnMap[w.student_id] = { count: 0 };
        warnMap[w.student_id].count += (w.count || 1);
      });

      var enrolled = students.map(function(s) {
        return { studentId: s.student_id, studentName: s.name || s.student_id };
      });

      // Build submissions list matching the shape the frontend expects
      var submissions = responses.map(function(r) {
        var student = students.find(function(s){ return s.student_id === r.student_id; }) || {};
        return {
          studentId: r.student_id,
          studentName: student.name || r.student_id,
          submittedAt: r.submitted_at,
          submitType: r.submit_type || 'Manual',
          autoScore: r.auto_score != null ? r.auto_score : null,
          totalScore: r.total_score != null ? r.total_score : null,
          totalMarks: r.total_marks != null ? r.total_marks : null,
          percentage: r.percentage != null ? r.percentage : null,
          result: r.result || null,
          attemptNo: r.attempt_no || 1
        };
      });

      var submittedIds = submissions.map(function(s){ return s.studentId; });
      var pendingCount = enrolled.filter(function(s){ return submittedIds.indexOf(s.studentId) === -1; }).length;

      var room = students.map(function(s) {
        var start = startsMap[s.student_id] || null;
        var submitted = respMap[s.student_id] || null;
        var status = submitted ? 'Submitted' : (start ? 'In Progress' : 'Not Started');
        return {
          studentId: s.student_id, studentName: s.name, status: status,
          startedAt: start, submittedAt: submitted, warnings: warnMap[s.student_id] ? warnMap[s.student_id].count : 0
        };
      });

      cb(null, {
        status: 'ok',
        durationMins: test.duration_mins || 30,
        room: room,
        activeCount: room.filter(function(r){ return r.status === 'In Progress'; }).length,
        // Fields expected by otLoadProctor in instructor-portal.html
        total: enrolled.length,
        submitted: submissions.length,
        pending: pendingCount,
        submissions: submissions,
        warnings: warnMap,
        enrolled: enrolled
      });
    } catch(err) {
      cb(err, null);
    }
  }

  /* getTestResultsSummary */
  async function h_getTestResultsSummary(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) {
          if (err) resolve([]);
          else resolve(data);
        });
      });
    }
    try {
      var tid = p.testId;
      var testRows = await getP('online_tests', 'test_id=eq.' + encodeURIComponent(tid));
      if (!testRows || !testRows.length) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      var test = testRows[0];

      // Support multi-batch: batch_codes is comma-separated, batch_code is just the first
      var allBatchCodes = (test.batch_codes || test.batch_code || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);

      // Fetch students from ALL batches in parallel
      var students = await resolveStudentsForBatchesPromise(allBatchCodes);

      var rawResponses = await getP('test_responses', 'test_id=eq.' + encodeURIComponent(tid));

      var studentMap = {};
      students.forEach(function(s) { studentMap[s.student_id] = s; });

      // Fetch question bank for on-the-fly scoring of legacy submissions (no total_marks stored)
      var tqs = await getP('test_questions', 'test_id=eq.' + encodeURIComponent(tid));
      var qids = (tqs || []).map(function(tq) { return tq.question_id; });
      var qbRows = qids.length ? await getP('question_bank', 'id=in.(' + qids.map(encodeURIComponent).join(',') + ')') : [];
      var qMap = {};
      (qbRows || []).forEach(function(q) { qMap[String(q.id)] = q; });

      // Compute total_marks from question bank
      var optLetters = ['A','B','C','D'];
      var computedTotalMarks = 0;
      (tqs || []).forEach(function(tq) {
        var q = qMap[String(tq.question_id)];
        computedTotalMarks += q ? parseFloat(q.max_marks || 1) : 1;
      });

      function deriveScore(answers) {
        // Re-compute MCQ score from stored answers + correct_ans
        var s = 0;
        (tqs || []).forEach(function(tq) {
          var q = qMap[String(tq.question_id)];
          if (!q || (q.q_type && q.q_type !== 'MCQ')) return;
          var ca = String(q.correct_ans || '').trim();
          var studentAns = String((answers || {})[String(tq.question_id)] || '').trim();
          if (!studentAns || !ca) return;
          var isCorrect = mcqIsCorrect(q, studentAns);
          if (isCorrect) s += parseFloat(q.max_marks || 1);
        });
        return s;
      }

      // Build responses array with all fields the frontend expects
      var responses = rawResponses.map(function(r) {
        var student = studentMap[r.student_id] || {};
        var storedTotalMarks = r.total_marks != null ? r.total_marks : null;
        var totalMarks = storedTotalMarks != null ? storedTotalMarks : computedTotalMarks;

        // Score: prefer stored total_score/score, fall back to re-deriving from answers
        var storedScore = r.total_score != null ? r.total_score : (r.auto_score != null ? r.auto_score : r.score);
        var effectiveScore = (storedScore != null && storedScore > 0) ? storedScore : deriveScore(r.answers);

        var pct = r.percentage != null ? r.percentage
                : (totalMarks > 0 ? Math.round((effectiveScore / totalMarks) * 100) : null);
        var result = r.result || (pct != null ? (pct >= (test.passing_score || 60) ? 'Pass' : 'Fail') : null);
        return {
          studentId:   r.student_id,
          studentName: student.name || r.student_id,
          totalScore:  effectiveScore,
          totalMarks:  totalMarks || null,
          percentage:  pct,
          result:      result,
          submittedAt: r.submitted_at,
          submitType:  r.submit_type || 'Manual',
          attemptNo:   r.attempt_no || 1
        };
      });

      // Add non-submitters so every enrolled student appears in the table
      var submittedIds = new Set(responses.map(function(r){ return String(r.studentId); }));
      var targetStudents = String(test.target_students || 'ALL').trim();
      students.forEach(function(s) {
        var sid = String(s.student_id || '');
        if (submittedIds.has(sid)) return;
        // If test was targeted to specific students, skip those not in target list
        if (targetStudents !== 'ALL' && targetStudents !== '') {
          var allowed = targetStudents.replace(/[\[\]"']/g,'').split(',').map(function(x){ return x.trim().toUpperCase(); });
          if (allowed.indexOf(sid.toUpperCase()) === -1) return;
        }
        responses.push({
          studentId:   sid,
          studentName: s.name || sid,
          totalScore:  null,
          totalMarks:  computedTotalMarks || null,
          percentage:  null,
          result:      'Not Submitted',
          submittedAt: null,
          submitType:  '—',
          attemptNo:   null
        });
      });

      // Sort: submitted first (by submitted_at desc), then not-submitted alphabetically
      responses.sort(function(a, b) {
        if (a.result === 'Not Submitted' && b.result !== 'Not Submitted') return 1;
        if (b.result === 'Not Submitted' && a.result !== 'Not Submitted') return -1;
        if (a.result === 'Not Submitted' && b.result === 'Not Submitted') return (a.studentName||'').localeCompare(b.studentName||'');
        return new Date(b.submittedAt||0) - new Date(a.submittedAt||0);
      });

      // Aggregate stats
      var passed = responses.filter(function(r){ return r.result === 'Pass'; }).length;
      var failed = responses.filter(function(r){ return r.result === 'Fail'; }).length;
      var notSubmitted = responses.filter(function(r){ return r.result === 'Not Submitted'; }).length;
      var pcts = responses.map(function(r){ return r.percentage; }).filter(function(v){ return v != null; });
      var avgPercentage = pcts.length ? Math.round(pcts.reduce(function(a,b){ return a+b; }, 0) / pcts.length) : 0;

      cb(null, {
        status: 'ok',
        responses: responses,
        total: students.length,
        submitted: responses.length - notSubmitted,
        passed: passed,
        failed: failed,
        notSubmitted: notSubmitted,
        avgPercentage: avgPercentage,
        summary: responses,
        students: responses
      });
    } catch(err) {
      cb(err, null);
    }
  }

  /* h_getTestQuestionAnalysis — 2026-08-12, per instruction: "instructor is not able to
     see which question of the student went wrong for the entire batch... one tab where
     they can see which question went wrong in one go like an Excel [grid]".

     Reuses exactly the same data h_getTestResultsSummary already fetches (test_questions
     joined to question_bank for correct_ans, test_responses for each student's raw
     {questionId: answer} map) — this is a pure reporting view, no new data capture. Ships
     RAW answers + correct_ans to the instructor frontend (rather than pre-computing
     correct/incorrect server-side) so the grid, the per-question % correct footer, and the
     distractor breakdown (which wrong option students actually picked) can all be derived
     client-side from one payload without extra round-trips. Descriptive/Portfolio
     questions are excluded — they have no machine-checkable right answer. */
  async function h_getTestQuestionAnalysis(p, cb) {
    function getP(table, qs) {
      return new Promise(function(resolve) {
        GET(table, qs, function(err, data) { resolve(err ? [] : data); });
      });
    }
    try {
      var tid = p.testId;
      if (!tid) { cb(null, { status: 'error', reason: 'missing_testId' }); return; }
      var testRows = await getP('online_tests', 'test_id=eq.' + encodeURIComponent(tid));
      if (!testRows || !testRows.length) { cb(null, { status: 'error', reason: 'test_not_found' }); return; }
      var test = testRows[0];

      var allBatchCodes = (test.batch_codes || test.batch_code || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
      var students = await resolveStudentsForBatchesPromise(allBatchCodes);

      var tqs = await getP('test_questions', 'test_id=eq.' + encodeURIComponent(tid) + '&order=order_no.asc');
      var qids = (tqs || []).map(function(tq) { return tq.question_id; });
      var qbRows = qids.length ? await getP('question_bank', 'id=in.(' + qids.map(encodeURIComponent).join(',') + ')') : [];
      var qMap = {};
      (qbRows || []).forEach(function(q) { qMap[String(q.id)] = q; });

      // MCQ only, in the order they appear on the test — Descriptive/Portfolio questions
      // have no correct_ans to grade against, so they don't belong in a right/wrong grid.
      var questions = (tqs || [])
        .map(function(tq, i) {
          var q = qMap[String(tq.question_id)];
          if (!q || (q.q_type && q.q_type !== 'MCQ')) return null;
          return {
            questionId: String(tq.question_id),
            orderNo:    tq.order_no || (i + 1),
            question:   q.question || '',
            topic:      q.topic || '',
            optionA:    q.option_a || '', optionB: q.option_b || '',
            optionC:    q.option_c || '', optionD: q.option_d || '',
            correctAns: String(q.correct_ans || '').trim(),
            maxMarks:   parseFloat(q.max_marks || 1)
          };
        })
        .filter(Boolean)
        .sort(function(a, b) { return a.orderNo - b.orderNo; });

      var skippedNonMCQ = (tqs || []).length - questions.length;

      var rawResponses = await getP('test_responses', 'test_id=eq.' + encodeURIComponent(tid));
      var studentMap = {};
      students.forEach(function(s) { studentMap[s.student_id] = s; });

      var respondedIds = new Set((rawResponses || []).map(function(r) { return String(r.student_id); }));
      var targetStudents = String(test.target_students || 'ALL').trim();
      var allowedList = null;
      if (targetStudents !== 'ALL' && targetStudents !== '') {
        allowedList = targetStudents.replace(/[\[\]"']/g, '').split(',').map(function(x) { return x.trim().toUpperCase(); });
      }

      var studentRows = (rawResponses || []).map(function(r) {
        var s = studentMap[r.student_id] || {};
        return {
          studentId:   r.student_id,
          studentName: s.name || r.student_id,
          submitted:   true,
          submittedAt: r.submitted_at,
          answers:     r.answers || {}
        };
      });
      students.forEach(function(s) {
        var sid = String(s.student_id || '');
        if (respondedIds.has(sid)) return;
        if (allowedList && allowedList.indexOf(sid.toUpperCase()) === -1) return;
        studentRows.push({ studentId: sid, studentName: s.name || sid, submitted: false, submittedAt: null, answers: {} });
      });
      studentRows.sort(function(a, b) { return (a.studentName || '').localeCompare(b.studentName || ''); });

      cb(null, {
        status: 'ok',
        test: { testId: tid, title: test.title || tid, batchCodes: allBatchCodes, skippedNonMCQ: skippedNonMCQ },
        questions: questions,
        students: studentRows
      });
    } catch (err) {
      cb(err, null);
    }
  }

  /* ══════════════════════════════════════════════════════════════
     TRAY HUB — Supabase-backed (migrated off Google Sheets/Apps Script).
     Tables: tray_registry, tray_bookings, tray_notifications,
             tray_weekly_needs, tray_history (see supabase/migrations/
             migration_tray_bookings_and_weekly_needs.sql + create_tables.sql).
     Ported 1:1 from backend/gas.js's Tray Hub section — same params,
     same return shapes, same notification routing. gas.js's copy is left
     in place for reference/rollback only; it is no longer called for any
     tray* action (see the switch below).
  ══════════════════════════════════════════════════════════════ */

  var TRAY_CENTRE_ABBR = {'Mumbai':'MUM','Delhi':'DEL','Surat':'SUR','Chennai':'CHN'};

  // Category-specific coordinators per centre — mirrors the front-end
  // CENTRE_CATEGORY_MANAGERS in instructor-portal.html. Colored Stone /
  // Organics at Mumbai are Asmita's, not Amit/Bhavin's — this is what makes
  // tray-movement notifications actually reach her instead of the Diamond team.
  var TRAY_CENTRE_CATEGORY_INSTRUCTORS = {
    'Mumbai': { DM: ['Amit Sidpura','Bhavin Patel'], CS: ['Asmita Saroday'], OR: ['Asmita Saroday'] }
  };
  var TRAY_CENTRE_HOME_INSTRUCTORS = {
    'Mumbai':  ['Amit Sidpura', 'Bhavin Patel'],
    'Delhi':   ['Nishchay Kapoor'],
    'Surat':   ['Khorehmand Kasad'],
    'Chennai': ['Sharoon Joy']
  };
  function trayCategoryInstructors(centre, category) {
    var byCat = TRAY_CENTRE_CATEGORY_INSTRUCTORS[centre];
    if (byCat && category && byCat[category]) return byCat[category];
    return TRAY_CENTRE_HOME_INSTRUCTORS[centre] || [];
  }

  var TRAY_CATALOGUE = {
    DM: {
      'MS1': {name:'Master Set 1',          weekUsage:'Week 2–6'},
      'MS2': {name:'Master Set 2',          weekUsage:'Week 2–6'},
      'MS' : {name:'Master Set',            weekUsage:'Week 2–6'},
      'RI1': {name:'Regular Inventory 1',   weekUsage:'Week 2–6'},
      'RI2': {name:'Regular Inventory 2',   weekUsage:'Week 2–6'},
      'FS' : {name:'Fancy Shapes',          weekUsage:'Week 4'},
      'IM' : {name:'Imitation',             weekUsage:'Week 4'},
      'WT' : {name:'Weekly Test',           weekUsage:'Week 3–4–5'},
      'FT' : {name:'Final Test',            weekUsage:'Week 6'},
      'LG1': {name:'Lab Grown 1',           weekUsage:'Week 4–5–6'},
      'LG2': {name:'Lab Grown 2',           weekUsage:'Week 4–5–6'},
      'DS' : {name:'Diamond Sorting',       weekUsage:'Week 5'},
      'MJ' : {name:'Mounted Jewelry',       weekUsage:'Week 5'},
      'RD1': {name:'Rough Diamonds 1',      weekUsage:'Week 1'},
      'RD2': {name:'Rough Diamonds 2',      weekUsage:'Week 1'},
      'RD3': {name:'Rough Diamonds 3',      weekUsage:'Week 1'}
    },
    CS: {
      'OPI' : {name:'Optical Properties & Instruments', weekUsage:''},
      'OPI2': {name:'Optical Properties & Instruments 2', weekUsage:''},
      'INI' : {name:'Instruments & Inclusions',          weekUsage:''},
      'INI2': {name:'Instruments & Inclusions 2',        weekUsage:''},
      'RES' : {name:'Natural RES (Ruby·Emerald·Sapphire)',weekUsage:''},
      'TRT' : {name:'Treatments',                        weekUsage:''},
      'SYN' : {name:'Synthetics',                        weekUsage:''},
      'GR1' : {name:'Group 1 (Garnet·Opal·Lapis)',       weekUsage:''},
      'GR2' : {name:'Group 2 (Tourmaline·Topaz·Peridot)',weekUsage:''},
      'GR3' : {name:'Group 3 (Feldspar·Jade·Tanzanite)', weekUsage:''},
      'QTZ' : {name:'Quartz',                            weekUsage:''},
      'QTZ1': {name:'Quartz 1 (Amethyst·Smoky·Citrine)', weekUsage:''},
      'QTZ2': {name:'Quartz 2 (Agate·Chalcedony·Onyx)',  weekUsage:''},
      'PRC' : {name:'Practice',                          weekUsage:''},
      'PRC2': {name:'Practice 2',                        weekUsage:''},
      'EXA' : {name:'Test Series A (A1-A11)',            weekUsage:''},
      'EXB' : {name:'Test Series B (B1-B11)',            weekUsage:''},
      'EXC' : {name:'Test Series C (C1-C11)',            weekUsage:''},
      'EXD' : {name:'Test Series D (D1-D11)',            weekUsage:''},
      'EXE' : {name:'Test Series E (E1-E11)',            weekUsage:''}
    },
    OR: {
      'OR1': {name:'Organics 1 (Amber·Coral·Pearl)', weekUsage:''},
      'OR2': {name:'Organics 2',                     weekUsage:''}
    }
  };

  var TRAY_CENTRE_SETS = {
    'Mumbai': [
      ['DM', '01', 'MS1', 57], ['DM', '02', 'RI1', 57], ['DM', '03', 'RI2', 57],
      ['DM', '04', 'FS', 25], ['DM', '05', 'IM', 25], ['DM', '06', 'WT', 25],
      ['DM', '07', 'FT', 25], ['DM', '08', 'LG1', 25], ['DM', '09', 'LG2', 25],
      ['DM', '10', 'DS', 25], ['DM', '11', 'MJ', 25], ['DM', '12', 'RD1', 25],
      ['DM', '13', 'RD2', 25], ['DM', '14', 'RD3', 25], ['DM', '15', 'MS2', 57],
      ['CS', '01', 'OPI', 25], ['CS', '12', 'OPI', 25],
      ['CS', '02', 'INI', 25], ['CS', '13', 'INI', 25],
      ['CS', '03', 'RES', 25], ['CS', '14', 'RES', 25],
      ['CS', '04', 'TRT', 25], ['CS', '15', 'TRT', 25],
      ['CS', '05', 'SYN', 25], ['CS', '16', 'SYN', 25],
      ['CS', '06', 'GR1', 25], ['CS', '17', 'GR1', 25],
      ['CS', '07', 'GR2', 25], ['CS', '18', 'GR2', 25],
      ['CS', '08', 'QTZ', 25], ['CS', '19', 'QTZ', 25],
      ['CS', '09', 'GR3', 25], ['CS', '20', 'GR3', 25],
      ['CS', '10', 'PRC', 25], ['CS', '21', 'PRC', 25],
      ['CS', '11', 'PRC', 25], ['CS', '22', 'PRC', 25],
      ['CS', '23', 'PRC', 25],
      ['CS', 'EX1', 'EXA', 11], ['CS', 'EX2', 'EXB', 11],
      ['CS', 'EX3', 'EXC', 11], ['CS', 'EX4', 'EXD', 11],
      ['CS', 'EX5', 'EXE', 11],
      ['OR', '01', 'OR1', 25], ['OR', '02', 'OR2', 25]
    ],
    'Delhi': [
      ['DM','MS',57],['DM','RI1',57],['DM','RI2',57],['DM','FS',25],
      ['DM','IM',25],['DM','WT',25],['DM','FT',25],['DM','DS',25],['DM','RD1',25],
      ['CS','OPI',17],['CS','SYN',20],['CS','RES',25],['CS','GR1',20],
      ['CS','GR2',25],['CS','QTZ1',25],['CS','QTZ2',25],['CS','PRC',25]
    ],
    'Surat': [
      ['DM','MS',57],['DM','RI1',57],['DM','RI2',57],['DM','FS',25],
      ['DM','IM',25],['DM','WT',25],['DM','FT',25]
    ],
    'Chennai': [
      ['DM','MS',57],['DM','RI1',57]
    ]
  };

  /* ── low-level tray helpers ── */
  function trayAddNotif(toInstructor, type, refId, message) {
    if (!toInstructor) return;
    POST('tray_notifications', null, {
      notif_id: uniqueId('TN-'), to_instructor: toInstructor, type: type,
      booking_id: refId, message: message, read: 'N', created_at: nowISO()
    }, function(){});
  }
  function trayNotifyCoordinators(homeCentre, excludeInstructor, type, refId, message, category) {
    var names = trayCategoryInstructors(homeCentre, category);
    names.forEach(function(name){
      if (name === excludeInstructor) return;
      trayAddNotif(name, type, refId, message);
    });
  }
  // Best-effort "who's at this centre" lookup for incoming-tray pings — falls back to
  // the category coordinator list if no active instructor rows are found.
  function trayInstructorsForCentre(centre, cb) {
    if (!centre) { cb([]); return; }
    GET('users_public', 'role=eq.Instructor&is_active=eq.true&select=name,centres', function(e, rows) {
      var list = [];
      (rows||[]).forEach(function(r) {
        var centres = String(r.centres||'').split(',').map(function(c){ return c.trim().toUpperCase(); });
        if (centres.indexOf(String(centre).toUpperCase().trim()) !== -1 && list.indexOf(r.name) === -1) list.push(r.name);
      });
      if (!list.length) list = (TRAY_CENTRE_HOME_INSTRUCTORS[centre] || []).slice();
      cb(list);
    });
  }
  // Closes any open SENT/RECEIVED/IN_USE leg for a tray when it comes back HOME.
  function trayCloseOpenHistoryLeg(trayId, cb) {
    GET('tray_history', 'tray_id=eq.' + encodeURIComponent(trayId) + '&status=in.(SENT,RECEIVED,IN_USE)', function(e, rows) {
      if (e || !rows || !rows.length) { cb(); return; }
      var today = todayYMD();
      var done = 0;
      rows.forEach(function(r) {
        PATCH('tray_history', 'history_id=eq.' + encodeURIComponent(r.history_id), {actual_received: today, status: 'RETURNED'}, function(){
          done++; if (done === rows.length) cb();
        });
      });
    });
  }

  /* ── trayRegister ── p: {category|type, topicCode, centre, instructor, stoneCount, notes?} ── */
  function h_trayRegister(p, cb) {
    var cat, code;
    if (p.category && p.topicCode) { cat = p.category; code = p.topicCode; }
    else if (p.type) {
      cat = (p.type === 'Diamond') ? 'DM' : (p.type === 'Organics' ? 'OR' : 'CS');
      code = p.topicCode || (p.trayNumber ? 'T'+p.trayNumber : 'MISC');
    } else { cb(null, {status:'error', message:'Missing category/topicCode'}); return; }
    if (!p.centre || !p.instructor) { cb(null, {status:'error', message:'Missing centre or instructor'}); return; }
    var count = parseInt(p.stoneCount) || 0;
    if (count < 1) { cb(null, {status:'error', message:'Stone count must be > 0'}); return; }
    var abbr = TRAY_CENTRE_ABBR[p.centre] || p.centre.substring(0,3).toUpperCase();
    var id = abbr + '-' + cat + '-' + code;
    GET('tray_registry', 'select=tray_id&tray_id=eq.' + encodeURIComponent(id), function(e, rows) {
      if (rows && rows.length) { cb(null, {status:'error', message:'Tray '+id+' is already registered'}); return; }
      var catObj = TRAY_CATALOGUE[cat] || {};
      var info = catObj[code] || {name: code, weekUsage: ''};
      POST('tray_registry', null, {
        tray_id: id, category: cat, topic_code: code, topic_name: info.name,
        home_centre: p.centre, home_instructor: p.instructor, stone_count: count,
        week_usage: info.weekUsage, location_status: 'HOME', current_centre: p.centre,
        expected_return: null, registered_at: nowISO(), notes: p.notes || ''
      }, function(e2) {
        cb(null, e2 ? {status:'error', message:String(e2)} : {status:'ok', trayId: id});
      });
    });
  }

  /* ── trayBulkSeed ── p: {filterCentre?, filterCategory?} ── */
  function h_trayBulkSeed(p, cb) {
    p = p || {};
    var filterCentre = p.filterCentre || '';
    var filterCategory = p.filterCategory || '';
    GET('tray_registry', 'select=tray_id,category,home_centre', function(e, allRows) {
      allRows = allRows || [];
      var toDelete = [];
      allRows.forEach(function(r) {
        var shouldClear = false;
        if (filterCentre) {
          if (r.home_centre === filterCentre && (!filterCategory || r.category === filterCategory)) shouldClear = true;
        } else if ((r.home_centre === 'Mumbai' || String(r.tray_id||'').endsWith('-DM-MS')) && (!filterCategory || r.category === filterCategory)) {
          shouldClear = true;
        }
        if (shouldClear) toDelete.push(r.tray_id);
      });
      function afterClear() {
        GET('tray_registry', 'select=tray_id', function(e2, existingRows) {
          var existing = (existingRows||[]).map(function(r){ return r.tray_id; });
          var toInsert = [];
          var seeded = 0, skipped = 0;
          var now = nowISO();
          Object.keys(TRAY_CENTRE_SETS).forEach(function(centre) {
            if (filterCentre && filterCentre !== centre) return;
            var abbr = TRAY_CENTRE_ABBR[centre] || centre.substring(0,3).toUpperCase();
            TRAY_CENTRE_SETS[centre].forEach(function(entry) {
              var cat, code, stones, id, homeInstructor = '';
              if (entry.length === 4) {
                cat = entry[0]; var trayNo = entry[1]; code = entry[2]; stones = entry[3];
                var trayStr = String(trayNo);
                id = trayStr.indexOf('EX') === 0 ? (abbr+'-'+cat+'-T-'+trayStr) : (abbr+'-'+cat+'-T'+trayStr);
              } else {
                cat = entry[0]; code = entry[1]; stones = entry[2]; id = abbr+'-'+cat+'-'+code;
              }
              if (filterCategory && filterCategory !== cat) return;
              if (centre === 'Mumbai') {
                if (cat === 'CS' || cat === 'OR') homeInstructor = 'Asmita Saroday';
                else if (cat === 'DM') homeInstructor = 'Amit / Bhavin';
              }
              if (existing.indexOf(id) !== -1) { skipped++; return; }
              var catObj = TRAY_CATALOGUE[cat] || {};
              var info = catObj[code] || {name: code, weekUsage: ''};
              toInsert.push({
                tray_id: id, category: cat, topic_code: code, topic_name: info.name,
                home_centre: centre, home_instructor: homeInstructor, stone_count: stones,
                week_usage: info.weekUsage, location_status: 'UNCONFIRMED', current_centre: centre,
                expected_return: null, registered_at: now, notes: 'Bulk seeded'
              });
              existing.push(id);
              seeded++;
            });
          });
          if (!toInsert.length) { cb(null, {status:'ok', seeded:0, skipped:skipped}); return; }
          POST('tray_registry', null, toInsert, function(e3) {
            cb(null, e3 ? {status:'error', message:String(e3)} : {status:'ok', seeded:seeded, skipped:skipped});
          });
        });
      }
      if (toDelete.length) DEL('tray_registry', 'tray_id=in.(' + toDelete.map(encodeURIComponent).join(',') + ')', function(){ afterClear(); });
      else afterClear();
    });
  }

  /* ── trayGetBoard ── aggregated matrix: per centre x type -> {total, free, engaged, trays[]} ── */
  function h_trayGetBoard(p, cb) {
    GET('tray_registry', 'select=*', function(e1, regRows) {
      if (e1) { cb(null, {status:'error', message:String(e1)}); return; }
      GET('tray_bookings', 'status=in.(pending,active,returning)&select=*', function(e2, bookRows) {
        if (e2) bookRows = [];
        var now = new Date();
        var activeBookings = {};
        (bookRows||[]).forEach(function(r) {
          activeBookings[r.tray_id] = {
            status: r.status, bookingId: r.booking_id,
            requestingCentre: r.requesting_centre, requestingInstructor: r.requesting_instructor,
            deadline: r.deadline_date ? new Date(r.deadline_date) : null,
            weeksBooked: parseInt(r.weeks_booked)||1
          };
        });
        var centreMap = {};
        (regRows||[]).forEach(function(r) {
          var trayId = r.tray_id;
          var cat = r.category || '';
          var centre = r.home_centre || '';
          if (!centre) return;
          var stones = parseInt(r.stone_count)||0;
          var locStatus = r.location_status || 'UNCONFIRMED';
          var currentCtr = r.current_centre || centre;
          var expectedReturn = r.expected_return ? String(r.expected_return).split('T')[0] : '';
          var borrowerConfirmed = String(r.borrower_confirmed||'') === 'yes';
          if (!centreMap[centre]) centreMap[centre] = {centre:centre, instructor:r.home_instructor||'', DM:[], CS:[], OR:[]};
          var booking = activeBookings[trayId] || null;
          var trayStatus = 'available';
          var daysLeft = null;
          if (locStatus === 'UNCONFIRMED') trayStatus = 'unconfirmed';
          if (booking) {
            trayStatus = booking.status === 'pending' ? 'requested' : (booking.status === 'returning' ? 'returning' : 'engaged');
            if (booking.deadline) {
              daysLeft = Math.ceil((booking.deadline.getTime() - now.getTime()) / 86400000);
              if (daysLeft < 0) trayStatus = 'overdue';
            }
          }
          var key = (cat === 'DM') ? 'DM' : (cat === 'OR' ? 'OR' : 'CS');
          centreMap[centre][key].push({
            trayId: trayId, category: cat, topicCode: r.topic_code||'', topicName: r.topic_name||'',
            weekUsage: r.week_usage||'', stoneCount: stones, locationStatus: locStatus,
            currentCentre: currentCtr, expectedReturn: expectedReturn, borrowerConfirmed: borrowerConfirmed,
            status: trayStatus,
            requestingCentre: booking ? booking.requestingCentre : null,
            requestingInstructor: booking ? booking.requestingInstructor : null,
            bookingId: booking ? booking.bookingId : null,
            deadline: booking && booking.deadline ? booking.deadline.toISOString().split('T')[0] : null,
            daysLeft: daysLeft
          });
        });
        var centres = Object.keys(centreMap).map(function(k) {
          var c = centreMap[k];
          function summary(trays) {
            return {
              total: trays.length,
              free: trays.filter(function(t){ return t.status==='available'; }).length,
              engaged: trays.filter(function(t){ return ['engaged','overdue','returning'].indexOf(t.status)!==-1; }).length,
              requested: trays.filter(function(t){ return t.status==='requested'; }).length,
              unconfirmed: trays.filter(function(t){ return t.status==='unconfirmed'; }).length,
              trays: trays
            };
          }
          return { centre:c.centre, instructor:c.instructor, diamond:summary(c.DM), coloredStone:summary(c.CS), organics:summary(c.OR) };
        });
        centres.sort(function(a,b){ return a.centre.localeCompare(b.centre); });
        cb(null, {status:'ok', centres:centres});
      });
    });
  }

  /* ── trayGetMine ── p: {centre} ── */
  function h_trayGetMine(p, cb) {
    if (!p.centre) { cb(null, {status:'error', message:'Centre required'}); return; }
    h_trayGetBoard(p, function(e, board) {
      if (e || !board || board.status !== 'ok') { cb(null, board || {status:'error'}); return; }
      var mine = board.centres.filter(function(c){ return c.centre === p.centre; });
      GET('tray_registry', 'select=tray_id&home_centre=eq.' + encodeURIComponent(p.centre), function(e2, regRows) {
        var myTrayIds = (regRows||[]).map(function(r){ return r.tray_id; });
        if (!myTrayIds.length) { cb(null, {status:'ok', myCentreData: mine[0]||null, incomingCount: 0}); return; }
        GET('tray_bookings', 'status=eq.pending&tray_id=in.(' + myTrayIds.map(encodeURIComponent).join(',') + ')', function(e3, bookRows) {
          cb(null, {status:'ok', myCentreData: mine[0]||null, incomingCount: (bookRows||[]).length});
        });
      });
    });
  }

  /* ── trayBook ── p: {trayId, requestingInstructor, requestingCentre, weeksBooked, startDate, batchCode?} ── */
  function h_trayBook(p, cb) {
    if (!p.trayId || !p.requestingInstructor || !p.requestingCentre || !p.weeksBooked) {
      cb(null, {status:'error', message:'Missing required fields'}); return;
    }
    var weeks = parseInt(p.weeksBooked) || 1;
    var startDate = p.startDate ? new Date(p.startDate) : new Date();
    var day = startDate.getDay();
    var diff = (day === 0) ? -6 : 1 - day;
    startDate.setDate(startDate.getDate() + diff);
    startDate.setHours(0,0,0,0);
    var deadline = new Date(startDate.getTime());
    deadline.setDate(deadline.getDate() + (weeks*7) - 1);

    GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Tray not found'}); return; }
      var trayRow = rows[0];
      if ((trayRow.home_centre||'') === p.requestingCentre) { cb(null, {status:'error', message:'Cannot request your own tray'}); return; }
      GET('tray_bookings', 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&status=in.(pending,active,returning)', function(e2, conflicts) {
        if (conflicts && conflicts.length) { cb(null, {status:'error', message:'Tray already has an active booking'}); return; }
        var bookingId = uniqueId('BK-');
        var startYMD = startDate.toISOString().split('T')[0];
        var deadlineYMD = deadline.toISOString().split('T')[0];
        POST('tray_bookings', null, {
          booking_id: bookingId, tray_id: p.trayId, home_centre: trayRow.home_centre,
          requesting_instructor: p.requestingInstructor, requesting_centre: p.requestingCentre,
          weeks_booked: weeks, start_date: startYMD, deadline_date: deadlineYMD,
          status: 'pending', stone_count_on_return: null, reject_reason: '',
          created_at: nowISO(), updated_at: nowISO(), batch_code: p.batchCode || ''
        }, function(e3) {
          if (e3) { cb(null, {status:'error', message:String(e3)}); return; }
          var msg = p.requestingInstructor + ' (' + p.requestingCentre + ') has requested tray ' + p.trayId +
            (p.batchCode ? ' for batch ' + p.batchCode : '') +
            ' for ' + weeks + ' week' + (weeks>1?'s':'') + ' starting ' + startYMD + '.';
          trayAddNotif(trayRow.home_instructor || '', 'request', bookingId, msg);
          cb(null, {status:'ok', bookingId:bookingId, deadline:deadlineYMD});
        });
      });
    });
  }

  /* ── trayRespond ── p: {bookingId, decision:'accept'|'reject', rejectReason?} ── */
  function h_trayRespond(p, cb) {
    if (!p.bookingId || !p.decision) { cb(null, {status:'error', message:'Missing bookingId or decision'}); return; }
    GET('tray_bookings', 'booking_id=eq.' + encodeURIComponent(p.bookingId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Booking not found'}); return; }
      var row = rows[0];
      if (row.status !== 'pending') { cb(null, {status:'error', message:'Booking is no longer pending'}); return; }
      var newStatus = (p.decision === 'accept') ? 'active' : 'rejected';
      PATCH('tray_bookings', 'booking_id=eq.' + encodeURIComponent(p.bookingId), {
        status: newStatus, reject_reason: p.rejectReason || '', updated_at: nowISO()
      }, function(e2) {
        if (e2) { cb(null, {status:'error', message:String(e2)}); return; }
        if (newStatus === 'active') {
          trayAddNotif(row.requesting_instructor, 'accepted', p.bookingId,
            'Your request for tray ' + row.tray_id + ' has been accepted. Return by ' + (row.deadline_date||'') + '.');
        } else {
          trayAddNotif(row.requesting_instructor, 'rejected', p.bookingId,
            'Your request for tray ' + row.tray_id + ' was declined.' + (p.rejectReason ? ' Reason: ' + p.rejectReason : ''));
        }
        cb(null, {status:'ok', newStatus:newStatus});
      });
    });
  }

  /* ── trayMarkReturning ── p: {bookingId, stoneCount} ── */
  function h_trayMarkReturning(p, cb) {
    if (!p.bookingId) { cb(null, {status:'error', message:'bookingId required'}); return; }
    GET('tray_bookings', 'booking_id=eq.' + encodeURIComponent(p.bookingId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Booking not found'}); return; }
      var row = rows[0];
      PATCH('tray_bookings', 'booking_id=eq.' + encodeURIComponent(p.bookingId), {
        status: 'returning', stone_count_on_return: parseInt(p.stoneCount)||0, updated_at: nowISO()
      }, function(e2) {
        if (e2) { cb(null, {status:'error', message:String(e2)}); return; }
        GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(row.tray_id), function(e3, regRows) {
          var homeInstructor = (regRows && regRows.length) ? (regRows[0].home_instructor||row.home_centre) : row.home_centre;
          trayAddNotif(homeInstructor, 'returning', p.bookingId,
            'Tray ' + row.tray_id + ' has been dispatched by ' + row.requesting_instructor + ' (' + row.requesting_centre + '). Stone count declared: ' + (p.stoneCount||'—') + '.');
          cb(null, {status:'ok'});
        });
      });
    });
  }

  /* ── trayConfirmReturn ── p: {bookingId, stoneCount} ── */
  function h_trayConfirmReturn(p, cb) {
    if (!p.bookingId) { cb(null, {status:'error', message:'bookingId required'}); return; }
    GET('tray_bookings', 'booking_id=eq.' + encodeURIComponent(p.bookingId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Booking not found'}); return; }
      var row = rows[0];
      var patch = { status: 'returned', updated_at: nowISO() };
      if (p.stoneCount) patch.stone_count_on_return = parseInt(p.stoneCount);
      PATCH('tray_bookings', 'booking_id=eq.' + encodeURIComponent(p.bookingId), patch, function(e2) {
        if (e2) { cb(null, {status:'error', message:String(e2)}); return; }
        trayAddNotif(row.requesting_instructor, 'confirmed', p.bookingId,
          'Your return of tray ' + row.tray_id + ' has been confirmed by ' + row.home_centre + '. Thank you!');
        cb(null, {status:'ok'});
      });
    });
  }

  /* ── trayConfirmLocation ── p: {trayId, locationStatus, currentCentre, expectedReturn, instructor, borrowerInstructor?} ── */
  function h_trayConfirmLocation(p, cb) {
    if (!p.trayId || !p.locationStatus) { cb(null, {status:'error', message:'Missing trayId or locationStatus'}); return; }
    GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Tray not found: '+p.trayId}); return; }
      var row = rows[0];
      var homeCentre = row.home_centre || '';
      var fromInstructor = p.instructor || row.home_instructor || '';
      var patch = {
        current_centre: p.currentCentre || homeCentre,
        expected_return: p.expectedReturn || null,
        location_status: p.locationStatus,
        borrower_confirmed: '',
        borrower_instructor: p.borrowerInstructor || ''
      };
      if (p.instructor && !row.home_instructor) patch.home_instructor = p.instructor;
      PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), patch, function(e2) {
        if (e2) { cb(null, {status:'error', message:String(e2)}); return; }
        function finish() { cb(null, {status:'ok', trayId:p.trayId}); }
        if (p.locationStatus === 'ON_LOAN') {
          var histId = uniqueId('TH-');
          var today = todayYMD();
          POST('tray_history', null, {
            history_id: histId, tray_id: p.trayId, leg_number: 1,
            from_centre: homeCentre, to_centre: p.currentCentre||'',
            from_instructor: fromInstructor, to_instructor: p.borrowerInstructor||'',
            planned_start: today, planned_end: p.expectedReturn||null,
            actual_sent: today, actual_received: null, status: 'SENT'
          }, function(){});
          trayInstructorsForCentre(p.currentCentre, function(targets) {
            if (p.borrowerInstructor && p.borrowerInstructor.trim() && targets.indexOf(p.borrowerInstructor)===-1) targets.push(p.borrowerInstructor);
            targets.forEach(function(name){
              trayAddNotif(name, 'incoming_tray', histId+':'+p.trayId,
                '📦 Tray '+p.trayId+' is on its way from '+homeCentre+' ('+fromInstructor+').'+(p.expectedReturn?' Expected by '+p.expectedReturn:''));
            });
            trayNotifyCoordinators(homeCentre, fromInstructor, 'tray_dispatched', histId+':'+p.trayId,
              '📤 '+p.trayId+' sent to '+(p.currentCentre||'unknown')+(p.borrowerInstructor?' ('+p.borrowerInstructor+')':''), row.category);
            finish();
          });
        } else if (p.locationStatus === 'IN_USE') {
          var histId2 = uniqueId('TH-');
          var today2 = todayYMD();
          POST('tray_history', null, {
            history_id: histId2, tray_id: p.trayId, leg_number: 0,
            from_centre: homeCentre, to_centre: homeCentre,
            from_instructor: fromInstructor, to_instructor: fromInstructor,
            planned_start: p.startDate||today2, planned_end: p.expectedReturn||null,
            actual_sent: today2, actual_received: null, status: 'IN_USE'
          }, function(){ finish(); });
        } else if (p.locationStatus === 'HOME') {
          trayCloseOpenHistoryLeg(p.trayId, function(){ finish(); });
        } else {
          finish();
        }
      });
    });
  }

  /* ── trayBorrowerConfirm ── p: {trayId, borrowerInstructor, borrowerCentre, expectedReturn?} ── */
  function h_trayBorrowerConfirm(p, cb) {
    if (!p.trayId || !p.borrowerCentre) { cb(null, {status:'error', message:'Missing trayId or borrowerCentre'}); return; }
    GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Tray not found: '+p.trayId}); return; }
      var currentLoc = rows[0].location_status || 'UNCONFIRMED';
      PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), {
        location_status: 'ON_LOAN', current_centre: p.borrowerCentre,
        expected_return: p.expectedReturn || rows[0].expected_return || null,
        borrower_confirmed: 'yes'
      }, function(e2) {
        cb(null, e2 ? {status:'error', message:String(e2)} : {status:'ok', trayId:p.trayId, previousStatus: currentLoc});
      });
    });
  }

  /* ── trayUpdateDetails ── p: {trayId, stoneCount?, notes?, weekUsage?} ── */
  function h_trayUpdateDetails(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    var patch = {};
    if (p.stoneCount !== undefined) patch.stone_count = parseInt(p.stoneCount)||0;
    if (p.weekUsage  !== undefined) patch.week_usage = p.weekUsage;
    if (p.notes      !== undefined) patch.notes = p.notes;
    PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), patch, function(e, updated) {
      if (e) { cb(null, {status:'error', message:String(e)}); return; }
      if (!updated || !updated.length) { cb(null, {status:'error', message:'Tray not found: '+p.trayId}); return; }
      cb(null, {status:'ok', trayId:p.trayId});
    });
  }

  /* ── trayGetWeekPlan ── p: {instructor, centre} — 4-week forward view ── */
  function h_trayGetWeekPlan(p, cb) {
    if (!p.instructor || !p.centre) { cb(null, {status:'error', message:'instructor and centre required'}); return; }
    GET('tray_weekly_needs', 'instructor=eq.' + encodeURIComponent(p.instructor), function(e, needRows) {
      var weeklyNeed = (needRows && needRows.length) ? (parseInt(needRows[0].trays_needed_per_week)||3) : 3;
      GET('tray_registry', 'home_centre=eq.' + encodeURIComponent(p.centre) + '&select=tray_id,category', function(e2, regRows) {
        var homeTrayIds = (regRows||[]).map(function(r){ return r.tray_id; });
        var regTypeById = {};
        (regRows||[]).forEach(function(r){ regTypeById[r.tray_id] = r.category; });
        GET('tray_bookings', 'requesting_instructor=eq.' + encodeURIComponent(p.instructor) + '&status=in.(active,returning)', function(e3, myActive) {
          myActive = myActive || [];
          GET('tray_bookings', 'status=in.(active,returning)&select=tray_id', function(e4, allEngaged) {
            var engagedIds = (allEngaged||[]).map(function(r){ return r.tray_id; });
            var freeHomeTrayIds = homeTrayIds.filter(function(id){ return engagedIds.indexOf(id)===-1; });

            var today = new Date(); today.setHours(0,0,0,0);
            var dayOfWeek = today.getDay();
            var monday = new Date(today);
            monday.setDate(today.getDate() - (dayOfWeek===0?6:dayOfWeek-1));

            var weeks = [];
            for (var w=0; w<4; w++) {
              var wStart = new Date(monday); wStart.setDate(monday.getDate()+w*7);
              var wEnd = new Date(wStart); wEnd.setDate(wStart.getDate()+6);
              wStart.setHours(0,0,0,0); wEnd.setHours(23,59,59,999);

              var weekTrays = myActive.filter(function(r) {
                var sd = r.start_date ? new Date(r.start_date) : null;
                var dd = r.deadline_date ? new Date(r.deadline_date) : null;
                if (!sd || !dd) return false;
                return sd <= wEnd && dd >= wStart;
              }).map(function(r) {
                return {
                  trayId: r.tray_id, type: regTypeById[r.tray_id] || '',
                  from: r.home_centre, deadline: r.deadline_date ? String(r.deadline_date).split('T')[0] : '',
                  status: r.status, bookingId: r.booking_id
                };
              });

              var homeFreeForWeek = freeHomeTrayIds.map(function(id) {
                return { trayId:id, type: regTypeById[id]||'', from:p.centre, deadline:'home', status:'available', bookingId:null };
              });

              var covered = weekTrays.length + homeFreeForWeek.length;
              var coverStatus = covered >= weeklyNeed ? 'ok' : (covered > 0 ? 'partial' : 'empty');

              weeks.push({
                weekNum: w+1, label: w===0 ? 'This Week' : 'Week ' + (w+1),
                startDate: wStart.toISOString().split('T')[0], endDate: wEnd.toISOString().split('T')[0],
                trays: weekTrays, homeFree: homeFreeForWeek, covered: covered, need: weeklyNeed, coverStatus: coverStatus
              });
            }
            cb(null, {status:'ok', weeks:weeks, weeklyNeed:weeklyNeed});
          });
        });
      });
    });
  }

  /* ── traySetWeeklyNeed ── p: {instructor, centre, traysNeeded} ── */
  function h_traySetWeeklyNeed(p, cb) {
    if (!p.instructor || !p.traysNeeded) { cb(null, {status:'error', message:'instructor and traysNeeded required'}); return; }
    PATCH('tray_weekly_needs', 'instructor=eq.' + encodeURIComponent(p.instructor), {
      trays_needed_per_week: parseInt(p.traysNeeded)||3, updated_at: nowISO()
    }, function(e, updated) {
      if (e) { cb(null, {status:'error', message:String(e)}); return; }
      if (updated && updated.length) { cb(null, {status:'ok'}); return; }
      POST('tray_weekly_needs', 'on_conflict=instructor', {
        instructor: p.instructor, centre: p.centre||'', trays_needed_per_week: parseInt(p.traysNeeded)||3, updated_at: nowISO()
      }, function(e2) { cb(null, e2 ? {status:'error', message:String(e2)} : {status:'ok'}); });
    });
  }

  /* ── trayGetNotifications ── p: {instructor} ── */
  function h_trayGetNotifications(p, cb) {
    if (!p.instructor) { cb(null, {status:'ok', notifications:[]}); return; }
    GET('tray_notifications', 'to_instructor=eq.' + encodeURIComponent(p.instructor) + '&read=eq.N&order=created_at.desc', function(e, rows) {
      var list = (rows||[]).map(function(r){
        return {notifId:r.notif_id, type:r.type, bookingId:r.booking_id, message:r.message, createdAt:r.created_at};
      });
      cb(null, {status:'ok', notifications:list});
    });
  }

  /* ── trayMarkNotifRead ── p: {notifId} or {instructor} (marks all) ── */
  function h_trayMarkNotifRead(p, cb) {
    if (p.notifId) {
      PATCH('tray_notifications', 'notif_id=eq.' + encodeURIComponent(p.notifId), {read:'Y'}, function(){ cb(null, {status:'ok'}); });
    } else if (p.instructor) {
      PATCH('tray_notifications', 'to_instructor=eq.' + encodeURIComponent(p.instructor) + '&read=eq.N', {read:'Y'}, function(){ cb(null, {status:'ok'}); });
    } else {
      cb(null, {status:'ok'});
    }
  }

  /* ── trayGetHistory ── p: {trayId?, centre?, instructor?} ── */
  function h_trayGetHistory(p, cb) {
    var qs = 'order=actual_sent.desc,history_id.desc&limit=1000';
    if (p.trayId) qs += '&tray_id=eq.' + encodeURIComponent(p.trayId);
    GET('tray_history', qs, function(e, rows) {
      var filtered = (rows||[]).filter(function(r) {
        if (p.centre && r.from_centre !== p.centre && r.to_centre !== p.centre) return false;
        if (p.instructor && r.from_instructor !== p.instructor && r.to_instructor !== p.instructor) return false;
        return true;
      }).slice(0, 200);
      var history = filtered.map(function(r) {
        return {
          historyId:r.history_id, trayId:r.tray_id, legNumber:parseInt(r.leg_number)||0,
          fromCentre:r.from_centre, toCentre:r.to_centre, fromInstructor:r.from_instructor, toInstructor:r.to_instructor,
          plannedStart: r.planned_start ? String(r.planned_start).split('T')[0] : '',
          plannedEnd: r.planned_end ? String(r.planned_end).split('T')[0] : '',
          actualSent: r.actual_sent ? String(r.actual_sent).split('T')[0] : '',
          actualReceived: r.actual_received ? String(r.actual_received).split('T')[0] : '',
          status: r.status
        };
      });
      cb(null, {status:'ok', history:history});
    });
  }

  /* ── trayGetJourney ── p: {trayId} ── */
  function h_trayGetJourney(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    GET('tray_history', 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&order=leg_number.asc', function(e, rows) {
      var legs = (rows||[]).map(function(r) {
        return {
          historyId:r.history_id, legNumber:parseInt(r.leg_number)||0,
          fromCentre:r.from_centre, toCentre:r.to_centre, fromInstructor:r.from_instructor, toInstructor:r.to_instructor,
          plannedStart: r.planned_start?String(r.planned_start).split('T')[0]:'',
          plannedEnd: r.planned_end?String(r.planned_end).split('T')[0]:'',
          actualSent: r.actual_sent?String(r.actual_sent).split('T')[0]:'',
          actualReceived: r.actual_received?String(r.actual_received).split('T')[0]:'',
          status: r.status
        };
      });
      cb(null, {status:'ok', legs:legs});
    });
  }

  /* ── trayPlanJourney ── p: {trayId, legs:[{toCentre,toInstructor,startDate,endDate}], instructor} ── */
  function h_trayPlanJourney(p, cb) {
    var legs = p.legs;
    if (typeof legs === 'string') {
      try { legs = JSON.parse(legs); } catch(e) { cb(null, {status:'error', message:'Invalid legs format'}); return; }
    }
    if (!p.trayId || !legs || !legs.length) { cb(null, {status:'error', message:'Missing trayId or legs'}); return; }
    GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e, rows) {
      if (e || !rows || !rows.length) { cb(null, {status:'error', message:'Tray not found'}); return; }
      var trayRow = rows[0];
      var homeCentre = trayRow.home_centre || '';
      GET('tray_history', 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&order=leg_number.asc', function(e2, existingLegs) {
        existingLegs = existingLegs || [];
        var maxLeg = existingLegs.reduce(function(m,r){ return Math.max(m, parseInt(r.leg_number)||0); }, 0);
        var fromCentre = maxLeg>0 ? existingLegs[existingLegs.length-1].to_centre : homeCentre;
        var fromInstructor = p.instructor || trayRow.home_instructor || '';
        var toInsert = [];
        legs.forEach(function(leg, idx) {
          toInsert.push({
            history_id: uniqueId('TH-'), tray_id: p.trayId, leg_number: maxLeg+idx+1,
            from_centre: fromCentre, to_centre: leg.toCentre||'',
            from_instructor: fromInstructor, to_instructor: leg.toInstructor||'',
            planned_start: leg.startDate||null, planned_end: leg.endDate||null,
            actual_sent: null, actual_received: null, status: 'PLANNED'
          });
          fromCentre = leg.toCentre || fromCentre;
          fromInstructor = leg.toInstructor || '';
        });
        POST('tray_history', null, toInsert, function(e3) {
          cb(null, e3 ? {status:'error', message:String(e3)} : {status:'ok', trayId:p.trayId, legsCreated:legs.length});
        });
      });
    });
  }

  /* ── trayDispatch ── p: {trayId, histId?, instructor} — sends a PLANNED leg ── */
  function h_trayDispatch(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    var qs = 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&status=eq.PLANNED';
    if (p.histId) qs += '&history_id=eq.' + encodeURIComponent(p.histId);
    GET('tray_history', qs + '&order=leg_number.asc&limit=1', function(e, legs) {
      if (e || !legs || !legs.length) { cb(null, {status:'error', message:'No PLANNED leg found. Use trayConfirmLocation for ad-hoc dispatch.'}); return; }
      var leg = legs[0];
      GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e2, regRows) {
        if (e2 || !regRows || !regRows.length) { cb(null, {status:'error', message:'Tray not found in registry'}); return; }
        var reg = regRows[0];
        var currentLoc = reg.location_status || 'UNCONFIRMED';
        var isAtHome = (currentLoc === 'HOME' || (currentLoc === 'UNCONFIRMED' && reg.current_centre === reg.home_centre));
        if (!isAtHome) { cb(null, {status:'error', message:'Tray is not currently at Home centre. Only the custodian centre can dispatch it.'}); return; }
        var today = todayYMD();
        PATCH('tray_history', 'history_id=eq.' + encodeURIComponent(leg.history_id), {actual_sent: today, status:'SENT'}, function(e3) {
          if (e3) { cb(null, {status:'error', message:String(e3)}); return; }
          var toCentre = leg.to_centre, toInstructor = leg.to_instructor, fromCentre = leg.from_centre, endDate = leg.planned_end;
          PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), {
            location_status:'ON_LOAN', current_centre: toCentre, expected_return: endDate||null,
            borrower_confirmed: '', borrower_instructor: toInstructor
          }, function() {
            trayInstructorsForCentre(toCentre, function(targets) {
              if (toInstructor && toInstructor.trim() && targets.indexOf(toInstructor)===-1) targets.push(toInstructor);
              targets.forEach(function(name){
                trayAddNotif(name, 'incoming_tray', leg.history_id+':'+p.trayId,
                  '📦 Tray '+p.trayId+' is on its way from '+fromCentre+' ('+(p.instructor||'Home')+').'+(endDate?' Expected by '+endDate:''));
              });
              trayNotifyCoordinators(reg.home_centre, p.instructor||'', 'tray_dispatched', leg.history_id+':'+p.trayId,
                '📤 '+p.trayId+' dispatched to '+toCentre+(toInstructor?' ('+toInstructor+')':'')+(endDate?', due '+endDate:''), reg.category);
              cb(null, {status:'ok', trayId:p.trayId, toCentre:toCentre, toInstructor:toInstructor});
            });
          });
        });
      });
    });
  }

  /* ── trayConfirmReceived ── p: {trayId, histId?, instructor} ── */
  function h_trayConfirmReceived(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    var qs = 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&status=eq.SENT';
    if (p.histId) qs += '&history_id=eq.' + encodeURIComponent(p.histId);
    GET('tray_history', qs + '&limit=1', function(e, legs) {
      if (e || !legs || !legs.length) { cb(null, {status:'error', message:'No SENT leg found for tray'}); return; }
      var leg = legs[0];
      var today = todayYMD();
      PATCH('tray_history', 'history_id=eq.' + encodeURIComponent(leg.history_id), {actual_received: today, status:'RECEIVED'}, function(e2) {
        if (e2) { cb(null, {status:'error', message:String(e2)}); return; }
        PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), {borrower_confirmed:'yes'}, function(){
          GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e3, regRows) {
            var cat = (regRows && regRows.length) ? regRows[0].category : '';
            var homeCentre = (regRows && regRows.length) ? regRows[0].home_centre : '';
            var toInstructor = p.instructor || leg.to_instructor;
            trayNotifyCoordinators(homeCentre, '', 'tray_received', leg.history_id+':'+p.trayId,
              '✅ '+p.trayId+' confirmed received at '+leg.to_centre+(toInstructor?' by '+toInstructor:''), cat);
            cb(null, {status:'ok', trayId:p.trayId, legId:leg.history_id});
          });
        });
      });
    });
  }

  /* ── trayConfirmDispatched ── p: {trayId, histId?, instructor} — forwards to next PLANNED leg, or home ── */
  function h_trayConfirmDispatched(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    var qs = 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&status=in.(RECEIVED,SENT)';
    if (p.histId) qs += '&history_id=eq.' + encodeURIComponent(p.histId);
    GET('tray_history', qs + '&order=leg_number.desc&limit=1', function(e, legs) {
      if (e || !legs || !legs.length) { cb(null, {status:'error', message:'No active leg found for tray'}); return; }
      var curLeg = legs[0];
      var curLegNum = parseInt(curLeg.leg_number)||1;
      PATCH('tray_history', 'history_id=eq.' + encodeURIComponent(curLeg.history_id), {status:'DISPATCHED'}, function() {
        GET('tray_history', 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&leg_number=eq.' + (curLegNum+1) + '&status=eq.PLANNED&limit=1', function(e2, nextLegs) {
          var today = todayYMD();
          function afterForward(toCentre, toInstructor, endDate) {
            PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), {
              location_status:'ON_LOAN', current_centre: toCentre, expected_return: endDate||null,
              borrower_confirmed:'', borrower_instructor: toInstructor
            }, function() {
              GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e3, regRows) {
                var cat = (regRows && regRows.length) ? regRows[0].category : '';
                var homeCentre = (regRows && regRows.length) ? regRows[0].home_centre : '';
                trayNotifyCoordinators(homeCentre, '', 'tray_forwarded', curLeg.history_id+':'+p.trayId,
                  '🔁 '+p.trayId+' forwarded: '+curLeg.to_centre+' → '+toCentre+(toInstructor?' ('+toInstructor+')':''), cat);
                cb(null, {status:'ok', trayId:p.trayId, nextCentre:toCentre, nextInstructor:toInstructor});
              });
            });
          }
          if (nextLegs && nextLegs.length) {
            var nextLeg = nextLegs[0];
            PATCH('tray_history', 'history_id=eq.' + encodeURIComponent(nextLeg.history_id), {actual_sent: today, status:'SENT'}, function() {
              trayInstructorsForCentre(nextLeg.to_centre, function(targets) {
                if (nextLeg.to_instructor && targets.indexOf(nextLeg.to_instructor)===-1) targets.push(nextLeg.to_instructor);
                targets.forEach(function(name){
                  trayAddNotif(name, 'incoming_tray', nextLeg.history_id+':'+p.trayId,
                    '📦 Tray '+p.trayId+' is on its way from '+curLeg.to_centre+(p.instructor?' ('+p.instructor+')':'')+'.'+(nextLeg.planned_end?' Expected by '+nextLeg.planned_end:''));
                });
                afterForward(nextLeg.to_centre, nextLeg.to_instructor, nextLeg.planned_end);
              });
            });
          } else {
            GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e4, regRows2) {
              var homeCentre2 = (regRows2 && regRows2.length) ? regRows2[0].home_centre : '';
              var cat2 = (regRows2 && regRows2.length) ? regRows2[0].category : '';
              var toInstructorHome = (trayCategoryInstructors(homeCentre2, cat2)||[])[0] || '';
              var histId = uniqueId('TH-');
              POST('tray_history', null, {
                history_id: histId, tray_id: p.trayId, leg_number: curLegNum+1,
                from_centre: curLeg.to_centre, to_centre: homeCentre2,
                from_instructor: p.instructor||curLeg.to_instructor, to_instructor: toInstructorHome,
                planned_start: today, planned_end: null, actual_sent: today, actual_received: null, status:'SENT'
              }, function() {
                trayInstructorsForCentre(homeCentre2, function(targets) {
                  if (toInstructorHome && targets.indexOf(toInstructorHome)===-1) targets.push(toInstructorHome);
                  targets.forEach(function(name){
                    trayAddNotif(name, 'incoming_tray', histId+':'+p.trayId,
                      '📦 Tray '+p.trayId+' is returning home from '+curLeg.to_centre+(p.instructor?' ('+p.instructor+')':''));
                  });
                  afterForward(homeCentre2, toInstructorHome, '');
                });
              });
            });
          }
        });
      });
    });
  }

  /* ── trayMarkInUse ── p: {trayId, startDate?, endDate, instructor} ── */
  function h_trayMarkInUse(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    GET('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), function(e, rows) {
      var homeCentre = (rows && rows.length) ? (rows[0].home_centre||'') : '';
      PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), {
        location_status:'IN_USE', expected_return: p.endDate || null
      }, function() {
        var today = p.startDate || todayYMD();
        var histId = uniqueId('TH-');
        POST('tray_history', null, {
          history_id: histId, tray_id: p.trayId, leg_number: 0,
          from_centre: homeCentre, to_centre: homeCentre,
          from_instructor: p.instructor||'', to_instructor: p.instructor||'',
          planned_start: today, planned_end: p.endDate||null,
          actual_sent: today, actual_received: null, status:'IN_USE'
        }, function(e3) {
          cb(null, e3 ? {status:'error', message:String(e3)} : {status:'ok', trayId:p.trayId, histId:histId});
        });
      });
    });
  }

  /* ── trayMarkInUseDone ── p: {trayId, histId?} ── */
  function h_trayMarkInUseDone(p, cb) {
    if (!p.trayId) { cb(null, {status:'error', message:'Missing trayId'}); return; }
    var qs = 'tray_id=eq.' + encodeURIComponent(p.trayId) + '&status=eq.IN_USE';
    if (p.histId) qs += '&history_id=eq.' + encodeURIComponent(p.histId);
    GET('tray_history', qs + '&limit=1', function(e, legs) {
      var today = todayYMD();
      function finishRegistry() {
        PATCH('tray_registry', 'tray_id=eq.' + encodeURIComponent(p.trayId), {location_status:'HOME', expected_return:null}, function(e2) {
          cb(null, e2 ? {status:'error', message:String(e2)} : {status:'ok', trayId:p.trayId});
        });
      }
      if (legs && legs.length) {
        PATCH('tray_history', 'history_id=eq.' + encodeURIComponent(legs[0].history_id), {actual_received: today, status:'RETURNED'}, function(){ finishRegistry(); });
      } else {
        finishRegistry();
      }
    });
  }

  /* ══════════════════════════════════════════════════════════════
     CASHFREE RECONCILIATION — 2026-08-21, per instruction: counsellors were manually
     cross-checking a Cashfree settlement Google Sheet (downloaded after every payment
     cycle) against the Fee Update form by eye. This imports that sheet (via a tiny
     same-origin proxy at /api/cashfree-csv, since Google's CSV export endpoint refuses
     cross-origin browser fetches) into cashfree_settlements, matches each row to a
     student + open installment by phone number + amount, and surfaces the result in a
     Cashfree Reconciliation tab so a counsellor can jump straight into that student's
     Fee Update form pre-filled, instead of re-typing what's already on the sheet.
     Nothing here writes to student_fees directly — it only prefills the existing Fee
     Update form's fields; the counsellor still reviews and clicks Save themselves.
  ══════════════════════════════════════════════════════════════ */

  function _cfNormPhone(v) { if (!v) return ''; return String(v).replace(/\D/g, '').slice(-10); }
  function _cfNormMoney(v) {
    if (v === undefined || v === null) return 0;
    var n = parseFloat(String(v).replace(/,/g, '').trim());
    return isNaN(n) ? 0 : n;
  }
  // Best-effort date normaliser — the sheet's "Settled On" column has been seen in a few
  // different formats depending on how Cashfree/Excel/Sheets rendered it on export.
  function _cfNormDate(v) {
    if (!v) return null;
    var s = String(v).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    var d = new Date(s);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    return null;
  }
  // Minimal RFC4180 CSV parser — handles quoted fields containing commas/quotes/newlines,
  // which plain split(',') would break on (customer names routinely contain commas).
  function _cfParseCsv(text) {
    var rows = [], row = [], field = '', inQuotes = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else { field += c; }
      } else {
        if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(field); field = ''; }
        else if (c === '\n' || c === '\r') {
          if (c === '\r' && text[i + 1] === '\n') i++;
          row.push(field); field = '';
          if (row.length > 1 || row[0] !== '') rows.push(row);
          row = [];
        } else { field += c; }
      }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }
  function _cfRowsToObjects(csvText) {
    var grid = _cfParseCsv(csvText);
    if (!grid.length) return [];
    var header = grid[0].map(function (h) { return h.trim(); });
    var idx = {};
    header.forEach(function (h, i) { idx[h] = i; });
    function col(r, name) { return idx[name] !== undefined ? (r[idx[name]] || '').trim() : ''; }
    return grid.slice(1).filter(function (r) { return r.length > 1 && col(r, 'Order Id'); }).map(function (r) {
      return {
        order_id: col(r, 'Order Id'),
        reference_id: col(r, 'Reference Id'),
        customer_name: col(r, 'Customer Name'),
        customer_phone: col(r, 'Customer Phone'),
        customer_email: col(r, 'Customer Email'),
        centre: col(r, 'Centre'),
        amount: _cfNormMoney(col(r, 'Amount')),
        service_charge: _cfNormMoney(col(r, 'Service Charge')),
        gst: _cfNormMoney(col(r, 'ST/GST')),
        settlement_amount: _cfNormMoney(col(r, 'Settlement Amount')),
        payment_mode: col(r, 'Payment Mode'),
        txn_status: col(r, 'Transaction Status'),
        settlement_status: col(r, 'Settlement'),
        utr_no: col(r, 'UTR No.'),
        settled_on: _cfNormDate(col(r, 'Settled On')),
        raw: (function () { var o = {}; header.forEach(function (h, i) { o[h] = r[i]; }); return o; })()
      };
    });
  }
  // Cashfree's Payment Mode strings mapped onto the Fee form's existing Mode dropdown
  // (['Cash','Card','UPI','RTGS','Collexo','Cheque','DD']) — left blank (counsellor picks)
  // rather than guessed when there's no clean match, so nothing wrong gets silently pre-filled.
  function _cfMapPaymentMode(m) {
    var s = String(m || '').toUpperCase();
    if (s.indexOf('UPI') >= 0) return 'UPI';
    if (s.indexOf('CARD') >= 0) return 'Card';
    if (s.indexOf('NET_BANKING') >= 0 || s.indexOf('NETBANKING') >= 0) return 'RTGS';
    return '';
  }

  function h_cashfreeSync(p, cb) {
    fetch('/api/cashfree-csv').then(function (r) {
      if (!r.ok) throw new Error('Sheet fetch failed: ' + r.status);
      return r.text();
    }).then(function (csvText) {
      var rows = _cfRowsToObjects(csvText);
      // The sheet itself can carry more than one line for the same Order Id (seen live —
      // Cashfree/Excel export sometimes repeats a row). A single upsert statement can't
      // apply ON CONFLICT twice against the same key in one batch (Postgres error 21000:
      // "ON CONFLICT DO UPDATE command cannot affect row a second time"), so dedupe by
      // order_id here first — keeping the LAST occurrence, since that's the most complete/
      // final version of that row in an export that repeats one.
      var byOrderId = {};
      rows.forEach(function (r) { if (r.order_id) byOrderId[r.order_id] = r; });
      var dedupedRows = Object.keys(byOrderId).map(function (k) { return byOrderId[k]; });
      // select applied/dismissed/matched_manually too (not just order_id) so a re-sync can
      // refresh informational fields (centre, amount, etc.) on a row it's seen before —
      // e.g. the sheet's Centre cell was blank when a row first synced and got filled in
      // later — WITHOUT ever touching a row a counsellor has already resolved.
      GET('cashfree_settlements', 'select=order_id,applied,dismissed,matched_manually', function (eEx, existing) {
        var have = {};
        (existing || []).forEach(function (r) { have[r.order_id] = r; });
        var toInsert = dedupedRows.filter(function (r) { return r.order_id && !have[r.order_id]; });
        var toRefresh = dedupedRows.filter(function (r) {
          var ex = r.order_id && have[r.order_id];
          return ex && !ex.applied && !ex.dismissed && !ex.matched_manually;
        });
        function afterInsert() {
          refreshExisting(function () {
            _cfRunMatching(function (summary) {
              cb(null, { status: 'ok', imported: toInsert.length, refreshed: toRefresh.length, totalRows: rows.length, matching: summary });
            });
          });
        }
        function refreshExisting(done) {
          var i = 0;
          function next() {
            if (i >= toRefresh.length) { done(); return; }
            var r = toRefresh[i++];
            var patch = {
              customer_name: r.customer_name, customer_phone: r.customer_phone, customer_email: r.customer_email,
              centre: r.centre, amount: r.amount, service_charge: r.service_charge, gst: r.gst,
              settlement_amount: r.settlement_amount, payment_mode: r.payment_mode, txn_status: r.txn_status,
              settlement_status: r.settlement_status, settled_on: r.settled_on, raw: r.raw
            };
            PATCH('cashfree_settlements', 'order_id=eq.' + encodeURIComponent(r.order_id), patch, function () { next(); });
          }
          next();
        }
        if (!toInsert.length) { afterInsert(); return; }
        POST('cashfree_settlements', 'on_conflict=order_id', toInsert, function (eIns) {
          if (eIns) { cb(null, { status: 'error', reason: 'Could not import: ' + String(eIns) }); return; }
          afterInsert();
        });
      });
    }).catch(function (e) {
      cb(null, { status: 'error', reason: String(e) });
    });
  }

  // Re-evaluates every settlement row that isn't dismissed, applied, or manually matched —
  // cheap at this data volume, and lets a row that failed to match on an earlier sync
  // (e.g. the student wasn't in the system yet) resolve automatically on a later one.
  function _cfRunMatching(cb) {
    GET('cashfree_settlements', 'applied=eq.false&dismissed=eq.false&matched_manually=eq.false&select=*', function (e, unresolved) {
      unresolved = unresolved || [];
      if (!unresolved.length) { cb({ resolved: 0, high: 0, medium: 0, low: 0, none: 0 }); return; }
      GET('students', 'select=student_id,name,mobile', function (e2, students) {
        var phoneMap = {};
        (students || []).forEach(function (s) {
          var ph = _cfNormPhone(s.mobile);
          if (!ph) return;
          (phoneMap[ph] = phoneMap[ph] || []).push(s);
        });
        var allCandidateIds = {};
        unresolved.forEach(function (row) {
          (phoneMap[_cfNormPhone(row.customer_phone)] || []).forEach(function (s) { allCandidateIds[s.student_id] = true; });
        });
        var idList = Object.keys(allCandidateIds);
        function withFees(feesByStudent) {
          var summary = { resolved: 0, high: 0, medium: 0, low: 0, none: 0 };
          var patches = [];
          unresolved.forEach(function (row) {
            var candidates = phoneMap[_cfNormPhone(row.customer_phone)] || [];
            var target = row.settlement_amount || row.amount;
            var openInsts = [], paidInsts = [], anyBatchForCandidate = null;
            candidates.forEach(function (s) {
              (feesByStudent[s.student_id] || []).forEach(function (fee) {
                if (!anyBatchForCandidate) anyBatchForCandidate = { studentId: s.student_id, name: s.name, batchCode: fee.batch_code };
                var meta; try { meta = JSON.parse(fee.receipt_no || '{}'); } catch (e3) { meta = {}; }
                var n = Number(meta.n_installments || 1);
                for (var i = 1; i <= n; i++) {
                  var amt = Number(meta['inst' + i + '_amount'] || 0);
                  if (amt <= 0) continue;
                  var rec = { studentId: s.student_id, name: s.name, batchCode: fee.batch_code, inst: i, amt: amt };
                  if (meta['inst' + i + '_paid'] === 'Y') paidInsts.push(rec); else openInsts.push(rec);
                }
              });
            });
            var amtMatches = openInsts.filter(function (o) { return Math.abs(o.amt - target) <= 2; });
            var paidAmtMatches = paidInsts.filter(function (o) { return Math.abs(o.amt - target) <= 2; });
            var patch = { id: row.id };
            if (!candidates.length) {
              patch.match_confidence = 'none'; patch.match_note = 'No student found with this phone number.';
              summary.none++;
            } else if (candidates.length === 1 && amtMatches.length === 1) {
              patch.matched_student_id = amtMatches[0].studentId; patch.matched_student_name = amtMatches[0].name;
              patch.matched_batch_code = amtMatches[0].batchCode; patch.matched_installment = amtMatches[0].inst;
              patch.match_confidence = 'high'; patch.match_note = ''; summary.high++; summary.resolved++;
            } else if (amtMatches.length >= 1) {
              patch.matched_student_id = amtMatches[0].studentId; patch.matched_student_name = amtMatches[0].name;
              patch.matched_batch_code = amtMatches[0].batchCode; patch.matched_installment = amtMatches[0].inst;
              patch.match_confidence = 'medium';
              patch.match_note = amtMatches.length > 1 ? 'Multiple open installments match this amount — confirm before applying.' : 'Phone matched more than one student — confirm before applying.';
              summary.medium++; summary.resolved++;
            } else if (candidates.length === 1 && paidAmtMatches.length >= 1) {
              // This exact amount is already sitting on the student's record marked PAID —
              // almost certainly this settlement row was already reconciled manually before
              // this feature existed (seen live: historical-backfill records with mode
              // "Historical" matching a settlement row exactly). Distinct from 'medium' so
              // the counsellor sees "already recorded" instead of a dead-end "no installment
              // matched" — the right action here is usually Dismiss, not Open in Fee Update.
              patch.matched_student_id = paidAmtMatches[0].studentId; patch.matched_student_name = paidAmtMatches[0].name;
              patch.matched_batch_code = paidAmtMatches[0].batchCode; patch.matched_installment = paidAmtMatches[0].inst;
              patch.match_confidence = 'already_paid';
              patch.match_note = 'This amount already appears recorded as PAID (Installment ' + paidAmtMatches[0].inst + ') on ' + paidAmtMatches[0].batchCode + ' — looks already reconciled. Dismiss if confirmed, or Change Match if this is actually a different payment.';
              summary.resolved++;
            } else if (candidates.length === 1) {
              // No installment (paid or unpaid) matches this amount at all. Still point
              // "Open in Fee Update" somewhere useful — the candidate's own fee record —
              // rather than leaving matched_batch_code blank, which used to make the button
              // a dead end with no explanation of why.
              patch.matched_student_id = candidates[0].student_id; patch.matched_student_name = candidates[0].name;
              patch.matched_batch_code = (anyBatchForCandidate && anyBatchForCandidate.batchCode) || '';
              patch.matched_installment = null;
              patch.match_confidence = 'medium';
              patch.match_note = anyBatchForCandidate
                ? 'Phone matched this student, but no installment (paid or unpaid) matched this amount — verify manually which installment this belongs to.'
                : 'Phone matched this student, but they have no fee record yet — create one first, then re-sync.';
              summary.medium++; summary.resolved++;
            } else {
              patch.match_confidence = 'low';
              patch.match_note = 'Phone matched ' + candidates.length + ' students (' + candidates.map(function (c) { return c.name; }).join(', ') + ') and amount didn\'t narrow it down — pick manually.';
              summary.low++;
            }
            patches.push(patch);
          });
          var i2 = 0;
          function next() {
            if (i2 >= patches.length) { cb(summary); return; }
            var patch = patches[i2++];
            var id = patch.id; delete patch.id;
            patch.updated_at = new Date().toISOString();
            PATCH('cashfree_settlements', 'id=eq.' + encodeURIComponent(id), patch, function () { next(); });
          }
          next();
        }
        if (!idList.length) { withFees({}); return; }
        GET('student_fees', 'student_id=in.(' + idList.map(encodeURIComponent).join(',') + ')&select=student_id,batch_code,receipt_no', function (e4, fees) {
          var byStudent = {};
          (fees || []).forEach(function (f) { (byStudent[f.student_id] = byStudent[f.student_id] || []).push(f); });
          withFees(byStudent);
        });
      });
    });
  }

  function h_cashfreeList(p, cb) {
    var status = p.status || 'needs_review';
    var qs = 'select=*&order=created_at.desc&limit=500';
    if (status === 'needs_review') qs += '&applied=eq.false&dismissed=eq.false&match_confidence=in.(none,low,medium,already_paid)';
    else if (status === 'matched') qs += '&applied=eq.false&dismissed=eq.false&match_confidence=eq.high';
    else if (status === 'applied') qs += '&applied=eq.true';
    else if (status === 'dismissed') qs += '&dismissed=eq.true';
    GET('cashfree_settlements', qs, function (e, rows) {
      /* CENTRE SCOPING — 2026-09-17, per instruction: "cash free recon tab should reflect
         only their home centre fees update and their cross sell..only Mumbai team Bianca,
         Anuradha and Omkar should see all the centres fees in Cash recon tab".

         Every settlement in the country was visible to every counsellor, so Kripa in Jaipur
         was looking at 192 rows totalling 1.9 Cr, nearly all of them someone else's. A
         counsellor now sees a row only when:
           - it belongs to one of THEIR centres (users.centres), or
           - it is their CROSS-SELL: the payment is matched to a student whose fee record
             they recorded, even though the centre is someone else's.
         Admins, managers, and anyone with the cashfree_all_centres permission (granted to
         Bianca, Anuradha and Omkar Kadam, the Mumbai team) still see everything.

         Identity is re-read from the users table by name rather than trusted from the
         client, so the scope can't be widened by the browser. */
      var all = rows || [];
      var actor = String(p.actorName || p.counsellorName || '').trim();
      if (e) { cb(null, { status: 'ok', rows: [] }); return; }
      if (!actor || p.isAdmin === true || p.isAdmin === 'true') { cb(null, { status: 'ok', rows: all }); return; }
      GET('users_public', 'name=eq.' + encodeURIComponent(actor) + '&select=name,role,centres,permissions', function (eU, uRows) {
        var u = (uRows || [])[0];
        var perms = (u && u.permissions) || {};
        var isPrivileged = !!(u && (u.role === 'Admin' || u.role === 'Manager')) || perms.cashfree_all_centres === true;
        if (!u || isPrivileged) { cb(null, { status: 'ok', rows: all }); return; }
        var norm = function (s) { return String(s == null ? '' : s).trim().toLowerCase(); };
        var mine = String(u.centres || '').split(',').map(norm).filter(Boolean);
        var byCentre = all.filter(function (r) { return mine.indexOf(norm(r.centre)) >= 0; });
        // Cross-sell: a payment for a student whose fee record this counsellor entered,
        // sitting under another centre. Looked up once, not per row.
        GET('student_fees', 'recorded_by=eq.' + encodeURIComponent(actor) + '&select=student_id', function (eF, fRows) {
          var own = {};
          (eF ? [] : (fRows || [])).forEach(function (f) { own[String(f.student_id).toUpperCase()] = 1; });
          var seen = {}, out = [];
          byCentre.concat(all.filter(function (r) {
            return r.matched_student_id && own[String(r.matched_student_id).toUpperCase()];
          })).forEach(function (r) { if (!seen[r.id]) { seen[r.id] = 1; out.push(r); } });
          cb(null, { status: 'ok', rows: out });
        });
      });
    });
  }

  function h_cashfreeSetMatch(p, cb) {
    if (!p.id || !p.studentId) { cb(null, { status: 'error', reason: 'Missing id/studentId' }); return; }
    GET('students', 'student_id=eq.' + encodeURIComponent(p.studentId) + '&select=student_id,name', function (e, srows) {
      var s = (srows || [])[0];
      PATCH('cashfree_settlements', 'id=eq.' + encodeURIComponent(p.id), {
        matched_student_id: p.studentId, matched_student_name: s ? s.name : (p.studentName || ''),
        matched_batch_code: p.batchCode || '', matched_installment: p.installment ? Number(p.installment) : null,
        match_confidence: 'high', matched_manually: true, match_note: 'Manually matched by ' + (p.actorName || 'counsellor') + '.',
        updated_at: new Date().toISOString()
      }, function (e2) {
        cb(null, e2 ? { status: 'error', reason: String(e2) } : { status: 'ok' });
      });
    });
  }

  function h_cashfreeDismiss(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id' }); return; }
    PATCH('cashfree_settlements', 'id=eq.' + encodeURIComponent(p.id), {
      dismissed: !!p.dismissed, dismissed_reason: p.reason || '', updated_at: new Date().toISOString()
    }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
  }

  function h_cashfreeMarkApplied(p, cb) {
    if (!p.id) { cb(null, { status: 'error', reason: 'Missing id' }); return; }
    PATCH('cashfree_settlements', 'id=eq.' + encodeURIComponent(p.id), {
      applied: !!p.applied, applied_at: p.applied ? new Date().toISOString() : null,
      applied_by: p.applied ? (p.actorName || '') : '', updated_at: new Date().toISOString()
    }, function (e) { cb(null, e ? { status: 'error', reason: String(e) } : { status: 'ok' }); });
  }

  /* Each portal restores its session from localStorage on refresh and must hand the
     token back in, or every privileged call after a refresh would look like an expired
     session. Exposed here because the portals are separate files. */
  window.IGISetAuthToken = setAuthToken;
  window.IGIGetAuthToken = authToken;
  window.IGIRequireSession = requireSession;
  window.IGIHasSession     = hasSession;

  /* The one-off notice a portal shows when it sends someone back to the login screen
     because their stored session predates the session token. Worded so it reads as
     routine rather than as something they did wrong, because it is our doing. */
  window.IGIStaleSessionNotice = function (elId) {
    var el = elId && document.getElementById(elId);
    var msg = 'Please sign in once more — the portal was updated and your saved session ' +
              'needs refreshing. This is a one-time step.';
    if (el) { el.textContent = msg; el.classList.add('show'); el.style.display = ''; }
    else if (window.showToast) showToast(msg);
    return msg;
  };

  /* ══════════════════════════════════════════════════════════════
     MAIN DISPATCHER — replaces gasGet() transparently
  ══════════════════════════════════════════════════════════════ */
  return function gasGet(params, cb) {
    var a = params.action || '';
    switch (a) {
      case 'counselorLogin':
      case 'instructorLogin':           return h_login(params, cb);
      case 'changeUserPassword':        return h_changePwd(params, cb);
      case 'requestOTP':               return h_requestOTP(params, cb);
      case 'verifyOTP':                return h_verifyOTP(params, cb);
      case 'resetPassword':            return h_resetPassword(params, cb);
      case 'getBatches':                return h_getBatches(params, cb);
      case 'getBatchCoverStatus':       return h_getBatchCoverStatus(params, cb);
      case 'getBatchCode':              return h_getBatchCode(params, cb);
      case 'getEndDate':                return h_getEndDate(params, cb);
      case 'getSchedulePreview':        return h_schedulePreview(params, cb);
      case 'createBatch':               return h_createBatch(params, cb);
      case 'confirmBatchCreation':      return h_confirmBatchCreation(params, cb);
      case 'assignInstructor':          return h_assignInstructor(params, cb);
      case 'saveCoInstructor':          return h_saveCoInstructor(params, cb);
      case 'deleteBatch':               return h_deleteBatch(params, cb);
      case 'submitBatchDeleteRequest':  return h_submitBatchDeleteRequest(params, cb);
      case 'getBatchDeleteRequests':    return h_getBatchDeleteRequests(params, cb);
      case 'updateBatchDates':          return h_updateBatchDates(params, cb);
      case 'getUsers':                  return h_getUsers(params, cb);
      case 'updateUserPermissions':     return h_updateUserPermissions(params, cb);
      case 'updateUserRoles':           return h_updateUserRoles(params, cb);
      case 'addUser':                   return h_addUser(params, cb);
      case 'setUserActive':             return h_setUserActive(params, cb);
      case 'deleteUser':                return h_deleteUser(params, cb);
      case 'resetUserPassword':         return h_resetUserPassword(params, cb);
      case 'setUserCentres':            return h_setUserCentres(params, cb);
      case 'getCentreResponsibilities': return h_getCentreResponsibilities(params, cb);
      case 'setCentreResponsibility':   return h_setCentreResponsibility(params, cb);
      case 'getAuditLog':               return h_getAuditLog(params, cb);
      case 'getStudents':               return h_getStudents(params, cb);
      case 'searchStudents':            return h_searchStudents(params, cb);
      case 'getNextEnrollment':         return h_getNextEnroll(params, cb);
      case 'addStudent':                return h_addStudent(params, cb);
      case 'removeStudent':             return h_removeStudent(params, cb);
      case 'moveStudentToBatch':        return h_moveStudentToBatch(params, cb);
      case 'deferStudent':              return h_deferStudent(params, cb);
      case 'getDeferredStudents':       return h_getDeferredStudents(params, cb);
      case 'placeDeferredStudent':      return h_placeDeferredStudent(params, cb);
      case 'submitBatchMoveRequest':    return h_submitBatchMoveRequest(params, cb);
      case 'submitSmartLearningRequest':   return h_submitSmartLearningRequest(params, cb);
      case 'submitSmartLearningExtension': return h_submitSmartLearningExtension(params, cb);
      case 'getSmartLearningStates':       return h_getSmartLearningStates(params, cb);
      case 'getMySmartLearning':           return h_getMySmartLearning(params, cb);
      case 'slStartQuiz':                  return h_slStartQuiz(params, cb);
      case 'slSubmitQuiz':                 return h_slSubmitQuiz(params, cb);
      case 'slMarkWatched':                return h_slMarkWatched(params, cb);
      case 'getSmartLearningAdmin':        return h_getSmartLearningAdmin(params, cb);
      case 'assignSmartLearningInternal':  return h_assignSmartLearningInternal(params, cb);
      case 'revokeSmartLearningInternal':  return h_revokeSmartLearningInternal(params, cb);
      case 'resendStudentWelcomeEmail': return h_resendEmail(params, cb);
      case 'getStudentProfile':         return h_studentProfile(params, cb);
      case 'getStudentAlumni':          return h_alumni(params, cb);
      case 'getReferralNudges':         return h_getReferralNudges(params, cb);
      case 'dismissReferralNudge':      return h_dismissReferralNudge(params, cb);
      case 'getGemAFoundationCandidates': return h_getGemAFoundationCandidates(params, cb);
      case 'getGemAFoundationStatus':    return h_getGemAFoundationStatus(params, cb);
      case 'expressGemAInterest':        return h_expressGemAInterest(params, cb);
      case 'inviteToGemAFoundation':     return h_inviteToGemAFoundation(params, cb);
      case 'getConsentStatus':           return h_getConsentStatus(params, cb);
      case 'recordConsent':              return h_recordConsent(params, cb);
      case 'globalSearch':              return h_globalSearch(params, cb);
      case 'getOverdueFeesCount':       return h_getOverdueFeesCount(params, cb);
      case 'getBatchEndingFeeAlerts':   return h_getBatchEndingFeeAlerts(params, cb);
      case 'getFeeRecords':             return h_getFeeRecords(params, cb);
      case 'getAllFeeRecords':          return h_getAllFeeRecords(params, cb);
      case 'updateInvoiceDetails':      return h_updateInvoiceDetails(params, cb);
      case 'getCounsellorRiskAlerts':   return h_getCounsellorRiskAlerts(params, cb);
      case 'getOverdueTests':           return h_getOverdueTests(params, cb);
      case 'getRevenueMonthMismatches': return h_getRevenueMonthMismatches(params, cb);
      case 'getMissingInvoiceDates':    return h_getMissingInvoiceDates(params, cb);
      case 'fixRevenueMonthMismatch':   return h_fixRevenueMonthMismatch(params, cb);
      case 'saveFeeRecord':             return h_saveFee(params, cb);
      case 'cashfreeSync':               return h_cashfreeSync(params, cb);
      case 'cashfreeList':               return h_cashfreeList(params, cb);
      case 'cashfreeSetMatch':           return h_cashfreeSetMatch(params, cb);
      case 'cashfreeDismiss':            return h_cashfreeDismiss(params, cb);
      case 'cashfreeMarkApplied':        return h_cashfreeMarkApplied(params, cb);
      case 'saveDiscountRequest':       return h_saveDiscountRequest(params, cb);
      case 'getDiscountRequests':       return h_getDiscountRequests(params, cb);
      case 'reviewDiscountRequest':     return h_reviewDiscountRequest(params, cb);
      case 'deleteDiscountRequest':     return h_deleteDiscountRequest(params, cb);
      case 'deleteFeeRecord':           return h_deleteFeeRecord(params, cb);
      case 'saveOperationalInvoice':    return h_saveOperationalInvoice(params, cb);
      case 'getOperationalInvoices':    return h_getOperationalInvoices(params, cb);
      case 'deleteOperationalInvoice':  return h_deleteOperationalInvoice(params, cb);
      case 'getDocTypeSplit':           return h_getDocTypeSplit(params, cb);
      case 'getRevenueBasisByMonth':    return h_getRevenueBasisByMonth(params, cb);
      case 'getBillingStatus':          return h_getBillingStatus(params, cb);
      case 'saveBillingDocNumber':      return h_saveBillingDocNumber(params, cb);
      case 'saveCorporateBatch':        return h_saveCorporateBatch(params, cb);
      case 'corpGetParticipants':       return h_corpGetParticipants(params, cb);
      case 'corpListTeachingBatches':   return h_corpListTeachingBatches(params, cb);
      case 'corpTeachingBatchReport':   return h_corpTeachingBatchReport(params, cb);
      case 'corpSaveParticipant':       return h_corpSaveParticipant(params, cb);
      case 'corpImportParticipants':    return h_corpImportParticipants(params, cb);
      case 'corpDeleteParticipant':     return h_corpDeleteParticipant(params, cb);
      case 'corpSetAssessmentMode':     return h_corpSetAssessmentMode(params, cb);
      case 'corpReleaseCertificate':    return h_corpReleaseCertificate(params, cb);
      case 'getCorporateBatches':       return h_getCorporateBatches(params, cb);
      case 'deleteCorporateBatch':      return h_deleteCorporateBatch(params, cb);
      case 'saveMiscCharge':            return h_saveMiscCharge(params, cb);
      case 'getMiscCharges':            return h_getMiscCharges(params, cb);
      case 'deleteMiscCharge':          return h_deleteMiscCharge(params, cb);
      case 'lookupStudentBasic':        return h_lookupStudentBasic(params, cb);
      case 'saveCreditNote':            return h_saveCreditNote(params, cb);
      case 'getCreditNotes':            return h_getCreditNotes(params, cb);
      case 'deleteCreditNote':          return h_deleteCreditNote(params, cb);
      case 'saveSuspenseEntry':         return h_saveSuspenseEntry(params, cb);
      case 'getSuspenseEntries':        return h_getSuspenseEntries(params, cb);
      case 'getAttendanceHealth':       return h_getAttendanceHealth(params, cb);
      case 'closeOutAttendance':        return h_closeOutAttendance(params, cb);
      case 'getMonthFeeDetail':         return h_getMonthFeeDetail(params, cb);
      case 'resolveSuspenseEntry':      return h_resolveSuspenseEntry(params, cb);
      case 'saveRegularisationRequest': return h_saveRegularisationRequest(params, cb);
      case 'getRegularisationRequests': return h_getRegularisationRequests(params, cb);
      case 'reviewRegularisationRequest': return h_reviewRegularisationRequest(params, cb);
      case 'getRevenueDetail':          return h_getRevenueDetail(params, cb);
      case 'getMonthAchieved':          return h_getMonthAchieved(params, cb);
      case 'getCentreMonthTotal':       return h_getCentreMonthTotal(params, cb);
      case 'getNationalMonthTotal':     return h_getNationalMonthTotal(params, cb);
      case 'getCentrePerformance':      return h_getCentrePerformance(params, cb);
      case 'getCentrePushPlan':         return h_getCentrePushPlan(params, cb);
      case 'setCentreShare':            return h_setCentreShare(params, cb);
      case 'setCentreCounsellor':       return h_setCentreCounsellor(params, cb);
      case 'getCorporateRevenueReport': return h_getCorporateRevenueReport(params, cb);
      case 'getCourseWiseRevenueReport':return h_getCourseWiseRevenueReport(params, cb);
      case 'getMiscRevenueReport':      return h_getMiscRevenueReport(params, cb);
      case 'checkInvoiceNumber':        return h_checkInvoiceNumber(params, cb);
      case 'checkStudentMobile':        return h_checkStudentMobile(params, cb);
      case 'mergeStudentRecords':       return h_mergeStudentRecords(params, cb);
      case 'getDuplicateStudentIds':    return h_getDuplicateStudentIds(params, cb);
      case 'getHolidays':               return h_getHolidays(params, cb);
      case 'addHoliday':                return h_addHoliday(params, cb);
      case 'getSessions':               return h_getSessions(params, cb);
      case 'createSession':             return h_createSession(params, cb);
      case 'getSessionReport':          return h_sessionReport(params, cb);
      case 'getSessionAttendance':      return h_sessionAttendance(params, cb);
      case 'getPendingAttendanceSessions': return h_getPendingAttendanceSessions(params, cb);
      case 'instructorMarkAttendance':     return h_instructorMarkAttendance(params, cb);
      case 'finaliseAttendance':           return h_finaliseAttendance(params, cb);
      case 'getAttendanceCalendar':     return h_attCalendar(params, cb);
      case 'getBatchAssessmentSummary': return h_assessSummary(params, cb);
      case 'submitHODApprovalRequest':  return h_hodApproval(params, cb);
      case 'getPendingHODApprovals':    return h_getPendingHODApprovals(params, cb);
      case 'reviewHODApproval':         return h_reviewHODApproval(params, cb);
      case 'getRevenueDashboard':       return h_revDash(params, cb);
      case 'saveRevenueTargets':        return h_saveRevenue(params, cb);
      case 'getRecentActivity':          return h_getRecentActivity(params, cb);
      case 'getRevenueAuditFlags':       return h_revAuditFlags(params, cb);
      case 'getStudentRevenueDerived':   return h_getStudentRevenueDerived(params, cb);
      case 'getRevenueReconciliation':   return h_getRevenueReconciliation(params, cb);
      case 'getHRDashboard':             return h_hrDash(params, cb);
      case 'getAdminDashboard':         return h_adminDash(params, cb);
      case 'getAcademicHeadDashboard':  return h_getAcademicHeadDashboard(params, cb);
      case 'revealFeedbackIdentity':    return h_revealFeedbackIdentity(params, cb);
      case 'getBatchSnapshot':          return h_getBatchSnapshot(params, cb);
      case 'getInventoryItemMaster':    return h_invItems(params, cb);
      case 'getInventoryStock':         return h_invStock(params, cb);
      case 'updateBranchStock':         return h_updateBranchStock(params, cb);
      case 'getFixedAssets':            return h_getFixedAssets(params, cb);
      case 'upsertFixedAsset':          return h_upsertFixedAsset(params, cb);
      case 'getInventoryRequests':      return h_invRequests(params, cb);
      case 'submitInventoryRequest':    return h_submitInvReq(params, cb);
      case 'confirmInventoryReceived':  return h_confirmReceived(params, cb);
      case 'processInventoryDispatch':  return h_dispatch(params, cb);
      case 'getCourseBundles':          return h_courseBundles(params, cb);
      case 'getVendors':               return h_getVendors(params, cb);
      case 'registerVendor':           return h_registerVendor(params, cb);
      case 'deleteVendor':             return h_deleteVendor(params, cb);
      case 'updateVendor':             return h_updateVendor(params, cb);
      case 'addInventoryItem':         return h_addInvItem(params, cb);
      case 'updateInventoryItem':      return h_updateInvItem(params, cb);
      case 'deleteInventoryItem':      return h_deleteInvItem(params, cb);

      /* CRM System */
      case 'getCRMLeads':               return h_getCRMLeads(params, cb);
      case 'saveCRMLead':               return h_saveCRMLead(params, cb);
      case 'addCRMFollowup':            return h_addCRMFollowup(params, cb);
      case 'snoozeCRMFollowup':         return h_snoozeCRMFollowup(params, cb);
      case 'getCRMAssignmentRules':     return h_getCRMAssignmentRules(params, cb);
      case 'saveCRMAssignmentRule':     return h_saveCRMAssignmentRule(params, cb);
      case 'getRoutingRules':           return h_getRoutingRules(params, cb);
      case 'saveRoutingRule':           return h_saveRoutingRule(params, cb);
      case 'getLeadTimeline':           return h_getLeadTimeline(params, cb);
      case 'saveLeadActivity':          return h_saveLeadActivity(params, cb);
      case 'saveSystemSetting':         return h_saveSystemSetting(params, cb);
      case 'getSystemSetting':          return h_getSystemSetting(params, cb);
      case 'updateLeadScore':           return h_updateLeadScore(params, cb);
      case 'assignLeadRoundRobin':      return h_assignLeadRoundRobin(params, cb);
      case 'bulkReassignCRMLeads':      return h_bulkReassignCRMLeads(params, cb);
      case 'enrollCRMLead':             return h_enrollCRMLead(params, cb);
      case 'convertLeadToStudent':      return h_convertLeadToStudent(params, cb);
      case 'initiateCrossCentreUpsell': return h_initiateCrossCentreUpsell(params, cb);

      /* Student Portal */
      case 'getStudentPortalData':      return h_getStudentPortalData(params, cb);
      case 'getStudentDiplomas':        return h_getStudentDiplomas(params, cb);
      case 'getStudentDiplomaStatus':   return h_getStudentDiplomaStatus(params, cb);
      case 'updateStudentPhoto':        return h_updateStudentPhoto(params, cb);
      case 'submitFeedback':            return h_submitFeedback(params, cb);
      case 'selfMarkAttendance':        return h_selfMarkAttendance(params, cb);
      case 'getStudentFeeStatus':       return h_getStudentFeeStatus(params, cb);
      case 'getStudentActiveTest':      return h_getStudentActiveTest(params, cb);
      case 'getTestQuestions':          return h_getTestQuestions(params, cb);
      case 'logTestWarning':            return h_logTestWarning(params, cb);
      case 'submitTestResponse':        return h_submitTestResponse(params, cb);
      case 'getStudentResults':         return h_getStudentResults(params, cb);

      /* Instructor Portal */
      case 'getInstructorBatches':      return h_getInstructorBatches(params, cb);
      case 'getInstructorTodaySessions':return h_getInstructorTodaySessions(params, cb);
      case 'updateSessionTopic':        return h_updateSessionTopic(params, cb);
      case 'cancelSession':             return h_cancelSession(params, cb);
      case 'getSessionAttendanceLive':  return h_getSessionAttendanceLive(params, cb);
      case 'verifyAttendance':          return h_verifyAttendance(params, cb);
      case 'getAssessments':            return h_getAssessments(params, cb);
      case 'createAssessment':          return h_createAssessment(params, cb);
      case 'getAssessmentMarks':        return h_getAssessmentMarks(params, cb);
      case 'saveAssessmentMarks':       return h_saveAssessmentMarks(params, cb);
      case 'getUpcomingBatches':        return h_getUpcomingBatches(params, cb);
      case 'deleteAssessment':          return h_deleteAssessment(params, cb);
      case 'getStudentsForBatches':     return h_getStudentsForBatches(params, cb);
      case 'updateStudentInfo':         return h_updateStudentInfo(params, cb);
      case 'getInstructorEligibility':  return h_getInstructorEligibility(params, cb);
      case 'getDiplomaEligibilityAll':  return h_getDiplomaEligibilityAll(params, cb);
      case 'getClassResources':         return h_getClassResources(params, cb);
      case 'addClassResource':          return h_addClassResource(params, cb);
      case 'deleteClassResource':       return h_deleteClassResource(params, cb);
      case 'getInstructorTests':        return h_getInstructorTests(params, cb);
      case 'getQuestionBank':           return h_getQuestionBank(params, cb);
      case 'setupQuestionBank':         return h_setupQuestionBank(params, cb);
      case 'addCustomQuestion':         return h_addCustomQuestion(params, cb);
      case 'createOnlineTest':          return h_createOnlineTest(params, cb);
      case 'scGetStoneMaster':          return h_scGetStoneMaster(params, cb);
      case 'scCreateChallenge':         return h_scCreateChallenge(params, cb);
      case 'scGetChallengeForm':        return h_scGetChallengeForm(params, cb);
      case 'scSubmitChallenge':         return h_scSubmitChallenge(params, cb);
      case 'scGetChallengeResults':     return h_scGetChallengeResults(params, cb);
      case 'scUpdateStone':             return h_scUpdateStone(params, cb);
      case 'updateTestSettings':        return h_updateTestSettings(params, cb);
      case 'updateAssignmentContent':   return h_updateAssignmentContent(params, cb);
      case 'updateTestTargeting':       return h_updateTestTargeting(params, cb);
      case 'activateTest':              return h_activateTest(params, cb);
      case 'closeTest':                 return h_closeTest(params, cb);
      case 'releaseResults':            return h_releaseResults(params, cb);
      case 'deleteOnlineTest':          return h_deleteOnlineTest(params, cb);
      case 'duplicateOnlineTest':       return h_duplicateOnlineTest(params, cb);
      case 'getTestTemplates':          return h_getTestTemplates(params, cb);
      case 'getBatchPerformanceSummary': return h_getBatchPerformanceSummary(params, cb);
      case 'saveTestTemplate':          return h_saveTestTemplate(params, cb);
      case 'deployTemplate':            return h_deployTemplate(params, cb);
      case 'deleteTestTemplate':        return h_deleteTestTemplate(params, cb);
      case 'saveTestQuestions':         return h_saveTestQuestions(params, cb);
      case 'removeTestQuestion':        return h_removeTestQuestion(params, cb);
      case 'getTestQuestionsInstructor':return h_getTestQuestionsInstructor(params, cb);
      case 'getProctorRoom':            return h_getProctorRoom(params, cb);
      case 'getTestResultsSummary':     return h_getTestResultsSummary(params, cb);
      case 'getTestQuestionAnalysis':   return h_getTestQuestionAnalysis(params, cb);
      case 'resetStudentAttempt':       return h_resetStudentAttempt(params, cb);
      case 'otSubmitPortfolio':         return h_otSubmitPortfolio(params, cb);
      case 'otGetPortfolioSubmissions': return h_otGetPortfolioSubmissions(params, cb);
      case 'gradeManualQuestion':       return h_gradeManualQuestion(params, cb);

      /* Tray Hub (Supabase-backed — migrated off Google Sheets/Apps Script) */
      case 'trayRegister':              return h_trayRegister(params, cb);
      case 'trayBulkSeed':              return h_trayBulkSeed(params, cb);
      case 'trayGetBoard':              return h_trayGetBoard(params, cb);
      case 'trayGetMine':               return h_trayGetMine(params, cb);
      case 'trayBook':                  return h_trayBook(params, cb);
      case 'trayRespond':               return h_trayRespond(params, cb);
      case 'trayMarkReturning':         return h_trayMarkReturning(params, cb);
      case 'trayConfirmReturn':         return h_trayConfirmReturn(params, cb);
      case 'trayConfirmLocation':       return h_trayConfirmLocation(params, cb);
      case 'trayBorrowerConfirm':       return h_trayBorrowerConfirm(params, cb);
      case 'trayUpdateDetails':         return h_trayUpdateDetails(params, cb);
      case 'trayGetWeekPlan':           return h_trayGetWeekPlan(params, cb);
      case 'traySetWeeklyNeed':         return h_traySetWeeklyNeed(params, cb);
      case 'trayGetNotifications':      return h_trayGetNotifications(params, cb);
      case 'trayMarkNotifRead':         return h_trayMarkNotifRead(params, cb);
      case 'trayGetHistory':            return h_trayGetHistory(params, cb);
      case 'trayGetJourney':            return h_trayGetJourney(params, cb);
      case 'trayPlanJourney':           return h_trayPlanJourney(params, cb);
      case 'trayDispatch':              return h_trayDispatch(params, cb);
      case 'trayConfirmReceived':       return h_trayConfirmReceived(params, cb);
      case 'trayConfirmDispatched':     return h_trayConfirmDispatched(params, cb);
      case 'trayMarkInUse':             return h_trayMarkInUse(params, cb);
      case 'trayMarkInUseDone':         return h_trayMarkInUseDone(params, cb);

      default:
        console.warn('[gasGet→SB] Action not handled by Supabase wrapper, routing to GAS:', a, params);
        if (typeof document === 'undefined') {
          console.error('[gasGet→GAS] document is undefined in non-browser environment.');
          cb(new Error('document_undefined'), null);
          return;
        }
        (function() {
          var cbName = '_cb_' + Date.now() + '_' + Math.floor(Math.random()*9999);
          var qs = Object.entries(params).map(function(x) {
            return x[0] + '=' + encodeURIComponent(x[1] || '');
          }).join('&');
          var s = document.createElement('script');
          var done = false;
          window[cbName] = function(d) {
            done = true;
            delete window[cbName];
            try { document.body.removeChild(s); } catch(x) {}
            cb(null, d);
          };
          s.onerror = function() {
            if (!done) {
              done = true;
              delete window[cbName];
              try { document.body.removeChild(s); } catch(x) {}
              cb(new Error('network'), null);
            }
          };
          s.src = GAS_URL + '?' + qs + '&callback=' + cbName;
          document.body.appendChild(s);
          setTimeout(function() {
            if (!done) {
              done = true;
              delete window[cbName];
              try { document.body.removeChild(s); } catch(x) {}
              cb(new Error('timeout'), null);
            }
          }, 45000);
        })();
        return;
    }
  };

  /* ── CRM System Handlers ── */
  function h_getCRMLeads(p, cb) {
    var qs = 'select=*,crm_followups(*)&order=created_at.desc';
    if (p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    if (p.stage) qs += '&lead_stage=eq.' + encodeURIComponent(p.stage);
    
    var userRole = p.userRole;
    var userName = p.userName;
    var isSuperAdmin = (userRole === 'Admin' || userRole === 'Manager');
    var isAmit = String(userName).toLowerCase().trim() === 'amit';
    if (!isSuperAdmin && !isAmit && userRole === 'Counselor') {
      qs += '&or=(lead_owner.eq.' + encodeURIComponent(userName) + ',lead_co_owner.eq.' + encodeURIComponent(userName) + ')';
    }
    GET('crm_leads', qs, function(e, data) {
      if (e) return cb(e, null);
      cb(null, { status: 'ok', leads: data });
    });
  }

  function h_saveCRMLead(p, cb) {
    var body = {
      first_name:          p.firstName,
      last_name:           p.lastName || '',
      email:               p.email || '',
      mobile:              p.mobile || '',
      course:              p.course,
      centre:              p.centre,
      lead_stage:          p.leadStage || 'New',
      lead_sub_stage:      p.leadSubStage || 'Unassigned',
      lead_owner:          p.leadOwner || '',
      lead_co_owner:       p.leadCoOwner || '',
      source:              p.source || 'Direct',
      fb_lead_id:          p.fbLeadId || null,
      notes:               p.notes || '',
      web_meta:            p.webMeta || {},
      lead_score:          p.leadScore !== undefined ? parseInt(p.leadScore) : 0,
      lead_remark:         p.leadRemark || '',
      alt_mobile:          p.altMobile || '',
      book_my_slot:        p.bookMySlot || '',
      when_to_join:        p.whenToJoin || '',
      current_profession:  p.currentProfession || ''
    };
    if (p.id) {
      PATCH('crm_leads', 'id=eq.' + encodeURIComponent(p.id), body, function(e, data) {
        if (e) return cb(e, null);
        cb(null, { status: 'ok', id: p.id });
      });
    } else {
      POST('crm_leads', '', body, function(e, data) {
        if (e) return cb(e, null);
        cb(null, { status: 'ok', id: data && data.length ? data[0].id : null });
      });
    }
  }

  function h_addCRMFollowup(p, cb) {
    var body = {
      lead_id:       p.leadId,
      reminder_date: p.reminderDate,
      note:          p.note || '',
      status:        p.status || 'Pending',
      created_by:    p.createdBy || ''
    };
    POST('crm_followups', '', body, function(e, data) {
      if (e) return cb(e, null);
      cb(null, { status: 'ok', id: data && data.length ? data[0].id : null });
    });
  }

  function h_snoozeCRMFollowup(p, cb) {
    if (!p.followupId) return cb(new Error('followupId required'), null);
    var snoozeUntil = p.snoozeUntil || new Date(Date.now() + (parseInt(p.hours||24)) * 3600000).toISOString();
    PATCH('crm_followups', 'id=eq.' + encodeURIComponent(p.followupId), {
      snoozed_until: snoozeUntil,
      status: 'Snoozed'
    }, function(e, data) {
      if (e) return cb(e, null);
      cb(null, { status: 'ok' });
    });
  }

  function h_bulkReassignCRMLeads(p, cb) {
    var leadIds = p.leadIds || [];
    var newOwner = (p.newOwner || '').trim();
    var reassignedBy = (p.reassignedBy || 'Admin').trim();
    if (!leadIds.length || !newOwner) return cb(new Error('leadIds and newOwner required'), null);
    var ts = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    var done = 0, failed = 0;
    leadIds.forEach(function(id) {
      GET('crm_leads', 'id=eq.' + encodeURIComponent(id) + '&select=id,lead_owner,notes', function(eg, rows) {
        var lead = rows && rows[0];
        var oldOwner = lead ? (lead.lead_owner || 'Unassigned') : 'Unknown';
        var noteEntry = '[' + ts + ' IST] Reassigned from ' + oldOwner + ' → ' + newOwner + ' by ' + reassignedBy;
        var updatedNotes = noteEntry + '\n\n' + ((lead && lead.notes) || '');
        PATCH('crm_leads', 'id=eq.' + encodeURIComponent(id), {
          lead_owner: newOwner, notes: updatedNotes, updated_at: new Date().toISOString()
        }, function(ep) {
          ep ? failed++ : done++;
          if (done + failed === leadIds.length) {
            cb(null, { status: 'ok', reassigned: done, failed: failed, newOwner: newOwner });
          }
        });
      });
    });
  }

  function h_enrollCRMLead(p, cb) {
    if (!p.leadId || !p.batchCode) return cb(new Error('leadId and batchCode required'), null);
    var ts = new Date().toISOString();
    var noteEntry = '[' + new Date().toLocaleString() + '] Enrolled in ' + p.batchCode + ' by ' + (p.enrolledBy || 'Counselor');
    // Update lead stage to Enrolled
    PATCH('crm_leads', 'id=eq.' + encodeURIComponent(p.leadId), {
      lead_stage: 'Enrolled',
      lead_sub_stage: 'Enrolled',
      updated_at: ts
    }, function(e) {
      if (e) return cb(e, null);
      // Add followup note
      POST('crm_followups', '', {
        lead_id: p.leadId,
        reminder_date: ts,
        note: noteEntry,
        status: 'Completed',
        created_by: p.enrolledBy || 'Counselor'
      }, function() {
        cb(null, { status: 'ok', leadId: p.leadId, batchCode: p.batchCode });
      });
    });
  }

  function h_getCRMAssignmentRules(p, cb) {
    var qs = 'order=counselor_name.asc';
    if (p.centre) qs += '&centre=eq.' + encodeURIComponent(p.centre);
    GET('crm_assignment_rules', qs, function(e, data) {
      if (e) return cb(e, null);
      cb(null, { status: 'ok', rules: data });
    });
  }

  function h_saveCRMAssignmentRule(p, cb) {
    var body = {
      counselor_name: p.counselorName,
      centre:         p.centre,
      crm_weight:     parseInt(p.crmWeight) || 0,
      is_active:      p.isActive !== false
    };
    POST('crm_assignment_rules', '', body, function(e, data) {
      if (e) return cb(e, null);
      cb(null, { status: 'ok' });
    });
  }

  function h_saveSystemSetting(p, cb) {
    var body = { key: p.key, value: String(p.value), updated_at: new Date().toISOString() };
    // Upsert via POST with on-conflict
    GET('crm_system_settings', 'key=eq.' + encodeURIComponent(p.key), function(e, rows) {
      if (!e && rows && rows.length) {
        PATCH('crm_system_settings', 'key=eq.' + encodeURIComponent(p.key), body, function(err) {
          cb(null, err ? { status: 'error' } : { status: 'ok' });
        });
      } else {
        POST('crm_system_settings', '', body, function(err) {
          cb(null, err ? { status: 'error' } : { status: 'ok' });
        });
      }
    });
  }

  function h_getSystemSetting(p, cb) {
    GET('crm_system_settings', 'key=eq.' + encodeURIComponent(p.key), function(err, rows) {
      if (err || !rows || !rows.length) return cb(null, { status: 'ok', value: null });
      cb(null, { status: 'ok', value: rows[0].value });
    });
  }

  function h_getLeadTimeline(p, cb) {
    if (!p.leadId) return cb(null, { status: 'ok', items: [] });
    GET('crm_activities', 'lead_id=eq.' + p.leadId + '&order=created_at.desc&limit=50', function(err, rows) {
      if (err) return cb(null, { status: 'error', message: String(err) });
      cb(null, { status: 'ok', items: rows || [] });
    });
  }

  function h_saveLeadActivity(p, cb) {
    if (!p.leadId || !p.body) return cb(null, { status: 'error', message: 'Missing leadId or body' });
    var body = {
      lead_id:       p.leadId,
      activity_type: p.activityType || 'note',
      body:          p.body,
      actor:         p.actor || 'System',
      created_at:    new Date().toISOString()
    };
    POST('crm_activities', '', body, function(err, res) {
      if (err) return cb(null, { status: 'error', message: String(err) });
      cb(null, { status: 'ok' });
    });
  }

  function h_getRoutingRules(p, cb) {
    GET('crm_routing_rules', 'order=priority.asc', function(err, rows) {
      if (err) return cb(null, { status: 'error', message: err.message || String(err) });
      cb(null, { status: 'ok', rules: rows || [] });
    });
  }

  function h_saveRoutingRule(p, cb) {
    var body = {
      location:   p.location,
      rule_type:  p.rule_type || 'direct',
      counselor:  p.counselor || null,
      counselors: p.counselors || null,
      is_active:  p.is_active !== false,
      updated_at: new Date().toISOString()
    };
    if (p.id) {
      PATCH('crm_routing_rules', 'id=eq.' + p.id, body, function(err, res) {
        if (err) return cb(null, { status: 'error', message: err.message || String(err) });
        cb(null, { status: 'ok' });
      });
    } else {
      POST('crm_routing_rules', '', body, function(err, res) {
        if (err) return cb(null, { status: 'error', message: err.message || String(err) });
        cb(null, { status: 'ok' });
      });
    }
  }

  function h_updateLeadScore(p, cb) {
    GET('crm_leads', 'id=eq.' + encodeURIComponent(p.leadId), function(e, rows) {
      if (e || !rows || !rows.length) return cb(e || new Error('Lead not found'), null);
      var lead = rows[0];
      var delta = 0;
      var act = p.action;
      if (act === 'web-enquiry') delta = 10;
      else if (act === 'fb-lead') delta = 5;
      else if (act === 'call-connected') delta = 15;
      else if (act === 'demo-scheduled') delta = 20;
      else if (act === 'demo-attended') delta = 30;
      else if (act === 'call-no-answer') delta = -5;
      else if (act === 'call-dnd-off') delta = -10;
      else if (act === 'marked-lost') delta = -25;
      
      var newScore = Math.max(0, (lead.lead_score || 0) + delta);
      var updates = { lead_score: newScore };
      if (act === 'call-connected') updates.lead_stage = 'Contacted';
      else if (act === 'marked-lost') updates.lead_stage = 'Lost';
      
      PATCH('crm_leads', 'id=eq.' + encodeURIComponent(p.leadId), updates, function(e2, d) {
        if (e2) return cb(e2, null);
        cb(null, { status: 'ok', score: newScore });
      });
    });
  }

  function h_convertLeadToStudent(p, cb) {
    GET('students', 'select=student_id', function(eCount, studs) {
      var count = studs ? studs.length : 0;
      var year = new Date().getFullYear().toString().slice(-2);
      var studentId = 'IGI' + year + String(count + 1).padStart(4, '0');
      
      var studRow = {
        student_id:   studentId,
        batch_code:   p.batchCode,
        name:         p.name,
        mobile:       p.mobile || '',
        mobile_last4: (p.mobile || '').slice(-4),
        email:        p.email || '',
        status:       'Active'
      };
      POST('students', '', studRow, function(eStudent, sRes) {
        if (eStudent) return cb(eStudent, null);
        
        var enrollRow = { student_id: studentId, batch_code: p.batchCode, status: 'Active' };
        POST('enrollments', '', enrollRow, function(eEnroll, eRes) {
          
          function updateCRMLead() {
            var courseCode = 'DG';
            if (p.course) {
              if (p.course.includes('Colored Stone')) courseCode = 'CSG';
              else if (p.course.includes('Gemology')) courseCode = 'GG';
              else if (p.course.includes('Polished')) courseCode = 'PDC';
              else if (p.course.includes('Design')) courseCode = 'JD';
              else if (p.course.includes('CAD')) courseCode = 'CAD';
              else courseCode = p.course.split(' ').map(function(w){return w[0];}).join('').toUpperCase();
            }
            var updates = {
              student_id: studentId,
              lead_stage: 'Enrolled',
              lead_sub_stage: 'Enrolled (' + courseCode + ')',
              lead_score: 100
            };
            PATCH('crm_leads', 'id=eq.' + encodeURIComponent(p.leadId), updates, function(eLead, lRes) {
              if (eLead) return cb(eLead, null);
              cb(null, { status: 'ok', studentId: studentId });
            });
          }
          
          if (p.amount && parseFloat(p.amount) > 0) {
            var feeRow = {
              student_id:   studentId,
              batch_code:   p.batchCode,
              centre:       p.centre || '',
              amount:       parseFloat(p.amount) || 0,
              payment_date: p.paymentDate || todayYMD(),
              payment_mode: p.paymentMode || 'UPI',
              receipt_no:   p.receiptNo || '',
              course_fee:   parseFloat(p.courseFee) || 0,
              gst_amount:   parseFloat(p.gstAmount) || 0,
              recorded_by:  p.recordedBy || ''
            };
            POST('student_fees', '', feeRow, function(eFee, fRes) {
              updateCRMLead();
            });
          } else {
            updateCRMLead();
          }
        });
      });
    });
  }

  function h_assignLeadRoundRobin(p, cb) {
    // Load routing rules from crm_routing_rules (admin-configurable)
    var centre = (p.centre || '').trim();
    GET('crm_routing_rules', 'is_active=eq.true&order=priority.asc', function(eRules, rules) {
      // Build a location map from DB rules
      var locationMap = {};
      if (!eRules && rules && rules.length) {
        rules.forEach(function(r) {
          locationMap[r.location] = {
            type: r.rule_type,
            counselor: r.counselor || '',
            counselors: r.counselors ? JSON.parse(r.counselors) : []
          };
        });
      } else {
        // Fallback hardcoded map if table not available yet
        locationMap = {
          'Mumbai':    { type: 'round-robin', counselors: ['Anuradha','Bianca','Omkar Kadam'] },
          'Bangalore': { type: 'direct', counselor: 'Nadiya' },
          'Bengaluru': { type: 'direct', counselor: 'Nadiya' },
          'Kolkata':   { type: 'direct', counselor: 'Arpita' },
          'Chennai':   { type: 'direct', counselor: 'Preethy' },
          'Pune':      { type: 'direct', counselor: 'Bianca' },
          'Ahmedabad': { type: 'direct', counselor: 'Anuradha' },
          'Lucknow':   { type: 'direct', counselor: 'Anuradha' },
          'Jaipur':    { type: 'direct', counselor: 'Kripa' },
          'Hyderabad': { type: 'direct', counselor: 'Rajini' },
          'Delhi':     { type: 'direct', counselor: 'Bianca' },
          '_default':  { type: 'direct', counselor: 'Bianca' }
        };
      }

      // Match centre to rule (exact, then partial, then default)
      var rule = locationMap[centre];
      if (!rule) {
        var key = Object.keys(locationMap).find(function(k) {
          return k !== '_default' && centre.toLowerCase().indexOf(k.toLowerCase()) >= 0;
        });
        rule = key ? locationMap[key] : (locationMap['_default'] || { type: 'direct', counselor: 'Bianca' });
      }

      if (rule.type !== 'round-robin' || !rule.counselors || !rule.counselors.length) {
        return cb(null, { status: 'ok', assignedTo: rule.counselor || 'Bianca' });
      }

      // Round Robin: use crm_rr_state table for pointer
      var rrKey = 'rr_' + centre.toLowerCase().replace(/\s+/g, '_');
      GET('crm_rr_state', 'key=eq.' + encodeURIComponent(rrKey) + '&select=key,pointer,counselors', function(eRR, rrRows) {
        var list = rule.counselors;
        var pointer = 0;

        if (!eRR && rrRows && rrRows.length) {
          try { list = JSON.parse(rrRows[0].counselors) || list; } catch(ex) {}
          pointer = parseInt(rrRows[0].pointer) || 0;
        }

        var assigned = list[pointer % list.length];
        var next = (pointer + 1) % list.length;

        if (!eRR && rrRows && rrRows.length) {
          PATCH('crm_rr_state', 'key=eq.' + encodeURIComponent(rrKey), { pointer: next, updated_at: new Date().toISOString() }, function() {});
        } else {
          POST('crm_rr_state', '', { key: rrKey, pointer: next, counselors: JSON.stringify(list), updated_at: new Date().toISOString() }, function() {});
        }
        cb(null, { status: 'ok', assignedTo: assigned });
      });
    });
  }

  function h_initiateCrossCentreUpsell(p, cb) {
    GET('crm_leads', 'id=eq.' + encodeURIComponent(p.leadId), function(eLead, rows) {
      if (eLead || !rows || !rows.length) return cb(eLead || new Error('Original lead not found'), null);
      var oldLead = rows[0];
      
      h_assignLeadRoundRobin({ centre: p.targetCentre }, function(eAssign, aRes) {
        var newOwner = (aRes && aRes.assignedTo) || '';
        
        var row = {
          first_name:     oldLead.first_name,
          last_name:      oldLead.last_name || '',
          email:          oldLead.email || '',
          mobile:         oldLead.mobile || '',
          course:         p.targetCourse,
          centre:         p.targetCentre,
          lead_stage:     'Alumni / Upsell',
          lead_sub_stage: 'Cross-Sell Initial',
          lead_owner:     newOwner,
          lead_co_owner:  oldLead.lead_owner,
          source:         'Internal Cross-Sell',
          student_id:     oldLead.student_id,
          notes:          'Cross-sold from ' + oldLead.centre + ' by ' + oldLead.lead_owner
        };
        POST('crm_leads', '', row, function(eCreate, cRes) {
          if (eCreate) return cb(eCreate, null);
          cb(null, { status: 'ok', id: cRes && cRes.length ? cRes[0].id : null });
        });
      });
    });
  }
}());

function ensureToastHost() {
  let host = document.getElementById('toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.className = 'toast-host';
    document.body.appendChild(host);
  }
  return host;
}

function showToast(message, type) {
  const host = ensureToastHost();
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + (type || 'success');
  toast.textContent = message;
  host.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 180);
  }, 3200);
}

function emptyState(icon, title, message, actionHtml) {
  return '<div class="empty-state"><div class="empty-icon">' + icon + '</div><div class="empty-title">' + title + '</div><div class="empty-copy">' + message + '</div>' + (actionHtml || '') + '</div>';
}

function loadingState(message) {
  return '<div class="spinner-wrap"><div class="spinner"></div><p>' + (message || 'Loading...') + '</p></div>';
}

function monthRange(anchor) {
  const d = anchor ? new Date(anchor) : new Date();
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return {
    start,
    end,
    fromDate: localDateISO(start),
    toDate: localDateISO(end),
    label: start.toLocaleDateString('en-IN', { month:'long', year:'numeric' })
  };
}

function localDateISO(date) {
  const d = new Date(date);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function attendanceStatusLabel(status) {
  return {
    completed:'Completed',
    pending:'Pending',
    upcoming:'Upcoming',
    cancelled:'Cancelled',
    holiday:'Holiday'
  }[status] || 'Scheduled';
}

function renderAttendanceCalendar(targetId, payload, opts) {
  const target = typeof targetId === 'string' ? document.getElementById(targetId) : targetId;
  if (!target) return;
  opts = opts || {};
  const events = (payload && payload.events ? payload.events : []).slice().sort((a,b)=>
    String(a.dateISO).localeCompare(String(b.dateISO)) || Number(a.sessNo || 0) - Number(b.sessNo || 0)
  );
  const range = monthRange((payload && payload.fromDate) || new Date());
  const todayISO = localDateISO(new Date());
  const byDate = {};
  events.forEach(ev => {
    if (!byDate[ev.dateISO]) byDate[ev.dateISO] = [];
    byDate[ev.dateISO].push(ev);
  });
  const first = new Date(range.start);
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - first.getDay());
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    const iso = localDateISO(d);
    const dayEvents = byDate[iso] || [];
    const inMonth = d.getMonth() === range.start.getMonth();
    const dayLabel = d.getDate();
    cells.push('<button type="button" class="att-cal-day' + (inMonth ? '' : ' muted') + (iso === todayISO ? ' today' : '') + '" data-date="' + iso + '">' +
      '<span class="att-cal-num">' + dayLabel + '</span>' +
      '<span class="att-cal-dots">' + dayEvents.slice(0,4).map(ev => '<i class="' + escShared(attendanceDotClass(ev)) + '">' + (ev.studentAttendance === 'present' ? '✓' : '') + '</i>').join('') + '</span>' +
      (dayEvents.length > 4 ? '<span class="att-cal-more">+' + (dayEvents.length - 4) + '</span>' : '') +
    '</button>');
  }
  const completed = events.filter(e => e.status === 'completed').length;
  const pending = events.filter(e => e.status === 'pending').length;
  const upcoming = events.filter(e => e.status === 'upcoming').length;
  const cancelled = events.filter(e => e.status === 'cancelled').length;
  const agenda = events.length ? events.map(ev => {
    const pct = Number(ev.totalStudents) ? Math.round((Number(ev.presentCount) || 0) * 100 / Number(ev.totalStudents)) : 0;
    const studentText = ev.studentAttendance ? (ev.studentAttendance === 'present' ? 'Present' : 'Not marked') : attendanceStatusLabel(ev.status);
    return '<div class="att-agenda-row ' + escShared(ev.status || 'upcoming') + '">' +
      '<div class="att-agenda-date"><strong>' + escShared(ev.day || '') + '</strong><span>' + escShared(ev.month || '') + '</span></div>' +
      '<div class="att-agenda-main"><div class="att-agenda-title">' + escShared(ev.batchCode || '') + (ev.sessNo ? ' · Session ' + escShared(ev.sessNo) : '') + '</div>' +
      '<div class="att-agenda-meta">' + escShared(ev.course || '') + (ev.instructor ? ' · ' + escShared(ev.instructor) : '') + '</div>' +
      '<div class="att-agenda-topic">' + escShared(ev.topic || 'Topic not set') + '</div></div>' +
      '<div class="att-agenda-stat"><span class="att-status ' + escShared(ev.status || 'upcoming') + '">' + escShared(studentText) + '</span>' +
      (ev.totalStudents ? '<small>' + escShared(ev.presentCount || 0) + '/' + escShared(ev.totalStudents) + ' · ' + pct + '%</small>' : '') + '</div>' +
    '</div>';
  }).join('') : emptyState('📅', 'No attendance items this month', 'Past and upcoming sessions will appear here once the schedule is available.');
  target.innerHTML =
    '<div class="att-cal-shell">' +
      '<div class="att-cal-head"><div><div class="section-tag" style="margin-bottom:0">' + escShared(opts.tag || 'Attendance Calendar') + '</div><h2>' + escShared(opts.title || range.label) + '</h2></div>' +
      '<div class="att-cal-actions"><button type="button" class="btn btn-outline" data-cal-nav="prev">Previous</button><button type="button" class="btn btn-outline" data-cal-nav="today">Today</button><button type="button" class="btn btn-outline" data-cal-nav="next">Next</button></div></div>' +
      '<div class="att-cal-summary"><span><b>' + completed + '</b> completed</span><span><b>' + pending + '</b> pending</span><span><b>' + upcoming + '</b> upcoming</span><span><b>' + cancelled + '</b> cancelled</span></div>' +
      '<div class="att-cal-week"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>' +
      '<div class="att-cal-grid">' + cells.join('') + '</div>' +
      '<div class="att-cal-legend"><span><i class="completed"></i>Completed</span><span><i class="pending"></i>Pending</span><span><i class="upcoming"></i>Upcoming</span><span><i class="cancelled"></i>Cancelled</span></div>' +
      '<div class="att-agenda">' + agenda + '</div>' +
    '</div>';
  if (opts.onNavigate) {
    target.querySelectorAll('[data-cal-nav]').forEach(btn => btn.onclick = function() {
      const dir = this.getAttribute('data-cal-nav');
      const next = dir === 'today' ? new Date() : new Date(range.start);
      if (dir === 'prev') next.setMonth(next.getMonth() - 1);
      if (dir === 'next') next.setMonth(next.getMonth() + 1);
      opts.onNavigate(next);
    });
  }
}

function attendanceDotClass(ev) {
  if (ev && ev.studentAttendance === 'present') return 'student-present';
  if (ev && ev.studentAttendance === 'absent') return 'student-missed';
  return (ev && ev.status) || 'upcoming';
}

function escShared(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}

const CSS_VARS = `
:root{
  --navy:#0D1B2E;--navy2:#1A2F4E;--gold:#C9A84C;--gold-light:#E8C97A;--gold-pale:#F9F3E3;
  --white:#FDFCF9;--off:#F4F1EB;--muted:#8A8070;--border:rgba(201,168,76,0.2);
  --teal:#1D9E75;--red:#C94A4A;--blue:#185FA5;
  --r-sm:8px;--r-md:16px;--r-lg:28px;--radius:var(--r-md);
  --shadow:0 10px 32px rgba(13,27,46,0.08);
  --shadow-hover:0 16px 40px rgba(13,27,46,0.14);
  --ease:cubic-bezier(.16,1,.3,1);
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:"Plus Jakarta Sans",sans-serif;background:linear-gradient(180deg,#FBFAF6 0%,var(--off) 42%,#EEE8DC 100%);color:var(--navy);min-height:100vh;font-size:15px;line-height:1.6}
/* Widened 2026-08-21, per instruction: the fixed 1040px cap left large empty gutters on
   any normal laptop/desktop screen, on every portal (this rule is shared via CSS_VARS,
   loaded by counselor/instructor/admin/student/etc. alike) — most visible on data-heavy
   tables like Cashfree Reconciliation, which had to horizontal-scroll well before the
   window ran out of room. 1800px lets the page use almost the full width of a normal
   monitor while still capping on ultra-wide/4K displays so paragraph text and cards don't
   stretch to an uncomfortable, hard-to-read width. Every grid/card layout in this file
   uses fr/auto-fit units rather than fixed pixel columns, so widening the outer wrap just
   gives them more room — nothing was hard-coded to the old 1040px. */
.wrap{max-width:1800px;margin:0 auto;padding:20px 16px 60px}
.site-header{background:linear-gradient(135deg,var(--navy),var(--navy2));border-radius:var(--r-lg);margin-bottom:22px;overflow:hidden;box-shadow:0 20px 48px rgba(13,27,46,.20);position:relative}
/* Same faceted diamond-crown motif used behind the public site's hero text —
   barely visible, drifting almost imperceptibly slowly — so every portal's
   header carries the same brand texture as the marketing site. */
.site-header::before{content:'';position:absolute;inset:-15%;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'><g fill='none' stroke='%23C9A84C' stroke-width='1'><path d='M110 10 L210 90 L160 210 L60 210 L10 90 Z'/><path d='M110 10 L110 210'/><path d='M10 90 L210 90'/><path d='M110 10 L60 210'/><path d='M110 10 L160 210'/><path d='M10 90 L110 210'/><path d='M210 90 L110 210'/></g></svg>");background-repeat:repeat;background-size:180px 180px;opacity:0.07;z-index:0;pointer-events:none;animation:facet-drift 120s linear infinite}
@keyframes facet-drift{from{transform:rotate(0deg)}to{transform:rotate(1turn)}}
@media (prefers-reduced-motion: reduce){.site-header::before{animation:none}}
.site-header::after{content:'';position:absolute;left:24px;right:24px;bottom:0;height:1px;background:linear-gradient(90deg,transparent,var(--gold) 20%,var(--gold) 80%,transparent);z-index:1}
.hdr-logo{padding:22px 24px 14px;display:flex;align-items:center;justify-content:center;position:relative;z-index:1}
.hdr-logo img{height:36px;width:auto}
.hdr-divider{height:1px;background:rgba(201,168,76,0.3);margin:0 24px;position:relative;z-index:1}
.hdr-band{padding:4px 24px 22px;text-align:center;position:relative;z-index:1}
.hdr-label{font-family:"Playfair Display",serif;font-weight:700;font-size:24px;letter-spacing:.01em;text-transform:none;color:#fff}
.hdr-sub{font-size:11.5px;color:rgba(255,255,255,0.45);letter-spacing:.04em;text-transform:uppercase;margin-top:6px}
.card{background:rgba(253,252,249,.96);border-radius:var(--r-md);border:1px solid var(--border);padding:22px;margin-bottom:16px;box-shadow:var(--shadow);transition:box-shadow .35s var(--ease),transform .35s var(--ease)}
.card:hover{box-shadow:var(--shadow-hover);transform:translateY(-2px)}
.section-tag{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--gold);margin-bottom:5px}
.card h2{font-size:18px;font-weight:600;color:var(--navy);margin-bottom:4px}
.card .sub{font-size:13px;color:var(--muted);margin-bottom:18px;line-height:1.5}
.field{margin-bottom:14px}
.field label{display:block;font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:5px}
.field input,.field select,.field textarea{width:100%;padding:10px 14px;border:1.5px solid var(--border);border-radius:8px;font-family:"Plus Jakarta Sans",sans-serif;font-size:14px;background:var(--white);color:var(--navy);outline:none;transition:border-color .2s}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--gold)}
.field .auto-val{background:var(--gold-pale);font-weight:600;font-size:13px;color:#6b4c10}
.field textarea{resize:vertical;min-height:70px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 22px;border-radius:var(--r-sm);font-family:"Plus Jakarta Sans",sans-serif;font-size:14px;font-weight:600;cursor:pointer;border:none;transition:all .3s var(--ease)}
.btn-gold{background:var(--gold);color:var(--navy);width:100%}
.btn-gold:hover{background:var(--gold-light);transform:translateY(-1px);box-shadow:0 8px 20px rgba(201,168,76,.3)}
.btn-gold:disabled{opacity:.5;cursor:not-allowed}
.btn-outline{background:transparent;border:1.5px solid var(--border);color:var(--muted)}
.btn-outline:hover{border-color:var(--gold);color:var(--navy)}
.btn-danger{background:transparent;border:1.5px solid var(--red);color:var(--red)}
.spinner-wrap{text-align:center;padding:32px}
.spinner{width:30px;height:30px;border:3px solid var(--border);border-top-color:var(--gold);border-radius:50%;animation:spin .7s linear infinite;margin:0 auto 12px}
@keyframes spin{to{transform:rotate(360deg)}}
.spinner-wrap p{font-size:13px;color:var(--muted)}
.err-box{background:#FEF2F2;border:1px solid rgba(201,74,74,.3);border-radius:8px;padding:10px 14px;font-size:12px;color:var(--red);margin-top:10px;display:none}
.err-box.show{display:block}
.info-box{background:var(--gold-pale);border-left:3px solid var(--gold);border-radius:0 8px 8px 0;padding:10px 14px;font-size:12px;color:#6b4c10;margin-bottom:14px;line-height:1.6}
.badge{display:inline-block;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600}
.badge-green{background:#E8F5EE;color:#1a7a3c}
.badge-red{background:#FEF2F2;color:var(--red)}
.badge-amber{background:var(--gold-pale);color:#B87A10}
.badge-blue{background:#EEF4FB;color:var(--blue)}
.screen{display:none}.screen.active{display:block}
.tab-bar{display:flex;gap:6px;background:rgba(13,27,46,.97);border-radius:var(--r-md);padding:8px;margin-bottom:24px;overflow-x:auto;position:sticky;top:8px;z-index:5;box-shadow:0 12px 28px rgba(13,27,46,.18)}
.tab{flex:1;min-width:max-content;padding:11px 18px;border-radius:var(--r-sm);font-size:13px;font-weight:700;text-align:center;cursor:pointer;color:rgba(255,255,255,.5);transition:all .3s var(--ease);border:none;background:transparent;font-family:"Plus Jakarta Sans",sans-serif;white-space:nowrap;letter-spacing:.01em}
.tab:hover{color:rgba(255,255,255,.85);background:rgba(255,255,255,.07)}
.tab.active{background:var(--gold);color:var(--navy);box-shadow:0 4px 14px rgba(201,168,76,.35);transform:translateY(-1px)}
.tab-content{display:none}.tab-content.active{display:block}
.dashboard-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px}
.summary-tile{background:var(--white);border:1px solid var(--border);border-radius:var(--r-md);padding:14px 15px;box-shadow:0 3px 14px rgba(13,27,46,.06);min-height:92px;transition:box-shadow .3s var(--ease),transform .3s var(--ease)}
.summary-tile:hover{box-shadow:var(--shadow-hover);transform:translateY(-2px)}
.summary-tile .k{font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.summary-tile .v{font-family:"JetBrains Mono",monospace;font-size:28px;line-height:1.1;font-weight:700;color:var(--navy);margin-top:8px}
.summary-tile .s{font-size:11px;color:var(--muted);margin-top:4px;line-height:1.35}
.summary-tile.warn{border-color:rgba(201,74,74,.22);background:#FFF8F5}
.summary-tile.ok{border-color:rgba(29,158,117,.2);background:#F4FBF7}
.empty-state{text-align:center;border:1px dashed rgba(138,128,112,.35);background:rgba(244,241,235,.55);border-radius:10px;padding:28px 18px;color:var(--muted)}
.empty-icon{font-size:26px;line-height:1;margin-bottom:10px}
.empty-title{font-size:15px;font-weight:700;color:var(--navy);margin-bottom:4px}
.empty-copy{font-size:13px;max-width:420px;margin:0 auto;line-height:1.5}
.compact-table{width:100%;border-collapse:separate;border-spacing:0 7px;font-size:13px}
.compact-table th{text-align:left;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);padding:0 10px 2px}
.compact-table td{background:var(--off);padding:10px;border-top:1px solid transparent;border-bottom:1px solid transparent;vertical-align:middle}
.compact-table td:first-child{border-radius:8px 0 0 8px}
.compact-table td:last-child{border-radius:0 8px 8px 0;text-align:right}
.search-input{width:100%;padding:10px 14px;border:1.5px solid var(--border);border-radius:8px;font-family:"Plus Jakarta Sans",sans-serif;font-size:13px;background:var(--white);color:var(--navy);outline:none;margin-bottom:10px}
.search-input:focus{border-color:var(--gold)}
.timeline-list{position:relative;display:grid;gap:12px;margin-top:8px}
.timeline-card{position:relative;border:1px solid var(--border);border-radius:var(--r-md);background:var(--white);padding:14px 16px 14px 20px;box-shadow:0 2px 12px rgba(13,27,46,.05);transition:box-shadow .3s var(--ease),transform .3s var(--ease)}
.timeline-card:hover{box-shadow:var(--shadow-hover);transform:translateY(-1px)}
.timeline-card:before{content:"";position:absolute;left:8px;top:18px;width:7px;height:7px;border-radius:50%;background:var(--gold)}
.timeline-card.today{background:var(--gold-pale);border-color:rgba(201,168,76,.65)}
.timeline-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.timeline-title{font-size:14px;font-weight:800;color:var(--navy)}
.timeline-meta{font-size:11px;color:var(--muted);margin-top:2px}
.timeline-topic{font-size:13px;color:var(--navy);margin-top:8px;line-height:1.45}
.timeline-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.att-cal-shell{border:1px solid var(--border);border-radius:10px;background:var(--white);padding:14px;margin-top:14px}
.att-cal-head{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:10px}
.att-cal-head h2{margin:0;font-size:18px}
.att-cal-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.att-cal-actions .btn{width:auto;padding:7px 10px;font-size:12px}
.att-cal-summary{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.att-cal-summary span{border:1px solid var(--border);border-radius:8px;padding:6px 9px;font-size:11px;color:var(--muted);background:var(--off)}
.att-cal-summary b{font-family:"JetBrains Mono",monospace;color:var(--navy)}
.att-cal-week,.att-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.att-cal-week{font-size:10px;font-weight:800;color:var(--muted);letter-spacing:.06em;text-transform:uppercase;text-align:center;margin-bottom:6px}
.att-cal-day{min-height:58px;border:1px solid var(--border);border-radius:8px;background:#fff;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:7px;cursor:default;font-family:"Plus Jakarta Sans",sans-serif;color:var(--navy)}
.att-cal-day.muted{opacity:.34;background:var(--off)}
.att-cal-day.today{border-color:var(--gold);background:var(--gold-pale)}
.att-cal-num{font-family:"JetBrains Mono",monospace;font-size:12px;font-weight:800}
.att-cal-dots{display:flex;gap:3px;flex-wrap:wrap}
.att-cal-dots i,.att-cal-legend i{width:12px;height:12px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center}
.att-cal-dots i{box-shadow:0 0 0 2px rgba(253,252,249,.95)}
.att-cal-more{font-size:9px;color:var(--muted)}
.att-cal-legend{display:flex;gap:12px;flex-wrap:wrap;margin:10px 0 12px;font-size:11px;color:var(--muted)}
.att-cal-legend span{display:inline-flex;align-items:center;gap:5px}
.att-cal-dots .completed,.att-cal-legend .completed{background:#168B57;color:#fff}
.att-cal-dots .pending,.att-cal-legend .pending{background:var(--red);color:#fff}
.att-cal-dots .upcoming,.att-cal-legend .upcoming{background:var(--gold);color:#fff}
.att-cal-dots .cancelled,.att-cal-legend .cancelled{background:var(--muted);color:#fff}
.att-status.completed{background:#E8F5EE;color:#1a7a3c}
.att-status.pending{background:#FEF2F2;color:var(--red)}
.att-status.upcoming{background:var(--gold-pale);color:#B87A10}
.att-status.cancelled{background:#E5E1D8;color:var(--muted)}
.att-cal-dots .student-present,.att-cal-legend .student-present{width:14px;height:14px;background:#168B57;color:#fff;font-size:9px;font-weight:900;line-height:1}
.att-cal-dots .student-missed,.att-cal-legend .student-missed{width:12px;height:12px;background:var(--red);color:#fff}
.att-agenda{display:grid;gap:8px}
.att-agenda-row{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:10px;align-items:center;border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--off)}
.att-agenda-row.completed{background:#F4FBF7}.att-agenda-row.pending{background:#FFF8F5}.att-agenda-row.upcoming{background:#FFFCF2}.att-agenda-row.cancelled{opacity:.72}
.att-agenda-date{text-align:center;border-right:1px solid var(--border);padding-right:8px}
.att-agenda-date strong{display:block;font-family:"JetBrains Mono",monospace;font-size:18px;line-height:1;color:var(--navy)}
.att-agenda-date span{display:block;font-size:10px;text-transform:uppercase;color:var(--muted);font-weight:800}
.att-agenda-title{font-size:13px;font-weight:800;color:var(--navy)}
.att-agenda-meta,.att-agenda-topic{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.att-agenda-topic{color:var(--navy);margin-top:2px}
.att-agenda-stat{text-align:right;min-width:86px}
.att-status{display:inline-flex;border-radius:999px;padding:3px 8px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}
.att-agenda-stat small{display:block;font-size:10px;color:var(--muted);margin-top:3px}
.toast-host{position:fixed;right:16px;bottom:16px;display:grid;gap:8px;z-index:9999;max-width:min(360px,calc(100vw - 32px))}
.toast{transform:translateY(8px);opacity:0;border-radius:10px;padding:11px 14px;background:var(--navy);color:var(--white);box-shadow:0 14px 34px rgba(13,27,46,.24);font-size:13px;font-weight:600;transition:opacity .18s,transform .18s}
.toast.show{opacity:1;transform:translateY(0)}
.toast-error{background:#8D2D2D}.toast-info{background:var(--navy2)}.toast-warn{background:#8A6D1E}
.no-print{display:initial}
@media(max-width:760px){.dashboard-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.wrap{padding:12px 12px 50px}.card{padding:18px 16px}.compact-table thead{display:none}.compact-table,.compact-table tbody,.compact-table tr,.compact-table td{display:block;width:100%}.compact-table tr{background:var(--off);border-radius:8px;margin-bottom:8px;padding:8px 10px}.compact-table td{background:transparent;padding:3px 0}.compact-table td:last-child{text-align:left}.att-cal-head{align-items:flex-start;flex-direction:column}.att-cal-actions{justify-content:flex-start}.att-cal-day{min-height:46px;padding:5px}.att-agenda-row{grid-template-columns:44px minmax(0,1fr);align-items:start}.att-agenda-stat{text-align:left;grid-column:2}}
@media(max-width:430px){.dashboard-summary{grid-template-columns:1fr}.hdr-logo img{height:32px}}
`;

const COURSE_FEES_JS = {
  'Diamond Graduate':                    {fee:165900,regFee:0,gst:18},
  'Colored Stone Graduate':              {fee:185900,regFee:0,gst:18},
  'Graduate Gemologist':                 {fee:351800,regFee:0,gst:18},
  // JewelPad Design = offline/on-campus delivery. Price updated — was ₹41,900 (that old
  // rate still shows correctly on every already-saved record from before this change,
  // since Update Fee now always keeps an existing record's own saved course fee rather
  // than re-pulling today's catalog price — see openFeeForm in counselor.html).
  'JewelPad Design':                     {fee:49900, regFee:0,    gst:18},
  // Online delivery of the same JewelPad program — this course never had its own catalog
  // entry before (only 'JewelPad Design' existed), so any genuinely-online batch had no
  // correct option and defaulted to the offline rate; see
  // migration_jewelpad_online_correction.sql for the retroactive fix to batches/students
  // mischarged under 'JewelPad Design' before this course existed. Price updated from the
  // original ₹35,900 — same "existing records keep their own saved fee" protection applies.
  'JewelPad Online':                     {fee:41900, regFee:0,    gst:18},
  'Navratna Masterclass (10 Half Days)': {fee:51900, regFee:0,    gst:18},
  'Navratna Masterclass (5 Full Days)':  {fee:51900, regFee:0,    gst:18},
  // Revised 2026-07-25 per Sunil: was 285500.
  'Gem-A Foundation':                    {fee:337000,regFee:0,    gst:18},
  // Revised 2026-07-25 per Sunil: was 422500.
  'Gem-A Diploma':                       {fee:499000,regFee:0,    gst:18},
  // Revised 2026-07-25 per Sunil: was 103900.
  'Jewelry Design Manual':               {fee:125900,regFee:0,    gst:18},
  'Polished Diamond Grading':            {fee:99900, regFee:0,    gst:18},
  'Small Diamond Assortment':            {fee:14900, regFee:0,    gst:18},
  'Rough Diamond':                       {fee:51900, regFee:0,    gst:18},
  'iRES':                                {fee:35900, regFee:0,    gst:18},
  // Revised 2026-08-17 per Sunil: was 25900, now 29900 + GST.
  // 'Diamond Essential: The 5C's' (below) is the current display name — this old key is
  // kept only so any batch/fee record already stamped with it still resolves correctly.
  'Diamond Essentials 5Cs':            {fee:29900, regFee:0,    gst:18},
  // Revised 2026-07-25 per Sunil: was 82900. This is "Jewelry Design CAD Rhino" — the CAD
  // (Rhino software) track of Jewelry Design Graduate, aliased below as 'CAD Design'.
  'JD-CAD':                              {fee:125900, regFee:0,    gst:18},
  'Smart Learning DG':                   {fee:114900,regFee:0,    gst:18},
  'Smart Learning CSG':                  {fee:114900,regFee:0,    gst:18},
  'Smart Learning GG':                   {fee:229800,regFee:0,    gst:18},
  // Revised 2026-08-17 per Sunil: was 25900, now 29900 + GST.
  // New 2026-07-25 per Sunil — same course as 'Diamond Essentials 5Cs' above under its
  // current display name; added to COURSES so it's actually selectable in Batch Setup/CRM.
  'Diamond Essential: The 5C\'s':        {fee:29900, regFee:0,    gst:18},
  // New 2026-10-16 per Sunil. Both run 3 full days or 5 half days.
  // Revised 2026-11-19 per Sunil: Pearl Grading was 29900, now 14900 + GST (sold along with
  // Graduate Gemologist); Pearl Grading Advance was 59900, now 29900 + GST.
  'Pearl Grading':                       {fee:14900, regFee:0,    gst:18},
  'Pearl Grading Advance':               {fee:29900, regFee:0,    gst:18},
  // New 2026-11-19 per Sunil: Diploma in Pearls, 59900 + GST (was in COURSES with no price).
  'Diploma in Pearls':                   {fee:59900, regFee:0,    gst:18},
  // New 2026-10-21 per Sunil. Runs 5 half days. ₹25,900 + GST.
  'Jewelry Business Essentials':         {fee:25900, regFee:0,    gst:18},
  // New 2026-10-28 per Sunil. Online delivery of the same programme, minus the
  // factory visit: four half days instead of five. ₹14,900 + GST.
  'Jewelry Business Essentials Online':  {fee:14900, regFee:0,    gst:18},
  // The 5 entries below are current-name aliases for courses above that were renamed in the
  // batch-creation Course dropdown without this catalog being updated to match — confirmed
  // with the counsellor team, same price carries over under the new name. The old-name keys
  // above are kept as-is (not deleted) so any batch/fee record still stamped with the old
  // course string continues to resolve correctly.
  'CAD Design':                          {fee:125900, regFee:0,    gst:18}, // = 'JD-CAD'
  'Rough Diamond Graduate':              {fee:51900, regFee:0,    gst:18}, // = 'Rough Diamond'
  'Identification of RES':               {fee:35900, regFee:0,    gst:18}, // = 'iRES'
  // Diamond/Coloured Stone "Integrated" = recorded online lectures + 5/10 full practical
  // days on-site — same program as "Smart Learning DG/CSG" under its current name.
  'Diamond Graduate Integrated':         {fee:114900,regFee:0,    gst:18}, // = 'Smart Learning DG'
  'Coloured Stone Integrated':           {fee:114900,regFee:0,    gst:18}  // = 'Smart Learning CSG'
};

// ── Central Money Formatting Utilities ────────────────────────
function money(v) {
  return '₹' + Math.round(Number(v) || 0).toLocaleString('en-IN');
}

function moneyShort(v) {
  const val = Number(v) || 0;
  if (val >= 10000000) {
    return '₹' + (val / 10000000).toFixed(2) + ' Cr';
  } else if (val >= 100000) {
    return '₹' + (val / 100000).toFixed(2) + 'L';
  }
  return '₹' + Math.round(val).toLocaleString('en-IN');
}

function amtL(v) {
  v = Number(v)||0;
  if (v >= 10000000) return '₹'+(v/10000000).toFixed(2)+'Cr';
  if (v >= 100000)   return '₹'+(v/100000).toFixed(2)+'L';
  if (v >= 1000)     return '₹'+(v/1000).toFixed(1)+'K';
  return '₹'+v;
}

// ══════════════════════════════════════════════════════════════
// DIAMOND CALCULATOR — shared UI mounted in both instructor-portal.html
// (Diamond Calculator tab, with a Present toggle for projecting on screen)
// and student.html (Calculator tab).
//
// This is a pure arithmetic tool: the instructor/student types in a
// per-carat rate they've looked up themselves (e.g. from their own
// Rapaport/price-list subscription) and the tool just does the math.
// No price-list data is stored, fetched, or displayed by this app.
//
// The weight-estimator's shape factors are standard published
// gemological rule-of-thumb approximations (common knowledge across
// GIA-style trade references) — they are generic geometric estimates,
// not derived from or affiliated with Rapaport in any way, and are
// explicitly labeled as estimates only.
// ══════════════════════════════════════════════════════════════
window.DiamondCalc = (function () {
  const SHAPES = [
    { key: 'round',    label: 'Round',    factor: 0.0061,  mode: 'round' },
    { key: 'princess', label: 'Princess', factor: 0.0080,  mode: 'lwd' },
    { key: 'emerald',  label: 'Emerald',  factor: 0.0080,  mode: 'lwd' },
    { key: 'oval',     label: 'Oval',     factor: 0.0062,  mode: 'lwd' },
    { key: 'marquise', label: 'Marquise', factor: 0.00565, mode: 'lwd' },
    { key: 'pear',     label: 'Pear',     factor: 0.0060,  mode: 'lwd' },
    { key: 'heart',    label: 'Heart',    factor: 0.0059,  mode: 'lwd' },
    { key: 'cushion',  label: 'Cushion',  factor: 0.0080,  mode: 'lwd' },
    { key: 'radiant',  label: 'Radiant',  factor: 0.0081,  mode: 'lwd' },
    { key: 'asscher',  label: 'Asscher',  factor: 0.0080,  mode: 'lwd' }
  ];
  const COLORS = ['D','E','F','G','H','I','J','K','L','M','N'];
  const CLARITIES = ['FL','IF','VVS1','VVS2','VS1','VS2','SI1','SI2','SI3','I1','I2','I3'];

  function escDC(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function fmtUsd(n) { if (!isFinite(n)) return '—'; return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function fmtInr(n) { if (!isFinite(n)) return '—'; return '₹' + Math.round(n).toLocaleString('en-IN'); }

  // ── Live USD→INR rate (fetched once per page load, shared across every mounted
  // calculator) — exchange rates are freely available public market data, unlike
  // Rapaport's price list, so a live fetch here carries none of those concerns.
  let liveRate = null;
  let liveRateIsFallback = false;
  let ratePromise = null;
  const RATE_FALLBACK = 87.0; // last-known approximate — only used if every live source fails
  const currencyByContainer = {};
  const showFormulaByContainer = {};
  const lastResults = {};

  function fetchLiveRate() {
    if (ratePromise) return ratePromise;
    const sources = [
      { url: 'https://open.er-api.com/v6/latest/USD', pick: function(d) { return d && d.rates && d.rates.INR; } },
      { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', pick: function(d) { return d && d.usd && d.usd.inr; } }
    ];
    ratePromise = (async function() {
      for (const src of sources) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(function() { controller.abort(); }, 4000);
          const r = await fetch(src.url, { signal: controller.signal });
          clearTimeout(timeout);
          if (!r.ok) continue;
          const d = await r.json();
          const rate = src.pick(d);
          if (rate && isFinite(rate)) { liveRate = rate; liveRateIsFallback = false; return rate; }
        } catch (err) { /* try next source */ }
      }
      liveRate = RATE_FALLBACK;
      liveRateIsFallback = true;
      return liveRate;
    })();
    return ratePromise;
  }

  function _fmtMoney(amountUsd, containerId) {
    const cur = currencyByContainer[containerId] || 'usd';
    if (cur === 'inr') return fmtInr(amountUsd * (liveRate || RATE_FALLBACK));
    return fmtUsd(amountUsd);
  }

  function _updateRateNote(containerId) {
    const el = document.getElementById(containerId + '-rate-note');
    if (!el) return;
    if (liveRate == null) { el.textContent = 'Fetching live rate…'; return; }
    el.textContent = '1 USD = ' + fmtInr(liveRate) + (liveRateIsFallback ? ' (approx., live rate unavailable)' : ' (live)');
  }

  function mount(containerId, opts) {
    opts = opts || {};
    const root = document.getElementById(containerId);
    if (!root) return;
    const p = containerId + '-'; // id prefix so two mounts on the same page never collide
    currencyByContainer[containerId] = 'usd';
    // Instructors see the worked formula (useful for teaching); students get the estimated
    // weight only, so they have to do the arithmetic themselves rather than read it off.
    showFormulaByContainer[containerId] = opts.showFormula !== false;

    root.innerHTML =
      '<div class="dcalc-wrap" id="' + p + 'wrap">' +
        '<div class="dcalc-subtabs">' +
          '<div class="dcalc-subtabs-left">' +
            '<button type="button" class="dcalc-subtab active" data-tab="price" onclick="DiamondCalc._switch(\'' + containerId + '\',\'price\')">💰 Price Calculator</button>' +
            '<button type="button" class="dcalc-subtab" data-tab="weight" onclick="DiamondCalc._switch(\'' + containerId + '\',\'weight\')">📐 Weight Estimator</button>' +
            '<button type="button" class="dcalc-subtab" data-tab="reverse" onclick="DiamondCalc._switch(\'' + containerId + '\',\'reverse\')">🔄 Reverse Solve</button>' +
          '</div>' +
          '<div class="dcalc-subtabs-right">' +
            '<div class="dcalc-currency-toggle">' +
              '<button type="button" class="dcalc-cur-btn active" data-cur="usd" onclick="DiamondCalc._setCurrency(\'' + containerId + '\',\'usd\')">$ USD</button>' +
              '<button type="button" class="dcalc-cur-btn" data-cur="inr" onclick="DiamondCalc._setCurrency(\'' + containerId + '\',\'inr\')">₹ INR</button>' +
            '</div>' +
            '<span class="dcalc-rate-note" id="' + p + 'rate-note">Fetching live rate…</span>' +
            (opts.presentationToggle ? '<button type="button" class="dcalc-present-btn" id="' + p + 'present-btn" onclick="DiamondCalc._togglePresent(\'' + containerId + '\')">🖥️ Present</button>' : '') +
          '</div>' +
        '</div>' +

        '<div class="dcalc-panel active" data-panel="price">' +
          '<p class="dcalc-note">Enter the actual per-carat rate (in US$, not the "hundreds" shorthand some price sheets print) that you\'ve looked up from your own price-list subscription — this tool only does the arithmetic; it doesn\'t store or look up any price data itself.</p>' +
          '<div class="dcalc-grid">' +
            '<div class="dcalc-field"><label>Carat Weight</label><input type="number" step="0.01" min="0" id="' + p + 'price-carat" placeholder="e.g. 1.05"></div>' +
            '<div class="dcalc-field"><label>Color</label><select id="' + p + 'price-color">' + COLORS.map(function(c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
            '<div class="dcalc-field"><label>Clarity</label><select id="' + p + 'price-clarity">' + CLARITIES.map(function(c) { return '<option' + (c === 'SI1' ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
            '<div class="dcalc-field"><label>Rate per Carat (US$)</label><input type="number" step="1" min="0" id="' + p + 'price-rate" placeholder="e.g. 6300"></div>' +
            '<div class="dcalc-field"><label>Discount %</label><input type="number" step="0.1" min="0" max="100" id="' + p + 'price-pct" placeholder="e.g. 20"></div>' +
          '</div>' +
          '<button type="button" class="btn btn-gold dcalc-calc-btn" style="width:auto" onclick="DiamondCalc._calcPrice(\'' + containerId + '\')">Calculate</button>' +
          '<div class="dcalc-result" id="' + p + 'price-result"></div>' +
        '</div>' +

        '<div class="dcalc-panel" data-panel="weight">' +
          '<p class="dcalc-note">Standard published gemological rule-of-thumb formulas — estimates only. Always confirm true weight by weighing the stone (measurement-based estimates can vary ±5–10%).</p>' +
          '<div class="dcalc-grid">' +
            '<div class="dcalc-field"><label>Shape</label><select id="' + p + 'wt-shape" onchange="DiamondCalc._toggleWeightShape(\'' + containerId + '\')">' + SHAPES.map(function(s) { return '<option value="' + s.key + '">' + s.label + '</option>'; }).join('') + '</select></div>' +
            '<div class="dcalc-field" id="' + p + 'wt-diameter-field"><label>Diameter (mm)</label><input type="number" step="0.01" min="0" id="' + p + 'wt-diameter" placeholder="e.g. 6.50"></div>' +
            '<div class="dcalc-field" id="' + p + 'wt-length-field" style="display:none"><label>Length (mm)</label><input type="number" step="0.01" min="0" id="' + p + 'wt-length" placeholder="e.g. 8.00"></div>' +
            '<div class="dcalc-field" id="' + p + 'wt-width-field" style="display:none"><label>Width (mm)</label><input type="number" step="0.01" min="0" id="' + p + 'wt-width" placeholder="e.g. 5.00"></div>' +
            '<div class="dcalc-field"><label>Depth (mm)</label><input type="number" step="0.01" min="0" id="' + p + 'wt-depth" placeholder="e.g. 3.95"></div>' +
          '</div>' +
          '<button type="button" class="btn btn-gold dcalc-calc-btn" style="width:auto" onclick="DiamondCalc._calcWeight(\'' + containerId + '\')">Estimate Weight</button>' +
          '<div class="dcalc-result" id="' + p + 'wt-result"></div>' +
        '</div>' +

        '<div class="dcalc-panel" data-panel="reverse">' +
          '<p class="dcalc-note">Given a target price, solve backward for the implied rate or discount.</p>' +
          '<div class="dcalc-field" style="max-width:260px;margin-bottom:14px">' +
            '<label>Solve For</label>' +
            '<select id="' + p + 'rev-mode" onchange="DiamondCalc._toggleReverseMode(\'' + containerId + '\')">' +
              '<option value="pct">Discount %</option>' +
              '<option value="rate">Rate per Carat</option>' +
            '</select>' +
          '</div>' +
          '<div class="dcalc-grid">' +
            '<div class="dcalc-field"><label>Carat Weight</label><input type="number" step="0.01" min="0" id="' + p + 'rev-carat" placeholder="e.g. 1.05"></div>' +
            '<div class="dcalc-field"><label>Target Total Price (US$)</label><input type="number" step="1" min="0" id="' + p + 'rev-target" placeholder="e.g. 5200"></div>' +
            '<div class="dcalc-field" id="' + p + 'rev-rate-field"><label>Rate per Carat (US$)</label><input type="number" step="1" min="0" id="' + p + 'rev-rate" placeholder="e.g. 6300"></div>' +
            '<div class="dcalc-field" id="' + p + 'rev-pct-field" style="display:none"><label>Discount %</label><input type="number" step="0.1" min="0" max="100" id="' + p + 'rev-pct" placeholder="e.g. 20"></div>' +
          '</div>' +
          '<button type="button" class="btn btn-gold dcalc-calc-btn" style="width:auto" onclick="DiamondCalc._calcReverse(\'' + containerId + '\')">Solve</button>' +
          '<div class="dcalc-result" id="' + p + 'rev-result"></div>' +
        '</div>' +
      '</div>';

    fetchLiveRate().then(function() {
      _updateRateNote(containerId);
      // If a result was already computed and someone's viewing it in INR, refresh
      // it now that the live rate (rather than the fallback) has come in.
      _renderPriceResult(containerId);
      _renderReverseResult(containerId);
    });
  }

  function _switch(containerId, tab) {
    const root = document.getElementById(containerId);
    if (!root) return;
    const wrap = root.querySelector('.dcalc-wrap');
    if (!wrap) return;
    wrap.querySelectorAll('.dcalc-subtab').forEach(function(b) { b.classList.toggle('active', b.dataset.tab === tab); });
    wrap.querySelectorAll('.dcalc-panel').forEach(function(pnl) { pnl.classList.toggle('active', pnl.dataset.panel === tab); });
  }

  function _syncPresentBtn(wrap) {
    if (!wrap) return;
    const btn = wrap.querySelector('.dcalc-present-btn');
    if (!btn) return;
    const presenting = wrap.classList.contains('dcalc-present');
    btn.textContent = presenting ? '✕ Exit Present' : '🖥️ Present';
  }

  function _togglePresent(containerId) {
    const root = document.getElementById(containerId);
    if (!root) return;
    const wrap = root.querySelector('.dcalc-wrap');
    if (!wrap) return;
    const isPresenting = wrap.classList.contains('dcalc-present');
    if (!isPresenting) {
      wrap.classList.add('dcalc-present');
      const reqFs = wrap.requestFullscreen || wrap.webkitRequestFullscreen || wrap.msRequestFullscreen;
      if (reqFs) {
        const result = reqFs.call(wrap);
        if (result && result.catch) result.catch(function() { /* fullscreen denied/unsupported — the enlarged layout still applies */ });
      }
    } else {
      wrap.classList.remove('dcalc-present');
      _exitFullscreenIfActive();
    }
    _syncPresentBtn(wrap);
  }

  function _exitFullscreenIfActive() {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
    if (!fsEl) return;
    const exitFs = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    if (exitFs) {
      const result = exitFs.call(document);
      if (result && result.catch) result.catch(function() {});
    }
  }

  // Keep the enlarged layout (and button label) in sync if the presenter exits
  // fullscreen via Esc or the browser's own UI instead of clicking Present again.
  ['fullscreenchange', 'webkitfullscreenchange', 'MSFullscreenChange'].forEach(function(evt) {
    document.addEventListener(evt, function() {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
      if (!fsEl) {
        document.querySelectorAll('.dcalc-wrap.dcalc-present').forEach(function(w) {
          w.classList.remove('dcalc-present');
          _syncPresentBtn(w);
        });
      }
    });
  });

  function _toggleReverseMode(containerId) {
    const p = containerId + '-';
    const mode = document.getElementById(p + 'rev-mode').value;
    const rateField = document.getElementById(p + 'rev-rate-field');
    const pctField = document.getElementById(p + 'rev-pct-field');
    if (rateField) rateField.style.display = mode === 'pct' ? '' : 'none';
    if (pctField) pctField.style.display = mode === 'rate' ? '' : 'none';
  }

  // Round stones are measured as a single diameter (+ depth), not separate length/width
  // like the fancy shapes — swap which fields show based on the selected shape.
  function _toggleWeightShape(containerId) {
    const p = containerId + '-';
    const shapeKey = document.getElementById(p + 'wt-shape').value;
    const shape = SHAPES.filter(function(s) { return s.key === shapeKey; })[0];
    const isRound = !!(shape && shape.mode === 'round');
    const diaField = document.getElementById(p + 'wt-diameter-field');
    const lenField = document.getElementById(p + 'wt-length-field');
    const widField = document.getElementById(p + 'wt-width-field');
    if (diaField) diaField.style.display = isRound ? '' : 'none';
    if (lenField) lenField.style.display = isRound ? 'none' : '';
    if (widField) widField.style.display = isRound ? 'none' : '';
  }

  function _setCurrency(containerId, cur) {
    currencyByContainer[containerId] = cur;
    const root = document.getElementById(containerId);
    if (root) {
      root.querySelectorAll('.dcalc-cur-btn').forEach(function(b) { b.classList.toggle('active', b.dataset.cur === cur); });
    }
    _renderPriceResult(containerId);
    _renderReverseResult(containerId);
  }

  function _calcPrice(containerId) {
    const p = containerId + '-';
    const carat = parseFloat(document.getElementById(p + 'price-carat').value);
    const rate = parseFloat(document.getElementById(p + 'price-rate').value);
    const pct = parseFloat(document.getElementById(p + 'price-pct').value) || 0;
    const resultEl = document.getElementById(p + 'price-result');
    if (!carat || !rate) { resultEl.innerHTML = '<span class="dcalc-err">Enter carat weight and rate per carat.</span>'; return; }
    const listPrice = rate * carat;
    const finalPrice = listPrice * (1 - pct / 100);
    const savings = listPrice - finalPrice;
    lastResults[containerId] = { panel: 'price', listPrice: listPrice, finalPrice: finalPrice, savings: savings, pct: pct, carat: carat };
    _renderPriceResult(containerId);
  }

  function _renderPriceResult(containerId) {
    const p = containerId + '-';
    const r = lastResults[containerId];
    const resultEl = document.getElementById(p + 'price-result');
    if (!r || r.panel !== 'price' || !resultEl) return;
    // Follows the trade's own calculation order: list rate → discount → net rate per
    // carat → multiplied by weight = Price of the Stone, which is the number that
    // actually matters and belongs on the bottom line, not a per-carat aside.
    resultEl.innerHTML =
      '<div class="dcalc-result-row"><span>List Price</span><b>' + _fmtMoney(r.listPrice, containerId) + '</b></div>' +
      '<div class="dcalc-result-row"><span>Discount (' + r.pct + '%)</span><b>−' + _fmtMoney(r.savings, containerId) + '</b></div>' +
      '<div class="dcalc-result-row"><span>Net Rate per Carat</span><b>' + _fmtMoney(r.finalPrice / r.carat, containerId) + '</b></div>' +
      '<div class="dcalc-result-row dcalc-result-final"><span>Price of the Stone</span><b>' + _fmtMoney(r.finalPrice, containerId) + '</b></div>';
  }

  function _calcWeight(containerId) {
    const p = containerId + '-';
    const shapeKey = document.getElementById(p + 'wt-shape').value;
    const shape = SHAPES.filter(function(s) { return s.key === shapeKey; })[0];
    const D = parseFloat(document.getElementById(p + 'wt-depth').value);
    const resultEl = document.getElementById(p + 'wt-result');
    let weight, formula;
    if (shape.mode === 'round') {
      const diameter = parseFloat(document.getElementById(p + 'wt-diameter').value);
      if (!diameter || !D) { resultEl.innerHTML = '<span class="dcalc-err">Enter diameter and depth.</span>'; return; }
      weight = diameter * diameter * D * shape.factor;
      formula = 'Diameter² × Depth × ' + shape.factor + ' = ' + diameter + '² × ' + D + ' × ' + shape.factor;
    } else {
      const L = parseFloat(document.getElementById(p + 'wt-length').value);
      const W = parseFloat(document.getElementById(p + 'wt-width').value);
      if (!L || !W || !D) { resultEl.innerHTML = '<span class="dcalc-err">Enter length, width, and depth.</span>'; return; }
      weight = L * W * D * shape.factor;
      formula = 'L × W × Depth × ' + shape.factor + ' = ' + L + ' × ' + W + ' × ' + D + ' × ' + shape.factor;
    }
    const showFormula = showFormulaByContainer[containerId] !== false;
    resultEl.innerHTML =
      '<div class="dcalc-result-row dcalc-result-final"><span>Estimated Weight</span><b>' + weight.toFixed(3) + ' ct</b></div>' +
      (showFormula ? '<div class="dcalc-formula">' + escDC(formula) + '</div>' : '');
  }

  function _calcReverse(containerId) {
    const p = containerId + '-';
    const mode = document.getElementById(p + 'rev-mode').value;
    const carat = parseFloat(document.getElementById(p + 'rev-carat').value);
    const target = parseFloat(document.getElementById(p + 'rev-target').value);
    const resultEl = document.getElementById(p + 'rev-result');
    if (!carat || !target) { resultEl.innerHTML = '<span class="dcalc-err">Enter carat weight and target price.</span>'; return; }
    if (mode === 'pct') {
      const rate = parseFloat(document.getElementById(p + 'rev-rate').value);
      if (!rate) { resultEl.innerHTML = '<span class="dcalc-err">Enter the rate per carat.</span>'; return; }
      const listPrice = rate * carat;
      const pct = (1 - target / listPrice) * 100;
      lastResults[containerId] = { panel: 'reverse', mode: 'pct', listPrice: listPrice, pct: pct };
    } else {
      const pct = parseFloat(document.getElementById(p + 'rev-pct').value) || 0;
      const rate = target / (carat * (1 - pct / 100));
      lastResults[containerId] = { panel: 'reverse', mode: 'rate', rate: rate };
    }
    _renderReverseResult(containerId);
  }

  function _renderReverseResult(containerId) {
    const p = containerId + '-';
    const r = lastResults[containerId];
    const resultEl = document.getElementById(p + 'rev-result');
    if (!r || r.panel !== 'reverse' || !resultEl) return;
    if (r.mode === 'pct') {
      resultEl.innerHTML =
        '<div class="dcalc-result-row"><span>List Price</span><b>' + _fmtMoney(r.listPrice, containerId) + '</b></div>' +
        '<div class="dcalc-result-row dcalc-result-final"><span>Implied ' + (r.pct < 0 ? 'Premium' : 'Discount') + '</span><b>' + Math.abs(r.pct).toFixed(1) + '%</b></div>';
    } else {
      resultEl.innerHTML =
        '<div class="dcalc-result-row dcalc-result-final"><span>Implied Rate per Carat</span><b>' + _fmtMoney(r.rate, containerId) + '</b></div>';
    }
  }

  return { mount: mount, _switch: _switch, _togglePresent: _togglePresent, _toggleReverseMode: _toggleReverseMode, _toggleWeightShape: _toggleWeightShape, _setCurrency: _setCurrency, _calcPrice: _calcPrice, _calcWeight: _calcWeight, _calcReverse: _calcReverse };
})();

// ── Glossary of Diamond / Colored Stone / Jewelry Design terms ──────────
// Shared, searchable reference tool mounted the same way as DiamondCalc.
// All definitions below are written fresh in plain English for teaching
// purposes — general gemological concepts, not reproduced from any
// proprietary or copyrighted source (unlike Rapaport price data, which
// this app deliberately never stores or displays).
window.GlossaryModule = (function () {
  const CATS = [
    { key: "diamond", label: "💎 Diamond" },
    { key: "colored", label: "🔴 Colored Stone" },
    { key: "jewelry", label: "💍 Jewelry Design" },
    { key: "general", label: "🔬 General" }
  ];

  const TERMS = [
    // ── Diamond ──
    { term: "Carat Weight", cat: "diamond", def: "A carat is the standard unit of weight for diamonds and other gemstones, equal to 200 milligrams. It measures weight, not size — two diamonds of the same carat weight can look different in diameter depending on how they're cut. Carat weight is usually the single biggest driver of a diamond's price, especially once a stone crosses a whole- or half-carat threshold." },
    { term: "Color Grade", cat: "diamond", def: "Diamond color is graded on the GIA D-to-Z scale, where D is completely colorless and Z has a noticeable yellow or brown tint. Grading is done by comparing a stone against a set of master stones under controlled lighting, since differences between adjacent grades can be very subtle to the untrained eye. Colorless and near-colorless diamonds (D–J) are the most commonly traded range in the bridal market." },
    { term: "Clarity Grade", cat: "diamond", def: "Clarity describes how free a diamond is of internal inclusions and external blemishes, graded from Flawless (FL) down to Included (I3) under 10x magnification. Most inclusions are invisible without magnification and don't affect a diamond's beauty, but they do affect rarity and price. The GIA clarity scale runs FL, IF, VVS1, VVS2, VS1, VS2, SI1, SI2, SI3, I1, I2, I3." },
    { term: "Cut Grade", cat: "diamond", def: "Cut grade evaluates how well a diamond's proportions, symmetry, and polish let it interact with light — it's the only one of the 4Cs directly controlled by the cutter rather than nature. A well-cut diamond returns more brilliance and fire even at the same carat, color, and clarity. GIA grades cut from Excellent to Poor for standard round brilliants." },
    { term: "Fluorescence", cat: "diamond", def: "Fluorescence is the visible glow — usually blue — that some diamonds emit under ultraviolet light, caused by trace elements in the crystal structure. It's graded None, Faint, Medium, Strong, or Very Strong, and in most stones has no visible effect face-up in normal light. In rare cases strong fluorescence can make a diamond look slightly hazy." },
    { term: "Brilliance", cat: "diamond", def: "Brilliance is the total white light returned to the eye from the crown of a polished diamond, produced through internal reflection off the pavilion facets. It's driven primarily by cut quality — proportions that are too shallow or too deep let light leak out the bottom instead of bouncing back. Brilliance is one of the main visual qualities cut grade is designed to measure." },
    { term: "Fire (Dispersion)", cat: "diamond", def: "Fire refers to the flashes of spectral color — reds, blues, greens — a diamond throws off as white light splits into its component wavelengths passing through the stone. This optical effect is called dispersion, and diamond has notably high dispersion compared to most other gems. Fire is most visible under point-source lighting like a jeweler's spotlight rather than flat daylight." },
    { term: "Scintillation", cat: "diamond", def: "Scintillation is the sparkle pattern created as a diamond, its light source, or the viewer moves, alternating bright flashes with dark facets. It reflects both the cut's facet arrangement and how evenly light returns across the stone. Well-cut diamonds show a balanced, contrast-rich scintillation pattern rather than large dull zones." },
    { term: "Table", cat: "diamond", def: "The table is the large, flat facet on the very top of a diamond, and its size relative to the stone's diameter — expressed as a percentage — is one of the key proportions used to assess cut quality. A table that's too large or too small can throw off the balance of brilliance and fire." },
    { term: "Crown & Pavilion", cat: "diamond", def: "The crown is the upper portion of a cut diamond above the girdle, and the pavilion is the lower portion below it, tapering to a point or small facet. Together their angles determine how light entering through the crown reflects internally and exits — the physical basis for a diamond's brilliance." },
    { term: "Girdle", cat: "diamond", def: "The girdle is the narrow band running around a diamond's widest point, separating the crown from the pavilion, and is the part typically gripped by a setting's prongs. Girdle thickness is described from Extremely Thin to Extremely Thick and affects both a stone's durability and how efficiently it's cut from the rough." },
    { term: "Culet", cat: "diamond", def: "The culet is the small facet — or in modern cuts sometimes just a point — at the very bottom tip of a diamond's pavilion. A culet that's too large can appear as a small dark or light spot when viewed through the table, slightly reducing brilliance." },
    { term: "Inclusion vs. Blemish", cat: "diamond", def: "An inclusion is an internal characteristic — a crystal, feather, or cloud enclosed within the stone — while a blemish is a surface-level characteristic such as a scratch or nick. Both are weighed together when assigning a clarity grade, though inclusions generally carry more weight since they're part of the stone's internal structure." },
    { term: "Grading Report", cat: "diamond", def: "A grading report is an independent lab's documented assessment of a diamond's 4Cs and other identifying characteristics, along with a plotted diagram of its clarity features. It is not an appraisal or a guarantee of value, but it gives buyers and sellers a common, trusted reference point for what they're actually transacting." },
    { term: "Fancy Color Diamond", cat: "diamond", def: "A fancy color diamond falls outside the normal D-to-Z colorless range and displays a distinct, often vivid, bodycolor such as yellow, pink, or blue, caused by trace elements or structural defects in the crystal lattice. These are graded on a separate hue/tone/saturation scale, and rarity in certain colors can command significant premiums." },
    { term: "Treated Diamond", cat: "diamond", def: "A treated diamond has been deliberately altered after mining to improve its appearance — common methods include HPHT (high pressure, high temperature) processing to change color, and laser drilling or fracture filling to reduce the visibility of inclusions. Reputable sellers are expected to disclose any treatment, since it affects both value and long-term stability." },

    // ── Colored Stone ──
    { term: "Species vs. Variety", cat: "colored", def: "Species refers to a mineral's basic chemical and crystal identity (like corundum), while variety refers to a specific colored form of that species (like ruby or sapphire, both varieties of corundum). Knowing the species tells you the stone's fundamental physical properties; the variety name is what's usually used commercially." },
    { term: "Hue, Tone, Saturation", cat: "colored", def: "Colored stones are described using three components: hue (the actual color family, like blue or green), tone (how light or dark it is), and saturation (how intense or muted the color appears). Together these are what graders and buyers use to compare color quality, since unlike diamonds there's no single universal numeric grading scale." },
    { term: "Pleochroism", cat: "colored", def: "Pleochroism is the optical property of certain crystals showing different colors or shades when viewed from different angles, caused by how the crystal structure interacts with light along different axes. It's a diagnostic tool for identification, and in stones like tanzanite it also affects how a cutter orients the rough to maximize the desired face-up color." },
    { term: "Origin", cat: "colored", def: "Origin refers to the geographic source of a colored stone — for example, Burmese vs. Mozambican ruby, or Kashmir vs. Ceylon sapphire — determined through trace-element and inclusion analysis by a gemological lab. Certain origins carry strong market premiums due to historical reputation and perceived rarity." },
    { term: "Treatment Disclosure", cat: "colored", def: "Most colored stones on the market have been treated in some way — heating to improve color and clarity is standard practice for the majority of rubies and sapphires sold today. Full and accurate disclosure of any treatment is an ethical and often legal requirement, since it can significantly affect a stone's value and care requirements." },
    { term: "Ruby", cat: "colored", def: "Ruby is the red variety of the mineral corundum, with its color caused by trace amounts of chromium. Fine rubies are prized for a pure, vivid red often described as \"pigeon's blood,\" and top-quality untreated stones from historically significant origins are among the most valuable colored gems in the world." },
    { term: "Sapphire", cat: "colored", def: "Sapphire refers to all gem varieties of corundum except red (which is called ruby) — most famously the blue variety colored by traces of iron and titanium, but also pink, yellow, green, and other \"fancy sapphire\" colors. Sapphire is prized for its hardness, second only to diamond, making it highly durable for everyday jewelry." },
    { term: "Emerald", cat: "colored", def: "Emerald is the green variety of the mineral beryl, colored by trace chromium and/or vanadium. Emeralds typically contain visible inclusions — often called \"jardin,\" French for garden — generally accepted as part of the stone's natural character, and are almost always treated with oil or resin to improve clarity." },
    { term: "Cabochon vs. Faceted", cat: "colored", def: "A cabochon is a stone cut and polished into a smooth, domed shape without flat facets, typically used for opaque or phenomenon-displaying stones like star sapphires. Faceting, by contrast, cuts a stone into flat polished planes to maximize brilliance and is used for most transparent gemstones." },
    { term: "Asterism", cat: "colored", def: "Asterism is the star-shaped pattern of reflected light seen in certain cabochon-cut stones, most famously star sapphires and rubies, caused by needle-like mineral inclusions intersecting at specific angles within the crystal. The effect only appears when the stone is cut as a properly oriented cabochon." },
    { term: "Chatoyancy", cat: "colored", def: "Chatoyancy, or the \"cat's eye\" effect, is a bright, narrow band of reflected light that appears to move across a cabochon-cut stone as it's tilted, caused by parallel needle-like inclusions or fibrous structures within the gem. Chrysoberyl cat's eye is considered the benchmark for this effect in the trade." },
    { term: "Refractive Index", cat: "colored", def: "Refractive index (RI) measures how much a material bends light passing through it, and is one of the most useful diagnostic properties for identifying a gemstone since it's highly consistent within a given species. RI is measured with an instrument called a refractometer and is one of the first tests run when identifying an unknown stone." },
    { term: "Specific Gravity", cat: "colored", def: "Specific gravity (SG) is the ratio of a gemstone's density to that of an equal volume of water, and like refractive index it's a consistent, measurable property useful for identification. It's typically tested using a hydrostatic weighing setup and helps distinguish between stones that might otherwise look similar to the eye." },
    { term: "Synthetic vs. Natural vs. Simulant", cat: "colored", def: "A natural stone forms in the earth with no human involvement in its creation; a synthetic has essentially the same chemical, physical, and optical properties as its natural counterpart but is grown in a lab; a simulant merely imitates the look of a gemstone without sharing its composition, like cubic zirconia simulating diamond. Distinguishing between the three is a core responsibility of gemological identification." },

    // ── Jewelry Design ──
    { term: "CAD for Jewelry", cat: "jewelry", def: "Computer-Aided Design (CAD) software lets jewelry designers build precise, editable 3D models of a piece before it's ever made physically, allowing quick iteration on proportions, stone placement, and metal weight. CAD files are typically sent directly to a 3D printer to produce a wax or resin pattern for casting." },
    { term: "Lost-Wax Casting", cat: "jewelry", def: "Lost-wax casting is the traditional — and still dominant — method of turning a jewelry design into metal: a wax model is surrounded by investment plaster, the wax is melted out (\"lost\"), and molten metal is poured into the resulting cavity. Today the wax pattern is often produced by a 3D printer from a CAD file rather than carved by hand." },
    { term: "Prong Setting", cat: "jewelry", def: "A prong setting holds a stone in place using thin metal claws — usually four or six — that grip the stone near its girdle while leaving most of it exposed to light. It's the most common setting style for solitaire engagement rings because it maximizes light entry and brilliance." },
    { term: "Bezel Setting", cat: "jewelry", def: "A bezel setting surrounds a stone with a continuous metal rim rather than individual prongs, offering excellent protection for the stone at the cost of somewhat reduced light entry from the sides. It's a popular choice for everyday-wear pieces and for softer or more fragile gemstones." },
    { term: "Pavé Setting", cat: "jewelry", def: "Pavé (French for \"paved\") setting covers a surface with small stones set closely together, held by tiny shared beads or prongs so the metal is barely visible and the surface appears \"paved\" with gems. It's commonly used to add sparkle to a band or halo without a single dominant stone." },
    { term: "Channel Setting", cat: "jewelry", def: "A channel setting holds a row of stones between two parallel strips of metal, with no visible prongs, giving a smooth, protected line of stones often used in wedding bands. The recessed setting protects stone edges well but limits light entering from the sides compared to prong settings." },
    { term: "Filigree", cat: "jewelry", def: "Filigree is a decorative metalworking technique using fine twisted or curled wires, often gold or silver, soldered together into lace-like ornamental patterns. It's strongly associated with Edwardian and vintage-style jewelry design." },
    { term: "Repoussé", cat: "jewelry", def: "Repoussé is a metalworking technique where a design is hammered into relief from the reverse side of a sheet of metal, creating a raised pattern on the front. It's an old technique still used in fine jewelry and metal art for its distinctive sculptural, dimensional look." },
    { term: "Rhodium Plating", cat: "jewelry", def: "Rhodium plating applies a thin layer of rhodium — a hard, bright-white metal in the platinum family — over white gold or silver jewelry to give it a brighter white finish and added scratch resistance. Because white gold has a naturally slight yellowish tinge, rhodium plating is standard practice and typically needs reapplying every year or two as it wears." },
    { term: "Alloy", cat: "jewelry", def: "Since pure gold (24K) is too soft for most jewelry, it's mixed with other metals — like copper, silver, or zinc — to create an alloy with the desired karat, color, and hardness. The same 18K gold can look yellow, white, or rose depending entirely on which metals are alloyed in and in what proportion." },
    { term: "Casting", cat: "jewelry", def: "Casting is the overall process of shaping molten metal into a jewelry piece using a mold, most commonly via lost-wax casting in the fine jewelry trade. After casting, a piece still requires substantial hand-finishing — cutting sprues, filing, polishing, and stone setting — before it's a finished product." },
    { term: "Finishing / Polishing", cat: "jewelry", def: "Finishing covers the final stages of jewelry-making after casting or fabrication — filing away rough edges, sanding, and polishing the metal to its final shine, or applying a specific texture like matte or hammered. It's a highly skilled stage since over-polishing can round off crisp design details or reduce metal weight." },

    // ── General ──
    { term: "4Cs", cat: "general", def: "The 4Cs — Carat, Color, Clarity, and Cut — are the four factors used to describe and grade a diamond's quality, a framework popularized by GIA in the mid-20th century. They remain the standard vocabulary for discussing and pricing diamonds across the global trade." },
    { term: "Gemology", cat: "general", def: "Gemology is the science of identifying, grading, and evaluating gemstones, drawing on mineralogy, optics, and crystallography. A gemologist uses a combination of visual observation and specialized instruments to determine what a stone is, whether it's natural or treated, and how it compares in quality to others of its kind." },
    { term: "Loupe", cat: "general", def: "A loupe is a small handheld magnifying lens, typically 10x magnification in gemology, used for a first-pass visual inspection of a stone's inclusions, cut quality, and surface condition. It's the most basic and universally carried tool in a gemologist's kit." },
    { term: "Gemological Microscope", cat: "general", def: "A gemological microscope provides much higher and more controllable magnification than a loupe, along with adjustable — often darkfield — lighting that makes internal inclusions, treatment evidence, and growth structures far easier to see and photograph. It's the primary tool labs use for detailed clarity grading and identification work." },
    { term: "Refractometer", cat: "general", def: "A refractometer measures a gemstone's refractive index by analyzing how light bends when passing from the stone into a denser reference material inside the instrument. It's one of the fastest, most reliable tests for identifying a polished, transparent gemstone." },
    { term: "Spectroscope", cat: "general", def: "A spectroscope splits light passing through or reflecting off a gemstone into its component wavelengths, revealing an absorption pattern that can indicate the trace elements responsible for its color — useful both for identification and for detecting some treatments or synthetics." },
    { term: "Mohs Hardness Scale", cat: "general", def: "The Mohs scale ranks a mineral's resistance to scratching on a relative 1-to-10 scale, with talc at 1 and diamond at 10. Hardness affects how well a stone resists everyday wear, though it says nothing about a stone's toughness, or resistance to chipping and cracking from impact." },
    { term: "Toughness", cat: "general", def: "Toughness describes a gemstone's resistance to breaking, chipping, or cracking under impact or pressure — a separate property from hardness. A stone can be very hard but still relatively brittle: diamond, despite being the hardest known natural material, can chip if struck at the wrong angle along a cleavage plane." },
    { term: "Luster", cat: "general", def: "Luster describes the quality and intensity of light reflected off a gemstone's surface, described with terms like vitreous (glassy, as in quartz), adamantine (diamond-like), or metallic. It's one of the first properties a gemologist notes since certain luster types are strongly associated with specific stones." },
    { term: "Enhancement / Treatment", cat: "general", def: "Enhancement (or treatment) is any process beyond cutting and polishing used to improve a gemstone's appearance or durability — heating, irradiation, fracture filling, dyeing, and coating are all common examples across different stone types. The trade distinguishes treatments by permanence and stability, and ethical practice requires disclosing them to buyers." }
  ];

  function escG(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function(c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }

  const activeCatByContainer = {};
  const searchByContainer = {};

  function mount(containerId) {
    const root = document.getElementById(containerId);
    if (!root) return;
    const p = containerId + "-";
    activeCatByContainer[containerId] = "all";
    searchByContainer[containerId] = "";

    root.innerHTML =
      '<div class="glossary-wrap" id="' + p + 'wrap">' +
        '<input type="text" class="glossary-search" id="' + p + 'search" placeholder="Search terms…" oninput="GlossaryModule._onSearch(\'' + containerId + '\')">' +
        '<div class="glossary-cats" id="' + p + 'cats">' +
          '<button type="button" class="glossary-cat-btn active" data-cat="all" onclick="GlossaryModule._setCat(\'' + containerId + '\',\'all\')">All</button>' +
          CATS.map(function(c) { return '<button type="button" class="glossary-cat-btn" data-cat="' + c.key + '" onclick="GlossaryModule._setCat(\'' + containerId + '\',\'' + c.key + '\')">' + c.label + '</button>'; }).join('') +
        '</div>' +
        '<div class="glossary-count" id="' + p + 'count"></div>' +
        '<div class="glossary-list" id="' + p + 'list"></div>' +
      '</div>';

    _render(containerId);
  }

  function _setCat(containerId, cat) {
    activeCatByContainer[containerId] = cat;
    const p = containerId + "-";
    const catsEl = document.getElementById(p + "cats");
    if (catsEl) {
      catsEl.querySelectorAll(".glossary-cat-btn").forEach(function(b) {
        b.classList.toggle("active", b.getAttribute("data-cat") === cat);
      });
    }
    _render(containerId);
  }

  function _onSearch(containerId) {
    const p = containerId + "-";
    const el = document.getElementById(p + "search");
    searchByContainer[containerId] = el ? el.value.toLowerCase() : "";
    _render(containerId);
  }

  function _render(containerId) {
    const p = containerId + "-";
    const listEl = document.getElementById(p + "list");
    const countEl = document.getElementById(p + "count");
    if (!listEl) return;
    const cat = activeCatByContainer[containerId] || "all";
    const q = (searchByContainer[containerId] || "").trim();
    const filtered = TERMS.filter(function(t) {
      if (cat !== "all" && t.cat !== cat) return false;
      if (q && t.term.toLowerCase().indexOf(q) === -1 && t.def.toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function(a, b) { return a.term.localeCompare(b.term); });

    if (countEl) countEl.textContent = filtered.length + (filtered.length === 1 ? " term" : " terms");

    if (!filtered.length) {
      listEl.innerHTML = '<div class="glossary-empty">No terms match your search.</div>';
      return;
    }
    const catLabel = {};
    CATS.forEach(function(c) { catLabel[c.key] = c.label; });
    listEl.innerHTML = filtered.map(function(t) {
      return '<div class="glossary-term-card">' +
        '<div class="glossary-term-head"><span class="glossary-term-name">' + escG(t.term) + '</span>' +
        '<span class="glossary-term-badge glossary-badge-' + t.cat + '">' + escG(catLabel[t.cat] || t.cat) + '</span></div>' +
        '<div class="glossary-term-def">' + escG(t.def) + '</div>' +
      '</div>';
    }).join('');
  }

  return { mount: mount, _setCat: _setCat, _onSearch: _onSearch };
})();

// ── Fact of the Day ──────────────────────────────────────────────────────
// A small, curated fact bank (same trust model as GlossaryModule — written
// fresh, general public knowledge, nothing reproduced from a proprietary
// source) that rotates one fact per calendar day per category. Deterministic
// by date, so every student/instructor/counselor sees the same fact on a
// given day, and it cycles back through the list once exhausted.
window.FactOfDay = (function () {
  const FACTS = [
    // ── Diamond ──
    { cat: "diamond", fact: "Diamonds are made almost entirely of a single element — carbon — the same element found in pencil graphite, just arranged in a completely different crystal structure." },
    { cat: "diamond", fact: "The name \"diamond\" comes from the Greek word \"adamas,\" meaning unbreakable or invincible." },
    { cat: "diamond", fact: "Most gem-quality diamonds formed 1 to 3 billion years ago, roughly 100–200 km below the Earth's surface, and were carried up to the surface by volcanic eruptions." },
    { cat: "diamond", fact: "Diamond is the hardest known natural material, but \"hardness\" only measures scratch resistance — it can still chip or crack from a sharp blow at the wrong angle." },
    { cat: "diamond", fact: "Until diamond deposits were discovered in Brazil in the 1700s, India was essentially the world's only source of diamonds for well over a thousand years." },
    { cat: "diamond", fact: "De Beers' 1947 slogan \"A Diamond is Forever\" is widely regarded as one of the most successful ad campaigns in history, and helped cement the diamond engagement ring tradition." },
    { cat: "diamond", fact: "Only a fraction of mined rough diamonds — often estimated around 20% — are gem quality; the rest go toward industrial uses like cutting and grinding tools." },
    { cat: "diamond", fact: "The Cullinan Diamond, found in South Africa in 1905, was the largest gem-quality rough diamond ever discovered; stones cut from it are now part of the British Crown Jewels." },
    { cat: "diamond", fact: "Diamonds can occur in almost every color, though colorless-to-near-colorless stones dominate the bridal market — vivid \"fancy color\" diamonds like blue, pink, and red are far rarer." },
    { cat: "diamond", fact: "A diamond's brilliance depends more on precise cutting proportions than on the size of the rough stone a cutter starts with — a smaller, better-cut diamond can outsparkle a larger, poorly cut one." },
    { cat: "diamond", fact: "The standard modern round brilliant cut, with its 57 or 58 facets, was mathematically refined in 1919 by Marcel Tolkowsky to optimize light return." },
    { cat: "diamond", fact: "Diamond is one of the few gem materials that can also be created synthetically with essentially identical chemical and optical properties to a natural stone." },
    { cat: "diamond", fact: "Roughly a third of diamonds show some degree of blue fluorescence under UV light — a trait first noticed by gemologists studying stones in natural daylight, which contains UV rays." },
    { cat: "diamond", fact: "Some diamonds contain trace mineral inclusions that act like tiny time capsules, letting scientists study conditions deep inside the Earth from billions of years ago." },
    { cat: "diamond", fact: "The diamond's association with April as a birthstone comes from a list standardized in 1912 by the American National Association of Jewelers, though older, looser birthstone traditions vary by culture." },

    // ── Colored Stone ──
    { cat: "colored", fact: "Ruby and sapphire are actually the same mineral, corundum — ruby is simply the red variety, and sapphire is the name for every other color, including blue." },
    { cat: "colored", fact: "Emerald, aquamarine, and morganite are all varieties of the same mineral species, beryl, distinguished mainly by which trace elements color them." },
    { cat: "colored", fact: "Alexandrite is famous for appearing to change color — green in daylight, red under incandescent light — an effect gemologists call the \"alexandrite effect.\"" },
    { cat: "colored", fact: "Opal's shifting rainbow colors, called \"play-of-color,\" come from microscopic silica spheres inside the stone diffracting light — not from any pigment at all." },
    { cat: "colored", fact: "Nearly all natural sapphires and rubies sold today have been heat-treated to improve color and clarity — standard, stable, and expected practice in the trade when disclosed." },
    { cat: "colored", fact: "Tanzanite was only discovered in 1967, in a single area of Tanzania near Mount Kilimanjaro, making it one of the youngest and most geographically limited gemstones in the world." },
    { cat: "colored", fact: "Pearls are the only gems formed inside a living organism, created when an oyster or mollusk layers a substance called nacre around an irritant." },
    { cat: "colored", fact: "Peridot is one of the few gemstones that forms deep in the Earth's mantle rather than the crust — trace amounts have even been found in meteorites." },
    { cat: "colored", fact: "Garnet isn't a single gemstone but a whole family of related minerals that come in almost every color except blue." },
    { cat: "colored", fact: "The world's most famous emeralds historically came from Colombia, but fine-quality emeralds are also mined in Zambia, Brazil, and several other countries today." },
    { cat: "colored", fact: "\"Jade\" actually refers to two different minerals — jadeite and nephrite — which look similar but have distinct chemical compositions and hardness levels." },
    { cat: "colored", fact: "Amethyst and citrine are both varieties of quartz, and in fact form together in some crystals, creating a bicolor stone called ametrine." },
    { cat: "colored", fact: "Star sapphires and rubies owe their six-rayed \"star\" to tiny needle-like rutile inclusions lined up in three directions inside the crystal." },
    { cat: "colored", fact: "Turquoise has been used in jewelry and ornamentation for over 6,000 years, with some of the earliest known pieces found in ancient Egyptian tombs." },
    { cat: "colored", fact: "Kashmir sapphires, mined from a remote Himalayan region in the late 1800s, remain among the most valuable colored stones at auction, decades after the original deposit was largely exhausted." },

    // ── Jewelry Design ──
    { cat: "jewelry", fact: "The word \"jewelry\" traces back to the Latin \"jocale,\" meaning plaything or trinket." },
    { cat: "jewelry", fact: "Ancient Egyptian goldsmiths were already using lost-wax casting — still a core jewelry-making method today — more than 5,000 years ago." },
    { cat: "jewelry", fact: "White gold doesn't exist in nature; it's created by alloying yellow gold with white metals like palladium or nickel, then usually finished with rhodium plating for extra brightness." },
    { cat: "jewelry", fact: "The karat system for gold purity gets its name from the carob seed, once used as a small, fairly consistent unit of weight for trading gold and gems." },
    { cat: "jewelry", fact: "Platinum is denser than gold, which is why a platinum ring of the same design typically weighs noticeably more than its gold counterpart." },
    { cat: "jewelry", fact: "The claddagh ring, a traditional Irish design showing two hands holding a crowned heart, dates back to 17th-century Galway and symbolizes love, loyalty, and friendship." },
    { cat: "jewelry", fact: "CAD (computer-aided design) has transformed jewelry-making by letting designers preview and adjust a piece in precise 3D before a single gram of metal is cast." },
    { cat: "jewelry", fact: "Mokume-gane, a Japanese metalworking technique dating to the 17th century, layers different colored metals together and manipulates them to create a wood-grain-like pattern." },
    { cat: "jewelry", fact: "The eternity ring — a band fully set with stones around its entire circumference — is thought to symbolize a love with no beginning or end." },
    { cat: "jewelry", fact: "Filigree jewelry, made from fine twisted wire soldered into lace-like patterns, was especially popular during the Edwardian era in the early 1900s." },
    { cat: "jewelry", fact: "Micro-pavé setting, which places many tiny stones extremely close together with minimal visible metal, became widely practical only with precision tools developed in the last few decades." },
    { cat: "jewelry", fact: "Some jeweler's saw blades have over 80 teeth per inch, allowing intricate detail work in metal that would be impossible with standard tools." },

    // ── General ──
    { cat: "general", fact: "The 4Cs framework for grading diamonds — carat, color, clarity, cut — was popularized by GIA in the mid-20th century and is now common trade language worldwide." },
    { cat: "general", fact: "A gemologist's loupe is traditionally 10x magnification — roughly the threshold where most clarity characteristics become visible without making the whole stone hard to view at once." },
    { cat: "general", fact: "Not all gemstones are minerals — pearl, amber, and coral, for example, come from organic sources rather than crystallizing from mineral-rich fluids." },
    { cat: "general", fact: "The Mohs hardness scale, still used today, was created in 1812 by German mineralogist Friedrich Mohs and ranks minerals purely by their ability to scratch one another." },
    { cat: "general", fact: "Refractive index — how much a material bends light — is one of the most reliable properties for identifying an unknown gemstone, since it's very consistent within a given mineral species." },
    { cat: "general", fact: "Birthstones as we know them today are a fairly modern tradition — the widely used list was standardized in the U.S. in 1912, though looser month-gem associations go back centuries." },
    { cat: "general", fact: "Synthetic gemstones share the same chemical composition and crystal structure as their natural counterparts — the difference is where and how they formed, not what they're made of." },
    { cat: "general", fact: "Fluorescence in gemstones — a visible glow under UV light — happens because trace elements in the crystal react to invisible ultraviolet wavelengths." },
    { cat: "general", fact: "Gemstone treatments are as old as the trade itself — heat treatment of corundum, for example, has been practiced for centuries, long before modern disclosure standards existed." },
    { cat: "general", fact: "A \"carat\" and a \"karat\" are different units entirely — carat measures a gemstone's weight, while karat measures the purity of gold in an alloy." }
  ];

  const CAT_LABEL = { diamond: "💎 Diamond", colored: "🔴 Colored Stone", jewelry: "💍 Jewelry Design", general: "🔬 General" };

  function escF(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function(c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }

  // Deterministic pick: same calendar day => same fact, cycling through the
  // filtered pool once it's exhausted. Using local calendar date (not UTC)
  // so the fact changes at local midnight for whoever is looking at it.
  function _pick(categories) {
    var pool = FACTS;
    if (categories && categories.length) {
      var filtered = FACTS.filter(function(f) { return categories.indexOf(f.cat) !== -1; });
      if (filtered.length) pool = filtered;
    }
    var now = new Date();
    var dayNum = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 86400000);
    var idx = ((dayNum % pool.length) + pool.length) % pool.length;
    return pool[idx];
  }

  function mount(containerId, opts) {
    opts = opts || {};
    var root = document.getElementById(containerId);
    if (!root) return;
    var f = _pick(opts.categories);
    root.innerHTML =
      '<div class="fotd-card">' +
        '<div class="fotd-head">' +
          '<span class="fotd-icon">💡</span>' +
          '<span class="fotd-title">Fact of the Day</span>' +
          '<span class="glossary-term-badge glossary-badge-' + f.cat + '">' + CAT_LABEL[f.cat] + '</span>' +
        '</div>' +
        '<div class="fotd-text">' + escF(f.fact) + '</div>' +
      '</div>';
  }

  return { mount: mount };
})();

/* ══════════════════════════════════════════════════════════════════════════
   LIVE USD → INR RATE TICKER — 2026-08-24, per instruction: "in instructor
   and admin portal there should be live dollar rate section". A live-rate
   fetch already existed inside DiamondCalc (shared.js, ~line 11758) but was
   private to that module and only mounted inside the Diamond Calculator tab
   of instructor-portal.html — nowhere visible at a glance, and not on
   admin.html at all. This is a small standalone widget (same two-source
   fetch pattern: open.er-api.com primary, jsdelivr currency-api fallback,
   plus a last-known-good hardcoded fallback if both are unreachable) meant
   to sit in each portal's shared header so it's visible on every tab, with
   an auto-refresh so it stays current across a long session without the
   person needing to reload the page. ══════════════════════════════════════ */
window.IGI_LiveRate = (function () {
  var rate = null;
  var isFallback = false;
  var lastFetchedAt = null;
  var promise = null;
  var FALLBACK = 87.0; // last-known approximate — only used if every live source fails
  var mountedContainers = [];

  function fetchRate(force) {
    if (promise && !force) return promise;
    var sources = [
      { url: 'https://open.er-api.com/v6/latest/USD', pick: function (d) { return d && d.rates && d.rates.INR; } },
      { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', pick: function (d) { return d && d.usd && d.usd.inr; } }
    ];
    promise = (async function () {
      for (var i = 0; i < sources.length; i++) {
        var src = sources[i];
        try {
          var controller = new AbortController();
          var timeout = setTimeout(function () { controller.abort(); }, 4000);
          var r = await fetch(src.url, { signal: controller.signal });
          clearTimeout(timeout);
          if (!r.ok) continue;
          var d = await r.json();
          var v = src.pick(d);
          if (v && isFinite(v)) { rate = v; isFallback = false; lastFetchedAt = new Date(); return rate; }
        } catch (err) { /* try next source */ }
      }
      // Only fall back to the hardcoded value if we've never gotten a real
      // rate this session — a stale-but-real rate is more useful than the
      // hardcoded approximation if a refresh briefly fails mid-session.
      if (rate == null) { rate = FALLBACK; isFallback = true; }
      lastFetchedAt = new Date();
      return rate;
    })();
    return promise;
  }

  function renderInto(containerId) {
    var el = document.getElementById(containerId + '-txt');
    if (!el) return;
    if (rate == null) { el.textContent = '💵 Fetching live rate…'; return; }
    var timeStr = lastFetchedAt ? lastFetchedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
    el.textContent = '💵 1 USD = ₹' + rate.toFixed(2) + (isFallback ? ' (approx.)' : ' (live') + (isFallback ? '' : ', ' + timeStr + ')');
    el.style.color = isFallback ? '#b45309' : '';
    el.title = isFallback
      ? 'Could not reach a live rate source — showing last known approximate rate.'
      : 'USD → INR, refreshes automatically every 5 minutes. Click to refresh now.';
  }

  function renderAll() { mountedContainers.forEach(renderInto); }

  function refreshNow(containerId) {
    var el = document.getElementById(containerId + '-txt');
    if (el && rate != null) el.textContent = '💵 Refreshing…';
    fetchRate(true).then(renderAll);
  }

  function mount(containerId, opts) {
    opts = opts || {};
    var root = document.getElementById(containerId);
    if (!root) return;
    if (mountedContainers.indexOf(containerId) === -1) mountedContainers.push(containerId);
    root.innerHTML = '<span class="live-rate-ticker" id="' + containerId + '-txt" onclick="IGI_LiveRate.refresh(\'' + containerId + '\')" style="cursor:pointer;font-size:12px;font-weight:600;white-space:nowrap" title="Fetching…">💵 Fetching live rate…</span>';
    fetchRate(false).then(renderAll);
    if (!mount._intervalStarted) {
      mount._intervalStarted = true;
      // Auto-refresh every 5 minutes so it stays live across a long session
      // without anyone needing to reload the page.
      setInterval(function () { fetchRate(true).then(renderAll); }, opts.refreshMs || 300000);
    }
  }

  return { mount: mount, refresh: refreshNow, get: function () { return { rate: rate, isFallback: isFallback, lastFetchedAt: lastFetchedAt }; } };
})();
