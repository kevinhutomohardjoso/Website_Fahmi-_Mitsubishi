---
name: "Dealer Mobil"
description: "Sistem desain katalog sales mobil resmi dengan aksen merah dealer, tombol WhatsApp hijau, serta tipografi Barlow dan Inter."
---

# Aturan warna dan font

Tata letak mengikuti gambar referensi. Warna dan font mengikuti file ini, kecuali pemilik meminta lain.

## Overview

Antarmuka katalog mobil pribadi (mobile-first dan responsif desktop) untuk sales resmi yang mengarahkan calon pembeli ke konsultasi WhatsApp. Gaya visualnya bersih, tegas, dan berorientasi konversi: latar putih bersih, kartu abu-abu lembut, teks arang gelap yang mudah dibaca, aksen merah dealer sekitar 10% tampilan untuk titik fokus utama, serta hijau khusus untuk tombol WhatsApp.

## Colors

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--primary` | `#E60012` | Tombol utama, label promo, garis aksen |
| `--primary-dark` | `#B3000F` | Tombol saat ditekan |
| `--bg` | `#FFFFFF` | Latar utama |
| `--surface` | `#F3F4F5` | Latar bagian dan kartu |
| `--muted` | `#6B7075` | Keterangan |
| `--text` | `#1C1F22` | Judul, teks, latar footer |
| `--whatsapp` | `#0B7A3E` | Khusus tombol WhatsApp |

- Merah sekitar 10% tampilan saja.
- Teks di atas merah, hijau, atau arang berwarna putih.
- Jangan menulis kode warna langsung di komponen; pakai token.
- `--primary` dan `--primary-dark` bisa diganti dari admin (ganti merek). Cek teksnya tetap terbaca.
- Cocokkan merah dengan panduan merek dari dealer.
- **Mode Tampilan (Light & AMOLED)**: Tersedia toggle ikon saja (`#themeToggleBtn`) untuk berpindah antara **Light Mode** (bawaan) dan **AMOLED Mode** (`html[data-theme="amoled"]`). Pada AMOLED Mode, latar utama menggunakan hitam murni (`#000000`), permukaan kartu `#0B0B0D`, state hover `#16161B`–`#18181D`, input `#111114`, garis tepi `#242429`, teks utama `#F5F5F7`, teks sekunder `#A1A1AA`, dan aksen promo/merah terang `#FF7A85` agar tetap kontras.

```yaml
colors:
  primary: "#E60012"
  on-primary: "#FFFFFF"
  primary-dark: "#B3000F"
  on-primary-dark: "#FFFFFF"
  bg: "#FFFFFF"
  on-bg: "#1C1F22"
  surface: "#F3F4F5"
  on-surface: "#1C1F22"
  muted: "#6B7075"
  text: "#1C1F22"
  on-text: "#FFFFFF"
  whatsapp: "#0B7A3E"
  on-whatsapp: "#FFFFFF"
  outline: "#E2E5E8"
  promo-bg: "#FFF1F2"
  on-promo: "#B3000F"
```

## Typography

- Judul dan nama mobil: **Barlow** 600 dan 700.
- Teks, harga, form, admin: **Inter** 400 dan 600.
- Cadangan: `sans-serif`.

| Elemen | HP | Layar lebar |
|---|---|---|
| Judul halaman | 28px | 40px |
| Judul bagian | 22px | 28px |
| Nama mobil | 20px | 22px |
| Harga | 18px | 20px |
| Teks isi | 16px | 16px |
| Keterangan | 13px | 14px |

- Tinggi baris: judul 1.2, teks isi 1.6.
- Kalimat biasa, bukan huruf kapital semua.
- Tombol minimal setinggi 44px.

```yaml
typography:
  display-lg:
    fontFamily: "Barlow"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Barlow"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Barlow"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Barlow"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Barlow"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg-mobile:
    fontFamily: "Barlow"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  price-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  price-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  caption-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  caption-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Menggunakan grid fleksibel pada layar HP (mulai 360px, 1 kolom) dan grid dengan lebar maksimum 1200px pada layar lebar (2 hingga 4 kolom untuk daftar mobil). Skala jarak kelipatan 4px dan 8px menjaga ritme antar bagian dan keterbacaan pada layar kecil.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 16px
```

## Elevation & Depth

Hierarki visual mengandalkan perbedaan warna permukaan (`bg` putih vs `surface` abu-abu lembut) dan garis tepi tipis (`outline`) yang bersih, bukan bayangan tebal. Kartu filter yang melayang di atas perbatasan hero menggunakan bayangan halus agar terpisah jelas dari latar gelap hero.

## Shapes

Sudut membulat sedang untuk kesan modern, profesional, dan ramah pada perangkat sentuh. Tombol utama minimal setinggi 44px agar nyaman ditekan di HP.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transisi cepat dan fungsional untuk umpan balik tombol serta perpindahan galeri foto mobil. Pada Landing Page tersedia indikator progres scroll di bagian atas, animasi masuk & paralaks ringan pada Hero, serta `IntersectionObserver` scroll-reveal per bagian yang menghormati preferensi `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Gaya bahasa Indonesia yang ramah, profesional, lugas, dan membantu calon pembeli mengambil keputusan tanpa tekanan. Gunakan kalimat biasa (sentence case), hindari huruf kapital semua. Format harga menggunakan Rupiah (`Rp 265.000.000` atau `Mulai Rp 265 jt`). Setiap ajakan bertindak (CTA) memakai kata kerja yang jelas seperti "Lihat detail", "Chat WhatsApp", "Tanya cicilan", atau "Jadwalkan test drive".

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-promo`, `badge-ready`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-primary-whatsapp`, `button-secondary`, `button-icon`, `button-theme-toggle`, `button-with-icon`, `button-segmented`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
