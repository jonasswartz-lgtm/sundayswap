import { useState } from 'react'
import { DIET_LABELS, RESTRICTIONS, RESTRICTION_LABELS, type Diet, type Member, type Restriction } from '../types'

interface Props {
  initial: Member[]
  saveLabel: string
  onSave: (members: Member[]) => Promise<void>
  onCancel?: () => void
}

/** Edit a household: one row per person with diet and allergy chips. */
export function MemberEditor({ initial, saveLabel, onSave, onCancel }: Props) {
  const blank = (): Member => ({ name: '', diet: 'omni', restrictions: [] })
  const [draft, setDraft] = useState<Member[]>(initial.length ? structuredClone(initial) : [blank()])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (i: number, patch: Partial<Member>) => setDraft((d) => d.map((m, j) => (j === i ? { ...m, ...patch } : m)))
  const toggleR = (i: number, r: Restriction) =>
    setDraft((d) => d.map((m, j) => (j === i ? { ...m, restrictions: m.restrictions.includes(r) ? m.restrictions.filter((x) => x !== r) : [...m.restrictions, r] } : m)))

  const save = async () => {
    const clean = draft.map((m) => ({ ...m, name: m.name.trim() })).filter((m) => m.name)
    if (!clean.length) {
      setErr('Add at least one person.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await onSave(clean)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="editor">
      {draft.map((m, i) => (
        <div className="person" key={i}>
          <div className="erow">
            <input aria-label="Name" value={m.name} maxLength={60} placeholder="Name" onChange={(e) => set(i, { name: e.target.value })} />
            <select aria-label={`${m.name || 'Person'}'s diet`} value={m.diet} onChange={(e) => set(i, { diet: e.target.value as Diet })}>
              {(Object.keys(DIET_LABELS) as Diet[]).map((d) => <option key={d} value={d}>{DIET_LABELS[d]}</option>)}
            </select>
            <button className="btn ghost small" aria-label={`Remove ${m.name || 'person'}`} onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}>✕</button>
          </div>
          <div className="chips" role="group" aria-label={`${m.name || 'Person'}'s allergies`}>
            {RESTRICTIONS.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={m.restrictions.includes(r)} onClick={() => toggleR(i, r)}>
                {RESTRICTION_LABELS[r]}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button className="btn ghost small" onClick={() => setDraft((d) => [...d, blank()])}>Add person</button>
      {err && <p className="error" role="alert">{err}</p>}
      <div className="row start">
        <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : saveLabel}</button>
        {onCancel && <button className="btn ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  )
}
