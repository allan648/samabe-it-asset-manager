import { Router } from 'express';
import { get } from '../db/database.js';
import { createAuthToken, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/helpers.js';

const router = Router();

router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '').trim();

    if (!username || !password) {
      return res.status(400).json({ error: 'Username dan password wajib diisi.' });
    }

    const userRow = await get(
      'SELECT id, username, password, name, initials, role FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
      [username]
    );

    if (!userRow || userRow.password !== password) {
      return res.status(401).json({ error: 'Username atau password salah.' });
    }

    const user = {
      id: userRow.id,
      username: userRow.username,
      name: userRow.name,
      initials: userRow.initials,
      role: userRow.role,
      shift: 'Samabe Bali Suites & Villas'
    };

    const token = createAuthToken(user);
    return res.json({ token, user });
  })
);

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
