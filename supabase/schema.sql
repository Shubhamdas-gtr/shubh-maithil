-- ===========================================================================
-- Shubh Maithil — canonical database schema
-- ---------------------------------------------------------------------------
-- STATUS: VERIFIED against the live Supabase project on 2026-11-29.
--
-- Verified by querying the live database directly:
--   * pg_tables   -> RLS enabled on products, store_settings, admins
--   * pg_policies -> all six policies below, names and roles matching exactly
--   * pg_proc     -> is_admin() is SECURITY DEFINER with search_path pinned
--                    to the empty string
--
-- Policy names must match the live database character for character. Each
-- block drops the policy before creating it, so a re-run replaces rather than
-- duplicates. Renaming a policy here without renaming it in the live database
-- will silently create a second policy alongside the first.
--
-- NOT VERIFIED: index existence, and the EXECUTE grants on is_admin().
-- Both are noted inline.
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  category    text not null,
  unit_label  text,
  description text,
  price       numeric(10, 2) not null check (price >= 0),
  image_url   text,
  in_stock    boolean not null default true,
  is_featured boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Index presence is unverified against the live project. Confirm with:
--   select indexname from pg_indexes
--   where schemaname = 'public' and tablename = 'products';
create index if not exists products_category_idx
  on public.products (category);

-- Matches the storefront ordering in src/lib/supabase.ts:
--   .order("is_featured", { ascending: false }).order("name")
create index if not exists products_featured_name_idx
  on public.products (is_featured desc, name);


-- ---------------------------------------------------------------------------
-- store_settings — exactly one row, id = 1
-- ---------------------------------------------------------------------------
create table if not exists public.store_settings (
  id              integer primary key check (id = 1),
  store_name      text not null default 'Shubh Maithil',
  whatsapp_number text not null,
  updated_at      timestamptz not null default now()
);

insert into public.store_settings (id, whatsapp_number)
values (1, '')
on conflict (id) do nothing;


-- ---------------------------------------------------------------------------
-- admins — membership table. Identity lives in auth.users, never here.
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);


-- ---------------------------------------------------------------------------
-- is_admin()
--
-- SECURITY DEFINER is mandatory. The policies below call this function while
-- RLS is active on `admins`; without definer rights the function would run as
-- the caller, see zero rows through RLS, and return false for everyone —
-- including real admins. Admin writes would fail silently.
--
-- `set search_path = ''` (empty) is deliberate: every identifier inside the
-- body must then be schema-qualified, which removes the classic definer
-- privilege-escalation vector where an attacker plants an object in a schema
-- earlier in the search path.
--
-- `(select auth.uid())` is wrapped in a scalar subquery so the planner
-- evaluates it once per statement rather than once per row.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admins
    where user_id = (select auth.uid())
  );
$$;

-- HARDENING — current live grants unverified. Postgres grants EXECUTE to
-- PUBLIC by default on new functions, which would let `anon` call this
-- function. Harmless here (it returns false when auth.uid() is null and leaks
-- nothing), but tightening it is still correct. Verify current state with:
--   select has_function_privilege('anon', 'public.is_admin()', 'execute');
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;


-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.products       enable row level security;
alter table public.store_settings enable row level security;
alter table public.admins         enable row level security;


-- products: public read, admin write
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products" on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products
  for delete
  to authenticated
  using (public.is_admin());


-- store_settings: public read, admin update. No insert or delete policy —
-- the single row is seeded above and must never be duplicated or removed
-- through the API.
drop policy if exists "Public can read settings" on public.store_settings;
create policy "Public can read settings" on public.store_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update settings" on public.store_settings;
create policy "Admins can update settings" on public.store_settings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- admins: RLS enabled with ZERO policies on purpose. Neither anon nor
-- authenticated can read, insert, update or delete. Membership is managed
-- from the Supabase SQL editor / dashboard only, and reached at runtime solely
-- through the SECURITY DEFINER function above.
--
-- Grant access:  insert into public.admins (user_id) values ('<uuid>');
-- Revoke access: delete from public.admins where user_id = '<uuid>';
--
-- NOTE: adding an in-app admin-management screen later would require a
-- deliberate policy here. Do not add one casually — `admins` is currently the
-- one table the client cannot touch at all.
