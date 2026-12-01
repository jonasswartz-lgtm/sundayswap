import { membersWhoCantEat, sharesTaken } from '../diet'
import { formatTime } from '../dates'
import { DIET_LABELS, type AppState, type Meal } from '../types'

interface Props {
  state: AppState
  meals: Meal[]
  onClaim: (mealId: string) => void
  onRelease: (mealId: string) => void
  onPost: () => void
}

export function Board({ state, meals, onClaim, onRelease, onPost }: Props) {
  const me = state.families.find((f) => f.id === state.meFamilyId)!
  const famName = (id: string) => state.families.find((f) => f.id === id)?.name ?? 'Unknown'

  if (!meals.length) {
    return (
      <div className="empty">
        No meals posted for this Sunday yet.{' '}
        <button className="btn" onClick={onPost}>Post my meal</button>
      </div>
    )
  }

  const mine = meals.filter((m) => m.claims[me.id]).length
  return (
    <>
      <h2>{meals.length} meals on the rail</h2>
      <p className="lede">
        {me.name} has claimed {mine} of {meals.length}. Claim one share per meal you want.
      </p>
      <div className="rail">
        {meals.map((m) => {
          const cant = membersWhoCantEat(m, me)
          const taken = sharesTaken(m)
          const isCook = m.cookFamilyId === me.id
          const has = (m.claims[me.id] ?? 0) > 0
          const full = taken >= m.shares
          const diets = [...new Set(cant.map((c) => DIET_LABELS[c.diet].toLowerCase()))]
          return (
            <article className="ticket" key={m.id}>
              <div className="cook">Cooked by {famName(m.cookFamilyId)}</div>
              <h3>{m.title}</h3>
              {m.notes && <p className="desc">{m.notes}</p>}
              <div className="tags">
                {m.tags.map((t) => (
                  <span key={t} className={`tag${t === 'contains meat' ? ' meat' : ''}`}>{t}</span>
                ))}
              </div>
              <div className={`fit${cant.length ? ' part' : ''}`}>
                {cant.length
                  ? `Not for ${cant.map((c) => c.name).join(', ')} (${diets.join(', ')})`
                  : 'Works for everyone in your house'}
              </div>
              <div className="dots" aria-label={`${taken} of ${m.shares} family shares claimed`}>
                {Array.from({ length: m.shares }, (_, i) => (
                  <span key={i} className={`dot${i < taken ? ' on' : ''}`} />
                ))}
                <span>{taken} of {m.shares} family shares claimed</span>
              </div>
              <div className="row">
                <span className="time">Pickup {formatTime(m.pickupTime)}</span>
                {isCook ? (
                  <span className="cook">Your meal</span>
                ) : has ? (
                  <button className="btn ghost" onClick={() => onRelease(m.id)}>Release share</button>
                ) : (
                  <button className="btn" disabled={full} onClick={() => onClaim(m.id)}>
                    {full ? 'All claimed' : 'Claim a share'}
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
