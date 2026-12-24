import { Router } from 'express';
import { all, get, run } from '../db/database.js';
import { asyncHandler, normalizeText } from '../utils/helpers.js';

const router = Router();

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const search = normalizeText(req.query.search).toLowerCase();

    let rows = await all(`
      SELECT
        c.*,
        COUNT(d.id) AS device_count
      FROM categories c
      LEFT JOIN devices d ON d.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name ASC
    `);

    rows = rows.map((r) => ({
      ...r,
      device_count: Number(r.device_count || 0)
    }));

    if (search) {
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.sub_category.toLowerCase().includes(search) ||
          c.description.toLowerCase().includes(search)
      );
    }

    res.json({ categories: rows });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const name = normalizeText(req.body.name);
    const subCategory = normalizeText(req.body.sub_category) || 'Perangkat IT';
    const icon = normalizeText(req.body.icon) || 'devices';
    const description = normalizeText(req.body.description);

    if (!name) {
      return res.status(400).json({ error: 'Nama kategori wajib diisi.' });
    }

    const existing = await get('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)', [name]);
    if (existing) {
      return res.status(409).json({ error: `Kategori "${name}" sudah terdaftar.` });
    }

    const result = await run(
      'INSERT INTO categories (name, sub_category, icon, description, created_at) VALUES (?, ?, ?, ?, ?)',
      [name, subCategory, icon, description, new Date()]
    );

    const created = await get('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]);
    return res.status(201).json({ category: { ...created, device_count: 0 } });
  })
);

router.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    }

    const name = normalizeText(req.body.name) || existing.name;
    const subCategory =
      req.body.sub_category !== undefined ? normalizeText(req.body.sub_category) : existing.sub_category;
    const icon = normalizeText(req.body.icon) || existing.icon;
    const description =
      req.body.description !== undefined ? normalizeText(req.body.description) : existing.description;

    const dup = await get('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?', [name, id]);
    if (dup) {
      return res.status(409).json({ error: `Nama kategori "${name}" sudah digunakan.` });
    }

    await run(
      'UPDATE categories SET name = ?, sub_category = ?, icon = ?, description = ? WHERE id = ?',
      [name, subCategory, icon, description, id]
    );

    const updated = await get(
      `SELECT c.*, COUNT(d.id) AS device_count
       FROM categories c LEFT JOIN devices d ON d.category_id = c.id
       WHERE c.id = ? GROUP BY c.id`,
      [id]
    );

    return res.json({
      category: { ...updated, device_count: Number(updated?.device_count || 0) }
    });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    }

    const countRow = await get('SELECT COUNT(*) AS count FROM devices WHERE category_id = ?', [id]);
    const usedCount = Number(countRow?.count ?? 0);
    if (usedCount > 0) {
      return res.status(400).json({
        error: `Kategori "${existing.name}" tidak dapat dihapus karena masih digunakan oleh ${usedCount} perangkat.`
      });
    }

    await run('DELETE FROM categories WHERE id = ?', [id]);
    return res.json({ deleted: true, id });
  })
);

export default router;
