import { Router } from 'express';
import { all, get, run, transaction } from '../db/database.js';
import {
  asyncHandler,
  iconForCategory,
  normalizeText,
  requiresSerialNumber,
  subCategoryForCategory
} from '../utils/helpers.js';

const router = Router();

const DEVICE_SELECT = `
  SELECT
    d.id, d.name, d.sn, d.category_id, d.room_id, d.\`condition\`,
    d.lynk_capable, d.lynk_status, d.notes, d.updated_at, d.created_at,
    c.name AS category,
    c.sub_category AS sub_category,
    c.icon AS icon,
    r.name AS room_name,
    a.name AS room_area,
    r.type AS room_type,
    r.floor AS room_floor,
    r.status AS room_status
  FROM devices d
  JOIN categories c ON c.id = d.category_id
  JOIN rooms r ON r.id = d.room_id
  JOIN areas a ON a.id = r.area_id
`;

async function resolveCategoryId(categoryName) {
  const name = normalizeText(categoryName) || 'Smart TV';
  let cat = await get('SELECT * FROM categories WHERE LOWER(name) = LOWER(?)', [name]);
  if (!cat) {
    const res = await run(
      'INSERT INTO categories (name, sub_category, icon, description) VALUES (?, ?, ?, ?)',
      [name, subCategoryForCategory(name), iconForCategory(name), '']
    );
    cat = { id: res.lastInsertRowid, name };
  }
  return cat;
}

router.get(
  '/devices',
  asyncHandler(async (req, res) => {
    const search = normalizeText(req.query.search).toLowerCase();
    const category = normalizeText(req.query.category);
    const area = normalizeText(req.query.area);
    const condition = normalizeText(req.query.condition);
    const roomId = normalizeText(req.query.roomId);

    let rows = await all(`${DEVICE_SELECT} ORDER BY d.updated_at DESC, d.id DESC`);

    if (category && category !== 'Semua') {
      rows = rows.filter((d) => d.category === category);
    }
    if (area && area !== 'Semua' && area !== 'Semua Area') {
      rows = rows.filter((d) => d.room_area === area);
    }
    if (condition && condition !== 'Semua') {
      rows = rows.filter((d) => d.condition === condition);
    }
    if (roomId) {
      rows = rows.filter((d) => d.room_id === roomId);
    }
    if (search) {
      rows = rows.filter(
        (d) =>
          d.name.toLowerCase().includes(search) ||
          (d.sn || '').toLowerCase().includes(search) ||
          d.room_name.toLowerCase().includes(search) ||
          d.category.toLowerCase().includes(search) ||
          d.room_area.toLowerCase().includes(search)
      );
    }

    res.json({ devices: rows });
  })
);

router.get(
  '/devices/lookup/:sn',
  asyncHandler(async (req, res) => {
    const sn = normalizeText(req.params.sn);
    const device = await get(`${DEVICE_SELECT} WHERE d.sn IS NOT NULL AND LOWER(d.sn) = LOWER(?)`, [sn]);
    if (!device) {
      return res.status(404).json({ error: `Perangkat dengan SN "${sn}" tidak ditemukan.` });
    }
    return res.json({ device });
  })
);

router.post(
  '/devices',
  asyncHandler(async (req, res) => {
    const name = normalizeText(req.body.name);
    const categoryName = normalizeText(req.body.category) || 'Smart TV';
    const needsSn = requiresSerialNumber(categoryName);
    const rawSn = normalizeText(req.body.sn).toUpperCase();
    const roomId = normalizeText(req.body.room_id);
    const condition = normalizeText(req.body.condition) || 'Normal';
    const notes = normalizeText(req.body.notes);
    const quantity = Math.max(1, Math.min(50, Number.parseInt(req.body.quantity ?? 1, 10) || 1));

    if (!name || !roomId) {
      return res.status(400).json({ error: 'Nama perangkat dan lokasi wajib diisi.' });
    }

    if (needsSn && !rawSn) {
      return res.status(400).json({
        error: `Serial Number wajib diisi untuk kategori ${categoryName}.`
      });
    }

    const room = await get('SELECT * FROM rooms WHERE id = ?', [roomId]);
    if (!room) {
      return res.status(400).json({ error: 'Lokasi kamar / area tujuan tidak ditemukan.' });
    }

    let snList;
    if (!needsSn || !rawSn) {
      snList = Array.from({ length: quantity }, () => null);
    } else if (quantity === 1) {
      snList = [rawSn];
    } else {
      snList = Array.from({ length: quantity }, (_, i) => `${rawSn}-${String(i + 1).padStart(2, '0')}`);
    }

    for (const candidateSn of snList) {
      if (!candidateSn) continue;
      const dup = await get('SELECT id FROM devices WHERE LOWER(sn) = LOWER(?)', [candidateSn]);
      if (dup) {
        return res.status(409).json({ error: `Serial Number "${candidateSn}" sudah terdaftar.` });
      }
    }

    const lynkCapable = categoryName.toLowerCase().includes('tv') ? 1 : Number(Boolean(req.body.lynk_capable));
    let lynkStatus = normalizeText(req.body.lynk_status);
    if (!lynkCapable) {
      lynkStatus = 'None';
    } else if (!['Synced', 'Offline'].includes(lynkStatus)) {
      lynkStatus = condition === 'Normal' ? 'Synced' : 'Offline';
    }

    const catRow = await resolveCategoryId(categoryName);
    const now = new Date();

    const createdDevices = await transaction(async (tx) => {
      const inserted = [];
      for (const candidateSn of snList) {
        const result = await tx.run(
          `INSERT INTO devices (name, sn, category_id, room_id, \`condition\`, lynk_capable, lynk_status, notes, updated_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [name, candidateSn, catRow.id, roomId, condition, lynkCapable, lynkStatus, notes, now, now]
        );
        const row = await tx.get(`${DEVICE_SELECT} WHERE d.id = ?`, [result.lastInsertRowid]);
        if (row) inserted.push(row);
      }
      return inserted;
    });

    return res.status(201).json({
      device: createdDevices[0],
      devices: createdDevices,
      count: createdDevices.length
    });
  })
);

router.put(
  '/devices/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await get(`${DEVICE_SELECT} WHERE d.id = ?`, [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Perangkat tidak ditemukan.' });
    }

    const name = normalizeText(req.body.name) || existing.name;
    const categoryName = normalizeText(req.body.category) || existing.category;
    const needsSn = requiresSerialNumber(categoryName);
    const rawSn =
      req.body.sn !== undefined ? normalizeText(req.body.sn).toUpperCase() : (existing.sn || '');
    const sn = needsSn ? rawSn : null;

    if (needsSn && !sn) {
      return res.status(400).json({
        error: `Serial Number wajib diisi untuk kategori ${categoryName}.`
      });
    }

    const roomId = normalizeText(req.body.room_id) || existing.room_id;
    const condition = normalizeText(req.body.condition) || existing.condition;
    const notes = req.body.notes !== undefined ? normalizeText(req.body.notes) : existing.notes;

    const room = await get('SELECT * FROM rooms WHERE id = ?', [roomId]);
    if (!room) {
      return res.status(400).json({ error: 'Lokasi kamar tidak ditemukan.' });
    }

    if (sn) {
      const dup = await get('SELECT id FROM devices WHERE LOWER(sn) = LOWER(?) AND id != ?', [sn, id]);
      if (dup) {
        return res.status(409).json({ error: `Serial Number "${sn}" sudah dipakai perangkat lain.` });
      }
    }

    const lynkCapable =
      req.body.lynk_capable !== undefined
        ? Number(Boolean(req.body.lynk_capable))
        : categoryName.toLowerCase().includes('tv')
          ? 1
          : existing.lynk_capable;
    let lynkStatus = req.body.lynk_status !== undefined ? normalizeText(req.body.lynk_status) : existing.lynk_status;
    if (!lynkCapable) {
      lynkStatus = 'None';
    } else if (!['Synced', 'Offline'].includes(lynkStatus)) {
      lynkStatus = condition === 'Normal' ? 'Synced' : 'Offline';
    }

    const catRow = await resolveCategoryId(categoryName);
    const now = new Date();

    await run(
      `UPDATE devices
       SET name = ?, sn = ?, category_id = ?, room_id = ?, \`condition\` = ?,
           lynk_capable = ?, lynk_status = ?, notes = ?, updated_at = ?
       WHERE id = ?`,
      [name, sn, catRow.id, roomId, condition, lynkCapable, lynkStatus, notes, now, id]
    );

    const updated = await get(`${DEVICE_SELECT} WHERE d.id = ?`, [id]);
    return res.json({ device: updated });
  })
);

router.patch(
  '/devices/:id/sync',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM devices WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Perangkat tidak ditemukan.' });
    }
    if (!existing.lynk_capable) {
      return res.status(400).json({ error: 'Perangkat ini tidak mendukung sinkronisasi Samsung LYNK Cloud.' });
    }

    const nextStatus = existing.lynk_status === 'Synced' ? 'Offline' : 'Synced';
    const now = new Date();
    await run('UPDATE devices SET lynk_status = ?, updated_at = ? WHERE id = ?', [nextStatus, now, id]);

    const updated = await get(`${DEVICE_SELECT} WHERE d.id = ?`, [id]);
    return res.json({ device: updated });
  })
);

router.delete(
  '/devices/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM devices WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Perangkat tidak ditemukan.' });
    }

    await run('DELETE FROM devices WHERE id = ?', [id]);
    return res.json({ deleted: true, id });
  })
);

export default router;
