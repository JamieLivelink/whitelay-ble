import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getDayNumber, toAttemptState } from '@/lib/game'
import { isCategory } from '@/lib/categories'
import type { StateResponse } from '@/types'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const day = getDayNumber()
  if (day === null) return NextResponse.json({ error: 'No game today' }, { status: 404 })

  const [clues, attempts] = await Promise.all([
    prisma.dailyClue.findMany({ where: { day } }),
    prisma.gameAttempt.findMany({ where: { userId: session.userId, day } }),
  ])
  if (clues.length === 0) return NextResponse.json({ error: 'No clues configured for today' }, { status: 404 })

  const state: StateResponse = {}
  for (const clue of clues) {
    if (!isCategory(clue.category)) continue // not in contest.config.ts
    const attempt = attempts.find((a) => a.category === clue.category) ?? null
    state[clue.category] = toAttemptState(attempt, clue)
  }
  return NextResponse.json(state)
}
