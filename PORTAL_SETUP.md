# Instracta portal: setup

One sign-in (`/login`) for everyone. The role on the user's profile decides what they see.

| Role | Sees |
|---|---|
| `admin` | Support tickets, funders, subscribers, invoices, activation keys, audit log. Adds, suspends and removes people. |
| `funder` | Their own reports, impact and reach. |
| `subscriber` | Their plan, licence keys and invoices. |

Public sign-up always creates a **subscriber**. Funders and admins are only created by an admin (invitation email).

## One-time setup
1. **Supabase → SQL editor:** run `0003_portal.sql`, then `0004_support.sql` (after 0001 and 0002).
2. Sign up on the site, then make yourself admin (SQL editor):
   `update profiles set role = 'admin' where email = 'you@example.com';`
3. **Vercel → Environment variables** (the admin API needs these; never put them in `VITE_*`):
   - `SUPABASE_URL` (same value as `VITE_SUPABASE_URL`)
   - `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project settings → API)
   - `LICENSE_ADMIN_TOKEN` (the same `ADMIN_TOKEN` as the licence server)
   - `LICENSE_API` (default `https://instracta-licensing.vercel.app`)
   - `SITE_URL` (e.g. `https://instracta.vercel.app`, used in invitation links)
4. **Supabase → Authentication → URL configuration:** add `https://<your-site>/set-password` and `/auth/callback` to Redirect URLs.
5. Optional: Supabase → Authentication → SMTP, so invitations come from your own address.

## How it is built to scale
- **Multi-tenant model.** `organisations` + `org_members`; every data table carries `org_id`. A funder or subscriber with many staff is one organisation with many members.
- **Security lives in the database.** Row-level security on every table; the browser cannot read another organisation's rows or change its own role. Role escalation through sign-up metadata is blocked by a trigger.
- **Server-side lists.** Pagination, search and filters run in Postgres with indexes (`src/portal/data.js`), so tables stay fast at any size. Dashboard totals are computed by `admin_stats()` in the database.
- **Role registry.** `src/portal/registry.js` is the only place that maps roles to screens. New role = one row in `roles` + one entry there. Screens are code-split per page.
- **Automatic audit trail.** Database triggers log changes to accounts, organisations, plans, keys, reports and invoices; clients cannot skip it.
- **Service-key work is isolated** in `/api` (invite, suspend, remove users; issue and revoke licence keys). Each call re-checks that the caller is an active admin.
- **Activation keys are real.** The portal asks the licence server to mint them, stores a copy for the owning organisation, and revoking in the portal revokes at the licence server.

## Day-to-day
- Add a funder: Funders → Add funder → they get an email to set a password. Then open them to add reports (Publish makes them visible) and monthly impact figures.
- Add a subscriber: Subscribers → Add subscriber → Plan tab → Keys tab → Generate key. Invoices tab → New invoice (marked sent = visible to them; they can print to PDF).
