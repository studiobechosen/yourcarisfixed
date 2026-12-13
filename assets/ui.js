/* Shared pieces used by the request flow and both dashboards */
window.UI = (() => {
  const { $, $$, gbp, esc } = YCF;

  const niceDate = iso => {
    const d = new Date(iso + 'T12:00:00');
    const diff = Math.round((d - new Date(DB.day(0) + 'T12:00:00')) / 864e5);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };
  const daysTo = iso => Math.round((new Date(iso) - new Date(DB.day(0))) / 864e5);
  const carName = c => `${c.make} ${c.model} ${c.year}`;
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
  const STATUS = { pending: ['Waiting for garage', 'warn'], confirmed: ['Confirmed', ''], workshop: ['In the workshop', 'warn'], done: ['Fixed', ''], cancelled: ['Cancelled', 'grey'] };
  const pill = (s, forGarage) => `<span class="pill ${STATUS[s][1]}">${forGarage && s === 'pending' ? 'Needs accepting' : STATUS[s][0]}</span>`;

  const linesHTML = q => `<ul class="lines">${q.lines.map(l => `<li><span>${esc(l[0])}</span><span>${gbp(l[1])}</span></li>`).join('')}
    ${q.vat ? `<li class="vat"><span>VAT 20%</span><span>${gbp(q.vat)}</span></li>` : ''}
    <li class="total"><span>Total</span><span>${gbp(q.total)}</span></li></ul>`;

  // The local average sits at 65% of the bar
  const meterHTML = (total, avg) => {
    const diff = avg - total;
    const at = Math.max(6, Math.min(94, 65 - diff / avg * 150));
    const word = Math.abs(diff) < avg * .03 ? 'About the local average'
      : diff > 0 ? `<strong>${gbp(diff)} below</strong> the local average` : `${gbp(-diff)} above the local average`;
    return `<div class="meter"><div class="bar"><span class="avg"></span><span class="pin" data-at="${at}"></span></div>
      <p>${word} of ${gbp(avg)} <span class="eg">Example</span></p></div>`;
  };
  const movePins = root => requestAnimationFrame(() => requestAnimationFrame(() =>
    $$('.pin', root).forEach(p => { p.style.left = p.dataset.at + '%'; })));

  let toastTimer;
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('p'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); }
    // Inside an open dialog the toast must live in the dialog to stay visible
    ($('dialog[open]') || document.body).appendChild(t);
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  /* ---------- one sheet dialog for every form ---------- */
  let dlg, onClose;
  function sheet() {
    if (dlg) return dlg;
    document.body.insertAdjacentHTML('beforeend', `<dialog class="sheet" id="sheet" aria-labelledby="sheetTitle">
      <div class="sheet-top"><div class="sheet-bar"><button type="button" class="round" data-x="back" aria-label="Back">←</button><span id="sheetTitle"></span><button type="button" class="round" data-x="close" aria-label="Close">×</button></div><div class="prog" aria-hidden="true"><i></i></div></div>
      <div class="sheet-body"></div><div class="sheet-foot"></div></dialog>`);
    dlg = $('#sheet');
    dlg.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.x === 'close') return dlg.close();
      if (t.dataset.x === 'back') return dlg.view.back?.();
      dlg.view.click?.(t, e);
    });
    dlg.addEventListener('input', e => dlg.view.input?.(e.target));
    dlg.addEventListener('change', e => dlg.view.change?.(e.target));
    dlg.addEventListener('submit', e => e.preventDefault());
    dlg.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('[data-main]', dlg)?.click(); }
    });
    dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; onClose?.(); });
    return dlg;
  }
  // view: {title, html, foot, progress, back, click(btn), input(el), change(el), ready(root)}
  function show(view) {
    const d = sheet();
    d.view = view;
    $('#sheetTitle', d).textContent = view.title;
    $('[data-x=back]', d).style.visibility = view.back ? 'visible' : 'hidden';
    $('.prog', d).style.visibility = view.progress ? 'visible' : 'hidden';
    if (view.progress) $('.prog i', d).style.width = view.progress + '%';
    const body = $('.sheet-body', d), foot = $('.sheet-foot', d);
    body.innerHTML = `<div class="step">${view.html}</div>`;
    foot.innerHTML = view.foot || '';
    foot.hidden = !view.foot;
    if (!d.open) { d.showModal(); document.documentElement.style.overflow = 'hidden'; }
    body.scrollTop = 0;
    const h = $('h2', body);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    movePins(body);
    view.ready?.(body);
  }
  const close = () => dlg?.open && dlg.close();

  function confirm(title, text, yes, fn) {
    show({ title: 'Please confirm', html: `<h2>${title}</h2><p>${text}</p>`,
      foot: `<div class="q-act" style="margin:0"><button type="button" class="btn line" data-x="close">Keep it</button><button type="button" class="btn" data-yes data-main>${yes}</button></div>`,
      click: t => { if (t.hasAttribute('data-yes')) { close(); fn(); } } });
  }

  // Demo payment. Card details are never read into storage or sent anywhere.
  const TEST_CARD = '4242 4242 4242 4242';
  function pay(amount, done) {
    const fill = root => { $('#cName', root).value = 'Demo Customer'; $('#cNum', root).value = TEST_CARD; $('#cExp', root).value = '12/30'; $('#cCvc', root).value = '123'; };
    show({ title: 'Demo payment', html: `<h2>Pay ${gbp(amount)}</h2>
      <p class="note"><b>Demo card. No money moves.</b> These are made-up card details. Please don’t type a real card.</p>
      <label class="lab" for="cName">Name on card</label><input class="input" id="cName" autocomplete="off">
      <label class="lab" for="cNum">Card number</label><input class="input" id="cNum" inputmode="numeric" autocomplete="off" maxlength="19">
      <div class="two"><div><label class="lab" for="cExp">Expiry</label><input class="input" id="cExp" autocomplete="off" maxlength="5"></div>
      <div><label class="lab" for="cCvc">Security code</label><input class="input" id="cCvc" inputmode="numeric" autocomplete="off" maxlength="3"></div></div>
      <p class="err" id="cErr" role="alert" hidden style="margin-top:12px">This is a demo, so only the demo card works. No real card is ever used.</p>
      <p><button type="button" class="link" data-fill>Use the demo card again</button></p>`,
      foot: `<button type="button" class="btn wide" data-pay data-main>Pay ${gbp(amount)} (demo)</button>`,
      ready: fill,
      click: t => {
        const root = $('.sheet-body', sheet());
        if (t.hasAttribute('data-fill')) { fill(root); $('#cErr', root).hidden = true; }
        if (t.hasAttribute('data-pay')) {
          const ok = $('#cNum', root).value.replace(/\s/g, '') === TEST_CARD.replace(/\s/g, '');
          $('#cErr', root).hidden = ok;
          if (!ok) return;
          t.classList.add('busy');
          setTimeout(done, 700);
        }
      } });
  }

  // Shrink a chosen photo so it fits in browser storage
  function readPhoto(file) {
    return new Promise((res, rej) => {
      if (!file?.type.startsWith('image/')) return rej(new Error('Please choose a photo.'));
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, 640 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', .7));
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That photo could not be read.')); };
      im.src = url;
    });
  }

  const opts = (list, sel) => list.map(v => `<option${String(v) === String(sel) ? ' selected' : ''}>${v}</option>`).join('');

  // Show the first problem next to its field. checks: [[selector, test, message]]
  function validate(root, checks, errEl) {
    $$('[aria-invalid]', root).forEach(i => { i.removeAttribute('aria-invalid'); i.closest('.field')?.classList.remove('bad'); });
    const bad = checks.find(([s, ok]) => !ok($(s, root).value));
    errEl.hidden = !bad;
    if (!bad) return true;
    const el = $(bad[0], root);
    errEl.textContent = bad[2];
    el.setAttribute('aria-invalid', 'true');
    el.closest('.field')?.classList.add('bad');
    el.focus();
    return false;
  }

  return { niceDate, daysTo, carName, stars, pill, STATUS, linesHTML, meterHTML, movePins, toast, show, close, confirm, pay, readPhoto, opts, validate,
    onClose: fn => { onClose = fn; } };
})();
