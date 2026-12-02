import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../lib/auth'
import { FeedbackForm } from '../ui/feedback-form'

export default function FeedbackPage() {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading feedback form…</p></div></main>}><FeedbackContent /></Suspense>
}

async function FeedbackContent() {
  await requireUser()
  return <main className="workspace-page"><div className="workspace-shell settings-shell">
    <div className="workspace-heading"><div><span className="eyebrow">Help us improve</span><h1>Send feedback</h1><p className="muted">Share an idea, report a problem, or tell us how Fair Share is working for your household.</p></div><Link href="/dashboard" className="button button-outline">← Back to your household</Link></div>
    <section className="surface feedback-card"><FeedbackForm /></section>
  </div></main>
}
