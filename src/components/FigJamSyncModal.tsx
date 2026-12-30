import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  RefreshCw,
  X,
} from 'lucide-react';
import { Activity, CalendarSpace, MilestoneItem, SpaceMember, ThemeId } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  copySnapshotToClipboard,
  downloadSnapshotPng,
  getFigJamSnapshotUrls,
  getSupabaseProjectUrl,
  renderFigJamPosterCanvas,
  uploadFigJamSnapshot,
} from '../lib/figjamSnapshot';

interface FigJamSyncModalProps {
  open: boolean;
  theme: ThemeId;
  space: CalendarSpace;
  members: SpaceMember[];
  activities: Activity[];
  milestones: MilestoneItem[];
  viewYear: number;
  viewMonth: number;
  selectedDate: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
  onToggleAutoSync: (enabled: boolean) => void;
  onSynced: (iso: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const FigJamSyncModal: React.FC<FigJamSyncModalProps> = ({
  open,
  theme,
  space,
  members,
  activities,
  milestones,
  viewYear,
  viewMonth,
  selectedDate,
  autoSync,
  lastSyncedAt,
  onToggleAutoSync,
  onSynced,
  onClose,
  onToast,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copyingImg, setCopyingImg] = useState(false);
  const [copiedField, setCopiedField] = useState<'code' | 'meta' | 'supabase' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSky = theme === 'sky';
  const { metaUrl } = getFigJamSnapshotUrls(space.code);
  const supabaseProjectUrl = getSupabaseProjectUrl();

  const snapshotInput = {
    space,
    members,
    activities,
    milestones,
    viewYear,
    viewMonth,
    selectedDate,
    theme,
  };

  useEffect(() => {
    if (!open) return;
    let active = true;
    setErrorMsg(null);
    setRendering(true);

    renderFigJamPosterCanvas(snapshotInput)
      .then((canvas) => {
        if (!active) return;
        setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat preview.');
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, space, members, activities, milestones, viewYear, viewMonth, theme]);

  if (!open) return null;

  const copyText = async (text: string, field: 'code' | 'meta' | 'supabase') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      onToast('Gagal menyalin teks.');
    }
  };

  const handleUploadNow = async () => {
    setErrorMsg(null);
    setUploading(true);
    try {
      const meta = await uploadFigJamSnapshot(snapshotInput);
      onSynced(meta.updatedAt);
      onToast('Snapshot terkirim ke Supabase untuk FigJam!');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal mengirim snapshot ke Supabase.';
      setErrorMsg(message);
    } finally {
      setUploading(false);
    }
  };

  const handleCopyImage = async () => {
    setErrorMsg(null);
    setCopyingImg(true);
    try {
      await copySnapshotToClipboard(snapshotInput);
      onToast('Gambar tersalin! Tinggal Ctrl+V di FigJam.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyalin gambar.');
    } finally {
      setCopyingImg(false);
    }
  };

  const handleDownload = async () => {
    try {
      await downloadSnapshotPng(snapshotInput);
      onToast('PNG HD berhasil diunduh.');
    } catch {
      onToast('Gagal mengunduh PNG.');
    }
  };

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Belum pernah dikirim';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[30px] bg-white shadow-2xl overflow-hidden animate-pop-in flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 text-white flex items-center justify-between shrink-0 ${
            isSky
              ? 'bg-gradient-to-r from-[#3B49DF] to-[#5865F2]'
              : 'bg-gradient-to-r from-[#8C4A32] to-[#A65A3E]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-[#FFC83D]" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold leading-tight">
                Tampilkan di FigJam
              </h3>
              <p className="text-[11px] text-white/80">
                Snapshot PNG HD asli TemuHari (2400×1520) untuk board kalian
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Live Poster Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Preview di FigJam</span>
              <span className="text-[11px] font-medium text-slate-400">
                Terakhir sync: {formattedLastSync}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden aspect-[1200/760] flex items-center justify-center relative">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Preview snapshot ${space.name}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Merender preview HD...
                </div>
              )}
              {rendering && previewUrl && (
                <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[10px] font-semibold">
                  Memperbarui...
                </span>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <p className="leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleUploadNow}
              disabled={uploading || !isSupabaseConfigured}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isSky
                  ? 'bg-[#3B49DF] hover:bg-[#313EC7] text-white'
                  : 'bg-[#8C4A32] hover:bg-[#7A3F29] text-white'
              }`}
            >
              {uploading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              <span>{uploading ? 'Mengirim...' : 'Kirim ke FigJam'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyImage}
              disabled={copyingImg}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-900 text-xs font-bold transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Copy className="w-4 h-4" />
              <span>{copyingImg ? 'Menyalin...' : 'Salin Gambar (Ctrl+V)'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh PNG</span>
            </button>
          </div>

          {/* Auto-Sync Toggle */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-slate-800">
                Auto-Sync saat ada perubahan
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Otomatis kirim ulang gambar terbaru ke Supabase tiap kali kamu menambah,
                mengedit, atau mencentang kegiatan di ruang ini (jeda 2 detik).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoSync}
              disabled={!isSupabaseConfigured}
              onClick={() => onToggleAutoSync(!autoSync)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                autoSync ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  autoSync ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Widget Connection Details */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900">
                Data Koneksi Widget FigJam
              </p>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-indigo-700 border border-indigo-100">
                Read-only Display
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-slate-400">
                    Kode Ruang
                  </span>
                  <span className="font-mono font-bold text-slate-800 truncate block">
                    {space.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(space.code, 'code')}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                  title="Salin kode ruang"
                >
                  {copiedField === 'code' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-slate-400">
                    URL Supabase
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-slate-700 truncate block">
                    {supabaseProjectUrl || 'Belum diatur'}
                  </span>
                </div>
                {supabaseProjectUrl && (
                  <button
                    type="button"
                    onClick={() => copyText(supabaseProjectUrl, 'supabase')}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                    title="Salin URL Supabase"
                  >
                    {copiedField === 'supabase' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {metaUrl && (
              <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-slate-400">
                    URL Metadata Snapshot (opsional)
                  </span>
                  <span className="font-mono text-[11px] text-slate-600 truncate block">
                    {metaUrl}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(metaUrl, 'meta')}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                    title="Salin URL metadata"
                  >
                    {copiedField === 'meta' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <a
                    href={metaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
                    title="Buka meta.json"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            <ol className="text-[11px] text-slate-600 space-y-1 list-decimal list-inside leading-relaxed pt-1">
              <li>
                Jalankan file <code>supabase-figjam-storage.sql</code> sekali di Supabase SQL
                Editor.
              </li>
              <li>
                Import <code>figjam-widget/manifest.json</code> lewat Figma Desktop App (
                <strong>Widgets → Development → Import widget from manifest</strong>).
              </li>
              <li>
                Masukkan <strong>URL Supabase</strong> & <strong>Kode Ruang</strong> di widget,
                lalu klik <strong>↻ Refresh</strong> atau aktifkan <strong>Live</strong>!
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
