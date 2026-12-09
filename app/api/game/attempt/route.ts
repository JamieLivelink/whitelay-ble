import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { getSessionFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getDayNumber, calculateScore, isCorrectGuess, isPracticeDay, toAttemptState, MAX_GUESSES } from '@/lib/game'
import { normalise } from '@/lib/normalise'
import { isCategory } from '@/lib/categories'
import { readJsonBody } from '@/lib/http'
import type { ErrorResponse, GuessResponse } from '@/types'

const MAX_GUESS_LENGTH = 60

function error(message: string, status: number) {
  return NextResponse.json<ErrorResponse>({ error: message }, { status })
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return error('Unauthorised', 401)

  const day = getDayNumber()
  if (day === null) return error('No game today', 404)

  const body = await readJsonBody(req)
  const category = body?.category
  if (!isCategory(category)) return error('Invalid category', 400)
  const guess = typeof body?.guess === 'string' ? body.guess.trim().replace(/\s+/g, ' ') : ''
  if (!normalise(guess) || guess.length > MAX_GUESS_LENGTH) return error('Invalid guess', 400)

  const clues = await prisma.dailyClue.findMany({ where: { day } })
  const clue = clues.find((c) => c.category === category)
  if (!clue) return error("There's no clue in that category today", 404)

  const attempt = await prisma.gameAttempt.findUnique({
    where: { userId_day_category: { userId: session.userId, day, category } },
  })

  if (attempt?.completed) return error('Already finished this clue today', 400)
  if (attempt && attempt.guesses.length >= MAX_GUESSES) return error('No guesses remaining', 400)

  // Repeat guesses (ignoring case/spacing/punctuation) don't use up an attempt
  const previous = attempt?.guesses.find((g) => normalise(g) === normalise(guess))
  if (previous) return error(`You've already guessed ${previous}`, 409)

  // Cheater detection — the decoy name from any of today's images' alt text.
  // On the practice day the player is warned but not permanently flagged.
  const cheaterCaught = clues.some((c) => normalise(guess) === normalise(c.falseName))
  if (cheaterCaught && !isPracticeDay(day)) {
    await prisma.user.update({ where: { id: session.userId }, data: { isCheater: true } })
  }

  const guesses = [...(attempt?.guesses ?? []), guess]
  const correct = isCorrectGuess(guess, clue)
  const completed = correct || guesses.length >= MAX_GUESSES
  const score = correct ? calculateScore(guesses.length) : 0

  // Optimistic concurrency: a parallel request (double-click, second tab) may have written since we read.
  // Create fails on the unique (userId, day, category) key; update only matches if updatedAt is unchanged.
  const conflict = () => error('Another guess was submitted at the same time — refresh and try again', 409)
  if (!attempt) {
    try {
      await prisma.gameAttempt.create({
        data: { userId: session.userId, day, category, guesses, score, completed, cheaterDetected: cheaterCaught },
      })
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return conflict()
      throw e
    }
  } else {
    const { count } = await prisma.gameAttempt.updateMany({
      where: { id: attempt.id, updatedAt: attempt.updatedAt },
      data: { guesses, score, completed, cheaterDetected: cheaterCaught || undefined },
    })
    if (count === 0) return conflict()
  }

  return NextResponse.json<GuessResponse>({
    ...toAttemptState({ guesses, score, completed }, clue),
    category,
    correct,
    cheaterCaught,
  })
}
