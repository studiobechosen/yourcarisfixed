/* For-garages page: demo sign-up that opens the garage dashboard with your details */
(() => {
  const { $ } = YCF;
  const form = $('#joinForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!UI.validate(form, [
      ['#gName', v => v.trim().length > 1, 'Enter your garage name.'],
      ['#gPost', v => /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(v.trim()), 'Enter a full postcode, for example B75 7BU.'],
      ['#gPhone', v => /^(\+44|0)7\d{9}$/.test(v.replace(/[\s()-]/g, '')), 'Enter a UK mobile number, starting 07.']
    ], $('#joinErr'))) return;
    DB.update(db => { Object.assign(db.garage, { name: $('#gName').value.trim(), postcode: $('#gPost').value.trim().toUpperCase(), phone: $('#gPhone').value.trim() }); db.verified.g1 = false; });
    DB.session.set('garage');
    $('.btn', form).classList.add('busy');
    setTimeout(() => { location.href = '/dashboard#profile'; }, 500);
  });
})();
