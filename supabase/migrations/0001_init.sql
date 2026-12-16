-- WealthWise schema + Row Level Security.
--
-- Safe to run on a project that already has the `investments` and `goals`
-- tables: it only creates what is missing and (re)creates the policies.
-- Run it in the Supabase SQL editor, or with `supabase db push`.

-- ── investments ────────────────────────────────────────────────
create table if not exists public.investments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  type        text not null,
  amount      numeric not null check (amount >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists investments_user_id_idx on public.investments (user_id);

-- ── goals ──────────────────────────────────────────────────────
create table if not exists public.goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  name           text not null,
  target_amount  numeric not null check (target_amount > 0),
  saved_amount   numeric not null default 0 check (saved_amount >= 0),
  emoji          text,          -- holds the category id ('travel', 'tech', …)
  deadline       date,
  created_at     timestamptz not null default now()
);
create index if not exists goals_user_id_idx on public.goals (user_id);

-- ── user_settings (one row per user) ───────────────────────────
create table if not exists public.user_settings (
  user_id                  uuid primary key references auth.users (id) on delete cascade,
  rebalance_targets        jsonb not null default '{"Stocks":25,"Mutual Funds":25,"ETF":25,"Gold":25}',
  rebalance_threshold_pct  numeric not null default 5 check (rebalance_threshold_pct between 0 and 100),
  risk_profile             text,
  updated_at               timestamptz not null default now()
);

-- ── Row Level Security: every user sees and changes only their own rows ──
alter table public.investments   enable row level security;
alter table public.goals         enable row level security;
alter table public.user_settings enable row level security;

do $$
declare t text;
begin
  foreach t in array array['investments', 'goals', 'user_settings'] loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_insert_own" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_update_own" on public.%1$I', t);
    execute format('drop policy if exists "%1$s_delete_own" on public.%1$I', t);

    execute format('create policy "%1$s_select_own" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s_insert_own" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s_update_own" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s_delete_own" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
