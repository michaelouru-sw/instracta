-- Mailboxes: only defined addresses receive mail; people get per-mailbox access (owner / agent / viewer).
insert into roles (id, label) values ('staff', 'Staff') on conflict (id) do nothing;

create table if not exists mk_mailboxes (
  id uuid primary key default gen_random_uuid(),
  address text not null unique check (address = lower(address) and address like '%@instracta.com'),
  name text not null default '',
  kind text not null default 'shared' check (kind in ('personal','shared')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists mk_mailbox_members (
  mailbox_id uuid not null references mk_mailboxes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  access text not null default 'agent' check (access in ('owner','agent','viewer')),
  created_at timestamptz not null default now(),
  primary key (mailbox_id, user_id)
);
create table if not exists mk_blocked_senders (
  pattern text primary key check (pattern = lower(pattern)),   -- a full address or a bare domain
  created_at timestamptz not null default now()
);
create table if not exists mk_dropped (
  id bigint generated always as identity primary key,
  to_email text, from_email text, subject text, reason text,
  created_at timestamptz not null default now()
);
create index if not exists mk_dropped_at on mk_dropped (created_at desc);

alter table mk_mail add column if not exists mailbox_id uuid references mk_mailboxes(id) on delete set null;
create index if not exists mk_mail_box on mk_mail (mailbox_id, direction, archived, trashed, created_at desc);
-- one stored copy per mailbox for a message addressed to several of them
alter table mk_mail drop constraint if exists mk_mail_provider_id_key;
create unique index if not exists mk_mail_provider_box on mk_mail (provider_id, mailbox_id);

-- the highest access the signed-in person has on a mailbox (administrators: owner everywhere)
create or replace function public.mail_access(p_mailbox uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then 'owner' else (
    select m.access from mk_mailbox_members m join profiles p on p.id = m.user_id
    where m.mailbox_id = p_mailbox and m.user_id = auth.uid() and p.status = 'active' limit 1) end
$$;

alter table mk_mailboxes enable row level security;
alter table mk_mailbox_members enable row level security;
alter table mk_blocked_senders enable row level security;
alter table mk_dropped enable row level security;
do $$ declare t text; begin
  foreach t in array array['mk_mailboxes','mk_mailbox_members','mk_blocked_senders','mk_dropped'] loop
    execute format('drop policy if exists "admin all" on %I', t);
    execute format('create policy "admin all" on %I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
drop policy if exists "member read" on mk_mailboxes;
create policy "member read" on mk_mailboxes for select using (public.mail_access(id) is not null);
drop policy if exists "own membership" on mk_mailbox_members;
create policy "own membership" on mk_mailbox_members for select using (user_id = auth.uid());

-- mail itself: admins see everything; members only their mailboxes
drop policy if exists "member read" on mk_mail;
create policy "member read" on mk_mail for select using (mailbox_id is not null and public.mail_access(mailbox_id) is not null);
drop policy if exists "member update" on mk_mail;
create policy "member update" on mk_mail for update using (public.mail_access(mailbox_id) in ('owner','agent')) with check (public.mail_access(mailbox_id) in ('owner','agent'));
drop policy if exists "member draft insert" on mk_mail;
create policy "member draft insert" on mk_mail for insert with check (direction = 'draft' and public.mail_access(mailbox_id) in ('owner','agent'));
drop policy if exists "member delete" on mk_mail;
create policy "member delete" on mk_mail for delete using (public.mail_access(mailbox_id) in ('owner','agent') and (direction = 'draft' or trashed));

-- existing mail belongs to the first mailbox
insert into mk_mailboxes (address, name, kind) values ('hello@instracta.com', 'Instracta', 'shared') on conflict (address) do nothing;
update mk_mail set mailbox_id = (select id from mk_mailboxes where address = 'hello@instracta.com')
 where mailbox_id is null and (lower(to_email) like '%hello@instracta.com%' or lower(from_email) = 'hello@instracta.com');
