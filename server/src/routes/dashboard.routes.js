import { Router } from 'express';
import { all, get } from '../db/database.js';
import { asyncHandler } from '../utils/helpers.js';

const router = Router();

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const totalAssets = Number((await get('SELECT COUNT(*) AS count FROM devices'))?.count ?? 0);
    const inRepair = Number(
      (await get("SELECT COUNT(*) AS count FROM devices WHERE `condition` = 'Dalam Perbaikan'"))?.count ?? 0
    );
    const damaged = Number(
      (await get("SELECT COUNT(*) AS count FROM devices WHERE `condition` = 'Rusak'"))?.count ?? 0
    );

    const usedCatRows = await all(`
      SELECT DISTINCT c.id, c.name
      FROM devices d
      JOIN categories c ON c.id = d.category_id
      ORDER BY c.name ASC
    `);
    const storageCountRow = await get(`
      SELECT COUNT(*) AS count
      FROM rooms r
      JOIN areas a ON a.id = r.area_id
      WHERE a.name = 'Storage / Gudang'
    `);
    const hasStorage = Number(storageCountRow?.count ?? 0) > 0;
    const spareRows = await all(`
      SELECT c.name AS category, COUNT(*) AS qty
      FROM devices d
      JOIN categories c ON c.id = d.category_id
      JOIN rooms r ON r.id = d.room_id
      JOIN areas a ON a.id = r.area_id
      WHERE a.name = 'Storage / Gudang' AND d.\`condition\` = 'Normal'
      GROUP BY c.name
    `);
    const spareMap = Object.fromEntries(spareRows.map((row) => [row.category, Number(row.qty)]));
    const lowStockItems =
      totalAssets > 0 && hasStorage
        ? usedCatRows
            .map((row) => ({ category: row.name, available: spareMap[row.name] || 0 }))
            .filter((item) => item.available <= 1)
        : [];

    const areaRows = await all(`
      SELECT
        a.name AS area,
        a.sort_order,
        COUNT(d.id) AS total_devices,
        SUM(CASE WHEN d.\`condition\` = 'Normal' THEN 1 ELSE 0 END) AS normal_devices,
        SUM(CASE WHEN d.\`condition\` = 'Dalam Perbaikan' THEN 1 ELSE 0 END) AS repair_devices,
        SUM(CASE WHEN d.\`condition\` = 'Rusak' THEN 1 ELSE 0 END) AS damaged_devices
      FROM rooms r
      JOIN areas a ON a.id = r.area_id
      LEFT JOIN devices d ON d.room_id = r.id
      GROUP BY a.id, a.name, a.sort_order
      ORDER BY a.sort_order ASC
    `);

    const areaStats = areaRows.map((row) => {
      const total = Number(row.total_devices || 0);
      const normal = Number(row.normal_devices || 0);
      const onlinePercent = total > 0 ? ((normal / total) * 100).toFixed(1) : '100.0';
      return {
        area: row.area,
        totalDevices: total,
        normalDevices: normal,
        repairDevices: Number(row.repair_devices || 0),
        damagedDevices: Number(row.damaged_devices || 0),
        onlinePercent
      };
    });

    const recentMutations = await all(`
      SELECT
        m.id, m.device_id, d.name AS device_name, d.sn AS device_sn, c.icon AS device_icon,
        m.from_room_id, fr.name AS from_room_name, m.to_room_id, tr.name AS to_room_name,
        m.reason, m.notes, m.lynk_synced, u.name AS technician, m.created_at
      FROM mutations m
      JOIN devices d ON d.id = m.device_id
      JOIN categories c ON c.id = d.category_id
      JOIN rooms fr ON fr.id = m.from_room_id
      JOIN rooms tr ON tr.id = m.to_room_id
      JOIN users u ON u.id = m.user_id
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT 5
    `);

    const activeTechnician = (await get('SELECT id, name, initials, role FROM users ORDER BY id ASC LIMIT 1')) || {
      id: 1,
      name: 'Staf IT',
      initials: 'IT',
      role: 'Departemen IT'
    };

    const lynkStats = await get(`
      SELECT
        SUM(CASE WHEN lynk_capable = 1 THEN 1 ELSE 0 END) AS total,
        SUM(CASE WHEN lynk_capable = 1 AND lynk_status = 'Synced' THEN 1 ELSE 0 END) AS synced
      FROM devices
    `);

    res.json({
      kpis: {
        totalAssets,
        inRepair,
        damagedOwnerReport: damaged,
        lowStock: lowStockItems.length
      },
      lowStockItems,
      areaStats,
      recentMutations,
      activeTechnician: {
        ...activeTechnician,
        shift: 'Samabe Bali Suites & Villas'
      },
      lynkCloud: {
        connected: true,
        syncedCount: Number(lynkStats?.synced ?? 0),
        totalCount: Number(lynkStats?.total ?? 0)
      },
      syncedAt: new Date().toISOString()
    });
  })
);

export default router;
