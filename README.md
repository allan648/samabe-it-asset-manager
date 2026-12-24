# Samabe IT Asset Manager (Vue.js + Express.js + MySQL)

Aplikasi manajemen aset IT untuk **Departemen IT — Samabe Bali Suites & Villas**, menggunakan **Vue 3 (Vite + Tailwind CSS + Vue Router)** di sisi frontend dan **Express.js + MySQL (`mysql2`)** di sisi backend.

## Struktur Proyek

- `client/` — Frontend SPA Vue 3 (`src/views/`, `src/components/`, `src/router/`, `src/services/api.js`)
- `server/` — Backend REST API Express.js (`src/index.js`, `src/db/`, `src/routes/`, `.env`)
- `docs/` — Dokumentasi desain ([DESIGN.md](docs/DESIGN.md))

## Konfigurasi Database MySQL

Atur koneksi MySQL di `server/.env` (contoh tersedia di `server/.env.example`):

```env
PORT=3001
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=samabe_it_asset
```

## Menjalankan Aplikasi

```bash
# 1. Install dependencies (root, server, client)
npm run install:all

# 2. Mode Development (Express API :3001 + Vite Vue :5173)
npm run dev

# 3. Mode Production (Build Vue + jalankan Express di :3001)
npm run build
npm start
```
