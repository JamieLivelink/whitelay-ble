// Tiny pixel-art icons drawn from character grids, so they stay crisp at any size.
// Each character in a row is one pixel; the legend maps characters to colours ('.' is transparent).

type Legend = Record<string, string>

function PixelArt({ rows, legend, size, label }: { rows: string[]; legend: Legend; size: number; label?: string }) {
  const width = rows[0].length
  const height = rows.length
  return (
    <svg
      width={size}
      height={(size * height) / width}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="inline-block shrink-0"
    >
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => (legend[ch] ? <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={legend[ch]} /> : null))
      )}
    </svg>
  )
}

const HEART = [
  '.KK.KK.',
  'KHWKHHK',
  'KHHHHHK',
  '.KHHHK.',
  '..KHK..',
  '...K...',
]

export function Heart({ full, size = 16 }: { full: boolean; size?: number }) {
  const legend = full ? { K: '#000', H: '#ff4d6d', W: '#ffd6de' } : { K: '#000', H: '#2a1638', W: '#2a1638' }
  return <PixelArt rows={HEART} legend={legend} size={size} />
}

// Remaining guesses as a row of hearts
export function Lives({ remaining, total }: { remaining: number; total: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${remaining} of ${total} guesses left`}>
      {Array.from({ length: total }, (_, i) => (
        <Heart key={i} full={i < remaining} size={14} />
      ))}
    </span>
  )
}

const COIN = [
  '.KKKK.',
  'KGGGYK',
  'KGYDGK',
  'KGYDGK',
  'KGYDGK',
  'KGGGDK',
  '.KKKK.',
]

export function Coin({ size = 16 }: { size?: number }) {
  return <PixelArt rows={COIN} legend={{ K: '#000', G: '#ffd23f', Y: '#fff3b0', D: '#b8860b' }} size={size} />
}

const STAR = [
  '...K...',
  '..KYK..',
  'KKKYKKK',
  'KYYYYYK',
  '.KYYYK.',
  'KYKKKYK',
  'KK...KK',
]

export function Star({ size = 14 }: { size?: number }) {
  return <PixelArt rows={STAR} legend={{ K: '#000', Y: '#ffd23f' }} size={size} />
}

const CROSS = [
  'KK...KK',
  'KRK.KRK',
  '.KRKRK.',
  '..KRK..',
  '.KRKRK.',
  'KRK.KRK',
  'KK...KK',
]

export function Cross({ size = 14 }: { size?: number }) {
  return <PixelArt rows={CROSS} legend={{ K: '#000', R: '#ff5a5f' }} size={size} />
}
