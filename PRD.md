# PRD: Website Promosi Sales Mobil

Versi 1.0 (sinkron dengan implementasi Tahap 1). Warna & tipografi di `DESIGN.md`.

## 1. Tujuan
Katalog mobil pribadi (mobile first) untuk sales resmi dealer yang membawa calon pembeli ke WhatsApp, dengan seluruh teks, gambar, ikon, dan susunan bagian dapat dikelola dari menu admin tanpa menyentuh kode.

## 2. Pengguna
- **Calon pembeli:** menjelajah katalog, melihat detail unit, memilih warna/varian, lalu menghubungi sales via WhatsApp atau form penawaran/test drive.
- **Admin (sales atau pembuat):** mengelola seluruh isi web, mengunggah & crop gambar, dan memantau statistik pengunjung dari HP maupun desktop.

## 3. Web publik

### Landing page (urutan & visibilitas diatur dari admin)
- **Header:** logo/inisial, nama sales, jabatan, tombol tema terang/AMOLED gelap, & tombol WhatsApp.
- **Hero:** foto & profil sales, dealer, judul, subjudul, tombol pill CTA + ikon official Instagram/TikTok/Facebook sejajar, 3 chip keunggulan, & kartu unit unggulan.
- **Daftar mobil & filter:** pencarian nama/merek, filter transmisi, kategori cepat, & batas harga; kartu unit menampilkan status, jumlah varian, harga mulai, tombol suka, & tombol ke halaman detail.
- **Keunggulan layanan:** ikon pilihan admin + judul + penjelasan.
- **Galeri penjualan & testimoni:** kartu foto serah terima yang dipasangkan dengan nama pembeli & testimoni.
- **Tanya jawab (FAQ) & Syarat kredit perorangan:** akordeon FAQ + kartu checklist dokumen syarat kredit dengan judul, badge estimasi proses, dan catatan bawah yang dapat diubah dari admin.
- **Anti-penipuan & Rekening resmi:** peringatan transaksi aman & info rekening resmi PT dealer.
- **Alur pembelian mobil baru:** langkah-langkah (ikon, label, judul, deskripsi) yang dapat disesuaikan dari admin.
- **Lokasi dealer & Footer:** alamat, area layanan, jam buka, tautan Google Maps, & disclaimer.
- **Tahap 3 (disiapkan):** Banner promo terjadwal (`promos`) & form tukar tambah interaktif.

### Halaman detail mobil (`/mobil/:id`)
1. Tombol kembali ke daftar mobil & badge merek/kategori, di atas latar belakang ornamen otomotif netral.
2. Galeri foto per kelompok (**Eksterior**, **Interior**, **Keamanan**, **Performa**) dengan thumbnail strip & zoom lightbox.
3. Status unit tunggal (`Unit Ready` / `Promo` / `Indent`), nama, harga mulai + wilayah OTR, & deskripsi.
4. Pilihan warna beserta pratinjau foto warna (atau pesan custom yang dapat diatur dari admin jika warna belum diisi).
5. Unduh brosur PDF, tombol WhatsApp/Tanya cicilan, serta kartu **Keuntungan pembelian bulan ini** (judul, badge, poin & ikon diatur dari admin).
6. Daftar **Varian dan harga OTR** dengan tombol *Minta penawaran* per varian.
7. **Spesifikasi ringkas** bergaya tabel brosur dengan ikon pilihan admin (`IconPicker`).
8. Form **Jadwalkan test drive atau minta penawaran** yang meneruskan data langsung ke WhatsApp + mencatat `events`.

## 4. Admin (`/admin`)
- **Dashboard:** statistik `events` (pengunjung, tampilan mobil, klik WA, form dibuka/dikirim) dengan grafik 7 hari & filter periode (hari/bulan/tahun/rentang tanggal/semua).
- **Hero & Katalog:** atur judul/subjudul Hero, chip keunggulan, badge foto Hero, unit unggulan, jumlah unit tampil awal di katalog, & disclaimer footer.
- **Bagian Landing:** daftar 15 bagian lengkap dengan thumbnail preview posisi (bisa di-zoom), switch tampil/sembunyi, urutan, & form field spesifik per bagian (termasuk **IconPicker** untuk poin promo & langkah alur, serta crop gambar).
- **Mobil, varian & foto:** manajemen merek (tambah/arsipkan), tambah/ubah/hapus/sembunyikan mobil, editor terstruktur **Spesifikasi ringkas** dengan **IconPicker**, manajemen varian & wilayah OTR (tambah/ubah/hapus), warna + foto warna, brosur PDF, & galeri foto per kelompok dengan foto utama.
- **Galeri & FAQ:**
  - **Galeri & Testimoni (Terpadu):** langkah 1 pilih & crop foto serah terima, langkah 2 isi detail mobil & testimoni pembeli.
  - **Keunggulan Layanan:** tambah/ubah/hapus/sembunyikan lengkap dengan **IconPicker**.
  - **Tanya Jawab / FAQ:** tambah/hapus/sembunyikan.
  - **Syarat Kredit Perorangan:** ubah judul kartu, badge proses, catatan bawah, serta tambah/ubah/hapus daftar checklist dokumen.
- **Profil & WA:** foto sales (dengan crop), data sales, WhatsApp, media sosial, area layanan, dealer, alamat, Maps, rekening resmi, template pesan WA, serta pembaruan email/password admin.
- **Tampilan & SEO:** warna utama & gelap, logo, favicon, gambar pratinjau tautan (dengan crop), judul/deskripsi SEO, & tampilan halaman login admin.

Semua unggahan foto di admin melalui modal **Pratinjau & Crop (`ImageCropModal`)** serta kompresi otomatis ~300 KB sebelum dikirim ke Supabase Storage.
