import { useState, type FormEvent } from 'react'
import { errorText, supabase } from '../supabase'
import { HowItWorks } from './HowItWorks'

interface Fam { id: string; name: string; circle_name: string }

/** First sign-in: start a group, or join one with an invite code. */
export function Setup({ onDone, onSignOut }: { onDone: () => void; onSignOut: () => void }) {
  const [mode, setMode] = useState<'join' | 'start'>('join')
  const [circleName, setCircleName] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [code, setCode] = useState('')
  const [found, setFound] = useState<Fam[] | null>(null)
  const [pick, setPick] = useState('new')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const sb = supabase!

  const go = async (fn: () => Promise<void>) => {
    setBusy(true)
    setErr('')
    try {
      await fn()
    } catch (e) {
      setErr(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const start = (e: FormEvent) => {
    e.preventDefault()
    void go(async () => {
      const { error } = await sb.rpc('create_circle', { circle_name: circleName.trim(), family_name: familyName.trim() })
      if (error) throw error
      onDone()
    })
  }

  const lookup = (e: FormEvent) => {
    e.preventDefault()
    void go(async () => {
      const { data, error } = await sb.rpc('circle_families', { code })
      if (error) throw error
      if (!data?.length) throw new Error('That invite code does not match a group')
      setFound(data as Fam[])
    })
  }

  const join = (e: FormEvent) => {
    e.preventDefault()
    void go(async () => {
      const args = pick === 'new' ? { code, family_name: familyName.trim() } : { code, existing_family: pick }
      const { error } = await sb.rpc('join_circle', args)
      if (error) throw error
      onDone()
    })
  }

  return (
    <div className="gate">
      <h2>Join your neighbors</h2>
      <p className="lede">A group is the few families who swap meals each Sunday. If a neighbor already started one, ask them for the invite code.</p>
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={mode === 'join'} onClick={() => setMode('join')}>A neighbor gave me a code</button>
        <button role="tab" aria-selected={mode === 'start'} onClick={() => setMode('start')}>Start a group for my street</button>
      </div>

      {mode === 'start' && (
        <form onSubmit={start}>
          <label htmlFor="cn">Group name<input id="cn" required maxLength={80} value={circleName} onChange={(e) => setCircleName(e.target.value)} placeholder="e.g. Maple Court" /></label>
          <label htmlFor="fn">Your household's name<input id="fn" required maxLength={80} value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="e.g. The Swartz house" /></label>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row start"><button className="btn" disabled={busy}>Start group</button></div>
        </form>
      )}

      {mode === 'join' && !found && (
        <form onSubmit={lookup}>
          <label htmlFor="code">Invite code<input id="code" required maxLength={12} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="6 letters and numbers" autoCapitalize="characters" /></label>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row start"><button className="btn" disabled={busy}>Find group</button></div>
        </form>
      )}

      {mode === 'join' && found && (
        <form onSubmit={join}>
          <p className="lede">
            You're joining <b>{found[0].circle_name}</b>. Next, add your household so neighbors know who they're cooking for.
          </p>
          {pick === 'new' ? (
            <>
              <label htmlFor="fn2">Your household's name
                <input id="fn2" required maxLength={80} value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="e.g. The Garcias" />
              </label>
              <p className="desc">Already in this group: {found.map((f) => f.name).join(', ')}. Don't pick one of these unless you live there.</p>
            </>
          ) : (
            <div className="choices">
              <p className="desc">Pick your own house only. You'll share its meals and settings.</p>
              {found.map((f) => (
                <label key={f.id}><input type="radio" name="fam" checked={pick === f.id} onChange={() => setPick(f.id)} />I live with {f.name}</label>
              ))}
            </div>
          )}
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row start">
            <button className="btn" disabled={busy || (pick !== 'new' && !found.some((f) => f.id === pick))}>
              {pick === 'new' ? 'Create my household' : 'Join my household'}
            </button>
            <button className="btn ghost" type="button" onClick={() => { setFound(null); setPick('new') }}>Back</button>
          </div>
          <p className="desc">
            {pick === 'new'
              ? <>Did someone you live with already sign up? <button type="button" className="linkish" onClick={() => setPick('')}>Join their household instead</button></>
              : <button type="button" className="linkish" onClick={() => setPick('new')}>No, create my own household</button>}
          </p>
        </form>
      )}
      <h3 className="howhead">How it works</h3>
      <HowItWorks />
      <p className="note"><button className="linkish" onClick={onSignOut}>Sign out</button></p>
    </div>
  )
}
