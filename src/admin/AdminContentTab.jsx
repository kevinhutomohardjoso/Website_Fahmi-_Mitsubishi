import { useState } from 'react';
import { supabase, uploadMediaFile, removeMediaByUrl } from '../lib/supabase';
import ImageCropModal from '../components/ImageCropModal';
import IconPicker from '../components/IconPicker';

export default function AdminContentTab({
  gallery,
  testimonials,
  benefits,
  faqs,
  creditDocs = [],
  creditSection,
  promos = [],
  onSaved,
  notify,
}) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="bg-bg border border-outline rounded-xl px-4 py-3">
        <h1 className="font-headline text-[17px] font-bold text-on-surface leading-tight">
          Galeri, Promo, Keunggulan &amp; Tanya Jawab
        </h1>
        <p className="font-caption text-[12px] text-muted mt-0.5">
          Kelola foto serah terima &amp; testimoni, promo terjadwal otomatis, keunggulan layanan, tanya jawab, dan syarat kredit.
        </p>
      </div>

      <PromosSection items={promos} onSaved={onSaved} notify={notify} />
      <GalleryTestimonialSection
        gallery={gallery}
        testimonials={testimonials}
        onSaved={onSaved}
        notify={notify}
      />
      <BenefitsSection items={benefits} onSaved={onSaved} notify={notify} />
      <FaqsSection items={faqs} onSaved={onSaved} notify={notify} />
      <CreditDocsSection items={creditDocs} creditSection={creditSection} onSaved={onSaved} notify={notify} />
    </div>
  );
}

function GalleryTestimonialSection({ gallery, testimonials, onSaved, notify }) {
  const [form, setForm] = useState({
    car_name: '',
    brand_name: '',
    city: '',
    taken_on: '',
    buyer_name: '',
    body: '',
    croppedFile: null,
    previewUrl: '',
  });
  const [cropFile, setCropFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropFile(file);
  };

  const handleCropped = (file) => {
    setCropFile(null);
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({ ...prev, croppedFile: file, previewUrl }));
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.croppedFile) {
      notify('Pilih dan crop foto serah terima terlebih dahulu.', 'error');
      return;
    }
    setSaving(true);
    try {
      const url = await uploadMediaFile(form.croppedFile, 'gallery');
      const nextSort = gallery.length;

      const { error: galErr } = await supabase.from('gallery').insert({
        url,
        car_name: form.car_name.trim() || null,
        brand_name: form.brand_name.trim() || null,
        city: form.city.trim() || null,
        caption: form.body.trim() || null,
        taken_on: form.taken_on || null,
        sort: nextSort,
      });
      if (galErr) throw galErr;

      if (form.buyer_name.trim() || form.body.trim()) {
        const { error: testErr } = await supabase.from('testimonials').insert({
          buyer_name: form.buyer_name.trim() || null,
          body: form.body.trim() || null,
          image_url: url,
          sort: nextSort,
        });
        if (testErr) throw testErr;
      }

      if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
      setForm({
        car_name: '',
        brand_name: '',
        city: '',
        taken_on: '',
        buyer_name: '',
        body: '',
        croppedFile: null,
        previewUrl: '',
      });
      notify('Foto serah terima & testimoni ditambahkan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menambah galeri & testimoni.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item, pairedTest) => {
    const nextVis = !item.visible;
    await supabase.from('gallery').update({ visible: nextVis }).eq('id', item.id);
    if (pairedTest) {
      await supabase.from('testimonials').update({ visible: nextVis }).eq('id', pairedTest.id);
    }
    onSaved();
  };

  const handleDelete = async (item, pairedTest) => {
    if (!window.confirm('Hapus foto serah terima & testimoni ini?')) return;
    await removeMediaByUrl(item.url);
    await supabase.from('gallery').delete().eq('id', item.id);
    if (pairedTest) {
      await supabase.from('testimonials').delete().eq('id', pairedTest.id);
    }
    notify('Data serah terima & testimoni dihapus.', 'success');
    onSaved();
  };

  return (
    <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3.5">
      <div>
        <h2 className="font-title text-[14px] font-semibold text-on-bg">
          Galeri Serah Terima &amp; Testimoni ({gallery.length})
        </h2>
        <p className="text-[11.5px] text-muted">
          Langkah 1: Pilih &amp; crop foto serah terima. Langkah 2: Isi detail unit &amp; testimoni pembeli.
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-surface/60 border border-outline rounded-xl p-3 flex flex-col gap-3">
        {/* Step 1: Foto + Preview */}
        <div className="flex flex-wrap items-center gap-3 pb-2.5 border-b border-outline">
          {form.previewUrl ? (
            <img
              src={form.previewUrl}
              alt="Pratinjau serah terima"
              className="w-24 h-16 rounded-lg object-cover border border-outline shrink-0"
            />
          ) : (
            <div className="w-24 h-16 rounded-lg bg-bg border border-dashed border-outline flex items-center justify-center text-muted shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">photo_camera</span>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <span className="font-label text-[11.5px] font-semibold uppercase tracking-wide text-primary">
              1. Foto Serah Terima (Wajib)
            </span>
            <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] border border-outline bg-bg text-[12px] font-semibold text-on-bg hover:border-primary cursor-pointer w-fit">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">crop</span>
              <span>{form.croppedFile ? 'Ganti & crop ulang foto' : 'Pilih & crop foto'}</span>
              <input type="file" accept="image/*" onChange={handleFileSelect} className="sr-only" />
            </label>
          </div>
        </div>

        {/* Step 2: Detail Unit & Testimoni */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">Nama mobil</span>
            <input
              type="text"
              placeholder="Contoh: Xpander Cross"
              value={form.car_name}
              onChange={(e) => setForm({ ...form, car_name: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">Merek</span>
            <input
              type="text"
              placeholder="Contoh: Mitsubishi"
              value={form.brand_name}
              onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">Kota serah terima</span>
            <input
              type="text"
              placeholder="Contoh: Malang"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">Tanggal serah terima</span>
            <input
              type="date"
              value={form.taken_on}
              onChange={(e) => setForm({ ...form, taken_on: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">Nama pembeli (berizin)</span>
            <input
              type="text"
              placeholder="Contoh: Bapak Hendra"
              value={form.buyer_name}
              onChange={(e) => setForm({ ...form, buyer_name: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">Isi testimoni / keterangan</span>
            <input
              type="text"
              placeholder="Contoh: Proses cepat dan unit diantar tepat waktu."
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-[8px] bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60"
          >
            {saving ? 'Mengunggah...' : '+ Simpan galeri & testimoni'}
          </button>
        </div>
      </form>

      {/* Paired Gallery + Testimonial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {gallery.map((g, idx) => {
          const pairedTest = testimonials[idx] || null;
          return (
            <div key={g.id} className="rounded-xl border border-outline bg-surface/60 overflow-hidden flex flex-col">
              <img src={g.url} alt={g.car_name || ''} className="w-full aspect-[4/3] object-cover" />
              <div className="p-3 flex flex-col gap-1 flex-1">
                <div className="text-[13px] font-semibold text-on-surface">{g.car_name || 'Serah terima'}</div>
                <div className="text-[11.5px] text-muted">{[g.city, g.taken_on].filter(Boolean).join(' · ')}</div>
                {(pairedTest?.body || g.caption) && (
                  <p className="text-[12px] text-on-bg pt-1 line-clamp-2">
                    &ldquo;{pairedTest?.body || g.caption}&rdquo;
                  </p>
                )}
                {pairedTest?.buyer_name && (
                  <span className="text-[11px] font-semibold text-muted">— {pairedTest.buyer_name}</span>
                )}
                <div className="flex justify-between gap-2 pt-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => handleToggle(g, pairedTest)}
                    className={`h-7 px-2.5 rounded-[6px] border text-[11px] font-semibold transition-colors ${
                      g.visible
                        ? 'bg-bg border-outline text-on-bg hover:border-primary'
                        : 'bg-whatsapp/10 border-whatsapp/30 text-whatsapp'
                    }`}
                  >
                    {g.visible ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(g, pairedTest)}
                    className="h-7 px-2.5 rounded-[6px] bg-promo-bg text-on-promo text-[11px] font-semibold hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {cropFile && (
        <ImageCropModal
          file={cropFile}
          defaultAspect="4:3"
          onCancel={() => setCropFile(null)}
          onConfirm={handleCropped}
        />
      )}
    </section>
  );
}

function BenefitsSection({ items, onSaved, notify }) {
  const [form, setForm] = useState({ icon: 'verified', title: '', body: '' });
  const [editId, setEditId] = useState('');
  const [editForm, setEditForm] = useState({ icon: 'verified', title: '', body: '' });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const { error } = await supabase.from('benefits').insert({
      icon: form.icon || 'verified',
      title: form.title.trim(),
      body: form.body.trim() || null,
      sort: items.length,
    });
    if (error) notify(error.message, 'error');
    else {
      setForm({ icon: 'verified', title: '', body: '' });
      notify('Keunggulan ditambahkan.', 'success');
      onSaved();
    }
  };

  const handleSaveEdit = async (item) => {
    if (!editForm.title.trim()) return;
    const { error } = await supabase
      .from('benefits')
      .update({
        icon: editForm.icon || 'verified',
        title: editForm.title.trim(),
        body: editForm.body.trim() || null,
      })
      .eq('id', item.id);
    if (error) notify(error.message, 'error');
    else {
      setEditId('');
      notify('Keunggulan diperbarui.', 'success');
      onSaved();
    }
  };

  const handleToggle = async (item) => {
    await supabase.from('benefits').update({ visible: !item.visible }).eq('id', item.id);
    onSaved();
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Hapus keunggulan "${item.title}"?`)) return;
    await supabase.from('benefits').delete().eq('id', item.id);
    notify('Keunggulan dihapus.', 'success');
    onSaved();
  };

  return (
    <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
      <h2 className="font-title text-[14px] font-semibold text-on-bg">Keunggulan Layanan ({items.length})</h2>
      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <IconPicker compact value={form.icon} onChange={(icon) => setForm({ ...form, icon })} />
        <input type="text" required placeholder="Judul keunggulan" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={`${inputCls} sm:w-56`} />
        <input type="text" placeholder="Penjelasan singkat" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={`${inputCls} flex-1`} />
        <button type="submit" className="h-9 px-4 rounded-[8px] bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark transition-colors shrink-0">
          + Tambah
        </button>
      </form>
      <div className="divide-y divide-outline">
        {items.map((b) => (
          <div key={b.id} className="py-2.5 flex flex-col gap-2">
            {editId === b.id ? (
              <div className="p-2.5 rounded-xl bg-surface/70 border border-outline flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <IconPicker compact value={editForm.icon} onChange={(icon) => setEditForm({ ...editForm, icon })} />
                <input type="text" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} className={`${inputCls} sm:w-52`} />
                <input type="text" value={editForm.body} onChange={(e) => setEditForm({ ...editForm, body: e.target.value })} className={`${inputCls} flex-1`} />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => handleSaveEdit(b)} className="h-9 px-3 rounded-[8px] bg-primary text-on-primary text-[12px] font-semibold">
                    Simpan
                  </button>
                  <button type="button" onClick={() => setEditId('')} className="h-9 px-2.5 rounded-[8px] border border-outline bg-bg text-on-bg text-[12px] font-semibold">
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-promo-bg text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{b.icon || 'verified'}</span>
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-on-bg truncate">{b.title}</div>
                    <div className="text-[12px] text-muted truncate">{b.body}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(b.id);
                      setEditForm({ icon: b.icon || 'verified', title: b.title || '', body: b.body || '' });
                    }}
                    className="h-7 px-2.5 rounded-[6px] border border-outline bg-surface text-on-surface text-[11.5px] font-semibold hover:border-primary"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggle(b)}
                    className={`h-7 px-2.5 rounded-[6px] border text-[11.5px] font-semibold transition-colors ${
                      b.visible ? 'bg-surface border-outline text-on-surface hover:border-primary' : 'bg-whatsapp/10 border-whatsapp/30 text-whatsapp'
                    }`}
                  >
                    {b.visible ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="h-7 px-2.5 rounded-[6px] bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function FaqsSection({ items, onSaved, notify }) {
  const [form, setForm] = useState({ question: '', answer: '' });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) return;
    const { error } = await supabase.from('faqs').insert({
      question: form.question.trim(),
      answer: form.answer.trim(),
      sort: items.length,
    });
    if (error) notify(error.message, 'error');
    else {
      setForm({ question: '', answer: '' });
      notify('Tanya jawab ditambahkan.', 'success');
      onSaved();
    }
  };

  const handleToggle = async (item) => {
    await supabase.from('faqs').update({ visible: !item.visible }).eq('id', item.id);
    onSaved();
  };

  const handleDelete = async (item) => {
    if (!window.confirm('Hapus tanya jawab ini?')) return;
    await supabase.from('faqs').delete().eq('id', item.id);
    notify('Tanya jawab dihapus.', 'success');
    onSaved();
  };

  return (
    <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
      <h2 className="font-title text-[14px] font-semibold text-on-bg">Tanya Jawab / FAQ ({items.length})</h2>
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input type="text" required placeholder="Pertanyaan" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} className={inputCls} />
        <input type="text" required placeholder="Jawaban" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} className={inputCls} />
        <button type="submit" className="h-9 px-4 rounded-[8px] bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark transition-colors">
          + Tambah tanya jawab
        </button>
      </form>
      <div className="divide-y divide-outline">
        {items.map((f) => (
          <div key={f.id} className="py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-on-bg">{f.question}</div>
              <div className="text-[12px] text-muted truncate">{f.answer}</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleToggle(f)}
                className={`h-7 px-2.5 rounded-[6px] border text-[11.5px] font-semibold transition-colors ${
                  f.visible ? 'bg-surface border-outline text-on-surface hover:border-primary' : 'bg-whatsapp/10 border-whatsapp/30 text-whatsapp'
                }`}
              >
                {f.visible ? 'Sembunyikan' : 'Tampilkan'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(f)}
                className="h-7 px-2.5 rounded-[6px] bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary transition-colors"
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CreditDocsSection({ items, creditSection, onSaved, notify }) {
  const [newItem, setNewItem] = useState('');
  const [editId, setEditId] = useState('');
  const [editText, setEditText] = useState('');
  const [meta, setMeta] = useState({
    title: creditSection?.title || 'Syarat kredit perorangan',
    subtitle: creditSection?.subtitle ?? '2–4 Hari Kerja',
    body: creditSection?.body ?? 'Berkas dapat dikirim via WhatsApp untuk pengecekan awal sebelum survei leasing.',
  });
  const [savingMeta, setSavingMeta] = useState(false);

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    setSavingMeta(true);
    try {
      const { error } = await supabase.from('sections').upsert({
        key: 'credit',
        title: meta.title.trim() || 'Syarat kredit perorangan',
        subtitle: meta.subtitle.trim(),
        body: meta.body.trim(),
        visible: creditSection ? creditSection.visible : true,
        sort: creditSection?.sort ?? 8,
      }, { onConflict: 'key' });
      if (error) notify(error.message, 'error');
      else {
        notify('Judul & badge syarat kredit disimpan.', 'success');
        onSaved();
      }
    } finally {
      setSavingMeta(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    const { error } = await supabase.from('credit_docs').insert({
      applicant: 'perorangan',
      item: newItem.trim(),
      sort: items.length,
    });
    if (error) notify(error.message, 'error');
    else {
      setNewItem('');
      notify('Syarat kredit ditambahkan.', 'success');
      onSaved();
    }
  };

  const handleSaveEdit = async (doc) => {
    if (!editText.trim()) return;
    const { error } = await supabase.from('credit_docs').update({ item: editText.trim() }).eq('id', doc.id);
    if (error) notify(error.message, 'error');
    else {
      setEditId('');
      setEditText('');
      notify('Syarat kredit diperbarui.', 'success');
      onSaved();
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm('Hapus syarat kredit ini?')) return;
    const { error } = await supabase.from('credit_docs').delete().eq('id', doc.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Syarat kredit dihapus.', 'success');
      onSaved();
    }
  };

  return (
    <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
      <div>
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Syarat Kredit Perorangan ({items.length})</h2>
        <p className="text-[11.5px] text-muted mt-0.5">
          Atur judul kartu, badge estimasi proses (mis. 2–4 Hari Kerja), catatan bawah, dan daftar dokumen checklist.
        </p>
      </div>
      <form onSubmit={handleSaveMeta} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg bg-surface/60 border border-outline items-end">
        <label className="sm:col-span-4 flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">Judul kartu</span>
          <input type="text" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} className={inputCls} />
        </label>
        <label className="sm:col-span-3 flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">Badge proses</span>
          <input type="text" placeholder="2–4 Hari Kerja" value={meta.subtitle} onChange={(e) => setMeta({ ...meta, subtitle: e.target.value })} className={inputCls} />
        </label>
        <label className="sm:col-span-3 flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">Catatan bawah</span>
          <input type="text" value={meta.body} onChange={(e) => setMeta({ ...meta, body: e.target.value })} className={inputCls} />
        </label>
        <button type="submit" disabled={savingMeta} className="sm:col-span-2 h-9 px-3 rounded-[8px] bg-text text-on-text text-[12px] font-semibold hover:bg-primary transition-colors disabled:opacity-60">
          {savingMeta ? 'Menyimpan...' : 'Simpan header'}
        </button>
      </form>
      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          required
          placeholder="Contoh: KTP pemohon & pasangan (jika menikah)"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          className={inputCls}
        />
        <button type="submit" className="h-9 px-4 rounded-[8px] bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark transition-colors shrink-0">
          + Tambah syarat
        </button>
      </form>
      <div className="divide-y divide-outline">
        {items.map((doc) => (
          <div key={doc.id} className="py-2 flex items-center justify-between gap-2">
            {editId === doc.id ? (
              <input
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className={inputCls}
                autoFocus
              />
            ) : (
              <span className="text-[13px] text-on-bg min-w-0 truncate">{doc.item}</span>
            )}
            <div className="flex items-center gap-1.5 shrink-0">
              {editId === doc.id ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(doc)}
                    className="h-7 px-2.5 rounded-[6px] bg-primary text-on-primary text-[11.5px] font-semibold hover:bg-primary-dark transition-colors"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditId('');
                      setEditText('');
                    }}
                    className="h-7 px-2.5 rounded-[6px] border border-outline bg-surface text-on-surface text-[11.5px] font-semibold"
                  >
                    Batal
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(doc.id);
                      setEditText(doc.item);
                    }}
                    className="h-7 px-2.5 rounded-[6px] border border-outline bg-surface text-on-surface text-[11.5px] font-semibold hover:border-primary transition-colors"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc)}
                    className="h-7 px-2.5 rounded-[6px] bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    Hapus
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const inputCls =
  'w-full h-9 px-3 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary transition-colors';

function PromosSection({ items, onSaved, notify }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const plus30Str = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    title: '',
    body: '',
    starts_on: todayStr,
    ends_on: plus30Str,
    file: null,
  });
  const [editId, setEditId] = useState('');
  const [editForm, setEditForm] = useState({ title: '', body: '', starts_on: '', ends_on: '' });
  const [cropFile, setCropFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      let image_url = null;
      if (form.file) {
        image_url = await uploadMediaFile(form.file, 'promos');
      }
      const { error } = await supabase.from('promos').insert({
        title: form.title.trim(),
        body: form.body.trim() || null,
        image_url,
        starts_on: form.starts_on || todayStr,
        ends_on: form.ends_on || todayStr,
      });
      if (error) throw error;
      setForm({ title: '', body: '', starts_on: todayStr, ends_on: plus30Str, file: null });
      notify('Promo terjadwal ditambahkan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menambah promo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (pr) => {
    if (!editForm.title.trim()) return;
    const { error } = await supabase
      .from('promos')
      .update({
        title: editForm.title.trim(),
        body: editForm.body.trim() || null,
        starts_on: editForm.starts_on || pr.starts_on,
        ends_on: editForm.ends_on || pr.ends_on,
      })
      .eq('id', pr.id);
    if (error) notify(error.message, 'error');
    else {
      setEditId('');
      notify('Promo diperbarui.', 'success');
      onSaved();
    }
  };

  const handleDelete = async (pr) => {
    if (!window.confirm(`Hapus promo "${pr.title}"?`)) return;
    if (pr.image_url) await removeMediaByUrl(pr.image_url);
    const { error } = await supabase.from('promos').delete().eq('id', pr.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Promo dihapus.', 'success');
      onSaved();
    }
  };

  return (
    <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
      <div>
        <h2 className="font-title text-[14px] font-semibold text-on-bg">Promo Terjadwal Otomatis ({items.length})</h2>
        <p className="text-[11.5px] text-muted mt-0.5">
          Banner promo tampil di landing page saat tanggal server (Asia/Jakarta) berada di antara tanggal mulai &amp; berakhir. Jika jam komputer berbeda dengan tanggal sebenarnya, sesuaikan tanggal mulai &amp; berakhirnya.
        </p>
      </div>
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <input
          type="text"
          required
          placeholder="Judul promo (mis. DP Ringan Akhir Tahun)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className={`${inputCls} sm:col-span-2`}
        />
        <input
          type="date"
          required
          value={form.starts_on}
          onChange={(e) => setForm({ ...form, starts_on: e.target.value })}
          className={inputCls}
          title="Tanggal mulai"
        />
        <input
          type="date"
          required
          value={form.ends_on}
          onChange={(e) => setForm({ ...form, ends_on: e.target.value })}
          className={inputCls}
          title="Tanggal berakhir"
        />
        <input
          type="text"
          placeholder="Penjelasan promo..."
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          className={`${inputCls} sm:col-span-2`}
        />
        <label className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[8px] border border-outline bg-surface text-[12px] font-medium cursor-pointer hover:border-primary">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add_photo_alternate</span>
          <span className="truncate">{form.file ? 'Gambar siap' : 'Banner (opsional)'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) setCropFile(f);
            }}
            className="sr-only"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="h-9 px-4 rounded-[8px] bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : '+ Tambah promo'}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="text-[12px] text-muted py-2">Belum ada promo terjadwal.</p>
      ) : (
        <div className="divide-y divide-outline">
          {items.map((pr) => {
            const status =
              todayStr < pr.starts_on ? 'Akan datang' : todayStr > pr.ends_on ? 'Berakhir' : 'Aktif';
            const badgeCls =
              status === 'Aktif'
                ? 'bg-whatsapp/15 text-whatsapp'
                : status === 'Akan datang'
                ? 'bg-surface text-on-surface'
                : 'bg-promo-bg text-on-promo';
            return (
              <div key={pr.id} className="py-2.5 flex flex-col gap-2">
                {editId === pr.id ? (
                  <div className="p-2.5 rounded-xl bg-surface/70 border border-outline grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder="Judul promo"
                      className={`${inputCls} sm:col-span-2`}
                    />
                    <input
                      type="date"
                      value={editForm.starts_on}
                      onChange={(e) => setEditForm({ ...editForm, starts_on: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="date"
                      value={editForm.ends_on}
                      onChange={(e) => setEditForm({ ...editForm, ends_on: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={editForm.body}
                      onChange={(e) => setEditForm({ ...editForm, body: e.target.value })}
                      placeholder="Penjelasan promo"
                      className={`${inputCls} sm:col-span-3`}
                    />
                    <div className="flex items-center gap-1.5 justify-end">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(pr)}
                        className="h-9 px-3 rounded-[8px] bg-primary text-on-primary text-[12px] font-semibold"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditId('')}
                        className="h-9 px-2.5 rounded-[8px] border border-outline bg-bg text-on-bg text-[12px] font-semibold"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {pr.image_url && (
                        <img src={pr.image_url} alt={pr.title} className="w-14 h-9 rounded object-cover border border-outline shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-on-bg truncate">{pr.title}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold shrink-0 ${badgeCls}`}>
                            {status}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-muted">
                          {pr.starts_on} s/d {pr.ends_on} {pr.body ? `· ${pr.body}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(pr.id);
                          setEditForm({
                            title: pr.title || '',
                            body: pr.body || '',
                            starts_on: pr.starts_on || todayStr,
                            ends_on: pr.ends_on || todayStr,
                          });
                        }}
                        className="h-7 px-2.5 rounded-[6px] border border-outline bg-surface text-on-surface text-[11.5px] font-semibold hover:border-primary"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(pr)}
                        className="h-7 px-2.5 rounded-[6px] bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {cropFile && (
        <ImageCropModal
          file={cropFile}
          defaultAspect="16:10"
          onCancel={() => setCropFile(null)}
          onConfirm={(croppedFile) => {
            setForm((prev) => ({ ...prev, file: croppedFile }));
            setCropFile(null);
          }}
        />
      )}
    </section>
  );
}
