import AuthForm from '@/components/AuthForm'
import TitleScreen from '@/components/TitleScreen'
import Link from 'next/link'
import { contest } from '@/contest.config'

export default function LoginPage() {
  return (
    <TitleScreen tagline={contest.tagline}>
      <AuthForm mode="login" />
      <p className="mt-5 text-frame-dim">
        No account?{' '}
        <Link href="/register" className="text-gold hover:underline">
          New player
        </Link>
      </p>
    </TitleScreen>
  )
}
