import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../../lib/auth'
import { prisma } from '../../../lib/prisma'
import { chorePeriodKey } from '../../../lib/chore-period'
import { proposeChoreTrade } from '../../actions/collaboration'

export default function TradePage({ searchParams }: { searchParams: Promise<{ household?: string; assignment?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading trade options…</p></div></main>}><TradeContent searchParams={searchParams} /></Suspense>
}

async function TradeContent({ searchParams }: { searchParams: Promise<{ household?: string; assignment?: string }> }) {
  const [{ household: requestedHousehold, assignment: assignmentId }, user] = await Promise.all([searchParams, requireUser()])
  const memberships = await prisma.householdMember.findMany({ where: { userId: user.id }, include: { household: true }, orderBy: { joinedAt: 'asc' } })
  const membership = memberships.find(({ household }) => household.id === requestedHousehold) ?? memberships[0]
  if (!membership) return <main className="workspace-page"><div className="workspace-shell"><p className="muted">Join a household before trading chores.</p><Link href="/dashboard" className="button button-primary">Go to households →</Link></div></main>
  const [offeredAssignments, requestedAssignments] = await Promise.all([
    prisma.choreAssignment.findMany({ where: { userId: user.id, isCompleted: false, chore: { householdId: membership.householdId } }, include: { chore: true, offeredInTrades: { where: { status: 'pending' }, select: { id: true } }, requestedInTrades: { where: { status: 'pending' }, select: { id: true } } }, orderBy: { chore: { title: 'asc' } } }),
    prisma.choreAssignment.findMany({ where: { userId: { not: user.id }, isCompleted: false, chore: { householdId: membership.householdId } }, include: { chore: true, user: { select: { id: true, name: true } }, offeredInTrades: { where: { status: 'pending' }, select: { id: true } }, requestedInTrades: { where: { status: 'pending' }, select: { id: true } } }, orderBy: { chore: { title: 'asc' } } }),
  ])
  const activeOffered = offeredAssignments.filter(({ periodKey, chore, offeredInTrades, requestedInTrades }) => periodKey === chorePeriodKey(chore.frequency) && offeredInTrades.length === 0 && requestedInTrades.length === 0)
  const targetChore = activeOffered.find(({ id }) => id === assignmentId)?.chore
  const activeTargets = requestedAssignments.filter(({ periodKey, chore, offeredInTrades, requestedInTrades }) => periodKey === chorePeriodKey(chore.frequency) && offeredInTrades.length === 0 && requestedInTrades.length === 0)
  return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">A fair swap</span><h1>Trade a chore</h1><p className="muted">Offer one of your current chores in exchange for another member’s.</p></div><Link href={`/dashboard?household=${membership.householdId}`} className="button button-outline">← Back to household</Link></div>
    <section className="surface collaboration-form-card"><span className="eyebrow">{membership.household.name}</span><h2>Make a trade request</h2><p className="muted">The other person must accept before assignments change. Completed chores can’t be traded.</p>{!activeOffered.length || !activeTargets.length ? <div className="form-alert">A trade needs one unfinished chore assigned to you and one assigned to someone else in this period.</div> : <form action={proposeChoreTrade} className="stack-form collaboration-form"><input type="hidden" name="householdId" value={membership.householdId} /><label>Your chore<select name="offeredAssignmentId" defaultValue={activeOffered.some(({ id }) => id === assignmentId) ? assignmentId : ''} required><option value="" disabled>Choose one of your chores</option>{activeOffered.map(({ id, chore }) => <option key={id} value={id}>{chore.title} · {chore.effort_score} effort</option>)}</select></label>{targetChore && <p className="trade-summary">You’re offering <strong>{targetChore.title}</strong> in exchange for:</p>}<label>Chore you’d like<select name="requestedAssignmentId" defaultValue="" required><option value="" disabled>Choose another member’s chore</option>{activeTargets.map(({ id, chore, user: assignee }) => <option key={id} value={id}>{chore.title} · {assignee.name} · {chore.effort_score} effort</option>)}</select></label><button className="button button-primary" type="submit">Send trade request →</button></form>}</section>
  </div></main>
}
