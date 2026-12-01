import { useState } from 'react'
import { DIET_LABELS, type Diet, type Family, type Member } from '../types'

interface Props {
  families: Family[]
  meFamilyId: string
  inviteCode?: string
  onSaveMembers: (members: Member[]) => Promise<void>
}

export function Families({ families, meFamilyId, inviteCode, onSaveMembers }: Props) {
  const mine = families.find((f) => f.id === meFamilyId)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Member[]>([])
  const [err, setErr] = useState('')

  const edit = () => {
    setDraft(mine?.members.length ? structuredClone(mine.members) : [{ name: '', diet: 'omni' }])
    setErr('')
    setEditing(true)
  }
  const save = async () => {
    const clean = draft.map((m) => ({ ...m, name: m.name.trim() })).filter((m) => m.name)
    try {
      await onSaveMembers(clean)
      setEditing(false)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save')
    }
  }
  const set = (i: number, patch: Partial<Member>) => setDraft((d) => d.map((m, j) => (j === i ? { ...m, ...patch } : m)))

  return (
    <>
      <h2>Who's in</h2>
      <p className="lede">
        Meals show a fit check against these diets.
        {inviteCode && <> Invite neighbors with code <b className="code">{inviteCode}</b>.</>}
      </p>
      <div className="fam">
        {families.map((f) => (
          <article className="ticket plain" key={f.id}>
            <h3>{f.name}</h3>
            {f.id === meFamilyId && editing ? (
              <div className="editor">
                {draft.map((m, i) => (
                  <div className="erow" key={i}>
                    <input aria-label="Name" value={m.name} maxLength={60} placeholder="Name" onChange={(e) => set(i, { name: e.target.value })} />
                    <select aria-label="Diet" value={m.diet} onChange={(e) => set(i, { diet: e.target.value as Diet })}>
                      {(Object.keys(DIET_LABELS) as Diet[]).map((d) => <option key={d} value={d}>{DIET_LABELS[d]}</option>)}
                    </select>
                    <button className="btn ghost small" aria-label={`Remove ${m.name || 'person'}`} onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}>✕</button>
                  </div>
                ))}
                <button className="btn ghost small" onClick={() => setDraft((d) => [...d, { name: '', diet: 'omni' }])}>Add person</button>
                {err && <p className="error" role="alert">{err}</p>}
                <div className="row start">
                  <button className="btn" onClick={save}>Save</button>
                  <button className="btn ghost" onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  {f.members.length ? f.members.map((m, i) => (
                    <div className="member" key={m.id ?? i}>
                      <span>{m.name}</span>
                      <span className={`tag${m.diet === 'omni' ? ' meat' : ''}`}>{DIET_LABELS[m.diet]}</span>
                    </div>
                  )) : <p className="desc">No one added yet.</p>}
                </div>
                {f.id === meFamilyId && <div className="row start"><button className="btn ghost small" onClick={edit}>Edit my family</button></div>}
              </>
            )}
          </article>
        ))}
      </div>
    </>
  )
}
