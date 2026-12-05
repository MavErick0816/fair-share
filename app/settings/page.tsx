import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../lib/auth'
import { prisma } from '../../lib/prisma'
import { signOut, updateProfile } from '../actions/auth'

export default function Settings({ searchParams }: { searchParams: Promise<{ deleted?: string; delete?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Loading your settings…</p></div></main>}><SettingsContent searchParams={searchParams} /></Suspense>
}

async function SettingsContent({ searchParams }: { searchParams: Promise<{ deleted?: string; delete?: string }> }) {
  const [user, { deleted, delete: deleteStatus }] = await Promise.all([requireUser(), searchParams])
  const memberships = await prisma.householdMember.findMany({ where: { userId: user.id }, include: { household: true } })
  return <main className="workspace-page"><div className="workspace-shell settings-shell"><div className="workspace-heading"><div><span className="eyebrow">Your account</span><h1>Settings</h1><p className="muted">Manage your profile and the households you share.</p></div><Link href="/dashboard" className="button button-outline">← Back to household</Link></div>{deleted === '1' && <p className="form-alert form-alert-success" role="status">The household and its shared data have been deleted.</p>}{deleteStatus === 'unavailable' && <p className="form-alert form-alert-error" role="alert">Only the household owner can delete it.</p>}<section className="surface settings-card"><span className="eyebrow">Personal information</span><div className="profile-row"><span className="profile-avatar">{user.profile.name.slice(0, 1).toUpperCase()}</span><div><h2>{user.profile.name}</h2><p>{user.email}</p></div></div><form action={updateProfile} className="stack-form"><label>Display name<input name="name" defaultValue={user.profile.name} minLength={2} maxLength={60} required /></label><button className="button button-outline" type="submit">Save name</button></form><div className="settings-divider" /><span className="eyebrow">Your households</span><ul className="settings-households">{memberships.map(({ household, role }) => <li key={household.id}><span><strong>{household.name}</strong><small>{role === 'owner' ? 'Household owner' : 'Member'}</small></span><div className="settings-household-actions"><Link href={`/dashboard?household=${household.id}`}>Open household <span aria-hidden="true">→</span></Link>{role === 'owner' && household.ownerId === user.id && <Link className="settings-delete-link" href={`/settings/delete-household?household=${household.id}`}>Delete household</Link>}</div></li>)}</ul><div className="settings-divider" /><div className="account-actions"><div><strong>Ready to head out?</strong><p>Sign out of your Fair Share account on this device.</p></div><form action={signOut}><button className="button button-outline" type="submit">Sign out</button></form></div></section></div></main>
}
