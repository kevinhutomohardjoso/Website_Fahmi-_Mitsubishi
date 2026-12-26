# Website Promosi Sales Mobil

Katalog mobil pribadi untuk sales resmi dealer dengan halaman admin terintegrasi. Status: **Tahap 1 selesai & aktif dikembangkan** (default profil: ILMAN · Sun Star Motors Mitsubishi Singosari Malang).

## Dokumen
| File | Isi |
|---|---|
| `PRD.md` | Fitur, menu admin, status tahapan |
| `USERFLOW.md` | Alur pengunjung & admin |
| `DATABASE.md` | Skema tabel & hak akses RLS Supabase |
| `AGENTS.md` | Aturan AI coding agent |
| `DESIGN.md` | Warna, tema terang/AMOLED gelap, & tipografi Apple |

## Teknologi
- **Frontend:** Vite + React + Tailwind CSS v4 + React Router + `@supabase/supabase-js`
- **Backend & Media:** Supabase (Auth, Postgres + RLS, Storage bucket `media`)
- **Deploy:** Cloudflare Pages (`npm run build` → `dist`)

## Struktur folder
```
src/
  public/       LandingPage.jsx, CarDetailPage.jsx
  admin/        AdminLoginPage.jsx, AdminPage.jsx, AdminDashboardTab.jsx,
                AdminSectionsTab.jsx, AdminCarsTab.jsx, AdminContentTab.jsx,
                AdminProfileTab.jsx, AdminThemeSeoTab.jsx
  components/   CustomSelect.jsx, ImageCropModal.jsx, IconPicker.jsx,
                Icons.jsx, StatusStates.jsx
  lib/          supabase.js, compressImage.js, theme.js, format.js, events.js,
                useSiteData.js
supabase/       schema.sql, seed.sql
public/images/  aset default & preview posisi bagian landing page
```

## Menjalankan di komputer
```bash
npm install
npm run dev
```
Isi `.env` dengan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Publishable / anon key, bukan service role).

## Pemasangan di Supabase
1. Jalankan `supabase/schema.sql` lalu `supabase/seed.sql` di SQL Editor Supabase.
2. Matikan pendaftaran publik di Auth Settings, buat user admin, lalu jalankan `insert into admins values ('ID_USER');`.
3. Build produksi: `npm run build` (output di `dist/`).
