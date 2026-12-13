/* Demo data layer. Everything lives in this browser only (localStorage). Nothing is sent to a server.
   To go live, replace load/save with calls to a real back end. */
window.DB = (() => {
  const KEY = 'ycf.db.v3', SKEY = 'ycf.session';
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
    hands: '1615906655593-ad0386982a0f',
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
    g2: { id: 'g2', name: 'Boldmere Demo Autos', area: 'Boldmere', rate: 6600, factor: 1.06, mot: 4999, rating: 4.8, reviews: 87, miles: 2.4, when: 3, photo: PHOTO.g2, services: ['MOT', 'Service', 'Brakes', 'Clutch', 'Exhaust'], about: 'Example independent garage with four ramps and a waiting area.', years: 14, techs: 5, warranty: 12, parts: 'OE quality', courtesy: true, collect: false, creds: ['insured', 'qualified', 'mot'], reply: 'We can do this in one visit. You’re welcome to wait.' },
    g3: { id: 'g3', name: 'Erdington Demo Garage', area: 'Erdington', rate: 5600, factor: 1.1, mot: 5485, rating: 4.6, reviews: 54, miles: 3.1, when: 4, photo: PHOTO.g3, services: ['Service', 'Diagnostics', 'Bodywork', 'Air-con'], about: 'Example workshop for diagnostics, air-con and bodywork.', years: 8, techs: 3, warranty: 6, parts: 'Budget', courtesy: false, collect: true, creds: ['insured', 'qualified', 'ev'], reply: 'Happy to help. We can collect your car if that’s easier.' },
    m1: { id: 'm1', name: 'Demo Mobile Mechanic North', area: 'Comes to you', rate: 5800, factor: 1, mot: 0, rating: 4.9, reviews: 61, miles: 2.0, when: 1, mobile: true, photo: PHOTO.m1, services: ['Service', 'Brakes', 'Tyres', 'Battery', 'Diagnostics'], about: 'Example mobile mechanic who works at your home or office.', years: 6, techs: 1, warranty: 12, parts: 'OE quality', courtesy: false, collect: false, creds: ['insured', 'qualified'], reply: 'I can come to your home or work. Just leave space around the car.' },
    m2: { id: 'm2', name: 'Demo Mobile Tyres & Batteries', area: 'Comes to you', rate: 6400, factor: 1.05, mot: 0, rating: 4.7, reviews: 39, miles: 3.8, when: 3, mobile: true, photo: PHOTO.m2, services: ['Tyres', 'Battery', 'Brakes', 'Warning light'], about: 'Example mobile fitting van for tyres, batteries and brakes.', years: 4, techs: 2, warranty: 6, parts: 'Budget', courtesy: false, collect: false, creds: ['insured'], reply: 'Van is fully stocked for common sizes.' }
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

  const STAGES = ['pending', 'confirmed', 'checkedin', 'repair', 'ready', 'done'];
  const HEALTH = ['Front tyres', 'Rear tyres', 'Brakes', 'Lights', 'Wipers', 'Battery', 'Fluid levels', 'Exhaust'];
  const QC = ['All quoted work is done', 'Test drive completed', 'No warning lights showing', 'Wheel nuts and fluids checked', 'Car left clean'];
  const HOW = { dropoff: 'I’ll drop it off', wait: 'I’ll wait while it’s done', collect: 'Please collect and return it', mobile: 'Come to me' };
  const SLOTS = ['8am to 10am', '10am to 12pm', '12pm to 3pm', '3pm to 5pm'];
  const CREDS = { insured: 'Insured', qualified: 'Qualified technicians', mot: 'MOT testing station', ev: 'Hybrid and EV trained' };
  const SYMPTOMS = {
    brakes: { name: 'Noise when braking', icon: 'volume-2', job: 'brakes', q: 'What does it sound like?', a: ['Squeal', 'Grinding', 'Clicking'], danger: { Grinding: 'Grinding can mean the pads are worn through. Try not to drive until it’s checked.' } },
    start: { name: 'Won’t start', icon: 'power', job: 'battery', q: 'What happens when you try?', a: ['It clicks', 'It turns but won’t fire', 'Nothing at all'], tip: 'A mobile mechanic can come to where the car is.', mobile: true },
    light: { name: 'Warning light on', icon: 'triangle-exclamation-point', job: 'warning', q: 'What colour is the light?', a: ['Red', 'Amber', 'Not sure'], danger: { Red: 'A red light means stop when it’s safe. Don’t drive until it’s checked.' } },
    shake: { name: 'Shaking or vibration', icon: 'vibrate', job: 'tyres', q: 'When does it happen?', a: ['At higher speed', 'When braking', 'All the time'], jobFor: { 'When braking': 'brakes', 'All the time': 'diag' } },
    hot: { name: 'Overheating', icon: 'thermometer', job: 'diag', q: 'Is the temperature gauge in the red?', a: ['Yes', 'Sometimes', 'No'], danger: { Yes: 'Stop when it’s safe and switch the engine off. Driving hot can damage the engine.' } },
    cold: { name: 'Air-con not cold', icon: 'snowflake', job: 'aircon', q: 'What do you notice?', a: ['Blows warm', 'Weak airflow', 'Bad smell'] },
    fumes: { name: 'Loud exhaust or fumes', icon: 'wind', job: 'exhaust', q: 'What do you notice?', a: ['Loud noise', 'Fumes inside', 'Smoke'], danger: { 'Fumes inside': 'Fumes inside the car are dangerous. Open the windows and don’t drive until it’s checked.' } },
    gears: { name: 'Hard to change gear', icon: 'cog', job: 'clutch', q: 'What feels wrong?', a: ['Clutch slips', 'High biting point', 'Gears crunch'] },
    other: { name: 'Something else', icon: 'circle-question-mark', job: 'unsure', q: 'Is the car safe to drive?', a: ['Yes', 'No', 'Not sure'], danger: { No: 'If it doesn’t feel safe, don’t drive it. Choose a mobile mechanic or collection.' } }
  };
  const ICON_FOR = { mot: 'clipboard-check', service: 'wrench', brakes: 'disc-3', tyres: 'circle-dot', battery: 'battery-charging', clutch: 'cog', exhaust: 'wind', warning: 'triangle-exclamation-point', aircon: 'snowflake', body: 'car-front', diag: 'activity', unsure: 'circle-question-mark' };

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
    return { id: uid('q'), garageId, ...t, when: day(g.when), warranty: g.warranty, parts: g.parts, hours: j.mot ? 1 : Math.max(1, Math.ceil(j.hours + .5)), courtesy: !!g.courtesy, message: g.reply || '' };
  }

  /* ---------- seed ---------- */
  function seed() {
    const now = Date.now(), H = 36e5;
    const extra = { warranty: 12, parts: 'OE quality', hours: 2, courtesy: true, message: '' };
    const bk = o => ({ ...extra, extras: [], proof: {}, messages: [], paid: null, review: null, issue: null, checkin: null, health: null, qc: [], how: 'dropoff', slot: SLOTS[0], created: now - 48 * H, history: [{ s: 'pending', at: now - 48 * H }], ...o });
    const req = o => ({ quotes: [], status: 'open', note: '', photos: [], symptom: null, mobile: false, how: 'dropoff', slot: SLOTS[1], courtesy: false, chat: {}, postcode: 'B75 7BU', declined: false, created: now - 3 * H, ...o });
    const q = (id, garageId, lines, noVat, when) => ({ ...autoQuoteExtras(garageId), id, garageId, ...totals(lines, noVat), when });
    const alex = { customer: 'Alex Taylor', phone: '07700 900123', mine: true };
    const hist = (...s) => s.map((v, i) => ({ s: v, at: now - (s.length - i) * 5 * H }));
    return {
      driver: { name: 'Alex Taylor', email: 'driver@demo.co.uk', phone: '07700 900123', postcode: 'B75 7BU', reminders: true, offers: false },
      garage: {
        name: 'Walmley Demo Garage', owner: 'Sam Carter', email: 'garage@demo.co.uk', phone: '0121 496 0123',
        address: '1 Example Road, Walmley', area: 'Walmley', postcode: 'B76 1AA', rate: 6000, motPrice: 4500, mobile: false,
        hours: { week: '8:30am to 5:30pm', sat: '9am to 1pm', sun: 'Closed' },
        services: ['MOT', 'Service', 'Brakes', 'Tyres', 'Battery', 'Clutch', 'Diagnostics'],
        about: 'Example family-run garage. We explain every job before we start it.', photo: null,
        years: 11, techs: 4, warranty: 12, parts: 'OE quality', courtesy: true, collect: true, creds: ['insured', 'qualified', 'mot'],
        reply: 'Thanks for your request. We’ll keep you updated at every step.'
      },
      verified: { g1: true, g2: true, g3: false, m1: true, m2: false },
      contacts: [],
      notes: [
        { id: 'n1', to: 'driver', text: 'Walmley Demo Garage needs your OK for extra work.', tab: 'bookings', at: now - H, read: false },
        { id: 'n2', to: 'driver', text: 'You have 2 quotes for your MOT.', tab: 'quotes', at: now - 2 * H, read: false },
        { id: 'n3', to: 'garage', text: 'New request: battery for VG16 XMP.', tab: 'requests', at: now - 2 * H, read: false },
        { id: 'n4', to: 'garage', text: 'Taylor Brooks booked your tyre quote.', tab: 'jobs', at: now - 4 * H, read: false }
      ],
      cars: [CARS[0], CARS[1]],
      requests: [
        req({ ...alex, id: 'r1', job: 'mot', car: CARS[1], date: day(5), quotes: [q('q1', 'g2', [['MOT test fee (no VAT)', 4999]], 4999, day(3)), q('q2', 'g3', [['MOT test fee (no VAT)', 5485]], 5485, day(4))] }),
        req({ id: 'r2', customer: 'Jordan Lee', phone: '07700 900456', job: 'battery', car: CARS[2], date: day(2), how: 'wait', note: 'Slow to start in the morning', symptom: { name: 'Won’t start', answer: 'It clicks' } }),
        req({ id: 'r3', customer: 'Priya Shah', phone: '07700 900789', job: 'warning', car: CARS[3], date: day(4), how: 'collect', courtesy: true, note: 'Light came on yesterday', symptom: { name: 'Warning light on', answer: 'Amber' } })
      ],
      bookings: [
        bk({ ...alex, id: 'b1', garageId: 'g1', job: 'service', car: CARS[0], date: day(0), status: 'repair', ...totals([['Engine oil', 4250], ['Oil filter', 990], ['Air filter', 1680], ['Labour 1.5 hrs × £60', 9000]]),
          history: hist('pending', 'confirmed', 'checkedin', 'repair'),
          checkin: { miles: 74210, fuel: 'Half', damage: 'Small scratch on rear bumper', keys: true },
          health: { 'Front tyres': 'g', 'Rear tyres': 'g', Brakes: 'a', Lights: 'g', Wipers: 'r', Battery: 'g', 'Fluid levels': 'g', Exhaust: 'g' },
          extras: [{ id: 'e1', desc: 'Wiper blades are split', price: 1800, photo: img(PHOTO.wiper, 700, 440), status: 'pending' }],
          messages: [{ from: 'garage', text: 'Morning Alex, your car is on the ramp now.', at: now - H }] }),
        bk({ ...alex, id: 'b2', garageId: 'g1', job: 'brakes', car: CARS[0], date: day(-30), status: 'done', paid: 'card', qc: [...QC], ...totals([['Brake discs (pair)', 8640], ['Brake pads (set)', 3820], ['Wear sensor', 1250], ['Labour 1.4 hrs × £60', 8400]]),
          history: [{ s: 'pending', at: now - 33 * 24 * H }, { s: 'done', at: now - 30 * 24 * H }],
          checkin: { miles: 73400, fuel: 'Quarter', damage: '', keys: true },
          proof: { before: img(PHOTO.discOld, 600, 450), after: img(PHOTO.discNew, 600, 450) } }),
        bk({ id: 'b3', customer: 'Chris Morgan', phone: '07700 900222', garageId: 'g1', job: 'clutch', car: CARS[4], date: day(1), slot: SLOTS[0], status: 'confirmed', history: hist('pending', 'confirmed'), ...totals([['Clutch kit', 18900], ['Gearbox oil', 2400], ['Labour 5 hrs × £60', 30000]]) }),
        bk({ id: 'b4', customer: 'Taylor Brooks', phone: '07700 900333', garageId: 'g1', job: 'tyres', car: CARS[2], date: day(3), slot: SLOTS[2], status: 'pending', ...totals([['Tyres x 2', 13800], ['Valves x 2', 500], ['Old tyre disposal', 600], ['Labour 0.6 hrs × £60', 3600]]) }),
        bk({ id: 'b5', customer: 'Morgan Hill', phone: '07700 900444', garageId: 'g1', job: 'service', car: CARS[3], date: day(-12), status: 'done', paid: 'garage', qc: [...QC], ...totals([['Parts', 6920], ['Labour 1.5 hrs × £60', 9000]]),
          review: { stars: 5, text: 'Example review: clear price and the car was ready on time.', reply: '' } })
      ]
    };
  }
  const autoQuoteExtras = id => { const g = OTHERS[id]; return { warranty: g.warranty, parts: g.parts, hours: 1, courtesy: !!g.courtesy, message: g.reply }; };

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
  // Every action that the other side should know about leaves them a note
  const note = (db, to, text, tab) => { db.notes.unshift({ id: uid('n'), to, text, tab, at: Date.now(), read: false }); db.notes.length = Math.min(db.notes.length, 40); };
  const nameOf = id => id === 'g1' ? load().garage.name : OTHERS[id].name;

  function createRequest({ car, job, text, photos, symptom, how, postcode, date, slot, courtesy }) {
    const id = uid('r');
    const ok = update(db => {
      const mobile = how === 'mobile' && JOBS[job].mobile;
      const ids = mobile ? ['m1', 'm2'] : ['g2', 'g3'];
      db.requests.unshift({ id, customer: db.driver.name, phone: db.driver.phone, mine: true, car, job, note: text || '', photos: photos || [], symptom: symptom || null,
        how: how === 'mobile' && !mobile ? 'dropoff' : how, mobile, slot, courtesy: !!courtesy, chat: {}, postcode, date, status: 'open', declined: false, created: Date.now(), quotes: ids.map(g => autoQuote(job, g)) });
      if (!db.cars.some(c => cleanReg(c.reg) === cleanReg(car.reg))) db.cars.push(car);
      note(db, 'driver', `${ids.length} quotes are in for ${car.reg}.`, 'quotes');
      if (!mobile) note(db, 'garage', `New request: ${JOBS[job].name.toLowerCase()} for ${car.reg}.`, 'requests');
    });
    return ok ? id : null;
  }

  function sendQuote(requestId, quote) {
    update(db => {
      const r = db.requests.find(x => x.id === requestId);
      r.quotes = r.quotes.filter(q => q.garageId !== quote.garageId).concat(quote);
      if (r.mine) note(db, 'driver', `${nameOf(quote.garageId)} sent you a quote for ${r.car.reg}.`, 'quotes');
    });
  }

  // Question about a quote, before booking. Example garages answer by themselves.
  function ask(requestId, garageId, from, text) {
    update(db => {
      const r = db.requests.find(x => x.id === requestId);
      const chat = (r.chat[garageId] ||= []);
      chat.push({ from, text, at: Date.now() });
      if (from === 'driver' && garageId !== 'g1') chat.push({ from: 'garage', text: 'Thanks for asking. Yes, that’s included in our quote. (Demo reply)', at: Date.now() + 1 });
      if (from === 'driver' && garageId === 'g1') note(db, 'garage', `${r.customer} asked a question about ${r.car.reg}.`, 'requests');
      if (from === 'garage' && r.mine) note(db, 'driver', `${nameOf(garageId)} replied to your question.`, 'quotes');
    });
  }

  function book(requestId, quoteId, extra = {}) {
    const id = uid('b');
    const ok = update(db => {
      const r = db.requests.find(x => x.id === requestId), q = r?.quotes.find(x => x.id === quoteId);
      if (!q || r.status === 'booked') return false;
      r.status = 'booked';
      const { id: _, ...quote } = q;
      db.bookings.unshift({ ...quote, id, requestId, job: r.job, car: r.car, customer: r.customer, phone: r.phone, mine: r.mine, how: r.how, courtesy: r.courtesy && q.courtesy, note: r.note, symptom: r.symptom, photos: r.photos,
        date: extra.date || q.when, slot: extra.slot || r.slot, status: 'pending', extras: [], proof: {}, messages: r.chat[q.garageId] || [], paid: null, review: null, issue: null, checkin: null, health: null, qc: [], created: Date.now(), history: [{ s: 'pending', at: Date.now() }] });
      if (q.garageId === 'g1') note(db, 'garage', `${r.customer} booked your quote for ${r.car.reg}.`, 'jobs');
      return true;
    });
    return ok ? id : null;
  }

  const DRIVER_NEWS = { confirmed: 'confirmed your time', checkedin: 'has checked your car in', repair: 'has started work on your car', ready: 'says your car is ready to collect', done: 'marked your job complete', cancelled: 'cancelled your booking' };
  function setStatus(id, status, patch = {}, by = 'garage') {
    return update(db => {
      const b = db.bookings.find(x => x.id === id);
      Object.assign(b, patch, { status });
      b.history.push({ s: status, at: Date.now() });
      if (by === 'garage' && b.mine) note(db, 'driver', `${nameOf(b.garageId)} ${DRIVER_NEWS[status]}.`, 'bookings');
      if (by === 'driver' && b.garageId === 'g1') note(db, 'garage', `${b.customer} ${status === 'cancelled' ? 'cancelled' : 'changed'} the booking for ${b.car.reg}.`, 'jobs');
    });
  }

  // Any other change to a booking, with a note for the other side
  function change(id, by, text, fn) {
    return update(db => {
      const b = db.bookings.find(x => x.id === id);
      fn(b, db);
      if (!text) return;
      if (by === 'garage' && b.mine) note(db, 'driver', `${nameOf(b.garageId)} ${text}`, 'bookings');
      if (by === 'driver' && b.garageId === 'g1') note(db, 'garage', `${b.customer} ${text}`, 'jobs');
    });
  }

  const bookingTotal = b => b.total + b.extras.filter(e => e.status === 'approved').reduce((s, e) => s + e.price + Math.round(e.price * .2), 0);
  const notes = to => load().notes.filter(n => n.to === to);
  // Lowest and highest example price, shown before the driver sends a request
  const priceRange = (job, mobile) => {
    const t = (mobile && JOBS[job].mobile ? ['m1', 'm2'] : ['g1', 'g2', 'g3']).map(g => autoQuote(job, g).total);
    return [Math.min(...t), Math.max(...t)];
  };

  return { load, update, seed, session, uid, day, img, PHOTO, STAGES, HEALTH, QC, HOW, SLOTS, CREDS, SYMPTOMS, ICON_FOR, sendQuote, ask, setStatus, change, notes, priceRange, JOBS, OTHERS, CARS, MAKES, COLOURS, FUELS,
    cleanReg, prettyReg, validReg, validPostcode, validPhone, validEmail, inArea, regYear, lookup,
    garageInfo, totals, autoQuote, createRequest, book, bookingTotal, reviewsFor,
    reset() { ls.del(KEY); cache = null; load(); dispatchEvent(new Event('db')); } };
})();
