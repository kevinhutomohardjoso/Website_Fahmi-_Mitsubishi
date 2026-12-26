import { useState, useMemo } from 'react';

export function filterEventsByPeriod(events, period) {
  if (!events || events.length === 0) return [];
  if (!period || period.mode === 'all') return events;

  const now = new Date();
  return events.filter((e) => {
    const d = new Date(e.created_at);
    if (Number.isNaN(d.getTime())) return false;

    if (period.mode === '30d') {
      return d.getTime() >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
    }
    if (period.mode === 'date' && period.date) {
      return e.created_at.slice(0, 10) === period.date;
    }
    if (period.mode === 'month' && period.month) {
      return e.created_at.slice(0, 7) === period.month;
    }
    if (period.mode === 'year' && period.year) {
      return e.created_at.slice(0, 4) === String(period.year);
    }
    if (period.mode === 'range') {
      const day = e.created_at.slice(0, 10);
      if (period.start && day < period.start) return false;
      if (period.end && day > period.end) return false;
      return true;
    }
    return true;
  });
}

export default function AdminDashboardTab({
  cars,
  carPhotos,
  events,
  leads = [],
  sales = [],
  monthlyTarget = 0,
  period,
  onJumpTab,
  onSelectCar,
}) {
  const [chartMetric, setChartMetric] = useState('views'); // 'views' | 'wa'

  const stats = useMemo(() => {
    const filtered = filterEventsByPeriod(events, period);

    const waClicks = filtered.filter((e) => e.type === 'wa_click').length;
    const carViews = filtered.filter((e) => e.type === 'car_view').length;
    const pageViews = filtered.filter((e) => e.type === 'page_view').length;
    const formOpens = filtered.filter((e) => e.type === 'form_open').length;
    const formSubmits = filtered.filter((e) => e.type === 'form_submit').length;
    const formCancelled = Math.max(0, formOpens - formSubmits);
    const totalViews = carViews + pageViews;
    const waRatio = totalViews > 0 ? ((waClicks / totalViews) * 100).toFixed(1) : '0.0';

    // Build continuous 7-day timeline ending on latest event date or today
    const buckets = new Map();
    filtered.forEach((e) => {
      const day = e.created_at.slice(0, 10);
      const cur = buckets.get(day) || { views: 0, wa: 0 };
      if (e.type === 'page_view' || e.type === 'car_view') cur.views += 1;
      if (e.type === 'wa_click') cur.wa += 1;
      buckets.set(day, cur);
    });

    const latestDayStr = filtered.length
      ? filtered.map((e) => e.created_at.slice(0, 10)).sort().pop()
      : new Date().toISOString().slice(0, 10);
    const endDate = new Date(latestDayStr + 'T00:00:00');
    const series = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(endDate);
      d.setDate(endDate.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const b = buckets.get(key) || { views: 0, wa: 0 };
      series.push({
        label: `${key.slice(8, 10)}/${key.slice(5, 7)}`,
        views: b.views,
        wa: b.wa,
      });
    }

    // Top cars
    const carHits = new Map();
    filtered.forEach((e) => {
      if (!e.car_id) return;
      const cur = carHits.get(e.car_id) || { views: 0, wa: 0 };
      if (e.type === 'car_view') cur.views += 1;
      if (e.type === 'wa_click') cur.wa += 1;
      carHits.set(e.car_id, cur);
    });

    const coverByCar = new Map();
    (carPhotos || []).forEach((p) => {
      if (!coverByCar.has(p.car_id) || p.is_cover) coverByCar.set(p.car_id, p.url);
    });

    const topCars = (cars || [])
      .map((c) => {
        const hits = carHits.get(c.id) || { views: 0, wa: 0 };
        return {
          ...c,
          coverUrl: coverByCar.get(c.id) || '',
          views: hits.views,
          wa: hits.wa,
          score: hits.views + hits.wa * 3,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    // Category breakdown
    const catCounts = new Map();
    (cars || []).forEach((c) => {
      const cat = c.category || 'Lainnya';
      const hits = carHits.get(c.id)?.views || 0;
      catCounts.set(cat, (catCounts.get(cat) || 0) + Math.max(1, hits));
    });
    const catTotal = Array.from(catCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const catList = Array.from(catCounts.entries())
      .map(([name, val]) => ({ name, val, pct: Math.round((val / catTotal) * 100) }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 4);

    // Source breakdown
    const srcCounts = new Map();
    filtered.forEach((e) => {
      const src = e.source || 'Langsung';
      srcCounts.set(src, (srcCounts.get(src) || 0) + 1);
    });
    const srcTotal = filtered.length || 1;
    const srcList = Array.from(srcCounts.entries())
      .map(([name, count]) => ({ name, count, pct: Math.round((count / srcTotal) * 100) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    // Recent interactions
    const carNameMap = new Map((cars || []).map((c) => [c.id, c.name]));
    const typeLabel = {
      wa_click: 'Klik WhatsApp',
      form_submit: 'Kirim form WA',
      car_view: 'Lihat detail unit',
      page_view: 'Buka landing page',
      form_open: 'Buka form',
    };
    const recentActions = filtered.slice(0, 5).map((e) => ({
      id: e.id,
      typeText: typeLabel[e.type] || e.type,
      carName: e.car_id ? carNameMap.get(e.car_id) || 'Unit katalog' : 'Landing Page',
      source: e.source || 'Web',
      time: new Date(e.created_at).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    }));

    return {
      waClicks,
      totalViews,
      formOpens,
      formSubmits,
      formCancelled,
      waRatio,
      series,
      topCars,
      catList,
      srcList,
      recentActions,
      totalEvents: filtered.length,
    };
  }, [cars, carPhotos, events, period]);

  // SVG chart coordinates
  const chartValues = stats.series.map((s) => (chartMetric === 'views' ? s.views : s.wa));
  const maxVal = Math.max(4, ...chartValues);
  const yTicks = [maxVal, Math.round(maxVal * 0.75), Math.round(maxVal * 0.5), Math.round(maxVal * 0.25), 0];

  const xLeft = 44;
  const xRight = 616;
  const yTop = 20;
  const yBottom = 172;
  const pts = stats.series.map((s, idx) => {
    const x =
      stats.series.length === 1
        ? (xLeft + xRight) / 2
        : xLeft + (idx / (stats.series.length - 1)) * (xRight - xLeft);
    const val = chartMetric === 'views' ? s.views : s.wa;
    const y = yBottom - (val / maxVal) * (yBottom - yTop);
    return { x, y, val, label: s.label };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 0
      ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${yBottom} L${pts[0].x.toFixed(1)},${yBottom} Z`
      : '';
  const lastPt = pts[pts.length - 1];

  const catColors = ['#E60012', '#1C1F22', '#6B7075', '#CBD5E1'];
  const donutCircumference = 289;
  let donutOffset = 0;

  return (
    <section className="flex flex-col gap-3.5">
      {/* Title & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-[17px] font-bold text-on-surface leading-tight">
            Dashboard
          </h1>
          <p className="text-[12px] text-muted mt-0.5">
            Ringkasan tayangan katalog, klik WhatsApp, dan interaksi pengunjung ({stats.totalEvents} aktivitas tercatat).
          </p>
        </div>
        <button
          type="button"
          onClick={() => onJumpTab('mobil')}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold hover:bg-primary-dark transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">add</span>
          <span>Tambah mobil</span>
        </button>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard
          icon="chat"
          iconBg="bg-promo-bg text-primary"
          label="Klik WhatsApp"
          value={stats.waClicks}
          sub="Tombol WA & penawaran"
          subColor="text-whatsapp"
        />
        <KpiCard
          icon="visibility"
          iconBg="bg-surface text-on-bg"
          label="Total tayangan"
          value={stats.totalViews}
          sub="Halaman utama & detail unit"
          subColor="text-whatsapp"
        />
        <KpiCard
          icon="directions_car"
          iconBg="bg-whatsapp/10 text-whatsapp"
          label="Form dikirim ke WA"
          value={stats.formSubmits}
          sub={`${stats.formCancelled} form batal`}
          subColor="text-muted"
        />
        <KpiCard
          icon="ads_click"
          iconBg="bg-surface text-on-bg"
          label="Rasio klik ke WA"
          value={`${stats.waRatio}%`}
          sub={`${cars.length} unit aktif di katalog`}
          subColor="text-muted"
        />
      </div>

      {/* Mid Row: Real Area Chart + Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-promo-bg text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">monitoring</span>
              </span>
              <div>
                <h2 className="font-headline text-[14px] font-semibold text-on-bg">Ringkasan Interaksi</h2>
                <p className="text-[11.5px] text-muted">Grafik harian berdasarkan data aktivitas pengunjung</p>
              </div>
            </div>
            <div className="inline-flex rounded-lg bg-surface p-0.5 border border-outline w-fit">
              <button
                type="button"
                onClick={() => setChartMetric('views')}
                className={`h-8 px-3 rounded-md text-[12px] font-semibold transition-colors ${
                  chartMetric === 'views' ? 'bg-bg text-on-bg shadow-sm' : 'text-muted hover:text-on-bg'
                }`}
              >
                Tayangan
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('wa')}
                className={`h-8 px-3 rounded-md text-[12px] font-semibold transition-colors ${
                  chartMetric === 'wa' ? 'bg-bg text-on-bg shadow-sm' : 'text-muted hover:text-on-bg'
                }`}
              >
                Klik WA
              </button>
            </div>
          </div>

          <div className="relative w-full">
            <svg viewBox="0 0 640 200" className="w-full h-48 overflow-visible" role="img" aria-label="Grafik interaksi">
              <defs>
                <linearGradient id="areaFillDash" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E60012" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#E60012" stopOpacity="0" />
                </linearGradient>
              </defs>
              {yTicks.map((tick, i) => {
                const y = yTop + (i / (yTicks.length - 1)) * (yBottom - yTop);
                return (
                  <g key={i}>
                    <line x1={xLeft} y1={y} x2={xRight} y2={y} stroke="#E2E5E8" strokeDasharray="3 3" strokeWidth="1" />
                    <text x={0} y={y + 4} fill="#6B7075" fontSize="11">
                      {tick}
                    </text>
                  </g>
                );
              })}
              {areaPath && <path d={areaPath} fill="url(#areaFillDash)" />}
              {linePath && <path d={linePath} fill="none" stroke="#E60012" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
              {pts.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r="3.5" fill="#E60012" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text x={p.x} y={192} textAnchor="middle" fill="#6B7075" fontSize="10.5">
                    {p.label}
                  </text>
                </g>
              ))}
              {lastPt && (
                <g transform={`translate(${Math.min(lastPt.x - 42, 540)}, ${Math.max(lastPt.y - 28, 2)})`}>
                  <rect width="74" height="20" rx="5" fill="#1C1F22" />
                  <text x="37" y="13.5" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="600">
                    {lastPt.val} {chartMetric === 'views' ? 'lihat' : 'WA'}
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Summary Mini Strip below chart */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-outline">
            <div className="p-2 rounded-lg bg-surface/60">
              <div className="text-[11px] text-muted">Tayangan</div>
              <div className="text-[14px] font-bold text-on-bg tabular-nums">{stats.totalViews}</div>
            </div>
            <div className="p-2 rounded-lg bg-surface/60">
              <div className="text-[11px] text-muted">Klik WA</div>
              <div className="text-[14px] font-bold text-on-bg tabular-nums">{stats.waClicks}</div>
            </div>
            <div className="p-2 rounded-lg bg-surface/60">
              <div className="text-[11px] text-muted">Form Dibuka</div>
              <div className="text-[14px] font-bold text-on-bg tabular-nums">{stats.formOpens}</div>
            </div>
            <div className="p-2 rounded-lg bg-surface/60">
              <div className="text-[11px] text-muted">Form Batal</div>
              <div className="text-[14px] font-bold text-on-bg tabular-nums">{stats.formCancelled}</div>
            </div>
          </div>
        </div>

        {/* Minat per Kategori */}
        <div className="lg:col-span-4 bg-bg border border-outline rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-surface text-on-bg flex items-center justify-center">
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">pie_chart</span>
              </span>
              <h2 className="font-headline text-[14px] font-semibold text-on-bg">Minat per Kategori</h2>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center justify-center gap-4 my-auto">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90" aria-hidden="true">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#F3F4F5" strokeWidth="16" />
                {stats.catList.map((cat, idx) => {
                  const len = (cat.pct / 100) * donutCircumference;
                  const dashOffset = -donutOffset;
                  donutOffset += len;
                  return (
                    <circle
                      key={cat.name}
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke={catColors[idx % catColors.length]}
                      strokeWidth="16"
                      strokeDasharray={`${len} ${donutCircumference}`}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-[18px] font-bold text-on-bg tabular-nums">{stats.totalViews}</span>
                <span className="text-[11px] text-muted">Tayangan</span>
              </div>
            </div>

            <ul className="flex flex-col gap-1.5 w-full">
              {stats.catList.map((cat, idx) => (
                <li key={cat.name} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex items-center gap-2 text-on-bg">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: catColors[idx % catColors.length] }} />
                    {cat.name}
                  </span>
                  <span className="font-semibold text-on-bg tabular-nums">{cat.pct}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Row: 3 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 bg-bg border border-outline rounded-xl p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-on-bg" aria-hidden="true">directions_car</span>
              <h2 className="font-headline text-[14px] font-semibold text-on-bg">Unit Paling Diminati</h2>
            </div>
            <button type="button" onClick={() => onJumpTab('mobil')} className="text-[12px] font-semibold text-primary-dark hover:underline">
              Lihat semua →
            </button>
          </div>
          <div className="divide-y divide-outline">
            {stats.topCars.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCar && onSelectCar(c.id)}
                className="w-full py-2 flex items-center justify-between gap-2.5 text-left hover:bg-surface/60 rounded px-1 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {c.coverUrl ? (
                    <img src={c.coverUrl} alt={c.name} className="w-11 h-8 rounded object-cover bg-surface shrink-0" />
                  ) : (
                    <div className="w-11 h-8 rounded bg-surface flex items-center justify-center text-muted shrink-0">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">directions_car</span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-on-bg truncate">{c.name}</p>
                    <p className="text-[11px] text-muted tabular-nums">
                      {c.wa} klik WA · {c.views} tayangan
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-whatsapp capitalize shrink-0">{c.status}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-bg border border-outline rounded-xl p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-on-bg" aria-hidden="true">bolt</span>
              <h2 className="font-headline text-[14px] font-semibold text-on-bg">Aktivitas Terbaru</h2>
            </div>
            <button type="button" onClick={() => onJumpTab('profil')} className="text-[12px] font-semibold text-primary-dark hover:underline">
              Atur WA →
            </button>
          </div>
          <div className="divide-y divide-outline">
            {stats.recentActions.length === 0 ? (
              <p className="text-[12.5px] text-muted py-4">Belum ada interaksi pada periode ini.</p>
            ) : (
              stats.recentActions.map((act) => (
                <div key={act.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-on-bg truncate">{act.carName}</p>
                    <p className="text-[11px] text-muted">
                      {act.typeText} · {act.source}
                    </p>
                  </div>
                  <span className="text-[11px] text-muted shrink-0 tabular-nums">{act.time}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-3 bg-bg border border-outline rounded-xl p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-on-bg" aria-hidden="true">share</span>
            <h2 className="font-headline text-[14px] font-semibold text-on-bg">Asal Pengunjung</h2>
          </div>
          <div className="flex flex-col gap-2.5">
            {stats.srcList.length === 0 ? (
              <p className="text-[12.5px] text-muted">Belum ada data kunjungan.</p>
            ) : (
              stats.srcList.map((s, idx) => (
                <div key={s.name} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-on-bg">{s.name}</span>
                    <span className="font-semibold text-on-bg tabular-nums">{s.pct}% ({s.count})</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? 'bg-primary' : 'bg-text'}`}
                      style={{ width: `${Math.max(6, s.pct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Ringkasan Tahap 2: Calon Pembeli & Penjualan vs Target */}
      {(() => {
        const todayStr = new Date().toISOString().slice(0, 10);
        const curMonth = todayStr.slice(0, 7);
        const baruCnt = leads.filter((l) => l.status === 'baru').length;
        const fuCnt = leads.filter((l) => l.status === 'follow_up').length;
        const dealCnt = leads.filter((l) => l.status === 'deal').length;
        const batalCnt = leads.filter((l) => l.status === 'batal').length;
        const fuTodayCnt = leads.filter(
          (l) => (l.status === 'baru' || l.status === 'follow_up') && l.follow_up_on && l.follow_up_on <= todayStr
        ).length;
        const monthSales = sales.filter((s) => (s.sold_on || '').slice(0, 7) === curMonth).length;
        const targetPct = monthlyTarget > 0 ? Math.min(100, Math.round((monthSales / monthlyTarget) * 100)) : 0;

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-6 bg-bg border border-outline rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">group</span>
                  <h2 className="font-headline text-[14px] font-semibold text-on-bg">Ringkasan Calon Pembeli</h2>
                </div>
                <button type="button" onClick={() => onJumpTab('leads')} className="text-[12px] font-semibold text-primary hover:underline">
                  Kelola &amp; Follow-up →
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2 text-center">
                <div className="bg-surface rounded-lg p-2">
                  <div className="text-[16px] font-bold text-on-bg tabular-nums">{baruCnt}</div>
                  <div className="text-[10.5px] text-muted">Baru</div>
                </div>
                <div className="bg-surface rounded-lg p-2">
                  <div className="text-[16px] font-bold text-amber-600 tabular-nums">{fuCnt}</div>
                  <div className="text-[10.5px] text-muted">Follow up</div>
                </div>
                <div className="bg-surface rounded-lg p-2">
                  <div className="text-[16px] font-bold text-whatsapp tabular-nums">{dealCnt}</div>
                  <div className="text-[10.5px] text-muted">Deal</div>
                </div>
                <div className="bg-surface rounded-lg p-2">
                  <div className="text-[16px] font-bold text-primary tabular-nums">{batalCnt}</div>
                  <div className="text-[10.5px] text-muted">Batal</div>
                </div>
                <div className="bg-promo-bg rounded-lg p-2">
                  <div className="text-[16px] font-bold text-on-promo tabular-nums">{fuTodayCnt}</div>
                  <div className="text-[10.5px] text-on-promo font-semibold">Hari ini</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-bg border border-outline rounded-xl p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-whatsapp" aria-hidden="true">emoji_events</span>
                  <h2 className="font-headline text-[14px] font-semibold text-on-bg">Penjualan Bulan Ini ({curMonth})</h2>
                </div>
                <button type="button" onClick={() => onJumpTab('leads')} className="text-[12px] font-semibold text-primary hover:underline">
                  Catat &amp; Backup →
                </button>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[22px] font-bold text-on-bg tabular-nums">
                  {monthSales} <span className="text-[13px] font-normal text-muted">/ {monthlyTarget || '—'} unit target</span>
                </span>
                <span className="text-[12px] font-semibold text-primary tabular-nums">
                  {monthlyTarget > 0 ? `${targetPct}%` : `${sales.length} total`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-surface overflow-hidden">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${targetPct}%` }} />
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}

function KpiCard({ icon, iconBg, label, value, sub, subColor }) {
  return (
    <div className="bg-bg border border-outline rounded-xl p-3.5 flex items-center gap-3">
      <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{icon}</span>
      </span>
      <div className="flex flex-col min-w-0">
        <span className="text-[12px] text-muted truncate">{label}</span>
        <span className="font-display text-[22px] font-bold text-on-bg tabular-nums leading-tight">{value}</span>
        <span className={`text-[11px] font-medium ${subColor}`}>{sub}</span>
      </div>
    </div>
  );
}
