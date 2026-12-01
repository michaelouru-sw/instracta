-- Instracta portal: one account system for admins, funders and subscribers.
--
-- Model (multi-tenant):
--   profiles       one row per login, carries the global ROLE
--   organisations  the tenant (a funder, or a subscriber account)
--   org_members    which users belong to which organisation
--   everything else (reports, metrics, subscriptions, keys, invoices) hangs off org_id
--
-- Adding a new role = insert into `roles`, add its views in src/portal/registry.js.
-- Adding a new tenant-owned table = add org_id + two policies using is_admin()/is_org_member().
-- Run after 0001 and 0002.

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------- roles
create table if not exists roles (
  id    text primary key,
  label text not null
);
insert into roles (id, label) values
  ('admin', 'Administrator'),
  ('funder', 'Funder'),
  ('subscriber', 'Subscriber')
on conflict do nothing;

alter table profiles drop constraint if exists profiles_role_check;
update profiles set role = 'subscriber' where role is null or role not in ('admin', 'funder', 'subscriber');
alter table profiles alter column role set default 'subscriber';
alter table profiles alter column role set not null;
alter table profiles add constraint profiles_role_fk foreign key (role) references roles (id);
alter table profiles add column if not exists email text;
alter table profiles add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended'));
-- The Builder is retired; its stored third-party API keys are no longer needed.
alter table profiles drop column if exists ai_api_key;
update profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;
create index if not exists profiles_role_idx on profiles (role);

-- ---------------------------------------------------------------- tenants
create table if not exists organisations (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  type          text not null check (type in ('funder', 'subscriber')),
  status        text not null default 'active' check (status in ('active', 'archived')),
  country       text,
  website       text,
  contact_email text,
  notes         text,
  created_at    timestamptz not null default now()
);
create index if not exists organisations_type_idx on organisations (type, status);
create index if not exists organisations_name_trgm on organisations using gin (name gin_trgm_ops);

create table if not exists org_members (
  org_id     uuid not null references organisations (id) on delete cascade,
  user_id    uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists org_members_user_idx on org_members (user_id);

-- ---------------------------------------------------------------- helpers (RLS building blocks)
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and status = 'active');
$$;

create or replace function public.is_org_member(p_org uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from org_members m join profiles p on p.id = m.user_id
    where m.org_id = p_org and m.user_id = auth.uid() and p.status = 'active'
  );
$$;

-- ---------------------------------------------------------------- funder data
create table if not exists funder_reports (
  id           uuid primary key default uuid_generate_v4(),
  org_id       uuid not null references organisations (id) on delete cascade,
  title        text not null,
  kind         text not null default 'quarterly' check (kind in ('quarterly', 'annual', 'impact', 'financial', 'other')),
  period_label text,
  summary      text,
  file_url     text,
  published    boolean not null default false,
  published_at timestamptz,
  created_by   uuid references profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists funder_reports_org_idx on funder_reports (org_id, published_at desc);

create table if not exists metric_defs (
  key   text primary key,
  label text not null,
  unit  text,
  kind  text not null default 'reach' check (kind in ('reach', 'impact')),
  sort  int not null default 0
);
insert into metric_defs (key, label, unit, kind, sort) values
  ('learners_reached',   'Learners reached',      null, 'reach',  1),
  ('institutions',       'Institutions served',   null, 'reach',  2),
  ('countries',          'Countries',             null, 'reach',  3),
  ('educators_trained',  'Educators trained',     null, 'reach',  4),
  ('courses_delivered',  'Courses delivered',     null, 'impact', 5),
  ('completion_rate',    'Completion rate',       '%',  'impact', 6)
on conflict do nothing;

create table if not exists impact_metrics (
  id         uuid primary key default uuid_generate_v4(),
  org_id     uuid not null references organisations (id) on delete cascade,
  period     date not null,
  metric     text not null references metric_defs (key),
  value      numeric not null,
  note       text,
  created_at timestamptz not null default now(),
  unique (org_id, period, metric)
);
create index if not exists impact_metrics_org_idx on impact_metrics (org_id, period);

-- ---------------------------------------------------------------- subscriber data
create table if not exists plans (
  id          text primary key,
  name        text not null,
  price_cents integer not null,
  currency    text not null default 'USD',
  seats       integer not null,
  active      boolean not null default true
);
insert into plans (id, name, price_cents, seats) values
  ('pro', 'Pro', 9900, 2),
  ('team', 'Team', 39900, 5),
  ('institution', 'Institution', 199900, 50)
on conflict do nothing;

create table if not exists subscriptions (
  id         uuid primary key default uuid_generate_v4(),
  org_id     uuid not null references organisations (id) on delete cascade,
  plan_id    text not null references plans (id),
  status     text not null default 'active' check (status in ('active', 'trialing', 'past_due', 'cancelled', 'expired')),
  seats      integer not null,
  started_at timestamptz not null default now(),
  renews_at  timestamptz,
  source     text not null default 'manual' check (source in ('manual', 'paddle')),
  created_at timestamptz not null default now()
);
create index if not exists subscriptions_org_idx on subscriptions (org_id, status);

create table if not exists activation_keys (
  id               uuid primary key default uuid_generate_v4(),
  org_id           uuid not null references organisations (id) on delete cascade,
  subscription_id  uuid references subscriptions (id) on delete set null,
  plan_id          text not null references plans (id),
  seats            integer not null,
  key              text not null,
  issued_to_email  text,
  status           text not null default 'active' check (status in ('active', 'revoked')),
  expires_at       timestamptz,
  created_by       uuid references profiles (id) on delete set null,
  created_at       timestamptz not null default now()
);
create index if not exists activation_keys_org_idx on activation_keys (org_id, status);

create sequence if not exists invoice_seq;
create or replace function public.next_invoice_number() returns text
language sql as $$
  select 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('invoice_seq')::text, 5, '0');
$$;

create table if not exists invoices (
  id          uuid primary key default uuid_generate_v4(),
  number      text not null unique default public.next_invoice_number(),
  org_id      uuid not null references organisations (id) on delete cascade,
  status      text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  currency    text not null default 'USD',
  total_cents bigint not null default 0,
  issued_at   date not null default current_date,
  due_at      date,
  paid_at     timestamptz,
  notes       text,
  created_by  uuid references profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists invoices_org_idx on invoices (org_id, issued_at desc);
create index if not exists invoices_status_idx on invoices (status);

create table if not exists invoice_items (
  id          uuid primary key default uuid_generate_v4(),
  invoice_id  uuid not null references invoices (id) on delete cascade,
  description text not null,
  qty         numeric not null default 1 check (qty > 0),
  unit_cents  bigint not null check (unit_cents >= 0)
);
create index if not exists invoice_items_inv_idx on invoice_items (invoice_id);

create or replace function public.recalc_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  update invoices set total_cents = coalesce((select round(sum(qty * unit_cents)) from invoice_items where invoice_id = v), 0)
  where id = v;
  return null;
end $$;
drop trigger if exists invoice_items_recalc on invoice_items;
create trigger invoice_items_recalc after insert or update or delete on invoice_items
  for each row execute function public.recalc_invoice();

-- ---------------------------------------------------------------- audit (trigger-based, cannot be skipped by a client)
create table if not exists audit_log (
  id        bigserial primary key,
  at        timestamptz not null default now(),
  actor     uuid references profiles (id) on delete set null,
  action    text not null,
  entity    text not null,
  entity_id text,
  meta      jsonb
);
create index if not exists audit_log_at_idx on audit_log (at desc);

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare r jsonb := to_jsonb(coalesce(new, old));
begin
  insert into audit_log (actor, action, entity, entity_id, meta)
  values (auth.uid(), lower(tg_op), tg_table_name, r ->> 'id', r - 'key' - 'ai_api_key' - 'notes' - 'summary');
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['profiles','organisations','org_members','funder_reports','subscriptions','activation_keys','invoices'] loop
    execute format('drop trigger if exists audit_%1$s on %1$I', t);
    execute format('create trigger audit_%1$s after insert or update or delete on %1$I for each row execute function public.audit_row()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- profile hardening
-- Self-service edits must never change role or status.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.role is distinct from old.role or new.status is distinct from old.status or new.email is distinct from old.email) then
    raise exception 'role, status and email can only be changed by an administrator';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on profiles;
create trigger profiles_guard before update on profiles for each row execute function public.guard_profile();

-- New sign-ups are ALWAYS subscribers (user metadata is client-controlled, so it is never trusted
-- for the role). Admin invites carry invited=1 and are attached to their organisation by the admin API.
create or replace function handle_new_user() returns trigger as $$
declare v_org uuid; v_name text := coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1));
begin
  insert into public.profiles (id, full_name, email, role) values (new.id, v_name, new.email, 'subscriber');
  if coalesce(new.raw_user_meta_data ->> 'invited', '') <> '1' then
    insert into public.organisations (name, type, contact_email) values (v_name, 'subscriber', new.email) returning id into v_org;
    insert into public.org_members (org_id, user_id) values (v_org, new.id);
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- ---------------------------------------------------------------- views for lists (RLS applies: security_invoker)
create or replace view organisation_summary with (security_invoker = true) as
select o.*,
  (select count(*) from org_members m where m.org_id = o.id) as members,
  (select p.email from org_members m join profiles p on p.id = m.user_id where m.org_id = o.id order by m.created_at limit 1) as owner_email,
  (select count(*) from funder_reports r where r.org_id = o.id) as reports,
  (select s.plan_id from subscriptions s where s.org_id = o.id and s.status in ('active', 'trialing', 'past_due') order by s.created_at desc limit 1) as plan_id,
  (select s.status from subscriptions s where s.org_id = o.id order by s.created_at desc limit 1) as sub_status,
  (select s.seats from subscriptions s where s.org_id = o.id and s.status in ('active', 'trialing', 'past_due') order by s.created_at desc limit 1) as seats,
  (select s.renews_at from subscriptions s where s.org_id = o.id and s.status in ('active', 'trialing', 'past_due') order by s.created_at desc limit 1) as renews_at
from organisations o;

create or replace view member_directory with (security_invoker = true) as
select m.org_id, p.id as user_id, p.full_name, p.email, p.role, p.status, p.created_at
from org_members m join profiles p on p.id = m.user_id;

-- ---------------------------------------------------------------- admin dashboard numbers, computed in the database
create or replace function public.admin_stats() returns jsonb
language plpgsql security definer stable set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'funders',      (select count(*) from organisations where type = 'funder' and status = 'active'),
    'subscribers',  (select count(*) from organisations where type = 'subscriber' and status = 'active'),
    'active_subs',  (select count(*) from subscriptions where status in ('active', 'trialing')),
    'active_keys',  (select count(*) from activation_keys where status = 'active'),
    'outstanding_cents', (select coalesce(sum(total_cents), 0) from invoices where status = 'sent'),
    'paid_cents_90d',    (select coalesce(sum(total_cents), 0) from invoices where status = 'paid' and paid_at > now() - interval '90 days'),
    'users',        (select count(*) from profiles)
  );
end $$;

-- ---------------------------------------------------------------- RLS
alter table roles enable row level security;
alter table organisations enable row level security;
alter table org_members enable row level security;
alter table funder_reports enable row level security;
alter table metric_defs enable row level security;
alter table impact_metrics enable row level security;
alter table plans enable row level security;
alter table subscriptions enable row level security;
alter table activation_keys enable row level security;
alter table invoices enable row level security;
alter table invoice_items enable row level security;
alter table audit_log enable row level security;

drop policy if exists "Profiles are self-readable" on profiles;
drop policy if exists "Profiles are self-updatable" on profiles;
drop policy if exists "Profiles insertable by owner" on profiles;
create policy "profiles read" on profiles for select using (id = auth.uid() or is_admin());
create policy "profiles update" on profiles for update using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());
create policy "profiles delete" on profiles for delete using (is_admin());

create policy "roles read" on roles for select using (auth.uid() is not null);
create policy "metric_defs read" on metric_defs for select using (auth.uid() is not null);
create policy "metric_defs admin" on metric_defs for all using (is_admin()) with check (is_admin());
create policy "plans read" on plans for select using (auth.uid() is not null);
create policy "plans admin" on plans for all using (is_admin()) with check (is_admin());

create policy "orgs read" on organisations for select using (is_admin() or is_org_member(id));
create policy "orgs admin write" on organisations for all using (is_admin()) with check (is_admin());

create policy "members read" on org_members for select using (is_admin() or user_id = auth.uid());
create policy "members admin write" on org_members for all using (is_admin()) with check (is_admin());

create policy "reports read" on funder_reports for select using (is_admin() or (published and is_org_member(org_id)));
create policy "reports admin write" on funder_reports for all using (is_admin()) with check (is_admin());

create policy "metrics read" on impact_metrics for select using (is_admin() or is_org_member(org_id));
create policy "metrics admin write" on impact_metrics for all using (is_admin()) with check (is_admin());

create policy "subs read" on subscriptions for select using (is_admin() or is_org_member(org_id));
create policy "subs admin write" on subscriptions for all using (is_admin()) with check (is_admin());

create policy "keys read" on activation_keys for select using (is_admin() or is_org_member(org_id));
create policy "keys admin write" on activation_keys for all using (is_admin()) with check (is_admin());

create policy "invoices read" on invoices for select using (is_admin() or (status <> 'draft' and is_org_member(org_id)));
create policy "invoices admin write" on invoices for all using (is_admin()) with check (is_admin());

create policy "items read" on invoice_items for select using (
  exists (select 1 from invoices i where i.id = invoice_items.invoice_id
          and (is_admin() or (i.status <> 'draft' and is_org_member(i.org_id)))));
create policy "items admin write" on invoice_items for all using (is_admin()) with check (is_admin());

create policy "audit read" on audit_log for select using (is_admin());

-- ---------------------------------------------------------------- bootstrap
-- Make yourself the first administrator (run once, after you have signed up):
--   update profiles set role = 'admin' where email = 'you@example.com';
