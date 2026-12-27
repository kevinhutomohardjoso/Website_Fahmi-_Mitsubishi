import { useState, useRef, useEffect } from 'react';

export const BUILTIN_ICONS = [
  { id: 'speed', label: 'Mesin / Performa' },
  { id: 'tune', label: 'Transmisi' },
  { id: 'bolt', label: 'Tenaga / Hybrid' },
  { id: 'height', label: 'Dimensi / Ground Clearance' },
  { id: 'groups', label: 'Kapasitas Penumpang' },
  { id: 'graphic_eq', label: 'Audio / Hiburan' },
  { id: 'all_inclusive', label: 'Penggerak 4x4 / AWD' },
  { id: 'local_gas_station', label: 'Bahan Bakar / Tangki' },
  { id: 'directions_car', label: 'Unit / Test Drive' },
  { id: 'payments', label: 'Cicilan / DP Ringan' },
  { id: 'calculate', label: 'Simulasi Kredit' },
  { id: 'build_circle', label: 'Garansi & Servis' },
  { id: 'swap_horiz', label: 'Tukar Tambah' },
  { id: 'local_shipping', label: 'Pengiriman Unit' },
  { id: 'verified', label: 'Terverifikasi / Resmi' },
  { id: 'shield', label: 'Keamanan / Safety' },
  { id: 'description', label: 'Dokumen / STNK' },
  { id: 'sell', label: 'Promo / Diskon' },
  { id: 'new_releases', label: 'Terbaru / Badge' },
  { id: 'star', label: 'Unggulan / Bintang' },
  { id: 'check_circle', label: 'Checklist / Siap' },
  { id: 'support_agent', label: 'Konsultasi Sales' },
  { id: 'schedule', label: 'Proses Cepat' },
  { id: 'location_on', label: 'Lokasi Dealer' },
  { id: 'workspace_premium', label: 'Kualitas Premium' },
];

export default function IconPicker({ value = 'verified', onChange, compact = false }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const current = BUILTIN_ICONS.find((ic) => ic.id === value) || { id: value || 'verified', label: value || 'Ikon' };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={`Pilih ikon (${current.label})`}
        className={`inline-flex items-center gap-1.5 h-9 rounded-[8px] border border-outline bg-surface text-on-surface hover:border-primary transition-colors ${
          compact ? 'px-2.5' : 'px-3 w-full justify-between'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
            {current.id}
          </span>
          {!compact && <span className="text-[12px] font-medium truncate">{current.label}</span>}
        </span>
        <span className="material-symbols-outlined text-[15px] text-muted shrink-0" aria-hidden="true">
          expand_more
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 z-50 w-72 sm:w-80 bg-bg border border-outline rounded-xl shadow-xl p-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-primary px-1 pb-2 border-b border-outline mb-2">
            Pilih Ikon Bawaan
          </div>
          <div className="grid grid-cols-2 gap-1 max-h-60 overflow-y-auto pr-0.5">
            {BUILTIN_ICONS.map((ic) => {
              const active = ic.id === current.id;
              return (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => {
                    onChange(ic.id);
                    setOpen(false);
                  }}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[11.5px] transition-colors ${
                    active
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'hover:bg-surface text-on-bg'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[17px] shrink-0 ${active ? 'text-on-primary' : 'text-primary'}`}
                    aria-hidden="true"
                  >
                    {ic.id}
                  </span>
                  <span className="truncate">{ic.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
