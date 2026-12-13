/* Dashboard shell shared by the driver, garage and owner pages */
window.APP = (() => {
  const { $, $$, esc } = YCF;

  function start({ role, views, badges, who }) {
    if (DB.session.get() !== role) { location.replace('/login?as=' + role); return; }
    const main = $('#view');
    const current = () => { const h = location.hash.slice(1).split('/')[0]; return views[h] ? h : Object.keys(views)[0]; };

    function render(moved) {
      const name = current();
      // Keep what is being typed if the data changes underneath
      if (!moved && main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return badge();
      main.innerHTML = views[name].html();
      $$('[data-tab]').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === name));
      if (moved) { scrollTo({ top: 0, behavior: 'instant' }); main.classList.remove('step'); void main.offsetWidth; main.classList.add('step'); }
      views[name].ready?.(main);
      UI.movePins(main);
      badge();
    }
    function badge() {
      const n = badges();
      $$('[data-tab]').forEach(a => { const b = $('.badge', a); b.textContent = n[a.dataset.tab] || ''; b.hidden = !n[a.dataset.tab]; });
      $('#who').textContent = who();
      const unread = DB.notes(role).filter(x => !x.read).length, bell = $('#bell .badge');
      if (bell) { bell.textContent = unread; bell.hidden = !unread; }
    }

    function updates() {
      const list = DB.notes(role);
      UI.show({ title: 'Updates', html: `<h2>What’s new</h2>${list.length ? `<ul class="notes">${list.map(n => `<li class="${n.read ? '' : 'new'}"><button type="button" data-go="${n.tab}">${icon('bell')}<span>${esc(n.text)}<span class="small">${UI.stamp(n.at)}</span></span>${icon('chevron-right', 'end')}</button></li>`).join('')}</ul>` : '<p class="small">Nothing yet. Updates from the other side show here.</p>'}`,
        click: t => { if (t.dataset.go) { UI.close(); if (current() === t.dataset.go) render(true); else location.hash = t.dataset.go; } } });
      DB.update(db => { db.notes.forEach(n => { if (n.to === role) n.read = true; }); });
    }

    addEventListener('hashchange', () => render(true));
    addEventListener('db', () => render(false));
    main.addEventListener('click', e => { const t = e.target.closest('button'); if (t) views[current()].click?.(t, main); });
    main.addEventListener('change', e => views[current()].change?.(e.target, main));
    main.addEventListener('submit', e => { e.preventDefault(); views[current()].submit?.(e.target, main); });

    $('#bell')?.addEventListener('click', updates);
    $('#logout').addEventListener('click', () => { DB.session.clear(); location.href = '/login?as=' + role; });
    $('#reset').addEventListener('click', () => UI.confirm('Reset the demo?', 'This puts all example data back to the start and removes anything you added.', 'Reset', () => { DB.reset(); render(true); UI.toast('Demo data reset.'); }));
    render(true);
  }

  const empty = (text, action = '', ic = 'inbox') => `<div class="empty">${icon(ic)}<p>${text}</p>${action}</div>`;
  const stat = (ic, label, value) => `<div>${icon(ic)}<dt>${label}</dt><dd>${value}</dd></div>`;

  // Chat on a booking. side is 'driver' or 'garage'.
  function chat(bookingId, side, back) {
    const b = DB.load().bookings.find(x => x.id === bookingId);
    const other = side === 'driver' ? DB.garageInfo(b.garageId).name : b.customer;
    UI.show({ title: 'Messages', back, html: `<h2>${esc(other)}</h2>
      <div class="chat">${b.messages.map(m => `<p class="msg ${m.from === side ? 'me' : ''}">${esc(m.text)}<span>${UI.stamp(m.at)}</span></p>`).join('') || '<p class="small">No messages yet. Say hello.</p>'}</div>`,
      foot: '<div class="send"><input class="input" id="msg" maxlength="300" placeholder="Write a message" aria-label="Message"><button type="button" class="btn sm" data-msg data-main>Send</button></div>',
      ready: root => { root.scrollTop = root.scrollHeight; },
      click: t => {
        if (!t.hasAttribute('data-msg')) return;
        const text = $('#msg').value.trim();
        if (!text) return $('#msg').focus();
        DB.change(bookingId, side, 'sent you a message.', x => { x.messages.push({ from: side, text, at: Date.now() }); });
        chat(bookingId, side, back);
        $('#msg').focus();
      } });
  }

  const summary = b => `<div class="carbox"><span class="reg">${esc(b.car.reg)}</span><div><b>${esc(UI.carName(b.car))}</b><span class="small">${DB.JOBS[b.job].name}</span></div></div>`;
  // What the driver told us when they asked
  const told = r => `${r.symptom ? `<p class="note">${icon('circle-exclamation-point')}<span><b>${esc(r.symptom.name)}</b> · ${esc(r.symptom.answer || '')}</span></p>` : ''}
    ${r.note ? `<p class="said">“${esc(r.note)}”</p>` : ''}
    ${r.photos?.length ? `<div class="thumbs">${r.photos.map((p, i) => `<span class="thumb"><img src="${p}" alt="Driver photo ${i + 1}"></span>`).join('')}</div>` : ''}`;

  return { start, empty, stat, chat, summary, told };
})();
