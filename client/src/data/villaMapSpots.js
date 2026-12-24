// Exact hotspot coordinates (%) measured against /maps/villa-map.jpg (892 x 538)
export const VILLA_MAP_SIZE = {
  width: 892,
  height: 538
};

export const VILLA_MAP_SPOTS = [
  { number: 11, label: 'Villa 11', defaultType: 'One Bedroom Villa', x: 38.57, y: 89.03 },
  { number: 12, label: 'Villa 12', defaultType: 'One Bedroom Villa', x: 42.38, y: 79.74 },
  { number: 14, label: 'Villa 14', defaultType: 'One Bedroom Villa', x: 46.30, y: 69.52 },
  { number: 15, label: 'Villa 15', defaultType: 'One Bedroom Villa', x: 53.92, y: 63.57 },
  { number: 16, label: 'Villa 16', defaultType: 'One Bedroom Villa', x: 62.56, y: 69.33 },
  { number: 17, label: 'Villa 17', defaultType: 'One Bedroom Villa', x: 68.61, y: 78.25 },
  { number: 18, label: 'Villa 18', defaultType: 'One Bedroom Villa', x: 72.48, y: 90.52 },
  { number: 19, label: 'Villa 19', defaultType: 'One Bedroom Villa', x: 20.07, y: 93.49 },
  { number: 20, label: 'Villa 20', defaultType: 'One Bedroom Villa', x: 16.26, y: 75.28 },
  { number: 21, label: 'Villa 21', defaultType: 'One Bedroom Villa', x: 11.43, y: 64.50 },
  { number: 22, label: 'Villa 22', defaultType: 'One Bedroom Villa', x: 15.36, y: 55.39 },
  { number: 23, label: 'Villa 23', defaultType: 'One Bedroom Villa', x: 14.91, y: 44.52 },
  { number: 24, label: 'Villa 24', defaultType: 'One Bedroom Villa', x: 19.62, y: 37.55 },
  { number: 25, label: 'Villa 25', defaultType: 'One Bedroom Villa', x: 23.32, y: 30.58 },
  { number: 26, label: 'Villa 26', defaultType: 'One Bedroom Villa', x: 29.54, y: 30.20 },
  { number: 27, label: 'Villa 27', defaultType: 'One Bedroom Villa', x: 33.58, y: 36.99 },
  { number: 28, label: 'Villa 28', defaultType: 'One Bedroom Villa', x: 39.57, y: 40.06 },
  { number: 29, label: 'Villa 29', defaultType: 'One Bedroom Villa', x: 43.95, y: 45.54 },
  { number: 30, label: 'Villa 30', defaultType: 'One Bedroom Villa', x: 49.94, y: 48.98 },
  { number: 31, label: 'Villa 31', defaultType: 'One Bedroom Villa', x: 27.24, y: 61.15 },
  { number: 32, label: 'Villa 32', defaultType: 'One Bedroom Villa', x: 33.30, y: 60.78 },
  { number: 33, label: 'Villa 33', defaultType: 'One Bedroom Villa', x: 66.26, y: 58.36 },
  { number: 34, label: 'Villa 34', defaultType: 'One Bedroom Villa', x: 70.52, y: 51.02 },
  { number: 35, label: 'Villa 35', defaultType: 'One Bedroom Villa', x: 72.09, y: 42.01 },
  { number: 36, label: 'Villa 36', defaultType: 'One Bedroom Villa', x: 76.79, y: 35.69 },
  { number: 37, label: 'Villa 37', defaultType: 'One Bedroom Villa', x: 81.84, y: 35.13 },
  { number: 38, label: 'Villa 38', defaultType: 'One Bedroom Villa', x: 88.12, y: 36.62 },
  { number: 39, label: 'Villa 39', defaultType: 'One Bedroom Villa', x: 95.52, y: 42.84 },
  { number: 40, label: 'Villa 40', defaultType: 'One Bedroom Villa', x: 90.19, y: 48.61 },
  { number: 41, label: 'Villa 41', defaultType: 'One Bedroom Villa', x: 91.82, y: 60.41 },
  { number: 42, label: 'Villa 42', defaultType: 'Royal Samabe Residence', x: 85.99, y: 71.65 },
  { number: 45, label: 'Villa 45', defaultType: 'Two Bedroom Villa', x: 36.77, y: 7.43 },
  { number: 46, label: 'Villa 46', defaultType: 'Two Bedroom Villa', x: 30.38, y: 10.87 }
];

export function matchRoomForVilla(rooms, villaNumber) {
  const numStr = String(villaNumber);
  const pattern = new RegExp(`\\bvilla\\s*0*${numStr}\\b`, 'i');
  const exactId = `villa-${numStr}`;
  const paddedId = `villa-${numStr.padStart(2, '0')}`;

  return (
    rooms.find((r) => {
      if (r.id === exactId || r.id === paddedId) return true;
      if (pattern.test(r.name || '')) return true;
      if (villaNumber === 42 && /royal\s*samabe/i.test(r.name || '')) return true;
      return false;
    }) || null
  );
}
