const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const mongoose = require('mongoose');
const { connectDB } = require('../db');
const { User, Client, ContactMessage, LeadNote, Project, Subscriber, LoginAttempt, File } = require('../models');
const { setAuthCookie, clearAuthCookie, requireAuth, requireAdmin, requireClient, clientIp } = require('../utils/auth');
const H = require('./dash/helpers');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, error, errors) => res.status(status).json(errors ? { ok: false, error, errors } : { ok: false, error });
const invalid = (res, errors) => fail(res, 422, Object.values(errors)[0] || 'Please check the form.', errors);
const notFound = (res, what) => fail(res, 404, `That ${what} no longer exists.`);
const idOk = (id) => H.isObjectId(id);
const oid = (id) => new mongoose.Types.ObjectId(id);
const json = (d) => (d && d.toJSON ? d.toJSON() : d);
const sortNew = { created_at: -1, _id: -1 };

/** Inserts a client without a user_id key (a null value would collide in the unique user_id index). */
async function createClient(f) {
  const doc = { name: f.name, company: f.company || null, email: f.email || null, phone: f.phone || null, status: f.status || 'active',
    source: f.source || 'Manual', notes: f.notes || null, created_at: new Date() };
  if (f.user_id) doc.user_id = f.user_id;
  const r = await Client.collection.insertOne(doc);
  return r.insertedId;
}

/* =========================================================== project pictures */
router.get('/files/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return fail(res, 404, 'Not found.');
  await connectDB();
  const f = await File.findById(req.params.id);
  if (!f) return fail(res, 404, 'Not found.');
  res.set({ 'Content-Type': f.content_type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  res.send(f.data);
}));

/* =========================================================== auth */
let dummyHash = null;
const getDummyHash = () => dummyHash || (dummyHash = bcrypt.hashSync('avarik-dummy-password', 10));
const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone || '', company: u.company || '', role: u.role });

router.post('/dash/auth/login', wrap(async (req, res) => {
  await connectDB();
  const email = H.str(req.body.email).toLowerCase();
  const pass = typeof req.body.password === 'string' ? req.body.password : '';
  const ip = clientIp(req) || 'unknown';
  if (!email || !pass) return fail(res, 400, 'Please enter your email and password.');
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const [byEmail, byIp] = await Promise.all([
    LoginAttempt.countDocuments({ email, created_at: { $gt: since } }),
    LoginAttempt.countDocuments({ ip, created_at: { $gt: since } }),
  ]);
  if (byEmail >= 5 || byIp >= 25) return fail(res, 429, 'Too many failed attempts. Please wait 15 minutes and try again.');
  const row = await User.findOne({ email });
  const ok = await bcrypt.compare(pass, row ? row.password_hash : getDummyHash());   // always hash-check: no email enumeration by timing
  if (row && ok) {
    if (row.status !== 'active') return fail(res, 403, 'This account has been disabled. Please contact Avarik.');
    await LoginAttempt.deleteMany({ email });
    row.last_login = new Date();
    await row.save();
    setAuthCookie(res, row);
    return res.json({ ok: true, user: publicUser(row) });
  }
  await LoginAttempt.create({ email, ip });
  await new Promise((r) => setTimeout(r, 400));
  return fail(res, 401, 'Incorrect email or password.');
}));

router.post('/dash/auth/signup', wrap(async (req, res) => {
  await connectDB();
  if (H.str(req.body.website)) return res.json({ ok: true, bot: true });   // honeypot: bots get nowhere
  const { errors, values: v, password } = H.validateSignup(req.body);
  if (!Object.keys(errors).length && await User.exists({ email: v.email })) errors.email = 'An account with this email already exists. Try logging in.';
  if (Object.keys(errors).length) return invalid(res, errors);
  let user;
  try {
    user = await User.create({ name: v.name, email: v.email, phone: v.phone || null, company: v.company || null, password_hash: await bcrypt.hash(password, 10), role: 'client' });
    const existing = await Client.findOne({ email: v.email, user_id: null }).sort({ _id: 1 });
    if (existing) { existing.user_id = user._id; await existing.save(); }
    else await createClient({ user_id: user._id, name: v.name, company: v.company, email: v.email, phone: v.phone, status: 'active', source: 'Sign up' });
  } catch (e) {
    if (user) await User.deleteOne({ _id: user._id }).catch(() => {});
    if (e && e.code === 11000 && !user) return invalid(res, { email: 'An account with this email already exists. Try logging in.' });
    console.error('Signup failed:', e);
    return fail(res, 500, 'We could not create your account right now. Please try again.');
  }
  res.status(201).json({ ok: true, message: `Your account is ready, ${v.name}! Please log in to open your dashboard.` });
}));

router.post('/dash/auth/logout', (req, res) => { clearAuthCookie(res); res.json({ ok: true }); });

router.get('/dash/auth/me', requireAuth, wrap(async (req, res) => {
  const out = { ok: true, user: publicUser(req.user) };
  if (req.user.role === 'admin') out.new_leads = await ContactMessage.countDocuments({ status: 'new' });
  res.json(out);
}));

/* profile (admin + client) */
router.post('/dash/profile', requireAuth, wrap(async (req, res) => {
  const u = req.user;
  const { errors, values: v } = H.validateProfile(req.body);
  if (!errors.email && await User.exists({ email: v.email, _id: { $ne: u._id } })) errors.email = 'Another account already uses this email.';
  if (Object.keys(errors).length) return invalid(res, errors);
  try {
    await User.updateOne({ _id: u._id }, { $set: { name: v.name, email: v.email, phone: v.phone || null, company: v.company || null } });
  } catch (e) {
    if (e && e.code === 11000) return invalid(res, { email: 'Another account already uses this email.' });
    throw e;
  }
  if (u.role !== 'admin') await Client.updateOne({ user_id: u._id }, { $set: { name: v.name, email: v.email, phone: v.phone || null, company: v.company || null } });
  res.json({ ok: true, message: 'Profile saved.', user: { id: String(u._id), role: u.role, ...v } });
}));

router.post('/dash/profile/password', requireAuth, wrap(async (req, res) => {
  const cur = typeof req.body.current === 'string' ? req.body.current : '';
  const nw = typeof req.body.password === 'string' ? req.body.password : '';
  const conf = typeof req.body.confirm === 'string' ? req.body.confirm : '';
  const errors = {};
  const row = await User.findById(req.user._id).select('password_hash');
  if (!row || !(await bcrypt.compare(cur, row.password_hash))) errors.current = 'Your current password is not correct.';
  if (Buffer.byteLength(nw) < 8 || Buffer.byteLength(nw) > 72) errors.password = 'Use 8 to 72 characters.';
  else if (nw !== conf) errors.confirm = 'The passwords do not match.';
  if (Object.keys(errors).length) return invalid(res, errors);
  row.password_hash = await bcrypt.hash(nw, 10);
  await row.save();
  res.json({ ok: true, message: 'Password changed.' });
}));

/* =========================================================== admin */
const admin = express.Router();
router.use('/dash/admin', requireAuth, requireAdmin, admin);

admin.get('/overview', wrap(async (req, res) => {
  const now = new Date();
  const months = H.lastMonths(6, now);
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [newLeads, totalLeads, clients, projects, subs, won, thisMonth, perMonth, byStatus, recentLeads, recentClients, me] = await Promise.all([
    ContactMessage.countDocuments({ status: 'new' }),
    ContactMessage.countDocuments({}),
    Client.countDocuments({}),
    Project.countDocuments({}),
    Subscriber.countDocuments({}),
    ContactMessage.countDocuments({ status: 'won' }),
    ContactMessage.countDocuments({ created_at: { $gte: monthStart } }),
    ContactMessage.aggregate([{ $match: { created_at: { $gte: months[0].start } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$created_at', timezone: 'UTC' } }, c: { $sum: 1 } } }]),
    ContactMessage.aggregate([{ $group: { _id: '$status', c: { $sum: 1 } } }]),
    ContactMessage.find().select('name email service status created_at').sort(sortNew).limit(6),
    Client.find().select('name company source created_at').sort(sortNew).limit(5),
    User.findById(req.user._id).select('password_hash'),
  ]);
  const pm = Object.fromEntries(perMonth.map((r) => [r._id, r.c]));
  const dist = Object.fromEntries(Object.keys(H.LEAD_STATUSES).map((k) => [k, 0]));
  byStatus.forEach((r) => { if (r._id in dist) dist[r._id] = r.c; });
  res.json({
    ok: true, new_leads: newLeads, total_leads: totalLeads, clients, projects, subscribers: subs, won, this_month: thisMonth,
    months: months.map((m) => ({ key: m.key, label: m.label, short: m.short, count: pm[m.key] || 0 })),
    dist, recent_leads: recentLeads.map(json), recent_clients: recentClients.map(json),
    default_password: !!(me && await bcrypt.compare(H.DEFAULT_ADMIN_PASSWORD, me.password_hash)),
  });
}));

/* ---- leads */
const leadSearch = (q) => { const rx = new RegExp(H.escapeRegex(q), 'i'); return { $or: ['name', 'email', 'message', 'service', 'phone'].map((f) => ({ [f]: rx })) }; };

admin.get('/leads', wrap(async (req, res) => {
  let status = String(req.query.status || 'all');
  if (status !== 'all' && !H.LEAD_STATUSES[status]) status = 'all';
  const q = H.str(req.query.q);
  const filter = {};
  if (status !== 'all') filter.status = status;
  if (q) Object.assign(filter, leadSearch(q));
  const total = await ContactMessage.countDocuments(filter);
  const pg = H.paginate(total, H.PER_PAGE, req.query.page);
  const [rows, grouped] = await Promise.all([
    ContactMessage.find(filter).sort(sortNew).skip(pg.offset).limit(H.PER_PAGE),
    ContactMessage.aggregate([{ $group: { _id: '$status', c: { $sum: 1 } } }]),
  ]);
  const counts = { all: 0, ...Object.fromEntries(Object.keys(H.LEAD_STATUSES).map((k) => [k, 0])) };
  grouped.forEach((r) => { if (r._id in counts) counts[r._id] = r.c; counts.all += r.c; });
  res.json({ ok: true, rows: rows.map(json), counts, total, page: pg.page, pages: pg.pages, status, q });
}));

async function loadLead(req, res) {
  if (!idOk(req.params.id)) { notFound(res, 'lead'); return null; }
  const lead = await ContactMessage.findById(req.params.id);
  if (!lead) { notFound(res, 'lead'); return null; }
  return lead;
}

admin.get('/leads/:id', wrap(async (req, res) => {
  const lead = await loadLead(req, res); if (!lead) return;
  if (!lead.is_read) { lead.is_read = true; await lead.save(); }
  const notes = await LeadNote.find({ lead_id: lead._id }).sort(sortNew);
  const authors = await User.find({ _id: { $in: notes.map((n) => n.user_id).filter(Boolean) } }).select('name');
  const names = Object.fromEntries(authors.map((a) => [String(a._id), a.name]));
  res.json({ ok: true, lead: json(lead), notes: notes.map((n) => ({ ...json(n), author: names[String(n.user_id)] || 'Admin' })) });
}));

admin.post('/leads/:id/status', wrap(async (req, res) => {
  const lead = await loadLead(req, res); if (!lead) return;
  const s = H.str(req.body.status);
  if (!H.LEAD_STATUSES[s]) return fail(res, 422, 'Please choose a valid status.');
  lead.status = s; await lead.save();
  res.json({ ok: true, message: `Status updated to “${H.LEAD_STATUSES[s]}”.`, lead: json(lead) });
}));

admin.post('/leads/:id/notes', wrap(async (req, res) => {
  const lead = await loadLead(req, res); if (!lead) return;
  const note = H.str(req.body.note);
  if (!note || H.len(note) > 2000) return fail(res, 422, 'Please write a note (max 2000 characters).');
  const n = await LeadNote.create({ lead_id: lead._id, user_id: req.user._id, note });
  res.status(201).json({ ok: true, message: 'Note added.', note: { ...json(n), author: req.user.name } });
}));

admin.delete('/leads/:id/notes/:noteId', wrap(async (req, res) => {
  const lead = await loadLead(req, res); if (!lead) return;
  if (!idOk(req.params.noteId)) return notFound(res, 'note');
  await LeadNote.deleteOne({ _id: req.params.noteId, lead_id: lead._id });
  res.json({ ok: true, message: 'Note deleted.' });
}));

admin.post('/leads/:id/convert', wrap(async (req, res) => {
  const lead = await loadLead(req, res); if (!lead) return;
  let cid = lead.client_id;
  let message = null;
  if (!cid) {
    const email = String(lead.email || '').toLowerCase();
    const ex = await Client.findOne({ email }).sort({ _id: 1 }).select('_id');
    cid = ex ? ex._id : await createClient({ name: lead.name, email, phone: lead.phone, status: 'active', source: 'Lead',
      notes: 'Converted from a lead on ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) + '.' });
    lead.client_id = cid; lead.status = 'won'; await lead.save();
    message = 'Lead converted to a client and marked as won.';
  }
  res.json({ ok: true, message, client_id: String(cid) });
}));

admin.delete('/leads/:id', wrap(async (req, res) => {
  const lead = await loadLead(req, res); if (!lead) return;
  await LeadNote.deleteMany({ lead_id: lead._id });
  await lead.deleteOne();
  res.json({ ok: true, message: 'Lead deleted.' });
}));

/* ---- clients */
admin.get('/clients', wrap(async (req, res) => {
  let status = String(req.query.status || 'all');
  if (status !== 'all' && !H.CLIENT_STATUSES[status]) status = 'all';
  const q = H.str(req.query.q);
  const filter = {};
  if (status !== 'all') filter.status = status;
  if (q) { const rx = new RegExp(H.escapeRegex(q), 'i'); filter.$or = ['name', 'email', 'company', 'phone'].map((f) => ({ [f]: rx })); }
  const total = await Client.countDocuments(filter);
  const pg = H.paginate(total, H.PER_PAGE, req.query.page);
  const [docs, grouped] = await Promise.all([
    Client.find(filter).sort(sortNew).skip(pg.offset).limit(H.PER_PAGE),
    Client.aggregate([{ $group: { _id: '$status', c: { $sum: 1 } } }]),
  ]);
  const users = await User.find({ _id: { $in: docs.map((c) => c.user_id).filter(Boolean) } }).select('status last_login');
  const um = Object.fromEntries(users.map((x) => [String(x._id), x]));
  const rows = await Promise.all(docs.map(async (c) => {
    const or = [{ client_id: c._id }]; if (c.user_id) or.push({ user_id: c.user_id });
    const [projects, leads] = await Promise.all([Project.countDocuments({ client_id: c._id }), ContactMessage.countDocuments({ $or: or })]);
    const acc = c.user_id ? um[String(c.user_id)] : null;
    return { ...json(c), acc_status: acc ? acc.status : null, projects, leads };
  }));
  const counts = { all: 0, ...Object.fromEntries(Object.keys(H.CLIENT_STATUSES).map((k) => [k, 0])) };
  grouped.forEach((r) => { if (r._id in counts) counts[r._id] = r.c; counts.all += r.c; });
  res.json({ ok: true, rows, counts, total, page: pg.page, pages: pg.pages, status, q });
}));

async function clientDetail(c) {
  const account = c.user_id ? await User.findById(c.user_id).select('email status last_login created_at') : null;
  const or = [{ client_id: c._id }]; if (account) or.push({ user_id: account._id });
  const [projects, leads] = await Promise.all([
    Project.find({ client_id: c._id }).sort({ sort_order: 1, _id: 1 }),
    ContactMessage.find({ $or: or }).select('service status created_at').sort(sortNew).limit(10),
  ]);
  return { client: json(c), account: account ? json(account) : null, projects: projects.map(json), leads: leads.map(json) };
}

admin.get('/clients/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return notFound(res, 'client');
  const c = await Client.findById(req.params.id);
  if (!c) return notFound(res, 'client');
  res.json({ ok: true, ...(await clientDetail(c)) });
}));

admin.post('/clients', wrap(async (req, res) => {
  const { errors, values: v } = H.validateClient(req.body);
  if (Object.keys(errors).length) return invalid(res, errors);
  const id = await createClient({ ...v, source: 'Manual' });
  res.status(201).json({ ok: true, message: 'Client added.', id: String(id) });
}));

admin.put('/clients/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return notFound(res, 'client');
  const c = await Client.findById(req.params.id);
  if (!c) return notFound(res, 'client');
  const account = c.user_id ? await User.findById(c.user_id).select('email') : null;
  const { errors, values: v } = H.validateClient({ ...req.body, ...(account ? { email: c.email || account.email } : {}) });
  if (Object.keys(errors).length) return invalid(res, errors);
  Object.assign(c, { name: v.name, company: v.company || null, email: v.email || null, phone: v.phone || null, status: v.status, notes: v.notes || null });
  await c.save();
  if (account) await User.updateOne({ _id: account._id }, { $set: { name: v.name, company: v.company || null, phone: v.phone || null } });
  res.json({ ok: true, message: 'Client saved.', id: String(c._id) });
}));

async function clientAccount(req, res) {
  if (!idOk(req.params.id)) { notFound(res, 'client'); return null; }
  const c = await Client.findById(req.params.id);
  if (!c) { notFound(res, 'client'); return null; }
  const account = c.user_id ? await User.findOne({ _id: c.user_id, role: 'client' }) : null;
  if (!account) { fail(res, 404, 'This client has no login account.'); return null; }
  return account;
}

admin.post('/clients/:id/toggle', wrap(async (req, res) => {
  const a = await clientAccount(req, res); if (!a) return;
  a.status = a.status === 'active' ? 'disabled' : 'active'; await a.save();
  res.json({ ok: true, message: a.status === 'disabled' ? 'Login disabled. This client can no longer sign in.' : 'Login enabled again.' });
}));

admin.post('/clients/:id/password', wrap(async (req, res) => {
  const a = await clientAccount(req, res); if (!a) return;
  const pw = typeof req.body.new_password === 'string' ? req.body.new_password : '';
  if (Buffer.byteLength(pw) < 8 || Buffer.byteLength(pw) > 200) return fail(res, 422, 'The new password must have at least 8 characters.');
  a.password_hash = await bcrypt.hash(pw, 10); await a.save();
  res.json({ ok: true, message: 'Password changed. Share the new password with your client.' });
}));

admin.delete('/clients/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return notFound(res, 'client');
  const c = await Client.findById(req.params.id);
  if (!c) return notFound(res, 'client');
  const or = [{ client_id: c._id }];
  if (c.user_id) { await User.deleteOne({ _id: c.user_id, role: 'client' }); or.push({ user_id: c.user_id }); }
  await ContactMessage.updateMany({ $or: or }, { $set: { client_id: null, user_id: null } });
  await Project.updateMany({ client_id: c._id }, { $set: { client_id: null } });
  await c.deleteOne();
  res.json({ ok: true, message: 'Client deleted.' });
}));

/* ---- projects */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: H.MAX_IMAGE_BYTES, files: 1, fields: 20 } });
const IMG_UPLOAD_ERR = 'Upload failed. Use a JPG, PNG, WebP or GIF picture up to 2 MB.';
const takeUpload = (req, res, next) => upload.single('image')(req, res, (err) => {
  if (err) return invalid(res, { image: IMG_UPLOAD_ERR });
  next();
});
const dropUploaded = async (ref) => { const id = H.uploadedFileId(ref); if (id) await File.deleteOne({ _id: id }); };

admin.get('/projects', wrap(async (req, res) => {
  const [projects, clients] = await Promise.all([
    Project.find().sort({ sort_order: 1, _id: 1 }),
    Client.find().select('name company').sort({ name: 1 }),
  ]);
  const cm = Object.fromEntries(clients.map((c) => [String(c._id), c.name]));
  res.json({
    ok: true,
    projects: projects.map((p) => ({ ...json(p), client_name: p.client_id ? cm[String(p.client_id)] || null : null })),
    clients: clients.map(json),
    categories: [...new Set(projects.map((p) => p.category))],
  });
}));

async function saveProject(req, res, existing) {
  const b = req.body || {};
  const { errors, values } = H.parseProject(b);
  let clientId = null;
  if (idOk(String(b.client_id || '')) && await Client.exists({ _id: b.client_id })) clientId = oid(b.client_id);
  const current = existing ? existing.image || '' : '';
  const imageUrl = H.str(b.image_url);
  let image = current, newFileId = null;
  if (!Object.keys(errors).length) {
    if (req.file) {
      const kind = H.sniffImage(req.file.buffer);
      if (!kind) errors.image = 'That file is not a JPG, PNG, WebP or GIF picture.';
      else {
        const f = await File.create({ name: String(req.file.originalname || 'picture.' + kind.ext).slice(0, 200), content_type: kind.type, data: req.file.buffer, size: req.file.buffer.length });
        newFileId = f._id; image = '/api/files/' + f._id;
      }
    } else if (imageUrl) {
      const ok = H.cleanImageRef(imageUrl);
      if (!ok || ok.length > 255) errors.image = 'Picture address must be a full https:// link or a path starting with assets/.';
      else image = ok;
    } else if (['1', 'true', 'on', true].includes(b.remove_image)) image = '';
  }
  if (Object.keys(errors).length) return invalid(res, errors);
  const data = { ...values, image: image || null, client_id: clientId };
  try {
    let p;
    if (existing) { existing.set(data); p = await existing.save(); } else p = await Project.create(data);
    if (image !== current) await dropUploaded(current);
    return res.status(existing ? 200 : 201).json({ ok: true, message: existing ? 'Project updated.' : 'Project added.', project: json(p) });
  } catch (e) {
    if (newFileId) await File.deleteOne({ _id: newFileId }).catch(() => {});
    throw e;
  }
}

admin.post('/projects', takeUpload, wrap((req, res) => saveProject(req, res, null)));
admin.put('/projects/:id', takeUpload, wrap(async (req, res) => {
  if (!idOk(req.params.id)) return notFound(res, 'project');
  const p = await Project.findById(req.params.id);
  if (!p) return notFound(res, 'project');
  return saveProject(req, res, p);
}));
admin.delete('/projects/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return notFound(res, 'project');
  const p = await Project.findByIdAndDelete(req.params.id);
  if (p) await dropUploaded(p.image);
  res.json({ ok: true, message: 'Project deleted.' });
}));

/* ---- subscribers */
admin.get('/subscribers/export', wrap(async (req, res) => {
  const rows = await Subscriber.find().select('email created_at').sort(sortNew);
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="avarik-subscribers-${new Date().toISOString().slice(0, 10)}.csv"` });
  res.send(H.subscribersCsv(rows));
}));

admin.get('/subscribers', wrap(async (req, res) => {
  const q = H.str(req.query.q);
  const filter = q ? { email: new RegExp(H.escapeRegex(q), 'i') } : {};
  const total = await Subscriber.countDocuments(filter);
  const pg = H.paginate(total, H.SUBSCRIBERS_PER_PAGE, req.query.page);
  const rows = await Subscriber.find(filter).sort(sortNew).skip(pg.offset).limit(H.SUBSCRIBERS_PER_PAGE);
  res.json({ ok: true, rows: rows.map(json), total, page: pg.page, pages: pg.pages, q });
}));

admin.delete('/subscribers/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return notFound(res, 'subscriber');
  await Subscriber.deleteOne({ _id: req.params.id });
  res.json({ ok: true, message: 'Subscriber removed.' });
}));

/* =========================================================== client area */
const area = express.Router();
router.use('/dash/client', requireAuth, requireClient, area);
const myClient = (u) => Client.findOne({ user_id: u._id }).select('_id');

area.get('/overview', wrap(async (req, res) => {
  const me = await myClient(req.user);
  const [reqs, prj] = await Promise.all([
    ContactMessage.find({ user_id: req.user._id }).select('service message status created_at').sort(sortNew),
    me ? Project.find({ client_id: me._id }).sort({ sort_order: 1, _id: 1 }) : [],
  ]);
  res.json({
    ok: true, total_requests: reqs.length, open_requests: reqs.filter((r) => !['won', 'lost'].includes(r.status)).length,
    project_count: prj.length, requests: reqs.slice(0, 5).map(json), projects: prj.slice(0, 3).map(json),
  });
}));

area.get('/requests', wrap(async (req, res) => {
  const rows = await ContactMessage.find({ user_id: req.user._id }).select('service budget message status created_at').sort(sortNew).limit(100);
  res.json({ ok: true, rows: rows.map(json), services: H.REQUEST_SERVICES });
}));

area.post('/requests', wrap(async (req, res) => {
  const { errors, values: v } = H.validateRequest(req.body);
  if (Object.keys(errors).length) return invalid(res, errors);
  const me = await myClient(req.user);
  await ContactMessage.create({
    name: req.user.name, email: req.user.email, phone: req.user.phone || null, service: v.service, budget: v.budget || null, message: v.message,
    ip_address: clientIp(req) || null, status: 'new', client_id: me ? me._id : null, user_id: req.user._id, source: 'portal',
  });
  res.status(201).json({ ok: true, message: 'Request sent. We will get back to you soon.' });
}));

area.get('/projects', wrap(async (req, res) => {
  const me = await myClient(req.user);
  const rows = me ? await Project.find({ client_id: me._id }).sort({ sort_order: 1, _id: 1 }) : [];
  res.json({ ok: true, projects: rows.map(json) });
}));

module.exports = router;
