import { normalise } from './normalise'
import { contest } from '../contest.config'

// The contest runs for contest.days days from contest.startDate (contest.config.ts). Before day 1 it serves
// PRACTICE_DAY (day 0), so players can learn the game; practice scores never reach the leaderboard.
// After the last day there's no game. The day rolls over at midnight in contest.timeZone.
// Set DEV_DAY=N (0 to LAST_DAY) to simulate a day. Honoured in development and on Vercel preview deploys, never in production.
// Day 0 is falsy, so callers must check `=== null` rather than `!day`.
export const PRACTICE_DAY = 0
export const LAST_DAY = contest.days

const DAY_MS = 24 * 60 * 60 * 1000

export function getDayNumber(): number | null {
  const devDayAllowed = process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV === 'preview'
  if (devDayAllowed && process.env.DEV_DAY) {
    const override = parseInt(process.env.DEV_DAY, 10)
    if (!isNaN(override) && override >= PRACTICE_DAY && override <= LAST_DAY) return override
  }

  // Whole calendar days since the start date, both as dates in the contest's timezone
  const day = (zonedDateUTC(new Date()) - Date.parse(`${contest.startDate}T00:00:00Z`)) / DAY_MS + 1
  if (day < 1) return PRACTICE_DAY
  return day <= LAST_DAY ? day : null
}

export function isPracticeDay(day: number): boolean {
  return day === PRACTICE_DAY
}

// The calendar date `date` falls on in the contest's timezone, as midnight UTC (so dates subtract cleanly).
function zonedDateUTC(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: contest.timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return Date.UTC(get('year'), get('month') - 1, get('day'))
}

// e.g. "1 November", for telling practice players when the real game starts
export function formatStartDate(): string {
  return new Date(`${contest.startDate}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

// Obscuring strength per level (level 0 = hardest, last level = original), for each image effect.
// Shared with scripts/generate-sprites.ts so the generated images and the game logic can't drift.
// Both lists must be the same length: one entry per level.
export const BLUR_SIGMAS = [50, 40, 30, 20, 10, 0]           // Gaussian blur sigma, in px at 256px
export const PIXEL_BLOCK_SIZES = [32, 24, 16, 10, 6, 1]      // pixelation block size, in px at 256px

export type ImageEffect = 'blur' | 'pixelate'

export function getBlurLevel(wrongGuessCount: number): number {
  return Math.min(wrongGuessCount, BLUR_SIGMAS.length - 1)
}

const SCORES = [100, 80, 60, 40, 20]

export function calculateScore(guessNumber: number): number {
  return SCORES[guessNumber - 1] ?? 0
}

export const MAX_GUESSES = SCORES.length
export const MAX_DAY_SCORE = SCORES[0] * contest.clues.length

interface StoredAttempt {
  guesses: string[]
  score: number
  completed: boolean
}

// Client-facing view of an attempt. Only unlocked hints are included, and the answer only once complete.
// A completed attempt with score > 0 ended on a correct guess; score 0 means every guess was wrong.
export function toAttemptState(attempt: StoredAttempt | null, clue: { facts: string[]; correctAnswer: string }) {
  const guesses = attempt?.guesses ?? []
  const solved = !!attempt?.completed && attempt.score > 0
  const wrongCount = solved ? guesses.length - 1 : guesses.length
  return {
    guesses,
    score: attempt?.score ?? 0,
    completed: attempt?.completed ?? false,
    wrongCount,
    facts: clue.facts.slice(0, wrongCount),
    correctAnswer: attempt?.completed ? clue.correctAnswer : undefined,
  }
}

// A guess is correct if it matches the correct answer or any accepted alternative, ignoring case,
// spacing, punctuation and accents.
export function isCorrectGuess(guess: string, clue: { correctAnswer: string; acceptedAnswers: string[] }): boolean {
  const key = normalise(guess)
  return [clue.correctAnswer, ...clue.acceptedAnswers].some((answer) => normalise(answer) === key)
}
