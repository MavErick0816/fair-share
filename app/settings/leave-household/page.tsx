import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../../lib/auth'
import { prisma } from '../../../lib/prisma'
import { leaveHousehold } from '../../actions/household'

export default function LeaveHouseholdPage({ searchParams }: { searchParams: Promise<{ household?: string; confirm?: string; successor?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading household details…</p></div></main>}><LeaveHouseholdContent searchParams={searchParams} /></Suspense>
}

async function LeaveHouseholdContent({ searchParams }: { searchParams: Promise<{ household?: string; confirm?: string; successor?: string }> }) {
  const [{ household: householdId, confirm, successor }, user] = await Promise.all([searchParams, requireUser()])
  const membership = await prisma.householdMember.findUnique({
    where: { householdId_userId: { householdId: householdId ?? '', userId: user.id } },
    include: { household: true },
  })
  if (!membership) return <main className="workspace-page"><div className="workspace-shell"><section className="surface clear-confirm-card household-leave-card"><span className="eyebrow">Household settings</span><h1>You are not a member of this household</h1><Link href="/settings" className="button button-outline">Back to settings</Link></section></div></main>

  const isOwner = membership.role === 'owner' && membership.household.ownerId === user.id
  const otherMembers = isOwner ? await prisma.householdMember.findMany({ where: { householdId: membership.householdId, userId: { not: user.id } }, include: { user: { select: { id: true, name: true } } }, orderBy: { joinedAt: 'asc' } }) : []
  if (isOwner && !otherMembers.length) return <main className="workspace-page"><div className="workspace-shell"><section className="surface clear-confirm-card household-leave-card"><span className="eyebrow">Household settings</span><h1>You’re the only member</h1><p>This household needs an owner. Invite another person first, then you can transfer ownership and leave. If you no longer need this household, you can delete it instead.</p><div className="chore-form-actions"><Link href={`/dashboard?household=${membership.householdId}`} className="button button-outline">Invite someone</Link><Link href={`/settings/delete-household?household=${membership.householdId}`} className="button button-danger">Delete household</Link></div></section></div></main>

  return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">Household settings</span><h1>Leave household</h1><p className="muted">Review what changes before you leave.</p></div><Link href="/settings" className="button button-outline">← Back to settings</Link></div><section className="surface clear-confirm-card household-leave-card"><span className="clear-confirm-icon leave-confirm-icon" aria-hidden="true">↗</span><span className="eyebrow">Confirm household change</span><h2>Leave “{membership.household.name}”?</h2>{isOwner ? <p>You’re the household owner. Choose a member to take over. They’ll become the new owner, and your current chores will be unassigned.</p> : <p>You’ll lose access to this household’s chore board, schedule, and group chat. Your Fair Share account and any other households will remain. Your current chores will be unassigned.</p>}{confirm === 'required' && <p className="form-alert form-alert-error" role="alert">Check the confirmation box before leaving.</p>}{successor === 'required' && <p className="form-alert form-alert-error" role="alert">Choose another household member to become the owner before leaving.</p>}<form action={leaveHousehold} className="household-leave-form"><input type="hidden" name="householdId" value={membership.householdId} />{isOwner && <label className="leave-successor">New household owner<select name="newOwnerId" defaultValue="" required><option value="" disabled>Choose a household member</option>{otherMembers.map(({ user: member }) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>}<label className="delete-confirm-check"><input type="checkbox" name="confirmLeave" value="yes" required /><span>I understand I will lose access to this household.</span></label><div className="chore-form-actions"><Link href={`/dashboard?household=${membership.householdId}`} className="button button-outline">Stay in household</Link><button type="submit" className="button button-danger-solid">Leave household</button></div></form></section></div></main>
}
