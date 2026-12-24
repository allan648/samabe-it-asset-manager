export const CATEGORY_ICON_MAP = {
  'Smart TV': 'tv',
  'Wi-Fi AP': 'wifi',
  'CCTV': 'videocam',
  'Smart Door': 'door_front',
  'Telepon': 'call',
  'Old tv': 'tv',
  'Media Player': 'cast',
  'Audio': 'speaker'
};

export const CATEGORY_LABEL_MAP = {
  'Smart TV': 'Elektronik Kamar',
  'Wi-Fi AP': 'Jaringan Nirkabel',
  'CCTV': 'Keamanan & CCTV',
  'Smart Door': 'Keamanan Akses',
  'Telepon': 'Komunikasi VoIP',
  'Old tv': 'Elektronik Kamar',
  'Media Player': 'Hiburan Kamar',
  'Audio': 'Sistem Audio'
};

export function iconForCategory(category) {
  return CATEGORY_ICON_MAP[category] || 'devices';
}

export function subCategoryForCategory(category) {
  return CATEGORY_LABEL_MAP[category] || 'Perangkat IT';
}

export function slugifyRoomId(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidPeriod(period) {
  return /^\d{4}-\d{2}$/.test(String(period || ''));
}

export function formatPeriodLabel(period) {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  if (!isValidPeriod(period)) return period;
  const [year, monthStr] = period.split('-');
  const idx = parseInt(monthStr, 10) - 1;
  return `${months[idx] || monthStr} ${year}`;
}

export function normalizeText(value) {
  return String(value ?? '').trim();
}

export function requiresSerialNumber(category) {
  const cat = normalizeText(category).toLowerCase();
  if (!cat) return false;
  return cat.includes('cctv') || cat.includes('tv') || cat === 'ap' || /\bap\b/.test(cat);
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
