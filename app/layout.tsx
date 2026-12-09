import type { Metadata } from 'next'
import { Press_Start_2P, Pixelify_Sans } from 'next/font/google'
import './globals.css'
import NavBar from '@/components/NavBar'
import { contest } from '@/contest.config'

// Press Start 2P for headings, labels and numbers; Pixelify Sans for readable body text
const pressStart = Press_Start_2P({ variable: '--font-press-start', weight: '400', subsets: ['latin'] })
const pixelify = Pixelify_Sans({ variable: '--font-pixelify', subsets: ['latin'] })

export const metadata: Metadata = {
  title: contest.name,
  description: contest.description,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${pressStart.variable} ${pixelify.variable} h-full`}>
      <body className="min-h-full flex flex-col text-frame font-sans">
        <NavBar />
        <div className="pt-14 flex-1 flex flex-col">{children}</div>
      </body>
    </html>
  )
}
