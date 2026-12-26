import { useState } from 'react';
import { supabase, uploadMediaFile, removeMediaByUrl } from '../lib/supabase';
import { applyProfileBranding } from '../lib/theme';
import ImageCropModal from '../components/ImageCropModal';

export default function AdminThemeSeoTab({ profile, onSaved, notify }) {
  const [form, setForm] = useState(() => ({
    color_primary: profile?.color_primary || '#E60012',
    color_primary_dark: profile?.color_primary_dark || '#B3000F',
    logo_url: profile?.logo_url || '',
    favicon_url: profile?.favicon_url || '',
    seo_title: profile?.seo_title || '',
    seo_description: profile?.seo_description || '',
    share_image_url: profile?.share_image_url || '',
    login_badge: profile?.socials?.login_badge || 'Admin Katalog',
    login_title: profile?.socials?.login_title || 'Selamat datang kembali',
    login_subtitle: profile?.socials?.login_subtitle || 'Silakan masukkan email dan kata sandi akun admin Anda.',
    login_show_illustration: profile?.socials?.login_show_illustration !== false,
  }));
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [cropState, setCropState] = useState(null);

  const handleUpload = (field, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropState({ field, file });
  };

  const handleCropConfirm = async (compressed) => {
    if (!cropState) return;
    const { field } = cropState;
    setCropState(null);
    setUploadingField(field);
    try {
      let fileToUpload = compressed;
      if (field === 'favicon_url') {
        fileToUpload = await padSquareTransparent(compressed, 192);
      }
      const url = await uploadMediaFile(fileToUpload, 'branding');
      if (form[field]) await removeMediaByUrl(form[field]);
      const { error } = await supabase.from('profile').update({ [field]: url }).eq('id', 1);
      if (error) throw error;
      setForm((prev) => {
        const next = { ...prev, [field]: url };
        applyProfileBranding(next);
        return next;
      });
      notify('Gambar berhasil diunggah & disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal mengunggah gambar.', 'error');
    } finally {
      setUploadingField('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profile')
        .update({
          color_primary: form.color_primary,
          color_primary_dark: form.color_primary_dark,
          logo_url: form.logo_url || null,
          favicon_url: form.favicon_url || null,
          seo_title: form.seo_title.trim() || null,
          seo_description: form.seo_description.trim() || null,
          share_image_url: form.share_image_url || null,
          socials: {
            ...(profile?.socials || {}),
            login_badge: form.login_badge.trim() || 'Admin Katalog',
            login_title: form.login_title.trim() || 'Selamat datang kembali',
            login_subtitle: form.login_subtitle.trim() || '',
            login_show_illustration: Boolean(form.login_show_illustration),
          },
        })
        .eq('id', 1);
      if (error) throw error;
      applyProfileBranding(form);
      notify('Tampilan merek dan pengaturan SEO berhasil disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menyimpan tampilan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
      <div className="bg-bg border border-outline rounded-xl px-4 py-3">
        <h1 className="font-headline text-[17px] font-bold text-on-surface leading-tight">
          Tampilan Merek, SEO &amp; Halaman Login
        </h1>
        <p className="font-caption text-[12px] text-muted mt-0.5">
          Sesuaikan warna aksen merek dealer, logo, ikon tab, SEO, serta teks pada halaman masuk admin.
        </p>
      </div>

      <div className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Warna &amp; Logo Merek</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Warna utama (--primary)</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.color_primary}
                onChange={(e) => setForm({ ...form, color_primary: e.target.value })}
                className="w-10 h-9 rounded-[8px] border border-outline cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={form.color_primary}
                onChange={(e) => setForm({ ...form, color_primary: e.target.value })}
                className={inputCls}
              />
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Warna saat ditekan (--primary-dark)</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.color_primary_dark}
                onChange={(e) => setForm({ ...form, color_primary_dark: e.target.value })}
                className="w-10 h-9 rounded-[8px] border border-outline cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={form.color_primary_dark}
                onChange={(e) => setForm({ ...form, color_primary_dark: e.target.value })}
                className={inputCls}
              />
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-2">
          <ImageUploadBox
            label="Logo header"
            url={form.logo_url}
            uploading={uploadingField === 'logo_url'}
            onUpload={(e) => handleUpload('logo_url', e)}
          />
          <ImageUploadBox
            label="Ikon tab browser (Favicon)"
            url={form.favicon_url}
            uploading={uploadingField === 'favicon_url'}
            onUpload={(e) => handleUpload('favicon_url', e)}
          />
        </div>
      </div>

      <div className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Berbagi &amp; SEO</h2>
        <label className="flex flex-col gap-1">
          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Judul situs (SEO Title)</span>
          <input
            type="text"
            value={form.seo_title}
            onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
            placeholder="Contoh: Rizky Pratama · Katalog Mobil Resmi Mitsubishi Jakarta"
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">Deskripsi singkat</span>
          <textarea
            rows={2}
            value={form.seo_description}
            onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
            placeholder="Keterangan singkat saat tautan dibagikan di WhatsApp atau media sosial"
            className={textareaCls}
          />
        </label>
        <ImageUploadBox
          label="Gambar pratinjau saat tautan dibagikan"
          url={form.share_image_url}
          uploading={uploadingField === 'share_image_url'}
          onUpload={(e) => handleUpload('share_image_url', e)}
        />
      </div>

      <div className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Tampilan halaman login admin</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-caption-sm font-semibold text-on-bg">Label badge</span>
            <input
              type="text"
              value={form.login_badge}
              onChange={(e) => setForm({ ...form, login_badge: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-caption-sm font-semibold text-on-bg">Judul sambutan</span>
            <input
              type="text"
              value={form.login_title}
              onChange={(e) => setForm({ ...form, login_title: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-label text-caption-sm font-semibold text-on-bg">Subjudul sambutan</span>
            <input
              type="text"
              value={form.login_subtitle}
              onChange={(e) => setForm({ ...form, login_subtitle: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="inline-flex items-center gap-2 min-h-11 cursor-pointer sm:col-span-2">
            <input
              type="checkbox"
              checked={form.login_show_illustration}
              onChange={(e) => setForm({ ...form, login_show_illustration: e.target.checked })}
              className="w-5 h-5 rounded text-primary focus:ring-primary"
            />
            <span className="font-label text-caption-md text-on-bg">Tampilkan panel kanan di halaman login</span>
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-dark transition-colors disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan tampilan & SEO'}
        </button>
      </div>
      {cropState && (
        <ImageCropModal
          file={cropState.file}
          defaultAspect={cropState.field === 'share_image_url' ? '16:10' : 'free'}
          forceJpeg={cropState.field === 'share_image_url'}
          onCancel={() => setCropState(null)}
          onConfirm={handleCropConfirm}
        />
      )}
    </form>
  );
}

function ImageUploadBox({ label, url, uploading, onUpload }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-dashed border-outline bg-surface/50 hover:border-primary/60 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        {url ? (
          <img src={url} alt={label} className="w-12 h-12 rounded-[8px] object-contain p-1 border border-outline shrink-0 bg-bg" />
        ) : (
          <div className="w-12 h-12 rounded-[8px] bg-bg border border-outline flex items-center justify-center text-muted shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">image</span>
          </div>
        )}
        <div className="flex flex-col min-w-0">
          <span className="text-[12.5px] font-semibold text-on-bg truncate">{label}</span>
          <span className="text-[11px] text-muted">{url ? 'Gambar terpasang' : 'Belum ada gambar'}</span>
        </div>
      </div>
      <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-bg border border-outline text-on-bg text-[12px] font-semibold hover:border-primary hover:text-primary cursor-pointer shrink-0 transition-colors">
        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">upload</span>
        <span>{uploading ? 'Mengunggah...' : 'Pilih'}</span>
        <input type="file" accept="image/*" onChange={onUpload} disabled={uploading} className="sr-only" />
      </label>
    </div>
  );
}

const inputCls =
  'w-full h-9 px-3 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary transition-colors';
const textareaCls =
  'w-full min-h-[76px] px-3 py-2 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary resize-y transition-colors';

async function padSquareTransparent(file, size = 192) {
  try {
    const bmp = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const scale = Math.min(size / bmp.width, size / bmp.height);
    const dw = Math.round(bmp.width * scale);
    const dh = Math.round(bmp.height * scale);
    const dx = Math.round((size - dw) / 2);
    const dy = Math.round((size - dh) / 2);
    ctx.drawImage(bmp, dx, dy, dw, dh);
    bmp.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return file;
    const base = (file.name || 'favicon').replace(/\.[^.]+$/, '');
    return new File([blob], `${base}.png`, { type: 'image/png' });
  } catch {
    return file;
  }
}
