create table if not exists public.voucher_sync (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.voucher_sync enable row level security;

revoke all on table public.voucher_sync from anon, authenticated;
grant select, insert, update on table public.voucher_sync to authenticated;

drop policy if exists "Users can read their own voucher data" on public.voucher_sync;
create policy "Users can read their own voucher data"
  on public.voucher_sync for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own voucher data" on public.voucher_sync;
create policy "Users can create their own voucher data"
  on public.voucher_sync for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own voucher data" on public.voucher_sync;
create policy "Users can update their own voucher data"
  on public.voucher_sync for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
