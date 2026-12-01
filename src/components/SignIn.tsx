import { useState, type FormEvent } from 'react'
import { APP_NAME } from '../config'
import { errorText, supabase } from '../supabase'

export function SignIn() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const { error } = await supabase!.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    })
    setBusy(false)
    if (error) setErr(errorText(error))
    else setSent(true)
  }

  return (
    <div className="gate">
      <h2>Sign in to {APP_NAME}</h2>
      {sent ? (
        <p className="lede">
          Check <b>{email}</b> for a sign-in link. Open it on this device.{' '}
          <button className="linkish" onClick={() => setSent(false)}>Use a different email</button>
        </p>
      ) : (
        <form onSubmit={submit}>
          <p className="lede">We'll email you a link. No password needed.</p>
          <label htmlFor="email">Email
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row start"><button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Email me a link'}</button></div>
        </form>
      )}
    </div>
  )
}
