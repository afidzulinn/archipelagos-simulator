# Kepulauan Seribu 3D — konteks untuk Codex di IDE

Ringkasan percakapan dan status proyek per 15 Desember 2026. Dokumen ini memberi konteks untuk melanjutkan pekerjaan di IDE. Percakapan lengkap tetap ada di sesi asal.

## Mulai di sini

Buka folder `C:\Users\omnia teknologi\Downloads\kepulauan-seribu` sebagai workspace. Gunakan bahasa Indonesia saat berdiskusi.

- Kode aktif berada di `src/`. HTML siap dimainkan dan diunggah adalah `index.html` di akar proyek.
- `src/build.cjs` menggabungkan JavaScript, HTML, CSS, GLSL, font, Three.js, OrbitControls, data peta dan tekstur ke satu HTML. Edit sumber lalu bangun ulang. Perubahan langsung di `index.html` akan tertimpa.
- Pada saat diperiksa, `public/` berisi versi lama. `README.md` di akar menjelaskan pengunduhan dataset. `seribu_datasets/`, arsip dataset, dan `.venv/` merupakan pekerjaan data terpisah. Build game saat ini membaca `src/islands.json` dan `src/mainland.json`.
- VPS pengguna memiliki 2 vCPU dan RAM 4 GB. Tujuannya menyajikan file statis, sementara perangkat pemain mengerjakan rendering dan simulasi. Belum ada deployment ke VPS dalam sesi ini.

## Perjalanan pengembangan

1. Pengguna meminta simulasi laut realistis dalam satu file HTML dengan kualitas visual gim modern sebagai referensi. Implementasi menggunakan Three.js, WebGL 2, GLSL, Gerstner waves, pantulan, pembiasan, caustics, busa, warna berdasarkan kedalaman, waktu dinamis dan kamera orbit. Targetnya 60 FPS, dengan penyesuaian kualitas otomatis.
2. Simulasi diperluas menjadi peta Kepulauan Seribu, Jakarta. Peta memuat 110 poligon daratan, termasuk 105 lokasi bernama dan lima bernomor. Ada pencarian, pengukuran jarak, informasi pulau, lapisan peta dan pratinjau 3D.
3. Ditambahkan kawanan ikan dan permainan memancing. Ada 150 entri katalog, 30 ilustrasi dan 20 jenis yang dapat dipancing. Setiap lokasi menyimulasikan 12 jenis ikan dan 192 individu. Jurnal tangkapan disimpan di localStorage per origin browser. Ada ekspor CSV.
4. Pengguna meminta eksplorasi darat dan terumbu. Fitur meliputi berjalan, berenang, minimap, kompas, kontrol sentuh dan 328 titik selam simulasi.
5. Pengguna meminta karakter tiap pulau disesuaikan dengan data lokal. Ditambahkan jalan, bangunan, pencahayaan, dermaga, perahu dan titik kelurahan. Contohnya Jembatan Cinta di Tidung, Benteng Martello di Kelor, mercusuar Sebira dan Damar Besar, serta pusat pemerintahan di Pramuka.
6. Tiga fitur lanjutan yang disetujui sudah diterapkan. Speedboat dapat dikemudikan bebas dengan radar, turbo, pilihan tujuan, kemudi otomatis dan pendaratan. Di 11 pulau berpenghuni terdapat aktivitas warga, wisatawan, nelayan, sepeda dan warung. Selam scuba memiliki indikator udara, kamera pengamatan penyu, hiu karang dan pari, serta kapal karam fiktif di tiap area.
7. Proyek dipindahkan ke folder Downloads di atas. Uji HTTP lokal memastikan satu HTML cukup untuk menjalankan game. Node.js dipakai saat build, tanpa proses Node.js yang perlu terus berjalan di VPS.

## Peta kode

| Bagian | File utama di dalam `src/` |
|---|---|
| Build dan tampilan | `build.cjs`, `template.html`, `chart.html`, `fish.html`, `dive.html`, `voyage.html`, berkas CSS |
| Renderer dan laut | `main.js`, `common.glsl`, `water.vert`, `water.frag`, `solid.vert`, `solid.frag`, `sky.frag`, `resolve.frag` |
| Geografi dan peta | `geo.js`, `field.js`, `map.js`, `map-ui.js`, `atlas.frag`, `islands.json`, `mainland.json` |
| Daratan dan bangunan | `terrain.js`, `places.js`, `arch.js`, `port.js`, `trees.js` |
| Eksplorasi, warga dan warung | `walk.js`, `wayfinder.js`, `people.js`, `village.js` |
| Speedboat dan rute | `cutter.js`, `helm.js`, `model.js` |
| Terumbu dan scuba | `garden.js`, `lagoon.frag`, `fauna.js`, `wreck.js` |
| Ikan, pancing dan jurnal | `species.js`, `shoal.js`, `illustrate.js`, `angling.js`, `rod.js`, `journal.js` |

## Build dan pemeriksaan

Jalankan di PowerShell dari akar proyek. Build memakai modul bawaan Node.js dan aset lokal.

```powershell
node .\src\build.cjs
```

Untuk mengecek hasil tanpa menimpa HTML aktif, arahkan output ke file sementara.

```powershell
$check = Join-Path $env:TEMP 'kepulauan-seribu-check.html'
node .\src\build.cjs $check
Get-FileHash -LiteralPath '.\index.html', $check -Algorithm SHA256
```

Pada pemeriksaan terakhir kedua hash cocok. HTML berukuran 8.510.315 byte, atau sekitar 5,47 MB dalam uji Gzip. SHA-256 versi ini adalah `e3dec4ca8c6d240cdc13ecb6100c3552150411863f85b872a449f39c39b0290f`. Hash akan berubah setelah pengembangan dilanjutkan.

### Uji singkat setelah perubahan

1. Buka `index.html` di Chrome atau Edge dengan WebGL 2. Cek peta, pencarian, orbit dan pergantian waktu.
2. Dari Pramuka pilih Kapal, tuju Panggang, coba kontrol WASD, Shift dan Spasi, lalu Otomatis dan Sandar.
3. Dekati warga untuk Sapa. Masuk ke Warung, pesan hidangan, kembali ke jalan lalu coba Sepeda dengan B.
4. Pilih Terumbu, Q untuk turun, E atau Spasi untuk naik, R untuk berganti titik, X untuk mengikuti satwa dan K untuk kapal karam. Cek indikator udara dan kembali ke permukaan.
5. Kembali ke peta, coba Mancing, tarik ikan, cek jurnal dan CSV. Ulangi navigasi pada layar kecil. Cek konsol WebGL dan permintaan aset eksternal saat bermain.

Pengujian sesi sebelumnya mencakup 110 area, 328 titik selam, akses kapal karam di 110 area serta warung dan sepeda pada 11 pulau berpenghuni. Simulasi pengujian kemudi otomatis mencapai 109 tujuan dari Pramuka dan lulus 327 skenario rute tambahan. Uji singkat di Chrome 1080p pada Intel UHD Graphics mencapai sekitar 60 FPS dalam beberapa adegan. Kinerja perangkat lain dapat berbeda. Dalam uji HTTP, sesudah HTML dimuat lalu server dimatikan, kapal, interaksi darat, selam dan memancing tetap berfungsi.

## Data, batasan dan rencana

- Bentuk pulau dan statistik bangunan mengacu pada data OpenStreetMap dan Google Open Buildings yang dihimpun Pido. Titik kelurahan memakai JDIH DKI Jakarta. Rujukan bentuk karang berasal dari kajian IPB di Pulau Pari. Tautan dan atribusi tersedia di `src/chart.html` dan sumber ikan di `src/species.js`.
- Kepadatan dan tata letak rumah, NPC, satwa, kedalaman, titik selam, kapal karam serta waktu perjalanan merupakan simulasi. Visual 3D bergaya stilisasi. Peta dibuat untuk permainan dan tidak sesuai untuk navigasi atau perencanaan penyelaman nyata.
- Untuk hosting statis, cukup terbitkan `index.html` terbaru. Pisahkan dari kode sumber, folder data, lingkungan Python dan versi lama. Belum ada konfigurasi VPS yang diterapkan atau uji beban produksi.
- Opsi yang baru dibahas mencakup Docker Compose dan Nginx, penyetelan grafis lebih lanjut untuk GPU berbeda, serta multiplayer. Belum ada pilihan lanjutan yang dikonfirmasi. Multiplayer akan membutuhkan rancangan sinkronisasi dan layanan tambahan.

## Pesan pembuka untuk sesi IDE

> Lanjutkan proyek Kepulauan Seribu 3D di workspace ini. Baca CODEX_HANDOFF.md dan src/build.cjs, lalu periksa kondisi kode terbaru. Pertahankan satu index.html mandiri, rendering WebGL 2 di perangkat pemain, hosting statis, dan kontrol desktop serta sentuh. Mulai dengan merangkum status serta perbedaan dari catatan ini. Tunggu arahan fitur berikutnya sebelum mengubah kode atau melakukan deployment.
