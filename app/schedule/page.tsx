import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../lib/auth'
import { chorePeriodKey } from '../../lib/chore-period'
import { prisma } from '../../lib/prisma'

export default function Schedule({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading your schedule…</p></div></main>}><ScheduleContent searchParams={searchParams} /></Suspense>
}

async function ScheduleContent({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  const [user, { household: requestedId }] = await Promise.all([requireUser(), searchParams])
  const memberships = await prisma.householdMember.findMany({ where: { userId: user.id }, include: { household: true }, orderBy: { joinedAt: 'asc' } })
  const membership = memberships.find(({ household }) => household.id === requestedId) ?? memberships[0] ?? null
  const allChores = membership ? await prisma.chore.findMany({ where: { householdId: membership.householdId }, include: { assignments: { include: { user: true } } }, orderBy: { title: 'asc' } }) : []
  const chores = allChores.map((chore) => ({ ...chore, assignments: chore.assignments.filter(({ periodKey }) => periodKey === chorePeriodKey(chore.frequency)) }))
  return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">Make it a rhythm</span><h1>Schedule</h1><p className="muted">A quick look at what your household is keeping up with.</p></div><Link href={membership ? `/dashboard?household=${membership.householdId}` : '/dashboard'} className="button button-primary">Open chore board <span aria-hidden="true">→</span></Link></div>{memberships.length > 1 && <nav className="household-switcher" aria-label="Choose a household">{memberships.map(({ household }) => <Link key={household.id} href={`/schedule?household=${household.id}`} className={household.id === membership?.householdId ? 'household-tab household-tab-active' : 'household-tab'}>{household.name}</Link>)}</nav>}<section className="surface schedule-card"><div className="schedule-intro"><span className="schedule-sun">✳</span><div><h2>{membership ? `${membership.household.name}, in motion` : 'Your home rhythm starts here'}</h2><p>Keep shared responsibilities visible and make a routine that feels manageable.</p></div></div>{chores.length ? <ul className="schedule-list">{chores.map((chore) => <li key={chore.id}><span className="schedule-dot" /><span className="schedule-item-copy"><strong>{chore.title} <span className="frequency-pill">{chore.frequency === 'daily' ? 'Daily' : 'Weekly'}</span></strong>{chore.description && <small>{chore.description}</small>}<small>{chore.assignments[0] ? `${chore.assignments[0].user.name}${chore.assignments[0].isCompleted ? ' · done' : ' · up next'}` : 'Ready to assign'}</small></span><span className="effort-score">{chore.effort_score} effort</span></li>)}</ul> : <div className="schedule-empty"><p>Your household’s chores will appear here once you add them to the shared list.</p><Link href={membership ? `/dashboard?household=${membership.householdId}` : '/dashboard'} className="text-link">Go to your household →</Link></div>}</section></div></main>
}
