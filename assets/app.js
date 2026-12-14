// ============================================================
//  Bucket Storage - versi Vercel (situs statis)
//  UAS Cloud Computing | Universitas Pamulang
//
//  Aplikasi ini berjalan sepenuhnya di browser agar dapat
//  di-hosting di Vercel. Data bucket, folder, dan file yang
//  diunggah tersimpan di penyimpanan browser (IndexedDB),
//  sehingga tetap ada saat halaman dibuka kembali di browser
//  yang sama. Lima bucket wajib beserta file contohnya sudah
//  tersedia sejak pertama kali dibuka. Aplikasi dilengkapi
//  halaman login (admin / admin123).
// ============================================================

(function () {
    'use strict';

    var EKSTENSI_DIIZINKAN = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'];
    var UKURAN_MAKS = 4 * 1024 * 1024; // 4 MB per file
    var MIME = {
        pdf: 'application/pdf',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg'
    };

    // Akun untuk masuk ke aplikasi (ganti di sini bila perlu)
    var AKUN = { username: 'admin', password: 'admin123', nama: 'Administrator' };

    function sudahLogin() {
        try { return localStorage.getItem('bucketStorageLogin') === AKUN.username; }
        catch (e) { return false; }
    }

    var state = null;      // { buckets: [...] }
    var flash = null;      // { pesan, tipe }

    // ---------- Penyimpanan browser (IndexedDB, cadangan localStorage) ----------
    function bukaDb() {
        return new Promise(function (resolve, reject) {
            if (!window.indexedDB) { reject(new Error('IndexedDB tidak tersedia')); return; }
            var req = indexedDB.open('bucket-storage', 1);
            req.onupgradeneeded = function () { req.result.createObjectStore('data'); };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error); };
        });
    }

    function muatState() {
        return bukaDb().then(function (db) {
            return new Promise(function (resolve, reject) {
                var req = db.transaction('data').objectStore('data').get('state');
                req.onsuccess = function () { resolve(req.result || null); };
                req.onerror = function () { reject(req.error); };
            });
        }).catch(function () {
            try {
                var teks = localStorage.getItem('bucketStorageState');
                return teks ? JSON.parse(teks) : null;
            } catch (e) { return null; }
        });
    }

    function simpanState() {
        return bukaDb().then(function (db) {
            return new Promise(function (resolve, reject) {
                var tx = db.transaction('data', 'readwrite');
                tx.objectStore('data').put(state, 'state');
                tx.oncomplete = resolve;
                tx.onerror = function () { reject(tx.error); };
            });
        }).catch(function () {
            try { localStorage.setItem('bucketStorageState', JSON.stringify(state)); } catch (e) { /* abaikan */ }
        });
    }

    // ---------- Fungsi bantu ----------
    function e(teks) {
        return String(teks).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function formatUkuran(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1).replace('.', ',') + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB';
    }

    function formatTanggal(ms) {
        var d = new Date(ms);
        function dua(n) { return (n < 10 ? '0' : '') + n; }
        return dua(d.getDate()) + '-' + dua(d.getMonth() + 1) + '-' + d.getFullYear()
            + ' ' + dua(d.getHours()) + ':' + dua(d.getMinutes());
    }

    function ekstensi(nama) {
        var titik = nama.lastIndexOf('.');
        return titik === -1 ? '' : nama.slice(titik + 1).toLowerCase();
    }

    function infoEkstensi(ext) {
        if (ext === 'pdf') return { label: 'PDF', kelas: 'ext-pdf' };
        if (ext === 'docx') return { label: 'DOCX', kelas: 'ext-docx' };
        if (ext === 'xlsx') return { label: 'XLSX', kelas: 'ext-xlsx' };
        if (ext === 'jpg' || ext === 'jpeg') return { label: 'JPG', kelas: 'ext-jpg' };
        return { label: ext.toUpperCase(), kelas: 'ext-lain' };
    }

    function bersihkanNamaBucket(nama) {
        return nama.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    function bersihkanNamaFolder(nama) {
        return nama.trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, '').replace(/^[_-]+|[_-]+$/g, '');
    }

    function bersihkanNamaFile(nama) {
        var ext = ekstensi(nama);
        var dasar = nama.slice(0, nama.length - ext.length - 1)
            .trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, '');
        return (dasar || 'file') + '.' + ext;
    }

    function namaFileUnik(files, nama) {
        var ada = files.some(function (f) { return f.nama === nama; });
        if (!ada) return nama;
        var ext = ekstensi(nama);
        var dasar = nama.slice(0, nama.length - ext.length - 1);
        var i = 1;
        while (files.some(function (f) { return f.nama === dasar + '_(' + i + ').' + ext; })) i++;
        return dasar + '_(' + i + ').' + ext;
    }

    function cariBucket(nama) {
        return state.buckets.find(function (b) { return b.nama === nama; }) || null;
    }

    function statistikBucket(bucket) {
        var file = bucket.files.length;
        var ukuran = bucket.files.reduce(function (s, f) { return s + f.ukuran; }, 0);
        bucket.folders.forEach(function (folder) {
            file += folder.files.length;
            ukuran += folder.files.reduce(function (s, f) { return s + f.ukuran; }, 0);
        });
        return { folder: bucket.folders.length, file: file, ukuran: ukuran };
    }

    function cariFile(kataKunci) {
        var hasil = [];
        state.buckets.forEach(function (bucket) {
            bucket.files.forEach(function (f) {
                if (f.nama.toLowerCase().indexOf(kataKunci.toLowerCase()) !== -1) {
                    hasil.push({ file: f, bucket: bucket.nama, folder: '' });
                }
            });
            bucket.folders.forEach(function (folder) {
                folder.files.forEach(function (f) {
                    if (f.nama.toLowerCase().indexOf(kataKunci.toLowerCase()) !== -1) {
                        hasil.push({ file: f, bucket: bucket.nama, folder: folder.nama });
                    }
                });
            });
        });
        hasil.sort(function (a, b) { return a.file.nama.localeCompare(b.file.nama); });
        return hasil;
    }

    function urlBucket(bucket, folder) {
        return '#/bucket/' + encodeURIComponent(bucket)
            + (folder ? '/' + encodeURIComponent(folder) : '');
    }

    var IKON_BUCKET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>';
    var IKON_FOLDER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
    var IKON_UPLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>';

    function htmlFlash() {
        if (!flash) return '';
        var html = '<div class="flash flash-' + flash.tipe + '">' + e(flash.pesan) + '</div>';
        flash = null;
        return html;
    }

    function barisFile(file, bucket, folder, tampilkanLokasi) {
        var info = infoEkstensi(ekstensi(file.nama));
        var lokasi = '';
        if (tampilkanLokasi) {
            lokasi = '<td><a href="' + urlBucket(bucket, folder) + '">' + e(bucket)
                + (folder ? ' / ' + e(folder) : '') + '</a></td>';
        }
        return '<tr>'
            + '<td><span class="ext-badge ' + info.kelas + '">' + info.label + '</span>' + e(file.nama) + '</td>'
            + lokasi
            + '<td>' + formatUkuran(file.ukuran) + '</td>'
            + '<td>' + formatTanggal(file.tanggal) + '</td>'
            + '<td class="col-aksi">'
            + '<button class="btn btn-small" data-action="unduh" data-bucket="' + e(bucket)
            + '" data-folder="' + e(folder) + '" data-file="' + e(file.nama) + '">Unduh</button> '
            + '<button class="btn btn-small btn-danger-ghost" data-action="hapus-file" data-bucket="' + e(bucket)
            + '" data-folder="' + e(folder) + '" data-file="' + e(file.nama) + '">Hapus</button>'
            + '</td></tr>';
    }

    // ---------- Tampilan: login ----------
    function perbaruiHeader() {
        var area = document.getElementById('user-area');
        if (!area) return;
        area.innerHTML = sudahLogin()
            ? '<span class="user-chip">' + e(AKUN.nama) + '</span> '
              + '<button class="btn-logout" data-action="keluar">Keluar</button>'
            : '';
    }

    function tampilLogin(app) {
        app.innerHTML = htmlFlash()
            + '<div class="login-wrap"><div class="login-card">'
            + '<span class="brand-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 1.5A4 4 0 0 0 6.5 19h11z"/></svg></span>'
            + '<h1>Masuk ke Bucket Storage</h1>'
            + '<p class="login-sub">Masuk sebagai administrator untuk mengelola bucket, folder, dan file dokumen akademik.</p>'
            + '<form id="form-login" class="form-stack">'
            + '<label>Username<input type="text" id="login-username" placeholder="Masukkan username" autocomplete="username" required></label>'
            + '<label>Password<input type="password" id="login-password" placeholder="Masukkan password" autocomplete="current-password" required></label>'
            + '<button class="btn btn-primary btn-block" type="submit">Masuk</button>'
            + '</form>'
            + '</div></div>';

        document.getElementById('form-login').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var username = document.getElementById('login-username').value.trim();
            var password = document.getElementById('login-password').value;
            if (username === AKUN.username && password === AKUN.password) {
                try { localStorage.setItem('bucketStorageLogin', AKUN.username); } catch (e) { /* abaikan */ }
                flash = { pesan: 'Selamat datang, ' + AKUN.nama + '.', tipe: 'sukses' };
                location.hash = '#/';
                render();
            } else {
                flash = { pesan: 'Username atau password salah.', tipe: 'gagal' };
                render();
            }
        });
    }

    // ---------- Tampilan: dashboard ----------
    function tampilDashboard(app) {
        var totalFile = 0, totalUkuran = 0;
        state.buckets.forEach(function (b) {
            var st = statistikBucket(b);
            totalFile += st.file; totalUkuran += st.ukuran;
        });

        var kartu = state.buckets.map(function (bucket) {
            var st = statistikBucket(bucket);
            return '<article class="bucket-card">'
                + '<div class="bucket-head"><span class="bucket-icon">' + IKON_BUCKET + '</span></div>'
                + '<h3>' + e(bucket.nama) + '</h3>'
                + '<p class="bucket-fungsi">' + e(bucket.fungsi) + '</p>'
                + '<ul class="bucket-meta"><li>' + st.folder + ' folder</li><li>' + st.file
                + ' file</li><li>' + formatUkuran(st.ukuran) + '</li></ul>'
                + '<div class="bucket-actions">'
                + '<a class="btn btn-primary" href="' + urlBucket(bucket.nama, '') + '">Buka Bucket</a>'
                + '<button class="btn btn-danger-ghost" data-action="hapus-bucket" data-bucket="'
                + e(bucket.nama) + '">Hapus</button>'
                + '</div></article>';
        }).join('');

        app.innerHTML = htmlFlash()
            + '<section class="hero"><div>'
            + '<h1>Selamat datang di Bucket Storage</h1>'
            + '<p>Satu tempat penyimpanan berbasis cloud untuk dokumen akademik: data mahasiswa, data dosen, '
            + 'materi perkuliahan, dokumen administrasi, dan arsip. Buat bucket dan folder, unggah file, '
            + 'lalu temukan kembali lewat pencarian.</p></div>'
            + '<div class="stats">'
            + '<div class="stat"><strong>' + state.buckets.length + '</strong><span>Bucket</span></div>'
            + '<div class="stat"><strong>' + totalFile + '</strong><span>File tersimpan</span></div>'
            + '<div class="stat"><strong>' + formatUkuran(totalUkuran) + '</strong><span>Total ukuran</span></div>'
            + '</div></section>'
            + '<div class="layout"><section>'
            + '<h2 class="section-title">Daftar Bucket</h2>'
            + '<div class="bucket-grid">' + kartu + '</div>'
            + '</section>'
            + '<aside class="panel"><h2>Buat Bucket Baru</h2>'
            + '<form id="form-bucket" class="form-stack">'
            + '<label>Nama bucket<input type="text" id="nama-bucket" placeholder="contoh: bucket-perpustakaan" required>'
            + '<small>Huruf kecil, angka, dan tanda hubung.</small></label>'
            + '<label>Fungsi bucket<input type="text" id="fungsi-bucket" placeholder="contoh: Penyimpanan data perpustakaan"></label>'
            + '<button class="btn btn-primary btn-block" type="submit">+ Buat Bucket</button></form>'
            + '<hr><h3>Ketentuan Upload</h3><ul class="rules">'
            + '<li>Format file: <strong>PDF, DOCX, XLSX, JPG</strong></li>'
            + '<li>Ukuran maksimum: <strong>4 MB</strong> per file</li>'
            + '<li>Bisa lewat tombol <strong>Unggah File</strong> atau <strong>drag and drop</strong></li>'
            + '<li>File tersimpan di folder yang dipilih di dalam bucket</li>'
            + '</ul></aside></div>';

        document.getElementById('form-bucket').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var nama = bersihkanNamaBucket(document.getElementById('nama-bucket').value);
            var fungsi = document.getElementById('fungsi-bucket').value.trim();
            if (!nama) { flash = { pesan: 'Nama bucket tidak boleh kosong.', tipe: 'gagal' }; render(); return; }
            if (cariBucket(nama)) { flash = { pesan: 'Bucket "' + nama + '" sudah ada.', tipe: 'gagal' }; render(); return; }
            state.buckets.push({ nama: nama, fungsi: fungsi || 'Bucket kustom', folders: [], files: [] });
            flash = { pesan: 'Bucket "' + nama + '" berhasil dibuat.', tipe: 'sukses' };
            simpanState().then(render);
        });
    }

    // ---------- Tampilan: isi bucket / folder ----------
    function tampilBucket(app, namaBucket, namaFolder) {
        var bucket = cariBucket(namaBucket);
        if (!bucket) { location.hash = '#/'; return; }
        var folderAktif = bucket.folders.find(function (f) { return f.nama === namaFolder; }) || null;
        var filesAktif = folderAktif ? folderAktif.files : bucket.files;
        var st = statistikBucket(bucket);

        var kartuFolder = '<a class="folder-card' + (!folderAktif ? ' active' : '') + '" href="'
            + urlBucket(bucket.nama, '') + '">' + IKON_FOLDER
            + '<span><strong>Root bucket</strong><small>' + bucket.files.length + ' file</small></span></a>';
        kartuFolder += bucket.folders.map(function (folder) {
            return '<div class="folder-card-wrap">'
                + '<a class="folder-card' + (folderAktif && folderAktif.nama === folder.nama ? ' active' : '')
                + '" href="' + urlBucket(bucket.nama, folder.nama) + '">' + IKON_FOLDER
                + '<span><strong>' + e(folder.nama) + '</strong><small>' + folder.files.length + ' file</small></span></a>'
                + '<button class="btn-icon-danger" title="Hapus folder ' + e(folder.nama)
                + '" data-action="hapus-folder" data-bucket="' + e(bucket.nama)
                + '" data-folder="' + e(folder.nama) + '">&times;</button></div>';
        }).join('');

        var tabelFile = filesAktif.length
            ? '<div class="table-wrap"><table><thead><tr><th>Nama File</th><th>Ukuran</th>'
              + '<th>Terakhir Diubah</th><th class="col-aksi">Aksi</th></tr></thead><tbody>'
              + filesAktif.map(function (f) {
                    return barisFile(f, bucket.nama, folderAktif ? folderAktif.nama : '', false);
                }).join('')
              + '</tbody></table></div>'
            : '<p class="empty">Belum ada file di lokasi ini. Unggah file pertama lewat kotak di atas.</p>';

        var pohon = '<li><strong>' + e(bucket.nama) + '/</strong><ul>'
            + bucket.folders.map(function (folder) {
                return '<li>' + e(folder.nama) + '/ <span class="muted">(' + folder.files.length + ' file)</span></li>';
            }).join('') + '</ul></li>';

        app.innerHTML = htmlFlash()
            + '<nav class="breadcrumb"><a href="#/">Semua Bucket</a><span>/</span>'
            + '<a href="' + urlBucket(bucket.nama, '') + '">' + e(bucket.nama) + '</a>'
            + (folderAktif ? '<span>/</span><strong>' + e(folderAktif.nama) + '</strong>' : '')
            + '</nav>'
            + '<section class="bucket-title"><div>'
            + '<h1>' + e(bucket.nama) + (folderAktif ? ' <span class="muted">/ ' + e(folderAktif.nama) + '</span>' : '') + '</h1>'
            + '<p>' + e(bucket.fungsi) + ' &middot; ' + st.folder + ' folder &middot; ' + st.file
            + ' file &middot; ' + formatUkuran(st.ukuran) + '</p></div></section>'
            + '<h2 class="section-title">Folder di dalam bucket ini</h2>'
            + '<div class="folder-grid">' + kartuFolder + '</div>'
            + '<div class="layout"><section>'
            + '<h2 class="section-title">Unggah File ke ' + (folderAktif ? e(folderAktif.nama) : 'Root ' + e(bucket.nama)) + '</h2>'
            + '<form id="form-upload">'
            + '<label class="dropzone" id="dropzone">' + IKON_UPLOAD
            + '<strong>Seret &amp; letakkan file di sini (drag and drop)</strong>'
            + '<span>atau klik untuk memilih file &middot; PDF, DOCX, XLSX, JPG &middot; maks. 4 MB per file</span>'
            + '<span class="dropzone-files" id="dropzone-files"></span>'
            + '<input type="file" id="input-files" multiple accept=".pdf,.docx,.xlsx,.jpg,.jpeg" hidden>'
            + '</label>'
            + '<button class="btn btn-primary" type="submit" style="margin-top:12px">Unggah File</button>'
            + '</form>'
            + '<h2 class="section-title" style="margin-top:32px">File di '
            + (folderAktif ? e(folderAktif.nama) : 'Root bucket') + ' (' + filesAktif.length + ')</h2>'
            + tabelFile
            + '</section>'
            + '<aside class="panel"><h2>Buat Folder Baru</h2>'
            + '<form id="form-folder" class="form-stack">'
            + '<label>Nama folder<input type="text" id="nama-folder" placeholder="contoh: Data_Baru" required>'
            + '<small>Gunakan underscore untuk spasi, contoh: Data_Mahasiswa.</small></label>'
            + '<button class="btn btn-primary btn-block" type="submit">+ Buat Folder</button></form>'
            + '<hr><h3>Struktur Bucket Ini</h3><ul class="tree">' + pohon + '</ul>'
            + '</aside></div>';

        document.getElementById('form-folder').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var nama = bersihkanNamaFolder(document.getElementById('nama-folder').value);
            if (!nama) { flash = { pesan: 'Nama folder tidak boleh kosong.', tipe: 'gagal' }; render(); return; }
            if (bucket.folders.some(function (f) { return f.nama === nama; })) {
                flash = { pesan: 'Folder "' + nama + '" sudah ada di bucket ini.', tipe: 'gagal' }; render(); return;
            }
            bucket.folders.push({ nama: nama, files: [] });
            flash = { pesan: 'Folder "' + nama + '" berhasil dibuat di ' + bucket.nama + '.', tipe: 'sukses' };
            simpanState().then(function () { location.hash = urlBucket(bucket.nama, nama); render(); });
        });

        siapkanUpload(bucket, folderAktif);
    }

    function siapkanUpload(bucket, folderAktif) {
        var dropzone = document.getElementById('dropzone');
        var input = document.getElementById('input-files');
        var label = document.getElementById('dropzone-files');
        var form = document.getElementById('form-upload');

        function tampilkanNama(files) {
            if (!files.length) { label.textContent = ''; return; }
            var nama = [];
            for (var i = 0; i < files.length; i++) nama.push(files[i].name);
            label.textContent = files.length + ' file dipilih: ' + nama.join(', ')
                + ' — klik tombol Unggah File untuk mengirim.';
        }

        input.addEventListener('change', function () { tampilkanNama(input.files); });

        ['dragenter', 'dragover'].forEach(function (event) {
            dropzone.addEventListener(event, function (ev) {
                ev.preventDefault(); dropzone.classList.add('dragover');
            });
        });
        ['dragleave', 'drop'].forEach(function (event) {
            dropzone.addEventListener(event, function (ev) {
                ev.preventDefault(); dropzone.classList.remove('dragover');
            });
        });
        dropzone.addEventListener('drop', function (ev) {
            var files = ev.dataTransfer.files;
            if (!files.length) return;
            unggahFiles(bucket, folderAktif, files);
        });

        form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            if (!input.files.length) {
                flash = { pesan: 'Belum ada file yang dipilih untuk diunggah.', tipe: 'gagal' };
                render();
                return;
            }
            unggahFiles(bucket, folderAktif, input.files);
        });
    }

    function unggahFiles(bucket, folderAktif, fileList) {
        var tujuan = folderAktif ? folderAktif.files : bucket.files;
        var berhasil = [];
        var gagal = [];
        var antrean = Array.prototype.slice.call(fileList);

        function prosesBerikutnya() {
            if (!antrean.length) {
                var lokasi = bucket.nama + (folderAktif ? ' / ' + folderAktif.nama : '');
                if (berhasil.length && !gagal.length) {
                    flash = { pesan: berhasil.length + ' file berhasil diunggah ke ' + lokasi + ': ' + berhasil.join(', '), tipe: 'sukses' };
                } else if (berhasil.length) {
                    flash = { pesan: berhasil.length + ' file berhasil diunggah. Gagal: ' + gagal.join('; '), tipe: 'gagal' };
                } else {
                    flash = { pesan: 'Upload gagal: ' + gagal.join('; '), tipe: 'gagal' };
                }
                simpanState().then(render);
                return;
            }
            var file = antrean.shift();
            var ext = ekstensi(file.name);
            if (EKSTENSI_DIIZINKAN.indexOf(ext) === -1) {
                gagal.push(file.name + ' (format harus PDF, DOCX, XLSX, atau JPG)');
                prosesBerikutnya();
                return;
            }
            if (file.size > UKURAN_MAKS) {
                gagal.push(file.name + ' (ukuran melebihi 4 MB)');
                prosesBerikutnya();
                return;
            }
            var reader = new FileReader();
            reader.onload = function () {
                var namaBersih = namaFileUnik(tujuan, bersihkanNamaFile(file.name));
                tujuan.push({
                    nama: namaBersih,
                    ukuran: file.size,
                    tanggal: Date.now(),
                    data: String(reader.result).split(',')[1] || ''
                });
                berhasil.push(namaBersih);
                prosesBerikutnya();
            };
            reader.onerror = function () {
                gagal.push(file.name + ' (gagal dibaca)');
                prosesBerikutnya();
            };
            reader.readAsDataURL(file);
        }
        prosesBerikutnya();
    }

    // ---------- Tampilan: pencarian ----------
    function tampilPencarian(app, kataKunci) {
        var hasil = cariFile(kataKunci);
        var isi = hasil.length
            ? '<div class="table-wrap"><table><thead><tr><th>Nama File</th><th>Lokasi (Bucket / Folder)</th>'
              + '<th>Ukuran</th><th>Terakhir Diubah</th><th class="col-aksi">Aksi</th></tr></thead><tbody>'
              + hasil.map(function (h) { return barisFile(h.file, h.bucket, h.folder, true); }).join('')
              + '</tbody></table></div>'
            : '<p class="empty">Tidak ada file yang cocok dengan kata kunci &ldquo;' + e(kataKunci)
              + '&rdquo;. Coba kata kunci lain, misalnya sebagian nama file.</p>';

        app.innerHTML = htmlFlash()
            + '<nav class="breadcrumb"><a href="#/">Semua Bucket</a><span>/</span><strong>Pencarian</strong></nav>'
            + '<section class="bucket-title"><div>'
            + '<h1>Hasil pencarian: &ldquo;' + e(kataKunci) + '&rdquo;</h1>'
            + '<p>Ditemukan ' + hasil.length + ' file yang namanya mengandung kata kunci tersebut di seluruh bucket.</p>'
            + '</div><a class="btn" href="#/">Kembali ke Daftar Bucket</a></section>'
            + isi;
    }

    // ---------- Aksi global (unduh & hapus) ----------
    document.addEventListener('click', function (ev) {
        var tombol = ev.target.closest('[data-action]');
        if (!tombol) return;
        var aksi = tombol.getAttribute('data-action');
        if (aksi === 'keluar') {
            try { localStorage.removeItem('bucketStorageLogin'); } catch (e) { /* abaikan */ }
            flash = { pesan: 'Anda telah keluar dari Bucket Storage.', tipe: 'sukses' };
            location.hash = '#/';
            render();
            return;
        }
        var bucket = cariBucket(tombol.getAttribute('data-bucket'));
        if (!bucket) return;
        var namaFolder = tombol.getAttribute('data-folder') || '';
        var folder = bucket.folders.find(function (f) { return f.nama === namaFolder; }) || null;
        var daftar = folder ? folder.files : bucket.files;
        var namaFile = tombol.getAttribute('data-file') || '';

        if (aksi === 'hapus-bucket') {
            if (!confirm('Hapus bucket ' + bucket.nama + ' beserta seluruh folder dan file di dalamnya?')) return;
            state.buckets = state.buckets.filter(function (b) { return b.nama !== bucket.nama; });
            flash = { pesan: 'Bucket "' + bucket.nama + '" beserta isinya berhasil dihapus.', tipe: 'sukses' };
            simpanState().then(render);
        } else if (aksi === 'hapus-folder' && folder) {
            if (!confirm('Hapus folder ' + folder.nama + ' beserta file di dalamnya?')) return;
            bucket.folders = bucket.folders.filter(function (f) { return f.nama !== folder.nama; });
            flash = { pesan: 'Folder "' + folder.nama + '" beserta isinya berhasil dihapus.', tipe: 'sukses' };
            simpanState().then(function () { location.hash = urlBucket(bucket.nama, ''); render(); });
        } else if (aksi === 'hapus-file') {
            if (!confirm('Hapus file ' + namaFile + '?')) return;
            var sisa = daftar.filter(function (f) { return f.nama !== namaFile; });
            if (folder) folder.files = sisa; else bucket.files = sisa;
            flash = { pesan: 'File "' + namaFile + '" berhasil dihapus.', tipe: 'sukses' };
            simpanState().then(render);
        } else if (aksi === 'unduh') {
            var file = daftar.find(function (f) { return f.nama === namaFile; });
            if (!file) return;
            var a = document.createElement('a');
            a.href = 'data:' + (MIME[ekstensi(file.nama)] || 'application/octet-stream')
                + ';base64,' + file.data;
            a.download = file.nama;
            document.body.appendChild(a);
            a.click();
            a.remove();
        }
    });

    // ---------- Routing ----------
    function render() {
        var app = document.getElementById('app');
        perbaruiHeader();
        var topbar = document.getElementById('topbar');
        if (topbar) topbar.style.display = sudahLogin() ? '' : 'none';
        if (!sudahLogin()) {
            tampilLogin(app);
            window.scrollTo(0, 0);
            return;
        }
        var hash = location.hash || '#/';
        var bagian = hash.replace(/^#\//, '').split('/').map(decodeURIComponent);
        if (bagian[0] === 'bucket' && bagian[1]) {
            tampilBucket(app, bagian[1], bagian[2] || '');
        } else if (bagian[0] === 'cari' && bagian[1]) {
            document.getElementById('input-cari').value = bagian[1];
            tampilPencarian(app, bagian[1]);
        } else {
            tampilDashboard(app);
        }
        window.scrollTo(0, 0);
    }

    document.getElementById('form-cari').addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (!sudahLogin()) return;
        var q = document.getElementById('input-cari').value.trim();
        if (q) location.hash = '#/cari/' + encodeURIComponent(q);
    });

    window.addEventListener('hashchange', render);

    // ---------- Mulai ----------
    muatState().then(function (tersimpan) {
        if (tersimpan && tersimpan.buckets) {
            state = tersimpan;
        } else {
            state = { buckets: JSON.parse(JSON.stringify(window.SEED_BUCKETS || [])) };
            return simpanState();
        }
    }).then(render).catch(function () {
        state = { buckets: JSON.parse(JSON.stringify(window.SEED_BUCKETS || [])) };
        render();
    });
})();
