import Link from 'next/link'
import { AuthForm } from '../ui/auth-form'

export default function SignupPage() {
  return <main className="auth-page"><div className="auth-aside"><Link className="brand brand-light" href="/"> <span className="brand-mark">f</span> fair share</Link><div><span className="eyebrow">A home that works for everyone</span><h1>Start on the same page.</h1><p>Create your account, start a household, and share the little things that keep a home running.</p></div><div className="auth-aside-foot">No more “I thought you did it.”</div></div><section className="auth-panel"><div className="auth-panel-inner"><Link className="back-link" href="/">← Back to home</Link><span className="eyebrow">Get started</span><h2>Create your account</h2><p className="muted">It only takes a moment to set up.</p><AuthForm mode="signup" /></div></section></main>
}
