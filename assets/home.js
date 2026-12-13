/* Home page */
(() => {
  const { $, $$, count, onSee, esc } = YCF;
  const hReg = $('#reg'), hPost = $('#postcode');
  let mobile = false;

  const fromHero = extra => ({ reg: DB.validReg(hReg.value) ? DB.prettyReg(hReg.value) : '', postcode: hPost.value.trim().toUpperCase(), mobile, ...extra });

  $('#heroForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!UI.validate($('#heroForm'), [['#reg', DB.validReg, 'Enter your number plate, for example BD17 XMP.'], ['#postcode', DB.validPostcode, 'Enter your postcode, for example B75 7BU.']], $('#heroErr'))) return;
    const btn = $('#heroBtn');
    btn.classList.add('busy');
    setTimeout(() => { btn.classList.remove('busy'); FLOW.open(fromHero()); }, 450);
  });
  $('#example').addEventListener('click', () => {
    hReg.value = 'BD17 XMP'; hPost.value = 'B75 7BU';
    $('#heroErr').hidden = true;
    $$('#heroForm .field').forEach(f => f.classList.remove('bad'));
    $('#heroBtn').focus();
  });
  $$('#heroSeg button').forEach(b => b.addEventListener('click', () => {
    mobile = b.dataset.mode === 'mobile';
    $$('#heroSeg button').forEach(x => x.setAttribute('aria-pressed', x === b));
  }));
  $('#changeArea').addEventListener('click', () => { hPost.value = ''; hPost.focus(); });

  $('#pageTiles').innerHTML = FLOW.jobTiles(null);
  document.addEventListener('click', e => {
    if (e.target.closest('#sheet')) return;
    const t = e.target.closest('[data-job], [data-open], [data-symptom]');
    if (!t) return;
    e.preventDefault();
    if (t.dataset.symptom !== undefined) return FLOW.open({ ...fromHero(), mode: 'sym', symptom: t.dataset.symptom || null });
    FLOW.open(fromHero({ ...(t.dataset.job ? { job: t.dataset.job } : {}), ...(t.dataset.mobile !== undefined ? { mobile: true } : {}) }));
  });
  // Links from other pages: /?quote or /?quote=brakes or /?help
  const q = new URLSearchParams(location.search);
  if (q.has('quote') || q.has('help')) {
    FLOW.open(q.has('help') ? { mode: 'sym' } : DB.JOBS[q.get('quote')] ? { job: q.get('quote') } : {});
    history.replaceState(null, '', location.pathname);
  }

  $('#motForm').addEventListener('submit', e => {
    e.preventDefault();
    const out = $('#motOut');
    if (!UI.validate($('#motForm'), [['#motReg', DB.validReg, 'Enter your number plate, for example FY19 XMP.']], $('#motErr'))) { out.hidden = true; return; }
    const c = DB.lookup($('#motReg').value), days = UI.daysTo(c.mot);
    out.hidden = false;
    $('#motCar').textContent = `${c.reg} · ${UI.carName(c)} · demo details`;
    $('#motDate').textContent = 'That’s ' + new Date(c.mot).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    count($('#motDays'), Math.max(0, days));
    $('#motQuote').onclick = () => FLOW.open({ reg: c.reg, postcode: hPost.value.trim(), job: 'mot' });
  });

  const sample = DB.totals([['Brake discs (pair)', 8640], ['Brake pads (set)', 3820], ['Wear sensor', 1250], ['Labour 1.4 hrs × £60', 8400]]);
  $('#sampleLines').innerHTML = UI.linesHTML(sample) + UI.meterHTML(sample.total, 28622);
  onSee($('#sampleLines'), () => UI.movePins($('#sampleLines')));

  $('#contactForm').addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target;
    if (!UI.validate(form, [['#mName', v => v.trim().length > 1, 'Enter your name.'], ['#mEmail', DB.validEmail, 'Enter an email address, for example name@example.com.'], ['#mText', v => v.trim().length > 4, 'Tell us how we can help.']], $('#mErr'))) return;
    DB.update(db => { db.contacts.unshift({ id: DB.uid('c'), name: $('#mName').value.trim(), email: $('#mEmail').value.trim(), text: $('#mText').value.trim(), at: Date.now() }); });
    $('#contactDone').innerHTML = `<div class="tick pop">${icon('check')}</div><h3>Thanks, ${esc($('#mName').value.trim())}</h3><p>This is a demo, so your message stays in this browser. The site owner demo shows it.</p><button type="button" class="btn line sm" style="margin-top:14px">Write another</button>`;
    form.hidden = true; $('#contactDone').hidden = false;
    $('#contactDone button').onclick = () => { form.reset(); form.hidden = false; $('#contactDone').hidden = true; };
  });
})();
