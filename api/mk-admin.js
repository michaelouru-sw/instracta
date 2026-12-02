import crypto from 'node:crypto';
import { requireAdmin, requireUser, mailAccess, handler, HttpError, log, need } from './_lib.js';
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
  need(b, 'action');
  const { db, actor, role } = ['mail_send', 'mail_attachment'].includes(b.action) ? await requireUser(req) : await requireAdmin(req);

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

  // Send a message from a mailbox (new, reply, reply-all, forward) with cc/bcc, attachments. Needs agent/owner access to that mailbox.
  if (b.action === 'mail_send') {
    need(b, 'subject', 'from');
    const list = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,;\s]+/)).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
    const to = list(b.to), cc = list(b.cc), bcc = list(b.bcc);
    if (!to.length) throw new HttpError(400, 'Add at least one recipient');
    for (const a of [...to, ...cc, ...bcc]) if (!EMAIL_RE.test(a)) throw new HttpError(400, `"${a}" is not a valid email address`);
    if (to.length + cc.length + bcc.length > 50) throw new HttpError(400, 'Too many recipients');
    if (!emailReady()) throw new HttpError(400, 'Email sending is not set up yet. Add RESEND_API_KEY in Vercel.');
    const fromEmail = String(b.from).toLowerCase();
    const { data: mb } = await db.from('mk_mailboxes').select('id, address, name, active').eq('address', fromEmail).maybeSingle();
    if (!mb || !mb.active) throw new HttpError(400, 'That address is not an active mailbox');
    if (!['owner', 'agent'].includes(await mailAccess(db, actor, role, mb.id))) throw new HttpError(403, 'You can read this mailbox but not send from it');
    const { count: sentToday } = await db.from('mk_mail').select('id', { count: 'exact', head: true }).eq('mailbox_id', mb.id).eq('direction', 'out').gte('created_at', new Date(Date.now() - 864e5).toISOString());
    if ((sentToday || 0) >= 300) throw new HttpError(429, 'Daily sending limit for this mailbox reached (300)');
    const atts = Array.isArray(b.attachments) ? b.attachments.slice(0, 10) : [];
    if (atts.reduce((n, a) => n + (a.content || '').length * 0.75, 0) > 3.2e6) throw new HttpError(400, 'Attachments are over 3 MB in total');
    const html = String(b.html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
    const text = b.body || html.replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
    const wrapped = `<div style="font:15px/1.55 -apple-system,Segoe UI,Arial,sans-serif;color:#1d1d1f">${html || String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</div>`;
    const headers = {};
    if (b.in_reply_to) { headers['In-Reply-To'] = b.in_reply_to; headers['References'] = b.in_reply_to; }
    const name = (mb.name || 'Instracta').replace(/[<>",]/g, '');
    const [sent] = await resendBatch([{
      from: `${name} <${mb.address}>`, to, ...(cc.length ? { cc } : {}), ...(bcc.length ? { bcc } : {}), subject: b.subject, text, html: wrapped, reply_to: mb.address,
      ...(Object.keys(headers).length ? { headers } : {}),
      ...(atts.length ? { attachments: atts.map((a) => ({ filename: a.filename, content: a.content })) } : {}),
    }]);
    const { data: c } = await db.from('mk_contacts').select('id').eq('email', to[0]).maybeSingle();
    await db.from('mk_mail').insert({ provider_id: sent?.id || null, mailbox_id: mb.id, direction: 'out', from_email: mb.address, from_name: name, to_email: to.join(', '), cc: cc.join(', ') || null, bcc: bcc.join(', ') || null, subject: b.subject, snippet: String(text).replace(/\s+/g, ' ').slice(0, 160), body_text: text, body_html: wrapped, in_reply_to: b.in_reply_to || null, thread_key: b.thread_key || threadKey(to[0], b.subject), attachments: atts.map((a) => ({ filename: a.filename, content_type: a.content_type, size: Math.round((a.content || '').length * 0.75) })), contact_id: c?.id || null, is_read: true });
    if (b.draft_id) await db.from('mk_mail').delete().eq('id', b.draft_id).eq('direction', 'draft').eq('mailbox_id', mb.id);
    await log(db, actor, 'inbox.sent', 'mk_mail', '', { from: mb.address, to, subject: b.subject });
    return { ok: true };
  }

  // Add (or invite) a person to a mailbox. Existing staff/admin accounts keep their role; other account types are refused.
  if (b.action === 'mailbox_add_person') {
    need(b, 'email', 'mailbox_id');
    const email = String(b.email).trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email address');
    const access = ['owner', 'agent', 'viewer'].includes(b.access) ? b.access : 'agent';
    let { data: p } = await db.from('profiles').select('id, role').eq('email', email).maybeSingle();
    let invited = false;
    if (p && !['admin', 'staff'].includes(p.role)) throw new HttpError(400, `${email} already has a ${p.role} account, which cannot also be staff`);
    if (!p) {
      const site = (process.env.SITE_URL || 'https://instracta.vercel.app').replace(/\/$/, '');
      const inv = await db.auth.admin.inviteUserByEmail(email, { data: { full_name: b.full_name || '', invited: '1' }, redirectTo: `${site}/set-password` });
      if (inv.error) throw new HttpError(400, inv.error.message);
      await db.from('profiles').update({ role: 'staff', status: 'active', ...(b.full_name ? { full_name: b.full_name } : {}) }).eq('id', inv.data.user.id);
      p = { id: inv.data.user.id, role: 'staff' }; invited = true;
    }
    const { error } = await db.from('mk_mailbox_members').upsert({ mailbox_id: b.mailbox_id, user_id: p.id, access }, { onConflict: 'mailbox_id,user_id' });
    if (error) throw new HttpError(400, error.message);
    await log(db, actor, 'inbox.member_added', 'mk_mailboxes', b.mailbox_id, { email, access });
    return { ok: true, invited };
  }

  // Short-lived download link for a received attachment.
  if (b.action === 'mail_attachment') {
    need(b, 'id', 'att');
    const { data: m } = await db.from('mk_mail').select('provider_id, mailbox_id').eq('id', b.id).maybeSingle();
    if (!m?.provider_id) throw new HttpError(404, 'Message not found');
    if (!(await mailAccess(db, actor, role, m.mailbox_id))) throw new HttpError(403, 'No access to this mailbox');
    const r = await fetch(`https://api.resend.com/emails/receiving/${m.provider_id}/attachments/${b.att}`, { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } });
    const j = await r.json().catch(() => ({}));
    const url = j.download_url || j.url;
    if (!r.ok || !url) throw new HttpError(502, 'Could not fetch that attachment from Resend');
    return { url };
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
