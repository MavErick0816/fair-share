'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '../../lib/prisma'
import { requireUser } from '../../lib/auth'
import { createClient } from '../../lib/supabase/server'

export type AuthFormState = { error?: string; success?: string } | undefined

export async function signUp(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  if (name.length < 2) return { error: 'Please enter a name with at least 2 characters.' }
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a valid email address.' }
  if (password.length < 8) return { error: 'Use a password with at least 8 characters.' }

  try {
    const supabase = await createClient()
    const origin = (await headers()).get('origin') ?? 'http://localhost:3000'
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name }, emailRedirectTo: new URL('/auth/callback', process.env.NEXT_PUBLIC_SITE_URL ?? origin).toString() },
    })
    if (error) return { error: error.message }
    if (data.user && data.session) {
      await prisma.user.upsert({
        where: { id: data.user.id },
        create: { id: data.user.id, name, email },
        update: { name, email },
      })
      redirect('/dashboard')
    }
    return { success: 'Check your inbox for a confirmation link. You can sign in after confirming your email.' }
  } catch (error) {
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) throw error
    return { error: error instanceof Error ? error.message : 'We could not create your account. Please try again.' }
  }
}

export async function signIn(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  if (!email || !password) return { error: 'Enter your email and password.' }
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    if (data.user) {
      const name = String(data.user.user_metadata?.display_name ?? email.split('@')[0])
      await prisma.user.upsert({
        where: { id: data.user.id },
        create: { id: data.user.id, name, email },
        update: { email },
      })
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) throw error
    return { error: error instanceof Error ? error.message : 'We could not sign you in. Please try again.' }
  }
  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}

export async function updateProfile(formData: FormData) {
  const authenticatedUser = await requireUser()
  const name = String(formData.get('name') ?? '').trim()
  if (name.length < 2 || name.length > 60) return
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ data: { display_name: name } })
  if (error) return
  await prisma.user.update({ where: { id: authenticatedUser.id }, data: { name } })
  revalidatePath('/settings')
  revalidatePath('/dashboard')
}
