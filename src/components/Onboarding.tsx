import { HouseholdInvites } from './HouseholdInvites'
import { useState } from 'react'
import { APP_NAME } from '../config'
import type { Family, Member } from '../types'
import { HowItWorks } from './HowItWorks'
import { MemberEditor } from './MemberEditor'

interface Props {
  family: Family
  circleName?: string
  inviteCode?: string
  /** Shared only: show the add-someone-to-my-household box. */
  canInvite?: boolean
  onSaveMembers: (members: Member[]) => Promise<void>
  onDone: () => void
}

const TITLES = ["Who's eating at your house?", 'Invite your neighbors', 'How Sunday works']

/** First sign-in: household, invite, then the weekly loop. */
export function Onboarding({ family, circleName, inviteCode, canInvite, onSaveMembers, onDone }: Props) {
  const [step, setStep] = useState(family.members.length ? 1 : 0)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode ?? '')
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="onboard" aria-labelledby="ob-title">
      <ol className="progress" aria-label="Setup progress">
        {TITLES.map((t, i) => (
          <li key={t} aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''}>
            <span className="pnum">{i + 1}</span><span className="plabel">{t}</span>
          </li>
        ))}
      </ol>

      <h2 id="ob-title">{TITLES[step]}</h2>

      {step === 0 && (
        <>
          <p className="lede">
            Add everyone in your household. {APP_NAME} uses their diets and allergies to flag meals they can't eat.
          </p>
          <MemberEditor initial={family.members} saveLabel="Save and continue"
            onSave={async (m) => { await onSaveMembers(m); setStep(1) }} />
        </>
      )}

      {step === 1 && (
        <>
          <p className="lede">
            Share this code with the families on your street. They enter it after signing in to join {circleName ?? 'your group'}.
          </p>
          <div className="invite">
            <span className="bigcode" aria-label={`Invite code ${inviteCode?.split('').join(' ')}`}>{inviteCode}</span>
            <button className="btn ghost small" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
          </div>
          <p className="desc">Example text: "Join our Sunday meal swap at ladle-one.vercel.app. Our code is {inviteCode}."</p>
          {canInvite && (
            <>
              <p className="desc"><b>The code is for other families.</b> Someone who lives with you? Add their email instead, so they join your household.</p>
              <HouseholdInvites familyName={family.name} />
            </>
          )}
          <div className="row start">
            <button className="btn" onClick={() => setStep(2)}>Continue</button>
            <button className="btn ghost" onClick={() => setStep(0)}>Back</button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <p className="lede">Each week, every family cooks once and eats several neighbors' meals.</p>
          <HowItWorks />
          <div className="row start">
            <button className="btn" onClick={onDone}>See this Sunday's meals</button>
            <button className="btn ghost" onClick={() => setStep(1)}>Back</button>
          </div>
        </>
      )}
    </section>
  )
}
