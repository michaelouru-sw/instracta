-- Portal inbox: mail received at any @instracta.com address (Resend inbound), plus sent mail and drafts.
create table if not exists mk_mail (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  direction text not null default 'in' check (direction in ('in','out','draft')),
  from_email text not null default '',
  from_name text,
  to_email text not null default '',
  cc text,
  bcc text,
  subject text not null default '',
  snippet text not null default '',
  body_text text,
  body_html text,
  message_id text,
  in_reply_to text,
  thread_key text not null default '',
  attachments jsonb not null default '[]'::jsonb,
  contact_id uuid references mk_contacts(id) on delete set null,
  is_read boolean not null default false,
  starred boolean not null default false,
  archived boolean not null default false,
  spam boolean not null default false,
  trashed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mk_mail_thread on mk_mail (thread_key, created_at);
create index if not exists mk_mail_list on mk_mail (direction, archived, trashed, created_at desc);
alter table mk_mail enable row level security;
drop policy if exists "admin all" on mk_mail;
create policy "admin all" on mk_mail for all using (public.is_admin()) with check (public.is_admin());
alter table mk_settings add column if not exists mail_signature text not null default '';
