# Dashboard Data Wirausaha Kota Bandung

Dashboard statis untuk berkas Open Data Kota Bandung yang tersimpan di folder `docs/data`. Tanpa build step JS dan tanpa backend — cukup HTML, CSS, JavaScript murni, dan bundel JSON terkompilasi.

## Prasyarat

- Python 3 (untuk menjalankan web server lokal dan skrip kompilasi data), atau
- Node.js (`npx serve`), atau web server statis lain.

Browser modern (Chrome, Firefox, Safari, Edge).

## Menjalankan secara lokal

Data dimuat dengan `fetch`, jadi halaman **harus** dibuka lewat web server — membuka `index.html` langsung (`file://`) akan gagal karena browser memblokir permintaan tersebut.

```bash
python -m http.server 8000
```

Buka <http://localhost:8000>.

## Struktur proyek

```text
.
├── index.html                    # halaman dashboard dengan tab Ringkasan, Peta, dan Tabel
├── assets/
│   ├── app.js                    # loader JSON terkompilasi, filter, grafik interaktif, peta, tabel/kartu
│   ├── csv.js                    # utilitas parser CSV (dipertahankan untuk kompatibilitas)
│   └── style.css                 # desain mobile-first responsif
├── scripts/
│   └── build_data.py             # mengompilasi, menormalkan, & mendeteksi duplikat dari CSV mentah
└── docs/
    └── data/
        ├── compiled/             # wirausaha.json & pelatihan.json hasil kompilasi (dimuat dashboard)
        ├── main/                 # 26 CSV wirausaha baru per kecamatan + metadata PDF asli
        └── sub/                  # CSV data pelatihan + metadata PDF asli
```

## Peningkatan & Fitur Utama

- **Data terkompilasi & bebas redundansi:** 26 CSV kecamatan (~3,8 MB, 16 kolom berulang) dikompilasi menjadi satu bundel kompak `docs/data/compiled/wirausaha.json` (~965 KB) dalam satu kali permintaan HTTP. Salinan ganda Antapani di `sub/csv/` tidak lagi ditampilkan ganda.
- **Deteksi duplikat & normalisasi:** 116 baris duplikat identik dideteksi dan disembunyikan secara default (dapat diaktifkan kembali lewat tombol *Tanpa duplikat*), 10 variasi ejaan kelurahan diseragamkan, dan 3.600+ jenis usaha dikelompokkan ke dalam 7 sektor usaha yang bersih.
- **Navigasi 3 Tab:** *Ringkasan & Grafik*, *Peta & Wilayah*, dan *Tabel Data* agar informasi tertata rapi tanpa halaman scroll panjang yang menumpuk.
- **Grafik Interaktif (Hover & Tap):**
  - Batang per tahun dengan tooltip persentase & pertumbuhan YoY, serta klik-untuk-filter tahun.
  - Distribusi sektor usaha (dengan bar yang selalu tampil di desktop maupun ponsel) dan mode *Jenis Detail* dengan pencarian cepat.
  - Peringkat 26 kecamatan (*Terbanyak* / *A–Z*) dengan klik-untuk-filter.
  - Grafik tren multi-tahun dengan crosshair interaktif (mode *Per Sektor*, *Top 5 Kecamatan*, atau *Pilih Jenis*).
- **Dataset Pelatihan Akurat:** Menjumlahkan kolom `jumlah_wub` dan `jumlah_peserta` (bukan sekadar menghitung jumlah baris).
- **Responsif Ponsel:** Filter dapat dilipat dengan badge jumlah filter aktif, KPI 2×2 yang ringkas, dan *Tabel Data* otomatis berubah menjadi tampilan **kartu responsif** pada layar kecil (`<= 720px`).
- **Ekspor & Tautan Berbagi:** Ekspor hasil filter sebagai CSV dan sinkronisasi filter ke URL query string.

## Memperbarui data

Jika ada pembaruan berkas CSV di `docs/data/main/csv/` atau `docs/data/sub/csv/`, jalankan ulang:

```bash
python scripts/build_data.py
```

Skrip akan memperbarui `docs/data/compiled/wirausaha.json` dan `docs/data/compiled/pelatihan.json`.
