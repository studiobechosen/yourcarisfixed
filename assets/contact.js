/* Help page: demo contact form, shown to the site owner */
(() => {
  const { $, esc } = YCF;
  const form = $('#contactForm'), done = $('#contactDone');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!UI.validate(form, [['#mName', v => v.trim().length > 1, 'Enter your name.'], ['#mEmail', DB.validEmail, 'Enter an email address, for example name@example.com.'], ['#mText', v => v.trim().length > 4, 'Tell us how we can help.']], $('#mErr'))) return;
    DB.update(db => { db.contacts.unshift({ id: DB.uid('c'), name: $('#mName').value.trim(), email: $('#mEmail').value.trim(), text: $('#mText').value.trim(), at: Date.now() }); });
    done.innerHTML = `<div class="tick pop">${icon('check')}</div><h3>Thanks, ${esc($('#mName').value.trim())}</h3><p>This is a demo, so your message stays in this browser.</p><button type="button" class="btn line sm" style="margin-top:14px">Write another</button>`;
    form.hidden = true; done.hidden = false;
    $('button', done).onclick = () => { form.reset(); form.hidden = false; done.hidden = true; };
  });
})();
