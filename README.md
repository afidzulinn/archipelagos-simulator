# Kepulauan Seribu 3D — Archipelagos Simulator

Simulasi maritim dan eksplorasi 3D interaktif untuk gugusan Kepulauan Seribu, Jakarta. Dibangun dengan **Three.js (r160)**, **WebGL 2**, dan **custom GLSL shaders**, lalu dikompilasi menjadi satu file statis mandiri (`index.html`) tanpa runtime backend maupun aset eksternal saat dimainkan.

## Fitur Utama

- **Peta Interaktif Kepulauan Seribu** — 110 poligon daratan (106 pulau bernama termasuk Pulau Nirwana dan 4 gosong/terumbu dangkal), pencarian, filter wilayah Utara/Selatan, pengukuran jarak, titik acuan kelurahan, dan pratinjau 3D.
- **Laut & Atmosfer WebGL 2** — Gelombang Gerstner, pantulan planar, refraksi, *caustics*, busa pantai, gradasi warna laut berdasarkan kedalaman batimetri BATNAS, siklus waktu Pagi–Malam, serta penyesuaian kualitas otomatis menuju 60 FPS untuk desktop dan mobile.
- **Eksplorasi Pulau & Aktivitas Kampung** — Jalan kaki, berenang, bersepeda (`B`), warung pesisir, 67 titik dermaga terverifikasi OSM, landmark lokal (Jembatan Cinta Tidung, Benteng Martello Kelor, mercusuar Sebira & Damar Besar, pusat kabupaten Pramuka), serta NPC warga/wisatawan/pesepeda/penjual/nelayan yang di-batch menggunakan `InstancedMesh` dengan variasi fase langkah per individu.
- **Speedboat & Autopilot A\*** — Kemudi bebas (WASD / tuas sentuh), radar, turbo, pilihan tujuan seluruh pulau, perutean A* bebas tabrakan daratan, dan fitur sandar.
- **Selam Scuba & Terumbu** — 328 titik selam, 110 bangkai kapal fiktif, indikator udara tabung, serta kamera pengamatan penyu, hiu karang, dan pari.
- **Memancing & Katalog Spesies** — 150 entri katalog ikan (85 spesies terverifikasi sebaran Utara–Selatan dari OBIS), 30 spesies hidup berilustrasi, jurnal tangkapan lokal (`localStorage`), dan ekspor CSV.

## Cara Menjalankan

Aplikasi berjalan 100% di browser dengan dukungan WebGL 2.

1. **Buka langsung** `index.html` di Chrome/Edge modern, atau
2. **Jalankan lewat server HTTP lokal** (disarankan agar `localStorage` konsisten):

```powershell
# Menggunakan Python
python -m http.server 8080

# Atau Node.js
npx serve .
```

Lalu buka `http://localhost:8080/index.html`.

## Build & Pengujian

Proyek ini tidak membutuhkan `npm install` untuk build maupun smoke test—cukup **Node.js**.

```powershell
# Bangun ulang single-file index.html dari src/
node src/build.cjs

# Jalankan smoke test otomatis (build deterministik, validasi 110 pulau,
# BATNAS, 67 dermaga, 328 titik selam, 110 bangkai kapal, NPC InstancedMesh,
# katalog OBIS, dan 113 rute A* speedboat)
node scripts/smoke-test.cjs --check-dist

# Opsional: jalankan smoke test dengan resolusi EDT penuh (864 px)
node scripts/smoke-test.cjs --check-dist --full-res
```

> Jangan mengedit `index.html` secara langsung—semua perubahan harus dilakukan di `src/` lalu dibuild ulang dengan `node src/build.cjs`.

## Struktur Proyek

```text
.
├── index.html                  # Hasil build single-HTML siap deploy statis (~8.55 MB)
├── src/                        # Kode sumber JS, GLSL shaders, HTML, CSS, tekstur, font & JSON peta
│   ├── build.cjs               # Bundler deterministik tanpa dependensi eksternal
│   ├── islands.json            # 110 poligon & metadata Kepulauan Seribu
│   ├── mainland.json           # Garis pantai daratan sekitar (Jakarta/Tangerang)
│   └── geo-extra.json          # 67 dermaga OSM, grid BATNAS 120×200, zona OBIS, label fitur
├── scripts/
│   └── smoke-test.cjs          # Verifikasi otomatis build, 110 pulau, NPC, spesies, dan rute A*
├── seribu_datasets/            # Pipeline unduh & pra-pemrosesan dataset geografis offline
│   ├── download_datasets.py    # Pengunduh dataset mentah (OSM, BIG, BATNAS, DEMNAS, OBIS, dll.)
│   ├── preprocess.py           # Filter & pemadatan data mentah -> src/islands.json & src/geo-extra.json
│   ├── processed/              # Output terproses, backup islands.json, dan report.json
│   └── README.md               # Catatan teknis sumber & pengunduhan dataset mentah
└── CODEX_HANDOFF.md            # Catatan arsitektur dan riwayat pengembangan
```

## Memperbarui Dataset Geografis (Opsional)

Data mentah (`seribu_datasets/raw/`) dikecualikan dari git karena berukuran ratusan MB. Jika ingin mengunduh ulang dan memproses ulang dataset secara lokal (memerlukan Python 3):

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r seribu_datasets\requirements.txt numpy shapely
.\.venv\Scripts\python.exe seribu_datasets\download_datasets.py --only osm big_coastline batnas obis
.\.venv\Scripts\python.exe seribu_datasets\preprocess.py --apply
node src/build.cjs
node scripts/smoke-test.cjs --check-dist
```

Detail sumber data dan catatan endpoint tersedia di [seribu_datasets/README.md](seribu_datasets/README.md).

## Deployment Statis

Untuk hosting di VPS (mis. Nginx/Caddy) atau static host mana pun, cukup unggah file `index.html` dan aktifkan kompresi Gzip/Brotli. Tidak ada proses Node.js, database, atau API server yang perlu berjalan di sisi server.

## Sumber Data & Catatan

- **Garis pantai & toponimi:** BIG RBI 1:25.000, OpenStreetMap, dan kompilasi bangunan Google Open Buildings / OSM.
- **Batimetri:** Grid kasar BIG BATNAS (120×200, presisi 0,5 m khusus area Kepulauan Seribu).
- **Sebaran biota:** Ocean Biodiversity Information System (OBIS) — catatan kemunculan Utara–Selatan untuk verifikasi katalog ikan, bukan sensus populasi.
- **Batas kelurahan & referensi karang:** JDIH DKI Jakarta dan kajian terumbu karang IPB Pulau Pari.

Visual 3D, kepadatan rumah, aktivitas warga, bangkai kapal, dan titik selam bersifat simulasi. Peta serta data kedalaman di dalam aplikasi **tidak boleh digunakan untuk navigasi laut maupun perencanaan penyelaman nyata**.
