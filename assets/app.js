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

  function renderAINarrative(rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal) {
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
    root.appendChild(body2);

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

    var oppHeader = document.createElement('h3');
    oppHeader.className = 'ai-h';
    oppHeader.textContent = 'Peluang bisnis & strategi (berdasarkan pola data, bukan mutlak)';
    root.appendChild(oppHeader);

    var oppNote = document.createElement('p');
    oppNote.className = 'ai-caution';
    oppNote.textContent = 'Data ini tidak 100% akurat (human error input, klasifikasi otomatis, duplikat). Gunakan hasil ini sebagai bahan eksplorasi, bukan keputusan investasi tanpa verifikasi.';
    root.appendChild(oppNote);

    var opps = [
      ['Kuliner & F&B sebagai hulu yang terbukti padat', 'Karena sektor ini paling banyak catatan, peluang riil ada di supply-chain makanan/minuman: supplier bahan baku lokal, distributor kemasan, usaha delivery/aggregator mikro, atau bantuan operasional (dokumen halal, lisensi, standar higienitas) bagi warteg/kopi/mie mikro.' ],
      ['Fokus pada "jualan" yang ternyata makanan', 'Banyak usaha yang terlabel Perdagangan tapi fokusnya food. Strategi: tawarkan layanan yang menjembatani label umum dengan kebutuhan spesifik makanan (konsultasi menu, packaging, lisensi mikro, pemasaran harga supplier, jaringan pickup/antrian).' ],
      ['Kecamatan terpadat sebagai titik layanan', cTopkec ? ('Berdasarkan pola unik, ' + cTopkec.name + ' mencatatkan kontribusi terbanyak. Misalkan titik tersebut cocok untuk: gerai mikro, layanan F&B pop-up, atau jaringan agen/warung yang melayani kecamatan sekitar. Pastikan diverifikasi dengan lapangan karena angka bisa bergeser akibat duplikat & kualitas data.' ) : 'Kecamatan dengan kontribusi terbanyak (setelah pembersihan) bisa jadi titik layanan yang masuk akal untuk gerai mikro atau jaringan F&B.' ],
      ['Fashion & Konveksi dan Jasa sebagai diversifikasi', 'Fashion & Konveksi dan Jasa & Keterampilan adalah sektor besar berikutnya. Peluang bisa berupa: jasa produksi skala kecil, agen bahan tekstil, pelatihan keterampilan (seperti dataset pelatihan yang juga tersedia di dashboard), atau jasa penunjang usaha (desain, pemasaran, admin mikro).' ],
      ['Teknologi & Kreatif sebagai peningkat efisiensi', 'Meski lebih kecil jumlahnya, sektor Teknologi & Kreatif bisa jadi kandidat untuk layanan efisiensi: QR/order digital, manajemen stok sederhana, atau konten promosi untuk usaha kuliner & fashion.' ],
      ['Hati-hati dengan duplikat & label tidak lengkap', 'Ada catatan duplikat identik dan lintas tahun yang besar, serta catatan "Tidak tercatat". Jangan mengambil angka sebagai fakta mutlak. Lebih baik: verifikasi di lapangan atau bandingkan dengan sumber resmi sebelum memakai untuk keputusan bisnis.' ],
    ];

    var oppList = document.createElement('ul');
    oppList.className = 'ai-list';
    opps.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'ai-li';
      var strong = document.createElement('strong');
      strong.textContent = item[0] + ': ';
      li.appendChild(strong);
      var txt = document.createTextNode(item[1]);
      li.appendChild(txt);
      oppList.appendChild(li);
    });
    root.appendChild(oppList);

    var closing = document.createElement('p');
    closing.className = 'ai-closing';
    closing.textContent = 'Kesimpulan: pola yang paling masuk akal adalah banyak usaha mikro Bandung berpotensi makanan/minuman (F&B), tetapi formulirnya sering tertulis "Perdagangan". Ini menjelaskan perbedaan antara jenis usaha terbanyak dan sektor terbesar. Untuk keputusan bisnis, temukan pola ini sebagai sinyal, lalu verifikasi dengan cek lapangan atau data resmi lain.';
    root.appendChild(closing);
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

      if (r.owner) {
        var okey = r.owner.toLowerCase();
        owners[okey] = owners[okey] || {};
        owners[okey][r.kecamatan] = owners[okey][r.kecamatan] || 0;
        owners[okey][r.kecamatan]++;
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

    function topSlice(list, n) {
      return list.slice(0, n);
    }


    // ---- render report ----
    renderAIHeader(meta, rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal);
    renderAINarrative(rawTotal, dedupeExact, dedupeXYear, uniqTotal, uniqueEntrepreneurs, sectorTop, jenisTop, kecTop, sectorTotal, jenisTotal);
    host.appendChild($('aiReportRoot'));
  }

  function renderAITab() {
    renderAIAnalysisReport();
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
    var yearsMap = {};
    var bidangMap = {};
    var lokasiMap = {};
    var lembagaMap = {};

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var j = Number(r.jumlah) || 0;
      total += j;
      var c = r[catKey] || 'Tidak tercatat';
      cats[c] = (cats[c] || 0) + j;
      if (r.tahun) yearsMap[r.tahun] = (yearsMap[r.tahun] || 0) + j;
      if (!isDasar) {
        if (r.bidang) bidangMap[r.bidang] = (bidangMap[r.bidang] || 0) + j;
        if (r.lokasi) lokasiMap[r.lokasi] = (lokasiMap[r.lokasi] || 0) + j;
        if (r.lembaga) lembagaMap[r.lembaga] = (lembagaMap[r.lembaga] || 0) + j;
      }
    }

    function toList(obj) {
      return Object.keys(obj).map(function (k) { return { name: k, value: obj[k] }; })
        .sort(function (a, b) { return b.value - a.value || cmpId(a.name, b.name); });
    }

    var catList = toList(cats);
    var yearKeys = Object.keys(yearsMap).sort();
    var programs = rows.length;
    var avg = programs ? total / programs : 0;
    var topCat = catList[0] || { name: '\u2014', value: 0 };
    var secondCat = catList[1] || null;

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
      ['Rentang tahun', yearKeys.length > 1 ? yearKeys[0] + '\u2013' + yearKeys[yearKeys.length - 1] : (yearKeys[0] || '\u2014')],
      ['Rata-rata peserta per program', fmt(Math.round(avg))],
      ['Kategori terbanyak', topCat.name + ' (' + fmt(topCat.value) + ')']
    ];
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

    if (!isDasar) {
      var bidangList = toList(bidangMap);
      var lokasiList = toList(lokasiMap);
      var lembagaList = toList(lembagaMap);
      if (bidangList.length) {
        var p3 = document.createElement('p');
        p3.className = 'ai-body';
        p3.innerHTML = 'Dari sisi bidang, <strong>' + bidangList[0].name + '</strong> mendominasi dengan ' + fmtPct(bidangList[0].value, total) + ' peserta' +
          (bidangList[1] ? ', disusul <strong>' + bidangList[1].name + '</strong> (' + fmtPct(bidangList[1].value, total) + ')' : '') + '. ' +
          (lokasiList.length ? 'Lokasi program paling sering muncul: <strong>' + lokasiList[0].name + '</strong>' : '') +
          (lembagaList.length ? ', dengan lembaga mitra terbanyak <strong>' + lembagaList[0].name + '</strong> (' + fmt(lembagaList[0].value) + ' ' + unit + ').' : '.');
        root.appendChild(p3);
      }
    }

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

    var opps;
    if (isDasar) {
      opps = [
        ['Barista sebagai keahlian paling banyak dilatih', 'Topik Barista mencatat ' + fmt(baristaVal) + ' peserta (' + fmtPct(baristaVal, total || 1) + '). Peluang: kedai kopi skala kecil, jasa barista lepas untuk acara, penyedia biji kopi/sirup, atau konsultasi menu kopi untuk usaha baru.'],
        ['Foto produk, konten, dan pemasaran digital', 'Fotografi, Konten Kreator, dan Digital Marketing termasuk yang terbesar. Peluang: jasa foto/Video produk untuk UMKM, pengelolaan media sosial UMKM, atau paket konten siap pakai.'],
        ['Pastry, bakery, dan barbershop', 'Permintaan pelatihan Pastry & Bakery serta Barbershop stabil. Peluang: bakery rumahan, snack box, atau barbershop kecil dengan layanan antar.'],
        ['Exportir dan desain kemasan', 'Ada pelatihan Exportir dan Desain Produk & Kemasan. Peluang: pendampingan ekspor untuk UMKM, jasa desain kemasan, atau agregator produk agar memenuhi syarat ekspor.'],
        ['Keterbatasan data', 'Hanya ' + fmt(programs) + ' baris program pada ' + (yearKeys.length ? yearKeys[0] + '\u2013' + yearKeys[yearKeys.length - 1] : 'periode singkat') + '. Angka adalah jumlah peserta per kelas, bukan orang unik, dan tidak menunjukkan usaha yang bertahan.'],
      ];
    } else {
      opps = [
        ['Menjahit dan membatik sebagai basis produksi', 'Menjahit dan Membatik termasuk jenis dengan peserta terbanyak. Peluang: konveksi kecil, jasa jahit/permak, atau produk batik dan kerajinan untuk pasar lokal dan souvenir.'],
        ['Tata rias, catering, dan pastry', 'Tata Rias Pengantin, Catering, dan Pastry menonjol. Peluang: jasa MUA dan paket pernikahan, katering rumahan, serta snack box untuk acara kantor.'],
        ['Layanan sertifikasi dan pelatihan lanjutan', 'Adanya program Uji Kompetensi menunjukkan kebutuhan sertifikasi. Peluang: lembaga pelatihan lanjutan, kelas praktik, atau pendampingan sertifikasi bagi lulusan.'],
        ['Kemitraan dengan lembaga pelatihan', 'Lembaga mitra terbesar: ' + (toList(lembagaMap)[0] ? toList(lembagaMap)[0].name : '\u2014') + '. Peluang: kolaborasi kurikulum, penyaluran kerja, atau program lanjutan bersama lembaga dan dunia usaha.'],
        ['Keterbatasan data', 'Seluruh ' + fmt(programs) + ' baris berada pada satu tahun (' + (yearKeys.length ? yearKeys[0] : 'tidak tercatat') + '), sehingga tidak bisa dipakai untuk membaca tren. Angka juga agregat peserta, bukan individu.'],
      ];
    }

    var oppList = document.createElement('ul');
    oppList.className = 'ai-list';
    opps.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'ai-li';
      var strong = document.createElement('strong');
      strong.textContent = item[0] + ': ';
      li.appendChild(strong);
      li.appendChild(document.createTextNode(item[1]));
      oppList.appendChild(li);
    });
    root.appendChild(oppList);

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
