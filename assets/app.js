/* Dashboard Wirausaha Baru Kota Bandung - compiled JSON explorer, interactive charts, map & responsive table. */
(function () {
  'use strict';

  var MAPLIBRE_VERSION = '5.24.1';
  var MAPLIBRE_JS = 'https://unpkg.com/maplibre-gl@' + MAPLIBRE_VERSION + '/dist/maplibre-gl.js';
  var MAPLIBRE_CSS = 'https://unpkg.com/maplibre-gl@' + MAPLIBRE_VERSION + '/dist/maplibre-gl.css';
  var MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
  var BANDUNG_CENTER = [107.6191, -6.9175];

  var SECTOR_COLORS = {
    'Kuliner dan F&B': '#0f766e',
    'Perdagangan & Warung': '#2563eb',
    'Fashion & Konveksi': '#db2777',
    'Kerajinan & Alas Kaki': '#d97706',
    'Jasa & Keterampilan': '#7c3aed',
    'Teknologi & Kreatif': '#0891b2',
    'Lainnya': '#475569',
    'Tidak Tercatat': '#94a3b8'
  };

  var SERIES_PALETTE = ['#0f766e', '#2563eb', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#475569', '#059669'];

  var DATASET_SCHEMAS = {
    wirausaha: {
      id: 'wirausaha',
      label: 'Wirausaha Baru Kota Bandung',
      metricMode: 'count',
      metricUnit: 'catatan',
      hasMap: true,
      columns: [
        { key: 'id', label: 'ID', numeric: true, defaultVisible: false, filterType: 'text' },
        { key: 'kode_provinsi', label: 'Kode Prov', defaultVisible: false, filterType: 'select' },
        { key: 'nama_provinsi', label: 'Provinsi', defaultVisible: false, filterType: 'select' },
        { key: 'bps_kode_kabupaten_kota', label: 'BPS Kode Kab/Kota', defaultVisible: false, filterType: 'select' },
        { key: 'bps_nama_kabupaten_kota', label: 'BPS Kab/Kota', defaultVisible: false, filterType: 'select' },
        { key: 'bps_kode_kecamatan', label: 'BPS Kode Kec', defaultVisible: false, filterType: 'select' },
        { key: 'kemendagri_kode_kecamatan', label: 'Kemendagri Kode Kec', defaultVisible: false, filterType: 'select' },
        { key: 'kecamatan', label: 'Kecamatan', defaultVisible: true, filterType: 'select' },
        { key: 'kelurahan', label: 'Kelurahan', defaultVisible: true, filterType: 'select' },
        { key: 'nama_pengusaha', label: 'Nama Pengusaha', defaultVisible: true, filterType: 'text' },
        { key: 'jenis_usaha', label: 'Jenis Usaha', defaultVisible: true, filterType: 'text', datalist: true },
        { key: 'sektor', label: 'Sektor', defaultVisible: true, filterType: 'select' },
        { key: 'tahun', label: 'Tahun', numeric: true, defaultVisible: true, filterType: 'select' }
      ]
    },
    pelatihan_dasar: {
      id: 'pelatihan_dasar',
      label: 'Wirausaha Baru Berdasarkan Pelatihan Dasar',
      metricMode: 'sum',
      metricKey: 'jumlah',
      metricUnit: 'peserta',
      categoryKey: 'pelatihan',
      hasMap: false,
      columns: [
        { key: 'pelatihan', label: 'Pelatihan Dasar', defaultVisible: true, filterType: 'select' },
        { key: 'jumlah', label: 'Jumlah WUB', numeric: true, defaultVisible: true, filterType: 'number' },
        { key: 'satuan', label: 'Satuan', defaultVisible: false, filterType: 'select' },
        { key: 'tahun', label: 'Tahun', numeric: true, defaultVisible: true, filterType: 'select' }
      ]
    },
    pelatihan_masyarakat: {
      id: 'pelatihan_masyarakat',
      label: 'Masyarakat Mengikuti Pelatihan Kewirausahaan',
      metricMode: 'sum',
      metricKey: 'jumlah',
      metricUnit: 'peserta',
      categoryKey: 'jenis',
      hasMap: false,
      columns: [
        { key: 'bidang', label: 'Bidang Pelatihan', defaultVisible: false, filterType: 'select' },
        { key: 'jenis', label: 'Jenis Pelatihan', defaultVisible: true, filterType: 'text' },
        { key: 'lokasi', label: 'Lokasi', defaultVisible: true, filterType: 'text' },
        { key: 'lembaga', label: 'Lembaga Kerjasama', defaultVisible: true, filterType: 'text' },
        { key: 'jumlah', label: 'Jumlah Peserta', numeric: true, defaultVisible: true, filterType: 'number' },
        { key: 'satuan', label: 'Satuan', defaultVisible: false, filterType: 'select' },
        { key: 'tahun', label: 'Tahun', numeric: true, defaultVisible: true, filterType: 'select' }
      ]
    }
  };

  var cache = {
    wirausaha: null,
    pelatihan: null
  };

  var state = {
    datasetId: 'wirausaha',
    tab: 'overview',
    rows: [],
    filtered: [],
    tableFiltered: [],
    colFilters: {},
    meta: null,
    sources: [],
    pelatihanInfo: null,
    filters: {
      search: '',
      kecamatan: '',
      kelurahan: '',
      sektor: '',
      tahun: '',
      dedupe: true,
      dedupeCrossYear: true
    },
    categoryMode: 'sektor',
    categorySearch: '',
    kecSort: 'count',
    trendMode: 'sektor',
    trendOptions: [],
    trendSelection: [],
    hiddenSeries: {},
    visibleCols: [],
    columnPrefs: {},
    sortKey: null,
    sortDir: 1,
    page: 1,
    perPage: 50,
    dirtyTabs: { overview: false, map: false, table: false, ai: false },
    mapState: 'idle',
    map: null,
    coordsMap: {}
  };

  function $(id) {
    return document.getElementById(id);
  }

  function norm(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function isNarrow() {
    return window.matchMedia('(max-width: 720px)').matches;
  }

  function fmt(num) {
    var n = Number(num);
    if (!isFinite(n)) return String(num);
    return n.toLocaleString('id-ID');
  }

  function fmtCompact(num) {
    var n = Number(num);
    if (!isFinite(n)) return String(num);
    if (n >= 1000000) return (n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
    if (n >= 1000) return (n / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' rb';
    return String(n);
  }

  function fmtPct(part, total) {
    if (!total) return '0%';
    var pct = (part / total) * 100;
    if (pct > 0 && pct < 0.1) return '<0,1%';
    return pct.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%';
  }

  function renderAINarrative(rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal, aiData) {
    var root = document.getElementById('aiReportRoot');
    if (!root) return;

    var n1 = document.createElement('h3');
    n1.className = 'ai-h';
    n1.textContent = 'Apa yang ditunjukkan angka';
    root.appendChild(n1);

    var cTopsector = sectorTop[0];
    var cTopjenis = jenisTop[0];
    var cTopkec = kecTop[0];
    var cSecondSector = sectorTop[1];

    var body = document.createElement('p');
    body.className = 'ai-body';
    body.innerHTML = 'Dari catatan yang disaring, sektor terbesar adalah <strong>' + cTopsector.name + '</strong> dengan ' + fmt(cTopsector.value) + ' catatan (' + fmtPct(cTopsector.value, sectorTotal) + ' dari ' + fmt(sectorTotal) + ' catatan yang memiliki sektor). Ia mengungguli <strong>' + cSecondSector.name + '</strong> (' + fmt(cSecondSector.value) + ' catatan, ' + fmtPct(cSecondSector.value, sectorTotal) + ').';
    root.appendChild(body);

    var body2 = document.createElement('p');
    body2.className = 'ai-body';
    body2.innerHTML = 'Di tingkat jenis usaha (detail), jenis terbanyak adalah <strong>' + cTopjenis.name + '</strong> dengan ' + fmt(cTopjenis.value) + ' catatan, diikuti oleh <strong>' + jenisTop[1].name + '</strong> (' + fmt(jenisTop[1].value) + ') dan <strong>' + jenisTop[2].name + '</strong> (' + fmt(jenisTop[2].value) + '). Kecamatan dengan kontribusi terbanyak (setelah pembersihan duplikat) adalah <strong>' + cTopkec.name + '</strong> (' + fmt(cTopkec.value) + ' catatan unik).';

    if (aiData) {
      var top5SectorShare = 0;
      var top5SectorLabel = [];
      for (var si = 0; si < Math.min(5, aiData.sectorTop.length); si++) {
        top5SectorShare += aiData.sectorTop[si].value;
        top5SectorLabel.push(aiData.sectorTop[si].name + ' (' + fmtPct(aiData.sectorTop[si].value, sectorTotal) + ')');
      }
      body2.innerHTML += ' Lima sektor teratas bersama-sama menampung ' + fmtPct(top5SectorShare, sectorTotal) + ' catatan: ' + top5SectorLabel.join(', ') + '. Tercatat ' + fmt(aiData.jenisTop.length) + ' jenis usaha berbeda dan ' + fmt(aiData.kelurahanCount) + ' kelurahan, jadi datanya cukup beragam, tetapi terkonsentrasi di beberapa kelompok besar.';
    }
    root.appendChild(body2);

    if (aiData) {
      renderAIExplorer(root, aiData, sectorColor);
      renderAIYearSection(root, aiData);
      renderAISectorYearMatrix(root, aiData);
    }

    var explain = document.createElement('h3');
    explain.className = 'ai-h';
    explain.textContent = 'Mengapa "Kuliner dan F&B" lebih besar secara sektor, padahal "Perdagangan" paling banyak secara jenis usaha';
    root.appendChild(explain);

    var expBody = document.createElement('p');
    expBody.className = 'ai-body';
    expBody.innerHTML = 'Ini bukan kontradiksi, melainkan akibat cara dataset dan sistem klasifikasi sektor bekerja:';
    root.appendChild(expBody);

    var points = [
      '<strong>Sektor dibuat dari jenis usaha, bukan sektor asli petugas input.</strong> Sistem klasifikasi di dashboard mengelompokkan ribuan variasi jenis usaha ke dalam 7 sektor. Jadi sector "Kuliner dan F&B" bisa lebih besar meskipun jenis usaha mentahnya tersebar.' ,

      '<strong>"Perdagangan" sebagai jenis usaha adalah label sangat umum.</strong> Banyak pengusaha hanya menulis "Perdagangan", "Jual", "Toko", atau variasi serupa. Label itu menangkap segala bentuk jual beli, termasuk yang intinya justru menjual makanan/minuman.' ,

      '<strong>Banyak "jualan" yang sebenarnya fokusnya makanan/minuman masuk ke Kuliner dan F&B.</strong> Jika jenis usaha mengandung kata makanan/minuman (mie, kue, kopi, catering, warteg, dst), sistem akan kemas ke Kuliner dan F&B. Jadi: jumlah usaha berdasarkan <em>label jenis mentah</em> memang Perdagangan terbanyak, tetapi ketika dikelompokkan ke sektor, cluster Kuliner & F&B bisa lebih besar karena banyak usaha makanan yang sebelumnya tertulis sebagai "Perdagangan".' ,

      '<strong>Persepsi vs fokus usaha.</strong> Dari sisi pemilik, usaha bisa terasa seperti "jualan" (perdagangan), tapi dari sisi barang/belanjaan yang dijual, fokus utamanya justru makanan dan minuman. Itulah mengapa punya dua pandangan: jenis usaha (apa yang ditulis di formulir) vs sektor (cluster tematik yang dibuat sistem) bisa menghasilkan peringkat berbeda.' ,

      '<strong>Interpretasi yang masuk akal:</strong> Kota Bandung banyak usaha mikro yang menjual makanan/minuman (walker, warteg, kopi, jajanan), tetapi formulirnya sering diisi dengan label umum "Perdagangan". Setelah dibersihkan dan dikelompokkan, kuliner/F&B tampil sebagai sektor terbesar, sementara Perdagangan tetap jadi jenis usaha yang paling sering ditulis.' ,
    ];

    var list = document.createElement('ul');
    list.className = 'ai-list';
    points.forEach(function (pt) {
      var item = document.createElement('li');
      item.className = 'ai-li';
      item.innerHTML = pt;
      list.appendChild(item);
    });
    root.appendChild(list);

    var nuance = document.createElement('p');
    nuance.className = 'ai-nuance';
    nuance.textContent = 'Singkatnya: Perdagangan adalah kelompok label terbesar bagi pemilik usaha, sedangkan Kuliner dan F&B adalah cluster sektor terbesar setelah sistem mengelompokkan jenis-jenis makanan/minuman. Keduanya benar dalam skala berbeda.';
    root.appendChild(nuance);

    if (aiData) {
      renderAIQualitySection(root, aiData, rawTotal, dedupeExact, dedupeXYear, uniqTotal);
    }

    var oppHeader = document.createElement('h3');
    oppHeader.className = 'ai-h';
    oppHeader.textContent = 'Peluang bisnis & strategi (berdasarkan pola data, bukan mutlak)';
    root.appendChild(oppHeader);

    var oppNote = document.createElement('p');
    oppNote.className = 'ai-caution';
    oppNote.textContent = 'Data ini tidak 100% akurat (human error input, klasifikasi otomatis, duplikat). Gunakan hasil ini sebagai bahan eksplorasi, bukan keputusan investasi tanpa verifikasi.';
    root.appendChild(oppNote);

    var topSectorShareTxt = aiData ? fmtPct(aiData.sectorTop[0].value, aiData.sectorTotal) : '\u2014';
    var topKecShareTxt = aiData ? fmtPct(aiData.kecTop[0].value, aiData.rows.length) : '\u2014';
    var top3KecTxt = aiData ? aiData.kecTop.slice(0, 3).map(function (k) { return k.name; }).join(', ') : '';
    var typeLabelShare = aiData ? fmtPct(jenisTop[0].value, aiData.jenisTotal) : '';

    var yearSpanTxt = aiData ? (aiData.yearKeys.length > 1 ? aiData.yearKeys[0] + '\u2013' + aiData.yearKeys[aiData.yearKeys.length - 1] : (aiData.yearKeys[0] || '\u2014')) : '\u2014';
    var repeatTxt = aiData ? (fmt(aiData.repeatEntrepreneurs) + ' pengusaha tercatat di lebih dari satu tahun') : 'sebagian pengusaha tercatat di lebih dari satu tahun';

    var groups = [
      {
        title: '1. Hulu: bahan baku, peralatan, dan produksi',
        intro: 'Karena Kuliner & F&B memuat ' + topSectorShareTxt + ' catatan, permintaan paling awal muncul di sekitar dapur dan produksi, bukan di etalase.',
        items: [
          ['Pemasok bahan baku lokal', 'Kebutuhan beras, tepung, minyak, kopi, dan bahan segar tersebar di banyak usaha kecil. Peluang: distributor skala lingkungan dengan pengiriman rutin dan harga grosir bersyarat.'],
          ['Kemasan dan label makanan', 'Usaha kuliner mikro butuh kemasan siap pakai dan label sederhana. Peluang: penjualan kemasan satuan, cetak label pesanan kecil, dan desain kemasan murah.'],
          ['Peralatan dan layanan dapur', 'Peluang: penjualan atau sewa peralatan (mesin kopi, oven, freezer kecil), jasa perawatan, dan penyediaan gas/air bersih untuk usaha makan.'],
          ['Bahan tekstil dan aksesori fashion', 'Sektor Fashion & Konveksi adalah kelompok besar berikutnya. Peluang: penyedia kain, benang, aksesori, serta jasa obras dan permak untuk produsen kecil.'],
        ]
      },
      {
        title: '2. Distribusi dan pemasaran',
        items: [
          ['Distribusi dan titip jual', 'Peluang: layanan antar terjadwal untuk usaha kuliner, titip jual di warung/toko, dan agen wilayah yang mengumpulkan produk dari beberapa produsen kecil.'],
          ['Katalog dan pesanan digital', 'Usaha mikro butuh cara sederhana menerima pesanan: katalog WhatsApp, QR menu, dan pencatatan pesanan. Peluang: jasa pembuatan dan pengelolaan sistem sederhana.'],
          ['Foto dan konten produk', 'Hampir semua sektor butuh foto untuk marketplace dan media sosial. Peluang: paket foto produk murah, video pendek, dan penulisan deskripsi produk.'],
          ['Pemasaran berbasis kecamatan', 'Dengan ' + topKecShareTxt + ' catatan terpusat di kecamatan teratas, kampanye lokal per kecamatan lebih masuk akal daripada iklan kota-wide yang mahal.'],
        ]
      },
      {
        title: '3. Jasa penunjang usaha',
        items: [
          ['Legalitas, halal, dan izin mikro', 'Kebutuhan lintas sektor, terutama makanan. Peluang: pendampingan NIB, sertifikasi halal, izin usaha mikro, dan konsultasi keamanan pangan.'],
          ['Pembukuan dan administrasi', 'Usaha kecil sering mencampur uang pribadi dan usaha. Peluang: jasa pembukuan sederhana, rekap harian, dan pendampingan pajak dasar.'],
          ['Perawatan peralatan', 'Mesin kopi, oven, mesin jahit, dan alat rias perlu servis berkala. Peluang: layanan panggilan untuk perawatan dan perbaikan cepat.'],
          ['Desain merek dan kemasan', 'Peluang: pembuatan logo, kemasan, dan materi promosi untuk usaha yang baru mulai. Nilai jualnya naik saat produk terlihat layak dijual di toko.'],
        ]
      },
      {
        title: '4. Wilayah dan target pasar',
        intro: 'Tiga kecamatan teratas: ' + top3KecTxt + '. Konsentrasi ini adalah titik awal eksplorasi, bukan jaminan permintaan.',
        items: [
          ['Gerai mikro di kecamatan terpadat', 'Uji satu titik di ' + (aiData && aiData.kecTop[0] ? aiData.kecTop[0].name : 'kecamatan teratas') + ' sebelum menambah lokasi. Ukur jumlah transaksi harian, bukan hanya rasa ramai.'],
          ['Layanan antar lintas kecamatan', 'Kepadatan usaha di beberapa kecamatan menciptakan rute antar yang bisa dilayani satu kendaraan dengan jadwal tetap.'],
          ['Klaster jenis per kecamatan', 'Beberapa kecamatan punya jenis usaha dominan berbeda. Gunakan tab eksplorasi untuk melihat jenis terbanyak per kecamatan sebelum memilih produk.'],
          ['Hindari asumsi rata', 'Rata-rata kota menyembunyikan perbedaan antarkecamatan. Selalu cek angka per wilayah, jangan hanya total.'],
        ]
      },
      {
        title: '5. Kelembagaan, pembiayaan, dan pelatihan',
        intro: repeatTxt + '.',
        items: [
          ['Pendampingan pascapelatihan', 'Hubungkan data pelatihan (barista, fotografi, menjahit, tata rias) dengan pendampingan usaha agar keterampilan berubah menjadi usaha.'],
          ['Pembiayaan mikro bertahap', 'Alumni pelatihan lebih siap menerima pinjaman kecil, tetapi butuh pendampingan arus kas dan pencatatan penjualan.'],
          ['Komunitas dan koperasi', 'Pengusaha dengan usaha sejenis di satu kecamatan bisa membeli bahan bersama, berbagi antar, atau membuat katalog kolektif.'],
          ['Kemitraan penyelenggara pelatihan', 'Peluang bagi lembaga pelatihan: paket kelas + pendampingan + penyaluran kerja, bukan hanya kelas sekali jalan.'],
        ]
      },
      {
        title: '6. Risiko dan cara menguji sebelum eksekusi',
        intro: 'Peringkat menunjukkan kepadatan catatan, bukan permintaan, omzet, atau profitabilitas. Perlakukan semua di atas sebagai hipotesis.',
        items: [
          ['Validasi lapangan', 'Wawancarai 10\u201315 calon pelanggan dan 3\u20135 pesaing di satu kecamatan sebelum menyewa tempat atau membeli stok.'],
          ['Ukur kompetisi dan daya beli', 'Dataset tidak mencatat jumlah pesaing nyata, harga, atau pendapatan. Hitung sendiri dalam radius layanan.'],
          ['Batas data dan duplikat', 'Ada duplikat identik dan lintas tahun di dataset mentah; angka pada tampilan ini sudah mengikuti filter dedupe. Tetap ada risiko salah label dan nama ganda.'],
          ['Uji bertahap', 'Mulai dari skala terkecil yang bisa dijual (pre-order, titip jual, satu hari per minggu), lalu tambah kapasitas hanya bila ada bukti penjualan berulang.'],
        ]
      },
    ];

    renderAIOpportunityGroups(root, groups);

    if (aiData) {
      renderAIMethodology(root);
    }

    var closing = document.createElement('p');
    closing.className = 'ai-closing';
    closing.textContent = 'Kesimpulan: pola yang paling masuk akal adalah banyak usaha mikro Bandung berpotensi makanan/minuman (F&B), tetapi formulirnya sering tertulis "Perdagangan". Ini menjelaskan perbedaan antara jenis usaha terbanyak dan sektor terbesar. Untuk keputusan bisnis, temukan pola ini sebagai sinyal, lalu verifikasi dengan cek lapangan atau data resmi lain.';
        root.appendChild(closing);
  }

  function aiEl(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function aiAddMetaRow(root, label, value) {
    if (!root) return;
    var box = root.querySelector('.ai-meta');
    if (!box) return;
    var row = aiEl('div', 'ai-meta-row');
    row.appendChild(aiEl('span', 'ai-meta-label', label));
    var val = aiEl('span', 'ai-meta-val', value);
    val.title = value;
    row.appendChild(val);
    box.appendChild(row);
  }

  function renderAIWiraMetaExtra(root, d) {
    if (!root || !d) return;
    var first = d.yearKeys[0];
    var last = d.yearKeys[d.yearKeys.length - 1];
    var peak = null;
    var peakVal = 0;
    d.yearKeys.forEach(function (y) {
      if (d.yearCounts[y] > peakVal) { peak = y; peakVal = d.yearCounts[y]; }
    });
    aiAddMetaRow(root, 'Rentang tahun pada tampilan', first ? (first === last ? first : first + '\u2013' + last) : '\u2014');
    aiAddMetaRow(root, 'Tahun dengan catatan terbanyak', peak ? peak + ' (' + fmt(peakVal) + ')' : '\u2014');
    aiAddMetaRow(root, 'Pengusaha muncul di >1 tahun', fmt(d.repeatEntrepreneurs) + ' dari ' + fmt(d.uniqueEntrepreneurs) + ' (' + fmtPct(d.repeatEntrepreneurs, d.uniqueEntrepreneurs) + ')');
    aiAddMetaRow(root, 'Kecamatan / kelurahan tercatat', fmt(d.kecTop.length) + ' kec \u00b7 ' + fmt(d.kelurahanCount) + ' kel');
  }

  function renderAIExplorer(root, d, colorFor) {
    root.appendChild(aiEl('h3', 'ai-h', 'Eksplorasi peringkat (interaktif)'));
    root.appendChild(aiEl('p', 'ai-body', 'Pilih dimensi dan jumlah baris. Klik satu baris untuk membuka rincian di dalamnya. Semua angka mengikuti filter yang sedang aktif.'));

    var kecSum = d.kecTop.reduce(function (acc, item) { return acc + item.value; }, 0);
    var views = [
      { id: 'sektor', label: 'Sektor', list: d.sectorTop, total: d.sectorTotal, colored: true },
      { id: 'jenis', label: 'Jenis usaha', list: d.jenisTop, total: d.jenisTotal, colored: false },
      { id: 'kecamatan', label: 'Kecamatan', list: d.kecTop, total: kecSum, colored: false },
      { id: 'kelurahan', label: 'Kelurahan', list: d.kelList, total: kecSum, colored: false }
    ];

    var current = views[0];
    var limit = 10;

    var controls = aiEl('div', 'ai-controls');
    var seg = aiEl('div', 'ai-seg');
    seg.setAttribute('role', 'tablist');
    var rankBox = aiEl('div', 'ai-ranks');

    var selectWrap = aiEl('label', 'ai-select-wrap');
    selectWrap.appendChild(document.createTextNode('Tampilkan '));
    var select = document.createElement('select');
    select.className = 'ai-select';
    [{ v: '5', t: '5 baris' }, { v: '10', t: '10 baris' }, { v: '15', t: '15 baris' }, { v: 'all', t: 'semua' }].forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      if (opt.v === '10') o.selected = true;
      select.appendChild(o);
    });
    select.addEventListener('change', function () {
      limit = select.value === 'all' ? 'all' : Number(select.value) || 10;
      draw();
    });
    selectWrap.appendChild(select);

    function subList(viewId, item) {
      if (viewId === 'sektor') return { title: 'Jenis usaha di dalam sektor ini', list: d.toSortedList(d.jenisBySector[item.name] || {}) };
      if (viewId === 'jenis') return { title: 'Kecamatan terbanyak untuk jenis ini', list: d.toSortedList(d.kecByJenis[item.name] || {}) };
      if (viewId === 'kecamatan') return { title: 'Jenis usaha terbanyak di kecamatan ini', list: d.toSortedList(d.jenisByKec[item.name] || {}) };
      var kec = (item.key || '').split('|')[0];
      return { title: 'Jenis usaha terbanyak di kecamatan ' + kec, list: d.toSortedList(d.jenisByKec[kec] || {}) };
    }

    function draw() {
      rankBox.textContent = '';
      var list = current.list;
      var max = list.length ? list[0].value : 0;
      var slice = limit === 'all' ? list : list.slice(0, limit);

      slice.forEach(function (item) {
        var btn = aiEl('button', 'ai-rank-row');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.appendChild(aiEl('span', 'ai-rank-name', item.label || item.name));

        var track = aiEl('span', 'ai-rank-track');
        var fill = aiEl('span', 'ai-rank-fill');
        fill.style.width = max ? Math.max(1, Math.round((item.value / max) * 100)) + '%' : '0%';
        if (current.colored && typeof colorFor === 'function') fill.style.background = colorFor(item.name);
        track.appendChild(fill);
        btn.appendChild(track);

        var val = aiEl('span', 'ai-rank-val');
        val.appendChild(aiEl('span', 'ai-rank-num', fmt(item.value)));
        val.appendChild(aiEl('small', 'ai-rank-pct', fmtPct(item.value, current.total)));
        btn.appendChild(val);

        var detail = aiEl('div', 'ai-detail');
        detail.hidden = true;
        btn.addEventListener('click', function () {
          var open = btn.getAttribute('aria-expanded') === 'true';
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          if (open) { detail.hidden = true; return; }
          if (!detail.childNodes.length) {
            var info = subList(current.id, item);
            detail.appendChild(aiEl('p', 'ai-detail-title', info.title));
            if (!info.list.length) {
              detail.appendChild(aiEl('p', 'ai-detail-empty', 'Tidak ada rincian untuk baris ini.'));
            }
            info.list.slice(0, 5).forEach(function (sub) {
              var row = aiEl('div', 'ai-detail-row');
              row.appendChild(aiEl('span', 'ai-detail-name', sub.name));
              row.appendChild(aiEl('span', 'ai-detail-val', fmt(sub.value) + ' \u00b7 ' + fmtPct(sub.value, item.value)));
              detail.appendChild(row);
            });
          }
          detail.hidden = false;
        });

        rankBox.appendChild(btn);
        rankBox.appendChild(detail);
      });
    }

    views.forEach(function (view, index) {
      var b = aiEl('button', 'ai-seg-btn' + (index === 0 ? ' is-active' : ''), view.label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
      b.addEventListener('click', function () {
        current = view;
        Array.prototype.forEach.call(seg.children, function (child) {
          child.classList.toggle('is-active', child === b);
          child.setAttribute('aria-selected', child === b ? 'true' : 'false');
        });
        draw();
      });
      seg.appendChild(b);
    });

    controls.appendChild(seg);
    controls.appendChild(selectWrap);
    root.appendChild(controls);
    root.appendChild(rankBox);
    draw();
  }

  function renderAIYearSection(root, d) {
    root.appendChild(aiEl('h3', 'ai-h', 'Tren antartahun'));
    if (!d.yearKeys.length) {
      root.appendChild(aiEl('p', 'ai-body', 'Tampilan ini tidak memiliki kolom tahun yang bisa dibaca, sehingga tren antartahun tidak dapat dihitung.'));
      return;
    }

    var total = d.rows.length;
    var max = 0;
    var peak = d.yearKeys[0];
    d.yearKeys.forEach(function (y) {
      if (d.yearCounts[y] > max) { max = d.yearCounts[y]; peak = y; }
    });

    var first = d.yearKeys[0];
    var last = d.yearKeys[d.yearKeys.length - 1];
    var growth = '';
    if (first !== last && d.yearCounts[first]) {
      var pct = ((d.yearCounts[last] - d.yearCounts[first]) / d.yearCounts[first]) * 100;
      growth = ' Dari ' + first + ' ke ' + last + ', jumlah catatan ' + (pct >= 0 ? 'naik ' : 'turun ') + Math.abs(pct).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%.';
    }

    root.appendChild(aiEl('p', 'ai-body', 'Catatan pada tampilan ini tersebar dari ' + first + ' sampai ' + last + '. Tahun dengan catatan terbanyak adalah ' + peak + ' (' + fmt(d.yearCounts[peak]) + ' catatan, ' + fmtPct(d.yearCounts[peak], total) + ').' + growth + ' Angka ini menghitung catatan, bukan pengusaha unik per tahun.'));

    var chart = aiEl('div', 'ai-bars');
    d.yearKeys.forEach(function (y) {
      var row = aiEl('div', 'ai-bar-row');
      row.title = y + ': ' + fmt(d.yearCounts[y]) + ' catatan';
      row.appendChild(aiEl('span', 'ai-bar-label', y));
      var track = aiEl('div', 'ai-bar-track');
      var fill = aiEl('div', 'ai-bar-fill');
      fill.style.width = max ? Math.max(1, Math.round((d.yearCounts[y] / max) * 100)) + '%' : '0%';
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(aiEl('span', 'ai-bar-val', fmt(d.yearCounts[y]) + ' \u00b7 ' + fmtPct(d.yearCounts[y], total)));
      chart.appendChild(row);
    });
    root.appendChild(chart);

    root.appendChild(aiEl('p', 'ai-caution', 'Lonjakan atau penurunan bisa berasal dari perubahan cara pencatatan, bukan hanya dari perubahan jumlah usaha. Data tidak mencatat kapan usaha berhenti, jadi tren ini bukan ukuran kelangsungan usaha.'));
  }

  function renderAISectorYearMatrix(root, d) {
    if (!d.yearKeys.length || d.sectorTop.length < 2) return;
    root.appendChild(aiEl('h3', 'ai-h', 'Komposisi sektor per tahun'));
    root.appendChild(aiEl('p', 'ai-body', 'Jumlah catatan unik per sektor dan tahun. Warna lebih gelap berarti porsi sektor itu lebih besar pada tahun tersebut. Tabel bisa digeser ke samping di layar kecil.'));

    var sectors = d.sectorTop.slice(0, 8);
    var yearMax = {};
    d.yearKeys.forEach(function (y) {
      var m = 0;
      sectors.forEach(function (s) {
        var v = (d.sectorByYear[s.name] || {})[y] || 0;
        if (v > m) m = v;
      });
      yearMax[y] = m || 1;
    });

    var wrap = aiEl('div', 'ai-table-wrap');
    var table = aiEl('table', 'ai-table');
    var thead = document.createElement('thead');
    var hr = document.createElement('tr');
    hr.appendChild(aiEl('th', 'ai-rowhead', 'Sektor'));
    d.yearKeys.forEach(function (y) { hr.appendChild(aiEl('th', 'ai-num', y)); });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    sectors.forEach(function (s) {
      var tr = document.createElement('tr');
      tr.appendChild(aiEl('th', 'ai-rowhead', s.name));
      d.yearKeys.forEach(function (y) {
        var v = (d.sectorByYear[s.name] || {})[y] || 0;
        var td = aiEl('td', 'ai-num', v ? fmt(v) : '\u00b7');
        if (v) {
          var alpha = 0.06 + 0.5 * (v / yearMax[y]);
          td.style.background = 'rgba(37, 99, 235, ' + alpha.toFixed(2) + ')';
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    root.appendChild(wrap);
    root.appendChild(aiEl('p', 'ai-caution', 'Hanya 8 sektor teratas yang ditampilkan. Kolom tahun kosong berarti tidak ada catatan pada tahun itu, bisa karena memang tidak ada atau karena data belum terkumpul.'));
  }

  function renderAIQualitySection(root, d, rawTotal, dedupeExact, dedupeXYear, uniqTotal) {
    root.appendChild(aiEl('h3', 'ai-h', 'Kualitas data & keterbatasan'));
    var meta = state.meta || {};
    var list = aiEl('ul', 'ai-list');

    function addItem(label, text) {
      var li = aiEl('li', 'ai-li');
      li.appendChild(aiEl('strong', '', label + ': '));
      li.appendChild(document.createTextNode(text));
      list.appendChild(li);
    }

    var exactRaw = typeof meta.exactDuplicates === 'number' ? meta.exactDuplicates : dedupeExact;
    var crossRaw = typeof meta.crossYearDuplicates === 'number' ? meta.crossYearDuplicates : dedupeXYear;
    addItem('Duplikasi mentah', fmt(exactRaw) + ' baris identik dan ' + fmt(crossRaw) + ' baris berulang lintas tahun di dataset penuh. Tab ini memakai tampilan yang sudah Anda filter, jadi angka peringkat di atas tidak menghitung baris yang tersembunyi.');
    addItem('Ukuran sampel', fmt(uniqTotal) + ' catatan unik dari ' + fmt(rawTotal) + ' catatan pada tampilan ini (' + fmtPct(uniqTotal, rawTotal) + '). Semakin banyak filter yang dipasang, semakin kecil sampel dan semakin lemah generalisasinya.');
    addItem('Label kosong', fmt(d.missingSector) + ' catatan tanpa sektor (' + fmtPct(d.missingSector, rawTotal) + ') dan ' + fmt(d.missingJenis) + ' tanpa jenis usaha. Catatan seperti ini biasanya masuk ke kelompok "Tidak tercatat" dan bisa menggeser peringkat.');
    addItem('Konsentrasi wilayah', 'Kecamatan teratas (' + (d.kecTop[0] ? d.kecTop[0].name : '\u2014') + ') memuat ' + fmtPct(d.kecTop[0] ? d.kecTop[0].value : 0, rawTotal) + ' catatan; lima kecamatan teratas memuat ' + fmtPct(d.top5KecShare, rawTotal) + '. Ini indikasi kepadatan, bukan ukuran pasar riil.');
    addItem('Pengusaha berulang', fmt(d.multiRecordEntrepreneurs) + ' nama muncul di lebih dari satu baris dan ' + fmt(d.repeatEntrepreneurs) + ' nama tercatat pada lebih dari satu tahun. Sebagian bisa jadi orang yang sama dengan ejaan berbeda, jadi jumlah pengusaha unik bersifat perkiraan.');
    addItem('Klasifikasi otomatis', 'Sektor adalah hasil pengelompokan otomatis atas jenis usaha. Dua pengusaha dengan usaha mirip bisa masuk sektor berbeda bila tulisannya berbeda, dan sebaliknya. Karena itu jenis usaha dan sektor tidak selalu sejalan (lihat bagian Kuliner vs Perdagangan).');

    root.appendChild(list);
  }

  function renderAIMethodology(root) {
    var det = document.createElement('details');
    det.className = 'ai-details';
    var summary = aiEl('summary', '', 'Cara angka ini dihitung dan batasannya');
    det.appendChild(summary);
    var p = aiEl('p', 'ai-body');
    p.textContent = 'Semua hitungan memakai baris yang lolos filter dashboard. Peringkat sektor, jenis usaha, kecamatan, dan kelurahan dihitung dari jumlah catatan, bukan jumlah pengusaha. Pengusaha unik didekati dengan pasangan kecamatan + nama (huruf kecil), sehingga nama sama di kecamatan berbeda dihitung terpisah. Duplikat identik dan duplikat lintas tahun mengikuti sakelar filter yang aktif. Tren antartahun memakai tahun yang tertulis di data; tahun kosong tidak dimasukkan ke grafik. Angka pada tabel komposisi sektor per tahun juga berasal dari tampilan yang sama, bukan dataset mentah.';
    det.appendChild(p);
    var p2 = aiEl('p', 'ai-body');
    p2.textContent = 'Keterbatasan utama: data berasal dari input petugas, bukan sensus; tidak ada informasi omzet, jumlah karyawan, atau status usaha; sektor dikelompokkan otomatis; dan tidak ada pelacakan apakah usaha masih berjalan. Gunakan laporan ini untuk mengarahkan pertanyaan dan prioritas, bukan sebagai dasar tunggal keputusan bisnis.';
    det.appendChild(p2);
    root.appendChild(det);
  }


  var collatorId = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('id') : null;
  var collatorIdNum = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('id', { numeric: true, sensitivity: 'base' }) : null;
  function cmpId(a, b) { return collatorId ? collatorId.compare(a, b) : (a < b ? -1 : a > b ? 1 : 0); }
  function cmpIdNum(a, b) { return collatorIdNum ? collatorIdNum.compare(a, b) : (a < b ? -1 : a > b ? 1 : 0); }

  function schema() {
    return DATASET_SCHEMAS[state.datasetId];
  }

  function rowWeight(row) {
    var s = schema();
    return s.metricMode === 'sum' ? (Number(row[s.metricKey]) || 0) : 1;
  }

  function sumWeight(rows) {
    if (schema().metricMode === 'count') return rows.length;
    var total = 0;
    for (var i = 0; i < rows.length; i++) total += rowWeight(rows[i]);
    return total;
  }

  function sectorColor(name, index) {
    if (SECTOR_COLORS[name]) return SECTOR_COLORS[name];
    return SERIES_PALETTE[(index || 0) % SERIES_PALETTE.length];
  }

  function fetchJSON(path) {
    return fetch(path).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  /* ---------- URL State Sync ---------- */

  function readUrlState() {
    var params = new URLSearchParams(window.location.search);
    var ds = params.get('ds');
    if (ds && DATASET_SCHEMAS[ds]) state.datasetId = ds;

    var tab = params.get('tab');
    if (tab === 'overview' || tab === 'map' || tab === 'table' || tab === 'ai') state.tab = tab;
    if (window.location.hash === '#peta') state.tab = 'map';

    state.filters.kecamatan = params.get('kec') || '';
    state.filters.kelurahan = params.get('kel') || '';
    state.filters.sektor = params.get('sek') || '';
    state.filters.tahun = params.get('th') || '';
    state.filters.search = params.get('q') || '';
    state.filters.dedupe = params.get('raw') !== '1';
    state.filters.dedupeCrossYear = params.get('xyear') !== '0';
  }

  function writeUrlState() {
    if (!window.history || !window.history.replaceState) return;
    var params = new URLSearchParams();
    if (state.datasetId !== 'wirausaha') params.set('ds', state.datasetId);
    if (state.tab !== 'overview') params.set('tab', state.tab);
    if (state.filters.kecamatan) params.set('kec', state.filters.kecamatan);
    if (state.filters.kelurahan) params.set('kel', state.filters.kelurahan);
    if (state.filters.sektor) params.set('sek', state.filters.sektor);
    if (state.filters.tahun) params.set('th', state.filters.tahun);
    if (state.filters.search) params.set('q', state.filters.search);
    if (!state.filters.dedupe) params.set('raw', '1');
    if (!state.filters.dedupeCrossYear) params.set('xyear', '0');

    var qs = params.toString();
    var target = window.location.pathname + (qs ? '?' + qs : '');
    window.history.replaceState(null, '', target);
  }

  /* ---------- Data Loading ---------- */

  function setLoading(message, isError) {
    var banner = $('loadingBanner');
    banner.hidden = !message;
    banner.textContent = message || '';
    banner.classList.toggle('error', Boolean(isError));
  }

  function decodeWirausaha(data) {
    var kec = data.kecamatan;
    var kel = data.kelurahan;
    var jenis = data.jenis;
    var sektor = data.sektor;
    var decoded = new Array(data.rows.length);

    for (var i = 0; i < data.rows.length; i++) {
      var r = data.rows[i];
      var kecName = kec[r[0]];
      var kelName = kel[r[1]] || '';
      var owner = r[2] || '';
      var jenisName = jenis[r[3]];
      var sektorName = sektor[r[4]];
      var tahun = r[5] ? String(r[5]) : '';
      var isDup = r[6] === 1;
      var isCrossYearDup = r[7] === 1;
      var admin = (data.sources[r[0]] && data.sources[r[0]].admin) || {};
      var rowId = r[8] !== undefined && r[8] !== null ? String(r[8]) : '';
      decoded[i] = {
        id: rowId,
        kode_provinsi: admin.kode_provinsi || '',
        nama_provinsi: admin.nama_provinsi || '',
        bps_kode_kabupaten_kota: admin.bps_kode_kabupaten_kota || '',
        bps_nama_kabupaten_kota: admin.bps_nama_kabupaten_kota || '',
        bps_kode_kecamatan: admin.bps_kode_kecamatan || '',
        kemendagri_kode_kecamatan: admin.kemendagri_kode_kecamatan || '',
        kecamatan: kecName,
        kelurahan: kelName,
        nama_pengusaha: owner,
        jenis_usaha: jenisName,
        sektor: sektorName,
        tahun: tahun,
        isDup: isDup,
        isCrossYearDup: isCrossYearDup,
        _ownerKey: owner ? (kecName + '|' + owner.toLowerCase()) : '',
        _kelKey: kelName ? (kecName + '|' + kelName) : '',
        _search: (kecName + ' ' + kelName + ' ' + owner + ' ' + jenisName + ' ' + sektorName + ' ' + tahun + ' ' + rowId).toLowerCase()
      };
    }

    var coordsMap = {};
    data.sources.forEach(function (src) {
      coordsMap[src.label] = src.coords;
    });

    return {
      meta: data.meta,
      sources: data.sources,
      coordsMap: coordsMap,
      rows: decoded
    };
  }

  function decodePelatihanRows(rawRows) {
    return rawRows.map(function (r) {
      var copy = Object.assign({}, r);
      copy.tahun = r.tahun ? String(r.tahun) : '';
      copy.isDup = false;
      copy.isCrossYearDup = false;
      copy._search = Object.keys(copy).map(function (k) { return copy[k]; }).join(' ').toLowerCase();
      return copy;
    });
  }

  function loadDataset(datasetId, preserveFilters) {
    state.datasetId = datasetId;
    state.page = 1;
    state.sortKey = null;
    state.sortDir = 1;
    state.colFilters = {};
    state.hiddenSeries = {};
    state.categorySearch = '';
    $('categorySearch').value = '';

    if (!preserveFilters) {
      state.filters.kecamatan = '';
      state.filters.kelurahan = '';
      state.filters.sektor = '';
      state.filters.tahun = '';
      state.filters.search = '';
    }

    document.querySelectorAll('.switch-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.dataset === datasetId);
    });

    if (!schema().hasMap && state.tab === 'map') {
      state.tab = 'overview';
    }
    $('tabMap').hidden = !schema().hasMap;
    setTab(state.tab, true);

    setLoading('Memuat data\u2026', false);
    $('panelOverview').hidden = true;
    $('panelMap').hidden = true;
    $('panelTable').hidden = true;

    var loader = datasetId === 'wirausaha'
      ? (cache.wirausaha
          ? Promise.resolve(cache.wirausaha)
          : fetchJSON('docs/data/compiled/wirausaha.json').then(function (json) {
              cache.wirausaha = decodeWirausaha(json);
              return cache.wirausaha;
            }))
      : (cache.pelatihan
          ? Promise.resolve(cache.pelatihan)
          : fetchJSON('docs/data/compiled/pelatihan.json').then(function (json) {
              cache.pelatihan = {
                pelatihan_dasar: Object.assign({}, json.pelatihan_dasar, { rows: decodePelatihanRows(json.pelatihan_dasar.rows) }),
                pelatihan_masyarakat: Object.assign({}, json.pelatihan_masyarakat, { rows: decodePelatihanRows(json.pelatihan_masyarakat.rows) })
              };
              return cache.pelatihan;
            }));

    loader.then(function (bundle) {
      if (datasetId === 'wirausaha') {
        state.rows = bundle.rows;
        state.meta = bundle.meta;
        state.sources = bundle.sources;
        state.coordsMap = bundle.coordsMap;
        state.pelatihanInfo = null;
      } else {
        var entry = bundle[datasetId];
        state.rows = entry.rows;
        state.meta = null;
        state.sources = [];
        state.pelatihanInfo = entry;
      }

      initColumns();
      populateFilterSelects();
      populateTrendOptions();
      syncFilterInputs();
      applyFilter();
      setLoading(null, false);
      setTab(state.tab, false);
    }).catch(function (err) {
      var hint = window.location.protocol === 'file:'
        ? ' Buka melalui server lokal (mis. python -m http.server 8000).'
        : '';
      setLoading('Gagal memuat data (' + err.message + ').' + hint, true);
    });
  }

  /* ---------- Filters & Controls ---------- */

  function uniqueValues(rows, key) {
    var seen = {};
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var v = norm(rows[i][key]);
      if (!v || seen[v]) continue;
      seen[v] = true;
      out.push(v);
    }
    return out.sort(function (a, b) {
      return cmpIdNum(a, b);
    });
  }

  function fillSelect(select, allLabel, values) {
    select.textContent = '';
    var all = document.createElement('option');
    all.value = '';
    all.textContent = allLabel;
    select.appendChild(all);
    values.forEach(function (val) {
      var opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      select.appendChild(opt);
    });
  }

  function populateKelurahanSelect() {
    var kelSelect = $('kelurahanFilter');
    var kec = state.filters.kecamatan;
    var source = kec
      ? state.rows.filter(function (r) { return r.kecamatan === kec; })
      : state.rows;
    var values = uniqueValues(source, 'kelurahan');
    fillSelect(kelSelect, kec ? 'Semua kelurahan (' + values.length + ')' : 'Semua kelurahan', values);
    if (state.filters.kelurahan && values.indexOf(state.filters.kelurahan) === -1) {
      state.filters.kelurahan = '';
    }
    kelSelect.value = state.filters.kelurahan;
    kelSelect.disabled = values.length === 0;
  }

  function populateFilterSelects() {
    var isWira = state.datasetId === 'wirausaha';
    $('kecamatanField').hidden = !isWira;
    $('kelurahanField').hidden = !isWira;
    $('sektorField').hidden = !isWira;
    $('dedupeWrap').hidden = !isWira;
    $('dedupeCrossYearWrap').hidden = !isWira;

    if (isWira) {
      fillSelect($('kecamatanFilter'), 'Semua kecamatan (26)', uniqueValues(state.rows, 'kecamatan'));
      populateKelurahanSelect();
      fillSelect($('sektorFilter'), 'Semua sektor', uniqueValues(state.rows, 'sektor'));
      $('dedupeBadge').textContent = fmt(state.meta.exactDuplicates);
      $('dedupeCrossYearBadge').textContent = fmt(state.meta.crossYearDuplicates || 0);
    }

    var years = uniqueValues(state.rows, 'tahun');
    fillSelect($('yearFilter'), 'Semua tahun', years);
    $('yearField').hidden = years.length < 2;
  }

  function syncFilterInputs() {
    $('search').value = state.filters.search;
    $('clearSearchBtn').hidden = !state.filters.search;
    if (state.datasetId === 'wirausaha') {
      $('kecamatanFilter').value = state.filters.kecamatan;
      populateKelurahanSelect();
      $('sektorFilter').value = state.filters.sektor;
      $('dedupeToggle').checked = state.filters.dedupe;
      $('dedupeCrossYearToggle').checked = state.filters.dedupeCrossYear;
    }
    $('yearFilter').value = state.filters.tahun;
  }

  function activeFilterCount() {
    var n = 0;
    if (state.filters.kecamatan) n++;
    if (state.filters.kelurahan) n++;
    if (state.filters.sektor) n++;
    if (state.filters.tahun) n++;
    return n;
  }

  function renderActiveFilterChips() {
    var host = $('activeFilters');
    host.textContent = '';
    var chips = [];

    if (state.filters.kecamatan) chips.push({ key: 'kecamatan', label: 'Kecamatan: ' + state.filters.kecamatan });
    if (state.filters.kelurahan) chips.push({ key: 'kelurahan', label: 'Kelurahan: ' + state.filters.kelurahan });
    if (state.filters.sektor) chips.push({ key: 'sektor', label: 'Sektor: ' + state.filters.sektor });
    if (state.filters.tahun) chips.push({ key: 'tahun', label: 'Tahun: ' + state.filters.tahun });
    if (state.filters.search) chips.push({ key: 'search', label: 'Cari: "' + state.filters.search + '"' });

    var mobileBadge = $('mobileFilterCount');
    var filterBtnCount = activeFilterCount();
    mobileBadge.hidden = filterBtnCount === 0;
    mobileBadge.textContent = String(filterBtnCount);

    $('clearFilters').hidden = chips.length === 0;
    host.hidden = chips.length === 0;

    chips.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip';
      btn.innerHTML = '';
      var span = document.createElement('span');
      span.textContent = c.label;
      var x = document.createElement('span');
      x.className = 'filter-chip-x';
      x.textContent = '\u00d7';
      btn.appendChild(span);
      btn.appendChild(x);
      btn.addEventListener('click', function () {
        state.filters[c.key] = '';
        if (c.key === 'kecamatan') state.filters.kelurahan = '';
        syncFilterInputs();
        applyFilter();
      });
      host.appendChild(btn);
    });
  }

  function isRowHiddenByDedupe(row) {
    if (state.datasetId !== 'wirausaha') return false;
    if (state.filters.dedupe && row.isDup) return true;
    if (state.filters.dedupeCrossYear && row.isCrossYearDup) return true;
    return false;
  }

  function matchesFilters(row, ignoreYear) {
    if (isRowHiddenByDedupe(row)) return false;
    if (state.filters.kecamatan && row.kecamatan !== state.filters.kecamatan) return false;
    if (state.filters.kelurahan && row.kelurahan !== state.filters.kelurahan) return false;
    if (state.filters.sektor && row.sektor !== state.filters.sektor) return false;
    if (!ignoreYear && state.filters.tahun && row.tahun !== state.filters.tahun) return false;
    if (state.filters.search) {
      var q = state.filters.search.toLowerCase();
      if (row._search.indexOf(q) === -1) return false;
    }
    return true;
  }

  function renderAIAnalysisReport() {
    var host = $('aiPlaceholder');
    if (!host) return;
    host.textContent = '';

    var rows = state.filtered.length ? state.filtered : state.rows;
    var meta = state.meta;
    var isWira = state.datasetId === 'wirausaha';

    if (!rows || !rows.length) {
      var p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'Tidak ada data untuk dianalisis pada filter ini.';
      host.appendChild(p);
      $('aiSub').textContent = '';
      return;
    }

    if (!isWira) {
      renderAIPelatihanReport(rows);
      return;
    }

    // ---- build counts from the view the user is seeing (state.filtered when present) ----
    var rawTotal = rows.length;
    var dedupeExact = 0;
    var dedupeXYear = 0;
    var uniqRows = [];
    var owners = {};
    var sectors = {};
    var jenisList = {};
    var kecCounts = {};

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.isDup) dedupeExact++;
      else if (r.isCrossYearDup) dedupeXYear++;
      else uniqRows.push(r);

      if (r._ownerKey) {
        owners[r._ownerKey] = true;
      }

      var s = r.sektor || 'Tidak tercatat';
      sectors[s] = (sectors[s] || 0) + 1;

      var j = r.jenis_usaha || 'Tidak tercatat';
      jenisList[j] = (jenisList[j] || 0) + 1;

      var k = r.kecamatan;
      if (k) kecCounts[k] = (kecCounts[k] || 0) + 1;
    }

    var uniqTotal = uniqRows.length;
    var uniqueEntrepreneurs = 0;
    var ownerKeys = Object.keys(owners);
    for (var oi = 0; oi < ownerKeys.length; oi++) uniqueEntrepreneurs++;

    var sectorTop = Object.keys(sectors).map(function (k) {
      return { name: k, value: sectors[k] };
    }).sort(function (a, b) { return b.value - a.value; });

    var jenisTop = Object.keys(jenisList).map(function (k) {
      return { name: k, value: jenisList[k] };
    }).sort(function (a, b) { return b.value - a.value; });

    var kecTop = Object.keys(kecCounts).map(function (k) {
      return { name: k, value: kecCounts[k] };
    }).sort(function (a, b) { return b.value - a.value; });

    var sectorTotal = Object.keys(sectors).reduce(function (acc, k) { return acc + sectors[k]; }, 0);
    var jenisTotal = Object.keys(jenisList).reduce(function (acc, k) { return acc + jenisList[k]; }, 0);

    // ---- extra structures for the deeper report ----
    var yearCounts = {};
    var kelCounts = {};
    var kelKec = {};
    var sectorByYear = {};
    var jenisBySector = {};
    var jenisByKec = {};
    var kecByJenis = {};
    var ownerYearSets = {};
    var ownerRowCounts = {};
    var missingSector = 0;
    var missingJenis = 0;

    for (var xi = 0; xi < rows.length; xi++) {
      var xr = rows[xi];
      var xYear = xr.tahun || 'Tidak tercatat';
      var xSector = xr.sektor || 'Tidak tercatat';
      var xJenis = xr.jenis_usaha || 'Tidak tercatat';
      var xKec = xr.kecamatan || 'Tidak tercatat';

      yearCounts[xYear] = (yearCounts[xYear] || 0) + 1;
      if (!xr.sektor) missingSector++;
      if (!xr.jenis_usaha) missingJenis++;

      if (xr.kelurahan) {
        var kelKey = xKec + '|' + xr.kelurahan;
        kelCounts[kelKey] = (kelCounts[kelKey] || 0) + 1;
        kelKec[kelKey] = xKec;
      }

      sectorByYear[xSector] = sectorByYear[xSector] || {};
      sectorByYear[xSector][xYear] = (sectorByYear[xSector][xYear] || 0) + 1;

      jenisBySector[xSector] = jenisBySector[xSector] || {};
      jenisBySector[xSector][xJenis] = (jenisBySector[xSector][xJenis] || 0) + 1;

      jenisByKec[xKec] = jenisByKec[xKec] || {};
      jenisByKec[xKec][xJenis] = (jenisByKec[xKec][xJenis] || 0) + 1;

      kecByJenis[xJenis] = kecByJenis[xJenis] || {};
      kecByJenis[xJenis][xKec] = (kecByJenis[xJenis][xKec] || 0) + 1;

      if (xr._ownerKey) {
        ownerYearSets[xr._ownerKey] = ownerYearSets[xr._ownerKey] || {};
        ownerYearSets[xr._ownerKey][xYear] = 1;
        ownerRowCounts[xr._ownerKey] = (ownerRowCounts[xr._ownerKey] || 0) + 1;
      }
    }

    var repeatEntrepreneurs = 0;
    var multiRecordEntrepreneurs = 0;
    Object.keys(ownerYearSets).forEach(function (ok) {
      if (Object.keys(ownerYearSets[ok]).length > 1) repeatEntrepreneurs++;
      if (ownerRowCounts[ok] > 1) multiRecordEntrepreneurs++;
    });

    var yearKeys = Object.keys(yearCounts).filter(function (y) { return y !== 'Tidak tercatat'; }).sort();
    var tahunList = yearKeys.map(function (y) { return { name: y, value: yearCounts[y] }; });

    var kelList = Object.keys(kelCounts).map(function (k) {
      return { name: kelCounts[k] ? kelKec[k] : k, value: kelCounts[k], key: k };
    }).sort(function (a, b) { return b.value - a.value; });
    kelList.forEach(function (item) {
      var parts = item.key.split('|');
      item.label = parts[1] + ' \u00b7 ' + parts[0];
    });

    function toSortedList(obj) {
      return Object.keys(obj).map(function (k) { return { name: k, value: obj[k] }; })
        .sort(function (a, b) { return b.value - a.value || cmpId(a.name, b.name); });
    }

    var top5KecShare = kecTop.slice(0, 5).reduce(function (acc, item) { return acc + item.value; }, 0);
    var aiData = {
      rows: rows,
      yearCounts: yearCounts,
      yearKeys: yearKeys,
      tahunList: tahunList,
      kelList: kelList,
      sectorByYear: sectorByYear,
      jenisBySector: jenisBySector,
      jenisByKec: jenisByKec,
      kecByJenis: kecByJenis,
      sectorTop: sectorTop,
      jenisTop: jenisTop,
      kecTop: kecTop,
      sectorTotal: sectorTotal,
      jenisTotal: jenisTotal,
      uniqueEntrepreneurs: uniqueEntrepreneurs,
      repeatEntrepreneurs: repeatEntrepreneurs,
      multiRecordEntrepreneurs: multiRecordEntrepreneurs,
      kelurahanCount: Object.keys(kelCounts).length,
      missingSector: missingSector,
      missingJenis: missingJenis,
      top5KecShare: top5KecShare,
      toSortedList: toSortedList
    };


    // ---- render report ----
    renderAIHeader(meta, rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal);
    renderAIWiraMetaExtra($('aiReportRoot'), aiData);
    renderAINarrative(rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal, aiData);
    host.appendChild($('aiReportRoot'));
  }

  function renderAITab() {
    renderAIAnalysisReport();
  }

  function renderAIGenericExplorer(root, views, colorFor) {
    if (!views.length) return;
    root.appendChild(aiEl('h3', 'ai-h', 'Eksplorasi peringkat (interaktif)'));
    root.appendChild(aiEl('p', 'ai-body', 'Pilih dimensi dan jumlah baris. Klik satu baris untuk membuka rincian. Semua angka mengikuti filter yang sedang aktif.'));

    var current = views[0];
    var limit = 10;
    var controls = aiEl('div', 'ai-controls');
    var seg = aiEl('div', 'ai-seg');
    seg.setAttribute('role', 'tablist');
    var box = aiEl('div', 'ai-ranks');

    var selectWrap = aiEl('label', 'ai-select-wrap');
    selectWrap.appendChild(document.createTextNode('Tampilkan '));
    var select = document.createElement('select');
    select.className = 'ai-select';
    [{ v: '5', t: '5 baris' }, { v: '10', t: '10 baris' }, { v: '15', t: '15 baris' }, { v: 'all', t: 'semua' }].forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.v;
      o.textContent = opt.t;
      if (opt.v === '10') o.selected = true;
      select.appendChild(o);
    });
    select.addEventListener('change', function () {
      limit = select.value === 'all' ? 'all' : Number(select.value) || 10;
      draw();
    });
    selectWrap.appendChild(select);

    function draw() {
      box.textContent = '';
      var list = current.list;
      var max = list.length ? list[0].value : 0;
      var slice = limit === 'all' ? list : list.slice(0, limit);

      slice.forEach(function (item) {
        var btn = aiEl('button', 'ai-rank-row');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.appendChild(aiEl('span', 'ai-rank-name', item.label || item.name));

        var track = aiEl('span', 'ai-rank-track');
        var fill = aiEl('span', 'ai-rank-fill');
        fill.style.width = max ? Math.max(1, Math.round((item.value / max) * 100)) + '%' : '0%';
        if (typeof colorFor === 'function') fill.style.background = colorFor(item.name, 0);
        track.appendChild(fill);
        btn.appendChild(track);

        var val = aiEl('span', 'ai-rank-val');
        val.appendChild(aiEl('span', 'ai-rank-num', fmt(item.value)));
        val.appendChild(aiEl('small', 'ai-rank-pct', fmtPct(item.value, current.total)));
        btn.appendChild(val);

        var detail = aiEl('div', 'ai-detail');
        detail.hidden = true;
        btn.addEventListener('click', function () {
          var open = btn.getAttribute('aria-expanded') === 'true';
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          if (open) { detail.hidden = true; return; }
          if (!detail.childNodes.length) {
            var info = current.sub(item);
            detail.appendChild(aiEl('p', 'ai-detail-title', info.title));
            if (!info.list.length) {
              detail.appendChild(aiEl('p', 'ai-detail-empty', 'Tidak ada rincian untuk baris ini.'));
            }
            info.list.slice(0, 6).forEach(function (sub) {
              var row = aiEl('div', 'ai-detail-row');
              row.appendChild(aiEl('span', 'ai-detail-name', sub.name));
              row.appendChild(aiEl('span', 'ai-detail-val', fmt(sub.value) + ' \u00b7 ' + fmtPct(sub.value, item.value)));
              detail.appendChild(row);
            });
          }
          detail.hidden = false;
        });

        box.appendChild(btn);
        box.appendChild(detail);
      });
    }

    views.forEach(function (view, index) {
      var b = aiEl('button', 'ai-seg-btn' + (index === 0 ? ' is-active' : ''), view.label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
      b.addEventListener('click', function () {
        current = view;
        Array.prototype.forEach.call(seg.children, function (child) {
          child.classList.toggle('is-active', child === b);
          child.setAttribute('aria-selected', child === b ? 'true' : 'false');
        });
        draw();
      });
      seg.appendChild(b);
    });

    controls.appendChild(seg);
    controls.appendChild(selectWrap);
    root.appendChild(controls);
    root.appendChild(box);
    draw();
  }

  function renderAIMatrixSection(root, title, desc, rowNames, colNames, getValue, note) {
    if (!rowNames.length || !colNames.length) return;
    root.appendChild(aiEl('h3', 'ai-h', title));
    root.appendChild(aiEl('p', 'ai-body', desc));

    var colMax = {};
    colNames.forEach(function (col) {
      var m = 0;
      rowNames.forEach(function (row) {
        var v = getValue(row, col);
        if (v > m) m = v;
      });
      colMax[col] = m || 1;
    });

    var wrap = aiEl('div', 'ai-table-wrap');
    var table = aiEl('table', 'ai-table');
    var thead = document.createElement('thead');
    var hr = document.createElement('tr');
    hr.appendChild(aiEl('th', 'ai-rowhead', 'Kategori'));
    colNames.forEach(function (col) { hr.appendChild(aiEl('th', 'ai-num', col)); });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    rowNames.forEach(function (row) {
      var tr = document.createElement('tr');
      tr.appendChild(aiEl('th', 'ai-rowhead', row));
      colNames.forEach(function (col) {
        var v = getValue(row, col);
        var td = aiEl('td', 'ai-num', v ? fmt(v) : '\u00b7');
        if (v) td.style.background = 'rgba(37, 99, 235, ' + (0.06 + 0.5 * (v / colMax[col])).toFixed(2) + ')';
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    root.appendChild(wrap);
    if (note) root.appendChild(aiEl('p', 'ai-caution', note));
  }

  function renderAIOpportunityGroups(root, groups) {
    var totalItems = groups.reduce(function (acc, group) { return acc + group.items.length; }, 0);

    var tools = aiEl('div', 'ai-opps-tools');
    tools.appendChild(aiEl('span', 'ai-opps-count', fmt(totalItems) + ' ide dalam ' + fmt(groups.length) + ' kelompok. Klik judul untuk membuka atau menutup.'));
    var toggle = aiEl('button', 'ghost small ai-opps-toggle', 'Tutup semua');
    toggle.type = 'button';
    tools.appendChild(toggle);
    root.appendChild(tools);

    var cards = [];
    groups.forEach(function (group) {
      var det = document.createElement('details');
      det.className = 'ai-opps';
      det.open = true;

      var summary = aiEl('summary', 'ai-opps-sum');
      summary.appendChild(aiEl('span', 'ai-h4', group.title));
      summary.appendChild(aiEl('span', 'ai-opps-badge', fmt(group.items.length)));
      det.appendChild(summary);

      if (group.intro) det.appendChild(aiEl('p', 'ai-body', group.intro));
      var ul = aiEl('ul', 'ai-list');
      group.items.forEach(function (item) {
        var li = aiEl('li', 'ai-li');
        li.appendChild(aiEl('strong', '', item[0] + ': '));
        li.appendChild(document.createTextNode(item[1]));
        ul.appendChild(li);
      });
      det.appendChild(ul);
      root.appendChild(det);
      cards.push(det);
    });

    toggle.addEventListener('click', function () {
      var anyOpen = cards.some(function (card) { return card.open; });
      cards.forEach(function (card) { card.open = !anyOpen; });
      toggle.textContent = anyOpen ? 'Buka semua' : 'Tutup semua';
    });
  }

  function renderAIPelatihanReport(rows) {
    var host = $('aiPlaceholder');
    if (!host) return;
    host.textContent = '';

    var info = state.pelatihanInfo || {};
    var catKey = schema().categoryKey || 'jenis';
    var isDasar = state.datasetId === 'pelatihan_dasar';
    var unit = schema().metricUnit || 'peserta';
    var metricLabel = info.metricLabel || 'Peserta';

    var total = 0;
    var cats = {};
    var catPrograms = {};
    var catByYear = {};
    var yearsMap = {};
    var yearPrograms = {};
    var bidangMap = {};
    var lokasiMap = {};
    var lembagaMap = {};
    var jenisByBidang = {};
    var bidangByJenis = {};
    var jenisByLokasi = {};
    var lokasiByJenis = {};
    var jenisByLembaga = {};
    var lembagaByJenis = {};
    var missingFields = 0;

    function bump(map, key, value) {
      map[key] = (map[key] || 0) + value;
    }

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var j = Number(r.jumlah) || 0;
      total += j;
      var c = r[catKey] || 'Tidak tercatat';
      var y = r.tahun ? String(r.tahun) : 'Tidak tercatat';
      cats[c] = (cats[c] || 0) + j;
      catPrograms[c] = (catPrograms[c] || 0) + 1;
      yearsMap[y] = (yearsMap[y] || 0) + j;
      yearPrograms[y] = (yearPrograms[y] || 0) + 1;
      catByYear[c] = catByYear[c] || {};
      catByYear[c][y] = (catByYear[c][y] || 0) + j;

      if (!isDasar) {
        var b = r.bidang || 'Tidak tercatat';
        var l = r.lokasi || 'Tidak tercatat';
        var lm = r.lembaga || 'Tidak tercatat';
        if (!r.bidang || !r.lokasi || !r.lembaga) missingFields++;
        bump(bidangMap, b, j);
        bump(lokasiMap, l, j);
        bump(lembagaMap, lm, j);
        bump(jenisByBidang[b] = jenisByBidang[b] || {}, c, j);
        bump(bidangByJenis[c] = bidangByJenis[c] || {}, b, j);
        bump(jenisByLokasi[l] = jenisByLokasi[l] || {}, c, j);
        bump(lokasiByJenis[c] = lokasiByJenis[c] || {}, l, j);
        bump(jenisByLembaga[lm] = jenisByLembaga[lm] || {}, c, j);
        bump(lembagaByJenis[c] = lembagaByJenis[c] || {}, lm, j);
      }
    }

    function toList(obj) {
      return Object.keys(obj).map(function (k) { return { name: k, value: obj[k] }; })
        .sort(function (a, b) { return b.value - a.value || cmpId(a.name, b.name); });
    }

    var catList = toList(cats);
    var yearKeys = Object.keys(yearsMap).filter(function (y) { return y !== 'Tidak tercatat'; }).sort();
    var yearList = yearKeys.map(function (y) { return { name: y, value: yearsMap[y] }; });
    var bidangList = toList(bidangMap);
    var lokasiList = toList(lokasiMap);
    var lembagaList = toList(lembagaMap);
    var programs = rows.length;
    var avg = programs ? total / programs : 0;
    var topCat = catList[0] || { name: '\u2014', value: 0 };
    var secondCat = catList[1] || null;

    var top3Share = catList.slice(0, 3).reduce(function (acc, item) { return acc + item.value; }, 0);
    var biggestProgram = rows.slice().sort(function (a, b) { return (Number(b.jumlah) || 0) - (Number(a.jumlah) || 0); })[0];
    var multiYearCats = 0;
    catList.forEach(function (cat) {
      if (Object.keys(catByYear[cat.name] || {}).filter(function (y) { return y !== 'Tidak tercatat'; }).length > 1) multiYearCats++;
    });

    var peakYear = yearKeys.length
      ? yearKeys.reduce(function (best, y) { return yearsMap[y] > yearsMap[best] ? y : best; }, yearKeys[0])
      : null;

    var root = document.createElement('div');
    root.className = 'ai-report';
    host.appendChild(root);

    var intro = document.createElement('p');
    intro.className = 'ai-intro';
    intro.textContent = 'Ringkasan analitik otomatis untuk dataset "' + (info.label || state.datasetId) + '" berdasarkan tampilan yang sedang Anda lihat.';
    root.appendChild(intro);

    var metaBox = document.createElement('div');
    metaBox.className = 'ai-meta';
    var metaItems = [
      ['Total ' + metricLabel, fmt(total)],
      ['Jumlah program / kelas', fmt(programs) + ' baris'],
      ['Kategori unik', fmt(catList.length)],
      ['Rentang tahun', yearKeys.length > 1 ? yearKeys[0] + '\u2013' + yearKeys[yearKeys.length - 1] : (yearKeys[0] || '\u2014')],
      ['Rata-rata peserta per program', fmt(Math.round(avg))],
      ['Kategori terbanyak', topCat.name + ' (' + fmt(topCat.value) + ')'],
      ['Konsentrasi 3 kategori teratas', fmtPct(top3Share, total)],
      ['Program terbesar', biggestProgram ? ((biggestProgram[catKey] || '\u2014') + ' \u00b7 ' + fmt(biggestProgram.jumlah) + ' ' + unit) : '\u2014']
    ];
    if (!isDasar) {
      metaItems.push(['Bidang \u00b7 lokasi \u00b7 lembaga', fmt(bidangList.length) + ' bidang \u00b7 ' + fmt(lokasiList.length) + ' lokasi \u00b7 ' + fmt(lembagaList.length) + ' lembaga']);
    }
    metaItems.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'ai-meta-row';
      var label = document.createElement('span');
      label.className = 'ai-meta-label';
      label.textContent = item[0];
      var val = document.createElement('span');
      val.className = 'ai-meta-val';
      val.textContent = item[1];
      val.title = item[1];
      row.appendChild(label);
      row.appendChild(val);
      metaBox.appendChild(row);
    });
    root.appendChild(metaBox);

    var note = document.createElement('p');
    note.className = 'ai-caution';
    note.textContent = 'Catatan akurasi: angka pelatihan berasal dari agregat jumlah peserta per program, bukan data peserta individu. Satu peserta bisa mengikuti beberapa pelatihan, dan data tidak mencatat hasil lanjutan (usaha yang berjalan). Perlakukan report ini sebagai indikasi pola, bukan audit.';
    root.appendChild(note);

    // ---- narrative ----
    var h1 = document.createElement('h3');
    h1.className = 'ai-h';
    h1.textContent = 'Apa yang ditunjukkan angka';
    root.appendChild(h1);

    var p1 = document.createElement('p');
    p1.className = 'ai-body';
    p1.innerHTML = 'Dataset ini mencatat ' + fmt(total) + ' ' + unit + ' dari ' + fmt(programs) + ' program pelatihan' +
      (yearKeys.length ? ' pada ' + (yearKeys.length > 1 ? yearKeys[0] + '\u2013' + yearKeys[yearKeys.length - 1] : yearKeys[0]) : '') + '. ' +
      'Kategori terbanyak adalah <strong>' + topCat.name + '</strong> dengan ' + fmt(topCat.value) + ' ' + unit + ' (' + fmtPct(topCat.value, total) + ')' +
      (secondCat ? ', diikuti <strong>' + secondCat.name + '</strong> (' + fmt(secondCat.value) + ' ' + unit + ', ' + fmtPct(secondCat.value, total) + ').' : '.');
    root.appendChild(p1);

    var p2 = document.createElement('p');
    p2.className = 'ai-body';
    p2.innerHTML = 'Rata-rata tiap program menampung ' + fmt(Math.round(avg)) + ' ' + unit + '. ' +
      (peakYear ? 'Tahun dengan peserta terbanyak adalah <strong>' + peakYear + '</strong> (' + fmt(yearsMap[peakYear]) + ' ' + unit + ', ' + fmtPct(yearsMap[peakYear], total) + ' dari total pada tampilan ini). ' : '') +
      (isDasar
        ? 'Karena beberapa topik muncul di lebih dari satu tahun, angka ini menunjukkan intensitas pelatihan, bukan jumlah orang unik.'
        : 'Dataset masyarakat terkonsolidasi dalam satu tahun, sehingga lebih tepat dibaca sebagai potret program, bukan tren antartahun.');
    root.appendChild(p2);

    if (!isDasar && bidangList.length) {
      var p3 = document.createElement('p');
      p3.className = 'ai-body';
      p3.innerHTML = 'Dari sisi bidang, <strong>' + bidangList[0].name + '</strong> mendominasi dengan ' + fmtPct(bidangList[0].value, total) + ' peserta' +
        (bidangList[1] ? ', disusul <strong>' + bidangList[1].name + '</strong> (' + fmtPct(bidangList[1].value, total) + ')' : '') + '. ' +
        (lokasiList.length ? 'Lokasi program paling sering muncul: <strong>' + lokasiList[0].name + '</strong>' : '') +
        (lembagaList.length ? ', dengan lembaga mitra terbanyak <strong>' + lembagaList[0].name + '</strong> (' + fmt(lembagaList[0].value) + ' ' + unit + ').' : '.');
      root.appendChild(p3);
    }

    // ---- interactive explorer ----
    var views;
    if (isDasar) {
      views = [
        {
          id: 'pelatihan', label: 'Pelatihan', list: catList, total: total,
          sub: function (item) {
            return { title: 'Peserta per tahun', list: toList(catByYear[item.name] || {}) };
          }
        },
        {
          id: 'tahun', label: 'Tahun', list: yearList, total: total,
          sub: function (item) {
            var list = catList.filter(function (cat) {
              return (catByYear[cat.name] || {})[item.name];
            }).map(function (cat) {
              return { name: cat.name, value: catByYear[cat.name][item.name] };
            }).sort(function (a, b) { return b.value - a.value; });
            return { title: 'Pelatihan dengan peserta terbanyak pada tahun ' + item.name, list: list };
          }
        }
      ];
    } else {
      views = [
        {
          id: 'jenis', label: 'Jenis', list: catList, total: total,
          sub: function (item) {
            var subs = toList(bidangByJenis[item.name] || {}).map(function (x) {
              return { name: 'Bidang: ' + x.name, value: x.value };
            });
            toList(lokasiByJenis[item.name] || {}).slice(0, 2).forEach(function (x) {
              subs.push({ name: 'Lokasi: ' + x.name, value: x.value });
            });
            toList(lembagaByJenis[item.name] || {}).slice(0, 2).forEach(function (x) {
              subs.push({ name: 'Lembaga: ' + x.name, value: x.value });
            });
            return { title: 'Bidang, lokasi, dan lembaga terkait', list: subs };
          }
        },
        {
          id: 'bidang', label: 'Bidang', list: bidangList, total: total,
          sub: function (item) {
            return { title: 'Jenis pelatihan di bidang ini', list: toList(jenisByBidang[item.name] || {}) };
          }
        },
        {
          id: 'lokasi', label: 'Lokasi', list: lokasiList, total: total,
          sub: function (item) {
            return { title: 'Jenis pelatihan di lokasi ini', list: toList(jenisByLokasi[item.name] || {}) };
          }
        },
        {
          id: 'lembaga', label: 'Lembaga', list: lembagaList, total: total,
          sub: function (item) {
            return { title: 'Jenis pelatihan dari lembaga ini', list: toList(jenisByLembaga[item.name] || {}) };
          }
        }
      ];
    }
    renderAIGenericExplorer(root, views);

    // ---- year trend ----
    root.appendChild(aiEl('h3', 'ai-h', 'Tren antartahun'));
    if (yearKeys.length > 1) {
      var maxYear = 0;
      var peakYearVal = yearKeys[0];
      yearKeys.forEach(function (y) {
        if (yearsMap[y] > maxYear) { maxYear = yearsMap[y]; peakYearVal = y; }
      });
      var yearText = 'Dari ' + yearKeys[0] + ' sampai ' + yearKeys[yearKeys.length - 1] + ', tahun dengan peserta terbanyak adalah ' + peakYearVal + ' (' + fmt(yearsMap[peakYearVal]) + ' ' + unit + ', ' + fmtPct(yearsMap[peakYearVal], total) + '). ' + fmt(multiYearCats) + ' dari ' + fmt(catList.length) + ' kategori muncul di lebih dari satu tahun, jadi sebagian pelatihan bersifat berulang, bukan sekali jalan.';
      root.appendChild(aiEl('p', 'ai-body', yearText));

      var chart = aiEl('div', 'ai-bars');
      yearKeys.forEach(function (y) {
        var row = aiEl('div', 'ai-bar-row');
        row.title = y + ': ' + fmt(yearsMap[y]) + ' ' + unit + ' dari ' + fmt(yearPrograms[y] || 0) + ' program';
        row.appendChild(aiEl('span', 'ai-bar-label', y));
        var track = aiEl('div', 'ai-bar-track');
        var fill = aiEl('div', 'ai-bar-fill');
        fill.style.width = maxYear ? Math.max(1, Math.round((yearsMap[y] / maxYear) * 100)) + '%' : '0%';
        track.appendChild(fill);
        row.appendChild(track);
        row.appendChild(aiEl('span', 'ai-bar-val', fmt(yearsMap[y]) + ' \u00b7 ' + fmtPct(yearsMap[y], total)));
        chart.appendChild(row);
      });
      root.appendChild(chart);
    } else {
      root.appendChild(aiEl('p', 'ai-body', 'Seluruh ' + fmt(programs) + ' baris berada pada tahun ' + (yearKeys[0] || 'tidak tercatat') + ', sehingga tidak ada tren antartahun yang bisa dibaca. Bagian ini sengaja tidak memaksa membuat grafik: satu titik waktu bukan tren.'));
    }
    root.appendChild(aiEl('p', 'ai-caution', 'Angka per tahun adalah jumlah peserta per kelas yang tercatat, bukan jumlah orang unik. Perubahan jumlah bisa berasal dari perubahan penyelenggaraan atau cara pencatatan, bukan hanya dari permintaan pasar.'));

    // ---- matrix ----
    if (isDasar) {
      renderAIMatrixSection(
        root,
        'Komposisi pelatihan per tahun',
        'Peserta per pelatihan dan tahun. Warna lebih gelap berarti pelatihan itu lebih besar pada tahun tersebut. Hanya 8 pelatihan teratas yang ditampilkan.',
        catList.slice(0, 8).map(function (c) { return c.name; }),
        yearKeys,
        function (cat, y) { return (catByYear[cat] || {})[y] || 0; },
        'Sel kosong berarti tidak ada penyelenggaraan yang tercatat pada tahun itu, bisa karena memang tidak ada atau karena data belum lengkap.'
      );
    } else if (bidangList.length > 1) {
      renderAIMatrixSection(
        root,
        'Komposisi jenis per bidang',
        'Peserta per jenis pelatihan dan bidang. Warna lebih gelap berarti porsi lebih besar di bidang tersebut. Hanya 8 jenis teratas yang ditampilkan.',
        catList.slice(0, 8).map(function (c) { return c.name; }),
        bidangList.map(function (b) { return b.name; }),
        function (jenis, b) { return (jenisByBidang[b] || {})[jenis] || 0; },
        'Bidang dengan peserta besar belum tentu punya jenis yang beragam; cek jumlah jenisnya di eksplorasi peringkat.'
      );
    }


    // ---- data quality ----
    root.appendChild(aiEl('h3', 'ai-h', 'Kualitas data & keterbatasan'));
    var qList = aiEl('ul', 'ai-list');
    function qItem(label, text) {
      var li = aiEl('li', 'ai-li');
      li.appendChild(aiEl('strong', '', label + ': '));
      li.appendChild(document.createTextNode(text));
      qList.appendChild(li);
    }
    qItem('Bentuk data', 'Setiap baris adalah satu program/kelas dengan jumlah peserta agregat, bukan data per orang. Satu orang bisa muncul di beberapa kelas, jadi total peserta bukan jumlah orang unik.');
    qItem('Sebaran program', fmt(programs) + ' baris program dengan rata-rata ' + fmt(Math.round(avg)) + ' ' + unit + ' per program. Program terbesar: ' + (biggestProgram ? (biggestProgram[catKey] || '\u2014') + ' (' + fmt(biggestProgram.jumlah) + ' ' + unit + ')' : '\u2014') + '.');
    qItem('Konsentrasi kategori', 'Tiga kategori teratas memuat ' + fmtPct(top3Share, total) + ' dari total peserta. Angka ini menunjukkan fokus penyelenggaraan, belum tentu fokus permintaan pasar.');
    if (!isDasar) {
      qItem('Label tidak konsisten', fmt(lokasiList.length) + ' nilai lokasi dan ' + fmt(lembagaList.length) + ' nilai lembaga, sebagian berupa alamat, sebagian nama tempat, sebagian nama program. ' + fmt(missingFields) + ' baris memiliki minimal satu kolom bidang/lokasi/lembaga kosong.');
    }
    qItem('Tanpa data hasil', 'Tidak ada informasi apakah alumni membuka usaha, berapa omzetnya, atau berapa lama bertahan. Karena itu laporan ini mengukur pelatihan yang diberikan, bukan keberhasilan usaha yang dihasilkan.');
    root.appendChild(qList);

    // ---- business opportunities ----
    var h2 = document.createElement('h3');
    h2.className = 'ai-h';
    h2.textContent = 'Peluang bisnis & strategi (berdasarkan pola data, bukan mutlak)';
    root.appendChild(h2);

    var oppNote = document.createElement('p');
    oppNote.className = 'ai-caution';
    oppNote.textContent = 'Data pelatihan tidak 100% akurat dan tidak melacak apakah alumni benar-benar berusaha. Gunakan daftar ini sebagai hipotesis peluang untuk divalidasi, bukan jaminan pasar.';
    root.appendChild(oppNote);

    var baristaVal = 0;
    for (var bi = 0; bi < catList.length; bi++) {
      if (catList[bi].name === 'Barista') { baristaVal = catList[bi].value; break; }
    }

    var topJenis = catList[0] ? catList[0].name : '\u2014';
    var topBidang = bidangList[0] ? bidangList[0].name : '\u2014';
    var topLembaga = lembagaList[0] ? lembagaList[0].name : '\u2014';
    var yearSpan = yearKeys.length > 1 ? yearKeys[0] + '\u2013' + yearKeys[yearKeys.length - 1] : (yearKeys[0] || '\u2014');

    var groups;
    if (isDasar) {
      groups = [
        {
          title: 'Keahlian dengan volume pelatihan terbesar',
          intro: 'Topik di bawah ini adalah yang paling banyak peserta terlatih pada tampilan ini. Volume pelatihan adalah sinyal pasokan tenaga terampil, belum tentu sinyal permintaan pasar.',
          items: [
            ['Barista', 'Mencatat ' + fmt(baristaVal) + ' peserta (' + fmtPct(baristaVal, total || 1) + '). Peluang: kedai kopi kecil, coffee cart untuk acara, barista lepas, atau konsultasi menu untuk usaha yang baru buka.'],
            ['Fotografi, konten kreator, dan digital marketing', 'Tiga topik pemasaran visual ini termasuk kelompok terbesar. Peluang: jasa foto/video produk untuk UMKM, pengelolaan media sosial, dan paket konten siap unggah.'],
            ['Pastry, bakery, dan barbershop', 'Topik berbasis keterampilan tangan dengan permintaan stabil. Peluang: bakery rumahan, snack box, layanan kue pesanan, dan barbershop kecil dengan sistem antar.'],
            ['Exportir dan desain produk & kemasan', 'Menandakan minat pada pasar yang lebih besar. Peluang: pendampingan ekspor, desain kemasan, dan penyiapan dokumen produk untuk UMKM.'],
          ]
        },
        {
          title: 'Usaha jasa yang bisa langsung dijalankan',
          items: [
            ['Coffee cart / barista lepas', 'Modal lebih kecil daripada membuka kafe; cocok untuk menguji lokasi dan menu sebelum menambah investasi tetap.'],
            ['Studio foto produk mini', 'Banyak UMKM butuh foto untuk marketplace. Satu set alat dan latar bisa melayani beberapa klien per hari.'],
            ['Bakery rumahan dan snack box', 'Permintaan dari kantor, acara, dan reseller. Kunci utama bukan resep, melainkan konsistensi rasa dan jadwal produksi.'],
            ['Barbershop kecil', 'Model layanan berulang (potong rambut) lebih mudah diprediksi daripada penjualan produk sekali beli.'],
          ]
        },
        {
          title: 'Peluang B2B dan rantai pasok',
          items: [
            ['Pemasok bahan baku kopi dan pastry', 'Peserta pelatihan barista/pastry menciptakan permintaan bahan baku, kemasan, dan peralatan.'],
            ['Pelatihan in-house untuk kafe dan UMKM', 'Perusahaan bisa membeli pelatihan ulang bagi karyawan; ini memindahkan peluang dari konsumen individu ke anggaran perusahaan.'],
            ['Penyaluran tenaga terlatih', 'Menghubungkan alumni dengan kafe, barbershop, atau toko kue yang kekurangan tenaga terampil.'],
          ]
        },
        {
          title: 'Program lanjutan dan retensi alumni',
          intro: fmt(multiYearCats) + ' dari ' + fmt(catList.length) + ' topik muncul di lebih dari satu tahun, menandakan pelatihan berulang.',
          items: [
            ['Kelas praktik lanjutan', 'Peserta dasar bisa ditingkatkan ke level menengah (mis. barista lanjutan, pastry artisan) sehingga nilai jualnya naik.'],
            ['Komunitas alumni per topik', 'Retensi peserta lebih murah daripada mencari peserta baru, dan komunitas membuka aliran rujukan kerja.'],
            ['Sertifikasi dan portofolio', 'Sertifikat dan portofolio karya membuat alumni lebih mudah diterima kerja atau dipercaya klien.'],
          ]
        },
        {
          title: 'Cara menguji sebelum eksekusi',
          items: [
            ['Validasi permintaan', 'Wawancarai 10\u201315 alumni atau calon pelanggan di 1\u20132 kecamatan sebelum menyewa tempat atau membeli alat.'],
            ['Ukur kompetisi', 'Hitung jumlah usaha sejenis dalam radius layanan; dataset ini tidak memuat pesaing secara langsung.'],
            ['Batas data', 'Hanya ' + fmt(programs) + ' baris program pada ' + yearSpan + '. Angka adalah peserta per kelas, bukan orang unik, dan tanpa data hasil usaha.'],
          ]
        },
      ];
    } else {
      groups = [
        {
          title: 'Keahlian dengan volume peserta terbesar',
          intro: 'Jenis pelatihan di bawah ini menyerap peserta paling banyak. Fokus pada keahlian yang sudah teruji diminati, bukan pada ide yang belum ada pelatihnya.',
          items: [
            ['Menjahit dan membatik', 'Menjahit mencatat ' + fmt(catList[0] ? catList[0].value : 0) + ' peserta. Peluang: konveksi kecil, jasa jahit/permak, dan produk batik atau kerajinan untuk pasar lokal serta souvenir.'],
            ['Tata rias pengantin', 'Termasuk jenis terbesar. Peluang: jasa MUA, paket rias pernikahan, dan layanan rias untuk acara kantor atau wisuda.'],
            ['Catering dan pastry', 'Permintaan makan untuk acara. Peluang: katering rumahan, snack box, dan pesanan kue untuk rapat atau syukuran.'],
            ['Uji kompetensi', 'Menandakan kebutuhan pengakuan keahlian. Peluang: kelas persiapan uji kompetensi, pendampingan portofolio, dan sertifikasi lanjutan.'],
          ]
        },
        {
          title: 'Usaha rumahan yang bisa dimulai kecil',
          items: [
            ['Konveksi dan jasa jahit', 'Mulai dari pesanan satuan/permak, lalu naik ke produksi kecil bila sudah punya pola kerja tetap.'],
            ['Jasa MUA dan paket pernikahan', 'Bermitra dengan fotografer, dekorasi, dan catering untuk menawarkan paket gabungan, bukan jasa tunggal.'],
            ['Katering rumahan dan snack box', 'Targetkan pesanan rutin kantor/sekolah agar pendapatan lebih stabil daripada pesanan musiman.'],
            ['Produk batik dan kerajinan', 'Peluang di souvenir khas Bandung, oleh-oleh, dan aksesori; butuh desain yang konsisten dan kemasan rapi.'],
          ]
        },
        {
          title: 'Pasar, distribusi, dan kemitraan',
          items: [
            ['Jaringan vendor acara', 'Banyak usaha ini bergerak di acara (pernikahan, kantor). Kemitraan lintas jasa lebih kuat daripada bersaing sendiri.'],
            ['Titip jual dan reseller', 'Titik jual di toko/salon dan reseller memperluas jangkauan tanpa membuka tempat sendiri.'],
            ['Kemitraan lembaga pelatihan', 'Lembaga mitra terbesar: ' + topLembaga + '. Peluang: kolaborasi kurikulum, penyaluran kerja, dan program lanjutan bersama.'],
            ['Bidang kewirausahaan sebagai pintu masuk', 'Bidang ' + topBidang + ' mencatat ' + fmtPct(bidangList[0] ? bidangList[0].value : 0, total) + ' peserta; pendampingan pasca pelatihan (pembukuan, pemasaran, permodalan) relevan untuk kelompok ini.'],
          ]
        },
        {
          title: 'Lokasi, logistik, dan layanan pendukung',
          items: [
            ['Pelatihan berpindah (mobile)', 'Ada ' + fmt(lokasiList.length) + ' lokasi berbeda. Penyedia alat, bahan, dan logistik pelatihan keliling punya pasar yang tersebar.'],
            ['Kemitraan tempat', 'Beberapa lokasi berupa alamat dan tempat pelatihan; kerja sama venue bisa menurunkan biaya penyelenggaraan.'],
            ['Distribusi bahan baku', 'Kebutuhan kain, benang, bahan rias, dan bahan kue meningkat seiring jumlah kelas; ini peluang pemasok lokal.'],
          ]
        },
        {
          title: 'Pendampingan, pembiayaan, dan retensi',
          items: [
            ['Pendampingan pasca pelatihan', 'Momentum paling berharga ada setelah kelas selesai: pendampingan usaha 3\u20136 bulan, pendampingan izin, dan akses pasar.'],
            ['Pembiayaan mikro', 'Alumni yang sudah punya keterampilan lebih siap menerima pinjaman kecil, tetapi perlu pendampingan arus kas.'],
            ['Komunitas alumni', 'Jaringan alumni per jenis pelatihan membantu rujukan pesanan dan kerja sama produksi.'],
          ]
        },
        {
          title: 'Cara menguji sebelum eksekusi',
          items: [
            ['Validasi permintaan', 'Dataset ini potret satu tahun (' + (yearKeys[0] || 'tidak tercatat') + ') tanpa data hasil. Cek harga pasar dan jumlah pesaing nyata di lapangan.'],
            ['Batas data', fmt(programs) + ' baris program dengan jumlah peserta agregat; tidak ada info pendapatan, tenaga kerja, atau usaha yang bertahan.'],
            ['Prioritas uji', 'Pilih satu keahlian (' + topJenis + ') dan satu lokasi, jalankan uji penjualan 2\u20134 minggu sebelum menambah kapasitas.'],
          ]
        },
      ];
    }

    renderAIOpportunityGroups(root, groups);

    var det = document.createElement('details');
    det.className = 'ai-details';
    det.appendChild(aiEl('summary', '', 'Cara angka ini dihitung dan batasannya'));
    det.appendChild(aiEl('p', 'ai-body', 'Semua angka memakai baris yang lolos filter dashboard. Jumlah peserta adalah penjumlahan kolom jumlah pada setiap baris program. Peringkat kategori, bidang, lokasi, dan lembaga dihitung dari peserta, bukan dari jumlah kelas. Eksplorasi peringkat dan tabel komposisi memakai data yang sama. Tahun mengikuti kolom tahun pada data; jika hanya ada satu tahun, grafik tren tidak dibuat.'));
    det.appendChild(aiEl('p', 'ai-body', 'Batasannya: data agregat per program, bukan per orang; tidak ada ID peserta sehingga peserta yang mengikuti beberapa kelas terhitung berulang; tidak ada data hasil usaha, omzet, atau status usaha; label lokasi dan lembaga tidak seragam; dan dataset masyarakat hanya mencakup satu tahun. Gunakan report ini sebagai peta pertanyaan, bukan bukti permintaan pasar.'));
    root.appendChild(det);

    var closing = document.createElement('p');
    closing.className = 'ai-closing';
    closing.textContent = 'Kesimpulan: pola pelatihan menunjukkan keahlian yang paling sering disiapkan (mis. barista, fotografi, menjahit, tata rias, catering). Anggap ini sebagai sinyal permintaan keterampilan, lalu validasi dengan survei alumni atau data usaha sebelum mengambil keputusan bisnis.';
    root.appendChild(closing);
  }

  function renderAIHeader(meta, rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal) {
    $('aiSub').textContent = '';
    var root = document.getElementById('aiReportRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'aiReportRoot';
      root.className = 'ai-report';
      document.getElementById('aiPlaceholder').appendChild(root);
    }
    root.textContent = '';

    var intro = document.createElement('p');
    intro.className = 'ai-intro';
    intro.textContent = 'Ringkasan analitik otomatis dari tampilan yang sedang Anda lihat di Wirausaha Baru Kota Bandung (berbasis docs/data/compiled/wirausaha.json).';
    root.appendChild(intro);

    var metaBox = document.createElement('div');
    metaBox.className = 'ai-meta';
    var hasMeta = meta && typeof meta.totalRaw === 'number';
    var m1 = document.createElement('div');
    m1.className = 'ai-meta-row';
    m1.innerHTML = '<span class="ai-meta-label">Total catatan mentah (dataset)</span><span class="ai-meta-val">' + fmt(hasMeta ? meta.totalRaw : rawTotal) + '</span>';
    var m2 = document.createElement('div');
    m2.className = 'ai-meta-row';
    m2.innerHTML = '<span class="ai-meta-label">Duplikat identik disembunyikan</span><span class="ai-meta-val">' + fmt(hasMeta ? meta.exactDuplicates : dedupeExact) + '</span>';
    var m3 = document.createElement('div');
    m3.className = 'ai-meta-row';
    m3.innerHTML = '<span class="ai-meta-label">Duplikat lintas tahun disembunyikan</span><span class="ai-meta-val">' + fmt(hasMeta ? (meta.crossYearDuplicates || 0) : dedupeXYear) + '</span>';
    var m4 = document.createElement('div');
    m4.className = 'ai-meta-row';
    m4.innerHTML = '<span class="ai-meta-label">Catatan unik (setelah pembersihan)</span><span class="ai-meta-val">' + fmt(hasMeta ? meta.uniqueAcrossYears : uniqTotal) + '</span>';
    var m5 = document.createElement('div');
    m5.className = 'ai-meta-row';
    m5.innerHTML = '<span class="ai-meta-label">Pengusaha unik (setelah pembersihan)</span><span class="ai-meta-val">' + fmt(hasMeta ? meta.uniqueEntrepreneurs : uniqueEntrepreneurs) + '</span>';
    metaBox.appendChild(m1);
    metaBox.appendChild(m2);
    metaBox.appendChild(m3);
    metaBox.appendChild(m4);
    metaBox.appendChild(m5);
    root.appendChild(metaBox);

    var note = document.createElement('p');
    note.className = 'ai-caution';
    note.textContent = 'Catatan akurasi: data berasal dari portal Open Data Kota Bandung dan dapat mengandung human error, nama yang tidak konsisten, serta sektor/kelurahan yang dikelompokkan secara otomatis. Angka di tab ini adalah estimasi analitik, bukan kuesioner auditing resmi.';
    root.appendChild(note);
  }

  function renderTabContent(tabName) {
    if (tabName === 'overview') {
      renderOverviewCharts();
    } else if (tabName === 'map') {
      renderWilayahList();
      updateMapIfReady();
    } else if (tabName === 'table') {
      renderTableStructure();
      applyColumnFilters();
    } else if (tabName === 'ai') {
      renderAITab();
    }
    state.dirtyTabs[tabName] = false;
  }

  function applyFilter() {
    var out = [];
    for (var i = 0; i < state.rows.length; i++) {
      if (matchesFilters(state.rows[i], false)) out.push(state.rows[i]);
    }
    state.filtered = out;

    renderActiveFilterChips();
    renderSummary();

    state.dirtyTabs.overview = true;
    state.dirtyTabs.map = true;
    state.dirtyTabs.table = true;
    state.dirtyTabs.ai = true;

    if (state.tab !== 'table') {
      var hasColFilter = Object.keys(state.colFilters).some(function (k) { return Boolean(state.colFilters[k]); });
      if (!hasColFilter) {
        state.tableFiltered = out;
        $('tabTableCount').textContent = fmtCompact(out.length);
      }
    }

    renderTabContent(state.tab);
    writeUrlState();
  }

  /* ---------- KPI Summary ---------- */

  function renderSummary() {
    var host = $('summary');
    host.textContent = '';
    var rows = state.filtered;
    var cards = [];

    if (state.datasetId === 'wirausaha') {
      var baseTotal = state.meta.totalRaw;
      if (state.filters.dedupe) baseTotal -= state.meta.exactDuplicates;
      if (state.filters.dedupeCrossYear) baseTotal -= (state.meta.crossYearDuplicates || 0);
      var owners = new Set();
      var kecs = new Set();
      var kels = new Set();
      var sectors = {};
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r._ownerKey) owners.add(r._ownerKey);
        kecs.add(r.kecamatan);
        if (r._kelKey) kels.add(r._kelKey);
        sectors[r.sektor] = (sectors[r.sektor] || 0) + 1;
      }
      var topSector = '\u2014';
      var topSectorVal = 0;
      Object.keys(sectors).forEach(function (k) {
        if (sectors[k] > topSectorVal) {
          topSectorVal = sectors[k];
          topSector = k;
        }
      });

      cards = [
        {
          label: 'Total Catatan',
          value: fmt(rows.length),
          hint: rows.length === baseTotal
            ? (state.filters.dedupeCrossYear
                ? fmt((state.filters.dedupe ? state.meta.exactDuplicates : 0) + (state.meta.crossYearDuplicates || 0)) + ' duplikat & ulangan tahun dibersihkan'
                : (state.filters.dedupe ? state.meta.exactDuplicates + ' duplikat dibersihkan' : 'termasuk duplikat mentah'))
            : fmtPct(rows.length, baseTotal) + ' dari total data'
        },
        {
          label: 'Pengusaha Unik',
          value: fmt(owners.size),
          hint: 'nama unik per kecamatan'
        },
        {
          label: 'Sektor Terbesar',
          value: topSector,
          hint: topSectorVal ? fmt(topSectorVal) + ' (' + fmtPct(topSectorVal, rows.length) + ')' : 'tidak ada data'
        },
        {
          label: state.filters.kecamatan ? 'Kelurahan Tercatat' : 'Cakupan Wilayah',
          value: state.filters.kecamatan
            ? fmt(kels.size)
            : kecs.size + ' Kec',
          hint: state.filters.kecamatan
            ? 'di Kec. ' + state.filters.kecamatan
            : fmt(kels.size) + ' kelurahan aktif'
        }
      ];
    } else {
      var totalPeserta = sumWeight(rows);
      var allPeserta = sumWeight(state.rows);
      var catKey = schema().categoryKey;
      var catTotals = {};
      var years = {};
      rows.forEach(function (r) {
        var c = r[catKey] || 'Lainnya';
        catTotals[c] = (catTotals[c] || 0) + rowWeight(r);
        if (r.tahun) years[r.tahun] = true;
      });
      var topCat = '\u2014';
      var topCatVal = 0;
      Object.keys(catTotals).forEach(function (k) {
        if (catTotals[k] > topCatVal) {
          topCatVal = catTotals[k];
          topCat = k;
        }
      });
      var yearKeys = Object.keys(years).sort();
      var yearSpan = yearKeys.length > 1
        ? yearKeys[0] + '\u2013' + yearKeys[yearKeys.length - 1]
        : (yearKeys[0] || '\u2014');

      cards = [
        {
          label: 'Total ' + state.pelatihanInfo.metricLabel,
          value: fmt(totalPeserta),
          hint: totalPeserta === allPeserta ? 'seluruh dataset' : fmtPct(totalPeserta, allPeserta) + ' dari total'
        },
        {
          label: 'Jumlah Program / Kelas',
          value: fmt(rows.length),
          hint: 'baris catatan pelatihan'
        },
        {
          label: 'Kategori Terbanyak',
          value: topCat,
          hint: topCatVal ? fmt(topCatVal) + ' peserta' : 'tidak ada data'
        },
        {
          label: 'Rentang Tahun',
          value: yearSpan,
          hint: yearKeys.length + ' tahun tercatat'
        }
      ];
    }

    cards.forEach(function (c) {
      var el = document.createElement('article');
      el.className = 'stat';
      var l = document.createElement('p');
      l.className = 'stat-label';
      l.textContent = c.label;
      var v = document.createElement('p');
      v.className = 'stat-value';
      v.textContent = c.value;
      v.title = c.value;
      var h = document.createElement('p');
      h.className = 'stat-hint';
      h.textContent = c.hint;
      el.appendChild(l);
      el.appendChild(v);
      el.appendChild(h);
      host.appendChild(el);
    });
  }

  /* ---------- Interactive Tooltip ---------- */

  function showTooltip(clientX, clientY, title, lines) {
    var tip = $('chartTooltip');
    tip.textContent = '';

    var head = document.createElement('div');
    head.className = 'tooltip-title';
    head.textContent = title;
    tip.appendChild(head);

    lines.forEach(function (line) {
      var row = document.createElement('div');
      row.className = 'tooltip-row';

      var nameWrap = document.createElement('span');
      nameWrap.className = 'tooltip-name';
      if (line.color) {
        var dot = document.createElement('span');
        dot.className = 'tooltip-dot';
        dot.style.background = line.color;
        nameWrap.appendChild(dot);
      }
      var nameText = document.createElement('span');
      nameText.textContent = line.label;
      nameWrap.appendChild(nameText);

      var val = document.createElement('strong');
      val.textContent = line.value;

      row.appendChild(nameWrap);
      row.appendChild(val);
      tip.appendChild(row);
    });

    tip.hidden = false;
    var rect = tip.getBoundingClientRect();
    var pad = 12;
    var x = clientX + 14;
    var y = clientY - rect.height - 12;
    if (x + rect.width + pad > window.innerWidth) x = Math.max(pad, clientX - rect.width - 14);
    if (y < pad) y = clientY + 16;
    if (y + rect.height + pad > window.innerHeight) y = Math.max(pad, window.innerHeight - rect.height - pad);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }

  function hideTooltip() {
    $('chartTooltip').hidden = true;
  }

  /* ---------- Charts ---------- */

  function svgEl(tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    }
    return node;
  }

  function niceStep(val) {
    if (!(val > 0)) return 1;
    var pow = Math.pow(10, Math.floor(Math.log10(val)));
    var ladder = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < ladder.length; i++) {
      if (ladder[i] * pow >= val) return ladder[i] * pow;
    }
    return 10 * pow;
  }

  function clearChartHost(host, msg) {
    host.textContent = '';
    var p = document.createElement('p');
    p.className = 'chart-empty';
    p.textContent = msg;
    host.appendChild(p);
  }

  function renderYearChart() {
    var host = $('yearChart');
    var sub = $('yearChartSub');
    var unit = schema().metricUnit;
    $('yearChartTitle').textContent = state.datasetId === 'wirausaha'
      ? 'Catatan per Tahun'
      : 'Total ' + state.pelatihanInfo.metricLabel + ' per Tahun';

    var narrow = isNarrow();
    var yearSig = [
      state.datasetId,
      state.filters.dedupe ? 1 : 0,
      state.filters.dedupeCrossYear ? 1 : 0,
      state.filters.kecamatan,
      state.filters.kelurahan,
      state.filters.sektor,
      state.filters.search,
      narrow ? 1 : 0
    ].join('|');

    if (state.lastYearSig === yearSig && host.querySelector('.chart-bar')) {
      var activeYr = state.filters.tahun;
      host.querySelectorAll('.chart-bar').forEach(function (bar) {
        var match = activeYr && bar.dataset.year === activeYr;
        bar.classList.toggle('is-selected', Boolean(match));
        bar.classList.toggle('is-dim', Boolean(activeYr && !match));
      });
      return;
    }
    state.lastYearSig = yearSig;

    // Always compute year totals ignoring the year filter itself so user can click/compare years!
    var buckets = {};
    for (var i = 0; i < state.rows.length; i++) {
      var r = state.rows[i];
      if (!r.tahun || !matchesFilters(r, true)) continue;
      buckets[r.tahun] = (buckets[r.tahun] || 0) + rowWeight(r);
    }

    var items = Object.keys(buckets).sort(function (a, b) {
      return Number(a) - Number(b);
    }).map(function (y) {
      return { year: y, value: buckets[y] };
    });

    if (!items.length) {
      sub.textContent = '';
      clearChartHost(host, 'Tidak ada data tahun untuk filter ini.');
      return;
    }

    var totalAll = items.reduce(function (acc, it) { return acc + it.value; }, 0);
    sub.textContent = items.length + ' tahun \u00b7 total ' + fmt(totalAll) + ' ' + unit;

    var W = narrow ? 360 : 580;
    var H = narrow ? 220 : 250;
    var padL = narrow ? 42 : 48;
    var padR = 10;
    var padT = 22;
    var padB = 30;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var max = Math.max.apply(null, items.map(function (it) { return it.value; }));
    var step = niceStep(max / 4);
    var yMax = step * 4;

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Grafik jumlah per tahun' });

    for (var t = 0; t <= 4; t++) {
      var val = step * t;
      var y = padT + plotH - (val / yMax) * plotH;
      svg.appendChild(svgEl('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'chart-grid' }));
      var tick = svgEl('text', { x: padL - 7, y: y + 4, class: 'chart-axis', 'text-anchor': 'end' });
      tick.textContent = fmtCompact(val);
      svg.appendChild(tick);
    }

    var band = plotW / items.length;
    var barW = Math.min(48, band * 0.62);
    var activeYear = state.filters.tahun;

    items.forEach(function (item, idx) {
      var barH = (item.value / yMax) * plotH;
      var x = padL + band * idx + (band - barW) / 2;
      var y = padT + plotH - barH;
      var prev = idx > 0 ? items[idx - 1].value : null;
      var yoy = prev ? (((item.value - prev) / prev) * 100) : null;

      var cls = 'chart-bar';
      if (activeYear) cls += item.year === activeYear ? ' is-selected' : ' is-dim';

      var rect = svgEl('rect', {
        x: x,
        y: y,
        width: barW,
        height: Math.max(barH, 2),
        rx: Math.min(4, barW / 2),
        class: cls,
        'data-year': item.year,
        tabindex: '0',
        role: 'button',
        'aria-label': 'Tahun ' + item.year + ': ' + fmt(item.value) + ' ' + unit
      });

      function showBarTip(ev) {
        var lines = [
          { label: 'Jumlah', value: fmt(item.value) + ' ' + unit, color: '#0f766e' },
          { label: 'Porsi', value: fmtPct(item.value, totalAll) }
        ];
        if (yoy !== null && isFinite(yoy)) {
          lines.push({ label: 'YoY vs ' + items[idx - 1].year, value: (yoy >= 0 ? '+' : '') + yoy.toFixed(1) + '%' });
        }
        var pt = ev.touches ? ev.touches[0] : ev;
        showTooltip(pt.clientX, pt.clientY, 'Tahun ' + item.year, lines);
      }

      function toggleYear() {
        hideTooltip();
        state.filters.tahun = state.filters.tahun === item.year ? '' : item.year;
        syncFilterInputs();
        applyFilter();
      }

      rect.addEventListener('pointerenter', showBarTip);
      rect.addEventListener('pointermove', showBarTip);
      rect.addEventListener('pointerleave', hideTooltip);
      rect.addEventListener('click', toggleYear);
      rect.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleYear();
        }
      });

      svg.appendChild(rect);

      if (items.length <= 10) {
        var valLabel = svgEl('text', { x: x + barW / 2, y: y - 6, class: 'chart-value', 'text-anchor': 'middle' });
        valLabel.textContent = narrow ? fmtCompact(item.value) : fmt(item.value);
        svg.appendChild(valLabel);
      }

      var xLabel = svgEl('text', { x: x + barW / 2, y: padT + plotH + 18, class: 'chart-axis', 'text-anchor': 'middle' });
      xLabel.textContent = item.year;
      svg.appendChild(xLabel);
    });

    svg.appendChild(svgEl('line', { x1: padL, y1: padT + plotH, x2: W - padR, y2: padT + plotH, class: 'chart-baseline' }));
    host.textContent = '';
    host.appendChild(svg);
  }

  function renderCategoryDonut(list, total, mode, isWira) {
    var host = $('categoryDonut');
    if (!host) return;
    host.textContent = '';

    if (!list.length || !total) {
      host.hidden = true;
      return;
    }
    host.hidden = false;

    var slices;
    if (mode === 'sektor' || list.length <= 7) {
      slices = list.map(function (it, idx) {
        return {
          label: it.label,
          value: it.value,
          color: mode === 'sektor' ? sectorColor(it.label, idx) : SERIES_PALETTE[idx % SERIES_PALETTE.length],
          isOther: false
        };
      });
    } else {
      var top = list.slice(0, 6);
      var restSum = 0;
      for (var i = 6; i < list.length; i++) restSum += list[i].value;
      slices = top.map(function (it, idx) {
        return {
          label: it.label,
          value: it.value,
          color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
          isOther: false
        };
      });
      if (restSum > 0) {
        slices.push({ label: 'Lainnya', value: restSum, color: '#94a3b8', isOther: true });
      }
    }

    var size = 220;
    var cx = 110;
    var cy = 110;
    var r = 74;
    var strokeW = 30;
    var circ = 2 * Math.PI * r;
    var searchLower = state.filters.search ? state.filters.search.toLowerCase() : '';

    var svg = svgEl('svg', {
      class: 'donut-svg',
      viewBox: '0 0 ' + size + ' ' + size,
      role: 'img',
      'aria-label': 'Grafik donut distribusi kategori'
    });

    var bgRing = svgEl('circle', {
      cx: cx,
      cy: cy,
      r: r,
      fill: 'none',
      stroke: '#e2e8f0',
      'stroke-width': strokeW
    });
    svg.appendChild(bgRing);

    var centerVal = svgEl('text', {
      class: 'donut-center-val',
      x: cx,
      y: cy - 3,
      'text-anchor': 'middle'
    });
    centerVal.textContent = fmt(total);

    var centerSub = svgEl('text', {
      class: 'donut-center-sub',
      x: cx,
      y: cy + 15,
      'text-anchor': 'middle'
    });
    centerSub.textContent = schema().metricUnit;

    var offset = 0;
    slices.forEach(function (sl) {
      var frac = sl.value / total;
      var dash = frac * circ;
      var isSelected = isWira && !sl.isOther && (
        (mode === 'sektor' && state.filters.sektor === sl.label) ||
        (mode === 'jenis' && searchLower && searchLower === sl.label.toLowerCase())
      );

      var seg = svgEl('circle', {
        class: 'donut-slice' + (isSelected ? ' is-active' : '') + (isWira && !sl.isOther ? ' is-clickable' : ''),
        cx: cx,
        cy: cy,
        r: r,
        fill: 'none',
        stroke: sl.color,
        'stroke-width': isSelected ? strokeW + 5 : strokeW,
        'stroke-dasharray': dash + ' ' + circ,
        'stroke-dashoffset': -offset,
        transform: 'rotate(-90 ' + cx + ' ' + cy + ')'
      });

      var shortLabel = sl.label.length > 18 ? sl.label.slice(0, 17) + '\u2026' : sl.label;
      seg.addEventListener('mousemove', function (e) {
        centerVal.textContent = fmtPct(sl.value, total);
        centerSub.textContent = shortLabel;
        showTooltip(e.clientX, e.clientY, sl.label, [
          fmt(sl.value) + ' ' + schema().metricUnit + ' (' + fmtPct(sl.value, total) + ')'
        ]);
      });
      seg.addEventListener('mouseleave', function () {
        centerVal.textContent = fmt(total);
        centerSub.textContent = schema().metricUnit;
        hideTooltip();
      });

      if (isWira && !sl.isOther) {
        seg.addEventListener('click', function () {
          hideTooltip();
          if (mode === 'sektor') {
            state.filters.sektor = state.filters.sektor === sl.label ? '' : sl.label;
          } else {
            state.filters.search = state.filters.search === sl.label ? '' : sl.label;
          }
          syncFilterInputs();
          applyFilter();
        });
      }

      svg.appendChild(seg);
      offset += dash;
    });

    svg.appendChild(centerVal);
    svg.appendChild(centerSub);

    host.appendChild(svg);

    var legend = document.createElement('div');
    legend.className = 'donut-legend';
    slices.forEach(function (sl) {
      var item = document.createElement('div');
      item.className = 'donut-legend-item';
      var dot = document.createElement('span');
      dot.className = 'donut-legend-dot';
      dot.style.background = sl.color;
      var lbl = document.createElement('span');
      lbl.className = 'donut-legend-label';
      lbl.textContent = sl.label;
      lbl.title = sl.label;
      var pct = document.createElement('span');
      pct.className = 'donut-legend-pct';
      pct.textContent = fmtPct(sl.value, total);
      item.appendChild(dot);
      item.appendChild(lbl);
      item.appendChild(pct);
      legend.appendChild(item);
    });
    host.appendChild(legend);
  }

  function renderCategoryChart() {
    var host = $('categoryChart');
    var title = $('categoryChartTitle');
    var sub = $('categoryChartSub');
    var toggle = $('categoryModeToggle');
    var searchWrap = $('categorySearchWrap');
    var isWira = state.datasetId === 'wirausaha';

    toggle.hidden = !isWira;
    var mode = isWira ? state.categoryMode : 'pelatihan';
    searchWrap.hidden = !(isWira && mode === 'jenis');

    var key = isWira ? (mode === 'sektor' ? 'sektor' : 'jenis_usaha') : schema().categoryKey;
    title.textContent = isWira
      ? (mode === 'sektor' ? 'Distribusi Sektor Usaha' : 'Jenis Usaha Terbanyak')
      : 'Kategori ' + state.pelatihanInfo.metricLabel;

    var counts = {};
    var total = 0;
    state.filtered.forEach(function (r) {
      var label = norm(r[key]) || 'Tidak tercatat';
      var w = rowWeight(r);
      counts[label] = (counts[label] || 0) + w;
      total += w;
    });

    var list = Object.keys(counts).map(function (k) {
      return { label: k, value: counts[k] };
    }).sort(function (a, b) {
      return b.value - a.value || cmpId(a.label, b.label);
    });

    if (!list.length) {
      sub.textContent = '';
      clearChartHost(host, 'Tidak ada data untuk filter ini.');
      renderCategoryDonut([], 0, mode, isWira);
      return;
    }

    renderCategoryDonut(list, total, mode, isWira);

    var query = state.categorySearch.trim().toLowerCase();
    var filteredList = query
      ? list.filter(function (it) { return it.label.toLowerCase().indexOf(query) !== -1; })
      : list;

    var truncated = false;
    if (mode === 'jenis' && !query && filteredList.length > 60) {
      filteredList = filteredList.slice(0, 60);
      truncated = true;
    }

    var sektorTabBtn = document.querySelector('[data-cat-mode="sektor"]');
    var jenisTabBtn = document.querySelector('[data-cat-mode="jenis"]');
    if (sektorTabBtn) {
      sektorTabBtn.classList.toggle('has-filter', Boolean(isWira && state.filters.sektor));
      sektorTabBtn.title = (isWira && state.filters.sektor) ? 'Filter sektor aktif: ' + state.filters.sektor : '';
    }
    if (jenisTabBtn) {
      jenisTabBtn.classList.toggle('has-filter', Boolean(isWira && state.filters.search));
      jenisTabBtn.title = (isWira && state.filters.search) ? 'Filter pencarian aktif: ' + state.filters.search : '';
    }

    var hintEl = $('categoryChartHint');
    if (hintEl) {
      hintEl.hidden = !isWira;
      if (isWira) {
        if (mode === 'sektor') {
          hintEl.textContent = state.filters.search
            ? 'Filter Jenis Detail aktif: "' + state.filters.search + '" \u00b7 klik sektor untuk filter tambahan'
            : 'Klik sektor untuk filter sektor';
        } else {
          var sektorPrefix = state.filters.sektor
            ? 'Sektor "' + state.filters.sektor + '" aktif \u00b7 '
            : '';
          if (state.filters.search) {
            hintEl.textContent = sektorPrefix + 'Filter aktif: "' + state.filters.search + '" \u00b7 klik item lain untuk topik serupa \u00b7 klik item aktif untuk reset';
          } else {
            hintEl.textContent = sektorPrefix + 'Klik jenis usaha untuk filter';
          }
        }
      }
    }
    sub.textContent = fmt(list.length) + ' kategori \u00b7 ' + fmt(total) + ' ' + schema().metricUnit +
      (truncated ? ' (60 teratas)' : '');

    var frag = document.createDocumentFragment();
    var searchLower = state.filters.search ? state.filters.search.toLowerCase() : '';

    filteredList.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hbar';
      var isSelected = isWira && (
        (mode === 'sektor' && state.filters.sektor === item.label) ||
        (mode === 'jenis' && searchLower && searchLower === item.label.toLowerCase())
      );
      if (isSelected) {
        btn.classList.add('is-active');
        btn.title = 'Klik lagi untuk hapus filter';
      }

      var labelWrap = document.createElement('span');
      labelWrap.className = 'hbar-label';
      if (mode === 'sektor') {
        var dot = document.createElement('span');
        dot.className = 'hbar-dot';
        dot.style.background = sectorColor(item.label, idx);
        labelWrap.appendChild(dot);
      }
      var labelTxt = document.createElement('span');
      labelTxt.className = 'hbar-label-text';
      labelTxt.textContent = item.label;
      labelTxt.title = item.label;
      labelWrap.appendChild(labelTxt);

      var track = document.createElement('span');
      track.className = 'hbar-track';
      var fill = document.createElement('span');
      fill.className = 'hbar-fill';
      fill.style.width = (total && item.value ? Math.max(1, (item.value / total) * 100) : 0) + '%';
      if (mode === 'sektor') fill.style.background = sectorColor(item.label, idx);
      track.appendChild(fill);

      var metrics = document.createElement('span');
      metrics.className = 'hbar-metrics';
      var val = document.createElement('span');
      val.className = 'hbar-value';
      val.textContent = fmt(item.value);
      var share = document.createElement('span');
      share.className = 'hbar-share';
      share.textContent = fmtPct(item.value, total);
      metrics.appendChild(val);
      metrics.appendChild(share);

      btn.appendChild(labelWrap);
      btn.appendChild(track);
      btn.appendChild(metrics);

      btn.addEventListener('click', function () {
        if (!isWira) return;
        if (mode === 'sektor') {
          state.filters.sektor = state.filters.sektor === item.label ? '' : item.label;
        } else {
          state.filters.search = state.filters.search === item.label ? '' : item.label;
        }
        syncFilterInputs();
        applyFilter();
      });

      frag.appendChild(btn);
    });

    if (!filteredList.length) {
      clearChartHost(host, 'Tidak ada kategori yang cocok dengan "' + state.categorySearch + '".');
      return;
    }

    host.textContent = '';
    host.appendChild(frag);
  }

  function renderKecamatanChart() {
    var card = $('kecamatanChartCard');
    if (state.datasetId !== 'wirausaha') {
      card.hidden = true;
      return;
    }
    card.hidden = false;

    var host = $('kecamatanChart');
    var sub = $('kecamatanChartSub');

    var kecSig = [
      state.datasetId,
      state.filters.dedupe ? 1 : 0,
      state.filters.dedupeCrossYear ? 1 : 0,
      state.filters.sektor,
      state.filters.tahun,
      state.filters.search,
      state.kecSort
    ].join('|');

    if (state.lastKecSig === kecSig && host.querySelector('.kbar')) {
      host.querySelectorAll('.kbar').forEach(function (btn) {
        btn.classList.toggle('is-active', state.filters.kecamatan === btn.dataset.kec);
      });
      return;
    }
    state.lastKecSig = kecSig;

    // Compute counts across all kecamatan ignoring current kecamatan filter so user can switch smoothly
    var counts = {};
    var total = 0;
    var searchQ = state.filters.search ? state.filters.search.toLowerCase() : '';
    for (var i = 0; i < state.rows.length; i++) {
      var r = state.rows[i];
      if (isRowHiddenByDedupe(r)) continue;
      if (state.filters.sektor && r.sektor !== state.filters.sektor) continue;
      if (state.filters.tahun && r.tahun !== state.filters.tahun) continue;
      if (searchQ && r._search.indexOf(searchQ) === -1) continue;
      counts[r.kecamatan] = (counts[r.kecamatan] || 0) + 1;
      total++;
    }

    var items = state.sources.map(function (src) {
      return { label: src.label, value: counts[src.label] || 0 };
    });

    if (state.kecSort === 'alpha') {
      items.sort(function (a, b) { return cmpId(a.label, b.label); });
    } else {
      items.sort(function (a, b) { return b.value - a.value || cmpId(a.label, b.label); });
    }

    sub.textContent = '26 kecamatan \u00b7 ' + fmt(total) + ' catatan';

    var frag = document.createDocumentFragment();
    items.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kbar';
      btn.dataset.kec = item.label;
      if (state.filters.kecamatan === item.label) btn.classList.add('is-active');

      var rank = document.createElement('span');
      rank.className = 'kbar-rank';
      rank.textContent = String(idx + 1);

      var name = document.createElement('span');
      name.className = 'kbar-name';
      name.textContent = item.label;
      name.title = item.label;

      var track = document.createElement('span');
      track.className = 'hbar-track';
      var fill = document.createElement('span');
      fill.className = 'hbar-fill';
      fill.style.width = (total && item.value ? Math.max(1, (item.value / total) * 100) : 0) + '%';
      track.appendChild(fill);

      var metrics = document.createElement('span');
      metrics.className = 'hbar-metrics';
      var val = document.createElement('span');
      val.className = 'hbar-value';
      val.textContent = fmt(item.value);
      var share = document.createElement('span');
      share.className = 'hbar-share';
      share.textContent = fmtPct(item.value, total);
      metrics.appendChild(val);
      metrics.appendChild(share);

      btn.appendChild(rank);
      btn.appendChild(name);
      btn.appendChild(track);
      btn.appendChild(metrics);

      btn.addEventListener('click', function () {
        state.filters.kecamatan = state.filters.kecamatan === item.label ? '' : item.label;
        state.filters.kelurahan = '';
        syncFilterInputs();
        applyFilter();
      });

      frag.appendChild(btn);
    });

    host.textContent = '';
    host.appendChild(frag);
  }

  /* ---------- Trend Chart ---------- */

  function populateTrendOptions() {
    var isWira = state.datasetId === 'wirausaha';
    var key = isWira ? 'jenis_usaha' : schema().categoryKey;
    var counts = {};
    state.rows.forEach(function (r) {
      if (isRowHiddenByDedupe(r)) return;
      var k = norm(r[key]);
      if (!k) return;
      counts[k] = (counts[k] || 0) + rowWeight(r);
    });
    state.trendOptions = Object.keys(counts).map(function (k) {
      return { label: k, count: counts[k] };
    }).sort(function (a, b) {
      return b.count - a.count || cmpId(a.label, b.label);
    });
    state.trendSelection = state.trendOptions.slice(0, 5).map(function (o) { return o.label; });
    $('trendCount').textContent = String(state.trendSelection.length);
  }

  function renderTrendList() {
    var list = $('trendList');
    var q = $('trendSearch').value.trim().toLowerCase();
    var selectedSet = new Set(state.trendSelection);
    var matched = [];
    var selectedMatched = [];

    for (var i = 0; i < state.trendOptions.length; i++) {
      var opt = state.trendOptions[i];
      if (q && opt.label.toLowerCase().indexOf(q) === -1) continue;
      if (selectedSet.has(opt.label)) selectedMatched.push(opt);
      else matched.push(opt);
    }

    var totalMatched = selectedMatched.length + matched.length;
    var limit = 60;
    var visible = selectedMatched.concat(matched).slice(0, limit);

    var frag = document.createDocumentFragment();
    visible.forEach(function (opt) {
      var label = document.createElement('label');
      label.className = 'column-option';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedSet.has(opt.label);
      cb.addEventListener('change', function () {
        var pos = state.trendSelection.indexOf(opt.label);
        if (cb.checked && pos === -1) state.trendSelection.push(opt.label);
        if (!cb.checked && pos !== -1) state.trendSelection.splice(pos, 1);
        $('trendCount').textContent = String(state.trendSelection.length);
        renderTrendChart();
      });
      var txt = document.createElement('span');
      txt.textContent = opt.label;
      txt.title = opt.label;
      var cnt = document.createElement('span');
      cnt.className = 'trend-option-count';
      cnt.textContent = fmt(opt.count);
      label.appendChild(cb);
      label.appendChild(txt);
      label.appendChild(cnt);
      frag.appendChild(label);
    });

    list.textContent = '';
    if (!visible.length) {
      clearChartHost(list, 'Tidak ada kategori yang cocok.');
      return;
    }
    list.appendChild(frag);

    if (totalMatched > limit) {
      var note = document.createElement('div');
      note.className = 'trend-list-note';
      note.textContent = 'Menampilkan ' + limit + ' dari ' + fmt(totalMatched) + ' \u2014 ketik untuk cari lebih spesifik';
      list.appendChild(note);
    }
  }

  function renderTrendChart() {
    var host = $('trendChart');
    var legend = $('trendLegend');
    var sub = $('trendChartSub');
    var isWira = state.datasetId === 'wirausaha';

    $('trendModeSwitch').hidden = !isWira;
    $('trendDropdown').hidden = !(isWira && state.trendMode === 'jenis');

    var baseRows = [];
    for (var i = 0; i < state.rows.length; i++) {
      if (matchesFilters(state.rows[i], true)) baseRows.push(state.rows[i]);
    }

    var yearsSet = {};
    baseRows.forEach(function (r) { if (r.tahun) yearsSet[r.tahun] = true; });
    var years = Object.keys(yearsSet).sort(function (a, b) { return Number(a) - Number(b); });

    legend.textContent = '';
    if (years.length < 2) {
      sub.textContent = '';
      clearChartHost(host, 'Perlu minimal 2 tahun data untuk menampilkan tren.');
      return;
    }

    var groupKey;
    var chosenLabels;
    if (!isWira) {
      groupKey = schema().categoryKey;
      var tot = {};
      baseRows.forEach(function (r) {
        var k = norm(r[groupKey]);
        if (k) tot[k] = (tot[k] || 0) + rowWeight(r);
      });
      chosenLabels = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }).slice(0, 5);
    } else if (state.trendMode === 'sektor') {
      groupKey = 'sektor';
      var secTot = {};
      baseRows.forEach(function (r) { secTot[r.sektor] = (secTot[r.sektor] || 0) + 1; });
      chosenLabels = Object.keys(secTot).sort(function (a, b) { return secTot[b] - secTot[a]; });
    } else if (state.trendMode === 'kecamatan') {
      groupKey = 'kecamatan';
      var kecTot = {};
      baseRows.forEach(function (r) { kecTot[r.kecamatan] = (kecTot[r.kecamatan] || 0) + 1; });
      chosenLabels = Object.keys(kecTot).sort(function (a, b) { return kecTot[b] - kecTot[a]; }).slice(0, 5);
    } else {
      groupKey = 'jenis_usaha';
      chosenLabels = state.trendSelection.slice();
    }

    if (!chosenLabels.length) {
      sub.textContent = '';
      clearChartHost(host, 'Pilih minimal satu kategori pada tombol Pilih.');
      return;
    }

    var bySeriesYear = {};
    var seriesTotals = {};
    chosenLabels.forEach(function (lbl) {
      bySeriesYear[lbl] = {};
      seriesTotals[lbl] = 0;
    });

    baseRows.forEach(function (r) {
      if (!r.tahun) return;
      var lbl = norm(r[groupKey]);
      if (bySeriesYear[lbl] === undefined) return;
      var w = rowWeight(r);
      bySeriesYear[lbl][r.tahun] = (bySeriesYear[lbl][r.tahun] || 0) + w;
      seriesTotals[lbl] += w;
    });

    var series = chosenLabels.map(function (lbl, idx) {
      var color = groupKey === 'sektor' ? sectorColor(lbl, idx) : SERIES_PALETTE[idx % SERIES_PALETTE.length];
      return {
        label: lbl,
        color: color,
        total: seriesTotals[lbl],
        hidden: Boolean(state.hiddenSeries[lbl]),
        values: years.map(function (y) { return bySeriesYear[lbl][y] || 0; })
      };
    }).filter(function (s) { return s.total > 0; });

    if (!series.length) {
      sub.textContent = '';
      clearChartHost(host, 'Tidak ada data untuk filter ini.');
      return;
    }

    var visibleSeries = series.filter(function (s) { return !s.hidden; });
    sub.textContent = years[0] + '\u2013' + years[years.length - 1] + ' \u00b7 semua tahun (mengikuti filter lokasi & pencarian)';

    // Legend pills (click to toggle visibility)
    series.forEach(function (s) {
      var pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'legend-pill' + (s.hidden ? ' is-dim' : '');
      var dot = document.createElement('span');
      dot.className = 'legend-pill-dot';
      dot.style.background = s.color;
      var lbl = document.createElement('span');
      lbl.textContent = s.label;
      var val = document.createElement('span');
      val.className = 'legend-pill-val';
      val.textContent = fmtCompact(s.total);
      pill.appendChild(dot);
      pill.appendChild(lbl);
      pill.appendChild(val);
      pill.addEventListener('click', function () {
        state.hiddenSeries[s.label] = !state.hiddenSeries[s.label];
        renderTrendChart();
      });
      legend.appendChild(pill);
    });

    if (!visibleSeries.length) {
      clearChartHost(host, 'Semua seri disembunyikan. Klik legenda di atas untuk menampilkan.');
      return;
    }

    var narrow = isNarrow();
    var W = narrow ? 360 : 960;
    var H = narrow ? 235 : 300;
    var padL = narrow ? 42 : 50;
    var padR = 16;
    var padT = 18;
    var padB = 30;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var max = 1;
    visibleSeries.forEach(function (s) {
      s.values.forEach(function (v) { if (v > max) max = v; });
    });
    var step = niceStep(max / 4);
    var yMax = step * 4;

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Grafik tren antartahun' });

    for (var t = 0; t <= 4; t++) {
      var val = step * t;
      var y = padT + plotH - (val / yMax) * plotH;
      svg.appendChild(svgEl('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'chart-grid' }));
      var tick = svgEl('text', { x: padL - 8, y: y + 4, class: 'chart-axis', 'text-anchor': 'end' });
      tick.textContent = fmtCompact(val);
      svg.appendChild(tick);
    }

    function xFor(idx) {
      return padL + (plotW * idx) / (years.length - 1);
    }

    years.forEach(function (yLabel, idx) {
      var x = xFor(idx);
      var lbl = svgEl('text', { x: x, y: padT + plotH + 19, class: 'chart-axis', 'text-anchor': 'middle' });
      lbl.textContent = yLabel;
      svg.appendChild(lbl);
    });

    svg.appendChild(svgEl('line', { x1: padL, y1: padT + plotH, x2: W - padR, y2: padT + plotH, class: 'chart-baseline' }));

    var crosshair = svgEl('line', { x1: 0, y1: padT, x2: 0, y2: padT + plotH, class: 'trend-crosshair' });
    crosshair.style.display = 'none';
    svg.appendChild(crosshair);

    visibleSeries.forEach(function (s) {
      var pts = s.values.map(function (v, idx) {
        return { x: xFor(idx), y: padT + plotH - (v / yMax) * plotH };
      });
      var d = pts.map(function (p, idx) {
        return (idx === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      }).join(' ');
      svg.appendChild(svgEl('path', {
        d: d,
        fill: 'none',
        stroke: s.color,
        'stroke-width': narrow ? 2.2 : 2.5,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round'
      }));
      pts.forEach(function (p) {
        svg.appendChild(svgEl('circle', {
          cx: p.x,
          cy: p.y,
          r: narrow ? 3.2 : 3.6,
          fill: s.color,
          stroke: '#ffffff',
          'stroke-width': 1.4
        }));
      });
    });

    // Interactive invisible columns per year for instant hover & touch tooltip
    var colBand = plotW / (years.length - 1);
    years.forEach(function (year, idx) {
      var xCenter = xFor(idx);
      var xLeft = idx === 0 ? padL : xCenter - colBand / 2;
      var xRight = idx === years.length - 1 ? W - padR : xCenter + colBand / 2;
      var hit = svgEl('rect', {
        x: xLeft,
        y: padT,
        width: xRight - xLeft,
        height: plotH,
        class: 'chart-hit'
      });

      function onHover(ev) {
        crosshair.setAttribute('x1', xCenter);
        crosshair.setAttribute('x2', xCenter);
        crosshair.style.display = '';
        var lines = visibleSeries.map(function (s) {
          return { label: s.label, value: fmt(s.values[idx]), raw: s.values[idx], color: s.color };
        }).sort(function (a, b) { return b.raw - a.raw; });
        var pt = ev.touches ? ev.touches[0] : ev;
        showTooltip(pt.clientX, pt.clientY, 'Tahun ' + year, lines);
      }

      hit.addEventListener('pointerenter', onHover);
      hit.addEventListener('pointermove', onHover);
      hit.addEventListener('touchstart', onHover, { passive: true });
      hit.addEventListener('pointerleave', function () {
        crosshair.style.display = 'none';
        hideTooltip();
      });
      svg.appendChild(hit);
    });

    host.textContent = '';
    host.appendChild(svg);
  }

  function renderOverviewCharts() {
    renderYearChart();
    renderCategoryChart();
    renderKecamatanChart();
    renderTrendChart();
  }

  /* ---------- Tabs ---------- */

  function setTab(tabName, skipMapInit) {
    state.tab = tabName;
    var tabIds = { overview: ['tabOverview', 'panelOverview'], map: ['tabMap', 'panelMap'], table: ['tabTable', 'panelTable'], ai: ['tabAI', 'panelAI'] };
    ['overview', 'map', 'table', 'ai'].forEach(function (name) {
      var ids = tabIds[name] || [];
      var tabEl = $(ids[0]);
      var panelEl = $(ids[1]);
      if (!tabEl || !panelEl) return;
      var active = name === tabName;
      tabEl.classList.toggle('is-active', active);
      tabEl.setAttribute('aria-selected', String(active));
      panelEl.hidden = !active;
    });

    if (state.dirtyTabs[tabName] && state.rows.length) {
      renderTabContent(tabName);
    }

    if (tabName === 'map' && !skipMapInit && schema().hasMap) {
      ensureMapLoaded();
      if (state.map && state.mapState === 'ready') {
        setTimeout(function () { state.map.resize(); }, 50);
      }
    }
    writeUrlState();
  }

  /* ---------- Map & Wilayah Tab ---------- */

  function renderWilayahList() {
    if (state.datasetId !== 'wirausaha') return;
    var host = $('wilayahList');
    var sub = $('wilayahSub');
    var title = $('wilayahListTitle');
    var q = $('wilayahSearch').value.trim().toLowerCase();
    var selectedKec = state.filters.kecamatan;

    host.textContent = '';
    var frag = document.createDocumentFragment();

    if (selectedKec) {
      title.textContent = 'Kelurahan di ' + selectedKec;
      var backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'wilayah-row';
      backBtn.innerHTML = '<span>&larr; <strong>Semua Kecamatan</strong></span><span class="wilayah-row-meta">Kembali</span>';
      backBtn.addEventListener('click', function () {
        state.filters.kecamatan = '';
        state.filters.kelurahan = '';
        syncFilterInputs();
        applyFilter();
      });
      frag.appendChild(backBtn);

      var counts = {};
      state.filtered.forEach(function (r) {
        var k = r.kelurahan || '(Tanpa data kelurahan)';
        counts[k] = (counts[k] || 0) + 1;
      });
      var items = Object.keys(counts).sort(function (a, b) {
        return counts[b] - counts[a] || cmpId(a, b);
      }).filter(function (k) {
        return !q || k.toLowerCase().indexOf(q) !== -1;
      });

      sub.textContent = items.length + ' kelurahan \u00b7 ' + fmt(state.filtered.length) + ' catatan';
      items.forEach(function (name) {
        var isPlaceholder = name === '(Tanpa data kelurahan)';
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'wilayah-row' + (state.filters.kelurahan === name ? ' is-active' : '');
        row.disabled = isPlaceholder;

        var left = document.createElement('span');
        left.className = 'wilayah-row-name';
        left.textContent = name;
        var right = document.createElement('span');
        right.className = 'wilayah-row-count';
        right.textContent = fmt(counts[name]);
        row.appendChild(left);
        row.appendChild(right);

        if (!isPlaceholder) {
          row.addEventListener('click', function () {
            state.filters.kelurahan = state.filters.kelurahan === name ? '' : name;
            syncFilterInputs();
            applyFilter();
          });
        }
        frag.appendChild(row);
      });
    } else {
      title.textContent = 'Daftar Kecamatan';
      var kecCounts = {};
      state.filtered.forEach(function (r) {
        kecCounts[r.kecamatan] = (kecCounts[r.kecamatan] || 0) + 1;
      });
      var kecItems = state.sources.map(function (s) {
        return { label: s.label, count: kecCounts[s.label] || 0, hasKel: s.hasKelurahan };
      }).sort(function (a, b) {
        return b.count - a.count || cmpId(a.label, b.label);
      }).filter(function (it) {
        return !q || it.label.toLowerCase().indexOf(q) !== -1;
      });

      sub.textContent = '26 kecamatan \u00b7 klik untuk melihat detail & memfilter';
      kecItems.forEach(function (it) {
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'wilayah-row';

        var left = document.createElement('div');
        var name = document.createElement('div');
        name.className = 'wilayah-row-name';
        name.textContent = it.label;
        left.appendChild(name);
        if (!it.hasKel) {
          var note = document.createElement('div');
          note.className = 'wilayah-row-meta';
          note.textContent = 'Tanpa data kelurahan di sumber';
          left.appendChild(note);
        }

        var right = document.createElement('span');
        right.className = 'wilayah-row-count';
        right.textContent = fmt(it.count);

        row.appendChild(left);
        row.appendChild(right);
        row.addEventListener('click', function () {
          state.filters.kecamatan = it.label;
          state.filters.kelurahan = '';
          syncFilterInputs();
          applyFilter();
        });
        frag.appendChild(row);
      });
    }

    host.appendChild(frag);
  }

  function setMapStatus(msg, isError) {
    var el = $('mapStatus');
    el.hidden = !msg;
    el.textContent = msg || '';
    el.classList.toggle('error', Boolean(isError));
  }

  function mapPoints() {
    var counts = {};
    state.rows.forEach(function (r) {
      if (isRowHiddenByDedupe(r)) return;
      if (state.filters.sektor && r.sektor !== state.filters.sektor) return;
      if (state.filters.tahun && r.tahun !== state.filters.tahun) return;
      if (state.filters.search && r._search.indexOf(state.filters.search.toLowerCase()) === -1) return;
      counts[r.kecamatan] = (counts[r.kecamatan] || 0) + 1;
    });

    return state.sources.map(function (s) {
      return {
        label: s.label,
        coords: s.coords,
        count: counts[s.label] || 0,
        dim: Boolean(state.filters.kecamatan && state.filters.kecamatan !== s.label)
      };
    }).filter(function (p) { return p.count > 0; });
  }

  function radiusStops(max) {
    var anchors = [0.02, 0.25, 0.6, 1];
    var radii = [6, 11, 18, 28];
    var stops = [];
    anchors.forEach(function (a, i) {
      var val = Math.round(max * a);
      if (stops.length && val <= stops[stops.length - 2]) val = stops[stops.length - 2] + 1;
      stops.push(val, radii[i]);
    });
    return stops;
  }

  function renderMapLegend(max, stops) {
    var host = $('mapLegend');
    host.textContent = '';
    if (!max) {
      host.textContent = 'Tidak ada data pada filter ini.';
      return;
    }
    var title = document.createElement('span');
    title.className = 'legend-title';
    title.textContent = 'Catatan';
    host.appendChild(title);

    [Math.round(max * 0.25), Math.round(max * 0.6), max].filter(function (v, i, arr) {
      return v > 0 && arr.indexOf(v) === i;
    }).forEach(function (v) {
      var row = document.createElement('span');
      row.className = 'legend-row';
      var dot = document.createElement('span');
      dot.className = 'legend-dot';
      var r = stops[1];
      for (var i = 2; i < stops.length; i += 2) {
        if (v <= stops[i]) {
          r = stops[i - 1] + (stops[i + 1] - stops[i - 1]) * ((v - stops[i - 2]) / (stops[i] - stops[i - 2]));
          break;
        }
        r = stops[i + 1];
      }
      dot.style.width = (r * 2) + 'px';
      dot.style.height = (r * 2) + 'px';
      var lbl = document.createElement('span');
      lbl.textContent = fmt(v);
      row.appendChild(dot);
      row.appendChild(lbl);
      host.appendChild(row);
    });
  }

  function updateMapIfReady() {
    if (state.mapState !== 'ready' || !state.map || !schema().hasMap) return;
    var points = mapPoints();
    var geojson = {
      type: 'FeatureCollection',
      features: points.map(function (p) {
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: p.coords },
          properties: { label: p.label, count: p.count, dim: p.dim }
        };
      })
    };
    var src = state.map.getSource('kecamatan');
    if (src) src.setData(geojson);
    var max = points.reduce(function (m, p) { return Math.max(m, p.count); }, 1);
    var stops = radiusStops(max);
    if (state.map.getLayer('kecamatan-circles')) {
      state.map.setPaintProperty('kecamatan-circles', 'circle-radius',
        ['interpolate', ['linear'], ['get', 'count']].concat(stops));
    }
    renderMapLegend(points.length ? max : 0, stops);
  }

  function loadMapLibre() {
    return new Promise(function (resolve, reject) {
      if (window.maplibregl) { resolve(); return; }
      if (!document.getElementById('maplibre-css')) {
        var link = document.createElement('link');
        link.id = 'maplibre-css';
        link.rel = 'stylesheet';
        link.href = MAPLIBRE_CSS;
        document.head.appendChild(link);
      }
      var timer = setTimeout(function () { reject(new Error('waktu tunggu habis')); }, 20000);
      var script = document.createElement('script');
      script.id = 'maplibre-js';
      script.src = MAPLIBRE_JS;
      script.async = true;
      script.onload = function () {
        clearTimeout(timer);
        if (window.maplibregl) resolve();
        else reject(new Error('pustaka tidak tersedia'));
      };
      script.onerror = function () {
        clearTimeout(timer);
        reject(new Error('memerlukan koneksi internet'));
      };
      document.head.appendChild(script);
    });
  }

  function ensureMapLoaded() {
    if (state.mapState === 'loading' || state.mapState === 'ready') return;
    state.mapState = 'loading';
    $('reloadMapBtn').hidden = true;
    setMapStatus('Memuat peta interaktif\u2026', false);

    loadMapLibre().then(function () {
      var map = new window.maplibregl.Map({
        container: 'map',
        style: MAP_STYLE,
        center: BANDUNG_CENTER,
        zoom: 11.4,
        attributionControl: { compact: true }
      });
      state.map = map;
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');

      map.on('error', function (e) {
        if (state.mapState === 'loading') {
          setMapStatus('Peta gagal dimuat (' + (e && e.error ? e.error.message : 'offline') + '). Daftar wilayah di samping tetap tersedia.', true);
          $('reloadMapBtn').hidden = false;
        }
      });

      map.on('load', function () {
        map.addSource('kecamatan', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({
          id: 'kecamatan-circles',
          type: 'circle',
          source: 'kecamatan',
          paint: {
            'circle-radius': 10,
            'circle-color': ['case', ['==', ['get', 'dim'], true], '#94a3b8', '#0f766e'],
            'circle-opacity': ['case', ['==', ['get', 'dim'], true], 0.45, 0.78],
            'circle-stroke-color': '#ffffff',
            'circle-stroke-width': 1.5
          }
        });
        map.addLayer({
          id: 'kecamatan-labels',
          type: 'symbol',
          source: 'kecamatan',
          layout: {
            'text-field': ['get', 'label'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
            'text-anchor': 'top',
            'text-offset': [0, 1.2],
            'text-optional': true
          },
          paint: {
            'text-color': ['case', ['==', ['get', 'dim'], true], '#94a3b8', '#0f172a'],
            'text-halo-color': '#ffffff',
            'text-halo-width': 1.3
          }
        });

        map.on('click', 'kecamatan-circles', function (e) {
          var f = e.features[0];
          var label = f.properties.label;
          var count = f.properties.count;

          var box = document.createElement('div');
          box.className = 'map-popup';
          var strong = document.createElement('strong');
          strong.textContent = label;
          var p = document.createElement('p');
          p.textContent = fmt(count) + ' catatan sesuai filter aktif';
          var actions = document.createElement('div');
          actions.className = 'popup-actions';

          var filterBtn = document.createElement('button');
          filterBtn.type = 'button';
          filterBtn.className = 'popup-button';
          filterBtn.textContent = state.filters.kecamatan === label ? 'Hapus filter' : 'Filter kecamatan';
          filterBtn.addEventListener('click', function () {
            state.filters.kecamatan = state.filters.kecamatan === label ? '' : label;
            state.filters.kelurahan = '';
            syncFilterInputs();
            applyFilter();
          });

          var tableBtn = document.createElement('button');
          tableBtn.type = 'button';
          tableBtn.className = 'popup-button';
          tableBtn.textContent = 'Buka tabel';
          tableBtn.addEventListener('click', function () {
            state.filters.kecamatan = label;
            state.filters.kelurahan = '';
            syncFilterInputs();
            applyFilter();
            setTab('table');
          });

          actions.appendChild(filterBtn);
          actions.appendChild(tableBtn);
          box.appendChild(strong);
          box.appendChild(p);
          box.appendChild(actions);

          new window.maplibregl.Popup({ offset: 14, maxWidth: '260px' })
            .setLngLat(f.geometry.coordinates)
            .setDOMContent(box)
            .addTo(map);
        });

        map.on('mouseenter', 'kecamatan-circles', function () { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'kecamatan-circles', function () { map.getCanvas().style.cursor = ''; });

        state.mapState = 'ready';
        setMapStatus(null);
        updateMapIfReady();
        var bounds = new window.maplibregl.LngLatBounds();
        state.sources.forEach(function (s) { bounds.extend(s.coords); });
        map.fitBounds(bounds, { padding: 48, maxZoom: 12.4, duration: 0 });
      });
    }).catch(function (err) {
      state.mapState = 'error';
      setMapStatus('Peta tidak dapat dimuat (' + err.message + '). Gunakan daftar wilayah di samping.', true);
      $('reloadMapBtn').hidden = false;
    });
  }

  /* ---------- Table & Mobile Cards ---------- */

  function colKey() {
    return state.datasetId;
  }

  function defaultCols() {
    return schema().columns.filter(function (c) { return c.defaultVisible; }).map(function (c) { return c.key; });
  }

  function initColumns() {
    var saved = state.columnPrefs[colKey()];
    state.visibleCols = saved ? saved.slice() : defaultCols();
    renderColumnList();
    updateColumnCount();
    renderMobileSortOptions();
  }

  function updateColumnCount() {
    $('columnCount').textContent = state.visibleCols.length + '/' + schema().columns.length;
  }

  function renderColumnList() {
    var list = $('columnList');
    list.textContent = '';
    schema().columns.forEach(function (col) {
      var label = document.createElement('label');
      label.className = 'column-option';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.visibleCols.indexOf(col.key) !== -1;
      cb.addEventListener('change', function () {
        var pos = state.visibleCols.indexOf(col.key);
        if (cb.checked && pos === -1) state.visibleCols.push(col.key);
        if (!cb.checked && pos !== -1) state.visibleCols.splice(pos, 1);
        state.columnPrefs[colKey()] = state.visibleCols.slice();
        updateColumnCount();
        renderTableStructure();
        renderTableBody();
      });
      var txt = document.createElement('span');
      txt.textContent = col.label;
      label.appendChild(cb);
      label.appendChild(txt);
      list.appendChild(label);
    });
  }

  function renderMobileSortOptions() {
    var select = $('mobileSortSelect');
    select.textContent = '';
    var none = document.createElement('option');
    none.value = '';
    none.textContent = 'Urutan asli';
    select.appendChild(none);
    schema().columns.forEach(function (col) {
      var opt = document.createElement('option');
      opt.value = col.key;
      opt.textContent = col.label;
      select.appendChild(opt);
    });
    select.value = state.sortKey || '';
    $('mobileSortDir').textContent = state.sortDir === 1 ? '\u2191 Naik' : '\u2193 Turun';
  }

  function matchesNumberExpr(rawVal, expr) {
    var s = norm(expr);
    if (!s) return true;
    var n = Number(rawVal);
    if (!isFinite(n)) return false;

    var range = s.match(/^(\d+(?:\.\d+)?)\s*(?:-|\.\.)\s*(\d+(?:\.\d+)?)$/);
    if (range) return n >= Number(range[1]) && n <= Number(range[2]);

    var cmp = s.match(/^(>=|<=|>|<|=)\s*(\d+(?:\.\d+)?)$/);
    if (cmp) {
      var target = Number(cmp[2]);
      if (cmp[1] === '>=') return n >= target;
      if (cmp[1] === '<=') return n <= target;
      if (cmp[1] === '>') return n > target;
      if (cmp[1] === '<') return n < target;
      return n === target;
    }

    if (/^\d+(?:\.\d+)?$/.test(s)) return n === Number(s);
    if (/^(>=|<=|>|<|=|\d+\s*(?:-|\.\.))$/.test(s)) return true;
    return String(rawVal).indexOf(s) !== -1;
  }

  function activeColFilterCount() {
    return Object.keys(state.colFilters).filter(function (k) {
      return state.colFilters[k] !== '' && state.colFilters[k] != null;
    }).length;
  }

  function updateColFilterIndicators() {
    var count = activeColFilterCount();
    $('clearColFiltersBtn').hidden = count === 0;
    var badge = $('colFilterBadge');
    badge.hidden = count === 0;
    badge.textContent = String(count);

    document.querySelectorAll('[data-col-filter]').forEach(function (el) {
      var k = el.getAttribute('data-col-filter');
      var val = state.colFilters[k] || '';
      if (el.value !== val) el.value = val;
      el.classList.toggle('is-active', Boolean(val));
    });
  }

  function applyColumnFilters() {
    var activeKeys = Object.keys(state.colFilters).filter(function (k) {
      return state.colFilters[k] !== '' && state.colFilters[k] != null;
    });

    if (!activeKeys.length) {
      state.tableFiltered = state.filtered.slice();
    } else {
      var colMap = {};
      schema().columns.forEach(function (c) { colMap[c.key] = c; });

      state.tableFiltered = state.filtered.filter(function (row) {
        for (var i = 0; i < activeKeys.length; i++) {
          var key = activeKeys[i];
          var expr = state.colFilters[key];
          var def = colMap[key];
          var raw = row[key];
          if (def && def.filterType === 'select') {
            if (expr === '__empty__') {
              if (norm(raw) !== '') return false;
            } else if (norm(raw) !== expr) {
              return false;
            }
          } else if (def && def.filterType === 'number') {
            if (!matchesNumberExpr(raw, expr)) return false;
          } else {
            if (String(raw || '').toLowerCase().indexOf(String(expr).toLowerCase()) === -1) return false;
          }
        }
        return true;
      });
    }

    if (state.sortKey) sortFiltered();
    state.page = 1;
    $('tabTableCount').textContent = fmtCompact(state.tableFiltered.length);
    updateColFilterIndicators();
    renderTableBody();
  }

  function sortFiltered() {
    var key = state.sortKey;
    var dir = state.sortDir;
    var colDef = schema().columns.filter(function (c) { return c.key === key; })[0];
    var isNum = colDef && colDef.numeric;

    state.tableFiltered.sort(function (a, b) {
      var va = a[key];
      var vb = b[key];
      if (!va && !vb) return 0;
      if (!va) return 1;
      if (!vb) return -1;
      if (isNum) return (Number(va) - Number(vb)) * dir;
      return cmpIdNum(String(va), String(vb)) * dir;
    });
  }

  function distinctColumnInfo(key) {
    var seen = {};
    var values = [];
    var hasEmpty = false;
    var counts = {};
    for (var i = 0; i < state.filtered.length; i++) {
      var v = norm(state.filtered[i][key]);
      if (!v) {
        hasEmpty = true;
        continue;
      }
      counts[v] = (counts[v] || 0) + 1;
      if (!seen[v]) {
        seen[v] = true;
        values.push(v);
      }
    }
    values.sort(function (a, b) {
      return cmpIdNum(a, b);
    });
    return { values: values, hasEmpty: hasEmpty, counts: counts };
  }

  function buildColumnFilterControl(col, distinctCache) {
    var currentVal = state.colFilters[col.key] || '';

    if (col.filterType === 'select') {
      var info = distinctCache[col.key] || distinctColumnInfo(col.key);
      var select = document.createElement('select');
      select.className = 'col-filter-select' + (currentVal ? ' is-active' : '');
      select.setAttribute('data-col-filter', col.key);
      select.setAttribute('aria-label', 'Filter ' + col.label);

      var allOpt = document.createElement('option');
      allOpt.value = '';
      allOpt.textContent = 'Semua (' + info.values.length + ')';
      select.appendChild(allOpt);

      if (info.hasEmpty) {
        var emptyOpt = document.createElement('option');
        emptyOpt.value = '__empty__';
        emptyOpt.textContent = '(Kosong)';
        select.appendChild(emptyOpt);
      }

      info.values.forEach(function (val) {
        var opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        select.appendChild(opt);
      });

      if (currentVal && info.values.indexOf(currentVal) === -1 && currentVal !== '__empty__') {
        state.colFilters[col.key] = '';
      }
      select.value = state.colFilters[col.key] || '';

      select.addEventListener('change', function () {
        state.colFilters[col.key] = select.value;
        applyColumnFilters();
      });
      return select;
    }

    var input = document.createElement('input');
    input.type = 'search';
    input.className = 'col-filter-input' + (currentVal ? ' is-active' : '');
    input.setAttribute('data-col-filter', col.key);
    input.setAttribute('aria-label', 'Filter ' + col.label);
    input.autocomplete = 'off';
    input.placeholder = col.filterType === 'number' ? 'cth: >=50, 20-50' : 'Cari ' + col.label.toLowerCase() + '\u2026';
    input.value = currentVal;

    if (col.datalist) {
      var dlId = 'dl-' + col.key;
      var dl = document.getElementById(dlId);
      if (!dl) {
        dl = document.createElement('datalist');
        dl.id = dlId;
        document.body.appendChild(dl);
      }
      if (!dl.dataset.builtFor || dl.dataset.builtFor !== state.datasetId + ':' + state.filtered.length) {
        dl.textContent = '';
        var dInfo = distinctCache[col.key] || distinctColumnInfo(col.key);
        Object.keys(dInfo.counts).sort(function (a, b) {
          return dInfo.counts[b] - dInfo.counts[a];
        }).slice(0, 80).forEach(function (v) {
          var o = document.createElement('option');
          o.value = v;
          dl.appendChild(o);
        });
        dl.dataset.builtFor = state.datasetId + ':' + state.filtered.length;
      }
      input.setAttribute('list', dlId);
    }

    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.colFilters[col.key] = input.value.trim();
        applyColumnFilters();
      }, 120);
    });

    return input;
  }

  function renderTableStructure() {
    var cols = schema().columns.filter(function (c) { return state.visibleCols.indexOf(c.key) !== -1; });
    var thead = $('dataTable').querySelector('thead');
    var mobileHost = $('mobileColFilters');
    thead.textContent = '';
    mobileHost.textContent = '';

    if (!cols.length) return;

    var distinctCache = {};
    cols.forEach(function (col) {
      if (col.filterType === 'select' || col.datalist) {
        distinctCache[col.key] = distinctColumnInfo(col.key);
      }
    });

    // Sortable header row
    var hr = document.createElement('tr');
    cols.forEach(function (col) {
      var th = document.createElement('th');
      th.scope = 'col';
      if (col.numeric) th.classList.add('num');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sort';
      btn.textContent = col.label;
      if (state.sortKey === col.key) {
        th.classList.add('sorted');
        var arr = document.createElement('span');
        arr.className = 'arrow';
        arr.textContent = state.sortDir === 1 ? '\u25b2' : '\u25bc';
        btn.appendChild(arr);
      }
      btn.addEventListener('click', function () {
        if (state.sortKey === col.key) state.sortDir = -state.sortDir;
        else {
          state.sortKey = col.key;
          state.sortDir = 1;
        }
        sortFiltered();
        state.page = 1;
        renderMobileSortOptions();
        renderTableStructure();
        renderTableBody();
      });
      th.appendChild(btn);
      hr.appendChild(th);
    });
    thead.appendChild(hr);

    // Per-column filter row inside <thead>
    var fr = document.createElement('tr');
    fr.className = 'col-filter-row';
    cols.forEach(function (col) {
      var th = document.createElement('th');
      th.appendChild(buildColumnFilterControl(col, distinctCache));
      fr.appendChild(th);
    });
    thead.appendChild(fr);

    // Mobile per-column filters panel (mirrors active visible columns)
    cols.forEach(function (col) {
      var wrap = document.createElement('div');
      wrap.className = 'mobile-col-filter-item';
      var lbl = document.createElement('label');
      lbl.textContent = col.label;
      wrap.appendChild(lbl);
      wrap.appendChild(buildColumnFilterControl(col, distinctCache));
      mobileHost.appendChild(wrap);
    });
  }

  function renderTableBody() {
    var cols = schema().columns.filter(function (c) { return state.visibleCols.indexOf(c.key) !== -1; });
    var total = state.tableFiltered.length;
    var pages = Math.max(1, Math.ceil(total / state.perPage));
    state.page = Math.min(Math.max(1, state.page), pages);
    var start = (state.page - 1) * state.perPage;
    var slice = state.tableFiltered.slice(start, start + state.perPage);

    var activeColCount = activeColFilterCount();
    $('tableMeta').textContent = fmt(total) + (total !== state.filtered.length ? ' dari ' + fmt(state.filtered.length) : '') +
      ' baris cocok \u00b7 ' + cols.length + ' kolom aktif' +
      (activeColCount ? ' \u00b7 ' + activeColCount + ' filter kolom' : '');

    var tbody = $('dataTable').querySelector('tbody');
    tbody.textContent = '';

    if (!cols.length) {
      var trEmpty = document.createElement('tr');
      var tdEmpty = document.createElement('td');
      tdEmpty.className = 'empty';
      tdEmpty.textContent = 'Pilih minimal satu kolom pada menu Kolom.';
      trEmpty.appendChild(tdEmpty);
      tbody.appendChild(trEmpty);
    } else if (!slice.length) {
      var emptyTr = document.createElement('tr');
      var emptyTd = document.createElement('td');
      emptyTd.colSpan = cols.length;
      emptyTd.className = 'empty';
      emptyTd.textContent = 'Tidak ada data yang cocok dengan filter.';
      emptyTr.appendChild(emptyTd);
      tbody.appendChild(emptyTr);
    } else {
      var frag = document.createDocumentFragment();
      slice.forEach(function (row) {
        var tr = document.createElement('tr');
        cols.forEach(function (col) {
          var td = document.createElement('td');
          if (col.numeric) td.classList.add('num');
          var val = row[col.key];
          if (col.key === 'sektor') {
            var badge = document.createElement('span');
            badge.className = 'sector-badge';
            var dot = document.createElement('span');
            dot.className = 'hbar-dot';
            dot.style.background = sectorColor(val);
            badge.appendChild(dot);
            badge.appendChild(document.createTextNode(val));
            td.appendChild(badge);
          } else {
            var display = col.key === 'jumlah' ? fmt(val) : (val || '\u2014');
            td.textContent = display;
            if (col.key === 'nama_pengusaha' && (row.isDup || row.isCrossYearDup)) {
              var dup = document.createElement('span');
              dup.className = 'dup-badge';
              dup.textContent = row.isDup ? 'Duplikat' : 'Duplikat thn';
              td.appendChild(dup);
            }
            if (String(display).length > 32) td.title = display;
          }
          tr.appendChild(td);
        });
        frag.appendChild(tr);
      });
      tbody.appendChild(frag);
    }

    // Mobile card list
    var mList = $('mobileCardList');
    mList.textContent = '';
    if (!slice.length) {
      clearChartHost(mList, 'Tidak ada data yang cocok dengan filter.');
    } else {
      var mFrag = document.createDocumentFragment();
      slice.forEach(function (row) {
        var card = document.createElement('article');
        card.className = 'data-item-card';
        var top = document.createElement('div');
        top.className = 'data-item-top';

        var title = document.createElement('div');
        title.className = 'data-item-title';
        if (state.datasetId === 'wirausaha') {
          title.textContent = row.nama_pengusaha || '(Tanpa nama)';
        } else if (state.datasetId === 'pelatihan_dasar') {
          title.textContent = row.pelatihan;
        } else {
          title.textContent = row.jenis;
        }
        if (row.isDup || row.isCrossYearDup) {
          var dupTag = document.createElement('span');
          dupTag.className = 'dup-badge';
          dupTag.textContent = row.isDup ? 'Duplikat' : 'Duplikat thn';
          title.appendChild(dupTag);
        }

        var yearBadge = document.createElement('span');
        yearBadge.className = 'data-item-year';
        yearBadge.textContent = row.tahun || '\u2014';

        top.appendChild(title);
        top.appendChild(yearBadge);

        var sub = document.createElement('div');
        sub.className = 'data-item-sub';
        if (state.datasetId === 'wirausaha') {
          sub.textContent = row.jenis_usaha || '\u2014';
        } else if (state.datasetId === 'pelatihan_dasar') {
          sub.textContent = fmt(row.jumlah) + ' ' + (row.satuan || 'Orang');
        } else {
          sub.textContent = fmt(row.jumlah) + ' Peserta \u00b7 ' + (row.lembaga || '');
        }

        var foot = document.createElement('div');
        foot.className = 'data-item-foot';
        if (state.datasetId === 'wirausaha') {
          var loc = document.createElement('span');
          loc.textContent = row.kelurahan ? row.kecamatan + ' \u00b7 ' + row.kelurahan : row.kecamatan;
          var sec = document.createElement('span');
          sec.className = 'sector-badge';
          var dot = document.createElement('span');
          dot.className = 'hbar-dot';
          dot.style.background = sectorColor(row.sektor);
          sec.appendChild(dot);
          sec.appendChild(document.createTextNode(row.sektor));
          foot.appendChild(loc);
          foot.appendChild(sec);
        } else if (state.datasetId === 'pelatihan_masyarakat') {
          foot.textContent = row.lokasi || row.bidang;
        } else {
          foot.textContent = 'Pelatihan Dasar WUB';
        }

        card.appendChild(top);
        card.appendChild(sub);
        card.appendChild(foot);
        mFrag.appendChild(card);
      });
      mList.appendChild(mFrag);
    }

    // Pager
    var pager = $('pager');
    pager.hidden = total === 0;
    var from = total === 0 ? 0 : start + 1;
    var to = Math.min(start + state.perPage, total);
    $('pageInfo').textContent = 'Menampilkan ' + fmt(from) + '\u2013' + fmt(to) + ' dari ' + fmt(total) +
      ' \u00b7 Hal ' + state.page + ' / ' + pages;
    $('firstPage').disabled = state.page <= 1;
    $('prevPage').disabled = state.page <= 1;
    $('nextPage').disabled = state.page >= pages;
    $('lastPage').disabled = state.page >= pages;
  }

  function exportFilteredCsv() {
    var cols = schema().columns.filter(function (c) { return state.visibleCols.indexOf(c.key) !== -1; });
    if (!cols.length || !state.tableFiltered.length) return;

    function esc(v) {
      var s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }

    var lines = [cols.map(function (c) { return esc(c.label); }).join(',')];
    state.tableFiltered.forEach(function (row) {
      lines.push(cols.map(function (c) { return esc(row[c.key]); }).join(','));
    });

    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = state.datasetId + '_bandung_filtered.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* ---------- Sources & Quality Modal ---------- */

  function openSourcesModal() {
    var body = $('sourcesBody');
    body.textContent = '';

    var meta = cache.wirausaha ? cache.wirausaha.meta : state.meta;
    if (meta) {
      var qBox = document.createElement('div');
      qBox.className = 'quality-box';
      qBox.innerHTML =
        '<h3>Ringkasan Kualitas &amp; Efisiensi Data</h3>' +
        '<ul>' +
        '<li class="quality-highlight"><strong>Kolom &amp; filter Sektor adalah klasifikasi otomatis (tidak 100% akurat):</strong> berkas CSV asli hanya memuat teks bebas <code>jenis_usaha</code> (tanpa kolom <code>sektor</code>). Sistem mengelompokkannya via pencocokan kata kunci ke 7 sektor (atau <em>Lainnya</em>), sehingga hasilnya <strong>tidak 100% akurat</strong> karena bisa terdapat <em>typo</em> pada penulisan <code>jenis_usaha</code>, kolom <code>jenis_usaha</code> yang malah diisi nama bisnis/merek, dan variasi penulisan lainnya.</li>' +
        '<li><strong>' + fmt(meta.totalRaw) + ' baris mentah</strong> dari 26 berkas CSV kecamatan digabung menjadi satu berkas terkompilasi agar pemuatan jauh lebih cepat dan kolom kode administratif yang berulang diringkas.</li>' +
        '<li><strong>' + fmt(meta.exactDuplicates) + ' baris duplikat identik</strong> (kecamatan, kelurahan, nama pengusaha, jenis usaha, dan tahun yang sama) terdeteksi dan disembunyikan secara default.</li>' +
        '<li><strong>' + fmt(meta.crossYearDuplicates || 0) + ' baris berulang lintas tahun</strong> (kecamatan, kelurahan, nama pengusaha, dan jenis usaha yang sama pada tahun berbeda) dapat disembunyikan melalui filter <em>Unik lintas tahun</em> dengan mempertahankan tahun paling awal.</li>' +
        '<li><strong>1 berkas salinan identik</strong> (<code>sub/csv/wirausaha_baru_di_kecamatan_antapani_kota_bandung_2.csv</code>) tidak lagi ditampilkan ganda pada pemilih dataset.</li>' +
        '<li><strong>10 variasi ejaan kelurahan</strong> (mis. <em>DUNGUSCARIANG</em> &rarr; <em>Dungus Cariang</em>) serta penulisan jenis usaha diseragamkan ke 7 sektor usaha.</li>' +
        '<li><strong>3 kecamatan tanpa kolom kelurahan</strong> pada berkas sumber asli: ' + meta.missingKelurahanKecamatan.join(', ') + '.</li>' +
        '<li><strong>Sumber data resmi:</strong> berasal dari <a href="https://opendata.bandung.go.id/dataset?perPage=15&amp;q=wirausaha" target="_blank" rel="noopener noreferrer">Portal Open Data Kota Bandung</a>.</li>' +
        '<li><strong>Disclaimer akurasi:</strong> Data mungkin tidak akurat karena <em>human error</em> saat proses input data pada sumber asli.</li>' +
        '</ul>';
      body.appendChild(qBox);
    }

    if (cache.pelatihan) {
      var subSec = document.createElement('div');
      subSec.className = 'sources-section';
      subSec.innerHTML = '<h3>Dataset Pelatihan (Sub)</h3>';
      var subGrid = document.createElement('div');
      subGrid.className = 'source-grid';
      ['pelatihan_dasar', 'pelatihan_masyarakat'].forEach(function (k) {
        var info = cache.pelatihan[k];
        var item = document.createElement('div');
        item.className = 'source-item';
        item.innerHTML = '<div><strong>' + info.label + '</strong><span>' + info.rows.length + ' baris</span></div>' +
          '<div class="source-links"><a href="docs/data/' + info.csv + '" download>CSV</a><a href="docs/data/' + info.metadata + '" target="_blank" rel="noopener">PDF</a></div>';
        subGrid.appendChild(item);
      });
      subSec.appendChild(subGrid);
      body.appendChild(subSec);
    }

    var sources = cache.wirausaha ? cache.wirausaha.sources : state.sources;
    if (sources && sources.length) {
      var kecSec = document.createElement('div');
      kecSec.className = 'sources-section';
      kecSec.innerHTML = '<h3>26 Berkas Kecamatan (Asli)</h3>';
      var grid = document.createElement('div');
      grid.className = 'source-grid';
      sources.forEach(function (s) {
        var item = document.createElement('div');
        item.className = 'source-item';
        var dupNote = s.dupCount ? ' \u00b7 ' + s.dupCount + ' dup' : '';
        item.innerHTML = '<div><strong>' + s.label + '</strong><span>' + fmt(s.rawCount) + ' baris' + dupNote + '</span></div>' +
          '<div class="source-links"><a href="docs/data/' + s.csv + '" download>CSV</a><a href="docs/data/' + s.metadata + '" target="_blank" rel="noopener">PDF</a></div>';
        grid.appendChild(item);
      });
      kecSec.appendChild(grid);
      body.appendChild(kecSec);
    }

    var modal = $('sourcesModal');
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
  }

  /* ---------- Event Wiring ---------- */

  function positionDropdownPanel(panel, wrap) {
    panel.style.left = '';
    panel.style.right = '';
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var wrapRect = wrap.getBoundingClientRect();
    var rect = panel.getBoundingClientRect();
    var pad = 8;

    if (rect.left < pad || rect.right > vw - pad) {
      var targetLeft = Math.min(rect.left, vw - pad - rect.width);
      targetLeft = Math.max(pad, targetLeft);
      panel.style.left = (targetLeft - wrapRect.left) + 'px';
      panel.style.right = 'auto';
    }
  }

  function bindDropdown(btnId, panelId, wrapId, onOpen) {
    var btn = $(btnId);
    var panel = $(panelId);
    var wrap = $(wrapId);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        if (onOpen) onOpen();
        positionDropdownPanel(panel, wrap);
      }
    });
    window.addEventListener('resize', function () {
      if (!panel.hidden) positionDropdownPanel(panel, wrap);
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !wrap.contains(e.target)) {
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) {
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function bindEvents() {
    document.querySelectorAll('.switch-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.dataset.dataset !== state.datasetId) {
          loadDataset(btn.dataset.dataset, false);
        }
      });
    });

    document.querySelectorAll('.view-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setTab(tab.dataset.tab, false);
      });
    });

    var searchTimer = null;
    $('search').addEventListener('input', function () {
      $('clearSearchBtn').hidden = !$('search').value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.filters.search = $('search').value.trim();
        applyFilter();
      }, 140);
    });

    $('clearSearchBtn').addEventListener('click', function () {
      $('search').value = '';
      $('clearSearchBtn').hidden = true;
      state.filters.search = '';
      applyFilter();
    });

    $('mobileFilterToggle').addEventListener('click', function () {
      var controls = $('filterControls');
      var open = !controls.classList.contains('is-open');
      controls.classList.toggle('is-open', open);
      $('mobileFilterToggle').setAttribute('aria-expanded', String(open));
    });

    $('kecamatanFilter').addEventListener('change', function () {
      state.filters.kecamatan = $('kecamatanFilter').value;
      state.filters.kelurahan = '';
      populateKelurahanSelect();
      applyFilter();
    });

    $('kelurahanFilter').addEventListener('change', function () {
      state.filters.kelurahan = $('kelurahanFilter').value;
      applyFilter();
    });

    $('sektorFilter').addEventListener('change', function () {
      state.filters.sektor = $('sektorFilter').value;
      applyFilter();
    });

    $('yearFilter').addEventListener('change', function () {
      state.filters.tahun = $('yearFilter').value;
      applyFilter();
    });

    $('dedupeToggle').addEventListener('change', function () {
      state.filters.dedupe = $('dedupeToggle').checked;
      populateTrendOptions();
      applyFilter();
    });

    $('dedupeCrossYearToggle').addEventListener('change', function () {
      state.filters.dedupeCrossYear = $('dedupeCrossYearToggle').checked;
      populateTrendOptions();
      applyFilter();
    });

    $('clearFilters').addEventListener('click', function () {
      state.filters.kecamatan = '';
      state.filters.kelurahan = '';
      state.filters.sektor = '';
      state.filters.tahun = '';
      state.filters.search = '';
      syncFilterInputs();
      applyFilter();
    });

    document.querySelectorAll('[data-cat-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.categoryMode = btn.dataset.catMode;
        document.querySelectorAll('[data-cat-mode]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        renderCategoryChart();
      });
    });

    var catSearchTimer = null;
    $('categorySearch').addEventListener('input', function () {
      state.categorySearch = $('categorySearch').value;
      clearTimeout(catSearchTimer);
      catSearchTimer = setTimeout(renderCategoryChart, 140);
    });

    document.querySelectorAll('[data-kec-sort]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.kecSort = btn.dataset.kecSort;
        document.querySelectorAll('[data-kec-sort]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        renderKecamatanChart();
      });
    });

    document.querySelectorAll('[data-trend-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.trendMode = btn.dataset.trendMode;
        state.hiddenSeries = {};
        document.querySelectorAll('[data-trend-mode]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        renderTrendChart();
      });
    });

    bindDropdown('trendButton', 'trendPanel', 'trendDropdown', function () {
      renderTrendList();
      $('trendSearch').focus();
    });

    var trendSearchTimer = null;
    $('trendSearch').addEventListener('input', function () {
      clearTimeout(trendSearchTimer);
      trendSearchTimer = setTimeout(renderTrendList, 140);
    });
    $('trendTop').addEventListener('click', function () {
      state.trendSelection = state.trendOptions.slice(0, 5).map(function (o) { return o.label; });
      $('trendCount').textContent = String(state.trendSelection.length);
      renderTrendList();
      renderTrendChart();
    });
    $('trendNone').addEventListener('click', function () {
      state.trendSelection = [];
      $('trendCount').textContent = '0';
      renderTrendList();
      renderTrendChart();
    });

    $('wilayahSearch').addEventListener('input', renderWilayahList);
    $('reloadMapBtn').addEventListener('click', function () {
      state.mapState = 'idle';
      ensureMapLoaded();
    });

    $('clearColFiltersBtn').addEventListener('click', function () {
      state.colFilters = {};
      applyColumnFilters();
    });

    $('toggleColFilterBtn').addEventListener('click', function () {
      var panel = $('mobileColFilters');
      var open = !panel.classList.contains('is-open');
      panel.classList.toggle('is-open', open);
      $('toggleColFilterBtn').setAttribute('aria-expanded', String(open));
    });

    bindDropdown('columnButton', 'columnPanel', 'columnDropdown');
    $('columnsAll').addEventListener('click', function () {
      state.visibleCols = schema().columns.map(function (c) { return c.key; });
      state.columnPrefs[colKey()] = state.visibleCols.slice();
      renderColumnList();
      updateColumnCount();
      renderTableStructure();
      renderTableBody();
    });
    $('columnsDefault').addEventListener('click', function () {
      state.visibleCols = defaultCols();
      state.columnPrefs[colKey()] = state.visibleCols.slice();
      renderColumnList();
      updateColumnCount();
      renderTableStructure();
      renderTableBody();
    });

    $('perPage').addEventListener('change', function () {
      state.perPage = Number($('perPage').value);
      state.page = 1;
      renderTableBody();
    });

    $('mobileSortSelect').addEventListener('change', function () {
      state.sortKey = $('mobileSortSelect').value || null;
      if (state.sortKey) sortFiltered();
      state.page = 1;
      renderTableBody();
    });
    $('mobileSortDir').addEventListener('click', function () {
      state.sortDir = -state.sortDir;
      $('mobileSortDir').textContent = state.sortDir === 1 ? '\u2191 Naik' : '\u2193 Turun';
      if (state.sortKey) sortFiltered();
      state.page = 1;
      renderTableBody();
    });

    $('exportCsvBtn').addEventListener('click', exportFilteredCsv);

    $('firstPage').addEventListener('click', function () { state.page = 1; renderTableBody(); });
    $('prevPage').addEventListener('click', function () { state.page--; renderTableBody(); });
    $('nextPage').addEventListener('click', function () { state.page++; renderTableBody(); });
    $('lastPage').addEventListener('click', function () {
      state.page = Math.max(1, Math.ceil(state.tableFiltered.length / state.perPage));
      renderTableBody();
    });

    $('openSourcesBtn').addEventListener('click', openSourcesModal);
    $('closeSourcesBtn').addEventListener('click', function () {
      var m = $('sourcesModal');
      if (typeof m.close === 'function') m.close();
      else m.removeAttribute('open');
    });
    $('sourcesModal').addEventListener('click', function (e) {
      if (e.target === $('sourcesModal') && typeof $('sourcesModal').close === 'function') {
        $('sourcesModal').close();
      }
    });

    var lastNarrow = isNarrow();
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var nowNarrow = isNarrow();
        if (nowNarrow !== lastNarrow) {
          lastNarrow = nowNarrow;
          if (state.rows.length) {
            renderYearChart();
            renderTrendChart();
          }
        }
      }, 180);
    });
  }

  readUrlState();
  bindEvents();
  // Preload pelatihan metadata silently in background for modal completeness
  fetchJSON('docs/data/compiled/pelatihan.json').then(function (json) {
    if (!cache.pelatihan) {
      cache.pelatihan = {
        pelatihan_dasar: Object.assign({}, json.pelatihan_dasar, { rows: decodePelatihanRows(json.pelatihan_dasar.rows) }),
        pelatihan_masyarakat: Object.assign({}, json.pelatihan_masyarakat, { rows: decodePelatihanRows(json.pelatihan_masyarakat.rows) })
      };
    }
  }).catch(function () {});

  loadDataset(state.datasetId, true);
})();
