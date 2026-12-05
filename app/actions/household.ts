'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '../../lib/prisma'
import { requireUser } from '../../lib/auth'
import { chorePeriodKey } from '../../lib/chore-period'

async function verifyMember(householdId: string, userId: string) {
  if (!householdId) throw new Error('Choose a household first.')
  const membership = await prisma.householdMember.findUnique({ where: { householdId_userId: { householdId, userId } } })
  if (!membership) throw new Error('You are not a member of this household.')
  return membership
}

export async function createHousehold(formData: FormData) {
  const user = await requireUser()
  const name = String(formData.get('name') ?? '').trim()
  if (name.length < 2 || name.length > 60) throw new Error('Household name must be between 2 and 60 characters.')
  const inviteCode = randomBytes(6).toString('hex').toUpperCase()
  const household = await prisma.household.create({
    data: { name, inviteCode, ownerId: user.id, members: { create: { userId: user.id, role: 'owner' } } },
  })
  revalidatePath('/dashboard')
  redirect(`/dashboard?household=${household.id}`)
}

export async function joinHousehold(formData: FormData) {
  const user = await requireUser()
  const inviteCode = String(formData.get('inviteCode') ?? '').trim().toUpperCase()
  const household = await prisma.household.findUnique({ where: { inviteCode } })
  if (!household) redirect('/dashboard?join=invalid')
  await prisma.householdMember.upsert({
    where: { householdId_userId: { householdId: household.id, userId: user.id } },
    create: { householdId: household.id, userId: user.id },
    update: {},
  })
  revalidatePath('/dashboard')
  redirect(`/dashboard?household=${household.id}`)
}

export async function deleteHousehold(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const confirmed = formData.get('confirmDelete') === 'yes'
  const household = await prisma.household.findFirst({
    where: { id: householdId, ownerId: user.id, members: { some: { userId: user.id, role: 'owner' } } },
    select: { id: true },
  })
  if (!household) redirect('/settings?delete=unavailable')
  if (!confirmed) redirect(`/settings/delete-household?household=${household.id}&confirm=required`)

  await prisma.household.delete({ where: { id: household.id } })
  revalidatePath('/dashboard')
  revalidatePath('/settings')
  revalidatePath('/schedule')
  revalidatePath('/chat')
  redirect('/settings?deleted=1')
}

export async function leaveHousehold(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const newOwnerId = String(formData.get('newOwnerId') ?? '')
  const confirmed = formData.get('confirmLeave') === 'yes'
  const membership = await prisma.householdMember.findUnique({
    where: { householdId_userId: { householdId, userId: user.id } },
    include: { household: { select: { ownerId: true } } },
  })
  if (!membership) redirect('/settings?leave=unavailable')
  if (!confirmed) redirect(`/settings/leave-household?household=${householdId}&confirm=required`)

  if (membership.role === 'owner') {
    if (membership.household.ownerId !== user.id) redirect('/settings?leave=unavailable')
    const nextOwner = await prisma.householdMember.findFirst({ where: { householdId, userId: newOwnerId } })
    if (!nextOwner || nextOwner.userId === user.id) redirect(`/settings/leave-household?household=${householdId}&successor=required`)
  }

  await prisma.$transaction(async (tx) => {
    if (membership.role === 'owner') {
      await tx.household.update({ where: { id: householdId, ownerId: user.id }, data: { ownerId: newOwnerId } })
      await tx.householdMember.update({ where: { householdId_userId: { householdId, userId: newOwnerId } }, data: { role: 'owner' } })
    }
    const chores = await tx.chore.findMany({ where: { householdId }, select: { id: true, frequency: true } })
    if (chores.length) {
      await tx.choreAssignment.deleteMany({
        where: { userId: user.id, OR: chores.map((chore) => ({ choreId: chore.id, periodKey: chorePeriodKey(chore.frequency) })) },
      })
    }
    await tx.householdMember.delete({ where: { householdId_userId: { householdId, userId: user.id } } })
  })

  revalidatePath('/dashboard')
  revalidatePath('/settings')
  revalidatePath('/schedule')
  revalidatePath('/chat')
  redirect('/settings?left=1')
}

export async function addChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const effortScore = Number(formData.get('effortScore'))
  const frequency = String(formData.get('frequency') ?? '')
  await verifyMember(householdId, user.id)
  if (!title || title.length > 100 || !description || description.length > 1000 || !Number.isInteger(effortScore) || effortScore < 1 || effortScore > 5 || !['daily', 'weekly'].includes(frequency)) return
  const assignTo = String(formData.get('assignTo') ?? '')
  if (assignTo) await verifyMember(householdId, assignTo)
  const chore = await prisma.chore.create({ data: { title, description, frequency, effort_score: effortScore, householdId } })
  if (assignTo) {
    await prisma.choreAssignment.create({ data: { choreId: chore.id, userId: assignTo, periodKey: chorePeriodKey(frequency) } })
  }
  revalidatePath('/dashboard')
  revalidatePath('/schedule')
  redirect(`/dashboard?household=${householdId}`)
}

export async function assignChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const choreId = String(formData.get('choreId') ?? '')
  const assigneeId = String(formData.get('assigneeId') ?? '')
  await verifyMember(householdId, user.id)
  if (!assigneeId) {
    revalidatePath('/dashboard')
    redirect(`/dashboard?household=${householdId}&assign=missing-member`)
  }
  await verifyMember(householdId, assigneeId)
  const chore = await prisma.chore.findFirst({ where: { id: choreId, householdId }, select: { id: true, frequency: true } })
  if (!chore) throw new Error('That chore is not part of this household.')
  const periodKey = chorePeriodKey(chore.frequency)
  await prisma.choreAssignment.upsert({
    where: { choreId_periodKey: { choreId, periodKey } },
    create: { choreId, userId: assigneeId, periodKey },
    update: { userId: assigneeId, isCompleted: false },
  })
  revalidatePath('/dashboard')
  revalidatePath('/schedule')
}

export async function toggleChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const assignmentId = String(formData.get('assignmentId') ?? '')
  await verifyMember(householdId, user.id)
  const assignment = await prisma.choreAssignment.findFirst({
    where: { id: assignmentId, chore: { householdId } },
    select: { id: true, isCompleted: true, periodKey: true, chore: { select: { frequency: true } } },
  })
  if (!assignment || assignment.periodKey !== chorePeriodKey(assignment.chore.frequency)) return
  await prisma.choreAssignment.update({ where: { id: assignment.id }, data: { isCompleted: !assignment.isCompleted } })
  revalidatePath('/dashboard')
}

export async function deleteChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const choreId = String(formData.get('choreId') ?? '')
  await verifyMember(householdId, user.id)
  await prisma.chore.deleteMany({ where: { id: choreId, householdId } })
  revalidatePath('/dashboard')
  revalidatePath('/schedule')
}

export async function autoAssignChores(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  await verifyMember(householdId, user.id)
  const [members, chores] = await Promise.all([
    prisma.householdMember.findMany({ where: { householdId } }),
    prisma.chore.findMany({ where: { householdId }, include: { assignments: { where: { periodKey: { in: ['daily', 'weekly'].map((frequency) => chorePeriodKey(frequency)) } } } } }),
  ])
  if (!members.length) return
  const loads = members.map((member) => ({
    userId: member.userId,
    effort: chores.reduce((sum, chore) => sum + chore.assignments.filter((assignment) => assignment.userId === member.userId && !assignment.isCompleted).length * chore.effort_score, 0),
  }))
  const unassignedChores = chores.filter((chore) => chore.assignments.length === 0).sort((a, b) => b.effort_score - a.effort_score)
  for (const chore of unassignedChores) {
    loads.sort((a, b) => a.effort - b.effort)
    const lightest = loads[0]
    await prisma.choreAssignment.create({ data: { choreId: chore.id, userId: lightest.userId, periodKey: chorePeriodKey(chore.frequency) } })
    lightest.effort += chore.effort_score
  }
  revalidatePath('/dashboard')
  revalidatePath('/schedule')
}

export async function clearAssignments(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  await verifyMember(householdId, user.id)
  const chores = await prisma.chore.findMany({ where: { householdId }, select: { id: true, frequency: true } })
  if (chores.length) {
    await prisma.choreAssignment.deleteMany({
      where: { OR: chores.map((chore) => ({ choreId: chore.id, periodKey: chorePeriodKey(chore.frequency) })) },
    })
  }
  revalidatePath('/dashboard')
  revalidatePath('/schedule')
  redirect(`/dashboard?household=${householdId}&cleared=1`)
}
