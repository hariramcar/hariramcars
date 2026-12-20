import { NextResponse } from 'next/server';
import data from '@/data/insurance-data.json';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function GET(request) {
  const auth = request.headers.get('authorization') || '';
  const cookie = request.cookies.get('token')?.value;
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : cookie;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const verifyRes = await fetch(`${API_URL}/auth/verify`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!verifyRes.ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Auth unavailable' }, { status: 503 });
  }
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}
