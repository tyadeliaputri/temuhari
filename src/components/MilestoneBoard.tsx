import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { CalendarSpace, MilestoneItem, SpaceIconId, SpaceMember, ThemeId } from '../types';
import { getColorMeta, SPACE_ICONS } from '../data/presets';
import { MemberAvatar, SpaceIcon } from './CuteIllustrations';

interface MilestoneBoardProps {
  theme: ThemeId;
  activeSpace: CalendarSpace;
  members: SpaceMember[];
  milestones: MilestoneItem[];
  onUpdateTargetTitle: (title: string) => void;
  onToggleStage: (milestone: MilestoneItem, memberId: string) => void;
  onAddStage: (payload: { label: string; emoji: string; description: string }) => void;
  onDeleteStage: (milestoneId: string) => void;
}

export const MilestoneBoard: React.FC<MilestoneBoardProps> = ({
  theme,
  activeSpace,
  members,
  milestones,
  onUpdateTargetTitle,
  onToggleStage,
  onAddStage,
  onDeleteStage,
}) => {
  const isSky = theme === 'sky';
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(activeSpace.target_title);

  const [newLabel, setNewLabel] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIcon, setNewIcon] = useState<SpaceIconId>('target');

  const handleToggle = (ms: MilestoneItem, memberId: string) => {
    const alreadyDone = (ms.completed_by ?? []).includes(memberId);
    onToggleStage(ms, memberId);
    if (!alreadyDone) {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#FFC83D', '#3B49DF', '#10B981', '#0EA5E9'],
      });
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onAddStage({
      label: newLabel.trim(),
      emoji: newIcon,
      description: newDesc.trim() || 'Tahap pencapaian target',
    });
    setNewLabel('');
    setNewDesc('');
  };

  const handleSaveTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (titleDraft.trim()) {
      onUpdateTargetTitle(titleDraft.trim());
    }
    setEditingTitle(false);
  };

  return (
    <div className="space-y-5">
      {/* Editable Flexible Goal Banner */}
      <div
        className={`rounded-[26px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 ${
          isSky
            ? 'bg-gradient-to-r from-[#3B49DF] to-[#5260EB] text-white'
            : 'bg-gradient-to-r from-[#8C4A32] to-[#A65A3E] text-white'
        }`}
      >
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/80">
            <Target className="w-4 h-4 text-[#FFC83D]" />
            Peta Target • {activeSpace.name}
          </span>

          {editingTitle ? (
            <form onSubmit={handleSaveTitle} className="flex items-center gap-2 mt-1">
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 text-lg font-bold outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-[#FFC83D] text-slate-900 text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                {activeSpace.target_title || 'Target Ruang Ini'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(activeSpace.target_title);
                  setEditingTitle(true);
                }}
                title="Ubah judul target"
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <p className="text-xs sm:text-sm text-white/80">
            Sesuaikan daftar tahap pencapaian sesuai kebutuhan ruang pribadi atau tim.
          </p>
        </div>

        <div className="px-4 py-2 rounded-2xl bg-white/15 backdrop-blur-sm text-xs font-semibold">
          {milestones.length} Tahap Target
        </div>
      </div>

      {/* Add New Milestone Stage */}
      <form
        onSubmit={handleAddSubmit}
        className="rounded-[24px] bg-white border border-slate-100 shadow-xs p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {SPACE_ICONS.slice(0, 6).map((ic) => (
            <button
              key={ic.id}
              type="button"
              onClick={() => setNewIcon(ic.id)}
              title={ic.label}
              className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center transition cursor-pointer ${
                newIcon === ic.id
                  ? 'bg-indigo-100 text-indigo-700 ring-2 ring-indigo-400'
                  : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
            >
              <SpaceIcon icon={ic.id} className="w-4 h-4" />
            </button>
          ))}
        </div>
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Tambah tahap target baru (contoh: Bab 3 ACC, Finalisasi Proyek)..."
          className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-400 outline-none text-xs font-medium text-slate-800"
        />
        <input
          type="text"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Deskripsi singkat (opsional)"
          className="md:w-52 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-400 outline-none text-xs font-medium text-slate-700"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Tambah Tahap
        </button>
      </form>

      {/* Member Cards Grid */}
      <div
        className={`grid grid-cols-1 ${
          members.length === 2
            ? 'lg:grid-cols-2'
            : members.length >= 3
            ? 'lg:grid-cols-3'
            : 'max-w-2xl'
        } gap-4`}
      >
        {members.map((member) => {
          const completedCount = milestones.filter((ms) =>
            (ms.completed_by ?? []).includes(member.id)
          ).length;
          const pct =
            milestones.length === 0
              ? 0
              : Math.round((completedCount / milestones.length) * 100);
          const colorMeta = getColorMeta(member.color);

          return (
            <div
              key={member.id}
              className="rounded-[26px] bg-white border border-slate-100 shadow-sm p-5 flex flex-col"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <MemberAvatar
                    style={member.avatar}
                    color={member.color}
                    name={member.name}
                    size={44}
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {member.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-500">
                      {completedCount}/{milestones.length} tahap selesai
                    </p>
                  </div>
                </div>
                <span
                  className="text-base font-bold px-3 py-1 rounded-2xl"
                  style={{
                    backgroundColor: colorMeta.soft,
                    color: colorMeta.text,
                  }}
                >
                  {pct}%
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: member.color }}
                />
              </div>

              <div className="space-y-2 flex-1">
                {milestones.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 bg-slate-50 rounded-2xl">
                    Belum ada tahap target. Tambahkan tahap baru di atas.
                  </p>
                ) : (
                  milestones.map((ms) => {
                    const done = (ms.completed_by ?? []).includes(member.id);
                    return (
                      <div
                        key={ms.id}
                        className={`group flex items-center gap-2.5 p-2.5 rounded-2xl border transition-all ${
                          done
                            ? 'bg-emerald-50/75 border-emerald-200'
                            : 'bg-slate-50/70 border-transparent hover:bg-slate-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggle(ms, member.id)}
                          className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition ${
                              done
                                ? 'bg-emerald-500 text-white'
                                : 'bg-white border-2 border-slate-300'
                            }`}
                          >
                            {done && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center text-slate-500 shrink-0">
                            <SpaceIcon icon={ms.emoji} className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-semibold leading-tight ${
                                done ? 'text-emerald-900 line-through' : 'text-slate-800'
                              }`}
                            >
                              {ms.label}
                            </p>
                            {ms.description && (
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                {ms.description}
                              </p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStage(ms.id)}
                          title="Hapus tahap ini"
                          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
