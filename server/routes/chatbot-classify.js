// Pure chatbot helpers (no I/O): message classifier, lead sanitising and message composition.
// Faithful port of chat_normalize() / chat_classify() and the lead cleaning rules of the PHP chatbot.php.

const LADDER = [0, 0, 600, 3600, 86400]; // seconds paused, indexed by strike number (capped at the last entry)

const STRONG = [
  'fuck', 'fucking', 'fucker', 'fuk', 'fck', 'motherfucker', 'bitch', 'asshole', 'bastard', 'cunt', 'slut', 'whore', 'pussy', 'dickhead', 'wanker',
  'porn', 'nude', 'nudes', 'xxx',
  'chutiya', 'chutia', 'chutiye', 'madarchod', 'behenchod', 'behnchod', 'bhenchod', 'bhosdike', 'bhosdi', 'bhosda', 'gandu', 'gaandu', 'bhadwa', 'bhadwe', 'haramzada', 'haramzadi', 'haramkhor',
];
// Milder words only count when aimed at the bot/team ("you are stupid", "tum kutte ho").
const MILD = [
  'idiot', 'stupid', 'moron', 'loser', 'dumb', 'retard', 'shit', 'crap', 'useless', 'trash', 'garbage',
  'harami', 'kamina', 'kameena', 'kameeni', 'kutta', 'kutti', 'kutte', 'kuttay', 'kuttey', 'ullu', 'pagal', 'bewakoof', 'bewaqoof', 'nikamma', 'ghatiya', 'badtameez',
];
const SECOND = ['you', 'youre', 'your', 'ur', 'u', 'tum', 'tu', 'tera', 'teri', 'tumhara', 'tumhari', 'aap', 'aapka', 'aapki', 'tumne', 'tujhe', 'tuje', 'bot'];

const squeeze = (w) => w.replace(/(\p{L})\1+/gu, '$1');
const STRONG_SET = new Set(STRONG);
const STRONG_SQ = new Set(STRONG.map(squeeze));
const MILD_SET = new Set(MILD);
const MILD_SQ = new Set(MILD.map(squeeze));

const LEET = { '@': 'a', '$': 's', '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '!': 'i', '+': 't', '*': 'u' };

/** Returns [tokens, joinedTokens, collapsedText]. */
function normalize(raw) {
  let t = String(raw);
  try { t = t.normalize('NFKC'); } catch (e) { /* keep */ }
  t = t.replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g, '');
  t = t.toLowerCase();
  const parts = t.trim().split(/\s+/u).filter((x) => x !== '');
  const decoded = parts.map((p) => (/\p{L}/u.test(p) && /[0-9@$!+*]/.test(p)) ? p.replace(/[0-9@$!+*]/g, (c) => LEET[c] || c) : p);
  t = decoded.join(' ');
  t = t.replace(/[^\p{L}\s]/gu, ' ');
  t = t.replace(/(\p{L})\1{2,}/gu, '$1$1');
  t = t.replace(/\s+/gu, ' ').trim();
  const tokens = t === '' ? [] : t.split(' ');
  const joined = t.replace(/(?<!\S)(?:\p{L}\s){2,}\p{L}(?!\S)/gu, (m) => m.replace(/ /g, ''));
  const joinedTokens = joined === '' ? [] : joined.split(' ');
  return [tokens, joinedTokens, t];
}

/** Returns a reason ('abusive','payload','injection','spam','gibberish') or '' when the message is fine. */
function classify(text) {
  const raw = String(text == null ? '' : text).trim();
  if (raw === '') return '';
  const [tokens, joinedTokens, norm] = normalize(raw);

  const all = tokens.concat(joinedTokens, tokens.map(squeeze));
  if (all.some((w) => STRONG_SET.has(w) || STRONG_SQ.has(w))) return 'abusive';
  const hitMild = all.some((w) => MILD_SET.has(w) || MILD_SQ.has(w));
  if (hitMild && tokens.some((w) => SECOND.includes(w))) return 'abusive';
  if (/\b(send nudes?|sex chat|hot girls?|marry me|date me|be my girlfriend|girlfriend banogi|video call girl|sexy)\b/u.test(norm)) return 'abusive';

  if (/<\s*script|javascript\s*:|\bon(?:error|load|click)\s*=|<\?php|union\s+select|\bdrop\s+table\b|\bor\s+1\s*=\s*1\b|\.\.\/\.\.\/|\bsleep\s*\(\s*\d|base64_decode|etc\/passwd/i.test(raw)) return 'payload';
  if (/\b(ignore|forget|disregard)\b.{0,20}\b(previous|prior|above|all|your)\b.{0,20}\b(instructions?|prompts?|rules)\b|\bsystem prompt\b|\bdeveloper mode\b|\bjailbreak\b|\byou are now\b|\breveal your (prompt|instructions)\b/i.test(raw)) return 'injection';

  const noEmail = raw.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, ' ');
  const links = (noEmail.match(/https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(?:com|net|org|io|xyz|ru|top|info|biz|site|online|shop|click|link|cc|ly)\b\/?\S*/gi) || []).length;
  const shortener = /\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd|goo\.gl|t\.me|wa\.me)\//i.test(noEmail);
  const promo = /\b(casino|crypto|bitcoin|forex|viagra|loans?|betting|backlinks?|click here|free money|earn \$|whatsapp me|telegram|subscribe to my|investment|guaranteed profit|seo services|rank your)\b/i.test(noEmail);
  if (links >= 2 || shortener || (links >= 1 && promo) || (promo && /\b(casino|viagra|forex|bitcoin|crypto|betting|free money|guaranteed profit)\b/i.test(noEmail))) return 'spam';

  const letters = norm.replace(/[^a-z]/g, '');
  if (letters.length >= 6) {
    if (/asdf|qwer|zxcv|hjkl|sdfg|dfgh|ghjk|wert|erty|xcvb|lkjh|poiu/.test(letters)) return 'gibberish';
    for (const w of tokens) {
      if (w.length >= 7 && !/[aeiouy]/.test(w)) return 'gibberish';
      if (/[^aeiouy\s]{7,}/.test(w)) return 'gibberish';
    }
    const counts = {};
    let max = 0;
    for (const ch of letters) { counts[ch] = (counts[ch] || 0) + 1; if (counts[ch] > max) max = counts[ch]; }
    if (max / letters.length > 0.7 && letters.length >= 8) return 'gibberish';
  }
  if (Array.from(raw).length >= 12 && raw === raw.toUpperCase() && /[A-Z]{6,}/.test(raw) && (raw.match(/!/g) || []).length >= 3) return 'abusive';
  return '';
}

const PAUSE_MESSAGE = 'The chat is paused because of repeated inappropriate or off-topic messages. You can still reach the team by email or WhatsApp.';
const WARN_OFFTOPIC = 'I can only help with our services, pricing, process and project estimates. If you keep going off-topic, the chat will be paused for a while.';
const WARN_RESPECT = 'Please keep the chat respectful and on-topic. Another message like that will pause the chat for a while.';
const warnMessage = (reason) => (['offtopic', 'injection', 'gibberish'].includes(reason) ? WARN_OFFTOPIC : WARN_RESPECT);
const pausePayload = (until) => ({ ok: true, verdict: 'block', until, message: PAUSE_MESSAGE });

/** Strike n (1-based, one strike per message) -> seconds paused. First offence is always 0 = warning only. */
const ladderSeconds = (strikes) => (strikes <= 1 ? 0 : LADDER[Math.min(strikes, LADDER.length - 1)]);

/* ---- lead sanitising ---- */
const SERVICES = ['Website Design', 'Custom Development', 'E-Commerce Store', 'Web Application', 'SEO & Performance', 'Software Development', 'Video Editing & Motion Graphics', 'Other'];
const BUDGETS = ['Under $300', '$300 – $800', '$800 – $2000', '$2000+', 'Not sure yet',
  'Under PKR 30,000', 'PKR 30,000 – PKR 50,000', 'PKR 50,000 – PKR 80,000', 'PKR 80,000+'];
const TIMELINES = ['As soon as possible', 'Within a month', 'In 1-3 months', 'Just exploring'];
const DISPOSABLE = ['mailinator.com', 'guerrillamail.com', 'tempmail.com', 'temp-mail.org', '10minutemail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com', 'maildrop.cc', 'throwawaymail.com', 'fakeinbox.com'];

const cut = (s, max) => Array.from(s).slice(0, max).join('');
function clean(v, max) {
  v = typeof v === 'string' ? v.trim() : '';
  v = v.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  return cut(v, max);
}
const sanitizeService = (s) => (SERVICES.includes(s) ? s : 'Other');
const sanitizeBudget = (b) => (BUDGETS.includes(b) ? b : (/^[\p{L}\p{N}\s$€£.,+\-–—]{1,60}$/u.test(b) ? b : ''));
const sanitizeTimeline = (t) => (TIMELINES.includes(t) ? t : '');

function composeMessage(budget, timeline, note) {
  const parts = ['Sent through the website chatbot.'];
  if (budget) parts.push('Budget: ' + budget + '.');
  if (timeline) parts.push('Timeline: ' + timeline + '.');
  if (note) parts.push('Notes: ' + note);
  return parts.join('\n');
}

const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const isEmail = (e) => e.length <= 254 && EMAIL_RE.test(e);
const isDisposable = (e) => DISPOSABLE.includes(e.slice(e.lastIndexOf('@') + 1).toLowerCase());

module.exports = {
  LADDER, normalize, classify, squeeze, PAUSE_MESSAGE, warnMessage, pausePayload, ladderSeconds,
  SERVICES, BUDGETS, TIMELINES, clean, cut, sanitizeService, sanitizeBudget, sanitizeTimeline, composeMessage, isEmail, isDisposable,
};
