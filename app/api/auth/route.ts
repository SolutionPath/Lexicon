import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const PASSWORD = 'niko'

export async function POST(request: Request) {
  const body = await request.json()
  
  if (body.password === PASSWORD) {
    const cookieStore = await cookies()
    cookieStore.set('lexicon-auth', PASSWORD, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    })
    
    return NextResponse.json({ success: true })
  }
  
  return NextResponse.json({ success: false }, { status: 401 })
}
