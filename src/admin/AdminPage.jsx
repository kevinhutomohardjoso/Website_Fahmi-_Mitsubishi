import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ThemeToggle } from '../components/Icons';
import { LoadingState, ErrorState } from '../components/StatusStates';
import AdminDashboardTab from './AdminDashboardTab';
import AdminCarsTab from './AdminCarsTab';
import AdminContentTab from './AdminContentTab';
import AdminSectionsTab from './AdminSectionsTab';
import AdminProfileTab from './AdminProfileTab';
import AdminThemeSeoTab from './AdminThemeSeoTab';
import AdminLeadsSalesTab from './AdminLeadsSalesTab';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'leads', label: 'Calon Pembeli & Jual', icon: 'group' },
  { id: 'mobil', label: 'Mobil, varian & foto', icon: 'directions_car' },
  { id: 'galeri', label: 'Galeri & FAQ', icon: 'photo_library' },
  { id: 'hero', label: 'Hero & Katalog', icon: 'web' },
  { id: 'bagian', label: 'Bagian Landing', icon: 'view_agenda' },
  { id: 'profil', label: 'Profil & WA', icon: 'badge' },
  { id: 'tampilan', label: 'Tampilan & SEO', icon: 'palette' },
];

export default function AdminPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [adminData, setAdminData] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [targetCarId, setTargetCarId] = useState('');
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 2000);
    return () => clearTimeout(t);
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [period, setPeriod] = useState({
    mode: '30d', // '30d' | 'date' | 'month' | 'year' | 'range' | 'all'
    date: todayStr,
    month: todayStr.slice(0, 7),
    year: todayStr.slice(0, 4),
    start: todayStr.slice(0, 7) + '-01',
    end: todayStr,
  });
  const searchBoxRef = useRef(null);
  const periodBoxRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) setSearchOpen(false);
      if (periodBoxRef.current && !periodBoxRef.current.contains(e.target)) setPeriodOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const periodLabel = useMemo(() => {
    if (period.mode === '30d') return '30 hari terakhir';
    if (period.mode === 'date') return period.date || 'Tanggal';
    if (period.mode === 'month') return period.month || 'Bulan';
    if (period.mode === 'year') return `Tahun ${period.year}`;
    if (period.mode === 'range') return `${period.start || '...'} s/d ${period.end || '...'}`;
    return 'Seluruhnya';
  }, [period]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !adminData) return { cars: [], tabs: [] };
    const matchedCars = (adminData.cars || [])
      .filter((c) => c.name.toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q))
      .slice(0, 5);
    const matchedTabs = TABS.filter((t) => t.label.toLowerCase().includes(q));
    return { cars: matchedCars, tabs: matchedTabs };
  }, [searchQuery, adminData]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Koneksi Supabase belum diatur.');
      setLoading(false);
      return;
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        navigate('/admin/login', { replace: true });
        return;
      }

      const { data: adminRow } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', sessionData.session.user.id)
        .maybeSingle();

      if (!adminRow) {
        await supabase.auth.signOut();
        navigate('/admin/login', { replace: true });
        return;
      }

      const [
        profileRes,
        sectionsRes,
        brandsRes,
        carsRes,
        variantsRes,
        colorsRes,
        photosRes,
        galleryRes,
        testimonialsRes,
        benefitsRes,
        faqsRes,
        creditDocsRes,
        promosRes,
        leadsRes,
        salesRes,
        eventsRes,
      ] = await Promise.all([
        supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
        supabase.from('sections').select('*').order('sort', { ascending: true }),
        supabase.from('brands').select('*').order('name', { ascending: true }),
        supabase.from('cars').select('*').order('sort', { ascending: true }),
        supabase.from('variants').select('*').order('sort', { ascending: true }),
        supabase.from('colors').select('*').order('sort', { ascending: true }),
        supabase.from('car_photos').select('*').order('sort', { ascending: true }),
        supabase.from('gallery').select('*').order('sort', { ascending: true }),
        supabase.from('testimonials').select('*').order('sort', { ascending: true }),
        supabase.from('benefits').select('*').order('sort', { ascending: true }),
        supabase.from('faqs').select('*').order('sort', { ascending: true }),
        supabase.from('credit_docs').select('*').order('sort', { ascending: true }),
        supabase.from('promos').select('*').order('starts_on', { ascending: false }),
        supabase.from('leads').select('*').order('created_at', { ascending: false }),
        supabase.from('sales').select('*').order('sold_on', { ascending: false }),
        supabase.from('events').select('*').order('created_at', { ascending: false }).limit(500),
      ]);

      setAdminData({
        profile: profileRes.data,
        sections: sectionsRes.data || [],
        brands: brandsRes.data || [],
        cars: carsRes.data || [],
        variants: variantsRes.data || [],
        colors: colorsRes.data || [],
        carPhotos: photosRes.data || [],
        gallery: galleryRes.data || [],
        testimonials: testimonialsRes.data || [],
        benefits: benefitsRes.data || [],
        faqs: faqsRes.data || [],
        creditDocs: creditDocsRes.data || [],
        promos: promosRes.data || [],
        leads: leadsRes.data || [],
        sales: salesRes.data || [],
        events: eventsRes.data || [],
      });
      setError('');
    } catch (err) {
      setError(err?.message || 'Gagal memuat data admin.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  if (loading || !introDone) {
    return (
      <LoadingState
        eyebrow="Panel Admin"
        title="Selamat datang kembali"
        message="Menyiapkan ruang kerja, statistik pengunjung, dan katalog mobil Anda..."
        icon="space_dashboard"
      />
    );
  }
  if (error) return <ErrorState message={error} onRetry={loadAdminData} />;
  if (!adminData) return null;

  const initial = (adminData.profile?.sales_name || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col lg:flex-row text-[13px]">
      {/* Compact Light Left Sidebar */}
      <aside className="w-full lg:w-48 shrink-0 bg-bg text-on-bg flex flex-col justify-between p-2.5 border-b lg:border-b-0 lg:border-r border-outline">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 px-1.5 py-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-primary text-on-primary flex items-center justify-center font-display text-[14px] font-bold shrink-0">
                {initial}
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[13px] font-semibold text-on-bg leading-tight truncate">
                  Admin Katalog
                </span>
                <span className="text-[11px] text-muted leading-tight truncate">
                  {adminData.profile?.sales_name || 'Sales'}
                </span>
              </div>
            </div>

            <Link
              to="/"
              className="lg:hidden inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-lg bg-surface border border-outline text-on-surface text-[12px] font-medium"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
              <span>Web</span>
            </Link>
          </div>

          <div className="px-2 pt-1">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">Menu Utama</span>
          </div>
          <nav aria-label="Navigasi admin" className="flex lg:flex-col gap-0.5 overflow-x-auto pb-1 lg:pb-0">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 flex items-center gap-2 h-8 px-2.5 rounded-[8px] border border-transparent text-[12px] font-medium text-left transition-colors focus:outline-none ${
                    isActive
                      ? 'bg-promo-bg text-primary font-semibold'
                      : 'text-muted hover:bg-surface hover:text-on-bg'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[16px] shrink-0 ${isActive ? 'text-primary' : 'text-muted'}`}
                    aria-hidden="true"
                  >
                    {tab.icon}
                  </span>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2.5 pt-3 border-t border-outline">
          <div className="rounded-md bg-surface border border-outline p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-on-bg">
                <span className="w-2 h-2 rounded-full bg-whatsapp" />
                Katalog Aktif
              </span>
              <span className="text-[11px] text-muted tabular-nums">{adminData.cars.length} unit</span>
            </div>
            <p className="text-[11px] text-muted leading-snug">
              Semua perubahan langsung tersinkron ke web publik.
            </p>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-[8px] bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary-dark transition-colors whitespace-nowrap"
            >
              <span>Buka web</span>
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Header Bar */}
        <header className="bg-bg border-b border-outline px-4 h-12 flex items-center justify-between gap-3 relative z-30">
          {/* Working Search Bar */}
          <div ref={searchBoxRef} className="relative w-full max-w-xs">
            <div className="flex items-center gap-2 bg-surface border border-outline rounded-lg h-8 px-2.5 focus-within:border-primary focus-within:bg-bg transition-colors">
              <span className="material-symbols-outlined text-muted text-[16px]" aria-hidden="true">search</span>
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Cari mobil atau menu admin..."
                className="w-full bg-transparent border-0 p-0 text-[12px] text-on-bg placeholder:text-muted focus:ring-0 focus:outline-none"
              />
            </div>

            {searchOpen && searchQuery.trim() && (
              <div className="absolute left-0 right-0 mt-1.5 bg-bg border border-outline rounded-xl shadow-lg p-1.5 z-50 max-h-72 overflow-y-auto">
                {searchResults.cars.length === 0 && searchResults.tabs.length === 0 ? (
                  <div className="px-3 py-2 text-[12px] text-muted">Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;</div>
                ) : (
                  <>
                    {searchResults.cars.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setTargetCarId(c.id);
                          setActiveTab('mobil');
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-surface text-[12.5px]"
                      >
                        <span className="font-semibold text-on-bg truncate">{c.name}</span>
                        <span className="text-[11px] text-muted shrink-0">Unit mobil</span>
                      </button>
                    ))}
                    {searchResults.tabs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(t.id);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-surface text-[12.5px]"
                      >
                        <span className="font-semibold text-on-bg">{t.label}</span>
                        <span className="text-[11px] text-primary shrink-0">Menu</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Interactive Period Filter */}
            <div ref={periodBoxRef} className="relative">
              <button
                type="button"
                onClick={() => setPeriodOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-surface border border-outline text-on-surface text-[12px] hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined text-muted text-[15px]" aria-hidden="true">calendar_today</span>
                <span className="hidden sm:inline">{periodLabel}</span>
                <span className="material-symbols-outlined text-muted text-[15px]" aria-hidden="true">expand_more</span>
              </button>

              {periodOpen && (
                <div className="absolute right-0 mt-1.5 w-72 bg-bg border border-outline rounded-xl shadow-lg p-3 z-50 flex flex-col gap-2.5 text-[12px]">
                  <div className="font-semibold text-on-bg">Pilih Periode Statistik</div>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { id: '30d', label: '30 hari' },
                      { id: 'date', label: 'Tanggal' },
                      { id: 'month', label: 'Bulan' },
                      { id: 'year', label: 'Tahun' },
                      { id: 'range', label: 'Rentang' },
                      { id: 'all', label: 'Seluruhnya' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPeriod((p) => ({ ...p, mode: opt.id }))}
                        className={`h-8 px-2 rounded-lg border text-left font-medium transition-colors ${
                          period.mode === opt.id
                            ? 'bg-promo-bg border-primary text-primary'
                            : 'bg-surface border-outline text-on-surface hover:border-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {period.mode === 'date' && (
                    <input
                      type="date"
                      value={period.date}
                      onChange={(e) => setPeriod((p) => ({ ...p, date: e.target.value }))}
                      className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-bg"
                    />
                  )}
                  {period.mode === 'month' && (
                    <input
                      type="month"
                      value={period.month}
                      onChange={(e) => setPeriod((p) => ({ ...p, month: e.target.value }))}
                      className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-bg"
                    />
                  )}
                  {period.mode === 'year' && (
                    <input
                      type="number"
                      min="2020"
                      max="2099"
                      value={period.year}
                      onChange={(e) => setPeriod((p) => ({ ...p, year: e.target.value }))}
                      className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-on-bg"
                    />
                  )}
                  {period.mode === 'range' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="date"
                        value={period.start}
                        onChange={(e) => setPeriod((p) => ({ ...p, start: e.target.value }))}
                        className="h-8 px-2 rounded-lg border border-outline bg-surface text-on-bg text-[11px]"
                      />
                      <input
                        type="date"
                        value={period.end}
                        onChange={(e) => setPeriod((p) => ({ ...p, end: e.target.value }))}
                        className="h-8 px-2 rounded-lg border border-outline bg-surface text-on-bg text-[11px]"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setPeriodOpen(false)}
                    className="h-8 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-dark"
                  >
                    Terapkan
                  </button>
                </div>
              )}
            </div>

            <ThemeToggle className="w-8 h-8 rounded-lg bg-surface border border-outline text-on-surface flex items-center justify-center hover:border-primary transition-colors" />
            <div className="flex items-center gap-2 pl-1">
              {adminData.profile?.photo_url && (
                <img src={adminData.profile.photo_url} alt={adminData.profile.sales_name || 'Admin'} className="w-7 h-7 rounded-full object-cover border border-outline shrink-0" />
              )}
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-[12px] font-semibold text-on-bg">{adminData.profile?.sales_name || 'Admin'}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-surface border border-outline text-on-surface text-[12px] font-medium hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">logout</span>
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 bg-surface text-on-surface p-4 lg:p-5 flex flex-col gap-3 w-full">
          {toast && (
            <div
              role="status"
              className={`rounded-md px-gutter-md py-3 flex items-center justify-between gap-gutter-sm ${
                toast.type === 'error' ? 'bg-promo-bg text-on-promo border border-primary/30' : 'bg-whatsapp text-on-whatsapp'
              }`}
            >
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined" aria-hidden="true">
                  {toast.type === 'error' ? 'error' : 'check_circle'}
                </span>
                <span className="font-label text-label-lg">{toast.message}</span>
              </div>
              <button type="button" onClick={() => setToast(null)} aria-label="Tutup pemberitahuan" className="min-h-11 px-2">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
          )}

          <div key={activeTab} className="page-in flex flex-col gap-3">
          {activeTab === 'dashboard' && (
            <AdminDashboardTab
              cars={adminData.cars}
              carPhotos={adminData.carPhotos}
              events={adminData.events}
              leads={adminData.leads}
              sales={adminData.sales}
              monthlyTarget={adminData.profile?.monthly_target || 0}
              period={period}
              onJumpTab={setActiveTab}
              onSelectCar={(id) => {
                setTargetCarId(id);
                setActiveTab('mobil');
              }}
            />
          )}

          {activeTab === 'leads' && (
            <AdminLeadsSalesTab
              adminData={adminData}
              onSaved={loadAdminData}
              notify={notify}
            />
          )}

          {activeTab === 'mobil' && (
            <AdminCarsTab
              brands={adminData.brands}
              cars={adminData.cars}
              variants={adminData.variants}
              colors={adminData.colors}
              carPhotos={adminData.carPhotos}
              initialCarId={targetCarId}
              onSaved={loadAdminData}
              notify={notify}
            />
          )}

          {activeTab === 'galeri' && (
            <AdminContentTab
              gallery={adminData.gallery}
              testimonials={adminData.testimonials}
              benefits={adminData.benefits}
              faqs={adminData.faqs}
              creditDocs={adminData.creditDocs}
              creditSection={adminData.sections.find((s) => s.key === 'credit')}
              promos={adminData.promos}
              onSaved={loadAdminData}
              notify={notify}
            />
          )}

          {(activeTab === 'hero' || activeTab === 'bagian') && (
            <AdminSectionsTab
              sections={adminData.sections}
              profile={adminData.profile}
              cars={adminData.cars}
              view={activeTab}
              onSaved={loadAdminData}
              notify={notify}
            />
          )}

          {activeTab === 'profil' && (
            <AdminProfileTab
              profile={adminData.profile}
              onSaved={loadAdminData}
              notify={notify}
            />
          )}

          {activeTab === 'tampilan' && (
            <AdminThemeSeoTab
              profile={adminData.profile}
              onSaved={loadAdminData}
              notify={notify}
            />
          )}
          </div>
        </main>
      </div>
    </div>
  );
}
