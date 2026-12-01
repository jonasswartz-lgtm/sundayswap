import { useState, type FormEvent } from 'react'
import { PICKUP_TIMES, formatSunday, formatTime } from '../dates'
import { BASE_TAGS, EXTRA_TAGS, RESTRICTIONS, type BaseTag, type Meal, type MealTag } from '../types'

export type MealDraft = Pick<Meal, 'title' | 'notes' | 'tags' | 'shares' | 'pickupTime'>

interface Props {
  sunday: string
  existing?: Meal
  familyCount: number
  onSave: (draft: MealDraft) => void
  onDelete: () => void
}

export function PostMeal({ sunday, existing, familyCount, onSave, onDelete }: Props) {
  const [title, setTitle] = useState(existing?.title ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [base, setBase] = useState<BaseTag>(
    (existing?.tags.find((t) => (BASE_TAGS as readonly string[]).includes(t)) as BaseTag | undefined) ?? 'contains meat',
  )
  const [tags, setTags] = useState<MealTag[]>(existing?.tags.filter((t) => !(BASE_TAGS as readonly string[]).includes(t)) ?? [])
  const [shares, setShares] = useState(existing?.shares ?? familyCount)
  const [pickupTime, setPickupTime] = useState(existing?.pickupTime ?? '17:00')

  const toggle = (t: MealTag) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave({
      title: title.trim(),
      notes: notes.trim(),
      tags: [base, ...tags],
      shares: Math.max(1, Math.min(12, shares || 1)),
      pickupTime,
    })
  }

  return (
    <>
      <h2>{existing ? 'Edit' : 'Post'} your meal for {formatSunday(sunday)}</h2>
      <p className="lede">Cook one big batch. Each share feeds one family.</p>
      <form onSubmit={submit}>
        <label htmlFor="title">Dish
          <input id="title" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Veggie lasagna" />
        </label>
        <label htmlFor="notes">Notes for neighbors
          <textarea id="notes" rows={3} maxLength={240} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Sides, spice level, allergens" />
        </label>
        <fieldset>
          <legend>Who can eat it?</legend>
          <div className="checks">
            {BASE_TAGS.map((t) => (
              <label key={t}>
                <input type="radio" name="base" checked={base === t} onChange={() => setBase(t)} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Free from <span className="hint">(tick everything that's true)</span></legend>
          <div className="checks">
            {RESTRICTIONS.map((t) => (
              <label key={t}>
                <input type="checkbox" checked={tags.includes(t)} onChange={() => toggle(t)} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Also</legend>
          <div className="checks">
            {EXTRA_TAGS.map((t) => (
              <label key={t}>
                <input type="checkbox" checked={tags.includes(t)} onChange={() => toggle(t)} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="two">
          <label htmlFor="shares">Family shares (incl. yours)
            <input id="shares" type="number" min={1} max={12} value={shares} onChange={(e) => setShares(+e.target.value)} />
          </label>
          <label htmlFor="pickup">Sunday pickup
            <select id="pickup" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)}>
              {PICKUP_TIMES.map((t) => <option key={t} value={t}>{formatTime(t)}</option>)}
            </select>
          </label>
        </div>
        <div className="row start">
          <button className="btn" type="submit">{existing ? 'Save changes' : 'Post to the rail'}</button>
          {existing && <button className="btn ghost" type="button" onClick={onDelete}>Take it down</button>}
        </div>
      </form>
    </>
  )
}
