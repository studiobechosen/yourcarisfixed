# Your Car Is Fixed

Concept website connecting drivers with local garages in Sutton Coldfield and North Birmingham.

**Preview only.** Cars, garages, prices, reviews and MOT data are made-up examples. No back end: nothing is sent or saved.

## Pages
- `/` drivers: plate box, job tiles, quotes with every line, booking tracker, extra-work approval, MOT reminder, health score
- `/garage` garages: dashboard demo, quote builder, comparison, sign-up preview

## Run
Static HTML, CSS and JavaScript, no build step: `npx serve .`
Pushes to `main` deploy on Vercel.

## Before going live
- Register the domain and check the UK trade mark register
- DVLA Vehicle Enquiry Service and DVSA MOT History API keys, used from a server only
- Back end (e.g. Supabase) with a privacy notice, then Stripe for payments
- Replace stock photos (Unsplash) with real workshop photos
- Remove `noindex`

Design: [Hassan Manzoor](https://www.linkedin.com/in/hassanmanzoorbhatti/)
