import crypto from 'node:crypto';
import { admin } from './_lib.js';
import { notifyUsers } from './push.js';

// Resend webhook: bounces and spam complaints suppress the contact automatically.
// Set RESEND_WEBHOOK_SECRET (whsec_...) and point Resend at /api/mk-hook.
export const config = { api: { bodyParser: false } };
const raw = (req) => new Promise((ok, no) => { const a = []; req.on('data', (c) => a.push(c)); req.on('end', () => ok(Buffer.concat(a).toString())); req.on('error', no); });

const addr = (s) => { const m = String(s || '').match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/); return m ? { name: m[1].trim(), email: m[2].trim().toLowerCase() } : { name: '', email: String(s || '').trim().toLowerCase() }; };
export const threadKey = (who, subject) => `${who}|${String(subject || '').replace(/^\s*((re|fwd?|aw)\s*:\s*)+/i, '').trim().toLowerCase()}`;

const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const dropped = async (db, d, from, reason) => {
  await db.from('mk_dropped').insert({ to_email: arr(d.to).join(', ').slice(0, 300), from_email: from, subject: String(d.subject || '').slice(0, 200), reason });
  await db.from('mk_dropped').delete().lt('created_at', new Date(Date.now() - 30 * 864e5).toISOString());
};

// Stores a received message only for addresses that are real, active mailboxes and senders that are not blocked.
// Everything else is discarded (and listed under "Dropped" so you can see what was refused).
async function storeInbound(db, d) {
  const id = d.email_id; if (!id) return;
  const from = addr(d.from);
  const rcpts = [...new Set([...arr(d.to), ...arr(d.cc), ...arr(d.bcc)].map((a) => addr(a).email))];
  const { data: boxes } = await db.from('mk_mailboxes').select('id, address').eq('active', true).in('address', rcpts);
  if (!boxes?.length) return dropped(db, d, from.email, 'no such mailbox');
  const dom = from.email.split('@')[1] || '';
  const { data: blocked } = await db.from('mk_blocked_senders').select('pattern').in('pattern', [from.email, dom]);
  if (blocked?.length) return dropped(db, d, from.email, 'blocked sender');

  const r = await fetch(`https://api.resend.com/emails/receiving/${id}`, { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } });
  const full = r.ok ? await r.json() : {};
  const h = full.headers || {};
  const get = (k) => h[k] ?? h[k.toLowerCase()] ?? h[k.replace(/^./, (c) => c.toUpperCase())];
  const sender = addr(get('from') || full.from || d.from);
  const subject = full.subject || d.subject || '';
  const { data: c } = await db.from('mk_contacts').select('id').eq('email', sender.email).maybeSingle();
  for (const box of boxes) {
    const { data: dup } = await db.from('mk_mail').select('id').eq('provider_id', id).eq('mailbox_id', box.id).maybeSingle();
    if (dup) continue;
    await db.from('mk_mail').insert({
      provider_id: id, mailbox_id: box.id, direction: 'in', from_email: sender.email, from_name: sender.name || null,
      to_email: arr(d.to).map((a) => addr(a).email).join(', '), cc: arr(d.cc).map((a) => addr(a).email).join(', ') || null, subject,
      snippet: String(full.text || '').replace(/\s+/g, ' ').trim().slice(0, 160),
      body_text: full.text || null, body_html: full.html || null,
      message_id: full.message_id || d.message_id || get('message-id') || null, in_reply_to: get('in-reply-to') || null,
      thread_key: threadKey(sender.email, subject),
      attachments: (d.attachments || full.attachments || []).map((a) => ({ id: a.id, filename: a.filename, content_type: a.content_type, size: a.size })),
      contact_id: c?.id || null,
    });
  }
  try {
    const ids = boxes.map((x) => x.id);
    const { data: mem } = await db.from('mk_mailbox_members').select('user_id').in('mailbox_id', ids);
    const { data: adm } = await db.from('profiles').select('id').eq('role', 'admin').eq('status', 'active');
    const users = [...new Set([...(mem || []).map((x) => x.user_id), ...(adm || []).map((x) => x.id)])];
    await notifyUsers(db, users, { title: sender.name || sender.email, body: subject || '(no subject)', url: '/portal', tag: 'mail-' + id });
  } catch {}
  if (c?.id) await db.rpc('mk_emit', { p_contact: c.id, p_type: 'replied', p_meta: { subject } });
}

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
    if (ev.type === 'email.received') { await storeInbound(db, ev.data || {}); return end(200, 'ok'); }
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
