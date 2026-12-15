-- 0011_invoice_verify: every invoice gets an unguessable token; anyone holding the link or QR can open
-- that one invoice (read-only) without signing in. Nothing else is exposed.

alter table invoices add column if not exists verify_token text;
update invoices set verify_token = replace(gen_random_uuid()::text, '-', '') where verify_token is null;
alter table invoices alter column verify_token set default replace(gen_random_uuid()::text, '-', '');
alter table invoices alter column verify_token set not null;
create unique index if not exists invoices_verify_token_idx on invoices (verify_token);

create or replace function public.verify_invoice(t text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invoice', to_jsonb(i) - 'org_id' - 'client_id' - 'created_by' - 'verify_token',
    'client', (select jsonb_build_object('name', c.name, 'contact_name', c.contact_name, 'email', c.email, 'address1', c.address1, 'address2', c.address2,
                 'city', c.city, 'region', c.region, 'postal_code', c.postal_code, 'country', c.country, 'tax_pin', c.tax_pin) from clients c where c.id = i.client_id),
    'org', (select jsonb_build_object('name', o.name, 'contact_email', o.contact_email) from organisations o where o.id = i.org_id),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'description', x.description, 'qty', x.qty, 'unit', x.unit, 'unit_cents', x.unit_cents) order by x.description)
                       from invoice_items x where x.invoice_id = i.id), '[]'::jsonb),
    'seller', (select to_jsonb(b) - 'id' from billing_settings b where b.id = 1)
  )
  from invoices i
  where length(t) >= 20 and i.verify_token = t
$$;
revoke all on function public.verify_invoice(text) from public;
grant execute on function public.verify_invoice(text) to anon, authenticated;
