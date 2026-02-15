import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PASSWORD = 'niko'

export function middleware(request: NextRequest) {
  const authCookie = request.cookies.get('lexicon-auth')?.value
  
  if (authCookie === PASSWORD) {
    return NextResponse.next()
  }

  const url = request.nextUrl.clone()
  
  if (url.pathname === '/auth') {
    return NextResponse.next()
  }

  url.pathname = '/auth'
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|auth).*)']
}
