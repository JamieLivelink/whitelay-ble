'use client'

import { useEffect, useState } from 'react'
import ClueCard from './ClueCard'
import CheaterToast from './CheaterToast'
import { Coin } from './PixelIcons'
import { calculateScore, formatStartDate, isPracticeDay } from '@/lib/game'
import { contest } from '@/contest.config'
import type { Category } from '@/lib/categories'
import type { AttemptState, TodayResponse, StateResponse, GuessResponse, ErrorResponse } from '@/types'

interface Props {
  username: string
}

const EMPTY_STATE: AttemptState = { guesses: [], score: 0, completed: false, wrongCount: 0, facts: [] }

// Board width and card columns sized to the number of clues, so one or two cards don't sit
// left-aligned in a 3-column grid
const LAYOUTS: Record<number, { width: string; columns: string }> = {
  1: { width: 'max-w-md', columns: '' },
  2: { width: 'max-w-3xl', columns: 'md:grid-cols-2' },
}
const DEFAULT_LAYOUT = { width: 'max-w-5xl', columns: 'md:grid-cols-2 lg:grid-cols-3' }

export default function GameBoard({ username }: Props) {
  const [today, setToday] = useState<TodayResponse | null>(null)
  const [state, setState] = useState<StateResponse>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState<Partial<Record<Category, boolean>>>({})
  const [showCheater, setShowCheater] = useState(false)

  useEffect(() => {
    async function load() {
      const [todayRes, stateRes] = await Promise.all([
        fetch('/api/game/today'),
        fetch('/api/game/state'),
      ])

      if (todayRes.ok) setToday(await todayRes.json())
      if (stateRes.ok) setState(await stateRes.json())
      setLoading(false)
    }
    load()
  }, [])

  // Returns an error message to show under the input, or null if the guess was accepted
  async function handleGuess(category: Category, guess: string): Promise<string | null> {
    if (submitting[category] || state[category]?.completed) return null
    setSubmitting((s) => ({ ...s, [category]: true }))

    try {
      const res = await fetch('/api/game/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, guess }),
      })
      const data: GuessResponse | ErrorResponse = await res.json()
      if ('error' in data) return data.error
      if (data.cheaterCaught) setShowCheater(true)

      setState((s) => ({ ...s, [category]: data }))
      return null
    } catch {
      return 'Something went wrong — please try again'
    } finally {
      setSubmitting((s) => ({ ...s, [category]: false }))
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 font-display text-xs text-frame-dim animate-blink">NOW LOADING…</div>
    )
  }

  if (!today) {
    return (
      <div className="pixel-window mx-auto mt-12 max-w-sm p-6 text-center">
        <p className="pixel-title text-gold text-xs">NO CLUES TODAY</p>
        <p className="mt-3">Ask an admin to add today&apos;s clues.</p>
      </div>
    )
  }

  const clueStates = today.clues.map(({ category }) => state[category] ?? EMPTY_STATE)
  const dayTotal = clueStates.reduce((sum, s) => sum + s.score, 0)
  const dayMax = today.clues.length * calculateScore(1)
  const finished = clueStates.filter((s) => s.completed).length
  const allDone = finished === today.clues.length
  const practice = isPracticeDay(today.day)
  const layout = LAYOUTS[today.clues.length] ?? DEFAULT_LAYOUT

  return (
    <div className="flex flex-col items-center gap-6 pb-16">
      <div className={`pixel-window w-full ${layout.width} px-4 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2`}>
        <div>
          <p className="pixel-title text-gold text-sm">
            {practice ? 'PRACTICE' : `DAY ${String(today.day).padStart(2, '0')}`}
          </p>
          <p className="text-frame-dim text-sm mt-1">
            {practice ? 'Scores don’t count' : contest.period} · Player {username}
          </p>
        </div>
        <p className="text-sm text-center order-last w-full sm:order-none sm:w-auto">
          {allDone ? (
            <span className="text-gold">
              {practice ? `Practice complete. The real game starts ${formatStartDate()}!` : 'All clear for today. See you tomorrow!'}
            </span>
          ) : today.clues.length > 1 ? (
            `${finished}/${today.clues.length} clues finished · each scores on its own`
          ) : (
            'Fewer guesses, more points'
          )}
        </p>
        <p className="flex items-center gap-2 font-display text-sm" aria-label={`Score ${dayTotal} of ${dayMax}`}>
          <Coin size={18} />
          <span className="text-gold">{String(dayTotal).padStart(3, '0')}</span>
          <span className="text-frame-dim text-[10px]">/ {dayMax}</span>
        </p>
      </div>

      <div className={`grid w-full gap-6 grid-cols-1 ${layout.width} ${layout.columns}`}>
        {today.clues.map(({ category, falseName }, i) => (
          <ClueCard
            key={category}
            day={today.day}
            category={category}
            falseName={falseName}
            state={clueStates[i]}
            submitting={!!submitting[category]}
            onGuess={handleGuess}
          />
        ))}
      </div>

      {showCheater && <CheaterToast practice={practice} onDismiss={() => setShowCheater(false)} />}
    </div>
  )
}
