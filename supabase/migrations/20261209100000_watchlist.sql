-- Watchlist: companies or ETFs a user follows without owning them. One row per (user, stock).
create table if not exists public.watchlist (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  stock_id bigint not null references public.stocks(id) on delete cascade,
  added_at timestamptz not null default now(),
  added_price numeric,  -- close on the day it was added, for "since you started watching"
  primary key (user_id, stock_id)
);

alter table public.watchlist enable row level security;
drop policy if exists "Read own watchlist" on public.watchlist;
drop policy if exists "Add to own watchlist" on public.watchlist;
drop policy if exists "Remove from own watchlist" on public.watchlist;
create policy "Read own watchlist" on public.watchlist for select to authenticated using (auth.uid() = user_id);
create policy "Add to own watchlist" on public.watchlist for insert to authenticated with check (auth.uid() = user_id);
create policy "Remove from own watchlist" on public.watchlist for delete to authenticated using (auth.uid() = user_id);
revoke all on public.watchlist from anon;
grant select, insert, delete on public.watchlist to authenticated;
