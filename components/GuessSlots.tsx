import { Cross, Star } from './PixelIcons'

interface Props {
  guesses: string[]
  solved: boolean  // the last guess was correct
  maxGuesses?: number
}

export default function GuessSlots({ guesses, solved, maxGuesses = 5 }: Props) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {Array.from({ length: maxGuesses }).map((_, i) => {
        const guess = guesses[i]
        const isCorrect = solved && i === guesses.length - 1
        const isWrong = guess !== undefined && !isCorrect

        return (
          <div
            key={i}
            className={`h-9 border-[3px] px-3 flex items-center gap-2 text-base ${
              isCorrect
                ? 'bg-good-dark border-good text-white'
                : isWrong
                ? 'bg-bad-dark border-bad/70 text-bad'
                : 'bg-night-deep border-black text-frame-dim'
            }`}
          >
            {isCorrect && <Star />}
            {isWrong && <Cross />}
            <span className={`min-w-0 truncate ${isWrong ? 'line-through decoration-2' : ''}`}>{guess ?? ''}</span>
          </div>
        )
      })}
    </div>
  )
}
