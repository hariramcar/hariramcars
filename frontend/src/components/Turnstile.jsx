'use client';
import { useEffect, useRef } from 'react';
// Env-gated: renders nothing until NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
export const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '').trim();
export default function Turnstile({ onToken }) {
  const ref = useRef(null);
  const widgetId = useRef(null);
  const callbackRef = useRef(onToken);
  callbackRef.current = onToken;
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ref.current) return;
    let cancelled = false;
    const render = () => {
      // Guard against double-render (React strict-mode double effect):
      // rendering twice into one container leaves a stale widget whose
      // token the backend rejects.
      if (cancelled || !ref.current || widgetId.current !== null || !window.turnstile) return;
      widgetId.current = window.turnstile.render(ref.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (t) => callbackRef.current(t),
        'expired-callback': () => callbackRef.current(''),
        'error-callback': () => callbackRef.current(''),
      });
    };
    if (window.turnstile) {
      render();
    } else {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = render;
      document.head.appendChild(s);
    }
    return () => {
      cancelled = true;
      if (widgetId.current !== null && window.turnstile) {
        try { window.turnstile.remove(widgetId.current); } catch {}
        widgetId.current = null;
      }
    };
  }, []);
  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={ref} className="my-4 flex justify-center" />;
}
