import { requireAdmin, handler, HttpError, log, need } from './_lib.js';

const ROLES = ['admin', 'funder', 'subscriber'];
const SITE = () => process.env.SITE_URL || 'https://instracta.vercel.app';

// POST /api/admin-users  { action: 'invite' | 'status' | 'remove', ... }
export default handler(async (req, b) => {
  const { db, actor } = await requireAdmin(req);
  need(b, 'action');

  if (b.action === 'invite') {
    need(b, 'email', 'role');
    if (!ROLES.includes(b.role)) throw new HttpError(400, 'Unknown role');
    const email = String(b.email).trim().toLowerCase();

    // Organisation the person belongs to (admins need none).
    let orgId = b.org_id || null;
    if (b.role !== 'admin' && !orgId) {
      need(b, 'org_name');
      const { data, error } = await db.from('organisations')
        .insert({ name: b.org_name, type: b.role, contact_email: email, country: b.country || null })
        .select('id').single();
      if (error) throw new HttpError(400, error.message);
      orgId = data.id;
    }

    // Invite (sends the set-password email). If the person already has a login, just re-assign them.
    let userId;
    const inv = await db.auth.admin.inviteUserByEmail(email, {
      data: { full_name: b.full_name || '', invited: '1' },
      redirectTo: `${SITE()}/set-password`,
    });
    if (inv.error) {
      const { data: existing } = await db.from('profiles').select('id').eq('email', email).maybeSingle();
      if (!existing) throw new HttpError(400, inv.error.message);
      userId = existing.id;
    } else userId = inv.data.user.id;

    await db.from('profiles').update({ role: b.role, status: 'active', ...(b.full_name ? { full_name: b.full_name } : {}) }).eq('id', userId);
    if (orgId) await db.from('org_members').upsert({ org_id: orgId, user_id: userId }, { onConflict: 'org_id,user_id' });
    await log(db, actor, 'admin.invite', 'profiles', userId, { email, role: b.role, org_id: orgId });
    return { ok: true, user_id: userId, org_id: orgId, invited: !inv.error };
  }

  need(b, 'user_id');
  if (b.user_id === actor) throw new HttpError(400, 'You cannot change your own account here');

  if (b.action === 'status') {
    if (!['active', 'suspended'].includes(b.status)) throw new HttpError(400, 'Bad status');
    await db.from('profiles').update({ status: b.status }).eq('id', b.user_id);
    // Also block the login itself so existing sessions stop refreshing.
    await db.auth.admin.updateUserById(b.user_id, { ban_duration: b.status === 'suspended' ? '876000h' : 'none' });
    await log(db, actor, `admin.${b.status}`, 'profiles', b.user_id);
    return { ok: true };
  }

  if (b.action === 'remove') {
    const { data: target } = await db.from('profiles').select('role').eq('id', b.user_id).maybeSingle();
    if (target?.role === 'admin') {
      const { count } = await db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin');
      if ((count || 0) <= 1) throw new HttpError(400, 'Cannot remove the last administrator');
    }
    const { error } = await db.auth.admin.deleteUser(b.user_id);
    if (error) throw new HttpError(400, error.message);
    await log(db, actor, 'admin.remove', 'profiles', b.user_id);
    return { ok: true };
  }

  throw new HttpError(400, 'Unknown action');
});
