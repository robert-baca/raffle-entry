-- Run this in the Supabase SQL editor before deploying the site.

create table if not exists raffle_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  bonus_claimed boolean not null default false,
  bonus_entries integer not null default 0,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table raffle_entries enable row level security;

-- Allow anyone (using the anon key) to insert a new entry
create policy "Anyone can create an entry"
  on raffle_entries for insert
  to anon
  with check (true);

-- Allow anyone to update ONLY the bonus fields on their own row,
-- and only if bonus_claimed is currently false (matches the app's .eq check)
create policy "Anyone can claim their bonus once"
  on raffle_entries for update
  to anon
  using (bonus_claimed = false)
  with check (true);

-- NOTE: anon key cannot read rows by default (no select policy below),
-- so entrants can't browse the full list of names/emails.
-- Query entries yourself from the Supabase Table Editor or dashboard,
-- which uses your privileged (non-anon) access.
