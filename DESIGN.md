# Aturan warna, tema, dan font

Tata letak mengikuti gambar referensi dengan gaya bersih ala Apple (compact, kontras jelas, tanpa elemen dekoratif berlebihan).

## Warna
| Token | Light Mode | AMOLED Dark Mode | Dipakai untuk |
|---|---|---|---|
| `--primary` | `#E60012` | `#E60012` | Tombol utama, label promo, aksen |
| `--primary-dark` | `#B3000F` | `#B3000F` | Tombol saat ditekan / hover |
| `--bg` | `#FFFFFF` | `#000000` | Latar utama & kartu |
| `--surface` | `#F3F4F5` | `#121316` | Latar bagian & input |
| `--outline` | `#E5E7EB` | `#24262B` | Garis batas kartu & pembagi |
| `--muted` | `#6B7075` | `#9CA3AF` | Keterangan sekunder |
| `--text` | `#1C1F22` | `#F3F4F6` | Judul, teks utama, footer |
| `--whatsapp` | `#0B7A3E` | `#0B7A3E` | Khusus tombol WhatsApp |

- Tema mendukung **Light Mode** dan **AMOLED Dark Mode** (tanpa merusak Light Mode).
- Teks di atas merah, hijau, atau gelap berwarna putih.
- `--primary` dan `--primary-dark` dapat diubah langsung dari menu admin **Tampilan & SEO**.

## Font (Apple System Stack + Fallback)
- Font utama menggunakan stack sistem Apple: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Arial, sans-serif`.
- Komponen select/dropdown memakai `CustomSelect` agar konsisten di Light & AMOLED Dark Mode.
- Tombol utama responsif dan nyaman disentuh mulai lebar 360 px.
- Halaman detail mobil (`/mobil/:id`) memakai latar otomotif abu-abu netral halus (grid teknis, dial tachometer, siluet velg) agar bersih dan tidak kosong.
