import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { formatRupiah, buildWaUrl, fillWaTemplate } from '../lib/format';
import { trackEvent } from '../lib/events';
import { applyProfileBranding } from '../lib/theme';
import { WhatsAppIcon, ThemeToggle } from '../components/Icons';
import { LoadingState, ErrorState, EmptyState } from '../components/StatusStates';

const PHOTO_GROUPS = [
  { key: 'eksterior', label: 'Eksterior', icon: 'directions_car' },
  { key: 'interior', label: 'Interior', icon: 'airline_seat_recline_normal' },
  { key: 'keamanan', label: 'Keamanan', icon: 'shield' },
  { key: 'performa', label: 'Performa', icon: 'speed' },
];

function getSpecIcon(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('mesin') || s.includes('engine')) return 'speed';
  if (s.includes('transmisi') || s.includes('gigi')) return 'tune';
  if (s.includes('ground') || s.includes('tinggi') || s.includes('dimensi') || s.includes('jarak')) return 'height';
  if (s.includes('kapasitas') || s.includes('kursi') || s.includes('penumpang')) return 'groups';
  if (s.includes('tenaga') || s.includes('daya') || s.includes('torsi') || s.includes('baterai')) return 'bolt';
  if (s.includes('audio') || s.includes('sound') || s.includes('hiburan')) return 'graphic_eq';
  if (s.includes('penggerak') || s.includes('4x4') || s.includes('awd')) return 'all_inclusive';
  if (s.includes('bbm') || s.includes('bahan bakar') || s.includes('tangki')) return 'local_gas_station';
  return 'verified';
}

function splitVariantTitle(variantName, carName) {
  const raw = String(variantName || '').trim();
  const car = String(carName || '').trim();
  if (!raw) return { modelLabel: car, trimName: '-' };

  const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const rawNorm = normalize(raw);
  const carWords = normalize(car).split(' ').filter(Boolean);

  // Coba hapus awalan nama mobil (mis. "ALL NEW PAJERO SPORT" atau "PAJERO SPORT") dari nama varian
  let trim = raw;
  for (let start = 0; start < carWords.length; start++) {
    const sub = carWords.slice(start).join(' ');
    if (sub.length >= 3 && rawNorm.startsWith(sub + ' ')) {
      const tokenCount = sub.split(' ').length;
      const rawTokens = raw.split(/\s+/);
      if (rawTokens.length > tokenCount) {
        trim = rawTokens.slice(tokenCount).join(' ');
        break;
      }
    }
  }

  const tags = [];
  if (/\b4x4\b/i.test(trim)) tags.push('4X4');
  else if (/\b4x2\b/i.test(trim)) tags.push('4X2');
  if (/\b(at|cvt|a\/t)\b/i.test(trim)) tags.push('AT');
  else if (/\b(mt|m\/t)\b/i.test(trim)) tags.push('MT');
  if (/\bwhite\b/i.test(trim)) tags.push('White');

  return { modelLabel: car, trimName: trim, tags };
}

export default function CarDetailPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [state, setState] = useState(null);

  const [activeGroup, setActiveGroup] = useState('eksterior');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [colorOverrideUrl, setColorOverrideUrl] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);

  const [buyerName, setBuyerName] = useState('');
  const [buyerIntent, setBuyerIntent] = useState('Test drive ke rumah');
  const [variantFilter, setVariantFilter] = useState('all');
  const [showAllVariants, setShowAllVariants] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const formOpenedRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 1800);
    return () => clearTimeout(t);
  }, [id]);

  const loadCar = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Koneksi Supabase belum diatur.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    setNotFound(false);

    try {
      const [profileRes, sectionsRes, carRes] = await Promise.all([
        supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
        supabase.from('sections').select('key, title, subtitle, body, visible').in('key', ['footer', 'promo', 'cars']),
        supabase.from('cars').select('*').eq('id', id).eq('visible', true).maybeSingle(),
      ]);

      if (carRes.error) throw carRes.error;
      if (!carRes.data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const [brandRes, variantsRes, colorsRes, photosRes] = await Promise.all([
        supabase.from('brands').select('*').eq('id', carRes.data.brand_id).eq('archived', false).maybeSingle(),
        supabase.from('variants').select('*').eq('car_id', id).order('sort', { ascending: true }),
        supabase.from('colors').select('*').eq('car_id', id).order('sort', { ascending: true }),
        supabase.from('car_photos').select('*').eq('car_id', id).order('sort', { ascending: true }),
      ]);

      if (!brandRes.data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const profile = profileRes.data || null;
      applyProfileBranding(profile);

      const photos = photosRes.data || [];
      const firstGroupWithPhoto =
        PHOTO_GROUPS.find((g) => photos.some((p) => p.section === g.key))?.key || 'eksterior';
      setActiveGroup(firstGroupWithPhoto);
      setActivePhotoIndex(0);
      setColorOverrideUrl('');

      const secRows = sectionsRes.data || [];
      const footerSec = secRows.find((s) => s.key === 'footer');
      const promoSec = secRows.find((s) => s.key === 'promo');
      const carsSec = secRows.find((s) => s.key === 'cars');

      setState({
        profile,
        footerBody: footerSec?.body || '',
        promoSection: promoSec || null,
        colorFallbackText: carsSec?.body || '',
        car: carRes.data,
        brand: brandRes.data,
        variants: variantsRes.data || [],
        colors: colorsRes.data || [],
        photos,
      });

      trackEvent('car_view', carRes.data.id);
    } catch (err) {
      setError(err?.message || 'Gagal memuat detail mobil.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCar();
  }, [loadCar]);

  if (loading || !introDone) {
    return (
      <LoadingState
        eyebrow="Detail Unit"
        title="Menyiapkan informasi mobil"
        message="Memuat galeri foto, pilihan warna, varian harga OTR, dan spesifikasi lengkap..."
        icon="directions_car"
      />
    );
  }
  if (error) return <ErrorState message={error} onRetry={loadCar} />;
  if (notFound || !state) {
    return (
      <div className="min-h-screen bg-bg text-on-bg p-page-margin flex items-center justify-center">
        <div className="max-w-md w-full">
          <EmptyState
            icon="no_crash"
            title="Mobil tidak ditemukan"
            description="Unit mungkin sudah dihapus, disembunyikan, atau mereknya diarsipkan."
            action={
              <Link
                to="/"
                className="inline-flex items-center justify-center min-h-11 px-5 py-2 rounded bg-primary text-on-primary font-label text-label-lg"
              >
                Kembali ke daftar mobil
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const { profile, footerBody, promoSection, colorFallbackText, car, brand, variants, colors, photos } = state;
  const promoLines = (promoSection?.body || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l, idx) => {
      const parts = l.split('|').map((p) => p.trim());
      const defaultIcons = ['payments', 'build_circle', 'local_shipping'];
      return {
        text: parts[0],
        icon: parts[1] || defaultIcons[idx] || 'check_circle',
      };
    });
  const promoPoints = promoLines.length
    ? promoLines
    : [
        { text: 'Konsultasi DP ringan & pilihan tenor fleksibel', icon: 'payments' },
        { text: 'Garansi resmi dealer & layanan purna jual', icon: 'build_circle' },
        { text: 'Bisa jadwalkan test drive langsung ke rumah', icon: 'local_shipping' },
      ];
  const salesName = profile?.sales_name || 'Sales Resmi';
  const salesInitial = salesName.trim().charAt(0).toUpperCase();

  const groupPhotos = photos.filter((p) => p.section === activeGroup);
  const currentPhoto = groupPhotos[activePhotoIndex] || groupPhotos[0] || photos.find((p) => p.is_cover) || photos[0] || null;
  const displayUrl = colorOverrideUrl || currentPhoto?.url || '';

  const minPrice = variants.length ? Math.min(...variants.map((v) => Number(v.price) || 0)) : null;

  const carWaMsg = fillWaTemplate(profile?.wa_messages?.car, {
    sales: salesName,
    mobil: car.name,
  });
  const carWaUrl = buildWaUrl(profile?.whatsapp, carWaMsg);

  const handleFormFocus = () => {
    if (!formOpenedRef.current) {
      formOpenedRef.current = true;
      trackEvent('form_open', car.id);
    }
  };

  const handleOfferSubmit = (e) => {
    e.preventDefault();
    trackEvent('form_submit', car.id);
    const msg = `Halo ${salesName}, saya ${buyerName.trim()}. Saya ingin ${buyerIntent} untuk ${car.name}.`;
    window.open(buildWaUrl(profile?.whatsapp, msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-bg text-on-bg font-body animate-page-enter overflow-x-hidden">
      {/* Ornamen Background Otomotif (Abu-abu netral, halus & tidak kosong) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden text-on-bg/[0.045]" aria-hidden="true">
        {/* Subtle technical grid */}
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="autoGridPattern" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.75" />
              <circle cx="0" cy="0" r="1.2" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#autoGridPattern)" />
        </svg>

        {/* Speedometer / Tachometer Dial (Top Right) */}
        <svg viewBox="0 0 360 360" className="absolute -top-16 -right-16 w-[380px] h-[380px] sm:w-[480px] sm:h-[480px]">
          <circle cx="180" cy="180" r="150" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="8 10" />
          <circle cx="180" cy="180" r="122" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="180" cy="180" r="88" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 8" />
          <path d="M 74 260 A 132 132 0 1 1 286 260" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray="4 14" />
          <line x1="180" y1="180" x2="262" y2="112" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="180" cy="180" r="14" fill="currentColor" />
        </svg>

        {/* Alloy Wheel / Rim Silhouette (Bottom Left) */}
        <svg viewBox="0 0 320 320" className="absolute -bottom-20 -left-20 w-[340px] h-[340px] sm:w-[420px] sm:h-[420px]">
          <circle cx="160" cy="160" r="136" fill="none" stroke="currentColor" strokeWidth="10" />
          <circle cx="160" cy="160" r="110" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="160" cy="160" r="28" fill="none" stroke="currentColor" strokeWidth="3" />
          <path
            d="M160 50 L160 132 M160 188 L160 270 M50 160 L132 160 M188 160 L270 160 M82 82 L140 140 M180 180 L238 238 M238 82 L180 140 M140 180 L82 238"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>

        {/* Subtle Diagonal Racing Stripes (Mid Right) */}
        <svg viewBox="0 0 240 240" className="hidden lg:block absolute top-1/2 -right-10 w-64 h-64 -translate-y-1/2">
          <line x1="40" y1="220" x2="220" y2="40" stroke="currentColor" strokeWidth="14" />
          <line x1="85" y1="220" x2="230" y2="75" stroke="currentColor" strokeWidth="6" />
          <line x1="120" y1="220" x2="230" y2="110" stroke="currentColor" strokeWidth="3" />
        </svg>
      </div>
      {/* Compact Header */}
      <header className="sticky top-0 z-40 bg-bg/95 backdrop-blur-sm border-b border-outline">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-13 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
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
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface text-on-surface border border-outline hover:border-primary transition-colors" />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-7 stg">
        {/* Back Bar */}
        <div className="flex items-center justify-between gap-gutter-md">
          <Link
            to="/#daftar-mobil"
            className="inline-flex items-center gap-gutter-xs h-10 px-3.5 rounded-full bg-bg border border-outline text-on-bg font-label text-[13px] shadow-xs hover:border-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            <span>Kembali ke daftar mobil</span>
          </Link>
          {(brand?.name || car.category) && (
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-surface border border-outline text-[12px] font-medium text-on-surface">
              {[brand?.name, car.category].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>

        {/* 1. Foto Utama, Nama, Harga & Warna */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-stretch bg-bg/95 backdrop-blur-sm border border-outline rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="hero-card relative rounded-xl overflow-hidden bg-surface border border-outline">
              {displayUrl ? (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="w-full block relative group cursor-zoom-in overflow-hidden text-left"
                  aria-label="Perbesar foto"
                >
                  <img
                    key={displayUrl}
                    src={displayUrl}
                    alt={currentPhoto?.title || car.name}
                    className="w-full aspect-[16/10] object-cover animate-img-switch"
                  />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-bg/90 border border-outline font-caption text-[12px] text-on-bg shadow-xs transition-transform group-hover:scale-105">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">zoom_in</span>
                    <span>Perbesar</span>
                  </span>
                  {(currentPhoto?.title || currentPhoto?.caption || currentPhoto?.variant_note) && (
                    <div className="absolute inset-x-0 bottom-0 px-4 pt-8 pb-3 bg-gradient-to-t from-black/80 via-black/45 to-transparent text-white pointer-events-none">
                      {currentPhoto.title && (
                        <div className="font-title text-[13.5px] font-semibold leading-snug">{currentPhoto.title}</div>
                      )}
                      {currentPhoto.caption && (
                        <p className="font-caption text-[12px] text-white/85 line-clamp-2 mt-0.5">{currentPhoto.caption}</p>
                      )}
                      {currentPhoto.variant_note && (
                        <p className="font-caption text-[11.5px] text-red-200 mt-0.5">{currentPhoto.variant_note}</p>
                      )}
                    </div>
                  )}
                </button>
              ) : (
                <div className="w-full aspect-[16/10] flex items-center justify-center text-muted">
                  <span className="material-symbols-outlined text-display-lg" aria-hidden="true">directions_car</span>
                </div>
              )}
            </div>

            {/* Thumbnail strip jika ada >1 foto di kelompok */}
            {groupPhotos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {groupPhotos.map((p, idx) => {
                  const selected = idx === activePhotoIndex && !colorOverrideUrl;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setColorOverrideUrl('');
                        setActivePhotoIndex(idx);
                      }}
                      className={`w-20 aspect-[16/10] rounded-xl overflow-hidden border-2 shrink-0 transition-all duration-300 ${
                        selected
                          ? 'border-primary ring-2 ring-primary/25 scale-[1.03] shadow-sm'
                          : 'border-outline opacity-75 hover:opacity-100 hover:border-primary/50'
                      }`}
                    >
                      <img src={p.url} alt={p.title || ''} className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Photo Group Tabs (Animated Sliding Indicator) */}
            {(() => {
              const activeIdx = Math.max(0, PHOTO_GROUPS.findIndex((g) => g.key === activeGroup));
              return (
                <div className="mt-auto relative grid grid-cols-2 sm:grid-cols-4 p-1 rounded-xl bg-surface border border-outline">
                  <div
                    className="hidden sm:block absolute top-1 bottom-1 left-1 rounded-lg bg-primary shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
                    style={{
                      width: 'calc((100% - 8px) / 4)',
                      transform: `translateX(${activeIdx * 100}%)`,
                    }}
                    aria-hidden="true"
                  />
                  {PHOTO_GROUPS.map((g) => {
                    const count = photos.filter((p) => p.section === g.key).length;
                    const isActive = activeGroup === g.key;
                    return (
                      <button
                        key={g.key}
                        type="button"
                        disabled={count === 0}
                        onClick={() => {
                          setColorOverrideUrl('');
                          setActiveGroup(g.key);
                          setActivePhotoIndex(0);
                        }}
                        className={`relative z-10 h-9 px-2.5 rounded-lg font-label text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 ${
                          isActive
                            ? 'bg-primary sm:bg-transparent text-on-primary shadow-xs sm:shadow-none'
                            : count === 0
                            ? 'text-muted/45 cursor-not-allowed'
                            : 'text-on-surface hover:text-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined inline-flex items-center justify-center w-4 h-4 text-[17px] leading-none shrink-0" aria-hidden="true">
                          {g.icon}
                        </span>
                        <span className="leading-none">{g.label}</span>
                        {count > 0 && (
                          <span
                            className={`inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 rounded-full text-[10.5px] font-semibold leading-none tabular-nums ${
                              isActive ? 'bg-white/20 text-on-primary' : 'bg-bg border border-outline text-muted'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {car.status === 'ready' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-whatsapp text-on-whatsapp font-label text-[12px] font-semibold">
                    Unit Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-promo-bg text-on-promo font-label text-[12px] font-semibold capitalize">
                    {car.status}
                  </span>
                )}
                <span className="font-caption text-[13px] text-muted">
                  {[brand.name, car.category].filter(Boolean).join(' · ')}
                </span>
              </div>

              <h1 className="font-display text-[26px] md:text-[30px] font-bold text-on-bg leading-tight">{car.name}</h1>

              <div className="flex flex-col gap-0.5">
                <span className="font-caption text-[12.5px] text-muted">
                  Harga mulai {variants[0]?.price_region || ''}
                </span>
                <div className="font-price text-[22px] font-bold text-primary tabular-nums">
                  {minPrice != null ? formatRupiah(minPrice) : 'Hubungi sales'}
                </div>
              </div>

              {car.description && <p className="font-body text-[14px] text-muted leading-relaxed">{car.description}</p>}

              {colors.length > 0 ? (
                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="font-label text-[13px] font-semibold text-on-bg">Pilihan warna tersedia</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {colors.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          if (c.photo_url) setColorOverrideUrl(c.photo_url);
                        }}
                        className={`h-10 px-3 rounded-xl border flex items-center gap-2 text-left transition-all duration-300 ${
                          colorOverrideUrl && colorOverrideUrl === c.photo_url
                            ? 'border-primary bg-promo-bg shadow-xs scale-[1.02]'
                            : 'border-outline bg-surface hover:border-primary'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-outline shrink-0"
                          style={{ backgroundColor: c.hex || '#ccc' }}
                        />
                        <span className="font-label text-[12.5px] text-on-surface truncate">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-outline bg-surface/60 px-3.5 py-2.5 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                    palette
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-[12.5px] font-semibold text-on-bg">Pilihan warna</span>
                    <p className="font-body text-[12.5px] text-muted leading-relaxed">
                      {colorFallbackText ||
                        'Pilihan warna resmi tersedia lengkap. Hubungi kami via WhatsApp untuk cek stok warna dan foto unit terbaru.'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col gap-2">
                {car.brochure_url ? (
                  <a
                    href={car.brochure_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-bg border border-outline text-on-bg font-label text-[13px] hover:border-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">picture_as_pdf</span>
                    <span>Lihat &amp; unduh brosur resmi (PDF)</span>
                  </a>
                ) : (
                  profile?.whatsapp && (
                    <a
                      href={buildWaUrl(
                        profile.whatsapp,
                        fillWaTemplate(profile?.wa_messages?.brochure, { sales: salesName, mobil: car.name })
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('wa_click', car.id)}
                      className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-bg border border-outline text-on-bg font-label text-[13px] hover:border-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">picture_as_pdf</span>
                      <span>Minta brosur resmi (PDF)</span>
                    </a>
                  )
                )}
                {profile?.whatsapp && (
                  <a
                    href={buildWaUrl(
                      profile.whatsapp,
                      fillWaTemplate(profile?.wa_messages?.credit, { sales: salesName, mobil: car.name })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('wa_click', car.id)}
                    className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-surface border border-outline text-on-surface font-label text-[13px] hover:border-primary transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Tanya cicilan</span>
                  </a>
                )}
              </div>

              {/* Highlight Promo & Keuntungan Pembelian */}
              {promoSection?.visible !== false && (
                <div className="bg-surface border border-outline rounded-xl p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-[13px] font-semibold text-on-surface">
                      {promoSection?.title || 'Keuntungan pembelian bulan ini'}
                    </span>
                    {(promoSection?.subtitle ?? 'Promo') && (
                      <span className="font-caption text-[11px] text-on-promo bg-promo-bg px-2 py-0.5 rounded-full font-semibold">
                        {promoSection?.subtitle ?? 'Promo'}
                      </span>
                    )}
                  </div>
                  <ul className="flex flex-col gap-1.5 text-[12.5px] text-on-surface">
                    {promoPoints.map((pt, idx) => {
                      const iconColor = idx === 2 ? 'text-whatsapp' : 'text-primary';
                      return (
                        <li key={idx} className="flex items-center gap-2">
                          <span className={`material-symbols-outlined ${iconColor} text-[16px] shrink-0`} aria-hidden="true">
                            {pt.icon}
                          </span>
                          <span>{pt.text}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. Varian dan Harga OTR */}
        {variants.length > 0 && (() => {
          const quickTags = ['4X4', '4X2', 'AT', 'MT'].filter((tag) =>
            variants.some((v) => new RegExp(`\\b${tag}\\b`, 'i').test(v.name || ''))
          );
          const filteredVariants =
            variantFilter === 'all'
              ? variants
              : variants.filter((v) => new RegExp(`\\b${variantFilter}\\b`, 'i').test(v.name || ''));
          const visibleVariants = showAllVariants ? filteredVariants : filteredVariants.slice(0, 6);

          return (
            <section className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-outline pb-2.5">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-headline text-[20px] font-bold text-on-bg">Varian dan harga OTR</h2>
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-outline font-caption text-[11.5px] font-semibold text-muted tabular-nums">
                    {variants.length} varian
                  </span>
                </div>
                <p className="font-caption text-[12px] text-muted">
                  Harga dapat berubah sewaktu-waktu tanpa pemberitahuan sebelumnya.
                </p>
              </div>

              {variants.length > 4 && quickTags.length >= 2 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVariantFilter('all')}
                    className={`h-7 px-3 rounded-full font-label text-[11.5px] font-semibold border transition-colors ${
                      variantFilter === 'all'
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-bg text-on-surface border-outline hover:border-primary'
                    }`}
                  >
                    Semua ({variants.length})
                  </button>
                  {quickTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setVariantFilter(tag)}
                      className={`h-7 px-3 rounded-full font-label text-[11.5px] font-semibold border transition-colors ${
                        variantFilter === tag
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-bg text-on-surface border-outline hover:border-primary'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {visibleVariants.map((v) => {
                  const { modelLabel, trimName, tags } = splitVariantTitle(v.name, car.name);
                  const vWaMsg = fillWaTemplate(profile?.wa_messages?.variant, {
                    sales: salesName,
                    mobil: car.name,
                    varian: v.name,
                  });
                  return (
                    <article
                      key={v.id}
                      className="p-3.5 rounded-xl bg-bg border border-outline hover:border-primary/50 transition-all flex flex-col justify-between gap-2.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block font-caption text-[11px] font-medium uppercase tracking-wider text-muted truncate">
                            {modelLabel}
                          </span>
                          <h3 className="font-title text-[14.5px] font-bold text-on-bg leading-snug">{trimName}</h3>
                        </div>
                        {tags.length > 0 && (
                          <div className="flex items-center gap-1 shrink-0">
                            {tags.map((t) => (
                              <span
                                key={t}
                                className="px-1.5 py-0.5 rounded bg-surface border border-outline font-label text-[10px] font-semibold text-on-surface"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline/70">
                        <div>
                          <div className="font-price text-[16px] font-bold text-primary tabular-nums">
                            {formatRupiah(v.price)}
                          </div>
                          <p className="font-caption text-[11px] text-muted">
                            {[v.price_region, v.price_updated_at ? `Update ${v.price_updated_at}` : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        {profile?.whatsapp && (
                          <a
                            href={buildWaUrl(profile.whatsapp, vWaMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackEvent('wa_click', car.id)}
                            className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-surface border border-outline text-on-bg font-label text-[12px] font-semibold hover:border-primary hover:text-primary transition-colors shrink-0"
                          >
                            Minta penawaran
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredVariants.length > 6 && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllVariants((s) => !s)}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-bg border border-outline text-on-bg font-label text-[12.5px] font-semibold hover:border-primary hover:text-primary transition-colors"
                  >
                    <span>
                      {showAllVariants
                        ? 'Ringkas daftar varian'
                        : `Lihat semua ${filteredVariants.length} varian`}
                    </span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {showAllVariants ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>
                </div>
              )}
            </section>
          );
        })()}

        {/* 3. Spesifikasi Ringkas & Form Test Drive */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {Array.isArray(car.specs) && car.specs.length > 0 && (
            <div className="lg:col-span-7 bg-bg border border-outline rounded-xl overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-outline flex items-center justify-between gap-2">
                <h2 className="font-headline text-[18px] font-bold text-on-bg">Spesifikasi ringkas</h2>
                <span className="font-caption text-[12px] text-muted">{car.brand?.name || brand?.name}</span>
              </div>
              <dl className="divide-y divide-outline">
                {car.specs.map((sp, i) => (
                  <div
                    key={i}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 hover:bg-surface/40 transition-colors"
                  >
                    <dt className="flex items-center gap-2.5 text-[13px] text-muted font-medium">
                      <span className="material-symbols-outlined text-[18px] text-muted shrink-0" aria-hidden="true">
                        {sp.icon || getSpecIcon(sp.label)}
                      </span>
                      <span>{sp.label}</span>
                    </dt>
                    <dd className="font-title text-[14px] font-semibold text-on-bg sm:text-right pl-6 sm:pl-0">
                      {sp.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div
            id="form-test-drive"
            className={`${Array.isArray(car.specs) && car.specs.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} bg-bg border border-outline rounded-xl p-5 flex flex-col gap-3`}
          >
            <h2 className="font-headline text-[18px] font-bold text-on-bg">Jadwalkan test drive atau minta penawaran</h2>
            <form onSubmit={handleOfferSubmit} onFocus={handleFormFocus} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12.5px] font-semibold text-on-bg">Nama Anda</span>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="h-10 px-3 rounded-lg border border-outline bg-bg text-on-bg font-body text-[13.5px] focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12.5px] font-semibold text-on-bg">Kebutuhan</span>
                <select
                  value={buyerIntent}
                  onChange={(e) => setBuyerIntent(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-outline bg-bg text-on-bg font-body text-[13.5px] focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="Test drive ke rumah">Test drive ke rumah</option>
                  <option value="Minta hitungan penawaran">Minta penawaran resmi</option>
                  <option value="Tanya ketersediaan unit & warna">Tanya stok &amp; warna</option>
                </select>
              </label>

              <button
                type="submit"
                className="w-full h-10 px-4 rounded-lg bg-whatsapp text-on-whatsapp font-label text-[13.5px] font-semibold hover:opacity-90 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Lanjutkan ke WhatsApp</span>
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="bg-text text-on-text py-5 mt-auto border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-0.5">
          <span className="font-title text-[15px] font-semibold text-on-text">
            {[salesName, profile?.bio, profile?.dealer_name].filter(Boolean).join(' · ')}
          </span>
          <p className="font-caption text-[12px] text-on-text/75">
            {footerBody || 'Situs promosi pribadi sales resmi dealer.'}
          </p>
        </div>
      </footer>

      {/* Lightbox Zoom Foto */}
      {zoomOpen &&
        displayUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/85 p-gutter-md flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            onClick={() => setZoomOpen(false)}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Tutup foto"
              className="fixed top-4 right-4 w-11 h-11 rounded-full bg-bg text-on-bg border border-outline flex items-center justify-center shadow-lg"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
            <img
              src={displayUrl}
              alt={currentPhoto?.title || car.name}
              className="max-w-full max-h-[85vh] rounded-md object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </div>
  );
}
