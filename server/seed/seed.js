/**
 * Loads the data of the old MySQL site into MongoDB Atlas (users, clients, leads, projects).
 *
 *   npm run seed            -> adds anything that is missing; never overwrites or duplicates (safe to run again)
 *   npm run seed -- --reset -> empties users/clients/leads/notes/projects first, then loads everything
 *
 * Needs MONGODB_URI (and JWT_SECRET is not needed here). The accounts keep their existing passwords: the old
 * bcrypt hashes are stored as they are, so the admin signs in with the same password as before.
 * If no admin exists in the data, one is created from ADMIN_EMAIL / ADMIN_PASSWORD.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('../db');
const { User, Client, ContactMessage, Project } = require('../models');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8'));
const when = (s) => (s ? new Date(String(s).replace(' ', 'T') + 'Z') : new Date());
const none = (v) => (v === undefined || v === '' ? null : v);

async function main() {
  await connectDB();
  if (process.argv.includes('--reset')) {
    await Promise.all([User, Client, ContactMessage, Project].map((M) => M.deleteMany({})));
    console.log('Collections emptied.');
  }

  // users (old numeric id -> new ObjectId)
  const userId = {};
  for (const u of data.users) {
    const email = String(u.email).toLowerCase();
    let doc = await User.findOne({ email });
    if (!doc) {
      doc = await User.create({
        name: u.name, email, phone: none(u.phone), company: none(u.company), password_hash: u.password_hash,
        role: u.role, status: u.status, last_login: u.last_login ? when(u.last_login) : null, created_at: when(u.created_at),
      });
      console.log('user  +', email);
    }
    userId[u.id] = doc._id;
  }
  if (!(await User.exists({ role: 'admin' }))) {
    const email = String(process.env.ADMIN_EMAIL || 'admin@avarik.com').toLowerCase();
    if (!process.env.ADMIN_PASSWORD) throw new Error('No admin in the data: set ADMIN_EMAIL and ADMIN_PASSWORD before seeding.');
    await User.create({ name: 'Admin', email, password_hash: bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10), role: 'admin' });
    console.log('admin +', email);
  }

  // clients
  const clientId = {};
  for (const c of data.clients) {
    const uid = c.user_id ? userId[c.user_id] : null;
    let doc = uid ? await Client.findOne({ user_id: uid }) : await Client.findOne({ email: c.email, name: c.name });
    if (!doc) {
      const row = { name: c.name, company: none(c.company), email: none(c.email), phone: none(c.phone), status: c.status, source: c.source, notes: none(c.notes), created_at: when(c.created_at) };
      if (uid) row.user_id = uid;
      doc = await Client.create(row);
      console.log('client+', c.name);
    }
    clientId[c.id] = doc._id;
  }

  // leads (contact_messages)
  for (const m of data.contact_messages) {
    const exists = await ContactMessage.exists({ email: m.email, created_at: when(m.created_at), message: m.message });
    if (exists) continue;
    await ContactMessage.create({
      name: m.name, email: m.email, phone: none(m.phone), service: none(m.service), budget: none(m.budget), message: m.message,
      ip_address: none(m.ip_address), is_read: !!m.is_read, status: m.status || 'new', source: m.source || 'website',
      client_id: m.client_id ? clientId[m.client_id] || null : null, user_id: m.user_id ? userId[m.user_id] || null : null,
      created_at: when(m.created_at),
    });
    console.log('lead  +', m.email);
  }

  // projects (images stay at their "assets/img/projects/..." paths: the files ship in /public)
  for (const p of data.projects) {
    if (await Project.exists({ title: p.title })) continue;
    await Project.create({
      title: p.title, category: p.category, description: p.description, tags: none(p.tags), accent: p.accent || '#C6F432',
      link_url: none(p.link_url), image: none(p.image), is_featured: !!p.is_featured, sort_order: p.sort_order || 0,
      client_id: p.client_id ? clientId[p.client_id] || null : null, created_at: when(p.created_at),
    });
    console.log('project+', p.title);
  }

  console.log('Seed finished.');
  await mongoose.disconnect();
}

main().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
