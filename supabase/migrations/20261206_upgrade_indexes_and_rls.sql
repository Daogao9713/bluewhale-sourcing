-- ============================================================================
-- Bluewhale Sourcing Production Hardening Migration (Corrected Table Names)
-- Target tables: xy_products, xy_cases, company_news, inquiries
-- ============================================================================

-- 1. Speed up public listing & homepage queries on actual tables
create index if not exists idx_xy_products_status_featured_sort
  on public.xy_products (status, featured, sort_order asc);

create index if not exists idx_xy_cases_status_sort_published
  on public.xy_cases (status, sort_order asc, published_at desc);

create index if not exists idx_company_news_status_published
  on public.company_news (status, published_at desc, created_at desc);

-- 2. Clean up legacy invalid cover_url values in company_news
update public.company_news
set cover_url = null
where cover_url is not null
  and btrim(cover_url) <> ''
  and btrim(cover_url) !~ '^https?://'
  and btrim(cover_url) !~ '^/[^/]';

-- 3. Enhance inquiries table if present
alter table if exists public.inquiries
  add column if not exists status text not null default 'new',
  add column if not exists source text not null default 'website';

create index if not exists idx_inquiries_status_created
  on public.inquiries (status, created_at desc);

-- 4. Distributed serverless rate-limit store & atomic RPC
create table if not exists public.api_rate_limits (
  key text primary key,
  count integer not null default 1,
  reset_at timestamptz not null
);

alter table public.api_rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_reset timestamptz := v_now + make_interval(secs => p_window_seconds);
  v_count integer;
  v_reset_at timestamptz;
begin
  insert into public.api_rate_limits (key, count, reset_at)
  values (p_key, 1, v_reset)
  on conflict (key) do update
  set
    count = case
      when public.api_rate_limits.reset_at <= v_now then 1
      else public.api_rate_limits.count + 1
    end,
    reset_at = case
      when public.api_rate_limits.reset_at <= v_now then v_reset
      else public.api_rate_limits.reset_at
    end
  returning public.api_rate_limits.count, public.api_rate_limits.reset_at
  into v_count, v_reset_at;

  allowed := v_count <= p_limit;
  remaining := greatest(0, p_limit - v_count);
  reset_at := v_reset_at;
  retry_after_seconds := case
    when v_count <= p_limit then 0
    else greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer)
  end;

  return next;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public;
revoke all on function public.check_rate_limit(text, integer, integer) from anon;
revoke all on function public.check_rate_limit(text, integer, integer) from authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
