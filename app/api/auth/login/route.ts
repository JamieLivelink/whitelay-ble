import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyPassword, signToken, setAuthCookie } from '@/lib/auth'
import { readJsonBody } from '@/lib/http'
import { lockoutRemaining, recordFailure, clearFailures } from '@/lib/login-throttle'

export async function POST(req: NextRequest) {
  const body = await readJsonBody(req)
  const username = body?.username
  const password = body?.password

  if (typeof username !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const usernameKey = username.trim().toLowerCase()
  const locked = lockoutRemaining(usernameKey)
  if (locked > 0) {
    const minutes = Math.ceil(locked / 60000)
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` },
      { status: 429 }
    )
  }

  const user = await prisma.user.findUnique({ where: { usernameKey } })
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    recordFailure(usernameKey)
    return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 })
  }

  clearFailures(usernameKey)
  const token = await signToken({ userId: user.id, username: user.username })
  const res = NextResponse.json({ username: user.username })
  setAuthCookie(res, token)
  return res
}
