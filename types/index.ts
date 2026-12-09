import type { Category } from '@/lib/categories'

export interface SessionUser {
  userId: string
  username: string
}

export interface TodayResponse {
  day: number
  clues: { category: Category; falseName: string }[]  // in display order; only clues configured for today
}

export interface AttemptState {
  guesses: string[]
  score: number
  completed: boolean
  wrongCount: number
  facts: string[]          // only the hints unlocked so far
  correctAnswer?: string   // only once completed
}

// The player's progress on each of today's clues
export type StateResponse = Partial<Record<Category, AttemptState>>

export interface GuessResponse extends AttemptState {
  category: Category
  correct: boolean
  cheaterCaught: boolean
}

export interface ErrorResponse {
  error: string
}

export interface LeaderboardEntry {
  username: string
  isCheater: boolean
  totalScore: number
  daysPlayed: number
  dailyScores: number[]                              // per-day totals across all clues, days 1 to LAST_DAY (practice day 0 excluded)
  dailyBreakdown: Partial<Record<Category, number>>[]  // per-day score for each completed clue
}
