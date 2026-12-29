import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { Activity, AvatarStyle, CalendarSpace, SpaceMember, ThemeId } from '../types';
import { AVATAR_OPTIONS, COLOR_PALETTE, getCategoryById, getColorMeta } from '../data/presets';
import { MemberAvatar, SpaceIcon } from './CuteIllustrations';

interface TeamOverviewProps {
  theme: ThemeId;
  activeSpace: CalendarSpace;
  members: SpaceMember[];
  activities: Activity[];
  onQuickAddForMember: (memberId: string) => void;
  onJumpToDate: (iso: string) => void;
  onOpenInvite: () => void;
  onOpenCreateGroup: () => void;
  onUpdateMember: (
    memberId: string,
    changes: { name: string; avatar: AvatarStyle; color: string }
  ) => void;
  onRemoveMember: (memberId: string) => void;
}

export const TeamOverview: React.FC<TeamOverviewProps> = ({
  theme,
  activeSpace,
  members,
  activities,
  onQuickAddForMember,
  onJumpToDate,
  onOpenInvite,
  onOpenCreateGroup,
  onUpdateMember,
  onRemoveMember,
}) => {
  const isSky = theme === 'sky';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState<AvatarStyle>('initials');
  const [editColor, setEditColor] = useState('#3B49DF');
  const [copiedCode, setCopiedCode] = useState(false);

  const startEdit = (m: SpaceMember) => {
    setEditingId(m.id);
    setEditName(m.name);
    setEditAvatar(m.avatar);
    setEditColor(m.color);
  };

  const saveEdit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onUpdateMember(id, {
      name: editName.trim(),
      avatar: editAvatar,
      color: editColor,
    });
    setEditingId(null);
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(activeSpace.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div
        className={`rounded-[26px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 ${
          isSky
            ? 'bg-gradient-to-r from-[#EEF2FF] via-[#F8FAFC] to-[#F1F5FF] border border-indigo-100'
            : 'bg-[#ECEFE6] border border-[#DCE3D4]'
        }`}
      >
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Users className="w-3.5 h-3.5" />
            {activeSpace.is_personal ? 'Profil & Ruang Pribadi' : 'Ruang Kolaborasi Grup'}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-indigo-600">
              <SpaceIcon icon={activeSpace.emoji} className="w-5 h-5" />
            </span>
            {activeSpace.name}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {members.length === 1
              ? 'Atur profilmu di sini, atau undang teman dan buat grup baru kapan saja.'
              : `${members.length} anggota aktif saling mengisi dan memantau jadwal bersama.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            {copiedCode ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-indigo-500" />
            )}
            Kode: <span className="font-mono font-bold">{activeSpace.code}</span>
          </button>

          <button
            type="button"
            onClick={onOpenInvite}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 text-xs font-bold shadow-xs cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Undang / Tambah Anggota
          </button>

          <button
            type="button"
            onClick={onOpenCreateGroup}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-white text-xs font-bold shadow-xs cursor-pointer ${
              isSky ? 'bg-[#3B49DF] hover:bg-[#303DC5]' : 'bg-[#8C4A32] hover:bg-[#7A3F29]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Grup Baru
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((member) => {
          const memberActs = activities.filter(
            (a) => a.member_id === member.id || a.member_id === 'everyone'
          );
          const doneCount = memberActs.filter((a) => a.done).length;
          const upcoming = memberActs
            .filter((a) => !a.done)
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(0, 4);
          const colorMeta = getColorMeta(member.color);
          const isEditing = editingId === member.id;

          return (
            <div
              key={member.id}
              className="rounded-[26px] bg-white border border-slate-100 shadow-sm p-5 flex flex-col justify-between gap-4"
            >
              <div>
                {isEditing ? (
                  <form
                    onSubmit={(e) => saveEdit(e, member.id)}
                    className="space-y-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 mb-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <MemberAvatar
                        style={editAvatar}
                        color={editColor}
                        name={editName}
                        size={42}
                      />
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex gap-1.5">
                        {AVATAR_OPTIONS.map((av) => (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => setEditAvatar(av.id)}
                            title={av.label}
                            className={`rounded-full p-0.5 cursor-pointer ${
                              editAvatar === av.id ? 'ring-2 ring-indigo-500' : 'opacity-65'
                            }`}
                          >
                            <MemberAvatar
                              style={av.id}
                              color={editColor}
                              name={editName}
                              size={26}
                            />
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        {COLOR_PALETTE.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => setEditColor(c.hex)}
                            className={`w-4 h-4 rounded-full cursor-pointer ${
                              editColor === c.hex ? 'ring-2 ring-offset-1 ring-slate-800' : ''
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Simpan Profil
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <MemberAvatar
                        style={member.avatar}
                        color={member.color}
                        name={member.name}
                        size={46}
                      />
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {member.name}
                        </h3>
                        <p className="text-xs font-medium text-slate-500">
                          {member.role || 'Anggota Ruang'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="px-3 py-1.5 rounded-2xl text-xs font-bold inline-flex items-center gap-1"
                        style={{
                          backgroundColor: colorMeta.soft,
                          color: colorMeta.text,
                        }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {doneCount}/{memberActs.length}
                      </div>
                      <button
                        type="button"
                        onClick={() => startEdit(member)}
                        title="Edit nama dan avatar"
                        className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveMember(member.id)}
                          title="Keluarkan dari ruang"
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Agenda mendatang
                  </p>
                  {upcoming.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 bg-slate-50 rounded-2xl text-center">
                      Belum ada agenda tertunda.
                    </p>
                  ) : (
                    upcoming.map((act) => {
                      const cat = getCategoryById(act.category);
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => onJumpToDate(act.date)}
                          className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center text-slate-500 shrink-0">
                              <SpaceIcon icon={cat.icon} className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {act.title}
                              </p>
                              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                                <CalendarDays className="w-3 h-3" />
                                {act.date} • {act.time}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onQuickAddForMember(member.id)}
                className="w-full py-2.5 px-4 rounded-2xl border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/50 text-xs font-semibold text-slate-600 hover:text-indigo-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah kegiatan untuk {member.name}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
