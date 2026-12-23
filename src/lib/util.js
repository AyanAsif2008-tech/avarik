import { SITE } from '../config';

export const whatsappUrl = (message) => 'https://wa.me/' + SITE.whatsappNumber + '?text=' + encodeURIComponent(message || SITE.whatsappMessage);

/** Safe image src for a project: "assets/.." (site file), "/api/files/<id>" (uploaded) or an http(s) URL; '' if none/invalid. */
export function projectImage(p) {
  const v = String((p && p.image) || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (/^\/api\/files\/[a-f0-9]{24}$/i.test(v)) return v;
  if (/^\/?assets\/[A-Za-z0-9_./-]+$/.test(v) && !v.includes('..')) return v.startsWith('/') ? v : '/' + v;
  return '';
}

/** Normalises a user-typed URL to a valid http(s) URL, or '' (same rule as the old normalize_url()). */
export function normalizeUrl(url) {
  let u = String(url || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; }
}
export const projectLink = (p) => normalizeUrl(p && p.link_url);

export function fmtDate(ts, time = false) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (isNaN(d)) return '—';
  const o = { month: 'short', day: 'numeric', year: 'numeric' };
  if (time) { o.hour = 'numeric'; o.minute = '2-digit'; }
  return d.toLocaleString('en-US', o).replace(',', time ? ' ·' : ',').replace(/ · (\d{4}),/, ', $1 ·');
}
export function ago(ts) {
  const t = ts ? new Date(ts).getTime() : 0;
  if (!t) return '—';
  const d = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (d < 60) return 'just now';
  if (d < 3600) return Math.floor(d / 60) + ' min ago';
  if (d < 86400) return Math.floor(d / 3600) + ' h ago';
  if (d < 604800) return Math.floor(d / 86400) + ' d ago';
  return fmtDate(ts);
}
export function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  let i = (parts[0] || '?').charAt(0).toUpperCase();
  if (parts.length > 1) i += parts[parts.length - 1].charAt(0).toUpperCase();
  return i;
}
