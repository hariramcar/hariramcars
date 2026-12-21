# Website security notes
## Admin 2FA (optional, default OFF)
Admin → Settings → Two-Factor Authentication: enter current password → Set Up 2FA → scan QR with authenticator app → enter 6-digit code → Verify & Enable → save recovery codes (shown once, stored hashed). Login then asks for the code; a recovery code works once instead. Disable needs password + code.
## Cloudflare Turnstile CAPTCHA (inactive until keys set)
Create a free Turnstile widget in Cloudflare dashboard for hariramcars.com, then set:
- Frontend (Vercel env): NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key>
- Backend (Render env): TURNSTILE_SECRET_KEY=<secret key>
Redeploy both. Until both are set, forms/login work exactly as before (honeypot + rate limits still active).

## Google rating live automation (inactive until keys set)
Create Google Cloud Places API (New) key restricted to Places API, find Hariram Motors Place ID, set in Vercel env: GOOGLE_PLACES_API_KEY, GOOGLE_PLACE_ID. Site then fetches rating/review count server-side, cached 6 hours, fallback 4.3/65. Update layout JSON-LD manually if rating changes materially until server layout fetch is added.
## Push test (parent/browser)
Chrome/Android: open hariramcars.com, wait "Get new car alerts?", Allow Notifications, grant permission, then Admin → Notifications send test and confirm arrival. iOS requires Add to Home Screen PWA first.
## Warranty wording NEEDS Bhaudip confirmation
Current claims include "Exclusive 1-2 years extended warranty", cashless repairs, engine/transmission/AC/electrical cover, transferable. Confirm exact duration, covered parts, cashless network, exclusions before keeping; do not invent terms.
## Review reel names
Instagram captions/comments checked 2026-12-21 for 9 unnamed reels: generic captions, no proven customer names. Names still needed from Bhaudip; do not guess.
