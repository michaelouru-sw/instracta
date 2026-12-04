-- Per-person notification settings for Instracta Mail.
create table if not exists push_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  muted_mailboxes uuid[] not null default '{}',
  quiet_from smallint,          -- local hour 0-23, null = no quiet hours
  quiet_to smallint,
  tz_offset smallint not null default 180,  -- minutes east of UTC (Nairobi = 180)
  updated_at timestamptz not null default now()
);
alter table push_prefs enable row level security;
-- No policies: read and written only through /api/push with the service key.
