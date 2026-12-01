import { useState, type FormEvent } from 'react'
import { APP_NAME } from '../config'
import { errorText, supabase } from '../supabase'
import { HowItWorks } from './HowItWorks'

type Mode = 'signin' | 'signup' | 'link'

/**
 * Email + password is the default: it sends no email, so it never hits
 * Supabase's email rate limit. The magic link stays as a fallback.
 */
export function SignIn() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const sb = supabase!

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    setNotice('')
    const addr = email.trim()
    try {
      if (mode === 'signin') {
        const { error } = await sb.auth.signInWithPassword({ email: addr, password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({ email: addr, password, options: { emailRedirectTo: window.location.origin } })
        if (error) throw error
        if (!data.session) setNotice(`Check ${addr} for a confirmation link, then sign in.`)
      } else {
        const { error } = await sb.auth.signInWithOtp({ email: addr, options: { emailRedirectTo: window.location.origin } })
        if (error) throw error
        setNotice(`Check ${addr} for a sign-in link. Open it on this device.`)
      }
    } catch (e) {
      const msg = errorText(e)
      setErr(/rate limit/i.test(msg) ? 'Too many emails were sent in the last hour. Use a password instead, or try again later.' : msg)
    } finally {
      setBusy(false)
    }
  }

  const titles: Record<Mode, string> = {
    signin: `Sign in to ${APP_NAME}`,
    signup: 'Create your account',
    link: 'Get a sign-in link',
  }
  const cta: Record<Mode, string> = { signin: 'Sign in', signup: 'Create account', link: 'Email me a link' }

  return (
    <div className="gate">
      <h2>{titles[mode]}</h2>
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={mode === 'signin'} onClick={() => setMode('signin')}>I have an account</button>
        <button role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')}>I'm new</button>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="email">Email
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== 'link' && (
          <label htmlFor="password">Password
            <input id="password" type="password" required minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        )}
        {mode === 'signup' && <p className="desc">At least 6 characters.</p>}
        {err && <p className="error" role="alert">{err}</p>}
        {notice && <p className="lede" role="status">{notice}</p>}
        <div className="row start"><button className="btn" disabled={busy}>{busy ? 'One moment…' : cta[mode]}</button></div>
      </form>
      <p className="desc">
        {mode === 'link'
          ? <button className="linkish" onClick={() => setMode('signin')}>Use a password instead</button>
          : <>Prefer no password? <button className="linkish" onClick={() => setMode('link')}>Email me a link</button></>}
      </p>
      <h3 className="howhead">How it works</h3>
      <HowItWorks />
    </div>
  )
}
