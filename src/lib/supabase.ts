import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import {
  Activity,
  AuthUser,
  AvatarStyle,
  CalendarSpace,
  MilestoneItem,
  SpaceMember,
} from '../types';
import {
  buildInitialPersonalSeed,
  generateInviteCode,
  GROUP_TEMPLATES,
} from '../data/presets';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

const LS_DB = 'temuhari_local_db_v2';
const LS_MY_MEMBER_MAP = 'temuhari_my_member_map_v1';
const LS_PENDING_JOIN = 'temuhari_pending_join_code_v1';

interface LocalDB {
  spaces: CalendarSpace[];
  members: SpaceMember[];
  activities: Activity[];
  milestones: MilestoneItem[];
}

function readLocalDB(): LocalDB {
  try {
    const raw = localStorage.getItem(LS_DB);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDB;
      if (parsed.spaces?.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const seed = buildInitialPersonalSeed();
  const db: LocalDB = {
    spaces: [seed.space],
    members: seed.members,
    activities: seed.activities,
    milestones: seed.milestones,
  };
  writeLocalDB(db);
  return db;
}

function writeLocalDB(db: LocalDB) {
  try {
    localStorage.setItem(LS_DB, JSON.stringify(db));
  } catch {
    // ignore
  }
}

export function savePendingJoinCode(code: string) {
  try {
    localStorage.setItem(LS_PENDING_JOIN, code.trim().toUpperCase());
  } catch {
    // ignore
  }
}

export function consumePendingJoinCode(): string | null {
  try {
    const code = localStorage.getItem(LS_PENDING_JOIN);
    if (code) {
      localStorage.removeItem(LS_PENDING_JOIN);
      return code;
    }
  } catch {
    // ignore
  }
  return null;
}

export function getRememberedMemberId(spaceId: string): string | null {
  try {
    const raw = localStorage.getItem(LS_MY_MEMBER_MAP);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, string>;
      return map[spaceId] ?? null;
    }
  } catch {
    // ignore
  }
  return null;
}

export function rememberMemberId(spaceId: string, memberId: string) {
  try {
    const raw = localStorage.getItem(LS_MY_MEMBER_MAP);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[spaceId] = memberId;
    localStorage.setItem(LS_MY_MEMBER_MAP, JSON.stringify(map));
  } catch {
    // ignore
  }
}

// ======================================================
// AUTH HELPERS
// ======================================================

export function mapSupabaseUser(user: User | null): AuthUser | null {
  if (!user) return null;
  const metaName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split('@')[0] ||
    'Pengguna';
  return {
    id: user.id,
    email: user.email ?? '',
    displayName: metaName,
  };
}

export async function getCurrentAuthUser(): Promise<AuthUser | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return mapSupabaseUser(data.user ?? null);
}

export function onAuthStateChanged(
  callback: (user: AuthUser | null) => void
): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(mapSupabaseUser(session?.user ?? null));
  });
  return () => data.subscription.unsubscribe();
}

export async function signInWithGoogle(): Promise<void> {
  if (!supabase) throw new Error('Supabase belum terhubung.');
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  if (!supabase) throw new Error('Supabase belum terhubung.');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Gagal masuk ke akun.');
  return mapped;
}

export async function signUpWithEmail(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser | null; needsConfirmation: boolean }> {
  if (!supabase) throw new Error('Supabase belum terhubung.');
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.name.trim(),
      },
    },
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  return {
    user: mapped,
    needsConfirmation: !data.session,
  };
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// ======================================================
// SPACES (ACCOUNT-LINKED IN SUPABASE)
// ======================================================

export async function fetchUserSpaces(authUser: AuthUser | null): Promise<CalendarSpace[]> {
  if (!supabase) {
    return readLocalDB().spaces;
  }
  if (!authUser) return [];

  // Find all spaces where this logged-in user is a member
  const { data: memberships, error: memErr } = await supabase
    .from('space_members')
    .select('space_id')
    .eq('user_id', authUser.id);

  if (memErr) {
    console.error('Gagal mengambil keanggotaan ruang:', memErr);
  }

  const memberSpaceIds = Array.from(
    new Set((memberships ?? []).map((m) => m.space_id as string))
  );

  let userSpaces: CalendarSpace[] = [];
  if (memberSpaceIds.length > 0) {
    const { data } = await supabase
      .from('spaces')
      .select('*')
      .in('id', memberSpaceIds)
      .order('created_at', { ascending: true });
    userSpaces = (data ?? []) as CalendarSpace[];
  }

  // If user has no spaces yet (brand new account), auto-create their personal space!
  if (userSpaces.length === 0) {
    const seed = buildInitialPersonalSeed();
    const firstName = authUser.displayName.split(' ')[0] || 'Saya';

    const { data: createdSpace, error: createErr } = await supabase
      .from('spaces')
      .insert([
        {
          code: seed.space.code,
          name: 'Ruang Pribadi',
          emoji: 'calendar',
          description: seed.space.description,
          is_personal: true,
          owner_id: authUser.id,
          target_title: seed.space.target_title,
          target_date: seed.space.target_date,
          cheers: 0,
        },
      ])
      .select()
      .single();

    if (createErr || !createdSpace) {
      console.error('Gagal membuat ruang pribadi:', createErr);
      return [];
    }

    const space = createdSpace as CalendarSpace;

    const { data: createdMember } = await supabase
      .from('space_members')
      .insert([
        {
          space_id: space.id,
          user_id: authUser.id,
          name: firstName,
          avatar: 'initials',
          color: '#3B49DF',
          role: 'Pemilik Ruang',
        },
      ])
      .select()
      .single();

    if (createdMember) {
      rememberMemberId(space.id, createdMember.id);
      await supabase.from('milestones').insert(
        seed.milestones.map((m, idx) => ({
          space_id: space.id,
          label: m.label,
          emoji: m.emoji,
          description: m.description,
          completed_by: [],
          sort_order: idx,
        }))
      );
      await supabase.from('activities').insert(
        seed.activities.slice(0, 2).map((a) => ({
          space_id: space.id,
          title: a.title,
          date: a.date,
          time: a.time,
          member_id: createdMember.id,
          category: a.category,
          note: a.note ?? null,
          done: false,
        }))
      );
    }

    return [space];
  }

  return userSpaces;
}

export interface CreateGroupPayload {
  name: string;
  emoji: string;
  description: string;
  templateId: string;
  creatorName: string;
  creatorAvatar: AvatarStyle;
  creatorColor: string;
  extraMembers?: Array<{ name: string; avatar: AvatarStyle; color: string }>;
}

export async function createGroupSpace(
  payload: CreateGroupPayload,
  authUser: AuthUser | null
): Promise<{ space: CalendarSpace; creatorMember: SpaceMember }> {
  const template =
    GROUP_TEMPLATES.find((t) => t.id === payload.templateId) ?? GROUP_TEMPLATES[0];
  const code = generateInviteCode();
  const targetDateObj = new Date();
  targetDateObj.setDate(targetDateObj.getDate() + 30);
  const targetDate = `${targetDateObj.getFullYear()}-${String(
    targetDateObj.getMonth() + 1
  ).padStart(2, '0')}-${String(targetDateObj.getDate()).padStart(2, '0')}`;

  if (!supabase) {
    const db = readLocalDB();
    const spaceId = crypto.randomUUID();
    const space: CalendarSpace = {
      id: spaceId,
      code,
      name: payload.name,
      emoji: payload.emoji,
      description: payload.description || template.desc,
      is_personal: false,
      target_title: template.targetTitle,
      target_date: targetDate,
      cheers: 0,
      created_at: new Date().toISOString(),
    };

    const creatorMember: SpaceMember = {
      id: crypto.randomUUID(),
      space_id: spaceId,
      name: payload.creatorName,
      avatar: payload.creatorAvatar,
      color: payload.creatorColor,
      role: 'Pembuat Grup',
    };

    const extra: SpaceMember[] = (payload.extraMembers ?? [])
      .filter((m) => m.name.trim())
      .map((m) => ({
        id: crypto.randomUUID(),
        space_id: spaceId,
        name: m.name.trim(),
        avatar: m.avatar,
        color: m.color,
        role: 'Anggota',
      }));

    const milestones: MilestoneItem[] = template.milestones.map((m, idx) => ({
      id: crypto.randomUUID(),
      space_id: spaceId,
      label: m.label,
      emoji: m.icon,
      description: m.desc,
      completed_by: [],
      sort_order: idx,
    }));

    db.spaces.push(space);
    db.members.push(creatorMember, ...extra);
    db.milestones.push(...milestones);
    writeLocalDB(db);
    rememberMemberId(spaceId, creatorMember.id);
    return { space, creatorMember };
  }

  const { data: spaceData, error: spaceErr } = await supabase
    .from('spaces')
    .insert([
      {
        code,
        name: payload.name,
        emoji: payload.emoji,
        description: payload.description || template.desc,
        is_personal: false,
        owner_id: authUser?.id ?? null,
        target_title: template.targetTitle,
        target_date: targetDate,
        cheers: 0,
      },
    ])
    .select()
    .single();

  if (spaceErr || !spaceData) throw spaceErr ?? new Error('Gagal membuat grup');
  const space = spaceData as CalendarSpace;

  const memberRows = [
    {
      space_id: space.id,
      user_id: authUser?.id ?? null,
      name: payload.creatorName,
      avatar: payload.creatorAvatar,
      color: payload.creatorColor,
      role: 'Pembuat Grup',
    },
    ...(payload.extraMembers ?? [])
      .filter((m) => m.name.trim())
      .map((m) => ({
        space_id: space.id,
        user_id: null,
        name: m.name.trim(),
        avatar: m.avatar,
        color: m.color,
        role: 'Anggota',
      })),
  ];

  const { data: insertedMembers, error: memErr } = await supabase
    .from('space_members')
    .insert(memberRows)
    .select();

  if (memErr || !insertedMembers?.length) {
    throw memErr ?? new Error('Gagal menambah anggota');
  }

  const creatorMember = insertedMembers[0] as SpaceMember;
  rememberMemberId(space.id, creatorMember.id);

  await supabase.from('milestones').insert(
    template.milestones.map((m, idx) => ({
      space_id: space.id,
      label: m.label,
      emoji: m.icon,
      description: m.desc,
      completed_by: [],
      sort_order: idx,
    }))
  );

  return { space, creatorMember };
}

export async function joinGroupByCode(
  params: {
    code: string;
    memberName: string;
    avatar: AvatarStyle;
    color: string;
  },
  authUser: AuthUser | null
): Promise<{ space: CalendarSpace; member: SpaceMember }> {
  const cleanCode = params.code.trim().toUpperCase();

  if (!supabase) {
    const db = readLocalDB();
    const found = db.spaces.find((s) => s.code.toUpperCase() === cleanCode);
    if (!found) {
      throw new Error(
        'Kode grup tidak ditemukan di browser ini. Hubungkan Supabase agar kode grup bisa dipakai lintas perangkat.'
      );
    }
    const member: SpaceMember = {
      id: crypto.randomUUID(),
      space_id: found.id,
      name: params.memberName.trim(),
      avatar: params.avatar,
      color: params.color,
      role: 'Anggota',
    };
    db.members.push(member);
    writeLocalDB(db);
    rememberMemberId(found.id, member.id);
    return { space: found, member };
  }

  const { data: foundSpace, error: findErr } = await supabase
    .from('spaces')
    .select('*')
    .eq('code', cleanCode)
    .maybeSingle();

  if (findErr || !foundSpace) {
    throw new Error(`Kode ruang "${cleanCode}" tidak ditemukan. Periksa kembali kodenya.`);
  }

  const space = foundSpace as CalendarSpace;

  // Check if this logged-in user is already a member of this space!
  if (authUser) {
    const { data: existing } = await supabase
      .from('space_members')
      .select('*')
      .eq('space_id', space.id)
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (existing) {
      const existingMember = existing as SpaceMember;
      rememberMemberId(space.id, existingMember.id);
      return { space, member: existingMember };
    }
  }

  // Ensure space is marked collaborative if someone joins it
  if (space.is_personal) {
    await supabase
      .from('spaces')
      .update({ is_personal: false })
      .eq('id', space.id);
    space.is_personal = false;
  }

  const { data: newMember, error: memErr } = await supabase
    .from('space_members')
    .insert([
      {
        space_id: space.id,
        user_id: authUser?.id ?? null,
        name: params.memberName.trim(),
        avatar: params.avatar,
        color: params.color,
        role: 'Anggota',
      },
    ])
    .select()
    .single();

  if (memErr || !newMember) {
    throw memErr ?? new Error('Gagal bergabung ke grup');
  }

  const member = newMember as SpaceMember;
  rememberMemberId(space.id, member.id);
  return { space, member };
}

export async function updateSpace(
  spaceId: string,
  changes: Partial<CalendarSpace>
): Promise<CalendarSpace | null> {
  if (!supabase) {
    const db = readLocalDB();
    let updated: CalendarSpace | null = null;
    db.spaces = db.spaces.map((s) => {
      if (s.id === spaceId) {
        updated = { ...s, ...changes };
        return updated;
      }
      return s;
    });
    writeLocalDB(db);
    return updated;
  }

  const { data, error } = await supabase
    .from('spaces')
    .update(changes)
    .eq('id', spaceId)
    .select()
    .single();

  if (error) return null;
  return data as CalendarSpace;
}

// ======================================================
// SPACE DATA (MEMBERS, ACTIVITIES, MILESTONES)
// ======================================================

export async function fetchSpaceBundle(spaceId: string): Promise<{
  members: SpaceMember[];
  activities: Activity[];
  milestones: MilestoneItem[];
}> {
  if (!supabase) {
    const db = readLocalDB();
    return {
      members: db.members.filter((m) => m.space_id === spaceId),
      activities: db.activities.filter((a) => a.space_id === spaceId),
      milestones: db.milestones
        .filter((ms) => ms.space_id === spaceId)
        .sort((a, b) => a.sort_order - b.sort_order),
    };
  }

  const [mRes, aRes, msRes] = await Promise.all([
    supabase
      .from('space_members')
      .select('*')
      .eq('space_id', spaceId)
      .order('created_at', { ascending: true }),
    supabase
      .from('activities')
      .select('*')
      .eq('space_id', spaceId)
      .order('date', { ascending: true })
      .order('time', { ascending: true }),
    supabase
      .from('milestones')
      .select('*')
      .eq('space_id', spaceId)
      .order('sort_order', { ascending: true }),
  ]);

  return {
    members: (mRes.data ?? []) as SpaceMember[],
    activities: (aRes.data ?? []) as Activity[],
    milestones: (msRes.data ?? []) as MilestoneItem[],
  };
}

export async function addMemberToSpace(
  payload: Omit<SpaceMember, 'id' | 'created_at'>
): Promise<SpaceMember> {
  if (!supabase) {
    const db = readLocalDB();
    const member: SpaceMember = {
      ...payload,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    db.members.push(member);
    const spaceMembers = db.members.filter((m) => m.space_id === payload.space_id);
    if (spaceMembers.length > 1) {
      db.spaces = db.spaces.map((s) =>
        s.id === payload.space_id ? { ...s, is_personal: false } : s
      );
    }
    writeLocalDB(db);
    return member;
  }

  const { data, error } = await supabase
    .from('space_members')
    .insert([payload])
    .select()
    .single();

  if (error || !data) throw error ?? new Error('Gagal tambah anggota');
  await supabase
    .from('spaces')
    .update({ is_personal: false })
    .eq('id', payload.space_id);

  return data as SpaceMember;
}

export async function updateMemberInSpace(
  memberId: string,
  changes: Partial<Pick<SpaceMember, 'name' | 'avatar' | 'color'>>
): Promise<SpaceMember | null> {
  if (!supabase) {
    const db = readLocalDB();
    let updated: SpaceMember | null = null;
    db.members = db.members.map((m) => {
      if (m.id === memberId) {
        updated = { ...m, ...changes };
        return updated;
      }
      return m;
    });
    writeLocalDB(db);
    return updated;
  }

  const { data, error } = await supabase
    .from('space_members')
    .update(changes)
    .eq('id', memberId)
    .select()
    .single();

  if (error) return null;
  return data as SpaceMember;
}

export async function removeMemberFromSpace(memberId: string): Promise<void> {
  if (!supabase) {
    const db = readLocalDB();
    db.members = db.members.filter((m) => m.id !== memberId);
    writeLocalDB(db);
    return;
  }
  await supabase.from('space_members').delete().eq('id', memberId);
}

// ======================================================
// ACTIVITIES CRUD
// ======================================================

export async function createActivity(
  payload: Omit<Activity, 'id' | 'created_at'>
): Promise<Activity> {
  if (!supabase) {
    const db = readLocalDB();
    const item: Activity = {
      ...payload,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    db.activities.push(item);
    writeLocalDB(db);
    return item;
  }

  const { data, error } = await supabase
    .from('activities')
    .insert([payload])
    .select()
    .single();

  if (error || !data) throw error ?? new Error('Gagal simpan kegiatan');
  return data as Activity;
}

export async function updateActivity(
  id: string,
  changes: Partial<Omit<Activity, 'id'>>
): Promise<Activity | null> {
  if (!supabase) {
    const db = readLocalDB();
    let updated: Activity | null = null;
    db.activities = db.activities.map((a) => {
      if (a.id === id) {
        updated = { ...a, ...changes };
        return updated;
      }
      return a;
    });
    writeLocalDB(db);
    return updated;
  }

  const { data, error } = await supabase
    .from('activities')
    .update(changes)
    .eq('id', id)
    .select()
    .single();

  if (error) return null;
  return data as Activity;
}

export async function deleteActivity(id: string): Promise<void> {
  if (!supabase) {
    const db = readLocalDB();
    db.activities = db.activities.filter((a) => a.id !== id);
    writeLocalDB(db);
    return;
  }
  await supabase.from('activities').delete().eq('id', id);
}

// ======================================================
// MILESTONES CRUD
// ======================================================

export async function createMilestone(
  payload: Omit<MilestoneItem, 'id'>
): Promise<MilestoneItem> {
  if (!supabase) {
    const db = readLocalDB();
    const item: MilestoneItem = { ...payload, id: crypto.randomUUID() };
    db.milestones.push(item);
    writeLocalDB(db);
    return item;
  }

  const { data, error } = await supabase
    .from('milestones')
    .insert([payload])
    .select()
    .single();

  if (error || !data) throw error ?? new Error('Gagal tambah tahap target');
  return data as MilestoneItem;
}

export async function updateMilestone(
  id: string,
  changes: Partial<Omit<MilestoneItem, 'id'>>
): Promise<MilestoneItem | null> {
  if (!supabase) {
    const db = readLocalDB();
    let updated: MilestoneItem | null = null;
    db.milestones = db.milestones.map((m) => {
      if (m.id === id) {
        updated = { ...m, ...changes };
        return updated;
      }
      return m;
    });
    writeLocalDB(db);
    return updated;
  }

  const { data, error } = await supabase
    .from('milestones')
    .update(changes)
    .eq('id', id)
    .select()
    .single();

  if (error) return null;
  return data as MilestoneItem;
}

export async function deleteMilestone(id: string): Promise<void> {
  if (!supabase) {
    const db = readLocalDB();
    db.milestones = db.milestones.filter((m) => m.id !== id);
    writeLocalDB(db);
    return;
  }
  await supabase.from('milestones').delete().eq('id', id);
}

// ======================================================
// REALTIME SUBSCRIPTION PER ACTIVE SPACE
// ======================================================

export function subscribeToSpaceRealtime(
  spaceId: string,
  onRefresh: () => void
): () => void {
  if (!supabase) {
    const handler = (e: StorageEvent) => {
      if (e.key === LS_DB) onRefresh();
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }

  const channel = supabase
    .channel(`temuhari-space-${spaceId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'activities', filter: `space_id=eq.${spaceId}` },
      onRefresh
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'space_members', filter: `space_id=eq.${spaceId}` },
      onRefresh
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'milestones', filter: `space_id=eq.${spaceId}` },
      onRefresh
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'spaces', filter: `id=eq.${spaceId}` },
      onRefresh
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
