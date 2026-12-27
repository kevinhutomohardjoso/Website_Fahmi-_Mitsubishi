import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { WhatsAppIcon } from './Icons';
import { buildWaUrl } from '../lib/format';

function formatPromoDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function PromoCarousel({ promos = [], whatsapp, salesName, onWaClick }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [zoomUrl, setZoomUrl] = useState('');
  const [orientations, setOrientations] = useState({});
  const touchStartX = useRef(null);

  const count = promos.length;
  const safeIdx = count > 0 ? index % count : 0;
  const current = promos[safeIdx];

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 6000);
    return () => clearInterval(timer);
  }, [count, paused, safeIdx]);

  if (!count || !current) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setIndex((prev) => (prev + 1) % count);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current == null || count <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  const handleImgLoad = (id, e) => {
    const img = e.currentTarget;
    if (!img?.naturalWidth || !img?.naturalHeight) return;
    const isPortrait = img.naturalHeight > img.naturalWidth * 1.05;
    setOrientations((prev) => (prev[id] === isPortrait ? prev : { ...prev, [id]: isPortrait }));
  };

  const isPortrait = Boolean(orientations[current.id]);
  const waHref = whatsapp
    ? buildWaUrl(whatsapp, `Halo ${salesName}, saya ingin tanya promo "${current.title}".`)
    : '';

  return (
    <section
      key="promo"
      id="promo"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-section w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative rounded-2xl bg-bg border border-outline overflow-hidden shadow-sm">
        <div
          key={current.id}
          className="grid grid-cols-1 md:grid-cols-12 items-stretch animate-img-switch"
        >
          {current.image_url && (
            <div
              className={`${
                isPortrait ? 'md:col-span-5 lg:col-span-4' : 'md:col-span-6 lg:col-span-7'
              } relative bg-surface overflow-hidden h-[320px] sm:h-[360px] md:h-[380px] flex items-center justify-center group cursor-zoom-in`}
              onClick={() => setZoomUrl(current.image_url)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setZoomUrl(current.image_url);
                }
              }}
              aria-label={`Perbesar poster promo ${current.title}`}
            >
              {isPortrait && (
                <img
                  src={current.image_url}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-35 pointer-events-none"
                />
              )}
              <img
                src={current.image_url}
                alt={current.title}
                onLoad={(e) => handleImgLoad(current.id, e)}
                className={
                  isPortrait
                    ? 'relative z-10 max-h-full max-w-full w-auto h-full object-contain py-2 px-2 drop-shadow-md transition-transform duration-300 group-hover:scale-[1.02]'
                    : 'w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]'
                }
              />
              <span className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-bg/90 border border-outline font-caption text-[11.5px] text-on-bg shadow-xs opacity-90 group-hover:opacity-100 transition-opacity">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">zoom_in</span>
                <span>Perbesar</span>
              </span>
            </div>
          )}

          <div
            className={`${
              current.image_url
                ? isPortrait
                  ? 'md:col-span-7 lg:col-span-8'
                  : 'md:col-span-6 lg:col-span-5'
                : 'md:col-span-12'
            } p-5 sm:p-7 md:p-8 flex flex-col justify-between gap-4`}
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-promo-bg text-on-promo font-label text-[12px] font-semibold">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">sell</span>
                  <span>
                    Berlaku {formatPromoDate(current.starts_on)} – {formatPromoDate(current.ends_on)}
                  </span>
                </span>
                {count > 1 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-surface border border-outline font-caption text-[11.5px] font-semibold text-muted tabular-nums">
                    Promo {safeIdx + 1} / {count}
                  </span>
                )}
              </div>

              <h2 className="font-headline text-[22px] sm:text-[26px] font-bold text-on-bg leading-tight pt-1">
                {current.title}
              </h2>

              {current.body && (
                <p className="font-body text-[14.5px] sm:text-[15px] text-muted leading-relaxed whitespace-pre-line">
                  {current.body}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline">
              <div className="flex flex-wrap items-center gap-2.5">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWaClick}
                    className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-whatsapp text-on-whatsapp font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Tanya promo via WhatsApp</span>
                  </a>
                )}
                {current.image_url && (
                  <button
                    type="button"
                    onClick={() => setZoomUrl(current.image_url)}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-surface border border-outline text-on-surface font-label text-[13px] font-semibold hover:border-primary hover:text-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">fullscreen</span>
                    <span>Lihat poster</span>
                  </button>
                )}
              </div>

              {count > 1 && (
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Promo sebelumnya"
                    className="w-9 h-9 rounded-full bg-surface border border-outline text-on-bg hover:border-primary hover:text-primary transition-colors inline-flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                  </button>
                  <div className="flex items-center gap-1.5 px-1">
                    {promos.map((pr, idx) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => setIndex(idx)}
                        aria-label={`Lihat promo ${idx + 1}`}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          idx === safeIdx ? 'w-6 bg-primary' : 'w-2 bg-outline hover:bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Promo berikutnya"
                    className="w-9 h-9 rounded-full bg-surface border border-outline text-on-bg hover:border-primary hover:text-primary transition-colors inline-flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {zoomUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/85 p-4 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            onClick={() => setZoomUrl('')}
          >
            <button
              type="button"
              onClick={() => setZoomUrl('')}
              aria-label="Tutup poster promo"
              className="fixed top-4 right-4 w-11 h-11 rounded-full bg-bg text-on-bg border border-outline flex items-center justify-center shadow-lg"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
            <img
              src={zoomUrl}
              alt={current.title}
              className="max-w-full max-h-[88vh] rounded-lg object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </section>
  );
}
