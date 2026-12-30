import { useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase, uploadMediaFile, removeMediaByUrl } from '../lib/supabase';
import { formatRupiah } from '../lib/format';
import ImageCropModal from '../components/ImageCropModal';
import IconPicker from '../components/IconPicker';

const PHOTO_GROUPS = [
  { value: 'eksterior', label: 'Eksterior' },
  { value: 'interior', label: 'Interior' },
  { value: 'keamanan', label: 'Keamanan' },
  { value: 'performa', label: 'Performa' },
];

const STATUS_OPTIONS = [
  { value: 'ready', label: 'Ready' },
  { value: 'promo', label: 'Promo' },
  { value: 'indent', label: 'Indent' },
  { value: 'terjual', label: 'Terjual' },
];

export default function AdminCarsTab({ brands, cars, variants, colors, carPhotos, initialCarId = '', onSaved, notify }) {
  const [brandName, setBrandName] = useState('');
  const [expandedCarId, setExpandedCarId] = useState(initialCarId);
  const [showNewCar, setShowNewCar] = useState(false);

  const handleAddBrand = async (e) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    try {
      const { error } = await supabase.from('brands').insert({ name: brandName.trim() });
      if (error) throw error;
      setBrandName('');
      notify('Merek berhasil ditambahkan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menambah merek.', 'error');
    }
  };

  const handleToggleBrandArchive = async (brand) => {
    const actionText = brand.archived ? 'aktifkan kembali' : 'arsipkan';
    if (!window.confirm(`Yakin ingin ${actionText} merek "${brand.name}"?`)) return;
    try {
      const { error } = await supabase
        .from('brands')
        .update({ archived: !brand.archived })
        .eq('id', brand.id);
      if (error) throw error;
      notify(`Merek "${brand.name}" diperbarui.`, 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal mengubah status merek.', 'error');
    }
  };

  const handleQuickDeleteCar = async (car) => {
    if (!window.confirm(`Hapus mobil "${car.name}" beserta semua varian, warna, dan fotonya?`)) return;
    try {
      const photos = carPhotos.filter((p) => p.car_id === car.id);
      const carCols = colors.filter((c) => c.car_id === car.id);
      for (const p of photos) await removeMediaByUrl(p.url);
      for (const c of carCols) if (c.photo_url) await removeMediaByUrl(c.photo_url);
      if (car.brochure_url) await removeMediaByUrl(car.brochure_url);
      const { error } = await supabase.from('cars').delete().eq('id', car.id);
      if (error) throw error;
      if (expandedCarId === car.id) setExpandedCarId('');
      notify('Mobil berhasil dihapus.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menghapus mobil.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header 1:1 referensi */}
      <div className="bg-bg border border-outline rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-[17px] font-bold text-on-bg leading-tight">Daftar mobil</h1>
          <p className="text-[12px] text-muted mt-0.5">
            Kelola unit mobil, harga OTR, pilihan warna, brosur PDF, dan foto per kelompok.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewCar((s) => !s)}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{showNewCar ? 'close' : 'add'}</span>
          <span>{showNewCar ? 'Tutup form' : 'Tambah mobil'}</span>
        </button>
      </div>

      {/* Manajemen Merek (compact inline bar) */}
      <section className="bg-bg border border-outline rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] font-semibold text-on-bg mr-1">Merek:</span>
          {brands.map((b) => (
            <div
              key={b.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline bg-surface text-[12px]"
            >
              <span className={`font-medium ${b.archived ? 'line-through text-muted' : 'text-on-surface'}`}>
                {b.name}
              </span>
              <button
                type="button"
                onClick={() => handleToggleBrandArchive(b)}
                className="text-[11px] text-primary-dark hover:underline"
              >
                {b.archived ? 'Aktifkan' : 'Arsipkan'}
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddBrand} className="flex items-center gap-1.5">
          <input
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Tambah merek..."
            className="h-8 px-2.5 rounded-lg border border-outline bg-bg text-on-bg text-[12px] focus:border-primary focus:ring-1 focus:ring-primary w-36"
          />
          <button
            type="submit"
            className="h-8 px-3 rounded-lg bg-surface border border-outline text-on-surface text-[12px] font-semibold hover:border-primary transition-colors shrink-0"
          >
            + Merek
          </button>
        </form>
      </section>

      {/* Form Tambah Mobil Baru */}
      {showNewCar && (
        <NewCarForm
          brands={brands.filter((b) => !b.archived)}
          onCreated={(newId) => {
            setShowNewCar(false);
            setExpandedCarId(newId);
            onSaved();
          }}
          notify={notify}
        />
      )}

      {/* Daftar Mobil 1:1 referensi: full-width car cards dengan drawer inline */}
      <div className="flex flex-col gap-2.5">
        {cars.length === 0 ? (
          <div className="bg-bg border border-outline rounded-xl p-8 text-center text-muted text-[13px]">
            Belum ada unit mobil. Klik &ldquo;Tambah mobil&rdquo; di kanan atas.
          </div>
        ) : (
          cars.map((car) => {
            const carVars = variants.filter((v) => v.car_id === car.id);
            const carCols = colors.filter((c) => c.car_id === car.id);
            const carPics = carPhotos.filter((p) => p.car_id === car.id);
            const cover = carPics.find((p) => p.is_cover) || carPics[0] || null;
            const minPrice = carVars.length ? Math.min(...carVars.map((v) => Number(v.price) || 0)) : null;
            const isOpen = expandedCarId === car.id;

            return (
              <div key={car.id} className="bg-bg border border-outline rounded-xl overflow-hidden">
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {cover?.url ? (
                      <img src={cover.url} alt={car.name} className="w-20 h-14 rounded-lg object-cover bg-surface border border-outline shrink-0" />
                    ) : (
                      <div className="w-20 h-14 rounded-lg bg-surface border border-outline flex items-center justify-center text-muted shrink-0">
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">directions_car</span>
                      </div>
                    )}
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="font-title text-[15px] font-semibold text-on-bg truncate">{car.name}</h2>
                        <span className="px-2 py-0.5 rounded-full bg-promo-bg text-on-promo text-[11px] font-semibold capitalize">
                          {car.status}
                        </span>
                        {car.featured && (
                          <span className="px-2 py-0.5 rounded-full bg-surface text-on-surface border border-outline text-[11px]">
                            Unggulan
                          </span>
                        )}
                        {!car.visible && (
                          <span className="px-2 py-0.5 rounded-full bg-surface text-muted text-[11px]">
                            Disembunyikan
                          </span>
                        )}
                      </div>
                      <p className="font-price text-[12.5px] text-primary tabular-nums">
                        {minPrice != null ? `Mulai ${formatRupiah(minPrice)}` : 'Belum ada harga'} · {carVars.length} varian · {carCols.length} warna · {carPics.length} foto
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedCarId(isOpen ? '' : car.id)}
                      aria-expanded={isOpen}
                      className={`h-9 px-3.5 rounded-lg border text-[12.5px] font-semibold transition-colors ${isOpen
                          ? 'bg-primary border-primary text-on-primary'
                          : 'bg-surface border-outline text-on-surface hover:border-primary'
                        }`}
                    >
                      {isOpen ? 'Tutup' : 'Ubah'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDeleteCar(car)}
                      aria-label={`Hapus ${car.name}`}
                      className="w-9 h-9 rounded-lg bg-bg border border-outline text-primary-dark hover:bg-promo-bg inline-flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-outline bg-surface/40 p-4">
                    <CarEditor
                      key={car.id}
                      car={car}
                      brands={brands}
                      variants={carVars}
                      colors={carCols}
                      photos={carPics}
                      onSaved={onSaved}
                      notify={notify}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function NewCarForm({ brands, onCreated, notify }) {
  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState(brands[0]?.id || '');
  const [category, setCategory] = useState('MPV');
  const [status, setStatus] = useState('ready');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!brandId) {
      notify('Buat merek aktif terlebih dahulu.', 'error');
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('cars')
        .insert({
          brand_id: brandId,
          name: name.trim(),
          category: category.trim() || null,
          status,
          visible: true,
        })
        .select('id')
        .single();
      if (error) throw error;
      notify('Mobil berhasil ditambahkan. Klik Ubah untuk melengkapi varian, warna, dan foto.', 'success');
      onCreated(data.id);
    } catch (err) {
      notify(err?.message || 'Gagal menambah mobil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-bg border border-primary/40 rounded-xl p-4 flex flex-col gap-3">
      <h2 className="font-title text-[14px] font-semibold text-on-bg">Tambah Mobil Baru</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-bg">Merek</span>
          <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className={inputCls}>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-bg">Nama mobil</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Xpander Cross"
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-bg">Kategori</span>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="MPV / SUV / Crossover / Niaga"
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-on-bg">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark"
        >
          {saving ? 'Menyimpan...' : 'Simpan mobil baru'}
        </button>
      </div>
    </form>
  );
}

function guessSpecIcon(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('mesin') || s.includes('engine')) return 'speed';
  if (s.includes('transmisi') || s.includes('gigi')) return 'tune';
  if (s.includes('ground') || s.includes('tinggi') || s.includes('dimensi') || s.includes('jarak')) return 'height';
  if (s.includes('kapasitas') || s.includes('kursi') || s.includes('penumpang')) return 'groups';
  if (s.includes('tenaga') || s.includes('daya') || s.includes('torsi') || s.includes('baterai')) return 'bolt';
  if (s.includes('audio') || s.includes('sound') || s.includes('hiburan')) return 'graphic_eq';
  if (s.includes('penggerak') || s.includes('4x4') || s.includes('awd')) return 'all_inclusive';
  if (s.includes('bbm') || s.includes('bahan bakar') || s.includes('tangki')) return 'local_gas_station';
  return 'verified';
}

function CarEditor({ car, brands, variants, colors, photos, onSaved, notify }) {
  const [form, setForm] = useState({
    brand_id: car.brand_id,
    name: car.name || '',
    category: car.category || '',
    description: car.description || '',
    brochure_url: car.brochure_url || '',
    status: car.status || 'ready',
    featured: Boolean(car.featured),
    visible: Boolean(car.visible),
    sort: Number(car.sort) || 0,
    specsList: Array.isArray(car.specs)
      ? car.specs.map((s) => ({
        icon: s.icon || guessSpecIcon(s.label),
        label: s.label || '',
        value: s.value || '',
      }))
      : [],
  });
  const [saving, setSaving] = useState(false);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);

  const [varForm, setVarForm] = useState({ name: '', note: '', price: '', price_region: 'OTR Jawa Timur' });
  const [editVarId, setEditVarId] = useState('');
  const [editVarForm, setEditVarForm] = useState({ name: '', note: '', price: '', price_region: '' });
  const [importModal, setImportModal] = useState(null); // { fileName, rows, mode }
  const [importingVars, setImportingVars] = useState(false);
  const [importError, setImportError] = useState('');
  const [colorForm, setColorForm] = useState({ name: '', hex: '#1C1F22', photoFile: null });
  const [addingColor, setAddingColor] = useState(false);
  const [photoForm, setPhotoForm] = useState({
    section: 'eksterior',
    title: '',
    caption: '',
    variant_note: '',
    is_cover: false,
    file: null,
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editPhotoId, setEditPhotoId] = useState('');
  const [editPhotoForm, setEditPhotoForm] = useState({ section: 'eksterior', title: '', caption: '', variant_note: '' });
  const [cropTarget, setCropTarget] = useState(null);

  const handleSaveCar = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const specs = (form.specsList || [])
        .map((s) => ({
          icon: s.icon || guessSpecIcon(s.label),
          label: String(s.label || '').trim(),
          value: String(s.value || '').trim(),
        }))
        .filter((s) => s.label || s.value);

      const { error } = await supabase
        .from('cars')
        .update({
          brand_id: form.brand_id,
          name: form.name.trim(),
          category: form.category.trim() || null,
          description: form.description.trim() || null,
          brochure_url: form.brochure_url.trim() || null,
          status: form.status,
          featured: form.featured,
          visible: form.visible,
          sort: Number(form.sort) || 0,
          specs,
        })
        .eq('id', car.id);
      if (error) throw error;
      notify('Data mobil berhasil disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menyimpan data mobil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBrochureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBrochure(true);
    try {
      const url = await uploadMediaFile(file, 'brochures');
      if (form.brochure_url) await removeMediaByUrl(form.brochure_url);
      setForm((prev) => ({ ...prev, brochure_url: url }));
      notify('Brosur berhasil diunggah. Klik Simpan data mobil.', 'success');
    } catch (err) {
      notify(err?.message || 'Gagal mengunggah brosur.', 'error');
    } finally {
      setUploadingBrochure(false);
    }
  };

  const handleAddVariant = async (e) => {
    e.preventDefault();
    if (!varForm.name.trim() || !varForm.price) return;
    const fullName = varForm.note.trim()
      ? `${varForm.name.trim()} | ${varForm.note.trim()}`
      : varForm.name.trim();
    try {
      const { error } = await supabase.from('variants').insert({
        car_id: car.id,
        name: fullName,
        price: Number(varForm.price),
        price_region: varForm.price_region.trim() || null,
        sort: variants.length,
      });
      if (error) throw error;
      setVarForm({ name: '', note: '', price: '', price_region: varForm.price_region });
      notify('Varian ditambahkan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menambah varian.', 'error');
    }
  };

  const handleSaveVariant = async (v) => {
    if (!editVarForm.name.trim() || !editVarForm.price) return;
    const fullName = editVarForm.note.trim()
      ? `${editVarForm.name.trim()} | ${editVarForm.note.trim()}`
      : editVarForm.name.trim();
    const { error } = await supabase
      .from('variants')
      .update({
        name: fullName,
        price: Number(editVarForm.price),
        price_region: editVarForm.price_region.trim() || null,
      })
      .eq('id', v.id);
    if (error) notify(error.message, 'error');
    else {
      setEditVarId('');
      notify('Varian diperbarui.', 'success');
      onSaved();
    }
  };

  const handleDeleteVariant = async (v) => {
    if (!window.confirm(`Hapus varian "${v.name}"?`)) return;
    const { error } = await supabase.from('variants').delete().eq('id', v.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Varian dihapus.', 'success');
      onSaved();
    }
  };

  const handleExportVariants = async () => {
    try {
      const mod = await import('xlsx');
      const XLSX = mod.default || mod;
      const rows = variants.map((v) => {
        const [rawName, ...restNote] = String(v.name || '').split('|');
        return {
          'Nama Unit': (rawName || '').trim(),
          'Manual atau Matic': restNote.join('|').trim(),
          'Harga': Number(v.price) || 0,
          'OTR': v.price_region || '',
        };
      });
      const ws = XLSX.utils.json_to_sheet(
        rows.length > 0
          ? rows
          : [{ 'Nama Unit': '', 'Manual atau Matic': '', 'Harga': '', 'OTR': 'OTR Jawa Timur' }]
      );
      ws['!cols'] = [{ wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Varian');
      const safeName = String(car.name || 'mobil').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      XLSX.writeFile(wb, `varian-${safeName || 'mobil'}.xlsx`);
      notify(variants.length > 0 ? `${variants.length} varian diekspor ke Excel.` : 'Template Excel berhasil diunduh.', 'success');
    } catch (err) {
      notify(err?.message || 'Gagal mengekspor Excel.', 'error');
    }
  };

  const handleImportFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setImportError('');
      const mod = await import('xlsx');
      const XLSX = mod.default || mod;
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) throw new Error('File Excel tidak memiliki sheet.');
      const grid = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { header: 1, defval: '' });
      const nonEmptyRows = grid.filter((r) => Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== ''));
      if (nonEmptyRows.length === 0) {
        notify('File Excel kosong.', 'error');
        return;
      }

      const toDigits = (val) => {
        if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
        const s = String(val ?? '').trim();
        if (!s) return NaN;
        const cleaned = s.replace(/[^\d]/g, '');
        return cleaned ? Number(cleaned) : NaN;
      };

      const isPriceCell = (val) => {
        if (typeof val === 'number' && val >= 1000) return true;
        const s = String(val ?? '').trim();
        if (!s) return false;
        // Cocok jika hanya berisi angka, "Rp", titik, koma, atau spasi
        return /^(rp\.?\s*)?[\d.,\s]+$/i.test(s) && !Number.isNaN(toDigits(s)) && toDigits(s) >= 1000;
      };

      const headerKeywords = ['nama unit', 'nama varian', 'varian', 'nama', 'tipe', 'model', 'name', 'manual atau matic', 'transmisi', 'keterangan', 'harga', 'price', 'otr', 'wilayah'];
      const firstRowNorm = nonEmptyRows[0].map((c) => String(c ?? '').trim().toLowerCase());
      const hasHeader =
        firstRowNorm.some((c) => headerKeywords.includes(c)) &&
        !nonEmptyRows[0].some((c) => isPriceCell(c));

      const today = new Date().toISOString().slice(0, 10);
      let parsed = [];

      if (hasHeader) {
        const findIdx = (keys) => {
          for (const k of keys) {
            const idx = firstRowNorm.findIndex((c) => c === k);
            if (idx >= 0) return idx;
          }
          return -1;
        };
        const nameIdx = findIdx(['nama unit', 'nama varian', 'varian', 'nama', 'tipe', 'model', 'name']);
        const noteIdx = findIdx(['manual atau matic', 'transmisi / keterangan', 'transmisi', 'keterangan', 'ket', 'note', 'detail']);
        const priceIdx = findIdx(['harga', 'harga otr', 'price']);
        const regionIdx = findIdx(['otr', 'wilayah otr', 'wilayah', 'area', 'region', 'price_region']);
        const dateIdx = findIdx(['tanggal update', 'tanggal', 'update', 'price_updated_at']);

        parsed = nonEmptyRows.slice(1).map((row) => {
          const name = String(nameIdx >= 0 ? row[nameIdx] ?? '' : '').trim();
          const note = String(noteIdx >= 0 ? row[noteIdx] ?? '' : '').trim();
          const price = priceIdx >= 0 ? toDigits(row[priceIdx]) : NaN;
          const price_region = String(regionIdx >= 0 ? row[regionIdx] ?? '' : '').trim();
          const rawDate = String(dateIdx >= 0 ? row[dateIdx] ?? '' : '').trim();
          const price_updated_at = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;
          return { name, note, price, price_region, price_updated_at };
        });
      } else {
        // Tanpa header (mis: A=Nama Unit, B=Transmisi, C=OTR/Harga, D=Harga/OTR)
        parsed = nonEmptyRows.map((row) => {
          const cells = row.map((c) => (typeof c === 'number' ? c : String(c ?? '').trim())).filter((c) => c !== '');
          if (cells.length < 2) return { name: '', note: '', price: NaN, price_region: '', price_updated_at: today };
          const name = String(cells[0] ?? '').trim();
          const rest = cells.slice(1);
          const pricePos = rest.findIndex((c) => isPriceCell(c));
          const price = pricePos >= 0 ? toDigits(rest[pricePos]) : NaN;
          const others = rest.filter((_, i) => i !== pricePos).map((c) => String(c).trim()).filter(Boolean);
          let note = '';
          let price_region = '';
          for (const txt of others) {
            if (!price_region && /otr|malang|surabaya|sidoarjo|jatim|jawa|jakarta|bandung|bali/i.test(txt)) {
              price_region = txt;
            } else if (!note) {
              note = txt;
            } else if (!price_region) {
              price_region = txt;
            }
          }
          return { name, note, price, price_region, price_updated_at: today };
        });
      }

      parsed = parsed.filter((r) => r.name && Number.isFinite(r.price) && r.price > 0);

      if (parsed.length === 0) {
        notify('Tidak ada data varian valid. Gunakan format: Nama Unit | Manual/Automatic | OTR | Harga (atau Harga | OTR).', 'error');
        return;
      }

      setImportModal({ fileName: file.name, rows: parsed, mode: 'keep' });
    } catch (err) {
      notify(err?.message || 'Gagal membaca file Excel.', 'error');
    }
  };

  const handleConfirmImport = async () => {
    if (!importModal || importModal.rows.length === 0) return;
    setImportingVars(true);
    setImportError('');
    try {
      const startSort = importModal.mode === 'replace' ? 0 : variants.length;
      if (importModal.mode === 'replace') {
        const { error: delErr } = await supabase.from('variants').delete().eq('car_id', car.id);
        if (delErr) throw delErr;
      }
      const payload = importModal.rows.map((r, idx) => ({
        car_id: car.id,
        name: r.note ? `${r.name} | ${r.note}` : r.name,
        price: r.price,
        price_region: r.price_region || null,
        price_updated_at: r.price_updated_at,
        sort: startSort + idx,
      }));
      const { error: insErr } = await supabase.from('variants').insert(payload);
      if (insErr) throw insErr;

      await onSaved();
      notify(
        importModal.mode === 'replace'
          ? `Data lama diganti dengan ${payload.length} varian baru.`
          : `${payload.length} varian baru ditambahkan (data lama dipertahankan).`,
        'success'
      );
      setImportModal(null);
    } catch (err) {
      const msg = err?.message || 'Gagal mengimpor varian ke database.';
      setImportError(msg);
      notify(msg, 'error');
    } finally {
      setImportingVars(false);
    }
  };

  const handleAddColor = async (e) => {
    e.preventDefault();
    if (!colorForm.name.trim()) return;
    setAddingColor(true);
    try {
      let photo_url = null;
      if (colorForm.photoFile) {
        photo_url = await uploadMediaFile(colorForm.photoFile, 'colors');
      }
      const { error } = await supabase.from('colors').insert({
        car_id: car.id,
        name: colorForm.name.trim(),
        hex: colorForm.hex,
        photo_url,
        sort: colors.length,
      });
      if (error) throw error;
      setColorForm({ name: '', hex: '#1C1F22', photoFile: null });
      notify('Warna ditambahkan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menambah warna.', 'error');
    } finally {
      setAddingColor(false);
    }
  };

  const handleDeleteColor = async (c) => {
    if (!window.confirm(`Hapus warna "${c.name}"?`)) return;
    if (c.photo_url) await removeMediaByUrl(c.photo_url);
    const { error } = await supabase.from('colors').delete().eq('id', c.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Warna dihapus.', 'success');
      onSaved();
    }
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!photoForm.file) {
      notify('Pilih foto mobil terlebih dahulu.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await uploadMediaFile(photoForm.file, 'cars');
      if (photoForm.is_cover) {
        await supabase.from('car_photos').update({ is_cover: false }).eq('car_id', car.id);
      }
      const { error } = await supabase.from('car_photos').insert({
        car_id: car.id,
        section: photoForm.section,
        url,
        title: photoForm.title.trim() || null,
        caption: photoForm.caption.trim() || null,
        variant_note: photoForm.variant_note.trim() || null,
        is_cover: photoForm.is_cover,
        sort: photos.length,
      });
      if (error) throw error;
      setPhotoForm({ section: photoForm.section, title: '', caption: '', variant_note: '', is_cover: false, file: null });
      notify('Foto mobil berhasil diunggah.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSetCover = async (photo) => {
    await supabase.from('car_photos').update({ is_cover: false }).eq('car_id', car.id);
    await supabase.from('car_photos').update({ is_cover: true }).eq('id', photo.id);
    notify('Foto utama diperbarui.', 'success');
    onSaved();
  };

  const handleDeletePhoto = async (photo) => {
    if (!window.confirm('Hapus foto ini?')) return;
    await removeMediaByUrl(photo.url);
    const { error } = await supabase.from('car_photos').delete().eq('id', photo.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Foto dihapus.', 'success');
      onSaved();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Info Dasar Mobil */}
      <form onSubmit={handleSaveCar} className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-outline pb-2">
          <h3 className="font-title text-[14px] font-semibold text-on-bg">Ubah data mobil: {car.name}</h3>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[12px]">
            <input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} className="w-4 h-4 rounded" />
            <span>Tampil di web</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">Merek</span>
            <select value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })} className={inputCls}>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}{b.archived ? ' (Arsip)' : ''}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">Nama mobil</span>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">Kategori</span>
            <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold">Status</span>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[12px] font-semibold">Deskripsi singkat</span>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={textareaCls} />
          </label>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold">Spesifikasi ringkas (Ikon, Label &amp; Nilai)</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    specsList: [...(form.specsList || []), { icon: 'speed', label: '', value: '' }],
                  })
                }
                className="h-7 px-2.5 rounded-lg border border-outline bg-surface text-[11.5px] font-semibold hover:border-primary"
              >
                + Tambah spesifikasi
              </button>
            </div>
            {(form.specsList || []).length === 0 ? (
              <p className="text-[11.5px] text-muted bg-surface/50 border border-dashed border-outline rounded-lg px-3 py-2">
                Belum ada spesifikasi. Klik &ldquo;+ Tambah spesifikasi&rdquo; untuk mengisi ikon, label, dan nilainya.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {form.specsList.map((sp, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <IconPicker
                      compact
                      value={sp.icon || 'verified'}
                      onChange={(iconId) => {
                        const next = [...form.specsList];
                        next[idx] = { ...next[idx], icon: iconId };
                        setForm({ ...form, specsList: next });
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Label (mis. Mesin)"
                      value={sp.label}
                      onChange={(e) => {
                        const next = [...form.specsList];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setForm({ ...form, specsList: next });
                      }}
                      className={`${inputCls} sm:w-44`}
                    />
                    <input
                      type="text"
                      placeholder="Nilai (mis. 1.5L MIVEC)"
                      value={sp.value}
                      onChange={(e) => {
                        const next = [...form.specsList];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setForm({ ...form, specsList: next });
                      }}
                      className={`${inputCls} flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = form.specsList.filter((_, i) => i !== idx);
                        setForm({ ...form, specsList: next });
                      }}
                      className="h-9 px-2.5 rounded-lg bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[12px]">
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="w-4 h-4 rounded" />
              <span>Tandai unggulan</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[12px]">
              <span>Urutan:</span>
              <input type="number" value={form.sort} onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })} className="w-16 h-8 px-2 rounded-lg border border-outline bg-bg text-[12px]" />
            </label>
            <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-outline bg-surface text-[12px] font-medium cursor-pointer hover:border-primary">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">picture_as_pdf</span>
              <span>{uploadingBrochure ? 'Mengunggah...' : 'Unggah brosur PDF'}</span>
              <input type="file" accept="application/pdf" onChange={handleBrochureUpload} disabled={uploadingBrochure} className="sr-only" />
            </label>
            {form.brochure_url && (
              <a href={form.brochure_url} target="_blank" rel="noopener noreferrer" className="text-[12px] text-primary-dark underline">
                Lihat brosur
              </a>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark"
          >
            {saving ? 'Menyimpan...' : 'Simpan data mobil'}
          </button>
        </div>
      </form>

      {/* Varian & Harga (Full) + Pilihan Warna ringkas di bawahnya */}
      <div className="flex flex-col gap-4">
        <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h4 className="font-title text-[13.5px] font-semibold text-on-bg">Varian &amp; Harga OTR ({variants.length})</h4>
              {variants.length > 4 && <span className="text-[11px] text-muted hidden sm:inline">Scroll untuk lihat semua</span>}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportVariants}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-surface text-[11.5px] font-semibold hover:border-primary hover:text-primary transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">download</span>
                <span>Export Excel</span>
              </button>
              <label className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-surface text-[11.5px] font-semibold hover:border-primary hover:text-primary transition-colors cursor-pointer">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">upload_file</span>
                <span>Import Excel</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleImportFileSelect}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
          <div className="max-h-[245px] overflow-y-auto pr-1 divide-y divide-outline">
            {variants.map((v) => (
              <div key={v.id} className="py-2.5 flex flex-col gap-2">
                {editVarId === v.id ? (
                  <div className="p-2.5 rounded-xl bg-surface/70 border border-outline flex flex-col gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editVarForm.name}
                        onChange={(e) => setEditVarForm({ ...editVarForm, name: e.target.value })}
                        placeholder="Nama varian"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={editVarForm.note}
                        onChange={(e) => setEditVarForm({ ...editVarForm, note: e.target.value })}
                        placeholder="Transmisi / ket. (opsional)"
                        className={inputCls}
                      />
                      <input
                        type="number"
                        min="0"
                        value={editVarForm.price}
                        onChange={(e) => setEditVarForm({ ...editVarForm, price: e.target.value })}
                        placeholder="Harga (angka)"
                        className={inputCls}
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={editVarForm.price_region}
                        onChange={(e) => setEditVarForm({ ...editVarForm, price_region: e.target.value })}
                        placeholder="Wilayah OTR (mis. OTR Jawa Timur)"
                        className={`${inputCls} flex-1`}
                      />
                      <div className="flex items-center gap-1.5 shrink-0 justify-end">
                        <button
                          type="button"
                          onClick={() => handleSaveVariant(v)}
                          className="h-9 px-3.5 rounded-lg bg-primary text-on-primary text-[12px] font-semibold whitespace-nowrap hover:bg-primary-dark"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditVarId('')}
                          className="h-9 px-3 rounded-lg border border-outline bg-bg text-on-bg text-[12px] font-semibold whitespace-nowrap hover:border-primary"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-on-bg truncate">{v.name}</div>
                      <div className="text-[11.5px] text-muted truncate">
                        {formatRupiah(v.price)} {v.price_region ? `· ${v.price_region}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const [rawName, ...restNote] = String(v.name || '').split('|');
                          setEditVarId(v.id);
                          setEditVarForm({
                            name: (rawName || '').trim(),
                            note: restNote.join('|').trim(),
                            price: String(v.price ?? ''),
                            price_region: v.price_region || '',
                          });
                        }}
                        className="text-[12px] font-semibold text-on-surface hover:text-primary"
                      >
                        Ubah
                      </button>
                      <button type="button" onClick={() => handleDeleteVariant(v)} className="text-primary-dark text-[12px] hover:underline">
                        Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={handleAddVariant} className="pt-2.5 border-t border-outline mt-auto flex flex-col gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Nama varian"
                value={varForm.name}
                onChange={(e) => setVarForm({ ...varForm, name: e.target.value })}
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Transmisi / ket. (opsional, mis. Matic)"
                value={varForm.note}
                onChange={(e) => setVarForm({ ...varForm, note: e.target.value })}
                className={inputCls}
              />
              <input
                type="number"
                required
                min="0"
                placeholder="Harga (angka)"
                value={varForm.price}
                onChange={(e) => setVarForm({ ...varForm, price: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                placeholder="Wilayah OTR (mis. OTR Jawa Timur)"
                value={varForm.price_region}
                onChange={(e) => setVarForm({ ...varForm, price_region: e.target.value })}
                className={`${inputCls} flex-1`}
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-text text-on-text text-[12px] font-semibold hover:bg-primary whitespace-nowrap shrink-0"
              >
                + Tambah varian
              </button>
            </div>
          </form>
        </section>

        <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-title text-[13.5px] font-semibold text-on-bg">Pilihan Warna ({colors.length})</h4>
            {colors.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {colors.map((c) => (
                  <div key={c.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline bg-surface text-[12px]">
                    <span className="w-3.5 h-3.5 rounded-full border border-outline" style={{ backgroundColor: c.hex || '#ccc' }} />
                    <span>{c.name}</span>
                    <button type="button" onClick={() => handleDeleteColor(c)} className="text-primary-dark font-bold ml-0.5">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <form onSubmit={handleAddColor} className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-outline">
            <input type="text" required placeholder="Nama warna" value={colorForm.name} onChange={(e) => setColorForm({ ...colorForm, name: e.target.value })} className={`${inputCls} flex-1 min-w-[160px]`} />
            <input type="color" value={colorForm.hex} onChange={(e) => setColorForm({ ...colorForm, hex: e.target.value })} className="w-9 h-9 rounded border border-outline shrink-0" />
            <label className="inline-flex items-center justify-center h-9 px-3 rounded-lg border border-outline bg-surface text-[11.5px] cursor-pointer whitespace-nowrap shrink-0">
              <span>{colorForm.photoFile ? 'Foto siap' : 'Foto'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) setCropTarget({ kind: 'color', file: f });
                }}
                className="sr-only"
              />
            </label>
            <button type="submit" disabled={addingColor} className="h-9 px-3.5 rounded-lg bg-text text-on-text text-[12px] font-semibold hover:bg-primary whitespace-nowrap shrink-0">
              {addingColor ? '...' : '+ Warna'}
            </button>
          </form>
        </section>
      </div>

      {/* Foto Mobil: Dikelompokkan per kategori + scroll ~9 item + bisa edit */}
      <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-title text-[13.5px] font-semibold text-on-bg">Foto Mobil ({photos.length})</h4>
          <span className="text-[11px] text-muted">Dikelompokkan per bagian · Scroll untuk lihat semua</span>
        </div>

        <div className="max-h-[340px] overflow-y-auto pr-1 flex flex-col gap-3.5">
          {PHOTO_GROUPS.map((grp) => {
            const grpPhotos = photos.filter((p) => p.section === grp.value);
            if (grpPhotos.length === 0) return null;
            return (
              <div key={grp.value} className="flex flex-col gap-2">
                <div className="flex items-center justify-between border-b border-outline pb-1">
                  <span className="text-[11.5px] font-semibold uppercase tracking-wide text-primary">
                    {grp.label} ({grpPhotos.length})
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {grpPhotos.map((p) => (
                    <div key={p.id} className="p-2 rounded-lg border border-outline bg-surface flex flex-col gap-2">
                      {editPhotoId === p.id ? (
                        <div className="flex flex-col gap-1.5">
                          <select
                            value={editPhotoForm.section}
                            onChange={(e) => setEditPhotoForm({ ...editPhotoForm, section: e.target.value })}
                            className="h-8 px-2 rounded-md border border-outline bg-bg text-on-bg text-[11.5px]"
                          >
                            {PHOTO_GROUPS.map((g) => (
                              <option key={g.value} value={g.value}>{g.label}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Judul foto"
                            value={editPhotoForm.title}
                            onChange={(e) => setEditPhotoForm({ ...editPhotoForm, title: e.target.value })}
                            className="h-8 px-2 rounded-md border border-outline bg-bg text-on-bg text-[11.5px]"
                          />
                          <input
                            type="text"
                            placeholder="Penjelasan singkat"
                            value={editPhotoForm.caption}
                            onChange={(e) => setEditPhotoForm({ ...editPhotoForm, caption: e.target.value })}
                            className="h-8 px-2 rounded-md border border-outline bg-bg text-on-bg text-[11.5px]"
                          />
                          <input
                            type="text"
                            placeholder="Catatan varian (opsional)"
                            value={editPhotoForm.variant_note}
                            onChange={(e) => setEditPhotoForm({ ...editPhotoForm, variant_note: e.target.value })}
                            className="h-8 px-2 rounded-md border border-outline bg-bg text-on-bg text-[11.5px]"
                          />
                          <div className="flex items-center justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={async () => {
                                const { error } = await supabase
                                  .from('car_photos')
                                  .update({
                                    section: editPhotoForm.section,
                                    title: editPhotoForm.title.trim() || null,
                                    caption: editPhotoForm.caption.trim() || null,
                                    variant_note: editPhotoForm.variant_note.trim() || null,
                                  })
                                  .eq('id', p.id);
                                if (error) notify(error.message, 'error');
                                else {
                                  setEditPhotoId('');
                                  notify('Detail foto diperbarui.', 'success');
                                  onSaved();
                                }
                              }}
                              className="h-7 px-2.5 rounded bg-primary text-on-primary text-[11px] font-semibold"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditPhotoId('')}
                              className="h-7 px-2.5 rounded border border-outline bg-bg text-on-bg text-[11px] font-semibold"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <img src={p.url} alt={p.title || ''} className="w-16 h-12 rounded object-cover border border-outline shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[12px] font-semibold text-on-surface truncate">{p.title || grp.label}</div>
                            <div className="text-[11px] text-muted truncate">
                              {p.is_cover ? 'Foto Utama · ' : ''}{p.caption || p.variant_note || grp.label}
                            </div>
                            <div className="flex flex-wrap gap-2.5 pt-0.5 text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditPhotoId(p.id);
                                  setEditPhotoForm({
                                    section: p.section || 'eksterior',
                                    title: p.title || '',
                                    caption: p.caption || '',
                                    variant_note: p.variant_note || '',
                                  });
                                }}
                                className="underline text-on-bg"
                              >
                                Ubah
                              </button>
                              {!p.is_cover && (
                                <button type="button" onClick={() => handleSetCover(p)} className="underline text-on-bg">Jadikan utama</button>
                              )}
                              <button type="button" onClick={() => handleDeletePhoto(p)} className="underline text-primary-dark">Hapus</button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddPhoto} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-outline">
          <select value={photoForm.section} onChange={(e) => setPhotoForm({ ...photoForm, section: e.target.value })} className={inputCls}>
            {PHOTO_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>{g.label}</option>
            ))}
          </select>
          <input type="text" placeholder="Judul foto" value={photoForm.title} onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })} className={inputCls} />
          <input type="text" placeholder="Penjelasan singkat" value={photoForm.caption} onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })} className={inputCls} />
          <input type="text" placeholder="Catatan varian (opsional)" value={photoForm.variant_note} onChange={(e) => setPhotoForm({ ...photoForm, variant_note: e.target.value })} className={inputCls} />
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-outline bg-surface text-[12px] font-medium cursor-pointer hover:border-primary">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add_photo_alternate</span>
              <span>{photoForm.file ? photoForm.file.name : 'Pilih foto'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) setCropTarget({ kind: 'photo', file: f });
                }}
                className="sr-only"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[12px]">
              <input type="checkbox" checked={photoForm.is_cover} onChange={(e) => setPhotoForm({ ...photoForm, is_cover: e.target.checked })} className="w-4 h-4 rounded" />
              <span>Jadikan foto utama</span>
            </label>
            <button type="submit" disabled={uploadingPhoto} className="ml-auto h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark">
              {uploadingPhoto ? 'Mengunggah...' : 'Unggah foto'}
            </button>
          </div>
        </form>
      </section>
      {importModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-[2px] p-4 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            onClick={() => !importingVars && setImportModal(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-bg border border-outline shadow-2xl p-5 flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-headline text-[16px] font-bold text-on-bg">Import Varian &amp; Harga OTR</h3>
                  <p className="text-[12px] text-muted mt-0.5">
                    File: <strong className="text-on-bg">{importModal.fileName}</strong> · Terbaca <strong className="text-primary">{importModal.rows.length}</strong> varian valid.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={importingVars}
                  onClick={() => setImportModal(null)}
                  className="w-8 h-8 rounded-full bg-surface border border-outline inline-flex items-center justify-center text-on-bg hover:border-primary"
                  aria-label="Tutup modal import"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>

              <div className="rounded-xl border border-outline bg-surface/60 overflow-hidden max-h-40 overflow-y-auto divide-y divide-outline">
                {importModal.rows.slice(0, 5).map((r, i) => (
                  <div key={i} className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]">
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-on-bg">{r.name}</span>
                      {r.note && <span className="text-muted"> · {r.note}</span>}
                    </div>
                    <span className="font-semibold text-primary tabular-nums shrink-0">{formatRupiah(r.price)}</span>
                  </div>
                ))}
                {importModal.rows.length > 5 && (
                  <div className="px-3 py-1.5 text-[11px] text-muted text-center">
                    ...dan {importModal.rows.length - 5} varian lainnya
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-semibold text-on-bg">Pilih metode import:</span>
                <label
                  className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 transition-colors ${importModal.mode === 'keep'
                      ? 'border-primary bg-promo-bg/50'
                      : 'border-outline bg-bg hover:border-primary/50'
                    }`}
                >
                  <input
                    type="radio"
                    name="importMode"
                    checked={importModal.mode === 'keep'}
                    onChange={() => setImportModal({ ...importModal, mode: 'keep' })}
                    className="mt-0.5 accent-primary"
                  />
                  <div>
                    <div className="text-[12.5px] font-semibold text-on-bg">Pertahankan data lama</div>
                    <div className="text-[11.5px] text-muted">
                      {variants.length} varian lama tetap ada, lalu ditambah {importModal.rows.length} varian hasil import.
                    </div>
                  </div>
                </label>

                <label
                  className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 transition-colors ${importModal.mode === 'replace'
                      ? 'border-primary bg-promo-bg/50'
                      : 'border-outline bg-bg hover:border-primary/50'
                    }`}
                >
                  <input
                    type="radio"
                    name="importMode"
                    checked={importModal.mode === 'replace'}
                    onChange={() => setImportModal({ ...importModal, mode: 'replace' })}
                    className="mt-0.5 accent-primary"
                  />
                  <div>
                    <div className="text-[12.5px] font-semibold text-on-bg">Ubah sepenuhnya dengan data baru</div>
                    <div className="text-[11.5px] text-muted">
                      Seluruh {variants.length} varian lama untuk <strong className="text-on-bg">{car.name}</strong> akan dihapus dan diganti dengan {importModal.rows.length} varian baru.
                    </div>
                  </div>
                </label>
              </div>

              {importError && (
                <div className="px-3 py-2 rounded-lg bg-promo-bg border border-primary/40 text-on-promo text-[12px] font-medium">
                  Gagal menyimpan: {importError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-outline">
                <button
                  type="button"
                  disabled={importingVars}
                  onClick={() => setImportModal(null)}
                  className="h-9 px-4 rounded-lg border border-outline bg-bg text-on-bg text-[12.5px] font-semibold hover:border-primary"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={importingVars}
                  onClick={handleConfirmImport}
                  className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark disabled:opacity-60"
                >
                  {importingVars ? 'Mengimpor...' : 'Terapkan Import'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {cropTarget && (
        <ImageCropModal
          file={cropTarget.file}
          defaultAspect={cropTarget.kind === 'color' ? '4:3' : '16:10'}
          onCancel={() => setCropTarget(null)}
          onConfirm={(croppedFile) => {
            if (cropTarget.kind === 'color') {
              setColorForm((prev) => ({ ...prev, photoFile: croppedFile }));
            } else {
              setPhotoForm((prev) => ({ ...prev, file: croppedFile }));
            }
            setCropTarget(null);
          }}
        />
      )}
    </div>
  );
}

const inputCls =
  'w-full h-9 px-3 rounded-lg border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary transition-colors';
const textareaCls =
  'w-full min-h-[88px] px-3 py-2 rounded-lg border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary resize-y transition-colors';
