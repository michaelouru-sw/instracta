import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const admin = () => {
  if (!url || !service) throw new HttpError(500, 'Server is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
};

export class HttpError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// Every admin endpoint goes through this: verifies the caller's Supabase JWT, then that the
// caller is an active administrator in the database (never trust a client-supplied role).
export async function requireAdmin(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'Not signed in');
  const db = admin();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'Invalid session');
  const { data: p } = await db.from('profiles').select('id, role, status').eq('id', data.user.id).maybeSingle();
  if (!p || p.role !== 'admin' || p.status !== 'active') throw new HttpError(403, 'Administrators only');
  return { db, actor: p.id, role: 'admin' };
}

// Administrators and staff (inbox access). Per-mailbox rights are checked by the caller.
export async function requireUser(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'Not signed in');
  const db = admin();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'Invalid session');
  const { data: p } = await db.from('profiles').select('id, role, status').eq('id', data.user.id).maybeSingle();
  if (!p || !['admin', 'staff'].includes(p.role) || p.status !== 'active') throw new HttpError(403, 'No access');
  return { db, actor: p.id, role: p.role };
}

export async function mailAccess(db, actor, role, mailboxId) {
  if (role === 'admin') return 'owner';
  const { data } = await db.from('mk_mailbox_members').select('access').eq('mailbox_id', mailboxId).eq('user_id', actor).maybeSingle();
  return data?.access || null;
}

export const log = (db, actor, action, entity, entity_id, meta) =>
  db.from('audit_log').insert({ actor, action, entity, entity_id: String(entity_id ?? ''), meta });

export function handler(fn) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    try {
      if (req.method !== 'POST') throw new HttpError(405, 'POST only');
      const body = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}');
      const out = await fn(req, body);
      res.statusCode = 200;
      res.end(JSON.stringify(out ?? { ok: true }));
    } catch (e) {
      res.statusCode = e.code || 500;
      res.end(JSON.stringify({ error: e.message || 'Server error' }));
    }
  };
}

export const need = (b, ...keys) => { for (const k of keys) if (!b[k]) throw new HttpError(400, `Missing ${k}`); };
