import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/', '/auth/connect'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths through
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith('/auth'))) {
    return NextResponse.next();
  }

  // Check for auth token in cookie (set by client after connect)
  const token = request.cookies.get('orbitpay-token')?.value;

  // For app routes, redirect to connect if no token cookie
  // Note: full token validation happens at the API level.
  // This is a UX guard only — API routes enforce JWT signature.
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/wallet') ||
      pathname.startsWith('/payments') || pathname.startsWith('/invoices') ||
      pathname.startsWith('/escrow') || pathname.startsWith('/ai') ||
      pathname.startsWith('/transactions') || pathname.startsWith('/settings')) {
    if (!token) {
      return NextResponse.redirect(new URL('/auth/connect', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
