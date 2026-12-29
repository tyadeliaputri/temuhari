import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/supabase';
import { HeroCalendarIllustration } from './CuteIllustrations';

interface AuthScreenProps {
  pendingJoinCode?: string | null;
}

const GoogleLogo: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.99-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.63l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75z"
    />
  </svg>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({ pendingJoinCode }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setGoogleLoading(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungkan ke Google. Pastikan Google Provider sudah diaktifkan di Supabase.'
      );
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        if (password.length < 6) {
          setError('Password minimal 6 karakter.');
          setLoading(false);
          return;
        }
        const res = await signUpWithEmail({
          name: name.trim() || email.split('@')[0],
          email,
          password,
        });
        if (res.needsConfirmation) {
          setInfo(
            'Akun berhasil dibuat. Periksa kotak masuk email kamu untuk konfirmasi, lalu silakan masuk.'
          );
          setMode('login');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat masuk.';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setError('Email atau password belum sesuai. Cek kembali ya.');
      } else if (msg.toLowerCase().includes('user already registered')) {
        setError('Email ini sudah terdaftar. Silakan pindah ke tab Masuk.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EAF0FF] via-[#F3F6FF] to-[#EEF4FB] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl rounded-[32px] bg-white shadow-[0_24px_65px_rgba(15,23,42,0.10)] border border-white overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Clean Brand Showcase */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#3B49DF] via-[#3542CE] to-[#2933AE] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute bottom-10 -left-10 w-28 h-28 rounded-full bg-white/8" />

          <div className="relative space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <Calendar className="w-5 h-5 text-[#FFC83D]" />
              </div>
              <div>
                <span className="font-display text-xl font-bold block leading-none">
                  TemuHari
                </span>
                <span className="text-[11px] text-white/70">
                  Kalender Pribadi & Bersama
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                Satu akun untuk semua perangkat.
              </h1>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Simpan kalender pribadimu dengan aman dan kelola jadwal grup bersama
                teman secara real-time dari HP maupun laptop.
              </p>
            </div>

            <div className="hidden lg:block py-2">
              <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 flex justify-center">
                <HeroCalendarIllustration theme="sky" isPersonal={false} />
              </div>
            </div>
          </div>

          <div className="relative space-y-2.5 pt-6 text-xs text-white/85">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#FFC83D] shrink-0" />
              <span>Sinkron otomatis antar HP dan laptop</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-[#FFC83D] shrink-0" />
              <span>Buat grup & undang teman pakai link atau kode</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#FFC83D] shrink-0" />
              <span>Ruang pribadi terkunci khusus untuk akunmu</span>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
          {pendingJoinCode && (
            <div className="mb-5 p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200/80 flex items-center gap-3 text-xs text-indigo-900">
              <span className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-indigo-600 shrink-0 shadow-2xs">
                <KeyRound className="w-4 h-4" />
              </span>
              <div>
                <p className="font-bold">Undangan Grup Terdeteksi</p>
                <p className="text-indigo-700 mt-0.5">
                  Masuk untuk langsung bergabung ke ruang{' '}
                  <span className="font-mono font-bold">{pendingJoinCode}</span>.
                </p>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Masuk ke TemuHari' : 'Buat Akun Baru'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {mode === 'login'
                ? 'Lanjutkan dengan akun Google atau email yang sudah terdaftar.'
                : 'Daftar singkat agar semua kalender tersimpan ke akunmu.'}
            </p>
          </div>

          {/* Primary Google Sign-in Button */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading || loading}
            className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 shadow-xs text-slate-800 font-semibold text-sm flex items-center justify-center gap-3 transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
          >
            <GoogleLogo />
            <span>
              {googleLoading
                ? 'Mengarahkan ke Google...'
                : 'Lanjutkan dengan Google'}
            </span>
          </button>

          {/* Divider */}
          <div className="relative my-5 flex items-center">
            <div className="flex-1 border-t border-slate-200" />
            <span className="px-3 text-[11px] font-medium text-slate-400">
              atau gunakan email
            </span>
            <div className="flex-1 border-t border-slate-200" />
          </div>

          {/* Mode Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 mb-4">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfo(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setInfo(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Panggilan
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Adelia"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-medium text-slate-800"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-medium text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-medium text-slate-800"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {info && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3 rounded-2xl bg-[#3B49DF] hover:bg-[#313EC7] text-white font-bold text-sm shadow-sm transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Memproses...'
                : mode === 'login'
                ? 'Masuk dengan Email'
                : 'Daftar & Masuk'}
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center mt-5">
            Autentikasi dikelola aman oleh Supabase Auth. Password tidak pernah disimpan
            dalam bentuk teks biasa.
          </p>
        </div>
      </div>
    </div>
  );
};
