import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Activity,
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
const LS_SAVED_SPACE_IDS = 'temuhari_saved_spaces_v1';
const LS_MY_MEMBER_MAP = 'temuhari_my_member_map_v1';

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

export function getSavedSpaceIds(): string[] {
  try {
    const raw = localStorage.getItem(LS_SAVED_SPACE_IDS);
    if (raw) return JSON.parse(raw) as string[];
  } catch {
    // ignore
  }
  return [];
}

export function rememberSpaceId(spaceId: string) {
  const current = getSavedSpaceIds();
  if (!current.includes(spaceId)) {
    localStorage.setItem(LS_SAVED_SPACE_IDS, JSON.stringify([...current, spaceId]));
  }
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
// SPACES
// ======================================================

export async function fetchUserSpaces(): Promise<CalendarSpace[]> {
  if (!supabase) {
    return readLocalDB().spaces;
  }

  const savedIds = getSavedSpaceIds();
  if (savedIds.length === 0) {
    // First visit on Supabase: create personal space automatically
    const seed = buildInitialPersonalSeed();
    const { data: createdSpace, error } = await supabase
      .from('spaces')
      .insert([
        {
          code: seed.space.code,
          name: seed.space.name,
          emoji: seed.space.emoji,
          description: seed.space.description,
          is_personal: true,
          target_title: seed.space.target_title,
          target_date: seed.space.target_date,
          cheers: seed.space.cheers,
        },
      ])
      .select()
      .single();

    if (error || !createdSpace) {
      console.error('Supabase fallback to local:', error);
      return readLocalDB().spaces;
    }

    const space = createdSpace as CalendarSpace;
    rememberSpaceId(space.id);

    const { data: createdMember } = await supabase
      .from('space_members')
      .insert([
        {
          space_id: space.id,
          name: 'Saya',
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
          completed_by: idx === 0 ? [createdMember.id] : [],
          sort_order: idx,
        }))
      );
    }

    return [space];
  }

  const { data, error } = await supabase
    .from('spaces')
    .select('*')
    .in('id', savedIds)
    .order('created_at', { ascending: true });

  if (error || !data || data.length === 0) {
    return readLocalDB().spaces;
  }
  return data as CalendarSpace[];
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
  payload: CreateGroupPayload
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
        target_title: template.targetTitle,
        target_date: targetDate,
        cheers: 0,
      },
    ])
    .select()
    .single();

  if (spaceErr || !spaceData) throw spaceErr ?? new Error('Gagal membuat grup');
  const space = spaceData as CalendarSpace;
  rememberSpaceId(space.id);

  const memberRows = [
    {
      space_id: space.id,
      name: payload.creatorName,
      avatar: payload.creatorAvatar,
      color: payload.creatorColor,
      role: 'Pembuat Grup',
    },
    ...(payload.extraMembers ?? [])
      .filter((m) => m.name.trim())
      .map((m) => ({
        space_id: space.id,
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

export async function joinGroupByCode(params: {
  code: string;
  memberName: string;
  avatar: AvatarStyle;
  color: string;
}): Promise<{ space: CalendarSpace; member: SpaceMember }> {
  const cleanCode = params.code.trim().toUpperCase();

  if (!supabase) {
    const db = readLocalDB();
    const found = db.spaces.find((s) => s.code.toUpperCase() === cleanCode);
    if (!found) {
      throw new Error(
        'Kode grup tidak ditemukan di browser ini. Hubungkan Supabase agar kode grup bisa dipakai lintas HP/laptop!'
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
    throw new Error(`Kode ruang "${cleanCode}" tidak ditemukan. Cek lagi kodenya ya!`);
  }

  const space = foundSpace as CalendarSpace;
  rememberSpaceId(space.id);

  const { data: newMember, error: memErr } = await supabase
    .from('space_members')
    .insert([
      {
        space_id: space.id,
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
    // If adding a 2nd person to personal space, mark it collaborative automatically!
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
// FLEXIBLE MILESTONES CRUD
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
