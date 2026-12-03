# Gambar bendera

Taruh gambar bendera tiap negara di folder ini. Nama berkasnya diatur pada peta
`FLAG` di `js/ships-data.js`:

| Kode | Negara | Berkas bawaan |
|---|---|---|
| JP | Jepang (IJN Yamato) | `jp.png` |
| US | Amerika Serikat (USS Iowa) | `us.webp` |
| DE | Jerman (KMS Bismarck) | `de.png` |
| IT | Italia (RN Roma) | `it.svg` |
| GB | Inggris (HMS Vanguard) | `gb.png` |
| FR | Prancis (FR Dunkerque) | `fr.png` |

- Format yang didukung: `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`.
- Bila memakai nama lain, ubah nilainya di `FLAG`, misalnya `JP: 'bendera-jepang.jpg'`.
- Selama berkas belum ada, layar memakai warna negara sebagai cadangan dan
  konsol menampilkan satu peringatan per bendera yang hilang.
