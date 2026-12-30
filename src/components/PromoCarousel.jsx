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
      <div className={`relative rounded-2xl bg-bg border border-outline overflow-hidden shadow-sm ${count > 1 ? 'cursor-grab-area' : ''}`}>
        {/* Full-card blurred ambient background from the promo poster */}
        {current.image_url && (
          <>
            <img
              src={current.image_url}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-30"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-bg/70 backdrop-blur-[2px]"
              aria-hidden="true"
            />
          </>
        )}

        <div
          key={current.id}
          className="relative z-10 p-4 sm:p-5 md:p-6 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 animate-img-switch"
        >
          {current.image_url && (
            <button
              type="button"
              onClick={() => setZoomUrl(current.image_url)}
              aria-label={`Perbesar poster promo ${current.title}`}
              className="relative shrink-0 group cursor-zoom-in focus:outline-none"
            >
              <img
                src={current.image_url}
                alt={current.title}
                onLoad={(e) => handleImgLoad(current.id, e)}
                className={
                  isPortrait
                    ? 'h-[190px] sm:h-[210px] w-auto max-w-[200px] object-contain rounded-xl shadow-lg ring-1 ring-black/10 transition-transform duration-300 group-hover:scale-[1.03]'
                    : 'w-full sm:w-[270px] md:w-[300px] aspect-[16/10] object-cover rounded-xl shadow-lg ring-1 ring-black/10 transition-transform duration-300 group-hover:scale-[1.03]'
                }
              />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-bg/90 border border-outline font-caption text-[11px] text-on-bg shadow-sm">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">zoom_in</span>
                <span>Perbesar</span>
              </span>
            </button>
          )}

          <div className="flex-1 min-w-0 w-full flex flex-col justify-center gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-promo-bg text-on-promo font-label text-[11.5px] font-semibold shadow-2xs">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">sell</span>
                  <span>
                    Berlaku {formatPromoDate(current.starts_on)} – {formatPromoDate(current.ends_on)}
                  </span>
                </span>
                {count > 1 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-bg/85 border border-outline font-caption text-[11px] font-semibold text-on-bg tabular-nums">
                    Promo {safeIdx + 1} / {count}
                  </span>
                )}
              </div>

              <h2 className="font-headline text-[20px] sm:text-[23px] font-bold text-on-bg leading-snug pt-0.5">
                {current.title}
              </h2>

              {current.body && (
                <p className="font-body text-[13.5px] sm:text-[14.5px] text-on-bg/80 leading-relaxed whitespace-pre-line">
                  {current.body}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-outline/70">
              <div className="flex flex-wrap items-center gap-2">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onWaClick}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-whatsapp text-on-whatsapp font-label text-[13px] font-semibold shadow-xs hover:opacity-90 transition-opacity"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Tanya promo via WhatsApp</span>
                  </a>
                )}
                {current.image_url && (
                  <button
                    type="button"
                    onClick={() => setZoomUrl(current.image_url)}
                    className="btn-ghost-arrow inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-bg/90 border border-outline text-on-bg font-label text-[12.5px] font-semibold hover:text-primary"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">fullscreen</span>
                    <span>Lihat poster</span>
                    <i className="arrow-nudge text-[13px]" aria-hidden="true">↗</i>
                  </button>
                )}
              </div>

              {count > 1 && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Promo sebelumnya"
                    className="w-8 h-8 rounded-full bg-bg/90 border border-outline text-on-bg hover:border-primary hover:text-primary transition-colors inline-flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">chevron_left</span>
                  </button>
                  <div className="flex items-center gap-1 px-1">
                    {promos.map((pr, idx) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => setIndex(idx)}
                        aria-label={`Lihat promo ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all duration-300 ${idx === safeIdx ? 'w-5 bg-primary' : 'w-1.5 bg-outline hover:bg-muted'
                          }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Promo berikutnya"
                    className="w-8 h-8 rounded-full bg-bg/90 border border-outline text-on-bg hover:border-primary hover:text-primary transition-colors inline-flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">chevron_right</span>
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
