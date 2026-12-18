import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // Protect all admin routes except login
  if (
    pathname.startsWith('/admin') &&
    !pathname.startsWith('/admin/login')
  ) {
    const token = request.cookies.get('token')?.value;

    const redirectToLogin = (clearCookie = false) => {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      const response = NextResponse.redirect(loginUrl);
      if (clearCookie) {
        response.cookies.delete('token');
      }
      return response;
    };

    if (!token) {
      return redirectToLogin();
    }

    try {
      const secret = new TextEncoder().encode(
        process.env.JWT_SECRET || 'hariram-motors-jwt-secret-change-in-production-2024'
      );

      await jwtVerify(token, secret, {
        issuer: 'hariram-motors',
        audience: 'hariram-motors-admin',
      });
    } catch (err) {
      if (err?.code === 'ERR_JWT_EXPIRED') {
        console.error('Middleware JWT expired:', err.message);
        return redirectToLogin(true);
      }

      // Fallback to backend verification in case frontend JWT_SECRET differs from backend
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const verifyRes = await fetch(`${apiUrl}/auth/verify`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!verifyRes.ok) {
          console.error('Middleware JWT verification failed:', err.message);
          return redirectToLogin(true);
        }
      } catch {
        console.error('Middleware JWT verification failed:', err.message);
        return redirectToLogin(true);
      }
    }
  }



  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};
