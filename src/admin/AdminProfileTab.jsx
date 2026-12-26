import { useState } from 'react';
import { supabase, uploadMediaFile, removeMediaByUrl } from '../lib/supabase';
import ImageCropModal from '../components/ImageCropModal';

export default function AdminProfileTab({ profile, onSaved, notify }) {
  const [form, setForm] = useState(() => ({
    sales_name: profile?.sales_name || '',
    photo_url: profile?.photo_url || '',
    bio: profile?.bio || '',
    whatsapp: profile?.whatsapp || '',
    dealer_name: profile?.dealer_name || '',
    dealer_address: profile?.dealer_address || '',
    service_area: profile?.service_area || '',
    maps_url: profile?.maps_url || '',
    official_account: profile?.official_account || '',
    socials: {
      instagram: profile?.socials?.instagram || '',
      tiktok: profile?.socials?.tiktok || '',
      facebook: profile?.socials?.facebook || '',
      open_hours: profile?.socials?.open_hours || 'Senin–Minggu 08.30–17.00 WIB',
    },
    wa_messages: {
      general: profile?.wa_messages?.general || 'Halo {sales}, saya mau konsultasi mobil baru.',
      car: profile?.wa_messages?.car || 'Halo {sales}, saya tertarik dengan {mobil}.',
      variant: profile?.wa_messages?.variant || 'Halo {sales}, saya minat {mobil} {varian}.',
      credit: profile?.wa_messages?.credit || 'Halo {sales}, saya mau tanya info cicilan {mobil}.',
      brochure: profile?.wa_messages?.brochure || 'Halo {sales}, tolong kirim brosur {mobil}.',
    },
  }));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cropFile, setCropFile] = useState(null);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [updatingAuth, setUpdatingAuth] = useState(false);

  const handleAuthUpdate = async (e) => {
    e.preventDefault();
    if (!newEmail.trim() && !newPassword.trim()) {
      notify('Isi email baru atau kata sandi baru.', 'error');
      return;
    }
    setUpdatingAuth(true);
    try {
      const payload = {};
      if (newEmail.trim()) payload.email = newEmail.trim();
      if (newPassword.trim()) payload.password = newPassword.trim();
      const { error } = await supabase.auth.updateUser(payload);
      if (error) throw error;
      setNewPassword('');
      notify('Pengaturan akun login admin diperbarui.', 'success');
    } catch (err) {
      notify(err?.message || 'Gagal memperbarui akun login.', 'error');
    } finally {
      setUpdatingAuth(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropFile(file);
  };

  const handleCropConfirm = async (compressed) => {
    setCropFile(null);
    setUploading(true);
    try {
      const url = await uploadMediaFile(compressed, 'profile');
      if (form.photo_url) await removeMediaByUrl(form.photo_url);
      const { error } = await supabase.from('profile').update({ photo_url: url }).eq('id', 1);
      if (error) throw error;
      setForm((prev) => ({ ...prev, photo_url: url }));
      notify('Foto sales berhasil diunggah & disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profile')
        .update({
          sales_name: form.sales_name.trim(),
          photo_url: form.photo_url.trim() || null,
          bio: form.bio.trim() || null,
          whatsapp: form.whatsapp.trim() || null,
          dealer_name: form.dealer_name.trim() || null,
          dealer_address: form.dealer_address.trim() || null,
          service_area: form.service_area.trim() || null,
          maps_url: form.maps_url.trim() || null,
          official_account: form.official_account.trim() || null,
          socials: {
            ...(profile?.socials || {}),
            ...form.socials,
          },
          wa_messages: form.wa_messages,
        })
        .eq('id', 1);
      if (error) throw error;
      notify('Profil, dealer, dan pesan WhatsApp berhasil disimpan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menyimpan profil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
    <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
      <div className="bg-bg border border-outline rounded-xl px-4 py-3">
        <h1 className="font-headline text-[17px] font-bold text-on-surface leading-tight">
          Profil, Dealer &amp; WhatsApp
        </h1>
        <p className="font-caption text-[12px] text-muted mt-0.5">
          Data ini tampil di header, hero, lokasi dealer, dan menjadi tujuan semua tombol WhatsApp.
        </p>
      </div>

      <div className="bg-bg border border-outline rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Identitas Sales &amp; Foto</h2>

        <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-md">
          {form.photo_url ? (
            <img
              src={form.photo_url}
              alt="Pratinjau foto sales"
              className="w-20 h-20 rounded-md object-cover border border-outline shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-md bg-surface border border-outline flex items-center justify-center text-muted shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">person</span>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded border border-outline bg-surface text-on-surface font-label text-caption-md hover:border-primary cursor-pointer w-fit">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">upload</span>
              <span>{uploading ? 'Mengompres & mengunggah...' : 'Unggah foto sales'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={uploading} className="sr-only" />
            </label>
            <span className="font-caption text-caption-sm text-muted">Otomatis dikompres ~300 KB sebelum disimpan.</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <Field label="Nama sales">
            <input
              type="text"
              value={form.sales_name}
              onChange={(e) => setForm({ ...form, sales_name: e.target.value })}
              placeholder="Contoh: Rizky Pratama"
              className={inputCls}
            />
          </Field>
          <Field label="Nomor WhatsApp (62...)">
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="Contoh: 6281234567890"
              className={inputCls}
            />
          </Field>
          <Field label="Bio / jabatan singkat">
            <input
              type="text"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Contoh: Sales Resmi Mitsubishi"
              className={inputCls}
            />
          </Field>
          <Field label="Area layanan">
            <input
              type="text"
              value={form.service_area}
              onChange={(e) => setForm({ ...form, service_area: e.target.value })}
              placeholder="Contoh: Jakarta, Bogor, Depok, Tangerang, Bekasi"
              className={inputCls}
            />
          </Field>
          <Field label="Jam buka dealer">
            <input
              type="text"
              value={form.socials.open_hours}
              onChange={(e) => setForm({ ...form, socials: { ...form.socials, open_hours: e.target.value } })}
              placeholder="Contoh: Senin–Minggu 08.30–17.00 WIB"
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      <div className="bg-bg border border-outline rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Dealer, Lokasi &amp; Rekening Resmi</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <Field label="Nama dealer resmi">
            <input
              type="text"
              value={form.dealer_name}
              onChange={(e) => setForm({ ...form, dealer_name: e.target.value })}
              placeholder="Contoh: PT Srikandi Diamond Motors"
              className={inputCls}
            />
          </Field>
          <Field label="Tautan Google Maps">
            <input
              type="url"
              value={form.maps_url}
              onChange={(e) => setForm({ ...form, maps_url: e.target.value })}
              placeholder="https://maps.google.com/..."
              className={inputCls}
            />
          </Field>
          <Field label="Alamat dealer" className="md:col-span-2">
            <textarea
              rows={2}
              value={form.dealer_address}
              onChange={(e) => setForm({ ...form, dealer_address: e.target.value })}
              placeholder="Alamat lengkap showroom dealer"
              className={textareaCls}
            />
          </Field>
          <Field label="Info rekening resmi dealer (anti-penipuan)" className="md:col-span-2">
            <input
              type="text"
              value={form.official_account}
              onChange={(e) => setForm({ ...form, official_account: e.target.value })}
              placeholder="Contoh: BCA 123-456-7890 a.n. PT Srikandi Diamond Motors"
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      <div className="bg-bg border border-outline rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Media Sosial &amp; Template Pesan WhatsApp</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <Field label="Instagram URL">
            <input
              type="url"
              value={form.socials.instagram}
              onChange={(e) => setForm({ ...form, socials: { ...form.socials, instagram: e.target.value } })}
              placeholder="https://instagram.com/..."
              className={inputCls}
            />
          </Field>
          <Field label="TikTok URL">
            <input
              type="url"
              value={form.socials.tiktok}
              onChange={(e) => setForm({ ...form, socials: { ...form.socials, tiktok: e.target.value } })}
              placeholder="https://tiktok.com/@..."
              className={inputCls}
            />
          </Field>
          <Field label="Facebook URL">
            <input
              type="url"
              value={form.socials.facebook}
              onChange={(e) => setForm({ ...form, socials: { ...form.socials, facebook: e.target.value } })}
              placeholder="https://facebook.com/..."
              className={inputCls}
            />
          </Field>
        </div>

        <p className="font-caption text-caption-sm text-muted">
          Placeholder yang didukung: <code className="text-on-bg">{'{sales}'}</code>,{' '}
          <code className="text-on-bg">{'{mobil}'}</code>, <code className="text-on-bg">{'{varian}'}</code>
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <Field label="Pesan WA umum (header/hero)">
            <input
              type="text"
              value={form.wa_messages.general}
              onChange={(e) => setForm({ ...form, wa_messages: { ...form.wa_messages, general: e.target.value } })}
              className={inputCls}
            />
          </Field>
          <Field label="Pesan WA detail mobil">
            <input
              type="text"
              value={form.wa_messages.car}
              onChange={(e) => setForm({ ...form, wa_messages: { ...form.wa_messages, car: e.target.value } })}
              className={inputCls}
            />
          </Field>
          <Field label="Pesan WA per varian">
            <input
              type="text"
              value={form.wa_messages.variant}
              onChange={(e) => setForm({ ...form, wa_messages: { ...form.wa_messages, variant: e.target.value } })}
              className={inputCls}
            />
          </Field>
          <Field label="Pesan WA tanya cicilan">
            <input
              type="text"
              value={form.wa_messages.credit}
              onChange={(e) => setForm({ ...form, wa_messages: { ...form.wa_messages, credit: e.target.value } })}
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 px-6 py-2.5 rounded bg-primary text-on-primary font-label text-caption-md hover:bg-primary-dark transition-colors disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan profil & WhatsApp'}
        </button>
      </div>
    </form>

    <form onSubmit={handleAuthUpdate} className="bg-bg border border-outline rounded-md p-gutter-md lg:p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
      <div className="sm:col-span-2 border-b border-outline pb-gutter-sm">
        <h2 className="font-title text-label-lg text-on-bg">Keamanan &amp; akun login admin</h2>
        <p className="font-caption text-caption-sm text-muted">Email dan kata sandi untuk masuk ke halaman /admin/login.</p>
      </div>
      <Field label="Email login baru (opsional)">
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="Kosongkan jika tidak diubah"
          className={inputCls}
        />
      </Field>
      <Field label="Kata sandi baru (opsional)">
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Kosongkan jika tidak diubah"
          className={inputCls}
        />
      </Field>
      <div className="sm:col-span-2 flex justify-end">
        <button
          type="submit"
          disabled={updatingAuth}
          className="min-h-11 px-5 py-2 rounded bg-text text-on-text font-label text-caption-md hover:bg-primary transition-colors disabled:opacity-60"
        >
          {updatingAuth ? 'Memperbarui...' : 'Perbarui akun login'}
        </button>
      </div>
    </form>
    {cropFile && (
      <ImageCropModal
        file={cropFile}
        defaultAspect="1:1"
        onCancel={() => setCropFile(null)}
        onConfirm={handleCropConfirm}
      />
    )}
    </div>
  );
}

const inputCls =
  'w-full h-9 px-3 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary transition-colors';
const textareaCls =
  'w-full min-h-[76px] px-3 py-2 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary resize-y transition-colors';

function Field({ label, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">{label}</span>
      {children}
    </label>
  );
}
