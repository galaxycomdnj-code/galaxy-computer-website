-- Galaxy Computer: explicit Intel / AMD platform for Motherboards and Processors.
-- Run this migration in the Supabase SQL Editor before deploying the app changes.
alter table public.products
  add column if not exists platform text;

-- Backfill rows where the platform can be inferred reliably from known CPU brands,
-- socket names, processor families, or model/specification text.
update public.products
set platform = case
  when lower(coalesce(brand, '')) = 'intel' then 'Intel'
  when lower(coalesce(brand, '')) = 'amd' then 'AMD'
  when lower(coalesce(name, '') || ' ' || coalesce(model, '') || ' ' || coalesce(specifications, '')) ~ '\\m(core i[0-9]|pentium|celeron|lga[0-9]+|intel)\\M' then 'Intel'
  when lower(coalesce(name, '') || ' ' || coalesce(model, '') || ' ' || coalesce(specifications, '')) ~ '\\m(ryzen|athlon|threadripper|am[0-9]+|amd)\\M' then 'AMD'
  else platform
end
where lower(coalesce(subcategory, '')) in ('motherboard', 'processor')
  and platform is null;

alter table public.products
  drop constraint if exists products_platform_check;

alter table public.products
  add constraint products_platform_check
  check (platform is null or platform in ('Intel', 'AMD'));

comment on column public.products.platform is
  'CPU platform for Motherboard and Processor products: Intel or AMD.';
