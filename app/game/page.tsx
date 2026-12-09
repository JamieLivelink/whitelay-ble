import { redirect } from 'next/navigation'
import { getSessionFromCookies } from '@/lib/auth'
import GameBoard from '@/components/GameBoard'

export default async function GamePage() {
  const session = await getSessionFromCookies()
  if (!session) redirect('/login')

  return (
    <main className="min-h-screen pt-6 px-4">
      <GameBoard username={session.username} />
    </main>
  )
}
