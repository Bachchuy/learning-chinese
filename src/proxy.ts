import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { access } from 'node:fs/promises'
import path from 'node:path'

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/curriculum-preview' || request.nextUrl.pathname.startsWith('/curriculum-preview/')) {
    const denied = () => new NextResponse('Not found', { status: 404, headers: {'Cache-Control':'no-store'} });
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(request.nextUrl.hostname);
    const root = process.env.CURRICULUM_PREVIEW_DIR;
    if (process.env.NODE_ENV !== 'development' || !root || !local) return denied();
    // Reject invalid/missing draft routes before streaming begins.
    const match = /^\/curriculum-preview\/([1-6])\/([1-9][0-9]?)\/?$/.exec(request.nextUrl.pathname);
    if (!match) return denied();
    try { await access(path.resolve(root, 'hanyu-v'+match[1]+'-l'+match[2]+'.json')); }
    catch { return denied(); }
    return NextResponse.next({headers:{'Cache-Control':'no-store'}});
  }
  // Private audio route enforces its own loopback and development-only policy.
  if (request.nextUrl.pathname.startsWith('/api/private-lesson-track/')) {
    if (process.env.NODE_ENV !== 'development' || !process.env.CURRICULUM_PREVIEW_DIR || !['127.0.0.1','localhost'].includes(request.nextUrl.hostname)) return new NextResponse(null,{status:404});
    return NextResponse.next();
  }
  return await updateSession(request)
}
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
