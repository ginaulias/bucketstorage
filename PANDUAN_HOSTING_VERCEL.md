# Panduan Hosting Bucket Storage di Vercel

Proyek UAS Cloud Computing — Gina Aulia Syafa (241011700711)

Aplikasi Bucket Storage ini berupa situs statis (HTML, CSS, JavaScript)
dengan halaman login, sehingga dapat di-hosting langsung di Vercel
tanpa build command dan tanpa database.

**Akun login aplikasi**

| Username | Password |
|----------|----------|
| admin | admin123 |

---

## 1. Coba Dulu di Komputer Sendiri

1. Ekstrak ZIP proyek ke sebuah folder, misalnya `bucket-storage`.
2. Klik dua kali file **`index.html`** di dalam folder tersebut.
3. Halaman login terbuka. Masuk dengan username `admin` dan
   password `admin123`.
4. Setelah masuk, tampil dashboard berisi 5 bucket:
   bucket-akademik, bucket-dosen, bucket-materi, bucket-administrasi,
   dan bucket-arsip.

Kalau halaman kosong, buka folder proyek di VS Code, klik kanan
`index.html` → **Open with Live Server** (perlu ekstensi Live Server).

Isi folder proyek harus seperti ini (`index.html` di paling luar):

```
bucket-storage/
├── index.html
├── vercel.json
├── README.md
├── PANDUAN_HOSTING_VERCEL.md
└── assets/
    ├── style.css
    ├── app.js
    └── seed-data.js
```

## 2. Hosting Cara 1 — Vercel CLI (Paling Cepat)

### Persiapan (sekali saja)

1. Install **Node.js** dari https://nodejs.org (pilih versi LTS),
   lalu restart terminal/CMD.
2. Buat akun di https://vercel.com (bisa daftar memakai akun GitHub).

### Langkah deploy

1. Buka terminal/CMD **di dalam folder proyek** (folder yang berisi
   `index.html`). Di Windows: buka foldernya di File Explorer,
   klik kanan → **Open in Terminal**.
2. Install Vercel CLI (sekali saja):

   ```
   npm install -g vercel
   ```

3. Jalankan perintah deploy pertama:

   ```
   vercel
   ```

   - Kalau diminta login, browser akan terbuka: klik **Continue**
     untuk menyetujui, lalu kembali ke terminal.
   - `Set up and deploy?` → tekan **Enter** (Yes).
   - `Which scope?` → tekan **Enter** (akun kamu).
   - `Link to existing project?` → tekan **Enter** (No).
   - `What's your project's name?` → ketik nama, misalnya
     `bucket-storage`, lalu Enter. Nama ini menjadi alamat website.
   - `In which directory is your code located?` → tekan **Enter** (`./`).
   - Pertanyaan berikutnya (build settings) → tekan **Enter** terus
     sampai proses selesai.

4. Deploy versi publik (production):

   ```
   vercel --prod
   ```

5. Setelah selesai, terminal menampilkan link **Production**,
   contohnya:

   ```
   https://bucket-storage-xxxx.vercel.app
   ```

   Link inilah yang dibuka dosen dan dikumpulkan. Setiap kali ada
   perubahan file, jalankan lagi `vercel --prod` untuk memperbaruinya.

## 3. Hosting Cara 2 — Lewat GitHub

1. Buat repository baru di GitHub, misalnya `bucket-storage`.
2. Unggah **isi folder proyek** ke repository tersebut.
   Pastikan `index.html` berada di root repository, bukan di dalam
   subfolder lagi.
3. Buka https://vercel.com → **Add New → Project**.
4. Pilih repository `bucket-storage` → **Import**.
5. Pengaturan deploy:
   - **Framework Preset:** Other
   - **Root Directory:** `./` (biarkan)
   - **Build Command:** kosongkan / matikan (Override tidak perlu)
   - **Output Directory:** kosongkan
6. Klik **Deploy**, tunggu sampai muncul tulisan
   *Congratulations*, lalu klik link `*.vercel.app` yang diberikan.
7. Keuntungan cara ini: setiap `git push` ke GitHub, Vercel otomatis
   deploy ulang.

## 4. Pengujian Setelah Deploy

Buka link Vercel-nya, lalu periksa satu per satu:

1. Halaman **login** tampil → masuk dengan `admin` / `admin123`.
2. Dashboard menampilkan **5 bucket** dan total 18 file contoh.
3. Buka **bucket-akademik** → folder Data_Mahasiswa, Data_Nilai,
   Transkrip_Nilai, Kartu_Rencana_Studi tampil.
4. Masuk folder **Data_Nilai**, unggah satu file PDF lewat drag and
   drop atau tombol **Unggah File** → file tampil di tabel.
5. Ketik kata kunci `materi` di kotak pencarian → ditemukan 5 file.
6. Klik **Unduh** pada salah satu file → file terunduh.
7. Klik **Keluar** → kembali ke halaman login.

Kalau ketujuh langkah ini berhasil, aplikasi sudah berjalan di cloud
server dan dapat diakses secara publik.

## 5. Masalah yang Sering Muncul

| Masalah | Penyebab & Solusi |
|---------|-------------------|
| Halaman 404 setelah deploy | `index.html` tidak di root. Pastikan struktur folder seperti Bab 1; di GitHub, `index.html` harus di halaman utama repository. |
| Tampilan polos tanpa warna | Folder `assets` tidak ikut terunggah. Unggah/deploy ulang seluruh isi folder proyek. |
| `vercel` tidak dikenali di CMD | Node.js belum terinstall atau terminal belum direstart. Install Node.js LTS, tutup dan buka lagi terminal, ulangi `npm install -g vercel`. |
| Nama proyek sudah dipakai | Nama `bucket-storage` mungkin sudah dipakai orang lain; Vercel otomatis menambahkan akhiran, atau ganti nama proyek saat ditanya. |
| File yang diunggah tidak terlihat di perangkat lain | Data tersimpan di browser masing-masing (simulasi client-side). Bucket dan file contoh sama untuk semua pengunjung; hasil upload hanya tersimpan di browser yang mengunggah. |
| Ingin mengembalikan data ke awal | Hapus data situs (site data) browser untuk alamat aplikasi, lalu muat ulang halaman. Bucket dan file contoh kembali seperti semula. |

## 6. Catatan

- Ukuran upload maksimum 4 MB per file, format PDF, DOCX, XLSX, JPG.
- Login bersifat simulasi untuk keperluan proyek. Username dan password
  dapat diganti pada berkas `assets/app.js` (variabel `AKUN`).
- Tidak ada biaya: paket gratis Vercel (Hobby) cukup untuk proyek ini.
