interface Props {
  facts: string[]  // hints unlocked so far (the server only sends those)
}

export default function FactReveal({ facts }: Props) {
  if (facts.length === 0) return null

  return (
    <div className="w-full space-y-2">
      {facts.map((fact, i) => (
        <div key={i} className="pixel-inset px-3 py-2 text-base leading-snug animate-fade-in">
          <span className="font-display text-[9px] uppercase text-gold mr-2">▶ Hint {i + 1}</span>
          {fact}
        </div>
      ))}
    </div>
  )
}
