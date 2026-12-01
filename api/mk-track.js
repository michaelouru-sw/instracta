import { admin } from './_lib.js';
import { sign, unb64, SITE, ipOf } from './_mk.js';
import { esc } from '../src/lib/mkEmail.js';

// Open pixel, click redirect, one-click unsubscribe and double opt-in confirmation.
// Public by design: every link carries a signed or secret token, nothing else is exposed.
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const UUID = /^[0-9a-f-]{36}$/i;

const page = (title, body) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<body style="margin:0;background:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1d1d1f"><div style="max-width:440px;margin:12vh auto;padding:40px;background:#fff;border-radius:28px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.06)">
<img src="${SITE()}/instracta-logo.png" height="32" alt="" style="margin-bottom:20px"><h1 style="font-size:24px;margin:0 0 12px">${esc(title)}</h1>${body}</div></body>`;
const btn = 'display:inline-block;margin-top:20px;padding:13px 28px;border:0;border-radius:999px;background:#1A2B4A;color:#fff;font-size:15px;font-weight:600;cursor:pointer;text-decoration:none';

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  return Object.fromEntries(new URLSearchParams(String(req.body || '')));
}

export default async function handler(req, res) {
  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  const send = (code, type, body, extra = {}) => { res.statusCode = code; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'no-store'); Object.entries(extra).forEach(([k, v]) => res.setHeader(k, v)); res.end(body); };
  try {
    const db = admin();
    const t = q.t;

    if (t === 'o' && UUID.test(q.m || '')) {
      const { data: m } = await db.from('mk_messages').select('id, contact_id, opened_at, opens').eq('id', q.m).maybeSingle();
      if (m) {
        await db.from('mk_messages').update({ opens: (m.opens || 0) + 1, ...(m.opened_at ? {} : { opened_at: new Date().toISOString() }) }).eq('id', m.id);
        if (!m.opened_at) await db.rpc('mk_emit', { p_contact: m.contact_id, p_type: 'email_open', p_meta: { message_id: m.id } });
      }
      return send(200, 'image/gif', GIF);
    }

    if (t === 'c' && UUID.test(q.m || '')) {
      const url = unb64(q.u || '');
      if (!/^https?:\/\//i.test(url) || q.s !== sign('c', q.m, url)) return send(400, 'text/plain', 'Invalid link');
      const { data: m } = await db.from('mk_messages').select('id, contact_id, campaign_id, clicks').eq('id', q.m).maybeSingle();
      if (m) {
        await db.from('mk_messages').update({ clicks: (m.clicks || 0) + 1, first_click_at: new Date().toISOString(), opened_at: new Date().toISOString() }).eq('id', m.id);
        await db.from('mk_clicks').insert({ message_id: m.id, campaign_id: m.campaign_id, url });
        await db.rpc('mk_emit', { p_contact: m.contact_id, p_type: 'email_click', p_meta: { message_id: m.id, url } });
      }
      return send(302, 'text/plain', '', { Location: url });
    }

    if (t === 'u') {
      let token = q.c;
      let msgId = q.m;
      let contact = null;
      if (UUID.test(token || '')) contact = (await db.from('mk_contacts').select('id,email,status').eq('unsub_token', token).maybeSingle()).data;
      else if (UUID.test(msgId || '')) {
        const { data: m } = await db.from('mk_messages').select('contact_id').eq('id', msgId).maybeSingle();
        if (m) contact = (await db.from('mk_contacts').select('id,email,status').eq('id', m.contact_id).maybeSingle()).data;
      }
      if (!contact) return send(404, 'text/html', page('Link not recognised', '<p style="color:#6e6e73">This unsubscribe link is invalid or has expired.</p>'));
      if (req.method === 'POST') {
        await readBody(req); // one-click posts "List-Unsubscribe=One-Click"
        if (contact.status !== 'unsubscribed') {
          await db.from('mk_contacts').update({ status: 'unsubscribed' }).eq('id', contact.id);
          if (UUID.test(msgId || '')) await db.from('mk_messages').update({ unsubscribed_at: new Date().toISOString() }).eq('id', msgId);
          await db.rpc('mk_emit', { p_contact: contact.id, p_type: 'unsubscribed', p_meta: {} });
        }
        return send(200, 'text/html', page('You are unsubscribed', `<p style="color:#6e6e73;line-height:1.6">${esc(contact.email)} will no longer receive marketing emails from Instracta.</p>`));
      }
      const masked = contact.email.replace(/^(.).*(@.*)$/, '$1***$2');
      return send(200, 'text/html', page('Unsubscribe', `<p style="color:#6e6e73;line-height:1.6">Stop emails to ${esc(masked)}?</p>
        <form method="post" action="${SITE()}/api/mk-track?t=u&c=${esc(contact.id && token || '')}${msgId ? `&m=${esc(msgId)}` : ''}"><button style="${btn}">Unsubscribe</button></form>`));
    }

    if (t === 'confirm' && UUID.test(q.c || '')) {
      const { data: c } = await db.from('mk_contacts').select('id,status').eq('unsub_token', q.c).maybeSingle();
      if (!c) return send(404, 'text/html', page('Link not recognised', '<p style="color:#6e6e73">This confirmation link is invalid.</p>'));
      if (c.status === 'pending') await db.from('mk_contacts').update({ status: 'subscribed', consent_at: new Date().toISOString(), consent_ip: ipOf(req), consent_text: 'Confirmed by email (double opt-in)' }).eq('id', c.id);
      return send(200, 'text/html', page(c.status === 'unsubscribed' ? 'You had unsubscribed' : 'You are subscribed', `<p style="color:#6e6e73;line-height:1.6">${c.status === 'unsubscribed' ? 'Please sign up again from the website if you would like to rejoin.' : 'Thanks for confirming. Welcome aboard.'}</p><a href="${SITE()}" style="${btn}">Back to Instracta</a>`));
    }

    return send(400, 'text/plain', 'Bad request');
  } catch (e) {
    return send(500, 'text/plain', 'Something went wrong');
  }
}
