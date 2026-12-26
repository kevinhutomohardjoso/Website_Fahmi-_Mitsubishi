const THEME_KEY = 'siteThemeMode';

export function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === 'amoled' ? 'amoled' : 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeMode(mode) {
  const active = mode === 'amoled' ? 'amoled' : 'light';
  document.documentElement.setAttribute('data-theme', active);
  try {
    localStorage.setItem(THEME_KEY, active);
  } catch {
    // ignore storage errors
  }
  return active;
}

/**
 * Terapkan warna merek & metadata SEO dari tabel profile ke DOM.
 */
export function applyProfileBranding(profile) {
  if (!profile) return;
  const root = document.documentElement;
  if (profile.color_primary) {
    root.style.setProperty('--color-primary', profile.color_primary);
  }
  if (profile.color_primary_dark) {
    root.style.setProperty('--color-primary-dark', profile.color_primary_dark);
  }
  if (profile.seo_title) {
    document.title = profile.seo_title;
  } else if (profile.sales_name) {
    document.title = `${profile.sales_name} · Katalog Mobil Resmi`;
  }
  if (profile.favicon_url) {
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = profile.favicon_url;
  }
}
