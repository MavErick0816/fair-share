'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '../../lib/prisma'
import { requireUser } from '../../lib/auth'
import { chorePeriodKey } from '../../lib/chore-period'

async function verifyMember(householdId: string, userId: string) {
  if (!householdId) throw new Error('Choose a household first.')
  const member = await prisma.householdMember.findUnique({ where: { householdId_userId: { householdId, userId } } })
  if (!member) throw new Error('You are not a member of this household.')
}

function refreshCollaboration(householdId: string) {
  revalidatePath('/dashboard')
  revalidatePath('/schedule')
  revalidatePath('/chat')
  revalidatePath(`/dashboard/trade?household=${householdId}`)
}

export async function proposeChoreTrade(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const offeredAssignmentId = String(formData.get('offeredAssignmentId') ?? '')
  const requestedAssignmentId = String(formData.get('requestedAssignmentId') ?? '')
  await verifyMember(householdId, user.id)
  if (!offeredAssignmentId || !requestedAssignmentId || offeredAssignmentId === requestedAssignmentId) redirect(`/dashboard?household=${householdId}&trade=invalid`)

  const [offered, requested] = await Promise.all([
    prisma.choreAssignment.findFirst({ where: { id: offeredAssignmentId, userId: user.id, chore: { householdId } }, include: { chore: true } }),
    prisma.choreAssignment.findFirst({ where: { id: requestedAssignmentId, chore: { householdId } }, include: { chore: true } }),
  ])
  if (!offered || !requested || requested.userId === user.id || offered.isCompleted || requested.isCompleted || offered.periodKey !== chorePeriodKey(offered.chore.frequency) || requested.periodKey !== chorePeriodKey(requested.chore.frequency)) redirect(`/dashboard?household=${householdId}&trade=unavailable`)
  const recipientMembership = await prisma.householdMember.findUnique({ where: { householdId_userId: { householdId, userId: requested.userId } }, select: { userId: true } })
  if (!recipientMembership) redirect(`/dashboard?household=${householdId}&trade=unavailable`)

  const openRequest = await prisma.choreTradeRequest.findFirst({
    where: { householdId, status: 'pending', OR: [{ offeredAssignmentId: { in: [offered.id, requested.id] } }, { requestedAssignmentId: { in: [offered.id, requested.id] } }] },
  })
  if (openRequest) redirect(`/dashboard?household=${householdId}&trade=already-pending`)

  await prisma.choreTradeRequest.create({ data: {
    householdId, proposerId: user.id, recipientId: requested.userId,
    offeredAssignmentId: offered.id, requestedAssignmentId: requested.id,
  } })
  refreshCollaboration(householdId)
  redirect(`/dashboard?household=${householdId}&trade=sent`)
}

export async function respondToChoreTrade(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const requestId = String(formData.get('requestId') ?? '')
  const decision = String(formData.get('decision') ?? '')
  await verifyMember(householdId, user.id)
  if (!['accept', 'decline'].includes(decision)) throw new Error('Choose whether to accept or decline the trade.')

  await prisma.$transaction(async (tx) => {
    const request = await tx.choreTradeRequest.findFirst({
      where: { id: requestId, householdId, recipientId: user.id, status: 'pending' },
      include: { offeredAssignment: { include: { chore: true } }, requestedAssignment: { include: { chore: true } } },
    })
    if (!request) throw new Error('This trade is no longer available.')
    if (decision === 'decline') {
      await tx.choreTradeRequest.update({ where: { id: request.id }, data: { status: 'declined', respondedAt: new Date() } })
      return
    }

    const { offeredAssignment: offered, requestedAssignment: requested } = request
    if (offered.isCompleted || requested.isCompleted || offered.userId !== request.proposerId || requested.userId !== request.recipientId || offered.periodKey !== chorePeriodKey(offered.chore.frequency) || requested.periodKey !== chorePeriodKey(requested.chore.frequency)) {
      await tx.choreTradeRequest.update({ where: { id: request.id }, data: { status: 'expired', respondedAt: new Date() } })
      return
    }
    const [offeredUpdate, requestedUpdate] = await Promise.all([
      tx.choreAssignment.updateMany({ where: { id: offered.id, userId: request.proposerId, isCompleted: false }, data: { userId: request.recipientId } }),
      tx.choreAssignment.updateMany({ where: { id: requested.id, userId: request.recipientId, isCompleted: false }, data: { userId: request.proposerId } }),
    ])
    if (offeredUpdate.count !== 1 || requestedUpdate.count !== 1) throw new Error('A chore changed while you were responding. Please refresh and try again.')
    await tx.choreTradeRequest.update({ where: { id: request.id }, data: { status: 'accepted', respondedAt: new Date() } })
  })
  refreshCollaboration(householdId)
}

export async function proposeChoreEdit(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const choreId = String(formData.get('choreId') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const effortScore = Number(formData.get('effortScore'))
  const frequency = String(formData.get('frequency') ?? '')
  await verifyMember(householdId, user.id)
  if (title.length < 2 || title.length > 100 || description.length > 1000 || !Number.isInteger(effortScore) || effortScore < 1 || effortScore > 5 || !['daily', 'weekly'].includes(frequency)) throw new Error('Check the chore details and try again.')
  const chore = await prisma.chore.findFirst({ where: { id: choreId, householdId } })
  if (!chore) throw new Error('That chore is not part of this household.')

  await prisma.$transaction(async (tx) => {
    const existing = await tx.choreEditProposal.findFirst({ where: { choreId, status: 'pending' } })
    if (existing) throw new Error('This chore already has an open edit vote.')
    const memberCount = await tx.householdMember.count({ where: { householdId } })
    const proposal = await tx.choreEditProposal.create({ data: {
      householdId, choreId, proposerId: user.id, proposedTitle: title,
      proposedDescription: description, proposedEffortScore: effortScore, proposedFrequency: frequency,
      votes: { create: { userId: user.id, approved: true } },
    } })
    if (memberCount <= 1) {
      await tx.chore.update({ where: { id: choreId }, data: { title, description, effort_score: effortScore, frequency } })
      await tx.choreEditProposal.update({ where: { id: proposal.id }, data: { status: 'approved' } })
    }
  })
  refreshCollaboration(householdId)
}

export async function voteOnChoreEdit(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const proposalId = String(formData.get('proposalId') ?? '')
  const approved = String(formData.get('vote') ?? '') === 'yes'
  await verifyMember(householdId, user.id)

  await prisma.$transaction(async (tx) => {
    const proposal = await tx.choreEditProposal.findFirst({ where: { id: proposalId, householdId, status: 'pending' } })
    if (!proposal) throw new Error('This edit vote is no longer open.')
    await tx.choreEditVote.upsert({
      where: { proposalId_userId: { proposalId, userId: user.id } },
      create: { proposalId, userId: user.id, approved },
      update: { approved, createdAt: new Date() },
    })
    const [yesVotes, noVotes, memberCount] = await Promise.all([
      tx.choreEditVote.count({ where: { proposalId, approved: true } }),
      tx.choreEditVote.count({ where: { proposalId, approved: false } }),
      tx.householdMember.count({ where: { householdId } }),
    ])
    const majority = Math.floor(memberCount / 2) + 1
    if (yesVotes >= majority) {
      const claimed = await tx.choreEditProposal.updateMany({ where: { id: proposalId, status: 'pending' }, data: { status: 'approved' } })
      if (claimed.count) await tx.chore.update({ where: { id: proposal.choreId }, data: { title: proposal.proposedTitle, description: proposal.proposedDescription, effort_score: proposal.proposedEffortScore, frequency: proposal.proposedFrequency } })
    } else if (noVotes >= majority) {
      await tx.choreEditProposal.updateMany({ where: { id: proposalId, status: 'pending' }, data: { status: 'rejected' } })
    }
  })
  refreshCollaboration(householdId)
}

export async function sendHouseholdMessage(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const body = String(formData.get('body') ?? '').trim()
  await verifyMember(householdId, user.id)
  if (!body || body.length > 1000) throw new Error('Messages must be between 1 and 1,000 characters.')
  await prisma.householdMessage.create({ data: { householdId, userId: user.id, body } })
  revalidatePath('/chat')
}
