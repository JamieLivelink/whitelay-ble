import { redirect } from 'next/navigation'
import { getSessionFromCookies } from '@/lib/auth'
import { getDayNumber } from '@/lib/game'
import Link from 'next/link'
import TitleScreen from '@/components/TitleScreen'
import { contest } from '@/contest.config'

export default async function RootPage() {
  const session = await getSessionFromCookies()

  if (session) {
    const day = getDayNumber()
    if (day !== null) redirect('/game')
  } else {
    redirect('/login')
  }

  // Only reached if logged in after the last day (before day 1 there's the practice day)
  return (
    <TitleScreen tagline={`${contest.name} ${contest.period} has finished.`}>
      <p className="font-display text-xs text-gold animate-blink">THANKS FOR PLAYING</p>
      <div className="flex gap-4 mt-8">
        <Link href="/leaderboard" className="pixel-btn">
          High scores
        </Link>
        <form action="/api/auth/logout" method="POST">
          <button type="submit" className="pixel-btn pixel-btn-secondary">
            Log out
          </button>
        </form>
      </div>
    </TitleScreen>
  )
}
