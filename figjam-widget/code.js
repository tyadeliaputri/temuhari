const { widget } = figma;
const {
  AutoLayout,
  Frame,
  Text,
  Image,
  SVG,
  useSyncedState,
  usePropertyMenu,
} = widget;

const h = widget.h;
const BUCKET_NAME = 'figjam-snapshots';
const APP_URL = 'https://temuhari-ten.vercel.app';

const CALENDAR_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<rect x="3" y="4" width="18" height="18" rx="4" stroke="#FFC83D" stroke-width="2.2"/>' +
  '<path d="M3 10H21" stroke="#FFC83D" stroke-width="2.2"/>' +
  '<path d="M8 2V6M16 2V6" stroke="#FFC83D" stroke-width="2.2" stroke-linecap="round"/>' +
  '</svg>';

const REFRESH_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M21 12a9 9 0 1 1-2.64-6.36" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/>' +
  '<path d="M21 3v6h-6" stroke="#334155" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '</svg>';

const EXTERNAL_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M15 3h6v6M10 14L21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '</svg>';

function buildMetaUrl(supabaseUrl, spaceCode, customMetaUrl) {
  if (customMetaUrl && customMetaUrl.trim().startsWith('http')) {
    return customMetaUrl.trim();
  }
  const base = (supabaseUrl || '').trim().replace(/\/+$/, '');
  const code = (spaceCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!base || !code) return '';
  return base + '/storage/v1/object/public/' + BUCKET_NAME + '/' + code + '/meta.json';
}

function formatUpdatedLabel(iso) {
  if (!iso) return 'Belum disinkronkan';
  try {
    const dt = new Date(iso);
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const hh = String(dt.getHours()).padStart(2, '0');
    const min = String(dt.getMinutes()).padStart(2, '0');
    return 'Update ' + dd + '/' + mm + ' ' + hh + ':' + min;
  } catch (e) {
    return 'Tersinkron';
  }
}

function TemuHariLiveFrame() {
  const [supabaseUrl, setSupabaseUrl] = useSyncedState('supabaseUrl', '');
  const [spaceCode, setSpaceCode] = useSyncedState('spaceCode', '');
  const [customMetaUrl, setCustomMetaUrl] = useSyncedState('customMetaUrl', '');
  const [frameWidth, setFrameWidth] = useSyncedState('frameWidth', 960);

  const [imageUrl, setImageUrl] = useSyncedState('imageUrl', '');
  const [spaceName, setSpaceName] = useSyncedState('spaceName', 'TemuHari Kalender');
  const [monthLabel, setMonthLabel] = useSyncedState('monthLabel', '');
  const [theme, setTheme] = useSyncedState('theme', 'sky');
  const [updatedAt, setUpdatedAt] = useSyncedState('updatedAt', '');
  const [aspectRatio, setAspectRatio] = useSyncedState('aspectRatio', 760 / 1200);
  const [lastError, setLastError] = useSyncedState('lastError', '');

  async function refreshSnapshot(overrideConfig) {
    const sUrl = overrideConfig ? overrideConfig.supabaseUrl : supabaseUrl;
    const sCode = overrideConfig ? overrideConfig.spaceCode : spaceCode;
    const cMeta = overrideConfig ? overrideConfig.customMetaUrl : customMetaUrl;
    const metaUrl = buildMetaUrl(sUrl, sCode, cMeta);

    if (!metaUrl) {
      setLastError('URL Supabase dan Kode Ruang belum diisi.');
      return false;
    }

    try {
      const bust = (metaUrl.indexOf('?') === -1 ? '?' : '&') + 't=' + Date.now();
      const res = await fetch(metaUrl + bust);
      if (!res.ok) {
        setLastError('Snapshot belum ditemukan (HTTP ' + res.status + '). Klik "Kirim ke FigJam" di web TemuHari.');
        figma.notify('Snapshot belum ditemukan. Klik "Kirim ke FigJam" di web TemuHari.');
        return false;
      }

      const meta = await res.json();
      if (!meta || !meta.imageUrl) {
        setLastError('Format meta.json tidak valid.');
        return false;
      }

      const freshImg =
        meta.imageUrl +
        (meta.imageUrl.indexOf('?') === -1 ? '?v=' : '&v=') +
        Date.now();

      setImageUrl(freshImg);
      setSpaceName(meta.spaceName || 'TemuHari Kalender');
      setMonthLabel(meta.monthLabel || '');
      setTheme(meta.theme === 'matcha' ? 'matcha' : 'sky');
      setUpdatedAt(meta.updatedAt || new Date().toISOString());
      if (meta.width && meta.height) {
        setAspectRatio(meta.height / meta.width);
      }
      setLastError('');
      figma.notify('TemuHari berhasil diperbarui!');
      return true;
    } catch (err) {
      const msg = err && err.message ? err.message : 'Gagal terhubung ke Supabase Storage.';
      setLastError(msg);
      figma.notify('Gagal refresh: ' + msg);
      return false;
    }
  }

  function openPanel(mode) {
    return new Promise((resolve) => {
      const isLive = mode === 'live';
      let latestUpdatedAt = updatedAt;
      figma.showUI(__html__, {
        width: isLive ? 320 : 360,
        height: isLive ? 170 : 370,
        title: isLive ? 'TemuHari • Live Auto-Sync' : 'Hubungkan TemuHari',
      });

      figma.ui.postMessage({
        type: 'init',
        mode: mode,
        supabaseUrl: supabaseUrl,
        spaceCode: spaceCode,
        customMetaUrl: customMetaUrl,
        metaUrl: buildMetaUrl(supabaseUrl, spaceCode, customMetaUrl),
        updatedAt: updatedAt,
        spaceName: spaceName,
      });

      figma.ui.onmessage = async (msg) => {
        if (!msg) return;

        if (msg.type === 'save-config') {
          const nextUrl = (msg.supabaseUrl || '').trim().replace(/\/+$/, '');
          const nextCode = (msg.spaceCode || '').trim().toUpperCase();
          const nextCustom = (msg.customMetaUrl || '').trim();
          setSupabaseUrl(nextUrl);
          setSpaceCode(nextCode);
          setCustomMetaUrl(nextCustom);
          const ok = await refreshSnapshot({
            supabaseUrl: nextUrl,
            spaceCode: nextCode,
            customMetaUrl: nextCustom,
          });
          figma.ui.postMessage({ type: 'save-result', ok: ok });
          if (ok) {
            figma.closePlugin();
            resolve();
          }
          return;
        }

        if (msg.type === 'live-update' && msg.meta) {
          const meta = msg.meta;
          if (meta.updatedAt && meta.updatedAt !== latestUpdatedAt) {
            latestUpdatedAt = meta.updatedAt;
            const freshImg =
              meta.imageUrl +
              (meta.imageUrl.indexOf('?') === -1 ? '?v=' : '&v=') +
              Date.now();
            setImageUrl(freshImg);
            setSpaceName(meta.spaceName || spaceName);
            setMonthLabel(meta.monthLabel || monthLabel);
            setTheme(meta.theme === 'matcha' ? 'matcha' : 'sky');
            setUpdatedAt(meta.updatedAt);
            if (meta.width && meta.height) {
              setAspectRatio(meta.height / meta.width);
            }
            setLastError('');
            figma.notify('Auto-sync: tampilan TemuHari diperbarui!');
          }
          return;
        }

        if (msg.type === 'manual-refresh') {
          await refreshSnapshot();
          return;
        }

        if (msg.type === 'close') {
          figma.closePlugin();
          resolve();
        }
      };

      figma.on('close', () => {
        resolve();
      });
    });
  }

  const isSky = theme !== 'matcha';
  const accent = isSky ? '#3B49DF' : '#8C4A32';
  const borderCol = isSky ? '#DCE4FA' : '#E7DFD2';
  const computedHeight = Math.round(frameWidth * aspectRatio);

  usePropertyMenu(
    [
      {
        itemType: 'action',
        propertyName: 'refresh',
        tooltip: 'Refresh Snapshot Terbaru',
      },
      {
        itemType: 'action',
        propertyName: 'live',
        tooltip: 'Mode Live Auto-Sync',
      },
      {
        itemType: 'separator',
      },
      {
        itemType: 'dropdown',
        propertyName: 'size',
        tooltip: 'Ukuran Bingkai',
        selectedOption: String(frameWidth),
        options: [
          { option: '760', label: 'Sedang (760px)' },
          { option: '960', label: 'Besar (960px)' },
          { option: '1200', label: 'HD Penuh (1200px)' },
        ],
      },
      {
        itemType: 'action',
        propertyName: 'settings',
        tooltip: 'Atur Koneksi Ruang',
      },
      {
        itemType: 'separator',
      },
      {
        itemType: 'link',
        propertyName: 'open',
        tooltip: 'Buka Web TemuHari',
        href: APP_URL,
      },
    ],
    (event) => {
      if (event.propertyName === 'refresh') {
        return refreshSnapshot();
      }
      if (event.propertyName === 'live') {
        if (!buildMetaUrl(supabaseUrl, spaceCode, customMetaUrl)) {
          return openPanel('settings');
        }
        return openPanel('live');
      }
      if (event.propertyName === 'size') {
        const nextW = Number(event.propertyValue);
        if (nextW === 760 || nextW === 960 || nextW === 1200) {
          setFrameWidth(nextW);
        }
        return;
      }
      if (event.propertyName === 'settings') {
        return openPanel('settings');
      }
    }
  );

  // Header bar (shared between connected and empty states)
  const headerBar = h(
    AutoLayout,
    {
      width: 'fill-parent',
      direction: 'horizontal',
      horizontalAlignItems: 'start',
      verticalAlignItems: 'center',
      padding: { top: 10, bottom: 10, left: 14, right: 14 },
      spacing: 10,
      fill: '#FFFFFF',
    },
    h(
      AutoLayout,
      {
        direction: 'horizontal',
        spacing: 8,
        verticalAlignItems: 'center',
        width: 'fill-parent',
      },
      h(
        AutoLayout,
        {
          width: 30,
          height: 30,
          cornerRadius: 9,
          fill: accent,
          horizontalAlignItems: 'center',
          verticalAlignItems: 'center',
        },
        h(SVG, { src: CALENDAR_SVG, width: 16, height: 16 })
      ),
      h(
        AutoLayout,
        { direction: 'vertical', spacing: 1 },
        h(
          Text,
          { fontFamily: 'Inter', fontSize: 13, fontWeight: 700, fill: '#0F172A' },
          spaceName + (monthLabel ? ' • ' + monthLabel : '')
        ),
        h(
          Text,
          { fontFamily: 'Inter', fontSize: 10, fontWeight: 500, fill: '#64748B' },
          imageUrl
            ? (spaceCode ? spaceCode + ' • ' : '') + formatUpdatedLabel(updatedAt)
            : 'Read-only live frame dari TemuHari'
        )
      )
    ),
    // Action buttons on right
    h(
      AutoLayout,
      { direction: 'horizontal', spacing: 6, verticalAlignItems: 'center' },
      h(
        AutoLayout,
        {
          direction: 'horizontal',
          spacing: 5,
          verticalAlignItems: 'center',
          padding: { top: 6, bottom: 6, left: 10, right: 10 },
          cornerRadius: 8,
          fill: '#F1F5F9',
          hoverStyle: { fill: '#E2E8F0' },
          onClick: () => {
            if (!buildMetaUrl(supabaseUrl, spaceCode, customMetaUrl)) {
              return openPanel('settings');
            }
            return refreshSnapshot();
          },
        },
        h(SVG, { src: REFRESH_SVG, width: 12, height: 12 }),
        h(
          Text,
          { fontFamily: 'Inter', fontSize: 11, fontWeight: 600, fill: '#334155' },
          'Refresh'
        )
      ),
      h(
        AutoLayout,
        {
          direction: 'horizontal',
          spacing: 4,
          verticalAlignItems: 'center',
          padding: { top: 6, bottom: 6, left: 10, right: 10 },
          cornerRadius: 8,
          fill: '#ECFDF5',
          stroke: '#A7F3D0',
          strokeWidth: 1,
          hoverStyle: { fill: '#D1FAE5' },
          onClick: () => {
            if (!buildMetaUrl(supabaseUrl, spaceCode, customMetaUrl)) {
              return openPanel('settings');
            }
            return openPanel('live');
          },
        },
        h(Frame, { width: 6, height: 6, cornerRadius: 3, fill: '#10B981' }),
        h(
          Text,
          { fontFamily: 'Inter', fontSize: 11, fontWeight: 700, fill: '#047857' },
          'Live'
        )
      ),
      h(
        AutoLayout,
        {
          direction: 'horizontal',
          spacing: 5,
          verticalAlignItems: 'center',
          padding: { top: 6, bottom: 6, left: 10, right: 10 },
          cornerRadius: 8,
          fill: accent,
          hoverStyle: { opacity: 0.9 },
          href: APP_URL,
        },
        h(
          Text,
          { fontFamily: 'Inter', fontSize: 11, fontWeight: 600, fill: '#FFFFFF' },
          'Buka Web'
        ),
        h(SVG, { src: EXTERNAL_SVG, width: 11, height: 11 })
      )
    )
  );

  // Connected view with HD snapshot image
  if (imageUrl) {
    const connectedChildren = [
      headerBar,
      h(Image, {
        src: imageUrl,
        width: frameWidth,
        height: computedHeight,
        cornerRadius: 14,
      }),
    ];
    if (lastError) {
      connectedChildren.push(
        h(
          AutoLayout,
          {
            width: 'fill-parent',
            padding: { top: 6, bottom: 6, left: 12, right: 12 },
            cornerRadius: 8,
            fill: '#FEF2F2',
          },
          h(
            Text,
            { fontFamily: 'Inter', fontSize: 10, fontWeight: 500, fill: '#B91C1C' },
            lastError
          )
        )
      );
    }
    return h(
      AutoLayout,
      {
        direction: 'vertical',
        width: frameWidth + 16,
        padding: 8,
        spacing: 6,
        cornerRadius: 20,
        fill: '#FFFFFF',
        stroke: borderCol,
        strokeWidth: 1.5,
        effect: {
          type: 'drop-shadow',
          color: { r: 0.06, g: 0.09, b: 0.16, a: 0.08 },
          offset: { x: 0, y: 10 },
          blur: 26,
        },
      },
      ...connectedChildren
    );
  }

  // Empty / setup view
  const emptyChildren = [
    h(
      Text,
      {
        fontFamily: 'Inter',
        fontSize: 16,
        fontWeight: 700,
        fill: '#0F172A',
        horizontalAlignText: 'center',
      },
      'Hubungkan ke Ruang TemuHari'
    ),
    h(
      Text,
      {
        fontFamily: 'Inter',
        fontSize: 12,
        fontWeight: 400,
        fill: '#64748B',
        horizontalAlignText: 'center',
        width: 390,
      },
      'Tampilkan kalender asli TemuHari (HD) langsung di atas board FigJam ini. Buka tombol "FigJam" di web TemuHari untuk salin URL Supabase & Kode Ruang.'
    ),
  ];
  if (lastError) {
    emptyChildren.push(
      h(
        Text,
        {
          fontFamily: 'Inter',
          fontSize: 11,
          fontWeight: 600,
          fill: '#DC2626',
          horizontalAlignText: 'center',
          width: 390,
        },
        lastError
      )
    );
  }
  emptyChildren.push(
    h(
      AutoLayout,
      {
        padding: { top: 10, bottom: 10, left: 20, right: 20 },
        cornerRadius: 10,
        fill: '#3B49DF',
        hoverStyle: { fill: '#313EC7' },
        onClick: () => openPanel('settings'),
      },
      h(
        Text,
        { fontFamily: 'Inter', fontSize: 12, fontWeight: 700, fill: '#FFFFFF' },
        'Atur Koneksi Sekarang'
      )
    )
  );

  return h(
    AutoLayout,
    {
      direction: 'vertical',
      width: 520,
      padding: 8,
      spacing: 8,
      cornerRadius: 20,
      fill: '#FFFFFF',
      stroke: borderCol,
      strokeWidth: 1.5,
      effect: {
        type: 'drop-shadow',
        color: { r: 0.06, g: 0.09, b: 0.16, a: 0.08 },
        offset: { x: 0, y: 10 },
        blur: 26,
      },
    },
    headerBar,
    h(
      AutoLayout,
      {
        width: 'fill-parent',
        direction: 'vertical',
        horizontalAlignItems: 'center',
        verticalAlignItems: 'center',
        padding: { top: 34, bottom: 34, left: 28, right: 28 },
        spacing: 12,
        cornerRadius: 14,
        fill: '#F4F7FF',
        stroke: '#DCE4FA',
        strokeWidth: 1,
      },
      ...emptyChildren
    )
  );
}

widget.register(TemuHariLiveFrame);
