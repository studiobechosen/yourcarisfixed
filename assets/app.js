/* Dashboard shell shared by the driver and garage sides */
window.APP = (() => {
  const { $, $$, gbp, esc } = YCF;

  function start({ role, views, badges }) {
    if (DB.session.get() !== role) { location.replace('/login?as=' + role); return; }
    const main = $('#view');
    const current = () => { const h = location.hash.slice(1).split('/')[0]; return views[h] ? h : Object.keys(views)[0]; };

    function render(moved) {
      const name = current();
      // Keep what is being typed if the data changes in another tab
      if (!moved && main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return badge();
      main.innerHTML = views[name].html();
      $$('[data-tab]').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === name));
      if (moved) { scrollTo(0, 0); main.classList.remove('step'); void main.offsetWidth; main.classList.add('step'); }
      views[name].ready?.(main);
      UI.movePins(main);
      badge();
    }
    function badge() {
      const n = badges();
      $$('[data-tab]').forEach(a => { const b = $('.badge', a); b.textContent = n[a.dataset.tab] || ''; b.hidden = !n[a.dataset.tab]; });
      $('#who').textContent = role === 'driver' ? DB.load().driver.name : DB.load().garage.name;
    }

    addEventListener('hashchange', () => render(true));
    addEventListener('db', () => render(false));
    main.addEventListener('click', e => { const t = e.target.closest('button'); if (t) views[current()].click?.(t, main); });
    main.addEventListener('change', e => views[current()].change?.(e.target, main));
    main.addEventListener('submit', e => { e.preventDefault(); views[current()].submit?.(e.target, main); });

    $('#logout').addEventListener('click', () => { DB.session.clear(); location.href = '/login?as=' + role; });
    $('#reset').addEventListener('click', () => UI.confirm('Reset the demo?', 'This puts all example data back to the start and removes anything you added.', 'Reset', () => { DB.reset(); render(true); UI.toast('Demo data reset.'); }));
    render(true);
  }

  const empty = (text, action = '') => `<div class="empty"><p>${text}</p>${action}</div>`;

  // Chat on a booking. side is 'driver' or 'garage'.
  function chat(bookingId, side, back) {
    const b = DB.load().bookings.find(x => x.id === bookingId);
    const other = side === 'driver' ? DB.garageInfo(b.garageId).name : b.customer;
    UI.show({ title: 'Messages', back, html: `<h2>${esc(other)}</h2>
      <div class="chat">${b.messages.map(m => `<p class="msg ${m.from === side ? 'me' : ''}">${esc(m.text)}<span>${new Date(m.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span></p>`).join('') || '<p class="small">No messages yet. Say hello.</p>'}</div>`,
      foot: '<div class="send"><input class="input" id="msg" maxlength="300" placeholder="Write a message" aria-label="Message"><button type="button" class="btn sm" data-msg data-main>Send</button></div>',
      ready: root => { root.scrollTop = root.scrollHeight; },
      click: t => {
        if (!t.hasAttribute('data-msg')) return;
        const text = $('#msg').value.trim();
        if (!text) return $('#msg').focus();
        DB.update(db => { db.bookings.find(x => x.id === bookingId).messages.push({ from: side, text, at: Date.now() }); });
        chat(bookingId, side, back);
        $('#msg').focus();
      } });
  }

  const summary = b => `<div class="carbox"><span class="reg">${esc(b.car.reg)}</span><div><b>${esc(UI.carName(b.car))}</b><span class="small">${DB.JOBS[b.job].name}</span></div></div>`;

  const tracker = b => {
    const order = ['pending', 'confirmed', 'workshop', 'done'], at = order.indexOf(b.status);
    const names = ['Booked', 'Garage confirmed', 'In the workshop', 'Fixed'];
    return b.status === 'cancelled' ? '<p class="note">This booking was cancelled.</p>'
      : `<ol class="steps-row" aria-label="Progress">${names.map((n, i) => `<li class="${i < at || at === 3 ? 'done' : i === at ? 'now' : ''}">${n}</li>`).join('')}</ol>`;
  };

  return { start, empty, chat, summary, tracker };
})();
