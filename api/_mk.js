import crypto from 'node:crypto';
import { admin, HttpError } from './_lib.js';
import { renderEmail, merge } from '../src/lib/mkEmail.js';

export const SITE = () => (process.env.SITE_URL || 'https://instracta.vercel.app').replace(/\/$/, '');
const secret = () => crypto.createHash('sha256').update('mk:' + (process.env.MARKETING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'dev')).digest();
export const sign = (...parts) => crypto.createHmac('sha256', secret()).update(parts.join('|')).digest('base64url').slice(0, 22);
export const b64 = (s) => Buffer.from(s).toString('base64url');
export const unb64 = (s) => Buffer.from(s, 'base64url').toString();
export const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
export const hashIp = (ip) => crypto.createHash('sha256').update(ip + ':mk').digest('hex').slice(0, 16);
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

export const unsubUrl = (token) => `${SITE()}/api/mk-track?t=u&c=${token}`;
export const trackClick = (msg, url) => `${SITE()}/api/mk-track?t=c&m=${msg}&u=${b64(url)}&s=${sign('c', msg, url)}`;
const pixel = (msg) => `<img src="${SITE()}/api/mk-track?t=o&m=${msg}" width="1" height="1" alt="" style="display:block;border:0">`;

export async function getSettings(db) {
  const { data } = await db.from('mk_settings').select('*').eq('id', 1).maybeSingle();
  return data || { from_name: 'Instracta', from_email: 'hello@instracta.com', address: '', daily_limit: 5000, brand: {} };
}

// ---- sending through Resend (https://resend.com/docs/api-reference/emails/send-batch-emails)
export const emailReady = () => !!process.env.RESEND_API_KEY;
export async function resendBatch(payloads) {
  if (!emailReady()) throw new HttpError(500, 'Email is not configured: add RESEND_API_KEY in Vercel');
  const r = await fetch(payloads.length === 1 ? 'https://api.resend.com/emails' : 'https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payloads.length === 1 ? payloads[0] : payloads),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || j.error || `Resend ${r.status}`);
  return payloads.length === 1 ? [{ id: j.id }] : (j.data || []);
}

export const vars = (c, token) => ({
  first_name: c.first_name || '', last_name: c.last_name || '', email: c.email, company: c.company || '', country: c.country || '',
  unsubscribe_url: unsubUrl(token || c.unsub_token), ...(c.fields || {}),
});

// Builds the Resend payload for one message row.
export function buildEmail({ content, subject, from_name, from_email, reply_to, contact, msgId, settings, utm, campaignName }) {
  const v = vars(contact);
  const rewrite = msgId ? (u) => {
    let url = u;
    if (utm && !/[?&]utm_source=/.test(url)) url += (url.includes('?') ? '&' : '?') + `utm_source=instracta&utm_medium=email&utm_campaign=${encodeURIComponent(String(campaignName || 'email').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40))}`;
    return trackClick(msgId, url);
  } : undefined;
  const { html, text } = renderEmail(content, v, { brand: settings.brand, address: settings.address, rewrite, pixel: msgId ? pixel(msgId) : '' });
  const unsub = unsubUrl(contact.unsub_token);
  return {
    from: `${from_name || settings.from_name} <${from_email || settings.from_email}>`,
    to: [contact.email],
    subject: merge(subject, v, { raw: true }),
    html, text,
    ...(reply_to || settings.reply_to ? { reply_to: reply_to || settings.reply_to } : {}),
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    ...(msgId ? { tags: [{ name: 'mk_message', value: msgId }] } : {}),
  };
}

// Transactional / one-off email (confirmations). Not counted in campaign stats.
export async function sendOne(db, { to, subject, content, contact }) {
  const settings = await getSettings(db);
  const c = contact || { email: to, unsub_token: crypto.randomUUID() };
  const p = buildEmail({ content, subject, contact: c, settings });
  await resendBatch([p]);
}

const dur = (s) => ((Number(s.days) || 0) * 86400 + (Number(s.hours) || 0) * 3600 + (Number(s.minutes) || 0) * 60) * 1000;

// ---- automation engine ----------------------------------------------------
async function advance(db, run, auto, contact) {
  const steps = auto.steps || [];
  let idx = run.step_idx;
  const done = (status, extra = {}) => db.from('mk_runs').update({ status, step_idx: idx, finished_at: new Date().toISOString(), ...extra }).eq('id', run.id);
  // Funnel sign-ups are 'pending' until they confirm their email: wait up to 7 days instead of dropping them.
  if (contact?.status === 'pending' && Date.now() - new Date(run.started_at).getTime() < 7 * 86400000) {
    return db.from('mk_runs').update({ next_run_at: new Date(Date.now() + 3600000).toISOString() }).eq('id', run.id);
  }
  if (!contact || contact.status !== 'subscribed') return done('exited');
  for (let guard = 0; guard < 25; guard++) {
    const s = steps[idx];
    if (!s || s.type === 'end') return done('completed');
    if (s.type === 'wait') {
      idx++;
      return db.from('mk_runs').update({ step_idx: idx, next_run_at: new Date(Date.now() + Math.max(dur(s), 60000)).toISOString() }).eq('id', run.id);
    }
    if (s.type === 'email') {
      await db.from('mk_messages').insert({ contact_id: contact.id, automation_id: auto.id, step_id: s.id, run_id: run.id, status: 'queued' });
      idx++;
    } else if (s.type === 'tag' && s.tag_id) { await db.from('mk_contact_tags').upsert({ contact_id: contact.id, tag_id: s.tag_id }, { ignoreDuplicates: true }); idx++; }
    else if (s.type === 'untag' && s.tag_id) { await db.from('mk_contact_tags').delete().eq('contact_id', contact.id).eq('tag_id', s.tag_id); idx++; }
    else if (s.type === 'list_add' && s.list_id) { await db.from('mk_list_members').upsert({ contact_id: contact.id, list_id: s.list_id }, { ignoreDuplicates: true }); idx++; }
    else if (s.type === 'list_remove' && s.list_id) { await db.from('mk_list_members').delete().eq('contact_id', contact.id).eq('list_id', s.list_id); idx++; }
    else if (s.type === 'condition') {
      let yes = false;
      if (s.kind === 'has_tag') yes = !!(await db.from('mk_contact_tags').select('tag_id').eq('contact_id', contact.id).eq('tag_id', s.tag_id).maybeSingle()).data;
      else if (s.kind === 'in_list') yes = !!(await db.from('mk_list_members').select('list_id').eq('contact_id', contact.id).eq('list_id', s.list_id).maybeSingle()).data;
      else if (s.kind === 'has_order') yes = !!(await db.from('mk_orders').select('id').eq('contact_id', contact.id).in('status', ['paid', 'fulfilled']).limit(1)).data?.length;
      else if (s.kind === 'opened_last' || s.kind === 'clicked_last') {
        const { data: m } = await db.from('mk_messages').select('opened_at, clicks').eq('run_id', run.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
        yes = s.kind === 'opened_last' ? !!m?.opened_at : (m?.clicks || 0) > 0;
      }
      const to = yes ? s.yes : s.no;
      idx = Number.isInteger(to) && to >= 0 ? to : (to === -1 ? steps.length : idx + 1);
    } else idx++;
  }
  return done('failed', { last_error: 'Too many steps without a wait' });
}

export async function processRuns(db, limit = 200) {
  const { data: runs } = await db.from('mk_runs').select('*').eq('status', 'running').lte('next_run_at', new Date().toISOString()).order('next_run_at').limit(limit);
  if (!runs?.length) return 0;
  const autoIds = [...new Set(runs.map((r) => r.automation_id))];
  const contactIds = [...new Set(runs.map((r) => r.contact_id))];
  const [{ data: autos }, { data: contacts }] = await Promise.all([
    db.from('mk_automations').select('*').in('id', autoIds),
    db.from('mk_contacts').select('id,email,status').in('id', contactIds),
  ]);
  const A = Object.fromEntries((autos || []).map((a) => [a.id, a]));
  const C = Object.fromEntries((contacts || []).map((c) => [c.id, c]));
  let n = 0;
  for (const r of runs) {
    const a = A[r.automation_id];
    if (!a || a.status !== 'active') continue; // paused flows keep their place
    try { await advance(db, r, a, C[r.contact_id]); n++; }
    catch (e) { await db.from('mk_runs').update({ status: 'failed', last_error: String(e.message).slice(0, 300) }).eq('id', r.id); }
  }
  return n;
}

// ---- A/B winner, scheduling, sending -------------------------------------
async function releaseAbWinners(db) {
  const { data: cs } = await db.from('mk_campaigns').select('id, ab').eq('status', 'sending').is('ab_winner', null);
  for (const c of cs || []) {
    if (!c.ab?.enabled) continue;
    const { count: held } = await db.from('mk_messages').select('id', { count: 'exact', head: true }).eq('campaign_id', c.id).eq('status', 'held');
    if (!held) continue;
    const { count: testPending } = await db.from('mk_messages').select('id', { count: 'exact', head: true }).eq('campaign_id', c.id).in('status', ['queued', 'sending']);
    if (testPending) continue;
    const { data: last } = await db.from('mk_messages').select('sent_at').eq('campaign_id', c.id).eq('status', 'sent').order('sent_at', { ascending: false }).limit(1).maybeSingle();
    if (!last || Date.now() < new Date(last.sent_at).getTime() + (Number(c.ab.wait_hours) || 4) * 3600000) continue;
    const { data: st } = await db.from('mk_campaign_stats').select('*').eq('campaign_id', c.id).maybeSingle();
    const m = c.ab.metric === 'clicks' ? 'clicked' : 'opened';
    const ra = st.sent_a ? st[`${m}_a`] / st.sent_a : 0, rb = st.sent_b ? st[`${m}_b`] / st.sent_b : 0;
    const win = rb > ra ? 'b' : 'a';
    await db.from('mk_campaigns').update({ ab_winner: win }).eq('id', c.id);
    await db.from('mk_messages').update({ variant: win, status: 'queued' }).eq('campaign_id', c.id).eq('status', 'held');
  }
}

async function sendQueue(db, budgetMs = 40000) {
  if (!emailReady()) return { sent: 0, failed: 0, note: 'RESEND_API_KEY not set' };
  const settings = await getSettings(db);
  const startOfDay = new Date(); startOfDay.setUTCHours(0, 0, 0, 0);
  const { count: today } = await db.from('mk_messages').select('id', { count: 'exact', head: true }).eq('status', 'sent').gte('sent_at', startOfDay.toISOString());
  let quota = Math.max(0, (settings.daily_limit || 5000) - (today || 0));
  const t0 = Date.now();
  let sent = 0, failed = 0;
  while (quota > 0 && Date.now() - t0 < budgetMs) {
    const take = Math.min(100, quota);
    // claim a batch: queued -> sending (skip-locked style via status flip)
    const { data: batch } = await db.from('mk_messages').select('*').eq('status', 'queued').order('created_at').limit(take);
    if (!batch?.length) break;
    const ids = batch.map((m) => m.id);
    const { data: claimed } = await db.from('mk_messages').update({ status: 'sending' }).in('id', ids).eq('status', 'queued').select('id');
    const mine = new Set((claimed || []).map((x) => x.id));
    const rows = batch.filter((m) => mine.has(m.id));
    if (!rows.length) continue;
    const [{ data: contacts }, { data: camps }, { data: autos }] = await Promise.all([
      db.from('mk_contacts').select('*').in('id', [...new Set(rows.map((m) => m.contact_id))]),
      db.from('mk_campaigns').select('*').in('id', [...new Set(rows.map((m) => m.campaign_id).filter(Boolean))]),
      db.from('mk_automations').select('id,steps,name').in('id', [...new Set(rows.map((m) => m.automation_id).filter(Boolean))]),
    ]);
    const C = Object.fromEntries((contacts || []).map((c) => [c.id, c]));
    const K = Object.fromEntries((camps || []).map((c) => [c.id, c]));
    const AU = Object.fromEntries((autos || []).map((a) => [a.id, a]));
    const payloads = [], used = [];
    for (const m of rows) {
      const c = C[m.contact_id];
      if (!c || c.status !== 'subscribed') { await db.from('mk_messages').update({ status: 'skipped' }).eq('id', m.id); continue; }
      let content, subject, extra = {}, name;
      if (m.campaign_id) {
        const k = K[m.campaign_id]; if (!k) { await db.from('mk_messages').update({ status: 'failed', error: 'campaign missing' }).eq('id', m.id); continue; }
        content = k; subject = m.variant === 'b' && k.subject_b ? k.subject_b : k.subject; name = k.name;
        extra = { from_name: k.from_name, from_email: k.from_email, reply_to: k.reply_to, utm: k.utm };
      } else {
        const step = (AU[m.automation_id]?.steps || []).find((s) => s.id === m.step_id);
        if (!step) { await db.from('mk_messages').update({ status: 'failed', error: 'step missing' }).eq('id', m.id); continue; }
        content = step; subject = step.subject || ''; name = AU[m.automation_id].name;
        extra = { from_name: step.from_name, from_email: step.from_email, reply_to: step.reply_to, utm: true };
      }
      payloads.push(buildEmail({ content, subject, contact: c, msgId: m.id, settings, campaignName: name, ...extra }));
      used.push(m);
    }
    if (!payloads.length) continue;
    try {
      const res = await resendBatch(payloads);
      const now = new Date().toISOString();
      await Promise.all(used.map((m, i) => db.from('mk_messages').update({ status: 'sent', sent_at: now, provider_id: res[i]?.id || null }).eq('id', m.id)));
      sent += used.length; quota -= used.length;
    } catch (e) {
      const transient = /429|5\d\d|rate|timeout/i.test(e.message);
      await db.from('mk_messages').update(transient ? { status: 'queued' } : { status: 'failed', error: String(e.message).slice(0, 300) }).in('id', used.map((m) => m.id));
      failed += transient ? 0 : used.length;
      if (transient) break;
    }
  }
  return { sent, failed };
}

async function finishCampaigns(db) {
  const { data: cs } = await db.from('mk_campaigns').select('id').eq('status', 'sending');
  for (const c of cs || []) {
    const { count } = await db.from('mk_messages').select('id', { count: 'exact', head: true }).eq('campaign_id', c.id).in('status', ['queued', 'held', 'sending']);
    if (!count) await db.from('mk_campaigns').update({ status: 'sent', finished_at: new Date().toISOString() }).eq('id', c.id);
  }
}

// One pass of everything time-based. Safe to call every minute from any scheduler.
export async function runTick(db = admin()) {
  const out = { enqueued: 0, runs: 0 };
  const { data: due } = await db.from('mk_campaigns').select('id').eq('status', 'scheduled').lte('scheduled_at', new Date().toISOString());
  for (const c of due || []) { const { error } = await db.rpc('mk_enqueue_campaign', { p_campaign: c.id }); if (!error) out.enqueued++; }
  await releaseAbWinners(db);
  out.runs = await processRuns(db);
  Object.assign(out, await sendQueue(db));
  await finishCampaigns(db);
  return out;
}
