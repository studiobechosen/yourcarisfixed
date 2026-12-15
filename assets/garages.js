/* Visitor: list of garages and each garage's public page */
(() => {
  const { $, $$, esc, gbp } = YCF;
  const root = $('#garages');
  const id = new URLSearchParams(location.search).get('id');
  const all = () => ['g1', 'g2', 'g3', 'm1', 'm2'].map(DB.garageInfo);
  const photo = (g, w, h) => g.id === 'g1' && DB.load().garage.photo ? DB.load().garage.photo : DB.img(g.photo, w, h);
  const stars = g => g.reviews ? `★ ${g.rating} (${g.reviews} review${g.reviews > 1 ? 's' : ''})` : 'New on the site';
  let service = '', where = '';

  function list() {
    const found = all().filter(g => (!service || g.services.includes(service)) && (!where || (where === 'mobile') === !!g.mobile));
    const services = [...new Set(all().flatMap(g => g.services))];
    root.innerHTML = `<h1>Garages near you</h1><p class="lede">Example garages for the demo. Real local garages will be listed here.</p>
      <div class="filters"><div><label class="lab" for="fService">Service</label><select class="input" id="fService"><option value="">All services</option>${services.map(s => `<option${s === service ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
      <div><label class="lab" for="fWhere">Type</label><select class="input" id="fWhere"><option value="">All types</option><option value="garage"${where === 'garage' ? ' selected' : ''}>Garages only</option><option value="mobile"${where === 'mobile' ? ' selected' : ''}>Mobile mechanics</option></select></div></div>
      <p class="small" role="status">${found.length} found</p>
      <div class="gcards">${found.map(g => `<a class="gcard" href="/garages?id=${g.id}"><figure class="ph"><img src="${photo(g, 640, 420)}" alt="${g.mobile ? 'Mobile mechanic' : 'Workshop'} (example photo)" loading="lazy"></figure>
        <div><h3>${esc(g.name)}${DB.load().verified[g.id] ? icon('badge-check', 'tickb') : ''}</h3><p class="small">${stars(g)} · ${esc(g.area)}</p><p class="small">${g.services.slice(0, 4).map(esc).join(' · ')}</p></div></a>`).join('') || '<p class="empty">No garages match. Try another service.</p>'}</div>`;
  }

  function profile(g) {
    const own = g.id === 'g1' ? DB.load().garage : null, reviews = DB.reviewsFor(g.id);
    document.title = g.name + ' | I Need A Mechanic';
    root.innerHTML = `<p><a class="link" href="/garages">${icon('arrow-left')} All garages</a></p>
      <figure class="ph banner"><img src="${photo(g, 1200, 480)}" alt="${g.mobile ? 'Mobile mechanic' : 'Workshop'} (example photo)"></figure>
      <div class="profile">
        <div><h1>${esc(g.name)} <span class="eg">Example</span></h1><p class="lede">${stars(g)} · ${esc(g.area)}</p><p style="margin-top:14px">${esc(g.about)}</p>
          <h2>Why drivers trust them</h2>${FLOW.trust(g)}
          <h2>What happens when you book</h2><ol class="next"><li>Check-in record of mileage and any marks.</li><li>Health check you can read on your phone.</li><li>Extra work only with your approval.</li><li>Final checks, photos, invoice and warranty.</li></ol>
          <h2>Services</h2><ul class="chips">${g.services.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          <h2>Reviews</h2>${reviews.length ? reviews.map(r => `<div class="review"><p class="stars">${UI.stars(r.stars)}</p><p>${esc(r.text)}</p><p class="small">${esc(r.who)} · booked ${DB.JOBS[r.job].name.toLowerCase()}</p>${r.reply ? `<p class="note"><b>Garage reply:</b> ${esc(r.reply)}</p>` : ''}</div>`).join('')
            : `<p class="small">${g.reviews ? `${g.reviews} example reviews. Written reviews appear after real bookings.` : 'Reviews appear after bookings.'}</p>`}</div>
        <aside class="panel-card">
          <h3>Prices start with a quote</h3>
          <p class="small">Labour ${gbp(g.rate)} an hour${g.mot ? ` · MOT ${gbp(g.mot)}` : ''}</p>
          <a class="btn wide" href="/?quote" style="margin-top:14px">Get a free quote</a>
          ${own ? `<h3 class="sub">Opening hours</h3><ul class="lines"><li><span>Mon to Fri</span><span>${esc(own.hours.week)}</span></li><li><span>Saturday</span><span>${esc(own.hours.sat)}</span></li><li><span>Sunday</span><span>${esc(own.hours.sun)}</span></li></ul>
          <h3 class="sub">Find us</h3><p>${esc(own.address)}<br>${esc(own.postcode)}</p><p>${esc(own.phone)}</p>` : ''}
        </aside></div>`;
  }

  const render = () => { const g = id && all().find(x => x.id === id); if (g) profile(g); else list(); };
  root.addEventListener('change', e => {
    if (e.target.id === 'fService') service = e.target.value;
    else if (e.target.id === 'fWhere') where = e.target.value;
    else return;
    const focus = e.target.id;
    list(); $('#' + focus).focus();
  });
  addEventListener('db', render);
  render();
})();
