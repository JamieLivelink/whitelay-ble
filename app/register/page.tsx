import AuthForm from '@/components/AuthForm'
import TitleScreen from '@/components/TitleScreen'
import Link from 'next/link'

export default function RegisterPage() {
  return (
    <TitleScreen tagline="Create a player to join the high scores.">
      <AuthForm mode="register" />
      <p className="mt-5 text-frame-dim">
        Already playing?{' '}
        <Link href="/login" className="text-gold hover:underline">
          Log in
        </Link>
      </p>
    </TitleScreen>
  )
}
