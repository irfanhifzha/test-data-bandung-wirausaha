# Data Wirausaha Kota Bandung

Penjelajah data (viewer) sederhana untuk berkas CSV Open Data Kota Bandung yang tersimpan di folder `docs/data`. Situs statis tanpa build step dan tanpa dependensi — cukup HTML, CSS, dan JavaScript.

## Prasyarat

- Python 3 (untuk menjalankan web server lokal), atau
- Node.js (`npx serve`), atau web server statis lain.

Browser modern (Chrome, Firefox, Safari, Edge).

## Menjalankan secara lokal

Data dimuat dengan `fetch`, jadi halaman **harus** dibuka lewat web server — membuka `index.html` langsung (`file://`) akan gagal karena browser memblokir permintaan tersebut.

```bash
python -m http.server 8000
```

Buka <http://localhost:8000>.

Alternatif dengan Node.js:

```bash
npx serve .
```

## Struktur proyek

```
.
├── index.html          # halaman viewer
├── assets/
│   ├── app.js          # daftar dataset, fetch, filter, sort, pagination
│   ├── csv.js          # parser CSV tanpa dependensi
│   └── style.css       # tampilan (responsif, mode terang/gelap)
└── docs/
    └── data/
        ├── main/
        │   ├── csv/    # 26 CSV wirausaha baru per kecamatan
        │   └── metadata/
        └── sub/
            ├── csv/    # 3 CSV data turunan
            └── metadata/
```

## Fitur

- Memilih dataset dari 26 kecamatan dan 3 data turunan.
- Kartu ringkasan: jumlah baris, rentang tahun, jumlah kategori/jenis usaha, dan jumlah kelurahan.
- Grafik batang jumlah catatan per tahun dan 8 kategori terbanyak, keduanya mengikuti hasil pencarian.
- Peta sebaran antarkecamatan (MapLibre GL JS + OpenFreeMap, tanpa API key) dengan gelembung berukuran sesuai jumlah catatan; klik gelembung untuk membuka tabel kecamatan tersebut.
- Pencarian teks di seluruh kolom, termasuk kolom yang sedang disembunyikan.
- Kolom yang nilainya sama di semua baris (mis. nama provinsi dan kabupaten) otomatis disembunyikan agar tabel lebih ringkas; centang "Tampilkan semua kolom" untuk melihatnya.
- Kolom angka dirata-kanan dan judul kolom dapat diklik untuk mengurutkan.
- Pilihan 25/50/100/250 baris per halaman, dengan navigasi halaman.
- Tautan ke berkas CSV asli dan metadata PDF.

Grafik dan tabel bekerja sepenuhnya offline setelah halaman dimuat. Peta memerlukan koneksi internet karena memuat MapLibre dari CDN dan ubin peta OpenFreeMap; jika gagal, bagian peta menampilkan pesan dan bagian lain tetap berfungsi. Tambahkan `#peta` pada URL untuk memuat peta secara otomatis.

Titik kecamatan pada peta adalah perkiraan pusat kecamatan, bukan batas wilayah resmi.

Header kolom dibaca langsung dari setiap CSV, sehingga perbedaan skema antar berkas (mis. `nama_pengusaha` vs `nama_pemilik`, atau kolom kelurahan yang tidak ada) tetap ditampilkan dengan benar.

## Menambah dataset baru

1. Letakkan berkas CSV di `docs/data/main/csv/` atau `docs/data/sub/csv/`
   (opsional: metadata PDF di folder `metadata/` dengan nama `<nama-file>_metadata.pdf`).
2. Daftarkan berkas tersebut pada array `DATASETS` di `assets/app.js`:

   ```js
   { group: KECAMATAN, label: 'Nama Kecamatan', path: 'main/csv/nama_berkas.csv' },
   ```

   Untuk dataset kecamatan baru agar muncul di peta, tambahkan juga koordinat perkiraan
   `[bujur, lintang]` pada objek `COORDS` di berkas yang sama.

Daftar dataset memang ditulis manual karena browser tidak dapat membaca isi direktori lewat HTTP.

## Cara kerja singkat

`app.js` mengambil CSV dengan `fetch`, mem-parse-nya lewat `parseCSV()` (mendukung tanda kutip, kutip ganda, CRLF, dan baris baru di dalam sel), lalu merender ringkasan, grafik SVG, tabel, filter, dan pagination di sisi klien. Seluruh data diproses di browser; tidak ada backend.

Peta dimuat hanya saat diminta. `app.js` menyuntikkan pustaka MapLibre, mengambil 26 CSV kecamatan secara paralel, menghitung jumlah catatan per kecamatan, lalu menggambarnya sebagai gelembung di atas gaya peta OpenFreeMap (`liberty` atau `dark` mengikuti tema sistem).
