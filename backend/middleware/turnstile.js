// Cloudflare Turnstile, env-gated: inactive until TURNSTILE_SECRET_KEY is set
// on the backend AND NEXT_PUBLIC_TURNSTILE_SITE_KEY on the frontend.
// Note: remoteip is intentionally NOT sent. Behind Render's proxy req.ip can
// be a proxy/IPv6 form that does not match the IP Cloudflare saw when the
// widget solved, which makes siteverify reject otherwise valid tokens.
export async function verifyTurnstile(req, res, next) {
  const secret = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) return next();
  const token = String(req.body?.turnstileToken || req.body?.['cf-turnstile-response'] || '').trim();
  if (req.body) delete req.body.turnstileToken;
  if (!token) return res.status(400).json({ error: 'Please complete the security check.' });
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    const d = await r.json().catch(() => ({}));
    if (!d.success) {
      // Log only Cloudflare error codes (never secret/token) so a
      // sitekey/secret mismatch is diagnosable from Render logs:
      // invalid-input-secret = wrong/mismatched secret key,
      // timeout-or-duplicate = token reused or expired.
      console.error('Turnstile verify failed:', (d['error-codes'] || []).join(',') || `http-${r.status}`);
      return res.status(400).json({ error: 'Security check failed. Please try again.' });
    }
    return next();
  } catch (e) {
    console.error('Turnstile verify error:', e?.name || 'fetch-failed');
    return res.status(400).json({ error: 'Security check failed. Please try again.' });
  }
}
