import { useCallback, useEffect, useState } from 'react'
import { errorText, supabase } from '../supabase'

/** Invite people into your own household by email (shared mode only). */
export function HouseholdInvites({ familyName }: { familyName: string }) {
  const sb = supabase!
  const [emails, setEmails] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('my_household_invites')
    if (!error) setEmails((data as string[] | null) ?? [])
  }, [sb])
  useEffect(() => { void load() }, [load])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await sb.rpc('invite_to_household', { invite_email: email })
    setBusy(false)
    if (error) return setMsg({ ok: false, text: errorText(error) })
    setMsg({ ok: true, text: `Added. Tell them to sign up at ${location.host} with ${email.trim().toLowerCase()}.` })
    setEmail('')
    void load()
  }

  const remove = async (x: string) => {
    await sb.rpc('cancel_household_invite', { invite_email: x })
    void load()
  }

  return (
    <div className="hh-invite">
      <h4>Add someone to {familyName}</h4>
      <p className="desc">
        Enter the email they'll sign up with. When they sign in, they land in your household. They won't need the street code.
      </p>
      <form className="row start" onSubmit={add}>
        <input type="email" required placeholder="their@email.com" value={email}
          onChange={(e) => setEmail(e.target.value)} aria-label="Their email" />
        <button className="btn small" disabled={busy}>Add</button>
      </form>
      {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}
      {emails.length > 0 && (
        <ul className="pending">
          {emails.map((x) => (
            <li key={x}>
              <span>{x} <span className="desc">(waiting for them to sign in)</span></span>
              <button className="linkish" onClick={() => void remove(x)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
