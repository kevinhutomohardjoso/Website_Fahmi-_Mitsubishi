import { useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { buildWaUrl } from '../lib/format';
import CustomSelect from '../components/CustomSelect';

const STATUS_META = {
  baru: { label: 'Baru', cls: 'bg-surface border-outline text-on-surface' },
  follow_up: { label: 'Follow up', cls: 'bg-amber-500/15 border-amber-500/30 text-amber-600' },
  deal: { label: 'Deal', cls: 'bg-whatsapp/15 border-whatsapp/30 text-whatsapp' },
  batal: { label: 'Batal', cls: 'bg-promo-bg border-primary/25 text-on-promo' },
};

const SOURCE_OPTIONS = ['WhatsApp', 'Instagram', 'TikTok', 'Facebook', 'QR', 'Web', 'Lainnya'];

export default function AdminLeadsSalesTab({
  adminData,
  onSaved,
  notify,
}) {
  const { profile, brands = [], cars = [], variants = [], colors = [], leads = [], sales = [] } = adminData;
  const [subTab, setSubTab] = useState('leads'); // 'leads' | 'sales' | 'backup'

  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonth = todayStr.slice(0, 7);

  // --- LEADS STATE ---
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchLead, setSearchLead] = useState('');
  const [leadForm, setLeadForm] = useState({
    name: '',
    phone: '',
    car_id: cars[0]?.id || '',
    source: 'WhatsApp',
    follow_up_on: todayStr,
    notes: '',
  });
  const [savingLead, setSavingLead] = useState(false);

  // --- SALES STATE ---
  const [targetInput, setTargetInput] = useState(String(profile?.monthly_target ?? 5));
  const [savingTarget, setSavingTarget] = useState(false);
  const [saleForm, setSaleForm] = useState({
    lead_id: '',
    brand_name: brands[0]?.name || 'Mitsubishi',
    car_name: cars[0]?.name || '',
    variant_name: '',
    color_name: '',
    dealer_name: profile?.dealer_name || '',
    sold_on: todayStr,
  });
  const [savingSale, setSavingSale] = useState(false);
  const [saleBrandFilter, setSaleBrandFilter] = useState('all');
  const [saleMonthFilter, setSaleMonthFilter] = useState('all');

  const carsById = useMemo(() => new Map(cars.map((c) => [c.id, c])), [cars]);
  const brandsById = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);

  const followUpToday = useMemo(
    () =>
      leads.filter(
        (l) =>
          (l.status === 'baru' || l.status === 'follow_up') &&
          l.follow_up_on &&
          l.follow_up_on <= todayStr
      ),
    [leads, todayStr]
  );

  const filteredLeads = useMemo(() => {
    const q = searchLead.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      const carName = carsById.get(l.car_id)?.name || '';
      return (
        (l.name || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        carName.toLowerCase().includes(q) ||
        (l.source || '').toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, searchLead, carsById]);

  const leadCounts = useMemo(
    () => ({
      baru: leads.filter((l) => l.status === 'baru').length,
      follow_up: leads.filter((l) => l.status === 'follow_up').length,
      deal: leads.filter((l) => l.status === 'deal').length,
      batal: leads.filter((l) => l.status === 'batal').length,
    }),
    [leads]
  );

  // --- SALES COMPUTED ---
  const monthSalesCount = useMemo(
    () => sales.filter((s) => (s.sold_on || '').slice(0, 7) === currentMonth).length,
    [sales, currentMonth]
  );
  const monthlyTarget = Number(profile?.monthly_target) || 0;
  const targetPct = monthlyTarget > 0 ? Math.min(100, Math.round((monthSalesCount / monthlyTarget) * 100)) : 0;

  const saleMonths = useMemo(() => {
    const set = new Set(sales.map((s) => (s.sold_on || '').slice(0, 7)).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [sales]);

  const saleBrands = useMemo(() => {
    const set = new Set(sales.map((s) => s.brand_name).filter(Boolean));
    return Array.from(set);
  }, [sales]);

  const filteredSales = useMemo(
    () =>
      sales.filter((s) => {
        if (saleBrandFilter !== 'all' && s.brand_name !== saleBrandFilter) return false;
        if (saleMonthFilter !== 'all' && (s.sold_on || '').slice(0, 7) !== saleMonthFilter) return false;
        return true;
      }),
    [sales, saleBrandFilter, saleMonthFilter]
  );

  const topStats = useMemo(() => {
    const countTop = (arr, key) => {
      const m = new Map();
      arr.forEach((x) => {
        const val = (x[key] || '').trim();
        if (val) m.set(val, (m.get(val) || 0) + 1);
      });
      let best = null;
      m.forEach((count, name) => {
        if (!best || count > best.count) best = { name, count };
      });
      return best;
    };
    return {
      car: countTop(filteredSales, 'car_name'),
      variant: countTop(filteredSales, 'variant_name'),
      color: countTop(filteredSales, 'color_name'),
    };
  }, [filteredSales]);

  // --- HANDLERS ---
  const handleAddLead = async (e) => {
    e.preventDefault();
    if (!leadForm.name.trim()) return;
    setSavingLead(true);
    try {
      const { error } = await supabase.from('leads').insert({
        name: leadForm.name.trim(),
        phone: leadForm.phone.trim() || null,
        car_id: leadForm.car_id || null,
        source: leadForm.source || 'WhatsApp',
        status: 'baru',
        follow_up_on: leadForm.follow_up_on || null,
        notes: leadForm.notes.trim() || null,
      });
      if (error) throw error;
      setLeadForm((prev) => ({ ...prev, name: '', phone: '', notes: '' }));
      notify('Calon pembeli ditambahkan.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menambah calon pembeli.', 'error');
    } finally {
      setSavingLead(false);
    }
  };

  const handleUpdateLead = async (leadId, patch) => {
    const { error } = await supabase.from('leads').update(patch).eq('id', leadId);
    if (error) notify(error.message, 'error');
    else {
      notify('Data calon pembeli diperbarui.', 'success');
      onSaved();
    }
  };

  const handleDeleteLead = async (lead) => {
    if (!window.confirm(`Hapus calon pembeli "${lead.name}"?`)) return;
    const { error } = await supabase.from('leads').delete().eq('id', lead.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Calon pembeli dihapus.', 'success');
      onSaved();
    }
  };

  const handleConvertLeadToSale = (lead) => {
    const car = carsById.get(lead.car_id);
    const brand = car ? brandsById.get(car.brand_id) : null;
    setSaleForm({
      lead_id: lead.id,
      brand_name: brand?.name || brands[0]?.name || 'Mitsubishi',
      car_name: car?.name || '',
      variant_name: '',
      color_name: '',
      dealer_name: profile?.dealer_name || '',
      sold_on: todayStr,
    });
    setSubTab('sales');
  };

  const handleSaveTarget = async (e) => {
    e.preventDefault();
    setSavingTarget(true);
    try {
      const val = Math.max(0, parseInt(targetInput, 10) || 0);
      const { error } = await supabase.from('profile').update({ monthly_target: val }).eq('id', 1);
      if (error) throw error;
      notify('Target bulanan diperbarui.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal menyimpan target.', 'error');
    } finally {
      setSavingTarget(false);
    }
  };

  const handleAddSale = async (e) => {
    e.preventDefault();
    if (!saleForm.brand_name.trim() || !saleForm.car_name.trim()) return;
    setSavingSale(true);
    try {
      const { error } = await supabase.from('sales').insert({
        lead_id: saleForm.lead_id || null,
        brand_name: saleForm.brand_name.trim(),
        car_name: saleForm.car_name.trim(),
        variant_name: saleForm.variant_name.trim() || null,
        color_name: saleForm.color_name.trim() || null,
        dealer_name: saleForm.dealer_name.trim() || null,
        sold_on: saleForm.sold_on || todayStr,
      });
      if (error) throw error;
      if (saleForm.lead_id) {
        await supabase.from('leads').update({ status: 'deal' }).eq('id', saleForm.lead_id);
      }
      setSaleForm((prev) => ({ ...prev, lead_id: '', variant_name: '', color_name: '' }));
      notify('Penjualan berhasil dicatat.', 'success');
      onSaved();
    } catch (err) {
      notify(err?.message || 'Gagal mencatat penjualan.', 'error');
    } finally {
      setSavingSale(false);
    }
  };

  const handleDeleteSale = async (sale) => {
    if (!window.confirm(`Hapus catatan penjualan "${sale.car_name}" (${sale.sold_on})?`)) return;
    const { error } = await supabase.from('sales').delete().eq('id', sale.id);
    if (error) notify(error.message, 'error');
    else {
      notify('Catatan penjualan dihapus.', 'success');
      onSaved();
    }
  };

  // --- BACKUP / EXPORT ---
  const downloadFile = (filename, content, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleBackupJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      ...adminData,
    };
    downloadFile(`backup-katalog-${todayStr}.json`, JSON.stringify(payload, null, 2), 'application/json');
    notify('Backup JSON berhasil diunduh.', 'success');
  };

  const toCsv = (headers, rows) => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  };

  const handleExportLeadsCsv = () => {
    const headers = ['Nama', 'HP/WA', 'Mobil', 'Asal', 'Status', 'Follow Up', 'Alasan Batal', 'Catatan', 'Dibuat'];
    const rows = leads.map((l) => [
      l.name,
      l.phone || '',
      carsById.get(l.car_id)?.name || '',
      l.source || '',
      l.status,
      l.follow_up_on || '',
      l.cancel_reason || '',
      l.notes || '',
      (l.created_at || '').slice(0, 10),
    ]);
    downloadFile(`calon-pembeli-${todayStr}.csv`, toCsv(headers, rows), 'text/csv;charset=utf-8;');
    notify('Data calon pembeli (.csv) diunduh.', 'success');
  };

  const handleExportSalesCsv = () => {
    const headers = ['Tanggal', 'Merek', 'Mobil', 'Varian', 'Warna', 'Dealer'];
    const rows = sales.map((s) => [
      s.sold_on,
      s.brand_name,
      s.car_name,
      s.variant_name || '',
      s.color_name || '',
      s.dealer_name || '',
    ]);
    downloadFile(`penjualan-${todayStr}.csv`, toCsv(headers, rows), 'text/csv;charset=utf-8;');
    notify('Data penjualan (.csv) diunduh.', 'success');
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header + Sub-tabs */}
      <div className="bg-bg border border-outline rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-[17px] font-bold text-on-bg leading-tight">
            Calon Pembeli, Penjualan &amp; Backup
          </h1>
          <p className="font-caption text-[12px] text-muted mt-0.5">
            Pantau prospek, jadwal follow-up harian, catatan penjualan vs target bulanan, serta unduh cadangan data.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-surface border border-outline shrink-0 self-start sm:self-auto">
          {[
            { id: 'leads', label: `Calon Pembeli (${leads.length})` },
            { id: 'sales', label: `Penjualan (${sales.length})` },
            { id: 'backup', label: 'Backup' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors ${
                subTab === t.id ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface hover:text-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SUB-TAB 1: LEADS & FOLLOW UP */}
      {subTab === 'leads' && (
        <div className="flex flex-col gap-3">
          {/* Status Summary + Follow-up Hari Ini */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="bg-bg border border-outline rounded-xl p-3">
              <span className="text-[11px] text-muted">Baru</span>
              <div className="font-display text-[20px] font-bold text-on-bg tabular-nums">{leadCounts.baru}</div>
            </div>
            <div className="bg-bg border border-outline rounded-xl p-3">
              <span className="text-[11px] text-muted">Follow up</span>
              <div className="font-display text-[20px] font-bold text-amber-600 tabular-nums">{leadCounts.follow_up}</div>
            </div>
            <div className="bg-bg border border-outline rounded-xl p-3">
              <span className="text-[11px] text-muted">Deal</span>
              <div className="font-display text-[20px] font-bold text-whatsapp tabular-nums">{leadCounts.deal}</div>
            </div>
            <div className="bg-bg border border-outline rounded-xl p-3">
              <span className="text-[11px] text-muted">Batal</span>
              <div className="font-display text-[20px] font-bold text-primary tabular-nums">{leadCounts.batal}</div>
            </div>
            <div className="col-span-2 lg:col-span-1 bg-bg border border-primary/35 rounded-xl p-3">
              <span className="text-[11px] font-semibold text-primary">Follow-up Hari Ini</span>
              <div className="font-display text-[20px] font-bold text-primary tabular-nums">{followUpToday.length}</div>
            </div>
          </div>

          {followUpToday.length > 0 && (
            <section className="bg-bg border border-primary/35 rounded-xl p-3.5 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">notifications_active</span>
                <h2 className="font-title text-[13.5px] font-semibold text-on-bg">
                  Perlu Dihubungi Hari Ini ({followUpToday.length})
                </h2>
              </div>
              <div className="divide-y divide-outline">
                {followUpToday.map((l) => {
                  const carName = carsById.get(l.car_id)?.name;
                  return (
                    <div key={l.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-on-bg">{l.name}</div>
                        <div className="text-[11.5px] text-muted">
                          {[carName, l.source, `Jadwal: ${l.follow_up_on}`].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {l.phone && (
                          <a
                            href={buildWaUrl(l.phone, `Halo ${l.name}, saya ${profile?.sales_name || ''} menindaklanjuti info ${carName || 'mobil Mitsubishi'}.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-whatsapp text-on-whatsapp text-[11.5px] font-semibold hover:opacity-90"
                          >
                            Chat WA
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleUpdateLead(l.id, { status: 'follow_up' })}
                          className="h-7 px-2.5 rounded-lg border border-outline bg-surface text-on-surface text-[11.5px] font-semibold hover:border-primary"
                        >
                          Sudah Follow-up
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Form Tambah Calon Pembeli */}
          <form onSubmit={handleAddLead} className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
            <h2 className="font-title text-[14px] font-semibold text-on-bg">Catat Calon Pembeli Baru</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                placeholder="Nama calon pembeli"
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Nomor HP / WA (62...)"
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                className={inputCls}
              />
              <CustomSelect
                value={leadForm.car_id}
                onChange={(val) => setLeadForm({ ...leadForm, car_id: val })}
                options={[{ value: '', label: 'Semua / Belum pilih unit' }, ...cars.map((c) => ({ value: c.id, label: c.name }))]}
              />
              <CustomSelect
                value={leadForm.source}
                onChange={(val) => setLeadForm({ ...leadForm, source: val })}
                options={SOURCE_OPTIONS.map((s) => ({ value: s, label: `Asal: ${s}` }))}
              />
              <input
                type="date"
                value={leadForm.follow_up_on}
                onChange={(e) => setLeadForm({ ...leadForm, follow_up_on: e.target.value })}
                className={inputCls}
                title="Tanggal follow-up"
              />
              <input
                type="text"
                placeholder="Catatan singkat (DP / tenor / kebutuhan)"
                value={leadForm.notes}
                onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingLead}
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark disabled:opacity-60"
              >
                {savingLead ? 'Menyimpan...' : '+ Tambah calon pembeli'}
              </button>
            </div>
          </form>

          {/* Daftar Calon Pembeli */}
          <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'baru', label: 'Baru' },
                  { id: 'follow_up', label: 'Follow up' },
                  { id: 'deal', label: 'Deal' },
                  { id: 'batal', label: 'Batal' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`h-8 px-3 rounded-lg border text-[12px] font-semibold transition-colors ${
                      statusFilter === f.id
                        ? 'bg-primary border-primary text-on-primary'
                        : 'bg-surface border-outline text-on-surface hover:border-primary'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <input
                type="search"
                placeholder="Cari nama, HP, atau mobil..."
                value={searchLead}
                onChange={(e) => setSearchLead(e.target.value)}
                className={`${inputCls} sm:w-60`}
              />
            </div>

            {filteredLeads.length === 0 ? (
              <p className="text-[12.5px] text-muted py-4 text-center">Belum ada data calon pembeli yang cocok.</p>
            ) : (
              <div className="divide-y divide-outline">
                {filteredLeads.map((l) => {
                  const meta = STATUS_META[l.status] || STATUS_META.baru;
                  const carName = carsById.get(l.car_id)?.name;
                  return (
                    <div key={l.id} className="py-3 flex flex-col gap-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-title text-[13.5px] font-semibold text-on-bg">{l.name}</span>
                            <span className={`px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${meta.cls}`}>
                              {meta.label}
                            </span>
                            {l.source && (
                              <span className="text-[11px] text-muted">via {l.source}</span>
                            )}
                          </div>
                          <div className="text-[12px] text-muted mt-0.5">
                            {[l.phone, carName, l.follow_up_on ? `Follow-up: ${l.follow_up_on}` : null].filter(Boolean).join(' · ')}
                          </div>
                          {l.notes && <p className="text-[12px] text-on-bg/85 mt-1">{l.notes}</p>}
                          {l.status === 'batal' && l.cancel_reason && (
                            <p className="text-[11.5px] text-primary mt-0.5">Alasan batal: {l.cancel_reason}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {l.phone && (
                            <a
                              href={buildWaUrl(l.phone, `Halo ${l.name}`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 px-2.5 rounded-lg bg-whatsapp text-on-whatsapp text-[11.5px] font-semibold inline-flex items-center"
                            >
                              WA
                            </a>
                          )}
                          <select
                            value={l.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              if (nextStatus === 'batal') {
                                const reason = window.prompt('Alasan batal (mis. harga, kredit ditolak, pindah unit):', l.cancel_reason || '');
                                if (reason === null) return;
                                handleUpdateLead(l.id, { status: 'batal', cancel_reason: reason.trim() || null });
                              } else {
                                handleUpdateLead(l.id, { status: nextStatus });
                              }
                            }}
                            className="h-8 px-2 rounded-lg border border-outline bg-surface text-on-surface text-[11.5px] font-semibold"
                          >
                            <option value="baru">Baru</option>
                            <option value="follow_up">Follow up</option>
                            <option value="deal">Deal</option>
                            <option value="batal">Batal</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleConvertLeadToSale(l)}
                            className="h-8 px-2.5 rounded-lg border border-outline bg-bg text-on-bg text-[11.5px] font-semibold hover:border-primary"
                          >
                            Catat Penjualan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(l)}
                            className="h-8 px-2.5 rounded-lg bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 2: PENJUALAN & TARGET */}
      {subTab === 'sales' && (
        <div className="flex flex-col gap-3">
          {/* Target Bulanan + Terlaris */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <form onSubmit={handleSaveTarget} className="lg:col-span-5 bg-bg border border-outline rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-[14px] font-semibold text-on-bg">Target Penjualan ({currentMonth})</h2>
                <span className="font-price text-[14px] font-bold text-primary tabular-nums">
                  {monthSalesCount} / {monthlyTarget || '—'} unit
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-surface overflow-hidden">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${targetPct}%` }} />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="0"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className={`${inputCls} w-28`}
                  aria-label="Target bulanan"
                />
                <button
                  type="submit"
                  disabled={savingTarget}
                  className="h-9 px-3.5 rounded-lg bg-text text-on-text text-[12px] font-semibold hover:bg-primary"
                >
                  {savingTarget ? 'Menyimpan...' : 'Simpan Target'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-7 bg-bg border border-outline rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <div>
                <span className="text-[11px] text-muted">Mobil Terlaris</span>
                <div className="font-title text-[14px] font-bold text-on-bg mt-0.5">{topStats.car?.name || 'Belum ada'}</div>
                <span className="text-[11px] text-muted">{topStats.car ? `${topStats.car.count} unit` : '—'}</span>
              </div>
              <div>
                <span className="text-[11px] text-muted">Varian Terlaris</span>
                <div className="font-title text-[14px] font-bold text-on-bg mt-0.5">{topStats.variant?.name || 'Belum ada'}</div>
                <span className="text-[11px] text-muted">{topStats.variant ? `${topStats.variant.count} unit` : '—'}</span>
              </div>
              <div>
                <span className="text-[11px] text-muted">Warna Terlaris</span>
                <div className="font-title text-[14px] font-bold text-on-bg mt-0.5">{topStats.color?.name || 'Belum ada'}</div>
                <span className="text-[11px] text-muted">{topStats.color ? `${topStats.color.count} unit` : '—'}</span>
              </div>
            </div>
          </div>

          {/* Form Catat Penjualan */}
          <form onSubmit={handleAddSale} className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
            <h2 className="font-title text-[14px] font-semibold text-on-bg">Catat Penjualan Baru</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                placeholder="Merek (mis. Mitsubishi)"
                value={saleForm.brand_name}
                onChange={(e) => setSaleForm({ ...saleForm, brand_name: e.target.value })}
                className={inputCls}
              />
              <input
                type="text"
                required
                list="catalog-car-names"
                placeholder="Nama mobil (mis. Xpander Cross)"
                value={saleForm.car_name}
                onChange={(e) => setSaleForm({ ...saleForm, car_name: e.target.value })}
                className={inputCls}
              />
              <datalist id="catalog-car-names">
                {cars.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
              <input
                type="text"
                list="catalog-variant-names"
                placeholder="Varian (opsional)"
                value={saleForm.variant_name}
                onChange={(e) => setSaleForm({ ...saleForm, variant_name: e.target.value })}
                className={inputCls}
              />
              <datalist id="catalog-variant-names">
                {variants.map((v) => (
                  <option key={v.id} value={v.name} />
                ))}
              </datalist>
              <input
                type="text"
                list="catalog-color-names"
                placeholder="Warna (opsional)"
                value={saleForm.color_name}
                onChange={(e) => setSaleForm({ ...saleForm, color_name: e.target.value })}
                className={inputCls}
              />
              <datalist id="catalog-color-names">
                {colors.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
              <input
                type="text"
                placeholder="Nama dealer"
                value={saleForm.dealer_name}
                onChange={(e) => setSaleForm({ ...saleForm, dealer_name: e.target.value })}
                className={inputCls}
              />
              <input
                type="date"
                required
                value={saleForm.sold_on}
                onChange={(e) => setSaleForm({ ...saleForm, sold_on: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSale}
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark disabled:opacity-60"
              >
                {savingSale ? 'Menyimpan...' : '+ Catat penjualan'}
              </button>
            </div>
          </form>

          {/* Riwayat Penjualan */}
          <section className="bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-[14px] font-semibold text-on-bg">Riwayat Penjualan ({filteredSales.length})</h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={saleBrandFilter}
                  onChange={(e) => setSaleBrandFilter(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-surface text-[12px]"
                >
                  <option value="all">Semua merek</option>
                  {saleBrands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <select
                  value={saleMonthFilter}
                  onChange={(e) => setSaleMonthFilter(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-surface text-[12px]"
                >
                  <option value="all">Semua bulan</option>
                  {saleMonths.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredSales.length === 0 ? (
              <p className="text-[12.5px] text-muted py-4 text-center">Belum ada catatan penjualan.</p>
            ) : (
              <div className="divide-y divide-outline">
                {filteredSales.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-on-bg">
                        {s.brand_name} {s.car_name} {s.variant_name ? `· ${s.variant_name}` : ''}
                      </div>
                      <div className="text-[11.5px] text-muted">
                        {[s.color_name, s.dealer_name, s.sold_on].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSale(s)}
                      className="h-7 px-2.5 rounded-lg bg-promo-bg text-on-promo text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 3: BACKUP */}
      {subTab === 'backup' && (
        <section className="bg-bg border border-outline rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-title text-[15px] font-semibold text-on-bg">Backup &amp; Ekspor Data</h2>
            <p className="text-[12.5px] text-muted mt-0.5">
              Unduh seluruh data website Anda sebagai arsip berkala sebelum pergantian harga, promo, atau dealer.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleBackupJson}
              className="p-4 rounded-xl border border-outline bg-surface hover:border-primary text-left flex flex-col gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">download</span>
              <span className="font-title text-[13.5px] font-semibold text-on-bg">Backup Lengkap (.json)</span>
              <span className="text-[11.5px] text-muted">Seluruh profil, mobil, harga, konten, leads, &amp; penjualan.</span>
            </button>
            <button
              type="button"
              onClick={handleExportLeadsCsv}
              className="p-4 rounded-xl border border-outline bg-surface hover:border-primary text-left flex flex-col gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">table_view</span>
              <span className="font-title text-[13.5px] font-semibold text-on-bg">Ekspor Calon Pembeli (.csv)</span>
              <span className="text-[11.5px] text-muted">{leads.length} data siap dibuka di Excel / Google Sheets.</span>
            </button>
            <button
              type="button"
              onClick={handleExportSalesCsv}
              className="p-4 rounded-xl border border-outline bg-surface hover:border-primary text-left flex flex-col gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">receipt_long</span>
              <span className="font-title text-[13.5px] font-semibold text-on-bg">Ekspor Penjualan (.csv)</span>
              <span className="text-[11.5px] text-muted">{sales.length} riwayat transaksi penjualan.</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

const inputCls =
  'w-full h-9 px-3 rounded-[8px] border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary transition-colors';
