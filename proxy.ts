import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'

const PROTECTED = ['/game', '/leaderboard']
const AUTH_ONLY = ['/login', '/register']

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const session = await getSessionFromRequest(req)

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p))
  const isAuthOnly = AUTH_ONLY.some((p) => pathname.startsWith(p))

  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (isAuthOnly && session) {
    return NextResponse.redirect(new URL('/game', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/game', '/leaderboard', '/login', '/register'],
}
