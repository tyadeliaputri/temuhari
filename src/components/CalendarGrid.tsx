import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Activity, SpaceMember, ThemeId } from '../types';
import { formatDateISO } from '../data/presets';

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

const WEEKDAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

interface CalendarGridProps {
  theme: ThemeId;
  viewYear: number;
  viewMonth: number;
  selectedDate: string;
  activities: Activity[];
  members: SpaceMember[];
  onSelectDate: (iso: string) => void;
  onDoubleClickDate: (iso: string) => void;
  onChangeMonth: (year: number, month: number) => void;
  onJumpToday: () => void;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  theme,
  viewYear,
  viewMonth,
  selectedDate,
  activities,
  members,
  onSelectDate,
  onDoubleClickDate,
  onChangeMonth,
  onJumpToday,
}) => {
  const todayISO = formatDateISO(new Date());

  const memberColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) map.set(m.id, m.color);
    map.set('everyone', '#10B981');
    return map;
  }, [members]);

  const byDate = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const act of activities) {
      const list = map.get(act.date) ?? [];
      list.push(act);
      map.set(act.date, list);
    }
    return map;
  }, [activities]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const list: Array<{
      iso: string;
      day: number;
      inCurrentMonth: boolean;
      colIndex: number;
    }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      list.push({
        iso: formatDateISO(d),
        day: d.getDate(),
        inCurrentMonth: false,
        colIndex: (d.getDay() + 6) % 7,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      list.push({
        iso: formatDateISO(d),
        day,
        inCurrentMonth: true,
        colIndex: (d.getDay() + 6) % 7,
      });
    }

    const targetLen = list.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (list.length < targetLen) {
      const d = new Date(viewYear, viewMonth + 1, nextDay++);
      list.push({
        iso: formatDateISO(d),
        day: d.getDate(),
        inCurrentMonth: false,
        colIndex: (d.getDay() + 6) % 7,
      });
    }

    return list;
  }, [viewYear, viewMonth]);

  const selectedCol = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    if (!y || !m || !d) return -1;
    const dt = new Date(y, m - 1, d);
    return (dt.getDay() + 6) % 7;
  }, [selectedDate]);

  const quickStrip = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const center = new Date(y, m - 1, d);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(center);
      dt.setDate(center.getDate() + (i - 3));
      const iso = formatDateISO(dt);
      const count = byDate.get(iso)?.length ?? 0;
      return {
        iso,
        day: dt.getDate(),
        weekday: WEEKDAYS_ID[(dt.getDay() + 6) % 7],
        count,
      };
    });
  }, [selectedDate, byDate]);

  const handlePrev = () => {
    if (viewMonth === 0) onChangeMonth(viewYear - 1, 11);
    else onChangeMonth(viewYear, viewMonth - 1);
  };

  const handleNext = () => {
    if (viewMonth === 11) onChangeMonth(viewYear + 1, 0);
    else onChangeMonth(viewYear, viewMonth + 1);
  };

  const years = Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - 2 + i);
  const isSky = theme === 'sky';

  return (
    <div
      className={`rounded-[26px] border p-4 sm:p-5 transition-colors ${
        isSky
          ? 'bg-white border-indigo-100/80 shadow-[0_10px_30px_rgba(59,73,223,0.06)]'
          : 'bg-white border-[#E9E2D5] shadow-[0_10px_28px_rgba(120,80,50,0.05)]'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2
            className={`font-display text-2xl font-bold tracking-tight ${
              isSky ? 'text-slate-900' : 'text-[#2D241E]'
            }`}
          >
            {MONTHS_ID[viewMonth]} {viewYear}
          </h2>
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Pilih bulan"
              value={viewMonth}
              onChange={(e) => onChangeMonth(viewYear, Number(e.target.value))}
              className={`text-xs font-semibold rounded-xl px-2.5 py-1.5 border cursor-pointer outline-none transition ${
                isSky
                  ? 'bg-indigo-50/70 border-indigo-100 text-indigo-800 hover:bg-indigo-100/70'
                  : 'bg-[#FAF6F0] border-[#E7DEC8] text-[#5C4638] hover:bg-[#F3ECE0]'
              }`}
            >
              {MONTHS_ID.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {mName}
                </option>
              ))}
            </select>
            <select
              aria-label="Pilih tahun"
              value={viewYear}
              onChange={(e) => onChangeMonth(Number(e.target.value), viewMonth)}
              className={`text-xs font-semibold rounded-xl px-2.5 py-1.5 border cursor-pointer outline-none transition ${
                isSky
                  ? 'bg-indigo-50/70 border-indigo-100 text-indigo-800 hover:bg-indigo-100/70'
                  : 'bg-[#FAF6F0] border-[#E7DEC8] text-[#5C4638] hover:bg-[#F3ECE0]'
              }`}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onJumpToday}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition active:scale-95 cursor-pointer ${
              isSky
                ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                : 'bg-[#FAF6F0] border-[#E5DCCD] text-[#6B4E3D] hover:bg-[#F1E8DA]'
            }`}
          >
            Hari ini
          </button>
          <div
            className={`flex items-center rounded-xl border overflow-hidden ${
              isSky ? 'border-slate-200 bg-white' : 'border-[#E5DCCD] bg-white'
            }`}
          >
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Bulan sebelumnya"
              className="p-1.5 hover:bg-slate-100 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Bulan berikutnya"
              className="p-1.5 hover:bg-slate-100 transition border-l border-slate-200 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick 7-Day Pill Strip */}
      <div className="grid grid-cols-7 gap-1.5 mb-4">
        {quickStrip.map((item) => {
          const isSelected = item.iso === selectedDate;
          return (
            <button
              key={item.iso}
              type="button"
              onClick={() => onSelectDate(item.iso)}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all duration-200 cursor-pointer ${
                isSelected
                  ? isSky
                    ? 'bg-[#FFC83D] text-slate-900 shadow-[0_8px_18px_rgba(255,200,61,0.45)] -translate-y-0.5 scale-[1.03]'
                    : 'bg-[#9C4A2F] text-white shadow-[0_8px_18px_rgba(156,74,47,0.32)] -translate-y-0.5 scale-[1.03]'
                  : isSky
                  ? 'bg-[#F4F7FF] text-slate-600 hover:bg-indigo-100/70'
                  : 'bg-[#F8F4EC] text-[#6A5A4E] hover:bg-[#EFE7DA]'
              }`}
            >
              <span
                className={`text-[10px] font-semibold uppercase tracking-wide ${
                  isSelected
                    ? isSky
                      ? 'text-slate-800/80'
                      : 'text-white/80'
                    : 'text-slate-400'
                }`}
              >
                {item.weekday}
              </span>
              <span className="text-sm font-extrabold leading-tight mt-0.5">
                {item.day}
              </span>
              {item.count > 0 && (
                <span
                  className={`mt-1 w-1.5 h-1.5 rounded-full ${
                    isSelected
                      ? isSky
                        ? 'bg-slate-900'
                        : 'bg-[#FFC83D]'
                      : isSky
                      ? 'bg-[#3B49DF]'
                      : 'bg-[#658354]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Weekdays */}
      <div className="grid grid-cols-7 gap-1 mb-1.5">
        {WEEKDAYS_ID.map((dayLabel, idx) => {
          const isWeekend = idx >= 5;
          const isSelectedWeekday = idx === selectedCol;
          return (
            <div
              key={dayLabel}
              className={`text-center text-xs font-bold py-1.5 rounded-xl transition-colors ${
                isSelectedWeekday
                  ? isSky
                    ? 'bg-indigo-50 text-[#3B49DF]'
                    : 'bg-[#F4EFE4] text-[#9C4A2F]'
                  : isWeekend
                  ? 'text-rose-500'
                  : 'text-slate-500'
              }`}
            >
              {dayLabel}
            </div>
          );
        })}
      </div>

      {/* Monthly Grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const dayItems = byDate.get(cell.iso) ?? [];
          const hasDone = dayItems.some((a) => a.done);
          const hasPending = dayItems.some((a) => !a.done);
          const isToday = cell.iso === todayISO;
          const isSelected = cell.iso === selectedDate;
          const isSelectedCol = cell.colIndex === selectedCol;

          const uniqueColors = Array.from(
            new Set(
              dayItems.map(
                (a) => memberColorMap.get(a.member_id) ?? (isSky ? '#3B49DF' : '#9C4A2F')
              )
            )
          ).slice(0, 3);

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso)}
              onDoubleClick={() => onDoubleClickDate(cell.iso)}
              title="Klik untuk pilih tanggal, klik 2x untuk langsung tambah kegiatan"
              className={`group relative h-14 sm:h-16 rounded-2xl p-1.5 flex flex-col items-center justify-between transition-all duration-150 cursor-pointer border ${
                isSelected
                  ? isSky
                    ? 'bg-[#3B49DF] text-white border-[#3B49DF] shadow-[0_8px_20px_rgba(59,73,223,0.32)] scale-[1.03] z-10'
                    : 'bg-[#9C4A2F] text-white border-[#9C4A2F] shadow-[0_8px_20px_rgba(156,74,47,0.28)] scale-[1.03] z-10'
                  : isToday
                  ? isSky
                    ? 'bg-amber-50/90 border-amber-300 text-slate-900 hover:bg-amber-100/80'
                    : 'bg-[#FBF0E8] border-[#D98B6C] text-[#2D241E] hover:bg-[#F6E2D5]'
                  : isSelectedCol
                  ? isSky
                    ? 'bg-indigo-50/45 border-transparent hover:bg-indigo-50'
                    : 'bg-[#FAF6EE] border-transparent hover:bg-[#F2EAE0]'
                  : 'bg-transparent border-transparent hover:bg-slate-50'
              } ${!cell.inCurrentMonth && !isSelected ? 'opacity-40' : ''}`}
            >
              <span
                className={`w-7 h-7 flex items-center justify-center rounded-full text-xs sm:text-sm font-bold transition ${
                  isSelected
                    ? 'text-white'
                    : isToday
                    ? isSky
                      ? 'bg-[#FFC83D] text-slate-900'
                      : 'bg-[#9C4A2F] text-white'
                    : cell.colIndex >= 5
                    ? 'text-rose-500'
                    : 'text-slate-700'
                }`}
              >
                {cell.day}
              </span>

              <div className="flex items-center justify-center gap-1 min-h-[10px]">
                {dayItems.length > 0 && (
                  <>
                    {uniqueColors.map((col, idx) => (
                      <span
                        key={idx}
                        className="w-1.5 h-1.5 rounded-full transition-transform group-hover:scale-125"
                        style={{
                          backgroundColor: isSelected
                            ? idx === 0
                              ? '#FFC83D'
                              : '#FFFFFF'
                            : col,
                        }}
                      />
                    ))}
                    {hasDone && !hasPending && (
                      <span
                        className={`text-[9px] font-extrabold leading-none ${
                          isSelected ? 'text-emerald-200' : 'text-emerald-600'
                        }`}
                      >
                        ✓
                      </span>
                    )}
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
        <div className="flex items-center gap-3.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Terlaksana (✓)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: isSky ? '#3B49DF' : '#9C4A2F' }}
            />
            Ada agenda
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFC83D] inline-block" />
            Hari ini
          </span>
        </div>
        <span className="text-slate-400 hidden sm:inline">
          Tips: klik 2x tanggal untuk langsung tambah kegiatan
        </span>
      </div>
    </div>
  );
};
