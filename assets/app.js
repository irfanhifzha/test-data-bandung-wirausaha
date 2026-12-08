/* Dashboard wirausaha Kota Bandung - CSV explorer with filters, charts and contextual map. */
(function () {
  'use strict';

  var KECAMATAN = 'Wirausaha baru per kecamatan';
  var SUB = 'Data turunan';

  var DATASETS = [
    { group: KECAMATAN, label: 'Semua kecamatan (gabungan)', combined: true, path: null },
    { group: KECAMATAN, label: 'Andir', path: 'main/csv/wirausaha_baru_di_kecamatan_andir_kota_bandung_2.csv' },
    { group: KECAMATAN, label: 'Antapani', path: 'main/csv/wirausaha_baru_di_kecamatan_antapani_kota_bandung_2.csv' },
    { group: KECAMATAN, label: 'Arcamanik', path: 'main/csv/wirausaha_baru_di_kecamatan_arcamanik_kota_bandung.csv' },
    { group: KECAMATAN, label: 'Astanaanyar', path: 'main/csv/wirausaha_baru_di_kecamatan_astanaanyar_kota_bandung_2.csv' },
    { group: KECAMATAN, label: 'Babakan Ciparay', path: 'main/csv/wirausaha_baru_di_kecamatan_babakan_ciparay_kota_bandung.csv' },
    { group: KECAMATAN, label: 'Bandung Kidul', path: 'main/csv/wirausaha_baru_di_kecamatan_bandung_kidul_kota_band_1.csv' },
    { group: KECAMATAN, label: 'Bandung Kulon', path: 'main/csv/wirausaha_baru_di_kecamatan_bandung_kulon_kota_band_1.csv' },
    { group: KECAMATAN, label: 'Batununggal', path: 'main/csv/wirausaha_baru_di_kecamatan_batununggal_kota_bandung.csv' },
    { group: KECAMATAN, label: 'Bojongloa Kaler', path: 'main/csv/wirausaha_baru_di_kecamatan_bojongloa_kaler_kota_ba_3.csv' },
    { group: KECAMATAN, label: 'Bojongloa Kidul', path: 'main/csv/wirausaha_baru_di_kecamatan_bojongloa_kidul_kota_ba_1.csv' },
    { group: KECAMATAN, label: 'Buahbatu', path: 'main/csv/wirausaha_baru_di_kecamatan_buahbatu_kota_bandung_4.csv' },
    { group: KECAMATAN, label: 'Cibeunying Kaler', path: 'main/csv/wirausaha_baru_di_kecamatan_cibeunying_kaler_kota_bandung.csv' },
    { group: KECAMATAN, label: 'Cibeunying Kidul', path: 'main/csv/wirausaha_baru_di_kecamatan_cibeunying_kidul_kota_b_1.csv' },
    { group: KECAMATAN, label: 'Cibiru', path: 'main/csv/wirausaha_baru_di_kecamatan_cibiru_kota_bandung_2.csv' },
    { group: KECAMATAN, label: 'Cicendo', path: 'main/csv/wirausaha_baru_di_kecamatan_cicendo_kota_bandung_3.csv' },
    { group: KECAMATAN, label: 'Cidadap', path: 'main/csv/wirausaha_baru_di_kecamatan_cidadap_kota_bandung_2.csv' },
    { group: KECAMATAN, label: 'Coblong', path: 'main/csv/wirausaha_baru_di_kecamatan_coblong_kota_bandung_1.csv' },
    { group: KECAMATAN, label: 'Kiaracondong', path: 'main/csv/wirausaha_baru_di_kecamatan_kiaracondong_kota_bandu_1.csv' },
    { group: KECAMATAN, label: 'Lengkong', path: 'main/csv/wirausaha_baru_di_kecamatan_lengkong_kota_bandung_3.csv' },
    { group: KECAMATAN, label: 'Mandalajati', path: 'main/csv/wirausaha_baru_di_kecamatan_mandalajati_kota_bandun_2.csv' },
    { group: KECAMATAN, label: 'Panyileukan', path: 'main/csv/wirausaha_baru_di_kecamatan_panyileukan_kota_bandun_1.csv' },
    { group: KECAMATAN, label: 'Rancasari', path: 'main/csv/wirausaha_baru_di_kecamatan_rancasari_kota_bandung_1.csv' },
    { group: KECAMATAN, label: 'Sukajadi', path: 'main/csv/wirausaha_baru_di_kecamatan_sukajadi_kota_bandung.csv' },
    { group: KECAMATAN, label: 'Sukasari', path: 'main/csv/wirausaha_baru_di_kecamatan_sukasari_kota_bandung_2.csv' },
    { group: KECAMATAN, label: 'Sumur Bandung', path: 'main/csv/wirausaha_baru_di_kecamatan_sumur_bandung_kota_bandun.csv' },
    { group: KECAMATAN, label: 'Ujungberung', path: 'main/csv/wirausaha_baru_di_kecamatan_ujungberung_kota_bandung_2.csv' },
    { group: SUB, label: 'Wirausaha baru berdasarkan pelatihan dasar', path: 'sub/csv/jmlh_wrsh_br_brdsrkn_plthn_dsr_d_kt_bndng.csv' },
    { group: SUB, label: 'Masyarakat mengikuti pelatihan kewirausahaan', path: 'sub/csv/jmlh_msyrkt_mngkt_plthn_brbss_msyrkt_kmptns_kwrshn_d_kt_bndng.csv' },
    { group: SUB, label: 'Wirausaha baru Antapani (salinan)', path: 'sub/csv/wirausaha_baru_di_kecamatan_antapani_kota_bandung_2.csv' }
  ];

  /* Approximate kecamatan centroids, used only for the overview bubble map. */
  var COORDS = {
    'Andir': [107.5764, -6.9170],
    'Antapani': [107.6608, -6.9138],
    'Arcamanik': [107.6759, -6.9276],
    'Astanaanyar': [107.6006, -6.9389],
    'Babakan Ciparay': [107.5775, -6.9440],
    'Bandung Kidul': [107.6290, -6.9594],
    'Bandung Kulon': [107.5615, -6.9280],
    'Batununggal': [107.6326, -6.9263],
    'Bojongloa Kaler': [107.5853, -6.9272],
    'Bojongloa Kidul': [107.5900, -6.9453],
    'Buahbatu': [107.6320, -6.9488],
    'Cibeunying Kaler': [107.6260, -6.8910],
    'Cibeunying Kidul': [107.6340, -6.9010],
    'Cibiru': [107.7183, -6.9272],
    'Cicendo': [107.5880, -6.9090],
    'Cidadap': [107.6070, -6.8640],
    'Coblong': [107.6170, -6.8880],
    'Kiaracondong': [107.6430, -6.9270],
    'Lengkong': [107.6230, -6.9330],
    'Mandalajati': [107.6760, -6.9080],
    'Panyileukan': [107.7030, -6.9410],
    'Rancasari': [107.6730, -6.9500],
    'Sukajadi': [107.5930, -6.8970],
    'Sukasari': [107.5900, -6.8780],
    'Sumur Bandung': [107.6120, -6.9170],
    'Ujungberung': [107.7010, -6.9070]
  };

  var MAPLIBRE_VERSION = '5.24.1';
  var MAPLIBRE_JS = 'https://unpkg.com/maplibre-gl@' + MAPLIBRE_VERSION + '/dist/maplibre-gl.js';
  var MAPLIBRE_CSS = 'https://unpkg.com/maplibre-gl@' + MAPLIBRE_VERSION + '/dist/maplibre-gl.css';
  var MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
  var BANDUNG_CENTER = [107.6191, -6.9175];

  var COMBINED_KEY = '__combined__';
  var COMBINED_HEADERS = ['kecamatan', 'kelurahan', 'nama_pengusaha', 'jenis_usaha', 'tahun'];
  var HEADER_LABELS = { id: 'ID', bps: 'BPS', wub: 'WUB' };
  var HEADER_OVERRIDES = {
    bps_desa_kelurahan: 'Kelurahan',
    bps_nama_kecamatan: 'Kecamatan',
    bps_nama_kabupaten_kota: 'Kabupaten/Kota',
    kemendagri_nama_desa_kelurahan: 'Kelurahan (Kemendagri)',
    nama_penguasaha: 'Nama Pengusaha',
    nama_pengusaha: 'Nama Pengusaha',
    nama_pemilik: 'Nama Pemilik',
    jenis_usaha: 'Jenis Usaha',
    jumlah_wub: 'Jumlah Wirausaha'
  };
  var CATEGORY_FIELDS = ['jenis_usaha', 'pelatihan_dasar', 'bidang_pelatihan', 'jenis_pelatihan'];
  var NUMERIC = /^-?[\d.,]+$/;
  var SERIES_COLORS = ['#0f766e', '#2563eb', '#d97706', '#7c3aed', '#db2777', '#0891b2'];

  var kecamatanCache = {};

  var state = {
    dataset: null,
    headers: [],
    rows: [],
    filtered: [],
    constantCols: [],
    numericCols: [],
    visibleCols: [],
    columnPrefs: {},
    page: 1,
    perPage: 50,
    sortCol: null,
    sortDir: 1,
    kecamatanCol: -1,
    yearCol: -1,
    trendOptions: [],
    trendSelection: [],
    combinedFailures: 0,
    mapState: 'idle',
    map: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function normalize(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function isNarrowScreen() {
    return window.matchMedia('(max-width: 640px)').matches;
  }

  function formatNumber(value) {
    var number = Number(value);
    if (!isFinite(number)) return String(value);
    return number.toLocaleString('id-ID');
  }

  function prettyHeader(name) {
    var key = normalize(name).toLowerCase();
    if (HEADER_OVERRIDES[key]) return HEADER_OVERRIDES[key];
    return normalize(name).split('_').map(function (word) {
      return HEADER_LABELS[word.toLowerCase()] || (word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    }).join(' ');
  }

  function metadataPath(csvPath) {
    return csvPath.replace('/csv/', '/metadata/').replace(/\.csv$/, '_metadata.pdf');
  }

  function fetchText(path) {
    return fetch(path).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.text();
    });
  }

  function headerIndex(name) {
    var target = name.toLowerCase();
    for (var i = 0; i < state.headers.length; i++) {
      if (state.headers[i].toLowerCase() === target) return i;
    }
    return -1;
  }

  function findHeader(patterns) {
    for (var p = 0; p < patterns.length; p++) {
      for (var i = 0; i < state.headers.length; i++) {
        if (patterns[p].test(state.headers[i])) return i;
      }
    }
    return -1;
  }

  function categoryColumn() {
    for (var i = 0; i < CATEGORY_FIELDS.length; i++) {
      var col = headerIndex(CATEGORY_FIELDS[i]);
      if (col !== -1) return col;
    }
    return -1;
  }

  function matchesQuery(row, query) {
    if (!query) return true;
    return row.some(function (cell) {
      return normalize(cell).toLowerCase().indexOf(query) !== -1;
    });
  }

  function distinctCount(rows, col) {
    if (col === -1) return 0;
    var seen = {};
    var total = 0;
    rows.forEach(function (row) {
      var value = normalize(row[col]).toLowerCase();
      if (value && !seen[value]) {
        seen[value] = true;
        total++;
      }
    });
    return total;
  }

  function uniqueFrom(rows, col) {
    if (col === -1) return [];
    var seen = {};
    var values = [];
    rows.forEach(function (row) {
      var value = normalize(row[col]);
      if (!value) return;
      var key = value.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      values.push(value);
    });
    return values.sort(function (a, b) {
      return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' });
    });
  }

  function yearValuesFrom(rows, col) {
    return uniqueFrom(rows, col).sort(function (a, b) {
      var na = parseInt(a, 10);
      var nb = parseInt(b, 10);
      if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
      return a.localeCompare(b, 'id', { numeric: true });
    });
  }

  function yearStats(rows) {
    var col = headerIndex('tahun');
    if (col === -1) return null;
    var years = yearValuesFrom(rows, col);
    if (!years.length) return null;
    return years.length === 1 ? years[0] : years[0] + '\u2013' + years[years.length - 1];
  }

  function buildDatasetSelect() {
    var select = $('dataset');
    var groups = {};
    var order = [];

    DATASETS.forEach(function (ds, index) {
      if (!groups[ds.group]) {
        groups[ds.group] = document.createElement('optgroup');
        groups[ds.group].label = ds.group;
        order.push(ds.group);
      }
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = ds.label;
      groups[ds.group].appendChild(option);
    });

    order.forEach(function (name) {
      select.appendChild(groups[name]);
    });

    select.addEventListener('change', function () {
      load(DATASETS[Number(select.value)]);
    });
  }

  function setStatus(message, isError) {
    var status = $('status');
    status.hidden = message === null;
    status.textContent = message || '';
    status.classList.toggle('error', Boolean(isError));
  }

  /* ---------- Loading ---------- */

  function setSourceLinks(dataset) {
    var line = $('sourceLine');
    line.textContent = '';

    if (dataset.combined) {
      line.textContent = 'Sumber data: gabungan 26 berkas CSV kecamatan.';
      return;
    }

    var url = 'docs/data/' + dataset.path;
    line.appendChild(document.createTextNode('Sumber data: '));

    var raw = document.createElement('a');
    raw.href = url;
    raw.download = '';
    raw.textContent = dataset.path.split('/').pop();
    line.appendChild(raw);

    line.appendChild(document.createTextNode(' \u00b7 '));

    var meta = document.createElement('a');
    meta.href = metadataPath(url);
    meta.textContent = 'metadata (PDF)';
    line.appendChild(meta);
  }

  function load(dataset) {
    state.dataset = dataset;
    state.page = 1;
    state.sortCol = null;
    state.sortDir = 1;
    state.headers = [];
    state.rows = [];
    state.filtered = [];
    state.constantCols = [];
    state.numericCols = [];
    state.visibleCols = [];
    state.kecamatanCol = -1;
    state.yearCol = -1;
    state.combinedFailures = 0;

    $('search').value = '';
    $('tableScroll').hidden = true;
    $('pager').hidden = true;
    $('datasetTitle').textContent = dataset.label;
    $('datasetMeta').textContent = '';
    $('summary').textContent = '';
    $('wilayahCard').hidden = true;
    $('yearChart').textContent = '';
    $('categoryChart').textContent = '';
    $('trendChart').textContent = '';
    $('trendLegend').textContent = '';
    $('yearChartSub').textContent = '';
    $('categoryChartSub').textContent = '';
    $('trendChartSub').textContent = '';
    $('trendList').textContent = '';
    $('trendSearch').value = '';
    $('trendCount').textContent = '0';
    $('trendButton').disabled = true;
    state.trendOptions = [];
    state.trendSelection = [];
    $('columnList').textContent = '';
    $('columnCount').textContent = '0/0';
    setStatus('Memuat data\u2026', false);
    setSourceLinks(dataset);

    if (dataset.combined) {
      loadCombined(dataset);
      return;
    }

    if (dataset.group === KECAMATAN && kecamatanCache[dataset.label]) {
      applyParsed(kecamatanCache[dataset.label]);
      return;
    }

    fetchText('docs/data/' + dataset.path)
      .then(function (text) {
        applyParsed(parseCSV(text));
      })
      .catch(function (error) {
        showLoadError(dataset, error);
      });
  }

  function loadCombined(dataset) {
    var sources = DATASETS.filter(function (ds) {
      return ds.group === KECAMATAN && ds.path;
    });
    var failures = [];
    var loaded = 0;

    function progress() {
      loaded++;
      if (loaded < sources.length) {
        setStatus('Memuat data gabungan ' + loaded + ' / ' + sources.length + '\u2026', false);
      }
    }

    Promise.all(sources.map(function (ds) {
      if (kecamatanCache[ds.label]) {
        progress();
        return Promise.resolve(kecamatanCache[ds.label]);
      }
      return fetchText('docs/data/' + ds.path)
        .then(function (text) {
          var parsed = parseCSV(text);
          kecamatanCache[ds.label] = parsed;
          return parsed;
        })
        .catch(function () {
          failures.push(ds.label);
          return null;
        })
        .then(function (parsed) {
          progress();
          return parsed;
        });
    })).then(function (list) {
      var rows = [];
      list.forEach(function (parsed, index) {
        if (parsed) rows = rows.concat(combineKecamatan(parsed, sources[index].label));
      });

      if (!rows.length) throw new Error('semua berkas kecamatan gagal dimuat');

      state.combinedFailures = failures.length;
      state.headers = COMBINED_HEADERS.slice();
      state.rows = rows;
      finishLoad();
    }).catch(function (error) {
      showLoadError(dataset, error);
    });
  }

  function combineKecamatan(parsed, label) {
    var headers = parsed[0].map(function (header) { return normalize(header).toLowerCase(); });

    function column(names) {
      for (var n = 0; n < names.length; n++) {
        var index = headers.indexOf(names[n]);
        if (index !== -1) return index;
      }
      return -1;
    }

    var desa = column(['bps_desa_kelurahan', 'kemendagri_nama_desa_kelurahan']);
    var owner = column(['nama_pengusaha', 'nama_pemilik', 'nama_penguasaha']);
    var usaha = column(['jenis_usaha']);
    var tahun = column(['tahun']);

    function cell(row, index) {
      return index === -1 ? '' : normalize(row[index]);
    }

    return parsed.slice(1).map(function (row) {
      return [label, cell(row, desa), cell(row, owner), cell(row, usaha), cell(row, tahun)];
    });
  }

  function applyParsed(parsed) {
    try {
      if (!parsed || parsed.length < 2) throw new Error('Berkas CSV tidak berisi data.');

      state.headers = parsed[0].map(function (header) { return normalize(header); });
      state.rows = parsed.slice(1).map(function (row) {
        return state.headers.map(function (_, index) {
          return row[index] == null ? '' : row[index];
        });
      });

      finishLoad();
    } catch (error) {
      showLoadError(state.dataset, error);
    }
  }

  function showLoadError(dataset, error) {
    var hint = location.protocol === 'file:'
      ? 'Buka halaman ini lewat web server lokal (mis. "python -m http.server" di folder proyek), lalu muat ulang.'
      : 'Pastikan berkas CSV tersedia di folder docs/data.';
    setStatus('Gagal memuat ' + (dataset ? dataset.label : 'data') + ' (' + error.message + '). ' + hint, true);
  }

  function finishLoad() {
    analyseColumns();
    initColumnSelection();
    renderColumnList();
    updateColumnControls();
    renderDatasetMeta();
    populateFilters();
    populateTrendOptions();
    applyFilter();
    setStatus(null, false);
    renderMapSection(true);
  }

  function analyseColumns() {
    state.constantCols = state.headers.map(function (_, col) {
      var seen = null;
      var constant = true;
      for (var i = 0; i < state.rows.length; i++) {
        var value = normalize(state.rows[i][col]);
        if (!value) continue;
        if (seen === null) {
          seen = value;
        } else if (value !== seen) {
          constant = false;
          break;
        }
      }
      return constant && seen !== null;
    });

    state.numericCols = state.headers.map(function (_, col) {
      var numeric = 0;
      var filled = 0;
      for (var i = 0; i < state.rows.length && i < 200; i++) {
        var value = normalize(state.rows[i][col]);
        if (!value) continue;
        filled++;
        if (NUMERIC.test(value)) numeric++;
      }
      return filled >= 3 && numeric / filled >= 0.8;
    });
  }

  function defaultColumns() {
    var defaults = [];
    state.headers.forEach(function (header, index) {
      var name = header.toLowerCase();
      if (state.constantCols[index]) return;
      if (name === 'id') return;
      if (/kode_/.test(name)) return;
      if (name === 'nama_provinsi' || name === 'bps_nama_kabupaten_kota') return;
      if (name === 'kemendagri_nama_desa_kelurahan' &&
          state.headers.some(function (other) { return other.toLowerCase() === 'bps_desa_kelurahan'; })) return;
      defaults.push(index);
    });
    if (!defaults.length) defaults = state.headers.map(function (_, index) { return index; });
    return defaults;
  }

  function columnKey() {
    return state.dataset.combined ? COMBINED_KEY : state.dataset.path;
  }

  function initColumnSelection() {
    var saved = state.columnPrefs[columnKey()];
    if (saved !== undefined) {
      state.visibleCols = saved.filter(function (index) {
        return index >= 0 && index < state.headers.length;
      });
    } else {
      state.visibleCols = defaultColumns();
    }
  }

  function saveColumnPrefs() {
    state.columnPrefs[columnKey()] = state.visibleCols.slice();
  }

  function renderColumnList() {
    var list = $('columnList');
    list.textContent = '';

    state.headers.forEach(function (header, index) {
      var label = document.createElement('label');
      label.className = 'column-option';

      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = state.visibleCols.indexOf(index) !== -1;
      checkbox.addEventListener('change', function () {
        setColumnVisible(index, checkbox.checked);
      });

      var text = document.createElement('span');
      text.textContent = prettyHeader(header);

      label.appendChild(checkbox);
      label.appendChild(text);
      list.appendChild(label);
    });
  }

  function setColumnVisible(index, visible) {
    var position = state.visibleCols.indexOf(index);
    if (visible && position === -1) {
      state.visibleCols.push(index);
      state.visibleCols.sort(function (a, b) { return a - b; });
    } else if (!visible && position !== -1) {
      state.visibleCols.splice(position, 1);
    }

    if (state.sortCol !== null && state.visibleCols.indexOf(state.sortCol) === -1) {
      state.sortCol = null;
    }

    saveColumnPrefs();
    updateColumnControls();
    renderTable();
  }

  function updateColumnControls() {
    $('columnCount').textContent = state.visibleCols.length + '/' + state.headers.length;
  }

  function renderDatasetMeta() {
    var parts = [];
    if (state.dataset.combined) {
      parts.push('Gabungan 26 berkas kecamatan');
    } else {
      parts.push(state.dataset.group);
    }
    parts.push(state.rows.length.toLocaleString('id-ID') + ' baris');
    parts.push(state.headers.length + ' kolom');
    if (state.combinedFailures) {
      parts.push(state.combinedFailures + ' berkas gagal dimuat');
    }
    $('datasetMeta').textContent = parts.join(' \u00b7 ');
  }

  /* ---------- Filters ---------- */

  function fillFilter(select, allLabel, values) {
    select.textContent = '';
    var all = document.createElement('option');
    all.value = '';
    all.textContent = allLabel;
    select.appendChild(all);

    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });

    select.value = '';
  }

  function populateFilters() {
    var kecamatanCol = headerIndex('kecamatan');
    if (kecamatanCol === -1) kecamatanCol = headerIndex('bps_nama_kecamatan');
    if (kecamatanCol === -1) kecamatanCol = headerIndex('kemendagri_nama_kecamatan');
    var yearCol = headerIndex('tahun');

    state.kecamatanCol = kecamatanCol;
    state.yearCol = yearCol;

    var kecamatanValues = uniqueFrom(state.rows, kecamatanCol);
    var yearValues = yearValuesFrom(state.rows, yearCol);

    fillFilter($('kecamatanFilter'), 'Semua kecamatan', kecamatanValues);
    fillFilter($('yearFilter'), 'Semua tahun', yearValues);

    $('kecamatanField').hidden = kecamatanValues.length < 2;
    $('yearField').hidden = yearValues.length < 2;
  }

  function filterKecamatan() {
    if (state.kecamatanCol === -1) return '';
    return $('kecamatanFilter').value;
  }

  function filterYear() {
    if (state.yearCol === -1) return '';
    return $('yearFilter').value;
  }

  /* ---------- Summary ---------- */

  function filteredRows() {
    return state.filtered.map(function (index) { return state.rows[index]; });
  }

  function renderSummary() {
    var host = $('summary');
    var rows = filteredRows();
    var total = state.rows.length;
    var years = yearStats(rows);
    var category = categoryColumn();
    var owner = findHeader([/^nama_pengusaha$/i, /^nama_pemilik$/i, /^nama_penguasaha$/i]);
    var desa = findKelurahanCol();
    var wilayahLabel = state.dataset.combined ? 'Kecamatan' : (desa !== -1 ? 'Kelurahan' : 'Kolom');
    var wilayahCol = state.dataset.combined ? headerIndex('kecamatan') : desa;

    var cards = [
      {
        label: 'Baris data',
        value: formatNumber(rows.length),
        hint: rows.length === total ? 'seluruh dataset' : 'dari ' + formatNumber(total) + ' baris'
      },
      {
        label: 'Rentang tahun',
        value: years || '\u2014',
        hint: years ? 'kolom tahun' : 'kolom tahun tidak tersedia'
      },
      {
        label: category !== -1 ? prettyHeader(state.headers[category]) : 'Pengusaha unik',
        value: formatNumber(category !== -1 ? distinctCount(rows, category) : distinctCount(rows, owner)),
        hint: category !== -1 ? 'kategori unik' : 'nama unik'
      },
      {
        label: wilayahLabel,
        value: formatNumber(wilayahCol !== -1 ? distinctCount(rows, wilayahCol) : state.headers.length),
        hint: wilayahCol !== -1 ? 'lihat daftar wilayah' : 'kolom pada dataset'
      }
    ];

    host.textContent = '';
    cards.forEach(function (card) {
      var article = document.createElement('article');
      article.className = 'stat';

      var label = document.createElement('p');
      label.className = 'stat-label';
      label.textContent = card.label;

      var value = document.createElement('p');
      value.className = 'stat-value';
      value.textContent = card.value;

      var hint = document.createElement('p');
      hint.className = 'stat-hint';
      hint.textContent = card.hint;

      article.appendChild(label);
      article.appendChild(value);
      article.appendChild(hint);
      host.appendChild(article);
    });
  }

  /* ---------- Wilayah names ---------- */

  function findKelurahanCol() {
    if (state.dataset.combined) return headerIndex('kelurahan');
    return findHeader([/^bps_desa_kelurahan$/i, /nama_desa_kelurahan$/i, /^kelurahan$/i, /^lokasi$/i]);
  }

  function buildChip(kind, name, count, enabled) {
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    if (!count) chip.classList.add('zero');
    chip.disabled = !enabled;
    chip.title = name + ': ' + formatNumber(count) + ' catatan';

    var label = document.createElement('span');
    label.textContent = name;

    var value = document.createElement('span');
    value.className = 'chip-count';
    value.textContent = formatNumber(count);

    chip.appendChild(label);
    chip.appendChild(value);

    if (enabled) {
      chip.addEventListener('click', function () {
        if (kind === 'kecamatan') {
          $('kecamatanFilter').value = name;
          applyFilter();
        } else {
          $('search').value = name;
          applyFilter();
        }
        $('tableScroll').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    return chip;
  }

  function countBy(rows, col) {
    var counts = {};
    if (col === -1) return counts;
    rows.forEach(function (row) {
      var value = normalize(row[col]);
      if (!value) return;
      counts[value] = (counts[value] || 0) + 1;
    });
    return counts;
  }

  function groupCounts(rows, col) {
    var groups = {};
    if (col === -1) return groups;
    rows.forEach(function (row) {
      var value = normalize(row[col]);
      if (!value) return;
      var key = value.toLowerCase();
      if (!groups[key]) groups[key] = { label: value, count: 0 };
      groups[key].count++;
    });
    return groups;
  }

  function renderWilayah() {
    var card = $('wilayahCard');
    var kecamatanCol = state.kecamatanCol;
    var desaCol = findKelurahanCol();

    if (kecamatanCol === -1 || desaCol === -1) {
      card.hidden = true;
      return;
    }
    card.hidden = false;

    var selected = filterKecamatan();
    var namesSource = selected
      ? state.rows.filter(function (row) { return normalize(row[kecamatanCol]) === selected; })
      : state.rows;

    var kecamatanNames = uniqueFrom(state.rows, kecamatanCol);
    var desaNames = uniqueFrom(namesSource, desaCol);

    var filtered = filteredRows();
    var kecamatanCounts = countBy(filtered, kecamatanCol);
    var desaCounts = countBy(filtered, desaCol);

    var chipsHost = $('kecamatanChips');
    chipsHost.textContent = '';
    kecamatanNames.slice().sort(function (a, b) {
      return (kecamatanCounts[b] || 0) - (kecamatanCounts[a] || 0) ||
        a.localeCompare(b, 'id', { sensitivity: 'base' });
    }).forEach(function (name) {
      chipsHost.appendChild(buildChip(
        'kecamatan',
        name,
        kecamatanCounts[name] || 0,
        !$('kecamatanField').hidden
      ));
    });

    var desaHost = $('kelurahanChips');
    desaHost.textContent = '';
    desaNames.slice().sort(function (a, b) {
      return (desaCounts[b] || 0) - (desaCounts[a] || 0) ||
        a.localeCompare(b, 'id', { sensitivity: 'base' });
    }).forEach(function (name) {
      desaHost.appendChild(buildChip('kelurahan', name, desaCounts[name] || 0, true));
    });

    var subtitle = kecamatanNames.length + ' kecamatan \u00b7 ' + desaNames.length + ' kelurahan';
    if (selected) subtitle += ' \u00b7 kelurahan di Kecamatan ' + selected;
    $('wilayahSub').textContent = subtitle;
  }

  function updateFilterControls() {
    var active = $('search').value.trim() || filterKecamatan() || filterYear();
    $('clearFilters').hidden = !active;
    $('showAllKelurahan').hidden = !filterKecamatan();
  }

  /* ---------- Charts ---------- */

  function svgNode(name, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function clearChart(host, message) {
    host.textContent = '';
    var text = document.createElement('p');
    text.className = 'chart-empty';
    text.textContent = message;
    host.appendChild(text);
  }

  function niceStep(value) {
    if (!(value > 0)) return 1;
    var power = Math.pow(10, Math.floor(Math.log10(value)));
    var ladder = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10];
    for (var i = 0; i < ladder.length; i++) {
      if (ladder[i] * power >= value) return ladder[i] * power;
    }
    return 10 * power;
  }

  function renderYearChart(rows) {
    var host = $('yearChart');
    var sub = $('yearChartSub');
    var col = headerIndex('tahun');

    if (col === -1) {
      sub.textContent = '';
      clearChart(host, 'Dataset ini tidak memiliki kolom tahun.');
      return;
    }

    var counts = countBy(rows, col);
    var items = Object.keys(counts).map(function (key) {
      return { label: key, value: counts[key] };
    }).sort(function (a, b) {
      var na = parseInt(a.label, 10);
      var nb = parseInt(b.label, 10);
      if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
      return a.label.localeCompare(b.label, 'id');
    });

    if (!items.length) {
      sub.textContent = '';
      clearChart(host, 'Tidak ada data untuk ditampilkan.');
      return;
    }

    sub.textContent = items.length + ' tahun \u00b7 ' + formatNumber(rows.length) + ' catatan';

    var narrow = isNarrowScreen();
    var W = narrow ? 380 : 720;
    var H = narrow ? 250 : 300;
    var padL = 46;
    var padR = narrow ? 10 : 14;
    var padT = narrow ? 22 : 26;
    var padB = narrow ? 34 : 40;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var max = Math.max.apply(null, items.map(function (item) { return item.value; }));
    var step = niceStep(max / 4);
    var yMax = step * 4;

    var svg = svgNode('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'img',
      'aria-label': 'Grafik jumlah catatan per tahun'
    });

    for (var t = 0; t <= 4; t++) {
      var value = step * t;
      var y = padT + plotH - (value / yMax) * plotH;
      svg.appendChild(svgNode('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'chart-grid' }));
      var tick = svgNode('text', { x: padL - 9, y: y + 4, class: 'chart-axis', 'text-anchor': 'end' });
      tick.textContent = formatNumber(value);
      svg.appendChild(tick);
    }

    var band = plotW / items.length;
    var barW = Math.min(56, band * 0.62);

    items.forEach(function (item, index) {
      var barH = (item.value / yMax) * plotH;
      var x = padL + band * index + (band - barW) / 2;
      var y = padT + plotH - barH;

      var bar = svgNode('rect', {
        x: x,
        y: y,
        width: barW,
        height: Math.max(barH, 1),
        rx: Math.min(3, barW / 2),
        class: 'chart-bar'
      });
      var title = svgNode('title', {});
      title.textContent = item.label + ': ' + formatNumber(item.value) + ' catatan';
      bar.appendChild(title);
      svg.appendChild(bar);

      if (items.length <= 14) {
        var valueLabel = svgNode('text', {
          x: x + barW / 2,
          y: y - 7,
          class: 'chart-value',
          'text-anchor': 'middle'
        });
        valueLabel.textContent = formatNumber(item.value);
        svg.appendChild(valueLabel);
      }

      var label = svgNode('text', {
        x: x + barW / 2,
        y: padT + plotH + 21,
        class: 'chart-axis chart-axis-x',
        'text-anchor': 'middle'
      });
      label.textContent = item.label;
      svg.appendChild(label);
    });

    svg.appendChild(svgNode('line', {
      x1: padL,
      y1: padT + plotH,
      x2: W - padR,
      y2: padT + plotH,
      class: 'chart-baseline'
    }));

    host.textContent = '';
    host.appendChild(svg);
  }

  function renderCategoryChart(rows) {
    var host = $('categoryChart');
    var title = $('categoryChartTitle');
    var sub = $('categoryChartSub');
    var col = categoryColumn();

    if (col === -1) {
      title.textContent = 'Kategori terbanyak';
      sub.textContent = '';
      clearChart(host, 'Dataset ini tidak memiliki kolom kategori.');
      return;
    }

    var fieldName = prettyHeader(state.headers[col]);
    var groups = groupCounts(rows, col);
    var all = Object.keys(groups).map(function (key) {
      return { label: groups[key].label, value: groups[key].count };
    }).sort(function (a, b) {
      return b.value - a.value || a.label.localeCompare(b.label, 'id');
    });

    if (!all.length) {
      title.textContent = fieldName;
      sub.textContent = '';
      clearChart(host, 'Tidak ada data untuk ditampilkan.');
      return;
    }

    var total = 0;
    rows.forEach(function (row) {
      if (normalize(row[col])) total++;
    });

    var max = all[0].value;

    title.textContent = fieldName;
    sub.textContent = formatNumber(all.length) + ' kategori \u00b7 persentase dari ' +
      formatNumber(total) + ' catatan \u00b7 gulir untuk melihat semua';

    host.textContent = '';
    host.setAttribute('role', 'list');
    host.setAttribute('aria-label', 'Daftar ' + fieldName + ' beserta persentasenya');
    var fragment = document.createDocumentFragment();

    all.forEach(function (item) {
      var percentage = total ? (item.value / total) * 100 : 0;
      var shareText = percentage > 0 && percentage < 0.1
        ? '<0,1%'
        : percentage.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%';

      var row = document.createElement('div');
      row.className = 'hbar';
      row.setAttribute('role', 'listitem');

      var label = document.createElement('span');
      label.className = 'hbar-label';
      label.textContent = item.label;
      label.title = item.label;

      var track = document.createElement('span');
      track.className = 'hbar-track';
      var fill = document.createElement('span');
      fill.className = 'hbar-fill';
      fill.style.width = Math.max(1, (item.value / max) * 100) + '%';
      track.appendChild(fill);

      var value = document.createElement('span');
      value.className = 'hbar-value';
      value.textContent = formatNumber(item.value);

      var share = document.createElement('span');
      share.className = 'hbar-share';
      share.textContent = shareText;

      row.title = item.label + ': ' + formatNumber(item.value) + ' catatan (' + shareText + ')';
      row.appendChild(label);
      row.appendChild(track);
      row.appendChild(value);
      row.appendChild(share);
      fragment.appendChild(row);
    });

    host.appendChild(fragment);
  }

  function trendRows() {
    var query = $('search').value.trim().toLowerCase();
    var kecamatan = filterKecamatan();

    return state.rows.filter(function (row) {
      if (kecamatan && state.kecamatanCol !== -1 && normalize(row[state.kecamatanCol]) !== kecamatan) {
        return false;
      }
      return matchesQuery(row, query);
    });
  }

  function seriesColor(index) {
    if (index < SERIES_COLORS.length) return SERIES_COLORS[index];
    return 'hsl(' + Math.round((index * 137.5) % 360) + ' 62% 42%)';
  }

  function populateTrendOptions() {
    var col = categoryColumn();
    var options = [];

    if (col !== -1) {
      var groups = groupCounts(state.rows, col);
      options = Object.keys(groups).map(function (key) {
        return { key: key, label: groups[key].label, count: groups[key].count };
      }).sort(function (a, b) {
        return b.count - a.count || a.label.localeCompare(b.label, 'id');
      });
    }

    state.trendOptions = options;
    state.trendSelection = options.slice(0, 5).map(function (option) { return option.key; });
    updateTrendCount();
    $('trendButton').disabled = options.length === 0;
  }

  function updateTrendCount() {
    $('trendCount').textContent = String(state.trendSelection.length);
  }

  function renderTrendList() {
    var list = $('trendList');
    var query = $('trendSearch').value.trim().toLowerCase();
    var fragment = document.createDocumentFragment();

    function addOption(key, label, count) {
      var option = document.createElement('label');
      option.className = 'column-option';

      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = state.trendSelection.indexOf(key) !== -1;
      checkbox.addEventListener('change', function () {
        var position = state.trendSelection.indexOf(key);
        if (checkbox.checked && position === -1) state.trendSelection.push(key);
        if (!checkbox.checked && position !== -1) state.trendSelection.splice(position, 1);
        updateTrendCount();
        renderTrendChart();
      });

      var text = document.createElement('span');
      text.textContent = label;

      var total = document.createElement('span');
      total.className = 'trend-option-count';
      total.textContent = formatNumber(count);

      option.appendChild(checkbox);
      option.appendChild(text);
      option.appendChild(total);
      fragment.appendChild(option);
    }

    var totalLabel = 'Semua kategori (total)';
    if (!query || totalLabel.toLowerCase().indexOf(query) !== -1) {
      addOption('__total__', totalLabel, state.rows.length);
    }

    state.trendOptions.forEach(function (option) {
      if (query && option.label.toLowerCase().indexOf(query) === -1) return;
      addOption(option.key, option.label, option.count);
    });

    list.textContent = '';
    if (!fragment.childNodes.length) {
      var empty = document.createElement('p');
      empty.className = 'chart-empty';
      empty.textContent = 'Tidak ada kategori yang cocok.';
      list.appendChild(empty);
      return;
    }

    list.appendChild(fragment);
  }

  function renderTrendChart() {
    var host = $('trendChart');
    var legend = $('trendLegend');
    var title = $('trendChartTitle');
    var sub = $('trendChartSub');
    var col = categoryColumn();
    var yearCol = headerIndex('tahun');

    legend.textContent = '';

    if (col === -1 || yearCol === -1) {
      title.textContent = 'Tren kategori';
      sub.textContent = '';
      clearChart(host, 'Dataset ini tidak memiliki kolom kategori dan tahun.');
      return;
    }

    var fieldName = prettyHeader(state.headers[col]);
    title.textContent = 'Tren ' + fieldName;

    var rows = trendRows();
    var years = yearValuesFrom(rows, yearCol);

    if (!rows.length || !years.length) {
      legend.textContent = '';
      sub.textContent = '';
      clearChart(host, 'Tidak ada data untuk filter ini.');
      return;
    }

    var groups = groupCounts(rows, col);
    var chosen = [];

    if (state.trendSelection.indexOf('__total__') !== -1) {
      chosen.push({ key: null, label: 'Semua kategori' });
    }

    state.trendOptions.forEach(function (option) {
      if (state.trendSelection.indexOf(option.key) !== -1) {
        chosen.push({ key: option.key, label: option.label });
      }
    });

    if (!chosen.length) {
      legend.textContent = '';
      sub.textContent = '';
      clearChart(host, 'Pilih minimal satu kategori pada menu Tampilkan.');
      return;
    }

    var counts = {};
    rows.forEach(function (row) {
      var year = normalize(row[yearCol]);
      var category = normalize(row[col]).toLowerCase();
      if (!year) return;
      if (!counts[year]) counts[year] = { total: 0, items: {} };
      counts[year].total++;
      if (category) counts[year].items[category] = (counts[year].items[category] || 0) + 1;
    });

    var series = chosen.map(function (entry, index) {
      return {
        label: entry.label,
        color: seriesColor(index),
        total: entry.key === null ? rows.length : (groups[entry.key] ? groups[entry.key].count : 0),
        values: years.map(function (year) {
          var bucket = counts[year];
          if (!bucket) return 0;
          return entry.key === null ? bucket.total : (bucket.items[entry.key] || 0);
        })
      };
    }).filter(function (entry) {
      return entry.total > 0;
    });

    if (!series.length) {
      sub.textContent = '';
      clearChart(host, 'Tidak ada data untuk kategori ini.');
      return;
    }

    var note = 'mengikuti filter lokasi & pencarian';
    if (filterYear()) note += ' \u00b7 semua tahun';
    sub.textContent = years.length + ' tahun \u00b7 ' + series.length + ' kategori \u00b7 ' + note;

    var narrow = isNarrowScreen();
    var W = narrow ? 400 : 960;
    var H = narrow ? 270 : 320;
    var padL = narrow ? 52 : 48;
    var padR = narrow ? 12 : 18;
    var padT = narrow ? 18 : 22;
    var padB = narrow ? 32 : 40;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var max = 0;
    series.forEach(function (entry) {
      entry.values.forEach(function (value) { if (value > max) max = value; });
    });
    var step = niceStep(Math.max(max, 1) / 4);
    var yMax = step * 4;

    var svg = svgNode('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'img',
      'aria-label': 'Grafik tren ' + fieldName + ' per tahun'
    });

    for (var t = 0; t <= 4; t++) {
      var value = step * t;
      var y = padT + plotH - (value / yMax) * plotH;
      svg.appendChild(svgNode('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'chart-grid' }));
      var tick = svgNode('text', { x: padL - 9, y: y + 4, class: 'chart-axis', 'text-anchor': 'end' });
      tick.textContent = formatNumber(value);
      svg.appendChild(tick);
    }

    function xFor(index) {
      if (years.length === 1) return padL + plotW / 2;
      return padL + (plotW * index) / (years.length - 1);
    }

    years.forEach(function (year, index) {
      var x = xFor(index);
      var label = svgNode('text', {
        x: x,
        y: padT + plotH + 21,
        class: 'chart-axis chart-axis-x',
        'text-anchor': 'middle'
      });
      label.textContent = year;
      svg.appendChild(label);
    });

    series.forEach(function (entry) {
      var points = [];

      entry.values.forEach(function (value, index) {
        var x = xFor(index);
        var y = padT + plotH - (value / yMax) * plotH;
        points.push({ x: x, y: y, value: value, year: years[index] });
      });

      if (points.length > 1) {
        var d = points.map(function (point, index) {
          return (index === 0 ? 'M' : 'L') + point.x.toFixed(1) + ' ' + point.y.toFixed(1);
        }).join(' ');
        svg.appendChild(svgNode('path', {
          d: d,
          fill: 'none',
          stroke: entry.color,
          'stroke-width': 2.2,
          'stroke-linejoin': 'round',
          'stroke-linecap': 'round'
        }));
      }

      points.forEach(function (point) {
        var circle = svgNode('circle', {
          cx: point.x,
          cy: point.y,
          r: 3.2,
          fill: entry.color,
          stroke: '#ffffff',
          'stroke-width': 1.4
        });
        var pointTitle = svgNode('title', {});
        pointTitle.textContent = entry.label + ' \u00b7 ' + point.year + ': ' + formatNumber(point.value);
        circle.appendChild(pointTitle);
        svg.appendChild(circle);
      });
    });

    host.textContent = '';
    host.appendChild(svg);

    series.forEach(function (entry) {
      var item = document.createElement('span');
      item.className = 'chart-legend-item';

      var dot = document.createElement('span');
      dot.className = 'chart-legend-dot';
      dot.style.background = entry.color;

      var text = document.createElement('span');
      text.textContent = entry.label;

      var value = document.createElement('span');
      value.className = 'chart-legend-value';
      value.textContent = formatNumber(entry.total);

      item.appendChild(dot);
      item.appendChild(text);
      item.appendChild(value);
      legend.appendChild(item);
    });
  }

  function renderCharts() {
    var rows = filteredRows();
    renderYearChart(rows);
    renderCategoryChart(rows);
    renderTrendChart();
  }

  /* ---------- Table ---------- */

  function applyFilter() {
    var query = $('search').value.trim().toLowerCase();
    var kecamatan = filterKecamatan();
    var year = filterYear();

    state.filtered = state.rows.reduce(function (acc, row, index) {
      if (kecamatan && state.kecamatanCol !== -1 && normalize(row[state.kecamatanCol]) !== kecamatan) return acc;
      if (year && state.yearCol !== -1 && normalize(row[state.yearCol]) !== year) return acc;
      if (!matchesQuery(row, query)) return acc;
      acc.push(index);
      return acc;
    }, []);

    if (state.sortCol !== null) sortFiltered();
    state.page = 1;
    renderSummary();
    renderWilayah();
    updateFilterControls();
    renderCharts();
    renderTable();
    renderMapSection(false);
  }

  function sortFiltered() {
    var col = state.sortCol;
    var dir = state.sortDir;

    state.filtered.sort(function (a, b) {
      var va = normalize(state.rows[a][col]);
      var vb = normalize(state.rows[b][col]);

      if (va === '' && vb === '') return 0;
      if (va === '') return 1;
      if (vb === '') return -1;

      if (NUMERIC.test(va) && NUMERIC.test(vb)) {
        var na = parseFloat(va.replace(',', '.'));
        var nb = parseFloat(vb.replace(',', '.'));
        if (!isNaN(na) && !isNaN(nb)) return (na - nb) * dir;
      }

      return va.localeCompare(vb, 'id', { numeric: true, sensitivity: 'base' }) * dir;
    });
  }

  function renderTable() {
    var thead = $('dataTable').querySelector('thead');
    var tbody = $('dataTable').querySelector('tbody');
    var cols = state.visibleCols;
    thead.textContent = '';
    tbody.textContent = '';

    $('tableMeta').textContent = cols.length + ' dari ' + state.headers.length + ' kolom \u00b7 ' +
      state.filtered.length.toLocaleString('id-ID') + ' baris';

    if (!cols.length) {
      var notice = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 1;
      cell.className = 'empty';
      cell.textContent = 'Pilih setidaknya satu kolom pada menu "Kolom".';
      notice.appendChild(cell);
      tbody.appendChild(notice);
      $('tableScroll').hidden = false;
      $('pager').hidden = true;
      return;
    }

    var headerRow = document.createElement('tr');
    cols.forEach(function (col) {
      var th = document.createElement('th');
      th.scope = 'col';
      if (state.numericCols[col]) th.classList.add('num');

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sort';
      button.textContent = prettyHeader(state.headers[col]);
      button.title = 'Urutkan menurut ' + prettyHeader(state.headers[col]) + ' (' + state.headers[col] + ')';

      if (state.sortCol === col) {
        th.classList.add('sorted');
        var arrow = document.createElement('span');
        arrow.className = 'arrow';
        arrow.textContent = state.sortDir === 1 ? '\u25b2' : '\u25bc';
        button.appendChild(arrow);
        th.setAttribute('aria-sort', state.sortDir === 1 ? 'ascending' : 'descending');
      }

      button.addEventListener('click', function () {
        if (state.sortCol === col) {
          state.sortDir = -state.sortDir;
        } else {
          state.sortCol = col;
          state.sortDir = 1;
        }
        sortFiltered();
        state.page = 1;
        renderTable();
      });

      th.appendChild(button);
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);

    var perPage = state.perPage;
    var pages = Math.max(1, Math.ceil(state.filtered.length / perPage));
    state.page = Math.min(Math.max(1, state.page), pages);

    var start = (state.page - 1) * perPage;
    var visible = state.filtered.slice(start, start + perPage);

    if (visible.length === 0) {
      var emptyRow = document.createElement('tr');
      var emptyCell = document.createElement('td');
      emptyCell.colSpan = cols.length;
      emptyCell.className = 'empty';
      emptyCell.textContent = state.rows.length === 0
        ? 'Tidak ada data.'
        : 'Tidak ada baris yang cocok dengan filter.';
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
    } else {
      visible.forEach(function (index) {
        var tr = document.createElement('tr');
        cols.forEach(function (col) {
          var td = document.createElement('td');
          var text = normalize(state.rows[index][col]);
          td.textContent = text;
          if (state.numericCols[col]) td.classList.add('num');
          if (text.length > 28) td.title = text;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }

    $('tableScroll').hidden = false;
    $('pager').hidden = false;

    var shownFrom = state.filtered.length === 0 ? 0 : start + 1;
    var shownTo = Math.min(start + perPage, state.filtered.length);
    $('pageInfo').textContent =
      'Menampilkan ' + shownFrom.toLocaleString('id-ID') + '\u2013' + shownTo.toLocaleString('id-ID') +
      ' dari ' + state.filtered.length.toLocaleString('id-ID') + ' baris (total ' +
      state.rows.length.toLocaleString('id-ID') + ')' +
      ' \u00b7 Halaman ' + state.page + ' / ' + pages;

    $('firstPage').disabled = state.page <= 1;
    $('prevPage').disabled = state.page <= 1;
    $('nextPage').disabled = state.page >= pages;
    $('lastPage').disabled = state.page >= pages;
  }

  function goToPage(page) {
    state.page = page;
    renderTable();
    $('tableScroll').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Map ---------- */

  function setMapStatus(message, isError) {
    var status = $('mapStatus');
    status.hidden = !message;
    status.textContent = message || '';
    status.classList.toggle('error', Boolean(isError));
  }

  function loadMapLibre() {
    return new Promise(function (resolve, reject) {
      if (window.maplibregl) {
        resolve();
        return;
      }

      if (!document.getElementById('maplibre-css')) {
        var link = document.createElement('link');
        link.id = 'maplibre-css';
        link.rel = 'stylesheet';
        link.href = MAPLIBRE_CSS;
        document.head.appendChild(link);
      }

      var timer = setTimeout(function () {
        reject(new Error('waktu tunggu habis'));
      }, 25000);

      function settle(error) {
        clearTimeout(timer);
        if (error) reject(error);
        else resolve();
      }

      var existing = document.getElementById('maplibre-js');
      if (existing) {
        existing.addEventListener('load', function () { settle(window.maplibregl ? null : new Error('pustaka tidak tersedia')); });
        existing.addEventListener('error', function () { settle(new Error('gagal mengunduh MapLibre')); });
        return;
      }

      var script = document.createElement('script');
      script.id = 'maplibre-js';
      script.src = MAPLIBRE_JS;
      script.async = true;
      script.onload = function () {
        settle(window.maplibregl ? null : new Error('pustaka tidak tersedia'));
      };
      script.onerror = function () {
        settle(new Error('gagal mengunduh MapLibre'));
      };
      document.head.appendChild(script);
    });
  }

  function findKecamatanDataset(label) {
    for (var i = 0; i < DATASETS.length; i++) {
      if (DATASETS[i].group === KECAMATAN && DATASETS[i].label === label) return DATASETS[i];
    }
    return null;
  }

  function mapContextAvailable() {
    if (!state.dataset) return false;
    if (state.dataset.combined) return state.kecamatanCol !== -1;
    return state.dataset.group === KECAMATAN && Boolean(COORDS[state.dataset.label]);
  }

  function mapPoints() {
    if (!mapContextAvailable()) return [];

    if (!state.dataset.combined) {
      return [{
        label: state.dataset.label,
        count: state.filtered.length,
        dataset: state.dataset,
        dim: false
      }];
    }

    var query = $('search').value.trim().toLowerCase();
    var year = filterYear();
    var selected = filterKecamatan();
    var counts = {};

    state.rows.forEach(function (row) {
      if (year && state.yearCol !== -1 && normalize(row[state.yearCol]) !== year) return;
      if (!matchesQuery(row, query)) return;

      var name = normalize(row[state.kecamatanCol]);
      if (!name) return;
      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.keys(counts).filter(function (name) {
      return counts[name] > 0;
    }).map(function (name) {
      return {
        label: name,
        count: counts[name],
        dataset: findKecamatanDataset(name),
        dim: Boolean(selected && selected !== name)
      };
    }).sort(function (a, b) {
      return b.count - a.count;
    });
  }

  function mapFeatures(points) {
    return {
      type: 'FeatureCollection',
      features: points.filter(function (point) {
        return COORDS[point.label];
      }).map(function (point) {
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: COORDS[point.label] },
          properties: {
            label: point.label,
            count: point.count,
            dim: point.dim
          }
        };
      })
    };
  }

  function radiusStops(max) {
    var anchors = [0.02, 0.25, 0.6, 1];
    var radii = [5, 10, 17, 26];
    var stops = [];
    anchors.forEach(function (anchor, index) {
      var count = Math.round(max * anchor);
      if (stops.length) {
        var previous = stops[stops.length - 2];
        if (count <= previous) count = previous + 1;
      }
      stops.push(count, radii[index]);
    });
    return stops;
  }

  function radiusFor(stops, count) {
    if (count <= stops[0]) return stops[1];
    for (var i = 2; i < stops.length; i += 2) {
      if (count <= stops[i]) {
        var x0 = stops[i - 2];
        var y0 = stops[i - 1];
        var x1 = stops[i];
        var y1 = stops[i + 1];
        return y0 + (y1 - y0) * ((count - x0) / (x1 - x0));
      }
    }
    return stops[stops.length - 1];
  }

  function renderMapLegend(max, stops) {
    var host = $('mapLegend');
    host.textContent = '';

    if (!max) {
      host.textContent = 'Tidak ada catatan pada filter ini.';
      return;
    }

    var values = [Math.round(max * 0.25), Math.round(max * 0.6), max].filter(function (value, index, list) {
      return value > 0 && list.indexOf(value) === index;
    });

    var title = document.createElement('span');
    title.className = 'legend-title';
    title.textContent = 'Jumlah catatan';
    host.appendChild(title);

    values.forEach(function (value) {
      var row = document.createElement('span');
      row.className = 'legend-row';
      var dot = document.createElement('span');
      dot.className = 'legend-dot';
      var size = radiusFor(stops, value) * 2;
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      var label = document.createElement('span');
      label.textContent = formatNumber(value);
      row.appendChild(dot);
      row.appendChild(label);
      host.appendChild(row);
    });
  }

  function makePopupContent(point) {
    var content = document.createElement('div');
    content.className = 'map-popup';

    var title = document.createElement('strong');
    title.textContent = point.label;

    var count = document.createElement('p');
    count.textContent = formatNumber(point.count) + ' catatan' +
      (state.dataset.combined ? ' pada filter tahun & pencarian' : ' pada filter aktif');

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'popup-button';
    button.textContent = state.dataset.combined ? 'Filter kecamatan ini' : 'Lihat tabel';
    button.addEventListener('click', function () {
      if (state.dataset.combined) {
        $('kecamatanFilter').value = point.label;
        applyFilter();
      }
      $('tableScroll').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    content.appendChild(title);
    content.appendChild(count);
    content.appendChild(button);
    return content;
  }

  function applyMapData(points, refit) {
    if (!state.map || state.mapState !== 'ready') return;

    var source = state.map.getSource('kecamatan');
    if (source) source.setData(mapFeatures(points));

    var max = 0;
    points.forEach(function (point) {
      if (point.count > max) max = point.count;
    });

    var stops = radiusStops(Math.max(max, 1));

    if (state.map.getLayer('kecamatan-circles')) {
      state.map.setPaintProperty('kecamatan-circles', 'circle-radius',
        ['interpolate', ['linear'], ['get', 'count']].concat(stops));
    }

    renderMapLegend(max, stops);

    if (!refit) return;

    if (state.dataset.combined) {
      var bounds = new window.maplibregl.LngLatBounds();
      Object.keys(COORDS).forEach(function (label) { bounds.extend(COORDS[label]); });
      state.map.fitBounds(bounds, { padding: 55, maxZoom: 12.2, duration: 0 });
    } else if (COORDS[state.dataset.label]) {
      state.map.setCenter(COORDS[state.dataset.label]);
      state.map.setZoom(12.7);
    }
  }

  function renderMapSection(refit) {
    var card = $('mapCard');
    var available = mapContextAvailable();
    card.hidden = !available;
    if (!available) return;

    $('mapDesc').textContent = state.dataset.combined
      ? 'Total catatan per kecamatan untuk tahun dan pencarian aktif; kecamatan terpilih disorot. Klik gelembung untuk memfilter tabel.'
      : 'Catatan Kecamatan ' + state.dataset.label + ' pada filter yang aktif.';

    if (state.mapState === 'ready') applyMapData(mapPoints(), refit);
  }

  function initMap(points) {
    if (!window.maplibregl) throw new Error('pustaka peta tidak tersedia');
    if (!points.length) throw new Error('tidak ada catatan pada filter saat ini');

    $('mapWrap').hidden = false;

    var map = new window.maplibregl.Map({
      container: 'map',
      style: MAP_STYLE,
      center: BANDUNG_CENTER,
      zoom: 11.2,
      attributionControl: {
        compact: true,
        customAttribution: '\u00a9 OpenFreeMap \u00b7 \u00a9 OpenMapTiles \u00b7 \u00a9 OpenStreetMap contributors'
      }
    });
    state.map = map;

    map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('error', function (event) {
      if (state.mapState !== 'loading') return;
      var message = event && event.error ? event.error.message : 'kesalahan tidak diketahui';
      setMapStatus('Peta belum selesai dimuat: ' + message + '. Grafik dan tabel tetap dapat digunakan.', true);
    });

    map.on('load', function () {
      var geojson = mapFeatures(points);
      var max = 0;
      points.forEach(function (point) { if (point.count > max) max = point.count; });

      map.addSource('kecamatan', { type: 'geojson', data: geojson });

      map.addLayer({
        id: 'kecamatan-circles',
        type: 'circle',
        source: 'kecamatan',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'count']].concat(radiusStops(Math.max(max, 1))),
          'circle-color': ['case', ['==', ['get', 'dim'], true], '#94a3b8', '#0f766e'],
          'circle-opacity': ['case', ['==', ['get', 'dim'], true], 0.4, 0.75],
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
          'text-offset': [0, 1.3],
          'text-optional': true
        },
        paint: {
          'text-color': ['case', ['==', ['get', 'dim'], true], '#94a3b8', '#1b2733'],
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.2
        }
      });

      map.on('click', 'kecamatan-circles', function (event) {
        var feature = event.features[0];
        var point = null;
        points.some(function (candidate) {
          if (candidate.label === feature.properties.label) {
            point = candidate;
            return true;
          }
          return false;
        });
        if (!point) return;

        new window.maplibregl.Popup({ offset: 14, closeButton: true, maxWidth: '250px' })
          .setLngLat(feature.geometry.coordinates)
          .setDOMContent(makePopupContent(point))
          .addTo(map);
      });

      map.on('mouseenter', 'kecamatan-circles', function () {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'kecamatan-circles', function () {
        map.getCanvas().style.cursor = '';
      });

      state.mapState = 'ready';
      $('loadMapButton').hidden = true;
      setMapStatus(null);
      applyMapData(points, true);
    });
  }

  function loadMap() {
    if (state.mapState === 'loading' || state.mapState === 'ready') return;

    state.mapState = 'loading';
    var button = $('loadMapButton');
    button.disabled = true;
    button.textContent = 'Memuat\u2026';
    setMapStatus('Memuat pustaka peta\u2026');

    var points = mapPoints();
    if (!points.length) {
      state.mapState = 'idle';
      button.disabled = false;
      button.textContent = 'Tampilkan peta';
      setMapStatus('Tidak ada catatan pada filter saat ini.', true);
      return;
    }

    loadMapLibre()
      .then(function () {
        initMap(points);
      })
      .catch(function (error) {
        state.mapState = 'error';
        button.disabled = false;
        button.textContent = 'Coba lagi';
        setMapStatus('Peta gagal dimuat: ' + error.message + '. Grafik dan tabel tetap dapat digunakan.', true);
      });
  }

  /* ---------- Events ---------- */

  function bindColumnDropdown() {
    var dropdown = $('columnDropdown');
    var button = $('columnButton');
    var panel = $('columnPanel');

    function close() {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      var willOpen = panel.hidden;
      panel.hidden = !willOpen;
      button.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('click', function (event) {
      if (!panel.hidden && !dropdown.contains(event.target)) close();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !panel.hidden) {
        close();
        button.focus();
      }
    });

    $('columnsAll').addEventListener('click', function () {
      state.visibleCols = state.headers.map(function (_, index) { return index; });
      saveColumnPrefs();
      renderColumnList();
      updateColumnControls();
      renderTable();
    });

    $('columnsDefault').addEventListener('click', function () {
      state.visibleCols = defaultColumns();
      saveColumnPrefs();
      renderColumnList();
      updateColumnControls();
      renderTable();
    });
  }

  function bindTrendPicker() {
    var dropdown = $('trendDropdown');
    var button = $('trendButton');
    var panel = $('trendPanel');
    var search = $('trendSearch');

    function close() {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      var willOpen = panel.hidden;
      panel.hidden = !willOpen;
      button.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        renderTrendList();
        search.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (!panel.hidden && !dropdown.contains(event.target)) close();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !panel.hidden) {
        close();
        button.focus();
      }
    });

    search.addEventListener('input', renderTrendList);

    $('trendTop').addEventListener('click', function () {
      state.trendSelection = state.trendOptions.slice(0, 5).map(function (option) { return option.key; });
      updateTrendCount();
      renderTrendList();
      renderTrendChart();
    });

    $('trendNone').addEventListener('click', function () {
      state.trendSelection = [];
      updateTrendCount();
      renderTrendList();
      renderTrendChart();
    });
  }

  function bindEvents() {
    var search = $('search');
    var timer = null;

    search.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(applyFilter, 150);
    });

    $('perPage').addEventListener('change', function (event) {
      state.perPage = Number(event.target.value);
      state.page = 1;
      renderTable();
    });

    $('kecamatanFilter').addEventListener('change', applyFilter);
    $('yearFilter').addEventListener('change', applyFilter);

    $('clearFilters').addEventListener('click', function () {
      $('search').value = '';
      if (state.kecamatanCol !== -1) $('kecamatanFilter').value = '';
      if (state.yearCol !== -1) $('yearFilter').value = '';
      applyFilter();
    });

    $('showAllKelurahan').addEventListener('click', function () {
      if (state.kecamatanCol !== -1) $('kecamatanFilter').value = '';
      applyFilter();
    });

    var lastNarrow = isNarrowScreen();
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var narrow = isNarrowScreen();
        if (narrow === lastNarrow) return;
        lastNarrow = narrow;
        if (state.rows.length) renderCharts();
      }, 200);
    });

    $('firstPage').addEventListener('click', function () { goToPage(1); });
    $('prevPage').addEventListener('click', function () { goToPage(state.page - 1); });
    $('nextPage').addEventListener('click', function () { goToPage(state.page + 1); });
    $('lastPage').addEventListener('click', function () {
      goToPage(Math.max(1, Math.ceil(state.filtered.length / state.perPage)));
    });

    $('loadMapButton').addEventListener('click', loadMap);
  }

  buildDatasetSelect();
  bindColumnDropdown();
  bindTrendPicker();
  bindEvents();
  state.perPage = Number($('perPage').value);
  load(DATASETS[0]);

  if (location.hash === '#peta') {
    loadMap();
  }
})();
