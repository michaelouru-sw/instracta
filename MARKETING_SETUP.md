# Marketing setup

1. **Database**: run `supabase/migrations/0005_marketing.sql` in the Supabase SQL editor.
2. **Vercel env vars** (then redeploy):
   - `RESEND_API_KEY` from resend.com
   - `CRON_SECRET` any long random text
   - `RESEND_WEBHOOK_SECRET` signing secret of the Resend webhook
   - `MARKETING_SECRET` (optional) signs tracking links; defaults to a key derived from the service key
3. **Resend**: add your domain, add the SPF and DKIM records, add DMARC (`v=DMARC1; p=none; rua=mailto:you@yourdomain`). Add a webhook to `https://instracta.vercel.app/api/mk-hook` for bounced and complained events.
4. **Scheduler** (every minute), run once in the Supabase SQL editor:
```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('mk-tick', '* * * * *', $$
  select net.http_post(
    url := 'https://instracta.vercel.app/api/mk-tick',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET')
  );
$$);
```
5. **Portal > Marketing > Email settings**: set sender, postal address, daily limit (start at 200 to 500).
