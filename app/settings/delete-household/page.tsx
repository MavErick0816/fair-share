import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../../lib/auth'
import { prisma } from '../../../lib/prisma'
import { deleteHousehold } from '../../actions/household'

export default function DeleteHouseholdPage({ searchParams }: { searchParams: Promise<{ household?: string; confirm?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading household details…</p></div></main>}><DeleteHouseholdContent searchParams={searchParams} /></Suspense>
}

async function DeleteHouseholdContent({ searchParams }: { searchParams: Promise<{ household?: string; confirm?: string }> }) {
  const [{ household: householdId, confirm }, user] = await Promise.all([searchParams, requireUser()])
  const membership = await prisma.householdMember.findUnique({
    where: { householdId_userId: { householdId: householdId ?? '', userId: user.id } },
    include: { household: true },
  })
  const isOwner = membership?.role === 'owner' && membership.household.ownerId === user.id
  if (!membership || !isOwner) return <main className="workspace-page"><div className="workspace-shell"><div className="surface clear-confirm-card"><span className="eyebrow">Household settings</span><h1>Owner access required</h1><p>Only the household owner can delete this household.</p><Link href="/settings" className="button button-outline">Back to settings</Link></div></div></main>

  return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">Household settings</span><h1>Delete household</h1><p className="muted">Review what will happen before confirming.</p></div><Link href="/settings" className="button button-outline">← Back to settings</Link></div><section className="surface clear-confirm-card household-delete-card"><span className="clear-confirm-icon" aria-hidden="true">!</span><span className="eyebrow">Permanent action</span><h2>Delete “{membership.household.name}”?</h2><p>This permanently removes the household, its members’ access, chores and assignments, trade requests, edit votes, and group chat messages. Other members’ Fair Share accounts will remain, but they will no longer belong to this household.</p>{confirm === 'required' && <p className="form-alert form-alert-error" role="alert">Check the confirmation box before deleting the household.</p>}<form action={deleteHousehold} className="household-delete-form"><input type="hidden" name="householdId" value={membership.householdId} /><label className="delete-confirm-check"><input type="checkbox" name="confirmDelete" value="yes" required /><span>I understand this will permanently delete this household and its shared data.</span></label><div className="chore-form-actions"><Link href={`/dashboard?household=${membership.householdId}`} className="button button-outline">Keep household</Link><button type="submit" className="button button-danger-solid">Permanently delete household</button></div></form></section></div></main>
}
