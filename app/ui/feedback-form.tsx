'use client'

import { useActionState } from 'react'
import { submitFeedback, type FeedbackState } from '../actions/feedback'

export function FeedbackForm() {
  const [state, formAction, pending] = useActionState<FeedbackState, FormData>(submitFeedback, undefined)

  return <form action={formAction} className="stack-form feedback-form" key={state?.success ? 'sent' : 'ready'}>
    <label>What kind of feedback is this?
      <select name="category" defaultValue="idea" required>
        <option value="idea">An idea or suggestion</option>
        <option value="issue">A problem or bug</option>
        <option value="other">Something else</option>
      </select>
    </label>
    <label>Your feedback
      <textarea name="message" placeholder="Tell us what you think or what happened…" rows={7} minLength={10} maxLength={3000} required />
    </label>
    {state?.error && <p className="form-alert form-alert-error" role="alert">{state.error}</p>}
    {state?.success && <p className="form-alert form-alert-success" role="status">{state.success}</p>}
    <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send feedback'} <span aria-hidden="true">→</span></button>
    <p className="feedback-privacy">Your message is saved with your account so the Fair Share team can review it.</p>
  </form>
}
