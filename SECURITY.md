# Website security notes
## Admin 2FA (optional, default OFF)
Admin → Settings → Two-Factor Authentication: enter current password → Set Up 2FA → scan QR with authenticator app → enter 6-digit code → Verify & Enable → save recovery codes (shown once, stored hashed). Login then asks for the code; a recovery code works once instead. Disable needs password + code.
## Cloudflare Turnstile CAPTCHA (inactive until keys set)
Create a free Turnstile widget in Cloudflare dashboard for hariramcars.com, then set:
- Frontend (Vercel env): NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key>
- Backend (Render env): TURNSTILE_SECRET_KEY=<secret key>
Redeploy both. Until both are set, forms/login work exactly as before (honeypot + rate limits still active).
