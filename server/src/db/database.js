import mysql from 'mysql2/promise';

let pool = null;

async function columnExists(tableName, columnName) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return Number(rows[0]?.cnt ?? 0) > 0;
}

export async function initDatabase() {
  if (pool) return pool;

  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD ?? '';
  const database = process.env.DB_NAME || 'samabe_it_asset';

  pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    timezone: 'local'
  });

  await pool.query('SELECT 1');

  // 1. Users table (single staff account)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      username VARCHAR(64) NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(100) NOT NULL,
      initials VARCHAR(10) NOT NULL,
      role VARCHAR(100) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_users_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(
    `INSERT IGNORE INTO users (username, password, name, initials, role)
     VALUES ('staf it', '5758', 'Staf IT', 'IT', 'Departemen IT')`
  );

  // 2. Areas table (normalized resort zones)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS areas (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      sort_order INT NOT NULL DEFAULT 10,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_areas_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const defaultAreas = [
    ['Suites Building 1', 1],
    ['Suites Building 2', 2],
    ['Villas', 3],
    ['Area (Outdoor / CCTV)', 4],
    ['Storage / Gudang', 5]
  ];
  for (const [areaName, sortOrder] of defaultAreas) {
    await pool.query(
      'INSERT IGNORE INTO areas (name, sort_order) VALUES (?, ?)',
      [areaName, sortOrder]
    );
  }

  // 3. Categories table
  const [existingCatTable] = await pool.query("SHOW TABLES LIKE 'categories'");
  const isNewCatTable = existingCatTable.length === 0;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(64) NOT NULL,
      sub_category VARCHAR(100) NOT NULL DEFAULT '',
      icon VARCHAR(64) NOT NULL DEFAULT 'devices',
      description VARCHAR(255) NOT NULL DEFAULT '',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_categories_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  if (isNewCatTable) {
    const starterCategories = [
      ['Smart TV', 'Elektronik Kamar', 'tv', 'Hospitality TV & Samsung LYNK'],
      ['Wi-Fi AP', 'Jaringan Nirkabel', 'wifi', 'Access Point kamar & area resort'],
      ['CCTV', 'Keamanan & CCTV', 'videocam', 'Kamera pengawas indoor & outdoor'],
      ['Smart Door', 'Keamanan Akses', 'door_front', 'Kunci pintu pintar Salto & RFID'],
      ['Telepon', 'Komunikasi VoIP', 'call', 'IP Phone kamar & back-of-house'],
      ['Old TV', 'Elektronik Kamar', 'tv', 'Unit TV generasi sebelumnya'],
      ['Audio', 'Sistem Audio', 'speaker', 'Soundbar & perangkat audio kamar']
    ];
    for (const [name, subCat, icon, desc] of starterCategories) {
      await pool.query(
        'INSERT IGNORE INTO categories (name, sub_category, icon, description) VALUES (?, ?, ?, ?)',
        [name, subCat, icon, desc]
      );
    }
  }

  // Standardize legacy 'Old tv' casing to 'Old TV'
  await pool.query("UPDATE categories SET name = 'Old TV' WHERE BINARY name = 'Old tv'");

  // 4. Rooms table (normalized with area_id FK)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rooms (
      id VARCHAR(64) NOT NULL,
      name VARCHAR(100) NOT NULL,
      type VARCHAR(100) NOT NULL,
      area_id INT UNSIGNED NOT NULL,
      floor VARCHAR(100) NOT NULL DEFAULT '',
      status ENUM('Vacant', 'Occupied', 'Storage', 'Outdoor') NOT NULL DEFAULT 'Vacant',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_rooms_name (name),
      KEY idx_rooms_area (area_id),
      CONSTRAINT fk_rooms_area
        FOREIGN KEY (area_id) REFERENCES areas(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Migrate legacy rooms.area -> rooms.area_id if upgrading from pre-3NF schema
  if (await columnExists('rooms', 'area')) {
    if (!(await columnExists('rooms', 'area_id'))) {
      await pool.query('ALTER TABLE rooms ADD COLUMN area_id INT UNSIGNED NULL AFTER type');
    }
    const [legacyRooms] = await pool.query('SELECT DISTINCT area FROM rooms WHERE area IS NOT NULL AND area <> ""');
    for (const lr of legacyRooms) {
      await pool.query('INSERT IGNORE INTO areas (name, sort_order) VALUES (?, 10)', [lr.area]);
    }
    await pool.query(`
      UPDATE rooms r
      JOIN areas a ON a.name = r.area
      SET r.area_id = a.id
      WHERE r.area_id IS NULL
    `);
    await pool.query('ALTER TABLE rooms MODIFY COLUMN area_id INT UNSIGNED NOT NULL');
    await pool.query('ALTER TABLE rooms DROP COLUMN area');
    await pool.query(`
      ALTER TABLE rooms
      ADD CONSTRAINT fk_rooms_area
      FOREIGN KEY (area_id) REFERENCES areas(id)
      ON UPDATE CASCADE ON DELETE RESTRICT
    `).catch(() => {});
  }

  // 5. Devices table (normalized with category_id FK & room_id FK)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS devices (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(150) NOT NULL,
      sn VARCHAR(100) NULL DEFAULT NULL,
      category_id INT UNSIGNED NOT NULL,
      room_id VARCHAR(64) NOT NULL,
      \`condition\` ENUM('Normal', 'Dalam Perbaikan', 'Rusak') NOT NULL DEFAULT 'Normal',
      lynk_capable TINYINT(1) NOT NULL DEFAULT 0,
      lynk_status ENUM('Synced', 'Offline', 'None') NOT NULL DEFAULT 'None',
      notes TEXT NOT NULL,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_devices_sn (sn),
      KEY idx_devices_room (room_id),
      KEY idx_devices_category (category_id),
      KEY idx_devices_condition (\`condition\`),
      CONSTRAINT fk_devices_category
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
      CONSTRAINT fk_devices_room
        FOREIGN KEY (room_id) REFERENCES rooms(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Migrate legacy devices.category -> devices.category_id if upgrading
  if (await columnExists('devices', 'category')) {
    if (!(await columnExists('devices', 'category_id'))) {
      await pool.query('ALTER TABLE devices ADD COLUMN category_id INT UNSIGNED NULL AFTER sn');
    }
    const [legacyCats] = await pool.query('SELECT DISTINCT category FROM devices WHERE category IS NOT NULL AND category <> ""');
    for (const lc of legacyCats) {
      await pool.query(
        'INSERT IGNORE INTO categories (name, sub_category, icon) VALUES (?, "Perangkat IT", "devices")',
        [lc.category]
      );
    }
    await pool.query(`
      UPDATE devices d
      JOIN categories c ON LOWER(c.name) = LOWER(d.category)
      SET d.category_id = c.id
      WHERE d.category_id IS NULL
    `);
    await pool.query('ALTER TABLE devices MODIFY COLUMN category_id INT UNSIGNED NOT NULL');
    await pool.query('ALTER TABLE devices DROP COLUMN category');
    if (await columnExists('devices', 'sub_category')) {
      await pool.query('ALTER TABLE devices DROP COLUMN sub_category');
    }
    if (await columnExists('devices', 'icon')) {
      await pool.query('ALTER TABLE devices DROP COLUMN icon');
    }
    await pool.query(`
      ALTER TABLE devices
      ADD CONSTRAINT fk_devices_category
      FOREIGN KEY (category_id) REFERENCES categories(id)
      ON UPDATE CASCADE ON DELETE RESTRICT
    `).catch(() => {});
  }

  // 6. Mutations table (normalized with FKs: device_id, from_room_id, to_room_id, user_id)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS mutations (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      device_id INT UNSIGNED NOT NULL,
      from_room_id VARCHAR(64) NOT NULL,
      to_room_id VARCHAR(64) NOT NULL,
      user_id INT UNSIGNED NOT NULL,
      reason VARCHAR(120) NOT NULL,
      notes TEXT NOT NULL,
      lynk_synced TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_mutations_device (device_id),
      KEY idx_mutations_from_room (from_room_id),
      KEY idx_mutations_to_room (to_room_id),
      KEY idx_mutations_user (user_id),
      KEY idx_mutations_created (created_at),
      CONSTRAINT fk_mutations_device
        FOREIGN KEY (device_id) REFERENCES devices(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
      CONSTRAINT fk_mutations_from_room
        FOREIGN KEY (from_room_id) REFERENCES rooms(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
      CONSTRAINT fk_mutations_to_room
        FOREIGN KEY (to_room_id) REFERENCES rooms(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
      CONSTRAINT fk_mutations_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Migrate legacy mutations redundant columns if upgrading
  if (await columnExists('mutations', 'device_name')) {
    if (!(await columnExists('mutations', 'user_id'))) {
      await pool.query('ALTER TABLE mutations ADD COLUMN user_id INT UNSIGNED NULL AFTER to_room_id');
    }
    const [uRows] = await pool.query('SELECT id FROM users ORDER BY id ASC LIMIT 1');
    const defaultUserId = uRows[0]?.id || 1;
    await pool.query('UPDATE mutations SET user_id = ? WHERE user_id IS NULL', [defaultUserId]);
    await pool.query('ALTER TABLE mutations MODIFY COLUMN user_id INT UNSIGNED NOT NULL');

    for (const col of ['device_name', 'device_sn', 'device_icon', 'from_room_name', 'to_room_name', 'technician']) {
      if (await columnExists('mutations', col)) {
        await pool.query(`ALTER TABLE mutations DROP COLUMN ${col}`);
      }
    }
    await pool.query(`
      ALTER TABLE mutations
      ADD CONSTRAINT fk_mutations_from_room FOREIGN KEY (from_room_id) REFERENCES rooms(id) ON UPDATE CASCADE ON DELETE RESTRICT
    `).catch(() => {});
    await pool.query(`
      ALTER TABLE mutations
      ADD CONSTRAINT fk_mutations_to_room FOREIGN KEY (to_room_id) REFERENCES rooms(id) ON UPDATE CASCADE ON DELETE RESTRICT
    `).catch(() => {});
    await pool.query(`
      ALTER TABLE mutations
      ADD CONSTRAINT fk_mutations_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT
    `).catch(() => {});
  }

  // Drop obsolete tables from removed features
  await pool.query('DROP TABLE IF EXISTS damage_reports');
  await pool.query('DROP TABLE IF EXISTS technicians');

  return pool;
}

export async function all(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function get(sql, params = []) {
  const rows = await all(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function run(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return {
    lastInsertRowid: result.insertId ?? null,
    changes: result.affectedRows ?? 0
  };
}

export async function transaction(fn) {
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  const tx = {
    async all(sql, params = []) {
      const [rows] = await conn.execute(sql, params);
      return rows;
    },
    async get(sql, params = []) {
      const [rows] = await conn.execute(sql, params);
      return rows.length > 0 ? rows[0] : null;
    },
    async run(sql, params = []) {
      const [result] = await conn.execute(sql, params);
      return {
        lastInsertRowid: result.insertId ?? null,
        changes: result.affectedRows ?? 0
      };
    }
  };

  try {
    const result = await fn(tx);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback error
    }
    throw err;
  } finally {
    conn.release();
  }
}
