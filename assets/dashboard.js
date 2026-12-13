/* Garage dashboard: request → quote → accept → check in → health check → repair → quality check → handover */
(() => {
  const { $, $$, gbp, esc } = YCF;
  const J = DB.JOBS;
  const ACTIVE = ['pending', 'confirmed', 'checkedin', 'repair', 'ready'];
  const bookings = () => DB.load().bookings.filter(b => b.garageId === 'g1');
  const inbox = () => DB.load().requests.filter(r => r.status === 'open' && !r.declined && !r.mobile);
  const quoted = r => r.quotes.find(q => q.garageId === 'g1');
  const get = id => DB.load().bookings.find(b => b.id === id);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const num = v => Math.max(0, parseFloat(v) || 0);
  const chips = (name, list, sel) => `<div class="chips-pick">${list.map(v => `<button type="button" data-${name}="${v}" aria-pressed="${v === sel}">${v}</button>`).join('')}</div>`;
  const press = (name, t) => $$(`#sheet [data-${name}]`).forEach(b => b.setAttribute('aria-pressed', b === t));
  let filter = 'active';

  /* ---------- quote builder ---------- */
  const rowHTML = (n = '', p = '') => `<div class="row"><input class="input" aria-label="Part name" placeholder="Part name" maxlength="60" value="${esc(n)}" data-name>
    <input class="input" aria-label="Part price in pounds" type="number" inputmode="decimal" min="0" step="0.01" placeholder="£" value="${p === '' ? '' : (p / 100).toFixed(2)}" data-price>
    <button type="button" class="round" aria-label="Remove part" data-remove>${icon('x')}</button></div>`;

  function quoteForm(id) {
    const r = DB.load().requests.find(x => x.id === id), g = DB.load().garage, j = J[r.job], old = quoted(r);
    let parts = old?.parts || g.parts;
    const read = () => {
      const lines = $$('#rows .row').map(row => [$('[data-name]', row).value.trim() || 'Part', Math.round(num($('[data-price]', row).value) * 100)]).filter(l => l[1]);
      if (j.mot) { const fee = Math.round(num($('#mot').value) * 100); lines.push(['MOT test fee (no VAT)', fee]); return DB.totals(lines, fee); }
      const h = num($('#hours').value), rate = num($('#rate').value);
      if (h && rate) lines.push([`Labour ${h} hrs × £${rate}`, Math.round(h * rate * 100)]);
      return DB.totals(lines);
    };
    const sum = () => {
      const t = read();
      $('#sum').innerHTML = UI.linesHTML(t);
      $('#sheet [data-send]').disabled = !t.total;
      // What makes a driver say yes
      const checks = [[$('#qMsg').value.trim().length > 15, 'A short personal message'], [+$('#qWar').value >= 12, '12 months warranty or more'], [j.mot || $$('#rows .row').length > 0, 'Parts listed one by one'], [!!$('#when').value && $('#when').value <= DB.day(3), 'A date within 3 days']];
      const n = checks.filter(c => c[0]).length;
      $('#strength').innerHTML = `<div class="meterbar"><i style="width:${n * 25}%"></i></div><p><b>Quote strength: ${['Basic', 'Basic', 'Good', 'Strong', 'Excellent'][n]}</b></p>
        <ul class="ticked">${checks.map(([ok, label]) => `<li class="${ok ? '' : 'off'}">${icon(ok ? 'circle-check' : 'plus')}${label}</li>`).join('')}</ul>`;
    };
    UI.show({ title: old ? 'Edit quote' : 'Build quote', html: `<h2>${j.name} for ${esc(r.customer)}</h2>
      ${APP.summary(r)}
      <ul class="summary"><li><span>Wants</span><b>${UI.niceDate(r.date)}, ${r.slot}</b></li><li><span>How</span><b>${DB.HOW[r.how]}</b></li>${r.courtesy ? '<li><span>Courtesy car</span><b>Asked for</b></li>' : ''}</ul>
      ${APP.told(r)}
      <h3 class="sub">Parts</h3><div id="rows">${(old ? old.lines.filter(l => !/^(Labour|MOT test)/.test(l[0])) : j.parts).map(p => rowHTML(...p)).join('')}</div>
      <button type="button" class="link" data-add>${icon('plus')} Add a part</button>
      ${j.mot ? `<label class="lab" for="mot">MOT test fee (£, max 54.85)</label><input class="input" id="mot" type="number" inputmode="decimal" step="0.01" min="0" max="54.85" value="${(g.motPrice / 100).toFixed(2)}">`
        : `<div class="two"><div><label class="lab" for="hours">Labour hours</label><input class="input" id="hours" type="number" inputmode="decimal" min="0" step="0.1" value="${j.hours}"></div>
        <div><label class="lab" for="rate">Rate per hour (£)</label><input class="input" id="rate" type="number" inputmode="decimal" min="0" step="1" value="${g.rate / 100}"></div></div>`}
      <p class="lab">Parts quality</p>${chips('parts', ['Genuine', 'OE quality', 'Budget'], parts)}
      <div class="two"><div><label class="lab" for="qWar">Warranty</label><select class="input" id="qWar">${[3, 6, 12, 24].map(m => `<option value="${m}"${m === (old?.warranty || g.warranty) ? ' selected' : ''}>${m} months</option>`).join('')}</select></div>
        <div><label class="lab" for="qTime">Time needed (hours)</label><input class="input" id="qTime" type="number" inputmode="numeric" min="1" max="40" value="${old?.hours || Math.max(1, Math.ceil(j.hours + .5))}"></div></div>
      <label class="lab" for="when">Earliest date</label><input class="input" id="when" type="date" min="${DB.day(0)}" value="${old?.when || (r.date >= DB.day(0) ? r.date : DB.day(1))}">
      <label class="check"><input type="checkbox" id="qCar" ${(old ? old.courtesy : g.courtesy) ? 'checked' : ''}> Courtesy car available</label>
      <label class="lab" for="qMsg">Message to the driver</label><textarea id="qMsg" maxlength="300" placeholder="Say what you’ll check and why they can trust you">${esc(old ? old.message : g.reply)}</textarea>
      <div class="sum" id="sum" aria-live="polite"></div>
      <div class="strength" id="strength"></div>
      <p class="err" id="qErr" role="alert" hidden></p>`,
      foot: '<button type="button" class="btn wide" data-send data-main>Send quote</button>',
      ready: sum, input: sum, change: sum,
      click: t => {
        if (t.dataset.parts) { parts = t.dataset.parts; press('parts', t); }
        if (t.hasAttribute('data-add')) { $('#rows').insertAdjacentHTML('beforeend', rowHTML()); $('#rows .row:last-child input').focus(); sum(); }
        if (t.hasAttribute('data-remove')) { t.closest('.row').remove(); sum(); }
        if (t.hasAttribute('data-send')) {
          const root = $('#sheet .sheet-body');
          const checks = [['#when', v => v >= DB.day(0), 'Choose today or a later date.'], ['#qTime', v => v > 0, 'Enter the time needed.']];
          if (j.mot) checks.unshift(['#mot', v => v > 0 && v <= 54.85, 'The MOT fee must be £54.85 or less.']);
          if (!UI.validate(root, checks, $('#qErr'))) return;
          const q = { id: old?.id || DB.uid('q'), garageId: 'g1', ...read(), when: $('#when').value, warranty: +$('#qWar').value, parts, hours: num($('#qTime').value), courtesy: $('#qCar').checked, message: $('#qMsg').value.trim() };
          DB.sendQuote(id, q);
          UI.close(); UI.toast(`Quote of ${gbp(q.total)} sent. The driver sees every line.`);
        }
      } });
  }

  function thread(id) {
    const r = DB.load().requests.find(x => x.id === id), chat = r.chat.g1 || [];
    UI.show({ title: 'Questions', html: `<h2>${esc(r.customer)}</h2><p class="small">${J[r.job].name} · ${esc(r.car.reg)}</p>
      <div class="chat">${chat.map(m => `<p class="msg ${m.from === 'garage' ? 'me' : ''}">${esc(m.text)}</p>`).join('') || '<p class="small">Ask the driver for anything you need before quoting.</p>'}</div>
      <div class="chips-pick">${['Can you send a photo?', 'When did it start?', 'Can you bring it in for a look?'].map(v => `<button type="button" data-quick="${v}">${v}</button>`).join('')}</div>`,
      foot: '<div class="send"><input class="input" id="msg" maxlength="300" placeholder="Write a message" aria-label="Message"><button type="button" class="btn sm" data-msg data-main>Send</button></div>',
      click: t => {
        const text = t.dataset.quick || (t.hasAttribute('data-msg') ? $('#msg').value.trim() : null);
        if (text === null) return;
        if (!text) return $('#msg').focus();
        DB.ask(id, 'g1', 'garage', text); thread(id);
      } });
  }

  /* ---------- the job, one stage at a time ---------- */
  const photoBtn = (label, kind) => `<label class="upload">${icon('camera')} ${label}<input type="file" accept="image/*" data-photo="${kind}"></label>`;
  const proofBlock = b => `<h3 class="sub">Before and after photos</h3><div class="pair">${['before', 'after'].map(k => `<figure>${b.proof[k] ? `<div class="ph"><img src="${b.proof[k]}" alt="${k} photo"></div>` : ''}${photoBtn(`${b.proof[k] ? 'Change' : 'Add'} ${k} photo`, k)}</figure>`).join('')}</div>`;
  const extrasBlock = b => b.extras.length ? `<h3 class="sub">Extra work</h3>${b.extras.map(e => `<div class="line-item"><span>${esc(e.desc)} · ${gbp(e.price + Math.round(e.price * .2))}</span><span class="pill ${e.status === 'approved' ? '' : e.status === 'pending' ? 'warn' : 'grey'}">${e.status === 'pending' ? 'Waiting for OK' : e.status === 'approved' ? 'Approved' : 'Declined'}</span></div>`).join('')}<p class="card-price">${gbp(DB.bookingTotal(b))} <span class="small">total with approved extras</span></p>` : '';

  function job(id) {
    const b = get(id);
    let extraPhoto = null, fuel = 'Half', method = 'Card at the garage';
    const health = { ...(b.health || {}) };
    const waiting = b.extras.some(e => e.status === 'pending');
    const stage = {
      pending: () => [`<p class="note">${icon('clock')}<span>Confirm the time. Drivers choose garages that answer quickly.</span></p>
        <div class="two"><div><label class="lab" for="jDate">Date</label><input class="input" id="jDate" type="date" min="${DB.day(0)}" value="${b.date}"></div><div><label class="lab" for="jSlot">Time</label><select class="input" id="jSlot">${UI.opts(DB.SLOTS, b.slot)}</select></div></div>`, 'Accept booking'],
      confirmed: () => [`<h3 class="sub">Check the car in</h3><label class="lab" for="miles">Mileage</label><input class="input" id="miles" type="number" inputmode="numeric" min="0" value="${b.car.miles || ''}">
        <p class="lab">Fuel level</p>${chips('fuel', ['Low', 'Quarter', 'Half', 'Full'], fuel)}
        <label class="lab" for="damage">Marks or damage already there</label><input class="input" id="damage" maxlength="120" placeholder="e.g. Scratch on rear bumper">
        <label class="check"><input type="checkbox" id="keys"> I have the keys</label><p class="small">The driver sees this record. It protects you both.</p>`, 'Check car in'],
      checkedin: () => [`<h3 class="sub">Health check</h3><p class="small">Mark each item. The driver sees the result, which builds trust.</p>
        <p><button type="button" class="link" data-allgood>Mark all good</button></p>
        <ul class="rag">${DB.HEALTH.map(k => `<li><span>${k}</span><span role="group" aria-label="${k}">${[['g', 'Good'], ['a', 'Watch'], ['r', 'Fix']].map(([v, n]) => `<button type="button" class="${v}" data-h="${k}" data-v="${v}" aria-pressed="${health[k] === v}">${n}</button>`).join('')}</span></li>`).join('')}</ul>`, 'Share check and start work'],
      repair: () => [`${b.health ? `<h3 class="sub">Health check</h3>${UI.healthHTML(b)}` : ''}${extrasBlock(b)}
        <details class="more"><summary>${icon('plus')} Found something else?</summary>
          <label class="lab" for="xDesc">What is it?</label><input class="input" id="xDesc" maxlength="80" placeholder="e.g. Front tyre is worn">
          <label class="lab" for="xPrice">Price before VAT (£)</label><input class="input" id="xPrice" type="number" inputmode="decimal" min="0" step="0.01">
          <p style="margin:10px 0">${photoBtn('Add a photo', 'extra')}</p><div class="thumbs" id="xThumb"></div>
          <p class="err" id="xErr" role="alert" hidden></p><button type="button" class="btn line wide" data-extra>Ask the driver to approve</button></details>
        ${proofBlock(b)}
        <h3 class="sub">Quality check</h3>${DB.QC.map(v => `<label class="check"><input type="checkbox" value="${v}" data-qc ${b.qc.includes(v) ? 'checked' : ''}> ${v}</label>`).join('')}`, 'Mark ready to collect'],
      ready: () => [`${extrasBlock(b)}${proofBlock(b)}<h3 class="sub">Handover</h3>
        ${b.paid ? `<p class="note ok">${icon('check')}<span>Already paid ${b.paid === 'card' ? 'by demo card' : 'at the garage'}.</span></p>` : `<p class="lab">How did the customer pay ${gbp(DB.bookingTotal(b))}?</p>${chips('pm', ['Card at the garage', 'Cash', 'Bank transfer'], method)}`}
        <label class="check"><input type="checkbox" id="handed"> Keys handed back and work explained</label>`, 'Complete job'],
      done: () => [`${extrasBlock(b)}${proofBlock(b)}<p class="note ok">${icon('check')}<span>Paid ${b.paid === 'card' ? 'by demo card' : 'at the garage'}. No commission taken.</span></p>
        <button type="button" class="btn alt sm" data-inv>${icon('receipt-text')} View invoice</button>`, null],
      cancelled: () => ['', null]
    }[b.status]();

    UI.show({ title: 'Job', html: `<h2>${J[b.job].name} · ${esc(b.customer)}</h2>
      ${APP.summary(b)}${UI.tracker(b)}
      <ul class="summary"><li><span>When</span><b>${UI.niceDate(b.date)}, ${b.slot}</b></li><li><span>How</span><b>${DB.HOW[b.how]}</b></li>${b.courtesy ? '<li><span>Courtesy car</span><b>Asked for</b></li>' : ''}<li><span>Phone</span><b><a href="tel:${esc(b.phone.replace(/\s/g, ''))}">${esc(b.phone)}</a></b></li></ul>
      ${['pending', 'confirmed'].includes(b.status) ? APP.told(b) : ''}
      ${b.issue ? `<div class="extra"><span class="pill red">Problem reported</span><p>“${esc(b.issue.text)}”</p>${b.issue.reply ? `<p class="note"><b>Your reply:</b> ${esc(b.issue.reply)}</p>` : '<div class="send"><input class="input" id="iReply" maxlength="300" placeholder="Reply and offer a time" aria-label="Reply to the problem"><button type="button" class="btn sm" data-issue>Reply</button></div>'}</div>` : ''}
      ${stage[0]}
      <details class="more"><summary>${icon('receipt-text')} Agreed price</summary>${UI.linesHTML({ lines: b.lines, vat: b.vat, total: b.total })}</details>
      ${b.review ? `<h3 class="sub">Review</h3><p class="stars">${UI.stars(b.review.stars)}</p><p>${esc(b.review.text)}</p>` : ''}
      <div class="card-act">
        ${b.status !== 'cancelled' ? `<button type="button" class="btn alt sm" data-msgs>${icon('message-circle')} Message customer</button>` : ''}
        ${['pending', 'confirmed'].includes(b.status) ? '<button type="button" class="link danger" data-cancel>Decline job</button>' : ''}
      </div><p class="err" id="jErr" role="alert" hidden></p>`,
      foot: stage[1] ? `<button type="button" class="btn wide" data-next data-main>${stage[1]}</button>${b.status === 'repair' && waiting ? '<p class="small">Waiting for the driver to answer the extra work</p>' : ''}` : '',
      ready: root => { if (b.status === 'repair') $('#sheet [data-next]').disabled = waiting || $$('[data-qc]:checked', root).length < DB.QC.length; },
      change: async el => {
        if (el.hasAttribute('data-qc')) {
          const done = $$('#sheet [data-qc]:checked').map(i => i.value);
          DB.change(id, 'garage', '', x => { x.qc = done; });
          $('#sheet [data-next]').disabled = waiting || done.length < DB.QC.length;
          return;
        }
        if (!el.dataset.photo) return;
        try {
          const data = await UI.readPhoto(el.files[0]);
          if (el.dataset.photo === 'extra') { extraPhoto = data; $('#xThumb').innerHTML = `<span class="thumb"><img src="${data}" alt="Chosen photo"></span>`; return; }
          if (DB.change(id, 'garage', `added a ${el.dataset.photo} photo.`, x => { x.proof[el.dataset.photo] = data; }) === false) return UI.toast('No space left. Reset the demo to free space.');
          job(id); UI.toast('Photo added. The driver can see it.');
        } catch (err) { UI.toast(err.message); }
      },
      click: t => {
        const fail = msg => { $('#jErr').textContent = msg; $('#jErr').hidden = false; $('#jErr').scrollIntoView({ block: 'nearest' }); };
        if (t.dataset.fuel) { fuel = t.dataset.fuel; press('fuel', t); }
        if (t.dataset.pm) { method = t.dataset.pm; press('pm', t); }
        if (t.dataset.h) { health[t.dataset.h] = t.dataset.v; $$('button', t.parentElement).forEach(x => x.setAttribute('aria-pressed', x === t)); }
        if (t.hasAttribute('data-allgood')) $$('#sheet [data-v=g]').forEach(x => x.click());
        if (t.hasAttribute('data-next')) {
          let patch = {}, next, msg;
          if (b.status === 'pending') {
            const date = $('#jDate').value;
            if (!date || date < DB.day(0)) return fail('Choose today or a later date.');
            next = 'confirmed'; patch = { date, slot: $('#jSlot').value }; msg = 'Accepted. The driver has the time.';
          } else if (b.status === 'confirmed') {
            const miles = +$('#miles').value;
            if (!(miles > 0)) return fail('Enter the mileage.');
            if (!$('#keys').checked) return fail('Tick that you have the keys.');
            next = 'checkedin'; patch = { checkin: { miles, fuel, damage: $('#damage').value.trim(), keys: true } }; msg = 'Checked in. The driver can see the record.';
          } else if (b.status === 'checkedin') {
            if (DB.HEALTH.some(k => !health[k])) return fail('Mark every item, or tap “Mark all good”.');
            next = 'repair'; patch = { health }; msg = 'Health check shared with the driver.';
          } else if (b.status === 'repair') { next = 'ready'; msg = 'The driver has been told it’s ready.'; }
          else if (b.status === 'ready') {
            if (!$('#handed').checked) return fail('Tick that the keys are back with the customer.');
            next = 'done'; patch = { paid: b.paid || 'garage', method: b.paid ? b.method : method }; msg = 'Job complete. Invoice and warranty created.';
          }
          DB.setStatus(id, next, patch); job(id); UI.toast(msg);
        }
        if (t.hasAttribute('data-extra')) {
          const root = $('#sheet .sheet-body');
          if (!UI.validate(root, [['#xDesc', v => v.trim().length > 2, 'Say what needs doing.'], ['#xPrice', v => v > 0, 'Enter the price.']], $('#xErr'))) return;
          const e = { id: DB.uid('e'), desc: $('#xDesc').value.trim(), price: Math.round(num($('#xPrice').value) * 100), photo: extraPhoto, status: 'pending' };
          DB.change(id, 'garage', 'needs your OK for extra work.', x => { x.extras.push(e); });
          job(id); UI.toast('Sent to the driver to approve.');
        }
        if (t.hasAttribute('data-issue')) {
          const reply = $('#iReply').value.trim();
          if (!reply) return $('#iReply').focus();
          DB.change(id, 'garage', 'replied about your problem.', x => { x.issue.reply = reply; x.issue.status = 'answered'; });
          job(id);
        }
        if (t.hasAttribute('data-msgs')) APP.chat(id, 'garage', () => job(id));
        if (t.hasAttribute('data-inv')) UI.invoice(get(id));
        if (t.hasAttribute('data-cancel')) UI.confirm('Decline this job?', 'The driver will see it as cancelled.', 'Decline', () => DB.setStatus(id, 'cancelled'));
      } });
  }

  const reqCard = r => {
    const q = quoted(r), asked = r.chat.g1?.length || 0;
    return `<article class="card">
      <div class="card-top"><div><h3>${J[r.job].name} · ${esc(r.car.make)} ${esc(r.car.model)}</h3><p class="small">${esc(r.customer)} · ${esc(r.car.reg)} · wants ${UI.niceDate(r.date)}</p></div>${q ? '<span class="pill">Quoted</span>' : '<span class="pill warn">New</span>'}</div>
      ${r.symptom ? `<p class="tagline">${icon('circle-exclamation-point')}${esc(r.symptom.name)} · ${esc(r.symptom.answer || '')}</p>` : ''}
      ${r.note ? `<p class="said">“${esc(r.note)}”</p>` : ''}
      <ul class="facts"><li>${icon(r.how === 'collect' ? 'truck' : r.how === 'wait' ? 'timer' : 'key-round')}${DB.HOW[r.how]}</li>${r.photos.length ? `<li>${icon('camera')}${plural(r.photos.length, 'photo')}</li>` : ''}</ul>
      ${q ? `<p class="card-price">${gbp(q.total)}</p>` : ''}
      <div class="card-act"><button type="button" class="btn sm" data-quote="${r.id}">${q ? 'Edit quote' : 'Build quote'}</button><button type="button" class="btn alt sm" data-thread="${r.id}">${icon('message-circle')} ${asked ? `Messages (${asked})` : 'Ask'}</button>${q ? '' : `<button type="button" class="btn alt sm" data-skip="${r.id}">Skip</button>`}</div></article>`;
  };
  const ACTION = { pending: 'Accept booking', confirmed: 'Check car in', checkedin: 'Do health check', repair: 'Update the job', ready: 'Hand over', done: 'View job', cancelled: 'View' };
  const jobCard = b => `<article class="card">
    <div class="card-top"><div><h3>${J[b.job].name} · ${esc(b.car.make)} ${esc(b.car.model)}</h3><p class="small">${esc(b.customer)} · ${esc(b.car.reg)} · ${UI.niceDate(b.date)}, ${b.slot}</p></div>${UI.pill(b.status, true)}</div>
    ${b.status === 'cancelled' ? '' : UI.tracker(b)}
    <p class="card-price">${gbp(DB.bookingTotal(b))} <span class="small">${b.paid ? 'paid' : ''}</span></p>
    ${b.extras.some(e => e.status === 'pending') ? '<p class="small">Extra work is waiting for the driver</p>' : ''}
    ${b.issue && !b.issue.reply ? '<p class="small"><span class="pill red">Problem reported</span></p>' : ''}
    <div class="card-act"><button type="button" class="btn sm" data-job="${b.id}">${ACTION[b.status]}</button></div></article>`;

  function common(t) {
    if (t.dataset.quote) quoteForm(t.dataset.quote);
    if (t.dataset.job) job(t.dataset.job);
    if (t.dataset.thread) thread(t.dataset.thread);
    if (t.dataset.stage) { filter = t.dataset.stage; location.hash = 'jobs'; }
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
  const strength = g => {
    const items = [['Garage photo', !!g.photo], ['About text', g.about.length > 40], ['Opening hours', !!g.hours.week], ['Warranty of 12 months', g.warranty >= 12], ['Insured and qualified', g.creds.includes('insured') && g.creds.includes('qualified')], ['At least 4 services', g.services.length >= 4]];
    return { items, pct: Math.round(items.filter(i => i[1]).length / items.length * 100) };
  };
  const STAGE_BOXES = [['pending', 'To accept', 'bell'], ['confirmed', 'Booked in', 'calendar'], ['checkedin', 'To inspect', 'search'], ['repair', 'In repair', 'wrench'], ['ready', 'To collect', 'key-round']];

  APP.start({
    role: 'garage',
    who: () => DB.load().garage.name,
    badges: () => ({ requests: inbox().filter(r => !quoted(r)).length, jobs: bookings().filter(b => b.status === 'pending' || (b.issue && !b.issue.reply)).length }),
    views: {
      home: {
        html: () => {
          const all = bookings(), today = DB.day(0), g = DB.load().garage;
          const earned = all.filter(b => b.status === 'done').reduce((s, b) => s + DB.bookingTotal(b), 0);
          const open = all.filter(b => ACTIVE.includes(b.status)).sort((a, b) => a.date.localeCompare(b.date));
          const newReq = inbox().filter(r => !quoted(r)), p = strength(g), rs = DB.reviewsFor('g1');
          return `<div class="hello"><div><h1>Hi ${esc(g.owner.split(' ')[0])}</h1><p>${plural(open.filter(b => b.date === today).length, 'job')} today · ${plural(newReq.length, 'new request')}</p><a class="btn light" href="#requests">See new requests</a></div>
            <figure class="ph"><img src="${DB.img('1663909315327-8796bb927cfb', 640, 420)}" alt="Handing back a car key"></figure></div>
            ${all.filter(b => b.issue && !b.issue.reply).map(b => `<div class="card boost"><div class="card-top"><div><h3>${esc(b.customer)} reported a problem</h3><p class="small">Reply today and offer a time. It protects your rating.</p></div><span class="pill red">Reply now</span></div><div class="card-act"><button type="button" class="btn sm" data-job="${b.id}">Open the job</button></div></div>`).join('')}
            <h2>Your workshop now</h2><ul class="stages">${STAGE_BOXES.map(([k, n, i]) => `<li><button type="button" data-stage="${k}">${icon(i)}<b>${all.filter(b => b.status === k).length}</b><span>${n}</span></button></li>`).join('')}</ul>
            <h2>Schedule</h2>${open.length ? `<div class="list">${open.map(b => `<button type="button" class="list-row" data-job="${b.id}"><span class="when">${UI.niceDate(b.date)}</span><span><b>${J[b.job].name}</b><span class="small">${esc(b.customer)} · ${esc(b.car.reg)}</span></span>${UI.pill(b.status, true)}</button>`).join('')}</div>` : APP.empty('No jobs booked yet.', '', 'calendar')}
            ${newReq.length ? `<h2>New requests</h2><div class="cards">${newReq.slice(0, 3).map(reqCard).join('')}</div>` : ''}
            <h2>Your numbers</h2>
            <dl class="stats">${APP.stat('inbox', 'New requests', newReq.length)}${APP.stat('trending-up', 'Completed work', gbp(earned))}${APP.stat('star', 'Rating', rs.length ? DB.garageInfo('g1').rating : 'New')}${APP.stat('pound-sterling', 'Commission', '£0')}</dl>
            ${p.pct < 100 ? `<div class="card boost"><div class="card-top"><div><h3>Win more work</h3><p class="small">Your profile is ${p.pct}% complete</p></div>${icon('sparkles', 'big')}</div><div class="gauge"><i style="width:${p.pct}%"></i></div><ul class="ticked">${p.items.filter(i => !i[1]).map(i => `<li class="off">${icon('plus')}${i[0]}</li>`).join('')}</ul><div class="card-act"><a class="btn sm" href="#profile">Finish profile</a></div></div>` : ''}`;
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
          const tabs = [['active', 'All active'], ...STAGE_BOXES.map(s => [s[0], s[1]]), ['done', 'Completed'], ['cancelled', 'Cancelled']];
          const list = bookings().filter(b => filter === 'active' ? ACTIVE.includes(b.status) || (b.issue && !b.issue.reply) : b.status === filter).sort((a, b) => !!(b.issue && !b.issue.reply) - !!(a.issue && !a.issue.reply));
          return `<div class="head"><h1>Jobs</h1></div>
            <div class="chips-pick scroll">${tabs.map(([k, n]) => `<button type="button" data-filter="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div>
            ${list.length ? `<div class="cards">${list.map(jobCard).join('')}</div>` : APP.empty('Nothing here yet.', '', 'wrench')}`;
        },
        click: t => { if (t.dataset.filter) { filter = t.dataset.filter; dispatchEvent(new Event('db')); } else common(t); }
      },
      customers: {
        html: () => `<div class="head"><h1>Customers</h1></div><p class="small">Your customers stay yours.</p>
          ${customers().length ? `<div class="cards">${customers().map(c => `<article class="card"><h3>${esc(c.name)}</h3><p class="small">${[...c.cars].map(esc).join(', ')}</p><p class="small">${plural(c.jobs, 'job')} · ${gbp(c.spent)} completed</p><div class="card-act"><a class="btn sm" href="tel:${esc(c.phone.replace(/\s/g, ''))}">${icon('phone')} Call</a><button type="button" class="btn alt sm" data-msg="${c.last}">${icon('message-circle')} Message</button></div></article>`).join('')}</div>` : APP.empty('Customers appear after your first booking.', '', 'users')}
          <h2>Reviews</h2>
          ${DB.reviewsFor('g1').length ? `<div class="cards">${DB.reviewsFor('g1').map(r => `<article class="card"><p class="stars">${UI.stars(r.stars)}</p><p>${esc(r.text)}</p><p class="small">${esc(r.who)} · ${J[r.job].name}</p>
            ${r.reply ? `<p class="note"><b>Your reply:</b> ${esc(r.reply)}</p>` : `<form data-reply="${r.bookingId}" class="send"><input class="input" maxlength="300" placeholder="Write a reply" aria-label="Reply"><button type="submit" class="btn sm">Reply</button></form>`}</article>`).join('')}</div>` : APP.empty('No reviews yet.', '', 'star')}`,
        click: t => { if (t.dataset.msg) APP.chat(t.dataset.msg, 'garage'); },
        submit: form => {
          const input = $('input', form), text = input.value.trim();
          if (!text) return input.focus();
          input.blur();
          DB.change(form.dataset.reply, 'garage', 'replied to your review.', b => { b.review.reply = text; });
          UI.toast('Reply posted on your page.');
        }
      },
      profile: {
        html: () => {
          const g = DB.load().garage, p = strength(g), ok = DB.load().verified.g1;
          const f = (id, label, v, extra = '') => `<label class="lab" for="${id}">${label}</label><input class="input" id="${id}" value="${esc(v)}" ${extra}>`;
          return `<div class="head"><h1>My garage</h1><a class="btn line sm" href="/garages?id=g1">${icon('eye')} Public page</a></div>
          <form class="panel-card" novalidate>
            <p class="note ${ok ? 'ok' : ''}">${icon(ok ? 'badge-check' : 'clock')}<span>${ok ? 'Verified (example). Drivers see a tick next to your name.' : 'Waiting for checks. You can still quote.'} Profile ${p.pct}% complete.</span></p>
            <figure class="ph cover"><img id="coverImg" src="${g.photo || DB.img(DB.PHOTO.g1, 900, 420)}" alt="Garage photo"></figure>
            <p style="margin-top:10px"><label class="upload">${icon('image-plus')} Change garage photo<input type="file" accept="image/*" data-cover></label></p>
            <h3 class="sub">Basics</h3>
            ${f('gName', 'Garage name', g.name, 'maxlength="60" autocomplete="organization"')}
            ${f('gOwner', 'Your name', g.owner, 'maxlength="60" autocomplete="name"')}
            ${f('gEmail', 'Email', g.email, 'type="email" maxlength="80"')}
            ${f('gPhone', 'Phone', g.phone, 'type="tel" maxlength="16"')}
            ${f('gAddress', 'Address', g.address, 'maxlength="100"')}
            <div class="two"><div>${f('gArea', 'Area', g.area, 'maxlength="40"')}</div><div>${f('gPost', 'Postcode', g.postcode, 'maxlength="8"')}</div>
            <div>${f('gRate', 'Labour per hour (£)', g.rate / 100, 'type="number" inputmode="decimal" min="1"')}</div><div>${f('gMot', 'MOT price (£)', (g.motPrice / 100).toFixed(2), 'type="number" inputmode="decimal" step="0.01"')}</div></div>
            <h3 class="sub">Why drivers can trust you</h3>
            <div class="two"><div>${f('gYears', 'Years trading', g.years, 'type="number" inputmode="numeric" min="0"')}</div><div>${f('gTechs', 'Technicians', g.techs, 'type="number" inputmode="numeric" min="1"')}</div></div>
            <label class="lab" for="gWar">Standard warranty</label><select class="input" id="gWar">${[3, 6, 12, 24].map(m => `<option value="${m}"${m === g.warranty ? ' selected' : ''}>${m} months</option>`).join('')}</select>
            <div class="checks" id="creds">${Object.entries(DB.CREDS).map(([k, n]) => `<label class="check"><input type="checkbox" value="${k}" ${g.creds.includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
            <label class="check"><input type="checkbox" id="gCourtesy" ${g.courtesy ? 'checked' : ''}> We have a courtesy car</label>
            <label class="check"><input type="checkbox" id="gCollect" ${g.collect ? 'checked' : ''}> We can collect and return cars</label>
            <label class="lab" for="gAbout">About your garage</label><textarea id="gAbout" maxlength="400">${esc(g.about)}</textarea>
            <label class="lab" for="gReply">Message added to new quotes</label><textarea id="gReply" maxlength="300">${esc(g.reply)}</textarea>
            <h3 class="sub">Opening hours</h3>
            ${f('hWeek', 'Monday to Friday', g.hours.week, 'maxlength="30"')}
            <div class="two"><div>${f('hSat', 'Saturday', g.hours.sat, 'maxlength="30"')}</div><div>${f('hSun', 'Sunday', g.hours.sun, 'maxlength="30"')}</div></div>
            <h3 class="sub">Services</h3><div class="checks" id="services">${SERVICES.map(n => `<label class="check"><input type="checkbox" value="${n}" ${g.services.includes(n) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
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
          const ticked = id => $$(`#${id} input:checked`, form).map(i => i.value);
          const services = ticked('services');
          if (!UI.validate(form, [['#gName', v => v.trim().length > 1, 'Enter your garage name.'], ['#gOwner', v => v.trim().length > 1, 'Enter your name.'], ['#gEmail', DB.validEmail, 'Enter a valid email address.'], ['#gPhone', DB.validPhone, 'Enter a UK phone number.'], ['#gPost', DB.validPostcode, 'Enter a postcode.'], ['#gRate', v => v > 0, 'Enter your labour rate.'], ['#gMot', v => v > 0 && v <= 54.85, 'The MOT price must be £54.85 or less.'], ['#gTechs', v => v >= 1, 'Enter how many technicians you have.']], $('#gErr', form))) return;
          if (!services.length) { $('#gErr', form).textContent = 'Tick at least one service.'; $('#gErr', form).hidden = false; return; }
          const v = id => $(id, form).value.trim();
          document.activeElement.blur();
          DB.update(db => { Object.assign(db.garage, { name: v('#gName'), owner: v('#gOwner'), email: v('#gEmail'), phone: v('#gPhone'), address: v('#gAddress'), area: v('#gArea'), postcode: v('#gPost').toUpperCase(), rate: Math.round(num(v('#gRate')) * 100), motPrice: Math.round(num(v('#gMot')) * 100), years: num(v('#gYears')), techs: num(v('#gTechs')), warranty: +v('#gWar'), creds: ticked('creds'), courtesy: $('#gCourtesy', form).checked, collect: $('#gCollect', form).checked, about: v('#gAbout'), reply: v('#gReply'), hours: { week: v('#hWeek'), sat: v('#hSat'), sun: v('#hSun') }, services }); });
          UI.toast('Saved. Your public page is updated.');
        }
      }
    }
  });
})();
