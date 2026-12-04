import * as webpush from 'web-push';
import { requireUser, handler, HttpError } from './_lib.js';

// Browser push for the Instracta Mail app. Subscribe, unsubscribe, and fetch the public key.
const ready = () => process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY;

export default handler(async (req, b) => {
  if (b.action === 'key') return { key: process.env.VAPID_PUBLIC_KEY || null };
  const { db, actor } = await requireUser(req);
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
  if (b.action === 'test') {
    await notifyUsers(db, [actor], { title: 'Instracta Mail', body: 'Notifications are on.', url: '/portal' });
    return { ok: true };
  }
  throw new HttpError(400, 'Unknown action');
});

// Sends a notification to every device of the given users. Dead subscriptions are removed.
export async function notifyUsers(db, userIds, payload) {
  if (!ready() || !userIds?.length) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:hello@instracta.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const { data: subs } = await db.from('push_subs').select('id, endpoint, p256dh, auth').in('user_id', userIds);
  await Promise.all((subs || []).map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 86400 }); }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_subs').delete().eq('id', s.id); }
  }));
}
