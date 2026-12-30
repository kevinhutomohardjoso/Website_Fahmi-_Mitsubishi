import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../lib/useSiteData';
import { formatRupiah, buildWaUrl, fillWaTemplate } from '../lib/format';
import { trackEvent } from '../lib/events';
import { WhatsAppIcon, ThemeToggle } from '../components/Icons';
import { LoadingState, ErrorState, EmptyState } from '../components/StatusStates';
import CustomSelect from '../components/CustomSelect';
import PromoCarousel from '../components/PromoCarousel';
import { useTilt3D } from '../lib/motion';

const FILTER_STORAGE_KEY = 'katalog_car_filters';

function readSavedFilters() {
  try {
    const raw = sessionStorage.getItem(FILTER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function LandingPage() {
  const { loading, error, data, reload } = useSiteData();
  const saved = useMemo(() => readSavedFilters(), []);
  const heroTilt = useTilt3D({ maxDeg: 3.5, perspective: 1100 });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState(saved?.search || '');
  const [category, setCategory] = useState(saved?.category || 'all');
  const [showAllCars, setShowAllCars] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 2200);
    return () => clearTimeout(t);
  }, []);
  const [likedIds, setLikedIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('likedCars') || '[]'));
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify({ search, category }));
    } catch {
      // ignore
    }
  }, [search, category]);

  useEffect(() => {
    trackEvent('page_view');
  }, []);

  // Scroll progress bar, Efek 3 layered lerp parallax, Efek 11 mobile stacking cards, & Efek 1 staggered reveal
  useEffect(() => {
    if (loading || error || !introDone) return;
    const prefersMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    const heroEl = document.getElementById('beranda');
    const parallaxLayers = heroEl
      ? Array.from(heroEl.querySelectorAll('[data-parallax-speed]'))
      : [];
    const stackContainers = Array.from(document.querySelectorAll('[data-stack-group]'));

    let rafId = null;
    let lerpedY = window.scrollY;
    let active = true;

    const updateMobileStack = () => {
      if (!prefersMotion) return;
      const vw = window.innerWidth;
      stackContainers.forEach((container) => {
        const bp = container.dataset.stackGroup === 'benefits' ? 768 : 640;
        const cards = Array.from(container.querySelectorAll(':scope > .stack-card'));
        if (vw >= bp) {
          cards.forEach((card) => {
            card.style.transform = '';
            card.style.opacity = '';
          });
          return;
        }
        cards.forEach((card, i) => {
          const rect = card.getBoundingClientRect();
          const stickyTop = 70 + i * 10;
          let depth = 0;
          for (let j = i + 1; j < cards.length; j++) {
            const nextRect = cards[j].getBoundingClientRect();
            const nextStickyTop = 70 + j * 10;
            const travel = Math.max(1, rect.height);
            const cover = (stickyTop + travel - nextRect.top) / travel;
            if (cover > 0) {
              depth += Math.min(1, cover);
            } else if (nextRect.top <= nextStickyTop + 2) {
              depth += 1;
            }
          }
          depth = Math.min(depth, 2.5);
          if (depth > 0.01) {
            const scale = (1 - depth * 0.035).toFixed(4);
            const shiftY = (-depth * 4).toFixed(2);
            const opacity = Math.max(0.78, 1 - depth * 0.08).toFixed(3);
            card.style.transform = `translate3d(0, ${shiftY}px, 0) scale(${scale})`;
            card.style.opacity = opacity;
          } else {
            card.style.transform = '';
            card.style.opacity = '';
          }
        });
      });
    };

    const tick = () => {
      if (!active) return;
      const targetY = window.scrollY;
      const diff = targetY - lerpedY;
      if (Math.abs(diff) > 0.2) {
        lerpedY += diff * 0.12;
      } else {
        lerpedY = targetY;
      }

      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, lerpedY / maxScroll));
      doc.style.setProperty('--scroll-progress', progress.toFixed(4));

      // Efek 3: Layered scroll parallax (lerp smooth, desktop only)
      if (prefersMotion && window.innerWidth >= 1024 && heroEl) {
        const heroH = Math.max(1, heroEl.offsetHeight);
        const heroP = Math.min(1, Math.max(0, lerpedY / heroH));
        heroEl.style.setProperty('--hero-p', heroP.toFixed(4));
        const clampedY = Math.min(heroH, lerpedY);
        parallaxLayers.forEach((layer) => {
          const speed = Number(layer.dataset.parallaxSpeed) || 1;
          const offset = (clampedY * (1 - speed) * 0.55).toFixed(2);
          layer.style.transform = `translate3d(0, ${offset}px, 0)`;
        });
      }

      // Efek 11: Mobile-only pinned stacking cards
      updateMobileStack();

      if (Math.abs(targetY - lerpedY) > 0.2) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId == null) rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', scheduleTick, { passive: true });
    window.addEventListener('resize', scheduleTick, { passive: true });
    scheduleTick();

    // Efek 1: Staggered scroll reveal (skip stack-card on mobile so it never conflicts with sticky stack)
    let rvObserver = null;
    const isDesktopNow = window.innerWidth >= 640;
    const revealSelector = isDesktopNow
      ? '#promo, #daftar-mobil .car-card, #keunggulan article, #galeri article, #tanya-jawab details, #kontak > div'
      : '#promo, #tanya-jawab details, #kontak > div';
    const revealTargets = Array.from(document.querySelectorAll(revealSelector));

    if (prefersMotion && 'IntersectionObserver' in window) {
      rvObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            en.target.classList.toggle('is-in', en.isIntersecting);
          });
        },
        { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }
      );
      revealTargets.forEach((el, idx) => {
        el.classList.add('rv');
        el.style.transitionDelay = `${(idx % 4) * 120}ms`;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('is-in');
        rvObserver.observe(el);
      });
      document.documentElement.classList.add('rv-armed');
    }

    return () => {
      active = false;
      if (rafId != null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleTick);
      window.removeEventListener('resize', scheduleTick);
      parallaxLayers.forEach((layer) => {
        layer.style.transform = '';
      });
      stackContainers.forEach((container) => {
        container.querySelectorAll(':scope > .stack-card').forEach((card) => {
          card.style.transform = '';
          card.style.opacity = '';
        });
      });
      rvObserver?.disconnect();
    };
  }, [loading, error, introDone, data.cars.length, showAllCars]);

  const { profile, sections, cars, gallery, testimonials, benefits, faqs, creditDocs, promos = [] } = data;

  const sectionMap = useMemo(() => {
    const m = new Map();
    sections.forEach((s) => m.set(s.key, s));
    return m;
  }, [sections]);

  const isVisible = (key) => {
    const s = sectionMap.get(key);
    return s ? s.visible !== false : true;
  };

  const categories = useMemo(() => {
    const set = new Set();
    cars.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [cars]);

  const matchesTokens = (text, tokens) => {
    const lower = String(text || '').toLowerCase();
    return tokens.every((tok) => {
      if (tok.length <= 2) {
        const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
      }
      return lower.includes(tok);
    });
  };

  const filteredCars = useMemo(() => {
    const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return cars.filter((c) => {
      const matchCat = category === 'all' || c.category === category;
      if (!matchCat) return false;
      if (tokens.length === 0) return true;
      const carBase = [c.name, c.brand?.name, c.category].filter(Boolean).join(' ');
      if ((c.variants || []).length > 0) {
        return (c.variants || []).some((v) =>
          matchesTokens([carBase, v.name, v.price_region].filter(Boolean).join(' '), tokens)
        );
      }
      return matchesTokens([carBase, c.description].filter(Boolean).join(' '), tokens);
    });
  }, [cars, search, category]);

  const filteredVariantRows = useMemo(() => {
    const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const rows = [];
    filteredCars.forEach((car) => {
      const carBase = [car.name, car.brand?.name, car.category].filter(Boolean).join(' ');
      const vars = car.variants || [];
      if (vars.length > 0) {
        vars.forEach((v) => {
          const combined = [carBase, v.name, v.price_region].filter(Boolean).join(' ');
          if (tokens.length === 0 || matchesTokens(combined, tokens)) {
            rows.push({ key: `${car.id}-${v.id}`, car, variant: v });
          }
        });
      } else if (tokens.length === 0 || matchesTokens([carBase, car.description].filter(Boolean).join(' '), tokens)) {
        rows.push({ key: car.id, car, variant: null });
      }
    });
    return rows;
  }, [filteredCars, search]);

  const uiCfg = profile?.socials || {};
  const catalogLimit = uiCfg.catalog_limit || '4';
  const limitNum = catalogLimit === 'all' ? Infinity : Number(catalogLimit) || 4;
  const isFiltered = search.trim() !== '' || category !== 'all';
  const displayedCars = isFiltered || showAllCars ? filteredCars : filteredCars.slice(0, limitNum);

  const toggleLike = (carId) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(carId)) next.delete(carId);
      else next.add(carId);
      try {
        localStorage.setItem('likedCars', JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  if (loading || !introDone) {
    return (
      <LoadingState
        eyebrow="Showroom Resmi Mitsubishi"
        title="Selamat datang"
        message="Menyiapkan katalog unit unggulan, promo terbaru, dan info dealer untuk Anda..."
        icon="directions_car"
      />
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const salesName = profile?.sales_name || 'Sales Resmi';
  const salesInitial = salesName.trim().charAt(0).toUpperCase();
  const generalWaMsg = fillWaTemplate(profile?.wa_messages?.general, { sales: salesName });
  const generalWaUrl = buildWaUrl(profile?.whatsapp, generalWaMsg);

  const heroSec = sectionMap.get('hero');
  const carsSec = sectionMap.get('cars');
  const benefitsSec = sectionMap.get('benefits');
  const gallerySec = sectionMap.get('gallery');
  const faqSec = sectionMap.get('faq');
  const creditSec = sectionMap.get('credit');
  const contactSec = sectionMap.get('contact');
  const locationSec = sectionMap.get('location');
  const footerSec = sectionMap.get('footer');

  const featuredCar =
    cars.find((c) => c.id === uiCfg.hero_car_id) ||
    cars.find((c) => c.featured) ||
    cars[0] ||
    null;

  // Ordered sections for main content
  const baseOrderedKeys = sections
    .filter((s) => s.visible !== false)
    .map((s) => s.key);
  const orderedKeys = [...baseOrderedKeys];
  if (promos.length > 0 && !orderedKeys.includes('promo')) {
    const heroIdx = orderedKeys.indexOf('hero');
    orderedKeys.splice(heroIdx >= 0 ? heroIdx + 1 : 0, 0, 'promo');
  }

  const renderSection = (key) => {
    switch (key) {
      case 'hero':
        return (
          <div key="hero">
            <section id="beranda" className="relative bg-text text-on-text overflow-hidden">
              <div
                id="heroAccent"
                className="hidden lg:block absolute top-0 right-0 w-2/5 h-full bg-primary -skew-x-12 translate-x-20 pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 pb-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
                <div className="lg:col-span-6 flex flex-col gap-gutter-md" data-parallax-speed="0.8">
                  <div className="hero-anim-1 inline-flex items-center gap-3.5 bg-white/10 border border-white/20 rounded-2xl p-3 sm:p-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.45)] w-fit hover:-translate-y-0.5 hover:border-white/30 transition-transform duration-200">
                    {profile?.photo_url && (
                      <img
                        src={profile.photo_url}
                        alt={salesName}
                        className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl object-cover object-top border border-white/15 shadow-md shrink-0"
                      />
                    )}
                    <div className="flex flex-col justify-center gap-1 min-w-0 pr-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-title text-[18px] sm:text-[20px] font-bold tracking-tight text-white leading-tight">
                          {salesName}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/15 font-caption text-[11px] font-medium text-white/90">
                          <span className="material-symbols-outlined text-[13px] text-emerald-400" aria-hidden="true">verified</span>
                          <span>{profile?.bio || 'Sales Resmi Dealer'}</span>
                        </span>
                      </div>
                      {profile?.dealer_name && (
                        <span className="font-caption text-[12px] font-medium text-white/75 leading-snug">
                          {profile.dealer_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <h1 className="hero-anim-2 font-display text-display-lg-mobile md:text-display-lg text-on-text text-balance">
                    {heroSec?.title || 'Mobil baru Anda mulai dari satu chat'}
                  </h1>

                  <p className="hero-anim-3 font-body text-body-md text-on-text/85 max-w-prose text-pretty">
                    {heroSec?.subtitle || heroSec?.body || ''}
                  </p>

                  <div className="hero-anim-4 flex flex-wrap items-center gap-2.5 pt-2">
                    <a
                      href={heroSec?.button_link || '#daftar-mobil'}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg shadow-sm transition-all duration-state-change hover:bg-primary-dark hover:-translate-y-0.5"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">directions_car</span>
                      <span>{heroSec?.button_label || 'Lihat mobil'}</span>
                    </a>
                    {profile?.whatsapp && (
                      <a
                        href={generalWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('wa_click')}
                        className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-full bg-whatsapp text-on-whatsapp font-label text-label-lg shadow-sm transition-all duration-state-change hover:opacity-95 hover:-translate-y-0.5"
                      >
                        <WhatsAppIcon />
                        <span>Chat WhatsApp</span>
                      </a>
                    )}
                    {profile?.socials?.instagram && (
                      <a
                        href={formatSocialUrl(profile.socials.instagram, 'instagram')}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        title="Instagram"
                        className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 transition-all hover:-translate-y-0.5"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                          <circle cx="12" cy="12" r="4.2" />
                          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                        </svg>
                      </a>
                    )}
                    {profile?.socials?.tiktok && (
                      <a
                        href={formatSocialUrl(profile.socials.tiktok, 'tiktok')}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="TikTok"
                        title="TikTok"
                        className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 transition-all hover:-translate-y-0.5"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.83 4.83 0 0 1-1-.1z" />
                        </svg>
                      </a>
                    )}
                    {profile?.socials?.facebook && (
                      <a
                        href={formatSocialUrl(profile.socials.facebook, 'facebook')}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Facebook"
                        title="Facebook"
                        className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 transition-all hover:-translate-y-0.5"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.2-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.4V21h3.1z" />
                        </svg>
                      </a>
                    )}
                  </div>

                  <div className="hero-anim-4 flex flex-wrap items-center gap-gutter-sm pt-2">
                    {[
                      { icon: uiCfg.hero_chip1_icon || 'directions_car', text: uiCfg.hero_chip1 || 'Test drive ke rumah' },
                      { icon: uiCfg.hero_chip2_icon || 'verified', text: uiCfg.hero_chip2 || 'Dibantu proses kredit' },
                      { icon: uiCfg.hero_chip3_icon || 'swap_horiz', text: uiCfg.hero_chip3 || 'Tukar tambah mobil lama' },
                    ]
                      .filter((c) => c.text)
                      .map((chip, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg/10 text-on-text font-caption text-caption-sm"
                        >
                          <span className="material-symbols-outlined text-caption-md" aria-hidden="true">
                            {chip.icon}
                          </span>
                          <span>{chip.text}</span>
                        </span>
                      ))}
                  </div>
                </div>

                {(featuredCar || heroSec?.image_url) && (
                  <div className="lg:col-span-6 hero-anim-media" data-parallax-speed="1.2">
                    <div
                      onPointerMove={heroTilt.onPointerMove}
                      onPointerLeave={heroTilt.onPointerLeave}
                      className="hero-card tilt-3d relative rounded-lg overflow-hidden bg-text/40 border border-on-text/15"
                    >
                      <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg/95 text-primary border border-outline font-label text-caption-sm font-semibold shadow-md backdrop-blur-sm">
                        <span className="material-symbols-outlined text-caption-md" aria-hidden="true">
                          {uiCfg.hero_badge_icon || 'new_releases'}
                        </span>
                        <span>{uiCfg.hero_badge || 'Unit Unggulan'}</span>
                      </span>
                      <div className="overflow-hidden">
                        <img
                          id="heroUnitImg"
                          src={featuredCar?.coverUrl || heroSec?.image_url}
                          alt={featuredCar?.name || 'Unit Unggulan'}
                          className="w-full aspect-[16/10] object-cover bg-surface/10"
                        />
                      </div>
                      {featuredCar && (
                        <Link
                          to={`/mobil/${featuredCar.id}`}
                          className="px-4 py-2.5 bg-text/85 backdrop-blur-sm border-t border-on-text/10 flex items-center justify-between gap-2 hover:bg-text"
                        >
                          <span className="font-title text-caption-md text-on-text">{featuredCar.name}</span>
                          <span className="font-caption text-caption-sm text-on-text/75 tabular-nums">
                            {featuredCar.minPrice != null ? `Mulai ${formatRupiah(featuredCar.minPrice)}` : featuredCar.status}
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Floating Search & Compact Category Bar */}
            {isVisible('cars') && (
              <section className="relative z-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 -mt-7">
                <div className="bg-bg border border-outline rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.08)] p-2.5 sm:p-3">
                  <form
                    onSubmit={(e) => e.preventDefault()}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                  >
                    <div className="relative flex-1 min-w-0">
                      <span
                        className="material-symbols-outlined text-[18px] text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama mobil atau merek (mis. Xpander, Pajero)..."
                        className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-outline bg-surface/65 text-on-bg font-body text-[13px] font-medium transition-all focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="w-full sm:w-44">
                        <CustomSelect
                          value={category}
                          onChange={setCategory}
                          options={[
                            { value: 'all', label: 'Semua kategori' },
                            ...categories.map((cat) => ({ value: cat, label: cat })),
                          ]}
                          buttonClassName="w-full h-10 px-3 rounded-xl border border-outline bg-surface/65 text-on-bg font-body text-[12.5px] font-medium flex items-center justify-between gap-2 hover:border-primary/60 transition-all"
                        />
                      </div>
                      {isFiltered && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setCategory('all');
                          }}
                          title="Reset pencarian & kategori"
                          className="h-10 w-10 shrink-0 rounded-xl bg-surface border border-outline text-on-surface hover:border-primary hover:text-primary transition-all inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">restart_alt</span>
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </section>
            )}
          </div>
        );

      case 'cars':
        return (
          <section key="cars" id="daftar-mobil" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-section w-full">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm mb-gutter-lg">
              <div>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-bg">
                  {carsSec?.title || 'Daftar mobil terbaru'}
                </h2>
                {carsSec?.subtitle && <p className="font-body text-body-md text-muted">{carsSec.subtitle}</p>}
              </div>
              <span className="font-caption text-caption-md text-muted tabular-nums">
                {isFiltered
                  ? `Menampilkan ${filteredVariantRows.length} tipe/unit cocok`
                  : `Menampilkan ${displayedCars.length} dari ${filteredCars.length} unit`}
              </span>
            </div>

            {(isFiltered ? filteredVariantRows.length === 0 : filteredCars.length === 0) ? (
              <EmptyState
                title="Unit tidak ditemukan"
                description="Belum ada mobil atau varian yang cocok dengan pencarian Anda."
                action={
                  isFiltered ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setCategory('all');
                      }}
                      className="min-h-11 px-5 py-2 rounded bg-primary text-on-primary font-label text-label-lg"
                    >
                      Tampilkan semua mobil
                    </button>
                  ) : null
                }
              />
            ) : isFiltered ? (
              <div className="bg-bg border border-outline rounded-xl divide-y divide-outline overflow-hidden">
                {filteredVariantRows.map(({ key, car, variant }) => {
                  const [rawVarName, ...restNote] = String(variant?.name || '').split('|');
                  const varTitle = (rawVarName || '').trim() || car.name;
                  const varDetail = restNote.join('|').trim();
                  const priceVal = variant ? variant.price : car.minPrice;
                  return (
                    <article
                      key={key}
                      className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-surface/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {car.coverUrl ? (
                          <img
                            src={car.coverUrl}
                            alt={car.name}
                            className="w-16 h-11 rounded-lg object-cover border border-outline bg-surface shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-11 rounded-lg bg-surface border border-outline flex items-center justify-center text-muted shrink-0">
                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">directions_car</span>
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-title text-[14px] font-bold text-primary truncate">{varTitle}</h3>
                            {varDetail && (
                              <span className="text-[11.5px] font-medium text-on-surface">{varDetail}</span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-surface border border-outline text-[10.5px] font-semibold capitalize text-muted">
                              {car.status}
                            </span>
                          </div>
                          <p className="font-caption text-[11.5px] text-muted mt-0.5 truncate">
                            {[car.brand?.name, car.name, car.category, variant?.price_region].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="font-price text-[15px] font-bold text-on-bg tabular-nums">
                          {priceVal != null ? formatRupiah(priceVal) : 'Hubungi sales'}
                        </span>
                        <Link
                          to={`/mobil/${car.id}`}
                          className="inline-flex items-center justify-center gap-1 h-8 px-3 rounded-[6px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark transition-colors"
                        >
                          <span>Lihat detail</span>
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">arrow_forward</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <>
                <div
                  data-stack-group="cars"
                  className="mobile-stack-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch pb-4 sm:pb-0"
                >
                  {displayedCars.map((car, idx) => {
                    const isLiked = likedIds.has(car.id);
                    return (
                      <article
                        key={car.id}
                        style={{ '--stack-idx': idx }}
                        className="stack-card car-card group h-full rounded-xl bg-bg border border-outline overflow-hidden flex flex-col shadow-sm hover:shadow-xl hover:border-primary/40 hover:-translate-y-1 transition-all duration-300"
                      >
                        <div className="relative bg-surface aspect-[16/10] overflow-hidden">
                          {car.coverUrl ? (
                            <img
                              src={car.coverUrl}
                              alt={car.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted">
                              <span className="material-symbols-outlined text-display-lg" aria-hidden="true">directions_car</span>
                            </div>
                          )}
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 via-black/15 to-transparent" aria-hidden="true" />
                          <StatusBadge status={car.status} />
                          {car.variants?.length > 0 && (
                            <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-white font-caption text-[11px] font-medium">
                              {car.variants.length} Varian
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleLike(car.id)}
                            aria-pressed={isLiked}
                            aria-label={`Sukai ${car.name}`}
                            className={`absolute top-2.5 right-2.5 inline-flex items-center justify-center w-9 h-9 rounded-full border shadow-sm transition-all ${
                              isLiked
                                ? 'bg-primary border-primary text-on-primary scale-105'
                                : 'bg-bg/95 border-outline text-primary hover:border-primary hover:scale-105'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              favorite
                            </span>
                          </button>
                        </div>

                        <div className="p-4 flex flex-col gap-3 flex-1">
                          <div>
                            <h3 className="font-title text-[16px] font-bold text-on-bg line-clamp-1 group-hover:text-primary transition-colors">
                              {car.name}
                            </h3>
                            <p className="font-caption text-[12px] text-muted mt-0.5">
                              {[car.brand?.name, car.category].filter(Boolean).join(' · ')}
                            </p>
                          </div>

                          <div className="mt-auto pt-2.5 border-t border-outline/70 flex flex-col gap-2.5">
                            <div>
                              <span className="block font-caption text-[11px] text-muted">Mulai dari</span>
                              <div className="font-price text-[17px] font-bold text-primary tabular-nums leading-tight">
                                {car.minPrice != null ? formatRupiah(car.minPrice) : 'Hubungi sales'}
                              </div>
                            </div>
                            <Link
                              to={`/mobil/${car.id}`}
                              className="w-full min-h-10 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-dark transition-colors inline-flex items-center justify-center gap-1.5"
                            >
                              <span>Lihat detail</span>
                              <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform" aria-hidden="true">
                                arrow_forward
                              </span>
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {!isFiltered && filteredCars.length > limitNum && (
                  <div className="mt-gutter-lg text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllCars((s) => !s)}
                      className="btn-ghost-arrow inline-flex items-center gap-1.5 min-h-11 px-6 py-2.5 rounded-full bg-surface border border-outline text-on-surface font-label text-label-lg"
                    >
                      <span>
                        {showAllCars
                          ? `Tampilkan ${limitNum} unit`
                          : `Lihat unit lainnya (${filteredCars.length - limitNum})`}
                      </span>
                      <i className="arrow-nudge text-[15px]" aria-hidden="true">↗</i>
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Efek 7: Infinite marquee / ticker (mobile & desktop) */}
            {cars.length > 0 && (
              <div
                id="marqueeSection"
                className="marquee-wrap mt-12 -mx-4 sm:-mx-6 lg:-mx-8 py-5 border-y border-outline/70 overflow-hidden select-none"
                aria-hidden="true"
              >
                <div className="marquee-track-left font-display text-[28px] sm:text-[38px] font-bold uppercase tracking-tight text-on-bg">
                  {[0, 1].map((dup) => (
                    <span key={dup} className="inline-flex items-center gap-8 pr-8 shrink-0">
                      {[0, 1].map((rep) => (
                        <span key={rep} className="inline-flex items-center gap-8">
                          {cars.map((c) => (
                            <span key={`${dup}-${rep}-${c.id}`}>{c.name}</span>
                          ))}
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
                <div className="marquee-track-right font-display text-[28px] sm:text-[38px] font-bold uppercase tracking-tight marquee-outline mt-1">
                  {[0, 1].map((dup) => (
                    <span key={dup} className="inline-flex items-center gap-8 pr-8 shrink-0">
                      {[0, 1].map((rep) => (
                        <span key={rep} className="inline-flex items-center gap-8">
                          <span>Test Drive</span>
                          <span>·</span>
                          <span>Kredit Mudah</span>
                          <span>·</span>
                          <span>Unit Ready</span>
                          <span>·</span>
                          <span>Garansi Resmi</span>
                          <span>·</span>
                          <span>Promo Terbaik</span>
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        );

      case 'benefits':
        if (benefits.length === 0) return null;
        return (
          <section key="benefits" id="keunggulan" className="bg-surface py-section w-full">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-gutter-lg">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                  {benefitsSec?.title || 'Kenapa konsultasi langsung dengan saya'}
                </h2>
                {benefitsSec?.subtitle && <p className="font-body text-body-md text-muted">{benefitsSec.subtitle}</p>}
              </div>
              <div
                data-stack-group="benefits"
                className="mobile-stack-md grid grid-cols-1 md:grid-cols-3 gap-gutter-md pb-4 md:pb-0"
              >
                {benefits.map((b, idx) => (
                  <article
                    key={b.id}
                    style={{ '--stack-idx': idx }}
                    className="stack-card bg-bg border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
                  >
                    <span className="w-11 h-11 rounded-md bg-promo-bg text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined" aria-hidden="true">{b.icon || 'verified'}</span>
                    </span>
                    <h3 className="font-title text-title-lg-mobile text-on-bg">{b.title}</h3>
                    {b.body && <p className="font-body text-caption-md text-muted">{b.body}</p>}
                  </article>
                ))}
              </div>
            </div>
          </section>
        );

      case 'gallery':
        if (gallery.length === 0 && testimonials.length === 0) return null;
        return (
          <section key="gallery" id="galeri" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-section w-full">
            <div className="mb-gutter-lg">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-bg">
                {gallerySec?.title || 'Galeri serah terima & testimoni'}
              </h2>
              {gallerySec?.subtitle && <p className="font-body text-body-md text-muted">{gallerySec.subtitle}</p>}
            </div>
            <div
              data-stack-group="gallery"
              className="mobile-stack-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md pb-4 sm:pb-0"
            >
              {gallery.map((g, idx) => {
                const test = testimonials[idx];
                return (
                  <article
                    key={g.id}
                    style={{ '--stack-idx': idx }}
                    className="stack-card scroll-card rounded-md bg-bg border border-outline overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-surface overflow-hidden">
                      <img src={g.url} alt={g.car_name || 'Serah terima'} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-gutter-md flex flex-col gap-1 flex-1">
                      <h3 className="font-title text-label-lg text-on-bg">{g.car_name || g.brand_name || 'Serah terima unit'}</h3>
                      <p className="font-caption text-caption-sm text-muted">
                        {[g.city, g.taken_on].filter(Boolean).join(' · ')}
                      </p>
                      {(test?.body || g.caption) && (
                        <p className="font-body text-caption-md text-on-bg pt-2">
                          &ldquo;{test?.body || g.caption}&rdquo;
                        </p>
                      )}
                      {test?.buyer_name && (
                        <span className="font-label text-caption-sm text-muted mt-auto pt-1">— {test.buyer_name}</span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );

      case 'faq': {
        const showCreditCard = isVisible('credit') && creditDocs.length > 0;
        if (faqs.length === 0 && !showCreditCard) return null;
        return (
          <section key="faq" id="tanya-jawab" className="bg-surface py-section w-full">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-gutter-lg">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-sm border-b border-outline pb-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                    {faqSec?.title || 'Pertanyaan yang sering ditanyakan'}
                  </h2>
                  {faqSec?.subtitle && <p className="font-body text-body-md text-muted mt-1">{faqSec.subtitle}</p>}
                </div>
                <span className="font-caption text-caption-md text-muted">Transparan sebelum survei</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
                <div className={`${showCreditCard ? 'lg:col-span-7' : 'lg:col-span-12'} bg-bg border border-outline rounded-md divide-y divide-outline overflow-hidden`}>
                  {faqs.map((f, i) => (
                    <details key={f.id} open={i === 0} className="group p-gutter-md md:p-gutter-lg">
                      <summary className="cursor-pointer font-title text-title-lg-mobile text-on-bg flex items-center justify-between gap-2 list-none select-none hover:text-primary transition-colors">
                        <span>{f.question}</span>
                        <span className="material-symbols-outlined text-muted group-open:rotate-180 transition-transform shrink-0" aria-hidden="true">expand_more</span>
                      </summary>
                      <p className="font-body text-body-md text-muted mt-3">{f.answer}</p>
                    </details>
                  ))}
                </div>

                {showCreditCard && (
                  <div className="lg:col-span-5 bg-bg border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex items-start justify-between gap-2.5 sm:items-center sm:gap-gutter-sm">
                        <div className="flex items-start gap-2 min-w-0 flex-1 text-primary">
                          <span className="material-symbols-outlined text-[22px] sm:text-title-lg shrink-0 mt-0.5 sm:mt-0" aria-hidden="true">description</span>
                          <h3 className="font-headline text-[19px] sm:text-title-lg leading-tight text-on-bg">{creditSec?.title || 'Syarat kredit perorangan'}</h3>
                        </div>
                        {(creditSec?.subtitle ?? '2–4 Hari Kerja') && (
                          <span className="px-2.5 py-1 rounded-full bg-promo-bg text-on-promo font-label text-caption-sm font-semibold shrink-0 whitespace-nowrap">
                            {creditSec?.subtitle ?? '2–4 Hari Kerja'}
                          </span>
                        )}
                      </div>
                      <ul className="flex flex-col gap-gutter-sm">
                        {creditDocs.map((doc) => (
                          <li key={doc.id} className="flex items-center gap-gutter-sm p-2.5 rounded bg-surface border border-outline">
                            <span className="material-symbols-outlined text-whatsapp text-title-lg shrink-0" aria-hidden="true">check_circle</span>
                            <span className="font-body text-caption-md text-on-surface">{doc.item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    {(creditSec?.body ?? 'Berkas dapat dikirim via WhatsApp untuk pengecekan awal sebelum survei leasing.') && (
                      <p className="font-caption text-caption-sm text-muted border-t border-outline pt-3">
                        {creditSec?.body ?? 'Berkas dapat dikirim via WhatsApp untuk pengecekan awal sebelum survei leasing.'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'location': {
        if (!profile?.dealer_name && !profile?.dealer_address) return null;
        const defaultSteps = [
          {
            label: 'Langkah pertama',
            title: 'Pilih unit & hitung simulasi',
            desc: 'Konsultasi promo DP ringan, pilihan tenor, dan estimasi cicilan sesuai anggaran keluarga Anda.',
          },
          {
            label: 'Langkah kedua',
            title: 'Coba unit test drive di rumah',
            desc: 'Unit test drive kami antarkan langsung ke rumah atau kantor Anda tanpa biaya tambahan.',
          },
          {
            label: 'Langkah ketiga',
            title: 'Verifikasi berkas & kirim unit',
            desc: 'Pembayaran resmi hanya ke rekening dealer hingga unit baru dan STNK tiba di tangan Anda.',
          },
        ];
        const parsedSteps = (contactSec?.body || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, idx) => {
            const parts = line.split('|').map((p) => p.trim());
            if (parts.length >= 4) return { label: parts[0], title: parts[1], desc: parts[2], icon: parts[3] };
            if (parts.length === 3) return { label: parts[0], title: parts[1], desc: parts[2] };
            if (parts.length === 2) return { label: `Langkah ${idx + 1}`, title: parts[0], desc: parts[1] };
            return { label: `Langkah ${idx + 1}`, title: parts[0], desc: '' };
          });
        const steps = parsedSteps.length > 0 ? parsedSteps : defaultSteps;
        const stepIcons = ['calculate', 'directions_car', 'verified', 'check_circle'];

        return (
          <section key="location" id="kontak" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-section w-full flex flex-col gap-gutter-xl">
            {isVisible('contact') && (
              <div className="flex flex-col gap-gutter-lg">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-xs border-b border-outline pb-gutter-md">
                  <div>
                    <h2 className="font-headline text-headline-lg-mobile md:text-title-lg text-on-bg">
                      {contactSec?.title || 'Alur pembelian mobil baru'}
                    </h2>
                    <p className="font-body text-body-md text-muted mt-1">
                      {contactSec?.subtitle || 'Berlaku untuk pembelian tunai, kredit, maupun tukar tambah unit lama.'}
                    </p>
                  </div>
                  {(contactSec?.button_label ?? 'Transparan dari awal hingga serah terima') && (
                    <span className="font-caption text-caption-md text-muted">
                      {contactSec?.button_label ?? 'Transparan dari awal hingga serah terima'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
                  {steps.map((step, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col gap-gutter-xs border-t-2 pt-gutter-md ${
                        idx === 0 ? 'border-primary' : 'border-outline'
                      }`}
                    >
                      <div className={`flex items-center gap-gutter-xs ${idx === 0 ? 'text-primary' : 'text-on-bg'}`}>
                        <span
                          className={`material-symbols-outlined text-title-lg ${idx === 0 ? '' : 'text-primary'}`}
                          aria-hidden="true"
                        >
                          {step.icon || stepIcons[idx % stepIcons.length]}
                        </span>
                        <span
                          className={`font-caption text-caption-sm font-semibold uppercase tracking-wider ${
                            idx === 0 ? '' : 'text-muted'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                      <h3 className="font-title text-title-lg-mobile text-on-bg">{step.title}</h3>
                      {step.desc && <p className="font-body text-caption-md text-muted text-pretty">{step.desc}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-surface border border-outline rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-3.5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">storefront</span>
                      <span>{locationSec?.title || 'Lokasi dealer resmi'}</span>
                    </span>
                    <h2 className="font-headline text-[20px] sm:text-[22px] font-bold text-on-surface mt-1 leading-snug">
                      {profile?.dealer_name}
                    </h2>
                  </div>

                  <div className="flex flex-col gap-2.5 text-[13.5px]">
                    {profile?.dealer_address && (
                      <div className="flex items-start gap-2.5 text-muted">
                        <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5" aria-hidden="true">location_on</span>
                        <span className="leading-relaxed">{profile.dealer_address}</span>
                      </div>
                    )}

                    {(profile?.service_area || uiCfg.open_hours) && (
                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
                        {profile?.service_area && (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[17px] text-on-surface/70" aria-hidden="true">public</span>
                            <span>Area layanan: <strong className="text-on-surface font-medium">{profile.service_area}</strong></span>
                          </div>
                        )}
                        {uiCfg.open_hours && (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[17px] text-on-surface/70" aria-hidden="true">schedule</span>
                            <span>Jam buka: <strong className="text-on-surface font-medium">{uiCfg.open_hours}</strong></span>
                          </div>
                        )}
                      </div>
                    )}

                    {profile?.official_account && (
                      <div className="rounded-xl bg-bg border border-outline px-3.5 py-2.5 flex items-start gap-2.5">
                        <span className="material-symbols-outlined text-[18px] text-whatsapp shrink-0 mt-0.5" aria-hidden="true">verified_user</span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-[11.5px] font-medium text-muted">Rekening resmi dealer</span>
                          <span className="text-[12.5px] font-semibold text-on-bg leading-snug break-words">
                            {profile.official_account}
                          </span>
                        </div>
                      </div>
                    )}
                  <div className="rounded-xl bg-bg border border-outline p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-primary">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">visibility</span>
                        <span>Visi Perusahaan</span>
                      </span>
                      <p className="text-[12.5px] text-on-bg leading-relaxed">
                        {locationSec?.subtitle || 'Menjadi merek yang paling andal di Indonesia (To be the Most Reliable Brand in Indonesia).'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 sm:border-l sm:border-outline sm:pl-3">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-primary">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">flag</span>
                        <span>Misi Perusahaan</span>
                      </span>
                      <p className="text-[12.5px] text-muted leading-relaxed">
                        {locationSec?.body || 'Memberdayakan petualangan hidup masyarakat Indonesia serta meningkatkan kualitas hidup melalui produk, layanan, dan SDM terbaik.'}
                      </p>
                    </div>
                  </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[340px] bg-bg border-t lg:border-t-0 lg:border-l border-outline">
                <iframe
                  title={`Peta lokasi ${profile?.dealer_name || 'Dealer'}`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    profile?.dealer_address || profile?.dealer_name || 'Indonesia'
                  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full min-h-[280px] lg:min-h-[340px] border-0"
                />
              </div>
            </div>
          </section>
        );
      }

      case 'promo': {
        if (!promos || promos.length === 0) return null;
        return (
          <PromoCarousel
            key="promo"
            promos={promos}
            whatsapp={profile?.whatsapp}
            salesName={salesName}
            onWaClick={() => trackEvent('wa_click')}
          />
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-on-bg">
      {/* Compact Header */}
      {isVisible('header') && (
        <header className="sticky top-0 z-40 bg-bg/95 backdrop-blur-sm border-b border-outline relative">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-13 flex items-center justify-between gap-4">
            <a href="#beranda" className="flex items-center gap-2.5">
              {profile?.logo_url ? (
                <img src={profile.logo_url} alt={salesName} className="h-9 w-auto max-w-[120px] object-contain shrink-0" />
              ) : (
                <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center font-display text-[15px] font-bold">
                  {salesInitial}
                </span>
              )}
              <div className="flex flex-col leading-tight">
                <span className="font-title text-[13.5px] font-semibold text-on-bg">{salesName}</span>
                {profile?.bio && <span className="font-caption text-[11.5px] text-muted">{profile.bio}</span>}
              </div>
            </a>

            <div className="flex items-center gap-4">
              <nav className="hidden md:flex items-center gap-5" aria-label="Navigasi utama">
                <a href="#beranda" className="font-label text-[13px] font-medium text-on-bg hover:text-primary transition-colors">Beranda</a>
                <a href="#daftar-mobil" className="font-label text-[13px] font-medium text-on-bg hover:text-primary transition-colors">Mobil</a>
                <a href="#galeri" className="font-label text-[13px] font-medium text-on-bg hover:text-primary transition-colors">Galeri</a>
                <a href="#tanya-jawab" className="font-label text-[13px] font-medium text-on-bg hover:text-primary transition-colors">Tanya jawab</a>
                <a href="#kontak" className="font-label text-[13px] font-medium text-on-bg hover:text-primary transition-colors">Kontak</a>
              </nav>

              <ThemeToggle className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface text-on-surface border border-outline hover:border-primary transition-colors" />

              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label="Buka menu"
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface text-on-surface border border-outline"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-outline bg-bg px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
              <a href="#beranda" onClick={() => setMobileMenuOpen(false)} className="py-2 font-label text-label-lg">Beranda</a>
              <a href="#daftar-mobil" onClick={() => setMobileMenuOpen(false)} className="py-2 font-label text-label-lg">Daftar mobil</a>
              <a href="#galeri" onClick={() => setMobileMenuOpen(false)} className="py-2 font-label text-label-lg">Galeri</a>
              <a href="#tanya-jawab" onClick={() => setMobileMenuOpen(false)} className="py-2 font-label text-label-lg">Tanya jawab</a>
              <a href="#kontak" onClick={() => setMobileMenuOpen(false)} className="py-2 font-label text-label-lg">Kontak</a>
            </div>
          )}
          <div id="scrollProgressBar" className="absolute left-0 right-0 bottom-0 h-0.5 bg-primary pointer-events-none" aria-hidden="true" />
        </header>
      )}

      <main className="flex-1 flex flex-col">{orderedKeys.map((k) => renderSection(k))}</main>

      {/* Footer */}
      {isVisible('footer') && (
        <footer className="bg-text text-on-text py-5 border-t border-white/10 mt-auto">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-[15px] font-semibold text-on-text">
                {[salesName, profile?.bio, profile?.dealer_name].filter(Boolean).join(' · ')}
              </span>
              <p className="font-caption text-[12px] text-on-text/75">
                {footerSec?.body || 'Situs promosi pribadi sales resmi dealer.'}
              </p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

function ensureHttps(url) {
  const s = String(url || '').trim();
  if (!s) return '#';
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

function formatSocialUrl(raw, platform) {
  const s = String(raw || '').trim();
  if (!s) return '#';
  if (s.startsWith('@')) {
    const handle = s.slice(1);
    if (platform === 'instagram') return `https://www.instagram.com/${handle}`;
    if (platform === 'tiktok') return `https://www.tiktok.com/@${handle}`;
    if (platform === 'facebook') return `https://www.facebook.com/${handle}`;
  }
  return ensureHttps(s);
}

function StatusBadge({ status }) {
  const map = {
    promo: { label: 'Promo', cls: 'bg-promo-bg text-on-promo' },
    ready: { label: 'Ready', cls: 'bg-whatsapp text-on-whatsapp' },
    indent: { label: 'Indent', cls: 'bg-bg/95 text-on-bg border border-outline' },
    terjual: { label: 'Terjual', cls: 'bg-text text-on-text' },
  };
  const cfg = map[status] || map.ready;
  return (
    <span className={`absolute top-3 left-3 inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-caption-sm font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}
