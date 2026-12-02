'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '../../lib/prisma'
import { requireUser } from '../../lib/auth'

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

export async function addChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const effortScore = Number(formData.get('effortScore'))
  await verifyMember(householdId, user.id)
  if (!title || title.length > 100 || !Number.isInteger(effortScore) || effortScore < 1 || effortScore > 5) return
  const chore = await prisma.chore.create({ data: { title, effort_score: effortScore, householdId } })
  const assignTo = String(formData.get('assignTo') ?? '')
  if (assignTo) {
    await verifyMember(householdId, assignTo)
    await prisma.choreAssignment.create({ data: { choreId: chore.id, userId: assignTo } })
  }
  revalidatePath('/dashboard')
}

export async function assignChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const choreId = String(formData.get('choreId') ?? '')
  const assigneeId = String(formData.get('assigneeId') ?? '')
  await verifyMember(householdId, user.id)
  await verifyMember(householdId, assigneeId)
  const chore = await prisma.chore.findFirst({ where: { id: choreId, householdId }, select: { id: true } })
  if (!chore) throw new Error('That chore is not part of this household.')
  await prisma.$transaction([
    prisma.choreAssignment.deleteMany({ where: { choreId } }),
    prisma.choreAssignment.create({ data: { choreId, userId: assigneeId } }),
  ])
  revalidatePath('/dashboard')
}

export async function toggleChore(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  const assignmentId = String(formData.get('assignmentId') ?? '')
  await verifyMember(householdId, user.id)
  const assignment = await prisma.choreAssignment.findFirst({
    where: { id: assignmentId, chore: { householdId } },
    select: { id: true, isCompleted: true },
  })
  if (!assignment) return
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
}

export async function autoAssignChores(formData: FormData) {
  const user = await requireUser()
  const householdId = String(formData.get('householdId') ?? '')
  await verifyMember(householdId, user.id)
  const [members, chores] = await Promise.all([
    prisma.householdMember.findMany({ where: { householdId } }),
    prisma.chore.findMany({ where: { householdId }, include: { assignments: true } }),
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
    await prisma.choreAssignment.create({ data: { choreId: chore.id, userId: lightest.userId } })
    lightest.effort += chore.effort_score
  }
  revalidatePath('/dashboard')
}
