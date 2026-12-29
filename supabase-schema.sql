-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Skema Database TemuHari (Ruang Pribadi & Grup Real-time)

create table if not exists public.spaces (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  name text not null,
  emoji text not null default 'calendar',
  description text not null default '',
  is_personal boolean not null default true,
  target_title text not null default 'Target Bulan Ini',
  target_date text not null default '',
  cheers integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.space_members (
  id uuid default gen_random_uuid() primary key,
  space_id uuid not null references public.spaces(id) on delete cascade,
  name text not null,
  avatar text not null default 'initials',
  color text not null default '#3B49DF',
  role text default 'Anggota',
  created_at timestamptz default now()
);

create table if not exists public.activities (
  id uuid default gen_random_uuid() primary key,
  space_id uuid not null references public.spaces(id) on delete cascade,
  title text not null,
  date text not null,
  time text default '09:00',
  member_id text not null,
  category text not null default 'target',
  note text,
  done boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists public.milestones (
  id uuid default gen_random_uuid() primary key,
  space_id uuid not null references public.spaces(id) on delete cascade,
  label text not null,
  emoji text not null default 'target',
  description text not null default '',
  completed_by jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz default now()
);

alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.activities enable row level security;
alter table public.milestones enable row level security;

create policy "Akses bebas spaces TemuHari" on public.spaces for all using (true) with check (true);
create policy "Akses bebas members TemuHari" on public.space_members for all using (true) with check (true);
create policy "Akses bebas activities TemuHari" on public.activities for all using (true) with check (true);
create policy "Akses bebas milestones TemuHari" on public.milestones for all using (true) with check (true);

-- Aktifkan Realtime supaya setiap perubahan kalender & anggota langsung sinkron otomatis!
alter publication supabase_realtime add table public.spaces;
alter publication supabase_realtime add table public.space_members;
alter publication supabase_realtime add table public.activities;
alter publication supabase_realtime add table public.milestones;
