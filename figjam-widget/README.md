# TemuHari Live Frame — Widget FigJam

Widget super ringan (tanpa perlu `npm install` atau build) untuk menampilkan **snapshot HD asli kalender TemuHari** langsung di atas board FigJam kalian.

## Cara Pakai (Cuma Sekali Setup)

1. **Siapkan Supabase Storage (sekali saja):**
   - Buka **Supabase Dashboard → SQL Editor → New Query**.
   - Paste isi file `../supabase-figjam-storage.sql`, lalu klik **Run**.

2. **Kirim snapshot pertama dari web TemuHari:**
   - Buka web TemuHari → klik tombol **FigJam** di header.
   - Klik **Kirim ke FigJam** (dan boleh nyalakan **Auto-Sync saat ada perubahan**).
   - Salin **URL Supabase** dan **Kode Ruang (`TEMU-XXXX`)**.

3. **Pasang Widget di FigJam:**
   - Buka **Figma Desktop App** → masuk ke board FigJam kalian (mis. `GOING S.KOM!`).
   - Buka menu **Widgets → Development → Import widget from manifest...**
   - Pilih file `figjam-widget/manifest.json`.
   - Klik **Atur Koneksi Sekarang**, masukkan **URL Supabase** & **Kode Ruang**, lalu klik **Simpan & Tampilkan**.

## Fitur Widget
- **Tampilan 100% asli TemuHari (2400×1520 Retina PNG)** — tajam saat di-zoom.
- **Tombol `Refresh`** — tarik update terbaru dan langsung berubah untuk semua anggota di board.
- **Tombol `Live`** — buka jendela kecil Auto-Sync (cek otomatis tiap 5 detik saat jendela terbuka).
- **Ukuran bingkai** — pilih *Sedang (760px)*, *Besar (960px)*, atau *HD Penuh (1200px)* dari toolbar widget.
- **Tombol `Buka Web`** — lompat cepat ke `https://temuhari-ten.vercel.app` untuk edit jadwal.
