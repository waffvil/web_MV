-- Run this in your Supabase SQL editor (Dashboard → SQL Editor → New query)

-- ── Pairs ─────────────────────────────────────────────────────────────────────
create table if not exists pairs (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null,
  creator_id  text not null,
  partner_id  text,
  created_at  timestamptz default now()
);

-- ── Drawings ──────────────────────────────────────────────────────────────────
create table if not exists drawings (
  id          uuid primary key default gen_random_uuid(),
  pair_id     uuid not null references pairs(id) on delete cascade,
  sender_id   text not null,
  image_path  text not null,
  created_at  timestamptz default now()
);

-- Index so realtime filter on pair_id is fast
create index if not exists drawings_pair_id_idx on drawings(pair_id);

-- ── RLS (Row Level Security) ──────────────────────────────────────────────────
alter table pairs    enable row level security;
alter table drawings enable row level security;

-- Allow anyone to read / write pairs (no auth in this app)
create policy "pairs_select" on pairs for select using (true);
create policy "pairs_insert" on pairs for insert with check (true);
create policy "pairs_update" on pairs for update using (true);

-- Allow anyone to read / insert drawings
create policy "drawings_select" on drawings for select using (true);
create policy "drawings_insert" on drawings for insert with check (true);

-- ── Storage bucket ────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
  values ('drawings', 'drawings', true)
  on conflict (id) do nothing;

create policy "drawings_storage_select"
  on storage.objects for select
  using (bucket_id = 'drawings');

create policy "drawings_storage_insert"
  on storage.objects for insert
  with check (bucket_id = 'drawings');

-- ── Realtime ──────────────────────────────────────────────────────────────────
-- Enable realtime for the drawings table
-- Go to: Supabase Dashboard → Database → Replication
-- Toggle ON the "drawings" table under "supabase_realtime" publication
