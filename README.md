# TemuHari — Kalender Pribadi & Ruang Bersama

**TemuHari** adalah web kalender interaktif dengan tampilan bersih dan netral. Kamu bisa mulai menggunakannya untuk agenda pribadi, lalu kapan saja membuat grup baru dan mengundang teman melalui link atau kode undangan agar bisa mengisi, mengedit, dan mencentang kalender bersama secara real-time.

## Fitur Utama
- **Ruang Pribadi Default** — langsung siap dipakai sendiri, nama dan avatar bebas diubah.
- **Buat Grup & Undang Teman** — klik **Buat Grup** (tersedia template *Ruang Bebas*, *Skripsi / Akademik*, dan *Acara / Perjalanan*), lalu bagikan **Kode Undangan (`TEMU-XXXX`)** atau **Link Undangan**.
- **Gabung via Link / Kode** — teman cukup membuka link atau memasukkan kode, mengisi nama panggilan, memilih avatar netral dan warna, lalu langsung ikut mengisi dan mengedit jadwal secara real-time.
- **Target & Milestone Fleksibel** — bebas ubah judul target dan tambah atau hapus tahap pencapaian untuk setiap ruang.
- **2 Pilihan Tema Warna** — **Cobalt** (biru modern) dan **Sand** (hangat netral).
- **Sinkronisasi Real-time Supabase** (otomatis berjalan di Mode Lokal jika Supabase belum dihubungkan).

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

## Menghubungkan ke Supabase (Sinkronisasi Lintas Perangkat)
1. Buat proyek gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tempel seluruh isi file `supabase-schema.sql`, lalu klik **Run**.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key** ke file `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
4. Deploy ke [vercel.com](https://vercel.com) dengan menambahkan kedua environment variables tersebut.
