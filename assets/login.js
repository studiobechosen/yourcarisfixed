/* Demo sign-in. The details are pre-filled and nothing is checked against a server. */
(() => {
  const { $, $$ } = YCF;
  const DEMO = { driver: { email: 'driver@demo.co.uk', home: '/driver' }, garage: { email: 'garage@demo.co.uk', home: '/dashboard' }, owner: { email: 'owner@demo.co.uk', home: '/owner' } };
  $$('form[data-role]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const role = form.dataset.role, err = $('.err', form), email = $('[type=email]', form), pass = $('[type=password]', form);
    const ok = email.value.trim().toLowerCase() === DEMO[role].email && pass.value === 'demo1234';
    err.hidden = ok;
    if (!ok) { email.value = DEMO[role].email; pass.value = 'demo1234'; return; }
    DB.session.set(role);
    $('.btn', form).classList.add('busy');
    setTimeout(() => { location.href = DEMO[role].home; }, 350);
  }));
  if (new URLSearchParams(location.search).get('as') === 'garage') $('#loginGrid')?.classList.add('garage-first');
})();
