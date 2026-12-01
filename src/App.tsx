import { useEffect, useState } from 'react'
import { Board } from './components/Board'
import { Families } from './components/Families'
import { Pickup } from './components/Pickup'
import { PostMeal, type MealDraft } from './components/PostMeal'
import { formatSunday, formatTime, nextSunday } from './dates'
import { sharesTaken } from './diet'
import { useAppState } from './store'

type Tab = 'board' | 'pickup' | 'post' | 'families'
const TABS: [Tab, string][] = [
  ['board', 'This Sunday'],
  ['pickup', 'Pickup schedule'],
  ['post', 'Post my meal'],
  ['families', 'Families & diets'],
]

export default function App() {
  const { state, update, reset } = useAppState()
  const [tab, setTab] = useState<Tab>('board')
  const [toast, setToast] = useState('')
  const sunday = nextSunday()
  const meals = state.meals.filter((m) => m.sunday === sunday)
  const mine = meals.find((m) => m.cookFamilyId === state.meFamilyId)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const claim = (id: string) =>
    update((s) => {
      const m = s.meals.find((x) => x.id === id)
      if (m && sharesTaken(m) < m.shares) {
        m.claims[s.meFamilyId] = 1
        setToast(`Claimed. Pickup at ${formatTime(m.pickupTime)}`)
      }
      return s
    })
  const release = (id: string) =>
    update((s) => {
      const m = s.meals.find((x) => x.id === id)
      if (m) delete m.claims[s.meFamilyId]
      setToast('Share released')
      return s
    })
  const save = (d: MealDraft) => {
    update((s) => {
      const m = s.meals.find((x) => x.sunday === sunday && x.cookFamilyId === s.meFamilyId)
      if (m) Object.assign(m, d)
      else s.meals.push({ id: crypto.randomUUID(), cookFamilyId: s.meFamilyId, sunday, claims: { [s.meFamilyId]: 1 }, ...d })
      return s
    })
    setTab('board')
    setToast('Posted to the rail')
  }
  const remove = () => {
    update((s) => ({ ...s, meals: s.meals.filter((x) => !(x.sunday === sunday && x.cookFamilyId === s.meFamilyId)) }))
    setTab('board')
    setToast('Meal taken down')
  }

  return (
    <>
      <header className="pad">
        <div className="wrap">
          <div className="top">
            <div>
              <h1>Sunday Swap</h1>
              <p className="sub">Meals for {formatSunday(sunday)} · {state.families.length} families</p>
            </div>
            <label className="who" htmlFor="me">I'm cooking as
              <select id="me" value={state.meFamilyId} onChange={(e) => update((s) => ({ ...s, meFamilyId: e.target.value }))}>
                {state.families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
          </div>
          <nav role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
        </div>
      </header>
      <main className="pad">
        <div className="wrap">
          {tab === 'board' && <Board state={state} meals={meals} onClaim={claim} onRelease={release} onPost={() => setTab('post')} />}
          {tab === 'pickup' && <Pickup state={state} meals={meals} sunday={sunday} />}
          {tab === 'post' && (
            <PostMeal key={state.meFamilyId} sunday={sunday} existing={mine} familyCount={state.families.length} onSave={save} onDelete={remove} />
          )}
          {tab === 'families' && <Families families={state.families} />}
        </div>
        <p className="wrap note">
          Prototype with sample families. Changes stay on this device.{' '}
          <button className="btn ghost small" onClick={() => { reset(); setTab('board'); setToast('Sample data restored') }}>Reset sample data</button>
        </p>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
