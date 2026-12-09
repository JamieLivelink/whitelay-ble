'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { usePathname } from 'next/navigation'
import { contest } from '@/contest.config'

export default function NavBar() {
  const router = useRouter()
  const pathname = usePathname()

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const isAuth = pathname === '/login' || pathname === '/register'
  if (isAuth) return null

  const linkClass = (href: string) =>
    `font-display text-[10px] uppercase transition-colors ${
      pathname === href ? 'text-gold' : 'text-frame-dim hover:text-frame'
    }`

  return (
    <nav className="fixed top-0 inset-x-0 z-40 bg-night-deep/95 border-b-4 border-black shadow-[0_3px_0_0_var(--color-frame-dim)]">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <Link href="/game" className="pixel-title text-gold text-sm sm:text-base">
          {contest.name.toUpperCase()}
        </Link>
        <div className="flex items-center gap-3 sm:gap-5">
          <Link href="/game" className={linkClass('/game')}>
            {pathname === '/game' && <span aria-hidden>▶ </span>}Today
          </Link>
          <Link href="/leaderboard" className={linkClass('/leaderboard')}>
            {pathname === '/leaderboard' && <span aria-hidden>▶ </span>}Scores
          </Link>
          <button onClick={logout} className="font-display text-[10px] uppercase text-frame-dim hover:text-bad transition-colors">
            Log out
          </button>
        </div>
      </div>
    </nav>
  )
}
