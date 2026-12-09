import { Coin } from './PixelIcons'

interface Props {
  score: number
  correctAnswer: string
  guessCount: number
}

// Result for a single finished clue
export default function ScoreDisplay({ score, correctAnswer, guessCount }: Props) {
  const won = score > 0
  return (
    <div
      className={`w-full border-[3px] p-4 text-center animate-fade-in ${
        won ? 'bg-good-dark border-good' : 'bg-bad-dark border-bad/70'
      }`}
    >
      {won ? (
        <>
          <p className="pixel-title text-gold text-sm">CLEAR!</p>
          <p className="mt-3 inline-flex items-center gap-2 font-display text-base text-white">
            <Coin size={18} /> +{score}
          </p>
          <p className="text-sm mt-2 text-good">
            Got it in {guessCount} {guessCount === 1 ? 'guess' : 'guesses'}
          </p>
        </>
      ) : (
        <p className="pixel-title text-bad text-sm">GAME OVER</p>
      )}
      <p className="text-base mt-2">
        It was <span className="font-bold capitalize text-gold">{correctAnswer}</span>
      </p>
    </div>
  )
}
