import { useEffect, useState } from 'react'
import { Board } from './components/Board'
import { Admin } from './components/Admin'
import { Families } from './components/Families'
import { HowItWorks } from './components/HowItWorks'
import { Onboarding } from './components/Onboarding'
import { Pickup } from './components/Pickup'
import { PostMeal, type MealDraft } from './components/PostMeal'
import { SignIn } from './components/SignIn'
import { Setup } from './components/Setup'
import { APP_NAME, DEMO_MODE } from './config'
import type { DataApi } from './data'
import { formatSunday, formatTime, nextSunday } from './dates'
import { useRemoteData } from './remote'
import { useLocalData } from './store'
import { supabase } from './supabase'
import type { Session } from '@supabase/supabase-js'

type Tab = 'board' | 'post' | 'pickup' | 'families' | 'how' | 'admin'
// Everyday order: see meals, add yours, plan pickups. Family setup happens in onboarding first.
const TABS: [Tab, string][] = [
  ['board', 'This Sunday'],
  ['post', 'Post my meal'],
  ['pickup', 'Pickup schedule'],
  ['families', 'Families & diets'],
  ['how', 'How it works'],
]

const seenKey = (familyId: string) => `ladle-one:onboarded:${familyId}`
function hasSeen(familyId: string): boolean {
  try {
    return localStorage.getItem(seenKey(familyId)) === '1'
  } catch {
    return false
  }
}
function markSeen(familyId: string) {
  try {
    localStorage.setItem(seenKey(familyId), '1')
  } catch {
    // Private mode: they may see the walkthrough again. That's fine.
  }
}

function Header({ api, sub, tab, setTab }: { api?: DataApi; sub: string; tab?: Tab; setTab?: (t: Tab) => void }) {
  const me = api?.state.families.find((f) => f.id === api.state.meFamilyId)
  return (
    <header className="pad">
      <div className="wrap">
        <div className="top">
          <div>
            <h1 className="brand">
              <img src="/icon.svg" alt="" width="48" height="48" />
              <span>{APP_NAME.split(' ')[0]} <em>{APP_NAME.split(' ').slice(1).join(' ')}</em></span>
            </h1>
            <p className="sub">{sub}</p>
          </div>
          {api?.switchFamily && (
            <label className="who" htmlFor="me">I'm cooking as
              <select id="me" value={api.state.meFamilyId} onChange={(e) => api.switchFamily!(e.target.value)}>
                {api.state.families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
          )}
          {api?.signOut && me && (
            <div className="who">
              <span>{me.name}</span>
              <button className="btn small onheader" onClick={() => void api.signOut!()}>Sign out</button>
            </div>
          )}
        </div>
        {tab && setTab && (
          <nav role="tablist">
            {[...TABS, ...(api?.isAdmin ? [['admin', 'Admin'] as [Tab, string]] : [])].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}

function Main({ api }: { api: DataApi }) {
  const [tab, setTab] = useState<Tab>('board')
  const [toast, setToast] = useState('')
  const sunday = nextSunday()
  const { state } = api
  const meals = state.meals.filter((m) => m.sunday === sunday)
  const mine = meals.find((m) => m.cookFamilyId === state.meFamilyId)
  const me = state.families.find((f) => f.id === state.meFamilyId)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(t)
  }, [toast])

  // First sign-in (or a family with no one added yet) gets the walkthrough.
  const [onboarding, setOnboarding] = useState(
    () => api.mode === 'shared' && !!me && (!me.members.length || !hasSeen(me.id)),
  )
  const finishOnboarding = () => {
    if (me) markSeen(me.id)
    setOnboarding(false)
    setTab('board')
  }

  const act = async (fn: () => Promise<void>, ok: string, next?: Tab) => {
    try {
      await fn()
      if (next) setTab(next)
      setToast(ok)
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Something went wrong')
    }
  }

  return (
    <>
      <Header api={api} tab={onboarding ? undefined : tab} setTab={setTab}
        sub={`Meals for ${formatSunday(sunday)} · ${api.circleName ? api.circleName + ' · ' : ''}${state.families.length} families`} />
      <main className="pad">
        <div className="wrap">
          {onboarding && me && (
            <Onboarding family={me} circleName={api.circleName} inviteCode={api.inviteCode} canInvite={api.mode === 'shared'}
              onSaveMembers={(m) => api.saveMembers(m)} onDone={finishOnboarding} />
          )}
          {!onboarding && tab === 'how' && (
            <>
              <h2>How {APP_NAME} works</h2>
              <p className="lede">Each week, every family cooks once and eats several neighbors' meals.</p>
              <HowItWorks />
            </>
          )}
          {!onboarding && tab === 'board' && (
            <Board state={state} meals={meals} onPost={() => setTab('post')}
              onClaim={(id) => act(() => api.claim(id), `Claimed. Pickup at ${formatTime(meals.find((m) => m.id === id)?.pickupTime ?? '17:00')}`)}
              onRelease={(id) => act(() => api.release(id), 'Share released')} />
          )}
          {!onboarding && tab === 'pickup' && <Pickup state={state} meals={meals} sunday={sunday} />}
          {!onboarding && tab === 'post' && (
            <PostMeal key={state.meFamilyId + (mine?.id ?? '')} sunday={sunday} existing={mine} familyCount={state.families.length}
              onSave={(d: MealDraft) => act(() => api.saveMeal(sunday, d), 'Posted to the rail', 'board')}
              onDelete={() => act(() => api.deleteMeal(sunday), 'Meal taken down', 'board')} />
          )}
          {!onboarding && tab === 'admin' && api.isAdmin && <Admin onChanged={() => void api.reload?.()} />}
          {!onboarding && tab === 'families' && (
            <Families families={state.families} meFamilyId={state.meFamilyId} inviteCode={api.inviteCode} canInvite={api.mode === 'shared'}
              onLeave={api.leaveFamily ? () => act(() => api.leaveFamily!(), 'You left that household') : undefined}
              onSaveMembers={async (m) => { await api.saveMembers(m); setToast('Family saved') }} />
          )}
        </div>
        {api.reset && (
          <p className="wrap note">
            Demo with sample families. Changes stay on this device.{' '}
            <button className="btn ghost small" onClick={() => { api.reset!(); setTab('board'); setToast('Sample data restored') }}>Reset sample data</button>
          </p>
        )}
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}

function Demo() {
  return <Main api={useLocalData()} />
}

function Shared({ session }: { session: Session }) {
  const remote = useRemoteData(session.user.id, nextSunday())
  if (remote.kind === 'ready') return <Main api={remote.api} />
  return (
    <>
      <Header sub="Cook once. Eat well all week." />
      <main className="pad"><div className="wrap">
        {remote.kind === 'loading' && <p className="lede">Loading your group…</p>}
        {remote.kind === 'error' && (
          <div className="gate"><p className="error" role="alert">{remote.message}</p><button className="btn" onClick={remote.reload}>Try again</button></div>
        )}
        {remote.kind === 'needs-setup' && <Setup onDone={remote.reload} onSignOut={() => void supabase!.auth.signOut()} />}
      </div></main>
    </>
  )
}

function Auth() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    void supabase!.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase!.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return null
  if (session) return <Shared key={session.user.id} session={session} />
  return (
    <>
      <Header sub="Cook once. Eat well all week." />
      <main className="pad"><div className="wrap"><SignIn /></div></main>
    </>
  )
}

export default function App() {
  return DEMO_MODE ? <Demo /> : <Auth />
}
