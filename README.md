# Bucket Storage — UAS Cloud Computing (Versi Vercel)

Aplikasi simulasi Bucket Storage berbasis web untuk institusi pendidikan
dengan halaman login (username **admin**, password **admin123**):
5 bucket wajib (bucket-akademik, bucket-dosen, bucket-materi,
bucket-administrasi, bucket-arsip), struktur folder di setiap bucket,
upload file PDF/DOCX/XLSX/JPG dengan drag and drop atau tombol Unggah File,
pencarian file berdasarkan nama, unduh, dan hapus file/folder/bucket.

- **Nama:** Gina Aulia Syafa (241011700711)
- **Mata kuliah:** Cloud Computing, Universitas Pamulang
- **Teknologi:** HTML, CSS, JavaScript (tanpa build, tanpa database)

Versi ini dibuat sebagai situs statis agar dapat di-hosting di **Vercel**.
Lima bucket beserta 18 file contohnya sudah tersedia sejak pertama dibuka.
File yang diunggah tersimpan di penyimpanan browser (IndexedDB), jadi tetap
ada saat halaman dibuka lagi di browser yang sama.

## Cara Membuka di Komputer Sendiri

1. Ekstrak ZIP ini ke sebuah folder, misalnya `bucket-storage`.
2. Klik dua kali file **`index.html`** — aplikasi langsung terbuka di browser.
3. Selesai. Tidak perlu XAMPP, tidak perlu install apa pun.

Kalau halaman kosong (browser tertentu memblokir file lokal), buka lewat
VS Code: buka folder proyek, klik kanan `index.html` → **Open with Live Server**
(perlu ekstensi Live Server). Cara lain: salin folder ke `C:\xampp\htdocs\`,
jalankan Apache, lalu buka `http://localhost/bucket-storage/`.

## Cara Hosting di Vercel

Panduan lengkap langkah demi langkah ada di **PANDUAN_HOSTING_VERCEL.md**.
Ringkasnya sebagai berikut.

### Cara 1 — Vercel CLI (paling cepat)

1. Install Node.js dari https://nodejs.org (kalau belum ada).
2. Buka terminal/CMD di dalam folder proyek ini, lalu jalankan:

   ```
   npm install -g vercel
   vercel
   ```

3. Login ke akun Vercel lewat browser yang terbuka, lalu tekan Enter untuk
   semua pertanyaan (nama proyek bebas, sisanya default).
4. Deploy versi publiknya:

   ```
   vercel --prod
   ```

5. Vercel menampilkan link publik, contoh:
   `https://bucket-storage-xxxx.vercel.app` — link inilah yang dikumpulkan.

### Cara 2 — Lewat GitHub

1. Buat repository baru di GitHub, unggah **isi folder ini**
   (pastikan `index.html` berada di root repository).
2. Buka https://vercel.com → **Add New → Project** → import repository tadi.
3. Framework Preset: **Other**. Build Command dan Output Directory
   dikosongkan saja, lalu klik **Deploy**.
4. Setelah selesai, Vercel memberi link publik `*.vercel.app`.

## Catatan

- Tidak ada build command; Vercel langsung menyajikan `index.html`.
- Ukuran upload maksimum 4 MB per file, format PDF, DOCX, XLSX, JPG.
- Data tersimpan per browser: pengunjung lain melihat 5 bucket dan file
  contoh yang sama, sedangkan file yang kamu unggah tersimpan di browsermu.
- Untuk mengembalikan data ke awal, hapus data situs (site data) browser
  untuk alamat aplikasi ini, lalu muat ulang halaman.
