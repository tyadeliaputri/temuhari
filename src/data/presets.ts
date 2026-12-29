import {
  Activity,
  AvatarStyle,
  CalendarSpace,
  CategoryMeta,
  MilestoneItem,
  SpaceIconId,
  SpaceMember,
} from '../types';

export const AVATAR_OPTIONS: Array<{ id: AvatarStyle; label: string }> = [
  { id: 'initials', label: 'Inisial' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'glasses', label: 'Kacamata' },
  { id: 'headphones', label: 'Headphone' },
  { id: 'cap', label: 'Topi' },
  { id: 'geometric', label: 'Geometris' },
];

export const COLOR_PALETTE = [
  { hex: '#3B49DF', soft: '#EEF0FF', text: '#2E3AC4', name: 'Cobalt' },
  { hex: '#0EA5E9', soft: '#F0F9FF', text: '#0369A1', name: 'Sky' },
  { hex: '#10B981', soft: '#ECFDF5', text: '#047857', name: 'Emerald' },
  { hex: '#F59E0B', soft: '#FFFBEB', text: '#B45309', name: 'Amber' },
  { hex: '#6366F1', soft: '#EEF2FF', text: '#4338CA', name: 'Indigo' },
  { hex: '#475569', soft: '#F1F5F9', text: '#334155', name: 'Slate' },
  { hex: '#E11D48', soft: '#FFF1F2', text: '#BE123C', name: 'Crimson' },
];

export const SPACE_ICONS: Array<{ id: SpaceIconId; label: string }> = [
  { id: 'calendar', label: 'Kalender' },
  { id: 'user', label: 'Pribadi' },
  { id: 'users', label: 'Grup' },
  { id: 'graduation', label: 'Akademik' },
  { id: 'briefcase', label: 'Proyek' },
  { id: 'book', label: 'Belajar' },
  { id: 'target', label: 'Target' },
  { id: 'compass', label: 'Perjalanan' },
  { id: 'layers', label: 'Organisasi' },
  { id: 'coffee', label: 'Kumpul' },
];

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'target',
    label: 'Target',
    icon: 'target',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
  },
  {
    id: 'belajar',
    label: 'Belajar / Tugas',
    icon: 'book',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
  },
  {
    id: 'pertemuan',
    label: 'Pertemuan',
    icon: 'users',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
  },
  {
    id: 'kerjaan',
    label: 'Proyek / Kerja',
    icon: 'briefcase',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
  },
  {
    id: 'nongkrong',
    label: 'Kumpul Tim',
    icon: 'coffee',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  {
    id: 'pribadi',
    label: 'Pribadi',
    icon: 'user',
    bg: 'bg-violet-50',
    text: 'text-violet-700',
  },
];

export const TIME_SLOTS = [
  '08:00',
  '09:30',
  '10:00',
  '11:30',
  '13:00',
  '15:00',
  '17:00',
  '19:00',
  '20:30',
];

export const GROUP_TEMPLATES = [
  {
    id: 'kosong',
    label: 'Ruang Bebas',
    icon: 'layers' as SpaceIconId,
    desc: 'Mulai bersih untuk agenda tim, komunitas, atau proyek apa saja.',
    targetTitle: 'Target Bersama',
    milestones: [
      { label: 'Tentukan rencana awal', icon: 'target' as SpaceIconId, desc: 'Sepakati jadwal dan prioritas utama' },
      { label: 'Eksekusi tahap pertama', icon: 'layers' as SpaceIconId, desc: 'Mulai kerjakan langkah inti bersama' },
      { label: 'Evaluasi progres', icon: 'book' as SpaceIconId, desc: 'Cek perkembangan dan saling bantu' },
      { label: 'Target tercapai', icon: 'calendar' as SpaceIconId, desc: 'Tutup rangkaian kegiatan dengan rapi' },
    ],
  },
  {
    id: 'skom',
    label: 'Skripsi / Akademik',
    icon: 'graduation' as SpaceIconId,
    desc: 'Cocok untuk tim bimbingan, seminar proposal, dan sidang akhir.',
    targetTitle: 'Target Seminar Proposal',
    milestones: [
      { label: 'Judul disetujui', icon: 'book' as SpaceIconId, desc: 'Topik dan judul resmi ACC' },
      { label: 'Bab 1 sampai 3 selesai', icon: 'layers' as SpaceIconId, desc: 'Draft proposal lengkap dan rapi' },
      { label: 'ACC pembimbing', icon: 'target' as SpaceIconId, desc: 'Siap mendaftar seminar proposal' },
      { label: 'Seminar proposal', icon: 'users' as SpaceIconId, desc: 'Presentasi dan revisi proposal' },
      { label: 'Sistem dan Bab 4–5', icon: 'briefcase' as SpaceIconId, desc: 'Implementasi dan pengujian hasil' },
      { label: 'Sidang akhir & lulus', icon: 'graduation' as SpaceIconId, desc: 'Tahap akhir menuju gelar sarjana' },
    ],
  },
  {
    id: 'trip',
    label: 'Acara / Perjalanan',
    icon: 'compass' as SpaceIconId,
    desc: 'Susun itinerary, jadwal keberangkatan, dan pembagian tugas.',
    targetTitle: 'Hari Keberangkatan',
    milestones: [
      { label: 'Tentukan tanggal dan lokasi', icon: 'calendar' as SpaceIconId, desc: 'Cocokkan jadwal semua anggota' },
      { label: 'Konfirmasi tiket dan tempat', icon: 'briefcase' as SpaceIconId, desc: 'Amankan akomodasi lebih awal' },
      { label: 'Finalisasi itinerary', icon: 'compass' as SpaceIconId, desc: 'Susun urutan kegiatan harian' },
      { label: 'Pelaksanaan acara', icon: 'users' as SpaceIconId, desc: 'Semua siap berangkat sesuai rencana' },
    ],
  },
];

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TEMU-${suffix}`;
}

export function getColorMeta(hex: string) {
  return (
    COLOR_PALETTE.find((c) => c.hex.toLowerCase() === hex.toLowerCase()) ?? {
      hex,
      soft: '#EEF2FF',
      text: hex,
      name: 'Custom',
    }
  );
}

export function getCategoryById(id: string): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function buildInitialPersonalSeed(): {
  space: CalendarSpace;
  members: SpaceMember[];
  activities: Activity[];
  milestones: MilestoneItem[];
} {
  const now = new Date();
  const shiftDay = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return formatDateISO(d);
  };

  const spaceId = 'personal-space-default';
  const meId = 'member-me-default';

  const space: CalendarSpace = {
    id: spaceId,
    code: generateInviteCode(),
    name: 'Ruang Pribadi',
    emoji: 'calendar',
    description: 'Catat agenda harian, jadwal penting, dan target pribadimu secara terstruktur.',
    is_personal: true,
    target_title: 'Target Bulan Ini',
    target_date: shiftDay(21),
    cheers: 5,
    created_at: new Date().toISOString(),
  };

  const members: SpaceMember[] = [
    {
      id: meId,
      space_id: spaceId,
      name: 'Saya',
      avatar: 'initials',
      color: '#3B49DF',
      role: 'Pemilik Ruang',
    },
  ];

  const activities: Activity[] = [
    {
      id: 'seed-p-1',
      space_id: spaceId,
      title: 'Tinjau rencana mingguan dan prioritas utama',
      date: shiftDay(0),
      time: '09:30',
      member_id: meId,
      category: 'target',
      note: 'Susun 3 prioritas utama minggu ini agar lebih terfokus.',
      done: true,
    },
    {
      id: 'seed-p-2',
      space_id: spaceId,
      title: 'Kerjakan tugas utama dan rapikan catatan',
      date: shiftDay(0),
      time: '13:00',
      member_id: meId,
      category: 'belajar',
      note: 'Gunakan sesi fokus 25 menit dan istirahat singkat.',
      done: false,
    },
    {
      id: 'seed-p-3',
      space_id: spaceId,
      title: 'Olahraga ringan sore',
      date: shiftDay(0),
      time: '17:00',
      member_id: meId,
      category: 'pribadi',
      note: 'Peregangan atau jalan santai 30 menit.',
      done: false,
    },
    {
      id: 'seed-p-4',
      space_id: spaceId,
      title: 'Diskusi jadwal bersama tim',
      date: shiftDay(2),
      time: '15:00',
      member_id: meId,
      category: 'pertemuan',
      note: 'Gunakan tombol Buat Grup di sidebar untuk kalender bersama.',
      done: false,
    },
  ];

  const milestones: MilestoneItem[] = [
    {
      id: 'ms-p-1',
      space_id: spaceId,
      label: 'Susun prioritas bulan ini',
      emoji: 'target',
      description: 'Tentukan fokus utama agar jadwal lebih terarah',
      completed_by: [meId],
      sort_order: 0,
    },
    {
      id: 'ms-p-2',
      space_id: spaceId,
      label: 'Selesaikan tugas besar minggu ini',
      emoji: 'book',
      description: 'Kerjakan bertahap setiap hari dengan konsisten',
      completed_by: [],
      sort_order: 1,
    },
    {
      id: 'ms-p-3',
      space_id: spaceId,
      label: 'Jaga rutinitas istirahat dan olahraga',
      emoji: 'calendar',
      description: 'Seimbangkan produktivitas dan waktu istirahat',
      completed_by: [],
      sort_order: 2,
    },
    {
      id: 'ms-p-4',
      space_id: spaceId,
      label: 'Evaluasi progres akhir bulan',
      emoji: 'layers',
      description: 'Tinjau hasil dan siapkan rencana bulan berikutnya',
      completed_by: [],
      sort_order: 3,
    },
  ];

  return { space, members, activities, milestones };
}
