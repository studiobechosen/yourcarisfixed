/* Garage dashboard demo. Example data only. Nothing is uploaded, sent or stored. */
(() => {
  const { $, $$, gbp, esc, count } = YCF;

  const requests = [
    { id: 1, job: 'Front brakes', car: 'BMW 320d 2017', reg: 'BD17 XMP', miles: 1.2, note: 'Squeaking when I brake', hours: 1.4, rate: 60, parts: [['Brake discs (pair)', 86.4], ['Brake pads (set)', 38.2], ['Wear sensor', 12.5]] },
    { id: 2, job: 'Service', car: 'Ford Fiesta 2019', reg: 'FY19 XMP', miles: 2.1, note: 'Due this month', hours: 1.5, rate: 60, parts: [['Engine oil', 42.5], ['Oil filter', 9.9], ['Air filter', 16.8]] },
    { id: 3, job: 'Battery', car: 'VW Golf 2016', reg: 'VG16 XMP', miles: 0.8, note: 'Slow to start in the morning', hours: .5, rate: 60, parts: [['Battery', 114]] }
  ];
  const bookings = [
    { job: 'Clutch', car: 'Audi A3 2018', when: 'Today, 9:00am', total: 61560 },
    { job: 'Diagnostics', car: 'Toyota Yaris Hybrid 2020', when: 'Friday, 2:00pm', total: 7200 }
  ];
  let current = null;

  const tabs = $$('[role=tab]');
  const panel = id => $('#p-' + id);

  function show(id, focus) {
    tabs.forEach(t => {
      const on = t.id === 't-' + id;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
      panel(t.id.slice(2)).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.id.slice(2)));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) show(tabs[(i + d + tabs.length) % tabs.length].id.slice(2), true);
    });
  });

  function stats() {
    $('#sNew').textContent = requests.filter(r => !r.sent).length;
    $('#sBooked').textContent = bookings.length;
    count($('#sValue'), bookings.reduce((s, b) => s + b.total, 0), p => '£' + Math.round(p / 100).toLocaleString('en-GB'));
  }

  function drawRequests() {
    panel('req').innerHTML = requests.map(r => `<div class="req">
      <div><b>${r.job} · ${r.car}</b><span class="small">${r.miles} miles away · “${r.note}”</span></div>
      ${r.sent ? '<span class="pill">Quote sent</span>' : `<button type="button" class="btn sm" data-quote="${r.id}">Quote</button>`}</div>`).join('');
  }

  const rowHTML = (n = '', p = '') => `<div class="row">
    <input class="input" aria-label="Part name" placeholder="Part name" value="${esc(n)}" data-name>
    <input class="input" aria-label="Part price in pounds" type="number" inputmode="decimal" min="0" step="0.01" placeholder="£" value="${p === '' ? '' : (+p).toFixed(2)}" data-price>
    <button type="button" class="round" aria-label="Remove part" data-remove>×</button></div>`;

  const num = el => Math.max(0, parseFloat(el.value) || 0);
  function totals() {
    const el = panel('quote');
    const parts = $$('[data-price]', el).reduce((s, i) => s + Math.round(num(i) * 100), 0);
    const labour = Math.round(num($('#hours')) * num($('#rate')) * 100);
    const vat = Math.round((parts + labour) * .2);
    return { parts, labour, vat, total: parts + labour + vat };
  }
  function sum() {
    const t = totals();
    $('#sum').innerHTML = `<li><span>Parts</span><span>${gbp(t.parts)}</span></li>
      <li><span>Labour ${num($('#hours'))} hrs × £${num($('#rate'))}</span><span>${gbp(t.labour)}</span></li>
      <li class="vat"><span>VAT 20%</span><span>${gbp(t.vat)}</span></li>
      <li class="total"><span>Total</span><span>${gbp(t.total)}</span></li>`;
    $('#send').disabled = !t.total;
  }

  function drawQuote() {
    const el = panel('quote');
    if (!current) { el.innerHTML = '<p class="empty">Choose a request to build a quote.</p>'; return; }
    el.innerHTML = `<div class="carbox" style="margin-top:0"><span class="reg">${current.reg}</span><div><b>${current.car}</b><span class="small">${current.job} · details filled from the reg</span></div></div>
      <div id="rows">${current.parts.map(p => rowHTML(...p)).join('')}</div>
      <button type="button" class="link" data-add>+ Add a part</button>
      <div class="two"><div><label class="lab" for="hours">Labour hours</label><input class="input" id="hours" type="number" inputmode="decimal" min="0" step="0.1" value="${current.hours}"></div>
      <div><label class="lab" for="rate">Rate per hour (£)</label><input class="input" id="rate" type="number" inputmode="decimal" min="0" step="1" value="${current.rate}"></div></div>
      <ul class="lines sum" id="sum" aria-live="polite"></ul>
      <button type="button" class="btn wide" id="send">Send quote</button>`;
    sum();
  }

  function drawBookings() {
    panel('book').innerHTML = bookings.map((b, i) => `<div class="req">
      <div><b>${b.job} · ${b.car}</b><span class="small">${b.when} · ${gbp(b.total)}</span></div>
      <label class="upload">Add proof photo<input type="file" accept="image/*" data-proof="${i}"></label>
      <div class="thumbs">${(b.photos || []).map(u => `<img src="${u}" alt="Proof photo preview">`).join('')}</div>
      ${b.photos?.length ? '<p class="small">Preview only. The photo stays on your device.</p>' : ''}</div>`).join('');
  }

  let toastTimer;
  function toast(msg) {
    const t = $('.toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  const dash = $('.dash');
  dash.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.quote) { current = requests.find(r => r.id === +b.dataset.quote); drawQuote(); show('quote', true); }
    if (b.hasAttribute('data-add')) { $('#rows').insertAdjacentHTML('beforeend', rowHTML()); $('#rows .row:last-child input').focus(); }
    if (b.hasAttribute('data-remove')) { b.closest('.row').remove(); sum(); }
    if (b.id === 'send') {
      const { total } = totals(), job = current;
      b.classList.add('busy');
      setTimeout(() => {
        job.sent = true; current = null;
        drawRequests(); drawQuote(); stats(); show('req');
        toast(`Example quote of ${gbp(total)} sent. The driver sees every line.`);
        // Show the other half of the story: the driver books it
        setTimeout(() => {
          bookings.push({ job: job.job, car: job.car, when: 'Tomorrow, 8:30am', total });
          drawBookings(); stats();
          toast(`Booked (example): ${job.job}, ${job.car}. See Bookings.`);
        }, 2600);
      }, 650);
    }
  });
  dash.addEventListener('input', e => { if (e.target.closest('#p-quote')) sum(); });
  dash.addEventListener('change', e => {
    const i = e.target.dataset.proof, file = e.target.files?.[0];
    if (i === undefined || !file || !file.type.startsWith('image/')) return;
    (bookings[i].photos ||= []).push(URL.createObjectURL(file));
    drawBookings();
  });

  drawRequests(); drawQuote(); drawBookings(); stats();

  const form = $('#joinForm'), done = $('#joinDone');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const checks = [
      ['#gName', v => v.trim().length > 1, 'Enter your garage name.'],
      ['#gPost', v => /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(v.trim()), 'Enter a full postcode, for example B75 7BU.'],
      ['#gPhone', v => /^(\+44|0)7\d{9}$/.test(v.replace(/[\s()-]/g, '')), 'Enter a UK mobile number, starting 07.']
    ];
    $$('.input', form).forEach(i => i.removeAttribute('aria-invalid'));
    const bad = checks.find(([s, ok]) => !ok($(s).value));
    $('#joinErr').hidden = !bad;
    if (bad) { $('#joinErr').textContent = bad[2]; $(bad[0]).setAttribute('aria-invalid', 'true'); $(bad[0]).focus(); return; }
    $('#joinName').textContent = $('#gName').value.trim();
    form.hidden = true; done.hidden = false; done.focus();
  });
  $('#joinAgain').addEventListener('click', () => { form.reset(); form.hidden = false; done.hidden = true; $('#gName').focus(); });
})();
