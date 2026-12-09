import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE, COOKIE_OPTS, DEMO_COOKIE, authOk, isDemoId, newDemoId } from '@/lib/demo-id';

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const demo = req.cookies.get(DEMO_COOKIE)?.value;

  if (pathname.startsWith('/dashboard')) {
    if (!authOk(req.cookies.get(AUTH_COOKIE)?.value)) {
      const url = new URL('/login', req.url);
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
    if (!isDemoId(demo)) {
      const res = NextResponse.redirect(req.nextUrl);
      res.cookies.set(DEMO_COOKIE, newDemoId(), COOKIE_OPTS);
      return res;
    }
  }

  if (pathname === '/join' && !isDemoId(searchParams.get('d'))) {
    const id = isDemoId(demo) ? demo : newDemoId();
    const url = req.nextUrl.clone();
    url.searchParams.set('d', id);
    const res = NextResponse.redirect(url);
    if (id !== demo) res.cookies.set(DEMO_COOKIE, id, COOKIE_OPTS);
    return res;
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*', '/join'], runtime: 'nodejs' };
