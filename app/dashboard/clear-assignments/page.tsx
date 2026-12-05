import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { requireUser } from '../../../lib/auth'
import { chorePeriodKey } from '../../../lib/chore-period'
import { prisma } from '../../../lib/prisma'
import { clearAssignments } from '../../actions/household'

export default function ClearAssignmentsPage({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading confirmation…</p></div></main>}><ClearAssignmentsContent searchParams={searchParams} /></Suspense>
}

async function ClearAssignmentsContent({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  const [{ household: householdId }, user] = await Promise.all([searchParams, requireUser()])
  if (!householdId) redirect('/dashboard')
  const membership = await prisma.householdMember.findUnique({ where: { householdId_userId: { householdId, userId: user.id } }, include: { household: true } })
  if (!membership) redirect('/dashboard')

  const chores = await prisma.chore.findMany({ where: { householdId }, select: { id: true, frequency: true } })
  const currentAssignments = chores.length ? await prisma.choreAssignment.count({
    where: { OR: chores.map((chore) => ({ choreId: chore.id, periodKey: chorePeriodKey(chore.frequency) })) },
  }) : 0

  return <main className="workspace-page"><div className="workspace-shell settings-shell">
    <div className="workspace-heading"><div><span className="eyebrow">Household chore board</span><h1>Clear assignments</h1><p className="muted">Review what this will do before you continue.</p></div></div>
    <section className="surface clear-confirm-card" aria-labelledby="clear-title" aria-describedby="clear-description">
      <span className="clear-confirm-icon" aria-hidden="true">!</span>
      <span className="eyebrow">Please confirm</span>
      <h2 id="clear-title">Clear current assignments for {membership.household.name}?</h2>
      <p id="clear-description">{currentAssignments > 0 ? `This will unassign ${currentAssignments} current ${currentAssignments === 1 ? 'chore' : 'chores'} from household members.` : 'There are no current assignments to clear.'} Your chore list, descriptions, effort levels, and daily or weekly schedules will remain.</p>
      <div className="chore-form-actions"><Link href={`/dashboard?household=${householdId}`} className="button button-outline">Keep assignments</Link>{currentAssignments > 0 && <form action={clearAssignments}><input type="hidden" name="householdId" value={householdId} /><button type="submit" className="button button-danger-solid">Clear assignments</button></form>}</div>
    </section>
  </div></main>
}
