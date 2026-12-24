import crypto from 'node:crypto';

const AUTH_SECRET = process.env.AUTH_SECRET || 'samabe-it-asset-2026-secret-key';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const STAFF_USER = {
  username: 'staf it',
  name: 'Staf IT',
  initials: 'IT',
  role: 'Departemen IT',
  shift: 'Samabe Bali Suites & Villas'
};

export function createAuthToken(user) {
  const payload = {
    id: user.id || 1,
    sub: user.username,
    name: user.name || STAFF_USER.name,
    initials: user.initials || STAFF_USER.initials,
    role: user.role || STAFF_USER.role,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const token = bearerToken || queryToken;

  const payload = verifyAuthToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' });
  }

  req.user = {
    id: payload.id || 1,
    username: payload.sub || STAFF_USER.username,
    name: payload.name || STAFF_USER.name,
    initials: payload.initials || STAFF_USER.initials,
    role: payload.role || STAFF_USER.role,
    shift: STAFF_USER.shift
  };
  return next();
}
