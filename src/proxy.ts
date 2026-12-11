import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/curriculum-preview/')) {
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(request.nextUrl.hostname);
    if (process.env.NODE_ENV !== 'development' || !process.env.CURRICULUM_PREVIEW_DIR || !local) {
      return new NextResponse('Not found', { status: 404 });
    }
    return NextResponse.next();
  }
  return await updateSession(request)
}
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
