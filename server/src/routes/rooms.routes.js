import { Router } from 'express';
import { all, get, run } from '../db/database.js';
import { asyncHandler, normalizeText, slugifyRoomId } from '../utils/helpers.js';

const router = Router();

async function resolveAreaId(areaName) {
  const name = normalizeText(areaName) || 'Suites Building 1';
  let area = await get('SELECT id, name FROM areas WHERE LOWER(name) = LOWER(?)', [name]);
  if (!area) {
    const res = await run('INSERT INTO areas (name, sort_order) VALUES (?, 10)', [name]);
    area = { id: res.lastInsertRowid, name };
  }
  return area.id;
}

router.get(
  '/rooms',
  asyncHandler(async (req, res) => {
    const areaFilter = normalizeText(req.query.area);
    const search = normalizeText(req.query.search).toLowerCase();

    let rooms = await all(`
      SELECT
        r.id, r.name, r.type, r.area_id, a.name AS area, r.floor, r.status, r.created_at,
        COUNT(d.id) AS device_count,
        SUM(CASE WHEN d.\`condition\` = 'Rusak' THEN 1 ELSE 0 END) AS damaged_count,
        SUM(CASE WHEN d.\`condition\` = 'Dalam Perbaikan' THEN 1 ELSE 0 END) AS repair_count
      FROM rooms r
      JOIN areas a ON a.id = r.area_id
      LEFT JOIN devices d ON d.room_id = r.id
      GROUP BY r.id, r.name, r.type, r.area_id, a.name, r.floor, r.status, r.created_at, a.sort_order
      ORDER BY a.sort_order ASC, r.name ASC
    `);

    if (areaFilter && areaFilter !== 'Semua Area' && areaFilter !== 'Semua') {
      rooms = rooms.filter((r) => r.area === areaFilter);
    }
    if (search) {
      rooms = rooms.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.type.toLowerCase().includes(search) ||
          r.area.toLowerCase().includes(search) ||
          r.floor.toLowerCase().includes(search)
      );
    }

    const devices = await all(`
      SELECT
        d.*,
        c.name AS category,
        c.sub_category AS sub_category,
        c.icon AS icon
      FROM devices d
      JOIN categories c ON c.id = d.category_id
      ORDER BY d.id ASC
    `);

    const devicesByRoom = new Map();
    for (const dev of devices) {
      if (!devicesByRoom.has(dev.room_id)) {
        devicesByRoom.set(dev.room_id, []);
      }
      devicesByRoom.get(dev.room_id).push(dev);
    }

    const enriched = rooms.map((r) => {
      const damagedCount = Number(r.damaged_count || 0);
      const repairCount = Number(r.repair_count || 0);
      return {
        ...r,
        device_count: Number(r.device_count || 0),
        damaged_count: damagedCount,
        repair_count: repairCount,
        hasIssue: damagedCount > 0 || repairCount > 0,
        devices: devicesByRoom.get(r.id) || []
      };
    });

    res.json({ rooms: enriched });
  })
);

router.get(
  '/rooms/:id',
  asyncHandler(async (req, res) => {
    const room = await get(
      `SELECT r.id, r.name, r.type, r.area_id, a.name AS area, r.floor, r.status, r.created_at
       FROM rooms r JOIN areas a ON a.id = r.area_id WHERE r.id = ?`,
      [req.params.id]
    );
    if (!room) {
      return res.status(404).json({ error: 'Kamar / lokasi tidak ditemukan.' });
    }
    const devices = await all(
      `SELECT d.*, c.name AS category, c.sub_category, c.icon
       FROM devices d JOIN categories c ON c.id = d.category_id
       WHERE d.room_id = ? ORDER BY d.id ASC`,
      [room.id]
    );
    return res.json({ room: { ...room, devices } });
  })
);

router.post(
  '/rooms',
  asyncHandler(async (req, res) => {
    const name = normalizeText(req.body.name);
    const type = normalizeText(req.body.type) || 'Standard Suite';
    const areaName = normalizeText(req.body.area) || 'Suites Building 1';
    const floor = normalizeText(req.body.floor) || (areaName === 'Storage / Gudang' ? 'Area Gudang' : 'Lantai 1');
    const status = normalizeText(req.body.status) || (areaName === 'Storage / Gudang' ? 'Storage' : 'Vacant');

    if (!name) {
      return res.status(400).json({ error: 'Nama lokasi / kamar wajib diisi.' });
    }

    let id = slugifyRoomId(name);
    if (!id) {
      return res.status(400).json({ error: 'Nama lokasi tidak valid.' });
    }

    const existingByName = await get('SELECT id FROM rooms WHERE LOWER(name) = LOWER(?)', [name]);
    if (existingByName) {
      return res.status(409).json({ error: `Lokasi "${name}" sudah terdaftar.` });
    }

    if (await get('SELECT id FROM rooms WHERE id = ?', [id])) {
      id = `${id}-${Date.now().toString().slice(-4)}`;
    }

    const areaId = await resolveAreaId(areaName);
    const now = new Date();
    await run(
      'INSERT INTO rooms (id, name, type, area_id, floor, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name, type, areaId, floor, status, now]
    );

    const created = await get(
      `SELECT r.id, r.name, r.type, r.area_id, a.name AS area, r.floor, r.status, r.created_at
       FROM rooms r JOIN areas a ON a.id = r.area_id WHERE r.id = ?`,
      [id]
    );
    return res.status(201).json({
      room: { ...created, device_count: 0, damaged_count: 0, repair_count: 0, hasIssue: false, devices: [] }
    });
  })
);

router.put(
  '/rooms/:id',
  asyncHandler(async (req, res) => {
    const room = await get('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    if (!room) {
      return res.status(404).json({ error: 'Lokasi tidak ditemukan.' });
    }

    const name = normalizeText(req.body.name) || room.name;
    const type = normalizeText(req.body.type) || room.type;
    const areaId = req.body.area ? await resolveAreaId(req.body.area) : room.area_id;
    const floor = normalizeText(req.body.floor) ?? room.floor;
    const status = normalizeText(req.body.status) || room.status;

    const duplicate = await get('SELECT id FROM rooms WHERE LOWER(name) = LOWER(?) AND id != ?', [name, room.id]);
    if (duplicate) {
      return res.status(409).json({ error: `Nama lokasi "${name}" sudah digunakan.` });
    }

    await run(
      'UPDATE rooms SET name = ?, type = ?, area_id = ?, floor = ?, status = ? WHERE id = ?',
      [name, type, areaId, floor, status, room.id]
    );

    const updated = await get(
      `SELECT r.id, r.name, r.type, r.area_id, a.name AS area, r.floor, r.status, r.created_at
       FROM rooms r JOIN areas a ON a.id = r.area_id WHERE r.id = ?`,
      [room.id]
    );
    const devices = await all(
      `SELECT d.*, c.name AS category, c.sub_category, c.icon
       FROM devices d JOIN categories c ON c.id = d.category_id
       WHERE d.room_id = ? ORDER BY d.id ASC`,
      [room.id]
    );
    return res.json({ room: { ...updated, devices } });
  })
);

router.delete(
  '/rooms/:id',
  asyncHandler(async (req, res) => {
    const room = await get('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    if (!room) {
      return res.status(404).json({ error: 'Lokasi tidak ditemukan.' });
    }

    const deviceCount = Number((await get('SELECT COUNT(*) AS count FROM devices WHERE room_id = ?', [room.id]))?.count ?? 0);
    if (deviceCount > 0) {
      return res.status(400).json({
        error: `Tidak dapat menghapus ${room.name} karena masih terdapat ${deviceCount} perangkat terpasang. Pindahkan perangkat terlebih dahulu.`
      });
    }

    await run('DELETE FROM rooms WHERE id = ?', [room.id]);
    return res.json({ deleted: true, id: room.id });
  })
);

export default router;
