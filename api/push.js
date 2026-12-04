import crypto from 'node:crypto';
import * as webpush from 'web-push';
import { requireUser, handler, HttpError } from './_lib.js';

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

  const { db, actor, role } = await requireUser(req);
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
    await sendTo(db, actor, { title: 'Instracta Mail', body: 'Notifications are on.', url: '/portal/mail', tag: 'test' });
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
    let q = db.from('mk_mail').select('id', { count: 'exact', head: true }).eq('direction', 'in').eq('is_read', false).eq('archived', false).eq('spam', false).eq('trashed', false);
    if (!admins.has(uid)) {
      const mine = (mem || []).filter((m) => m.user_id === uid).map((m) => m.mailbox_id);
      if (!mine.length) continue;
      q = q.in('mailbox_id', mine);
    }
    const { count } = await q;
    await sendTo(db, uid, {
      title, body, tag, url: '/portal/mail', badge: count || 1, mail: mailId,
      toks: { archive: tok(mailId, 'archive', exp), read: tok(mailId, 'read', exp) },
    }, p);
  }
}
