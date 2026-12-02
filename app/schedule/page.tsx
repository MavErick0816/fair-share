import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../lib/auth'
import { prisma } from '../../lib/prisma'

export default function Schedule() {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading your schedule…</p></div></main>}><ScheduleContent /></Suspense>
}

async function ScheduleContent() {
  const user = await requireUser()
  const membership = await prisma.householdMember.findFirst({ where: { userId: user.id }, include: { household: true } })
  const chores = membership ? await prisma.chore.findMany({ where: { householdId: membership.householdId }, include: { assignments: { include: { user: true } } }, orderBy: { title: 'asc' } }) : []
  return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">Make it a rhythm</span><h1>Schedule</h1><p className="muted">A quick look at what your household is keeping up with.</p></div><Link href="/dashboard" className="button button-primary">Open chore board <span aria-hidden="true">→</span></Link></div><section className="surface schedule-card"><div className="schedule-intro"><span className="schedule-sun">✳</span><div><h2>{membership ? `${membership.household.name}, in motion` : 'Your home rhythm starts here'}</h2><p>Keep shared responsibilities visible and make a routine that feels manageable.</p></div></div>{chores.length ? <ul className="schedule-list">{chores.map((chore) => <li key={chore.id}><span className="schedule-dot" /><span><strong>{chore.title}</strong><small>{chore.assignments[0] ? `${chore.assignments[0].user.name}${chore.assignments[0].isCompleted ? ' · done' : ' · up next'}` : 'Ready to assign'}</small></span><span className="effort-score">{chore.effort_score} effort</span></li>)}</ul> : <div className="schedule-empty"><p>Your household’s chores will appear here once you add them to the shared list.</p><Link href="/dashboard" className="text-link">Go to your household →</Link></div>}</section></div></main>
}
