import React from 'react';
import { CheckCircle2, Cloud, Copy, Database, Rocket, X } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface SupabaseGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const SQL_SNIPPET = `create table if not exists public.spaces (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  name text not null,
  emoji text not null default 'calendar',
  description text not null default '',
  is_personal boolean not null default true,
  target_title text not null default 'Target Bulan Ini',
  target_date text not null default '',
  cheers integer not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.space_members (
  id uuid default gen_random_uuid() primary key,
  space_id uuid not null references public.spaces(id) on delete cascade,
  name text not null,
  avatar text not null default 'initials',
  color text not null default '#3B49DF',
  role text default 'Anggota',
  created_at timestamptz default now()
);

create table if not exists public.activities (
  id uuid default gen_random_uuid() primary key,
  space_id uuid not null references public.spaces(id) on delete cascade,
  title text not null,
  date text not null,
  time text default '09:00',
  member_id text not null,
  category text not null default 'target',
  note text,
  done boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists public.milestones (
  id uuid default gen_random_uuid() primary key,
  space_id uuid not null references public.spaces(id) on delete cascade,
  label text not null,
  emoji text not null default 'target',
  description text not null default '',
  completed_by jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz default now()
);

alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.activities enable row level security;
alter table public.milestones enable row level security;

create policy "Akses bebas spaces TemuHari" on public.spaces for all using (true) with check (true);
create policy "Akses bebas members TemuHari" on public.space_members for all using (true) with check (true);
create policy "Akses bebas activities TemuHari" on public.activities for all using (true) with check (true);
create policy "Akses bebas milestones TemuHari" on public.milestones for all using (true) with check (true);

alter publication supabase_realtime add table public.spaces;
alter publication supabase_realtime add table public.space_members;
alter publication supabase_realtime add table public.activities;
alter publication supabase_realtime add table public.milestones;`;

export const SupabaseGuideModal: React.FC<SupabaseGuideModalProps> = ({
  open,
  onClose,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(SQL_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[30px] bg-white shadow-2xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-[#3B49DF] to-[#5865F2] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-[#FFC83D]" />
            <h3 className="font-display text-xl font-bold">
              Sinkronisasi Real-Time TemuHari
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-sm text-slate-700">
          <div
            className={`rounded-2xl p-3.5 flex items-center gap-3 border ${
              isSupabaseConfigured
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <CheckCircle2
              className={`w-5 h-5 shrink-0 ${
                isSupabaseConfigured ? 'text-emerald-600' : 'text-amber-600'
              }`}
            />
            <div className="text-xs leading-relaxed">
              {isSupabaseConfigured ? (
                <>
                  <strong>Terhubung ke Supabase Realtime!</strong> Setiap ruang,
                  anggota, kegiatan, dan target langsung tersinkronisasi otomatis ke
                  semua teman di grup.
                </>
              ) : (
                <>
                  <strong>Saat ini di Mode Lokal (Browser).</strong> Kamu bisa pakai
                  untuk kalender pribadi & coba buat grup langsung di sini. Hubungkan
                  Supabase agar link undangan bisa dipakai bareng lintas HP & laptop!
                </>
              )}
            </div>
          </div>

          <div className="space-y-3 text-xs leading-relaxed">
            <div className="flex gap-2.5">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-indigo-600" />
                  Buat proyek gratis di supabase.com & jalankan SQL ini
                </p>
                <p className="text-slate-500 mt-0.5">
                  Masuk ke <strong>SQL Editor</strong> di Supabase, tempel kode di
                  bawah (juga tersedia di <code>supabase-schema.sql</code>), lalu klik{' '}
                  <strong>Run</strong>:
                </p>
              </div>
            </div>

            <div className="relative rounded-2xl bg-slate-900 text-slate-100 p-3.5 font-mono text-[10.5px] max-h-52 overflow-auto">
              <button
                type="button"
                onClick={handleCopy}
                className="sticky top-0 float-right inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-sans font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                {copied ? 'Tersalin!' : 'Salin SQL'}
              </button>
              <pre className="whitespace-pre-wrap">{SQL_SNIPPET}</pre>
            </div>

            <div className="flex gap-2.5">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <p className="font-bold text-slate-900">
                  Isi kunci API ke <code>.env.local</code>
                </p>
                <p className="text-slate-500 mt-0.5">
                  Di Supabase buka <strong>Project Settings → API</strong>, salin{' '}
                  <code>Project URL</code> dan <code>anon public key</code> ke{' '}
                  <code>.env.local</code>.
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Rocket className="w-3.5 h-3.5 text-indigo-600" />
                  Deploy gratis ke Vercel & bagikan link undangan grup!
                </p>
                <p className="text-slate-500 mt-0.5">
                  Masukkan <code>VITE_SUPABASE_URL</code> dan{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> di Vercel Environment Variables,
                  lalu klik Deploy. Setiap teman yang buka link undangan langsung bisa
                  gabung & edit bareng secara real-time!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
