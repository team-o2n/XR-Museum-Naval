# Museum Interaktif Rekayasa Naval

Proyek UAS Rekayasa Sistem Multimedia Universitas Siliwangi 2026, **XR berbasis Web**, **Tim O2N (Kelompok 12)**.
Anggota:
| Nama | NPM |
|---|---|
| Cendawan Ode Fortuna Kusyono | 237006153 |
| Krisna Pidiansyah | 237006163 |
| Adzkia Ramadhiatna Althofa | 237006180 |

Aula museum 3D melingkar tempat enam kapal perang Perang Dunia II tersusun setengah lingkaran:
IJN Yamato, USS Iowa, KMS Bismarck, RN Roma, HMS Vanguard, FR Dunkerque.
Klik kapal untuk membuka panel info (spesifikasi, rekayasa, sejarah), bunyi, dan narasi suara. Tombol **Bandingkan** menampilkan grafik perbandingan.

## Kontrol
| Aksi | Kontrol |
|---|---|
| Menoleh | seret mouse |
| Bergerak | W A S D |
| Naik / turun | Spacebar / Ctrl kiri (boleh digabung dengan tombol lain) |
| Zoom | Z / X, gulir mouse, atau cubit di HP |
| Lebih cepat | tahan Shift |
| Menggeser kamera ke samping | Shift+seret atau klik kanan+seret |
| Kunci kamera ke bagian kapal | klik kapal (titik yang diklik jadi pusat putar) |
| Lepas kunci / kembali ke tengah | Esc, tombol Reset, atau ✕ di panel |

## Struktur folder
```
index.html            halaman utama (urutan pemuatan script)
css/style.css         tampilan panel, tombol, dan petunjuk
js/ships-data.js      DATA KAPAL: nama, spesifikasi, teks, bentuk model sederhana  <- paling sering diedit
js/app.js             adegan 3D, ruangan, kamera, interaksi, panel, audio
img/bendera/          gambar bendera untuk layar di dinding (nama berkas diatur di ships-data.js)
models/*.js           model 3D hasil konversi (satu file per kapal, sudah dikompres)
tools/                alat konversi model dan pratinjau arah haluan (Python)
```

## Mengubah isi
- **Teks, angka spesifikasi, nama kapal:** edit `js/ships-data.js`. Kolom `eng` = penjelasan rekayasa, `his` = sejarah, `disp` bobot (ton), `spd` kecepatan (knot), `shp` daya mesin, `gun` kaliber (mm), `gn` jumlah meriam.
- **Bendera negara:** taruh gambarnya di `img/bendera/`, lalu samakan nama berkasnya dengan peta `FLAG` di `js/ships-data.js` (bawaan: `jp.png`, `us.png`, `de.png`, `it.png`, `gb.png`, `fr.png`). Lebar layar tetap 4 satuan dan tingginya mengikuti rasio gambar, jadi bendera 3:2, 2:1, atau 1:1 semuanya pas. Bila berkas belum ada, layar tetap memakai warna negara sebagai cadangan.
- **Tata letak:** di `js/app.js` cari `R0=18` (radius lingkaran) dan `ang=[-75,-45,...]` (sudut tiap kapal dalam derajat).
- **Ukuran ruangan:** `RM=28` di `js/app.js`.

## Cara Menambah atau mengganti model kapal
1. Siapkan model OBJ + MTL + folder tekstur (contoh dari Sketchfab/game, pastikan berkas .obj tidak kosong).
2. Jalankan (butuh `pip install numpy pillow`):
   `python tools/convert_model.py "RN Roma" nama_file.obj nama_file.mtl roma`
   Argumen terakhir (`roma`) harus sama dengan `id` di `js/ships-data.js`.
3. Cek arah haluan: `python tools/preview_side.py roma`, lalu buka `tools/preview_roma.png`. Haluan harus di **kanan**. Jika terbalik, ulangi langkah 2 dengan tambahan `--balik`.
4. Di `index.html`, aktifkan baris `<script src="models/roma.js">` (hapus tanda komentar).
Ukuran hasil sekitar 1,2 MB per kapal. Untuk detail lebih tinggi tambahkan `--cell 0.2`, tetapi ukuran file dan beban di HP ikut naik.

## Note
- **Spesifikasi kapal** ditulis dari pengetahuan umum, bukan dari satu sumber tertentu, dan sebagian berupa pendekatan. Verifikasi sebelum dikutip di laporan, lalu cantumkan sumbernya.
- **Kredit model 3D:** diambil dari game War Thunder(Gaijin Entertainment)
