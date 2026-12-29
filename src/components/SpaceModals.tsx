import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AvatarStyle, CalendarSpace, SpaceIconId, ThemeId } from '../types';
import {
  AVATAR_OPTIONS,
  COLOR_PALETTE,
  GROUP_TEMPLATES,
  SPACE_ICONS,
} from '../data/presets';
import { CreateGroupPayload, isSupabaseConfigured } from '../lib/supabase';
import { MemberAvatar, SpaceIcon } from './CuteIllustrations';

// ======================================================
// 1. CREATE GROUP MODAL
// ======================================================

interface CreateGroupModalProps {
  open: boolean;
  theme: ThemeId;
  defaultCreatorName: string;
  onClose: () => void;
  onCreate: (payload: CreateGroupPayload) => Promise<void>;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  open,
  theme,
  defaultCreatorName,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<SpaceIconId>('graduation');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState('skom');
  const [creatorName, setCreatorName] = useState(defaultCreatorName || '');
  const [creatorAvatar, setCreatorAvatar] = useState<AvatarStyle>('initials');
  const [creatorColor, setCreatorColor] = useState(COLOR_PALETTE[0].hex);
  const [friendDraft, setFriendDraft] = useState('');
  const [extraMembers, setExtraMembers] = useState<
    Array<{ name: string; avatar: AvatarStyle; color: string }>
  >([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setIcon('graduation');
      setDescription('');
      setTemplateId('skom');
      setCreatorName(defaultCreatorName === 'Saya' ? '' : defaultCreatorName);
      setCreatorAvatar('initials');
      setCreatorColor(COLOR_PALETTE[0].hex);
      setExtraMembers([]);
      setFriendDraft('');
      setSubmitting(false);
    }
  }, [open, defaultCreatorName]);

  if (!open) return null;
  const isSky = theme === 'sky';

  const handleAddFriend = () => {
    if (!friendDraft.trim()) return;
    const colorIdx = (extraMembers.length + 1) % COLOR_PALETTE.length;
    setExtraMembers((prev) => [
      ...prev,
      {
        name: friendDraft.trim(),
        avatar: 'initials',
        color: COLOR_PALETTE[colorIdx].hex,
      },
    ]);
    setFriendDraft('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        emoji: icon,
        description: description.trim(),
        templateId,
        creatorName: creatorName.trim() || 'Saya',
        creatorAvatar,
        creatorColor,
        extraMembers,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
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
            <Users className="w-5 h-5 text-[#FFC83D]" />
            <h3 className="font-display text-lg font-bold">
              Buat Grup Kalender Baru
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Nama Ruang / Grup
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: OTW S.KOM, Tim Proyek Web, Agenda Komunitas..."
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-medium text-slate-800"
            />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {SPACE_ICONS.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => setIcon(ic.id)}
                  title={ic.label}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                    icon === ic.id
                      ? 'bg-indigo-100 text-indigo-700 ring-2 ring-indigo-500'
                      : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <SpaceIcon icon={ic.id} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Pilih Template Target Awal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {GROUP_TEMPLATES.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setTemplateId(tpl.id);
                      setIcon(tpl.icon);
                    }}
                    className={`text-left p-3 rounded-2xl border-2 transition cursor-pointer ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-indigo-600 mb-2">
                      <SpaceIcon icon={tpl.icon} className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-bold text-slate-800 leading-tight">
                      {tpl.label}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">
                      {tpl.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Profil Kamu di Grup Ini
            </label>
            <div className="flex items-center gap-3">
              <MemberAvatar
                style={creatorAvatar}
                color={creatorColor}
                name={creatorName || 'Saya'}
                size={42}
              />
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Nama panggilan kamu"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setCreatorAvatar(av.id)}
                    title={av.label}
                    className={`rounded-full p-0.5 transition cursor-pointer ${
                      creatorAvatar === av.id
                        ? 'ring-2 ring-indigo-500 scale-110'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <MemberAvatar
                      style={av.id}
                      color={creatorColor}
                      name={creatorName || 'Saya'}
                      size={28}
                    />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setCreatorColor(c.hex)}
                    className={`w-5 h-5 rounded-full transition cursor-pointer ${
                      creatorColor === c.hex
                        ? 'ring-2 ring-offset-2 ring-slate-800 scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Tambahkan anggota awal (opsional — bisa juga undang lewat link nanti)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={friendDraft}
                onChange={(e) => setFriendDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddFriend();
                  }
                }}
                placeholder="Ketik nama anggota lalu klik Tambah..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                onClick={handleAddFriend}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>

            {extraMembers.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {extraMembers.map((m, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    <MemberAvatar
                      style={m.avatar}
                      color={m.color}
                      name={m.name}
                      size={20}
                    />
                    {m.name}
                    <button
                      type="button"
                      onClick={() =>
                        setExtraMembers((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 font-bold text-sm shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Membuat Grup...' : 'Buat Grup & Dapatkan Link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ======================================================
// 2. INVITE / JOIN GROUP MODAL
// ======================================================

interface InviteJoinModalProps {
  open: boolean;
  initialTab: 'invite' | 'join';
  prefillCode?: string;
  theme: ThemeId;
  activeSpace: CalendarSpace;
  onClose: () => void;
  onQuickAddMember: (data: {
    name: string;
    avatar: AvatarStyle;
    color: string;
  }) => Promise<void>;
  onJoinByCode: (data: {
    code: string;
    memberName: string;
    avatar: AvatarStyle;
    color: string;
  }) => Promise<void>;
  onOpenCreateGroup: () => void;
}

export const InviteJoinModal: React.FC<InviteJoinModalProps> = ({
  open,
  initialTab,
  prefillCode = '',
  theme,
  activeSpace,
  onClose,
  onQuickAddMember,
  onJoinByCode,
  onOpenCreateGroup,
}) => {
  const [tab, setTab] = useState<'invite' | 'join'>(initialTab);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<AvatarStyle>('initials');
  const [newColor, setNewColor] = useState(COLOR_PALETTE[1].hex);

  const [joinCode, setJoinCode] = useState(prefillCode);
  const [joinName, setJoinName] = useState('');
  const [joinAvatar, setJoinAvatar] = useState<AvatarStyle>('initials');
  const [joinColor, setJoinColor] = useState(COLOR_PALETTE[2].hex);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setJoinCode(prefillCode || '');
      setJoinError(null);
      setNewName('');
      setJoinName('');
      setBusy(false);
    }
  }, [open, initialTab, prefillCode]);

  if (!open) return null;
  const isSky = theme === 'sky';

  const inviteUrl = `${window.location.origin}${window.location.pathname}?join=${activeSpace.code}`;

  const copyText = async (text: string, type: 'code' | 'link') => {
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await onQuickAddMember({
        name: newName.trim(),
        avatar: newAvatar,
        color: newColor,
      });
      setNewName('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || !joinName.trim()) return;
    setJoinError(null);
    setBusy(true);
    try {
      await onJoinByCode({
        code: joinCode.trim().toUpperCase(),
        memberName: joinName.trim(),
        avatar: joinAvatar,
        color: joinColor,
      });
      onClose();
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Gagal bergabung ke grup.');
    } finally {
      setBusy(false);
    }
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
            <UserPlus className="w-5 h-5 text-[#FFC83D]" />
            <h3 className="font-display text-lg font-bold">
              Undang & Gabung Kalender Bersama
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

        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => setTab('invite')}
              className={`py-2 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'invite'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Undang ke Ruang Ini
            </button>
            <button
              type="button"
              onClick={() => setTab('join')}
              className={`py-2 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'join'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Gabung Pakai Kode
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {tab === 'invite' ? (
            <div className="space-y-5">
              {activeSpace.is_personal && (
                <div className="rounded-2xl p-3.5 bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
                  <span>
                    Ini <strong>Ruang Pribadimu</strong>. Buat grup baru jika ingin ruang
                    bersama yang terpisah.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreateGroup();
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-200/80 hover:bg-amber-300/80 font-bold text-amber-950 cursor-pointer"
                  >
                    + Buat Grup
                  </button>
                </div>
              )}

              <div className="rounded-2xl p-4 bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Kode Undangan Ruang
                    </span>
                    <p className="font-mono text-2xl font-bold tracking-widest text-slate-900">
                      {activeSpace.code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(activeSpace.code, 'code')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    {copiedType === 'code' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Kode
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 bg-white rounded-xl p-2 border border-slate-200">
                  <Link2 className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                  <span className="text-[11px] text-slate-500 truncate flex-1 font-mono">
                    {inviteUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(inviteUrl, 'link')}
                    className="px-3 py-1.5 rounded-lg bg-[#3B49DF] hover:bg-[#303DC5] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    {copiedType === 'link' ? 'Link Tersalin' : 'Salin Link'}
                  </button>
                </div>

                {!isSupabaseConfigured && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Info: Hubungkan ke Supabase dan deploy ke Vercel agar link atau kode
                    undangan ini bisa langsung dipakai bersama secara real-time lintas
                    perangkat.
                  </p>
                )}
              </div>

              <form onSubmit={handleQuickAdd} className="space-y-3 pt-1 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-800">
                  Atau tambahkan anggota langsung:
                </p>
                <div className="flex items-center gap-3">
                  <MemberAvatar
                    style={newAvatar}
                    color={newColor}
                    name={newName || 'Anggota'}
                    size={40}
                  />
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nama anggota baru"
                    className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 outline-none text-xs font-semibold text-slate-800"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {AVATAR_OPTIONS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setNewAvatar(av.id)}
                        title={av.label}
                        className={`rounded-full p-0.5 transition cursor-pointer ${
                          newAvatar === av.id
                            ? 'ring-2 ring-indigo-500 scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      >
                        <MemberAvatar
                          style={av.id}
                          color={newColor}
                          name={newName || 'A'}
                          size={28}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setNewColor(c.hex)}
                        className={`w-5 h-5 rounded-full transition cursor-pointer ${
                          newColor === c.hex
                            ? 'ring-2 ring-offset-2 ring-slate-800 scale-110'
                            : ''
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 font-bold text-xs shadow-xs transition cursor-pointer"
                >
                  Tambahkan ke Ruang Ini
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Kode Undangan Grup
                </label>
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: TEMU-4829"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-400 outline-none font-mono text-base font-bold tracking-widest uppercase text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Nama Panggilan Kamu
                </label>
                <div className="flex items-center gap-3">
                  <MemberAvatar
                    style={joinAvatar}
                    color={joinColor}
                    name={joinName || 'Kamu'}
                    size={42}
                  />
                  <input
                    type="text"
                    required
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Masukkan nama panggilanmu"
                    className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-400 outline-none text-sm font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setJoinAvatar(av.id)}
                      title={av.label}
                      className={`rounded-full p-0.5 transition cursor-pointer ${
                        joinAvatar === av.id
                          ? 'ring-2 ring-indigo-500 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <MemberAvatar
                        style={av.id}
                        color={joinColor}
                        name={joinName || 'K'}
                        size={28}
                      />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setJoinColor(c.hex)}
                      className={`w-5 h-5 rounded-full transition cursor-pointer ${
                        joinColor === c.hex
                          ? 'ring-2 ring-offset-2 ring-slate-800 scale-110'
                          : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              {joinError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {joinError}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-2xl bg-[#FFC83D] hover:bg-[#FFBE1A] text-slate-900 font-bold text-sm shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Menghubungkan...' : 'Gabung ke Grup'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
