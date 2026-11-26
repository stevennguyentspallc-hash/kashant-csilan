-- 360° product rotation frames
-- Run this once in the Supabase SQL Editor (Project: pcjlnmbxhnmzdlrtlkcw).
-- Stores up to 24 photos per product, taken every 15°, used by the
-- interactive drag-to-rotate viewer on the homepage and product detail page.
-- Products with no rows here simply fall back to the existing static image view.

create table if not exists public.product_rotation_frames (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  frame_index  smallint not null check (frame_index >= 0 and frame_index <= 23),
  image_url    text not null,
  created_at   timestamptz not null default now(),
  unique (product_id, frame_index)
);

create index if not exists product_rotation_frames_product_id_idx
  on public.product_rotation_frames(product_id);

alter table public.product_rotation_frames enable row level security;

-- Public (anon) can read — same as products/product_variants, needed for the
-- storefront viewer.
drop policy if exists "Public read rotation frames" on public.product_rotation_frames;
create policy "Public read rotation frames"
  on public.product_rotation_frames for select
  using (true);

-- Logged-in admin can insert/update/delete from the Admin panel.
drop policy if exists "Authenticated write rotation frames" on public.product_rotation_frames;
create policy "Authenticated write rotation frames"
  on public.product_rotation_frames for all
  to authenticated
  using (true)
  with check (true);
