-- =====================================================================
-- Parking Manager — database schema
-- Paste this whole file into: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Safe to re-run: uses "if not exists" / "on conflict" where practical.
-- =====================================================================

-- ------------------------------- TABLES -------------------------------

-- Base/default minimum price per vehicle type (exactly 2 rows: car, bike)
create table if not exists public.pricing_defaults (
  vehicle_type text primary key check (vehicle_type in ('car','bike')),
  min_price    numeric(10,2) not null check (min_price >= 0),
  updated_at   timestamptz   not null default now()
);

-- Date-specific price overrides (car vs bike, per date)
create table if not exists public.daily_prices (
  id           uuid primary key default gen_random_uuid(),
  price_date   date not null,
  vehicle_type text not null check (vehicle_type in ('car','bike')),
  min_price    numeric(10,2) not null check (min_price >= 0),
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (price_date, vehicle_type)
);

-- The permanent parking ledger. Records are NEVER hard-deleted (see RLS below).
create table if not exists public.parking_entries (
  id             uuid primary key default gen_random_uuid(),
  serial_no      bigint generated always as identity unique,  -- auto unique serial (1,2,3,...)
  entry_date     date not null default current_date,
  vehicle_type   text not null check (vehicle_type in ('car','bike')),
  payment_type   text not null check (payment_type in ('cash','online')),
  amount_charged numeric(10,2) not null check (amount_charged >= 0),
  plate_number   text,
  notes          text,
  is_void        boolean not null default false,   -- soft-void instead of delete
  void_reason    text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_entries_active  on public.parking_entries (entry_date) where is_void = false;
create index if not exists idx_entries_vehicle on public.parking_entries (vehicle_type);
create index if not exists idx_entries_payment on public.parking_entries (payment_type);

-- --------------------------- updated_at trigger -----------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_entries_upd  on public.parking_entries;
drop trigger if exists trg_daily_upd    on public.daily_prices;
drop trigger if exists trg_defaults_upd on public.pricing_defaults;

create trigger trg_entries_upd  before update on public.parking_entries  for each row execute function public.set_updated_at();
create trigger trg_daily_upd    before update on public.daily_prices     for each row execute function public.set_updated_at();
create trigger trg_defaults_upd before update on public.pricing_defaults for each row execute function public.set_updated_at();

-- ------------------- effective price = override else default ----------
create or replace function public.effective_min_price(p_date date, p_vehicle_type text)
returns numeric language sql stable security invoker as $$
  select coalesce(
    (select min_price from public.daily_prices
       where price_date = p_date and vehicle_type = p_vehicle_type),
    (select min_price from public.pricing_defaults
       where vehicle_type = p_vehicle_type)
  );
$$;

-- ------------------- day-wise summary view (excludes voids) -----------
create or replace view public.v_daily_summary with (security_invoker = true) as
select
  entry_date,
  count(*) filter (where vehicle_type = 'car')  as car_count,
  count(*) filter (where vehicle_type = 'bike') as bike_count,
  coalesce(sum(amount_charged) filter (where vehicle_type = 'car'), 0)    as car_total,
  coalesce(sum(amount_charged) filter (where vehicle_type = 'bike'), 0)   as bike_total,
  coalesce(sum(amount_charged) filter (where payment_type = 'cash'), 0)   as cash_total,
  coalesce(sum(amount_charged) filter (where payment_type = 'online'), 0) as online_total,
  coalesce(sum(amount_charged), 0)                                        as grand_total
from public.parking_entries
where is_void = false
group by entry_date;

-- ------------------- date-range totals RPC (with filters) -------------
create or replace function public.parking_summary(
  p_from date,
  p_to   date,
  p_vehicle_type text default null,   -- 'car' | 'bike' | null(all)
  p_payment_type text default null    -- 'cash' | 'online' | null(all)
) returns table (
  car_total numeric, bike_total numeric,
  cash_total numeric, online_total numeric,
  grand_total numeric, entry_count bigint
) language sql stable security invoker as $$
  select
    coalesce(sum(amount_charged) filter (where vehicle_type = 'car'), 0),
    coalesce(sum(amount_charged) filter (where vehicle_type = 'bike'), 0),
    coalesce(sum(amount_charged) filter (where payment_type = 'cash'), 0),
    coalesce(sum(amount_charged) filter (where payment_type = 'online'), 0),
    coalesce(sum(amount_charged), 0),
    count(*)
  from public.parking_entries
  where is_void = false
    and entry_date between p_from and p_to
    and (p_vehicle_type is null or vehicle_type = p_vehicle_type)
    and (p_payment_type is null or payment_type = p_payment_type);
$$;

-- ============================= ROW LEVEL SECURITY ====================
-- The app connects with the public "anon" key. RLS is the ONLY real gate.
alter table public.pricing_defaults enable row level security;
alter table public.daily_prices     enable row level security;
alter table public.parking_entries  enable row level security;

-- parking_entries: read / insert / update for anyone. NO DELETE policy
-- => the money ledger can never be destroyed via the app (corrections use is_void=true).
drop policy if exists s_entries on public.parking_entries;
drop policy if exists i_entries on public.parking_entries;
drop policy if exists u_entries on public.parking_entries;
create policy s_entries on public.parking_entries for select to anon using (true);
create policy i_entries on public.parking_entries for insert to anon with check (true);
create policy u_entries on public.parking_entries for update to anon using (true) with check (true);

-- daily_prices: read / insert / update / delete (pure pricing config, not the ledger,
-- so deleting a mistaken override is allowed).
drop policy if exists s_daily on public.daily_prices;
drop policy if exists i_daily on public.daily_prices;
drop policy if exists u_daily on public.daily_prices;
drop policy if exists d_daily on public.daily_prices;
create policy s_daily on public.daily_prices for select to anon using (true);
create policy i_daily on public.daily_prices for insert to anon with check (true);
create policy u_daily on public.daily_prices for update to anon using (true) with check (true);
create policy d_daily on public.daily_prices for delete to anon using (true);

-- pricing_defaults: read / update only (2 fixed rows, never inserted/deleted by app).
drop policy if exists s_def on public.pricing_defaults;
drop policy if exists u_def on public.pricing_defaults;
create policy s_def on public.pricing_defaults for select to anon using (true);
create policy u_def on public.pricing_defaults for update to anon using (true) with check (true);

-- ------------------ privilege grants (defense in depth) --------------
grant usage on schema public to anon;
grant select, insert, update          on public.parking_entries to anon;
grant select, insert, update, delete  on public.daily_prices    to anon;
grant select, update                  on public.pricing_defaults to anon;
grant select on public.v_daily_summary to anon;
grant execute on function public.effective_min_price(date, text)         to anon;
grant execute on function public.parking_summary(date, date, text, text) to anon;

-- ------------------------------- SEED --------------------------------
-- Edit these two starting prices to your real defaults (you can also change
-- them later from the app's Pricing screen).
insert into public.pricing_defaults (vehicle_type, min_price)
values ('car', 50.00), ('bike', 20.00)
on conflict (vehicle_type) do nothing;

-- Done. You should now see 2 rows in pricing_defaults.
