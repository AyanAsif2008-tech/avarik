const express = require('express');
const cookieParser = require('cookie-parser');
const { connectDB } = require('./db');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);   // Vercel sits behind a proxy: needed for the real client IP
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
app.use(cookieParser());
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.get('/api/health', async (req, res) => {
  try { await connectDB(); res.json({ ok: true, db: 'connected' }); }
  catch (e) { res.status(503).json({ ok: false, db: 'unreachable', error: e.message }); }
});

// Public site: projects, contact form, newsletter  (server/routes/public.js)
app.use('/api', require('./routes/public'));
// Chatbot: moderation + lead capture  (server/routes/chatbot.js)
app.use('/api/chatbot', require('./routes/chatbot'));
// Dashboard: auth, admin and client area, project image files  (server/routes/dashboard.js)
app.use('/api', require('./routes/dashboard'));

app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Avarik API error:', err && err.stack || err);
  res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
});

module.exports = app;
