# Rencana Pengembangan

Dokumen ini mencatat arah pengembangan dashboard, bukan daftar bug. Urutan di bawah adalah saran prioritas, bukan komitmen.

## Tujuan proyek

Menjadi dashboard Open Data Kota Bandung yang cepat dipakai untuk menjawab pertanyaan seperti: berapa banyak wirausaha baru di suatu kecamatan, jenis usaha apa yang tumbuh, dan bagaimana sebarannya antartahun serta antarwilayah. Situs tetap statis (tanpa backend) selama memungkinkan.

## Sudah tersedia

- Dataset gabungan 26 kecamatan dengan kolom seragam, plus dataset per kecamatan dan data pelatihan.
- Filter kecamatan, tahun, dan pencarian; pemilih kolom per dataset.
- Ringkasan KPI, daftar nama kecamatan/kelurahan, grafik per tahun, kategori terbanyak, dan tren jenis usaha.
- Peta sebaran kontekstual (MapLibre + OpenFreeMap) dengan gelembung yang mengikuti filter.

## Prioritas berikutnya

1. **Filter kelurahan eksplisit.** Dropdown kelurahan yang bergantung pada pilihan kecamatan, menggantikan aksi klik-nama menjadi pencarian. Pertimbangkan multi-pilih untuk kecamatan.
2. **Bagikan tampilan lewat URL.** Simpan dataset, kecamatan, tahun, kolom, dan kata kunci di query string/hash agar tautan bisa dibagikan dan tombol back bekerja.
3. **Ekspor hasil.** Unduh baris hasil filter sebagai CSV dan ekspor grafik/peta sebagai PNG untuk laporan.
4. **Kualitas data.** Normalisasi nama kelurahan yang tidak konsisten (`DUNGUS CARIANG` vs `DUNGUSCARIANG`), deteksi baris duplikat, dan validasi tahun/angka. Tampilkan catatan kualitas data di UI.
5. **Peta lebih informatif.** Gunakan batas kecamatan resmi (GeoJSON) untuk choropleth, bukan titik perkiraan. Sediakan pilihan mode: total, per tahun, atau per jenis usaha teratas.
6. **Performa jangka panjang.** Untuk data yang terus bertambah, pertimbangkan indeks pencarian sederhana atau virtual scroll pada tabel, serta cache agregasi per filter.

## Jangka menengah

- **Perbandingan wilayah.** Pilih dua kecamatan atau lebih dan bandingkan KPI serta trennya dalam satu tampilan.
- **Tabel agregasi.** Ringkasan pivot kecamatan × tahun (dan jenis usaha), bukan hanya tabel baris mentah.
- **Drill-down grafik.** Klik batang tahun atau kategori untuk langsung memfilter dashboard.
- **Metadata sebagai konten.** Tampilkan ringkasan metadata PDF (definisi kolom, satuan, sumber) di halaman detail dataset.
- **Sumber data baru.** Tambahkan dataset Open Data lain (UMKM, pelatihan, izin usaha) dengan skema seragam agar dashboard menjadi pusat data kewirausahaan.
- **Aksesibilitas dan bahasa.** Audit keyboard/fokus, label ARIA untuk grafik dan peta, serta opsi bahasa Indonesia/Inggris.
- **Test otomatis.** Uji parser CSV, agregasi filter, dan pembentukan seri tren dengan Node; uji alur utama dengan Playwright bila sudah ada build tooling.
- **Deployment.** Publikasikan lewat GitHub Pages (folder `docs` atau root) dan tambahkan alur deploy otomatis.

## Arah jangka panjang

- **Generalisasi menjadi penjelajah Open Data.** Pisahkan konfigurasi dataset (judul, kolom kunci, sumber, koordinat) dari kode agar dashboard bisa menampung topik lain tanpa mengubah logika inti.
- **Pipeline data.** Skrip pengambilan berkala dari portal Open Data, normalisasi ke JSON/Parquet, validasi skema, lalu diterbitkan sebagai aset statis. Backend/API hanya jika kebutuhan interaktif menuntut.
- **Widget yang bisa ditanam.** Grafik atau peta per kecamatan yang dapat di-embed di situs lain, dengan atribusi sumber data.
- **Analisis lanjutan.** Deteksi anomali (lonjakan/penurunan jumlah usaha), pangsa jenis usaha per wilayah, dan proyeksi tren sederhana dengan penjelasan batasannya.

## Ide eksperimen

- Peta choropleth kelurahan dengan data kepadatan usaha.
- Pencarian yang menampilkan saran nama pengusaha/jenis usaha.
- Mode cetak/laporan ringkas per kecamatan.
- Tema gelap opsional (jika diminta pengguna, dengan tetap mempertahankan tampilan putih sebagai default).

## Catatan teknis

- Tanpa build step: HTML, CSS, dan JavaScript murni. Data dibaca langsung dari `docs/data`.
- MapLibre GL JS dimuat dari CDN dan memakai gaya OpenFreeMap tanpa API key; koordinat titik masih perkiraan pusat kecamatan.
- Skema CSV tidak seragam; dataset gabungan menormalkannya menjadi lima kolom. Perubahan skema perlu diperiksa di `assets/app.js`.
