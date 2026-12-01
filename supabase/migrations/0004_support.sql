-- Support tickets. Any signed-in user raises a ticket for their organisation; admins answer.
-- Run after 0003.

create sequence if not exists ticket_seq;
create or replace function public.next_ticket_number() returns text
language sql as $$ select 'T-' || lpad(nextval('ticket_seq')::text, 5, '0'); $$;

create table if not exists tickets (
  id         uuid primary key default uuid_generate_v4(),
  number     text not null unique default public.next_ticket_number(),
  org_id     uuid not null references organisations (id) on delete cascade,
  created_by uuid not null references profiles (id) on delete cascade default auth.uid(),
  subject    text not null check (length(subject) between 3 and 200),
  category   text not null default 'technical' check (category in ('licence', 'billing', 'technical', 'account', 'other')),
  priority   text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status     text not null default 'open' check (status in ('open', 'pending', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tickets_org_idx on tickets (org_id, updated_at desc);
create index if not exists tickets_status_idx on tickets (status, updated_at desc);
create index if not exists tickets_creator_idx on tickets (created_by);

create table if not exists ticket_messages (
  id         uuid primary key default uuid_generate_v4(),
  ticket_id  uuid not null references tickets (id) on delete cascade,
  author_id  uuid references profiles (id) on delete set null default auth.uid(),
  is_staff   boolean not null default false,
  internal   boolean not null default false,
  body       text not null check (length(body) between 1 and 8000),
  created_at timestamptz not null default now()
);
create index if not exists ticket_messages_idx on ticket_messages (ticket_id, created_at);

-- Staff flag and ticket status are set by the database, never trusted from the browser.
create or replace function public.ticket_message_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.is_staff := public.is_admin();
  if not new.is_staff then new.internal := false; end if;
  new.author_id := coalesce(auth.uid(), new.author_id);
  return new;
end $$;
drop trigger if exists ticket_message_before on ticket_messages;
create trigger ticket_message_before before insert on ticket_messages for each row execute function public.ticket_message_before();

create or replace function public.ticket_message_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.internal then return null; end if;
  update tickets set updated_at = now(),
    status = case when new.is_staff then (case when status in ('closed', 'resolved') then status else 'pending' end) else 'open' end
  where id = new.ticket_id;
  return null;
end $$;
drop trigger if exists ticket_message_after on ticket_messages;
create trigger ticket_message_after after insert on ticket_messages for each row execute function public.ticket_message_after();

-- Non-admins may only close or reopen their own tickets.
create or replace function public.guard_ticket() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if (new.org_id, new.created_by, new.subject, new.category, new.priority, new.number) is distinct from
       (old.org_id, old.created_by, old.subject, old.category, old.priority, old.number)
       or new.status not in ('open', 'closed') then
      raise exception 'You can only close or reopen your ticket';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists tickets_guard on tickets;
create trigger tickets_guard before update on tickets for each row execute function public.guard_ticket();

drop trigger if exists audit_tickets on tickets;
create trigger audit_tickets after insert or update or delete on tickets for each row execute function public.audit_row();

alter table tickets enable row level security;
alter table ticket_messages enable row level security;

create policy "tickets read" on tickets for select using (is_admin() or is_org_member(org_id));
create policy "tickets create" on tickets for insert with check (is_org_member(org_id) and created_by = auth.uid() and status = 'open');
create policy "tickets update" on tickets for update using (is_admin() or (created_by = auth.uid() and is_org_member(org_id))) with check (is_admin() or (created_by = auth.uid() and is_org_member(org_id)));
create policy "tickets delete" on tickets for delete using (is_admin());

create policy "messages read" on ticket_messages for select using (
  exists (select 1 from tickets t where t.id = ticket_id and (is_admin() or (is_org_member(t.org_id) and not ticket_messages.internal))));
create policy "messages create" on ticket_messages for insert with check (
  author_id = auth.uid() and exists (select 1 from tickets t where t.id = ticket_id and t.status <> 'closed' and (is_admin() or is_org_member(t.org_id))));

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
    'users',        (select count(*) from profiles),
    'open_tickets', (select count(*) from tickets where status in ('open', 'pending'))
  );
end $$;
