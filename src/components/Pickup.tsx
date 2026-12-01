import { formatSunday, formatTime } from '../dates'
import type { AppState, Meal } from '../types'

export function Pickup({ state, meals, sunday }: { state: AppState; meals: Meal[]; sunday: string }) {
  const famName = (id: string) => state.families.find((f) => f.id === id)?.name ?? 'Unknown'
  const times = [...new Set(meals.map((m) => m.pickupTime))].sort()
  if (!times.length) return <div className="empty">Nothing scheduled yet.</div>
  return (
    <>
      <h2>{formatSunday(sunday)}</h2>
      <p className="lede">Pick up from the cook's front door. Bring back last week's containers.</p>
      <div className="sched">
        {times.map((t) => (
          <div className="slot" key={t}>
            <div className="t">{formatTime(t)}</div>
            <div>
              {meals.filter((m) => m.pickupTime === t).map((m) => {
                const who = Object.keys(m.claims).filter((id) => id !== m.cookFamilyId && m.claims[id])
                const mine = m.claims[state.meFamilyId] && m.cookFamilyId !== state.meFamilyId
                return (
                  <div key={m.id}>
                    <b>{m.title}</b> at {famName(m.cookFamilyId)}
                    <ul>
                      <li>{who.length ? `Picking up: ${who.map(famName).join(', ')}` : 'No pickups yet'}</li>
                      {mine && <li><strong>You're picking this one up</strong></li>}
                    </ul>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
