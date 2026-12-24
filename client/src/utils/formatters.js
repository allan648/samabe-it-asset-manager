export function formatRelativeTime(isoString) {
  if (!isoString) return 'Baru saja';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Baru saja';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Kemarin';
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function formatTimeWita(isoString) {
  if (!isoString) return 'Baru saja';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const timePart = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  if (isToday) return `Hari ini, ${timePart} WITA`;
  if (isYesterday) return `Kemarin, ${timePart} WITA`;

  const datePart = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short'
  });
  return `${datePart}, ${timePart} WITA`;
}

export const DEVICE_CATEGORIES = [
  'Smart TV',
  'Wi-Fi AP',
  'CCTV',
  'Smart Door',
  'Telepon',
  'Old tv',
  'Audio'
];

export const RESORT_AREAS = [
  'Suites Building 1',
  'Suites Building 2',
  'Villas',
  'Storage / Gudang',
  'Area (Outdoor / CCTV)'
];

export const PERIOD_OPTIONS = [
  { value: '2026-12', label: 'Desember 2026' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-10', label: 'Oktober 2026' },
  { value: 'semua', label: 'Semua Periode' }
];

export function requiresSerialNumber(category) {
  const cat = String(category || '').trim().toLowerCase();
  if (!cat) return false;
  return cat.includes('cctv') || cat.includes('tv') || cat === 'ap' || /\bap\b/.test(cat);
}
