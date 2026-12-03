/* DATA KAPAL. Edit file ini untuk mengubah nama, spesifikasi, teks sejarah, dan bentuk model sederhana.
   Kolom id harus sama dengan nama file di folder models/ (contoh: id 'roma' memakai models/roma.js).

   Keterangan kolom bentuk model sederhana (dipakai bila model detail tidak dimuat):
   T = bangunan atas : [tx, w, d, th, n, tz]
       tx = posisi memanjang sebagai fraksi panjang (0 = tengah, + = haluan)
       w  = lebar, d = panjang, th = tinggi total, n = jumlah tingkat bertumpuk
       tz = 1 bila bangunan ditempatkan di sisi lambung (z = lebar kapal), 0 = di tengah
   G = menara meriam : [x, lift, dir, nb]
       x = fraksi panjang, lift = tinggi di atas geladak (satuan model), dir = 1 haluan / -1 buritan
       nb = jumlah laras (2, 3, atau 4; bawaan 3)
   F = cerobong      : [x, r, fh]  -> x = fraksi panjang, r = jari-jari, fh = tinggi

   U = faktor skala meter ke satuan dunia 3D (263 m x 0,025 = 6,575 unit).
   disp = bobot standar (ton), spd = kecepatan (knot), shp = daya mesin,
   gun = kaliber meriam utama (mm), gn = jumlah meriam utama. */
const U = 0.025;

const SHIPS = [
  {
    id: 'yamato',
    nav: 'JP',
    name: 'IJN Yamato',
    cls: 'Kapal perang kelas Yamato (BB)',
    col: 0x6f7c87,
    L: 263, B: 38.9, H: 12,
    disp: 65000, spd: 27, shp: 150000, gun: 460, gn: 9,
    T: [[0, 16, 16, 36, 5, 0]],
    G: [[.29, 8, 1], [.18, 16, 1], [-.3, 8, -1]],
    F: [[-.13, 6, 14]],
    yr: 'Dikomisikan 16 Desember 1941 di Kure',
    eng: 'Rekayasa Yamato mengutamakan daya tembak dan lapis baja: 9 meriam 460 mm (terbesar yang pernah dipasang di kapal perang) dan sabuk baja hingga 410 mm. Lambungnya lebar dan berat, sehingga kecepatannya hanya 27 knot.',
    his: 'Yamato menjadi andalan IJN, tetapi jarang bertempur karena minim perlindungan udara. Pada 7 April 1945, dalam Operasi Ten-Gō, ia tenggelam setelah dihantam gelombang serangan pesawat AL Amerika.'
  },
  {
    id: 'iowa',
    nav: 'US',
    name: 'USS Iowa (BB-61)',
    cls: 'Kapal perang kelas Iowa (BB)',
    col: 0x7d8a95,
    L: 270.4, B: 33, H: 12,
    disp: 45000, spd: 32.5, shp: 212000, gun: 406, gn: 9,
    T: [[.02, 14, 14, 30, 4, 0]],
    G: [[.3, 7, 1], [.19, 15, 1], [-.27, 7, -1]],
    F: [[-.09, 6, 12], [-.2, 6, 12]],
    yr: 'Dikomisikan 22 Februari 1943 di New York Navy Yard',
    eng: 'Iowa dirancang ramping agar mampu mengawal kapal induk: lambung panjang dengan daya mesin 212.000 shp mendorongnya hingga sekitar 32,5 knot. Persenjataan utamanya 9 meriam 406 mm dengan sabuk baja 307 mm.',
    his: 'Iowa bertugas di Pasifik sebagai pengawal kapal induk cepat dan menembaki sasaran pantai. Setelah beberapa kali dinonaktifkan, kini ia menjadi kapal museum di Los Angeles.'
  },
  {
    id: 'bismarck',
    nav: 'DE',
    name: 'KMS Bismarck',
    cls: 'Kapal perang kelas Bismarck (BB)',
    col: 0x77818a,
    L: 251, B: 36, H: 12,
    disp: 41700, spd: 30, shp: 150000, gun: 380, gn: 8,
    T: [[0, 14, 16, 32, 4, 0]],
    G: [[.3, 8, 1, 2], [.19, 15, 1, 2], [-.19, 15, -1, 2], [-.3, 8, -1, 2]],
    F: [[-.1, 7, 13]],
    yr: 'Dikomisikan 24 Agustus 1940 di Hamburg',
    eng: 'Bismarck memakai empat menara kembar berisi 8 meriam 380 mm dengan sabuk baja hingga 320 mm. Rancangannya mengejar keseimbangan antara daya tembak, perlindungan, dan kecepatan sekitar 30 knot, dengan sistem pengendali tembakan yang sangat akurat.',
    his: 'Pada Mei 1941 Bismarck menenggelamkan kapal tempur HMS Hood di Selat Denmark. Tiga hari kemudian, 27 Mei 1941, ia tenggelam setelah dikejar armada Inggris, dengan kemudi rusak akibat serangan torpedo pesawat.'
  },
  {
    id: 'roma',
    nav: 'IT',
    name: 'RN Roma',
    cls: 'Kapal perang kelas Littorio (BB)',
    col: 0x858b92,
    L: 240.7, B: 32.9, H: 12,
    disp: 41650, spd: 30, shp: 128000, gun: 381, gn: 9,
    T: [[.04, 12, 13, 30, 5, 0]],
    G: [[.3, 8, 1], [.19, 15, 1], [-.27, 8, -1]],
    F: [[-.12, 7, 13]],
    yr: 'Dikomisikan 14 Juni 1942 di Trieste',
    eng: 'Roma termasuk kelas Littorio, kapal perang Italia yang terkenal elegan. Ia membawa 9 meriam 381 mm dalam tiga menara tiga laras dan menekankan kecepatan sekitar 30 knot untuk operasi di Laut Tengah.',
    his: 'Roma jarang bertempur. Pada 9 September 1943, setelah Italia menyerah kepada Sekutu, ia ditenggelamkan oleh bom luncur terpandu Fritz X milik Jerman dalam pelayaran menuju Malta.'
  },
  {
    id: 'vanguard',
    nav: 'GB',
    name: 'HMS Vanguard',
    cls: 'Kapal perang kelas Vanguard (BB)',
    col: 0x6f7a86,
    L: 248.3, B: 32.9, H: 12,
    disp: 44500, spd: 30, shp: 130000, gun: 381, gn: 8,
    T: [[.02, 15, 15, 28, 4, 0]],
    G: [[.3, 8, 1, 2], [.19, 15, 1, 2], [-.2, 15, -1, 2], [-.3, 8, -1, 2]],
    F: [[-.1, 6, 12], [-.2, 6, 12]],
    yr: 'Dikomisikan 9 Agustus 1946 di Clydebank',
    eng: 'Vanguard memakai empat menara kembar 381 mm yang sudah dibuat pada Perang Dunia I untuk kapal lain, lalu dipasang pada lambung baru yang modern dengan kendali tembakan dan radar yang lebih maju.',
    his: 'Vanguard selesai setelah Perang Dunia II berakhir sehingga tidak ikut bertempur. Ia menjadi kapal perang terakhir Angkatan Laut Inggris, dipakai untuk pelayaran kerajaan, dan dibongkar pada 1960.'
  },
  {
    id: 'dunkerque',
    nav: 'FR',
    name: 'FR Dunkerque',
    cls: 'Kapal perang kelas Dunkerque (BB)',
    col: 0x7b858f,
    L: 209, B: 31.1, H: 11,
    disp: 26500, spd: 29.5, shp: 112500, gun: 330, gn: 8,
    T: [[-.08, 14, 14, 24, 4, 0]],
    G: [[.3, 8, 1, 4], [.14, 15, 1, 4]],
    F: [[-.2, 7, 13]],
    yr: 'Dikomisikan 1937 di Brest',
    eng: 'Dunkerque adalah kapal perang cepat yang ringkas. Seluruh 8 meriam 330 mm ditempatkan dalam dua menara empat laras di bagian depan, sehingga lambung dan lapis baja bisa dipusatkan di area yang lebih kecil.',
    his: 'Dunkerque diserang armada Inggris di Mers-el-Kébir pada 3 Juli 1940 dan rusak berat. Pada 27 November 1942 ia dikaramkan sendiri oleh awaknya di Toulon agar tidak jatuh ke tangan Jerman.'
  }
];

/* Warna angkatan laut: NC untuk material three.js (angka), NCS untuk CSS/HTML (teks). */
const NC = {
  JP: 0xc0392b,
  US: 0x2f74c0,
  DE: 0x6b7280,
  IT: 0x2f9e6a,
  GB: 0xd19a2a,
  FR: 0x8a5fd0
};

/* Image Bendera */
const FLAG = {
  JP: 'jp.png',
  US: 'us.webp',
  DE: 'de.png',
  IT: 'it.svg',
  GB: 'gb.png',
  FR: 'fr.png'
};

const NCS = {
  JP: '#c0392b',
  US: '#2f74c0',
  DE: '#6b7280',
  IT: '#2f9e6a',
  GB: '#d19a2a',
  FR: '#8a5fd0'
};

const NAVY = {
  JP: 'Imperial Japanese Navy',
  US: 'United States Navy',
  DE: 'Kriegsmarine',
  IT: 'Regia Marina',
  GB: 'Royal Navy',
  FR: 'Marine nationale'
};
