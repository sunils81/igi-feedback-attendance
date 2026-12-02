// /api/push/handler.js
//
// Consolidates what used to be three separate files — send.js, subscribe.js,
// unsubscribe.js — into one Vercel Serverless Function. Each file is one
// "Serverless Function" for billing/deployment purposes regardless of how
// small it is, and the Hobby plan caps a deployment at 12 total; this project
// crossed that cap on 2026-08-08 when api/push/{send,subscribe,unsubscribe}.js
// were added, and every deployment since has failed at the "Deploying
// outputs" step with exceeded_serverless_functions_per_deployment — silently,
// with no error shown anywhere except `vercel inspect --logs` / the Vercel
// API, so code changes looked "pushed" but never actually went live.
//
// vercel.json rewrites /api/push/send, /api/push/subscribe, and
// /api/push/unsubscribe to this file with ?action=<name> appended, so no
// caller (assets/push-subscribe.js, or any external cron/admin script hitting
// /api/push/send) needs to change — the public URLs are unchanged.

import crypto from 'crypto';
import webpush from 'web-push';

const SUPA_URL = process.env.SUPABASE_URL;
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const PORTAL_URLS = {
  student: '/student',
  counselor: '/counselor',
  instructor: '/instructor-portal',
  admin: '/admin.html',   // added 2026-09-08 so managers get Work-dashboard pushes on the admin portal
};
const PORTALS = ['student', 'counselor', 'instructor', 'admin'];

function configureWebPush() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    throw new Error('VAPID env vars not configured');
  }
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

async function fetchSubscriptions(portal, userKey) {
  let qs = `portal=eq.${encodeURIComponent(portal)}`;
  if (userKey) qs += `&user_key=eq.${encodeURIComponent(userKey)}`;
  const r = await fetch(`${SUPA_URL}/rest/v1/push_subscriptions?${qs}&select=*`, {
    headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` },
  });
  if (!r.ok) throw new Error(`Fetch subscriptions failed: ${r.status} ${await r.text()}`);
  return r.json();
}

// All of one person's subscriptions regardless of which portal registered them
// (a manager may have the admin portal on the laptop and the counselor PWA on the phone).
// De-duplicated by endpoint so one device never gets the same notification twice.
async function fetchSubscriptionsAllPortals(userKey) {
  const r = await fetch(`${SUPA_URL}/rest/v1/push_subscriptions?user_key=eq.${encodeURIComponent(userKey)}&select=*`, {
    headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` },
  });
  if (!r.ok) throw new Error(`fetch subs ${r.status}`);
  const rows = await r.json();
  const seen = new Set();
  return rows.filter((s) => (seen.has(s.endpoint) ? false : (seen.add(s.endpoint), true)));
}

async function deleteSubscriptionByEndpoint(endpoint) {
  return fetch(`${SUPA_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, {
    method: 'DELETE',
    headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, Prefer: 'return=minimal' },
  });
}

// ── /api/push/send — internal, protected by x-push-secret ──────────────────

// ── Shared fan-out: send one payload to every subscription for (portal, userKey) ──
// Returns { targeted, sent, pruned, errors }. Used by handleSend and handleTaskNotify.
async function pushTo(portal, userKey, payloadObj, subsOverride) {
  const subs = subsOverride || await fetchSubscriptions(portal, userKey);
  const payload = JSON.stringify(payloadObj);
  let sent = 0, pruned = 0;
  const errors = [];
  await Promise.all(
    subs.map(async (s) => {
      const pushSub = { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } };
      try {
        await webpush.sendNotification(pushSub, payload);
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) {
          try { await deleteSubscriptionByEndpoint(s.endpoint); } catch (_e) {}
          pruned++;
        } else {
          errors.push({ endpoint: s.endpoint, error: e.message });
        }
      }
    })
  );
  return { targeted: subs.length, sent, pruned, errors };
}

async function handleSend(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }

  const secret = req.headers['x-push-secret'];
  if (!process.env.PUSH_SEND_SECRET || secret !== process.env.PUSH_SEND_SECRET) {
    return res.status(401).json({ status: 'error', reason: 'Unauthorized' });
  }

  const { portal, userKey, title, body, url, tag } = req.body || {};
  if (!PORTALS.includes(portal)) {
    return res.status(400).json({ status: 'error', reason: 'Invalid portal' });
  }
  if (!title || !body) {
    return res.status(400).json({ status: 'error', reason: 'Missing title or body' });
  }

  try {
    configureWebPush();
  } catch (e) {
    return res.status(500).json({ status: 'error', reason: e.message });
  }

  try {
    const out = await pushTo(portal, userKey, { title, body, url: url || PORTAL_URLS[portal], tag: tag || portal });
    return res.status(200).json({ status: 'ok', ...out });
  } catch (e) {
    console.error('push send fetch subs error', e);
    return res.status(500).json({ status: 'error', reason: 'Could not load subscriptions' });
  }
}

// ── /api/push/subscribe — called from the browser after login ──────────────
async function handleSubscribe(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }

  const { portal, userKey, subscription } = req.body || {};

  if (!PORTALS.includes(portal)) {
    return res.status(400).json({ status: 'error', reason: 'Invalid portal' });
  }
  if (!userKey || typeof userKey !== 'string') {
    return res.status(400).json({ status: 'error', reason: 'Missing userKey' });
  }
  if (!subscription || !subscription.endpoint || !subscription.keys) {
    return res.status(400).json({ status: 'error', reason: 'Invalid subscription' });
  }

  try {
    const row = {
      portal,
      user_key: userKey,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      user_agent: req.headers['user-agent'] || null,
      last_seen_at: new Date().toISOString(),
    };

    const r = await fetch(`${SUPA_URL}/rest/v1/push_subscriptions?on_conflict=endpoint`, {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: `Bearer ${SUPA_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(row),
    });

    if (!r.ok) {
      const text = await r.text().catch(() => '');
      console.error('push subscribe upsert failed', r.status, text);
      return res.status(500).json({ status: 'error', reason: 'Could not save subscription' });
    }

    return res.status(200).json({ status: 'ok' });
  } catch (e) {
    console.error('push subscribe error', e);
    return res.status(500).json({ status: 'error', reason: 'Unexpected error' });
  }
}

// ── /api/push/unsubscribe ───────────────────────────────────────────────────
async function handleUnsubscribe(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }

  const { endpoint } = req.body || {};
  if (!endpoint) {
    return res.status(400).json({ status: 'error', reason: 'Missing endpoint' });
  }

  try {
    const r = await deleteSubscriptionByEndpoint(endpoint);
    if (!r.ok) {
      const text = await r.text().catch(() => '');
      console.error('push unsubscribe delete failed', r.status, text);
      return res.status(500).json({ status: 'error', reason: 'Could not remove subscription' });
    }
    return res.status(200).json({ status: 'ok' });
  } catch (e) {
    console.error('push unsubscribe error', e);
    return res.status(500).json({ status: 'error', reason: 'Unexpected error' });
  }
}

// ── /api/push/task-notify — Work Assignment dashboard (assets/work.js) ─────────
// Called from the browser (no shared secret — the browser can't hold one). Instead of
// trusting the request body for the message, the server re-reads the task by id with
// the service key and composes the notification itself, so the worst a caller can do
// is re-send a notification about a task that really exists.
//   body: { taskId, kind: 'assigned' | 'status' | 'comment', actor, note? }
// Recipients: 'assigned' -> the assignee; 'status'/'comment' -> assignee + assigner,
// minus whoever performed the action.
const WORK_DISPLAY = { Admin: 'HOD – Sunil Sharma' };
const wdn = (n) => WORK_DISPLAY[n] || n;
const WORK_PORTAL_BY_ROLE = { Instructor: 'instructor', AcademicHead: 'instructor', Admin: 'admin', Manager: 'admin', RevenueManager: 'admin' };

async function supaGet(path) {
  const r = await fetch(`${SUPA_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` },
  });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
  return r.json();
}

async function handleTaskNotify(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }
  const { taskId, kind, actor, note } = req.body || {};
  if (!taskId || !/^[0-9a-f-]{36}$/i.test(String(taskId))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid taskId' });
  }
  try { configureWebPush(); } catch (e) {
    return res.status(500).json({ status: 'error', reason: e.message });
  }

  let task;
  try {
    const rows = await supaGet(`work_tasks?id=eq.${encodeURIComponent(taskId)}&select=id,title,assigned_to,assigned_by,status,priority,due_at`);
    task = rows[0];
  } catch (e) {
    return res.status(500).json({ status: 'error', reason: 'Could not load task' });
  }
  if (!task) return res.status(404).json({ status: 'error', reason: 'Task not found' });

  const who = String(actor || '').trim();
  let recipients = [];
  let title, body;
  if (kind === 'assigned') {
    recipients = [task.assigned_to];
    title = `New task from ${wdn(task.assigned_by) || 'your manager'}`;
    body = task.title + (task.priority === 'urgent' || task.priority === 'high' ? ` (${task.priority})` : '');
  } else if (kind === 'status') {
    recipients = [task.assigned_to, task.assigned_by];
    const label = { todo: 'To do', in_progress: 'In progress', blocked: 'Blocked', done: 'Done ✅' }[task.status] || task.status;
    title = `${wdn(who || task.assigned_to)} · ${label}`;
    body = task.title;
  } else if (kind === 'comment') {
    recipients = [task.assigned_to, task.assigned_by];
    title = `${wdn(who) || 'Comment'} on: ${task.title}`;
    body = String(note || '').slice(0, 140) || 'New comment';
  } else {
    return res.status(400).json({ status: 'error', reason: 'Invalid kind' });
  }
  recipients = [...new Set(recipients.filter((n) => n && n !== who))];
  if (!recipients.length) return res.status(200).json({ status: 'ok', sent: 0, targeted: 0 });

  // Pick each recipient's portal from their primary role (Instructor -> instructor portal,
  // everyone else -> counselor portal). The admin portal has no push subscription.
  let roleByName = {};
  try {
    const q = recipients.map((n) => `"${n.replace(/"/g, '')}"`).join(',');
    const users = await supaGet(`users?name=in.(${encodeURIComponent(q)})&select=name,role`);
    users.forEach((u) => { roleByName[u.name] = u.role; });
  } catch (_e) { /* fall back to counselor portal */ }

  // Deliver to every device the person has registered on ANY portal; the click-through
  // URL is picked from their primary role (managers land on the admin portal's Work tab).
  const results = [];
  for (const name of recipients) {
    const portal = WORK_PORTAL_BY_ROLE[roleByName[name]] || 'counselor';
    try {
      const subs = await fetchSubscriptionsAllPortals(name);
      const out = await pushTo(portal, name, {
        title, body,
        url: `${PORTAL_URLS[portal]}?work=${task.id}`,
        tag: `work-${task.id}`,
      }, subs);
      results.push({ name, portal, ...out });
    } catch (e) {
      results.push({ name, portal, error: e.message });
    }
  }
  return res.status(200).json({ status: 'ok', results });
}

// ── /api/push/discount-notify — fires when the HOD approves/rejects a discount ────────
// Called from admin.html right after reviewDiscountRequest succeeds. Like task-notify it
// takes no secret (a browser can't hold one); instead the server re-reads the request by
// id with the service key and composes the message itself, so a caller can at worst
// re-send a notification about a decision that has genuinely been recorded.
//   body: { requestId, actor }
// ── /api/push/sl-notify — Smart Learning access granted or extended (2026-11-27) ──────
// The admin page posts the approval id after approving; we look it up ourselves (only an
// Approved SmartLearning / SLExtend request does anything) and push to each student whose
// sl_access row came from it, or the one student an extension was for.
async function handleSlNotify(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  if (!SUPA_URL || !SUPA_KEY) return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  const { approvalId } = req.body || {};
  if (!approvalId || !/^[0-9a-f-]{36}$/i.test(String(approvalId))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid approvalId' });
  }
  try { configureWebPush(); } catch (e) { return res.status(500).json({ status: 'error', reason: e.message }); }
  let ap;
  try {
    const rows = await supaGet(`hod_approvals?id=eq.${encodeURIComponent(approvalId)}&select=id,type,status,notes`);
    ap = rows[0];
  } catch (e) { return res.status(500).json({ status: 'error', reason: 'Could not load approval' }); }
  if (!ap || ap.status !== 'Approved' || (ap.type !== 'SmartLearning' && ap.type !== 'SLExtend')) {
    return res.status(200).json({ status: 'ok', sent: 0 });
  }
  let rows = [];
  try {
    if (ap.type === 'SmartLearning') {
      rows = await supaGet(`sl_access?approval_id=eq.${encodeURIComponent(ap.id)}&select=student_id,ends_on`);
    } else {
      let n = {}; try { n = JSON.parse(ap.notes || '{}'); } catch (x) {}
      rows = await supaGet(`sl_access?student_id=eq.${encodeURIComponent(n.student_id || '')}&batch_code=eq.${encodeURIComponent(n.batch_code || '')}&select=student_id,ends_on`);
    }
  } catch (e) { return res.status(500).json({ status: 'error', reason: 'Could not load access rows' }); }
  const fmt = (d) => { try { return new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (x) { return d; } };
  let sent = 0;
  for (const r of rows.slice(0, 200)) {
    try {
      const out = await pushTo('student', String(r.student_id).toUpperCase(), {
        title: ap.type === 'SmartLearning' ? 'Your Smart Learning course is open' : 'Smart Learning access extended',
        body: (ap.type === 'SmartLearning' ? 'Start with Week 1 in the Smart Learning tab. ' : '') + 'Access until ' + fmt(String(r.ends_on).slice(0, 10)) + '.',
        url: `${PORTAL_URLS.student}?tab=smartlearning`,
        tag: `sl-${ap.id}`,
      });
      sent += (out && out.sent) || 0;
    } catch (e) { /* one student's failure doesn't stop the rest */ }
  }
  return res.status(200).json({ status: 'ok', students: rows.length, sent });
}

async function handleDiscountNotify(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }
  const { requestId, actor } = req.body || {};
  if (!requestId || !/^[0-9a-f-]{36}$/i.test(String(requestId))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid requestId' });
  }
  try { configureWebPush(); } catch (e) {
    return res.status(500).json({ status: 'error', reason: e.message });
  }

  let dr;
  try {
    const rows = await supaGet(`discount_requests?id=eq.${encodeURIComponent(requestId)}&select=id,student_id,student_name,batch_code,discount_pct,status,requested_by,reviewed_by,used`);
    dr = rows[0];
  } catch (e) {
    return res.status(500).json({ status: 'error', reason: 'Could not load request' });
  }
  if (!dr) return res.status(404).json({ status: 'error', reason: 'Request not found' });
  if (dr.status !== 'approved' && dr.status !== 'rejected') {
    return res.status(200).json({ status: 'ok', sent: 0, reason: 'still pending' });
  }
  const who = wdn(dr.reviewed_by || actor || 'HOD');
  const title = dr.status === 'approved'
    ? `Discount approved by ${who}`
    : `Discount not approved by ${who}`;
  const body = dr.status === 'approved'
    ? `${dr.student_name} (${dr.batch_code}) · ${dr.discount_pct}% — please enter the revenue now.`
    : `${dr.student_name} (${dr.batch_code}) · ${dr.discount_pct}% was declined.`;

  try {
    const subs = await fetchSubscriptionsAllPortals(dr.requested_by);
    const out = await pushTo('counselor', dr.requested_by, {
      title, body,
      url: `${PORTAL_URLS.counselor}?discount=${dr.id}`,
      tag: `discount-${dr.id}`,
    }, subs);
    return res.status(200).json({ status: 'ok', to: dr.requested_by, ...out });
  } catch (e) {
    return res.status(500).json({ status: 'error', reason: e.message });
  }
}

// ── /api/push/lesson-open — gate for the day-wise lesson decks (assets/lessons.js) ─────
// The browser sends its portal session token (X-Portal-Session). We hand it to
// lesson_authorize_open() — granted to service_role only — which decides from the batch's
// syllabus progress and any HOD approval whether this person may open this day, logs the
// opening, and returns the deck's storage path. Only then do we sign a 5-minute URL for the
// file in the private lesson-decks bucket. The path itself never reaches the browser.
//   body: { batchCode, day, deckId?, purpose?: 'open' | 'prefetch' }
async function handleLessonOpen(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }
  const token = String(req.headers['x-portal-session'] || '').trim();
  if (!token) return res.status(401).json({ status: 'error', reason: 'session' });
  const { batchCode, day, deckId, purpose } = req.body || {};
  if (deckId && !/^[0-9a-f-]{36}$/i.test(String(deckId))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid deckId' });
  }
  let gate;
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/lesson_authorize_open`, {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`,
        'Content-Type': 'application/json', 'X-Portal-Session': token,
      },
      body: JSON.stringify({
        p_batch_code: batchCode ? String(batchCode) : null,
        p_day: day === undefined || day === null || day === '' ? null : Number(day),
        p_deck_id: deckId || null,
        p_purpose: purpose === 'prefetch' ? 'prefetch' : 'open',
      }),
    });
    if (!r.ok) throw new Error(`gate ${r.status} ${await r.text()}`);
    gate = await r.json();
  } catch (e) {
    console.error('lesson-open gate failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not check access' });
  }
  if (!gate || gate.status !== 'ok' || !gate.deck || !gate.deck.path) {
    return res.status(200).json({ status: (gate && gate.status) || 'error', reason: (gate && gate.reason) || 'Not allowed' });
  }
  try {
    const path = String(gate.deck.path).split('/').map(encodeURIComponent).join('/');
    const r = await fetch(`${SUPA_URL}/storage/v1/object/sign/lesson-decks/${path}`, {
      method: 'POST',
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 300 }),
    });
    if (!r.ok) throw new Error(`sign ${r.status} ${await r.text()}`);
    const d = await r.json();
    const signed = d.signedURL || d.signedUrl;
    if (!signed) throw new Error('no signedURL');
    const { path: _omit, ...deck } = gate.deck;
    return res.status(200).json({ status: 'ok', basis: gate.basis, deck, url: `${SUPA_URL}/storage/v1${signed}` });
  } catch (e) {
    console.error('lesson-open sign failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not prepare the presentation' });
  }
}

// ── /api/push/film-play — gate for the Lesson Films (assets/films.js) ─────────────────
// lesson_film_authorize() (service_role only) checks the portal session, logs the play,
// and returns the film's HLS playlists plus its AES key. We sign every 6-second piece in the
// private Cloudflare R2 bucket (free egress) for 3 hours and send the playlists back with those URLs in
// place. The pieces are encrypted, so they are useless outside the portal player.
//   body: { filmId, purpose?: 'play' | 'prepare' | 'offline' }
// Cloudflare R2 (S3-compatible) presigned GET, SigV4 query auth. Env (Vercel):
// R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET. Films live in R2, not
// Supabase, because R2 has no egress charge (2026-11-16, per Sunil).
function r2Enc(x) { return encodeURIComponent(x).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()); }
function r2Presign(objectKey, expiresIn, method) {
  const acct = process.env.R2_ACCOUNT_ID, ak = process.env.R2_ACCESS_KEY_ID, sk = process.env.R2_SECRET_ACCESS_KEY, bucket = process.env.R2_BUCKET;
  if (!acct || !ak || !sk || !bucket) throw new Error('R2 not configured');
  const host = `${acct}.r2.cloudflarestorage.com`;
  const path = `/${bucket}/` + objectKey.split('/').map(r2Enc).join('/');
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const day = amzDate.slice(0, 8);
  const scope = `${day}/auto/s3/aws4_request`;
  const q = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'], ['X-Amz-Credential', `${ak}/${scope}`], ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expiresIn)], ['X-Amz-SignedHeaders', 'host'],
  ].map(([k, v]) => `${r2Enc(k)}=${r2Enc(v)}`).sort().join('&');
  const canonical = `${method || 'GET'}\n${path}\n${q}\nhost:${host}\n\nhost\nUNSIGNED-PAYLOAD`;
  const sts = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n` + crypto.createHash('sha256').update(canonical).digest('hex');
  const h = (k, m) => crypto.createHmac('sha256', k).update(m).digest();
  const kSig = h(h(h(h('AWS4' + sk, day), 'auto'), 's3'), 'aws4_request');
  const sig = crypto.createHmac('sha256', kSig).update(sts).digest('hex');
  return `https://${host}${path}?${q}&X-Amz-Signature=${sig}`;
}

async function handleFilmPlay(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  if (!SUPA_URL || !SUPA_KEY) return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  const token = String(req.headers['x-portal-session'] || '').trim();
  if (!token) return res.status(401).json({ status: 'error', reason: 'session' });
  const { filmId, purpose } = req.body || {};
  if (!/^[a-z0-9-]{3,60}$/.test(String(filmId || ''))) return res.status(400).json({ status: 'error', reason: 'Invalid film' });
  const p = ['prepare', 'offline'].includes(purpose) ? purpose : 'play';
  let gate;
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/lesson_film_authorize`, {
      method: 'POST',
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json', 'X-Portal-Session': token },
      body: JSON.stringify({ p_film: String(filmId), p_purpose: p }),
    });
    if (!r.ok) throw new Error(`gate ${r.status} ${await r.text()}`);
    gate = await r.json();
  } catch (e) {
    console.error('film-play gate failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not check access' });
  }
  if (!gate || gate.status !== 'ok' || !gate.film) {
    return res.status(200).json({ status: (gate && gate.status) || 'error', reason: (gate && gate.reason) || 'Not allowed' });
  }
  if (p === 'offline') return res.status(200).json({ status: 'ok', me: gate.me });
  const f = gate.film;
  let variants = Array.isArray(f.variants) ? f.variants : [];
  if (p === 'prepare') variants = variants.filter((v) => v.v === 'v1').slice(0, 1);
  try {
    const out = variants.map((v) => ({
      v: v.v, bw: v.bw, res: v.res, codecs: v.codecs,
      segs: (v.segs || []).map((sg) => r2Presign(`films/${f.id}/${v.v}/${sg}`, 10800)),
      playlist: v.playlist,
    }));
    return res.status(200).json({ status: 'ok', me: gate.me, film: { id: f.id, title: f.title }, key: f.key, variants: out });
  } catch (e) {
    console.error('film-play sign failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not prepare the film' });
  }
}

// ── /api/push/sl-film-play — gate for Smart Learning students (student.html) ──────────
// Same signing as film-play, but the gate is sl_film_authorize(student, module): active Smart
// Learning access, and the module's previous step passed. Logs every play in lesson_film_log.
//   body: { student, module }
async function handleSlFilmPlay(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  if (!SUPA_URL || !SUPA_KEY) return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  const { student, module } = req.body || {};
  if (!/^(STAFF:[A-Za-z0-9 .'-]{2,60}|[A-Za-z0-9._\/-]{2,40})$/.test(String(student || '')) || !/^[a-z0-9-]{3,60}$/.test(String(module || ''))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid request' });
  }
  let gate;
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/sl_film_authorize`, {
      method: 'POST',
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_student: String(student), p_module: String(module) }),
    });
    if (!r.ok) throw new Error(`gate ${r.status} ${await r.text()}`);
    gate = await r.json();
  } catch (e) {
    console.error('sl-film-play gate failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not check access' });
  }
  if (!gate || gate.status !== 'ok' || !gate.film) {
    return res.status(200).json({ status: (gate && gate.status) || 'error', reason: (gate && gate.reason) || 'Not allowed' });
  }
  const f = gate.film;
  try {
    const out = (Array.isArray(f.variants) ? f.variants : []).map((v) => ({
      v: v.v, bw: v.bw, res: v.res, codecs: v.codecs,
      segs: (v.segs || []).map((sg) => r2Presign(`films/${f.id}/${v.v}/${sg}`, 10800)),
      playlist: v.playlist,
    }));
    return res.status(200).json({ status: 'ok', me: gate.me, film: { id: f.id, title: f.title }, key: f.key, variants: out });
  } catch (e) {
    console.error('sl-film-play sign failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not prepare the video' });
  }
}

// ── /api/push/el-film-play — International eLearning (el.html), personal-link token, no login ─────
// el_film_authorize() (service_role only) checks the link, the cohort and that the section is unlocked,
// then we sign the pieces under el/<film id>/ in private R2 for 3 hours (same scheme as the other films).
//   body: { token, course, sec }
async function handleElFilmPlay(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  if (!SUPA_URL || !SUPA_KEY) return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  const { token, course, sec } = req.body || {};
  const secN = Number(sec);
  if (!/^[a-f0-9]{32}$/.test(String(token || '')) || !/^[0-9]{3}$/.test(String(course || '')) || !Number.isInteger(secN) || secN < 1 || secN > 9) {
    return res.status(400).json({ status: 'error', reason: 'Invalid request' });
  }
  let gate;
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/el_film_authorize`, {
      method: 'POST',
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: String(token), p_course: String(course), p_sec: secN }),
    });
    if (!r.ok) throw new Error(`gate ${r.status} ${await r.text()}`);
    gate = await r.json();
  } catch (e) {
    console.error('el-film-play gate failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not check access' });
  }
  if (!gate || gate.status !== 'ok' || !gate.film) return res.status(200).json({ status: 'error', reason: (gate && gate.reason) || 'Not allowed' });
  const f = gate.film;
  try {
    const out = (Array.isArray(f.variants) ? f.variants : []).map((v) => ({
      v: v.v, bw: v.bw, res: v.res, codecs: v.codecs,
      segs: (v.segs || []).map((sg) => r2Presign(`el/${f.id}/${v.v}/${sg}`, 10800)),
      playlist: v.playlist,
    }));
    return res.status(200).json({ status: 'ok', me: gate.me, bullets: gate.bullets || [], film: { id: f.id, title: f.title }, key: f.key, variants: out });
  } catch (e) {
    console.error('el-film-play sign failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not prepare the video' });
  }
}

// ── /api/push/el-film-review — staff preview of an International eLearning film ───────────────
// The portal session is forwarded to el_film_review(), which requires Admin or a co-admin (el_staff_ok).
//   body: { course, sec }
async function handleElFilmReview(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  if (!SUPA_URL || !SUPA_KEY) return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  const sess = String(req.headers['x-portal-session'] || '').trim();
  if (!sess) return res.status(401).json({ status: 'error', reason: 'session' });
  const { course, sec } = req.body || {};
  const secN = Number(sec);
  if (!/^[0-9]{3}$/.test(String(course || '')) || !Number.isInteger(secN) || secN < 1 || secN > 9) return res.status(400).json({ status: 'error', reason: 'Invalid request' });
  let gate;
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/el_film_review`, {
      method: 'POST',
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json', 'X-Portal-Session': sess },
      body: JSON.stringify({ p_course: String(course), p_sec: secN }),
    });
    if (!r.ok) throw new Error(`gate ${r.status} ${await r.text()}`);
    gate = await r.json();
  } catch (e) {
    console.error('el-film-review gate failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not check access' });
  }
  if (!gate || gate.status !== 'ok' || !gate.film) return res.status(200).json({ status: 'error', reason: (gate && gate.reason) || 'Not allowed' });
  const f = gate.film;
  try {
    const out = (Array.isArray(f.variants) ? f.variants : []).map((v) => ({
      v: v.v, bw: v.bw, res: v.res, codecs: v.codecs,
      segs: (v.segs || []).map((sg) => r2Presign(`el/${f.id}/${v.v}/${sg}`, 10800)),
      playlist: v.playlist,
    }));
    return res.status(200).json({ status: 'ok', bullets: gate.bullets || [], film: { id: f.id, title: f.title }, key: f.key, variants: out });
  } catch (e) {
    console.error('el-film-review sign failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not prepare the video' });
  }
}

// ── /api/push/sl-demo — Smart Learning demo for prospects (demo.html, no login) ───────
// The link token is the only credential. Without `module` it opens the page (counts an open and
// returns the name and the demo modules); with `module` it is a play: the gate is sl_demo_authorize
// (valid, unexpired token and a module on the demo list), then the same 3-hour R2 signing.
//   body: { token, module? }
async function handleSlDemo(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  if (!SUPA_URL || !SUPA_KEY) return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  const { token, module } = req.body || {};
  if (!/^[a-z0-9]{16}$/.test(String(token || '')) || (module != null && !/^[a-z0-9-]{3,60}$/.test(String(module)))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid request' });
  }
  let gate;
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/sl_demo_authorize`, {
      method: 'POST',
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: String(token), p_module: module == null ? null : String(module) }),
    });
    if (!r.ok) throw new Error(`gate ${r.status} ${await r.text()}`);
    gate = await r.json();
  } catch (e) {
    console.error('sl-demo gate failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not check the demo link' });
  }
  if (!gate || gate.status !== 'ok') return res.status(200).json({ status: 'error', reason: (gate && gate.reason) || 'Not allowed' });
  if (module == null) return res.status(200).json(gate);
  if (!gate.film) return res.status(200).json({ status: 'error', reason: 'Video not found' });
  const f = gate.film;
  try {
    const out = (Array.isArray(f.variants) ? f.variants : []).map((v) => ({
      v: v.v, bw: v.bw, res: v.res, codecs: v.codecs,
      segs: (v.segs || []).map((sg) => r2Presign(`films/${f.id}/${v.v}/${sg}`, 10800)),
      playlist: v.playlist,
    }));
    return res.status(200).json({ status: 'ok', me: gate.me, film: { id: f.id, title: f.title }, key: f.key, variants: out });
  } catch (e) {
    console.error('sl-demo sign failed', e);
    return res.status(500).json({ status: 'error', reason: 'Could not prepare the video' });
  }
}

// ── /api/push/lesson-notify — a lesson-unlock request was raised or decided ───────────
// Same pattern as discount-notify: no secret, the server re-reads the request by id and
// composes the message, and only for an event in the last 15 minutes, so a caller can at
// worst repeat a notification about something that genuinely just happened.
//   pending  -> the HOD (Admin) and the backup approvers in lesson_approvers
//   approved / rejected -> the instructor who asked
//   body: { requestId }
async function handleLessonNotify(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', reason: 'Method not allowed' });
  }
  if (!SUPA_URL || !SUPA_KEY) {
    return res.status(500).json({ status: 'error', reason: 'Server not configured' });
  }
  const { requestId } = req.body || {};
  if (!requestId || !/^[0-9a-f-]{36}$/i.test(String(requestId))) {
    return res.status(400).json({ status: 'error', reason: 'Invalid requestId' });
  }
  try { configureWebPush(); } catch (e) {
    return res.status(500).json({ status: 'error', reason: e.message });
  }
  let rq;
  try {
    const rows = await supaGet(`lesson_unlock_requests?id=eq.${encodeURIComponent(requestId)}&select=id,batch_code,syllabus_day,requested_by,reason,status,decided_by,decision_note,decided_at,created_at`);
    rq = rows[0];
  } catch (e) {
    return res.status(500).json({ status: 'error', reason: 'Could not load request' });
  }
  if (!rq) return res.status(404).json({ status: 'error', reason: 'Request not found' });
  const fresh = (t) => t && (Date.now() - new Date(t).getTime()) < 15 * 60 * 1000;

  const results = [];
  if (rq.status === 'pending') {
    if (!fresh(rq.created_at)) return res.status(200).json({ status: 'ok', sent: 0, reason: 'stale' });
    let approvers = [];
    try { approvers = (await supaGet('lesson_approvers?select=name')).map((r) => r.name); } catch (_e) {}
    const targets = [{ name: 'Admin', portal: 'admin', url: '/admin.html?lessons=1' }]
      .concat(approvers.map((n) => ({ name: n, portal: 'instructor', url: '/instructor-portal?lessons=approvals' })));
    for (const t of targets) {
      try {
        const subs = await fetchSubscriptionsAllPortals(t.name);
        const out = await pushTo(t.portal, t.name, {
          title: `Lesson access request · Day ${rq.syllabus_day}`,
          body: `${rq.requested_by} (${rq.batch_code}): ${String(rq.reason || '').slice(0, 110)}`,
          url: t.url, tag: `lesson-${rq.id}`,
        }, subs);
        results.push({ name: t.name, ...out });
      } catch (e) { results.push({ name: t.name, error: e.message }); }
    }
    return res.status(200).json({ status: 'ok', results });
  }
  if (rq.status === 'approved' || rq.status === 'rejected') {
    if (!fresh(rq.decided_at)) return res.status(200).json({ status: 'ok', sent: 0, reason: 'stale' });
    const who = wdn(rq.decided_by || 'HOD');
    const title = rq.status === 'approved'
      ? `Day ${rq.syllabus_day} unlocked by ${who}`
      : `Day ${rq.syllabus_day} request declined by ${who}`;
    const body = `${rq.batch_code}${rq.decision_note ? ' · ' + String(rq.decision_note).slice(0, 110) : (rq.status === 'approved' ? ' · open it from the Lessons tab' : '')}`;
    try {
      const subs = await fetchSubscriptionsAllPortals(rq.requested_by);
      const out = await pushTo('instructor', rq.requested_by, {
        title, body, url: '/instructor-portal?lessons=1', tag: `lesson-${rq.id}`,
      }, subs);
      return res.status(200).json({ status: 'ok', to: rq.requested_by, ...out });
    } catch (e) {
      return res.status(500).json({ status: 'error', reason: e.message });
    }
  }
  return res.status(200).json({ status: 'ok', sent: 0 });
}

export default async function handler(req, res) {
  const action = (req.query && req.query.action) || '';
  if (action === 'send') return handleSend(req, res);
  if (action === 'subscribe') return handleSubscribe(req, res);
  if (action === 'unsubscribe') return handleUnsubscribe(req, res);
  if (action === 'task-notify') return handleTaskNotify(req, res);
  if (action === 'discount-notify') return handleDiscountNotify(req, res);
  if (action === 'sl-notify') return handleSlNotify(req, res);
  if (action === 'lesson-open') return handleLessonOpen(req, res);
  if (action === 'lesson-notify') return handleLessonNotify(req, res);
  if (action === 'film-play') return handleFilmPlay(req, res);
  if (action === 'sl-film-play') return handleSlFilmPlay(req, res);
  if (action === 'sl-demo') return handleSlDemo(req, res);
  if (action === 'el-film-play') return handleElFilmPlay(req, res);
  if (action === 'el-film-review') return handleElFilmReview(req, res);
  return res.status(400).json({ status: 'error', reason: 'Unknown or missing action' });
}
