import { Activity, CalendarSpace, MilestoneItem, SpaceMember, ThemeId } from '../types';
import { formatDateISO, getColorMeta } from '../data/presets';
import { isSupabaseConfigured, supabase } from './supabase';

export const FIGJAM_BUCKET = 'figjam-snapshots';
export const POSTER_WIDTH = 1200;
export const POSTER_HEIGHT = 760;
const POSTER_SCALE = 2; // 2400x1520 crisp Retina PNG for FigJam zoom

const LS_AUTO_SYNC = 'temuhari_figjam_autosync_v1';
const LS_LAST_SYNC = 'temuhari_figjam_lastsync_v1';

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

export interface SnapshotInput {
  space: CalendarSpace;
  members: SpaceMember[];
  activities: Activity[];
  milestones: MilestoneItem[];
  viewYear: number;
  viewMonth: number;
  selectedDate: string;
  theme: ThemeId;
}

export interface SnapshotMeta {
  spaceCode: string;
  spaceName: string;
  theme: ThemeId;
  monthLabel: string;
  imageUrl: string;
  width: number;
  height: number;
  updatedAt: string;
  stats: {
    totalActivities: number;
    doneActivities: number;
    memberCount: number;
    milestoneCount: number;
  };
}

export function getSupabaseProjectUrl(): string {
  return ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || '').replace(/\/+$/, '');
}

export function getFigJamSnapshotUrls(spaceCode: string): {
  imageUrl: string;
  metaUrl: string;
  imagePath: string;
  metaPath: string;
} {
  const safeCode = spaceCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const baseUrl = getSupabaseProjectUrl();
  const imagePath = `${safeCode}/latest.png`;
  const metaPath = `${safeCode}/meta.json`;
  const imageUrl = baseUrl
    ? `${baseUrl}/storage/v1/object/public/${FIGJAM_BUCKET}/${imagePath}`
    : '';
  const metaUrl = baseUrl
    ? `${baseUrl}/storage/v1/object/public/${FIGJAM_BUCKET}/${metaPath}`
    : '';
  return { imageUrl, metaUrl, imagePath, metaPath };
}

export function isFigJamAutoSyncEnabled(spaceId: string): boolean {
  try {
    const raw = localStorage.getItem(LS_AUTO_SYNC);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, boolean>;
    return Boolean(map[spaceId]);
  } catch {
    return false;
  }
}

export function setFigJamAutoSyncEnabled(spaceId: string, enabled: boolean): void {
  try {
    const raw = localStorage.getItem(LS_AUTO_SYNC);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    map[spaceId] = enabled;
    localStorage.setItem(LS_AUTO_SYNC, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getLastFigJamSync(spaceId: string): string | null {
  try {
    const raw = localStorage.getItem(LS_LAST_SYNC);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[spaceId] ?? null;
  } catch {
    return null;
  }
}

function setLastFigJamSync(spaceId: string, iso: string): void {
  try {
    const raw = localStorage.getItem(LS_LAST_SYNC);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[spaceId] = iso;
    localStorage.setItem(LS_LAST_SYNC, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

// ======================================================
// CANVAS 2D HELPERS
// ======================================================

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + '…').width > maxWidth) {
    s = s.slice(0, -1);
  }
  return s.trimEnd() + '…';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  if (!m || !d) return iso;
  return `${d} ${MONTHS_ID[m - 1].slice(0, 3)}`;
}

// ======================================================
// RENDER TEMUHARI POSTER TO CANVAS (2x RETINA PNG)
// ======================================================

export async function renderFigJamPosterCanvas(
  input: SnapshotInput
): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { space, members, activities, milestones, viewYear, viewMonth, theme } = input;
  const isSky = theme === 'sky';
  const today = new Date();
  const todayISO = formatDateISO(today);

  const palette = isSky
    ? {
        bgStart: '#EAF0FF',
        bgEnd: '#F4F7FF',
        card: '#FFFFFF',
        cardBorder: '#DDE5FB',
        accent: '#3B49DF',
        accentDark: '#2E3AC4',
        accentSoft: '#EEF1FF',
        accentText: '#3B49DF',
        gold: '#FFC83D',
        ink: '#0F172A',
        muted: '#64748B',
        subtle: '#94A3B8',
        divider: '#EEF2F7',
        todayBg: '#FFFBEB',
        todayBorder: '#FCD34D',
        weekend: '#E11D48',
        pillBg: '#EEF2FF',
      }
    : {
        bgStart: '#F4F0E8',
        bgEnd: '#F9F7F2',
        card: '#FFFFFF',
        cardBorder: '#E7DFD2',
        accent: '#8C4A32',
        accentDark: '#733B27',
        accentSoft: '#F5EDE5',
        accentText: '#8C4A32',
        gold: '#E3A857',
        ink: '#2D241E',
        muted: '#6F5E52',
        subtle: '#9D8C7F',
        divider: '#F0EAE0',
        todayBg: '#FBF0E8',
        todayBorder: '#D98B6C',
        weekend: '#BE123C',
        pillBg: '#ECEFE6',
      };

  const displayFont = '"DM Sans", "Inter", system-ui, -apple-system, sans-serif';
  const bodyFont = '"Inter", system-ui, -apple-system, sans-serif';

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_WIDTH * POSTER_SCALE;
  canvas.height = POSTER_HEIGHT * POSTER_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak didukung browser ini.');

  ctx.scale(POSTER_SCALE, POSTER_SCALE);
  ctx.textBaseline = 'middle';

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  bgGrad.addColorStop(0, palette.bgStart);
  bgGrad.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Subtle decorative circles
  ctx.save();
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.045;
  ctx.beginPath();
  ctx.arc(POSTER_WIDTH - 90, 40, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, POSTER_HEIGHT - 30, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer shell card
  const shellX = 28;
  const shellY = 26;
  const shellW = POSTER_WIDTH - 56;
  const shellH = POSTER_HEIGHT - 52;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, shellX, shellY, shellW, shellH, 28);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.restore();

  roundRect(ctx, shellX, shellY, shellW, shellH, 28);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  // ------------------------------------------------------
  // HEADER BAND
  // ------------------------------------------------------
  const padX = shellX + 34;
  const headerY = shellY + 26;

  // Brand icon box
  const iconBoxSize = 46;
  const iconGrad = ctx.createLinearGradient(
    padX,
    headerY,
    padX + iconBoxSize,
    headerY + iconBoxSize
  );
  iconGrad.addColorStop(0, palette.accent);
  iconGrad.addColorStop(1, palette.accentDark);
  roundRect(ctx, padX, headerY, iconBoxSize, iconBoxSize, 14);
  ctx.fillStyle = iconGrad;
  ctx.fill();

  // Calendar icon glyph inside box
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 2.4;
  roundRect(ctx, padX + 12, headerY + 14, 22, 20, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(padX + 12, headerY + 21);
  ctx.lineTo(padX + 34, headerY + 21);
  ctx.moveTo(padX + 18, headerY + 11);
  ctx.lineTo(padX + 18, headerY + 16);
  ctx.moveTo(padX + 28, headerY + 11);
  ctx.lineTo(padX + 28, headerY + 16);
  ctx.stroke();

  // Space Title & Subtitle
  const titleX = padX + iconBoxSize + 16;
  ctx.font = `700 28px ${displayFont}`;
  ctx.fillStyle = palette.ink;
  const spaceTitle = truncateText(ctx, space.name, 460);
  ctx.fillText(spaceTitle, titleX, headerY + 16);

  // Badge next to title
  const titleW = ctx.measureText(spaceTitle).width;
  const badgeText = space.is_personal ? 'PRIBADI' : `GRUP • ${members.length} ANGGOTA`;
  ctx.font = `700 10px ${bodyFont}`;
  const badgeW = ctx.measureText(badgeText).width + 20;
  roundRect(ctx, titleX + titleW + 12, headerY + 6, badgeW, 20, 10);
  ctx.fillStyle = space.is_personal ? '#F1F5F9' : '#ECFDF5';
  ctx.fill();
  ctx.fillStyle = space.is_personal ? '#475569' : '#047857';
  ctx.fillText(badgeText, titleX + titleW + 22, headerY + 16);

  ctx.font = `500 13px ${bodyFont}`;
  ctx.fillStyle = palette.muted;
  const descText =
    space.description?.trim() || 'TemuHari — Kalender Pribadi & Ruang Bersama';
  ctx.fillText(truncateText(ctx, descText, 560), titleX, headerY + 38);

  // Right-side Target Countdown Pill + Timestamp
  let daysToTarget: number | null = null;
  if (space.target_date) {
    const [ty, tm, td] = space.target_date.split('-').map(Number);
    if (ty && tm && td) {
      const target = new Date(ty, tm - 1, td);
      const nowDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      daysToTarget = Math.ceil(
        (target.getTime() - nowDay.getTime()) / (1000 * 60 * 60 * 24)
      );
    }
  }

  const countdownLabel =
    daysToTarget === null
      ? 'Belum diatur'
      : daysToTarget > 0
      ? `H-${daysToTarget} hari`
      : daysToTarget === 0
      ? 'Hari ini!'
      : 'Selesai ✓';

  const pillRight = shellX + shellW - 34;
  ctx.font = `600 12px ${bodyFont}`;
  const tTitle = truncateText(ctx, space.target_title || 'Target', 190);
  const tTitleW = ctx.measureText(tTitle + ': ').width;
  ctx.font = `800 13px ${bodyFont}`;
  const tValW = ctx.measureText(countdownLabel).width;
  const targetPillW = Math.min(340, tTitleW + tValW + 46);

  roundRect(ctx, pillRight - targetPillW, headerY + 2, targetPillW, 38, 14);
  ctx.fillStyle = palette.accentSoft;
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Small gold dot
  ctx.beginPath();
  ctx.arc(pillRight - targetPillW + 18, headerY + 21, 5, 0, Math.PI * 2);
  ctx.fillStyle = palette.gold;
  ctx.fill();

  ctx.font = `600 12px ${bodyFont}`;
  ctx.fillStyle = palette.muted;
  ctx.fillText(tTitle + ': ', pillRight - targetPillW + 31, headerY + 21);
  ctx.font = `800 13px ${bodyFont}`;
  ctx.fillStyle = palette.accentText;
  ctx.fillText(countdownLabel, pillRight - targetPillW + 31 + tTitleW, headerY + 21);

  // Header bottom divider
  const contentTop = headerY + 70;
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, contentTop - 10);
  ctx.lineTo(pillRight, contentTop - 10);
  ctx.stroke();

  // ------------------------------------------------------
  // TWO-COLUMN BODY: LEFT = CALENDAR GRID, RIGHT = AGENDA & PROGRESS
  // ------------------------------------------------------
  const bodyGap = 24;
  const calW = 682;
  const sideX = padX + calW + bodyGap;
  const sideW = pillRight - sideX;
  const bodyH = shellY + shellH - 44 - contentTop;

  // Prepare lookups
  const memberMap = new Map<string, SpaceMember>();
  for (const m of members) memberMap.set(m.id, m);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthActivities = activities
    .filter((a) => a.date.startsWith(monthPrefix))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));

  const byDate = new Map<string, Activity[]>();
  for (const act of activities) {
    const arr = byDate.get(act.date) ?? [];
    arr.push(act);
    byDate.set(act.date, arr);
  }

  // ---- LEFT: CALENDAR CARD ----
  roundRect(ctx, padX, contentTop, calW, bodyH, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const calPad = 22;
  ctx.font = `700 22px ${displayFont}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(`${MONTHS_ID[viewMonth]} ${viewYear}`, padX + calPad, contentTop + 28);

  // Month stats pill
  const doneInMonth = monthActivities.filter((a) => a.done).length;
  const monthStatText = `${doneInMonth}/${monthActivities.length} selesai`;
  ctx.font = `700 11.5px ${bodyFont}`;
  const statW = ctx.measureText(monthStatText).width + 24;
  roundRect(ctx, padX + calW - calPad - statW, contentTop + 15, statW, 26, 13);
  ctx.fillStyle = palette.accentSoft;
  ctx.fill();
  ctx.fillStyle = palette.accentText;
  ctx.fillText(monthStatText, padX + calW - calPad - statW + 12, contentTop + 28);

  // Weekday header
  const gridX = padX + calPad;
  const gridW = calW - calPad * 2;
  const colW = gridW / 7;
  const weekdayY = contentTop + 62;

  ctx.textAlign = 'center';
  ctx.font = `700 11.5px ${bodyFont}`;
  WEEKDAYS_ID.forEach((label, idx) => {
    ctx.fillStyle = idx >= 5 ? palette.weekend : palette.muted;
    ctx.fillText(label, gridX + idx * colW + colW / 2, weekdayY);
  });

  // Build calendar cells
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

  const cells: Array<{
    iso: string;
    day: number;
    inMonth: boolean;
    col: number;
  }> = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = new Date(viewYear, viewMonth - 1, daysInPrev - i);
    cells.push({
      iso: formatDateISO(d),
      day: d.getDate(),
      inMonth: false,
      col: (d.getDay() + 6) % 7,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(viewYear, viewMonth, d);
    cells.push({
      iso: formatDateISO(dt),
      day: d,
      inMonth: true,
      col: (dt.getDay() + 6) % 7,
    });
  }
  const rows = cells.length <= 35 ? 5 : 6;
  const targetLen = rows * 7;
  let nextDay = 1;
  while (cells.length < targetLen) {
    const dt = new Date(viewYear, viewMonth + 1, nextDay++);
    cells.push({
      iso: formatDateISO(dt),
      day: dt.getDate(),
      inMonth: false,
      col: (dt.getDay() + 6) % 7,
    });
  }

  const gridTop = weekdayY + 18;
  const gridAvailH = bodyH - (gridTop - contentTop) - 42;
  const cellGap = 6;
  const rowH = (gridAvailH - cellGap * (rows - 1)) / rows;

  cells.forEach((cell, idx) => {
    const r = Math.floor(idx / 7);
    const c = idx % 7;
    const x = gridX + c * colW + cellGap / 2;
    const y = gridTop + r * (rowH + cellGap);
    const w = colW - cellGap;
    const h = rowH;

    const items = byDate.get(cell.iso) ?? [];
    const isToday = cell.iso === todayISO;
    const allDone = items.length > 0 && items.every((a) => a.done);

    ctx.save();
    if (!cell.inMonth) ctx.globalAlpha = 0.35;

    roundRect(ctx, x, y, w, h, 12);
    if (isToday) {
      ctx.fillStyle = palette.todayBg;
      ctx.fill();
      ctx.strokeStyle = palette.todayBorder;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (items.length > 0) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Day number
    ctx.textAlign = 'left';
    if (isToday) {
      ctx.beginPath();
      ctx.arc(x + 17, y + 16, 11, 0, Math.PI * 2);
      ctx.fillStyle = palette.gold;
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center';
      ctx.font = `800 11.5px ${bodyFont}`;
      ctx.fillText(String(cell.day), x + 17, y + 16.5);
    } else {
      ctx.font = `700 12px ${bodyFont}`;
      ctx.fillStyle = cell.col >= 5 ? palette.weekend : palette.ink;
      ctx.fillText(String(cell.day), x + 10, y + 16);
    }

    // Done checkmark badge on top-right
    if (allDone) {
      ctx.textAlign = 'right';
      ctx.font = `800 11px ${bodyFont}`;
      ctx.fillStyle = '#10B981';
      ctx.fillText('✓', x + w - 8, y + 16);
    }

    // Activity preview chips inside cell (up to 2)
    ctx.textAlign = 'left';
    const maxChips = rows === 6 ? 1 : 2;
    const chipStartY = y + 32;
    const chipH = 16;
    const chipGap = 3;

    items.slice(0, maxChips).forEach((act, aIdx) => {
      const cy = chipStartY + aIdx * (chipH + chipGap);
      if (cy + chipH > y + h - 4) return;
      const member = memberMap.get(act.member_id);
      const colHex =
        act.member_id === 'everyone' ? '#10B981' : member?.color ?? palette.accent;
      const meta = getColorMeta(colHex);

      roundRect(ctx, x + 5, cy, w - 10, chipH, 5);
      ctx.fillStyle = act.done ? '#ECFDF5' : meta.soft;
      ctx.fill();

      // Tiny color dot
      ctx.beginPath();
      ctx.arc(x + 11, cy + chipH / 2, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = act.done ? '#10B981' : colHex;
      ctx.fill();

      ctx.font = `600 9px ${bodyFont}`;
      ctx.fillStyle = act.done ? '#047857' : meta.text;
      const label = truncateText(ctx, act.title, w - 24);
      ctx.fillText(label, x + 16.5, cy + chipH / 2 + 0.5);
    });

    if (items.length > maxChips) {
      ctx.font = `700 9px ${bodyFont}`;
      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'right';
      ctx.fillText(`+${items.length - maxChips}`, x + w - 7, y + h - 10);
    }

    ctx.restore();
  });

  // Calendar bottom legend
  ctx.textAlign = 'left';
  const legendY = contentTop + bodyH - 20;
  let lx = gridX;
  const legendItems = [
    { color: palette.gold, label: 'Hari ini' },
    { color: '#10B981', label: 'Selesai (✓)' },
    ...members.slice(0, 4).map((m) => ({ color: m.color, label: m.name })),
  ];
  legendItems.forEach((it) => {
    ctx.beginPath();
    ctx.arc(lx + 5, legendY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = it.color;
    ctx.fill();
    ctx.font = `600 11px ${bodyFont}`;
    ctx.fillStyle = palette.muted;
    ctx.fillText(it.label, lx + 14, legendY);
    lx += ctx.measureText(it.label).width + 30;
  });

  // ---- RIGHT TOP: AGENDA TERDEKAT / BULAN INI ----
  const agendaH = 342;
  roundRect(ctx, sideX, contentTop, sideW, agendaH, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const sPad = 20;
  ctx.font = `700 16px ${displayFont}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText('Agenda Bulan Ini', sideX + sPad, contentTop + 26);

  ctx.textAlign = 'right';
  ctx.font = `600 11px ${bodyFont}`;
  ctx.fillStyle = palette.subtle;
  ctx.fillText(`${monthActivities.length} kegiatan`, sideX + sideW - sPad, contentTop + 26);
  ctx.textAlign = 'left';

  // Prioritize upcoming/undone activities, then done
  const sortedAgenda = [...monthActivities].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
  });

  const agendaList = sortedAgenda.slice(0, 6);
  if (agendaList.length === 0) {
    ctx.font = `500 13px ${bodyFont}`;
    ctx.fillStyle = palette.subtle;
    ctx.textAlign = 'center';
    ctx.fillText('Belum ada agenda bulan ini.', sideX + sideW / 2, contentTop + agendaH / 2);
    ctx.textAlign = 'left';
  } else {
    const itemH = 44;
    const itemGap = 6;
    agendaList.forEach((act, idx) => {
      const iy = contentTop + 48 + idx * (itemH + itemGap);
      const member = memberMap.get(act.member_id);
      const colHex =
        act.member_id === 'everyone' ? '#10B981' : member?.color ?? palette.accent;

      roundRect(ctx, sideX + 14, iy, sideW - 28, itemH, 12);
      ctx.fillStyle = act.done ? '#F8FAFC' : '#F8FAFF';
      ctx.fill();
      ctx.strokeStyle = act.done ? '#E2E8F0' : palette.divider;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Status circle
      ctx.beginPath();
      ctx.arc(sideX + 32, iy + itemH / 2, 7.5, 0, Math.PI * 2);
      if (act.done) {
        ctx.fillStyle = '#10B981';
        ctx.fill();
        ctx.font = `800 9.5px ${bodyFont}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText('✓', sideX + 32, iy + itemH / 2 + 0.5);
        ctx.textAlign = 'left';
      } else {
        ctx.strokeStyle = colHex;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Title
      ctx.font = `700 12px ${bodyFont}`;
      ctx.fillStyle = act.done ? palette.subtle : palette.ink;
      const maxTitleW = sideW - 140;
      ctx.fillText(truncateText(ctx, act.title, maxTitleW), sideX + 48, iy + 15);

      // Subline: member + time
      const who = act.member_id === 'everyone' ? 'Semua' : member?.name ?? 'Anggota';
      ctx.font = `500 10.5px ${bodyFont}`;
      ctx.fillStyle = palette.muted;
      ctx.fillText(
        truncateText(ctx, `${who} • ${act.time || 'Seharian'}`, maxTitleW),
        sideX + 48,
        iy + 30
      );

      // Date pill on right
      const dLabel = formatShortDate(act.date);
      ctx.font = `700 10.5px ${bodyFont}`;
      const dw = ctx.measureText(dLabel).width + 14;
      roundRect(ctx, sideX + sideW - 24 - dw, iy + 11, dw, 22, 8);
      ctx.fillStyle = act.date === todayISO ? palette.gold : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = act.date === todayISO ? palette.gold : '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = act.date === todayISO ? '#0F172A' : palette.muted;
      ctx.textAlign = 'center';
      ctx.fillText(dLabel, sideX + sideW - 24 - dw / 2, iy + 22);
      ctx.textAlign = 'left';
    });
  }

  // ---- RIGHT BOTTOM: PROGRESS ANGGOTA & MILESTONE ----
  const progY = contentTop + agendaH + 16;
  const progH = contentTop + bodyH - progY;
  roundRect(ctx, sideX, progY, sideW, progH, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = `700 15.5px ${displayFont}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText('Progress Tim & Target', sideX + sPad, progY + 25);

  // Member progress bars (up to 4)
  let curY = progY + 50;
  members.slice(0, 4).forEach((m) => {
    const mActs = activities.filter((a) => a.member_id === m.id || a.member_id === 'everyone');
    const mDone = mActs.filter((a) => a.done).length;
    const pct = mActs.length === 0 ? 0 : Math.round((mDone / mActs.length) * 100);

    // Avatar circle
    ctx.beginPath();
    ctx.arc(sideX + 30, curY + 7, 11, 0, Math.PI * 2);
    ctx.fillStyle = m.color;
    ctx.fill();
    ctx.font = `800 9.5px ${bodyFont}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(getInitials(m.name), sideX + 30, curY + 7.5);
    ctx.textAlign = 'left';

    // Name & count
    ctx.font = `700 11.5px ${bodyFont}`;
    ctx.fillStyle = palette.ink;
    ctx.fillText(truncateText(ctx, m.name, 140), sideX + 49, curY + 1);

    ctx.textAlign = 'right';
    ctx.font = `700 10.5px ${bodyFont}`;
    ctx.fillStyle = palette.muted;
    ctx.fillText(`${mDone}/${mActs.length} (${pct}%)`, sideX + sideW - 20, curY + 1);
    ctx.textAlign = 'left';

    // Bar track
    const barX = sideX + 49;
    const barW = sideW - 69;
    roundRect(ctx, barX, curY + 11, barW, 6.5, 4);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();

    if (pct > 0) {
      roundRect(ctx, barX, curY + 11, Math.max(8, (barW * pct) / 100), 6.5, 4);
      ctx.fillStyle = m.color;
      ctx.fill();
    }

    curY += 34;
  });

  // Overall Milestone strip at bottom of progress card
  if (milestones.length > 0 && curY + 34 <= progY + progH) {
    const totalChecks = milestones.length * Math.max(1, members.length);
    const doneChecks = milestones.reduce(
      (sum, ms) => sum + Math.min((ms.completed_by ?? []).length, Math.max(1, members.length)),
      0
    );
    const msPct = Math.round((doneChecks / totalChecks) * 100);

    const msBoxY = progY + progH - 44;
    roundRect(ctx, sideX + 16, msBoxY, sideW - 32, 30, 10);
    ctx.fillStyle = palette.accentSoft;
    ctx.fill();
    ctx.font = `700 11px ${bodyFont}`;
    ctx.fillStyle = palette.accentText;
    ctx.fillText(`🎯 ${milestones.length} Tahap Target`, sideX + 28, msBoxY + 15);
    ctx.textAlign = 'right';
    ctx.fillText(`${msPct}% tercapai`, sideX + sideW - 28, msBoxY + 15);
    ctx.textAlign = 'left';
  }

  // ------------------------------------------------------
  // FOOTER
  // ------------------------------------------------------
  const footY = shellY + shellH - 22;
  ctx.font = `600 11px ${bodyFont}`;
  ctx.fillStyle = palette.subtle;
  ctx.textAlign = 'left';
  const nowStr = today.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.fillText(`TemuHari • Diperbarui ${nowStr}`, padX, footY);

  ctx.textAlign = 'right';
  ctx.fillText(`Kode Ruang: ${space.code}  •  temuhari-ten.vercel.app`, pillRight, footY);

  return canvas;
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat file PNG dari kanvas.'));
      },
      'image/png',
      1
    );
  });
}

// ======================================================
// ACTIONS: UPLOAD TO SUPABASE, COPY, DOWNLOAD
// ======================================================

export async function uploadFigJamSnapshot(input: SnapshotInput): Promise<SnapshotMeta> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('Supabase belum terhubung. Pakai tombol "Salin Gambar" dulu.');
  }

  const canvas = await renderFigJamPosterCanvas(input);
  const pngBlob = await canvasToPngBlob(canvas);
  const { imageUrl, metaUrl, imagePath, metaPath } = getFigJamSnapshotUrls(input.space.code);

  // 1. Upload PNG image (upsert so storage stays clean!)
  const { error: imgErr } = await supabase.storage
    .from(FIGJAM_BUCKET)
    .upload(imagePath, pngBlob, {
      contentType: 'image/png',
      cacheControl: '0',
      upsert: true,
    });

  if (imgErr) {
    if (imgErr.message.toLowerCase().includes('bucket') || imgErr.message.toLowerCase().includes('not found')) {
      throw new Error(
        'Bucket "figjam-snapshots" belum dibuat di Supabase. Jalankan file supabase-figjam-storage.sql di SQL Editor Supabase terlebih dahulu.'
      );
    }
    throw imgErr;
  }

  // 2. Upload meta.json with versioned timestamp (cache-busting for FigJam Widget)
  const updatedAt = new Date().toISOString();
  const meta: SnapshotMeta = {
    spaceCode: input.space.code.toUpperCase(),
    spaceName: input.space.name,
    theme: input.theme,
    monthLabel: `${MONTHS_ID[input.viewMonth]} ${input.viewYear}`,
    imageUrl: `${imageUrl}?v=${Date.now()}`,
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    updatedAt,
    stats: {
      totalActivities: input.activities.length,
      doneActivities: input.activities.filter((a) => a.done).length,
      memberCount: input.members.length,
      milestoneCount: input.milestones.length,
    },
  };

  const metaBlob = new Blob([JSON.stringify(meta, null, 2)], {
    type: 'application/json',
  });

  const { error: metaErr } = await supabase.storage
    .from(FIGJAM_BUCKET)
    .upload(metaPath, metaBlob, {
      contentType: 'application/json',
      cacheControl: '0',
      upsert: true,
    });

  if (metaErr) {
    throw metaErr;
  }

  setLastFigJamSync(input.space.id, updatedAt);
  void metaUrl;
  return meta;
}

export async function copySnapshotToClipboard(input: SnapshotInput): Promise<void> {
  const canvas = await renderFigJamPosterCanvas(input);
  const blob = await canvasToPngBlob(canvas);
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    throw new Error('Browser ini tidak mendukung salin gambar langsung. Pakai tombol Unduh PNG.');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

export async function downloadSnapshotPng(input: SnapshotInput): Promise<void> {
  const canvas = await renderFigJamPosterCanvas(input);
  const blob = await canvasToPngBlob(canvas);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = input.space.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `temuhari-${safeName}-${MONTHS_ID[input.viewMonth].toLowerCase()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
