-- 0012: invoice numbers include the month, e.g. INV-2026-12-00007. The running sequence is kept, so numbers stay unique.
create or replace function public.next_invoice_number() returns text
language sql as $$
  select 'INV-' || to_char(now() at time zone 'Africa/Nairobi', 'YYYY-MM') || '-' || lpad(nextval('invoice_seq')::text, 5, '0');
$$;
