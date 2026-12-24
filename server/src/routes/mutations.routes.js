import { Router } from 'express';
import { all, get, transaction } from '../db/database.js';
import { asyncHandler, normalizeText } from '../utils/helpers.js';

const router = Router();

const MUTATION_SELECT = `
  SELECT
    m.id,
    m.device_id,
    d.name AS device_name,
    d.sn AS device_sn,
    c.icon AS device_icon,
    m.from_room_id,
    fr.name AS from_room_name,
    m.to_room_id,
    tr.name AS to_room_name,
    m.user_id,
    u.name AS technician,
    m.reason,
    m.notes,
    m.lynk_synced,
    m.created_at
  FROM mutations m
  JOIN devices d ON d.id = m.device_id
  JOIN categories c ON c.id = d.category_id
  JOIN rooms fr ON fr.id = m.from_room_id
  JOIN rooms tr ON tr.id = m.to_room_id
  JOIN users u ON u.id = m.user_id
`;

router.get(
  '/mutations',
  asyncHandler(async (req, res) => {
    const limit = Number(req.query.limit || 0);
    const search = normalizeText(req.query.search).toLowerCase();

    let rows = await all(`${MUTATION_SELECT} ORDER BY m.created_at DESC, m.id DESC`);

    if (search) {
      rows = rows.filter(
        (m) =>
          m.device_name.toLowerCase().includes(search) ||
          (m.device_sn || '').toLowerCase().includes(search) ||
          m.from_room_name.toLowerCase().includes(search) ||
          m.to_room_name.toLowerCase().includes(search) ||
          m.reason.toLowerCase().includes(search)
      );
    }

    if (limit > 0) {
      rows = rows.slice(0, limit);
    }

    res.json({ mutations: rows });
  })
);

router.post(
  '/mutations',
  asyncHandler(async (req, res) => {
    const deviceId = Number(req.body.device_id);
    const toRoomId = normalizeText(req.body.to_room_id);
    const swapDeviceId = req.body.swap_device_id ? Number(req.body.swap_device_id) : null;
    const reason = normalizeText(req.body.reason) || 'Tukar Unit Tamu';
    const notes = normalizeText(req.body.notes);
    const lynkSynced = Boolean(req.body.lynk_synced);
    const userId = req.user?.id || 1;

    if (!deviceId || !toRoomId) {
      return res.status(400).json({ error: 'Perangkat dan kamar tujuan wajib dipilih.' });
    }

    const device = await get('SELECT * FROM devices WHERE id = ?', [deviceId]);
    if (!device) {
      return res.status(404).json({ error: 'Perangkat sumber tidak ditemukan.' });
    }

    const fromRoom = await get(
      'SELECT r.*, a.name AS area FROM rooms r JOIN areas a ON a.id = r.area_id WHERE r.id = ?',
      [device.room_id]
    );
    const toRoom = await get(
      'SELECT r.*, a.name AS area FROM rooms r JOIN areas a ON a.id = r.area_id WHERE r.id = ?',
      [toRoomId]
    );
    if (!fromRoom || !toRoom) {
      return res.status(404).json({ error: 'Kamar asal atau kamar tujuan tidak ditemukan.' });
    }

    if (fromRoom.id === toRoom.id) {
      return res.status(400).json({ error: 'Kamar tujuan harus berbeda dari kamar asal perangkat.' });
    }

    let swapDevice = null;
    if (swapDeviceId) {
      swapDevice = await get('SELECT * FROM devices WHERE id = ?', [swapDeviceId]);
      if (!swapDevice || swapDevice.room_id !== toRoom.id) {
        return res.status(400).json({ error: 'Perangkat tukar tidak valid atau tidak berada di kamar tujuan.' });
      }
    }

    const now = new Date();

    const createdMutations = await transaction(async (tx) => {
      const nextLynkStatus = device.lynk_capable
        ? lynkSynced
          ? 'Synced'
          : device.lynk_status
        : device.lynk_status;
      const nextCondition =
        reason === 'Perbaikan' && toRoom.area === 'Storage / Gudang' ? 'Dalam Perbaikan' : device.condition;

      await tx.run(
        'UPDATE devices SET room_id = ?, lynk_status = ?, `condition` = ?, updated_at = ? WHERE id = ?',
        [toRoom.id, nextLynkStatus, nextCondition, now, device.id]
      );

      const firstMut = await tx.run(
        `INSERT INTO mutations (device_id, from_room_id, to_room_id, user_id, reason, notes, lynk_synced, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [device.id, fromRoom.id, toRoom.id, userId, reason, notes, lynkSynced ? 1 : 0, now]
      );

      const records = [await tx.get(`${MUTATION_SELECT} WHERE m.id = ?`, [firstMut.lastInsertRowid])];

      if (swapDevice) {
        const swapLynkStatus = swapDevice.lynk_capable
          ? lynkSynced
            ? 'Synced'
            : swapDevice.lynk_status
          : swapDevice.lynk_status;

        await tx.run(
          'UPDATE devices SET room_id = ?, lynk_status = ?, updated_at = ? WHERE id = ?',
          [fromRoom.id, swapLynkStatus, now, swapDevice.id]
        );

        const secondMut = await tx.run(
          `INSERT INTO mutations (device_id, from_room_id, to_room_id, user_id, reason, notes, lynk_synced, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            swapDevice.id,
            toRoom.id,
            fromRoom.id,
            userId,
            `${reason} (Tukar 2 Arah)`,
            notes || `Ditukar dengan ${device.name}`,
            lynkSynced ? 1 : 0,
            now
          ]
        );
        records.push(await tx.get(`${MUTATION_SELECT} WHERE m.id = ?`, [secondMut.lastInsertRowid]));
      }

      return records;
    });

    return res.status(201).json({
      message: swapDevice
        ? `Pertukaran 2 arah antara ${fromRoom.name} dan ${toRoom.name} berhasil disimpan.`
        : `Lokasi ${device.name} berhasil diperbarui ke ${toRoom.name}.`,
      mutations: createdMutations
    });
  })
);

export default router;
