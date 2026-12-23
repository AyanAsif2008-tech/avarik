/* Site behaviour (ported from main.js). Everything is an idempotent init function that returns a cleanup:
   initChrome() - navbar scroll state + mobile menu (once, in the Layout)
   initMain()   - per-page behaviour: reveal on scroll, counters, card glow, hero tilt, project filters,
                  showcase slider, FAQ accordion (React calls it after every route render / data arrival). */
export function initChrome() {
  const offs = [];
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
  const navbar = document.getElementById('navbar');
  const onScroll = () => { if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 24); };
  onScroll();
  on(window, 'scroll', onScroll, { passive: true });

  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (toggle && links) {
    const close = () => { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); };
    on(toggle, 'click', () => { const open = links.classList.toggle('open'); toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    links.querySelectorAll('a').forEach((a) => on(a, 'click', close));
    // links outside the menu that navigate (brand, CTA) also close it
    document.querySelectorAll('.nav-right a, .brand').forEach((a) => on(a, 'click', close));
  }
  return () => offs.forEach((f) => f());
}

export function initMain() {
  const offs = [];
  const observers = [];
  const rafs = new Set();
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const hasIO = 'IntersectionObserver' in window;

  // Reveal on scroll
  const revealEls = $$('.reveal');
  if (hasIO) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });
    observers.push(io);
  } else revealEls.forEach((el) => el.classList.add('in'));

  // Animated counters
  function runCounter(el) {
    const target = parseFloat(el.getAttribute('data-count'));
    const suffix = el.getAttribute('data-suffix') || '';
    const dur = 1600; let start = null;
    function tick(ts) {
      if (!start) start = ts;
      const p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) { const id = requestAnimationFrame(tick); rafs.add(id); }
    }
    const id = requestAnimationFrame(tick); rafs.add(id);
  }
  const counters = $$('[data-count]');
  if (hasIO) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
    observers.push(co);
  } else counters.forEach((c) => { c.textContent = c.getAttribute('data-count') + (c.getAttribute('data-suffix') || ''); });

  // Cursor-following glow on cards
  $$('.card').forEach((card) => {
    on(card, 'pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // Hero: interactive 3D tilt following the pointer
  const visual = document.querySelector('.hero-visual');
  if (visual && window.matchMedia('(pointer: fine)').matches) {
    const layers = $$('.browser', visual);
    const hero = visual.closest('.hero');
    if (hero) {
      on(hero, 'pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((l, i) => {
          const depth = (i + 1) * 6;
          l.style.transform = 'rotateY(' + (x * depth) + 'deg) rotateX(' + (-y * depth) + 'deg) translate(' + (x * depth * 2) + 'px,' + (y * depth * 2) + 'px)';
        });
      });
      on(hero, 'pointerleave', () => layers.forEach((l) => { l.style.transform = ''; }));
    }
  }

  // Portfolio filters
  const filterBtns = $$('.filter-btn');
  const projects = $$('.project[data-category]');
  filterBtns.forEach((btn) => {
    on(btn, 'click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.getAttribute('data-filter');
      projects.forEach((p) => p.classList.toggle('hide', !(f === 'all' || p.getAttribute('data-category') === f)));
      document.dispatchEvent(new CustomEvent('projects:filter'));
    });
  });

  // Project showcase: one project at a time, arrows / keys / swipe to move
  $$('[data-showcase]').forEach((sc) => {
    const slides = $$('.sc-slide', sc);
    const prev = sc.querySelector('.sc-prev'), next = sc.querySelector('.sc-next');
    const cur = sc.querySelector('.sc-cur'), total = sc.querySelector('.sc-total');
    let idx = 0;
    const pad = (n) => ('0' + n).slice(-2);
    const visible = () => slides.filter((s) => !s.classList.contains('hide'));
    function render(back) {
      const v = visible();
      if (idx >= v.length) idx = 0;
      slides.forEach((s) => { s.classList.remove('is-active'); s.removeAttribute('aria-hidden'); });
      sc.classList.toggle('dir-back', !!back);
      v.forEach((s, i) => {
        const n = s.querySelector('.sc-num');
        if (n) n.textContent = pad(i + 1);
        s.setAttribute('aria-label', (i + 1) + ' of ' + v.length);
      });
      if (v[idx]) v[idx].classList.add('is-active');
      if (cur) cur.textContent = pad(v.length ? idx + 1 : 0);
      if (total) total.textContent = pad(v.length);
      sc.classList.toggle('is-single', v.length < 2);
    }
    function go(step) {
      const n = visible().length;
      if (n < 2) return;
      idx = (idx + step + n) % n;
      render(step < 0);
    }
    if (prev) on(prev, 'click', () => go(-1));
    if (next) on(next, 'click', () => go(1));
    on(sc, 'keydown', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1);
    });
    let x0 = null;
    on(sc, 'touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    on(sc, 'touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    }, { passive: true });
    on(document, 'projects:filter', () => { idx = 0; render(false); });
    sc.classList.add('is-ready');
    render(false);
  });

  // FAQ: only one open at a time
  const faqs = $$('.faq details');
  faqs.forEach((d) => {
    on(d, 'toggle', () => { if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; }); });
  });

  return () => {
    offs.forEach((f) => f());
    observers.forEach((o) => o.disconnect());
    rafs.forEach((id) => cancelAnimationFrame(id));
  };
}
