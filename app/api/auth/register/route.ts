import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import { hashPassword, signToken, setAuthCookie } from '@/lib/auth'
import { readJsonBody } from '@/lib/http'

const MIN_PASSWORD_LENGTH = 8

export async function POST(req: NextRequest) {
  const body = await readJsonBody(req)
  const username = typeof body?.username === 'string' ? body.username.trim() : null
  const password = body?.password

  if (
    username === null ||
    typeof password !== 'string' ||
    username.length < 2 ||
    username.length > 20 ||
    password.length < MIN_PASSWORD_LENGTH ||
    /\s/.test(username)
  ) {
    return NextResponse.json(
      { error: `Username must be 2–20 chars with no spaces; password min ${MIN_PASSWORD_LENGTH} chars.` },
      { status: 400 }
    )
  }

  const usernameKey = username.toLowerCase()
  const taken = () => NextResponse.json({ error: 'That username is already taken.' }, { status: 409 })

  const existing = await prisma.user.findUnique({ where: { usernameKey } })
  if (existing) return taken()

  const passwordHash = await hashPassword(password)
  let user
  try {
    user = await prisma.user.create({ data: { username, usernameKey, passwordHash } })
  } catch (e) {
    // Someone registered the same name between the check above and this insert
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return taken()
    throw e
  }

  const token = await signToken({ userId: user.id, username: user.username })
  const res = NextResponse.json({ username: user.username }, { status: 201 })
  setAuthCookie(res, token)
  return res
}
