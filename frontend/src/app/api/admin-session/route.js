import { NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

function getCookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
    path: '/',
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const token = body?.token;

    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    // Verify token against the backend before storing it as a same-origin session cookie
    const verifyRes = await fetch(`${API_URL}/auth/verify`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    if (!verifyRes.ok) {
      return NextResponse.json({ error: 'Invalid session token' }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set('token', token, getCookieOptions(COOKIE_MAX_AGE));
    return response;
  } catch {
    return NextResponse.json({ error: 'Failed to establish session' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('token', '', getCookieOptions(0));
  return response;
}
