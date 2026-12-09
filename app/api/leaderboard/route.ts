import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { LAST_DAY } from '@/lib/game'
import { isCategory } from '@/lib/categories'
import type { LeaderboardEntry } from '@/types'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const users = await prisma.user.findMany({
    include: {
      attempts: {
        where: { completed: true, day: { gte: 1, lte: LAST_DAY } }, // excludes practice day 0
        select: { day: true, category: true, score: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  })

  const entries: LeaderboardEntry[] = users.map((user) => {
    const dailyBreakdown: LeaderboardEntry['dailyBreakdown'] = Array.from({ length: LAST_DAY }, () => ({}))
    for (const { day, category, score } of user.attempts) {
      if (isCategory(category)) dailyBreakdown[day - 1][category] = score
    }

    const dailyScores = dailyBreakdown.map((clues) => Object.values(clues).reduce((s, n) => s + n, 0))

    return {
      username: user.username,
      isCheater: user.isCheater,
      totalScore: dailyScores.reduce((s, n) => s + n, 0),
      daysPlayed: dailyBreakdown.filter((clues) => Object.keys(clues).length > 0).length,
      dailyScores,
      dailyBreakdown,
    }
  })

  entries.sort((a, b) => b.totalScore - a.totalScore)

  return NextResponse.json(entries)
}
