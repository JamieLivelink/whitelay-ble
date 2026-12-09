import { redirect } from 'next/navigation'
import { getSessionFromCookies } from '@/lib/auth'
import Leaderboard from '@/components/Leaderboard'
import { contest } from '@/contest.config'

export default async function LeaderboardPage() {
  const session = await getSessionFromCookies()
  if (!session) redirect('/login')

  return (
    <main className="min-h-screen pt-8 px-4 pb-16">
      <div className="max-w-2xl mx-auto">
        <h1 className="pixel-title text-gold text-xl text-center">HIGH SCORES</h1>
        <p className="text-frame-dim text-center mt-3 mb-8">{contest.period} · click a player for their days</p>
        <Leaderboard />
      </div>
    </main>
  )
}
