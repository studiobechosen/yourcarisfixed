/* The driver's request in 5 steps: car, problem, details, check, quotes. Then book. */
window.FLOW = (() => {
  const { $, $$, gbp, esc } = YCF;
  const s = {};
  let sort = 'price';

  const jobTiles = sel => Object.entries(DB.JOBS).map(([k, j]) =>
    `<li><button type="button" class="tile" data-job="${k}" aria-pressed="${sel === k}">${icon(DB.ICON_FOR[k])}<span>${j.name}</span></button></li>`).join('');
  const title = (n, name) => `Step ${n} of 5 · ${name}`;

  function open(preset = {}) {
    const me = DB.load().driver;
    Object.assign(s, { reg: '', postcode: DB.session.get() === 'driver' ? me.postcode : '', job: null, mode: 'job', symptom: null, answer: null, how: 'dropoff', text: '', photos: [], date: DB.day(2), slot: DB.SLOTS[1], courtesy: false, car: null, requestId: null }, preset);
    if (preset.mobile) s.how = 'mobile';
    if (s.car || (DB.validReg(s.reg) && DB.validPostcode(s.postcode))) { s.car ||= DB.lookup(s.reg); problem(); } else details();
  }

  /* 1. Car */
  function details() {
    UI.show({ title: title(1, 'Your car'), progress: 20, html: `<h2>Which car is it?</h2>
      <p class="small">Free for drivers. No card needed to get quotes.</p>
      <label class="lab" for="fReg">Number plate</label>
      <div class="field plate" style="margin:0"><span class="gb">UK</span><input id="fReg" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="Enter your reg" value="${esc(s.reg)}"></div>
      <label class="lab" for="fPost">Postcode</label>
      <input class="input" id="fPost" autocomplete="postal-code" maxlength="8" placeholder="e.g. B75 7BU" value="${esc(s.postcode)}">
      <p class="err" id="fErr" role="alert" hidden></p>
      <p style="margin-top:8px"><button type="button" class="link" data-example>Use an example car</button></p>`,
      foot: '<button type="button" class="btn wide" data-next data-main>Continue</button>',
      click: t => {
        if (t.hasAttribute('data-example')) { $('#fReg').value = 'BD17 XMP'; $('#fPost').value = 'B75 7BU'; }
        if (t.hasAttribute('data-next')) {
          const root = $('#sheet .sheet-body');
          if (!UI.validate(root, [['#fReg', DB.validReg, 'Enter your number plate, for example BD17 XMP.'], ['#fPost', DB.validPostcode, 'Enter your postcode, for example B75 7BU.']], $('#fErr'))) return;
          s.reg = DB.prettyReg($('#fReg').value); s.postcode = $('#fPost').value.trim().toUpperCase();
          s.car = DB.lookup(s.reg);
          problem();
        }
      } });
  }

  /* 2. Problem */
  const carBox = c => `<span class="reg">${esc(c.reg)}</span><div><b>${esc(UI.carName(c))}</b><span class="small">${c.colour} · ${c.fuel}</span></div>`;

  function symptomBlock() {
    const sy = DB.SYMPTOMS[s.symptom];
    const list = `<ul class="choice">${Object.entries(DB.SYMPTOMS).map(([k, v]) => `<li><button type="button" data-sym="${k}" aria-pressed="${s.symptom === k}">${icon(v.icon)}<span>${v.name}</span>${icon('chevron-right', 'end')}</button></li>`).join('')}</ul>`;
    if (!sy) return `<p class="small">Pick what you’ve noticed. We’ll suggest what to ask garages for.</p>${list}`;
    const job = sy.jobFor?.[s.answer] || sy.job;
    return `<button type="button" class="link" data-sym="">${icon('arrow-left')} All problems</button>
      <div class="ask">${icon(sy.icon)}<div><b>${sy.name}</b><span class="small">${sy.q}</span></div></div>
      <div class="chips-pick" role="group" aria-label="${sy.q}">${sy.a.map(a => `<button type="button" data-ans="${a}" aria-pressed="${s.answer === a}">${a}</button>`).join('')}</div>
      ${s.answer && sy.danger?.[s.answer] ? `<p class="note danger">${icon('triangle-exclamation-point')}<span>${sy.danger[s.answer]}</span></p>` : ''}
      ${s.answer ? `<div class="suggest">${icon(DB.ICON_FOR[job])}<div><span class="small">We suggest asking for</span><b>${job === 'unsure' ? 'A check-over' : DB.JOBS[job].name}</b><span class="small">${sy.tip || 'The garage confirms the fault before any repair.'}</span></div></div>` : ''}`;
  }

  function problem() {
    const c = s.car, due = UI.daysTo(c.mot);
    UI.show({ title: title(2, 'The problem'), progress: 40, back: details, html: `<h2>What’s going on?</h2>
      <div class="carbox">${carBox(c)}<button type="button" class="link" data-edit aria-expanded="false">Change</button></div>
      ${c.known ? '' : '<p class="note">Demo details: we can’t look up real plates yet. Tap <b>Change</b> to set your make and model.</p>'}
      <div class="caredit" hidden><div class="two"><div><label class="lab" for="cMake">Make</label><select class="input" id="cMake">${UI.opts(DB.MAKES, c.make)}</select></div>
        <div><label class="lab" for="cModel">Model</label><input class="input" id="cModel" maxlength="30" value="${esc(c.model)}"></div>
        <div><label class="lab" for="cYear">Year</label><input class="input" id="cYear" type="number" inputmode="numeric" min="1970" max="2027" value="${c.year}"></div>
        <div><label class="lab" for="cFuel">Fuel</label><select class="input" id="cFuel">${UI.opts(DB.FUELS, c.fuel)}</select></div></div></div>
      <p class="note ok">${icon('calendar')}<span>MOT ${due >= 0 ? `due in <b>${due} days</b>` : '<b>has run out</b>'} · Health score <b>${c.score}/100</b> <span class="eg">Example</span></span></p>
      ${s.postcode && !DB.inArea(s.postcode) ? '<p class="note">We’re starting in Sutton Coldfield and North Birmingham. You can still try the demo.</p>' : ''}
      <div class="seg full" role="group" aria-label="How would you like to choose?"><button type="button" data-mode="job" aria-pressed="${s.mode === 'job'}">I know the job</button><button type="button" data-mode="sym" aria-pressed="${s.mode === 'sym'}">Help me work it out</button></div>
      ${s.mode === 'job' ? `<ul class="tiles">${jobTiles(s.job)}</ul>` : symptomBlock()}`,
      foot: `<button type="button" class="btn wide" data-next data-main ${s.job ? '' : 'disabled'}>Continue</button>`,
      input: el => {
        if (el.closest('.caredit')) {
          s.car = { ...s.car, make: $('#cMake').value, model: $('#cModel').value.trim() || 'Car', year: +$('#cYear').value || s.car.year, fuel: $('#cFuel').value };
          $('#sheet .carbox div').innerHTML = `<b>${esc(UI.carName(s.car))}</b><span class="small">${s.car.colour} · ${s.car.fuel}</span>`;
        }
      },
      click: t => {
        const d = t.dataset, redraw = () => { const y = $('#sheet .sheet-body').scrollTop; problem(); $('#sheet .sheet-body').scrollTop = y; };
        if (t.hasAttribute('data-edit')) {
          const box = $('#sheet .caredit');
          box.hidden = !box.hidden; t.setAttribute('aria-expanded', !box.hidden); t.textContent = box.hidden ? 'Change' : 'Done';
          return;
        }
        if (d.mode) { s.mode = d.mode; s.job = null; s.symptom = null; s.answer = null; redraw(); }
        if (d.sym !== undefined) { s.symptom = d.sym || null; s.answer = null; s.job = null; redraw(); }
        if (d.ans) {
          s.answer = d.ans;
          const sy = DB.SYMPTOMS[s.symptom];
          s.job = sy.jobFor?.[d.ans] || sy.job;
          if (sy.mobile) s.how = 'mobile';
          redraw();
          $('#sheet .suggest')?.scrollIntoView({ block: 'nearest' });
        }
        if (d.job) {
          s.job = d.job; s.symptom = null; s.answer = null;
          $$('#sheet [data-job]').forEach(b => b.setAttribute('aria-pressed', b === t));
          $('#sheet [data-next]').disabled = false;
        }
        if (t.hasAttribute('data-next') && s.job) when();
      } });
  }

  /* 3. Details */
  const HOW_ICON = { dropoff: 'key-round', wait: 'timer', collect: 'truck', mobile: 'house' };
  const thumbs = () => s.photos.map((p, i) => `<span class="thumb"><img src="${p}" alt="Your photo ${i + 1}"><button type="button" data-unphoto="${i}" aria-label="Remove photo ${i + 1}">${icon('x')}</button></span>`).join('');

  function when() {
    const canMobile = DB.JOBS[s.job].mobile;
    if (!canMobile && s.how === 'mobile') s.how = 'dropoff';
    UI.show({ title: title(3, 'Details'), progress: 60, back: problem, html: `<h2>How and when?</h2>
      <p class="lab">How should it work?</p>
      <ul class="choice">${Object.entries(DB.HOW).filter(([k]) => canMobile || k !== 'mobile').map(([k, v]) => `<li><button type="button" data-how="${k}" aria-pressed="${s.how === k}">${icon(HOW_ICON[k])}<span>${v}</span>${icon('circle-check', 'end')}</button></li>`).join('')}</ul>
      <label class="check" id="courtesyRow" ${s.how === 'dropoff' ? '' : 'hidden'}><input type="checkbox" id="fCourtesy" ${s.courtesy ? 'checked' : ''}> I’d like a courtesy car if there is one</label>
      <label class="lab" for="fDate">Preferred date</label><input class="input" id="fDate" type="date" min="${DB.day(0)}" value="${s.date}">
      <p class="lab">Preferred time</p><div class="chips-pick">${DB.SLOTS.map(v => `<button type="button" data-slot="${v}" aria-pressed="${s.slot === v}">${v}</button>`).join('')}</div>
      <label class="lab" for="fNote">Tell the garage more (optional)</label>
      <textarea id="fNote" maxlength="300" placeholder="e.g. Started last week, worse on cold mornings">${esc(s.text)}</textarea>
      <p class="lab">Photos (optional, up to 3)</p>
      <div class="thumbs" id="thumbs">${thumbs()}</div>
      <label class="upload">${icon('camera')} Add a photo<input type="file" accept="image/*" id="fPhoto"></label>
      <p class="small">A photo of a light, leak or damage helps garages price it right.</p>`,
      foot: '<button type="button" class="btn wide" data-next data-main>Continue</button>',
      input: el => {
        if (el.id === 'fNote') s.text = el.value;
        if (el.id === 'fDate') s.date = el.value;
        if (el.id === 'fCourtesy') s.courtesy = el.checked;
      },
      change: async el => {
        if (el.id !== 'fPhoto' || !el.files[0]) return;
        if (s.photos.length >= 3) return UI.toast('Three photos is the most.');
        try { s.photos.push(await UI.readPhoto(el.files[0])); $('#thumbs').innerHTML = thumbs(); }
        catch (e) { UI.toast(e.message); }
        el.value = '';
      },
      click: t => {
        const d = t.dataset;
        if (d.how) { s.how = d.how; $$('#sheet [data-how]').forEach(b => b.setAttribute('aria-pressed', b === t)); $('#courtesyRow').hidden = s.how !== 'dropoff'; }
        if (d.slot) { s.slot = d.slot; $$('#sheet [data-slot]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
        if (d.unphoto !== undefined) { s.photos.splice(+d.unphoto, 1); $('#thumbs').innerHTML = thumbs(); }
        if (t.hasAttribute('data-next')) {
          if (!s.date || s.date < DB.day(0)) return UI.toast('Choose today or a later date.');
          check();
        }
      } });
  }

  /* 4. Check and send */
  function check() {
    const [lo, hi] = DB.priceRange(s.job, s.how === 'mobile');
    const sy = s.symptom && DB.SYMPTOMS[s.symptom];
    const row = (k, v) => `<li><span>${k}</span><b>${v}</b></li>`;
    UI.show({ title: title(4, 'Check'), progress: 80, back: when, html: `<h2>Check your request</h2>
      <ul class="summary">${row('Car', esc(`${s.car.reg} · ${UI.carName(s.car)}`))}${row('Job', DB.JOBS[s.job].name)}${sy ? row('You noticed', `${sy.name}: ${s.answer}`) : ''}${row('How', DB.HOW[s.how])}${row('When', `${UI.niceDate(s.date)}, ${s.slot}`)}${row('Area', esc(s.postcode))}${s.photos.length ? row('Photos', s.photos.length) : ''}</ul>
      <div class="guide"><span class="small">Price guide for this job</span><b>${gbp(lo)} to ${gbp(hi)}</b><span class="small">Including VAT · <span class="eg">Example</span></span></div>
      <h3 class="sub">What happens next</h3>
      <ol class="next"><li>Local garages see your request and send itemised quotes.</li><li>You compare price, warranty and reviews, then book one.</li><li>Nothing extra is done unless you approve it.</li></ol>
      <label class="check"><input type="checkbox" id="fOk" checked> Share these details with garages so they can quote</label>
      <p class="err" id="okErr" role="alert" hidden>Tick the box so garages can see your request.</p>`,
      foot: '<button type="button" class="btn wide" data-send data-main>Send and get quotes</button><p class="small">You pay nothing to send</p>',
      click: t => {
        if (!t.hasAttribute('data-send')) return;
        if (!$('#fOk').checked) { $('#okErr').hidden = false; return; }
        const { known, ...car } = s.car;
        s.requestId = DB.createRequest({ car, job: s.job, text: s.text, photos: s.photos, symptom: sy ? { name: sy.name, answer: s.answer } : null, how: s.how, postcode: s.postcode, date: s.date, slot: s.slot, courtesy: s.courtesy });
        if (!s.requestId) return UI.toast('No space left in this browser. Remove a photo or reset the demo.');
        wait();
      } });
  }

  /* 5. Quotes */
  function wait() {
    UI.show({ title: title(5, 'Quotes'), progress: 92, html: '<h2>Asking local garages…</h2><p class="small">Matching your car, job and area.</p><div class="quotes"><div class="skel"></div><div class="skel"></div></div>' });
    const id = s.requestId;
    setTimeout(() => { if ($('#sheet').open && s.requestId === id) quotes(id); }, 1200);
  }

  const SORTS = { price: ['Lowest price', (a, b) => a.total - b.total], rating: ['Top rated', (a, b) => DB.garageInfo(b.garageId).rating - DB.garageInfo(a.garageId).rating], soon: ['Soonest', (a, b) => a.when.localeCompare(b.when)] };
  const request = id => DB.load().requests.find(x => x.id === id);

  function quotes(requestId) {
    s.requestId = requestId;
    const r = request(requestId);
    if (!r) return UI.close();
    const list = [...r.quotes].sort(SORTS[sort][1]);
    const low = list.length ? Math.min(...list.map(q => q.total)) : 0;
    const top = Math.max(0, ...list.map(q => DB.garageInfo(q.garageId).rating || 0));
    const tag = q => q.total === low ? '<span class="pill">Lowest price</span>' : list.length > 1 && DB.garageInfo(q.garageId).rating === top ? '<span class="pill blue">Top rated</span>' : '';
    const avg = list.length ? Math.round(list.reduce((t, q) => t + q.total, 0) / list.length * 1.04) : 0;
    const waiting = !r.declined && !r.mobile && !list.some(q => q.garageId === 'g1');
    const home = DB.garageInfo('g1'), verified = DB.load().verified;
    UI.show({ title: title(5, 'Quotes'), progress: 100, html: `<h2>${list.length} quote${list.length === 1 ? '' : 's'} for ${r.job === 'mot' ? 'your MOT' : DB.JOBS[r.job].name.toLowerCase()}</h2>
      <p class="small">Example quotes. You don’t have to accept any of them.</p>
      ${DB.JOBS[r.job].note ? `<p class="note">${DB.JOBS[r.job].note}</p>` : ''}
      <div class="chips-pick sorts" role="group" aria-label="Sort quotes">${Object.entries(SORTS).map(([k, v]) => `<button type="button" data-sort="${k}" aria-pressed="${sort === k}">${v[0]}</button>`).join('')}</div>
      <div class="quotes">
      ${waiting ? `<article class="q wait"><div class="q-top"><div><h3>${esc(home.name)}</h3><p class="meta">Your request is now in this garage’s dashboard</p></div><span class="pill warn">Waiting</span></div>
        <div class="q-act one"><button type="button" class="btn alt sm" data-auto>Reply now (demo)</button></div></article>` : ''}
      ${list.map(q => { const g = DB.garageInfo(q.garageId); return `
        <article class="q${q.total === low ? ' best' : ''}">
          ${tag(q)}
          <div class="q-top"><div><h3><button type="button" class="plain" data-garage="${g.id}">${esc(g.name)}</button>${verified[g.id] ? icon('badge-check', 'tickb') : ''}</h3>
          <p class="meta">★ ${g.rating || 'New'} (${g.reviews} review${g.reviews === 1 ? '' : 's'}) · ${g.miles} miles<br>Free from ${UI.niceDate(q.when)}</p></div><div class="q-price">${gbp(q.total)}</div></div>
          ${UI.quoteFacts(q)}
          ${q.message ? `<p class="said">“${esc(q.message)}”</p>` : ''}
          ${UI.meterHTML(q.total, avg)}
          <div class="q-detail" id="qd-${q.id}" hidden>${UI.linesHTML(q)}</div>
          <div class="q-links"><button type="button" class="link" data-detail="qd-${q.id}" aria-expanded="false">See every line</button><button type="button" class="link" data-ask="${g.id}">Ask a question${r.chat[g.id]?.length ? ` (${r.chat[g.id].length})` : ''}</button></div>
          <button type="button" class="btn wide sm" data-book="${q.id}">Book this garage</button>
        </article>`; }).join('')}</div>
      ${list.length > 1 ? `<button type="button" class="link" data-compare aria-expanded="false">Compare side by side</button><div class="table" id="cmp" hidden><table><thead><tr><th></th>${list.map(q => `<th>${esc(DB.garageInfo(q.garageId).name)}</th>`).join('')}</tr></thead><tbody>
        ${[['Total', q => gbp(q.total)], ['Warranty', q => q.warranty + ' months'], ['Parts', q => esc(q.parts)], ['Time', q => 'About ' + q.hours + ' hr'], ['Courtesy car', q => q.courtesy ? 'Yes' : 'No'], ['First date', q => UI.niceDate(q.when)], ['Rating', q => '★ ' + (DB.garageInfo(q.garageId).rating || 'New')]].map(([k, f]) => `<tr><th>${k}</th>${list.map(q => `<td>${f(q)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}`,
      click: t => {
        const d = t.dataset;
        if (d.sort) { sort = d.sort; quotes(requestId); }
        if (t.hasAttribute('data-auto')) { DB.sendQuote(requestId, DB.autoQuote(r.job, 'g1')); quotes(requestId); }
        if (d.detail) {
          const el = $('#' + d.detail);
          el.hidden = !el.hidden; t.setAttribute('aria-expanded', !el.hidden); t.textContent = el.hidden ? 'See every line' : 'Hide lines';
        }
        if (t.hasAttribute('data-compare')) {
          const el = $('#cmp');
          el.hidden = !el.hidden; t.setAttribute('aria-expanded', !el.hidden); t.textContent = el.hidden ? 'Compare side by side' : 'Hide comparison';
          if (!el.hidden) el.scrollIntoView({ block: 'nearest' });
        }
        if (d.garage) garageCard(requestId, d.garage);
        if (d.ask) askGarage(requestId, d.ask);
        if (d.book) confirmStep(requestId, d.book);
      } });
  }

  function garageCard(requestId, gid) {
    const g = DB.garageInfo(gid), rs = DB.reviewsFor(gid);
    UI.show({ title: 'About the garage', back: () => quotes(requestId), html: `<figure class="ph banner"><img src="${gid === 'g1' && DB.load().garage.photo || DB.img(g.photo, 800, 450)}" alt="Example photo of the garage"></figure>
      <h2>${esc(g.name)}</h2><p class="small">★ ${g.rating || 'New'} · ${g.reviews} reviews · ${esc(g.area)}</p>
      <p style="margin-top:10px">${esc(g.about)}</p>${trust(g)}
      ${rs.length ? `<h3 class="sub">Reviews from bookings</h3>${rs.map(r => `<div class="review"><p class="stars">${UI.stars(r.stars)}</p><p>${esc(r.text)}</p></div>`).join('')}` : ''}`,
      foot: '<button type="button" class="btn wide" data-ok data-main>Back to quotes</button>',
      click: t => { if (t.hasAttribute('data-ok')) quotes(requestId); } });
  }

  const trust = g => `<ul class="trust">
    <li>${icon('store')}<span><b>${g.years} years</b> trading</span></li>
    <li>${icon('users')}<span><b>${g.techs}</b> technician${g.techs > 1 ? 's' : ''}</span></li>
    <li>${icon('shield-check')}<span><b>${g.warranty}-month</b> warranty</span></li>
    ${(g.creds || []).map(c => `<li>${icon('check')}<span>${DB.CREDS[c]}</span></li>`).join('')}</ul>
    <p class="small">${DB.load().verified[g.id] ? 'Checked by Your Car Is Fixed (example).' : 'Details given by the garage. Not yet checked.'}</p>`;

  function askGarage(requestId, gid) {
    const r = request(requestId), g = DB.garageInfo(gid);
    const chat = r.chat[gid] || [];
    UI.show({ title: 'Ask a question', back: () => quotes(requestId), html: `<h2>${esc(g.name)}</h2>
      <div class="chat">${chat.map(m => `<p class="msg ${m.from === 'driver' ? 'me' : ''}">${esc(m.text)}</p>`).join('') || '<p class="small">Ask anything before you book.</p>'}</div>
      <div class="chips-pick">${['Is VAT included?', 'Can I wait there?', 'What warranty do I get?'].map(v => `<button type="button" data-quick="${v}">${v}</button>`).join('')}</div>`,
      foot: '<div class="send"><input class="input" id="msg" maxlength="300" placeholder="Write a question" aria-label="Question"><button type="button" class="btn sm" data-msg data-main aria-label="Send">Send</button></div>',
      click: t => {
        const text = t.dataset.quick || (t.hasAttribute('data-msg') ? $('#msg').value.trim() : null);
        if (text === null) return;
        if (!text) return $('#msg').focus();
        DB.ask(requestId, gid, 'driver', text);
        askGarage(requestId, gid);
      } });
  }

  /* Book */
  function confirmStep(requestId, quoteId) {
    const db = DB.load(), r = request(requestId), q = r.quotes.find(x => x.id === quoteId);
    const g = DB.garageInfo(q.garageId), me = db.driver;
    let pay = 'garage';
    UI.show({ title: 'Book', back: () => quotes(requestId), html: `<h2>Confirm your booking</h2>
      <div class="carbox">${carBox(r.car)}</div>
      <p><b>${esc(g.name)}</b> · ${DB.JOBS[r.job].name}</p>${UI.quoteFacts(q)}
      ${UI.linesHTML(q)}
      <label class="lab" for="bName">Your name</label><input class="input" id="bName" autocomplete="name" maxlength="60" value="${esc(me.name)}">
      <label class="lab" for="bPhone">Mobile number</label><input class="input" id="bPhone" type="tel" autocomplete="tel" maxlength="16" value="${esc(me.phone)}">
      <div class="two"><div><label class="lab" for="bDate">Date</label><input class="input" id="bDate" type="date" min="${DB.day(0)}" value="${r.date > q.when ? r.date : q.when}"></div>
      <div><label class="lab" for="bSlot">Time</label><select class="input" id="bSlot">${UI.opts(DB.SLOTS, r.slot)}</select></div></div>
      <p class="lab">Payment</p><ul class="choice"><li><button type="button" data-pm="garage" aria-pressed="true">${icon('store')}<span>Pay the garage after the work</span>${icon('circle-check', 'end')}</button></li>
      <li><button type="button" data-pm="card" aria-pressed="false">${icon('credit-card')}<span>Pay now by card (demo)</span>${icon('circle-check', 'end')}</button></li></ul>
      <p class="err" id="bErr" role="alert" hidden></p>`,
      foot: '<button type="button" class="btn wide" data-confirm data-main>Confirm booking</button><p class="small">Free to cancel before work starts</p>',
      click: t => {
        if (t.dataset.pm) { pay = t.dataset.pm; $$('#sheet [data-pm]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
        if (!t.hasAttribute('data-confirm')) return;
        const root = $('#sheet .sheet-body');
        if (!UI.validate(root, [['#bName', v => v.trim().length > 1, 'Enter your name.'], ['#bPhone', DB.validPhone, 'Enter a UK phone number, for example 07700 900123.'], ['#bDate', v => v >= DB.day(0), 'Choose today or a later date.']], $('#bErr'))) return;
        const name = $('#bName').value.trim(), phone = $('#bPhone').value.trim(), date = $('#bDate').value, slot = $('#bSlot').value;
        DB.update(d => { d.driver.name = name; d.driver.phone = phone; const rr = d.requests.find(x => x.id === requestId); rr.customer = name; rr.phone = phone; });
        const id = DB.book(requestId, quoteId, { date, slot });
        if (!id) return;
        if (pay === 'card') UI.pay(q.total, () => { DB.update(d => { d.bookings.find(x => x.id === id).paid = 'card'; }); done(id); });
        else done(id);
      } });
  }

  function done(id) {
    const b = DB.load().bookings.find(x => x.id === id), g = DB.garageInfo(b.garageId);
    UI.show({ title: 'Booked', html: `<div class="tick pop">${icon('check')}</div><h2>Booking sent (demo)</h2>
      <p><b>${esc(g.name)}</b></p>
      <p class="small">${DB.JOBS[b.job].name} · ${esc(UI.carName(b.car))} · ${UI.niceDate(b.date)}, ${b.slot} · ${gbp(b.total)}${b.paid ? ' · paid by demo card' : ''}</p>
      <h3 class="sub">What happens now</h3>
      <ol class="next"><li>The garage confirms your time.</li><li>You drop off, wait, or they come to you.</li><li>Follow each step, approve any extra work and see photos.</li></ol>`,
      foot: '<button type="button" class="btn wide" data-dash data-main>Track my booking</button>',
      click: t => {
        if (!t.hasAttribute('data-dash')) return;
        DB.session.set('driver');
        if (location.pathname.startsWith('/driver')) { UI.close(); location.hash = 'bookings'; }
        else location.href = '/driver#bookings';
      } });
  }

  return { open, quotes: id => quotes(id), jobTiles, trust, symptom: key => { open({ mode: 'sym', symptom: key || null }); } };
})();
