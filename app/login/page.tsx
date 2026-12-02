import Link from 'next/link'
import { Suspense } from 'react'
import { AuthForm } from '../ui/auth-form'

export default function LoginPage({ searchParams }: { searchParams: Promise<{ confirmed?: string }> }) {
  return <Suspense fallback={<main className="auth-page"><section className="auth-panel"><p className="muted">Loading sign in…</p></section></main>}><LoginContent searchParams={searchParams} /></Suspense>
}

async function LoginContent({ searchParams }: { searchParams: Promise<{ confirmed?: string }> }) {
  const { confirmed } = await searchParams
  return <main className="auth-page"><div className="auth-aside"><Link className="brand brand-light" href="/"> <span className="brand-mark">f</span> fair share</Link><div><span className="eyebrow">A calmer kind of teamwork</span><h1>Make room for the good stuff.</h1><p>Get the little things out of the way, so home feels more like home.</p></div><div className="auth-aside-foot">Shared effort. Easier living.</div></div><section className="auth-panel"><div className="auth-panel-inner"><Link className="back-link" href="/">← Back to home</Link><span className="eyebrow">Welcome back</span><h2>Sign in to your space</h2><p className="muted">Your household, right where you left it.</p>{confirmed && <p className="form-alert form-alert-success">Your email is confirmed. Sign in to continue.</p>}<AuthForm mode="login" /></div></section></main>
}
