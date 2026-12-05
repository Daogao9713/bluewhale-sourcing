-- ============================================================================
-- Bluewhale Sourcing Backend Performance & Security Migration
-- Run in Supabase SQL Editor or via `supabase db push`
-- ============================================================================

-- 1. Speed up homepage & listing queries
create index if not exists idx_products_featured_created
  on public.products (featured, created_at desc);

create index if not exists idx_cases_created
  on public.cases (created_at desc);

create index if not exists idx_news_created
  on public.news (created_at desc);

-- 2. Enhance inquiries table for status tracking & source attribution
alter table if exists public.inquiries
  add column if not exists status text not null default 'new',
  add column if not exists source text not null default 'website';

create index if not exists idx_inquiries_status_created
  on public.inquiries (status, created_at desc);
