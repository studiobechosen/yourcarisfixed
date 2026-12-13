/* Garage owner dashboard */
(() => {
  const { $, $$, gbp, esc } = YCF;
  const J = DB.JOBS;
  const bookings = () => DB.load().bookings.filter(b => b.garageId === 'g1');
  const inbox = () => DB.load().requests.filter(r => r.status === 'open' && !r.declined && !r.mobile);
  const quoted = r => r.quotes.find(q => q.garageId === 'g1');
  const get = id => DB.load().bookings.find(b => b.id === id);
  const edit = (id, fn) => DB.update(db => fn(db.bookings.find(b => b.id === id), db));
  let filter = 'active';
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  /* ---------- quote builder ---------- */
  const rowHTML = (n = '', p = '') => `<div class="row"><input class="input" aria-label="Part name" placeholder="Part name" maxlength="60" value="${esc(n)}" data-name>
    <input class="input" aria-label="Part price in pounds" type="number" inputmode="decimal" min="0" step="0.01" placeholder="£" value="${p === '' ? '' : (p / 100).toFixed(2)}" data-price>
    <button type="button" class="round" aria-label="Remove part" data-remove>×</button></div>`;
  const num = v => Math.max(0, parseFloat(v) || 0);

  function quoteForm(id) {
    const r = DB.load().requests.find(x => x.id === id), g = DB.load().garage, j = J[r.job], old = quoted(r);
    const read = () => {
      const lines = $$('#rows .row').map(row => [$('[data-name]', row).value.trim() || 'Part', Math.round(num($('[data-price]', row).value) * 100)]).filter(l => l[1]);
      if (j.mot) { const fee = Math.round(num($('#mot').value) * 100); lines.push(['MOT test fee (no VAT)', fee]); return DB.totals(lines, fee); }
      const h = num($('#hours').value), rate = num($('#rate').value);
      if (h && rate) lines.push([`Labour ${h} hrs × £${rate}`, Math.round(h * rate * 100)]);
      return DB.totals(lines);
    };
    const sum = () => { $('#sum').innerHTML = UI.linesHTML(read()); $('#sheet [data-send]').disabled = !read().total; };
    UI.show({ title: old ? 'Edit quote' : 'Build quote', html: `<h2>${j.name} for ${esc(r.customer)}</h2>
      ${APP.summary(r)}
      <p class="small">Wants ${UI.niceDate(r.date)} · ${esc(r.phone)}</p>
      ${r.note ? `<p class="note">“${esc(r.note)}”</p>` : ''}
      <h3 class="sub">Parts</h3><div id="rows">${(old ? old.lines.filter(l => !/^(Labour|MOT test)/.test(l[0])) : j.parts).map(p => rowHTML(...p)).join('')}</div>
      <button type="button" class="link" data-add>+ Add a part</button>
      ${j.mot ? `<label class="lab" for="mot">MOT test fee (£, max 54.85)</label><input class="input" id="mot" type="number" inputmode="decimal" step="0.01" min="0" max="54.85" value="${(g.motPrice / 100).toFixed(2)}">`
        : `<div class="two"><div><label class="lab" for="hours">Labour hours</label><input class="input" id="hours" type="number" inputmode="decimal" min="0" step="0.1" value="${j.hours}"></div>
        <div><label class="lab" for="rate">Rate per hour (£)</label><input class="input" id="rate" type="number" inputmode="decimal" min="0" step="1" value="${g.rate / 100}"></div></div>`}
      <label class="lab" for="when">Earliest date</label><input class="input" id="when" type="date" min="${DB.day(0)}" value="${old?.when || (r.date >= DB.day(0) ? r.date : DB.day(1))}">
      <div class="sum" id="sum" aria-live="polite"></div>
      <p class="err" id="qErr" role="alert" hidden></p>`,
      foot: '<button type="button" class="btn wide" data-send data-main>Send quote</button>',
      ready: sum,
      input: sum,
      click: t => {
        if (t.hasAttribute('data-add')) { $('#rows').insertAdjacentHTML('beforeend', rowHTML()); $('#rows .row:last-child input').focus(); }
        if (t.hasAttribute('data-remove')) { t.closest('.row').remove(); sum(); }
        if (t.hasAttribute('data-send')) {
          const root = $('#sheet .sheet-body');
          const checks = [['#when', v => v >= DB.day(0), 'Choose today or a later date.']];
          if (j.mot) checks.unshift(['#mot', v => v > 0 && v <= 54.85, 'The MOT fee must be £54.85 or less.']);
          if (!UI.validate(root, checks, $('#qErr'))) return;
          const q = { id: old?.id || DB.uid('q'), garageId: 'g1', ...read(), when: $('#when').value };
          DB.update(db => { const x = db.requests.find(z => z.id === id); x.quotes = x.quotes.filter(z => z.garageId !== 'g1').concat(q); });
          UI.close(); UI.toast(`Quote of ${gbp(q.total)} sent. The driver sees every line.`);
        }
      } });
  }

  /* ---------- job detail ---------- */
  const photoBtn = (label, kind) => `<label class="upload">${label}<input type="file" accept="image/*" data-photo="${kind}"></label>`;

  function job(id) {
    const b = get(id);
    let extraPhoto = null;
    const next = { pending: ['confirmed', 'Accept booking'], confirmed: ['workshop', 'Car has arrived'], workshop: ['done', 'Mark job done'] }[b.status];
    const waiting = b.extras.some(e => e.status === 'pending');
    UI.show({ title: 'Job', html: `<h2>${J[b.job].name} · ${esc(b.customer)}</h2>
      ${APP.summary(b)}${APP.tracker(b)}
      <p><b>${UI.niceDate(b.date)}</b> <span class="small"><a href="tel:${esc(b.phone.replace(/\s/g, ''))}">${esc(b.phone)}</a></span></p>
      ${UI.linesHTML({ lines: b.lines, vat: b.vat, total: b.total })}
      ${b.extras.length ? `<h3 class="sub">Extra work</h3>${b.extras.map(e => `<div class="line-item"><span>${esc(e.desc)} · ${gbp(e.price + Math.round(e.price * .2))}</span><span class="pill ${e.status === 'approved' ? '' : e.status === 'pending' ? 'warn' : 'grey'}">${e.status === 'pending' ? 'Waiting for OK' : e.status === 'approved' ? 'Approved' : 'Declined'}</span></div>`).join('')}<p class="card-price">${gbp(DB.bookingTotal(b))} <span class="small">total with approved extras</span></p>` : ''}
      ${b.status === 'workshop' ? `<h3 class="sub">Found something else?</h3>
        <label class="lab" for="xDesc">What is it?</label><input class="input" id="xDesc" maxlength="80" placeholder="e.g. Front tyre is worn">
        <label class="lab" for="xPrice">Price before VAT (£)</label><input class="input" id="xPrice" type="number" inputmode="decimal" min="0" step="0.01">
        <p style="margin:10px 0">${photoBtn('Add a photo', 'extra')}</p><div class="thumbs" id="xThumb"></div>
        <p class="err" id="xErr" role="alert" hidden></p><button type="button" class="btn line wide" data-extra>Ask the driver to approve</button>` : ''}
      ${['workshop', 'done'].includes(b.status) ? `<h3 class="sub">Photo proof</h3><div class="pair">${['before', 'after'].map(k => `<figure>${b.proof[k] ? `<div class="ph"><img src="${b.proof[k]}" alt="${k} photo"></div>` : ''}${photoBtn(`${b.proof[k] ? 'Change' : 'Add'} ${k} photo`, k)}</figure>`).join('')}</div>` : ''}
      ${b.review ? `<h3 class="sub">Review</h3><p class="stars">${UI.stars(b.review.stars)}</p><p>${esc(b.review.text)}</p>` : ''}
      <div class="card-act" style="margin-top:16px">
        ${b.status !== 'cancelled' ? '<button type="button" class="btn alt sm" data-msgs>Message customer</button>' : ''}
        ${b.status === 'done' && !b.paid ? '<button type="button" class="btn alt sm" data-paid>Mark as paid</button>' : ''}
        ${['pending', 'confirmed'].includes(b.status) ? '<button type="button" class="link danger" data-cancel>Decline job</button>' : ''}
      </div>
      ${b.paid ? `<p class="note ok">Paid ${b.paid === 'card' ? 'by demo card' : 'at the garage'}. No commission taken.</p>` : ''}`,
      foot: next ? `<button type="button" class="btn wide" data-next data-main ${waiting && next[0] === 'done' ? 'disabled' : ''}>${next[1]}</button>${waiting && next[0] === 'done' ? '<p class="small">Waiting for the driver to answer the extra work</p>' : ''}` : '',
      change: async el => {
        if (!el.dataset.photo) return;
        try {
          const data = await UI.readPhoto(el.files[0]);
          if (el.dataset.photo === 'extra') { extraPhoto = data; $('#xThumb').innerHTML = `<img src="${data}" alt="Chosen photo">`; return; }
          if (edit(id, x => { x.proof[el.dataset.photo] = data; }) === false) return UI.toast('No space left. Reset the demo to free space.');
          job(id); UI.toast('Photo added. The driver can see it.');
        } catch (err) { UI.toast(err.message); }
      },
      click: t => {
        if (t.hasAttribute('data-next')) { edit(id, x => { x.status = next[0]; }); job(id); UI.toast(next[0] === 'done' ? 'Job done. The driver has been told.' : 'Updated. The driver can see it.'); }
        if (t.hasAttribute('data-extra')) {
          const root = $('#sheet .sheet-body');
          if (!UI.validate(root, [['#xDesc', v => v.trim().length > 2, 'Say what needs doing.'], ['#xPrice', v => v > 0, 'Enter the price.']], $('#xErr'))) return;
          const e = { id: DB.uid('e'), desc: $('#xDesc').value.trim(), price: Math.round(num($('#xPrice').value) * 100), photo: extraPhoto, status: 'pending' };
          edit(id, x => { x.extras.push(e); });
          job(id); UI.toast('Sent to the driver to approve.');
        }
        if (t.hasAttribute('data-msgs')) APP.chat(id, 'garage', () => job(id));
        if (t.hasAttribute('data-paid')) { edit(id, x => { x.paid = 'garage'; }); job(id); }
        if (t.hasAttribute('data-cancel')) UI.confirm('Decline this job?', 'The driver will see it as cancelled.', 'Decline', () => edit(id, x => { x.status = 'cancelled'; }));
      } });
  }

  const reqCard = r => {
    const q = quoted(r);
    return `<article class="card">
      <div class="card-top"><div><h3>${J[r.job].name} · ${esc(r.car.make)} ${esc(r.car.model)}</h3><p class="small">${esc(r.customer)} · ${esc(r.car.reg)} · wants ${UI.niceDate(r.date)}</p></div>${q ? '<span class="pill">Quoted</span>' : '<span class="pill warn">New</span>'}</div>
      ${r.note ? `<p class="small">“${esc(r.note)}”</p>` : ''}
      ${q ? `<p class="card-price">${gbp(q.total)}</p>` : ''}
      <div class="card-act"><button type="button" class="btn sm" data-quote="${r.id}">${q ? 'Edit quote' : 'Build quote'}</button>${q ? '' : `<button type="button" class="btn alt sm" data-skip="${r.id}">Skip</button>`}</div></article>`;
  };
  const jobCard = b => `<article class="card">
    <div class="card-top"><div><h3>${J[b.job].name} · ${esc(b.car.make)} ${esc(b.car.model)}</h3><p class="small">${esc(b.customer)} · ${esc(b.car.reg)} · ${UI.niceDate(b.date)}</p></div>${UI.pill(b.status, true)}</div>
    <p class="card-price">${gbp(DB.bookingTotal(b))} <span class="small">${b.paid ? 'paid' : ''}</span></p>
    ${b.extras.some(e => e.status === 'pending') ? '<p class="small">Extra work waiting for the driver</p>' : ''}
    <div class="card-act"><button type="button" class="btn sm" data-job="${b.id}">${b.status === 'pending' ? 'Review and accept' : 'Open job'}</button></div></article>`;

  function common(t) {
    if (t.dataset.quote) quoteForm(t.dataset.quote);
    if (t.dataset.job) job(t.dataset.job);
    if (t.dataset.skip) { DB.update(db => { db.requests.find(r => r.id === t.dataset.skip).declined = true; }); UI.toast('Skipped. The driver still has other garages.'); }
  }

  const customers = () => {
    const map = new Map();
    bookings().filter(b => b.status !== 'cancelled').forEach(b => {
      const c = map.get(b.phone) || { name: b.customer, phone: b.phone, cars: new Set(), jobs: 0, spent: 0, last: b.id };
      c.cars.add(b.car.reg); c.jobs++; if (b.status === 'done') c.spent += DB.bookingTotal(b);
      map.set(b.phone, c);
    });
    return [...map.values()];
  };

  const SERVICES = Object.values(J).map(j => j.name).filter(n => n !== 'Not sure');

  APP.start({
    role: 'garage',
    badges: () => ({ requests: inbox().filter(r => !quoted(r)).length, jobs: bookings().filter(b => b.status === 'pending').length }),
    views: {
      home: {
        html: () => {
          const all = bookings(), today = DB.day(0);
          const earned = all.filter(b => b.status === 'done').reduce((s, b) => s + DB.bookingTotal(b), 0);
          const booked = all.filter(b => ['pending', 'confirmed', 'workshop'].includes(b.status)).sort((a, b) => a.date.localeCompare(b.date));
          const rs = DB.reviewsFor('g1'), newReq = inbox().filter(r => !quoted(r));
          return `<div class="hello"><div><h1>Hi ${esc(DB.load().garage.owner.split(' ')[0])}</h1><p>${plural(booked.filter(b => b.date === today).length, 'job')} today · ${plural(newReq.length, 'new request')}</p><a class="btn" href="#requests">See new requests</a></div>
            <figure class="ph"><img src="${DB.img('1663909315327-8796bb927cfb', 600, 420)}" alt="Handing back a car key"></figure></div>
            <dl class="stats"><div><dt>New requests</dt><dd>${newReq.length}</dd></div><div><dt>Open jobs</dt><dd>${booked.length}</dd></div><div><dt>Jobs done, total</dt><dd>${gbp(earned)}</dd></div><div><dt>Rating</dt><dd>${rs.length ? '★ ' + DB.garageInfo('g1').rating : 'New'}</dd></div></dl>
            <p class="note ok">You keep 100% of every job. Commission: £0.</p>
            <h2>Schedule</h2>${booked.length ? `<div class="list">${booked.map(b => `<button type="button" class="list-row" data-job="${b.id}"><span class="when">${UI.niceDate(b.date)}</span><span><b>${J[b.job].name}</b><span class="small">${esc(b.customer)} · ${esc(b.car.reg)}</span></span>${UI.pill(b.status, true)}</button>`).join('')}</div>` : APP.empty('No jobs booked yet.')}
            ${newReq.length ? `<h2>New requests</h2><div class="cards">${newReq.slice(0, 3).map(reqCard).join('')}</div>` : ''}`;
        },
        click: common
      },
      requests: {
        html: () => `<div class="head"><h1>Requests</h1></div><p class="small">Drivers near you asking for a price.</p>
          ${inbox().length ? `<div class="cards">${inbox().map(reqCard).join('')}</div>` : APP.empty('No requests right now. New ones appear here.')}`,
        click: common
      },
      jobs: {
        html: () => {
          const sets = { active: b => ['pending', 'confirmed', 'workshop'].includes(b.status), done: b => b.status === 'done', cancelled: b => b.status === 'cancelled' };
          const list = bookings().filter(sets[filter]);
          return `<div class="head"><h1>Jobs</h1></div>
            <div class="seg">${[['active', 'Active'], ['done', 'Done'], ['cancelled', 'Cancelled']].map(([k, n]) => `<button type="button" data-filter="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div>
            ${list.length ? `<div class="cards">${list.map(jobCard).join('')}</div>` : APP.empty('Nothing here yet.')}`;
        },
        click: (t, main) => { if (t.dataset.filter) { filter = t.dataset.filter; dispatchEvent(new Event('db')); } else common(t); }
      },
      customers: {
        html: () => `<div class="head"><h1>Customers</h1></div><p class="small">Your customers stay yours.</p>
          ${customers().length ? `<div class="cards">${customers().map(c => `<article class="card"><h3>${esc(c.name)}</h3><p class="small">${[...c.cars].map(esc).join(', ')}</p><p class="small">${plural(c.jobs, 'job')} · ${gbp(c.spent)} completed</p><div class="card-act"><a class="btn sm" href="tel:${esc(c.phone.replace(/\s/g, ''))}">Call</a><button type="button" class="btn alt sm" data-msg="${c.last}">Message</button></div></article>`).join('')}</div>` : APP.empty('Customers appear after your first booking.')}
          <h2>Reviews</h2>
          ${DB.reviewsFor('g1').length ? `<div class="cards">${DB.reviewsFor('g1').map(r => `<article class="card"><p class="stars">${UI.stars(r.stars)}</p><p>${esc(r.text)}</p><p class="small">${esc(r.who)} · ${J[r.job].name}</p>
            ${r.reply ? `<p class="note"><b>Your reply:</b> ${esc(r.reply)}</p>` : `<form data-reply="${r.bookingId}" class="send"><input class="input" maxlength="300" placeholder="Write a reply" aria-label="Reply"><button type="submit" class="btn sm">Reply</button></form>`}</article>`).join('')}</div>` : APP.empty('No reviews yet.')}`,
        click: t => { if (t.dataset.msg) APP.chat(t.dataset.msg, 'garage'); },
        submit: form => {
          const input = $('input', form), text = input.value.trim();
          if (!text) return input.focus();
          input.blur();
          edit(form.dataset.reply, b => { b.review.reply = text; });
          UI.toast('Reply posted on your page.');
        }
      },
      profile: {
        html: () => {
          const g = DB.load().garage;
          const f = (id, label, v, extra = '') => `<label class="lab" for="${id}">${label}</label><input class="input" id="${id}" value="${esc(v)}" ${extra}>`;
          return `<div class="head"><h1>My garage</h1><a class="btn line sm" href="/garages?id=g1">View public page</a></div>
          <form class="panel-card" novalidate>
            <figure class="ph cover"><img id="coverImg" src="${g.photo || DB.img(DB.PHOTO.g1, 900, 420)}" alt="Garage photo"></figure>
            <p style="margin-top:10px"><label class="upload">Change garage photo<input type="file" accept="image/*" data-cover></label></p>
            ${f('gName', 'Garage name', g.name, 'maxlength="60" autocomplete="organization"')}
            ${f('gOwner', 'Your name', g.owner, 'maxlength="60" autocomplete="name"')}
            ${f('gEmail', 'Email', g.email, 'type="email" maxlength="80"')}
            ${f('gPhone', 'Phone', g.phone, 'type="tel" maxlength="16"')}
            ${f('gAddress', 'Address', g.address, 'maxlength="100"')}
            <div class="two"><div>${f('gArea', 'Area', g.area, 'maxlength="40"')}</div><div>${f('gPost', 'Postcode', g.postcode, 'maxlength="8"')}</div>
            <div>${f('gRate', 'Labour rate per hour (£)', g.rate / 100, 'type="number" inputmode="decimal" min="1"')}</div><div>${f('gMot', 'MOT price (£)', (g.motPrice / 100).toFixed(2), 'type="number" inputmode="decimal" step="0.01"')}</div></div>
            <h3 class="sub">Opening hours</h3>
            ${f('hWeek', 'Monday to Friday', g.hours.week, 'maxlength="30"')}
            <div class="two"><div>${f('hSat', 'Saturday', g.hours.sat, 'maxlength="30"')}</div><div>${f('hSun', 'Sunday', g.hours.sun, 'maxlength="30"')}</div></div>
            <h3 class="sub">Services</h3><div class="checks">${SERVICES.map(n => `<label class="check"><input type="checkbox" value="${n}" ${g.services.includes(n) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
            <label class="lab" for="gAbout">About your garage</label><textarea id="gAbout" maxlength="400">${esc(g.about)}</textarea>
            <p class="err" id="gErr" role="alert" hidden></p>
            <button type="submit" class="btn wide">Save changes</button>
            <p class="small">Saved on this device only (demo).</p>
          </form>`;
        },
        change: async el => {
          if (!el.hasAttribute('data-cover')) return;
          try {
            const data = await UI.readPhoto(el.files[0]);
            if (DB.update(db => { db.garage.photo = data; }) === false) return UI.toast('No space left. Reset the demo to free space.');
            $('#coverImg').src = data;
            UI.toast('Photo saved to your public page.');
          } catch (err) { UI.toast(err.message); }
        },
        submit: form => {
          const services = $$('.checks input:checked', form).map(i => i.value);
          if (!UI.validate(form, [['#gName', v => v.trim().length > 1, 'Enter your garage name.'], ['#gOwner', v => v.trim().length > 1, 'Enter your name.'], ['#gEmail', DB.validEmail, 'Enter a valid email address.'], ['#gPhone', DB.validPhone, 'Enter a UK phone number.'], ['#gPost', DB.validPostcode, 'Enter a postcode.'], ['#gRate', v => v > 0, 'Enter your labour rate.'], ['#gMot', v => v > 0 && v <= 54.85, 'The MOT price must be £54.85 or less.']], $('#gErr', form))) return;
          if (!services.length) { $('#gErr', form).textContent = 'Tick at least one service.'; $('#gErr', form).hidden = false; return; }
          const v = id => $(id, form).value.trim();
          document.activeElement.blur();
          DB.update(db => { Object.assign(db.garage, { name: v('#gName'), owner: v('#gOwner'), email: v('#gEmail'), phone: v('#gPhone'), address: v('#gAddress'), area: v('#gArea'), postcode: v('#gPost').toUpperCase(), rate: Math.round(num(v('#gRate')) * 100), motPrice: Math.round(num(v('#gMot')) * 100), hours: { week: v('#hWeek'), sat: v('#hSat'), sun: v('#hSun') }, services, about: v('#gAbout') }); });
          UI.toast('Saved. Your public page is updated.');
        }
      }
    }
  });
})();
