import { useState, useEffect } from 'react';
import { applyThemeMode, getSavedTheme } from '../lib/theme';

export function WhatsAppIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current shrink-0`} aria-hidden="true">
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969s-4.453-10-9.969-10zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3-1.297-4.969-4.328-5.125-4.531-.156-.203-1.219-1.625-1.219-3.094 0-1.469.766-2.188 1.031-2.484.266-.297.578-.375.766-.375.188 0 .391 0 .563.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.328.031.531-.094.203-.141.328-.297.516-.156.188-.313.406-.453.547-.156.156-.313.328-.141.625.172.297.766 1.266 1.656 2.063 1.141 1.016 2.109 1.328 2.406 1.484.297.156.469.125.641-.078.172-.203.734-.859.938-1.156.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.141.5.219.578.344.078.125.078.734-.172 1.438z" />
    </svg>
  );
}

export function ThemeToggle({ className = '' }) {
  const [mode, setMode] = useState(() => getSavedTheme());

  useEffect(() => {
    applyThemeMode(mode);
  }, [mode]);

  const toggle = (e) => {
    const next = mode === 'amoled' ? 'light' : 'amoled';
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const btn = e?.currentTarget;
    if (document.startViewTransition && !rm && btn) {
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const tr = document.startViewTransition(() => {
        applyThemeMode(next);
        setMode(next);
      });
      tr.ready
        .then(() => {
          const R = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
            { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
          );
        })
        .catch(() => {});
    } else {
      setMode(next);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Ganti mode tampilan"
      aria-pressed={mode === 'amoled'}
      title="Ganti mode tampilan"
      className={
        className ||
        'inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface text-on-surface border border-outline hover:border-primary transition-colors'
      }
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {mode === 'amoled' ? 'light_mode' : 'dark_mode'}
      </span>
    </button>
  );
}
