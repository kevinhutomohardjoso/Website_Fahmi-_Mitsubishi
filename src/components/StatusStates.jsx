export function LoadingState({
  eyebrow = 'Showroom Digital',
  title = 'Selamat datang',
  message = 'Menyiapkan katalog mobil pilihan untuk Anda...',
  icon = 'directions_car',
}) {
  return (
    <div className="relative min-h-screen bg-bg text-on-bg flex flex-col items-center justify-center p-6 text-center overflow-hidden">
      {/* Subtle Technical Grid + Radial Halo */}
      <div className="pointer-events-none absolute inset-0 text-on-bg/[0.04]" aria-hidden="true">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="splashGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="currentColor" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#splashGrid)" />
        </svg>
      </div>
      <div
        className="pointer-events-none absolute w-[360px] h-[360px] rounded-full bg-primary/10 blur-3xl animate-pulse"
        style={{ animationDuration: '3.2s' }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-6 max-w-md w-full stg">
        {/* Animated Tachometer / Dial Ring */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full animate-dial-spin" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-outline"
            />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="110 230"
              className="text-primary"
            />
            <circle
              cx="60"
              cy="60"
              r="43"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 7"
              className="text-muted/45"
            />
          </svg>
          <div className="hero-card w-16 h-16 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-lg">
            <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
              {icon}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-outline font-caption text-[11px] font-semibold uppercase tracking-widest text-primary">
            {eyebrow}
          </span>
          <h2 className="font-display text-[26px] sm:text-[30px] font-bold text-on-bg tracking-tight leading-tight">
            {title}
          </h2>
          <p className="font-body text-[14px] text-muted max-w-xs leading-relaxed">{message}</p>
        </div>

        <div className="w-52 h-1.5 rounded-full bg-surface border border-outline overflow-hidden">
          <div className="w-1/2 h-full rounded-full bg-primary animate-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ErrorState({ message = 'Gagal memuat data.', onRetry }) {
  return (
    <div className="max-w-md mx-auto my-section bg-promo-bg border border-primary/25 rounded-md p-gutter-lg text-center flex flex-col items-center gap-gutter-md">
      <span className="material-symbols-outlined text-primary text-display-lg-mobile" aria-hidden="true">
        error_outline
      </span>
      <p className="font-body text-body-md text-on-promo">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 px-5 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-dark transition-colors"
        >
          Muat ulang
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = 'directions_car', title = 'Belum ada data', description, action }) {
  return (
    <div className="rounded-md bg-surface border border-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
      <span className="material-symbols-outlined text-muted text-display-lg-mobile" aria-hidden="true">
        {icon}
      </span>
      <h3 className="font-title text-title-lg-mobile text-on-surface">{title}</h3>
      {description && <p className="font-caption text-caption-md text-muted max-w-md">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
