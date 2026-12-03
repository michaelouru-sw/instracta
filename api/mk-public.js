import crypto from 'node:crypto';
import { admin, HttpError, need } from './_lib.js';
import { sendOne, SITE, ipOf, hashIp, EMAIL_RE } from './_mk.js';
import { esc } from '../src/lib/mkEmail.js';
import { threadKey } from './mk-hook.js';
import { themeLink } from './theme-dl.js';

// Public endpoints for the website: subscribe forms, funnel pages, coupon check, pre-orders.
// No login. Every input is validated, rate-limited per IP, and written through the service key.
const clean = (s, n = 200) => String(s ?? '').trim().slice(0, n);
const cleanAttrib = (a) => { if (!a || typeof a !== 'object') return null; const o = {}; for (const k of ['source','medium','campaign','content','term','referrer','landing','at']) if (a[k]) o[k] = clean(a[k], 120); return Object.keys(o).length ? o : null; };
const norm = (e) => clean(e, 254).toLowerCase();
const variantFor = (visitor, split) => (split > 0 && parseInt(crypto.createHash('md5').update(visitor).digest('hex').slice(0, 6), 16) % 100 < split ? 'b' : 'a');

async function limit(db, req, key, max, secs) {
  const { data } = await db.rpc('mk_hit', { p_key: `${key}:${hashIp(ipOf(req))}`, p_max: max, p_seconds: secs });
  if (data === false) throw new HttpError(429, 'Too many requests. Please wait a minute and try again.');
}

async function upsertSubscriber(db, req, { email, first_name, last_name, source, double, list_id, tag_id, consent_text, fields, form_id }) {
  const { data: ex } = await db.from('mk_contacts').select('id, status, unsub_token, first_name, fields').eq('email', email).maybeSingle();
  let c = ex;
  if (!c) {
    const { data, error } = await db.from('mk_contacts').insert({
      email, first_name: first_name || null, last_name: last_name || null, source,
      status: double ? 'pending' : 'subscribed', consent_ip: ipOf(req), consent_text, fields: { ...(fields || {}), ...(req._attrib ? { attribution: req._attrib } : {}) },
    }).select('id, status, unsub_token').single();
    if (error) throw new HttpError(500, 'Could not save your details');
    c = data;
  } else {
    const patch = {};
    if (first_name && !c.first_name) patch.first_name = first_name;
    if (last_name) patch.last_name = last_name;
    const keep = c.fields || {};
    if ((fields && Object.keys(fields).length) || (req._attrib && !keep.attribution)) patch.fields = { ...keep, ...(fields || {}), ...(!keep.attribution && req._attrib ? { attribution: req._attrib } : {}) };
    if (Object.keys(patch).length) await db.from('mk_contacts').update(patch).eq('id', c.id);
  }
  if (list_id) await db.from('mk_list_members').upsert({ contact_id: c.id, list_id }, { ignoreDuplicates: true });
  if (tag_id) await db.from('mk_contact_tags').upsert({ contact_id: c.id, tag_id }, { ignoreDuplicates: true });
  await db.rpc('mk_emit', { p_contact: c.id, p_type: 'form_submitted', p_meta: { form_id: form_id || null, source, ...(req._attrib ? { attribution: req._attrib } : {}) } });
  // Needs confirmation (new, or still pending): send the double opt-in email. Unsubscribed people stay unsubscribed.
  const needsConfirm = double && (c.status === 'pending');
  if (needsConfirm) {
    const url = `${SITE()}/api/mk-track?t=confirm&c=${c.unsub_token}`;
    try {
      await sendOne(db, { to: email, subject: 'Please confirm your subscription', contact: { email, unsub_token: c.unsub_token },
        content: { mode: 'blocks', blocks: [
          { type: 'heading', text: 'Confirm your email', size: 'm' },
          { type: 'text', text: 'Thanks for signing up. Click the button to confirm and start receiving updates from Instracta.' },
          { type: 'button', label: 'Confirm my email', url },
          { type: 'text', text: 'If you did not sign up, you can ignore this message.' }] } });
    } catch (e) { /* email not configured yet: contact stays pending */ }
  } else if (!double && c.status === 'pending') {
    await db.from('mk_contacts').update({ status: 'subscribed' }).eq('id', c.id);
  }
  return { contact: c, needsConfirm };
}

const publicOffer = (o) => ({ id: o.id, name: o.name, slug: o.slug, headline: o.headline, description: o.description, currency: o.currency, price_cents: o.price_cents, deposit_cents: o.deposit_cents, release_at: o.release_at, kind: o.kind });

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  const out = (c, o) => { res.statusCode = c; res.end(JSON.stringify(o)); };
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'POST only');
    const b = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}');
    const db = admin();
    need(b, 'action');
    req._attrib = cleanAttrib(b.attrib);

    // ---------- forms
    if (b.action === 'form_get') {
      const { data: f } = await db.from('mk_forms').select('name, slug, headline, description, button_label, fields, consent_text, status').eq('slug', clean(b.slug, 60)).maybeSingle();
      if (!f || f.status !== 'active') throw new HttpError(404, 'Form not found');
      return out(200, { form: f });
    }
    if (b.action === 'subscribe') {
      await limit(db, req, 'sub', 8, 600);
      if (b.hp) return out(200, { ok: true, message: 'Thanks.' }); // honeypot: pretend success to bots
      const email = norm(b.email);
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
      const { data: f } = await db.from('mk_forms').select('*').eq('slug', clean(b.form, 60)).maybeSingle();
      if (!f || f.status !== 'active') throw new HttpError(404, 'Form not found');
      if (!b.consent) throw new HttpError(400, 'Please tick the box to agree to receive emails');
      const allowed = (f.fields || []).map((x) => x.key);
      const fields = {};
      for (const k of allowed) if (!['first_name', 'last_name', 'phone', 'company', 'country'].includes(k) && b.fields?.[k]) fields[k] = clean(b.fields[k]);
      for (const x of f.fields || []) if (x.required && !clean(b.fields?.[x.key])) throw new HttpError(400, `${x.label} is required`);
      const { needsConfirm } = await upsertSubscriber(db, req, {
        email, first_name: clean(b.fields?.first_name, 80), last_name: clean(b.fields?.last_name, 80), source: `form:${f.slug}`,
        double: f.double_opt_in, list_id: f.list_id, tag_id: f.tag_id, consent_text: f.consent_text, fields, form_id: f.id,
      });
      return out(200, { ok: true, message: needsConfirm || f.double_opt_in ? f.success_message : 'Thanks. You are subscribed.', redirect: f.redirect_url || null });
    }

    // ---------- website contact form -> hello@ inbox
    if (b.action === 'contact') {
      await limit(db, req, 'contact', 5, 600);
      if (b.hp) return out(200, { ok: true });
      const email = norm(b.email);
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
      const name = clean(b.name, 100), org = clean(b.org, 120), topic = clean(b.topic, 80), message = clean(b.message, 5000);
      if (!name || !message) throw new HttpError(400, 'Please add your name and a message');
      const { data: box } = await db.from('mk_mailboxes').select('id, address').eq('address', 'hello@instracta.com').eq('active', true).maybeSingle();
      if (!box) throw new HttpError(500, 'Inbox unavailable');
      const subject = `Website enquiry: ${topic || 'General'} (${name})`;
      const text = `${message}\n\n--\nName: ${name}\nEmail: ${email}\nOrganisation: ${org || '-'}\nInterested in: ${topic || '-'}\nSent from the instracta.com contact form`;
      const { data: c } = await db.from('mk_contacts').select('id').eq('email', email).maybeSingle();
      const { error } = await db.from('mk_mail').insert({
        provider_id: `web-${crypto.randomUUID()}`, mailbox_id: box.id, direction: 'in', from_email: email, from_name: name,
        to_email: box.address, subject, snippet: message.replace(/\s+/g, ' ').slice(0, 160), body_text: text,
        thread_key: threadKey(email, subject), attachments: [], contact_id: c?.id || null,
      });
      if (error) throw new HttpError(500, 'Could not send your message');
      return out(200, { ok: true });
    }

    // ---------- free theme download in exchange for an email (emails a signed, expiring link)
    if (b.action === 'theme') {
      await limit(db, req, 'theme', 5, 600);
      if (b.hp) return out(200, { ok: true });
      const email = norm(b.email);
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
      const name = clean(b.name, 100);
      if (!name) throw new HttpError(400, 'Please add your name');
      if (!b.consent) throw new HttpError(400, 'Please tick the box to agree to receive emails');
      const org = clean(b.org, 120), use = clean(b.use, 80);
      await db.from('mk_tags').upsert({ name: 'Moodle theme' }, { onConflict: 'name', ignoreDuplicates: true });
      const { data: tag } = await db.from('mk_tags').select('id').eq('name', 'Moodle theme').maybeSingle();
      const { contact } = await upsertSubscriber(db, req, {
        email, first_name: name.split(' ')[0], last_name: name.split(' ').slice(1).join(' '), source: 'theme', double: false,
        tag_id: tag?.id, consent_text: 'I agree to receive emails from Instracta about the theme and related tools.',
        fields: { ...(org ? { company: org } : {}), ...(use ? { use } : {}) }, form_id: null,
      });
      const link = themeLink(SITE());
      try {
        await sendOne(db, { to: email, subject: 'Your Instracta theme for Moodle', contact: { email, unsub_token: contact.unsub_token },
          content: { mode: 'blocks', blocks: [
            { type: 'heading', text: 'Your theme is ready', size: 'm' },
            { type: 'text', text: `Hi ${esc(name.split(' ')[0])}, thanks for downloading Instracta Theme for Moodle 5. The link below works for 7 days.` },
            { type: 'button', label: 'Download the theme', url: link },
            { type: 'text', text: 'To install: in Moodle go to Site administration, Plugins, Install plugins, upload the zip, then choose Instracta under Appearance, Themes. Reply to this email if you get stuck.' }] } });
      } catch (e) { throw new HttpError(500, 'We could not send the email. Please try again or write to hello@instracta.com'); }
      return out(200, { ok: true });
    }

    // ---------- coupons
    if (b.action === 'coupon_check') {
      await limit(db, req, 'cp', 30, 600);
      const { data, error } = await db.rpc('mk_coupon_check', { p_code: clean(b.code, 40), p_email: b.email ? norm(b.email) : null, p_plan: b.plan_id || null, p_offer: b.offer_id || null, p_amount: Math.max(0, Math.floor(Number(b.amount) || 0)) });
      if (error) throw new HttpError(500, 'Could not check the code');
      return out(200, data);
    }

    // ---------- offers / pre-orders
    if (b.action === 'offer_get') {
      const { data: o } = await db.from('mk_offers').select('*').eq('slug', clean(b.slug, 60)).maybeSingle();
      if (!o || o.status === 'draft') throw new HttpError(404, 'Offer not found');
      const { data: state } = await db.rpc('mk_offer_state', { p_offer: o.id });
      return out(200, { offer: publicOffer(o), state });
    }
    if (b.action === 'order') {
      await limit(db, req, 'ord', 6, 600);
      const email = norm(b.email);
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
      if (!clean(b.name, 120)) throw new HttpError(400, 'Please enter your name');
      let offerId = b.offer_id;
      if (!offerId && b.slug) offerId = (await db.from('mk_offers').select('id').eq('slug', clean(b.slug, 60)).maybeSingle()).data?.id;
      if (!offerId) throw new HttpError(404, 'Offer not found');
      const { data, error } = await db.rpc('mk_place_order', { p_offer: offerId, p_email: email, p_name: clean(b.name, 120), p_qty: Math.floor(Number(b.qty) || 1), p_code: clean(b.code, 40) || null, p_marketing: !!b.marketing, p_ip: ipOf(req), p_funnel: b.funnel_id || null });
      if (error) throw new HttpError(500, 'Could not place the order');
      if (!data.ok) throw new HttpError(400, data.error || 'Could not place the order');
      if (b.funnel_id && b.step_id && b.visitor) await db.from('mk_visits').insert({ funnel_id: b.funnel_id, step_id: b.step_id, visitor: clean(b.visitor, 64), event: 'purchase', variant: b.variant === 'b' ? 'b' : 'a' });
      const { data: c } = await db.from('mk_contacts').select('email, unsub_token').eq('email', email).maybeSingle();
      try {
        await sendOne(db, { to: email, subject: `Your reservation ${data.number}`, contact: c, content: { mode: 'blocks', blocks: [
          { type: 'heading', text: 'You are on the list', size: 'm' },
          { type: 'text', text: `Hi ${clean(b.name, 120).split(' ')[0]},\n\nWe have reserved your spot for ${data.name} (order ${data.number}).\n\nTotal: ${(data.total_cents / 100).toFixed(2)} ${data.currency}${data.deposit_cents ? `\nDeposit due now: ${(data.deposit_cents / 100).toFixed(2)} ${data.currency}` : ''}` },
          ...(data.payment_url ? [{ type: 'button', label: 'Complete payment', url: data.payment_url }] : []),
          { type: 'text', text: 'We will email you the moment it is ready.' }] } });
      } catch (e) { /* email not configured yet */ }
      return out(200, data);
    }

    // ---------- funnels
    if (b.action === 'funnel_get') {
      const visitor = clean(b.visitor, 64) || crypto.randomUUID();
      const { data: f } = await db.from('mk_funnels').select('*').eq('slug', clean(b.slug, 60)).maybeSingle();
      if (!f || f.status === 'draft' && !b.preview) throw new HttpError(404, 'Page not found');
      if (f.status === 'paused' && !b.preview) throw new HttpError(404, 'This page is not available right now');
      const { data: steps } = await db.from('mk_funnel_steps').select('id, position, kind, slug, title, content, content_b, split, offer_id, coupon_code, on_accept, on_decline').eq('funnel_id', f.id).order('position');
      if (!steps?.length) throw new HttpError(404, 'Page not found');
      const step = b.step ? steps.find((s) => s.slug === b.step) : steps[0];
      if (!step) throw new HttpError(404, 'Page not found');
      const variant = step.content_b ? variantFor(visitor + step.id, step.split) : 'a';
      let offer = null, state = null;
      if (step.offer_id) {
        const { data: o } = await db.from('mk_offers').select('*').eq('id', step.offer_id).maybeSingle();
        if (o) { offer = publicOffer(o); state = (await db.rpc('mk_offer_state', { p_offer: o.id })).data; }
      }
      if (!b.preview) await db.from('mk_visits').insert({ funnel_id: f.id, step_id: step.id, visitor, event: 'view', variant, utm: b.utm || null });
      const { content_b, split, on_accept, on_decline, ...pub } = step;
      return out(200, { funnel: { id: f.id, name: f.name, slug: f.slug, goal: f.goal }, step: { ...pub, content: variant === 'b' ? content_b : step.content }, variant, visitor, offer, state, total: steps.length });
    }
    if (b.action === 'funnel_event') {
      await limit(db, req, 'fe', 60, 600);
      need(b, 'funnel_id', 'step_id', 'visitor', 'event');
      const event = ['submit', 'accept', 'decline'].includes(b.event) ? b.event : null;
      if (!event) throw new HttpError(400, 'Unknown event');
      const { data: f } = await db.from('mk_funnels').select('*').eq('id', b.funnel_id).maybeSingle();
      const { data: steps } = await db.from('mk_funnel_steps').select('id, position, slug, kind, on_accept, on_decline').eq('funnel_id', b.funnel_id).order('position');
      const idx = (steps || []).findIndex((s) => s.id === b.step_id);
      if (!f || f.status !== 'live' || idx < 0) throw new HttpError(404, 'Page not found');
      const step = steps[idx];
      let contactId = null;
      if (event === 'submit' && step.kind === 'optin') {
        if (b.hp) return out(200, { ok: true });
        const email = norm(b.email);
        if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
        if (!b.consent) throw new HttpError(400, 'Please tick the box to agree to receive emails');
        await limit(db, req, 'fsub', 8, 600);
        const r = await upsertSubscriber(db, req, { email, first_name: clean(b.name, 80).split(' ')[0], last_name: clean(b.name, 80).split(' ').slice(1).join(' '), source: `funnel:${f.slug}`, double: true, list_id: f.list_id, tag_id: f.tag_id, consent_text: 'Opted in on funnel page', form_id: null });
        contactId = r.contact.id;
      }
      await db.from('mk_visits').insert({ funnel_id: f.id, step_id: step.id, visitor: clean(b.visitor, 64), contact_id: contactId, event, variant: b.variant === 'b' ? 'b' : 'a' });
      const target = event === 'decline' ? (step.on_decline || null) : (step.on_accept || null);
      const next = target ? steps.find((s) => s.id === target) : steps[idx + 1];
      return out(200, { ok: true, next: next?.slug || null });
    }

    throw new HttpError(400, 'Unknown action');
  } catch (e) { out(e.code || 500, { error: e.code ? e.message : 'Server error' }); }
}
