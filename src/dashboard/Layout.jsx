import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { initials } from '../lib/util.js';
import { D, Icon, ThemeToggle, FlashAlert, useAuth, useFlash } from './core.jsx';

const ADMIN_NAV = [
  ['index', 'Overview', 'home', '', 0], ['leads', 'Leads', 'inbox', '/leads', 1], ['clients', 'Clients', 'users', '/clients', 0],
  ['projects', 'Projects', 'briefcase', '/projects', 0], ['subscribers', 'Subscribers', 'mail', '/subscribers', 0],
];
const CLIENT_NAV = [['index', 'Overview', 'home', '', 0], ['requests', 'My Requests', 'inbox', '/requests', 0], ['my-projects', 'My Projects', 'briefcase', '/my-projects', 0]];

function useBodyClass(cls) {
  useEffect(() => { document.body.classList.add(cls); return () => document.body.classList.remove(cls); }, [cls]);
}

/** Dashboard shell: sidebar, top bar, flash message, then the page. */
export default function Layout({ title, sub = '', active, children }) {
  const { user, newLeads, expire } = useAuth();
  const { next } = useFlash();
  const nav = useNavigate();
  const loc = useLocation();
  const [busy, setBusy] = useState(false);
  useBodyClass('app');
  useEffect(() => { document.title = title + ' · Avarik Dashboard'; }, [title]);
  useEffect(() => { document.body.classList.remove('side-open'); }, [loc.pathname]);
  useEffect(() => {
    try { if (localStorage.getItem('avarik_dash_side') === '1' && window.innerWidth > 960) document.body.classList.add('side-collapsed'); } catch (e) { /* ignore */ }
    const esc = (e) => { if (e.key === 'Escape') document.body.classList.remove('side-open'); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); document.body.classList.remove('side-open', 'side-collapsed'); };
  }, []);

  const toggleSide = () => {
    if (window.innerWidth > 960) {
      const c = document.body.classList.toggle('side-collapsed');
      try { localStorage.setItem('avarik_dash_side', c ? '1' : '0'); } catch (e) { /* ignore */ }
    } else document.body.classList.toggle('side-open');
  };
  const logout = async () => {
    if (busy) return;
    setBusy(true);
    try { await api('/dash/auth/logout', { method: 'POST', body: {} }); } catch (e) { /* cookie may already be gone */ }
    next('success', 'You have been logged out.');
    nav(D + '/login', { replace: true });
    expire();
  };

  const isAdmin = user.role === 'admin';
  const items = [...(isAdmin ? ADMIN_NAV : CLIENT_NAV), ['profile', 'Profile', 'settings', '/profile', 0]];
  return (
    <div className="shell">
      <aside className="side" id="side">
        <Link to={D} className="brand" aria-label="Avarik dashboard"><img src="/assets/img/logo.png" alt="Avarik" /></Link>
        <div className="side-label">{isAdmin ? 'Admin' : 'Client area'}</div>
        <nav className="nav" aria-label="Dashboard">
          {items.map(([key, label, ico, href, badge]) => (
            <Link key={key} to={D + href} className={active === key ? 'active' : ''}>
              <Icon name={ico} size={19} /><span>{label}</span>
              {badge && newLeads ? <span className="count">{newLeads}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <a className="nav-link" href="/" target="_blank" rel="noopener"><Icon name="arrow-ur" size={18} /> View website</a>
          <div className="user-chip">
            <span className="avatar">{initials(user.name)}</span>
            <span className="who"><strong>{user.name}</strong><small>{user.email}</small></span>
          </div>
          <button className="nav-link logout" type="button" onClick={logout} disabled={busy}><Icon name="logout" size={18} /> Log out</button>
        </div>
      </aside>
      <div className="side-backdrop" onClick={toggleSide} />
      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={toggleSide} aria-label="Open menu"><Icon name="menu" size={21} /></button>
          <div className="top-title"><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div>
          <div className="top-actions"><ThemeToggle /></div>
        </header>
        <main className="content"><FlashAlert />{children}</main>
      </div>
    </div>
  );
}

/** Stand-alone card used by login / sign up. */
export function AuthShell({ title, children }) {
  useBodyClass('auth-page');
  useEffect(() => { document.title = title + ' · Avarik Dashboard'; }, [title]);
  return (
    <>
      <div className="auth-theme"><ThemeToggle /></div>
      <div className="auth-wrap">
        <div className="auth-card"><div className="auth-body">{children}</div></div>
        <a className="auth-back" href="/">&larr; Back to website</a>
      </div>
    </>
  );
}
