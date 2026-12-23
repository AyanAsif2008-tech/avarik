# Avarik – MERN version

React 18 (Vite) front end · Node.js + Express API · MongoDB Atlas (Mongoose) · deploys on Vercel.
The design, pages, dashboard, chatbot and all behaviour are the same as the PHP/MySQL version.

```
api/index.js          Vercel serverless entry (wraps the Express app)
server/               Express API: routes, Mongoose models, auth, chatbot moderation, seed script, tests
src/pages, components public website (Home, About, Services, Portfolio, Process, Contact)
src/dashboard         admin + client dashboard (login at /dashboard)
src/legacy            the original vanilla scripts (animations, theme, preloader, chatbot widget) as init functions
public/assets/img     logo, photos and project screenshots
```

## 1. Run it on your computer
1. Install Node.js 18 or newer (https://nodejs.org).
2. Create the database (see "MongoDB Atlas" below) and copy `.env.example` to `.env`, then fill in `MONGODB_URI` and `JWT_SECRET`.
3. `npm install`
4. `npm run seed` – loads your existing data (admin and client accounts with their **current passwords**, leads, clients, projects). Safe to run again.
5. `npm run dev` – site on http://localhost:5173 , API on http://localhost:4000 . Dashboard: http://localhost:5173/dashboard

## MongoDB Atlas (database) – step by step
1. Go to https://www.mongodb.com/cloud/atlas/register and sign up (the free **M0** cluster is enough).
2. Create a cluster: choose **M0 Free**, any region close to your visitors (for Vercel, `us-east-1` / N. Virginia is the default Vercel region), click **Create**.
3. **Database Access** (left menu) → *Add New Database User* → username + a strong password (use letters and numbers; avoid `@ : / ?` in the password) → role **Read and write to any database**.
4. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`). Vercel uses changing IP addresses, so a fixed IP cannot be listed. The database is still protected by the user and password.
5. **Database** → your cluster → **Connect** → *Drivers* → copy the connection string. It looks like
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Replace `USER` and `PASSWORD`, and add the database name before the `?` →
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/avarik?retryWrites=true&w=majority`
   That whole line is your `MONGODB_URI`.
6. Put it in `.env`, run `npm run seed` once. Collections are created automatically.

## 2. Deploy on Vercel – step by step
You need the two environment variables from `.env.example`: **MONGODB_URI** and **JWT_SECRET**
(make JWT_SECRET a long random text, e.g. run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
Do the Atlas steps and `npm run seed` first, so the database already has your data.

### Option A – from GitHub (recommended)
1. Create a new repository on GitHub and upload this folder (the `.gitignore` already keeps `.env`, `node_modules` and `server/seed/data.json` out of it; `data.json` holds password hashes, so never publish it).
2. Go to https://vercel.com → **Add New… → Project** → import that repository.
3. Vercel detects Vite. Leave the defaults: *Build Command* `npm run build`, *Output Directory* `dist`.
4. Open **Environment Variables** and add `MONGODB_URI` and `JWT_SECRET` (for Production, Preview and Development).
5. Click **Deploy**. When it finishes, open the URL.

### Option B – from your computer with the Vercel CLI (no GitHub needed)
1. `npm install -g vercel`
2. In this folder run `vercel login` and follow the browser prompt.
3. `vercel` → answer the questions (new project, this directory, accept the detected settings).
4. Add the variables: `vercel env add MONGODB_URI` and `vercel env add JWT_SECRET` (choose Production, Preview, Development).
5. `vercel --prod`

### Check that it works
- `https://YOUR-SITE.vercel.app/api/health` must show `{"ok":true,"db":"connected"}`. If it says `unreachable`, the variable or the Atlas network access is wrong.
- Home page and Portfolio show your projects, `/dashboard` lets you sign in, and the chatbot answers.
- Environment variables are read at build/start time: after changing one, redeploy (Deployments → ⋯ → Redeploy).
- Custom domain: Project → Settings → Domains → add your domain and set the DNS records Vercel shows.

## Notes
- Project pictures you upload in the dashboard are stored in MongoDB (Vercel has no writable disk). Limit 2 MB per image. The original project screenshots stay as files in `public/assets/img/projects`.
- Login uses a signed cookie (`avarik_dash`, 7 days). Failed logins are throttled (5 per 15 minutes per email).
- Chatbot abuse protection uses the `chat_blocks` and `chat_hits` collections; the first offence always gets a polite warning.
- Tests of the pure logic: `npm test`.
- Reset and reload the data: `npm run seed -- --reset` (empties users, clients, leads and projects first).

## Troubleshooting
| Symptom | Fix |
|---|---|
| `/api/health` says `MONGODB_URI is not set` | Add the variable in Vercel and redeploy |
| `unreachable` / `ECONNREFUSED` / timeout | Atlas → Network Access → allow `0.0.0.0/0` |
| `bad auth` | Wrong user/password in the URI (special characters in the password must be URL-encoded) |
| Can't sign in to the dashboard | Run `npm run seed` against the same database; check JWT_SECRET is set |
| Page refresh on `/portfolio` gives 404 | Make sure `vercel.json` is deployed unchanged |
