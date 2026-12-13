# Your Car Is Fixed

Demo website connecting drivers with local garages in Sutton Coldfield and North Birmingham.

**Demo only.** Cars, garages, prices, reviews and MOT data are made-up examples. There is no server: data is kept in the visitor's browser, so the driver and garage sides connect only in the same browser.

## Try it
| Who | Page | Log in |
|---|---|---|
| Visitor | `/`, `/garages`, `/garage` | none |
| Driver | `/login?as=driver` | pre-filled (`driver@demo.co.uk` / `demo1234`) |
| Garage owner | `/login?as=garage` | pre-filled (`garage@demo.co.uk` / `demo1234`) |

The demo password is public on purpose. It protects nothing.

**Full loop:** request quotes on the home page → log in as garage → build the quote → log in as driver → book → garage accepts, adds extra work and photos → driver approves, pays (demo card) and reviews.

**Start again:** "Reset demo data" at the bottom of either dashboard.

## Run
Static HTML, CSS and JavaScript, no build step: `npx serve .`
Pushes to `main` deploy on Vercel.

## Before going live
- Back end (e.g. Supabase) with real accounts; replace `assets/store.js`
- DVLA Vehicle Enquiry Service and DVSA MOT History API keys, used from a server only
- Stripe for payments, and a full privacy notice and terms
- Register the domain and check the UK trade mark register
- Replace stock photos (Unsplash) with real workshop photos
- Remove `noindex`

Design: [Hassan Manzoor](https://www.linkedin.com/in/hassanmanzoorbhatti/)
