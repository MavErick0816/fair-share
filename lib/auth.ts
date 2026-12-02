import { redirect } from 'next/navigation'
import { prisma } from './prisma'
import { createClient } from './supabase/server'

export async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const email = user.email ?? null
  const name = String(user.user_metadata?.display_name ?? user.user_metadata?.name ?? email?.split('@')[0] ?? 'Household member')
  const profile = await prisma.user.upsert({
    where: { id: user.id },
    create: { id: user.id, name, email },
    update: { email },
  })
  return { ...user, profile }
}
