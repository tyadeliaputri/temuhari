import React, { useEffect, useState } from 'react';
import { Calendar, Clock, FileText, Tag, X } from 'lucide-react';
import { Activity, CategoryId, SpaceMember, ThemeId } from '../types';
import { CATEGORIES, getColorMeta, TIME_SLOTS } from '../data/presets';
import { MemberAvatar, SpaceIcon } from './CuteIllustrations';

interface ActivityModalProps {
  open: boolean;
  theme: ThemeId;
  spaceId: string;
  members: SpaceMember[];
  initialDate: string;
  defaultMemberId: string;
  editingActivity: Activity | null;
  onClose: () => void;
  onSubmit: (data: Omit<Activity, 'id' | 'created_at'>) => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  open,
  theme,
  spaceId,
  members,
  initialDate,
  defaultMemberId,
  editingActivity,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState('10:00');
  const [memberId, setMemberId] = useState<string>(defaultMemberId);
  const [category, setCategory] = useState<CategoryId>('target');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      if (editingActivity) {
        setTitle(editingActivity.title);
        setDate(editingActivity.date);
        setTime(editingActivity.time || '10:00');
        setMemberId(editingActivity.member_id);
        setCategory(editingActivity.category);
        setNote(editingActivity.note ?? '');
      } else {
        setTitle('');
        setDate(initialDate);
        setTime('10:00');
        setMemberId(defaultMemberId || members[0]?.id || 'everyone');
        setCategory('target');
        setNote('');
      }
    }
  }, [open, editingActivity, initialDate, defaultMemberId, members]);

  if (!open) return null;
  const isSky = theme === 'sky';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      space_id: spaceId,
      title: title.trim(),
      date,
      time,
      member_id: memberId,
      category,
      note: note.trim() || undefined,
      done: editingActivity ? editingActivity.done : false,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[28px] bg-white shadow-2xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`px-6 py-4 text-white flex items-center justify-between ${
            isSky
              ? 'bg-gradient-to-r from-[#3B49DF] to-[#5865F2]'
              : 'bg-gradient-to-r from-[#8C4A32] to-[#A65A3E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#FFC83D]" />
            <h3 className="font-display text-lg font-bold">
              {editingActivity ? 'Edit Kegiatan' : 'Tambah Kegiatan Baru'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Judul Kegiatan
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Bimbingan dosen, rapat proyek, olahraga sore..."
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-medium text-slate-800 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                Tanggal
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 outline-none text-sm font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                Waktu
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 outline-none text-sm font-medium text-slate-800"
              />
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-slate-400 mb-1.5">
              Pilih jam cepat:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TIME_SLOTS.map((slot) => {
                const active = time === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTime(slot)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                      active
                        ? isSky
                          ? 'bg-[#3B49DF] text-white shadow-xs'
                          : 'bg-[#8C4A32] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          {members.length > 1 && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Penanggung Jawab
              </label>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const selected = memberId === m.id;
                  const meta = getColorMeta(m.color);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMemberId(m.id)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 transition cursor-pointer ${
                        selected
                          ? 'shadow-xs'
                          : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100'
                      }`}
                      style={
                        selected
                          ? { borderColor: meta.hex, backgroundColor: meta.soft }
                          : undefined
                      }
                    >
                      <MemberAvatar style={m.avatar} color={m.color} name={m.name} size={22} />
                      <span
                        className="text-xs font-semibold"
                        style={{ color: selected ? meta.text : '#334155' }}
                      >
                        {m.name}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setMemberId('everyone')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 transition cursor-pointer ${
                    memberId === 'everyone'
                      ? 'border-emerald-500 bg-emerald-50 shadow-xs'
                      : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100'
                  }`}
                >
                  <MemberAvatar style="group" size={22} />
                  <span
                    className={`text-xs font-semibold ${
                      memberId === 'everyone' ? 'text-emerald-700' : 'text-slate-700'
                    }`}
                  >
                    Semua Anggota
                  </span>
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-2">
              <Tag className="w-3.5 h-3.5 text-indigo-500" />
              Kategori
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      selected
                        ? `${cat.bg} ${cat.text} border-slate-800`
                        : 'bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-slate-100'
                    }`}
                  >
                    <SpaceIcon icon={cat.icon} className="w-3.5 h-3.5" />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              Catatan / Tautan (opsional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tambahkan detail singkat atau tautan dokumen..."
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 outline-none text-xs font-medium text-slate-700 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl text-xs font-semibold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 font-bold text-sm shadow-sm transition active:scale-95 cursor-pointer"
            >
              {editingActivity ? 'Simpan Perubahan' : 'Simpan Kegiatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
