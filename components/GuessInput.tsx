'use client'

import { useState } from 'react'

interface Props {
  onSubmit: (guess: string) => Promise<string | null>  // resolves to an error message, or null on success
  disabled: boolean
  placeholder: string
}

export default function GuessInput({ onSubmit, disabled, placeholder }: Props) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleChange(next: string) {
    setValue(next)
    setError(null)
  }

  async function submit() {
    if (!value.trim()) return
    const err = await onSubmit(value.trim())
    if (err) {
      setError(err)
    } else {
      handleChange('')
    }
  }

  return (
    <div className="w-full">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <input
          type="text"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          disabled={disabled}
          maxLength={60}
          placeholder={placeholder}
          className="pixel-input flex-1 min-w-0"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="pixel-btn"
        >
          Guess
        </button>
      </form>

      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
    </div>
  )
}
