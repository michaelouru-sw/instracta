import { requireAdmin, handler, HttpError, log, need } from './_lib.js';

const LIC = () => (process.env.LICENSE_API || 'https://instracta-licensing.vercel.app').replace(/\/$/, '');
const call = async (path, body) => {
  const token = process.env.LICENSE_ADMIN_TOKEN;
  if (!token) throw new HttpError(500, 'Server is missing LICENSE_ADMIN_TOKEN');
  const r = await fetch(`${LIC()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(502, j.error || 'Licence server refused the request');
  return j;
};

// POST /api/admin-keys  { action: 'issue' | 'revoke' | 'restore', ... }
// Keys are real Instracta Author licences minted by the licence server; the portal keeps a copy
// so the owning organisation can see it. Revoking here revokes it in the licence server too.
export default handler(async (req, b) => {
  const { db, actor } = await requireAdmin(req);
  need(b, 'action');

  if (b.action === 'issue') {
    need(b, 'org_id', 'plan_id', 'email');
    const { data: plan } = await db.from('plans').select('*').eq('id', b.plan_id).maybeSingle();
    if (!plan) throw new HttpError(400, 'Unknown plan');
    const seats = Number(b.seats) || plan.seats;
    const days = b.days ? Math.floor(Number(b.days)) : 365;
    const lic = await call('/api/issue', { email: b.email, plan: plan.id, seats, days, send: !!b.send });
    const { data, error } = await db.from('activation_keys').insert({
      org_id: b.org_id, subscription_id: b.subscription_id || null, plan_id: plan.id, seats,
      key: lic.key, issued_to_email: b.email, expires_at: lic.expires || null, created_by: actor,
    }).select('id').single();
    if (error) throw new HttpError(500, error.message);
    await log(db, actor, 'admin.key_issued', 'activation_keys', data.id, { org_id: b.org_id, plan: plan.id, emailed: !!lic.emailed });
    return { ok: true, id: data.id, key: lic.key, emailed: !!lic.emailed };
  }

  if (b.action === 'revoke' || b.action === 'restore') {
    need(b, 'id');
    const { data: k } = await db.from('activation_keys').select('id, key').eq('id', b.id).maybeSingle();
    if (!k) throw new HttpError(404, 'Key not found');
    const status = b.action === 'revoke' ? 'revoked' : 'active';
    await call('/api/revoke', { key: k.key, status });
    await db.from('activation_keys').update({ status }).eq('id', k.id);
    await log(db, actor, `admin.key_${status}`, 'activation_keys', k.id);
    return { ok: true };
  }

  throw new HttpError(400, 'Unknown action');
});
