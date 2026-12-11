#!/usr/bin/env python3
"""
Compile, normalize, and deduplicate raw Open Data Kota Bandung CSVs
into compact JSON bundles under docs/data/compiled/ for fast client loading.
"""

import collections
import csv
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "docs", "data")
OUT_DIR = os.path.join(DATA_DIR, "compiled")

KECAMATAN_FILES = [
    ("Andir", "main/csv/wirausaha_baru_di_kecamatan_andir_kota_bandung_2.csv"),
    ("Antapani", "main/csv/wirausaha_baru_di_kecamatan_antapani_kota_bandung_2.csv"),
    ("Arcamanik", "main/csv/wirausaha_baru_di_kecamatan_arcamanik_kota_bandung.csv"),
    ("Astanaanyar", "main/csv/wirausaha_baru_di_kecamatan_astanaanyar_kota_bandung_2.csv"),
    ("Babakan Ciparay", "main/csv/wirausaha_baru_di_kecamatan_babakan_ciparay_kota_bandung.csv"),
    ("Bandung Kidul", "main/csv/wirausaha_baru_di_kecamatan_bandung_kidul_kota_band_1.csv"),
    ("Bandung Kulon", "main/csv/wirausaha_baru_di_kecamatan_bandung_kulon_kota_band_1.csv"),
    ("Batununggal", "main/csv/wirausaha_baru_di_kecamatan_batununggal_kota_bandung.csv"),
    ("Bojongloa Kaler", "main/csv/wirausaha_baru_di_kecamatan_bojongloa_kaler_kota_ba_3.csv"),
    ("Bojongloa Kidul", "main/csv/wirausaha_baru_di_kecamatan_bojongloa_kidul_kota_ba_1.csv"),
    ("Buahbatu", "main/csv/wirausaha_baru_di_kecamatan_buahbatu_kota_bandung_4.csv"),
    ("Cibeunying Kaler", "main/csv/wirausaha_baru_di_kecamatan_cibeunying_kaler_kota_bandung.csv"),
    ("Cibeunying Kidul", "main/csv/wirausaha_baru_di_kecamatan_cibeunying_kidul_kota_b_1.csv"),
    ("Cibiru", "main/csv/wirausaha_baru_di_kecamatan_cibiru_kota_bandung_2.csv"),
    ("Cicendo", "main/csv/wirausaha_baru_di_kecamatan_cicendo_kota_bandung_3.csv"),
    ("Cidadap", "main/csv/wirausaha_baru_di_kecamatan_cidadap_kota_bandung_2.csv"),
    ("Coblong", "main/csv/wirausaha_baru_di_kecamatan_coblong_kota_bandung_1.csv"),
    ("Kiaracondong", "main/csv/wirausaha_baru_di_kecamatan_kiaracondong_kota_bandu_1.csv"),
    ("Lengkong", "main/csv/wirausaha_baru_di_kecamatan_lengkong_kota_bandung_3.csv"),
    ("Mandalajati", "main/csv/wirausaha_baru_di_kecamatan_mandalajati_kota_bandun_2.csv"),
    ("Panyileukan", "main/csv/wirausaha_baru_di_kecamatan_panyileukan_kota_bandun_1.csv"),
    ("Rancasari", "main/csv/wirausaha_baru_di_kecamatan_rancasari_kota_bandung_1.csv"),
    ("Sukajadi", "main/csv/wirausaha_baru_di_kecamatan_sukajadi_kota_bandung.csv"),
    ("Sukasari", "main/csv/wirausaha_baru_di_kecamatan_sukasari_kota_bandung_2.csv"),
    ("Sumur Bandung", "main/csv/wirausaha_baru_di_kecamatan_sumur_bandung_kota_bandun.csv"),
    ("Ujungberung", "main/csv/wirausaha_baru_di_kecamatan_ujungberung_kota_bandung_2.csv"),
]

COORDS = {
    "Andir": [107.5764, -6.9170],
    "Antapani": [107.6608, -6.9138],
    "Arcamanik": [107.6759, -6.9276],
    "Astanaanyar": [107.6006, -6.9389],
    "Babakan Ciparay": [107.5775, -6.9440],
    "Bandung Kidul": [107.6290, -6.9594],
    "Bandung Kulon": [107.5615, -6.9280],
    "Batununggal": [107.6326, -6.9263],
    "Bojongloa Kaler": [107.5853, -6.9272],
    "Bojongloa Kidul": [107.5900, -6.9453],
    "Buahbatu": [107.6320, -6.9488],
    "Cibeunying Kaler": [107.6260, -6.8910],
    "Cibeunying Kidul": [107.6340, -6.9010],
    "Cibiru": [107.7183, -6.9272],
    "Cicendo": [107.5880, -6.9090],
    "Cidadap": [107.6070, -6.8640],
    "Coblong": [107.6170, -6.8880],
    "Kiaracondong": [107.6430, -6.9270],
    "Lengkong": [107.6230, -6.9330],
    "Mandalajati": [107.6760, -6.9080],
    "Panyileukan": [107.7030, -6.9410],
    "Rancasari": [107.6730, -6.9500],
    "Sukajadi": [107.5930, -6.8970],
    "Sukasari": [107.5900, -6.8780],
    "Sumur Bandung": [107.6120, -6.9170],
    "Ujungberung": [107.7010, -6.9070],
}

KELURAHAN_CANONICAL = {
    "DUNGUSCARIANG": "Dungus Cariang",
    "KARANGANYAR": "Karang Anyar",
    "MEKARWANGI": "Mekarwangi",
    "JATISARI": "Jatisari",
    "PASIRKALIKI": "Pasirkaliki",
    "LEBAKGEDE": "Lebakgede",
    "SADANGSERANG": "Sadangserang",
    "BABAKANSARI": "Babakansari",
    "MEKARMULYA": "Mekarmulya",
    "PASIRWANGI": "Pasirwangi",
}

SECTOR_RULES = [
    ("Tidak Tercatat", re.compile(r"^($|0|-+|N/A|NA|TIDAK ADA|BELUM ADA|LAIN\s*-?\s*LAIN|LAINNYA|DLL)$")),
    ("Kuliner dan F&B", re.compile(r"(KULINER|MAMIN|MAKAN|MINUM|KUE|ROTI|CAKE|BAKERY|CATERING|KATERING|BAKSO|BASO|MIE|MI |SOTO|SATE|SEBLAK|GORENG|AYAM|IKAN|LELE|DAGING|SAPI|KOPI|COFFEE|CAFE|KAFE|TEH|SUSU|YOGHURT|YOGURT|JUS|ES |BOBA|THAI TEA|CENDOL|WARUNG NASI|RUMAH MAKAN|RM |WARTUG|WARTEG|BUBUR|LONTONG|KUPAT|NASI |NASGOR|PECEL|GADO|BATAGOR|SIOMAY|CILOK|CIMOL|CIRENG|CILOR|MARTABAK|TERANG BULAN|PISANG|KERUPUK|KRUPUK|KERIPIK|KRIPIK|SNACK|JAJAN|CAMILAN|CEMILAN|TEMPE|TAHU|ONCOM|BUMBU|SAMBAL|SAOS|MADU|GULA|DONAT|BROWNIES|PASTRY|PUDING|DIMSUM|SUSHI|RAMEN|BENTO|TAKOYAKI|BURGER|PIZZA|STEAK|GEPREK|PENYET|RENDANG|OPOR|GULAI|SOP|TAOGE|SAYUR|BUAH|SEMBAKO DAN MAKANAN|OLAHAN|BOGA|PAKAN|FROZEN|SOSIS|NUGGET|PENTOL|RICE|CHICKEN|BEBEK|PEPES|REMPEYEK|PEYEK|SUMPIA|PASTEL|RISOL|LUMPIA|LUMPIAH|BOLU|NASTAR|KASTENGEL|CHEESE|COKLAT|COKELAT|PERMEN|MANISAN|ASINAN|RUJAK|LOTIS|GETUK|MOCHI|WAFFLE|CREPES|PANCAKE|TOAST|SANDWICH|KEBAB|KANTIN|MASAKAN|LOTEK|JAHE SEDUH|ONDE|SEKOTENG|SISTIK|AIR MINERAL|AIR ISI ULANG)")),
    ("Fashion & Konveksi", re.compile(r"(FASHION|FASION|KONVEKSI|KONFEKSI|KONPEKSI|JAHIT|PENJAHIT|MENJAHIT|PAKAIAN|BAJU|KAOS|KEMEJA|CELANA|ROK|GAMIS|HIJAB|JILBAB|KERUDUNG|MUKENA|BUSANA|BUTIK|BOUTIQUE|DISTRO|TEKSTIL|TEXTILE|BENANG|KAIN|BATIK|BORDIR|SABLON|RAJUT|GARMENT|GARMEN|HOODIE|JAKET|SWEATER|DRESS|KEBAYA|SERAGAM|TOPI|TAS |TAS$|DOMPET|MODISTE|TAILOR|SANDANG)")),
    ("Kerajinan & Alas Kaki", re.compile(r"(SEPATU|SANDAL|SENDAL|ALAS KAKI|SOL |HANDYCRAFT|HANDICRAFT|HANDYCAFT|KERAJINAN|CRAFT|ANYAMAN|BAMBU|ROTAN|KAYU|MEBEL|FURNITURE|FURNITUR|UKIR|SOUVENIR|SUVENIR|AKSESORIS|AKSESORIA|PERNAK|MANIK|BONEKA|BUNGA HIAS|RESIN|GERABAH|KERAMIK|KULIT|KEMASAN|PACKAGING|KARDUS|BOX|BINGKAI|PIGURA|DEKORASI|PENGRAJIN|ANGKLUNG)")),
    ("Teknologi & Kreatif", re.compile(r"(TEKNOLOGI|INFORMASI|KOMPUTER|LAPTOP|SOFTWARE|APLIKASI|WEB|DIGITAL|ONLINE|INTERNET|DESIGN|DESAIN|GRAFIS|FOTO|FOTOGRAFI|VIDEO|ANIMASI|START\s*UP|STARTUP|IT |ELEKTRONIK|HP|HANDPHONE|GADGET|PULSA|KONTER|COUNTER|VOUCHER|SERVIS HP|SERVICE HP|PERCETAKAN|PRINT|FOTOCOPY|FOTOKOPI|ATK|MEDIA|KONTEN|WARNET)")),
    ("Perdagangan & Warung", re.compile(r"(PERDAGANG|PERDAGAG|DAGANG|WARUNG|KELONTONG|KLONTONG|SEMBAKO|TOKO|KIOS|STORE|JUAL|BERJUALAN|PEDAGANG|NIAGA|GROSIR|ECERAN|RETAIL|MINIMARKET|MART|AGEN|DISTRIBUTOR|RESELLER|SUPPLIER|MARKET|PASAR|BERAS|TELUR|GAS|LPG|ELPIJI|GALON|AIR MINUM|ROKOK|BENSIN|PERTAMINI|POM MINI|OLSHOP|E-COMMERCE|BARANG|UMUM|TUPPERWARE|KOSMETIK|RONGSOK)")),
    ("Jasa & Keterampilan", re.compile(r"(JASA|LAUNDRY|LONDRY|LOUNDRY|CUCI|STEAM|BENGKEL|LAS|OTOMOTIF|MOTOR|MOBIL|SALON|BARBER|CUKUR|PANGKAS|RIAS|MAKEUP|MUA|SPA|PIJAT|REFLEKSI|TERAPI|KESEHATAN|OBAT|HERBAL|APOTEK|APOTIK|KLINIK|KONTRAKAN|KOST|KOSAN|SEWA|RENTAL|TRAVEL|TOUR|UMROH|ANGKUT|EKSPEDISI|KURIR|OJEK|OJEG|DELIVERY|REPARASI|SERVIS|SERVICE|AC|LISTRIK|TUKANG|BANGUNAN|RENOVASI|KONTRAKTOR|CLEANING|KEBERSIHAN|BIMBEL|KURSUS|LES |PENDIDIKAN|EVENT|EO|WO|DEKOR|TENDA|HIBURAN|MUSIK|SOUND|KOPERASI|KEUANGAN|BRILINK|AGEN BANK|ASURANSI|TAMBAL BAN|PARKIR|ARTIS|SENI)")),
]


def clean_ws(value):
    return " ".join(str(value or "").split())


def title_case(value):
    s = clean_ws(value)
    if not s:
        return ""
    return " ".join(w[:1].upper() + w[1:].lower() for w in s.split(" "))


def normalize_kelurahan(value):
    raw = clean_ws(value)
    if not raw:
        return ""
    compact = raw.replace(" ", "").upper()
    if compact in KELURAHAN_CANONICAL:
        return KELURAHAN_CANONICAL[compact]
    return title_case(raw)


def normalize_jenis(value):
    raw = clean_ws(value)
    upper = raw.upper()
    if upper in ("", "0", "-", "--", "N/A", "NA", "TIDAK ADA", "BELUM ADA"):
        return "Tidak tercatat"
    if upper == "PERDAGAGANAGN":
        return "Perdagangan"
    if upper in ("HANDICRAFT", "HANDYCAFT", "HANDYCRAFT"):
        return "Handicraft"
    if upper in ("KONFEKSI", "KONPEKSI", "KONVEKSI"):
        return "Konveksi"
    if upper == "FASION":
        return "Fashion"
    if upper == "LOUNDRY":
        return "Laundry"
    if upper == "WARUNG KLONTONGAN":
        return "Warung Kelontongan"
    if upper == "WARUNG KLONTONG":
        return "Warung Kelontong"
    return title_case(raw)


def classify_sector(raw_jenis):
    upper = clean_ws(raw_jenis).upper()
    for sector, pattern in SECTOR_RULES:
        if pattern.search(upper):
            return sector
    return "Lainnya"


def metadata_path(csv_rel):
    return csv_rel.replace("/csv/", "/metadata/").replace(".csv", "_metadata.pdf")


def build_wirausaha():
    kec_list = []
    kel_list = [""]
    kel_map = {"": 0}
    jenis_list = []
    jenis_map = {}
    sektor_list = []
    sektor_map = {}
    sources = []
    rows = []

    seen_exact = set()
    unique_owners = set()
    total_raw = 0
    exact_dups = 0
    years_set = set()
    best_year_by_entity = {}

    for kec_idx, (kec_label, rel_path) in enumerate(KECAMATAN_FILES):
        kec_list.append(kec_label)
        full_path = os.path.join(DATA_DIR, rel_path)
        with open(full_path, encoding="utf-8-sig", newline="") as fp:
            reader = list(csv.reader(fp))

        headers = [clean_ws(h).lower() for h in reader[0]]

        def col_idx(candidates):
            for c in candidates:
                if c in headers:
                    return headers.index(c)
            return -1

        i_id = col_idx(["id"])
        i_kprov = col_idx(["kode_provinsi"])
        i_nprov = col_idx(["nama_provinsi"])
        i_bkab = col_idx(["bps_kode_kabupaten_kota"])
        i_nkab = col_idx(["bps_nama_kabupaten_kota"])
        i_bkec = col_idx(["bps_kode_kecamatan"])
        i_kkec = col_idx(["kemendagri_kode_kecamatan"])
        i_desa = col_idx(["bps_desa_kelurahan", "kemendagri_nama_desa_kelurahan"])
        i_owner = col_idx(["nama_pengusaha", "nama_pemilik", "nama_penguasaha"])
        i_jenis = col_idx(["jenis_usaha"])
        i_tahun = col_idx(["tahun"])

        file_raw = 0
        file_dups = 0
        has_kelurahan = i_desa != -1
        admin_info = None

        for raw_row in reader[1:]:
            if not any(clean_ws(c) for c in raw_row):
                continue
            file_raw += 1
            total_raw += 1

            if admin_info is None:
                def cell(idx):
                    return clean_ws(raw_row[idx]) if idx != -1 and idx < len(raw_row) else ""
                admin_info = {
                    "kode_provinsi": cell(i_kprov),
                    "nama_provinsi": cell(i_nprov),
                    "bps_kode_kabupaten_kota": cell(i_bkab),
                    "bps_nama_kabupaten_kota": cell(i_nkab),
                    "bps_kode_kecamatan": cell(i_bkec),
                    "kemendagri_kode_kecamatan": cell(i_kkec),
                }

            id_str = clean_ws(raw_row[i_id]) if i_id != -1 and i_id < len(raw_row) else ""
            row_id = int(id_str) if id_str.isdigit() else id_str
            kel = normalize_kelurahan(raw_row[i_desa]) if i_desa != -1 and i_desa < len(raw_row) else ""
            owner = title_case(raw_row[i_owner]) if i_owner != -1 and i_owner < len(raw_row) else ""
            raw_jenis = clean_ws(raw_row[i_jenis]) if i_jenis != -1 and i_jenis < len(raw_row) else ""
            jenis = normalize_jenis(raw_jenis)
            sektor = classify_sector(raw_jenis)
            tahun_str = clean_ws(raw_row[i_tahun]) if i_tahun != -1 and i_tahun < len(raw_row) else ""
            tahun = int(tahun_str) if tahun_str.isdigit() else 0
            if tahun:
                years_set.add(tahun)

            if kel not in kel_map:
                kel_map[kel] = len(kel_list)
                kel_list.append(kel)
            if jenis not in jenis_map:
                jenis_map[jenis] = len(jenis_list)
                jenis_list.append(jenis)
            if sektor not in sektor_map:
                sektor_map[sektor] = len(sektor_list)
                sektor_list.append(sektor)

            sig = (kec_idx, kel_map[kel], owner.lower(), jenis.lower(), tahun)
            is_dup = 1 if sig in seen_exact else 0
            if is_dup:
                exact_dups += 1
                file_dups += 1
            else:
                seen_exact.add(sig)

            if owner:
                unique_owners.add((kec_idx, owner.lower()))

            entity_key = (kec_idx, kel_map[kel], owner.lower(), jenis.lower())
            if not is_dup and tahun > 0:
                prev_best = best_year_by_entity.get(entity_key)
                if prev_best is None or tahun < prev_best:
                    best_year_by_entity[entity_key] = tahun

            rows.append([
                kec_idx,
                kel_map[kel],
                owner,
                jenis_map[jenis],
                sektor_map[sektor],
                tahun,
                is_dup,
                0,
                row_id,
            ])

        sources.append({
            "label": kec_label,
            "csv": rel_path,
            "metadata": metadata_path(rel_path),
            "coords": COORDS[kec_label],
            "rawCount": file_raw,
            "dupCount": file_dups,
            "hasKelurahan": has_kelurahan,
            "admin": admin_info or {},
        })

    cross_year_dups = 0
    seen_canonical_entity = set()
    for row in rows:
        if row[6] == 1:
            continue
        entity_key = (row[0], row[1], row[2].lower(), jenis_list[row[3]].lower())
        best_year = best_year_by_entity.get(entity_key)
        if best_year is not None and row[5] != best_year:
            row[7] = 1
            cross_year_dups += 1
        elif entity_key in seen_canonical_entity:
            row[7] = 1
            cross_year_dups += 1
        else:
            seen_canonical_entity.add(entity_key)

    return {
        "meta": {
            "totalRaw": total_raw,
            "exactDuplicates": exact_dups,
            "crossYearDuplicates": cross_year_dups,
            "uniqueRows": total_raw - exact_dups,
            "uniqueAcrossYears": total_raw - exact_dups - cross_year_dups,
            "uniqueEntrepreneurs": len(unique_owners),
            "kecamatanCount": len(kec_list),
            "kelurahanCount": len(kel_list) - 1,
            "years": sorted(years_set),
            "missingKelurahanKecamatan": [s["label"] for s in sources if not s["hasKelurahan"]],
            "excludedDuplicateFiles": [
                {
                    "path": "sub/csv/wirausaha_baru_di_kecamatan_antapani_kota_bandung_2.csv",
                    "reason": "Salinan identik dari main/csv/wirausaha_baru_di_kecamatan_antapani_kota_bandung_2.csv",
                }
            ],
        },
        "kecamatan": kec_list,
        "kelurahan": kel_list,
        "jenis": jenis_list,
        "sektor": sektor_list,
        "sources": sources,
        "rows": rows,
    }


def build_pelatihan():
    dasar_path = "sub/csv/jmlh_wrsh_br_brdsrkn_plthn_dsr_d_kt_bndng.csv"
    masy_path = "sub/csv/jmlh_msyrkt_mngkt_plthn_brbss_msyrkt_kmptns_kwrshn_d_kt_bndng.csv"

    with open(os.path.join(DATA_DIR, dasar_path), encoding="utf-8-sig", newline="") as fp:
        r_dasar = list(csv.reader(fp))
    h_dasar = [clean_ws(h).lower() for h in r_dasar[0]]
    dasar_rows = []
    for row in r_dasar[1:]:
        if not any(clean_ws(c) for c in row):
            continue
        dasar_rows.append({
            "pelatihan": title_case(row[h_dasar.index("pelatihan_dasar")]),
            "jumlah": int(clean_ws(row[h_dasar.index("jumlah_wub")]) or 0),
            "satuan": title_case(row[h_dasar.index("satuan")]),
            "tahun": int(clean_ws(row[h_dasar.index("tahun")]) or 0),
        })

    with open(os.path.join(DATA_DIR, masy_path), encoding="utf-8-sig", newline="") as fp:
        r_masy = list(csv.reader(fp))
    h_masy = [clean_ws(h).lower() for h in r_masy[0]]
    masy_rows = []
    for row in r_masy[1:]:
        if not any(clean_ws(c) for c in row):
            continue
        masy_rows.append({
            "bidang": title_case(row[h_masy.index("bidang_pelatihan")]),
            "jenis": title_case(row[h_masy.index("jenis_pelatihan")]),
            "lokasi": clean_ws(row[h_masy.index("lokasi")]),
            "lembaga": clean_ws(row[h_masy.index("lembaga_kerjasama")]),
            "jumlah": int(clean_ws(row[h_masy.index("jumlah_peserta")]) or 0),
            "satuan": title_case(row[h_masy.index("satuan")]),
            "tahun": int(clean_ws(row[h_masy.index("tahun")]) or 0),
        })

    return {
        "pelatihan_dasar": {
            "label": "Wirausaha Baru Berdasarkan Pelatihan Dasar",
            "csv": dasar_path,
            "metadata": metadata_path(dasar_path),
            "metricLabel": "Peserta WUB",
            "rows": dasar_rows,
        },
        "pelatihan_masyarakat": {
            "label": "Masyarakat Mengikuti Pelatihan Kewirausahaan",
            "csv": masy_path,
            "metadata": metadata_path(masy_path),
            "metricLabel": "Peserta",
            "rows": masy_rows,
        },
    }


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    wirausaha = build_wirausaha()
    pelatihan = build_pelatihan()

    w_out = os.path.join(OUT_DIR, "wirausaha.json")
    p_out = os.path.join(OUT_DIR, "pelatihan.json")

    with open(w_out, "w", encoding="utf-8") as fp:
        json.dump(wirausaha, fp, ensure_ascii=False, separators=(",", ":"))
    with open(p_out, "w", encoding="utf-8") as fp:
        json.dump(pelatihan, fp, ensure_ascii=False, separators=(",", ":"))

    print("Wrote", w_out, f"({os.path.getsize(w_out):,} bytes)")
    print("  Meta:", json.dumps(wirausaha["meta"], ensure_ascii=False))
    print("Wrote", p_out, f"({os.path.getsize(p_out):,} bytes)")


if __name__ == "__main__":
    main()
