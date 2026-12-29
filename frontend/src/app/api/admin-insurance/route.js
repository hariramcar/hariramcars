import { NextResponse } from 'next/server';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

// Live proxy to backend MongoDB insurance list (replaces static insurance-data.json).
export async function GET(request) {
  const auth = request.headers.get('authorization') || '';
  const cookie = request.cookies.get('token')?.value;
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : cookie;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const res = await fetch(`${API_URL}/whatsapp-automation/insurance/live`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: data.error || 'Failed to load live insurance data' }, { status: res.status });
    }
    return NextResponse.json(Array.isArray(data.items) ? data.items : [], {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ error: 'Insurance API unavailable' }, { status: 503 });
  }
}
