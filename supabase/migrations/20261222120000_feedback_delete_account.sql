-- Feedback: what a person found confusing or broken, and the page they were on.
-- People can only add rows; they are read in the Supabase table editor.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  page text not null,
  message text not null check (char_length(message) between 3 and 2000),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;
drop policy if exists "Send feedback" on public.feedback;
create policy "Send feedback" on public.feedback for insert to authenticated with check (auth.uid() = user_id);
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to authenticated;

-- Delete my account: removes the signed-in user. Every per-user table references auth.users
-- with on delete cascade, so holdings, ideas, practice trades and the watchlist go with it.
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
