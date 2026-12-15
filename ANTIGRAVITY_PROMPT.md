# Kepulauan Seribu 3D — Lanjutan pengembangan di Antigravity

Tingkatkan game eksplorasi 3D Kepulauan Seribu yang sudah bisa dimainkan agar semakin mendekati fotorealisme, terasa hidup, dan tetap lancar di browser. Bertindaklah sebagai pengembang senior Three.js, spesialis grafis real-time, dan perancang gameplay. Kerjakan langsung di proyek yang ada. Gunakan bahasa Indonesia untuk UI, dokumentasi, dan laporan.

## Mulai dari proyek ini

Workspace Windows berada di `C:\Users\omnia teknologi\Downloads\kepulauan-seribu`. Periksa `git status -sb`, baca `README.md`, `src/build.cjs`, dan kedua pengujian di `scripts/`. Gunakan kode aktif sebagai acuan jika ada perbedaan dengan catatan historis `CODEX_HANDOFF.md`. Pertahankan perubahan pengguna. Jangan melakukan commit, push, atau deployment tanpa permintaan.

Proyek memakai Three.js r160, WebGL 2, GLSL, dan Web Audio. Edit sumber di `src/`. Jika menambahkan modul, daftarkan sesuai urutan dependensi di `src/build.cjs`. Bangun ulang `index.html` lewat bundler. Pertahankan satu HTML mandiri yang dapat dibuka lewat `file://` dan hosting statis, tanpa unduhan aset saat bermain. Ukuran awal sekitar 8,70 MB. Laporkan perubahan ukurannya.

Fitur aktif meliputi peta 110 pulau, orbit, jalan kaki, sepeda, berenang, selam, memancing, NPC, kapal ojek, speedboat dengan autopilot A*, cuaca, siklus waktu, efek suara, dan jurnal lokal. Laut sudah memiliki gelombang Gerstner, refleksi, refraksi, busa, dan jejak speedboat. Tersedia LOD bertingkat, instancing, pelepasan geometri, serta resolusi adaptif. Perluas implementasi ini dan jaga kompatibilitas data simpan lama.

## Tugas pertama — Buat satu perjalanan yang meyakinkan

Gunakan rute **Pramuka → penangkaran penyu → terumbu → berlayar ke Panggang → sandar** sebagai tolok ukur. Pemain harus dapat menyelesaikannya dengan kontrol desktop maupun sentuh. Uji dulu alur yang ada dan ambil gambar kondisi awal. Ringkas temuan, kemudian langsung implementasikan perbaikan berikut dalam urutan prioritas. Terapkan perbaikan umum pada semua pulau yang relevan.

1. **Kurangi jeda saat mendekati dan memasuki pulau.** Ukur waktu `loadIsland()`, `localField(..., 864)`, pembuatan permukiman, serta unggahan geometri. Lihat `terrain.js`, `geo.js`, `island.js`, `arch.js`, `cutter.js` dan `main.js`. Dahulukan hambatan terbesar yang terbukti. Bila perlu, bagi pekerjaan per frame, pertahankan pratinjau sampai detail siap, dan batalkan hasil lama saat pemain cepat berpindah. Pastikan tabrakan, posisi pemain, dan dermaga sudah siap ketika kontrol aktif.
2. **Perbaiki kesan skala dari tinggi mata pemain.** Di dermaga Pramuka, bedakan papan kayu, beton, atap, dan pasir melalui variasi warna, kekasaran permukaan, detail serat, serta bayangan kontak. Buat pasir basah mengikuti batas sapuan ombak dan mengering perlahan. Hindari pola berulang, kilau berlebihan, objek melayang, dan tekstur berkedip. Periksa `solid.frag`, `water.frag`, `coastal.js`, `arch.js`, dan `port.js`.
3. **Hubungkan gerak kapal dengan air dan suara.** Saat berbelok, jejak buih harus mengikuti lintasan sebelumnya dan memudar di lokasi semula. Beri kapal ojek terdekat jejak yang lebih ringan dan suara mesin yang mengikuti arah kamera serta jarak. Gunakan ulang konteks audio di `sound.js` dan batasi sumber aktif. Pastikan bisu, jeda, tab tersembunyi, serta transisi menyelam tetap bekerja. Periksa juga `traffic.js`, `helm.js`, `cutter.js`, dan `water.frag`.
4. **Beri pemain tujuan opsional.** Tambahkan pilihan “Jelajah pertama” untuk rute di atas. Tampilkan satu petunjuk singkat per tahap dan penanda tujuan. Catat progres dari kejadian nyata ketika pemain mencapai lokasi, mengamati penyu saat menyelam, dan benar-benar sandar di Panggang. Memilih pulau di peta tidak menyelesaikan tahap. Izinkan keluar, melanjutkan setelah muat ulang, dan tetap menjelajah bebas. Gunakan `explore.js`, `walk.js`, `wayfinder.js`, dan HUD yang ada. Hindari panel besar yang menutup pemandangan.

## Batas data dan visual

- Pertahankan proyeksi metrik lokal dan skala 128 unit per km. Periksa satuan setiap mode sebelum menggabungkan koordinat. Gunakan `src/islands.json`, `src/geo-extra.json`, `src/island-detail.json`, dan indeks `seribu_datasets/processed/islands_metadata.json`.
- Data tambahan OSM mencakup 72 pulau, 5.691 jejak bangunan ringkas, 11 jaringan jalan, dan 37 bentuk dermaga dari 67 titik. Pertahankan model pengganti untuk wilayah dengan data terbatas dan atribusi sumber.
- BATNAS berupa grid kasar. Sampel DEMNAS sebelumnya tidak valid di 110 pusat pulau. Sentinel-2 lokal berupa katalog. Bedakan detail ilustratif dari hasil pengukuran. Hindari klaim akurasi survei atau kelayakan navigasi nyata.
- Utamakan shader, geometri, dan aset lokal berlisensi. Sediakan versi efek yang lebih ringan pada kualitas rendah. Hindari penambahan efek layar penuh yang mahal tanpa pengukuran.

## Verifikasi dan hasil yang harus diserahkan

Jalankan pengujian awal, perluas pengujian untuk fitur baru, lalu jalankan kembali dari akar proyek.

```powershell
node src/build.cjs
node scripts/smoke-test.cjs --check-dist --full-res
python scripts/browser-check.py
```

Uji browser membutuhkan Chrome dan Python Playwright. Pertahankan cakupan 110 pulau, 67 dermaga, 328 titik selam, dan 113 rute. Periksa juga pergantian pulau cepat, progres setelah muat ulang, audio bisu, dan ketiadaan permintaan jaringan eksternal.

Bandingkan sebelum dan sesudah pada kamera, cuaca, waktu, resolusi, serta kualitas yang sama. Gunakan dermaga Pramuka saat siang, tikungan menuju Panggang, dan Jembatan Cinta Tidung saat senja. Periksa layar 1100 × 730 dan 375 × 812. Catat perangkat, renderer, FPS median, waktu frame persentil ke-95, jeda terlama saat masuk pulau, serta jumlah geometri dan tekstur setelah lima kali berpindah. Targetkan 60 FPS pada perangkat yang mampu. Pisahkan hasil render perangkat keras dari SwiftShader dan simulasi layar ponsel.

Serahkan kode yang bisa dimainkan, HTML hasil build, pembaruan README, bukti visual, hasil pengujian, dan batasan yang masih tersisa. Jelaskan cara mencoba perjalanan baru. Jika ada pemeriksaan yang tidak bisa dijalankan, sebutkan kendalanya dan lanjutkan pekerjaan lain yang bisa diverifikasi. Hindari mengklaim fotorealisme atau 60 FPS tanpa bukti.
