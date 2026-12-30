-- Jalankan SQL ini SEKALI di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Membuat bucket Storage untuk menyimpan snapshot kalender TemuHari ke FigJam

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'figjam-snapshots',
  'figjam-snapshots',
  true,
  5242880, -- 5 MB per file
  array['image/png', 'application/json']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/png', 'application/json'];

-- Siapa pun yang tahu Kode Ruang (mis. TEMU-XXXX) boleh melihat gambar di FigJam Widget
-- tanpa perlu login cookie di dalam Figma.
drop policy if exists "FigJam snapshot public read" on storage.objects;
create policy "FigJam snapshot public read"
  on storage.objects for select
  using (bucket_id = 'figjam-snapshots');

-- Hanya pengguna TemuHari yang sudah login yang bisa upload / memperbarui snapshot.
drop policy if exists "FigJam snapshot auth insert" on storage.objects;
create policy "FigJam snapshot auth insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'figjam-snapshots');

drop policy if exists "FigJam snapshot auth update" on storage.objects;
create policy "FigJam snapshot auth update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'figjam-snapshots')
  with check (bucket_id = 'figjam-snapshots');
