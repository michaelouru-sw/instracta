-- Instracta marketing suite (admin only). Run after 0004.
--
--   audience     mk_contacts, tags, lists, segments (rule engine), events (activity timeline)
--   email        templates, campaigns (A/B subject test, scheduling), messages (one row per email)
--   automation   mk_automations (trigger + steps), mk_runs (one row per contact in a flow)
--   revenue      coupons (+ unique batch codes, redemptions), offers/pre-orders, orders
--   conversion   funnels + steps (with split test), visits, embeddable forms
--
-- Everything is locked to administrators by RLS. Public visitors (subscribe form, funnel pages,
-- pre-order, coupon check, unsubscribe, open/click tracking) only ever reach the database through
-- the server functions in /api, which use the service key and validate every input.

-- ---------------------------------------------------------------- settings
create table if not exists mk_settings (
  id          int primary key default 1 check (id = 1),
  from_name   text not null default 'Instracta',
  from_email  text not null default 'hello@instracta.com',
  reply_to    text,
  address     text not null default 'Instracta eLearning Solutions, Nairobi, Kenya',
  daily_limit int  not null default 5000,
  brand       jsonb not null default '{"color":"#1A2B4A","accent":"#D4A574","logo":"https://instracta.vercel.app/instracta-logo.png"}'::jsonb,
  updated_at  timestamptz not null default now()
);
insert into mk_settings (id) values (1) on conflict do nothing;

-- ---------------------------------------------------------------- contacts
create table if not exists mk_contacts (
  id            uuid primary key default uuid_generate_v4(),
  email         text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  first_name    text,
  last_name     text,
  phone         text,
  company       text,
  country       text,
  source        text not null default 'manual',
  status        text not null default 'subscribed' check (status in ('pending', 'subscribed', 'unsubscribed', 'bounced', 'complained', 'cleaned')),
  score         int  not null default 0,
  fields        jsonb not null default '{}'::jsonb,
  unsub_token   uuid not null default uuid_generate_v4(),
  consent_at    timestamptz,
  consent_ip    text,
  consent_text  text,
  unsubscribed_at timestamptz,
  last_activity_at timestamptz,
  created_at    timestamptz not null default now()
);
create unique index if not exists mk_contacts_email_uq on mk_contacts (email);
create unique index if not exists mk_contacts_token_uq on mk_contacts (unsub_token);
create index if not exists mk_contacts_status_idx on mk_contacts (status, created_at desc);
create index if not exists mk_contacts_search_idx on mk_contacts using gin ((coalesce(email,'') || ' ' || coalesce(first_name,'') || ' ' || coalesce(last_name,'') || ' ' || coalesce(company,'')) gin_trgm_ops);

create table if not exists mk_tags (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists mk_contact_tags (
  contact_id uuid not null references mk_contacts (id) on delete cascade,
  tag_id     uuid not null references mk_tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (contact_id, tag_id)
);
create index if not exists mk_contact_tags_tag_idx on mk_contact_tags (tag_id);

create table if not exists mk_lists (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  description text,
  created_at  timestamptz not null default now()
);
create table if not exists mk_list_members (
  list_id    uuid not null references mk_lists (id) on delete cascade,
  contact_id uuid not null references mk_contacts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (list_id, contact_id)
);
create index if not exists mk_list_members_contact_idx on mk_list_members (contact_id);

-- A segment is a saved rule set evaluated live: {"match":"all"|"any","conditions":[{field,op,value,days}]}
create table if not exists mk_segments (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  rules       jsonb not null default '{"match":"all","conditions":[]}'::jsonb,
  created_at  timestamptz not null default now()
);

create table if not exists mk_events (
  id         bigint generated always as identity primary key,
  contact_id uuid not null references mk_contacts (id) on delete cascade,
  type       text not null,
  meta       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists mk_events_contact_idx on mk_events (contact_id, created_at desc);
create index if not exists mk_events_type_idx on mk_events (type, created_at desc);

-- ---------------------------------------------------------------- email content
create table if not exists mk_templates (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  subject    text,
  preheader  text,
  mode       text not null default 'blocks' check (mode in ('blocks', 'html')),
  blocks     jsonb not null default '[]'::jsonb,
  html       text,
  created_at timestamptz not null default now()
);

create table if not exists mk_campaigns (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  subject     text not null default '',
  subject_b   text,
  preheader   text,
  from_name   text,
  from_email  text,
  reply_to    text,
  mode        text not null default 'blocks' check (mode in ('blocks', 'html')),
  blocks      jsonb not null default '[]'::jsonb,
  html        text,
  -- {"type":"all"|"list"|"segment"|"tag","id":uuid}  and optional exclude {"type":..,"id":..}
  audience    jsonb not null default '{"type":"all"}'::jsonb,
  exclude     jsonb,
  -- {"enabled":bool,"test_pct":20,"wait_hours":4,"metric":"opens"|"clicks"}
  ab          jsonb not null default '{"enabled":false,"test_pct":20,"wait_hours":4,"metric":"opens"}'::jsonb,
  utm         boolean not null default true,
  status      text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
  scheduled_at timestamptz,
  started_at  timestamptz,
  finished_at timestamptz,
  ab_winner   text,
  created_by  uuid references profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists mk_campaigns_status_idx on mk_campaigns (status, scheduled_at);

-- One row per email to one person: campaign sends, automation sends, and transactional sends.
create table if not exists mk_messages (
  id           uuid primary key default uuid_generate_v4(),
  contact_id   uuid not null references mk_contacts (id) on delete cascade,
  campaign_id  uuid references mk_campaigns (id) on delete cascade,
  automation_id uuid,
  step_id      text,
  run_id       uuid,
  variant      text not null default 'a',
  status       text not null default 'queued' check (status in ('held', 'queued', 'sending', 'sent', 'failed', 'skipped')),
  provider_id  text,
  error        text,
  sent_at      timestamptz,
  opened_at    timestamptz,
  opens        int not null default 0,
  clicks       int not null default 0,
  first_click_at timestamptz,
  unsubscribed_at timestamptz,
  bounced_at   timestamptz,
  created_at   timestamptz not null default now()
);
create unique index if not exists mk_messages_campaign_uq on mk_messages (campaign_id, contact_id) where campaign_id is not null;
create index if not exists mk_messages_queue_idx on mk_messages (status, created_at) where status in ('queued', 'held');
create index if not exists mk_messages_contact_idx on mk_messages (contact_id, created_at desc);
create index if not exists mk_messages_campaign_idx on mk_messages (campaign_id, status);

create table if not exists mk_clicks (
  id         bigint generated always as identity primary key,
  message_id uuid not null references mk_messages (id) on delete cascade,
  campaign_id uuid,
  url        text not null,
  created_at timestamptz not null default now()
);
create index if not exists mk_clicks_campaign_idx on mk_clicks (campaign_id, url);

-- ---------------------------------------------------------------- automations
create table if not exists mk_automations (
  id             uuid primary key default uuid_generate_v4(),
  name           text not null,
  status         text not null default 'draft' check (status in ('draft', 'active', 'paused')),
  trigger_type   text not null default 'subscribed' check (trigger_type in ('subscribed', 'tag_added', 'list_added', 'form_submitted', 'preorder_placed', 'order_paid', 'coupon_redeemed', 'manual')),
  trigger_config jsonb not null default '{}'::jsonb,
  -- ordered steps: {id,type:email|wait|tag|untag|list_add|list_remove|condition|end, ...}
  steps          jsonb not null default '[]'::jsonb,
  re_entry       boolean not null default false,
  created_at     timestamptz not null default now()
);
create table if not exists mk_runs (
  id            uuid primary key default uuid_generate_v4(),
  automation_id uuid not null references mk_automations (id) on delete cascade,
  contact_id    uuid not null references mk_contacts (id) on delete cascade,
  step_idx      int not null default 0,
  status        text not null default 'running' check (status in ('running', 'completed', 'exited', 'failed')),
  next_run_at   timestamptz not null default now(),
  last_error    text,
  started_at    timestamptz not null default now(),
  finished_at   timestamptz
);
create index if not exists mk_runs_due_idx on mk_runs (next_run_at) where status = 'running';
create index if not exists mk_runs_auto_idx on mk_runs (automation_id, status);
create index if not exists mk_runs_contact_idx on mk_runs (contact_id);

-- ---------------------------------------------------------------- coupons
create table if not exists mk_coupons (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  code          text,
  kind          text not null default 'percent' check (kind in ('percent', 'fixed', 'trial_days')),
  value         integer not null check (value > 0),
  currency      text not null default 'USD',
  plan_ids      text[] not null default '{}',
  offer_ids     uuid[] not null default '{}',
  min_cents     bigint not null default 0,
  max_discount_cents bigint,
  max_redemptions integer,
  per_contact_limit integer not null default 1,
  starts_at     timestamptz,
  ends_at       timestamptz,
  first_purchase_only boolean not null default false,
  segment_id    uuid references mk_segments (id) on delete set null,
  stackable     boolean not null default false,
  auto_apply    boolean not null default false,
  active        boolean not null default true,
  redeemed      integer not null default 0,
  notes         text,
  created_by    uuid references profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100),
  check (code is not null or auto_apply)
);
create unique index if not exists mk_coupons_code_uq on mk_coupons (lower(code)) where code is not null;

-- Unique single-use codes generated in bulk (e.g. one per recipient).
create table if not exists mk_coupon_codes (
  code        text primary key check (code = upper(code)),
  coupon_id   uuid not null references mk_coupons (id) on delete cascade,
  contact_id  uuid references mk_contacts (id) on delete set null,
  redeemed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists mk_coupon_codes_coupon_idx on mk_coupon_codes (coupon_id, redeemed_at);

-- ---------------------------------------------------------------- offers and pre-orders
create table if not exists mk_offers (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  slug         text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  headline     text,
  description  text,
  kind         text not null default 'preorder' check (kind in ('preorder', 'product')),
  plan_id      text references plans (id),
  seats        integer,
  licence_days integer not null default 365,
  currency     text not null default 'USD',
  price_cents  bigint not null check (price_cents >= 0),
  deposit_cents bigint not null default 0 check (deposit_cents >= 0),
  -- early-bird ladder: [{"label":"Founders","price_cents":4900,"limit":50}, ...] first tier with room wins
  tiers        jsonb not null default '[]'::jsonb,
  capacity     integer,
  payment_url  text,
  opens_at     timestamptz,
  closes_at    timestamptz,
  release_at   timestamptz,
  status       text not null default 'draft' check (status in ('draft', 'open', 'closed', 'released')),
  created_at   timestamptz not null default now()
);

create sequence if not exists mk_order_seq;
create table if not exists mk_orders (
  id           uuid primary key default uuid_generate_v4(),
  number       text not null unique default ('PO-' || lpad(nextval('mk_order_seq')::text, 5, '0')),
  offer_id     uuid not null references mk_offers (id),
  contact_id   uuid not null references mk_contacts (id),
  email        text not null,
  name         text,
  qty          integer not null default 1 check (qty between 1 and 100),
  tier_label   text,
  unit_cents   bigint not null,
  discount_cents bigint not null default 0,
  total_cents  bigint not null,
  deposit_cents bigint not null default 0,
  coupon_id    uuid references mk_coupons (id) on delete set null,
  coupon_code  text,
  funnel_id    uuid,
  status       text not null default 'reserved' check (status in ('reserved', 'paid', 'fulfilled', 'cancelled', 'refunded')),
  licence_key  text,
  paid_at      timestamptz,
  fulfilled_at timestamptz,
  notes        text,
  created_at   timestamptz not null default now()
);
create index if not exists mk_orders_offer_idx on mk_orders (offer_id, status);
create index if not exists mk_orders_contact_idx on mk_orders (contact_id);

create table if not exists mk_redemptions (
  id            uuid primary key default uuid_generate_v4(),
  coupon_id     uuid not null references mk_coupons (id) on delete cascade,
  code          text,
  contact_id    uuid references mk_contacts (id) on delete set null,
  email         text,
  order_id      uuid references mk_orders (id) on delete set null,
  discount_cents bigint not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists mk_redemptions_coupon_idx on mk_redemptions (coupon_id, created_at desc);
create index if not exists mk_redemptions_email_idx on mk_redemptions (lower(email));

-- ---------------------------------------------------------------- forms and funnels
create table if not exists mk_forms (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  slug          text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  headline      text,
  description   text,
  button_label  text not null default 'Subscribe',
  fields        jsonb not null default '[{"key":"first_name","label":"First name","required":false}]'::jsonb,
  list_id       uuid references mk_lists (id) on delete set null,
  tag_id        uuid references mk_tags (id) on delete set null,
  double_opt_in boolean not null default true,
  consent_text  text not null default 'I agree to receive emails from Instracta. I can unsubscribe at any time.',
  success_message text not null default 'Thanks. Please check your inbox to confirm.',
  redirect_url  text,
  status        text not null default 'active' check (status in ('active', 'paused')),
  created_at    timestamptz not null default now()
);

create table if not exists mk_funnels (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  goal        text not null default 'leads' check (goal in ('leads', 'preorder', 'sales', 'webinar')),
  status      text not null default 'draft' check (status in ('draft', 'live', 'paused')),
  list_id     uuid references mk_lists (id) on delete set null,
  tag_id      uuid references mk_tags (id) on delete set null,
  created_at  timestamptz not null default now()
);
create table if not exists mk_funnel_steps (
  id          uuid primary key default uuid_generate_v4(),
  funnel_id   uuid not null references mk_funnels (id) on delete cascade,
  position    int not null default 0,
  kind        text not null default 'landing' check (kind in ('landing', 'optin', 'checkout', 'upsell', 'downsell', 'thanks')),
  slug        text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  title       text not null,
  -- {headline, sub, body, bullets[], cta, image, video, countdown_to, decline_label}
  content     jsonb not null default '{}'::jsonb,
  content_b   jsonb,
  split       int not null default 0 check (split between 0 and 100),
  offer_id    uuid references mk_offers (id) on delete set null,
  coupon_code text,
  -- where "accept"/"decline" lead; null = next step by position
  on_accept   uuid,
  on_decline  uuid,
  created_at  timestamptz not null default now(),
  unique (funnel_id, slug)
);
create index if not exists mk_funnel_steps_funnel_idx on mk_funnel_steps (funnel_id, position);

create table if not exists mk_visits (
  id         bigint generated always as identity primary key,
  funnel_id  uuid not null references mk_funnels (id) on delete cascade,
  step_id    uuid references mk_funnel_steps (id) on delete cascade,
  visitor    text not null,
  contact_id uuid references mk_contacts (id) on delete set null,
  event      text not null check (event in ('view', 'submit', 'accept', 'decline', 'purchase')),
  variant    text not null default 'a',
  utm        jsonb,
  created_at timestamptz not null default now()
);
create index if not exists mk_visits_funnel_idx on mk_visits (funnel_id, step_id, event);
create index if not exists mk_visits_visitor_idx on mk_visits (visitor);

create table if not exists mk_rate (
  key        text primary key,
  window_start timestamptz not null default now(),
  hits       int not null default 0
);

-- ================================================================ functions
create or replace function public.mk_touch(p_contact uuid) returns void
language sql as $$ update mk_contacts set last_activity_at = now() where id = p_contact; $$;

-- Fixed-window rate limit for public endpoints. true = allowed.
create or replace function public.mk_hit(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql as $$
declare r mk_rate;
begin
  insert into mk_rate (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when mk_rate.window_start < now() - make_interval(secs => p_seconds) then 1 else mk_rate.hits + 1 end,
    window_start = case when mk_rate.window_start < now() - make_interval(secs => p_seconds) then now() else mk_rate.window_start end
  returning * into r;
  delete from mk_rate where window_start < now() - interval '1 day';
  return r.hits <= p_max;
end $$;

-- ---- segments --------------------------------------------------------
-- Condition fields: status, source, country, email_domain, tag, list, created_days, active_days,
-- score, event, campaign_opened, campaign_clicked, has_order. Values go through quote_literal only.
create or replace function public.mk_segment_where(p_rules jsonb) returns text
language plpgsql stable as $$
declare
  c jsonb; parts text[] := '{}'; f text; o text; v text; d int; one text;
  glue text := case when coalesce(p_rules->>'match', 'all') = 'any' then ' or ' else ' and ' end;
begin
  for c in select * from jsonb_array_elements(coalesce(p_rules->'conditions', '[]'::jsonb)) loop
    f := c->>'field'; o := coalesce(c->>'op', 'is'); v := c->>'value'; d := nullif(c->>'days', '')::int;
    one := null;
    if f in ('status', 'source', 'country') then
      one := format('c.%I %s %L', f, case when o = 'is_not' then '<>' else '=' end, v);
    elsif f = 'email_domain' then
      one := format('split_part(c.email, %L, 2) %s %L', '@', case when o = 'is_not' then '<>' else '=' end, lower(v));
    elsif f = 'tag' then
      one := format('%s exists (select 1 from mk_contact_tags t where t.contact_id = c.id and t.tag_id = %L::uuid)', case when o = 'is_not' then 'not' else '' end, v);
    elsif f = 'list' then
      one := format('%s exists (select 1 from mk_list_members m where m.contact_id = c.id and m.list_id = %L::uuid)', case when o = 'is_not' then 'not' else '' end, v);
    elsif f = 'created_days' then
      one := format('c.created_at %s now() - make_interval(days => %s)', case when o = 'older' then '<' else '>=' end, coalesce(v::int, 30));
    elsif f = 'active_days' then
      one := format('coalesce(c.last_activity_at, c.created_at) %s now() - make_interval(days => %s)', case when o = 'inactive' then '<' else '>=' end, coalesce(v::int, 30));
    elsif f = 'score' then
      one := format('c.score %s %s', case when o = 'lte' then '<=' else '>=' end, coalesce(v::int, 0));
    elsif f = 'event' then
      one := format('%s exists (select 1 from mk_events e where e.contact_id = c.id and e.type = %L%s)', case when o = 'not_did' then 'not' else '' end, v,
                    case when d is not null then format(' and e.created_at >= now() - make_interval(days => %s)', d) else '' end);
    elsif f = 'campaign_opened' then
      one := format('%s exists (select 1 from mk_messages x where x.contact_id = c.id and x.campaign_id = %L::uuid and x.opened_at is not null)', case when o = 'not_did' then 'not' else '' end, v);
    elsif f = 'campaign_clicked' then
      one := format('%s exists (select 1 from mk_messages x where x.contact_id = c.id and x.campaign_id = %L::uuid and x.clicks > 0)', case when o = 'not_did' then 'not' else '' end, v);
    elsif f = 'has_order' then
      one := format('%s exists (select 1 from mk_orders r where r.contact_id = c.id and r.status in (%L, %L))', case when o = 'is_not' then 'not' else '' end, 'paid', 'fulfilled');
    end if;
    if one is not null then parts := parts || ('(' || one || ')'); end if;
  end loop;
  return case when cardinality(parts) = 0 then 'true' else array_to_string(parts, glue) end;
end $$;

create or replace function public.mk_segment_ids(p_rules jsonb) returns setof uuid
language plpgsql stable as $$
begin
  return query execute 'select c.id from mk_contacts c where ' || public.mk_segment_where(p_rules);
end $$;

create or replace function public.mk_segment_count(p_rules jsonb) returns bigint
language plpgsql stable as $$
declare n bigint;
begin
  if not public.is_admin() then raise exception 'Administrators only'; end if;
  execute 'select count(*) from mk_contacts c where c.status = ''subscribed'' and (' || public.mk_segment_where(p_rules) || ')' into n;
  return n;
end $$;

-- Resolve an audience descriptor {"type":..,"id":..} to SQL over mk_contacts c.
create or replace function public.mk_audience_where(p_aud jsonb) returns text
language plpgsql stable as $$
declare t text := coalesce(p_aud->>'type', 'all'); i uuid := nullif(p_aud->>'id', '')::uuid; r jsonb;
begin
  if t = 'all' then return 'true';
  elsif t = 'list' then return format('exists (select 1 from mk_list_members m where m.contact_id = c.id and m.list_id = %L::uuid)', i);
  elsif t = 'tag' then return format('exists (select 1 from mk_contact_tags g where g.contact_id = c.id and g.tag_id = %L::uuid)', i);
  elsif t = 'segment' then
    select rules into r from mk_segments where id = i;
    return '(' || public.mk_segment_where(coalesce(r, '{}'::jsonb)) || ')';
  end if;
  return 'false';
end $$;


create or replace function public.mk_audience_count(p_aud jsonb, p_exclude jsonb default null) returns bigint
language plpgsql stable as $$
declare n bigint;
begin
  if not public.is_admin() then raise exception 'Administrators only'; end if;
  execute 'select count(*) from mk_contacts c where c.status = ''subscribed'' and (' || public.mk_audience_where(p_aud) || ')'
    || case when p_exclude is not null and coalesce(p_exclude->>'type', '') <> '' then ' and not (' || public.mk_audience_where(p_exclude) || ')' else '' end into n;
  return n;
end $$;

-- Turns a campaign into one queued message per eligible subscriber. With an A/B test only
-- test_pct of the audience is queued now (half A, half B); the rest wait as 'held' for the winner.
create or replace function public.mk_enqueue_campaign(p_campaign uuid) returns int
language plpgsql as $$
declare c mk_campaigns; n int; test_n int; ab_on boolean;
begin
  select * into c from mk_campaigns where id = p_campaign for update;
  if c.id is null then raise exception 'Campaign not found'; end if;
  if exists (select 1 from mk_messages where campaign_id = p_campaign) then
    return (select count(*) from mk_messages where campaign_id = p_campaign);
  end if;
  ab_on := coalesce((c.ab->>'enabled')::boolean, false) and coalesce(c.subject_b, '') <> '';
  execute format($q$
    insert into mk_messages (contact_id, campaign_id, status, variant)
    select c.id, %L::uuid, 'queued', 'a'
    from mk_contacts c
    where c.status = 'subscribed' and (%s) %s
  $q$, p_campaign, public.mk_audience_where(c.audience),
       case when c.exclude is not null and coalesce(c.exclude->>'type', '') <> '' then ' and not (' || public.mk_audience_where(c.exclude) || ')' else '' end);
  select count(*) into n from mk_messages where campaign_id = p_campaign;
  if ab_on and n >= 20 then
    test_n := greatest(2, (n * least(greatest(coalesce((c.ab->>'test_pct')::int, 20), 5), 50) / 100));
    -- random test group; first half stays variant a, second half becomes b, everyone else is held
    with pick as (
      select id, row_number() over (order by random()) rn from mk_messages where campaign_id = p_campaign
    )
    update mk_messages m set
      variant = case when p.rn <= test_n / 2 then 'a' else 'b' end,
      status  = case when p.rn <= test_n then 'queued' else 'held' end
    from pick p where m.id = p.id;
  end if;
  update mk_campaigns set status = 'sending', started_at = coalesce(started_at, now()) where id = p_campaign;
  return n;
end $$;

-- ---- events and automations -----------------------------------------
create or replace function public.mk_emit(p_contact uuid, p_type text, p_meta jsonb default '{}'::jsonb) returns void
language plpgsql as $$
declare a mk_automations;
begin
  insert into mk_events (contact_id, type, meta) values (p_contact, p_type, coalesce(p_meta, '{}'::jsonb));
  update mk_contacts set last_activity_at = now() where id = p_contact;
  for a in select * from mk_automations where status = 'active' and trigger_type = p_type loop
    continue when coalesce(a.trigger_config->>'tag_id', '') <> '' and a.trigger_config->>'tag_id' is distinct from p_meta->>'tag_id';
    continue when coalesce(a.trigger_config->>'list_id', '') <> '' and a.trigger_config->>'list_id' is distinct from p_meta->>'list_id';
    continue when coalesce(a.trigger_config->>'form_id', '') <> '' and a.trigger_config->>'form_id' is distinct from p_meta->>'form_id';
    continue when coalesce(a.trigger_config->>'offer_id', '') <> '' and a.trigger_config->>'offer_id' is distinct from p_meta->>'offer_id';
    continue when not a.re_entry and exists (select 1 from mk_runs r where r.automation_id = a.id and r.contact_id = p_contact);
    continue when exists (select 1 from mk_runs r where r.automation_id = a.id and r.contact_id = p_contact and r.status = 'running');
    insert into mk_runs (automation_id, contact_id) values (a.id, p_contact);
  end loop;
end $$;

create or replace function public.mk_trg_contact() returns trigger
language plpgsql as $$
begin
  if new.status = 'subscribed' and (tg_op = 'INSERT' or old.status is distinct from 'subscribed') then
    perform public.mk_emit(new.id, 'subscribed', jsonb_build_object('source', new.source));
  end if;
  if tg_op = 'UPDATE' and new.status = 'unsubscribed' and old.status is distinct from 'unsubscribed' then
    update mk_runs set status = 'exited', finished_at = now() where contact_id = new.id and status = 'running';
    update mk_messages set status = 'skipped' where contact_id = new.id and status in ('queued', 'held');
  end if;
  return null;
end $$;
-- BEFORE part (stamp unsubscribed_at) and AFTER part are split so the AFTER trigger can insert.
create or replace function public.mk_trg_contact_before() returns trigger
language plpgsql as $$
begin
  if new.status = 'unsubscribed' and (tg_op = 'INSERT' or old.status is distinct from 'unsubscribed') then
    new.unsubscribed_at := coalesce(new.unsubscribed_at, now());
  end if;
  if new.status = 'subscribed' and new.consent_at is null then new.consent_at := now(); end if;
  return new;
end $$;
drop trigger if exists mk_contacts_before on mk_contacts;
create trigger mk_contacts_before before insert or update on mk_contacts for each row execute function public.mk_trg_contact_before();
drop trigger if exists mk_contacts_after on mk_contacts;
create trigger mk_contacts_after after insert or update on mk_contacts for each row execute function public.mk_trg_contact();

create or replace function public.mk_trg_tag() returns trigger
language plpgsql as $$
begin perform public.mk_emit(new.contact_id, 'tag_added', jsonb_build_object('tag_id', new.tag_id)); return null; end $$;
drop trigger if exists mk_contact_tags_after on mk_contact_tags;
create trigger mk_contact_tags_after after insert on mk_contact_tags for each row execute function public.mk_trg_tag();

create or replace function public.mk_trg_list() returns trigger
language plpgsql as $$
begin perform public.mk_emit(new.contact_id, 'list_added', jsonb_build_object('list_id', new.list_id)); return null; end $$;
drop trigger if exists mk_list_members_after on mk_list_members;
create trigger mk_list_members_after after insert on mk_list_members for each row execute function public.mk_trg_list();

-- ---- coupons ---------------------------------------------------------
-- Dry-run: returns {ok, error?, coupon_id, kind, value, discount_cents, trial_days}. Does not redeem.
create or replace function public.mk_coupon_check(p_code text, p_email text, p_plan text default null, p_offer uuid default null, p_amount bigint default 0)
returns jsonb language plpgsql stable as $$
declare cp mk_coupons; cc mk_coupon_codes; v_code text := upper(trim(coalesce(p_code, ''))); disc bigint := 0; uses int; first_ok boolean; seg boolean;
begin
  if v_code = '' then return jsonb_build_object('ok', false, 'error', 'Enter a code'); end if;
  select * into cc from mk_coupon_codes where mk_coupon_codes.code = v_code;
  if cc.code is not null then
    select * into cp from mk_coupons where id = cc.coupon_id;
    if cc.redeemed_at is not null then return jsonb_build_object('ok', false, 'error', 'This code has already been used'); end if;
    if cc.contact_id is not null and p_email is not null and not exists (select 1 from mk_contacts where id = cc.contact_id and email = lower(p_email)) then
      return jsonb_build_object('ok', false, 'error', 'This code belongs to another email address');
    end if;
  else
    select * into cp from mk_coupons where lower(mk_coupons.code) = lower(v_code);
  end if;
  if cp.id is null or not cp.active then return jsonb_build_object('ok', false, 'error', 'Code not valid'); end if;
  if cp.starts_at is not null and now() < cp.starts_at then return jsonb_build_object('ok', false, 'error', 'This code is not active yet'); end if;
  if cp.ends_at is not null and now() > cp.ends_at then return jsonb_build_object('ok', false, 'error', 'This code has expired'); end if;
  if cp.max_redemptions is not null and cp.redeemed >= cp.max_redemptions then return jsonb_build_object('ok', false, 'error', 'This code has been fully redeemed'); end if;
  if cardinality(cp.plan_ids) > 0 and (p_plan is null or not (p_plan = any (cp.plan_ids))) then return jsonb_build_object('ok', false, 'error', 'Not valid for this plan'); end if;
  if cardinality(cp.offer_ids) > 0 and (p_offer is null or not (p_offer = any (cp.offer_ids))) then return jsonb_build_object('ok', false, 'error', 'Not valid for this offer'); end if;
  if coalesce(p_amount, 0) < cp.min_cents then return jsonb_build_object('ok', false, 'error', 'Order is below the minimum for this code'); end if;
  if p_email is not null then
    select count(*) into uses from mk_redemptions where coupon_id = cp.id and lower(email) = lower(p_email);
    if uses >= cp.per_contact_limit then return jsonb_build_object('ok', false, 'error', 'You have already used this code'); end if;
    if cp.first_purchase_only and exists (select 1 from mk_orders where lower(email) = lower(p_email) and status in ('paid', 'fulfilled')) then
      return jsonb_build_object('ok', false, 'error', 'This code is for first purchases only');
    end if;
    if cp.segment_id is not null then
      execute 'select exists (select 1 from mk_contacts c where c.email = lower($1) and (' || public.mk_segment_where((select rules from mk_segments where id = cp.segment_id)) || '))' into seg using p_email;
      if not seg then return jsonb_build_object('ok', false, 'error', 'This code is not available for your account'); end if;
    end if;
  elsif cp.first_purchase_only or cp.segment_id is not null then
    return jsonb_build_object('ok', false, 'error', 'Enter your email first');
  end if;
  if cp.kind = 'percent' then disc := floor(coalesce(p_amount, 0) * cp.value / 100.0);
  elsif cp.kind = 'fixed' then disc := least(cp.value, coalesce(p_amount, 0));
  end if;
  if cp.max_discount_cents is not null then disc := least(disc, cp.max_discount_cents); end if;
  return jsonb_build_object('ok', true, 'coupon_id', cp.id, 'name', cp.name, 'kind', cp.kind, 'value', cp.value,
    'discount_cents', disc, 'trial_days', case when cp.kind = 'trial_days' then cp.value else 0 end, 'stackable', cp.stackable);
end $$;

-- Redeems atomically (row lock) so a code with 1 use can never be spent twice.
create or replace function public.mk_coupon_redeem(p_code text, p_email text, p_plan text, p_offer uuid, p_amount bigint, p_order uuid default null)
returns jsonb language plpgsql as $$
declare chk jsonb; cid uuid; v_code text := upper(trim(p_code)); ct uuid;
begin
  select coupon_id into cid from mk_coupon_codes where mk_coupon_codes.code = v_code;
  if cid is null then select id into cid from mk_coupons where lower(mk_coupons.code) = lower(v_code); end if;
  if cid is null then return jsonb_build_object('ok', false, 'error', 'Code not valid'); end if;
  perform 1 from mk_coupons where id = cid for update;
  chk := public.mk_coupon_check(v_code, p_email, p_plan, p_offer, p_amount);
  if not (chk->>'ok')::boolean then return chk; end if;
  select id into ct from mk_contacts where email = lower(p_email);
  insert into mk_redemptions (coupon_id, code, contact_id, email, order_id, discount_cents)
    values (cid, v_code, ct, lower(p_email), p_order, (chk->>'discount_cents')::bigint);
  update mk_coupons set redeemed = redeemed + 1 where id = cid;
  update mk_coupon_codes set redeemed_at = now() where mk_coupon_codes.code = v_code;
  if ct is not null then perform public.mk_emit(ct, 'coupon_redeemed', jsonb_build_object('coupon_id', cid, 'code', v_code)); end if;
  return chk;
end $$;

-- Best automatic discount (no code needed) for a purchase, or null.
create or replace function public.mk_auto_discount(p_email text, p_plan text, p_offer uuid, p_amount bigint) returns jsonb
language plpgsql stable as $$
declare cp mk_coupons; best jsonb := null; r jsonb;
begin
  for cp in select * from mk_coupons where auto_apply and active and kind <> 'trial_days' loop
    r := public.mk_coupon_check(coalesce(cp.code, 'AUTO'), p_email, p_plan, p_offer, p_amount);
    -- code-less automatic coupons are checked through their id
    if cp.code is null then
      if (cp.starts_at is null or now() >= cp.starts_at) and (cp.ends_at is null or now() <= cp.ends_at)
         and (cp.max_redemptions is null or cp.redeemed < cp.max_redemptions)
         and (cardinality(cp.plan_ids) = 0 or p_plan = any (cp.plan_ids))
         and (cardinality(cp.offer_ids) = 0 or p_offer = any (cp.offer_ids))
         and coalesce(p_amount, 0) >= cp.min_cents then
        r := jsonb_build_object('ok', true, 'coupon_id', cp.id, 'name', cp.name, 'kind', cp.kind, 'value', cp.value,
          'discount_cents', least(coalesce(cp.max_discount_cents, 9e15::bigint), case when cp.kind = 'percent' then floor(coalesce(p_amount, 0) * cp.value / 100.0) else least(cp.value, coalesce(p_amount, 0)) end));
      else r := jsonb_build_object('ok', false);
      end if;
    end if;
    if (r->>'ok')::boolean and (best is null or (r->>'discount_cents')::bigint > (best->>'discount_cents')::bigint) then best := r; end if;
  end loop;
  return best;
end $$;

-- ---- offers and pre-orders -------------------------------------------
-- Current price and tier for an offer, honouring the early-bird ladder and remaining stock.
create or replace function public.mk_offer_state(p_offer uuid) returns jsonb
language plpgsql stable as $$
declare o mk_offers; sold int; t jsonb; acc int := 0; price bigint; label text; left_in_tier int; remaining int;
begin
  select * into o from mk_offers where id = p_offer;
  if o.id is null then return null; end if;
  select coalesce(sum(qty), 0) into sold from mk_orders where offer_id = p_offer and status <> 'cancelled' and status <> 'refunded';
  price := o.price_cents; label := null; left_in_tier := null;
  for t in select * from jsonb_array_elements(o.tiers) loop
    acc := acc + coalesce((t->>'limit')::int, 0);
    if sold < acc then price := (t->>'price_cents')::bigint; label := t->>'label'; left_in_tier := acc - sold; exit; end if;
  end loop;
  remaining := case when o.capacity is null then null else greatest(o.capacity - sold, 0) end;
  return jsonb_build_object('offer_id', o.id, 'sold', sold, 'remaining', remaining, 'price_cents', price, 'tier', label, 'left_in_tier', left_in_tier,
    'open', o.status = 'open' and (o.opens_at is null or now() >= o.opens_at) and (o.closes_at is null or now() <= o.closes_at) and (remaining is null or remaining > 0));
end $$;

-- Places a pre-order atomically: stock check, early-bird price, coupon, contact upsert.
create or replace function public.mk_place_order(p_offer uuid, p_email text, p_name text, p_qty int, p_code text, p_marketing boolean, p_ip text, p_funnel uuid default null)
returns jsonb language plpgsql as $$
declare o mk_offers; st jsonb; em text := lower(trim(p_email)); cid uuid; unit bigint; sub bigint; disc bigint := 0; red jsonb; oid uuid; q int := greatest(1, least(coalesce(p_qty, 1), 100)); auto jsonb; fn text; ln text; dep bigint; cpid uuid; ccode text;
begin
  select * into o from mk_offers where id = p_offer for update;
  if o.id is null then return jsonb_build_object('ok', false, 'error', 'Offer not found'); end if;
  st := public.mk_offer_state(p_offer);
  if not (st->>'open')::boolean then return jsonb_build_object('ok', false, 'error', 'This offer is closed or sold out'); end if;
  if st->>'remaining' is not null and (st->>'remaining')::int < q then return jsonb_build_object('ok', false, 'error', 'Only ' || (st->>'remaining') || ' left'); end if;
  fn := nullif(split_part(trim(coalesce(p_name, '')), ' ', 1), '');
  ln := nullif(trim(substr(trim(coalesce(p_name, '')), length(split_part(trim(coalesce(p_name, '')), ' ', 1)) + 1)), '');
  insert into mk_contacts (email, first_name, last_name, source, status, consent_ip)
    values (em, fn, ln, 'preorder:' || o.slug, case when p_marketing then 'subscribed' else 'pending' end, p_ip)
  on conflict (email) do update set first_name = coalesce(mk_contacts.first_name, excluded.first_name), last_name = coalesce(mk_contacts.last_name, excluded.last_name),
    status = case when p_marketing and mk_contacts.status in ('pending') then 'subscribed' else mk_contacts.status end
  returning id into cid;
  unit := (st->>'price_cents')::bigint;
  sub := unit * q;
  if coalesce(p_code, '') <> '' then
    red := public.mk_coupon_check(p_code, em, o.plan_id, o.id, sub);
    if not (red->>'ok')::boolean then return red; end if;
    disc := (red->>'discount_cents')::bigint; cpid := (red->>'coupon_id')::uuid; ccode := upper(trim(p_code));
  else
    auto := public.mk_auto_discount(em, o.plan_id, o.id, sub);
    if auto is not null then disc := (auto->>'discount_cents')::bigint; cpid := (auto->>'coupon_id')::uuid; end if;
  end if;
  disc := least(disc, sub);
  dep := least(o.deposit_cents * q, sub - disc);
  insert into mk_orders (offer_id, contact_id, email, name, qty, tier_label, unit_cents, discount_cents, total_cents, deposit_cents, coupon_id, coupon_code, funnel_id)
    values (o.id, cid, em, nullif(trim(coalesce(p_name, '')), ''), q, st->>'tier', unit, disc, sub - disc, dep, cpid, ccode, p_funnel)
    returning id into oid;
  if cpid is not null and ccode is not null then perform public.mk_coupon_redeem(ccode, em, o.plan_id, o.id, sub, oid);
  elsif cpid is not null then
    insert into mk_redemptions (coupon_id, contact_id, email, order_id, discount_cents) values (cpid, cid, em, oid, disc);
    update mk_coupons set redeemed = redeemed + 1 where id = cpid;
  end if;
  perform public.mk_emit(cid, 'preorder_placed', jsonb_build_object('offer_id', o.id, 'order_id', oid));
  return jsonb_build_object('ok', true, 'order_id', oid, 'number', (select number from mk_orders where id = oid), 'total_cents', sub - disc,
    'deposit_cents', dep, 'discount_cents', disc, 'currency', o.currency, 'payment_url', o.payment_url, 'name', o.name);
end $$;

-- ---- reporting ---------------------------------------------------------
create or replace view mk_campaign_stats with (security_invoker = true) as
select c.id as campaign_id,
  count(m.id) filter (where m.status = 'sent')                       as sent,
  count(m.id) filter (where m.status in ('queued', 'held', 'sending')) as pending,
  count(m.id) filter (where m.status = 'failed')                     as failed,
  count(m.id) filter (where m.opened_at is not null)                 as opened,
  count(m.id) filter (where m.clicks > 0)                            as clicked,
  count(m.id) filter (where m.unsubscribed_at is not null)           as unsubscribed,
  count(m.id) filter (where m.bounced_at is not null)                as bounced,
  count(m.id) filter (where m.variant = 'a' and m.status = 'sent')   as sent_a,
  count(m.id) filter (where m.variant = 'b' and m.status = 'sent')   as sent_b,
  count(m.id) filter (where m.variant = 'a' and m.opened_at is not null) as opened_a,
  count(m.id) filter (where m.variant = 'b' and m.opened_at is not null) as opened_b,
  count(m.id) filter (where m.variant = 'a' and m.clicks > 0)        as clicked_a,
  count(m.id) filter (where m.variant = 'b' and m.clicks > 0)        as clicked_b
from mk_campaigns c left join mk_messages m on m.campaign_id = c.id
group by c.id;

create or replace view mk_funnel_stats with (security_invoker = true) as
select s.funnel_id, s.id as step_id, s.position, s.title, s.kind,
  count(distinct v.visitor) filter (where v.event = 'view')     as visitors,
  count(distinct v.visitor) filter (where v.event = 'submit')   as submits,
  count(distinct v.visitor) filter (where v.event = 'accept')   as accepts,
  count(distinct v.visitor) filter (where v.event = 'decline')  as declines,
  count(distinct v.visitor) filter (where v.event = 'purchase') as purchases,
  count(distinct v.visitor) filter (where v.event = 'view' and v.variant = 'a')   as views_a,
  count(distinct v.visitor) filter (where v.event = 'view' and v.variant = 'b')   as views_b,
  count(distinct v.visitor) filter (where v.event in ('submit','accept','purchase') and v.variant = 'a') as wins_a,
  count(distinct v.visitor) filter (where v.event in ('submit','accept','purchase') and v.variant = 'b') as wins_b
from mk_funnel_steps s left join mk_visits v on v.step_id = s.id
group by s.funnel_id, s.id, s.position, s.title, s.kind;

create or replace function public.mk_stats() returns jsonb
language plpgsql stable as $$
begin
  if not public.is_admin() then raise exception 'Administrators only'; end if;
  return jsonb_build_object(
    'contacts',      (select count(*) from mk_contacts),
    'subscribed',    (select count(*) from mk_contacts where status = 'subscribed'),
    'pending',       (select count(*) from mk_contacts where status = 'pending'),
    'unsubscribed',  (select count(*) from mk_contacts where status in ('unsubscribed', 'complained', 'bounced')),
    'new_30d',       (select count(*) from mk_contacts where created_at > now() - interval '30 days'),
    'sent_30d',      (select count(*) from mk_messages where status = 'sent' and sent_at > now() - interval '30 days'),
    'opened_30d',    (select count(*) from mk_messages where opened_at > now() - interval '30 days' and sent_at > now() - interval '30 days'),
    'clicked_30d',   (select count(*) from mk_messages where clicks > 0 and sent_at > now() - interval '30 days'),
    'queued',        (select count(*) from mk_messages where status = 'queued'),
    'active_flows',  (select count(*) from mk_automations where status = 'active'),
    'running_flows', (select count(*) from mk_runs where status = 'running'),
    'redemptions_30d', (select count(*) from mk_redemptions where created_at > now() - interval '30 days'),
    'discount_30d',  (select coalesce(sum(discount_cents), 0) from mk_redemptions where created_at > now() - interval '30 days'),
    'preorders',     (select count(*) from mk_orders where status in ('reserved', 'paid', 'fulfilled')),
    'preorder_cents',(select coalesce(sum(total_cents), 0) from mk_orders where status in ('paid', 'fulfilled')),
    'reserved_cents',(select coalesce(sum(total_cents), 0) from mk_orders where status = 'reserved'),
    'growth', (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'n', n) order by d), '[]'::jsonb) from (
        select to_char(date_trunc('week', created_at), 'YYYY-MM-DD') d, count(*) n from mk_contacts where created_at > now() - interval '12 weeks' group by 1) g)
  );
end $$;

-- ================================================================ RLS (administrators only)
do $$
declare t text;
begin
  foreach t in array array['mk_settings','mk_contacts','mk_tags','mk_contact_tags','mk_lists','mk_list_members','mk_segments','mk_events','mk_templates','mk_campaigns','mk_messages','mk_clicks','mk_automations','mk_runs','mk_coupons','mk_coupon_codes','mk_offers','mk_orders','mk_redemptions','mk_forms','mk_funnels','mk_funnel_steps','mk_visits','mk_rate'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "admin all" on %I', t);
    execute format('create policy "admin all" on %I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- audit trail for the money-adjacent tables (reuses the generic trigger from 0003)
do $$
declare t text;
begin
  if exists (select 1 from pg_proc where proname = 'audit_row') then
    foreach t in array array['mk_campaigns','mk_automations','mk_coupons','mk_offers','mk_orders','mk_funnels','mk_forms'] loop
      execute format('drop trigger if exists audit_%1$s on %1$I', t);
      execute format('create trigger audit_%1$s after insert or update or delete on %1$I for each row execute function public.audit_row()', t);
    end loop;
  end if;
end $$;
