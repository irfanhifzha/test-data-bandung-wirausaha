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
- Pencarian teks di seluruh kolom.
- Urutkan baris dengan klik judul kolom (angka dikenali otomatis).
- Pilihan 25/50/100/250 baris per halaman, dengan navigasi halaman.
- Statistik ringkas: jumlah baris, jumlah kolom, dan rentang tahun.
- Tautan ke berkas CSV asli dan metadata PDF.

Header kolom dibaca langsung dari setiap CSV, sehingga perbedaan skema antar berkas (mis. `nama_pengusaha` vs `nama_pemilik`, atau kolom kelurahan yang tidak ada) tetap ditampilkan dengan benar.

## Menambah dataset baru

1. Letakkan berkas CSV di `docs/data/main/csv/` atau `docs/data/sub/csv/`
   (opsional: metadata PDF di folder `metadata/` dengan nama `<nama-file>_metadata.pdf`).
2. Daftarkan berkas tersebut pada array `DATASETS` di `assets/app.js`:

   ```js
   { group: KECAMATAN, label: 'Nama Kecamatan', path: 'main/csv/nama_berkas.csv' },
   ```

Daftar dataset memang ditulis manual karena browser tidak dapat membaca isi direktori lewat HTTP.

## Cara kerja singkat

`app.js` mengambil CSV dengan `fetch`, mem-parse-nya lewat `parseCSV()` (mendukung tanda kutip, kutip ganda, CRLF, dan baris baru di dalam sel), lalu merender tabel, filter, dan pagination di sisi klien. Seluruh data diproses di browser; tidak ada backend.
