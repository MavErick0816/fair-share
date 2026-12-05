import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../../lib/auth'
import { prisma } from '../../../lib/prisma'
import { proposeChoreEdit } from '../../actions/collaboration'

export default function ProposeEditPage({ searchParams }: { searchParams: Promise<{ household?: string; chore?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading chore details…</p></div></main>}><ProposeEditContent searchParams={searchParams} /></Suspense>
}

async function ProposeEditContent({ searchParams }: { searchParams: Promise<{ household?: string; chore?: string }> }) {
  const [{ household: householdId, chore: choreId }, user] = await Promise.all([searchParams, requireUser()])
  const [membership, chore] = await Promise.all([
    prisma.householdMember.findUnique({ where: { householdId_userId: { householdId: householdId ?? '', userId: user.id } }, include: { household: true } }),
    prisma.chore.findFirst({ where: { id: choreId ?? '', householdId: householdId ?? '' } }),
  ])
  if (!membership || !chore) return <main className="workspace-page"><div className="workspace-shell"><p className="muted">We couldn’t find that chore in your household.</p><Link href="/dashboard" className="button button-outline">Back to household</Link></div></main>
  const openProposal = await prisma.choreEditProposal.findFirst({ where: { choreId: chore.id, status: 'pending' } })
  return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">Household vote</span><h1>Suggest a chore edit</h1><p className="muted">Changes take effect when a majority of household members approve.</p></div><Link href={`/dashboard?household=${membership.householdId}`} className="button button-outline">← Back to household</Link></div><section className="surface collaboration-form-card"><span className="eyebrow">{membership.household.name}</span><h2>{chore.title}</h2>{openProposal ? <div className="form-alert">There is already an open edit vote for this chore. You can vote on it from the household board.</div> : <form action={proposeChoreEdit} className="stack-form collaboration-form"><input type="hidden" name="householdId" value={membership.householdId} /><input type="hidden" name="choreId" value={chore.id} /><label>Chore name<input name="title" defaultValue={chore.title} minLength={2} maxLength={100} required /></label><label>Description<textarea name="description" defaultValue={chore.description} maxLength={1000} rows={4} /></label><div className="chore-form-grid"><label>Effort level<select name="effortScore" defaultValue={String(chore.effort_score)} required>{[1,2,3,4,5].map((score) => <option key={score} value={score}>{score} · {['Very light','Light','Medium','Heavy','Very heavy'][score - 1]}</option>)}</select></label><label>Repeats<select name="frequency" defaultValue={chore.frequency} required><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label></div><button className="button button-primary" type="submit">Put this change to a vote →</button></form>}</section></div></main>
}
