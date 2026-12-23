// Public site API: projects, contact form, newsletter (port of get_projects(), contact.php and subscribe.php).
const router = require('express').Router();
const { connectDB } = require('../db');
const { Project, ContactMessage, Subscriber } = require('../models');

const SERVICES = ['Website Design', 'Custom Development', 'E-Commerce Store', 'Web Application', 'SEO & Performance', 'Software Development', 'Video Editing', 'Other'];
const BUDGETS = ['Under $300', '$300 – $800', '$800 – $2000', '$2000+', 'Not sure yet'];
const RATE_LIMIT_MS = 20 * 1000;

const FALLBACK_PROJECTS = [
  { title: 'Lumen Commerce', category: 'E-Commerce', description: 'A fast, conversion-focused online store with custom checkout, inventory sync and an admin dashboard.', tags: 'PHP,MySQL,Payments', accent: '#C6F432', is_featured: true },
  { title: 'Atlas Logistics', category: 'Web App', description: 'Fleet and shipment tracking platform with live status boards, role-based access and PDF reporting.', tags: 'PHP,MySQL,Dashboards', accent: '#3DA9FF', is_featured: true },
  { title: 'Verde Studio', category: 'Business Site', description: 'A refined brand website for an interior design studio, with a gallery CMS and enquiry pipeline.', tags: 'Design,CMS,SEO', accent: '#C6F432', is_featured: true },
  { title: 'Pulse Fitness', category: 'Landing Page', description: 'High-impact campaign landing page with class booking, memberships and WhatsApp lead capture.', tags: 'Landing,Booking,Leads', accent: '#FF7A59', is_featured: false },
  { title: 'Kite Academy', category: 'Web App', description: 'Online learning portal with courses, student accounts, quizzes and progress analytics.', tags: 'PHP,MySQL,LMS', accent: '#3DA9FF', is_featured: false },
  { title: 'Saffron Table', category: 'Business Site', description: 'Restaurant website with live menu management, table reservations and gift cards.', tags: 'Menu,Reservations,SEO', accent: '#C6F432', is_featured: false },
].map((p, i) => ({ id: 'sample-' + (i + 1), link_url: null, image: null, sort_order: i, ...p }));

function fallbackProjects(featuredOnly, limit) {
  let list = FALLBACK_PROJECTS;
  if (featuredOnly) list = list.filter((p) => p.is_featured);
  return limit ? list.slice(0, limit) : list;
}

const len = (s) => Array.from(String(s)).length;
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const isEmail = (e) => EMAIL_RE.test(e) && e.length <= 190 && !e.includes('..');

/** Validates the contact form exactly like contact.php. Returns { values, errors }. */
function validateContact(body) {
  const b = body || {};
  const v = {};
  for (const k of ['name', 'email', 'phone', 'service', 'budget', 'message']) v[k] = String(b[k] == null ? '' : b[k]).trim();
  const errors = {};
  if (len(v.name) < 2 || len(v.name) > 120) errors.name = 'Please enter your name.';
  if (!isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (v.phone !== '' && !/^[0-9+()\-\s]{6,40}$/.test(v.phone)) errors.phone = 'Please enter a valid phone number.';
  if (!SERVICES.includes(v.service)) v.service = '';
  if (!BUDGETS.includes(v.budget)) v.budget = '';
  if (len(v.message) < 10) errors.message = 'Please tell us a little more (at least 10 characters).';
  else if (len(v.message) > 4000) errors.message = 'Your message is too long (max 4000 characters).';
  return { values: v, errors };
}

/** Same rule as subscribe.php. Returns the cleaned e-mail or '' if invalid. */
function validateEmail(email) {
  const e = String(email == null ? '' : email).trim();
  return isEmail(e) ? e : '';
}

const lastSubmit = new Map(); // ip -> timestamp (fast path; the DB check below also covers other serverless instances)
function recentlySubmittedInMemory(ip, now = Date.now()) {
  for (const [k, t] of lastSubmit) if (now - t > RATE_LIMIT_MS) lastSubmit.delete(k);
  const t = lastSubmit.get(ip);
  return !!t && now - t < RATE_LIMIT_MS;
}

router.get('/projects', async (req, res) => {
  const featured = ['1', 'true'].includes(String(req.query.featured || ''));
  const n = parseInt(req.query.limit, 10);
  const limit = Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 0;
  try {
    await connectDB();
    let q = Project.find(featured ? { is_featured: true } : {}).sort({ sort_order: 1, _id: 1 });
    if (limit) q = q.limit(limit);
    const rows = await q;
    if (rows.length) return res.json({ ok: true, projects: rows.map((d) => d.toJSON()) });
  } catch (e) {
    console.error('projects:', e.message);
  }
  res.json({ ok: true, projects: fallbackProjects(featured, limit) });
});

router.post('/contact', async (req, res) => {
  const body = req.body || {};
  if (body.website) return res.json({ ok: true, message: 'Thank you! Your message has been sent.' }); // honeypot
  const { values, errors } = validateContact(body);
  if (Object.keys(errors).length) {
    return res.status(422).json({ ok: false, error: 'Please correct the highlighted fields.', errors });
  }
  const ip = String(req.ip || '').slice(0, 45) || null;
  const wait = { ok: false, error: 'Please wait a few seconds before sending another message.' };
  if (ip && recentlySubmittedInMemory(ip)) return res.status(429).json(wait);
  try {
    await connectDB();
  } catch (e) {
    console.error('contact db:', e.message);
    return res.status(503).json({ ok: false, error: 'We could not save your message right now. Please reach us on WhatsApp or by email instead.' });
  }
  try {
    if (ip) {
      const recent = await ContactMessage.findOne({ ip_address: ip, source: 'website', created_at: { $gt: new Date(Date.now() - RATE_LIMIT_MS) } }).select('_id');
      if (recent) return res.status(429).json(wait);
    }
    await ContactMessage.create({
      name: values.name, email: values.email, phone: values.phone || null, service: values.service || null,
      budget: values.budget || null, message: values.message, ip_address: ip, source: 'website',
    });
    if (ip) lastSubmit.set(ip, Date.now());
    res.json({ ok: true, message: `Thank you, ${values.name}! Your message has been received and we'll get back to you within 24 hours.` });
  } catch (e) {
    console.error('contact save:', e.message);
    res.status(500).json({ ok: false, error: 'Something went wrong while saving your message. Please try again or contact us on WhatsApp.' });
  }
});

router.post('/subscribe', async (req, res) => {
  const email = validateEmail(req.body && req.body.email);
  if (!email) return res.status(422).json({ ok: false, error: 'Please enter a valid email address.' });
  const okMsg = "Thanks for subscribing — you're on the list!";
  try {
    await connectDB();
    await Subscriber.create({ email });
  } catch (e) {
    if (e && e.code === 11000) return res.json({ ok: true, message: okMsg }); // already subscribed
    console.error('subscribe:', e.message);
    return res.status(500).json({ ok: false, error: 'We could not save your email right now. Please try again later.' });
  }
  res.json({ ok: true, message: okMsg });
});

module.exports = router;
router._test = { validateContact, validateEmail, fallbackProjects, SERVICES, BUDGETS };
