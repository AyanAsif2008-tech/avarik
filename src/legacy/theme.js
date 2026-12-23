/* Account (profile icon) menu + light / dark switch for the website.
   initTheme() is idempotent: it returns a cleanup function and can be called again safely. */
let activeCleanup = null;

export function initTheme() {
  if (activeCleanup) activeCleanup();
  const root = document.documentElement;
  const timers = [];
  const current = () => (root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  function sync() {
    const light = current() === 'light';
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      const label = light ? 'Dark mode' : 'Light mode';
      b.setAttribute('aria-pressed', light ? 'true' : 'false');
      const l = b.querySelector('.pm-label');
      if (l) l.textContent = label;
      b.setAttribute('aria-label', 'Switch to ' + label.toLowerCase());
      b.setAttribute('title', 'Switch to ' + label.toLowerCase());
    });
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'theme-color'); document.head.appendChild(m); }
    m.setAttribute('content', light ? '#FFFFFF' : '#0B0B0C');
  }

  const wrap = document.getElementById('navProfile');
  const btn = document.getElementById('profileBtn');
  const menu = document.getElementById('profileMenu');
  const offs = [];
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };

  function setOpen(open) {
    if (!wrap || !menu || !btn) return;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    wrap.classList.toggle('is-open', open);
  }
  if (wrap && btn && menu) {
    on(btn, 'click', (e) => { e.stopPropagation(); setOpen(menu.hidden); });
    on(document, 'click', (e) => { if (!wrap.contains(e.target)) setOpen(false); });
    on(document, 'keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); } });
    const navToggle = document.getElementById('navToggle');
    if (navToggle) on(navToggle, 'click', () => setOpen(false));
  }

  on(document, 'click', (e) => {
    const b = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!b) return;
    const next = current() === 'light' ? 'dark' : 'light';
    root.classList.add('theme-fade');
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('avarik_theme', next); } catch (err) { /* storage unavailable */ }
    sync();
    timers.push(setTimeout(() => root.classList.remove('theme-fade'), 400));
  });
  sync();

  activeCleanup = () => {
    offs.forEach((f) => f());
    timers.forEach(clearTimeout);
    root.classList.remove('theme-fade');
    activeCleanup = null;
  };
  return activeCleanup;
}
