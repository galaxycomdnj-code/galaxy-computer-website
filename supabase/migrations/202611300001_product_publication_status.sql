-- Galaxy Computer: product publication workflow
-- Existing catalogue rows remain public; new admin-created products default to Draft.
alter table public.products
  add column if not exists is_published boolean not null default true;

update public.products
set is_published = true
where is_published is null;

create index if not exists products_is_published_created_at_idx
  on public.products (is_published, created_at desc);
