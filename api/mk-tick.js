import { admin, requireAdmin } from './_lib.js';
import { runTick } from './_mk.js';

// Scheduler heartbeat: sends due campaigns, advances automations, drains the send queue.
// Called every minute by Supabase pg_cron (see MARKETING_SETUP.md) with  Authorization: Bearer CRON_SECRET.
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  try {
    const auth = String(req.headers.authorization || '');
    const cron = process.env.CRON_SECRET;
    if (!(cron && auth === `Bearer ${cron}`)) await requireAdmin(req);
    const out = await runTick(admin());
    res.statusCode = 200; res.end(JSON.stringify(out));
  } catch (e) { res.statusCode = e.code || 500; res.end(JSON.stringify({ error: e.message })); }
}
