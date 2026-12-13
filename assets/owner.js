/* Site owner: keeps the two sides connected and trustworthy */
(() => {
  const { $, $$, gbp, esc } = YCF;
  const J = DB.JOBS, IDS = ['g1', 'g2', 'g3', 'm1', 'm2'];
  const db = () => DB.load();
  const issues = () => db().bookings.filter(b => b.issue);
  const unmatched = () => db().requests.filter(r => r.status === 'open');

  APP.start({
    role: 'owner',
    who: () => 'Site owner',
    badges: () => ({ garages: IDS.filter(i => !db().verified[i]).length, issues: issues().filter(b => !b.issue.reply).length, messages: db().contacts.length }),
    views: {
      home: {
        html: () => {
          const all = db().bookings, value = all.filter(b => b.status !== 'cancelled').reduce((s, b) => s + DB.bookingTotal(b), 0);
          const reqs = db().requests.length + all.filter(b => !b.requestId).length;
          const funnel = [['Requests', reqs], ['Booked', all.length], ['Completed', all.filter(b => b.status === 'done').length]];
          return `<div class="head"><h1>Overview</h1></div><p class="small">How well drivers and garages are being connected.</p>
            <dl class="stats">${APP.stat('store', 'Garages', IDS.length)}${APP.stat('inbox', 'Open requests', unmatched().length)}${APP.stat('pound-sterling', 'Value booked', gbp(value))}${APP.stat('life-buoy', 'Problems open', issues().filter(b => !b.issue.reply).length)}</dl>
            <div class="card"><h3>From request to done</h3>${funnel.map(([n, v]) => `<div class="funnel"><span>${n}</span><i style="width:${Math.max(6, v / Math.max(1, funnel[0][1], funnel[1][1]) * 100)}%"></i><b>${v}</b></div>`).join('')}</div>
            <h2>Waiting for a booking</h2>${unmatched().length ? `<div class="list">${unmatched().map(r => `<div class="list-row"><span class="when">${UI.niceDate(r.date)}</span><span><b>${J[r.job].name}</b><span class="small">${esc(r.customer)} · ${esc(r.car.reg)}</span></span><span class="pill ${r.quotes.length ? '' : 'warn'}">${r.quotes.length} quote${r.quotes.length === 1 ? '' : 's'}</span></div>`).join('')}</div>` : APP.empty('Every request has been booked.', '', 'circle-check')}`;
        }
      },
      garages: {
        html: () => `<div class="head"><h1>Garages</h1></div><p class="small">Check insurance and qualifications before giving a verified tick.</p>
          <div class="cards">${IDS.map(id => { const g = DB.garageInfo(id), ok = db().verified[id]; return `<article class="card"><div class="card-top"><div><h3>${esc(g.name)}</h3><p class="small">${g.years} years · ${g.techs} technician${g.techs > 1 ? 's' : ''} · ${g.warranty}-month warranty</p></div><span class="pill ${ok ? '' : 'warn'}">${ok ? 'Verified' : 'To check'}</span></div>
            <p class="small">${(g.creds || []).map(c => DB.CREDS[c]).join(' · ') || 'No details given'}</p>
            <div class="card-act"><button type="button" class="btn sm ${ok ? 'alt' : ''}" data-verify="${id}">${icon(ok ? 'x' : 'badge-check')} ${ok ? 'Remove tick' : 'Verify'}</button><a class="btn alt sm" href="/garages?id=${id}">${icon('eye')} Page</a></div></article>`; }).join('')}</div>`,
        click: t => { const id = t.dataset.verify; if (!id) return; DB.update(d => { d.verified[id] = !d.verified[id]; }); UI.toast(db().verified[id] ? 'Verified. Drivers now see the tick.' : 'Tick removed.'); }
      },
      issues: {
        html: () => `<div class="head"><h1>Problems</h1></div><p class="small">Problems drivers report after a visit. Chase any with no reply.</p>
          ${issues().length ? `<div class="cards">${issues().map(b => `<article class="card"><div class="card-top"><div><h3>${esc(b.customer)} · ${J[b.job].name}</h3><p class="small">${esc(DB.garageInfo(b.garageId).name)} · ${UI.stamp(b.issue.at)}</p></div><span class="pill ${b.issue.reply ? '' : 'red'}">${b.issue.reply ? 'Answered' : 'Open'}</span></div><p class="said">“${esc(b.issue.text)}”</p>${b.issue.reply ? `<p class="note">${esc(b.issue.reply)}</p>` : ''}</article>`).join('')}</div>` : APP.empty('No problems reported.', '', 'circle-check')}`
      },
      messages: {
        html: () => `<div class="head"><h1>Messages</h1></div><p class="small">Sent from the contact form in this browser.</p>
          ${db().contacts.length ? `<div class="cards">${db().contacts.map(c => `<article class="card"><h3>${esc(c.name)}</h3><p class="small">${esc(c.email)} · ${UI.stamp(c.at)}</p><p style="margin-top:8px">${esc(c.text)}</p><div class="card-act"><button type="button" class="btn alt sm" data-done="${c.id}">${icon('check')} Mark as dealt with</button></div></article>`).join('')}</div>` : APP.empty('No messages. Try the contact form on the home page.', '', 'mail')}`,
        click: t => { if (t.dataset.done) DB.update(d => { d.contacts = d.contacts.filter(c => c.id !== t.dataset.done); }); }
      }
    }
  });
})();
