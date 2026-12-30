import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Cloud,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Palette,
  Plus,
  Search,
  Target,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Activity,
  AppView,
  AuthUser,
  AvatarStyle,
  CalendarSpace,
  MilestoneItem,
  SpaceMember,
  ThemeId,
} from './types';
import { formatDateISO, getColorMeta } from './data/presets';
import {
  addMemberToSpace,
  consumePendingJoinCode,
  createActivity,
  createGroupSpace,
  createMilestone,
  CreateGroupPayload,
  deleteActivity,
  deleteMilestone,
  fetchSpaceBundle,
  fetchUserSpaces,
  getCurrentAuthUser,
  getRememberedMemberId,
  isSupabaseConfigured,
  joinGroupByCode,
  onAuthStateChanged,
  rememberMemberId,
  removeMemberFromSpace,
  savePendingJoinCode,
  signOutAccount,
  subscribeToSpaceRealtime,
  updateActivity,
  updateMemberInSpace,
  updateMilestone,
  updateSpace,
} from './lib/supabase';
import { CalendarGrid } from './components/CalendarGrid';
import { DayPanel } from './components/DayPanel';
import { ActivityModal } from './components/ActivityModal';
import { MilestoneBoard } from './components/MilestoneBoard';
import { TeamOverview } from './components/TeamOverview';
import { SupabaseGuideModal } from './components/SupabaseGuideModal';
import { CreateGroupModal, InviteJoinModal } from './components/SpaceModals';
import { FigJamSyncModal } from './components/FigJamSyncModal';
import {
  getLastFigJamSync,
  isFigJamAutoSyncEnabled,
  setFigJamAutoSyncEnabled,
  uploadFigJamSnapshot,
} from './lib/figjamSnapshot';
import { AuthScreen } from './components/AuthScreen';
import {
  HeroCalendarIllustration,
  MemberAvatar,
  SpaceIcon,
} from './components/CuteIllustrations';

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

export function App() {
  const today = useMemo(() => new Date(), []);
  const [theme, setTheme] = useState<ThemeId>('sky');
  const [view, setView] = useState<AppView>('calendar');

  // Auth state (active when Supabase is configured)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [pendingJoinBanner, setPendingJoinBanner] = useState<string | null>(null);

  const [spaces, setSpaces] = useState<CalendarSpace[]>([]);
  const [activeSpaceId, setActiveSpaceId] = useState<string>('');
  const [members, setMembers] = useState<SpaceMember[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<string>('');

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(formatDateISO(today));

  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCountdown, setEditingCountdown] = useState(false);
  const [draftTargetTitle, setDraftTargetTitle] = useState('');
  const [draftTargetDate, setDraftTargetDate] = useState('');

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [modalDefaultMemberId, setModalDefaultMemberId] = useState<string>('');
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteTab, setInviteTab] = useState<'invite' | 'join'>('invite');
  const [prefillJoinCode, setPrefillJoinCode] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [figJamOpen, setFigJamOpen] = useState(false);
  const [figJamAutoSync, setFigJamAutoSync] = useState(false);
  const [figJamLastSync, setFigJamLastSync] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) ?? spaces[0] ?? null,
    [spaces, activeSpaceId]
  );

  // Capture ?join=CODE immediately (even before Google OAuth redirect!)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get('join');
    if (joinParam) {
      const clean = joinParam.trim().toUpperCase();
      savePendingJoinCode(clean);
      setPendingJoinBanner(clean);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Subscribe to Supabase Auth session
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    getCurrentAuthUser().then((user) => {
      if (!mounted) return;
      setAuthUser(user);
      setAuthReady(true);
    });

    const unsub = onAuthStateChanged((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setSpaces([]);
        setActiveSpaceId('');
        setMembers([]);
        setActivities([]);
        setMilestones([]);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // Load user spaces once authenticated (or immediately in local mode)
  useEffect(() => {
    if (!authReady) return;
    if (isSupabaseConfigured && !authUser) return;

    fetchUserSpaces(authUser).then((loadedSpaces) => {
      setSpaces(loadedSpaces);
      if (loadedSpaces.length > 0) {
        setActiveSpaceId((prev) =>
          loadedSpaces.some((s) => s.id === prev) ? prev : loadedSpaces[0].id
        );
      }

      // If user arrived via invite link before/after login, open Join modal automatically!
      const pendingCode = consumePendingJoinCode();
      if (pendingCode) {
        setPendingJoinBanner(null);
        setPrefillJoinCode(pendingCode);
        setInviteTab('join');
        setInviteModalOpen(true);
      }
    });
  }, [authReady, authUser]);

  const loadBundle = useCallback(
    async (spaceId: string) => {
      const bundle = await fetchSpaceBundle(spaceId);
      setMembers(bundle.members);
      setActivities(bundle.activities);
      setMilestones(bundle.milestones);

      // Prefer matching logged-in user_id first, then remembered member, then first member
      const byAuth = authUser
        ? bundle.members.find((m) => m.user_id === authUser.id)
        : undefined;
      const remembered = getRememberedMemberId(spaceId);
      const validRemembered = bundle.members.find((m) => m.id === remembered);
      setActiveMemberId(byAuth?.id ?? validRemembered?.id ?? bundle.members[0]?.id ?? '');
    },
    [authUser]
  );

  useEffect(() => {
    if (!activeSpaceId) return;
    if (isSupabaseConfigured && !authUser) return;
    setMemberFilter('all');
    setFigJamAutoSync(isFigJamAutoSyncEnabled(activeSpaceId));
    setFigJamLastSync(getLastFigJamSync(activeSpaceId));
    loadBundle(activeSpaceId);

    const unsub = subscribeToSpaceRealtime(activeSpaceId, () => {
      fetchUserSpaces(authUser).then(setSpaces);
      loadBundle(activeSpaceId);
    });
    return unsub;
  }, [activeSpaceId, authUser, loadBundle]);

  // Auto-upload PNG snapshot to Supabase Storage for FigJam when enabled (debounced 2s)
  useEffect(() => {
    if (!figJamAutoSync || !isSupabaseConfigured || !authUser || !activeSpace) return;
    if (members.length === 0) return;

    const timer = window.setTimeout(() => {
      uploadFigJamSnapshot({
        space: activeSpace,
        members,
        activities,
        milestones,
        viewYear,
        viewMonth,
        selectedDate,
        theme,
      })
        .then((meta) => {
          setFigJamLastSync(meta.updatedAt);
        })
        .catch((err) => {
          console.warn('Auto-sync FigJam gagal:', err);
        });
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [
    figJamAutoSync,
    authUser,
    activeSpace,
    members,
    activities,
    milestones,
    viewYear,
    viewMonth,
    selectedDate,
    theme,
  ]);

  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      const matchMember =
        memberFilter === 'all' ||
        act.member_id === memberFilter ||
        (memberFilter !== 'everyone' && act.member_id === 'everyone');
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        act.title.toLowerCase().includes(q) ||
        (act.note ?? '').toLowerCase().includes(q);
      return matchMember && matchSearch;
    });
  }, [activities, memberFilter, searchQuery]);

  const dayActivities = useMemo(() => {
    return filteredActivities
      .filter((a) => a.date === selectedDate)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [filteredActivities, selectedDate]);

  const monthActivities = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    return filteredActivities.filter((a) => a.date.startsWith(prefix));
  }, [filteredActivities, viewYear, viewMonth]);

  const daysToTarget = useMemo(() => {
    if (!activeSpace?.target_date) return null;
    const [y, m, d] = activeSpace.target_date.split('-').map(Number);
    if (!y || !m || !d) return null;
    const target = new Date(y, m - 1, d);
    const nowDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.ceil((target.getTime() - nowDay.getTime()) / (1000 * 60 * 60 * 24));
  }, [activeSpace?.target_date, today]);

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    const [y, m] = iso.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
  };

  const handleChangeActiveMember = (id: string) => {
    setActiveMemberId(id);
    if (activeSpaceId) rememberMemberId(activeSpaceId, id);
  };

  const handleOpenAddActivity = (dateISO?: string, forMemberId?: string) => {
    if (dateISO) handleSelectDate(dateISO);
    setEditingActivity(null);
    setModalDefaultMemberId(forMemberId ?? activeMemberId ?? members[0]?.id ?? 'everyone');
    setActivityModalOpen(true);
  };

  const handleSaveActivity = async (payload: Omit<Activity, 'id' | 'created_at'>) => {
    try {
      if (editingActivity) {
        const updated = await updateActivity(editingActivity.id, payload);
        if (updated) {
          setActivities((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }
        showToast('Kegiatan diperbarui');
      } else {
        const created = await createActivity(payload);
        setActivities((prev) => [...prev, created]);
        handleSelectDate(created.date);
        showToast('Kegiatan tersimpan ke kalender');
      }
    } catch {
      showToast('Gagal menyimpan kegiatan.');
    }
  };

  const handleToggleDone = async (activity: Activity) => {
    const nextDone = !activity.done;
    setActivities((prev) =>
      prev.map((item) =>
        item.id === activity.id ? { ...item, done: nextDone } : item
      )
    );
    await updateActivity(activity.id, { done: nextDone });
    if (nextDone) showToast('Kegiatan ditandai selesai');
  };

  const handleDeleteActivity = async (activity: Activity) => {
    setActivities((prev) => prev.filter((item) => item.id !== activity.id));
    await deleteActivity(activity.id);
    showToast('Kegiatan dihapus');
  };

  const handleCreateGroup = async (payload: CreateGroupPayload) => {
    const { space, creatorMember } = await createGroupSpace(payload, authUser);
    setSpaces((prev) => [...prev, space]);
    setActiveSpaceId(space.id);
    setActiveMemberId(creatorMember.id);
    setView('calendar');
    showToast(`Grup "${space.name}" berhasil dibuat`);
  };

  const handleQuickAddMember = async (data: {
    name: string;
    avatar: AvatarStyle;
    color: string;
  }) => {
    if (!activeSpace) return;
    const added = await addMemberToSpace({
      space_id: activeSpace.id,
      user_id: null,
      name: data.name,
      avatar: data.avatar,
      color: data.color,
      role: 'Anggota',
    });
    setMembers((prev) => [...prev, added]);
    setSpaces((prev) =>
      prev.map((s) => (s.id === activeSpace.id ? { ...s, is_personal: false } : s))
    );
    showToast(`${added.name} ditambahkan ke "${activeSpace.name}"`);
  };

  const handleJoinByCode = async (data: {
    code: string;
    memberName: string;
    avatar: AvatarStyle;
    color: string;
  }) => {
    const { space, member } = await joinGroupByCode(data, authUser);
    setSpaces((prev) =>
      prev.some((s) => s.id === space.id) ? prev : [...prev, space]
    );
    setActiveSpaceId(space.id);
    setActiveMemberId(member.id);
    setView('calendar');
    showToast(`Berhasil bergabung ke "${space.name}"`);
  };

  const handleUpdateMember = async (
    memberId: string,
    changes: { name: string; avatar: AvatarStyle; color: string }
  ) => {
    const updated = await updateMemberInSpace(memberId, changes);
    if (updated) {
      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));
      showToast('Profil diperbarui');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    await removeMemberFromSpace(memberId);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    showToast('Anggota dikeluarkan dari ruang');
  };

  const handleCheer = async () => {
    if (!activeSpace) return;
    const next = activeSpace.cheers + 1;
    setSpaces((prev) =>
      prev.map((s) => (s.id === activeSpace.id ? { ...s, cheers: next } : s))
    );
    await updateSpace(activeSpace.id, { cheers: next });
  };

  const handleSaveCountdown = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpace) return;
    const changes = {
      target_title: draftTargetTitle.trim() || activeSpace.target_title,
      target_date: draftTargetDate,
    };
    setSpaces((prev) =>
      prev.map((s) => (s.id === activeSpace.id ? { ...s, ...changes } : s))
    );
    setEditingCountdown(false);
    await updateSpace(activeSpace.id, changes);
    showToast('Target ruang diperbarui');
  };

  const handleUpdateTargetTitle = async (title: string) => {
    if (!activeSpace) return;
    setSpaces((prev) =>
      prev.map((s) => (s.id === activeSpace.id ? { ...s, target_title: title } : s))
    );
    await updateSpace(activeSpace.id, { target_title: title });
    showToast('Judul target disimpan');
  };

  const handleToggleMilestone = async (ms: MilestoneItem, memberId: string) => {
    const current = ms.completed_by ?? [];
    const nextCompleted = current.includes(memberId)
      ? current.filter((id) => id !== memberId)
      : [...current, memberId];
    setMilestones((prev) =>
      prev.map((item) =>
        item.id === ms.id ? { ...item, completed_by: nextCompleted } : item
      )
    );
    await updateMilestone(ms.id, { completed_by: nextCompleted });
  };

  const handleAddMilestone = async (payload: {
    label: string;
    emoji: string;
    description: string;
  }) => {
    if (!activeSpace) return;
    const created = await createMilestone({
      space_id: activeSpace.id,
      label: payload.label,
      emoji: payload.emoji,
      description: payload.description,
      completed_by: [],
      sort_order: milestones.length,
    });
    setMilestones((prev) => [...prev, created]);
    showToast('Tahap target ditambahkan');
  };

  const handleDeleteMilestone = async (id: string) => {
    setMilestones((prev) => prev.filter((item) => item.id !== id));
    await deleteMilestone(id);
    showToast('Tahap target dihapus');
  };

  const handleSignOut = async () => {
    await signOutAccount();
    showToast('Kamu telah keluar dari akun');
  };

  // Gate: loading auth
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF3FF] text-slate-600 text-sm font-semibold">
        Memeriksa sesi TemuHari...
      </div>
    );
  }

  // Gate: require login when Supabase is configured
  if (isSupabaseConfigured && !authUser) {
    return <AuthScreen pendingJoinCode={pendingJoinBanner} />;
  }

  const isSky = theme === 'sky';
  const currentUserObj = members.find((m) => m.id === activeMemberId) ?? members[0];
  const defaultCreatorName =
    authUser?.displayName.split(' ')[0] ?? currentUserObj?.name ?? 'Saya';

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'calendar', label: 'Kalender', icon: <Calendar className="w-4 h-4" /> },
    { id: 'milestones', label: 'Target', icon: <Target className="w-4 h-4" /> },
    {
      id: 'members',
      label: members.length > 1 ? `Anggota (${members.length})` : 'Profil & Grup',
      icon: <Users className="w-4 h-4" />,
    },
  ];

  if (!activeSpace) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF3FF] text-slate-600 text-sm font-semibold">
        Menyiapkan ruang kalender kamu...
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen py-3 px-2.5 sm:py-6 sm:px-5 lg:px-7 transition-colors duration-300 ${
        isSky
          ? 'bg-gradient-to-br from-[#EAF0FF] via-[#F3F6FF] to-[#EEF4FB]'
          : 'bg-gradient-to-br from-[#F4F1EA] via-[#F8F6F0] to-[#EEF2EA]'
      }`}
    >
      <div className="max-w-[1360px] mx-auto rounded-[28px] bg-white/95 backdrop-blur-md shadow-[0_20px_60px_rgba(15,23,42,0.08)] border border-white overflow-hidden flex flex-col lg:flex-row min-h-[calc(100vh-3rem)]">
        {/* Clean Left Sidebar */}
        <aside
          className={`hidden lg:flex flex-col justify-between w-[248px] p-5 border-r shrink-0 ${
            isSky ? 'border-slate-100 bg-white' : 'border-[#ECE6DA] bg-[#FCFBF8]'
          }`}
        >
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => setView('calendar')}
              className="flex items-center gap-3 text-left cursor-pointer group"
            >
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm transition group-hover:scale-105 ${
                  isSky
                    ? 'bg-gradient-to-br from-[#3B49DF] to-[#5260EB]'
                    : 'bg-gradient-to-br from-[#8C4A32] to-[#A65A3E]'
                }`}
              >
                <Calendar className="w-5 h-5 text-[#FFC83D]" />
              </div>
              <div>
                <span className="font-display text-xl font-bold tracking-tight text-slate-900 block leading-none">
                  Temu<span className={isSky ? 'text-[#3B49DF]' : 'text-[#8C4A32]'}>Hari</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  Pribadi & Bersama
                </span>
              </div>
            </button>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Ruang Kalender
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {spaces.length}
                </span>
              </div>

              <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                {spaces.map((sp) => {
                  const isActive = sp.id === activeSpace.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setActiveSpaceId(sp.id);
                        setView('calendar');
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-left transition cursor-pointer ${
                        isActive
                          ? isSky
                            ? 'bg-indigo-50 text-[#3B49DF] font-bold'
                            : 'bg-[#F3EAE2] text-[#8C4A32] font-bold'
                          : 'text-slate-600 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive
                            ? isSky
                              ? 'bg-white text-[#3B49DF] shadow-2xs'
                              : 'bg-white text-[#8C4A32] shadow-2xs'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <SpaceIcon icon={sp.emoji} className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs truncate">{sp.name}</p>
                        <p className="text-[10px] opacity-65 font-normal">
                          {sp.is_personal ? 'Pribadi' : 'Grup Bersama'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateGroupOpen(true)}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-700 text-[11px] font-semibold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Grup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInviteTab('join');
                    setPrefillJoinCode('');
                    setInviteModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-semibold transition cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  Gabung
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 block mb-1.5">
                Menu
              </span>
              {navItems.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-semibold transition cursor-pointer ${
                      active
                        ? isSky
                          ? 'bg-[#3B49DF] text-white shadow-sm'
                          : 'bg-[#8C4A32] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setFigJamOpen(true)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl text-xs font-semibold transition cursor-pointer mt-1 border ${
                  figJamAutoSync
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
                    : 'bg-indigo-50/60 border-indigo-100 text-indigo-800 hover:bg-indigo-100/70'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4" />
                  Kirim ke FigJam
                </span>
                {figJamAutoSync && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>
            </div>
          </div>

          {/* Bottom Account + Sync */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-xs font-semibold transition cursor-pointer ${
                isSupabaseConfigured
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Cloud className="w-4 h-4" />
                {isSupabaseConfigured ? 'Live Realtime' : 'Mode Lokal'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
            </button>

            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <MemberAvatar
                  style={currentUserObj?.avatar ?? 'initials'}
                  color={currentUserObj?.color ?? '#3B49DF'}
                  name={authUser?.displayName ?? currentUserObj?.name ?? 'Saya'}
                  size={30}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {authUser?.displayName ?? currentUserObj?.name ?? 'Saya'}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {authUser?.email || 'Mode lokal'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setTheme(isSky ? 'matcha' : 'sky')}
                  title="Ganti tema warna"
                  className="p-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 shadow-2xs transition cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
                {authUser && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Keluar akun"
                    className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 shadow-2xs transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          <header
            className={`px-4 sm:px-7 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${
              isSky ? 'border-slate-100 bg-white/95' : 'border-[#ECE6DA] bg-[#FCFBF8]/95'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0 ${
                  isSky ? 'bg-[#3B49DF]' : 'bg-[#8C4A32]'
                }`}
              >
                <Calendar className="w-4 h-4 text-[#FFC83D]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-xl font-bold text-slate-900 truncate">
                    {activeSpace.name}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                      activeSpace.is_personal
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {activeSpace.is_personal ? 'Pribadi' : `Grup • ${members.length} Anggota`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 hidden sm:block">
                  TemuHari — ruang kalender pribadi dan kolaborasi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative hidden md:block">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kegiatan..."
                  className="pl-9 pr-8 py-2 w-44 rounded-2xl bg-slate-100/80 focus:bg-white border border-transparent focus:border-indigo-200 outline-none text-xs font-medium text-slate-700 transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFigJamOpen(true)}
                title="Kirim tampilan kalender ke FigJam"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                  figJamAutoSync
                    ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                    : 'bg-indigo-50/70 hover:bg-indigo-100/80 border-indigo-200/70 text-indigo-800'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>FigJam</span>
                {figJamAutoSync && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setInviteTab('invite');
                  setInviteModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-900 text-xs font-semibold transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Undang</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme(isSky ? 'matcha' : 'sky')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isSky ? 'Cobalt' : 'Sand'}</span>
              </button>

              {authUser && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Keluar akun"
                  className="lg:hidden inline-flex items-center p-2 rounded-2xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleOpenAddActivity()}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold shadow-sm transition active:scale-95 cursor-pointer ${
                  isSky
                    ? 'bg-[#3B49DF] hover:bg-[#313EC7] text-white'
                    : 'bg-[#8C4A32] hover:bg-[#7A3F29] text-white'
                }`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Tambah</span>
              </button>
            </div>
          </header>

          {/* Mobile Switcher */}
          <div className="lg:hidden px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {spaces.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setActiveSpaceId(sp.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    sp.id === activeSpace.id
                      ? isSky
                        ? 'bg-[#3B49DF] text-white'
                        : 'bg-[#8C4A32] text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  <SpaceIcon icon={sp.emoji} className="w-3.5 h-3.5" />
                  {sp.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCreateGroupOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Grup
              </button>
              <button
                type="button"
                onClick={() => {
                  setInviteTab('join');
                  setInviteModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <KeyRound className="w-3 h-3" /> Gabung
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    view === item.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <main className="flex-1 p-4 sm:p-6 lg:p-7 overflow-y-auto">
            {view === 'calendar' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 space-y-5">
                  <section
                    className={`relative rounded-[26px] p-5 sm:p-6 overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4 border transition-colors ${
                      isSky
                        ? 'bg-gradient-to-r from-[#F8FAFF] via-[#FFFFFF] to-[#EEF2FF] border-indigo-100/80'
                        : 'bg-[#ECEFE6] border-[#DCE3D4]'
                    }`}
                  >
                    <div className="space-y-2.5 text-center sm:text-left z-10">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                          isSky
                            ? 'bg-indigo-50 text-[#3B49DF]'
                            : 'bg-white/80 text-[#546B48]'
                        }`}
                      >
                        <SpaceIcon icon={activeSpace.emoji} className="w-3.5 h-3.5" />
                        {activeSpace.is_personal ? 'Agenda Pribadi' : 'Kalender Bersama'}
                      </span>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                        {activeSpace.name}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 max-w-md">
                        {activeSpace.description ||
                          'Catat jadwal harian secara rapi, lalu buat grup kapan saja untuk kolaborasi bersama.'}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        {editingCountdown ? (
                          <form
                            onSubmit={handleSaveCountdown}
                            className="inline-flex flex-wrap items-center gap-1.5 bg-white px-3 py-1.5 rounded-2xl shadow-xs border border-slate-200"
                          >
                            <input
                              type="text"
                              value={draftTargetTitle}
                              onChange={(e) => setDraftTargetTitle(e.target.value)}
                              placeholder="Judul target"
                              className="w-32 text-xs font-semibold text-slate-800 outline-none border-b border-slate-200"
                            />
                            <input
                              type="date"
                              value={draftTargetDate}
                              onChange={(e) => setDraftTargetDate(e.target.value)}
                              className="text-xs font-semibold text-indigo-700 outline-none"
                            />
                            <button
                              type="submit"
                              className="px-2.5 py-1 rounded-xl bg-[#FFC83D] text-slate-900 text-[11px] font-bold cursor-pointer"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCountdown(false)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDraftTargetTitle(activeSpace.target_title);
                              setDraftTargetDate(activeSpace.target_date);
                              setEditingCountdown(true);
                            }}
                            title="Klik untuk ubah nama dan tanggal target"
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/80 shadow-2xs text-xs font-semibold text-slate-700 transition cursor-pointer"
                          >
                            <Target className="w-3.5 h-3.5 text-amber-500" />
                            <span>{activeSpace.target_title}:</span>
                            <span
                              className={
                                isSky
                                  ? 'text-[#3B49DF] font-bold'
                                  : 'text-[#8C4A32] font-bold'
                              }
                            >
                              {daysToTarget === null
                                ? 'Atur tanggal'
                                : daysToTarget > 0
                                ? `H-${daysToTarget} hari`
                                : daysToTarget === 0
                                ? 'Hari ini'
                                : 'Selesai'}
                            </span>
                          </button>
                        )}

                        {activeSpace.is_personal && (
                          <button
                            type="button"
                            onClick={() => setCreateGroupOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-indigo-50/90 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            Buat Grup Bersama
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 z-10">
                      <HeroCalendarIllustration
                        theme={theme}
                        isPersonal={activeSpace.is_personal}
                      />
                    </div>
                  </section>

                  {members.length > 1 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-400 mr-1">
                        Filter:
                      </span>
                      <button
                        type="button"
                        onClick={() => setMemberFilter('all')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                          memberFilter === 'all'
                            ? isSky
                              ? 'bg-[#3B49DF] text-white shadow-xs'
                              : 'bg-[#8C4A32] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Semua ({activities.length})
                      </button>

                      {members.map((m) => {
                        const active = memberFilter === m.id;
                        const meta = getColorMeta(m.color);
                        const count = activities.filter((a) => a.member_id === m.id).length;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setMemberFilter(m.id)}
                            className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                              active
                                ? 'shadow-xs'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: meta.soft,
                                    borderColor: meta.hex,
                                    color: meta.text,
                                  }
                                : undefined
                            }
                          >
                            <MemberAvatar
                              style={m.avatar}
                              color={m.color}
                              name={m.name}
                              size={20}
                            />
                            <span>{m.name}</span>
                            <span className="opacity-65">({count})</span>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setMemberFilter('everyone')}
                        className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          memberFilter === 'everyone'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <MemberAvatar style="group" size={20} />
                        Semua Anggota
                      </button>
                    </div>
                  )}

                  <CalendarGrid
                    theme={theme}
                    viewYear={viewYear}
                    viewMonth={viewMonth}
                    selectedDate={selectedDate}
                    activities={filteredActivities}
                    members={members}
                    onSelectDate={handleSelectDate}
                    onDoubleClickDate={(iso) => handleOpenAddActivity(iso)}
                    onChangeMonth={(y, m) => {
                      setViewYear(y);
                      setViewMonth(m);
                    }}
                    onJumpToday={() => handleSelectDate(formatDateISO(new Date()))}
                  />
                </div>

                <div className="xl:col-span-4">
                  <DayPanel
                    theme={theme}
                    activeSpace={activeSpace}
                    members={members}
                    activeMemberId={activeMemberId}
                    selectedDate={selectedDate}
                    dayActivities={dayActivities}
                    monthActivities={monthActivities}
                    monthLabel={`${MONTHS_ID[viewMonth]} ${viewYear}`}
                    onChangeActiveMember={handleChangeActiveMember}
                    onOpenInvite={() => {
                      setInviteTab('invite');
                      setInviteModalOpen(true);
                    }}
                    onToggleDone={handleToggleDone}
                    onEdit={(act) => {
                      setEditingActivity(act);
                      setActivityModalOpen(true);
                    }}
                    onDelete={handleDeleteActivity}
                    onAddNew={() => handleOpenAddActivity(selectedDate)}
                    onCheer={handleCheer}
                  />
                </div>
              </div>
            )}

            {view === 'milestones' && (
              <MilestoneBoard
                theme={theme}
                activeSpace={activeSpace}
                members={members}
                milestones={milestones}
                onUpdateTargetTitle={handleUpdateTargetTitle}
                onToggleStage={handleToggleMilestone}
                onAddStage={handleAddMilestone}
                onDeleteStage={handleDeleteMilestone}
              />
            )}

            {view === 'members' && (
              <TeamOverview
                theme={theme}
                activeSpace={activeSpace}
                members={members}
                activities={activities}
                onQuickAddForMember={(mId) => handleOpenAddActivity(selectedDate, mId)}
                onJumpToDate={(iso) => {
                  handleSelectDate(iso);
                  setView('calendar');
                }}
                onOpenInvite={() => {
                  setInviteTab('invite');
                  setInviteModalOpen(true);
                }}
                onOpenCreateGroup={() => setCreateGroupOpen(true)}
                onUpdateMember={handleUpdateMember}
                onRemoveMember={handleRemoveMember}
              />
            )}
          </main>

          <footer className="px-6 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              {isSupabaseConfigured
                ? `Masuk sebagai ${authUser?.email} — tersinkron otomatis lintas perangkat.`
                : 'Mode Lokal aktif — klik "Mode Lokal" di sidebar untuk panduan sinkronisasi.'}
            </span>
            <span className="font-medium text-slate-500">
              TemuHari • Kalender Pribadi & Bersama
            </span>
          </footer>
        </div>
      </div>

      {/* Modals */}
      <ActivityModal
        open={activityModalOpen}
        theme={theme}
        spaceId={activeSpace.id}
        members={members}
        initialDate={selectedDate}
        defaultMemberId={modalDefaultMemberId}
        editingActivity={editingActivity}
        onClose={() => {
          setActivityModalOpen(false);
          setEditingActivity(null);
        }}
        onSubmit={handleSaveActivity}
      />

      <CreateGroupModal
        open={createGroupOpen}
        theme={theme}
        defaultCreatorName={defaultCreatorName}
        onClose={() => setCreateGroupOpen(false)}
        onCreate={handleCreateGroup}
      />

      <InviteJoinModal
        open={inviteModalOpen}
        initialTab={inviteTab}
        prefillCode={prefillJoinCode}
        theme={theme}
        activeSpace={activeSpace}
        onClose={() => setInviteModalOpen(false)}
        onQuickAddMember={handleQuickAddMember}
        onJoinByCode={handleJoinByCode}
        onOpenCreateGroup={() => setCreateGroupOpen(true)}
      />

      <SupabaseGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      <FigJamSyncModal
        open={figJamOpen}
        theme={theme}
        space={activeSpace}
        members={members}
        activities={activities}
        milestones={milestones}
        viewYear={viewYear}
        viewMonth={viewMonth}
        selectedDate={selectedDate}
        autoSync={figJamAutoSync}
        lastSyncedAt={figJamLastSync}
        onToggleAutoSync={(enabled) => {
          setFigJamAutoSync(enabled);
          setFigJamAutoSyncEnabled(activeSpace.id, enabled);
          showToast(
            enabled
              ? 'Auto-Sync FigJam aktif'
              : 'Auto-Sync FigJam dimatikan'
          );
        }}
        onSynced={(iso) => setFigJamLastSync(iso)}
        onClose={() => setFigJamOpen(false)}
        onToast={showToast}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xl animate-pop-in">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
