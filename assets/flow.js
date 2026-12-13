/* The driver's request: car → job → quotes → book. Used on the home page and in the driver dashboard. */
window.FLOW = (() => {
  const { $, $$, gbp, esc } = YCF;
  const s = {};

  const jobTiles = sel => Object.entries(DB.JOBS).map(([k, j]) =>
    `<li><button type="button" class="tile" data-job="${k}" aria-pressed="${sel === k}"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-${k}"/></svg>${j.name}</button></li>`).join('');

  function open(preset = {}) {
    const me = DB.load().driver;
    Object.assign(s, { reg: '', postcode: DB.session.get() === 'driver' ? me.postcode : '', job: null, mobile: false, note: '', date: DB.day(2), car: null, requestId: null }, preset);
    if (s.car || (DB.validReg(s.reg) && DB.validPostcode(s.postcode))) { s.car ||= DB.lookup(s.reg); car(); } else details();
  }

  function details() {
    UI.show({ title: 'Step 1 of 3 · Your car', progress: 30, html: `<h2>Which car is it?</h2>
      <p class="small">Free for drivers. No card needed.</p>
      <label class="lab" for="fReg">Number plate</label>
      <div class="field plate" style="margin:0"><span class="dot"><span class="gb">UK</span></span><input id="fReg" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="Enter your reg" value="${esc(s.reg)}"></div>
      <label class="lab" for="fPost">Postcode</label>
      <input class="input" id="fPost" autocomplete="postal-code" maxlength="8" placeholder="e.g. B75 7BU" value="${esc(s.postcode)}">
      <p class="err" id="fErr" role="alert" hidden style="margin-top:12px"></p>
      <p style="margin-top:8px"><button type="button" class="link" data-example>Use an example car</button></p>`,
      foot: '<button type="button" class="btn wide" data-next data-main>See my car</button>',
      click: t => {
        if (t.hasAttribute('data-example')) { $('#fReg').value = 'BD17 XMP'; $('#fPost').value = 'B75 7BU'; }
        if (t.hasAttribute('data-next')) {
          const root = $('#sheet .sheet-body');
          if (!UI.validate(root, [['#fReg', DB.validReg, 'Enter your number plate, for example BD17 XMP.'], ['#fPost', DB.validPostcode, 'Enter your postcode, for example B75 7BU.']], $('#fErr'))) return;
          s.reg = DB.prettyReg($('#fReg').value); s.postcode = $('#fPost').value.trim().toUpperCase();
          s.car = DB.lookup(s.reg);
          car();
        }
      } });
  }

  const carBox = c => `<span class="reg">${esc(c.reg)}</span><div><b>${esc(UI.carName(c))}</b><span class="small">${c.colour} · ${c.fuel}</span></div>`;

  function car() {
    const c = s.car, due = UI.daysTo(c.mot);
    UI.show({ title: 'Step 2 of 3 · The job', progress: 62, back: details, html: `<h2>What does it need?</h2>
      <div class="carbox">${carBox(c)}<button type="button" class="link" data-edit aria-expanded="false">Change</button></div>
      ${c.known ? '' : '<p class="note">Demo details: we can’t look up real plates yet. Tap <b>Change</b> to set your make and model.</p>'}
      <div class="caredit" hidden>
        <div class="two"><div><label class="lab" for="cMake">Make</label><select class="input" id="cMake">${UI.opts(DB.MAKES, c.make)}</select></div>
        <div><label class="lab" for="cModel">Model</label><input class="input" id="cModel" maxlength="30" value="${esc(c.model)}"></div>
        <div><label class="lab" for="cYear">Year</label><input class="input" id="cYear" type="number" inputmode="numeric" min="1970" max="2027" value="${c.year}"></div>
        <div><label class="lab" for="cFuel">Fuel</label><select class="input" id="cFuel">${UI.opts(DB.FUELS, c.fuel)}</select></div></div>
      </div>
      <p class="note ok">MOT ${due >= 0 ? `due in <b>${due} days</b>` : '<b>has run out</b>'} · Health score <b>${c.score}/100</b> <span class="eg">Example</span></p>
      ${s.postcode && !DB.inArea(s.postcode) ? '<p class="note">We’re starting in Sutton Coldfield and North Birmingham. You can still try the demo.</p>' : ''}
      <ul class="tiles">${jobTiles(s.job)}</ul>
      <label class="lab">Where should the work happen?</label>
      <div class="seg"><button type="button" data-where="garage" aria-pressed="${!s.mobile}">At a garage</button><button type="button" data-where="mobile" aria-pressed="${s.mobile}">Mobile mechanic</button></div>
      <label class="lab" for="fDate">Preferred date</label><input class="input" id="fDate" type="date" min="${DB.day(0)}" value="${s.date}">
      <label class="lab" for="fNote">Anything else? (optional)</label>
      <textarea id="fNote" maxlength="300" placeholder="e.g. Squeaking noise when I brake">${esc(s.note)}</textarea>`,
      foot: `<button type="button" class="btn wide" data-send data-main ${s.job ? '' : 'disabled'}>Get quotes</button><p class="small">Price before you commit</p>`,
      input: el => {
        if (el.id === 'fNote') s.note = el.value;
        if (el.id === 'fDate') s.date = el.value;
        if (el.closest('.caredit')) {
          s.car = { ...s.car, make: $('#cMake').value, model: $('#cModel').value.trim() || 'Car', year: +$('#cYear').value || s.car.year, fuel: $('#cFuel').value };
          $('#sheet .carbox div').innerHTML = `<b>${esc(UI.carName(s.car))}</b><span class="small">${s.car.colour} · ${s.car.fuel}</span>`;
        }
      },
      click: t => {
        const root = $('#sheet');
        if (t.hasAttribute('data-edit')) {
          const box = $('.caredit', root);
          box.hidden = !box.hidden;
          t.setAttribute('aria-expanded', !box.hidden);
          t.textContent = box.hidden ? 'Change' : 'Done';
        }
        if (t.dataset.job) {
          s.job = t.dataset.job;
          $$('[data-job]', root).forEach(b => b.setAttribute('aria-pressed', b === t));
          $('[data-send]', root).disabled = false;
        }
        if (t.dataset.where) {
          s.mobile = t.dataset.where === 'mobile';
          $$('[data-where]', root).forEach(b => b.setAttribute('aria-pressed', b === t));
        }
        if (t.hasAttribute('data-send') && s.job) {
          const { known, ...c2 } = s.car;
          s.requestId = DB.createRequest({ car: c2, job: s.job, note: s.note, mobile: s.mobile, postcode: s.postcode, date: s.date || DB.day(2) });
          wait();
        }
      } });
  }

  function wait() {
    UI.show({ title: 'Step 3 of 3 · Quotes', progress: 90, html: '<h2>Finding quotes…</h2><div class="quotes"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>' });
    const id = s.requestId;
    setTimeout(() => { if ($('#sheet').open && s.requestId === id) quotes(id); }, 1000);
  }

  function quotes(requestId) {
    s.requestId = requestId;
    const r = DB.load().requests.find(x => x.id === requestId);
    if (!r) return UI.close();
    const j = DB.JOBS[r.job];
    const list = [...r.quotes].sort((a, b) => a.total - b.total);
    const avg = list.length ? Math.round(list.reduce((t, q) => t + q.total, 0) / list.length * 1.04) : 0;
    const waiting = !r.declined && !r.mobile && !list.some(q => q.garageId === 'g1');
    const home = DB.garageInfo('g1');
    UI.show({ title: 'Step 3 of 3 · Quotes', progress: 100, html: `<h2>${list.length} quote${list.length === 1 ? '' : 's'} for ${r.job === 'mot' ? 'your MOT' : j.name.toLowerCase()}</h2>
      <p class="small">Example quotes. Live garages usually reply in about 2 hours.</p>
      ${j.note ? `<p class="note">${j.note}</p>` : ''}
      <div class="quotes">
      ${waiting ? `<article class="q wait"><div class="q-top"><div><h3>${esc(home.name)}</h3><p class="meta">Your request is now in this garage’s dashboard</p></div><span class="pill warn">Waiting</span></div>
        <div class="q-act"><button type="button" class="btn alt sm" data-auto>Reply now (demo)</button></div></article>` : ''}
      ${list.map((q, i) => { const g = DB.garageInfo(q.garageId); return `
        <article class="q${i ? '' : ' best'}" style="animation-delay:${i * 90}ms">
          ${i ? '' : '<span class="pill">Lowest price</span>'}
          <div class="q-top"><div><h3>${esc(g.name)}</h3><p class="meta">★ ${g.rating || 'New'} (${g.reviews} review${g.reviews === 1 ? '' : 's'}) · ${g.miles} miles<br>${UI.niceDate(q.when)}</p></div><div class="q-price">${gbp(q.total)}</div></div>
          ${UI.meterHTML(q.total, avg)}
          <div class="q-detail" id="qd${i}" hidden>${UI.linesHTML(q)}</div>
          <div class="q-act"><button type="button" class="btn alt sm" data-detail="qd${i}" aria-expanded="false">See every line</button><button type="button" class="btn sm" data-book="${q.id}">Book</button></div>
        </article>`; }).join('')}</div>`,
      click: t => {
        if (t.hasAttribute('data-auto')) {
          DB.update(db => { db.requests.find(x => x.id === requestId).quotes.push(DB.autoQuote(r.job, 'g1')); });
          quotes(requestId);
        }
        if (t.dataset.detail) {
          const d = $('#' + t.dataset.detail);
          d.hidden = !d.hidden;
          t.setAttribute('aria-expanded', !d.hidden);
          t.textContent = d.hidden ? 'See every line' : 'Hide lines';
        }
        if (t.dataset.book) confirmStep(requestId, t.dataset.book);
      } });
  }

  function confirmStep(requestId, quoteId) {
    const db = DB.load(), r = db.requests.find(x => x.id === requestId), q = r.quotes.find(x => x.id === quoteId);
    const g = DB.garageInfo(q.garageId), me = db.driver;
    UI.show({ title: 'Book this quote', progress: 100, back: () => quotes(requestId), html: `<h2>Check and book</h2>
      <div class="carbox">${carBox(r.car)}</div>
      <p><b>${esc(g.name)}</b> · ${DB.JOBS[r.job].name}</p>
      ${UI.linesHTML(q)}
      <label class="lab" for="bName">Your name</label><input class="input" id="bName" autocomplete="name" maxlength="60" value="${esc(me.name)}">
      <label class="lab" for="bPhone">Mobile number</label><input class="input" id="bPhone" type="tel" autocomplete="tel" maxlength="16" value="${esc(me.phone)}">
      <label class="lab" for="bDate">Date</label><input class="input" id="bDate" type="date" min="${DB.day(0)}" value="${q.when}">
      <p class="err" id="bErr" role="alert" hidden style="margin-top:12px"></p>
      <p class="note">Demo booking. Nothing is sent and you pay nothing now.</p>`,
      foot: '<button type="button" class="btn wide" data-confirm data-main>Confirm booking</button><p class="small">Free to cancel before work starts</p>',
      click: t => {
        if (!t.hasAttribute('data-confirm')) return;
        const root = $('#sheet .sheet-body');
        if (!UI.validate(root, [['#bName', v => v.trim().length > 1, 'Enter your name.'], ['#bPhone', DB.validPhone, 'Enter a UK phone number, for example 07700 900123.'], ['#bDate', v => v >= DB.day(0), 'Choose today or a later date.']], $('#bErr'))) return;
        const name = $('#bName').value.trim(), phone = $('#bPhone').value.trim(), date = $('#bDate').value;
        DB.update(d => { d.driver.name = name; d.driver.phone = phone; const rr = d.requests.find(x => x.id === requestId); rr.customer = name; rr.phone = phone; });
        const id = DB.book(requestId, quoteId, { date });
        if (id) done(id);
      } });
  }

  function done(id) {
    const b = DB.load().bookings.find(x => x.id === id), g = DB.garageInfo(b.garageId);
    UI.show({ title: 'Booked', html: `<div class="tick pop" aria-hidden="true"></div><h2>Booked (demo)</h2>
      <p><b>${esc(g.name)}</b> · ${UI.niceDate(b.date)}</p>
      <p class="small">${DB.JOBS[b.job].name} · ${esc(UI.carName(b.car))} · ${gbp(b.total)}</p>
      <ol class="track"><li class="done"><div><b>Request sent</b></div></li><li class="now"><div><b>Garage confirms</b><span class="small">Within 2 hours on the live service</span></div></li><li><div><b>Work done, with photo proof</b></div></li></ol>`,
      foot: '<button type="button" class="btn wide" data-dash data-main>Open my dashboard</button>',
      click: t => {
        if (!t.hasAttribute('data-dash')) return;
        DB.session.set('driver');
        if (location.pathname.startsWith('/driver')) { UI.close(); location.hash = 'bookings'; }
        else location.href = '/driver#bookings';
      } });
  }

  return { open, quotes: id => quotes(id), confirmStep, jobTiles };
})();
