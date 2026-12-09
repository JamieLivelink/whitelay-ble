'use client'

import { useState } from 'react'
import type { Category } from '@/lib/categories'

interface Props {
  day: number
  category: Category
  falseName: string  // goes in alt — the inspector trap
  version: string    // changes after each guess, forcing a fetch of the next blur level
}

export default function BlurredSprite({ day, category, falseName, version }: Props) {
  return (
    <div className="pixel-inset pixel-checker relative w-full max-w-64 aspect-square mx-auto overflow-hidden">
      {/* Keyed on version so a new guess remounts the image (and clears any load error) */}
      <SpriteImage key={version} src={`/api/image/${day}/${category}?v=${version}`} alt={falseName} />
    </div>
  )
}

function SpriteImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-night-deep/80 font-display text-[9px] uppercase text-frame-dim">
        No image yet
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="w-full h-full object-contain animate-fade-in [image-rendering:pixelated]"
      draggable={false}
    />
  )
}
