# Kepulauan Seribu 3D — Archipelagos Simulator

Simulasi maritim dan eksplorasi 3D interaktif untuk gugusan Kepulauan Seribu, Jakarta. Dibangun dengan **Three.js (r160)**, **WebGL 2**, dan **custom GLSL shaders**, lalu dikompilasi menjadi satu file statis mandiri (`index.html`) tanpa runtime backend maupun aset eksternal saat dimainkan.

## Mencoba pembaruan

- Di peta, buka **Lapisan** untuk menampilkan batimetri BATNAS, dermaga, tempat penting, dan jejak pelayaran. Catatan jelajah berada di bagian bawah panel yang sama.
- Pilih **Pramuka → Jalan → Lokasi** untuk melihat penangkaran penyu. Tekan lagi untuk berpindah tempat. Coba **Tidung Besar → Jalan → Jembatan** atau **Harapan → Jalan → Tanggul**. Penerangan menyala saat senja dan malam.
- Di **Orbit 3D → Pengaturan → Cuaca**, pilih Cerah, Berawan, Hujan tropis, atau Angin muson. Saat berjalan, menyelam, atau naik kapal, ikon awan mengganti preset. Tinggi ombak dibatasi saat berjalan dan memancing agar kamera tetap nyaman.
- Suara mulai ketika pemain memasuki 3D. Ikon pengeras suara membisukan atau mengaktifkannya. Web Audio menyintesis ombak, angin, hujan, camar, mesin, langkah, gelembung, percikan, dan efek memancing. Peta, jeda, katalog, panduan jelajah, dan tab tersembunyi meredam audio.
- Pilih **Selam → Amati satwa** untuk mencatat penyu, hiu karang, atau pari yang sedang terlihat. Kedalaman terbesar, pulau yang dimasuki lewat Jalan, Selam, Kapal atau Mancing, serta 12 jejak pelayaran terakhir disimpan di `localStorage`. Saat penyimpanan diblokir, catatan hanya berlaku selama sesi berjalan. Pratinjau dan orbit tidak dihitung sebagai kunjungan.

## Fitur Utama

- **Peta Interaktif Kepulauan Seribu** — 110 poligon daratan (106 pulau bernama termasuk Pulau Nirwana dan 4 gosong/terumbu dangkal), pencarian, filter wilayah Utara/Selatan, pengukuran jarak, titik acuan kelurahan, dan pratinjau 3D.
- **Laut & Atmosfer WebGL 2** — Gelombang Gerstner, pantulan planar, refraksi, *caustics*, busa pantai, gradasi warna laut berdasarkan kedalaman batimetri BATNAS, siklus waktu Pagi–Malam, serta penyesuaian kualitas otomatis menuju 60 FPS untuk desktop dan mobile.
- **Eksplorasi Pulau & Aktivitas Kampung** — Jalan kaki, berenang, bersepeda (`B`), warung pesisir, 67 titik dermaga dengan 37 bentuk yang diturunkan dari garis atau bidang OSM, landmark lokal (Jembatan Cinta Tidung, Benteng Martello Kelor, mercusuar Sebira & Damar Besar, pusat kabupaten Pramuka), serta NPC warga/wisatawan/pesepeda/penjual/nelayan yang di-batch menggunakan `InstancedMesh` dengan variasi fase langkah per individu.
- **Speedboat & Autopilot A\*** — Kemudi bebas (WASD / tuas sentuh), radar, turbo, pilihan tujuan seluruh pulau, perutean A* bebas tabrakan daratan, dan fitur sandar.
- **Selam Scuba & Terumbu** — 328 titik selam, 110 bangkai kapal fiktif, indikator udara tabung, serta kamera pengamatan penyu, hiu karang, dan pari.
- **Memancing & Katalog Spesies** — 150 entri katalog ikan (85 spesies terverifikasi sebaran Utara–Selatan dari OBIS), 30 spesies hidup berilustrasi, jurnal tangkapan lokal (`localStorage`), dan ekspor CSV.

## Cara kerja LOD

Aplikasi memakai Three.js murni. Semua data ringkas sudah berada dalam HTML. Saat bermain, browser membuat geometri per pulau sesuai kebutuhan. Cara ini mempertahankan dukungan `file://` dan hosting satu file. Konsekuensinya, seluruh data ringkas ikut diunduh pada awal sesi dan pembuatan geometri menggunakan CPU pemain.

| Tampilan | Detail dan penggunaan memori |
|---|---|
| Peta | 110 poligon, grid BATNAS 120 × 200, pratinjau ringan pada layar besar. Klik penanda untuk memusatkan peta. |
| Kapal | Siluet pantai dalam jangkauan 6,8 km, permukiman mulai 2,2 km, jalan dan bangunan tambahan mulai 510 m dari kotak batas pulau. Batas keluar lebih jauh agar pergantian tidak berulang di ambang LOD. Maksimal empat kapal ojek otomatis berbagi satu `InstancedMesh`. |
| Orbit dan darat | Satu medan lokal aktif. Pintu, jendela, dan teras permukiman padat dibagi per petak. Buffer petak yang jauh dilepas. Material shader dipakai bersama. |
| Selam | Taman karang dibuat ketika pemain menyelam. Zona lamun dan karang mengikuti kedalaman simulasi. Pergantian pulau, kembali ke peta, dan keberangkatan kapal melepas geometri detail. |

Peta dan tekstur pantai memakai proyeksi lokal lama dengan pusat 106,61° BT, 5,66° LS. Koordinat detail disimpan dalam meter relatif terhadap pusat kotak batas tiap pulau. Sumbu X ke timur dan Z ke selatan. Satu kilometer setara 128 unit adegan. Indeks [islands_metadata.json](seribu_datasets/processed/islands_metadata.json) mencantumkan pusat dan radius dalam unit adegan, serta referensi ke entri JSON yang tertanam. Tidak ada permintaan GLB eksternal atau ketergantungan MapLibre.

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

Uji integrasi opsional membutuhkan Chrome dan paket Python `playwright`. Jalankan `python scripts/browser-check.py` untuk memeriksa keluaran Web Audio, tombol bisu, pergantian mode, penyimpanan setelah muat ulang, dan akses offline pada viewport 1100 × 730 dan 375 × 812. Pengujian ini memakai profil browser sementara. Target 60 FPS tetap perlu diukur pada GPU dan ponsel sasaran.

## Struktur Proyek

```text
.
├── index.html                  # Hasil build single-HTML siap deploy statis (~8,70 MB)
├── src/                        # Kode sumber terstruktur
│   ├── build.cjs               # Bundler deterministik tanpa dependensi eksternal
│   ├── js/                     # 35 modul simulasi, peta, 3D, selam, memancing, & audio
│   ├── shaders/                # 9 GLSL vertex & fragment shader (.glsl, .vert, .frag)
│   ├── views/                  # Template & fragmen HTML (template, chart, dive, fish, voyage)
│   ├── styles/                 # 5 stylesheet CSS (chart, dive, fish, guide, voyage)
│   ├── data/                   # islands.json, mainland.json, geo-extra.json, island-detail.json
│   ├── assets/                 # Tekstur PNG/WebP, font Base64 (.b64), & berkas lisensi
│   └── vendor/                 # Three.js (r160) & OrbitControls
├── scripts/
│   ├── browser-check.py        # Uji Chrome opsional dengan Playwright
│   └── smoke-test.cjs          # Verifikasi otomatis build, 110 pulau, NPC, spesies, dan rute A*
├── seribu_datasets/            # Pipeline unduh & pra-pemrosesan dataset geografis offline
│   ├── download_datasets.py    # Pengunduh dataset mentah (OSM, BIG, BATNAS, DEMNAS, OBIS, dll.)
│   ├── preprocess.py           # Filter & pemadatan data mentah -> src/data/islands.json & geo-extra.json
│   ├── detail.py               # Ekstraksi jalan, dermaga, POI, zona, dan jejak bangunan OSM -> src/data/island-detail.json
│   ├── processed/              # Indeks 110 pulau, laporan cakupan, dan hasil praproses
│   └── README.md               # Catatan teknis sumber & pengunduhan dataset mentah
└── CODEX_HANDOFF.md            # Catatan arsitektur dan riwayat pengembangan
```

## Memperbarui Dataset Geografis (Opsional)

Data mentah (`seribu_datasets/raw/`) dikecualikan dari git karena berukuran ratusan MB. Jika ingin mengunduh ulang dan memproses ulang dataset secara lokal (memerlukan Python 3):

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r seribu_datasets\requirements.txt numpy "shapely>=2.0"
.\.venv\Scripts\python.exe seribu_datasets\download_datasets.py --only osm big_coastline batnas obis
.\.venv\Scripts\python.exe seribu_datasets\preprocess.py --apply
.\.venv\Scripts\python.exe seribu_datasets\detail.py --apply
node src/build.cjs
node scripts/smoke-test.cjs --check-dist
```

Jalankan `detail.py` setelah perubahan garis pantai agar titik asalnya tetap cocok. Tanpa `--apply`, paket detail hanya ditulis ke `seribu_datasets/processed/`. Laporan [detail-report.json](seribu_datasets/processed/detail-report.json) memuat ID way dermaga dan jumlah fitur per pulau. Saat mengganti snapshot OSM, periksa ulang jumlah fitur, pasangan simpul dermaga, dan atribusi dalam aplikasi.

Detail sumber data dan catatan endpoint tersedia di [seribu_datasets/README.md](seribu_datasets/README.md).

## Deployment Statis

Untuk hosting di VPS (mis. Nginx/Caddy) atau static host mana pun, cukup unggah file `index.html` dan aktifkan kompresi Gzip/Brotli. Tidak ada proses Node.js, database, atau API server yang perlu berjalan di sisi server.

## Sumber Data & Catatan

- **Garis pantai & toponimi:** BIG RBI 1:25.000, OpenStreetMap, dan kompilasi bangunan Google Open Buildings / OSM.
- **Batimetri:** Grid kasar BIG BATNAS (120×200, presisi 0,5 m khusus area Kepulauan Seribu).
- **Sebaran biota:** Ocean Biodiversity Information System (OBIS) — catatan kemunculan Utara–Selatan untuk verifikasi katalog ikan, bukan sensus populasi.
- **Batas kelurahan & referensi karang:** JDIH DKI Jakarta dan kajian terumbu karang IPB Pulau Pari.

Data tambahan dari [© kontributor OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL 1.0) tersedia untuk 72 dari 110 pulau. Snapshot lokal mencakup 11 jaringan jalan utama, 37 bentuk dermaga, 14 zona pantai, 3 zona mangrove dan 17 zona terumbu. Untuk 30 dermaga lain, posisi acuan dipakai bersama model sintetis. Jejak bangunan dipadatkan menjadi pusat, orientasi, lebar dan panjang. Filter di dekat jalan, pantai dan landmark dapat mengurangi jumlah model yang ditampilkan. Statistik pada kartu pulau tetap mengikuti Google Open Buildings.

Pemeriksaan DEMNAS pada 110 titik pusat pulau tidak menemukan sampel elevasi yang dapat dipakai. Relief darat, siluet Jakarta, bentuk model, keramba, vila, pemecah ombak, perilaku satwa, bangkai kapal dan lokasi selam adalah ilustrasi. Data Sentinel-2 lokal berupa katalog. Aplikasi tidak menyertakan citra submeter atau ekspor Allen Coral Atlas. Peta serta data kedalaman di dalam aplikasi **tidak boleh digunakan untuk navigasi laut maupun perencanaan penyelaman nyata**.
