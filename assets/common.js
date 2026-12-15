/* Shared: menu, scroll reveal, count-ups, carousel, sticky button, photo fallback */
window.YCF = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gbp = p => '£' + (p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function count(el, to, fmt = Math.round, ms = 900) {
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const tick = t => {
      const k = Math.min(1, (t - t0) / ms);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Run fn once, the first time el is on screen
  function onSee(el, fn) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) return fn();
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); }
    }, { threshold: .2 });
    io.observe(el);
  }

  const burger = $('.burger'), menu = $('.menu');
  if (burger) {
    const set = open => { menu.hidden = !open; burger.setAttribute('aria-expanded', open); };
    burger.addEventListener('click', () => set(menu.hidden));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.menu, .burger')) { e.preventDefault(); e.stopPropagation(); set(false); } }, true);
  }

  $$('.rv').forEach(el => onSee(el, () => el.classList.add('in')));

  $$('[data-count]').forEach(el => onSee(el, () => count(el, +el.dataset.count)));

  const rail = $('.rail'), pager = $('.pager');
  if (rail && pager) {
    const [prev, next] = $$('button', pager), label = $('span', pager), n = rail.children.length;
    const step = () => rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      const i = rail.scrollLeft >= max - 4 ? n - 1 : Math.round(rail.scrollLeft / step());
      label.textContent = `${i + 1}/${n}`;
      prev.disabled = i === 0; next.disabled = i === n - 1;
    };
    prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
    rail.addEventListener('scroll', sync, { passive: true });
    sync();
  }

  const sticky = $('.sticky'), anchor = $('[data-sticky-after]'), end = $('footer');
  if (sticky && anchor) {
    const upd = () => sticky.classList.toggle('on',
      anchor.getBoundingClientRect().bottom < 0 && end.getBoundingClientRect().top > innerHeight);
    addEventListener('scroll', upd, { passive: true });
    upd();
  }

  $$('img').forEach(img => img.addEventListener('error', () => { img.style.visibility = 'hidden'; }));

  addEventListener('input', e => {
    if (!e.target.hasAttribute?.('aria-invalid')) return;
    e.target.removeAttribute('aria-invalid');
    e.target.closest('.field')?.classList.remove('bad');
  });

  // Show "My dashboard" instead of "Log in" once signed in
  const role = window.DB?.session.get();
  if (role) $$('[data-account]').forEach(a => { if (a.classList.contains('acct')) a.setAttribute('aria-label', 'My dashboard'); else a.textContent = 'My dashboard'; a.href = { driver: '/driver', garage: '/dashboard', owner: '/owner' }[role]; });

  return { $, $$, gbp, esc, count, onSee, reduce };
})();
