import { useState, useRef, useEffect } from 'react';

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Pilih...',
  className = '',
  buttonClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const selected = options.find((o) => String(o.value) === String(value));

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={
          buttonClassName ||
          `w-full h-9 px-3 rounded-[8px] border bg-surface text-on-bg font-body text-[12.5px] font-medium flex items-center justify-between gap-2 transition-all ${
            open ? 'border-primary bg-bg ring-1 ring-primary' : 'border-outline hover:border-primary/60'
          }`
        }
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <span
          className={`material-symbols-outlined text-[18px] text-muted transition-transform duration-150 shrink-0 ${
            open ? 'rotate-180 text-primary' : ''
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 bg-bg border border-outline rounded-md shadow-xl p-1 z-50 max-h-60 overflow-y-auto animate-page-enter"
        >
          {options.map((opt) => {
            const isActive = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-2 rounded-[6px] text-left text-[13px] flex items-center justify-between gap-2 transition-colors ${
                  isActive
                    ? 'bg-promo-bg text-primary font-semibold'
                    : 'text-on-bg hover:bg-surface'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isActive && (
                  <span className="material-symbols-outlined text-[16px] text-primary shrink-0" aria-hidden="true">
                    check
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
