'use client'

import BlurredSprite from './BlurredSprite'
import GuessSlots from './GuessSlots'
import GuessInput from './GuessInput'
import FactReveal from './FactReveal'
import ScoreDisplay from './ScoreDisplay'
import { Lives } from './PixelIcons'
import { CATEGORY_INFO, type Category } from '@/lib/categories'
import { MAX_GUESSES } from '@/lib/game'
import type { AttemptState } from '@/types'

interface Props {
  day: number
  category: Category
  falseName: string
  state: AttemptState
  submitting: boolean
  onGuess: (category: Category, guess: string) => Promise<string | null>
}

// One of the day's independent clues: its own image, guesses, hints and score
export default function ClueCard({ day, category, falseName, state, submitting, onGuess }: Props) {
  const { label, question, placeholder } = CATEGORY_INFO[category]
  const remaining = MAX_GUESSES - state.guesses.length

  return (
    <section className="pixel-window min-w-0 flex flex-col items-center gap-4 p-4">
      <header className="w-full flex items-start justify-between gap-2">
        <div>
          <h2 className="pixel-title text-gold text-xs uppercase">{label}</h2>
          <p className="text-frame-dim text-sm mt-1.5">{question}</p>
        </div>
        {state.completed ? (
          <span className="font-display text-[9px] uppercase text-frame-dim mt-0.5">Done</span>
        ) : (
          <Lives remaining={remaining} total={MAX_GUESSES} />
        )}
      </header>

      <BlurredSprite
        day={day}
        category={category}
        falseName={falseName}
        version={`${state.guesses.length}${state.completed ? 'c' : ''}`}
      />

      <FactReveal facts={state.facts} />

      <GuessSlots guesses={state.guesses} solved={state.completed && state.score > 0} />

      {state.completed && state.correctAnswer ? (
        <ScoreDisplay score={state.score} correctAnswer={state.correctAnswer} guessCount={state.guesses.length} />
      ) : (
        <GuessInput
          placeholder={placeholder}
          onSubmit={(guess) => onGuess(category, guess)}
          disabled={submitting}
        />
      )}
    </section>
  )
}
