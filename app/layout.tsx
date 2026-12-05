import type { Metadata } from 'next'
import { Suspense } from 'react'
import './globals.css'
import Link from 'next/link'
import { getCurrentUser } from '../lib/auth'
import { signOut } from './actions/auth'

export const metadata: Metadata = {
  title: 'Fair Share',
  description: 'A calmer way to share the work of living together.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="nav-shell">
            <Link href="/" className="brand"><span className="brand-mark">f</span><span>fair share</span></Link>
            <Suspense fallback={<div className="site-nav" aria-hidden="true" />}><SiteNavigation /></Suspense>
          </div>
        </header>
        {children}
        <footer className="site-footer"><div className="footer-shell"><Link href="/" className="brand"><span className="brand-mark">f</span><span>fair share</span></Link><span>Less keeping score. More feeling at home.</span><span>© 2026 Fair Share</span></div></footer>
      </body>
    </html>
  )
}

async function SiteNavigation() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY))
  const user = configured ? await getCurrentUser() : null
  return <nav className="site-nav" aria-label="Main navigation">
    {user ? <><Link href="/dashboard">My household</Link><Link href="/schedule">Schedule</Link><Link href="/chat">Group chat</Link><Link href="/settings">Settings</Link><Link className="button button-outline nav-feedback" href="/feedback">Send feedback</Link><form action={signOut}><button className="nav-signout" type="submit">Sign out</button></form></> : <><Link href="/#how-it-works">How it works</Link><Link href="/#benefits">Why Fair Share</Link><Link className="nav-login" href="/login">Sign in</Link><Link className="button button-primary nav-cta" href="/signup">Get started</Link></>}
  </nav>
}
