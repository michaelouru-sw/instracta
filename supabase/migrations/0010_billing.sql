-- 0010_billing: general-purpose invoicing. Clients (people/companies that are not Author subscribers),
-- invoice types (consultancy, product sale, subscription, other), tax and discount, billing details.

create table if not exists clients (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  contact_name  text,
  email         text,
  phone         text,
  address1      text,
  address2      text,
  city          text,
  region        text,
  postal_code   text,
  country       text,
  tax_pin       text,                       -- KRA PIN / VAT number
  currency      text not null default 'USD',
  org_id        uuid references organisations (id) on delete set null,   -- optional link to a subscriber account
  notes         text,
  created_by    uuid references profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists clients_name_idx on clients (lower(name));

-- invoices can now bill a client OR an organisation
alter table invoices alter column org_id drop not null;
alter table invoices
  add column if not exists client_id      uuid references clients (id) on delete restrict,
  add column if not exists kind           text not null default 'subscription' check (kind in ('subscription', 'consultancy', 'product', 'service', 'other')),
  add column if not exists title          text,
  add column if not exists reference      text,                       -- PO number / contract ref
  add column if not exists subtotal_cents bigint not null default 0,
  add column if not exists discount_cents bigint not null default 0 check (discount_cents >= 0),
  add column if not exists tax_label      text not null default 'VAT',
  add column if not exists tax_rate       numeric not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  add column if not exists tax_cents      bigint not null default 0;
alter table invoices drop constraint if exists invoices_billed_to;
alter table invoices add constraint invoices_billed_to check (org_id is not null or client_id is not null);
create index if not exists invoices_client_idx on invoices (client_id, issued_at desc);

alter table invoice_items add column if not exists unit text;            -- hrs, days, items ...

-- totals: subtotal - discount + tax, recomputed whenever lines, discount or tax rate change
create or replace function public.invoice_totals() returns trigger
language plpgsql security definer set search_path = public as $$
declare sub bigint;
begin
  select coalesce(round(sum(qty * unit_cents)), 0) into sub from invoice_items where invoice_id = new.id;
  new.subtotal_cents := sub;
  new.discount_cents := least(new.discount_cents, sub);
  new.tax_cents := round((sub - new.discount_cents) * new.tax_rate / 100);
  new.total_cents := sub - new.discount_cents + new.tax_cents;
  return new;
end $$;
drop trigger if exists invoices_totals on invoices;
create trigger invoices_totals before update on invoices for each row execute function public.invoice_totals();

create or replace function public.recalc_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  update invoices set discount_cents = discount_cents where id = v;   -- fires invoices_totals
  return null;
end $$;

-- one row of "who is invoicing": printed on every invoice
create table if not exists billing_settings (
  id             int primary key default 1 check (id = 1),
  legal_name     text not null default 'Instracta eLearning Solutions',
  address        text not null default E'Eagle House, Ndemi Road, Kilimani\nNairobi, Kenya',
  email          text,
  phone          text,
  tax_pin        text,
  payment_info   text not null default E'Payment details\nAccount name: INSTRACTA ELEARNING SOLUTIONS\nAccount number: 1013620758 (KES)\nCustomer number: 1257411\nBank: NCBA\nBank code: 07000\nBranch code: 123\nSwift code: CBAFKENX\nPlease quote the invoice number as the payment reference.',
  default_terms_days int not null default 14,
  default_tax_rate   numeric not null default 0,
  default_currency   text not null default 'USD',
  footer         text
);
insert into billing_settings (id) values (1) on conflict do nothing;
update billing_settings set payment_info = E'Payment details\nAccount name: INSTRACTA ELEARNING SOLUTIONS\nAccount number: 1013620758 (KES)\nCustomer number: 1257411\nBank: NCBA\nBank code: 07000\nBranch code: 123\nSwift code: CBAFKENX\nPlease quote the invoice number as the payment reference.' where id = 1 and payment_info like 'Payment by bank transfer%';

alter table clients enable row level security;
alter table billing_settings enable row level security;
drop policy if exists "clients admin" on clients;
create policy "clients admin" on clients for all using (is_admin()) with check (is_admin());
drop policy if exists "billing settings read" on billing_settings;
create policy "billing settings read" on billing_settings for select using (auth.uid() is not null);   -- printed on invoices subscribers can open
drop policy if exists "billing settings write" on billing_settings;
create policy "billing settings write" on billing_settings for all using (is_admin()) with check (is_admin());

drop trigger if exists audit_clients on clients;
create trigger audit_clients after insert or update or delete on clients for each row execute function public.audit_row();
