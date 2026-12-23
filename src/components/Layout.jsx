import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import Chatbot from '../components/Chatbot.jsx';
import { SITE, SOCIALS } from '../config.js';
import { api } from '../lib/api.js';
import { initChrome } from '../legacy/main.js';
import { initTheme } from '../legacy/theme.js';
import { decideLoader, initPreloader } from '../legacy/preloader.js';

const NAV = [['/', 'Home'], ['/about', 'About Us'], ['/services', 'Services'], ['/portfolio', 'Portfolio'], ['/process', 'Our Process'], ['/contact', 'Contact Us']];
const SOCIAL_ICONS = { instagram: 'ri-instagram-line', linkedin: 'ri-linkedin-fill', github: 'ri-github-fill', x: 'ri-twitter-x-line', twitter: 'ri-twitter-x-line', facebook: 'ri-facebook-fill', youtube: 'ri-youtube-fill' };

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function Preloader() {
  const [show, setShow] = useState(true);
  useEffect(() => initPreloader({ onDone: () => setShow(false) }), []);
  if (!show) return null;
  return (
    <div className="preloader" id="preloader" aria-hidden="true">
      <div className="pl-stage">
        <div className="pl-center">
          <img className="pl-logo" src="/assets/img/favicon.png" alt="" />
          <div className="pl-meta">
            <div className="pl-bar"><span className="pl-fill"></span></div>
            <div className="pl-count"><span className="pl-num">0</span><i>%</i></div>
            <div className="pl-tag">Crafting your digital experience</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SubscribeForm({ onResult }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const d = await api('/subscribe', { method: 'POST', body: { email } });
      onResult({ type: 'success', message: d.message || "Thanks for subscribing — you're on the list!" });
      setEmail('');
    } catch (err) {
      onResult({ type: 'error', message: err.message });
    } finally { setBusy(false); }
  }
  return (
    <form className="subscribe" onSubmit={submit}>
      <input type="email" name="email" placeholder="Your email for updates" required aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button type="submit" aria-label="Subscribe" disabled={busy}><Icon name="arrow" size={18} /></button>
    </form>
  );
}

const SHOW_LOADER = decideLoader();

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(0);

  useEffect(() => {
    const offs = [initChrome(), initTheme()];
    return () => offs.forEach((f) => f());
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function showToast(t) {
    clearTimeout(toastTimer.current);
    setToast({ ...t, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }
  const isActive = (to) => (to === '/' ? pathname === '/' : pathname === to);
  const phone = SITE.phone.replace(/\s+/g, '');

  return (
    <>
      {SHOW_LOADER && <Preloader />}

      <a className="skip-link" href="#main">Skip to content</a>

      <header className="navbar" id="navbar">
        <div className="container nav-inner">
          <Link to="/" className="brand" aria-label="Avarik home">
            <img src="/assets/img/logo.png" alt="Avarik Web Development Studio" />
          </Link>

          <nav className="nav-links" id="navLinks" aria-label="Main navigation">
            {NAV.map(([to, label]) => <Link key={to} to={to} className={isActive(to) ? 'active' : ''}>{label}</Link>)}
            <Link to="/contact" id="navProjectBtn" className="btn btn-primary nav-cta-mobile">Start a Project</Link>
          </nav>

          <div className="nav-right">
            <Link to="/contact" className="btn btn-primary nav-cta">Start a Project <Icon name="arrow" size={16} /></Link>
          </div>

          <button className="profile-btn theme-btn" type="button" data-theme-toggle aria-label="Switch to light mode" title="Switch to light mode" aria-pressed="false">
            <i className="ico-sun ri-sun-line" style={{ fontSize: '20px' }} aria-hidden="true"></i>
            <i className="ico-moon ri-moon-line" style={{ fontSize: '20px' }} aria-hidden="true"></i>
          </button>

          <div className="nav-profile" id="navProfile">
            <button className="profile-btn" type="button" id="profileBtn" aria-label="Account menu" aria-haspopup="true" aria-expanded="false" aria-controls="profileMenu">
              <i className="icon ri-user-line" style={{ fontSize: '22px' }} aria-hidden="true"></i>
            </button>
            <div className="profile-menu" id="profileMenu" role="menu" hidden>
              <a role="menuitem" href="/dashboard/login">Log in</a>
              <a role="menuitem" href="/dashboard/signup">Sign up</a>
            </div>
          </div>

          <button className="nav-toggle" id="navToggle" aria-label="Toggle menu" aria-expanded="false" aria-controls="navLinks">
            <span className="icon-open"><Icon name="menu" size={26} /></span>
            <span className="icon-close"><Icon name="close" size={26} /></span>
          </button>
        </div>
      </header>

      <ScrollManager />
      <main id="main">{children}</main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Link to="/" aria-label="Avarik home"><img src="/assets/img/logo.png" alt="Avarik Web Development Studio" width="813" height="169" /></Link>
              <p>Avarik is a web development studio. We design and build fast, beautiful, conversion-focused websites and web applications for startups and growing businesses.</p>
              <div className="socials">
                {Object.entries(SOCIALS).filter(([, url]) => url).map(([name, url]) => (
                  <a key={name} href={url} target="_blank" rel="noopener" aria-label={name}>
                    <i className={SOCIAL_ICONS[name.trim().toLowerCase()] || 'ri-global-line'}></i>
                  </a>
                ))}
              </div>
            </div>

            <div>
              <h4>Company</h4>
              <ul>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/about">About Us</Link></li>
                <li><Link to="/portfolio">Portfolio</Link></li>
                <li><Link to="/process">Our Process</Link></li>
                <li><Link to="/contact">Contact Us</Link></li>
              </ul>
            </div>

            <div>
              <h4>Services</h4>
              <ul>
                <li><Link to="/services#web-design">Website Design</Link></li>
                <li><Link to="/services#software">Software Development</Link></li>
                <li><Link to="/services#ecommerce">E-Commerce</Link></li>
                <li><Link to="/services#web-apps">Web Applications</Link></li>
                <li><Link to="/services#video-editing">Video Editing</Link></li>
              </ul>
            </div>

            <div>
              <h4>Get in touch</h4>
              <ul className="footer-contact">
                <li><Icon name="mail" size={18} /> <a href={'mailto:' + SITE.email}>{SITE.email}</a></li>
                <li><Icon name="phone" size={18} /> <a href={'tel:' + phone}>{SITE.phone}</a></li>
                <li><Icon name="pin" size={18} /> <span>{SITE.address}</span></li>
              </ul>
              <SubscribeForm onResult={showToast} />
            </div>
          </div>

          <div className="footer-bottom">
            <p>&copy; {new Date().getFullYear()} Avarik Web Development Studio. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {toast && <div className={'toast toast-' + toast.type} role="status" key={toast.key}>{toast.message}</div>}

      <Chatbot />
    </>
  );
}
