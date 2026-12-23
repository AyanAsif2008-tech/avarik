// Chatbot API (port of chatbot.php): moderation (strike ladder), status and lead capture.
// Mounted at /api/chatbot. POST '/' with { action: 'lead' (default) | 'moderate' | 'status', ... } as JSON or form data.
// Stateless: visitor identity = long random cookie `avc_id` + hash of the IP; state lives in ChatBlock / ChatHit.
const crypto = require('crypto');
const net = require('net');
const router = require('express').Router();
const { connectDB } = require('../db');
const { ChatBlock, ChatHit, ContactMessage } = require('../models');
const { clientIp } = require('../utils/auth');
const C = require('./chatbot-classify');

const COOKIE = 'avc_id';
const YEAR_MS = 365 * 24 * 3600 * 1000;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const salt = () => process.env.JWT_SECRET || 'avarik';
const nowSec = () => Math.floor(Date.now() / 1000);
const isProd = () => process.env.NODE_ENV === 'production' || !!process.env.VERCEL;
// PHP empty(): '', '0', 0, false, null, undefined
const truthy = (v) => !(v === undefined || v === null || v === false || v === '' || v === '0' || v === 0);
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** IPv6 visitors are identified by their /64 prefix (one household/phone gets a whole /64). */
function ipKey(ip) {
  ip = String(ip || 'unknown');
  const m = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (m) return m[1];
  if (net.isIPv6(ip)) {
    const [head, tail] = ip.split('::');
    const h = head ? head.split(':') : [];
    const t = tail !== undefined && tail ? tail.split(':') : [];
    const groups = tail === undefined ? h : h.concat(Array(Math.max(0, 8 - h.length - t.length)).fill('0'), t);
    return groups.slice(0, 4).map((g) => g.padStart(4, '0')).join('');
  }
  return ip;
}

function identify(req, res) {
  let id = req.cookies && req.cookies[COOKIE];
  if (typeof id !== 'string' || !/^[a-f0-9]{32,128}$/.test(id)) {
    id = crypto.randomBytes(32).toString('hex');
    res.cookie(COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: isProd(), maxAge: YEAR_MS, path: '/' });
  }
  const ip = clientIp(req);
  return { cookieHash: sha(id), c: 'c:' + sha(id), i: 'i:' + sha(ipKey(ip) + '|' + salt()), ip };
}

/** Loads the cookie + IP block documents; returns { cDoc, iDoc, until } (until = 0 when not paused). */
async function loadState(who) {
  const docs = await ChatBlock.find({ ident: { $in: [who.c, who.i] } }).lean();
  const cDoc = docs.find((d) => d.ident === who.c) || null;
  const iDoc = docs.find((d) => d.ident === who.i) || null;
  const until = Math.max((cDoc && cDoc.blocked_until) || 0, (iDoc && iDoc.blocked_until) || 0);
  return { cDoc, iDoc, until: until > nowSec() ? until : 0 };
}

/** Records one strike (never more than one per message: the first offence only warns). Returns [strikes, until]. */
async function addStrike(who, cDoc, reason, extra) {
  const now = nowSec();
  const prev = cDoc && now - (cDoc.last_strike || 0) <= 86400 ? (cDoc.strikes || 0) : 0;
  const strikes = prev + 1;
  const secs = C.ladderSeconds(strikes);
  const until = secs ? now + secs : 0;
  await ChatBlock.updateOne({ ident: who.c },
    { $set: Object.assign({ strikes, blocked_until: until, last_strike: now, last_reason: reason }, extra || {}) }, { upsert: true });
  // Shared IPs: only from strike 3, and never more than one hour.
  if (strikes >= 3) {
    await ChatBlock.updateOne({ ident: who.i },
      { $set: { strikes, blocked_until: now + Math.min(secs, 3600), last_strike: now, last_reason: reason } }, { upsert: true });
  }
  return [strikes, until];
}

async function hit(ident, bucket) {
  const doc = await ChatHit.findOneAndUpdate({ ident, bucket },
    { $inc: { hits: 1 }, $setOnInsert: { expires_at: new Date(Date.now() + 3600 * 1000) } }, { upsert: true, new: true });
  return (doc && doc.hits) || 1;
}
const sumHits = (rows) => rows.reduce((n, r) => n + (r.hits || 0), 0);

/** Loose per-IP backstop: 60 requests a minute / 600 an hour. Returns seconds to wait, or 0. Fails open. */
async function ipLimited(who) {
  try {
    const bucket = Math.floor(nowSec() / 60);
    const minute = await hit(who.i, bucket);
    const rows = await ChatHit.find({ ident: who.i, bucket: { $gt: bucket - 60 } }).lean();
    if (Math.random() < 0.01) {
      const t = nowSec() - 86400 * 30;
      ChatBlock.deleteMany({ blocked_until: { $lt: t }, last_strike: { $lt: t } }).catch(() => {});
    }
    if (minute > 60) return 60;
    if (sumHits(rows) > 600) return 600;
  } catch (e) { console.error('Avarik chat ip limit:', e.message); }
  return 0;
}

/** Flooding without sessions, using per-minute ChatHit buckets: >8 messages in a minute, >40 in 10 minutes,
 *  >200 a day, or the same message 3 times within ~2 minutes. */
async function flooding(who, text) {
  const now = nowSec();
  const bucket = Math.floor(now / 60);
  const th = crypto.createHash('md5').update(text.toLowerCase()).digest('hex');
  const [perMin, daily, same] = await Promise.all([
    hit('f:' + who.cookieHash, bucket),
    hit('d:' + who.cookieHash, Math.floor(now / 86400)),
    hit('r:' + who.cookieHash + ':' + th, bucket),
  ]);
  if (perMin > 8 || daily > 200) return true;
  const rows = await ChatHit.find({ ident: 'f:' + who.cookieHash, bucket: { $gt: bucket - 10 } }).lean();
  if (sumHits(rows) > 40) return true;
  const rep = await ChatHit.find({ ident: 'r:' + who.cookieHash + ':' + th, bucket: { $gt: bucket - 2 } }).lean();
  return same >= 1 && sumHits(rep) >= 3;
}

const reply = (res, code, body) => res.status(code).json(body);

async function moderate(req, res, who, input) {
  const st = await loadState(who);
  if (st.until) return reply(res, 200, C.pausePayload(st.until));
  const wait = await ipLimited(who);
  if (wait) return reply(res, 200, { ok: true, verdict: 'block', until: nowSec() + wait, message: 'Too many messages are coming from your connection right now. Please wait a moment.' });
  const text = typeof input.text === 'string' ? C.cut(input.text.trim(), 600) : '';
  let reason = C.classify(text);
  if (reason === '' && truthy(input.offtopic)) reason = 'offtopic';
  if (reason === '' && text !== '' && await flooding(who, text)) reason = 'flooding';
  if (reason === '') return reply(res, 200, { ok: true, verdict: 'ok' });

  // The browser may re-send a message whose reply was lost: the same text within 3 s is the same offence,
  // so it gets the same answer and no second strike.
  const h = crypto.createHash('md5').update(text.toLowerCase()).digest('hex');
  const now = nowSec();
  const cDoc = st.cDoc;
  if (cDoc && cDoc.last_text_hash === h && now - (cDoc.last_text_at || 0) <= 3 && cDoc.last_reason) {
    return reply(res, 200, cDoc.blocked_until > now ? C.pausePayload(cDoc.blocked_until)
      : { ok: true, verdict: 'warn', message: C.warnMessage(cDoc.last_reason) });
  }
  const [, until] = await addStrike(who, cDoc, reason, { last_text_hash: h, last_text_at: now });
  if (until) return reply(res, 200, C.pausePayload(until));
  return reply(res, 200, { ok: true, verdict: 'warn', message: C.warnMessage(reason) });
}

async function lead(req, res, who, input) {
  // Bots: filled honeypot or a form "completed" in under 3 seconds get a fake success.
  const elapsed = parseInt(input.elapsed, 10) || 0;
  if (truthy(input.website) || elapsed < 3) return reply(res, 200, { ok: true });

  try { await connectDB(); }
  catch (e) { console.error('Avarik chatbot db:', e.message); return reply(res, 503, { ok: false, error: 'We could not save your details right now.', ref: 'DB' }); }

  let st;
  try { st = await loadState(who); } catch (e) { st = { cDoc: null, iDoc: null, until: 0 }; }
  if (st.until) return reply(res, 429, { ok: false, error: 'The chat is paused right now. Please email or WhatsApp us instead.', until: st.until });
  if (await ipLimited(who)) return reply(res, 429, { ok: false, error: 'Too many requests. Please email us instead.' });

  const name = C.clean(input.name, 120);
  const email = C.clean(input.email, 190);
  const phone = C.clean(input.phone, 40);
  let service = C.clean(input.service, 80);
  let budget = C.clean(input.budget, 60);
  let timeline = C.clean(input.timeline, 60);
  const note = C.clean(input.note, 1500);

  if (Array.from(name).length < 2 || /https?:\/\/|www\.|[<>]/i.test(name)) return reply(res, 422, { ok: false, error: 'Please enter your name.' });
  if (!C.isEmail(email)) return reply(res, 422, { ok: false, error: 'Please enter a valid email address.' });
  if (C.isDisposable(email)) return reply(res, 422, { ok: false, error: 'Please use a permanent email address so we can reply to you.' });
  // Spam, probing or abuse inside the lead itself: pretend it worked, save nothing, count a strike.
  const leadReason = C.classify(name + ' ' + note);
  if (['spam', 'payload', 'abusive'].includes(leadReason)) {
    try { await addStrike(who, st.cDoc, leadReason); } catch (e) { console.error('Avarik chatbot strike:', e.message); }
    return reply(res, 200, { ok: true });
  }
  if (phone !== '' && !/^[0-9+()\-\s]{6,40}$/.test(phone)) return reply(res, 422, { ok: false, error: 'Please enter a valid phone number.' });
  service = C.sanitizeService(service);
  budget = C.sanitizeBudget(budget);
  timeline = C.sanitizeTimeline(timeline);

  // One lead per 30 s per visitor.
  const now = nowSec();
  const cDoc = st.cDoc;
  if (cDoc && cDoc.last_lead_at && now - cDoc.last_lead_at < 30) {
    if (String(cDoc.last_lead_email || '').toLowerCase() === email.toLowerCase()) return reply(res, 200, { ok: true });   // re-sent: already saved
    return reply(res, 429, { ok: false, error: 'Please wait a moment before sending again.' });
  }
  const remember = () => ChatBlock.updateOne({ ident: who.c }, { $set: { last_lead_email: email, last_lead_at: nowSec() } }, { upsert: true }).catch(() => {});

  try {
    // 5 leads per hour per IP
    let count = 0;
    try { count = await ContactMessage.countDocuments({ ip_address: who.ip, created_at: { $gt: new Date(Date.now() - 3600 * 1000) } }); }
    catch (e) { console.error('Avarik chatbot rate check:', e.message); }
    if (count >= 5) return reply(res, 429, { ok: false, error: 'Too many requests. Please email us instead.' });

    // Same email already sent a request in the last 24 hours: no duplicate lead.
    try {
      const dup = await ContactMessage.exists({ email: new RegExp('^' + escRe(email) + '$', 'i'), created_at: { $gt: new Date(Date.now() - 86400 * 1000) } });
      if (dup) { await remember(); return reply(res, 200, { ok: true }); }
    } catch (e) { console.error('Avarik chatbot dedupe:', e.message); }

    await ContactMessage.create({
      name, email, phone: phone || null, service: service || null, budget: budget || null,
      message: C.composeMessage(budget, timeline, note), ip_address: who.ip || null, source: 'chatbot',
    });
    await remember();
    return reply(res, 200, { ok: true });
  } catch (e) {
    console.error('Avarik chatbot save failed:', e.message);
    return reply(res, 503, { ok: false, error: 'We could not save your details right now.', ref: 'DB' });
  }
}

router.post('/', async (req, res) => {
  const input = req.body;
  try {
    if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.keys(input).length) return reply(res, 400, { ok: false, error: 'Invalid request.' });
    if (JSON.stringify(input).length > 8000) return reply(res, 413, { ok: false, error: 'Request too large.' });
    const action = typeof input.action === 'string' ? input.action : 'lead';
    const who = identify(req, res);
    if (action === 'status' || action === 'moderate') {
      // On a server problem (e.g. database unreachable) give NO verdict: the widget then falls back to its in-browser
      // rules, which still warn and pause abusive visitors. (Answering "ok" here would let abuse through.)
      try {
        await connectDB();
        if (action === 'status') {
          const st = await loadState(who);
          return reply(res, 200, st.until ? C.pausePayload(st.until) : { ok: true, verdict: 'ok' });
        }
        return await moderate(req, res, who, input);
      } catch (e) {
        console.error('Avarik chatbot moderation:', e && e.message);
        if (!res.headersSent) return reply(res, 503, { ok: false, error: 'Moderation is temporarily unavailable.' });
        return;
      }
    }
    return await lead(req, res, who, input);
  } catch (e) {
    console.error('Avarik chatbot error:', e && e.stack || e);
    if (!res.headersSent) reply(res, 500, { ok: false, error: 'Something went wrong. Please try again or contact us directly.' });
  }
});

router.all('/', (req, res) => reply(res, 405, { ok: false, error: 'Method not allowed.' }));
// Malformed JSON bodies etc. still answer JSON
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => reply(res, 400, { ok: false, error: 'Invalid request.' }));

module.exports = router;
