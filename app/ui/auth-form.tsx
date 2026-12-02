'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { signIn, signUp, type AuthFormState } from '../actions/auth'

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const action = mode === 'signup' ? signUp : signIn
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(action, undefined)
  const signingUp = mode === 'signup'

  return (
    <form action={formAction} className="auth-form">
      {signingUp && <label>Your name<input name="name" autoComplete="name" required minLength={2} placeholder="Jordan Lee" /></label>}
      <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
      <label>Password<input name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} required minLength={signingUp ? 8 : undefined} placeholder={signingUp ? 'At least 8 characters' : 'Your password'} /></label>
      {state?.error && <p className="form-alert form-alert-error" role="alert">{state.error}</p>}
      {state?.success && <p className="form-alert form-alert-success" role="status">{state.success}</p>}
      <button className="button button-primary button-wide" disabled={pending} type="submit">{pending ? 'Please wait…' : signingUp ? 'Create your account' : 'Sign in'}</button>
      <p className="auth-switch">{signingUp ? 'Already have an account?' : 'New to Fair Share?'} <Link href={signingUp ? '/login' : '/signup'}>{signingUp ? 'Sign in' : 'Create an account'}</Link></p>
    </form>
  )
}
