import crypto from 'node:crypto';
import { requireAdmin, handler, HttpError, log, need } from './_lib.js';
import { threadKey } from './mk-hook.js';
import { buildEmail, getSettings, resendBatch, runTick, emailReady, EMAIL_RE } from './_mk.js';

const LIC = () => (process.env.LICENSE_API || 'https://instracta-licensing.vercel.app').replace(/\/$/, '');
const issueKey = async (body) => {
  const token = process.env.LICENSE_ADMIN_TOKEN;
  if (!token) throw new HttpError(500, 'Server is missing LICENSE_ADMIN_TOKEN');
  const r = await fetch(`${LIC()}/api/issue`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(502, j.error || 'Licence server refused the request');
  return j;
};

// POST /api/mk-admin { action, ... } : the admin-only operations that need the service key.
export default handler(async (req, b) => {
  const { db, actor } = await requireAdmin(req);
  need(b, 'action');

  // Sends one sample copy of the content to an address (not tracked, not counted).
  if (b.action === 'send_test') {
    need(b, 'to', 'content');
    if (!EMAIL_RE.test(b.to)) throw new HttpError(400, 'Enter a valid email address');
    const settings = await getSettings(db);
    const contact = { email: b.to, first_name: b.first_name || 'Alex', last_name: 'Sample', unsub_token: crypto.randomUUID() };
    const p = buildEmail({ content: b.content, subject: `[Test] ${b.subject || 'Preview'}`, from_name: b.from_name, from_email: b.from_email, reply_to: b.reply_to, contact, settings });
    await resendBatch([p]);
    return { ok: true };
  }

  // Reply to, or start, a conversation from the portal inbox. Sent from the configured address.
  if (b.action === 'mail_send') {
    need(b, 'to', 'subject', 'body');
    if (!EMAIL_RE.test(b.to)) throw new HttpError(400, 'Enter a valid email address');
    if (!emailReady()) throw new HttpError(400, 'Email sending is not set up yet. Add RESEND_API_KEY in Vercel.');
    const settings = await getSettings(db);
    const from = `${settings.from_name || 'Instracta'} <${settings.from_email}>`;
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = `<div style="font:15px/1.55 -apple-system,Segoe UI,Arial,sans-serif;color:#1d1d1f;white-space:pre-wrap">${esc(b.body)}</div>`;
    const headers = {};
    if (b.in_reply_to) { headers['In-Reply-To'] = b.in_reply_to; headers['References'] = b.in_reply_to; }
    const [sent] = await resendBatch([{ from, to: [b.to], subject: b.subject, text: b.body, html, reply_to: settings.from_email, ...(Object.keys(headers).length ? { headers } : {}) }]);
    const { data: c } = await db.from('mk_contacts').select('id').eq('email', b.to.toLowerCase()).maybeSingle();
    await db.from('mk_mail').insert({ provider_id: sent?.id || null, direction: 'out', from_email: settings.from_email, from_name: settings.from_name, to_email: b.to.toLowerCase(), subject: b.subject, body_text: b.body, body_html: html, in_reply_to: b.in_reply_to || null, thread_key: threadKey(b.to.toLowerCase(), b.subject), contact_id: c?.id || null, is_read: true });
    await log(db, actor, 'inbox.sent', 'mk_mail', '', { to: b.to, subject: b.subject });
    return { ok: true };
  }

  if (b.action === 'campaign_send') {
    need(b, 'id');
    const { data: c } = await db.from('mk_campaigns').select('*').eq('id', b.id).maybeSingle();
    if (!c) throw new HttpError(404, 'Campaign not found');
    if (!['draft', 'paused', 'scheduled'].includes(c.status)) throw new HttpError(400, `This campaign is already ${c.status}`);
    if (!c.subject.trim()) throw new HttpError(400, 'Add a subject line first');
    if (c.mode === 'blocks' ? !(c.blocks || []).length : !(c.html || '').trim()) throw new HttpError(400, 'Add some content first');
    if (!emailReady()) throw new HttpError(400, 'Email sending is not set up yet. Add RESEND_API_KEY in Vercel, then try again.');
    const when = b.when && b.when !== 'now' ? new Date(b.when) : new Date();
    if (Number.isNaN(+when)) throw new HttpError(400, 'Invalid date');
    await db.from('mk_campaigns').update({ status: 'scheduled', scheduled_at: when.toISOString() }).eq('id', c.id);
    await log(db, actor, 'marketing.campaign_scheduled', 'mk_campaigns', c.id, { when });
    if (when <= new Date()) await runTick(db);
    return { ok: true };
  }
  if (b.action === 'campaign_pause') {
    need(b, 'id');
    await db.from('mk_campaigns').update({ status: 'paused' }).eq('id', b.id).in('status', ['sending', 'scheduled']);
    await db.from('mk_messages').update({ status: 'held' }).eq('campaign_id', b.id).eq('status', 'queued');
    return { ok: true };
  }
  if (b.action === 'campaign_resume') {
    need(b, 'id');
    await db.from('mk_messages').update({ status: 'queued' }).eq('campaign_id', b.id).eq('status', 'held');
    await db.from('mk_campaigns').update({ status: 'sending' }).eq('id', b.id).eq('status', 'paused');
    await runTick(db);
    return { ok: true };
  }
  if (b.action === 'campaign_cancel') {
    need(b, 'id');
    await db.from('mk_campaigns').update({ status: 'cancelled' }).eq('id', b.id).in('status', ['sending', 'scheduled', 'paused']);
    await db.from('mk_messages').update({ status: 'skipped' }).eq('campaign_id', b.id).in('status', ['queued', 'held']);
    return { ok: true };
  }

  if (b.action === 'tick') return await runTick(db);

  // Bulk import. The admin must confirm they hold consent; rows go in via upsert, existing
  // unsubscribed / bounced / complained people are never re-subscribed.
  if (b.action === 'import_contacts') {
    if (!b.consent_confirmed) throw new HttpError(400, 'Confirm that these contacts have agreed to receive your emails');
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 5000) : [];
    if (!rows.length) throw new HttpError(400, 'No rows to import');
    const seen = new Set(); const good = []; let invalid = 0, dup = 0;
    for (const r of rows) {
      const email = String(r.email || '').trim().toLowerCase();
      if (!EMAIL_RE.test(email)) { invalid++; continue; }
      if (seen.has(email)) { dup++; continue; }
      seen.add(email);
      good.push({ email, first_name: r.first_name || null, last_name: r.last_name || null, phone: r.phone || null, company: r.company || null, country: r.country || null });
    }
    const emails = good.map((g) => g.email);
    const existing = new Map();
    for (let i = 0; i < emails.length; i += 500) {
      const { data } = await db.from('mk_contacts').select('id, email, status').in('email', emails.slice(i, i + 500));
      (data || []).forEach((c) => existing.set(c.email, c));
    }
    const fresh = good.filter((g) => !existing.has(g.email)).map((g) => ({ ...g, source: b.source || 'import', status: 'subscribed', consent_text: `Imported by admin: ${b.consent_note || 'consent confirmed'}` }));
    for (let i = 0; i < fresh.length; i += 500) {
      const { error } = await db.from('mk_contacts').insert(fresh.slice(i, i + 500));
      if (error) throw new HttpError(500, error.message);
    }
    const ids = [];
    for (let i = 0; i < emails.length; i += 500) {
      const { data } = await db.from('mk_contacts').select('id, status').in('email', emails.slice(i, i + 500));
      (data || []).forEach((c) => { if (c.status === 'subscribed' || c.status === 'pending') ids.push(c.id); });
    }
    if (b.list_id) for (let i = 0; i < ids.length; i += 500) await db.from('mk_list_members').upsert(ids.slice(i, i + 500).map((id) => ({ list_id: b.list_id, contact_id: id })), { ignoreDuplicates: true });
    if (b.tag_id) for (let i = 0; i < ids.length; i += 500) await db.from('mk_contact_tags').upsert(ids.slice(i, i + 500).map((id) => ({ tag_id: b.tag_id, contact_id: id })), { ignoreDuplicates: true });
    await log(db, actor, 'marketing.import', 'mk_contacts', '', { added: fresh.length, existing: existing.size, invalid, dup });
    return { ok: true, added: fresh.length, existing: existing.size, invalid, duplicates: dup };
  }

  if (b.action === 'delete_contact') {
    need(b, 'id');
    const { data: c } = await db.from('mk_contacts').select('email').eq('id', b.id).maybeSingle();
    await db.from('mk_orders').update({ notes: 'contact erased' }).eq('contact_id', b.id);
    const { error } = await db.from('mk_contacts').delete().eq('id', b.id);
    if (error) throw new HttpError(400, 'This contact has orders, so it can only be unsubscribed, not erased');
    await log(db, actor, 'marketing.contact_erased', 'mk_contacts', b.id, { email: c?.email });
    return { ok: true };
  }

  // Unique single-use codes for a coupon (optionally one per selected contact).
  if (b.action === 'gen_codes') {
    need(b, 'coupon_id');
    const n = Math.min(Math.max(Number(b.count) || 1, 1), 1000);
    const prefix = String(b.prefix || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const gen = () => prefix + (prefix ? '-' : '') + Array.from(crypto.randomBytes(8), (x) => A[x % A.length]).join('');
    const rows = Array.from({ length: n }, () => ({ code: gen(), coupon_id: b.coupon_id }));
    const { error } = await db.from('mk_coupon_codes').insert(rows);
    if (error) throw new HttpError(500, error.message);
    return { ok: true, codes: rows.map((r) => r.code) };
  }

  if (b.action === 'order') {
    need(b, 'id', 'op');
    const { data: o } = await db.from('mk_orders').select('*, offer:mk_offers(*)').eq('id', b.id).maybeSingle();
    if (!o) throw new HttpError(404, 'Order not found');
    if (b.op === 'paid') {
      if (!['reserved'].includes(o.status)) throw new HttpError(400, `Order is ${o.status}`);
      await db.from('mk_orders').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', o.id);
      await db.rpc('mk_emit', { p_contact: o.contact_id, p_type: 'order_paid', p_meta: { offer_id: o.offer_id, order_id: o.id } });
    } else if (b.op === 'cancel' || b.op === 'refund') {
      if (['fulfilled'].includes(o.status) && b.op === 'cancel') throw new HttpError(400, 'Fulfilled orders can only be refunded');
      await db.from('mk_orders').update({ status: b.op === 'cancel' ? 'cancelled' : 'refunded' }).eq('id', o.id);
    } else if (b.op === 'fulfil') {
      if (!['paid', 'reserved'].includes(o.status)) throw new HttpError(400, `Order is ${o.status}`);
      if (o.status === 'reserved' && !b.allow_unpaid) throw new HttpError(400, 'This order is not marked paid yet');
      const plan = o.offer.plan_id;
      if (!plan) throw new HttpError(400, 'This offer has no plan attached, so there is no licence to issue');
      const { data: pl } = await db.from('plans').select('seats').eq('id', plan).maybeSingle();
      const keys = [];
      for (let i = 0; i < o.qty; i++) {
        const lic = await issueKey({ email: o.email, plan, seats: o.offer.seats || pl?.seats || 1, days: o.offer.licence_days || 365, send: true });
        keys.push(lic.key);
      }
      await db.from('mk_orders').update({ status: 'fulfilled', fulfilled_at: new Date().toISOString(), licence_key: keys.join('\n'), paid_at: o.paid_at || new Date().toISOString() }).eq('id', o.id);
    } else throw new HttpError(400, 'Unknown operation');
    await log(db, actor, `marketing.order_${b.op}`, 'mk_orders', o.id, { number: o.number });
    return { ok: true };
  }

  throw new HttpError(400, 'Unknown action');
});
