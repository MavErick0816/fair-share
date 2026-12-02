import Link from 'next/link'
import { Suspense } from 'react'
import { getCurrentUser } from '../lib/auth'

const sampleChores = [
  { task: 'Kitchen reset', person: 'Alex', points: 3, color: 'mint' },
  { task: 'Take out recycling', person: 'Jordan', points: 1, color: 'blue' },
  { task: 'Water the plants', person: 'Sam', points: 2, color: 'peach' },
]

export default function Home() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY))
  return <main>
    <section className="hero-section">
      <div className="hero-copy">
        <span className="eyebrow"><span className="eyebrow-dot" /> A little more harmony at home</span>
        <h1>Home feels better<br />when <em>the work is shared.</em></h1>
        <p>Fair Share helps everyone see what needs doing, split chores more evenly, and get back to enjoying the space you share.</p>
        <div className="hero-actions"><Suspense fallback={<span className="button button-primary button-large" aria-busy="true">Loading your space…</span>}><HomepageCta configured={configured} /></Suspense><Link href="/#how-it-works" className="text-link">See how it works <span aria-hidden="true">↓</span></Link></div>
        <div className="hero-trust"><div className="avatar-stack" aria-hidden="true"><span>A</span><span>J</span><span>S</span></div><span>For roommates, partners, and families</span></div>
      </div>
      <div className="hero-visual" aria-label="Illustrative preview of a shared household chore list">
        <div className="sun-shape" />
        <div className="preview-card">
          <div className="preview-top"><div><span className="eyebrow">THIS WEEK</span><h2>Maple Street home</h2></div><span className="preview-menu">•••</span></div>
          <div className="preview-progress"><div className="progress-copy"><span>Looking good, team</span><strong>6 of 9 done</strong></div><div className="progress-track"><span /></div></div>
          <div className="preview-label">UP NEXT</div>
          <ul className="preview-list">{sampleChores.map((chore) => <li key={chore.task}><span className={`chore-icon ${chore.color}`} aria-hidden="true">✓</span><span className="preview-task"><strong>{chore.task}</strong><small>{chore.person} · {chore.points} effort points</small></span><span className="preview-check" aria-hidden="true" /></li>)}</ul>
          <div className="preview-foot"><span className="mini-sparkle">✳</span><span>Everyone’s effort is in balance</span></div>
          <span className="sample-note">Illustrative sample household</span>
        </div>
        <div className="floating-note"><span className="floating-icon">✦</span><span><strong>Fair by design</strong><small>Effort counts, not just chores</small></span></div>
        <div className="leaf-shape" aria-hidden="true">✳</div>
      </div>
    </section>

    <section className="benefit-strip" id="benefits"><div><span className="benefit-number">01</span><strong>Less mental load</strong><span>One shared place to see what’s next.</span></div><div><span className="benefit-number">02</span><strong>A fairer split</strong><span>Balance effort, not just task count.</span></div><div><span className="benefit-number">03</span><strong>Better teamwork</strong><span>Invite your household and pitch in together.</span></div></section>

    <section className="how-section" id="how-it-works"><div className="section-heading"><span className="eyebrow">Simple by design</span><h2>A home routine that works for everyone.</h2><p>Get your household on the same page in three small steps.</p></div><div className="steps-grid"><article className="step-card"><span className="step-index">01</span><div className="step-art step-art-home" aria-hidden="true"><span>⌂</span></div><h3>Make your home base</h3><p>Create a household and invite the people you live with using a simple join code.</p></article><article className="step-card"><span className="step-index">02</span><div className="step-art step-art-list" aria-hidden="true"><span>☷</span></div><h3>Add what needs doing</h3><p>Build a shared list and give each chore an effort score that reflects the work.</p></article><article className="step-card"><span className="step-index">03</span><div className="step-art step-art-spark" aria-hidden="true"><span>✳</span></div><h3>Share the load</h3><p>Assign chores fairly, check them off together, and keep the small stuff moving.</p></article></div></section>

    <section className="closing-cta"><div><span className="eyebrow">Start with one shared list</span><h2>Make home feel a little lighter.</h2><p>Set up your household in a few minutes. Invite your people whenever you’re ready.</p></div><Suspense fallback={<span className="button button-light button-large" aria-busy="true">Loading…</span>}><HomepageCta configured={configured} closing /></Suspense></section>
  </main>
}

async function HomepageCta({ configured, closing = false }: { configured: boolean; closing?: boolean }) {
  const user = configured ? await getCurrentUser() : null
  const href = user ? '/dashboard' : '/signup'
  const label = user ? 'Go to your household' : closing ? 'Get started for free' : 'Create your household'
  return <Link className={`button ${closing ? 'button-light' : 'button-primary'} button-large`} href={href}>{label} <span aria-hidden="true">→</span></Link>
}
