# Dashboard Data Wirausaha Kota Bandung

Dashboard statis untuk berkas CSV Open Data Kota Bandung yang tersimpan di folder `docs/data`. Tanpa build step dan tanpa dependensi — cukup HTML, CSS, dan JavaScript.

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
│   ├── app.js          # daftar dataset, gabungan data, kolom, filter, grafik, peta
│   ├── csv.js          # parser CSV tanpa dependensi
│   └── style.css       # tampilan dashboard putih minimal dan responsif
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

- Dataset **Semua kecamatan (gabungan)** yang menyatukan 26 berkas kecamatan (sekitar 24 ribu baris) dengan kolom seragam: kecamatan, kelurahan, nama pengusaha, jenis usaha, dan tahun. Tersedia juga tiap kecamatan terpisah serta 3 data turunan.
- Filter **Kecamatan** dan **Tahun** yang otomatis tersembunyi bila dataset hanya punya satu nilai. Filter berlaku untuk kartu ringkasan, grafik, peta, dan tabel.
- Pemilih kolom: buka menu **Kolom** untuk mencentang field yang ingin ditampilkan. Pilihan disimpan per dataset selama sesi, dengan preset **Semua** dan **Ringkas** (default menyembunyikan kolom kode, ID, dan kolom yang nilainya seragam).
- Kartu ringkasan: jumlah baris, rentang tahun, jumlah kategori/jenis usaha, dan jumlah kelurahan (atau kecamatan pada data gabungan).
- Panel **Wilayah tercakup** berisi nama semua kecamatan dan kelurahan beserta jumlah catatannya. Klik nama kecamatan untuk memfilter, klik nama kelurahan untuk mencari kelurahan tersebut. Tombol **Semua kelurahan** mengembalikan daftar kelurahan dari seluruh kecamatan, dan **Reset filter** menghapus pencarian, filter kecamatan, serta filter tahun sekaligus.
- Grafik batang jumlah catatan per tahun, serta daftar **seluruh kategori/jenis usaha** dengan jumlah dan persentase yang dapat digulir (bukan hanya 8 teratas), mengikuti filter yang aktif.
- Grafik **tren jenis usaha** per tahun dengan pemilih kategori berupa daftar centang: semua jenis usaha tersedia (dengan pencarian di dalam daftar), beberapa kategori bisa dipilih sekaligus, plus opsi total semua kategori. Default menampilkan 5 teratas; ada tombol **5 teratas** dan **Kosongkan**. Tren mengikuti filter lokasi dan pencarian, tetapi sengaja mengabaikan filter tahun agar pola antartahun tetap terlihat.
- Peta sebaran (MapLibre GL JS + OpenFreeMap, tanpa API key) yang mengikuti konteks dashboard: pada data gabungan, gelembung menunjukkan jumlah catatan per kecamatan untuk tahun dan pencarian aktif, dengan kecamatan terpilih disorot; pada dataset satu kecamatan, peta menampilkan kecamatan itu saja. Klik gelembung untuk memfilter tabel.
- Pencarian teks di seluruh kolom, termasuk kolom yang sedang disembunyikan.
- Kolom angka dirata-kanan dan judul kolom dapat diklik untuk mengurutkan.
- Pilihan 25/50/100/250 baris per halaman, dengan navigasi halaman.
- Tautan ke berkas CSV asli dan metadata PDF.

Grafik dan tabel bekerja sepenuhnya offline setelah halaman dimuat. Peta memerlukan koneksi internet karena memuat MapLibre dari CDN dan ubin peta OpenFreeMap; jika gagal, bagian peta menampilkan pesan dan bagian lain tetap berfungsi. Bagian peta disembunyikan untuk dataset pelatihan yang tidak memiliki dimensi kecamatan. Tambahkan `#peta` pada URL untuk memuat peta secara otomatis.

Titik kecamatan pada peta adalah perkiraan pusat kecamatan, bukan batas wilayah resmi.

Header kolom dibaca langsung dari setiap CSV, sehingga perbedaan skema antar berkas (mis. `nama_pengusaha` vs `nama_pemilik`, atau kolom kelurahan yang tidak ada) tetap ditampilkan dengan benar. Pada dataset gabungan, perbedaan tersebut dinormalisasi ke lima kolom di atas.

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

Dataset gabungan dimuat dengan mengambil 26 CSV kecamatan secara paralel, lalu setiap baris dipetakan ke kolom seragam. Hasilnya disimpan di cache agar perpindahan dataset tidak mengunduh ulang.

Filter lokasi, tahun, dan pencarian diterapkan pada satu jalur (`applyFilter`), lalu kartu ringkasan, panel wilayah, grafik, tabel, dan data peta dirender ulang dari hasil filter tersebut. Peta dimuat hanya saat diminta; `app.js` menyuntikkan pustaka MapLibre dan menggambar gelembung dari data yang sudah ada di browser, tanpa mengunduh berkas tambahan.
