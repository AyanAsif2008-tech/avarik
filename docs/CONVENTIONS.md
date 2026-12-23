# Conventions (shared by everyone working on this repo)
- Stack: React 18 + Vite (src/), Express + Mongoose (server/), MongoDB Atlas, deployed on Vercel (api/index.js = serverless entry).
- Models: server/models/index.js (already written; do not rename fields). API JSON uses string `id` (no _id / __v). Dates are ISO strings.
- All API responses: `{ ok: true, ... }` or `{ ok: false, error: 'message' }` with a proper HTTP status.
- Every route handler that touches the DB calls `await connectDB()` first (server/db.js) or sits behind requireAuth (which does).
- Auth: server/utils/auth.js (JWT in httpOnly cookie `avarik_dash`). Public area never needs it.
- Public pages live in src/pages (entry: src/pages/PublicApp.jsx, imports ../styles/style.css and chatbot.css).
  Dashboard lives in src/dashboard (entry: src/dashboard/DashboardApp.jsx, imports ../styles/dash.css).
- Links between the public site and /dashboard are plain <a href>, never <Link>.
- Original PHP project (for reference, do not edit): /home/claude/p12
- Do not change the visual design: reuse the existing CSS and markup (class names) exactly.
- No test database is available in this sandbox (cannot run MongoDB). Verify with `node --check`, `vite build`, and unit tests of pure logic.
