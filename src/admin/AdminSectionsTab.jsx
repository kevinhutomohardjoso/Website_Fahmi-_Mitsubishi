import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { supabase, uploadMediaFile, removeMediaByUrl } from '../lib/supabase';
import CustomSelect from '../components/CustomSelect';
import ImageCropModal from '../components/ImageCropModal';
import IconPicker from '../components/IconPicker';

const SECTION_LABELS = {
  header: 'Header (Menu atas)',
  hero: 'Hero (Bagian atas utama)',
  promo: 'Promo & keuntungan (Detail mobil)',
  featured: 'Mobil unggulan',
  cars: 'Daftar mobil',
  benefits: 'Keunggulan (Kenapa lewat saya)',
  gallery: 'Galeri penjualan',
  testimonials: 'Testimoni',
  credit: 'Syarat kredit (Kartu di sebelah FAQ)',
  trade_in: 'Tukar tambah (Form interaktif)',
  faq: 'Tanya jawab (FAQ)',
  antifraud: 'Anti-penipuan & rekening resmi',
  contact: 'Alur pembelian & kontak',
  location: 'Lokasi dealer',
  footer: 'Footer (Bagian bawah)',
};

const SECTION_FIELD_CONFIG = {
  header: {
    fields: [],
    note: 'Nama sales, jabatan, dan logo diatur di menu "Profil & WA" dan "Tampilan & SEO".',
  },
  hero: {
    fields: ['title', 'subtitle', 'button_label', 'button_link', 'image'],
    labels: {
      title: 'Judul utama Hero',
      subtitle: 'Subjudul Hero',
      button_label: 'Teks tombol utama',
      button_link: 'Tujuan tombol (#daftar-mobil)',
    },
  },
  promo: {
    fields: ['title', 'subtitle', 'body'],
    labels: {
      title: 'Judul kartu promo detail mobil',
      subtitle: 'Label badge (contoh: Promo)',
      body: 'Daftar keuntungan (1 baris = 1 poin)',
    },
    note: 'Kartu ini tampil di halaman detail mobil di bawah tombol WhatsApp.',
  },
  featured: {
    fields: ['title', 'subtitle'],
    note: 'Unit unggulan di Hero dipilih di menu "Hero & Katalog" atau centang Unggulan di "Mobil, varian & foto".',
  },
  cars: {
    fields: ['title', 'subtitle', 'body'],
    labels: {
      title: 'Judul daftar mobil',
      subtitle: 'Keterangan harga OTR di bawah judul',
      body: 'Pesan jika pilihan warna mobil belum diisi (halaman detail)',
    },
    note: 'Unit mobil, varian, dan harga dikelola di menu "Mobil, varian & foto".',
  },
  benefits: {
    fields: ['title', 'subtitle'],
    note: 'Poin keunggulan layanan dikelola di menu "Galeri & FAQ".',
  },
  gallery: {
    fields: ['title', 'subtitle'],
    note: 'Foto serah terima & testimoni dikelola di menu "Galeri & FAQ".',
  },
  testimonials: {
    fields: ['title', 'subtitle'],
    note: 'Testimoni pembeli tampil menyatu pada kartu Galeri serah terima.',
  },
  credit: {
    fields: ['title', 'subtitle', 'body'],
    labels: {
      title: 'Judul kartu syarat kredit',
      subtitle: 'Badge estimasi proses (contoh: 2–4 Hari Kerja)',
      body: 'Catatan bawah kartu syarat kredit',
    },
    note: 'Daftar dokumen checklist syarat kredit dikelola di menu "Galeri & FAQ" → bagian Syarat Kredit Perorangan.',
  },
  trade_in: {
    fields: ['title', 'subtitle', 'button_label'],
    labels: {
      title: 'Judul bagian tukar tambah',
      subtitle: 'Subjudul ajakan tukar tambah',
      button_label: 'Teks tombol kirim ke WhatsApp',
    },
    note: 'Form tukar tambah interaktif (merek, tahun, km, minat unit baru) otomatis tampil di landing page bila bagian ini aktif.',
  },
  faq: {
    fields: ['title', 'subtitle'],
    note: 'Daftar pertanyaan & jawaban dikelola di menu "Galeri & FAQ".',
  },
  antifraud: {
    fields: ['title', 'body'],
    labels: { title: 'Judul peringatan rekening resmi', body: 'Catatan keamanan tambahan' },
    note: 'Nomor rekening resmi dealer diisi di menu "Profil & WA".',
  },
  contact: {
    fields: ['title', 'subtitle', 'button_label', 'body'],
    labels: {
      title: 'Judul alur pembelian',
      subtitle: 'Subjudul alur pembelian',
      button_label: 'Keterangan kanan (contoh: Transparan dari awal hingga serah terima)',
      body: 'Daftar langkah (1 baris = Label | Judul | Deskripsi)',
    },
    note: 'Gunakan tanda "|" untuk memisahkan label langkah, judul, dan penjelasan (1 baris = 1 langkah).',
  },
  location: {
    fields: ['title', 'subtitle', 'body'],
    labels: {
      title: 'Judul bagian lokasi dealer',
      subtitle: 'Visi perusahaan',
      body: 'Misi perusahaan',
    },
    note: 'Nama dealer, alamat, area layanan, jam buka, dan Google Maps diisi di menu "Profil & WA".',
  },
  footer: {
    fields: ['body'],
    labels: { body: 'Disclaimer footer (keterangan bukan situs resmi merek)' },
    note: 'Nama sales, jabatan, dan media sosial otomatis diambil dari "Profil & WA".',
  },
};

const DEFAULT_PROMO_BODY =
  'Konsultasi DP ringan & pilihan tenor fleksibel\nGaransi resmi dealer & layanan purna jual\nBisa jadwalkan test drive langsung ke rumah';

const DEFAULT_CONTACT_BODY =
  'Langkah pertama | Pilih unit & hitung simulasi | Konsultasi promo DP ringan, pilihan tenor, dan estimasi cicilan sesuai anggaran keluarga Anda.\n' +
  'Langkah kedua | Coba unit test drive di rumah | Unit test drive kami antarkan langsung ke rumah atau kantor Anda tanpa biaya tambahan.\n' +
  'Langkah ketiga | Verifikasi berkas & kirim unit | Pembayaran resmi hanya ke rekening dealer hingga unit baru dan STNK tiba di tangan Anda.';

const DEFAULT_CARS_COLOR_NOTE =
  'Pilihan warna resmi tersedia lengkap. Hubungi kami via WhatsApp untuk cek stok warna dan foto unit terbaru.';

const DEFAULT_LOCATION_VISI =
  'Menjadi merek yang paling andal di Indonesia (To be the Most Reliable Brand in Indonesia).';

const DEFAULT_LOCATION_MISI =
  'Memberdayakan petualangan hidup masyarakat Indonesia serta meningkatkan kualitas hidup melalui produk, layanan, dan SDM terbaik.';

function hydrateSections(list) {
  return (list || [])
    .filter((s) => s.key !== 'trade_in')
    .map((s) => {
    if (s.key === 'location') {
      return {
        ...s,
        title: s.title || 'Lokasi dealer resmi',
        subtitle: s.subtitle || DEFAULT_LOCATION_VISI,
        body: s.body || DEFAULT_LOCATION_MISI,
      };
    }
    if (s.key === 'cars') {
      return {
        ...s,
        body: s.body || DEFAULT_CARS_COLOR_NOTE,
      };
    }
    if (s.key === 'promo') {
      return {
        ...s,
        title: s.title || 'Keuntungan pembelian bulan ini',
        subtitle: s.subtitle ?? 'Promo',
        body: s.body || DEFAULT_PROMO_BODY,
      };
    }
    if (s.key === 'contact') {
      return {
        ...s,
        title: s.title || 'Alur pembelian mobil baru',
        subtitle: s.subtitle || 'Berlaku untuk pembelian tunai, kredit, maupun tukar tambah unit lama.',
        button_label: s.button_label ?? 'Transparan dari awal hingga serah terima',
        body: s.body || DEFAULT_CONTACT_BODY,
      };
    }
    return s;
  });
}

export default function AdminSectionsTab({ sections, profile, cars, view = 'sections', onSaved, notify }) {
  const [items, setItems] = useState(() => hydrateSections(sections));
  useEffect(() => {
    setItems(hydrateSections(sections));
  }, [sections]);
  const [savingKey, setSavingKey] = useState('');
  const [uploadingKey, setUploadingKey] = useState('');
  const [expandedKey, setExpandedKey] = useState('');
  const [zoomSection, setZoomSection] = useState(null);
  const [cropState, setCropState] = useState(null); // { key, currentUrl, file }

  const heroSection = sections.find((s) => s.key === 'hero');
  const footerSection = sections.find((s) => s.key === 'footer');
  const uiCfg = profile?.socials || {};

  const [heroForm, setHeroForm] = useState({
    title: heroSection?.title || 'Mobil baru Anda mulai dari satu chat',
    subtitle: heroSection?.subtitle || '',
    chip1: uiCfg.hero_chip1 || 'Test drive ke rumah',
    chip1Icon: uiCfg.hero_chip1_icon || 'directions_car',
    chip2: uiCfg.hero_chip2 || 'Dibantu proses kredit',
    chip2Icon: uiCfg.hero_chip2_icon || 'verified',
    chip3: uiCfg.hero_chip3 || 'Tukar tambah mobil lama',
    chip3Icon: uiCfg.hero_chip3_icon || 'swap_horiz',
    badge: uiCfg.hero_badge || 'Unit Terbaru 2026',
    badgeIcon: uiCfg.hero_badge_icon || 'new_releases',
    heroCarId: uiCfg.hero_car_id || (cars[0]?.id || ''),
    catalogLimit: uiCfg.catalog_limit || '4',
    footerDisclaimer: footerSection?.body || '',
  });
  const [savingHero, setSavingHero] = useState(false);

  const handleSaveHero = async (e) => {
    e.preventDefault();
    setSavingHero(true);
    try {
      const selectedCar = cars.find((c) => c.id === heroForm.heroCarId);
      const nextSocials = {
        ...(profile?.socials || {}),
        hero_chip1: heroForm.chip1.trim(),
        hero_chip1_icon: heroForm.chip1Icon || 'directions_car',
        hero_chip2: heroForm.chip2.trim(),
        hero_chip2_icon: heroForm.chip2Icon || 'verified',
        hero_chip3: heroForm.chip3.trim(),
        hero_chip3_icon: heroForm.chip3Icon || 'swap_horiz',
        hero_badge: heroForm.badge.trim(),
        hero_badge_icon: heroForm.badgeIcon || 'new_releases',
        hero_car_id: heroForm.heroCarId || null,
        catalog_limit: heroForm.catalogLimit,
      };

      const [pRes, hRes, fRes] = await Promise.all([
        supabase.from('profile').update({ socials: nextSocials }).eq('id', 1),
        supabase
          .from('sections')
          .update({
            title: heroForm.title.trim() || null,
            subtitle: heroForm.subtitle.trim() || null,
          })
          .eq('key', 'hero'),
        supabase
          .from('sections')
          .update({ body: heroForm.footerDisclaimer.trim() || null })
          .eq('key', 'footer'),
      ]);

      const err = pRes.error || hRes.error || fRes.error;
      if (err) throw err;

      if (selectedCar) {
        await supabase.from('cars').update({ featured: false }).neq('id', selectedCar.id);
        await supabase.from('cars').update({ featured: true }).eq('id', selectedCar.id);
      }

      notify('Pengaturan Hero & katalog berhasil disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menyimpan pengaturan Hero.', 'error');
    } finally {
      setSavingHero(false);
    }
  };

  const handleQuickToggle = async (key, visible) => {
    updateItem(key, { visible });
    const { error } = await supabase.from('sections').update({ visible }).eq('key', key);
    if (error) {
      notify(error.message, 'error');
    } else {
      notify(`Status tampilan "${SECTION_LABELS[key] || key}" diperbarui.`, 'success');
      onSaved();
    }
  };

  const updateItem = (key, patch) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const handleSaveRow = async (item) => {
    setSavingKey(item.key);
    try {
      const { error } = await supabase
        .from('sections')
        .upsert(
          {
            key: item.key,
            title: item.title || null,
            subtitle: item.subtitle ?? null,
            body: item.body || null,
            image_url: item.image_url || null,
            button_label: item.button_label || null,
            button_link: item.button_link || null,
            visible: Boolean(item.visible),
            sort: Number(item.sort) || 0,
          },
          { onConflict: 'key' }
        );
      if (error) throw error;
      notify(`Bagian "${SECTION_LABELS[item.key] || item.key}" disimpan.`, 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menyimpan bagian.', 'error');
    } finally {
      setSavingKey('');
    }
  };

  const handleImageSelect = (key, currentUrl, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropState({ key, currentUrl, file });
  };

  const handleCroppedUpload = async (croppedFile) => {
    if (!cropState) return;
    const { key, currentUrl } = cropState;
    setCropState(null);
    setUploadingKey(key);
    try {
      const url = await uploadMediaFile(croppedFile, 'sections');
      if (currentUrl) await removeMediaByUrl(currentUrl);
      const { error } = await supabase.from('sections').update({ image_url: url }).eq('key', key);
      if (error) throw error;
      updateItem(key, { image_url: url });
      notify('Gambar bagian berhasil diunggah & disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal mengunggah gambar.', 'error');
    } finally {
      setUploadingKey('');
    }
  };

  if (view === 'hero') {
    return (
      <div className="flex flex-col gap-3.5">
        <div className="bg-bg border border-outline rounded-xl px-4 py-3">
          <h1 className="font-headline text-[17px] font-bold text-on-bg leading-tight">Pengaturan Hero &amp; Katalog</h1>
          <p className="font-caption text-[12px] text-muted mt-0.5">
            Atur judul utama Hero, chip keunggulan, unit unggulan, jumlah unit tampil awal, dan disclaimer footer.
          </p>
        </div>

        <form onSubmit={handleSaveHero} className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-outline pb-2.5">
            <h2 className="font-headline text-[14px] font-semibold text-on-bg">Konten Hero &amp; Filter</h2>
            <button
              type="submit"
              disabled={savingHero}
              className="h-8 px-3.5 rounded-[8px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark"
            >
              {savingHero ? 'Menyimpan...' : 'Simpan Hero'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Judul utama Hero</span>
              <input
                type="text"
                value={heroForm.title}
                onChange={(e) => setHeroForm({ ...heroForm, title: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Subjudul Hero</span>
              <textarea
                rows={2}
                value={heroForm.subtitle}
                onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
                className={textareaCls}
              />
            </label>
            <div className="flex flex-col gap-1">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Chip keunggulan 1</span>
              <div className="flex items-center gap-2">
                <IconPicker compact value={heroForm.chip1Icon} onChange={(val) => setHeroForm({ ...heroForm, chip1Icon: val })} />
                <input
                  type="text"
                  value={heroForm.chip1}
                  onChange={(e) => setHeroForm({ ...heroForm, chip1: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Chip keunggulan 2</span>
              <div className="flex items-center gap-2">
                <IconPicker compact value={heroForm.chip2Icon} onChange={(val) => setHeroForm({ ...heroForm, chip2Icon: val })} />
                <input
                  type="text"
                  value={heroForm.chip2}
                  onChange={(e) => setHeroForm({ ...heroForm, chip2: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Chip keunggulan 3</span>
              <div className="flex items-center gap-2">
                <IconPicker compact value={heroForm.chip3Icon} onChange={(val) => setHeroForm({ ...heroForm, chip3Icon: val })} />
                <input
                  type="text"
                  value={heroForm.chip3}
                  onChange={(e) => setHeroForm({ ...heroForm, chip3: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Label badge foto Hero</span>
              <div className="flex items-center gap-2">
                <IconPicker compact value={heroForm.badgeIcon} onChange={(val) => setHeroForm({ ...heroForm, badgeIcon: val })} />
                <input
                  type="text"
                  value={heroForm.badge}
                  onChange={(e) => setHeroForm({ ...heroForm, badge: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Unit unggulan di Hero (dari katalog)</span>
              <CustomSelect
                value={heroForm.heroCarId}
                onChange={(val) => setHeroForm({ ...heroForm, heroCarId: val })}
                options={cars.map((c) => ({ value: c.id, label: `${c.name} (${c.status})` }))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Jumlah unit tampil awal di katalog</span>
              <CustomSelect
                value={heroForm.catalogLimit}
                onChange={(val) => setHeroForm({ ...heroForm, catalogLimit: val })}
                options={[
                  { value: '4', label: '4 unit (dengan tombol Lihat unit lainnya)' },
                  { value: '8', label: '8 unit sekaligus' },
                  { value: 'all', label: 'Semua unit tampil langsung' },
                ]}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Disclaimer footer</span>
              <input
                type="text"
                value={heroForm.footerDisclaimer}
                onChange={(e) => setHeroForm({ ...heroForm, footerDisclaimer: e.target.value })}
                className={inputCls}
              />
            </label>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="bg-bg border border-outline rounded-xl px-4 py-3">
        <h1 className="font-headline text-[17px] font-bold text-on-bg leading-tight">Bagian Landing Page</h1>
        <p className="font-caption text-[12px] text-muted mt-0.5">
          Setiap baris menampilkan contoh posisi bagian di web. Gunakan switch untuk tampil/sembunyi atau Ubah untuk edit isi &amp; urutan.
        </p>
      </div>

      {/* Daftar Bagian Landing Page dengan Gambar Contoh Posisi */}
      <div className="bg-bg border border-outline rounded-xl overflow-hidden divide-y divide-outline">
        <div className="px-4 py-2 bg-surface flex items-center justify-between">
          <h2 className="font-title text-[12.5px] font-semibold text-on-surface">
            Daftar Bagian ({items.length})
          </h2>
          <span className="text-[11px] text-muted hidden sm:inline">Preview posisi · Switch aktif · Ubah isi</span>
        </div>
        {items.map((item) => {
          const isOn = Boolean(item.visible);
          const isOpen = expandedKey === item.key;
          return (
            <div key={item.key} className="transition-colors hover:bg-surface/40">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-center gap-3">
                  <SectionPreviewThumb
                    sectionKey={item.key}
                    onZoom={() =>
                      setZoomSection({
                        key: item.key,
                        label: SECTION_LABELS[item.key] || item.key,
                        src: getSectionPreviewSrc(item.key),
                      })
                    }
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-title text-[13px] font-semibold text-on-bg truncate">
                        {SECTION_LABELS[item.key] || item.key}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border shrink-0 ${
                          isOn
                            ? 'bg-surface border-outline text-on-surface'
                            : 'bg-bg border-outline text-muted'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${isOn ? 'bg-primary' : 'bg-muted/50'}`}
                          aria-hidden="true"
                        />
                        {isOn ? 'Tampil' : 'Tersembunyi'}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="font-caption text-[11.5px] text-muted truncate mt-0.5">{item.subtitle}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? '' : item.key)}
                    className={`h-7 px-3 rounded-lg border text-[11.5px] font-semibold transition-colors ${
                      isOpen
                        ? 'bg-primary border-primary text-on-primary'
                        : 'bg-surface border-outline text-on-surface hover:border-primary'
                    }`}
                  >
                    {isOpen ? 'Tutup' : 'Ubah'}
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOn}
                    aria-label={`Tampilkan ${SECTION_LABELS[item.key] || item.key}`}
                    onClick={() => handleQuickToggle(item.key, !isOn)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 focus:outline-none ${
                      isOn ? 'bg-primary border-primary' : 'bg-surface border-outline'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-3.5 w-3.5 my-auto transform rounded-full shadow transition duration-200 ${
                        isOn ? 'translate-x-4 bg-white' : 'translate-x-0.5 bg-muted'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {isOpen && (() => {
                const cfg = SECTION_FIELD_CONFIG[item.key] || { fields: ['title', 'subtitle', 'body'] };
                const has = (f) => cfg.fields.includes(f);
                const lbl = (f, def) => cfg.labels?.[f] || def;
                return (
                <div className="px-4 py-3 bg-surface/60 border-t border-outline flex flex-col gap-3">
                  {cfg.note && (
                    <p className="text-[11.5px] text-muted bg-bg border border-outline rounded-lg px-3 py-2">
                      {cfg.note}
                    </p>
                  )}

                  {cfg.fields.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {has('title') && (
                        <label className={`flex flex-col gap-1 ${!has('subtitle') ? 'md:col-span-2' : ''}`}>
                          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                            {lbl('title', 'Judul')}
                          </span>
                          <input
                            type="text"
                            value={item.title || ''}
                            onChange={(e) => updateItem(item.key, { title: e.target.value })}
                            className={inputCls}
                          />
                        </label>
                      )}
                      {has('subtitle') && (
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                            {lbl('subtitle', 'Subjudul')}
                          </span>
                          <input
                            type="text"
                            value={item.subtitle || ''}
                            onChange={(e) => updateItem(item.key, { subtitle: e.target.value })}
                            className={inputCls}
                          />
                        </label>
                      )}
                      {has('body') && item.key === 'promo' && (() => {
                        const defaultIcons = ['payments', 'build_circle', 'local_shipping'];
                        const rows = (item.body || '')
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((l, idx) => {
                            const parts = l.split('|').map((p) => p.trim());
                            return { text: parts[0] || '', icon: parts[1] || defaultIcons[idx] || 'check_circle' };
                          });
                        const syncRows = (nextRows) =>
                          updateItem(item.key, {
                            body: nextRows.map((r) => `${r.text} | ${r.icon}`).join('\n'),
                          });
                        return (
                          <div className="flex flex-col gap-2 md:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                                {lbl('body', 'Daftar keuntungan')}
                              </span>
                              <button
                                type="button"
                                onClick={() => syncRows([...rows, { text: '', icon: 'check_circle' }])}
                                className="h-7 px-2.5 rounded-lg border border-outline bg-bg text-[11.5px] font-semibold hover:border-primary"
                              >
                                + Tambah poin
                              </button>
                            </div>
                            <div className="flex flex-col gap-2">
                              {rows.map((r, idx) => (
                                <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                  <IconPicker
                                    compact
                                    value={r.icon}
                                    onChange={(icon) => {
                                      const next = [...rows];
                                      next[idx] = { ...next[idx], icon };
                                      syncRows(next);
                                    }}
                                  />
                                  <input
                                    type="text"
                                    value={r.text}
                                    placeholder="Teks keuntungan..."
                                    onChange={(e) => {
                                      const next = [...rows];
                                      next[idx] = { ...next[idx], text: e.target.value };
                                      syncRows(next);
                                    }}
                                    className={`${inputCls} flex-1`}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => syncRows(rows.filter((_, i) => i !== idx))}
                                    className="h-9 px-2.5 rounded-lg bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary shrink-0"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                      {has('body') && item.key === 'contact' && (() => {
                        const defaultIcons = ['calculate', 'directions_car', 'verified'];
                        const rows = (item.body || '')
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((l, idx) => {
                            const parts = l.split('|').map((p) => p.trim());
                            return {
                              label: parts[0] || `Langkah ${idx + 1}`,
                              title: parts[1] || '',
                              desc: parts[2] || '',
                              icon: parts[3] || defaultIcons[idx % defaultIcons.length] || 'verified',
                            };
                          });
                        const syncRows = (nextRows) =>
                          updateItem(item.key, {
                            body: nextRows.map((r) => `${r.label} | ${r.title} | ${r.desc} | ${r.icon}`).join('\n'),
                          });
                        return (
                          <div className="flex flex-col gap-2 md:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                                Daftar langkah &amp; ikon
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  syncRows([...rows, { label: `Langkah ${rows.length + 1}`, title: '', desc: '', icon: 'verified' }])
                                }
                                className="h-7 px-2.5 rounded-lg border border-outline bg-bg text-[11.5px] font-semibold hover:border-primary"
                              >
                                + Tambah langkah
                              </button>
                            </div>
                            <div className="flex flex-col gap-2">
                              {rows.map((r, idx) => (
                                <div key={idx} className="p-2.5 rounded-xl bg-bg border border-outline flex flex-col gap-2">
                                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <IconPicker
                                      compact
                                      value={r.icon}
                                      onChange={(icon) => {
                                        const next = [...rows];
                                        next[idx] = { ...next[idx], icon };
                                        syncRows(next);
                                      }}
                                    />
                                    <input
                                      type="text"
                                      value={r.label}
                                      placeholder="Label (mis. Langkah pertama)"
                                      onChange={(e) => {
                                        const next = [...rows];
                                        next[idx] = { ...next[idx], label: e.target.value };
                                        syncRows(next);
                                      }}
                                      className={`${inputCls} sm:w-44`}
                                    />
                                    <input
                                      type="text"
                                      value={r.title}
                                      placeholder="Judul langkah"
                                      onChange={(e) => {
                                        const next = [...rows];
                                        next[idx] = { ...next[idx], title: e.target.value };
                                        syncRows(next);
                                      }}
                                      className={`${inputCls} flex-1`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => syncRows(rows.filter((_, i) => i !== idx))}
                                      className="h-9 px-2.5 rounded-lg bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary shrink-0"
                                    >
                                      Hapus
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={r.desc}
                                    placeholder="Penjelasan singkat langkah ini..."
                                    onChange={(e) => {
                                      const next = [...rows];
                                      next[idx] = { ...next[idx], desc: e.target.value };
                                      syncRows(next);
                                    }}
                                    className={inputCls}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                      {has('body') && item.key !== 'promo' && item.key !== 'contact' && (
                        <label className="flex flex-col gap-1 md:col-span-2">
                          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                            {lbl('body', 'Isi / keterangan')}
                          </span>
                          <textarea
                            rows={2}
                            value={item.body || ''}
                            onChange={(e) => updateItem(item.key, { body: e.target.value })}
                            className={textareaCls}
                          />
                        </label>
                      )}
                      {has('button_label') && (
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                            {lbl('button_label', 'Teks tombol')}
                          </span>
                          <input
                            type="text"
                            value={item.button_label || ''}
                            onChange={(e) => updateItem(item.key, { button_label: e.target.value })}
                            className={inputCls}
                          />
                        </label>
                      )}
                      {has('button_link') && (
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                            {lbl('button_link', 'Tautan tombol')}
                          </span>
                          <input
                            type="text"
                            value={item.button_link || ''}
                            onChange={(e) => updateItem(item.key, { button_link: e.target.value })}
                            className={inputCls}
                          />
                        </label>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2">
                        <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Urutan:</span>
                        <input
                          type="number"
                          value={item.sort}
                          onChange={(e) => updateItem(item.key, { sort: Number(e.target.value) })}
                          className="w-16 h-8 px-2 rounded-[8px] border border-outline bg-bg text-on-bg font-body text-[12.5px]"
                        />
                      </label>

                      {has('image') && (
                        <>
                          <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] border border-outline bg-bg text-on-bg font-label text-[12px] font-semibold hover:border-primary cursor-pointer">
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">image</span>
                            <span>{uploadingKey === item.key ? 'Mengunggah...' : 'Pilih & crop gambar'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleImageSelect(item.key, item.image_url, e)}
                              disabled={uploadingKey === item.key}
                              className="sr-only"
                            />
                          </label>
                          {item.image_url && (
                            <div className="inline-flex items-center gap-1.5">
                              <img src={item.image_url} alt="" className="w-12 h-8 rounded object-cover border border-outline" />
                              <button
                                type="button"
                                onClick={async () => {
                                  await removeMediaByUrl(item.image_url);
                                  await supabase.from('sections').update({ image_url: null }).eq('key', item.key);
                                  updateItem(item.key, { image_url: null });
                                  notify('Gambar bagian dihapus.', 'success');
                                  onSaved();
                                }}
                                className="h-7 px-2 rounded-[6px] bg-promo-bg text-on-promo text-[11px] font-semibold hover:bg-primary hover:text-on-primary"
                              >
                                Hapus
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSaveRow(item)}
                      disabled={savingKey === item.key}
                      className="h-8 px-4 rounded-[8px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60"
                    >
                      {savingKey === item.key ? 'Menyimpan...' : 'Simpan bagian'}
                    </button>
                  </div>
                </div>
                );
              })()}
            </div>
          );
        })}
      </div>

      {/* Modal Zoom Preview Bagian */}
      {zoomSection &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/80 p-4 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            onClick={() => setZoomSection(null)}
          >
            <div
              className="bg-bg border border-outline rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl animate-page-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-2.5 border-b border-outline flex items-center justify-between">
                <span className="font-title text-[14px] font-semibold text-on-bg">
                  Contoh posisi: {zoomSection.label}
                </span>
                <button
                  type="button"
                  onClick={() => setZoomSection(null)}
                  aria-label="Tutup pratinjau"
                  className="w-8 h-8 rounded-lg bg-surface border border-outline text-on-surface flex items-center justify-center hover:border-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>
              <div className="p-3 bg-surface flex items-center justify-center max-h-[80vh] overflow-auto">
                <img
                  src={zoomSection.src}
                  alt={`Contoh ${zoomSection.label}`}
                  className="max-w-full rounded-lg border border-outline object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
      {cropState && (
        <ImageCropModal
          file={cropState.file}
          defaultAspect="16:10"
          onCancel={() => setCropState(null)}
          onConfirm={handleCroppedUpload}
        />
      )}
    </div>
  );
}

const AVAILABLE_PREVIEWS = new Set([
  'header',
  'hero',
  'featured',
  'cars',
  'benefits',
  'gallery',
  'testimonials',
  'faq',
  'credit',
  'contact',
  'antifraud',
  'location',
  'footer',
]);

function getSectionPreviewSrc(sectionKey) {
  const key = AVAILABLE_PREVIEWS.has(sectionKey) ? sectionKey : 'hero';
  return `/images/sections/${key}.png`;
}

function SectionPreviewThumb({ sectionKey, onZoom }) {
  const src = getSectionPreviewSrc(sectionKey);
  return (
    <button
      type="button"
      onClick={onZoom}
      title="Klik untuk perbesar contoh bagian"
      className="relative w-24 h-12 rounded-[6px] border border-outline bg-surface overflow-hidden shrink-0 group cursor-zoom-in focus:outline-none hover:border-primary transition-colors"
    >
      <img
        src={src}
        alt={`Contoh ${SECTION_LABELS[sectionKey] || sectionKey}`}
        className="w-full h-full object-cover object-top"
      />
      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
        <span className="material-symbols-outlined text-white text-[16px] opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true">
          zoom_in
        </span>
      </span>
    </button>
  );
}

const inputCls =
  'w-full h-9 px-3 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary transition-colors';
const textareaCls =
  'w-full min-h-[76px] px-3 py-2 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary resize-y transition-colors';
