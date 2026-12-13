/* Driver dashboard */
(() => {
  const { $, $$, gbp, esc } = YCF;
  const J = DB.JOBS;
  const ACTIVE = ['pending', 'confirmed', 'checkedin', 'repair', 'ready'];
  const mine = () => DB.load().bookings.filter(b => b.mine);
  const reqs = () => DB.load().requests.filter(r => r.mine && r.status === 'open');
  const get = id => DB.load().bookings.find(b => b.id === id);
  const pendingExtras = () => mine().filter(b => b.status !== 'cancelled').flatMap(b => b.extras.filter(e => e.status === 'pending').map(e => ({ b, e })));
  const payNow = id => UI.pay(DB.bookingTotal(get(id)), () => { DB.change(id, 'driver', 'paid by card (demo).', x => { x.paid = 'card'; }); UI.close(); UI.toast('Paid with the demo card. No money moved.'); });

  const extraCard = ({ b, e }) => `<div class="extra">
    <span class="pill warn">Needs your OK</span>
    <p><b>${esc(e.desc)}</b></p><p class="small">${esc(DB.garageInfo(b.garageId).name)} · ${esc(b.car.reg)}</p>
    ${e.photo ? `<figure class="ph wide-ph"><img src="${e.photo}" alt="Photo of the problem"></figure>` : ''}
    <p class="extra-price">${gbp(e.price + Math.round(e.price * .2))} <span class="small">including VAT</span></p>
    <p class="small">Nothing is done unless you approve it.</p>
    <div class="q-act"><button type="button" class="btn line sm" data-no="${b.id}:${e.id}">No thanks</button><button type="button" class="btn sm" data-yes="${b.id}:${e.id}">Approve</button></div></div>`;

  const NEXT = { pending: 'The garage will confirm your time.', confirmed: 'Bring your car at the time below.', checkedin: 'The garage is checking your car over.', repair: 'Work is under way. We’ll show anything extra here.', ready: 'Your car is ready. Collect it when it suits you.', done: '', cancelled: '' };

  const warrantyEnd = b => {
    const d = new Date((b.history.findLast(h => h.s === 'done')?.at) || b.date);
    d.setMonth(d.getMonth() + (b.warranty || 12));
    return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  };

  const bookingCard = b => {
    const g = DB.garageInfo(b.garageId);
    return `<article class="card">
      <div class="card-top"><div><h3>${J[b.job].name} · ${esc(b.car.make)} ${esc(b.car.model)}</h3><p class="small">${esc(g.name)} · ${UI.niceDate(b.date)}, ${b.slot}</p></div>${UI.pill(b.status)}</div>
      ${b.status === 'done' ? `<p class="tagline">${icon('shield-check')}${b.warranty}-month warranty until ${warrantyEnd(b)}</p>` : UI.tracker(b)}
      ${NEXT[b.status] ? `<p class="next-line">${NEXT[b.status]}</p>` : ''}
      <p class="card-price">${gbp(DB.bookingTotal(b))} <span class="small">${b.paid ? (b.paid === 'card' ? 'paid by demo card' : 'paid at the garage') : 'not paid yet'}</span></p>
      <div class="card-act">
        <button type="button" class="btn sm" data-view="${b.id}">${ACTIVE.includes(b.status) ? 'Track' : 'View'}</button>
        ${b.status !== 'cancelled' ? `<button type="button" class="btn alt sm" data-chat="${b.id}">${icon('message-circle')} Message${b.messages.length ? ` (${b.messages.length})` : ''}</button>` : ''}
        ${b.status === 'done' && !b.review ? `<button type="button" class="btn alt sm" data-review="${b.id}">${icon('star')} Review</button>` : ''}
        ${['ready', 'done'].includes(b.status) && !b.paid ? `<button type="button" class="btn alt sm" data-pay="${b.id}">Pay</button>` : ''}
        ${b.status === 'done' ? `<button type="button" class="btn alt sm" data-invoice="${b.id}">${icon('receipt-text')} Invoice</button>` : ''}
      </div></article>`;
  };

  function detail(id) {
    const b = get(id), g = DB.garageInfo(b.garageId);
    const approved = b.extras.filter(e => e.status === 'approved');
    const lines = [...b.lines, ...approved.map(e => [e.desc + ' (extra)', e.price])];
    const vat = b.vat + approved.reduce((s, e) => s + Math.round(e.price * .2), 0);
    const demoNext = b.garageId !== 'g1' && ACTIVE.includes(b.status);
    UI.show({ title: 'Your booking', html: `<h2>${J[b.job].name} with ${esc(g.name)}</h2>
      ${APP.summary(b)}
      <ul class="summary"><li><span>When</span><b>${UI.niceDate(b.date)}, ${b.slot}</b></li><li><span>How</span><b>${DB.HOW[b.how]}</b></li>${b.courtesy ? '<li><span>Courtesy car</span><b>Requested</b></li>' : ''}<li><span>Garage phone</span><b>${esc(g.phone || 'Shown when live')}</b></li></ul>
      <h3 class="sub">Progress</h3>${UI.timeline(b)}
      ${b.checkin ? `<h3 class="sub">Check-in record</h3><ul class="summary"><li><span>Mileage</span><b>${Number(b.checkin.miles).toLocaleString('en-GB')}</b></li><li><span>Fuel</span><b>${esc(b.checkin.fuel)}</b></li><li><span>Marks noted</span><b>${esc(b.checkin.damage || 'None')}</b></li></ul>` : ''}
      ${b.health ? `<h3 class="sub">Health check</h3>${UI.healthHTML(b)}` : ''}
      ${b.proof.before || b.proof.after ? `<h3 class="sub">Photo proof</h3><div class="pair">${['before', 'after'].map(k => b.proof[k] ? `<figure><div class="ph"><img src="${b.proof[k]}" alt="${k} photo"></div><figcaption>${k === 'before' ? 'Before' : 'After'}</figcaption></figure>` : '').join('')}</div>` : ''}
      ${b.qc.length ? `<h3 class="sub">Final checks</h3><ul class="ticked">${b.qc.map(v => `<li>${icon('check')}${v}</li>`).join('')}</ul>` : ''}
      <h3 class="sub">Price</h3>${UI.linesHTML({ lines, vat, total: DB.bookingTotal(b) })}${UI.quoteFacts(b)}
      ${b.review ? `<h3 class="sub">Your review</h3><p class="stars">${UI.stars(b.review.stars)}</p><p>${esc(b.review.text)}</p>${b.review.reply ? `<p class="note"><b>Garage reply:</b> ${esc(b.review.reply)}</p>` : ''}` : ''}
      ${b.issue ? `<h3 class="sub">Problem you reported</h3><p class="said">“${esc(b.issue.text)}”</p><p class="note">${b.issue.reply ? `<b>Garage reply:</b> ${esc(b.issue.reply)}` : 'The garage has been told. We follow up if there’s no reply.'}</p>` : ''}
      ${demoNext ? '<p class="note">This example garage has no dashboard. <button type="button" class="link" data-next>Move to the next step (demo)</button></p>' : ''}
      ${b.garageId === 'g1' && ACTIVE.includes(b.status) ? '<p class="note">To move this job on, log in to the <a href="/login?as=garage">garage dashboard</a>.</p>' : ''}
      ${['pending', 'confirmed'].includes(b.status) ? `<div class="two"><div><label class="lab" for="newDate">Change date</label><input class="input" id="newDate" type="date" min="${DB.day(0)}" value="${b.date}"></div><div class="end"><button type="button" class="btn line wide" data-move>Save date</button></div></div>
        <p style="margin-top:12px"><button type="button" class="link danger" data-cancel>Cancel booking</button></p>` : ''}
      ${b.status === 'done' ? `<div class="card-act"><button type="button" class="btn alt sm" data-inv>${icon('receipt-text')} Invoice and warranty</button>${b.issue ? '' : `<button type="button" class="btn alt sm" data-issue>${icon('life-buoy')} Something not right?</button>`}</div>` : ''}`,
      click: t => {
        if (t.hasAttribute('data-next')) {
          const next = DB.STAGES[DB.STAGES.indexOf(b.status) + 1];
          const patch = next === 'checkedin' ? { checkin: { miles: b.car.miles || 40000, fuel: 'Half', damage: '', keys: true } }
            : next === 'repair' ? { health: Object.fromEntries(DB.HEALTH.map(k => [k, 'g'])) } : next === 'ready' ? { qc: [...DB.QC] } : {};
          DB.setStatus(id, next, patch);
          detail(id);
        }
        if (t.hasAttribute('data-move')) {
          const d = $('#newDate').value;
          if (!d || d < DB.day(0)) return UI.toast('Choose today or a later date.');
          DB.setStatus(id, 'pending', { date: d }, 'driver');
          detail(id); UI.toast('New date sent to the garage.');
        }
        if (t.hasAttribute('data-cancel')) UI.confirm('Cancel this booking?', 'The garage will be told. You pay nothing.', 'Cancel booking', () => { DB.setStatus(id, 'cancelled', {}, 'driver'); UI.toast('Booking cancelled.'); });
        if (t.hasAttribute('data-inv')) UI.invoice(get(id));
        if (t.hasAttribute('data-issue')) report(id);
      } });
  }

  function report(id) {
    UI.show({ title: 'Report a problem', back: () => detail(id), html: `<h2>Something not right?</h2><p class="small">Your warranty covers the work. Tell the garage what you’ve noticed.</p>
      <label class="lab" for="iText">What’s happening?</label><textarea id="iText" maxlength="400" placeholder="e.g. The noise is still there when braking"></textarea>
      <p class="err" id="iErr" role="alert" hidden>Write a few words first.</p>`,
      foot: '<button type="button" class="btn wide" data-send data-main>Send to garage</button>',
      click: t => {
        if (!t.hasAttribute('data-send')) return;
        const text = $('#iText').value.trim();
        $('#iErr').hidden = text.length > 4;
        if (text.length <= 4) return;
        DB.change(id, 'driver', 'reported a problem after their visit.', x => { x.issue = { text, status: 'open', reply: '', at: Date.now() }; });
        detail(id); UI.toast('Sent. The garage will reply here.');
      } });
  }

  function review(id) {
    let n = 5;
    UI.show({ title: 'Review', html: `<h2>How did it go?</h2><p class="small">Only drivers who booked can review.</p>
      <div class="rate" role="group" aria-label="Star rating">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-star="${i}" aria-label="${i} star${i > 1 ? 's' : ''}" class="on">${icon('star')}</button>`).join('')}</div>
      <label class="lab" for="rText">Your review</label><textarea id="rText" maxlength="400" placeholder="What was good or bad?"></textarea>
      <p class="err" id="rErr" role="alert" hidden>Write a few words first.</p>`,
      foot: '<button type="button" class="btn wide" data-post data-main>Post review</button>',
      click: t => {
        if (t.dataset.star) { n = +t.dataset.star; $$('#sheet [data-star]').forEach(b => b.classList.toggle('on', +b.dataset.star <= n)); }
        if (t.hasAttribute('data-post')) {
          const text = $('#rText').value.trim();
          $('#rErr').hidden = text.length > 2;
          if (text.length <= 2) return;
          DB.change(id, 'driver', `left a ${n}-star review.`, x => { x.review = { stars: n, text, reply: '' }; });
          UI.close(); UI.toast('Thanks. Your review is on the garage page.');
        }
      } });
  }

  function carForm(reg) {
    const saved = DB.load().cars.find(c => c.reg === reg);
    const c = saved || { reg: '', make: 'Ford', model: '', year: 2020, fuel: 'Petrol', colour: 'Black', miles: '', mot: DB.day(180), score: 80 };
    const history = saved ? mine().filter(b => b.car.reg === reg && b.status === 'done') : [];
    UI.show({ title: saved ? 'My car' : 'Add a car', html: `<h2>${saved ? 'Car details' : 'Add your car'}</h2>
      <label class="lab" for="vReg">Number plate</label><div class="field plate" style="margin:0"><span class="gb">UK</span><input id="vReg" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="Enter your reg" value="${esc(c.reg)}" ${saved ? 'readonly' : ''}></div>
      ${saved ? '' : `<p style="margin-top:8px"><button type="button" class="btn alt sm" data-find>${icon('search')} Find car</button></p>`}
      <div class="two"><div><label class="lab" for="vMake">Make</label><select class="input" id="vMake">${UI.opts(DB.MAKES, c.make)}</select></div>
      <div><label class="lab" for="vModel">Model</label><input class="input" id="vModel" maxlength="30" value="${esc(c.model)}"></div>
      <div><label class="lab" for="vYear">Year</label><input class="input" id="vYear" type="number" inputmode="numeric" value="${c.year}"></div>
      <div><label class="lab" for="vFuel">Fuel</label><select class="input" id="vFuel">${UI.opts(DB.FUELS, c.fuel)}</select></div>
      <div><label class="lab" for="vColour">Colour</label><select class="input" id="vColour">${UI.opts(DB.COLOURS, c.colour)}</select></div>
      <div><label class="lab" for="vMiles">Mileage</label><input class="input" id="vMiles" type="number" inputmode="numeric" min="0" value="${c.miles}"></div></div>
      <label class="lab" for="vMot">MOT due date</label><input class="input" id="vMot" type="date" value="${c.mot}">
      <p class="err" id="vErr" role="alert" hidden></p>
      ${history.length ? `<h3 class="sub">Service history</h3><ul class="summary">${history.map(b => `<li><span>${UI.niceDate(b.date)}</span><b>${J[b.job].name} · ${gbp(DB.bookingTotal(b))}</b></li>`).join('')}</ul>` : ''}
      ${saved ? '<p style="margin-top:12px"><button type="button" class="link danger" data-remove>Remove this car</button></p>' : ''}`,
      foot: '<button type="button" class="btn wide" data-save data-main>Save car</button>',
      click: t => {
        const root = $('#sheet .sheet-body');
        if (t.hasAttribute('data-find')) {
          if (!UI.validate(root, [['#vReg', DB.validReg, 'Enter your number plate, for example BD17 XMP.']], $('#vErr'))) return;
          const f = DB.lookup($('#vReg').value);
          $('#vReg').value = f.reg; $('#vMake').value = f.make; $('#vModel').value = f.model; $('#vYear').value = f.year;
          $('#vFuel').value = f.fuel; $('#vColour').value = f.colour; $('#vMiles').value = f.miles; $('#vMot').value = f.mot;
          UI.toast(f.known ? 'Car found (demo).' : 'Demo details filled in. Change anything that’s wrong.');
        }
        if (t.hasAttribute('data-remove')) UI.confirm('Remove this car?', `${esc(c.reg)} will be taken off your list.`, 'Remove', () => DB.update(db => { db.cars = db.cars.filter(x => x.reg !== reg); }));
        if (t.hasAttribute('data-save')) {
          if (!UI.validate(root, [['#vReg', DB.validReg, 'Enter your number plate, for example BD17 XMP.'], ['#vModel', v => v.trim().length > 0, 'Enter the model, for example Fiesta.'], ['#vYear', v => v >= 1970 && v <= new Date().getFullYear() + 1, 'Enter the year the car was registered.'], ['#vMot', v => !!v, 'Choose the MOT due date.']], $('#vErr'))) return;
          const next = { reg: DB.prettyReg($('#vReg').value), make: $('#vMake').value, model: $('#vModel').value.trim(), year: +$('#vYear').value, fuel: $('#vFuel').value, colour: $('#vColour').value, miles: +$('#vMiles').value || 0, mot: $('#vMot').value, score: c.score };
          if (!saved && DB.load().cars.some(x => x.reg === next.reg)) { $('#vErr').textContent = 'That car is already on your list.'; $('#vErr').hidden = false; return; }
          DB.update(db => { const i = db.cars.findIndex(x => x.reg === (saved ? reg : next.reg)); if (i < 0) db.cars.push(next); else db.cars[i] = next; });
          UI.close(); UI.toast('Car saved.');
        }
      } });
  }

  // Buttons that work on every tab
  function common(t) {
    const d = t.dataset;
    if (d.new !== undefined) FLOW.open({ reg: d.new, job: d.job || null });
    if (d.help !== undefined) FLOW.symptom();
    if (d.add !== undefined) carForm();
    if (d.car) carForm(d.car);
    if (d.view) detail(d.view);
    if (d.chat) APP.chat(d.chat, 'driver');
    if (d.review) review(d.review);
    if (d.invoice) UI.invoice(get(d.invoice));
    if (d.pay) payNow(d.pay);
    if (d.yes || d.no) {
      const [bid, eid] = (d.yes || d.no).split(':');
      DB.change(bid, 'driver', `${d.yes ? 'approved' : 'declined'} the extra work.`, b => { b.extras.find(e => e.id === eid).status = d.yes ? 'approved' : 'declined'; });
      UI.toast(d.yes ? 'Approved. The garage has been told.' : 'Declined. That work won’t be done.');
    }
    if (d.quotes) FLOW.quotes(d.quotes);
    if (d.drop) UI.confirm('Remove this request?', 'Garages will no longer quote for it.', 'Remove', () => DB.update(db => { db.requests = db.requests.filter(r => r.id !== d.drop); }));
  }

  const reqCard = r => {
    const best = Math.min(...r.quotes.map(q => q.total));
    return `<article class="card">
      <div class="card-top"><div><h3>${J[r.job].name} · ${esc(r.car.make)} ${esc(r.car.model)}</h3><p class="small">${esc(r.car.reg)} · wanted ${UI.niceDate(r.date)}</p></div><span class="pill">${r.quotes.length} quote${r.quotes.length === 1 ? '' : 's'}</span></div>
      <p class="card-price">${r.quotes.length ? `<span class="small">from</span> ${gbp(best)}` : '<span class="small">Waiting for quotes</span>'}</p>
      <div class="card-act"><button type="button" class="btn sm" data-quotes="${r.id}">Compare quotes</button><button type="button" class="btn alt sm" data-drop="${r.id}">Remove</button></div></article>`;
  };

  const carCard = c => {
    const due = UI.daysTo(c.mot);
    return `<article class="card">
      <div class="card-top"><div><h3>${esc(c.make)} ${esc(c.model)} · ${c.year}</h3><p class="small">${c.colour} · ${c.fuel}${c.miles ? ` · ${Number(c.miles).toLocaleString('en-GB')} miles` : ''}</p></div><span class="reg">${esc(c.reg)}</span></div>
      <p class="mot-line ${due < 30 ? 'soon' : ''}">${due < 0 ? 'MOT has run out' : `MOT due in <b>${due} days</b>`}</p>
      <p class="small">Health score ${c.score} out of 100 <span class="eg">Example</span></p>
      <div class="gauge"><i style="width:${c.score}%"></i></div>
      <div class="card-act"><button type="button" class="btn sm" data-new="${esc(c.reg)}">Get quotes</button><button type="button" class="btn alt sm" data-car="${esc(c.reg)}">Details and history</button></div></article>`;
  };

  const quick = [['receipt-text', 'Get quotes', 'data-new=""'], ['circle-question-mark', 'Help me work it out', 'data-help'], ['car', 'Add a car', 'data-add']];

  APP.start({
    role: 'driver',
    who: () => DB.load().driver.name,
    badges: () => ({ quotes: reqs().length, bookings: pendingExtras().length + mine().filter(b => b.status === 'ready').length }),
    views: {
      home: {
        html: () => {
          const me = DB.load().driver, active = mine().filter(b => ACTIVE.includes(b.status));
          const extras = pendingExtras(), soon = DB.load().cars.filter(c => UI.daysTo(c.mot) < 60);
          return `<div class="hello"><div><h1>Hi ${esc(me.name.split(' ')[0])}</h1><p>${extras.length ? 'A garage is waiting for your answer.' : active.length ? 'Here’s where your car is up to.' : 'What does your car need today?'}</p><button type="button" class="btn light" data-new="">Get new quotes</button></div>
            <figure class="ph"><img src="${DB.img('1794208635271-c8d3c0f8e210', 640, 420)}" alt="Happy driver giving a thumbs up"></figure></div>
            <ul class="quick">${quick.map(([i, n, a]) => `<li><button type="button" ${a}>${icon(i)}<span>${n}</span></button></li>`).join('')}</ul>
            ${extras.length ? `<h2>Needs your OK</h2><div class="cards">${extras.map(extraCard).join('')}</div>` : ''}
            <h2>Active bookings</h2>${active.length ? `<div class="cards">${active.map(bookingCard).join('')}</div>` : APP.empty('No active bookings.', '<button type="button" class="btn sm" data-new="">Get quotes</button>', 'calendar')}
            ${reqs().length ? `<h2>Quotes waiting</h2><div class="cards">${reqs().map(reqCard).join('')}</div>` : ''}
            ${soon.length ? `<h2>MOT reminders</h2><div class="cards">${soon.map(c => `<article class="card"><h3>${esc(c.reg)} · ${esc(c.make)} ${esc(c.model)}</h3><p class="mot-line soon">${UI.daysTo(c.mot) < 0 ? 'MOT has run out' : `MOT due in <b>${UI.daysTo(c.mot)} days</b>`}</p><div class="card-act"><button type="button" class="btn sm" data-new="${esc(c.reg)}" data-job="mot">Compare MOT prices</button></div></article>`).join('')}</div>` : ''}`;
        },
        click: common
      },
      quotes: {
        html: () => `<div class="head"><h1>Quotes</h1><button type="button" class="btn sm" data-new="">${icon('plus')} New request</button></div>
          ${reqs().length ? `<div class="cards">${reqs().map(reqCard).join('')}</div>` : APP.empty('No open requests. Ask for quotes and compare every line.', '', 'receipt-text')}`,
        click: common
      },
      bookings: {
        html: () => {
          const all = mine(), extras = pendingExtras();
          const live = all.filter(b => ACTIVE.includes(b.status)), past = all.filter(b => !ACTIVE.includes(b.status));
          return `<div class="head"><h1>Bookings</h1></div>
            ${extras.length ? `<h2>Needs your OK</h2><div class="cards">${extras.map(extraCard).join('')}</div>` : ''}
            <h2>Active</h2>${live.length ? `<div class="cards">${live.map(bookingCard).join('')}</div>` : APP.empty('Nothing active.', '', 'calendar')}
            <h2>History</h2>${past.length ? `<div class="cards">${past.map(bookingCard).join('')}</div>` : APP.empty('No past jobs yet.', '', 'file-text')}`;
        },
        click: common
      },
      cars: {
        html: () => { const cars = DB.load().cars; return `<div class="head"><h1>My cars</h1><button type="button" class="btn sm" data-add>${icon('plus')} Add car</button></div>
          ${cars.length ? `<div class="cards">${cars.map(carCard).join('')}</div>` : APP.empty('Add your car to see MOT reminders.', '', 'car')}`; },
        click: common
      },
      profile: {
        html: () => {
          const d = DB.load().driver;
          return `<div class="head"><h1>My details</h1></div>
          <form class="panel-card" novalidate>
            <label class="lab" for="pName">Name</label><input class="input" id="pName" autocomplete="name" maxlength="60" value="${esc(d.name)}">
            <label class="lab" for="pEmail">Email</label><input class="input" id="pEmail" type="email" autocomplete="email" maxlength="80" value="${esc(d.email)}">
            <label class="lab" for="pPhone">Mobile number</label><input class="input" id="pPhone" type="tel" autocomplete="tel" maxlength="16" value="${esc(d.phone)}">
            <label class="lab" for="pPost">Postcode</label><input class="input" id="pPost" autocomplete="postal-code" maxlength="8" value="${esc(d.postcode)}">
            <label class="check"><input type="checkbox" id="pRem" ${d.reminders ? 'checked' : ''}> Send me MOT and service reminders</label>
            <label class="check"><input type="checkbox" id="pOff" ${d.offers ? 'checked' : ''}> Send me local garage offers</label>
            <p class="err" id="pErr" role="alert" hidden></p>
            <button type="submit" class="btn wide">Save changes</button>
            <p class="small">Saved on this device only (demo).</p>
          </form>`;
        },
        submit: form => {
          if (!UI.validate(form, [['#pName', v => v.trim().length > 1, 'Enter your name.'], ['#pEmail', DB.validEmail, 'Enter a valid email address.'], ['#pPhone', DB.validPhone, 'Enter a UK phone number.'], ['#pPost', DB.validPostcode, 'Enter a postcode, for example B75 7BU.']], $('#pErr', form))) return;
          const v = id => $(id, form).value.trim();
          document.activeElement.blur();
          DB.update(db => { Object.assign(db.driver, { name: v('#pName'), email: v('#pEmail'), phone: v('#pPhone'), postcode: v('#pPost').toUpperCase(), reminders: $('#pRem', form).checked, offers: $('#pOff', form).checked }); });
          UI.toast('Your details are saved.');
        }
      }
    }
  });
})();
