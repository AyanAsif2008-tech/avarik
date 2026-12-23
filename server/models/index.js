const mongoose = require('mongoose');
const idPlugin = require('./_plugin');
const { Schema } = mongoose;
const oid = { type: Schema.Types.ObjectId, default: null };

function model(name, schema, collection) {
  schema.plugin(idPlugin);
  return mongoose.models[name] || mongoose.model(name, schema, collection);
}

// Collections mirror the old MySQL tables (same field names), so the dashboard logic ports one to one.
const User = model('User', new Schema({
  name: { type: String, required: true, maxlength: 120, trim: true },
  email: { type: String, required: true, maxlength: 190, lowercase: true, trim: true, unique: true },
  phone: { type: String, default: null, maxlength: 40 },
  company: { type: String, default: null, maxlength: 120 },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'client'], default: 'client' },
  status: { type: String, enum: ['active', 'disabled'], default: 'active' },
  last_login: { type: Date, default: null },
  created_at: { type: Date, default: Date.now },
}), 'users');

const Client = model('Client', new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: 'User' },   // unique per user; see the partial index below
  name: { type: String, required: true, maxlength: 120 },
  company: { type: String, default: null, maxlength: 120 },
  email: { type: String, default: null, maxlength: 190 },
  phone: { type: String, default: null, maxlength: 40 },
  status: { type: String, enum: ['active', 'prospect', 'inactive'], default: 'active' },
  source: { type: String, default: 'Manual', maxlength: 20 },
  notes: { type: String, default: null },
  created_at: { type: Date, default: Date.now },
}), 'clients');
Client.schema.index({ user_id: 1 }, { unique: true, partialFilterExpression: { user_id: { $type: 'objectId' } } });

// "contact_messages" = the leads (website form, chatbot, client portal requests)
const ContactMessage = model('ContactMessage', new Schema({
  name: { type: String, required: true, maxlength: 120 },
  email: { type: String, required: true, maxlength: 190 },
  phone: { type: String, default: null, maxlength: 40 },
  service: { type: String, default: null, maxlength: 80 },
  budget: { type: String, default: null, maxlength: 60 },
  message: { type: String, required: true },
  ip_address: { type: String, default: null, maxlength: 45 },
  is_read: { type: Boolean, default: false },
  status: { type: String, enum: ['new', 'contacted', 'in_progress', 'won', 'lost'], default: 'new', index: true },
  client_id: { ...oid, ref: 'Client' },
  user_id: { ...oid, ref: 'User' },
  source: { type: String, default: 'website', maxlength: 20 },
  created_at: { type: Date, default: Date.now, index: true },
}), 'contact_messages');

const LeadNote = model('LeadNote', new Schema({
  lead_id: { ...oid, ref: 'ContactMessage', index: true },
  user_id: { ...oid, ref: 'User' },
  note: { type: String, required: true },
  created_at: { type: Date, default: Date.now },
}), 'lead_notes');

const Project = model('Project', new Schema({
  title: { type: String, required: true, maxlength: 150 },
  category: { type: String, required: true, maxlength: 60 },
  description: { type: String, required: true },
  tags: { type: String, default: null, maxlength: 255 },
  accent: { type: String, default: '#C6F432', maxlength: 7 },
  link_url: { type: String, default: null, maxlength: 255 },
  image: { type: String, default: null, maxlength: 255 },   // "assets/img/projects/x.png", "/api/files/<id>" or an https URL
  is_featured: { type: Boolean, default: false },
  sort_order: { type: Number, default: 0 },
  client_id: { ...oid, ref: 'Client' },
  created_at: { type: Date, default: Date.now },
}), 'projects');

const Subscriber = model('Subscriber', new Schema({
  email: { type: String, required: true, maxlength: 190, lowercase: true, trim: true, unique: true },
  created_at: { type: Date, default: Date.now },
}), 'subscribers');

const LoginAttempt = model('LoginAttempt', new Schema({
  email: { type: String, required: true, index: true },
  ip: { type: String, required: true, index: true },
  created_at: { type: Date, default: Date.now, expires: 86400 },   // Mongo removes entries after a day
}), 'login_attempts');

// Uploaded project pictures live in MongoDB (Vercel has no writable disk). Served by GET /api/files/:id
const File = model('File', new Schema({
  name: { type: String, maxlength: 200 },
  content_type: { type: String, required: true, maxlength: 60 },
  data: { type: Buffer, required: true },
  size: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now },
}), 'files');

// Chatbot abuse controls (see server/routes/chatbot.js): strike ladder per visitor and per-minute hit buckets.
const ChatBlock = model('ChatBlock', new Schema({
  ident: { type: String, required: true, unique: true },
  strikes: { type: Number, default: 0 },
  blocked_until: { type: Number, default: 0 },      // unix seconds
  last_strike: { type: Number, default: 0 },
  last_reason: { type: String, default: null },
  last_text_hash: { type: String, default: null },  // same text re-sent within 3s is the same offence
  last_text_at: { type: Number, default: 0 },
  last_lead_email: { type: String, default: null }, // a re-sent lead whose reply got lost is already saved
  last_lead_at: { type: Number, default: 0 },
}), 'chat_blocks');

const ChatHit = model('ChatHit', new Schema({
  ident: { type: String, required: true },
  bucket: { type: Number, required: true },         // minute number
  hits: { type: Number, default: 0 },
  expires_at: { type: Date, default: () => new Date(Date.now() + 3600 * 1000), expires: 0 },
}), 'chat_hits');
ChatHit.schema.index({ ident: 1, bucket: 1 }, { unique: true });

module.exports = { User, Client, ContactMessage, LeadNote, Project, Subscriber, LoginAttempt, File, ChatBlock, ChatHit };
