import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CalendarDays,
  Check,
  Clock,
  Pencil,
  Plus,
  ThumbsUp,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Activity, CalendarSpace, SpaceMember, ThemeId } from '../types';
import { getCategoryById, getColorMeta } from '../data/presets';
import { EmptyDayIllustration, MemberAvatar, SpaceIcon } from './CuteIllustrations';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_FULL_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

function formatIndoDate(iso: string): { weekday: string; full: string } {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    weekday: DAYS_FULL_ID[dt.getDay()],
    full: `${d} ${MONTHS_ID[m - 1]} ${y}`,
  };
}

interface DayPanelProps {
  theme: ThemeId;
  activeSpace: CalendarSpace;
  members: SpaceMember[];
  activeMemberId: string;
  selectedDate: string;
  dayActivities: Activity[];
  monthActivities: Activity[];
  monthLabel: string;
  onChangeActiveMember: (id: string) => void;
  onOpenInvite: () => void;
  onToggleDone: (activity: Activity) => void;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onAddNew: () => void;
  onCheer: () => void;
}

export const DayPanel: React.FC<DayPanelProps> = ({
  theme,
  activeSpace,
  members,
  activeMemberId,
  selectedDate,
  dayActivities,
  monthActivities,
  monthLabel,
  onChangeActiveMember,
  onOpenInvite,
  onToggleDone,
  onEdit,
  onDelete,
  onAddNew,
  onCheer,
}) => {
  const [floatingCheers, setFloatingCheers] = useState<number[]>([]);
  const isSky = theme === 'sky';
  const dateInfo = formatIndoDate(selectedDate);

  const activeMember = members.find((m) => m.id === activeMemberId) ?? members[0];
  const dayDone = dayActivities.filter((a) => a.done).length;
  const monthDone = monthActivities.filter((a) => a.done).length;
  const monthTotal = monthActivities.length;
  const monthPct = monthTotal === 0 ? 0 : Math.round((monthDone / monthTotal) * 100);

  const handleCheck = (act: Activity) => {
    const willBeDone = !act.done;
    onToggleDone(act);
    if (willBeDone) {
      confetti({
        particleCount: 36,
        spread: 58,
        origin: { x: 0.78, y: 0.5 },
        colors: ['#FFC83D', '#3B49DF', '#10B981', '#0EA5E9'],
      });
    }
  };

  const handleCheerClick = () => {
    onCheer();
    const id = Date.now() + Math.random();
    setFloatingCheers((prev) => [...prev, id]);
    setTimeout(() => {
      setFloatingCheers((prev) => prev.filter((item) => item !== id));
    }, 850);
  };

  const progressQuote =
    monthPct === 100 && monthTotal > 0
      ? 'Semua agenda bulan ini sudah selesai.'
      : monthPct >= 60
      ? 'Progres sangat baik, sedikit lagi tuntas.'
      : monthPct >= 30
      ? 'Progres stabil, lanjutkan secara konsisten.'
      : 'Mulai selesaikan agenda satu per satu hari ini.';

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Main Vibrant Schedule Card */}
      <div
        className={`relative rounded-[28px] p-5 text-white overflow-hidden transition-colors shadow-xl ${
          isSky
            ? 'bg-gradient-to-br from-[#3B49DF] via-[#3542CE] to-[#2933AE] shadow-indigo-500/20'
            : 'bg-gradient-to-br from-[#8C4A32] via-[#7E402A] to-[#6B3420] shadow-orange-900/15'
        }`}
      >
        <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10 blur-sm" />
        <div className="pointer-events-none absolute bottom-12 -left-8 w-24 h-24 rounded-full bg-white/8" />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-2 mb-3.5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/75">
              <CalendarDays className="w-3.5 h-3.5 text-[#FFC83D]" />
              Daftar Kegiatan • {dateInfo.weekday}
            </span>
            <h3 className="font-display text-2xl font-bold leading-snug mt-0.5">
              {dateInfo.full}
            </h3>
          </div>
          <div className="px-3 py-1.5 rounded-2xl bg-[#FFC83D] text-slate-900 text-xs font-bold shadow-sm shrink-0">
            {dayDone}/{dayActivities.length}
          </div>
        </div>

        {/* Active Member / Invite Bar */}
        <div className="relative bg-white/12 backdrop-blur-sm rounded-2xl p-2.5 mb-3.5 flex items-center justify-between gap-2">
          <div className="text-[11px] leading-tight min-w-0">
            <span className="text-white/70 block">
              {members.length > 1 ? 'Aktif sebagai:' : 'Pemilik ruang:'}
            </span>
            <span className="font-semibold text-white truncate block">
              {activeMember?.name ?? 'Saya'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {members.slice(0, 4).map((m) => {
              const isCurrent = m.id === activeMember?.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeActiveMember(m.id)}
                  title={`Aktif sebagai ${m.name}`}
                  className={`relative rounded-full transition-all cursor-pointer ${
                    isCurrent
                      ? 'ring-2 ring-[#FFC83D] scale-110 z-10'
                      : 'opacity-75 hover:opacity-100 hover:scale-105'
                  }`}
                >
                  <MemberAvatar style={m.avatar} color={m.color} name={m.name} size={30} />
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenInvite}
              title="Undang atau tambah anggota"
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative border-t border-dashed border-white/25 my-3" />

        {/* Activity List */}
        <div className="relative space-y-2.5 max-h-[400px] overflow-y-auto py-0.5 pr-1">
          {dayActivities.length === 0 ? (
            <div className="py-6 text-center">
              <EmptyDayIllustration />
              <p className="text-sm font-semibold text-white mt-2.5">
                Belum ada kegiatan di tanggal ini
              </p>
              <p className="text-xs text-white/70 mt-1">
                Tambahkan jadwal baru agar rencanamu lebih terstruktur.
              </p>
            </div>
          ) : (
            dayActivities.map((act) => {
              const isEveryone = act.member_id === 'everyone';
              const owner = members.find((m) => m.id === act.member_id);
              const colorMeta = getColorMeta(
                isEveryone ? '#10B981' : owner?.color ?? '#3B49DF'
              );
              const cat = getCategoryById(act.category);

              return (
                <div
                  key={act.id}
                  className={`group rounded-2xl p-3 transition-all duration-200 animate-pop-in ${
                    act.done
                      ? 'bg-white/85 text-slate-600'
                      : 'bg-white text-slate-800 shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCheck(act)}
                      aria-label={act.done ? 'Batalkan centang' : 'Tandai selesai'}
                      className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-75 ${
                        act.done
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'border-2 border-slate-300 hover:border-indigo-500 bg-white'
                      }`}
                    >
                      {act.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cat.bg} ${cat.text}`}
                        >
                          <SpaceIcon icon={cat.icon} className="w-2.5 h-2.5" />
                          {cat.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                          <Clock className="w-2.5 h-2.5" />
                          {act.time || '09:00'}
                        </span>
                      </div>

                      <p
                        className={`text-sm font-semibold leading-snug break-words ${
                          act.done ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {act.title}
                      </p>

                      {act.note && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                          {act.note}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 mt-2">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: colorMeta.soft,
                            color: colorMeta.text,
                          }}
                        >
                          <MemberAvatar
                            style={isEveryone ? 'group' : owner?.avatar ?? 'initials'}
                            color={colorMeta.hex}
                            name={isEveryone ? 'Semua' : owner?.name}
                            size={16}
                          />
                          {isEveryone ? 'Semua Anggota' : owner?.name ?? 'Anggota'}
                        </span>

                        <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => onEdit(act)}
                            aria-label="Edit kegiatan"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(act)}
                            aria-label="Hapus kegiatan"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Yellow CTA */}
        <button
          type="button"
          onClick={onAddNew}
          className="relative mt-4 w-full py-3 px-4 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(255,200,61,0.35)] transition-all active:scale-[0.98] cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.6]" />
          Tambah Kegiatan Baru
        </button>
      </div>

      {/* Progres Bulanan Card */}
      <div
        className={`rounded-[26px] border p-4 sm:p-5 transition-colors ${
          isSky
            ? 'bg-white border-indigo-100/80 shadow-[0_10px_28px_rgba(59,73,223,0.06)]'
            : 'bg-white border-[#E9E2D5] shadow-[0_10px_28px_rgba(120,80,50,0.05)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h4 className="font-display text-lg font-bold text-slate-900">
              Progres Bulanan
            </h4>
            <p className="text-xs text-slate-500 font-medium">{monthLabel}</p>
          </div>
          <span
            className={`font-display text-3xl font-bold ${
              isSky ? 'text-[#3B49DF]' : 'text-[#5F7A52]'
            }`}
          >
            {monthPct}%
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mb-2.5">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isSky
                ? 'bg-gradient-to-r from-[#3B49DF] via-[#5B68F6] to-[#FFC83D]'
                : 'bg-gradient-to-r from-[#5F7A52] to-[#8EA879]'
            }`}
            style={{ width: `${monthPct}%` }}
          />
        </div>

        <p className="text-xs text-slate-600 font-medium">
          <strong className="text-slate-900">{monthDone}</strong> dari{' '}
          <strong className="text-slate-900">{monthTotal}</strong> kegiatan terlaksana
        </p>
        <p className="text-[11px] text-slate-500 mt-1">{progressQuote}</p>

        {/* Clean Appreciation Button */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="text-xs text-slate-500">
            <span className="font-semibold text-slate-800">{activeSpace.cheers}</span>{' '}
            apresiasi terkirim
          </div>

          <div className="relative">
            {floatingCheers.map((fid) => (
              <span
                key={fid}
                className="pointer-events-none absolute -top-2 right-4 text-xs font-bold text-indigo-600 animate-cheer select-none"
              >
                +1
              </span>
            ))}
            <button
              type="button"
              onClick={handleCheerClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-semibold transition active:scale-95 cursor-pointer"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              Beri Apresiasi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
