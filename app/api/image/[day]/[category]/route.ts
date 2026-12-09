import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getDayNumber, getBlurLevel, PRACTICE_DAY, LAST_DAY } from '@/lib/game'
import { isCategory } from '@/lib/categories'
import fs from 'fs/promises'
import path from 'path'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ day: string; category: string }> }
) {
  const session = await getSessionFromRequest(req)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  const { day: dayParam, category } = await params
  const day = parseInt(dayParam, 10)
  if (isNaN(day) || day < PRACTICE_DAY || day > LAST_DAY || !isCategory(category)) {
    return NextResponse.json({ error: 'Invalid day or category' }, { status: 400 })
  }

  const currentDay = getDayNumber()

  // Players can only see current or past days
  if (currentDay === null || day > currentDay) {
    return NextResponse.json({ error: 'Not available yet' }, { status: 403 })
  }

  let level = 5 // default: fully revealed for past days

  if (day === currentDay) {
    const attempt = await prisma.gameAttempt.findUnique({
      where: { userId_day_category: { userId: session.userId, day, category } },
    })

    if (!attempt || !attempt.completed) {
      // All stored guesses are wrong (a correct guess sets completed=true immediately)
      level = getBlurLevel(attempt?.guesses.length ?? 0)
    }
    // If completed, level stays 5 (fully revealed)
  }

  const imagePath = path.join(
    process.cwd(),
    'sprites',
    'generated',
    `day-${String(day).padStart(2, '0')}`,
    category,
    `level-${level}.png`
  )

  try {
    const imageBuffer = await fs.readFile(imagePath)
    return new NextResponse(imageBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Sprite not found' }, { status: 404 })
  }
}
