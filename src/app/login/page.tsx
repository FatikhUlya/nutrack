'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Camera, CheckCircle2, ChartColumn, Eye, EyeOff, HardDrive, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginPage() {
  const router = useRouter();
  const { user, isConfigured, signIn, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace('/');
      return;
    }
    // Supabase error / confirmation tokens in the URL hash
    if (typeof window !== 'undefined' && window.location.hash) {
      const params = new URLSearchParams(window.location.hash.substring(1));
      const errorDesc = params.get('error_description');
      if (params.get('error_code') === 'otp_expired') {
        setErrorMsg('Tautan email sudah kedaluwarsa. Silakan minta tautan reset baru atau masuk kembali.');
      } else if (errorDesc) {
        setErrorMsg(decodeURIComponent(errorDesc.replace(/\+/g, ' ')));
      }
    }
  }, [user, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!email.trim() || !password.trim()) return setErrorMsg('Masukkan email dan kata sandi.');
    setIsSubmitting(true);
    try {
      const res = await signIn(email.trim(), password);
      if (res.error) setErrorMsg(res.error);
      else router.push('/');
    } catch (err: unknown) {
      setErrorMsg((err as Error)?.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!resetEmail.trim()) return setErrorMsg('Masukkan email Anda.');
    setIsSubmitting(true);
    try {
      const res = await resetPassword(resetEmail.trim());
      if (res.error) setErrorMsg(res.error);
      else setSuccessMsg(res.message || 'Tautan reset kata sandi telah dikirim ke email Anda.');
    } catch (err: unknown) {
      setErrorMsg((err as Error)?.message || 'Gagal mengirim tautan reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (forgot: boolean) => {
    setIsForgotMode(forgot);
    if (forgot) setResetEmail(email);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  return (
    <div className="ambient-strong grain flex min-h-[100dvh]">
      {/* Brand panel — desktop only */}
      <section className="relative hidden flex-1 flex-col justify-between p-12 lg:flex" aria-hidden>
        <Logo />
        <div className="max-w-lg">
          <span className="orb mb-8 block h-24 w-24 animate-breathe" />
          <h2 className="text-[3.25rem] font-extrabold leading-[1.05] tracking-tight text-ink">
            Makan lebih sadar,
            <br />
            <span className="text-ink-faint">satu catatan</span> setiap kali.
          </h2>
          <ul className="mt-10 space-y-4 text-body text-ink-soft">
            {[
              [Camera, 'Foto piring Anda — AI menghitung kalori dan makronya.'],
              [Sparkles, 'Target harian yang dihitung dari tubuh dan tujuan Anda.'],
              [ChartColumn, 'Lihat pola mingguan, bukan hanya angka hari ini.'],
            ].map(([Icon, text], i) => {
              const I = Icon as typeof Camera;
              return (
                <li key={i} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-primary shadow-card">
                    <I className="h-5 w-5" />
                  </span>
                  {text as string}
                </li>
              );
            })}
          </ul>
        </div>
        <p className="text-caption text-ink-muted">© NUTRACK</p>
      </section>

      {/* Form */}
      <main className="flex w-full flex-col items-center justify-center px-5 py-10 lg:w-[520px] lg:shrink-0 lg:bg-white/60 lg:backdrop-blur-xl">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo size="lg" />
          </div>

          <h1 className="text-h1 font-extrabold text-ink">{isForgotMode ? 'Reset kata sandi' : 'Selamat datang kembali'}</h1>
          <p className="mt-1 text-body text-ink-muted">
            {isForgotMode ? 'Kami akan mengirim tautan untuk membuat sandi baru.' : 'Masuk untuk melanjutkan catatan Anda.'}
          </p>

          <div className="mt-6 space-y-3" aria-live="polite">
            {errorMsg && (
              <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft p-3 text-caption text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {errorMsg}
              </p>
            )}
            {successMsg && (
              <p className="flex items-start gap-2 rounded-xl bg-success-soft p-3 text-caption text-success">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                {successMsg}
              </p>
            )}
          </div>

          {!isForgotMode ? (
            <form onSubmit={handleLogin} className="mt-4 space-y-4" noValidate>
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                leftIcon={<Mail />}
                autoComplete="email"
                required
              />
              <div>
                <Input
                  label="Kata sandi"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata sandi Anda"
                  leftIcon={<Lock />}
                  autoComplete="current-password"
                  required
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="rounded-full p-1.5 text-ink-muted hover:text-ink"
                      aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />
                <button type="button" onClick={() => switchMode(true)} className="mt-2 text-caption font-semibold text-primary hover:underline">
                  Lupa kata sandi?
                </button>
              </div>
              <Button type="submit" size="lg" fullWidth isLoading={isSubmitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Masuk
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4" noValidate>
              <Input
                label="Email terdaftar"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="nama@email.com"
                leftIcon={<Mail />}
                autoComplete="email"
                required
              />
              <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
                Kirim tautan reset
              </Button>
              <Button variant="ghost" fullWidth onClick={() => switchMode(false)}>
                Kembali ke halaman masuk
              </Button>
            </form>
          )}

          <div className="mt-8 rounded-2xl bg-white/70 p-4 text-caption text-ink-soft shadow-card">
            <p className="font-bold text-ink">Belum punya akun?</p>
            Akun dibuat oleh admin. Hubungi admin Anda untuk mendapatkan akses.
          </div>

          {!isConfigured && (
            <p className="mt-4 flex items-center gap-2 text-label text-ink-muted">
              <HardDrive className="h-3.5 w-3.5" />
              Mode lokal — data hanya tersimpan di perangkat ini.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
