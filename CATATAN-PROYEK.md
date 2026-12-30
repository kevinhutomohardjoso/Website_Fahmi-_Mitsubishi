# Catatan Proyek: Website Sales Mobil (ILMAN — Mitsubishi)

Panduan ringkas kalau lupa **pakai apa saja**, **disimpan di mana**, dan **bagaimana cara instalasi / update**.

---

## 1. Teknologi & Layanan yang Dipakai

| Bagian | Pakai apa | Fungsi |
|---|---|---|
| **Frontend** | React 19 + Vite 6 + Tailwind CSS v4 + React Router 7 | Tampilan web publik, detail mobil (`/mobil/:id`), & panel admin (`/admin`) |
| **Database & Auth** | Supabase (PostgreSQL + RLS + Auth) | Menyimpan seluruh data teks, mobil, varian, harga, promo, leads, penjualan, dan login admin |
| **Penyimpanan Foto/PDF** | Supabase Storage (bucket: `media`) | Menyimpan foto mobil, foto warna, poster promo, galeri, logo, & brosur PDF |
| **Export/Import Excel** | `xlsx` (lazy-load di admin) | Export & import list **Varian & Harga OTR** format Excel (`.xlsx`, `.xls`, `.csv`) |
| **Repository Kode** | GitHub | Menyimpan riwayat kode & pemicu deploy otomatis |
| **Hosting Online** | Cloudflare Workers (`wrangler.jsonc` + `worker.js`) | Merakit & menayangkan website ke internet (folder `./dist`, mode SPA) |
| **Konfigurasi Cadangan** | `vercel.json` | Pengaturan rewrite SPA & header anti-cache jika sewaktu-waktu deploy ke Vercel |

---

## 2. Disimpan di Mana?

- **Kode lokal di komputer:**
  `d:\Data Kevin\Workspace\antigravity\Project utama\website fahmi`
- **Kode online (GitHub):**
  `https://github.com/kevinhutomohardjoso/Website_Fahmi-_Mitsubishi` (branch: `main`)
- **Database & file foto/brosur (Supabase):**
  - Tabel: `admins`, `profile`, `sections`, `brands`, `cars`, `variants`, `colors`, `car_photos`, `gallery`, `testimonials`, `benefits`, `faqs`, `credit_docs`, `promos`, `leads`, `sales`, `events`
  - Bucket foto/PDF: `media`
  - Skema SQL ada di: `supabase/schema.sql` dan data awal di `supabase/seed.sql`
- **Kunci rahasia lokal:**
  File `.env` di folder project (**tidak ikut di-push ke GitHub** karena dilindungi `.gitignore`). Contoh formatnya ada di `.env.example`:
  - `VITE_SUPABASE_URL` → alamat proyek Supabase
  - `VITE_SUPABASE_ANON_KEY` → **Publishable / Anon key** (jangan pernah pakai `service_role` / secret key di frontend!)
- **Catatan instalasi lama (detail langkah awal Cloudflare/Supabase):**
  `Abaikan/CATATAN-INSTALASI.md` dan `Catatan-Instalasi-Website.docx`

---

## 3. Cara Instalasi dari Nol (Di Komputer Baru)

1. **Clone repository:**
   ```bash
   git clone https://github.com/kevinhutomohardjoso/Website_Fahmi-_Mitsubishi.git
   cd Website_Fahmi-_Mitsubishi
   ```
2. **Install semua library:**
   ```bash
   npm install
   ```
3. **Buat file `.env`** (salin dari `.env.example`), lalu isi:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Jalankan di lokal:**
   ```bash
   npm run dev -- --host 127.0.0.1 --port 5173
   ```
   Buka `http://127.0.0.1:5173` (web publik) atau `http://127.0.0.1:5173/admin` (panel admin).
5. **Uji build produksi:**
   ```bash
   npm run build
   ```
   Hasil build keluar di folder `dist/`.

---

## 4. Setup Supabase (Kalau Membuat Database Baru)

1. Buat proyek baru di Supabase → buka **SQL Editor**.
2. Jalankan isi `supabase/schema.sql` (membuat semua tabel, aturan RLS, & bucket `media`).
3. Jalankan isi `supabase/seed.sql` (mengisi data awal).
4. Buka **Authentication → Users**:
   - Matikan pendaftaran publik (*sign up*).
   - Buat akun email + password admin.
   - Masukkan `user_id` akun tersebut ke tabel `admins`.
5. Buka **Authentication → URL Configuration**:
   - Isi **Site URL** dan **Redirect URLs** dengan URL website live dari Cloudflare.

---

## 5. Cara Update Website Setelah Live

- **Ganti teks, harga, foto, promo, ikon, atau warna:**
  Langsung login ke **`alamat-website/admin`** — perubahan otomatis tersimpan ke Supabase dan langsung tampil tanpa deploy ulang.
- **Ubah kode / desain / fitur:**
  ```bash
  git add .
  git commit -m "deskripsi perubahan"
  git push origin main
  ```
  Cloudflare Workers akan otomatis membangun (`npm run build`) dan menayangkan versi terbaru. Data di Supabase tetap aman.

---

## 6. Fitur Khusus yang Sudah Terpasang

- **Export & Import Excel (Admin → Mobil, varian & foto → Varian & Harga OTR):**
  - Format kolom standar: `Nama Unit | Manual atau Matic | Harga | OTR`
  - Mendukung file **dengan header maupun tanpa header**, dan otomatis mendeteksi urutan `OTR | Harga` maupun `Harga | OTR`.
  - Ada 2 opsi import: **Pertahankan data lama** atau **Ubah sepenuhnya dengan data baru**.
- **Promo Carousel:**
  - Adaptif untuk poster **portrait** maupun **landscape**, latar belakang blur halus menyelimuti kartu, tombol zoom poster, geser manual (swipe/panah/dot), dan auto-slide 6 detik.
- **Efek Visual & Responsif:**
  - **Mobile only:** kartu bertumpuk saat scroll (`position: sticky` + scale/opacity) di *Daftar Mobil*, *Galeri*, dan *Keunggulan*.
  - **Desktop & Mobile:** teks berjalan (infinite marquee CSS `@keyframes`) 2 baris (hitam & merah solid), tombol ghost panah `↗`, reveal bertahap, serta tilt 3D halus di Hero (desktop).
  - **Anti-cache HTML:** meta `Cache-Control: no-cache` di `index.html` dan aturan header di `vercel.json`.

---

## 7. Solusi Cepat Kalau Ada Masalah

- **Tampilan web tiba-tiba rusak / tanpa CSS setelah update:**
  Browser menyimpan cache `index.html` lama. Tekan **`Ctrl + Shift + R`** (hard refresh) atau buka di tab Incognito.
- **Promo sudah diupload tapi tidak muncul di web publik:**
  Cek **Tanggal Mulai** dan **Tanggal Berakhir** promo di admin — Supabase membandingkan dengan tanggal server asli (`Asia/Jakarta`).
- **Gagal login di `/admin` pada website live:**
  Pastikan URL live sudah terdaftar di **Supabase → Authentication → URL Configuration**.
- **Gagal import Excel varian:**
  Cek pesan error merah yang muncul langsung di dalam modal import. Pastikan setiap baris memiliki minimal nama unit dan angka harga yang valid.
