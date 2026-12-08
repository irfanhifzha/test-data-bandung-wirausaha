/* Data wirausaha Kota Bandung - CSV explorer. */
(function () {
  'use strict';

  var KECAMATAN = 'Wirausaha baru per kecamatan';
  var SUB = 'Data turunan';

  var DATASETS = [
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

  var HEADER_LABELS = { id: 'ID', bps: 'BPS', wub: 'WUB' };

  var state = {
    dataset: null,
    headers: [],
    rows: [],
    filtered: [],
    page: 1,
    perPage: 50,
    sortCol: null,
    sortDir: 1
  };

  function $(id) {
    return document.getElementById(id);
  }

  function normalize(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function prettyHeader(name) {
    return normalize(name).split('_').map(function (word) {
      return HEADER_LABELS[word.toLowerCase()] || (word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    }).join(' ');
  }

  function metadataPath(csvPath) {
    return csvPath.replace('/csv/', '/metadata/').replace(/\.csv$/, '_metadata.pdf');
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

  function load(dataset) {
    state.dataset = dataset;
    state.page = 1;
    state.sortCol = null;
    state.sortDir = 1;
    state.headers = [];
    state.rows = [];
    state.filtered = [];

    $('search').value = '';
    $('tableScroll').hidden = true;
    $('pager').hidden = true;
    $('datasetInfo').innerHTML = '';
    setStatus('Memuat data\u2026', false);

    var url = 'docs/data/' + dataset.path;

    $('rawLink').href = url;
    $('rawLink').textContent = dataset.path.split('/').pop();
    $('metaLink').href = metadataPath(url);

    fetch(url)
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.text();
      })
      .then(function (text) {
        var parsed = parseCSV(text);
        if (parsed.length < 2) throw new Error('Berkas CSV tidak berisi data.');

        state.headers = parsed[0].map(function (h) { return normalize(h); });
        state.rows = parsed.slice(1).map(function (row) {
          return state.headers.map(function (_, i) { return row[i] == null ? '' : row[i]; });
        });

        renderInfo();
        applyFilter();
        setStatus(null, false);
      })
      .catch(function (error) {
        var hint = location.protocol === 'file:'
          ? 'Buka halaman ini lewat web server lokal (mis. "python -m http.server" di folder docs), lalu muat ulang.'
          : 'Pastikan berkas CSV tersedia di folder docs/data.';
        setStatus('Gagal memuat ' + dataset.path + ' (' + error.message + '). ' + hint, true);
      });
  }

  function renderInfo() {
    var info = $('datasetInfo');
    info.innerHTML = '';

    var name = document.createElement('h2');
    name.textContent = state.dataset.label;

    var stats = document.createElement('div');
    stats.className = 'stats';

    var years = yearRange();
    var chips = [
      state.rows.length.toLocaleString('id-ID') + ' baris',
      state.headers.length + ' kolom',
      years ? 'Tahun ' + years : null
    ].filter(Boolean);

    chips.forEach(function (text) {
      var chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = text;
      stats.appendChild(chip);
    });

    info.appendChild(name);
    info.appendChild(stats);
  }

  function yearRange() {
    var col = state.headers.findIndex(function (h) { return h.toLowerCase() === 'tahun'; });
    if (col === -1) return null;

    var min = Infinity;
    var max = -Infinity;
    state.rows.forEach(function (row) {
      var year = parseInt(normalize(row[col]), 10);
      if (!isNaN(year)) {
        min = Math.min(min, year);
        max = Math.max(max, year);
      }
    });

    if (min === Infinity) return null;
    return min === max ? String(min) : min + '\u2013' + max;
  }

  function applyFilter() {
    var query = $('search').value.trim().toLowerCase();

    state.filtered = state.rows.reduce(function (acc, row, index) {
      if (!query) {
        acc.push(index);
        return acc;
      }
      var match = row.some(function (cell) {
        return normalize(cell).toLowerCase().indexOf(query) !== -1;
      });
      if (match) acc.push(index);
      return acc;
    }, []);

    if (state.sortCol !== null) sortFiltered();
    state.page = 1;
    render();
  }

  function sortFiltered() {
    var col = state.sortCol;
    var dir = state.sortDir;
    var numeric = /^-?[\d.,]+$/;

    state.filtered.sort(function (a, b) {
      var va = normalize(state.rows[a][col]);
      var vb = normalize(state.rows[b][col]);

      if (va === '' && vb === '') return 0;
      if (va === '') return 1;
      if (vb === '') return -1;

      if (numeric.test(va) && numeric.test(vb)) {
        var na = parseFloat(va.replace(',', '.'));
        var nb = parseFloat(vb.replace(',', '.'));
        if (!isNaN(na) && !isNaN(nb)) return (na - nb) * dir;
      }

      return va.localeCompare(vb, 'id', { numeric: true, sensitivity: 'base' }) * dir;
    });
  }

  function render() {
    var thead = $('dataTable').querySelector('thead');
    var tbody = $('dataTable').querySelector('tbody');
    thead.innerHTML = '';
    tbody.innerHTML = '';

    var headerRow = document.createElement('tr');
    state.headers.forEach(function (header, col) {
      var th = document.createElement('th');
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sort';
      button.textContent = prettyHeader(header);
      button.title = 'Urutkan menurut ' + prettyHeader(header);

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
        render();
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
      emptyCell.colSpan = state.headers.length;
      emptyCell.className = 'empty';
      emptyCell.textContent = state.rows.length === 0
        ? 'Tidak ada data.'
        : 'Tidak ada baris yang cocok dengan pencarian.';
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
    } else {
      visible.forEach(function (index) {
        var tr = document.createElement('tr');
        state.rows[index].forEach(function (cell) {
          var td = document.createElement('td');
          td.textContent = normalize(cell);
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
    render();
    $('tableScroll').scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      render();
    });

    $('firstPage').addEventListener('click', function () { goToPage(1); });
    $('prevPage').addEventListener('click', function () { goToPage(state.page - 1); });
    $('nextPage').addEventListener('click', function () { goToPage(state.page + 1); });
    $('lastPage').addEventListener('click', function () {
      goToPage(Math.max(1, Math.ceil(state.filtered.length / state.perPage)));
    });
  }

  buildDatasetSelect();
  bindEvents();
  state.perPage = Number($('perPage').value);
  load(DATASETS[0]);
})();
