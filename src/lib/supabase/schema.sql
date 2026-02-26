-- FIREportfolio — Supabase Schema
-- Run in Supabase SQL Editor (Dashboard → SQL → New Query)
-- Requires: auth schema (provided by Supabase)

-- ─── Helper: updated_at trigger ──────────────────────────────

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ─── Portfolios ──────────────────────────────────────────────

create table public.portfolios (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users on delete cascade,
  name       text not null,
  currency   text not null default 'USD'
             check (currency in ('USD', 'CAD', 'EUR', 'GBP')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index portfolios_user_id_idx on public.portfolios (user_id);

create trigger portfolios_updated_at
  before update on public.portfolios
  for each row execute function public.handle_updated_at();

alter table public.portfolios enable row level security;

create policy "Users manage own portfolios"
  on public.portfolios for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── Assets ──────────────────────────────────────────────────

create table public.assets (
  id            uuid primary key default gen_random_uuid(),
  portfolio_id  uuid not null references public.portfolios on delete cascade,
  type          text not null
                check (type in ('stock', 'etf', 'crypto', 'cash', 'bond', 'real_estate', 'other')),
  name          text not null,
  ticker        text,
  quantity      numeric not null default 0,
  cost_basis    numeric not null default 0,
  current_price numeric not null default 0,
  currency      text not null default 'USD'
                check (currency in ('USD', 'CAD', 'EUR', 'GBP')),
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index assets_portfolio_id_idx on public.assets (portfolio_id);

create trigger assets_updated_at
  before update on public.assets
  for each row execute function public.handle_updated_at();

alter table public.assets enable row level security;

create policy "Users manage own assets"
  on public.assets for all
  using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = assets.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.portfolios
      where portfolios.id = assets.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );

-- ─── Snapshots (append-only) ─────────────────────────────────

create table public.snapshots (
  id               uuid primary key default gen_random_uuid(),
  portfolio_id     uuid not null references public.portfolios on delete cascade,
  total_value      numeric not null,
  asset_breakdown  jsonb not null default '{}'::jsonb,
  captured_at      timestamptz not null default now()
);

create index snapshots_portfolio_id_idx on public.snapshots (portfolio_id);
create index snapshots_captured_at_idx on public.snapshots (captured_at);

alter table public.snapshots enable row level security;

-- Read-only for owners, insert-only (no update/delete)
create policy "Users read own snapshots"
  on public.snapshots for select
  using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = snapshots.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );

create policy "Users insert own snapshots"
  on public.snapshots for insert
  with check (
    exists (
      select 1 from public.portfolios
      where portfolios.id = snapshots.portfolio_id
        and portfolios.user_id = auth.uid()
    )
  );

-- ─── FIRE Profiles (one per user) ───────────────────────────

create table public.fire_profiles (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users on delete cascade unique,
  current_age           integer not null default 30,
  target_retirement_age integer not null default 65,
  annual_income         numeric not null default 0,
  monthly_expenses      numeric not null default 0,
  withdrawal_rate       numeric not null default 0.04,
  expected_return       numeric not null default 0.07,
  inflation_rate        numeric not null default 0.03,
  fire_type             text not null default 'regular'
                        check (fire_type in ('lean', 'regular', 'fat', 'coast', 'barista')),
  lean_multiplier       numeric not null default 0.6,
  fat_multiplier        numeric not null default 1.5,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index fire_profiles_user_id_idx on public.fire_profiles (user_id);

create trigger fire_profiles_updated_at
  before update on public.fire_profiles
  for each row execute function public.handle_updated_at();

alter table public.fire_profiles enable row level security;

create policy "Users manage own fire profile"
  on public.fire_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── Goals ───────────────────────────────────────────────────

create table public.goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users on delete cascade,
  name           text not null,
  target_amount  numeric not null default 0,
  current_amount numeric not null default 0,
  target_date    date,
  completed      boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index goals_user_id_idx on public.goals (user_id);

create trigger goals_updated_at
  before update on public.goals
  for each row execute function public.handle_updated_at();

alter table public.goals enable row level security;

create policy "Users manage own goals"
  on public.goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── AI Rate Limiting ────────────────────────────────────────

create table public.ai_rate_events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  action     text not null check (action in ('parse', 'chat')),
  created_at timestamptz not null default now()
);

create index ai_rate_events_lookup on public.ai_rate_events(user_id, action, created_at);

alter table public.ai_rate_events enable row level security;

create policy "Users insert own rate events"
  on public.ai_rate_events for insert
  with check (auth.uid() = user_id);

create policy "Users read own rate events"
  on public.ai_rate_events for select
  using (auth.uid() = user_id);

-- ─── Price Cache (shared across all users) ───────────────────

create table public.price_cache (
  ticker     text primary key,
  price      numeric not null,
  source     text not null check (source in ('finnhub', 'coingecko', 'alpha_vantage')),
  fetched_at timestamptz not null default now()
);

alter table public.price_cache enable row level security;

-- Authenticated users can read; only service role writes (no insert/update policy)
create policy "Authenticated users read price cache"
  on public.price_cache for select
  using (auth.role() = 'authenticated');
