/* Avarik loading screen: counts up, then smoothly fades out.
   decideLoader() = the inline script of header.php (shown on reload / fresh visit, not on internal navigation).
   initPreloader({ onDone }) runs the animation; onDone lets React remove the element. */
let decided = null;

export function decideLoader() {
  if (decided !== null) return decided;
  const d = document.documentElement;
  let show = false;
  try {
    const nav = ((performance.getEntriesByType && performance.getEntriesByType('navigation')) || [])[0];
    const type = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : 'navigate');
    if (type === 'reload') show = true;
    else if (type === 'navigate') {
      let internal = false;
      try { internal = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { /* ignore */ }
      show = !internal;
    }
  } catch (e) { show = true; }
  d.classList.add(show ? 'is-loading' : 'no-loader');
  if (show) setTimeout(() => d.classList.remove('is-loading'), 9000);
  decided = show;
  return show;
}

export function initPreloader({ onDone } = {}) {
  const root = document.documentElement;
  const pl = document.getElementById('preloader');
  let cancelled = false, raf = 0;
  const timers = [];

  function cleanup() {
    if (onDone) onDone();
    else if (pl && pl.parentNode) pl.parentNode.removeChild(pl);
    root.classList.remove('is-loading');
  }
  const stop = () => { cancelled = true; if (raf) cancelAnimationFrame(raf); timers.forEach(clearTimeout); root.classList.remove('is-loading'); };

  if (!pl || root.classList.contains('no-loader')) { root.classList.remove('is-loading'); return stop; }

  const onShow = (e) => { if (e.persisted) cleanup(); };
  window.addEventListener('pageshow', onShow);
  const stopAll = () => { window.removeEventListener('pageshow', onShow); stop(); };

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { cleanup(); return stopAll; }

  const MIN_MS = 2300;
  const nums = pl.querySelectorAll('.pl-num');
  const start = performance.now();
  let last = start, shown = 0, ready = false, done = false;

  const markReady = () => { ready = true; };
  const loaded = new Promise((res) => { if (document.readyState === 'complete') res(); else window.addEventListener('load', res, { once: true }); });
  const fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  Promise.all([loaded, fonts]).then(markReady, markReady);
  timers.push(setTimeout(markReady, 6000));

  function render(p) {
    pl.style.setProperty('--p', (p / 100).toFixed(4));
    const n = Math.round(p);
    for (let i = 0; i < nums.length; i++) nums[i].textContent = n;
  }
  function finish() {
    if (done) return;
    done = true;
    render(100);
    pl.classList.add('is-complete');
    timers.push(setTimeout(() => { root.classList.remove('is-loading'); pl.classList.add('is-open'); }, 250));
    timers.push(setTimeout(cleanup, 250 + 800));
  }
  function tick(now) {
    if (cancelled) return;
    const dt = now - last; last = now;
    const t = Math.min((now - start) / MIN_MS, 1);
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    let target = eased * 100;
    if (!ready) target = Math.min(target, 92);
    shown += (target - shown) * Math.min(1, dt / 90);
    if (target >= 100 && shown > 99.4) { finish(); return; }
    render(shown);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  return stopAll;
}
