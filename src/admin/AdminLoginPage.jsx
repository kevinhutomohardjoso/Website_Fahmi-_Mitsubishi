import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ThemeToggle } from '../components/Icons';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const { data: adminRow } = await supabase
          .from('admins')
          .select('user_id')
          .eq('user_id', data.session.user.id)
          .maybeSingle();
        if (adminRow) navigate('/admin', { replace: true });
      }
    });
    supabase
      .from('profile')
      .select('sales_name, photo_url, dealer_name, socials')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setProfile(data);
      });
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Koneksi Supabase belum diatur di file .env.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) throw authErr;

      const { data: adminRow, error: adminErr } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', authData.user.id)
        .maybeSingle();

      if (adminErr || !adminRow) {
        await supabase.auth.signOut();
        throw new Error('Akun ini tidak terdaftar sebagai admin katalog.');
      }

      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err?.message || 'Email atau kata sandi belum benar.');
    } finally {
      setSubmitting(false);
    }
  };

  const initial = (profile?.sales_name || 'A').trim().charAt(0).toUpperCase();
  const loginCfg = profile?.socials || {};
  const showRightPanel = loginCfg.login_show_illustration !== false;

  return (
    <div className="relative min-h-screen bg-surface text-on-surface font-body overflow-x-hidden flex items-center justify-center p-page-margin">
      <ThemeToggle className="fixed top-4 right-4 z-20 inline-flex items-center justify-center w-11 h-11 rounded-full bg-bg text-on-bg border border-outline hover:border-primary transition-colors shadow-sm" />

      {/* Subtle automotive geometric background ornaments */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/10 -skew-x-12 rounded-3xl" />
        <div className="absolute top-0 right-16 w-24 h-full bg-primary/5 -skew-x-12" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 bg-text/5 -skew-x-12 rounded-3xl" />
        <div className="absolute bottom-10 left-10 hidden sm:flex items-center gap-2 text-muted/30">
          <span className="w-12 h-0.5 bg-primary/30" />
          <span className="font-caption text-caption-sm tracking-widest uppercase">Dealer Katalog</span>
        </div>
      </div>

      <main className="relative z-10 w-full max-w-4xl">
        <section className={`w-full bg-bg border border-outline rounded-2xl shadow-md overflow-hidden grid grid-cols-1 ${showRightPanel ? 'md:grid-cols-2' : 'max-w-md mx-auto'}`}>
          {/* Left Form Column */}
          <div className="p-gutter-lg sm:p-10 md:p-12 flex flex-col justify-center gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-bg text-balance">
                {loginCfg.login_title || 'Selamat datang kembali'}
              </h1>
              <p className="font-body text-caption-md text-muted text-balance">
                {loginCfg.login_subtitle || 'Silakan masukkan email dan kata sandi akun admin Anda.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-promo-bg border border-primary/25 px-gutter-md py-3 text-on-promo font-caption text-caption-md flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined shrink-0" aria-hidden="true">
                  error
                </span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md pt-2">
              <label className="relative flex items-center">
                <span className="sr-only">Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@dealer-resmi.id"
                  className="w-full min-h-11 pl-5 pr-12 py-2.5 rounded-full border border-outline bg-surface text-on-bg font-body text-body-md placeholder:text-muted focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <span className="material-symbols-outlined text-muted absolute right-4 pointer-events-none" aria-hidden="true">
                  alternate_email
                </span>
              </label>

              <label className="relative flex items-center">
                <span className="sr-only">Kata sandi</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full min-h-11 pl-5 pr-12 py-2.5 rounded-full border border-outline bg-surface text-on-bg font-body text-body-md placeholder:text-muted focus:bg-bg focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                  className="absolute right-1.5 w-11 h-11 inline-flex items-center justify-center text-muted hover:text-on-bg rounded-full"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-11 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary-dark transition-colors duration-state-change inline-flex items-center justify-center mt-1 disabled:opacity-60"
              >
                {submitting ? 'Memproses...' : 'Masuk'}
              </button>
            </form>

            <div className="pt-gutter-sm text-center">
              <p className="font-caption text-caption-sm text-muted">
                Bukan pengelola katalog?
                <Link to="/" className="font-label text-primary-dark hover:underline ml-1">
                  Kembali ke web publik
                </Link>
              </p>
            </div>
          </div>

          {/* Right Brand / Sales Card Column */}
          {showRightPanel && (
          <div className="hidden md:flex flex-col justify-between bg-bg p-4">
            <div className="relative rounded-xl overflow-hidden bg-surface flex-1 flex flex-col justify-between p-6 border border-outline">
              <div className="flex items-center gap-gutter-xs bg-bg/90 backdrop-blur-sm px-3 py-1.5 rounded-full border border-outline w-fit">
                <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center font-display text-caption-md">
                  {initial}
                </span>
                <span className="font-title text-caption-md text-on-bg">{loginCfg.login_badge || 'Admin Katalog'}</span>
              </div>

              <div className="my-auto flex flex-col items-center text-center gap-gutter-md py-6">
                {profile?.photo_url ? (
                  <img
                    src={profile.photo_url}
                    alt={profile.sales_name || 'Admin'}
                    className="w-24 h-24 rounded-full object-cover border-2 border-primary"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-display-lg" aria-hidden="true">
                      directions_car
                    </span>
                  </div>
                )}
                <div className="flex flex-col gap-1">
                  <span className="font-title text-title-lg text-on-bg">
                    {profile?.sales_name || 'Panel Pengelola Katalog'}
                  </span>
                  <span className="font-caption text-caption-md text-muted">
                    {profile?.dealer_name || 'Kelola unit, harga OTR, foto, dan galeri dari HP'}
                  </span>
                </div>
              </div>

              <div className="text-center font-caption text-caption-sm text-muted">
                Akses terlindungi Supabase Auth &amp; RLS
              </div>
            </div>
          </div>
          )}
        </section>
      </main>
    </div>
  );
}
