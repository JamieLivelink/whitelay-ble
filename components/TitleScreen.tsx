import { contest } from '@/contest.config'

// Retro title-screen layout shared by the login, register and off-season pages
export default function TitleScreen({ tagline, children }: { tagline: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-10 text-center">
        <h1 className="pixel-title text-gold text-4xl sm:text-5xl [text-shadow:4px_4px_0_#000,8px_8px_0_#3434b0]">
          {contest.name.toUpperCase()}
        </h1>
        <p className="mt-5 text-lg text-frame-dim">{tagline}</p>
      </div>
      {children}
      <p className="mt-12 font-display text-[9px] text-frame-dim/70">{contest.footer}</p>
    </main>
  )
}
