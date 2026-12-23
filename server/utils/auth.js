const jwt = require('jsonwebtoken');
const { connectDB } = require('../db');
const { User } = require('../models');

const COOKIE = 'avarik_dash';
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set');
  return s;
}
const isProd = () => process.env.NODE_ENV === 'production' || !!process.env.VERCEL;

function setAuthCookie(res, user) {
  const token = jwt.sign({ id: String(user._id || user.id), role: user.role }, secret(), { expiresIn: '7d' });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: isProd(), maxAge: MAX_AGE_MS, path: '/' });
}
function clearAuthCookie(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure: isProd(), path: '/' });
}

/** Loads the signed-in user (re-checked against the database on every request, like the old PHP bootstrap). Sets req.user. */
async function requireAuth(req, res, next) {
  try {
    const token = req.cookies && req.cookies[COOKIE];
    if (!token) return res.status(401).json({ ok: false, error: 'Please sign in.' });
    let payload;
    try { payload = jwt.verify(token, secret()); } catch (e) { clearAuthCookie(res); return res.status(401).json({ ok: false, error: 'Please sign in again.' }); }
    await connectDB();
    const u = await User.findById(payload.id).select('-password_hash');
    if (!u || u.status !== 'active') { clearAuthCookie(res); return res.status(401).json({ ok: false, error: 'Please sign in again.' }); }
    req.user = u;
    next();
  } catch (err) { next(err); }
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ ok: false, error: 'That page is only available to the admin.' });
  next();
}
function requireClient(req, res, next) {
  if (!req.user || req.user.role === 'admin') return res.status(403).json({ ok: false, error: 'That page is only available to clients.' });
  next();
}

const clientIp = (req) => String((req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '').trim().slice(0, 45);

module.exports = { COOKIE, setAuthCookie, clearAuthCookie, requireAuth, requireAdmin, requireClient, clientIp };
