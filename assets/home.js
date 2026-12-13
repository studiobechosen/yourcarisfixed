/* Driver demo. All cars, garages and prices are made-up examples. Nothing is sent or stored. */
(() => {
  const { $, $$, gbp, esc, count, onSee } = YCF;

  const CARS = [
    { reg: 'BD17 XMP', name: 'BMW 320d', year: 2017, colour: 'Black', fuel: 'Diesel', mot: 42, score: 78, miles: '74,210' },
    { reg: 'FY19 XMP', name: 'Ford Fiesta', year: 2019, colour: 'Blue', fuel: 'Petrol', mot: 118, score: 86, miles: '38,940' },
    { reg: 'VG16 XMP', name: 'VW Golf', year: 2016, colour: 'Silver', fuel: 'Petrol', mot: 23, score: 71, miles: '81,600' },
    { reg: 'TY20 XMP', name: 'Toyota Yaris Hybrid', year: 2020, colour: 'White', fuel: 'Hybrid', mot: 201, score: 93, miles: '24,115' },
    { reg: 'AU18 XMP', name: 'Audi A3', year: 2018, colour: 'Grey', fuel: 'Petrol', mot: 64, score: 82, miles: '52,380' }
  ];

  // [name, hours, parts (pence)]
  const JOBS = {
    mot:      { name: 'MOT', mobile: false, mot: true, hours: 0, parts: [] },
    service:  { name: 'Service', mobile: true, hours: 1.5, parts: [['Engine oil', 4250], ['Oil filter', 990], ['Air filter', 1680]] },
    brakes:   { name: 'Brakes', mobile: true, hours: 1.4, parts: [['Brake discs (pair)', 8640], ['Brake pads (set)', 3820], ['Wear sensor', 1250]] },
    tyres:    { name: 'Tyres', mobile: true, hours: .6, parts: [['Tyres x 2', 13800], ['Valves x 2', 500], ['Old tyre disposal', 600]] },
    battery:  { name: 'Battery', mobile: true, hours: .5, parts: [['Battery', 11400]] },
    clutch:   { name: 'Clutch', mobile: false, hours: 5, parts: [['Clutch kit', 18900], ['Gearbox oil', 2400]] },
    exhaust:  { name: 'Exhaust', mobile: false, hours: 1.2, parts: [['Rear silencer', 9600], ['Clamps and seals', 1400]] },
    warning:  { name: 'Warning light', mobile: true, hours: 1, parts: [], note: 'This price finds the fault. Any repair is quoted before work starts.' },
    aircon:   { name: 'Air-con', mobile: true, hours: .8, parts: [['Refrigerant gas', 4200], ['Leak dye', 600]] },
    body:     { name: 'Bodywork', mobile: false, hours: 3, parts: [['Paint and materials', 8500]], note: 'Bodywork prices are confirmed after the garage sees a photo.' },
    diag:     { name: 'Diagnostics', mobile: true, hours: 1, parts: [] },
    unsure:   { name: 'Not sure', mobile: true, hours: .75, parts: [], note: 'This price is for a check-over. Any repair is quoted before work starts.' }
  };

  const GARAGES = [
    { name: 'Garage A, Walmley', rate: 6000, factor: 1, rating: '4.9', reviews: 132, when: 'Tomorrow, 8:30am', miles: 1.2 },
    { name: 'Garage B, Boldmere', rate: 6600, factor: 1.06, rating: '4.8', reviews: 87, when: 'Thursday, 10:00am', miles: 2.4 },
    { name: 'Garage C, Erdington', rate: 5600, factor: 1.1, rating: '4.6', reviews: 54, when: 'Friday, 9:00am', miles: 3.1 }
  ];
  const MOBILE = [
    { name: 'Mobile mechanic D', rate: 5800, factor: 1, rating: '4.9', reviews: 61, when: 'Tomorrow, at your door', miles: 2.0 },
    { name: 'Mobile mechanic E', rate: 6400, factor: 1.05, rating: '4.7', reviews: 39, when: 'Thursday, at your door', miles: 3.8 }
  ];

  function quote(key, g) {
    const j = JOBS[key];
    const lines = j.parts.map(([n, p]) => [n, Math.round(p * g.factor)]);
    let extraNoVat = 0;
    if (j.mot) {
      // The MOT test fee has no VAT. £54.85 is the legal maximum for a car.
      extraNoVat = g === GARAGES[0] ? 4500 : g === GARAGES[1] ? 4999 : 5485;
      lines.push(['MOT test fee (no VAT)', extraNoVat]);
    } else {
      lines.push([`Labour ${j.hours} hrs × £${g.rate / 100}`, Math.round(j.hours * g.rate)]);
    }
    const sub = lines.reduce((s, l) => s + l[1], 0);
    const vat = Math.round((sub - extraNoVat) * .2);
    return { g, lines, vat, total: sub + vat };
  }

  const linesHTML = q => `<ul class="lines">${q.lines.map(l => `<li><span>${l[0]}</span><span>${gbp(l[1])}</span></li>`).join('')}
    ${q.vat ? `<li class="vat"><span>VAT 20%</span><span>${gbp(q.vat)}</span></li>` : ''}
    <li class="total"><span>Total</span><span>${gbp(q.total)}</span></li></ul>`;

  // Pin position: the local average sits at 65% of the bar
  const pinAt = (total, avg) => Math.max(6, Math.min(94, 65 + (total - avg) / avg * 150));
  const meterHTML = (q, avg) => {
    const diff = avg - q.total;
    const word = Math.abs(diff) < avg * .03 ? 'About the local average'
      : diff > 0 ? `<strong>${gbp(diff)} below</strong> the local average` : `${gbp(-diff)} above the local average`;
    return `<div class="meter"><div class="bar"><span class="avg"></span><span class="pin" data-at="${pinAt(q.total, avg)}"></span></div>
      <p>${word} of ${gbp(avg)} <span class="eg">Example</span></p></div>`;
  };
  const movePins = root => requestAnimationFrame(() => requestAnimationFrame(() =>
    $$('.pin', root).forEach(p => { p.style.left = p.dataset.at + '%'; })));

  /* ---------- reg helpers ---------- */
  const clean = v => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const validReg = v => /^[A-Z0-9]{2,7}$/.test(clean(v)) && /\d/.test(v) && /[A-Za-z]/.test(v);
  const validPostcode = v => /^[A-Z]{1,2}\d[A-Z\d]?\s*(\d[A-Z]{2})?$/i.test(v.trim());
  const inArea = v => /^B\s*(23|24|44|72|73|74|75|76)(\s|\d[A-Z]{2}|$)/i.test(v.trim());
  function findCar(reg) {
    const r = clean(reg);
    const exact = CARS.find(c => clean(c.reg) === r);
    if (exact) return { ...exact, exact: true };
    const i = [...r].reduce((s, c) => s + c.charCodeAt(0), 0) % CARS.length;
    return { ...CARS[i], exact: false };
  }
  const motDate = days => new Date(Date.now() + days * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

  /* ---------- request sheet ---------- */
  const dlg = $('#request'), body = $('.sheet-body', dlg), foot = $('.sheet-foot', dlg),
    label = $('#stepLabel'), prog = $('.prog i', dlg), back = $('#back');
  const s = { reg: '', postcode: '', mobile: false, car: null, job: null, pick: null, step: 'details', extra: null };
  let timer;

  const jobTiles = () => Object.entries(JOBS).map(([k, j]) =>
    `<li><button type="button" class="tile" data-pick="${k}" aria-pressed="${s.job === k}">
      <svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-${k}"/></svg>${j.name}</button></li>`).join('');

  const STEPS = {
    details: { n: 1, label: 'Step 1 of 3 · Your car', render: () => `
      <h2 tabindex="-1">Which car is it?</h2>
      <p class="small">Free for drivers. No card needed.</p>
      <label class="lab" for="sReg">Number plate</label>
      <div class="field plate" style="margin:0"><span class="dot"><span class="gb">UK</span></span><input id="sReg" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="Enter your reg" value="${esc(s.reg)}"></div>
      <label class="lab" for="sPost">Postcode</label>
      <input class="input" id="sPost" autocomplete="postal-code" maxlength="8" placeholder="e.g. B75 7BU" value="${esc(s.postcode)}">
      <p class="err" id="sErr" role="alert" hidden></p>
      <p style="margin-top:8px"><button type="button" class="link" data-act="example">Use an example car</button></p>`,
      foot: () => `<button type="button" class="btn wide" data-act="details">See my car</button>` },

    job: { n: 2, label: 'Step 2 of 3 · The job', render: () => {
      const c = s.car;
      return `<h2 tabindex="-1">What does it need?</h2>
      <div class="carbox"><span class="reg">${esc(c.exact ? c.reg : clean(s.reg))}</span><div><b>${c.name} <span class="eg">Example</span></b><span class="small">${c.year} · ${c.colour} · ${c.fuel}</span></div></div>
      ${c.exact ? '' : '<p class="note">This preview can’t look up real number plates yet, so we’re showing an example car.</p>'}
      <p class="note ok">MOT due in <b>${c.mot} days</b> (${motDate(c.mot)}) · Health score <b>${c.score}/100</b></p>
      ${s.postcode && !inArea(s.postcode) ? '<p class="note">We’re starting in Sutton Coldfield and North Birmingham. You can still try the preview.</p>' : ''}
      <ul class="tiles">${jobTiles()}</ul>
      <label class="lab" for="sNote">Anything else? (optional)</label>
      <textarea id="sNote" maxlength="300" placeholder="e.g. Squeaking noise when I brake"></textarea>`;
    }, foot: () => `<button type="button" class="btn wide" data-act="quotes" ${s.job ? '' : 'disabled'}>Get quotes</button>
      <p class="small">Price before you commit</p>` },

    quotes: { n: 3, label: 'Step 3 of 3 · Quotes', render: () => `<h2 tabindex="-1">Finding quotes…</h2>
      <div class="quotes"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`, foot: () => '' },

    booked: { n: 3, label: 'Your booking', render: () => {
      const q = s.pick, j = JOBS[s.job];
      return `<div class="tick pop" aria-hidden="true"></div><h2 tabindex="-1">Booked (preview)</h2>
      <p>${esc(q.g.name)} · ${q.g.when}</p>
      <p class="small">${j.name} · ${s.car.name} · ${gbp(q.total)}. Nothing has really been booked or charged.</p>
      <ol class="track">
        <li class="done"><div><b>Request sent</b><span class="small">Your car and job details</span></div></li>
        <li class="done"><div><b>Booking confirmed</b><span class="small">Live garages confirm within 2 hours</span></div></li>
        <li class="now"><div><b>In the workshop</b><span class="small">Next: see how extra work is approved</span></div></li>
        <li><div><b>Fixed, with photo proof</b></div></li>
      </ol>`;
    }, foot: () => `<button type="button" class="btn wide" data-act="extra">Show me: extra work</button>` },

    extra: { n: 3, label: 'Your booking', render: () => `<h2 tabindex="-1">The garage found something</h2>
      <p class="small">Nothing extra happens unless you say yes.</p>
      <div class="extra">
        <b>Wiper blades are split</b> <span class="eg">Example</span>
        <figure class="ph wide-ph" style="margin:10px 0"><img alt="Example photo from the workshop" src="https://images.unsplash.com/photo-1771340742493-52fbd5476ccb?auto=format&fit=crop&w=700&q=70"></figure>
        <ul class="lines"><li><span>Wiper blades (pair)</span><span>£18.00</span></li><li class="vat"><span>VAT 20%</span><span>£3.60</span></li><li class="total"><span>Extra</span><span>£21.60</span></li></ul>
      </div>`, foot: () => `<div class="q-act" style="margin:0"><button type="button" class="btn line" data-act="decline">No thanks</button><button type="button" class="btn" data-act="approve">Approve £21.60</button></div>` },

    done: { n: 3, label: 'Your booking', render: () => {
      const total = s.pick.total + (s.extra ? 2160 : 0);
      return `<div class="tick pop" aria-hidden="true"></div><h2 tabindex="-1">Your car is fixed</h2>
      <p>${s.extra ? 'You approved the extra work.' : 'You said no to the extra work, so it wasn’t done.'} Total: <b>${gbp(total)}</b></p>
      <div class="pair">
        <figure><div class="ph"><img alt="" src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=400&q=70"></div><figcaption>Before (example photo)</figcaption></figure>
        <figure><div class="ph"><img alt="" src="https://images.unsplash.com/photo-1771340012378-3c86cb649193?auto=format&fit=crop&w=400&q=70"></div><figcaption>After (example photo)</figcaption></figure>
      </div>
      <ol class="track">
        <li class="done"><div><b>Booking confirmed</b></div></li>
        <li class="done"><div><b>Work done</b></div></li>
        <li class="done"><div><b>Photo proof sent</b></div></li>
      </ol>
      <p class="note">Only drivers who booked can leave a review.</p>`;
    }, foot: () => `<button type="button" class="btn wide" data-act="close">Finish</button>` }
  };

  const PREV = { job: 'details', quotes: 'job', booked: 'quotes', extra: 'booked' };

  function go(step, isBack) {
    clearTimeout(timer);
    s.step = step;
    const v = STEPS[step];
    label.textContent = v.label;
    prog.style.width = (step === 'done' ? 100 : ['booked', 'extra'].includes(step) ? 100 : v.n * 33.4 - (step === 'quotes' ? 4 : 0)) + '%';
    back.style.visibility = PREV[step] ? 'visible' : 'hidden';
    body.innerHTML = `<div class="step${isBack ? ' back' : ''}">${v.render()}</div>`;
    foot.innerHTML = v.foot();
    foot.hidden = !foot.innerHTML;
    body.scrollTop = 0;
    $$('img', body).forEach(i => i.addEventListener('error', () => { i.style.visibility = 'hidden'; }));
    if (step !== 'details') $('h2', body)?.focus({ preventScroll: true });
    if (step === 'quotes') timer = setTimeout(showQuotes, 1100);
  }

  function showQuotes() {
    const j = JOBS[s.job];
    const mobile = s.mobile && j.mobile;
    const list = (mobile ? MOBILE : GARAGES).map(g => quote(s.job, g)).sort((a, b) => a.total - b.total);
    const avg = Math.round(list.reduce((t, q) => t + q.total, 0) / list.length * 1.04);
    s.list = list;
    body.innerHTML = `<div class="step"><h2 tabindex="-1">${list.length} quotes for ${j.name.toLowerCase() === 'mot' ? 'your MOT' : j.name.toLowerCase()}</h2>
      <p class="small">Example quotes. Live garages usually reply in about 2 hours.</p>
      ${s.mobile && !j.mobile ? '<p class="note">This job needs a garage ramp, so we’re showing garages.</p>' : ''}
      ${j.note ? `<p class="note">${j.note}</p>` : ''}
      <div class="quotes">${list.map((q, i) => `
        <article class="q${i ? '' : ' best'}" style="animation-delay:${i * 110}ms">
          ${i ? '' : '<span class="pill">Lowest price</span>'}
          <div class="q-top"><div><h3>${q.g.name}</h3><p class="meta">★ ${q.g.rating} (${q.g.reviews} reviews) · ${q.g.miles} miles<br>${q.g.when}</p></div><div class="q-price" data-total="${q.total}">${gbp(q.total)}</div></div>
          ${meterHTML(q, avg)}
          <div class="q-detail" id="d${i}" hidden>${linesHTML(q)}</div>
          <div class="q-act"><button type="button" class="btn alt sm" data-detail="${i}" aria-expanded="false" aria-controls="d${i}">See every line</button><button type="button" class="btn sm" data-book="${i}">Book</button></div>
        </article>`).join('')}</div></div>`;
    $$('.q-price', body).forEach(el => count(el, +el.dataset.total, gbp));
    movePins(body);
    $('h2', body).focus({ preventScroll: true });
  }

  function open(preset = {}) {
    Object.assign(s, preset, { extra: null, pick: null });
    if (!dlg.open) { dlg.showModal(); document.documentElement.style.overflow = 'hidden'; }
    if (s.car && validReg(s.reg)) go('job'); else go('details');
  }
  dlg.addEventListener('close', () => { clearTimeout(timer); document.documentElement.style.overflow = ''; });

  function submitDetails(regEl, postEl, errEl) {
    const reg = regEl.value, post = postEl.value;
    const bad = !validReg(reg) ? [regEl, 'Enter your number plate, for example BD17 XMP.']
      : !validPostcode(post) ? [postEl, 'Enter your postcode, for example B75 7BU.'] : null;
    [regEl, postEl].forEach(el => { el.closest('.field')?.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
    errEl.hidden = !bad;
    if (bad) {
      errEl.textContent = bad[1];
      bad[0].setAttribute('aria-invalid', 'true');
      bad[0].closest('.field')?.classList.add('bad');
      bad[0].focus();
      return false;
    }
    s.reg = reg.trim().toUpperCase(); s.postcode = post.trim().toUpperCase(); s.car = findCar(reg);
    return true;
  }

  dlg.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'close' || t.dataset.act === 'close') return dlg.close();
    if (t.id === 'back') { s.note = $('#sNote')?.value; return go(PREV[s.step], true); }
    if (t.dataset.pick) {
      s.job = t.dataset.pick;
      $$('[data-pick]', body).forEach(b => b.setAttribute('aria-pressed', b === t));
      $('[data-act=quotes]', foot).disabled = false;
      return;
    }
    if (t.dataset.detail) {
      const d = $('#d' + t.dataset.detail, body);
      d.hidden = !d.hidden;
      t.setAttribute('aria-expanded', !d.hidden);
      t.textContent = d.hidden ? 'See every line' : 'Hide lines';
      return;
    }
    if (t.dataset.book) {
      s.pick = s.list[+t.dataset.book];
      t.classList.add('busy');
      timer = setTimeout(() => go('booked'), 600);
      return;
    }
    const act = t.dataset.act;
    if (act === 'example') { $('#sReg').value = CARS[0].reg; $('#sPost').value = 'B75 7BU'; }
    if (act === 'details' && submitDetails($('#sReg'), $('#sPost'), $('#sErr'))) go('job');
    if (act === 'quotes' && s.job) go('quotes');
    if (act === 'extra') go('extra');
    if (act === 'approve' || act === 'decline') { s.extra = act === 'approve'; go('done'); }
  });
  dlg.addEventListener('keydown', e => {
    if (e.key === 'Enter' && s.step === 'details' && e.target.tagName === 'INPUT') { e.preventDefault(); $('[data-act=details]', foot).click(); }
  });

  /* ---------- hero form ---------- */
  const hReg = $('#reg'), hPost = $('#postcode');
  $('#heroForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!submitDetails(hReg, hPost, $('#heroErr'))) return;
    const btn = $('#heroBtn');
    btn.classList.add('busy');
    setTimeout(() => { btn.classList.remove('busy'); open(); }, 500);
  });
  $('#example').addEventListener('click', () => {
    hReg.value = CARS[0].reg; hPost.value = 'B75 7BU';
    $('#heroErr').hidden = true;
    $$('.fields .field').forEach(f => f.classList.remove('bad'));
    $('#heroBtn').focus();
  });
  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    s.mobile = b.dataset.mode === 'mobile';
    $$('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b));
  }));
  $('#changeArea').addEventListener('click', () => { hPost.value = ''; hPost.focus(); });

  // Job tiles on the page
  $('#pageTiles').innerHTML = jobTiles();
  $('#pageTiles').addEventListener('click', e => {
    const t = e.target.closest('[data-pick]');
    if (t) open({ job: t.dataset.pick });
  });
  $$('[data-open]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    if (!s.car && validReg(hReg.value) && validPostcode(hPost.value)) submitDetails(hReg, hPost, $('#heroErr'));
    open();
  }));

  /* ---------- MOT reminder ---------- */
  $('#motForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#motReg'), out = $('#motOut'), err = $('#motErr');
    const ok = validReg(input.value);
    err.hidden = ok;
    input.closest('.field').classList.toggle('bad', !ok);
    if (!ok) { out.hidden = true; input.focus(); return; }
    const c = findCar(input.value);
    out.hidden = false;
    $('#motCar').textContent = `${c.name} ${c.year} (example car)`;
    $('#motDate').textContent = `That’s ${motDate(c.mot)}`;
    count($('#motDays'), c.mot);
  });

  /* ---------- example quote and health score ---------- */
  const sample = quote('brakes', GARAGES[0]);
  $('#sampleLines').innerHTML = linesHTML(sample) + meterHTML(sample, 28622);
  onSee($('#sampleLines'), () => movePins($('#sampleLines')));
  onSee($('#health'), () => { $('.gauge i').style.width = '78%'; });
})();
