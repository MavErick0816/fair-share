import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { requireUser } from '../../../lib/auth'
import { prisma } from '../../../lib/prisma'
import { addChore } from '../../actions/household'

export default function NewChorePage({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading chore form…</p></div></main>}><NewChoreContent searchParams={searchParams} /></Suspense>
}

async function NewChoreContent({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  const [{ household: householdId }, user] = await Promise.all([searchParams, requireUser()])
  if (!householdId) redirect('/dashboard')

  const membership = await prisma.householdMember.findUnique({
    where: { householdId_userId: { householdId, userId: user.id } },
    include: { household: true },
  })
  if (!membership) redirect('/dashboard')

  const members = await prisma.householdMember.findMany({ where: { householdId }, include: { user: true }, orderBy: { joinedAt: 'asc' } })

  return <main className="workspace-page"><div className="workspace-shell settings-shell">
    <div className="workspace-heading"><div><span className="eyebrow">Build your shared list</span><h1>Add a chore</h1><p className="muted">Describe the task, set its effort, and choose how often it comes around.</p></div><Link href={`/dashboard?household=${householdId}`} className="button button-outline">← Back to {membership.household.name}</Link></div>
    <section className="surface chore-form-card">
      <form action={addChore} className="stack-form chore-form">
        <input type="hidden" name="householdId" value={householdId} />
        <label>Chore name<input name="title" placeholder="For example, take out the trash" required minLength={2} maxLength={100} /></label>
        <label>Description<textarea name="description" placeholder="What needs to be done? Add any helpful details for your household." rows={5} required maxLength={1000} /></label>
        <div className="chore-form-grid">
          <label>Effort level<select name="effortScore" defaultValue="" required><option value="" disabled>Choose effort</option><option value="1">1 · Very light</option><option value="2">2 · Light</option><option value="3">3 · Moderate</option><option value="4">4 · Hefty</option><option value="5">5 · A lot of work</option></select></label>
          <label>Repeats<select name="frequency" defaultValue="" required><option value="" disabled>Choose frequency</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label>
        </div>
        <p className="chore-form-hint">Daily assignments reset at midnight UTC. Weekly assignments reset Monday at midnight UTC.</p>
        <label>Assign to someone now <span className="optional-label">Optional</span><select name="assignTo" defaultValue=""><option value="">Leave unassigned</option>{members.map(({ user: member }) => <option key={member.id} value={member.id}>{member.name}{member.id === user.id ? ' (you)' : ''}</option>)}</select></label>
        <div className="chore-form-actions"><Link href={`/dashboard?household=${householdId}`} className="button button-outline">Cancel</Link><button type="submit" className="button button-primary">Save chore <span aria-hidden="true">→</span></button></div>
      </form>
    </section>
  </div></main>
}
