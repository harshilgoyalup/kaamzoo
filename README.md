# Kaamzo · customer site ("Kaam ho jayega")

For customers who hire workers. Look: daylight theme (cream #FBF8F2, sky blue, marigold, charcoal buttons).
Plain HTML, no build step: upload this folder to any static host. `index.html` is the home page.
This site has no links into the worker site. Workers use the separate Kaamzo Karigar site.

| Page | File |
|---|---|
| Home | `index.html` |
| Register as customer | `register/index.html` |
| Find workers | `customer/index.html` |
| Post a job | `customer/post-a-job.html` |
| My bookings | `customer/my-bookings.html` |
| Live ETA & attendance | `customer/live-eta-attendance.html` |
| Crew & rebook | `customer/crew-and-rebook.html` |
| Map & 10 km radar | `customer/map-and-radar.html` |
| Check worker ID (scan badge) & chat | `customer/scan-badge-and-chat.html` |
| SOS check-in | `customer/sos-check-in.html` |
| Support | `customer/support.html` |
| Phone screens | `customer/mobile/home.html`, `top-5-matches.html`, `live-job.html` |

Notes for the developer
- The register page is locked to customer sign-up.
- Text in [square brackets] and sample data are placeholders: connect to the backend
  (Firebase Google login, MongoDB, UPI escrow, OTP, GPS 10 km, Aadhaar).
- Each page has a small inline helper script that only makes the mockup interactive; replace it with real logic.
