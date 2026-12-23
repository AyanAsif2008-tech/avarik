// Pure helpers for the dashboard API (validation, pagination, CSV, image sniffing). No database access here.

const LEAD_STATUSES = { new: 'New', contacted: 'Contacted', in_progress: 'In progress', won: 'Won', lost: 'Lost' };
const CLIENT_STATUSES = { active: 'Active', prospect: 'Prospect', inactive: 'Inactive' };
const PER_PAGE = 12;
const SUBSCRIBERS_PER_PAGE = 20;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const REQUEST_SERVICES = ['Website Design', 'Web Development', 'E-commerce', 'Web App', 'Maintenance & Support', 'Other'];
const DEFAULT_ADMIN_PASSWORD = 'ChangeMe-Avarik-2026';

/** Character length (code points), like PHP mb_strlen. */
const len = (s) => Array.from(String(s == null ? '' : s)).length;
/** Trimmed string from any request value. */
const str = (v) => (typeof v === 'string' ? v.trim() : (v == null || typeof v === 'object' ? '' : String(v).trim()));

const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const isEmail = (s) => typeof s === 'string' && s.length <= 190 && EMAIL_RE.test(s);
const isPhone = (s) => /^[0-9+()\-\s]{6,40}$/.test(s);
const isObjectId = (s) => typeof s === 'string' && /^[a-f0-9]{24}$/i.test(s);

/** Returns { offset, page, pages } (page clamped), like the PHP paginate(). */
function paginate(total, per, page) {
  const pages = Math.max(1, Math.ceil(total / per));
  const p = Math.min(Math.max(1, parseInt(page, 10) || 1), pages);
  return { offset: (p - 1) * per, page: p, pages };
}

/** Escapes text for use inside a RegExp (search boxes). */
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Normalises a user-typed URL to a valid http(s) URL, or '' (same rule as PHP normalize_url()). */
function normalizeUrl(url) {
  let u = str(url);
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; }
}

/** Accepts a full http(s) URL, a site path "assets/..." or an uploaded "/api/files/<id>"; returns it or ''. */
function cleanImageRef(v) {
  v = str(v);
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) { try { new URL(v); return /\s/.test(v) ? '' : v; } catch (e) { return ''; } }
  if (/^\/api\/files\/[a-f0-9]{24}$/i.test(v)) return v;
  if (/^\/?assets\/[A-Za-z0-9_./-]+$/.test(v) && !v.includes('..')) return v.replace(/^\//, '');
  return '';
}
/** The File id of an uploaded picture reference ("/api/files/<id>"), or null. */
function uploadedFileId(ref) {
  const m = /^\/api\/files\/([a-f0-9]{24})$/i.exec(String(ref || ''));
  return m ? m[1] : null;
}

/** Detects a real image from its first bytes. Returns { type, ext } or null (SVG and anything else is refused). */
function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return { type: 'image/png', ext: 'png' };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  const head = buf.toString('latin1', 0, 12);
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) return { type: 'image/gif', ext: 'gif' };
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  return null;
}

/** One CSV field, like PHP fputcsv; values starting with = + - @ are neutralised against spreadsheet formulas. */
function csvField(v, neutralise = false) {
  let s = v == null ? '' : String(v);
  if (neutralise && /^[=+\-@]/.test(s)) s = "'" + s;
  return /[",\n\r\t ]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const csvRow = (fields) => fields.join(',') + '\n';
const pad = (n) => String(n).padStart(2, '0');
const fmtSqlDate = (d) => { d = new Date(d); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()); };
function subscribersCsv(rows) {
  let out = csvRow([csvField('Email'), csvField('Subscribed on')]);
  for (const r of rows) out += csvRow([csvField(r.email, true), csvField(fmtSqlDate(r.created_at))]);
  return out;
}

/** The last `n` calendar months (UTC) ending with the month of `now`: [{ key:'2026-07', label:'July 2026', short:'Jul' }]. */
function lastMonths(n, now = new Date()) {
  const L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    out.push({ key: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1), label: L[d.getUTCMonth()] + ' ' + d.getUTCFullYear(), short: L[d.getUTCMonth()].slice(0, 3), start: d });
  }
  return out;
}

/** Validates the project form. Returns { errors, values }. `imageUrl` is validated separately by the route. */
function parseProject(body) {
  const b = body || {};
  const errors = {};
  const title = str(b.title), category = str(b.category), description = str(b.description), tags = str(b.tags);
  const accent = /^#[0-9a-fA-F]{6}$/.test(String(b.accent || '')) ? String(b.accent) : '#C6F432';
  const sort = parseInt(b.sort_order, 10);
  const featured = ['1', 'true', 'on', true, 1].includes(b.is_featured);
  const rawLink = str(b.link_url);
  const link = normalizeUrl(rawLink);
  if (title === '' || len(title) > 150) errors.title = 'Title is required (max 150 characters).';
  if (category === '' || len(category) > 60) errors.category = 'Category is required (max 60 characters).';
  if (description === '') errors.description = 'Please add a short description.';
  else if (len(description) > 20000) errors.description = 'The description is too long.';
  if (len(tags) > 255) errors.tags = 'Tags are too long.';
  if (rawLink !== '' && (link === '' || len(link) > 255)) errors.link_url = 'Please enter a valid website address, e.g. https://example.com';
  return {
    errors,
    values: { title, category, description, tags: tags || null, accent, link_url: link || null, is_featured: featured, sort_order: Number.isFinite(sort) ? Math.max(-1000000, Math.min(1000000, sort)) : 0 },
  };
}

/** Validates the sign-up form (same rules as signup.php). */
function validateSignup(b) {
  const errors = {};
  const v = { name: str(b.name), email: str(b.email).toLowerCase(), phone: str(b.phone), company: str(b.company) };
  const pass = typeof b.password === 'string' ? b.password : '';
  const pass2 = typeof b.password2 === 'string' ? b.password2 : '';
  if (len(v.name) < 2 || len(v.name) > 120) errors.name = 'Please enter your full name.';
  if (!isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (v.phone !== '' && !isPhone(v.phone)) errors.phone = 'Please enter a valid phone number.';
  if (len(v.company) > 120) errors.company = 'Company name is too long.';
  if (Buffer.byteLength(pass) < 8) errors.password = 'Use at least 8 characters.';
  else if (Buffer.byteLength(pass) > 200) errors.password = 'Password is too long.';
  else if (pass !== pass2) errors.password2 = 'The passwords do not match.';
  return { errors, values: v, password: pass };
}

/** Validates the profile form. */
function validateProfile(b) {
  const errors = {};
  const v = { name: str(b.name), email: str(b.email).toLowerCase(), phone: str(b.phone), company: str(b.company) };
  if (len(v.name) < 2 || len(v.name) > 120) errors.name = 'Please enter your name.';
  if (!isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (v.phone !== '' && !isPhone(v.phone)) errors.phone = 'Please enter a valid phone number.';
  if (len(v.company) > 120) errors.company = 'Company name is too long.';
  return { errors, values: v };
}

/** Validates the admin client form. */
function validateClient(b) {
  const errors = {};
  const v = { name: str(b.name), company: str(b.company), email: str(b.email).toLowerCase(), phone: str(b.phone), status: str(b.status), notes: str(b.notes) };
  if (len(v.name) < 2 || len(v.name) > 120) errors.name = 'Please enter the client’s name.';
  if (v.email !== '' && !isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (v.phone !== '' && !isPhone(v.phone)) errors.phone = 'Please enter a valid phone number.';
  if (len(v.company) > 120) errors.company = 'Company name is too long.';
  if (!CLIENT_STATUSES[v.status]) v.status = 'active';
  if (len(v.notes) > 5000) errors.notes = 'Notes are too long.';
  return { errors, values: v };
}

/** Validates a client-area request. */
function validateRequest(b) {
  const errors = {};
  const v = { service: str(b.service), budget: str(b.budget), message: str(b.message) };
  if (!REQUEST_SERVICES.includes(v.service)) errors.service = 'Please choose a service.';
  if (len(v.budget) > 60) errors.budget = 'Budget is too long.';
  if (len(v.message) < 10 || len(v.message) > 4000) errors.message = 'Please describe your request (10 to 4000 characters).';
  return { errors, values: v };
}

module.exports = {
  LEAD_STATUSES, CLIENT_STATUSES, PER_PAGE, SUBSCRIBERS_PER_PAGE, MAX_IMAGE_BYTES, REQUEST_SERVICES, DEFAULT_ADMIN_PASSWORD,
  len, str, isEmail, isPhone, isObjectId, paginate, escapeRegex, normalizeUrl, cleanImageRef, uploadedFileId, sniffImage,
  csvField, subscribersCsv, fmtSqlDate, lastMonths, parseProject, validateSignup, validateProfile, validateClient, validateRequest,
};
