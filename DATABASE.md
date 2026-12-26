# Database (Supabase / Postgres)

Skema lengkap tersedia di `supabase/schema.sql` dan data awal di `supabase/seed.sql`.

## Peta tabel
| Tabel | Untuk |
|---|---|
| `admins` | Daftar `user_id` admin yang berhak mengubah data & Storage |
| `profile` | Data sales (ILMAN), WhatsApp, sosmed & pengaturan UI (`socials` JSONB), dealer, Maps, rekening resmi, branding, SEO, template WA |
| `sections` | 15 bagian landing page (`title`, `subtitle`, `body`, `image_url`, `button_label`, `button_link`, `visible`, `sort`), termasuk isi kartu promo detail mobil (`promo`), pesan warna kosong (`cars`), & langkah alur (`contact`) |
| `brands`, `cars`, `variants`, `colors`, `car_photos` | Katalog merek, unit mobil (termasuk `specs` JSONB `{icon, label, value}`), harga & wilayah OTR, warna, foto per kelompok |
| `gallery`, `testimonials` | Foto serah terima & testimoni pembeli (diinput terpadu di admin) |
| `benefits`, `faqs`, `credit_docs` | Keunggulan layanan (`icon`, `title`, `body`), Tanya Jawab, & checklist syarat kredit |
| `promos` | Promo terjadwal dengan tanggal mulai & berakhir (Tahap 3) |
| `leads`, `sales`, `events` | Calon pembeli, penjualan, & statistik klik/kunjungan |

## Pembaruan skema terbaru
- `benefits.icon` (`text`): menyimpan ID ikon bawaan (`IconPicker`) untuk tiap keunggulan layanan.
- `cars.specs` (`jsonb`): mendukung objek `{ "icon": "...", "label": "...", "value": "..." }` agar ikon spesifikasi bisa diatur dari admin.
- `credit_docs.applicant`: mendukung `'perorangan'`, `'karyawan'`, `'wiraswasta'`, `'perusahaan'`.

## Hak akses & keamanan (RLS)
- RLS aktif di semua tabel dan bucket Storage `media`.
- Pengunjung (`anon`) hanya boleh membaca data publik aktif dan memasukkan baris ke `events`.
- Admin (`authenticated` yang terdaftar di `admins` via `is_admin()`) dapat mengelola seluruh tabel dan file Storage `media`.
- Penghapusan gambar dari admin turut menghapus file terkait di Storage `media` melalui `removeMediaByUrl`.
