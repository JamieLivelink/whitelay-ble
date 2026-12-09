'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  mode: 'login' | 'register'
}

export default function AuthForm({ mode }: Props) {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await fetch(`/api/auth/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })

    setLoading(false)

    if (!res.ok) {
      // A server crash returns an empty/non-JSON body, so don't assume there's an error message
      const data = await res.json().catch(() => null)
      setError(data?.error ?? 'Something went wrong.')
      return
    }

    router.push('/game')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="pixel-window flex flex-col gap-4 w-full max-w-sm p-5">
      <div>
        <label htmlFor="username" className="block font-display text-[9px] uppercase text-gold mb-2">Player name</label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoFocus
          className="pixel-input w-full"
          placeholder="your_handle"
        />
      </div>
      <div>
        <label htmlFor="password" className="block font-display text-[9px] uppercase text-gold mb-2">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={mode === 'register' ? 8 : undefined}
          className="pixel-input w-full"
          placeholder="••••••••"
        />
      </div>
      {error && <p className="text-bad">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="pixel-btn w-full mt-1"
      >
        {loading ? 'Loading…' : mode === 'login' ? '▶ Press start' : '▶ New game'}
      </button>
    </form>
  )
}
