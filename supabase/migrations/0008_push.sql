-- Web Push subscriptions for the installable Instracta Mail app.
create table if not exists push_subs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user on push_subs (user_id);
alter table push_subs enable row level security;
-- No policies: only the server (service role) reads or writes this table.
