import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';

export const D = '/dashboard';
export const LEAD_STATUSES = { new: 'New', contacted: 'Contacted', in_progress: 'In progress', won: 'Won', lost: 'Lost' };
export const CLIENT_STATUSES = { active: 'Active', prospect: 'Prospect', inactive: 'Inactive' };
const BADGE_LABELS = { ...LEAD_STATUSES, ...CLIENT_STATUSES, disabled: 'Disabled', admin: 'Admin', client: 'Client' };

/* ---------------------------------------------------------------- icons (same names as icon() in functions.php) */
const ICONS = {
  search: 'ri-search-line', users: 'ri-team-line', eye: 'ri-eye-line', 'eye-off': 'ri-eye-off-line', mail: 'ri-mail-line', phone: 'ri-phone-line',
  clock: 'ri-time-line', check: 'ri-check-line', arrow: 'ri-arrow-right-line', 'arrow-ur': 'ri-arrow-right-up-line', 'arrow-left': 'ri-arrow-left-line',
  menu: 'ri-menu-line', close: 'ri-close-line', sun: 'ri-sun-line', moon: 'ri-moon-line', logout: 'ri-logout-box-r-line', home: 'ri-home-4-line',
  inbox: 'ri-inbox-line', briefcase: 'ri-briefcase-line', folder: 'ri-folder-line', user: 'ri-user-line', settings: 'ri-settings-3-line',
  plus: 'ri-add-line', trash: 'ri-delete-bin-line', edit: 'ri-edit-box-line', download: 'ri-download-2-line', lock: 'ri-lock-line',
  chart: 'ri-bar-chart-line', link: 'ri-link', bell: 'ri-notification-3-line',
};
export function Icon({ name, size = 20 }) {
  return <i className={'icon ' + (ICONS[name] || 'ri-question-line')} style={{ fontSize: size + 'px' }} aria-hidden="true" />;
}
export function WhatsAppIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" /></svg>
  );
}

/* ---------------------------------------------------------------- theme (shared key with the public site) */
export function applyTheme(t) {
  const root = document.documentElement;
  if (t === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
  try { localStorage.setItem('avarik_theme', t); localStorage.setItem('avarik_dash_theme', t); } catch (e) { /* storage blocked */ }
}
export function initTheme() {
  let t = null;
  try { t = localStorage.getItem('avarik_theme') || localStorage.getItem('avarik_dash_theme'); } catch (e) { /* storage blocked */ }
  const root = document.documentElement;
  if (t === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
}
export function ThemeToggle() {
  const toggle = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label="Switch light / dark mode" title="Light / dark mode">
      <span className="t-moon"><Icon name="moon" size={19} /></span><span className="t-sun"><Icon name="sun" size={19} /></span>
    </button>
  );
}

/* ---------------------------------------------------------------- flash messages (shown once, like the PHP session flash) */
const FlashCtx = createContext(null);
export function FlashProvider({ children }) {
  const [flash, setFlash] = useState(null);
  const loc = useLocation();
  const prevKey = useRef(loc.key);
  useEffect(() => {
    if (prevKey.current === loc.key) return;
    prevKey.current = loc.key;
    setFlash((f) => (f ? (f.left <= 1 ? null : { ...f, left: f.left - 1 }) : f));
  }, [loc.key]);
  // show(): message for the current page. next(): call right before navigating, the message appears on the next page.
  const show = useCallback((type, message) => setFlash({ type, message, left: 1, id: Date.now() + Math.random() }), []);
  const next = useCallback((type, message) => setFlash({ type, message, left: 2, id: Date.now() + Math.random() }), []);
  const clear = useCallback(() => setFlash(null), []);
  return <FlashCtx.Provider value={{ flash, show, next, clear }}>{children}</FlashCtx.Provider>;
}
export const useFlash = () => useContext(FlashCtx);

export function FlashAlert({ icon = true }) {
  const { flash } = useFlash();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    setGone(false);
    if (!flash) return undefined;
    const t = setTimeout(() => setGone(true), 6500);
    return () => clearTimeout(t);
  }, [flash && flash.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!flash) return null;
  return (
    <div className={'alert alert-' + flash.type + (gone ? ' gone' : '')} role="status">
      {icon && <Icon name={flash.type === 'success' ? 'check' : 'bell'} size={18} />} <span>{flash.message}</span>
    </div>
  );
}

/* ---------------------------------------------------------------- auth state */
const AuthCtx = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);       // undefined = still checking, null = signed out
  const [newLeads, setNewLeads] = useState(0);
  const refresh = useCallback(async () => {
    try {
      const r = await api('/dash/auth/me');
      setUser(r.user); setNewLeads(r.new_leads || 0);
    } catch (e) { setUser(null); setNewLeads(0); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const expire = useCallback(() => { setUser(null); setNewLeads(0); }, []);
  return <AuthCtx.Provider value={{ user, newLeads, setUser, refresh, expire }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);

/** Loads GET `path` (null = skip). Signed-out replies send the visitor back to the login page. */
export function useApi(path) {
  const { expire } = useAuth();
  const [state, setState] = useState({ data: null, error: null, loading: !!path });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    const ctl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: ctl.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        if (error.status === 401) expire();
        setState({ data: null, error, loading: false });
      });
    return () => ctl.abort();
  }, [path, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}

/* ---------------------------------------------------------------- small UI pieces */
export function Badge({ status }) {
  const key = status === 'in_progress' ? 'progress' : status;
  return <span className={'badge b-' + key}>{BADGE_LABELS[status] || (status ? status.charAt(0).toUpperCase() + status.slice(1) : '')}</span>;
}

export function Empty({ icon, title, children }) {
  return <div className="empty"><div className="chip-ico"><Icon name={icon} size={22} /></div><h3>{title}</h3>{children}</div>;
}

export const ErrMsg = ({ errors, name }) => (errors && errors[name] ? <span className="err-msg">{errors[name]}</span> : null);

/** Wrapper for a form field with PHP-style error markup. */
export function Field({ name, errors, full, label, children, className = '' }) {
  return (
    <div className={'field ' + (full ? 'full ' : '') + (errors && errors[name] ? 'err ' : '') + className}>
      {label}{children}<ErrMsg errors={errors} name={name} />
    </div>
  );
}

export function PwInput({ id, value, onChange, autoComplete, required = true, minLength }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="pw">
      <input type={shown ? 'text' : 'password'} id={id} name={id} value={value} onChange={onChange} autoComplete={autoComplete} required={required} minLength={minLength} />
      <button type="button" className={shown ? 'on' : ''} onClick={() => setShown((s) => !s)} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} title="Show / hide password">
        <span className="pw-on"><Icon name="eye" size={18} /></span><span className="pw-off"><Icon name="eye-off" size={18} /></span>
      </button>
    </div>
  );
}

export const qs = (params) => {
  const u = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined && v !== false) u.set(k, v); });
  const s = u.toString();
  return s ? '?' + s : '';
};

export function Pager({ path, page, pages, params = {} }) {
  if (pages <= 1) return null;
  const link = (p, label, on = true, cur = false) => (on
    ? <Link key={label + p} className={'pg' + (cur ? ' cur' : '')} to={path + qs({ ...params, page: p })}>{label}</Link>
    : <span key={label + p} className="pg off">{label}</span>);
  const nums = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) nums.push(link(p, String(p), true, p === page));
  return <nav className="pager" aria-label="Pages">{link(page - 1, '‹', page > 1)}{nums}{link(page + 1, '›', page < pages)}</nav>;
}

export const trunc = (s, n) => { const a = Array.from(String(s || '')); return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); };

/** Error box for a failed page load. */
export function LoadError({ error }) {
  return error ? <div className="alert alert-error" role="alert"><span>{error.message}</span></div> : null;
}
