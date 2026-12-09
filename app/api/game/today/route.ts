import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getDayNumber } from '@/lib/game'
import { CATEGORIES, isCategory, type Category } from '@/lib/categories'
import type { TodayResponse } from '@/types'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const day = getDayNumber()
  if (day === null) return NextResponse.json({ error: 'No game today' }, { status: 404 })

  // Only clue types in contest.config.ts, in its display order
  const clues = (await prisma.dailyClue.findMany({ where: { day } }))
    .filter((c): c is typeof c & { category: Category } => isCategory(c.category))
    .sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category))
  if (clues.length === 0) return NextResponse.json({ error: 'No clues configured for today' }, { status: 404 })

  // Never return answers or hints here — hints are unlocked per player via /api/game/state
  return NextResponse.json<TodayResponse>({
    day,
    clues: clues.map(({ category, falseName }) => ({ category, falseName })),
  })
}
