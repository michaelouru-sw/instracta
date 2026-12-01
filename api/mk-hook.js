import crypto from 'node:crypto';
import { admin } from './_lib.js';

// Resend webhook: bounces and spam complaints suppress the contact automatically.
// Set RESEND_WEBHOOK_SECRET (whsec_...) and point Resend at /api/mk-hook.
export const config = { api: { bodyParser: false } };
const raw = (req) => new Promise((ok, no) => { const a = []; req.on('data', (c) => a.push(c)); req.on('end', () => ok(Buffer.concat(a).toString())); req.on('error', no); });

export default async function handler(req, res) {
  const end = (c, m) => { res.statusCode = c; res.end(m); };
  if (req.method !== 'POST') return end(405, 'POST only');
  try {
    const body = await raw(req);
    const sec = process.env.RESEND_WEBHOOK_SECRET;
    if (!sec) return end(500, 'RESEND_WEBHOOK_SECRET not set');
    const id = req.headers['svix-id'], ts = req.headers['svix-timestamp'], sigs = String(req.headers['svix-signature'] || '');
    if (!id || !ts || Math.abs(Date.now() / 1000 - Number(ts)) > 600) return end(400, 'stale');
    const key = Buffer.from(sec.replace(/^whsec_/, ''), 'base64');
    const exp = crypto.createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest('base64');
    const ok = sigs.split(' ').some((s) => { const v = s.split(',')[1] || ''; return v.length === exp.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(exp)); });
    if (!ok) return end(401, 'bad signature');
    const ev = JSON.parse(body);
    const db = admin();
    const providerId = ev.data?.email_id;
    if (!providerId) return end(200, 'ignored');
    const { data: m } = await db.from('mk_messages').select('id, contact_id').eq('provider_id', providerId).maybeSingle();
    if (!m) return end(200, 'unknown message');
    if (ev.type === 'email.bounced') {
      await db.from('mk_messages').update({ bounced_at: new Date().toISOString() }).eq('id', m.id);
      if (ev.data?.bounce?.type !== 'Transient') await db.from('mk_contacts').update({ status: 'bounced' }).eq('id', m.contact_id).eq('status', 'subscribed');
    } else if (ev.type === 'email.complained') {
      await db.from('mk_contacts').update({ status: 'complained' }).eq('id', m.contact_id);
      await db.rpc('mk_emit', { p_contact: m.contact_id, p_type: 'complained', p_meta: { message_id: m.id } });
    }
    return end(200, 'ok');
  } catch (e) { return end(500, 'error'); }
}
