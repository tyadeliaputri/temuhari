-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Upgrade TemuHari untuk mendukung Login Akun (Google & Email) + Sinkron Lintas Perangkat

alter table public.spaces
  add column if not exists owner_id uuid references auth.users(id) on delete set null;

alter table public.space_members
  add column if not exists user_id uuid references auth.users(id) on delete set null;

-- Cegah 1 akun bergabung ganda di ruang yang sama
create unique index if not exists idx_space_members_unique_user
  on public.space_members (space_id, user_id)
  where user_id is not null;

-- Perbarui aturan keamanan (RLS):
-- Ruang Pribadi hanya bisa dilihat & diubah oleh pemilik akunnya sendiri.
-- Ruang Grup bisa diakses & diedit bersama oleh pengguna yang sudah login.
drop policy if exists "Akses bebas spaces TemuHari" on public.spaces;
drop policy if exists "Akses bebas members TemuHari" on public.space_members;
drop policy if exists "Akses bebas activities TemuHari" on public.activities;
drop policy if exists "Akses bebas milestones TemuHari" on public.milestones;

create policy "Spaces diakses pemilik atau grup"
  on public.spaces for all
  to authenticated
  using (is_personal = false or owner_id = auth.uid())
  with check (is_personal = false or owner_id = auth.uid());

create policy "Members diakses pada ruang yang diizinkan"
  on public.space_members for all
  to authenticated
  using (
    exists (
      select 1 from public.spaces s
      where s.id = space_members.space_id
        and (s.is_personal = false or s.owner_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.spaces s
      where s.id = space_members.space_id
        and (s.is_personal = false or s.owner_id = auth.uid())
    )
  );

create policy "Activities diakses pada ruang yang diizinkan"
  on public.activities for all
  to authenticated
  using (
    exists (
      select 1 from public.spaces s
      where s.id = activities.space_id
        and (s.is_personal = false or s.owner_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.spaces s
      where s.id = activities.space_id
        and (s.is_personal = false or s.owner_id = auth.uid())
    )
  );

create policy "Milestones diakses pada ruang yang diizinkan"
  on public.milestones for all
  to authenticated
  using (
    exists (
      select 1 from public.spaces s
      where s.id = milestones.space_id
        and (s.is_personal = false or s.owner_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.spaces s
      where s.id = milestones.space_id
        and (s.is_personal = false or s.owner_id = auth.uid())
    )
  );
