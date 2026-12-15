/* Home page */
(() => {
  const { $, $$ } = YCF;
  const hReg = $('#reg'), hPost = $('#postcode');
  const fromHero = extra => ({ reg: DB.validReg(hReg.value) ? DB.prettyReg(hReg.value) : '', postcode: hPost.value.trim().toUpperCase(), ...extra });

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
  document.addEventListener('click', e => {
    if (e.target.closest('#sheet') || !e.target.closest('[data-open]')) return;
    e.preventDefault();
    FLOW.open(fromHero());
  });

  // Menu and footer links: /?quote, /?quote=brakes, /?quote=mobile
  function fromLink(search) {
    const q = new URLSearchParams(search).get('quote');
    if (q === null) return false;
    FLOW.open(fromHero(q === 'mobile' ? { mobile: true } : DB.JOBS[q] ? { job: q } : {}));
    return true;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="/?quote"]');
    if (!a) return;
    e.preventDefault();
    fromLink(a.getAttribute('href').slice(1));
  });
  if (fromLink(location.search)) history.replaceState(null, '', location.pathname);
})();
