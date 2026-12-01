import { useState } from 'react'
import { DIET_LABELS, RESTRICTION_LABELS, type Family, type Member } from '../types'
import { MemberEditor } from './MemberEditor'
import { HouseholdInvites } from './HouseholdInvites'

interface Props {
  families: Family[]
  meFamilyId: string
  inviteCode?: string
  onSaveMembers: (members: Member[]) => Promise<void>
  /** Leave the household this login joined (shared mode only). */
  onLeave?: () => void
  /** Shared only: show the invite-by-email box on your household. */
  canInvite?: boolean
}

export function Families({ families, meFamilyId, inviteCode, onSaveMembers, onLeave, canInvite }: Props) {
  const [editing, setEditing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  // Your family first.
  const ordered = [...families].sort((a, b) => Number(b.id === meFamilyId) - Number(a.id === meFamilyId))

  return (
    <>
      <h2>Families in your group</h2>
      <p className="lede">
        Meal cards check each person's diet and allergies against the meal.
        {inviteCode && <> To add a neighbor, share invite code <b className="code">{inviteCode}</b>.</>}
      </p>
      <div className="fam">
        {ordered.map((f) => (
          <article className="ticket plain" key={f.id}>
            <h3>{f.name}{f.id === meFamilyId && <span className="you"> (you)</span>}</h3>
            {f.id === meFamilyId && editing ? (
              <MemberEditor initial={f.members} saveLabel="Save" onCancel={() => setEditing(false)}
                onSave={async (m) => { await onSaveMembers(m); setEditing(false) }} />
            ) : (
              <>
                <div>
                  {f.members.length ? f.members.map((m, i) => (
                    <div className="member" key={m.id ?? i}>
                      <span>{m.name}</span>
                      <span className="needs">
                        <span className={`tag${m.diet === 'omni' ? ' meat' : ''}`}>{DIET_LABELS[m.diet]}</span>
                        {m.restrictions.map((r) => <span key={r} className="tag allergy">{RESTRICTION_LABELS[r]}</span>)}
                      </span>
                    </div>
                  )) : <p className="desc">No one added yet.</p>}
                </div>
                {f.id === meFamilyId && <div className="row start"><button className="btn ghost small" onClick={() => setEditing(true)}>Edit my household</button></div>}
                {f.id === meFamilyId && canInvite && <HouseholdInvites familyName={f.name} />}
                {f.id === meFamilyId && onLeave && (leaving ? (
                  <div className="leave">
                    <p className="desc">Leave {f.name}? Use this if you joined the wrong household. You'll pick or create yours next. Nothing else changes.</p>
                    <div className="row start">
                      <button className="btn danger small" onClick={onLeave}>Leave {f.name}</button>
                      <button className="btn ghost small" onClick={() => setLeaving(false)}>Stay</button>
                    </div>
                  </div>
                ) : (
                  <p className="desc"><button className="linkish" onClick={() => setLeaving(true)}>Not your household?</button></p>
                ))}
              </>
            )}
          </article>
        ))}
      </div>
    </>
  )
}
