/* Demo data layer. Everything lives in this browser only (localStorage). Nothing is sent to a server.
   To go live, replace load/save with calls to a real back end. */
window.DB = (() => {
  const KEY = 'ycf.db.v2', SKEY = 'ycf.session';
  const mem = {};
  const ls = {
    get(k) { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { return false; } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* private mode */ } }
  };
  const uid = p => p + Math.random().toString(36).slice(2, 8);
  const day = n => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
  const img = (id, w = 800, h = 500) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}&h=${h}`;

  // Each photo has one job on the site
  const PHOTO = {
    g1: '1792793176006-a7b35e29c7e1', g2: '1792792963003-e45290c28443', g3: '1786489283327-2fbcb441a82e',
    m1: '1473655587843-eda8944061e8', m2: '1708745427274-d5de5122fd57',
    wiper: '1663041538617-a691d57bf5e4', discOld: '1613214150384-14921ff659b2', discNew: '1760317890314-e964ffd7e6a6'
  };

  const JOBS = {
    mot: { name: 'MOT', mobile: false, mot: true, hours: 0, parts: [] },
    service: { name: 'Service', mobile: true, hours: 1.5, parts: [['Engine oil', 4250], ['Oil filter', 990], ['Air filter', 1680]] },
    brakes: { name: 'Brakes', mobile: true, hours: 1.4, parts: [['Brake discs (pair)', 8640], ['Brake pads (set)', 3820], ['Wear sensor', 1250]] },
    tyres: { name: 'Tyres', mobile: true, hours: .6, parts: [['Tyres x 2', 13800], ['Valves x 2', 500], ['Old tyre disposal', 600]] },
    battery: { name: 'Battery', mobile: true, hours: .5, parts: [['Battery', 11400]] },
    clutch: { name: 'Clutch', mobile: false, hours: 5, parts: [['Clutch kit', 18900], ['Gearbox oil', 2400]] },
    exhaust: { name: 'Exhaust', mobile: false, hours: 1.2, parts: [['Rear silencer', 9600], ['Clamps and seals', 1400]] },
    warning: { name: 'Warning light', mobile: true, hours: 1, parts: [], note: 'This price finds the fault. Any repair is quoted before work starts.' },
    aircon: { name: 'Air-con', mobile: true, hours: .8, parts: [['Refrigerant gas', 4200], ['Leak dye', 600]] },
    body: { name: 'Bodywork', mobile: false, hours: 3, parts: [['Paint and materials', 8500]], note: 'Bodywork prices are confirmed after the garage sees a photo.' },
    diag: { name: 'Diagnostics', mobile: true, hours: 1, parts: [] },
    unsure: { name: 'Not sure', mobile: true, hours: .75, parts: [], note: 'This price is for a check-over. Any repair is quoted before work starts.' }
  };

  const OTHERS = {
    g2: { id: 'g2', name: 'Boldmere Demo Autos', area: 'Boldmere', rate: 6600, factor: 1.06, mot: 4999, rating: 4.8, reviews: 87, miles: 2.4, when: 3, photo: PHOTO.g2, services: ['MOT', 'Service', 'Brakes', 'Clutch', 'Exhaust'], about: 'Example independent garage with four ramps and a waiting area.' },
    g3: { id: 'g3', name: 'Erdington Demo Garage', area: 'Erdington', rate: 5600, factor: 1.1, mot: 5485, rating: 4.6, reviews: 54, miles: 3.1, when: 4, photo: PHOTO.g3, services: ['Service', 'Diagnostics', 'Bodywork', 'Air-con'], about: 'Example workshop for diagnostics, air-con and bodywork.' },
    m1: { id: 'm1', name: 'Demo Mobile Mechanic North', area: 'Comes to you', rate: 5800, factor: 1, mot: 0, rating: 4.9, reviews: 61, miles: 2.0, when: 1, mobile: true, photo: PHOTO.m1, services: ['Service', 'Brakes', 'Tyres', 'Battery', 'Diagnostics'], about: 'Example mobile mechanic who works at your home or office.' },
    m2: { id: 'm2', name: 'Demo Mobile Tyres & Batteries', area: 'Comes to you', rate: 6400, factor: 1.05, mot: 0, rating: 4.7, reviews: 39, miles: 3.8, when: 3, mobile: true, photo: PHOTO.m2, services: ['Tyres', 'Battery', 'Brakes', 'Warning light'], about: 'Example mobile fitting van for tyres, batteries and brakes.' }
  };

  const CARS = [
    { reg: 'BD17 XMP', make: 'BMW', model: '320d', year: 2017, colour: 'Black', fuel: 'Diesel', miles: 74210, mot: day(42), score: 78 },
    { reg: 'FY19 XMP', make: 'Ford', model: 'Fiesta', year: 2019, colour: 'Blue', fuel: 'Petrol', miles: 38940, mot: day(118), score: 86 },
    { reg: 'VG16 XMP', make: 'Volkswagen', model: 'Golf', year: 2016, colour: 'Silver', fuel: 'Petrol', miles: 81600, mot: day(23), score: 71 },
    { reg: 'TY20 XMP', make: 'Toyota', model: 'Yaris Hybrid', year: 2020, colour: 'White', fuel: 'Hybrid', miles: 24115, mot: day(201), score: 93 },
    { reg: 'AU18 XMP', make: 'Audi', model: 'A3', year: 2018, colour: 'Grey', fuel: 'Petrol', miles: 52380, mot: day(64), score: 82 }
  ];
  const MAKES = ['Audi', 'BMW', 'Citroen', 'Dacia', 'Fiat', 'Ford', 'Honda', 'Hyundai', 'Kia', 'Land Rover', 'Mazda', 'Mercedes-Benz', 'MG', 'Mini', 'Nissan', 'Peugeot', 'Renault', 'Seat', 'Skoda', 'Suzuki', 'Tesla', 'Toyota', 'Vauxhall', 'Volkswagen', 'Volvo', 'Other'];
  const COLOURS = ['Black', 'White', 'Silver', 'Grey', 'Blue', 'Red', 'Green', 'Other'];
  const FUELS = ['Petrol', 'Diesel', 'Hybrid', 'Electric'];

  /* ---------- reg helpers ---------- */
  const cleanReg = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const prettyReg = v => { const r = cleanReg(v); return /^[A-Z]{2}\d{2}[A-Z]{3}$/.test(r) ? r.slice(0, 4) + ' ' + r.slice(4) : r; };
  const validReg = v => /^[A-Z0-9]{2,7}$/.test(cleanReg(v)) && /\d/.test(v) && /[A-Za-z]/.test(v);
  const validPostcode = v => /^[A-Z]{1,2}\d[A-Z\d]?\s*(\d[A-Z]{2})?$/i.test(String(v).trim());
  const validPhone = v => /^(\+44|0)\d{9,10}$/.test(String(v).replace(/[\s()-]/g, ''));
  const validEmail = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v).trim());
  const inArea = v => /^B\s*(23|24|44|72|73|74|75|76)(\s|\d[A-Z]{2}|$)/i.test(String(v).trim());
  const hash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  // Current UK plates carry the registration year in the two digits
  const regYear = v => {
    const m = cleanReg(v).match(/^[A-Z]{2}(\d{2})[A-Z]{3}$/);
    if (!m) return null;
    const n = +m[1], y = n < 50 ? 2000 + n : 1950 + n;
    return y >= 2001 && y <= new Date().getFullYear() ? y : null;
  };
  function lookup(reg) {
    const saved = (load().cars || []).find(c => cleanReg(c.reg) === cleanReg(reg));
    if (saved) return { ...saved, known: true };
    const demo = CARS.find(c => cleanReg(c.reg) === cleanReg(reg));
    if (demo) return { ...demo, known: true };
    const h = hash(cleanReg(reg)), base = CARS[h % CARS.length];
    return { ...base, reg: prettyReg(reg), year: regYear(reg) || base.year, colour: COLOURS[h % 7], miles: 20000 + h % 70000, mot: day(14 + h % 320), score: 66 + h % 30, known: false };
  }

  /* ---------- quotes ---------- */
  const garageInfo = id => {
    if (id !== 'g1') return OTHERS[id];
    const p = load().garage, rs = reviewsFor('g1');
    return { ...p, id: 'g1', factor: 1, mot: p.motPrice, miles: 1.2, when: 1, photo: PHOTO.g1,
      rating: rs.length ? Math.round(rs.reduce((s, r) => s + r.stars, 0) / rs.length * 10) / 10 : 0, reviews: rs.length };
  };
  function totals(lines, noVat = 0) {
    const sub = lines.reduce((s, l) => s + l[1], 0);
    const vat = Math.round((sub - noVat) * .2);
    return { lines, noVat, vat, total: sub + vat };
  }
  function autoQuote(jobKey, garageId) {
    const j = JOBS[jobKey], g = garageInfo(garageId);
    let t;
    if (j.mot) t = totals([['MOT test fee (no VAT)', g.mot]], g.mot);
    else {
      const lines = j.parts.map(([n, p]) => [n, Math.round(p * g.factor)]);
      lines.push([`Labour ${j.hours} hrs × £${g.rate / 100}`, Math.round(j.hours * g.rate)]);
      t = totals(lines);
    }
    return { id: uid('q'), garageId, ...t, when: day(g.when) };
  }

  /* ---------- seed ---------- */
  function seed() {
    const now = Date.now();
    const bk = (o) => ({ extras: [], proof: {}, messages: [], paid: null, review: null, created: now, ...o });
    const req = (o) => ({ quotes: [], status: 'open', note: '', mobile: false, postcode: 'B75 7BU', declined: false, created: now, ...o });
    const q = (id, garageId, lines, noVat = 0, when = day(2)) => ({ id, garageId, ...totals(lines, noVat), when });
    const alex = { customer: 'Alex Taylor', phone: '07700 900123', mine: true };
    return {
      driver: { name: 'Alex Taylor', email: 'driver@demo.co.uk', phone: '07700 900123', postcode: 'B75 7BU', reminders: true, offers: false },
      garage: {
        name: 'Walmley Demo Garage', owner: 'Sam Carter', email: 'garage@demo.co.uk', phone: '0121 496 0123',
        address: '1 Example Road, Walmley', area: 'Walmley', postcode: 'B76 1AA', rate: 6000, motPrice: 4500, mobile: false,
        hours: { week: '8:30am to 5:30pm', sat: '9am to 1pm', sun: 'Closed' },
        services: ['MOT', 'Service', 'Brakes', 'Tyres', 'Battery', 'Clutch', 'Diagnostics'],
        about: 'Example family-run garage. We explain every job before we start it.', photo: null
      },
      cars: [CARS[0], CARS[1]],
      requests: [
        req({ ...alex, id: 'r1', job: 'mot', car: CARS[1], date: day(5), quotes: [q('q1', 'g2', [['MOT test fee (no VAT)', 4999]], 4999, day(3)), q('q2', 'g3', [['MOT test fee (no VAT)', 5485]], 5485, day(4))] }),
        req({ id: 'r2', customer: 'Jordan Lee', phone: '07700 900456', job: 'battery', car: CARS[2], date: day(2), note: 'Slow to start in the morning' }),
        req({ id: 'r3', customer: 'Priya Shah', phone: '07700 900789', job: 'diag', car: CARS[3], date: day(4), note: 'Engine light came on yesterday' })
      ],
      bookings: [
        bk({ ...alex, id: 'b1', garageId: 'g1', job: 'service', car: CARS[0], date: day(0), status: 'workshop', ...totals([['Engine oil', 4250], ['Oil filter', 990], ['Air filter', 1680], ['Labour 1.5 hrs × £60', 9000]]),
          extras: [{ id: 'e1', desc: 'Wiper blades are split', price: 1800, photo: img(PHOTO.wiper, 700, 440), status: 'pending' }],
          messages: [{ from: 'garage', text: 'Morning Alex, your car is on the ramp now.', at: now - 36e5 }] }),
        bk({ ...alex, id: 'b2', garageId: 'g1', job: 'brakes', car: CARS[0], date: day(-30), status: 'done', paid: 'card', ...totals([['Brake discs (pair)', 8640], ['Brake pads (set)', 3820], ['Wear sensor', 1250], ['Labour 1.4 hrs × £60', 8400]]),
          proof: { before: img(PHOTO.discOld, 600, 450), after: img(PHOTO.discNew, 600, 450) } }),
        bk({ id: 'b3', customer: 'Chris Morgan', phone: '07700 900222', garageId: 'g1', job: 'clutch', car: CARS[4], date: day(1), status: 'confirmed', ...totals([['Clutch kit', 18900], ['Gearbox oil', 2400], ['Labour 5 hrs × £60', 30000]]) }),
        bk({ id: 'b4', customer: 'Taylor Brooks', phone: '07700 900333', garageId: 'g1', job: 'tyres', car: CARS[2], date: day(3), status: 'pending', ...totals([['Tyres x 2', 13800], ['Valves x 2', 500], ['Old tyre disposal', 600], ['Labour 0.6 hrs × £60', 3600]]) }),
        bk({ id: 'b5', customer: 'Morgan Hill', phone: '07700 900444', garageId: 'g1', job: 'service', car: CARS[3], date: day(-12), status: 'done', paid: 'garage', ...totals([['Parts', 6920], ['Labour 1.5 hrs × £60', 9000]]),
          review: { stars: 5, text: 'Example review: clear price and the car was ready on time.', reply: '' } })
      ]
    };
  }

  /* ---------- storage ---------- */
  let cache = null;
  function load() {
    if (cache) return cache;
    try { cache = JSON.parse(ls.get(KEY)); } catch { cache = null; }
    if (!cache?.bookings) { cache = seed(); ls.set(KEY, JSON.stringify(cache)); }
    return cache;
  }
  // Change data inside fn, then save. Returns false if the browser is out of space.
  function update(fn) {
    cache = null;
    const db = load();
    const out = fn(db);
    const ok = ls.set(KEY, JSON.stringify(db));
    dispatchEvent(new Event('db'));
    return ok ? out ?? true : false;
  }
  addEventListener('storage', e => { if (e.key === KEY) { cache = null; dispatchEvent(new Event('db')); } });

  const reviewsFor = id => load().bookings.filter(b => b.garageId === id && b.review).map(b => ({ ...b.review, who: b.customer.split(' ')[0], job: b.job, bookingId: b.id }));

  const session = {
    get: () => ls.get(SKEY),
    set: role => ls.set(SKEY, role),
    clear: () => ls.del(SKEY)
  };

  /* ---------- actions shared by both sides ---------- */
  function createRequest({ car, job, note, mobile, postcode, date }) {
    const id = uid('r');
    update(db => {
      const useMobile = mobile && JOBS[job].mobile;
      const ids = useMobile ? ['m1', 'm2'] : ['g2', 'g3'];
      db.requests.unshift({ id, customer: db.driver.name, phone: db.driver.phone, mine: true, car, job, note: note || '', mobile: useMobile, postcode, date, status: 'open', declined: false, created: Date.now(), quotes: ids.map(g => autoQuote(job, g)) });
      if (!db.cars.some(c => cleanReg(c.reg) === cleanReg(car.reg))) db.cars.push(car);
    });
    return id;
  }
  function book(requestId, quoteId, extra = {}) {
    const id = uid('b');
    const ok = update(db => {
      const r = db.requests.find(x => x.id === requestId), q = r?.quotes.find(x => x.id === quoteId);
      if (!q || r.status === 'booked') return false;
      r.status = 'booked';
      db.bookings.unshift({ id, requestId, garageId: q.garageId, job: r.job, car: r.car, customer: r.customer, phone: r.phone, mine: r.mine, lines: q.lines, noVat: q.noVat, vat: q.vat, total: q.total, date: extra.date || q.when, status: 'pending', extras: [], proof: {}, messages: [], paid: null, review: null, created: Date.now() });
      return true;
    });
    return ok ? id : null;
  }
  const bookingTotal = b => b.total + b.extras.filter(e => e.status === 'approved').reduce((s, e) => s + e.price + Math.round(e.price * .2), 0);

  return { load, update, seed, session, uid, day, img, PHOTO, JOBS, OTHERS, CARS, MAKES, COLOURS, FUELS,
    cleanReg, prettyReg, validReg, validPostcode, validPhone, validEmail, inArea, regYear, lookup,
    garageInfo, totals, autoQuote, createRequest, book, bookingTotal, reviewsFor,
    reset() { ls.del(KEY); cache = null; load(); dispatchEvent(new Event('db')); } };
})();
