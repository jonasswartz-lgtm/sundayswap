import { DIET_LABELS, type Family } from '../types'

export function Families({ families }: { families: Family[] }) {
  return (
    <>
      <h2>Who's in</h2>
      <p className="lede">Meals show a fit check against these diets.</p>
      <div className="fam">
        {families.map((f) => (
          <article className="ticket plain" key={f.id}>
            <h3>{f.name}</h3>
            <div>
              {f.members.map((m) => (
                <div className="member" key={m.name}>
                  <span>{m.name}</span>
                  <span className={`tag${m.diet === 'omni' ? ' meat' : ''}`}>{DIET_LABELS[m.diet]}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
