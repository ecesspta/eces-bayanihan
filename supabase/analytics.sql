-- First-party app openings. Accessible only through the server's admin-protected aggregate API.
create table if not exists public.app_analytics_config (
 id integer primary key check (id = 1),
 started_at timestamptz not null default now()
);
create table if not exists public.app_visits (
 event_hash text primary key check (event_hash ~ '^[a-f0-9]{64}$'),
 visitor_hash text not null check (visitor_hash ~ '^[a-f0-9]{64}$'),
 day date not null,
 created_at timestamptz not null default now()
);
create index if not exists app_visits_day on public.app_visits(day);
alter table public.app_analytics_config enable row level security;
alter table public.app_visits enable row level security;
revoke all on public.app_analytics_config, public.app_visits from public, anon, authenticated;
insert into public.app_analytics_config(id) values (1) on conflict do nothing;
