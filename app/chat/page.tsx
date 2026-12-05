import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '../../lib/auth'
import { prisma } from '../../lib/prisma'
import { sendHouseholdMessage } from '../actions/collaboration'
import { ChatRefresh } from '../ui/chat-refresh'

export default function ChatPage({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  return <Suspense fallback={<main className="workspace-page"><div className="workspace-shell"><p className="muted">Opening household chat…</p></div></main>}><ChatContent searchParams={searchParams} /></Suspense>
}

async function ChatContent({ searchParams }: { searchParams: Promise<{ household?: string }> }) {
  const [{ household: requestedId }, user] = await Promise.all([searchParams, requireUser()])
  const memberships = await prisma.householdMember.findMany({ where: { userId: user.id }, include: { household: true }, orderBy: { joinedAt: 'asc' } })
  if (!memberships.length) return <main className="workspace-page"><div className="workspace-shell"><div className="workspace-heading"><div><span className="eyebrow">Household chat</span><h1>Start with your household</h1><p className="muted">Create or join a household to start a group conversation.</p></div><Link href="/dashboard" className="button button-primary">Go to households →</Link></div></div></main>
  const membership = memberships.find(({ household }) => household.id === requestedId) ?? memberships[0]
  const messages = await prisma.householdMessage.findMany({ where: { householdId: membership.householdId }, include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' }, take: 75 })
  return <main className="workspace-page"><div className="workspace-shell chat-shell"><div className="workspace-heading"><div><span className="eyebrow">Your household, together</span><h1>Group chat</h1><p className="muted">A shared space for quick notes, plans, and chore coordination.</p></div><Link href={`/dashboard?household=${membership.householdId}`} className="button button-outline">← Back to household</Link></div>
    {memberships.length > 1 && <nav className="household-switcher" aria-label="Choose a household">{memberships.map(({ household }) => <Link key={household.id} href={`/chat?household=${household.id}`} className={household.id === membership.householdId ? 'household-tab household-tab-active' : 'household-tab'}>{household.name}</Link>)}</nav>}
    <section className="surface chat-card"><div className="chat-heading"><div><span className="eyebrow">{membership.household.name}</span><h2>Household messages</h2></div><ChatRefresh /></div><ol className="chat-messages" aria-live="polite">{messages.length ? [...messages].reverse().map((message) => <li key={message.id} className={message.userId === user.id ? 'chat-message chat-message-mine' : 'chat-message'}><span className="chat-avatar">{message.user.name.slice(0, 1).toUpperCase()}</span><div className="chat-message-content"><div className="chat-message-meta"><strong>{message.userId === user.id ? 'You' : message.user.name}</strong><time dateTime={message.createdAt.toISOString()}>{message.createdAt.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</time></div><p>{message.body}</p></div></li>) : <li className="chat-empty">No messages yet. Say hello to your household.</li>}</ol><form action={sendHouseholdMessage} className="chat-form"><input type="hidden" name="householdId" value={membership.householdId} /><label className="visually-hidden" htmlFor="chat-message">Message your household</label><textarea id="chat-message" name="body" placeholder="Write a message…" rows={2} maxLength={1000} required /><button type="submit" className="button button-primary">Send message <span aria-hidden="true">→</span></button></form></section></div></main>
}
