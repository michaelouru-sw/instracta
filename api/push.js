import crypto from 'node:crypto';
import * as webpush from 'web-push';
import { requireUser, handler, HttpError, admin } from './_lib.js';

// Browser push for the Instracta Mail app: subscriptions, per-person settings, and one-tap
// notification actions (archive / mark read) that work without opening the app.
const ready = () => process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY;
const secret = () => crypto.createHash('sha256').update('mailaction:' + (process.env.VAPID_PRIVATE_KEY || '')).digest();
const tok = (id, act, exp) => `${exp}.${crypto.createHmac('sha256', secret()).update(`${id}.${act}.${exp}`).digest('base64url')}`;
const tokOk = (id, act, t) => {
  const [exp, mac] = String(t || '').split('.');
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const want = tok(id, act, exp).split('.')[1];
  return want.length === mac.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(mac));
};

export default handler(async (req, b) => {
  if (b.action === 'key') return { key: process.env.VAPID_PUBLIC_KEY || null };

  // One-tap actions from a notification. Authorised by a signed, 24-hour token issued with the push.
  if (b.action === 'mail_action') {
    const act = { archive: { archived: true, is_read: true }, read: { is_read: true } }[b.act];
    if (!act || !/^[0-9a-f-]{36}$/i.test(b.id || '') || !tokOk(b.id, b.act, b.token)) throw new HttpError(403, 'Link expired');
    const { admin } = await import('./_lib.js');
    await admin().from('mk_mail').update(act).eq('id', b.id);
    return { ok: true };
  }

  // Any active signed-in person can turn alerts on (staff for mail, everyone for support tickets).
  const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'Not signed in');
  const db = admin();
  const { data: au, error: ae } = await db.auth.getUser(token);
  if (ae || !au?.user) throw new HttpError(401, 'Invalid session');
  const { data: me } = await db.from('profiles').select('id, role, status').eq('id', au.user.id).maybeSingle();
  if (!me || me.status !== 'active') throw new HttpError(403, 'No access');
  const actor = me.id, role = me.role;

  if (b.action === 'notify_ticket') {
    if (!/^[0-9a-f-]{36}$/i.test(b.ticket || '')) throw new HttpError(400, 'Bad ticket');
    await notifyTicket(db, { ticketId: b.ticket, actor, role, isNew: !!b.is_new, internal: !!b.internal });
    return { ok: true };
  }
  if (b.action === 'subscribe') {
    if (!ready()) throw new HttpError(500, 'Push is not configured on the server yet');
    const s = b.sub || {};
    if (!/^https:\/\//.test(s.endpoint || '') || !s.keys?.p256dh || !s.keys?.auth) throw new HttpError(400, 'Invalid subscription');
    await db.from('push_subs').upsert({ user_id: actor, endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, ua: String(req.headers['user-agent'] || '').slice(0, 200) }, { onConflict: 'endpoint' });
    return { ok: true };
  }
  if (b.action === 'unsubscribe') {
    await db.from('push_subs').delete().eq('endpoint', String(b.endpoint || '')).eq('user_id', actor);
    return { ok: true };
  }
  if (b.action === 'prefs_get') {
    const { data } = await db.from('push_prefs').select('*').eq('user_id', actor).maybeSingle();
    const { count } = await db.from('push_subs').select('id', { count: 'exact', head: true }).eq('user_id', actor);
    return { prefs: data || { enabled: true, muted_mailboxes: [], quiet_from: null, quiet_to: null, tz_offset: 180 }, devices: count || 0 };
  }
  if (b.action === 'prefs_set') {
    const p = b.prefs || {};
    const hour = (v) => (v === null || v === undefined || v === '' ? null : Math.min(23, Math.max(0, Number(v) | 0)));
    await db.from('push_prefs').upsert({
      user_id: actor, enabled: p.enabled !== false,
      muted_mailboxes: (Array.isArray(p.muted_mailboxes) ? p.muted_mailboxes : []).filter((x) => /^[0-9a-f-]{36}$/i.test(x)),
      quiet_from: hour(p.quiet_from), quiet_to: hour(p.quiet_to),
      tz_offset: Math.min(840, Math.max(-720, Number(p.tz_offset) | 0)), updated_at: new Date().toISOString(),
    });
    return { ok: true };
  }
  if (b.action === 'devices_clear') {
    await db.from('push_subs').delete().eq('user_id', actor);
    return { ok: true };
  }
  if (b.action === 'test') {
    await sendTo(db, actor, { title: 'Instracta', body: 'Notifications are on.', url: '/portal', tag: 'test', badge: (await badgeFor(db, actor, role)) || 1 });
    return { ok: true, role };
  }
  throw new HttpError(400, 'Unknown action');
});

const inQuiet = (p) => {
  if (p.quiet_from == null || p.quiet_to == null || p.quiet_from === p.quiet_to) return false;
  const h = new Date(Date.now() + (p.tz_offset || 0) * 60000).getUTCHours();
  return p.quiet_from < p.quiet_to ? h >= p.quiet_from && h < p.quiet_to : h >= p.quiet_from || h < p.quiet_to;
};

async function sendTo(db, userId, payload, prefs) {
  if (!ready()) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:hello@instracta.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const { data: subs } = await db.from('push_subs').select('id, endpoint, p256dh, auth').eq('user_id', userId);
  const body = JSON.stringify({ ...payload, silent: prefs ? inQuiet(prefs) : false });
  await Promise.all((subs || []).map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400, urgency: 'high' }); }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_subs').delete().eq('id', s.id); }
  }));
}

// New mail: tell everyone who can see the mailbox, respecting their muted mailboxes and quiet hours.
// Each person's badge count is the unread mail in the mailboxes they can see.
export async function notifyMail(db, { mailboxIds, mailId, title, body, tag }) {
  if (!ready()) return;
  const { data: mem } = await db.from('mk_mailbox_members').select('user_id, mailbox_id');
  const { data: adm } = await db.from('profiles').select('id').eq('role', 'admin').eq('status', 'active');
  const admins = new Set((adm || []).map((x) => x.id));
  const viewers = new Set([...admins, ...(mem || []).filter((m) => mailboxIds.includes(m.mailbox_id)).map((m) => m.user_id)]);
  if (!viewers.size) return;
  const { data: prefs } = await db.from('push_prefs').select('*').in('user_id', [...viewers]);
  const exp = Date.now() + 864e5;
  for (const uid of viewers) {
    const p = (prefs || []).find((x) => x.user_id === uid);
    if (p && (p.enabled === false || mailboxIds.every((m) => (p.muted_mailboxes || []).includes(m)))) continue;
    if (!admins.has(uid) && !(mem || []).some((m) => m.user_id === uid)) continue;
    const count = await badgeFor(db, uid, admins.has(uid) ? 'admin' : 'staff', mem);
    await sendTo(db, uid, {
      title, body, tag, url: '/portal/mail', badge: count || 1, mail: mailId,
      toks: { archive: tok(mailId, 'archive', exp), read: tok(mailId, 'read', exp) },
    }, p);
  }
}

// The number on the app icon: unread mail the person can see, plus support tickets waiting on them
// (admins: customer messages awaiting a reply; everyone else: replies from Instracta on their own tickets).
async function badgeFor(db, uid, role, mem) {
  let n = 0;
  let mine = null;
  if (role !== 'admin') {
    if (!mem) ({ data: mem } = await db.from('mk_mailbox_members').select('user_id, mailbox_id').eq('user_id', uid));
    mine = (mem || []).filter((m) => m.user_id === uid).map((m) => m.mailbox_id);
  }
  if (role === 'admin' || (mine && mine.length)) {
    let q = db.from('mk_mail').select('id', { count: 'exact', head: true }).eq('direction', 'in').eq('is_read', false).eq('archived', false).eq('spam', false).eq('trashed', false);
    if (mine) q = q.in('mailbox_id', mine);
    n += (await q).count || 0;
  }
  const t = db.from('tickets').select('id', { count: 'exact', head: true });
  n += (role === 'admin' ? await t.eq('status', 'open') : await t.eq('status', 'pending').eq('created_by', uid)).count || 0;
  return n;
}

// A ticket was raised or answered: tell the other side.
async function notifyTicket(db, { ticketId, actor, role, isNew, internal }) {
  if (!ready() || internal) return;
  const { data: t } = await db.from('tickets').select('id, number, subject, created_by, org_id').eq('id', ticketId).maybeSingle();
  if (!t) return;
  const staffSide = role === 'admin';
  if (!staffSide && t.created_by !== actor) throw new HttpError(403, 'Not your ticket');
  let to;
  if (staffSide) to = t.created_by === actor ? [] : [t.created_by];
  else { const { data: a } = await db.from('profiles').select('id').eq('role', 'admin').eq('status', 'active'); to = (a || []).map((x) => x.id); }
  const { data: prefs } = await db.from('push_prefs').select('*').in('user_id', to);
  for (const uid of to) {
    const p = (prefs || []).find((x) => x.user_id === uid);
    if (p && p.enabled === false) continue;
    const badge = await badgeFor(db, uid, staffSide ? 'user' : 'admin');
    await sendTo(db, uid, {
      title: staffSide ? 'Instracta replied to your ticket' : (isNew ? 'New support ticket' : 'Ticket reply'),
      body: `${t.number}: ${t.subject}`.slice(0, 120), tag: 'ticket-' + t.id, url: '/portal/support/' + t.id, badge: badge || 1,
    }, p);
  }
}
