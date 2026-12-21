'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import api from '@/lib/api';

function visitorId() {
  try {
    let id = localStorage.getItem('hm_visitor_id');
    if (!id) {
      id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem('hm_visitor_id', id);
    }
    return id;
  } catch { return null; }
}

export default function ClientTracker() {
  const pathname = usePathname();
  const last = useRef({ path: null, at: 0 });

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const now = Date.now();
    // Guard React double-effect / instant remount for the same page only.
    if (last.current.path === pathname && now - last.current.at < 2000) return;
    last.current = { path: pathname, at: now };
    api.post('/analytics/track', { path: pathname, visitorId: visitorId() }).catch(() => {});
  }, [pathname]);

  return null;
}
