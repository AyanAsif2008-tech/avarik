// Test harness: in-memory fakes for the chatbot models + a tiny express app served over node:http.
const path = require('path');
const http = require('http');
const express = require('express');
const cookieParser = require('cookie-parser');

const dbPath = require.resolve('../db');
const state = { dbUp: true };
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { connectDB: async () => { if (!state.dbUp) throw new Error('db down'); } } };
const models = require('../models');

function reset() {
  const blocks = new Map(); const hits = new Map(); const leads = [];
  const q = (v) => ({ lean: async () => v, then: (a, b) => Promise.resolve(v).then(a, b) });
  models.ChatBlock.find = (f) => q([...blocks.values()].filter((d) => f.ident.$in.includes(d.ident)));
  models.ChatBlock.updateOne = async (f, u) => { const d = blocks.get(f.ident) || { ident: f.ident, strikes: 0, blocked_until: 0, last_strike: 0, last_reason: null, last_text_hash: null, last_text_at: 0, last_lead_email: null, last_lead_at: 0 }; Object.assign(d, u.$set); blocks.set(f.ident, d); return {}; };
  models.ChatBlock.deleteMany = async () => ({});
  models.ChatHit.findOneAndUpdate = async (f, u) => { const k = f.ident + '|' + f.bucket; const d = hits.get(k) || { ident: f.ident, bucket: f.bucket, hits: 0 }; d.hits += u.$inc.hits; hits.set(k, d); return d; };
  models.ChatHit.find = (f) => q([...hits.values()].filter((d) => d.ident === f.ident && d.bucket > f.bucket.$gt));
  models.ContactMessage.countDocuments = async () => 0;
  models.ContactMessage.exists = async (f) => leads.some((l) => f.email.test(l.email)) ? { _id: 1 } : null;
  models.ContactMessage.create = async (doc) => { leads.push(doc); return doc; };
  state.dbUp = true;
  return { blocks, hits, leads };
}

async function serve() {
  const app = express();
  app.use(express.json({ limit: '64kb' })); app.use(express.urlencoded({ extended: false })); app.use(cookieParser());
  delete require.cache[require.resolve('../routes/chatbot')];
  app.use('/api/chatbot', require('../routes/chatbot'));
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const jar = {}; // one "browser"
  function post(body, { form = false, cookie = true } = {}) {
    return new Promise((resolve, reject) => {
      const data = form ? new URLSearchParams(body).toString() : JSON.stringify(body);
      const headers = { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', 'Content-Length': Buffer.byteLength(data) };
      if (cookie && jar.avc_id) headers.Cookie = 'avc_id=' + jar.avc_id;
      const req = http.request({ host: '127.0.0.1', port, path: '/api/chatbot', method: 'POST', headers }, (res) => {
        let t = ''; res.on('data', (c) => (t += c));
        res.on('end', () => {
          const sc = [].concat(res.headers['set-cookie'] || []).find((c) => c.startsWith('avc_id='));
          if (sc) jar.avc_id = sc.split(';')[0].slice(7);
          resolve({ status: res.statusCode, body: JSON.parse(t), setCookie: sc });
        });
      });
      req.on('error', reject); req.end(data);
    });
  }
  return { post, jar, close: () => new Promise((r) => server.close(r)) };
}
module.exports = { reset, serve, state };
