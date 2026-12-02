import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../lib/auth'
import { prisma } from '../../lib/prisma'
import { addChore, assignChore, autoAssignChores, createHousehold, deleteChore, joinHousehold, toggleChore } from '../actions/household'

export default function Dashboard({ searchParams }: { searchParams: Promise<{ household?: string; join?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading your household…</p></div></main>}><DashboardContent searchParams={searchParams} /></Suspense>
}

async function DashboardContent({ searchParams }: { searchParams: Promise<{ household?: string; join?: string }> }) {
  const [{ household: requestedId, join }, user] = await Promise.all([searchParams, requireUser()])
  const memberships = await prisma.householdMember.findMany({
    where: { userId: user.id }, include: { household: true }, orderBy: { joinedAt: 'asc' },
  })

  if (!memberships.length) return <main className="workspace-page"><div className="workspace-shell"><span className="eyebrow">Your home, together</span><h1>Let’s get your household set up.</h1><p className="muted workspace-intro">Create a shared space or join one with an invite code from someone you live with.</p><div className="setup-grid"><section className="surface setup-card"><span className="setup-icon">⌂</span><h2>Create a household</h2><p>Start a shared chore list and invite the rest of your household.</p><form action={createHousehold} className="stack-form"><label>Household name<input name="name" placeholder="Maple Street home" required minLength={2} maxLength={60} /></label><button type="submit" className="button button-primary">Create household <span aria-hidden="true">→</span></button></form></section><section className="surface setup-card"><span className="setup-icon setup-icon-blue">↗</span><h2>Join a household</h2><p>Have a code? Enter it here to join your household’s shared list.</p>{join === 'invalid' && <p className="form-alert form-alert-error">That invite code wasn’t recognized. Check it and try again.</p>}<form action={joinHousehold} className="stack-form"><label>Invite code<input name="inviteCode" placeholder="12-character code" required maxLength={12} minLength={12} /></label><button type="submit" className="button button-outline">Join household</button></form></section></div></div></main>

  const activeMembership = memberships.find(({ household }) => household.id === requestedId) ?? memberships[0]
  const household = activeMembership.household
  const [members, chores] = await Promise.all([
    prisma.householdMember.findMany({ where: { householdId: household.id }, include: { user: { include: { assignments: { where: { chore: { householdId: household.id } }, include: { chore: true } } } } }, orderBy: { joinedAt: 'asc' } }),
    prisma.chore.findMany({ where: { householdId: household.id }, include: { assignments: { include: { user: true } } }, orderBy: { title: 'asc' } }),
  ])
  const assignments = chores.flatMap((chore) => chore.assignments)
  const completedCount = assignments.filter(({ isCompleted }) => isCompleted).length
  const openChores = chores.filter((chore) => !chore.assignments.some(({ isCompleted }) => isCompleted)).length
  const percentComplete = assignments.length ? Math.round(completedCount / assignments.length * 100) : 0

  return <main className="workspace-page"><div className="workspace-shell">
    <div className="workspace-heading"><div><span className="eyebrow">Your household</span><h1>{household.name}</h1><p className="muted">A clear view of the little things that keep home running.</p></div><Link className="button button-outline" href="/settings">Household settings <span aria-hidden="true">↗</span></Link></div>
    {memberships.length > 1 && <nav className="household-switcher" aria-label="Choose a household">{memberships.map(({ household: option }) => <Link key={option.id} href={`/dashboard?household=${option.id}`} className={option.id === household.id ? 'household-tab household-tab-active' : 'household-tab'}>{option.name}</Link>)}</nav>}

    <section className="dashboard-summary"><div className="summary-copy"><span className="eyebrow">This week</span><h2>Small wins add up.</h2><p>{completedCount ? `${completedCount} ${completedCount === 1 ? 'chore is' : 'chores are'} checked off. Keep the momentum going.` : 'A fresh list is a good place to start together.'}</p></div><div className="summary-progress"><div><span>Household progress</span><strong>{percentComplete}%</strong></div><div className="progress-track"><span style={{ width: `${percentComplete}%` }} /></div><small>{openChores} {openChores === 1 ? 'chore' : 'chores'} still on the list</small></div></section>

    <div className="dashboard-toolbar"><div><span className="eyebrow">Shared responsibilities</span><h2>The chore board</h2></div><form action={autoAssignChores}><input type="hidden" name="householdId" value={household.id} /><button className="button button-primary" type="submit">✳ Balance the list</button></form></div>
    <section className="surface chore-board"><div className="member-grid">{members.map(({ user: member }) => {
      const assigned = member.assignments.filter(({ chore }) => chore.householdId === household.id)
      const effort = assigned.filter(({ isCompleted }) => !isCompleted).reduce((sum, { chore }) => sum + chore.effort_score, 0)
      return <article className="member-card" key={member.id}><div className="member-heading"><span className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</span><div><h3>{member.name}{member.id === user.id ? <span className="you-tag">You</span> : null}</h3><p>{assigned.length ? `${assigned.length} assigned ${assigned.length === 1 ? 'chore' : 'chores'}` : 'Ready to pitch in'}</p></div><span className="effort-pill">{effort} effort</span></div><ul className="task-list">{assigned.map(({ id, chore, isCompleted }) => <li key={id} className={isCompleted ? 'task-row task-complete' : 'task-row'}><form action={toggleChore}><input type="hidden" name="householdId" value={household.id} /><input type="hidden" name="assignmentId" value={id} /><button className="task-check" type="submit" aria-label={isCompleted ? `Reopen ${chore.title}` : `Complete ${chore.title}`}>{isCompleted ? '✓' : ''}</button></form><span className="task-name">{chore.title}</span><span className="effort-score">{chore.effort_score} pts</span></li>)}</ul><div className="member-footer"><span>Shared household member</span></div></article>
    })}</div>

    <div className="unassigned-section"><div className="unassigned-heading"><div><h3>Shared list</h3><p>Assign a chore or balance the list automatically.</p></div><span className="count-pill">{chores.length} {chores.length === 1 ? 'chore' : 'chores'}</span></div>
      <ul className="shared-chore-list">{chores.length ? chores.map((chore) => { const assignment = chore.assignments[0]; return <li key={chore.id}><div><strong>{chore.title}</strong><span className="effort-score">{chore.effort_score} effort</span>{assignment && <small className="assigned-to">Assigned to {assignment.user.name}{assignment.isCompleted ? ' · complete' : ''}</small>}</div>{!assignment && members.length > 0 && <form action={assignChore} className="inline-assign"><input type="hidden" name="householdId" value={household.id} /><input type="hidden" name="choreId" value={chore.id} /><select name="assigneeId" aria-label={`Assign ${chore.title}`} defaultValue=""><option value="" disabled>Assign to…</option>{members.map(({ user: member }) => <option key={member.id} value={member.id}>{member.name}</option>)}</select><button type="submit" className="button button-small button-outline">Assign</button></form>}<form action={deleteChore}><input type="hidden" name="householdId" value={household.id} /><input type="hidden" name="choreId" value={chore.id} /><button className="remove-button" type="submit" aria-label={`Remove ${chore.title}`}>Remove</button></form></li> }) : <li className="empty-list">Your shared list is ready. Add a first chore below.</li>}</ul>
      <form action={addChore} className="add-chore-form"><input type="hidden" name="householdId" value={household.id} /><label className="visually-hidden" htmlFor="new-chore">Chore name</label><input id="new-chore" name="title" placeholder="Add a chore, like ‘Water the plants’" required maxLength={100} /><label className="visually-hidden" htmlFor="effort-score">Effort points</label><select id="effort-score" name="effortScore" defaultValue="2"><option value="1">1 point</option><option value="2">2 points</option><option value="3">3 points</option><option value="4">4 points</option><option value="5">5 points</option></select><button className="button button-primary" type="submit">Add chore <span aria-hidden="true">+</span></button></form>
    </div></section>

    <section className="invite-banner"><div><span className="eyebrow">Bring everyone in</span><h2>Good teamwork starts with an invite.</h2><p>Share this code with the people in your household.</p></div><div className="invite-code"><span>HOUSEHOLD CODE</span><strong>{household.inviteCode}</strong><small>They can enter this after creating an account.</small></div></section>
  </div></main>
}
