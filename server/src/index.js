import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';

import { initDatabase } from './db/database.js';
import { requireAuth } from './middleware/auth.js';
import authRoutes from './routes/auth.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import roomsRoutes from './routes/rooms.routes.js';
import devicesRoutes from './routes/devices.routes.js';
import categoriesRoutes from './routes/categories.routes.js';
import mutationsRoutes from './routes/mutations.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PORT = Number(process.env.PORT) || 3001;

async function startServer() {
  await initDatabase();

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'samabe-it-asset-api',
      database: 'mysql',
      dbName: process.env.DB_NAME || 'samabe_it_asset',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api', authRoutes);
  app.use('/api', requireAuth);
  app.use('/api', dashboardRoutes);
  app.use('/api', roomsRoutes);
  app.use('/api', devicesRoutes);
  app.use('/api', categoriesRoutes);
  app.use('/api', mutationsRoutes);

  // Serve built Vue SPA in production or when client/dist exists
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  });

  app.listen(PORT, () => {
    console.log(`Samabe IT Asset Express API (MySQL) berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
