/* Home hero: the 3D scene follows the pointer. initHero() returns a cleanup function. */
export function initHero() {
  const wrap = document.querySelector('.hero-3d');
  const scene = wrap && wrap.querySelector('.h3d-scene');
  const hero = wrap && wrap.closest('.hero');
  if (!scene || !hero) return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  let raf = null, ry = -18, rx = 10, tx = ry, ty = rx;
  function frame() {
    ry += (tx - ry) * 0.08;
    rx += (ty - rx) * 0.08;
    scene.style.setProperty('--ry', ry.toFixed(2) + 'deg');
    scene.style.setProperty('--rx', rx.toFixed(2) + 'deg');
    raf = (Math.abs(tx - ry) > 0.05 || Math.abs(ty - rx) > 0.05) ? requestAnimationFrame(frame) : null;
  }
  function aim(x, y) {
    const r = hero.getBoundingClientRect();
    tx = -18 + ((x - r.left) / r.width - 0.5) * 36;
    ty = 10 - ((y - r.top) / r.height - 0.5) * 24;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function rest() { tx = -18; ty = 10; if (!raf) raf = requestAnimationFrame(frame); }
  const move = (e) => aim(e.clientX, e.clientY);
  hero.addEventListener('pointermove', move);
  hero.addEventListener('pointerleave', rest);
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((en) => { wrap.classList.toggle('is-paused', !en[0].isIntersecting); });
    io.observe(wrap);
  }
  return () => {
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', rest);
    if (io) io.disconnect();
    if (raf) cancelAnimationFrame(raf);
  };
}
