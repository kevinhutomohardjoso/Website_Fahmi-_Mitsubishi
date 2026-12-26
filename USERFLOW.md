# User flow

## 1. Calon pembeli
```mermaid
flowchart TD
  A[Buka web dari bio, status, atau QR] --> B[Sambutan singkat lalu Landing page]
  B --> C[Daftar mobil dan filter]
  C -- Klik mobil --> D[Transisi ke halaman detail mobil /mobil/:id]
  D --> E[Lihat foto per kelompok, warna/pesan warna, brosur, promo, varian OTR, & spesifikasi]
  E -- Kembali --> C
  L[Tautan mobil yang dibagikan] --> D
  E --> F{Tertarik?}
  F -- Tanya, cicilan, atau penawaran varian --> W[WhatsApp dengan pesan otomatis]
  F -- Test drive atau minta penawaran --> G[Isi form]
  G -- Kirim --> W
  G -- Tutup / fokus tanpa kirim --> X[Tercatat form_open tanpa form_submit]
  B --> H[Galeri & testimoni, syarat kredit, alur pembelian, lokasi, sosmed]
  H --> W
```

## 2. Login admin
```mermaid
flowchart TD
  A[Buka /admin] --> B[Email dan password]
  B --> C{Benar dan terdaftar di admins?}
  C -- Tidak --> B
  C -- Ya --> D[Sambutan singkat lalu Menu Admin]
```

## 3. Edit landing page & konten
```mermaid
flowchart TD
  A[Menu Hero & Katalog / Bagian Landing / Galeri & FAQ] --> B[Pilih bagian atau item]
  B --> C[Ubah teks, pilih ikon bawaan, atau unggah & crop gambar ~300 KB]
  C --> D[Simpan otomatis / Simpan bagian]
  D --> E{Berhasil?}
  E -- Ya --> F[Web publik langsung berubah]
  E -- Tidak --> C
```

## 4. Kelola mobil, varian, warna, & foto
```mermaid
flowchart TD
  A[Pilih atau buat merek] --> B[Isi data mobil & spesifikasi ringkas + ikon]
  B --> C[Tambah / ubah varian, harga, & wilayah OTR]
  C --> D[Tambah warna + crop foto warna]
  D --> E[Crop & unggah foto per kelompok dan pilih foto utama]
  E --> F[Unggah brosur PDF]
  F --> G[Pastikan status Tampil aktif]
```

## 5. Galeri serah terima & testimoni terpadu
```mermaid
flowchart TD
  A[Menu Galeri & FAQ] --> B[Langkah 1: Pilih & crop foto serah terima]
  B --> C[Langkah 2: Isi nama mobil, kota, tanggal, nama pembeli, & testimoni]
  C --> D[Simpan ke tabel gallery & testimonials sekaligus]
```
