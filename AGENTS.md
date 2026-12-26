# Aturan untuk AI coding agent

Baca `PRD.md`, `USERFLOW.md`, `DATABASE.md`, dan `DESIGN.md` sebelum menulis kode.

## Cara kerja
- Kerjakan sesuai cakupan tahap yang diminta; jangan menambah fitur di luar PRD tanpa konfirmasi.
- Jelaskan rencana singkat sebelum mengubah banyak file.
- Jangan mengarang harga, dealer, atau testimoni; gunakan data dari database atau yang diberikan pemilik.

## Status tahapan
- **Tahap 1 (Selesai):** Proyek, koneksi Supabase, login admin, profil & WA, tampilan & SEO, bagian landing page + preview posisi, katalog merek/mobil/varian/warna/foto/brosur, halaman publik & detail mobil (`/mobil/:id`), galeri & testimoni terpadu, keunggulan, FAQ, syarat kredit, pencatatan `events`, crop & kompresi foto ~300 KB, serta built-in `IconPicker`.
- **Tahap 2 (Selesai):** Dashboard ringkasan `events`, manajemen calon pembeli (`leads`), pengingat follow-up harian, catatan penjualan (`sales`) vs target bulanan, serta backup/ekspor `.json` & `.csv` di admin.
- **Tahap 3 (Selesai):** Promo terjadwal otomatis (`promos` dengan crop banner + tanggal mulai/berakhir). Fitur tukar tambah dihapus sesuai permintaan pemilik.

## Teknis
- Detail mobil adalah halaman tersendiri (`/mobil/:id`), bukan popup. Uji tombol kembali, muat ulang, dan buka tautan langsung.
- Vite + React + Tailwind v4 + `supabase-js`. Dependensi seminimal mungkin.
- Mobile first (360 px). Antarmuka bahasa Indonesia, harga format Rupiah.
- Tidak ada teks, gambar, nomor, atau nama yang ditulis mati tanpa pengaturan; semua bisa diubah dari admin/database.
- Setiap unggah gambar admin wajib melewati pratinjau + crop (`ImageCropModal`) dan kompresi browser ~300 KB sebelum masuk Storage.
- Setiap item ber-ikon wajib mendukung pemilihan ikon bawaan (`IconPicker`).
- Warna (termasuk mode terang & AMOLED gelap) dan tipografi mengikuti `DESIGN.md`.
- Sediakan tampilan untuk data kosong, sedang memuat (kata sambutan), dan gagal.

## Keamanan
- RLS aktif di semua tabel.
- Kunci `service_role` tidak boleh ada di frontend atau repository.
- Data calon pembeli tertutup tanpa login.
- Jangan menghapus data tanpa persetujuan.

## Sebelum menyatakan selesai
- `npm run build` berhasil tanpa error.
- Cek tiap teks, ikon, dan gambar publik bisa diubah dari admin.
- Laporkan apa saja yang belum diuji di browser.
