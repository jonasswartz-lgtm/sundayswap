import { DIET_LABELS, RESTRICTION_LABELS, type Diet, type Family, type Meal, type MealTag, type Member, type Restriction } from './types'

const RANK: Record<Diet, number> = { omni: 0, pesc: 1, veg: 2, vegan: 3 }

/** The strictest diet a meal satisfies, based on its tags. Untagged meals count as containing meat. */
export function mealDiet(meal: Pick<Meal, 'tags'>): Diet {
  if (meal.tags.includes('vegan')) return 'vegan'
  if (meal.tags.includes('vegetarian')) return 'veg'
  if (meal.tags.includes('pescatarian')) return 'pesc'
  return 'omni'
}

/** A meal fits a diet when it is at least as strict. */
export function dietAllows(person: Diet, meal: Diet): boolean {
  return RANK[meal] >= RANK[person]
}

/** Free-from tags a meal's diet guarantees, even if the cook didn't tick them. */
function impliedFreeFrom(d: Diet): Restriction[] {
  if (d === 'vegan') return ['dairy-free', 'egg-free', 'shellfish-free']
  if (d === 'veg') return ['shellfish-free']
  return []
}

export function mealFreeFrom(meal: Pick<Meal, 'tags'>): Set<MealTag> {
  return new Set<MealTag>([...meal.tags, ...impliedFreeFrom(mealDiet(meal))])
}

export interface Conflict {
  member: Member
  reasons: string[]
}

/** Why each household member can't eat this meal. Empty means it works for everyone. */
export function conflicts(meal: Pick<Meal, 'tags'>, family: Family): Conflict[] {
  const d = mealDiet(meal)
  const free = mealFreeFrom(meal)
  return family.members
    .map((member) => {
      const reasons: string[] = []
      if (!dietAllows(member.diet, d)) reasons.push(DIET_LABELS[member.diet].toLowerCase())
      for (const r of member.restrictions ?? []) if (!free.has(r)) reasons.push(RESTRICTION_LABELS[r].toLowerCase())
      return { member, reasons }
    })
    .filter((c) => c.reasons.length)
}

/** One sentence for the meal card. */
export function fitText(meal: Pick<Meal, 'tags'>, family: Family): { ok: boolean; text: string } {
  const c = conflicts(meal, family)
  if (!c.length) return { ok: true, text: 'Works for everyone in your house' }
  return { ok: false, text: 'Not for ' + c.map((x) => `${x.member.name} (${x.reasons.join(', ')})`).join('; ') }
}

export function sharesTaken(meal: Meal): number {
  return Object.values(meal.claims).reduce((a, b) => a + b, 0)
}
