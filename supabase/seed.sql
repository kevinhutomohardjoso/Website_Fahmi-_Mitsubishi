-- Data contoh awal (sesuai desain referensi) agar web langsung terisi 1:1.
-- Semua data ini bisa diubah atau dihapus lewat /admin.

update profile set
  sales_name = 'ILMAN',
  photo_url = '/images/sales-ilman.jpg',
  bio = 'Sales Promotor',
  whatsapp = '6282140989021',
  dealer_name = 'Sun Star Motors Mitsubishi Singosari Malang',
  dealer_address = 'Sun Star Motor Mitsubishi Singosari, Jl. Panglima Sudirman No.183, Pangetan, Pagentan, Kec. Singosari, Kabupaten Malang, Jawa Timur 65153',
  service_area = 'Jawa Timur',
  maps_url = 'https://maps.app.goo.gl/cKDPXhmwdC7p8zZH8?g_st=aw',
  official_account = 'BCA : 011. 314.62i54 / MANDIRI : 138.006749.6666 Atas nama : PT. Sun Star Motor',
  socials = '{
    "instagram": "https://www.instagram.com/ilman_mitsubishi_singosari?utm_source=qr&jplx=dTEwcnR4NG9vaDRh",
    "tiktok": "https://www.tiktok.com/@ilman.sales.mitsubishi",
    "open_hours": "08.30-16.30"
  }'::jsonb,
  color_primary = '#E60012',
  color_primary_dark = '#B3000F',
  seo_title = 'ILMAN · Sales Promotor Mitsubishi Singosari Malang',
  seo_description = 'Konsultasi langsung dengan sales resmi Mitsubishi Sun Star Motors Singosari Malang. Info harga OTR Jawa Timur, promo DP ringan, hingga test drive ke rumah.',
  wa_messages = '{
    "general": "Halo {sales}, saya mau konsultasi mobil baru.",
    "car": "Halo {sales}, saya tertarik dengan {mobil}.",
    "variant": "Halo {sales}, saya minat {mobil} {varian}.",
    "credit": "Halo {sales}, saya mau tanya info cicilan {mobil}.",
    "brochure": "Halo {sales}, tolong kirim brosur {mobil}."
  }'::jsonb
where id = 1;

update sections set title = 'Mobil baru Anda mulai dari satu chat', subtitle = 'Konsultasi langsung dengan sales resmi Mitsubishi. Dapatkan info harga OTR terbaru, promo DP ringan, hingga jadwal test drive langsung ke rumah Anda.', button_label = 'Lihat mobil', button_link = '#daftar-mobil', image_url = '/images/image_2.png', visible = true where key = 'hero';
update sections set title = 'Daftar mobil terbaru', subtitle = 'Harga OTR Jawa Timur. Klik mobil untuk melihat varian, warna, dan brosur.', visible = true where key = 'cars';
update sections set title = 'Kenapa konsultasi langsung dengan saya', visible = true where key = 'benefits';
update sections set title = 'Galeri serah terima & testimoni', subtitle = 'Dokumentasi pengiriman unit baru bersama pelanggan resmi dealer.', visible = true where key = 'gallery';
update sections set title = 'Pertanyaan yang sering ditanyakan', subtitle = 'Jawaban singkat seputar test drive di rumah, proses kredit, dan rekening resmi dealer.', visible = true where key = 'faq';
update sections set title = 'Alur pembelian mobil baru', subtitle = 'Berlaku untuk pembelian tunai, kredit, maupun tukar tambah unit lama.', visible = true where key = 'contact';
update sections set title = 'Lokasi dealer resmi', visible = true where key = 'location';
update sections set body = 'Bukan situs resmi merek Mitsubishi Motors Indonesia; situs promosi pribadi sales resmi dealer.', visible = true where key = 'footer';

-- Merek & Unit Mobil
do $$
declare
  v_brand uuid;
  v_xpander_cross uuid;
  v_xforce uuid;
  v_pajero uuid;
  v_triton uuid;
begin
  if not exists (select 1 from brands where name = 'Mitsubishi') then
    insert into brands (name) values ('Mitsubishi') returning id into v_brand;
  else
    select id into v_brand from brands where name = 'Mitsubishi' limit 1;
  end if;

  if not exists (select 1 from cars) then
    insert into cars (brand_id, name, category, description, status, featured, sort, specs) values
      (v_brand, 'Xpander Cross', 'MPV', 'MPV keluarga 7-penumpang dengan ketangguhan SUV dan ground clearance 225 mm.', 'promo', false, 1,
       '[{"label":"Mesin","value":"1.5L MIVEC DOHC 16 Valve"},{"label":"Transmisi","value":"CVT & Manual 5-Speed"},{"label":"Ground Clearance","value":"225 mm"},{"label":"Kapasitas","value":"7 Penumpang"}]'::jsonb)
      returning id into v_xpander_cross;

    insert into cars (brand_id, name, category, description, status, featured, sort, specs) values
      (v_brand, 'All New Xforce Ultimate 2026', 'Crossover', 'Compact SUV modern dengan Dynamic Sound Yamaha Premium dan 4 mode berkendara.', 'ready', true, 2,
       '[{"label":"Mesin","value":"1.5L MIVEC"},{"label":"Transmisi","value":"CVT"},{"label":"Audio","value":"Dynamic Sound Yamaha Premium"},{"label":"Kapasitas","value":"5 Penumpang"}]'::jsonb)
      returning id into v_xforce;

    insert into cars (brand_id, name, category, description, status, featured, sort, specs) values
      (v_brand, 'Pajero Sport Dakar', 'SUV', 'SUV tangguh bermesin diesel 2.4L MIVEC Turbo dengan kenyamanan kabin premium.', 'ready', false, 3,
       '[{"label":"Mesin","value":"2.4L MIVEC Turbocharged"},{"label":"Transmisi","value":"8-Speed Automatic"},{"label":"Tenaga","value":"181 PS"},{"label":"Kapasitas","value":"7 Penumpang"}]'::jsonb)
      returning id into v_pajero;

    insert into cars (brand_id, name, category, description, status, featured, sort, specs) values
      (v_brand, 'All New Triton 4x4', 'Niaga', 'Double cabin 4x4 bertenaga untuk medan berat operasional dan tambang.', 'indent', false, 4,
       '[{"label":"Mesin","value":"2.4L Turbo Diesel"},{"label":"Penggerak","value":"4x4 Super Select"},{"label":"Transmisi","value":"Manual 6-Speed / AT"}]'::jsonb)
      returning id into v_triton;

    -- Varian
    insert into variants (car_id, name, price, price_region, sort) values
      (v_xpander_cross, 'Xpander Cross MT', 325650000, 'OTR Jakarta Selatan', 1),
      (v_xpander_cross, 'Xpander Cross Premium CVT', 351650000, 'OTR Jakarta Selatan', 2),
      (v_xforce, 'Xforce Exceed CVT', 381900000, 'OTR Jakarta Selatan', 1),
      (v_xforce, 'Xforce Ultimate CVT', 414900000, 'OTR Jakarta Selatan', 2),
      (v_pajero, 'Pajero Sport Exceed 4x2 AT', 567100000, 'OTR Jakarta Selatan', 1),
      (v_pajero, 'Pajero Sport Dakar 4x2 AT', 650700000, 'OTR Jakarta Selatan', 2),
      (v_triton, 'Triton DC GLS 4x4 MT', 447000000, 'OTR Jakarta Selatan', 1);

    -- Warna
    insert into colors (car_id, name, hex, sort) values
      (v_xpander_cross, 'Quartz White Pearl', '#F5F5F5', 1),
      (v_xpander_cross, 'Jet Black Mica', '#18181B', 2),
      (v_xpander_cross, 'Graphite Gray', '#52525B', 3),
      (v_xpander_cross, 'Green Bronze', '#4A5546', 4);

    -- Foto
    insert into car_photos (car_id, section, url, title, caption, is_cover, sort) values
      (v_xpander_cross, 'eksterior', '/images/image_3.png', 'Tampak depan Dynamic Shield', 'Desain gril tegas dengan lampu LED T-Shape dan ground clearance 225 mm.', true, 1),
      (v_xforce, 'eksterior', '/images/image_2.png', 'All New Xforce Ultimate 2026', 'Desain Silky & Solid dengan lampu LED T-Shape ikonik.', true, 1),
      (v_pajero, 'eksterior', '/images/image_4.png', 'Pajero Sport Dakar', 'Ketangguhan SUV flagship Mitsubishi.', true, 1),
      (v_triton, 'eksterior', '/images/image_2.png', 'All New Triton 4x4', 'Siap melibas segala medan kerja.', true, 1);
  end if;
end $$;

-- Keunggulan
insert into benefits (title, body, sort)
select * from (values
  ('Respon cepat & transparan', 'Info hitungan DP, cicilan, dan diskon resmi dijelaskan jelas di awal tanpa biaya tersembunyi.', 1),
  ('Unit test drive diantar', 'Cukup jadwalkan lewat WhatsApp, unit test drive bisa diantar ke rumah atau kantor Anda di area Jabodetabek.', 2),
  ('Dibantu sampai serah terima', 'Pengajuan berkas kredit, tukar tambah mobil lama, hingga pengiriman unit dan STNK dipantau tuntas.', 3)
) as v(title, body, sort)
where not exists (select 1 from benefits);

-- Galeri & Testimoni
insert into gallery (url, car_name, brand_name, city, taken_on, sort)
select * from (values
  ('/images/image_5.png', 'Xpander Cross', 'Mitsubishi', 'Kemang', '2026-12-10'::date, 1),
  ('/images/image_6.png', 'Xforce Ultimate', 'Mitsubishi', 'BSD City', '2026-12-05'::date, 2),
  ('/images/image_7.png', 'Pajero Sport Dakar', 'Mitsubishi', 'Pondok Indah', '2026-11-22'::date, 3),
  ('/images/image_8.png', 'Xpander Ultimate', 'Mitsubishi', 'Bekasi', '2026-11-15'::date, 4)
) as v(url, car_name, brand_name, city, taken_on, sort)
where not exists (select 1 from gallery);

insert into testimonials (buyer_name, body, sort)
select * from (values
  ('Bapak Hendra Wijaya', 'Proses kredit dibantu dari awal sampai STNK jadi. Hitungan cicilan sesuai janji.', 1),
  ('Ibu Ratna Sari', 'Unit test drive diantar ke kantor. Tukar tambah mobil lama langsung beres.', 2),
  ('Bapak Aditya Nugroho', 'Pelayanan ramah dan cepat, unit dikirim tepat waktu sesuai jadwal keluarga.', 3),
  ('Keluarga Bapak Dimas', 'Semua promo dan bonus aksesori resmi dijelaskan transparan sejak awal.', 4)
) as v(buyer_name, body, sort)
where not exists (select 1 from testimonials);

-- Tanya Jawab
insert into faqs (question, answer, sort)
select * from (values
  ('Apakah bisa test drive di rumah?', 'Bisa. Silakan kirim alamat dan pilihan hari lewat WhatsApp, unit test drive akan kami jadwalkan tanpa biaya tambahan untuk area Malang & Jawa Timur.', 1),
  ('Berapa lama proses kredit sampai unit dikirim?', 'Untuk unit berstatus Ready dan berkas lengkap, proses persetujuan leasing memakan waktu 2–4 hari kerja sebelum jadwal pengiriman unit.', 2),
  ('Ke mana pembayaran DP atau booking fee ditransfer?', 'Semua pembayaran resmi hanya ditransfer ke rekening PT. Sun Star Motor (BCA / Mandiri), bukan ke rekening pribadi sales.', 3)
) as v(question, answer, sort)
where not exists (select 1 from faqs);

-- Syarat Kredit
insert into credit_docs (applicant, item, sort)
select * from (values
  ('karyawan', 'KTP pemohon & pasangan (jika menikah)', 1),
  ('karyawan', 'Kartu Keluarga & NPWP', 2),
  ('karyawan', 'Slip gaji / SKU & mutasi rekening 3 bulan', 3),
  ('karyawan', 'PBB rumah atau surat keterangan domisili', 4)
) as v(applicant, item, sort)
where not exists (select 1 from credit_docs);
