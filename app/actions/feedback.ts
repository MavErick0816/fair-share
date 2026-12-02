'use server'

import { prisma } from '../../lib/prisma'
import { requireUser } from '../../lib/auth'

export type FeedbackState = { error?: string; success?: string } | undefined

export async function submitFeedback(_state: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const user = await requireUser()
  const category = String(formData.get('category') ?? '')
  const message = String(formData.get('message') ?? '').trim()
  const categories = ['idea', 'issue', 'other']

  if (!categories.includes(category)) return { error: 'Choose a feedback type.' }
  if (message.length < 10) return { error: 'Please add a little more detail (at least 10 characters).' }
  if (message.length > 3000) return { error: 'Keep your feedback under 3,000 characters.' }

  try {
    await prisma.feedback.create({ data: { userId: user.id, category, message } })
  } catch {
    return { error: 'We could not send your feedback right now. Please try again in a moment.' }
  }
  return { success: 'Thanks for sharing your feedback. It has been sent.' }
}
