import { get, transaction } from './database.js';

function minutesAgoDate(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

function hoursAgoDate(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function daysAgoDate(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export async function seedIfEmpty() {
  const existingRoom = await get('SELECT COUNT(*) AS count FROM rooms');
  if (existingRoom && Number(existingRoom.count) > 0) {
    return;
  }

  await transaction(async (tx) => {
    const now = new Date();

    const technicians = [
      { name: 'Made', initials: 'MD', role: 'Field Engineer', shift: 'Shift Pagi • Aktif', active: 1 },
      { name: 'Ketut', initials: 'KT', role: 'Network Specialist', shift: 'Shift Siang', active: 0 },
      { name: 'Wayan', initials: 'WY', role: 'AV & LYNK Technician', shift: 'Shift Malam', active: 0 }
    ];
    for (const tech of technicians) {
      await tx.run(
        'INSERT INTO technicians (name, initials, role, shift, active) VALUES (?, ?, ?, ?, ?)',
        [tech.name, tech.initials, tech.role, tech.shift, tech.active]
      );
    }

    const rooms = [
      { id: 'suite-101', name: 'Suite 101', type: 'Ocean Front Suite', area: 'Suites Building 1', floor: 'Lantai 1', status: 'Vacant' },
      { id: 'suite-102', name: 'Suite 102', type: 'Ocean Front Suite', area: 'Suites Building 1', floor: 'Lantai 1', status: 'Occupied' },
      { id: 'suite-104', name: 'Suite 104', type: 'Ocean Front Suite', area: 'Suites Building 1', floor: 'Lantai 1', status: 'Vacant' },
      { id: 'suite-204', name: 'Suite 204', type: 'Ocean View Suite', area: 'Suites Building 2', floor: 'Lantai 2', status: 'Occupied' },
      { id: 'suite-208', name: 'Suite 208', type: 'Ocean View Suite', area: 'Suites Building 2', floor: 'Lantai 2', status: 'Occupied' },
      { id: 'suite-210', name: 'Suite 210', type: 'Ocean View Suite', area: 'Suites Building 2', floor: 'Lantai 2', status: 'Vacant' },
      { id: 'suite-211', name: 'Suite 211', type: 'Ocean View Suite', area: 'Suites Building 2', floor: 'Lantai 2', status: 'Occupied' },
      { id: 'suite-301', name: 'Suite 301', type: 'Penthouse Suite', area: 'Suites Building 2', floor: 'Lantai 3', status: 'Occupied' },
      { id: 'suite-302', name: 'Suite 302', type: 'Penthouse Suite', area: 'Suites Building 2', floor: 'Lantai 3', status: 'Vacant' },
      { id: 'suite-305', name: 'Suite 305', type: 'Penthouse Suite', area: 'Suites Building 2', floor: 'Lantai 3', status: 'Occupied' },
      { id: 'villa-02', name: 'Villa 02', type: 'One Bedroom Villa', area: 'Villas', floor: 'Area Villa Barat', status: 'Vacant' },
      { id: 'villa-05', name: 'Villa 05', type: 'Royal Samabe Villa', area: 'Villas', floor: 'Area Villa Barat', status: 'Occupied' },
      { id: 'villa-08', name: 'Villa 08', type: 'One Bedroom Villa', area: 'Villas', floor: 'Area Villa Timur', status: 'Occupied' },
      { id: 'villa-12', name: 'Villa 12', type: 'Two Bedroom Cliff Villa', area: 'Villas', floor: 'Area Villa Timur', status: 'Occupied' },
      { id: 'gudang-it', name: 'Gudang IT', type: 'Pusat Stok & Maintenance', area: 'Storage / Gudang', floor: 'Back of House Lt. 1', status: 'Storage' },
      { id: 'gudang-x', name: 'Gudang X', type: 'Tempat Stok Barang', area: 'Storage / Gudang', floor: 'Area Gudang Timur', status: 'Storage' }
    ];

    for (const r of rooms) {
      await tx.run(
        'INSERT INTO rooms (id, name, type, area, floor, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [r.id, r.name, r.type, r.area, r.floor, r.status, now]
      );
    }

    const devices = [
      { name: 'Samsung Smart TV 55"', sn: '094X3H8M2019', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-104', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: minutesAgoDate(12) },
      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K82011', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'suite-104', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'wifi', notes: '', updated_at: hoursAgoDate(3) },
      { name: 'Salto Smart Door XS4', sn: 'SL9821M012', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'suite-104', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: '', updated_at: hoursAgoDate(6) },
      { name: 'Cisco IP Phone 8841', sn: 'FCH2109A12', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'suite-104', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: '', updated_at: daysAgoDate(1) },

      { name: 'Hikvision IP Dome 4K', sn: 'HK4402X910', category: 'CCTV', sub_category: 'Keamanan Koridor', room_id: 'suite-101', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'videocam', notes: '', updated_at: daysAgoDate(2) },
      { name: 'Samsung Smart TV 55"', sn: '094X3H8M1011', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-101', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: hoursAgoDate(5) },
      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K81011', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'suite-101', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'wifi', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Salto Smart Door XS4', sn: 'SL9821M001', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'suite-101', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: '', updated_at: daysAgoDate(2) },

      { name: 'Samsung Smart TV 55"', sn: '082A1F9C2018', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-102', condition: 'Rusak', lynk_capable: 1, lynk_status: 'Offline', icon: 'tv', notes: 'Panel layar pecah terkena benturan', updated_at: hoursAgoDate(4) },
      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K81022', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'suite-102', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'wifi', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Salto Smart Door XS4', sn: 'SL9821M022', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'suite-102', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: '', updated_at: daysAgoDate(3) },

      { name: 'Cisco IP Phone 8841', sn: 'FCH2109A3B', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'suite-204', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: '', updated_at: daysAgoDate(4) },
      { name: 'Samsung Smart TV 55"', sn: 'SM-55Q80-2041', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-204', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: hoursAgoDate(8) },
      { name: 'Aruba Instant On AP22', sn: '882K9L1P4402', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'suite-204', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'router', notes: '', updated_at: daysAgoDate(2) },

      { name: 'Samsung Smart TV 65"', sn: '112Y9K4L2021', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-208', condition: 'Dalam Perbaikan', lynk_capable: 1, lynk_status: 'Offline', icon: 'tv', notes: 'Sinkronisasi ulang firmware LYNK Cloud sedang diproses', updated_at: minutesAgoDate(40) },
      { name: 'Smart TV Samsung 55"', sn: 'SM-55Q80-99421', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-208', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: 'Dipindahkan dari Suite 104', updated_at: minutesAgoDate(10) },
      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K82088', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'suite-208', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'wifi', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Salto Smart Door XS4', sn: 'SL9821M089', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'suite-208', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: '', updated_at: daysAgoDate(2) },

      { name: 'Yealink SIP-T54W IP Phone', sn: '441M7N2Q9011', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'suite-210', condition: 'Dalam Perbaikan', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: 'Perbaikan tombol mute & speaker', updated_at: hoursAgoDate(7) },
      { name: 'Samsung Smart TV 55"', sn: 'SM-55Q80-2101', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-210', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: daysAgoDate(1) },

      { name: 'Cisco IP Phone 7841', sn: 'FCH2109A88X', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'suite-211', condition: 'Rusak', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: 'Port PoE terbakar, tidak menyala', updated_at: hoursAgoDate(9) },
      { name: 'Samsung Smart TV 55"', sn: 'SM-55Q80-2119', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-211', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: daysAgoDate(2) },

      { name: 'Samsung Smart TV 65"', sn: 'SM-65Q80-3011', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'suite-301', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K83021', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'suite-302', condition: 'Dalam Perbaikan', lynk_capable: 0, lynk_status: 'None', icon: 'wifi', notes: 'Flashing konfigurasi VLAN tamu', updated_at: hoursAgoDate(5) },
      { name: 'Smart Door Lock Salto', sn: 'SL-XS4-77219', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'suite-305', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'lock', notes: 'Dipindahkan dari Suite 302', updated_at: hoursAgoDate(3) },

      { name: 'Samsung Smart TV 65"', sn: '094X3H8V5001', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'villa-05', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: hoursAgoDate(2) },
      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K85012', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'villa-05', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'wifi', notes: '', updated_at: hoursAgoDate(6) },
      { name: 'Salto Smart Door Lock', sn: 'SLT-4490-B2', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'villa-05', condition: 'Rusak', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: 'Modul RFID mati total akibat korosi', updated_at: hoursAgoDate(5) },
      { name: 'Cisco IP Phone 8841', sn: 'FCH2109V05', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'villa-05', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Apple TV 4K', sn: 'C02X9104V5', category: 'Media Player', sub_category: 'Hiburan Kamar', room_id: 'villa-05', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'cast', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Sonos Beam Gen 2', sn: 'SN8820V201', category: 'Audio', sub_category: 'Sistem Audio', room_id: 'villa-02', condition: 'Dalam Perbaikan', lynk_capable: 0, lynk_status: 'None', icon: 'speaker', notes: 'Audio HDMI ARC putus-putus', updated_at: hoursAgoDate(14) },

      { name: 'Aruba Wi-Fi 6 AP-515', sn: 'CN94K82019', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'villa-08', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'router', notes: '', updated_at: hoursAgoDate(2) },
      { name: 'Samsung Smart TV 65"', sn: '094X3H8V8002', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'villa-08', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Salto Smart Door XS4', sn: 'SL9821V802', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'villa-08', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: '', updated_at: daysAgoDate(2) },
      { name: 'Cisco IP Phone 8841', sn: 'FCH2109V08', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'villa-08', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: '', updated_at: daysAgoDate(2) },
      { name: 'Sonos Beam Gen 2', sn: 'SN8820V801', category: 'Audio', sub_category: 'Sistem Audio', room_id: 'villa-08', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'speaker', notes: '', updated_at: daysAgoDate(3) },
      { name: 'Salto Smart Door XS4', sn: 'SL9821M044', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'villa-12', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: '', updated_at: daysAgoDate(1) },
      { name: 'Samsung Smart TV 65"', sn: 'SM-65Q80-1201', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'villa-12', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: '', updated_at: daysAgoDate(1) },

      { name: 'Wi-Fi AP Aruba 515', sn: 'AR-515-40812', category: 'Wi-Fi AP', sub_category: 'Jaringan Nirkabel', room_id: 'gudang-it', condition: 'Dalam Perbaikan', lynk_capable: 0, lynk_status: 'None', icon: 'router', notes: 'Ditarik dari Villa 12 untuk pengecekan PoE', updated_at: hoursAgoDate(1) },
      { name: 'Samsung Smart TV 55" (Spare)', sn: 'SM-55Q80-SP01', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'gudang-it', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: 'Unit cadangan siap pasang', updated_at: daysAgoDate(3) },
      { name: 'Samsung Smart TV 55" (Spare 2)', sn: 'SM-55Q80-SP02', category: 'Smart TV', sub_category: 'Elektronik Kamar', room_id: 'gudang-it', condition: 'Normal', lynk_capable: 1, lynk_status: 'Synced', icon: 'tv', notes: 'Unit cadangan siap pasang', updated_at: daysAgoDate(5) },
      { name: 'Salto Smart Door XS4 (Spare)', sn: 'SL9821SP01', category: 'Smart Door', sub_category: 'Keamanan Akses', room_id: 'gudang-it', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'door_front', notes: 'Stok cadangan menipis (sisa 1 unit)', updated_at: daysAgoDate(4) },
      { name: 'Hikvision IP Dome 4K (Spare)', sn: 'HK4402SP01', category: 'CCTV', sub_category: 'Keamanan Koridor', room_id: 'gudang-x', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'videocam', notes: 'Stok cadangan', updated_at: daysAgoDate(5) },
      { name: 'Cisco IP Phone 8841 (Spare)', sn: 'FCH2109SP1', category: 'Telepon', sub_category: 'Komunikasi VoIP', room_id: 'gudang-x', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'call', notes: 'Stok cadangan', updated_at: daysAgoDate(6) },
      { name: 'Apple TV 4K (Spare)', sn: 'C02X9104SP', category: 'Media Player', sub_category: 'Hiburan Kamar', room_id: 'gudang-x', condition: 'Normal', lynk_capable: 0, lynk_status: 'None', icon: 'cast', notes: 'Stok cadangan', updated_at: daysAgoDate(7) }
    ];

    for (const d of devices) {
      await tx.run(
        `INSERT INTO devices (name, sn, category, sub_category, room_id, \`condition\`, lynk_capable, lynk_status, icon, notes, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [d.name, d.sn, d.category, d.sub_category, d.room_id, d.condition, d.lynk_capable, d.lynk_status, d.icon, d.notes, d.updated_at, d.updated_at]
      );
    }

    const getDevId = async (sn) => {
      const row = await tx.get('SELECT id FROM devices WHERE sn = ?', [sn]);
      return row ? row.id : 1;
    };

    const mutations = [
      {
        device_id: await getDevId('SM-55Q80-99421'),
        device_name: 'Smart TV Samsung 55"',
        device_sn: 'SM-55Q80-99421',
        device_icon: 'tv',
        from_room_id: 'suite-104',
        from_room_name: 'Suite 104',
        to_room_id: 'suite-208',
        to_room_name: 'Suite 208',
        reason: 'Tukar Unit Tamu',
        notes: 'Penggantian unit TV untuk tamu VIP check-in',
        lynk_synced: 1,
        technician: 'Made',
        created_at: minutesAgoDate(10)
      },
      {
        device_id: await getDevId('AR-515-40812'),
        device_name: 'Wi-Fi AP Aruba 515',
        device_sn: 'AR-515-40812',
        device_icon: 'wifi',
        from_room_id: 'villa-12',
        from_room_name: 'Villa 12',
        to_room_id: 'gudang-it',
        to_room_name: 'Gudang IT',
        reason: 'Perbaikan',
        notes: 'Pengecekan kestabilan port PoE',
        lynk_synced: 0,
        technician: 'Made',
        created_at: hoursAgoDate(1)
      },
      {
        device_id: await getDevId('SL-XS4-77219'),
        device_name: 'Smart Door Lock Salto',
        device_sn: 'SL-XS4-77219',
        device_icon: 'lock',
        from_room_id: 'suite-302',
        from_room_name: 'Suite 302',
        to_room_id: 'suite-305',
        to_room_name: 'Suite 305',
        reason: 'Tukar Unit Tamu',
        notes: 'Re-assign modul pengunci kamar suite lantai 3',
        lynk_synced: 0,
        technician: 'Made',
        created_at: hoursAgoDate(3)
      },
      {
        device_id: await getDevId('CN94K85012'),
        device_name: 'Aruba Wi-Fi 6 AP-515',
        device_sn: 'CN94K85012',
        device_icon: 'wifi',
        from_room_id: 'villa-02',
        from_room_name: 'Villa 02',
        to_room_id: 'villa-05',
        to_room_name: 'Villa 05',
        reason: 'Perbaikan',
        notes: 'Optimalisasi sinyal area villa barat',
        lynk_synced: 0,
        technician: 'Ketut',
        created_at: daysAgoDate(1)
      },
      {
        device_id: await getDevId('441M7N2Q9011'),
        device_name: 'Yealink SIP-T54W IP Phone',
        device_sn: '441M7N2Q9011',
        device_icon: 'call',
        from_room_id: 'suite-204',
        from_room_name: 'Suite 204',
        to_room_id: 'suite-210',
        to_room_name: 'Suite 210',
        reason: 'Renovasi Building Suites',
        notes: 'Relokasi sementara jadwal pemeliharaan berkala',
        lynk_synced: 0,
        technician: 'Made',
        created_at: daysAgoDate(2)
      }
    ];

    for (const m of mutations) {
      await tx.run(
        `INSERT INTO mutations (device_id, device_name, device_sn, device_icon, from_room_id, from_room_name, to_room_id, to_room_name, reason, notes, lynk_synced, technician, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [m.device_id, m.device_name, m.device_sn, m.device_icon, m.from_room_id, m.from_room_name, m.to_room_id, m.to_room_name, m.reason, m.notes, m.lynk_synced, m.technician, m.created_at]
      );
    }

    const damageReports = [
      {
        device_id: await getDevId('082A1F9C2018'),
        device_name: 'Samsung Smart TV 55"',
        device_sn: '082A1F9C2018',
        category_label: 'Elektronik Kamar',
        last_location: 'Suite 102',
        period: '2026-12',
        severity: 'Rusak Total',
        description: 'Panel layar pecah terkena benturan',
        report_status: 'Siap Lapor Owner',
        image_key: 'tv',
        reported_by: 'Made',
        created_at: hoursAgoDate(4)
      },
      {
        device_id: await getDevId('SLT-4490-B2'),
        device_name: 'Salto Smart Door Lock',
        device_sn: 'SLT-4490-B2',
        category_label: 'Keamanan Akses',
        last_location: 'Villa 05',
        period: '2026-12',
        severity: 'Rusak Total',
        description: 'Modul RFID mati total akibat korosi',
        report_status: 'Siap Lapor Owner',
        image_key: 'door_front',
        reported_by: 'Made',
        created_at: hoursAgoDate(5)
      },
      {
        device_id: await getDevId('FCH2109A88X'),
        device_name: 'Cisco IP Phone 7841',
        device_sn: 'FCH2109A88X',
        category_label: 'Komunikasi VoIP',
        last_location: 'Suite 211',
        period: '2026-12',
        severity: 'Rusak Total',
        description: 'Port PoE terbakar, tidak menyala',
        report_status: 'Siap Lapor Owner',
        image_key: 'call',
        reported_by: 'Made',
        created_at: hoursAgoDate(9)
      },
      {
        device_id: await getDevId('112Y9K4L2021'),
        device_name: 'Samsung Smart TV 65"',
        device_sn: '112Y9K4L2021',
        category_label: 'Elektronik Kamar',
        last_location: 'Suite 208',
        period: '2026-12',
        severity: 'Perlu Perbaikan',
        description: 'Koneksi LYNK Cloud terputus dan bootloop firmware',
        report_status: 'Dalam Perbaikan',
        image_key: 'tv',
        reported_by: 'Wayan',
        created_at: daysAgoDate(1)
      },
      {
        device_id: await getDevId('SN8820V201'),
        device_name: 'Sonos Beam Gen 2',
        device_sn: 'SN8820V201',
        category_label: 'Sistem Audio',
        last_location: 'Villa 02',
        period: '2026-11',
        severity: 'Perlu Perbaikan',
        description: 'Audio HDMI ARC putus-putus saat volume tinggi',
        report_status: 'Sudah Dilaporkan',
        image_key: 'speaker',
        reported_by: 'Ketut',
        created_at: daysAgoDate(18)
      }
    ];

    for (const dr of damageReports) {
      await tx.run(
        `INSERT INTO damage_reports (device_id, device_name, device_sn, category_label, last_location, period, severity, description, report_status, image_key, reported_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [dr.device_id, dr.device_name, dr.device_sn, dr.category_label, dr.last_location, dr.period, dr.severity, dr.description, dr.report_status, dr.image_key, dr.reported_by, dr.created_at, dr.created_at]
      );
    }
  });
}
