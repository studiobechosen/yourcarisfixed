# I Need A Mechanic

Demo website connecting drivers with local garages in Sutton Coldfield and North Birmingham.

**Demo only.** Cars, garages, prices, reviews and MOT data are made-up examples. There is no server: data is kept in the visitor's browser, so the driver and garage sides connect only in the same browser.

## Try it
| Who | Page | Log in |
|---|---|---|
| Visitor | `/`, `/garages`, `/garage`, `/help` | none |
| Driver | `/login?as=driver` | pre-filled (`driver@demo.co.uk` / `demo1234`) |
| Garage owner | `/login?as=garage` | pre-filled (`garage@demo.co.uk` / `demo1234`) |
| Site owner | `/login?as=owner` | pre-filled (`owner@demo.co.uk` / `demo1234`) |

The demo password is public on purpose. It protects nothing.

**Full loop**
1. Driver: home page → reg and postcode → pick the job (or "Not sure") → where and when → send.
2. Garage: build an itemised quote (parts, labour, warranty, message).
3. Driver: compare quotes, ask a question, book.
4. Garage: accept → check in → health check → extra work for approval → quality check → handover.
5. Driver: approve extras, pay with the demo card after the work, view the invoice and warranty, review or report a problem.
6. Site owner: verify garages, follow up problems, read contact messages.

**Start again:** "Reset demo data" at the bottom of any dashboard.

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

Icons: [Lucide](https://lucide.dev) (licence in `assets/LUCIDE-LICENSE.txt`). Fonts: Inter and DM Sans, self-hosted.

Design: [Hassan Manzoor](https://www.linkedin.com/in/hassanmanzoorbhatti/)
